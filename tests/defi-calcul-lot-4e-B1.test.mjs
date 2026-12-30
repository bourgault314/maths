// Lot 4e-B1 de Défi calcul (05/12/2026) : les deux lignes suivantes de « La
// 4e » (toujours cachée), « Puissances » et « Puissances de 10 et racines »
// — huit étoiles construites dans les modules X2, X3, X4 et X7 réservés à
// leur taille (X7-3, diviser des puissances, reste en réserve pour la 3e) :
// aucune donnée d'élève ne change.
//  - Deux écritures neuves, pensées pour servir aussi en 3e : la case en
//    exposant (« 3^□ = 81 », la case moyenne, choix de Gwenaël du 05/12) et
//    la racine (« √81 », « √□ », « □ < √17 < □ »).
//  - Choix de Gwenaël du 05/12 sur les aides : le produit écrit en entier,
//    les facteurs comptés sous une accolade collée aux facteurs ; la
//    parenthèse entourée ; les paires ; le tableau à flèches de l'école tel
//    quel (les flèches, la virgule rouge, une case « ? » par chiffre) ; le
//    carré quadrillé de la 5e, à l'envers ; la droite des carrés, les deux
//    carrés voisins écrits, leurs racines cachées, le nombre placé d'une
//    croix.
//  - Les règles de construction 0 à 40 dès la construction : chaque sorte
//    deux fois (règle 32), le signe ne se devine pas (règle 37), aucun calcul
//    dans plus d'un « Je tente » sur six sauf les exceptions nommées (règles
//    38 et 39, tests/defi-calcul-lot-variete-tirages.test.mjs), une aide ne
//    donne pas la réponse (règle 40), toutes les réponses recalculées par le
//    vérificateur indépendant.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[  ]/g, " ");
const TIRAGES = 400;
const ETOILES = ["X2-1", "X2-2", "X7-1", "X7-2", "X4-1", "X4-2", "X3-1", "X3-2"];
const PROCEDURES = ETOILES.filter(cle => cle !== "X3-1");
const NOMS = ["Écrire et calculer une puissance", "Puissances et signe −", "Multiplier des puissances d’un même nombre", "Multiplier des puissances de même exposant",
  "Les puissances de 10", "Un nombre × 10ⁿ", "Racines carrées des carrés parfaits", "Encadrer une racine carrée"];
const LONGUEURS = {"X2-1": 6, "X2-2": 6, "X7-1": 8, "X7-2": 6, "X4-1": 8, "X4-2": 7, "X3-1": 10, "X3-2": 6};
const RARES = {"X2-1": "le produit écrit en puissance", "X4-2": "la puissance de 10 cherchée"};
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

// ------------------------------------------------------------- les lignes

test("« La 4e » : « Puissances » et « Puissances de 10 et racines » après « Fractions : × et ÷ », huit étoiles, palier 8 ; X7-3 en réserve", () => {
  assert.deepEqual(CORE.LIGNES[8].map(([nom]) => espaces(nom)), ["Relatifs : × et ÷", "Fractions : × et ÷", "Puissances", "Puissances de 10 et racines", "Pourcentages et proportionnalité", "Calcul littéral et équations", "Mots et problèmes"]); // (lot 4e-B2 : deux lignes après)
  assert.deepEqual([...CORE.LIGNES[8][2][1]], ETOILES.slice(0, 4));
  assert.deepEqual([...CORE.LIGNES[8][3][1]], ETOILES.slice(4));
  assert.deepEqual(CORE.ORDRE.filter(c => !CORE.NEUVES_EM.includes(c) && !CORE.NEUVES_MO.includes(c) && !CORE.NEUVES_PB.includes(c)).slice(-91, -83) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */ /* (lot « la seconde complète » : sept de plus au bout) */ /* (lot « la seconde » : seize de plus au bout) */, ETOILES); // (lot 4e-B2 : onze de plus après) // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : treize étoiles de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  ETOILES.forEach((cle, i) => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, 8, cle);
    assert.equal(niveau.type, cle === "X3-1" ? "F" : "P", cle);
    assert.equal(espaces(CORE.nomCompetence(module.id, niveau.n)), NOMS[i], cle);
  });
  // (Les modules gardent leur taille réservée : aucun rang ne bouge.)
  [["X2", 2, 0], ["X3", 2, 0], ["X4", 2, 0], ["X7", 3, 0]] /* (lot 3e-A : X7-3 construite) */.forEach(([id, n, r]) => {
    assert.equal(fiche(id).niveaux.length, n, id);
    assert.equal(fiche(id).enReserve || 0, r, id);
  });
  assert.equal(CORE.carte().modules.find(m => m.id === "X7").niveaux, 3);
  // (X5 et X6, les exposants négatifs et la notation scientifique : la 3e —
  // construits au lot 3e-A, leur test.)
});

