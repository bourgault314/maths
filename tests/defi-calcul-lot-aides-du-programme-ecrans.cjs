// Recette des écrans du lot « aides du programme » (planches validées par Gwenaël
// le 23/12/2026). La vraie page, un élève connecté par code (serveur simulé).
//
//   node tests/defi-calcul-lot-aides-du-programme-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-aides-du-programme-ecrans.cjs
//   SORTIE=dossier garde les images. SEULEMENT="un bout du nom" ne joue que ces cas-là.
//   Tailles : 320 × 568, 390 × 664 (téléphones), 844 × 390 (téléphone couché),
//   768 × 1024 (tablette), 1366 × 657 (ordinateur).
//
// À chaque taille, chaque dessin du lot : ce qui est écrit dedans, rien qui
// dépasse, et le calcul se fait jusqu'au bout. Puis les deux cartes « À
// retenir » qui gardaient un « ? » (M14-1, X6-1).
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
async function ouvrir(nav, base, largeur, hauteur, mouvement = "reduce") {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: mouvement});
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
const poser = (p, cle, texte, mode = "image") => p.evaluate(([m, n, t, o]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, o), [...cle.split("-").map((x, i) => i ? +x : x), texte, mode]);
const etapes = p => p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.etapesDessin());
const bulle = p => p.evaluate(() => document.querySelector("#answer-feedback").textContent);
// La plus petite hauteur d'un texte du dessin, en pixels à l'écran.
const plusPetitTexte = p => p.evaluate(() => Math.min(...[...document.querySelectorAll("#aide svg text")].filter(t => t.textContent.trim()).map(t => t.getBoundingClientRect().height)));

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}

// [étoile, calcul, ce que le dessin écrit, ce qu'il n'écrit pas]
const CALCULS = [
  // Le détour seulement quand il sert.
  ["A5-2", "71 + 19 = □", [/71, c’est 70 \+ 1/], [/\+ ?20/, /− ?1$/m]],
  ["A5-2", "47 + 19 = □", [/^\+ ?20$/m, /^− ?1$/m], []],
  ["A5-3", "51 + 18 = □", [/^\+ ?10$/m, /^\+ ?8$/m], [/^− ?2$/m]],
  ["A5-3", "51 + 8 = □", [/unités/i], [/^− ?2$/m]],
  ["A6-2", "69 − 19 = □", [/^− ?10$/m, /^− ?9$/m], [/^\+ ?1$/m]],
  ["A6-3", "358 − 8 = □", [/unités/i], [/^\+ ?2$/m]],
  ["A6-3", "71 − 18 = □", [/^− ?20$/m, /^\+ ?2$/m], []],
  // 6 × 10, c'est 6 dizaines : le tableau.
  ["M4-8", "6 × 10 = □", [/dizaines/i, /unités/i], []],
  // Le tableau à flèches, chaque nombre a son unité dans le calcul.
  ["P7-1", "4 h → 300 L ; 6 h → □ L", [/÷ ?2/, /150|\?/], []],
  ["P7-2", "3 kg → 12 € ; □ kg → 20 €", [/÷ ?3/], []],
  // Trois décimales au plus, une colonne par chiffre.
  ["N1-1", "8,24 □ 8,240", [/centièmes/i, /millièmes/i], [/8,2400/]]
];
const lireDessin = p => p.evaluate(() => [...document.querySelectorAll("#aide text, #aide .dc-consigne, #aide p, #aide td, #aide th")].map(t => t.textContent.trim()).join("\n") + "\n" + document.getElementById("aide").innerText).then(t => t.replace(/[\u00a0\u202f]/g, " "));

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [390, 664, "tel"], [844, 390, "couche"], [768, 1024, "tablette"], [1366, 657, "ordi"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
    for (const [cle, texte, dit, tait] of CALCULS) await cas(`${cle} ${texte}`, async () => {
      assert.ok(await poser(p, cle, texte), "le calcul est posé");
      await pause(p, 1500);
      const calcul = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.calcul());
      assert.equal(espaces(calcul.texte), texte);
      // (Une flèche ne vient qu'à son tour : le dessin est lu à chaque étape.)
      let lu = await lireDessin(p);
      await tient(p, texte);
      const nom = `${appareil}-${cle}-${texte.replace(/[^\d]+/g, "_")}`;
      await photo(p, nom);
      // Rien du dessin ne sort de l'écran.
      const dehors = await p.evaluate(() => [...document.querySelectorAll("#aide svg text")].filter(t => { const r = t.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).map(t => t.textContent));
      assert.deepEqual(dehors, [], "aucun texte coupé");
      const e = await etapes(p);
      const bonnes = e ? e.reponses.slice(e.etape, -1) : [];
      for (const b of bonnes) { await repondre(p, b); await pause(p, 1500); lu += `\n${await lireDessin(p)}`; }
      dit.forEach(r => assert.match(lu, r));
      tait.forEach(r => assert.doesNotMatch(lu, r));
      if (cle === "N1-1") { await p.keyboard.press("="); await valider(p); } else await repondre(p, String(calcul.reponse).replace(".", ","));
      await pause(p, 300);
      await photo(p, `${nom}-fin`);
      assert.match(espaces(await bulle(p)), /Bravo|Juste|Oui|Exact|Super|Bien|=/i, "juste");
    });
    for (const [id, n] of [["M14", 1], ["X6", 1]]) await cas(`À retenir ${id}-${n} : plus de « ? »`, async () => {
      await p.evaluate(([m, k]) => window.__MATHSGO_DEFI_CALCUL_TEST__.retenir(m, k, ""), [id, n]);
      await pause(p, 600);
      const lu = await p.evaluate(() => document.getElementById("retenir-image").textContent);
      assert.ok(lu.length > 5, "le dessin est là");
      assert.doesNotMatch(lu, /\?/);
      await photo(p, `${appareil}-retenir-${id}`);
    });
    assert.deepEqual(erreurs, []);
    await ctx.close();
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
