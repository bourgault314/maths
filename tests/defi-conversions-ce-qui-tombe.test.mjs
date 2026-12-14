// Défi conversions — ce qui tombe VRAIMENT à « Je tente » (07/12/2026).
//
// Gwenaël, en testant « Mes premiers repères » : « jamais j'ai eu à deviner
// des objets… ils sont pas tous tombés quand j'ai validé ». Le tirage commun
// du lot 2 (05/12) avait fait disparaître « Qu'est-ce qui pèse environ
// 1 kg ? » de toutes les étoiles de repères, sans que personne le voie : les
// tests comptaient les SORTES, et « Relie » et « Qu'est-ce qui… ? » sont la
// même sorte. Ce test regarde les FAÇONS DE DEMANDER, et les éléments :
//  1. chaque façon de demander que « À toi » enseigne tombe dans les
//     « Je tente » (sur 150 tirages), sauf les exceptions écrites ici, une
//     par une, avec leur raison ; une façon neuve qui ne tombe jamais fait
//     échouer le test ;
//  2. une étoile de repères pose TOUS ses repères à chaque « Je tente », dans
//     les deux sens (au moins deux « Qu'est-ce qui… ? »), et ne relie que des
//     objets d'une même grandeur ;
//  3. « Les relations des bases » pose ses 10 relations à chaque fois.
//   node --test tests/defi-conversions-ce-qui-tombe.test.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const C = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");

const TIRAGES = Number(process.env.TOMBE_TIRAGES || 150);
// La façon de demander : la sorte, le genre de question (et sa variante).
const facon = q => { const d = q.donnees || {}; return `${G.sorte(q).id}:${d.type || "?"}${typeof d.sorte === "string" ? `/${d.sorte}` : ""}`; };
// Deux réponses proposées : jamais posé dans « Je tente » (une chance sur deux).
const deuxChoix = q => q.forme === "vrai-faux" || (q.forme === "qcm" && (q.choix || []).length === 2);

const {excuse} = require("./defi-conversions-exceptions-tombe.cjs");

test("chaque façon de demander de « À toi » tombe à « Je tente », sauf les exceptions écrites", () => {
  const manque = [];
  C.ETOILES.forEach(e => {
    const tombe = new Set();
    for (let g = 1; g <= TIRAGES; g += 1) G.tente(e.code, {graine: g * 7919}).forEach(q => tombe.add(facon(q)));
    const enseigne = {};
    for (let g = 1; g <= 40; g += 1) G.apprends(e.code, {graine: g * 13}).forEach(q => { if (!deuxChoix(q)) enseigne[facon(q)] = q.texte; });
    Object.keys(enseigne).filter(k => !tombe.has(k) && !excuse(e.code, k)).forEach(k => manque.push(`${e.code} ${k} « ${enseigne[k].slice(0, 60)} »`));
  });
  assert.deepEqual(manque, [], `jamais posé à « Je tente » :\n${manque.join("\n")}`);
});

test("une étoile de repères : tous ses repères à chaque « Je tente », les deux sens, « Relie » d'une seule grandeur", () => {
  const reperes = C.ETOILES.filter(e => e.parCoeur && e.sortes.flat().includes("repere"));
  assert.deepEqual(reperes.map(e => e.code).sort(), ["R1", "R10", "R3", "R4", "R5", "R8"]);
  reperes.forEach(e => {
    const tous = G.faitsEtoile(e.code).filter(f => f.startsWith("r:") && !f.endsWith(":nom"));
    for (let g = 1; g <= TIRAGES; g += 1) {
      const s = G.tente(e.code, {graine: g * 104729 + 7});
      const ou = `${e.code} tirage ${g}`;
      assert.equal(s.length, e.questions, `${ou} : ${s.length} questions`);
      const vus = new Set(s.flatMap(q => G.faitsDe(q)));
      const manquent = tous.filter(f => !vus.has(f));
      assert.deepEqual(manquent, [], `${ou} : des repères ne tombent pas`);
      const quoi = s.filter(q => (q.donnees || {}).type === "repere-quoi").length;
      assert.ok(quoi >= 2, `${ou} : ${quoi} « Qu'est-ce qui… ? » (2 au moins)`);
      s.filter(q => q.forme === "associer").forEach(q => assert.equal(new Set(q.donnees.reperes.map(r => C.repere(r).grandeur)).size, 1, `${ou} : « ${q.texte} » relie plusieurs grandeurs`));
      // (Un premier repère vaut 1 : jamais « … pèse … kg » à écrire.)
      s.filter(q => (q.donnees || {}).type === "repere" && ["saisie", "valeur"].includes(q.donnees.sorte)).forEach(q => assert.notEqual(String(C.repere(q.donnees.repere).nombre), "1", `${ou} : « ${q.texte} » (la réponse est 1)`));
    }
  });
  // « Mes premiers repères » : les 10 questions choisies par Gwenaël le 07/12.
  for (let g = 1; g <= 50; g += 1) {
    const s = G.tente("R1", {graine: g * 31});
    const n = id => s.filter(q => q.sorteEtoile === id).length;
    assert.deepEqual([n("repere"), n("regle"), n("nom")], [7, 1, 2], `R1 tirage ${g}`);
    assert.equal(s.filter(q => q.forme === "associer").length, 3, `R1 tirage ${g} : trois « Relie »`);
  }
});

