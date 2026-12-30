// Lot « la seconde » de Défi calcul (10/12/2026 ; lot « la seconde complète » du
// 15/12 : sept étoiles de plus, la ligne « Dans un repère », version 26) : l'étage 10, « La
// seconde » (ceinture noire, 1er dan), seize étoiles en six lignes, cachée
// sans réglage du professeur. Toutes dans les places réservées depuis la
// version 20 ; la version monte à 23 pour les mots neufs du journal des
// calculs ratés (une deuxième table, ouverte par le morceau 99).
//  - Ce qui fait foi : defi-calcul-SECONDE-CARTE-ET-AIDES.md (la carte et
//    les aides), PREPARATION-DU-CODE-09-12.md (les choix techniques).
//  - Les touches du sens (< ⩽ > ⩾) : la case du sens garde un code, 1 à 4.
import {enX} from "./aide-defi-calcul-en-x.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = enX(require("../outils/calcul_mental/defi_calcul_core.js")); // (lot « les étoiles qui manquent » : les mêmes tirages, écrits en 𝑥)
const {part, seul} = require("./morceaux.cjs").morceaux(5); // (un fichier long : en CI, il se partage entre 5 lancements)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const SERIES = 2000;
const ETOILES = ["X8-1", "X8-2", "X9-1", "X9-2", "R7-1", "R7-2", "E2-1", "E2-2", "E2-3", "E2-4", "L3-1", "L3-2", "P6-1", "P6-2", "P6-3", "P6-4",
  // (Lot « la seconde complète », 15/12 : sept étoiles de plus.)
  "X9-3", "E2-5", "L3-3", "G1-1", "G1-2", "G1-3", "G1-4"];
const NOMS = ["Puissance d’une puissance", "Puissances : toutes les règles", "Multiplier, diviser des racines carrées", "Racines carrées : √50 = 5√2", "Distance entre deux nombres",
  "Intervalle autour d’un centre", "Équations : solution en fraction", "Équations : 𝑥 au dénominateur", "Inéquations", "Une formule, une inconnue",
  "Identités remarquables avec 5𝑥, 7𝑥…", "Réduire avec des fractions", "Deux évolutions successives", "Évolution réciproque", "Retrouver la valeur de départ", "Pourcentage d’un pourcentage",
  "Développer avec des racines carrées", "𝑥² = a : solutions avec une racine carrée", "Fractions + et − : 𝑥 au dénominateur", "Coordonnées d’un milieu, d’un vecteur", "Vecteurs : somme, × k, déterminant",
  "Distance et norme dans un repère", "Coefficient directeur et ordonnée à l’origine"]; // (lot « les mots des programmes » : « Pente et ordonnée à l’origine »)
const LONGUEURS = {"X8-1": 7, "X8-2": 6, "X9-1": 7, "X9-2": 7, "R7-1": 6, "R7-2": 6, "E2-1": 6, "E2-2": 6, "E2-3": 6, "E2-4": 6, "L3-1": 7, "L3-2": 6,
  "P6-1": 7, "P6-2": 6, "P6-3": 6, "P6-4": 6,
  "X9-3": 6, "E2-5": 6, "L3-3": 6, "G1-1": 6, "G1-2": 7, "G1-3": 7, "G1-4": 7};
const TOURS = [6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 2, 6, 4, 6, 5, 6, 6, 6, 6, 6];
// (La touche « − » : là où une réponse peut être négative.)
const SIGNEES = ["X8-1", "X8-2", "R7-1", "R7-2", "E2-1", "E2-2", "E2-3", "L3-1", "P6-1", "X9-3", "E2-5", "L3-3", "G1-1", "G1-2", "G1-3", "G1-4"]; // (lot « J’écris bloqués » : la distance aussi)
const fiche = id => CORE.MODULES.find(m => m.id === id);
// (Le journal, quand le texte entier dépasse : le repère serré, comme defi_calcul_mon_parcours.js.)
const serre = t => String(t).replace(/\((−?[\d□k]+)[ \u00a0]; (−?[\d□k]+)\)/g, "($1;$2)").replace(/, /g, ",").replace(/[ \u00a0]; /g, ";").replace(/[ \u00a0]: /g, ":");
const cleReponse = c => JSON.stringify(c.attendus || c.reponse);
const reponsesDe = c => (Array.isArray(c.attendus) ? c.attendus : Array.isArray(c.reponse) ? c.reponse : [c.reponse]);
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g}));
  return DEJA.get(k);
};
function tous(cle, n = 40) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  niveau.imposes.forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}
// Les nombres écrits dans un énoncé (les exposants à part).
const nombres = texte => (espaces(texte).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, " ").replace(/(\d) (?=\d{3}\b)/g, "$1").match(/\d+(?:,\d+)?/g) || [])
  .map(x => Number(x.replace(",", ".")));
// (La case du sens garde un code, 1 à 4 : ce n'est pas un nombre du calcul.)
const nombresCherches = c => reponsesDe(c).filter((r, i) => !CORE.caseDeSens(c.texte, i));

// ------------------------------------------------------------- la carte

