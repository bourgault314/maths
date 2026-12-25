// « On fait ensemble », dans la vraie page, joué jusqu'au bout dans toutes les
// étoiles (25/12/2026). Diviser 850 par 10 : l'élève qui touchait le chiffre
// puis sa colonne restait bloqué (la colonne n'existait pas). Et une réponse en
// fraction finissait avec un seul nombre écrit. Et le doigt posé sur une bille,
// au lieu du blanc autour, ne prenait pas la case (2/3 de 9).
//
// Un vrai doigt touche ce qui brille, et rien d'autre. Le tableau qui glisse est
// joué une fois au toucher, une fois en glissant. À la fin : la réponse est
// écrite en entier et le bouton pour continuer se touche.
//   node tests/defi-calcul-gestes-jusqu-au-bout-ecrans.cjs [part/parts] [étoile,étoile]
//   TAILLE=320x568 (390x664 sinon) ; NAVIGATEUR=webkit pour Safari
//   TIRAGES=6 : six calculs de plus par type, pris partout (« On fait ensemble »
//   anime le calcul que l'élève a sous les yeux, n'importe lequel)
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
const TIRAGES = Number(process.env.TIRAGES) || 0;
const SORTES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2"};

// La page servie laisse choisir le calcul de l'exemple.
const remplacer = (texte, avant, apres) => {
  if (!texte.includes(avant)) throw new Error(`introuvable : ${avant}`);
  return texte.replace(avant, () => apres);
};
const servie = remplacer(fs.readFileSync(path.join(RACINE, PAGE), "utf8"), "      function montrerExemple(",
`      window.__montrer = (id, n, rang, graine, texte, numero) => {
        window.__calcul = numero ? CORE.calculDuProbleme(numero) : texte ? CORE.casDApprendre(cleDe(id, n), {graine}).flatMap(c => c.calculs).find(c => c.texte === texte) : null;
        if (texte && !window.__calcul) throw new Error("calcul introuvable");
        window.__fini = false;
        montrerExemple(id, n, TYPES.typesDe(cleDe(id, n))[rang], "À moi", () => { window.__fini = true; }, "On te montre", window.__calcul);
      };
      function montrerExemple(`);

// L'exemple du type, puis un calcul par forme de geste (l'outil, le sens et la
// longueur du glissement, le nombre de chiffres…), et un par dessin quand la
// réponse a plusieurs cases.
function calculsDe(cle, type) {
  const formes = new Map();
  for (let graine = 1; graine <= 4; graine += 1) for (const cas of CORE.casDApprendre(cle, {graine})) {
    if (!TYPES.estDuType(type, cas.axes)) continue;
    for (const calcul of cas.calculs) {
      const m = CORE.manipulationDe(calcul);
      const cases = calcul.texte.split("□").length - 1;
      if ((!m || m.outil === "perles") && cases < 2) continue;
      const forme = !m ? `${cases} cases ${(CORE.imageDe(calcul) || {}).outil}` : m.outil === "glisse" ? `glisse ${m.decalage} ${m.colonnes} ${String(m.depart).length}` : `${m.outil} ${calcul.texte.replace(/\d/g, "0")}`;
      if (!formes.has(forme)) formes.set(forme, {graine, texte: calcul.texte,
        // (Un problème se redemande par son numéro.)
        numero: /-P\d+v\dt\d$/.test(calcul.cle) ? calcul.cle.split("-").pop().replace(/[vt](\d)/g, (_, n) => `;${+n + 1}`) : null});
    }
  }
  const enPlus = [];
  if (TIRAGES) {
    const tous = new Map();
    for (let graine = 11; graine <= 14; graine += 1) for (const cas of CORE.casDApprendre(cle, {graine})) if (TYPES.estDuType(type, cas.axes)) for (const calcul of cas.calculs) {
      tous.set(calcul.texte, {graine, texte: calcul.texte, numero: /-P\d+v\dt\d$/.test(calcul.cle) ? calcul.cle.split("-").pop().replace(/[vt](\d)/g, (_, n) => `;${+n + 1}`) : null});
    }
    const liste = [...tous.values()];
    for (let i = 0; i < Math.min(TIRAGES, liste.length); i += 1) enPlus.push(liste[Math.floor(i * liste.length / Math.min(TIRAGES, liste.length))]);
  }
  return [{graine: 0, texte: ""}, ...formes.values(), ...enPlus];
}

