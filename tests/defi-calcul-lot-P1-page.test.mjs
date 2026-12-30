// Défi calcul, lot P1 « tout ouvert » (refait, passe 2, 27/11/2026) : la
// page de l'élève, la feuille de style et le noyau, lus tels qu'ils sont
// (sans navigateur), plus le noyau joué (la sorte d'un calcul). Les écrans
// eux-mêmes sont joués au navigateur par tests/defi-calcul-lot-P1-ecrans.cjs ;
// le moteur et les données par defi-calcul-lot-P1-moteur et -donnees.
// Décisions : carte-et-cles\P1\defi-calcul-parcours-DECISIONS-26-11.md, § 8
// à 11 (planches P1-1, 2, 3, 5, 6, 7, 8, 9, options A).
//
//  1. la carte : sous chaque ceinture, « gagnée » ou « 17/33 » ; plus de
//     « Tente toute la ceinture » (bandeau, série, bilan, seuil) ; plus de
//     ceinture vide d'un étage fermé ;
//  2. la carte à l'ordinateur : les lignes ont la hauteur de l'étage le plus
//     haut (le même cadre, « Continuer » à la même place sur tous les
//     onglets) ; au téléphone, rien ;
//  3. l'accueil : « Aujourd'hui : la ligne … », les mots courts soudés ;
//     « Avant : tes N calculs du jour. » avec le vrai nombre, rien quand il
//     n'y en a pas ;
//  4. le panneau : « Plus facile » après un « Je tente » raté aujourd'hui ;
//  5. le bilan d'un « Je tente » réussi : « dans une semaine » quand le
//     moteur dit « du premier coup », sinon « demain » ;
//  6. le bilan d'un « Je tente » raté : « Continuer » d'abord, « J'apprends »
//     à côté, « Ensuite : … (plus facile) », la phrase quand il descend ; les
//     erreurs corrigées au bilan ;
//  7. « Séance terminée » en lignes ;
//  8. l'écran « Ceinture … ! » : sans « … s'ouvre » ; « Tu as fini Défi
//     calcul ! » quand toutes les ceintures sont gagnées ;
//  9. « Comment ça marche ? » : le texte choisi le 27/11 ;
// 10. Mes calculs du jour : la sorte (le noyau la numérote, la page la donne
//     au moteur), le 2e calcul de la même sorte, le retour suivant par la
//     sorte ratée, plus d'exemple au premier retour ;
// 11. les adresses de cache neuves, les copies du professeur.
// Ces tests ont été sabotés un par un (P1\refait\outils\sabotages-P1.py,
// « page ») : chaque sabotage en rougit au moins un.

import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const PAGE = lire("../outils/calcul_mental/defi_calcul_modules.html");
const CSS = lire("../outils/calcul_mental/defi_calcul.css");
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const plat = t => t.replace(/&nbsp;/g, " ").replace(/[\u00a0\u202f]/g, " ");
const JOUR = "2026-11-27";

// Le corps d'une fonction de la page (de « function nom( » à la suivante).
const corps = nom => {
  const debut = PAGE.indexOf(`function ${nom}(`);
  assert.ok(debut >= 0, `la page a ${nom}`);
  const suite = PAGE.slice(debut + 10).search(/\n {6}(?:async )?function |\n {6}const [A-Za-z_]+ = /);
  return PAGE.slice(debut, suite < 0 ? undefined : debut + 10 + suite);
};
// Les niveaux construits.
const NIVEAUX = CORE.MODULES.filter(m => m.construit).flatMap(m => m.niveaux.map(n => `${m.id}-${n.n}`));

