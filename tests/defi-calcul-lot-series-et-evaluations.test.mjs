// Défi calcul, lot « la carte en trois questions » (19/12/2026, planche P-1
// validée par Gwenaël) : dans Ma classe, la carte « Évaluation personnalisée »
// devient « Séries et évaluations » et se lit en trois questions numérotées,
// Quoi ? Pour qui ? Comment ? Avec « Je choisis les étoiles », trois gestes de
// même taille, une phrase sous chacun : Projeter au tableau, Donner à
// travailler, Évaluer. Rien de nouveau dessous : les mêmes identifiants, les
// mêmes envois au serveur. Les écrans sont joués au navigateur par
// tests/defi-calcul-lot-outil-unique.cjs et tests/defi-calcul-lot-outil-de-classe.cjs.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const prof = readFileSync(new URL("../_serveur/public/prof/index.php", import.meta.url), "utf8");
const morceau = (debut, fin) => { const i = prof.indexOf(debut); const j = prof.indexOf(fin, i); assert.ok(i > 0 && j > i, `${debut} … ${fin}`); return prof.slice(i, j); };

test("la carte s'appelle « Séries et évaluations »", () => {
  assert.match(prof, /<details class="carte dc-eval" id="dc-eval" hidden>\s*<summary class="dc-tete"><strong>📝 Séries et évaluations<\/strong><span class="sous">projeter au tableau, imprimer, donner à travailler, évaluer · avec les prénoms : à ne pas projeter<\/span><\/summary>/);
  assert.doesNotMatch(prof, /📝 Évaluation personnalisée/, "l'ancien nom a disparu de la carte");
});

test("trois questions numérotées : Quoi ? Pour qui ? Comment ?", () => {
  assert.match(prof, /titreQuestionEval\(1, "Quoi \?", "les étoiles de la série"\)/);
  assert.match(prof, /titreQuestionEval\(2, "Pour qui \?"\)/);
  // « Comment ? » est la 3e question quand on choisit les étoiles ; avec une
  // liste tirée (pas de « Pour qui ? » ici), c'est la 2e.
  assert.match(prof, /titreQuestionEval\(choix \? 3 : 2, "Comment \?"\)/);
  assert.doesNotMatch(prof, /el\("h3", "dce-titre", "(La liste|Pour qui|Ouvrir)"\)/, "les anciens titres ont disparu");
  const f = new Function("el", "document", `${morceau("  function titreQuestionEval(", "  // Un geste de « Comment ? »")} return titreQuestionEval;`);
  const noeuds = [];
  const faux = (tag, classe, texte) => { const n = {tag, classe, texte, enfants: [], append(...x) { this.enfants.push(...x); }}; noeuds.push(n); return n; };
  const titre = f(faux, {createTextNode: t => ({texte: t})})(1, "Quoi ?", "les étoiles de la série");
  assert.equal(titre.tag, "h3");
  assert.equal(titre.classe, "dce-titre dce-question");
  assert.deepEqual(titre.enfants.map(x => x.texte), ["1", "Quoi ?", "les étoiles de la série"]);
});

test("« Je choisis les étoiles » : quatre gestes (« Imprimer » le 23/12), une phrase sous chacun, les mêmes identifiants", () => {
  const bloc = morceau("  function blocOuvrirEvalCalcul(", "\n  }\n");
  assert.match(bloc, /b1\.textContent = "Donner à travailler";/);
  assert.match(bloc, /b2\.textContent = "Évaluer";/);
  assert.match(bloc, /gestes\.classList\.add\("dcv-quatre"\)/);
  assert.match(bloc, /gesteCommentEval\(b0, "Tous ensemble, réponse sur le cahier\. Rien n’est enregistré\."\)/);
  assert.match(bloc, /gesteCommentEval\(b1, "Chacun sur son écran, en classe ou le soir, autant de fois qu’il veut\. Tu vois les scores et les erreurs\."\)/);
  assert.match(bloc, /gesteCommentEval\(b2, "Un seul passage, sans aide, tout de suite\. Grille, groupes de besoin, tableau à projeter\."\)/);
  // Avec une liste tirée, les deux boutons d'avant, sans phrase.
  assert.match(bloc, /\} else gestes\.append\(b1, b2\);/);
  for (const id of ["dcp-projeter", "dcv-ouvrir-entrainement", "dcv-ouvrir-officielle"]) assert.ok(prof.includes(`"${id}"`), `${id} garde son identifiant`);
  assert.match(prof, /\.dcv-gestes\.dcv-quatre \{ display: grid; grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/);
  assert.match(prof, /@media \(max-width: 560px\) \{ \.dcv-gestes\.dcv-quatre \{ grid-template-columns: 1fr; \} \}/, "au téléphone, les gestes l'un sous l'autre");
});

test("« Donner à travailler » : la question, le bouton, le message, la pastille", () => {
  const bloc = morceau("  function blocOuvrirEvalCalcul(", "\n  }\n");
  assert.match(bloc, /const donner = Boolean\(choix && entrainement\);/);
  assert.match(bloc, /donner \? `Donner à travailler à \$\{groupe \?/);
  assert.match(bloc, /oui: donner \? "Donner à travailler" : entrainement \? "Ouvrir l’entraînement" : "Lancer l’évaluation"/);
  assert.match(bloc, /donner \? "Donné à travailler\." : entrainement \? "Entraînement ouvert\." : "Évaluation lancée\."/);
  // Le même envoi au serveur dans les trois cas : rien de nouveau dessous.
  assert.match(bloc, /gesteEvalCalcul\("evalcalcul\.ouvrir", aEnvoyer,/);
  assert.match(prof, /r\.choix === true \? "● Donné à travailler" : "● Entraînement ouvert"/);
});
