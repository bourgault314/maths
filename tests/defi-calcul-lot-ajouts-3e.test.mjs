// Lot « ajouts de la 3e » de Défi calcul (09/12/2026) : quatre étoiles
// neuves — « Équations avec des parenthèses » (après « Équations avec des
// relatifs »), « Développer et réduire » (après « Développer deux
// parenthèses »), « Ratios : simplifier, l’écart » (après « Partager selon
// un ratio »), et en 4e « Enchaîner avec des décimaux » (après « Enchaîner
// avec des relatifs ») — ; une sorte en plus dans « Équations avec des
// relatifs » (𝑥 des deux côtés avec des négatifs) ; deux écritures en plus
// dans « Exposants négatifs » (3 × 10⁻² = □ ; 0,007 = 7 × 10^□) ; les
// flèches de SPLAT dans les aides des équations ; 𝑥² = a par factorisation.
// Les mots neufs des ratios (« a », « plus », « du ») font monter la
// version à 22 (règle 50).
//  - Ce qui fait foi : la conception (CONCEPTION-AJOUTS-3e.md) et les
//    planches 1 à 4, la planche 1 revue (chaque case des tableaux d'abord,
//    la ligne développée écrite, puis la réduction).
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
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const SERIES = 2000;
const NEUVES = ["E3-1", "L4-1", "P8-1", "R8-1"];
const ETOILES = [...NEUVES, "E1-4", "X5-1"];
const NOMS = {"E3-1": "Équations avec des parenthèses", "L4-1": "Développer et réduire", "P8-1": "Ratios : simplifier, trouver une part",
  "R8-1": "Relatifs décimaux : plusieurs opérations", "E1-4": "Équations avec des relatifs", "X5-1": "Exposants négatifs"};
const LONGUEURS = {"E3-1": 6, "L4-1": 8, "P8-1": 6, "R8-1": 6, "E1-4": 9, "X5-1": 7};
const TOURS = {"E3-1": 6, "L4-1": 7, "P8-1": 5, "R8-1": 4, "E1-4": 8, "X5-1": 6};
const cleReponse = c => JSON.stringify(c.attendus || c.reponse);
const reponsesDe = c => (Array.isArray(c.attendus) ? c.attendus : Array.isArray(c.reponse) ? c.reponse : [c.reponse]);
const nomDe = cle => espaces(CORE.nomCompetence(...cle.split("-").map((x, i) => (i ? Number(x) : x))));
function tous(cle, n = 40) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  niveau.imposes.forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}

// ------------------------------------------------------------- la carte

test("la carte : « La 3e » a ses étoiles, les neuves à leur place ; « Relatifs décimaux : plusieurs opérations » au bout de « Relatifs : × et ÷ »", () => {
  const lignes = Object.fromEntries(CORE.LIGNES[9].map(([nom, cles]) => [espaces(nom), [...cles]]));
  assert.deepEqual(lignes["Équations et inéquations"], ["E1-4", "E3-1", "E4-3", "E1-6", "E1-5"]);
  assert.deepEqual(lignes["Calcul littéral"], ["L1-4", "L2-9", "L2-7", "L4-1", "C5-2", "L2-8", "L2-10"]);
  assert.deepEqual(lignes["Pourcentages et ratios"], ["P4-4", "P5-1", "P8-1"]);
  const r = CORE.LIGNES[8].find(([, cles]) => cles.includes("R8-1"));
  assert.deepEqual([...r[1]].slice(-2), ["R6-2", "R8-1"]);
  ETOILES.forEach(cle => assert.equal(nomDe(cle), espaces(NOMS[cle]), cle));
  NEUVES.forEach(cle => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, cle === "R8-1" ? 8 : 9, cle);
    assert.equal(module.enReserve || 0, 0, cle);
  });
  // (« Équations : produit nul » avant « 𝑥² = a », par la factorisation.)
  assert.ok(CORE.ORDRE.indexOf("E1-6") < CORE.ORDRE.indexOf("E1-5"));
  const neuf = P.carteEleve(P.creerParcours(), CORE.carte(), {aujourdhui: "2026-12-09", palier: 9});
  const noire = neuf.etages.find(e => e.etage === 9);
  assert.equal(noire.total, 25);
  assert.deepEqual(noire.lignes.map(l => l.etoiles.length), [3, 4, 2, 5, 7, 3, 1]);
  const sans = P.carteEleve(P.creerParcours(), CORE.carte(), {aujourdhui: "2026-12-09"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « ajouts de la 3e » : la 3e sans réglage) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
});