test("cachée jusqu'au lot « ouvrir la 4e », puis ouverte : sans réglage, huit ceintures ; réglé à 8, la 4e a vingt étoiles en quatre lignes", () => {
  const carte = CORE.carte();
  const sans = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-05"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « ouvrir la 4e », 06/12/2026 : la 4e sans réglage) // (lot « ajouts de la 3e » : la 3e sans réglage) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  const huit = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-05", palier: 8});
  const marron = huit.etages.find(e => e.etage === 8);
  assert.equal(marron.total, 41); // (lot « les manques du collège » : « Comparer des rationnels ») // (lot 4e-B2 : onze de plus ; lot « compléter le cycle 4 » : deux de plus) // (lot « ajouts de la 3e » : « Enchaîner avec des décimaux »)
  assert.deepEqual(marron.lignes.map(l => l.etoiles.length), [6, 9, 4, 4, 6, 9, 3]) /* (lot « compléter le cycle 4 ») (lot « les manques du collège » : N1-4) */; // (lot 4e-B2) // (lot « ajouts de la 3e » : « Enchaîner avec des décimaux » au bout des relatifs)
  assert.equal(P.SEUILS.seance.paliers, 11); // (lot « ouvrir la 4e ») // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
});

test("la page : l'adresse de cache montée ; les copies du professeur identiques", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(page, /defi_calcul\.css\?v=20261230-2/);
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
  assert.match(lire("_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|4e-B1|parcours-etoile|correctif-impasse-perles|4e-B2|ouvrir-4e|reparations-audit|completer-cycle4|retours|plages-de-tete|japprends-tables|cp-jusqua-20|3e-A|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-lot-5-serveur$|^lot defi-conversions-ma-classe-lot-a$/m);
});

// ------------------------------------------------------------- les écritures

test("la case en exposant et la racine : la page les dessine, la case en exposant dans le texte est « ^□ »", () => {
  const element = nom => ({nom, enfants: [], classes: new Set(), attributs: {}, textContent: "", innerHTML: "",
    classList: {add(c) { this.e.classes.add(c); }}, append(...e) { this.enfants.push(...e); }, setAttribute(k, v) { this.attributs[k] = v; }});
  const doc = {createElement: nom => { const e = element(nom); e.classList.e = e; return e; }, createTextNode: t => ({texte: t})};
  const avant = globalThis.document;
  globalThis.document = doc;
  try {
    const demandes = [];
    const caseReponse = partie => { demandes.push(partie); return {case: partie}; };
    const n1 = AIDES.noeudsCalcul("3^□ = 81", {caseReponse});
    const xp = n1.find(n => n.className === "dc-xp");
    assert.ok(xp, "la case en exposant");
    assert.equal(xp.enfants[0].className, "dc-exp");
    assert.deepEqual(xp.enfants[0].enfants[0], {case: undefined});
    const n2 = AIDES.noeudsCalcul("√□ = 7", {caseReponse});
    const rac = n2.find(n => n.className === "dc-rac");
    assert.ok(rac, "la racine");
    assert.equal(rac.enfants[0].textContent, "racine carrée de ", "lue par le lecteur d'écran");
    assert.match(rac.enfants[1].innerHTML, /^<svg/);
    assert.deepEqual(rac.enfants[2].enfants[0], {case: undefined}, "la case sous la barre");
    const n3 = AIDES.noeudsCalcul("√81 = □", {caseReponse});
    assert.equal(n3.find(n => n.className === "dc-rac").enfants[2].enfants[0].texte, "81");
    // (Encadrer : les deux cases demandées à part, « num » puis « den ».)
    demandes.length = 0;
    AIDES.noeudsCalcul("□ < √17 < □", {caseReponse});
    assert.deepEqual(demandes, ["num", "den"]);
    // (« ^? » dans une phrase.)
    assert.ok(AIDES.noeudsCalcul("2^? = 32").some(n => n.className === "dc-xp"));
  } finally {
    globalThis.document = avant;
  }
  const css = lire("outils/calcul_mental/defi_calcul.css");
  assert.match(css, /\.dc-xp \.dc-exp \{[^}]*font-size: \.72em;[^}]*top: -\.62em;/, "la case moyenne");
  // (Lot « racines d'un seul tenant », 19/12/2026 : la barre n'est plus un
  // bord de .dc-rac-sous, c'est le trait du signe qui file à droite, coupé
  // au bout de la racine.)
  assert.match(css, /\.dc-rac \{[^}]*overflow-x: clip;/, "la barre de la racine, coupée au bout");
  assert.match(lire("outils/calcul_mental/defi_calcul_aides.js"), /L57 5 L100000 5/, "le signe et sa barre, un seul trait");
  // (Dans les textes : les exposants donnés en chiffres en exposant, jamais « ^ » suivi d'un chiffre.)
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    assert.doesNotMatch(c.texte, /\^\d/, c.texte);
    assert.doesNotMatch(c.texte, /\//, `${c.texte} : jamais de barre oblique`);
  }));
});