test("« La seconde » : sept lignes, vingt-trois étoiles, palier 10 ; la version 26", () => {
  assert.deepEqual(CORE.LIGNES[10].map(([nom]) => espaces(nom)),
    ["Puissances", "Racines carrées", "Distances et intervalles", "Dans un repère", "Équations et inéquations", "Calcul littéral", "Évolutions et pourcentages"]);
  assert.deepEqual(CORE.LIGNES[10].map(([, cles]) => [...cles]), [["X8-1", "X8-2"], ["X9-1", "X9-2", "X9-3"], ["R7-1", "R7-2"], ["G1-1", "G1-2", "G1-3", "G1-4"],
    ["E2-1", "E2-2", "E2-3", "E2-4", "E2-5"], ["L3-1", "L3-2", "L3-3"], ["P6-1", "P6-2", "P6-3", "P6-4"]]);
  assert.deepEqual(CORE.ORDRE.filter(c => !CORE.NEUVES_EM.includes(c) && !CORE.NEUVES_MO.includes(c) && !CORE.NEUVES_PB.includes(c)).slice(-47, -24) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */, ETOILES);
  ETOILES.forEach((cle, i) => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, 10, cle);
    assert.equal(espaces(CORE.nomCompetence(module.id, niveau.n)), NOMS[i], cle);
  });
  ["X8", "X9", "R7", "E2", "L3", "P6", "G1"].forEach(id => {
    assert.equal(fiche(id).enReserve || 0, 0, id);
    assert.ok(P.CODES.includes(id), id);
  });
  assert.equal(P.VERSION, 36);
  assert.equal(CORE.VERSION_CARTE, 36);
});

test("cachée sans réglage ; réglée à 10, « La seconde » a vingt-trois étoiles", () => {
  const carte = CORE.carte();
  const sans = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-10"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  const dix = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-10", palier: 10});
  const seconde = dix.etages.find(e => e.etage === 10);
  assert.equal(seconde.total, 23);
  assert.deepEqual(seconde.lignes.map(l => l.etoiles.length), [2, 3, 2, 4, 5, 3, 4]);
  assert.equal(P.SEUILS.seance.paliers, 11); // (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(P.SEUILS.seance.etagesMax, 11) /* (lot « la première ») */;
  // (Un réglage au-delà de la seconde ne montre rien de plus.)
  assert.ok(P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-10", palier: 12}).etages.every(e => e.etage <= 11)) /* (lot « la première » : 11 est la première, 12 n'existe pas) */;
});

test("la page : l'adresse de cache montée ; les copies du professeur identiques ; VERSION ; le serveur accepte l'étage 10", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(page, /defi_calcul\.css\?v=20261230-1/);
  assert.match(page, /id="touches-sens"/);
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
  assert.match(lire("_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-ma-classe-lot-a$/m);
  const applis = lire("_serveur/public/lib/applis.php");
  assert.match(applis, /\[11, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10\]/); /* (lot « la première ») */ // (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.match(applis, /'version_min' => 29/);
  assert.match(lire("_serveur/public/prof/index.php"), /\[10, "Ceinture noire, 1er dan · seconde", "Ceinture noire, 1er dan · seconde"\],/); /* (lot « la première » : la première, cachée, après) */ // (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
});

test("le tour des retours : figé pour les vingt-trois étoiles", () => {
  assert.deepEqual(ETOILES.map(cle => CORE.tourDeRetour(cle)), TOURS);
  ETOILES.forEach(cle => assert.equal(CORE.tourDeRetour(cle), CORE.tourDeRetourCalcule(cle), cle));
});

// ------------------------------------------------------------- les écritures

test("les textes : le 𝑥 rond, aucun « ^chiffre », jamais de barre oblique hors des fractions ; le journal : une deuxième table, 39 morceaux au plus", () => {
  assert.equal(P.MORCEAUX.length, 98);
  assert.equal(P.ECHAPPE, 99);
  assert.deepEqual([...P.MORCEAUX_2].slice(0, 48) /* (lot « la première » : trente-huit de plus au bout) */, ["", "|", "⟺", "⩽", "⩾", ">", "[", "]", "∈", "puis", "pour", "revenir", "U", "R", "I", "A", "b", "h", "v", "d", "t", "P", "ℓ", "≈", "Arrondi", "au", "l’unité", "dixième", "centième", "petit", "multiple", "commun",
    "B", "M", "AB", "milieu", "u⃗", "v⃗", "AB⃗", "k", "colinéaires", "det", "pente", "p", "passe", "par", "𝑦", "‖"]); // (lot « la seconde complète » : les mots du repère) // (lot « les manques du collège » : arrondir, le plus petit multiple commun)
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    assert.doesNotMatch(c.texte, /\^\d/, c.texte);
    assert.doesNotMatch(c.texte, /[a-wyz]\d|\dx\b|(^|[^A-Za-zé])x(?![a-z])/, `${c.texte} : le 𝑥 rond`);
    if (!["X8-2", "E2-1", "E2-2", "L3-2", "L3-3"].includes(cle)) assert.doesNotMatch(c.texte, /\//, c.texte);
    const m = P.enMorceaux(c.texte);
    assert.ok(m, `${c.texte} : un mot hors des deux tables`);
    // (« Une formule » : le texte entier dépasse ; le journal garde la fin,
    // « A = 27, ℓ = 9 ; L = □ », sans la formule.)
    if (m.length > 39) {
      // (Lot « la seconde complète » : un repère trop long s'écrit serré au
      // journal, « A(−4;9),B(−2;7);milieu de [AB]:(□;□) ».)
      if (c.module === "G1") assert.ok(P.enMorceaux(serre(c.texte)).length <= 39, `${c.texte} : serré`);
      else {
        assert.equal(cle, "E2-4", `${c.texte} : ${m.length}`);
        assert.ok(P.enMorceaux(espaces(c.texte).replace(/^[^;]+ ; /, "")).length <= 39, c.texte);
      }
    }
  }));
});

