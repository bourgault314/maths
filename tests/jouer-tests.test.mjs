// Le partage des tests entre les machines de la CI (scripts/jouer-tests.mjs et
// tests/morceaux.cjs, lot « vérifications en seize parts », 23/12/2026).
//
// Ce que ce fichier garde : quelle que soit la répartition, TOUT est joué, une
// seule fois — chaque fichier de test, chaque morceau, chaque étoile.
//
// Sabotages attendus (chacun rend ce fichier rouge) :
//  - oublier une unité dans repartir() (un « slice », un filtre sur les durées) ;
//  - décaler part() d'un cran (« i % nombre === k ») ;
//  - rendre vert un fichier rouge, ou un fichier qui n'a joué aucun test ;
//  - couper un fichier en 4 dans le fichier et en 3 dans le partage.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { jouer, lireDurees, nombreDeMorceaux, repartir, unites } from "../scripts/jouer-tests.mjs";
import { estFichierDeTest, listerDepot, RACINE } from "../scripts/tests-cibles.mjs";

const require = createRequire(import.meta.url);
const { morceaux } = require("./morceaux.cjs");
const lire = (f) => readFileSync(join(RACINE, f), "utf8");
const TOUS = listerDepot().filter(estFichierDeTest);
const noms = (liste) => liste.map((u) => u.nom).sort();

test("la batterie complète : les fichiers que « node --test » découvre, tous et seulement eux", () => {
  // Le motif de découverte de Node 22 (lib/internal/test_runner/utils.js).
  const deNode = globSync("**/{test,test/**/*,test-*,*[._-]test}.?(c|m)js", { cwd: RACINE, exclude: (n) => n === "node_modules" })
    .map((f) => f.split(sep).join("/")).filter((f) => !f.includes("node_modules/")).sort();
  assert.ok(deNode.length > 500, `${deNode.length} fichiers`);
  assert.deepEqual([...TOUS].sort(), deNode);
});

test("quel que soit le nombre de parts : chaque unité une fois, aucune oubliée", () => {
  const liste = unites(TOUS);
  assert.deepEqual([...new Set(liste.map((u) => u.fichier))].sort(), [...TOUS].sort(), "chaque fichier donne au moins une unité");
  for (const n of [1, 2, 4, 8, 16]) {
    for (const durees of [lireDurees(), {}, { [liste[0].nom]: -3, [liste[1].nom]: "abc", "tests/disparu.test.mjs": 900 }]) {
      const parts = repartir(liste, n, durees);
      assert.equal(parts.length, n);
      assert.deepEqual(noms(parts.flat()), noms(liste), `${n} parts`);
      assert.deepEqual(repartir(liste, n, durees), parts, "chaque machine calcule la même répartition");
    }
  }
  // Une pull request : les seuls fichiers choisis, un nom écrit deux fois compris.
  const choisis = [TOUS[3], TOUS[3], "tests/defi-calcul-lot-3c-ecris.test.mjs"];
  assert.deepEqual([...new Set(repartir(unites(choisis), 16, lireDurees()).flat().map((u) => u.fichier))].sort(), [...new Set(choisis)].sort());
});

test("les seize parts de la batterie sont équilibrées, et un fichier inconnu y a sa place", () => {
  const durees = lireDurees();
  const charges = repartir(unites(TOUS), 16, durees).map((p) => p.reduce((s, u) => s + (durees[u.nom] || 5), 0));
  assert.ok(Math.max(...charges) < 1.5 * Math.min(...charges), charges.join(" "));
});

