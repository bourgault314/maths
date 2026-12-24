// Correctif « pour vérifier » de Défi calcul (09/12/2026, choix de Gwenaël).
//
// Un élève, en ceinture marron, rate « √□ = 6 » dans Mes calculs du jour ;
// la correction montre 36 ; « Un autre pareil, pour vérifier. » lui pose
// « √36 = □ ». Depuis la relecture Codex du lot « les retours » (07/12,
// point 3), le 2e calcul d'une étoile PAR CŒUR était le même fait (case
// déplacée, nombres inversés, ou le même calcul : 38 étoiles du CP à la 4e ;
// « Passer 10 avec 7 et 6 » : toujours le même calcul).
//
// Choix de Gwenaël (09/12, « Un autre fait, tout de suite ») :
//  1. le 2e calcul d'une étoile par cœur est un AUTRE fait de l'étoile :
//     jamais le même fait, jamais la même réponse, jamais les mêmes nombres ;
//  2. le fait raté revient le lendemain (inchangé) ;
//  3. pour toutes les étoiles, le 2e calcul n'est pas le « miroir » du
//     premier (les mêmes nombres, la réponse échangée : « 100 − 80 = □ »
//     puis « 100 − 20 = □ »).
// Le 2e calcul est tiré ici EXACTEMENT comme la page le tire (avant, les
// tests appelaient le tirage sans l'option de la page : ils passaient).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const PAGE = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");

// Les options de la page (les deux endroits où elle pose le 2e calcul).
const COMME_LA_PAGE = {memeSorte: true, autreFait: true};
const deuxieme = (cle, premier, graine) => CORE.genererUn(cle, graine, Object.assign({autreQue: premier}, COMME_LA_PAGE));

// Un lecteur de nombres écrit pour ce test (rien pris du moteur) : les
// nombres de l'énoncé et de la réponse, exposants compris, rangés.
const HAUTS = {"⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9"};
function nombres(calcul) {
  const plat = v => (v == null ? [] : Array.isArray(v) ? v.flatMap(plat) : typeof v === "object" ? Object.values(v).flatMap(plat) : [String(v)]);
  const texte = [calcul.texte, ...plat(calcul.reponse)].join(" ; ")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => ` ^${[...m].map(c => HAUTS[c]).join("")} `)
    .replace(/(\d)[   ](?=\d{3}(?!\d))/g, "$1");
  return (texte.match(/\d+(?:[.,]\d+)?/g) || []).map(n => String(Number(n.replace(",", ".")))).sort().join("|");
}
const memeReponse = (a, b) => JSON.stringify(a.reponse) === JSON.stringify(b.reponse);

const ETOILES = CARTE.modules.filter(m => m.construit).flatMap(m => Array.from({length: m.niveaux}, (_, i) => `${m.id}-${i + 1}`))
  .filter(cle => CORE.genererUn(cle, 1))
  // (Un petit problème de plus : une autre histoire, vérifiée par le test de son lot.)
  .filter(cle => !CORE.estProblemes(cle));
const PAR_COEUR = ETOILES.filter(cle => CORE.parFaits(cle));
const ESSAIS = 30;

test("toutes les étoiles, du CP à la 3e : le 2e calcul n'est jamais le même calcul, ni la même réponse, ni les mêmes nombres", () => {
  assert.ok(ETOILES.length >= 250, `${ETOILES.length} étoiles`);
  const fautes = [];
  for (const cle of ETOILES) {
    for (let i = 0; i < ESSAIS; i += 1) {
      const premier = CORE.calculDeRetour(cle, {jour: `2026-12-${String(1 + (i % 28)).padStart(2, "0")}`, empreinte: (i * 2654435761) >>> 0, compteur: i});
      if (!premier) continue;
      const second = deuxieme(cle, premier, (i * 40503 + 7) >>> 0);
      if (second.texte === premier.texte) fautes.push(`${cle} : le même calcul, ${premier.texte}`);
      // (Lot « les mots et le choix de l'opération » : un choix parmi quatre, la même opération dans une autre situation convient.)
      else if (memeReponse(second, premier) && !(/^O/.test(cle) && premier.choix)) fautes.push(`${cle} : la même réponse, ${premier.texte} puis ${second.texte}`);
      else if (nombres(second) === nombres(premier)) fautes.push(`${cle} : les mêmes nombres, ${premier.texte} puis ${second.texte}`);
    }
  }
  assert.deepEqual(fautes.slice(0, 20), []);
});

test("les étoiles par cœur : le 2e calcul est un AUTRE fait de l'étoile", () => {
  assert.ok(PAR_COEUR.length >= 38, `${PAR_COEUR.length} étoiles par cœur`);
  const fautes = [];
  for (const cle of PAR_COEUR) {
    for (let i = 0; i < ESSAIS; i += 1) {
      const premier = CORE.calculDeRetour(cle, {jour: "2026-12-10", empreinte: (i * 97 + 5) >>> 0, compteur: i});
      const second = deuxieme(cle, premier, (i * 7919 + 13) >>> 0);
      assert.equal(second.module, premier.module, cle);
      assert.equal(second.niveau, premier.niveau, cle);
      if (CORE.numeroDeRetour(second) === CORE.numeroDeRetour(premier)) fautes.push(`${cle} : ${premier.texte} puis ${second.texte}`);
    }
  }
  assert.deepEqual(fautes.slice(0, 20), []);
});

