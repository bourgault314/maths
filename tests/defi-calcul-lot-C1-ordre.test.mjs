// Défi calcul, lot C1 « l'ordre des calculs » (21/11/2026, choix de
// Gwenaël du 20/11 après l'audit de cohérence) : une seule règle pour
// l'ordre des calculs dans toute l'appli.
//  - les 9 premiers calculs vont du plus facile au plus dur, écriture par
//    écriture (gardé par defi-calcul-core.test.mjs, « la règle unique ») ;
//  - ensuite, le plus dur de chaque sorte, mélangé ;
//  - après une erreur, un calcul un cran plus facile, de la même écriture ;
//  - le test « Tu connais déjà ? » du plus simple au plus dur ;
//  - J'écris jamais plus facile que l'exemple de « On te montre » ;
//  - deux classements faux corrigés (« + 10 », « 5 − 4,7 »).
// Ce qui se voit au navigateur : tests/defi-calcul-lot-C1-ecrans.cjs.

import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[  ]/g, " ");
const vivier = (cle, n = 40) => {
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) {
    const s = CORE.genererSerie(cle, {graine: g * 53 + 7, total: 25});
    [...s, ...s.reserve].forEach(c => vus.set(c.cle, c));
  }
  return [...vus.values()];
};
const mediane = l => { const s = [...l].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]; };

// (Lot V2 « les étoiles coupées » : « Sommes jusqu'à 20 » devient « 10 + un
// chiffre » — tous ses calculs ont leur 10 ; les autres sont dans « Doubles et
// presque-doubles » et « Passer 10 avec 9 et 8 ». La règle du lot C1 tient
// toujours : « + 10 » est le plus facile d'une somme jusqu'à 20.)
test("« Sommes jusqu'à 20 » : « + 10 » est le plus facile (avant : classé le plus dur)", () => {
  const l = vivier("A1-2");
  assert.ok(l.length >= 15 && l.every(c => c.donnees.n === 10 || c.donnees.d === 10 || c.donnees.m === 10 + c.donnees.d || c.donnees.n === 10), "10 + un chiffre : un 10 partout");
  const dix = l.filter(c => c.forme === "somme");
  const autres = [...vivier("A1-7"), ...vivier("A1-8")].filter(c => c.forme === "somme");
  assert.ok(dix.length >= 5 && autres.length >= 20);
  assert.ok(Math.max(...dix.map(CORE.difficulte)) < Math.min(...autres.map(CORE.difficulte)), "tout « + 10 » avant tout autre calcul");
  // La série commence par « + 10 ».
  for (let g = 1; g <= 20; g += 1) {
    const s = CORE.genererSerie("A1-2", {graine: g});
    assert.ok(s[0].donnees.n === 10 || s[0].donnees.d === 10, `graine ${g} : ${espaces(s[0].texte)}`);
  }
});

test("soustraire des décimaux : « 5 − 4,7 » (d'un entier) n'est plus parmi les plus faciles", () => {
  [["D7-2", "unités et dixièmes"], ["D7-3", "unités et centièmes"]].forEach(([cle, voisine]) => {
    const sortes = CORE.sortesDe(cle);
    const n = nom => sortes.find(s => s.nom === nom).n;
    const l = vivier(cle);
    const d = nom => mediane(l.filter(c => CORE.sorteDe(c) === n(nom)).map(CORE.difficulte));
    assert.ok(d("d’un entier") > d(voisine), `${cle} : « d’un entier » après « ${voisine} »`);
    // Et dans l'écriture : jamais dans le premier quart.
    l.filter(c => CORE.sorteDe(c) === n("d’un entier")).forEach(c => assert.ok(CORE.rangDansEcriture(c) >= .25, `${cle} : ${espaces(c.texte)} (${CORE.rangDansEcriture(c).toFixed(2)})`));
  });
});

