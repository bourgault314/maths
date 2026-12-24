// La liste de J'apprends : sa flèche « Revenir à la carte » se voit. (Cachée
// du temps de l'étoile d'essai du 23/12/2026, qui n'avait pas de carte.)
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const css = readFileSync(new URL("../outils/calcul_mental/defi_calcul.css", import.meta.url), "utf8");

test("aucune règle ne cache la flèche sur la liste de J'apprends", () => {
  const regles = css.match(/[^{}]*\.jap-liste[^{}]*#game-menu[^{}]*\{[^}]*\}/g) || [];
  assert.deepEqual(regles.filter(regle => /visibility: hidden|display: none/.test(regle)), []);
});
