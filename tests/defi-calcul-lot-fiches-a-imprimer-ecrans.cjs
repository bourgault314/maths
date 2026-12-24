// Défi calcul, lot « fiches à imprimer » (23/12/2026) : la VRAIE page.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-fiches-a-imprimer-ecrans.cjs
// Safari : NAVIGATEUR=webkit. Captures et PDF (Chrome) : SORTIE=<dossier>.
//
// Ce que la recette regarde :
//   parcours   cocher, « Imprimer », chaque réglage, le corrigé, « ← Ma série » ;
//              rechargée, la même série redonne les mêmes calculs (le corrigé
//              imprimé plus tard est le bon) ;
//   étoiles    chacune des étoiles, 20 calculs avec le cours et 30 sans, en
//              feuille entière et en demi-feuille : rien ne déborde, aucun
//              calcul perdu, un cours jamais trop petit ;
//   corrigé    chaque égalité entre nombres de la correction est juste,
//              recalculée ici sans le moteur.
"use strict";
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");
const playwright = require("playwright");

const RACINE = path.join(__dirname, "..");
const NAV = process.env.NAVIGATEUR || "chromium";
const SORTIE = process.env.SORTIE;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const SERIE = {etage: 4, choisies: ["M7-3", "D6-2", "F5-1"], calculs: 20};

async function ouvrir(nav, site, viewport) {
  const ctx = await nav.newContext({viewport, locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.route("**/*", r => (r.request().url().startsWith(site) ? r.continue() : r.abort()).catch(() => {}));
  await p.addInitScript(() => { window.impressions = 0; window.print = () => { window.impressions += 1; }; });
  const charger = async () => {
    await p.goto(`${site}/outils/calcul_mental/defi_calcul_modules.html?test`);
    await p.waitForFunction(() => window.__MATHSGO_DEFI_CALCUL_TEST__);
    await p.evaluate(() => document.fonts.ready);
  };
  await charger();
  return {p, ctx, erreurs, charger};
}

async function parcours(nav, site, viewport) {
  const {p, ctx, erreurs, charger} = await ouvrir(nav, site, viewport);
  await p.evaluate(s => localStorage.setItem("mathsgo-defi-calcul-projeter", JSON.stringify(s)), SERIE);
  const aller = async () => { await p.click("#onglet-series"); await p.click("#series-projeter"); await p.click("#pj-imprimer"); };
  const calculs = () => p.evaluate(() => [...document.querySelectorAll("#fiche-a-imprimer .fi-t")].map(t => t.textContent).join("|"));
  const nombre = sel => p.evaluate(s => document.querySelectorAll(s).length, sel);
  await aller();
  assert.equal(await nombre("#fiche-a-imprimer .fi-page"), 2, "une feuille recto verso");
  assert.equal(await nombre("#pi-corrige"), 0);
  await p.click("#pi-correction button:nth-child(2)");
  assert.equal(await nombre("#pi-corrige"), 1, "la correction à part a son bouton");
  await p.click("#pi-usage button:nth-child(2)");
  assert.equal(await nombre("#pi-cours, #pi-correction"), 0, "évaluer : ni cours ni correction pour l'élève");
  await p.click("#pi-taille button:nth-child(2)");
  await p.click("#pi-versions button:nth-child(3)");
  assert.equal(await nombre("#fiche-a-imprimer .fi-deux .fi-face"), 4, "quatre sujets sur deux feuilles");
  if (SORTIE) await p.screenshot({path: path.join(SORTIE, `imprimer-${viewport.width}.png`), fullPage: true});
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), viewport.width, "rien ne sort sur le côté");
  const avant = await calculs();
  const tous = avant.split("|");
  assert.equal(new Set(tous).size, tous.length, "aucun calcul en double, ni d'une version à l'autre");
  await p.click("#pi-corrige");
  assert.deepEqual(await p.evaluate(() => [window.impressions, [...document.querySelectorAll("#fiche-a-imprimer .fi-page")].map(f => f.hidden)]), [1, [true, true, false]], "le corrigé seul");
  await p.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  assert.equal(await p.evaluate(() => document.documentElement.classList.contains("imprime-fiche")), false);
  await charger();
  await aller();
  assert.equal(await calculs(), avant, "rechargée : les mêmes calculs");
  await p.click("#pi-autres");
  assert.notEqual(await calculs(), avant, "« D'autres calculs »");
  await p.click("#pi-retour");
  assert.equal(await nombre("#pj-imprimer"), 1);
  assert.equal(await nombre("#fiche-a-imprimer > *"), 0, "la fiche est rangée");
  assert.deepEqual(erreurs, []);
  await ctx.close();
}

