import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

// Appli « Trois pyramides, un cube » (23/12/2026), rubrique Volumes.

const racine = new URL("../", import.meta.url);
const lire = (chemin) => readFileSync(new URL(chemin, racine), "utf8");
const page = lire("outils/volumes/pyramides_cube.html");
await import("../outils/volumes/pyramides_cube_moteur.js");
const M = globalThis.PyramidesCube;
const proche = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

function volume(sommets, faces) {
  return Math.abs(faces.reduce((s, f) => {
    const [a, b, c] = f.map((i) => sommets[i]);
    return s + (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }, 0));
}

test("une pyramide fait le tiers du cube, et les trois le remplissent sans se chevaucher", () => {
  proche(volume(M.SOMMETS, M.FACES), M.C ** 3 / 3);
  const cube = M.cube();
  for (const o of cube) for (const s of M.SOMMETS) for (const x of M.point(o, s)) assert.ok(Math.abs(x) < M.C / 2 + 1e-9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) assert.equal(M.chevauchement(cube[i], cube[j]), null);
  assert.equal(M.groupe(cube, 0).length, 3);
});

test("deux pyramides l’une dans l’autre sont repoussées, et se touchent seulement", () => {
  const [a, b] = M.cube();
  const poses = [M.copie(a), { p: M.add(b.p, [0.8, -0.5, 0.9]), q: M.qmul(M.qaxe([1, 2, 3], 1), b.q) }];
  assert.ok(M.chevauchement(poses[1], poses[0]));
  assert.equal(M.repousser(poses, [1]), true);
  assert.equal(M.chevauchement(poses[1], poses[0]), null);
});

test("un grand geste ne fait jamais traverser une pyramide", () => {
  let graine = 7;
  const hasard = () => (graine = (graine * 48271) % 2147483647) / 2147483647;
  for (let k = 0; k < 60; k++) {
    const poses = M.melanger([[-11, 0, 0], [0, 0, 0], [11, 0, 0]], hasard);
    M.glisser(poses, [0], [22, (hasard() - 0.5) * 4, (hasard() - 0.5) * 4]);
    for (const j of [1, 2]) assert.equal(M.chevauchement(poses[0], poses[j]), null, `essai ${k}`);
  }
});

test("chaque pyramide trouve ses places, quelle que soit celle qu’on pose en premier", () => {
  for (let i = 0; i < 3; i++) {
    const poses = M.cube();
    const vraie = M.centre(poses[i]);
    poses[i] = { p: [40, 0, 0], q: [0, 0, 0, 1] };
    const libres = M.places(poses, i);
    assert.equal(libres.length, 1, "deux pyramides posées : il reste une seule place");
    assert.ok(M.norme(M.sub(M.centre(libres[0]), vraie)) < 1e-9);
  }
});

test("l’aimant n’offre jamais une place déjà prise, même en partie, par la troisième pyramide", () => {
  const [a, b, c] = M.cube();
  const decalee = { p: M.add(b.p, [1.2, 0, 0]), q: b.q.slice() };
  const poses = [a, { p: [40, 0, 0], q: [0, 0, 0, 1] }, decalee];
  assert.ok(M.chevauchement(b, decalee), "la troisième mord sur la place de b");
  const deA = (l) => l.filter((x) => M.norme(M.sub(x.p, a.p)) < 1e-9);
  const libres = deA(M.places(poses, 1));
  for (const x of libres) assert.equal(M.chevauchement(x, decalee), null);
  assert.ok(!libres.some((x) => M.norme(M.sub(M.centre(x), M.centre(b))) < 1e-9), "la place de b n’est plus proposée");
  poses[2] = { p: [-40, 0, 0], q: c.q.slice() };
  assert.equal(deA(M.places(poses, 1)).length, 2, "la troisième écartée, les deux places reviennent");
});

test("le calcul suit l’arête : exact si possible, sinon ≈ au dixième", () => {
  assert.deepEqual(M.volumes(6), { cube: 216, base: 36, pyramide: 72, signe: "=" });
  assert.deepEqual(M.volumes(5), { cube: 125, base: 25, pyramide: 41.7, signe: "≈" });
});

test("l’appli est publiée dans Volumes et s’affiche aussi dans Espace, solides et patrons", () => {
  const contexte = vm.createContext({ window: {} });
  vm.runInContext(lire("assets/js/catalogue-refonte-data.js"), contexte);
  const catalogue = contexte.window.MATHSGO_CATALOGUE;
  const chemin = "outils/volumes/pyramides_cube.html";
  const ressource = catalogue.resources.find((r) => r.path === chemin);
  assert.equal(ressource.status, "published");
  const classement = catalogue.resourceClassifications[chemin];
  assert.equal(classement.primaryNotion, "volumes");
  assert.deepEqual(Array.from(classement.alsoInNotions), ["espace-constructions"]);
});

test("la page suit les règles des applis, et sa miniature existe", () => {
  assert.match(page, /data-mathsgo-parent-href="\/outils\/index\.html\?domain=proportionnalite-mesures&amp;notion=volumes"/);
  assert.match(page, /tool-parent-navigation\.js/);
  assert.match(page, /pyramides_cube_moteur\.js\?v=/);
  assert.doesNotMatch(page, /site-footer|mention-confidentialite|Sans cookie/);
  assert.doesNotMatch(page, /<script[^>]+src="https?:/, "aucun script venu d’un autre site");
  const taille = (ext) => statSync(new URL(`assets/img/thumbnails/volumes/pyramides-cube.${ext}`, racine)).size;
  assert.ok(taille("webp") < taille("png"));
});
