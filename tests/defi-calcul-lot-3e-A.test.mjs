// Lot 3e-A de Défi calcul (08/12/2026) : « La 3e », ses trois premières
// lignes — « Fractions et diviseurs » (Décomposer en facteurs premiers,
// Rendre irréductible), « Puissances » (Exposants négatifs, Multiplier et
// diviser des puissances, Puissances de 10 : exposants relatifs),
// « Notation scientifique » (Notation scientifique, Calculer en notation
// scientifique) — sept étoiles construites dans les places réservées (M14-1,
// F7-2, X5-1, X7-3, X5-2, X6-1, X6-2) : aucune donnée d'élève ne change, la
// version ne bouge pas (20, celle du lot CP « Jusqu'à 20 », sur lequel ce lot
// s'applique).
//  - Ce qui fait foi : la conception (defi-calcul-3e-CARTE-ET-AIDES.md), le
//    hasard (LE-HASARD-3e.md : une sorte, un modèle, des nombres ; jamais la
//    même réponse deux fois ; l'erreur typique donne un autre nombre ; le
//    test de 2 000 « Je tente » par étoile, avec son tableau), la couverture
//    (COUVERTURE-3e.md : les signes des exposants).
//  - Trois dessins neufs (planches validées par Gwenaël les 06-07/12) :
//    l'arbre des facteurs, l'escalier des puissances, la ligne de la notation
//    scientifique (sa ligne d'Automatismes, sans sauts ni flèches).
//  - La 3e reste cachée sans réglage (comme la 4e avant son ouverture) : le
//    professeur la montre par classe, « Ceinture noire · 3e (en préparation) ».
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {part, seul} = require("./morceaux.cjs").morceaux(3); // (un fichier long : en CI, il se partage entre 3 lancements)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const SERIES = 2000;
const ETOILES = ["M14-1", "F7-2", "X5-1", "X7-3", "X5-2", "X6-1", "X6-2"];
const NOMS = ["Décomposer en facteurs premiers", "Rendre une fraction irréductible", "Exposants négatifs", "Multiplier et diviser des puissances",
  "Multiplier, diviser des puissances de 10", "Notation scientifique", "Calculer en notation scientifique"];
const LONGUEURS = {"M14-1": 7, "F7-2": 6, "X5-1": 7, "X7-3": 9, "X5-2": 7, "X6-1": 8, "X6-2": 6};
const RARES = {"M14-1": "un seul exposant", "X5-1": "l’exposant 0", "X7-3": "le résultat 0", "X5-2": "100ⁿ ou 1 000ⁿ"};
const fiche = id => CORE.MODULES.find(m => m.id === id);
const imposé = (cle, texte) => CORE.niveauDe(cle).niveau.imposes.find(c => espaces(c.texte) === texte);
const cleReponse = c => JSON.stringify(c.reponse);
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g}));
  return DEJA.get(k);
};
// Tous les calculs d'une étoile, pris dans ses tirages, et ses imposés.
function tous(cle, n = 40) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  niveau.imposes.forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}
// Les nombres écrits dans un énoncé, les exposants compris (« 10⁻³ » : 10 et 3).
const nombres = texte => (espaces(texte).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => ` ${[...m].map(ch => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(ch)).join("")} `)
  .replace(/(\d) (?=\d{3}\b)/g, "$1").match(/\d+(?:,\d+)?/g) || []).map(x => Number(x.replace(",", ".")));

// ------------------------------------------------------------- la carte

