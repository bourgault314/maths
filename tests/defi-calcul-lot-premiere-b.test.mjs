// Lot « la première » de Défi calcul (16/12/2026), partie B : les lignes
// « Dérivation » (V1, six étoiles) et « Exponentielle » (V2, deux) de
// l'étage 11, dans les places réservées au lot A. Pas de montée de version :
// les places et les mots du journal étaient déjà là.
//  - Ce qui fait foi : DEFI-CALCUL-SECONDE-VERIFIEE-ET-PREMIERE.md (lignes 3
//    et 4) et RELECTURE-FABLE-CORRECTIONS-AVANT-CODE.md (P1, P2, P3, P6,
//    P10, P17, P18, P19, P21).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {part, seul} = require("./morceaux.cjs").morceaux(2); // (un fichier long : en CI, il se partage entre 2 lancements)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const SERIES = 2000;
// (Lot « les mots des programmes » : le texte serré du journal, comme pour le repère.)
const serre = t => String(t).replace(/, /g, ",").replace(/[ \u00a0]; /g, ";").replace(/[ \u00a0]: /g, ":");
const ETOILES = ["V1-1", "V1-2", "V1-3", "V1-4", "V1-5", "V1-6", "V2-1", "V2-2"];
const NOMS = ["Taux de variation", "Dériver les fonctions usuelles", "Dériver un polynôme", "Nombre dérivé", "Dériver un produit, un quotient, une puissance", "Équation de la tangente",
  "Exponentielle : règles de calcul, équations", "Dériver avec l’exponentielle"];
const LONGUEURS = {"V1-1": 6, "V1-2": 7, "V1-3": 7, "V1-4": 6, "V1-5": 8, "V1-6": 6, "V2-1": 8, "V2-2": 7};
const TOURS = [5, 5, 5, 4, 5, 5, 8, 4];
const SIGNEES = ETOILES;
const RESERVES = {T1: 3, W1: 3, P9: 1};
const fiche = id => CORE.MODULES.find(m => m.id === id);
const cleReponse = c => JSON.stringify(c.attendus || c.reponse);
// (Une fraction réponse, « □/□ », se lit [numérateur, dénominateur].)
const fractionDe = c => (typeof c.ecrite === "string" && /^[−-]?\d+\/\d+$/.test(c.ecrite) && !Array.isArray(c.attendus) ? c.ecrite.replace("−", "-").split("/").map(Number) : null);
const reponsesDe = c => (Array.isArray(c.attendus) ? c.attendus : fractionDe(c) || (Array.isArray(c.reponse) ? c.reponse : [c.reponse]));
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
// Les nombres écrits dans un énoncé, sans les exposants.
const nombres = texte => (espaces(texte).replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, " ").replace(/(\d) (?=\d{3}\b)/g, "$1").match(/\d+(?:,\d+)?/g) || [])
  .map(x => Number(x.replace(",", ".")));
// Règle 16, les exceptions déclarées (la leçon est la case qui recopie) :
// « l'exposant descend » (𝑥⁵ → 5𝑥⁴), « b𝑥 donne b » (le polynôme), la
// pente donnée de la tangente.
const RECOPIE = {"tx-inv": [0], "nd-frac": [0], "us-bas": [0], "us-puis": [0], "po-deux": [1], "po-trois": [2], "po-trou": [2], "po-tiers": [2], "tg-donne": [0]};

// ------------------------------------------------------------- la carte

test("« La première » : quatre lignes, dix-sept étoiles ; « Dérivation » et « Exponentielle » dans leurs places ; trois modules encore réservés ; la version 28 (celle de la proportionnalité)", () => {
  // (Lot C : « Trigonométrie », « Produit scalaire et cercles », « Évolutions » suivent — voir le test du lot C.)
  assert.deepEqual(CORE.LIGNES[11].slice(0, 4).map(([nom]) => espaces(nom)), ["Suites", "Second degré", "Dérivation", "Exponentielle"]);
  assert.deepEqual(CORE.LIGNES[11].slice(2, 4).map(([, cles]) => [...cles]), [["V1-1", "V1-2", "V1-3", "V1-4", "V1-5", "V1-6"], ["V2-1", "V2-2"]]);
  assert.deepEqual(CORE.ORDRE.filter(c => /^(V1|V2)-/.test(c)), ETOILES);
  assert.equal(CORE.ORDRE.indexOf("V1-1"), CORE.ORDRE.indexOf("Q1-5") + 1);
  ETOILES.forEach((cle, i) => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, 11, cle);
    assert.equal(espaces(CORE.nomCompetence(module.id, niveau.n)), NOMS[i], cle);
  });
  // (Les places du lot A : V1 six, V2 deux — rien ne bouge dans la progression.)
  assert.equal(P.NIVEAUX.V1, 6);
  assert.equal(P.NIVEAUX.V2, 2);
  Object.entries(RESERVES).forEach(([id, places]) => {
    assert.equal(P.NIVEAUX[id], places, `${id} : ${places} places`);
  });
  assert.equal(P.VERSION, 36);
  assert.equal(CORE.VERSION_CARTE, 36);
  // (Fable P21 : « Dériver avec l'exponentielle » attend « Produit et quotient ».)
  assert.equal(CORE.carte().dabord["V2-2"], "V1-5");
});

