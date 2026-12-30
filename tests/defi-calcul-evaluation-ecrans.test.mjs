// Défi calcul — l'évaluation personnalisée, lot 3 « les écrans » (18/12/2026) :
// ce que le moteur ouvre à l'élève pendant l'entraînement (une étoile de sa
// liste, même fermée sur sa carte), et ce que les deux pages tiennent.
// (Toute la chaîne au navigateur, sur le vrai serveur :
// tests/defi-calcul-lot-evaluation-ecrans.cjs.)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const EVAL = require("../outils/calcul_mental/defi_calcul_evaluation.js");
const CARTE = CORE.carte();
const ETOILES = EVAL.etoilesDeLaCarte(CARTE);
const JOUR = "2027-01-25";
const lire = chemin => readFileSync(join(racine, chemin), "utf8");
const PAGE = lire("outils/calcul_mental/defi_calcul_modules.html");
const PROF = lire("_serveur/public/prof/index.php");

// Une étoile de 4e fermée pour un élève qui débute, classe réglée en 4e.
const options = plus => Object.assign({aujourdhui: JOUR, carte: CARTE, palier: 8}, plus || {});
const sansFaute = (module, niveau) => {
  const fiche = CARTE.modules.find(m => m.id === module);
  return {module, niveau, reponses: Array.from({length: fiche.tentes[niveau - 1]}, () => ({juste: true, ms: 2500}))};
};
// (Toutes les étoiles fermées pour un élève qui n'a rien : de quoi essayer large.)
const FERMEES = ETOILES.filter(x => x.etage <= 8 && (P.etatEtoile(P.creerParcours(), CARTE, x.module, x.niveau, options()) || {}).etat === "fermee");

test("sans évaluation, rien ne change : une étoile fermée reste fermée, et « Je tente » y est refusé", () => {
  assert.ok(FERMEES.length > 100, `${FERMEES.length} étoiles fermées pour un élève qui débute`);
  const x = FERMEES.find(e => e.cle === "R5-2") || FERMEES[0];
  const etat = P.etatEtoile(P.creerParcours(), CARTE, x.module, x.niveau, options());
  assert.equal(etat.etat, "fermee");
  assert.ok(!etat.evaluation, "pas marquée « évaluation »");
  assert.deepEqual(etat.actions, {tente: false, apprends: false, entraine: false}, "aucun bouton");
  const suite = P.appliquerTentative(P.creerParcours(), sansFaute(x.module, x.niveau), options());
  assert.ok(!suite || !suite.reussi, "« Je tente » refusé");
  // (Une liste vide, ou absente : pareil.)
  for (const ouvertes of [null, [], new Set()]) assert.equal(P.etatEtoile(P.creerParcours(), CARTE, x.module, x.niveau, options({ouvertes})).etat, "fermee");
});

test("pendant l'entraînement, CHAQUE étoile de la liste est ouverte, même fermée sur la carte ; les autres restent fermées", () => {
  const liste = FERMEES.filter((_, i) => i % 3 === 0).map(x => x.cle);
  const dedans = new Set(liste);
  for (const x of FERMEES) {
    const etat = P.etatEtoile(P.creerParcours(), CARTE, x.module, x.niveau, options({ouvertes: liste}));
    if (dedans.has(x.cle)) {
      assert.notEqual(etat.etat, "fermee", `${x.cle} est ouverte`);
      assert.equal(etat.evaluation, true, `${x.cle} est marquée « évaluation »`);
      assert.equal(etat.dabord, null, `${x.cle} : plus de « d'abord »`);
      assert.equal(etat.actions.apprends, true, `${x.cle} : « J'apprends » est ouvert`);
      assert.equal(etat.actions.tente, true, `${x.cle} : « Je tente » est ouvert`);
    } else {
      assert.equal(etat.etat, "fermee", `${x.cle}, hors de la liste, reste fermée`);
      assert.ok(!etat.evaluation);
    }
  }
});

test("une étoile de la liste gagnée par « Je tente » est une vraie étoile : elle tient après la fermeture, avec ses retours", () => {
  const x = FERMEES.find(e => e.cle === "R5-2") || FERMEES[0];
  const suite = P.appliquerTentative(P.creerParcours(), sansFaute(x.module, x.niveau), options({ouvertes: new Set([x.cle])}));
  assert.ok(suite && suite.reussi, "gagnée");
  const fiche = suite.parcours.modules[x.module];
  assert.ok(fiche.b[x.niveau - 1] >= 1, "elle est dans une boîte");
  assert.ok(fiche.e[x.niveau - 1] > JOUR, "son premier retour est prévu");
  // L'évaluation fermée (plus de liste) : l'étoile est toujours à lui.
  const apres = P.etatEtoile(suite.parcours, CARTE, x.module, x.niveau, options());
  assert.notEqual(apres.etat, "fermee");
  assert.notEqual(apres.etat, "aGagner");
});

test("une série de « J'apprends » sur une étoile de la liste est prise ; hors liste, elle est refusée", () => {
  const x = FERMEES.find(e => e.cle === "R5-2") || FERMEES[0];
  const serie = {module: x.module, niveau: x.niveau, genre: "apprends", reponses: Array.from({length: 6}, () => ({juste: true, ms: 2500}))};
  const sans = P.appliquerSerie(P.creerParcours(), serie, options());
  const avec = P.appliquerSerie(P.creerParcours(), serie, options({ouvertes: [x.cle]}));
  assert.equal(sans.refuse, "fermee", "hors liste : refusée");
  assert.ok(!sans.parcours.modules[x.module], "et rien n'est compté");
  assert.ok(!avec.refuse, "dans la liste : prise");
  assert.ok(avec.parcours.modules[x.module], "et la série est comptée");
});

test("la carte de l'élève : une étoile de la liste est dessinée ouverte, sans ouvrir ses voisines", () => {
  const x = FERMEES.find(e => e.cle === "R5-2") || FERMEES[0];
  const sans = JSON.stringify(P.carteEleve(P.creerParcours(), CARTE, options()));
  const avec = JSON.stringify(P.carteEleve(P.creerParcours(), CARTE, options({ouvertes: [x.cle]})));
  assert.notEqual(sans, avec, "la carte change");
  assert.equal((avec.match(/"evaluation":true/g) || []).length, 1, "une seule étoile marquée");
  assert.equal((sans.match(/"evaluation":true/g) || []).length, 0);
});