test("« La 3e » : trois lignes (lot 3e-B : six), sept étoiles dans les places réservées, palier 9 ; la version ne bouge pas", () => {
  assert.deepEqual(CORE.LIGNES[9].map(([nom]) => espaces(nom)).slice(0, 3), ["Fractions et diviseurs", "Puissances", "Notation scientifique"]); // (lot 3e-B : trois lignes après)
  assert.deepEqual(CORE.LIGNES[9].map(([, cles]) => [...cles]).slice(0, 3), [["M14-1", "F7-2", "F15-3"], ["X5-1", "X7-3", "X5-2", "C2-5"], ["X6-1", "X6-2"]]); // (lot 3e-B : une étoile au bout des deux premières lignes)
  assert.deepEqual(CORE.ORDRE.filter(c => !CORE.NEUVES_EM.includes(c) && !CORE.NEUVES_MO.includes(c) && !CORE.NEUVES_PB.includes(c)).slice(-70, -63) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */ /* (lot « la seconde complète » : sept de plus au bout) */ /* (lot « la seconde » : seize de plus au bout) */, ETOILES); // (lot 3e-B : treize étoiles de plus au bout ; ajouts de la 3e : trois de plus)
  ETOILES.forEach((cle, i) => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, 9, cle);
    assert.equal(niveau.type, "P", cle);
    assert.equal(espaces(CORE.nomCompetence(module.id, niveau.n)), NOMS[i], cle);
  });
  // (Les modules gardent leur taille : aucun rang ne bouge, aucune place en réserve.)
  [["M14", 1], ["F7", 2], ["X5", 2], ["X7", 3], ["X6", 2]].forEach(([id, n]) => {
    assert.equal(fiche(id).niveaux.length, n, id);
    assert.equal(fiche(id).enReserve || 0, 0, id);
  });
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « journal des étoiles » : 25) */ /* (lot « les manques du collège » : 24) */ /* (lot « la seconde » : 23) */; // (celle du lot CP « Jusqu'à 20 » : ce lot ne la change pas)
});

test("cachée sans réglage ; réglée à 9, la ceinture noire a sept étoiles en trois lignes", () => {
  const carte = CORE.carte();
  const sans = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-08"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « ajouts de la 3e » : la 3e sans réglage) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  const neuf = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-08", palier: 9});
  const noire = neuf.etages.find(e => e.etage === 9);
  assert.equal(noire.total, 25); // (lot 3e-B : treize de plus ; ajouts de la 3e : trois de plus)
  assert.deepEqual(noire.lignes.map(l => l.etoiles.length), [3, 4, 2, 5, 7, 3, 1]); // (lot 3e-B : six lignes ; ajouts de la 3e : une étoile de plus dans les trois dernières)
  assert.equal(P.SEUILS.seance.paliers, 11); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(P.SEUILS.seance.etagesMax, 11) /* (lot « la première ») */ /* (lot « la seconde » : 10) */;
  // (Le réglage du professeur : « Ceinture noire · 3e (en préparation) » ;
  // le serveur accepte 9.)
  // (Lot « ajouts de la 3e » : la 3e est ouverte, plus « en préparation ».)
  assert.match(lire("_serveur/public/prof/index.php"), /\[9, "Ceinture noire · 3e", "Ceinture noire · 3e"\],/); // (lot « la seconde » : la seconde après, en préparation)
  assert.match(lire("_serveur/public/lib/applis.php"), /\[11, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10\]/); /* (lot « la première ») */ // (lot « la seconde » : 10 se règle) (lot « ajouts de la 3e » : 9 en tête, le défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
});

test("la page : l'adresse de cache montée ; les copies du professeur identiques ; VERSION", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(page, /defi_calcul\.css\?v=20261230-1/);
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
  assert.match(lire("_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|3e-A|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-ma-classe-lot-a$/m); // (le lot 3e-B passe après) (lot A de Défi conversions, 12/12 : la page du professeur seule, les copies de Défi calcul inchangées)
});

test("le tour des retours : figé pour les sept étoiles", () => {
  assert.deepEqual(ETOILES.map(cle => CORE.tourDeRetour(cle)), [6, 3, 6, 8, 5, 8, 3]); // (ajouts de la 3e : « Exposants négatifs », deux écritures de plus, 5 → 6)
  ETOILES.forEach(cle => assert.equal(CORE.tourDeRetour(cle), CORE.tourDeRetourCalcule(cle), cle));
});

// ------------------------------------------------------------- les écritures

test("les textes : les exposants en chiffres en exposant, « ^□ » pour la case ; le « ⁻ » est un morceau, ajouté au bout", () => {
  assert.equal(P.MORCEAUX[94 - 20], "⁻"); // (lot 3e-B : seize morceaux de plus au bout ; ajouts de la 3e : trois de plus)
  assert.ok(P.MORCEAUX.length <= 99);
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    assert.doesNotMatch(c.texte, /\^\d/, c.texte);
    // (Une barre oblique : seulement une fraction — « 1/□ », « 39/65 = □/□ ».)
    if (!["F7-2", "X5-1", "X7-3"].includes(cle)) assert.doesNotMatch(c.texte, /\//, c.texte);
    const m = P.enMorceaux(c.texte);
    assert.ok(m && m.length <= 39, `${c.texte} : ${m && m.length}`);
  }));
  // (« 72 = 2³ × 3^□ » : une case remplie s'écrit en exposant.)
  assert.equal(espaces(CORE.niveauDe("M14-1").niveau.apprends.represente.texte), "72 = 2³ × 3^□");
});

