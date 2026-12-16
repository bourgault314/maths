// Lot « les retours » de Défi calcul (07/12/2026) : la règle des retours en
// 9 points (vision-finale/REGLE-DES-RETOURS.md), planches R-1 à R-5 validées
// par Gwenaël le 07/12 :
//  1. Le paquet du jour compte des POINTS (30 au plus ; une étoile de
//     l'étage 7 ou plus — la 5e, la 4e — en vaut 2) au lieu de 10 étoiles.
//  2. L'ordre : les sortes ratées la veille, les calculs qui comptent, puis
//     les AUTRES sortes des étoiles (les plus anciennes d'abord, chacune son
//     tour) ; elles ne font jamais monter l'étoile.
//  3. Une autre sorte ratée, puis retrouvée au 2e calcul : l'étoile garde sa
//     boîte et revient demain pour cette sorte seulement (X_RATE), sans
//     monter ; juste, elle reprend sa place.
//  4. Le « tour complet » passe par le compteur `g` (une carte par calcul
//     posé ; tour = CORE.tourDeRetour), sans changer de format (version 19).
//  5. La page : le nom de l'étoile au-dessus du calcul, « Un autre pareil,
//     pour vérifier. », le bilan avec « Encore des calculs du jour », la
//     ligne « N étoiles reviennent aujourd'hui », la date du retour dans le
//     panneau, le mode d'essai « Jour suivant ».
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

const X_RATE = 1;
const X_SECOND = 2;
// (Lot CP « Jusqu'à 20 » : « Doubles jusqu'à 10 » attend maintenant « 10 + un chiffre » — Kévin l'a gagnée avant.)
const KEVIN = ["A1-1", "A1-4", "A1-5", "A10-1", "A2-1", "A1-2", "M1-1", "R1-1", "R2-1", "C2-1", "D11-2", "D13-1", "X1-1"];

function gagner(p, cle, jour) {
  const [module, n] = cle.split("-");
  const reponses = Array.from({length: CORE.tailleTentative(cle)}, () => ({juste: true, ms: 2000}));
  const r = P.appliquerTentative(p, {module, niveau: Number(n), reponses}, {aujourdhui: jour, carte: CARTE, palier: 8});
  assert.ok(!r.refuse, `${cle} : ${r.refuse}`);
  return r.parcours;
}
function kevin(jour = "2026-12-07") {
  let p = P.creerParcours();
  KEVIN.forEach(cle => { p = gagner(p, cle, jour); });
  return p;
}

test("la table des tours est celle que le noyau calcule, pour toutes les étoiles", () => {
  const cles = CARTE.ordre;
  assert.ok(cles.length > 200);
  cles.forEach(cle => assert.equal(CORE.tourDeRetour(cle), CORE.tourDeRetourCalcule(cle), cle));
  cles.forEach(cle => assert.ok(CORE.tourDeRetour(cle) >= 1 && CORE.tourDeRetour(cle) <= P.SEUILS.sortes, cle));
});

test("pas de nouveau format : la version reste 19", () => {
  assert.equal(P.VERSION, 28) /* (lot « la seconde complète » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */;
  assert.equal(P.SEUILS.jour.paquet, 30);
  assert.equal(P.SEUILS.jour.dur, 2);
});

