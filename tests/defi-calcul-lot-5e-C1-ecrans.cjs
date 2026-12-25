// Recette des écrans du lot 5e-C1 de Défi calcul (03/12/2026) : les lignes
// « Fractions et pourcentages » (Dénominateurs plus grands, Un nombre,
// plusieurs écritures, 1 % d'un nombre) et « La lettre et les équations »
// (Remplacer la lettre, avec un carré) de « La 5e ». La vraie page, servie
// en local, un élève connecté par code et réglé « jusqu'à la 5e » (serveur
// de suivi simulé).
//
//   node tests/defi-calcul-lot-5e-C1-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches).
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   carte     « La 5e » : ses six lignes, 25 étoiles (lot 5e-C2a : une de plus) ;
//   tente     « Je tente » de chaque étoile : une réponse juste, une fausse ;
//             pas de touche « − » ; la virgule où il faut ; 5/6 + 3/8 =
//             □/□ : la fraction à deux cases ;
//   montrer   « On te montre » (les multiples, les trois droites, les 100
//             cases, l'escalier) ;
//   aide      l'entraînement avec le dessin, une erreur connue et sa bulle ;
//   apprends  l'exemple de la leçon et J'écris en entier ;
//   egale     58/48 pour 5/6 + 3/8 : juste (une fraction égale).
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
const espaces = t => String(t || "").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim();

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
const ETOILES = [["F10", 2], ["P1", 2], ["P2", 2], ["L1", 1], ["L1", 2]];
// Une réponse fausse connue (l'erreur que la bulle explique), sinon la bonne + 1.
function fausse(c) {
  const d = c.donnees || {};
  for (const k of ["colles", "surProduit", "rang1", "parD", "une", "rang", "colle", "ordre", "double", "tout"]) if (d[k] > 0 && d[k] !== c.reponse) return d[k];
  return c.reponse + 1;
}
const ecrire = (c, r) => CORE.ecrireReponse(c, r).replace(/[\u00a0\u202f]/g, "");
// Une réponse, une case après l'autre (« 29/24 » dans « □/□ » : 29,
// Valider, 24, Valider).
const enCases = (c, r) => (CORE.nombreDeCases(c.texte) >= 2 ? ecrire(c, r).split("/") : [ecrire(c, r)]);
async function repondre(p, c, r) {
  const parts = enCases(c, r);
  for (const part of parts) { await taper(p, part); await valider(p); }
}
const signeVisible = p => p.evaluate(() => { const t = document.getElementById("touches"); const s = t && t.querySelector(".dc-touche-signe"); return Boolean(t && !t.hidden && s && !s.hidden); });
const virguleVisible = p => p.evaluate(() => { const k = document.querySelector('#play [data-key=","]'); return Boolean(k && k.offsetParent !== null && !k.disabled); });
const bulle = async p => espaces(await p.evaluate(() => document.getElementById("answer-feedback").textContent));

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot 5e-C1");
  for (const [largeur, hauteur] of [[390, 844], [1366, 657]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} carte, élève réglé à la 5e : les six lignes de « La 5e », toutes ses étoiles`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
      await s.p.evaluate(() => document.querySelectorAll("#carte-etages .ck-onglet")[6].click());
      await pause(s.p, 300);
      const lignes = await s.p.evaluate(() => [...document.querySelectorAll(".ck-ligne")].map(l => [l.querySelector("h3").textContent.trim(), [...l.querySelectorAll(".ck-case")].map(c => c.dataset.cle)]));
      const voulues = {"Fractions, pourcentages, proportionnalité": ATTENDU.ligne(CORE, 7, "Fractions, pourcentages, proportionnalité"), "Calcul littéral et équations": ATTENDU.ligne(CORE, 7, "Calcul littéral et équations")}; // (lot 5e-C2a : les équations au bout)
      Object.entries(voulues).forEach(([nom, cles]) => {
        const l = lignes.find(([h]) => espaces(h).includes(nom));
        assert.ok(l, `${nom} : ${JSON.stringify(lignes)}`);
        assert.deepEqual(l[1], cles);
      });
      assert.equal(lignes.length, ATTENDU.lignes(CORE, 7).length);
      const porteur = await s.p.evaluate(() => document.querySelector("#carte-porteur .txt span").textContent);
      assert.equal(espaces(porteur), ATTENDU.compte(CORE, 7));
      await s.p.evaluate(() => { const l = [...document.querySelectorAll(".ck-ligne")].find(x => x.textContent.includes("Calcul littéral")); if (l) l.scrollIntoView({block: "center"}); });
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
          const virgule = id === "P2" || (id === "P1" && !c.texte.includes("□/"));
          assert.equal(await virguleVisible(s.p), virgule, `${cle} : ${c.texte} — la virgule`);
          if (mode === "juste") await photo(s.p, `${f}-${cle}-tente`);
          const r = mode === "juste" ? c.reponse : fausse(c);
          await repondre(s.p, c, r);
          // (Deux cases, faux : la première juste, la seconde fausse — lues
          // tout de suite, avant le calcul suivant.)
          const lues = null;
          const voulu = mode === "juste" ? "is-correct" : "is-wrong";
          const lireClasse = () => s.p.evaluate(() => { const e = document.getElementById("inline-answer") || document.getElementById("inline-answer-num"); return e ? e.className : ""; });
          let classe = "";
          for (let k = 0; k < 20 && !classe.includes(voulu); k += 1) { await pause(s.p, 100); classe = await lireClasse(); }
          await photo(s.p, `${f}-${cle}-tente-${mode}`);
          await tient(s.p, largeur, hauteur, `${cle} ${mode}`);
          assert.ok(classe.includes(voulu), `${c.texte} → ${r} : ${classe} ${JSON.stringify(lues)}`);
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
        const c = tire.find(x => fausse(x) !== x.reponse + 1) || tire[0];
        assert.ok(await appel(s.p, "poser", id, n, c.texte, "image"), c.texte);
        await pause(s.p, 600);
        await photo(s.p, `${f}-${cle}-aide`);
        await tient(s.p, largeur, hauteur, "l'aide");
        // (Lot « fractions une case à la fois » : le dénominateur commun se
        // joue pas à pas ; les étapes d'avant justes, l'erreur à la dernière,
        // où le dénominateur est déjà écrit.)
        const etapes = (CORE.dessinAEtapesDe(c) || {etapes: []}).etapes;
        for (const e of etapes.slice(0, -1)) { await taper(s.p, e.reponse); await valider(s.p); await pause(s.p, 300); }
        const derniere = etapes[etapes.length - 1];
        if (derniere && derniere.remplis) { await taper(s.p, enCases(c, fausse(c))[0]); await valider(s.p); }
        else await repondre(s.p, c, fausse(c));
        await pause(s.p, 300);
        await photo(s.p, `${f}-${cle}-aide-faux`);
        const b = await bulle(s.p);
        assert.ok(b.length > 5, `${c.texte} : la bulle (« ${b} »)`);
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
          for (const part of enCases(lecon.etapes[k], lecon.etapes[k].reponse)) { await taper(e.p, part); await valider(e.p); }
          await pause(e.p, 400);
          await photo(e.p, `${f}-${cle}-ecris-${k + 2}`);
          await tient(e.p, largeur, hauteur, `J'écris, ligne ${k + 2}`);
        }
        assert.deepEqual(e.erreurs, []);
        await e.ctx.close();
      });
    }
    // Une fraction égale est juste (choix de Gwenaël, lot 6).
    await cas(`${f} 5/6 + 3/8 = □/□ : 58/48, une fraction égale, est juste`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
      // (Lot « les fractions, une case à la fois », 14/12 : « Avec le dessin »
      // se tape case par case dans le dessin ; la fraction entière, c'est
      // « Sans aide ».)
      assert.ok(await appel(s.p, "poser", "F10", 2, "5/6 + 3/8 = □/□", "aucun"));
      await pause(s.p, 600);
      await photo(s.p, `${f}-F10-2-pose`);
      for (const part of ["58", "48"]) { await taper(s.p, part); await valider(s.p); }
      await pause(s.p, 300);
      await photo(s.p, `${f}-F10-2-egale`);
      const lu = await cases(s.p);
      assert.deepEqual(lu.map(x => x.texte), ["58", "48"]);
      assert.ok(lu.every(x => /is-correct/.test(x.classe)), JSON.stringify(lu));
      await tient(s.p, largeur, hauteur, "la fraction égale");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec.` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