// ------------------------------------------------------------- le hasard (LE-HASARD § 2)

// Les sortes de moins de 30 calculs (LE-HASARD règle 7 : « le dire ») —
// les plages de la conception ne donnent pas plus.
const PAUVRES = {
  "M14-1": {"dp-deux": 24, "dp-trois": 27, "dp-un": 16},
  "X5-1": {"n-dix": 5, "n-dec": 4, "n-frac": 11, "n-exp": 10, "n-zero": 9},
  "X7-3": {"q-meme": 28},
  "X5-2": {"d-div-pos": 15, "d-cent": 22}
};
test("2 000 « Je tente » par étoile : chaque sorte deux fois, chaque modèle, rien de pareil, jamais la même réponse ; le tableau de la notice", () => {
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
        if (s.rare) { assert.ok(n <= 1, `${cle} #${g} : « ${s.nom} » ${n} fois`); rareVu += n; } else assert.equal(n, 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
      });
      const axes = new Set(t.flatMap(c => CORE.axesDuJeTente(cle, c)));
      cible.forEach(a => assert.ok(axes.has(a), `${cle} #${g} : ${a}`));
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : deux fois le même calcul`);
      assert.equal(new Set(t.map(cleReponse)).size, t.length, `${cle} #${g} : deux fois la même réponse (règle 3)`);
      // (Règle 4 : pas de 0 hors du rare ; pas deux 1.)
      assert.ok(t.filter(c => c.reponse === 1 || c.reponse === -1).length <= 1, `${cle} #${g} : deux 1`);
      t.forEach(c => {
        if (c.reponse === 0) assert.equal(c.forme, "q-zero", `${cle} : ${c.texte}`);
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
    if (RARES[cle]) assert.ok(rareVu > SERIES / 2, `${cle} : le rare sort (${rareVu})`);
    // (Chaque modèle sort dans au moins 5 % des séries.)
    parModele.forEach((m, k) => assert.ok(m.series.size >= SERIES * 0.05, `${cle} « ${k} » : ${m.series.size} séries`));
    // (Au moins 30 calculs par sorte, sauf celles dites dans la notice.)
    parSorte.forEach((textes, forme) => {
      const pauvre = (PAUVRES[cle] || {})[forme];
      assert.ok(textes.size >= (pauvre || 30), `${cle} ${forme} : ${textes.size} calculs`);
    });
    lignes.push(`\n${cle} (${espaces(CORE.nomCompetence(...cle.split("-").map((x, i) => (i ? Number(x) : x))))}) — ${SERIES} « Je tente »`);
    [...parModele].sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([k, m]) => {
      const [sorte, modele] = k.split("|");
      lignes.push(`| ${sorte} | ${modele} | ${m.fois} | ${m.exemples.join(" · ")} |`);
    });
  });
  console.log(lignes.join("\n"));
});

