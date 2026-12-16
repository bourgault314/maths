// Recette des écrans du lot « la proportionnalité au CM1 et au CM2 » de Défi
// calcul (15/12/2026) : P7-3 « le double, la moitié » (CM1) et P7-4
// « j'ajoute, je passe par 1 » (CM2) ; les couples un par ligne, alignés sur
// la flèche, aussi en 6e et en 5e (P7-1, P7-2) ; l'aide en double droite
// graduée (le tableau pour « passer par 1 »). La vraie page, servie en
// local ; le serveur de suivi simulé.
//
//   node tests/defi-calcul-lot-proportionnalite-ecrans.cjs
//   SORTIE=captures/ … : les captures.
//
// Aux deux téléphones de mesure (360 × 740 et 390 × 664) et à l'ordinateur
// (1366 × 657) : la carte du CM1 et du CM2, un « Je tente » de chaque étoile
// joué jusqu'au bout (chaque calcul : un couple par ligne, les flèches
// l'une sous l'autre), les aides, « On te montre » répondu juste.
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
const JOUR = "2026-12-16";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const FORMATS = [["tel360", 360, 740], ["tel390", 390, 664], ["ordinateur", 1366, 657]];
const ETOILES = ["P7-3", "P7-4", "P7-1", "P7-2"];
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
// Les étoiles d'avant dans l'ordre du parcours, gagnées hier (les liens
// « d'abord » d'une autre ligne aussi).
function avantGagnees(cle) {
  let p = P.creerParcours();
  CARTE.ordre.slice(0, CARTE.ordre.indexOf(cle)).forEach(k => {
    const [m, n] = k.split("-");
    const reponses = Array.from({length: CORE.tailleTentative(k)}, () => ({juste: true, ms: 2000}));
    p = P.appliquerTentative(p, {module: m, niveau: +n, reponses}, {aujourdhui: "2026-12-15", carte: CARTE, palier: 10}).parcours;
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
const NEUF = {"defi-calcul": {etage: 10}};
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
// Une réponse tapée comme l'élève : chaque case (le « − » compris), Valider
// entre deux cases ; une fraction, le haut puis le bas.
async function repondre(p, c) {
  const ecrite = CORE.reponseEcrite(c);
  const morceaux = Array.isArray(c.attendus) ? c.attendus.map((v, i) => (CORE.caseDeSens(c.texte, i) ? SENS[v] : CORE.formaterNombre(v))) : ecrite ? espaces(ecrite).replace(/\s/g, "").split("/") : [CORE.formaterNombre(c.reponse)];
  for (let i = 0; i < morceaux.length; i += 1) {
    if (i) await valider(p);
    await taper(p, morceaux[i]);
  }
  await valider(p);
}
const textesAide = p => p.evaluate(() => [...document.querySelectorAll("#aide svg text, #aide svg tspan")].map(t => t.textContent).join(" | "));

// Les aides à montrer : [étoile, nom, choix du calcul, la double droite ?].
const AIDES_VUES = [
  ["P7-3", "double", c => c.forme === "pc-double", true],
  ["P7-3", "fois", c => c.forme === "pc-fois", true],
  ["P7-3", "dix", c => c.forme === "pc-dix", true],
  ["P7-3", "moitie", c => c.forme === "pc-moitie", true],
  ["P7-4", "moins", c => c.forme === "pa-moins", true],
  ["P7-4", "unite", c => c.forme === "pa-unite", true],
  ["P7-4", "somme", c => c.forme === "pa-somme", true],
  ["P7-4", "par1", c => c.forme === "pa-par1", false]
];
// Le calcul affiché : ses lignes (une par couple), les flèches alignées.
const lignesDuCalcul = p => p.evaluate(() => {
  const bloc = document.querySelector("#expression .dc-equation-lignes");
  if (!bloc) return null;
  const fleches = [...bloc.querySelectorAll(".e")].map(e => e.getBoundingClientRect());
  return {n: fleches.length, t: [...fleches].map(f => Math.round(f.left)), haut: [...fleches].map(f => Math.round(f.top))};
});

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright[process.env.NAVIGATEUR || "chromium"].launch(process.env.CHROMIUM_EXECUTABLE_PATH && !process.env.NAVIGATEUR ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot « la proportionnalité au CM1 et au CM2 »");
  for (const [format, largeur, hauteur] of FORMATS) {
    for (const [etage, cle, total, ligne] of [[4, "P7-3", 35, "Je multiplie"], [5, "P7-4", 45, "Je divise"]]) {
      await cas(`${format} carte : ${cle} au bout de « ${ligne} », ${total} étoiles à l'étage ${etage}`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: {"defi-calcul": {etage}}});
        await s.p.evaluate(e => { const o = document.querySelectorAll("#carte-etages .ck-onglet")[e - 1]; if (o) o.click(); }, etage);
        await pause(s.p, 400);
        await photo(s.p, `${format}-1-carte-${etage}`);
        assert.equal(await s.p.evaluate(() => document.querySelectorAll("#carte-lignes [data-cle]").length), total);
        const fin = await s.p.evaluate(n => {
          const l = [...document.querySelectorAll("#carte-lignes [data-cle]")].filter(b => b.closest("[data-ligne], .ck-ligne, li, section"));
          return l.length ? l.map(b => b.dataset.cle) : [];
        }, ligne);
        assert.ok(fin.includes(cle), `${cle} sur la carte`);
        await large(s.p);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
    for (const cle of ETOILES) {
      await cas(`${format} « Je tente » de ${cle} : joué jusqu'au bout, un couple par ligne`, async () => {
        const n = CORE.tailleTentative(cle);
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: {"defi-calcul": {etage: 10}}, parcours: avantGagnees(cle)});
        await toucherEtoile(s.p, cle);
        await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => b.textContent.trim().startsWith("Je tente")).click());
        await pause(s.p, 1500);
        for (let i = 0; i < n; i += 1) {
          const c = await appel(s.p, "calcul");
          assert.ok(c, `calcul ${i + 1}`);
          const l = await lignesDuCalcul(s.p);
          const couples = espaces(c.texte).split(" ; ").length;
          assert.ok(l, `${c.texte} : en lignes`);
          assert.equal(l.n, couples, `${c.texte} : un couple par ligne`);
          assert.equal(new Set(l.t).size, 1, `${c.texte} : les flèches l'une sous l'autre (${l.t})`);
          assert.equal(new Set(l.haut).size, couples, `${c.texte} : une ligne chacun`);
          if (i === 1 || i === 2) { await photo(s.p, `${format}-3-tente-${cle}-${i}`); await tient(s.p, largeur, hauteur, `« Je tente » de ${cle}`); }
          await repondre(s.p, c);
          await pause(s.p, 2200);
        }
        await pause(s.p, 800);
        const fin = await texte(s.p, "#result");
        // (P7-4 est la dernière étoile du CM2 : la ceinture est gagnée.)
        assert.match(fin, new RegExp(`${n} justes sur ${n}|Tu as gagné les \\d+ étoiles`), fin);
        await photo(s.p, `${format}-4-gagne-${cle}`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
    for (const [cle, nom, choix, double] of AIDES_VUES) {
      await cas(`${format} l'aide de ${cle} (${nom}) : ${double ? "la double droite" : "le tableau"}`, async () => {
        const c = trouver(cle, choix);
        assert.ok(c, `${cle} ${nom} : un calcul`);
        const [m, n] = cle.split("-");
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: {"defi-calcul": {etage: 10}}});
        assert.ok(await appel(s.p, "poser", m, +n, c.texte, "image"), c.texte);
        await pause(s.p, 700);
        const svg = await s.p.evaluate(() => { const a = document.getElementById("aide"); return a && !a.hidden ? a.innerHTML : ""; });
        assert.ok(svg.includes("<svg"), `${c.texte} : l'aide est là`);
        assert.equal(/Deux droites graduées/.test(svg), double, `${c.texte} : ${double ? "la double droite" : "le tableau"}`);
        await photo(s.p, `${format}-5-aide-${cle}-${nom}`);
        await tient(s.p, largeur, hauteur, `${c.texte}, l'aide`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
    for (const cle of ["P7-3", "P7-4"]) {
      await cas(`${format} J'apprends de ${cle} : « On te montre », répondu juste`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: {"defi-calcul": {etage: 10}}, parcours: avantGagnees(cle)});
        await toucherEtoile(s.p, cle);
        await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => /J’apprends|J'apprends/.test(b.textContent)).click());
        await pause(s.p, 1500);
        await photo(s.p, `${format}-6-montre-${cle}`);
        await tient(s.p, largeur, hauteur, "On te montre");
        const r = CORE.niveauDe(cle).niveau.apprends.represente;
        await taper(s.p, CORE.formaterNombre(r.reponse));
        await s.p.click("#validate");
        await pause(s.p, 120);
        const justes = await s.p.evaluate(() => ({cases: [...document.querySelectorAll("#expression .inline-answer")].map(c => c.className), bulle: document.getElementById("answer-feedback").className}));
        assert.ok(justes.cases.some(c => /is-correct/.test(c)) && !/is-wrong/.test(justes.bulle), `On te montre, juste (${JSON.stringify(justes)})`);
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