test("le paquet de Kévin : 30 points, les calculs qui comptent avant les autres sortes", () => {
  let p = kevin();
  const J = "2026-12-14";
  p = P.ouvrirSeance(p, CARTE, {aujourdhui: J, palier: 8});
  const paquet = P.tirerCalculsDuJour(p, CARTE, {aujourdhui: J, palier: 8});
  const points = paquet.reduce((s, e) => s + e.points, 0);
  assert.ok(points <= 30, `${points} points`);
  const comptes = paquet.filter(e => e.role === "compte");
  assert.equal(comptes.length, KEVIN.length, "chaque étoile revenue a son calcul qui compte");
  const premierAutre = paquet.findIndex(e => e.role === "autre");
  assert.ok(premierAutre > 0, "il reste de la place pour d'autres sortes");
  assert.ok(paquet.slice(premierAutre).every(e => e.role === "autre"), "les autres sortes viennent après");
  // Une étoile de 5e (étage 7 ou plus) vaut 2 points.
  assert.ok(paquet.some(e => e.points === 2) && paquet.some(e => e.points === 1));
  // Les autres sortes d'une même étoile : des cartes qui se suivent.
  const parEtoile = new Map();
  paquet.filter(e => e.role === "autre").forEach(e => {
    const cle = `${e.module}-${e.niveau}`;
    const liste = parEtoile.get(cle) || [];
    liste.push(e.carte);
    parEtoile.set(cle, liste);
  });
  parEtoile.forEach((cartes, cle) => cartes.forEach((c, i) => i && assert.equal(c, cartes[i - 1] + 1, cle)));
});

test("une autre sorte juste ne fait pas monter l'étoile, mais avance son tour", () => {
  let p = kevin();
  const J = "2026-12-14";
  const avant = p.modules.A1;
  const r = P.appliquerAutre(p, {module: "A1", niveau: 1, juste: true, sorte: 1}, {aujourdhui: J, carte: CARTE});
  assert.ok(!r.refuse);
  const apres = r.parcours.modules.A1;
  assert.equal(apres.b[0], avant.b[0]);
  assert.equal(apres.e[0], avant.e[0]);
  assert.equal(apres.g[0], avant.g[0] + 1);
  assert.equal(r.mouvement.monte, false);
});

test("une autre sorte ratée puis retrouvée : l'étoile garde sa boîte et revient demain pour elle seule", () => {
  let p = kevin();
  const J = "2026-12-14";
  // Le calcul qui compte de R1-1, juste : l'étoile monte.
  let r = P.appliquerRetour(p, {module: "R1", niveau: 1, juste: true, type: "P", ms: 2000, sorte: 1}, {aujourdhui: J, carte: CARTE});
  p = r.parcours;
  assert.equal(r.mouvement.monte, true);
  const boite = p.modules.R1.b[0];
  // Une autre sorte, fausse : un 2e calcul pareil est attendu.
  r = P.appliquerAutre(p, {module: "R1", niveau: 1, juste: false, sorte: 3}, {aujourdhui: J, carte: CARTE});
  p = r.parcours;
  assert.equal(r.mouvement.secondAVenir, true);
  assert.ok(p.modules.R1.x[0] & X_SECOND);
  assert.ok(p.modules.R1.x[0] & X_RATE, "l'étoile avait sa place : X_RATE");
  // Le 2e, juste : demain, cette sorte, sans monter.
  r = P.appliquerRetour(p, {module: "R1", niveau: 1, juste: true, deuxieme: true, premierLe: J, type: "P", sorte: 3}, {aujourdhui: J, carte: CARTE});
  p = r.parcours;
  assert.equal(r.mouvement.accident, true);
  assert.equal(p.modules.R1.b[0], boite);
  assert.equal(p.modules.R1.e[0], P.ajouterJours(J, 1));
  // Demain : elle vient en tête, « rate », de la sorte ratée.
  const J2 = P.ajouterJours(J, 1);
  const paquet = P.tirerCalculsDuJour(p, CARTE, {aujourdhui: J2, palier: 8, maximum: 30});
  assert.equal(paquet[0].module, "R1");
  assert.equal(paquet[0].role, "rate");
  // Juste : elle reprend sa place (sa boîte, son délai compté d'aujourd'hui).
  r = P.appliquerRetour(p, {module: "R1", niveau: 1, juste: true, type: "P", ms: 2000, sorte: paquet[0].sorte}, {aujourdhui: J2, carte: CARTE});
  assert.equal(r.mouvement.tient, true);
  assert.equal(r.mouvement.monte, false);
  assert.equal(r.parcours.modules.R1.b[0], boite);
  assert.equal(r.parcours.modules.R1.e[0], P.echeanceDeBoite(boite, J2));
  assert.equal(r.parcours.modules.R1.x[0] & X_RATE, 0);
});

