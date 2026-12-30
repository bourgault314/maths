// Lot « la première » de Défi calcul (16/12/2026), lot A : l'étage 11, « La
// première » (ceinture noire, 2e dan), cachée sans réglage du professeur.
// Neuf étoiles en deux lignes : Suites (S1, quatre) et Second degré (Q1,
// cinq). Cinq modules réservés, sans étoile, pour les lots suivants :
// Dérivation (V1, six), Exponentielle (V2, deux), Trigonométrie (T1, trois),
// Produit scalaire et cercles (W1, trois), Les quatre calculs d'évolution
// (P9, une). La version monte à 27 : sept modules neufs, des mots neufs au
// journal des calculs ratés (la deuxième table).
//  - Ce qui fait foi : DEFI-CALCUL-SECONDE-VERIFIEE-ET-PREMIERE.md (la carte
//    et les aides) et RELECTURE-FABLE-CORRECTIONS-AVANT-CODE.md (P1 à P21).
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
const espaces = t => String(t).replace(/[  ]/g, " ");
const SERIES = 2000;
const ETOILES = ["S1-1", "S1-2", "S1-3", "S1-4", "Q1-1", "Q1-2", "Q1-3", "Q1-4", "Q1-5"];
const NOMS = ["Suite arithmétique", "Suite géométrique", "Suite définie par récurrence", "Somme de termes d’une suite",
  "Le discriminant", "Les racines avec Δ", "Somme et produit des racines", "Factoriser avec les racines", "Forme canonique"];
const LONGUEURS = {"S1-1": 7, "S1-2": 6, "S1-3": 8, "S1-4": 6, "Q1-1": 8, "Q1-2": 6, "Q1-3": 6, "Q1-4": 6, "Q1-5": 6};
const TOURS = [6, 6, 6, 6, 8, 5, 6, 6, 6];
// (La touche « − » : là où une réponse peut être négative ; « Sommes de
// termes » n'en a jamais.)
const SIGNEES = ["S1-1", "S1-2", "S1-3", "Q1-1", "Q1-2", "Q1-3", "Q1-4", "Q1-5"];
const RESERVES = {V1: 6, V2: 2, T1: 3, W1: 3, P9: 1};
const fiche = id => CORE.MODULES.find(m => m.id === id);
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
// Les nombres écrits dans un énoncé : les indices (u₁₀) et les exposants à part.
const nombres = texte => (espaces(texte).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, " ").replace(/(\d) (?=\d{3}\b)/g, "$1").match(/\d+(?:,\d+)?/g) || [])
  .map(x => Number(x.replace(",", ".")));

// ------------------------------------------------------------- la carte

test("« La première » : deux lignes, neuf étoiles, palier 11 ; cinq modules réservés ; la version 27", () => {
  // (Lot B : « Dérivation » et « Exponentielle » suivent — voir le test du lot B.)
  assert.deepEqual(CORE.LIGNES[11].slice(0, 2).map(([nom]) => espaces(nom)), ["Suites", "Second degré"]);
  assert.deepEqual(CORE.LIGNES[11].slice(0, 2).map(([, cles]) => [...cles]), [["S1-1", "S1-2", "S1-3", "S1-4"], ["Q1-1", "Q1-2", "Q1-3", "Q1-4", "Q1-5"]]);
  assert.deepEqual(CORE.ORDRE.filter(c => /^(S1|Q1)-/.test(c)), ETOILES);
  assert.equal(CORE.ORDRE.indexOf("S1-1"), CORE.ORDRE.indexOf("Q1-5") - 8);
  ETOILES.forEach((cle, i) => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, 11, cle);
    assert.equal(espaces(CORE.nomCompetence(module.id, niveau.n)), NOMS[i], cle);
  });
  ["S1", "Q1", ...Object.keys(RESERVES)].forEach(id => assert.ok(P.CODES.includes(id), id));
  Object.entries(RESERVES).forEach(([id, places]) => {
    assert.ok(fiche(id), id);
    assert.equal(P.NIVEAUX[id], places, `${id} : ${places} places`);
    // (Lot C : T1, W1, P9 construits à leur tour — plus aucune place vide ; voir le test du lot C.)
  });
  assert.equal(P.VERSION, 36); // (lot « la proportionnalité au CM1 et au CM2 » : 28)
  assert.equal(CORE.VERSION_CARTE, 36);
});

