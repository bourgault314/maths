import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";

// Défi calcul, lot « Mon année » (15/12/2026, planche A-4) : l'écran de
// l'élève. Sa ceinture et ses étoiles, « Cette semaine » (un rond par jour
// de travail, but : 4 ; repart à zéro chaque lundi, jamais de reproche),
// ses étoiles sur six semaines, ses dernières étoiles et celles à regagner.
// Tout vient de ce que le parcours garde déjà (resumeProf) : le moteur et le
// serveur ne changent pas. Pas de classement, pas de série de jours.
//
// Ces tests EXÉCUTENT les fonctions pures de la page avec le VRAI moteur.

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const page = readFileSync(join(racine, "outils/calcul_mental/defi_calcul_modules.html"), "utf8");
const css = readFileSync(join(racine, "outils/calcul_mental/defi_calcul.css"), "utf8");
const exiger = createRequire(import.meta.url);
const PARCOURS = exiger(join(racine, "outils/calcul_mental/defi_calcul_mon_parcours.js"));

function fonction(nom) {
  const position = page.indexOf(`function ${nom}(`);
  assert.ok(position > 0, `la page doit définir ${nom}()`);
  let profondeur = 0;
  for (let i = page.indexOf("{", position); i < page.length; i += 1) {
    if (page[i] === "{") profondeur += 1;
    else if (page[i] === "}") { profondeur -= 1; if (profondeur === 0) return page.slice(position, i + 1); }
  }
  throw new Error("bloc non fermé");
}
const ligne = nom => { const p = page.indexOf(`const ${nom} = `); assert.ok(p > 0, nom); return page.slice(p, page.indexOf("\n", p)); };
const o = new Function("PARCOURS", `
  ${ligne("ANNEE")}
  ${ligne("GAINS_ANNEE")}
  ${fonction("anneeEleve")}
  ${fonction("phraseSemaineAnnee")}
  return {ANNEE, anneeEleve, phraseSemaineAnnee};
`)(PARCOURS);

const AUJ = "2027-01-27"; // un mercredi ; la semaine commence le lundi 25/01
const module = (id, etoiles) => ({id, grille: etoiles.map(e => e[0]), entrees: etoiles.map(e => e[1] || null)});
const geste = (jour, cle, quoi) => ({jour, module: cle.split("-")[0], niveau: Number(cle.split("-")[1]), quoi});
const seance = jour => ({jour, minutes: 8, calculs: 20, justes: 18});

test("les comptes : gagnées (tenue, gagnée, une sorte à revoir), celles qui ont tenu, celles à regagner", () => {
  const a = o.anneeEleve({modules: [
    module("A1", [["tenu", "2026-11-02"], ["gagnee", "2026-11-03"], ["rate", "2026-11-03"], ["perdue", "2026-11-04"], ["essai"], ["classe"], ["vide"]]),
    module("A2", [["perdue", "2026-11-05"], ["perdue", "2026-11-05"], ["perdue", "2026-11-05"], ["perdue", "2026-11-05"]])
  ], gestes: [], journal: []}, AUJ);
  assert.deepEqual([a.gagnees, a.tenues], [3, 1]);
  assert.deepEqual(a.regagner, [{module: "A1", niveau: 4}, {module: "A2", niveau: 1}, {module: "A2", niveau: 2}], "trois au plus");
  assert.deepEqual(a.dernieres.map(x => `${x.module}-${x.niveau}`), ["A1-2", "A1-3", "A1-1"], "les plus récentes d'abord ; une étoile à regagner n'est pas dans « dernières »");
});

test("cette semaine : les jours de travail depuis lundi (une séance, ou un geste noté), jamais ceux d'avant ni ceux à venir", () => {
  const a = o.anneeEleve({modules: [], journal: [seance("2027-01-24"), seance("2027-01-25"), seance("2027-01-25"), seance("2027-01-28")],
    gestes: [geste("2027-01-26", "A1-1", "tenteRate"), geste("2027-01-25", "A1-1", "arrete")]}, AUJ);
  assert.equal(a.jours, 2, "lundi (deux séances : un jour) et mardi (un « Je tente » raté) ; dimanche est la semaine d'avant, jeudi n'est pas arrivé");
  assert.equal(o.anneeEleve({modules: [], journal: [seance("2027-01-24")], gestes: []}, "2027-01-25").jours, 0, "le lundi, tout repart à zéro");
  assert.equal(o.ANNEE.but, 4);
});

test("la phrase de la semaine : le but, ce qui reste, bravo — jamais un reproche", () => {
  assert.equal(o.phraseSemaineAnnee(0), "Ton but : 4 jours de calcul cette semaine.");
  assert.equal(o.phraseSemaineAnnee(1), "1 jour sur 4. Encore 3 pour ta semaine.");
  assert.equal(o.phraseSemaineAnnee(3), "3 jours sur 4. Encore 1 pour ta semaine.");
  assert.equal(o.phraseSemaineAnnee(4), "4 jours cette semaine : ta semaine est faite. Bravo !");
  assert.equal(o.phraseSemaineAnnee(6), "6 jours cette semaine : ta semaine est faite. Bravo !");
  for (let n = 0; n <= 7; n += 1) assert.doesNotMatch(o.phraseSemaineAnnee(n), /seulement|pas assez|retard|manqu|rat|série/i);
});

