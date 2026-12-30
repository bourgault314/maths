// Lot « réparations de l'audit élève » de Défi calcul (06/12/2026, choix de
// Gwenaël du 06/12, planches RA-1, RA-2 et RA-3 validées) :
//  1. Plus de « + 0 » dans « Sommes jusqu'à 5 » (règle 3 ; l'impasse des
//     perles de la première leçon) ; sa sorte « + 0 » reste réservée.
//  2. J'apprends : deux tours au plus par cas (le dessin, puis un pareil sans
//     aide) ; le cas passe à la fin, deux tours de plus ; raté encore,
//     J'apprends s'arrête et reprend aux cas demain.
//  3. La fin des calculs du jour dit ce que devient chaque étoile.
//  4. Une étoile perdue est dorée en pointillés sur la carte.
//  5. « Je m'entraîne » (étoile gagnée) à l'envers : une série sans aide
//     comme « Je tente » ; un faux : la correction, un pareil avec le dessin,
//     un pareil sans aide. « Je refais les cas » à la fin de J'apprends.
//  + les petites réparations : l'exemple n'est plus « Sans aide », la leçon
//    n'est plus « Nouveau », la notice, « Continuer » après une étoile
//    gagnée, le temps passé arrête J'apprends entre deux cas.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const PAGE = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
const CSS = readFileSync(new URL("../outils/calcul_mental/defi_calcul.css", import.meta.url), "utf8");
const PLUS_ZERO = /(^|[^\d,])0 \+ |\+ 0(?![\d,])/;

test("1. « Sommes jusqu'à 5 » n'a plus aucun « + 0 » (Je tente, entraînement, cas de J'apprends)", () => {
  for (let g = 1; g <= 200; g += 1) {
    const tente = CORE.genererTentative("A1-1", {graine: g, essai: g % 2, base: g * 7});
    tente.forEach(c => assert.doesNotMatch(c.texte, PLUS_ZERO, c.texte));
    CORE.genererSerie("A1-1", {graine: g, genre: "entraine", total: 25}).forEach(c => assert.doesNotMatch(c.texte, PLUS_ZERO, c.texte));
    CORE.casDApprendre("A1-1", {graine: g}).forEach(cas => cas.calculs.forEach(c => assert.doesNotMatch(c.texte, PLUS_ZERO, c.texte)));
  }
  assert.deepEqual(P.compteDeTentative(P.calculsDeTentative(CARTE, "A1", 1)), {calculs: 6, fauxPermis: 1, justes: 5});
  // (La sorte « + 0 » garde son numéro, jamais tirée : les sortes d'après ne bougent pas.)
  const sortes = new Set();
  for (let g = 1; g <= 100; g += 1) CORE.genererTentative("A1-1", {graine: g, essai: 0, base: g}).forEach(c => sortes.add(c.sorte));
  assert.ok(!sortes.has(0), "la sorte 0 (« + 0 ») n'est jamais tirée");
});

test("1 bis. Aucune étoile ne pose de « + 0 » (30 tirages de « Je tente » par étoile)", () => {
  for (const id of Object.keys(P.NIVEAUX)) {
    for (let n = 1; n <= P.NIVEAUX[id]; n += 1) {
      const cle = `${id}-${n}`;
      if (!CORE.niveauDe(cle)) continue;
      for (let g = 1; g <= 30; g += 1) {
        let s;
        try { s = CORE.genererTentative(cle, {graine: g, essai: 0, base: g}); } catch (_) { break; }
        s.forEach(c => assert.doesNotMatch(c.texte, PLUS_ZERO, `${cle} : ${c.texte}`));
      }
    }
  }
});

// Une réponse d'un cas de J'apprends.
const r = (cas, role, juste) => ({juste, outil: role === "dessin" ? "image" : "aucun", cas, role});