test("chaque calcul : juste (vérificateur indépendant), rien qui se devine, l'erreur typique donne un autre nombre", () => {
  let n = 0;
  ETOILES.forEach(cle => {
    tous(cle, 40).forEach(c => {
      const v = verifier(c);
      assert.ok(v.ok, `${cle} : ${c.texte} → ${c.reponse} (${v.detail})`);
      n += 1;
      const reponses = Array.isArray(c.reponse) ? c.reponse : [c.reponse];
      // (Règle 3. Exceptions déclarées : « Décomposer », un exposant peut
      // valoir une base — 36 = 2² × 3² ; « Rendre irréductible », la fraction
      // se lit sur le dessin ; la base 10 des puissances n'est pas un nombre
      // de l'énoncé.)
      if (!["M14-1", "F7-2"].includes(cle)) {
        const ecrits = nombres(c.texte.split(" =")[0]).filter(x => !(x === 10 && c.module !== "X5" || x === 10 && /^d-/.test(c.forme)));
        reponses.forEach(r => assert.ok(!ecrits.some(x => CORE.memeNombre(x, Math.abs(r))) || (c.module === "X5" && c.niveau === 1 && r === 1),
          `${cle} : ${c.texte} → ${r} se lit dans l'énoncé`));
      }
      // (Règle 8 : chaque erreur typique notée donne un autre nombre.)
      Object.entries(c.donnees || {}).forEach(([k, x]) => {
        if (["oppose", "positif", "unRangDePlus", "unRangDeMoins", "foisExp", "divise", "multiplies", "soustrait", "signeDivision", "exposantOppose", "sansForme", "exposantsMultiplies"].includes(k)
          && typeof x === "number" && x !== -1 && reponses.length === 1) assert.ok(!CORE.memeNombre(x, reponses[0]), `${cle} : ${c.texte}, ${k} = la réponse`);
      });
    });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(c).ok, c.texte));
  });
  assert.ok(n > 2000, `${n} calculs`);
  // (Il lit les exposants négatifs, les deux cases de la notation scientifique, la décomposition.)
  assert.equal(verifier({texte: "10⁻³ = □", reponse: 0.001}).ok, true);
  assert.equal(verifier({texte: "10⁻³ = □", reponse: 1000}).ok, false);
  assert.equal(verifier({texte: "2⁻³ = 1/□", reponse: 8}).ok, true);
  assert.equal(verifier({texte: "7⁵/7³ = 7^□", reponse: 2}).ok, true);
  assert.equal(verifier({texte: "0,00084 = □ × 10^□", reponse: [8.4, -4]}).ok, true);
  assert.equal(verifier({texte: "0,00084 = □ × 10^□", reponse: [8.4, 4]}).ok, false);
  assert.equal(verifier({texte: "84 = 2² × □ × □", attendus: [3, 7], reponse: [3, 7]}).ok, true);
  assert.equal(verifier({texte: "84 = 2² × □ × □", attendus: [3, 5], reponse: [3, 5]}).ok, false);
  assert.equal(verifier({texte: "8 = 2 × 2 × 2 = 2^□", reponse: 3}).ok, true);
  assert.equal(verifier({texte: "8 = 2 × 2 × 2 = 2^□", reponse: 4}).ok, false);
});

test("le signe ne se devine pas (règle 37) ; la couverture des signes (COUVERTURE-3e) dans chaque « Je tente »", seul(2, () => {
  const signe = (c, s) => (Array.isArray(c.reponse) ? Math.sign(c.reponse[1]) : Math.sign(c.reponse)) === s;
  for (let g = 1; g <= 400; g += 1) {
    // (Lot 3e-A, relecture « pirate » : « Calculer en notation scientifique »
    // aussi — le signe de l'exposant, deux de chaque.)
    ["X7-3", "X5-2", "X6-2"].forEach(cle => {
      const t = tenter(cle, g);
      assert.ok(t.filter(c => signe(c, 1)).length >= 2 && t.filter(c => signe(c, -1)).length >= 2, `${cle} #${g}`);
    });
    // (Exposants négatifs : des exposants positifs et négatifs en réponse.)
    const x51 = tenter("X5-1", g);
    assert.ok(x51.some(c => c.forme === "n-dec" || c.forme === "n-exp") && x51.some(c => c.forme === "n-frac"), `X5-1 #${g}`);
    // (Multiplier et diviser : un négatif dans l'énoncé et dans la réponse.)
    const x73 = tenter("X7-3", g);
    assert.ok(x73.some(c => /⁻/.test(c.texte.split(" =")[0])) && x73.some(c => c.reponse < 0), `X7-3 #${g}`);
    // (Puissances de 10 : les deux signes, en × et en ÷.)
    const x52 = tenter("X5-2", g);
    ["×", "÷"].forEach(op => [1, -1].forEach(s => assert.ok(x52.some(c => c.texte.includes(op) && signe(c, s)), `X5-2 #${g} : ${op} ${s}`)));
    // (Notation scientifique : un grand et un petit nombre, un exposant négatif.)
    const x61 = tenter("X6-1", g);
    assert.ok(x61.some(c => signe(c, -1)) && x61.some(c => signe(c, 1)), `X6-1 #${g}`);
    // (Rendre irréductible : une fraction négative, une seule.)
    assert.equal(tenter("F7-2", g).filter(c => c.texte.startsWith("−")).length, 1, `F7-2 #${g}`);
    // (Décomposer : trois exposants 1 au plus.)
    assert.ok(tenter("M14-1", g).filter(c => c.donnees.unExp).length <= 3, `M14-1 #${g}`);
  }
  // (La touche « − » : là où une réponse est négative.)
  const avecSigne = {"M14-1": false, "F7-2": false, "X5-1": true, "X7-3": true, "X5-2": true, "X6-1": true, "X6-2": true};
  ETOILES.forEach(cle => tous(cle, 4).forEach(c => assert.equal(CORE.signeDuTexte(c.module, c.texte, c.niveau), avecSigne[cle], `${cle} : ${c.texte}`)));
}));

