// « Mon boulier en classe » : fiches du nombre du jour et questions pour l'ardoise, sans écran.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../outils/bouliers/rekenrek/mon_boulier/core.js");
const C = require("../outils/bouliers/rekenrek/mon_boulier/classe.js");
const partout = M.CLASSES.flatMap(({ paliers }, classe) => paliers.map((palier) => ({ classe, palier })));

// « 25 − 12 + 6 » ou « 4 × 7 », calculé de gauche à droite.
function calculer(texte) {
  let total = 0;
  let signe = "+";
  for (const x of texte.split(" ")) {
    if ("+−×".includes(x)) signe = x;
    else if (signe === "×") total *= Number(x);
    else total += signe === "+" ? Number(x) : -Number(x);
  }
  return total;
}

test("une fiche n'a jamais de case vide ni deux fois la même, quel que soit le nombre", () => {
  for (const ici of partout) {
    for (const [nom, cases] of C.fiches(ici.classe, ici.palier)) {
      for (const n of C.nombres(ici.palier)) {
        const prises = C.casesPour(cases, { ...ici, n });
        assert.equal(new Set(prises).size, cases.length, `${nom} ${n}`);
        for (const g of prises) assert.ok(C.CASES[g].va({ ...ici, n }), `${nom} ${n} ${g}`);
      }
    }
  }
});

test("au hasard : un nombre qui va avec les quatre cases, jamais deux fois de suite le même", () => {
  for (const ici of partout) {
    for (const [nom, cases] of C.fiches(ici.classe, ici.palier)) {
      let dernier = 0;
      for (let i = 0; i < 40; i += 1) {
        const n = C.nombreAuHasard(cases, ici, dernier);
        assert.notEqual(n, dernier);
        assert.deepEqual(C.casesPour(cases, { ...ici, n }), cases, `${nom} ${n}`);
        dernier = n;
      }
    }
  }
});

test("les décompositions et les écritures font bien le nombre", () => {
  for (let n = 3; n <= 100; n += 1) {
    assert.ok(C.coupes(n).length, String(n));
    for (const [a, b] of C.coupes(n)) assert.ok(a > 0 && b > 0 && a + b === n);
    if (n > 10) for (const e of C.ecritures(n)) assert.equal(calculer(e), n, e);
  }
});

test("toutes les activités de l'appli de l'élève sont là, sauf « Je trouve le nombre », réuni avec « J'écris »", () => {
  const ordre = (l) => [...l].sort((a, b) => a - b);
  for (const { classe, palier } of partout) {
    const eleve = Object.keys(M.MENUS).flatMap((m) => M.activites(palier, m, classe)).filter((a) => a !== M.ECRIRE && !(a === M.CACHEES && palier === 5));
    assert.deepEqual(ordre(C.questionsPour(classe, palier).map((q) => q.activite)), ordre(eleve));
  }
});

test("chaque façon donne le bon nombre de questions, et le calcul d'un problème tombe juste", () => {
  for (const { classe, palier } of partout) {
    for (const q of C.questionsPour(classe, palier)) {
      const facons = q.facons(classe, palier, q.activite);
      assert.ok(facons.some(([p]) => p === C.faconDepart(facons)), q.id);
      for (const [facon] of facons) {
        const liste = C.tirer({ classe, palier, id: q.id, facon, combien: 10 });
        assert.equal(liste.length, q.id === "compter" ? 1 : 10);
        for (const s of q.id === "problemes" ? liste : []) {
          const calcul = C.calculDuProbleme(s);
          assert.ok(calcul.includes(`[${s.attendu}]`), calcul);
          if (classe === 0) assert.doesNotMatch(calcul, /[+−×=]/);
          else {
            const [gauche, droite] = calcul.replaceAll("[", "").replaceAll("]", "").split(" = ");
            assert.equal(calculer(gauche), Number(droite), calcul);
          }
        }
      }
    }
  }
});