test("2. J'apprends : deux tours par cas, deux fois ; au-delà, il s'arrête (reprise aux cas)", () => {
  assert.equal(P.SEUILS.apprends.tours, 2);
  assert.equal(P.SEUILS.apprends.passages, 2);
  const tour = k => [r(k, "dessin", true), r(k, "pareil", false)];
  const debut = [r(0, "essai", false), ...tour(0), ...tour(0)];
  let s = P.suivreEntrainement(debut, {genre: "apprends", cas: 3});
  assert.equal(s.fini, false, "deux tours ratés : on continue (le cas passe à la fin)");
  assert.equal(s.bloque, false);
  const ensuite = [...debut, r(1, "essai", true), r(2, "essai", true), ...tour(0)];
  s = P.suivreEntrainement(ensuite, {genre: "apprends", cas: 3});
  assert.equal(s.fini, false, "trois tours ratés : encore un");
  s = P.suivreEntrainement([...ensuite, ...tour(0)], {genre: "apprends", cas: 3});
  assert.equal(s.bloque, true, "quatre tours ratés : bloqué");
  assert.equal(s.arrete, true);
  assert.equal(s.reprise, P.REPRISE.dessin, "il reprend aux cas demain");
  // Un cas vu au dernier pareil n'arrête rien.
  s = P.suivreEntrainement([...ensuite, r(0, "dessin", true), r(0, "pareil", true)], {genre: "apprends", cas: 3});
  assert.equal(s.vu, true);
  assert.equal(s.arrete, false);
  assert.deepEqual(P.toursRates(ensuite), [[0, 3]]);
});

test("2 bis. Le temps passé arrête J'apprends entre deux cas, jamais au milieu d'un cas", () => {
  const avant = [r(0, "essai", true), r(1, "essai", true), r(2, "essai", true)];
  const opts = {genre: "apprends", cas: 5, tempsFini: true};
  assert.equal(P.suivreEntrainement([...avant, r(3, "essai", false)], opts).arrete, false, "après un essai faux : le dessin d'abord");
  assert.equal(P.suivreEntrainement([...avant, r(3, "essai", false), r(3, "dessin", true)], opts).arrete, false, "après le dessin : le pareil d'abord");
  assert.equal(P.suivreEntrainement([...avant, r(3, "essai", false), r(3, "dessin", true), r(3, "pareil", true)], opts).arrete, true, "le cas fini : on s'arrête");
  assert.equal(P.suivreEntrainement([...avant, r(3, "essai", true)], opts).arrete, true);
});

test("Relecture de Codex : l'arrêt attend aussi un pareil laissé derrière un autre cas, et un tour pas fini", () => {
  const avant = [r(0, "essai", true), r(1, "essai", true)];
  const opts = {genre: "apprends", cas: 5, tempsFini: true};
  // Un fait par cœur : le pareil du cas 2 revient après le cas 3.
  const enAttente = [...avant, r(2, "essai", false), r(2, "dessin", true), r(3, "essai", true)];
  assert.equal(P.suivreEntrainement(enAttente, opts).arrete, false, "le pareil du cas 2 attend");
  assert.equal(P.suivreEntrainement([...enAttente, r(2, "pareil", true)], opts).arrete, true);
  // Un pareil faux au premier tour : le second tour d'abord ; au second, on peut s'arrêter.
  const tour1 = [...avant, r(2, "essai", false), r(2, "dessin", true), r(2, "pareil", false)];
  assert.equal(P.suivreEntrainement(tour1, opts).arrete, false, "au milieu des deux tours");
  assert.equal(P.suivreEntrainement([...tour1, r(2, "dessin", true), r(2, "pareil", false)], opts).arrete, true, "deux tours finis");
});

test("Relecture de Codex : les tours ratés avant un rechargement comptent (toursAvant)", () => {
  const reps = [r(0, "essai", true), r(1, "dessin", true), r(1, "pareil", false), r(1, "dessin", true), r(1, "pareil", false)];
  assert.equal(P.suivreEntrainement(reps, {genre: "apprends", cas: 3}).bloque, false, "deux tours aujourd'hui, sans rien avant");
  const s = P.suivreEntrainement(reps, {genre: "apprends", cas: 3, toursAvant: [0, 2, 0]});
  assert.equal(s.bloque, true, "deux tours avant le rechargement + deux après");
  assert.equal(s.arrete, true);
  assert.equal(P.suivreEntrainement(reps, {genre: "apprends", cas: 3, toursAvant: [0, 2, "x"]}).bloque, true, "une valeur illisible vaut 0");
  // Le moteur le note dans l'événement : la page met l'étoile de côté pour aujourd'hui.
  let p = P.creerParcours();
  const ap = P.appliquerSerie(p, {module: "A1", niveau: 1, genre: "apprends", reponses: reps, causes: {}, cas: 3, toursAvant: [0, 2, 0]}, {aujourdhui: "2026-11-02", carte: CARTE});
  const arret = (ap.evenements || []).find(e => e.type === "arrete");
  assert.ok(arret && arret.bloque, JSON.stringify(ap.evenements));
});

