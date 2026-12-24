// Défi calcul, lot « outil de classe », mode « au tableau, réponse sur le
// cahier » (19/12/2026) : ce que la page du professeur projette. Les
// fonctions de la page sont rejouées ici avec le vrai moteur, sur TOUTES les
// étoiles de la carte : chaque calcul a une réponse qui s'écrit.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const EVAL = require("../outils/calcul_mental/defi_calcul_evaluation.js");
const prof = readFileSync(new URL("../_serveur/public/prof/index.php", import.meta.url), "utf8");
const morceau = (debut, fin) => { const i = prof.indexOf(debut); const j = prof.indexOf(fin, i); assert.ok(i > 0 && j > i, `${debut} … ${fin}`); return prof.slice(i, j); };

test("chaque étoile de la carte donne des calculs à projeter, avec une réponse lisible", () => {
  const etoiles = EVAL.etoilesDeLaCarte(CORE.carte());
  const fabrique = new Function("CALCUL_CORE", "CALCUL_EVAL", "etoilesEval",
    `${morceau("  function reponseProjetee(calcul) {", "  // Le calcul en grand")}\n return calculsProjection;`);
  const calculsProjection = fabrique(CORE, EVAL, etoiles);
  assert.ok(etoiles.length > 250);
  let dansLaCase = 0;
  for (const x of etoiles) {
    const calculs = calculsProjection([x.cle], 3, 4242);
    assert.equal(calculs.length, 3, `${x.cle} : trois calculs`);
    for (const k of calculs) {
      assert.equal(k.cle, x.cle);
      assert.match(k.texte, /□/, `${x.cle} : une case dans « ${k.texte} »`);
      assert.match(k.reponse, /\S/, `${x.cle} : une réponse pour « ${k.texte} »`);
      assert.doesNotMatch(k.reponse, /undefined|NaN|null|\[object|□/, `${x.cle} : « ${k.reponse} »`);
      if (k.dansLaCase) { dansLaCase += 1; assert.equal(k.texte.split("□").length, 2); }
    }
  }
  assert.ok(dansLaCase > etoiles.length, "la plupart des réponses s'écrivent dans la case");
  // Plusieurs étoiles : chacune a son tour, autant de calculs que demandé.
  const deux = calculsProjection([etoiles[0].cle, etoiles[1].cle], 10, 7);
  assert.equal(deux.length, 10);
  assert.equal(deux.filter(k => k.cle === etoiles[0].cle).length, 5);
});

// Un petit faux DOM : ce que le tableau écrit, relu comme une ligne —
// une fraction « {haut|bas} », un exposant « ^(…) », une case « [ ] », la réponse « ‹…› ».
function fauxDom() {
  const noeud = (balise, classe = "") => ({balise, classe, enfants: [], attributs: {},
    append(...x) { this.enfants.push(...x); }, setAttribute(k, v) { this.attributs[k] = v; },
    set textContent(t) { this.enfants = [{texte: String(t)}]; }});
  const document = {createTextNode: texte => ({texte}), createElement: balise => noeud(balise)};
  const el = (balise, classe, texte) => { const n = noeud(balise, classe); if (texte !== undefined) n.textContent = texte; return n; };
  const lire = n => {
    if (n.texte !== undefined) return n.texte;
    const dedans = n.enfants.map(lire);
    if (n.classe === "dc-frac") return `{${dedans.join("|")}}`;
    if (n.classe === "dcp-case") return "[ ]";
    if (n.classe === "dcp-rep") return `‹${dedans.join("")}›`;
    if (n.balise === "sup") return `^(${dedans.join("")})`;
    if (n.classe === "dcp-rep-ligne") return ` ⇒ ${dedans.join("")}`;
    if (n.classe === "dcp-choix") return ` (${dedans.join("")})`;
    return dedans.join("");
  };
  return {document, el, lire};
}
function tableau() {
  const etoiles = EVAL.etoilesDeLaCarte(CORE.carte());
  const {document, el, lire} = fauxDom();
  const fabrique = new Function("CALCUL_CORE", "CALCUL_EVAL", "etoilesEval", "document", "el",
    `${morceau("  function reponseProjetee(calcul) {", "  function arreterHorlogeProjection()")}\n return {calculsProjection, ecrireCalculProjete, ecrireMathsProjete};`);
  const f = fabrique(CORE, EVAL, etoiles, document, el);
  const ecrit = (k, avecReponse) => lire(f.ecrireCalculProjete(el("div", ""), k, avecReponse));
  return {etoiles, ecrit, lire, el, ...f};
}

test("ce qui s'écrit au tableau est une égalité juste : signes, fractions, racines, exposants (relecture Codex)", () => {
  const t = tableau();
  const maths = (texte, remplir = null) => t.lire(t.ecrireMathsProjete(t.el("div", ""), texte, remplir));
  // Les milliers groupés restent dans la fraction.
  assert.equal(maths("1 + 1/1\u00a0000 = □", "1,001"), "1 + {1|1\u00a0000} = ‹1,001›");
  // La racine est AU NUMÉRATEUR, le moins devant la fraction.
  assert.equal(maths("−√2/2"), "−{√2|2}");
  assert.equal(maths("cos(π/6) = □", "√3/2"), "cos({π|6}) = ‹{√3|2}›");
  assert.equal(maths("sin(5π/4) = □"), "sin({5π|4}) = [ ]");
  // Des expressions en fraction, sans barre oblique ni parenthèses de trop.
  assert.equal(maths("40/(𝑥 − 3) = 5 ; 𝑥 = □"), "{40|𝑥 − 3} = 5 ; 𝑥 = [ ]");
  assert.equal(maths("5 − 1/(𝑥 − 2) = (□𝑥 □)/(𝑥 − 2)"), "5 − {1|𝑥 − 2} = {[ ]𝑥 [ ]|𝑥 − 2}");
  assert.equal(maths("(5/(4𝑥 − 1))′ = □/(4𝑥 − 1)²"), "({5|4𝑥 − 1})′ = {[ ]|(4𝑥 − 1)²}");
  assert.equal(maths("2⁷/2³ = 2^□", "4"), "{2⁷|2³} = 2^(‹4›)");
  assert.equal(maths("160° = □π/□"), "160° = {[ ]π|[ ]}");
  assert.equal(maths("3/4 de 36 œufs, c’est □ œufs.", "27"), "{3|4} de 36 œufs, c’est ‹27› œufs.");
  // Une fraction en réponse, au milieu d'un calcul qui a d'autres fractions après la case.
  assert.equal(maths("3/4 + □ = 4/4", "1/4"), "{3|4} + ‹{1|4}› = {4|4}");
  // Les exposants.
  assert.equal(maths("2,36 × 10^4"), "2,36 × 10^(4)");
  assert.equal(maths("0,000001 = 10^□", "−6"), "0,000001 = 10^(‹−6›)");
  assert.equal(maths("(−5e^(−2𝑥))′ = □e^(−2𝑥)"), "(−5e^(−2𝑥))′ = [ ]e^(−2𝑥)");

  // Sur toutes les étoiles : plus une barre oblique à l'écran, et une case signée garde son signe.
  let signees = 0;
  for (const x of t.etoiles) {
    for (const k of t.calculsProjection([x.cle], 12, 4242)) {
      for (const avec of [false, true]) {
        const ligne = t.ecrit(k, avec);
        assert.doesNotMatch(ligne.replace(/km\/h/g, "") /* (lot « petits problèmes » : l'unité de vitesse) */, /\//, `${x.cle} : une barre oblique dans « ${ligne} »`);
        assert.doesNotMatch(ligne, /□|undefined|NaN/, `${x.cle} : « ${ligne} »`);
        if (avec) assert.match(ligne, /‹|⇒/, `${x.cle} : la réponse est écrite dans « ${ligne} »`);
        else assert.match(ligne, /\[ \]/, `${x.cle} : une case dans « ${ligne} »`);
      }
      if (k.dansLaCase && CORE.caseSignee(k.texte, 0)) {
        signees += 1;
        assert.match(k.dansCase, /^[+−] /, `${x.cle} : « ${k.texte} » reçoit un nombre avec son signe, « ${k.dansCase} »`);
      }
      if (k.propositions) assert.match(t.ecrit(k, false), /Au choix : /, `${x.cle} : les propositions sont montrées`);
    }
  }
  assert.ok(signees > 0, "des cases signées ont été vues");
  // Le cas de la relecture : « (2𝑥 + 5)² », jamais « (2𝑥 5)² ».
  const l28 = t.calculsProjection(["L2-8"], 10, 4242).filter(k => k.dansLaCase && /\(\d*𝑥 □\)²/u.test(k.texte));
  for (const k of l28) assert.match(t.ecrit(k, true), /\(\d*𝑥 ‹[+−] \d+›\)²/u);
});

test("projeter n'appelle pas le serveur et ne garde rien", () => {
  const code = morceau("  const SECONDES_PROJECTION", "  function blocOuvrirEvalCalcul(");
  assert.doesNotMatch(code, /apiEval|gesteEvalCalcul|fetch\(|api\(|localStorage|sessionStorage/, "ni appel, ni mémoire");
  // (Le signal de présence de la page — la session du professeur tenue en vie — continue, sans rien de la série.)
  assert.match(code, /evenement\.repeat\) return;/, "une touche tenue ne fait qu'un pas");
  assert.match(code, /if \(p\.reste <= 0\) \{ tempsFiniProjection\(\); return; \}\s+p\.pause = true;/, "pause au moment où le temps finit : c'est fini");
  assert.doesNotMatch(code, /nomAffiche|\.prenom|\.code\b/, "aucun élève dans le tableau projeté");
  assert.match(code, /d\.addEventListener\("close", \(\) => \{ arreterHorlogeProjection\(\); projectionEval = null; d\.textContent = ""; \}\);/, "fermé : le minuteur s'arrête, plus rien ne reste");
  assert.match(prof, /fermerTableauEval\(\);\s+fermerProjectionEval\(\);/, "quitter la classe ferme le tableau");
  assert.match(prof, /b0\.disabled = !choix\.cles\.length;/, "rien de coché : rien à projeter");
});
