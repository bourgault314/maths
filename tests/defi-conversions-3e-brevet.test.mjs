// Défi conversions — les trois étoiles de 3e (06/12/2026), « Problèmes de
// brevet » : la conversion cachée dans un problème en deux étapes.
//   - trois étoiles de 3e sur l'étape Q9, dans la ceinture noire, à la
//     suite de « Masses volumiques, prix, pouces » ;
//   - chaque « Je tente » pose toutes ses sortes, avec des nombres de tête ;
//   - les séries de l'étape Q9 (« À toi », « Je valide », l'exerciseur) et
//     les étoiles Q9, Q9b et Q9f ne reçoivent jamais ces questions ;
//   - « Heures et minutes » et « Combien de temps entre deux heures ? »
//     sont du CE2 (programme du cycle 2 de 2025).
//   node --test tests/defi-conversions-3e-brevet.test.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const C = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");
const P = require("../outils/conversions/defi_conversions_parcours.js");

const BREVET = ["Q9c", "Q9d", "Q9e"];
const idsDe = e => [...e.sortes.flat(), ...e.rares];
const nombre = t => Number(String(t).replace(/[^\d,]/g, "").replace(",", "."));

test("la carte : trois étoiles de 3e, ceinture noire, à la suite dans la ligne des problèmes", () => {
  BREVET.forEach((code, i) => {
    const e = C.etoile(code);
    assert.equal(e.etape, "Q9");
    assert.equal(e.classe, "3e", code);
    assert.equal(e.palier, 6, code);
    assert.equal(e.famille, "problemes", code);
    assert.equal(e.rang, 60 + i, code);
    assert.match(e.nom, /^Problèmes de brevet/);
    assert.ok(e.nomCourt.length <= 32, `${code} : le nom court tient dans le bandeau (${e.nomCourt.length})`);
    assert.deepEqual(e.montre, [], `${code} : pas de « On te montre », un exemple déjà fait par sorte`);
    assert.ok(e.retenir && e.retenir.split("\n").length === 4, `${code} : son « À retenir »`);
    assert.equal(idsDe(e).length, 4, `${code} : trois sortes et un cas rare`);
    assert.ok(P.MOTIF_ETOILE.test(code) && P.RANG[code] === e.rang, `${code} : connue du moteur`);
  });
  const ligne = C.lignesDuPalier(6).find(l => l.code === "problemes").etoiles.map(e => e.code);
  assert.deepEqual(ligne, ["Q9", "Q9b", "Q9c", "Q9d", "Q9e"]);
  assert.deepEqual(BREVET.map(c => C.etoile(c).questions), [8, 7, 7], "« Je tente » : 8, 7 et 7 questions");
  assert.equal(C.etoile("Q9").classe, "4e");
});

test("« Je tente » : toutes les sortes, des questions différentes, des réponses de tête", () => {
  const toutes = new Map();
  BREVET.forEach(code => {
    const e = C.etoile(code);
    for (let g = 1; g <= 120; g += 1) {
      const t = G.tente(code, {graine: g * 7919});
      const ou = `${code} graine ${g}`;
      assert.equal(t.length, e.questions, ou);
      const vues = new Set(t.map(q => G.sorte(q).id));
      idsDe(e).forEach(id => assert.ok(vues.has(id), `${ou} : la sorte ${id}`));
      assert.equal(new Set(t.map(q => q.cle)).size, t.length, `${ou} : pas de doublon`);
      t.forEach(q => {
        assert.equal(q.code, "Q9", ou);
        assert.equal(q.etoile, code, ou);
        toutes.set(q.cle, q);
      });
    }
  });
  assert.ok(toutes.size >= 110, `${toutes.size} questions différentes`);
  toutes.forEach(q => {
    // Trois lignes au plus au petit téléphone, une étiquette courte devant la case.
    assert.ok(q.texte.length <= 82, `${q.texte.length} signes : ${q.texte}`);
    if (q.forme === "qcm") {
      assert.equal(q.choix.length, 3, q.texte);
      assert.equal(G.verifier(q, q.bon).juste, true, q.texte);
      return;
    }
    assert.ok((q.morceaux.avant || "").length <= 12, `l'étiquette devant la case : ${q.morceaux.avant}`);
    assert.equal(G.verifier(q, String(q.reponse)).juste, true, q.texte);
    // Un nombre de tête : trois chiffres non nuls au plus.
    assert.ok(String(q.reponse).replace(/[^1-9]/g, "").length <= 3, `${q.texte} → ${q.reponse}`);
    // Recopier un nombre de l'énoncé ne donne jamais la réponse.
    const enonce = (q.morceaux.enonce.match(/\d[\d\s  ]*(?:,\d+)?/g) || []).map(nombre);
    assert.ok(!enonce.includes(nombre(q.reponse)), `la réponse est dans l'énoncé : ${q.texte}`);
    // La conversion oubliée est une erreur prévue quand elle donne un nombre.
    assert.ok(Array.isArray(q.fautesQ9), q.texte);
  });
});

