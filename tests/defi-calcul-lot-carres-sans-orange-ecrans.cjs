// Recette des écrans du lot « carrés sans orange » de Défi calcul
// (25/12/2026). Gwenaël, sur son iPhone : « pourquoi quand je clique beaucoup
// sur les carrés, ils s'entourent de orange ? »
//
//   node tests/defi-calcul-lot-carres-sans-orange-ecrans.cjs
//   Safari : NAVIGATEUR=webkit …
//
// Dans toutes les étoiles où l'on touche des carrés ou des billes :
// 1. tout est fait : huit touchers de plus ne changent rien (ni cadre orange,
//    ni consigne qui tremble ou qui change, ni dessin) ;
// 2. rien n'est fait : au 3e « Valider » sans geste, le dessin brille encore,
//    et le toucher suivant l'éteint (cette aide-là est voulue).
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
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

// Dans la page : monte l'outil de chaque calcul de l'étoile, et le touche.
function jouerEtoile(cle) {
  const CORE = window.MATHSGO_DEFI_CALCUL_CORE;
  const AIDES = window.MATHSGO_DEFI_CALCUL_AIDES;
  const OUTILS = {carre: AIDES.carreManip, "carre-op": AIDES.carresOpManip, billes: AIDES.billesManip};
  const zone = document.createElement("div");
  zone.className = "dc-aide";
  document.body.append(zone);
  const defauts = [];
  const vus = new Set();
  const calculs = CORE.casDApprendre(cle, {graine: 7919}).flatMap(cas => cas.calculs.slice(0, 3));
  calculs.forEach(calcul => (CORE.manipulationsDe(calcul) || []).filter(m => OUTILS[m.outil]).forEach(m => {
    vus.add(m.outil);
    const dire = quoi => defauts.push(`${cle} ${calcul.texte} (${m.outil}) : ${quoi}`);
    let finis = 0;
    const outil = OUTILS[m.outil](zone, Object.assign({}, m, {sansReponse: true, surFini() { finis += 1; }}));
    const orange = () => Boolean(zone.querySelector(".dc-montre"));
    // La chose à toucher : les carrés ; le tas de billes, puis ses cases.
    const cibles = () => (m.outil === "billes" ? [...zone.querySelectorAll("[data-tas], [data-case]")] : [zone.querySelector(".dc-carre-grand")]);
    const toucher = cible => cible.dispatchEvent(new MouseEvent("click", {bubbles: true}));
    for (let i = 0; i < 3; i += 1) outil.refuserSansGeste();
    if (!orange()) dire("le geste ne se montre plus au 3e « Valider » sans geste");
    toucher(cibles()[0]);
    if (m.outil !== "billes" && orange()) dire("le cadre orange reste après le bon geste");
    for (let i = 0; i < 60 && !outil.fini; i += 1) for (const c of cibles()) if (!outil.fini && c.isConnected) toucher(c);
    if (!outil.fini) { dire("le geste ne se finit pas"); return; }
    const consigne = zone.querySelector(".consigne");
    consigne.classList.remove("est-refus");
    const etat = () => zone.innerHTML;
    const avant = etat();
    for (let i = 0; i < 8; i += 1) {
      const c = cibles()[0] || zone.querySelector("svg");
      toucher(c);
    }
    if (orange()) dire("huit touchers de plus : entouré d'orange");
    else if (etat() !== avant) dire("huit touchers de plus : l'écran change");
    if (finis !== 1) dire(`fini annoncé ${finis} fois`);
    outil.detruire();
  }));
  zone.remove();
  return {defauts, outils: [...vus], calculs: calculs.length};
}

const ETOILES = {
  carre: ["D1-1", "F1-4", "D1-2"],
  "carre-op": ["D6-1", "D5-1", "D6-2", "D7-1", "D5-2", "D6-3", "D7-2", "D7-3", "D14-3", "D14-2"],
  billes: ["M1-2", "F3-1", "F3-2", "F4-1"]
};

(async () => {
  const serveur = await servir();
  const nav = await playwright[process.env.NAVIGATEUR === "webkit" ? "webkit" : "chromium"].launch();
  const defauts = [];
  try {
    const ctx = await nav.newContext({viewport: {width: 402, height: 690}, hasTouch: true, isMobile: true, locale: "fr-FR", timezoneId: "Indian/Reunion"});
    const p = await ctx.newPage();
    await p.route("https://**", r => r.abort());
    await p.goto(`http://127.0.0.1:${serveur.address().port}${PAGE}`);
    await p.waitForFunction(() => window.MATHSGO_DEFI_CALCUL_CORE && window.MATHSGO_DEFI_CALCUL_AIDES);
    for (const [outil, cles] of Object.entries(ETOILES)) {
      for (const cle of cles) {
        const r = await p.evaluate(jouerEtoile, cle);
        if (!r.outils.includes(outil)) defauts.push(`${cle} : l'outil « ${outil} » n'a pas été joué`);
        defauts.push(...r.defauts);
        console.log(`${r.defauts.length ? "✗" : "✓"} ${cle} (${outil}), ${r.calculs} calculs`);
      }
    }
  } finally {
    await nav.close();
    serveur.close();
  }
  assert.deepEqual(defauts, []);
  console.log("Tout est juste.");
})().catch(erreur => { console.error(erreur.message || erreur); process.exitCode = 1; });