test("la case du sens : les quatre touches, seulement dans « Inéquations » ; jamais un signe à taper", () => {
  assert.deepEqual([...CORE.SENS_DE_CASE], ["", "<", "⩽", ">", "⩾", "="]); // (lot « les manques du collège » : « = » pour comparer)
  ETOILES.forEach(cle => tous(cle, 4).forEach(c => {
    assert.equal(CORE.avecCaseDeSens(c.texte), cle === "E2-3", c.texte);
    if (cle !== "E2-3") return;
    assert.equal(CORE.caseDeSens(c.texte, 0), true, c.texte);
    assert.equal(CORE.caseDeSens(c.texte, 1), false, c.texte);
    assert.equal(CORE.caseSignee(c.texte, 0), false, c.texte);
    assert.ok([1, 2, 3, 4].includes(c.attendus[0]), c.texte);
    // (La réponse garde le code ; relue, elle écrit le signe.)
    const lisible = espaces(CORE.reponseLisible(c, CORE.ecrireReponse(c, c.reponse)));
    assert.match(lisible, /^𝑥 [<⩽>⩾] −?\d/u, `${c.texte} : ${lisible}`);
  }));
  // (Sur 200 « Je tente » : les quatre sens ; dans chacun, un sens retourné
  // par un coefficient négatif.)
  const sens = new Set();
  for (let g = 1; g <= 200; g += 1) {
    const t = tenter("E2-3", g);
    t.forEach(c => sens.add(c.attendus[0]));
    assert.ok(t.some(c => c.forme === "iq-neg"), `E2-3 #${g}`);
  }
  assert.deepEqual([...sens].sort(), [1, 2, 3, 4]);
});

// ------------------------------------------------------------- le hasard

// Les sortes de moins de 30 calculs : de tête, la conception n'en donne pas
// plus (des racines qui tombent juste, des retours qui tombent juste).
const PAUVRES = {
  "X9-1": {"rm-carre": 23, "rm-prod": 18, "rm-abs": 10, "rm-quot": 27}, // (relecture Fable S11 : diviseur √2 √3 √5 √6 √7 √10, dividende ≤ 200) (lot « racines de tête », 16/12 : le produit jusqu'à 12, 144 sous la racine)
  "X9-2": {"sc-petit": 15, "sc-grand": 11, "sc-somme": 18, "sc-envers": 28}, // (lot « racines de tête », 16/12, planche validée par Gwenaël : petit carré ≤ 100, grand carré ≤ 200 avec 2, 3 ou 5 sous la racine, deux racines ≤ 80 chacune)
  "E2-2": {"lb-dec": 23},
  "L3-1": {"id-diff": 21, "id-envers": 19},
  "P6-1": {"evo-zero": 12},
  "P6-2": {"rv-hausse": 4, "rv-baisse": 6}, // (relecture Fable S7 : six paires ; les deux des leçons ne sont pas tirées)
  "E2-5": {"ra-seul": 15}, // (𝑥² = a, a sous 80 avec un carré à sortir : peu de nombres)
  "G1-2": {"vs-nul": 25} // (le déterminant nul : rare)
};
// (Deux sortes seulement : trois fois chacune.)
const FOIS = {"P6-2": 3, "P6-4": 3};
// (Les sortes « rares » : une fois au plus, et dans plus d'une série sur deux.)
test("2 000 « Je tente » par étoile : chaque sorte deux fois (trois s’il n’y en a que deux), chaque modèle, rien de pareil ; le tableau de la notice", () => {
  const lignes = [];
  part(ETOILES).forEach(cle => {
    const sortes = CORE.sortesTentative(cle);
    const cible = CORE.cibleTentative(cle).axes;
    const parModele = new Map();
    const parSorte = new Map();
    let rareVu = 0;
    for (let g = 1; g <= SERIES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, LONGUEURS[cle], `${cle} #${g}`);
      sortes.forEach(s => {
        const n = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).length;
        if (s.rare) { assert.ok(n <= 1, `${cle} #${g} : « ${s.nom} » ${n} fois`); rareVu += n; } else assert.equal(n, FOIS[cle] || 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
      });
      const axes = new Set(t.flatMap(c => CORE.axesTentative(cle, c)));
      cible.forEach(a => assert.ok(axes.has(a), `${cle} #${g} : ${a}`));
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : deux fois le même calcul`);
      // (Règle 3. Exception : « Revenir au départ » — sept paires qui
      // tombent juste ; une réponse revient parfois, jamais dans la même
      // sorte : « hausse de 150 % → baisse de 60 % » et « baisse de 37,5 %
      // → hausse de 60 % ».)
      if (cle !== "P6-2") assert.equal(new Set(t.map(cleReponse)).size, t.length, `${cle} #${g} : deux fois la même réponse (règle 3)`);
      else sortes.forEach(s => { const r = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).map(cleReponse); assert.equal(new Set(r).size, r.length, `${cle} #${g}`); });
      // (Règle 4 : jamais 0 en réponse seule — sauf « le retour à 0 » des
      // deux évolutions, qui est la sorte ; pas deux 1.)
      assert.ok(t.filter(c => c.reponse === 1 || c.reponse === -1).length <= 1, `${cle} #${g} : deux 1`);
      t.forEach(c => {
        if (!Array.isArray(c.attendus) && c.forme !== "evo-zero" && c.forme !== "vs-nul") assert.notEqual(c.reponse, 0, `${cle} : ${c.texte}`);
        const sorte = sortes.find(s => s.n === CORE.sorteDeTentative(cle, c));
        const k = `${sorte.nom}|${(c.donnees && c.donnees.modele) || "—"}`;
        if (!parModele.has(k)) parModele.set(k, {fois: 0, series: new Set(), exemples: []});
        const m = parModele.get(k);
        m.fois += 1;
        m.series.add(g);
        if (m.exemples.length < 3 && !m.exemples.includes(espaces(c.texte))) m.exemples.push(espaces(c.texte));
        if (!parSorte.has(c.forme)) parSorte.set(c.forme, new Set());
        parSorte.get(c.forme).add(c.texte);
      });
    }
    if (sortes.some(s => s.rare)) assert.ok(rareVu > SERIES / 2, `${cle} : le rare sort (${rareVu})`);
    parModele.forEach((m, k) => assert.ok(m.series.size >= SERIES * 0.05, `${cle} « ${k} » : ${m.series.size} séries`));
    parSorte.forEach((textes, forme) => {
      const pauvre = (PAUVRES[cle] || {})[forme];
      assert.ok(textes.size >= (pauvre || 30), `${cle} ${forme} : ${textes.size} calculs`);
    });
    lignes.push(`\n${cle} (${espaces(NOMS[ETOILES.indexOf(cle)])}) — ${SERIES} « Je tente »`);
    [...parModele].sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([k, m]) => {
      const [sorte, modele] = k.split("|");
      lignes.push(`| ${sorte} | ${modele} | ${m.fois} | ${m.exemples.join(" · ")} |`);
    });
  });
  if (process.env.TABLEAU) console.log(lignes.join("\n"));
});

