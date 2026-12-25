import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const M = require("../outils/bouliers/rekenrek/mon_boulier/core.js");
const { COMPTER, CONSTRUIRE, LIRE, ECRIRE, FLASH, VOISIN, COMPARER, CACHEES, CONTINUER, SUITE, RANG, PROBLEMES, TRACER, DOUBLES } = M;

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
  assert.deepEqual(M.portes(0, CONSTRUIRE), ["oreille", "chiffres"]);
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
      const choix = M.choixVoisins(n, palier);
      assert.equal(new Set(choix).size, 4);
      assert.ok(choix.includes(n) && choix.every((x) => x >= 0 && x <= palier));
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
  for (const a of [...M.activites(10), ...M.activites(10, "calcul")]) assert.ok(M.portes(0, a, 10).every((p) => !p.endsWith("-tete")));
  assert.deepEqual(M.portes(1, CACHEES), ["billes", "billes-tete"]);
  assert.deepEqual(M.activites(5), [COMPTER, CONSTRUIRE, LIRE, ECRIRE, TRACER, FLASH, SUITE, VOISIN, COMPARER, RANG]);
  assert.deepEqual(M.activites(10), M.MENUS.nombres);
  assert.deepEqual(M.activites(10, "calcul"), [CACHEES, DOUBLES, PROBLEMES]);
  assert.deepEqual(M.activites(59), [COMPTER, CONSTRUIRE, CONTINUER, LIRE, ECRIRE, FLASH, SUITE, VOISIN]);
  assert.deepEqual(M.activites(59, "calcul"), []);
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
      assert.ok(M.choixVoisins(s.attendu, 100).includes(s.attendu));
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

test("petits problèmes : l'histoire et la réponse vont ensemble, sans dépasser le palier", () => {
  for (const palier of [5, 10, 20]) {
    for (const porte of M.portes(0, PROBLEMES, palier)) {
      for (const s of toutes(PROBLEMES, porte, palier)) {
        const [a, b] = s.termes;
        assert.equal(s.attendu, { ajoute: a + b, enleve: a - b, partage: a / b }[porte]);
        assert.ok(a >= 1 && b >= 1 && a <= palier && s.attendu >= 1 && s.attendu <= palier);
        assert.ok([0, 1, 2].includes(s.histoire));
        assert.equal(M.somme(M.plateau(s)), 0, "l'enfant construit lui-même");
      }
    }
  }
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
  assert.deepEqual(M.relire('{"classe":1,"palier":5,"langue":"en","bleu":true}'), { langue: "en", classe: 1, palier: 10, bleu: true, voix: null });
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
