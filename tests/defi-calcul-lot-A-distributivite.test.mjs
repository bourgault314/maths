// Lot A « la distributivité, question en bas » (14/12/2026 ; planche 19,
// ligne 1, validée par Gwenaël le 14/12) : « Avec le dessin » de Un chiffre
// × 11 à 19 (M8-1), Un chiffre × deux chiffres (M8-2), × 11, × 12, × 21, × 31
// (M8-3) et Quotient à deux chiffres (M12-2).
//  - Une seule question à la fois, en bas : 30 × 3 = □, puis 6 × 3 = □, puis
//    36 × 3 = □ — dans l'ordre du calcul posé (3 × 36 : 3 × 30, 3 × 6).
//  - La même écriture dans le dessin ; le morceau en cours en bleu, sa case
//    vide recopie la frappe (`dc-miroir`), puis passe au vert.
//  - Plus aucun « ? » dans le dessin.
//  - × 21, × 31 (et × 11, 41 × 7) : « 1 × 43 » est une étape.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const graine = g => Math.imul(g, 2654435761) >>> 0;
const espaces = t => String(t).replace(/[  ]/g, " ");
const sans = t => espaces(t).replace(/ = □$/, "");
const miroirs = svg => (svg.match(/class="dc-miroir" data-case="seul" data-vide="\??"/g) || []).length; // (règle du 23/12 : la case vide montre « ? » ou rien)
// Tous les calculs d'une étoile (entraînement, 12 tirages), uniques.
function calculs(cle) {
  const vus = new Map();
  for (let g = 1; g <= 12; g += 1) {
    const serie = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25});
    [...serie, ...(serie.reserve || [])].forEach(c => vus.set(c.texte, c));
  }
  return [...vus.values()];
}

test("M8 et M12-2 : trois questions en bas, dans l'ordre du calcul posé", () => {
  const vus = {gauche: 0, droite: 0, un: 0, division: 0};
  for (const cle of ["M8-1", "M8-2", "M8-3", "M12-2"]) {
    for (const c of calculs(cle)) {
      const r = CORE.dessinAEtapesDe(c);
      if (c.module === "M8" && c.forme === "trou") { assert.ok(!r || !r.enBas, `${c.texte} : le trou ne change pas`); continue; }
      if (c.module === "M12" && c.forme !== "division") continue;
      assert.ok(r && r.enBas, `${cle} ${c.texte} : question en bas`);
      assert.equal(r.etapes.length, 3);
      assert.equal(r.etapes[2].texte, c.texte, `${c.texte} : la dernière question est le calcul`);
      assert.equal(r.etapes[2].reponse, c.reponse);
      const textes = r.etapes.map(e => espaces(e.texte));
      if (c.module === "M12") {
        vus.division += 1;
        const [x, y] = c.morceaux;
        const d = c.donnees.d;
        assert.deepEqual(textes.slice(0, 2), [`${CORE.formaterNombre(x)} ÷ ${d} = □`, `${CORE.formaterNombre(y)} ÷ ${d} = □`]);
        assert.deepEqual(r.etapes.slice(0, 2).map(e => e.reponse), [x / d, y / d]);
        continue;
      }
      const {a, b} = c.donnees;
      const [dz, u] = [b - b % 10, b % 10];
      const gauche = c.forme === "produit-gauche";
      vus[gauche ? "gauche" : "droite"] += 1;
      if (u === 1) vus.un += 1;
      const ecrit = m => (gauche ? `${CORE.formaterNombre(a)} × ${CORE.formaterNombre(m)}` : `${CORE.formaterNombre(m)} × ${CORE.formaterNombre(a)}`);
      assert.deepEqual(textes.slice(0, 2), [`${ecrit(dz)} = □`, `${ecrit(u)} = □`], `${c.texte}`);
      assert.deepEqual(r.etapes.slice(0, 2).map(e => e.reponse), [dz * a, u * a]);
    }
  }
  assert.ok(vus.gauche >= 20 && vus.droite >= 20 && vus.un >= 5 && vus.division >= 10, JSON.stringify(vus));
});

