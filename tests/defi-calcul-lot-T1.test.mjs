// Lot T1 de Défi calcul (19/12/2026, deux choix de Gwenaël sur la planche
// « CP : les deux choix », valables pour toutes les ceintures) :
//  1. dans les 38 étoiles par cœur (FAITS_TENTATIVE), un « Essaie seul » faux
//     de J'apprends ne montre plus la bonne réponse : « Avec le schéma » tout
//     de suite, sur le même calcul, avec « Pas encore. Cherche avec le
//     schéma. » ; le « Pareil, sans aide » vient plus tard, comme avant ;
//  2. la droite à sauts à étapes : un seul « ? » à la fois, celui de la
//     question en cours ; l'arrivée suivante est un trait vide (`vides`).
// Les écrans : tests/defi-calcul-lot-T1-ecrans.cjs.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const PAGE = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");

const PAR_COEUR = ["A1-1", "A1-2", "A1-4", "A1-5", "A1-6", "A1-7", "A1-8", "A1-9", "M1-1", "M1-5", "M1-11", "M1-12", "M1-2", "M1-6", "M1-13", "M1-10",
  "M4-3", "M4-4", "M4-5", "M4-6", "M4-7", "M4-8", "M5-1", "M5-2", "X1-1", "X1-2", "X3-1", "F1-1", "F1-4", "P1-4", "M1-7", "M1-8", "D8-1", "F1-2", "F1-3",
  "F2-1", "F2-2", "D10-2"];

test("Lot T1, choix 1 : les 38 étoiles par cœur ont chacune un fait par calcul", () => {
  assert.equal(PAR_COEUR.length, 38);
  for (const cle of PAR_COEUR) {
    const calcul = CORE.genererUn(cle, 12345);
    assert.ok(calcul, cle);
    assert.ok(CORE.faitDeTentative(cle, calcul), `${cle} : un fait`);
  }
  assert.equal(CORE.faitDeTentative("M2-2", CORE.genererUn("M2-2", 12345)), null, "M2-2 n'est pas par cœur");
});

