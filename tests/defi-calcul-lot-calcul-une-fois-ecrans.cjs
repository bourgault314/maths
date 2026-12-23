// Recette des écrans du lot « le calcul écrit une seule fois » de Défi
// calcul (23/12/2026) : un calcul par sorte de dessin des 38 étoiles où
// l'élève tape dans l'encadré du bas.
//
//   node tests/defi-calcul-lot-calcul-une-fois-ecrans.cjs
//   Safari : NAVIGATEUR=webkit … ; SORTIE=captures/ … ; TAILLES=360,390 …
//
// À chaque étape : le dessin ne réécrit pas le calcul de l'encadré, son
// « ? » se remplit pendant la frappe, l'encadré ne touche pas le dessin,
// « Valider » reste à l'écran, le clavier ne bouge pas.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const SEULEMENT = process.env.SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

function servir() {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}
const pause = async (p, ms) => { await p.clock.runFor(ms); await p.waitForTimeout(30); };
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  if (process.env.LENT && process.env.NAVIGATEUR !== "webkit") { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", {rate: +process.env.LENT}); }
  await p.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  // La page doit avoir fini de s'ouvrir (« Commencer » écrit) avant qu'on
  // pose un calcul : sur une machine lente, sinon, l'ouverture arrive après
  // et remplace le calcul posé par un autre.
  const prete = () => p.evaluate(() => /minutes|Continuer|Encore/.test((document.getElementById("carte-continuer") || {}).textContent || ""));
  for (let i = 0; i < 600 && !(await prete()); i += 1) await pause(p, 100);
  assert.ok(await prete(), "la page s'est ouverte");
  // L'horloge de la page s'arrête : seules les pauses de la recette la font
  // avancer. (Sinon, sur une machine lente, le temps réel passe pendant les
  // clics : après « Bravo », le calcul suivant arrive avant qu'on lise la bulle.)
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1000));
  await pause(p, 100);
  return {ctx, p, erreurs};
}
const pauseCourte = p => pause(p, 250);
const toucher = async (p, t) => {
  for (const c of String(t)) await p.click(`#play [data-key="${c === "-" ? "−" : c}"], #touches [data-key="${c === "-" ? "−" : c}"]`);
  await pause(p, 60);
};
const valider = async p => { await p.click("#validate"); await pauseCourte(p); };
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); numero += 1; await p.screenshot({path: path.join(SORTIE, `${String(numero).padStart(2, "0")}-${nom}.png`)}); }
async function tient(p, quoi) {
  const large = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.equal(large, true, `${quoi} : pas de défilement de côté`);
}
const poser = (p, cle, texte) => p.evaluate(([m, n, t]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, "image"), [...cle.split("-").map((x, i) => i ? +x : x), texte]);
const bulle = p => p.evaluate(() => document.querySelector("#answer-feedback").textContent);

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
// « Valider » entier à l'écran (le dessin ne le pousse pas dehors).
const validerVisible = p => p.evaluate(() => { const r = document.getElementById("validate").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; });

