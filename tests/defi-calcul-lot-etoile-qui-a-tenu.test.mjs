// Défi calcul, lot « l'étoile qui a tenu » (15/12/2026, étape 3 du plan de
// la relecture de l'audit GPT ; planches T-1 et T-2 validées par Gwenaël le
// 15/12 : la coche verte B ; « proposer les deux, l'élève choisit »). Le
// moteur joué, la page et sa feuille de style lues telles qu'elles sont. Les
// écrans sont joués au navigateur par
// tests/defi-calcul-lot-etoile-qui-a-tenu-ecrans.cjs.
//
//  1. « a tenu » : retrouvée au moins une semaine après (boîte 5 ou plus) ;
//     sa durée (7, 14, 30 jours) ; pas une étoile partie ni une étoile dont
//     une sorte ratée attend ;
//  2. le retour qui la fait monter en boîte 5 ou plus dit `tenu` ;
//  3. la moitié de la séance (5 min sur 10, 7 min 30 sur 15) ;
//  4. la page : la coche de la carte, la phrase du panneau, le bilan, la
//     ligne de « Séance terminée », la pause et ses deux boutons.

import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const PAGE = lire("../outils/calcul_mental/defi_calcul_modules.html");
const CSS = lire("../outils/calcul_mental/defi_calcul.css");
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const PALIER = P.SEUILS.seance.paliers;

const corps = nom => {
  const debut = PAGE.indexOf(`function ${nom}(`);
  assert.ok(debut >= 0, `la page a ${nom}`);
  const suite = PAGE.slice(debut + 10).search(/\n {6}(?:\/\/[^\n]*\n {6})*(?:async )?function |\n {6}const [A-Za-z_]+ = /);
  return PAGE.slice(debut, suite < 0 ? undefined : debut + 10 + suite);
};

// Une étoile gagnée du premier coup le `jour` (elle entre en boîte 4).
function gagnee(parcours, jour) {
  let p = P.ouvrirSeance(parcours, CARTE, {aujourdhui: jour, palier: PALIER, alea: .5});
  const s = P.continuer(p, CARTE, {aujourdhui: jour, palier: PALIER, sansPaquet: true});
  assert.equal(s.type, "etoile");
  const reponses = Array.from({length: CORE.tailleTentative(`${s.module}-${s.niveau}`)}, () => ({juste: true, ms: 2000}));
  const x = P.appliquerTentative(p, {module: s.module, niveau: s.niveau, reponses}, {aujourdhui: jour, carte: CARTE, palier: PALIER});
  assert.ok(!x.refuse);
  return {p: x.parcours, module: s.module, niveau: s.niveau};
}
const etat = (p, module, niveau, jour) => P.etatEtoile(p, CARTE, module, niveau, {aujourdhui: jour, palier: PALIER});

test("1. « a tenu » : boîte 5 ou plus, sa durée", () => {
  assert.equal(P.SEUILS.revision.tenue, 5);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 9, null].map(P.dureeTenue), [0, 0, 0, 0, 0, 7, 14, 30, 30, 0]);
});

test("2. le retour à 7 jours d'une étoile gagnée du premier coup : elle a tenu une semaine", () => {
  const g = gagnee(P.creerParcours(), "2026-12-01");
  assert.equal(g.p.modules[g.module].b[g.niveau - 1], P.SEUILS.revision.duPremierCoup);
  const avant = etat(g.p, g.module, g.niveau, "2026-12-01");
  assert.equal(avant && avant.aTenu, 0, "gagnée, pas encore tenu");
  let p = P.ouvrirSeance(g.p, CARTE, {aujourdhui: "2026-12-08", palier: PALIER, alea: .5});
  const r = P.appliquerRetour(p, {module: g.module, niveau: g.niveau, juste: true, ms: 2000, type: "P", sorte: 1}, {aujourdhui: "2026-12-08", carte: CARTE});
  assert.ok(!r.refuse);
  assert.equal(r.mouvement.monte, true);
  assert.equal(r.mouvement.tenu, 7);
  assert.equal(etat(r.parcours, g.module, g.niveau, "2026-12-09").aTenu, 7);
  // Retrouvée encore 14 jours après : deux semaines.
  p = P.ouvrirSeance(r.parcours, CARTE, {aujourdhui: "2026-12-22", palier: PALIER, alea: .5});
  const r2 = P.appliquerRetour(p, {module: g.module, niveau: g.niveau, juste: true, ms: 2000, type: "P", sorte: 1}, {aujourdhui: "2026-12-22", carte: CARTE});
  assert.equal(r2.mouvement.tenu, 14);
  // Un retour raté (deux faux) : elle part, plus de coche.
  p = P.ouvrirSeance(r2.parcours, CARTE, {aujourdhui: "2027-01-21", palier: PALIER, alea: .5});
  const faux = P.appliquerRetour(p, {module: g.module, niveau: g.niveau, juste: false, ms: 2000, type: "P", sorte: 1}, {aujourdhui: "2027-01-21", carte: CARTE});
  assert.ok(!faux.mouvement.tenu, "un premier faux ne dit rien");
  const part = P.appliquerRetour(faux.parcours, {module: g.module, niveau: g.niveau, juste: false, ms: 2000, type: "P", sorte: 1, deuxieme: true, premierLe: "2027-01-21"}, {aujourdhui: "2027-01-21", carte: CARTE});
  assert.equal(part.mouvement.perdue, true);
  assert.equal(etat(part.parcours, g.module, g.niveau, "2027-01-21").aTenu, 0);
});