test("1. la carte : « gagnée » ou « 17/33 » sous chaque ceinture ; plus de « Tente toute la ceinture » ni d'étage fermé", () => {
  const carte = corps("renderCarte");
  assert.ok(carte.includes('mot.textContent = e.ceinture ? "gagnée" : `${e.etoiles}/${e.total}`;'), "le compte sous la ceinture");
  assert.ok(!/"en cours"|: "fermée"/.test(carte), "plus de « en cours » ni de « fermée » sous les ceintures");
  for (const parti of ["carte-tente", "lancerTestCeinture", "renderBilanCeinture", "calculsDuTestDeCeinture", "appliquerTestCeinture", "SEUILS.ceinture.", "Tu sais déjà tout ça", "Toute la ceinture"]) {
    assert.ok(!PAGE.includes(parti), `${parti} : parti de la page`);
  }
  assert.ok(!/genre === "ceinture"|genre: "ceinture"/.test(PAGE), "plus de série « ceinture »");
  assert.ok(!/\.ck-tente/.test(CSS), "la règle du bandeau est partie de la feuille");
  const ceinture = corps("ceintureDeLEtage");
  assert.ok(!ceinture.includes("vide: true"), "plus de ceinture vide d'un étage fermé");
  assert.ok(!/\.ouvert\b/.test(ceinture), "la ceinture ne lit plus « ouvert »");
});