test("ouverte sans réglage (lot « ouvrir la première ») ; réglée à 11, « La première » a neuf étoiles", () => {
  const carte = CORE.carte();
  const sans = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-16"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const onze = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-16", palier: 11});
  const premiere = onze.etages.find(e => e.etage === 11);
  assert.equal(premiere.lignes.slice(0, 2).reduce((s, l) => s + l.etoiles.length, 0), 9);
  assert.deepEqual(premiere.lignes.slice(0, 2).map(l => l.etoiles.length), [4, 5]);
  assert.equal(P.SEUILS.seance.paliers, 11, "le défaut (lot « ouvrir la première »)");
  assert.equal(P.SEUILS.seance.etagesMax, 11);
  assert.equal(P.SEUILS.ceintures.nombre, 11);
  assert.ok(P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-16", palier: 12}).etages.every(e => e.etage <= 11), "un réglage hors des choix : le défaut");
});

test("la page : l'adresse de cache montée ; les copies du professeur identiques ; VERSION ; le serveur accepte l'étage 11", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
  assert.match(lire("_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$/m);
  const applis = lire("_serveur/public/lib/applis.php");
  assert.match(applis, /\[11, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10\]/);
  // (Le serveur se dépose avant la page : une page de version 26 encore
  // ouverte écrit toujours.)
  assert.match(applis, /'version_min' => 29/); // (lot « la proportionnalité au CM1 et au CM2 » : 27)
  ["S1", "Q1", "V1", "V2", "T1", "W1", "P9"].forEach(id => assert.match(applis, new RegExp(`\\|${id}[|)]`), id));
  // (Cachée au lot « la première » ; ouverte au lot « ouvrir la première ».)
  assert.match(lire("_serveur/public/prof/index.php"), /\[11, "Ceinture noire, 2e dan · première spé", "[^"]*"\]/);
});

test("le tour des retours : figé pour les neuf étoiles", () => {
  assert.deepEqual(ETOILES.map(cle => CORE.tourDeRetour(cle)), TOURS);
  ETOILES.forEach(cle => assert.equal(CORE.tourDeRetour(cle), CORE.tourDeRetourCalcule(cle), cle));
});

// ------------------------------------------------------------- les écritures

test("les textes : le 𝑥 rond, les indices en petit, aucun « ^chiffre », jamais de barre oblique hors de q = 1/2 ; le journal : 39 morceaux au plus", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    assert.doesNotMatch(c.texte, /\^\d/, c.texte);
    assert.doesNotMatch(c.texte, /[a-wyz]\d|\dx\b|(^|[^A-Za-zé])x(?![a-z])/, `${c.texte} : le 𝑥 rond`);
    assert.doesNotMatch(c.texte, /u_|u\d|u\(n/, `${c.texte} : l'indice en petit`);
    assert.doesNotMatch(espaces(c.texte).replace("q = 1/2", ""), /\//, c.texte);
    const m = P.enMorceaux(c.texte);
    assert.ok(m, `${c.texte} : un mot hors des deux tables`);
    assert.ok(m.length <= 39, `${c.texte} : ${m.length} morceaux`);
  }));
});

// ------------------------------------------------------------- le hasard

