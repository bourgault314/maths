// Recette des écrans du lot « les noms des colonnes au téléphone »
// (23/12/2026, planches N1, N4 et N5 choisies par Gwenaël). La vraie page.
//
//   node tests/defi-calcul-lot-noms-des-colonnes-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-noms-des-colonnes-ecrans.cjs
//   SORTIE=captures/ … : les captures. SEULEMENT=leçon : un seul cas.
//
// Ce qui est vérifié : au téléphone debout, la leçon et les schémas portent
// des lettres d'au moins 11 px, sans légende ; téléphone couché, les schémas
// aussi, la leçon garde ses mots ; tablette et ordinateur gardent les mots
// partout ; Valider et le pavé restent dans l'écran.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const SEULEMENT = process.env.SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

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
async function ouvrir(nav, base, largeur, hauteur, {sansCode = null, tactile = false} = {}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: tactile, isMobile: tactile, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  if (process.env.LENT && process.env.NAVIGATEUR !== "webkit") { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", {rate: +process.env.LENT}); }
  await p.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
  await p.addInitScript(sansCode => { try { if (sansCode) { if (!localStorage.getItem("mathsgo-defi-calcul-parcours")) localStorage.setItem("mathsgo-defi-calcul-parcours", sansCode); } else { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } } catch (e) {} window.open = () => null; }, sansCode);
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  // La page doit avoir fini de s'ouvrir (« Commencer » écrit) avant qu'on
  // pose un calcul : sur une machine lente, sinon, l'ouverture arrive après
  // et remplace le calcul posé par un autre.
  const prete = () => p.evaluate(() => /minutes|Continuer|Encore/.test((document.getElementById("carte-continuer") || {}).textContent || ""));
  for (let i = 0; i < 600 && !(await prete()); i += 1) await pause(p, 100);
  assert.ok(await prete(), "la page s'est ouverte");
  // L'horloge de la page s'arrête : seules les pauses de la recette la font
  // avancer. (Sinon, sur une machine lente, le temps réel passe pendant les
  // clics : après « Bravo », le calcul suivant arrive avant qu'on lise la bulle.)
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1000));
  await pause(p, 100);
  return {ctx, p, erreurs};
}
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); numero += 1; await p.screenshot({path: path.join(SORTIE, `${String(numero).padStart(2, "0")}-${nom}.png`)}); }
async function tient(p, quoi) {
  const large = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.equal(large, true, `${quoi} : pas de défilement de côté`);
}
const poser = (p, cle, texte, outil = "aucun") => p.evaluate(([m, n, t, o]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, o), [...cle.split("-").map((x, i) => i ? +x : x), texte, outil]);
let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
// Ce que montrent les colonnes : les textes de l'en-tête et leur taille à l'écran.
const enTete = p => p.evaluate(() => {
  const vus = [];
  const visible = e => e.getClientRects().length > 0;
  const outil = document.querySelector("#play .place-value-grid");
  if (outil && visible(outil)) {
    outil.querySelectorAll(".dc-tn-classes > div, .place-value-head").forEach(e => {
      if (!visible(e)) return;
      const mot = e.querySelector(".dc-tn-mot");
      const lettre = getComputedStyle(e, "::before").content;
      const t = mot && visible(mot) ? mot.textContent : lettre && lettre !== "none" ? lettre.replace(/"/g, "") : e.textContent;
      vus.push({t, px: parseFloat(getComputedStyle(e).fontSize)});
    });
  }
  document.querySelectorAll("#aide svg.dc-tableau text, #aide svg.dc-numeration text, #aide svg.dc-rang text").forEach(e => {
    const t = e.textContent.trim();
    if (!/^[A-Za-zé. ]+$/.test(t) || !visible(e)) return;
    const m = e.getScreenCTM();
    vus.push({t, px: parseFloat(getComputedStyle(e).fontSize) * Math.hypot(m.a, m.b)});
  });
  return vus;
});
const basDuPave = p => p.evaluate(() => {
  const bas = s => { const e = document.querySelector(s); return e && e.getClientRects().length ? e.getBoundingClientRect().bottom : 0; };
  return {valider: bas("#validate"), pave: bas("#play .keypad"), ecran: innerHeight};
});
const noms = vus => vus.map(v => v.t).join(" ");

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const ECRANS = [
    ["téléphone debout (390 × 664)", 390, 664, true, true, true],
    ["téléphone debout (360 × 740)", 360, 740, true, true, true],
    ["téléphone couché (740 × 360)", 740, 360, true, true, false],
    ["tablette debout (768 × 1024)", 768, 1024, true, false, false],
    ["ordinateur (1366 × 768)", 1366, 768, false, false, false]
  ];
  // [étoile, calcul, lettres, un mot de l'ordinateur, sorte]
  const SCHEMAS = [
    ["D3-2", "493,46 ÷ 10 = □", "C D U d c m", "Centaines"],
    ["D4-2", "405,472 − 100 = □", "C D U d c m", "Centaines"],
    ["A3-4", "22 504 + 40 = □", "mille unités D U C D U", "centaines"]
  ];
  for (const [appareil, largeur, hauteur, tactile, schemaLettres, leconLettres] of ECRANS) {
    console.log(appareil);
    await cas(`${appareil} : schémas ${schemaLettres ? "en lettres" : "en mots"}`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {tactile});
      for (const [cle, texte, lettres, mot] of SCHEMAS) {
        assert.equal(await poser(p, cle, texte, "image"), true, `${cle} ${texte} se pose`);
        await pause(p, 600);
        const vus = await enTete(p);
        await photo(p, `${largeur}-${cle}`);
        if (schemaLettres) {
          assert.equal(noms(vus), lettres, `${cle} : les colonnes`);
          for (const v of vus) if (v.t.length === 1) assert.ok(v.px >= 10.95, `${cle} : « ${v.t} » à ${v.px.toFixed(1)} px`);
        } else assert.ok(vus.some(v => v.t === mot), `${cle} : les mots (${noms(vus)})`);
        const b = await basDuPave(p);
        assert.ok(b.valider > 0 && b.valider <= b.ecran && b.pave <= b.ecran, `${cle} : Valider et le pavé dans l'écran ${JSON.stringify(b)}`);
        await tient(p, cle);
      }
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${appareil} : leçon ${leconLettres ? "en lettres" : "en mots"}`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {tactile});
      for (const [cle, lettres, mots] of [["D2-1", "M C D U d c m", "Milliers Centaines"], ["M2-2", "mille unités C D U C D U", "Centaines"]]) {
        await p.evaluate(([m, n]) => window.__MATHSGO_DEFI_CALCUL_TEST__.montrer(m, n), [cle.split("-")[0], +cle.split("-")[1]]);
        await pause(p, 600);
        const vus = await enTete(p);
        await photo(p, `${largeur}-lecon-${cle}`);
        if (leconLettres) {
          assert.equal(noms(vus), lettres, `${cle} : les colonnes`);
          for (const v of vus) assert.ok(v.px >= 11, `${cle} : « ${v.t} » à ${v.px} px`);
        } else assert.ok(noms(vus).startsWith(mots) && !/ (?:C|D|U) /.test(noms(vus)), `${cle} : les mots (${noms(vus)})`);
        // (Le lecteur d'écran entend toujours le mot.)
        assert.match(await p.getAttribute("#play .place-value-head", "aria-label"), /^Colonne des (?:milliers|centaines de mille)$/);
        await tient(p, cle);
      }
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
