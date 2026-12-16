import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

/* ÉquaSplat, 16/12/2026 (vu par un élève au téléphone) : en petits jetons, regrouper les jetons
   un à un écrit « 3𝑥 = 2 + 4 », « 3 + 3 »… puis revient à « 3𝑥 = 6 », la ligne de départ.
   L'équation s'affichait deux fois. La ligne revenue à la précédente est retirée. */

const html = await readFile(new URL("../outils/equasplat.html", import.meta.url), "utf8");

function source(nom){
  const debut = html.indexOf(`  function ${nom}(`);
  assert.notEqual(debut, -1, `la fonction ${nom} doit exister`);
  let i = html.indexOf("{", html.indexOf(")", debut)), prof = 0;
  for(; i < html.length; i++){
    if(html[i] === "{") prof++;
    else if(html[i] === "}" && --prof === 0) break;
  }
  return html.slice(debut, i + 1);
}

function contexte(state){
  const ctx = vm.createContext({ state, ecrite: "" });
  vm.runInContext(`
    function currentEquationString(){ return ecrite; }
    ${source("recordEquationStep")}
    ${source("updateCurrentEquationStep")}
    ${source("recordSimplifyStep")}
  `, ctx);
  return ctx;
}

test("regrouper jusqu'à retrouver l'équation de départ ne la double pas", () => {
  const state = { steps: ["3𝑥 = 6"], stepOps: [] };
  const ctx = contexte(state);
  for(const ligne of ["3𝑥 = 2 + 4", "3𝑥 = 3 + 3", "3𝑥 = 5 + 1"]){
    ctx.ecrite = ligne;
    ctx.recordSimplifyStep();
  }
  assert.deepEqual([...state.steps], ["3𝑥 = 6", "3𝑥 = 5 + 1"]);
  ctx.ecrite = "3𝑥 = 6";
  ctx.recordSimplifyStep();
  assert.deepEqual([...state.steps], ["3𝑥 = 6"]);
  assert.equal(state.stepOps.length, 0);
});

test("une ligne égale à la précédente reste quand une opération les sépare", () => {
  const op = { type: "bothSides", label: "− 0" };
  const state = { steps: ["𝑥 + 2 = 5", "𝑥 = 3"], stepOps: [op] };
  const ctx = contexte(state);
  ctx.ecrite = "𝑥 + 2 = 5";
  ctx.updateCurrentEquationStep();
  assert.equal(state.steps.length, 2);
  assert.equal(state.stepOps.length, 1);
});

test("plus loin dans l'historique, seule la dernière ligne de simplification part", () => {
  const op = { type: "bothSides", label: "− 2" };
  const state = { steps: ["𝑥 + 2 = 5", "𝑥 = 3", "𝑥 = 1 + 2"], stepOps: [op, null] };
  const ctx = contexte(state);
  ctx.ecrite = "𝑥 = 3";
  ctx.updateCurrentEquationStep();
  assert.deepEqual([...state.steps], ["𝑥 + 2 = 5", "𝑥 = 3"]);
  assert.equal(state.stepOps.length, 1);
  assert.equal(state.stepOps[0], op);
});
