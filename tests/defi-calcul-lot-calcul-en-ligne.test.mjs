// Lot « calcul en ligne » (18/12/2026), planche N10 validée par Gwenaël :
// pile sur la dizaine (71 + 9, 38 + 2, 92 + 8, 383 + 7), le tableau des rangs
// écrivait « 7 | 10 » dans le résultat — un élève lit 710. À la place, le
// calcul en ligne d'Éduscol (fiche CE2 2026, p. 7 : « 31 + 9 = 30 + 1 + 9 =
// 30 + 10 = 40 ») : 71 + 9 = 70 + 1 + 9 = 70 + □ = □, tapé dans la ligne.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const espaces = t => String(t || "").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim();
const textes = svg => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => espaces(m[1])).filter(Boolean);
const R = {"d. de mille": 10000, milliers: 1000, centaines: 100, dizaines: 10, "unités": 1, "dixièmes": .1, "centièmes": .01, "millièmes": .001};
const CLES = ["A5-1", "A5-5", "A10-1", "A10-3", "A10-4"];

const tirages = cle => {
  const vus = new Map();
  for (let graine = 1; graine <= 12; graine += 1) CORE.genererSerie(cle, {graine, genre: "entraine", total: 30}).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
};
const pile = c => c.donnees && c.donnees.d === undefined
  ? c.donnees.a === 9 && c.donnees.n % 10 === 1 && Math.floor(c.donnees.n / 10) % 10 !== 9
  : c.donnees.d > 0 && c.donnees.n % 10 > 0 && c.donnees.n % 10 + c.donnees.d === 10 && c.donnees.n >= 10;

test("pile sur la dizaine : la ligne 70 + 1 + 9, deux étapes (10, puis le calcul), jamais la réponse avant", () => {
  for (const cle of CLES) {
    const liste = tirages(cle).filter(c => pile(c) && CORE.aideDe(c).ligneDizaine);
    assert.ok(liste.length > 0, `${cle} : un calcul pile sur la dizaine est tiré`);
    for (const c of liste) {
      const {n} = c.donnees;
      const d = c.donnees.d === undefined ? c.donnees.a : c.donnees.d;
      const u = n % 10;
      const f = x => espaces(CORE.formaterNombre(x));
      const aide = CORE.aideDe(c);
      assert.equal(aide.outil, "decimaux-en-ligne", c.texte);
      assert.ok(aide.masque, c.texte);
      const vu = textes(AIDES.dessinerImage(aide));
      assert.ok(vu.includes(`${f(n)}, c’est ${f(n - u)} + ${u}.`), `${c.texte} : la consigne — ${vu.join(" | ")}`);
      assert.ok((n - u === 10 || !vu.includes("10")) && !vu.includes(f(c.reponse)), `${c.texte} : ni 10 ni la réponse — ${vu.join(" | ")}`);
      const r = CORE.dessinAEtapesDe(c);
      assert.ok(r.tape, `${c.texte} : tapé dans la ligne`);
      assert.deepEqual(r.etapes.map(e => espaces(e.texte)), [`${u} + ${d} = □`, espaces(c.texte)], c.texte);
      assert.deepEqual(r.etapes.map(e => e.reponse), [10, c.reponse], c.texte);
      // Après l'étape : « = 70 + 10 », la case du résultat ; la fin : la réponse.
      const milieu = textes(AIDES.dessinerImage(r.dessins[1]));
      assert.ok(milieu.includes("10") && !milieu.includes(f(c.reponse)), `${c.texte} : ${milieu.join(" | ")}`);
      assert.ok(textes(AIDES.dessinerImage(r.revele)).includes(f(c.reponse)), `${c.texte} : la correction écrit la réponse`);
      const correction = CORE.imageDe(c);
      assert.equal(correction.outil, "decimaux-en-ligne", c.texte);
      assert.ok(textes(AIDES.dessinerImage(correction)).includes(f(c.reponse)), `${c.texte} : la correction`);
    }
  }
});

