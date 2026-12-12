import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

// Défi conversions, lot A de l'audit du 12/12/2026 : Ma classe dit qui
// bloque, ce qu'il faut reprendre en classe, et montre la grille élèves ×
// étoiles à la place du tableau. Aucune donnée nouvelle : tout est lu par le
// moteur (etoileDe) sur le parcours que le serveur garde déjà. Ici, les
// règles de la page (les fonctions recopiées telles quelles de
// _serveur/public/prof/index.php) sur des parcours faits par les gestes du
// moteur ; la page, au navigateur : tests/defi-conversions-lot-5-ecrans.cjs.

const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const exiger = createRequire(import.meta.url);
const CONV = exiger("../_serveur/public/prof/defi_conversions_parcours.js");
const CONV_CARTE = exiger("../_serveur/public/prof/conversions_carte.js");
const page = lire("_serveur/public/prof/index.php");

const morceau = (debut, fin) => {
  const a = page.indexOf(debut);
  const b = page.indexOf(fin, a);
  assert.ok(a > 0 && b > a, `trouvé : ${debut}`);
  return page.slice(a, b);
};
const code = morceau("  const BLOQUE_CONV = Object.freeze(", "  // La ceinture en cours d'un élève lu");
const R = new Function("CONV", "CONV_CARTE", `${code}\nreturn {etoileConv, douteuxConv, raisonBloqueConv, poidsBloqueConv, planConv, etoilesConv, blocagesConv, BLOQUE_CONV};`)(CONV, CONV_CARTE);
const J = "2026-12-10";
const lire1 = (p, c) => R.etoileConv(CONV.etoileDe(p, c));
const lu = p => ({lisible: true, commence: true, parEtoile: new Map(CONV.CODES.map(c => [c, lire1(p, c)]))});

test("les six états d'une étoile, lus par le moteur", () => {
  let p = CONV.creer();
  assert.equal(lire1(p, "P1").etat, "vide");
  p = CONV.noterTenteRate(p, "P1", J);
  assert.equal(lire1(p, "P1").etat, "essai", "un « Je tente » raté : commencée");
  p = CONV.noterTenteRate(p, "P1", J);
  assert.equal(lire1(p, "P1").etat, "bloque", "deux : bloque");
  assert.equal(R.raisonBloqueConv(lire1(p, "P1")), "« Je tente » raté 2 fois");
  let q = CONV.creer();
  q = CONV.noterLecon(q, "D2", "arretee", J);
  q = CONV.noterLecon(q, "D2", "arretee", J);
  assert.equal(lire1(q, "D2").etat, "essai", "leçon arrêtée 2 fois : pas encore");
  q = CONV.noterLecon(q, "D2", "arretee", J);
  assert.equal(lire1(q, "D2").etat, "bloque", "3 fois : « à voir en classe » du moteur");
  assert.equal(R.raisonBloqueConv(lire1(q, "D2")), "leçon arrêtée 3 fois");
  // Gagnée, revue, partie, regagnée, repartie.
  p = CONV.gagner(p, "P1", J, {parTente: true}).parcours;
  assert.equal(lire1(p, "P1").etat, "gagnee");
  assert.equal(lire1(p, "P1").tentes, 0, "gagnée : ses essais ratés d'avant ne comptent plus");
  p = CONV.noterRetour(p, "P1", "juste", "2026-12-11");
  assert.equal(lire1(p, "P1").etat, "tenu", "un retour réussi : gagnée et revue");
  p = CONV.noterRetour(p, "P1", "perdue", "2026-12-12", 1);
  assert.equal(lire1(p, "P1").etat, "perdue", "partie une fois : à regagner, ne bloque pas");
  p = CONV.gagner(p, "P1", "2026-12-12", {parTente: true}).parcours;
  p = CONV.noterRetour(p, "P1", "perdue", "2026-12-13", 1);
  assert.equal(lire1(p, "P1").etat, "bloque", "partie 2 fois : bloque");
  assert.equal(R.raisonBloqueConv(lire1(p, "P1")), "gagnée puis partie 2 fois au retour");
  for (let k = 0; k < 12; k += 1) q = CONV.noterTenteRate(q, "C1", J);
  assert.equal(R.raisonBloqueConv(lire1(q, "C1")), "« Je tente » raté 9 fois ou plus", "le moteur s'arrête à 9");
});

