// Le menu des élèves (23/12/2026, images validées par Gwenaël) : des objets en
// 3D, servis de images/menu. Ici : le boulier d'Anzan pose les bonnes bandes
// pour afficher les jours, et chaque image nommée par la page existe.
import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readFileSync, readdirSync, statSync} from "node:fs";

// Anzan × ÷ (26/12/2026) : ce que les morceaux de page joués ici lisent hors d'eux.
globalThis.ANZANS = ["flash-anzan", "anzan-fois"];

const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const page = lire("_serveur/public/index.php");
const morceau = (de, a) => page.slice(page.indexOf(de), page.indexOf(a, page.indexOf(de)));
const {icone, boulier} = new Function("VERSION_IMAGES", `${morceau("  const IMAGES = [", "  const FLECHE = ").replace(/ {2}const VERSION_IMAGES = [^\n]*\n/, "")}\nreturn {icone, boulier};`)("abc");
const DOSSIER = "../_serveur/public/images/menu/";
const noms = html => [...html.matchAll(/src="images\/menu\/([a-z0-9-]+)\.webp\?v=abc"/g)].map(m => m[1]);
const existe = nom => existsSync(new URL(`${DOSSIER}${nom}.webp`, import.meta.url));

const TEINTES = JSON.parse(/const TEINTES = (\[[^\]]*\]);/.exec(page)[1]);

// Le nombre affiché : l'image de base est à zéro, une bande par chiffre non nul.
function lu(html, attendue = "boulier-plus") {
  const [base, ...bandes] = noms(html);
  assert.equal(base, attendue);
  const tiges = bandes.map(b => /^boulier-([cdu])([1-9])$/.exec(b));
  assert.equal(new Set(tiges.map(m => m[1])).size, tiges.length, "une bande par tige au plus");
  return tiges.reduce((n, m) => n + {c: 100, d: 10, u: 1}[m[1]] * Number(m[2]), 0);
}

test("le boulier affiche les jours d'entraînement, de 0 à 999", () => {
  for (let n = 0; n <= 999; n += 1) assert.equal(lu(boulier(n, "flash-anzan")), n);
  assert.equal(lu(boulier(1000, "flash-anzan")), 999, "au-delà, il reste plein");
  for (const abime of [undefined, null, -3, "<img>", NaN, {}]) assert.equal(lu(boulier(abime, "flash-anzan")), 0, String(abime));
  assert.equal(lu(icone("flash-anzan")), 0);
  assert.equal(lu(icone("anzan-fois"), "boulier-fois"), 0, "Anzan × ÷ : le même boulier, marqué × ÷");
  assert.equal(lu(boulier(47, "anzan-fois"), "boulier-fois"), 47);
  for (const tige of "cdu") for (let c = 1; c <= 9; c += 1) assert.ok(existe(`boulier-${tige}${c}`), `boulier-${tige}${c}`);
});

test("chaque image du menu existe, et le dossier n'a rien de trop", () => {
  const ceintures = JSON.parse(/const CEINTURES_3D = (\[[^\]]*\]);/.exec(page)[1]);
  const attendues = ["cours", "defi-tables", "coffres", "defi-calcul", "defi-conversions", "splat", "soley", "mon-boulier"].map(cle => {
    assert.deepEqual(noms(icone(cle)), [cle]);
    return cle;
  }).concat("boulier", "boulier-plus", "boulier-fois", "boulier-epreuves", "calendrier-rouge", "direct", "jour-fait", "jour-vide", "splat-fond", "splat-ombre", "splat-tache", ceintures.map(c => `ceinture-${c}`),
    [..."cdu"].flatMap(t => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `boulier-${t}${n}`)));
  assert.deepEqual(readdirSync(new URL(DOSSIER, import.meta.url)).sort(), attendues.map(n => `${n}.webp`).sort());
  const taille = n => statSync(new URL(`${DOSSIER}${n}.webp`, import.meta.url)).size;
  // Trois bandes de boulier sont chargées, au plus.
  const poids = attendues.filter(n => !/^boulier-/.test(n)).reduce((t, n) => t + taille(n), 0);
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

test("la teinte du haut change chaque lundi, la même toute la semaine ; textes lisibles sur chacune", () => {
  const {teinteDuJour} = new Function(`${morceau("  function jourDeLAppareil(", "  const JOUR_VALIDE")}\n${morceau("  const TEINTES = [", "  const FLECHE =")}\nreturn {teinteDuJour};`)();
  const jours = [...Array(84)].map((_, i) => new Date(Date.UTC(2026, 11, 21 + i)).toISOString().slice(0, 10));
  const vus = jours.map(teinteDuJour);
  for (let s = 0; s < 12; s += 1) assert.equal(new Set(vus.slice(7 * s, 7 * s + 7)).size, 1, `du lundi au dimanche : ${jours[7 * s]}`);
  for (let s = 1; s < 12; s += 1) assert.notEqual(vus[7 * s], vus[7 * s - 1], `le lundi ${jours[7 * s]} change`);
  assert.deepEqual([...new Set(vus)].sort(), [...TEINTES].sort());
  // La première est la couleur par défaut ; chaque autre a sa règle.
  const couleurs = [...page.matchAll(/--haut: (#[0-9a-f]{6});/g)].map(m => m[1]);
  assert.equal(couleurs.length, TEINTES.length);
  TEINTES.slice(1).forEach(nom => assert.ok(page.includes(`[data-teinte="${nom}"] { --haut: `), nom));
  const charte = readFileSync(new URL("../_serveur/public/suivi.css", import.meta.url), "utf8");
  const lum = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4))
    .reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
  // Sur le fond teinté : le prénom, « Se déconnecter » et la classe.
  const encres = ["blue", "blue-dark"].map(nom => new RegExp(`--${nom}:\\s*(#[0-9a-f]{6})`, "i").exec(charte)[1]);
  encres.push(/\.identite \.classe \{[^}]*color: (#[0-9a-f]{6});/.exec(page)[1]);
  for (const encre of encres) {
    for (const c of couleurs) assert.ok((lum(c) + .05) / (lum(encre) + .05) >= 4.5, `${encre} sur ${c}`);
  }
});

test("un élève tout neuf : ceinture blanche pour Défi calcul, le lagon pour Solèy, sans charger leurs moteurs", () => {
  assert.match(page, /const DEPARTS = \{"defi-calcul": \{neuve: true, portee: 0\}, "soley": \{neuve: true, monde: \{id: "lagon", nom: "Le lagon"\}, soleils: 0\}\};/);
  assert.match(page, /if \(DEPARTS\[cle\]\) \{ auNeuf\(cle, Object\.assign\(\{\}, DEPARTS\[cle\]\)\); return; \}/);
  assert.match(page, /if \(n === 0\) \{ ligne\.append\(imageCeinture\("blanche"\)\); return ecrire\("Blanche", "Ceinture "\); \}/);
});