test("ouverte sans réglage (lot « ouvrir la première ») ; réglée à 11, « La première » a dix-sept étoiles", () => {
  const carte = CORE.carte();
  const sans = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-16"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const onze = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-16", palier: 11});
  const premiere = onze.etages.find(e => e.etage === 11);
  assert.equal(premiere.lignes.slice(0, 4).reduce((s, l) => s + l.etoiles.length, 0), 17);
  assert.deepEqual(premiere.lignes.slice(0, 4).map(l => l.etoiles.length), [4, 5, 6, 2]);
});

test("la page : l'adresse de cache montée ; les copies du professeur identiques ; le serveur : plus de place pour les clés", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides", "retenir"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261226-4`)));
  assert.match(page, /defi_calcul\.css\?v=20261226-2/);
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
  const applis = lire("_serveur/public/lib/applis.php");
  assert.match(applis, /'cles_max' => 4000,/);
});

// ------------------------------------------------------------- les écritures

test("les textes : le 𝑥 rond, aucun « ^chiffre », l'exposant qui a une lettre entre parenthèses ; le journal : 39 morceaux au plus", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    assert.doesNotMatch(c.texte, /\^\d/, c.texte);
    assert.doesNotMatch(c.texte, /[a-df-wyz]\d|\dx\b|(^|[^A-Za-zé])x(?![a-z])/, `${c.texte} : le 𝑥 rond`);
    assert.doesNotMatch(espaces(c.texte).replace(/\^\([^()]*\)/g, ""), /\^[^□]/, `${c.texte} : un exposant sans parenthèses`);
    const m = P.enMorceaux(c.texte);
    assert.ok(m, `${c.texte} : un mot hors des deux tables`);
    // (Lot « les mots des programmes » : « f(2) = 9, f ′(2) = −2 ; tangente : 𝑦 = □𝑥 □ » passe 39 morceaux ;
    // le journal le garde serré, « f(2) = 9,f ′(2) = −2;tangente:𝑦 = □𝑥 □ », comme le repère.)
    assert.ok(m.length <= 39 || (c.forme === "tg-donne" && P.enMorceaux(serre(c.texte)).length <= 39), `${c.texte} : ${m.length} morceaux`);
  }));
});

// ------------------------------------------------------------- le hasard

