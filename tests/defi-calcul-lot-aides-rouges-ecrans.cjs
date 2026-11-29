// Recette des écrans du lot « cinq aides » (Défi calcul, 29/11/2026).
// La vraie page, servie en local.
//
//   node tests/defi-calcul-lot-aides-rouges-ecrans.cjs                 (Chromium)
//   NAVIGATEUR=webkit node tests/defi-calcul-lot-aides-rouges-ecrans.cjs (WebKit, comme Safari)
//   SORTIE=captures/ … : les captures de chaque cas.
//
// Chaque calcul, au téléphone (390 × 844), à la tablette (810 × 980) et à
// l'ordinateur bas (1366 × 657) : « Avec le dessin », le dessin attendu est
// à l'écran, entier, et « Valider » reste visible (à la tablette, où la page
// défile déjà sur le main, atteignable) ; après une réponse
// fausse, la correction (le dessin et la phrase attendus). Les calculs à
// étapes (deux fractions à réécrire, les grandes fractions) : chaque case
// d'avant, juste — le dessin ne bouge pas —, puis le résultat faux. Aucune
// erreur sur la page, rien ne sort sur le côté.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const NAVIGATEUR = process.env.NAVIGATEUR || "chromium";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};

function servir() {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}
const appel = (p, n, ...a) => p.evaluate(([n, a]) => window.__MATHSGO_DEFI_CALCUL_TEST__[n](...a), [n, a]);
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

// [nom, étoile, calcul, ce que dit le dessin d'aide, réponse fausse, ce que dit la correction (dessin), phrase de la correction, cases d'avant (le dessin à étapes)]
const CAS = [
  ["0,01 × □ = 1", "D10-2", "0,01 × □ = 1", /En haut, 0,01\. En bas, 1\. On a multiplié par combien \?/, "10",
    /En haut, 0,01\. Multiplié par 100\. En bas, 1\./, /10 : 0,01, c’est 1 centième ; il faut 100 centièmes pour faire 1\./, []],
  ["10 × □ = 1", "D10-2", "10 × □ = 1", /En haut, 10\. En bas, 1\. On a multiplié par combien \?/, "1",
    /Multiplié par 0,1\. En bas, 1\./, /1 : il faut 10 dixièmes pour faire 1\./, []],
  ["trois fractions", "F9-3", "1/24 + 1/3 + 1/6 = □/24", /1 tiers égale combien de vingt-quatrièmes.*1 sixième égale combien de vingt-quatrièmes.*1 vingt-quatrième plus combien de vingt-quatrièmes plus combien/, "2",
    /1 vingt-quatrième plus 8 vingt-quatrièmes plus 4 vingt-quatrièmes égale 13 vingt-quatrièmes\./, /Ta réponse : 2\. Bonne réponse : 13\./, ["8", "4"]],
  ["dénominateurs différents", "F10-1", "5/6 − 4/9 = □/18", /5 sixièmes égale combien de dix-huitièmes.*4 neuvièmes égale combien de dix-huitièmes/, "9",
    /15 dix-huitièmes moins 8 dix-huitièmes égale 7 dix-huitièmes\./, /Ta réponse : 9\. Bonne réponse : 7\./, ["15", "8"]],
  ["51 septièmes", "F5-2", "51/7 = □ + 2/7", /blocs pleins : 7 septièmes chacune/, "6",
    /Graduations : 0, 1, 2, 3, 4, 5, 6, 7, 8\./, /Ta réponse : 6\. Bonne réponse : 7\./, ["49"]],
  ["33 cinquièmes", "F5-1", "33/5 = 6 + □/5", /blocs pleins : 5 cinquièmes chacune.*à trouver : combien de cinquièmes/, "4",
    /En dessous : 3 cinquièmes\./, /Ta réponse : 4\. Bonne réponse : 3\./, ["30"]],
  ["84 neuvièmes", "F5-1", "84/9 = 9 + □/9", /blocs pleins : 9 neuvièmes chacune/, "2",
    /En dessous : 3 neuvièmes\./, /Ta réponse : 2\. Bonne réponse : 3\./, ["81"]],
  ["11 × 13", "M8-3", "11 × 13 = 10 × 13 + □ × 13", /11, c’est 10 et combien \?/, "3",
    /coupé en 10 et 1\. 10 × 13 : 130\. 1 × 13 : 13\. En tout : 143\./, /Ta réponse : 3\. Bonne réponse : 1\./, []]
];

