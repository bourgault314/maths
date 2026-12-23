// Défi calcul — lot « J'apprends des tables » (07/12/2026, choix C de
// Gwenaël).
//
// Le bug : le J'apprends des six étoiles des tables (Table de 2, de 5, de 3,
// de 4, de 6 à 9, de 10) ouvrait Défi tables dans un AUTRE onglet. Cet
// onglet n'avait pas le code de l'élève (il est gardé dans l'onglet) :
// l'élève tombait sur le Défi tables du site, comme un visiteur, et la
// flèche du haut le menait au catalogue. Pareil pour « Ouvrir Défi tables »
// en fin de série (une table ratée deux fois).
//
// Le choix C : ces étoiles ont leur J'apprends ICI, comme les autres
//  - On te montre : un produit sur la bande de la table (7 × 2 : 7 fois 2) ;
//  - J'écris : le même fait dans les deux ordres (8 × 2, puis 2 × 8) ;
//  - puis chaque cas, avec la bande ; À retenir : la carte de l'étoile ;
// et la fin de série renvoie vers l'étoile de la table, sur la carte.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[  ]/g, " ");

// Chaque base : sa table, le calcul de « On te montre », celui de J'écris.
const BASES = {
  "M4-3": {table: 2, montre: "7 × 2 = □", ecris: "2 × 8 = □"},
  "M4-4": {table: 5, montre: "6 × 5 = □", ecris: "5 × 8 = □"},
  "M4-5": {table: 3, montre: "7 × 3 = □", ecris: "3 × 8 = □"},
  "M4-6": {table: 4, montre: "8 × 4 = □", ecris: "4 × 7 = □"},
  "M4-7": {table: 7, montre: "8 × 7 = □", ecris: "9 × 6 = □"},
  "M4-8": {table: 10, montre: "7 × 10 = □", ecris: "10 × 6 = □"}
};

test("les six bases ont leur J'apprends ici : la bande de la table, puis les deux ordres", () => {
  Object.entries(BASES).forEach(([cle, attendu]) => {
    const {niveau} = CORE.niveauDe(cle);
    const a = niveau.apprends;
    assert.ok(a, `${cle} : une leçon`);
    assert.equal(niveau.defiTables, undefined, `${cle} : plus de renvoi vers Défi tables`);
    assert.equal(espaces(a.calculs.montre.texte), attendu.montre, cle);
    assert.equal(espaces(a.calculs.ecris.texte), attendu.ecris, cle);
    // On te montre : la bande de la table ; depuis le lot « bande à trous »,
    // elle se remplit depuis 0 (la première case cherchée : 1 × table).
    const image = a.represente.image;
    assert.equal(image.outil, "bande", cle);
    assert.equal(image.table, attendu.table, cle);
    assert.equal(image.cherche, 1, cle);
    const fin = a.represente.dessins[a.represente.dessins.length - 1];
    assert.equal(fin.cherche, a.calculs.montre.donnees.a, cle);
    assert.match(espaces(a.represente.consigne), /^\d+ × \d+, c’est \d+ fois \d+ : on avance de \d+ en \d+\. Remplis la bande jusqu’à \d+ × \d+\.$/, cle);
    // J'écris : « b × table », puis « table × b » — la même réponse.
    const {a: t, b, p} = a.calculs.ecris.donnees;
    // (Lot « bande à trous » : d'abord la bande depuis le repère d'avant.)
    assert.deepEqual(a.ecris.etapes.slice(-2).map(e => [espaces(e.texte), e.reponse]), [[`${b} × ${t} = □`, p], [`${t} × ${b} = □`, p]], cle);
    a.ecris.etapes.slice(0, -2).forEach(e => assert.ok(e.fil, cle));
    assert.equal(espaces(a.ecris.consigne), `${t} × ${b} = ${b} × ${t}`, cle);
    // Le dessin de J'écris : la bande de la même table, le rang b.
    // (Lot « aides du programme » : pour la table de 10, le tableau à flèches.)
    if (cle === "M4-8") a.ecris.dessins.forEach(d => assert.deepEqual([d.outil, d.depart, d.p, d.arrivee], ["tableau-fleches", b, 10, p]));
    else {
      a.ecris.dessins.forEach(d => { assert.equal(d.outil, "bande"); assert.equal(d.table, t); });
      assert.equal(a.ecris.dessins[a.ecris.dessins.length - 1].cherche, b, cle);
    }
    assert.ok(a.bilan.endsWith("."), cle);
    // J'écris tiré : toujours la table devant, jamais le fait de « On te montre » retourné.
    for (let g = 1; g <= 40; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, `${cle} : un J'écris tiré (graine ${g})`);
      const d = tire.calcul.donnees;
      assert.equal(d.a, d.table, `${cle} : ${tire.calcul.texte}`);
      assert.ok(!(d.a === a.calculs.montre.donnees.b && d.b === a.calculs.montre.donnees.a), `${cle} : ${tire.calcul.texte} retourne l'exemple`);
    }
  });
});

