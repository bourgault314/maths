// Lot « des cases, plus de ? » (19/12/2026, demande de Gwenaël) : dans les
// dessins des aides, plus aucun « ? » ; à la place, une case vide au bord
// bleu, qui recopie ce que l'élève tape (`dc-miroir`), chiffre après
// chiffre. Une famille de dessins à la fois, captures montrées avant.
//  1) l'escalier des priorités et des parenthèses (outil « parentheses ») :
//     dans J'écris, la case cherchée est celle de la ligne en cours, et
//     elle attend exactement ce que la ligne demande ; R8-1 (« Enchaîner
//     avec des décimaux ») avançait mal (la case du produit restait « ? »
//     pendant la 2e ligne).
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");

const ESCALIERS = ["C1-1", "C1-2", "C1-3", "R6-2", "X1-3", "C2-1", "C2-2", "C2-3", "C2-4", "C2-5", "L1-1", "L1-2", "L1-3", "L1-4", "R8-1"];
// La valeur de la case cherchée d'un escalier (la même règle que le dessin).
function valeurCherchee(o) {
  const ordre = Array.isArray(o.ordre) && o.ordre.length ? o.ordre : o.lignes.flatMap((l, i) => l.sous.map((_, k) => `${i}-${k}`));
  if (!o.masque || o.fini) return null;
  const ici = Number.isInteger(o.trouves) ? o.trouves : ordre.length - 1;
  const [li, ki] = ordre[ici].split("-").map(Number);
  return o.lignes[li].valeurs[ki];
}
const escalierDe = image => (image && image.outil === "parentheses" ? image : image && image.outil === "avec-lignes" && image.image && image.image.outil === "parentheses" ? image.image : null);
const textes = svg => [...svg.matchAll(/>([^<>]*)</g)].map(m => m[1].trim()).filter(Boolean);

test("cases, plus de ? : l'escalier de J'écris attend ce que la ligne demande, sans « ? »", () => {
  for (const cle of ESCALIERS) {
    let vus = 0;
    for (let g = 1; g <= 25; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, `${cle} : un J'écris`);
      const {etapes, dessins} = tire.ecris;
      etapes.forEach((etape, k) => {
        const image = dessins[Math.min(k, dessins.length - 1)];
        const escalier = escalierDe(image);
        if (!escalier) return;
        vus += 1;
        assert.equal(Number(valeurCherchee(escalier)), Number(etape.reponse), `${cle} ${tire.calcul.texte} ligne ${k + 1}`);
        const svg = AIDES.dessinerImage(image);
        assert.ok(!textes(svg).includes("?"), `${cle} ${tire.calcul.texte} ligne ${k + 1} : pas de « ? »`);
        assert.equal((svg.match(/class="dc-miroir" data-case="seul"/g) || []).length, 1, `${cle} ligne ${k + 1} : une case recopie`);
      });
    }
    assert.ok(vus > 0, `${cle} : un escalier dans J'écris`);
  }
});

test("cases, plus de ? : l'escalier montré entier (Je ne sais pas) a sa case de résultat, vide", () => {
  for (const cle of ESCALIERS) {
    const calcul = CORE.genererSerie(cle, {graine: 7, genre: "entraine", total: 6})[0];
    const image = CORE.aideDe(calcul);
    if (!escalierDe(image)) continue;
    const svg = AIDES.dessinerImage(image);
    assert.ok(!textes(svg).includes("?"), `${cle} ${calcul.texte}`);
  }
});