test("« Les relations des bases » : les 10 relations à chaque « Je tente »", () => {
  const tous = G.faitsEtoile("P1").filter(f => f.startsWith("u:"));
  assert.equal(tous.length, 10);
  for (let g = 1; g <= TIRAGES; g += 1) {
    const vus = new Set(G.tente("P1", {graine: g * 7919}).flatMap(q => G.faitsDe(q)));
    assert.deepEqual(tous.filter(f => !vus.has(f)), [], `P1 tirage ${g}`);
  }
});

test("un retour d'une étoile de repères : deux noms d'unités au plus, « Qu'est-ce qui… ? » permis", () => {
  let quoi = 0;
  for (let g = 1; g <= 60; g += 1) {
    for (let n = 0; n < 4; n += 1) {
      const s = G.retour("R1", {numero: n, graine: g * 31 + n});
      assert.ok(s.filter(q => q.sorteEtoile === "nom").length <= 2, `R1 retour ${n} : trop de noms`);
      quoi += s.filter(q => (q.donnees || {}).type === "repere-quoi").length;
    }
  }
  assert.ok(quoi > 0, "jamais « Qu'est-ce qui… ? » dans un retour");
});

test("les relations (P1 à P4) : les trois grandeurs à chaque « Je tente »", () => {
  const G3 = {m: "L", dm: "L", cm: "L", mm: "L", km: "L", hm: "L", dam: "L", g: "M", kg: "M", t: "M", mg: "M", dg: "M", cg: "M", dag: "M", hg: "M", q: "M", L: "C", dL: "C", cL: "C", mL: "C", hL: "C", daL: "C"};
  ["P1", "P2", "P3", "P4"].forEach(code => {
    for (let g = 1; g <= TIRAGES; g += 1) {
      const vues = new Set();
      G.tente(code, {graine: g * 7919}).forEach(q => G.faitsDe(q).filter(f => f.startsWith("u:")).forEach(f => f.slice(2).split("-").forEach(u => { if (G3[u]) vues.add(G3[u]); })));
      assert.equal(vues.size, 3, `${code} tirage ${g} : ${[...vues].join("")}`);
    }
  });
});

// 14/12/2026, remarque d'un élève relayée par Gwenaël : dans « Les relations
// des bases », « 1 000 kg = … t », « 100 cL = … L » tombaient 4 fois sur 10.
// L'autre sens (vers la grande unité) : une seule question par « Je tente »,
// une au plus par retour ; diviser, c'est « Vers une unité plus grande ».
test("« Les relations des bases » : l'autre sens une seule fois à « Je tente », une au plus par retour", () => {
  const versLaGrande = q => (q.donnees || {}).type === "conv" && G.exposant(q.donnees.de) < G.exposant(q.donnees.vers);
  for (let g = 1; g <= TIRAGES; g += 1) {
    const s = G.tente("P1", {graine: g * 7919});
    assert.equal(s.filter(versLaGrande).length, 1, `P1 tirage ${g} : ${s.filter(versLaGrande).map(q => q.texte).join(" ; ")}`);
    assert.ok(s.filter(q => q.sorteEtoile === "fois").length <= 3, `P1 tirage ${g} : trop de « combien de fois »`);
    for (let n = 0; n < 4; n += 1) {
      const r = G.retour("P1", {numero: n, graine: g});
      assert.ok(r.filter(versLaGrande).length <= 1, `P1 retour ${n}, tirage ${g}`);
    }
  }
});
