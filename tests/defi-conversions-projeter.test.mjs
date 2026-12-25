// Défi conversions, « Projeter une série » (24/12/2026) : ce qui se vérifie
// sans navigateur. Les écrans : tests/defi-conversions-projeter-ecrans.cjs.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CARTE = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");
const J = require("../outils/conversions/defi_conversions_projeter.js");
const CODES = CARTE.ETOILES.map(e => e.code);
const cle = q => q.cle || q.texte;
const lire = f => fs.readFileSync(new URL(`../outils/conversions/${f}`, import.meta.url), "utf8");

test("la série : le bon nombre de questions, une étoile après l'autre, jamais « Relier »", () => {
  for (const combien of J.COMBIEN) for (let graine = 1; graine <= 15; graine += 1) {
    const codes = ["C1", "C3", "C7", "D2", "R1"];
    const serie = J.tirer(G, codes, combien, graine);
    assert.equal(serie.length, combien);
    serie.forEach((q, i) => assert.equal(q.etoile, codes[i % codes.length], `graine ${graine}, question ${i + 1}`));
    assert.ok(serie.every(q => q.forme !== "associer"));
  }
});

test("chaque étoile seule donne ses 20 questions, sans doublon tant qu'elle en a d'autres", () => {
  for (const code of CODES) {
    const connues = new Set();
    for (let g = 1; g <= 60; g += 1) G.tente(code, {graine: g}).filter(q => q.forme !== "associer").forEach(q => connues.add(cle(q)));
    for (const graine of [3, 4012]) {
      const serie = J.tirer(G, [code], 20, graine);
      assert.equal(serie.length, 20, code);
      const cles = serie.map(cle);
      if (connues.size >= 25) assert.equal(new Set(cles).size, 20, `${code} : une question posée deux fois`);
      else assert.ok(new Set(cles).size >= Math.min(20, connues.size) * 0.7, `${code} : ${new Set(cles).size} questions différentes sur ${connues.size}`);
      cles.forEach((c, i) => assert.ok(!i || c !== cles[i - 1], `${code} : deux fois de suite la même question`));
    }
  }
});

test("la même graine redonne la même série ; aucune étoile, aucune question", () => {
  const cles = g => J.tirer(G, ["C3", "Q2"], 10, g).map(cle).join("|");
  assert.equal(cles(41), cles(41));
  assert.notEqual(cles(41), cles(42));
  assert.deepEqual(J.tirer(G, [], 10, 1), []);
});

test("pour l'ardoise : aucun geste d'écran dans toutes les étoiles, et la question du moteur ne change pas", () => {
  for (const code of CODES) for (let g = 1; g <= 20; g += 1) for (const q of G.tente(code, {graine: g})) {
    if (J.ECARTEES.includes(q.forme)) continue;
    const avant = JSON.stringify(q);
    for (const montree of [false, true]) {
      const m = J.pourArdoise(q, montree).morceaux;
      const dit = [m.phrase, m.enonce, m.avant, m.consigne, m.proposition].filter(Boolean).join(" ");
      assert.doesNotMatch(dit, /(?<!\p{L})(touche|coche|valider|tape|relie)(?!\p{L})/iu, `${code} : ${dit}`);
    }
    assert.equal(JSON.stringify(q), avant);
  }
});

test("ranger : les lettres du corrigé suivent l'ordre croissant, la réponse prend la place de la consigne", () => {
  let vus = 0;
  for (const code of ["C2", "C7", "R8", "A4", "V4"]) for (let g = 1; g <= 30; g += 1) for (const q of G.tente(code, {graine: g}).filter(x => x.forme === "ranger")) {
    vus += 1;
    const lettres = J.pourArdoise(q, true).morceaux.consigne.split(/\s+<\s+/);
    assert.equal(lettres.map(l => q.mesures[J.LETTRES.indexOf(l)]).join(" < ").replace(/\s/g, " "), q.reponseTexte.replace(/\s/g, " "));
    assert.equal(J.ligneCorrige(q).lettres, lettres.join(" "));
  }
  assert.ok(vus > 50);
});

