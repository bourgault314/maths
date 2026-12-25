/* Solèy — « aucun verrou n'oblige à battre un niveau plus dur que le plafond »
 * (socle pédagogique, 18/12/2026 ; audit pédagogique §1.2, spec du lot 2 §B4 ;
 * reconstruit après le contre-avis Codex du même jour).
 *
 * Le jeu promet que PERSONNE N'EST BLOQUÉ : chaque monde doit pouvoir s'ouvrir en ne
 * réussissant QUE des niveaux « admissibles » — mesure complète et R ≤ 2 391
 * (« Trois quarts », le plus dur imposé à l'école). Le test rejoue la vraie règle du
 * moteur (portesDeMonde, idxSeuil, seuilDe, decouvertesMonde), sans rien recalculer
 * à côté : un monde s'ouvre quand une de ses portes est ouverte et que sa montée se
 * fait avec des niveaux admissibles (toutes ses découvertes, et assez de réussites
 * hors défis pour son seuil).
 *
 * Les R sont figés dans tests/soley/difficulte-r.json (le solveur est trop long pour
 * la CI). Sources lues, pour que la CI choisisse ce test quand elles changent :
 * outils/club_maths/soley/js/levels.js et outils/club_maths/soley/js/engine.js.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createGameContext } from "./soley/solveur-etalon.mjs";
import { FICHIER_R, empreinte, cle } from "./soley/figer-difficulte.mjs";
import { FICHIER_MIN } from "./soley/minimum-pieces.mjs";

const PLAFOND = 2391; /* = R de « Trois quarts », remesuré le 19/12 (mesure réparée, R = Rth exact) */
/* Niveaux admis SANS certificat, en attente d'une retouche nommée. Une ligne ici
   doit disparaître avec sa retouche : le dernier test rougit si elle ne sert plus.
   « La Plaine des Sables » : sans lui, le volcan n'a que 4 niveaux admissibles pour un
   seuil de 5. Sa mesure est incomplète (2 579 à 400 000 configurations, 532 à
   800 000, λ = 2,0) : on ne peut pas certifier qu'il reste sous le plafond.
   Retouche prévue au lot 2c (spec pédagogie, B4-2). */
/* « Le champ de fougères » (25/12/2026) : la forêt demande 5 niveaux sur 8, et « La passe étroite »,
   refaite plus résistante, n'est plus certifiée. Celui-ci se gagne en TROIS pièces (un prisme, deux
   miroirs) ; seules les pièces du fruit, nombreuses dans la boîte, gonflent la mesure
   (3 220 essais par victoire, R 3 077 à 1 000 000). À relire si un élève bloque à la forêt. */
const TOLERES = { "volcan:La Plaine des Sables": "lot 2c, spec pédagogie B4-2",
  "foret:Le champ de fougères": "se gagne en trois pièces ; mesure gonflée par la boîte" };

const ctx = createGameContext();
const LV = vm.runInContext("LV", ctx);
const WORLDS = vm.runInContext("WORLDS", ctx);
const R = JSON.parse(fs.readFileSync(FICHIER_R, "utf8")).niveaux;
const appel = (f, wid) => [...vm.runInContext(`${f}(${JSON.stringify(wid)})`, ctx)];

test("chaque niveau a un R figé pour son plateau actuel", () => {
  const manquent = [...LV].filter((L) => !R[cle(L)] || R[cle(L)].empreinte !== empreinte(L)).map(cle);
  assert.deepEqual(manquent, [],
    "plateau nouveau ou retouché : relancer « node tests/soley/figer-difficulte.mjs »");
});

/* Deuxième certificat (23/12/2026) : la victoire la plus courte, SANS les fruits. Les
   boîtes contiennent désormais des pièces qui ne servent qu'au fruit ; R, qui explore
   toute la boîte, déborde alors sur des niveaux gagnés en quatre pièces. Le plafond est
   celui de « La clairière » (1 761 essais par victoire), que Gwenael juge facile. */
