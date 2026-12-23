// Défi calcul — lot V2 « les étoiles coupées » (30/11/2026, choix de Gwenaël
// du 29/11 au soir : d'accord avec les 17 points). Ce que le test garde :
//  - la carte : 169 étoiles (151 avant), dix-huit neuves au bout de leur
//    module (les identifiants ne bougent pas), chacune juste après l'étoile
//    d'où elle vient ; onze étoiles gardent leur clé et changent de contenu ;
//  - chaque étoile a ses faits (par cœur) ou ses calculs, ses clés uniques ;
//  - les bases des tables (Table de 2… Table de 10) : pas de leçon ici,
//    J'apprends ouvre Défi tables ; « Table de 10 » a 5 calculs à « Je tente » ;
//  - la progression passe en version 17 : une version 16 se relit sans rien
//    perdre, les places des étoiles neuves repartent vides, la sorte gardée
//    dans `x` des étoiles changées s'efface ; un élève qui tenait « Tables de
//    2 à 5 » la garde ;
//  - une étoile neuve ne ferme jamais une étoile d'avant de sa ligne.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
// (Lot 5e-A, version 19 : neuf étages — `ceintures`, `paliers` et `quarts` ont
// neuf places ; une copie d'avant en a six, complétées de vides à la relecture.)
const neufPlaces = (champ, v) => (["ceintures", "paliers", "quarts"].includes(champ) && Array.isArray(v) && v.length >= 6 && v.length < 11 ? [...v, ...Array(11 - v.length).fill(champ === "quarts" ? 0 : null)] : v); // (lot CP « Jusqu’à 20 » : dix places, la seconde ; lot « la première » : onze)
const CARTE = CORE.carte();
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const V16 = JSON.parse(lire("../_serveur/tests/parcours-version-16-defi-calcul.json"));
const JOUR = "2026-12-01";
const copie = x => JSON.parse(JSON.stringify(x));
const de = cle => { const [module, niveau] = cle.split("-"); return {module, niveau: Number(niveau)}; };
const justes = cle => Array.from({length: P.calculsDeTentative(CARTE, de(cle).module, de(cle).niveau)}, () => ({juste: true, ms: 1500}));
const tenter = (p, cle, jour = JOUR) => P.appliquerTentative(p, Object.assign(de(cle), {reponses: justes(cle)}), {aujourdhui: jour, carte: CARTE});

const NEUVES = ["A1-4", "A1-5", "A1-6", "A1-7", "A1-8", "M1-10", "M1-11", "M1-12", "M1-13",
  "M4-3", "M4-4", "M4-5", "M4-6", "M4-7", "M4-8", "M5-2", "F1-4", "P1-4"];
const CHANGEES = ["A1-1", "A1-2", "M1-1", "M1-2", "M1-5", "M1-6", "M4-1", "M4-2", "M5-1", "F1-1", "P1-1"];
const BASES = {"M4-3": 2, "M4-4": 5, "M4-5": 3, "M4-6": 4, "M4-7": 6, "M4-8": 10};