test("la sorte ratée qui revient le lendemain ne prend pas la carte suivante du tour (aucune sorte sautée)", () => {
  // (Étude des profils du 07/12 : avant, la sorte rejouée avançait le
  // compteur — la sorte de la carte sautée ne revenait jamais.)
  let p = kevin();
  const J = "2026-12-14";
  let r = P.appliquerRetour(p, {module: "R1", niveau: 1, juste: false, type: "P", ms: 2000, sorte: 2}, {aujourdhui: J, carte: CARTE});
  p = r.parcours;
  const g1 = p.modules.R1.g[0];
  r = P.appliquerRetour(p, {module: "R1", niveau: 1, juste: true, deuxieme: true, premierLe: J, type: "P", sorte: 2}, {aujourdhui: J, carte: CARTE});
  p = r.parcours;
  assert.equal(p.modules.R1.g[0], g1, "le 2e calcul ne prend pas de carte");
  const J2 = P.ajouterJours(J, 1);
  const paquet = P.tirerCalculsDuJour(p, CARTE, {aujourdhui: J2, palier: 8, maximum: 30});
  const tire = paquet.find(t => t.module === "R1");
  assert.equal(tire.role, "rate");
  assert.equal(tire.sorte, 2);
  r = P.appliquerRetour(p, {module: "R1", niveau: 1, juste: true, type: "P", ms: 2000, sorte: 2}, {aujourdhui: J2, carte: CARTE});
  p = r.parcours;
  assert.equal(p.modules.R1.g[0], g1, "la sorte rejouée ne prend pas de carte");
  // Faux puis retrouvé le lendemain : pas de carte non plus.
  let q = kevin();
  q = P.appliquerRetour(q, {module: "R1", niveau: 1, juste: false, type: "P", ms: 2000, sorte: 2}, {aujourdhui: J, carte: CARTE}).parcours;
  q = P.appliquerRetour(q, {module: "R1", niveau: 1, juste: true, deuxieme: true, premierLe: J, type: "P", sorte: 2}, {aujourdhui: J, carte: CARTE}).parcours;
  const g2 = q.modules.R1.g[0];
  q = P.appliquerRetour(q, {module: "R1", niveau: 1, juste: false, type: "P", ms: 2000, sorte: 2}, {aujourdhui: J2, carte: CARTE}).parcours;
  assert.equal(q.modules.R1.g[0], g2);
  // Le retour suivant, normal, prend bien la carte suivante.
  const J3 = p.modules.R1.e[0];
  r = P.appliquerRetour(p, {module: "R1", niveau: 1, juste: true, type: "P", ms: 2000, sorte: 1}, {aujourdhui: J3, carte: CARTE});
  assert.equal(r.parcours.modules.R1.g[0], g1 + 1);
});

test("une autre sorte ratée deux fois : l'étoile part", () => {
  let p = kevin();
  const J = "2026-12-14";
  p = P.appliquerAutre(p, {module: "A1", niveau: 1, juste: false, sorte: 2}, {aujourdhui: J, carte: CARTE}).parcours;
  const r = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: false, deuxieme: true, premierLe: J, type: "F", sorte: 2}, {aujourdhui: J, carte: CARTE});
  assert.equal(r.mouvement.perdue, true);
  assert.equal(r.parcours.modules.A1.b[0], 0);
});

test("une autre sorte périmée (un 2e calcul attend déjà) est refusée", () => {
  let p = kevin();
  const J = "2026-12-14";
  p = P.appliquerAutre(p, {module: "A1", niveau: 1, juste: false, sorte: 2}, {aujourdhui: J, carte: CARTE}).parcours;
  const r = P.appliquerAutre(p, {module: "A1", niveau: 1, juste: true, sorte: 2}, {aujourdhui: J, carte: CARTE});
  assert.equal(r.refuse, "perime");
  assert.equal(P.appliquerAutre(P.creerParcours(), {module: "A1", niveau: 1, juste: true}, {aujourdhui: J, carte: CARTE}).refuse, "pasGagnee");
});

