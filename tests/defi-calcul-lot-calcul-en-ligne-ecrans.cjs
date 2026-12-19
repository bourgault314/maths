// Recette des écrans du lot « calcul en ligne » (planche N10 validée par
// Gwenaël le 18/12/2026) : pile sur la dizaine, plus de « 7 | 10 » (qu'un
// élève lit 710) — 71 + 9 = 70 + 1 + 9 = 70 + □ = □. La vraie page, un
// élève connecté par code (serveur simulé).
//
//   node tests/defi-calcul-lot-calcul-en-ligne-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-calcul-en-ligne-ecrans.cjs
//   Tailles : 320 × 568, 360 × 740, 390 × 664 (téléphones), 1366 × 657, 1440 × 900 (ordinateurs).
//   SORTIE=captures/ … : les captures. TAILLES=320,390 : seulement ces largeurs.
//
// À chaque taille, « Avec le dessin » de 71 + 9 (A5-1), 38 + 2 (A10-1),
// 383 + 7 (A10-4) : « 71, c'est 70 + 1. », la ligne 70 + 1 + 9, la case
// dans la ligne ; 10 tapé → « = 70 + 10 » en vert, la case du résultat ;
// 80 → « Bravo ». Jamais de tableau, jamais « 7 | 10 ». Puis deux fautes
// sur l'étape : « = 70 + 10 » écrit pour lui (sans vert).
//   Planche N12 (19/12/2026) : 40 − 3 (A11-2), 300 − 8 (A11-3), 340 − 8
//   (A11-4) — « 40, c’est 30 + 10. », 40 − 3 = 30 + 10 − 3, 7 puis 37.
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



// Les textes du dessin, ligne par ligne (le « = » en colonne).
const dessin = p => p.evaluate(() => {
  const svg = document.querySelector("#aide svg");
  return {
    textes: [...svg.querySelectorAll("text")].map(t => t.textContent.trim()).filter(Boolean),
    tableau: [...svg.querySelectorAll("text")].some(t => /unités|dizaines/.test(t.textContent)),
    verts: [...svg.querySelectorAll("text")].filter(t => /#147447|rgb\(20, 116, 71\)/i.test(t.getAttribute("fill") || "")).map(t => t.textContent.trim())
  };
});

// [étoile, calcul, base, ce qui reste à la base, le chiffre, réponse, signe]
// (Planche N12, 19/12/2026 : la soustraction depuis une dizaine entière,
// 40 − 3 = 30 + 10 − 3 = 30 + 7 = 37 — A11-2, et le cas rond de A11-3, A11-4.)
const CAS = [["A5-1", "71 + 9 = □", 70, 1, 9, 80, "+"], ["A10-1", "38 + 2 = □", 30, 8, 2, 40, "+"], ["A10-4", "383 + 7 = □", 380, 3, 7, 390, "+"], ["A10-3", "992 + 8 = □", 990, 2, 8, 1000, "+"],
  ["A11-2", "40 − 3 = □", 30, 10, 3, 37, "−"], ["A11-3", "300 − 8 = □", 290, 10, 8, 292, "−"], ["A11-4", "340 − 8 = □", 330, 10, 8, 332, "−"]];

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [360, 740, "petit-tel"], [390, 664, "tel"], [1366, 657, "ordi-bas"], [1440, 900, "ordi"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    for (const [cle, texte, base10, u, d, r, signe] of CAS) {
      const n = base10 + u;
      const moins = signe === "−";
      const premier = moins ? 10 - d : 10;
      const nb = x => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
      await cas(`${cle} ${n} ${signe} ${d} : la ligne ${nb(base10)} + ${u} ${signe} ${d}, la case, puis ${nb(base10)} + ${premier}, puis « Bravo »`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        assert.equal(await poser(p, cle, texte), true, "posé");
        await pause(p, 300);
        let v = await dessin(p);
        assert.equal(v.tableau, false, "plus de tableau");
        assert.ok(v.textes.some(t => espaces(t) === `${nb(n)}, c’est ${nb(base10)} + ${u}.`), `la consigne : ${v.textes.join(" | ")}`);
        assert.ok((moins || base10 === 10 || !v.textes.includes(String(premier))) && !(moins && v.textes.includes(String(premier))) && !v.textes.map(espaces).includes(nb(r)), `ni ${premier} ni la réponse avant : ${v.textes.join(" | ")}`);
        const e = await etapes(p);
        assert.deepEqual({etape: e.etape, reponses: e.reponses.map(espaces)}, {etape: 0, reponses: [String(premier), nb(r)]}, `deux étapes : ${premier}, puis la réponse`);
        await tient(p, "la ligne");
        await photo(p, `${appareil}-${cle}-1`);
        await toucher(p, String(premier)); await valider(p); await pause(p, 300);
        v = await dessin(p);
        assert.ok(v.verts.includes(String(premier)), `« ${premier} » écrit en vert : ${v.verts.join(" ")}`);
        assert.ok(!v.textes.map(espaces).includes(nb(r)), "pas encore la réponse");
        await photo(p, `${appareil}-${cle}-2`);
        await p.locator("#validate").scrollIntoViewIfNeeded();
        const bas = await p.evaluate(() => document.querySelector("#validate").getBoundingClientRect().bottom);
        assert.ok(bas <= hauteur + 1, `Valider à l'écran (${Math.round(bas)} / ${hauteur})`);
        await toucher(p, String(r)); await valider(p);
        assert.match(await bulle(p), /Bravo|Juste|juste/);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
    await cas("71 + 9 : deux fautes sur 1 + 9, la ligne « = 70 + 10 » écrite pour lui", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await poser(p, "A5-1", "71 + 9 = □"), true, "posé");
      await pause(p, 300);
      await toucher(p, "9"); await valider(p);
      await toucher(p, "9"); await valider(p); await pause(p, 300);
      const v = await dessin(p);
      assert.equal(v.tableau, false, "plus de tableau");
      assert.ok(v.textes.includes("10") && !v.verts.includes("10"), `« 10 » écrit, sans vert : ${v.textes.join(" | ")}`);
      await photo(p, `${appareil}-faux`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
