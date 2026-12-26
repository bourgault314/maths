// « On fait ensemble » pendant un calcul (Gwenaël, 25/12/2026) : il anime LE
// CALCUL que l'élève a sous les yeux, puis en pose un autre du même type. Dans
// la vraie page, toutes les étoiles, tous les types, le premier et le dernier
// onglet : le calcul montré est le bon, un autre arrive, dans le même onglet,
// et rien n'est compté (ni juste, ni faux, le point ne bouge pas). Deux de
// suite (26/12/2026) : l'aide d'avant. C'est le seul bouton d'aide : ni « Je ne
// sais pas », ni « Montre-moi » dans « J'apprends ».
//   node tests/defi-calcul-montrer-le-calcul-en-cours-ecrans.cjs [part/parts] [étoile,étoile]
//   TAILLE=320x568 (390x664 sinon) ; NAVIGATEUR=webkit pour Safari
// (Que l'animation aille au bout avec n'importe quel calcul : TIRAGES=12 node
// tests/defi-calcul-gestes-jusqu-au-bout-ecrans.cjs.)
"use strict";
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.join(__dirname, "..");
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html";
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const TYPES = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_types.js"));
const [part, parts] = (process.argv[2] || "0/1").split("/").map(Number);
const cles = process.argv[3] ? process.argv[3].split(",") : CORE.carte().ordre.filter((_, i) => i % parts === part);
const [width, height] = (process.env.TAILLE || "390x664").split("x").map(Number);
const SORTES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const remplacer = (texte, avant, apres) => {
  if (!texte.includes(avant)) throw new Error(`introuvable : ${avant}`);
  return texte.replace(avant, () => apres);
};
const servie = remplacer(remplacer(fs.readFileSync(path.join(RACINE, PAGE), "utf8"),
  "      function commencerType(", `      window.__commencer = (id, n, rang) => commencerType(id, n, TYPES.typesDe(cleDe(id, n))[rang], {seul: true});
      window.__serie = () => state.serie;
      function commencerType(`),
"        const calcul = enCours || exemple;", "        const calcul = window.__montre = enCours || exemple;");

function lire() {
  const serie = window.__serie(), q = serie.questions[serie.index], e = serie.points;
  return {texte: q.calcul.texte, cas: q.casCle, aideVue: Boolean(q.aideVue), reponses: serie.reponses.length, nombre: serie.questions.length,
    connu: serie.reserve[q.casCle].some(c => c.texte === q.calcul.texte), combien: serie.reserve[q.casCle].length,
    ici: e.ici, aides: e.aides, point: JSON.stringify([e.places, e.faux, e.deSuite, e.sues, e.revues, e.fauxDuCas]), pile: e.pile ? e.pile.slice().sort().join() : "", enPile: e.pile ? e.pile.length : 0,
    jeu: Boolean(document.querySelector("#question-card").offsetParent)};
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
  const navigateur = await playwright[process.env.NAVIGATEUR === "webkit" ? "webkit" : "chromium"].launch();
  const page = await (await navigateur.newContext({viewport: {width, height}, hasTouch: true, isMobile: width < 800, locale: "fr-FR"})).newPage();
  await page.route("https://**", route => route.abort());
  await page.clock.install();
  const defauts = [], seuls = new Set();
  let ici = "", vus = 0;
  page.on("pageerror", erreur => defauts.push(`${ici} : ${erreur.message}`));
  await page.goto(`http://127.0.0.1:${serveur.address().port}${PAGE}?test&essai-types=1`);
  await page.clock.runFor(1500);
  for (const cle of cles) for (const rang of TYPES.typesDe(cle).keys()) {
    const [id, n] = cle.split("-");
    ici = `${cle} type ${rang + 1}`;
    await page.evaluate(([a, b, r]) => window.__commencer(a, b, r), [id, Number(n), rang]);
    await page.clock.runFor(700);
    const onglets = await page.evaluate(() => [...document.querySelectorAll("#jap-tete button")].filter(b => b.offsetParent).length) || 1;
    for (const onglet of [...new Set([0, onglets - 1])]) for (let fois = 0; fois < 2; fois += 1) {
      ici = `${cle} type ${rang + 1}, onglet ${onglet + 1}`;
      if (onglets > 1 && !fois) {
        // (Une aide qui ne dessine pas ce calcul cache son onglet : le dernier qu'on voit.)
        await page.evaluate(j => { const b = [...document.querySelectorAll("#jap-tete button")].filter(b => b.offsetParent); (j ? b[b.length - 1] : b[0]).click(); }, onglet);
        await page.clock.runFor(450);
      }
      const avant = await page.evaluate(lire);
      vus += 1;
      if (await page.evaluate(() => document.querySelector("#skip").getClientRects().length > 0)) defauts.push(`${ici} : un deuxième bouton d'aide`);
      const lien = await page.evaluate(() => { const e = document.querySelector("#ensemble"); if (!e.offsetParent) return false; e.click(); return true; });
      if (!lien) { defauts.push(`${ici} : pas de lien`); continue; }
      await page.clock.runFor(400);
      const vu = await page.evaluate(() => ({texte: window.__montre && window.__montre.texte, ecran: Boolean(document.querySelector("#jap .jap-exemple"))}));
      if (!vu.ecran || vu.texte !== avant.texte) defauts.push(`${ici} : « ${avant.texte} » en cours, « ${vu.texte} » montré`);
      await page.evaluate(() => document.querySelector("#game-menu").click());
      await page.clock.runFor(400);
      const apres = await page.evaluate(lire);
      if (!apres.jeu) defauts.push(`${ici} : pas de retour au calcul`);
      if (!apres.connu) defauts.push(`${ici} : « ${apres.texte} » n'est pas de ce type`);
      const bouge = apres.ici !== avant.ici, attendu = fois && avant.ici > 0;
      if (attendu ? !(avant.ici === avant.aides ? apres.ici < avant.ici : apres.ici === avant.ici - 1) : bouge) defauts.push(`${ici} : onglet ${avant.ici + 1} puis ${apres.ici + 1}, touché ${fois + 1} fois`);
      if (apres.point !== avant.point || apres.pile !== avant.pile || apres.reponses !== avant.reponses || apres.nombre !== avant.nombre) defauts.push(`${ici} : le compte a bougé, ${avant.point} puis ${apres.point}`);
      if (apres.texte === avant.texte) {
        seuls.add(`${cle}/${rang + 1}`);
        if (!apres.aideVue) defauts.push(`${ici} : le même calcul revient sans compter comme aidé`);
        if (apres.combien > 1) defauts.push(`${ici} : le même calcul revient (${apres.combien} possibles)`);
      }
    }
  }
  await navigateur.close();
  serveur.close();
  console.log(`${cles.length} étoiles, ${vus} calculs montrés, ${seuls.size} types où le même revient, ${defauts.length} défaut(s)`);
  if (seuls.size) console.log(`  le même revient : ${[...seuls].join(", ")}`);
  [...new Set(defauts)].forEach(d => console.log(`  ${d}`));
  process.exitCode = defauts.length ? 1 : 0;
})();
