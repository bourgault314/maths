// Exerciseur « fractions et multiples d'une quantité » (outils/fractions_multiples_exerciseur.html),
// lot 4 « la progression » (04/12/2026) : une marche nette entre les niveaux, le départ de chaque série tiré par la seed,
// toutes les cases cochées tirées, les noms des niveaux, la 7e phrase de « Trouver un multiple ».
// Le script de la page est joué dans node:vm, sans navigateur.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const html = readFileSync(new URL("../outils/fractions_multiples_exerciseur.html", import.meta.url), "utf8");
const script = html.match(/<script>\n([\s\S]*?)<\/script>/)[1];
const ctx = vm.createContext({
  document: { addEventListener() {}, getElementById(id) { return { value: id === "selFormat" ? "lettres" : "" }; } },
  console, URLSearchParams,
});
vm.runInContext(`${script}\n;globalThis.__x = { setSeed, buildQuestionLogic, tirerSerie };`, ctx);
const P = ctx.__x;
const TYPES = ["unit_2", "unit_3", "unit_4", "unit_5", "unit_10", "mult_2", "mult_3", "mult_4", "mult_5", "mult_10", "comp_less_1", "comp_greater_1",
  "find_frac_unit", "find_frac_comp", "find_mult", "var_reste", "var_dim", "var_aug", "find_tot_unit", "find_tot_comp", "find_tot_great"];
const REFLEXES = { 2: [50, 30, 10, 20], 3: [20], 4: [25, 15], 5: [20, 12], 10: [10, 6] };

function tirages(f, graines = 400) {
  for (const niveau of [0, 1, 2, 3]) for (const t of TYPES) for (let s = 1; s <= graines; s++) {
    P.setSeed(s * 11 + niveau);
    f(P.buildQuestionLogic(t, niveau, s % 60), t, niveau);
  }
}

test("la marche : N1 tables et réflexes (tout ≤ 100), N2 que des nombres ronds, N3 que des nombres moins ronds (tout ≤ 1 000)", () => {
  tirages((q, t, n) => {
    const part = q.totalVal / q.den, d = q.den === 1 ? q.num : q.den;
    const msg = `${t} N${n} : ${q.num}/${q.den} de ${q.totalVal}`;
    assert.ok(Number.isInteger(part), msg);
    if (n === 0) assert.ok(q.totalVal <= 20, msg);
    if (n === 1) { assert.ok(q.totalVal <= 100, msg); assert.ok((part >= 2 && part <= 10) || REFLEXES[d].includes(part), msg); }
    if (n === 2) { assert.ok(part % 10 === 0 && part >= 20 && q.totalVal <= 1000 && part * Math.max(q.den, q.num) <= 1000, msg); assert.ok(!REFLEXES[d].includes(part), msg); }
    if (n === 3) { assert.ok(part % 10 !== 0 && part >= 11 && part * Math.max(q.den, q.num) <= 1000, msg); assert.ok(!REFLEXES[d].includes(part), msg); }
  });
});

test("plus aucun calcul ne sort à deux niveaux parmi 1, 2 et 3 (la moitié de 60, de 62…)", () => {
  const vus = new Map();
  tirages((q, t, n) => {
    if (n === 0) return;
    const c = `${q.mode}|${q.num}/${q.den}|${q.totalVal}`;
    if (!vus.has(c)) vus.set(c, new Set());
    vus.get(c).add(n);
  });
  const doubles = [...vus].filter(([, s]) => s.size > 1).map(([c, s]) => `${c} : ${[...s]}`);
  assert.deepEqual(doubles, []);
  assert.ok(vus.size > 5000, vus.size);
});

