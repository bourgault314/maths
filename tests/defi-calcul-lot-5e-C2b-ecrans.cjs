// Recette des écrans du lot 5e-C2b de Défi calcul (03/12/2026) : le calcul
// littéral — « Réduire » (L2-1), « Développer : k(a𝑥 + b) » (L2-2),
// « Factoriser : k𝑥 + kb » (L2-3), au bout de « La lettre et les
// équations » de « La 5e ». La vraie page, servie en local, un élève
// connecté par code et réglé « jusqu'à la 5e » (serveur de suivi simulé).
//
//   node tests/defi-calcul-lot-5e-C2b-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches).
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657), pour chaque
// étoile :
//   carte     « La 5e » : ses six lignes, 29 étoiles ; la lettre et les
//             équations, six étoiles ;
//   tente     « Je tente » : une réponse juste, une fausse ; ni la touche
//             « − », ni la virgule ; deux cases : le bord bleu (couleur
//             calculée) suit la case où l'on tape (règle 31) ;
//   montrer   « On te montre » : les tuiles, les lignes tapées, le dessin
//             garde sa taille ;
//   aide      l'entraînement avec le dessin (le tableau, les familles),
//             chaque sorte, une erreur connue et sa bulle ;
//   ecris     J'écris en entier (une case par ligne) ; le dessin
//             garde sa taille.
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
  await p.clock.install({time: new Date("2026-12-04T09:00:00+04:00")});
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
// Une réponse fausse connue (l'erreur que la bulle explique), sinon la bonne + 1.
function fausse(c) {
  const d = c.donnees || {};
  for (const k of ["oubli", "renverse", "envers"]) if (d[k] > 0 && d[k] !== c.reponse) return d[k];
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
// (Avec la touche « − », la virgule garde sa place, cachée : visibility.)
const virguleVisible = p => p.evaluate(() => { const k = document.querySelector('#play [data-key=","]'); return Boolean(k && k.offsetParent !== null && !k.disabled && getComputedStyle(k).visibility !== "hidden"); });
const bulle = async p => espaces(await p.evaluate(() => document.getElementById("answer-feedback").textContent));

const casesVues = p => p.evaluate(() => [...document.querySelectorAll("#expression .inline-answer[data-partie]")].map(e => {
  const s = getComputedStyle(e);
  return {partie: e.dataset.partie, active: e.classList.contains("est-active"), bord: s.borderTopColor, fond: s.backgroundColor};
}));
const BLEU = "rgb(7, 85, 184)"; // (--blue de Défi calcul)
// Une erreur connue de chaque sorte (la bulle l'explique).
function fausseL2(c) {
  const d = c.donnees;
  if (c.module !== "L2") return null;
  const [u, v] = c.attendus || [c.reponse];
  if (c.niveau === 1) {
    if (d.un > 0) return c.attendus ? [d.un, v] : d.un;
    if (d.signeX > 0) return c.attendus ? [d.signeX, v] : d.signeX;
    if (d.signeN > 0) return [u, d.signeN];
    return c.attendus ? [u + 1, v] : u + 1;
  }
  if (c.niveau === 2) return [u, c.l2.b];
  return c.l2.facteur ? d.ka : [d.ka, v];
}
async function repondreListe(p, c, r) {
  const parts = Array.isArray(r) ? r : [r];
  for (const part of parts) { await taper(p, String(part)); await valider(p); }
}
const ETOILES = [
  ["L2", 1, "reduire", ["6𝑥 + 8 + 9𝑥 − 6", "𝑥 + 9𝑥", "13𝑥 − 8𝑥", "2 + 3𝑥 + 8 + 𝑥"]],
  ["L2", 2, "developper", ["(𝑥 + 2) × 5", "3(5𝑥 − 9)", "2(4𝑥 + 5)"]],
  ["L2", 3, "factoriser", ["28𝑥 + 21", "35𝑥 − 45", "12𝑥 + 8 = □(3𝑥 + 2)"]]
];

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot 5e-C2b");
  const hauteurDessin = p => p.evaluate(() => { const s = document.querySelector("#aide > svg"); return s ? Math.round(s.getBoundingClientRect().height) : 0; });
  for (const [largeur, hauteur] of [[390, 844], [1366, 657]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} carte, élève réglé à la 5e : six lignes, toutes ses étoiles ; la lettre et les équations, six étoiles`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
      await s.p.evaluate(() => document.querySelectorAll("#carte-etages .ck-onglet")[6].click());
      await pause(s.p, 300);
      const lignes = await s.p.evaluate(() => [...document.querySelectorAll(".ck-ligne")].map(l => [l.querySelector("h3").textContent.trim(), [...l.querySelectorAll(".ck-case")].map(c => c.dataset.cle)]));
      const l = lignes.find(([h]) => espaces(h).includes("La lettre"));
      assert.ok(l, JSON.stringify(lignes));
      assert.deepEqual(l[1], ATTENDU.ligne(CORE, 7, "La lettre"));
      assert.equal(lignes.length, ATTENDU.lignes(CORE, 7).length);
      const porteur = await s.p.evaluate(() => document.querySelector("#carte-porteur .txt span").textContent);
      assert.equal(espaces(porteur), ATTENDU.compte(CORE, 7));
      await s.p.evaluate(() => { const x = [...document.querySelectorAll(".ck-ligne")].find(y => y.textContent.includes("La lettre")); if (x) x.scrollIntoView({block: "center"}); });
      await pause(s.p, 200);
      await photo(s.p, `${f}-carte-5e-bas`);
      await tient(s.p, largeur, hauteur, "la carte");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    for (const [id, n, nom, textes] of ETOILES) {
      const cle = `${id}-${n}`;
      await cas(`${f} ${nom} « Je tente » : juste, puis faux ; jamais « − », la virgule dans « Réduire » seulement ; le bord bleu suit la case`, async () => {
        for (const mode of ["juste", "faux"]) {
          // (Une écriture à deux cases pour « juste », au cas où.)
          let s = null;
          let c = null;
          for (let essai = 0; essai < 8; essai += 1) {
            s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
            assert.ok(await appel(s.p, "tenter", id, n));
            await pause(s.p, 600);
            c = await appel(s.p, "calcul");
            if (mode === "faux" || (String(c.texte).match(/□/g) || []).length === 2) break;
            await s.ctx.close();
          }
          assert.equal(await signeVisible(s.p), false, "pas de touche « − »");
          // (Lot 5e-D : « Réduire » a un calcul décimal rare — la virgule pour
          // toute l'étoile ; ni « Développer » ni « Factoriser ».)
          assert.equal(await virguleVisible(s.p), cle === "L2-1", cle === "L2-1" ? "la virgule" : "pas de virgule");
          const deux = (String(c.texte).match(/□/g) || []).length === 2;
          if (deux) {
            const v = await casesVues(s.p);
            assert.equal(v.length, 2, `${c.texte} : deux cases`);
            assert.ok(v[0].active && !v[1].active, "la 1re case est celle où l'on tape");
            assert.equal(v[0].bord, BLEU, "son bord est bleu");
            assert.notEqual(v[1].bord, BLEU, "l'autre non");
          }
          if (mode === "juste") await photo(s.p, `${f}-${cle}-tente`);
          const r = mode === "juste" ? c.reponse : fausseL2(c);
          const liste = Array.isArray(r) ? r : [r];
          await taper(s.p, String(liste[0]));
          await valider(s.p);
          if (deux) {
            const v = await casesVues(s.p);
            assert.ok(!v[0].active && v[1].active, "après Valider, la 2e case");
            assert.equal(v[1].bord, BLEU, "le bord bleu passe à la 2e case");
            await photo(s.p, `${f}-${cle}-tente-2e-case`);
            await taper(s.p, String(liste[1]));
            await valider(s.p);
          }
          const voulu = mode === "juste" ? "is-correct" : "is-wrong";
          const lireClasse = () => s.p.evaluate(() => [...document.querySelectorAll("#expression .inline-answer")].map(e => e.className).join(" "));
          let classe = "";
          for (let k = 0; k < 20 && !classe.includes(voulu); k += 1) { await pause(s.p, 100); classe = await lireClasse(); }
          await photo(s.p, `${f}-${cle}-tente-${mode}`);
          await tient(s.p, largeur, hauteur, `${cle} ${mode}`);
          assert.ok(classe.includes(voulu), `${c.texte} → ${JSON.stringify(r)} : ${classe}`);
          assert.deepEqual(s.erreurs, []);
          await s.ctx.close();
        }
      });
      await cas(`${f} ${nom} « On te montre » : les tuiles, les lignes tapées, le dessin garde sa taille`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
        assert.ok(await appel(s.p, "montrer", id, n));
        await pause(s.p, 900);
        await photo(s.p, `${f}-${cle}-montrer-1`);
        await tient(s.p, largeur, hauteur, "On te montre");
        const h0 = await hauteurDessin(s.p);
        assert.ok(h0 > 40, `le dessin (${h0})`);
        const montre = CORE.niveauDe(cle).niveau.apprends.represente;
        for (let k = 0; k < montre.etapes.length; k += 1) {
          await taper(s.p, String(montre.etapes[k].reponse));
          await valider(s.p);
          await pause(s.p, 400);
          await photo(s.p, `${f}-${cle}-montrer-${k + 2}`);
          await tient(s.p, largeur, hauteur, `On te montre, ligne ${k + 2}`);
          const h = await hauteurDessin(s.p);
          if (h) assert.ok(Math.abs(h - h0) <= 1, `la même taille (${h0} → ${h})`);
        }
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
      for (const debut of textes) {
        await cas(`${f} ${nom} avec le dessin (${debut}) : une erreur connue, la bulle, la correction`, async () => {
          const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
          const niveau = CORE.niveauDe(cle).niveau;
          // (Le début du calcul, ou le calcul entier quand deux sortes ont le
          // même début — « 14𝑥 + 8 = 2(□𝑥 + □) », « 14𝑥 + 8 = □(7𝑥 + 4) ».)
          const voulu = x => (debut.includes("=") ? x.texte === debut : x.texte.startsWith(debut + " ="));
          let c = niveau.imposes.find(voulu);
          for (let g = 1; g <= 80 && !c; g += 1) c = niveau.composer(CORE.mulberry32(g), 400, []).find(voulu);
          assert.ok(c, debut);
          assert.ok(await appel(s.p, "poser", id, n, c.texte, "image"), c.texte);
          await pause(s.p, 600);
          await photo(s.p, `${f}-${cle}-aide-${debut.replace(/[^0-9a-z]+/gi, "_")}`);
          await tient(s.p, largeur, hauteur, "l'aide");
          const faux = fausseL2(c);
          assert.ok(CORE.diagnostiquer(c, faux, Array.isArray(faux) ? faux.join("/") : ""), `${c.texte} : ${JSON.stringify(faux)} est une erreur connue`);
          await repondreListe(s.p, c, faux);
          await pause(s.p, 300);
          await photo(s.p, `${f}-${cle}-aide-${debut.replace(/[^0-9a-z]+/gi, "_")}-faux`);
          const b = await bulle(s.p);
          assert.ok(b.length > 5, `${c.texte} : la bulle (« ${b} »)`);
          await tient(s.p, largeur, hauteur, "l'erreur");
          assert.deepEqual(s.erreurs, []);
          await s.ctx.close();
        });
      }
      await cas(`${f} ${nom} J'apprends : l'exemple, puis J'écris en entier, le dessin garde sa taille`, async () => {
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
        const h0 = await hauteurDessin(e.p);
        const lecon = CORE.niveauDe(cle).niveau.apprends.ecris;
        for (let k = 0; k < lecon.etapes.length; k += 1) {
          const etape = lecon.etapes[k];
          await repondreListe(e.p, etape, etape.attendus || etape.reponse);
          await pause(e.p, 400);
          await photo(e.p, `${f}-${cle}-ecris-${k + 2}`);
          await tient(e.p, largeur, hauteur, `J'écris, ligne ${k + 2}`);
          const h = await hauteurDessin(e.p);
          if (h) assert.ok(Math.abs(h - h0) <= 1, `la même taille (${h0} → ${h})`);
        }
        const fin = await e.p.evaluate(() => document.getElementById("answer-feedback").className);
        assert.match(fin, /is-correct/, "J'écris est fini, juste");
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
