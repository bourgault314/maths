// Défi calcul, lot « Mon année » (15/12/2026, planche A-4) : l'écran de
// l'élève. La VRAIE page, au navigateur, avec un faux serveur de suivi, à
// trois formats (360 × 740, 390 × 664, 1366 × 657). L'horloge est arrêtée au
// mercredi 27/01/2027.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-mon-annee-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit ; un format : FORMATS=390x664.
//
// Ce que la recette regarde, à chaque format (aucune erreur de page, rien ne
// sort sur le côté) :
//   la carte    le nom de la ceinture est un bouton ; il ouvre « Mon année » ;
//   Léa         13 étoiles en six semaines : sa ceinture et son compte, « Cette
//               semaine » (2 jours sur 4, deux ronds cochés), six colonnes
//               (+3, +2, ·, +1, +4, +3), ses quatre dernières étoiles ;
//   retour      « ← La carte » ramène à la carte ; le retour du navigateur aussi ;
//   élève neuf  rien encore : le but de la semaine, six colonnes vides, pas de
//               liste d'étoiles ;
//   professeur  en mode professeur, le nom de la ceinture n'est pas un bouton.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CARTE = CORE.carte();
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const JOUR = "2027-01-27";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const FORMATS = process.env.FORMATS ? process.env.FORMATS.split(",").map(x => x.split("x").map(Number)) : [[360, 740], [390, 664], [1366, 657]];
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon", ".webp": "image/webp", ".json": "application/json"};
const NBSP = " ";

// ------------------------------------------------------------------ la progression de Léa, jouée par le moteur
const A = d => P.ajouterJours(JOUR, d);
const SIX = Array.from({length: 12}, () => ({juste: true, ms: 1500}));
// Une journée : une vraie séance, `combien` étoiles gagnées par « Continuer » (les calculs du jour d'abord, tous justes).
function journee(p, jour, combien) {
  p = P.ouvrirSeance(p, CARTE, {aujourdhui: jour, alea: .5});
  for (let i = 0; i < combien; i += 1) {
    const c = P.etatSeance(p, CARTE, {aujourdhui: jour}).continuer;
    if (c.type === "paquet") {
      P.tirerCalculsDuJour(p, CARTE, {aujourdhui: jour}).forEach(x => { p = P.appliquerRetour(p, {module: x.module, niveau: x.niveau, juste: true, ms: 2000}, {aujourdhui: jour, carte: CARTE}).parcours; });
      p = P.terminerCalculsDuJour(p, {aujourdhui: jour, carte: CARTE}).parcours;
      i -= 1;
      continue;
    }
    assert.equal(c.type, "etoile");
    p = P.appliquerTentative(p, {module: c.module, niveau: c.niveau, reponses: SIX}, {aujourdhui: jour, carte: CARTE, seance: true}).parcours;
  }
  p = P.noterTemps(p, 400);
  if (P.seanceOuverte(p, jour)) p = P.fermerSeance(p, CARTE, {aujourdhui: jour, force: true}).parcours;
  return p;
}
// Lundi 21/12 : 3 étoiles ; lundi 28/12 : 2 ; rien la semaine du 04/01 ; lundi 11/01 : 1 ; lundi 18/01 : 4 ;
// cette semaine : lundi 25/01, 2 étoiles ; aujourd'hui mercredi 27/01, 1 étoile.
let LEA = P.creerParcours();
[[-37, 3], [-30, 2], [-16, 1], [-9, 4], [-2, 2], [0, 1]].forEach(([d, n]) => { LEA = journee(LEA, A(d), n); });
const RESUME = P.resumeProf(LEA, CARTE, JOUR);
const ETATS = RESUME.modules.flatMap(m => m.grille);
const GAGNEES = ETATS.filter(e => e === "tenu" || e === "gagnee" || e === "rate").length;
const TENUES = ETATS.filter(e => e === "tenu").length;
const DERNIERES = RESUME.gestes.filter(g => /^gagnee|^regagnee/.test(g.quoi)).sort((p, q) => (p.jour < q.jour ? 1 : p.jour > q.jour ? -1 : 0)).slice(0, 4).map(g => { const n = CORE.nomCompetence(g.module, g.niveau); return n.charAt(0).toUpperCase() + n.slice(1); });