test("« ajouter 9 », « Soustraire 9 » : les sortes dans l'ordre de leur difficulté, chaque calcul dans la même sorte qu'avant", () => {
  // Lot K1b : « Ajouter 9 » est en deux — A5-1 au CP (à 2 chiffres, sans passer 100), A5-5 au
  // CE1 (à 3 chiffres). Dans les deux, un nombre qui finit par 0 ou par 1 a sa sorte, la plus
  // simple (le tableau : 60 + 9, 61 + 9), sauf pile sur une centaine (191 + 9 : + 10 puis − 1).
  // « Retirer 9 » (A6-1) n'a pas changé.
  [["A6-1", (n, a) => n - a]].forEach(([cle, op]) => {
    assert.deepEqual(CORE.sortesDe(cle).map(s => s.nom), ["à 2 chiffres", "à 3 chiffres", "en passant la centaine"]);
    vivier(cle).forEach(c => {
      const {n, a} = c.donnees;
      const passe = Math.floor(n / 100) !== Math.floor(op(n, a) / 100);
      const attendue = passe ? "en passant la centaine" : n < 100 ? "à 2 chiffres" : "à 3 chiffres";
      assert.equal(CORE.sortesDe(cle)[CORE.sorteDe(c)].nom, attendue, espaces(c.texte));
    });
  });
  const simple = (n, a) => a === 9 && n % 10 <= 1 && !(n % 10 === 1 && Math.floor(n / 10) % 10 === 9);
  assert.deepEqual(CORE.sortesDe("A5-1").map(s => s.nom), ["finit par 0 ou 1", "+ 10 puis − 1"]);
  assert.deepEqual(CORE.sortesDe("A5-5").map(s => s.nom), ["finit par 0 ou 1", "à 3 chiffres", "en passant la centaine"]);
  vivier("A5-1").forEach(c => {
    const {n, a} = c.donnees;
    assert.ok(n >= 11 && n + a < 100, `${espaces(c.texte)} : à 2 chiffres, sans passer 100`);
    assert.equal(CORE.sortesDe("A5-1")[CORE.sorteDe(c)].nom, simple(n, a) ? "finit par 0 ou 1" : "+ 10 puis − 1", espaces(c.texte));
  });
  vivier("A5-5").forEach(c => {
    const {n, a} = c.donnees;
    assert.ok(n >= 100 && n <= 999, `${espaces(c.texte)} : à 3 chiffres`);
    const passe = Math.floor(n / 100) !== Math.floor((n + a) / 100);
    assert.equal(CORE.sortesDe("A5-5")[CORE.sorteDe(c)].nom, simple(n, a) ? "finit par 0 ou 1" : passe ? "en passant la centaine" : "à 3 chiffres", espaces(c.texte));
  });
  ["A5-1", "A5-5"].forEach(cle => assert.deepEqual([...new Set(vivier(cle).map(c => CORE.sorteDe(c)))].sort(), CORE.sortesDe(cle).map((_, i) => i), `${cle} : toutes ses sortes sortent`));
});

test("le test « Tu connais déjà ? » va du plus simple au plus dur (« ajouter 9 » ne commence plus par 199 + 9)", () => {
  // Toutes les marches de tous les modules : la difficulté ne redescend
  // jamais (avant : rangées par sorte, 15 compétences redescendaient).
  CORE.MODULES.filter(fiche => fiche.construit).forEach(fiche => {
    for (let g = 1; g <= 6; g += 1) CORE.genererTest(fiche.id, {graine: g * 17}).forEach(marche => {
      const ds = marche.calculs.map(CORE.difficulte);
      assert.deepEqual(ds, [...ds].sort((a, b) => a - b), `${fiche.id}-${marche.niveau} : ${marche.calculs.map(c => espaces(c.texte)).join(" → ")}`);
    });
  });
  for (let g = 1; g <= 20; g += 1) {
    // (Lot K1b : le passage de la centaine est dans la moitié du CE1, A5-5.)
    const marche = CORE.genererTest("A5", {graine: g}).find(m => m.niveau === 5);
    const ds = marche.calculs.map(CORE.difficulte);
    assert.deepEqual(ds, [...ds].sort((a, b) => a - b), marche.calculs.map(c => espaces(c.texte)).join(" → "));
    assert.equal(CORE.sortesDe("A5-5")[marche.calculs[marche.calculs.length - 1].sorte].nom, "en passant la centaine");
    const cp = CORE.genererTest("A5", {graine: g}).find(m => m.niveau === 1);
    assert.ok(cp.calculs.every(c => c.donnees.n + c.donnees.a < 100), cp.calculs.map(c => espaces(c.texte)).join(" → "));
  }
});