// Ce que l'élève voit : ce qui brille, la réponse, le bouton.
function regarder() {
  const jap = document.querySelector("#jap");
  const voit = e => Boolean(e && e.getClientRects().length && getComputedStyle(e).visibility === "visible");
  const milieu = e => { const r = e.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; };
  const brille = [...jap.querySelectorAll(".dc-montre, [data-touche]")].filter(voit);
  const chiffre = brille.find(e => e.matches(".place-value-fixed-digit"));
  const colonne = brille.find(e => e.matches(".place-value-head"));
  const barre = jap.querySelector(".place-value-drag-bar");
  const bouton = [...jap.querySelectorAll(".jap-bas .primary")].find(voit);
  return {
    titre: jap.querySelector("h2, h3, .jap-titre")?.textContent || "",
    glisse: Boolean(barre), carres: Boolean(jap.querySelector(".dc-carre-grand")),
    chiffre: chiffre && milieu(chiffre), colonne: colonne && milieu(colonne), barre: barre && milieu(barre),
    brille: brille.map(milieu)[0] || null,
    bouton: bouton ? {...milieu(bouton), texte: bouton.textContent} : null,
    vides: [...jap.querySelectorAll(".jap-calcul .expected-answer")].filter(r => r.classList.contains("a-venir")).length,
    deborde: jap.scrollWidth > jap.clientWidth + 1 || [...jap.querySelectorAll(".jap-calcul, .jap-phrases, .jap-phrase, svg")].some(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }),
    sorte: jap.querySelector(".jap-outil") ? "outil" : jap.querySelector(".en-etapes") ? "film" : jap.querySelector(".jap-boulier") && jap.querySelector(".jap-boulier").childElementCount ? "boulier" : "image",
    etat: jap.querySelector(".jap-exemple")?.innerHTML || ""
  };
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
  const defauts = [];
  const compte = {exemples: 0, toucher: 0, glisser: 0};
  const sortes = {}; // (étoile/type : combien au boulier, à l'outil, en film, en image fixe)
  let ici = "";
  page.on("pageerror", erreur => defauts.push(`${ici} : ${erreur.message}`));
  await page.goto(`http://127.0.0.1:${serveur.address().port}${PAGE}?test`);
  await page.clock.runFor(1500);
  const toucher = async ({x, y}) => { await page.touchscreen.tap(x, y); await page.clock.runFor(60); };
  const glisser = async (barre, ecart) => {
    await page.mouse.move(barre.x, barre.y);
    await page.mouse.down();
    for (let i = 1; i <= 4; i += 1) await page.mouse.move(barre.x + ecart * i / 4, barre.y);
    await page.mouse.up();
  };

  // Rend « glisse » si le tableau qui glisse a servi.
  async function jouer(cle, rang, {graine, texte, numero}, geste) {
    const [id, n] = cle.split("-");
    ici = `${cle} type ${rang + 1}, ${texte || "exemple"}, ${geste}`;
    const erreur = await page.evaluate(([a, b, r, g, t, p]) => window.__montrer(a, b, r, g, t, p), [id, Number(n), rang, graine, texte, numero]).then(() => null, e => e.message.split("\n")[0]);
    if (erreur) { defauts.push(`${ici} : ${erreur}`); return false; }
    await page.clock.runFor(700);
    let glisse = false, immobile = 0, avant = "", dernier = null;
    for (let pas = 0; pas < 150; pas += 1) {
      const vu = await page.evaluate(regarder);
      glisse = glisse || vu.glisse;
      if (vu.bouton && vu.bouton.texte.trim() !== "Suivant") {
        // (Un film ou le boulier : la réponse s'écrit à la fin du mouvement.)
        if (vu.vides) await page.clock.runFor(6000);
        // (Sur un très petit écran, on descend jusqu'au bouton.)
        await page.evaluate(() => document.querySelector("#jap .jap-bas .primary").scrollIntoView({block: "nearest"}));
        const {vides, bouton, deborde, sorte} = await page.evaluate(regarder);
        sortes[`${cle}/${rang + 1}`] = Object.assign(sortes[`${cle}/${rang + 1}`] || {}, {[sorte]: ((sortes[`${cle}/${rang + 1}`] || {})[sorte] || 0) + 1});
        if (deborde) defauts.push(`${ici} : déborde de l'écran`);
        if (vides) defauts.push(`${ici} : ${vides} case(s) de la réponse restent vides`);
        await toucher(bouton);
        if (!await page.evaluate(() => window.__fini)) defauts.push(`${ici} : « ${vu.bouton.texte} » ne se touche pas`);
        return glisse;
      }
      immobile = vu.etat === avant ? immobile + 1 : 0;
      avant = vu.etat;
      if (immobile > 3) { defauts.push(`${ici} : bloqué, plus rien ne bouge`); return glisse; }
      if (vu.glisse) {
        if (!vu.chiffre || !vu.colonne) { defauts.push(`${ici} : le chiffre ou sa colonne ne brille pas`); return true; }
        if (geste === "glisser") await glisser(vu.barre, vu.colonne.x - vu.chiffre.x);
        else { await toucher(vu.chiffre); await toucher(vu.colonne); }
      } else if (vu.brille) { dernier = vu.brille; await toucher(dernier); }
      // (Les carrés : le premier toucher éteint le cadre, on continue au même endroit.)
      else if (vu.carres && dernier) await toucher(dernier);
      else if (vu.bouton) await toucher(vu.bouton);
      await page.clock.runFor(900);
    }
    defauts.push(`${ici} : 150 gestes sans arriver au bout`);
    return glisse;
  }

  for (const cle of cles) for (const [rang, type] of TYPES.typesDe(cle).entries()) for (const calcul of calculsDe(cle, type)) {
    compte.exemples += 1;
    compte.toucher += 1;
    if (await jouer(cle, rang, calcul, "toucher")) { compte.glisser += 1; await jouer(cle, rang, calcul, "glisser"); }
  }
  await navigateur.close();
  serveur.close();
  console.log(`${cles.length} étoiles, ${compte.exemples} exemples, ${compte.toucher} au toucher, ${compte.glisser} en glissant, ${defauts.length} défaut(s)`);
  [...new Set(defauts)].forEach(d => console.log(`  ${d}`));
  if (process.env.SORTES) fs.writeFileSync(process.env.SORTES, JSON.stringify(sortes));
  process.exitCode = defauts.length ? 1 : 0;
})();
