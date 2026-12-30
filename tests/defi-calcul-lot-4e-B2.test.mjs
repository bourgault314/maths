// Lot 4e-B2 de Défi calcul (06/12/2026) : les deux dernières lignes de « La
// 4e » (toujours cachée), « Pourcentages » et « La lettre et les équations »
// — onze étoiles, la 4e est finie (31 étoiles en six lignes).
//  - Les modules P3 et P4, réservés à leur taille, sont construits (P4-4
//    reste en réserve pour la 3e) ; L1, E1 et L2 prennent une étoile de plus
//    à leurs places réservées : aucune donnée d'élève ne change.
//  - Choix de Gwenaël du 06/12 : les aides comme les planches (la barre des
//    pourcentages « 1 case = 10 % », la barre 100 % et la part ajoutée ou
//    hachurée, les fractions et leurs flèches, les tuiles 𝑥², les tuiles
//    retournées) ; le coefficient en mots courts (« Hausse de 15 % : × □ »,
//    « × 0,92 : baisse de □ % ») ; développer avec un signe −, « □𝑥 + (□) »,
//    l'élève tape le signe (« 4(3 − 2𝑥) = □ − □𝑥 » garde ses signes écrits).
//  - Rien ne se devine : jamais 20 % dans « Composer un pourcentage », jamais
//    une base de 100 pour augmenter ou diminuer, la forme « □/100 × » deux
//    fois au plus, « 𝑥 × 7𝑥 » une fois au plus, jamais « × 2 » partout dans
//    la quatrième proportionnelle.
//  - Les règles de construction 0 à 42 dès la construction : chaque sorte
//    deux fois (règle 32), le signe ne se devine pas (règle 37), aucun calcul
//    dans plus d'un « Je tente » sur six (règles 38 et 39), une aide ne donne
//    pas la réponse (règle 40), toutes les réponses recalculées par le
//    vérificateur indépendant.
import {enX} from "./aide-defi-calcul-en-x.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = enX(require("../outils/calcul_mental/defi_calcul_core.js")); // (lot « les étoiles qui manquent » : les mêmes tirages, écrits en 𝑥)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const TIRAGES = 400;
const POURCENTAGES = ["P3-1", "P3-2", "P4-1", "P4-2", "P4-3", "P3-3"];
const LETTRE = ["L1-3", "E1-2", "E1-3", "L2-4", "L2-5"];
const ETOILES = [...POURCENTAGES, ...LETTRE];
const NOMS = ["5 %, 15 %, 40 %… d’un nombre", "Trouver le pourcentage", "Hausse, baisse : coefficient multiplicateur", "Augmenter d’un pourcentage", "Diminuer d’un pourcentage", "Quatrième proportionnelle",
  "Remplacer la lettre par un nombre négatif", "Équations : 3𝑥 + 5 = 20", "Équations : 𝑥 des deux côtés", "Multiplier : 4𝑥 × 3𝑥", "Développer avec un signe −"];
const LONGUEURS = {"P3-1": 9, "P3-2": 7, "P4-1": 8, "P4-2": 8, "P4-3": 8, "P3-3": 6, "L1-3": 6, "E1-2": 8, "E1-3": 6, "L2-4": 7, "L2-5": 8} /* (lot « les étoiles qui manquent » : −(𝑥 − 3) dans L2-5) */;
const RARES = {"P3-1": CORE.sortesTentative("P3-1").find(s => s.rare).nom, "P3-2": CORE.sortesTentative("P3-2").find(s => s.rare).nom /* (lot « les cas du brevet » : avec 1 %, sur 100) */, "L2-4": "𝑥 × a𝑥", "L2-5": "−k(𝑥 ± b)"};
const AVEC_SIGNE = ["L1-3", "E1-2", "L2-5"];
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g * 13 + 1, essai: g % 4, base: g * 31 + 7}));
  return DEJA.get(k);
};
// Tous les calculs d'une étoile, pris dans ses tirages.
function tous(cle, n = 40) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  niveau.imposes.forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}
const fiche = id => CORE.MODULES.find(m => m.id === id);
const imposé = (cle, texte) => CORE.niveauDe(cle).niveau.imposes.find(c => espaces(c.texte) === texte);
const cleReponse = c => JSON.stringify(c.reponse);
const reponses = c => [].concat(c.reponse);

// ------------------------------------------------------------- les lignes

