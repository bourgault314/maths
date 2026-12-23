// Recette des écrans du lot 3e-B de Défi calcul (09/12/2026) : la fin de
// « La 3e » (cachée sans réglage) — une étoile au bout de « Fractions et
// diviseurs » et de « Puissances », puis « Racines et équations », « Calcul
// littéral », « Pourcentages et ratios ». La vraie page, servie en local ;
// le serveur de suivi simulé.
//
//   node tests/defi-calcul-lot-3e-B-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches) ; RACINE_DEPOT=<autre
//   dépôt> AVANT=1 : la carte sur un autre dépôt, sans les contrôles (la
//   planche « avant »).
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   carte   un élève réglé « jusqu'à la 3e » : « La 3e · 0 étoile sur 20 »,
//           les six lignes ;
//   tente   un « Je tente » de chaque étoile neuve, joué jusqu'au bout :
//           deux et trois cases (« 𝑥 = □ ou 𝑥 = □ », « □𝑥² □𝑥 □ », « → □,
//           □ et □ »), le signe tapé dans la case (« + 5 » s'affiche), la
//           fraction « □/□ », la touche « − » là où il faut ;
//   aides   chaque aide pendant le calcul : les deux côtés et « ÷ (−3) »,
//           le carré quadrillé, les boîtes du produit nul, l'escalier, le
//           tableau à quatre cases, la chaîne barrée, les barres de cases —
//           un dessin, jamais de barre oblique ;
//   lecon   « On te montre » et J'écris de chaque étoile.
// Rien ne sort sur le côté ; à l'ordinateur, le cadre tient entier.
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
const ATTENDU = require("./outils-carte-attendue.cjs");
const CARTE = CORE.carte();
const JOUR = "2026-12-09";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = process.env.AVANT === "1";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const BLEU = "rgb(7, 85, 184)";
const FORMATS = [["telephone", 390, 844], ["ordinateur", 1366, 657]];
const ETOILES = ["F15-3", "C2-5", "E1-4", "E1-5", "E1-6", "L1-4", "L2-9", "L2-7", "C5-2", "L2-8", "L2-10", "P4-4", "P5-1"];
const SIGNEES = ["F15-3", "C2-5", "E1-4", "E1-5", "E1-6", "L1-4", "L2-9", "L2-7", "L2-8"];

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
  // Le calcul (et ses cases) reste dans son cadre, sur une ligne.
  const calcul = await p.evaluate(() => {
    const e = document.getElementById("expression");
    if (!e || !e.getBoundingClientRect().width) return null;
    const r = document.createRange();
    r.selectNodeContents(e);
    const t = r.getBoundingClientRect(), b = e.getBoundingClientRect();
    return {g: t.left - b.left, d: b.right - t.right, taille: parseFloat(getComputedStyle(e).fontSize)};
  });
  if (calcul) assert.ok(calcul.g >= -.5 && calcul.d >= -.5, `${quoi} : le calcul sort de son cadre (${Math.round(calcul.g)} / ${Math.round(calcul.d)} px, ${calcul.taille} px)`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
let echecs = 0;
async function cas(nom, f) {
  if (process.env.SEUL && !nom.includes(process.env.SEUL)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
// Les étoiles d'avant dans la ligne, gagnées hier.
function avantGagnees(cle) {
  const ligne = (CORE.LIGNES[9] || [[null, []]]).find(([, cles]) => cles.includes(cle));
  let p = P.creerParcours();
  if (!ligne) return p;
  ligne[1].slice(0, ligne[1].indexOf(cle)).forEach(k => {
    const [m, n] = k.split("-");
    const reponses = Array.from({length: CORE.tailleTentative(k)}, () => ({juste: true, ms: 2000}));
    p = P.appliquerTentative(p, {module: m, niveau: +n, reponses}, {aujourdhui: "2026-12-07", carte: CARTE, palier: 9}).parcours;
  });
  return p;
}
async function ouvrir(nav, base, largeur, hauteur, {reglages = {}, parcours = null, code = true, requete = ""} = {}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(avecCode => { try { localStorage.clear(); sessionStorage.clear(); if (avecCode) sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; }, code);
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
const NEUF = {"defi-calcul": {etage: 9}};
const onglets = p => p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].map(o => { const b = o.getBoundingClientRect(); return {t: o.textContent.trim(), x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), d: Math.round(b.right)}; }));
const taper = async (p, t) => { for (const c of String(t).replace(/-/g, "−").replace(/[\s  ]/g, "")) if (/[0-9,−]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 80); };
const valider = async p => { await p.click("#validate"); await pause(p, 300); };
async function toucherEtoile(p, cle) {
  for (let n = 0; n < 10; n += 1) {
    if (await p.evaluate(c => Boolean(document.querySelector(`#carte-lignes [data-cle="${c}"]`)), cle)) break;
    const fait = await p.evaluate(n => { const b = document.querySelectorAll("#carte-etages button")[n]; if (b) b.click(); return Boolean(b); }, n);
    if (!fait) break;
    await pause(p, 300);
  }
  await p.click(`#carte-lignes [data-cle="${cle}"]`);
  await pause(p, 400);
}
const laCase = p => p.evaluate(() => {
  const e = document.querySelector("#expression .inline-answer.est-active") || document.getElementById("inline-answer");
  if (!e) return null;
  const s = getComputedStyle(e);
  return {classe: e.className, bord: s.borderTopColor};
});
// Un calcul d'une étoile, par sa forme (dans les tirages de J'apprends).
function trouver(cle, test) {
  for (let g = 1; g <= 200; g += 1) {
    const s = CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25});
    const c = [...s, ...(s.reserve || [])].find(test);
    if (c) return c;
  }
  return null;
}
// Les aides à montrer : [étoile, nom, choix du calcul].
const AIDES_VUES = [
  ["F15-3", "plus", c => c.forme === "fs-moins" && /\(−/.test(c.texte)],
  ["F15-3", "fois", c => c.forme === "fs-fois"],
  ["F15-3", "diviser", c => c.forme === "fs-div"],
  ["C2-5", "piege", c => c.forme === "cm-piege"],
  ["C2-5", "parenthese", c => c.forme === "cm-par"],
  ["E1-4", "cotes", c => c.forme === "er-reste"],
  ["E1-5", "carre", c => c.forme === "eq-etape"],
  ["E1-6", "boites", c => c.forme === "pn-coef"],
  ["L1-4", "escalier", c => c.forme === "lp-signe"],
  ["L2-9", "apparent", c => c.forme === "fa-apparent"],
  ["L2-9", "oppose", c => c.forme === "fa-oppose"],
  ["L2-7", "tableau", c => c.forme === "dv-coef"],
  ["C5-2", "nombres", c => c.forme === "in-carre"],
  ["L2-8", "carre", c => c.forme === "il-carre"],
  ["L2-8", "factoriser", c => c.forme === "il-fact-carre"],
  ["L2-10", "chaine", c => c.forme === "ql-deux"],
  ["P4-4", "barres", c => c.forme === "te-baisse"],
  ["P5-1", "ratio", c => c.forme === "ra-trois"]
];
// Une réponse tapée comme l'élève : chaque case (le « − » compris), Valider
// entre deux cases ; une fraction, le haut puis le bas.
async function repondre(p, c) {
  const ecrite = CORE.reponseEcrite(c);
  const morceaux = Array.isArray(c.attendus) ? c.attendus.map(v => CORE.formaterNombre(v)) : ecrite ? espaces(ecrite).replace(/\s/g, "").split("/") : [CORE.formaterNombre(c.reponse)];
  for (let i = 0; i < morceaux.length; i += 1) {
    if (i) await valider(p);
    await taper(p, morceaux[i]);
  }
  await valider(p);
}
const textesAide = p => p.evaluate(() => [...document.querySelectorAll("#aide svg text, #aide svg tspan")].map(t => t.textContent).join(" | "));

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log(`Recette du lot 3e-B, la fin de « La 3e »${AVANT ? " (avant)" : ""}`);
  for (const [format, largeur, hauteur] of FORMATS) {
    await cas(`${format} carte : réglé « jusqu'à la 3e » — « La 3e », les six lignes`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {reglages: NEUF});
      await s.p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].pop().click());
      await pause(s.p, 400);
      await photo(s.p, `${format}-1-carte-3e`);
      if (!AVANT) {
        const porteur = espaces(await s.p.evaluate(() => document.querySelector("#carte-porteur .txt").textContent));
        assert.ok(porteur.includes(ATTENDU.compte(CORE, 9)), porteur);
        const lignes = await texte(s.p, "#carte-lignes");
        assert.match(lignes, /Fractions et diviseurs[\s\S]*Puissances[\s\S]*Notation scientifique[\s\S]*Racines et équations[\s\S]*Calcul littéral[\s\S]*Pourcentages et ratios/, lignes);
        assert.equal(await s.p.evaluate(() => document.querySelectorAll("#carte-lignes [data-cle]").length), ATTENDU.etoiles(CORE, 9));
        for (const cle of ETOILES) assert.ok(await s.p.evaluate(c => Boolean(document.querySelector(`#carte-lignes [data-cle="${c}"]`)), cle), cle);
      }
      await large(s.p);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    if (AVANT) continue;
    for (const cle of ETOILES) {
      await cas(`${format} « Je tente » de ${cle} : joué jusqu'au bout${SIGNEES.includes(cle) ? ", la touche « − »" : ""}`, async () => {
        const n = CORE.tailleTentative(cle);
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: NEUF, parcours: avantGagnees(cle)});
        await toucherEtoile(s.p, cle);
        const panneau = await texte(s.p, "#panneau-corps");
        assert.match(panneau, new RegExp(`${n} calculs · ${n - CORE.fauxPermisTentative(n)} justes pour gagner`), panneau);
        await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => b.textContent.trim().startsWith("Je tente")).click());
        await pause(s.p, 1500);
        for (let i = 0; i < n; i += 1) {
          const c = await appel(s.p, "calcul");
          assert.ok(c, `calcul ${i + 1}`);
          const vu = espaces(await texte(s.p, "#expression"));
          assert.doesNotMatch(vu, /\d\/\d/, `pas de barre oblique dans le calcul (${vu})`);
          const touche = await s.p.evaluate(() => { const t = document.querySelector('#play [data-key="−"]'); return Boolean(t) && getComputedStyle(t).visibility !== "hidden" && getComputedStyle(t).display !== "none"; });
          assert.equal(touche, SIGNEES.includes(cle), "la touche « − »");
          if (i === 1 || i === 2) { await photo(s.p, `${format}-3-tente-${cle}-${i}`); await tient(s.p, largeur, hauteur, `« Je tente » de ${cle}`); }
          await repondre(s.p, c);
          await pause(s.p, 2200);
        }
        await pause(s.p, 800);
        const fin = await texte(s.p, "#result");
        assert.match(fin, new RegExp(`${n} justes sur ${n}`), fin);
        await photo(s.p, `${format}-4-gagne-${cle}`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
    for (const [cle, nom, choix] of AIDES_VUES) {
      await cas(`${format} l'aide de ${cle} (${nom}) : un dessin, sans barre oblique`, async () => {
        const c = trouver(cle, choix);
        assert.ok(c, `${cle} ${nom} : un calcul`);
        const [m, n] = cle.split("-");
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: NEUF});
        assert.ok(await appel(s.p, "poser", m, +n, c.texte, "image"), c.texte);
        await pause(s.p, 700);
        const svg = await s.p.evaluate(() => { const a = document.getElementById("aide"); return a && !a.hidden ? a.innerHTML : ""; });
        assert.ok(svg.includes("<svg"), `${c.texte} : l'aide est là`);
        const mots = espaces(await textesAide(s.p));
        assert.doesNotMatch(mots, /\d ?\/ ?\d/, `${c.texte} : une barre oblique dans l'aide (${mots})`);
        await tient(s.p, largeur, hauteur, `${c.texte}, l'aide`);
        await photo(s.p, `${format}-5-aide-${cle}-${nom}`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
    for (const cle of ETOILES) {
      await cas(`${format} J'apprends de ${cle} : « On te montre », puis J'écris`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: NEUF, parcours: avantGagnees(cle)});
        await toucherEtoile(s.p, cle);
        await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => /J’apprends|J'apprends/.test(b.textContent)).click());
        await pause(s.p, 1500);
        await photo(s.p, `${format}-6-montre-${cle}`);
        await tient(s.p, largeur, hauteur, "On te montre");
        const vu = espaces(await texte(s.p, "#expression"));
        assert.doesNotMatch(vu, /\d\/\d/, `pas de barre oblique (${vu})`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec.` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
async function large(p) { assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "rien ne sort sur le côté"); }
