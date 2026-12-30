import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const M = require("../outils/bouliers/rekenrek/mon_boulier/core.js");
const E = require("../outils/bouliers/rekenrek/mon_boulier/evaluations.js");
const HISTOIRES = require("../outils/bouliers/rekenrek/mon_boulier/histoires.js");
const { COMPTER, CONSTRUIRE, LIRE, ECRIRE, FLASH, VOISIN, COMPARER, CACHEES, CONTINUER, SUITE, RANG, PROBLEMES, TRACER, DOUBLES,
  DIZAINES, SIGNES, RANGER, DROITE, AJOUTER, ENLEVER, MOITIES, TABLES, PARITE, MONTRER, COLONNES, RETRAIT, DECOMPOSER, COUVERTS } = M;

function hasard(graine) {
  let x = graine;
  return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; };
}

test("les nombres en lettres, en français et en anglais", () => {
  const fr = { 0: "zéro", 1: "un", 17: "dix-sept", 21: "vingt-et-un", 60: "soixante", 61: "soixante-et-un", 70: "soixante-dix", 71: "soixante-et-onze", 79: "soixante-dix-neuf", 80: "quatre-vingts", 81: "quatre-vingt-un", 91: "quatre-vingt-onze", 99: "quatre-vingt-dix-neuf", 100: "cent" };
  for (const [n, mot] of Object.entries(fr)) assert.equal(M.enLettres(Number(n), "fr"), mot);
  const en = { 0: "zero", 13: "thirteen", 40: "forty", 85: "eighty-five", 100: "one hundred" };
  for (const [n, mot] of Object.entries(en)) assert.equal(M.enLettres(Number(n), "en"), mot);
  for (const langue of ["fr", "en"]) assert.equal(new Set(Array.from({ length: 101 }, (_, n) => M.enLettres(n, langue))).size, 101);
});

test("les portes : pas de lettres en grande section, un temps de flash par vitesse", () => {
  assert.deepEqual(M.portes(0, CONSTRUIRE), ["oreille", "chiffres", "claps"]);
  assert.deepEqual(M.portes(0, LIRE), ["chiffres"]);
  assert.deepEqual(M.portes(1, ECRIRE), ["oreille", "lettres"]);
  for (const [c, { flash }] of M.CLASSES.entries()) {
    assert.deepEqual(M.portes(c, FLASH).map(M.secondesFlash), flash);
    assert.deepEqual([...flash].sort((a, b) => b - a), flash, "de la plus lente à la plus rapide");
  }
});

test("une longue série : jamais hors du palier, jamais deux fois de suite, tous les nombres passent", () => {
  for (const palier of [5, 10, 20, 59, 100]) {
    const h = hasard(palier + 7);
    const serie = M.nouvelleSerie(palier, h);
    const vus = new Set();
    let avant = 0;
    for (let i = 0; i < 400; i += 1) {
      assert.ok(serie.nombre >= 1 && serie.nombre <= palier);
      assert.notEqual(serie.nombre, avant);
      vus.add(serie.nombre);
      avant = serie.nombre;
      if (h() < 0.4) { M.repondre(serie, serie.nombre + 1); M.repondre(serie, serie.nombre + 1); } else M.repondre(serie, serie.nombre);
      M.questionSuivante(serie, h);
    }
    assert.equal(vus.size, palier);
  }
});

test("deux essais, puis la réponse ; une erreur n'enlève rien et le nombre revient vite", () => {
  const serie = M.nouvelleSerie(10, hasard(3));
  M.repondre(serie, serie.nombre);
  assert.equal(serie.bonnes, 1);
  M.questionSuivante(serie);
  const rate = serie.nombre;
  assert.equal(M.repondre(serie, 0), "encore");
  assert.equal(M.repondre(serie, 0), "montre");
  assert.equal(M.repondre(serie, rate), "montre", "la réponse est montrée : on ne répond plus");
  assert.deepEqual([serie.bonnes, serie.erreurs], [1, 1]);
  const suite = [1, 2, 3].map(() => { M.questionSuivante(serie); return serie.nombre; });
  assert.equal(suite.indexOf(rate), 2);
});

test("le bravo tombe à 10, 20, 30… bonnes réponses", () => {
  const serie = M.nouvelleSerie(5, hasard(5));
  const bravos = [];
  for (let i = 1; i <= 30; i += 1) {
    M.repondre(serie, serie.nombre);
    if (M.estBravo(serie)) bravos.push(i);
    M.questionSuivante(serie);
    assert.equal(M.estBravo(serie), false);
  }
  assert.deepEqual(bravos, [10, 20, 30]);
});