test("après une erreur : un cran plus facile, de la même écriture (et de la même sorte quand il y en a)", () => {
  let essais = 0;
  let memeSorte = 0;
  CORE.ORDRE.forEach(cle => {
    for (let g = 1; g <= 4; g += 1) {
      const s = CORE.genererSerie(cle, {graine: g * 11, total: 25});
      s.slice(0, 12).forEach(c => {
        const f = CORE.unCranPlusFacile(c, s.reserve);
        if (!f) {
          // Rien de plus facile dans la réserve, de la même écriture.
          assert.ok(!s.reserve.some(x => x.forme === c.forme && CORE.difficulte(x) < CORE.difficulte(c)), `${cle} : ${espaces(c.texte)}`);
          return;
        }
        essais += 1;
        assert.equal(f.forme, c.forme, `${cle} : ${espaces(c.texte)} → ${espaces(f.texte)}`);
        assert.ok(CORE.difficulte(f) < CORE.difficulte(c), `${cle} : ${espaces(c.texte)} → ${espaces(f.texte)} plus facile`);
        assert.ok(s.reserve.includes(f), "pris dans la réserve");
        if (CORE.sorteDe(f) === CORE.sorteDe(c)) memeSorte += 1;
      });
    }
  });
  assert.ok(essais > 3000 && memeSorte / essais > .85, `${essais} essais, ${memeSorte} de la même sorte`);
  // « double de 417 » raté : pas « double de 4 », un double un peu plus petit.
  const s = CORE.genererSerie("M1-3", {graine: 5, total: 25});
  const dur = s.filter(c => c.forme === "double").sort((a, b) => CORE.difficulte(b) - CORE.difficulte(a))[0];
  const f = CORE.unCranPlusFacile(dur, s.reserve);
  // (Lot « parcours d'une étoile » : l'ordre par paquets prend plus de
  // doubles à 3 chiffres dans la série ; la réserve garde des doubles à 2
  // chiffres, à un demi de rang au plus — jamais « double de 4 ».)
  assert.ok(f && CORE.rangDansEcriture(dur) - CORE.rangDansEcriture(f) <= .55, `${espaces(dur.texte)} → ${f && espaces(f.texte)}`);
  assert.equal(CORE.unCranPlusFacile(null, s.reserve), null);
  assert.equal(CORE.unCranPlusFacile(dur, []), null);
});

