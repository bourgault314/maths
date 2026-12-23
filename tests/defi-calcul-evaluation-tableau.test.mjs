// Défi calcul — l'évaluation personnalisée, lot 4 (19/12/2026) : le tableau
// à projeter et les résultats du professeur. Les fonctions de calcul de
// Ma classe, jouées pour de vrai (toute la chaîne au navigateur :
// tests/defi-calcul-lot-evaluation-ecrans.cjs).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const PROF = readFileSync(join(racine, "_serveur/public/prof/index.php"), "utf8");
const debut = PROF.indexOf("  // Les chiffres de la classe, sans un prénom");
const fin = PROF.indexOf("  // --- Les résultats du professeur");
assert.ok(debut > 0 && fin > debut);
const F = new Function(`const nomEvalEleve = e => (e.prenom ? e.prenom + (e.initiale ? " " + e.initiale + "." : "") : "(sans prénom)");
  ${PROF.slice(debut, fin)}
  return {chiffresEvalCalcul, classementEvalCalcul, resultatsEvalCalcul};`)();

const passe = (justes, etat = "fini", repondues = 30) => ({etat, justes, repondues, total: 30});
const classe = scores => ({inscrits: scores.length + 1, reglage: {calculs: 30},
  eleves: scores.map((v, i) => ({prenom: `E${String(i).padStart(2, "0")}`, initiale: "", officielle: v === null ? null : typeof v === "number" ? passe(v) : v})).concat([{prenom: "Absent", initiale: "", officielle: null}])});

test("les chiffres de la classe : finis, pourcentage, moyenne, médiane, six tranches qui couvrent tous les scores", () => {
  const c = F.chiffresEvalCalcul(classe([30, 25, 12, 0, passe(3, "en-cours", 5), passe(4, "close", 10)]));
  assert.equal(c.inscrits, 7);
  assert.equal(c.commences, 6);
  assert.equal(c.finis, 5, "un passage arrêté compte comme fini, un passage en cours non");
  assert.equal(c.pourcent, Math.round(100 * 74 / 135));
  assert.equal(c.moyenne, 71 / 5);
  assert.equal(c.mediane, 12);
  assert.equal(c.meilleur, 30);
  assert.equal(c.plusBas, 0);
  assert.deepEqual(c.tranches.map(t => [t.de, t.a]), [[0, 4], [5, 9], [10, 14], [15, 19], [20, 24], [25, 30]]);
  assert.equal(c.tranches.reduce((n, t) => n + t.n, 0), 5, "chaque score est dans une tranche, une seule");
  // Personne n'a commencé : rien à diviser.
  const vide = F.chiffresEvalCalcul(classe([null, null]));
  assert.equal(vide.pourcent, null);
  assert.equal(vide.moyenne, null);
  assert.equal(vide.total, 30);
  // Une liste courte (6 calculs) : les tranches s'arrêtent à 6.
  const court = F.chiffresEvalCalcul({inscrits: 2, eleves: [{prenom: "A", officielle: {etat: "fini", justes: 6, repondues: 6, total: 6}}]});
  assert.equal(court.tranches[court.tranches.length - 1].a, 6);
  assert.equal(court.tranches.reduce((n, t) => n + t.n, 0), 1);
});

test("le classement : jamais plus de la moitié de ceux qui ont fini, les ex æquo ensemble, personne en cours", () => {
  const e = classe([30, 28, 28, 20, 15, 10, 5, 2, passe(29, "en-cours", 29)]);
  assert.deepEqual(F.classementEvalCalcul(e, 3).map(x => [x.rang, x.nom, x.justes]), [[1, "E00", 30], [2, "E01", 28], [2, "E02", 28]]);
  // 8 demandés, 8 ont fini : 4 au plus — les quatre derniers ne sont jamais affichés.
  assert.deepEqual(F.classementEvalCalcul(e, 8).map(x => x.nom), ["E00", "E01", "E02", "E03"]);
  // La coupe tombe entre deux ex æquo : ils sont tous cachés.
  assert.deepEqual(F.classementEvalCalcul(classe([30, 28, 28, 28, 10, 5]), 3).map(x => x.nom), ["E00"]);
  assert.deepEqual(F.classementEvalCalcul(classe([20, 20]), 3), [], "deux ex æquo sur deux : personne");
  assert.deepEqual(F.classementEvalCalcul(classe([20]), 3), [], "un seul élève : pas de classement");
  assert.deepEqual(F.classementEvalCalcul(classe([20, 10]), 8).map(x => x.nom), ["E00"]);
});