test("à imprimer : les fiches d'exercices sont pleines, et les évaluations sont celles de l'appli", () => {
  for (const { classe, palier } of partout) {
    const activites = C.imprimables(classe, palier);
    assert.ok(!activites.some((q) => q.id === "compter"));
    for (const q of activites) {
      for (const [facon] of q.facons(classe, palier, q.activite)) {
        const liste = C.exercice({ classe, palier, id: q.id, facon });
        assert.ok([5, 6, 10, 20].includes(liste.length), `${q.id} ${facon} ${liste.length}`);
        for (const s of liste) assert.equal(s.classe, classe);
      }
      const evaluations = C.evaluationsPour(classe, palier, q);
      if (palier === 5) assert.equal(evaluations.length, 0);
      if (evaluations.length > 1) assert.equal(new Set(evaluations.map((x) => x.nom)).size, evaluations.length, `${q.id} : deux évaluations du même nom`);
      for (const { e } of evaluations) {
        const [a, b] = C.versions(e);
        for (const version of [a, b]) {
          assert.equal(version.length, 10);
          assert.ok(version.every((s) => e.portes.includes(s.porte)), e.id);
        }
      }
    }
  }
});

test("deux voisins : la version B évite les questions de la version A quand il y en a assez", () => {
  const q = C.QUESTIONS.find((x) => x.id === "billes");
  const { e } = C.evaluationsPour(1, 100, q)[0];
  for (let i = 0; i < 30; i += 1) {
    const [a, b] = C.versions(e).map((version) => version.map((s) => s.nombre));
    assert.ok(b.filter((n) => a.includes(n)).length <= 2, `${a} / ${b}`);
  }
});

test("les fiches nouvelles : quatre cases qui vont ensemble avec le nombre, toutes différentes, et rien d'oublié", () => {
  for (const ici of partout) {
    const nombres = Array.from({ length: 60 }, (_, i) => C.nombres(ici.palier)[i % C.nombres(ici.palier).length]);
    const servies = new Set();
    C.fichesNouvelles(ici, nombres).forEach((cases, i) => {
      assert.equal(new Set(cases).size, 4);
      assert.equal(cases[0], "construire");
      for (const g of cases) { servies.add(g); assert.ok(C.CASES[g].va({ ...ici, n: nombres[i] }), `${g} ${nombres[i]}`); }
    });
    for (const g of C.possiblesSansNombre(ici)) assert.ok(servies.has(g), `${ici.classe}/${ici.palier} ${g} ne sort jamais`);
    const six = C.fichesNouvelles(ici, Array(6).fill(nombres[3])).map((cases) => [...cases].sort().join());
    assert.equal(new Set(six).size, 6);
  }
});

test("toutes les façons de jouer de l'appli s'impriment, sauf la comptine écoutée et « J'écris » avec le boulier, qui est « Je lis »", () => {
  for (const { classe, palier } of partout) {
    for (const m of Object.keys(M.MENUS)) {
      for (const activite of M.activites(palier, m, classe)) {
        if (activite === M.COMPTER || (activite === M.CACHEES && palier === 5)) continue;
        const q = C.QUESTIONS.find((x) => x.activite === (activite === M.ECRIRE ? M.MANUSCRIT : activite));
        const papier = C.faconsPapier(classe, palier, q).map(([p]) => p);
        const absentes = M.portes(classe, activite, palier).map((p) => p.replace(/-(tete|cache)$/, "")).filter((p) => !papier.includes(p));
        assert.deepEqual(absentes.filter((p) => !(activite === M.SUITE && p === "ecoute") && !(activite === M.MANUSCRIT && p === "billes")), [], `${classe}/${palier} ${q.id}`);
        for (const p of papier) assert.ok(C.exercice({ classe, palier, id: q.id, facon: p }).every((s) => s.porte === p), `${q.id} ${p}`);
      }
    }
  }
});

