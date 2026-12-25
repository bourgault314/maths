// Défi conversions — la 64e étoile, « Problèmes : prix et quantités »
// (24/12/2026, accord de Gwenaël). Un pur ajout : les 63 autres étoiles
// posent les mêmes questions qu'avant.
//   node --test tests/defi-conversions-prix-et-quantites.test.mjs
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const C = globalThis.MATHSGO_CONVERSIONS_CARTE = require("../outils/conversions/conversions_carte.js");
const G = globalThis.MATHSGO_CONVERSIONS = require("../outils/conversions/conversions_generateurs.js");
const P = require("../outils/conversions/defi_conversions_parcours.js");

const sp = t => String(t).replace(/\s/g, " ");
const tirages = (code, n) => Array.from({length: n}, (_, i) => G.tente(code, {graine: i * 104729 + 13}));
const nombre = t => Number(sp(t).replace(/ (?=\d{3})/g, "").replace(",", ".").match(/[\d.]+/)[0]);

test("ceinture bleue, trois sortes et un cas rare ; rien de la 4e", () => {
  const e = C.etoile("Q9f");
  assert.deepEqual([e.rang, e.palier, e.classe, e.etape, e.questions], [64, 4, "6e", "Q9", 8]);
  const gagnants = {premier: 0, second: 0, egal: 0};
  tirages("Q9f", 100).forEach((s, i) => {
    assert.equal(s.length, e.questions);
    const compte = {};
    s.forEach(q => { const id = G.sorte(q).id; compte[id] = (compte[id] || 0) + 1; assert.ok(!/m³|km\/h|pouce/.test(q.texte), q.texte); });
    assert.ok(compte["k-prix"] >= 2 && compte["k-recette"] >= 2 && compte["k-cher"] >= 3 && compte["k-budget"] === 1, `tirage ${i} : ${JSON.stringify(compte)}`);
    s.filter(q => G.sorte(q).id === "k-cher").forEach(q => {
      gagnants[q.reponse === "Même prix" ? "egal" : sp(q.texte).startsWith(sp(q.reponse)) ? "premier" : "second"] += 1;
    });
  });
  assert.ok(gagnants.premier > 60 && gagnants.second > 60 && gagnants.egal > 0, `le premier ${gagnants.premier}, le second ${gagnants.second}, égal ${gagnants.egal}`);
});

test("« Le moins cher » : recalculé à part, d'après les mots de l'énoncé", () => {
  const taille = {g: 1, kg: 1000, cL: 1, L: 100, cm: 1, m: 100};
  tirages("Q9f", 200).flat().filter(q => G.sorte(q).id === "k-cher").forEach(q => {
    const prix = ["a", "b"].map(k => { const [p, , v, u] = q.donnees[k]; return nombre(p) / (nombre(v) * taille[u]); });
    const [A, B] = sp(q.texte).split(/ : |\. /).filter((_, i) => i === 0 || i === 2);
    const attendu = Math.abs(prix[0] - prix[1]) < 1e-9 ? "Même prix" : prix[0] < prix[1] ? A : B;
    assert.equal(sp(q.reponse), attendu, q.texte);
  });
});

test("l'aide n'écrit jamais la réponse", () => {
  let muettes = 0;
  // Ni la mesure cherchée écrite telle quelle (« 100 cm » dans « 1 m =
  // 100 cm »), ni la flèche ou la case qui la donne.
  const contient = (morceau, r) => (` ${sp(morceau).replace(/(\d) (?=\d{3}(?!\d))/g, "$1")} `).includes(` ${r} `);
  tirages("Q9f", 600).flat().filter(q => q.forme === "nombre").forEach(q => {
    const t = q.tableauP;
    assert.equal(t.lignes[1][t.lignes[1].length - 1], null, `${q.texte} : la case cherchée reste vide`);
    const r0 = sp(q.reponseTexte).replace(/(\d) (?=\d{3}(?!\d))/g, "$1");
    [q.relation, q.relationOutil, q.noteOutil, ...t.lignes.flat()].filter(Boolean)
      .forEach(m => assert.ok(!contient(m, r0), `${q.texte} : l'aide écrit « ${m} »`));
    if (t.flecheMuette) { muettes += 1; return; }
    const r = nombre(q.reponse);
    t.fleches.forEach(f => assert.ok(nombre(f) !== r || !/^1 /.test(sp(t.lignes[1][0])), `${q.texte} : ${f}`));
  });
  assert.ok(muettes > 10, `${muettes} flèches « × … »`);
});

test("« Le moins cher » raté : le professeur lit la question, le choix et la bonne réponse", () => {
  const html = readFileSync(new URL("../outils/conversions/defi_conversions.html", import.meta.url), "utf8");
  const debut = html.indexOf("    function moinsCherCourt(qn, v) {");
  const court = new Function(`${html.slice(debut, html.indexOf("\n    }\n", debut) + 7)} return moinsCherCourt;`)();
  const vues = new Set();
  tirages("Q9f", 400).flat().filter(q => G.sorte(q).id === "k-cher").forEach(q => {
    vues.add(q.cle);
    q.choix.forEach((tape, k) => {
      if (k === q.bon) return;
      const c = court(q, {tape});
      const [r] = P.rates(P.noterRate(P.creer(), {code: "Q9f", activite: "tente", ...c}, "2026-12-24"));
      assert.match(r.texte, /^A: .+€.+; B: .+€.+$/, q.texte);
      assert.ok(["A", "B", "A = B"].includes(r.donnee) && ["A", "B", "A = B"].includes(r.attendue) && r.donnee !== r.attendue, `${q.texte} : ${r.donnee}, ${r.attendue}`);
    });
  });
  assert.equal(vues.size, 22);
});

test("ces questions ne tombent que dans cette étoile", () => {
  C.ETOILES.filter(e => e.etape === "Q9" && e.code !== "Q9f").forEach(e => tirages(e.code, 40).flat()
    .forEach(q => assert.ok(!G.sorte(q).id.startsWith("k-"), `${e.code} : ${q.texte}`)));
  assert.ok(G.sortes("Q9").every(s => !s.id.startsWith("k-")));
  // « Le moins cher » reste aussi dans l'étoile de 4e, comme avant.
  assert.ok(C.etoile("Q9b").sortes.flat().includes("prix"));
});
