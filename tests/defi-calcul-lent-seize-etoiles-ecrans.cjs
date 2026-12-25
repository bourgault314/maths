// Recette des écrans de la règle « juste, mais lent » réduite à 16 étoiles
// (choix de Gwenaël du 19/12/2026, 13 h 53). La vraie page, Kévin connecté
// par code (serveur simulé), le mardi 15 décembre : deux étoiles du CP à
// revoir aujourd'hui, « Les amis de 10 » (A1-6, une des 16) et « Doubles et
// presque-doubles » (A1-7, une des 22 autres). Il répond juste à tous ses
// calculs du jour, chacun en 7 secondes.
//
//   node tests/defi-calcul-lent-seize-etoiles-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lent-seize-etoiles-ecrans.cjs
//   Tailles : 390 × 664 (téléphone), 1440 × 900 (ordinateur).
//   SORTIE=captures/ … : les captures.
//
//   le bilan     « Les amis de 10 » : « juste, mais lent : revient demain » ;
//                « Doubles et presque-doubles » : « tient » ou « a tenu »,
//                jamais « lent » — elle a monté ;
//   le moteur    ce que la page a rangé : A1-6 reste en boîte 3 et revient
//                demain, A1-7 monte en boîte 4.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const CARTE = CORE.carte();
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
  await p.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Kévin", classe: "5e B", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: PARCOURS_DE_KEVIN, revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
const taper = async (p, t) => { for (const c of String(t)) if (/[0-9]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 60); };
const valider = async p => { await p.click("#validate"); await pause(p, 250); };
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); numero += 1; await p.screenshot({path: path.join(SORTIE, `${String(numero).padStart(2, "0")}-${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}



// Le parcours de Kévin : deux étoiles tenues en boîte 3, déjà revenues,
// dues aujourd'hui (posées à la main, comme dans les tests du moteur).
const JOUR = "2026-12-15";
const LENTE = "A1-6";
const PAS_LENTE = "A1-7";
function parcoursDeKevin() {
  const p = P.creerParcours();
  const n = P.NIVEAUX.A1;
  const liste = v => Array.from({length: n}, () => v);
  p.modules.A1 = {vu: "2026-11-20", b: liste(0), e: liste(null), a: liste(0), x: liste(0), r: liste(0), q: liste(null), pe: liste(0), d: liste(null), s: liste(null), ar: liste(0), g: liste(0), c: {}};
  for (const cle of [LENTE, PAS_LENTE]) {
    const i = Number(cle.split("-")[1]) - 1;
    p.modules.A1.b[i] = 3; p.modules.A1.e[i] = JOUR; p.modules.A1.d[i] = "2026-11-20"; p.modules.A1.a[i] = 1; p.modules.A1.g[i] = 1;
  }
  return P.normaliserParcours(p, {aujourdhui: JOUR});
}
let PARCOURS_DE_KEVIN = parcoursDeKevin();
assert.deepEqual([...P.SEUILS.jour.lentes].filter(k => k === LENTE || k === PAS_LENTE), [LENTE], "A1-6 est une des 16, A1-7 non");

async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
let echecs = 0;
const texte = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ""; }, sel).then(espaces);
async function cliquerTexte(p, motif) {
  const ok = await p.evaluate(src => { const re = new RegExp(src); const b = [...document.querySelectorAll("button, a[href], [role=button]")].find(b => b.getClientRects().length && !b.disabled && re.test((b.innerText || "").replace(/[\s\u00a0\u202f]+/g, " ").trim())); if (b) b.click(); return Boolean(b); }, motif.source);
  assert.ok(ok, `bouton ${motif}`);
}
// Répondre juste au calcul à l'écran, après `attente` ms (un geste au début
// pour que le temps actif compte).
async function repondre(p, attente) {
  const r = await p.evaluate(() => { const T = window.__MATHSGO_DEFI_CALCUL_TEST__; const c = T.calcul(); return c ? window.MATHSGO_DEFI_CALCUL_CORE.ecrireReponse(c, c.reponse) : null; });
  assert.ok(r !== null, "un calcul à l'écran");
  await p.keyboard.press("Shift");
  await pause(p, attente);
  await p.keyboard.type(String(r).replace(/[\s\u00a0\u202f]/g, ""));
  await p.keyboard.press("Enter");
  await pause(p, 2500);
}
const enJeu = p => p.evaluate(() => { const e = document.getElementById("play"); return Boolean(e && e.getClientRects().length); });


(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  for (const [largeur, hauteur, appareil] of [[390, 664, "tel"], [1440, 900, "ordi"]]) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    await cas("le bilan : « juste, mais lent » pour Les amis de 10 seulement", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      await cliquerTexte(p, /^Commencer/); await pause(p, 1200);
      let joues = 0;
      for (; joues < 20 && await enJeu(p); joues += 1) await repondre(p, 7000);
      assert.ok(joues >= 2, `au moins un calcul par étoile (${joues})`);
      await photo(p, `bilan-${appareil}`);
      const lignes = await p.evaluate(() => [...document.querySelectorAll(".ck-etoile-jour")].map(l => l.innerText.replace(/[\s\u00a0\u202f]+/g, " ").trim()));
      const lente = lignes.find(l => /Les amis de 10/.test(l));
      const pasLente = lignes.find(l => /Doubles et presque-doubles/.test(l));
      assert.ok(lente, `la ligne des amis de 10 : ${JSON.stringify(lignes)}`);
      assert.ok(pasLente, `la ligne des presque-doubles : ${JSON.stringify(lignes)}`);
      assert.match(lente, /Juste, mais lent : revient demain/);
      assert.doesNotMatch(pasLente, /lent/, "une des 22 : plus de règle de lenteur");
      assert.match(pasLente, / Revient |A tenu/);
      await tient(p, largeur, hauteur, "le bilan");
      // Ce que la page a rangé (le moteur de la page, sur le parcours sauvé).
      const rang = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__ && window.__MATHSGO_DEFI_CALCUL_TEST__.parcours ? window.__MATHSGO_DEFI_CALCUL_TEST__.parcours() : null);
      assert.ok(rang && rang.modules && rang.modules.A1, "le parcours de la page");
      assert.equal(rang.modules.A1.b[5], 3, "A1-6 ne monte pas");
      assert.equal(rang.modules.A1.e[5], "2026-12-16", "A1-6 revient demain");
      assert.equal(rang.modules.A1.b[6], 4, "A1-7 monte");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