test("la page de l'élève : la règle chargée, l'encadré, et rien ne part pendant « C'est toujours toi ? »", () => {
  assert.match(PAGE, /<script src="\.\/defi_calcul_evaluation\.js\?v=\d{8}-\d+"><\/script>/);
  assert.match(PAGE, /<div id="carte-evaluation" class="ev-carte"[^>]* hidden><\/div>/);
  const pompe = PAGE.slice(PAGE.indexOf("function pomperEvaluation(serie)"), PAGE.indexOf("function clorePassageEvaluation"));
  assert.match(pompe, /if \(envoisRetenus\(\)\) \{[^}]*return; \}/, "une réponse attend la fin de la question");
  assert.ok(pompe.indexOf("envoisRetenus()") < pompe.indexOf("appelEvaluation("), "avant tout envoi");
  const lecture = PAGE.slice(PAGE.indexOf("function lireEvaluation("), PAGE.indexOf("function planifierEvaluation"));
  assert.match(lecture, /if \(!evaluationPossible\(\) \|\| envoisRetenus\(\)\) return/, "la lecture de l'état aussi");
  // Un entraînement n'écrit pas dans la progression : ni étoile perdue, ni calcul raté noté.
  assert.match(PAGE, /genre === "evaluation"/);
  // Un choix s'écrit comme sur son bouton (« < »), pas avec son numéro.
  assert.match(PAGE, /function ecritEvaluation\(calcul, ecrit\)/);
});

test("la page du professeur : ouvrir demande confirmation, les gestes passent par l'API « evalcalcul », rien dans le fichier ne devient formule ni date", () => {
  for (const action of ["etat", "ouvrir", "lancer", "fermer", "rouvrir", "repasser", "contenu", "effacer"]) assert.ok(PROF.includes(`"evalcalcul.${action}"`), `evalcalcul.${action}`);
  const ouvrir = PROF.slice(PROF.indexOf("function blocOuvrirEvalCalcul"), PROF.indexOf("const graineEvalApercu"));
  assert.ok(ouvrir.indexOf("await demander(") < ouvrir.indexOf('gesteEvalCalcul("evalcalcul.ouvrir"'), "la question avant l'écriture");
  assert.match(PROF, /if \(\/\^\[=\+\\-@\\t\\r\]\/\.test\(texte\)\) texte = "'" \+ texte;/);
  assert.match(PROF, /Ni une date, dans AUCUNE case/);
  // Un collègue en lecture ne voit que l'aperçu.
  assert.match(PROF, /const evalCalculPermis = \(\) => Boolean\(classe\) && droitClasse !== "lecture"/);
});

// ----------------------------------------------------------------------------
// Relecture Codex du lot 3 (18/12/2026) : les huit points, tenus par le code.

// La fonction du fichier CSV, sortie de la page du professeur et jouée ici.
const champCsv = new Function(`${PROF.slice(PROF.indexOf("  function champCsvEval(valeur) {"), PROF.indexOf("  function fabriquerFichierEvalCalcul"))}; return champCsvEval;`)();

test("Codex lot 3, 6 — le fichier : ni formule ni date, dans aucune case", () => {
  for (const [entree, sortie] of [["1/6", "1\u22156"], ["9/1", "9\u22151"], ["2-3", "2\u22123"], ["12.5", "12,5"], ["1/6/2027", "1\u22156\u22152027"], [" 3 / 4 ", " 3 \u2215 4 "],
    ["=1+1", "'=1+1"], ["+33", "'+33"], ["-5", "'-5"], ["@a", "'@a"], ["12,5", "12,5"], ["3 + 9 = □", "3 + 9 = □"], ["1/□ = 14/28", "1/□ = 14/28"], ["−3/14", "−3/14"], ["Noah", "Noah"], [26, "26"], [null, ""]]) {
    assert.equal(champCsv(entree), sortie, `« ${entree} »`);
  }
  assert.equal(champCsv('a;"b"'), '"a;""b"""', "un point-virgule, des guillemets");
  // Les neuf colonnes de texte passent toutes par là.
  assert.match(PROF, /lignes\.map\(ligne => ligne\.map\(champCsvEval\)\.join\(";"\)\)/);
});

test("Codex lot 3, 1 — le chrono tourne sur la série VIVANTE (demarrerSerie range une copie)", () => {
  const demarrer = PAGE.slice(PAGE.indexOf("      function demarrerEvaluation(e, passage) {"), PAGE.indexOf("      function tempsRestantEvaluation"));
  assert.match(PAGE, /state\.serie = Object\.assign\(\{index: 0, reponses: \[\], causes: \{\}, debut: 0\}, serie\);/, "la série jouée est une copie");
  assert.match(demarrer, /demarrerSerie\(serie, "evaluation"\);[\s\S]*?const vive = state\.serie;/);
  assert.match(demarrer, /if \(state\.serie !== vive \|\| !state\.running\) \{ window\.clearInterval\(vive\.horloge\); return; \}/);
  assert.match(demarrer, /if \(Date\.now\(\) >= vive\.limite\) \{ window\.clearInterval\(vive\.horloge\); vive\.tempsFini = true; finish\(\); return; \}/);
  assert.ok(!/state\.serie !== serie/.test(demarrer), "plus de comparaison avec l'objet d'avant la copie");
});

test("Codex lot 3, 3 — les réponses pas encore parties restent dans l'onglet ; « ton professeur a ton résultat » seulement quand tout est arrivé", () => {
  const pompe = PAGE.slice(PAGE.indexOf("function pomperEvaluation(serie)"), PAGE.indexOf("function clorePassageEvaluation"));
  assert.ok((pompe.match(/rangerFileEvaluation\(serie\)/g) || []).length >= 3, "la file est rangée à chaque changement");
  assert.match(PAGE, /rangerFileEvaluation\(serie\);\s*pomperEvaluation\(serie\);/, "et dès la réponse");
  assert.match(PAGE, /const CLE_FILE_EVALUATION = "mathsgo-defi-calcul-evaluation-file";/);
  const ranger = PAGE.slice(PAGE.indexOf("function rangerFileEvaluation"), PAGE.indexOf("function oublierFileEvaluation"));
  assert.match(ranger, /stockageSession\(\)/, "dans l'onglet (sessionStorage), jamais dans l'appareil");
  assert.ok(!/localStorage/.test(ranger), "jamais dans l'appareil");
  assert.match(ranger, /!codeSuivi \|\| serie\.code !== codeSuivi\) return;/, "la série d'un élève parti ne range plus rien");
  // Une réponse refusée pour de bon n'est plus retirée en silence.
  assert.match(pompe, /if \(serie\.file\[0\]\.numero\) \{ serie\.perdue = true; serie\.perdues = \(serie\.perdues \|\| 0\) \+ 1; \}\s*serie\.file\.shift\(\);/);
  // Sans réponse du serveur, la file n'est plus vidée.
  assert.ok(!/serie\.essais > ESSAIS_EVALUATION\) \{ serie\.file\.length = 0/.test(pompe));
  // Déconnecté, ou un autre code : plus rien ne part.
  assert.match(pompe, /if \(!codeSuivi \|\| serie\.code !== codeSuivi\) \{ serie\.file\.length = 0; return; \}/);
  assert.match(PAGE, /function oublierEvaluation\(garder = null\) \{\s*oublierFileEvaluation\(garder\);/);
  const bilan = PAGE.slice(PAGE.indexOf("function renderBilanEvaluation(serie)"), PAGE.indexOf("function renderBilanEvaluation(serie)") + 3200);
  assert.match(bilan, /if \(officielle && !manque && !serie\.attend && !enRoute && p\) bloc\.append\(elementEvaluation\("p", "ev-texte", "Ton professeur a ton résultat\."\)\);/);
  assert.match(bilan, /Toutes tes réponses ne sont pas arrivées/);
});