test("2 bis. une étoile entrée en boîte 2 : le lendemain, puis 3 jours après, pas encore « a tenu »", () => {
  const g = gagnee(P.creerParcours(), "2026-12-01");
  const ligne = g.p.modules[g.module];
  ligne.b[g.niveau - 1] = 3;
  ligne.e[g.niveau - 1] = "2026-12-04";
  const p = P.ouvrirSeance(g.p, CARTE, {aujourdhui: "2026-12-04", palier: PALIER, alea: .5});
  const r = P.appliquerRetour(p, {module: g.module, niveau: g.niveau, juste: true, ms: 2000, type: "P", sorte: 1}, {aujourdhui: "2026-12-04", carte: CARTE});
  assert.equal(r.mouvement.monte, true);
  assert.equal(r.parcours.modules[g.module].b[g.niveau - 1], 4);
  assert.equal(r.mouvement.tenu, 0, "3 jours : pas encore une semaine");
});

test("3. la moitié de la séance : 300 s sur 10 min, 450 s sur 15", () => {
  assert.equal(P.SEUILS.jour.partSeance, 0.5);
  assert.equal(P.secondesDuPaquet(10), 300);
  assert.equal(P.secondesDuPaquet(15), 450);
  assert.equal(P.secondesDuPaquet(undefined), 300, "le réglage par défaut");
  const jour = "2026-12-15";
  let p = P.ouvrirSeance(P.creerParcours(), CARTE, {aujourdhui: jour, palier: PALIER, alea: .5});
  assert.equal(P.moitieDeSeancePassee(P.creerParcours(), {aujourdhui: jour}), false, "sans séance : rien ne s'arrête");
  assert.equal(P.moitieDeSeancePassee(p, {aujourdhui: jour}), false);
  p = P.noterTemps(p, 299);
  assert.equal(P.moitieDeSeancePassee(p, {aujourdhui: jour}), false);
  assert.equal(P.moitieDeSeancePassee(p, {aujourdhui: jour, enPlus: 1.2}), true, "les secondes pas encore versées comptent");
  p = P.noterTemps(p, 1);
  assert.equal(P.moitieDeSeancePassee(p, {aujourdhui: jour}), true);
});

