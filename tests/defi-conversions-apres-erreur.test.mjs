// Après une erreur (24/12/2026) : la raison de l'erreur, la deuxième chance
// (« Pas encore »), la place des « À retenir » de Gwenaël.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
const require = createRequire(import.meta.url);
const C = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");
const R = require("../outils/conversions/defi_conversions_retenir.js");
const html = fs.readFileSync(new URL("../outils/conversions/defi_conversions.html", import.meta.url), "utf8");
const plat = t => String(t).replace(/[\s  ]/g, "");

test("« À retenir » : un texte écrit par Gwenaël passe devant celui de la carte", () => {
  for (const [code, texte] of Object.entries(R)) {
    assert.ok(C.etoile(code), `${code} : pas une étoile`);
    assert.ok(typeof texte === "string" && texte.trim(), `${code} : un texte`);
  }
  assert.match(html, /defi_conversions_retenir\.js\?v=/);
  assert.equal((html.match(/RETENIR\[[^\]]+\] \|\| /g) || []).length, 2, "la fin de la leçon et Mon carnet");
});

test("deuxième chance : la phrase n'écrit jamais la réponse, jamais pour un choix", () => {
  let dites = 0;
  for (const {code} of C.ETOILES) for (let g = 1; g <= 12; g += 1) for (const q of G.tente(code, {graine: g})) {
    if (q.choix) { assert.equal(G.aideSansReponse(q, "Compare."), null); continue; }
    if (!["nombre", "phrase"].includes(q.forme)) continue;
    const r = Number(q.reponse.replace(",", "."));
    for (const x of [r * 10, r / 10, r * 100, r + 1]) {
      const v = G.verifier(q, String(Number(x.toFixed(3))).replace(".", ","));
      if (v.juste) continue;
      const aide = G.aideSansReponse(q, v.retour);
      if (!aide) continue;
      dites += 1;
      const nombres = (aide.match(/\d[\d\s  ]*(?:,\d+)?/g) || []).map(plat);
      assert.ok(!nombres.includes(plat(q.reponse)), `${code} « ${q.texte} » : ${aide}`);
    }
  }
  assert.ok(dites > 2000, `${dites} phrases`);
});

test("les raisons communes : vraies, et sans « zéro de trop » sur un nombre à virgule", () => {
  for (const {code} of C.ETOILES) for (let g = 1; g <= 12; g += 1) for (const q of G.tente(code, {graine: g})) {
    if (q.forme !== "nombre" || !/,/.test(q.reponse)) continue;
    const r = Number(q.reponse.replace(",", "."));
    const v = G.verifier(q, String(Number((r / 10).toFixed(3))).replace(".", ","));
    if (v.retour) assert.ok(!/^(Un|Deux) zéros? de (trop|moins)( :|\.)/.test(v.retour), `${q.texte} : ${v.retour}`);
  }
  const baleine = G.tente("R6", {graine: 1}).find(q => q.donnees.sorte === "choix");
  baleine.choix.forEach((_, i) => { if (i !== baleine.bon) assert.match(G.verifier(baleine, i).retour, /c'est trop (grand|petit|lourd|léger)\.$/); });
  const h = Array.from({length: 20}, (_, g) => G.tente("D1", {graine: g + 1})).flat().find(q => q.forme === "nombre" && q.heure.h > 1 && q.heure.m);
  assert.match(G.verifier(h, String(h.heure.h * 60)).retour, /^N'oublie pas les/);
  assert.match(G.verifier(h, String(h.heure.h * 100 + h.heure.m)).retour, /60.min, pas 100/);
});

test("la fin de « Je tente » garde la raison de l'erreur et ouvre la correction", () => {
  assert.equal((html.match(/retour: v\.retour \|\| null\}\)/g) || []).length, 2);
  assert.match(html, /function voirErreur\(/);
});