test("la variété : le calcul le plus fréquent, et deux « Je tente » de suite", () => {
  // (Règle 38 : un calcul dans un « Je tente » sur six au plus, sauf les
  // exceptions du lot « la variété des tirages » ; deux « Je tente » de
  // suite qui partagent plus d'un calcul : rare, sauf là où la sorte est
  // petite.)
  const plafonds = {"X5-1": 120, "M14-1": 50, "X7-3": 42};
  const suites = {"X5-1": 0.75, "M14-1": 0.3};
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
});

// ------------------------------------------------------------- les aides

const OUTILS = {"M14-1": "arbre-facteurs", "F7-2": "fractions-chaine", "X5-1": "escalier-puissances", "X7-3": "fractions-chaine",
  "X5-2": "fractions-chaine", "X6-1": "ligne-scientifique", "X6-2": "fractions-chaine"};
const textesDe = svg => (svg.match(/>([^<>]+)</g) || []).map(t => espaces(t.slice(1, -1)).trim()).filter(Boolean);
test("les aides : l'outil de la planche, ce qui est cherché en « ? », la correction écrit tout, jamais de barre oblique", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const f = fiche(c.module);
    const aide = f.aide(c);
    // (« Même exposant » de X7-3 garde la chaîne de la 4e.)
    // (Ajouts de la 3e : « 3 × 10⁻² », « 0,007 = 7 × 10^□ » ont la pile.)
    assert.equal(aide.outil, cle === "X5-1" && c.px && c.px.k ? "t3-pile" : OUTILS[cle], c.texte);
    const svg = AIDES.dessinerImage(aide);
    assert.ok(svg.startsWith("<svg"), c.texte);
    assert.ok(textesDe(svg).some(t => /(^|\D)[?□]($|\D)/.test(t)), `${c.texte} : ce qui est cherché`); // (lot « les derniers ? » : ou « □ »)
    assert.ok(!/\d\s*\/\s*\d/.test(textesDe(svg).join(" ")), `${c.texte} : une barre oblique dans le dessin`);
    const fin = AIDES.dessinerImage(f.image(c));
    assert.ok(!textesDe(fin).some(t => /(^|\D)\?($|\D)/.test(t) && !/facteurs/.test(t) && t !== "?"), `${c.texte} : la correction écrit tout`);
    assert.ok(!/\?/.test(textesDe(fin).join(" ")), `${c.texte} : la correction écrit tout`);
    assert.ok(f.phrase(c).length > 20, `${c.texte} : la phrase`);
  }));
});

test("les textes écrits par la page (leçon, J'écris, phrase) : chaque « / » est une fraction dessinée, jamais une barre oblique", () => {
  // (La relecture de la ceinture, 08/12 : « (10 × 10)/(10 × 10 × … × 10) »
  // et « 1/(10³ × 10⁸) » restaient en barre oblique.) Une fois lues par
  // le motif de la page (defi_calcul_aides.js), il ne reste aucun « / ».
  const motif = new RegExp(/const MOTIF_FRACTION = \/(.*)\/g;/.exec(lire("outils/calcul_mental/defi_calcul_aides.js"))[1], "g");
  assert.equal("4⁹/4² = (4 × 4 × … × 4)/(4 × 4)".replace(motif, "F"), "F = F");
  const reste = t => assert.ok(!String(t).replace(motif, "F").includes("/"), `« ${espaces(t)} »`);
  const textes = (o, dehors = new Set(["image", "cle", "donnees", "px", "ecrite", "solution"])) =>
    typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(x => textes(x)) : o && typeof o === "object" ? Object.entries(o).filter(([k]) => !dehors.has(k)).flatMap(([, v]) => textes(v)) : [];
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.bilan, ...textes(a.ecris), ...textes(a.textes)].forEach(reste);
    tous(cle, 6).forEach(c => {
      [...textes(CORE.ecrisDuCalcul(cle, c)), fiche(c.module).phrase(c)].forEach(reste);
    });
  });
});