// Les sortes de moins de 30 calculs : de tête, il n'y en a pas plus (des
// sommes qui tombent juste, des racines entières ou moitiés).
const PAUVRES = {
  "S1-4": {"sm-entiers": 20, "sm-geo": 15}, // (1 + 2 + … + n : n de 5 à 24)
  "Q1-2": {"rd-deux": 23, "rd-neg": 20}, // (a = 2 : une racine entière, une moitié ; Δ et √Δ jamais une racine)
  "Q1-4": {"fr-carres": 15}
};
test("2 000 « Je tente » par étoile : chaque sorte deux fois, chaque modèle, rien de pareil, jamais deux fois la même réponse", () => {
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
      const axes = new Set(t.flatMap(c => CORE.axesTentative(cle, c)));
      cible.forEach(a => assert.ok(axes.has(a), `${cle} #${g} : ${a}`));
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : deux fois le même calcul`);
      assert.equal(new Set(t.map(cleReponse)).size, t.length, `${cle} #${g} : deux fois la même réponse (règle 3)`);
      // (Règle 4 : jamais 0 en réponse seule ; pas deux 1.)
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
    if (sortes.some(s => s.rare)) assert.ok(rareVu > SERIES / 2, `${cle} : le rare sort (${rareVu})`);
    parModele.forEach((m, k) => assert.ok(m.series.size >= SERIES * 0.05, `${cle} « ${k} » : ${m.series.size} séries`));
    parSorte.forEach((textes, forme) => {
      const pauvre = (PAUVRES[cle] || {})[forme];
      assert.ok(textes.size >= (pauvre || 30), `${cle} ${forme} : ${textes.size} calculs`);
    });
    lignes.push(`\n${cle} (${NOMS[ETOILES.indexOf(cle)]}) — ${SERIES} « Je tente »`);
    [...parModele].sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([k, m]) => {
      const [sorte, modele] = k.split("|");
      lignes.push(`| ${sorte} | ${modele} | ${m.fois} | ${m.exemples.join(" · ")} |`);
    });
  });
  if (process.env.TABLEAU) console.log(lignes.join("\n"));
});

