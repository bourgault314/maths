// Défi conversions, lot 5 (06/12/2026) : les deux parcours de référence que
// le serveur de suivi doit garder À L'IDENTIQUE (_serveur/tests/lancer.php,
// « defi-conversions ») :
//  - parcours-reference-defi-conversions.json : un élève ordinaire, fabriqué
//    par les gestes du moteur (étoiles gagnées par « Je tente », une étoile
//    par cœur et ses faits, un retour raté puis retrouvé, une étoile partie,
//    une ceinture, des séances) ;
//  - parcours-pire-defi-conversions.json : le pire cas — les 64 étoiles, les
//    139 faits, les six ceintures, 150 séances, chaque champ à sa plus grande
//    largeur — pour mesurer les plafonds (2 000 clés, 60 000 octets).
// Lot F (12/12/2026, version 4) : l'ordinaire a quatre réponses fausses
// (une écrite, un « Je ne sais pas », une relier, un problème sans texte) ;
// le pire cas en a 100 (la borne), chaque nombre à sa plus grande largeur.
// Version 5 (24/12/2026) : le journal des étoiles et le carnet de l'année,
// notés par les gestes de l'ordinaire ; pleins dans le pire cas.
// tests/defi-conversions-lot-5-serveur.test.mjs vérifie que les deux fichiers
// sont à jour.
//
// Usage : node scripts/generer-parcours-reference-defi-conversions.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const charger = createRequire(import.meta.url);
const P = charger("../outils/conversions/defi_conversions_parcours.js");
const G = charger("../outils/conversions/conversions_generateurs.js");
const CARTE = charger("../outils/conversions/conversions_carte.js");

export function parcoursOrdinaire() {
  const J = "2026-12-01";
  const jour = n => P.ajouterJours(J, n);
  let p = P.creer();
  const gagner = (code, n) => {
    const e = CARTE.etoile(code);
    p = P.gagner(p, code, jour(n), {parTente: true, faits: e.parCoeur ? G.faitsEtoile(code) : null, parJour: e.parCoeur || 0}).parcours;
  };
  // Le premier jour : deux étoiles de la ceinture jaune, une leçon.
  p = P.noterLecon(p, "R1", "commencee", J);
  p = P.noterLecon(p, "R1", "finie", J);
  gagner("R1", 0);
  p = P.noterTenteRate(p, "R2", J);
  gagner("R2", 0);
  p = P.noterSeance(p, {id: 4242, posees: 0, justes: 0, tentes: 3, reussis: 2, lecons: 1, gagnees: 2, perdues: 0, secondes: 612}, J).parcours;
  // Le lendemain : les faits de R1 qui reviennent (un raté), R2 juste.
  P.faitsDeLEtoile(p, "R1").slice(0, 10).forEach((f, i) => { p = P.noterFait(p, "R1", f.fait, i !== 3, jour(1)); });
  p = P.noterRetour(p, "R2", "juste", jour(1));
  gagner("P1", 1);
  gagner("C1", 1);
  p = P.noterSeance(p, {id: 777, posees: 11, justes: 10, tentes: 2, reussis: 2, lecons: 0, gagnees: 2, perdues: 0, secondes: 600}, jour(1)).parcours;
  // Le jour d'après : C1 ratée deux fois, elle part ; un retour retrouvé.
  // Version 5 : les types de « J'apprends » (C1 perd les siens en partant).
  p = P.noterTypes(p, "C1", {1: "appris", 2: "ok"});
  p = P.noterRetour(p, "C1", "attend", jour(2), 2);
  p = P.noterRetour(p, "C1", "perdue", jour(2), 2);
  p = P.noterRetour(p, "P1", "attend", jour(2), 1);
  p = P.noterRetour(p, "P1", "retrouve", jour(2), 1);
  p = P.noterSeance(p, {id: 99001, posees: 14, justes: 11, tentes: 0, reussis: 0, lecons: 0, gagnees: 0, perdues: 1, secondes: 540}, jour(2)).parcours;
  // La ceinture jaune, gagnée plus tard (toutes ses étoiles tenues).
  ["C1", "C2", "D1", "Q1", "D2", "E1", "D7"].forEach(c => gagner(c, 3));
  p = P.noterTypes(p, "C1", {1: "appris", 2: "revoir"});
  p = P.noterTypes(p, "C2", {1: "ok", 2: "ok", 3: "revoir"});
  const paliers = {1: CARTE.etoilesDuPalier(1).map(e => e.code)};
  p = P.majCeintures(p, paliers, jour(3)).parcours;
  p = P.noterSeance(p, {id: 5, posees: 6, justes: 6, tentes: 9, reussis: 7, lecons: 2, gagnees: 7, perdues: 0, secondes: 1500}, jour(3)).parcours;
  // Lot F : quatre réponses fausses.
  p = P.noterRate(p, {code: "C3", activite: "tente", texte: "4,7 L = … cL", donnee: "47 cL", attendue: "470 cL"}, jour(3), {tirage: 31});
  p = P.noterRate(p, {code: "R1", activite: "apprends", texte: "Un trombone pèse environ 1 …", jnsp: true, attendue: "1 g"}, jour(3), {tirage: 32});
  p = P.noterRate(p, {code: "R1", activite: "entraine", texte: "", donnee: "", attendue: ""}, jour(3), {tirage: 33});
  p = P.noterRate(p, {code: "Q1", activite: "retour", texte: "Léa pose bout à bout une planche de 2 m et une planche de 40 cm.", donnee: "42 cm", attendue: "240 cm"}, jour(3), {tirage: 34});
  return P.pourServeur(p);
}

