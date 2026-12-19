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

const PLAFOND = 2391; /* = R de « Trois quarts », remesuré le 19/12 (mesure réparée, R = Rth exact) */
/* Niveaux admis SANS certificat, en attente d'une retouche nommée. Une ligne ici
   doit disparaître avec sa retouche : le dernier test rougit si elle ne sert plus.
   « Défi du volcan » : sans lui, le volcan n'a que 4 niveaux admissibles pour un
   seuil de 5. Sa mesure est incomplète (2 579 à 400 000 configurations, 532 à
   800 000, λ = 2,0) : on ne peut pas certifier qu'il reste sous le plafond.
   Retouche prévue au lot 2c (spec pédagogie, B4-2). */
const TOLERES = { "volcan:Défi du volcan": "lot 2c, spec pédagogie B4-2" };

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

const certifie = (i) => {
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
