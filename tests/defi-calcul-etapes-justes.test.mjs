import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

// 23/12/2026 (relecture Codex, étoile par étoile) : « 265 − 91 = □ − 93 »
// demandait « 265 − 2 = □ » et attendait 267. Chaque étape de calcul que
// l'élève complète est donc recalculée ici, pour toutes les étoiles ; et la
// consigne du boulier est comparée aux perles à pousser.
const require = createRequire(import.meta.url);
const C = require("../outils/calcul_mental/defi_calcul_core.js");
const ETOILES = C.carte().ordre;

// Un côté d'égalité : nombres, + − × ÷ et parenthèses ; sinon null.
function valeur(texte) {
  const t = texte.replace(/[\s\u00a0\u202f]/g, "").replace(/(\d+)\/(\d+)/g, "($1/$2)").replace(/−/g, "-").replace(/×/g, "*").replace(/[÷:]/g, "/").replace(/,/g, ".");
  if (!/^[\d.+\-*/()]+$/.test(t) || !/\d/.test(t)) return null;
  // (« 7 2/3 », « 3(4) » : pas un calcul écrit en entier.)
  if (/\d\(|\)\d|\)\(/.test(t) || /\d\s+\d/.test(texte.replace(/(\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, "$1"))) return null;
  try { const v = Function(`"use strict"; return (${t.replace(/--/g, "- -")});`)(); return Number.isFinite(v) ? v : null; } catch (_) { return null; }
}
// Vrai, faux, ou null (une étape qui n'est pas un calcul de nombres).
function juste(texte, reponse) {
  if ((texte.match(/□/g) || []).length !== 1 || !Number.isFinite(Number(reponse))) return null;
  // (« (−3) × 6 = −□ » : le signe est déjà écrit, l'élève tape 18.)
  if (Number(reponse) < 0 && /−□/.test(texte)) reponse = -reponse;
  const complet = texte.replace("□", Number(reponse) < 0 ? `(${reponse})` : String(reponse));
  if (/e/.test(String(reponse))) return null;
  const cotes = complet.split("=").map(valeur);
  if (cotes.length < 2 || cotes.some(v => v === null)) return null;
  return cotes.every(v => Math.abs(v - cotes[0]) < 1e-9 * Math.max(1, Math.abs(v)));
}

test("le contrôle voit bien une étape fausse", () => {
  assert.equal(juste("265 − 2 = □", 267), false);
  assert.equal(juste("265 + 2 = □", 267), true);
  assert.equal(juste("1 000 − □ = 0,5 × 10", 995), true);
  assert.equal(juste("𝑥 + 2 = □", 5), null);
});

test("chaque étape à compléter est juste, sur toutes les étoiles", () => {
  const fausses = new Set();
  let vues = 0;
  for (const cle of ETOILES) for (const graine of [1, 2, 3]) {
    for (const calcul of C.casDApprendre(cle, {graine}).flatMap(cas => cas.calculs)) {
      const suites = [C.pasAPasDe(calcul), C.dessinAEtapesDe(calcul), ...C.autresFaconsDe(calcul).map(f => C.etapesDeFacon(calcul, C.imageDeFacon(calcul, f)))];
      for (const {texte, reponse} of suites.filter(Boolean).flatMap(s => s.etapes)) {
        const ok = juste(texte, reponse);
        if (ok === null) continue;
        vues += 1;
        if (!ok) fausses.add(`${cle}, ${calcul.texte} : ${texte} → ${reponse}`);
      }
    }
  }
  assert.deepEqual([...fausses].slice(0, 10), []);
  assert.ok(vues > 5000, `étapes recalculées : ${vues}`);
});

test("C3-3 : une différence ajoute des deux côtés, une somme retire", () => {
  const vus = new Set();
  for (let graine = 1; graine <= 5; graine += 1) for (const calcul of C.casDApprendre("C3-3", {graine}).flatMap(cas => cas.calculs)) {
    const suite = C.pasAPasDe(calcul);
    if (!suite) continue;
    assert.equal(juste(suite.etapes[1].texte, suite.etapes[1].reponse), true, calcul.texte);
    assert.equal(suite.etapes[1].reponse, calcul.reponse);
    vus.add(calcul.forme);
  }
  assert.deepEqual([...vus].sort(), ["egalite-difference-grande", "egalite-somme-grande"]);
});

test("boulier : « Finis la rangée » seulement si le geste la finit ; sinon le total à avoir", () => {
  let totaux = 0;
  for (const cle of ETOILES) for (const graine of [1, 2, 3]) for (const calcul of C.casDApprendre(cle, {graine}).flatMap(cas => cas.calculs)) {
    const m = C.manipulationDe(calcul);
    if (!m || m.outil !== "perles" || !m.consigne) continue;
    if (/^Finis la rangée/.test(m.consigne)) assert.equal((m.depart + m.gestes[0]) % 10, 0, `${cle}, ${calcul.texte} : ${m.consigne}`);
    const total = /pour avoir (\d+) perles/.exec(m.consigne);
    if (total) { totaux += 1; assert.equal(m.depart + m.gestes.reduce((s, x) => s + x, 0), Number(total[1]), calcul.texte); }
  }
  assert.ok(totaux > 20);
});
