/* Figer la difficulté mesurée (R) de chaque niveau de Solèy — socle pédagogique,
 * 18/12/2026 (audit pédagogique §1.2, spec du lot 2 §B4).
 *
 * Le test permanent `tests/soley-verrous.test.mjs` vérifie qu'aucun verrou du jeu
 * n'oblige un élève à battre un niveau plus dur que le plafond « personne n'est
 * bloqué ». Il ne lance PAS le solveur (trop long pour la CI) : il lit les R figés
 * ici, dans `difficulte-r.json`, chacun avec l'EMPREINTE du plateau mesuré. Un
 * plateau retouché change d'empreinte, et le test demande de remesurer.
 *
 *   node tests/soley/figer-difficulte.mjs            remesure les niveaux nouveaux
 *                                                    ou retouchés, et écrit le fichier
 *   node tests/soley/figer-difficulte.mjs --tout     remesure tout (≈ 5 min)
 *
 * R : rang ESPÉRÉ de la première victoire en essais aveugles, (E+1)/(G+1) — exact,
 * sans tirage au sort (contre-avis Codex du 19/12 : le rang moyen sur 200 tirages
 * bougeait d'une mesure à l'autre) ; espace éclairé, budget
 * 400 000 (les réglages par défaut de solveur-etalon.mjs). `incomplet: true` : le
 * budget est atteint, la mesure est INCOMPLÈTE et R n'est pas certifié — ni plancher
 * ni plafond : doubler le budget peut le faire baisser (« Défi du volcan » : 2 579 à
 * 400 000, 532 à 800 000 ; contre-avis Codex du 18/12). `R: null` : aucune victoire
 * trouvée dans le budget. L'empreinte ne couvre pas la physique du moteur ni
 * l'algorithme de mesure : si l'un d'eux change, tout remesurer avec --tout.
 */
import fs from "node:fs";
import crypto from "node:crypto";
import vm from "node:vm";
import { pathToFileURL } from "node:url";
import { createGameContext } from "./solveur-etalon.mjs";

export const FICHIER_R = new URL("./difficulte-r.json", import.meta.url);

/* ce qui ne change pas la difficulté : les textes, les cours, la solution écrite,
   la marque défi (elle change le SEUIL, pas le plateau) */
const HORS_PLATEAU = new Set(["w", "name", "sub", "hint", "sol", "solMin", "dec", "cours",
  "intro", "coursFruits", "coursSiAbsent", "defi"]);
export function empreinte(L) {
  const p = {};
  for (const k of Object.keys(L).sort()) if (!HORS_PLATEAU.has(k)) p[k] = L[k];
  return crypto.createHash("sha256").update(JSON.stringify(p)).digest("hex").slice(0, 12);
}
export const cle = (L) => L.w + ":" + L.name;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tout = process.argv.includes("--tout");
  const ctx = createGameContext();
  const LV = vm.runInContext("LV", ctx);
  const ancien = fs.existsSync(FICHIER_R) ? JSON.parse(fs.readFileSync(FICHIER_R, "utf8")) : { niveaux: {} };
  const niveaux = {};
  LV.forEach((L, i) => {
    const k = cle(L), e = empreinte(L), vu = ancien.niveaux[k];
    if (!tout && vu && vu.empreinte === e) { niveaux[k] = vu; return; }
    const m = vm.runInContext(`SOLVEUR.mesurer(${i}, {budget:400000})`, ctx).eclaire;
    niveaux[k] = { R: m.R === null ? null : Math.round(m.Rth), incomplet: !!m.debord, empreinte: e };
    console.log(`${k} : R ${m.R === null ? "introuvable" : Math.round(m.Rth)}${m.debord ? " (mesure incomplète)" : ""}`);
  });
  fs.writeFileSync(FICHIER_R, JSON.stringify({
    note: "Écrit par tests/soley/figer-difficulte.mjs — ne pas retoucher à la main.",
    niveaux }, null, 1) + "\n");
}
