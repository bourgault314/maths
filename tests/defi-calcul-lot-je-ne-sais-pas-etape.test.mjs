// Lot « Je ne sais pas, l'étape seule » (14/12/2026 ; choix de Gwenaël sur
// la carte de décision du 14/12) : au milieu d'une aide à étapes (« Avec le
// dessin »), « Je ne sais pas » ne donne plus tout le calcul, seulement
// l'étape où l'élève bloque : elle s'écrit sans vert (comme après deux
// fautes), puis la question suivante arrive. À la dernière étape (le calcul
// lui-même), la correction, comme avant.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";

const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const PAGE = lire("../outils/calcul_mental/defi_calcul_modules.html");

test("la page : « Je ne sais pas » au milieu des étapes donne l'étape seule", () => {
  assert.match(PAGE, /function donnerEtapeQuestion\(question\) \{/);
  assert.match(PAGE, /if \(!\(question\.etape < etapes\.length - 1\)\) return false;\s*state\.answer = "";\s*state\.effacerAuProchain = false;\s*avancerEtapeQuestion\(question, false\);\s*return true;/);
  // Juste après une étape faite ou ratée deux fois, le même chemin.
  assert.match(PAGE, /avancerEtapeQuestion\(question, juste\);\s*return true;/);
  assert.match(PAGE, /function avancerEtapeQuestion\(question, juste\) \{/);
  // Dans repondreSerie : avant la correction du calcul entier.
  // (Lot « une autre aide », 18/12/2026 : « Aide suivante » passe l'étape
  // seule — l'autre aide tout de suite.)
  const i = PAGE.indexOf("if (passe && question.dessinEtapes && !question.aideSuivante && donnerEtapeQuestion(question)) return;");
  const j = PAGE.indexOf("const valeur = passe ? null : CORE.lireReponseDe(question.calcul, state.answer);");
  assert.ok(i > 0 && j > i, "l'étape donnée passe avant la correction");
  // « Montre-moi » des cas (pas « Avec le dessin ») ne change pas.
  assert.match(PAGE, /if \(passe && !state\.waitingForContinue && enCas && enCas\.role !== "dessin" && !estTemps\(state\.serie\)\) \{ if \(state\.serie\.points\) toucherOnglet\(aideProche\(state\.serie, enCas\.calcul\)\); else montreMoi\(state\.serie\); return; \}/);
});
