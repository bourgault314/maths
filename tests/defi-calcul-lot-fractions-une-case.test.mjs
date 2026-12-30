// Lot « les fractions, une case à la fois » (14/12/2026 ; planches 15, 17 et
// 26b de la revue des aides, validées par Gwenaël le 14/12) : dans « Avec le
// dessin », une seule case à la fois, tapée dans le dessin (grandes cases)
// ou posée en bas (le mur), jamais deux « ? » de valeurs différentes :
//  - Simplifier par une table (F7-1) : 12/18 = (□ × 6)/(□ × 6), la case du
//    haut puis celle du bas ; les « × 6 » se barrent et « = 2/3 » s'écrit à
//    la fin ; plus de « 2 × 6 » sous la table ;
//  - Le dénominateur commun à trouver (F10-2, et ses sommes dans F15-2) :
//    « Table de 9 », « Table de 6 », « Le premier nombre commun : □ », puis
//    les flèches, puis la somme ;
//  - Additionner, soustraire : dénominateurs différents (F10-1), jusqu'à
//    12 : le mur des fractions, puis la bande d'aujourd'hui ; au-delà de 12,
//    les flèches (rien ne change).
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const graine = g => Math.imul(g, 2654435761) >>> 0;
// (Lot « des cases, plus de ? », 19/12 : un « ? » ou une case cherchée vide.)
// (Règle de Gwenaël, 23/12 : la case cherchée porte son « ? » — une case et son « ? » comptent une fois.)
const points = svg => Math.max((svg.match(/>\?</g) || []).length, (svg.match(/data-cherche=""/g) || []).length);
const cases = svg => (svg.match(/class="dc-case-tape"/g) || []).length;
const calculs = (cle, n = 12) => {
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) {
    const serie = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25});
    [...serie, ...(serie.reserve || [])].forEach(c => vus.set(c.texte, c));
  }
  return [...vus.values()];
};

test("Simplifier par une table : la case du haut, puis celle du bas, tapées dans la fraction ; les « × k » barrés à la fin", () => {
  const liste = calculs("F7-1");
  assert.ok(liste.length >= 20, String(liste.length));
  for (const c of liste) {
    const r = CORE.dessinAEtapesDe(c);
    assert.ok(r && r.tape, c.texte);
    const {a, k, p, q} = c.fq;
    assert.deepEqual(r.etapes.map(e => e.reponse), [p, c.reponse]);
    assert.equal(r.etapes[0].texte, `${a} = □ × ${k}`);
    assert.equal(r.etapes[1].texte, c.texte, "la dernière étape est le calcul");
    assert.deepEqual([...r.etapes[1].remplis], [String(p), ""], "le numérateur trouvé déjà écrit");
    const svgs = r.dessins.map(d => AIDES.dessinerImage(d));
    assert.equal(svgs.length, 3);
    svgs.forEach((svg, i) => {
      assert.equal(points(svg), 0, `${c.texte} : aucun « ? » (dessin ${i})`);
      assert.doesNotMatch(svg, new RegExp(`>${p} × ${k}<|>${q} × ${k}<|>\\? × ${k}<`), `${c.texte} : plus de « ${p} × ${k} » sous la table`);
    });
    assert.equal(cases(svgs[0]), 1);
    assert.equal(cases(svgs[1]), 1);
    assert.equal(cases(svgs[2]), 0);
    assert.doesNotMatch(svgs[0], /dc-barre-neuve|<line[^>]*stroke="#c86a12" stroke-width="3" stroke-linecap/, "rien n'est barré avant la fin");
    assert.equal((svgs[2].match(/dc-barre-neuve/g) || []).length, 2, "les deux « × k » se barrent à la fin");
    assert.match(svgs[2], /dc-fin-neuve/, "« = p/q » s'écrit à la fin");
    assert.doesNotMatch(svgs[1], /dc-fin-neuve/);
    // (La correction et la leçon non plus n'écrivent pas « p × k ».)
    assert.doesNotMatch(AIDES.dessinerImage(CORE.imageDe(c)), new RegExp(`>${p} × ${k}<`));
  }
});

test("Le dénominateur commun à trouver : les tables et une case, puis les flèches une case à la fois, puis la somme", () => {
  let deux = 0;
  let donne = 0;
  for (const cle of ["F10-2", "F15-2"]) {
    for (const c of calculs(cle).filter(x => x.f102)) {
      const r = CORE.dessinAEtapesDe(c);
      assert.ok(r && r.tape, c.texte);
      const {D, A, B, N, d1, d2} = c.f102;
      const svgs = r.dessins.map(d => AIDES.dessinerImage(d));
      svgs.forEach((svg, i) => assert.equal(points(svg), 0, `${c.texte} : aucun « ? » (dessin ${i})`));
      svgs.slice(0, -1).forEach((svg, i) => assert.equal(cases(svg), 1, `${c.texte} : une seule case (dessin ${i})`));
      assert.equal(cases(svgs[svgs.length - 1]), 0);
      if (c.texte.endsWith("□/□")) {
        deux += 1;
        assert.deepEqual(r.etapes.map(e => e.reponse), [D, A, B, c.reponse]);
        assert.match(svgs[0], new RegExp(`Table de ${d1}<`));
        assert.match(svgs[0], new RegExp(`Table de ${d2}<`));
        assert.match(svgs[0], /Le premier nombre commun :/);
        assert.doesNotMatch(svgs[1], /Table de/, "les tables partent");
        assert.deepEqual([...r.etapes[3].remplis], ["", String(D)]);
      } else {
        donne += 1;
        assert.deepEqual(r.etapes.map(e => e.reponse), [A, B, N]);
        assert.doesNotMatch(svgs[0], /Table de/, "le dénominateur donné : les flèches tout de suite");
      }
    }
  }
  assert.ok(deux >= 20 && donne >= 10, `${deux} ${donne}`);
});