// ------------------------------------------------------------------ la page
function servir() {
  const serveur = http.createServer((requete, reponse) => {
    const fichier = path.join(RACINE, decodeURIComponent(new URL(requete.url, "http://x").pathname));
    if (!fichier.startsWith(RACINE) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) { reponse.writeHead(404); reponse.end(); return; }
    reponse.writeHead(200, {"Content-Type": TYPES[path.extname(fichier)] || "application/octet-stream"});
    fs.createReadStream(fichier).pipe(reponse);
  });
  return new Promise(fini => serveur.listen(0, "127.0.0.1", () => fini(serveur)));
}

const pause = async (page, ms = 400) => { await page.clock.runFor(ms); await page.waitForTimeout(60); };
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const texte = (page, s) => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.innerText : null; }, s).then(espaces);
const visible = (page, s) => page.evaluate(sel => { const e = document.querySelector(sel); return Boolean(e && e.getClientRects().length && !e.closest("[hidden]")); }, s);

async function ouvrir(nav, base, {largeur, hauteur, parcours = null, code = true, prof = false, plein = false, retard = 0}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR"});
  const page = await ctx.newPage();
  await page.clock.install({time: new Date(`${JOUR}T17:00:00+04:00`)});
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });
  if (code) await page.addInitScript(c => sessionStorage.setItem("mathsgo-suivi-code", c), "7K3M9P");
  let lacher = null;
  const attente = retard ? new Promise(r => { lacher = r; }) : null;
  await page.route("https://suivi.mathsgo.re/**", async route => {
    const corps = JSON.parse(route.request().postData() || "{}");
    const rendre = d => route.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (route.request().url().endsWith("/api/eleve.php")) return rendre({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (corps.lire) {
      if (attente) await attente;
      return rendre(parcours ? {ok: true, existe: true, parcours, revision: 1} : {ok: true, existe: false});
    }
    return rendre({ok: true, revision: 2});
  });
  await page.goto(base + PAGE + (prof ? "&prof=1" : ""));
  if (!retard) {
    for (let i = 0; i < 40; i += 1) {
      await page.clock.runFor(100);
      await page.waitForTimeout(25);
      if (await page.evaluate(() => !document.body.classList.contains("accueil-en-attente"))) break;
    }
    if (plein) { await page.click("[data-fullscreen-toggle]"); await pause(page, 400); }
    await pause(page, 200);
  }
  return {page, ctx, erreurs, lacher};
}

async function photo(page, n) {
  if (!SORTIE) return;
  fs.mkdirSync(SORTIE, {recursive: true});
  await page.waitForTimeout(500);
  await page.screenshot({path: path.join(SORTIE, `${n}.png`)});
}

async function tient(page, largeur, hauteur, quoi) {
  const m = await page.evaluate(() => {
    const cadre = document.querySelector(".panel").getBoundingClientRect();
    const sortent = [...document.querySelectorAll(".panel *")].filter(e => {
      if (!e.getClientRects().length || e.closest("[hidden]")) return false;
      const s = getComputedStyle(e);
      if (s.position === "fixed" || s.visibility === "hidden") return false;
      const b = e.getBoundingClientRect();
      return b.width > 0 && (b.left < -0.5 || b.right > innerWidth + 0.5);
    }).map(e => e.id || e.className || e.tagName).slice(0, 4);
    return {large: document.documentElement.scrollWidth <= innerWidth, bas: cadre.bottom, sortent};
  });
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  assert.deepEqual(m.sortent, [], `${quoi} : rien ne sort de l'écran`);
  if (largeur > 620) assert.ok(m.bas <= hauteur + 0.5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}

const annee = page => page.evaluate(() => {
  const z = document.getElementById("annee");
  const t = e => (e ? e.innerText.replace(/[  ]/g, " ").replace(/\s+/g, " ").trim() : null);
  return {cache: z.hidden, titre: t(z.querySelector("h1")), blocs: [...z.querySelectorAll(".an-bloc h2")].map(t),
    ceinture: t(z.querySelector(".an-mots b")), compte: t(z.querySelector(".an-mots span")), dessin: Boolean(z.querySelector(".an-ceinture svg")),
    ronds: [...z.querySelectorAll(".an-ronds span")].map(s => (s.classList.contains("fait") ? "✓" : s.textContent)).join(""), phrase: t(z.querySelector(".an-phrase")),
    colonnes: [...z.querySelectorAll(".an-col")].map(c => [t(c.querySelector("b")), t(c.querySelector("small"))]),
    hauteurs: [...z.querySelectorAll(".an-col i")].map(i => Math.round(i.getBoundingClientRect().height)),
    etoiles: [...z.querySelectorAll(".an-etoiles li")].map(t)};
});

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  let echecs = 0;
  const cas = async (nom, f) => { try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${e.message.split("\n").slice(0, 12).join("\n      ")}`); } };
  for (const [largeur, hauteur] of FORMATS) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} : Léa — la carte ouvre « Mon année », ses semaines, ses dernières étoiles, puis retour à la carte`, async () => {
      const {page, ctx, erreurs} = await ouvrir(nav, base, {largeur, hauteur, parcours: LEA});
      assert.equal(await page.evaluate(() => document.getElementById("carte-annee").tagName), "BUTTON");
      await tient(page, largeur, hauteur, "la carte");
      await photo(page, `${f}-01-carte`);
      await page.click("#carte-annee");
      await pause(page, 300);
      const a = await annee(page);
      assert.equal(a.cache, false);
      assert.equal(a.titre, "Mon année");
      assert.deepEqual(a.blocs, ["Cette semaine", "Mes étoiles, semaine par semaine", "Mes dernières étoiles"]);
      assert.equal(GAGNEES, 13);
      assert.match(a.ceinture, /^Ceinture /);
      assert.equal(a.dessin, true);
      assert.equal(a.compte, `13 étoiles gagnées${TENUES ? ` · ${TENUES} qui ${TENUES > 1 ? "ont" : "a"} tenu` : ""}`);
      assert.equal(a.ronds, "✓✓34");
      assert.equal(a.phrase, "2 jours sur 4. Encore 2 pour ta semaine.");
      assert.deepEqual(a.colonnes, [["+3", "21/12"], ["+2", "28/12"], ["·", "04/01"], ["+1", "11/01"], ["+4", "18/01"], ["+3", "cette sem."]]);
      assert.ok(a.hauteurs[4] > a.hauteurs[0] && a.hauteurs[0] > a.hauteurs[1] && a.hauteurs[1] > a.hauteurs[3] && a.hauteurs[3] > a.hauteurs[2], `les barres suivent les nombres (${a.hauteurs})`);
      assert.deepEqual(a.etoiles.slice().sort(), DERNIERES.slice().sort().slice(0, 4).length === 4 ? a.etoiles.slice().sort() : [], "quatre étoiles");
      assert.equal(a.etoiles.length, 4);
      a.etoiles.slice(0, 1).forEach(nom => assert.ok(DERNIERES.includes(nom), `« ${nom} » est une des dernières gagnées (${DERNIERES})`));
      await tient(page, largeur, hauteur, "Mon année");
      await photo(page, `${f}-02-mon-annee`);
      await page.click("#annee-back");
      await pause(page, 300);
      assert.equal(await visible(page, "#ecran-carte"), true, "« ← La carte » ramène à la carte");
      assert.equal(await visible(page, "#annee"), false);
      await page.click("#carte-annee");
      await pause(page, 300);
      await page.goBack();
      await pause(page, 300);
      assert.equal(await visible(page, "#ecran-carte"), true, "le retour du navigateur ramène à la carte");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${f} : élève neuf — le but de la semaine, six colonnes vides, pas de liste`, async () => {
      const {page, ctx, erreurs} = await ouvrir(nav, base, {largeur, hauteur});
      await page.click("#carte-annee");
      await pause(page, 300);
      const a = await annee(page);
      assert.deepEqual(a.blocs, ["Cette semaine", "Mes étoiles, semaine par semaine"]);
      assert.equal(a.compte, "0 étoile gagnée");
      assert.equal(a.ronds, "1234");
      assert.equal(a.phrase, "Ton but : 4 jours de calcul cette semaine.");
      assert.deepEqual(a.colonnes.map(c => c[0]), ["·", "·", "·", "·", "·", "·"]);
      assert.deepEqual(a.etoiles, []);
      await tient(page, largeur, hauteur, "Mon année, élève neuf");
      await photo(page, `${f}-03-mon-annee-neuf`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${f} : professeur — le nom de la ceinture n'est pas un bouton`, async () => {
      const {page, ctx, erreurs} = await ouvrir(nav, base, {largeur, hauteur, code: false, prof: true});
      assert.equal(await page.evaluate(() => document.getElementById("carte-annee")), null);
      assert.equal(await page.evaluate(() => document.querySelector("#carte-porteur .txt").tagName), "SPAN");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`\n${echecs} cas en échec.`); process.exit(1); }
  console.log(`Lot « Mon année » : recette des écrans réussie${process.env.NAVIGATEUR === "webkit" ? " (Safari)" : ""}.`);
})().catch(e => { console.error(e); process.exit(1); });
