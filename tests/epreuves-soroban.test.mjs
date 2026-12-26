// Épreuves de soroban à imprimer (26/12/2026) : le barème, les résultats, les numéros et la page.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const C = require("../outils/calcul_mental/epreuves_soroban_core.js");
const lire = f => readFileSync(new URL(`../outils/calcul_mental/${f}`, import.meta.url), "utf8");
const KYU = C.KYU.map(k => k.cle);
const NUMEROS = Array.from({length: 40}, (_, i) => 10000 + i * 2203);
// Un nombre écrit → une fraction [n, d] en entiers, relue sans le moteur.
const lu = t => {
  const s = t.replace(/[\s\u202f\u00a0€]/g, ""), v = s.indexOf(",");
  return v < 0 ? [BigInt(s), 1n] : [BigInt(s.replace(",", "")), 10n ** BigInt(s.length - v - 1)];
};

test("les treize kyu, au soroban et de tête, avec les parties de la fédération", () => {
  assert.deepEqual(KYU, ["10", "9", "8", "7", "6", "5", "4", "p3", "3", "p2", "2", "p1", "1"]);
  assert.deepEqual(C.partiesDe("soroban", "10"), ["colonnes", "fois"]);
  assert.deepEqual(C.partiesDe("soroban", "6"), ["colonnes", "fois", "divise"]);
  assert.deepEqual(C.partiesDe("soroban", "3"), ["colonnes", "fois", "divise", "problemes"]);
  assert.deepEqual(C.partiesDe("tete", "7"), ["colonnes"]);
});

test("les colonnes : taille, soustractions à leur place, sommes justes, jamais sous zéro", () => {
  const attendu = {10: [5, 2, 1], 9: [5, 2, 1], 8: [8, 2, 2], 7: [10, 2, 3], 6: [10, 3, 4], 5: [10, 4, 4], 4: [10, 5, 4], 3: [10, 6, 4], p2: [10, 7, 4], 2: [10, 8, 4], p1: [10, 9, 4], 1: [10, 10, 4]};
  for (const k of KYU) for (const n of NUMEROS) {
    const l = C.partie("soroban", k, n, "colonnes");
    assert.equal(l.length, 10);
    l.forEach((c, i) => {
      const [lignes, chiffres, moins] = attendu[k] || [10, i < 5 ? 5 : 6, 4];
      assert.equal(c.termes.length, lignes);
      assert.ok(c.termes.every(x => String(Math.abs(x)).length === chiffres), `${k} ${n}`);
      assert.equal(c.termes.filter(x => x < 0).length, i % 2 === 0 && i > 0 ? moins : 0);
      assert.ok(c.termes[0] > 0 && c.termes[1] > 0 && c.termes.at(-1) > 0);
      let s = 0;
      for (const x of c.termes) assert.ok((s += x) > 0);
      assert.equal(s, Number(c.resultat.n));
    });
  }
});

test("multiplications et divisions : chaque réponse imprimée est juste, arrondie comme annoncé", () => {
  for (const e of ["soroban", "tete"]) for (const k of KYU) for (const p of ["fois", "divise"]) {
    if (!C.partiesDe(e, k).includes(p)) continue;
    for (const n of NUMEROS) for (const c of C.partie(e, k, n, p)) {
      const [a, da] = lu(C.ecrire(c.a)), [b, db] = lu(C.ecrire(c.b)), [r, dr] = lu(C.reponse(c));
      const [x, y] = p === "fois" ? [a * b, da * db] : [a * db, da * b];
      const ecart = r * y - x * dr, gros = ecart < 0n ? -ecart : ecart; // |r − x/y| × (y × dr)
      if (c.arrondi) assert.ok(gros > 0n && 2n * gros * (c.euros ? 1n : 1000n) < y * dr, `${k} ${n} ${C.ecrire(c.a)} ${C.ecrire(c.b)}`);
      else assert.equal(ecart, 0n, `${k} ${n} ${C.ecrire(c.a)} ${C.ecrire(c.b)}`);
    }
  }
});

test("dix problèmes de dix sujets différents, sans trou dans le texte", () => {
  for (const k of ["p3", "3", "p2", "2", "p1", "1"]) for (const n of NUMEROS) {
    const l = C.partie("soroban", k, n, "problemes");
    assert.equal(new Set(l.map(c => c.sujet)).size, 10);
    for (const c of l) assert.doesNotMatch(c.texte + c.calcul + C.reponse(c), /undefined|NaN|null/);
  }
});

test("un numéro donne toujours la même feuille (une feuille imprimée se corrige des mois plus tard)", () => {
  const h = createHash("sha256");
  for (const e of ["soroban", "tete"]) for (const k of KYU) for (const p of C.partiesDe(e, k)) for (const n of [10000, 12345, 99999]) for (const s of [1, 2]) {
    for (const c of C.partie(e, k, n, p, s)) h.update(p === "colonnes" ? c.termes.join(" ") : p === "problemes" ? c.texte + C.reponse(c) : `${C.ecrire(c.a)} ${C.ecrire(c.b)} ${C.reponse(c)}`);
  }
  assert.equal(h.digest("hex").slice(0, 16), "912099e56ab86046");
});

test("la page : « soroban » et jamais « boulier », rien d'enregistré, le M et la licence en pied", () => {
  const page = lire("epreuves_soroban.html"), js = lire("epreuves_soroban.js"), css = lire("epreuves_soroban.css");
  for (const f of ["_core.js", ".js", ".css"]) assert.ok(page.includes(`epreuves_soroban${f}?v=`));
  assert.doesNotMatch(page + js, /boulier/i);
  assert.doesNotMatch(js, /localStorage|sessionStorage|fetch\(|innerHTML/);
  assert.ok(js.includes("mathsgo.re · CC BY-NC-SA 4.0") && js.includes("/assets/img/logos/mathsgo/m.svg"));
  assert.match(css, /@page/);
  assert.match(page, /<link rel="canonical" href="https:\/\/mathsgo\.re\/outils\/calcul_mental\/epreuves_soroban\.html"/);
});