test("4. la carte : la case se remplit, le fond (une semaine), le fond et la bordure (un mois) ; le panneau : « Elle a tenu : … »", () => {
  const carte = corps("renderCarte");
  assert.ok(carte.includes('bouton.append(dessinEtoile(dessinDe(e)));'));
  assert.ok(carte.includes('if (tenu) bouton.classList.add(...classesTenue(e.aTenu));'));
  assert.ok(carte.includes('`gagnée${tenu === "mois" ? ", a tenu un mois" : tenu ? ", a tenu une semaine" : ""}${revient ? ", dans tes calculs du jour" : ""}`'));
  // La flèche : toute étoile qui a au moins un calcul aujourd'hui ; la ligne
  // « 28 calculs du jour, sur 7 étoiles ».
  assert.ok(carte.includes('const revient = !MODE_PROF && e.etat === "gagnee" && duJour.etoiles.has(cleDe(e.module, e.niveau));'));
  assert.ok(corps("calculsDuJourParEtoile").includes("PARCOURS.tirerCalculsDuJour(parcours, CARTE,"));
  assert.ok(corps("calculsDuJourParEtoile").includes("calculs += q.premier ? PARCOURS.SEUILS.retour.premierCalculs : 1;"));
  assert.ok(carte.includes('$("carte-reviennent").textContent = reviennent ? texteDuJour(duJour.calculs, reviennent) : "";'));
  assert.ok(!PAGE.includes("cocheTenue"), "plus de coche (planche T-3)");
  // (24/12/2026, dessin C : plus de rayons ni d'étoile orange.)
  assert.ok(!PAGE.includes("etoileTenue") && !PAGE.includes("#ff9d1c"), "plus de rayons");
  assert.ok(PAGE.includes('const classesTenue = jours => ({mois: ["a-tenu", "mois"], semaine: ["a-tenu"]})[niveauTenu(jours)] || [];'));
  assert.ok(corps("etoileEnCase").includes('petite.append(dessinEtoile("gagnee", taille));'), "la même étoile dorée partout");
  assert.ok(corps("ouvrirPanneau").includes("etoileEnCase(30, e.aTenu)"));
  assert.match(PAGE, /const niveauTenu = jours => \(jours >= 30 \? "mois" : jours >= 7 \? "semaine" : ""\);/);
  assert.ok(CSS.includes("--case-gagnee: #e6e2d6; --case-semaine: #ffedb0; --case-mois: #ffdf85; --case-mois-bord: #b87f00;"), "les couleurs, au même endroit");
  for (const c of [".ck-case.gagnee", ".ck-petite-case"]) {
    assert.ok(CSS.includes(`${c}.a-tenu { border-color: var(--case-semaine); background: var(--case-semaine); }`), `${c} : le fond`);
    assert.ok(CSS.includes(`${c}.a-tenu.mois { border-color: var(--case-mois-bord); background: var(--case-mois); }`), `${c} : le fond et la bordure`);
  }
  assert.ok(PAGE.includes('corps.unshift(phrasePanneau(fort, ` tu l’as retrouvée ${dureeTenue(e.aTenu, true)} après.`));'));
});

test("4 bis. le bilan et « Séance terminée »", () => {
  const bloc = corps("blocEtoilesDuJour");
  assert.ok(bloc.includes('soude(`${tenues} ${tenues > 1 ? "ont" : "a"} tenu une semaine ou plus\\u00a0!`)'));
  assert.ok(bloc.includes("duree.textContent = `A tenu ${dureeTenue(e.tenu)}`;"));
  assert.ok(bloc.includes("ligne.append(etoileEnCase(22, e.tenu), nom, quand);"));
  const fin = corps("renderFinDeSeance");
  assert.ok(fin.includes('tenues > 1 ? `${tenues} étoiles ont tenu` : "1 étoile a tenu"'));
  assert.ok(fin.indexOf('"Mes calculs du jour"') < fin.indexOf("étoiles ont tenu"), "juste après Mes calculs du jour");
  assert.ok(corps("noterRetour").includes("etoiles[cle] = m.rate || m.perdue ? 0 : m.tenu > 0 ? 2 : 1;"));
  assert.ok(corps("garderRetrouves").includes("tenues: r.tenues || 0"), "gardé dans l'onglet (rechargement)");
});

test("4 ter. la pause : entre deux étoiles, le paquet de la séance seulement, deux boutons", () => {
  const pause = corps("pauseDuPaquet");
  assert.ok(pause.includes('if (serie.genre !== "jour" || !serie.plafond || serie.perimee) return false;'));
  assert.ok(pause.includes("if (!ici || !suite || suite.deuxieme) return false;"), "jamais avant un 2e calcul");
  assert.ok(pause.includes("if (meme(ici, suite) && (suite.premier || ici.premier)) return false;"), "jamais au milieu d'un premier retour");
  assert.ok(corps("continuerSeance").includes("lancerCalculsDuJour({plafond: true})"), "le paquet de la séance");
  assert.ok(corps("boutonEncoreDuJour").includes("lancerDepuisCarte(lancerCalculsDuJour)"), "« Encore » : pas de pause");
  const bilan = corps("renderBilanDuJour");
  // (Lot « après les calculs du jour », 20/12/2026 : « Calculs du jour : faits ! » quand il reste du temps pour une étoile.)
  assert.ok(bilan.includes('titre: pause ? "La moitié de ta séance est passée." : resteMin ? "Calculs du jour : faits !" : "Tes calculs du jour sont faits."'));
  const finir = corps("boutonFinirDuJour");
  assert.ok(finir.includes('soude("Finir mes calculs du jour")'));
  assert.ok(finir.includes("questions: restantes.slice()"), "les calculs qui restaient, tels quels");
  assert.ok(!finir.includes("plafond"), "sans pause cette fois");
});
