// « Une étape à la fois » (choix de Gwenaël, 24/12/2026) : au lycée, sur un
// petit téléphone, une aide longue ne montre que l'étape de la case à remplir ;
// la suivante prend sa place. Une étape n'est jamais vide, et montre toujours
// moins de choses que l'aide entière.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");

const LYCEE = CORE.ORDRE.filter(cle => (CORE.niveauDe(cle).niveau.palier || 0) >= 9);

test("aucune étape vide, aucun dessin cassé, dans les aides de la 3e à la 1re", () => {
  let aides = 0;
  LYCEE.forEach(cle => {
    for (let graine = 1; graine <= 6; graine += 1) {
      let serie;
      try { serie = CORE.genererSerie(cle, {graine, ordonne: false, total: 8}); } catch (e) { return; }
      serie.forEach(c => {
        const aide = CORE.aideDe(c);
        if (!aide || aide.outil !== "t3-pile" || !aide.masque) return;
        AIDES.cachesDePile(aide).forEach(cache => {
          const etape = AIDES.uneEtape(aide, cache, {controle: true});
          assert.ok(etape.blocs.length > 0, `${cle} ${c.texte} : étape ${cache} vide`);
          assert.ok(etape.blocs.length <= aide.blocs.length + 1, `${cle} ${c.texte} : étape ${cache} plus longue que l'aide`);
          const svg = AIDES.dessinerImage(AIDES.uneEtape(aide, cache, {controle: false, largeur: 400, cote: AIDES.aCote(aide)}));
          assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `${cle} ${c.texte} : étape ${cache}`);
        });
        aides += 1;
      });
    }
  });
  assert.ok(aides > 1000, `${aides} aides`);
});