test("le corrigé : tout le résumé, la réponse en vert, la lettre quand on a écrit une lettre", () => {
  const sansVert = new Set();
  for (const code of CODES) for (let g = 1; g <= 20; g += 1) for (const q of G.tente(code, {graine: g})) {
    if (J.ECARTEES.includes(q.forme)) continue;
    const l = J.ligneCorrige(q);
    assert.equal(l.morceaux.join("").replace(/\s/g, " "), String(q.resume).replace(/\s/g, " "));
    if (l.morceaux[1]) assert.equal(l.morceaux[1].replace(/\s/g, " "), String(q.reponseTexte).replace(/\s/g, " "));
    if (q.choix) assert.equal(q.choix[J.LETTRES.indexOf(l.lettres)], q.choix[q.bon]);
    else if (q.forme === "plusieurs") assert.equal(l.lettres.split(" ").length, q.bons.length);
    else if (q.forme !== "ranger") {
      assert.equal(l.lettres, "");
      if (!l.morceaux[1]) sansVert.add(`${code} : ${q.resume} / ${q.reponseTexte}`);
    }
  }
  assert.deepEqual([...sansVert].slice(0, 8), [], "une réponse écrite se voit en vert dans le corrigé");
});

test("les nombres : les tranches de trois, avant la virgule seulement", () => {
  assert.equal(J.nombre("12500"), "12\u202f500");
  assert.equal(J.nombre("0,0045"), "0,0045");
  assert.equal(J.nombre("1234567,1234"), "1\u202f234\u202f567,1234");
  assert.equal(J.nombre("-3"), "−3");
});

test("les réglages lus : ce qui ne va pas est jeté", () => {
  const defaut = {codes: [], combien: 10, secondes: 0, quand: "chaque"};
  for (const brut of [null, "", "{", "[]", "3", "null", '{"codes":"C1","combien":7,"secondes":"30","quand":"x"}']) assert.deepEqual(J.lireReglages(brut, CODES), defaut, String(brut));
  assert.deepEqual(J.lireReglages('{"codes":["ZZ","C3","C1","C3"],"combien":20,"secondes":45,"quand":"fin"}', ["C1", "C3"]), {codes: ["C1", "C3"], combien: 20, secondes: 45, quand: "fin"});
});

test("?serie= : les codes connus, dans l'ordre de la carte ; sinon rien", () => {
  assert.deepEqual(J.codesDemandes("D2,C3,zzz,<b>", ["C3", "D2", "R1"]), ["C3", "D2"]);
  for (const t of [null, "", "zzz", ",,,"]) assert.equal(J.codesDemandes(t, CODES), null);
});

test("la page : mode professeur seulement, fichiers à part, rien d'écrit chez l'élève", () => {
  const html = lire("defi_conversions.html");
  const js = lire("defi_conversions_projeter.js");
  assert.match(html, /const PROJETER = PROF && /);
  assert.match(html, /defi_conversions_projeter\.js\?v=/);
  assert.match(html, /defi_conversions_projeter\.css\?v=/);
  assert.doesNotMatch(js, /innerHTML|fetch\(|sendBeacon|XMLHttpRequest|sessionStorage/);
  assert.equal((js.match(/localStorage/g) || []).length, 2, "les derniers réglages : une lecture, une écriture");
  // Safari d'avant 16.4 refuse tout le fichier pour un « (?<! » ou « (?<= ».
  assert.doesNotMatch(js, /\(\?<[!=]/);
  // Chaque classe de la feuille est à nous : « pj- » dans chaque règle.
  const regles = lire("defi_conversions_projeter.css").replace(/\/\*[\s\S]*?\*\//g, "").match(/[^{}]+(?=\{)/g).map(x => x.trim()).filter(x => x && !x.startsWith("@"));
  regles.forEach(x => x.split(",").forEach(y => assert.match(y, /pj-/, y)));
});
