// Lot « les mots et le choix de l'opération » de Défi calcul (23/12/2026,
// planches validées par Gwenaël le 23/12) : somme, différence, produit,
// quotient (O1, quatre étoiles), et « Choisir l'opération » (O2, trois
// étoiles) — l'élève touche le bon calcul parmi quatre, il ne le fait pas.
//  - Les numéros des 96 situations sont ÉCRITS dans le journal des élèves
//    (« P12;24;6 ») : un numéro ne change jamais de situation.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const TYPES = require("../outils/calcul_mental/defi_calcul_types.js");
const RETENIR = require("../outils/calcul_mental/defi_calcul_retenir.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const FIGEES = JSON.parse(readFileSync(new URL("./defi-calcul-lot-mots-et-operations-situations.json", import.meta.url), "utf8"));

const net = t => String(t).replace(/[\s\u00a0\u202f]+/g, " ").trim();
const nombre = t => Number(String(t).replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));
const SIGNES = ["", "+", "−", "×", "÷"];
const NOMS = {
  "O1-1": ["Somme, différence, produit", 3, 6], "O1-2": ["Quotient, et les quatre mots", 4, 8], "O1-3": ["Le nom d’un calcul", 7, 8], "O1-4": ["Traduire une phrase en calcul", 8, 6],
  "O2-1": ["Choisir l’opération", 3, 8], "O2-2": ["Fois plus, fois moins", 4, 8], "O2-3": ["Choisir l’opération avec des décimaux", 7, 8]
};
const ETOILES = Object.keys(NOMS);
const PROBLEMES = ["O2-1", "O2-2", "O2-3"];
const tentative = (cle, graine) => CORE.genererTentative(cle, {graine});
// Tous les calculs que « J'apprends » et « Je tente » donnent, sur 60 graines.
const TIRES = Object.fromEntries(ETOILES.map(cle => {
  const vus = new Map();
  for (let g = 1; g <= 60; g += 1) {
    CORE.casDApprendre(cle, {graine: g}).forEach(c => c.calculs.forEach(q => vus.set(q.texte, q)));
    vus.set(CORE.genererUn(cle, g * 7919).texte, CORE.genererUn(cle, g * 7919));
  }
  return [cle, [...vus.values()]];
}));

test("sept étoiles, à leur ceinture, dans la ligne « Mots et problèmes »", () => {
  const lignes = CORE.carte().lignes.filter(l => l.nom === "Mots et problèmes");
  assert.deepEqual(lignes.map(l => [l.etage, l.cles.filter(c => !CORE.NEUVES_PB.includes(c))]).filter(([, cles]) => cles.length) /* (lot « petits problèmes » : ses étoiles suivent) */, [[3, ["O1-1", "O2-1"]], [4, ["O1-2", "O2-2"]], [7, ["O1-3", "O2-3"]], [8, ["O1-4"]]]);
  ETOILES.forEach(cle => {
    assert.equal(CORE.niveauDe(cle).niveau.nom, NOMS[cle][0]);
    assert.ok(RETENIR.carte(cle), `${cle} : sa carte « À retenir »`);
  });
});

test("les numéros des situations ne changent jamais", () => {
  const maintenant = Object.fromEntries(CORE.MO_SITUATIONS.map(s => [s.n, [s.niveau, s.op, s.enonce]]));
  Object.entries(FIGEES).forEach(([n, figee]) => assert.deepEqual(maintenant[n], figee, `la situation ${n} est écrite dans le journal des élèves`));
});

test("chaque problème : quatre calculs, le bon est celui de sa situation, son résultat est raisonnable", () => {
  PROBLEMES.forEach(cle => TIRES[cle].forEach(q => {
    const lu = CORE.moLire(q.texte);
    assert.ok(lu, q.texte);
    assert.deepEqual([...q.choix], [1, 2, 3, 4]);
    // L'opération attendue, d'après la table figée (pas d'après le moteur).
    const [, op, enonce] = FIGEES[lu.n];
    assert.equal(SIGNES[q.reponse], op, q.texte);
    // Les deux nombres de l'énoncé, relus dans l'ordre de la phrase.
    const motif = net(enonce).replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{[ab]\}/g, "(\\d[\\d ]*(?:,\\d+)?)");
    const m = new RegExp(`^${motif}`, "u").exec(net(q.texte));
    assert.ok(m, q.texte);
    const [a, b] = ["a", "b"].map(k => nombre(m[1 + [...enonce.matchAll(/\{([ab])\}/g)].findIndex(x => x[1] === k)]));
    const r = {"+": a + b, "−": a - b, "×": a * b, "÷": a / b}[op];
    assert.ok(Math.abs(r - lu.resultat) < 1e-9 && r > 0, `${q.texte} : ${r}`);
    if (cle !== "O2-3") assert.ok(Number.isInteger(r) && r <= 200, `${q.texte} : ${r}`);
    else assert.ok(Math.abs(r * 100 - Math.round(r * 100)) < 1e-6, `${q.texte} : ${r}`);
    assert.notEqual(a, b, q.texte);
    // Les quatre boutons.
    assert.deepEqual([1, 2, 3, 4].map(v => net(CORE.choixLu(q.texte, v)).replace(/[\d ,]+/g, "")), ["+", "−", "×", "÷"]);
    assert.ok(a >= b, `${q.texte} : le plus grand d'abord, jamais « 2 − 5 »`);
  }));
});