test("des nombres de calculs différents (liste de chacun) : tout se compare en pourcentage (relecture Codex)", () => {
  const e = {inscrits: 3, reglage: {calculs: 30}, eleves: [
    {prenom: "Lilas", initiale: "", officielle: {etat: "fini", justes: 6, repondues: 6, total: 6}},
    {prenom: "Anis", initiale: "", officielle: {etat: "fini", justes: 15, repondues: 30, total: 30}},
    {prenom: "Zia", initiale: "", officielle: {etat: "en-cours", justes: 1, repondues: 2, total: 40}}]};
  const c = F.chiffresEvalCalcul(e);
  assert.equal(c.pourcentages, true);
  assert.equal(c.total, 100);
  assert.equal(c.moyenne, 75, "100 % et 50 % : 75 %, pas 10,5 sur 30");
  assert.equal(c.mediane, 75);
  assert.equal(c.meilleur, 100);
  assert.equal(c.tranches[c.tranches.length - 1].a, 100);
  assert.equal(c.tranches.reduce((n, t) => n + t.n, 0), 2);
  assert.equal(c.pourcent, Math.round(100 * 22 / 38), "le pourcentage de réponses justes reste celui des réponses données");
  // Lilas (6 sur 6) passe devant Anis (15 sur 30).
  const quatre = {eleves: e.eleves.slice(0, 2).concat([
    {prenom: "Bo", initiale: "", officielle: {etat: "fini", justes: 3, repondues: 6, total: 6}},
    {prenom: "Cy", initiale: "", officielle: {etat: "fini", justes: 3, repondues: 30, total: 30}}])};
  assert.deepEqual(F.classementEvalCalcul(quatre, 1).map(x => [x.rang, x.nom, x.valeur, x.pourcentages]), [[1, "Lilas", 100, true]]);
  assert.deepEqual(F.classementEvalCalcul(quatre, 3).map(x => x.nom), ["Lilas"], "Anis et Bo à 50 % : ex æquo à la coupe, cachés tous les deux");
  // Un passage en cours ne change pas le barème des passages finis.
  const meme = F.chiffresEvalCalcul({inscrits: 3, eleves: [e.eleves[1], {prenom: "D", officielle: {etat: "fini", justes: 20, repondues: 30, total: 30}}, e.eleves[2]]});
  assert.equal(meme.pourcentages, false);
  assert.equal(meme.total, 30);
  assert.equal(meme.moyenne, 17.5);
});

