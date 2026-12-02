// Contrôle du lot EN-M (décidé par Gwenaël le 02/12/2026, remplace le choix EN-C1 du 14/11) : dans TOUS les tests de
// l'appli Évaluations, sujets officiels compris, l'ordre des questions ET l'ordre des réponses changent à chaque passage.
// - le mélange se tire avec un hasard à part (ordre) : l'énoncé officiel reste celui du PDF, un jumeau reste celui de sa
//   graine ; sans ordre (tests, recette ?graine=… sans &ordre=…), le passage garde l'ordre du sujet (l'ordre du PDF) ;
// - exceptions qui ne bougent JAMAIS : les parties d'un test (q.partie) restent dans l'ordre, les questions liées
//   (q.lien) restent ensemble et dans leur ordre, les lignes d'une grille, les étiquettes rangées (rangees: true) et les
//   paires Oui / Non, Vrai / Faux ;
// - la liste des exceptions de chaque test est épinglée ici (elle est recopiée en tête de la notice du lot).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const PAGE = readFileSync(new URL("../outils/evaluations_nationales/evaluation.html", import.meta.url), "utf8");
for (const m of PAGE.matchAll(/<script src="\.\/((?:sujets\/)?[\w]+\.js)\?v=[^"]+"><\/script>/g))
  if (m[1] !== "evaluation.js") require(`../outils/evaluations_nationales/${m[1]}`);
const EN = globalThis.EN, S = globalThis.EN_SUJETS;
const { hasard, construire, reponsesRangees } = EN;

const texte = (h) => String(h ?? "").replace(/<svg[\s\S]*?<\/svg>/g, "[figure]").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const ORDRES = 300; // passages simulés par sujet
// Tous les passages possibles d'un test : chaque sujet officiel, et un jumeau quand le test en a.
const passages = [];
for (const [id, s] of Object.entries(S)) {
  for (const o of s.officiels) passages.push({ id, s, nom: `${id}/${o.cle}`, graine: 1, officiel: o, modele: o });
  if (s.jumeaux !== false) passages.push({ id, s, nom: `${id}/jumeau`, graine: 4242, officiel: null, modele: undefined });
}
const jouer = (p, ordre) => construire(p.s, hasard(p.graine), p.officiel, null, p.modele, ordre === undefined ? undefined : hasard(ordre));
const empreinte = (it) => JSON.stringify([it.q.num, it.g.enonce, it.g.apres || "", it.g.figure || "", it.g.grille || null, it.g.saisie || null,
  it.choix.map((c) => [c.html, c.juste]).sort((a, b) => (a[0] < b[0] ? -1 : 1))]);

test("le mélange ne change rien au contenu : mêmes questions, mêmes énoncés, mêmes réponses (graine intacte)", () => {
  for (const p of passages) {
    const ref = new Map(jouer(p).map((it) => [it.q.num, empreinte(it)]));
    for (let o = 1; o <= 40; o++) {
      const its = jouer(p, o);
      assert.equal(its.length, ref.size, p.nom);
      assert.deepEqual(new Map(its.map((it) => [it.q.num, empreinte(it)])), ref, `${p.nom} ordre ${o}`);
    }
  }
});

test("sans ordre de passage, l'ordre du sujet (l'ordre du PDF pour un sujet officiel) : questions et réponses", () => {
  for (const p of passages.filter((x) => x.officiel)) {
    const its = jouer(p);
    assert.deepEqual(its.map((it) => it.q.num), p.s.questions.map((q) => q.num), p.nom);
    for (const it of its) if (!it.g.grille) assert.deepEqual(it.choix.map((c) => c.html), (it.g.choix || []).map((c) => c.html), `${p.nom} q${it.q.num}`);
  }
});

test("l'ordre des questions change à chaque passage, chaque question passe partout", () => {
  for (const p of passages) {
    const n = p.s.questions.length, vus = new Set(), places = new Map();
    for (let o = 1; o <= ORDRES; o++) {
      const nums = jouer(p, o).map((it) => it.q.num);
      vus.add(nums.join(","));
      nums.forEach((num, k) => { if (!places.has(num)) places.set(num, new Set()); places.get(num).add(k); });
    }
    assert.ok(vus.size > ORDRES * 0.95, `${p.nom} : ${vus.size} ordres différents sur ${ORDRES}`);
    // Chaque question arrive au moins à la moitié des places possibles (n ≥ 7 dans tous les tests).
    for (const [num, pl] of places) assert.ok(pl.size >= Math.min(n, ORDRES) / 2, `${p.nom} Q${num} : ${pl.size} places sur ${n}`);
    // L'officiel n'est presque jamais dans l'ordre du PDF.
    assert.ok(!vus.has(p.s.questions.map((q) => q.num).join(",")) || n < 5, `${p.nom} : un passage dans l'ordre du PDF`);
  }
});

test("l'ordre des réponses change : la bonne réponse passe à toutes les places (sauf exceptions)", () => {
  for (const p of passages) {
    const places = new Map();
    for (let o = 1; o <= ORDRES; o++)
      for (const it of jouer(p, o)) {
        if (it.g.grille || it.choix.length < 2 || reponsesRangees(it.g)) continue;
        const k = it.choix.findIndex((c) => c.juste);
        if (k < 0) continue; // réponse sur la feuille, pavé : pas de liste
        if (!places.has(it.q.num)) places.set(it.q.num, { n: it.choix.length, vues: new Array(it.choix.length).fill(0) });
        places.get(it.q.num).vues[k]++;
      }
    for (const [num, { n, vues }] of places)
      assert.ok(vues.every((v) => v >= ORDRES / n / 3), `${p.nom} Q${num} : bonne réponse aux places ${vues.join(" / ")}`);
  }
});

// Les exceptions, test par test (recopiées en tête de la notice du lot EN-M). Une réponse qui ressemble à une étiquette
// rangée sans être déclarée fait échouer le test suivant : on ne peut pas oublier d'en déclarer une.
const RANGEES = {
  "3e-automatismes/outil": [20], "3e-automatismes/jumeau": [20],
  // Lot EN11 : « La situation 1 » à « La situation 4 » (test de l'académie, Q29).
  "3e-academique/novembre-2026": [29], "3e-academique/jumeau": [29],
  "4e-automatismes/2026": [20], "4e-automatismes/2024-2025": [20], "4e-automatismes/jumeau": [20],
  "6e-pos-geometrie/outil": [4, 13],
  "4e-exemples-nombres/eduscol": [2, 9],
  "4e-exemples-expressions/eduscol": [6],
  "4e-exemples-geometrie/7a": [7], "4e-exemples-geometrie/7b": [7],
};
const GRILLES = {
  "6e-pos-nombres/outil": [12], "6e-pos-grandeurs/outil": [11, 12],
  "4e-exemples-nombres/eduscol": [4, 6, 8], "4e-exemples-expressions/eduscol": [5],
};

test("les exceptions, test par test : étiquettes rangées, Oui / Non, Vrai / Faux, grilles (liste de la notice)", () => {
  const rangees = {}, grilles = {};
  for (const p of passages)
    for (const it of jouer(p)) {
      if (it.g.grille) (grilles[p.nom] ||= []).push(it.q.num);
      else if (it.choix.length > 1 && reponsesRangees(it.g)) (rangees[p.nom] ||= []).push(it.q.num);
    }
  assert.deepEqual(rangees, RANGEES);
  assert.deepEqual(grilles, GRILLES);
  // Aucune partie, aucune question liée dans les tests actuels (relevé du 02/12/2026 : chaque question est complète).
  for (const [id, s] of Object.entries(S)) for (const q of s.questions) assert.ok(!q.partie && !q.lien, `${id} Q${q.num}`);
});

test("une liste qui ressemble à des étiquettes rangées (A B C D, Figure 1 à 4, le point A…) est forcément déclarée", () => {
  const SUITES = ["ABCD", "1234", "123", "ABC"];
  for (const p of passages)
    for (const it of jouer(p)) {
      if (it.g.grille || it.choix.length < 2) continue;
      const fins = it.choix.map((c) => texte(c.html).match(/^(?:(?:\(f\))?(?:Figure|Production|le point|Vue|Solide)\s*)?([A-D1-4])$/));
      if (!fins.every(Boolean)) continue;
      const suite = fins.map((m) => m[1]).join("");
      if (SUITES.includes(suite)) assert.ok(reponsesRangees(it.g), `${p.nom} Q${it.q.num} : « ${it.choix.map((c) => texte(c.html)).join(" | ")} » à déclarer (rangees: true)`);
    }
});

test("les exceptions ne bougent jamais : étiquettes, Oui / Non, Vrai / Faux et lignes des grilles, à chaque passage", () => {
  for (const p of passages) {
    const ref = new Map(jouer(p).map((it) => [it.q.num, it]));
    for (let o = 1; o <= ORDRES; o++)
      for (const it of jouer(p, o)) {
        const r = ref.get(it.q.num);
        if (it.g.grille) assert.deepEqual(it.g.grille.lignes.map((l) => l.html), r.g.grille.lignes.map((l) => l.html), `${p.nom} Q${it.q.num} grille`);
        else if (reponsesRangees(it.g)) assert.deepEqual(it.choix.map((c) => c.html), r.choix.map((c) => c.html), `${p.nom} Q${it.q.num} ordre ${o}`);
      }
  }
});

test("parties et questions liées : les parties dans l'ordre, un bloc lié reste entier et dans son ordre", () => {
  // Un test fabriqué : partie 1 (Q1 à Q6, dont Q2-Q3-Q4 liées), partie 2 (Q7 à Q12, dont Q10-Q11 liées).
  const q = (num, partie, lien) => ({ num, domaine: "NC", partie, lien, competence: "x",
    generer: () => ({ enonce: `Q${num}`, choix: ["a", "b", "c", "d"].map((h, k) => ({ html: `${num}${h}`, juste: k === 0 })) }) });
  const faux = { id: "essai", jumeaux: false, officiels: [{ cle: "o", annee: 2026 }],
    questions: [q(1, 1), q(2, 1, "x"), q(3, 1, "x"), q(4, 1, "x"), q(5, 1), q(6, 1), q(7, 2), q(8, 2), q(9, 2), q(10, 2, "y"), q(11, 2, "y"), q(12, 2)] };
  const vus = new Set();
  for (let o = 1; o <= ORDRES; o++) {
    const nums = construire(faux, hasard(1), faux.officiels[0], null, null, hasard(o)).map((it) => it.q.num);
    vus.add(nums.join(","));
    assert.deepEqual(nums.slice(0, 6).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6], `ordre ${o} : partie 1 d'abord`);
    assert.deepEqual(nums.slice(6).sort((a, b) => a - b), [7, 8, 9, 10, 11, 12], `ordre ${o} : partie 2 ensuite`);
    const i2 = nums.indexOf(2), i10 = nums.indexOf(10);
    assert.deepEqual(nums.slice(i2, i2 + 3), [2, 3, 4], `ordre ${o} : Q2-Q3-Q4 ensemble`);
    assert.deepEqual(nums.slice(i10, i10 + 2), [10, 11], `ordre ${o} : Q10-Q11 ensemble`);
  }
  assert.ok(vus.size > 100, String(vus.size));
  // Refaire ses questions ratées : seules les questions demandées, mélangées elles aussi.
  const rep = new Set();
  for (let o = 1; o <= 60; o++) rep.add(construire(faux, hasard(1), faux.officiels[0], [1, 5, 8], null, hasard(o)).map((it) => it.q.num).join(","));
  assert.ok([...rep].every((x) => x.split(",").sort().join() === "1,5,8"), [...rep].join(" / "));
  assert.ok(rep.size > 1, "questions ratées : l'ordre change aussi");
});

test("la page : un nouvel ordre à chaque passage (officiel compris), la recette rejoue un passage, le bilan rangé par numéro", () => {
  const js = readFileSync(new URL("../outils/evaluations_nationales/evaluation.js", import.meta.url), "utf8");
  assert.match(js, /const ordre = nouvelleGraine\(\);/);
  assert.match(js, /construire\(sujet, hasard\(graine\), officiel, numeros, modele, hasard\(ordre\)\)/);
  assert.match(js, /params\.get\("ordre"\)/);
  assert.match(js, /\.sort\(\(a, b\) => rang\(a\.it\) - rang\(b\.it\)\)/);
  assert.match(js, /\$\("#passe"\)\.dataset\.ordre = /);
});
