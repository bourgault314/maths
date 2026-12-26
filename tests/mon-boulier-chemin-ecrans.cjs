// Mon boulier (26/12/2026) : un enfant qui ne touche que le bouton orange, dans la vraie page, du premier exercice à la fin
// du niveau. Aucune façon de jouer, aucune évaluation, aucune activité sautée ; un menu se finit avant le suivant.
// En grande section, pas d'évaluation : la coche se gagne sur les dix premières réponses du jour, sinon l'étape revient le lendemain.
// Les réponses sont données par le moteur de la page ; tous les écrans et tous les boutons sont les vrais.
// node tests/mon-boulier-chemin-ecrans.cjs (SORTIE=<dossier> pour les captures)
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const RACINE = path.join(__dirname, "..");
const DOSSIER = "outils/bouliers/rekenrek/mon_boulier";
const M = require(path.join(RACINE, DOSSIER, "core.js"));
const E = require(path.join(RACINE, DOSSIER, "evaluations.js"));
const C = require(path.join(RACINE, DOSSIER, "chemin.js"));
const PAGE = "https://mathsgo.re/outils/bouliers/rekenrek/mon_boulier.html";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp" };

// Dans la page : de quoi répondre sans toucher chaque bille. Une seconde passe entre deux réponses.
const AVANT = "  let suivie = false;\n  memoire.demarrer(";
const PRISE = `  const minuteur = window.setTimeout.bind(window); window.setTimeout = (f, ms, ...x) => minuteur(f, ms === 1300 ? 50 : ms, ...x); // le bravo n'attend pas
  let decalage = 0; const vraie = Date.now; Date.now = () => vraie() + decalage;
  window.jeu = {
    etat, dessiner,
    serie(fautes) {
      if (seulement(COMPTER)) { decalage += 1000; etat.rangees = M.ranger(etat.palier, etat.palier); memoire.noterCompte(etat.classe, etat.palier); feter(); return; }
      for (let i = 0; i < 9 + fautes; i += 1) {
        decalage += 1000;
        const s = M.nouvelleSerie(etat.palier, Math.random, { activite: etat.activite, porte: etat.porte, classe: etat.classe });
        memoire.noterReponse(fautes && i > 4 && i % 2 ? { ...s, etat: "encore", essais: 1 } : { ...s, etat: "juste", essais: 0 }, contexte(), 99);
      }
      decalage += 1000;
      if (enFacons()) while (M.aTrouver(etat.serie).length) etat.serie.trouvees.push(M.aTrouver(etat.serie)[0]);
      Object.assign(etat.serie, { etat: "juste", essais: 0, bonnes: 10 });
      memoire.noterReponse(etat.serie, contexte(), etat.serie.attendu);
      acquerir(etat.palier, etat.activite);
      etat.flash = "";
      dessiner(); feter();
    },
    demain() { decalage += 86400000; dessiner(); },
    evaluation(juste) {
      decalage += 1000;
      const s = etat.serie;
      etat.flash = "";
      if (seulement(RANGER) && juste) { for (const x of [...s.ordre]) { decalage += 1000; if (etat.serie === s) repondreEvaluation(x); } } else repondreEvaluation(s.attendu, juste);
    },
  };
`;
const servir = (fichier) => {
  const corps = fs.readFileSync(fichier);
  if (!fichier.endsWith("mon_boulier/appli.js")) return corps;
  const texte = corps.toString();
  assert.equal(texte.split(AVANT).length, 2, "la prise de l'essai trouve sa place dans appli.js");
  return texte.replace(AVANT, () => PRISE + AVANT);
};