test("chaque calcul : juste (vérificateur indépendant), rien qui se lit dans l'énoncé, l'erreur typique donne un autre nombre", () => {
  let n = 0;
  ETOILES.forEach(cle => {
    tous(cle, 40).forEach(c => {
      const v = verifier(c);
      assert.ok(v.ok, `${cle} : ${c.texte} → ${cleReponse(c)} (${v.detail})`);
      n += 1;
      // (Règle 16. Exception : « le sommet d'une forme canonique » — lire
      // (α ; β) dans a(𝑥 − α)² + β est la sorte, au signe de α près.)
      if (c.forme !== "fc-sommet") {
        const ecrits = nombres(espaces(c.texte).replace(/u[₀-₉ₙ₊]+/g, " "));
        reponsesDe(c).forEach(r => assert.ok(!ecrits.some(x => CORE.memeNombre(x, Math.abs(r))), `${cle} : ${c.texte} → ${r} se lit dans l'énoncé`));
      }
      // (Règle 8 : chaque erreur typique notée donne un autre nombre.)
      Object.entries(c.donnees || {}).forEach(([k, x]) => {
        if (["modele", "rare"].includes(k)) return;
        if (typeof x === "number" && x !== -999 && reponsesDe(c).length === 1) assert.ok(!CORE.memeNombre(x, c.reponse), `${cle} : ${c.texte}, ${k} = la réponse`);
        if (Array.isArray(x) && Array.isArray(c.attendus) && x.length === c.attendus.length) assert.ok(!x.every((y, i) => CORE.memeNombre(y, c.attendus[i])), `${cle} : ${c.texte}, ${k} = la réponse`);
      });
    });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(c).ok, c.texte));
  });
  assert.ok(n > 2500, `${n} calculs`);
  // (Il refuse ce qui est faux : la raison au signe près, u₁₀ compté depuis
  // u₁, Δ sans le signe de c, les racines dans le mauvais sens.)
  const v = (texte, r, module = "Q1") => verifier(Array.isArray(r) ? {module, texte, reponse: r, attendus: r} : {module, texte, reponse: r}).ok;
  assert.equal(v("u₀ = 7 ; r = 3 ; u₁₀ = □", 37, "S1"), true);
  assert.equal(v("u₀ = 7 ; r = 3 ; u₁₀ = □", 34, "S1"), false);
  assert.equal(v("u₁ = 2 ; u₄ = 54 ; q = □", 3, "S1"), true);
  assert.equal(v("u₁ = 12 ; u₃ = 300 ; q = □", 5, "S1"), false, "q² = 25 : 5 ou −5");
  assert.equal(v("u₀ = 2 ; uₙ₊₁ = 3uₙ − 1 ; u₂ = □", 14, "S1"), true);
  assert.equal(v("1 + 2 + 3 + … + 20 = □", 210, "S1"), true);
  assert.equal(v("1 + 2 + 4 + … + 32 = □", 63, "S1"), true);
  assert.equal(v("𝑥² − 5𝑥 + 6 : Δ = □", 1), true);
  assert.equal(v("𝑥² − 6𝑥 − 2 : Δ = □", 28), false);
  assert.equal(v("2𝑥² − 𝑥 − 3 = 0 ; 𝑥 = □ ou 𝑥 = □", [-1, 1.5]), true);
  assert.equal(v("2𝑥² − 𝑥 − 3 = 0 ; 𝑥 = □ ou 𝑥 = □", [1, -1.5]), false);
  assert.equal(v("−𝑥² + 4 = −(𝑥 □)(𝑥 □)", [2, -2]), true);
  assert.equal(v("𝑥² + 6𝑥 + 5 = (𝑥 □)² □", [3, -4]), true);
  assert.equal(v("𝑥² + 6𝑥 + 5 = (𝑥 □)² □", [-3, -4]), false);
  assert.equal(v("parabole 𝑦 = 3(𝑥 − 4)² − 5 : sommet (□ ; □)", [-4, -5]), false);
});

test("la couverture : les signes et les pièges dans chaque « Je tente »", seul(3, () => {
  for (let g = 1; g <= 200; g += 1) {
    // Suite arithmétique : une raison négative.
    assert.ok(tenter("S1-1", g).some(c => c.donnees.r < 0 || /r = −/.test(espaces(c.texte)) || c.reponse < 0), `S1-1 #${g} : un négatif`);
    // Récurrence : l'indice dans le calcul.
    assert.equal(tenter("S1-3", g).filter(c => c.forme === "rc-indice").length, 2, `S1-3 #${g}`);
    // Le discriminant : un Δ négatif, un a négatif.
    const q11 = tenter("Q1-1", g);
    assert.ok(q11.some(c => c.reponse < 0) && q11.some(c => c.reponse > 0), `Q1-1 #${g} : Δ des deux signes`);
    // Les racines : des racines des deux signes.
    const q12 = tenter("Q1-2", g).flatMap(reponsesDe);
    assert.ok(q12.some(x => x < 0) && q12.some(x => x > 0), `Q1-2 #${g}`);
  }
  // (La touche « , » : là où une réponse peut être décimale.)
  ETOILES.forEach(cle => tous(cle).forEach(c => {
    if (reponsesDe(c).some(x => !Number.isInteger(x))) assert.equal(CORE.niveauDe(cle).niveau.virgule, true, `${cle} : ${c.texte}, la virgule`);
  }));
  ETOILES.forEach(cle => tous(cle, 4).forEach(c => assert.equal(CORE.signeDuTexte(c.module, c.texte, c.niveau), SIGNEES.includes(cle), `${cle} : ${c.texte}`)));
}));

