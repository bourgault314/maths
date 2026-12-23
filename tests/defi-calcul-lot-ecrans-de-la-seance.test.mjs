// Défi calcul, lot « écrans de la séance » (15/12/2026, étape 2 du plan de
// la relecture de l'audit GPT ; planche E1 validée par Gwenaël le 15/12) :
// la page de l'élève et sa feuille de style, lues telles qu'elles sont (sans
// navigateur), plus les petites fonctions de texte jouées. Les écrans
// eux-mêmes sont joués au navigateur par
// tests/defi-calcul-lot-ecrans-de-la-seance-ecrans.cjs.
//
//  1. la carte : le nom de la classe sous chaque ceinture (« CP » … « 2de »),
//     le compte dessous ;
//  2. le but du jour : une phrase sans case à cocher, « Aujourd'hui : une
//     étoile de la ligne … » ; coché à « Séance terminée » seulement quand
//     c'est fait (une étoile de la ligne gagnée) ;
//  3. « Je tente » allégé : ni « Calcul 1 sur 6 », ni la pastille, ni la
//     barre ; le calcul remonte ;
//  4. « Ma carte à apprendre » grandit au téléphone ;
//  5. « Arrêter la séance » devient « ← Revenir à la carte » ;
//  6. « Séance terminée » dit ce qui a été fait : « Aujourd'hui : N calculs
//     en M minutes », puis « En route » pour les étoiles travaillées et pas
//     gagnées.

import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const PAGE = lire("../outils/calcul_mental/defi_calcul_modules.html");
const CSS = lire("../outils/calcul_mental/defi_calcul.css");
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");

const corps = nom => {
  const debut = PAGE.indexOf(`function ${nom}(`);
  assert.ok(debut >= 0, `la page a ${nom}`);
  const suite = PAGE.slice(debut + 10).search(/\n {6}(?:\/\/[^\n]*\n {6})*(?:async )?function |\n {6}const [A-Za-z_]+ = /);
  return PAGE.slice(debut, suite < 0 ? undefined : debut + 10 + suite);
};
const soude = t => String(t);

test("1. la carte : la classe sous chaque ceinture, le compte dessous", () => {
  const carte = corps("renderCarte");
  assert.ok(carte.includes('classe.className = "ck-onglet-classe";'));
  assert.ok(carte.includes("classe.textContent = CORE.PALIERS[e.etage - 1].classes;"));
  assert.ok(carte.includes("bouton.append(ceintureDeLEtage(e, 34), classe, mot);"), "la ceinture, la classe, puis le compte");
  assert.ok(carte.includes('mot.textContent = e.ceinture ? "gagnée" : `${e.etoiles}/${e.total}`;'), "le compte reste");
  assert.deepEqual(CORE.PALIERS.map(p => p.classes), ["CP", "CE1", "CE2", "CM1", "CM2", "6e", "5e", "4e", "3e", "2de", "1re spé"]);
  assert.match(CSS, /\.ck-onglet-classe \{ display: block; color: var\(--ink\); font-size: 1\.22em; font-weight: 900;/);
});

test("2. le but du jour : une phrase sans case ; coché seulement quand une étoile de la ligne est gagnée", () => {
  assert.ok(corps("texteBut").includes("soude(`Aujourd’hui : une étoile de la ligne ${soudeCourts(but.ligne)}`)"));
  assert.match(PAGE, /<p id="acc-but" class="ck-but-jour" hidden><span id="acc-but-texte"><\/span><\/p>/);
  assert.ok(corps("renderCarte").includes('ecrireBut($("acc-but-texte"), s.but);'));
  const fait = corps("butFait");
  assert.ok(fait.includes('if (etatEtoile(but.module, but.niveau).etat === "gagnee") return true;'));
  // (Lot « petits défauts d'écran », 19/12/2026 : la ligne de la même ceinture.)
  assert.ok(fait.includes("return e && e.ligne === but.ligne && memeEtage(e);"), "une étoile de la même ligne (et de la même ceinture) suffit");
  assert.ok(fait.includes("const memeEtage = e => !Number.isInteger(but.etage) || e.etage === but.etage;"));
  const fin = corps("renderFinDeSeance");
  assert.ok(fin.includes("if (butFait(but)) {"), "la ligne du but seulement quand c'est fait");
  assert.ok(!fin.includes('coche.className = `ck-coche${fait'), "plus de case vide");
  assert.match(CSS, /\.ck-but-jour \{ display: flex;[^}]*font-weight: 750;[^}]*text-align: center; \}/);
});

