// Recette des écrans du lot 4e-B2 de Défi calcul (06/12/2026) : les lignes
// « Pourcentages et proportionnalité » et « Calcul littéral et équations » de « La 4e » (cachée) —
// la 4e est finie, 31 étoiles en six lignes.
// La vraie page, servie en local ; le serveur de suivi simulé.
//
//   node tests/defi-calcul-lot-4e-B2-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches) ; RACINE_DEPOT=<autre
//   dépôt> AVANT=1 : les mêmes écrans sur un autre dépôt, sans les contrôles
//   (la planche « avant »).
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   carte     un élève réglé « jusqu'à la 4e » : « La 4e · 0 étoile sur 33 »,
//             les six lignes, « Pourcentages et proportionnalité » et « La lettre et les
//             équations », onze étoiles ;
//   tente     un « Je tente » de chaque étoile, joué jusqu'au bout : la
//             virgule (« × 1,15 », « 25,5 »), la touche « − » dans
//             « Remplacer la lettre : un négatif », « Équations : a𝑥 + b = c »
//             et « Développer avec un signe − » (l'élève tape le signe dans
//             « □𝑥 □ ») ;
//   ecritures « □/100 × 1 200 » et « 3/12 = 5/□ » en fractions empilées,
//             « □𝑥 □ » et « □ □𝑥 » à deux cases, le signe dans la case ;
//   aides     chaque aide pendant le calcul : un dessin, jamais la réponse ;
//   lecon     « On te montre » de « Augmenter » et de « Développer avec un
//             signe − ».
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
const JOUR = "2026-12-06";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = process.env.AVANT === "1";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const BLEU = "rgb(7, 85, 184)";
const FORMATS = [["telephone", 390, 844], ["ordinateur", 1366, 657]];
const ETOILES = ["P3-1", "P3-2", "P4-1", "P4-2", "P4-3", "P3-3", "L1-3", "E1-2", "E1-3", "L2-6", "L2-4", "L2-5"];
const SIGNEES = ["L1-3", "E1-2", "L2-5", "L2-6"]; // (lot « compléter le cycle 4 » : « Réduire avec des négatifs », l'élève tape le signe)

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
    p = P.appliquerTentative(p, {module: m, niveau: +n, reponses}, {aujourdhui: "2026-12-05", carte: CARTE, palier: 8}).parcours;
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
  ["P3-1", "dizaines", c => c.forme === "co-diz"],
  ["P3-1", "cinq", c => c.forme === "co-cinq"],
  ["P3-2", "case", c => c.forme === "ch-case"],
  ["P3-2", "sur-100", c => c.forme === "ch-prog"],
  ["P4-1", "hausse", c => c.forme === "k-hausse"],
  ["P4-1", "lire-baisse", c => c.forme === "k-lire-b"],
  ["P4-2", "quart", c => c.forme === "ag-quart"],
  ["P4-3", "decimal", c => c.forme === "di-dec"],
  ["P3-3", "haut", c => c.forme === "qp-haut"],
  ["L1-3", "carre", c => c.forme === "ln-x2"],
  ["E1-2", "negative", c => c.forme === "e2-neg"],
  ["E1-3", "deux-cotes", c => c.forme === "e3-grand"],
  ["L2-4", "tuiles", c => c.forme === "lm-xx"],
  ["L2-5", "retournees", c => c.forme === "dn-ax"],
  ["L2-5", "b-moins", c => c.forme === "dn-bx"]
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
  console.log(`Recette du lot 4e-B2 « Pourcentages et proportionnalité », « Calcul littéral et équations »${AVANT ? " (avant)" : ""}`);
  for (const [format, largeur, hauteur] of FORMATS) {
    await cas(`${format} carte : réglé « jusqu'à la 4e » — « La 4e », les lignes « Pourcentages et proportionnalité » et « Calcul littéral et équations »`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT});
      await s.p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].pop().click());
      await pause(s.p, 400);
      await photo(s.p, `${format}-1-carte-4e`);
      if (!AVANT) {
        const porteur = espaces(await s.p.evaluate(() => document.querySelector("#carte-porteur .txt").textContent));
        assert.ok(porteur.includes(ATTENDU.compte(CORE, 8)), porteur);
        const lignes = await texte(s.p, "#carte-lignes");
        assert.match(lignes, /Relatifs : × et ÷[\s\S]*Fractions : × et ÷[\s\S]*Puissances[\s\S]*Puissances de 10 et racines[\s\S]*Pourcentages et proportionnalité[\s\S]*Calcul littéral et équations/, lignes);
        assert.equal(await s.p.evaluate(() => document.querySelectorAll("#carte-lignes [data-cle]").length), ATTENDU.etoiles(CORE, 8)); // (lot « compléter le cycle 4 » : deux de plus)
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
      await cas(`${format} « Je tente » de ${cle} : joué jusqu'au bout${cle === "L2-5" ? ", les deux cases" : ""}${SIGNEES.includes(cle) ? ", la touche « − »" : ""}`, async () => {
        const n = CORE.tailleTentative(cle);
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT, parcours: avantGagnees(cle)});
        await toucherEtoile(s.p, cle);
        const panneau = await texte(s.p, "#panneau-corps");
        assert.match(panneau, new RegExp(`${n} calculs · ${n - CORE.fauxPermisTentative(n)} justes pour gagner`), panneau);
        await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => b.textContent.trim().startsWith("Je tente")).click());
        await pause(s.p, 1500);
        let negatifs = 0;
        for (let i = 0; i < n; i += 1) {
          const c = await appel(s.p, "calcul");
          assert.ok(c, `calcul ${i + 1}`);
          assert.doesNotMatch(espaces(await texte(s.p, "#expression")), /\//, "pas de barre oblique dans le calcul");
          const ecrite = CORE.reponseEcrite(c);
          if (/^−|\/−/.test(ecrite.replace(/-/g, "−"))) negatifs += 1;
          const touche = await s.p.evaluate(() => { const t = document.querySelector('#play [data-key="−"]'); return Boolean(t) && getComputedStyle(t).visibility !== "hidden" && getComputedStyle(t).display !== "none"; });
          if (/−/.test(ecrite.replace(/-/g, "−"))) assert.equal(touche, true, "la touche « − »");
          if (!SIGNEES.includes(cle)) assert.equal(touche, false, "pas de touche « − »");
          if (i === 1) { await photo(s.p, `${format}-3-tente-${cle}`); await tient(s.p, largeur, hauteur, `« Je tente » de ${cle}`); }
          await repondre(s.p, ecrite);
          await pause(s.p, 2200);
        }
        if (SIGNEES.includes(cle)) assert.ok(negatifs >= 2, `${negatifs} réponses négatives (règle 37)`);
        else assert.equal(negatifs, 0);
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
    await cas(`${format} les écritures : « □/100 × 1 200 » et « 3/12 = 5/□ » empilées ; « □𝑥 □ » et « □ □𝑥 », deux cases, le signe dans la case (« + 6 »)`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT});
      const pc = CORE.niveauDe("P3-2").niveau.imposes.find(x => espaces(x.texte) === "60 = □/100 × 1 200");
      assert.ok(await appel(s.p, "poser", "P3", 2, pc.texte, "aucun"), pc.texte);
      await pause(s.p, 700);
      const f = await s.p.evaluate(() => {
        const e = document.querySelector("#expression .dc-frac");
        if (!e) return null;
        const num = e.querySelector(".dc-frac-num").getBoundingClientRect();
        const den = e.querySelector(".dc-frac-den").getBoundingClientRect();
        return {caseEnHaut: Boolean(e.querySelector(".dc-frac-num .inline-answer")), den: e.querySelector(".dc-frac-den").textContent, dessus: num.bottom <= den.top + 2};
      });
      assert.ok(f && f.caseEnHaut && f.dessus && /100/.test(f.den), JSON.stringify(f));
      await taper(s.p, "5");
      await photo(s.p, `${format}-6-sur-100`);
      await tient(s.p, largeur, hauteur, "□/100 × 1 200");
      await valider(s.p);
      await pause(s.p, 400);
      const q = CORE.niveauDe("P3-3").niveau.imposes[0];
      assert.ok(await appel(s.p, "poser", "P3", 3, q.texte, "image"), q.texte);
      await pause(s.p, 700);
      assert.equal(await s.p.evaluate(() => document.querySelectorAll("#expression .dc-frac").length), 2, "deux fractions empilées");
      await photo(s.p, `${format}-6b-fractions`);
      // (Lot « plages de tête », 07/12 : le signe dans la case — « □𝑥 □ »,
      // « □ □𝑥 » ; un nombre tapé sans signe s'affiche « + 6 ».)
      for (const [texteD, n, niv, vu] of [["−2(𝑥 + 4) = □𝑥 □", 0, 5, "−8"], ["4(3 − 2𝑥) = □ □𝑥", 1, 5, "−8"], ["−2𝑥 + 5 − 4𝑥 + 1 = □𝑥 □", 2, 6, "+ 6"]]) {
        const d = CORE.niveauDe(`L2-${niv}`).niveau.imposes.find(x => espaces(x.texte) === texteD);
        assert.ok(await appel(s.p, "poser", "L2", niv, d.texte, "image"), d.texte);
        await pause(s.p, 700);
        assert.equal(await s.p.evaluate(() => document.querySelectorAll("#expression .inline-answer").length), 2, `${texteD} : deux cases`);
        const touche = await s.p.evaluate(() => { const t = document.querySelector('#play [data-key="−"]'); return Boolean(t) && getComputedStyle(t).visibility !== "hidden" && getComputedStyle(t).display !== "none"; });
        assert.equal(touche, true, `${texteD} : la touche « − » (toute l'étoile)`);
        const [a, b] = CORE.reponseEcrite(d).split("/");
        await taper(s.p, a);
        await valider(s.p);
        await taper(s.p, b);
        const lues = await s.p.evaluate(() => [...document.querySelectorAll("#expression .inline-answer")].map(e => e.textContent.replace(/\s+/g, " ").trim()));
        assert.equal(lues[1], vu, `${texteD} : ${JSON.stringify(lues)}`);
        await photo(s.p, `${format}-6${["c", "d", "e"][n]}-${["developper-signe", "developper-b-moins", "reduire-plus"][n]}`);
        await tient(s.p, largeur, hauteur, texteD);
        await valider(s.p);
        await pause(s.p, 600);
      }
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    for (const [cle, nom] of [["P4-2", "Augmenter d’un pourcentage"], ["L2-5", "Développer avec un signe −"]]) {
      await cas(`${format} « On te montre » de « ${nom} »`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT, parcours: avantGagnees(cle)});
        await toucherEtoile(s.p, cle);
        await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => /J’apprends|J'apprends/.test(b.textContent)).click());
        await pause(s.p, 1500);
        await photo(s.p, `${format}-7-lecon-${cle}`);
        assert.ok(await s.p.evaluate(() => Boolean(document.querySelector("#aide svg, .panel:not([hidden]) svg"))), "le dessin de la leçon");
        await tient(s.p, largeur, hauteur, "la leçon");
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