test("les seuils sont ceux de Défi calcul (« Je tente » 2, leçon 3) et du moteur (à voir en classe)", () => {
  assert.deepEqual({...R.BLOQUE_CONV}, {tentes: 2, arrets: 3, perdues: 2});
  assert.equal(R.BLOQUE_CONV.arrets, CONV.SEUILS.apprends.arrets);
});

test("la carte : toutes les étoiles des ceintures prêtes, dans l'ordre, chacune une fois", () => {
  const plan = R.planConv();
  assert.deepEqual(plan.map(p => p.n), CONV_CARTE.PALIERS.filter(p => CONV_CARTE.palierPret(p.n)).map(p => p.n));
  const codes = R.etoilesConv().map(e => e.cle);
  assert.equal(new Set(codes).size, codes.length);
  plan.forEach(p => assert.deepEqual(p.lignes.flatMap(l => l.cases.map(e => e.cle)), CONV_CARTE.etoilesDuPalier(p.n).map(e => e.code)));
  R.etoilesConv().forEach(e => assert.ok(e.nom && !/^[A-Z]\d/.test(e.nom), `${e.cle} a un nom`));
});

test("les blocages d'un élève : la leçon arrêtée 3 fois d'abord, puis le plus d'essais ratés", () => {
  let p = CONV.creer();
  p = CONV.noterTenteRate(CONV.noterTenteRate(p, "C1", J), "C1", J);
  for (let k = 0; k < 4; k += 1) p = CONV.noterTenteRate(p, "P1", J);
  for (let k = 0; k < 3; k += 1) p = CONV.noterLecon(p, "D2", "arretee", J);
  assert.deepEqual(R.blocagesConv(lu(p)).map(b => b.etoile.cle), ["D2", "P1", "C1"]);
  assert.deepEqual(R.blocagesConv({lisible: true, commence: false}), [], "rien reçu : rien");
  assert.deepEqual(R.blocagesConv(null), []);
});