// Les sortes de moins de 30 calculs : de tête, il n'y en a pas plus (des
// sommes qui tombent juste, des racines entières ou moitiés).
const PAUVRES = {"V1-2": {"us-puis": 12, "us-bas": 20, "us-racine": 9}, "V2-1": {"rg-puiss": 25}, "V2-2": {"dv-rare": 20}};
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
      // (Règle 16, sauf les cases déclarées : RECOPIE.)
      const ecrits = nombres(c.texte);
      reponsesDe(c).forEach((r, i) => {
        if ((RECOPIE[c.forme] || []).includes(i)) return;
        assert.ok(!ecrits.some(x => CORE.memeNombre(x, Math.abs(r))), `${cle} : ${c.texte} → ${r} se lit dans l'énoncé`);
      });
      // (Règle 8 : chaque erreur typique notée donne un autre nombre.)
      Object.entries(c.donnees || {}).forEach(([k, x]) => {
        if (["modele", "rare"].includes(k)) return;
        if (typeof x === "number" && x !== -999 && !Array.isArray(c.attendus)) assert.ok(!CORE.memeNombre(x, c.reponse), `${cle} : ${c.texte}, ${k} = la réponse`);
        if (Array.isArray(x) && Array.isArray(c.attendus) && x.length === c.attendus.length) assert.ok(!x.every((y, i) => CORE.memeNombre(y, c.attendus[i])), `${cle} : ${c.texte}, ${k} = la réponse`);
      });
    });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(c).ok, c.texte));
  });
  assert.ok(n > 1500, `${n} calculs`);
  // (Il refuse ce qui est faux.)
  const v = (module, texte, r, ecrite) => verifier(Array.isArray(r) ? {module, texte, reponse: r, attendus: r} : Object.assign({module, texte, reponse: r}, ecrite ? {ecrite} : {})).ok;
  assert.equal(v("V1", "f(𝑥) = 𝑥² ; taux de variation entre 1 et 3 = □", 4), true);
  assert.equal(v("V1", "f(𝑥) = 𝑥² ; taux de variation entre 1 et 3 = □", 8), false);
  assert.equal(v("V1", "f(𝑥) = 1/𝑥 ; taux de variation entre 2 et 3 = □/□", -1 / 6, "−1/6"), true);
  assert.equal(v("V1", "f(𝑥) = 1/𝑥 ; taux de variation entre 2 et 3 = □/□", 1 / 6, "1/6"), false);
  assert.equal(v("V1", "(𝑥⁵)′ = □𝑥^□", [5, 4]), true);
  assert.equal(v("V1", "(𝑥⁵)′ = □𝑥^□", [5, 5]), false);
  assert.equal(v("V1", "(5/𝑥)′ = □/𝑥²", -5), true);
  assert.equal(v("V1", "(6√𝑥)′ = □/√𝑥", 3), true);
  assert.equal(v("V1", "(2𝑥³ − 5𝑥² + 4𝑥 − 1)′ = □𝑥² □𝑥 □", [6, -10, 4]), true);
  assert.equal(v("V1", "(2𝑥³ − 5𝑥² + 4𝑥 − 1)′ = □𝑥² □𝑥 □", [6, -10, -1]), false);
  assert.equal(v("V1", "f(𝑥) = 𝑥² − 3𝑥 ; f ′(4) = □", 5), true);
  assert.equal(v("V1", "f(𝑥) = 𝑥² − 3𝑥 ; f ′(4) = □", 4), false);
  assert.equal(v("V1", "(3/(2𝑥 + 1))′ = □/(2𝑥 + 1)²", -6), true);
  assert.equal(v("V1", "((𝑥 + 3)/(𝑥 − 1))′ = □/(𝑥 − 1)²", 4), false);
  assert.equal(v("V1", "((3𝑥 + 1)²)′ = □(3𝑥 + 1)", 6), true);
  assert.equal(v("V1", "f(𝑥) = 𝑥² ; tangente en 3 : 𝑦 = □𝑥 □", [6, -9]), true);
  assert.equal(v("V1", "f(𝑥) = 𝑥² ; tangente en 3 : 𝑦 = □𝑥 □", [6, 9]), false);
  assert.equal(v("V2", "e⁻³ × e⁵ = e^□", 2), true);
  assert.equal(v("V2", "e⁻³ × e⁵ = e^□", -15), false);
  assert.equal(v("V2", "(e^(𝑥 + 1))² = e^(□𝑥 □)", [2, 2]), true);
  assert.equal(v("V2", "e^(𝑥 + 1) = e^(3𝑥 − 7) ; 𝑥 = □", 4), true);
  assert.equal(v("V2", "e^(𝑥 + 1) = e^(3𝑥 − 7) ; 𝑥 = □", 3), false);
  assert.equal(v("V2", "(5e^(2𝑥))′ = □e^(2𝑥)", 10), true);
  assert.equal(v("V2", "((2𝑥 + 1)e^(𝑥))′ = (2𝑥 □)e^(𝑥)", 3), true);
  assert.equal(v("V2", "((2𝑥 + 1)e^(𝑥))′ = (2𝑥 □)e^(𝑥)", 1), false);
});

test("la couverture : les signes dans chaque « Je tente »", () => {
  for (let g = 1; g <= 200; g += 1) {
    const tx = tenter("V1-1", g).map(c => c.reponse);
    assert.ok(tx.some(x => x < 0) && tx.some(x => x > 0), `V1-1 #${g}`);
    const e = tenter("V2-1", g).flatMap(reponsesDe);
    assert.ok(e.some(x => x < 0) && e.some(x => x > 0), `V2-1 #${g}`);
  }
  // (La touche « , » : là où une réponse peut être décimale.)
  ETOILES.forEach(cle => tous(cle).forEach(c => {
    if (!fractionDe(c) && reponsesDe(c).some(x => !Number.isInteger(x))) assert.equal(CORE.niveauDe(cle).niveau.virgule, true, `${cle} : ${c.texte}, la virgule`);
  }));
  ETOILES.forEach(cle => tous(cle, 4).forEach(c => assert.equal(CORE.signeDuTexte(c.module, c.texte, c.niveau), SIGNEES.includes(cle), `${cle} : ${c.texte}`)));
});

test("de tête : des nombres petits", () => {
  ETOILES.forEach(cle => tous(cle).forEach(c => reponsesDe(c).forEach(r => assert.ok(Math.abs(r) <= 80, `${c.texte} → ${r}`))));
});

