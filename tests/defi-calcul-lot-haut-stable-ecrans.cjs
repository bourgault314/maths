// Défi calcul, lot « le haut ne bouge plus » (25/12/2026, Gwenaël : « quand on
// passe de mon parcours à série, c'est pas agréable que les boutons bougent »).
//
// Hors CI : node tests/defi-calcul-lot-haut-stable-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit.
//
// Ce que la recette regarde, à plusieurs tailles d'ordinateur, sur tablette et
// au téléphone, sans code et avec un code :
//   - la flèche, les onglets, le plein écran et le bord du cadre blanc sont au
//     même endroit et de la même taille dans « Mon parcours » et « Séries » ;
//   - l'onglet choisi est bleu plein, écrit en blanc ;
//   - la carte tient dans l'écran là où elle tenait, à la même échelle quelle
//     que soit la ceinture ;
//   - la page qui glisse d'une ceinture à l'autre reste collée à sa voisine.
"use strict";
const assert = require("node:assert/strict");
const path = require("path");
const playwright = require("playwright");
const {CLASSE, CORE, SORTIE, WEBKIT, servirLeSite, demarrer, phpPresent, ouvrirEleve} = require(path.join(__dirname, "defi-calcul-lot-evaluation-ecrans.cjs"));
const P = require(path.join(__dirname, "../outils/calcul_mental/defi_calcul_mon_parcours.js"));

// [largeur, hauteur, la carte tient entière dans l'écran]
const TAILLES = [[1366, 657, false], [1440, 789, true], [1536, 730, true], [1920, 950, true], [2560, 1300, true], [1024, 768, true], [820, 1180, false], [390, 844, false], [360, 640, false]];

function visiteur() {
  const carte = CORE.carte();
  let p = P.creerParcours(), n = 0;
  for (const m of carte.modules) m.paliers.forEach((x, i) => {
    if (x !== 1 || n >= 4) return;
    const r = P.appliquerTentative(p, {module: m.id, niveau: i + 1, reponses: Array.from({length: 12}, () => ({juste: true, ms: 2000}))}, {aujourdhui: "2026-11-20", carte, palier: 10});
    if (r && r.reussi) { p = r.parcours; n += 1; }
  });
  return p;
}
const haut = p => p.evaluate(() => {
  const boite = s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10).join(" "); };
  const cadre = document.querySelector(".panel").getBoundingClientRect();
  return {fleche: boite("#lien-retour"), onglets: boite("#dc-onglets"), pleinEcran: boite(".fullscreen-toggle"), cadre: [cadre.left, cadre.top, cadre.width].map(Math.round).join(" ")};
});
const choisi = p => p.evaluate(() => {
  const b = document.querySelector(".dc-onglets button.on");
  return {id: b.id, texte: getComputedStyle(b).color, fond: getComputedStyle(b, "::before").backgroundColor};
});
const echelle = p => p.evaluate(() => document.documentElement.style.getPropertyValue("--echelle"));

async function memeHaut(p, nom, attendre) {
  const avant = await haut(p);
  assert.equal((await choisi(p)).id, "onglet-parcours", nom);
  if (SORTIE) await p.screenshot({path: path.join(SORTIE, `haut-${nom}-parcours.png`)});
  await p.click("#onglet-series");
  await attendre();
  assert.deepEqual(await haut(p), avant, `${nom} : le haut ne bouge pas vers « Séries »`);
  assert.deepEqual(await choisi(p), {id: "onglet-series", texte: "rgb(255, 255, 255)", fond: "rgb(7, 85, 184)"}, `${nom} : l'onglet choisi en bleu plein`);
  if (SORTIE) await p.screenshot({path: path.join(SORTIE, `haut-${nom}-series.png`)});
  await p.click("#onglet-parcours");
  await attendre();
  assert.deepEqual(await haut(p), avant, `${nom} : le haut ne bouge pas au retour`);
}