test("« La 4e » : « Pourcentages » et « La lettre et les équations » après « Puissances de 10 et racines », onze étoiles, palier 8 ; P4-4 en réserve", () => {
  assert.deepEqual(CORE.LIGNES[8].map(([nom]) => espaces(nom)), ["Relatifs : × et ÷", "Fractions : × et ÷", "Puissances", "Puissances de 10 et racines", "Pourcentages et proportionnalité", "Calcul littéral et équations", "Mots et problèmes"]);
  assert.deepEqual([...CORE.LIGNES[8][4][1]], POURCENTAGES);
  assert.deepEqual([...CORE.LIGNES[8][5][1]].filter(c => c !== "L2-6" && !CORE.NEUVES_EM.includes(c) && !CORE.NEUVES_MO.includes(c) && !CORE.NEUVES_PB.includes(c)), LETTRE); // (lot « compléter le cycle 4 » : « Réduire avec des négatifs » dans la ligne)
  assert.deepEqual(CORE.ORDRE.filter(c => !CORE.NEUVES_EM.includes(c) && !CORE.NEUVES_MO.includes(c) && !CORE.NEUVES_PB.includes(c)).slice(-83, -71) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */ /* (lot « la seconde complète » : sept de plus au bout) */ /* (lot « la seconde » : seize de plus au bout) */.filter(c => c !== "L2-6"), ETOILES) // (lot « compléter le cycle 4 » : « Réduire avec des négatifs » avant « Multiplier : a𝑥 × b𝑥 »); // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : treize étoiles de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  ETOILES.forEach((cle, i) => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, 8, cle);
    assert.equal(niveau.type, "P", cle);
    assert.equal(espaces(CORE.nomCompetence(module.id, niveau.n)), NOMS[i], cle);
  });
  // (Les modules gardent leur taille réservée : aucun rang ne bouge.)
  [["P3", 3, 0], ["P4", 4, 0], ["L1", 4, 0], ["E1", 6, 0], ["L2", 10, 0]] /* (lot 3e-B : P4-4, L1-4, E1-4 à E1-6, L2-7 à L2-10 construites) */ /* (lot CP « Jusqu'à 20 » : L2-9 et L2-10 réservées) */.forEach(([id, n, r]) => {
    assert.equal(fiche(id).niveaux.length, n, id);
    assert.equal(fiche(id).enReserve || 0, r, id);
  });
  assert.deepEqual(["P3", "P4", "L1", "E1", "L2"].map(id => CORE.carte().modules.find(m => m.id === id).niveaux), [3, 4, 4, 6, 10]); // (lot CP « Jusqu'à 20 » : L2 a dix places)
});

test("cachée jusqu'au lot « ouvrir la 4e », puis ouverte : sans réglage, huit ceintures ; réglé à 8, la 4e a trente et une étoiles en six lignes", () => {
  const carte = CORE.carte();
  const sans = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-06"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « ouvrir la 4e », 06/12/2026 : la 4e sans réglage) // (lot « ajouts de la 3e » : la 3e sans réglage) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  const huit = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-06", palier: 8});
  const marron = huit.etages.find(e => e.etage === 8);
  assert.equal(marron.total, 41); // (lot « les manques du collège » : « Comparer des rationnels ») // (lot « ajouts de la 3e » : « Enchaîner avec des décimaux »)
  assert.deepEqual(marron.lignes.map(l => l.etoiles.length), [6, 9, 4, 4, 6, 9, 3]) /* (lot « compléter le cycle 4 ») (lot « les manques du collège » : N1-4) */; // (lot « ajouts de la 3e » : « Enchaîner avec des décimaux » au bout des relatifs)
  assert.deepEqual(marron.lignes.slice(4).map(l => l.etoiles.map(e => e.cle).filter(c => c !== "L2-6" && !CORE.NEUVES_EM.includes(c) && !CORE.NEUVES_MO.includes(c) && !CORE.NEUVES_PB.includes(c))).filter(l => l.length), [POURCENTAGES, LETTRE]); // (lot « compléter le cycle 4 » : « Réduire avec des négatifs » dans la ligne)
  assert.equal(P.SEUILS.seance.paliers, 11); // (lot « ouvrir la 4e ») // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
});

