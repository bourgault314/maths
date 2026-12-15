// Recette des écrans du lot « les retours » de Défi calcul (07/12/2026,
// planches R-1 à R-5 validées par Gwenaël le 07/12). La vraie page, servie
// en local ; le serveur de suivi simulé.
//
//   node tests/defi-calcul-lot-retours-ecrans.cjs
//   SORTIE=captures/ … : les captures.
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) — douze étoiles
// (CP et 5e) gagnées du premier coup le 30 novembre, qui reviennent toutes
// le 7 décembre :
//   carte      « 12 étoiles reviennent aujourd’hui » au-dessus du bouton, la flèche bleue sur les six du CP,
//              « Avant : tes calculs du jour, 4 minutes environ. » ;
//   paquet     « 1 / 21 », le nom de l'étoile au-dessus du calcul ; un faux :
//              « Un autre pareil, pour vérifier. » ; une autre sorte ratée
//              puis retrouvée : « un calcul raté : il revient demain » ; le
//              bilan « Tes calculs du jour sont faits. », les 12 étoiles,
//              « Encore des calculs du jour » ; il lance un autre paquet ;
//   panneau    « Elle revient … , dans tes calculs du jour. » ;
//   essai      ?essai=1 : le bandeau, « Essai : gagner cette étoile sans
//              jouer », « + 7 j » : elle revient « aujourd'hui » ; rien sur
//              l'appareil (localStorage vide).
"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const CARTE = CORE.carte();
let JOUR = "2026-11-09";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = process.env.AVANT === "1";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const BLEU = "rgb(7, 85, 184)";
const FORMATS = [["telephone", 390, 844], ["ordinateur", 1366, 657]];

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
const appel = (p, n, ...a) => p.evaluate(([n, a]) => window.__MATHSGO_DEFI_CALCUL_TEST__[n](...a), [n, a]);
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const texte = (p, s) => p.evaluate(sel => { const e = document.querySelector(sel); return e ? e.innerText : ""; }, s).then(espaces);
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
let echecs = 0;
async function cas(nom, f) {
  if (process.env.SEUL && !nom.includes(process.env.SEUL)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
async function ouvrir(nav, base, largeur, hauteur, {reglages = {}, parcours = null, code = true, requete = ""} = {}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(avecCode => { try { if (!sessionStorage.getItem("__recette")) { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("__recette", "1"); } if (avecCode) sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; }, code);
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages});
    if (c.lire) return ok({ok: true, existe: true, parcours: parcours || P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE + requete);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}

const reponse = p => p.evaluate(() => { const T = window.__MATHSGO_DEFI_CALCUL_TEST__; const C = window.MATHSGO_DEFI_CALCUL_CORE; const c = T.calcul(); return c ? C.ecrireReponse(c, c.reponse) : null; });
async function repondre(p, juste) {
  const r = juste ? await reponse(p) : "9999";
  await p.keyboard.type(String(r).replace(/[\s\u00a0\u202f]/g, "").replace(/\u2212/g, "-"));
  await pause(p, 100);
  await p.keyboard.press("Enter");
  await pause(p, 400);
}
const etat = p => p.evaluate(() => ({compte: document.querySelector("#question-count").textContent, nom: document.querySelector("#nom-etoile").hidden ? "" : document.querySelector("#nom-etoile").textContent,
  annonce: document.querySelector("#annonce").hidden ? "" : document.querySelector("#annonce").textContent,
  jeu: !document.querySelector("#play").hidden, bouton: document.querySelector("#validate").textContent})).then(e => Object.assign(e, {compte: espaces(e.compte), nom: espaces(e.nom), annonce: espaces(e.annonce)}));
const calculEnCours = p => p.evaluate(() => { const c = window.__MATHSGO_DEFI_CALCUL_TEST__.calcul(); return c ? {cle: `${c.module}-${c.niveau}`} : null; });
async function cliquer(p, re) {
  const ok = await p.evaluate(src => { const r = new RegExp(src); const b = [...document.querySelectorAll("button")].find(x => x.getClientRects().length && r.test(x.innerText.replace(/\s+/g, " ").trim())); if (b) b.click(); return Boolean(b); }, re.source);
  assert.ok(ok, `le bouton ${re}`);
  await pause(p, 1200);
}
// Joue le paquet : `faux(i, etat, cle)` dit si la réponse i est fausse.
// Rend la liste des écrans vus (compte, nom, annonce).
async function jouerPaquet(p, faux = () => false) {
  const vus = [];
  for (let i = 0; i < 60; i += 1) {
    const e = await etat(p);
    if (!e.jeu) return vus;
    if (e.bouton !== "Valider") { await p.click("#validate"); await pause(p, 1200); continue; }
    const c = await calculEnCours(p);
    vus.push(Object.assign({cle: c && c.cle}, e));
    await repondre(p, !faux(vus.length - 1, e, c && c.cle));
    await pause(p, 2600);
    const apres = await etat(p);
    if (apres.jeu && apres.bouton !== "Valider") { await p.click("#validate"); await pause(p, 1200); }
  }
  return vus;
}

const KEVIN = ["A1-1", "A1-4", "A1-5", "A10-1", "A2-1", "M1-1", "R1-1", "R2-1", "C2-1", "D11-2", "D13-1", "X1-1"];
function progression() {
  let p = P.creerParcours();
  for (const cle of KEVIN) {
    const [m, n] = cle.split("-");
    const nb = CORE.tailleTentative(cle);
    const r = P.appliquerTentative(p, {module: m, niveau: Number(n), reponses: Array.from({length: nb}, () => ({juste: true, ms: 2000}))}, {aujourdhui: "2026-11-30", carte: CARTE, palier: 8});
    assert.ok(!r.refuse, cle);
    p = r.parcours;
  }
  return p;
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch();
  const depart = progression();
  const reglages = {"defi-calcul": {etage: 8}};
  for (const [format, largeur, hauteur] of FORMATS) {
    console.log(`${format} (${largeur} × ${hauteur})`);
    await cas(`${format} · la carte, le paquet de 30 points, le bilan, « Encore »`, async () => {
      JOUR = "2026-12-07";
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {parcours: depart, reglages});
      assert.match(await texte(p, "#carte-reviennent"), /^\d+ calculs du jour, sur \d+ étoiles$/); // (lot « l’étoile qui a tenu » : les calculs, sur combien d’étoiles)
      assert.match(await texte(p, "#carte-continuer"), /Avant : tes calculs du jour, 4 minutes environ\./);
      // La flèche bleue sur chaque étoile de l'étage qui revient aujourd'hui (les six du CP).
      assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll("#carte-lignes .ck-case")].filter(b => b.querySelector(".ck-revient")).map(b => b.dataset.cle).sort()),
        ["A1-1", "A1-4", "A1-5", "A10-1", "A2-1", "M1-1"]);
      await tient(p, largeur, hauteur, "la carte");
      await photo(p, `${format}-1-carte`);
      await cliquer(p, /^Commencer/);
      const premier = await etat(p);
      assert.match(premier.compte, /^1 \/ 2[0-9]$/);
      assert.ok(premier.nom.length > 3, "le nom de l'étoile au-dessus du calcul");
      await photo(p, `${format}-2-calcul`);
      // Le 1er calcul faux : un autre pareil ; une autre sorte (après les 12
      // calculs qui comptent) fausse puis retrouvée.
      const vus = await jouerPaquet(p, (i, e, cle) => i === 0 || i === 14);
      assert.equal(vus[1].annonce, "Un autre pareil, pour vérifier.");
      assert.equal(vus[1].cle, vus[0].cle);
      assert.equal(vus[1].nom, vus[0].nom);
      assert.equal(vus[15].annonce, "Un autre pareil, pour vérifier.");
      const t = await texte(p, "#result");
      assert.match(t, /Tes calculs du jour sont faits\./);
      assert.match(t, /Tes étoiles du jour · 12 gardées sur 12/);
      const lignes = await p.evaluate(() => [...document.querySelectorAll(".ck-etoile-jour")].map(l => l.innerText.replace(/\s+/g, " ").trim()));
      assert.equal(lignes.length, 12);
      assert.equal(lignes.filter(l => / un calcul raté : il revient demain$/.test(l)).length, 2, lignes.join(" / "));
      assert.equal(lignes.filter(l => / tient : revient dans 2 semaines$/.test(l)).length, 10, lignes.join(" / "));
      assert.match(t, /Encore des calculs du jour si tu veux, un autre paquet/);
      await photo(p, `${format}-3-bilan`);
      // « Encore » : un autre paquet, rien n'est imposé.
      await cliquer(p, /^Encore des calculs du jour/);
      const encore = await etat(p);
      assert.equal(encore.jeu, true);
      assert.match(encore.compte, /^1 \/ \d+$/);
      assert.ok(encore.nom.length > 3);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · le panneau dit quand l'étoile revient`, async () => {
      JOUR = "2026-12-03";
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {parcours: depart, reglages});
      await p.evaluate(() => document.querySelector('#carte-lignes [data-cle="A1-1"]').click());
      await pause(p, 400);
      assert.match(await texte(p, "#panneau-corps"), /^Elle revient lundi 7 décembre, dans tes calculs du jour\./);
      const couleur = await p.evaluate(() => getComputedStyle(document.querySelector(".ck-date-retour")).color);
      assert.equal(couleur, BLEU);
      await photo(p, `${format}-4-panneau`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · le mode d'essai : jour suivant, + 7 j, recommencer`, async () => {
      JOUR = "2026-12-07";
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {code: false, requete: "&prof=1"});
      assert.match(await texte(p, "#prof-pilule"), /Mode d’essai/);
      await p.evaluate(() => document.querySelector("#prof-essai").click());
      await p.waitForURL(/essai=1/);
      for (let i = 0; i < 30; i += 1) await pause(p, 100);
      assert.equal(await texte(p, "#essai-bandeau"), "Essai · jour 1 (lun. 7 déc.) · Quitter Jour suivant → · + 7 j · Recommencer");
      assert.equal(await p.evaluate(() => document.querySelector("#prof-pilule").hidden), true);
      await p.evaluate(() => document.querySelector('#carte-lignes [data-cle="A1-1"]').click());
      await pause(p, 400);
      await cliquer(p, /^Essai : gagner cette étoile sans jouer$/);
      await p.evaluate(() => document.querySelector('#carte-lignes [data-cle="A1-1"]').click());
      await pause(p, 400);
      assert.match(await texte(p, "#panneau-corps"), /^Elle revient lundi 14 décembre/);
      assert.equal(await p.evaluate(() => localStorage.length), 0, "rien sur l'appareil");
      await photo(p, `${format}-5-essai`);
      await p.evaluate(() => document.querySelector("#essai-semaine").click());
      await p.waitForLoadState();
      for (let i = 0; i < 30; i += 1) await pause(p, 100);
      assert.equal(await texte(p, "#essai-jour"), "Essai · jour 8 (lun. 14 déc.)");
      assert.equal(await texte(p, "#carte-reviennent"), "1 étoile revient aujourd’hui");
      await p.evaluate(() => document.querySelector('#carte-lignes [data-cle="A1-1"]').click());
      await pause(p, 400);
      assert.match(await texte(p, "#panneau-corps"), /^Elle revient aujourd’hui, dans tes calculs du jour\./);
      assert.equal(await p.evaluate(() => Boolean(document.querySelector('#carte-lignes [data-cle="A1-1"] .ck-revient'))), true, "la flèche du jour du retour");
      await p.evaluate(() => document.querySelector("#essai-recommencer").click());
      await p.waitForLoadState();
      for (let i = 0; i < 30; i += 1) await pause(p, 100);
      assert.equal(await texte(p, "#essai-jour"), "Essai · jour 1 (lun. 7 déc.)");
      assert.equal(await p.evaluate(() => document.querySelector('#carte-lignes [data-cle="A1-1"]').className.includes("gagnee")), false, "le parcours d'essai est effacé");
      assert.equal(await p.evaluate(() => localStorage.length), 0);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} échec(s)` : "Tout est vert.");
  process.exit(echecs ? 1 : 0);
})();
