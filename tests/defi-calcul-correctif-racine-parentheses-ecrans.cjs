// Recette du correctif « √((−10)²) » de Défi calcul (16/12/2026) : le calcul
// rare de « Multiplier des racines » (X9-1), « √((−a)²) = □ », s'écrit
// « √(−10)² = □ » — la barre au-dessus de « (−10)² » seulement, le « = »
// et la case après elle. Avant : « √(−10)²) = », la barre jusqu'au-dessus
// du « = », pas de case. Les autres racines (« √81 = □ », « √□ = 7 »,
// « √12 + √27 = □√□ ») sont regardées aussi.
//
//   node tests/defi-calcul-correctif-racine-parentheses-ecrans.cjs
//   NAVIGATEUR=webkit pour Safari ; SORTIE=captures/ : les captures.
//
// Au téléphone (360 × 780 et 390 × 844) et à l'ordinateur (1366 × 657).
//
// Lot « racines de tête » (même PR, planche validée par Gwenaël le 16/12) :
// au téléphone, un calcul qui ne tiendrait sur une ligne qu'en dessous de
// 26 px passe à la ligne avant le dernier « = », plus grand ; à
// l'ordinateur, il reste sur une ligne.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const JOUR = "2026-12-16";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const FORMATS = [["telephone-360", 360, 780], ["telephone", 390, 844], ["ordinateur", 1366, 657]];
const NEUF = {"defi-calcul": {etage: 10}};
// [étoile, texte, ce qui est sous chaque barre, nombre de cases]
const CALCULS = [
  ["X9-1", "√((−10)²) = □", ["(−10)²"], 1],
  ["X9-1", "√((−7)²) = □", ["(−7)²"], 1],
  ["X3-1", "√81 = □", ["81"], 1],
  ["X3-1", "√□ = 7", [""], 1],
  ["X9-2", "√12 + √27 = □√□", ["12", "27", ""], 2],
  ["X3-2", "□ < √114 < □", ["114"], 2]
];
// (Correctif du 16/12, même lot : les mots cachés « racine carrée de » ne
// comptent plus dans la largeur — « □ < √114 < □ » ne rapetisse plus à
// 25 px au téléphone de 360 px.)
const GRAND = {"□ < √114 < □": 30};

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
let echecs = 0;
async function cas(nom, f) {
  if (process.env.SEUL && !nom.includes(process.env.SEUL)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: largeur <= 620, isMobile: largeur <= 620 && process.env.NAVIGATEUR !== "firefox", timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: NEUF});
    if (c.lire) return ok({ok: true, existe: false, revision: 0});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const moteur = process.env.NAVIGATEUR === "webkit" ? playwright.webkit : playwright.chromium;
  const nav = await moteur.launch(process.env.NAVIGATEUR === "webkit" ? {} : {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  console.log(`Recette du correctif « √((−10)²) » (${process.env.NAVIGATEUR || "chromium"})`);
  for (const [format, largeur, hauteur] of FORMATS) {
    for (const [cle, texte, sous, cases] of CALCULS) {
      await cas(`${format} ${texte} : la barre au-dessus de ${sous.map(s => `« ${s || "□"} »`).join(", ")}, ${cases} case${cases > 1 ? "s" : ""}, rien ne sort`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur);
        const [m, n] = cle.split("-");
        assert.ok(await appel(s.p, "poser", m, +n, texte, "aucun"), `${texte} posé`);
        await pause(s.p, 500);
        const vu = await s.p.evaluate(() => {
          const e = document.getElementById("expression");
          const b = e.getBoundingClientRect();
          const racines = [...e.querySelectorAll(".dc-rac-sous")].map(x => {
            const r = x.getBoundingClientRect();
            return {texte: [...x.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").replace(/\s/g, " ").trim(), droite: r.right, haut: r.top};
          });
          // Le « = » : sa place dans le texte, hors des barres.
          let egal = null;
          const marche = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
          for (let t = marche.nextNode(); t; t = marche.nextNode()) {
            if (t.parentElement.closest(".dc-rac-sous, .sr-only")) continue;
            const i = t.textContent.indexOf("=");
            if (i < 0) continue;
            const r = document.createRange();
            r.setStart(t, i); r.setEnd(t, i + 1);
            egal = r.getBoundingClientRect().left;
          }
          const caches = [...e.querySelectorAll(".sr-only")];
          caches.forEach(x => { x.style.display = "none"; });
          const r = document.createRange();
          r.selectNodeContents(e);
          const t = r.getBoundingClientRect();
          caches.forEach(x => { x.style.display = ""; });
          return {taille: parseFloat(getComputedStyle(e).fontSize), racines, egal, cases: e.querySelectorAll(".inline-answer, input").length, g: t.left - b.left, d: b.right - t.right,
            sousEgal: [...e.querySelectorAll(".dc-rac-sous")].some(x => /=/.test(x.textContent)), large: document.documentElement.scrollWidth <= innerWidth};
        });
        assert.deepEqual(vu.racines.map(r => r.texte), sous, JSON.stringify(vu.racines));
        assert.equal(vu.sousEgal, false, "le « = » n'est jamais sous une barre");
        if (/=/.test(texte)) assert.ok(vu.egal !== null, "le « = » est écrit");
        if (GRAND[texte]) assert.ok(vu.taille >= GRAND[texte], `écrit en grand (${vu.taille} px)`);
        if (vu.egal !== null) vu.racines.forEach(r => { if (r.texte) assert.ok(r.droite <= vu.egal + .5, `la barre s'arrête avant le « = » (${Math.round(r.droite)} / ${Math.round(vu.egal)})`); });
        assert.equal(vu.cases, cases, "les cases");
        assert.ok(vu.g >= -.5 && vu.d >= -.5, `le calcul reste dans son cadre (${Math.round(vu.g)} / ${Math.round(vu.d)})`);
        assert.equal(vu.large, true, "pas de défilement de côté");
        if (SORTIE) { fs.mkdirSync(SORTIE, {recursive: true}); await s.p.screenshot({path: path.join(SORTIE, `${format}-${texte.replace(/[^0-9a-z]+/gi, "_")}.png`)}); }
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
  }
  // [étoile, texte, au téléphone de 360 px : deux lignes ?, taille au moins]
  const LIGNES = [
    ["M2-2", "629 000 ÷ 1 000 = □", true, 30],
    ["A3-3", "6 468 + 200 = □", null, 26], // (à la limite : deux lignes dans Chrome, une ligne de 26 px dans Safari)
    ["L2-6", "−4𝑥 + 3 − 5𝑥 − 1 = □𝑥 □", true, 30],
    ["X9-2", "√45 + √80 = □√□", null, 26],
    ["X3-1", "√81 = □", false, 40]
  ];
  for (const [format, largeur, hauteur] of FORMATS) {
    for (const [cle, texte, deux, taille] of LIGNES) {
      await cas(`${format} ${texte} : ${largeur <= 620 ? `${deux ? "deux lignes, " : deux === false ? "une ligne, " : ""}${taille} px au moins` : "une ligne"}, rien ne sort`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur);
        const [m, n] = cle.split("-");
        assert.ok(await appel(s.p, "poser", m, +n, texte, "aucun"), `${texte} posé`);
        await pause(s.p, 500);
        // (Un chiffre tapé : le calcul se remesure, il ne change pas de forme.)
        const avant = await s.p.evaluate(() => document.getElementById("expression").querySelectorAll(".dc-ligne").length);
        await s.p.click('#play [data-key="7"]');
        await pause(s.p, 200);
        const vu = await s.p.evaluate(() => {
          const e = document.getElementById("expression");
          const b = e.getBoundingClientRect();
          const caches = [...e.querySelectorAll(".sr-only")];
          caches.forEach(x => { x.style.display = "none"; });
          const r = document.createRange();
          r.selectNodeContents(e);
          const t = r.getBoundingClientRect();
          caches.forEach(x => { x.style.display = ""; });
          return {lignes: e.querySelectorAll(".dc-ligne").length, taille: parseFloat(getComputedStyle(e).fontSize), g: t.left - b.left, d: b.right - t.right, texte: (() => {
            let t = "";
            const marche = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
            for (let x = marche.nextNode(); x; x = marche.nextNode()) if (!x.parentElement.closest(".sr-only, .inline-answer")) t += x.textContent;
            return t.replace(/\s/g, "");
          })()};
        });
        assert.equal(vu.lignes, avant, "la même forme après un chiffre tapé");
        if (largeur > 620) assert.equal(vu.lignes, 0, "une ligne à l'ordinateur");
        else {
          if (deux !== null && format === "telephone-360") assert.equal(vu.lignes, deux ? 2 : 0, `${deux ? "deux lignes" : "une ligne"} (${vu.taille} px)`);
          assert.ok(vu.taille >= (format === "telephone-360" ? taille : Math.min(taille, 26)), `écrit en grand (${vu.taille} px)`);
        }
        assert.ok(vu.texte.includes(texte.replace(/\s/g, "").replace(/[□√]/g, "")), `le texte entier, dans l'ordre (${vu.texte})`);
        assert.ok(vu.g >= -.5 && vu.d >= -.5, `le calcul reste dans son cadre (${Math.round(vu.g)} / ${Math.round(vu.d)})`);
        if (SORTIE) { fs.mkdirSync(SORTIE, {recursive: true}); await s.p.screenshot({path: path.join(SORTIE, `${format}-lignes-${cle}.png`)}); }
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} échec(s)` : "Tout est juste");
  process.exitCode = echecs ? 1 : 0;
})();
