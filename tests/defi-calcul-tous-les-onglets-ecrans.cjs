// Chaque onglet d'aide de « J'apprends », dans toutes les étoiles, dans la
// vraie page : y aller, en partir, y revenir, se tromper une fois. Aucune
// erreur, et l'onglet touché est bien celui qui s'ouvre (24/12/2026 : revenir
// sur « Jetons » ne marchait pas dans D4-1 à D4-3).
//   node tests/defi-calcul-tous-les-onglets-ecrans.cjs [part/parts] [étoile,étoile]
"use strict";
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const {chromium} = require("playwright");

const RACINE = path.join(__dirname, "..");
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html";
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const TYPES = require("../outils/calcul_mental/defi_calcul_types.js");
const [part, parts] = (process.argv[2] || "0/1").split("/").map(Number);
const cles = process.argv[3] ? process.argv[3].split(",") : CORE.carte().ordre.filter((_, i) => i % parts === part);
const SORTES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2"};

const source = fs.readFileSync(path.join(RACINE, PAGE), "utf8");
const morceau = (debut, fin) => source.slice(source.indexOf(debut), source.indexOf(fin, source.indexOf(debut)));
const aidesDuCalcul = new Function("CORE", "TYPES", `${morceau("function outilRendu(calcul) {", "const dessineAutrement")}
  ${morceau("function aidesDuCalcul(cle, calcul) {", "function ongletsDuType")} return aidesDuCalcul;`)(CORE, TYPES);
// La page servie laisse poser un calcul choisi.
const remplacer = (texte, avant, apres) => {
  if (!texte.includes(avant)) throw new Error(`introuvable : ${avant}`);
  return texte.replace(avant, () => apres);
};
const servie = remplacer(remplacer(source, "function ouvrirTypes(", "window.__types = (id, n) => ouvrirTypes(id, n);\n      function ouvrirTypes("), "      function renderQuestion() {",
  "      window.__serie = () => Boolean(state.serie);\n      window.__poser = calcul => { const s = state.serie; state.waitingForContinue = false; s.questions[s.index] = {...s.questions[s.index], calcul}; renderQuestion(); majOnglets(); };\n      function renderQuestion() {");

// Un calcul par groupe d'aides de chaque type : tous les onglets y passent.
function calculsDe(cle, type) {
  const groupes = new Map();
  for (let graine = 1; graine <= 6; graine += 1) CORE.casDApprendre(cle, {graine}).filter(c => TYPES.estDuType(type, c.axes)).flatMap(c => c.calculs).forEach(calcul => {
    const noms = aidesDuCalcul(cle, calcul).map(a => a.nom).join("|");
    if (noms && !groupes.has(noms)) groupes.set(noms, {graine, texte: calcul.texte, court: /-P\d+v\dt\d$/.test(calcul.cle) ? calcul.cle.split("-").pop().replace(/[vt](\d)/g, (_, n) => `;${+n + 1}`) : null});
  });
  return [...groupes.values()];
}

(async () => {
  const serveur = http.createServer((demande, reponse) => {
    const chemin = decodeURIComponent(new URL(demande.url, "http://x").pathname);
    const fichier = path.join(RACINE, chemin);
    if (!fichier.startsWith(RACINE) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) { reponse.writeHead(404); reponse.end(); return; }
    reponse.writeHead(200, {"content-type": SORTES[path.extname(fichier)] || "application/octet-stream"});
    reponse.end(chemin === PAGE ? servie : fs.readFileSync(fichier));
  });
  await new Promise(ok => serveur.listen(0, "127.0.0.1", ok));
  const navigateur = await chromium.launch();
  const page = await (await navigateur.newContext({viewport: {width: 390, height: 664}, locale: "fr-FR"})).newPage();
  await page.route("https://**", route => route.abort());
  await page.clock.install();
  const defauts = [];
  let ici = "", essais = 0;
  page.on("pageerror", erreur => defauts.push(`${ici} : ${erreur.message}`));
  const onglets = () => page.evaluate(() => [...document.querySelectorAll("#jap-tete button")].map((b, i) => ({i, nom: b.querySelector("span")?.textContent, vu: !b.hidden, la: b.getAttribute("aria-pressed") === "true"})).filter(o => o.vu && o.nom));
  const toucher = async (o, quoi) => {
    ici = `${quoi} → ${o.nom}`;
    await page.evaluate(i => document.querySelectorAll("#jap-tete button")[i].click(), o.i);
    await page.clock.runFor(400);
    essais += 1;
    if (!(await onglets()).some(x => x.i === o.i && x.la)) defauts.push(`${ici} : l'onglet ne s'ouvre pas`);
  };
  for (const cle of cles) {
    const [module, niveau] = cle.split("-");
    for (const [rang, type] of TYPES.typesDe(cle).entries()) {
      const calculs = calculsDe(cle, type);
      if (!calculs.length) continue;
      ici = cle;
      const ouvrir = async () => {
        await page.goto(`http://127.0.0.1:${serveur.address().port}${PAGE}?test`);
        await page.clock.runFor(1200);
        await page.evaluate(([m, n]) => window.__types(m, n), [module, Number(niveau)]);
        await page.clock.runFor(200);
        await page.evaluate(i => document.querySelectorAll("#jap .jap-type")[i]?.click(), rang);
        await page.clock.runFor(300);
        // (« On te montre » : on touche « À moi » ou « Suite » jusqu'au premier calcul.)
        for (let k = 0; k < 30 && !await page.evaluate(() => window.__serie()); k += 1) {
          await page.evaluate(() => document.querySelector("#jap:not([hidden]) .jap-bas .primary")?.click());
          await page.clock.runFor(2500);
        }
        return page.evaluate(() => window.__serie());
      };
      if (!await ouvrir()) { defauts.push(`${cle} type ${type.n} : la leçon ne s'ouvre pas`); continue; }
      for (const {graine, texte, court} of calculs) {
        const quoi = `${cle} type ${type.n}, ${texte}`;
        ici = quoi;
        const poser = async () => {
          // (Après quatre erreurs, la page remontre la leçon : on rouvre.)
          if (!await page.evaluate(() => window.__serie())) await ouvrir();
          await page.evaluate(([c, g, t, p]) => {
            // (Un problème : la page ne redonne pas ceux déjà vus, on le prend par son numéro.)
            const calcul = p ? window.MATHSGO_DEFI_CALCUL_CORE.calculDuProbleme(p) : window.MATHSGO_DEFI_CALCUL_CORE.casDApprendre(c, {graine: g}).flatMap(x => x.calculs).find(x => x.texte === t);
            window.__poser(calcul);
          }, [cle, graine, texte, court]);
        };
        await poser();
        await page.clock.runFor(300);
        const vus = await onglets();
        if (vus.length < 2) { defauts.push(`${quoi} : ${vus.length} onglet`); continue; }
        for (const [i, o] of vus.entries()) {
          await toucher(o, quoi);
          await toucher(vus[(i + 1) % vus.length], quoi);
          await toucher(o, quoi);
        }
        for (const o of vus) {
          await poser();
          await toucher(o, `${quoi} (erreur)`);
          await page.keyboard.type("77");
          await page.keyboard.press("Enter");
          await page.clock.runFor(2500);
        }
      }
    }
  }
  await navigateur.close();
  serveur.close();
  console.log(`${cles.length} étoiles, ${essais} onglets touchés, ${defauts.length} défaut(s)`);
  [...new Set(defauts)].forEach(d => console.log(`  ${d}`));
  process.exitCode = defauts.length ? 1 : 0;
})();