// Suit le bouton orange depuis la première case du menu. « ratee » : l'évaluation ratée une fois en route.
async function parcourir(page, classe, palier, { ratee = "", encoreA = null, photo = async () => {} } = {}) {
  await page.locator(`[data-faire="palier"][data-valeur="${palier}"]`).click();
  const attendues = M.groupes(palier, classe).flatMap((menu) => M.activites(palier, menu, classe).map((activite) => ({ menu, activite })));
  await page.locator(`main [data-faire="menu"][data-valeur="${attendues[0].menu}"]`).click();
  await page.locator(`main [data-faire="activite"][data-valeur="${attendues[0].activite}"]`).click();
  if (await page.locator('main [data-faire="porte"]').count()) await page.locator('main [data-faire="porte"]').first().click();
  // Les coches des menus : autant que le chemin en a gagné.
  const coches = async (quoi, nombre) => { assert.equal(await page.locator("main .carte :is(.valide, .entrainee, .numero.coche)").count(), nombre, `${quoi} : les coches vertes`); await photo(quoi); };
  const chemin = [];
  const vus = new Set();
  let echec = false;
  let encore = false;
  for (let pas = 0; pas < 1500; pas += 1) {
    const e = await page.evaluate(() => {
      const { ecran, menu, activite, porte, sansBoulier, fete, epreuve, serie } = jeu.etat;
      return { ecran, menu, activite, porte, sansBoulier, fete, serie: Boolean(serie), epreuve: epreuve && { id: epreuve.e.id, vue: epreuve.vue, faites: epreuve.faites.length } };
    });
    if (e.ecran === "activites") {
      await page.locator(`[data-faire="palier"][data-valeur="${palier}"]`).click();
      await coches("menu-fini", M.groupes(palier, classe).length);
      return chemin;
    }
    if (e.ecran === "niveau") { await photo("niveau"); return chemin; }
    if (e.ecran === "jeu" && !e.fete && e.epreuve?.vue === null) {
      if (e.epreuve.faites === 0) chemin.push({ menu: e.menu, activite: e.activite, evaluation: e.epreuve.id });
      const rate = e.epreuve.id === ratee && !echec;
      await page.evaluate((faux) => { const n = jeu.etat.epreuve; while (jeu.etat.ecran === "jeu" && jeu.etat.epreuve === n) jeu.evaluation(!faux || n.faites.length > 3); }, rate);
      if (rate) echec = true;
      continue;
    }
    if (e.ecran === "jeu" && !e.fete && !e.epreuve && e.porte !== C.ECOUTE) {
      // Au premier exercice des doigts : les dés ont leur coche, l'activité pas encore ; au suivant, l'activité l'a.
      const visite = { doigts: ["portes", 1], oreille: ["groupe", 2] }[e.porte];
      if (visite && e.menu === "compte" && !vus.has(visite[0]) && M.MENUS.compte.includes(M.MONTRER)) {
        vus.add(visite[0]);
        await page.locator('.haut [data-faire="retour"]').click();
        assert.equal(await page.locator("main .carte.ici").count(), 1, "le liseré bleu : une seule étape où reprendre");
        if (visite[0] === "groupe") await page.locator('.haut [data-faire="retour"]').click();
        await coches(`coches-${visite[0]}`, visite[1]);
        if (visite[0] === "groupe") await page.locator(`main [data-faire="activite"][data-valeur="${e.activite}"]`).click();
        await page.locator(`main [data-faire="porte"][data-valeur="${e.porte}"]`).click();
      }
      chemin.push({ menu: e.menu, activite: e.activite, porte: e.porte });
      const fautes = encoreA === `${e.activite} ${e.porte}` && !encore ? 4 : 0;
      await page.evaluate((n) => jeu.serie(n), fautes);
      await page.locator(".fete .principal").waitFor();
      if (fautes) { encore = true; assert.equal(await page.locator(".fete .principal").getAttribute("data-faire"), "continuer", "trop d'erreurs : « Encore »"); await photo("encore"); }
      const nom = `bravo-${e.activite}-${e.porte}`;
      // « Changer d'activité » après les dés : « Je construis », et le point bleu reste sur « Doigts et dés ».
      if (e.activite === M.MONTRER && e.porte === "de" && !fautes && !vus.has("changer")) {
        vus.add("changer");
        await page.locator('.fete [data-faire="changer"]').click();
        assert.equal(await page.evaluate(() => jeu.etat.activite), M.CONSTRUIRE);
        await photo("changer");
        await page.locator('.haut [data-faire="retour"]').click();
        assert.equal(await page.locator("main .prochaine").getAttribute("data-valeur"), String(M.MONTRER), "le point bleu reste sur l'activité laissée en cours");
        await photo("changer-menu");
        await page.locator(`main [data-faire="activite"][data-valeur="${M.MONTRER}"]`).click();
        await page.locator('main .carte.ici[data-faire="porte"]').click();
        continue;
      }
      if (!vus.has(nom)) { vus.add(nom); await photo(nom); }
    } else if (e.ecran === "jeu" && e.porte === C.ECOUTE && !e.fete) { chemin.push({ menu: e.menu, activite: e.activite, porte: e.porte }); await photo("ecoute"); }
    // Entre deux évaluations, l'enfant s'arrête, revient par le menu, et retrouve celle qui l'attend.
    if (e.ecran === "resultat" && !vus.has("pause") && await page.locator('main.resultat [data-faire="maison"]').count()) {
      vus.add("pause");
      await photo("entre-deux-evaluations");
      await page.locator('main.resultat [data-faire="maison"]').click();
      await page.locator(`main [data-faire="menu"][data-valeur="${e.menu}"]`).click();
      await page.locator(`main [data-faire="activite"][data-valeur="${e.activite}"]`).click();
      await photo("reprendre");
      await page.locator('main .carte.ici[data-faire="evaluations"]').click();
      await photo("reprendre-evaluations");
      await page.locator("main .carte.ici").click();
      continue;
    }
    const orange = page.locator(e.ecran === "jeu" && !(await page.locator(".fete").count()) ? ".bas .action.suivant" : ".fete .principal, main.resultat .action.suivant").first();
    await orange.click({ timeout: 6000 });
  }
  throw new Error(`le bouton orange tourne en rond : ${JSON.stringify(chemin.slice(-5))}`);
}

