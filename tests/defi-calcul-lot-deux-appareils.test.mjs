// Défi calcul, lot « deux appareils » (29/11/2026) — vieux code B4 et G2,
// rapport C de l'audit du 28/11 (« Deux appareils peuvent masquer une
// difficulté »). Un téléphone resté hors connexion, un onglet resté ouvert
// depuis la veille et l'ordinateur du collège, partis du même état : leur
// fusion, dans les deux ordres, doit garder ce qu'un seul appareil aurait
// gardé.
//  1. deux essais joués chacun de son côté comptent pour deux (identifiants
//     courts d'essai, `es`) ; le même essai revu deux fois, pour un ;
//  2. une réussite plus récente n'est jamais effacée par un vieux raté
//     (le dernier geste réglé de l'étoile, `w`) ;
//  3. le jour du dernier « Je tente » raté ne recule jamais ;
//  4. l'ordre des gestes compte pour les pertes et les regains ; le même
//     jour, le plus prudent (un calcul faux avant une réussite, une perte
//     avant les deux) — un regain vient après la perte ;
//  5. la version 15 se relit sans rien perdre ; la page du professeur dit
//     la règle du 29/11 (« ratée au retour, elle est partie »).
// Rouge sur le main du jour (eb94f33), vert avec le lot.

import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const copie = x => JSON.parse(JSON.stringify(x));

// Deux onglets : deux sources (chaque onglet tire la sienne).
const TELEPHONE = 1137;
const COLLEGE = 4821;
const o = (jour, source) => ({aujourdhui: jour, carte: CARTE, source});
const six = () => Array.from({length: 6}, () => ({juste: true, ms: 1500}));
const deuxFaux = () => [{juste: false, ms: 1500}, {juste: false, ms: 1500}];
const exiger = (r, quoi) => { assert.equal(r.refuse, undefined, `${quoi} : ${r.refuse}`); return r.parcours; };
const [M, N] = ["A1", 1]; // « Sommes jusqu'à 10 »
const tenter = (p, jour, source, reussi) => exiger(P.appliquerTentative(p, {module: M, niveau: N, reponses: reussi ? six() : deuxFaux(), causes: reussi ? {} : {1: 2}}, o(jour, source)), `« Je tente » le ${jour}`);
const arreter = (p, jour, source) => exiger(P.appliquerSerie(p, {module: M, niveau: N, genre: "apprends", manip: true, tempsFini: true,
  reponses: Array.from({length: 4}, () => ({juste: false, outil: "perles"}))}, o(jour, source)), `J'apprends le ${jour}`);
const repondre = (p, jour, source, juste) => {
  const l = P.normaliserParcours(p, {aujourdhui: jour}).modules[M];
  const deuxieme = Boolean(l.x[N - 1] & 2);
  return exiger(P.appliquerRetour(p, {module: M, niveau: N, juste, ms: 1500, deuxieme, premierLe: deuxieme ? l.q[N - 1] : undefined, cause: juste ? 0 : 1}, o(jour, source)), `retour le ${jour}`);
};
const rater = (p, jour, source) => repondre(repondre(p, jour, source, false), jour, source, false);
// Ce que la page du professeur lit (resumeProf), pour l'étoile.
function vue(p, jour) {
  const m = P.resumeProf(p, CARTE, jour).modules.find(x => x.id === M);
  const i = N - 1;
  return {boite: m.boites[i], grille: m.grille[i], tentes: m.tentes[i], tenteLe: m.tenteLe[i], arrets: m.arrets[i], perdues: m.perdues[i], retour: m.echeances[i]};
}
// La fusion dans les deux ordres : la même ; puis ce que lit le professeur.
function fusion(a, b, jour) {
  const ab = P.fusionner(a, b, {aujourdhui: jour, carte: CARTE});
  const ba = P.fusionner(b, a, {aujourdhui: jour, carte: CARTE});
  assert.deepEqual(ab, ba, "fusion(téléphone, collège) = fusion(collège, téléphone)");
  assert.deepEqual(P.fusionner(ab, a, {aujourdhui: jour, carte: CARTE}), ab, "le téléphone qui revient ne change rien");
  assert.deepEqual(P.fusionner(ab, b, {aujourdhui: jour, carte: CARTE}), ab, "l'ordinateur qui revient ne change rien");
  return vue(ab, jour);
}
const VIDE = P.normaliserParcours({}, {aujourdhui: "2026-11-09"});
// Gagnée le 20/11 (un « Je tente » raté la veille : boîte 2, retour le 21).
const GAGNEE = tenter(tenter(VIDE, "2026-11-19", TELEPHONE, false), "2026-11-20", TELEPHONE, true);