test("règle 40 : l'aide ne donne pas la réponse", () => {
  ETOILES.forEach(cle => tous(cle, 10).forEach(c => {
    const vus = textesDe(AIDES.dessinerImage(fiche(c.module).aide(c)));
    const reponses = Array.isArray(c.reponse) ? c.reponse : [c.reponse];
    reponses.forEach((r, i) => {
      const ecrit = espaces(CORE.formaterNombre(r)).replace("-", "−");
      // (Les facteurs comptés restent « ? facteurs ».)
      assert.ok(!vus.some(t => t.startsWith(`${ecrit} facteur`)) || nombres(c.texte).includes(Math.abs(r)), `${cle} : ${c.texte} → « ${ecrit} facteurs »`);
      // (Dans l'arbre, les nombres premiers sont des nœuds : seul le
      // compte est caché. Ailleurs, la réponse n'est jamais écrite.)
      if (cle === "M14-1" && !(c.cases && c.cases.ordre === "libre")) return;
      if (cle === "M14-1") { assert.equal(vus.filter(t => t === "?").length >= 2, true, `${c.texte} : les facteurs cachés`); return; }
      // (Notation scientifique : « 7, ? » — le premier chiffre est la méthode.)
      if (c.module === "X6" && i === 0) { assert.ok(!vus.includes(ecrit), `${cle} : ${c.texte} → ${ecrit}`); return; }
      if (c.module === "X6") return;
      // (« 11⁰ = □ » : le 1 de 11¹, un exposant de l'escalier.)
      if (c.forme === "n-zero") { assert.equal(vus[vus.length - 1], "?", c.texte); return; }
      assert.ok(!vus.includes(ecrit), `${cle} : ${c.texte} → ${ecrit} dans l'aide (${vus.join(" | ")})`);
    });
  }));
  // (L'escalier ne commence jamais à la puissance cherchée : « 4⁻² = 1/□ »
  // part de 4¹.)
  const c = tous("X5-1").find(x => espaces(x.texte) === "4⁻² = 1/□");
  assert.ok(c, "4⁻² = 1/□");
  assert.ok(!textesDe(AIDES.dessinerImage(fiche("X5").aide(c))).includes("16"));
});

test("les dessins neufs se lisent au lecteur d'écran ; l'arbre, l'escalier, la ligne", () => {
  const arbre = fiche("M14").aide(imposé("M14-1", "180 = 2^□ × 3^□ × 5"));
  const svgA = AIDES.dessinerImage(arbre);
  assert.match(svgA, /aria-label="[^"]*180[^"]*"/);
  assert.equal((svgA.match(/<circle/g) || []).length >= 5, true, "les nombres premiers entourés");
  assert.ok(textesDe(svgA).includes("? facteurs 2") && textesDe(svgA).includes("? facteurs 3"));
  const esc = AIDES.dessinerImage(fiche("X5").aide(imposé("X5-1", "10⁻² = □")));
  assert.match(esc, /aria-label="[^"]+"/);
  assert.ok(textesDe(esc).filter(t => t === "÷ 10").length >= 2, "à chaque marche, ÷ 10");
  const ligne = AIDES.dessinerImage(fiche("X6").aide(tous("X6-1").find(x => espaces(x.texte) === "0,00084 = □ × 10^□") || CORE.niveauDe("X6-1").niveau.apprends.calculs.ecris));
  assert.match(ligne, /stroke-dasharray/, "le premier chiffre encadré en pointillés");
  assert.ok(textesDe(ligne).some(t => /premier chiffre/.test(t)));
  // (Ni sauts ni flèches sur la ligne — « j'aime pas, enlève-les », 06/12.)
  assert.doesNotMatch(ligne, /marker-end|→/);
});

