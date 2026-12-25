import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

// 25/12/2026 : tous les onglets de « J'apprends » joués jusqu'au bout, étoile
// par étoile (audit demandé par Gwenaël). Les défauts réparés restent réparés.
const require = createRequire(import.meta.url);
const C = require("../outils/calcul_mental/defi_calcul_core.js");
const A = require("../outils/calcul_mental/defi_calcul_aides.js");
const R = require("../outils/calcul_mental/defi_calcul_retenir.js");
const page = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");

const calculsDe = (cle, graines = 6) => {
  const vus = new Map();
  for (let graine = 1; graine <= graines; graine += 1) for (const calcul of C.casDApprendre(cle, {graine}).flatMap(cas => cas.calculs)) vus.set(calcul.texte, calcul);
  return [...vus.values()];
};
const suitesDe = calcul => [C.dessinAEtapesDe(calcul) || C.pasAPasDe(calcul), ...C.autresFaconsDe(calcul).map(f => C.etapesDeFacon(calcul, f))].filter(s => s && s.etapes && s.etapes.length);
// Les dessins comme la page les pose : ce que l'élève tape s'y écrit.
const dessinsDe = calcul => {
  const pose = (dessin, apres, etape) => A.dessinerImage(A.dessinQuiSeRemplit(dessin, apres, etape, C.miroirsDEtape));
  const suite = C.dessinAEtapesDe(calcul) || C.pasAPasDe(calcul);
  if (suite) return suite.etapes.map((etape, i) => pose(suite.dessins[i], suite.dessins[i + 1], etape));
  return C.aideDe(calcul) ? [pose(C.avecMiroirs(calcul, C.aideDe(calcul)), C.imageDe(calcul), calcul)] : [];
};

test("M3-3 : « 700 × □ = 6 300 » ne se change plus en « 700 × 9 = □ »", () => {
  let vus = 0;
  for (const cle of ["M3-3", "M5-2", "F2-2"]) for (const calcul of calculsDe(cle, 12)) for (const suite of suitesDe(calcul)) {
    const fin = suite.etapes[suite.etapes.length - 1];
    vus += 1;
    assert.deepEqual([].concat(fin.attendus || fin.reponse), [].concat(calcul.attendus || calcul.reponse), `${cle}, ${calcul.texte} : ${fin.texte}`);
  }
  assert.ok(vus > 100);
});

test("X9-2, L3-1 : une réponse en deux cases finit par le calcul lui-même", () => {
  for (const cle of ["X9-2", "L3-1"]) for (const calcul of calculsDe(cle, 12)) {
    if (!Array.isArray(calcul.attendus)) continue;
    for (const suite of suitesDe(calcul)) assert.equal(suite.etapes[suite.etapes.length - 1].texte, calcul.texte, `${cle}, ${calcul.texte}`);
  }
});

test("X9-3 : la réponse tapée ne se colle plus au facteur, « 3√6 × (−5)−15 »", () => {
  const calculs = calculsDe("X9-3", 12).filter(c => c.forme === "ri-dev");
  assert.ok(calculs.length > 3);
  for (const calcul of calculs) for (const dessin of dessinsDe(calcul)) {
    // (Derrière « × (−5) », il y a toujours « = ».)
    const ligne = [...dessin.matchAll(/<text.*?<\/text>/g)].map(m => m[0].replace(/<[^>]+>/g, "").replace(/\u00a0/g, " ")).find(t => /^\d?√\d × \(?−?\d/.test(t));
    if (ligne) assert.match(ligne, /× \(?−?\d\)? = /, `${calcul.texte} : ${ligne}`);
  }
});

test("une fraction ne s'écrit pas en puissance : 7/4, pas 7⁴", () => {
  for (const cle of ["P1-2", "E1-1", "F11-2", "V1-4"]) for (const calcul of calculsDe(cle)) {
    for (const dessin of dessinsDe(calcul)) assert.doesNotMatch(dessin, /data-suite="[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+"/, `${cle}, ${calcul.texte}`);
  }
});

test("E2-4 : la longueur L est plus grande que la largeur ℓ", () => {
  let vus = 0;
  for (const {texte, reponse} of calculsDe("E2-4", 20)) {
    if (!/ℓ/.test(texte)) continue;
    const [L, l] = ["L", "ℓ"].map(x => Number((new RegExp(`[ ;,]${x} = (\\d+)`).exec(texte.replace(/\u00a0/g, " ")) || [])[1] || reponse));
    vus += 1;
    assert.ok(L > l, texte);
  }
  assert.ok(vus > 20);
});

test("P7-2 : « le prix » pour des euros seulement", () => {
  for (const calcul of calculsDe("P7-2", 12)) for (const image of [C.imageDe(calcul), ...C.autresFaconsDe(calcul)]) {
    if (/le prix de 1/.test(JSON.stringify(image))) assert.match(calcul.texte, /€/);
  }
});

test("« À retenir » : aucun tableau ni carré que Gwenaël a fait enlever des aides", () => {
  for (const cle of ["M12-1", "D8-2", "D8-3", "D8-4", "D8-5", "D11-1", "D11-2", "D12-1", "D14-1"]) {
    const carte = R.carte(cle);
    assert.equal(carte.sansDessin, true, cle);
    assert.ok(carte.lignes.length >= 2, cle);
  }
  assert.match(page, /if \(enLignes\.sansDessin\) zone\.image\.replaceChildren\(\);/);
});

test("« À retenir » : la phrase et le dessin parlent du même calcul", () => {
  const {bilan, image} = C.niveauDe("A1-2").niveau.apprends;
  assert.match(bilan, /10 \+ 6 = 6 \+ 10 = 16/);
  assert.deepEqual([image.haut, image.bas], [[16], [10, 6]]);
  assert.equal(R.carte("X1-2").image.n, 12);
  assert.match(JSON.stringify(R.carte("O8-2").image), /durée.*60.*30.*distance.*60.*30/);
});

test("A2-4 : le nombre trouvé remplace « + ? » dans le tableau", () => {
  const image = calculsDe("A2-4", 12).map(c => C.imageDe(c)).find(i => i.outil === "tableau-rang" && i.lignes.some(l => l.label === "+ ?"));
  assert.ok(image);
  assert.doesNotMatch(A.dessinerImage(image), />\+ \?</);
});

test("Deux cases, 𝑥 = □/□ : le dessin ne recopie pas le numérateur seul (« 12 ÷ 7 = 12 »)", () => {
  const debut = page.indexOf("function marquerPointUnique(aide)");
  assert.match(page.slice(debut, debut + 500), /if \(saisieFraction\(\)\) return;/);
});

test("Un calcul sur trois lignes : son cadre grandit, « Bravo ! » ne cache pas la réponse", () => {
  const feuille = readFileSync(new URL("../outils/calcul_mental/defi_calcul.css", import.meta.url), "utf8");
  assert.match(feuille, /#question-card\.pave-du-type:not\(\.aide-perles, \.aide-glisse\) > \.expression \{ min-height: min-content; \}/);
});