test("1. deux « Je tente » ratés, un sur chaque appareil (09/11 au téléphone, 12/11 au collège) : deux essais, le dernier le 12/11 — comme sur un seul appareil", () => {
  const a = tenter(VIDE, "2026-11-09", TELEPHONE, false);
  const b = tenter(VIDE, "2026-11-12", COLLEGE, false);
  const seul = tenter(tenter(VIDE, "2026-11-09", TELEPHONE, false), "2026-11-12", COLLEGE, false);
  assert.deepEqual(fusion(a, b, "2026-11-12"), vue(seul, "2026-11-12"));
  assert.deepEqual(fusion(a, b, "2026-11-12"), {boite: 0, grille: "essai", tentes: 2, tenteLe: "2026-11-12", arrets: 0, perdues: 0, retour: null});
});

test("2. deux « Je tente » ratés le même jour (un onglet resté ouvert sur la tablette, l'ordinateur du collège) : deux essais", () => {
  const a = tenter(VIDE, "2026-11-12", TELEPHONE, false);
  const b = tenter(VIDE, "2026-11-12", COLLEGE, false);
  assert.equal(fusion(a, b, "2026-11-12").tentes, 2);
  // Le même essai revu deux fois (une copie qui revient) : un seul.
  assert.equal(fusion(a, copie(a), "2026-11-12").tentes, 1);
});

test("3. J'apprends arrêté deux fois au téléphone, une fois au collège : trois arrêts, « à voir en classe »", () => {
  const a = arreter(arreter(VIDE, "2026-11-09", TELEPHONE), "2026-11-10", TELEPHONE);
  const b = arreter(VIDE, "2026-11-12", COLLEGE);
  assert.deepEqual(fusion(a, b, "2026-11-12"), {boite: 0, grille: "classe", tentes: 0, tenteLe: null, arrets: 3, perdues: 0, retour: null});
});

test("4. (B4) retours réussis le 21 et le 24 au téléphone, le retour du 21 raté au collège : l'étoile reste, en boîte 4 — la réussite la plus récente n'est pas effacée ; la perte est comptée", () => {
  const a = repondre(repondre(GAGNEE, "2026-11-21", TELEPHONE, true), "2026-11-24", TELEPHONE, true);
  const b = rater(GAGNEE, "2026-11-21", COLLEGE);
  assert.deepEqual(fusion(a, b, "2026-11-24"), {boite: 4, grille: "tenu", tentes: 0, tenteLe: null, arrets: 0, perdues: 1, retour: "2026-12-01"});
});

test("5. retour réussi le 21 au téléphone, raté le 22 au collège : le raté est le plus récent, l'étoile part", () => {
  const a = repondre(GAGNEE, "2026-11-21", TELEPHONE, true);
  const b = rater(GAGNEE, "2026-11-22", COLLEGE);
  assert.deepEqual(fusion(a, b, "2026-11-22"), {boite: 0, grille: "perdue", tentes: 0, tenteLe: null, arrets: 0, perdues: 1, retour: null});
});