test("la page : l'adresse de cache montée ; les copies du professeur identiques ; VERSION", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(page, /defi_calcul\.css\?v=20261230-1/);
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
  assert.match(lire("_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|4e-B2|ouvrir-4e|reparations-audit|completer-cycle4|retours|plages-de-tete|japprends-tables|cp-jusqua-20|3e-A|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-lot-5-serveur$|^lot defi-conversions-ma-classe-lot-a$/m);
});

// ------------------------------------------------------------- les écritures

test("les écritures : jamais de barre oblique montrée hors des fractions de la quatrième proportionnelle et de « □/100 × » ; le 𝑥 rond ; un nombre et son % ensemble", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const t = espaces(c.texte);
    if (cle !== "P3-3" && c.forme !== "ch-prog") assert.doesNotMatch(t, /\//, `${t} : une barre oblique`);
    assert.doesNotMatch(t, /\bx\b/, `${t} : le 𝑥 rond`);
    if (/%/.test(t)) assert.match(t, /(\d|□) %/, `${t} : « 15 % », pas « 15% »`);
  }));
  // (« □/100 × N » et les fractions s'écrivent en fractions empilées à l'écran.)
  ["P3-2", "P3-3"].forEach(cle => tous(cle, 4).filter(c => c.texte.includes("/")).forEach(c => {
    assert.ok(/\d+\/\d+|□\/\d+|\d+\/□/.test(c.texte), c.texte);
  }));
});

test("le calcul raté s'enregistre : « augmenté », « diminué », « Hausse », « Baisse », « hausse », « baisse » sont des morceaux, ajoutés au bout", () => {
  assert.ok(P.MORCEAUX.length <= 99);
  assert.deepEqual(P.MORCEAUX.slice(0, 94).slice(-26, -20), ["augmenté", "diminué", "Hausse", "Baisse", "hausse", "baisse"]); // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : seize morceaux de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  assert.equal(P.MORCEAUX[94 - 27], "⁹", "rien n'est inséré avant"); // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : seize morceaux de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  ETOILES.forEach(cle => tous(cle, 10).forEach(c => {
    const m = P.enMorceaux(c.texte);
    assert.ok(m && m.length <= 39, `${espaces(c.texte)} : ${m && m.length}`);
  }));
});

// ------------------------------------------------------------- la règle 32

test("règle 32 : 9, 7, 8, 8, 8, 6, 6, 8, 6, 7, 7 calculs ; quatre sortes rares, une fois ; quatre sortes au plus", () => {
  const carte = CORE.carte();
  ETOILES.forEach(cle => {
    assert.ok(CORE.REGLE_32[cle], cle);
    assert.equal(CORE.tailleTentative(cle), LONGUEURS[cle], cle);
    assert.deepEqual(CORE.sortesTentative(cle).filter(g => g.rare && g.nom !== "−(a𝑥 ± b)" /* (lot « les étoiles qui manquent » : L2-5) */).map(g => g.nom), RARES[cle] ? [RARES[cle]] : [], cle);
    assert.ok(CORE.sortesTentative(cle).length <= (["L2-5", "P3-1"].includes(cle) ? 5 : 4), `${cle} : quatre sortes au plus`);
    const [id, n] = cle.split("-");
    assert.equal(carte.modules.find(m => m.id === id).tentes[Number(n) - 1], LONGUEURS[cle], `${cle} : la carte`);
  });
});

test("règle 32 : chaque sorte deux fois (une rare : une fois au plus) ; sans une sorte, l'étoile n'est jamais gagnée", () => {
  ETOILES.forEach(cle => {
    const sortes = CORE.sortesTentative(cle);
    const gagnees = new Map(sortes.map(s => [s.n, 0]));
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, LONGUEURS[cle], `${cle} #${g}`);
      sortes.forEach(s => {
        const n = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).length;
        if (s.rare) assert.ok(n <= 1, `${cle} #${g} : « ${s.nom} » ${n} fois`);
        else {
          assert.ok(n >= 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
          if (n <= CORE.fauxPermisTentative(t.length)) gagnees.set(s.n, gagnees.get(s.n) + 1);
        }
      });
    }
    sortes.filter(s => !s.rare).forEach(s => assert.equal(gagnees.get(s.n), 0, `${cle} : sans « ${s.nom} »`));
  });
});

// ------------------------------------------------------------- les bancs

