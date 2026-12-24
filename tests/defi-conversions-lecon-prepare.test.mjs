// Défi conversions — « J'apprends » prépare à « Je tente » (24/12/2026).
//
// Le test « ce qui tombe » vérifie que ce que la leçon enseigne tombe à
// « Je tente ». Celui-ci vérifie l'inverse : ce qui tombe à « Je tente » a été
// essayé dans « À toi ». Mesuré avant ce lot : 21 % des questions de « Je
// tente » étaient d'un cas jamais essayé (le cas : G.casDe), parce que « À
// toi » posait toujours les questions les plus faciles de chaque sorte.
//   node --test tests/defi-conversions-lecon-prepare.test.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const C = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");
const P = require("../outils/conversions/defi_conversions_parcours.js");

const TIRAGES = Number(process.env.LECON_TIRAGES || 12);
const deuxChoix = q => q.forme === "vrai-faux" || (q.forme === "qcm" && (q.choix || []).length === 2);

// La leçon d'un élève : `juste(n, question)` dit s'il répond juste à la n-ième.
function jouer(code, graine, juste = () => true) {
  const lecon = G.lecon(code, {graine});
  const reponses = [];
  const posees = [];
  const suite = [];
  let ratee = null;
  for (;;) {
    const suivi = P.suivreLecon(reponses, lecon.sortes, {tours: lecon.tours});
    if (suivi.fini) return {lecon, suite, suivi};
    const k = G.choisirLecon(lecon.questions, suivi, posees, ratee);
    const q = lecon.questions[k];
    assert.equal(q.sorteLecon, suivi.sorte, `${code} : la sorte demandée`);
    const ok = juste(suite.length, q);
    posees.push(k);
    ratee = ok ? null : k;
    suite.push({q, outil: suivi.outil, ok});
    reponses.push({juste: ok, outil: suivi.outil, sorte: suivi.sorte});
  }
}

// La part de « Je tente » essayée dans la leçon : 95 % au moins. Les étoiles
// ci-dessous sont en dessous, avec leur raison ; la liste ne doit que
// raccourcir (une étoile qui n'en a plus besoin fait échouer le test).
const EXCEPTIONS = require("./defi-conversions-exceptions-lecon.cjs");

test("ce qui tombe à « Je tente » a été essayé dans « À toi »", () => {
  const manque = [];
  let total = 0;
  let jamais = 0;
  C.ETOILES.forEach(e => {
    let n = 0;
    let non = 0;
    const cas = {};
    for (let g = 1; g <= TIRAGES; g += 1) {
      const essayes = new Set(jouer(e.code, g * 7919).suite.map(x => x.q.casLecon));
      G.tente(e.code, {graine: g * 104729}).forEach(q => {
        n += 1;
        if (!essayes.has(G.casDe(q))) { non += 1; cas[G.casDe(q)] = (cas[G.casDe(q)] || 0) + 1; }
      });
    }
    total += n;
    jamais += non;
    const permis = EXCEPTIONS[e.code] ? EXCEPTIONS[e.code].part : 0.05;
    if (non / n > permis) manque.push(`${e.code} : ${Math.round(100 * non / n)} % jamais essayé, ${Object.entries(cas).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x.join(" × ")).join(" ; ")}`);
  });
  assert.deepEqual(manque, [], manque.join("\n"));
  assert.ok(jamais / total <= 0.05, `en tout : ${(100 * jamais / total).toFixed(1)} %`);
});

test("sans aide, les questions sont du niveau de « Je tente » ; avec l'outil, les plus faciles d'abord", () => {
  C.ETOILES.forEach(e => {
    const {lecon, suite, suivi} = jouer(e.code, 77);
    assert.ok(suivi.reussi, `${e.code} : réussie`);
    assert.ok(suite.length >= 9 && suite.length <= 12, `${e.code} : ${suite.length} questions`);
    suite.forEach(({q, outil}, k) => {
      if (outil === "outil") assert.equal(q.niveau, "aide", `${e.code}, question ${k + 1}`);
      else if (!lecon.legeres.includes(q.sorteLecon)) assert.equal(q.niveau, "seul", `${e.code}, question ${k + 1} : ${q.texte}`);
    });
    assert.equal(new Set(suite.map(x => x.q.cleBase || x.q.cle)).size, suite.length, `${e.code} : pas deux fois la même question`);
  });
});

test("deux réponses au choix : une question sur quatre au plus", () => {
  C.ETOILES.filter(e => !e.toutChoix).forEach(e => {
    let n = 0;
    let deux = 0;
    for (let g = 1; g <= 10; g += 1) jouer(e.code, g * 31).suite.forEach(({q}) => { n += 1; if (deuxChoix(q)) deux += 1; });
    assert.ok(deux / n <= 0.25, `${e.code} : ${Math.round(100 * deux / n)} % à deux choix`);
  });
});

test("après une erreur : la même sorte, le même cas s'il en reste, jamais la même question", () => {
  let memeCas = 0;
  let erreurs = 0;
  C.ETOILES.forEach(e => {
    const {suite} = jouer(e.code, 5, n => n !== 6);
    const [ratee, apres] = [suite[6], suite[7]];
    assert.equal(apres.q.sorteLecon, ratee.q.sorteLecon, `${e.code} : la même sorte`);
    assert.notEqual(apres.q.cleBase || apres.q.cle, ratee.q.cleBase || ratee.q.cle, `${e.code} : une autre question`);
    erreurs += 1;
    if (apres.q.casLecon === ratee.q.casLecon) memeCas += 1;
  });
  assert.ok(memeCas / erreurs >= 0.7, `le même cas : ${memeCas} sur ${erreurs}`);
});

test("un élève à 60 % : aucune question ne revient tant qu'il en reste une dans la sorte ; hier et aujourd'hui, pas les mêmes", () => {
  let graine = 11;
  const hasard = () => { graine = (Math.imul(graine, 1103515245) + 12345) >>> 0; return graine / 4294967296; };
  let lecons = 0;
  let repetees = 0;
  C.ETOILES.forEach(e => {
    for (let g = 1; g <= 4; g += 1) {
      const {lecon, suite} = jouer(e.code, g * 101, () => hasard() < 0.6);
      const vues = new Set();
      let revient = false;
      suite.forEach(({q}) => {
        if (vues.has(q)) {
          revient = true;
          assert.ok(lecon.questions.filter(x => x.sorteLecon === q.sorteLecon).every(x => vues.has(x)), `${e.code} : « ${q.texte} » revient trop tôt`);
        }
        vues.add(q);
      });
      lecons += 1;
      if (revient) repetees += 1;
    }
    const un = G.lecon(e.code, {graine: 5});
    const deux = G.lecon(e.code, {graine: 5, exclure: un.questions.slice(0, 2).map(q => q.cle)});
    assert.equal(deux.questions.length, un.questions.length, `${e.code} : le même nombre de questions`);
  });
  assert.ok(repetees / lecons <= 0.15, `une question revient dans ${Math.round(100 * repetees / lecons)} % des leçons`);
});
