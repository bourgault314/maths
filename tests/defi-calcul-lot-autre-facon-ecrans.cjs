// Recette des écrans du lot « ⇄ Autre façon » (planches N2b et N5,
// choix de Gwenaël du 18/12/2026 : la pastille dans le coin du dessin ;
// toutes les façons, 3 au plus). La vraie page, un élève connecté par code
// (serveur simulé).
//
//   node tests/defi-calcul-lot-autre-facon-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-autre-facon-ecrans.cjs
//   SORTIE=captures/ … : les captures. TAILLES=320,390 : seulement ces largeurs.
//
// À chaque taille :
//  - 51 + 9 (A5-1) : le tableau, « ⇄ Autre façon 1/2 » ; on la touche : la
//    droite (+ 10, puis − 1), le calcul repart de zéro ; on la joue en
//    entier : « Bravo », la pastille s'en va ;
//  - 1 − (−4) (R3-1) : les jetons (le geste) ; la droite ; on revient aux
//    jetons (la phrase-question revient) ; la droite encore, 5 : « Bravo » ;
//  - 5 × 3 (M4-4) : la bande ; les points (« ? points en tout ») ;
//  - 92 + 8 (A10-3) : le tableau d'un seul saut, pas de pastille ;
//  - jamais de défilement de côté, Valider à l'écran.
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
async function ouvrir(nav, base, largeur, hauteur, mouvement = "reduce") {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: mouvement});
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
const poser = (p, cle, texte, mode = "image") => p.evaluate(([m, n, t, o]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, o), [...cle.split("-").map((x, i) => i ? +x : x), texte, mode]);
const etapes = p => p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.etapesDessin());
const bulle = p => p.evaluate(() => document.querySelector("#answer-feedback").textContent);
// La plus petite hauteur d'un texte du dessin, en pixels à l'écran.
const plusPetitTexte = p => p.evaluate(() => Math.min(...[...document.querySelectorAll("#aide svg text")].filter(t => t.textContent.trim()).map(t => t.getBoundingClientRect().height)));

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}



const pastille = p => p.evaluate(() => { const b = document.getElementById("autre-facon"); return b && b.isConnected && b.getClientRects().length ? b.textContent : null; });
const outil = p => p.evaluate(() => { const s = document.querySelector("#aide svg"); return s ? s.getAttribute("class") || "" : ""; });
const autre = async p => { await p.click("#autre-facon"); await pause(p, 400); };
async function valideAEcran(p, hauteur, quoi) {
  await p.locator("#validate").scrollIntoViewIfNeeded();
  const bas = await p.evaluate(() => document.querySelector("#validate").getBoundingClientRect().bottom);
  assert.ok(bas <= hauteur + 1, `${quoi} : Valider à l'écran (${Math.round(bas)} / ${hauteur})`);
}
async function jouerEtapes(p) {
  const e = await etapes(p);
  assert.ok(e, "un dessin à étapes");
  for (const r of e.reponses) { await repondre(p, r); await pause(p, 300); }
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [360, 740, "petit-tel"], [390, 664, "tel"], [1366, 657, "ordi-bas"], [1440, 900, "ordi"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    await cas("51 + 9 : le tableau, puis la droite, jouée en entier", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await poser(p, "A5-1", "51 + 9 = □"), true, "posé");
      await pause(p, 300);
      assert.equal(await pastille(p), "⇄ Autre façon 1/2");
      assert.match(await outil(p), /dc-rang/);
      await tient(p, "le tableau");
      await photo(p, `${appareil}-a5-tableau`);
      // Une erreur d'abord : le calcul repart de zéro avec l'autre façon.
      await toucher(p, "9"); await valider(p);
      await autre(p);
      assert.equal(await pastille(p), "⇄ Autre façon 2/2");
      assert.doesNotMatch(await outil(p), /dc-rang/);
      assert.equal(await bulle(p), "", "la bulle de l'erreur s'en va");
      assert.equal((await etapes(p)).etape, 0, "la droite commence au 1er saut");
      await tient(p, "la droite");
      await valideAEcran(p, hauteur, "la droite");
      await photo(p, `${appareil}-a5-droite`);
      await jouerEtapes(p);
      assert.match(await bulle(p), /Bravo|Juste|juste/);
      assert.equal(await pastille(p), null, "le calcul fait, plus de pastille");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("1 − (−4) : les jetons, la droite, les jetons, la droite : « Bravo »", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await poser(p, "R3-1", "1 − (−4) = □"), true, "posé");
      await pause(p, 300);
      const phrase = () => p.evaluate(() => (document.querySelector("#aide > p.consigne") || {}).textContent || "");
      assert.match(await phrase(), /paires/);
      assert.equal(await pastille(p), "⇄ Autre façon 1/2");
      await tient(p, "les jetons");
      await photo(p, `${appareil}-r3-jetons`);
      await autre(p);
      assert.equal(await phrase(), "", "la droite n'a pas de phrase");
      assert.equal(await etapes(p), null, "la droite d'un saut : pas d'étapes");
      await autre(p);
      assert.equal(await pastille(p), "⇄ Autre façon 1/2");
      assert.match(await phrase(), /paires/, "les jetons reviennent, avec leur phrase");
      await autre(p);
      await tient(p, "la droite");
      await valideAEcran(p, hauteur, "la droite");
      await photo(p, `${appareil}-r3-droite`);
      await repondre(p, "5");
      assert.match(await bulle(p), /Bravo|Juste|juste/);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("5 × 3 : la bande, puis les points", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await poser(p, "M4-4", "5 × 3 = □"), true, "posé");
      await pause(p, 300);
      assert.equal(await pastille(p), "⇄ Autre façon 1/2");
      await autre(p);
      assert.match(await outil(p), /dc-points/);
      const textes = await p.evaluate(() => [...document.querySelectorAll("#aide svg text")].map(t => t.textContent));
      assert.ok(textes.includes("? points en tout"), textes.join(" | "));
      assert.ok(!textes.some(t => /15/.test(t)), "la réponse n'est pas écrite");
      await tient(p, "les points");
      await valideAEcran(p, hauteur, "les points");
      await photo(p, `${appareil}-m4-points`);
      await repondre(p, "15");
      assert.match(await bulle(p), /Bravo|Juste|juste/);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("92 + 8 : le tableau d'un seul saut, pas de pastille", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await poser(p, "A10-3", "92 + 8 = □"), true, "posé");
      await pause(p, 300);
      assert.equal(await pastille(p), null);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
