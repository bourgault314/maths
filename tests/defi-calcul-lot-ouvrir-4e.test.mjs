// Lot « ouvrir la 4e » de Défi calcul (06/12/2026, choix de Gwenaël) : la 4e
// est finie (lot 4e-B2, 31 étoiles) et aucun élève n'y est encore — elle
// s'ouvre à tous, comme la 5e au lot « le jour validé ».
//  - Le défaut (rien d'écrit) devient 8 : SEUILS.seance.paliers, 8 en tête
//    des choix d'« etage » côté serveur, plus « en préparation » sur la page
//    du professeur. 7, « jusqu'à la 5e », se règle encore et s'écrit.
//  - L'ancien réglage « palier » 4 (« tout ») se relit 8.
//  - Avec lui, les deux dernières remarques de la relecture Codex du lot
//    4e-B2 : −1 est une vraie réponse fausse (« rien » s'écrit −999) ; la
//    ligne « 5 % = 6 ÷ 2 » du dessin était fausse, elle dit « 5 % de 60 ».
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[  ]/g, " ");

test("le défaut est la 4e : huit ceintures sans réglage ; « jusqu'à la 5e » se règle encore", () => {
  assert.equal(P.SEUILS.seance.paliers, 11); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(P.SEUILS.seance.etagesMax, 11) /* (lot « la première ») */ /* (lot « la seconde » : 10) */; // (lot 3e-A : la 3e, cachée, se règle)
  assert.deepEqual(P.reglagesParDefaut(), {minutes: 10, palier: 11}); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(P.reglagesDeSeance({}).palier, 11); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(P.reglagesDeSeance({"defi-calcul": {etage: 7}}).palier, 7);
  assert.equal(P.reglagesDeSeance({"defi-calcul": {palier: 4}}).palier, 11, "l'ancien « tout »"); // (lot « un seul ? dans les flèches » : la seconde ouverte, « tout » est la seconde)
  const carte = CORE.carte();
  const sans = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-06"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « ajouts de la 3e » : la 3e sans réglage) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(sans.etages[7].total, 41); // (lot « les manques du collège » : N1-4) (lot « ajouts de la 3e » : « Enchaîner avec des décimaux »)
  const sept = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-06", palier: 7});
  assert.deepEqual(sept.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7]);
});

test("le serveur : 8 en tête (le défaut, il ne s'écrit pas), 7 s'écrit ; l'ancien 4 se relit 8 ; la page du professeur sans « en préparation »", () => {
  const applis = lire("_serveur/public/lib/applis.php");
  assert.match(applis, /'etage' => \['choix' => \[11, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10\]\]/); // (lot 3e-A : 9 se règle) (lot « la seconde » : 10) (lot « un seul ? dans les flèches » : la seconde ouverte, « tout » est la seconde)
  assert.match(applis, /'valeurs' => \[1 => 3, 2 => 4, 3 => 5, 4 => 11\]/); // (lot « un seul ? dans les flèches » : la seconde ouverte, « tout » est la seconde)
  const prof = lire("_serveur/public/prof/index.php");
  assert.match(prof, /\[8, "Ceinture marron · 4e", "Ceinture marron · 4e"\],/); // (lot 3e-A : la 3e après)
  assert.doesNotMatch(prof, /4e \(en préparation\)/);
});

test("la page : le cache monté ; les copies du professeur identiques ; VERSION", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(page, /defi_calcul\.css\?v=20261230-2/);
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
  assert.match(lire("_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|ouvrir-4e|reparations-audit|completer-cycle4|retours|plages-de-tete|japprends-tables|cp-jusqua-20|3e-A|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-lot-5-serveur$|^lot defi-conversions-ma-classe-lot-a$/m);
});

test("relecture Codex : −1 est une réponse fausse reconnue ; « 5 % de 60 = 6 ÷ 2 = 3 », une égalité vraie", () => {
  const niveau = CORE.niveauDe("L1-3").niveau;
  const vus = new Map();
  for (let g = 1; g <= 40; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(espaces(c.texte), c));
  const c = vus.get("Pour 𝑥 = −4 : 𝑥² + 15 = □");
  assert.ok(c);
  assert.equal((CORE.diagnostiquer(c, -1, "-1") || {}).nom, "le carré d’un négatif");
  const p31 = CORE.niveauDe("P3-1").niveau;
  for (let g = 1; g <= 60; g += 1) p31.composer(CORE.mulberry32(g), 120, []).filter(calcul => !calcul.b2.image.avecUn).forEach(calcul => calcul.b2.image.lignes.forEach(l => {
    const t = espaces(l.texteVu || l.texte);
    assert.ok(!/^5 % = /.test(t), t);
    if (/^5 % de /.test(t)) assert.match(t, /^5 % de [\d ]+ = [\d ,]+ ÷ 2 = $/, t);
  }));
});