test("la variété : le calcul le plus fréquent, et deux « Je tente » de suite", () => {
  const plafonds = {"V1-2": 50, "V2-1": 40};  // (𝑥ⁿ : vingt-deux calculs, de 𝑥³ à 𝑥²⁵.)
  const suites = {"V1-2": 0.2, "V2-2": 0.12};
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
      // (Une fraction réponse : ses deux nombres sont aussi dans l'aide, « −1 ÷ 4 » — c'est la valeur entière qui compte.)
      if (fractionDe(c)) return;
      const ecrit = espaces(CORE.formaterNombre(r)).replace("-", "−");
      assert.ok(!vus.includes(ecrit) && !new RegExp(`= ${ecrit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |\\||$)`).test(tout),
        `${cle} : ${c.texte} → ${ecrit} dans l'aide (${vus.join(" | ")})`);
    });
  }));
});

// ------------------------------------------------------------- J'apprends

const MONTRES = {"V1-1": "f(𝑥) = 𝑥² ; taux de variation entre 1 et 3 = □" /* (lot « les mots des programmes ») */, "V1-2": "(𝑥⁵)′ = 5𝑥^□", "V1-3": "(−𝑥² + 6𝑥 − 5)′ = □𝑥 + 6",
  "V1-4": "f(𝑥) = 𝑥² − 3𝑥 ; f ′(4) = □", "V1-5": "(3/(2𝑥 + 1))′ = □/(2𝑥 + 1)²", "V1-6": "f(𝑥) = 𝑥² ; tangente en 3 : 𝑦 = 6𝑥 □",
  "V2-1": "e⁻³ × e⁵ = e^□", "V2-2": "(5e^(2𝑥))′ = □e^(2𝑥)"};
const PHRASES_MONTRE = {
  "V1-1": "f(3) = 9 et f(1) = 1 : ce qui monte, 8 ; ce qui avance, 2.",
  "V1-2": "L’exposant 5 descend devant, puis il perd 1.",
  "V1-3": "Un morceau à la fois : −𝑥² donne −2𝑥, 6𝑥 donne 6, −5 donne 0.",
  "V1-4": "1. Je dérive : 2𝑥 − 3. 2. Je remplace 𝑥 par 4.",
  "V1-5": "3 ÷ v, avec v = 2𝑥 + 1 et v′ = 2 : au numérateur, −3 × 2.",
  "V1-6": "Le point f(3) = 9, la pente f ′(3) = 6.",
  "V2-1": "× : j’ajoute les exposants, avec leurs signes.",
  "V2-2": "Le 2 de l’exposant descend : 5 × 2."
};
test("J'apprends : « On te montre » à une case (règle 34), un dessin par étape, un bilan court ; les exemples ne reviennent pas", () => {
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.equal(espaces(a.represente.texte), MONTRES[cle], cle);
    assert.equal(espaces(a.represente.consigne), PHRASES_MONTRE[cle], `${cle} : la phrase de « On te montre »`);
    assert.equal(CORE.nombreDeCases(a.represente.texte), 1, `${cle} : une case`);
    assert.equal(a.ecris.dessins.length, a.ecris.etapes.length + 1, `${cle} : un dessin par étape, puis le dessin fini`);
    assert.ok(a.bilan.length < 330, `${cle} : un bilan court (${a.bilan.length})`);
    assert.notEqual(espaces(a.calculs.ecris.texte), espaces(a.calculs.montre.texte), `${cle} : J'écris refait « On te montre »`);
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
    const ecrits = [e.consigne || "", ...e.etapes.map(s => s.texte)].flatMap(t => nombres(espaces(t)));
    // (« Factoriser avec les racines » : les racines −5 et 3 trouvées, la case
    // écrit l'opposé, 𝑥 + 5.)
    // (Une fraction réponse : la dernière ligne la fait écrire, « □/□ ».)
    if (fractionDe(c)) return;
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
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 6; g += 1) {
      CORE.genererTentative(cle, {graine: g * 7919}).forEach(c => {
        const p = P.noterRate(P.creerParcours(), {module: c.module, niveau: c.niveau, texte: c.texte, ecrit: "7", attendue: CORE.ecrireReponse(c, c.reponse), activite: 1},
          {aujourdhui: "2026-12-16", minute: 600});
        const [lu] = P.ratesDe(p.rates);
        assert.ok(lu, `${c.texte} : pas gardé`);
        assert.equal(lu.texte, c.forme === "tg-donne" && lu.texte !== c.texte ? serre(c.texte) : c.texte, `${c.texte} : relu « ${lu.texte} »`);
        assert.equal(lu.attendue, CORE.reponseLisible(c, CORE.ecrireReponse(c, c.reponse)), c.texte);
      });
    }
  });
}));
