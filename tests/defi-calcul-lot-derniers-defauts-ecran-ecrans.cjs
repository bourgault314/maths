// Recette des écrans du lot « derniers défauts d'écran » de Défi calcul
// (23/12/2026). Règle de Gwenaël : rien ne bouge ni ne grandit à l'écran
// pendant qu'on répond.
//
//   node tests/defi-calcul-lot-derniers-defauts-ecran-ecrans.cjs
//   Safari : NAVIGATEUR=webkit … ; SORTIE=captures/ … ; TAILLES=360,390 …
//
// 1. D'une étape à l'autre d'une aide, le clavier, le haut du dessin, sa
//    taille et l'encadré du calcul restent à leur place, aux quatre tailles.
// 2. Le tableau de « Développer » n'a qu'un « ? », celui de la case où l'on
//    tape, et le « − » déjà écrit dans le calcul est dans la case.
// 3. « À retenir » de F15-1 au téléphone : aucun texte sous 11 px, les deux
//    boutons à l'écran, rien ne défile.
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


// [étoile, calcul] : les étoiles relevées le 23/12, une par sorte de dessin.
const FIXES = [
  ["F10-1", "1/2 + 1/3 = □/6"], ["F10-2", "2/9 + 5/6 = □/□"], ["F15-2", "1/6 + 5/9 = □/□"], ["D11-1", "0,3 × 7 = □"], ["D9-1", "8,28 × 5 = □"], ["D9-2", "19,2 × 50 = □"],
  ["E2-3", "5 − 5𝑥 ⩾ −5 ⟺ 𝑥 □ □"], ["P3-2", "180 = □/100 × 1 200"], ["R5-3", "7 × (−2) × (−3) = □"], ["R5-2", "(−8) × □ = −24"], ["C5-1", "4 × 28 − 4 × 8 = □"],
  // (Un calcul tiré : les étoiles dont le texte change d'un tirage à l'autre.)
  ["D11-2", null], ["D12-1", null], ["X9-2", null], ["F11-4", null], ["F5-1", null], ["F5-2", null], ["F13-1", null], ["P6-1", null], ["P9-1", null], ["W1-2", null], ["W1-3", null],
  ["X9-1", null], ["R3-1", null], ["E1-3", null], ["L4-1", null], ["P8-1", null]
];
const lireEcran = p => p.evaluate(() => {
  const r = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
  const d = r("#aide > svg"), c = r("#expression");
  const e = window.__MATHSGO_DEFI_CALCUL_TEST__.etapesDessin();
  return {clavier: r('#play [data-key="1"]').top, haut: d.top, hauteur: d.height, calcul: c.top, encadre: c.height, etape: e ? e.etape : 0, fin: !e || e.etape >= e.reponses.length - 1};
});

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [390, 664, "tel"], [820, 1180, "tablette"], [1366, 657, "portable"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
    for (const [cle, texte] of FIXES) await cas(`${cle} : rien ne bouge`, async () => {
      const [m, n] = [cle.split("-")[0], Number(cle.split("-")[1])];
      if (texte) assert.equal(await poser(p, cle, texte), true, `${texte} posé`);
      else assert.ok(await p.evaluate(([a, b]) => window.__MATHSGO_DEFI_CALCUL_TEST__.dessinEtapes(a, b, 0, 1), [m, n]), "un calcul à étapes");
      await pause(p, 300);
      const debut = await lireEcran(p);
      await photo(p, `${cle}-${appareil}-1`);
      let vues = 1;
      for (let vu = debut; !vu.fin && vues < 12; vues += 1) {
        await p.evaluate(() => document.getElementById("skip").click());
        await pause(p, 300);
        vu = await lireEcran(p);
        await photo(p, `${cle}-${appareil}-${vues + 1}`);
        for (const quoi of ["clavier", "haut", "hauteur", "calcul", "encadre"]) assert.ok(Math.abs(vu[quoi] - debut[quoi]) <= 1.5, `étape ${vues + 1}, ${quoi} : ${debut[quoi].toFixed(1)} puis ${vu[quoi].toFixed(1)}`);
        await tient(p, `étape ${vues + 1}`);
        assert.equal(await validerVisible(p), true, "« Valider » à l'écran");
      }
      assert.ok(vues > 1, "plusieurs étapes");
    });
    for (const [cle, texte, un, deux, vus] of [["L2-2", "2(2𝑥 − 5) = □𝑥 − □", "4", "10", ["4𝑥", "−10"]], ["L2-3", "40𝑥 − 16 = 8(□𝑥 − □)", "5", "2", ["5𝑥", "−2"]], ["L2-5", "−2(𝑥 + 9) = □𝑥 □", "−2", "−18", ["−2𝑥", "−18"]]]) {
      await cas(`${cle} : un seul « ? » dans le tableau`, async () => {
        assert.equal(await poser(p, cle, texte), true, `${texte} posé`);
        await pause(p, 300);
        const cases = () => p.evaluate(() => [...document.querySelectorAll("#aide svg .dc-miroir")].map(t => t.textContent));
        assert.deepEqual(await cases(), ["?", ""]);
        await toucher(p, un);
        assert.deepEqual(await cases(), [vus[0], ""]);
        await p.evaluate(() => document.querySelectorAll("#expression .inline-answer")[1].click());
        await pause(p, 100);
        assert.deepEqual(await cases(), [vus[0], "?"]);
        await photo(p, `${cle}-${appareil}`);
        await toucher(p, deux);
        assert.deepEqual(await cases(), vus);
        await valider(p);
        assert.match(await bulle(p), /Bravo/);
      });
    }
    if (largeur <= 620) await cas("F15-1 : « À retenir » se lit et tient à l'écran", async () => {
      await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.retenir("F15", 1));
      await pause(p, 300);
      await photo(p, `F15-1-a-retenir-${appareil}`);
      const vu = await p.evaluate(() => ({
        defile: document.documentElement.scrollHeight - innerHeight,
        petits: [...document.querySelectorAll("#result-retenir *")].filter(t => t.getClientRects().length && !t.closest(".sr-only") && [...t.childNodes].some(x => x.nodeType === 3 && x.textContent.trim()))
          .map(t => { const svg = t.closest("svg"); const m = svg && t.getScreenCTM ? t.getScreenCTM() : null; return [parseFloat(getComputedStyle(t).fontSize) * (m ? Math.hypot(m.a, m.b) : 1), t.textContent]; }).filter(([px]) => px < 10.95)
      }));
      assert.deepEqual(vu.petits, []);
      assert.ok(vu.defile <= 1, `défile de ${vu.defile} px`);
    });
    await cas("aucune erreur de page", async () => { assert.deepEqual(erreurs, []); });
    await ctx.close();
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
