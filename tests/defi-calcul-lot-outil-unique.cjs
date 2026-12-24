// Défi calcul, lot « un seul outil » (19/12/2026, planche U-v1 validée par
// Gwenaël) : « Je choisis les étoiles », pour toute la classe ou quelques
// élèves, « Faire travailler ce groupe », et chez l'élève « Ton professeur te
// demande » avec « Tes scores ». Toute la chaîne au navigateur, sur une copie
// du VRAI serveur (PHP, SQLite), avec les outils de la recette du lot 3.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-outil-unique.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit.
//
//   choisir    deux étoiles de 4e cochées, 10 calculs : « donc 5 calculs par étoile » ;
//   groupe     « Quelques élèves » (Noah, Tom) : deux listes sur le serveur, Inès ne voit rien ;
//   élève      « Ton professeur te demande · 2 étoiles · 10 calculs », les deux étoiles dans
//              l'encadré ; 10 calculs posés, 5 par étoile ; « Tes scores sur 10 » ;
//   classe     les mêmes étoiles pour toute la classe, lancées en évaluation tout de suite ;
//   besoin     après la fermeture, « Faire travailler ce groupe » remplit tout : l'étoile
//              ratée, les élèves qui l'ont ratée ; chacun reçoit ce qu'il a raté.

"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const playwright = require("playwright");
const {CLASSE, CORE, SORTIE, WEBKIT, net, servirLeSite, demarrer, phpPresent, ouvrirEleve} = require("./defi-calcul-lot-evaluation-ecrans.cjs");

