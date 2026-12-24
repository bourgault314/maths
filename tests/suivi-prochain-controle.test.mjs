// « Mon prochain contrôle » (24/12/2026, choix de Gwenaël).
//
// Le professeur choisit une date et des chapitres (Ma classe, onglet Cours) ;
// l'élève voit une ligne sous « Ma semaine » jusqu'au jour du contrôle, et la
// toucher montre les cours à revoir. L'écriture, les droits et la disparition
// du lendemain se testent sur un vrai serveur (_serveur/tests/lancer.php) ;
// ici, les deux pages, avec leurs fonctions telles qu'elles sont écrites.

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = chemin => readFileSync(join(racine, chemin), "utf8");
const eleve = lire("_serveur/public/index.php");
const prof = lire("_serveur/public/prof/index.php");

function fonction(page, nom) {
  const m = new RegExp(`(?:async )?function ${nom}\\(`).exec(page);
  assert.ok(m, `la page doit définir ${nom}()`);
  let profondeur = 0;
  for (let i = page.indexOf(") {", m.index) + 2; i < page.length; i += 1) {
    if (page[i] === "{") profondeur += 1;
    else if (page[i] === "}") { profondeur -= 1; if (!profondeur) return page.slice(m.index, i + 1); }
  }
  throw new Error("bloc non fermé");
}
const ligne = (page, debut) => page.slice(page.indexOf(debut), page.indexOf(";\n", page.indexOf(debut)) + 1);

function lesMots(maintenant) {
  const Vraie = Date;
  const Horloge = class extends Vraie { constructor(...a) { if (a.length) super(...a); else super(maintenant); } };
  return new Function("Date", `${["const JOUR_VALIDE =", "const MOIS =", "const JOURS_LETTRES =", "const majuscule ="].map(d => ligne(eleve, d)).join("\n")}
    ${["jourDeLAppareil", "jourValide", "controleLu", "motsDuControle"].map(n => fonction(eleve, n)).join("\n")}
    return {controleLu, motsDuControle};`)(Horloge);
}
const JEUDI = "2026-11-19T16:00:00";
const COURS = [{id: "4e-TRI", chapitre: "Le triangle rectangle"}, {id: "4e-PUI", chapitre: "Puissances"}];

test("la ligne de l'élève : aujourd'hui, demain, le jour de la semaine, puis la date", () => {
  const {motsDuControle} = lesMots(JEUDI);
  assert.deepEqual(motsDuControle("2026-11-19"), {titre: "Contrôle aujourd’hui", quand: "Jeudi 19 novembre."});
  assert.deepEqual(motsDuControle("2026-11-20"), {titre: "Contrôle demain", quand: "Vendredi 20 novembre."});
  assert.deepEqual(motsDuControle("2026-11-24"), {titre: "Contrôle mardi", quand: "24 novembre, dans 5 jours."});
  assert.deepEqual(motsDuControle("2026-11-26"), {titre: "Contrôle jeudi 26 novembre", quand: "Dans 7 jours."});
  assert.equal(motsDuControle("2026-12-01").titre, "Contrôle mardi 1er décembre");
});

test("relu du serveur ou de la copie : une vraie date, pas passée, et seulement des chapitres que l'élève a", () => {
  const {controleLu} = lesMots(JEUDI);
  assert.deepEqual(controleLu({jour: "2026-11-24", chapitres: ["4e-PUI", "3e-PYT", 3]}, COURS), {jour: "2026-11-24", chapitres: [COURS[1]]});
  assert.ok(controleLu({jour: "2026-11-19", chapitres: ["4e-TRI"]}, COURS), "le jour même : encore là");
  for (const [faux, cours] of [[null, COURS], ["x", COURS], [{jour: "2026-11-18", chapitres: ["4e-TRI"]}, COURS], [{jour: "2026-11-31", chapitres: ["4e-TRI"]}, COURS],
    [{jour: "2026-11-24", chapitres: "4e-TRI"}, COURS], [{jour: "2026-11-24", chapitres: ["3e-PYT"]}, COURS], [{jour: "2026-11-24", chapitres: ["4e-TRI"]}, null]]) {
    assert.equal(controleLu(faux, cours), null, JSON.stringify(faux));
  }
});

test("les deux pages : du texte, jamais du HTML ; la feuille se ferme avec la question de garde et le départ", () => {
  for (const nom of ["poserControle", "remplirControle"]) assert.doesNotMatch(fonction(eleve, nom), /innerHTML|insertAdjacentHTML/, nom);
  for (const nom of ["dessinerControle", "enregistrerControle"]) assert.doesNotMatch(fonction(prof, nom), /innerHTML|insertAdjacentHTML/, nom);
  assert.match(fonction(eleve, "fermerFeuille"), /fermerControle\(\);/);
  assert.match(fonction(eleve, "montrerGarde"), /fermerFeuille\(\);/);
  assert.match(fonction(eleve, "revenirAuCode"), /poserControle\(null, null\);/);
  assert.match(fonction(eleve, "garderCopie"), /copie\.controle = donnees\.controle;/);
  assert.match(eleve, /<button type="button" class="attend-ligne" id="controle" aria-haspopup="dialog" hidden>/);
});

test("Ma classe : la carte part avec la classe, « avant » accompagne l'envoi, un refus 409 pose l'état vrai", () => {
  assert.match(fonction(prof, "viderCarteJour"), /viderControle\(\);/);
  assert.match(fonction(prof, "poserCours"), /dessinerControle\(\);/);
  assert.match(fonction(prof, "enregistrerControle"), /appelBorne\("classes\.controle", \{classe_id: b\.classeId, controle: voulu, avant: b\.depart\}\)/);
  assert.match(fonction(prof, "enregistrerControle"), /erreur\.statut === 409 && erreur\.donnees\) \{ poser\(erreur\.donnees\.controle \|\| null/);
  assert.match(prof, /:not\(#cours-prof\):not\(#cours-controle\) \{ display: none !important; \}/);
});