test("le paquet se décompte en points, et « encore » dit ce qui reste", () => {
  let p = kevin();
  const J = "2026-12-14";
  p = P.commencerPaquet(p, CARTE, {aujourdhui: J, palier: 8});
  const debut = p.seance.p[P.PLAN.paquet];
  assert.ok(debut > 0 && debut <= 30);
  const paquet = P.tirerCalculsDuJour(p, CARTE, {aujourdhui: J, palier: 8});
  const e = paquet.find(x => x.role === "compte" && x.points === 2);
  p = P.appliquerRetour(p, {module: e.module, niveau: e.niveau, juste: true, type: "P", ms: 2000, sorte: 1}, {aujourdhui: J, carte: CARTE}).parcours;
  assert.equal(p.seance.p[P.PLAN.paquet], debut - 2);
  const etat = P.etatSeance(p, CARTE, {aujourdhui: J, palier: 8});
  assert.ok(Number.isInteger(etat.encore) && etat.encore >= 0);
  assert.ok(Number.isInteger(etat.reviennent));
});

test("un jour sans étoile due : les autres sortes en attente remplissent le paquet, une étoile après l'autre, 3 au plus par étoile", () => {
  let p = kevin();
  const J = "2026-12-14";
  // Tout juste ce jour-là.
  P.tirerCalculsDuJour(P.ouvrirSeance(p, CARTE, {aujourdhui: J, palier: 8}), CARTE, {aujourdhui: J, palier: 8}).forEach(e => {
    p = e.role === "autre"
      ? P.appliquerAutre(p, {module: e.module, niveau: e.niveau, juste: true, sorte: 1}, {aujourdhui: J, carte: CARTE}).parcours
      : P.appliquerRetour(p, {module: e.module, niveau: e.niveau, juste: true, type: "P", ms: 2000, sorte: 1}, {aujourdhui: J, carte: CARTE}).parcours;
  });
  const J2 = P.ajouterJours(J, 1);
  const paquet = P.tirerCalculsDuJour(p, CARTE, {aujourdhui: J2, palier: 8, maximum: 30});
  assert.ok(paquet.every(e => e.role === "autre"), "aucune étoile n'est due demain");
  assert.ok(paquet.reduce((s, e) => s + e.points, 0) <= 30);
  // (Choix de Gwenaël du 07/12, après l'étude des profils : 3 autres
  // sortes au plus par étoile dans un paquet.)
  assert.equal(P.SEUILS.jour.autresParEtoile, 3);
  const parEtoile = new Map();
  paquet.forEach(e => parEtoile.set(`${e.module}-${e.niveau}`, (parEtoile.get(`${e.module}-${e.niveau}`) || 0) + 1));
  assert.ok(paquet.length > 0);
  assert.ok([...parEtoile.values()].every(n => n <= 3), JSON.stringify([...parEtoile]));
});