test("la carte : 169 étoiles, les dix-huit neuves au bout de leur module, chacune juste après l'étoile d'où elle vient", () => {
  assert.equal(CORE.ORDRE.length, 364) /* (lot « Décimaux : un peu de tout » : D14-3) */; // (lot « la première », C : sept de plus) // (lot CP « Jusqu'à 20 » : A1-9) // (lot « compléter le cycle 4 » : trois de plus) // (lot 4e-B1 : huit de plus) // (lot 4e-A2 : sept de plus) // (lot 4e-A1 : cinq de plus) // (lot 5e-C1 : cinq de plus ; lot 5e-B2 : cinq de plus ; lot 5e-B1 : huit de plus ; lot 5e-A2 : six relatifs) // (lot 5e-C2b : trois de plus) // (lot 3e-A : sept de plus) // (lot 3e-B : treize de plus) // (lot « ajouts de la 3e » : quatre de plus) // (lot « les manques du collège » : dix de plus) // (lot « la première » : neuf de plus)
  assert.deepEqual([...CORE.NEUVES_V2], NEUVES);
  assert.equal(new Set(CORE.ORDRE).size, 364) /* (lot « Décimaux : un peu de tout » : D14-3) */; // (lot « la première », C : sept de plus) // (lot CP « Jusqu’à 20 » : A1-9) // (lot « compléter le cycle 4 ») (lot 4e-A1) (lot 4e-A2) (lot 4e-B1) // (lot 3e-A : sept de plus) // (lot 3e-B : treize de plus) // (lot « ajouts de la 3e » : quatre de plus) // (lot « les manques du collège » : dix de plus) // (lot « la première » : neuf de plus)
  assert.deepEqual([P.NIVEAUX.A1, P.NIVEAUX.M1, P.NIVEAUX.M4, P.NIVEAUX.M5, P.NIVEAUX.F1, P.NIVEAUX.P1], [9, 14, 10, 2, 4, 4]); // (lot 5e-A : M4-9, réservé) (lot CP « Jusqu’à 20 » : A1-9)
  // Les identifiants ne bougent pas : les niveaux neufs sont après ceux d'avant.
  const avant = {A1: 3, M1: 9, M4: 2, M5: 1, F1: 3, P1: 1};
  NEUVES.forEach(cle => assert.ok(de(cle).niveau > avant[de(cle).module], `${cle} : après les niveaux d'avant`));
  // Sur la carte : chacune juste après son étoile d'avant, dans la même ligne.
  const rang = cle => CORE.ORDRE.indexOf(cle);
  [["A1-1", "A1-4"], ["A1-4", "A1-5"], ["A1-5", "A1-6"], ["M1-1", "A1-7"] /* (lot CP « Jusqu’à 20 » : « Doubles jusqu’à 10 » entre A1-2 et A1-7) */, ["A1-7", "A1-8"], ["M1-2", "M1-10"], ["M1-5", "M1-11"], ["M1-11", "M1-12"],
    ["M1-6", "M1-13"], ["M4-6", "M4-1"], ["M2-3" /* (lot « les étoiles qui manquent » : × 10 juste avant) */, "M4-2"], ["M5-1", "M5-2"], ["F1-1", "F1-4"], ["P1-1", "P1-4"]]
    .forEach(([a, b]) => assert.equal(rang(b), rang(a) + 1, `${b} juste après ${a}`));
  const ligneDe = cle => CARTE.lignes.find(l => l.cles.includes(cle));
  NEUVES.forEach(cle => assert.ok(ligneDe(cle), `${cle} : dans une ligne`));
  assert.deepEqual(ligneDe("M4-3").cles, ["M4-3", "M4-4", "M4-5", "M4-6", "M4-1", "M4-7", "M4-8", "M2-3", "M4-2", "M8-1"]);
  // Chaque étoile a un nom différent.
  const noms = CORE.ORDRE.map(cle => CORE.nomCompetence(de(cle).module, de(cle).niveau));
  assert.equal(new Set(noms).size, noms.length);
});