test("les résultats : la grille par étoile, les erreurs de chacun, les groupes de besoin et l'erreur la plus fréquente", () => {
  const r = (cle, juste, reponse = "", texte = `calcul ${cle}`) => ({cle, juste, reponse, texte, attendu: "ok"});
  const contenu = {commune: ["a-1", "b-2", "c-1"], eleves: [
    {prenom: "Noah", initiale: "", passages: [{sorte: "entrainement", etat: "fini", justes: 0, total: 3, repondues: 3, reponses: [r("a-1", false, "99")]},
      {sorte: "officielle", etat: "fini", justes: 1, total: 3, repondues: 3, reponses: [r("b-2", false, "7"), r("a-1", true), r("c-1", false, "")]}]},
    {prenom: "Inès", initiale: "B", passages: [{sorte: "officielle", etat: "fini", justes: 2, total: 3, repondues: 3, reponses: [r("a-1", true), r("b-2", false, "7"), r("c-1", true)]}]},
    {prenom: "Tom", initiale: "", passages: [{sorte: "officielle", etat: "close", justes: 0, total: 3, repondues: 1, reponses: [r("b-2", false, "8")]}]},
    {prenom: "Zoé", initiale: "", passages: []}]};
  const ordre = [{cle: "c-1", etage: 1}, {cle: "a-1", etage: 2}, {cle: "b-2", etage: 2}];
  const res = F.resultatsEvalCalcul(contenu, ordre);
  assert.equal(res.commune, true);
  assert.deepEqual(res.colonnes, [{cle: "c-1", etage: 1}, {cle: "a-1", etage: 2}, {cle: "b-2", etage: 2}], "les colonnes dans l'ordre de la carte");
  const noah = res.eleves[0];
  assert.deepEqual(noah.erreurs.map(x => x.cle), ["b-2", "c-1"], "l'entraînement ne compte pas : seulement le jour de l'évaluation");
  assert.deepEqual(noah.parCle.get("a-1"), {posees: 1, justes: 1});
  assert.equal(res.eleves[3].passage, null);
  // b-2 : ratée par les trois ; « 7 » donné deux fois.
  assert.deepEqual(res.etoiles.map(g => [g.cle, g.rates.length, g.eleves, g.reussite]), [["b-2", 3, 3, 0], ["c-1", 1, 2, 50], ["a-1", 0, 2, 100]]);
  assert.deepEqual(res.etoiles[0].rates, ["Noah", "Inès B.", "Tom"]);
  assert.deepEqual(res.etoiles[0].frequente, {reponse: "7", fois: 2});
  assert.equal(res.etoiles[1].frequente, null, "une réponse vide, ou donnée une seule fois, n'est pas « la plus fréquente »");
  // Une étoile posée deux fois au même élève (liste courte) : ratée dès qu'une des deux l'est, comptée une fois.
  const deux = F.resultatsEvalCalcul({commune: null, eleves: [{prenom: "A", passages: [{sorte: "officielle", etat: "fini", justes: 1, total: 2, repondues: 2, reponses: [r("a-1", true), r("a-1", false, "3")]}]}]}, ordre);
  assert.equal(deux.commune, false);
  assert.deepEqual(deux.etoiles.map(g => [g.cle, g.rates, g.eleves]), [["a-1", ["A"], 1]]);
});