test("tout tombe, pas deux fois le même calcul, jamais deux réponses égales à la suite, le premier calcul change", () => {
  ETOILES.forEach(cle => {
    const cible = CORE.cibleTentative(cle).axes;
    const premiers = new Map();
    for (let g = 1; g <= 300; g += 1) {
      const t = tenter(cle, g);
      const axes = new Set(t.flatMap(c => CORE.axesDuJeTente(cle, c)));
      cible.forEach(a => assert.ok(axes.has(a), `${cle} #${g} : ${a}`));
      t.forEach((c, i) => { if (i) assert.notEqual(cleReponse(c), cleReponse(t[i - 1]), `${cle} #${g} : ${espaces(c.texte)} après ${espaces(t[i - 1].texte)}`); });
      premiers.set(t[0].texte, (premiers.get(t[0].texte) || 0) + 1);
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : pas deux fois le même calcul`);
    }
    assert.ok(Math.max(...premiers.values()) <= 30, `${cle} : le premier calcul change`);
  });
});

test("presque pareils : jamais les mêmes nombres dans un autre ordre dans un « Je tente »", () => {
  // (« Pour 𝑥 = −9 : 5𝑥 + 6 » et « Pour 𝑥 = −5 : 6𝑥 + 9 » ne sont pas pareils :
  // la valeur de 𝑥 compte à part.)
  const nombres = c => {
    const t = espaces(c.texte);
    const x = /^Pour 𝑥 = (−?\d+) :/.exec(t);
    return (x ? `𝑥${x[1]} ` : "") + (t.replace(/^Pour 𝑥 = −?\d+ :/, "").match(/[\d,]+/g) || []).sort().join(" ");
  };
  ETOILES.forEach(cle => {
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(new Set(t.map(nombres)).size, t.length, `${cle} #${g} : ${t.map(c => espaces(c.texte)).join(" | ")}`);
    }
  });
});

test("la variété (règles 38 et 39) : aucun calcul dans plus d'un « Je tente » sur six ; les nombres changent", () => {
  ETOILES.forEach(cle => {
    const vus = new Map();
    for (let g = 1; g <= 200; g += 1) CORE.genererTentative(cle, {graine: g}).forEach(c => vus.set(c.texte, (vus.get(c.texte) || 0) + 1));
    const [texte, n] = [...vus].sort((x, y) => y[1] - x[1])[0];
    // (Lot « plages de tête », 07/12, choix de Gwenaël : moins de calculs
    // dans « Composer », « Augmenter », « Diminuer » — la virgule avec 5 %
    // ou 15 %, le taux en deux morceaux à 15 % seulement : ils reviennent
    // dans un « Je tente » sur trois au plus.)
    const plafond = {"P3-1": 66, "P4-2": 66, "P4-3": 50}[cle] || 33;
    assert.ok(n <= plafond, `${cle} : « ${espaces(texte)} » dans ${n} « Je tente » sur 200`);
    assert.ok(tous(cle).length >= 60, `${cle} : ${tous(cle).length} calculs`);
  });
});

test("rien ne se devine : pas 20 % à composer, pas de base 100, « □/100 × » deux fois au plus, « 𝑥 × 7𝑥 » une fois au plus, jamais « × 2 » partout", () => {
  tous("P3-1", 80).forEach(c => assert.doesNotMatch(espaces(c.texte), /^20 % de/, c.texte));
  ["P4-2", "P4-3"].forEach(cle => tous(cle, 80).forEach(c => assert.doesNotMatch(espaces(c.texte), /^100 /, c.texte)));
  // (Aucune réponse n'est un nombre du texte.)
  ETOILES.forEach(cle => tous(cle, 20).forEach(c => {
    const dans = (espaces(c.texte).match(/\d+(,\d+)?/g) || []).map(s => Number(s.replace(",", ".")));
    if (!Array.isArray(c.reponse) && !["L2-4"].includes(cle)) assert.ok(!dans.includes(Math.abs(c.reponse)) || cle === "L1-3" || cle === "P4-1", `${cle} : ${espaces(c.texte)} → ${c.reponse}`);
  }));
  for (let g = 1; g <= TIRAGES; g += 1) {
    assert.ok(tenter("P3-2", g).filter(c => c.forme === "ch-prog").length <= 2, `P3-2 #${g} : « sur 100 » dominant`);
    assert.ok(tenter("L2-4", g).filter(c => c.forme === "lm-un").length <= 1, `L2-4 #${g}`);
    const fois2 = tenter("P3-3", g).filter(c => c.b2.v === 2 * c.b2.u || c.b2.u === 2 * c.b2.v).length;
    assert.ok(fois2 <= 1, `P3-3 #${g} : « × 2 » ${fois2} fois`);
  }
  // (La quatrième proportionnelle : jamais un multiple direct, toujours deux gestes.)
  tous("P3-3", 40).forEach(c => {
    const {a, b, c: cc, d} = c.b2;
    assert.ok(cc % a && a % cc && d % b && b % d, espaces(c.texte));
  });
});

// ------------------------------------------------------------- le signe

