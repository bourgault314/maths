// Lot « aides de la recherche » (18/12/2026, planches V1 à V8 validées par
// Gwenaël, /mnt/project-files/verifier-aides-recherche/planches/) :
//  - V1 (A1-3) : 13 − 9, quand l'écart est petit, on avance de 9 à 13 ;
//  - V2 (A1-1, A1-4, A1-5, A1-6) : les sommes jusqu'à 10 en perles dans la barre ;
//  - V3 (A7-2) : 93 − 79, on avance de 79 à 93 ;
//  - V4 (M6) : × 4, × 8 en doublant pas à pas ;
//  - V5 (M1) : doubles et moitiés en découpant, une question à la fois ;
//  - V6 (C3-2) : « 179 − 47 = □ − 44 » sur la droite « même écart » ;
//  - V7 (M9, M12, M13, F4, F11-3, X1-2) : une question à la fois, en bas ;
//  - V8 (A3-2, A3-3) : tout en dizaines, sans « casser une centaine ».
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const tirage = (cle, graines = 30) => {
  const vus = new Map();
  for (let g = 1; g <= graines; g += 1) {
    const s = CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25});
    [...s, ...(s.reserve || [])].forEach(c => vus.set(c.cle, c));
  }
  return [...vus.values()];
};
const calculDe = (cle, texte, graines = 200) => {
  const c = tirage(cle, graines).find(x => espaces(x.texte) === texte);
  assert.ok(c, `${cle} : ${texte} introuvable`);
  return c;
};
const lignes = etapes => etapes.etapes.map(e => [espaces(e.texte), e.reponse]);
const svg = image => espaces(AIDES.dessinerImage(image));
const points = s => [...s.matchAll(/>([^<]*)</g)].map(m => m[1]).join(" ").split("?").length - 1;

test("V1 : 13 − 9, on avance de 9 à 13 ; 13 − 4 recule toujours", () => {
  const c = calculDe("A1-3", "13 − 9 = □");
  const aide = CORE.aideDe(c);
  assert.equal(aide.outil, "droite-sauts");
  assert.equal(aide.depart, 9);
  assert.deepEqual(aide.sauts.map(s => s.val), [1, 3]);
  const e = CORE.dessinAEtapesDe(c);
  assert.deepEqual(lignes(e), [["9 + □ = 10", 1], ["13 − 9 = □", 4]]);
  e.etapes.forEach(etape => assert.equal(espaces(etape.question), "De 9, j’avance jusqu’à 13."));
  assert.ok(e.corrige, "la correction garde la droite");
  // Quand l'écart est grand, on recule (inchangé).
  const recul = CORE.aideDe(calculDe("A1-3", "13 − 4 = □"));
  assert.equal(recul.depart, 13);
  assert.ok(recul.sauts.every(s => s.val < 0));
});

test("V2 : les sommes jusqu'à 10, des perles dans la barre ; au-delà, la barre de nombres", () => {
  ["A1-1", "A1-4", "A1-5", "A1-6"].forEach(cle => tirage(cle, 10).forEach(c => {
    const aide = CORE.aideDe(c);
    if (aide.outil !== "deux-barres" || aide.sorte !== "tout") return;
    assert.equal(aide.perles, aide.haut[0] <= 10, `${cle} : ${c.texte}`);
    if (aide.perles) assert.match(svg(aide), /<circle/, `${cle} : ${c.texte} — les perles`);
  }));
  const grand = tirage("A1-2", 5).map(c => CORE.aideDe(c)).filter(a => a.outil === "deux-barres");
  assert.ok(grand.every(a => !a.perles), "A1-2 (au-delà de 10) garde la barre");
});

test("V3 : 93 − 79, on avance de 79 à 93 (79 + □ = 80, puis 93 − 79)", () => {
  const c = tirage("A7-2", 200).find(x => x.forme === "difference" && x.donnees.n - -x.donnees.d < -x.donnees.d && -x.donnees.d % 10 !== 0);
  assert.ok(c);
  const e = CORE.dessinAEtapesDe(c);
  const petit = -c.donnees.d;
  assert.equal(espaces(e.etapes[0].texte), `${espaces(CORE.formaterNombre(petit))} + □ = ${espaces(CORE.formaterNombre(Math.ceil(petit / 10) * 10))}`);
  assert.equal(espaces(e.etapes[e.etapes.length - 1].texte), espaces(c.texte));
  assert.equal(CORE.aideDe(c).depart, petit);
});