test("la page : la grille remplace le tableau, garde « Revenir à… », et ne laisse aucun prénom hors de l'onglet", () => {
  assert.match(page, /\$\("enveloppe-tableau"\)\.hidden = vide \|\| appliAffichee === "defi-conversions";/);
  assert.match(morceau("  function dessinerGrilleConv(", "  // Ce qu'il en est d'une étoile"), /peutRevenir\(eleve\)[\s\S]*revenirA\(eleve\)/);
  ["cv-bloque-liste", "cv-bloque-pied", "cv-reprendre-corps", "cv-ceintures", "cv-grille", "cv-legende"].forEach(id => {
    assert.match(morceau("  const ZONES_TEXTE = [", "];"), new RegExp(`"${id}"`), `${id} vidé à la déconnexion`);
    assert.match(morceau("  function viderZonesConv()", "\n  }\n"), new RegExp(`"${id}"`), `${id} vidé hors de l'onglet`);
  });
  ["cv-haut", "cv-grille-carte"].forEach(id => assert.match(morceau("  const BLOCS_A_CACHER = [", "];"), new RegExp(`"${id}"`)));
  // Rien du serveur ne devient du HTML.
  const onglet = morceau("  // ------------------------------------------- l'onglet Défi conversions", "  // La fiche d'un élève dans Défi conversions");
  assert.doesNotMatch(onglet, /innerHTML|insertAdjacentHTML/);
  // Le nom de chaque étoile au-dessus de SA case : des colonnes de largeur fixe.
  assert.match(page, /\.cv-table th\.cv-nom-col, \.cv-table td\.cv-c \{ width: 30px; min-width: 30px; max-width: 30px;/);
  // « La classe » : les élèves qui bloquent en conversions sont dans « À aider ».
  assert.match(morceau("  function aiderDe(bilan)", "  // « À féliciter »"), /cle === "defi-conversions"[\s\S]*blocagesConv\(eleve\.lu\)/);
});

test("« Projeter » : l'étoile s'ouvre dans l'appli en mode professeur, son panneau ouvert", () => {
  const onglet = morceau("  // ------------------------------------------- l'onglet Défi conversions", "  // La fiche d'un élève dans Défi conversions");
  assert.match(onglet, /\?prof=1&etoile=\$\{encodeURIComponent\(etoile\.cle\)\}/);
  assert.match(morceau("  function dessinerReprendreConv(", "\n  }\n"), /lienProjeterConv\(o\.etoile\)/);
  assert.match(morceau("  function dessinerGrilleConv(", "  // Ce qu'il en est d'une étoile"), /lienProjeterConv\(etoile\)/);
  const appli = readFileSync(new URL("../outils/conversions/defi_conversions.html", import.meta.url), "utf8");
  const fonction = appli.slice(appli.indexOf("    function etoileDemandee() {"), appli.indexOf("    function allerProf() {"));
  assert.match(fonction, /if \(!PROF\) return;/, "seulement en mode professeur");
  assert.match(fonction, /ligneDe\(code\)/, "un code inconnu : la carte seule");
  assert.match(fonction, /accueil\(ligne\.palier\);\s*ouvrirPanneau\(code\);/);
  assert.match(appli, /if \(!SUIVI\) \{ harmoniserFaits\(\); accueil\(\); etoileDemandee\(\); return; \}/);
});

test("correctif Codex : un parcours abîmé ne fait pas bloquer une étoile", () => {
  const vraie = CONV.pourServeur(CONV.noterTenteRate(CONV.creer(), "P1", J));
  const abime = JSON.parse(JSON.stringify(vraie));
  abime.etoiles.P1[CONV.E.tentes] = 50;
  const lue = CONV.normaliser(abime);
  assert.equal(CONV.etoileDe(lue, "P1")[CONV.E.tentes], 9, "le moteur ramène 50 à 9");
  const d = R.douteuxConv(abime.etoiles.P1, lue.etoiles.P1);
  assert.ok(d.has("tentes"));
  assert.notEqual(R.etoileConv(CONV.etoileDe(lue, "P1"), d).etat, "bloque", "50 essais : écartés, pas « bloque »");
  // Un vrai compte de 2 reste un blocage.
  const deux = CONV.pourServeur(CONV.noterTenteRate(CONV.noterTenteRate(CONV.creer(), "P1", J), "P1", J));
  const lu2 = CONV.normaliser(deux);
  assert.equal(R.etoileConv(CONV.etoileDe(lu2, "P1"), R.douteuxConv(deux.etoiles.P1, lu2.etoiles.P1)).etat, "bloque");
  // Une date de premier gain illisible : les essais d'avant ne comptent pas.
  const date = JSON.parse(JSON.stringify(deux));
  date.etoiles.P1[CONV.E.gagnee] = "pas une date";
  const lu3 = CONV.normaliser(date);
  assert.notEqual(R.etoileConv(CONV.etoileDe(lu3, "P1"), R.douteuxConv(date.etoiles.P1, lu3.etoiles.P1)).etat, "bloque");
  assert.equal(R.douteuxConv(null, null).size, 0);
});

test("correctif Codex : hors de l'onglet, plus de prénoms ; la bulle au clavier ; le moteur absent", () => {
  assert.match(page, /if \(vue !== "appli" \|\| appliAffichee !== "defi-conversions"\) viderZonesConv\(\);/);
  assert.match(page, /if \(!conv \|\| vue !== "appli"\) \{\s*if \(typeof viderZonesConv === "function"\) viderZonesConv\(\);/);
  assert.match(morceau("  function dessinerGrilleConv(", "  // Ce qu'il en est d'une étoile"), /evenement\.detail === 0[\s\S]*premier\.focus\(\)/);
  assert.match(morceau("  function dessinerTableauConversions(", "\n  }\n"), /dessinerSecoursConv\(lignes, toutes, ecriture\)[\s\S]*garderPopEleves\(\);/);
  assert.match(morceau("  function dessinerSecoursConv(", "\n  }\n"), /lienFiche\(eleve\)[\s\S]*revenirA\(eleve\)/);
  assert.doesNotMatch(page, /Ceux qui ont besoin de toi/);
});