test("règle 37 : le signe ne se devine pas ; la touche « − » pour toute l'étoile, seulement dans « Remplacer la lettre par un nombre négatif », « Équations : 3𝑥 + 5 = 20 » et « Développer avec un signe − »", () => {
  ETOILES.forEach(cle => tous(cle, 4).forEach(c => assert.equal(CORE.signeDuTexte(c.module, c.texte, c.niveau), AVEC_SIGNE.includes(cle), `${cle} : ${espaces(c.texte)}`)));
  for (let g = 1; g <= TIRAGES; g += 1) {
    const l = tenter("L1-3", g).map(c => c.reponse);
    assert.ok(l.filter(v => v < 0).length >= 2 && l.filter(v => v > 0).length >= 2, `L1-3 #${g} : ${l}`);
    const e = tenter("E1-2", g).map(c => c.reponse);
    assert.ok(e.filter(v => v < 0).length >= 2 && e.filter(v => v > 0).length >= 2, `E1-2 #${g} : ${e}`);
    // (Développer : des cases négatives et des positives.)
    const d = tenter("L2-5", g).flatMap(reponses);
    assert.ok(d.some(v => v < 0) && d.some(v => v > 0), `L2-5 #${g}`);
  }
  // (Les étoiles sans la touche : aucune réponse négative.)
  ETOILES.filter(cle => !AVEC_SIGNE.includes(cle)).forEach(cle => tous(cle, 20).forEach(c => assert.ok(reponses(c).every(v => v > 0), `${cle} : ${espaces(c.texte)}`)));
});

// (Lot « plages de tête », 07/12 : le test « développer avec un signe − :
// □𝑥 + (□) … □ − □𝑥 garde ses signes écrits » est retiré — l'écriture a
// changé (le signe dans la case, « □𝑥 □ », « □ □𝑥 ») ; la nouvelle est
// vérifiée dans tests/defi-calcul-lot-plages-de-tete.test.mjs.)
test("le coefficient en mots courts : « Hausse de 15 % : × □ », « × 0,92 : baisse de □ % » (choix de Gwenaël du 06/12)", () => {
  assert.equal(imposé("P4-1", "Hausse de 15 % : × □").reponse, 1.15);
  assert.equal(imposé("P4-1", "× 0,92 : baisse de □ %").reponse, 8);
  tous("P4-1").forEach(c => {
    const t = espaces(c.texte);
    assert.match(t, /^(Hausse|Baisse) de \d+ % : × □$|^× \d+(,\d+)? : (hausse|baisse) de □ %$/, t);
    assert.ok(t.length <= 26, `${t} : court`);
  });
});

// ------------------------------------------------------------- le vérificateur

test("le vérificateur indépendant recalcule toutes les réponses (calculs, imposés, leçons, étapes de J'écris)", () => {
  let n = 0;
  ETOILES.forEach(cle => {
    tous(cle, 60).forEach(c => { const v = verifier(c); assert.ok(v.ok, `${cle} : ${espaces(c.texte)} → ${cleReponse(c)} (${v.detail})`); n += 1; });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(c).ok, c.texte));
    a.ecris.etapes.forEach(e => {
      const t = espaces(e.texte);
      // (« 4𝑥 = 20 − 8 = □ » : une étape de la chaîne, pas un calcul — recalculée à part.)
      if (/𝑥 = .* = □$/.test(t)) { const m = /= (.*) = □$/.exec(t); assert.equal(verifier({texte: `${m[1]} = □`, reponse: e.reponse}).ok, true, t); return; }
      if (t.includes("□") && t.includes("=") && !/\?/.test(t)) assert.ok(verifier(e).ok, `${cle} J'écris : ${t} → ${e.reponse}`);
    });
  });
  assert.ok(n > 2000, `${n} calculs`);
  // (Il lit les écritures neuves.)
  assert.equal(verifier({texte: "35 % de 60 = □", reponse: 21}).ok, true);
  assert.equal(verifier({texte: "35 % de 60 = □", reponse: 39}).ok, false);
  assert.equal(verifier({texte: "18 = □ % de 60", reponse: 30}).ok, true);
  assert.equal(verifier({texte: "60 = □/100 × 1 200", reponse: 5}).ok, true);
  assert.equal(verifier({texte: "Hausse de 15 % : × □", reponse: 1.15}).ok, true);
  assert.equal(verifier({texte: "Hausse de 15 % : × □", reponse: 0.85}).ok, false);
  assert.equal(verifier({texte: "× 0,92 : baisse de □ %", reponse: 8}).ok, true);
  assert.equal(verifier({texte: "80 augmenté de 10 % = □", reponse: 88}).ok, true);
  assert.equal(verifier({texte: "30 diminué de 15 % = □", reponse: 25.5}).ok, true);
  assert.equal(verifier({texte: "30 diminué de 15 % = □", reponse: 34.5}).ok, false);
});

// ------------------------------------------------------------- les aides

