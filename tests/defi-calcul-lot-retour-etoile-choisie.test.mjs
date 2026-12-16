// Défi calcul, lot « revenir à l'étoile choisie » (16/12/2026, constat de
// Gwenaël : l'élève touche une étoile, ses calculs du jour passent d'abord,
// puis il retombait sur la carte, panneau fermé, et le « Continuer » du bilan
// lançait une AUTRE étoile). Planche validée le 16/12 (« oui, tu codes comme
// ça »). La page lue telle qu'elle est ; les écrans sont joués au navigateur
// par tests/defi-calcul-lot-retour-etoile-choisie-ecrans.cjs.
//
//  1. « Commencer » du panneau retient l'étoile, et le panneau le dit ;
//  2. le bilan : « Continuer — Tu voulais : … » (et « Continuer mon
//     parcours » de la pause) rouvre son panneau, sans la lancer ;
//  3. l'étoile est oubliée dès qu'une autre étape se lance, ou qu'on revient
//     à la carte ; pas en mode professeur, pas une étoile gagnée ou fermée,
//     pas quand la séance est finie.

import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";

const PAGE = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
const corps = nom => {
  const debut = PAGE.indexOf(`function ${nom}(`);
  assert.ok(debut >= 0, `la page a ${nom}`);
  const suite = PAGE.slice(debut + 10).search(/\n {6}(?:\/\/[^\n]*\n {6})*(?:async )?function |\n {6}const [A-Za-z_]+ = /);
  return PAGE.slice(debut, suite < 0 ? undefined : debut + 10 + suite);
};

test("1. « Commencer » du panneau retient l'étoile ; le panneau dit qu'on reviendra", () => {
  const panneau = corps("ouvrirPanneau");
  assert.match(panneau, /texteAvant\(s\.obligatoire\), " ", soude\("Ensuite, tu reviens ici\."\)/);
  assert.match(panneau, /\["Commencer", "", "primary", \(\) => \{ fermerPanneau\(false\); state\.etoileVoulue = \{module: id, niveau: n\}; lancerSeance\(\); \}\]/);
  assert.match(PAGE, /\n {8}etoileVoulue: null,\n/);
  assert.match(PAGE, /\n {8}panneauVoulu: false,\n/);
});

test("2. le bilan y ramène : le panneau de l'étoile, sa phrase, sans la lancer", () => {
  assert.match(corps("boutonContinuer"), /const voulue = etoileVoulueAJouer\(\);\n {8}if \(voulue\) return boutonVersVoulue\("Continuer", "primary ck-continuer", voulue\);/);
  assert.match(corps("basDeLaPause"), /if \(voulue\) bas\.push\(boutonVersVoulue\("Continuer mon parcours", "ck-encore-jour ck-continuer-parcours", voulue\)\);\n {8}else if \(suite\.type === "etoile"\)/);
  const vers = corps("boutonVersVoulue");
  assert.match(vers, /`Tu voulais : \$\{nomCompetence\(voulue\.module, voulue\.niveau\)\}`/);
  assert.match(vers, /state\.etoileVoulue = null;[\s\S]*state\.panneauVoulu = true;\n {10}ouvrirEtoileSurLaCarte\(voulue\);/);
  assert.doesNotMatch(vers, /lancerTentative|lancerApprends|lancerSerie/, "rien ne se lance");
  const panneau = corps("ouvrirPanneau");
  assert.match(panneau, /const voulue = state\.panneauVoulu;\n {8}state\.panneauVoulu = false;/, "la phrase une seule fois");
  assert.match(panneau, /soude\("Tes calculs du jour sont faits\."\)[\s\S]*soude\("Tu avais choisi cette étoile : c’est parti \?"\)/);
});

test("3. oubliée : une autre étape, la carte, le mode professeur, une étoile gagnée ou fermée, la séance finie", () => {
  for (const nom of ["lancerTentative", "lancerApprends", "lancerSerie", "quitterSeance"]) assert.match(corps(nom), /state\.etoileVoulue = null;/, nom);
  const jouer = corps("etoileVoulueAJouer");
  assert.match(jouer, /if \(!v \|\| MODE_PROF \|\| !PARCOURS\.seanceOuverte\(parcours, jourCourant\(\)\)\) return null;/);
  assert.match(jouer, /e\.etat !== "gagnee" && e\.etat !== "fermee"/);
  // (« Finir » et « Encore des calculs du jour » ne l'oublient pas : on y
  // revient après.)
  assert.doesNotMatch(corps("lancerCalculsDuJour"), /etoileVoulue/);
  assert.doesNotMatch(corps("boutonFinirDuJour"), /etoileVoulue/);
});