test("chaque étoile a ses calculs, sans clé en double ; les faits par cœur de « Je tente », chacun une fois", () => {
  [...NEUVES, ...CHANGEES].forEach(cle => {
    const vus = new Map();
    for (let g = 1; g <= 30; g += 1) CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25}).forEach(c => {
      assert.equal(c.module, de(cle).module, cle);
      assert.equal(c.niveau, de(cle).niveau, `${cle} : ${c.texte}`);
      assert.ok(c.cle.startsWith(`${cle}-`), `${cle} : la clé ${c.cle}`);
      if (vus.has(c.cle)) assert.equal(vus.get(c.cle), c.texte, `${c.cle} : une clé, un calcul`);
      vus.set(c.cle, c.texte);
    });
    assert.ok(vus.size >= 5, `${cle} : ${vus.size} calculs`);
    const cible = CORE.cibleTentative(cle);
    for (let g = 1; g <= 20; g += 1) {
      const t = CORE.genererTentative(cle, {graine: g * 2654435761 >>> 0});
      assert.equal(t.length, CORE.tailleTentative(cle), cle);
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} : deux fois le même calcul`);
      if (cible.faits && cible.faits.length) {
        const faits = t.map(c => CORE.faitDeTentative(cle, c)[0]);
        assert.deepEqual([...new Set(faits)].sort(), cible.faits.slice().sort(), `${cle} : chaque fait une fois`);
      }
    }
  });
});

// (Lot « J'apprends des tables », 07/12/2026 : leur J'apprends se fait ici,
// comme les autres — avant, il ouvrait Défi tables dans un autre onglet. Voir
// defi-calcul-lot-japprends-tables.test.mjs.)
test("les bases des tables : leur J'apprends et leur carte ici ; « Table de 10 » se tente sur 5 calculs", () => {
  Object.entries(BASES).forEach(([cle, table]) => {
    const {niveau} = CORE.niveauDe(cle);
    assert.ok(niveau.apprends, cle);
    assert.equal(niveau.defiTables, undefined, cle);
    assert.equal(niveau.type, "F", cle);
    assert.ok(CORE.carteParCoeur(cle), `${cle} : sa carte (table de ${table})`);
    CORE.genererSerie(cle, {graine: 3, total: 20}).forEach(c => assert.equal(c.forme, "produit", c.texte));
  });
  assert.equal(P.calculsDeTentative(CARTE, "M4", 8), 5, "Table de 10 : 5 calculs (6 × 10 … 10 × 10)");
  assert.equal(CORE.tailleTentative("M4-8"), 5);
  // × 0 : dans « Table de 2 » seulement.
  const zeros = cle => CORE.genererSerie(cle, {graine: 5, total: 20}).filter(c => c.donnees.p === 0);
  assert.ok(zeros("M4-3").length >= 1);
  ["M4-4", "M4-5", "M4-6", "M4-7", "M4-8", "M4-1", "M4-2"].forEach(cle => assert.equal(zeros(cle).length, 0, cle));
  // « Tables de 2 à 5 », « Toutes les tables » : des procédures, sans produit — le nombre manquant, la division.
  ["M4-1", "M4-2"].forEach(cle => {
    assert.equal(CORE.niveauDe(cle).niveau.type, "P", cle);
    CORE.genererSerie(cle, {graine: 3, total: 20}).forEach(c => assert.notEqual(c.forme, "produit", c.texte));
    assert.equal(CORE.niveauDe(cle).niveau.apprends.calculs.montre.forme, "trou-facteur", cle);
  });
  // La page : le bouton de J'apprends est le même pour toutes les étoiles ; plus de Défi tables.
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /const apprendsDe = \(id, n, lancer\) => \["J’apprends", BOUTON_APPRENDS, lancer\];/);
  assert.doesNotMatch(page, /defi_tables|BOUTON_TABLES|ouvrirDefiTables|estBase/);
});

test("version 17 : une progression de version 16 se relit sans rien perdre ; les places neuves repartent vides ; la sorte gardée des étoiles changées s'efface", () => {
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */; // (lot V3 « les calculs ratés » : 18 — une version 16 se relit pareil)
  assert.equal(P.VERSION_16, 16);
  assert.equal(V16.version, 16, "le témoin vient d'un moteur de version 16");
  const lu = P.normaliserParcours(copie(V16), {aujourdhui: JOUR});
  assert.equal(lu.version, 36);
  assert.deepEqual(Object.keys(lu.modules), Object.keys(V16.modules));
  const changees = {};
  CHANGEES.forEach(cle => { const {module, niveau} = de(cle); (changees[module] = changees[module] || []).push(niveau - 1); });
  Object.entries(V16.modules).forEach(([id, l]) => {
    assert.equal(lu.modules[id].b.length, P.NIVEAUX[id], `${id} : une case par étoile`);
    Object.keys(l).forEach(champ => {
      if (!Array.isArray(l[champ])) { assert.deepEqual(lu.modules[id][champ], l[champ], `${id}.${champ}`); return; }
      const attendu = champ === "x" ? l.x.map((x, i) => ((changees[id] || []).includes(i) ? x & 3 : x)) : l[champ];
      // (Lot 5e-A, version 19 : une place qu'aucune page ne jouait — réservée, ou coupée à la taille de la carte v3 —
      // repart vide ; les autres gardent tout.)
      const module = CARTE.modules.find(m => m.id === id);
      // (Lot 5e-A2 : les relatifs, réservés jusqu'à la version 19, ne se jouaient pas non plus.)
      // (Lot 5e-B2 : décomposer avec les tables et les décimaux de la 5e, pareil.)
      const jouable = i => Boolean(module) && module.paliers[i] > 0 && !["M11-3", "M4-9", "D11-2", "D14-2", "D14-3", "F10-2", "P1-2", "P2-2"].includes(`${id}-${i + 1}`) && !/^(R[1-6]|C2|C5|X1|D13|D15|L1|F7|F12|F13|F15|X2|X3|X4|X5|X6|X7|M14|P3|P4)$/.test(id); // (lot 4e-B1 : X2, X3, X4, X7) (lot 4e-A1 : R5, R6) (lot 4e-A2 : F7, F12, F13, F15 — réservés jusqu'ici, ou d'une ancienne carte) // (lot « Décimaux : un peu de tout » : D14-3, réservée jusqu'à la version 30)
      const k = Math.min(l[champ].length, P.NIVEAUX[id]);
      attendu.slice(0, k).forEach((v, i) => { if (jouable(i)) assert.deepEqual(lu.modules[id][champ][i], v, `${id}.${champ}[${i}] : les places d'avant`); });
      lu.modules[id][champ].forEach((v, i) => { if (!jouable(i)) assert.ok(!v, `${id}.${champ}[${i}] : une place qu'aucune page ne jouait reste vide`); });
    });
  });
  ["epoque", "seance", "seances", "journal", "jours", "ceintures", "paliers"].forEach(champ => assert.deepEqual(lu[champ], neufPlaces(champ, V16[champ]), champ));
  // (Lot « la proportionnalité au CM1 et au CM2 », G9 : le CM1 et le CM2 gardent le remplissage que la version 27
  // montrait — 33 étoiles sur 34 et 43 sur 44, trois quarts chacun —, écrit dans la copie.)
  assert.deepEqual(lu.quarts, neufPlaces("quarts", V16.quarts).map((q, i) => (i === 3 || i === 4 ? 3 : q)), "quarts");
  // Une copie de version 16 qui porterait quelque chose aux places neuves (abîmée, trafiquée) : rien n'est lu.
  const trafiquee = copie(V16);
  trafiquee.modules.A1 = Object.assign({}, trafiquee.modules.A1, {b: [0, 0, 0, 7, 7, 7, 7, 7], d: [null, null, null, JOUR, JOUR, JOUR, JOUR, JOUR]});
  const t = P.normaliserParcours(trafiquee, {aujourdhui: JOUR});
  assert.deepEqual(t.modules.A1.b, [0, 0, 0, 0, 0, 0, 0, 0, 0]); // (lot CP « Jusqu’à 20 » : A1-9)
  assert.deepEqual(t.modules.A1.d.slice(3), [null, null, null, null, null, null]);
  // Récrite en version 17. (La référence a toutes ses étoiles du CM2 tenues : la ceinture que la
  // fusion donne à la relecture suivante part une fois — comme en version 16 ; puis plus rien.)
  const o = {aujourdhui: JOUR, carte: CARTE};
  const r = P.recevoir(P.creerParcours(), copie(V16), o);
  assert.deepEqual([r.lectureSeule, r.apporte, r.parcours.version], [false, true, 36]);
  const r2 = P.recevoir(r.parcours, copie(Object.assign({}, r.parcours, {prenom: ""})), o);
  assert.equal(P.recevoir(r2.parcours, copie(Object.assign({}, r2.parcours, {prenom: ""})), o).apporte, false);
  // Une version 19 n'est pas lue (lot V3 : 18 l'est).
  assert.equal(P.tropRecente({version: 37}), true); /* (lot « la première ») */ // (lot « la seconde » : 23 se lit, 24 non) // (lot CP « Jusqu’à 20 » : 20 se lit, 21 non ; lot « correctifs de la relecture 3e-B » : 21 se lit, 22 non)
  assert.equal(P.tropRecente({version: 18}), false);
  // Le serveur : version_min 18 (17 au lot V2).
  const applis = lire("../_serveur/public/lib/applis.php");
  const bloc = applis.slice(applis.indexOf("'defi-calcul' => ["), applis.indexOf("'automatismes' => ["));
  assert.match(bloc, /'version_min' => 29,/);
});

