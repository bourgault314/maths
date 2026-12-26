// Anzan × ÷ (26/12/2026) : le barème, les tirages, l'explication, le parcours et la page.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const C = require("../outils/calcul_mental/anzan_fois_core.js");
const P = require("../outils/calcul_mental/anzan_fois_parcours.js");
const lire = f => readFileSync(new URL(`../outils/calcul_mental/${f}`, import.meta.url), "utf8");
const long = n => String(n).length;
const paire = c => (c.operation === "fois" ? [c.gauche, c.droite] : [c.resultat, c.droite]);
const toutes = [...C.ETAPES.fois, ...C.ETAPES.divise];
const numero = (op, rang, etape) => ((op === "divise" ? 23 : 0) + rang) * 100 + etape * 10;

test("la grille : 23 grades par opération, les mêmes des deux côtés, des numéros croissants", () => {
  for (const op of C.OPERATIONS) {
    const l = C.ETAPES[op];
    assert.equal(new Set(l.map(e => e.grade)).size, 23);
    l.forEach((e, i) => { if (i) assert.ok(e.numero > l[i - 1].numero && e.grade - l[i - 1].grade <= 1); });
  }
  C.ETAPES.fois.forEach((e, i) => {
    const d = C.ETAPES.divise[i];
    assert.deepEqual([e.chrono, e.seuil, e.calculs, e.plan], [d.chrono, d.seuil, d.calculs, d.plan]);
  });
  const nom = n => C.nomGrade(n).replace(/\u00a0/g, " ");
  assert.deepEqual([1, 8, 13, 14, 23, 24, 46].map(nom), ["10e kyu", "pré-3e kyu", "1er kyu", "1er dan", "10e dan", "10e kyu", "10e dan"]);
  assert.deepEqual([1, 8, 13, 14, 15, 23].map(C.nomJaponais), ["十級", "準三級", "一級", "初段", "二段", "十段"]);
});

test("les kyu et les dan officiels : la taille des nombres est celle de la fédération japonaise", () => {
  // La dernière étape de chaque kyu, chiffres des deux nombres ensemble.
  const attendu = {5: [3], 6: [3], 7: [3], 8: [3, 4], 9: [4], 10: [4], 11: [4], 12: [4, 5], 13: [5]};
  for (const [rang, tailles] of Object.entries(attendu)) {
    const e = C.etapesDuGrade(Number(rang)).at(-1);
    assert.deepEqual([...new Set(e.plan.map(([p]) => p.na + p.nb))].sort(), tailles, `grade ${rang}`);
  }
  assert.deepEqual(C.FEUILLE.map(b => b.map(([p, k]) => [p.na, p.nb, k])), [
    [[2, 3, 10], [3, 2, 10]], [[3, 3, 16], [2, 4, 2], [4, 2, 2]], [[3, 4, 10], [4, 3, 10]]]);
  for (let d = 1; d <= 10; d += 1) {
    const e = C.etapesDuGrade(13 + d).at(-1);
    assert.deepEqual([e.feuille, e.calculs, e.chrono, e.seuil], [true, 60, 180, [20, 24, 28, 32, 36, 40, 44, 48, 52, 58][d - 1]]);
  }
});

test("chaque calcul d'une étape tient ce que l'étape promet", () => {
  const rng = C.mulberry32(20261226);
  const u = a => a % 10;
  const d = a => Math.floor(a / 10) % 10;
  const passe = (a, b) => (d(a) * b * 10) % 100 + u(a) * b >= 100;
  const promesses = {
    "1.1": (a, b) => long(a) === 1 && Math.min(a, b) <= 5, "1.2": (a, b) => a > 5 && b > 5 && a < 10,
    "2.1": a => u(a) === 0 && a >= 20, "2.2": (a, b) => u(a) > 0 && u(a) * b < 10 && d(a) * b < 10,
    "3.1": (a, b) => u(a) * b < 10 && a * b >= 100, "3.2": (a, b) => u(a) * b > 9 && a * b < 100,
    "4.1": (a, b) => u(a) * b > 9 && d(a) * b > 9 && !passe(a, b), "4.2": (a, b) => u(a) * b > 9 && d(a) * b > 9 && passe(a, b),
    "8.1": a => (String(a).match(/0/g) || []).length === 1, "8.2": a => !/0/.test(String(a)),
    "10.1": (a, b) => b % 10 === 0 && u(a) > 0, "10.2": (a, b) => b >= 11 && b <= 19, "12.1": (a, b) => long(a) === 3 && b % 10 === 0
  };
  for (const e of toutes) {
    for (let t = 0; t < (e.feuille ? 15 : 120); t += 1) {
      const serie = C.tirerEtape(e.numero, rng);
      assert.equal(serie.length, e.calculs);
      const vus = new Set();
      serie.forEach((c, i) => {
        const [a, b] = paire(c);
        assert.ok(a > 1 && b > 1 && Number.isInteger(c.resultat));
        assert.equal(c.operation === "fois" ? c.gauche * c.droite : c.resultat * c.droite, c.operation === "fois" ? c.resultat : c.gauche);
        const cle = [a, b].sort((x, y) => x - y).join("x");
        assert.ok(!vus.has(cle), `${e.numero} : ${cle} deux fois`);
        vus.add(cle);
        const p = promesses[`${C.rangDuGrade(e.grade)}.${e.rang}`];
        if (p) assert.ok(p(a, b), `${e.numero} : ${C.texteCalcul(c)}`);
        if (e.feuille) assert.equal(long(a) + long(b), 5 + Math.floor(i / 20), "le facile d'abord");
      });
    }
    assert.equal(C.tirerEtape(e.numero, rng, 5).length, 5, "l'entraînement : cinq calculs");
  }
});

