// Lot CE1 « deux cases » (09/12/2026, choix de Gwenaël : vu en classe, à la
// 2e ceinture — « 2/5 + 1/5 + 1/5 = □/5 » se faisait en additionnant les
// numérateurs, sans penser au dénominateur ; planche « numérateur et
// dénominateur » validée, deux cases sur TOUS les calculs) :
//  - « Fractions : même dénominateur » (F8-1) : la réponse se tape dans une
//    fraction à deux cases, « 2/5 + 2/5 = □/□ » ; une fraction égale est
//    juste ; la clé du calcul ne change pas (retours, calculs ratés) ;
//  - « Avec le dessin » : l'accolade porte « ?/? » (le dénominateur se lit
//    sur la barre) ; la correction écrit la fraction ;
//  - On te montre et Je représente gardent une case (règle 34) ; J'écris
//    finit par la fraction entière ;
//  - deux erreurs neuves : les dénominateurs ajoutés (4/10), le dénominateur
//    changé (le numérateur juste) ; les erreurs d'avant lisent le numérateur ;
//  - « 1 moins une fraction » (F8-2) ne change pas.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const net = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");

function calculsDe(cle, genre = "entraine") {
  const vus = new Map();
  for (let g = 1; g <= 40; g += 1) {
    const s = CORE.genererSerie(cle, {graine: g, genre, total: 25});
    [...s, ...(s.reserve || [])].forEach(c => vus.set(c.cle, c));
  }
  return [...vus.values()];
}
const F81 = calculsDe("F8-1");
const trouver = texte => F81.find(c => c.texte === texte) || CORE.genererSerie("F8-1", {graine: 1, genre: "entraine", total: 25}).find(c => c.texte === texte);

test("F8-1 : tous les calculs se tapent en fraction à deux cases, la vue garde le dénominateur", () => {
  assert.ok(F81.length > 100, `${F81.length} calculs`);
  for (const c of F81) {
    assert.match(c.texte, / = □\/□$/, c.texte);
    assert.ok(CORE.aFractionACases(c.texte));
    const v = c.vue;
    assert.ok(v, `${c.texte} : sa vue`);
    const d = Number(/□\/(\d+)$/.exec(v.texte)[1]);
    assert.equal(c.texte, v.texte.replace(`□/${d}`, "□/□"));
    assert.equal(c.ecrite, `${v.reponse}/${d}`);
    assert.ok(Math.abs(c.reponse - v.reponse / d) < 1e-12);
    assert.equal(c.cle, v.cle, "la clé ne change pas");
    assert.match(c.cle, /^F8-1-/);
  }
  for (const genre of ["tente", "entraine"]) {
    const s = CORE.genererSerie("F8-1", {graine: 7, genre, total: 12});
    assert.ok(s.every(c => / = □\/□$/.test(c.texte)), genre);
  }
});

test("F8-1 : l'aide porte « ?/? », la correction la fraction", () => {
  const fiche = CORE.moduleDe("F8");
  for (const c of F81.slice(0, 60)) {
    const aide = fiche.aide(c);
    const image = fiche.image(c);
    assert.equal(aide.outil, "barre-droite");
    assert.equal(aide.bas.texte, "?/?", c.texte);
    assert.equal(image.bas.texte, c.ecrite, c.texte);
    assert.match(net(fiche.phrase(c)), new RegExp(`= ${c.ecrite.replace("/", "\\/")}\\.$`));
  }
  // La vue (une case) garde « ?/5 ».
  const c = trouver("2/5 + 2/5 = □/□");
  assert.equal(CORE.moduleDe("F8").aide(c.vue).bas.texte, "?/5");
});

