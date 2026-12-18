// Recette des écrans du lot « aides de la recherche » de Défi calcul
// (18/12/2026, planches V1 à V8 validées par Gwenaël). La vraie page, un
// élève connecté par code (serveur simulé).
//
//   node tests/defi-calcul-aides-recherche-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-aides-recherche-ecrans.cjs
//   Tailles : 320 × 568, 360 × 740, 390 × 664 (téléphones), 1440 × 900 (ordinateur).
//   SORTIE=captures/ … : les captures. TAILLES=360,390 : seulement ces largeurs.
//
// À chaque taille, « Avec le dessin », une question à la fois : on répond à
// chaque étape ; la phrase attendue est à l'écran ; la dernière ligne (le
// calcul) se complète seule quand il le faut ; « Bravo » ; « Valider » reste
// à l'écran ; pas de défilement de côté ; aucune erreur de la page.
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
// Une réponse écrite (« 8/3 », « 7√6 », « 5,5 ») : chaque morceau, puis Valider.
async function repondre(p, ecrite) { for (const morceau of String(ecrite).split(/[\/√]/)) { await toucher(p, morceau); await valider(p); } }
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); numero += 1; await p.screenshot({path: path.join(SORTIE, `${String(numero).padStart(2, "0")}-${nom}.png`)}); }
async function tient(p, quoi) {
  const large = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.equal(large, true, `${quoi} : pas de défilement de côté`);
}
const poser = (p, cle, texte) => p.evaluate(([m, n, t]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, "image"), [...cle.split("-").map((x, i) => i ? +x : x), texte]);
const etapes = p => p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.etapesDessin());
const bulle = p => p.evaluate(() => document.querySelector("#answer-feedback").textContent);
// La plus petite hauteur d'un texte du dessin, en pixels à l'écran.
const plusPetitTexte = p => p.evaluate(() => Math.min(...[...document.querySelectorAll("#aide svg text")].filter(t => t.textContent.trim()).map(t => t.getBoundingClientRect().height)));

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
const poserAvec = (p, cle, texte, outil) => p.evaluate(([m, n, t, o]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, o), [...cle.split("-").map((x, i) => i ? +x : x), texte, outil]);
// « Valider » entier à l'écran (le dessin ne le pousse pas dehors).
const validerVisible = p => p.evaluate(() => { const r = document.getElementById("validate").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; });
const aideTexte = p => p.evaluate(() => (document.querySelector("#aide svg") || {}).textContent || "");

const texteEcran = p => p.evaluate(() => document.getElementById("play").innerText);
const CAS = [
  // [nom, étoile, calcul, réponses, phrase à l'écran, la ligne du calcul se complète seule]
  ["V1 13 − 9 : on avance", "A1-3", "13 − 9 = □", ["1", "4"], "De 9, j’avance jusqu’à 13.", false],
  ["V2 perles dans la barre", "A1-4", "□ + 6 = 7", ["1"], "", false],
  ["V3 93 − 79 : on avance", "A7-2", "93 − 79 = □", ["1", "14"], "", false],
  ["V4 32 × 4 en doublant", "M6-1", "32 × 4 = □", ["64", "128"], "", true],
  ["V5 double de 33 en découpant", "M1-3", "double de 33 = □", ["60", "6", "66"], "", true],
  ["V6 179 − 47 = □ − 44, même écart", "C3-2", "179 − 47 = □ − 44", ["3", "176"], "Les deux nombres reculent ensemble", true],
  ["V7 64 ÷ 4 par moitiés", "M13-1", "64 ÷ 4 = □", ["32", "16"], "", true],
  ["V7 16 × 99", "M9-2", "16 × 99 = □", ["1600", "1584"], "", true],
  ["V7 3/4 de 8 billes", "F4-1", "3/4 de 8 billes, c’est □ billes.", ["2", "6"], "", true],
  ["V7 12²", "X1-2", "12² = □", ["120", "24", "144"], "", true],
  ["V8 607 − 40 en dizaines", "A3-2", "607 − 40 = □", ["56", "567"], "607, c’est 60 dizaines et 7 unités. J’enlève 4 dizaines.", false]
];

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [360, 740, "petit-tel"], [390, 664, "tel"], [1440, 900, "ordi"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    for (const [nom, cle, texte, reponses, phrase, finSeule] of CAS) {
      await cas(`${nom}`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        assert.equal(await poser(p, cle, texte), true, `${texte} posé`);
        await pause(p, 300);
        if (phrase) assert.ok(espaces(await texteEcran(p)).includes(phrase), `la phrase « ${phrase} »`);
        if (cle === "A1-4") assert.ok(await p.evaluate(() => document.querySelectorAll("#aide svg circle").length >= 7), "les perles");
        await tient(p, cle);
        if (largeur >= 360) assert.equal(await validerVisible(p), true, "« Valider » à l'écran");
        await photo(p, `${cle}-${appareil}-debut`);
        for (const [k, r] of reponses.entries()) {
          await toucher(p, r);
          if (k === 0 && reponses.length > 1) await photo(p, `${cle}-${appareil}-tape`);
          await valider(p);
          if (k < reponses.length - 1) assert.equal((await etapes(p)).etape, k + 1, `l'étape ${k + 2} arrive`);
        }
        await pause(p, 200);
        assert.match(await bulle(p), /Bravo|Juste|juste/);
        if (finSeule) {
          const fin = await p.evaluate(() => { const b = document.querySelector(".dc-fin-seule .inline-answer"); return b ? b.textContent : null; });
          assert.equal(espaces(fin).replace(/\s/g, ""), reponses[reponses.length - 1], "la ligne du calcul s'est complétée");
        }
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