test("une feuille mélangée : quatre activités différentes de la classe, sans dictée, et deux versions sans question répétée", () => {
  for (const { classe, palier } of partout) {
    for (let i = 0; i < 20; i += 1) {
      const choix = C.melange(classe, palier);
      assert.equal(new Set(choix.map((e) => e.id)).size, 4, `${classe}/${palier}`);
      for (const { id, facon } of choix) {
        const q = C.QUESTIONS.find((x) => x.id === id);
        assert.ok(C.imprimables(classe, palier).includes(q));
        assert.ok(C.faconsPapier(classe, palier, q).some(([p]) => p === facon));
        assert.ok(!["oreille", "claps"].includes(facon) && id !== "flash");
        const [a, b] = C.questionsMelees({ classe, palier, id, facon }, 6);
        const cle = (s) => JSON.stringify([s.nombre, s.termes, s.montre, s.paire, s.cartes]);
        assert.ok(a.length > 0 && a.length === b.length);
        assert.equal(new Set(a.map(cle)).size, a.length, `${id} ${facon}`);
        assert.equal(new Set(b.map(cle)).size, b.length, `${id} ${facon}`);
      }
    }
  }
});

test("« Un peu de tout » : des activités toutes différentes tant qu'il y en a assez, rien à écouter ni à tracer", () => {
  for (const { classe, palier } of partout) {
    for (const combien of [5, 10]) {
      for (let i = 0; i < 20; i += 1) {
        const serie = C.tirerDeTout({ classe, palier, combien });
        assert.equal(serie.length, combien);
        assert.ok(serie.every((s) => s.porte !== "oreille" && ![M.COMPTER, M.TRACER, M.FLASH].includes(s.activite)));
        assert.ok(new Set(serie.map((s) => s.activite)).size >= 5, `${classe}/${palier}`);
      }
    }
  }
});

test("la classe borne ce que l'élève écrit : la comptine, les chiffres à tracer, le nombre du jour", () => {
  for (const { classe, palier } of partout) {
    const loin = Math.max(10, palier);
    for (const id of ["suite", "tracer"]) {
      const q = C.QUESTIONS.find((x) => x.id === id);
      if (!C.imprimables(classe, palier).includes(q)) continue;
      for (const [facon] of q.facons(classe, palier, q.activite)) for (const s of C.exercice({ classe, palier, id, facon })) assert.ok(s.nombre <= (id === "tracer" && palier === 5 ? 5 : loin), `${classe}/${palier} ${id} ${facon} ${s.nombre}`);
      for (const { e } of C.evaluationsPour(classe, palier, q)) for (const s of C.versions(e).flat()) assert.ok(s.nombre <= loin, `${e.id} ${s.nombre}`);
    }
    for (const n of C.nombres(palier)) {
      for (const g of ["voisins", "comparer"]) if (C.CASES[g].va({ n, classe, palier })) assert.ok(n < palier);
      const grands = C.savoirs({ n, classe, palier }).flatMap((x) => (x.match(/\d+/g) || []).map(Number));
      assert.ok(Math.max(...grands) <= (palier === 59 ? 60 : loin), `${classe}/${palier} ${n} ${grands}`);
      if (n > 10) assert.ok(C.ecritures(n, palier).length >= 3, String(n));
    }
  }
});

test("ce qui se dit à toute la classe est le même dans les versions A et B ; le reste change au moins d'ordre", () => {
  for (const { classe, palier } of partout) for (const q of C.imprimables(classe, palier)) for (const [facon] of C.faconsPapier(classe, palier, q)) {
    const [a, b] = C.questionsMelees({ classe, palier, id: q.id, facon }, 5);
    if (["oreille", "claps"].includes(facon) || q.id === "flash") assert.deepEqual(a, b, `${q.id} ${facon}`);
    else if (a.length > 1) assert.notDeepEqual(a, b, `${classe}/${palier} ${q.id} ${facon}`);
  }
});