test("les erreurs connues : le signe de l'exposant, un rang de trop, a⁰, les exposants multipliés, diviser par un négatif, pas remis en forme, le nombre de l'arbre", () => {
  const d = (c, v) => (CORE.diagnostiquer(c, v, String(v)) || {}).nom;
  assert.deepEqual(fiche("M14").erreurs.map(x => x.c), [15]);
  assert.deepEqual(fiche("X5").erreurs.map(x => x.c), [9, 10, 11, 12, 13]);
  assert.deepEqual(fiche("X6").erreurs.map(x => x.c), [9, 10, 12, 14]);
  assert.deepEqual(fiche("X7").erreurs.map(x => x.c), [2, 4, 5, 9, 12, 13]);
  const c1 = imposé("X5-1", "10⁻² = □");
  assert.equal(d(c1, 100), "le signe de l’exposant");
  assert.equal(d(c1, 0.001), "un rang de trop ou de moins");
  const zero = tous("X5-1").find(c => c.forme === "n-zero");
  assert.equal(d(zero, 0), "un nombre à la puissance 0");
  const div = imposé("X5-2", "10⁶ ÷ 10⁻² = 10^□");
  assert.equal(d(div, 4), "diviser par un négatif");
  const sci = CORE.niveauDe("X6-1").niveau.apprends.calculs.ecris;
  assert.equal((CORE.diagnostiquer(sci, [8.4, 4], "8,4/4") || {}).nom, "le signe de l’exposant");
  const forme = imposé("X6-2", "(5 × 10⁴) × (6 × 10²) = □ × 10^□");
  assert.equal((CORE.diagnostiquer(forme, [30, 6], "30/6") || {}).nom, "pas remis en forme");
  // (Les exposants multipliés en notation scientifique : 10⁴ × 10² lu 10⁸ —
  // aucun X6-2 n'y échappait avant la relecture de la suite, le 08/12.)
  assert.equal((CORE.diagnostiquer(forme, [3, 8], "3/8") || {}).nom, "les exposants multipliés ou divisés");
  tous("X6-2").forEach(c => {
    const faux = c.px.p * c.px.q;
    if (faux === c.px.n || faux === -c.px.n) return;
    assert.equal((CORE.diagnostiquer(c, [c.px.a, faux], `${c.px.a}/${faux}`) || {}).nom, "les exposants multipliés ou divisés", c.texte);
  });
  const m14 = imposé("M14-1", "180 = 2^□ × 3^□ × 5");
  assert.equal((CORE.diagnostiquer(m14, [4, 9], "4/9") || {}).nom, "le nombre de l’arbre au lieu de l’exposant");
});

// ------------------------------------------------------------- J'apprends

test("J'apprends : « On te montre » à une case (règle 34), J'écris pas à pas, une égalité sans mot, un bilan court ; les exemples ne reviennent pas", () => {
  const montres = {"M14-1": "72 = 2³ × 3^□", "F7-2": "54/72 = □/4", "X5-1": "2⁻³ = 1/□", "X7-3": "2³ ÷ 2⁷ = 2^□",
    "X5-2": "10⁴ × 10⁻⁶ = 10^□", "X6-1": "347 200 = □ × 10⁵", "X6-2": "(3 × 10⁻²) × (2 × 10⁷) = 6 × 10^□"};
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.equal(espaces(a.represente.texte), montres[cle], cle);
    assert.equal(CORE.nombreDeCases(a.represente.texte), 1, `${cle} : une case`);
    assert.equal(a.ecris.dessins.length, a.ecris.etapes.length + 1, `${cle} : un dessin par étape, puis le dessin fini`);
    assert.ok(a.bilan.length < 300, `${cle} : un bilan court (${a.bilan.length})`);
    assert.doesNotMatch(a.ecris.consigne || "", /[A-Za-zÀ-ÖØ-öø-ÿ]{2,}/, `${cle} : J'écris annonce sans mot`);
    const textes = [a.calculs.montre, a.calculs.ecris].map(c => espaces(c.texte));
    for (let g = 1; g <= 200; g += 1) assert.ok(!tenter(cle, g).some(c => textes.includes(espaces(c.texte))), `${cle} #${g}`);
    // (Un J'écris tiré existe, de la sorte de la leçon.)
    const e = CORE.ecrisTire(cle, {graine: 5});
    assert.ok(e && e.calcul.forme === a.calculs.ecris.forme, `${cle} : J'écris tiré`);
  });
});