test("le calcul raté s'enregistre : les exposants, « ^ » et « √ » sont des morceaux, ajoutés au bout", () => {
  assert.ok(P.MORCEAUX.length <= 99);
  assert.deepEqual(P.MORCEAUX.slice(0, 94).slice(-36, -26), ["^", "√", "⁰", "¹", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹"]); // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : seize morceaux de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  assert.equal(P.MORCEAUX[94 - 37], "l’inverse", "rien n'est inséré avant"); // (lot 4e-B2 : six mots après) // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : seize morceaux de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  ETOILES.forEach(cle => tous(cle, 10).forEach(c => {
    const m = P.enMorceaux(c.texte);
    assert.ok(m && m.length <= 39, `${c.texte} : ${m && m.length}`);
    String(c.ecrite || c.reponse).replace(/,/g, "").length;
  }));
});

// ------------------------------------------------------------- la règle 32

test("règle 32 : 6, 6, 8, 6, 8, 7 calculs ; deux sortes rares, une fois ; une erreur permise", () => {
  const carte = CORE.carte();
  PROCEDURES.forEach(cle => {
    assert.ok(CORE.REGLE_32[cle], cle);
    assert.equal(CORE.tailleTentative(cle), LONGUEURS[cle], cle);
    assert.deepEqual(CORE.sortesTentative(cle).filter(g => g.rare && g.nom !== "l’exposant 0 ou 1" /* (lot « les étoiles qui manquent » : X2-1) */).map(g => g.nom), RARES[cle] ? [RARES[cle]] : [], cle);
    assert.ok(CORE.sortesTentative(cle).length <= 4, `${cle} : quatre sortes au plus`);
    const [id, n] = cle.split("-");
    assert.equal(carte.modules.find(m => m.id === id).tentes[Number(n) - 1], LONGUEURS[cle], `${cle} : la carte`);
  });
  assert.equal(CORE.tailleTentative("X3-1"), 10, "par cœur : les dix racines");
});

