import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

// Défi conversions, lot B de l'audit du 12/12/2026 : la fiche d'un élève dans
// Ma classe (Où ça bloque + « À faire », comment il travaille, ses étoiles,
// ses 14 derniers jours puis toute l'année repliée). Aucune donnée nouvelle :
// les séances sont celles que le parcours v3 garde déjà (150 au plus). Ici,
// les règles de la page (recopiées telles quelles de
// _serveur/public/prof/index.php) ; la page, au navigateur :
// tests/defi-conversions-lot-5-ecrans.cjs (la fiche de Bryan).

const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const exiger = createRequire(import.meta.url);
const CONV = exiger("../_serveur/public/prof/defi_conversions_parcours.js");
const page = lire("_serveur/public/prof/index.php");

const morceau = (debut, fin) => {
  const a = page.indexOf(debut);
  const b = page.indexOf(fin, a);
  assert.ok(a > 0 && b > a, `trouvé : ${debut}`);
  return page.slice(a, b);
};
const code = morceau("  const A_FAIRE_CONV = Object.freeze(", "  // Le tableau des séances, jour par jour");
const R = new Function(`const BLOQUE_CONV = {tentes: 2, arrets: 3, perdues: 2};
  ${code}\nreturn {A_FAIRE_CONV, texteAFaireConv, insecablesConv, dureeConv, joursConv, ceQuIlAFaitConv};`)();

test("une phrase « À faire » pour chacune des 63 étoiles, et rien d'autre", () => {
  assert.deepEqual(Object.keys(R.A_FAIRE_CONV).sort(), CONV.CODES.slice().sort());
  Object.entries(R.A_FAIRE_CONV).forEach(([c, t]) => {
    assert.match(t, /^[a-zé]/, `${c} : commence en minuscule (la page met la majuscule)`);
    assert.doesNotMatch(t, /[.]$/, `${c} : pas de point final (la fin vient après)`);
    assert.doesNotMatch(t, /\b(avec lui|à côté de lui|le laisser|il a|il est)\b/, `${c} : des mots sans genre`);
    assert.ok(t.length <= 220, `${c} : une phrase courte (${t.length})`);
    // (« une feuille A4 », « une affiche A0 » : des formats de papier.)
    assert.doesNotMatch(t.replace(/(feuille|affiche|ramette) A[04]/g, ""), /\b[A-Z][0-9]{1,2}b?\b/, `${c} : aucun code d'étoile`);
  });
});

test("la fin de « À faire » suit la raison du blocage", () => {
  assert.match(R.texteAFaireConv("P1", {tentes: 3, arrets: 0, gagneeLe: null}), /^Reprendre[\s\S]*avant un nouveau « Je tente »\.$/);
  assert.match(R.texteAFaireConv("D2", {tentes: 0, arrets: 3, gagneeLe: null}), /refaire « J’apprends » ensemble\.$/);
  assert.match(R.texteAFaireConv("C1", {tentes: 0, arrets: 0, gagneeLe: "2026-11-02", perdues: 2}), /regagner l’étoile à « Je tente »\.$/);
  assert.equal(R.texteAFaireConv("ZZ", {}), "", "une étoile inconnue : rien");
});

test("les espaces qui ne se coupent pas", () => {
  assert.equal(R.insecablesConv("1 kg = 1 000 g"), "1 kg = 1 000 g");
  assert.equal(R.insecablesConv("« Je tente » raté 3 fois"), "« Je tente » raté 3 fois");
  assert.equal(R.dureeConv(9), "9 min");
  assert.equal(R.dureeConv(70), "1 h 10");
  assert.equal(R.dureeConv(120), "2 h");
});

