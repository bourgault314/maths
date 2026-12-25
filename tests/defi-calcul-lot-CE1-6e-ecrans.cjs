// Recette des écrans du lot « deux fois chaque sorte, du CE1 à la 6e » de
// Défi calcul (04/12/2026). La vraie page, servie en local ; le serveur de
// suivi simulé (un élève connecté par code).
//
//   node tests/defi-calcul-lot-CE1-6e-ecrans.cjs
//   SORTIE=captures/ … : les captures.
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   « Dizaines, centaines entières sans passage » (CE1) : « 8 calculs · 7
//   justes pour gagner » sous « Je tente » ; huit ronds sur une ligne,
//   « 7 justes pour l'étoile », « Calcul k sur 8 » ; joué jusqu'au bout,
//   gagné, « 8 justes sur 8 » ; chaque sorte deux fois ; le cadre tient.
//   « Fractions : même dénominateur » (CE1) : « 7 calculs · 6 justes pour
//   gagner », sept ronds, joué jusqu'au bout.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const CARTE = CORE.carte();
const JOUR = "2026-12-04";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const BLEU = "rgb(7, 85, 184)";
const FOND = "rgb(242, 247, 255)";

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
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const texte = (p, s) => p.evaluate(sel => { const e = document.querySelector(sel); return e ? e.innerText : ""; }, s).then(espaces);
// Les étoiles d'avant dans la ligne, gagnées hier (« D'abord : … »).
function avantGagnees(cle) {
  const ligne = [2, 3, 4, 5, 6, 7].map(e => (CORE.LIGNES[e].find(([, cles]) => cles.includes(cle)) || [])[1]).find(Boolean);
  let p = P.creerParcours();
  ligne.slice(0, ligne.indexOf(cle)).forEach(k => {
    const [m, n] = k.split("-");
    const reponses = Array.from({length: CORE.tailleTentative(k)}, () => ({juste: true, ms: 2000}));
    p = P.appliquerTentative(p, {module: m, niveau: +n, reponses}, {aujourdhui: "2026-12-03", carte: CARTE, palier: 7}).parcours;
  });
  return p;
}
async function ouvrir(nav, base, largeur, hauteur, parcours = null) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {"defi-calcul": {etage: 7}}});
    if (c.lire) return ok({ok: true, existe: true, parcours: parcours || P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
async function photo(p, nom) {
  if (!SORTIE) return;
  fs.mkdirSync(SORTIE, {recursive: true});
  await p.screenshot({path: path.join(SORTIE, `${nom}.png`)});
}
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
// La case où l'on tape : sa classe, son bord et son fond calculés (règle 31).
const laCase = p => p.evaluate(() => {
  const e = document.querySelector("#expression .inline-answer.est-active") || document.getElementById("inline-answer");
  if (!e) return null;
  const s = getComputedStyle(e);
  const b = e.getBoundingClientRect();
  return {id: e.id, classe: e.className, bord: s.borderTopColor, fond: s.backgroundColor, ombre: s.boxShadow, boite: [b.x, b.y, b.width, b.height].map(Math.round), texte: e.textContent.trim(), large: e.scrollWidth <= e.clientWidth + 1};
});
function bleue(k, quoi) {
  assert.ok(k, `${quoi} : une case`);
  assert.match(k.classe, /est-active/, `${quoi} : la case où l'on tape`);
  assert.equal(k.bord, BLEU, `${quoi} : le bord bleu`);
  assert.equal(k.fond, FOND, `${quoi} : le fond bleu clair`);
  assert.match(k.ombre, /inset/, `${quoi} : le bord épaissi par l'intérieur`);
}
const taper = async (p, t) => { for (const c of String(t).replace(/-/g, "−").replace(/[\s  ]/g, "")) if (/[0-9,−]/.test(c)) await p.click(`#play [data-key="${c}"]`); else if (c === "/") await p.click("#inline-answer-den"); await pause(p, 80); }; // (lot CE1 « deux cases » : « 4/5 » — la barre touche la case du dénominateur, comme l'élève)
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
const ronds = p => p.evaluate(() => {
  const l = document.querySelector("#escalier .ck-points");
  if (!l) return null;
  const r = [...l.querySelectorAll("i")].map(e => e.getBoundingClientRect());
  const mot = l.querySelector("span");
  return {nombre: r.length, mot: mot ? mot.textContent : "", lignes: new Set(r.map(b => Math.round(b.top))).size, droite: Math.max(...r.map(b => b.right)), largeur: innerWidth};
});

let echecs = 0;
async function cas(nom, f) {
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
async function jouer(s, cle, n, f, nom) {
  await toucherEtoile(s.p, cle);
  const panneau = await texte(s.p, "#panneau-corps");
  assert.match(panneau, new RegExp(`${n} calculs · ${n - 1} justes pour gagner`), panneau);
  await photo(s.p, `${f}-${nom}-1-panneau`);
  await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => b.textContent.trim().startsWith("Je tente")).click());
  await pause(s.p, 1500);
  const vus = [];
  for (let i = 0; i < n; i += 1) {
    const c = await appel(s.p, "calcul");
    assert.ok(c, `calcul ${i + 1}`);
    vus.push(c);
    const r = await ronds(s.p);
    assert.equal(r.nombre, n, `${n} ronds`);
    assert.equal(espaces(r.mot), `${n - 1} justes pour l’étoile`);
    assert.equal(r.lignes, 1, "les ronds sur une ligne");
    assert.ok(r.droite <= r.largeur, "rien ne sort à droite");
    assert.match(espaces(await s.p.evaluate(() => document.body.innerText)), new RegExp(`Calcul ${i + 1} sur ${n}`));
    bleue(await laCase(s.p), `${c.texte}`);
    if (i === 2) { await photo(s.p, `${f}-${nom}-2-calcul-3`); await tient(s.p, s.largeur, s.hauteur, "le « Je tente »"); }
    await taper(s.p, CORE.reponseEcrite(c));
    await valider(s.p);
    await pause(s.p, 2200);
  }
  await pause(s.p, 800);
  const fin = await texte(s.p, "#result");
  assert.match(fin, new RegExp(`${n} justes sur ${n}`), fin);
  await photo(s.p, `${f}-${nom}-3-gagne`);
  // (Chaque sorte comptée deux fois, une sorte rare une fois.)
  CORE.sortesTentative(cle).forEach(g => {
    const k = vus.filter(c => CORE.sorteDeTentative(cle, c) === g.n).length;
    if (g.rare) assert.equal(k, 1, g.nom); else assert.ok(k >= 2, `${g.nom} : ${k}`);
  });
  assert.deepEqual(s.erreurs, []);
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot « deux fois chaque sorte, du CE1 à la 6e »");
  assert.equal(CORE.tailleTentative("A3-5"), 8);
  assert.equal(CORE.tailleTentative("F8-1"), 7);
  for (const [largeur, hauteur] of [[390, 844], [1366, 657]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} « Ajouter, soustraire 10, 20… ou 100, 200… » : 8 calculs · 7 justes, huit ronds, joué jusqu'au bout`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, avantGagnees("A3-5"));
      Object.assign(s, {largeur, hauteur});
      await jouer(s, "A3-5", 8, f, "dizaines");
      await s.ctx.close();
    });
    await cas(`${f} « Fractions + et − : même dénominateur » : 7 calculs · 6 justes, sept ronds, joué jusqu'au bout`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, avantGagnees("F8-1"));
      Object.assign(s, {largeur, hauteur});
      await jouer(s, "F8-1", 7, f, "fractions");
      await s.ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec.` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
