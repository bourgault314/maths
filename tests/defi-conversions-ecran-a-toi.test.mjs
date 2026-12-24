// Défi conversions — l'écran d'« À toi » (24/12/2026) : la relation d'abord,
// l'étape qui aide, un rond par sorte.
//   node --test tests/defi-conversions-ecran-a-toi.test.mjs
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const C = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");
const P = require("../outils/conversions/defi_conversions_parcours.js");
const net = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const lecons = C.ETOILES.flatMap(e => [3, 77].map(g => [e.code, G.lecon(e.code, {graine: g})]));

test("la relation d'abord : jamais la réponse écrite, et la case attend bien la réponse", () => {
  let vues = 0;
  lecons.forEach(([code, l]) => l.questions.forEach(q => {
    const a = G.relationAide(q);
    if (!a) return;
    vues += 1;
    const ou = `${code} « ${q.texte} »`;
    assert.equal(net(a.lignes[0]), net(q.relation), `${ou} : la relation en premier`);
    a.lignes.forEach(t => assert.ok(!net(t).endsWith(`= ${net(q.reponseTexte)}`) || net(t) === net(q.relation), `${ou} : l'aide donne la réponse, « ${t} »`));
    if (a.trou) assert.ok(net(q.reponseTexte).endsWith(` ${net(a.trou.apres)}`), `${ou} : la case dans l'unité de la réponse`);
    if (a.calcul) {
      const [, x, op, n] = /^([\d ,]+) ([×÷]) ([\d ]+)$/.exec(net(a.calcul));
      const nb = t => Number(t.replace(/ /g, "").replace(",", "."));
      const r = op === "×" ? nb(x) * nb(n) : nb(x) / nb(n);
      if (a.trou && !q.choix) assert.ok(Math.abs(r - nb(String(q.reponse))) <= 1e-9 * Math.max(1, r), `${ou} : ${a.calcul} ne donne pas ${q.reponse}`);
    }
  }));
  assert.ok(vues > 300, `${vues} conversions vues`);
});

test("l'étape qui aide : la relation à compléter, jamais la question elle-même", () => {
  const etoiles = new Set();
  lecons.forEach(([code, l]) => l.questions.forEach(q => {
    const e = G.etapeQuiAide(q);
    if (!e) return;
    etoiles.add(code);
    const ou = `${code} « ${q.texte} »`;
    assert.ok(!q.choix, `${ou} : au pavé seulement`);
    assert.match(e.reponse, /^\d{1,6}$/, ou);
    assert.equal(net(e.relation).replace(/ /g, ""), net(`${e.avant}${e.reponse}${e.apres}`).replace(/ /g, ""), `${ou} : la relation et l'étape`);
    assert.ok(!net(q.texte).includes(net(e.avant).trim()) || !net(q.texte).includes(`… ${net(e.apres)}`) || net(q.reponseTexte).replace(/ /g, "") !== `${e.reponse}${net(e.apres)}`, `${ou} : l'étape est la question`);
  }));
  ["C1", "C3", "C4", "C9", "D1", "Q1", "A2", "V4", "P5"].forEach(c => assert.ok(etoiles.has(c), `${c} a son étape`));
});

test("un rond par sorte : réussie sans aide, perdue après une erreur", () => {
  const tours = {image: ["b", "a"], seul: ["a", "b", "a"]};
  const r = (sorte, outil, juste, jnsp = false) => ({sorte, outil, juste, jnsp});
  assert.deepEqual(P.sortesReussies([], ["a", "b", "c"], tours), []);
  assert.deepEqual(P.sortesReussies([r("a", "outil", true), r("b", "aucun", true)], ["a", "b"], tours), ["b"], "l'outil ne suffit pas");
  assert.deepEqual(P.sortesReussies([r("a", "aucun", true), r("a", "aucun", true), r("b", "aucun", true)], ["a", "b"], tours), ["a", "b"]);
  assert.deepEqual(P.sortesReussies([r("a", "aucun", true), r("a", "aucun", true), r("a", "aucun", false)], ["a", "b"], tours), []);
  assert.deepEqual(P.sortesReussies([r("c", "outil", true)], ["a", "b", "c"], tours), ["c"], "une sorte qui ne vient qu'avec l'outil");
});

test("un élève qui réussit tout : tous les ronds sont verts à la fin de la leçon", () => {
  C.ETOILES.forEach(e => {
    const l = G.lecon(e.code, {graine: 11});
    const reponses = [];
    let s = P.suivreLecon(reponses, l.sortes, {tours: l.tours});
    while (!s.fini) { reponses.push({juste: true, outil: s.outil, sorte: s.sorte}); s = P.suivreLecon(reponses, l.sortes, {tours: l.tours}); }
    assert.deepEqual(P.sortesReussies(reponses, l.sortes, l.tours), l.sortes, `${e.code}`);
  });
});

test("la leçon gardée dans l'onglet : une série relue est la même, jamais de regard en arrière (vieux Safari)", () => {
  lecons.forEach(([code, l]) => assert.equal(JSON.stringify(JSON.parse(JSON.stringify(l))), JSON.stringify(l), code));
  const page = readFileSync(new URL("../outils/conversions/defi_conversions.html", import.meta.url), "utf8");
  assert.doesNotMatch(page, /\(\?<[!=]/, "un regard en arrière bloque la page sur un vieil iPhone");
});

test("le nom d'une sorte tient sur une ligne au petit téléphone, à côté de ses ronds", () => {
  C.ETOILES.forEach(e => {
    const ids = G.lecon(e.code, {graine: 3}).sortes;
    ids.forEach(id => {
      const [etape, s] = id.includes(".") ? id.split(".") : [e.etape, id];
      const x = G.sortes(etape, {toutes: true}).find(y => y.id === s);
      assert.ok(x && x.court && x.court.length * 7.1 <= 314 - 24 * ids.length, `${e.code}, ${id} : « ${x && x.court} » avec ${ids.length} ronds`);
    });
  });
});
