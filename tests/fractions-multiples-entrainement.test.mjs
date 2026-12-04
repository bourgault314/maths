// Exerciseur « fractions et multiples d'une quantité » (outils/fractions_multiples_exerciseur.html),
// lot 2 « Je m'entraîne » (03/12/2026) : l'élève répond lui-même (pavé de chiffres ou boutons de mots), la page valide,
// 2e essai avec le schéma, bilan ; la page s'ouvre toujours sur « Je projette » et ne retient rien.
// Le script de la page est joué dans node:vm, sans navigateur.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const html = readFileSync(new URL("../outils/fractions_multiples_exerciseur.html", import.meta.url), "utf8");
const script = html.match(/<script>\n([\s\S]*?)<\/script>/)[1];

function page(format = "lettres") {
  const ctx = vm.createContext({
    document: { addEventListener() {}, getElementById(id) { return { value: id === "selFormat" ? format : "" }; } },
    console,
  });
  vm.runInContext(`${script}\n;globalThis.__x = { setSeed, buildQuestionLogic, genreDe, bonneReponse, lireSaisie, estJusteNombre, motsFraction, motsMultiple, estJusteFraction, estJusteMultiple, etatFinal, resumeDe, nouvelEtat, insecables, MAX_SAISIE, MODES, AIDES, SORTES, MULTIPLES, NUMS_MOTS };`, ctx);
  return ctx.__x;
}
const P = page();
const TYPES = ["unit_2", "unit_3", "unit_4", "unit_5", "unit_10", "mult_2", "mult_3", "mult_4", "mult_5", "mult_10", "comp_less_1", "comp_greater_1",
  "find_frac_unit", "find_frac_comp", "find_mult", "var_reste", "var_dim", "var_aug", "find_tot_unit", "find_tot_comp", "find_tot_great"];

function tirages(f) {
  for (const niveau of [0, 1, 2, 3]) for (const t of TYPES) for (let s = 1; s <= 120; s++) for (let k = 0; k < 4; k++) {
    P.setSeed(s * 7 + k);
    f(P.buildQuestionLogic(t, niveau, k), t, niveau);
  }
}

test("toutes les réponses à taper sont des entiers d'au plus 4 chiffres : pas de virgule sur le pavé", () => {
  let vus = 0;
  tirages((q) => {
    if (P.genreDe(q) !== "nombre") return;
    const r = P.bonneReponse(q);
    assert.ok(Number.isInteger(r) && r >= 0, `${q.mode} ${q.num}/${q.den} : ${r}`);
    assert.ok(String(r).length <= 4 && String(r).length <= P.MAX_SAISIE);
    assert.equal(P.estJusteNombre(q, String(r)), true);
    vus++;
  });
  assert.ok(vus > 30000);
  assert.ok(!/taper\(','\)/.test(html), "le pavé n'a pas de virgule");
});