test("chaque calcul : juste (vérificateur indépendant), rien qui se devine, l'erreur typique donne un autre nombre", () => {
  let n = 0;
  ETOILES.forEach(cle => {
    tous(cle, 40).forEach(c => {
      const v = verifier(c);
      assert.ok(v.ok, `${cle} : ${c.texte} → ${cleReponse(c)} (${v.detail})`);
      n += 1;
      // (« 2 + 3/𝑥 » : l'exemple de « On te montre » seulement, jamais tiré — relecture Fable S1.)
      if (c.forme === "lb-nombre" && /^\d+ [+−] \d+\/𝑥 = /u.test(c.texte)) return;
      const reponses = nombresCherches(c);
      // (Règle 3. Exception : « √((−5)²) » — 5 est écrit, la sorte
      // demande d'en voir le signe.)
      if (c.forme !== "rm-abs") {
        const gauche = espaces(c.texte).replace(/ = □.*$| ⟺ 𝑥 □ □$| ; 𝑥 = □.*$| ; taux global : □ %$| ; [A-Za-zℓ] = □$/u, "").replace(/, pour revenir.*$/, "");
        const ecrits = nombres(gauche);
        // (Relecture Fable S1 : dans « 2 + 3/(𝑥 + 1) = (□𝑥 □)/(𝑥 + 1) », la
        // première case recopie le nombre, comme les identités de la 3e ; la
        // deuxième se calcule.)
        (c.forme === "lb-nombre" ? reponses.slice(1) : reponses).forEach(r => assert.ok(!ecrits.some(x => CORE.memeNombre(x, Math.abs(r))),
          `${cle} : ${c.texte} → ${r} se lit dans l'énoncé`));
      }
      // (Règle 8 : chaque erreur typique notée donne un autre nombre.)
      Object.entries(c.donnees || {}).forEach(([k, x]) => {
        if (["modele", "rare", "a", "b", "x", "r", "q"].includes(k)) return;
        if (typeof x === "number" && x !== -1 && x !== -999 && x !== -999999 && reponsesDe(c).length === 1) assert.ok(!CORE.memeNombre(x, c.reponse), `${cle} : ${c.texte}, ${k} = la réponse`);
        const range = l => (c.cases && c.cases.ordre === "libre" ? [...l].sort((u, w) => u - w) : l);
        if (Array.isArray(x) && Array.isArray(c.attendus) && x.length === c.attendus.length) assert.ok(!range(x).every((y, i) => CORE.memeNombre(y, range(c.attendus)[i])), `${cle} : ${c.texte}, ${k} = la réponse`);
      });
    });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(c).ok, c.texte));
  });
  assert.ok(n > 3500, `${n} calculs`);
  // (Il refuse ce qui est faux : 1√27, 3√8, −6, la mauvaise distance, le
  // sens oublié, le taux ajouté, le retour égal à l'aller.)
  const v = (texte, r) => verifier(Array.isArray(r) ? {texte, reponse: r, attendus: r} : {texte, reponse: r}).ok;
  assert.equal(v("√72 = □√□", [6, 2]), true);
  assert.equal(v("√72 = □√□", [3, 8]), false);
  assert.equal(v("√27 = □√□", [1, 27]), false);
  assert.equal(v("√12 × √3 = □", -6), false);
  assert.equal(v("|10 − (−3)| = □", 7), false);
  assert.equal(v("|𝑥 + 8| = 7 ; 𝑥 = □ ou 𝑥 = □", [1, 15]), false);
  assert.equal(v("|𝑥 − 3| ⩽ 2 ⟺ 𝑥 ∈ [□ ; □]", [-5, -1]), false);
  assert.equal(v("𝑥 ∈ [−6 ; 10] ⟺ |𝑥 − □| ⩽ □", [-2, 8]), false);
  assert.equal(v("5 − 3𝑥 > −22 ⟺ 𝑥 □ □", [1, 9]), true);
  assert.equal(v("5 − 3𝑥 > −22 ⟺ 𝑥 □ □", [3, 9]), false);
  assert.equal(v("P = 2(L + ℓ) ; P = 36, ℓ = 4 ; L = □", 32), false);
  assert.equal(v("−20 % puis +20 % ; taux global : □ %", 0), false);
  assert.equal(v("Hausse de 25 %, pour revenir : baisse de □ %", 25), false);
  assert.equal(v("□ augmenté de 30 % = 442", 312), false);
  assert.equal(v("75 % de 20 % = □ %", 15), true);
});