test("six semaines, de la plus ancienne à celle d'aujourd'hui : les étoiles gagnées (gestes, et premier gain d'avant le journal), chacune une fois par semaine", () => {
  const a = o.anneeEleve({modules: [module("A1", [["tenu", "2026-12-22"], ["gagnee", "2027-01-19"], ["gagnee", "2026-11-02"], ["perdue", "2027-01-12"]])],
    gestes: [geste("2027-01-19", "A1-2", "gagneeTente"), geste("2027-01-20", "A1-2", "partie"), geste("2027-01-21", "A1-2", "regagnee"),
      geste("2027-01-26", "A1-5", "gagneeApprends"), geste("2027-01-27", "A1-6", "tenteRate"), geste("2027-02-03", "A1-7", "gagneeTente")],
    journal: []}, AUJ);
  assert.deepEqual(a.semaines, [{lundi: "2026-12-21", gagnees: 1}, {lundi: "2026-12-28", gagnees: 0}, {lundi: "2027-01-04", gagnees: 0},
    {lundi: "2027-01-11", gagnees: 1}, {lundi: "2027-01-18", gagnees: 1}, {lundi: "2027-01-25", gagnees: 1}],
    "A1-2 gagnée puis regagnée la même semaine : une fois ; A1-3 (novembre) est hors des six semaines ; un geste à venir ne compte pas");
  assert.equal(a.semaines.length, o.ANNEE.semaines);
  assert.deepEqual(a.dernieres.map(x => [`${x.module}-${x.niveau}`, x.jour]), [["A1-5", "2027-01-26"], ["A1-2", "2027-01-21"], ["A1-1", "2026-12-22"], ["A1-3", "2026-11-02"]],
    "le dernier gain connu, le plus récent d'abord, quatre au plus ; A1-4, à regagner, n'y est pas");
});

test("un élève qui n'a rien fait, un résumé vide : rien ne casse", () => {
  const a = o.anneeEleve({}, AUJ);
  assert.deepEqual([a.gagnees, a.tenues, a.jours, a.dernieres.length, a.regagner.length], [0, 0, 0, 0, 0]);
  assert.deepEqual(a.semaines.map(s => s.gagnees), [0, 0, 0, 0, 0, 0]);
});

test("avec le vrai moteur : une étoile gagnée aujourd'hui se voit dans la semaine, les jours et les dernières étoiles", () => {
  const CORE = exiger(join(racine, "outils/calcul_mental/defi_calcul_core.js"));
  const CARTE = CORE.carte();
  let p = PARCOURS.ouvrirSeance(PARCOURS.creerParcours(), CARTE, {aujourdhui: AUJ, alea: .5});
  const c = PARCOURS.etatSeance(p, CARTE, {aujourdhui: AUJ}).continuer;
  p = PARCOURS.appliquerTentative(p, {module: c.module, niveau: c.niveau, reponses: Array.from({length: 12}, () => ({juste: true, ms: 1500}))}, {aujourdhui: AUJ, carte: CARTE, seance: true}).parcours;
  const a = o.anneeEleve(PARCOURS.resumeProf(p, CARTE, AUJ), AUJ);
  assert.deepEqual([a.gagnees, a.jours, a.semaines[5].gagnees], [1, 1, 1]);
  assert.deepEqual(a.dernieres, [{module: c.module, niveau: c.niveau, jour: AUJ}]);
});

test("la page : l'écran, son entrée sur la carte (pas en mode professeur), le retour ; rien de neuf n'est enregistré", () => {
  assert.match(page, /<div id="annee" class="notice-screen an-ecran" hidden>/);
  assert.match(page, /<h1 id="annee-title" class="settings-heading" tabindex="-1">Mon année<\/h1>/);
  assert.match(page, /const ECRANS = Object\.freeze\(\["ecran-carte", "play", "result", "notice", "annee", "evaluation"\]\);/);
  assert.match(page, /\$\("annee-back"\)\.addEventListener\("click", versAccueil\);/);
  assert.match(page, /const texte = document\.createElement\(MODE_PROF \? "span" : "button"\);/);
  assert.match(fonction("ouvrirAnnee"), /if \(MODE_PROF\) return;\s*dessinerAnnee\(\);\s*show\("annee"\);/);
  const dessin = fonction("dessinerAnnee");
  assert.match(dessin, /anneeEleve\(PARCOURS\.resumeProf\(parcours, CARTE, aujourdhui\), aujourdhui\)/);
  assert.doesNotMatch(dessin + fonction("anneeEleve") + fonction("ouvrirAnnee"), /innerHTML|sauver|enregistrer|localStorage|envoyer/, "l'écran lit, il n'écrit rien");
  assert.doesNotMatch(dessin + fonction("phraseSemaineAnnee"), /classement|série|record|minutes|secondes/, "pas de classement, pas de série, pas de temps");
  // Le « › » est sur la ligne du compte : le nom de la ceinture garde sa largeur.
  assert.match(css, /\.ck-porteur button\.txt span::after \{ content: "\\00a0›";/);
  assert.match(css, /@media \(min-width: 621px\) \{\s*\.an-ecran \{ max-width: 760px; \}\s*\.an-corps \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); align-items: start; \}/);
});
