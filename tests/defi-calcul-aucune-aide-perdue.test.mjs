// Aucune aide supprimée (règle de Gwenaël, 23/12/2026). L'ancien
// « J'apprends » montrait ses dessins par deux chemins : la leçon écrite de
// l'étoile, et les aides de chaque calcul. Le nouveau ne lit que le second :
// douze dessins de la leçon (les tuiles…) avaient disparu sans bruit. Ici,
// l'inventaire de la version en ligne est figé ; chaque dessin doit être
// atteint par un ONGLET, calculé avec le vrai code de la page. Un dessin
// retiré exprès (choix de Gwenaël) s'enlève aussi de l'inventaire.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const TYPES = require("../outils/calcul_mental/defi_calcul_types.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const EN_LIGNE = JSON.parse(lire("./defi-calcul-aides-en-ligne-20261223.json")).etoiles;
const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
const morceau = (debut, fin) => {
  const i = page.indexOf(debut);
  assert.ok(i >= 0, debut);
  return page.slice(i, page.indexOf(fin, i));
};
const {ongletsDuType, aidesDuCalcul} = new Function("CORE", "TYPES", `
  ${morceau("function outilRendu(calcul) {", "const dessineAutrement")}
  ${morceau("function aidesDuCalcul(cle, calcul) {", "const aideDansOnglet")}
  return {ongletsDuType, aidesDuCalcul};
`)(CORE, TYPES);

// Le nom d'un dessin : son outil, sa sorte, et ce que contient une pile.
const PILE = ["double", "repere", "cercle", "tableau", "grille", "cote", "uneBarre", "barres", "cent", "fleches", "droite", "arbre", "figure", "courbe"];
function nommer(image, noms) {
  if (!image || typeof image !== "object") return;
  if (image.outil === "t3-pile") {
    (image.blocs || []).forEach(bloc => {
      Object.keys(bloc).forEach(k => {
        if (PILE.includes(k) || (bloc[k] && typeof bloc[k] === "object" && !["ligne", "frac", "image"].includes(k))) noms.add(`pile:${k}`);
      });
      nommer(bloc.image, noms);
    });
    return;
  }
  if (typeof image.outil === "string" && image.outil !== "avec-lignes" && image.outil !== "etapes") {
    const chaine = image.outil === "fractions-chaine" ? `:${["carre", "barre", "unite", "paquets"].filter(k => image[k]).join("+")}` : "";
    noms.add(`${image.outil}${image.sorte ? `:${image.sorte}` : ""}${chaine}`);
  }
  nommer(image.image, noms);
}
function dessinsDesOnglets(cle, graines) {
  const cas = graines.flatMap(graine => CORE.casDApprendre(cle, {graine}));
  const noms = new Set();
  TYPES.typesDe(cle).forEach(type => {
    const calculs = cas.filter(c => TYPES.estDuType(type, c.axes)).flatMap(c => c.calculs.slice(0, 12));
    const onglets = ongletsDuType(cle, calculs);
    calculs.forEach(calcul => aidesDuCalcul(cle, calcul).forEach(aide => {
      if (!onglets.some(onglet => onglet.de(aide))) return;
      if (aide.manip) { noms.add(`manip:${CORE.manipulationDe(calcul).outil}`); return; }
      if (aide.etape.type === "facon") { nommer(aide.etape.facon, noms); return; }
      nommer(CORE.aideDe(calcul), noms);
      const etapes = CORE.dessinAEtapesDe(calcul);
      if (etapes) etapes.dessins.forEach(d => nommer(d, noms));
    }));
  });
  return noms;
}

test("chaque dessin de la version en ligne a son onglet, étoile par étoile", () => {
  const perdus = [];
  Object.entries(EN_LIGNE).forEach(([cle, avant]) => {
    let noms = dessinsDesOnglets(cle, [1, 2]);
    // (Un dessin rare : on tire davantage de calculs avant de le dire perdu.)
    if (!avant.every(nom => noms.has(nom))) noms = new Set([...noms, ...dessinsDesOnglets(cle, [3, 4, 5, 6, 7, 8, 9, 10])]);
    avant.filter(nom => !noms.has(nom)).forEach(nom => perdus.push(`${cle} : ${nom}`));
  });
  assert.deepEqual(perdus, []);
});

// (Cinq étoiles de plus ont le boulier pour leurs rares calculs jusqu’à 100 :
// A3-2, A5-4, A6-4, A10-3, A11-3 ; trop rares pour être comptées ici.)
test("les outils à toucher : le vrai boulier et les autres, dans autant d'étoiles", () => {
  const compte = {};
  Object.values(EN_LIGNE).flat().filter(nom => nom.startsWith("manip:")).forEach(nom => { compte[nom] = (compte[nom] || 0) + 1; });
  assert.deepEqual(compte, {"manip:perles": 32, "manip:bandes": 14, "manip:glisse": 19, "manip:carre": 3, "manip:billes": 3, "manip:jetons": 3, "manip:toucher": 10, "manip:carre-op": 10});
  Object.entries(EN_LIGNE).filter(([, noms]) => noms.includes("manip:perles")).forEach(([cle]) => {
    const calculs = CORE.casDApprendre(cle, {graine: 1}).flatMap(c => c.calculs);
    assert.ok(calculs.some(c => (CORE.manipulationDe(c) || {}).outil === "perles"), cle);
  });
});