test("les séances regroupées par jour, du plus récent au plus ancien", () => {
  const s = (jour, x) => Object.assign({jour, posees: 0, justes: 0, tentes: 0, reussis: 0, lecons: 0, gagnees: 0, perdues: 0, secondes: 0}, x);
  const jours = R.joursConv({seances: [s("2026-12-01", {posees: 6, justes: 4, secondes: 300}), s("2026-12-03", {tentes: 2, reussis: 1, secondes: 200}),
    s("2026-12-03", {tentes: 1, reussis: 1, gagnees: 1, secondes: 400})]});
  assert.deepEqual(jours.map(j => [j.jour, j.seances, j.minutes]), [["2026-12-03", 2, 10], ["2026-12-01", 1, 5]]);
  assert.equal(R.ceQuIlAFaitConv(jours[0]).replace(/ /g, " "), "« Je tente » réussi 2 fois sur 3 · +1 étoile");
  assert.equal(R.ceQuIlAFaitConv(jours[1]).replace(/ /g, " "), "conversions du jour 4/6");
  assert.equal(R.ceQuIlAFaitConv(Object.assign(jours[1], {posees: 0, tentes: 2, reussis: 0})).replace(/ /g, " "), "« Je tente » raté 2 fois");
});

test("lireConversions garde toutes les séances de travail (l'année), sans en demander de nouvelles", () => {
  const lecteur = morceau("  function lireConversions(brut) {", "  // Une étoile de Défi conversions, pour le professeur");
  assert.match(lecteur, /CONV\.listes\(parcours\)/);
  assert.match(lecteur, /CONV\.SEUILS\.seances/);
  // La fiche ne parle pas au serveur.
  const fiche = morceau("  function contenuConversions(eleve) {", "  // « 23 oct. »");
  assert.doesNotMatch(fiche, /api\(|fetch\(|innerHTML/);
});

test("relecture Codex : une journée compte au plus 24 h, le total des 14 jours ne cumule pas les arrondis, la coupure lit toutes les séances", () => {
  const s = (jour, secondes) => ({jour, posees: 1, justes: 1, tentes: 0, reussis: 0, lecons: 0, gagnees: 0, perdues: 0, secondes});
  const pleine = R.joursConv({seances: Array.from({length: 150}, () => s("2026-12-01", 7200))});
  assert.equal(pleine[0].minutes, 24 * 60, "150 séances de 2 h le même jour : 24 h, pas 300 h");
  assert.equal(pleine[0].secondes, 24 * 3600);
  // Trois jours de 90 s : 4 min 30 en tout, pas 3 × 2 min = 6 min.
  const trois = R.joursConv({seances: [s("2026-12-01", 90), s("2026-12-02", 90), s("2026-12-03", 90)]});
  assert.equal(Math.round(trois.reduce((t, j) => t + j.secondes, 0) / 60), 5);
  assert.equal(trois.reduce((t, j) => t + j.minutes, 0), 6, "(l'ancien calcul)");
  const fiche = morceau("  function contenuConversions(eleve) {", "  // « 23 oct. »");
  assert.match(fiche, /secondes14 \+= j\.secondes/);
  assert.match(fiche, /dureeConv\(secondes14 \/ 60\)/);
  const lecteur = morceau("  function lireConversions(brut) {", "  // Une étoile de Défi conversions, pour le professeur");
  assert.match(lecteur, /joursGardes = toutes\.map\(s => s\[I\.jour\]\)/, "la coupure : la plus ancienne séance gardée, avec ou sans travail");
});

test("relecture Codex : la coupure annoncée est la plus ancienne séance gardée", () => {
  // 150 séances : la plus ancienne n'a pas de travail (une séance ouverte et
  // fermée) ; les séances d'avant elle sont perdues, pas celles d'avant la
  // première séance de travail.
  let p = CONV.creer();
  p = CONV.noterSeance(p, {id: 1, posees: 0, justes: 0, tentes: 0, reussis: 0, lecons: 0, gagnees: 0, perdues: 0, secondes: 5}, "2026-06-01").parcours;
  for (let i = 0; i < 149; i += 1) p = CONV.noterSeance(p, {id: 10 + i, posees: 2, justes: 1, tentes: 0, reussis: 0, lecons: 0, gagnees: 0, perdues: 0, secondes: 300}, "2026-07-01").parcours;
  const I = CONV.I;
  const toutes = CONV.listes(p);
  assert.equal(toutes.length, 150);
  const joursGardes = toutes.map(x => x[I.jour]).filter(Boolean).sort();
  assert.equal(joursGardes[0], "2026-06-01");
});
