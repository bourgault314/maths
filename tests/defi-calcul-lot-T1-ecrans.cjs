// Recette des écrans du lot T1 de Défi calcul (19/12/2026, deux choix de
// Gwenaël sur la planche « CP : les deux choix ») :
//
//   node tests/defi-calcul-lot-T1-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-T1-ecrans.cjs
//   SORTIE=captures/ … : les captures.
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   par cœur   J'apprends d'une étoile par cœur (A1-8, CP) : un « Essaie
//              seul » faux ne montre pas la bonne réponse ; « Avec le
//              schéma » tout de suite, sur le même calcul, avec « Pas encore.
//              Cherche avec le schéma. » ; juste au dessin, le « Pareil » ne
//              revient pas aussitôt (un autre cas d'abord) ;
//   montre-moi « Montre-moi » : le dessin sur le même calcul, sans annonce ;
//   autre      une étoile qui n'est pas par cœur (M2-2) : la correction,
//              comme avant ;
//   droite     la droite à sauts à étapes (8 + 5) : un seul « ? », celui de
//              la question en cours ; l'arrivée suivante est un trait vide ;
//              un trou à trois sauts (3 159 + □ = 4 000) : un seul « + ? ».
// Rien ne sort sur le côté ; à l'ordinateur, le cadre tient entier.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const JOUR = "2026-12-19";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const FORMATS = [["telephone", 390, 844], ["ordinateur", 1366, 657]];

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
const espaces = t => String(t || "").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim();
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom,
    valider: document.querySelector("#validate").getBoundingClientRect().bottom, aide: (document.querySelector("#aide:not([hidden])") || {getBoundingClientRect: () => ({top: 0})}).getBoundingClientRect().top}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  // (Relecture Codex : la hauteur aussi — « Valider » et le dessin se voient sans défiler.)
  assert.ok(m.valider <= hauteur + .5, `${quoi} : « Valider » se voit (${Math.round(m.valider)} / ${hauteur})`);
  assert.ok(m.aide >= 0, `${quoi} : le dessin n'est pas coupé en haut`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
let echecs = 0;
async function cas(nom, f) {
  if (process.env.SEUL && !nom.includes(process.env.SEUL)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(() => { try { if (!sessionStorage.getItem("__recette")) { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("__recette", "1"); } sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "CP A", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
const reponse = p => p.evaluate(() => { const T = window.__MATHSGO_DEFI_CALCUL_TEST__; const C = window.MATHSGO_DEFI_CALCUL_CORE; const c = T.calcul(); return c ? C.ecrireReponse(c, c.reponse) : null; });
async function taper(p, valeur) {
  await p.keyboard.type(String(valeur).replace(/[\s\u00a0\u202f]/g, ""));
  await pause(p, 100);
  await p.keyboard.press("Enter");
  await pause(p, 400);
}
const repondre = async (p, juste) => taper(p, juste ? await reponse(p) : "99");
async function passerExemple(p) {
  const vu = espaces(await p.evaluate(() => document.querySelector("#question-count").textContent)) === "Un exemple";
  if (vu) { await pause(p, 600); await p.click("#validate"); await pause(p, 1200); }
  return vu;
}
const etat = p => p.evaluate(() => {
  const svg = document.querySelector("#aide:not([hidden]) svg");
  const points = svg ? [...svg.querySelectorAll("text")].map(t => t.textContent.trim()) : [];
  return {compte: document.querySelector("#question-count").textContent, fil: document.querySelector("#seance-fil").textContent,
    skip: document.querySelector("#skip").textContent, aide: !document.querySelector("#aide").hidden, expr: document.querySelector("#expression").textContent,
    annonce: document.querySelector("#annonce").hidden ? "" : document.querySelector("#annonce").textContent,
    retour: document.querySelector("#answer-feedback").textContent, bouton: document.querySelector("#validate").textContent,
    questions: points.filter(t => t === "?").length, svg: svg ? svg.outerHTML : ""};
}).then(e => Object.assign(e, {compte: espaces(e.compte), fil: espaces(e.fil), expr: espaces(e.expr), annonce: espaces(e.annonce), retour: espaces(e.retour)}));

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  for (const [format, largeur, hauteur] of FORMATS) {
    console.log(`${format} (${largeur} × ${hauteur})`);
    await cas(`${format} · par cœur : pas de réponse avant le dessin`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(p, "reprendre", "A1", 8, 1));
      await pause(p, 400);
      await passerExemple(p);
      let e = await etat(p);
      assert.match(e.compte, /^Cas 1 sur \d+$/);
      assert.equal(e.fil, "Essaie seul");
      await photo(p, `${format}-1-essai`);
      const calcul = e.expr;
      await repondre(p, false);
      e = await etat(p);
      assert.equal(e.fil, "Avec le schéma", "un faux : le dessin tout de suite");
      assert.ok(e.expr.replace(/\s/g, "").endsWith(calcul.replace(/\s/g, "")), `le même calcul (${e.expr} / ${calcul})`);
      assert.equal(e.aide, true);
      assert.match(e.annonce, /^Pas encore\. Cherche avec le schéma\./);
      assert.doesNotMatch(e.retour, /Bonne réponse/);
      assert.equal(e.bouton, "Valider");
      assert.ok(e.questions <= 1, `un seul « ? » sur le dessin (${e.questions})`);
      await photo(p, `${format}-2-dessin-sans-reponse`);
      await tient(p, largeur, hauteur, "dessin");
      // Le dessin juste (étape par étape s'il en a).
      for (let n = 0; n < 4 && (await etat(p)).fil === "Avec le schéma" && (await etat(p)).bouton === "Valider"; n += 1) {
        const avant = (await etat(p)).compte;
        await repondre(p, true);
        await pause(p, 3000);
        if ((await etat(p)).compte !== avant) break;
      }
      e = await etat(p);
      assert.notEqual(e.fil, "Avec le schéma");
      assert.ok(!(e.fil === "Pareil, sans aide" && e.expr.replace(/\s/g, "") === calcul.replace(/\s/g, "")), "le « Pareil » du même calcul ne revient pas aussitôt");
      assert.equal(e.annonce.includes("Pas encore"), false);
      await photo(p, `${format}-3-cas-suivant`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · par cœur : « Montre-moi » ne change pas`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(p, "reprendre", "A1", 8, 1));
      await pause(p, 400);
      await passerExemple(p);
      const avant = (await etat(p)).expr;
      await p.click("#skip");
      await pause(p, 400);
      const e = await etat(p);
      assert.equal(e.fil, "Avec le schéma");
      assert.ok(e.expr.replace(/\s/g, "").endsWith(avant.replace(/\s/g, "")), `le même calcul (${e.expr} / ${avant})`);
      assert.equal(e.annonce.includes("Pas encore"), false);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · une étoile qui n'est pas par cœur : la correction, comme avant`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(p, "reprendre", "M2", 2, 1));
      await pause(p, 400);
      await passerExemple(p);
      assert.equal((await etat(p)).fil, "Essaie seul");
      await taper(p, "9999");
      const e = await etat(p);
      assert.equal(e.bouton, "Suivant");
      assert.match(e.retour, /Bonne réponse/);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · droite à sauts : un seul « ? » à la fois`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(p, "poser", "A1", 8, "8 + 5 = □", "image"));
      await pause(p, 900);
      let e = await etat(p);
      assert.equal(e.questions, 1, "la 1re question : un seul « ? »");
      assert.doesNotMatch(e.svg, />13</, "l'arrivée 13 n'est pas écrite");
      await photo(p, `${format}-4-droite-1`);
      await tient(p, largeur, hauteur, "droite 1");
      await taper(p, "10");
      await pause(p, 2500);
      e = await etat(p);
      assert.equal(e.questions, 1, "la 2e question : un seul « ? »");
      assert.match(e.svg, />10</, `10 trouvé s'écrit (${e.svg.replace(/<[^>]*>/g, " ")})`);
      await photo(p, `${format}-5-droite-2`);
      await taper(p, "13");
      await pause(p, 2500);
      e = await etat(p);
      assert.equal(e.questions, 0);
      await photo(p, `${format}-6-droite-fin`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · droite à trois sauts (3 159 + □ = 4 000) : un seul « + ? »`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(p, "poser", "A2", 5, "3 159 + □ = 4 000", "image"));
      await pause(p, 900);
      const compte = () => p.evaluate(() => [...document.querySelectorAll("#aide svg text")].filter(t => /^[−+]?\s?\?$/.test(t.textContent.trim())).length);
      assert.equal(await compte(), 1, "1re question");
      await taper(p, "1");
      await pause(p, 2500);
      assert.equal(await compte(), 1, "2e question");
      await photo(p, `${format}-7-trois-sauts`);
      await tient(p, largeur, hauteur, "trois sauts");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} écran(s) à revoir` : "tout est bon");
  process.exitCode = echecs ? 1 : 0;
})();
