// Lot « retouches » (10/12/2026, planches validées par Gwenaël le 10/12) :
//  1) le « ÷ » ne ressemble plus au « + » : une petite police maison,
//     SignesNets, qui ne contient que le ÷ (une barre, deux gros points bien
//     écartés), en tête des polices de Défi calcul ; les étiquettes des
//     flèches des équations à 19 px, graisse 700 (avant : 17 px, 800) ;
//  2) tous les escaliers des priorités et des parenthèses (18 étoiles, un
//     seul dessin) : chaque ligne juste sous son accolade, la case de la
//     ligne d'après = la réponse de l'accolade, « = » en colonne, une
//     dernière ligne « = □ », un seul « ? » à la fois (les cases suivantes
//     vides) ; « Avec le dessin » se joue étape par étape (le produit
//     d'abord quand deux accolades sont sur une ligne) ;
//  3) l'aide de « Équations : 𝑥² = a » (E1-5), choix de Gwenaël du 10/12
//     (proposition A) : « deux nombres ont le même carré » — le carré en
//     haut, un positif et un négatif dessous, une flèche « au carré » de
//     chacun ; un seul « ? » à la fois ; la factorisation dans « À retenir ».
import assert from "node:assert/strict";
import {readFileSync, statSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const graine = g => Math.imul(g, 2654435761) >>> 0;

const ESCALIERS = ["C1-1", "C1-2", "C1-3", "C2-1", "C2-2", "C2-3", "C2-4", "C2-5", "R6-1", "R6-2", "X1-1", "X1-2", "X1-3", "L1-1", "L1-2", "L1-3", "L1-4", "R8-1"];
// (R6-1, X1-1, X1-2 : l'escalier seulement dans la leçon.)
const CAS = ESCALIERS.filter(cle => !["R6-1", "X1-1", "X1-2"].includes(cle));
const textes = svg => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1].trim());
const escalierDe = image => (image && image.outil === "avec-lignes" ? image.image : image);
const estEscalier = image => Boolean(escalierDe(image)) && escalierDe(image).outil === "parentheses";
function calculsDe(cle, tours = 25) {
  const vus = new Map();
  for (let g = 1; g <= tours; g += 1) {
    const serie = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25});
    [...serie, ...(serie.reserve || [])].forEach(c => vus.set(c.texte, c));
  }
  return [...vus.values()].filter(c => estEscalier(CORE.aideDe(c)));
}
const ecrit = v => (v < 0 ? `−${CORE.formaterNombre(-v)}` : CORE.formaterNombre(v)).replace(/\s/g, " ");

test("la police SignesNets : le ÷ seul, en tête des polices de Défi calcul", () => {
  const css = lire("../outils/calcul_mental/defi_calcul.css");
  const faces = [...css.matchAll(/@font-face \{ font-family: SignesNets;[^}]*\}/g)].map(m => m[0]);
  assert.equal(faces.length, 2);
  faces.forEach(face => {
    assert.match(face, /unicode-range: U\+F7;/);
    const fichier = /url\('\.\.\/\.\.\/assets\/fonts\/(SignesNets-(?:Regular|Bold)\.woff2)'\)/.exec(face)[1];
    const taille = statSync(new URL(`../assets/fonts/${fichier}`, import.meta.url)).size;
    assert.ok(taille > 200 && taille < 2000, `${fichier} : ${taille} octets`);
  });
  const piles = [...css.matchAll(/font-family: ([^;]*SplatLettres, [^;]*);/g)].map(m => m[1]);
  assert.ok(piles.length >= 2);
  piles.forEach(pile => assert.match(pile, /^SignesNets, SplatLettres, /));
});

test("les étiquettes des flèches : 19 px, graisse 700, le ÷ compris", () => {
  const calcul = CORE.genererSerie("E1-4", {graine: graine(3), genre: "entraine", total: 25})[0];
  let svg = "";
  for (let g = 1; g <= 60 && !svg.includes("÷"); g += 1) {
    const c = CORE.genererSerie("E1-4", {graine: graine(g), genre: "entraine", total: 25}).find(x => JSON.stringify(CORE.aideDe(x)).includes("÷ ("));
    if (c) svg = AIDES.dessinerImage(CORE.aideDe(c));
  }
  assert.ok(calcul && svg.includes("÷"));
  const etiquettes = [...svg.matchAll(/<text[^>]*font-size="(\d+)" font-weight="(\d+)" fill="#b45309">([^<]*)<\/text>/g)];
  assert.ok(etiquettes.length >= 2);
  etiquettes.forEach(([, taille, poids]) => { assert.equal(taille, "19"); assert.equal(poids, "700"); });
});