test("un élève qui tenait « Tables de 2 à 5 » la garde ; ses étoiles d'avant restent à leur place, les neuves sont à gagner", () => {
  const brut = {version: 16, modules: {M4: {b: [4, 0], e: ["2026-12-04", null], d: ["2026-11-27", null], s: ["2026-11-27", null], x: [6, 0], g: [3, 0]},
    A1: {b: [4, 4, 0], e: ["2026-12-04", "2026-12-05", null], d: ["2026-11-27", "2026-11-28", null], s: ["2026-11-27", "2026-11-28", null], g: [1, 2, 0]}}};
  const lu = P.normaliserParcours(brut, {aujourdhui: JOUR});
  assert.deepEqual(lu.modules.M4.b, [4, 0, 0, 0, 0, 0, 0, 0, 0, 0]); // (lot 5e-A : M4-9, réservé)
  assert.equal(lu.modules.M4.x[0], 2, "la sorte ratée de « Tables de 2 à 5 » s'efface, le second calcul qui attend reste");
  assert.deepEqual(lu.modules.A1.b, [4, 4, 0, 0, 0, 0, 0, 0, 0]); // (lot CP « Jusqu’à 20 » : A1-9)
  const carte = P.carteEleve(lu, CARTE, {aujourdhui: JOUR});
  const par = new Map(carte.etages.flatMap(e => e.lignes.flatMap(l => l.etoiles)).map(e => [e.cle, e]));
  assert.equal(par.get("M4-1").etat, "gagnee", "Tables de 2 à 5 reste gagnée");
  ["A1-1", "A1-2"].forEach(cle => assert.equal(par.get(cle).etat, "gagnee", cle));
  NEUVES.forEach(cle => assert.notEqual(par.get(cle).etat, "gagnee", cle));
});

