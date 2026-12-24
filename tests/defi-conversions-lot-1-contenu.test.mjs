// Défi conversions — le lot « contenu et prix » (24/12/2026, audit du
// contenu des étoiles).
//   node --test tests/defi-conversions-lot-1-contenu.test.mjs
// 1. « C'est vrai, mais… » : une durée juste mal écrite (« 1 h 77 min »)
//    n'est pas comptée fausse ;
// 2. les aides : le repère d'à côté ne donne jamais la réponse ; une
//    conversion à faire n'est jamais déjà faite dans l'outil ;
// 3. les tirages : une question lourde au plus, une réponse recopiée au plus,
//    la bonne estimation à toutes les places ;
// 4. l'étoile « Problèmes : prix et quantités ».
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const C = globalThis.MATHSGO_CONVERSIONS_CARTE = require("../outils/conversions/conversions_carte.js");
const G = globalThis.MATHSGO_CONVERSIONS = require("../outils/conversions/conversions_generateurs.js");
const A = require("../outils/conversions/defi_conversions_aides.js");

const sp = t => String(t).replace(/\s/g, " ");
const tirages = (code, n) => Array.from({length: n}, (_, i) => G.tente(code, {graine: i * 104729 + 13}));

test("« C'est vrai, mais… » : la bonne durée mal écrite, et elle seule", () => {
  let vues = 0;
  ["D1", "D3", "D4", "D5", "D6"].forEach(code => tirages(code, 30).flat().filter(q => q.forme === "deux-cases").forEach(q => {
    assert.equal(G.vraiMais(q, q.reponse), null, `${q.texte} : la bonne réponse n'a rien à corriger`);
    // Une unité de la première case passe dans la suivante : 2 h 17 min → 1 h 77 min.
    const r = q.reponse.map(Number);
    if (r.length !== 2 || r[0] < 1 || !/ h … min/.test(sp(q.texte))) return;
    const saisie = [String(r[0] - 1), String(r[1] + 60)];
    const v = G.vraiMais(q, saisie);
    assert.ok(v, `${q.texte} : ${saisie.join(" h ")} min est la même durée`);
    assert.match(sp(v.phrase), /^C'est vrai, mais il faut moins de 60 min\.$/, q.texte);
    assert.equal(G.vraiMais(q, [String(r[0]), String(r[1] + 1)]), null, `${q.texte} : une autre durée reste fausse`);
    vues += 1;
  }));
  assert.ok(vues > 20, `${vues} durées essayées`);
});

test("les repères d'à côté ne donnent jamais la réponse, et il y en a toujours un", () => {
  ["R3", "R4", "R5", "R8", "R10"].forEach(code => tirages(code, 60).flat().filter(q => q.forme !== "associer" && q.forme !== "ranger").forEach(q => {
    const v = A.voisinsDe(q);
    assert.ok(v.length, `${code} « ${q.texte} » : aucune aide`);
    if (!q.repere || q.morceaux.sorte === "objets") return;
    const r = C.repere(q.repere);
    v.forEach(x => assert.ok(!` ${sp(x.texte)}`.includes(` ${r.nombre} ${r.unite}`), `${code} « ${q.texte} » : l'aide « ${x.texte} »`));
  }));
});

test("Q1, Q2, Q2b : l'outil garde les mesures de l'énoncé, la conversion reste à faire", () => {
  let vues = 0;
  ["Q1", "Q2", "Q2b"].forEach(code => tirages(code, 40).flat().forEach(q => {
    if (!q.schema || !q.schema.parts) return;
    vues += 1;
    [q.schema.tout, ...q.schema.parts].forEach(t => assert.ok(!String(t).includes("="), `${code} « ${q.texte} » : ${t}`));
  }));
  assert.ok(vues > 100, `${vues} schémas`);
});

test("les aides n'écrivent pas la réponse : durées en mots (D2), sens des préfixes (P5)", () => {
  let vues = 0;
  tirages("D2", 150).flat().forEach(q => {
    const image = sp(q.image.join(" "));
    if (q.donnees.type === "heure-lue") assert.ok(!/et quart|et demie|moins le quart/.test(image), image);
    else assert.ok(!image.includes(`${sp(q.resume)}`), `${q.texte} : ${image}`);
    vues += 1;
  });
  tirages("P5", 150).flat().filter(q => q.sorteP5 === "sens" || q.sorteP5 === "associer").forEach(q => {
    const mots = q.outilLignes.join(" · ").split(" · ");
    if (q.sorteP5 === "sens") assert.ok(!mots.includes(q.reponse.replace(/^un /, "")), `${q.texte} : ${mots}`);
    else assert.equal(q.mesures.filter(m => mots.includes(m)).length, 1, `${q.texte} : ${mots}`);
    vues += 1;
  });
  assert.ok(vues > 500, `${vues} questions`);
});

test("une réponse déjà écrite dans l'énoncé : une au plus par « Je tente » (V3, Q8, Q11)", () => {
  const nombres = t => sp(t).replace(/(\d) (?=\d{3})/g, "$1").match(/\d+(?:,\d+)?/g) || [];
  ["V3", "Q8", "Q11"].forEach(code => tirages(code, 60).forEach((s, i) => {
    const n = s.filter(q => q.forme !== "qcm" && [].concat(q.reponse).some(r => nombres(q.texte).includes(sp(r).replace(/ /g, "").replace(".", ",")))).length;
    assert.ok(n <= 1, `${code}, tirage ${i} : ${n} réponses recopiées`);
  }));
});

test("R7 : la bonne estimation est la plus petite, celle du milieu ou la plus grande ; jamais deux choix pareils", () => {
  const places = {0: 0, 1: 0, 2: 0};
  const v = t => { const [, n, u] = sp(t).match(/^([\d ]+(?:,\d+)?) (\S+)$/); return Number(n.replace(/ /g, "").replace(",", ".")) * {mm: 1, cm: 10, dm: 100, m: 1e3, km: 1e6, mg: 1e-3, g: 1, kg: 1e3, t: 1e6, mL: 1, cL: 10, dL: 100, L: 1e3, hL: 1e5}[u]; };
  tirages("R7", 80).flat().forEach(q => {
    assert.equal(new Set(q.choix).size, 3, `${q.texte} : ${q.choix}`);
    const t = q.choix.map(v);
    places[t.slice().sort((a, b) => a - b).indexOf(t[q.bon])] += 1;
  });
  const total = places[0] + places[1] + places[2];
  Object.entries(places).forEach(([k, n]) => assert.ok(n / total > 0.15 && n / total < 0.6, `place ${k} : ${n} sur ${total}`));
});

test("« Problèmes : prix et quantités » : ceinture bleue, trois sortes, rien de la 4e", () => {
  const e = C.etoile("Q9f");
  assert.deepEqual([e.rang, e.palier, e.classe, e.etape], [64, 4, "6e", "Q9"]);
  const gagnants = {cherA: 0, cherB: 0, egal: 0};
  tirages("Q9f", 100).forEach((s, i) => {
    assert.equal(s.length, e.questions);
    const compte = {};
    s.forEach(q => { const id = G.sorte(q).id; compte[id] = (compte[id] || 0) + 1; assert.ok(!/m³|km\/h|pouce/.test(q.texte), q.texte); });
    assert.ok(compte.prix >= 2 && compte["k-recette"] >= 2 && compte.cher === 3 && compte["k-budget"] === 1, `tirage ${i} : ${JSON.stringify(compte)}`);
    s.filter(q => G.sorte(q).id === "cher").forEach(q => {
      gagnants[q.reponse === "Même prix" ? "egal" : sp(q.texte).startsWith(sp(q.reponse)) ? "cherA" : "cherB"] += 1;
    });
  });
  assert.ok(gagnants.cherA > 60 && gagnants.cherB > 60, `le premier ${gagnants.cherA}, le second ${gagnants.cherB}, égal ${gagnants.egal}`);
});