test("l'escalier caché : un seul « ? », plus d'étiquette sous les accolades, « = » en colonne", () => {
  CAS.forEach(cle => {
    const calculs = calculsDe(cle, 12);
    assert.ok(calculs.length > 0, cle);
    calculs.forEach(calcul => {
      const image = escalierDe(CORE.aideDe(calcul));
      const svg = AIDES.dessinerImage(image);
      const ts = textes(svg);
      // (Lot « des cases, plus de ? », 19/12 : la case cherchée est vide.)
      assert.equal(ts.filter(t => t === "?").length, 1, `${cle} ${calcul.texte}`); // (règle du 23/12 : la case garde son « ? », un seul)
      assert.equal((svg.match(/data-cherche=""/g) || []).length, 1, `${cle} ${calcul.texte}`);
      // (L'ancienne accolade portait une étiquette arrondie de 30 de haut.)
      assert.ok(!/height="30"/.test(svg), `${cle} ${calcul.texte} : une étiquette sous une accolade`);
      // Une ligne de plus que l'escalier du noyau (le résultat), un « = »
      // devant chaque ligne après la première — au collège (`egal`) ;
      // l'école garde son escalier sans « = » (lot 5e-B1).
      const lignes = image.lignes.length + 1;
      assert.equal(ts.filter(t => t === "=").length, image.egal ? lignes - 1 : 0, `${cle} ${calcul.texte}`);
      // Le résultat n'est pas écrit.
      const fin = ecrit(calcul.reponse);
      assert.ok(!ts.includes(fin) || image.lignes.some(l => l.jetons.includes(fin)), `${cle} ${calcul.texte} : la réponse se voit`);
      // Montré (la correction) : tout est écrit, plus aucun « ? », le résultat dans la dernière case.
      const montre = textes(AIDES.dessinerImage(Object.assign({}, image, {masque: false})));
      assert.ok(!montre.includes("?"), `${cle} ${calcul.texte}`);
      assert.equal(montre[montre.length - 1], fin, `${cle} ${calcul.texte}`);
    });
  });
});