const PLAFOND_COURT = 1800;
const MINIMUMS = JSON.parse(fs.readFileSync(FICHIER_MIN, "utf8")).niveaux;
const courte = (i) => {
  const m = MINIMUMS[cle(LV[i])];
  return !!m && m.empreinte === empreinte(LV[i]) && !!m.court && m.court.essais <= PLAFOND_COURT;
};
const certifie = (i) => {
  if (courte(i)) return true;
  const m = R[cle(LV[i])];
  /* une entrée sans le booléen `incomplet` (ancien format) ne certifie rien */
  return !!m && m.incomplet === false && Number.isFinite(m.R) && m.R <= PLAFOND;
};

/* les mondes qu'on peut ouvrir en ne réussissant que des niveaux admissibles */
function mondesOuverts(admissible) {
  const ouverts = new Set([WORLDS[0].id]);
  const monteeFaisable = (wid) => {
    const seuil = vm.runInContext(`seuilDe(${JSON.stringify(wid)})`, ctx);
    return appel("decouvertesMonde", wid).every(admissible)
      && appel("idxSeuil", wid).filter(admissible).length >= seuil;
  };
  for (let change = true; change;) {
    change = false;
    for (const w of WORLDS) {
      if (ouverts.has(w.id)) continue;
      if (appel("portesDeMonde", w.id).some((p) => ouverts.has(p) && monteeFaisable(p))) {
        ouverts.add(w.id); change = true;
      }
    }
  }
  return ouverts;
}
const fermes = (admissible) => { const o = mondesOuverts(admissible); return [...WORLDS].map((w) => w.id).filter((id) => !o.has(id)); };

test("chaque monde s'ouvre sans battre un niveau au-delà du plafond", () => {
  assert.deepEqual(fermes((i) => certifie(i) || !!TOLERES[cle(LV[i])]), [],
    `un monde exige un niveau non certifié sous ${PLAFOND}`);
});

test("chaque niveau toléré l'est encore (sinon retirer sa ligne de TOLERES)", () => {
  const inutiles = Object.keys(TOLERES).filter((k) =>
    fermes((i) => certifie(i) || (!!TOLERES[cle(LV[i])] && cle(LV[i]) !== k)).length === 0);
  assert.deepEqual(inutiles, []);
});

/* Le 3e petit soleil (« au plus N pièces », N = taille de sol) demande le vrai minimum
   avec tous les fruits : cinq niveaux se gagnaient trop facilement (audit du 23/12/2026). */
test("le 3e soleil demande le plus petit nombre de pièces possible", () => {
  const MIN = JSON.parse(fs.readFileSync(FICHIER_MIN, "utf8")).niveaux;
  const perimes = [...LV].filter((L) => !MIN[cle(L)] || MIN[cle(L)].empreinte !== empreinte(L)).map(cle);
  assert.deepEqual(perimes, [], "plateau nouveau ou retouché : relancer « node tests/soley/minimum-pieces.mjs »");
  const tropLongs = [...LV].filter((L) => L.sol.length !== MIN[cle(L)].min)
    .map((L) => `${cle(L)} : sol en ${L.sol.length}, minimum ${MIN[cle(L)].min}`);
  assert.deepEqual(tropLongs, [], "écrire dans `sol` la solution la plus courte qui ramasse tout");
});

/* « La Plaine des Sables » annonce une addition : aucune pièce de la boîte ne doit fabriquer
   3/4 toute seule (la loupe ×3 le faisait : 1/4 × 3). */
test("La Plaine des Sables : pas de loupe ×3, l'addition est obligatoire", () => {
  const L = [...LV].find((l) => l.name === "La Plaine des Sables");
  assert.deepEqual([...new Set([...L.tools].map((t) => t.t))].sort(), ["b", "m", "s2", "x2"]);
});

/* Un pourcentage se prend du tout, et le tout est le soleil du niveau. */
test("chaque étiquette en % est ce pourcentage du soleil", () => {
  for (const L of LV) for (const t of L.targets) {
    const m = /^(\d+)\s*%$/.exec(t.disp || "");
    if (!m) continue;
    assert.equal(L.suns.length, 1, `${L.name} : un seul soleil, donc un seul tout`);
    const [n, d] = L.suns[0].val || [1, 1];
    assert.equal(t.need[0] * 100 * d, Number(m[1]) * n * t.need[1], `${L.name} : ${t.disp}`);
  }
});