test("Lot T1, choix 1 : la page — pas de correction, le dessin sur le même calcul, l'annonce", () => {
  assert.match(PAGE, /const PAS_ENCORE_DESSIN = "Pas encore\. Cherche avec le schéma\.";/);
  assert.match(PAGE, /question\.role === "essai"\s*&& !juste && !passe && CORE\.faitDeTentative\(cleDe\(serie\.module, serie\.niveau\), question\.calcul\)/);
  // Le faux par cœur passe avant montrerRetour (rien de la réponse n'est écrit).
  const i = PAGE.indexOf("if (dessinSansReponse(serie, question, juste, passe)) {");
  assert.ok(i > 0 && i < PAGE.indexOf("montrerRetour(question, juste, valeur, passe, cause, texteJuste);"));
  assert.match(PAGE, /suivante = \{calcul: question\.calcul, retour: false, cas: question\.cas, role: "dessin", pasEncore: true\};/);
  // « Montre-moi » ne change pas.
  assert.match(PAGE, /function montreMoi\(serie\) \{\s*const question = serie\.questions\[serie\.index\];\s*question\.role = "dessin";\s*question\.montre = true;/);
});

test("Lot T1, choix 2 : la droite à sauts à étapes — un seul « ? » à chaque question, rien d'écrit d'avance", () => {
  const etoiles = new Set();
  for (const m of CORE.carte().modules) {
    for (let k = 1; k <= m.niveaux; k += 1) {
      const cle = `${m.id}-${k}`;
      if (!CORE.niveauDe(cle)) continue;
      for (let g = 1; g <= 20; g += 1) {
        let calcul = null;
        try { calcul = CORE.genererUn(cle, g * 7919); } catch (_) { calcul = null; }
        const e = calcul ? CORE.dessinAEtapesDe(calcul) : null;
        if (!e || !e.dessins || !e.dessins[0] || e.dessins[0].outil !== "droite-sauts") continue;
        etoiles.add(cle);
        for (let i = 0; i < e.etapes.length; i += 1) {
          const d = e.dessins[i];
          const svg = AIDES.droiteSauts(d);
          // (Relecture Codex : « + ? » sur un saut compte aussi.)
          const questions = (svg.match(/>(?:[−+] )?\?</g) || []).length;
          const masques = d.sauts.filter(s => s.masque).length;
          assert.ok(questions <= 1, `${cle} ${calcul.texte}, question ${i + 1} : ${questions} « ? »`);
          if (masques) continue;
          // Pas un nombre à trouver écrit d'avance : le résultat n'est pas sur la droite.
          const fin = CORE.formaterNombre(d.depart + d.sauts.reduce((s, x) => s + x.val, 0));
          if (i === 0) assert.ok(!svg.includes(`>${fin}<`), `${cle} ${calcul.texte} : ${fin} pas écrit d'avance`);
        }
        // La fin : plus de « ? ».
        assert.equal((AIDES.droiteSauts(e.dessins[e.etapes.length]).match(/>(?:[−+] )?\?</g) || []).length, 0, `${cle} ${calcul.texte} : la fin`);
      }
    }
  }
  assert.ok(etoiles.size >= 20, `la droite à étapes dans ${etoiles.size} étoiles`);
});

test("Lot T1, choix 2 : 8 + 5 — le point trouvé s'écrit en vert, le suivant seul en « ? »", () => {
  const calcul = CORE.genererUn("A1-8", 1);
  const e = CORE.dessinAEtapes({outil: "droite-sauts", depart: 8, sauts: [{val: 2}, {val: 3}], direct: 5, inconnues: [1, 2]}, "8 + 5 = □", 13);
  assert.ok(calcul && e);
  assert.deepEqual([...e.dessins[0].inconnues], [1]);
  // (25/12/2026 : le trait d'après attend sa flèche, il n'est plus dessiné vide.)
  assert.deepEqual([...e.dessins[0].caches], [2]);
  assert.equal(e.dessins[0].vides, undefined);
  assert.deepEqual([...e.dessins[1].inconnues], [2]);
  assert.deepEqual([...e.dessins[1].vides], []);
  assert.deepEqual([...e.dessins[1].acquis], [1]);
  assert.match(AIDES.droiteSauts(e.dessins[1]), />10</);
  assert.match(AIDES.droiteSauts(e.dessins[0]), /aria-label="Droite : on part de 8\. plus 2 : un nombre à trouver\."/, "le lecteur d'écran ne lit pas le saut d'après");
});

test("Lot T1 (relecture Codex) : un trou à trois sauts — un seul « + ? » à la 2e question", () => {
  const calcul = CORE.genererUn("A2-5", 7919);
  assert.equal(calcul.texte.replace(/\s/g, ""), "3159+□=4000");
  const e = CORE.dessinAEtapesDe(calcul);
  const svg = AIDES.droiteSauts(e.dessins[1]);
  // (Lot « des cases, plus de ? », 19/12 : « + □ », une case vide.)
  // (24/12 : ce qu'on cherche, 841, c'est tout le saut : « + ? » est dessous,
  // les petits sauts qui restent attendent, étiquette vide.)
  assert.equal((svg.match(/>\+ <tspan[^>]*>\?<\/tspan>/g) || []).length, 1);
  assert.match(svg, />\+ 1</);
  assert.doesNotMatch(svg, /841/);
});

test("Lot T1 (relecture Codex) : la page — le dernier calcul permis garde son dessin, l'annonce s'en va après la réponse, le cache change", () => {
  assert.match(PAGE, /if \(suivi\.fini && !question\.sansReponse\) \{ finish\(\); return; \}/);
  assert.match(PAGE, /if \(question\.pasEncore\) \{\s*const annonce = \$\("annonce"\);/);
  assert.doesNotMatch(PAGE, /defi_calcul_(core|aides)\.js\?v=20261219-5\b/);
});