test("la page : le nom de l'étoile, le pareil, le bilan, la carte, le panneau, le mode d'essai", () => {
  assert.match(PAGE, /id="nom-etoile" class="dc-nom-etoile"/);
  assert.match(PAGE, /Un autre pareil, pour vérifier\./);
  assert.doesNotMatch(PAGE, /"Un autre, pour vérifier\."/);
  assert.match(PAGE, /Encore des calculs du jour/);
  assert.match(PAGE, /si tu veux, un autre paquet/);
  assert.match(PAGE, /il revient demain/);
  assert.match(PAGE, /id="carte-reviennent"/);
  assert.match(PAGE, /calcul\$\{calculs > 1 \? "s" : ""\} du jour, sur \$\{etoiles\} étoile/); // (lot « l’étoile qui a tenu » : « 28 calculs du jour, sur 7 étoiles »)
  assert.match(PAGE, /Avant : tes calculs du jour, \$\{m\} minute/);
  assert.match(PAGE, /Elle revient ", date, ", dans tes calculs du jour\./);
  assert.match(PAGE, /id="essai-bandeau"/);
  assert.match(PAGE, /Jour suivant →/);
  assert.match(PAGE, /Essai : gagner cette étoile sans jouer/);
  assert.match(PAGE, /PARCOURS\.appliquerAutre\(/);
  // La flèche bleue sur l'étoile qui revient (Gwenaël, 07/12 : l'élève arrive sur la carte) ; pas de point sur les onglets.
  assert.match(PAGE, /function flecheDuRetour\(\)/);
  assert.match(PAGE, /const revient = !MODE_PROF && e\.etat === "gagnee" && duJour\.etoiles\.has\(cleDe\(e\.module, e\.niveau\)\);/); // (lot « l’étoile qui a tenu » : toute étoile qui a un calcul aujourd’hui)
  assert.match(CSS, /\.ck-revient \{/);
  assert.doesNotMatch(PAGE, /ce-point|ck-point-onglet/);
  assert.match(CSS, /\.dc-nom-etoile \{/);
  assert.match(CSS, /\.ck-encore-jour \{/);
  assert.match(CSS, /\.essai-bandeau \{/);
  // Le mode d'essai n'est jamais pour un élève, ni avec le mode professeur.
  assert.match(PAGE, /const ESSAI_DEMANDE = !eleveDansOnglet && REQUETE\.get\("essai"\) === "1";/);
  assert.match(PAGE, /const MODE_PROF = !eleveDansOnglet && !ESSAI_DEMANDE/);
});

// ---------------------------------------------------- relecture de Codex (07/12)

test("Codex 2 — deux appareils : une carte déjà jouée ailleurs, ou le 2e calcul d'une autre sorte, est périmé", () => {
  let p = kevin();
  const J = "2026-12-14";
  const g = p.modules.A1.g[0];
  // Le calcul qui compte posé sur une carte déjà passée : refusé, rien ne bouge.
  let r = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: true, type: "F", ms: 2000, sorte: 1, carte: g - 1}, {aujourdhui: J, carte: CARTE});
  assert.equal(r.refuse, "perime");
  r = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: true, type: "F", ms: 2000, sorte: 1, carte: g}, {aujourdhui: J, carte: CARTE});
  assert.ok(!r.refuse);
  p = r.parcours;
  // Une autre sorte : la carte suivante seulement.
  const g2 = p.modules.A1.g[0];
  assert.equal(P.appliquerAutre(p, {module: "A1", niveau: 1, juste: true, sorte: 1, carte: g2 + 1}, {aujourdhui: J, carte: CARTE}).refuse, "perime");
  r = P.appliquerAutre(p, {module: "A1", niveau: 1, juste: false, sorte: 2, carte: g2}, {aujourdhui: J, carte: CARTE});
  assert.ok(!r.refuse);
  p = r.parcours;
  // Le 2e calcul attend la sorte 2 : un 2e calcul d'une autre sorte (resté
  // à l'écran d'un autre appareil) est périmé, l'étoile ne part pas.
  r = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: false, deuxieme: true, premierLe: J, type: "F", sorte: 3}, {aujourdhui: J, carte: CARTE});
  assert.equal(r.refuse, "perime");
  assert.ok(r.parcours.modules.A1.b[0] > 0);
  r = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: false, deuxieme: true, premierLe: J, type: "F", sorte: 2}, {aujourdhui: J, carte: CARTE});
  assert.equal(r.mouvement.perdue, true);
});

