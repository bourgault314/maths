// Recette des écrans du lot « une autre aide » (choix de Gwenaël du
// 18/12/2026 : pas de pastille ; « Je ne sais pas » à gauche, Valider à
// droite, planche N11b ; « Aide suivante » quand le calcul « Avec le
// dessin » a une autre aide). La vraie page, un élève connecté par code
// (serveur simulé), J'apprends d'« Ajouter 9 » (A5-1) repris aux cas.
//
//   node tests/defi-calcul-lot-autre-facon-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-autre-facon-ecrans.cjs
//   Tailles : 320 × 568, 360 × 740, 390 × 664 (téléphones), 768 × 1024 (tablette), 1366 × 657, 1440 × 900.
//
// À chaque taille : le cas « 31 + 9 » (finit par 1) ; « Montre-moi » → le
// dessin (le calcul en ligne, 41 + 9 = 40 + 1 + 9…) ; le bouton dit « Aide suivante », à gauche de
// Valider, loin de ⌫ ; touché → l’autre aide sur le MÊME calcul (planche N14)
// avec la droite, et le bouton redit « Je ne sais pas ».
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
  const q = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return {l: r.left, t: r.top, r: r.right, b: r.bottom}; };
  const aide = document.getElementById("aide");
  const svg = aide && !aide.hidden ? aide.querySelector(":scope > svg, svg") : null;
  return {
    calcul: window.__MATHSGO_DEFI_CALCUL_TEST__.calcul().texte,
    role: (document.body.innerText.match(/Avec le schéma|Pareil, sans aide|Essaie seul/) || [""])[0],
    skip: document.getElementById("skip").textContent, valider: document.getElementById("validate").textContent,
    // (Lot « calcul en ligne » : le tableau de 41 + 9 est devenu la ligne
    // « 41, c'est 40 + 1 » : 41 + 9 = 40 + 1 + 9 = 40 + 10 = 50.)
    ligne: Boolean(aide && !aide.hidden && /c[’']est \d+ \+ 1\b/.test(aide.textContent.replace(/[\u00a0\u202f]/g, " "))),
    droite: Boolean(svg && [...svg.querySelectorAll("text")].some(t => /^\+ ?10$/.test(t.textContent.trim()))),
    rSkip: q("#skip"), rVal: q("#validate"), rBs: q('#play [data-key="backspace"]')
  };
});
const reprendre = p => p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.reprendre("A5", 1, 1));

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [360, 740, "petit-tel"], [390, 664, "tel"], [768, 1024, "tablette"], [1366, 657, "ordi-bas"], [1440, 900, "ordi"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    await cas("« Aide suivante » à gauche de Valider : l'autre aide sur le même calcul, puis retour", async () => {
      let ouvert = null;
      for (let essai = 0; essai < 25 && !ouvert; essai += 1) {
        const o = await ouvrir(nav, base, largeur, hauteur);
        assert.equal(await reprendre(o.p), true, "repris aux cas");
        await pause(o.p, 600);
        if (/^[2-8]1 \+ 9/.test((await etat(o.p)).calcul)) ouvert = o; else await o.ctx.close();
      }
      assert.ok(ouvert, "le cas « finit par 1 » vient en premier une fois");
      const {ctx, p, erreurs} = ouvert;
      let e = await etat(p);
      assert.equal(e.role, "Essaie seul");
      assert.equal(e.skip, "Montre-moi");
      await p.click("#skip"); await pause(p, 600);
      e = await etat(p);
      assert.equal(e.role, "Avec le schéma");
      assert.ok(e.ligne, "le calcul en ligne");
      assert.equal(e.skip, "Aide suivante", "une autre aide existe");
      // La place : à gauche de Valider, sur la même ligne, loin de ⌫.
      assert.ok(e.rSkip.r <= e.rVal.l, `à gauche de Valider (${Math.round(e.rSkip.r)} / ${Math.round(e.rVal.l)})`);
      assert.ok(Math.abs(e.rSkip.t - e.rVal.t) < 30, "même ligne");
      assert.ok(e.rSkip.l >= e.rBs.r || e.rSkip.r <= e.rBs.l - 40 || e.rSkip.t - e.rBs.b > 40, "pas sous ⌫");
      assert.ok(e.rVal.b <= hauteur + 1, `Valider à l'écran (${Math.round(e.rVal.b)} / ${hauteur})`);
      await tient(p, "le dessin");
      await photo(p, `${appareil}-1-aide-suivante`);
      const avant = e.calcul;
      // (Planche N14, 19/12/2026 : « Aide suivante » passe à l'aide d'après
      // sur le MÊME calcul — sans correction, rien n'est compté.)
      await p.click("#skip"); await pause(p, 1500);
      e = await etat(p);
      assert.equal(e.role, "Avec le schéma");
      assert.equal(e.calcul, avant, "le même calcul");
      assert.equal(e.valider, "Valider", "pas de correction");
      assert.ok(e.droite && !e.ligne, "l'autre aide : la droite");
      assert.equal(e.skip, "Aide suivante", "le tour continue");
      await photo(p, `${appareil}-2-la-droite`);
      // Encore « Aide suivante » : retour à la première aide (31 + 9 : pas de perles).
      await p.click("#skip"); await pause(p, 1500);
      e = await etat(p);
      assert.equal(e.calcul, avant);
      assert.ok(e.ligne && !e.droite, "retour au calcul en ligne");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
