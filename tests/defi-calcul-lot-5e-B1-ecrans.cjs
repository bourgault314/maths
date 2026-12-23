// Recette des écrans du lot 5e-B1 de Défi calcul (03/12/2026) : « Priorités »
// et « Tables, carrés et cubes », deux lignes de « La 5e ». La vraie page,
// servie en local, un élève connecté par code et réglé « jusqu'à la 5e »
// (serveur de suivi simulé).
//
//   node tests/defi-calcul-lot-5e-B1-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches).
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   carte     sept onglets ; « La 5e » : ses trois lignes, 14 étoiles ; le
//             cadre ne bouge pas ;
//   tente     « Je tente » de chaque étoile : une réponse juste, une fausse ;
//             pas de touche « − » ;
//   montrer   « On te montre » (toucher le calcul à faire en premier, le
//             carré quadrillé, le cube, le facteur commun) ;
//   aide      l'entraînement avec le dessin, une erreur connue et sa bulle ;
//   apprends  l'exemple de la leçon et J'écris en entier (l'escalier et ses
//             « = » en colonne).
// Le cadre tient entier à l'ordinateur ; rien ne sort sur le côté.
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
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const PAGE_ESSAI = "/outils/calcul_mental/defi_calcul_modules.html?test&essai=1";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const SEULEMENT = process.env.SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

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
async function ouvrir(nav, base, largeur, hauteur, {sansCode = false, page = PAGE, etage = 0} = {}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date("2026-12-03T09:00:00+04:00")});
  await p.addInitScript(sansCode => { try { localStorage.clear(); sessionStorage.clear(); if (!sansCode) sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; }, sansCode);
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: etage ? {"defi-calcul": {etage}} : {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + page);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
// (Lot 5e-A2 : « − » et « , » aussi, par leurs touches.)
const taper = async (p, t) => { for (const c of String(t).replace(/-/g, "−")) if (/[0-9,−]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 60); };
const valider = async p => { await p.click("#validate"); await pause(p, 200); };
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
// Les deux cases : leurs classes, leurs noms (lecteur d'écran), leur texte.
const cases = p => p.evaluate(() => [...document.querySelectorAll("#inline-answer-num, #inline-answer-den")].map(e => ({classe: e.className, nom: e.getAttribute("aria-label"), texte: e.textContent.trim()})));
// Une réponse en deux cases, au pavé : la première, Valider (la case vide), la seconde.
async function deuxCases(p, x, y) { await taper(p, x); await valider(p); await taper(p, y); }
// Une réponse juste, quel que soit le calcul (pour avancer dans un « Je tente »).
async function repondreJuste(p, calcul) {
  const ecrite = CORE.ecrireReponse(calcul, calcul.reponse);
  const parts = CORE.nombreDeCases ? (CORE.nombreDeCases(calcul.texte) >= 2 ? ecrite.split("/") : [ecrite]) : [ecrite];
  for (let i = 0; i < parts.length; i += 1) { await taper(p, parts[i]); await valider(p); }
  await pause(p, 1500);
}


let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
const ETOILES = [["C2", 1], ["C2", 2], ["C2", 3], ["C2", 4], ["C5", 1], ["X1", 1], ["X1", 2], ["X1", 3]];
// Une réponse fausse connue (l'erreur que la bulle explique), sinon la bonne + 1.
function fausse(c) {
  const d = c.donnees || {};
  for (const k of ["gauche", "droite", "sansPar", "gaucheX", "foisDeux", "foisExp", "moitie", "pa", "total"]) if (d[k] > 0 && d[k] !== c.reponse && Number.isInteger(d[k])) return d[k];
  return c.reponse + 1;
}
const signeVisible = p => p.evaluate(() => { const t = document.getElementById("touches"); const s = t && t.querySelector(".dc-touche-signe"); return Boolean(t && !t.hidden && s && !s.hidden); });

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot 5e-B1");
  for (const [largeur, hauteur] of [[390, 844], [1366, 657]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} carte, élève réglé à la 5e : sept onglets, les trois lignes de « La 5e », toutes ses étoiles`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
      assert.equal(await s.p.evaluate(() => document.querySelectorAll("#carte-etages .ck-onglet").length), 7);
      await s.p.evaluate(() => document.querySelectorAll("#carte-etages .ck-onglet")[6].click());
      await pause(s.p, 300);
      const lignes = await s.p.evaluate(() => [...document.querySelectorAll(".ck-ligne")].map(l => [l.querySelector("h3").textContent.trim(), [...l.querySelectorAll(".ck-case")].map(c => c.dataset.cle)]));
      const voulues = {"Priorités": ATTENDU.ligne(CORE, 7, "Priorités"), "Tables, carrés et cubes": ATTENDU.ligne(CORE, 7, "Tables, carrés et cubes")}; // (lot 5e-B2 : « Décomposer avec les tables » au bout)
      Object.entries(voulues).forEach(([nom, cles]) => {
        const l = lignes.find(([h]) => espaces(h).includes(nom));
        assert.ok(l, `${nom} : ${JSON.stringify(lignes)}`);
        assert.deepEqual(l[1], cles);
      });
      const porteur = await s.p.evaluate(() => document.querySelector("#carte-porteur .txt span").textContent);
      assert.equal(espaces(porteur), ATTENDU.compte(CORE, 7)); // (lot 5e-B2 : cinq de plus)
      await photo(s.p, `${f}-carte-5e`);
      await s.p.evaluate(() => { const l = [...document.querySelectorAll(".ck-ligne")].find(x => x.textContent.includes("Tables, carrés")); if (l) l.scrollIntoView({block: "center"}); });
      await pause(s.p, 200);
      await photo(s.p, `${f}-carte-5e-bas`);
      await tient(s.p, largeur, hauteur, "la carte");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    for (const [id, n] of ETOILES) {
      const cle = `${id}-${n}`;
      await cas(`${f} ${cle} « Je tente » : juste, puis faux ; pas de touche « − »`, async () => {
        for (const mode of ["juste", "faux"]) {
          const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
          assert.ok(await appel(s.p, "tenter", id, n));
          await pause(s.p, 600);
          assert.equal(await signeVisible(s.p), false, `${cle} : pas de touche « − »`);
          const c = await appel(s.p, "calcul");
          if (mode === "juste") await photo(s.p, `${f}-${cle}-tente`);
          const r = mode === "juste" ? c.reponse : fausse(c);
          await taper(s.p, CORE.ecrireReponse(c, r).replace(/[  ]/g, ""));
          await valider(s.p);
          const voulu = mode === "juste" ? "is-correct" : "is-wrong";
          let classe = "";
          for (let k = 0; k < 20 && !classe.includes(voulu); k += 1) { await pause(s.p, 100); classe = await s.p.evaluate(() => document.getElementById("inline-answer").className); }
          await photo(s.p, `${f}-${cle}-tente-${mode}`);
          await tient(s.p, largeur, hauteur, `${cle} ${mode}`);
          assert.ok(classe.includes(voulu), `${c.texte} → ${r} : ${classe}`);
          assert.deepEqual(s.erreurs, []);
          await s.ctx.close();
        }
      });
      await cas(`${f} ${cle} « On te montre »`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
        assert.ok(await appel(s.p, "montrer", id, n));
        await pause(s.p, 900);
        await photo(s.p, `${f}-${cle}-montrer`);
        await tient(s.p, largeur, hauteur, "On te montre");
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
      await cas(`${f} ${cle} entraînement avec le dessin : une erreur connue, la bulle l'explique`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
        const tire = CORE.genererTentative(cle, {graine: 7, base: 11});
        // (Lot « aides de la recherche » V7, 18/12 : 12² se joue une question
        // à la fois — la bulle de l'erreur connue se voit sur un calcul sans
        // étapes.)
        const c = tire.find(x => fausse(x) !== x.reponse + 1 && !(x.module === "X1" && x.donnees.n <= 1) && !(x.module === "X1" && CORE.dessinAEtapesDe(x))) || tire[0];
        assert.ok(await appel(s.p, "poser", id, n, c.texte, "image"), c.texte);
        await pause(s.p, 600);
        await photo(s.p, `${f}-${cle}-aide`);
        await tient(s.p, largeur, hauteur, "l'aide");
        // (Lot « aides guidées », 23/12 : le facteur commun se joue en deux
        // étapes — deux fautes sur la première, et elle est donnée.)
        const etapes = cle === "C5-1" && CORE.dessinAEtapesDe(c);
        if (etapes) {
          for (let k = 0; k < 2; k += 1) { await taper(s.p, "1"); await valider(s.p); await pause(s.p, 300); }
          await photo(s.p, `${f}-${cle}-aide-faux`);
          assert.equal(await s.p.evaluate(() => [...document.querySelectorAll("#expression .is-corrected")].length), 1, `${c.texte} : l'étape est donnée`);
          await tient(s.p, largeur, hauteur, "l'erreur");
          assert.deepEqual(s.erreurs, []);
          await s.ctx.close();
          return;
        }
        await taper(s.p, CORE.ecrireReponse(c, fausse(c)).replace(/[  ]/g, ""));
        await valider(s.p);
        await pause(s.p, 300);
        await photo(s.p, `${f}-${cle}-aide-faux`);
        const bulle = espaces(await s.p.evaluate(() => document.getElementById("answer-feedback").textContent));
        assert.ok(bulle.length > 5, `${c.texte} : la bulle (« ${bulle} »)`);
        await tient(s.p, largeur, hauteur, "l'erreur");
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
      await cas(`${f} ${cle} J'apprends : l'exemple, puis J'écris en entier`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
        assert.ok(await appel(s.p, "apprendre", id, n));
        await pause(s.p, 900);
        await photo(s.p, `${f}-${cle}-exemple`);
        await tient(s.p, largeur, hauteur, "l'exemple");
        await s.ctx.close();
        const e = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
        assert.ok(await appel(e.p, "ecrire", id, n, "lecon"));
        await pause(e.p, 700);
        await photo(e.p, `${f}-${cle}-ecris-1`);
        await tient(e.p, largeur, hauteur, "J'écris, ligne 1");
        const lecon = CORE.niveauDe(cle).niveau.apprends.ecris;
        for (let k = 0; k < lecon.etapes.length; k += 1) {
          await taper(e.p, CORE.ecrireReponse(lecon.etapes[k], lecon.etapes[k].reponse).replace(/[  ]/g, ""));
          await valider(e.p);
          await pause(e.p, 400);
          await photo(e.p, `${f}-${cle}-ecris-${k + 2}`);
          await tient(e.p, largeur, hauteur, `J'écris, ligne ${k + 2}`);
        }
        assert.deepEqual(e.erreurs, []);
        await e.ctx.close();
      });
    }
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec.` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