test("la couverture : les cas de signes dans chaque « Je tente »", seul(3, () => {
  for (let g = 1; g <= 200; g += 1) {
    // Distance : des signes contraires, deux négatifs, l'équation.
    const r71 = tenter("R7-1", g);
    ["dist-contraires", "dist-negatifs", "dist-equation"].forEach(f => assert.equal(r71.filter(c => c.forme === f).length, 2, `R7-1 #${g} : ${f}`));
    // Intervalle : un centre positif, un négatif, à l'envers.
    const r72 = tenter("R7-2", g);
    assert.ok(r72.some(c => /\|𝑥 − \d/u.test(espaces(c.texte))) && r72.some(c => /\|𝑥 \+ \d/u.test(espaces(c.texte))), `R7-2 #${g}`);
    // 𝑥 des deux côtés : des solutions des deux signes.
    const e21 = tenter("E2-1", g);
    assert.ok(e21.some(c => c.reponse > 0) && e21.some(c => c.reponse < 0), `E2-1 #${g} : les deux signes`);
    // Deux évolutions : une hausse et une baisse dans « une de chaque ».
    tenter("P6-1", g).filter(c => c.forme === "evo-mixte").forEach(c => assert.match(espaces(c.texte), /^[+−]\d+(,\d+)? % puis [+−]/u, c.texte));
    // Revenir au départ : trois hausses, trois baisses.
    const p62 = tenter("P6-2", g);
    assert.equal(p62.filter(c => /^Hausse/.test(c.texte)).length, 3, `P6-2 #${g}`);
  }
  // (La touche « , » : là où une réponse peut être décimale — 37,5 dans
  // « Revenir au départ ».)
  ETOILES.forEach(cle => tous(cle).forEach(c => {
    if (/□\/□/.test(c.texte)) return;
    if (reponsesDe(c).some(x => !Number.isInteger(x))) assert.equal(CORE.niveauDe(cle).niveau.virgule, true, `${cle} : ${c.texte}, la virgule`);
  }));
  // (La touche « − » : là où une réponse peut être négative.)
  ETOILES.forEach(cle => tous(cle, 4).forEach(c => assert.equal(CORE.signeDuTexte(c.module, c.texte, c.niveau), SIGNEES.includes(cle), `${cle} : ${c.texte}`)));
}));

test("de tête : les puissances et les racines restent petites", () => {
  ["X8-1", "X8-2"].forEach(cle => tous(cle).forEach(c => reponsesDe(c).forEach(r => assert.ok(Math.abs(r) <= 1000, `${c.texte} → ${r}`))));
  tous("X9-1").forEach(c => assert.ok(c.reponse > 0 && c.reponse <= 150, c.texte));
  tous("X9-2").forEach(c => nombres(c.texte).concat(reponsesDe(c)).forEach(x => assert.ok(x <= 300, c.texte)));
  tous("P6-1").forEach(c => assert.ok(Number.isInteger(c.reponse), c.texte));
});