test("Codex 3 — une étoile par cœur : le retour du lendemain porte sur le fait raté", () => {
  assert.equal(CORE.parFaits("M4-3"), true);
  assert.equal(CORE.parFaits("R1-1"), false);
  for (let compteur = 0; compteur < 11; compteur += 1) {
    const premier = CORE.calculDeRetour("M4-3", {jour: "2026-12-14", empreinte: 12345, compteur});
    const fait = CORE.numeroDeRetour(premier);
    assert.ok(fait > 0, premier.texte);
    // (Correctif « pour vérifier », 09/12 : le 2e calcul tout de suite
    // prend un AUTRE fait — tests/defi-calcul-correctif-pour-verifier ; le
    // retour du lendemain reste sur le fait raté.)
    const demain = CORE.calculDeRetour("M4-3", {jour: "2026-12-15", empreinte: 12345, compteur: compteur + 5, sorte: fait});
    assert.equal(CORE.numeroDeRetour(demain), fait, `${premier.texte} puis demain ${demain.texte}`);
  }
  // Une étoile de méthode garde ses sortes (numeroDeSorte).
  const c = CORE.calculDeRetour("R1-1", {jour: "2026-12-14", empreinte: 1, compteur: 0});
  assert.equal(CORE.numeroDeRetour(c), CORE.numeroDeSorte(c));
});

test("Codex gênant 1 — une autre sorte ratée puis retrouvée, l'étoile due demain : demain, elle ne monte pas", () => {
  let p = kevin();
  const J = "2026-12-14";
  p = P.appliquerRetour(p, {module: "R1", niveau: 1, juste: true, type: "P", ms: 2000, sorte: 1}, {aujourdhui: J, carte: CARTE}).parcours;
  const boite = p.modules.R1.b[0];
  // L'étoile revient demain de toute façon (on rapproche son échéance).
  p.modules.R1.e[0] = P.ajouterJours(J, 1);
  p = P.appliquerAutre(p, {module: "R1", niveau: 1, juste: false, sorte: 3}, {aujourdhui: J, carte: CARTE}).parcours;
  assert.ok(p.modules.R1.x[0] & X_RATE);
  p = P.appliquerRetour(p, {module: "R1", niveau: 1, juste: true, deuxieme: true, premierLe: J, type: "P", sorte: 3}, {aujourdhui: J, carte: CARTE}).parcours;
  const r = P.appliquerRetour(p, {module: "R1", niveau: 1, juste: true, type: "P", ms: 2000, sorte: 3}, {aujourdhui: P.ajouterJours(J, 1), carte: CARTE});
  assert.equal(r.mouvement.monte, false);
  assert.equal(r.parcours.modules.R1.b[0], boite);
});

test("Codex gênant 2 — un 2e calcul qui attend après le dernier point : la reprise le propose, il ne coûte rien", () => {
  let p = kevin();
  const J = "2026-12-14";
  p = P.commencerPaquet(P.ouvrirSeance(p, CARTE, {aujourdhui: J, palier: 8}), CARTE, {aujourdhui: J, palier: 8});
  p.seance.p[3] = 1; // le dernier point du paquet
  p = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: false, type: "F", ms: 2000, sorte: 1}, {aujourdhui: J, carte: CARTE}).parcours;
  assert.equal(p.seance.p[3], 0);
  const repris = P.normaliserParcours(JSON.parse(JSON.stringify(p)), {aujourdhui: J});
  const s = P.etatSeance(repris, CARTE, {aujourdhui: J, palier: 8});
  assert.equal(s.continuer.type, "paquet", "« Continuer » reprend le paquet");
  const paquet = P.tirerCalculsDuJour(P.commencerPaquet(repris, CARTE, {aujourdhui: J, palier: 8}), CARTE, {aujourdhui: J, palier: 8});
  assert.deepEqual(paquet.map(e => [e.module, e.niveau, e.second, e.points]), [["A1", 1, true, 0]]);
});