test("les séries courtes ne commencent plus toujours par 1/2, 1/3, 1/4 ; une même seed donne toujours la même série", () => {
  const debuts = new Set(), toutes = new Set();
  for (let s = 1; s <= 300; s++) {
    const serie = P.tirerSerie(["find_frac_unit"], 2, 3, s).map((q) => q.den);
    debuts.add(serie[0]); toutes.add(serie.join(","));
    // la suite garde l'ordre de la liste : 2, 3, 4, 5, 10, 2…
    const L = [2, 3, 4, 5, 10];
    for (let i = 1; i < serie.length; i++) assert.equal(serie[i], L[(L.indexOf(serie[0]) + i) % 5], serie.join(","));
  }
  assert.deepEqual([...debuts].sort((a, b) => a - b), [2, 3, 4, 5, 10]);
  assert.equal(toutes.size, 5);
  for (const t of ["var_aug", "find_tot_comp", "comp_less_1"]) {
    const d = new Set(); for (let s = 1; s <= 200; s++) d.add(P.tirerSerie([t], 1, 1, s)[0].den);
    assert.ok(d.size >= 3, `${t} : ${[...d]}`);
  }
  const a = P.tirerSerie(TYPES, 3, 20, 4821).map((q) => q.qHtml), b = P.tirerSerie(TYPES, 3, 20, 4821).map((q) => q.qHtml);
  assert.deepEqual(a, b);
});

test("toutes les cases cochées sont tirées : autant de fois chacune, à une question près", () => {
  const sorte = (q) => `${q.mode}|${q.mode === "direct" ? `${q.num}/${q.den}` : q.mode === "find_total" ? (q.num > q.den ? ">1" : q.num > 1 ? "comp" : "unit") : q.mode === "find_frac" ? (q.den === 1 ? "mult" : q.num > 1 ? "comp" : "unit") : ""}`;
  let great = 0;
  const vues = new Set();
  for (let s = 1; s <= 300; s++) {
    const serie = P.tirerSerie(TYPES, 2, 20, s);
    assert.equal(serie.length, 20);
    great += serie.filter((q) => q.mode === "find_total" && q.num > q.den).length;
    const sept = P.tirerSerie(["unit_2", "unit_3", "mult_2", "var_aug", "find_tot_unit", "find_mult", "var_dim"], 1, 5, s);
    sept.forEach((q) => vues.add(sorte(q)));
    // 3 cases, 10 questions : 4, 3, 3
    const compte = {}; for (const q of P.tirerSerie(["unit_2", "mult_3", "var_aug"], 2, 10, s)) compte[sorte(q)] = (compte[sorte(q)] || 0) + 1;
    assert.deepEqual(Object.values(compte).sort(), [3, 3, 4], JSON.stringify(compte));
  }
  assert.ok(great > 200, `« Trouver le tout > 1 » : ${great} fois sur 300 séries`);
  assert.equal(vues.size, 7, [...vues].join(" "));
});

test("les petites séries restent honnêtes : « Dixième » seul au niveau 0, 2 questions ; « Moitié » seule au niveau 2, 10", () => {
  assert.equal(P.tirerSerie(["unit_10"], 0, 5, 4821).length, 2);
  assert.equal(P.tirerSerie(["mult_10"], 0, 20, 7).length, 2);
  let m = 0; for (let s = 1; s <= 200; s++) m = Math.max(m, P.tirerSerie(["unit_2"], 2, 20, s).length);
  assert.equal(m, 10);
});

test("les noms des niveaux ; la 7e phrase de « Trouver un multiple »", () => {
  const noms = [...html.matchAll(/<option value="(\d)"[^>]*>(Niveau [^<]+)<\/option>/g)].map((x) => x[2]);
  assert.deepEqual(noms, ["Niveau 0 (Objets)", "Niveau 1 (Tables et réflexes)", "Niveau 2 (Nombres ronds)", "Niveau 3 (Nombres moins ronds)"]);
  assert.ok(!/terme mathématique|passage de/.test(html));
  let vu = 0;
  tirages((q, t) => {
    if (t !== "find_mult" || !/par rapport à/.test(q.qHtml) || /^(Un|Le|La|Une)/.test(q.qHtml)) return;
    vu++;
    assert.match(q.qHtml, /^Quel mot décrit <strong>\d+[^<]*<\/strong> par rapport à <strong>\d+[^<]*<\/strong> \?$/, q.qHtml);
    const [c, t0] = [...q.qHtml.matchAll(/<strong>(\d+)[^<]*<\/strong>/g)].map((x) => Number(x[1]));
    assert.equal(c, t0 * q.num);
  });
  assert.ok(vu > 50, vu);
});