test("un fichier coupé : ses morceaux, ensemble, jouent chaque élément une seule fois", () => {
  for (let n = 2; n <= 9; n += 1) {
    for (const taille of [0, 1, n - 1, n, 317]) {
      const liste = Array.from({ length: taille }, (_, i) => `étoile ${i}`);
      const outils = Array.from({ length: n }, (_, k) => morceaux(n, `${k + 1}/${n}`));
      assert.deepEqual(outils.flatMap((o) => o.part(liste)).sort(), [...liste].sort(), `${taille} en ${n}`);
      for (let k = 1; k <= n; k += 1) assert.deepEqual(outils.flatMap((o) => o.entier(k, liste)), liste, "« entier » : dans un seul morceau");
      const corps = () => {};
      for (let k = 1; k <= n; k += 1) {
        assert.deepEqual(outils.map((o, i) => (o.seul(k, corps) === corps ? i + 1 : 0)).filter(Boolean), [k], "« seul » : joué dans ce morceau-là, sauté (et dit sauté) ailleurs");
      }
    }
    const sans = morceaux(n, "");
    assert.deepEqual([sans.part(["a", "b"]), sans.entier(n, ["a", "b"])], [["a", "b"], ["a", "b"]], "sans TESTS_MORCEAU, tout est joué");
  }
  assert.throws(() => morceaux(4, "1/3"), /se coupe en 4/);
  assert.throws(() => morceaux(4, "5/4"), /se coupe en 4/);
  assert.throws(() => morceaux(4, "0/4"), /se coupe en 4/);
  assert.throws(() => morceaux(4, "").entier(5, []), /4 morceaux/);
  assert.throws(() => morceaux(4, "").seul(0, () => {}), /4 morceaux/);
});

test("chaque fichier qui se sert de morceaux.cjs est bien coupé par le partage", () => {
  const coupes = TOUS.filter((f) => f !== "tests/jouer-tests.test.mjs" && /morceaux\.cjs/.test(lire(f)));
  assert.ok(coupes.length >= 10, coupes.join(", "));
  for (const f of coupes) {
    const source = lire(f);
    const n = nombreDeMorceaux(source);
    assert.ok(n >= 2, `${f} : écrire « require("./morceaux.cjs").morceaux(n) », le partage lit ce n`);
    assert.equal(source.match(/\bmorceaux\(/g).length, 1, `${f} : un seul nombre de morceaux`);
    assert.deepEqual(unites([f]).map((u) => u.morceau), Array.from({ length: n }, (_, i) => `${i + 1}/${n}`));
  }
  // Une phrase qui parle de morceaux ne coupe rien.
  assert.equal(nombreDeMorceaux("// morceaux(4)"), 1);
});

test("rouge si un test rougit, si un fichier plante ou s'il ne joue rien ; vert sinon", async () => {
  const dossier = mkdtempSync(join(tmpdir(), "jouer-tests-"));
  try {
    const unite = (nom, source, morceau = null) => {
      const fichier = join(dossier, nom);
      writeFileSync(fichier, source);
      return { fichier, morceau, nom: morceau ? `${nom} ${morceau}` : nom };
    };
    const lancer = async (...liste) => {
      const lignes = [];
      const code = await jouer(liste, (l) => lignes.push(l));
      return { code, journal: lignes.join("\n") };
    };
    const debut = 'const test = require("node:test"); const assert = require("node:assert");\n';
    const vert = unite("vert.test.cjs", `${debut}test("bon", () => {});`);
    const bon = await lancer(vert, unite("coupe.test.cjs", `${debut}test("morceau reçu", () => assert.equal(process.env.TESTS_MORCEAU, "2/3"));`, "2/3"));
    assert.equal(bon.code, 0, bon.journal);
    assert.match(bon.journal, /2 unités jouées sur 2, 2 tests, 0 sautés, 0 unités rouges/);
    const rouge = await lancer(vert, unite("rouge.test.cjs", `${debut}test("mauvais", () => assert.equal(1, 2));`));
    assert.equal(rouge.code, 1);
    assert.match(rouge.journal, /✗ ROUGE : rouge\.test\.cjs[\s\S]*not ok 1 - mauvais/, "le détail est redonné en bas");
    assert.equal((await lancer(unite("plante.test.cjs", "throw new Error('cassé');"))).code, 1);
    assert.equal((await lancer({ fichier: join(dossier, "absent.test.cjs"), morceau: null, nom: "absent" })).code, 1);
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
});
