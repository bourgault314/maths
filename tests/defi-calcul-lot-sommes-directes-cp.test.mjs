// 24/12/2026, demande de Gwenaël : au CP, « Sommes qui font 6 et 7 » et « Sommes
// qui font 8 et 9 » demandent aussi la somme, 5 + 3 = □, avant le nombre qui
// manque. Elles s'appellent « Sommes jusqu'à 7 » et « Sommes jusqu'à 9 », et leurs
// sommes font 5, 6 ou 7, puis 6, 7, 8 ou 9 : le titre ne donne pas la réponse.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const PARCOURS = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const TYPES = require("../outils/calcul_mental/defi_calcul_types.js");
const ETOILES = {
  "A1-4": {nom: "Sommes jusqu’à 7", faits: 6, sommes: 7, totaux: [5, 6, 7], trous: [6, 7], ecritures: 48},
  "A1-5": {nom: "Sommes jusqu’à 9", faits: 8, sommes: 10, totaux: [6, 7, 8, 9], trous: [8, 9], ecritures: 71}
};
const estSomme = c => c.forme === "somme";

test("la somme arrive en premier dans la liste ; les trous gardent le numéro 1, et leur ✓", () => {
  for (const cle of Object.keys(ETOILES)) {
    assert.deepEqual(TYPES.typesDe(cle).map(t => [t.n, t.nom]), [[2, "Trouver la somme"], [1, "Trouver le nombre manquant"]]);
    const [module, niveau] = [cle.split("-")[0], Number(cle.split("-")[1])];
    const jour = {aujourdhui: "2026-12-24"};
    let p = PARCOURS.noterLeconCommencee(PARCOURS.creerParcours(), {module, niveau}, jour);
    p = PARCOURS.appliquerMarques(p, {module, niveau, marques: {1: "appris"}}, jour).parcours;
    assert.deepEqual(PARCOURS.marquesDe(PARCOURS.normaliserParcours(p, jour), module, niveau).slice(0, 2), ["ok", null], `${cle} : le ✓ d'avant reste aux trous`);
    p = PARCOURS.appliquerMarques(p, {module, niveau, marques: {2: "appris"}}, jour).parcours;
    assert.equal(PARCOURS.typesAppris(p, {module, niveau, types: 2}), true, `${cle} : les deux types appris`);
  }
});

test("J'apprends : une carte par fait dans chaque type, plus une par petit total, sans « + 0 »", () => {
  for (const [cle, {nom, faits, sommes, totaux, trous}] of Object.entries(ETOILES)) for (let graine = 1; graine <= 40; graine += 1) {
    assert.equal(CORE.niveauDe(cle).niveau.nom, nom);
    const cas = CORE.casDApprendre(cle, {graine});
    const [somme, trou] = TYPES.typesDe(cle).map(type => cas.filter(c => TYPES.estDuType(type, c.axes)));
    assert.deepEqual([somme.length, trou.length], [sommes, faits], cle);
    assert.ok(somme.every(c => c.calculs.every(estSomme)) && trou.every(c => !c.calculs.some(estSomme)), cle);
    assert.deepEqual([...new Set(somme.flatMap(c => c.calculs.map(x => x.reponse)))].sort(), totaux, cle);
    assert.ok(trou.every(c => c.calculs.every(x => trous.includes(x.donnees.m))), `${cle} : les trous ne changent pas`);
    somme.forEach(c => c.calculs.forEach(x => {
      assert.ok(totaux.includes(x.reponse) && x.donnees.n > 0 && x.donnees.d > 0, x.texte);
      assert.deepEqual([...CORE.imageDe(x).cherche], ["haut", 0], `${x.texte} : les deux barres, le tout à trouver`);
      assert.equal(CORE.manipulationDe(x).outil, "perles", x.texte);
    }));
  }
  for (const cle of Object.keys(ETOILES)) {
    const [{exemple, graine}] = TYPES.typesDe(cle);
    assert.ok(CORE.casDApprendre(cle, {graine}).some(c => c.calculs.some(x => x.texte.replace(/\s/g, "") === exemple.replace(/\s/g, ""))), `${cle} : l'exemple se tire`);
  }
});

test("Je tente : trois sommes, dont une plus petite, et les trous ; tous les faits une fois ; chaque type marqué", () => {
  for (const [cle, {faits, totaux, trous, ecritures}] of Object.entries(ETOILES)) {
    const vus = new Map();
    for (let graine = 1; graine <= 1500; graine += 1) {
      const serie = CORE.genererTentative(cle, {graine, essai: graine});
      assert.equal(serie.length, faits + 1, `${cle}, graine ${graine}`);
      assert.equal(new Set(serie.map(c => CORE.faitDeTentative(cle, c)[0])).size, faits + 1, `${cle}, graine ${graine} : chaque fait une fois`);
      const sommes = serie.filter(estSomme).map(c => c.reponse);
      assert.equal(sommes.length, 3, `${cle}, graine ${graine}`);
      assert.equal(sommes.filter(r => r < trous[0]).length, 1, `${cle}, graine ${graine} : une petite somme`);
      assert.ok(sommes.every(r => totaux.includes(r)), `${cle}, graine ${graine}`);
      serie.forEach(c => vus.set(c.texte, (vus.get(c.texte) || 0) + 1));
      if (graine === 1) assert.deepEqual(TYPES.marquerTentative(cle, {}, serie.map(c => ({axes: CORE.axesDuJeTente(cle, c), juste: !estSomme(c)}))), {1: 1, 2: 2}, `${cle} : une somme fausse ne touche pas les trous`);
    }
    // (3 + 3 et 4 + 4 n'ont qu'un ordre : ils reviennent plus que les autres.)
    assert.ok(Math.max(...vus.values()) <= 750, `${cle} : le plus fréquent ${Math.max(...vus.values())} fois sur 1 500`);
    assert.ok(vus.size >= ecritures, `${cle} : ${vus.size} écritures`);
  }
});