test("6. le même retour, le même jour : réussi d'un côté, raté (perdue) de l'autre — elle part ; perdue puis regagnée — regagnée, en boîte 2", () => {
  const reussi = repondre(GAGNEE, "2026-11-21", TELEPHONE, true);
  const perdue = rater(GAGNEE, "2026-11-21", COLLEGE);
  assert.equal(fusion(reussi, perdue, "2026-11-21").grille, "perdue");
  const regagnee = tenter(perdue, "2026-11-21", COLLEGE, true);
  assert.deepEqual(fusion(reussi, regagnee, "2026-11-21"), {boite: 2, grille: "gagnee", tentes: 0, tenteLe: null, arrets: 0, perdues: 1, retour: "2026-11-22"});
});

test("7. le même retour, le même jour : réussi d'un côté, premier calcul faux de l'autre — le 2e calcul est attendu (la prudence) ; il se pose, et la fin du retour décide", () => {
  const reussi = repondre(GAGNEE, "2026-11-21", TELEPHONE, true);
  const attend = repondre(GAGNEE, "2026-11-21", COLLEGE, false);
  const f = P.fusionner(reussi, attend, {aujourdhui: "2026-11-21", carte: CARTE});
  assert.deepEqual(f, P.fusionner(attend, reussi, {aujourdhui: "2026-11-21", carte: CARTE}));
  assert.deepEqual([f.modules[M].b[0], f.modules[M].x[0] & 2], [2, 2], "boîte 2, le 2e calcul attend");
  // Le 2e calcul juste : retrouvé, elle revient demain — au-dessus de la réussite de l'autre côté.
  const retrouve = repondre(f, "2026-11-21", COLLEGE, true);
  assert.deepEqual(fusion(reussi, retrouve, "2026-11-21"), {boite: 2, grille: "gagnee", tentes: 0, tenteLe: null, arrets: 0, perdues: 0, retour: "2026-11-22"});
});

test("8. le premier calcul faux d'un côté, rien de l'autre : le 2e calcul reste attendu", () => {
  const a = repondre(GAGNEE, "2026-11-21", TELEPHONE, false);
  const f = P.fusionner(a, GAGNEE, {aujourdhui: "2026-11-21", carte: CARTE});
  assert.deepEqual(f, P.fusionner(GAGNEE, a, {aujourdhui: "2026-11-21", carte: CARTE}));
  assert.equal(f.modules[M].x[0] & 2, 2);
  assert.equal(f.modules[M].q[0], "2026-11-21");
});

test("9. une étoile gagnée d'un côté n'est jamais défaite par des essais ratés de l'autre ; deux gains chacun de son côté : le plus prudent (boîte 2)", () => {
  const gagnee = tenter(VIDE, "2026-11-20", TELEPHONE, true);
  const ratee = tenter(arreter(VIDE, "2026-11-21", COLLEGE), "2026-11-22", COLLEGE, false);
  assert.equal(fusion(gagnee, ratee, "2026-11-22").boite, 4, "gagnée du premier coup au téléphone : boîte 4");
  const lecon = exiger(P.appliquerSerie(VIDE, {module: M, niveau: N, genre: "apprends", manip: true,
    reponses: [{juste: true, outil: "perles"}, {juste: true, outil: "perles"}, {juste: true, outil: "dessin"}, {juste: true, outil: "dessin"}, ...Array.from({length: 6}, () => ({juste: true, outil: "aucun"}))]}, o("2026-11-20", COLLEGE)), "J'apprends réussi");
  assert.equal(P.normaliserParcours(lecon, {aujourdhui: "2026-11-20"}).modules[M].b[0], 2);
  assert.equal(fusion(gagnee, lecon, "2026-11-20").boite, 2);
});

// ------------------------------------------------------- les propriétés