test("V4 : × 4, × 8 en doublant pas à pas, la ligne du calcul se complète seule", () => {
  const e4 = CORE.dessinAEtapesDe(calculDe("M6-1", "32 × 4 = □"));
  assert.deepEqual(lignes(e4), [["32 + 32 = □", 64], ["64 + 64 = □", 128]]);
  assert.equal(e4.finSeule, true);
  assert.equal(e4.dessins.length, 3);
  assert.equal(e4.dessins[2].fini, true);
  const e8 = CORE.dessinAEtapesDe(calculDe("M6-2", "11 × 8 = □"));
  assert.deepEqual(lignes(e8), [["11 + 11 = □", 22], ["22 + 22 = □", 44], ["44 + 44 = □", 88]]);
});

test("V5 : doubles et moitiés en découpant — trois questions, puis la ligne du calcul", () => {
  const e = CORE.dessinAEtapesDe(calculDe("M1-3", "double de 33 = □"));
  assert.deepEqual(lignes(e), [["30 + 30 = □", 60], ["3 + 3 = □", 6], ["60 + 6 = □", 66]]);
  assert.equal(e.finSeule, true);
  assert.deepEqual(e.dessins.map(d => d.enCours), [0, 1, null, null]);
  // Un seul morceau : pas de découpe.
  assert.equal(CORE.dessinAEtapesDe(calculDe("M1-1", "double de 2 = □")), null);
});

test("V6 : 179 − 47 = □ − 44, la droite « même écart », deux questions", () => {
  const c = calculDe("C3-2", "179 − 47 = □ − 44");
  const e = CORE.dessinAEtapesDe(c);
  assert.deepEqual(lignes(e), [["47 − 44 = □", 3], ["179 − 3 = □", 176]]);
  assert.equal(espaces(e.etapes[0].question), "Les deux nombres reculent ensemble : l’écart ne change pas.");
  assert.equal(e.finSeule, true);
  assert.equal(e.dessins[0].outil, "meme-ecart");
  const debut = svg(e.dessins[0]);
  assert.match(debut, /écart 179 − 47/);
  assert.match(debut, /même écart/);
  assert.match(debut, /− \?/);
  assert.doesNotMatch(debut, />176</, "la réponse n'est pas dans le dessin");
  assert.match(svg(e.dessins[1]), /− 3/);
  assert.match(svg(e.dessins[2]), />176</);
  // Les nombres qui avancent : « + 2 ».
  const avance = CORE.dessinAEtapesDe(calculDe("C3-2", "498 − 45 = □ − 47"));
  assert.deepEqual(lignes(avance), [["47 − 45 = □", 2], ["498 + 2 = □", 500]]);
  assert.match(espaces(avance.etapes[0].question), /avancent ensemble/);
  // Les sommes gardent leurs deux barres.
  const somme = tirage("C3-2", 5).find(x => x.forme === "egalite-somme");
  assert.equal(CORE.aideDe(somme).outil, "deux-barres");
  assert.notEqual((CORE.dessinAEtapesDe(somme) || {dessins: [{}]}).dessins[0].outil, "meme-ecart");
});