async function etoiles(nav, site, part, parts) {
  const {p, ctx, erreurs} = await ouvrir(nav, site, {width: 1366, height: 657});
  const bilan = await p.evaluate(([part, parts]) => {
    const T = window.__MATHSGO_DEFI_CALCUL_TEST__;
    const liste = window.MATHSGO_DEFI_CALCUL_EVALUATION.etoilesDeLaCarte(window.MATHSGO_DEFI_CALCUL_CORE.carte());
    const b = {fiches: 0, refusA4: [], defauts: [], egalites: 0};
    const enLigne = n => {
      if (n.nodeType === 3) return n.data;
      if (n.classList.contains("dc-frac")) return `((${enLigne(n.children[0])})/(${enLigne(n.children[1])}))`;
      const dedans = [...n.childNodes].map(enLigne).join("");
      return n.tagName === "SUP" ? `**(${dedans})` : dedans;
    };
    for (let i = part; i < liste.length; i += parts) for (const taille of ["a4", "demi"]) for (const [calculs, cours] of [[20, "avec"], [30, "sans"]]) {
      const cle = liste[i].cle;
      const dit = quoi => b.defauts.push(`${cle} ${taille} ${calculs} : ${quoi}`);
      const f = T.fiche([cle], calculs, {taille, cours, graine: i + 1});
      if (!f.tient) { if (taille === "a4") b.refusA4.push(`${cle}/${calculs}`); continue; }
      b.fiches += 1;
      if (f.deborde) dit("déborde");
      if (f.rangees[0].reduce((s, l) => s + l.calculs.length, 0) !== calculs) dit("calculs perdus");
      document.querySelectorAll(".fi-t").forEach(t => {
        const [a, c] = [t.getBoundingClientRect(), t.parentElement.getBoundingClientRect()];
        if (a.right > c.right + 1 || a.height > c.height + .5) dit(`« ${t.textContent} » sort de sa place`);
      });
      const places = sel => [...document.querySelectorAll(sel)].map(l => l.childElementCount).join();
      if (places(".fi-ligne") !== places(".fi-corr-rang")) dit("la correction n'a pas la disposition de la fiche");
      document.querySelectorAll(".fi-carte-boite").forEach(c => { if (Number(c.dataset.echelle) < .55 && f.cours !== "feuille") dit("cours trop petit"); });
      document.querySelectorAll(".fi-corr-q").forEach(d => {
        if (d.scrollWidth > d.clientWidth + 2) dit(`correction trop large : ${d.textContent}`);
        const t = enLigne(d.querySelector("span:not(.fi-n)")).replace(/[\u00a0\u202f]/g, " ").replace(/(\d) (?=\d{3})/g, "$1").replace(/,/g, ".").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/ /g, "");
        const cotes = t.split("=");
        if (!/^[\d.+\-*/()=]+$/.test(t) || cotes.length !== 2) return;
        try {
          const [x, y] = cotes.map(c => Function(`return ${c.replace(/(\d|\))\(/g, "$1*(")}`)());
          b.egalites += 1;
          if (Math.abs(x - y) > 1e-6) dit(`correction fausse : ${t}`);
        } catch (_) { dit(`correction mal écrite : ${t}`); }
      });
    }
    return b;
  }, [part, parts]);
  assert.deepEqual(erreurs, []);
  await ctx.close();
  return bilan;
}

(async () => {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  await new Promise(pret => serveur.listen(0, "127.0.0.1", pret));
  const site = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright[NAV].launch();
  try {
    await parcours(nav, site, {width: 390, height: 844});
    await parcours(nav, site, {width: 1366, height: 657});
    const bilans = await Promise.all([0, 1, 2].map(i => etoiles(nav, site, i, 3)));
    const defauts = bilans.flatMap(b => b.defauts);
    const refus = bilans.flatMap(b => b.refusA4);
    assert.deepEqual(defauts, []);
    assert.ok(bilans.every(b => b.egalites > 1000), "les corrections sont bien recalculées");
    assert.ok(refus.length <= 3 && refus.every(x => x.endsWith("/30")), `sur la feuille entière, 20 calculs tiennent toujours (${refus.join(", ")})`);
    console.log(`${NAV} : ${bilans.reduce((s, b) => s + b.fiches, 0)} fiches, ${bilans.reduce((s, b) => s + b.egalites, 0)} égalités recalculées, refusées en A4 : ${refus.join(", ") || "aucune"}`);
  } finally {
    await nav.close();
    serveur.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