test("« Qui est le plus rapide ? » : les trois choix gagnent chacun, la réponse suit les nombres", () => {
  const gagnants = {};
  for (let g = 1; g <= 300; g += 1) {
    G.tente("Q9c", {graine: g}).filter(q => G.sorte(q).id === "b-rapide").forEach(q => {
      const {m, s, kmh} = q.donnees;
      const v = (m / s) * 3.6;
      const attendu = Math.abs(v - kmh) < 1e-9 ? "La même vitesse" : null;
      if (attendu) assert.equal(q.reponse, attendu, q.texte);
      else assert.notEqual(q.reponse, "La même vitesse", q.texte);
      const place = q.choix.indexOf(q.reponse) === 2 ? "egal" : q.texte.indexOf(q.reponse) < 5 ? "premier" : "second";
      gagnants[place] = (gagnants[place] || 0) + 1;
    });
  }
  const total = Object.values(gagnants).reduce((a, b) => a + b, 0);
  ["premier", "second", "egal"].forEach(k => assert.ok(gagnants[k] / total >= 0.15, `${k} : ${gagnants[k]} sur ${total}`));
});

test("les séries de l'étape et les étoiles Q9, Q9b, Q9f ne reçoivent jamais une question de brevet", () => {
  assert.ok(G.sortes("Q9").every(s => !s.id.startsWith("b-")), "les sortes de l'étape");
  assert.equal(G.sortes("Q9", {toutes: true}).filter(s => s.id.startsWith("b-")).length, 12);
  for (let g = 1; g <= 40; g += 1) {
    ["valide", "entraine", "retour", "test"].forEach(usage => G.serie("Q9", {usage, graine: g * 101}).forEach(q => assert.ok(!G.sorte(q).id.startsWith("b-"), `${usage} : ${q.texte}`)));
    G.serie("Q9", {usage: "exerciseur", nombre: 12, graine: g * 101}).forEach(q => assert.ok(!G.sorte(q).id.startsWith("b-"), `exerciseur : ${q.texte}`));
    ["Q9", "Q9b", "Q9f"].forEach(code => G.tente(code, {graine: g * 101}).forEach(q => assert.ok(!G.sorte(q).id.startsWith("b-"), `${code} : ${q.texte}`)));
  }
});

test("un retour, un retour complet et un exemple pour chaque sorte", () => {
  BREVET.forEach(code => {
    const e = C.etoile(code);
    const vues = new Set();
    for (let n = 0; n < 12; n += 1) {
      const r = G.retour(code, {numero: n, graine: 5});
      assert.equal(r.length, 1, `${code} retour ${n}`);
      vues.add(G.sorte(r[0]).id);
    }
    idsDe(e).forEach(id => assert.ok(vues.has(id), `${code} : la sorte ${id} revient`));
    const complet = G.retour(code, {numero: 0, graine: 5, complet: true});
    assert.deepEqual(complet.map(q => G.sorte(q).id).sort(), idsDe(e).slice().sort(), `${code} : le retour complet`);
    idsDe(e).forEach(id => {
      const x = G.exemple("Q9", id, {graine: 9});
      assert.ok(x && G.sorte(x).id === id, `${code} : un exemple de ${id}`);
    });
  });
});

test("cycle 2 : « Heures et minutes » et « Combien de temps entre deux heures ? » sont du CE2", () => {
  assert.equal(C.etoile("D1").classe, "CE2");
  assert.equal(C.etoile("D7").classe, "CE2");
  assert.equal(C.etoile("D2").classe, "CE1", "la demi-heure et le quart d'heure restent au CE1");
});