test("J'écris n'est jamais plus facile que l'exemple de « On te montre » (sauf 5 leçons dont l'exemple est le plus dur : lot C3)", () => {
  // L'exemple est le plus dur de son écriture (C4-2), ou J'écris ne sait pas
  // l'écrire (M1-3 : pas de J'écris des doubles à 3 chiffres) : le plus dur
  // qui reste. Le lot C3 prend un exemple moyen.
  const REPLI = new Set(["F6-1", "M1-3", "M8-2", "C4-2", "D1-3",
    // (Lot 3e-B : J'écris d'une autre sorte que l'exemple, choisie par la conception — notée dans AUTRE_SORTE du lot 3a ; son rang ne se compare pas.)
    "F15-3", "E1-4", "E1-5", "L2-9", "C5-2", "P4-4",
    // (Lot « ajouts de la 3e » : de même, notées dans AUTRE_SORTE.)
    "L4-1", "P8-1", "R8-1",
    // (Lot « la seconde » : de même, notées dans AUTRE_SORTE.)
    "X8-2", "X9-2", "R7-1", "E2-1", "E2-2", "E2-3", "E2-4", "L3-2", "P6-1", "P6-2", "P6-3", "P6-4",
    // (Lot « la seconde » : L3-1 montre un carré, J'écris un produit — deux modèles d'une même écriture.)
    "L3-1",
    // (Lot « les manques du collège » : comparer — la leçon montre le piège, J'écris une autre sorte ; notées dans AUTRE_SORTE.)
    "N1-1", "N1-2", "N1-4",
    // (Lot « la seconde complète » : dans un repère, la leçon montre une sorte, J'écris une autre — le milieu puis le vecteur, la somme puis le déterminant, la pente puis p.)
    "G1-1", "G1-2", "G1-4",
    // (Lot « la première », C : de même, notées dans AUTRE_SORTE — un cosinus puis un sinus, l'angle puis ‖u⃗ + v⃗‖², une hausse puis deux évolutions.)
    "T1-2", "W1-2", "P9-1",
    // (Lots « mots et opérations » et « les étoiles qui manquent » : de même, notées dans AUTRE_SORTE.)
    "O1-4", "O2-1", "O2-3", "N2-3", "E4-3",
    // (Lot « petits problèmes » : un problème montré, un autre à résoudre ; l’ordre des nombres ne se compare pas.)
    ...CORE.NEUVES_PB]);
  // (Lot V2 : les bases des tables n'ont pas de leçon ici — Défi tables.)
  CORE.ORDRE.filter(cle => CORE.niveauDe(cle).niveau.apprends).forEach(cle => {
    const montre = CORE.niveauDe(cle).niveau.apprends.calculs.montre;
    for (let g = 1; g <= 12; g += 1) {
      const e = CORE.ecrisTire(cle, {graine: g * 977});
      if (!e) continue;
      const ok = e.calcul.forme === montre.forme ? CORE.difficulte(e.calcul) >= CORE.difficulte(montre)
        : CORE.rangDansEcriture(e.calcul, cle) >= CORE.rangDansEcriture(montre, cle) - 1e-9;
      assert.ok(ok || REPLI.has(cle), `${cle} : exemple ${espaces(montre.texte)}, J'écris ${espaces(e.calcul.texte)}`);
    }
  });
  // « Doubles et moitiés en découpant » : « double de 470 », puis J'écris
  // jamais sur « double de 24 » (avant le lot C1, 24 à 49 : il prend les
  // plus grands qu'il sait écrire, à un cran près).
  const tires = Array.from({length: 20}, (_, g) => CORE.ecrisTire("M1-3", {graine: g + 1}).calcul);
  // (Lot C2 : M1-3 n'a plus que des doubles, avec 24 nombres à 3 chiffres ;
  // le cran d'un huitième descend jusqu'à 27.)
  assert.ok(tires.every(c => c.donnees.n >= 27), tires.map(c => espaces(c.texte)).join(", "));
});

test("« ajouter 8, 18… » : le geste ne passe jamais 100 (82 + 18 = 82 + 8 + 10)", () => {
  const l = vivier("A5-3", 120);
  const c = l.find(x => espaces(x.texte) === "82 + 18 = □");
  assert.ok(c, "82 + 18 est dans le vivier");
  // (Lot « aides du programme », 23/12/2026 : 2 et 18 font 20, plus de détour
  // par 102 — 8 perles finissent la rangée, puis une rangée de 10.)
  assert.deepEqual([...CORE.manipulationDe(c).gestes], [8, 10]);
  assert.equal(CORE.manipulationDe(l.find(x => x.donnees.n < 100 && x.donnees.n % 10 > 2 && x.donnees.n + x.donnees.a <= 100 && x.donnees.n + Math.ceil(x.donnees.a / 10) * 10 > 100) || null), null);
  l.forEach(x => {
    const m = CORE.manipulationDe(x);
    if (!m || m.outil !== "perles") return;
    let total = m.depart;
    m.gestes.forEach(g => { total += g; assert.ok(total >= 0 && total <= 100, `${espaces(x.texte)} : ${total} perles`); });
  });
});