const principal = async () => {
  const site = await servirLeSite();
  const origine = `http://127.0.0.1:${site.address().port}`;
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const parcours = visiteur();
  let s = null;
  try {
    const ouvrir = async (width, height, mouvement) => {
      const ctx = await nav.newContext({viewport: {width, height}, hasTouch: width < 1000, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: mouvement ? "no-preference" : "reduce"});
      const p = await ctx.newPage(), erreurs = [];
      p.on("pageerror", e => erreurs.push(String(e)));
      await p.addInitScript(([cle, v]) => { if (!localStorage.getItem(cle)) localStorage.setItem(cle, v); }, [P.CLE_STOCKAGE, JSON.stringify(parcours)]);
      await p.route("https://suivi.mathsgo.re/**", r => r.abort().catch(() => {}));
      await p.goto(origine + "/outils/calcul_mental/defi_calcul_modules.html");
      await p.waitForFunction(() => !document.getElementById("ecran-carte").classList.contains("en-attente"), null, {timeout: 60000});
      await p.waitForTimeout(400);
      return {p, ctx, erreurs};
    };
    for (const [w, h, tient] of TAILLES) {
      const nom = `${w}x${h}`;
      const {p, ctx, erreurs} = await ouvrir(w, h);
      await memeHaut(p, nom, () => p.waitForTimeout(200));
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w, `${nom} : rien ne sort sur le côté`);
      const z = await echelle(p), nb = await p.locator("#carte-etages .ck-onglet").count();
      for (let i = 0; i < nb; i += 1) {
        await p.locator("#carte-etages .ck-onglet").nth(i).click();
        await p.waitForTimeout(60);
        assert.equal(await echelle(p), z, `${nom}, ceinture ${i + 1} : la même échelle`);
        if (tient) assert.ok(await p.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight), `${nom}, ceinture ${i + 1} : la carte tient dans l'écran`);
      }
      assert.deepEqual(erreurs, [], nom);
      await ctx.close();
    }
    // Plein écran (la classe que pose la page).
    {
      const {p, ctx} = await ouvrir(1920, 1080);
      await p.evaluate(() => { document.body.classList.add("fullscreen-active"); window.dispatchEvent(new Event("resize")); });
      await p.waitForTimeout(300);
      await memeHaut(p, "plein-ecran", () => p.waitForTimeout(200));
      await ctx.close();
    }
    // La page qui glisse, carte réduite : la voisine collée au bord, la page sous la souris.
    {
      const {p, ctx} = await ouvrir(1440, 789, true);
      const de = await p.evaluate(() => { const r = document.getElementById("carte-lignes").getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.bottom - 60, gauche: r.left}; });
      await p.mouse.move(de.x, de.y);
      await p.mouse.down();
      await p.mouse.move(de.x - 108, de.y, {steps: 6});
      const g = await p.evaluate(() => {
        const cadre = document.querySelector(".panel"), page = document.getElementById("carte-lignes").getBoundingClientRect(), voisine = [...document.querySelectorAll(".ck-a-cote")].at(-1).getBoundingClientRect();
        return {gauche: page.left, ecart: voisine.left - page.left, cadre: cadre.clientWidth, haut: voisine.top - page.top, largeur: voisine.width - page.width};
      });
      assert.ok(Math.abs(de.gauche - g.gauche - 100) < 2, `la page suit la souris (${de.gauche - g.gauche} px pour 100)`);
      assert.ok(Math.abs(g.ecart - g.cadre) < 2, `la voisine est à une largeur de cadre (${g.ecart} pour ${g.cadre})`);
      assert.ok(Math.abs(g.haut) < 1.5 && Math.abs(g.largeur) < 1.5, "la voisine à la même hauteur, de la même largeur");
      await p.mouse.up();
      await ctx.close();
    }
    // L'élève à code, « Je fais le point » ouvert par son professeur.
    if (phpPresent()) {
      s = await demarrer(Object.fromEntries(Object.entries(CLASSE).map(([n, e]) => [n, e.parcours])), origine);
      await s.api({action: "classes.modifier", classe_id: s.classe, reglages: {"defi-calcul": {point: 1}}}, await s.connexion());
      for (const [width, height] of [[1366, 657], [1440, 789], [1920, 950], [820, 1180], [390, 844]]) {
        const el = await ouvrirEleve(nav, origine, s, "Noah", {width, height});
        const attendre = async () => { await el.p.clock.runFor(600); await el.p.waitForTimeout(150); };
        for (let i = 0; i < 40 && !await el.p.evaluate(() => document.body.classList.contains("avec-onglets")); i += 1) await attendre();
        await attendre();
        await memeHaut(el.p, `eleve-${width}x${height}`, attendre);
        assert.deepEqual(el.erreurs, [], `élève ${width}x${height}`);
        await el.ctx.close();
      }
    }
    console.log(`Lot « le haut ne bouge plus » : recette réussie${WEBKIT ? " (Safari)" : ""}.`);
  } finally {
    await nav.close();
    if (s) s.arreter();
    site.close();
  }
};
if (require.main === module) principal().catch(e => { console.error(e); process.exit(1); });
