// Recette des écrans du lot « la première », partie C, de Défi calcul
// (16/12/2026) : « La première » (cachée sans réglage à ce lot ; ouverte à tous depuis le lot « ouvrir la première ») à vingt-quatre
// étoiles, sept lignes (Suites, Second degré, Dérivation, Exponentielle,
// Trigonométrie, Produit scalaire et cercles, Évolutions). La vraie page,
// servie en local ; le serveur de suivi simulé.
//
//   node tests/defi-calcul-lot-premiere-c-ecrans.cjs
//   SORTIE=captures/ … : les captures.
//
// Aux deux téléphones de mesure (360 × 740 et 390 × 664) et à l'ordinateur
// (1366 × 657) : la carte, un « Je tente » de chaque étoile joué jusqu'au
// bout (la rangée 0, 1/2, √2/2, √3/2, 1 touchée, ses contraires ; les
// vecteurs, les normes ; le centre et le rayon en trois cases ; le
// mélange des évolutions), une aide de chaque étoile (le cercle
// trigonométrique), « On te montre » de chaque étoile, répondu juste.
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
const CARTE = CORE.carte();
const JOUR = "2026-12-09";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = false;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const BLEU = "rgb(7, 85, 184)";
const FORMATS = [["tel360", 360, 740], ["tel390", 390, 664], ["ordinateur", 1366, 657]];
const ETOILES = ["T1-1", "T1-2", "T1-3", "W1-1", "W1-2", "W1-3", "P9-1"];
const SENS = ["", "<", "⩽", ">", "⩾"];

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
    // (Le texte lu au lecteur d'écran, « racine carrée de », est hors du
    // dessin : il ne compte pas.)
    const caches = [...e.querySelectorAll(".sr-only")];
    caches.forEach(x => { x.style.display = "none"; });
    const r = document.createRange();
    r.selectNodeContents(e);
    const t = r.getBoundingClientRect(), b = e.getBoundingClientRect();
    caches.forEach(x => { x.style.display = ""; });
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
  const ligne = (CORE.LIGNES[11] || [[null, []]]).find(([, cles]) => cles.includes(cle));
  let p = P.creerParcours();
  if (!ligne) return p;
  // (« D'abord » d'une autre ligne : W1-2 attend T1-2, gagnée aussi — et
  // W1-3, après W1-2, aussi.)
  const avant = [];
  const ajouter = k => {
    const l = CORE.LIGNES[11].find(([, cles]) => cles.includes(k))[1];
    l.slice(0, l.indexOf(k)).forEach(x => { ajouter(x); if (!avant.includes(x)) avant.push(x); });
    const d = CARTE.dabord && CARTE.dabord[k];
    if (d) { ajouter(d); if (!avant.includes(d)) avant.push(d); }
  };
  ajouter(cle);
  ligne[1].slice(0, ligne[1].indexOf(cle)).forEach(k => { if (!avant.includes(k)) avant.push(k); });
  avant.forEach(k => {
    const [m, n] = k.split("-");
    const reponses = Array.from({length: CORE.tailleTentative(k)}, () => ({juste: true, ms: 2000}));
    p = P.appliquerTentative(p, {module: m, niveau: +n, reponses}, {aujourdhui: "2026-12-07", carte: CARTE, palier: 11}).parcours;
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
const NEUF = {"defi-calcul": {etage: 11}};
const onglets = p => p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].map(o => { const b = o.getBoundingClientRect(); return {t: o.textContent.trim(), x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), d: Math.round(b.right)}; }));
const taper = async (p, t) => {
  for (const c of String(t).replace(/-/g, "−").replace(/[\s  ]/g, "")) {
    if (!/[0-9,−<>⩽⩾]/.test(c)) continue;
    const vu = await p.evaluate(k => { const b = document.querySelector(`#play [data-key="${k}"]`); return Boolean(b) && b.offsetParent !== null && getComputedStyle(b).visibility !== "hidden"; }, c);
    assert.ok(vu, `la touche « ${c} » se voit`);
    await p.click(`#play [data-key="${c}"]`);
  }
  await pause(p, 80);
};
const valider = async p => { await p.click("#validate"); await pause(p, 300); };
async function toucherEtoile(p, cle) {
  for (let n = 0; n < 12; n += 1) {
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
  ["T1-1", "radians", c => c.forme === "dr-rad"],
  ["T1-2", "sinus", c => c.texte.startsWith("sin(π/3)")],
  ["T1-3", "en-bas", c => c.forme === "tc-bas"],
  ["W1-1", "orthogonaux", c => c.forme === "ps-ortho"],
  ["W1-2", "bilinearite", c => c.forme === "sa-bili"],
  ["W1-3", "developpee", c => c.forme === "ce-dev"],
  ["P9-1", "deux", c => c.forme === "ev-deux"]
];
// Une réponse tapée comme l'élève : chaque case (le « − » compris), Valider
// entre deux cases ; une fraction, le haut puis le bas. La rangée : la case
// touchée — elle se voit, elle se lit comme sur la ceinture.
async function choisir(p, c) {
  const i = c.choix.findIndex(v => CORE.memeNombre(v, c.reponse));
  assert.ok(i >= 0, `${c.texte} : la réponse est dans la rangée`);
  const vus = await p.evaluate(() => [...document.querySelectorAll("#choix .dc-choix-case")].map(b => ({t: b.getAttribute("aria-label"), vu: b.offsetParent !== null, h: b.getBoundingClientRect().height})));
  assert.equal(vus.length, c.choix.length, `${c.texte} : ${c.choix.length} cases`);
  vus.forEach(b => assert.ok(b.vu && b.h >= 40, `${c.texte} : une case de la rangée se touche (${JSON.stringify(b)})`));
  assert.equal(vus[i].t, CORE.trigoLu(c.reponse).replace("−", "moins ").replace("√", "racine de ").replace("/", " sur "), `${c.texte} : la case se lit`);
  await p.click(`#choix [data-choix="${i}"]`);
  await pause(p, 80);
  await valider(p);
}
async function repondre(p, c) {
  if (Array.isArray(c.choix)) return choisir(p, c);
  const ecrite = CORE.reponseEcrite(c);
  const morceaux = Array.isArray(c.attendus) ? c.attendus.map((v, i) => (CORE.caseDeSens(c.texte, i) ? SENS[v] : CORE.formaterNombre(v))) : ecrite ? espaces(ecrite).replace(/\s/g, "").split("/") : [CORE.formaterNombre(c.reponse)];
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
  // (NAVIGATEUR=webkit pour Safari.)
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot « la première », partie C");
  for (const [format, largeur, hauteur] of FORMATS) {
    await cas(`${format} carte : réglé « jusqu'à la première » — « La première, spécialité maths · 0 étoile sur 24 », les sept lignes, onze onglets`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {reglages: NEUF});
      await s.p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].pop().click());
      await pause(s.p, 400);
      await photo(s.p, `${format}-1-carte-premiere`);
      const porteur = espaces(await s.p.evaluate(() => document.querySelector("#carte-porteur .txt").textContent));
      assert.match(porteur, /Ceinture noire, 2e dan[\s\S]*La première, spécialité maths · 0 étoile sur 24/, porteur);
      const lignes = await texte(s.p, "#carte-lignes");
      assert.match(lignes, /Suites[\s\S]*Second degré[\s\S]*Dérivation[\s\S]*Exponentielle[\s\S]*Trigonométrie[\s\S]*Produit scalaire et cercles[\s\S]*Évolutions/, lignes);
      assert.equal(await s.p.evaluate(() => document.querySelectorAll("#carte-lignes [data-cle]").length), 24);
      const o = await onglets(s.p);
      assert.equal(o.length, 11, "onze onglets");
      const rangees = [...new Set(o.map(x => x.y))];
      if (largeur < 1024) assert.ok(rangees.length <= 2, `deux rangées au plus (${JSON.stringify(o)})`);
      else assert.equal(rangees.length, 1, "une rangée à l'ordinateur");
      await large(s.p);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    // (Sans réglage : la seconde reste le défaut, la première cachée.)
    await cas(`${format} sans réglage : onze onglets, la première ouverte à tous`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {reglages: {}});
      const o = await onglets(s.p);
      assert.equal(o.length, 11, "onze onglets");
      assert.ok(o.some(x => /1re spé/i.test(x.t)), JSON.stringify(o.map(x => x.t)));
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    if (AVANT) continue;
    for (const cle of ETOILES) {
      await cas(`${format} « Je tente » de ${cle} : joué jusqu'au bout`, async () => {
        const n = CORE.tailleTentative(cle);
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: NEUF, parcours: avantGagnees(cle)});
        await toucherEtoile(s.p, cle);
        const panneau = await texte(s.p, "#panneau-corps");
        assert.match(panneau, new RegExp(`${n} calculs · ${n - CORE.fauxPermisTentative(n)} justes pour gagner`), panneau);
        const avecSens = false;
        await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => b.textContent.trim().startsWith("Je tente")).click());
        await pause(s.p, 1500);
        for (let i = 0; i < n; i += 1) {
          const c = await appel(s.p, "calcul");
          assert.ok(c, `calcul ${i + 1}`);
          const vu = espaces(await texte(s.p, "#expression"));
          assert.doesNotMatch(vu.replace("1/2", ""), /\d\/\d/, `pas de barre oblique dans le calcul (${vu})`);
          assert.doesNotMatch(vu, /\^|′′/, `les exposants en petit (${vu})`);
          const sens = await s.p.evaluate(() => !document.getElementById("touches-sens").hidden);
          assert.equal(sens, avecSens, "les touches < ⩽ > ⩾ seulement dans « Inéquations »");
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
        assert.doesNotMatch(mots.replace(/1\/2/g, ""), /\d ?\/ ?\d/, `${c.texte} : une barre oblique dans l'aide (${mots})`);
        await photo(s.p, `${format}-5-aide-${cle}-${nom}`);
        await tient(s.p, largeur, hauteur, `${c.texte}, l'aide`);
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
        // « On te montre » se répond : la bonne réponse, tapée, est juste
        // (la case seule du sens d'une inéquation : les touches < ⩽ > ⩾).
        const r = CORE.niveauDe(cle).niveau.apprends.represente;
        if (Array.isArray(r.choix)) {
          const i = r.choix.findIndex(v => CORE.memeNombre(v, r.reponse));
          await s.p.click(`#choix [data-choix="${i}"]`);
          await pause(s.p, 80);
        }
        const morceaux = Array.isArray(r.choix) ? [] : Array.isArray(r.attendus) ? r.attendus.map(v => CORE.formaterNombre(v)) : [CORE.formaterNombre(r.reponse)];
        for (let i = 0; i < morceaux.length; i += 1) { if (i) await valider(s.p); await taper(s.p, morceaux[i]); }
        const tape = espaces(await texte(s.p, "#expression"));
        await s.p.click("#validate");
        await pause(s.p, 120);
        const justes = await s.p.evaluate(() => ({cases: [...document.querySelectorAll("#expression .inline-answer")].map(c => c.className), bulle: document.getElementById("answer-feedback").className + " " + document.getElementById("answer-feedback").textContent}));
        assert.ok(justes.cases.some(c => /is-correct/.test(c)) && !/is-wrong/.test(justes.bulle), `On te montre, juste (${tape} ; ${JSON.stringify(justes)})`);
        await photo(s.p, `${format}-6-montre-${cle}-juste`);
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
