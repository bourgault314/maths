// Défi conversions — UNE BOÎTE PAR FAIT (choix de Gwenaël du 06/12/2026).
// Une étoile à savoir par cœur range chacun de ses faits (un repère, le nom
// d'une unité, une relation, un préfixe) dans sa propre boîte : un fait su
// monte, un fait raté retombe en boîte 1 et revient demain ; l'étoile ne
// part plus. Les étoiles de méthode gardent une boîte par étoile.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const C = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");
const P = require("../outils/conversions/defi_conversions_parcours.js");
const E = P.E;
const J = "2026-12-07";
const jour = n => P.ajouterJours(J, n);

// Le nombre de faits de chaque étoile par cœur, écrit à part.
const FAITS = {R1: 21, P1: 10, R3: 15, R4: 9, R5: 7, P2: 23, P3: 17, P4: 25, R8: 7, R10: 5};

test("les faits de chaque étoile par cœur : une liste fixe, une question pour chacun", () => {
  const coeur = C.ETOILES.filter(e => e.parCoeur);
  assert.deepEqual(coeur.map(e => e.code).sort(), Object.keys(FAITS).sort());
  C.ETOILES.filter(e => !e.parCoeur).forEach(e => assert.deepEqual(G.faitsEtoile(e.code), [], e.code));
  coeur.forEach(e => {
    const faits = G.faitsEtoile(e.code);
    assert.equal(faits.length, FAITS[e.code], `${e.code} : ${faits.join(" ")}`);
    assert.deepEqual(G.faitsEtoile(e.code), faits, `${e.code} : la même liste à chaque appel`);
    assert.equal(new Set(faits).size, faits.length);
    assert.ok(faits.length <= 40);
    faits.forEach(f => assert.match(f, /^[a-z]:[^\s"\\]{1,32}$/, `${e.code} : ${f}`));
    for (let g = 1; g <= 12; g += 1) {
      const posees = [];
      faits.forEach(f => {
        const q = G.questionDuFait(e.code, f, {graine: g * 977, exclure: posees});
        assert.ok(q, `${e.code} ${f} : pas de question`);
        assert.equal(q.etoile, e.code);
        assert.equal(q.fait, f);
        if (f.startsWith("s:")) assert.equal(q.sorteEtoile, f.slice(2), `${e.code} ${f}`);
        else assert.ok(G.faitsDe(q).includes(f), `${e.code} ${f} : « ${q.texte} » ne le demande pas`);
        posees.push(q.cle, q.cleBase || q.cle);
      });
    }
  });
  assert.equal(G.questionDuFait("P1", "u:xx-yy"), null);
  assert.equal(G.questionDuFait("ZZ", "u:cm-m"), null);
});

test("le gain : chaque fait entre dans la boîte de l'étoile ; au-delà de `parJour`, par paquets d'un jour", () => {
  const faits = G.faitsEtoile("R1");
  const p = P.gagner(P.creer(), "R1", J, {parTente: true, faits, parJour: 10}).parcours;
  assert.deepEqual(Object.keys(p.faits.R1).sort(), faits.slice().sort());
  faits.forEach((f, i) => assert.deepEqual(p.faits.R1[f], [2, jour(1 + Math.floor(i / 10)), J], f));
  // Les repères d'abord, leurs noms le lendemain.
  assert.ok(faits.slice(0, 10).every(f => !f.endsWith(":nom")));
  assert.deepEqual([p.etoiles.R1[E.boite], p.etoiles.R1[E.echeance]], [2, jour(1)]);
  assert.equal(P.paquetDuJour(p, J).total, 0);
  assert.deepEqual(P.paquetDuJour(p, jour(1)).paquet[0].faits, faits.slice(0, 10).sort());
  assert.equal(P.paquetDuJour(p, jour(2)).paquet[0].faits.length, 20);
  // Une étoile de méthode n'a pas de faits.
  const q = P.gagner(P.creer(), "C1", J, {parTente: true, faits: G.faitsEtoile("C1")}).parcours;
  assert.deepEqual(q.faits, {});
  assert.equal(P.paquetDuJour(q, jour(1)).paquet[0].faits, null);
});

test("un fait su monte d'une boîte, un fait raté retombe en boîte 1 ; l'étoile reste, sa boîte est celle de son fait le plus bas", () => {
  const faits = G.faitsEtoile("P1");
  let p = P.gagner(P.creer(), "P1", J, {parTente: true, faits, parJour: 10}).parcours;
  const [a, b] = faits;
  p = P.noterFait(p, "P1", a, true, jour(1));
  assert.deepEqual(p.faits.P1[a], [3, jour(4), jour(1)]);
  assert.deepEqual([p.etoiles.P1[E.boite], p.etoiles.P1[E.echeance]], [2, jour(1)], "les autres faits sont encore dus");
  p = P.noterFait(p, "P1", b, false, jour(1));
  assert.deepEqual(p.faits.P1[b], [1, jour(2), jour(1)]);
  faits.slice(2).forEach(f => { p = P.noterFait(p, "P1", f, true, jour(1)); });
  assert.deepEqual([p.etoiles.P1[E.boite], p.etoiles.P1[E.echeance], p.etoiles.P1[E.perdue]], [1, jour(2), 0], "l'étoile reste tenue");
  assert.equal(P.estTenue(p, "P1"), true);
  assert.deepEqual(P.paquetDuJour(p, jour(1)).total, 0);
  assert.deepEqual(P.paquetDuJour(p, jour(2)).paquet[0].faits, [b]);
  // Le fait raté, su le lendemain : boîte 2 ; l'étoile suit.
  p = P.noterFait(p, "P1", b, true, jour(2));
  assert.deepEqual(p.faits.P1[b], [2, jour(3), jour(2)]);
  assert.deepEqual([p.etoiles.P1[E.boite], p.etoiles.P1[E.echeance]], [2, jour(3)]);
  // La dernière boîte : elle y reste, tous les 60 jours.
  let d = 3;
  for (let i = 0; i < 12; i += 1) { d += 70; p = P.noterFait(p, "P1", b, true, jour(d)); }
  assert.deepEqual(p.faits.P1[b].slice(0, 2), [7, jour(d + 60)]);
  // Un fait inconnu, une étoile sans faits, `noterRetour` sur une étoile par cœur : rien.
  assert.deepEqual(P.noterFait(p, "P1", "u:xx-yy", true, jour(d)), p);
  assert.deepEqual(P.noterRetour(p, "P1", "perdue", jour(d)), p, "une étoile par cœur ne part pas");
  assert.deepEqual(P.faitsDeLEtoile(p, "P1").length, 10);
  assert.deepEqual(P.faitsDeLEtoile(p, "C1"), []);
});

test("les faits : remis d'accord avec la liste du jour (étoile d'avant, fait ajouté, fait retiré)", () => {
  // Une étoile gagnée avant les boîtes par fait : ses faits prennent sa boîte.
  let p = P.gagner(P.creer(), "P1", J, {parTente: true}).parcours;
  p = P.noterRetour(p, "P1", "juste", jour(1));
  const faits = G.faitsEtoile("P1");
  let q = P.completerFaits(p, "P1", faits, jour(2));
  faits.forEach(f => assert.deepEqual(q.faits.P1[f], [3, jour(4), jour(1)], f));
  assert.deepEqual(q.etoiles.P1, p.etoiles.P1);
  assert.deepEqual(P.completerFaits(q, "P1", faits, jour(3)), q, "rien ne change la deuxième fois");
  // Un fait en plus, un fait en moins.
  q = P.noterFait(q, "P1", faits[0], true, jour(4));
  const r = P.completerFaits(q, "P1", faits.slice(0, 9).concat("u:neuf-m"), jour(5));
  assert.equal(Object.keys(r.faits.P1).length, 10);
  assert.equal(r.faits.P1[faits[9]], undefined);
  assert.deepEqual(r.faits.P1[faits[0]], q.faits.P1[faits[0]]);
  assert.ok(r.faits.P1["u:neuf-m"]);
  // Une étoile pas tenue : rien.
  assert.deepEqual(P.completerFaits(P.creer(), "P1", faits, J), P.creer());
});

test("les faits : une donnée abîmée est nettoyée, la fusion est la même dans les deux sens", () => {
  const faits = G.faitsEtoile("P1");
  const base = P.gagner(P.creer(), "P1", J, {parTente: true, faits, parJour: 10}).parcours;
  const abime = JSON.parse(JSON.stringify(base));
  abime.faits.P1["pas un fait"] = [2, jour(1), J];
  abime.faits.P1[faits[0]] = [99, "demain", null];
  abime.faits.P1[faits[1]] = [0, jour(1), "x"];
  abime.faits.C1 = {"u:cm-m": [2, jour(1), J]};
  const n = P.normaliser(abime);
  assert.equal(n.faits.P1["pas un fait"], undefined);
  assert.equal(n.faits.P1[faits[0]], undefined, "sans échéance valable, le fait s'en va (il reviendra par `completerFaits`)");
  assert.deepEqual(n.faits.P1[faits[1]], [1, jour(1), null]);
  assert.equal(n.faits.C1, undefined, "pas de faits pour une étoile qui n'est pas tenue");
  assert.deepEqual(P.normaliser(n), n);
  // Deux appareils : le geste le plus récent gagne, fait par fait.
  let a = P.noterFait(base, "P1", faits[0], true, jour(1));
  a = P.noterFait(a, "P1", faits[1], false, jour(1));
  let b = P.noterFait(base, "P1", faits[1], true, jour(2));
  b = P.noterFait(b, "P1", faits[2], false, jour(1));
  const f = P.fusionner(a, b);
  assert.deepEqual(P.fusionner(b, a), f);
  assert.deepEqual(P.fusionner(f, a), f);
  assert.deepEqual(P.fusionner(f, b), f);
  assert.deepEqual(f.faits.P1[faits[0]], [3, jour(4), jour(1)]);
  assert.deepEqual(f.faits.P1[faits[1]], [3, jour(5), jour(2)]);
  assert.deepEqual(f.faits.P1[faits[2]], [1, jour(2), jour(1)]);
  assert.deepEqual([f.etoiles.P1[E.boite], f.etoiles.P1[E.echeance]], [1, jour(1)]);
  // Le même jour : la boîte la plus basse.
  const haut = P.noterFait(base, "P1", faits[3], true, jour(1));
  const bas = P.noterFait(base, "P1", faits[3], false, jour(1));
  assert.deepEqual(P.fusionner(haut, bas).faits.P1[faits[3]], [1, jour(2), jour(1)]);
  assert.deepEqual(P.fusionner(bas, haut), P.fusionner(haut, bas));
  // Une étoile partie puis effacée : ses faits partent avec elle.
  assert.deepEqual(P.fusionner(base, P.creer()).faits.P1, base.faits.P1);
});