test("la variété : le calcul le plus fréquent, et deux « Je tente » de suite", seul(1, () => {
  // (Règle 38. Exceptions : les sortes que le « de tête » rend petites —
  // les racines, « Revenir au départ » (sept paires), dites dans la notice.)
  const plafonds = {"X9-1": 40, "X9-2": 60, "X8-2": 40, "P6-2": 200, "E2-5": 40}; // (lot « racines de tête », 16/12 : « Sortir un carré » n'a plus que douze grands carrés) // (« Revenir au départ » : six paires, une par calcul — chacune dans chaque « Je tente », seul le sens change, comme une étoile par cœur ; relecture Fable S7) // (« 𝑥² = a » : seize nombres sous 100 avec un carré à sortir) // (relecture Fable S7 : six paires, 60/37,5 retirée) (« Les règles ensemble » : (1/q)⁻ⁿ, peu de réponses entières)
  const suites = {"X9-1": 0.18, "X9-2": 0.24, "E2-5": 0.08, "L3-1": 0.08, "P6-2": 1};
  ETOILES.forEach(cle => {
    const vus = new Map();
    let partages = 0;
    for (let g = 1; g <= 200; g += 1) {
      const t = tenter(cle, g);
      t.forEach(c => vus.set(c.texte, (vus.get(c.texte) || 0) + 1));
      if (g > 1) {
        const avant = new Set(tenter(cle, g - 1).map(c => c.texte));
        if (t.filter(c => avant.has(c.texte)).length > 1) partages += 1;
      }
    }
    const [texte, n] = [...vus].sort((x, y) => y[1] - x[1])[0];
    assert.ok(n <= (plafonds[cle] || 33), `${cle} : « ${espaces(texte)} » dans ${n} « Je tente » sur 200`);
    assert.ok(partages <= 199 * (suites[cle] || 0.06), `${cle} : ${partages} paires de suite`);
  });
}));

// ------------------------------------------------------------- les aides

const textesDe = svg => (svg.match(/>([^<>]+)</g) || []).map(t => espaces(t.slice(1, -1)).trim()).filter(Boolean);
test("les aides : ce qui est cherché en « ? », la correction écrit tout, jamais de barre oblique, des croix sur les droites", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const f = fiche(c.module);
    const aide = f.aide(c);
    assert.ok(aide, `${c.texte} : une aide`);
    const svg = AIDES.dessinerImage(aide);
    assert.ok(svg.startsWith("<svg"), c.texte);
    // (Lot « les dernières aides », planche 28 : a² − b², la formule en
    // grand, sans « ? » — on cherche dans les cases du calcul.)
    if (c.forme !== "id-diff") assert.ok(textesDe(svg).some(t => /[?□]/.test(t)), `${c.texte} : ce qui est cherché`);
    assert.ok(!/\d\s*\/\s*\d/.test(textesDe(svg).join(" ")), `${c.texte} : une barre oblique dans le dessin (${textesDe(svg).join(" | ")})`);
    assert.match(svg, /aria-label="[^"]{10,}"/, `${c.texte} : se lit au lecteur d'écran`);
    // (Gwenaël, 09/12 : des croix, jamais de gros points, sur les droites.)
    if (c.module === "R7") assert.doesNotMatch(svg, /<circle/, `${c.texte} : un point sur la droite`);
    const fin = AIDES.dessinerImage(f.image(c));
    assert.ok(!/\?/.test(textesDe(fin).filter(t => !/[A-Za-zé]{3,}/.test(t)).join(" ")), `${c.texte} : la correction écrit tout (${textesDe(fin).join(" | ")})`);
    assert.ok(f.phrase(c).length > 20, `${c.texte} : la phrase`);
  }));
});

test("règle 40 : l'aide ne donne pas la réponse", () => {
  ETOILES.forEach(cle => tous(cle, 10).forEach(c => {
    const vus = textesDe(AIDES.dessinerImage(fiche(c.module).aide(c)));
    const tout = ` ${vus.join(" | ")} `;
    const ecrits = nombres(c.texte);
    if (!Array.isArray(c.attendus) && !c.ecrite) {
      const ecrit = espaces(CORE.formaterNombre(c.reponse)).replace("-", "−");
      if (ecrits.some(x => CORE.memeNombre(x, Math.abs(c.reponse)))) return;
      if (Math.abs(c.reponse) === 2 && (/²/.test(c.texte) || c.forme === "ri-produit")) return; // (« a² − b² » : l’exposant 2 écrit dans l’aide)
      assert.ok(!vus.includes(ecrit) && !new RegExp(`= ${ecrit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |\\|)`).test(tout),
        `${cle} : ${c.texte} → ${ecrit} dans l'aide (${vus.join(" | ")})`);
    }
  }));
});

// ------------------------------------------------------------- J'apprends