const OUTILS = {"P3-1": "gabarit-pourcent", "P3-2": "gabarit-pourcent", "P4-1": "gabarit-pourcent", "P4-2": "gabarit-pourcent", "P4-3": "gabarit-pourcent",
  "P3-3": "fractions-fleches", "L1-3": "parentheses", "E1-2": null, "E1-3": "t3-pile", "L2-4": "litteral", "L2-5": "litteral"}; // (lot « ajouts de la 3e » : E1-3, les flèches de SPLAT dans la pile)
test("les aides : l'outil de la planche, ce qui est cherché en « ? », la correction écrit tout", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const f = fiche(c.module);
    const aide = f.aide(c);
    // (Lot « les cas du brevet » : la barre de 1 % ; la fraction sur 100.)
    if (OUTILS[cle]) assert.equal(aide.outil, {"co-un": "barre-cent", "ch-cent": "fractions-fleches"}[c.forme] || OUTILS[cle], `${cle} : ${espaces(c.texte)}`);
    const svg = AIDES.dessinerImage(aide);
    assert.ok(svg.startsWith("<svg"), c.texte);
    assert.ok(/[>\s ][?□][<\s ]|[?□]𝑥|data-cherche/.test(svg), `${espaces(c.texte)} : ce qui est cherché`); // (lot « des cases, plus de ? » : ou une case vide)
    const fin = AIDES.dessinerImage(f.image(c));
    assert.ok(!/[>\s ]\?[<\s ]/.test(fin), `${espaces(c.texte)} : la correction écrit tout`);
  }));
  // (Les pourcentages : la barre « 1 case = 10 % ».)
  const g = fiche("P3").aide(imposé("P3-1", "35 % de 60 = □"));
  assert.equal(g.mode, "composer");
  assert.match(espaces(AIDES.dessinerImage(g)), /10 %/);
  assert.equal(fiche("P4").aide(imposé("P4-2", "80 augmenté de 10 % = □")).mode, "evolution");
  assert.equal(fiche("P3").aide(imposé("P3-2", "18 = □ % de 60")).mode, "cherche");
});

test("règle 40 : l'aide ne donne pas la réponse", () => {
  const textes = svg => (svg.match(/>([^<]+)</g) || []).map(t => espaces(t.slice(1, -1)).trim());
  ETOILES.forEach(cle => tous(cle, 20).forEach(c => {
    const vus = textes(AIDES.dessinerImage(fiche(c.module).aide(c)));
    const rs = reponses(c).map(r => espaces(CORE.formaterNombre(r)).replace("-", "−"));
    assert.ok(!rs.every(r => vus.includes(r)), `${cle} : ${espaces(c.texte)} → ${rs} dans l'aide`);
  }));
});

