// Défi calcul, lot « séries gardées et série corrigée » (23/12/2026) : la VRAIE
// page, sur une copie du VRAI serveur (PHP, SQLite).
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-series-gardees-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit.
//
// Ce que la recette regarde (aucune erreur de page, rien ne sort sur le côté) :
//   visiteur   « Je m'entraîne » : deux étoiles, 10 calculs, un faux → la bonne
//              réponse tout de suite, « Suivant » ; le bilan (score, erreurs) ;
//              « Une autre série » ; la progression rangée n'a pas bougé ;
//   gardées    « Garder cette série », son nom ; rechargée, elle est là ;
//              Projeter, Modifier (le même nom remplace), Enlever, Remettre ;
//   Noah       (code, onglet allumé) seulement ses étoiles gagnées, jamais de
//              série gardée ; sa progression au serveur n'a pas bougé.
"use strict";
const assert = require("node:assert/strict");
const path = require("path");
const playwright = require("playwright");
const {CLASSE, CORE, SORTIE, WEBKIT, servirLeSite, demarrer, phpPresent, ouvrirEleve} = require(path.join(__dirname, "defi-calcul-lot-evaluation-ecrans.cjs"));
const P = require(path.join(__dirname, "../outils/calcul_mental/defi_calcul_mon_parcours.js"));

const telephone = {width: 390, height: 844};
const ordinateur = {width: 1366, height: 657};
const net = t => String(t || "").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim();
const vu = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
const texte = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ""; }, sel).then(net);
const sansDebord = async (p, vp, quoi) => assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), vp.width, `${quoi} : rien ne sort sur le côté`);
const photo = async (p, nom, entiere = false) => { if (SORTIE) await p.screenshot({path: path.join(SORTIE, `gardees-${nom}.png`), fullPage: entiere}); };
const bouton = (p, dans, mot) => p.locator(`${dans} button`, {hasText: mot}).first();

async function ouvrirVisiteur(nav, site, vp) {
  const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2, hasTouch: vp.width <= 620, isMobile: !WEBKIT && vp.width <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.route("https://suivi.mathsgo.re/**", r => r.abort().catch(() => {}));
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(String(e)));
  const charger = async () => { await p.goto(site + "/outils/calcul_mental/defi_calcul_modules.html?test"); await p.waitForFunction(() => !document.getElementById("ecran-carte").classList.contains("en-attente"), null, {timeout: 60000}); await p.waitForTimeout(300); };
  await charger();
  return {p, ctx, erreurs, charger, pause: ms => p.waitForTimeout(ms)};
}

// Un calcul : juste, ou « Je ne sais pas ».
async function repondre(p, pause, juste) {
  const c = await p.evaluate(() => { const K = window.MATHSGO_DEFI_CALCUL_CORE; const c = window.__MATHSGO_DEFI_CALCUL_TEST__.calcul(); return c ? {ecrit: K.ecrireReponse(c, c.reponse), rang: c.choix ? c.choix.indexOf(c.reponse) : -1} : null; });
  assert.ok(c, "un calcul est posé");
  if (!juste) { await p.click("#skip"); await pause(900); return; }
  if (c.rang >= 0) await p.evaluate(i => document.querySelectorAll(".dc-choix-case")[i].click(), c.rang);
  else await p.keyboard.type(String(c.ecrit).replace(/[\s\u00a0\u202f]/g, "").replace(/−/g, "-"));
  await pause(60);
  await p.keyboard.press("Enter");
  await pause(1100);
}

async function jouerLaSerie(p, pause, vp, nom) {
  assert.match(await texte(p, "#question-count"), /^Calcul 1 sur 10/);
  assert.equal(await texte(p, "#game-menu"), "Séries", `${nom} : la flèche ramène aux séries`);
  assert.equal(await vu(p, "#nom-etoile"), true, `${nom} : le nom de l'étoile au-dessus du calcul`);
  await photo(p, `${nom}-calcul-${vp.width}`);
  await repondre(p, pause, true);
  assert.match(await texte(p, "#question-count"), /^Calcul 2 sur 10/, `${nom} : juste, on avance tout seul`);
  await repondre(p, pause, false);
  assert.match(await texte(p, "#question-count"), /^Calcul 2 sur 10/, `${nom} : faux, la correction reste`);
  assert.match(await texte(p, "#question-card"), /Suivant$/, `${nom} : la correction, puis « Suivant »`);
  await sansDebord(p, vp, `${nom}, la correction`);
  await photo(p, `${nom}-correction-${vp.width}`);
  await p.click("#validate");
  await pause(300);
  for (let i = 2; i < 10; i += 1) await repondre(p, pause, true);
  await pause(500);
  assert.match(await texte(p, "#result-suite"), /^9 \/ 10 Série terminée Ton erreur .*La bonne réponse : .*Une autre série Terminer$/, `${nom} : le bilan`);
  await sansDebord(p, vp, `${nom}, le bilan`);
  await photo(p, `${nom}-bilan-${vp.width}`);
}