test("J'écris de chaque calcul : une égalité sans mot, chaque ligne juste, une case par ligne dans l'ordre, rien qui dévoile", () => {
  let n = 0;
  ETOILES.forEach(cle => tous(cle, 20).forEach(c => {
    const e = CORE.ecrisDuCalcul(cle, c);
    assert.ok(e, `${cle} : ${c.texte} sans J'écris`);
    assert.doesNotMatch(e.consigne || "", /[A-Za-zÀ-ÖØ-öø-ÿ]{2,}/, `${cle} : ${espaces(e.consigne)}`);
    const reponses = Array.isArray(c.reponse) ? c.reponse : [c.reponse];
    // (Plusieurs cases : les lignes trouvent les cases dans l'ordre, sans
    // ligne finale.)
    if (reponses.length > 1) {
      const trouves = e.etapes.map(s => s.reponse);
      const voulus = c.cases && c.cases.ordre === "libre" ? [...c.attendus].sort((x, y) => x - y) : c.attendus || c.reponse;
      assert.deepEqual(c.cases && c.cases.ordre === "libre" ? [...trouves].sort((x, y) => x - y) : trouves.map(Number), voulus.map(Number), `${cle} : ${c.texte}`);
    }
    e.etapes.forEach(s => {
      const t = espaces(s.texte);
      if (!(t.includes("□") && t.includes("=")) || (cle === "F7-2" && /□\/□/.test(t))) return;
      assert.ok(verifier({texte: s.texte, reponse: s.reponse}).ok, `${cle} J'écris : ${t} → ${s.reponse}`);
      n += 1;
    });
    // (Rien qui dévoile : ni la consigne ni une ligne n'écrit la réponse
    // avant sa case — une ligne qui la cherche avec « □ », oui.)
    // (Une seule case : la consigne ne l'écrit pas. Plusieurs : chaque
    // ligne trouve la sienne, plus haut.)
    if (reponses.length === 1) reponses.forEach(r => {
      const ecrit = espaces(CORE.formaterNombre(r)).replace("-", "−");
      if (nombres(c.texte).some(x => CORE.memeNombre(x, Math.abs(r)))) return;
      assert.ok(!new RegExp(`(^|[^\\d,])${ecrit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\d,])`).test(espaces(e.consigne || "")) || cle === "M14-1",
        `${cle} : ${c.texte} → ${ecrit} dans « ${espaces(e.consigne)} »`);
    });
  }));
  assert.ok(n > 1000, `${n} lignes vérifiées`);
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

test("plusieurs cases : la réponse écrite (la correction), une case par « / », relue juste ; aucune fraction ne revient deux fois dans une série", seul(1, () => {
  ETOILES.forEach(cle => {
    for (let graine = 1; graine <= 300; graine += 1) {
      const serie = CORE.genererSerie(cle, {graine});
      assert.equal(new Set(serie.map(c => c.cle)).size, serie.length, `${cle} graine ${graine} : aucune répétition`);
      [...serie, ...CORE.genererTentative(cle, {graine})].forEach(c => {
        if (!CORE.enPlusieursCases(c)) return;
        const ecrite = CORE.reponseEcrite(c);
        assert.equal(ecrite.split("/").length, c.attendus.length, `${c.texte} : ${ecrite}`);
        assert.ok(CORE.estJuste(c, CORE.lireReponseDe(c, ecrite), ecrite), `${c.texte} : ${ecrite}`);
        assert.doesNotMatch(ecrite, /\./, `${c.texte} : la virgule, pas le point`);
      });
    }
  });
}));

test("J'écris de la leçon : une égalité sans mot à chaque ligne (sa sorte : tests/defi-calcul-lot-3a-lecons.test.mjs)", () => {
  ETOILES.forEach(cle => {
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    [lecon.ecris.consigne, ...lecon.ecris.etapes.map(e => e.texte)].forEach(t => {
      assert.match(espaces(t), /=/, `${cle} : ${t}`);
      assert.doesNotMatch(espaces(t).replace(/𝑥/g, ""), /[A-Za-zÀ-ÿ]{2,}/, `${cle} : ${t}`);
    });
  });
});