test("les mots : le résultat est celui de l'opération que le mot nomme", () => {
  const OPS = {somme: (a, b) => a + b, différence: (a, b) => a - b, produit: (a, b) => a * b, quotient: (a, b) => a / b};
  ["O1-1", "O1-2"].forEach(cle => TIRES[cle].forEach(q => {
    const m = /^L[ae] (somme|différence|produit|quotient) (?:de|entre) (\d+) (?:et de|et|par) (\d+) = □$/u.exec(net(q.texte));
    assert.ok(m, q.texte);
    assert.equal(q.reponse, OPS[m[1]](Number(m[2]), Number(m[3])), q.texte);
  }));
  // Une phrase de 4e : lue de droite à gauche, sans le moteur.
  TIRES["O1-4"].forEach(q => {
    const m = /^L[ae] (\S+) (?:de|entre) (\d+) (?:et|par) (?:le |la |du |de la )(\S+) (?:de|entre) (\d+) (?:et de|et|par) (\d+) = □$/u.exec(net(q.texte));
    assert.ok(m, q.texte);
    assert.equal(q.reponse, OPS[m[1]](Number(m[2]), OPS[m[3]](Number(m[4]), Number(m[5]))), q.texte);
  });
  // Le nom d'un calcul : la dernière opération, hors des parenthèses.
  TIRES["O1-3"].forEach(q => {
    const calcul = net(q.texte).replace(/ est □$/, "").replace(/\([^)]*\)/g, "p");
    const derniere = /[+−]/.exec(calcul) || /[×÷]/.exec(calcul);
    assert.equal(SIGNES[q.reponse], derniere[0], q.texte);
  });
});

test("« Je tente » : jamais deux fois la même situation, chaque opération deux fois", () => {
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 40; g += 1) {
      const serie = tentative(cle, g * 104729);
      assert.equal(serie.length, NOMS[cle][2], cle);
      assert.equal(new Set(serie.map(q => q.texte)).size, serie.length, cle);
      if (cle === "O1-3" || PROBLEMES.includes(cle)) assert.deepEqual([1, 2, 3, 4].map(v => serie.filter(q => q.reponse === v).length), [2, 2, 2, 2], `${cle}, graine ${g}`);
      if (PROBLEMES.includes(cle)) assert.equal(new Set(serie.map(q => CORE.moLire(q.texte).n)).size, serie.length, `${cle}, graine ${g} : une situation en double`);
    }
  });
});

test("le journal des calculs ratés : chaque calcul se relit, avec le choix de l'élève", () => {
  ETOILES.forEach(cle => TIRES[cle].forEach(q => {
    const [module, niveau] = cle.split("-");
    const p = P.noterRate(P.creerParcours(), {module, niveau: Number(niveau), texte: q.texte, ecrit: q.choix ? "3" : "12", attendue: CORE.reponseEcrite(q), activite: 1}, {aujourdhui: "2026-12-23", minute: 600});
    const [r] = P.ratesDe(p.rates);
    assert.equal(net(r.texte), net(q.texte));
    if (q.choix) assert.deepEqual([net(r.donnee), net(r.attendue)], [net(CORE.choixLu(q.texte, 3)), net(CORE.choixLu(q.texte, q.reponse))]);
  }));
});

test("chaque calcul est d'un seul type, chaque dessin se dessine avec et sans la réponse", () => {
  ETOILES.forEach(cle => {
    const types = TYPES.typesDe(cle);
    assert.ok(types.length >= 2 && types.length <= 3, cle);
    CORE.casDApprendre(cle, {graine: 3}).forEach(c => assert.equal(types.filter(t => TYPES.estDuType(t, c.axes)).length, 1, `${cle} : ${c.axes.join(", ")}`));
    // L'exemple écrit dans la liste se tire vraiment (sinon la page en montre un autre).
    types.filter(t => t.exemple).forEach(t => assert.ok(CORE.casDApprendre(cle, {graine: t.graine || 1})
      .some(c => TYPES.estDuType(t, c.axes) && c.calculs.some(x => net(x.texte) === net(t.exemple))), `${cle} : ${t.exemple}`));
    TIRES[cle].forEach(q => {
      const svg = AIDES.dessinerImage(q.px.image);
      assert.match(svg, /^<svg/);
      assert.doesNotMatch(svg, /NaN|undefined/);
    });
  });
});

test("la variété : aucune histoire dans plus de la moitié des « Je tente », aucun calcul dans plus d'un sur six", () => {
  // (Demande de Gwenaël, 23/12 : un élève ne doit pas réussir en retenant les problèmes.)
  ETOILES.forEach(cle => {
    const calculs = new Map(), histoires = new Map();
    for (let g = 1; g <= 200; g += 1) {
      tentative(cle, g).forEach(q => {
        calculs.set(q.texte, (calculs.get(q.texte) || 0) + 1);
        const lu = CORE.moLire(q.texte);
        if (lu) histoires.set(lu.n, (histoires.get(lu.n) || 0) + 1);
      });
    }
    const [texte, n] = [...calculs].sort((a, b) => b[1] - a[1])[0];
    assert.ok(n <= 33, `${cle} : « ${texte} » dans ${n} « Je tente » sur 200`);
    if (PROBLEMES.includes(cle)) {
      assert.ok(histoires.size >= 30, `${cle} : ${histoires.size} histoires`);
      histoires.forEach((k, s) => assert.ok(k <= 100, `${cle} : la situation ${s} dans ${k} « Je tente » sur 200`));
    }
  });
});