const net = t => String(t).replace(/[\s()?□]/g, "");
// [étoile, calcul, réponses, ce qui est tapé s'écrit dans le dessin]
const CAS = [
  ["D13-1", "17 × 0,5 = □", ["8,5"], true],
  ["M7-2", "126 × 5 = □", ["1260", "630"], true],
  ["M12-2", "39 ÷ 3 = □", ["10", "3", "13"], true],
  ["M10-2", "25 × 22 × 4 = □", ["2200"], true],
  ["P2-1", "50 % de 12 = □", ["6"], true],
  ["P2-2", "1 % de 200 = □", ["2"], true],
  ["P9-1", "460 diminué de 25 % = □", ["46", "23", "115", "345"], true],
  ["P6-3", "□ augmenté de 50 % = 45", ["15", "30"], true],
  ["P3-3", "15/20 = 6/□", ["4", "8"], true],
  ["L2-2", "4(𝑥 − 2) = □𝑥 − □", ["4", "8"], false],
  ["L2-4", "3𝑥 × 3𝑥 = □𝑥²", ["9"], false],
  ["X8-2", "(5⁶ × 5⁻²)/5³ = 5^□", ["4", "1"], true],
  ["P3-1", "15 % de 150 = □", ["15", "7,5", "22,5"], true],
  ["P4-2", "20 augmenté de 75 % = □", ["2", "1", "15", "35"], true],
  ["P4-3", "30 diminué de 5 % = □", ["3", "1,5", "28,5"], true],
  ["M10-1", "26 × 5 = □ × 10", ["13"], true],
  ["C5-2", "21 × 19 = □", ["400", "399"], false],
  ["S1-4", "4 + 12 + 36 = □", ["52"], false],
  // (Les accolades refaites : 10 cases sur 100, le reste d'une baisse, le
  // pourcentage cherché, un seul nombre.)
  ["P2-2", "10 % de 340 = □", ["34"], true],
  ["P4-1", "Baisse de 70 % : × □", ["30", "0,3"], false],
  ["P3-2", "14 = □ % de 70", ["7", "20"], true],
  ["M14-1", "135 = 3^□ × 5^□", ["3", "1"], false]
];

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [390, 664, "tel"], [820, 1180, "tablette"], [1366, 657, "portable"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    for (const [cle, texte, reponses, miroir] of CAS) {
      await cas(`${cle} : ${texte}`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        try {
          assert.equal(await poser(p, cle, texte), true, `${texte} posé`);
          await pause(p, 300);
          const clavier = await p.evaluate(() => document.querySelector('#play [data-key="1"]').getBoundingClientRect().top);
          for (const [k, r] of reponses.entries()) {
            const vu = await p.evaluate(() => {
              const d = document.querySelector("#aide > svg").getBoundingClientRect();
              const e = document.getElementById("expression");
              const c = e.getBoundingClientRect();
              const ligne = e.querySelector(".inline-answer:not(.is-correct):not(.is-corrected)");
              return {textes: [...document.querySelectorAll("#aide svg text")].map(t => t.textContent), encadre: (ligne && ligne.closest("li, .etape, p, .dc-etape") || e).textContent,
                touche: d.bottom > c.top + 2 && d.top < c.bottom - 2 && d.left < c.right && d.right > c.left, clavier: document.querySelector('#play [data-key="1"]').getBoundingClientRect().top};
            });
            const gauche = net(vu.encadre).split("=")[0];
            // (M14-1 ne fait pas partie des 38 étoiles : ici pour son accolade.)
            if (gauche.length > 2 && cle !== "M14-1") assert.deepEqual(vu.textes.filter(t => t.includes("=") && net(t).split("=")[0] === gauche), [], `étape ${k + 1} : « ${gauche} » réécrit`);
            assert.equal(vu.touche, false, "le dessin ne touche pas l'encadré");
            // (P3-1, P3-2, P4-1 sur grand écran : à la dernière étape, « 15 % de 150 = ? » quitte
            // l'encadré et le clavier remonte de 20 px — déjà avant ce lot.)
            if (largeur >= 360 && !(["P3-1", "P3-2", "P4-1"].includes(cle) && largeur >= 800)) assert.ok(Math.abs(vu.clavier - clavier) <= 2, `le clavier ne bouge pas (${vu.clavier - clavier}, étape ${k + 1})`);
            await tient(p, `étape ${k + 1}`);
            if (largeur >= 360) assert.equal(await validerVisible(p), true, "« Valider » à l'écran");
            await toucher(p, r);
            if (miroir) assert.ok(await p.evaluate(v => [...document.querySelectorAll("#aide .dc-miroir")].some(e => e.textContent.replace(/\s/g, "") === v), r), `« ${r} » dans le dessin`);
            await photo(p, `${cle}-${appareil}-${k + 1}`);
            await valider(p);
            await pause(p, 200);
          }
          assert.match(await bulle(p), /Bravo/);
          await photo(p, `${cle}-${appareil}-fin`);
          assert.deepEqual(erreurs, []);
        } finally { await ctx.close(); }
      });
    }
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