test("les séances libres : toutes les tailles, à 20 calculs", () => {
  const rng = C.mulberry32(3);
  for (const op of C.OPERATIONS) for (let a = 1; a <= 4; a += 1) for (let b = 1; b <= 4; b += 1) {
    const s = C.tirerSeance(op, {a, b, calculs: 20, limite: 0}, rng);
    assert.equal(s.length, 20);
    s.forEach(c => assert.deepEqual(paire(c).map(long), [a, b]));
    assert.ok(Math.max(...s.map(c => long(c.resultat))) <= 8, "la réponse tient dans la case");
  }
});

test("« Comment faire » : du plus grand chiffre au plus petit, et chaque ligne est vraie", () => {
  const texte = (...x) => C.expliquer(C.calculDe(...x)).map(l => `${l.calcul} ; ${l.suite}`.replace(/\u202f/g, " "));
  assert.deepEqual(texte("fois", 47, 8), ["40 × 8 = 320 ; ", "7 × 8 = 56 ; 320 + 56 = 376"]);
  assert.deepEqual(texte("fois", 34, 12), ["34 × 10 = 340 ; ", "34 × 2 = 68 ; 340 + 68 = 408"]);
  assert.deepEqual(texte("divise", 56, 82), ["50 × 82 = 4 100 ; il reste 492", "6 × 82 = 492 ; il ne reste rien"]);
  assert.deepEqual(texte("divise", 40, 7), ["4 × 7 = 28 ; 40 × 7 = 280"]);
  assert.deepEqual(texte("fois", 7, 8), [], "une table ne s'explique pas");
  const rng = C.mulberry32(9);
  for (const e of toutes) for (const c of C.tirerEtape(e.numero, rng)) {
    const lignes = C.expliquer(c);
    for (const l of lignes) for (const m of `${l.calcul} ; ${l.suite}`.replace(/\u202f/g, "").matchAll(/(\d+) ([×+]) (\d+) = (\d+)/g)) {
      assert.equal(m[2] === "×" ? m[1] * m[3] : Number(m[1]) + Number(m[3]), Number(m[4]));
    }
    if (c.operation === "fois" && lignes.length) {
      const fin = lignes.at(-1);
      assert.equal(Number((fin.suite || fin.calcul).replace(/\u202f/g, "").split("= ").pop()), c.resultat);
    }
  }
});

test("réussir : 8 sur 10 au bout de l'étape ; à la feuille, les justes suffisent", () => {
  assert.equal(C.verdict(110, 10, 8), "reussi");
  assert.equal(C.verdict(110, 9, 9), "presque", "pas allé au bout");
  assert.equal(C.verdict(110, 10, 7), "presque");
  assert.equal(C.verdict(110, 10, 5), "rate");
  assert.equal(C.verdict(1420, 23, 20), "reussi");
  assert.equal(C.verdict(1420, 60, 19), "presque");
});

// ------------------------------------------------------------- le parcours
const noter = (p, x) => P.noterSeance(p, {mode: "grade", operation: "fois", etape: 110, faits: 10, score: 8, ...x}, x.jour || "2026-12-26");

test("le parcours : une étape réussie ouvre la suivante, chaque opération a la sienne", () => {
  let p = P.creer();
  assert.equal(C.etat("fois", P.acquis(p, "fois"))[0].etapes.filter(e => e.ouverte).length, 1);
  p = noter(p, {id: 1});
  assert.equal(P.acquis(p, "fois"), 110);
  assert.equal(P.acquis(p, "divise"), 0);
  assert.equal(C.etat("fois", 110)[0].etapes.filter(e => e.ouverte).length, 2);
  p = noter(p, {id: 2, score: 3});
  assert.equal(P.acquis(p, "fois"), 110, "un échec n'enlève rien");
  p = noter(p, {id: 3, operation: "divise", etape: 2410});
  assert.equal(P.acquis(p, "divise"), 2410);
});

test("une étape ajoutée plus tard entre deux autres ne fait rien perdre", () => {
  const acquis = numero("fois", 5, 3);
  assert.ok(C.ETAPES.fois.filter(e => e.numero <= acquis).every(e => e.grade <= 5));
  assert.ok(515 < acquis, "un numéro glissé entre 510 et 520 compte comme réussi");
});