test("la version 22 : clé neuve, l'ancienne relue ; le serveur exige 22 ; trois mots au bout ; VERSION et copies du professeur", () => {
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */;
  assert.equal(P.VERSION_21, 21);
  assert.equal(CORE.VERSION_CARTE, 36);
  assert.deepEqual(P.MORCEAUX.slice(0, 94).slice(-3), ["a", "plus", "du"]);
  assert.ok(P.MORCEAUX.length <= 99, `${P.MORCEAUX.length} morceaux`);
  assert.match(lire("_serveur/public/lib/applis.php"), /version_min['"]?\s*=>\s*29/) /* (lot « la première » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */;
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(lire("_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-ma-classe-lot-a$/m);
});

test("le tour des retours : figé pour les étoiles neuves et changées", () => {
  ETOILES.forEach(cle => {
    assert.equal(CORE.tourDeRetour(cle), TOURS[cle], cle);
    assert.equal(CORE.tourDeRetourCalcule(cle), TOURS[cle], cle);
  });
});

test("les textes : le 𝑥 rond, aucun « ^chiffre », aucune barre oblique ; chaque texte s'écrit dans le journal des calculs ratés (39 morceaux au plus)", () => {
  ETOILES.forEach(cle => tous(cle, 12).forEach(c => {
    assert.doesNotMatch(c.texte, /\^\d/, c.texte);
    assert.doesNotMatch(c.texte, /(^|[^A-Za-zé])x(?![a-z])/, `${c.texte} : le 𝑥 rond`);
    // (Une barre oblique : la fraction du ratio, et « 1/□ » des exposants.)
    if (!["P8-1", "X5-1"].includes(cle)) assert.doesNotMatch(c.texte, /\//, c.texte);
    const p = P.noterRate(P.creerParcours(), {module: c.module, niveau: c.niveau, texte: c.texte, ecrit: "1", attendue: CORE.ecrireReponse(c, c.reponse), activite: 1},
      {aujourdhui: "2026-12-09", minute: 600});
    const r = P.ratesDe(p.rates);
    assert.equal(r.length, 1, `${cle} : « ${espaces(c.texte)} » ne s'écrit pas dans le journal`);
    assert.equal(espaces(r[0].texte), espaces(c.texte), cle);
  }));
});

// ------------------------------------------------------------- le hasard

// (« Exposants négatifs », n-dec : 24 écritures « un chiffre devant » —
// 0,3 = 3 × 10^□ n'y vient pas, le −1 — et cinq « 10 seul ».)
const PAUVRES = {"X5-1": {"n-dec": 29, "n-dix": 29, "n-frac": 11, "n-exp": 10, "n-zero": 9}};
test("2 000 « Je tente » par étoile : chaque sorte deux fois, chaque modèle, rien de pareil, jamais la même réponse", () => {
  const lignes = [];
  ETOILES.forEach(cle => {
    const sortes = CORE.sortesTentative(cle);
    const parModele = new Map();
    const parSorte = new Map();
    for (let g = 1; g <= SERIES; g += 1) {
      const t = CORE.genererTentative(cle, {graine: g});
      assert.equal(t.length, LONGUEURS[cle], `${cle} #${g}`);
      sortes.forEach(s => {
        const n = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).length;
        if (s.rare) assert.ok(n <= 1, `${cle} #${g} : « ${s.nom} » ${n} fois`); else assert.equal(n, 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
      });
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : deux fois le même calcul`);
      assert.equal(new Set(t.map(cleReponse)).size, t.length, `${cle} #${g} : deux fois la même réponse (règle 3)`);
      assert.ok(t.filter(c => c.reponse === 1 || c.reponse === -1).length <= 1, `${cle} #${g} : deux 1`);
      t.forEach(c => {
        if (!Array.isArray(c.attendus)) assert.notEqual(c.reponse, 0, `${cle} : ${c.texte}`);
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
    parModele.forEach((m, k) => assert.ok(m.series.size >= SERIES * 0.05, `${cle} « ${k} » : ${m.series.size} séries`));
    parSorte.forEach((textes, forme) => assert.ok(textes.size >= ((PAUVRES[cle] || {})[forme] || 30), `${cle} ${forme} : ${textes.size} calculs`));
    lignes.push(`\n${cle} (${nomDe(cle)}) — ${SERIES} « Je tente »`);
    [...parModele].sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([k, m]) => {
      const [sorte, modele] = k.split("|");
      lignes.push(`| ${sorte} | ${modele} | ${m.fois} | ${m.exemples.join(" · ")} |`);
    });
  });
  // (« Exposants négatifs » : les deux écritures neuves sortent.)
  const x5 = [...lignes].join("\n");
  assert.match(x5, /un chiffre devant/);
  assert.match(x5, /10 seul/);
  console.log(lignes.join("\n"));
});

test("chaque calcul : juste (vérificateur indépendant) ; l'erreur typique donne un autre nombre", () => {
  let n = 0;
  [...ETOILES, "E1-2", "E1-3", "E1-5"].forEach(cle => {
    tous(cle, 40).forEach(c => {
      const v = verifier(c);
      assert.ok(v.ok, `${cle} : ${c.texte} → ${cleReponse(c)} (${v.detail})`);
      n += 1;
      const reponses = reponsesDe(c);
      Object.entries(c.donnees || {}).forEach(([k, x]) => {
        if (["modele", "rare", "a", "b", "x", "r", "k", "m", "n"].includes(k)) return;
        if (typeof x === "number" && x !== -1 && x !== -999 && x !== -999999 && reponses.length === 1) assert.ok(!CORE.memeNombre(x, c.reponse), `${cle} : ${c.texte}, ${k} = la réponse`);
      });
    });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(c).ok, `${cle} : ${c.texte}`));
  });
  assert.ok(n > 1500, `${n} calculs`);
  const v = (texte, r) => verifier(Array.isArray(r) ? {texte, reponse: r, attendus: r} : {texte, reponse: r}).ok;
  assert.equal(v("3 × 10⁻² = □", 0.03), true);
  assert.equal(v("3 × 10⁻² = □", 0.003), false);
  assert.equal(v("0,007 = 7 × 10^□", -3), true);
  assert.equal(v("0,007 = 7 × 10^□", 3), false);
});

test("J'écris de chaque calcul : chaque ligne juste ; « Développer et réduire » finit par la réduction", () => {
  let n = 0;
  ETOILES.forEach(cle => tous(cle, 12).forEach(c => {
    const e = CORE.ecrisDuCalcul(cle, c);
    assert.ok(e, `${cle} : ${c.texte} sans J'écris`);
    if (Array.isArray(c.attendus)) {
      const trouves = e.etapes.map(s => Number(s.reponse)).filter(x => !Number.isNaN(x));
      c.attendus.forEach(x => assert.ok(trouves.some(y => CORE.memeNombre(x, y)), `${cle} : ${c.texte}, la case ${x} trouvée`));
    }
    if (cle === "L4-1") {
      const der = e.etapes.slice(-2).map(s => espaces(s.texte));
      der.forEach(t => assert.match(t, / = \?𝑥|= \?$|= □/u, `${c.texte} : ${t}`));
    }
    n += e.etapes.length;
  }));
  assert.ok(n > 300, `${n} lignes`);
});

test("les clés des calculs : stables ; une clé, un calcul ; une série sans répétition", () => {
  ETOILES.forEach(cle => {
    const vus = new Map();
    tous(cle).forEach(c => {
      assert.match(c.cle, new RegExp(`^${cle}-[\\w-]+$`), c.cle);
      if (vus.has(c.cle)) assert.equal(vus.get(c.cle), c.texte, c.cle);
      vus.set(c.cle, c.texte);
    });
    for (let graine = 1; graine <= 100; graine += 1) {
      const serie = CORE.genererSerie(cle, {graine});
      assert.equal(new Set(serie.map(c => c.cle)).size, serie.length, `${cle} graine ${graine}`);
      serie.filter(c => CORE.enPlusieursCases(c)).forEach(c => {
        const ecrite = CORE.reponseEcrite(c);
        assert.ok(CORE.estJuste(c, CORE.lireReponseDe(c, ecrite), ecrite), `${c.texte} : ${ecrite}`);
      });
    }
  });
});

test("« pour vérifier » : un autre calcul de la même étoile", () => {
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 50; g += 1) {
      const c = CORE.genererTentative(cle, {graine: g})[0];
      // (Comme la page : un autre calcul, de la même sorte.)
      const autre = CORE.genererUn(cle, g + 1000, {autreQue: c, memeSorte: true, autreFait: true});
      if (!autre) continue;
      assert.notEqual(autre.texte, c.texte, `${cle} : ${c.texte}`);
    }
  });
});

// ------------------------------------------------------------- les aides

const textesDe = svg => (svg.match(/>([^<>]+)</g) || []).map(t => espaces(t.slice(1, -1)).trim()).filter(Boolean);
test("les aides : un dessin pour chaque calcul, ce qui est cherché en « ? », jamais de barre oblique ; la correction écrit tout ; les flèches dans les équations", () => {
  const fiche = id => CORE.MODULES.find(m => m.id === id);
  [...ETOILES, "E1-2", "E1-3", "E1-5"].forEach(cle => tous(cle, 4).slice(0, 40).forEach(c => {
    const f = fiche(c.module);
    const svg = AIDES.dessinerImage(f.aide(c));
    assert.ok(svg.startsWith("<svg"), `${cle} : ${c.texte}`);
    const textes = textesDe(svg);
    assert.ok(textes.some(t => /[?□]/.test(t)) || svg.includes("data-cherche"), `${cle} : ${c.texte} : ce qui est cherché`); // (ou une case vide, lot « des cases, plus de ? »)
    assert.ok(!/\d\s*\/\s*\d/.test(textes.join(" ")), `${cle} : ${c.texte} : une barre oblique dans le dessin`);
    // (Les équations : la flèche de SPLAT, un arc, à gauche et à droite.)
    if (["E1-2", "E1-3", "E1-4", "E3-1"].includes(cle)) assert.ok((svg.match(/<path d="M[^"]*Q/g) || []).length >= 2, `${cle} : ${c.texte} : les flèches`);
    const fin = AIDES.dessinerImage(f.image(c));
    // (Les questions du contrôle — « Le signe ? » — restent, comme en 3e-B.)
    assert.ok(!textesDe(fin).some(t => t === "?" || /(=|\^) ?\?/.test(t)), `${cle} : ${c.texte} : la correction écrit tout`);
  }));
});