test("Additionner, soustraire : dénominateurs différents : le mur jusqu'à 12, une question à la fois ; les flèches au-delà", () => {
  let mur = 0;
  let fleches = 0;
  for (const c of calculs("F10-1", 20)) {
    const r = CORE.dessinAEtapesDe(c);
    const D = c.lu.cotes[1][0].d;
    if (D > 12) {
      fleches += 1;
      assert.ok(r && r.tape && r.dessins[0].outil === "fois-fractions", c.texte);
      continue;
    }
    mur += 1;
    assert.ok(r && r.seule && !r.tape, c.texte);
    // (Lot « gestes et questions », 17/12/2026, planche G2 validée par
    // Gwenaël : un geste avant chaque question — toucher les parts
    // communes —, puis la question ; les dessins vont par deux.)
    assert.deepEqual(r.dessins.map(d => d.outil), ["mur-fractions", "mur-fractions", "mur-fractions", "mur-fractions", "barre-droite", "barre-droite"]);
    const [x, y] = c.lu.cotes[0];
    const X = x.n * D / x.d;
    const Y = y.n * D / y.d;
    assert.deepEqual(r.etapes.map(e => e.texte), [`${x.n}/${x.d} = □/${D}`, `${x.n}/${x.d} = □/${D}`, `${y.n}/${y.d} = □/${D}`, `${y.n}/${y.d} = □/${D}`, `${X}/${D} ${y.s < 0 ? "−" : "+"} ${Y}/${D} = □/${D}`]);
    assert.deepEqual(r.etapes.map(e => e.reponse), [null, X, null, Y, c.reponse]);
    assert.deepEqual(r.etapes.map(e => Boolean(e.geste)), [true, false, true, false, false]);
    const svgs = r.dessins.map(d => AIDES.dessinerImage(d));
    const noms = {2: "demis", 3: "tiers", 4: "quarts", 5: "cinquièmes", 6: "sixièmes", 10: "dixièmes", 12: "douzièmes"};
    [x.d, D, y.d].forEach(d => assert.match(svgs[0], new RegExp(`>${noms[d]}<`), `${c.texte} : le rang des ${noms[d]}`));
    // (Règle de Gwenaël, 23/12 : la case qui recopie la frappe porte « ? » — au plus un par dessin.)
    svgs.slice(0, 4).forEach((svg, k) => assert.ok((svg.match(/>\?</g) || []).length <= 1, `${c.texte} : au plus un « ? » dans le mur (${k})`));
    assert.equal((svgs[1].match(/data-case="seul"/g) || []).length, 1);
    // (Lot « aides validées », A-3 : à la 2e question, sous le mur, la 1re
    // égalité avec son « × » — la question est en bas, dans la carte.)
    assert.equal((svgs[3].match(/data-case="seul"/g) || []).length, 0);
    assert.match(svgs[3], /class="dc-fois"/);
    assert.match(svgs[1], /opacity="\.35"/, "le second rang pâle d'abord");
    assert.doesNotMatch(svgs[3], /opacity="\.35"/);
    assert.equal(points(svgs[4]), 1, "la bande : le seul « ? » du résultat");
    assert.match(svgs[4], /data-case="seul"/);
    assert.equal(points(svgs[5]), 0);
  }
  assert.ok(mur >= 20 && fleches >= 20, `${mur} ${fleches}`);
});

test("la page : les cases cachées d'une fraction, la case donnée qui ne s'efface pas, une question à la fois ; cache et VERSION", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /const enCases = (?:CORE\.nombreDeCases\(calcul\.texte\) >= 2|nCases >= 2)/ /* (lot « les dernières aides » : nCases) */);
  assert.match(page, /state\.casesDonnees = remplis\.map/);
  assert.match(page, /function majMiroirSeul\(status\)/);
  assert.match(page, /dc-une-a-la-fois/);
  assert.match(page, /defi_calcul_core\.js\?v=20261230-1/);
  const css = lire("../outils/calcul_mental/defi_calcul.css");
  assert.match(css, /\.dc-chaine \.dc-barre-neuve/);
  assert.match(css, /\.dc-une-a-la-fois \.lg > span\.faite/);
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$/m);
});
