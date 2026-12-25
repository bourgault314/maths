// Défi conversions, « J'apprends » type par type (24/12/2026).
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const charger = createRequire(import.meta.url);
const G = charger("../outils/conversions/conversions_generateurs.js");
const CARTE = charger("../outils/conversions/conversions_carte.js");
const P = charger("../outils/conversions/defi_conversions_parcours.js");
const T = charger("../outils/conversions/conversions_types.js");
const html = readFileSync(new URL("../outils/conversions/defi_conversions.html", import.meta.url), "utf8");
const AVEC = CARTE.ORDRE_ETOILES.filter(c => T.types(c).length);

test("54 étoiles, 156 types, quatre au plus ; les dix par cœur n'en ont pas", () => {
  assert.equal(AVEC.length, 54);
  assert.equal(AVEC.reduce((n, c) => n + T.types(c).length, 0), 156);
  assert.deepEqual(CARTE.ORDRE_ETOILES.filter(c => !T.types(c).length).sort(), [...P.TYPES.sans].sort());
  assert.deepEqual(Object.keys(T.TYPES).filter(c => !CARTE.etoile(c)), []);
  AVEC.forEach(c => {
    const types = T.types(c);
    assert.ok(types.length <= P.TYPES.nombre, c);
    types.forEach(t => {
      assert.ok(t.exemple && t.exemple.length <= 42, `${c}.${t.n} ${t.exemple}`);
      assert.ok(t.nom ? t.nom.length <= 32 : types.length === 1, `${c}.${t.n} ${t.nom}`);
    });
    assert.equal(new Set(types.map(t => t.nom)).size, types.length, c);
  });
});

// Q3.1, Q9.2 et G1.1 manquent dans quelques tirages sur cent : le type garde
// alors sa marque.
const PARFOIS_ABSENTS = new Set(["Q3.1", "Q9.2", "G1.1"]);

test("« Je tente » : chaque question a son type, et chaque type est posé", () => {
  AVEC.forEach(code => {
    const types = T.types(code);
    for (let g = 1; g <= 30; g += 1) {
      const posees = G.tente(code, {graine: g * 7919}).map(q => T.typeDe(code, q));
      assert.ok(!posees.includes(0), `${code} graine ${g} : une question sans type`);
      types.filter(t => !PARFOIS_ABSENTS.has(`${code}.${t.n}`)).forEach(t => assert.ok(posees.includes(t.n), `${code} graine ${g} : pas de « ${t.nom} »`));
      assert.equal(posees.length, CARTE.etoile(code).questions, `${code} : le nombre de questions ne change pas`);
    }
  });
});

test("s'entraîner sur un type : ses questions seulement, une facile avec l'aide, assez pour finir", () => {
  AVEC.forEach(code => T.types(code).forEach(t => {
    const l = T.leconType(code, t.n, {graine: 31});
    assert.ok(l.seules >= 2 && l.seules <= (T.types(code).length === 1 ? 6 : 4), `${code}.${t.n}`);
    assert.ok(l.questions.length > l.seules, `${code}.${t.n} : ${l.questions.length} questions`);
    l.questions.forEach(q => { assert.equal(T.typeDe(code, q), t.n, `${code}.${t.n} ${q.texte}`); assert.equal(q.sorteLecon, "type"); });
    // Joué juste d'un bout à l'autre : jamais deux fois la même question.
    const posees = [];
    const reponses = [];
    for (;;) {
      const s = T.suivreType(reponses, l.seules);
      if (s.fini) { assert.ok(s.reussi); break; }
      const k = l.questions.findIndex((q, i) => !posees.includes(i));
      assert.ok(k >= 0, `${code}.${t.n}`);
      posees.push(k);
      reponses.push({juste: true, outil: s.outil, sorte: "type"});
    }
    assert.equal(reponses.length, 1 + l.seules);
  }));
});

test("suivre un type : l'aide revient après une erreur, le compte repart après « Je ne sais pas »", () => {
  const juste = outil => ({juste: true, outil});
  const faux = outil => ({juste: false, outil});
  const s = (...r) => { const x = T.suivreType(r, 3); return [x.outil, x.justes, x.reussi, x.fini]; };
  assert.deepEqual(s(), ["outil", 0, false, false]);
  assert.deepEqual(s(faux("outil")), ["outil", 0, false, false]);
  assert.deepEqual(s(juste("outil")), ["aucun", 0, false, false]);
  const deux = [juste("outil"), juste("aucun"), juste("aucun")];
  assert.deepEqual(s(...deux), ["aucun", 2, false, false]);
  assert.deepEqual(s(...deux, juste("aucun")), ["aucun", 3, true, true]);
  assert.deepEqual(s(...deux, faux("aucun")), ["image", 2, false, false]);
  assert.deepEqual(s(...deux, faux("aucun"), juste("image")), ["aucun", 2, false, false], "une question aidée ne compte pas");
  assert.deepEqual(s(...deux, faux("aucun"), juste("image"), juste("aucun")), ["aucun", 3, true, true], "3 justes sur les 4 dernières");
  assert.deepEqual(s(...deux, {juste: false, jnsp: true, outil: "aucun"}), ["outil", 0, false, false]);
  assert.deepEqual(s(...deux, faux("aucun"), faux("image")), ["outil", 0, false, false]);
  const perdu = T.suivreType(Array(12).fill(faux("outil")), 2);
  assert.deepEqual([perdu.reussi, perdu.fini], [false, true]);
});