// Des histoires tirées au hasard (une graine fixe) : un tronc commun, puis
// trois appareils qui jouent trois étoiles, se synchronisent parfois, et une
// fusion finale.
function histoires(nombre) {
  let graine = 2911;
  const alea = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
  const choisir = l => l[Math.floor(alea() * l.length)];
  const ETOILES = [["A1", 1], ["A1", 2], ["M1", 1]];
  const jours = Array.from({length: 40}, (_, i) => P.ajouterJours("2026-11-01", i));
  const geste = (p, jour, source) => {
    const [module, niveau] = choisir(ETOILES);
    const options = o(jour, source);
    const l = P.normaliserParcours(p, {aujourdhui: jour}).modules[module];
    const i = niveau - 1;
    let r;
    if (l && l.b[i] > 0) {
      if (l.e[i] > jour) return p;
      const deuxieme = Boolean(l.x[i] & 2);
      r = P.appliquerRetour(p, {module, niveau, juste: alea() < 0.6, ms: 1500, deuxieme, premierLe: deuxieme ? l.q[i] : undefined, cause: 1}, options);
    } else {
      const t = alea();
      if (t < 0.45) r = P.appliquerTentative(p, {module, niveau, reponses: alea() < 0.5 ? six() : deuxFaux(), causes: {2: 1}}, options);
      else if (t < 0.8) r = P.appliquerSerie(p, {module, niveau, genre: "apprends", manip: true, tempsFini: true, reponses: Array.from({length: 4}, () => ({juste: false, outil: "perles"}))}, options);
      else r = P.appliquerSerie(p, {module, niveau, genre: "apprends", manip: true, reponses: [{juste: true, outil: "perles"}, {juste: true, outil: "perles"}, {juste: true, outil: "dessin"}, {juste: true, outil: "dessin"}, ...Array.from({length: 6}, () => ({juste: true, outil: "aucun"}))]}, options);
    }
    return r && !r.refuse ? r.parcours : p;
  };
  const F = (x, y, j) => P.fusionner(x, y, {aujourdhui: j, carte: CARTE});
  const liste = [];
  for (let n = 0; n < nombre; n += 1) {
    let indice = 0;
    const avance = () => { indice = Math.min(jours.length - 1, indice + (alea() < 0.5 ? 0 : 1 + Math.floor(alea() * 3))); return jours[indice]; };
    let base = {};
    for (let k = 0; k < 1 + Math.floor(alea() * 8); k += 1) base = geste(base, avance(), 1);
    const appareils = [base, base, base];
    const avant = [base, base, base];
    for (let k = 0; k < 4 + Math.floor(alea() * 12); k += 1) {
      const d = Math.floor(alea() * 3);
      const j = avance();
      if (alea() < 0.15) appareils[d] = F(appareils[d], appareils[Math.floor(alea() * 3)], j);
      else { avant[d] = appareils[d]; appareils[d] = geste(appareils[d], j, 100 + d); }
    }
    liste.push({jour: jours[indice], appareils, avant, ETOILES});
  }
  return liste;
}

test("sur 800 histoires de trois appareils : fusion(A, B) = fusion(B, A), fusion(A, A) = A, une vieille copie ne change rien, l'ordre des fusions ne compte pas, un appareil garde tout ce qu'il a fait depuis une copie, le jour du dernier raté ne recule pas", () => {
  const F = (x, y, j) => P.fusionner(x, y, {aujourdhui: j, carte: CARTE});
  const S = (x, j) => JSON.stringify(P.normaliserParcours(x, {aujourdhui: j}));
  for (const {jour: j, appareils: [A, B, C], avant, ETOILES} of histoires(800)) {
    const ab = F(A, B, j);
    assert.equal(S(ab, j), S(F(B, A, j), j), "fusion(A, B) = fusion(B, A)");
    assert.equal(S(F(A, A, j), j), S(A, j), "fusion(A, A) = A");
    assert.equal(S(F(ab, A, j), j), S(ab, j), "fusion(fusion(A, B), A) = fusion(A, B)");
    assert.equal(S(F(ab, C, j), j), S(F(A, F(B, C, j), j), j), "fusion(fusion(A, B), C) = fusion(A, fusion(B, C))");
    [A, B, C].forEach((d, i) => assert.equal(S(F(d, avant[i], j), j), S(d, j), "un appareil garde son travail contre sa copie d'avant"));
    const f = P.normaliserParcours(ab, {aujourdhui: j});
    ETOILES.forEach(([m, n]) => {
      const jours = [A, B].map(x => P.normaliserParcours(x, {aujourdhui: j}).modules[m]).filter(l => l && l.r[n - 1] && !l.b[n - 1]).map(l => l.q[n - 1]).sort();
      const l = f.modules[m];
      if (jours.length && l && l.r[n - 1] && !l.b[n - 1]) assert.ok(l.q[n - 1] >= jours[jours.length - 1], `${m}-${n} : le jour du dernier raté ne recule pas`);
    });
  }
});