test("la page : la réserve suit la série, un cran plus facile après une erreur, la sorte manquante avancée sans échange, la suite sans le début", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.equal((page.match(/reserve: \(calculs\.reserve \|\| \[\]\)\.slice\(\)/g) || []).length, 2, "J'apprends et Je m'entraîne gardent la réserve");
  const avancer = page.slice(page.indexOf("function avancerSerie()"), page.indexOf("function allongerSerie("));
  // (Lot correctif du 29/11 : amenerSorteManquante devient varierLaSuite — la sorte manquante ET l'opérande.)
  assert.ok(avancer.indexOf("placerUnCranPlusFacile(serie);") > 0 && avancer.indexOf("placerUnCranPlusFacile(serie);") < avancer.indexOf("varierLaSuite(serie);"), "le cran plus facile, avant la variété");
  const cran = page.slice(page.indexOf("function placerUnCranPlusFacile("), page.indexOf("function varierLaSuite("));
  assert.match(cran, /derniere\.juste/);
  assert.match(cran, /CORE\.unCranPlusFacile\(question\.calcul/);
  assert.match(cran, /serie\.questions\.splice\(serie\.index \+ 1, 0, \{calcul: facile/);
  const amener = page.slice(page.indexOf("function varierLaSuite("), page.indexOf("function prevoirCalculDePlus("));
  assert.doesNotMatch(amener, /\[serie\.questions\[suivant\], serie\.questions\[loin\]\] =/, "plus d'échange");
  assert.match(amener, /serie\.questions\.splice\(suivant, 0, choisi\.question\)/);
  const allonger = page.slice(page.indexOf("function allongerSerie("), page.indexOf("function placerUnCranPlusFacile("));
  assert.match(allonger, /encore\.slice\(encore\.fenetre \|\| 0\)/);
  assert.match(page, /defi_calcul_core\.js\?v=20261230-1/);
  assert.ok(lire("../_serveur/public/prof/defi_calcul_core.js") === lire("../outils/calcul_mental/defi_calcul_core.js"), "la copie pour la page prof, octet pour octet");
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|C1-ordre|C2-doubles-moities|C3-exemples|C4a|C4b|C4c|C4d|K1-la-carte|K1b|P1|6e-complete|fractions-6e|K2-professeur|correctif-28-11|aides-rouges|deux-appareils|V1-tirage|V2-etoiles-coupees|V3-calculs-rates|V2b-melange|V2c-retours|decomposition|5e-A|5e-A2|5e-B1|5e-B2|5e-C1|5e-C2a|retours-03-12|5e-C2b|5e-D|CE1-6e|jour-valide|4e-A1|4e-A1-correctif|variete-tirages|4e-A2|4e-B1|parcours-etoile|correctif-impasse-perles|4e-B2|ouvrir-4e|reparations-audit|completer-cycle4|retours|plages-de-tete|japprends-tables|cp-jusqua-20|3e-A|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot arriver-E$|^lot m-corrige$|^lot aujourdhui-B3$|^lot anzan-bareme-lot-1$|^lot anzan-marches-flash$|^lot defi-calcul-lot-prof-serveur$|^lot defi-conversions-lot-5-serveur$|^lot defi-conversions-ma-classe-lot-a$/m); // (lots E « Arriver » et M corrigé : le manifeste change de nom ; lot C2 : le cœur)
});

test("les données ne changent pas : progression en version 10 (11 au lot C2, 12 au lot K1, 13 au lot K1b, 14 au lot P1), mêmes compétences, mêmes sortes (en nombre)", () => {
  const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */; // (lot « la 6e complète » : 15 ; lot « deux appareils » : 16 ; lot V2 : 17 ; lot V3 : 18)
  assert.equal(CORE.ORDRE.length, 364) /* (lot « Décimaux : un peu de tout » : D14-3) */; // (lot « la première », C : sept de plus) // (lot CP « Jusqu’à 20 » : A1-9) // (lot « compléter le cycle 4 » : trois de plus) // (lot 4e-B1 : huit de plus) // (lot 4e-A2 : sept de plus) // (lot 4e-A1 : cinq de plus) // (lot 5e-C1 : cinq de plus ; lot 5e-B1 : huit de plus ; lot 5e-B2 : cinq de plus ; lot 5e-A2 : six relatifs) // (lot K1b : neuf étoiles de plus, 132 avant ; lot V2 : dix-huit de plus, 151 avant) // (lot 5e-C2b : trois de plus) // (lot 3e-A : sept de plus) // (lot 3e-B : treize de plus) // (lot « ajouts de la 3e » : quatre de plus) // (lot « les manques du collège » : dix de plus) // (lot « la première » : neuf de plus)
  assert.ok(CORE.ORDRE.every(cle => CORE.sortesDe(cle).length >= 2 && CORE.sortesDe(cle).length <= (cle === "X7-3" || cle === "E1-4" || cle === "N2-2" || cle === "X1-3" || cle === "L2-5" || cle === "P3-1" /* (lot « les cas du brevet » : avec 1 %) */ ? 5 : 4))); // (lot « les manques du collège » : N2-2, quatre sortes et le cas rare « pile au milieu ») // (lot 3e-A : quatre sortes et le cas rare) // (lot « ajouts de la 3e » : E1-4, quatre sortes et le cas rare)
});