test("les lignes sous leur accolade : la case d'un calcul est centrée sous son accolade", () => {
  const svg = AIDES.dessinerImage(Object.assign({}, escalierDe(CORE.aideDe(CORE.genererSerie("C2-2", {graine: graine(2), genre: "entraine", total: 25})[0])), {masque: false}));
  // Les accolades (chemins) et les cases (rectangles) : chaque case a une
  // accolade dont la pointe est à son milieu.
  const pointes = [...svg.matchAll(/<path d="M([\d.]+) [\d.]+ Q[\d.]+ [\d.]+ [\d.]+ [\d.]+ L[\d.]+ [\d.]+ Q([\d.]+) /g)].map(m => Number(m[2]));
  const cases = [...svg.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map(m => Number(m[1]) + Number(m[2]) / 2);
  assert.ok(cases.length >= 2 && pointes.length >= 2);
  cases.forEach(x => assert.ok(pointes.some(p => Math.abs(p - x) < 0.6), `case en ${x}, pointes ${pointes}`));
});

test("« Avec le schéma » à étapes : chaque accolade, puis le résultat ; un seul « ? » par dessin", () => {
  CAS.forEach(cle => {
    calculsDe(cle, 12).forEach(calcul => {
      const a = CORE.dessinAEtapesDe(calcul);
      const image = escalierDe(CORE.aideDe(calcul));
      const accolades = image.lignes.reduce((n, l) => n + l.sous.length, 0);
      if (accolades < 2) { assert.equal(a, null, `${cle} ${calcul.texte}`); return; }
      assert.ok(a, `${cle} ${calcul.texte}`);
      assert.equal(a.etapes.length, accolades, `${cle} ${calcul.texte}`);
      assert.equal(a.dessins.length, accolades + 1);
      // Chaque étape : une case, la valeur de son accolade ; la dernière, le résultat.
      const valeurs = new Set(image.lignes.flatMap(l => l.valeurs));
      a.etapes.forEach((e, i) => {
        assert.equal(CORE.nombreDeCases(e.texte), 1, e.texte);
        assert.ok(valeurs.has(e.reponse), `${cle} ${e.texte} → ${e.reponse}`);
        if (i === a.etapes.length - 1) assert.equal(e.reponse, calcul.reponse);
      });
      // (Lot « taper dans le dessin », 11/12 : le « ? » est devenu la case où
      // l'on tape, `dc-case-tape` — toujours une seule case cherchée.)
      a.dessins.forEach((d, k) => {
        const svg = AIDES.dessinerImage(d);
        const ts = textes(svg);
        const aTaper = (svg.match(/class="dc-case-tape"/g) || []).length;
        assert.equal(ts.filter(t => t === "?").length + aTaper, k < accolades ? 1 : 0, `${cle} ${calcul.texte}, dessin ${k}`);
      });
      // Un nombre d'une étape pas encore trouvée ne s'écrit jamais dans les
      // lignes d'après (les nombres venus d'une accolade sont cachés).
      const caches = CORE.cachesEcris(a.etapes, calcul.texte);
      a.etapes.forEach((e, j) => (caches[j] || []).forEach(([, , k]) => assert.ok(k < j, `${cle} ${e.texte}`)));
    });
  });
});

test("les leçons : chaque escalier caché a au plus un « ? » ; J'écris les trouve un par un", () => {
  const images = [];
  const fouille = (o, vu = new Set()) => {
    if (!o || typeof o !== "object" || vu.has(o)) return;
    vu.add(o);
    if (o.outil === "parentheses" && Array.isArray(o.lignes)) images.push(o);
    Object.values(o).forEach(v => fouille(v, vu));
  };
  ESCALIERS.forEach(cle => fouille(CORE.niveauDe(cle).niveau.apprends));
  assert.ok(images.length >= ESCALIERS.length);
  images.forEach(image => {
    const n = textes(AIDES.dessinerImage(image)).filter(t => t === "?").length;
    assert.ok(n <= 1, `${image.lignes[0].jetons.join(" ")} : ${n} « ? »`);
    if (!image.masque) assert.equal(n, 0);
  });
});

test("le produit d'abord : deux accolades sur une ligne, le produit se demande en premier", () => {
  const calcul = calculsDe("R8-1", 40).find(c => /^\S+ [−+] \S+ [−+] \S+ × \S+ = /.test(c.texte));
  assert.ok(calcul);
  const a = CORE.dessinAEtapesDe(calcul);
  assert.match(a.etapes[0].texte, /×/);
  assert.doesNotMatch(a.etapes[1].texte, /×/);
});

test("le cache et VERSION", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(page, /defi_calcul\.css\?v=20261230-2/);
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-ma-classe-lot-a$/m);
  assert.equal(lire("../outils/calcul_mental/defi_calcul_core.js"), lire("../_serveur/public/prof/defi_calcul_core.js"));
});

test("𝑥² = a : deux nombres ont le même carré, un seul « ? » à la fois, la factorisation dans À retenir", () => {
  let vus = 0;
  for (let g = 1; g <= 30; g += 1) CORE.genererTentative("E1-5", {graine: graine(g)}).filter(c => c.forme !== "eq-combien").forEach(c => {
    const aide = CORE.aideDe(c);
    assert.equal(aide.outil, "t3-pile", c.texte);
    assert.ok(aide.blocs.some(b => b.memeCarre), `${c.texte} : le schéma`);
    const n = c.px.n;
    const etape = Boolean(c.px.b) || c.px.k > 1;
    const sansInsecable = t => t.replace(/[\u00a0\u202f]/g, " ");
    const svg = t => sansInsecable(AIDES.dessinerImage(Object.assign({}, aide, {trouves: t})));
    const plein = sansInsecable(AIDES.dessinerImage(Object.assign({}, aide, {trouves: undefined})));
    assert.equal((plein.match(/>au carré</g) || []).length, 2, c.texte);
    assert.ok(plein.includes(">un positif<") && plein.includes(">un négatif<"), c.texte);
    assert.ok(!/÷ 2 \?/.test(plein), `${c.texte} : plus de « ÷ 2 ? Non »`);
    // Les deux solutions ne se voient pas dans l'aide.
    assert.ok(!plein.includes(`>${n}<`) && !plein.includes(`>−${n}<`), c.texte);
    // Le carré trouvé : un seul « ? » (le positif) ; le positif trouvé : un
    // seul « ? » (le négatif) ; tout trouvé : aucun.
    const base = etape ? 1 : 0;
    assert.equal((svg(base).match(/>[?□]</g) || []).length, 1, c.texte);
    assert.equal((svg(base + 1).match(/>[?□]</g) || []).length, 1, c.texte);
    assert.ok(svg(base + 1).includes(`>${n}<`) && !svg(base + 1).includes(`>−${n}<`), c.texte);
    assert.equal((svg(base + 2).match(/>[?□]</g) || []).length, 0, c.texte);
    // Les étapes : le positif, puis le négatif.
    const etapes = c.px.etapes;
    assert.deepEqual(etapes.slice(-2).map(e => e[1]), [n, -n], c.texte);
    // L'ordre des deux solutions est libre.
    assert.deepEqual(CORE.casesJustes(c, `${n}/${-n}`), [true, true], c.texte);
    assert.deepEqual(CORE.casesJustes(c, `${-n}/${n}`), [true, true], c.texte);
    vus += 1;
  });
  assert.ok(vus >= 30);
  const niveau = CORE.niveauDe("E1-5").niveau;
  const bilan = niveau.apprends.bilan.replace(/[\u00a0\u202f]/g, " ");
  assert.ok(bilan.includes("(𝑥 − 7)(𝑥 + 7) = 0"), "la factorisation, bien en vue dans À retenir");
  assert.ok(bilan.includes("deux nombres ont pour carré 49"));
});

test("l'escalier à étapes : une erreur connue tapée à une case du milieu est jugée tout de suite, avec sa bulle", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /if \(!juste && escalier && CORE\.diagnostiquer\(question\.calcul, valeur, state\.answer\)\) \{/);
  const c = CORE.genererTentative("L1-1", {graine: 7, base: 11}).find(x => CORE.dessinAEtapesDe(x));
  assert.ok(c, "un calcul à étapes");
  const d = CORE.dessinAEtapesDe(c);
  assert.ok(d.etapes.length >= 2);
});
