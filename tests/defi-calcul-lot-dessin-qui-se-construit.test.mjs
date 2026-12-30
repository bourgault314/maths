// Lot « le dessin se construit » (12/12/2026 ; planche 15b de l'audit
// « visuel des aides », validée par Gwenaël le 12/12) : dans « Avec le
// dessin » de « Quotient et reste » et de « Fraction : entier et reste », les
// questions du bas ne changent pas ; le dessin se construit avec les
// réponses :
//  - Quotient et reste (11 = □ × 4 + □) : la barre de 11 seule ; 8 trouvé,
//    la partie 8 et le reste ; 2 trouvé, les 2 parts de 4 ; le reste tapé
//    s'écrit dans le dessin. Plus de « ? × 4 = ? ». Quand ça tombe juste,
//    rien ne change.
//  - Fraction : entier et reste (5/3 = □ + □/3) : les tiers seuls ; 3 trouvé,
//    3/3 en vert ; 1 trouvé, « = 1 » à côté et la boîte « ?/3 » dessous, où
//    le reste tapé s'écrit.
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
const miroirs = svg => (svg.match(/class="dc-miroir" data-case="1"[^>]*>\??</g) || []).length;
const calculs = cle => {
  const vus = new Map();
  for (let g = 1; g <= 12; g += 1) {
    const serie = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25});
    [...serie, ...(serie.reserve || [])].forEach(c => { const r = CORE.dessinAEtapesDe(c); if (r) vus.set(c.texte, [c, r]); });
  }
  return [...vus.values()];
};

test("Quotient et reste : la barre seule, puis la partie et le reste, puis les parts ; un seul « ? », qui recopie le reste", () => {
  let avecReste = 0;
  let juste = 0;
  for (const cle of ["M11-1", "M11-2", "M11-3"]) {
    for (const [c, r] of calculs(cle)) {
      const {q, d, r: reste} = c.donnees;
      const svgs = r.dessins.map(x => AIDES.dessinerImage(x));
      if (reste === 0) {
        juste += 1;
        assert.ok(r.dessins.every(x => !x.construit), `${c.texte} : quand ça tombe juste, rien ne change`);
        continue;
      }
      avecReste += 1;
      assert.equal(r.etapes.length, 3);
      assert.equal(points(svgs[0]), 0, `${c.texte} : au départ, aucun « ? »`);
      assert.doesNotMatch(svgs[0], /des parts de|reste</, `${c.texte} : au départ, la barre seule`);
      assert.match(svgs[0], /stroke-dasharray="6 5"/);
      assert.equal(points(svgs[1]), 0, `${c.texte} : 2e étape, aucun « ? »`);
      assert.match(svgs[1], new RegExp(`des parts de ${d} : combien \\?<`));
      assert.match(svgs[1], new RegExp(`>${q * d}<`), `${c.texte} : ce que font les parts, trouvé`);
      assert.doesNotMatch(svgs[1], / × /, `${c.texte} : plus de « ? × ${d} = ? »`);
      assert.equal(points(svgs[2]), 1, `${c.texte} : 3e étape, le « ? » du reste seul`);
      assert.equal(miroirs(svgs[2]), 1, `${c.texte} : il recopie la case du reste`);
      assert.match(svgs[2], new RegExp(`>${q} × ${d} = ${q * d}<`));
      assert.equal(points(svgs[3]), 0);
      assert.doesNotMatch(AIDES.dessinerImage(r.revele), /dc-miroir/);
    }
  }
  assert.ok(avecReste >= 20 && juste >= 1, `${avecReste} ${juste}`);
});

test("Fraction : entier et reste : la boîte du reste n'arrive qu'à la dernière étape, « = 1 » s'écrit", () => {
  let vus = 0;
  for (const cle of ["F5-1", "F5-2"]) {
    for (const [c, r] of calculs(cle)) {
      if (r.etapes.length !== 3) continue;
      vus += 1;
      const e = r.etapes[1].reponse;
      const svgs = r.dessins.map(x => AIDES.dessinerImage(x));
      assert.equal(points(svgs[0]), 0, `${c.texte} étape 1`);
      assert.equal(points(svgs[1]), 0, `${c.texte} étape 2`);
      assert.doesNotMatch(svgs[1], /= \d/);
      assert.equal(points(svgs[2]), 1, `${c.texte} étape 3`);
      assert.equal(miroirs(svgs[2]), 1, `${c.texte} : le reste tapé s'y écrit`);
      assert.match(svgs[2], new RegExp(`>= ${e}<`), `${c.texte} : l'entier trouvé à côté du crochet`);
      assert.doesNotMatch(AIDES.dessinerImage(r.revele), /dc-miroir/);
    }
  }
  assert.ok(vus >= 10, String(vus));
});

test("la page recopie la case tapée dans le « ? » du dessin ; cache et VERSION", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /function majMiroirs\(morceaux, status\)/);
  assert.match(page, /majMiroirs\(.*\bmorceaux, status\);\n\s*(?:majCaseTape\(status\);\n\s*)?ajusterCalcul\(\);/); // (lot « les fractions, une case à la fois » : la case du dessin aussi)
  assert.match(page, /defi_calcul_core\.js\?v=20261230-1/);
  assert.match(lire("../outils/calcul_mental/defi_calcul.css"), /\.dc-miroir\.is-correct/);
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$/m);
});
