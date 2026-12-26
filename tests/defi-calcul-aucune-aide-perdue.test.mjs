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
// Enlevé exprès le 25/12 : à A2-6 (248 + □ = 250), les jetons et leurs places
// vides, puis la droite, remplacent le tableau des rangs.
EN_LIGNE["A2-6"] = EN_LIGNE["A2-6"].filter(nom => nom !== "tableau-rang");
// Enlevé exprès le 25/12 (Gwenaël : « c'est validé pour ce que tu proposes à
// la place ») : là où une dizaine passe, le calcul en ligne montre l'échange
// que le tableau cachait (79 + 1 = 70 + 9 + 1 ; 8,19 + 0,06 = 8,2 + 0,05).
for (const [cle, dessin] of [["A2-1", "tableau-rang"], ["A8-2", "tableau-rang"], ["D4-3", "numeration"]]) EN_LIGNE[cle] = EN_LIGNE[cle].filter(nom => nom !== dessin);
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
    const calculs = cas.filter(c => TYPES.estDuType(type, c.axes)).flatMap(c => c.calculs.filter((calcul, i) => i < 12 || CORE.manipulationDe(calcul)));
    const onglets = ongletsDuType(cle, calculs);
    calculs.forEach(calcul => aidesDuCalcul(cle, calcul).forEach(aide => {
      if (!onglets.some(onglet => onglet.de(aide))) return;
      if (aide.manip) { noms.add(`manip:${aide.outil}`); return; } // (pièces, jetons : un calcul peut avoir deux outils)
      if (aide.etape.type === "facon") { nommer(aide.etape.facon, noms); return; }
      // (La page montre le dessin à étapes à la place de l'aide : l'aide ne
      // compte que quand elle se voit — contrôle indépendant du 23/12.)
      const etapes = CORE.dessinAEtapesDe(calcul);
      if (etapes) etapes.dessins.forEach(d => nommer(d, noms));
      else nommer(CORE.aideDe(calcul), noms);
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

// Une aide qui bougeait avec les réponses et qui devient une image fixe est
// perdue aussi (contrôle indépendant du 23/12/2026).
test("les tuiles, les taches, la bande et les barres suivent les réponses", () => {
  const attendus = {"L2-1": "litteral", "L2-2": "litteral", "L2-3": "litteral", "L2-5": "litteral", "L2-6": "litteral", "E1-1": "equation", "E1-2": "equation", "M4-8": "bande", "M1-2": null, "D8-1": null};
  for (const [cle, outil] of Object.entries(attendus)) {
    let vus = 0;
    for (const calcul of [1, 2, 3].flatMap(graine => CORE.casDApprendre(cle, {graine})).flatMap(c => c.calculs)) {
      const facon = outil && CORE.autresFaconsDe(calcul).find(f => CORE.outilDe(f) === outil);
      const etapes = outil ? facon && CORE.etapesDeFacon(calcul, facon) : CORE.pasAPasDe(calcul);
      if (!etapes) continue;
      vus += 1;
      assert.equal(etapes.dessins.length, etapes.etapes.length + 1, `${cle} ${calcul.texte}`);
      assert.notDeepEqual(etapes.dessins[0], etapes.dessins[1], `${cle} ${calcul.texte} : le dessin change`);
      const fin = etapes.etapes[etapes.etapes.length - 1];
      assert.equal(fin.texte, calcul.texte);
      if (calcul.attendus && calcul.attendus.length === 2) assert.equal(etapes.etapes.find(e => !e.geste).reponse, calcul.attendus[0], `${cle} ${calcul.texte} : la case déjà écrite`);
    }
    assert.ok(vus > 5, `${cle} : ${vus}`);
  }
});

// Les lignes à compléter de l'ancien « J'écris », avec le dessin (demande de
// Gwenaël du 23/12/2026) : seulement là où elles apprennent quelque chose.
test("les lignes à compléter : 90 étoiles, jamais la réponse avant la dernière ligne", () => {
  const avec = new Set();
  for (const cle of CORE.carte().ordre) for (const calcul of CORE.casDApprendre(cle, {graine: 5}).flatMap(c => c.calculs)) {
    const lignes = CORE.dessinAEtapesDe(calcul) ? null : CORE.pasAPasDe(calcul);
    if (!lignes) continue;
    avec.add(cle);
    const n = lignes.etapes.length;
    assert.ok(n >= 2 && n <= 5, `${cle} ${calcul.texte} : ${n}`);
    assert.equal(lignes.dessins.length, n + 1, `${cle} ${calcul.texte}`);
    if (!calcul.attendus && !calcul.choix /* (une réponse à choisir est un code, 3 pour « > ») */ && lignes.etapes[n - 1].texte === calcul.texte) assert.notEqual(Number(lignes.etapes[n - 2].reponse), Number(calcul.reponse), `${cle} ${calcul.texte} : la réponse demandée deux fois`);
  }
  for (const cle of ["D6-1", "R2-1", "F9-1", "M3-1", "N1-3"]) assert.ok(avec.has(cle), cle);
  // (Leur dessin écrit déjà le milieu du calcul.)
  for (const cle of ["S1-1", "Q1-1", "G1-3", "P4-4"]) assert.ok(!avec.has(cle), cle);
  assert.ok(avec.size >= 88, String(avec.size));
});

// Le boulier d'« On te montre » : le même que celui de l'élève.
test("« On te montre » joue le vrai boulier", () => {
  assert.match(page, /AIDES\.perles100\(lieu, Object\.assign\(\{\}, perles, \{demo: true, droite: avecDroite\(perles\)\}\)\)/);
});

test("l'onglet du boulier est là à chaque tirage", () => {
  assert.match(page, /i % pas === 0 \|\| CORE\.manipulationDe\(calcul\)/);
});