test("le boulier : une bille à la fois, puis dix de dix en dix, sans dépasser le palier", () => {
  const jouer = (palier, facon) => {
    const rangees = M.ranger(0, palier);
    const comptes = [];
    for (let garde = 0; garde < 200 && M.somme(rangees) < palier; garde += 1) {
      const r = rangees.findIndex((n, k) => n < Math.min(10, palier - 10 * k));
      rangees[r] = M.geste(rangees, r, 9, facon, palier).reste;
      comptes.push(M.somme(rangees));
    }
    return comptes;
  };
  assert.deepEqual(jouer(5, "un"), [1, 2, 3, 4, 5]);
  assert.equal(M.geste(M.ranger(5, 5), 0, 9, "un", 5), null);
  assert.deepEqual(jouer(100, "dix"), [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
  assert.deepEqual(jouer(59, "dix"), [10, 20, 30, 40, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59]);
  assert.equal(M.geste([4, 0], 1, 0, "un", 20), null, "la rangée du haut d'abord");
  assert.equal(M.geste([10, 3], 0, 2, "un", 20), null, "la rangée du bas se vide d'abord");
  assert.equal(M.geste([0], 0, 6, "", 10).reste, 7);
  assert.equal(M.geste([7], 0, 4, "", 10).reste, 4);
});

test("quatre réponses en lettres, différentes, avec la bonne", () => {
  for (const palier of [10, 20, 59, 100]) {
    for (let n = 1; n <= palier; n += 1) {
      for (const place of [0, 1, 2, 3]) {
        const choix = M.choixVoisins(n, palier, place);
        assert.equal(new Set(choix).size, 4);
        assert.ok(choix.includes(n) && choix.every((x) => x >= 0 && x <= palier));
        assert.ok(choix.includes(n - 1) || choix.includes(n + 1));
      }
    }
  }
});

test("le journal garde chaque question et toutes ses réponses fausses", () => {
  const journal = [];
  const serie = M.nouvelleSerie(10, hasard(9));
  const contexte = { c: 0, a: LIRE, m: "chiffres" };
  const repondre = (v) => { M.repondre(serie, v); M.noter(journal, serie, contexte, v, 1000 * (1 + journal.length)); };
  repondre(serie.nombre); M.questionSuivante(serie);
  repondre(0); repondre(serie.nombre); M.questionSuivante(serie);
  repondre(0); repondre(11);
  assert.deepEqual(journal.map((l) => l.e), [[], [0], [0, 11]]);
  assert.deepEqual(M.relireJournal(M.ecrireJournal(journal)), journal);
  const long = Array.from({ length: M.REGLES.journalMax + 5 }, (_, i) => ({ ...journal[0], t: i * 1000 }));
  assert.equal(M.relireJournal(M.ecrireJournal(long)).at(0).t, 5000);
  assert.ok(M.ecrireJournal(long).length < 2_000_000, "plus d'un an de réponses tient dans la mémoire de l'appareil");
});

test("le bilan : activités, nombres connus ou à revoir, confusions", () => {
  const l = (n, e = [], a = LIRE) => ({ t: 1, c: 0, a, p: 10, m: "chiffres", n, e });
  const b = M.bilan([l(3), l(3), l(7, [6]), l(7, [6, 8]), l(7), l(5), l(10, [], COMPTER)]);
  assert.deepEqual([b.total, b.justes, b.fausses], [6, 4, 2]);
  assert.deepEqual(b.nombres.map((x) => [x.n, x.etat]), [[3, "connu"], [5, "encours"], [7, "revoir"]]);
  assert.deepEqual(b.confusions.map((c) => [c.n, c.reponse, c.fois]), [[7, 6, 2], [7, 8, 1]]);
  assert.deepEqual(b.activites.map((x) => [x.a, x.total, x.fausses]), [[COMPTER, 1, 0], [LIRE, 6, 2]]);
  assert.equal(M.etatNombre([l(7, [6]), l(7, [6]), l(7), l(7), l(7), l(7)]), "connu", "les erreurs anciennes s'oublient");
});

test("le voisin, comparer, billes cachées : la bonne réponse, et tous les cas du palier", () => {
  const jouer = (activite, porte, palier) => {
    const h = hasard(palier + activite);
    const serie = M.nouvelleSerie(palier, h, { activite, porte });
    const vus = new Set();
    for (let i = 0; i < 300; i += 1) {
      vus.add(serie.attendu);
      if (activite === VOISIN) assert.equal(serie.attendu, serie.montre + (porte.startsWith("apres") ? 1 : -1));
      if (activite === CACHEES) assert.equal(serie.montre + serie.attendu, palier);
      if (activite === COMPARER) {
        const [a, b] = serie.paire;
        assert.notEqual(a, b);
        assert.ok(Math.min(a, b) >= 1 && Math.max(a, b) <= palier);
        assert.equal(serie.attendu, porte.startsWith("plus") ? Math.max(a, b) : Math.min(a, b));
      }
      assert.ok(serie.montre >= 0 && serie.montre <= palier && serie.attendu >= 0 && serie.attendu <= palier);
      assert.equal(M.repondre(serie, serie.attendu), "juste");
      M.questionSuivante(serie, h);
    }
    return [...vus].sort((a, b) => a - b);
  };
  const de = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  assert.deepEqual(jouer(VOISIN, "apres", 10), de(1, 10));
  assert.deepEqual(jouer(VOISIN, "avant-tete", 10), de(0, 9));
  for (const palier of [5, 10, 20]) assert.deepEqual(jouer(CACHEES, "billes", palier), de(1, palier));
  for (const porte of ["plus", "moins", "plus-tete", "moins-tete"]) jouer(COMPARER, porte, 20);
});

test("sans le boulier : à partir du CP seulement ; chaque palier a ses activités", () => {
  const toutes = (palier, classe = 0) => M.groupes(palier, classe).flatMap((g) => M.activites(palier, g, classe));
  for (const a of toutes(10)) assert.ok(M.portes(0, a, 10).every((p) => !p.endsWith("-tete")));
  assert.deepEqual(M.portes(1, CACHEES), ["billes", "billes-tete"]);
  assert.deepEqual(M.groupes(10), ["compte", "ecrit", "compare", "cherche"], "pas de signes d'opération en grande section");
  assert.deepEqual(M.groupes(100, 1), Object.keys(M.MENUS));
  assert.deepEqual(M.activites(5, "compte"), [COMPTER, MONTRER, CONSTRUIRE, SUITE, RANG]);
  assert.deepEqual(M.activites(10, "compte"), [COMPTER, MONTRER, CONSTRUIRE, CONTINUER, SUITE, RANG]);
  assert.deepEqual(M.activites(10, "compare"), [VOISIN, COMPARER, COUVERTS, DROITE]);
  assert.deepEqual(M.activites(10, "cherche"), [CACHEES, DECOMPOSER, DOUBLES, PROBLEMES]);
  assert.deepEqual(M.activites(100, "calcule", 1), [AJOUTER, ENLEVER, COLONNES], "les tables attendent le CE1");
  assert.deepEqual(M.activites(100, "calcule", 2), M.MENUS.calcule);
  assert.deepEqual(M.activites(59, "cherche", 1), [DOUBLES, MOITIES, PROBLEMES]);
  // Aucune activité n'est oubliée ni rangée deux fois, et un groupe n'est jamais réduit à une case.
  assert.deepEqual(Object.values(M.MENUS).flat().sort((a, b) => a - b), Array.from({ length: 29 }, (_, a) => a));
  M.CLASSES.forEach((c, classe) => c.paliers.forEach((p) => M.groupes(p, classe).forEach((g) => assert.ok(M.activites(p, g, classe).length >= 2, `${classe} ${p} ${g}`))));
});

// Joue 300 questions et rend chaque série vue, pour vérifier tous les cas.
function toutes(activite, porte, palier) {
  const h = hasard(palier + activite + porte.length);
  const serie = M.nouvelleSerie(palier, h, { activite, porte });
  const vues = [];
  for (let i = 0; i < 300; i += 1) {
    vues.push(structuredClone(serie));
    assert.equal(M.repondre(serie, serie.attendu), "juste");
    M.questionSuivante(serie, h);
  }
  return vues;
}
const attendus = (vues) => [...new Set(vues.map((s) => s.attendu))].sort((a, b) => a - b);

test("je continue : le départ est déjà poussé, et il reste toujours des billes à ajouter", () => {
  assert.deepEqual(M.portes(0, CONTINUER, 10), ["cinq", "dix", "dix-cache"], "la grande section dépasse dix");
  for (const [porte, palier, premier, dernier] of [["cinq", 10, 6, 10], ["dix", 10, 11, 20], ["dix-cache", 20, 11, 20], ["dizaines", 59, 11, 59], ["dizaines-cache", 100, 11, 99]]) {
    const vues = toutes(CONTINUER, porte, palier);
    assert.deepEqual([attendus(vues).at(0), attendus(vues).at(-1)], [premier, dernier]);
    for (const s of vues) {
      assert.ok(s.attendu > s.montre && s.attendu - s.montre <= 10 && s.montre >= 5);
      assert.equal(M.somme(M.plateau(s)), s.montre);
      assert.equal(M.somme(M.plateau(s, true)), s.attendu, `${porte} ${s.attendu} tient sur le boulier`);
    }
  }
});

test("la comptine : trois nombres qui se suivent, puis le bon ; jamais hors des bornes", () => {
  for (const [porte, palier, pas, max] of [["suite", 5, 1, 30], ["suite", 100, 1, 100], ["rebours", 5, -1, 5], ["rebours", 10, -1, 10], ["deux", 10, 2, 20], ["dizaines", 100, 10, 100]]) {
    const vues = toutes(SUITE, porte, palier);
    for (const s of vues) {
      const suite = [...s.bande, s.attendu];
      for (let i = 1; i < 4; i += 1) assert.equal(suite[i] - suite[i - 1], pas);
      assert.ok(suite.every((n) => n >= 1 && n <= max), `${porte} ${suite}`);
      assert.ok(M.choixVoisins(s.attendu, 100, s.place).includes(s.attendu));
    }
    if (pas === 2) assert.equal(new Set(vues.map((s) => s.attendu % 2)).size, 2, "en partant de un et de deux");
  }
});

test("doubles, rang, chiffres à tracer", () => {
  assert.deepEqual(attendus(toutes(DOUBLES, "billes", 10)), [2, 4, 6, 8, 10]);
  for (const s of toutes(DOUBLES, "billes-tete", 20)) assert.equal(M.somme(M.plateau(s)), s.attendu);
  assert.deepEqual(attendus(toutes(RANG, "gauche", 5)), [1, 2, 3, 4, 5]);
  assert.equal(attendus(toutes(RANG, "place", 20)).length, 10);
  assert.deepEqual(attendus(toutes(TRACER, "seul", 5)), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual([M.rang(1, "fr"), M.rang(1, "fr", true), M.rang(5, "fr", true), M.rang(3, "en", true), M.rang(10, "en")], ["premier", "1er", "5e", "3rd", "tenth"]);
});

test("les rangs jusqu'à vingtième, sur les vingt billes, à partir du CP", () => {
  assert.deepEqual([M.portes(0, RANG, 10), M.portes(1, RANG, 20)], [["gauche", "droite", "place"], ["gauche", "droite", "place", "bille"]]);
  const vues = toutes(RANG, "bille", 20);
  assert.deepEqual(attendus(vues), Array.from({ length: 19 }, (_, i) => i + 2));
  assert.equal(M.somme(M.plateau(vues[0])), 20);
  assert.deepEqual([14, 17, 20].map((n) => M.rang(n, "fr")), ["quatorzième", "dix-septième", "vingtième"]);
  assert.deepEqual([12, 20].map((n) => M.rang(n, "en")), ["twelfth", "twentieth"]);
});

test("petits problèmes : l'histoire et la réponse vont ensemble, sans dépasser le palier", () => {
  const bonne = (s) => { const [a, b] = s.termes; return { ajoute: a + b, enleve: a - b, partage: a / b, cherche: b - a, ecart: b - a, deplus: a + b, piste: s.inverse ? a - b : a + b, fois: a * b }[s.facon]; };
  assert.ok(!M.portes(0, PROBLEMES, 5).includes("fois") && !M.portes(0, PROBLEMES, 10).includes("ecart"));
  for (const palier of [5, 10, 20]) {
    for (const porte of M.portes(0, PROBLEMES, palier)) {
      for (const s of toutes(PROBLEMES, porte, palier)) {
        const [a, b] = s.termes;
        assert.equal(s.attendu, bonne(s));
        assert.ok(porte === "tout" || s.facon === porte);
        assert.ok(a >= 1 && b >= 1 && a <= palier && s.attendu >= 1 && s.attendu <= palier);
        assert.ok(Number.isInteger(s.histoire) && s.histoire >= 0 && s.histoire < M.HISTOIRES[s.facon][1]);
        assert.equal(M.somme(M.plateau(s)), 0, "l'enfant construit lui-même");
      }
    }
  }
});

const signes = { "+": (a, b) => a + b, "−": (a, b) => a - b };
const calculer = (texte) => texte.split(" ").reduce(([total, signe], x) => (signes[x] ? [total, x] : [signe ? signes[signe](total, Number(x)) : Number(x), ""]), [0, ""])[0];

test("additions et soustractions : chaque façon de faire a ses calculs, dans le palier, et le coup de pouce tombe juste", () => {
  for (const [classe, paliers] of [[1, [10, 20, 59, 100]], [2, [20, 100]]]) {
    for (const palier of paliers) {
      for (const activite of [AJOUTER, ENLEVER]) {
        const portes = M.portes(classe, activite, palier);
        assert.ok(portes.length >= 3);
        for (const porte of portes) {
          for (const s of toutes(activite, porte, palier)) {
            const [a, b] = s.termes;
            const resultat = activite === AJOUTER ? a + b : a - b;
            assert.equal(s.total, resultat);
            assert.equal(s.attendu, s.trou ? b : resultat);
            assert.ok(a >= 1 && b >= 1 && a <= palier && resultat >= 1 && resultat <= palier, `${a} ${b}`);
            if (M.chemin(s)) assert.equal(calculer(M.chemin(s)), resultat, `${a} ${b} : ${M.chemin(s)}`);
            assert.equal(M.somme(M.plateau(s, true)), activite === AJOUTER ? resultat : s.attendu);
            if (classe === 1 && activite === ENLEVER && palier > 20) assert.ok(b < 10 || b % 10 === 0 || a % 10 >= b % 10 || porte === "melange");
          }
        }
      }
    }
  }
  assert.ok(!M.portes(1, ENLEVER, 100).includes("deux") && M.portes(2, ENLEVER, 100).includes("deux"));
  const chemin = (a, b, activite, porte = "tout") => M.chemin({ activite, porte, termes: [a, b] });
  assert.deepEqual([chemin(8, 5, AJOUTER), chemin(6, 9, AJOUTER), chemin(6, 7, AJOUTER, "presque"), chemin(13, 5, ENLEVER), chemin(34, 9, ENLEVER), chemin(3, 4, AJOUTER)], ["8 + 2 + 3", "6 + 10 − 1", "6 + 6 + 1", "13 − 3 − 2", "34 − 10 + 1", ""]);
});

test("tables, moitiés, et problèmes de CP et de CE", () => {
  const vues = toutes(TABLES, "table-3", 100);
  assert.deepEqual(attendus(vues), [3, 6, 9, 12, 15, 18, 21, 24, 27, 30]);
  for (const s of vues) assert.equal(M.somme(M.plateau(s)), s.attendu, "tant de rangées de trois");
  for (const s of toutes(TABLES, "trou", 100)) assert.equal(s.termes[0] * s.attendu, s.total);
  for (const palier of [10, 20, 59, 100]) for (const s of toutes(MOITIES, "seul", palier)) assert.deepEqual([2 * s.attendu, M.somme(M.plateau(s)), M.somme(M.plateau(s, true))], [s.nombre, s.nombre, s.nombre]);
  for (const palier of [10, 20, 100]) {
    for (const porte of ["cherche", "ecart", "fois"]) {
      for (const s of toutes(PROBLEMES, porte, palier)) {
        const [a, b] = s.termes;
        assert.equal(s.attendu, porte === "fois" ? a * b : b - a);
        assert.ok(s.attendu >= 1 && Math.max(a, b, s.attendu) <= palier);
        assert.equal(M.somme(M.plateau(s, true)), s.attendu, `${porte} ${palier} ${a} ${b}`);
      }
    }
  }
});

test("les moitiés du CP coupent les dizaines, celles du CE1 toutes ; pair et impair ; ajouter 9, 19 ou 29", () => {
  assert.ok(toutes(MOITIES, "seul", 100).every((s) => s.nombre >= 20 && s.nombre % 20 < 10));
  assert.ok(attendus(toutes(MOITIES, "grandes", 100)).includes(35));
  for (const porte of ["seul", "grandes"]) for (const s of toutes(MOITIES, porte, 100)) if (M.chemin(s)) assert.equal(calculer(M.chemin(s)), s.attendu);
  assert.deepEqual([M.portes(1, MOITIES, 100), M.portes(2, MOITIES, 100), M.portes(2, MOITIES, 20)], [["seul"], ["grandes"], ["seul"]]);
  for (const palier of [20, 100]) for (const s of toutes(PARITE, "seul", palier)) assert.equal(s.attendu, s.nombre % 2);
  for (const s of toutes(PARITE, "seul", 20)) assert.deepEqual([M.plateau(s)[0] - M.plateau(s)[1], M.somme(M.plateau(s))], [s.attendu, s.nombre], "deux par deux");
  assert.deepEqual([[1, 100], [2, 100], [2, 20]].map(([c, p]) => M.portes(c, AJOUTER, p).filter((x) => x.endsWith("neuf"))), [["neuf"], ["dixneuf"], ["neuf"]]);
  assert.deepEqual([...new Set(toutes(AJOUTER, "dixneuf", 100).map((s) => s.termes[1]))].sort((a, b) => a - b), [9, 19, 29]);
  for (const s of toutes(AJOUTER, "trou", 20)) assert.deepEqual([M.somme(M.plateau(s)), s.termes[0] + s.attendu], [s.termes[0], s.total], "le nombre caché ne se voit pas sur le boulier");
});

test("dizaines et unités, signes, ligne graduée", () => {
  for (const s of toutes(DIZAINES, "nombre", 100)) assert.deepEqual([s.montre, s.attendu], [0, s.nombre]);
  const dedans = toutes(DIZAINES, "dedans", 100);
  for (const s of dedans) assert.equal(s.attendu, s.cherche === "dizaines" ? Math.floor(s.nombre / 10) : s.nombre % 10);
  assert.equal(new Set(dedans.map((s) => s.cherche)).size, 2);
  const signes3 = toutes(SIGNES, "seul", 100);
  for (const s of signes3) assert.equal(s.attendu, s.termes[0] < s.termes[1] ? 0 : s.termes[0] === s.termes[1] ? 1 : 2);
  assert.deepEqual(attendus(signes3), [0, 1, 2]);
  assert.ok(signes3.some((s) => s.termes[0] !== s.termes[1] && String(s.termes[0]) === [...String(s.termes[1])].reverse().join("")), "34 et 43");
  for (const [porte, palier] of [["lire", 5], ["placer", 10], ["lire", 100], ["placer", 59], ["entre", 100]]) {
    for (const s of toutes(DROITE, porte, palier)) {
      assert.ok(s.nombre > s.debut && s.nombre < s.debut + 10);
      assert.equal(s.attendu, porte === "entre" ? s.debut : s.nombre);
    }
  }
});

test("ranger : une carte à la fois, la dernière se pose seule, une seule ligne au journal", () => {
  for (const porte of ["croissant", "decroissant"]) {
    const serie = M.nouvelleSerie(100, hasard(21), { activite: RANGER, porte });
    assert.equal(new Set(serie.cartes).size, 4);
    const [a, b, c, d] = serie.ordre;
    assert.ok(porte === "croissant" ? a < b && b < c && c < d : a > b && b > c && c > d);
    assert.equal(M.toucherCarte(serie, a), "suite");
    assert.equal(M.toucherCarte(serie, d), "encore");
    assert.equal(M.toucherCarte(serie, b), "suite");
    assert.equal(M.toucherCarte(serie, c), "juste");
    assert.deepEqual([serie.poses, serie.bonnes, serie.erreurs], [4, 1, 1]);
  }
});

test("le détail garde le calcul raté, et relit ce qu'il a écrit", () => {
  const journal = [];
  for (const [activite, porte] of [[AJOUTER, "passage"], [AJOUTER, "suivante"], [ENLEVER, "tout"], [TABLES, "table-7"], [TABLES, "trou"], [MOITIES, "seul"], [DOUBLES, "billes"]]) {
    const serie = M.nouvelleSerie(100, hasard(8), { activite, porte });
    const faux = serie.attendu + 1;
    M.repondre(serie, faux);
    M.noter(journal, serie, { c: 2, a: activite, m: `${porte}-tete` }, faux, 1000);
    assert.equal(journal.at(-1).o, M.ecriture(serie));
  }
  assert.deepEqual(M.relireJournal(M.ecrireJournal(journal)), journal);
  assert.ok(M.bilan(journal).confusions.every((c) => c.o && c.fois === 1));
  assert.deepEqual(M.bilan(journal).nombres, [], "un calcul raté ne dit pas qu'un nombre est mal connu");
});

test("comparer : une seule erreur, puis la réponse ; le bilan des nombres n'en tient pas compte", () => {
  const serie = M.nouvelleSerie(10, hasard(4), { activite: COMPARER, porte: "plus" });
  const autre = serie.paire.find((n) => n !== serie.attendu);
  assert.equal(M.repondre(serie, autre), "montre");
  const journal = M.noter([], serie, { c: 0, a: COMPARER, m: "plus" }, autre, 1000);
  const b = M.bilan(M.relireJournal(M.ecrireJournal(journal)));
  assert.deepEqual([b.total, b.fausses, b.nombres.length, b.confusions.length], [1, 1, 0, 0]);
});

test("une mémoire abîmée ne casse rien", () => {
  for (const texte of [null, "", "{", "[]", "3", '{"classe":9,"palier":4,"langue":"es"}']) assert.equal(M.relire(texte).classe, null);
  assert.deepEqual(M.relire('{"classe":1,"palier":5,"langue":"en","bleu":true}'), { langue: "en", classe: 1, palier: 10, bleu: true, voix: null, son: true });
  assert.equal(M.relire('{"voix":false}').voix, false);
  assert.equal(M.relire('{"voix":"oui"}').voix, null);
  for (const texte of [null, "{}", "[null,3,{}]", '[[1,0,2,10,"<b>",3,[]]]', '[[1,0,2,10,"chiffres",3,["x"]]]']) assert.deepEqual(M.relireJournal(texte), []);
});

test("la page est au plan du site et n'appelle aucun autre site", () => {
  const dossier = new URL("../outils/bouliers/rekenrek/", import.meta.url);
  const page = readFileSync(new URL("mon_boulier.html", dossier), "utf8");
  assert.match(page, /rel="canonical" href="https:\/\/mathsgo\.re\/outils\/bouliers\/rekenrek\/mon_boulier\.html"/);
  assert.doesNotMatch(page, /noindex/);
  for (const f of ["mon_boulier/core.js", "mon_boulier/memoire.js", "mon_boulier/appli.js", "mon_boulier/style.css"]) {
    assert.doesNotMatch(readFileSync(new URL(f, dossier), "utf8"), /https?:\/\//, f);
  }
  assert.match(readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8"), /mon_boulier/);
});

test("la voix : les voix robotiques d'Apple passent après toutes les autres", () => {
  const v = (name, lang, localService = true) => ({ name, lang, localService, voiceURI: name });
  const ipad = [v("Eddy (Français (France))", "fr-FR"), v("Mamie (Français (France))", "fr-FR"), v("Jacques", "fr-FR"), v("Thomas", "fr-FR"), v("Amélie", "fr-CA"), v("Daniel", "en-GB")];
  assert.equal(M.meilleureVoix(ipad, "fr").name, "Thomas");
  assert.equal(M.meilleureVoix([...ipad, v("Marie", "fr-FR")], "fr").name, "Marie");
  assert.equal(M.meilleureVoix(ipad, "en").name, "Daniel");
  assert.equal(M.meilleureVoix([ipad[0], v("Amélie", "fr-CA")], "fr").name, "Amélie");
  assert.equal(M.meilleureVoix([ipad[0]], "fr").name, "Eddy (Français (France))", "plutôt une voix robotique que rien");
  assert.equal(M.meilleureVoix([v("Google français", "fr-FR", false), v("Microsoft Paul", "fr-FR")], "fr").name, "Microsoft Paul");
  assert.equal(M.meilleureVoix([], "fr"), null);
});

test("rouvrir une activité continue le même paquet", () => {
  const h = hasard(5);
  let avant = null;
  const vus = [];
  for (let i = 0; i < 40; i += 1) {
    avant = M.nouvelleSerie(5, h, { activite: CONSTRUIRE, porte: "chiffres", avant });
    assert.notEqual(avant.nombre, vus.at(-1));
    vus.push(avant.nombre);
  }
  for (let n = 1; n <= 5; n += 1) assert.ok(vus.filter((x) => x === n).length >= 5, `${n} revient assez souvent`);
});

test("j'écris : le bon chiffre passe, un autre se lit, le miroir et le gribouillis ne comptent pas d'erreur", async () => {
  await import("../outils/bouliers/rekenrek/mon_boulier/ecriture.js");
  const { lire, deviner } = globalThis.MonBoulierEcriture;
  const arc = (cx, cy, rx, ry, a, b) => Array.from({ length: 25 }, (_, i) => { const t = ((a + ((b - a) * i) / 24) * Math.PI) / 180; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
  const zero = [arc(50, 70, 30, 52, -90, 270)];
  const un = [[[26, 48], [54, 16], [54, 124]]];
  const trois = [[...arc(48, 40, 28, 25, -150, 90), ...arc(48, 95, 32, 30, -90, 140)]];
  const sept = [[[20, 16], [80, 16], [42, 126]], [[36, 70], [72, 70]]];
  const envers = (traits) => traits.map((t) => t.map(([x, y]) => [100 - x, y]));
  assert.equal(lire(zero, 0), 0);
  assert.equal(lire(un, 1), 1);
  assert.equal(lire(trois, 3), 3);
  assert.equal(lire(sept, 7), 7);
  assert.equal(lire(zero, 7), 0);
  assert.equal(lire(trois, 7), 3);
  assert.equal(lire(envers(trois), 3), "envers");
  assert.equal(lire(envers(sept), 7), "envers");
  assert.equal(lire([[[10, 10], [90, 130]], [[90, 10], [10, 130]], [[50, 5], [50, 135]], [[5, 70], [95, 70]]], 4), null);
  // Un 3 mal formé alors qu'on attend 7 : pas sûr, donc pas d'erreur, mais on devine 3 et l'enfant recompte.
  const bancal = Array.from({ length: 40 }, (_, i) => trois.map((t) => t.map(([x, y]) => [x + ((y - 70) * i) / 20, y])));
  const doutes = bancal.filter((t) => lire(t, 7) === null).map((t) => deviner(t, 7));
  assert.ok(doutes.includes(3), "un autre chiffre à peu près lu se devine");
  assert.equal(deviner([[[50, 50]]], 7), null);
  // Un point posé par mégarde n'est pas un 1, et ne compte pas d'erreur.
  for (const point of [[[50, 50]], [[50, 50], [53, 58], [51, 61]]]) for (let c = 0; c < 10; c += 1) assert.equal(lire([point], c), null);
  assert.equal(lire([[[50, 40], [50, 66], [50, 90]]], 1), 1);
});

test("l'aide : on refait soi-même, rien ne compte, et le nombre revient", () => {
  const serie = M.nouvelleSerie(10, hasard(4), { activite: CONSTRUIRE, porte: "chiffres" });
  const aide = serie.nombre;
  assert.equal(M.aider(serie), "montre");
  assert.equal(M.repondre(serie, aide), "montre", "la réponse montrée ne se valide pas");
  M.refaire(serie);
  assert.equal(M.repondre(serie, aide === 10 ? 9 : aide + 1), "encore");
  assert.equal(M.repondre(serie, aide), "refait");
  assert.deepEqual([serie.bonnes, serie.erreurs, M.estBravo(serie)], [0, 0, false]);
  const suite = Array.from({ length: 3 }, () => M.questionSuivante(serie).nombre);
  assert.ok(suite.includes(aide));
  M.repondre(serie, serie.attendu);
  assert.equal(serie.bonnes, 1, "la question suivante compte de nouveau");
});

test("le journal garde l'aide et les poussées", () => {
  const journal = [];
  const contexte = { c: 0, a: CONSTRUIRE, m: "chiffres" };
  const serie = M.nouvelleSerie(10, hasard(4), { activite: CONSTRUIRE, porte: "chiffres" });
  M.noterAide(journal, serie, contexte, 1000);
  M.questionSuivante(serie);
  serie.poussees = 4;
  M.repondre(serie, serie.nombre);
  M.noter(journal, serie, contexte, serie.nombre, 2000);
  M.questionSuivante(serie);
  assert.equal(serie.poussees, 0);
  M.repondre(serie, 0);
  M.noter(journal, serie, contexte, 0, 3000);
  M.noterAide(journal, serie, contexte, 3000);
  assert.deepEqual(journal.map((l) => [l.e, l.g, l.h]), [[[], undefined, 1], [[], 4, undefined], [[0], undefined, 1]]);
  assert.deepEqual(M.relireJournal(M.ecrireJournal(journal)), journal);
  assert.equal(M.ecrireJournal(journal.slice(1, 2)), `[[2,0,1,10,"chiffres",${journal[1].n},[],null,4]]`);
  const b = M.bilan(journal);
  assert.deepEqual([b.total, b.justes, b.fausses, b.aidees], [3, 1, 0, 2]);
  assert.deepEqual([1, 7, 10, 13, 36, 100].map(M.pousseesMini), [1, 1, 1, 2, 4, 10]);
});

// Toutes les évaluations de toutes les classes, à tous les paliers.
const toutesLesEvaluations = () => M.CLASSES.flatMap(({ paliers }, c) => paliers.flatMap((p) => Object.values(M.MENUS).flat().flatMap((a) => E.pour(c, p, a))));
const sansTete = (m) => m.replace("-tete", "");

test("doigts et dés : le compte y est, avec une main ou deux, et l'image change", () => {
  for (const palier of [5, 10]) for (const porte of M.portes(0, MONTRER, palier)) {
    const vues = toutes(MONTRER, porte, palier);
    for (const { nombre, attendu, parts, images } of vues) {
      assert.equal(attendu, nombre);
      assert.equal(parts.reduce((a, b) => a + b), nombre);
      assert.ok(parts.every((n) => n >= 1 && n <= (porte === "de" ? 6 : 5)));
      assert.deepEqual(images.map((x) => x.points ?? x.doigts.length), parts);
      assert.ok(images.every((x) => porte === "de" || new Set(x.doigts).size === x.doigts.length));
      if (porte === "de") assert.equal(parts.length, nombre > 6 ? 2 : 1);
    }
    for (let n = 2; n <= palier; n += 1) {
      const allures = new Set(vues.filter((s) => s.nombre === n).map((s) => JSON.stringify(s.images)));
      assert.ok(allures.size >= 2 || (porte === "doigts" && n === 10), `${porte} ${n} : toujours la même image`);
    }
  }
});

test("les mains : chaque façon de lever les doigts a son dessin, avec un pli par doigt levé", () => {
  require("../outils/bouliers/rekenrek/mon_boulier/mains.js");
  const { main } = globalThis.MonBoulierMains;
  const mains = toutes(MONTRER, "doigts", 10).flatMap((s) => s.images);
  const dessins = new Map(mains.map((x) => [x.doigts.join(), main({ doigts: x.doigts })]));
  assert.equal(dessins.size, 10);
  assert.equal(new Set(dessins.values()).size, 10);
  for (const [doigts, svg] of dessins) {
    assert.doesNotMatch(svg, /undefined|NaN/);
    assert.equal(svg.match(/q\d+ \d+ \d+ -?\d+"/g)?.length ?? 0, doigts.split(",").filter((d) => d !== "0").length, doigts);
  }
});

test("les évaluations : une seule règle, dix questions et huit bonnes réponses, rien jusqu'à 5", () => {
  assert.deepEqual(M.REGLES.evaluation, { questions: 10, valide: 8 });
  const combien = (c, p) => toutesLesEvaluations().filter((e) => e.classe === c && e.palier === p).length;
  assert.deepEqual([combien(0, 5), combien(0, 10), combien(1, 10), combien(1, 20), combien(1, 59), combien(1, 100), combien(2, 20), combien(2, 100)], [0, 23, 28, 26, 24, 26, 27, 38]);
  assert.equal(new Set(E.EVALUATIONS.map((e) => e.id)).size, E.EVALUATIONS.length);
  for (const e of toutesLesEvaluations()) {
    assert.equal(e.familles.reduce((n, f) => n + f.combien, 0), 10, e.id);
    assert.ok(![COMPTER, TRACER, M.MANUSCRIT].includes(e.activite));
  }
});

test("les évaluations : chaque tirage respecte ses familles, les nombres ratés reviennent, l'ordre change", () => {
  const suite = hasard(11);
  for (const e of toutesLesEvaluations()) {
    let avant = [];
    for (let essai = 0; essai < 12; essai += 1) {
      const q = E.tirer(e, avant, suite);
      const ou = `${e.id} ${e.classe} ${e.palier}`;
      assert.equal(q.length, 10, ou);
      for (const f of e.familles) {
        const dedans = q.filter((s) => (!f.portes || f.portes.includes(sansTete(s.porte))) && (!f.nombre || f.nombre(s.tire)) && (!f.serie || f.serie(s)));
        assert.ok(dedans.length >= f.combien, `${ou} : il manque des questions d'une famille`);
      }
      assert.ok(q.every((s) => e.portes.includes(s.porte) && s.palier === e.palier && s.activite === e.activite), ou);
      assert.ok(q.every((s, i) => i === 0 || s.tire !== q[i - 1].tire || s.porte !== q[i - 1].porte || JSON.stringify(s.paire) !== JSON.stringify(q[i - 1].paire)), `${ou} : deux fois de suite la même question`);
      avant = q.map((s, i) => E.ligne(s, i === essai % 10 ? 0 : null));
    }
  }
  // Jusqu'à 10, chaque nombre une fois ; un nombre raté revient à l'essai d'après, même parmi cent.
  for (const palier of [10, 20, 59, 100]) {
    const e = E.pour(palier === 10 ? 0 : 1, palier, CONSTRUIRE)[0];
    for (let i = 0; i < 300; i += 1) {
      const premier = E.tirer(e, [], suite);
      assert.equal(new Set(premier.map((s) => s.tire)).size, 10);
      const avant = premier.map((s, j) => E.ligne(s, j === 2 || j === 5 ? 0 : null));
      const second = E.tirer(e, avant, suite).map((s) => s.tire);
      assert.ok(second.includes(avant[2].k) && second.includes(avant[5].k));
      assert.notEqual(second[0], avant[0].k);
      if (palier === 100) assert.ok(new Set([...second, ...avant.map((x) => x.k)]).size >= 14); // les autres changent
    }
  }
});

test("les évaluations : tout ce qui est demandé existe à l'entraînement, dans la même classe et au même palier", () => {
  const suite = hasard(3);
  for (const e of toutesLesEvaluations()) {
    const portes = M.portes(e.classe, e.activite, e.palier);
    for (let i = 0; i < 5; i += 1) for (const s of E.tirer(e, [], suite)) {
      assert.ok(portes.includes(s.porte), `${e.id} ${s.porte}`);
      assert.ok(M.tirables(e.activite, e.palier, sansTete(s.porte), e.classe).includes(s.tire), `${e.id} ${s.tire}`);
    }
    // Ce qu'il faut réussir avant se trouve dans le menu (boulier caché, pour les calculs).
    for (const m of e.prets.flat()) assert.ok(portes.includes(m) || (M.SANS_BOULIER.includes(e.activite) && portes.includes(sansTete(m))), `${e.id} ${m}`);
  }
});

test("les numéros du suivi : toutes les façons de jouer sont dans la liste, une seule fois", () => {
  assert.equal(new Set(E.FACONS).size, E.FACONS.length);
  assert.deepEqual([E.FACONS.length, E.FACONS[1], E.FACONS[95], E.EVALUATIONS.length, E.EVALUATIONS[0].id, E.EVALUATIONS[37].id, E.EVALUATIONS[39].id, E.EVALUATIONS[40].id], [112, "oreille", "toutes-tete", 48, "construis-oreille", "tables", "doigts", "pose"]);
  for (const [c, { paliers }] of M.CLASSES.entries()) for (const p of paliers) for (const a of Object.values(M.MENUS).flat()) {
    if (!M.activites(p, Object.keys(M.MENUS).find((m) => M.MENUS[m].includes(a)), c).includes(a)) continue;
    for (const m of M.portes(c, a, p)) assert.ok(E.FACONS.includes(m) && (!M.SANS_BOULIER.includes(a) || E.FACONS.includes(`${m}-tete`)), m);
  }
});

test("les évaluations : le tirage est équilibré, sans question ni place qui revienne trop", () => {
  const suite = hasard(17);
  const passages = 200;
  for (const e of toutesLesEvaluations()) {
    const ou = `${e.id} ${e.classe} ${e.palier}`;
    const fois = new Map();
    const places = Array(10).fill(0); // les pièges, selon leur place dans l'évaluation
    const ordres = new Set();
    const dur = (s) => e.familles.some((f) => f.piege && (!f.portes || f.portes.includes(sansTete(s.porte))) && (!f.nombre || f.nombre(s.tire)) && (!f.serie || f.serie(s)));
    for (let i = 0; i < passages; i += 1) {
      const q = E.tirer(e, [], suite);
      const noms = q.map((s) => `${s.porte} ${s.tire}`);
      ordres.add(noms.join());
      for (const nom of new Set(noms)) fois.set(nom, (fois.get(nom) || 0) + 1);
      q.forEach((s, j) => { if (dur(s)) places[j] += 1; });
    }
    // Cinq doubles seulement, chacun deux fois et loin l'un de l'autre : moins d'ordres possibles, mais l'ordre change quand même.
    assert.ok(ordres.size >= (fois.size > 6 ? passages - 2 : 0.8 * passages), `${ou} : toujours dans le même ordre`);
    assert.ok(Math.max(...places) - Math.min(...places) < 0.3 * passages, `${ou} : les pièges ont une place préférée`);
    // Dès qu'il y a de quoi varier, aucune question ne tombe presque à chaque fois.
    if (fois.size > 20) assert.ok(Math.max(...fois.values()) < 0.92 * passages, `${ou} : ${[...fois].sort((x, y) => y[1] - x[1])[0]}`);
  }
});

test("jamais zéro à construire, ni à l'entraînement, ni à l'évaluation", () => {
  for (const [c, { paliers }] of M.CLASSES.entries()) for (const p of paliers) {
    for (const porte of M.portes(c, CONSTRUIRE, p)) {
      assert.equal(Math.min(...M.tirables(CONSTRUIRE, p, porte, c)), 1);
      const s = M.nouvelleSerie(p, hasard(p), { activite: CONSTRUIRE, porte, classe: c, pieges: E.pieges(c, p, CONSTRUIRE, porte) });
      for (let i = 0; i < 500; i += 1) { assert.ok(s.attendu >= 1 && s.attendu <= p); M.repondre(s, i % 4 ? s.attendu : 0); M.questionSuivante(s); }
    }
    for (const e of E.pour(c, p, CONSTRUIRE)) for (let i = 0; i < 50; i += 1) assert.ok(E.tirer(e).every((s) => s.attendu >= 1));
  }
});

test("l'entraînement au-delà de 10 : trois questions sur dix au moins dans les pièges, et tous les nombres passent", () => {
  assert.deepEqual(E.pieges(0, 10, CONSTRUIRE, "oreille"), []);
  for (const [c, p, a, porte] of [[1, 100, CONSTRUIRE, "oreille"], [2, 100, ECRIRE, "oreille"], [1, 100, SUITE, "suite"], [1, 100, VOISIN, "avant"], [1, 100, FLASH, "flash-2"], [1, 59, DROITE, "entre"], [2, 100, TABLES, "toutes"]]) {
    const pieges = E.pieges(c, p, a, porte);
    assert.ok(pieges.length >= 6, `${a} ${porte}`);
    const s = M.nouvelleSerie(p, hasard(9), { activite: a, porte, classe: c, pieges });
    const vus = [];
    for (let i = 0; i < 2000; i += 1) { vus.push(s.tire); M.questionSuivante(s, Math.random); }
    const part = vus.filter((n) => pieges.includes(n)).length / vus.length;
    assert.ok(part >= 0.28 && part < 0.6, `${a} ${porte} : ${part}`);
    assert.equal(new Set(vus).size, s.nombres.length);
    assert.ok(vus.every((n, i) => i === 0 || n !== vus[i - 1]));
  }
});

test("l'entraînement, à toutes les classes : tous les nombres à égalité, aucun ne revient trop vite, jamais deux fois la même histoire", () => {
  assert.ok(!M.portes(0, M.SUITE, 5).includes("rebours"), "jusqu'à 5, la comptine à l'envers n'aurait que deux questions");
  const dix = M.nouvelleSerie(20, hasard(3), { activite: M.ENLEVER, porte: "dix", classe: 1 });
  assert.ok(dix.nombres.filter((n) => Math.floor(n / 1000) - (n % 1000) === 10).length < 0.4 * dix.nombres.length, "« J'enlève avec 10 » : 10 n'est pas la réponse une fois sur deux");
  for (const [c, { paliers }] of M.CLASSES.entries()) for (const p of paliers) for (const menu of Object.keys(M.MENUS)) for (const a of M.activites(p, menu, c)) {
    if (a === COMPTER) continue;
    for (const porte of M.portes(c, a, p).filter((x) => x !== "ecoute")) {
      const ou = `${c} ${p} ${a} ${porte}`;
      const suite = hasard(p + 31 * a + porte.length);
      const pieges = E.pieges(c, p, a, porte);
      const s = M.nouvelleSerie(p, suite, { activite: a, porte, classe: c, pieges });
      const vus = new Map(s.nombres.map((n) => [n, 0]));
      const poids = new Map();
      for (const n of s.nombres) poids.set(n, (poids.get(n) || 0) + 1); // « tout mélangé » répète les sortes les plus courtes
      const derniers = [];
      let histoire = "";
      for (let i = 0; i < Math.min(6000, 20 * s.nombres.length); i += 1) {
        vus.set(s.tire, vus.get(s.tire) + 1);
        if (s.nombres.length > 8) assert.ok(!derniers.slice(-3).includes(s.tire), `${ou} : ${s.tire} revient trop vite`);
        if (s.histoire !== undefined) { assert.notEqual(`${s.facon} ${s.histoire}`, histoire, ou); histoire = `${s.facon} ${s.histoire}`; }
        derniers.push(s.tire);
        M.repondre(s, s.attendu);
        M.questionSuivante(s, suite);
      }
      if (s.nombres.length > 300) continue;
      const autres = [...vus].filter(([n]) => !pieges.includes(n)).map(([n, v]) => v / poids.get(n));
      assert.ok(Math.max(...autres) - Math.min(...autres) <= 3, `${ou} : ${Math.min(...autres)} à ${Math.max(...autres)}`);
      if (pieges.length) assert.ok(Math.min(...pieges.map((n) => vus.get(n))) >= Math.min(...autres) - 1, `${ou} : un piège sort moins que les autres`);
    }
  }
});

test("de l'entraînement à l'évaluation : huit sur dix du premier coup, dans chaque façon de jouer demandée", () => {
  const lignes = (a, m, fautes, c = 0, p = 10) => Array.from({ length: 10 }, (_, i) => ({ t: 1, c, a, p, m, n: 1, e: i < fautes ? [2] : [] }));
  const ensuite = (journal, a, m, c = 0, p = 10, faites = []) => {
    const x = E.ensuite(journal, faites, c, p, a, m);
    return x && (x.porte || (x.evaluer ? `évaluation ${x.evaluer.id}` : `après ${x.apres.id}`));
  };
  assert.equal(ensuite(lignes(CONSTRUIRE, "oreille", 3), CONSTRUIRE, "oreille"), null);
  assert.equal(ensuite(lignes(CONSTRUIRE, "oreille", 2), CONSTRUIRE, "oreille"), "évaluation construis-oreille");
  assert.equal(ensuite(lignes(CONSTRUIRE, "oreille", 0).slice(1), CONSTRUIRE, "oreille"), null); // neuf questions seulement
  assert.equal(ensuite(lignes(CONSTRUIRE, "oreille", 0, 1), CONSTRUIRE, "oreille"), null); // une autre classe
  // Après et avant : les deux.
  assert.equal(ensuite(lignes(VOISIN, "apres", 0), VOISIN, "apres"), "avant");
  assert.ok(!E.prete(lignes(VOISIN, "apres", 0), E.pour(0, 10, VOISIN)[0]) && E.prete([...lignes(VOISIN, "apres", 0), ...lignes(VOISIN, "avant", 1)], E.pour(0, 10, VOISIN)[0]));
  assert.equal(ensuite([...lignes(VOISIN, "apres", 0), ...lignes(VOISIN, "avant", 1)], VOISIN, "avant"), "évaluation voisin");
  // Une étape avant ce que l'évaluation demande.
  assert.equal(ensuite(lignes(FLASH, "flash-5", 0), FLASH, "flash-5"), "flash-3");
  assert.equal(ensuite(lignes(FLASH, "flash-1", 0), FLASH, "flash-1"), "évaluation flash");
  assert.equal(ensuite(lignes(CONTINUER, "cinq", 0), CONTINUER, "cinq"), "dix");
  assert.equal(ensuite(lignes(PROBLEMES, "ajoute", 0), PROBLEMES, "ajoute"), "enleve");
  assert.equal(ensuite(lignes(PROBLEMES, "tout", 0), PROBLEMES, "tout"), "évaluation problemes");
  // Les calculs : tout mélangé, puis la même chose boulier caché, puis les calculs à trou.
  const tout = lignes(AJOUTER, "tout", 0, 1);
  assert.equal(ensuite(tout, AJOUTER, "tout", 1), "tout-tete");
  assert.equal(ensuite([...tout, ...lignes(AJOUTER, "tout-tete", 0, 1)], AJOUTER, "tout-tete", 1), "trou-tete");
  assert.equal(ensuite([...lignes(AJOUTER, "tout-tete", 0, 1), ...lignes(AJOUTER, "trou-tete", 0, 1)], AJOUTER, "trou-tete", 1), "évaluation ajoute");
  assert.equal(ensuite(lignes(TABLES, "table-2-tete", 0, 2, 100), TABLES, "table-2-tete", 2, 100), "évaluation table-2");
  // Depuis chaque façon de jouer, en réussissant tout, on arrive toujours à l'évaluation.
  for (const [c, { paliers }] of M.CLASSES.entries()) for (const p of paliers) for (const a of Object.values(M.MENUS).flat()) {
    if (E.pour(c, p, a).length === 0) continue;
    for (const depart of M.portes(c, a, p)) {
      if (a === SUITE && (depart === "ecoute" || depart === "dizaines")) continue; // sans évaluation
      const journal = [];
      let m = depart;
      let etapes = 0;
      for (let x = null; !x?.evaluer; etapes += 1) {
        assert.ok(etapes < 20, `${a} ${p} ${depart} tourne en rond`);
        journal.push(...lignes(a, m, 0, c, p));
        x = E.ensuite(journal, [], c, p, a, m);
        assert.ok(x, `${a} ${p} ${m}`);
        m = x.porte;
      }
    }
  }
  // Déjà réussie : la suite, puis l'activité suivante quand il n'y a plus rien ici.
  const faite = (e) => ({ t: 1000, c: 0, p: 10, e, s: 8, q: Array.from({ length: 10 }, (_, i) => ({ m: "oreille", k: i + 1, n: i + 1, r: null })) });
  assert.equal(ensuite(lignes(CONSTRUIRE, "oreille", 0), CONSTRUIRE, "oreille", 0, 10, [faite("construis-oreille")]), "après construis-oreille");
  const [oreille, chiffres, claps] = E.pour(0, 10, CONSTRUIRE);
  assert.equal(E.porteApres([faite("construis-oreille")], oreille), "chiffres");
  assert.equal(E.porteApres([faite("construis-chiffres")], chiffres), "claps");
  assert.equal(E.porteApres([faite("construis-claps")], claps), null);
});

test("après une évaluation ratée, l'entraînement commence par les nombres ratés", () => {
  const e = E.pour(0, 10, VOISIN)[0];
  const q = E.tirer(e, [], hasard(4)).map((s) => E.ligne(s, s.porte === "avant" ? 0 : null));
  q[q.findIndex((x) => x.m === "apres")].r = 0;
  const { porte, dabord } = E.aRevoir({ q });
  assert.equal(porte, "avant");
  assert.deepEqual([...dabord].sort(), [...new Set(q.filter((x) => x.m === "avant").map((x) => x.k))].sort());
  const s = M.nouvelleSerie(10, hasard(4), { activite: VOISIN, porte, dabord });
  for (const k of dabord) { assert.equal(s.tire, k); M.questionSuivante(s); }
});

test("les évaluations : gardées à part du journal, réussies à huit sur dix pour cette classe et ce palier", () => {
  const faire = (t, e, fautes, p = 10) => ({ t: t * 1000, c: 0, p, e, s: 8, q: Array.from({ length: 10 }, (_, i) => ({ m: "oreille", k: i + 1, n: i + 1, r: i < fautes ? 0 : null })) });
  const liste = [faire(1, "construis-oreille", 3), faire(2, "construis-oreille", 2), faire(3, "construis-oreille", 10)];
  const [e] = E.pour(0, 10, CONSTRUIRE);
  assert.deepEqual(E.relire(E.ecrire(liste)), liste);
  assert.deepEqual(liste.map(E.note), [7, 8, 0]);
  assert.deepEqual(liste.map((x) => E.essai(liste, x)), [1, 2, 3]);
  assert.ok(!E.valide([liste[0]], e));
  assert.ok(E.valide(liste, e)); // un échec ensuite n'enlève rien
  assert.ok(!E.valide(liste, E.pour(1, 10, CONSTRUIRE)[0]));
  assert.ok(!E.activiteValide(liste, 0, 10, CONSTRUIRE));
  liste.push(faire(4, "construis-chiffres", 0), faire(5, "construis-claps", 0));
  assert.ok(E.activiteValide(liste, 0, 10, CONSTRUIRE));
  assert.ok(!E.activiteValide(liste, 0, 5, CONSTRUIRE)); // pas d'évaluation : jamais « réussi »
  assert.ok(!E.groupeFait(liste, [], 0, 10, "compte")); // il manque les autres activités du groupe
  // Chaque sorte de question se garde et se relit, avec rien que des nombres et des noms connus.
  for (const x of toutesLesEvaluations()) {
    const finie = { t: 5000, c: x.classe, p: x.palier, e: x.id, s: 8, q: E.tirer(x, [], hasard(7)).map((s, i) => E.ligne(s, i % 3 ? null : 0)) };
    const texte = E.ecrire([finie]);
    assert.deepEqual(E.relire(texte), [finie], x.id);
    for (const q of finie.q) assert.equal(typeof E.ecrite(finie, q), "string");
  }
  for (const abime of ["", "{}", "[1]", '[[1,0,10,"construis-oreille",8,[["x"]]]]', '[[1,0,10,"construis-oreille",8,null]]', '[[1,0,10,"inconnue",8,[["oreille",1,1,null]]]]', '[[1,0,10,"construis-oreille",8,[["<b>",1,1,null]]]]']) assert.deepEqual(E.relire(abime), []);
});

test("les petits problèmes : assez d'histoires, bien écrites avec tous les nombres, et crédibles", () => {
  for (const langue of ["fr", "en"]) {
    assert.deepEqual(Object.keys(HISTOIRES[langue]), Object.keys(M.HISTOIRES));
    for (const [sorte, liste] of Object.entries(HISTOIRES[langue])) assert.equal(liste.length, M.HISTOIRES[sorte][1], `${langue} ${sorte}`);
  }
  const suite = hasard(21);
  for (const [c, { paliers }] of M.CLASSES.entries()) for (const p of paliers) for (const porte of M.portes(c, PROBLEMES, p)) {
    const s = M.nouvelleSerie(p, suite, { activite: PROBLEMES, porte, classe: c });
    const sortes = new Set();
    for (let i = 0; i < 1500; i += 1) {
      sortes.add(s.facon);
      assert.ok(s.attendu >= 1 && s.attendu <= p);
      const [grandes] = M.HISTOIRES[s.facon];
      if (s.facon !== "fois" && Math.max(...s.termes) > 20) assert.ok(s.histoire < grandes, "les gâteaux et les oiseaux s'arrêtent à 20");
      for (const langue of ["fr", "en"]) {
        const texte = HISTOIRES[langue][s.facon][s.histoire](...s.termes);
        assert.doesNotMatch(texte, /undefined|NaN|(^|\s)1 [a-zé]| {2}/, texte);
        assert.match(texte, langue === "fr" ? /\S \?$/ : /\S\?$/, texte);
        if (langue === "fr") assert.doesNotMatch(texte, /\w[?!:]|'|\b1\b [^:]*bille/, texte);
      }
      if (s.facon === "deplus" || s.facon === "piste") assert.equal(/moins|recules/.test(HISTOIRES.fr[s.facon][s.histoire](...s.termes)), s.inverse);
      M.repondre(s, i % 5 ? s.attendu : 0);
      M.questionSuivante(s, suite);
    }
    if (porte === "tout") assert.deepEqual([...sortes].sort(), M.portes(c, PROBLEMES, p).filter((x) => x !== "tout" && x !== "etapes").sort());
  }
});

test("quatre choix : la bonne réponse n'a pas de place préférée", () => {
  const places = (activite, porte, choix) => {
    const vues = [0, 0, 0, 0];
    const suite = hasard(5);
    const s = M.nouvelleSerie(100, suite, { activite, porte });
    for (let i = 0; i < 4000; i += 1) { vues[choix(s).indexOf(s.attendu)] += 1; M.repondre(s, s.attendu); M.questionSuivante(s, suite); }
    return vues;
  };
  for (const [a, m, choix] of [[LIRE, "lettres", (s) => M.choixVoisins(s.nombre, 100, s.place)], [M.SUITE, "suite", (s) => M.choixVoisins(s.attendu, 100, s.place)], [M.DROITE, "entre", (s) => M.choixDizaines(s.attendu, 100, s.place)]]) {
    const vues = places(a, m, choix);
    assert.ok(Math.min(...vues) > 600 && Math.max(...vues) < 1400, `${a} ${vues}`);
  }
});

test("la feuille de style est entière : chaque accolade ouverte est refermée", () => {
  const css = readFileSync(new URL("../outils/bouliers/rekenrek/mon_boulier/style.css", import.meta.url), "utf8");
  assert.equal(css.split("{").length, css.split("}").length);
  assert.match(css, /\}\s*$/);
});

test("l'addition posée : ce que demande le programme de CP, et tout tient sur le boulier", () => {
  assert.deepEqual([M.activites(59, "calcule", 1).includes(COLONNES), M.activites(100, "calcule", 2).includes(COLONNES)], [false, true]);
  const u = (n) => n % 10;
  const d = (n) => Math.floor(n / 10);
  for (const porte of M.portes(1, COLONNES, 100)) {
    const nombres = M.tirables(COLONNES, 100, porte);
    assert.equal(new Set(nombres).size, nombres.length);
    let retenues = 0;
    let petits = 0;
    for (const k of nombres) {
      const s = M.question(100, COLONNES, porte, k);
      const unites = s.termes.reduce((x, n) => x + u(n), 0);
      assert.ok(k <= 100100 && s.termes.length === (porte === "trois" ? 3 : 2) && s.termes.every((n) => n >= 1 && n < 99) && s.termes.some((n) => n > 9));
      assert.ok(s.attendu < 100 && s.attendu === s.termes.reduce((x, n) => x + n, 0));
      for (const regroupe of [false, true]) {
        const r = M.plateauPose(s, regroupe);
        assert.ok(r.length === 10 && M.somme(r) === s.attendu && r.every((n) => n >= 0 && n <= 10), `${s.termes}`);
      }
      assert.deepEqual(M.plateauPose(s, true), M.plateau(s, true), "regroupé, le boulier montre déjà le résultat");
      if (unites > 9) retenues += 1;
      if (s.termes.some((n) => n < 10)) petits += 1;
    }
    assert.ok(retenues > nombres.length * 0.3 && petits > 0, `${porte} : ${retenues} et ${petits} sur ${nombres.length}`);
    if (porte !== "trois") assert.ok(retenues < nombres.length * 0.7);
  }
});

test("l'addition posée se fait colonne par colonne, et l'erreur se reconnaît", () => {
  const ecrit = (x) => ({ lignes: [["2", "8"], ["", "6"]], u: "", r: "", d: "", ...x });
  const neuve = () => M.question(100, COLONNES, "aposer", 28006);
  let s = neuve();
  assert.equal(M.valeurPosee(s, ecrit({ lignes: [["2", "8"], ["6", ""]] })), 88);
  assert.equal(M.verifierColonne(s, ecrit({ lignes: [["2", "8"], ["6", ""]] })), "encore");
  assert.equal(s.etape, "place");
  s = neuve();
  assert.equal(M.verifierColonne(s, ecrit({ lignes: [["2", "7"], ["", "7"]] })), "encore");
  assert.equal(s.essais, 0, "mal recopié avec le même total : pas une erreur de calcul");
  assert.equal(M.verifierColonne(s, ecrit({ lignes: [["", "6"], ["2", "8"]] })), "suite", "l'ordre des deux nombres est libre");
  assert.equal(M.valeurPosee(s, ecrit({ u: "4" })), 24, "retenue oubliée");
  assert.equal(M.verifierColonne(s, ecrit({ u: "4", r: "1" })), "suite");
  assert.equal(s.etape, "d");
  assert.equal(M.verifierColonne(s, ecrit({ u: "4", r: "1", d: "3" })), "juste");
  assert.equal(s.essais, 0);
  s = M.question(100, COLONNES, "posee", 28035);
  M.verifierColonne(s, ecrit({ u: "3" }));
  assert.equal(M.verifierColonne(s, ecrit({ u: "3", r: "1" })), "suite");
  assert.equal(M.verifierColonne(s, ecrit({ u: "3", r: "1", d: "5" })), "montre");
  const journal = [];
  s = M.question(100, COLONNES, "trois", 28568);
  assert.deepEqual([s.termes, s.attendu, M.ecriture(s)], [[28, 8, 56], 92, "28+8+56"]);
  M.verifierColonne(s, ecrit({ u: "2", r: "1" }));
  M.noter(journal, s, { c: 1, a: COLONNES, m: "trois" }, 82, 1000);
  assert.deepEqual(M.relireJournal(M.ecrireJournal(journal)), journal);
});

test("l'évaluation de l'addition posée : dix questions neuves, retenue et alignement toujours présents", () => {
  const [e, ...autres] = E.pour(1, 100, COLONNES);
  assert.deepEqual([autres.length, e.id, E.EVALUATIONS[40].id, E.REGLE.questions, E.REGLE.valide], [0, "pose", "pose", 10, 8]);
  const vues = new Map();
  const places = Array(10).fill(0);
  let avant = [];
  for (let i = 0; i < 300; i += 1) {
    const q = E.tirer(e, avant);
    const retient = (s) => s.termes.reduce((x, n) => x + (n % 10), 0) > 9;
    const petit = (s) => s.termes.length === 2 && s.termes.some((n) => n < 10);
    assert.equal(new Set(q.map((s) => s.tire)).size, 10);
    assert.deepEqual([q.filter(retient).length, q.filter(petit).length, q.filter((s) => s.termes.length === 3).length], [8, 3, 2]);
    q.forEach((s, k) => { vues.set(s.tire, (vues.get(s.tire) || 0) + 1); if (petit(s)) places[k] += 1; if (k) assert.notEqual(s.attendu, q[k - 1].attendu); });
    const lignes = q.map((s) => E.ligne(s, null));
    assert.ok(!lignes.some((l) => avant.some((a) => a.k === l.k)), "aucune question de l'essai d'avant");
    avant = lignes;
  }
  assert.ok(vues.size > 1200 && Math.max(...vues.values()) < 30, `${vues.size} calculs, au plus ${Math.max(...vues.values())} fois`);
  assert.ok(places.every((n) => n > 50 && n < 140), places.join());
});

test("la soustraction posée : au CE1, avec et sans dizaine à casser, et le boulier suit", () => {
  assert.deepEqual([M.activites(100, "calcule", 1).includes(RETRAIT), M.activites(20, "calcule", 2).includes(RETRAIT), M.activites(100, "calcule", 2).includes(RETRAIT)], [false, false, true]);
  const nombres = M.tirables(RETRAIT, 100, "aposer");
  assert.equal(new Set(nombres).size, nombres.length);
  let cassees = 0;
  for (const k of nombres) {
    const s = M.question(100, RETRAIT, "posee", k);
    const [a, b] = s.termes;
    assert.ok(a < 100 && b > 1 && s.attendu === a - b && s.attendu >= 10);
    const c = M.casse(s.termes) ? 1 : 0;
    cassees += c;
    const [da, ua, db, ub] = [Math.floor(a / 10), a % 10, Math.floor(b / 10), b % 10];
    const ecrit = { lignes: [], u: String(ua + 10 * c - ub), r: c ? String(da - 1) : "", d: String(da - c - db) };
    assert.deepEqual([M.somme(M.plateauPose(s)), M.plateauPose(s)[da - 1]], [a, 10], "une rangée pleine à casser");
    assert.equal(M.verifierColonne(s, ecrit), "suite", `${a} − ${b}`);
    assert.equal(M.somme(M.plateauPose(s)), a - ub);
    assert.equal(M.verifierColonne(s, ecrit), "juste");
    assert.deepEqual(M.plateau(s, true), M.ranger(a - b, 100));
  }
  assert.ok(cassees > nombres.length * 0.4 && cassees < nombres.length * 0.6, `${cassees} sur ${nombres.length}`);
});

test("la soustraction posée : chaque erreur se reconnaît, et l'évaluation regarde toute l'opération", () => {
  const ecrit = (x) => ({ lignes: [["4", "3"], ["1", "7"]], u: "6", r: "3", d: "2", ...x });
  const neuve = (porte = "posee") => M.question(100, RETRAIT, porte, 43017);
  assert.equal(M.valeurPosee(neuve(), ecrit({ u: "4", r: "" })), 34, "7 − 3 au lieu de 3 − 7");
  assert.equal(M.valeurPosee(neuve(), ecrit({ r: "" })), 36, "la dizaine cassée n'est pas écrite");
  assert.equal(M.verifierColonne(neuve(), ecrit({ r: "" })), "encore");
  assert.equal(M.verifierColonne(neuve("aposer"), ecrit({ lignes: [["1", "7"], ["4", "3"]] })), "encore", "le premier nombre va en haut");
  const sans = M.question(100, RETRAIT, "posee", 45012);
  assert.equal(M.verifierColonne(sans, ecrit({ u: "3", r: "3" })), "encore", "rien à casser");
  assert.equal(M.ecriture(neuve()), "43−17");
  const s = neuve("aposer");
  assert.deepEqual(M.jugerPose(s, ecrit({})), { valeur: 26, juste: true });
  assert.deepEqual(M.jugerPose(s, ecrit({ r: "" })), { valeur: 26, juste: true }, "dizaine cassée de tête, résultat juste : permis, comme la retenue de l'addition");
  for (const x of [{ u: "4", r: "" }, { d: "3" }, { u: "5" }, { lignes: [["1", "7"], ["4", "3"]] }, { r: "2" }]) assert.equal(M.jugerPose(s, ecrit(x)).juste, false, JSON.stringify(x));
  // 44 − 18 donne aussi 26 : ce ne sont pas les nombres demandés. Le nombre noté reste celui que l'enfant a écrit.
  assert.deepEqual(M.jugerPose(s, ecrit({ lignes: [["4", "4"], ["1", "8"]] })), { valeur: 26, juste: false });
  assert.deepEqual(M.jugerPose(s, ecrit({ lignes: [["1", "7"], ["4", "3"]], d: "3" })), { valeur: 36, juste: false });
  assert.deepEqual(M.jugerPose(M.question(100, RETRAIT, "aposer", 43007), ecrit({ lignes: [["4", "3"], ["7", ""]], d: "3" })), { valeur: 36, juste: false }, "43 − 7 mal aligné, résultat juste");
  // Écrire tout ce qu'on peut écrire dans les cases du calcul : le bon résultat, avec la bonne dizaine cassée ou rien.
  const cases = ["", ..."0123456789"];
  const justes = cases.flatMap((r) => cases.slice(1).flatMap((x) => cases.slice(1).filter((y) => M.jugerPose(s, ecrit({ r, u: x, d: y })).juste).map((y) => [r, x, y])));
  assert.deepEqual(justes, [["", "6", "2"], ["3", "6", "2"]]);
  const journal = [];
  M.verifierColonne(s, ecrit({ lignes: [["1", "7"], ["4", "3"]] }));
  M.noter(journal, s, { c: 2, a: RETRAIT, m: "aposer" }, 0, 1000);
  assert.deepEqual(M.relireJournal(M.ecrireJournal(journal)), journal);
});

test("l'évaluation de la soustraction posée : le hasard varie, les difficultés sont toujours là", () => {
  const [e, ...autres] = E.pour(2, 100, RETRAIT);
  assert.deepEqual([autres.length, e.id, e.portes, E.pour(1, 100, RETRAIT)], [0, "pose-moins", ["aposer"], []]);
  const vues = new Map();
  const places = Array(10).fill(0);
  let avant = [];
  for (let i = 0; i < 300; i += 1) {
    const q = E.tirer(e, avant);
    assert.equal(new Set(q.map((s) => s.tire)).size, 10);
    assert.deepEqual([q.filter((s) => M.casse(s.termes)).length, q.filter((s) => s.termes[1] < 10).length], [7, 3]);
    q.forEach((s, k) => { vues.set(s.tire, (vues.get(s.tire) || 0) + 1); if (!M.casse(s.termes)) places[k] += 1; if (k) assert.notEqual(s.attendu, q[k - 1].attendu); });
    const lignes = q.map((s) => E.ligne(s, null));
    assert.ok(!lignes.some((l) => avant.some((a) => a.k === l.k)), "aucune question de l'essai d'avant");
    avant = lignes;
  }
  assert.ok(vues.size > 1200 && Math.max(...vues.values()) < 30, `${vues.size} calculs, au plus ${Math.max(...vues.values())} fois`);
  assert.ok(places.every((n) => n > 50 && n < 140), places.join());
});

test("les claquements de mains : en grande section seulement, avec leurs deux évaluations", () => {
  assert.deepEqual([M.portes(0, CONSTRUIRE, 5), M.portes(0, ECRIRE, 10)], [["oreille", "chiffres", "claps"], ["oreille", "claps"]]);
  for (const c of [1, 2]) for (const p of M.CLASSES[c].paliers) for (const a of [CONSTRUIRE, ECRIRE]) {
    assert.ok(!M.portes(c, a, p).includes("claps"));
    assert.ok(E.pour(c, p, a).every((e) => !e.id.endsWith("-claps") && e.portes.length > 0));
  }
  assert.deepEqual([E.EVALUATIONS[41].id, E.EVALUATIONS[42].id, E.FACONS[104]], ["construis-claps", "trouve-claps", "claps"]);
  for (const [a, id] of [[CONSTRUIRE, "construis-claps"], [ECRIRE, "trouve-claps"]]) {
    const e = E.pour(0, 10, a).find((x) => x.id === id);
    const places = Array.from({ length: 11 }, () => Array(10).fill(0));
    let avant = [];
    for (let i = 0; i < 2000; i += 1) {
      const q = E.tirer(e, avant);
      assert.deepEqual(q.map((s) => s.attendu).sort((x, y) => x - y), Array.from({ length: 10 }, (_, k) => k + 1), "de 1 à 10, une fois chacun");
      q.forEach((s, k) => { places[s.attendu][k] += 1; });
      avant = q.map((s) => E.ligne(s, null));
    }
    assert.ok(places.slice(1).flat().every((n) => n > 130 && n < 275), `chaque nombre peut venir partout : ${places.slice(1).flat().join()}`);
  }
});

test("dans un menu, la prochaine activité est la première qui n'est pas faite, à tous les niveaux", () => {
  M.CLASSES.forEach(({ paliers }, c) => paliers.forEach((p) => Object.keys(M.MENUS).forEach((menu) => {
    const evaluations = [];
    const journal = [];
    for (const a of M.activites(p, menu, c)) {
      assert.equal(E.prochaine(evaluations, journal, c, p, menu), a);
      const liste = E.pour(c, p, a);
      for (const e of liste) evaluations.push({ t: 1, c, p, e: e.id, s: 8, q: E.tirer(e).map((s) => E.ligne(s, null)) });
      if (!liste.length) {
        const n = a === COMPTER ? 1 : 10;
        for (let i = 0; i < n; i += 1) {
          assert.ok(!E.faite(evaluations, journal, c, p, a));
          journal.push({ t: 1, c, a, p, m: "seul", n: 1, e: [3] }, { t: 1, c, a, p, m: "seul", n: 1, e: [] }); // une ratée ne compte pas
        }
      }
      assert.ok(E.faite(evaluations, journal, c, p, a));
    }
    assert.equal(E.prochaine(evaluations, journal, c, p, menu), null);
    assert.ok(M.activites(p, menu, c).length === 0 || E.groupeFait(evaluations, journal, c, p, menu));
  })));
});

test("deux questions pareilles dans une évaluation : seulement quand il n'y en a pas assez de différentes", () => {
  const suite = hasard(31);
  const paire = (s) => [...(s.termes || s.cartes)].sort((a, b) => a - b).join();
  for (const e of toutesLesEvaluations()) {
    const cle = (s) => ([M.SIGNES, M.RANGER].includes(e.activite) ? paire(s) : e.id === "compare" ? [...s.paire].sort((a, b) => a - b).join() : e.activite === M.PROBLEMES ? `${s.porte} ${s.tire}` : s.tire);
    const reserve = new Set(e.portes.flatMap((q) => M.tirables(e.activite, e.palier, q.replace("-tete", ""))));
    for (let i = 0; i < 60; i += 1) {
      const cles = E.tirer(e, [], suite).map(cle);
      const ou = `${e.id} ${e.classe} ${e.palier} : ${cles}`;
      if ([M.SIGNES, M.RANGER, M.COMPARER].includes(e.activite)) assert.equal(new Set(cles).size, 10, ou);
      // Chacune deux fois : jamais l'une juste après l'autre.
      if (reserve.size <= 5) cles.forEach((c, k) => assert.ok(k === 0 || c !== cles[k - 1], ou));
    }
  }
});

test("40 − 17 : le zéro des unités s'écrit ; l'oublier se refait, sans compter une erreur", () => {
  const s = M.question(100, RETRAIT, "aposer", 40017);
  const ecrit = (u) => ({ lignes: [["4", u], ["1", "7"]], u: "3", r: "3", d: "2" });
  assert.equal(M.verifierColonne(s, ecrit("")), "encore");
  assert.equal(s.essais, 0);
  assert.equal(M.jugerPose(s, ecrit("")).juste, false);
  assert.equal(M.jugerPose(s, ecrit("0")).juste, true);
  assert.equal(M.verifierColonne(s, ecrit("0")), "suite");
});

test("à l'entraînement aussi, un problème en deux étapes raté revient avec les mêmes nombres", () => {
  const h = hasard(77);
  const s = M.nouvelleSerie(20, h, { activite: PROBLEMES, porte: "etapes", classe: 1 });
  const rate = [s.termes, s.gestes, s.attendu];
  M.repondre(s, 99);
  M.repondre(s, 99);
  const suivants = [1, 2, 3].map(() => { M.questionSuivante(s, h); const vu = [s.termes, s.gestes, s.attendu]; M.repondre(s, s.attendu); return vu; });
  assert.ok(suivants.some((vu) => JSON.stringify(vu) === JSON.stringify(rate)));
  // Même au petit palier, où il n'y a que quelques réponses : jamais deux fois de suite le même problème.
  for (let k = 0; k < 40; k += 1) {
    const petite = M.nouvelleSerie(10, h, { activite: PROBLEMES, porte: "etapes", classe: 1 });
    for (let q = 0; q < 60; q += 1) {
      const avant = petite.attendu;
      if (q % 3 === 0) { M.repondre(petite, 99); M.repondre(petite, 99); } else M.repondre(petite, avant);
      M.questionSuivante(petite, h);
      assert.notEqual(petite.attendu, avant);
    }
  }
});

test("un problème en deux étapes raté se reprend avec les mêmes nombres et les mêmes gestes", () => {
  const h = hasard(31);
  for (const palier of [10, 20, 59]) for (let i = 0; i < 400; i += 1) {
    const q = M.nouvelleSerie(palier, h, { activite: PROBLEMES, porte: "etapes", classe: 1 });
    const code = M.codeEtapes(q.termes, q.attendu);
    const s = M.nouvelleSerie(palier, h, { activite: PROBLEMES, porte: "etapes", classe: 1, dabord: [code] });
    assert.deepEqual([s.termes, s.gestes, s.attendu, s.milieu], [q.termes, q.gestes, q.attendu, q.milieu]);
    assert.ok(M.portes(1, PROBLEMES, palier).includes("etapes"));
    M.questionSuivante(s, h);
    assert.ok(s.attendu <= palier);
  }
  // Un nombre inventé dans l'adresse n'ouvre rien d'impossible.
  const s = M.nouvelleSerie(10, h, { activite: PROBLEMES, porte: "etapes", classe: 1, dabord: [1991212, 9999999, 4000000] });
  assert.ok(s.attendu <= 10 && s.termes.every((n) => n <= 12));
});

test("l'addition posée en évaluation : un résultat juste ne cache ni des nombres mal recopiés, ni une retenue fausse", () => {
  const serie = M.question(100, COLONNES, "aposer", 49005);
  const juste = { lignes: [["4", "9"], ["", "5"]], u: "4", r: "1", d: "5" };
  assert.deepEqual(M.jugerPose(serie, juste), { valeur: 54, juste: true });
  assert.ok(M.jugerPose(serie, { ...juste, r: "" }).juste, "la retenue peut rester en tête");
  assert.ok(M.jugerPose(serie, { ...juste, lignes: [["", "5"], ["4", "9"]] }).juste, "dans l'ordre qu'on veut");
  for (const faute of [{ lignes: [["", "1"], ["", "1"]] }, { lignes: [["4", "9"], ["5", ""]] }, { r: "9" }, { d: "4" }]) {
    assert.deepEqual(M.jugerPose(serie, { ...juste, ...faute }), { valeur: faute.d ? 44 : 54, juste: false }, JSON.stringify(faute));
  }
});

test("les choix restent dans le palier, et la bonne dizaine n'a pas de place préférée", () => {
  const suite = hasard(5);
  for (const [palier, dernier] of [[59, 60], [100, 100]]) {
    const places = [0, 0, 0, 0];
    for (let i = 0; i < 8000; i += 1) {
      const n = 11 + Math.floor(suite() * (Math.min(99, palier) - 10));
      const d = Math.floor(n / 10) * 10;
      const choix = M.choixDizaines(d, palier, Math.floor(suite() * 4));
      assert.ok(choix[0] >= 0 && choix[3] <= dernier && choix.includes(d));
      places[choix.indexOf(d)] += 1;
    }
    assert.ok(places.every((x) => x > 0.14 * 8000 && x < 0.36 * 8000), `${palier} : ${places}`);
  }
});

test("autant que : en grande section, trois bouliers dont un seul a autant de billes qu'il y a de canards", () => {
  assert.deepEqual(M.portes(0, COMPARER, 10), ["plus", "moins", "autant"]);
  for (const c of [1, 2]) assert.ok(!M.portes(c, COMPARER, 20).includes("autant"));
  assert.deepEqual(E.pour(0, 10, COMPARER).map((e) => e.id), ["compare", "compare-autant"]);
  const suite = hasard(12);
  for (const palier of [5, 10]) {
    const s = M.nouvelleSerie(palier, suite, { activite: COMPARER, porte: "autant" });
    const places = [0, 0, 0];
    const rangs = [0, 0, 0]; // la bonne est-elle le plus petit, celui du milieu, le plus grand ?
    for (let i = 0; i < 3000; i += 1) {
      assert.equal(s.attendu, s.nombre);
      assert.equal(new Set(s.paire).size, 3);
      assert.ok(s.paire.every((n) => n >= 1 && n <= palier) && s.paire.includes(s.nombre) && s.paire.some((n) => Math.abs(n - s.nombre) === 1));
      assert.deepEqual([s.places.length, new Set(s.places).size], [s.nombre, s.nombre]);
      places[s.paire.indexOf(s.nombre)] += 1;
      rangs[[...s.paire].sort((a, b) => a - b).indexOf(s.nombre)] += 1;
      M.repondre(s, s.attendu);
      M.questionSuivante(s, suite);
    }
    assert.ok(places.every((x) => x > 850 && x < 1150), `${places}`);
    assert.ok(rangs.every((x) => x > 600 && x < 1500), `${rangs}`);
  }
});

test("problèmes en deux étapes : du CP, avec des nombres jusqu'à 30, et une réponse qu'on ne lit pas dans l'énoncé", () => {
  assert.ok(!M.portes(0, PROBLEMES, 10).includes("etapes"));
  const suite = hasard(41);
  for (const palier of [10, 20, 59, 100]) {
    const max = Math.min(30, palier);
    assert.equal(M.portes(1, PROBLEMES, palier).at(-1), "etapes");
    const s = M.nouvelleSerie(palier, suite, { activite: PROBLEMES, porte: "etapes", classe: 1 });
    const histoires = new Map();
    let avant = "";
    for (let i = 0; i < 3000; i += 1) {
      const [a, b, c] = s.termes;
      const compter = (n, x, signe) => (signe === "+" ? n + x : n - x);
      assert.equal(s.milieu, compter(a, b, s.gestes[0]));
      assert.equal(s.attendu, compter(s.milieu, c, s.gestes[1]));
      assert.ok([a, b, c, s.milieu, s.attendu].every((n) => n >= 2 && n <= max) && b !== c && ![a, b, c].includes(s.attendu), `${s.termes}`);
      const texte = HISTOIRES.fr.etapes[s.histoire](a, b, c);
      const enleve = /descendent|perds|s’envolent|donnes|recules/;
      assert.equal(s.gestes, /les autres|collier/.test(texte) ? "--" : enleve.test(texte.split(/puis|Ce soir/)[0]) ? "-+" : "+-", texte);
      assert.notEqual(texte, avant);
      avant = texte;
      histoires.set(s.histoire, (histoires.get(s.histoire) || 0) + 1);
      M.repondre(s, s.attendu);
      M.questionSuivante(s, suite);
    }
    assert.equal(histoires.size, 8);
    assert.ok(Math.min(...histoires.values()) > 100, `${palier} : ${[...histoires]}`);
    const [e] = E.pour(1, palier, PROBLEMES).filter((x) => x.id === "problemes-etapes");
    for (let i = 0; i < 100; i += 1) {
      const q = E.tirer(e, [], suite);
      const combien = (g) => q.filter((x) => x.gestes === g).length;
      assert.ok(combien("+-") >= 3 && combien("-+") >= 3 && combien("--") >= 2);
      assert.equal(new Set(q.map((x) => x.termes.join())).size, 10);
    }
  }
});

test("je décompose : toutes les façons, une question par façon, sans erreur pour une rangée vide ou une façon déjà trouvée", () => {
  assert.deepEqual([5, 6, 7, 8, 9, 10].map((n) => M.facons(n, 2).length), [2, 3, 3, 4, 4, 5]);
  assert.deepEqual([5, 6, 7, 8].map((n) => M.facons(n, 3).length), [2, 3, 4, 5]);
  assert.deepEqual([M.portes(0, DECOMPOSER, 10), M.portes(1, DECOMPOSER, 10)], [["facons", "rond"], ["facons", "rond", "trois"]]);
  assert.ok([5, 20, 59, 100].every((p) => !M.activites(p, "cherche", 1).includes(DECOMPOSER)));
  const suite = hasard(27);
  for (const porte of ["facons", "trois"]) {
    const s = M.nouvelleSerie(10, suite, { activite: DECOMPOSER, porte, classe: 1 });
    const k = porte === "trois" ? 3 : 2;
    assert.deepEqual(M.plateau(s), Array(k).fill(0), "un vrai boulier vide pour commencer");
    for (let tour = 0; tour < 40; tour += 1) {
      const n = s.nombre;
      const toutes = M.facons(n, k);
      for (const [i, f] of toutes.entries()) {
        assert.equal(s.nombre, n, "le même nombre jusqu'à la dernière façon");
        assert.equal(M.essayerFacon(s, [n, ...Array(k - 1).fill(0)]), "vide");
        if (i) assert.equal(M.essayerFacon(s, [...toutes[i - 1]].reverse()), "deja");
        assert.equal(s.essais, 0);
        assert.ok(f.every((x) => x >= 1 && x <= 10));
        assert.equal(M.essayerFacon(s, [...f].reverse()), "juste");
        assert.deepEqual(M.plateau(s, true), [...f].reverse(), "les billes restent où l'enfant les a mises");
        M.questionSuivante(s, suite);
      }
      assert.notEqual(s.nombre, n);
      assert.deepEqual(s.trouvees, []);
    }
  }
  // Deux erreurs : une façon qui manquait se montre, et le nombre revient une seule fois.
  const s = M.nouvelleSerie(10, suite, { activite: DECOMPOSER, porte: "facons", classe: 0 });
  const n = s.nombre;
  assert.equal(M.essayerFacon(s, [n, 1]), "encore");
  assert.equal(M.essayerFacon(s, [1, 1]), "montre");
  assert.equal(M.somme(s.trouvees[0]), n);
  M.questionSuivante(s, suite);
  if (M.aTrouver(s).length) { M.essayerFacon(s, [10, 10]); M.essayerFacon(s, [10, 10]); }
  assert.equal(s.rates.filter((x) => x === n).length, 1);
});

test("le rond partagé et la table : la partie qui manque, et l'écriture du détail", () => {
  const suite = hasard(28);
  for (const [activite, porte, min] of [[DECOMPOSER, "rond", 4], [COUVERTS, "manque", 2]]) {
    const s = M.nouvelleSerie(10, suite, { activite, porte, classe: 0 });
    const touts = new Set();
    for (let i = 0; i < 600; i += 1) {
      assert.ok(s.nombre >= min && s.nombre <= 10 && s.montre >= 1 && s.attendu >= 1);
      assert.equal(s.montre + s.attendu, s.nombre);
      assert.equal(M.ecriture(s), `${s.montre}+?=${s.nombre}`);
      touts.add(s.nombre);
      assert.equal(M.repondre(s, s.attendu), "juste");
      M.questionSuivante(s, suite);
    }
    assert.equal(touts.size, 11 - min);
  }
  for (const palier of [5, 10]) for (const porte of ["assiettes", "chiffres"]) {
    const s = M.nouvelleSerie(palier, suite, { activite: COUVERTS, porte, classe: 0 });
    for (let i = 0; i < 100; i += 1) { assert.ok(s.attendu >= 1 && s.attendu <= palier && s.attendu === s.nombre); M.repondre(s, s.attendu); M.questionSuivante(s, suite); }
  }
  // La table : en grande section seulement.
  assert.ok(M.activites(5, "compare", 0).includes(COUVERTS) && M.activites(10, "compare", 0).includes(COUVERTS) && !M.activites(10, "compare", 1).includes(COUVERTS));
});

test("je décompose et la table : leurs numéros pour le suivi, et leurs évaluations", () => {
  assert.deepEqual([DECOMPOSER, COUVERTS], [27, 28]);
  assert.deepEqual(E.FACONS.slice(108), ["facons", "rond", "assiettes", "manque"]);
  assert.deepEqual(E.EVALUATIONS.slice(46).map((e) => e.id), ["decompose", "couverts"]);
  const suite = hasard(29);
  const evaluation = (classe, activite) => E.pour(classe, 10, activite)[0];
  assert.equal(evaluation(1, COUVERTS), undefined);
  for (const [classe, activite] of [[0, DECOMPOSER], [1, DECOMPOSER], [0, COUVERTS]]) {
    const vus = new Map();
    for (let i = 0; i < 1000; i += 1) {
      const q = E.tirer(evaluation(classe, activite), [], suite);
      assert.equal(new Set(q.map((s) => `${s.porte}${s.tire}`)).size, 10, "dix questions différentes");
      if (activite === DECOMPOSER) assert.ok(q.filter((s) => s.nombre >= 6 && s.nombre <= 9).length === 8);
      else assert.deepEqual(["assiettes", "chiffres", "manque"].map((p) => q.filter((s) => s.porte === p).length), [4, 2, 4]);
      for (const s of q) vus.set(`${s.porte} ${s.nombre}`, (vus.get(`${s.porte} ${s.nombre}`) || 0) + 1);
    }
    if (activite === DECOMPOSER) for (const n of [5, 6, 7, 8, 9, 10]) assert.ok(vus.get(`rond ${n}`) > 500, `${n} : ${vus.get(`rond ${n}`)}`);
    else for (const n of [5, 6, 7, 8, 9, 10]) assert.ok(vus.get(`assiettes ${n}`) > 500, `${n}`);
  }
});

test("la table : des assiettes jamais posées pareil, qui ne se touchent pas, et des cuillères en vrac", () => {
  const suite = hasard(31);
  const { large, place, haut, parRang } = M.TABLE;
  for (const palier of [5, 10]) for (const porte of M.portes(0, COUVERTS, palier)) {
    const s = M.nouvelleSerie(palier, suite, { activite: COUVERTS, porte, classe: 0 });
    const vues = new Set();
    for (let i = 0; i < 400; i += 1) {
      assert.equal(s.assiettes.length, s.nombre);
      for (const [x, y] of s.assiettes) assert.ok(x >= 0 && x <= large - place && y / haut < (palier === 5 ? 2 : 3), `${x} ${y}`);
      for (const [a, b] of s.assiettes.flatMap((p1, k) => s.assiettes.slice(k + 1).map((p2) => [p1, p2]))) assert.ok(a[1] !== b[1] || Math.abs(a[0] - b[0]) >= place - 1, `${a} ${b}`);
      assert.ok([0, 1, 2].every((r) => s.assiettes.filter(([, y]) => y === r * haut).length <= parRang));
      assert.ok(s.vrac.length > palier, "toujours plus de cuillères que d'assiettes");
      vues.add(JSON.stringify([...s.assiettes].sort()));
      M.repondre(s, s.attendu);
      M.questionSuivante(s, suite);
    }
    assert.ok(vues.size > 350, `${palier} ${porte} : ${vues.size}`);
  }
});
const J = require("../outils/bouliers/rekenrek/mon_boulier/jour.js");
const NIVEAUX = M.CLASSES.flatMap((c, classe) => c.paliers.map((palier) => [classe, palier]));
// Des évaluations réussies : toutes celles d'un palier, ou seulement celles qu'on nomme.
const reussi = (classe, palier, noms = null, note = 8) => Object.keys(M.MENUS).flatMap((m) => M.activites(palier, m, classe)).flatMap((a) => E.pour(classe, palier, a)).filter((e) => !noms || noms.includes(e.id))
  .map((e) => ({ t: 1, c: classe, p: palier, e: e.id, s: 8, q: E.tirer(e, [], hasard(palier + 3)).map((serie, i) => E.ligne(serie, i < note ? null : 0)) }));
const DEPART = ["construis-chiffres", "trouve-oreille", "cachees"];

test("le nombre du jour : chaque case parle bien du nombre, et sa bonne réponse passe, à tous les niveaux", () => {
  for (const [classe, palier] of NIVEAUX.filter(([, p]) => p > 5)) {
    const vus = new Set();
    for (const n of J.nombres(palier)) {
      const cases = J.possibles(classe, palier, n);
      assert.ok(cases.length >= 6, `${classe} ${palier} ${n} : ${cases.length}`);
      for (const { genre, questions } of cases) {
        vus.add(genre);
        const premiere = J.premieresPour(classe, palier).includes(genre);
        for (const q of questions) {
          const s = J.question({ jour: 20450, nombre: n }, q);
          assert.ok(M.entier(s.attendu, 0, 100), `${genre} ${n} : ${s.attendu}`);
          if (premiere) assert.equal(s.attendu, n, `${genre} fait découvrir ${n}`);
          else assert.ok([s.nombre, s.montre, s.termes?.[0], s.tire, Math.floor(s.tire / 1000), s.tire - 3].includes(n) || genre === "completer" || s.paire?.includes(n), `${genre} parle bien de ${n}`);
          if (genre === "autrement") {
            assert.ok(M.aTrouver(s).every((f) => f.every((x) => x >= 1 && x <= 10)), "dix billes par rangée");
            assert.equal(M.essayerFacon(s, M.aTrouver(s)[0]), "juste");
          } else if (["posee", "retrait"].includes(genre)) assert.ok(s.termes.length >= 2);
          else {
            if (genre === "etapes") assert.equal(s.termes.slice(1).reduce((t, x, i) => (s.gestes[i] === "+" ? t + x : t - x), s.termes[0]), n);
            assert.equal(M.repondre(s, s.attendu), "juste", genre);
          }
        }
      }
    }
    assert.deepEqual([...vus].sort(), [...J.premieresPour(classe, palier), ...J.casesPour(classe, palier)].filter((g) => !(palier === 10 && g === "dizaines")).sort(), `${classe} ${palier}`);
    // Chaque case dépend d'évaluations qui existent à ce niveau.
    const existent = reussi(classe, palier).map((x) => x.e);
    const plusBas = reussi(classe, 10).map((x) => x.e);
    for (const g of vus) for (const [id, p] of J.evaluationsDe(g, palier, classe)) assert.ok((p === palier ? existent : plusBas).includes(id), `${classe} ${palier} ${g} : ${id}`);
  }
});

test("le nombre du jour : pas de carte avant d'avoir réussi de quoi la remplir, et seulement ce qui est réussi", () => {
  const carte = (classe, evaluations) => J.carte({ classe, evaluations, jour: 20450 });
  assert.equal(carte(0, []), null);
  assert.equal(carte(0, reussi(0, 10, DEPART.slice(1))), null);
  assert.equal(carte(0, reussi(0, 10, DEPART, 7)), null, "7 sur 10 n'est pas réussi");
  assert.equal(carte(1, reussi(0, 10)), null, "la grande section ne compte pas pour le CP");
  assert.deepEqual(carte(0, reussi(0, 10, DEPART)).cases.map((c) => c.genre).sort(), ["cadre", "completer", "construire", "ecrire"]);
  assert.equal(carte(1, [...reussi(1, 10), ...reussi(1, 20)]).palier, 20, "le plus grand palier prêt");
  assert.equal(carte(1, [...reussi(1, 10), ...reussi(1, 20, DEPART.slice(1))]).palier, 10, "pas encore prêt jusqu'à 20");
});

test("le nombre du jour : sur des mois, jamais deux fois de suite le même nombre, et tout ce qui est réussi revient", () => {
  for (const [classe, palier] of [[0, 10], [1, 20], [1, 59], [2, 100]]) {
    const evaluations = reussi(classe, palier).concat(palier > 10 && classe ? reussi(classe, 10, ["decompose"]) : []);
    const sues = J.acquises(evaluations, classe, palier);
    const h = hasard(palier + classe);
    const dernier = new Map(sues.map((g) => [g, 0]));
    let garde = null;
    for (let i = 1; i <= 150; i += 1) {
      const c = J.carte({ classe, evaluations, jour: 20450 + i, garde });
      assert.notEqual(c.nombre, garde?.n);
      assert.equal(new Set(c.cases.map((x) => x.genre)).size, 4);
      assert.ok(J.premieresPour(classe, palier).includes(c.cases[0].genre));
      assert.ok(c.cases.every((x) => sues.includes(x.genre)));
      assert.ok(c.cases.filter((x) => c.revu[`${x.genre}|${palier}`]?.[1] > 0).length <= 2, "de quoi réussir aussi");
      assert.deepEqual(J.depuis(JSON.parse(JSON.stringify(J.garder(c))), classe), c, "la même carte en revenant");
      c.cases.forEach((x, k) => { dernier.set(x.genre, i); c.ici = k; const juste = h() < 0.9; while (J.avancer(c, juste)) { /* toutes ses questions */ } });
      assert.ok(J.finie(c));
      garde = JSON.parse(JSON.stringify(J.garder(c)));
      for (const [g, vu] of dernier) assert.ok(i - vu <= 40, `${g} attend depuis ${i - vu} jours`);
    }
  }
});

test("le nombre du jour : réussie, une case revient après 3 jours, une semaine, un mois ; ratée, le lendemain ; ratée encore, à retravailler", () => {
  let v = J.noter(undefined, 100, true);
  assert.deepEqual(v, [100, 0, 1, 103]);
  assert.deepEqual(J.noter(v, 101, true), [101, 0, 1, 103], "revue en avance, elle garde sa date");
  v = J.noter(v, 103, true);
  assert.equal(v[3], 110);
  v = J.noter(v, 110, true);
  assert.equal(v[3], 140);
  assert.equal(J.noter(v, 140, true)[3], 170);
  v = J.noter(v, 141, false);
  assert.deepEqual(v, [141, 1, 0, 142]);
  assert.deepEqual(J.aRetravailler({ r: { "double|10": v } }, 0, 10), []);
  v = J.noter(v, 142, false);
  assert.deepEqual(J.aRetravailler({ r: { "double|10": v } }, 0, 10), [DOUBLES]);
  assert.deepEqual(J.aRetravailler({ r: { "double|10": v } }, 1, 20), [], "seulement à son palier");
  assert.deepEqual(J.aRetravailler({ r: { "double|10": J.noter(v, 143, true) } }, 0, 10), [], "réussie, elle n'est plus à retravailler");

  // Ratée aujourd'hui, elle est sur la carte de demain ; le même jour, une autre carte change de nombre.
  const evaluations = reussi(0, 10);
  const c = J.carte({ classe: 0, evaluations, jour: 20450 });
  c.ici = 1;
  const { genre } = c.cases[1];
  while (J.avancer(c, false)) { /* toutes ses questions */ }
  assert.equal(c.cases[1].etat, "montre");
  const garde = J.garder(c);
  assert.ok(J.carte({ classe: 0, evaluations, jour: 20451, garde }).cases.some((x) => x.genre === genre));
  assert.notEqual(J.carte({ classe: 0, evaluations, jour: 20450, garde }).nombre, c.nombre);
});

test("le nombre du jour : une mémoire abîmée ne casse rien", () => {
  const bonne = J.garder(J.carte({ classe: 0, evaluations: reussi(0, 10), jour: 20450 }));
  for (const abime of [null, {}, 3, { ...bonne, n: 99 }, { ...bonne, p: 59 }, { ...bonne, g: ["double", "cadre", "suite", "voisins"] }, { ...bonne, g: bonne.g.slice(1) }, { ...bonne, e: null }]) assert.equal(J.depuis(abime, 0), null);
  assert.deepEqual(J.depuis({ ...bonne, r: { "double|10": "x", "rien|10": [1, 0, 1, 2], "cadre|10": [1, 0, 1, 4] }, v: 7 }, 0).revu, { "cadre|10": [1, 0, 1, 4] });
  assert.ok(J.carte({ classe: 0, evaluations: reussi(0, 10), jour: 20450, garde: { r: 4, v: "a", n: null } }));
});