function verifier(chemin, classe, palier) {
  const ou = `${M.CLASSES[classe].id} jusqu'à ${palier}`;
  const attendues = M.groupes(palier, classe).flatMap((menu) => M.activites(palier, menu, classe).map((activite) => ({ menu, activite })));
  assert.deepEqual(chemin.filter((x, i) => x.activite !== chemin[i - 1]?.activite).map(({ menu, activite }) => ({ menu, activite })), attendues, `${ou} : toutes les activités, dans l'ordre des menus`);
  for (const { activite } of attendues) {
    const la = chemin.filter((x) => x.activite === activite);
    for (const q of M.portes(classe, activite, palier)) assert.ok(la.some((x) => x.porte?.replace("-tete", "") === q.replace("-tete", "")), `${ou}, activité ${activite} : « ${q} » est sautée`);
    if (classe === 0) assert.ok(la.every((x) => !x.evaluation), `${ou} : pas d'évaluation sur le chemin de la grande section`);
    else for (const e of E.pour(classe, palier, activite)) assert.ok(la.some((x) => x.evaluation === e.id), `${ou} : l'évaluation ${e.id} est sautée`);
  }
}

// Les dés ratés le samedi : bravo quand même, pas de coche, les doigts ensuite. Le dimanche, ils attendent en haut du menu.
async function deuxJours(page, photo) {
  await page.locator('[data-faire="palier"][data-valeur="10"]').click();
  await page.locator('main [data-faire="menu"][data-valeur="compte"]').click();
  await page.locator(`main [data-faire="activite"][data-valeur="${M.MONTRER}"]`).click();
  await page.locator('main [data-faire="porte"][data-valeur="de"]').click();
  await page.evaluate(() => jeu.serie(4));
  await page.locator(".fete .principal").waitFor();
  assert.match(await page.locator(".fete p").innerText(), /On le refera un autre jour/);
  assert.equal(await page.locator(".fete .grande-coche").count(), 0, "raté : pas de grande coche");
  await photo("bravo-a-refaire");
  await page.locator(".fete .principal").click();
  assert.equal(await page.evaluate(() => jeu.etat.porte), "doigts", "la suite, sans insister");
  await page.evaluate(() => jeu.serie(0));
  await page.locator(".fete .grande-coche").waitFor();
  await photo("bravo-coche");
  await page.locator('.haut [data-faire="retour"], .fete [data-faire="retour"]').first().evaluate((b) => b.click());
  assert.equal(await page.locator("main .carte .arefaire").count(), 1, "la marque orange sur les dés");
  assert.equal(await page.locator("main .carte .valide").count(), 1, "la coche sur les doigts");
  await photo("portes-marque");
  await page.evaluate(() => { jeu.etat.ecran = "activites"; jeu.dessiner(); });
  assert.equal(await page.locator('[data-faire="refaireEtape"]').count(), 0, "pas le jour même");
  await page.evaluate(() => jeu.demain());
  await photo("lendemain-menu");
  await page.locator('[data-faire="refaireEtape"]').click();
  assert.equal(await page.evaluate(() => jeu.etat.porte), "de");
  await page.evaluate(() => jeu.serie(0));
  await page.locator(".fete .grande-coche").waitFor();
  await photo("lendemain-bravo");
  await page.locator(".fete .principal").click();
  assert.equal(await page.evaluate(() => jeu.etat.activite), M.CONSTRUIRE, "puis elle reprend la suite");
  await page.evaluate(() => { jeu.etat.ecran = "groupe"; jeu.etat.menu = "compte"; jeu.dessiner(); });
  assert.equal(await page.locator("main .numero.coche").count(), 1, "Doigts et dés a sa coche");
  await photo("lendemain-groupe");
}

