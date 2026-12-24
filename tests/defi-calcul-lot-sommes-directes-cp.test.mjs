// 24/12/2026, accord de Gwenaël (« ok on ajoute ») : au CP, « Sommes qui font
// 6 et 7 » et « Sommes qui font 8 et 9 » demandent aussi la somme, 5 + 3 = □,
// avant le nombre qui manque.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const PARCOURS = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const TYPES = require("../outils/calcul_mental/defi_calcul_types.js");
const ETOILES = {"A1-4": {faits: 6, sommes: 2, totaux: [6, 7]}, "A1-5": {faits: 8, sommes: 3, totaux: [8, 9]}};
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

test("J'apprends : un cas par fait dans chaque type, sans « + 0 »", () => {
  for (const [cle, {faits, totaux}] of Object.entries(ETOILES)) for (let graine = 1; graine <= 40; graine += 1) {
    const cas = CORE.casDApprendre(cle, {graine});
    const [somme, trou] = TYPES.typesDe(cle).map(type => cas.filter(c => TYPES.estDuType(type, c.axes)));
    assert.deepEqual([somme.length, trou.length], [faits, faits], cle);
    assert.ok(somme.every(c => c.calculs.every(estSomme)) && trou.every(c => !c.calculs.some(estSomme)), cle);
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

test("Je tente : tous les faits une fois, des sommes et des trous mêlés, chaque type marqué", () => {
  for (const [cle, {faits, sommes}] of Object.entries(ETOILES)) {
    const vus = new Map();
    for (let graine = 1; graine <= 1500; graine += 1) {
      const serie = CORE.genererTentative(cle, {graine, essai: graine});
      assert.equal(serie.length, faits, `${cle}, graine ${graine}`);
      assert.equal(new Set(serie.map(c => CORE.faitDeTentative(cle, c)[0])).size, faits, `${cle}, graine ${graine} : chaque fait une fois`);
      const n = serie.filter(estSomme).length;
      assert.ok(n >= 2 && n <= sommes, `${cle}, graine ${graine} : ${n} sommes`);
      serie.forEach(c => vus.set(c.texte, (vus.get(c.texte) || 0) + 1));
      if (graine === 1) assert.deepEqual(TYPES.marquerTentative(cle, {}, serie.map(c => ({axes: CORE.axesDuJeTente(cle, c), juste: !estSomme(c)}))), {1: 1, 2: 2}, `${cle} : une somme fausse ne touche pas les trous`);
    }
    // (3 + 3 et 4 + 4 n'ont qu'un ordre : ils reviennent plus que les autres.)
    assert.ok(Math.max(...vus.values()) <= 750, `${cle} : le plus fréquent ${Math.max(...vus.values())} fois sur 1 500`);
    assert.ok(vus.size >= 44, `${cle} : ${vus.size} écritures`);
  }
});