const PHRASES_MONTRE = {
      "X8-1": "4 paquets de 3 facteurs 2 : 4 × 3.",
      "X8-2": "Au numérateur, j’ajoute les exposants : 5 + (−2). Puis je divise : j’enlève 4.",
      "X9-1": "√3 × √12 = √(3 × 12) : une seule racine.",
      "X9-2": "Le plus grand carré qui divise 72 : 36.",
      "R7-1": "De −3 à 5 sur la droite : je passe par 0.",
      "R7-2": "Le centre 3, le rayon 2 : de 3 − 2 à 3 + 2.",
      "E2-1": "Plus de 𝑥 à gauche : j’enlève 2𝑥 des deux côtés, puis j’ajoute 1.",
      "E2-2": "12 divisé par la boîte fait 3 : 3 × la boîte = 12.",
      "E2-3": "Comme une équation : ÷ (−3). Je divise par un négatif : le sens se retourne.",
      "E2-4": "Je remplace : 30 = 2(9 + ℓ).",
      "L3-1": "Le tableau à quatre cases : 3𝑥 × (−2), deux fois.",
      "L3-2": "𝑥 en 12 parts : 3 parts plus 2 parts.",
      "P6-1": "Je pars de 100 : × 1,2, puis × 0,8.",
      "P6-2": "Le départ en 4 parts ; +25 %, il y en a 5 : pour revenir, j’enlève 1 part sur 5.",
      "P6-3": "Le départ en 5 parts ; +20 %, il y en a 6, qui font 72.",
      "P6-4": "Sur 100 cases : 40 en orange clair. 20 % de ces 40 cases ?",
      "X9-3": "Quatre cases, quatre produits : 1, √3, √3 et 3.",
      "E2-5": "12 n’est pas un carré : je sors le plus grand carré, 12 = 4 × 3.",
      "L3-3": "Tout sur 𝑥 : 2 = 2𝑥/𝑥.",
      "G1-1": "La moyenne des abscisses, puis celle des ordonnées.",
      "G1-2": "Coordonnée par coordonnée : 3 × 2 − 1.",
      "G1-3": "Ce qui avance, ce qui monte, puis Pythagore.",
      "G1-4": "Ce qui monte divisé par ce qui avance."
};
test("J'apprends : « On te montre » à une case (règle 34), un dessin par étape, un bilan court ; les exemples ne reviennent pas", () => {
  const montres = {"X8-1": "(2³)⁴ = 2^□", "X8-2": "(3⁵ × 3⁻²)/3⁴ = 3^□", "X9-1": "√3 × √12 = □", "X9-2": "√72 = □√2", "R7-1": "|−3 − 5| = □",
    "R7-2": "|𝑥 − 3| ⩽ 2 ⟺ 𝑥 ∈ [□ ; 5]", "E2-1": "5𝑥 − 1 = 2𝑥 + 3 ; 𝑥 = □/3", "E2-2": "12/(𝑥 − 1) = 3 ; 𝑥 = □", "E2-3": "−3𝑥 > 12 ⟺ 𝑥 □ −4",
    "E2-4": "P = 2(L + ℓ) ; P = 30, L = 9 ; ℓ = □", "L3-1": "(3𝑥 − 2)² = 9𝑥² □𝑥 + 4", "L3-2": "𝑥/4 + 𝑥/6 = (□/12)𝑥", "P6-1": "+20 % puis −20 % ; taux global : □ %",
    "P6-2": "Hausse de 25 %, pour revenir : baisse de □ %", "P6-3": "□ augmenté de 20 % = 72", "P6-4": "20 % de 40 % = □ %",
    "X9-3": "(1 + √3)² = □ + 2√3", "E2-5": "𝑥² = 12 ; 𝑥 = −2√3 ou 𝑥 = □√3", "L3-3": "2 + 3/𝑥 = (2𝑥 □)/𝑥", "G1-1": "A(−4 ; 7), B(6 ; −3) ; milieu de [AB] : (□ ; 2)",
    "G1-2": "u⃗(2 ; −1), v⃗(1 ; 2) ; 3u⃗ − v⃗ : (□ ; −5)", "G1-3": "A(1 ; 2), B(4 ; 6) ; AB = □", "G1-4": "A(1 ; 2), B(3 ; 12) ; coefficient directeur de (AB) : m = □"};
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.equal(espaces(a.represente.texte), montres[cle], cle);
    // (La phrase verte de « On te montre » parle de CE calcul — la recette
    // d'écrans l'a trouvée écrite sur l'exemple de J'écris : épinglée.)
    assert.equal(espaces(a.represente.consigne), PHRASES_MONTRE[cle], `${cle} : la phrase de « On te montre »`);
    // (« Réduire avec des fractions » : le dénominateur commun écrit,
    // « (□/12)𝑥 » — la recette d'écrans l'a trouvé à deux cases, que la page
    // ne sait pas faire répondre dans « On te montre ».)
    assert.equal(CORE.nombreDeCases(a.represente.texte), 1, `${cle} : une case`);
    assert.equal(a.ecris.dessins.length, a.ecris.etapes.length + 1, `${cle} : un dessin par étape, puis le dessin fini`);
    assert.ok(a.bilan.length < 330, `${cle} : un bilan court (${a.bilan.length})`);
    const textes = [a.calculs.montre, a.calculs.ecris].map(c => espaces(c.texte));
    for (let g = 1; g <= 200; g += 1) assert.ok(!tenter(cle, g).some(c => textes.includes(espaces(c.texte))), `${cle} #${g}`);
    const e = CORE.ecrisTire(cle, {graine: 5});
    assert.ok(e && e.calcul.forme === a.calculs.ecris.forme, `${cle} : J'écris tiré`);
  });
});

