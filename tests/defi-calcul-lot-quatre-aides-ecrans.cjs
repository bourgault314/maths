// Recette des écrans du lot 9 « les quatre aides » de Défi calcul
// (23/12/2026, écrans validés par Gwenaël) : E1-3, M10-3, F11-4, F1-2.
//
//   node tests/defi-calcul-lot-quatre-aides-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-quatre-aides-ecrans.cjs
//   SORTIE=captures/ … : les captures. TAILLES=360,390 : seulement ces largeurs.
//
// À chaque taille : le geste (toucher les taches, les sachets), la phrase
// attendue, ce qui est tapé s'écrit dans le dessin, « Bravo » ; « Valider »
// reste à l'écran, rien ne défile de côté, un « ? » par case au plus dans l'aide.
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
const aideTexte = p => p.evaluate(() => (document.querySelector("#aide svg") || {}).textContent || "");

const texteEcran = p => p.evaluate(() => document.getElementById("play").innerText);
const CAS = [
  // [étoile, calcul, gestes à faire, phrase du geste, phrase après, réponses]
  ["E1-3", "5𝑥 = 3𝑥 + 4 ; 𝑥 = □", 6, "Touche 3 taches de chaque côté.", "J’enlève 3𝑥 de chaque côté.", ["2"]],
  ["M10-3", "12 × 25 = □", 4, "Entoure 4 sachets de 25", "3 groupes de 100.", ["300"]],
  ["M10-3", "52 × 25 = □", 4, "Entoure 4 sachets de 25", "13 groupes de 100.", ["1300"]],
  ["F11-4", "7/9 de □ = 14", 0, "", "", ["2", "18"]],
  ["F11-4", "3/2 de □ = 18", 0, "", "", ["6", "12"]],
  ["F1-2", "3/4 = □", 0, "", "", ["0,75"]],
  ["F1-2", "2 = □/2", 0, "", "", ["4"]],
  ["F1-2", "1/4 = □/100", 0, "", "", ["25"]]
];
// Toucher les cibles une à une, la dernière d'abord ; pour E1-3, trois de
// chaque côté (une cible refusée ne compte pas : on passe à la suivante).
async function gestes(p) {
  let faits = 0;
  for (let i = 0; i < 20; i += 1) {
    const cibles = await p.$$eval("#aide [data-geste]", x => x.map(e => e.getAttribute("data-geste")));
    if (!cibles.length) return faits;
    await p.click(`#aide [data-geste="${cibles[cibles.length - 1]}"]`);
    faits += 1;
    await pause(p, 150);
  }
  return faits;
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [360, 740, "petit-tel"], [390, 664, "tel"], [820, 1180, "tablette"], [1366, 657, "portable"], [1440, 900, "ordi"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    for (const [cle, texte, nbGestes, avant, apres, reponses] of CAS) {
      await cas(`${cle} : ${texte}`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        assert.equal(await poser(p, cle, texte), true, `${texte} posé`);
        await pause(p, 300);
        const regarder = async quoi => {
          await tient(p, quoi);
          if (largeur >= 360) assert.equal(await validerVisible(p), true, `${quoi} : « Valider » à l'écran`);
          // (Règle de Gwenaël, 23/12 : la case cherchée garde son « ? », qui se remplit à la frappe — un par case, pas plus.)
          const cases = await p.evaluate(() => document.querySelectorAll("#aide [data-cherche]").length);
          assert.ok(((await aideTexte(p)).match(/\?/g) || []).length <= Math.max(1, cases), `${quoi} : un « ? » par case, pas plus, dans l'aide`);
        };
        await photo(p, `${cle}-${appareil}-debut`);
        if (nbGestes) {
          assert.ok(espaces(await texteEcran(p)).includes(avant), `la phrase « ${avant} »`);
          assert.ok(await p.$$eval("#aide [data-geste]", x => x.every(e => { const r = e.getBoundingClientRect(); return r.width >= 20 && r.height >= 20; })) || largeur < 360, "des cibles assez grandes");
          assert.equal(await gestes(p), nbGestes, "le nombre de touchers");
          await pause(p, 1000);
          assert.ok(espaces(await texteEcran(p)).includes(apres), `la phrase « ${apres} »`);
        }
        await regarder("après le geste");
        for (const [k, r] of reponses.entries()) {
          await toucher(p, r);
          if (cle !== "F1-2" || !texte.includes("/100")) assert.ok(await p.$$eval("#aide .dc-miroir, #aide [data-case], #aide .dc-case-tape, #aide .dc-case-tape *", (x, t) => x.some(e => e.textContent.replace(/\s/g, "") === t), r), `${r} s'écrit dans le dessin`);
          await regarder(`${r} tapé`);
          await photo(p, `${cle}-${appareil}-tape-${k + 1}`);
          await valider(p);
        }
        await pause(p, 200);
        assert.match(await bulle(p), /Bravo|Juste|juste/);
        await photo(p, `${cle}-${appareil}-fin`);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