// ------------------------------------------------------- le format (version 16)

test("le format : version 16, deux listes de plus par module (`w`, une case par étoile ; `es`, quatre) ; le serveur les déclare, avec leurs bornes", () => {
  assert.equal(P.VERSION, 16);
  assert.equal(P.VERSION_15, 15);
  const ligne = P.normaliserParcours(tenter(VIDE, "2026-11-20", TELEPHONE, false), {aujourdhui: "2026-11-20"}).modules[M];
  assert.deepEqual([ligne.w.length, ligne.es.length], [P.NIVEAUX[M], P.NIVEAUX[M] * P.ESSAIS]);
  assert.equal(P.ESSAIS, 4);
  assert.deepEqual([P.W_MAX, P.ID_MAX], [39059, 999935]);
  const applis = lire("_serveur/public/lib/applis.php");
  const bloc = applis.slice(applis.indexOf("'defi-calcul' => ["), applis.indexOf("'automatismes' => ["));
  assert.match(bloc, /'version_min' => 16,/);
  assert.match(bloc, /'modules\.\*\.w' => \['liste', \['entier', 0, 39059\]\], 'modules\.\*\.es' => \['liste', \['entier', 0, 999935\]\]/);
  assert.match(bloc, /'w' => \['entier', 0, 39059\], 'es' => \['entier', 0, 999935\]/);
  assert.match(bloc, /'g', 'w', 'es', 'c',/);
  // Les deux copies du moteur sont les mêmes.
  assert.equal(lire("_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("outils/calcul_mental/defi_calcul_mon_parcours.js"));
});

test("les essais : un identifiant par essai, le jour dedans, le « Je tente » pair et J'apprends impair ; deux onglets, deux identifiants ; une étoile tenue n'en a aucun", () => {
  const a = P.normaliserParcours(tenter(VIDE, "2026-11-20", TELEPHONE, false), {aujourdhui: "2026-11-20"}).modules[M];
  const b = P.normaliserParcours(tenter(VIDE, "2026-11-20", COLLEGE, false), {aujourdhui: "2026-11-20"}).modules[M];
  const [ia, ib] = [a.es[0], b.es[0]];
  assert.ok(ia > 0 && ib > 0 && ia !== ib, "deux onglets, deux identifiants");
  assert.equal(Math.floor(ia / P.ID_JOUR) - 1, P.indexDuJour("2026-11-20"), "le jour est dedans");
  assert.deepEqual([ia % 2, ib % 2], [0, 0], "« Je tente » : pair");
  const lecon = P.normaliserParcours(arreter(VIDE, "2026-11-20", TELEPHONE), {aujourdhui: "2026-11-20"}).modules[M];
  assert.equal(lecon.es[0] % 2, 1, "J'apprends : impair");
  // Le même geste rejoué à l'identique donne le même identifiant (rien de tiré à l'horloge).
  assert.equal(P.normaliserParcours(tenter(VIDE, "2026-11-20", TELEPHONE, false), {aujourdhui: "2026-11-20"}).modules[M].es[0], ia);
  // Gagnée : plus d'essai ; quatre gardés au plus, les plus récents.
  const gagnee = P.normaliserParcours(tenter(tenter(VIDE, "2026-11-20", TELEPHONE, false), "2026-11-21", TELEPHONE, true), {aujourdhui: "2026-11-21"}).modules[M];
  assert.deepEqual(gagnee.es.slice(0, 4), [0, 0, 0, 0]);
  let p = VIDE;
  ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"].forEach(jour => { p = tenter(p, jour, TELEPHONE, false); });
  const garde = P.normaliserParcours(p, {aujourdhui: "2026-11-06"}).modules[M].es.slice(0, 4);
  assert.deepEqual(garde.map(id => Math.floor(id / P.ID_JOUR) - 1), ["2026-11-06", "2026-11-05", "2026-11-04", "2026-11-03"].map(P.indexDuJour));
});

test("le dernier geste réglé `w` : le jour et le rang (0 réussi, 1 le 2e calcul attend, 2 retrouvé, 3 perdue, 4 regagnée) ; il ne redescend jamais, même sur un appareil dont l'horloge recule", () => {
  const rang = (p, jour) => { const w = P.normaliserParcours(p, {aujourdhui: jour}).modules[M].w[0]; return [Math.floor(w / 5) - 1, w % 5]; };
  const J = P.indexDuJour("2026-11-21");
  assert.deepEqual(rang(GAGNEE, "2026-11-20"), [J - 1, 0], "gagnée le 20");
  const attend = repondre(GAGNEE, "2026-11-21", TELEPHONE, false);
  assert.deepEqual(rang(attend, "2026-11-21"), [J, 1]);
  assert.deepEqual(rang(repondre(attend, "2026-11-21", TELEPHONE, true), "2026-11-21"), [J, 2]);
  const perdue = repondre(attend, "2026-11-21", TELEPHONE, false);
  assert.deepEqual(rang(perdue, "2026-11-21"), [J, 3]);
  assert.deepEqual(rang(tenter(perdue, "2026-11-21", TELEPHONE, true), "2026-11-21"), [J, 4]);
  assert.deepEqual(rang(tenter(perdue, "2026-11-23", TELEPHONE, true), "2026-11-23"), [J + 2, 0], "regagnée un autre jour : un gain ordinaire");
  // L'horloge recule (le 19 après le 21) : le geste passe quand même au-dessus.
  const avant = P.normaliserParcours(perdue, {aujourdhui: "2026-11-21"}).modules[M].w[0];
  const recule = P.normaliserParcours(tenter(perdue, "2026-11-19", TELEPHONE, true), {aujourdhui: "2026-11-19"}).modules[M].w[0];
  assert.ok(recule > avant);
});

test("la version 15 se relit sans rien perdre (le témoin joué par le moteur de la version 15, main eb94f33) : chaque champ à sa place, `w` et `es` vides ; elle est récrite une fois en version 16", () => {
  const v15 = JSON.parse(lire("_serveur/tests/parcours-version-15-defi-calcul.json"));
  assert.equal(v15.version, 15);
  const jour = "2026-12-01";
  const lu = P.normaliserParcours(copie(v15), {aujourdhui: jour});
  assert.equal(lu.version, 16);
  assert.deepEqual(Object.keys(lu.modules), Object.keys(v15.modules));
  Object.entries(v15.modules).forEach(([id, l]) => {
    Object.keys(l).forEach(champ => assert.deepEqual(lu.modules[id][champ], l[champ], `${id}.${champ}`));
    assert.deepEqual(lu.modules[id].w, Array(P.NIVEAUX[id]).fill(0), `${id}.w`);
    assert.deepEqual(lu.modules[id].es, Array(P.NIVEAUX[id] * P.ESSAIS).fill(0), `${id}.es`);
  });
  ["epoque", "seance", "seances", "journal", "jours", "ceintures", "paliers", "quarts"].forEach(champ => assert.deepEqual(lu[champ], v15[champ], champ));
  const r = P.recevoir(P.creerParcours(), copie(v15), {aujourdhui: jour, carte: CARTE});
  assert.deepEqual([r.lectureSeule, r.apporte, r.parcours.version], [false, true, 16], "récrite une fois");
  assert.equal(P.recevoir(r.parcours, copie(Object.assign({}, r.parcours, {prenom: ""})), {aujourdhui: jour, carte: CARTE}).apporte, false, "une seule fois");
  // Ce qu'on sait d'avant se départage comme en version 15 : une copie de version 15 (le même
  // état) ne défait rien de ce qu'un appareil a joué depuis en version 16.
  const joue = repondre(lu, "2026-12-01", COLLEGE, true);
  assert.deepEqual(P.fusionner(joue, copie(v15), {aujourdhui: jour, carte: CARTE}), P.normaliserParcours(joue, {aujourdhui: jour}));
  assert.deepEqual(P.fusionner(copie(v15), joue, {aujourdhui: jour, carte: CARTE}), P.normaliserParcours(joue, {aujourdhui: jour}));
  // Les deux « Je tente » ratés de A10-1 en version 15 (sans identifiant), un 3e au collège en 16 : rien ne descend.
  const encore = exiger(P.appliquerTentative(lu, {module: "A10", niveau: 1, reponses: deuxFaux()}, o(jour, COLLEGE)), "« Je tente » sur A10-1");
  const autre = exiger(P.appliquerTentative(lu, {module: "A10", niveau: 1, reponses: deuxFaux()}, o(jour, TELEPHONE)), "« Je tente » sur A10-1");
  const f = P.fusionner(encore, autre, {aujourdhui: jour, carte: CARTE});
  assert.deepEqual([f.modules.A10.r[0], f.modules.A10.q[0]], [2, jour]);
});

test("la place : le pire cas (2 130 clés, 43 252 octets avec le prénom vide) tient sous les 3 000 clés et 60 000 octets de Défi calcul ; la référence et le pire cas du serveur sont ceux du générateur", async () => {
  const {parcoursComplet} = await import("../scripts/generer-parcours-reference-defi-calcul.mjs");
  const pire = P.mesurer(parcoursComplet({pire: true, causes: P.SEUILS.causes}));
  assert.deepEqual(pire, {cles: 2130, octets: 43252});
  assert.ok(pire.cles < 3000 && pire.octets < 60000);
  // Le collège (trois modules de plus, une quinzaine d'étoiles) : une marge de plus de 800 clés et 16 000 octets.
  assert.ok(3000 - pire.cles > 800 && 60000 - pire.octets > 16000);
  const {prenom, ...envoye} = parcoursComplet({pire: true, causes: P.SEUILS.causes});
  assert.equal(lire("_serveur/tests/parcours-pire-defi-calcul.json").trim(), JSON.stringify(envoye));
  assert.equal(lire("_serveur/tests/parcours-reference-defi-calcul.json"), JSON.stringify(parcoursComplet(), null, 2) + "\n");
});

test("la page du professeur, « À aider » : « Ratée au retour, elle est partie : l'élève peut la regagner tout de suite… » (choix de Gwenaël du 29/11) ; plus « elle revient le lendemain »", () => {
  const page = lire("_serveur/public/prof/index.php");
  const aider = page.slice(page.indexOf("function aiderDe(bilan)"), page.indexOf("function feliciterDe(bilan)"));
  assert.ok(aider.length > 500, "aiderDe est trouvée");
  assert.ok(aider.includes("\"Ratée au retour, elle est partie : l’élève peut la regagner tout de suite, par « Je tente » ou J’apprends.\""));
  assert.ok(!page.includes("Ratée une fois, elle revient le lendemain"));
});

test("VERSION : le manifeste du serveur est celui de ce lot (ou d'un lot fusionné après)", () => {
  assert.match(lire("_serveur/public/VERSION"), /^lot defi-calcul-lot-deux-appareils$/m);
});