(async () => {
  if (!phpPresent()) { console.log("Lot « un seul outil » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const site = await servirLeSite();
  const origine = `http://127.0.0.1:${site.address().port}`;
  const s = await demarrer(Object.fromEntries(Object.entries(CLASSE).map(([prenom, e]) => [prenom, e.parcours])), origine);
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  // Deux étoiles de 4e, de la même ligne de la carte.
  const ligne4e = CORE.carte().lignes.find(l => l.etage === 8 && l.cles.length >= 2);
  const [E1, E2] = ligne4e.cles;
  try {
    const vp = {width: 1366, height: 657};
    const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
    await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
    const page = await ctx.newPage();
    const erreurs = [];
    page.on("pageerror", e => erreurs.push(String(e)));
    await page.goto(s.url + "/prof/index.php");
    await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 4, null, {timeout: 60000});
    await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
    await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && !document.getElementById("dc-eval").hidden, null, {timeout: 60000});
    await page.waitForTimeout(800);
    const carte = async () => net(await page.evaluate(() => document.getElementById("dc-eval").innerText));
    const cours = async () => net(await page.evaluate(() => document.getElementById("dc-eval-cours").innerText));
    const attendreCours = async (motif, quoi) => {
      for (let i = 0; i < 40; i += 1) { if (motif.test(await cours())) return; await page.waitForTimeout(500); }
      assert.fail(`professeur : ${quoi} (« ${(await cours()).slice(0, 500)} »)`);
    };
    const sansDebord = async quoi => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, `professeur, ${quoi} : rien ne sort sur le côté`);
    const photo = async nom => {
      if (!SORTIE) return;
      const haut = await page.evaluate(() => Math.ceil(document.getElementById("dc-eval").getBoundingClientRect().height));
      await page.setViewportSize({width: vp.width, height: Math.max(vp.height, haut + 130)});
      await page.evaluate(() => { document.getElementById("dc-eval").scrollIntoView({block: "start"}); window.scrollBy(0, -90); });
      await page.waitForTimeout(200);
      const boite = await page.evaluate(() => { const r = document.getElementById("dc-eval").getBoundingClientRect(); return {x: Math.max(0, r.x - 8), y: Math.max(0, r.y - 8), width: r.width + 16, height: r.height + 16}; });
      await page.screenshot({path: path.join(SORTIE, `outil-unique-${nom}.png`), clip: boite});
      await page.setViewportSize(vp);
    };
    const geste = async (bouton, question) => {
      await page.click(bouton);
      await page.waitForFunction(() => document.getElementById("boite-texte").textContent.length > 0 && document.getElementById("boite-oui").getClientRects().length > 0, null, {timeout: 10000});
      assert.match(net(await page.evaluate(() => document.getElementById("boite-texte").innerText)), question, `la question de ${bouton}`);
      await page.click("#boite-oui");
    };

    // ----- choisir : deux étoiles de 4e, 10 calculs -----
    await page.evaluate(() => { const c = document.getElementById("dc-eval"); c.open = true; c.dispatchEvent(new Event("toggle")); });
    await page.waitForFunction(() => Boolean(document.getElementById("dcv-ouvrir-entrainement")), null, {timeout: 20000});
    await page.click('#dc-eval .dc-paliers-choix button[data-liste="choix"]');
    await page.waitForFunction(() => Boolean(document.getElementById("dcx-etage")), null, {timeout: 10000});
    assert.match(await carte(), /Aucune étoile cochée pour l’instant\..*Rien à ouvrir : coche au moins une étoile\./, "rien de coché : rien à ouvrir");
    assert.equal(await page.evaluate(() => document.getElementById("dcv-ouvrir-entrainement").disabled), true);
    await page.selectOption("#dcx-etage", "8");
    await page.click(`.dcx-ligne button[data-cle="${E1}"]`);
    await page.click(`.dcx-ligne button[data-cle="${E2}"]`);
    assert.match(await carte(), /2 étoiles cochées : .*\(4e\).*calculs par passage · 2 étoiles cochées, donc 5 calculs par étoile/, "deux étoiles, cinq calculs chacune");
    // Une étoile cochée dans une autre ceinture reste cochée.
    await page.selectOption("#dcx-etage", "1");
    assert.match(await carte(), /2 étoiles cochées/, "changer de ceinture ne décoche rien");
    await page.selectOption("#dcx-etage", "8");
    await sansDebord("je choisis les étoiles");
    await photo("1-prof-je-choisis");

    // ----- groupe : Noah et Tom seulement -----
    await page.click('#dc-eval .dc-paliers-choix button[data-pour="quelques"]');
    assert.match(await carte(), /Coche les élèves concernés\..*Rien à ouvrir : coche au moins un élève\./, "personne de coché : rien à ouvrir");
    for (const prenom of ["Noah", "Tom"]) await page.check(`.dcx-eleves input[data-eleve="${s.eleves[prenom].id}"]`);
    assert.match(await carte(), /2 élèves cochés\. Les autres ne voient rien de plus dans Défi calcul\./);
    await photo("2-prof-quelques-eleves");
    await geste("#dcv-ouvrir-entrainement", /^Donner à travailler à 2 élèves de la 405 \?.*Seuls les élèves cochés le voient\./);
    await attendreCours(/Donné à travailler Ton professeur te demande 10 calculs · des étoiles choisies pour 2 élèves/, "l'entraînement du groupe est ouvert");
    const texteCours = await cours();
    assert.match(texteCours, /0 élève sur 2/, "deux élèves concernés");
    assert.match(texteCours, /Noah aucun entraînement 2 étoiles/);
    assert.doesNotMatch(texteCours, /Inès|Zoé/, "les autres élèves ne sont pas montrés");
    const lignes = s.lire("SELECT e.prenom, l.liste FROM evaluations_calcul_eleves l JOIN eleves e ON e.id = l.eleve_id ORDER BY e.prenom");
    assert.deepEqual(lignes.map(l => [l.prenom, JSON.parse(l.liste).slice().sort()]), [["Noah", [E1, E2].sort()], ["Tom", [E1, E2].sort()]], "deux listes sur le serveur, les deux étoiles cochées");
    assert.equal(JSON.parse(s.lire("SELECT reglage FROM evaluations_calcul")[0].reglage).choix, true, "le réglage dit « choix »");
    await photo("3-prof-entrainement-groupe");

    // ----- élève : Noah voit ce que son professeur demande, Inès rien -----
    const noah = await ouvrirEleve(nav, origine, s, "Noah", {width: 390, height: 664});
    const e1 = await noah.attendre(/Ton professeur te demande/, "l'encadré de Noah");
    assert.match(e1.texte, /Ton professeur te demande Entraînement ouvert 2 étoiles · 10 calculs · autant de fois que tu veux\./, "ce qui est demandé, en une ligne");
    assert.equal(await noah.p.evaluate(() => document.querySelectorAll("#carte-evaluation .ev-dans-carte .ev-etoile").length), 2, "les deux étoiles sont dans l'encadré");
    assert.equal(await noah.p.evaluate(() => document.documentElement.scrollWidth), 390, "Noah : rien ne sort sur le côté");
    await noah.photo("4-eleve-encadre");
    const ines = await ouvrirEleve(nav, origine, s, "Inès", {width: 390, height: 664});
    await ines.attendre(null, "Inès n'est pas du groupe : pas d'encadré");
    assert.equal(await noah.passer(n => n !== 3), 10, "dix calculs posés pour deux étoiles");
    const idNoah = s.eleves["Noah"].id;
    const posees = s.lire(`SELECT r.cle, count(*) n FROM evaluations_calcul_reponses r JOIN evaluations_calcul_passages p ON p.id = r.passage_id WHERE p.eleve_id = ${idNoah} GROUP BY r.cle ORDER BY r.cle`);
    assert.deepEqual(posees.map(x => [x.cle, Number(x.n)]), [E1, E2].sort().map(cle => [cle, 5]), "cinq calculs par étoile");
    await noah.p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => x.getClientRects().length && /^Continuer|^La carte|^Retour/.test(x.textContent.trim())); if (b) b.click(); });
    await noah.recharger();
    const e2 = await noah.attendre(/Tes scores sur 10/, "les scores de Noah");
    assert.match(e2.texte, /\d sur 5 la dernière fois .*\d sur 5 la dernière fois .*Tes scores sur 10 9 Je m’entraîne/, "son dernier entraînement, sous chaque étoile, et ses scores");
    await noah.photo("5-eleve-tes-scores");
    await attendreCours(/1 élève sur 2 s’est entraîné.*Noah 1 entraînement 9 sur 10/, "chez le professeur : le score de Noah");

    // ----- classe : les mêmes étoiles pour tous, en évaluation tout de suite -----
    await geste("#dcv-fermer", /^Fermer l’entraînement, sans évaluation \?/);
    await page.waitForFunction(() => Boolean(document.getElementById("dcv-ouvrir-officielle")), null, {timeout: 20000});
    assert.equal(await page.evaluate(() => document.querySelector('#dc-eval button[data-liste="choix"]').getAttribute("aria-pressed")), "true", "le choix est resté");
    assert.match(await carte(), /2 étoiles cochées/, "les étoiles sont restées cochées");
    await page.click('#dc-eval .dc-paliers-choix button[data-pour="classe"]');
    await geste("#dcv-ouvrir-officielle", /^Lancer l’évaluation pour la 405 tout de suite, sans entraînement \?/);
    await attendreCours(/Évaluation lancée Ton professeur te demande 10 calculs · 2 étoiles choisies pour toute la classe/, "l'évaluation de la classe est lancée");
    assert.equal(await page.evaluate(() => document.querySelectorAll("#dcv-choisies a").length), 2, "les deux étoiles choisies s'ouvrent");
    await noah.attendre(/Ton professeur vient de la lancer/, "Noah voit l'évaluation");
    assert.equal(await noah.passer(n => n >= 3), 10, "Noah : dix calculs");
    await ines.attendre(/Ton professeur vient de la lancer/, "Inès aussi, cette fois");
    assert.equal(await ines.passer(() => true), 10, "Inès : dix calculs");
    await geste("#dcv-fermer", /^Fermer l’évaluation maintenant \?/);
    await page.waitForFunction(() => Boolean(document.getElementById("dcv-resultats-voir")) && Boolean(document.getElementById("dcv-ouvrir-entrainement")), null, {timeout: 20000});

    // ----- besoin : « Faire travailler ce groupe » -----
    await page.click("#dcv-resultats-voir");
    await page.waitForFunction(() => document.querySelectorAll('.dcv-groupes button[data-geste="travailler"]').length > 0, null, {timeout: 20000});
    const ratees = s.lire(`SELECT DISTINCT r.cle FROM evaluations_calcul_reponses r JOIN evaluations_calcul_passages p ON p.id = r.passage_id WHERE p.eleve_id = ${idNoah} AND p.rang = 0 AND r.juste = 0`).map(x => x.cle).sort();
    assert.ok(ratees.length >= 1, "Noah a raté au moins une étoile");
    await photo("6-prof-groupes-de-besoin");
    await page.click(`.dcv-groupes li[data-cle="${ratees[0]}"] button[data-geste="travailler"]`);
    await page.waitForFunction(() => Boolean(document.getElementById("dcx-selon")), null, {timeout: 10000});
    assert.equal(await page.evaluate(() => document.querySelector('#dc-eval button[data-pour="quelques"]').getAttribute("aria-pressed")), "true", "« Quelques élèves » est choisi");
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll(".dcx-eleves input:checked")].map(x => Number(x.dataset.eleve))), [idNoah], "Noah est coché, lui seul");
    assert.match(await carte(), /1 étoile cochée : /, "l'étoile ratée est cochée");
    // Le professeur coche aussi l'autre étoile : Noah ne reçoit que ce qu'il a raté.
    for (const cle of [E1, E2]) if (cle !== ratees[0]) await page.click(`.dcx-ligne button[data-cle="${cle}"]`);
    await photo("7-prof-faire-travailler");
    await geste("#dcv-ouvrir-entrainement", /^Donner à travailler à 1 élève de la 405 \?/);
    await attendreCours(/Donné à travailler.*des étoiles choisies pour 1 élève/, "le groupe de besoin travaille");
    const recue = JSON.parse(s.lire(`SELECT l.liste FROM evaluations_calcul_eleves l JOIN evaluations_calcul e ON e.id = l.evaluation_id WHERE e.etat = 'entrainement' AND l.eleve_id = ${idNoah}`)[0].liste).sort();
    assert.deepEqual(recue, ratees, "Noah reçoit les étoiles qu'il a ratées, pas les autres");
    await noah.recharger();
    const e3 = await noah.attendre(/Ton professeur te demande/, "Noah voit son travail");
    assert.match(e3.texte, new RegExp(`${ratees.length} étoile${ratees.length > 1 ? "s" : ""} · 10 calculs`));
    await ines.recharger();
    await ines.attendre(null, "Inès n'a rien raté : pas d'encadré");
    await sansDebord("à la fin");

    assert.deepEqual(erreurs, [], "professeur : aucune erreur de page");
    assert.deepEqual(noah.erreurs.concat(ines.erreurs), [], "élèves : aucune erreur de page");
    assert.deepEqual(noah.refus.concat(ines.refus), [], "élèves : aucun envoi refusé");
    console.log(`Lot « un seul outil » (${WEBKIT ? "Safari" : "Chrome"}) : toute la chaîne est verte — choisir les étoiles, quelques élèves, dix calculs pour deux étoiles, « Tes scores », toute la classe, « Faire travailler ce groupe ».`);
  } finally {
    await nav.close();
    s.arreter();
    site.close();
  }
})().catch(erreur => { console.error(erreur); process.exitCode = 1; });