test("une étoile neuve ne ferme jamais une étoile d'avant de sa ligne", () => {
  const carte = P.carteEleve(P.creerParcours(), CARTE, {aujourdhui: JOUR});
  const par = new Map(carte.etages.flatMap(e => e.lignes.flatMap(l => l.etoiles)).map(e => [e.cle, e]));
  // Un élève neuf : « Tables de 2 à 5 » s'ouvre sans les bases ; « 10 + un chiffre » attend « Sommes jusqu'à 5 » seulement.
  assert.equal(par.get("M4-1").etat, "aGagner");
  assert.equal(par.get("M4-3").etat, "aGagner");
  assert.equal(par.get("M4-4").etat, "fermee", "Table de 5 attend Table de 2");
  // « Sommes jusqu'à 5 » gagnée : « Sommes qui font 6 et 7 » et « 10 + un chiffre » s'ouvrent ensemble.
  const p = tenter(P.creerParcours(), "A1-1").parcours;
  const c2 = P.carteEleve(p, CARTE, {aujourdhui: JOUR});
  const par2 = new Map(c2.etages.flatMap(e => e.lignes.flatMap(l => l.etoiles)).map(e => [e.cle, e]));
  assert.deepEqual(["A1-4", "A1-2", "A1-5"].map(cle => par2.get(cle).etat), ["aGagner", "aGagner", "fermee"]);
  // Une étoile d'avant déjà ouverte avant le lot (A1-3 après A1-2 tenue) ne se referme pas.
  const q = tenter(p, "A1-2").parcours;
  const par3 = new Map(P.carteEleve(q, CARTE, {aujourdhui: JOUR}).etages.flatMap(e => e.lignes.flatMap(l => l.etoiles)).map(e => [e.cle, e]));
  assert.equal(par3.get("A1-3").etat, "aGagner", "A1-3 ne demande pas A1-7 ni A1-8");
});

test("les textes : pas de mot genré, nombre et unité insécables, fractions à la française", () => {
  [...NEUVES, ...CHANGEES].forEach(cle => {
    const {niveau} = CORE.niveauDe(cle);
    const textes = [niveau.nom, niveau.titre];
    if (niveau.apprends) {
      const a = niveau.apprends;
      textes.push(a.bilan, a.represente && a.represente.consigne, a.ecris && a.ecris.consigne, a.autre && a.autre.phrase);
    }
    textes.filter(Boolean).forEach(t => {
      assert.doesNotMatch(t, /\b(il|elle|lui|celui|celle)\b(?! (manque|reste|faut|y a))/, `${cle} : ${t}`);
      assert.doesNotMatch(t, /\d %/, `${cle} : « % » collé au nombre par une espace insécable (${t})`);
      assert.doesNotMatch(t, /[A-Za-zÀ-ÿ] [:;!?]/, `${cle} : une espace insécable devant « : ; ! ? » (${t})`);
    });
  });
});