test("une séance avance sans se dédoubler, et garde son jour", () => {
  let p = P.creer();
  for (let i = 1; i <= 10; i += 1) p = noter(p, {id: 7, faits: i, score: i, jour: i < 5 ? "2026-12-26" : "2026-12-27"});
  const h = P.historique(p);
  assert.equal(h.length, 1);
  assert.deepEqual([h[0].jour, h[0].faits, h[0].score], ["2026-12-26", 10, 10]);
});

test("fusion de deux appareils : union, même résultat dans les deux sens, rien à renvoyer ensuite", () => {
  let base = noter(P.creer(), {id: 900});
  let x = noter(noter(base, {id: 40}), {id: 800, etape: 120});
  let y = P.sauverReglages(noter(base, {id: 500, operation: "divise", etape: 2410}), {operation: "divise", divise: {a: 3, b: 2, calculs: 20, limite: 30}});
  const f = P.fusionner(x, y);
  assert.deepEqual(P.fusionner(y, x), f);
  assert.deepEqual(P.fusionner(f, x), f);
  assert.equal(P.historique(f).length, 4);
  assert.deepEqual([P.acquis(f, "fois"), P.acquis(f, "divise")], [120, 2410]);
  assert.equal(f.reglages.operation, "divise");
  assert.equal(JSON.stringify(P.normaliser(f)), JSON.stringify(f));
  const zero = {...P.creer(), epoque: 1};
  assert.deepEqual(P.fusionner(f, zero), zero, "une remise à zéro l'emporte");
});

test("500 séances au plus, et l'étape gagnée reste quand sa séance sort", () => {
  let brut = P.creer();
  for (let i = 1; i <= 620; i += 1) brut.seances[i] = ["2026-12-26", "libre", "fois", 2, 1, 0, 5, 5, 5, i + 10, i];
  brut.seances[621] = ["2026-01-01", "grade", "fois", 0, 0, 110, 10, 10, 9, 1, 1];
  const p = P.normaliser(brut);
  assert.equal(P.historique(p).length, 500);
  assert.equal(P.acquis(p, "fois"), 110);
  brut = P.creer();
  brut.seances[1] = ["2026-12-26", "libre", "fois", 2, 1, 0, 5, 5, 5, 3, P.ORDRE_MAX];
  assert.equal(P.historique(noter(brut, {id: 4}))[0].etape, 110, "à la borne, la nouvelle reste la dernière");
});

test("une case abîmée ou trafiquée ne casse rien et ne donne rien", () => {
  for (const brut of [null, 3, "x", [], {seances: []}, {seances: {a: 1}}, {fois: 2410, divise: 110, epoque: -1}, {fois: 115},
    {seances: {1: ["0000-01-01", "grade", "fois", 0, 0, 110, 10, 10, 10, 1, 1], 2: ["2026-02-30", "grade", "fois", 0, 0, 110, 10, 10, 10, 1, 1],
      3: ["2026-12-26", "grade", "divise", 0, 0, 110, 10, 10, 10, 1, 1], 4: ["2026-12-26", "grade", "fois", 0, 0, 110, 10, 11, 10, 1, 1], 5: ["2026-12-26", "grade", "fois", 0, 0, 110, 10, 5, 6, 1, 1]}}]) {
    assert.deepEqual(P.normaliser(brut), P.creer(), JSON.stringify(brut));
  }
  assert.deepEqual(P.charger({getItem: () => "{pas du json"}, ""), P.creer());
  const p = P.effacer(noter(P.sauverReglages(P.creer(), {operation: "divise", fois: {a: 3}}), {id: 1}));
  assert.deepEqual([P.historique(p).length, P.acquis(p, "fois"), p.reglages.operation], [0, 0, "divise"]);
});

// ------------------------------------------------------------------ la page
test("la page : ses scripts, chaque élément cherché existe, aucun texte ne passe par innerHTML", () => {
  const page = lire("anzan_fois.html");
  const js = lire("anzan_fois.js");
  for (const f of ["anzan_fois_core.js", "anzan_fois_parcours.js", "anzan_fois.js", "anzan_fois.css"]) assert.match(page, new RegExp(`\\./${f.replace(".", "\\.")}\\?v=20261226-2`));
  for (const [, id] of js.matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(page.includes(`id="${id}"`), id);
  const ids = [...page.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, "pas d'identifiant en double");
  // Une seule exception : la pastille du suivi, déjà échappée par flash_anzan_suivi.js.
  assert.deepEqual(js.match(/innerHTML[^;]*/g), ["innerHTML = pastille"]);
  assert.ok(!/insertAdjacentHTML|document\.write/.test(js));
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(js), "la page n'appelle personne : seul le client du parcours parle au serveur, et sous un code");
});