test("de tête : des nombres petits", () => {
  // (« 1 + 10 + 100 + 1 000 » : 1 111, de tête.)
  ETOILES.forEach(cle => tous(cle).forEach(c => reponsesDe(c).forEach(r => assert.ok(Math.abs(r) <= 1111, `${c.texte} → ${r}`))));
  tous("S1-2").forEach(c => assert.ok(Number.isInteger(c.reponse), c.texte));
  tous("Q1-1").forEach(c => assert.ok(Math.abs(c.reponse) <= 200, c.texte));
});

test("la variété : le calcul le plus fréquent, et deux « Je tente » de suite", seul(2, () => {
  const plafonds = {"S1-4": 120, "Q1-4": 60};
  const suites = {"S1-4": 0.5, "Q1-4": 0.15};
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
test("les aides : ce qui est cherché en « ? », la correction écrit tout, jamais de barre oblique hors de 1/2", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const f = fiche(c.module);
    const aide = f.aide(c);
    assert.ok(aide, `${c.texte} : une aide`);
    const svg = AIDES.dessinerImage(aide);
    assert.ok(svg.startsWith("<svg"), c.texte);
    assert.ok(textesDe(svg).some(t => /[?□]/.test(t)), `${c.texte} : ce qui est cherché`);
    assert.ok(!/\d\s*\/\s*\d/.test(textesDe(svg).join(" ").replace(/1\/2/g, "")), `${c.texte} : une barre oblique dans le dessin (${textesDe(svg).join(" | ")})`);
    assert.match(svg, /aria-label="[^"]{10,}"/, `${c.texte} : se lit au lecteur d'écran`);
    const fin = AIDES.dessinerImage(f.image(c));
    assert.ok(!/\?/.test(textesDe(fin).filter(t => !/[A-Za-zé]{3,}/.test(t)).join(" ")), `${c.texte} : la correction écrit tout (${textesDe(fin).join(" | ")})`);
    assert.ok(f.phrase(c).length > 20, `${c.texte} : la phrase`);
  }));
});

// (Un exposant, « Δ = 7² », s'écrit à part, plus petit et plus haut : ce
// n'est pas un nombre de la réponse.)
const sansExposants = svg => svg.replace(/<tspan dy="-[^"]*"[^>]*>[^<]*<\/tspan>/g, "");
test("règle 40 : l'aide ne donne pas la réponse", () => {
  ETOILES.forEach(cle => tous(cle, 10).forEach(c => {
    const vus = textesDe(sansExposants(AIDES.dessinerImage(fiche(c.module).aide(c))));
    const tout = ` ${vus.join(" | ")} `;
    reponsesDe(c).forEach(r => {
      if (nombres(c.texte).some(x => CORE.memeNombre(x, Math.abs(r)))) return;
      const ecrit = espaces(CORE.formaterNombre(r)).replace("-", "−");
      assert.ok(!vus.includes(ecrit) && !new RegExp(`= ${ecrit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |\\||$)`).test(tout),
        `${cle} : ${c.texte} → ${ecrit} dans l'aide (${vus.join(" | ")})`);
    });
  }));
});

// ------------------------------------------------------------- J'apprends

const MONTRES = {"S1-1": "u₀ = 7 ; r = 3 ; u₁₀ = □", "S1-2": "u₀ = 3 ; q = 2 ; u₄ = □", "S1-3": "u₀ = 2 ; uₙ₊₁ = 3uₙ − 1 ; u₂ = □",
  "S1-4": "1 + 2 + 3 + … + 20 = □", "Q1-1": "𝑥² − 5𝑥 + 6 : Δ = □", "Q1-2": "𝑥² − 𝑥 − 6 = 0 ; 𝑥 = −2 ou 𝑥 = □",
  "Q1-3": "𝑥² − 7𝑥 + 10 = 0, une racine 2 ; l’autre : □", "Q1-4": "𝑥² + 𝑥 − 12 = (𝑥 □)(𝑥 − 3)", "Q1-5": "𝑥² + 6𝑥 + 5 = (𝑥 □)² − 4"};