test("Relecture de Codex : la page — un pareil en attente passe avant le dessin d'un cas à la fin, « Je m'entraîne » cherche la même sorte", () => {
  assert.match(PAGE, /const roleDe = k => \(serie\.pareilsEnAttente\.includes\(k\) \? "pareil" : serie\.aLaFin\.includes\(k\) \? "dessin" : "essai"\);/);
  assert.match(PAGE, /CORE\.numeroDeSorte\(c\) !== sorte/);
  assert.match(PAGE, /if \(arret && arret\.bloque\) mettreEnPause\(serie\.module, serie\.niveau\);/);
  assert.doesNotMatch(PAGE, /mois`/, "30 jours ne s'écrit pas « 1 mois »");
});

test("5. « Je m'entraîne » à l'envers : le compte des essais du premier coup, rien d'autre", () => {
  const reps = [r(0, "essai", true), r(1, "essai", false), r(1, "dessin", true), r(1, "pareil", true), r(2, "essai", true)];
  const s = P.suivreEntrainement(reps, {genre: "rattrape"});
  assert.equal(s.justes, 2);
  assert.equal(s.total, 3);
  assert.equal(s.reussi, false);
  assert.equal(s.fini, false, "la page mène la série au bout");
  // Sur une étoile gagnée, rien ne bouge dans les étoiles.
  let p = P.creerParcours();
  const J = "2026-11-02";
  const nb = P.compteDeTentative(P.calculsDeTentative(CARTE, "A1", 1)).calculs;
  p = P.appliquerTentative(p, {module: "A1", niveau: 1, reponses: Array.from({length: nb}, () => ({juste: true, ms: 2000}))}, {aujourdhui: J, carte: CARTE}).parcours;
  const avant = JSON.stringify(p.modules.A1);
  const apres = P.appliquerSerie(p, {module: "A1", niveau: 1, genre: "encore", reponses: reps, causes: {}}, {aujourdhui: J, carte: CARTE});
  assert.equal(apres.refuse, undefined);
  const lu = apres.parcours.modules.A1;
  assert.deepEqual([lu.b[0], lu.e[0]], [JSON.parse(avant).b[0], JSON.parse(avant).e[0]], "la boîte et le retour ne changent pas");
  assert.deepEqual(apres.verdict, {justes: 2, total: 3, reussi: false, vu: false});
});

test("Les écrans : les mots des planches, l'étoile en pointillés, plus de « Étoile suivante »", () => {
  // RA-3 : les boutons.
  assert.equal((PAGE.match(/petits\.push\(boutonEncore\(encore\)\);/g) || []).length, 2, "sous les deux grands boutons, ou seul (la révision du jour)");
  assert.match(PAGE, /setAttribute\("aria-label", `Je m’entraîne\. \$\{BOUTON_ENCORE\}`\)/);
  assert.match(PAGE, /const BOUTON_ENCORE = "Sans risque pour ton étoile\.";/);
  assert.match(PAGE, /\["Je refais les cas", "secondary"/);
  assert.doesNotMatch(PAGE.replace(/\/\/.*$/gm, ""), /Je m’entraîne encore/);
  assert.match(PAGE, /ROLES_ENCORE = Object\.freeze\(\{essai: "Sans aide", dessin: "Avec le schéma", pareil: "Pareil, sans aide"\}\)/);
  assert.match(PAGE, /titre: "Entraînement fini\.",/);
  assert.match(PAGE, /gras\("Ton étoile ne change pas\."\)/);
  // RA-1 : la même étoile partie que Défi conversion.
  assert.match(PAGE, /if \(partie\) etoile\.setAttribute\("stroke-dasharray", "2\.6 2\.2"\);/);
  assert.match(PAGE, /partie \? "#fff8e1"/);
  assert.match(PAGE, /partie \? "partie, à regagner" : "à gagner"/);
  assert.match(CSS, /\.ck-case\.partie \{ border-color: #b97f00; border-style: dashed; background: #fffdf5; \}/);
  // RA-2 : le bloc des étoiles du jour.
  assert.match(PAGE, /"Tes étoiles du jour"/);
  assert.match(PAGE, /gardées" : "gardée"\} sur \$\{reglees\.length\}/);
  assert.match(CSS, /\.ck-etoiles-jour \{/);
  // C3 : un seul bouton après une étoile gagnée.
  assert.doesNotMatch(PAGE.replace(/\/\/.*$/gm, ""), /"Étoile suivante"/);
  // C4 : la notice.
  assert.match(PAGE, /Toutes les ceintures sont ouvertes\. Dans une ligne, les étoiles s’ouvrent l’une après l’autre\./);
});