async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, isMobile: largeur < 600 && NAVIGATEUR !== "firefox", hasTouch: largeur < 1000, locale: "fr-FR", timezoneId: "Indian/Reunion", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  p.on("console", m => { if (m.type() === "error") erreurs.push(m.text()); });
  await p.goto(base + PAGE);
  await p.waitForFunction(() => Boolean(window.__MATHSGO_DEFI_CALCUL_TEST__));
  return {ctx, p, erreurs};
}
async function stable(p) {
  await p.evaluate(async () => { await document.fonts.ready; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
}
async function photo(p, nom) {
  if (!SORTIE) return;
  fs.mkdirSync(SORTIE, {recursive: true});
  await p.screenshot({path: path.join(SORTIE, `${NAVIGATEUR}-${nom}.png`)});
}
// Le dessin : sa description, entier dans le cadre ; « Valider » (ou
// « Suivant ») visible ; rien ne sort sur le côté.
async function mesure(p) {
  return p.evaluate(() => {
    const aide = document.getElementById("aide");
    const svg = aide && !aide.hidden ? aide.querySelector("svg") : null;
    const r = svg ? svg.getBoundingClientRect() : null;
    const carte = document.getElementById("question-card").getBoundingClientRect();
    const v = document.getElementById("validate").getBoundingClientRect();
    return {
      label: svg ? svg.getAttribute("aria-label") : null,
      dessin: r ? {gauche: r.left, droite: r.right, haut: r.top + scrollY, bas: r.bottom, h: r.height} : null,
      carte: {gauche: carte.left, droite: carte.right},
      valider: {haut: v.top, bas: v.bottom, h: v.height},
      fenetre: {l: innerWidth, h: innerHeight},
      page: document.documentElement.scrollHeight,
      deborde: document.documentElement.scrollWidth > innerWidth + 1,
      phrase: (document.getElementById("answer-feedback") || {}).innerText || ""
    };
  });
}
function controler(m, quoi) {
  assert.ok(m.dessin, `${quoi} : le dessin est à l'écran`);
  assert.ok(m.dessin.h > 60, `${quoi} : le dessin a une taille lisible (${Math.round(m.dessin.h)} px)`);
  assert.ok(m.dessin.gauche >= m.carte.gauche - 1 && m.dessin.droite <= m.carte.droite + 1, `${quoi} : le dessin tient dans le cadre`);
  // (À la tablette en portrait, 810 × 980, la page défile : le bouton est
  // sous le pavé, comme sur le main avant ce lot — « Les écrans », plus tard.
  // Il reste atteignable.)
  if (m.fenetre.l === 810) assert.ok(m.valider.h > 0 && m.valider.bas <= m.page + 1, `${quoi} : le bouton est atteignable`);
  else assert.ok(m.valider.h > 0 && m.valider.bas <= m.fenetre.h + 1, `${quoi} : le bouton est visible (${Math.round(m.valider.bas)} / ${m.fenetre.h})`);
  assert.equal(m.deborde, false, `${quoi} : rien ne sort sur le côté`);
}

let echecs = 0;
async function cas(nom, f) {
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright[NAVIGATEUR].launch(NAVIGATEUR === "chromium" && process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log(`Recette du lot « cinq aides » (${NAVIGATEUR})`);
  for (const [largeur, hauteur] of [[390, 844], [810, 980], [1366, 657]]) {
    for (const [nom, cle, calcul, aide, faux, correction, phrase, avant] of CAS) {
      const f = `${largeur}x${hauteur}`;
      await cas(`${f} ${cle} ${nom} : l'aide, puis la correction`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur);
        const [id, n] = cle.split("-");
        assert.ok(await appel(s.p, "poser", id, Number(n), calcul, "image"), `${calcul} est tiré`);
        await stable(s.p);
        const m1 = await mesure(s.p);
        assert.match(espaces(m1.label), aide, `l'aide de ${calcul}`);
        controler(m1, "l'aide");
        await photo(s.p, `${f}-${cle}-${nom.replace(/[^a-z0-9]+/gi, "-")}-aide`);
        // Le dessin à étapes (lot « cinq aides ») : chaque case d'avant, juste ;
        // le dessin garde sa taille et sa place.
        for (const [k, valeur] of avant.entries()) {
          for (const ch of valeur) await s.p.locator(`#play [data-key='${ch}']`).first().click();
          await s.p.locator("#validate").click();
          await stable(s.p);
          const m = await mesure(s.p);
          assert.ok(Math.abs(m.dessin.haut - m1.dessin.haut) < 1 && Math.abs(m.dessin.h - m1.dessin.h) < 1, `case ${k + 1} : le dessin ne bouge pas (${Math.round(m1.dessin.haut)} → ${Math.round(m.dessin.haut)}, ${Math.round(m1.dessin.h)} → ${Math.round(m.dessin.h)})`);
          assert.equal(m.phrase.trim(), "", `case ${k + 1} : juste, pas de correction`);
          await photo(s.p, `${f}-${cle}-${nom.replace(/[^a-z0-9]+/gi, "-")}-etape-${k + 1}`);
        }
        for (const ch of faux) await s.p.locator(`#play [data-key='${ch}']`).first().click();
        await s.p.locator("#validate").click();
        await stable(s.p);
        const m2 = await mesure(s.p);
        assert.match(espaces(m2.label), correction, `la correction de ${calcul}`);
        assert.match(espaces(m2.phrase), phrase, `la phrase de ${calcul}`);
        controler(m2, "la correction");
        await photo(s.p, `${f}-${cle}-${nom.replace(/[^a-z0-9]+/gi, "-")}-correction`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
  }
  // L'exemple résolu avant « À toi » (0,1 × □ = 1 vient avant 0,01 × □ = 1).
  await cas("390x844 D10-2 l'exemple : « 0,1, c'est 1 dixième ; il faut 10 dixièmes pour faire 1 »", async () => {
    const s = await ouvrir(nav, base, 390, 844);
    const ex = await appel(s.p, "aToi", "D10", 2, "0,01 × □ = 1", "aucun");
    assert.ok(ex && ex.texte, "un exemple est posé");
    await stable(s.p);
    const m = await mesure(s.p);
    assert.match(espaces(m.phrase), /c’est 1 (dixième|centième) ; il faut \d+ (dixièmes|centièmes) pour faire 1\. Donc/);
    assert.doesNotMatch(espaces(m.label || ""), /× 0|Infinity/);
    await photo(s.p, "390x844-D10-2-exemple");
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
  });
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec` : "tout est conforme");
  process.exitCode = echecs ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