test("règle 32 : chaque sorte deux fois (une rare : une fois au plus) ; sans une sorte, l'étoile n'est jamais gagnée", () => {
  PROCEDURES.forEach(cle => {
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

test("par cœur : les dix racines de √9 à √144 dans chaque « Je tente », la moitié dans chaque sens", () => {
  for (let g = 1; g <= 100; g += 1) {
    const t = tenter("X3-1", g);
    assert.deepEqual(t.map(c => c.donnees.n).sort((a, b) => a - b), [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], `#${g}`);
    const directs = t.filter(c => c.forme === "rac").length;
    assert.ok(directs >= 4 && directs <= 6, `#${g} : ${directs}`);
  }
  const carte = CORE.carteParCoeur("X3-1");
  assert.ok(carte && carte.titre, "la carte par cœur");
});

// ------------------------------------------------------------- les bancs

test("tout tombe, pas deux fois le même calcul, jamais deux réponses égales à la suite, le premier calcul change", () => {
  PROCEDURES.forEach(cle => {
    const cible = CORE.cibleTentative(cle).axes;
    const premiers = new Map();
    for (let g = 1; g <= 300; g += 1) {
      const t = tenter(cle, g);
      const axes = new Set(t.flatMap(c => CORE.axesDuJeTente(cle, c)));
      cible.forEach(a => assert.ok(axes.has(a), `${cle} #${g} : ${a}`));
      t.forEach((c, i) => { if (i) assert.notEqual(cleReponse(c), cleReponse(t[i - 1]), `${cle} #${g} : ${c.texte} après ${t[i - 1].texte}`); });
      premiers.set(t[0].texte, (premiers.get(t[0].texte) || 0) + 1);
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : pas deux fois le même calcul`);
    }
    // (Lot « plages de tête », 07/12 : « Puissance et produit », seulement
    // la liste de tête — les puissances de 2 ouvrent plus souvent.)
    assert.ok(Math.max(...premiers.values()) <= (cle === "X2-1" ? 45 : 30), `${cle} : le premier calcul change`);
  });
});

test("presque pareils : jamais les mêmes nombres dans un autre ordre (« 2³ × 5³ » et « 5³ × 2³ ») dans un « Je tente »", () => {
  const nombres = c => (espaces(c.texte).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => ` ^${m}`).match(/[\d,^⁰¹²³⁴⁵⁶⁷⁸⁹]+/g) || []).sort().join(" ");
  PROCEDURES.forEach(cle => {
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(new Set(t.map(nombres)).size, t.length, `${cle} #${g} : ${t.map(c => c.texte).join(" | ")}`);
    }
  });
});

test("la variété : les bases ET les exposants changent (règle 39)", () => {
  const bases = cle => new Set(tous(cle).map(c => c.px.a).filter(a => a !== undefined));
  const exposants = cle => new Set(tous(cle).map(c => c.px.n).filter(n => n !== undefined));
  // (Lot « plages de tête » : 7, 8 et 9 restent dans le produit écrit.)
  assert.ok(bases("X2-1").size >= 8 && exposants("X2-1").size >= 6, "Écrire et calculer une puissance");
  assert.ok(bases("X2-2").size >= 10 && exposants("X2-2").size >= 4, "le signe");
  assert.ok(bases("X7-1").size >= 6, "Même nombre");
  assert.ok(new Set(tous("X7-1").map(c => c.px.s)).size >= 6, "Même nombre : les exposants trouvés");
  assert.ok(exposants("X7-2").size >= 3 && new Set(tous("X7-2").map(c => c.px.c)).size >= 12, "Même exposant");
  assert.ok(exposants("X4-1").size >= 5 && bases("X4-1").size >= 8, "Les puissances de 10");
  assert.ok(exposants("X4-2").size >= 4 && bases("X4-2").size >= 20, "a × 10ⁿ");
  // (Pour chaque étoile, le calcul le plus fréquent : sous un sur six, sauf
  // les exceptions nommées du lot « la variété des tirages ».)
  // (Lot « plages de tête », 07/12 : seulement les puissances de la liste
  // de tête — l'exception à la règle 38 est plus large.)
  const plafonds = {"X2-1": 100, "X2-2": 55, "X4-1": 110};
  PROCEDURES.forEach(cle => {
    const vus = new Map();
    for (let g = 1; g <= 200; g += 1) CORE.genererTentative(cle, {graine: g}).forEach(c => vus.set(c.texte, (vus.get(c.texte) || 0) + 1));
    const [texte, n] = [...vus].sort((x, y) => y[1] - x[1])[0];
    assert.ok(n <= (plafonds[cle] || 33), `${cle} : « ${espaces(texte)} » dans ${n} « Je tente » sur 200`);
  });
});

// ------------------------------------------------------------- le signe

test("règle 37 : dans « Puissances et signe − », deux réponses positives et quatre négatives ; la touche « − » seulement là", () => {
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter("X2-2", g);
    assert.equal(t.filter(c => c.reponse > 0).length, 2, `#${g}`);
    assert.equal(t.filter(c => c.reponse < 0).length, 4, `#${g}`);
  }
  ETOILES.forEach(cle => tous(cle, 4).forEach(c => assert.equal(CORE.signeDuTexte(c.module, c.texte, c.niveau), cle === "X2-2", `${cle} : ${c.texte}`)));
  const a = imposé("X2-2", "(−3)² = □");
  const b = imposé("X2-2", "−4² = □");
  assert.equal(a.reponse, 9);
  assert.equal(b.reponse, -16);
  const d = (c, v) => (CORE.diagnostiquer(c, v, String(v)) || {}).nom;
  assert.equal(d(a, -9), "le signe oublié");
  assert.equal(d(b, 16), "le signe oublié");
  assert.equal(d(a, -6), "l’exposant multiplié");
});

// ------------------------------------------------------------- le vérificateur

test("le vérificateur indépendant recalcule toutes les réponses (calculs, imposés, leçons, étapes de J'écris)", () => {
  let n = 0;
  ETOILES.forEach(cle => {
    tous(cle, 60).forEach(c => { const v = verifier(c); assert.ok(v.ok, `${cle} : ${c.texte} → ${c.reponse} (${v.detail})`); n += 1; });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(c).ok, c.texte));
    a.ecris.etapes.forEach(e => {
      const t = espaces(e.texte);
      if (t.includes("□") && t.includes("=") && !/□ < /.test(t)) assert.ok(verifier(e).ok, `${cle} J'écris : ${t} → ${e.reponse}`);
    });
  });
  assert.ok(n > 700, `${n} calculs`);
  // (Il lit les exposants, la case en exposant, la racine, l'encadrement.)
  assert.equal(verifier({texte: "2⁵ = □", reponse: 32}).ok, true);
  assert.equal(verifier({texte: "2⁵ = □", reponse: 10}).ok, false);
  assert.equal(verifier({texte: "3^□ = 81", reponse: 4}).ok, true);
  assert.equal(verifier({texte: "−4² = □", reponse: -16}).ok, true);
  assert.equal(verifier({texte: "(−4)² = □", reponse: -16}).ok, false);
  assert.equal(verifier({texte: "√□ = 7", reponse: 49}).ok, true);
  assert.equal(verifier({texte: "□ < √17 < □", reponse: [4, 5]}).ok, true);
  assert.equal(verifier({texte: "□ < √17 < □", reponse: [16, 25]}).ok, false);
  assert.equal(verifier({texte: "1 200 = 1,2 × 10^□", reponse: 3}).ok, true);
});

// ------------------------------------------------------------- les aides

const OUTILS = {"X2-1": "fractions-chaine", "X2-2": "fractions-chaine", "X7-1": "fractions-chaine", "X7-2": "fractions-chaine",
  "X4-1": "tableau-fleches", "X4-2": "tableau-fleches", "X3-1": "carre-quadrille", "X3-2": "droite-carres"};
test("les aides : l'outil de la planche, ce qui est cherché en « ? », la correction écrit tout", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const f = fiche(c.module);
    const aide = f.aide(c);
    assert.equal(aide.outil, cle === "X2-1" && c.px.n < 2 ? "t3-pile" : OUTILS[cle], c.texte); // (lot « les étoiles qui manquent » : 5⁰ et 5¹, la pile « ÷ 5 »)
    const svg = AIDES.dessinerImage(aide);
    assert.ok(svg.startsWith("<svg"), c.texte);
    assert.ok(/[>\s ][?□][<\s ]/.test(svg) || svg.includes("data-cherche"), `${c.texte} : ce qui est cherché`); // (lot « des cases, plus de ? » : ou une case vide)
    const textes = (svg.match(/>[^<>]+</g) || []).join(" ");
    assert.ok(!/\d\s*\/\s*\d/.test(textes), `${c.texte} : une barre oblique dans le dessin`);
    const fin = AIDES.dessinerImage(f.image(c));
    assert.ok(!/[>\s ]\?[<\s ]/.test(fin), `${c.texte} : la correction écrit tout`);
  }));
});