module.exports = { RACINE, PAGE, TYPES, servir, parcourir, verifier };

if (require.main === module) (async () => {
  const { chromium } = require("playwright");
  const SORTIE = process.env.SORTIE || "";
  if (SORTIE) fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {});
  const essai = async (classe, palier, viewport, options) => {
    const ctx = await nav.newContext({ viewport, locale: "fr-FR" });
    const erreurs = [];
    await ctx.route("**/*", (route) => {
      const u = new URL(route.request().url());
      const f = path.join(RACINE, decodeURIComponent(u.pathname));
      if (u.hostname !== "mathsgo.re" || !f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: "" });
      return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: servir(f) });
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => erreurs.push(String(e)));
    await page.goto(PAGE);
    await page.locator(`[data-faire="classe"][data-valeur="${classe}"]`).click();
    const nom = `${M.CLASSES[classe].id}-${palier}-${viewport.width}`;
    if (options?.deuxJours) { await deuxJours(page, async (quoi) => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom}, ${quoi} : rien ne déborde`); if (SORTIE) await page.screenshot({ path: path.join(SORTIE, `${nom}-${quoi}.png`) }); }); assert.deepEqual(erreurs, []); await ctx.close(); console.log(`${nom} : une étape ratée revient le lendemain`); return; }
    const chemin = await parcourir(page, classe, palier, { ...options, photo: async (quoi) => {
      const boite = await page.evaluate(() => { const c = document.querySelector(".carton"); if (!c) return null; const r = c.getBoundingClientRect(); return [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom]; });
      if (boite) assert.ok(boite.every((x) => x >= 0), `${nom}, ${quoi} : le bravo tient dans l'écran (${boite})`);
      const sortis = await page.evaluate(() => [...document.querySelectorAll(".carton .action")].filter((b) => { const r = b.getBoundingClientRect(); return [...b.querySelectorAll("svg")].some((x) => { const s = x.getBoundingClientRect(); return s.left < r.left || s.right > r.right || s.top < r.top || s.bottom > r.bottom; }); }).map((b) => b.innerText));
      assert.deepEqual(sortis, [], `${nom}, ${quoi} : les dessins restent dans leur bouton`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom}, ${quoi} : rien ne déborde`);
      if (SORTIE) await page.screenshot({ path: path.join(SORTIE, `${nom}-${quoi}.png`) });
    } });
    verifier(chemin, classe, palier);
    assert.deepEqual(erreurs, []);
    await ctx.close();
    console.log(`${nom} : ${chemin.length} étapes au bouton orange`);
  };
  try {
    await Promise.all([
      essai(0, 5, { width: 1080, height: 810 }),
      essai(0, 5, { width: 390, height: 844 }),
      essai(0, 10, { width: 1080, height: 810 }),
      essai(0, 10, { width: 1080, height: 811 }, { deuxJours: true }),
      essai(0, 10, { width: 390, height: 844 }, { deuxJours: true }),
      essai(1, 10, { width: 810, height: 1080 }, { ratee: "ajoute", encoreA: `${M.MONTRER} de` }),
    ]);
  } finally { await nav.close(); }
  console.log("Mon boulier, le bouton orange : recette verte");
})().catch((e) => { console.error(e); process.exit(1); });
