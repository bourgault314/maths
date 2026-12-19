// Recette des écrans du lot « aides validées » de Défi calcul (15/12/2026,
// planches A-1, A-2 et A-3). La vraie page, un élève connecté par code
// (serveur simulé).
//
//   node tests/defi-calcul-aides-validees-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-aides-validees-ecrans.cjs
//   Tailles : 320 × 568, 360 × 740, 390 × 664 (téléphones), 1440 × 900 (ordinateur).
//   SORTIE=captures/ … : les captures. TAILLES=360,390 : seulement ces largeurs.
//   LENT=8 (Chromium) : le processeur ralenti 8 fois, comme une machine lente.
//
// À chaque taille :
//   A-1 Décimal × un chiffre (D11-1), Dizaines × décimal (D11-2), Décimal ×
//       décimal (D12-1) : « Avec le dessin », on tape dans le dessin, deux
//       étapes, « Valider » reste à l'écran ;
//   A-2 Un nombre × 10ⁿ (X4-2) : les « ? » du tableau se remplissent avec les
//       chiffres tapés, de gauche à droite ;
//   A-3 Additionner des fractions (F10-1) : sous le mur, « 1/2 = 3/6 » et son
//       « × 3 » ; avec les bandes, le calcul réécrit « 2/3 + 1/2 = 4/6 + 1/2 »,
//       puis « 4/6 + 3/6 = □/6 » et la ligne « 2/3 = 4/6 (× 2) 1/2 = 3/6 (× 3) ».
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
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
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  if (process.env.LENT && process.env.NAVIGATEUR !== "webkit") { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", {rate: +process.env.LENT}); }
  await p.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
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
const pauseCourte = p => pause(p, 250);
const toucher = async (p, t) => {
  for (const c of String(t)) await p.click(`#play [data-key="${c === "-" ? "−" : c}"], #touches [data-key="${c === "-" ? "−" : c}"]`);
  await pause(p, 60);
};
const valider = async p => { await p.click("#validate"); await pauseCourte(p); };
// Une réponse écrite (« 8/3 », « 7√6 », « 5,5 ») : chaque morceau, puis Valider.
async function repondre(p, ecrite) { for (const morceau of String(ecrite).split(/[\/√]/)) { await toucher(p, morceau); await valider(p); } }
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); numero += 1; await p.screenshot({path: path.join(SORTIE, `${String(numero).padStart(2, "0")}-${nom}.png`)}); }
async function tient(p, quoi) {
  const large = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.equal(large, true, `${quoi} : pas de défilement de côté`);
}
const poser = (p, cle, texte) => p.evaluate(([m, n, t]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, "image"), [...cle.split("-").map((x, i) => i ? +x : x), texte]);
const etapes = p => p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.etapesDessin());
const bulle = p => p.evaluate(() => document.querySelector("#answer-feedback").textContent);
// La plus petite hauteur d'un texte du dessin, en pixels à l'écran.
const plusPetitTexte = p => p.evaluate(() => Math.min(...[...document.querySelectorAll("#aide svg text")].filter(t => t.textContent.trim()).map(t => t.getBoundingClientRect().height)));

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
const poserAvec = (p, cle, texte, outil) => p.evaluate(([m, n, t, o]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, o), [...cle.split("-").map((x, i) => i ? +x : x), texte, outil]);
// « Valider » entier à l'écran (le dessin ne le pousse pas dehors).
const validerVisible = p => p.evaluate(() => { const r = document.getElementById("validate").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; });
const aideTexte = p => p.evaluate(() => (document.querySelector("#aide svg") || {}).textContent || "");

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [360, 740, "petit-tel"], [390, 664, "tel"], [1440, 900, "ordi"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    for (const [cle, texte, rep1, rep2, phrase] of [
      ["D11-1", "0,3 × 7 = □", "21", "2,1", "0,3, c’est 3 dixièmes."],
      ["D11-2", "200 × 0,3 = □", "600", "60", "je sors le × 0,1"],
      ["D12-1", "0,3 × 0,4 = □", "12", "0,12", "Les entiers ensemble"]
    ]) {
      await cas(`A-1 ${cle} : on tape dans le dessin, deux étapes`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        assert.equal(await poser(p, cle, texte), true, `${texte} posé`);
        await pause(p, 300);
        assert.ok(espaces(await aideTexte(p)).includes(phrase), "la phrase du haut");
        assert.equal(await p.evaluate(() => document.querySelectorAll("#aide .dc-case-tape").length), 1, "une case dans le dessin");
        await toucher(p, rep1);
        assert.equal(await p.evaluate(() => document.querySelector("#aide .dc-case-tape-texte").textContent), rep1, "ce qui est tapé s'écrit dans le dessin");
        await tient(p, cle);
        if (largeur >= 360) assert.equal(await validerVisible(p), true, "« Valider » à l'écran");
        await photo(p, `${cle}-${appareil}-etape-1`);
        await valider(p);
        assert.equal((await etapes(p)).etape, 1, "la 2e étape arrive");
        assert.ok(!espaces(await aideTexte(p)).includes(phrase), "la phrase s'efface");
        assert.ok(espaces(await aideTexte(p)).includes(rep1), "la 1re réponse reste écrite");
        await toucher(p, rep2);
        if (largeur >= 360) assert.equal(await validerVisible(p), true, "« Valider » à l'écran");
        await photo(p, `${cle}-${appareil}-etape-2`);
        await valider(p);
        await pause(p, 200);
        assert.match(await bulle(p), /Bravo|Juste|juste/);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
    await cas("A-2 X4-2 : les cases du tableau se remplissent", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await poser(p, "X4-2", "3,2 × 10⁴ = □"), true);
      await pause(p, 300);
      const bas = () => p.evaluate(() => [...document.querySelectorAll("#aide .dc-tf-a-remplir")].map(t => t.textContent).join(""));
      assert.equal(await bas(), "", "des cases vides, plus de « ? » (lot « des cases », 19/12)");
      await toucher(p, "32");
      assert.equal(await bas(), "32");
      await photo(p, `X4-2-${appareil}-pendant`);
      await toucher(p, "000");
      assert.equal(await bas(), "32000");
      await valider(p); await pause(p, 200);
      assert.match(await bulle(p), /Bravo|Juste|juste/);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("A-3 F10-1 : sous le mur, « 1/2 = 3/6 » et son « × 3 »", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await poser(p, "F10-1", "1/2 + 1/3 = □/6"), true);
      await pause(p, 300);
      const e = await etapes(p);
      await repondre(p, e.reponses[0]);
      assert.equal(await p.evaluate(() => document.querySelectorAll("#aide svg.dc-fois").length), 1, "le « × 3 » sous le mur");
      assert.ok(espaces(await aideTexte(p)).includes("même nombre"));
      await tient(p, "F10-1");
      if (largeur >= 360) assert.equal(await validerVisible(p), true, "« Valider » à l'écran");
      await photo(p, `F10-1-mur-${appareil}`);
      for (let k = 1; k < e.reponses.length; k += 1) await repondre(p, e.reponses[k]);
      await pause(p, 200);
      assert.match(await bulle(p), /Bravo|Juste|juste/);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("A-3 F10-1 : avec les bandes, le calcul réécrit", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await poserAvec(p, "F10-1", "2/3 + 1/2 = □/6", "manip"), true);
      await pause(p, 400);
      // (Le texte de la carte, mots lus compris : « 2 », « 2 tiers », « 3 ».)
      const expression = () => p.evaluate(() => document.getElementById("expression").textContent.replace(/\s+/g, ""));
      let vu = false;
      for (let k = 0; k < 12 && !(await p.evaluate(() => Boolean(document.querySelector(".dc-bandes.est-finie")))); k += 1) {
        await p.focus(".dc-bandes-scene");
        await p.keyboard.press("Enter");
        await pause(p, 700);
        if (/^22tiers3\+11demi2=44sixièmes6\+11demi2$/.test(await expression())) {
          vu = true;
          assert.equal(await p.evaluate(() => !document.querySelector(".dc-bandes-fois").hidden && Boolean(document.querySelector(".dc-bandes-fois svg"))), true, "le « × 2 »");
          await photo(p, `F10-1-bandes-${appareil}-tiers`);
        }
      }
      assert.ok(vu, "« 2/3 + 1/2 = 4/6 + 1/2 » s'est écrit");
      assert.match(await expression(), /^44sixièmes6\+33sixièmes6=sur6$/, "à la fin, « 4/6 + 3/6 = □/6 »");
      assert.equal(espaces(await p.evaluate(() => document.querySelector(".dc-bandes-ligne").textContent)).replace(/\s/g, ""), "22tiers3=44sixièmes6(×2)11demi2=33sixièmes6(×3)");
      await photo(p, `F10-1-bandes-${appareil}-fin`);
      await toucher(p, "7"); await valider(p); await pause(p, 200);
      assert.match(await bulle(p), /Bravo|Juste|juste/);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