test("les garanties d'avant (K1, P1), en points : ce qui n'est pas joué reste dû, la reprise ne regonfle pas le paquet, la 2e séance n'impose rien, le 7e jour", () => {
  const J = "2026-12-14";
  const etage = new Map();
  CARTE.modules.forEach(m => m.paliers.forEach((e, i) => etage.set(`${m.id}-${i + 1}`, e)));
  const cles = CARTE.ordre.filter(c => etage.get(c) <= 2).slice(0, 40);
  let p = P.creerParcours();
  cles.forEach(cle => { p = gagner(p, cle, "2026-12-07"); });
  p = P.commencerPaquet(P.ouvrirSeance(p, CARTE, {aujourdhui: J, palier: 8}), CARTE, {aujourdhui: J, palier: 8});
  const paquet = P.tirerCalculsDuJour(p, CARTE, {aujourdhui: J, palier: 8});
  assert.ok(paquet.reduce((s, e) => s + e.points, 0) <= 30);
  // Trois calculs, puis la page est fermée : le paquet ne se regonfle pas.
  const comptes = paquet.filter(e => e.role === "compte");
  comptes.slice(0, 3).forEach(e => { p = P.appliquerRetour(p, {module: e.module, niveau: e.niveau, juste: true, type: "F", ms: 2000, sorte: 1}, {aujourdhui: J, carte: CARTE}).parcours; });
  const repris = P.normaliserParcours(JSON.parse(JSON.stringify(p)), {aujourdhui: J});
  const reste = P.tirerCalculsDuJour(P.commencerPaquet(repris, CARTE, {aujourdhui: J, palier: 8}), CARTE, {aujourdhui: J, palier: 8});
  assert.ok(reste.reduce((s, e) => s + e.points, 0) <= 27, "le paquet ne se regonfle pas");
  // Fini sans tout jouer : ce qui n'est pas joué reste dû demain.
  p = P.terminerCalculsDuJour(p, {aujourdhui: J, carte: CARTE, palier: 8}).parcours;
  const encoreDues = P.tirerCalculsDuJour(p, CARTE, {aujourdhui: P.ajouterJours(J, 1), palier: 8, maximum: 999}).filter(e => e.role !== "autre" && p.modules[e.module].e[e.niveau - 1] <= J);
  assert.equal(encoreDues.length, cles.length - 3);
  // Une 2e séance le même jour : rien d'imposé.
  p = P.fermerSeance(p, CARTE, {aujourdhui: J, palier: 8, force: true}).parcours;
  p = P.ouvrirSeance(p, CARTE, {aujourdhui: J, palier: 8});
  const s = P.etatSeance(p, CARTE, {aujourdhui: J, palier: 8});
  assert.equal(s.obligatoire, 0);
  assert.notEqual(s.continuer.type, "paquet");
  // Gagnées du premier coup le 7 : rien les 6 jours suivants, tout le 7e.
  let q = P.creerParcours();
  cles.forEach(cle => { q = gagner(q, cle, "2026-12-07"); });
  for (let n = 1; n < 7; n += 1) assert.equal(P.etatSeance(q, CARTE, {aujourdhui: P.ajouterJours("2026-12-07", n), palier: 8}).obligatoire, 0, `jour ${n}`);
  const s7 = P.etatSeance(q, CARTE, {aujourdhui: J, palier: 8});
  assert.ok(s7.obligatoire > 0 && s7.obligatoire <= 30);
  assert.equal(s7.reviennent, cles.length);
});

test("Codex 1, 2, 3 et gênant 4 dans la page : cartes dans l'ordre, carte et sorte attendue envoyées, le fait, pas de visite comptée en essai", () => {
  assert.match(PAGE, /autresEnOrdre/);
  assert.match(PAGE, /noterAutre\(serie, question\.calcul, juste, cause, question\.carte\)/);
  assert.match(PAGE, /sorteAttendue: CORE\.numeroDeRetour\(question\.calcul\)/);
  assert.match(PAGE, /memeSorte: true, autreFait: true/);
  assert.match(PAGE, /sorte: CORE\.numeroDeRetour\(calcul\)/);
  assert.match(PAGE, /if \(ESSAI_DEMANDE\) \{\s*try \{ window\.sessionStorage\.setItem\("mathsgo-compteur-taire", "1"\)/);
});