test("F8-1 : la réponse — la bonne fraction, une fraction égale ; les erreurs du dénominateur", () => {
  const c = trouver("2/5 + 2/5 = □/□");
  const juste = ecrit => CORE.estJuste(c, CORE.lireReponseDe(c, ecrit), ecrit);
  assert.equal(juste("4/5"), true);
  assert.equal(juste("8/10"), true, "une fraction égale est juste");
  assert.equal(juste("4/10"), false);
  assert.equal(juste("4/7"), false);
  const cause = ecrit => CORE.diagnostiquer(c, CORE.lireReponseDe(c, ecrit), ecrit);
  const ajoutes = cause("4/10");
  assert.equal(ajoutes.c, 5);
  assert.equal(ajoutes.nom, "les dénominateurs ajoutés");
  assert.match(net(ajoutes.texte), /^4\/10 : tu as ajouté aussi les dénominateurs\. Les parts restent des cinquièmes : 2 cinquièmes \+ 2 cinquièmes = 4 cinquièmes, 4\/5\.$/u);
  const change = cause("4/7");
  assert.equal(change.c, 6);
  assert.match(net(change.texte), /^Le numérateur est juste : 4\. Mais les parts restent des cinquièmes : le dénominateur reste 5, 4\/5\.$/u);
  // Plusieurs termes : le dénominateur multiplié par leur nombre.
  const u = F81.find(x => x.forme === "unitaires" && x.vue.lu.cotes[0].length === 3);
  const d = u.donnees.parts;
  const n = u.vue.reponse;
  assert.equal(CORE.diagnostiquer(u, n / (3 * d), `${n}/${3 * d}`).c, 5);
  // Le mauvais sens (erreur d'avant), lu sur le numérateur.
  const m = trouver("3/5 + 1/5 = □/□");
  const sens = CORE.diagnostiquer(m, 2 / 5, "2/5");
  assert.equal(sens.c, 3);
  assert.match(net(sens.texte), /^2\/5 : tu as soustrait\. Ici, on ajoute 1\/5\.$/u);
  // Aucune cause ne tombe sur une bonne réponse.
  for (const x of F81) assert.equal(CORE.diagnostiquer(x, x.reponse, x.ecrite), null, x.texte);
});

test("F8-1 : la leçon — On te montre et Je représente à une case, J'écris finit par □/□", () => {
  const lecon = CORE.niveauDe("F8-1").niveau.apprends;
  assert.equal(lecon.calculs.montre.texte, "3/8 + 3/8 = □/8");
  assert.equal(lecon.represente.texte, "5/8 + 2/8 = □/8");
  assert.equal(lecon.represente.image.bas.texte, "?/8");
  assert.equal(lecon.calculs.ecris.texte, "4/10 + 3/10 = □/□");
  const etapes = lecon.ecris.etapes;
  assert.deepEqual(etapes.map(e => e.texte), ["4 + 3 = □", "4/10 + 3/10 = □/□"]);
  assert.equal(etapes[1].ecrite, "7/10");
  assert.equal(lecon.ecris.ecrite, "7/10");
  assert.equal(lecon.ecris.dessins[0].bas.texte, "?/?");
  // J'écris tiré : la même fin.
  const c = trouver("2/5 + 1/5 = □/□");
  const e = CORE.ecrisDuCalcul("F8-1", c);
  assert.deepEqual(e.etapes.map(x => x.texte), ["2 + 1 = □", "2/5 + 1/5 = □/□"]);
  assert.equal(e.etapes[1].ecrite, "3/5");
  assert.equal(net(e.consigne), "2/5 + 1/5 = ?");
});

test("F8-1 : les imposés, et « Compléter une fraction à 1 » ne change pas", () => {
  const imposes = CORE.niveauDe("F8-1").niveau.imposes.map(c => c.texte);
  assert.deepEqual(imposes, ["2/5 + 2/5 = □/□", "9/10 − 4/10 = □/□"]);
  const f82 = calculsDe("F8-2");
  assert.ok(f82.length > 30);
  assert.ok(f82.every(c => !CORE.aFractionACases(c.texte) && !c.vue), "F8-2 garde sa case");
});

test("la page et le serveur : le cache et VERSION du lot", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-ma-classe-lot-a$/m);
  assert.equal(lire("../outils/calcul_mental/defi_calcul_core.js"), lire("../_serveur/public/prof/defi_calcul_core.js"));
});
