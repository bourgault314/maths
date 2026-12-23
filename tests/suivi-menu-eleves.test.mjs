// Le menu des élèves (23/12/2026, images validées par Gwenaël) : des objets en
// 3D, servis de images/menu. Ici : le boulier d'Anzan pose les bonnes bandes
// pour afficher les jours, et chaque image nommée par la page existe.
import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readFileSync, readdirSync, statSync} from "node:fs";

const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const page = lire("_serveur/public/index.php");
const morceau = (de, a) => page.slice(page.indexOf(de), page.indexOf(a, page.indexOf(de)));
const {icone, boulier} = new Function("VERSION_IMAGES", `${morceau("  const IMAGES = [", "  const FLECHE = ").replace(/ {2}const VERSION_IMAGES = [^\n]*\n/, "")}\nreturn {icone, boulier};`)("abc");
const DOSSIER = "../_serveur/public/images/menu/";
const noms = html => [...html.matchAll(/src="images\/menu\/([a-z0-9-]+)\.webp\?v=abc"/g)].map(m => m[1]);
const existe = nom => existsSync(new URL(`${DOSSIER}${nom}.webp`, import.meta.url));

// Le nombre affiché : l'image de base est à zéro, une bande par chiffre non nul.
function lu(html) {
  const [base, ...bandes] = noms(html);
  assert.equal(base, "boulier");
  const tiges = bandes.map(b => /^boulier-([cdu])([1-9])$/.exec(b));
  assert.equal(new Set(tiges.map(m => m[1])).size, tiges.length, "une bande par tige au plus");
  return tiges.reduce((n, m) => n + {c: 100, d: 10, u: 1}[m[1]] * Number(m[2]), 0);
}

test("le boulier affiche les jours d'entraînement, de 0 à 999", () => {
  for (let n = 0; n <= 999; n += 1) assert.equal(lu(boulier(n)), n);
  assert.equal(lu(boulier(1000)), 999, "au-delà, il reste plein");
  for (const abime of [undefined, null, -3, "<img>", NaN, {}]) assert.equal(lu(boulier(abime)), 0, String(abime));
  assert.equal(lu(icone("flash-anzan")), 0);
  for (const tige of "cdu") for (let c = 1; c <= 9; c += 1) assert.ok(existe(`boulier-${tige}${c}`), `boulier-${tige}${c}`);
});

test("chaque image du menu existe, et le dossier n'a rien de trop", () => {
  const ceintures = JSON.parse(/const CEINTURES_3D = (\[[^\]]*\]);/.exec(page)[1]);
  const attendues = ["cours", "defi-tables", "coffres", "defi-calcul", "defi-conversions", "splat", "soley"].map(cle => {
    assert.deepEqual(noms(icone(cle)), [cle]);
    return cle;
  }).concat("boulier", "direct", "jour-fait", "jour-vide", "jour-avenir", ceintures.map(c => `ceinture-${c}`),
    [..."cdu"].flatMap(t => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `boulier-${t}${n}`)));
  assert.deepEqual(readdirSync(new URL(DOSSIER, import.meta.url)).sort(), attendues.map(n => `${n}.webp`).sort());
  const poids = attendues.reduce((t, n) => t + statSync(new URL(`${DOSSIER}${n}.webp`, import.meta.url)).size, 0);
  assert.ok(poids < 700000, `${poids} octets : le menu doit rester léger sur un téléphone`);
  for (const cle of ["inconnue", "constructor", "__proto__", "<img>"]) assert.match(icone(cle), /^<svg class="icone"/, `${cle} : le dessin par défaut`);
});

test("les ceintures de Défi calcul et de Défi conversions ont toutes leur image", () => {
  const ceintures = JSON.parse(/const CEINTURES_3D = (\[[^\]]*\]);/.exec(page)[1]);
  const calcul = [...lire("outils/calcul_mental/defi_calcul_core.js").matchAll(/ceintureDe\(\d+, "([^"]+)"/g)].map(m => m[1].split(",")[0]);
  const conversions = [...lire("outils/conversions/conversions_carte.js").matchAll(/ceinture: "([^"]+)"/g)].map(m => m[1]);
  assert.ok(calcul.length >= 10 && conversions.length >= 6);
  for (const nom of [...calcul, ...conversions]) assert.ok(ceintures.includes(nom), nom);
});
