// Recette du lot « l'élève choisit son aide » (planche N14, choix de
// Gwenaël du 19/12/2026) : dans les cas de J'apprends, « Aide suivante »
// (un vrai bouton) passe d'une aide à l'autre sur le MÊME calcul — le
// schéma, l'outil (le boulier), puis retour ; « Leçon » en haut à droite (planche N15) ; plus de bulle quand il
// reprend aux cas. La vraie page, un élève connecté par code (serveur
// simulé), J'apprends de « Retrancher depuis une dizaine entière » (A11-2).
//
//   node tests/defi-calcul-lot-choisir-son-aide-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-choisir-son-aide-ecrans.cjs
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



const etat = p => p.evaluate(() => {
  const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return {l: b.left, t: b.top, r: b.right, b: b.bottom, vu: getComputedStyle(e).visibility === "visible" && b.width > 0}; };
  return {
    calcul: window.__MATHSGO_DEFI_CALCUL_TEST__.calcul().texte,
    role: (document.getElementById("seance-fil") || {}).textContent || "",
    skip: document.getElementById("skip").textContent, bouton: document.getElementById("skip").classList.contains("aide-suivante"),
    perles: Boolean(document.querySelector("#aide .perles-scene")),
    ligne: Boolean(document.querySelector("#aide svg.dc-decimaux-en-ligne")),
    rSkip: r("#skip"), rVal: r("#validate")
  };
});

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [390, 664, "tel"], [768, 1024, "tablette"], [1366, 657, "ordi-bas"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    await cas("le tour : le schéma, le boulier, puis retour, sur le même calcul", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.reprendre("A11", 2, 1)), true);
      await pause(p, 600);
      let e = await etat(p);
      assert.equal(e.role, "Essaie seul");
      await p.click("#skip"); await pause(p, 800);
      e = await etat(p);
      const calcul = e.calcul;
      assert.equal(e.role, "Avec le schéma");
      assert.ok(e.ligne, "le calcul en ligne");
      assert.equal(e.skip, "Aide suivante");
      assert.ok(e.bouton, "un vrai bouton");
      assert.ok(e.rSkip.r <= e.rVal.l + 1, "à gauche de Valider");
      await tient(p, "le schéma");
      await photo(p, `${appareil}-1-schema`);
      await p.click("#skip"); await pause(p, 1200);
      e = await etat(p);
      assert.equal(e.calcul, calcul, "le même calcul");
      assert.equal(e.role, "Avec les perles");
      assert.ok(e.perles, "le boulier");
      assert.ok(e.rSkip.vu, "« Aide suivante » visible avant le geste");
      assert.ok(!e.rVal.vu, "Valider après le geste seulement");
      assert.ok(e.rSkip.b <= hauteur + 1, `« Aide suivante » à l'écran (${Math.round(e.rSkip.b)} / ${hauteur})`);
      await tient(p, "le boulier");
      await photo(p, `${appareil}-2-boulier`);
      await p.click("#skip"); await pause(p, 1200);
      e = await etat(p);
      assert.equal(e.calcul, calcul);
      assert.ok(e.ligne && !e.perles, "retour au schéma");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("CE1 : d'abord le rappel écrit, au-dessus du calcul, puis le schéma", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.reprendre("A2", 6, 1)), true);
      await pause(p, 600);
      await p.click("#skip"); await pause(p, 800);
      let e = await etat(p);
      const calcul = e.calcul;
      assert.equal(e.role, "Un rappel");
      const r = await p.evaluate(() => {
        const ph = document.querySelector("#aide .dc-rappel"); const ex = document.getElementById("expression");
        return ph && ex ? {texte: ph.textContent, bas: ph.getBoundingClientRect().bottom, haut: ex.getBoundingClientRect().top} : null;
      });
      assert.ok(r, "la phrase");
      assert.match(r.texte, /c’est \d+ dizaines et \d unités/);
      assert.ok(r.bas <= r.haut + 1, "au-dessus du calcul");
      assert.ok(e.rVal.b <= hauteur + 1, `Valider à l'écran (${Math.round(e.rVal.b)} / ${hauteur})`);
      await tient(p, "le rappel");
      await photo(p, `${appareil}-0-rappel`);
      await p.click("#skip"); await pause(p, 1200);
      e = await etat(p);
      assert.equal(e.calcul, calcul);
      assert.equal(e.role, "Avec le schéma");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("plus de bulle de reprise au milieu de l'exercice", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.reprendre("A11", 2, 1)), true);
      await pause(p, 600);
      assert.equal(await p.locator(".dc-revoir-lecon").count(), 0, "pas de lien");
      assert.ok(await p.isHidden("#annonce"), "pas de bulle");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("« Leçon » en haut à droite : aux cas, toute la leçon ; pas pendant la leçon ni Je tente", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.reprendre("A11", 2, 1)), true);
      await pause(p, 600);
      assert.ok(await p.isVisible("#bouton-lecon"), "le bouton aux cas");
      const r = await p.evaluate(() => { const b = id => document.getElementById(id).getBoundingClientRect(); const l = b("bouton-lecon"), m = b("game-menu"), c = b("question-card"); return {haut: Math.abs(l.top - m.top), droite: c.right - l.right, sousLeCalcul: l.bottom <= c.top}; });
      assert.ok(r.haut <= 1, "à la hauteur de la flèche");
      assert.ok(Math.abs(r.droite) <= 2, `à droite (${r.droite})`);
      assert.ok(r.sousLeCalcul, "au-dessus de l'exercice");
      await tient(p, "le bouton Leçon");
      await photo(p, `${appareil}-3-lecon`);
      await p.click("#bouton-lecon"); await pause(p, 1200);
      assert.match(await p.evaluate(() => document.body.innerText), /On te montre/);
      assert.ok(await p.isHidden("#bouton-lecon"), "pas pendant la leçon");
      assert.equal(await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.tenter("A11", 2)), true);
      await pause(p, 800);
      assert.ok(await p.isHidden("#bouton-lecon"), "pas dans Je tente");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