test("le dessin : la même écriture, le morceau en cours en bleu, une seule case qui recopie la frappe, aucun « ? »", () => {
  let vus = 0;
  for (const cle of ["M8-1", "M8-2", "M8-3", "M12-2"]) {
    for (const c of calculs(cle)) {
      const r = CORE.dessinAEtapesDe(c);
      if (!r || !r.enBas) continue;
      vus += 1;
      assert.equal(r.dessins.length, 4);
      const svgs = r.dessins.map(x => AIDES.dessinerImage(x));
      const tous = [...svgs, ...r.premier.map(x => AIDES.dessinerImage(x)), AIDES.dessinerImage(r.revele)];
      // (Règle de Gwenaël, 23/12 : la case qui recopie la frappe porte « ? » — un seul, jamais plus.)
      tous.forEach((svg, i) => assert.ok((svg.match(/>\?</g) || []).length <= 1, `${c.texte} (dessin ${i}) : au plus un « ? »`));
      // Chaque question du bas s'écrit aussi dans le dessin, telle quelle.
      r.etapes.forEach(e => assert.ok(espaces(svgs[0]).includes(`>${sans(e.texte)}`), `${c.texte} : « ${sans(e.texte)} » dans le dessin`));
      // La case en cours : une seule, qui recopie la frappe ; ensuite plus aucune.
      [0, 1, 2].forEach(k => assert.equal(miroirs(svgs[k]), 1, `${c.texte} : étape ${k + 1}, une case qui recopie`));
      assert.equal(miroirs(svgs[3]), 0);
      assert.equal(miroirs(AIDES.dessinerImage(r.revele)), 0);
      // Le morceau en cours, en bleu (son calcul écrit en gras bleu).
      [0, 1].forEach(k => assert.ok(espaces(svgs[k]).includes(`font-weight="800" fill="#0755b8">${sans(r.etapes[k].texte)}`), `${c.texte} : étape ${k + 1} en bleu`));
      // Les réponses trouvées s'écrivent en vert ; à la fin, le tout aussi.
      assert.ok(svgs[1].includes(`fill="#147447">${CORE.formaterNombre(r.etapes[0].reponse).replace(/[  ]/g, " ")}<`) || espaces(svgs[1]).includes(`fill="#147447">${espaces(CORE.formaterNombre(r.etapes[0].reponse))}<`), `${c.texte} : 1re réponse en vert`);
      assert.ok(espaces(svgs[3]).includes(`fill="#147447">${espaces(CORE.formaterNombre(c.reponse))}<`), `${c.texte} : le tout en vert`);
      // Donnée après deux fautes : écrite sans vert.
      assert.doesNotMatch(espaces(AIDES.dessinerImage(r.premier[1])), new RegExp(`fill="#147447">${espaces(CORE.formaterNombre(r.etapes[0].reponse))}<`), `${c.texte} : donnée, pas en vert`);
    }
  }
  assert.ok(vus >= 80, String(vus));
});

test("ce qui ne change pas : le trou de M8-3, J'écris de la leçon", () => {
  // (Lot « aides de la recherche » V7, 18/12 : Quotient à deux chiffres de
  // 6e, M12-3, a lui aussi ses questions en bas.)
  for (const c of calculs("M12-3")) if (c.morceaux.length === 2 && ["division", "trou-facteur"].includes(c.forme)) assert.ok((CORE.dessinAEtapesDe(c) || {}).enBas, `${c.texte}`);
  const trous = calculs("M8-3").filter(c => c.forme === "trou");
  assert.ok(trous.length > 0);
  trous.forEach(c => assert.ok(!(CORE.dessinAEtapesDe(c) || {}).enBas));
  // (La leçon garde ses lignes à remplir.)
  const ecris = CORE.niveauDe("M8-2").niveau.apprends.ecris;
  assert.equal(ecris.etapes.length, 3);
  assert.ok(!ecris.enBas);
});

test("la page : une seule question en bas, la case seule recopiée dans le dessin, cache 20261219-6, copie prof, VERSION", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /function renderEnBasQuestion\(/);
  assert.match(page, /if \(question\.dessinEtapes\.enBas\) \{ renderEnBasQuestion\(question, \{revelees\}\); return; \}/);
  assert.match(page, /if \(!etapes\.enBas\) carte\.classList\.add\("ecrit"\);/);
  // (La case seule du dessin passe par majMiroirSeul, `data-case="seul"`,
  // venue du lot des fractions.)
  assert.match(page, /majMiroirSeul\(status\);/);
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(page, /defi_calcul\.css\?v=20261230-2/);
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"), "la copie pour la page du professeur");
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$/m);
  assert.match(lire("../outils/calcul_mental/defi_calcul.css"), /\.dc-miroir\.is-wrong, \.dc-miroir\.is-invalid \{ fill: var\(--red\); \}/);
});