test("la page : aucun prénom au tableau sans un clic, les étoiles s'ouvrent, rien de neuf demandé au serveur", () => {
  const lot = PROF.slice(PROF.indexOf("  // Évaluation personnalisée, lot 4 (19/12/2026, planche T-v4"), PROF.indexOf("  async function donnerListeEvalCalcul"));
  const tableau = lot.slice(lot.indexOf("  function dessinerTableauEval()"), lot.indexOf("  // Après chaque état du serveur qui change"));
  // Dans le tableau, un prénom ne vient que du classement, et seulement s'il est demandé.
  assert.equal((tableau.match(/nomEvalEleve|\.prenom|x\.nom/g) || []).length, 1);
  assert.match(tableau, /if \(tableauEvalClassement\) \{\s+const rangs = classementEvalCalcul\(e, tableauEvalClassement\);/);
  assert.match(lot, /function ouvrirTableauEval\(\) \{\s+const d = \$\("dcv-tableau"\);\s+tableauEvalClassement = 0;/, "le tableau s'ouvre toujours sans classement");
  assert.match(lot, /d\.addEventListener\("close", \(\) => \{ tableauEvalClassement = 0; d\.textContent = ""; \}\);/);
  // Relecture Codex : changer de classe ou d'onglet, perdre le droit d'écriture, se déconnecter, un refus du serveur — plus un résultat ni un tableau.
  assert.match(PROF, /\$\("dc-eval-cours"\)\.textContent = "";\s+oublierLot4Eval\(\);/);
  assert.match(PROF, /function viderZonesCalcul\(\) \{[\s\S]{0,700}?oublierEvalCalcul\(\);\s+\}/);
  assert.match(PROF, /const ecriture = droitClasse !== "lecture";\s+(?:\/\/[^\n]*\s+)*if \(!ecriture\) oublierEvalCalcul\(\);/);
  // (Deuxième relecture : un refus oublie aussi l'état mémorisé ; une demande périmée ne touche à rien ; La classe, Élèves, Réglages nettoient.)
  assert.match(PROF, /const refusEval = erreur => Boolean\(erreur\) && \(erreur\.statut === 401 \|\| erreur\.statut === 403 \|\| erreur\.statut === 404\);/);
  assert.match(PROF, /function refusLot4Eval\(erreur\) \{\s+if \(refusEval\(erreur\)\) oublierEvalCalcul\(\);/);
  assert.match(PROF, /function oublierEvalCalcul\(\) \{[\s\S]{0,300}?evalCalcul = null;[\s\S]{0,400}?oublierLot4Eval\(\);/);
  // (Troisième relecture : TOUS les appels evalcalcul.* passent par apiEval ; un refus pour la classe affichée oublie tout, un refus périmé rien ; une lecture partie avant un oubli n'est plus posée.)
  assert.equal((PROF.match(/\bapi\("evalcalcul\./g) || []).length, 0);
  assert.equal((PROF.match(/apiEval\("evalcalcul\.(etat|contenu)"/g) || []).length, 3);
  assert.match(PROF, /try \{ donnees = await apiEval\(action, Object\.assign\(\{classe_id: classeId\}, corps \|\| \{\}\)\); \} finally \{ atterrir\(\); \}/);
  assert.match(PROF, /try \{ donnees = await api\(action, corps\); \} catch \(erreur\) \{\s+if \(perimee\(\)\) throw erreurPerimee\(\);\s+refusLot4Eval\(erreur\);\s+throw erreur;\s+\}\s+if \(perimee\(\)\) throw erreurPerimee\(\);\s+return donnees;/);
  // (Quatrième relecture : réussie ou refusée, une réponse arrivée après un départ est périmée — rien posé, rien dit, pas de déconnexion ; chaque départ change la génération.)
  assert.match(PROF, /const perimee = \(\) => generation !== generationEvalCalcul \|\| !classe \|\| classe\.id !== classeId;/);
  assert.match(PROF, /function oublierLot4Eval\(\) \{\s+(?:\/\/[^\n]*\s+)*generationEvalCalcul \+= 1;\s+oublierResultatsEval\(\);\s+fermerTableauEval\(\);\s+fermerProjectionEval\(\);\s+\}/);
  // (23/12/2026 : une lecture ratée se dit, se réessaie — sauf un refus — et son message s'en va à la lecture réussie suivante.)
  assert.match(PROF, /catch \(erreur\) \{\s+if \(!erreur\.perimee\) \{\s+surErreur\(erreur, "message-dc-eval"\);\s+retenirPanneEval\(\);\s+relireEvalPlusTard\(erreur\);\s+\}\s+\}/);
  assert.match(PROF, /function recevoirEvalCalcul\(donnees\) \{\s+effacerPanneEval\(\);/);
  // (Septième relecture : un geste « en vol » empêche toute lecture, même après un départ et un retour ; périmé, il fait relire ; réussi, les résultats affichés se redemandent.)
  assert.match(PROF, /if \(erreur\.perimee\) \{ relireEvalSiOublie\(\); return false; \}/);
  assert.match(PROF, /const gesteEvalEnVol = \(\) => Boolean\(evalCalculOccupe\) \|\| gestesEvalEnVol > 0;/);
  assert.match(PROF, /if \(evalResultats \|\| resultatsEvalDemandes !== null\) \{\s+const id = evalResultats \? evalResultats\.id : resultatsEvalDemandes;\s+oublierResultatsEval\(\);\s+if \(evaluationGardeeEval\(id\)\) voirResultatsEval\(id\);\s+\}/);
  assert.match(PROF, /catch \(erreur\) \{ if \(!erreur\.perimee && !ailleurs\(\)\) surErreur\(erreur, "message-dc-eval"\); \}/);
  assert.match(lot, /if \(erreur\.perimee\) return;/);
  // (Cinquième relecture : un état demandé avant celui déjà reçu — lecture partie avant « Effacer », arrivée après — n'est pas posé.)
  assert.match(PROF, /if \(numero < etatEvalRecu\) return;\s+etatEvalRecu = numero;\s+recevoirEvalCalcul\(donnees\);/);
  assert.match(PROF, /if \(numero >= etatEvalRecu\) \{ etatEvalRecu = numero; recevoirEvalCalcul\(donnees\); \}/);
  assert.equal((PROF.match(/numeroEtatEval \+= 1;\s+const numero = numeroEtatEval;/g) || []).length, 2);
  // (Sixième relecture : partir oublie AUSSI l'état mémorisé ; revenir le redemande ; pas de lecture pendant un geste ; un geste raté fait relire.)
  assert.match(PROF, /if \(vue !== "appli" \|\| appliAffichee !== "defi-calcul"\) oublierEvalCalcul\(\);\s+else relireEvalSiOublie\(\);/);
  assert.match(PROF, /function relireEvalSiOublie\(\) \{\s+if \(evalCalculDeLaClasse\(\) \|\| !classe \|\| !evalCalculPermis\(\) \|\| !\$\("dc-eval"\)\.open \|\| \$\("dc-eval"\)\.hidden\) return;\s+poserEvalCalcul\(\);/);
  assert.match(PROF, /if \(!bloc\.open\) return;\s+relireEvalSiOublie\(\);/);
  assert.match(PROF, /async function lireEvalCalcul\(\) \{\s+(?:\/\/[^\n]*\s+)*if \(gesteEvalEnVol\(\)\) return;/);
  assert.equal((PROF.match(/if \(document\.visibilityState === "hidden" \|\| gesteEvalEnVol\(\)\) \{ recevoirEvalCalculPlusTard\(\); return; \}/g) || []).length, 2);
  assert.match(PROF, /surErreur\(erreur, "message-dc-eval"\);\s+(?:\/\/[^\n]*\s+)*lireEvalCalcul\(\)\.catch\(suite => \{\s+if \(suite && suite\.perimee\) return;\s+if \(refusEval\(erreur\)\) retenirPanneEval\(\);\s+relireEvalPlusTard\(suite\);\s+\}\);\s+return false;/);
  // Une réponse tardive (« Cacher », aller-retour entre deux classes, évaluation effacée) n'est plus posée.
  assert.match(lot, /function oublierResultatsEval\(\) \{\s+demandeResultatsEval \+= 1;/);
  assert.match(lot, /const ailleurs = \(\) => numero !== demandeResultatsEval \|\| !classe \|\| classe\.id !== classeId \|\| !evalCalculPermis\(\) \|\| !evaluationGardeeEval\(id\);/);
  // Une autre évaluation projetée : le classement demandé pour la précédente se cache.
  assert.match(lot, /if \(tableauEvalId !== e\.id\) \{ tableauEvalId = e\.id; tableauEvalClassement = 0; \}/);
  // Les seules actions du serveur : celles du lot 3.
  assert.deepEqual([...new Set(lot.match(/"evalcalcul\.[a-z]+"/g))], ['"evalcalcul.contenu"']);
  // Chaque étoile est un lien vers l'étoile en mode professeur.
  assert.match(lot, /function lienEtoileEval\(cle, texte\) \{\s+const x = etoileDeCleEval\(cle\);\s+const lien = lienEtoileCalcul\(x\);/);
  assert.ok((lot.match(/lienEtoileEval\(/g) || []).length >= 6);
});