export function parcoursPire() {
  const p = P.creer();
  p.epoque = P.ORDRE_MAX;
  const D = "2026-12-31";
  P.CODES_GARDES.forEach(c => { p.etoiles[c] = [7, D, D, 9, 9, 2, 9, 999, 60, 1, D]; });
  CARTE.ETOILES.filter(e => e.parCoeur).forEach(e => {
    const f = {};
    G.faitsEtoile(e.code).forEach(k => { f[k] = [7, D, D]; });
    p.faits[e.code] = f;
  });
  p.ceintures = Array(6).fill(D);
  for (let i = 1; i <= P.SEUILS.seances; i += 1) {
    p.seances[String(i)] = [D, 999, 999, 99, 99, 99, 99, 99, P.SEUILS.secondes, P.ID_MAX - P.SEUILS.seances + i, P.ORDRE_MAX - P.SEUILS.seances + i];
  }
  // Lot F : 100 réponses fausses, chaque nombre à sa plus grande largeur
  // (six chiffres : le dernier mot de la première liste, « … », le mot, « … » ;
  // une rangée que le moteur aurait écrite — correctif après Codex, il
  // écarte les morceaux recollés).
  const R = P.RATES;
  const plein = n => Array.from({length: n * R.parNombre}, (_, k) => (k % 2 ? "…" : P.MORCEAUX[P.MORCEAUX.length - 1])).join("");
  const rangee = P.noterRate(P.creer(), {code: P.CODES_GARDES[P.CODES_GARDES.length - 1], activite: "retour", texte: plein(R.question), donnee: plein(R.reponse), attendue: plein(R.reponse)}, "2026-12-12", {tirage: 1}).rates["1"];
  if (!rangee || rangee.slice(R.texte).some(n => n < 100000)) throw new Error("le pire cas ne s'écrit pas");
  for (let i = 1; i <= R.garder; i += 1) {
    p.rates[String(i)] = [P.ID_MAX - R.garder + i, P.ORDRE_MAX - R.garder + i, P.CODES_GARDES.length, 99999, 4, ...rangee.slice(R.texte)];
  }
  // Version 5 : 2 000 nombres au journal (la marque, puis un geste par jour :
  // les jours, sept caractères avec leur virgule, y sont le plus nombreux
  // possible) ; 300 jours au carnet, tous à quatre chiffres.
  const T = P.GESTES;
  p.gestes = [T.coupe + T.jourMax - 1000];
  for (let i = 999; i >= 1; i -= 1) p.gestes.push(T.jour + T.jourMax - i, P.CODES_GARDES.length * T.base + T.regagnee);
  const C = P.SEUILS.carnet;
  for (let i = C.garder; i >= 1; i -= 1) p.carnet.push(T.jourMax + 1 - i, C.minutes, C.questions, C.questions);
  // Et les types de « J'apprends » : chaque nombre à sa plus grande largeur.
  p.types = P.CODES_GARDES.map(() => P.TYPES.max);
  return P.pourServeur(p);
}

export const CHEMIN = new URL("../_serveur/tests/parcours-reference-defi-conversions.json", import.meta.url);
export const CHEMIN_PIRE = new URL("../_serveur/tests/parcours-pire-defi-conversions.json", import.meta.url);

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(CHEMIN, JSON.stringify(parcoursOrdinaire(), null, 2) + "\n");
  writeFileSync(CHEMIN_PIRE, JSON.stringify(parcoursPire()) + "\n");
  console.log("_serveur/tests/parcours-reference-defi-conversions.json et parcours-pire-defi-conversions.json régénérés.");
}