test("3. « Je tente » allégé : ni compte, ni pastille, ni barre ; la flèche reste", () => {
  assert.ok(PAGE.includes('$("play").classList.toggle("tente-allege", serie.genre === "tente");'));
  assert.ok(CSS.includes("#play.tente-allege #question-count, #play.tente-allege #time, #play.tente-allege .progress-track { display: none; }"));
  // (La ligne du haut ne s'efface que quand la flèche est montée dans l'en-tête : élève connecté.)
  assert.ok(CSS.includes("body.en-tete-cadre.ligne-sous-titre #play.tente-allege .status { min-height: 0; height: 0; margin: 0; }"));
  assert.ok(CSS.includes("body.challenge-playing #play.tente-allege .expression { margin-top: 14px; }"));
  // Les ronds et « N justes pour l'étoile » restent.
  assert.ok(corps("renderPoints").includes("justes pour l’étoile"));
});

test("4. « Ma carte à apprendre » grandit au téléphone (2,2 fois au plus), puis rapetisse avec le reste", () => {
  const g = corps("grossirCarteParCoeur");
  assert.ok(g.includes('zone.classList.contains("dc-coeur-zone")'));
  assert.ok(g.includes("Math.min(2.2, Math.max(1,"));
  assert.ok(g.includes('zone.style.setProperty("--coeur-g", g.toFixed(2));'));
  const a = corps("ajusterRetenir");
  assert.ok(a.includes('$("retenir-image").style.removeProperty("--coeur-g");'));
  assert.ok(a.indexOf("grossirCarteParCoeur();") > a.indexOf("if (window.innerWidth > ECHELLE.telephone) return;"), "au téléphone seulement");
  assert.ok(a.indexOf("grossirCarteParCoeur();") < a.indexOf("setProperty(\"--retenir-z\""), "avant le rapetissement");
  assert.match(CSS, /\.dc-coeur \{[^}]*font-size: calc\(var\(--retenir-z, 1\) \* var\(--coeur-g, 1\) \* clamp\(\.88rem, 3\.4vw, 1\.2rem\)\);/);
});

test("5. « Arrêter la séance » devient « ← Revenir à la carte » (la séance reste ouverte)", () => {
  assert.ok(!/lienDiscret\("Arrêter la séance"/.test(PAGE));
  assert.equal((PAGE.match(/lienDiscret\("← Revenir à la carte", quitterSeance\)/g) || []).length, 4, "(lot « l’étoile qui a tenu » : la pause à la moitié de la séance aussi)");
  assert.ok(!corps("quitterSeance").includes("fermerSeance"), "rien n'est fermé");
});

test("6. « Séance terminée » : ce qui a été fait, puis « En route »", () => {
  const fin = corps("renderFinDeSeance");
  const ordre = ["texteDuTravail()", "Mes calculs du jour", "gagnée`", "étoiles gagnées", "\"En route\"", "butFait(but)", "Encore une séance"].map(t => fin.indexOf(t));
  assert.ok(ordre.every(i => i > 0), JSON.stringify(ordre));
  assert.deepEqual([...ordre].sort((a, b) => a - b), ordre);
  // La page compte les calculs, les étoiles travaillées et les « Je tente ».
  assert.ok(corps("marquerEtape").includes('if (type === "tente") state.seance.essais[cle] = (state.seance.essais[cle] || 0) + 1;'));
  assert.ok(/serie\.reponses\.push\([\s\S]{0,400}?\)\);\n\s+compterCalculDeSeance\(\);/.test(PAGE), "chaque premier essai compte");
  assert.ok(corps("compterCalculDeSeance").includes("if (!seanceCompte() || MODE_PROF) return;"));
  assert.ok(corps("nouvelleSeance").includes("faitGarde()"), "repris dans l'onglet après un rechargement");
  // Les textes, joués.
  const texteEnRoute = new Function("soude", `${corps("texteEnRoute")}; return texteEnRoute;`)(soude);
  assert.equal(texteEnRoute({pret: true}, 2), "Tu as vu tous les cas. « Je tente » : pas encore (2 essais). Demain, tu retentes.");
  assert.equal(texteEnRoute({pret: true}, 0), "Tu as vu tous les cas. Demain : « Je tente ».");
  assert.equal(texteEnRoute({enCours: true, reprise: 1}, 1), "La leçon est faite. Demain : les cas, puis « Je tente ».");
  assert.equal(texteEnRoute({enCours: true, reprise: 0}, 0), "La leçon est commencée. Demain, on reprend là où tu en étais.");
  assert.equal(texteEnRoute({rate: true}, 1), "« Je tente » : pas encore (1 essai). Demain : J’apprends.");
  const seance = {calculs: 46};
  const texteDuTravail = m => new Function("state", "soude", "minutesDeLaSeance", `${corps("texteDuTravail")}; return texteDuTravail();`)({seance}, soude, () => m);
  assert.equal(texteDuTravail(11), "Aujourd’hui : 46 calculs en 11 minutes");
  assert.equal(texteDuTravail(0), "Aujourd’hui : 46 calculs");
  seance.calculs = 1;
  assert.equal(texteDuTravail(1), "Aujourd’hui : 1 calcul en 1 minute");
  seance.calculs = 0;
  assert.equal(texteDuTravail(3), "", "rien quand aucun calcul");
});