test("correctif (audit Codex) : la phrase de correction donne toujours la réponse que la page attend", () => {
  let vus = 0;
  tirages((q, t, niveau) => {
    if (P.genreDe(q) !== "nombre") return;
    const nombres = (q.sentenceLine.replace(/<[^>]+>/g, " ").match(/\d+/g) || []);
    assert.ok(nombres.includes(String(P.bonneReponse(q))), `${t} niveau ${niveau} : « ${q.sentenceLine} » ne dit pas ${P.bonneReponse(q)}`);
    vus++;
  });
  assert.ok(vus > 30000);
  P.setSeed(5);
  const q = P.buildQuestionLogic("find_tot_great", 0, 0);
  // lot 3 : la recette pour ce qui se mange, la boîte pour les billes, ballons, étoiles
  assert.match(q.qHtml, /^(Pour préparer <strong>[^<]+<\/strong> d'une recette, il faut|<strong>[^<]+<\/strong> d'une boîte font) <strong>\d+\u00a0/);
  assert.match(q.qHtml, /(faut-il pour la recette entière|y a-t-il (de |d')[^ ]+ dans une boîte) \?$/);
  assert.ok(!/ de [aeiouéè]/.test(q.qHtml), q.qHtml);
  assert.ok(!/J'ai allégé mon sac/.test(html), "le sac : « Mon sac pesait … »");
});

test("la bonne réponse : le tout pour « Trouver le tout », le résultat sinon", () => {
  tirages((q) => {
    if (q.mode === "find_total") assert.equal(P.bonneReponse(q), q.totalVal);
    else if (q.mode !== "find_frac") assert.equal(P.bonneReponse(q), q.calcVal);
  });
});

test("le genre : « Trouver un multiple » → mots de multiples, « Trouver la fraction » → mots de fraction, le reste → un nombre", () => {
  tirages((q, t) => {
    const g = P.genreDe(q);
    if (t === "find_mult") assert.equal(g, "multiple");
    else if (t === "find_frac_unit" || t === "find_frac_comp") assert.equal(g, "fraction");
    else assert.equal(g, "nombre");
  });
});

test("chaque fraction et chaque multiple à trouver a ses boutons", () => {
  const dens = P.SORTES.map((s) => s.d), mults = P.MULTIPLES.map((m) => m.k);
  tirages((q) => {
    const g = P.genreDe(q);
    if (g === "multiple") { assert.ok(mults.includes(q.num)); assert.equal(P.estJusteMultiple(q, q.num), true); }
    if (g === "fraction") {
      assert.ok(dens.includes(q.den) && q.num >= 1 && q.num <= 9);
      assert.equal(P.estJusteFraction(q, q.num, q.den), true);
    }
  });
});

test("la saisie : entiers seulement, zéros inutiles, espaces, longueur bornée", () => {
  assert.equal(P.lireSaisie("20"), 20);
  assert.equal(P.lireSaisie("020"), 20);
  assert.equal(P.lireSaisie(" 1 200 "), 1200);
  assert.equal(P.lireSaisie("1 200"), 1200);
  assert.equal(P.lireSaisie(""), null);
  assert.equal(P.lireSaisie("12,5"), null);
  assert.equal(P.lireSaisie("-3"), null);
  assert.equal(P.lireSaisie("1234567"), null);
  assert.equal(P.lireSaisie("<b>1</b>"), null);
});

test("les mots des fractions s'accordent (choix du 03/12) : « la moitié », « un quart », « trois quarts », « deux tiers »", () => {
  assert.equal(P.motsFraction(1, 2), "la moitié");
  assert.equal(P.motsFraction(1, 4), "un quart");
  assert.equal(P.motsFraction(1, 3), "un tiers");
  assert.equal(P.motsFraction(1, 10), "un dixième");
  assert.equal(P.motsFraction(3, 4), "trois quarts");
  assert.equal(P.motsFraction(2, 3), "deux tiers");
  assert.equal(P.motsFraction(7, 10), "sept dixièmes");
  assert.equal(P.motsFraction(2, 2), "deux demis");
  assert.equal(P.motsFraction(3, 0), "trois …");
  assert.equal(P.motsFraction(0, 5), "… cinquièmes");
  assert.deepEqual(Array.from(P.SORTES, (s) => s.s), ["demi", "tiers", "quart", "cinquième", "dixième"]);
  assert.deepEqual(Array.from(P.SORTES, (s) => s.p), ["demis", "tiers", "quarts", "cinquièmes", "dixièmes"]);
  assert.deepEqual(Array.from(P.MULTIPLES, (m) => m.t), ["le double", "le triple", "le quadruple", "le quintuple", "le décuple"]);
  // l'écran : après « un », la 2e rangée de boutons passe au singulier
  assert.match(script, /creer\('button', st\.d === x\.d \? 'sel' : '', st\.n === 1 \? x\.s : x\.p\)/);
  assert.deepEqual(Object.values(P.NUMS_MOTS), ["un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf"]);
});

test("une fraction égale est juste (choix du 03/12) : « deux quarts » pour la moitié ; une autre fraction ne l'est pas", () => {
  const moitie = { mode: "find_frac", num: 1, den: 2 }, troisQuarts = { mode: "find_frac", num: 3, den: 4 }, unCinquieme = { mode: "find_frac", num: 1, den: 5 };
  assert.equal(P.estJusteFraction(moitie, 2, 4), true);
  assert.equal(P.estJusteFraction(moitie, 5, 10), true);
  assert.equal(P.estJusteFraction(moitie, 1, 3), false);
  assert.equal(P.estJusteFraction(troisQuarts, 3, 4), true);
  assert.equal(P.estJusteFraction(troisQuarts, 4, 3), false);
  assert.equal(P.estJusteFraction(unCinquieme, 2, 10), true);
  assert.equal(P.estJusteFraction(unCinquieme, 2, 0), false);
  assert.equal(P.estJusteMultiple({ num: 3 }, 3), true);
  assert.equal(P.estJusteMultiple({ num: 3 }, 2), false);
});

test("« Je m'entraîne » : un nombre reste avec son unité (« 30 min », « 12 € »), sans toucher au style des fractions en chiffres", () => {
  assert.equal(P.insecables("On a mis <strong>30 min</strong>."), "On a mis <strong>30\u00a0min</strong>.");
  assert.equal(P.insecables("coûte <strong>12 €</strong> et 3 élèves"), "coûte <strong>12\u00a0€</strong> et 3\u00a0élèves");
  assert.equal(P.insecables('<span style="margin:0 4px;">'), '<span style="margin:0 4px;">');
  assert.match(script, /getElementById\('qText'\)\.innerHTML = insecables\(q\.qHtml\)/);
  assert.match(script, /document\.getElementById\('qText'\)\.innerHTML = q\.qHtml;/, "« Je projette » garde l'énoncé tel quel");
});

test("les trois états : juste du premier coup, avec l'aide (aide ouverte ou 2e essai), à revoir", () => {
  const st = P.nouvelEtat();
  assert.equal(P.etatFinal(st, true), "juste");
  assert.equal(P.etatFinal({ ...st, aideVue: true }, true), "aide");
  assert.equal(P.etatFinal({ ...st, essai: 2 }, true), "aide");
  assert.equal(P.etatFinal({ ...st, essai: 2 }, false), "revoir");
});

test("le bilan dit chaque question en mots, sans balise, avec des espaces insécables", () => {
  for (const format of ["lettres", "chiffres"]) {
    const X = page(format);
    for (const t of TYPES) {
      X.setSeed(42);
      const r = X.resumeDe(X.buildQuestionLogic(t, 1, 0));
      assert.ok(r.length > 5 && !/[<>&]/.test(r), r);
      assert.ok(!/\d \S/.test(r) && !/ :/.test(r), r);
    }
  }
  const q = { mode: "var_aug", num: 1, den: 2, totalVal: 6, calcVal: 9 };
  assert.equal(P.resumeDe(q).replace(/\u00a0/g, " "), "6 plus la moitié de 6 = 9");
  assert.equal(P.resumeDe({ ...q, mode: "var_reste", num: 1, den: 3, totalVal: 60, calcVal: 40 }).replace(/\u00a0/g, " "), "60 moins un tiers de 60 = 40");
});

test("« Je m'entraîne » ne tire aucun nombre en plus : les séries de « Je projette » ne bougent pas", () => {
  // la question porte ses textes pour le mode élève, calculés sans appeler le hasard
  P.setSeed(7);
  const q = P.buildQuestionLogic("var_reste", 2, 1);
  assert.ok(typeof q.mathLine === "string" && q.mathLine.length > 0);
  assert.ok(typeof q.sentenceLine === "string" && q.sentenceLine.length > 0);
  assert.ok(typeof q.uniteRep === "string");
  assert.ok(!/seededRandom|rand\(|pick\(/.test(script.slice(script.indexOf("« JE M'ENTRAÎNE » (lot 2"), script.indexOf("function generatePrint"))),
    "le mode élève n'appelle pas le hasard du générateur");
});

test("la page s'ouvre toujours sur « Je projette » et ne retient rien (choix du 03/12)", () => {
  assert.deepEqual([...P.MODES], ["diapo", "entrainement"]);
  assert.deepEqual([...P.AIDES], ["demande", "debut", "sans"]);
  assert.ok(!/localStorage|sessionStorage|document\.cookie/.test(script), "rien n'est enregistré sur l'appareil");
  assert.match(script, /choisirMode\('diapo'\);/);
  assert.match(html, /data-mode="diapo" aria-pressed="true"/);
  assert.match(html, /data-mode="entrainement" aria-pressed="false"/);
});

test("la saisie de l'élève n'entre jamais dans le HTML : elle passe par textContent", () => {
  const bloc = script.slice(script.indexOf("« JE M'ENTRAÎNE » (lot 2"), script.indexOf("function generatePrint"));
  for (const m of bloc.matchAll(/innerHTML\s*=\s*([^;]+);/g)) assert.ok(!/saisie|fauxTexte|texteReponse/.test(m[1]), m[0]);
});

test("les boutons de mots sont sous la case de réponse (choix du 03/12), le pavé en bas", () => {
  assert.match(html, /<div class="ligne-rep" id="ligneRep"><\/div><div class="mots" id="mots" hidden><\/div>/);
  assert.match(html, /<div class="entr-pied" id="entrPied">\s*<div class="pave" id="pave">/);
});

test("téléphone : l'en-tête du diaporama passe sur deux lignes, le menu tient dans la largeur", () => {
  const tel = html.slice(html.indexOf("TÉLÉPHONE (lot 2)"));
  assert.match(tel, /\.diapo-header \{ flex-wrap: wrap;/);
  assert.match(tel, /#btnNext \{ min-width: 0; flex: 1; \}/);
  assert.match(tel, /\.theme-grid \{ grid-template-columns: 1fr 1fr;/);
});