test("les erreurs connues : 10 % seulement, la virgule, ce qui reste, les cases, le coefficient, le sens, la part seule, ajouter, les signes, le partage, la somme et le produit, la parenthèse", () => {
  const d = (c, v, e = String(v).replace(".", ",")) => (CORE.diagnostiquer(c, v, e) || {}).nom;
  assert.equal(d(imposé("P3-1", "35 % de 60 = □"), 6), "10 % seulement");
  assert.equal(d(imposé("P3-1", "35 % de 60 = □"), 39), "ce qui reste");
  assert.equal(d(imposé("P3-1", "5 % de 80 = □"), 40), "la virgule déplacée");
  assert.equal(d(imposé("P3-2", "18 = □ % de 60"), 3), "les cases au lieu du pourcentage");
  assert.equal(d(imposé("P4-1", "Hausse de 15 % : × □"), 15), "le taux au lieu du coefficient");
  assert.equal(d(imposé("P4-1", "Hausse de 15 % : × □"), 0.85), "le mauvais sens");
  assert.equal(d(imposé("P4-1", "× 0,92 : baisse de □ %"), 92), "ce qui reste au lieu de la baisse");
  assert.equal(d(imposé("P4-2", "80 augmenté de 10 % = □"), 8), "la part seule");
  assert.equal(d(imposé("P4-3", "80 diminué de 10 % = □"), 88), "le mauvais sens");
  assert.equal(d(imposé("P3-3", "3/12 = 5/□"), 14), "ajouté au lieu de multiplier");
  assert.equal(d(imposé("L1-3", "Pour 𝑥 = −3 : 2𝑥 − 5 = □"), 1), "le signe de 𝑥 oublié");
  assert.equal(d(imposé("L1-3", "Pour 𝑥 = −4 : 𝑥² + 1 = □"), -15), "le carré d’un négatif");
  assert.equal(d(imposé("E1-2", "3𝑥 − 5 = 16 ; 𝑥 = □"), 21), "le partage oublié");
  assert.equal(d(imposé("E1-2", "2𝑥 + 9 = 1 ; 𝑥 = □"), 4), "le signe oublié");
  assert.equal(d(imposé("E1-3", "3𝑥 = 𝑥 + 8 ; 𝑥 = □"), 2), "l’opération à l’envers");
  // (Relecture Codex du 06/12 : avec une constante à gauche, les 𝑥 ajoutés
  // donnent (q − p) ÷ (a + b) — 4𝑥 + 2 = 3𝑥 + 7 n'en a pas d'entier.)
  assert.notEqual(d(imposé("E1-3", "4𝑥 + 2 = 3𝑥 + 7 ; 𝑥 = □"), 1), "l’opération à l’envers");
  assert.equal(d(imposé("L2-4", "3𝑥 × 2𝑥 = □𝑥²"), 5), "la somme au lieu du produit");
  assert.equal(d(imposé("L2-4", "3𝑥 + 5𝑥 = □𝑥"), 15), "le produit au lieu de la somme");
  const dev = imposé("L2-5", "−2(𝑥 + 4) = □𝑥 □");
  assert.equal(d(dev, [-2, 8], "-2/8"), "un signe oublié");
  assert.equal(d(dev, [-2, 4], "-2/4"), "la parenthèse oubliée");
  // (Relecture Codex du 06/12 : −1 est une réponse fausse comme une autre.)
  const moinsUn = tous("L1-3").find(c => espaces(c.texte) === "Pour 𝑥 = −4 : 𝑥² + 15 = □");
  assert.ok(moinsUn);
  assert.equal(d(moinsUn, -1, "-1"), "le carré d’un négatif");
  assert.deepEqual(fiche("P3").erreurs.map(x => x.c), [1, 2, 3, 4, 5]);
  assert.deepEqual(fiche("P4").erreurs.map(x => x.c), [6, 7, 8, 9, 20, 21, 22]); // (lot 3e-B : les causes de « Retrouver le taux d’évolution »)
  // (Les erreurs des étoiles de la 5e ne changent pas.)
  assert.deepEqual(fiche("L1").erreurs.map(x => x.c), [1, 2, 3, 4, 5, 6, 7, 20, 21]); // (lot 3e-B : 20 et 21, « Calculer avec une formule »)
  assert.deepEqual(fiche("E1").erreurs.map(x => x.c), [1, 2, 3, 4, 5, 6, 20, 21, 22, 23, 24, 25]); // (lot 3e-B : les causes des trois équations de 3e)
  assert.deepEqual(fiche("L2").erreurs.map(x => x.c), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 21, 22, 23, 24, 25]); // (lot 3e-B : les causes du calcul littéral de 3e) // (lot « compléter le cycle 4 » : 9 et 10, réduire avec des négatifs)
});

// ------------------------------------------------------------- J'apprends

test("J'apprends : « On te montre » à une case (règle 34 ; deux pour développer, comme en 5e), J'écris pas à pas, un bilan court ; les exemples ne reviennent pas", () => {
  const montres = {"P3-1": "30 % de 60 = □", "P3-2": "21 = □ % de 60", "P4-1": "Baisse de 25 % : × □", "P4-2": "60 augmenté de 25 % = □",
    "P4-3": "120 diminué de 75 % = □", "P3-3": "6/8 = 9/□", "L1-3": "Pour 𝑥 = −2 : 10 − 3𝑥 = □", "E1-2": "3𝑥 + 5 = 20 ; 𝑥 = □",
    "E1-3": "5𝑥 = 2𝑥 + 12 ; 𝑥 = □", "L2-4": "3𝑥 × 2𝑥 = □𝑥²", "L2-5": "−2(𝑥 + 4) = □𝑥 □"};
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.equal(espaces(a.represente.texte), montres[cle], cle);
    assert.equal(CORE.nombreDeCases(a.represente.texte), cle === "L2-5" ? 2 : 1, `${cle} : les cases`);
    assert.equal(a.ecris.dessins.length, a.ecris.etapes.length + 1, `${cle} : un dessin par étape, puis le dessin fini`);
    assert.ok(a.bilan.length < 300, `${cle} : un bilan court (${a.bilan.length})`);
    assert.doesNotMatch(a.ecris.consigne || "", /[A-Za-zÀ-ÖØ-öø-ÿ]{2,}/, `${cle} : J'écris annonce sans mot`);
    const textes = [a.calculs.montre, a.calculs.ecris].map(c => espaces(c.texte));
    for (let g = 1; g <= 100; g += 1) assert.ok(!tenter(cle, g).some(c => textes.includes(espaces(c.texte))), `${cle} #${g}`);
  });
});