test("le cas de l'élève et les cas les plus visibles", () => {
  // Racines des carrés parfaits (la 4e) : « √□ = 6 » raté, jamais 36 ni 6 ensuite.
  const racines = Array.from({length: 400}, (_, g) => CORE.genererUn("X3-1", g + 1)).find(c => c.texte === "√□ = 6");
  assert.ok(racines, "« √□ = 6 » se tire");
  for (let g = 1; g <= 40; g += 1) {
    const second = deuxieme("X3-1", racines, g);
    assert.ok(!/(^|[^\d])(36|6)([^\d]|$)/.test(`${second.texte} ${second.reponse}`), second.texte);
  }
  // Passer 10 avec 7 et 6 (CP) : avant, toujours le même calcul.
  // Doubles de 25 à 90 (CE2) : avant, 3 fois sur 4 le même calcul.
  // Tables de 6 à 9 (CE1) : avant, 8 × 9 puis 9 × 8.
  for (const cle of ["A1-9", "M1-5", "M4-7"]) {
    for (let g = 1; g <= 40; g += 1) {
      const premier = CORE.genererUn(cle, g * 31);
      const second = deuxieme(cle, premier, g * 17 + 3);
      assert.notEqual(second.reponse, premier.reponse, `${cle} : ${premier.texte} puis ${second.texte}`);
      assert.notEqual(CORE.numeroDeRetour(second), CORE.numeroDeRetour(premier), `${cle} : ${premier.texte} puis ${second.texte}`);
    }
  }
});

test("les « miroirs » des étoiles de procédure sont écartés", () => {
  // Compléments à 100 : dizaines ; Toutes les tables dans tous les sens ;
  // Compléter à l'unité : dixièmes (8 à 11 % des fois avant).
  for (const cle of ["A2-2", "M4-2", "D5-1"]) {
    assert.equal(CORE.parFaits(cle), false, cle);
    for (let g = 1; g <= 80; g += 1) {
      const premier = CORE.genererUn(cle, g * 101);
      const second = deuxieme(cle, premier, g * 13 + 1);
      assert.notEqual(nombres(second), nombres(premier), `${cle} : ${premier.texte} puis ${second.texte}`);
    }
  }
});

test("le moteur : le 2e calcul d'un autre fait compte pour le fait raté, qui revient le lendemain", () => {
  let p = P.creerParcours();
  const gagne = "2026-12-07";
  const reponses = Array.from({length: CORE.tailleTentative("A1-1")}, () => ({juste: true, ms: 2000}));
  p = P.appliquerTentative(p, {module: "A1", niveau: 1, reponses}, {aujourdhui: gagne, carte: CARTE, palier: 8}).parcours;
  const J = "2026-12-20";
  const premier = CORE.calculDeRetour("A1-1", {jour: J, empreinte: 7, compteur: p.modules.A1.g[0]});
  const fait = CORE.numeroDeRetour(premier);
  assert.ok(fait > 0, premier.texte);
  let r = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: false, type: "F", ms: 3000, sorte: fait, carte: p.modules.A1.g[0]}, {aujourdhui: J, carte: CARTE});
  assert.ok(!r.refuse, r.refuse);
  assert.equal(r.mouvement.secondAVenir, true);
  p = r.parcours;
  const second = deuxieme("A1-1", premier, 99);
  assert.notEqual(CORE.numeroDeRetour(second), fait, `${premier.texte} puis ${second.texte}`);
  // La page envoie la sorte qui attend (le fait raté), pas celle du 2e calcul.
  r = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: true, deuxieme: true, premierLe: J, type: "F", ms: 3000, sorte: fait}, {aujourdhui: J, carte: CARTE});
  assert.ok(!r.refuse, r.refuse);
  assert.equal(r.mouvement.perdue, false);
  p = r.parcours;
  // Le lendemain, l'étoile revient sur le fait raté.
  const demain = P.ajouterJours(J, 1);
  const paquet = P.tirerCalculsDuJour(P.ouvrirSeance(p, CARTE, {aujourdhui: demain, palier: 8}), CARTE, {aujourdhui: demain, palier: 8});
  const sienne = paquet.find(e => e.module === "A1" && e.niveau === 1);
  assert.ok(sienne, "l'étoile revient le lendemain");
  assert.equal(sienne.sorte, fait);
  const revenu = CORE.calculDeRetour("A1-1", {jour: demain, empreinte: 7, compteur: p.modules.A1.g[0], sorte: sienne.sorte});
  assert.equal(CORE.numeroDeRetour(revenu), fait, `${premier.texte} puis demain ${revenu.texte}`);
});

test("la page tire le 2e calcul avec l'option « autre fait », aux deux endroits, et dit au moteur la sorte qui attend", () => {
  assert.doesNotMatch(PAGE, /memeFait/);
  assert.equal(PAGE.split("memeSorte: true, autreFait: true").length - 1, 2);
  // (Lot « petites réparations » : le premier passe par secondPasPose, jamais un calcul déjà posé.)
  assert.ok(PAGE.includes("{autreQue: calcul, memeSorte: true, autreFait: true, sauf: [...dejaPoses]}"));
  assert.ok(PAGE.includes("secondPasPose(question.calcul, serie.questions)"));
  assert.ok(PAGE.includes("sorteAttendue: CORE.numeroDeRetour(question.calcul)"));
  assert.ok(PAGE.includes("sorte: attendue || CORE.numeroDeRetour(calcul)"));
  // La copie du moteur pour le professeur est la même.
  assert.equal(readFileSync(new URL("../_serveur/public/prof/defi_calcul_core.js", import.meta.url), "utf8"),
    readFileSync(new URL("../outils/calcul_mental/defi_calcul_core.js", import.meta.url), "utf8"));
});