test("Codex lot 3, 7 — « Je reprends » un entraînement entamé relit l'état, sans dire « commencer »", () => {
  assert.match(PAGE, /boutonEvaluation\(reprise \? "Je reprends" : "Je m’entraîne", "primary", \(\) => lancerEvaluation\("entrainement", reprise\),/);
  assert.match(PAGE, /appelEvaluation\(reprendre \? \{\} : \{commencer: sorte\}\)/);
});

test("Codex lot 3, 2, 5 et 8 — le professeur : chaque geste nomme l'évaluation et l'état vus ; la réponse d'une autre classe n'est pas rangée ; une liste se donne avec une question", () => {
  for (const action of ["lancer", "fermer", "rouvrir", "effacer"]) assert.match(PROF, new RegExp(`gesteEvalCalcul\\("evalcalcul\\.${action}", \\{evaluation_id: e\\.id, etat_vu: e\\.etat\\}`), action);
  assert.match(PROF, /gesteEvalCalcul\("evalcalcul\.repasser", Object\.assign\(\{evaluation_id: e\.id, etat_vu: e\.etat, eleve_id: eleve\.id\}/);
  assert.match(PROF, /gesteEvalCalcul\("evalcalcul\.liste", \{evaluation_id: e\.id, etat_vu: e\.etat, eleve_id: eleve\.id, liste\}/);
  assert.equal((PROF.match(/gesteEvalCalcul\("evalcalcul\.(?!ouvrir)/g) || []).length, 6, "six gestes, tous nommés ci-dessus");
  const geste = PROF.slice(PROF.indexOf("  async function gesteEvalCalcul("), PROF.indexOf("  const nomEvalEleve"));
  assert.match(geste, /const classeId = classe\.id;/);
  assert.equal((geste.match(/if \(ailleurs\(\)\) return false;/g) || []).length, 2, "réponse ou refus : ignorés si la classe a changé");
  const oubli = PROF.slice(PROF.indexOf("  function oublierEvalCalcul() {"), PROF.indexOf("  async function poserEvalCalcul"));
  assert.match(oubli, /\$\("dc-eval-cours"\)\.textContent = "";/);
  assert.match(oubli, /messager\("message-dc-eval", "", ""\);/);
  const donner = PROF.slice(PROF.indexOf("  async function donnerListeEvalCalcul("), PROF.indexOf("  async function lancerEvalCalcul"));
  assert.ok(donner.indexOf("await demander(") > 0 && donner.indexOf("await demander(") < donner.indexOf('gesteEvalCalcul("evalcalcul.liste"'), "la question avant l'écriture");
  assert.match(PROF, /if \(sansListe && e\.etat !== "fermee"\) \{/, "avec ou sans liste commune");
  // Le serveur : l'état vu, et le vrai total d'un passage.
  assert.match(lire("_serveur/public/api/prof.php"), /if \(array_key_exists\('etat_vu', \$corps\) && \$corps\['etat_vu'\] !== \$evaluation\['etat'\]\) \{\s*erreur\(/);
  assert.match(lire("_serveur/public/lib/evaluation_calcul.php"), /return evaluation_calcul_au_choix\(\$evaluation\) \? \$calculs : min\(\$calculs, 2 \* \$etoiles\);/);
  // (Le « 2 » du serveur est le FOIS_MAX de la règle.)
  assert.equal(EVAL.calculsPossibles(3, 30), 6);
  assert.equal(EVAL.calculsPossibles(40, 30), 30);
});

test("décisions de Gwenaël du 18/12 — fermé pour un élève pendant SON passage seulement ; le score tout de suite, le corrigé après la fermeture ; mêmes étoiles, ordre propre à chacun", () => {
  assert.match(PAGE, /const officielleEnCours = \(\) => Boolean\(evaluationPossible\(\) && evaluation && evaluation\.etat === "officielle"\s*&& evaluation\.enCours && evaluation\.enCours\.sorte === "officielle"\);/);
  assert.match(PAGE, /const clesEvaluation = \(\) => \(!evaluationPossible\(\) \? null : evaluation \? evaluation\.cles : corrigeEvaluation \? corrigeEvaluation\.cles : null\);/);
  // Le corrigé : seulement sans évaluation en cours, et la page ne dessine aucune correction à la fin de l'officielle.
  assert.match(PAGE, /corrigeEvaluation = ok && !evaluation \? lireCorrigeEvaluation\(reponse\.donnees\.corrige\) : null;/);
  const erreurs = PAGE.slice(PAGE.indexOf("function ouvrirErreursEvaluation"), PAGE.indexOf("function ouvrirEtoileDeLaListe"));
  assert.match(erreurs, /const c = evaluationPossible\(\) && !evaluation \? corrigeEvaluation : null;\s*if \(!c \|\| !c\.erreurs\.length\) \{ ouvrirCarte\(\); return; \}/);
  assert.match(erreurs, /ligne\.addEventListener\("click", \(\) => ouvrirEtoileDeLaListe\(x\)\);/);
  const bilan = PAGE.slice(PAGE.indexOf("function renderBilanEvaluation(serie)"), PAGE.indexOf("// ---- le panneau d'une étoile"));
  assert.match(bilan, /if \(officielle\) \{[^}]*Tu verras tes erreurs quand ton professeur aura fermé l’évaluation\.[^}]*\$\("corrections"\)\.replaceChildren\(\);\s*\} else \{/);
  const serveur = lire("_serveur/public/lib/evaluation_calcul.php");
  assert.match(serveur, /foreach \(\$recents as \$p\) \{\s*if \(\$p\['rang'\] === 0\) continue;/, "le serveur ne donne pas les erreurs de l'officielle en cours");
  assert.match(lire("_serveur/public/api/evaluation-calcul.php"), /'corrige' => corrige_evaluation_calcul_pour_l_eleve\(\$pdo, \(int\)\$eleve\['classe_id'\], \$eleveId\),/);
  // L'ordre : joué. Deux élèves, liste commune, officielle : mêmes étoiles, autre ordre, le même à la reprise.
  const corps = PAGE.slice(PAGE.indexOf("function calculsEvaluation(e, passage) {"), PAGE.indexOf("// « Je m'entraîne », « Je commence », « Je reprends »"));
  const calculs = new Function("CORE", "EVAL", "ETOILES_EVAL", `${corps}\nreturn calculsEvaluation;`)(CORE, EVAL, ETOILES);
  const liste = ETOILES.filter(x => x.etage <= 5).slice(0, 40);
  const e = commune => ({cles: new Set(liste.map(x => x.cle)), graineOfficielle: 20270201, calculs: 30, commune});
  const cles = (ev, graine, sorte = "officielle") => calculs(ev, {sorte, graine}).map(q => q.cle);
  const [lea, noah] = [cles(e(true), 111), cles(e(true), 222)];
  assert.equal(lea.length, 30);
  assert.deepEqual([...lea].sort(), [...noah].sort(), "les mêmes 30 étoiles");
  assert.ok(lea.filter((cle, i) => cle !== noah[i]).length >= 20, "dans un ordre différent");
  assert.deepEqual(cles(e(true), 111), lea, "le même ordre quand il reprend");
  assert.deepEqual([...lea].sort(), EVAL.passageDe(liste, 20270201, 30).map(p => p.cle).sort(), "celles de la règle commune");
  assert.deepEqual(cles(e(false), 111), EVAL.passageDe(liste, 20270201, 30).map(p => p.cle), "« Liste de chacun » : rien ne change");
  for (const dit of ["ne montre plus que l’évaluation", "fermé pour la classe pendant", "est fermé pour la classe :", "est fermé pour la classe. ", "dans le même ordre, avec"]) assert.ok(!PROF.includes(dit), dit);
  assert.equal((PROF.match(/Un élève ne voit que son évaluation pendant son passage/g) || []).length, 3);
});

test("deuxième relecture Codex — faire repasser nomme le passage ; le verrou d'un geste est rendu au changement de classe ; un fichier demandé avant de partir n'est pas téléchargé ; la bonne réponse s'écrit en fraction ; les réponses restées dans l'onglet se disent", () => {
  assert.match(PROF, /eleve\.officielle \? \{passage_id: eleve\.officielle\.id\} : \{\}/);
  const geste = PROF.slice(PROF.indexOf("  async function gesteEvalCalcul("), PROF.indexOf("  const nomEvalEleve"));
  assert.match(geste, /const jeton = \{\};\s*evalCalculOccupe = jeton;\s*const liberer = \(\) => \{ if \(evalCalculOccupe === jeton\) evalCalculOccupe = false; \};/);
  assert.equal((geste.match(/liberer\(\);\s*(?:\/\/[^\n]*\s+)*(?:if \(erreur\.perimee\) \{ relireEvalSiOublie\(\); return false; \}\s+)?if \(ailleurs\(\)\) return false;/g) || []).length, 2, "le verrou est rendu AVANT de regarder si la classe a changé");
  const fichier = PROF.slice(PROF.indexOf("  async function telechargerEvalCalcul("), PROF.indexOf("  // « Ouvrir l'évaluation », au bas de l'aperçu"));
  assert.match(fichier, /const donnees = await apiEval\("evalcalcul\.contenu", \{classe_id: classeId, evaluation_id: id\}\);\s*if \(ailleurs\(\)\) return;/);
  // La bonne réponse comme elle s'écrit : jouée sur toutes les étoiles de la carte.
  const corps = PAGE.slice(PAGE.indexOf("function attenduEvaluation(calcul) {"), PAGE.indexOf("function noterReponseEvaluation"));
  const ecrit = PAGE.slice(PAGE.indexOf("function ecritEvaluation(calcul, ecrit) {"), PAGE.indexOf("// La bonne réponse, comme elle s'écrit"));
  const attendu = new Function("CORE", `${ecrit}\n${corps}\nreturn attenduEvaluation;`)(CORE);
  assert.equal(attendu(CORE.genererUn("L3-2", 7919)), CORE.reponseEcrite(CORE.genererUn("L3-2", 7919)));
  let fractions = 0;
  for (const x of ETOILES) for (let g = 1; g <= 6; g += 1) {
    const c = CORE.genererUn(x.cle, g * 7919);
    if (!c) continue;
    const a = attendu(c);
    assert.ok(typeof a === "string" && a.length > 0 && a.length <= 40, `${x.cle} : « ${a} »`);
    if (/□\/□/.test(c.texte) && !c.cases) { fractions += 1; assert.match(a, /\//, `${x.cle} : ${c.texte} → « ${a} » garde sa fraction`); }
    // (« 3,1 × 10⁻⁵ = 0,000031 » : l'écriture exacte, pas un arrondi — trois
    // chiffres utiles au plus. Existait déjà avant le lot « cas du brevet ».)
    if (/× 10⁻[⁴⁵] = □$/.test(c.texte.replace(/\s/g, " "))) assert.match(a, /^0,0*[1-9]\d{0,2}$/, `${x.cle} : ${c.texte} → « ${a} »`);
    else assert.doesNotMatch(a, /,\d{5,}/, `${x.cle} : pas de valeur arrondie (« ${a} »)`);
  }
  assert.ok(fractions > 20, `${fractions} réponses en fraction vues`);
  assert.match(PAGE, /const restees = reponsesResteesEvaluation\(passage\.id\);/);
  assert.match(PAGE, /if \(!perdues\) rangerFileEvaluation\(serie\);/);
  assert.match(PAGE, /serie\.attend = true;\s*\/\/[^\n]*\n\s*if \(state\.bilanEvaluation === serie && !\$\("result"\)\.hidden\) renderBilanEvaluation\(serie\);/);
});

test("troisième relecture Codex — plusieurs cases se lisent dans leur modèle ; le message suit ce que le serveur a reçu ; le verrou tombe au changement de classe ; le corrigé suit la dernière fermée, deux minutes après ; pas de bravo à 0", () => {
  const ecrit = new Function("CORE", `${PAGE.slice(PAGE.indexOf("function ecritEvaluation(calcul, ecrit) {"), PAGE.indexOf("// La bonne réponse, comme elle s'écrit"))}\n${PAGE.slice(PAGE.indexOf("function attenduEvaluation(calcul) {"), PAGE.indexOf("function noterReponseEvaluation"))}\nreturn {ecritEvaluation, attenduEvaluation};`)(CORE);
  let vues = 0;
  for (const x of ETOILES) for (let g = 1; g <= 6; g += 1) {
    const c = CORE.genererUn(x.cle, g * 7919);
    if (!c || !c.cases) continue;
    vues += 1;
    const a = ecrit.attenduEvaluation(c);
    assert.equal(a, CORE.reponseLisible(c, CORE.ecrireReponse(c, c.reponse)), `${x.cle} : ${c.texte}`);
    assert.ok(a.length <= 40, a);
    if (/× \d+ \+ □$/.test(c.texte)) assert.match(a, /^\d+ × \d+ \+ \d+$/, `quotient et reste : « ${a} », pas une fraction`);
  }
  assert.ok(vues > 30, `${vues} calculs à plusieurs cases vus`);
  const division = CORE.genererUn("M11-1", 7919);
  assert.match(ecrit.ecritEvaluation(division, "3/1"), /^3 × \d+ \+ 1$/, "la réponse de l'élève aussi");
  assert.match(PAGE, /\} else if \(passage\.repondues < passage\.total\) \{[^}]*Ton professeur a reçu \$\{pluriel\(passage\.repondues, "réponse"\)\} sur \$\{passage\.total\}\./);
  assert.match(PAGE, /else if \(corrige\.total > 0 && corrige\.justes >= corrige\.total\) morceaux\.push\(elementEvaluation\("p", "ev-texte", "Aucune erreur : bravo !"\)\);/);
  const ouvrir = PROF.slice(PROF.indexOf("  async function ouvrirClasse(id, options) {"), PROF.indexOf("  async function ouvrirClasse(id, options) {") + 1500);
  assert.match(ouvrir, /if \(!memeClasse\) evalCalculOccupe = false;/);
  const serveur = lire("_serveur/public/lib/evaluation_calcul.php");
  assert.match(serveur, /AND officielle_le IS NOT NULL AND fermee_le IS NOT NULL ORDER BY fermee_le DESC, id DESC LIMIT 1/);
  assert.match(serveur, /if \(\$evaluation\['fermee_le'\] > \(\$maintenant \?\? time\(\)\) - DELAI_CORRIGE_EVALUATION_CALCUL\) return null;/);
  assert.match(serveur, /UPDATE evaluations_calcul_passages SET fin = \? WHERE evaluation_id = \? AND rang = 0 AND fin IS NULL/);
});

test("lot « l'évaluation dans la séance » (choix de Gwenaël du 18/12) — un passage se joue dans la séance du jour : son temps compte, la séance ne le coupe pas, et elle se ferme après lui si ses minutes sont passées", () => {
  // Le temps actif compte pendant un passage (jamais en mode professeur).
  assert.match(PAGE, /const seanceCompte = \(\) => enSeance\(\) \|\| \(state\.origine === "evaluation" && Boolean\(state\.seance\) && !MODE_PROF\);/);
  const compter = PAGE.slice(PAGE.indexOf("function compterTempsActif()"), PAGE.indexOf('["pointerdown", "keydown"].forEach'));
  assert.equal((compter.match(/seanceCompte\(\)/g) || []).length, 3, "compter et verser suivent la même règle");
  assert.doesNotMatch(compter, /enSeance\(\)/);
  // Le passage ouvre la séance du jour s'il n'y en a pas ; la mesure repart à chaque passage, jamais onglet caché (Codex B1).
  const demarrer = PAGE.slice(PAGE.indexOf("function demarrerEvaluation("), PAGE.indexOf("function tempsRestantEvaluation("));
  assert.match(demarrer, /if \(!MODE_PROF\) \{\s+assurerSeance\(\);[\s\S]*?actif\.dernier = document\.visibilityState !== "hidden" \? performance\.now\(\) : null;/);
  // Rien dans la série d'une évaluation ne regarde le temps de la séance : elle va au bout.
  assert.doesNotMatch(demarrer, /tempsDeSeanceFini|tempsEcoule|peutCommencer/);
  // Codex B3 : tout était déjà répondu à la reprise — la séance échue se ferme aussi.
  assert.match(demarrer, /clorePassageEvaluation\(serie\); if \(fermerSeanceEchueApresPassage\(\)\) renderParcours\(\); return;/);
  // À la fin : le temps est versé, puis la séance se ferme si ses minutes sont passées.
  const apres = PAGE.slice(PAGE.indexOf("function seanceApresEvaluation("), PAGE.indexOf("function renderBilanEvaluation("));
  assert.ok(apres.indexOf("verserTempsActif()") < apres.indexOf("serie.seanceFaite = fermerSeanceEchueApresPassage();"), "le temps d'abord");
  assert.match(apres, /if \(MODE_PROF \|\| suiviAttendu \|\| pageAncienne\) return false;\s+if \(!PARCOURS\.seanceOuverte\(parcours, jourCourant\(\)\) \|\| !etatDuJour\(\)\.tempsEcoule\) return false;/);
  assert.match(apres, /PARCOURS\.fermerSeance\(parcours, CARTE, Object\.assign\(optionsSeance\(\), \{force: true\}\)\)/);
  // La règle reste simple (deuxième relecture Codex, N2 et N3) : rien n'est noté dans l'onglet pour retenir une séance.
  assert.doesNotMatch(PAGE, /evaluation-passage|passageGardeLaSeance|suivreSeanceDuPassage/);
  // Un entraînement quitté est clos : même règle ; le passage du jour de l'évaluation se reprend.
  // (Lot « Je fais le point », 19/12/2026 : un point quitté aussi — tout sauf le passage officiel.)
  assert.match(PAGE, /if \(quittee && quittee\.sorte !== "officielle"\) fermerSeanceEchueApresPassage\(\);/);
  // Codex B4 : « Séance terminée » n'est plus redessinée par le bilan de l'évaluation.
  assert.match(apres, /if \(serie\.seanceFaite && state\.seance\) \{ serie\.seanceFaite = false; state\.bilanEvaluation = null; renderFinDeSeance\(\); return; \}/);
  // Codex B5 : pas de lecture d'identité pendant « C'est toujours toi ? ».
  assert.match(PAGE, /if \(suiviIdentite === null && !envoisRetenus\(\)\) rafraichirReglages\(\);/);
  // Codex N1 : la file rangée dans l'onglet porte le code de l'élève ; le même élève qui revient par Mon espace la garde, un autre non.
  assert.match(PAGE, /JSON\.stringify\(\{code: serie\.code, passage: serie\.passage, file: serie\.file\}\)/);
  assert.match(PAGE, /return garde && garde\.code === codeSuivi && garde\.passage === passage && Array\.isArray\(garde\.file\) \? garde : null;/);
  assert.match(PAGE, /codeSuivi = code;\s+oublierEvaluation\(code\);/);
  assert.match(PAGE, /if \(garder && lu && lu\.code === garder\) return;/);
  // Codex N4 : une clôture restée dans l'onglet est rejouée après les réponses qui attendaient ; d'ici là le passage ne se relance pas.
  assert.match(PAGE, /file: attente\.concat\(\[\{passage: p\.id, finir: true\}\]\)/);
  // Codex B7 (3e relecture) : une seule clôture à la fois pour un passage ; « Je m'entraîne » n'en lance pas une deuxième.
  assert.doesNotMatch(PAGE, /clotureRejouee/);
  assert.match(PAGE, /if \(clotureEnRoute\(evaluation\.enCours\.id\)\) \{ messageEvaluation = MESSAGE_CLOTURE_EVALUATION; renderParcours\(\); return; \}/);
  assert.match(PAGE, /if \(!p \|\| state\.running \|\| clotureEnRoute\(p\.id\) \|\| envoisRetenus\(\) \|\| !fileRangeeEvaluation\(p\.id\)\) return;/);
  // Codex N5 : une clôture arrêtée après trop d'essais est remplacée, et la série remplacée n'envoie ni ne range plus rien.
  assert.match(PAGE, /&& !serieDeCloture\.remplacee && !serieDeCloture\.attend && serieDeCloture\.file\.length\);/);
  assert.match(PAGE, /if \(serie\.envoi \|\| serie\.remplacee \|\| !serie\.file\.length\) return;/);
  assert.match(PAGE, /if \(serie\.remplacee\) return;\s+const raison/);
  // Quatrième relecture Codex : une série qui renvoie n'est plus « arrêtée » (pas de double envoi) ; une clôture arrivée ne laisse ni file ni « Un instant ».
  assert.match(PAGE, /serie\.envoi = true;\s+(?:\/\/[^\n]*\s+)*serie\.attend = false;/);
  assert.match(PAGE, /if \(ok\) \{ rangerCloturesArrivees\(\); rejouerClotureEvaluation\(\); \}/);
  assert.match(PAGE, /lu\.passage !== enCours && Array\.isArray\(lu\.file\) && lu\.file\.every\(x => x && x\.finir === true\)\) s\.removeItem\(cle\);/);
  // Codex B8 : la mesure du temps repart quand une activité commence depuis la carte, jamais onglet caché.
  assert.match(PAGE, /if \(actif\.dernier === null && document\.visibilityState !== "hidden"\) actif\.dernier = performance\.now\(\);\s+\}\s+function lancerDepuisCarte/);
  // Le moteur : une séance où seul le temps a compté se ferme et se compte, avec ses minutes.
  let p = P.ouvrirSeance(P.creerParcours(), CARTE, options({minutes: 10}));
  p = P.noterTemps(p, 12 * 60, {source: 1});
  assert.equal(P.etatSeance(p, CARTE, options({minutes: 10})).tempsEcoule, true);
  const fermee = P.fermerSeance(p, CARTE, options({force: true}));
  assert.equal(fermee.fermee, true);
  assert.deepEqual(fermee.parcours.seances, [JOUR]);
  assert.equal(fermee.parcours.journal.minutes[0], 12);
});

// Troisième relecture Codex, B7 : les fonctions de la page, jouées pour de
// vrai sur un faux « sessionStorage » — une file par passage.
test("la file d'un passage clos n'efface pas celle du passage suivant", () => {
  const debut = PAGE.indexOf("const CLE_FILE_EVALUATION =");
  const fin = PAGE.indexOf("// Une clôture demandée", debut);
  assert.ok(debut > 0 && fin > debut);
  const boite = new Map();
  const stockage = {
    get length() { return boite.size; },
    key: k => [...boite.keys()][k] ?? null,
    getItem: cle => (boite.has(cle) ? boite.get(cle) : null),
    setItem: (cle, valeur) => { boite.set(cle, String(valeur)); },
    removeItem: cle => { boite.delete(cle); }
  };
  const f = new Function("stockageSession", "codeDe", `let codeSuivi = "AAAA"; ${PAGE.slice(debut, fin)}
    return {rangerFileEvaluation, oublierFileEvaluation, fileRangeeEvaluation, changer: code => { codeSuivi = code; }};`)(() => stockage);
  const ancien = {code: "AAAA", passage: 5, file: [{passage: 5, finir: true}]};
  const neuf = {code: "AAAA", passage: 7, file: [{passage: 7, numero: 1, cle: "x"}, {passage: 7, numero: 2, cle: "y"}]};
  f.rangerFileEvaluation(ancien);
  f.rangerFileEvaluation(neuf);
  assert.equal(f.fileRangeeEvaluation(5).file.length, 1);
  assert.equal(f.fileRangeeEvaluation(7).file.length, 2);
  // La réponse tardive de l'ancien passage vide SA file : celle du suivant reste.
  ancien.file.length = 0;
  f.rangerFileEvaluation(ancien);
  assert.equal(f.fileRangeeEvaluation(5), null);
  assert.equal(f.fileRangeeEvaluation(7).file.length, 2);
  // Une série remplacée ne range plus rien.
  f.rangerFileEvaluation({code: "AAAA", passage: 7, file: [], remplacee: true});
  assert.equal(f.fileRangeeEvaluation(7).file.length, 2);
  // Le même élève qui revient garde tout ; un autre code ne lit rien (la suite : le test d'après).
  f.oublierFileEvaluation("AAAA");
  assert.equal(boite.size, 1);
  f.changer("BBBB");
  assert.equal(f.fileRangeeEvaluation(7), null);
  boite.clear();
  // Quatrième relecture Codex : une file rangée par la page d'avant (une seule clé, sans le code) est reprise sous la clé de son passage.
  f.changer("AAAA");
  boite.set("mathsgo-defi-calcul-evaluation-file", JSON.stringify({passage: 9, file: [{passage: 9, numero: 2, cle: "x"}, {passage: 9, numero: 3, cle: "y"}]}));
  assert.equal(f.fileRangeeEvaluation(8), null, "pas pour un autre passage");
  assert.equal(boite.size, 1);
  assert.equal(f.fileRangeeEvaluation(9).file.length, 2, "les deux réponses gardées avant la mise à jour sont retrouvées");
  assert.deepEqual([...boite.keys()], ["mathsgo-defi-calcul-evaluation-file:9"]);
  assert.equal(JSON.parse(boite.get("mathsgo-defi-calcul-evaluation-file:9")).code, "AAAA");
  boite.clear();
  // Cinquième relecture Codex : le même élève revient par Mon espace (billet) AVANT la reprise — l'ancienne file reste, et se retrouve.
  boite.set("mathsgo-defi-calcul-evaluation-file", JSON.stringify({passage: 9, file: [{passage: 9, numero: 2, cle: "x"}, {passage: 9, numero: 3, cle: "y"}]}));
  f.oublierFileEvaluation("AAAA");
  assert.equal(f.fileRangeeEvaluation(9).file.length, 2, "billet de Mon espace puis reprise : les deux réponses sont là");
  boite.clear();
  // Une ancienne file (rangée sans numéro de passage dans son nom) part aussi.
  boite.set("mathsgo-defi-calcul-evaluation-file", "{}");
  f.oublierFileEvaluation();
  assert.equal(boite.size, 0);
});

// 24/12/2026 : « Se déconnecter » (ou « Non, ce n'est pas moi », ou un autre
// code) ne perd plus les réponses pas encore parties, et l'élève suivant n'en
// voit ni n'en envoie aucune.
test("déconnexion : la file reste sans le code, pour son élève seulement, un jour au plus", () => {
  const debut = PAGE.indexOf("const CLE_FILE_EVALUATION =");
  const fin = PAGE.indexOf("function rejouerClotureEvaluation", debut);
  assert.ok(debut > 0 && fin > debut);
  const boite = new Map();
  const stockage = {
    get length() { return boite.size; },
    key: k => [...boite.keys()][k] ?? null,
    getItem: cle => (boite.has(cle) ? boite.get(cle) : null),
    setItem: (cle, valeur) => { boite.set(cle, String(valeur)); },
    removeItem: cle => { boite.delete(cle); }
  };
  const horloge = {t: 1e12, now() { return this.t; }};
  const f = new Function("stockageSession", "Date", `let codeSuivi = "AB2CD3"; let evaluation = null; let messageEvaluation = ""; const state = {running: true}; ${PAGE.slice(debut, fin)}
    return {rangerFileEvaluation, oublierFileEvaluation, fileRangeeEvaluation, rangerCloturesArrivees, changer: code => { codeSuivi = code; }};`)(() => stockage, horloge);
  const cle = "mathsgo-defi-calcul-evaluation-file:7";
  const serie = {code: "AB2CD3", passage: 7, file: [{passage: 7, numero: 6, cle: "x"}, {passage: 7, numero: 7, cle: "y"}]};
  f.rangerFileEvaluation(serie);
  // Il part : plus de code, ni de quoi le retrouver.
  f.changer("");
  f.oublierFileEvaluation();
  const garde = JSON.parse(boite.get(cle));
  assert.deepEqual(Object.keys(garde).sort(), ["depuis", "empreinte", "file", "passage"]);
  assert.ok(!boite.get(cle).includes("AB2CD3"));
  assert.ok(garde.empreinte >= 0 && garde.empreinte < 65536, "16 bits : des milliers de codes ont la même");
  assert.equal(f.fileRangeeEvaluation(7), null, "sans code, rien ne se lit");
  // La série encore en mémoire ne range plus rien.
  f.rangerFileEvaluation({code: "AB2CD3", passage: 7, file: []});
  assert.ok(boite.has(cle));
  // L'élève suivant : rien, même avec ce numéro de passage ; et sa sortie laisse la file au premier.
  f.changer("ZZ9YY8");
  f.oublierFileEvaluation("ZZ9YY8");
  assert.equal(f.fileRangeeEvaluation(7), null);
  f.rangerCloturesArrivees();
  f.changer("");
  f.oublierFileEvaluation();
  assert.equal(JSON.parse(boite.get(cle)).file.length, 2);
  // Le premier revient : ses deux réponses, à ce passage seulement.
  f.changer("AB2CD3");
  f.oublierFileEvaluation("AB2CD3");
  assert.equal(f.fileRangeeEvaluation(8), null);
  assert.deepEqual(f.fileRangeeEvaluation(7).file.map(x => x.numero), [6, 7]);
  assert.equal(JSON.parse(boite.get(cle)).code, "AB2CD3");
  // Un autre code entre SANS déconnexion (un billet) : pareil.
  f.changer("ZZ9YY8");
  f.oublierFileEvaluation("ZZ9YY8");
  assert.equal(JSON.parse(boite.get(cle)).code, undefined);
  // Un jour plus tard : plus rien.
  horloge.t += 25 * 3600 * 1000;
  f.changer("AB2CD3");
  assert.equal(f.fileRangeeEvaluation(7), null);
  f.oublierFileEvaluation("AB2CD3");
  assert.equal(boite.size, 0);
});

test("« Se déconnecter » passe par la question tant que des réponses attendent ; toute autre sortie ferme la question", () => {
  assert.match(PAGE, /sortie\.addEventListener\("click", demanderSortie\);/);
  assert.match(PAGE, /function demanderSortie\(\) \{\s*if \(sortieAttente\) return;\s*if \(!reponsesEnAttente\(\) && !reponsesRefusees\(\)\) \{ quitterSuivi\(\); return; \}/, "rien en attente : comme avant, un seul geste");
  assert.match(PAGE, /function quitterSuivi\(\) \{\s*fermerSortie\(\);/);
  assert.match(PAGE, /if \(gardeVisible \|\| sortieAttente\) return;/, "le clavier ne répond pas au calcul derrière la question");
});

// La relecture du 24/12, au vrai code de la page et sur un faux réseau.
function monterEnvois({evaluation = null, lue = false, passageVu = null} = {}) {
  const boite = new Map();
  const stockage = {
    get length() { return boite.size; }, key: k => [...boite.keys()][k] ?? null,
    getItem: cle => (boite.has(cle) ? boite.get(cle) : null), setItem: (cle, v) => { boite.set(cle, String(v)); }, removeItem: cle => { boite.delete(cle); }
  };
  const extrait = (de, a) => { const i = PAGE.indexOf(de), j = PAGE.indexOf(a, i); assert.ok(i > 0 && j > i, de); return PAGE.slice(i, j); };
  const m = {boite, horloge: {t: 1e12, now() { return this.t; }}, appels: [], minuteurs: [], departs: 0, boites: {}, lectures: 0, passageVu};
  const document = {getElementById: id => (m.boites[id] ||= {hidden: false, textContent: "", focus() {}, addEventListener() {}})};
  const window = {setInterval: () => 1, clearInterval() {}, clearTimeout: id => { m.minuteurs = m.minuteurs.filter(x => x.id !== id); },
    setTimeout: (f, ms) => { const id = m.minuteurs.length + 1 + m.appels.length * 100; m.minuteurs.push({id, f, ms}); return id; }};
  Object.assign(m, new Function("m", "stockageSession", "document", "window", "Date", "$", `
    let codeSuivi = "AB2CD3", evaluation = m.evaluation0, evaluationLue = m.lue0, messageEvaluation = "", numeroEvaluation = 0, quitte = 0;
    const state = {running: false}, MODE_PROF = false, actif = {}, performance = {now: () => 0};
    const envoisRetenus = () => false, renderParcours = () => {}, fermerPanneau = () => {}, assurerSeance = () => {}, finish = () => {};
    const fermerSeanceEchueApresPassage = () => false, lireEvaluation = () => { m.lectures += 1; }, renderBilanEvaluation = () => {};
    const calculsEvaluation = () => [1, 2, 3, 4, 5, 6].map(n => ({cle: "x", calcul: {}}));
    const appelEvaluation = corps => new Promise(rendre => { m.appels.push({corps, rendre}); });
    const recevoirEvaluation = () => true;
    const demarrerSerie = serie => { state.serie = {...serie}; state.running = true; };
    const quitterSuivi = () => { fermerSortie(); m.departs += 1; };
    ${extrait("const SORTIE_ATTENTE_MS", 'document.getElementById("sortie-attente-rester")')}
    ${extrait("const CLE_FILE_EVALUATION =", "function tempsRestantEvaluation")}
    ${extrait("const ESSAIS_EVALUATION", "// Le passage se clôt avant son dernier calcul")}
    function clorePassageEvaluation() {}
    function fermerSerieEvaluation() {}
    return {demanderSortie, suivreSortie, demarrerEvaluation, pomperEvaluation, rangerFileEvaluation, reponsesEnAttente, state,
      etat: (e, lu) => { evaluation = e; evaluationLue = lu; }};`)(Object.assign(m, {evaluation0: evaluation, lue0: lue}), () => stockage, document, window, m.horloge, () => ({})));
  m.repondre = async (statut, donnees = {ok: true}, reessai = null) => { m.appels.shift().rendre({statut, donnees, reessai}); await new Promise(r => setImmediate(r)); };
  m.serie = (passage, numeros) => ({genre: "evaluation", sorte: "officielle", passage, code: "AB2CD3", questions: [], reponses: [], essais: 0, envoi: false,
    file: numeros.map(numero => ({passage, numero, cle: "x"}))});
  m.range = passage => { const lu = JSON.parse(boite.get(`mathsgo-defi-calcul-evaluation-file:${passage}`) || "null"); return lu ? lu.file.map(x => x.numero) : []; };
  m.titre = () => (document.getElementById("sortie-attente").hidden ? "" : document.getElementById("sortie-attente-titre").textContent.replace(/\u00a0/g, " "));
  return m;
}
const EN_COURS = {id: 1, minutes: 0, passages: [], enCours: {id: 7, sorte: "officielle", ecoule: 0, reponses: [{juste: true}, {juste: true}, {juste: true}]}};

test("« La carte » puis « Je reprends » pendant l'attente : l'ancienne série n'efface plus la file de la nouvelle", async () => {
  const m = monterEnvois({evaluation: EN_COURS, lue: true});
  const ancienne = m.serie(7, [4]);
  m.rangerFileEvaluation(ancienne);
  m.pomperEvaluation(ancienne);
  m.demarrerEvaluation(EN_COURS, EN_COURS.enCours);
  const neuve = m.state.serie;
  assert.deepEqual(neuve.file.map(x => x.numero), [4]);
  neuve.file.push({passage: 7, numero: 5, cle: "x"});
  m.rangerFileEvaluation(neuve);
  await m.repondre(200);
  assert.deepEqual(m.range(7), [4, 5], "la réponse tardive de l'ancienne ne touche à rien");
  assert.equal(m.reponsesEnAttente(), 2);
  m.demanderSortie();
  assert.equal(m.departs, 0);
});

test("réponses refusées pendant l'attente : la page le dit au lieu de partir comme si tout était arrivé", async () => {
  for (const [raison, n, titre] of [["ferme", 2, "2 réponses ne sont pas arrivées"], ["etoile", 1, "Une réponse n’est pas arrivée"]]) {
    const m = monterEnvois({evaluation: EN_COURS, lue: true});
    const serie = m.serie(7, n === 2 ? [4, 5] : [4]);
    m.rangerFileEvaluation(serie);
    m.pomperEvaluation(serie);
    m.demanderSortie();
    await m.repondre(409, {ok: false, raison});
    m.suivreSortie();
    assert.equal(m.departs, 0, raison);
    assert.equal(m.titre(), titre);
    assert.match(m.boites["sortie-attente-texte"].textContent, raison === "ferme" ? /^C’est trop tard pour les envoyer\. Préviens ton professeur avant de partir\.$/ : /^Préviens ton professeur avant de partir\.$/);
    assert.equal(m.boites["sortie-attente-partir"].hidden, false);
    assert.equal(m.boites["sortie-attente-partir"].textContent, "Me déconnecter");
  }
});

test("page rechargée sans réseau : les réponses de l'onglet comptent, puis partent dès que le serveur répond", async () => {
  const m = monterEnvois();
  m.boite.set("mathsgo-defi-calcul-evaluation-file:7", JSON.stringify({code: "AB2CD3", passage: 7, file: m.serie(7, [4, 5]).file}));
  m.boite.set("mathsgo-defi-calcul-evaluation-file:9", JSON.stringify({empreinte: 1, depuis: m.horloge.t, passage: 9, file: m.serie(9, [1]).file}));
  assert.equal(m.reponsesEnAttente(), 2, "celles d'un autre élève ne comptent pas");
  m.demanderSortie();
  assert.equal(m.departs, 0);
  assert.ok(m.lectures > 0, "la page redemande l'état");
  m.etat(EN_COURS, true);
  m.horloge.t += 3000;
  m.suivreSortie();
  assert.deepEqual(m.appels.map(x => [x.corps.passage, x.corps.numero]), [[7, 4]]);
  await m.repondre(200);
  await m.repondre(200);
  m.suivreSortie();
  assert.equal(m.departs, 1);
  assert.equal(m.boite.size, 1, "la file de l'autre n'a pas bougé");
  // Le passage s'est clos entre-temps : dit, sauf ce que le serveur avait déjà.
  const n = monterEnvois();
  n.boite.set("mathsgo-defi-calcul-evaluation-file:7", JSON.stringify({code: "AB2CD3", passage: 7, file: n.serie(7, [4, 5]).file}));
  n.demanderSortie();
  n.etat({...EN_COURS, enCours: null, passages: [{id: 7, repondues: 4}]}, true);
  n.suivreSortie();
  assert.equal(n.titre(), "Une réponse n’est pas arrivée");
  assert.equal(n.departs, 0);
});

test("deux passages de suite comptent tous les deux ; le serveur qui demande d'attendre est écouté", async () => {
  const m = monterEnvois({evaluation: EN_COURS, lue: true});
  const un = m.serie(6, [30]), deux = m.serie(7, [4]);
  [un, deux].forEach(x => { m.rangerFileEvaluation(x); m.pomperEvaluation(x); });
  assert.equal(m.reponsesEnAttente(), 2);
  m.appels.reverse();
  await m.repondre(200);
  assert.equal(m.reponsesEnAttente(), 1, "le premier passage attend encore");
  m.demanderSortie();
  assert.equal(m.departs, 0);
  await m.repondre(429, {}, 60);
  for (let s = 0; s < 58; s += 1) { m.horloge.t += 1000; m.suivreSortie(); }
  assert.equal(m.appels.length, 0, "rien ne part avant la minute demandée");
  m.horloge.t += 8000;
  m.suivreSortie();
  assert.equal(m.appels.length, 1);
});