const principal = async () => {
  if (!phpPresent()) { console.log("Lot « séries gardées » : PHP absent sur ce poste — la recette n'est pas jouée ici."); return; }
  const site = await servirLeSite();
  const origine = `http://127.0.0.1:${site.address().port}`;
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch();
  let s = null;
  try {
    for (const vp of [telephone, ordinateur]) {
      const v = await ouvrirVisiteur(nav, origine, vp);
      const p = v.p;
      const range = () => p.evaluate(cle => localStorage.getItem(cle), P.CLE_STOCKAGE);
      const avant = await range();
      await p.click("#onglet-series");
      await v.pause(200);
      assert.equal(await texte(p, "#series-moi"), "✏️ Je m’entraîne Je choisis mes étoiles La correction après chaque calcul ›");
      await sansDebord(p, vp, "Séries");
      await photo(p, `visiteur-series-${vp.width}`);
      await p.click("#series-entrainer");
      await v.pause(200);
      assert.equal(await p.locator("#pj-etage option").count(), CORE.PALIERS.length, "visiteur : toutes les ceintures");
      assert.equal(await vu(p, "#pj-secondes"), false, "pas de minuteur pour l'élève");
      assert.equal(await vu(p, "#pj-garder"), false);
      await p.selectOption("#pj-etage", "6");
      for (const i of [0, 3]) await p.locator(".pj-ligne button[data-cle]").nth(i).click();
      await sansDebord(p, vp, "Je m'entraîne, le choix");
      await photo(p, `visiteur-choix-${vp.width}`, true);
      assert.equal(await texte(p, "#pj-lancer"), "Je commence · 10 calculs");
      await p.click("#pj-lancer");
      await v.pause(500);
      await jouerLaSerie(p, v.pause, vp, "visiteur");
      await bouton(p, "#result-suite", "Une autre série").click();
      await v.pause(400);
      assert.match(await texte(p, "#question-count"), /^Calcul 1 sur 10/, "une autre série, tout de suite");
      await p.click("#game-menu");
      await v.pause(300);
      assert.equal(await vu(p, "#carte-series"), true, "arrêtée : on revient dans « Séries »");
      assert.equal(await range(), avant, "rien n'est noté dans la progression");

      // ----- Les séries gardées -----
      await p.click("#onglet-series");
      await v.pause(200);
      if (!await vu(p, "#series-projeter")) { await p.click("#onglet-series"); await v.pause(200); }
      await p.click("#series-projeter");
      await v.pause(200);
      assert.equal(await vu(p, "#pj-gardees"), false, "rien de gardé au départ");
      assert.equal(await p.locator("#pj-garder").isDisabled(), true);
      for (const [etage, combien, nom] of [["2", 4, "CE1 lundi"], ["6", 3, ""]]) {
        if (await vu(p, "#pj-vider")) await p.click("#pj-vider");
        await p.selectOption("#pj-etage", etage);
        for (let i = 0; i < combien; i += 1) await p.locator(".pj-ligne button[data-cle]").nth(i).click();
        await p.click("#pj-garder");
        if (nom) await p.fill("#pj-nom", nom); else assert.equal(net(await p.inputValue("#pj-nom")), "6e · 3 étoiles", "un nom proposé");
        if (!nom) await photo(p, `garder-nom-${vp.width}`, true);
        if (!nom) {
          await p.fill("#pj-nom", "CE1 lundi");
          await p.keyboard.press("Enter");
          assert.match(await texte(p, ".pj-garder-nom"), /Une série porte déjà ce nom/, "un nom déjà pris n'écrase rien");
          await p.fill("#pj-nom", "6e · 3 étoiles");
        }
        await p.keyboard.press("Enter");
        await v.pause(150);
        assert.match(await texte(p, ".pj-garde-dit"), /^Gardée sur cet ordinateur : « .+ »\.$/);
      }
      await v.charger();
      await p.click("#onglet-series");
      await p.click("#series-projeter");
      await v.pause(200);
      const gestes = "Projeter Modifier Enlever";
      assert.equal(await texte(p, "#pj-gardees"), `6e · 3 étoiles 3 étoiles · 20 calculs · sans minuteur ${gestes} CE1 lundi 4 étoiles · 20 calculs · sans minuteur ${gestes}`, "rechargée : les deux séries");
      await sansDebord(p, vp, "Projeter, les séries gardées");
      await photo(p, `gardees-${vp.width}`);
      await bouton(p, ".pj-gardee:nth-child(2)", "Projeter").click();
      await v.pause(400);
      assert.match(await texte(p, ".dcp-haut"), /Calcul 1 sur 20 Quitter le tableau$/, "projetée d'un geste");
      await p.click("#dcp-quitter");
      await v.pause(200);
      await bouton(p, ".pj-gardee:nth-child(2)", "Modifier").click();
      await v.pause(200);
      assert.match(await texte(p, "#pj-cochees"), /^4 étoiles cochées/);
      await p.click('#pj-calculs button[data-valeur="10"]');
      await p.click("#pj-garder");
      assert.equal(await p.inputValue("#pj-nom"), "CE1 lundi");
      await p.keyboard.press("Enter");
      await v.pause(150);
      assert.match(await texte(p, "#pj-gardees"), /CE1 lundi 4 étoiles · 10 calculs/, "le même nom remplace");
      assert.equal(await p.locator(".pj-gardee").count(), 2);
      await bouton(p, ".pj-gardee:nth-child(1)", "Enlever").click();
      await v.pause(150);
      assert.match(await texte(p, "#pj-gardees"), /^« 6e · 3 étoiles » est enlevée\. Remettre CE1 lundi/);
      await bouton(p, "#pj-gardees", "Remettre").click();
      await v.pause(150);
      assert.match(await texte(p, "#pj-gardees"), /^6e · 3 étoiles 3 étoiles/, "remise à sa place");
      assert.deepEqual(v.erreurs, [], "visiteur : aucune erreur de page");
      await v.ctx.close();
    }

    // ----- L'élève à code -----
    s = await demarrer(Object.fromEntries(Object.entries(CLASSE).map(([n, e]) => [n, e.parcours])), origine);
    await s.api({action: "classes.modifier", classe_id: s.classe, reglages: {"defi-calcul": {point: 1}}}, await s.connexion());
    for (const vp of [telephone, ordinateur]) {
      const el = await ouvrirEleve(nav, origine, s, "Noah", vp);
      const pause = async ms => { await el.p.clock.runFor(ms); await el.p.waitForTimeout(40); };
      for (let i = 0; i < 40 && !await vu(el.p, "#dc-onglets"); i += 1) await pause(500);
      const etoiles = () => el.p.evaluate(() => { const p = JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => /parcours/.test(k))))); return JSON.stringify(p); });
      const avant = await etoiles();
      const auServeur = () => JSON.stringify(s.lire(`SELECT revision, donnees FROM progressions WHERE eleve_id = ${s.eleves["Noah"].id}`));
      const serveurAvant = auServeur();
      await el.p.click("#onglet-series");
      await pause(600);
      assert.equal(await vu(el.p, "#series-classe"), false, "Noah : jamais « Pour la classe »");
      await photo(el.p, `noah-series-${vp.width}`);
      await el.p.click("#series-entrainer");
      await pause(200);
      assert.equal(await el.p.locator("#pj-etage option").count(), 3, "Noah : seulement ses ceintures commencées (CP, CE1, CE2)");
      const gagnees = CLASSE["Noah"].gagnees;
      const offertes = await el.p.evaluate(() => [...document.querySelectorAll(".pj-ligne button[data-cle]")].map(b => b.dataset.cle));
      assert.ok(offertes.length && offertes.every(cle => gagnees.has(cle)), "Noah : seulement ses étoiles gagnées");
      assert.equal(await vu(el.p, "#pj-gardees") || await vu(el.p, "#pj-garder"), false, "Noah : pas de série gardée");
      for (const i of [0, 4]) await el.p.locator(".pj-ligne button[data-cle]").nth(i).click();
      await sansDebord(el.p, vp, "Noah, le choix");
      await photo(el.p, `noah-choix-${vp.width}`, true);
      await el.p.click("#pj-lancer");
      for (let i = 0; i < 20 && !await vu(el.p, "#play"); i += 1) await pause(200);
      await jouerLaSerie(el.p, pause, vp, "noah");
      await bouton(el.p, "#result-suite", "Terminer").click();
      await pause(600);
      assert.equal(await vu(el.p, "#carte-series"), true, "Noah : « Terminer » ramène à « Séries »");
      assert.equal(await etoiles(), avant, "Noah : sa progression n'a pas bougé");
      assert.equal(auServeur(), serveurAvant, "Noah : au serveur non plus");
      assert.deepEqual(el.erreurs, [], "Noah : aucune erreur de page");
      await el.ctx.close();
    }
    console.log(`Lot « séries gardées » : recette réussie${WEBKIT ? " (Safari)" : ""}.`);
  } finally {
    await nav.close();
    if (s && s.arreter) s.arreter();
    site.close();
  }
};
principal().catch(e => { console.error(e); process.exit(1); });