test("les clés des calculs : stables ; une clé, un calcul", () => {
  ETOILES.forEach(cle => {
    const vus = new Map();
    tous(cle).forEach(c => {
      assert.match(c.cle, new RegExp(`^${cle}(-\\w+)+$`), c.cle);
      if (vus.has(c.cle)) assert.equal(vus.get(c.cle), c.texte, c.cle);
      vus.set(c.cle, c.texte);
    });
  });
});

test("J'écris annonce le but par une égalité vraie, sans la réponse (relecture 1 : ces lignes y sont gardées)", () => {
  const ligne = cle => espaces(CORE.niveauDe(cle).niveau.apprends.ecris.consigne);
  // (Relecture Codex du 06/12 : la réponse d'une étape pas encore trouvée
  // s'écrit « ? » — « × 1,3 → ? % », puis « × 1,3 → 130 % ».)
  assert.deepEqual(ETOILES.map(ligne), ["15 % = 10 % + 5 %", "45 = ?/100 × 300", "× 1,3 → ? %", "220 + 5 % × 220", "60 − 25 % × 60", "4/6 = 2/?",
    "3𝑥 + 4 = 3 × (−5) + 4", "20 = 4𝑥 + 8", "6𝑥 + 1 = 5𝑥 + 9", "4 × 5𝑥 = ?𝑥", "−3(2𝑥 − 5) = ?𝑥 ?"]);
  // (Les deux égalités chiffrées sont vraies ; aucune ne donne la réponse de J'écris.)
  assert.equal(4 / 6, 2 / 3);
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    const r = reponses(a.calculs.ecris).map(v => espaces(CORE.formaterNombre(v)).replace("-", "−"));
    const membres = ligne(cle).split(/ = | → /).slice(1);
    r.forEach(v => assert.ok(!membres.some(m => m.trim() === v), `${cle} : la réponse ${v} écrite`));
  });
  // (Relecture Codex du 06/12 : ni la réponse d'une étape avant qu'elle soit
  // trouvée — « Le coefficient » et « Quatrième proportionnelle », dont la
  // consigne finit par elle ; sur les leçons et sur des J'écris tirés.)
  const dernier = t => espaces(t).split(/ = | → /).pop();
  ["P4-1", "P3-3"].forEach(cle => {
    const niveau = CORE.niveauDe(cle).niveau;
    const recettes = [niveau.apprends.ecris, ...tous(cle, 6).map(c => CORE.ecrisDuCalcul(cle, c)).filter(Boolean)];
    recettes.forEach(e => {
      const etape = espaces(CORE.formaterNombre(e.etapes[0].reponse));
      assert.ok(!(dernier(e.consignes[0]).match(/\d+(?:,\d+)?/g) || []).includes(etape), `${cle} : « ${espaces(e.consignes[0])} » donne ${etape}`);
      assert.ok(dernier(e.consignes[1]).includes(etape), `${cle} : ${etape} écrit une fois trouvé`);
    });
  });
});

test("aucun texte cassé : ni « undefined », ni « NaN », ni un moins court (« -5 ») — leçons, aides, corrections, phrases, retours", () => {
  const casse = t => /undefined|NaN|null|\[object/.test(String(t)) || /(^|[^\d\wà-ÿ])-\d/.test(String(t));
  const mots = d => (AIDES.dessinerImage(d).match(/>([^<]+)</g) || []).join(" ");
  ETOILES.forEach(cle => {
    const {module, niveau} = CORE.niveauDe(cle);
    const a = niveau.apprends;
    // (J'apprends : les calculs de la leçon ont le niveau 0 — les dessins doivent tenir quand même.)
    [a.represente.image, ...(a.represente.dessins || []), ...a.ecris.dessins, a.represente.solution.image].filter(Boolean)
      .forEach(d => assert.ok(!casse(mots(d)), `${cle} J'apprends : ${mots(d)}`));
    [a.bilan, a.represente.consigne, a.represente.solution.phrase, a.ecris.consigne].forEach(t => assert.ok(!casse(t), `${cle} : ${t}`));
    [...tous(cle, 8), a.calculs.montre, a.calculs.ecris].forEach(c => {
      [module.aide(c), module.image(c)].forEach(d => assert.ok(!casse(mots(d)), `${cle} ${espaces(c.texte)} : ${mots(d)}`));
      assert.ok(!casse(module.phrase(c)), `${cle} : ${module.phrase(c)}`);
    });
  });
});
