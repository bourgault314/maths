// Le menu des élèves (23/12/2026, images validées par Gwenaël) : les dessins
// calculés de la page, joués tels qu'ils sont écrits — le boulier d'Anzan qui
// affiche les jours d'entraînement, la règle juste de Défi conversions, et les
// dégradés qui ne se mélangent pas quand un dessin est deux fois dans la page.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const page = readFileSync(new URL("../_serveur/public/index.php", import.meta.url), "utf8");
const morceau = (de, a) => page.slice(page.indexOf(de), page.indexOf(a, page.indexOf(de)));
const {icone, boulier} = new Function(`${morceau("  const ICONES = {", "  // Les neuf mondes de Solèy")}\nreturn {icone, boulier};`)();

// Lit le nombre affiché : une bille compte quand elle touche la barre (y = 34,8).
function lire(svg) {
  const billes = [...svg.matchAll(/<path d="M([\d.]+) ([\d.]+)L[^"]*" fill="url\(#(v[23])\d+\)"/g)].map(m => ({x: Number(m[1]) + 10.5, y: Number(m[2]) + .4, rouge: m[3] === "v3"}));
  assert.equal(billes.length, 15, "trois tiges de cinq billes : une en haut, quatre en bas");
  const chiffres = [24, 48, 72].map(x => {
    const tige = billes.filter(b => b.x === x).sort((a, b) => a.y - b.y);
    const bas = tige.slice(1);
    for (let i = 1; i < 5; i += 1) assert.ok(tige[i].y - tige[i - 1].y > 8, "les billes ne se chevauchent pas");
    const levees = bas.filter((b, i) => Math.abs(b.y - (41.7 + i * 8.5)) < .1).length;
    return (tige[0].y > 24 ? 5 : 0) + levees;
  });
  const rouges = billes.filter(b => b.rouge);
  assert.equal(rouges.length, 1, "une seule bille rouge");
  assert.equal(rouges[0].x, 72, "dans la colonne des unités");
  assert.equal(rouges[0].y, Math.min(...billes.filter(b => b.x === 72 && b.y > 35).map(b => b.y)), "la première du bas");
  return chiffres[0] * 100 + chiffres[1] * 10 + chiffres[2];
}

test("le boulier affiche les jours d'entraînement, de 0 à 999", () => {
  for (let n = 0; n <= 999; n += 1) assert.equal(lire(boulier(n)), n);
  assert.equal(lire(boulier(1000)), 999, "au-delà, il reste plein");
  for (const abime of [undefined, null, -3, "<img>", NaN, {}]) assert.equal(lire(boulier(abime)), 0, String(abime));
  assert.equal(lire(icone("flash-anzan")), 0);
});

test("la règle de Défi conversions est juste : dix intervalles égaux, un grand trait tous les cinq", () => {
  const traits = /<path d="((?:M[\d.]+ 16V\d+)+)"/.exec(icone("defi-conversions"));
  assert.ok(traits, "les graduations");
  const g = [...traits[1].matchAll(/M([\d.]+) 16V(\d+)/g)].map(m => [Number(m[1]), Number(m[2])]);
  assert.equal(g.length, 11);
  for (let i = 1; i < g.length; i += 1) assert.ok(Math.abs(g[i][0] - g[i - 1][0] - 7.2) < 1e-6, "le même écart partout");
  const grand = Math.max(...g.map(x => x[1]));
  assert.deepEqual(g.map(x => x[1] === grand), g.map((_, i) => i % 5 === 0));
});

test("deux fois le même dessin dans la page : chacun ses dégradés, et aucun repère oublié", () => {
  for (const cle of ["cours", "defi-tables", "coffres", "flash-anzan", "defi-calcul", "defi-conversions", "splat", "soley", "automatismes", "inconnue", "constructor"]) {
    const [a, b] = [icone(cle), icone(cle)];
    const ids = s => [...s.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    assert.doesNotMatch(a, /@/, cle);
    assert.equal(ids(a).filter(x => ids(b).includes(x)).length, 0, cle);
    for (const m of a.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids(a).includes(m[1]), `${cle} : ${m[1]}`);
  }
});
