/* Solèy — « aucun verrou n'oblige à battre un niveau plus dur que le plafond »
 * (socle pédagogique, 18/12/2026 ; audit pédagogique §1.2, spec du lot 2 §B4).
 *
 * Le jeu promet que PERSONNE N'EST BLOQUÉ : pour ouvrir chaque monde, il existe un
 * chemin où le niveau le plus dur qu'on soit OBLIGÉ de réussir reste sous le
 * plafond, R ≤ 2 383 (« Trois quarts », le plus dur imposé à l'école). La mesure du
 * 15/08 le disait et c'était faux pour la forêt (remesuré le 17/12 : ≥ 17 354) ;
 * ce test le recalcule à chaque changement, à partir des R figés dans
 * tests/soley/difficulte-r.json (le solveur est trop long pour la CI).
 *
 * Pour ouvrir un monde, il faut finir la « montée » d'une de ses portes
 * (portesDeMonde) : toutes ses découvertes, et assez de réussites hors défis pour
 * atteindre son seuil. L'élève choisit les niveaux les plus FACILES pour compléter.
 * Le coût d'un chemin est le pire niveau exigé sur tout le trajet depuis le lagon.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createGameContext } from "./soley/solveur-etalon.mjs";
import { FICHIER_R, empreinte, cle } from "./soley/figer-difficulte.mjs";

const PLAFOND = 2383;
/* Verrous connus, tolérés EN ATTENTE d'une retouche nommée. Une ligne ici doit
   disparaître avec sa retouche : le dernier test rougit si elle ne sert plus.
   « Défi du volcan » : 5e niveau le plus facile du volcan, donc exigé pour ouvrir
   les soleils. Son R n'est pas borné (budget atteint : ≥ 2 579 à 400 000
   configurations, ≈ 832 à 4 000 000, λ = 2,0) : on ne peut pas prouver qu'il reste
   sous le plafond. Retouche prévue au lot 2c (spec pédagogie, B4-2). */
const TOLERES = { "volcan:Défi du volcan": "lot 2c, spec pédagogie B4-2" };
const ctx = createGameContext();
const LV = vm.runInContext("LV", ctx);
const WORLDS = vm.runInContext("WORLDS", ctx);
const R = JSON.parse(fs.readFileSync(FICHIER_R, "utf8")).niveaux;

test("chaque niveau a un R figé pour son plateau actuel", () => {
  const manquent = [...LV].filter((L) => !R[cle(L)] || R[cle(L)].empreinte !== empreinte(L)).map(cle);
  assert.deepEqual(manquent, [],
    "plateau nouveau ou retouché : relancer « node tests/soley/figer-difficulte.mjs »");
});

/* un coût = {v, minore, qui} ; v = Infinity quand aucune victoire n'a été trouvée */
const cout = (i) => {
  const m = R[cle(LV[i])] || { R: null, minore: true };
  return { v: m.R === null ? Infinity : m.R, minore: m.minore, qui: cle(LV[i]) };
};
const pire = (a, b) => (b.v > a.v ? b : a);

function montee(wid) {
  const idx = vm.runInContext(`idxSeuil(${JSON.stringify(wid)})`, ctx);
  const seuil = vm.runInContext(`seuilDe(${JSON.stringify(wid)})`, ctx);
  const decs = idx.filter((i) => LV[i].dec);
  const autres = idx.filter((i) => !LV[i].dec).map(cout).sort((a, b) => a.v - b.v);
  const exiges = [...decs.map(cout), ...autres.slice(0, Math.max(0, seuil - decs.length))];
  return exiges.reduce(pire, { v: 0, minore: false, qui: "—" });
}

const servis = new Set();
test("aucun verrou n'oblige à battre un niveau au-delà du plafond", () => {
  const atteint = { [WORLDS[0].id]: { v: 0, minore: false, qui: "—" } };
  const fautes = [];
  WORLDS.slice(1).forEach((w) => {
    const portes = vm.runInContext(`portesDeMonde(${JSON.stringify(w.id)})`, ctx);
    const chemins = portes.map((p) => pire(atteint[p], montee(p)));
    const meilleur = chemins.reduce((a, b) => (b.v < a.v || (b.v === a.v && !b.minore) ? b : a));
    atteint[w.id] = meilleur;
    if ((meilleur.v > PLAFOND || meilleur.minore) && TOLERES[meilleur.qui]) servis.add(meilleur.qui);
    else if (meilleur.v > PLAFOND || meilleur.minore)
      fautes.push(`${w.id} : il faut battre ${meilleur.qui} (R ${meilleur.minore ? "≥ " : ""}${meilleur.v})`);
  });
  assert.deepEqual(fautes, [], `plafond ${PLAFOND} dépassé`);
});

test("chaque verrou toléré l'est encore (sinon retirer sa ligne de TOLERES)", () => {
  assert.deepEqual(Object.keys(TOLERES).filter((k) => !servis.has(k)), []);
});