test("règle 40 : l'aide ne donne pas la réponse — ni écrite, ni sous une accolade, ni sous la droite", () => {
  const nombres = svg => (svg.match(/>([^<]+)</g) || []).map(t => espaces(t.slice(1, -1)).trim());
  ["X2-1", "X2-2", "X7-1", "X7-2"].forEach(cle => tous(cle, 10).forEach(c => {
    const vus = nombres(AIDES.dessinerImage(fiche(c.module).aide(c)));
    const r = espaces(CORE.formaterNombre(c.reponse)).replace("-", "−");
    // (« 2^□ = 16 » : « 2 × 2 = 4 » est une étape écrite, pas la réponse lue.)
    const etapes = c.forme === "p-exposant" ? [c.px.a ** 2, c.px.a ** 3].map(String) : [];
    assert.ok(!vus.includes(r) || etapes.includes(r) || /[⁰¹]/.test(c.texte) /* (5¹ = 5) */ /* (5⁰ : le « 1 » du dessin est l’exposant de 5¹) */, `${cle} : ${c.texte} → ${r} dans l'aide`);
    assert.ok(!vus.includes(`${r} facteurs`), `${cle} : ${c.texte} → « ${r} facteurs »`);
  }));
  tous("X3-2").forEach(c => {
    const svg = AIDES.dessinerImage(fiche("X3").aide(c));
    const {k, n} = c.px;
    // (Les deux carrés voisins en orange ; dessous, « ? » ; la croix.)
    assert.ok(svg.includes(`fill="#c86a12">${CORE.formaterNombre(k * k).replace(/ /g, " ")}<`) || svg.includes(`>${espaces(CORE.formaterNombre(k * k))}<`), c.texte);
    assert.equal((svg.match(/>\?</g) || []).length, 2, `${c.texte} : deux racines cachées`);
    assert.match(svg, /<path d="M[\d.]+ [\d.]+ L[\d.]+ [\d.]+ M/, `${c.texte} : la croix`);
    assert.ok(!svg.includes(`√${n}<`), `${c.texte} : √${n} seulement à la correction`);
  });
  // (Le tableau à flèches de l'école, tel quel : « × 10⁴ », une case « ? »
  // par chiffre ; l'exposant cherché, « × 10 » puis « ? » en exposant.)
  const t1 = fiche("X4").aide(tous("X4-1").find(c => c.forme === "d-fois"));
  assert.equal(t1.inconnue, true);
  assert.match(t1.etiquette, /^× 10[⁰¹²³⁴⁵⁶⁷⁸⁹]$/);
  const t2 = fiche("X4").aide(imposé("X4-1", "70 000 = 7 × 10^□"));
  assert.equal(t2.masque, true);
  // (Lot « des cases, plus de ? », 19/12 : « × 10 » puis une petite case vide, en exposant.)
  assert.match(AIDES.dessinerImage(t2), />× 10<\/text><rect data-cherche="" [^>]*height="15"/);
});

test("la chaîne serrée : l'accolade colle aux facteurs (« trop éloignée », Gwenaël, 05/12)", () => {
  const c = tous("X2-1").find(x => x.forme === "p-calcul" && x.px.n === 5);
  const svg = AIDES.dessinerImage(fiche("X2").aide(c));
  const ys = [...svg.matchAll(/<text x="[\d.]+" y="([\d.]+)" text-anchor="middle" font-size="26" font-weight="800"/g)].map(m => Number(m[1]));
  const acc = [...svg.matchAll(/<path d="M[\d.]+ ([\d.]+) Q/g)].map(m => Number(m[1]));
  assert.ok(ys.length && acc.length, "des nombres et une accolade");
  assert.ok(acc[0] - ys[0] <= 10, `l'accolade à ${acc[0] - ys[0]} sous la ligne de base des nombres`);
  // (Les dessins du lot 4e-A2, sans `serre`, ne bougent pas.)
  const f = CORE.niveauDe("F15-1").niveau.apprends.calculs.montre;
  assert.ok(!("serre" in fiche("F15").image(f)));
});

test("les erreurs connues : l'exposant multiplié, un facteur de moins, le nombre seul oublié, additionné, les zéros, la moitié, les carrés", () => {
  const d = (c, v) => (CORE.diagnostiquer(c, v, String(v)) || {}).nom;
  assert.equal(d(imposé("X2-1", "2⁶ = □"), 12), "l’exposant multiplié");
  assert.equal(d(imposé("X2-1", "3^□ = 81"), 3), "un facteur de moins");
  assert.equal(d(imposé("X7-1", "2³ × 2⁴ = 2^□"), 12), "l’exposant multiplié");
  const trois = tous("X7-1").find(c => c.forme === "m-trois");
  assert.equal(d(trois, trois.reponse - 1), "le nombre seul oublié", trois.texte);
  assert.equal(d(imposé("X7-2", "2³ × 5³ = □³"), 7), "additionné au lieu de multiplier");
  assert.equal(d(imposé("X4-1", "1 000 000 = 10^□"), 7), "les zéros comptés de travers");
  const r64 = tous("X3-1").find(c => c.texte === "√64 = □");
  assert.equal(d(r64, 32), "la moitié");
  const e = imposé("X3-2", "□ < √130 < □");
  assert.equal((CORE.diagnostiquer(e, [121, 144], "121/144") || {}).nom, "les carrés au lieu des racines");
  assert.deepEqual(fiche("X2").erreurs.map(x => x.c), [1, 2, 3]);
  assert.deepEqual(fiche("X7").erreurs.map(x => x.c), [2, 4, 5, 9, 12, 13]); // (lot 3e-A : celles de la 3e après)
  assert.deepEqual(fiche("X4").erreurs.map(x => x.c), [6]);
  assert.deepEqual(fiche("X3").erreurs.map(x => x.c), [7, 8]);
});

// ------------------------------------------------------------- J'apprends

test("J'apprends : « On te montre » à une case (règle 34), J'écris pas à pas, un bilan court ; les exemples ne reviennent pas", () => {
  const montres = {"X2-1": "2⁵ = □", "X2-2": "(−5)² = □", "X7-1": "3² × 3⁵ = 3^□", "X7-2": "3⁴ × 5⁴ = □⁴", "X4-1": "10⁴ = □", "X4-2": "3,2 × 10³ = □", "X3-1": "√81 = □", "X3-2": "5 < √30 < □"};
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.equal(espaces(a.represente.texte), montres[cle], cle);
    assert.equal(CORE.nombreDeCases(a.represente.texte), 1, `${cle} : une case`);
    assert.equal(a.ecris.dessins.length, a.ecris.etapes.length + 1, `${cle} : un dessin par étape, puis le dessin fini`);
    assert.ok(a.bilan.length < 300, `${cle} : un bilan court (${a.bilan.length})`);
    assert.doesNotMatch(a.ecris.consigne || "", /[A-Za-zÀ-ÖØ-öø-ÿ]{2,}/, `${cle} : J'écris annonce sans mot`);
    if (cle === "X3-1") return;
    const textes = [a.calculs.montre, a.calculs.ecris].map(c => espaces(c.texte));
    for (let g = 1; g <= 100; g += 1) assert.ok(!tenter(cle, g).some(c => textes.includes(espaces(c.texte))), `${cle} #${g}`);
  });
});

test("les clés des calculs : stables ; une clé, un calcul", () => {
  ETOILES.forEach(cle => {
    const vus = new Map();
    tous(cle).forEach(c => {
      assert.match(c.cle, new RegExp(`^${cle}-\\w+$`), c.cle);
      if (vus.has(c.cle)) assert.equal(vus.get(c.cle), c.texte, c.cle);
      vus.set(c.cle, c.texte);
    });
  });
});