test("« Continuer » propose le premier type pas réussi, un autre que celui qu'on vient de rater", () => {
  assert.equal(T.typeAProposer([null, null, null, null], 3), 1);
  assert.equal(T.typeAProposer(["ok", "revoir", null], 3), 2);
  assert.equal(T.typeAProposer(["ok", "revoir", null], 3, 2), 3);
  assert.equal(T.typeAProposer(["ok", "revoir", "ok"], 3, 2), 2);
  assert.equal(T.typeAProposer(["ok", "ok", "ok", null], 3), null, "la place d'un type qui n'existe pas ne compte pas");
});

test("la page : la liste s'ouvre, rien n'est obligatoire, les marques sont notées", () => {
  assert.ok(html.indexOf("conversions_types.js") > html.indexOf("conversions_generateurs.js"));
  const debut = html.indexOf("function lignesListe(");
  const liste = html.slice(debut, html.indexOf("Mes conversions du jour", debut));
  assert.ok(debut > 0 && liste.indexOf('id: "lecon"') < liste.indexOf("TYPES.types(code).forEach"), "« La leçon » en première ligne");
  assert.ok(liste.indexOf("if (suivant)") < liste.indexOf('"Je tente →"'), "« Je tente » seulement quand tous les types sont réussis");
  assert.equal(liste.split('"Je tente').length, 2);
  const apprends = html.slice(html.indexOf("function jApprends("), html.indexOf("const CLE_FAITS_LISTE"));
  assert.match(apprends, /noterLecon\(p, code, "commencee"/);
  assert.match(apprends, /ouvrirListe\(code\);/, "la liste s'ouvre dans toutes les étoiles");
  assert.ok(!/onTeMontre\(|aToi\(/.test(apprends), "la leçon n'est jamais imposée");
  assert.match(html, /oublierFaits\(\);\s+etat\.parcours = P\.effacer/, "effacer son historique efface les coches de l'appareil");
  assert.match(html, /noterMarques\(code, parType\)/, "« Je tente » met les marques à jour");
  assert.equal((html.match(/finTente\(code, resultats, erreurs, total, questions\)/g) || []).length, 2, "à la fin, et à « J'arrête »");
  assert.match(html, /noterMarques\(code, \{\[n\]: reussi \? "appris" : "revoir"\}\)/);
});

test("« Relie » : les étoiles par cœur qui en ont, sans répéter une question", () => {
  const parCoeur = CARTE.ORDRE_ETOILES.filter(c => !T.types(c).length);
  assert.deepEqual(parCoeur.filter(c => !T.relie(c)), ["P3"]);
  CARTE.ORDRE_ETOILES.filter(c => T.types(c).length).forEach(c => assert.equal(T.relie(c), null));
  parCoeur.filter(c => T.relie(c)).forEach(c => {
    assert.match(T.relie(c), /^Chaque .+ à s/);
    const {questions, seules} = T.leconRelie(c, "relie", {graine: 7});
    assert.ok(questions.length > seules, `${c} : assez de questions`);
    assert.ok(questions.every(x => x.forme === "associer"));
    assert.equal(new Set(questions.map(x => x.cleBase || x.cle)).size, questions.length);
  });
});

test("« Deux unités voisines » : J'apprends pose d'autres nombres que 1 et 10, comme Je tente", () => {
  const G = charger("../outils/conversions/conversions_generateurs.js");
  const autre = q => !["1", "10"].includes(q.donnees.valeur);
  for (let graine = 1; graine <= 200; graine += 1) {
    const {sortes, questions} = G.lecon("P3", {graine});
    assert.equal(new Set(questions.map(x => x.cle)).size, questions.length);
    sortes.forEach(id => {
      const siennes = questions.filter(x => x.sorteLecon === id);
      assert.equal(siennes.length, 6);
      // La première, avec l'outil, facile ; les deux suivantes, un autre nombre.
      assert.deepEqual(siennes.slice(0, 3).map(autre), [false, true, true], `${id}, graine ${graine}`);
      assert.ok(siennes.slice(3).some(x => !autre(x)), "1 et 10 reviennent sans aide");
    });
  }
});
