// Recette des écrans de V9 des aides de la recherche de Défi calcul
// (19/12/2026, choix de Gwenaël : « ce que l'élève tape s'écrit aussi dans
// le schéma, partout »). La vraie page, un élève connecté par code (serveur
// simulé).
//
//   node tests/defi-calcul-aides-recherche-v9-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-aides-recherche-v9-ecrans.cjs
//   Tailles : 320 × 568, 390 × 664 (téléphones), 1440 × 900 (ordinateur).
//   SORTIE=captures/ … : les captures. TAILLES=390 : seulement ces largeurs.
//
// À chaque taille : on tape sans valider — ce qui est tapé est écrit dans le
// dessin, à sa place ; puis Valider : « Bravo » ; pas de défilement de côté ;
// aucune erreur de la page. J'écris (A1-4, M9-1) : la réponse de l'étape
// s'écrit dans le dessin pendant la frappe.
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

// Ce que le dessin montre aux cases qui recopient (miroirs, chiffres).
const recopies = p => p.evaluate(() => [...document.querySelectorAll("#aide .dc-miroir, #aide .dc-tf-a-remplir")].map(t => t.textContent.replace(/\s/g, "")).filter(t => t && t !== "?"));
const CAS = [
  // [nom, étoile, calcul, ce qu'on tape, ce que le dessin doit montrer]
  // (23/12, « le calcul écrit une seule fois » : quand on tape dans l'encadré du bas, le dessin ne répète plus la ligne du calcul — seul le tableau recopie.)
  ["calcul littéral, deux cases", "L2-5", "−4(𝑥 − 3) = □𝑥 □", "-4", ["−4𝑥"]],
  ["fraction sous l'accolade", "F8-1", "1/5 + 3/5 = □/□", "4", ["4"]],
  ["numération, chiffre par chiffre", "D4-3", "4,3 + 0,8 = □", "5,1", ["5", "1"]],
  ["les deux côtés du carré", "X1-1", "□² = 9", "3", ["3", "3"]],
  ["facteurs, les deux « ? » qui valent 13", "M10-1", "26 × 5 = □ × 10", "13", ["13", "13"]],
  ["identité remarquable, 𝑥² recopié", "L2-8", "(2𝑥 + 3)² = □𝑥² □𝑥 □", "4", ["4𝑥²"]]
];
const ECRIS = [["A1-4", "J'écris : la barre"], ["M9-1", "J'écris : le rectangle"]];

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [390, 664, "tel"], [1440, 900, "ordi"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    for (const [nom, cle, texte, tape, vus] of CAS) {
      await cas(`${cle} ${nom}`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        assert.equal(await poser(p, cle, texte), true, `${texte} posé`);
        await pause(p, 300);
        assert.deepEqual(await recopies(p), [], "rien d'écrit avant de taper");
        await toucher(p, tape);
        await pause(p, 100);
        assert.deepEqual((await recopies(p)).sort(), vus.slice().sort(), "ce qui est tapé est dans le dessin");
        await tient(p, cle);
        await photo(p, `${cle}-${appareil}-tape`);
        // (Effacer : le dessin redevient « ? ».)
        await p.click("#play [data-key=\"clear\"]");
        await pause(p, 100);
        assert.deepEqual(await recopies(p), [], "effacé : le dessin redevient « ? »");
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
    for (const [cle, nom] of ECRIS) {
      await cas(`${cle} ${nom}`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        const [m, n] = cle.split("-");
        assert.equal(await p.evaluate(([a, b]) => window.__MATHSGO_DEFI_CALCUL_TEST__.ecrire(a, +b, 7), [m, n]), true);
        await pause(p, 600);
        const etapes = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.ecrisEnCours());
        const r = String(etapes[0].reponse);
        await toucher(p, r);
        await pause(p, 100);
        assert.ok((await recopies(p)).includes(r.replace(".", ",")) || (await recopies(p)).join("") === r.replace(/\D/g, ""), `${r} écrit dans le dessin`);
        await tient(p, cle);
        await photo(p, `${cle}-${appareil}-ecris`);
        await valider(p);
        await pause(p, 2600);
        assert.deepEqual(await recopies(p), [], "l'étape faite : plus de case qui recopie la même réponse");
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
