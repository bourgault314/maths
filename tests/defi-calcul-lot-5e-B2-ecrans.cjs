// Recette des écrans du lot 5e-B2 de Défi calcul (03/12/2026) : « Décomposer
// avec les tables » (au bout de « Tables, carrés et cubes ») et la ligne
// « Décimaux : × et ÷ » de « La 5e ». La vraie page, servie en local, un
// élève connecté par code et réglé « jusqu'à la 5e » (serveur de suivi
// simulé).
//
//   node tests/defi-calcul-lot-5e-B2-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches).
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   carte     « La 5e » : ses quatre lignes, 19 étoiles ;
//   tente     « Je tente » de chaque étoile : une réponse juste, une fausse ;
//             pas de touche « − » ; la virgule aux décimaux ; 56 = □ × □ :
//             deux cases ;
//   produit   « 56 = □ × □ » (choix de Gwenaël du 03/12) : « 1 × 56 »
//             refusé sans compter, le message ; une autre bonne façon,
//             « Bravo ! 24 = 4 × 6, et aussi 3 × 8. » ; « 3 × 6 » corrigé
//             en « 3 × 8 », la case fausse en rouge ;
//   montrer   « On te montre » (la table, le tableau des rangs, la barre
//             coupée, les sauts) ;
//   aide      l'entraînement avec le dessin, une erreur connue et sa bulle ;
//   apprends  l'exemple de la leçon et J'écris en entier.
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
const ETOILES = [["M4", 9], ["D11", 2], ["D13", 1], ["D15", 1], ["D15", 2]];
// Une réponse fausse connue (l'erreur que la bulle explique), sinon la bonne + 1.
function fausse(c) {
  const d = c.donnees || {};
  if (Array.isArray(c.reponse)) return [c.reponse[0], c.reponse[1] === 10 ? 9 : c.reponse[1] + 1];
  for (const k of ["foisEntier", "moitie", "fois", "surEntier", "deTrop"]) if (d[k] > 0 && d[k] !== c.reponse) return d[k];
  return c.reponse + 1;
}
const ecrire = (c, r) => CORE.ecrireReponse(c, r).replace(/[  ]/g, "");
// Une réponse, une case après l'autre (« 7/8 » : 7, Valider, 8, Valider).
async function repondre(p, c, r) {
  const parts = Array.isArray(r) ? r.map(String) : [ecrire(c, r)];
  for (const part of parts) { await taper(p, part); await valider(p); }
}
const signeVisible = p => p.evaluate(() => { const t = document.getElementById("touches"); const s = t && t.querySelector(".dc-touche-signe"); return Boolean(t && !t.hidden && s && !s.hidden); });
const virguleVisible = p => p.evaluate(() => { const k = document.querySelector('#play [data-key=","]'); return Boolean(k && k.offsetParent !== null && !k.disabled); });
const bulle = async p => espaces(await p.evaluate(() => document.getElementById("answer-feedback").textContent));

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot 5e-B2");
  for (const [largeur, hauteur] of [[390, 844], [1366, 657]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} carte, élève réglé à la 5e : les lignes de « La 5e » (six depuis le lot 5e-C1), toutes ses étoiles`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
      await s.p.evaluate(() => document.querySelectorAll("#carte-etages .ck-onglet")[6].click());
      await pause(s.p, 300);
      const lignes = await s.p.evaluate(() => [...document.querySelectorAll(".ck-ligne")].map(l => [l.querySelector("h3").textContent.trim(), [...l.querySelectorAll(".ck-case")].map(c => c.dataset.cle)]));
      const voulues = {"Tables, carrés et cubes": ATTENDU.ligne(CORE, 7, "Tables, carrés et cubes"), "Décimaux": ATTENDU.ligne(CORE, 7, "Décimaux")};
      Object.entries(voulues).forEach(([nom, cles]) => {
        const l = lignes.find(([h]) => espaces(h).includes(nom));
        assert.ok(l, `${nom} : ${JSON.stringify(lignes)}`);
        assert.deepEqual(l[1], cles);
      });
      assert.equal(lignes.length, ATTENDU.lignes(CORE, 7).length); // (lot 5e-C1 : deux lignes de plus)
      const porteur = await s.p.evaluate(() => document.querySelector("#carte-porteur .txt span").textContent);
      assert.equal(espaces(porteur), ATTENDU.compte(CORE, 7));
      await s.p.evaluate(() => { const l = [...document.querySelectorAll(".ck-ligne")].find(x => x.textContent.includes("Décimaux")); if (l) l.scrollIntoView({block: "center"}); });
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
          assert.equal(await virguleVisible(s.p), id !== "M4", `${cle} : la virgule`);
          const c = await appel(s.p, "calcul");
          if (mode === "juste") await photo(s.p, `${f}-${cle}-tente`);
          const r = mode === "juste" ? c.reponse : fausse(c);
          await repondre(s.p, c, r);
          // (Deux cases, faux : la première juste, la seconde fausse — lues
          // tout de suite, avant le calcul suivant.)
          const lues = id === "M4" ? await cases(s.p) : null;
          const voulu = mode === "juste" ? "is-correct" : "is-wrong";
          const lireClasse = () => s.p.evaluate(() => { const e = document.getElementById("inline-answer") || document.getElementById("inline-answer-num"); return e ? e.className : ""; });
          let classe = "";
          for (let k = 0; k < 20 && !classe.includes(voulu); k += 1) { await pause(s.p, 100); classe = await lireClasse(); }
          await photo(s.p, `${f}-${cle}-tente-${mode}`);
          await tient(s.p, largeur, hauteur, `${cle} ${mode}`);
          if (id !== "M4" || mode === "juste") assert.ok(classe.includes(voulu), `${c.texte} → ${r} : ${classe}`);
          else {
            assert.match(lues[0].classe, /is-correct/, JSON.stringify(lues));
            assert.match(lues[1].classe, /is-wrong/, JSON.stringify(lues));
          }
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
        const c = tire.find(x => !Array.isArray(x.reponse) ? fausse(x) !== x.reponse + 1 : x.forme === "deco-une") || tire[0];
        assert.ok(await appel(s.p, "poser", id, n, c.texte, "image"), c.texte);
        await pause(s.p, 600);
        await photo(s.p, `${f}-${cle}-aide`);
        await tient(s.p, largeur, hauteur, "l'aide");
        // (Le tableau des rangs se joue à étapes, comme en 6e : le compte
        // dans le rang d'abord — « 2 × 50 = 100 » —, puis le calcul.)
        // (Lot « parcours d'une étoile » : « Dizaines × décimal » a l'aide de
        // la planche PE-2 — les centièmes écrits, sans étape à taper.)
        if (id === "D11" && await appel(s.p, "caseDuDessin")) { await taper(s.p, String(c.donnees.R)); await valider(s.p); await pause(s.p, 300); }
        await repondre(s.p, c, fausse(c));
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
          await taper(e.p, ecrire(lecon.etapes[k], lecon.etapes[k].reponse));
          await valider(e.p);
          await pause(e.p, 400);
          await photo(e.p, `${f}-${cle}-ecris-${k + 2}`);
          await tient(e.p, largeur, hauteur, `J'écris, ligne ${k + 2}`);
        }
        assert.deepEqual(e.erreurs, []);
        await e.ctx.close();
      });
    }
    // L'ordre « produit » (choix de Gwenaël du 03/12).
    const vingtQuatre = CORE.genererSerie("M4-9", {graine: 1, total: 60}).find(c => c.donnees.n === 24)
      || Object.values(CORE.genererSerie("M4-9", {graine: 2, total: 60})).find(c => c.donnees.n === 24);
    await cas(`${f} 24 = □ × □ : « 1 × 24 » refusé sans compter, le message ; l'élève retape`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
      assert.ok(await appel(s.p, "poser", "M4", 9, vingtQuatre.texte, "image"), vingtQuatre.texte);
      await pause(s.p, 600);
      await repondre(s.p, vingtQuatre, [1, 24]);
      await pause(s.p, 300);
      await photo(s.p, `${f}-M4-9-refus`);
      assert.equal(await bulle(s.p), "1 × 24 = 24, c’est vrai. Ici, deux nombres des tables, de 2 à 10.");
      const lu = await cases(s.p);
      assert.ok(lu.every(x => !/is-wrong|is-corrected/.test(x.classe)), `pas compté : ${JSON.stringify(lu)}`);
      await tient(s.p, largeur, hauteur, "le refus");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    await cas(`${f} 24 = □ × □ : une autre bonne façon — « Bravo ! 24 = 4 × 6, et aussi 3 × 8. »`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
      assert.ok(await appel(s.p, "poser", "M4", 9, vingtQuatre.texte, "image"), vingtQuatre.texte);
      await pause(s.p, 600);
      await repondre(s.p, vingtQuatre, [4, 6]);
      await pause(s.p, 200);
      await photo(s.p, `${f}-M4-9-autre-facon`);
      assert.equal(await bulle(s.p), "Bravo ! 24 = 4 × 6, et aussi 3 × 8.");
      const lu = await cases(s.p);
      assert.deepEqual(lu.map(x => x.texte), ["4", "6"]);
      assert.ok(lu.every(x => /is-correct/.test(x.classe)));
      await tient(s.p, largeur, hauteur, "la bonne réponse");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    await cas(`${f} 24 = □ × □ : « 3 × 6 » se corrige en « 3 × 8 », la case fausse en rouge, la table entoure les quatre cases`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
      assert.ok(await appel(s.p, "poser", "M4", 9, vingtQuatre.texte, "image"), vingtQuatre.texte);
      await pause(s.p, 600);
      await repondre(s.p, vingtQuatre, [3, 6]);
      await pause(s.p, 300);
      await photo(s.p, `${f}-M4-9-corrige`);
      assert.equal(await bulle(s.p), "3 × 6 = 18, pas 24.");
      const lu = await cases(s.p);
      assert.deepEqual(lu.map(x => x.texte), ["3", "8"]);
      assert.ok(!/est-fausse/.test(lu[0].classe) && /est-fausse/.test(lu[1].classe), JSON.stringify(lu));
      assert.equal(await s.p.evaluate(() => document.querySelectorAll(".dc-table-produits circle").length), 4);
      await tient(s.p, largeur, hauteur, "la correction");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec.` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