test("V7 : une question à la fois — ÷ 4, ÷ 8 par moitiés, × 9, × 99, 3/4 de 8, 12²", () => {
  const m13 = CORE.dessinAEtapesDe(calculDe("M13-1", "64 ÷ 4 = □"));
  assert.deepEqual(lignes(m13), [["moitié de 64 = □", 32], ["moitié de 32 = □", 16]]);
  assert.equal(m13.finSeule, true);
  assert.deepEqual(lignes(CORE.dessinAEtapesDe(calculDe("M13-2", "128 ÷ 8 = □"))), [["moitié de 128 = □", 64], ["moitié de 64 = □", 32], ["moitié de 32 = □", 16]]);
  // M12 : la division découpée, en bas.
  const m12 = CORE.dessinAEtapesDe(calculDe("M12-2", "39 ÷ 3 = □"));
  assert.deepEqual(lignes(m12), [["30 ÷ 3 = □", 10], ["9 ÷ 3 = □", 3], ["39 ÷ 3 = □", 13]]);
  // M9 : × 100, puis on retire ; un seul « ? » dans le rectangle.
  const m9 = CORE.dessinAEtapesDe(calculDe("M9-2", "16 × 99 = □"));
  assert.deepEqual(lignes(m9), [["16 × 100 = □", 1600], ["1 600 − 16 = □", 1584]]);
  assert.equal(m9.finSeule, true);
  m9.dessins.slice(0, -1).forEach((d, k) => assert.equal(points(svg(d)), 1, `M9, étape ${k} : un seul « ? »`));
  assert.match(svg(m9.dessins[2]), /16 × 99 = 1 584/);
  const m98 = tirage("M9-2", 50).find(c => c.donnees.m === 98);
  const e98 = CORE.dessinAEtapesDe(m98);
  assert.equal(e98.etapes.length, 3);
  e98.dessins.slice(0, -1).forEach((d, k) => assert.equal(points(svg(d)), 1, `${m98.texte}, étape ${k} : un seul « ? »`));
  // F4, F11-3 : une part d'abord.
  const f4 = CORE.dessinAEtapesDe(calculDe("F4-1", "3/4 de 8 billes, c’est □ billes."));
  assert.deepEqual(lignes(f4), [["8 ÷ 4 = □", 2], ["3 × 2 = □", 6]]);
  assert.equal(points(svg(f4.dessins[0])), 3, "le « ? » dans chaque part prise, rien sous l'accolade");
  assert.equal(points(svg(f4.dessins[1])), 1, "puis l'accolade");
  assert.equal(points(svg(f4.dessins[2])), 0);
  const f11 = CORE.dessinAEtapesDe(calculDe("F11-3", "2/3 × 21 = □"));
  assert.deepEqual(lignes(f11), [["21 ÷ 3 = □", 7], ["2 × 7 = □", 14]]);
  // X1-2 : 12² = 12 × 10 + 12 × 2.
  const x1 = CORE.dessinAEtapesDe(calculDe("X1-2", "12² = □"));
  assert.deepEqual(lignes(x1), [["12 × 10 = □", 120], ["12 × 2 = □", 24], ["120 + 24 = □", 144]]);
  x1.dessins.slice(0, -1).forEach((d, k) => assert.equal(points(svg(d)), 1, `12², étape ${k} : un seul « ? »`));
  assert.equal(CORE.dessinAEtapesDe(calculDe("X1-2", "7² = □")), null, "7² : le carré entier, sans découpe");
});

test("V8 : A3-2, A3-3 tout en dizaines, la consigne dite à chaque calcul", () => {
  const a32 = tirage("A3-2");
  const c = a32.find(x => espaces(x.texte) === "607 − 40 = □") || calculDe("A3-2", "607 − 40 = □");
  assert.deepEqual(lignes(CORE.dessinAEtapesDe(c)), [["60 dizaines − 4 dizaines = □ dizaines", 56], ["607 − 40 = □", 567]]);
  assert.equal(espaces(CORE.nouveauteDe(c, "A3-2").texte), "607, c’est 60 dizaines et 7 unités. J’enlève 4 dizaines.");
  assert.deepEqual(lignes(CORE.dessinAEtapesDe(calculDe("A3-2", "400 − 90 = □"))), [["40 dizaines − 9 dizaines = □ dizaines", 31], ["400 − 90 = □", 310]]);
  // Plus aucune centaine cassée : aucune ligne « 10 » dans le tableau.
  a32.filter(x => x.forme === "difference").forEach(x => {
    const aide = CORE.aideDe(x);
    assert.equal(aide.lignes.length, 2, `${x.texte} : pas de ligne du nombre cassé`);
    assert.equal(CORE.sorteDe(x), 1, x.texte);
  });
  // Deux calculs, deux consignes : chacune se dit.
  const deux = a32.filter(x => x.forme === "difference").slice(0, 2).map(x => CORE.nouveauteDe(x, "A3-2").cle);
  assert.notEqual(deux[0], deux[1]);
  // A3-3 : 4 100 − 900, c'est 41 − 9 en centaines.
  const a33 = tirage("A3-3", 120).find(x => x.forme === "difference" && x.donnees.n % 100 === 0 && Math.floor(x.donnees.n / 1000) !== Math.floor(x.donnees.m / 1000) && Math.abs(x.donnees.d) >= 100);
  assert.ok(a33);
  const e = CORE.dessinAEtapesDe(a33);
  assert.equal(e.etapes[0].reponse, a33.donnees.n / 100 + a33.donnees.d / 100);
  assert.match(espaces(CORE.nouveauteDe(a33, "A3-3").texte), /c’est \d+ centaines/);
});

test("la page : la ligne du calcul qui se complète seule, la case « encours », la copie prof", () => {
  const page = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.match(page, /function remplirFinSeule\(question\)/);
  assert.match(page, /finSeule: question\.dessinEtapes\.finSeule \? question\.calcul : null/);
  assert.equal(readFileSync(new URL("../_serveur/public/prof/defi_calcul_core.js", import.meta.url), "utf8"),
    readFileSync(new URL("../outils/calcul_mental/defi_calcul_core.js", import.meta.url), "utf8"));
});