test("les six bases ont leur carte « À retenir » : leurs faits, et l'autre ordre", () => {
  Object.keys(BASES).forEach(cle => {
    const carte = CORE.carteParCoeur(cle);
    assert.ok(carte, cle);
    const lignes = carte.blocs.flatMap(b => b.liste || []);
    // Chaque ligne est juste.
    lignes.forEach(ligne => {
      const morceaux = ligne.split(" = ");
      const valeur = m => m.split(" × ").map(Number).reduce((x, y) => x * y, 1);
      morceaux.forEach(m => assert.equal(valeur(m), valeur(morceaux[morceaux.length - 1]), `${cle} : ${ligne}`));
    });
  });
  assert.equal(CORE.carteParCoeur("M4-3").titre, "La table de 2");
  assert.ok(CORE.carteParCoeur("M4-3").blocs[1].liste.includes("7 × 0 = 0 × 7 = 0"));
});

test("la table ratée renvoie vers son étoile ; la table de 1 n'en a pas", () => {
  assert.deepEqual({...CORE.etoileDeTable(2)}, {module: "M4", niveau: 3});
  assert.deepEqual({...CORE.etoileDeTable(5)}, {module: "M4", niveau: 4});
  assert.deepEqual({...CORE.etoileDeTable(3)}, {module: "M4", niveau: 5});
  assert.deepEqual({...CORE.etoileDeTable(4)}, {module: "M4", niveau: 6});
  [6, 7, 8, 9].forEach(t => assert.deepEqual({...CORE.etoileDeTable(t)}, {module: "M4", niveau: 7}, `table de ${t}`));
  assert.deepEqual({...CORE.etoileDeTable(10)}, {module: "M4", niveau: 8});
  [0, 1, 11, undefined].forEach(t => assert.equal(CORE.etoileDeTable(t), null, String(t)));
  // Chaque table qu'une série peut renvoyer a son étoile (sauf 1).
  const tables = new Set();
  ["M4-1", "M4-2", "M4-3", "M4-4", "M4-5", "M4-6", "M4-7", "M4-8"].forEach(cle => {
    for (let g = 1; g <= 20; g += 1) CORE.genererSerie(cle, {graine: g, total: 20}).forEach(c => tables.add(c.donnees.table));
  });
  [...tables].filter(t => t !== 1).forEach(t => assert.ok(CORE.etoileDeTable(t), `table de ${t}`));
});

test("la carte de l'élève ne sait plus rien de Défi tables", () => {
  assert.equal(CARTE.modules.find(f => f.id === "M4").tables, undefined);
  const etoiles = P.carteEleve(P.creerParcours(), CARTE, {aujourdhui: "2026-12-08"}).etages.flatMap(e => e.lignes.flatMap(l => l.etoiles));
  ["M4-3", "M4-8"].forEach(cle => {
    const e = etoiles.find(x => x.cle === cle);
    assert.ok(e, cle);
    assert.equal("tables" in e, false, cle);
  });
});

test("la page : rien ne s'ouvre dans un autre onglet, rien ne mène à Défi tables", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.doesNotMatch(page, /defi[-_]tables/i);
  assert.doesNotMatch(page, /window\.open|_blank/);
  assert.doesNotMatch(page, /estBase|ouvrirDefiTables|BOUTON_TABLES/);
  // Le même bouton J'apprends pour toutes les étoiles.
  assert.match(page, /const apprendsDe = \(id, n, lancer\) => \["J’apprends", BOUTON_APPRENDS, lancer\];/);
  // La fin de série : « Revoir la table de 7 » ouvre le panneau de son étoile, sur la carte.
  assert.match(page, /const etoile = table \? CORE\.etoileDeTable\(table\) : null;/);
  assert.match(page, /\[`Revoir la table de \$\{table\}`, "secondary", \(\) => \{ versAccueil\(\); ouvrirPlusFacile\(etoile\); \}\]/);
  // La copie du serveur (page du professeur) est la même que celle du site.
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f => assert.equal(lire(`../_serveur/public/prof/${f}`), lire(`../outils/calcul_mental/${f}`), f));
});