test("2. la carte à l'ordinateur : les lignes à la hauteur de l'étage le plus haut ; rien au téléphone", () => {
  const poser = corps("poserLignes");
  assert.ok(poser.includes('zone.style.minHeight = "";'), "la hauteur est remise à zéro à chaque fois");
  assert.ok(poser.includes("window.innerWidth > ECHELLE.telephone"), "hors téléphone seulement");
  // (Lot correctif 28-11 : la hauteur exacte, arrondie au-dessus, et l'étage le plus haut retenu —
  // l'échelle se cherche avec lui.)
  assert.ok(/carte\.etages\.forEach\(e => \{\s*zone\.replaceChildren\(\.\.\.lignesDe\(e\)\);[\s\S]*?const h = zone\.getBoundingClientRect\(\)\.height/.test(poser), "chaque étage mesuré");
  // (Lot « évaluation, les écrans » : l'encadré de l'évaluation, quand il est là, prend sa place dans cette hauteur.)
  assert.ok(poser.includes("zone.style.minHeight = `${Math.max(0, Math.ceil(haute - placeDeLEvaluation(zone)))}px`;"), "la plus grande hauteur gardée");
  assert.ok(/if \(haute > 0\) zone\.style\.minHeight = `\$\{Math\.max\(0, Math\.ceil\(haute - placeDeLEvaluation\(zone\)\)\)\}px`;\s*\}\s*zone\.replaceChildren\(\.\.\.lignesDe\(etage\)\);\s*\}/.test(poser), "l'étage affiché posé en dernier");
  assert.ok(corps("renderCarte").includes("poserLignes(carte, etage, lignesDe);"));
  // Les lignes restent serrées en haut : la place en trop est dessous.
  assert.match(CSS, /\.ck-lignes \{ display: grid; align-content: start;/);
});

test("3. l'accueil : « Aujourd'hui : la ligne … », les mots courts soudés ; « Avant : tes N calculs du jour. »", () => {
  const but = corps("texteBut");
  // (Lot « écrans de la séance », planche E1 : « une étoile de la ligne … », sans case.)
  assert.ok(but.includes("soude(`Aujourd’hui : une étoile de la ligne ${soudeCourts(but.ligne)}`)"));
  assert.ok(!PAGE.includes("Aujourd’hui : l’étoile"), "plus « l'étoile … »");
  // La soudure des mots courts, jouée.
  const m = PAGE.match(/const soudeCourts = texte => (String\(texte\)\.replace\([^\n]*\));/);
  assert.ok(m, "soudeCourts");
  const soudeCourts = new Function("texte", `return ${m[1]};`);
  assert.equal(soudeCourts("Décimaux : + et −"), "Décimaux : + et −");
  assert.equal(soudeCourts("Jusqu’à 20"), "Jusqu’à 20");
  assert.equal(soudeCourts("Doubles et moitiés"), "Doubles et moitiés");
  // « Avant : … » : le vrai nombre, rien quand il n'y en a pas. (Lot « l'accueil,
  // c'est la carte » : il est sous « Commencer » ; le but du jour au-dessus.)
  const accueil = corps("renderCarte");
  assert.ok(accueil.includes('petit.textContent = s.obligatoire ? texteAvant(s.obligatoire) : "Mes calculs du jour";'));
  assert.ok(accueil.includes('ecrireBut($("acc-but-texte"), s.but);'));
  // (Lot « les retours » : « Avant : tes calculs du jour, 4 minutes environ. » — tests/defi-calcul-lot-retours.test.mjs.)
  // Le but rendu par le moteur porte le nom de la ligne ; un élève neuf (tout
  // gagné du premier coup, la première semaine) n'a aucun calcul du jour.
  let p = P.creerParcours();
  const s0 = P.etatSeance(p, CARTE, {aujourdhui: JOUR});
  assert.equal(s0.but.ligne, "Jusqu’à 20");
  const six = Array.from({length: 12}, () => ({juste: true, ms: 1500})); // (lot V1 : jusqu'à 12 calculs)
  for (let jour = 0; jour < 6; jour += 1) {
    const J = P.ajouterJours(JOUR, jour);
    for (let k = 0; k < 4; k += 1) {
      const c = P.etatSeance(p, CARTE, {aujourdhui: J}).continuer;
      if (c.type !== "etoile") break;
      p = P.appliquerTentative(p, {module: c.module, niveau: c.niveau, reponses: six}, {aujourdhui: J, carte: CARTE}).parcours;
    }
    assert.equal(P.etatSeance(p, CARTE, {aujourdhui: P.ajouterJours(J, 1)}).obligatoire, 0, `jour ${jour + 2} : aucun calcul du jour`);
  }
});

test("4. le panneau : « Plus facile » après un « Je tente » raté, avec le nom de l'étoile, sur sa rangée sous « Je tente » et « J'apprends » (lot correctif du 29/11) ; il ouvre son panneau", () => {
  const panneau = corps("ouvrirPanneau");
  assert.ok(panneau.includes("const facile = e.rate ? PARCOURS.plusFacile(parcours, CARTE, id, n, optionsSeance()) : null;"));
  // (Lot V1 : sous « Je tente », le compte de l'étoile.)
  // (Lot V2 : pour une base des tables, « J'apprends » ouvre Défi tables — apprendsDe.)
  assert.ok(panneau.includes('const lesDeux = () => grandsBoutons([["Je tente", boutonTente(id, n), "primary", tente, "tente"], [texteApprends, petitApprends, "secondary", actionApprends, "apprends"]]);'), "les deux ensemble");
  assert.equal((panneau.match(/corps\.push\(lesDeux\(\)\);/g) || []).length, 2, "les deux, toujours");
  assert.ok(panneau.includes('const rangee = choixPanneau([["Revoir", nomCompetence(facile.module, facile.niveau), "secondary", () => ouvrirPlusFacile(facile)]]);'));
  assert.ok(panneau.includes('rangee.classList.add("ck-facile");'));
  assert.ok(!panneau.includes("Tu pourras retenter demain"));
  const ouvrir = corps("ouvrirPlusFacile");
  assert.ok(ouvrir.includes("ouvrirPanneau(cible.module, cible.niveau, bouton);"));
  // Le moteur, joué : la première étoile ratée — « Je tente » reste, le raté est noté.
  let p = P.creerParcours();
  const c = P.etatSeance(p, CARTE, {aujourdhui: JOUR}).continuer;
  p = P.appliquerTentative(p, {module: c.module, niveau: c.niveau, reponses: [{juste: false}, {juste: false}]}, {aujourdhui: JOUR, carte: CARTE}).parcours;
  const e = P.etatEtoile(p, CARTE, c.module, c.niveau, {aujourdhui: JOUR});
  assert.deepEqual([e.tente, e.rate, e.actions.tente, e.actions.apprends], ["", true, true, true]);
});

test("5. « Je tente » réussi : « dans une semaine » quand l'étoile est gagnée du premier coup, sinon « demain »", () => {
  const bilan = corps("renderBilanTente");
  assert.ok(bilan.includes('const gain = (suivi.evenements || []).find(e => e.type === "gagnee" && e.module === serie.module && e.niveau === serie.niveau);'));
  assert.ok(bilan.includes('const quand = gain && gain.duPremierCoup ? "Elle reviendra dans une semaine dans tes calculs du jour." : "Elle reviendra demain dans tes calculs du jour.";'));
  assert.ok(bilan.includes("texte: `${suivi.justes} justes sur ${suivi.total}. ${quand}`"));
  // (Lot « parcours d'une étoile » : J'apprends ne gagne plus — « ✓ Tu as vu
  // tous les cas. » ; l'étoile se gagne à « Je tente », et revient demain.)
  assert.ok(PAGE.includes("{vu: true, finDeSeance: fin}"));
  // Le moteur : du premier coup, puis après un raté.
  const six = Array.from({length: 12}, () => ({juste: true, ms: 1500})); // (lot V1 : jusqu'à 12 calculs)
  let p = P.creerParcours();
  const c = P.etatSeance(p, CARTE, {aujourdhui: JOUR}).continuer;
  const r1 = P.appliquerTentative(p, {module: c.module, niveau: c.niveau, reponses: six}, {aujourdhui: JOUR, carte: CARTE});
  assert.equal(r1.evenements.find(e => e.type === "gagnee").duPremierCoup, true);
  p = P.appliquerTentative(P.creerParcours(), {module: c.module, niveau: c.niveau, reponses: [{juste: false}, {juste: false}]}, {aujourdhui: JOUR, carte: CARTE}).parcours;
  const r2 = P.appliquerTentative(p, {module: c.module, niveau: c.niveau, reponses: six}, {aujourdhui: P.ajouterJours(JOUR, 1), carte: CARTE});
  assert.equal(r2.evenements.find(e => e.type === "gagnee").duPremierCoup, false);
});

test("6. « Je tente » raté (lot correctif du 29/11) : « Pas encore. », « J'apprends » d'abord, « Je retente » à côté, « Plus facile » dessous, « ← La carte » ; les erreurs au bilan", () => {
  const bilan = corps("renderBilanTente");
  // (Lot « Je tente jusqu'au bout », 23/12/2026 : la note en titre.)
  assert.ok(bilan.includes('titre: `${justes} juste${justes > 1 ? "s" : ""} sur ${faits}`'));
  assert.ok(bilan.includes(': "Pas encore validée"}. ${nom}`, vide: true}'));
  assert.ok(bilan.includes('paire(boutonsDeSuite(["J’apprends", "primary", apprendre], ["Je retente", "secondary", retenter]))'));
  assert.ok(bilan.includes("const facile = !MODE_PROF && suivi.plusFacile ? suivi.plusFacile : null;"));
  assert.ok(bilan.includes('rangee.classList.add("ck-facile-bilan");'));
  assert.ok(bilan.includes('else morceaux.push(deuxLiens(cours, lienDiscret("← La carte", () => ouvrirCarte())));'));
  assert.ok(!bilan.includes('["Continuer", "primary", continuerSeance], ["J’apprends"'), "plus de « Continuer » sur ce bilan");
  assert.ok(!bilan.includes("On cherche par où commencer"));
  // Les erreurs de « Je tente » : rien pendant le test, corrigées au bilan.
  const suite = corps("suiteDuBilan");
  assert.ok(/if \(arrete\) \$\("corrections"\)\.replaceChildren\(\);\s*else renderCorrections\(serie\);/.test(suite));
  assert.ok(!/genre === "tente"[^\n]*\$\("corrections"\)\.replaceChildren/.test(suite), "« Je tente » n'efface plus les corrections");
  assert.ok(corps("montrerRetour").includes('const auTest = serie.genre === "tente" || serie.genre === "evaluation";'), "pendant le test, ✓ ou ✗ seulement");
  assert.match(CSS, /\.seance-suite > \.boutons\.ck-facile-bilan \{/);
});

test("7. « Séance terminée » en lignes : ✓ Mes calculs du jour (« 9 retrouvés sur 10 »), les ceintures, « N étoiles gagnées »", () => {
  const fin = corps("renderFinDeSeance");
  assert.ok(fin.includes('morceaux.push(ligneDeFin(coche, "Mes calculs du jour", `${retrouves.justes} ${retrouves.justes > 1 ? "retrouvés" : "retrouvé"} sur ${retrouves.total}`, large));'));
  assert.ok(fin.includes("`${nomCeinture(n)} gagnée`, `Les ${etage ? etage.total : \"\"} étoiles.`, large)"));
  // Plus de 4 étoiles : deux colonnes à l'ordinateur (le cadre tient entier à 1366 × 657).
  assert.ok(fin.includes("const large = gagnees.length > FIN_LARGE;"));
  assert.ok(PAGE.includes("const FIN_LARGE = 4;"));
  assert.match(CSS, /@media \(min-width: 621px\) \{\s*\.ck-fin-ligne\.large, \.ck-liste\.large \{ max-width: 660px; \}\s*\.ck-liste\.large \{ grid-template-columns: 1fr 1fr; \}/);
  assert.ok(fin.includes('titre.textContent = soude(`${gagnees.length} ${gagnees.length > 1 ? "étoiles gagnées" : "étoile gagnée"}`);'));
  // L'ordre : les calculs du jour, les ceintures, les étoiles, le but, les boutons.
  // (Chaque morceau est posé sans condition de plus que la sienne.)
  assert.match(fin, /if \(retrouves && retrouves\.total > 0\) \{\n(?:\s+[^\n]*\n){4}\s+morceaux\.push\(ligneDeFin\(coche, "Mes calculs du jour"/);
  // (Lot « écrans de la séance » : « En route » avant le but, coché seulement quand il est fait.)
  const ordre = ["Mes calculs du jour", "gagnée`", "étoiles gagnées", "\"En route\"", "texteBut(but)", "Encore une séance"].map(t => fin.indexOf(t));
  assert.deepEqual([...ordre].sort((a, b) => a - b), ordre);
  assert.ok(ordre.every(i => i > 0));
  // La page compte ce que la séance a retrouvé (un retour réglé, pas raté) et ses ceintures.
  const noter = corps("noterRetour");
  // (Une étoile revenue deux fois compte une fois, sa dernière réponse : relecture
  // de Codex, 26/12/2026. Le bloc de la page est joué ici.)
  const [bloc] = noter.match(/if \(m\.regle && !m\.perime && state\.seance\) \{[\s\S]*?garderRetrouves\(r\);\s*\}/);
  const regler = Function("state", "m", "cleDe", "garderRetrouves", bloc);
  const compter = suite => { const state = {seance: {}}; suite.forEach(m => regler(state, Object.assign({module: "A1", niveau: 1, regle: true}, m), (id, n) => `${id}-${n}`, () => {})); const {justes, total, tenues = 0} = state.seance.retrouves; return [justes, total, tenues]; };
  assert.deepEqual(compter([{}, {niveau: 2, rate: true}, {niveau: 3, tenu: 7}]), [2, 3, 1]);
  assert.deepEqual(compter([{tenu: 7}, {rate: true, perdue: true}]), [0, 1, 0], "juste, puis perdue : elle n'a pas tenu");
  assert.deepEqual(compter([{rate: true}, {}]), [1, 1, 0]);
  assert.ok(corps("finish").includes("noterCeintures(gagnees);"));
  // (Correctif P1 : le compte repris dans l'onglet après un rechargement.)
  assert.ok(corps("nouvelleSeance").includes("retrouves: retrouvesGardes(), ceintures: []"));
  assert.match(CSS, /\.ck-fin-ligne \{ display: flex;/);
});

test("8. l'écran « Ceinture … ! » : sans « … s'ouvre » ; « Tu as fini Défi calcul ! » quand toutes les ceintures sont gagnées", () => {
  const ecran = corps("montrerCeintures");
  assert.ok(ecran.includes('$("ceinture-phrase").textContent = soude(`Tu as gagné les ${total} étoiles.`);'));
  assert.ok(!/s’ouvre|s'ouvre\./.test(ecran.replace(/\/\/.*$/gm, "")));
  assert.ok(ecran.includes("const derniere = liste.length === 1 && !suivante && carte.etages.every(e => e.ceinture || e.etage === n);"));
  assert.ok(ecran.includes("const suivante = pasGagnees.find(e => e.etage > n) || pasGagnees[0] || null;"), "« Ceinture suivante » : la prochaine pas gagnée");
  assert.ok(!PAGE.includes("s’ouvre."), "nulle part dans la page");
});

test("9. « Comment ça marche ? » : le texte choisi le 27/11 (planche P1-9 A)", () => {
  const notice = plat(PAGE.slice(PAGE.indexOf('<div class="notice">'), PAGE.indexOf("</div>", PAGE.indexOf('<div class="notice">'))).replace(/<\/?span[^>]*>/g, "")); // (lot 5e-A2 : la phrase des ceintures dans sa case)
  for (const phrase of [
    "« Continuer » me dit quoi faire ; si c’est trop dur, il me propose une étoile à revoir. Je peux refaire une séance si je veux.",
    "Mes étoiles reviennent pour voir si elles tiennent. Gagnée du premier coup : dans une semaine. Sinon, demain : 3 calculs, un faux permis. Ensuite, dans 3 jours, 7 jours… : un calcul, et s’il est faux, un autre du même genre. Deux faux : l’étoile part, et je peux la regagner tout de suite. S’il reste de la place, d’autres genres de calculs de mes étoiles viennent aussi, pour tout revoir : ils ne font pas monter l’étoile.",
    "6 calculs sans aide, parfois un peu plus (les ronds en haut les comptent), ou un par fait pour ce qui se sait par cœur · une erreur permise, deux à partir de 10 calculs. Raté ? Je peux retenter, apprendre, ou revoir l’étoile qui prépare.",
    // (Lot « parcours d'une étoile » : J'apprends par cas, l'étoile à « Je tente ».)
    "Je choisis un type de calcul. On fait un exemple ensemble, puis c’est à moi, avec des aides. Ici, se tromper ne compte pas. Quand c’est réussi, le type a son ✓. Ensuite, l’étoile se gagne à « Je tente ».",
    "Toutes les ceintures sont ouvertes. Dans une ligne, les étoiles s’ouvrent l’une après l’autre. Une ceinture est à moi quand j’ai toutes ses étoiles. Six ceintures, de la blanche-jaune à la bleue, à gagner dans l’ordre que je veux."
  ]) assert.ok(notice.includes(phrase), phrase.slice(0, 50));
  assert.ok(!/Tente toute|s’ouvre(?!nt l’une)|Ma classe/.test(notice));
});

test("10. Mes calculs du jour : la sorte numérotée par le noyau et donnée au moteur ; le 2e calcul de la même sorte ; plus d'exemple au premier retour", () => {
  // La page.
  assert.ok(corps("noterRetour").includes("sorte: attendue || CORE.numeroDeRetour(calcul)"));
  const serie = corps("repondreSerie");
  assert.ok(serie.includes("secondPasPose(question.calcul, serie.questions)"), "le 2e calcul, tout de suite après le faux");
  const jour = corps("lancerCalculsDuJour");
  // (Lot V2c : CORE.calculDeRetour, avec la sorte rendue par le moteur.)
  assert.ok(jour.includes("{jour, empreinte, compteur, sorte: tire.sorte || 0, sauf: problemesPoses, deja: vuesAvant(cleDe(tire.module, tire.niveau), jour)}"), "le retour commence par la sorte rendue par le moteur");
  assert.ok(jour.includes("const premier = premierCalcul(tire, tire.premierLe || aujourdhui, compteur - 1);") && jour.includes("{memeSorte: true, autreFait: true, autreQue}"), "le 2e calcul qui attendait");
  assert.ok(!PAGE.includes("premierRetourSansLecon"), "la page ne demande plus l'exemple du premier retour");
  assert.ok(/if \(jour\) return false;/.test(corps("poserExemple")));
  // Le noyau : chaque niveau construit a ses sortes numérotées (1 à 60).
  for (const cle of NIVEAUX) {
    const sortes = CORE.sortesNumerotees(cle);
    assert.ok(sortes.length >= 1 && sortes.length <= CORE.SORTES_MAX, `${cle} : ${sortes.length} sortes`);
    assert.equal(CORE.sortesNumerotees(cle), sortes, "gardées");
  }
  assert.equal(CORE.SORTES_MAX, P.SEUILS.sortes, "le noyau et le moteur ont la même borne");
  // Joué sur tous les niveaux : un calcul a son numéro ; le 2e calcul est de
  // la même sorte avec d'autres nombres ; `sorte` rend un calcul de cette
  // sorte ; le même jour, `sorte` et `tour` donnent le même calcul.
  let joues = 0;
  for (const cle of NIVEAUX) {
    for (let g = 1; g <= 4; g += 1) {
      const premier = CORE.genererUn(cle, g * 8191, {tour: g * 3});
      if (!premier) continue;
      joues += 1;
      const k = CORE.numeroDeSorte(premier);
      assert.ok(k >= 1 && k <= CORE.SORTES_MAX, `${cle} : ${premier.texte} a un numéro`);
      const second = CORE.genererUn(cle, g * 977, {autreQue: premier, memeSorte: true});
      // (Lot 5e-A2 : une sorte qui n'a qu'une réponse — deux opposés font 0 — prend une autre sorte : règle 21.)
      if (premier.donnees && premier.donnees.rare && premier.forme === "r-opposes") continue;
      // (Lot CP « Jusqu'à 20 » : « Passer 10 avec 7 et 6 », la sorte « 10 et 1 »
      // fait toujours 11 — règle 21, le 2e calcul prend l'autre sorte.)
      if (cle === "A1-9" && premier.donnees.m === 11) { assert.notEqual(CORE.genererUn(cle, g * 977, {autreQue: premier, memeSorte: true}).reponse, premier.reponse); continue; }
      // (Lot 4e-A2 : de même, a/b × b/a fait toujours 1 — un calcul rare.)
      if (premier.forme === "fa-un") continue;
      // (Lot 3e-A : de même, a⁰ = 1 et a⁵ ÷ a⁵ = a⁰ — une seule réponse, les cas rares.)
      if (premier.forme === "fois-25" /* (lot « les étoiles qui manquent » : 3 × 25, le seul de sa sorte) */ || premier.forme === "n-zero" || premier.forme === "q-zero") continue;
      // (Lot « la seconde » : de même, « le retour à 0 » de « Deux évolutions » fait toujours 0 % — un calcul rare.)
      if (premier.forme === "evo-zero") continue;
      // (Lot « les manques du collège » : de même, « des 0 qui ne changent rien » et « deux fractions égales » font toujours « = ».)
      if (premier.forme === "cd-zero" || premier.forme === "cf-egales" || premier.forme === "cv-egale" || premier.forme === "cm-zero") continue;
      // (Lot « la seconde complète » : de même, deux vecteurs colinéaires ont toujours un déterminant nul — un calcul rare.)
      if (premier.forme === "vs-nul") continue;
      // (Lot 5e-B1 : 10³, le seul cube de 10, un cube comme les autres : rien à exclure.)
      assert.equal(CORE.numeroDeSorte(second), k, `${cle} : le 2e calcul de la même sorte (${premier.texte} → ${second.texte})`);
      assert.notEqual(second.texte, premier.texte, `${cle} : d'autres nombres`);
      assert.equal(CORE.numeroDeSorte(CORE.genererUn(cle, g * 31, {sorte: k})), k, `${cle} : la sorte imposée`);
      assert.equal(CORE.genererUn(cle, g * 8191, {tour: g * 3, sorte: k}).texte, premier.texte, `${cle} : le même calcul le même jour`);
    }
  }
  assert.ok(joues > 400, `${joues} calculs joués`);
  // Sans `memeSorte`, `autreQue` garde l'ancien sens (une autre sorte quand il y en a une).
  const a = CORE.genererUn("A3-4", 5, {tour: 0});
  const b = CORE.genererUn("A3-4", 6, {autreQue: a});
  assert.notEqual(CORE.sorteDe(b), CORE.sorteDe(a));
  // Le moteur garde la sorte et la rend au retour suivant.
  const six = Array.from({length: 12}, () => ({juste: true, ms: 1500})); // (lot V1 : jusqu'à 12 calculs)
  let p = P.appliquerTentative(P.creerParcours(), {module: "A1", niveau: 1, reponses: six}, {aujourdhui: JOUR, carte: CARTE}).parcours;
  const J = P.ajouterJours(JOUR, 7);
  const [tire] = P.tirerCalculsDuJour(p, CARTE, {aujourdhui: J});
  assert.equal(tire.sorte, 0);
  const calcul = CORE.genererUn("A1-1", 3, {tour: 4});
  const sorte = CORE.numeroDeSorte(calcul);
  p = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: false, ms: 3000, sorte}, {aujourdhui: J, carte: CARTE}).parcours;
  assert.equal(P.tirerCalculsDuJour(p, CARTE, {aujourdhui: J})[0].sorte, sorte, "le 2e calcul : la sorte du premier");
  // (Lot correctif du 29/11 : le 2e calcul juste, un accident — le retour du lendemain commence par la sorte ratée ;
  // le 2e faux, l'étoile part.)
  const accident = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: true, ms: 3000, sorte, deuxieme: true}, {aujourdhui: J, carte: CARTE}).parcours;
  const lendemain = P.tirerCalculsDuJour(accident, CARTE, {aujourdhui: P.ajouterJours(J, 1)});
  assert.equal(lendemain[0].sorte, sorte, "le retour du lendemain commence par la sorte ratée");
  assert.equal(CORE.numeroDeSorte(CORE.genererUn("A1-1", 99, {tour: 12, sorte: lendemain[0].sorte})), sorte);
  p = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: false, ms: 3000, sorte}, {aujourdhui: J, carte: CARTE}).parcours;
  assert.equal(p.modules.A1.b[0], 0, "deux faux : elle part");
});

test("11. les adresses de cache neuves ; les copies du professeur, octet pour octet", () => {
  assert.match(PAGE, /<link rel="stylesheet" href="\.\/defi_calcul\.css\?v=20261230-2">/);
  assert.match(PAGE, /<script src="\.\/defi_calcul_core\.js\?v=20261230-1"><\/script>/);
  assert.match(PAGE, /<script src="\.\/defi_calcul_mon_parcours\.js\?v=20261230-1"><\/script>/);
  for (const vieux of ["defi_calcul_core.js?v=20261126-2", "defi_calcul_mon_parcours.js?v=20261126-2", "defi_calcul.css?v=20261126-2"]) {
    assert.ok(!PAGE.includes(vieux), `${vieux} : l'ancienne adresse est partie`);
  }
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.equal(lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"));
  // La page ne passe aucune classe au moteur.
  assert.ok(!/classe/.test(corps("optionsSeance")));
  assert.ok(!PAGE.includes("definirClasse"));
});
