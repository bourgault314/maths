// Recette des écrans du lot 4e-A2 de Défi calcul (05/12/2026) : la ligne
// « Fractions : × et ÷ » de « La 4e » (cachée). La vraie page, servie en
// local ; le serveur de suivi simulé.
//
//   node tests/defi-calcul-lot-4e-A2-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches) ; RACINE_DEPOT=<autre
//   dépôt> AVANT=1 : les mêmes écrans sur un autre dépôt, sans les contrôles
//   (la planche « avant »).
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   carte     un élève réglé « jusqu'à la 4e » : « La 4e · 0 étoile sur 12 »,
//             les deux lignes, « Fractions : × et ÷ » et ses sept étoiles ;
//   tente     un « Je tente » de chaque étoile, joué jusqu'au bout (la
//             fraction tapée en haut, Valider, puis en bas) : « 6 calculs ·
//             5 justes » (« 8 · 7 » pour « L’inverse » et « Deux
//             opérations »), la touche « − » dans les trois étoiles qui ont
//             une fraction négative ;
//   aides     chaque aide pendant le calcul : un dessin, jamais la réponse,
//             jamais de barre oblique (les fractions sur leur barre) ;
//   simplifie « Simplifier par une table » : une fraction égale mais pas
//             irréductible est refusée sans compter (« Encore
//             simplifiable »), puis la bonne passe ;
//   lecon     « On te montre » de « L’inverse ».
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
const JOUR = "2026-12-05";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = process.env.AVANT === "1";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const BLEU = "rgb(7, 85, 184)";
const FORMATS = [["telephone", 390, 844], ["ordinateur", 1366, 657]];
const ETOILES = ["F7-1", "F12-1", "F12-2", "F13-1", "F13-2", "F13-3", "F15-1", "F15-2"];
const SIGNEES = ["F12-1", "F13-3", "F15-1", "F15-2"];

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
// Les étoiles d'avant dans la ligne, gagnées hier.
function avantGagnees(cle) {
  const ligne = (CORE.LIGNES[8] || [[null, []]]).find(([, cles]) => cles.includes(cle));
  let p = P.creerParcours();
  if (!ligne) return p;
  ligne[1].slice(0, ligne[1].indexOf(cle)).forEach(k => {
    const [m, n] = k.split("-");
    const reponses = Array.from({length: CORE.tailleTentative(k)}, () => ({juste: true, ms: 2000}));
    p = P.appliquerTentative(p, {module: m, niveau: +n, reponses}, {aujourdhui: "2026-12-04", carte: CARTE, palier: 8}).parcours;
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
const HUIT = {"defi-calcul": {etage: 8}};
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
// Un calcul d'une étoile, par son forme (dans les tirages de J'apprends).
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
  ["F7-1", "table", c => c.forme === "fs-table"],
  ["F12-1", "carre", c => c.forme === "fx-quelconque" && !c.fq.signe],
  ["F12-1", "entier", c => c.forme === "fx-entier"],
  ["F12-1", "negatif", c => Boolean(c.fq.signe)],
  ["F12-2", "avant", c => c.forme === "fa-avant"],
  ["F12-2", "de", c => c.forme === "fa-de"],
  ["F13-1", "fraction", c => c.forme === "fi-fraction"],
  ["F13-1", "decimal", c => c.forme === "fi-decimal" && c.fq.x[1] !== 10],
  ["F13-2", "entier", c => c.forme === "fc-entier"],
  ["F13-2", "fraction", c => c.forme === "fc-fraction"],
  ["F13-3", "fraction", c => c.forme === "fd-frac" && !c.fq.signe],
  ["F13-3", "negatif", c => Boolean(c.fq.signe)],
  ["F15-1", "priorite", c => c.forme === "fo-prod" && !c.fq.signe],
  ["F15-1", "parentheses", c => c.forme === "fo-par-fois"]
];
// Une réponse tapée comme l'élève : le haut (le « − » compris), Valider,
// puis le bas ; un entier, dans sa case.
async function repondre(p, ecrite) {
  const t = espaces(ecrite).replace(/\s/g, "");
  if (t.includes("/")) {
    const [haut, bas] = t.split("/");
    await taper(p, haut);
    await valider(p);
    await taper(p, bas);
  } else await taper(p, t);
  await valider(p);
}
// Les textes de l'aide (le dessin) : aucune barre oblique.
const textesAide = p => p.evaluate(() => [...document.querySelectorAll("#aide svg text, #aide svg tspan")].map(t => t.textContent).join(" | "));

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log(`Recette du lot 4e-A2 « Fractions : × et ÷ »${AVANT ? " (avant)" : ""}`);
  for (const [format, largeur, hauteur] of FORMATS) {
    await cas(`${format} carte : réglé « jusqu'à la 4e » — « La 4e », la ligne « Fractions : × et ÷ »`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT});
      await s.p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].pop().click());
      await pause(s.p, 400);
      await photo(s.p, `${format}-1-carte-4e`);
      if (!AVANT) {
        const porteur = espaces(await s.p.evaluate(() => document.querySelector("#carte-porteur .txt").textContent));
        assert.ok(porteur.includes(ATTENDU.compte(CORE, 8)), porteur); // (lot 4e-B2 : onze de plus) // (lot 4e-B1 : huit étoiles de plus)
        const lignes = await texte(s.p, "#carte-lignes");
        assert.match(lignes, /Relatifs : × et ÷[\s\S]*Fractions : × et ÷/, lignes);
        assert.equal(await s.p.evaluate(() => document.querySelectorAll("#carte-lignes [data-cle]").length), ATTENDU.etoiles(CORE, 8)); // (lot « compléter le cycle 4 » : deux de plus) // (lot 4e-B2 : onze de plus) // (lot 4e-B1 : les puissances et les racines)
        for (const cle of ETOILES) assert.ok(await s.p.evaluate(c => Boolean(document.querySelector(`#carte-lignes [data-cle="${c}"]`)), cle), cle);
      }
      await s.p.evaluate(() => { const l = document.querySelector("#carte-lignes"); if (l) l.lastElementChild && l.lastElementChild.scrollIntoView({block: "end"}); });
      await pause(s.p, 200);
      await photo(s.p, `${format}-2-carte-4e-bas`);
      await large(s.p);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    if (AVANT) continue;
    for (const cle of ETOILES) {
      await cas(`${format} « Je tente » de ${cle} : joué jusqu'au bout, la fraction en haut puis en bas${SIGNEES.includes(cle) ? ", la touche « − »" : ""}`, async () => {
        const n = CORE.tailleTentative(cle);
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT, parcours: avantGagnees(cle)});
        await toucherEtoile(s.p, cle);
        const panneau = await texte(s.p, "#panneau-corps");
        assert.match(panneau, new RegExp(`${n} calculs · ${n - 1} justes pour gagner`), panneau);
        await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => b.textContent.trim().startsWith("Je tente")).click());
        await pause(s.p, 1500);
        let negatifs = 0;
        for (let i = 0; i < n; i += 1) {
          const c = await appel(s.p, "calcul");
          assert.ok(c, `calcul ${i + 1}`);
          assert.doesNotMatch(espaces(await texte(s.p, "#expression")), /\d\/\d/, "pas de barre oblique dans le calcul");
          const ecrite = CORE.reponseEcrite(c);
          if (ecrite.startsWith("−")) negatifs += 1;
          const touche = await s.p.evaluate(() => { const t = document.querySelector('#play [data-key="−"]'); return Boolean(t) && getComputedStyle(t).visibility !== "hidden" && getComputedStyle(t).display !== "none"; });
          if (ecrite.startsWith("−")) assert.equal(touche, true, "la touche « − »");
          if (i === 1) { await photo(s.p, `${format}-3-tente-${cle}`); await tient(s.p, largeur, hauteur, `« Je tente » de ${cle}`); }
          await repondre(s.p, ecrite);
          await pause(s.p, 2200);
        }
        if (SIGNEES.includes(cle)) assert.ok(negatifs <= 1, `${negatifs} fractions négatives`);
        await pause(s.p, 800);
        const fin = await texte(s.p, "#result");
        assert.match(fin, new RegExp(`${n} justes sur ${n}`), fin);
        await photo(s.p, `${format}-4-gagne-${cle}`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
    for (const [cle, nom, choix] of AIDES_VUES) {
      await cas(`${format} l'aide de ${cle} (${nom}) : un dessin, sans la réponse, sans barre oblique`, async () => {
        const c = trouver(cle, choix);
        assert.ok(c, `${cle} ${nom} : un calcul`);
        const [m, n] = cle.split("-");
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT});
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
    await cas(`${format} « Simplifier par une table » : une fraction pas irréductible refusée sans compter, puis la bonne`, async () => {
      const c = trouver("F7-1", x => x.forme === "fs-table" && x.fq.k % 2 === 0 && x.fq.k > 2);
      assert.ok(c);
      const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT});
      // (Lot « les fractions, une case à la fois », 14/12 : « Avec le dessin »
      // se tape case par case dans la fraction ; la fraction entière, c'est
      // « Sans aide ».)
      assert.ok(await appel(s.p, "poser", "F7", 1, c.texte, "aucun"), c.texte);
      await pause(s.p, 700);
      // Divisé par 2 seulement : égale, encore simplifiable.
      await repondre(s.p, `${c.fq.a / 2}/${c.fq.b / 2}`);
      await pause(s.p, 400);
      const bulle = espaces(await texte(s.p, "#answer-feedback"));
      assert.match(bulle, /Encore simplifiable/, bulle);
      await photo(s.p, `${format}-6-encore-simplifiable`);
      await tient(s.p, largeur, hauteur, "la bulle « Encore simplifiable »");
      assert.equal(await appel(s.p, "calcul").then(x => x && x.texte), c.texte, "le même calcul attend");
      // Puis l'irréductible : juste.
      await s.p.click('#play [data-key="clear"]');
      await pause(s.p, 200);
      await repondre(s.p, c.ecrite);
      await pause(s.p, 400);
      const apres = espaces(await texte(s.p, "#answer-feedback"));
      assert.doesNotMatch(apres, /Encore simplifiable/, apres);
      await photo(s.p, `${format}-6b-irreductible`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    await cas(`${format} « On te montre » de « L’inverse »`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT, parcours: avantGagnees("F13-1")});
      await toucherEtoile(s.p, "F13-1");
      await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => /J’apprends|J'apprends/.test(b.textContent)).click());
      await pause(s.p, 1500);
      await photo(s.p, `${format}-7-lecon-F13-1`);
      assert.match(espaces(await s.p.evaluate(() => document.body.innerText)), /inverse/i);
      await tient(s.p, largeur, hauteur, "la leçon");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec.` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
async function large(p) { assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "rien ne sort sur le côté"); }