const PHRASES_MONTRE = {
  "S1-1": "De u₀ à u₁₀ : 10 sauts de 3.",
  "S1-2": "4 fois × 2 : × 16.",
  "S1-3": "Un terme fabrique le suivant : u₁ d’abord.",
  "S1-4": "Deux fois la somme : 20 paires de 21.",
  "Q1-1": "a, b, c d’abord, avec leurs signes.",
  "Q1-2": "Δ = 25 = 5² : (1 − 5) ÷ 2 et (1 + 5) ÷ 2.",
  "Q1-3": "Le produit des racines : c ÷ a = 10.",
  "Q1-4": "Les racines −4 et 3 : dans chaque parenthèse, 𝑥 moins une racine.",
  "Q1-5": "Dans la parenthèse : la moitié de 6. Puis 5 = 9 − 4."
};
test("J'apprends : « On te montre » à une case (règle 34), un dessin par étape, un bilan court ; les exemples ne reviennent pas", () => {
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.equal(espaces(a.represente.texte), MONTRES[cle], cle);
    assert.equal(espaces(a.represente.consigne), PHRASES_MONTRE[cle], `${cle} : la phrase de « On te montre »`);
    assert.equal(CORE.nombreDeCases(a.represente.texte), 1, `${cle} : une case`);
    assert.equal(a.ecris.dessins.length, a.ecris.etapes.length + 1, `${cle} : un dessin par étape, puis le dessin fini`);
    assert.ok(a.bilan.length < 330, `${cle} : un bilan court (${a.bilan.length})`);
    // (J'écris n'est pas le calcul de « On te montre ».)
    const trinome = t => (cle.startsWith("Q1") ? espaces(t).split(/ = 0| : | = −?\d*\(/u)[0] : espaces(t));
    assert.notEqual(trinome(a.calculs.ecris.texte), trinome(a.calculs.montre.texte), `${cle} : J'écris refait « On te montre »`);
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
    const trouves = e.etapes.map(s => Number(s.reponse)).filter(x => !Number.isNaN(x));
    const ecrits = [e.consigne || "", ...e.etapes.map(s => s.texte)].flatMap(t => nombres(espaces(t).replace(/u[₀-₉ₙ₊]+/g, " ")));
    // (« Factoriser avec les racines » : les racines −5 et 3 trouvées, la case
    // écrit l'opposé, 𝑥 + 5.)
    reponsesDe(c).forEach(x => assert.ok(trouves.some(y => CORE.memeNombre(x, y) || CORE.memeNombre(-x, y)) || ecrits.some(y => CORE.memeNombre(Math.abs(x), y)),
      `${cle} : ${c.texte}, ${x} trouvé (${trouves})`));
    e.etapes.forEach(s => {
      assert.equal(CORE.nombreDeCases(s.texte), 1, `${cle} J'écris : ${espaces(s.texte)}`);
      n += 1;
    });
  }));
  assert.ok(n > 500, `${n} lignes`);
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

test("plusieurs cases : la réponse écrite, relue juste ; dans les calculs ratés, le texte et la réponse relus comme à l'écran", seul(1, () => {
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
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 6; g += 1) {
      CORE.genererTentative(cle, {graine: g * 7919}).forEach(c => {
        const p = P.noterRate(P.creerParcours(), {module: c.module, niveau: c.niveau, texte: c.texte, ecrit: "7", attendue: CORE.ecrireReponse(c, c.reponse), activite: 1},
          {aujourdhui: "2026-12-16", minute: 600});
        const [lu] = P.ratesDe(p.rates);
        assert.ok(lu, `${c.texte} : pas gardé`);
        assert.equal(lu.texte, c.texte, `${c.texte} : relu « ${lu.texte} »`);
        assert.equal(lu.attendue, CORE.reponseLisible(c, CORE.ecrireReponse(c, c.reponse)), c.texte);
      });
    }
  });
}));