test("aucune ligne d'un tableau des rangs ne se lit faux dans le RÉSULTAT (plus de « 7 | 10 »)", () => {
  const cles = [...new Set(CORE.carte().lignes.flatMap(l => l.cles))];
  const marche = o => {
    if (!o || typeof o !== "object") return [];
    if (o.outil === "tableau-rang" && o.cols && o.res) return [o];
    return Object.values(o).flatMap(marche);
  };
  let vus = 0;
  for (const cle of cles) {
    let serie;
    try { serie = CORE.genererSerie(cle, {graine: 3, genre: "entraine", total: 30}); } catch (e) { continue; }
    for (const c of serie) {
      for (const t of marche(CORE.aideDe(c))) {
        const rk = t.cols.map(x => R[x.nom]);
        if (rk.some(x => x === undefined)) continue;
        const ce = t.res.cells.map(x => (x ? (x.e === "cherche" || x.cible ? String(t.valeur) : x.t) : null)).map(x => (x == null ? null : x.replace(/[\s\u202f\u00a0]/g, "").replace(",", ".")));
        const idx = ce.map((x, j) => (x != null && /^\d+(\.\d+)?$/.test(x) ? j : -1)).filter(j => j >= 0);
        if (idx.length < 2) continue;
        vus += 1;
        const vrai = idx.reduce((s, j) => s + parseFloat(ce[j]) * rk[j], 0);
        const lu = parseFloat(ce.slice(idx[0], idx[idx.length - 1] + 1).map(x => x ?? "0").join("")) * rk[idx[idx.length - 1]];
        assert.ok(Math.abs(vrai - lu) < 1e-9, `${cle} ${c.texte} : [${ce.join(" | ")}] vaut ${vrai}, se lit ${lu}`);
      }
    }
  }
  assert.ok(vus > 50, `des tableaux regardés (${vus})`);
});

test("les autres calculs ne changent pas : 74 + 3 garde le tableau, 47 + 9 la droite, 60 − 3 en ligne aussi (N12)", () => {
  const a10 = tirages("A10-1").find(c => c.donnees.n % 10 + c.donnees.d < 10 && c.donnees.d > 0);
  assert.ok(a10);
  assert.equal(CORE.aideDe(a10).outil, "tableau-rang", a10.texte);
  const a5 = tirages("A5-1").find(c => c.donnees.n % 10 >= 2);
  assert.equal(CORE.aideDe(a5).outil, "droite-sauts", a5.texte);
  const a11 = tirages("A11-2").find(c => c.donnees.n % 10 === 0 && c.donnees.d < 0);
  assert.ok(a11);
  // (Planche N12, 19/12/2026 : la soustraction depuis une dizaine entière passe en ligne aussi.)
  assert.equal(CORE.aideDe(a11).outil, "decimaux-en-ligne", a11.texte);
});

// Planche N13 (19/12/2026, choix de Gwenaël « Oui, comme B ») : une accolade
// orange sous « 1 + 9 » (« 10 − 3 ») ; la case de la ligne du dessous, sous
// sa pointe.
test("l'accolade sous « 1 + 9 » et « 10 − 3 », la case sous sa pointe", () => {
  const cas = [tirages("A5-1").find(c => pile(c) && CORE.aideDe(c).ligneDizaine), tirages("A11-2").find(c => c.donnees.n % 10 === 0 && c.donnees.d < 0)];
  for (const c of cas) {
    assert.ok(c);
    const aide = CORE.aideDe(c);
    for (const o of [aide, Object.assign({}, aide, {tape: true})]) {
      const svg = AIDES.dessinerImage(o);
      const m = /<path class="dc-accolade" d="M[\d.]+,[\d.]+ q0,5 5,5 L([\d.]+),/.exec(svg);
      assert.ok(m, `${c.texte} : une accolade`);
      assert.equal((svg.match(/dc-accolade/g) || []).length, 1, c.texte);
      assert.equal([...svg.matchAll(/fill="#c86a12"[^>]*>[^<]+</g)].length, 2, `${c.texte} : deux nombres orange`);
      const pointe = +m[1] + 5;
      const q = o.tape ? /class="dc-case-curseur" x1="([\d.]+)"/.exec(svg) : /<text x="([\d.]+)"[^>]*>\?<\/text>/.exec(svg);
      assert.ok(q, `${c.texte} : la case`);
      assert.ok(Math.abs(+q[1] - pointe) < 6, `${c.texte} : la case sous la pointe (${q[1]} / ${pointe})`);
    }
  }
  // Les autres calculs en ligne (les décimaux) n'ont pas d'accolade.
  const autre = CORE.aideDe(tirages("A10-1").find(c => c.donnees.n % 10 + c.donnees.d < 10 && c.donnees.d > 0));
  assert.ok(!/dc-accolade/.test(AIDES.dessinerImage(autre)));
});

test("la copie de la page prof est identique", () => {
  const fs = require("node:fs");
  const a = fs.readFileSync(new URL("../outils/calcul_mental/defi_calcul_core.js", import.meta.url));
  const b = fs.readFileSync(new URL("../_serveur/public/prof/defi_calcul_core.js", import.meta.url));
  assert.ok(a.equals(b));
});

test("téléphone : la bulle de la correction passe sur le pavé, les doigts traversent", () => {
  const css = readFileSync(new URL("../outils/calcul_mental/defi_calcul.css", import.meta.url), "utf8");
  assert.match(css, /\.challenge-playing \.question > \.answer-feedback \{ position: relative; z-index: 3; pointer-events: none; \}/);
});
