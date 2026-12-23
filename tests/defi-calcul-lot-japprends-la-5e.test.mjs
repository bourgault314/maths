// Lot « revue des J'apprends, la 5e » (17/12/2026 ; planches J3a et J3b) : comme pour
// la 4e (#1476) et la 3e, le calcul que montre la leçon (« On te montre »)
// ne compte plus comme déjà fait : J'apprends passe aussi par son cas, une
// fois, seul. Rien n'est enlevé ; Je tente ne change pas.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const ETOILES = CORE.carte().lignes.filter(l => l.etage === 7).flatMap(l => l.cles);

test("la 5e : chaque axe de la leçon est fait seul dans un cas de J'apprends", () => {
  assert.ok(ETOILES.length > 0);
  for (const cle of ETOILES) {
    const apprends = CORE.niveauDe(cle).niveau.apprends;
    const lecon = apprends && apprends.calculs ? apprends.calculs.montre : null;
    if (!lecon || CORE.faitDeTentative(cle, lecon)) continue;
    const cible = new Set(CORE.cibleTentative(cle).axes || []);
    const axesLecon = CORE.axesTentative(cle, lecon).filter(axe => cible.has(axe));
    for (let g = 1; g <= 6; g += 1) {
      const cas = CORE.casDApprendre(cle, {graine: g, exclure: apprends.textes || []});
      const faits = new Set(cas.flatMap(c => c.axes));
      axesLecon.forEach(axe => assert.ok(faits.has(axe), `${cle} graine ${g} : « ${axe} » (leçon ${lecon.texte}) jamais à faire`));
      cas.forEach(c => assert.ok(!c.calculs.some(x => (apprends.textes || []).includes(x.texte)), `${cle} : la leçon reprise`));
      assert.ok(cas.length <= (cle === "N1-3" ? 12 : 11), // (lot « les étoiles qui manquent » : 1 et 1/2 comme repères)
        `${cle} graine ${g} : ${cas.length} cas`);
    }
  }
});