test("J'écris de chaque calcul : une égalité sans mot, une case par ligne, les réponses trouvées", () => {
  let n = 0;
  ETOILES.forEach(cle => tous(cle, 20).forEach(c => {
    const e = CORE.ecrisDuCalcul(cle, c);
    assert.ok(e, `${cle} : ${c.texte} sans J'écris`);
    assert.doesNotMatch(espaces(e.consigne || "").replace(/𝑥/gu, ""), /[A-Za-zÀ-ÖØ-öø-ÿ]{4,}/, `${cle} : ${espaces(e.consigne)}`);
    // (Chaque nombre cherché : trouvé sur une ligne, ou écrit dans une ligne
    // — « √20 = □√5 » ; le signe d'une parenthèse de (3𝑥 − 5)(3𝑥 + 5) se
    // lit dans l'identité.)
    const trouves = e.etapes.map(s => Number(s.reponse)).filter(x => !Number.isNaN(x));
    const ecrits = [e.consigne || "", ...e.etapes.map(s => s.texte)].flatMap(nombres);
    nombresCherches(c).forEach(x => assert.ok(trouves.some(y => CORE.memeNombre(x, y)) || ecrits.some(y => CORE.memeNombre(x, y))
      || ((c.forme === "id-diff" || (c.module === "E2" && c.niveau === 5)) && trouves.some(y => CORE.memeNombre(Math.abs(x), y))) /* (lot « la seconde complète » : 𝑥 = −2√3 ou 𝑥 = 2√3, le − de la plus petite) */, `${cle} : ${c.texte}, ${x} trouvé (${trouves})`));
    e.etapes.forEach(s => {
      // (Une fraction « □/□ » : une réponse, deux cases.)
      assert.equal(CORE.nombreDeCases(s.texte), /□\/□/.test(s.texte) ? 2 : 1, `${cle} J'écris : ${espaces(s.texte)}`);
      n += 1;
    });
  }));
  assert.ok(n > 1000, `${n} lignes`);
});

test("les clés des calculs : stables ; une clé, un calcul", () => {
  ETOILES.forEach(cle => {
    const vus = new Map();
    tous(cle).forEach(c => {
      assert.match(c.cle, new RegExp(`^${cle}-[\\w-]+$`), c.cle);
      if (vus.has(c.cle)) assert.equal(vus.get(c.cle), c.texte, c.cle);
      vus.set(c.cle, c.texte);
    });
  });
});

test("plusieurs cases : la réponse écrite, relue juste ; dans les calculs ratés, le texte et la réponse relus comme à l'écran", seul(2, () => {
  ETOILES.forEach(cle => {
    for (let graine = 1; graine <= 100; graine += 1) {
      const serie = CORE.genererSerie(cle, {graine});
      assert.equal(new Set(serie.map(c => c.cle)).size, serie.length, `${cle} graine ${graine} : aucune répétition`);
      [...serie, ...CORE.genererTentative(cle, {graine})].forEach(c => {
        if (!CORE.enPlusieursCases(c)) return;
        const ecrite = CORE.reponseEcrite(c);
        assert.equal(ecrite.split("/").length, c.attendus.length, `${c.texte} : ${ecrite}`);
        assert.ok(CORE.estJuste(c, CORE.lireReponseDe(c, ecrite), ecrite), `${c.texte} : ${ecrite}`);
      });
    }
  });
  // (Le journal : chaque calcul de la seconde s'écrit et se relit ; « Une
  // formule » sans sa formule.)
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 6; g += 1) {
      CORE.genererTentative(cle, {graine: g * 7919}).forEach(c => {
        const p = P.noterRate(P.creerParcours(), {module: c.module, niveau: c.niveau, texte: c.texte, ecrit: "7", attendue: CORE.ecrireReponse(c, c.reponse), activite: 1},
          {aujourdhui: "2026-12-10", minute: 600});
        const [lu] = P.ratesDe(p.rates);
        const court = c.texte.replace(/^[^;]+[\u00a0 ]; /, "");
        assert.ok(lu, `${c.texte} : pas gardé`);
        assert.ok(lu.texte === c.texte || (cle === "E2-4" && lu.texte === court) || (c.module === "G1" && lu.texte === serre(c.texte)), `${c.texte} : relu « ${lu.texte} »`);
        assert.equal(lu.attendue, CORE.reponseLisible(c, CORE.ecrireReponse(c, c.reponse)), c.texte);
      });
    }
  });
  // (Deux solutions dans n'importe quel ordre ; le sens relu en signe.)
  const r71 = tous("R7-1").find(c => c.forme === "dist-equation");
  const [x1, x2] = r71.attendus;
  assert.ok(CORE.estJuste(r71, [x2, x1], `${x2}/${x1}`));
  const e23 = tous("E2-3")[0];
  const p = P.noterRate(P.creerParcours(), {module: e23.module, niveau: e23.niveau, texte: e23.texte, ecrit: `1/${e23.attendus[1] + 1}`, attendue: CORE.ecrireReponse(e23, e23.reponse), activite: 1},
    {aujourdhui: "2026-12-10", minute: 600});
  assert.match(espaces(P.ratesDe(p.rates)[0].attendue), /^𝑥 [<⩽>⩾] −?\d/u);
}));
