// Défi calcul, lot correctif du 28/11 « l'élève » (écrit le 29/11/2026).
// Décisions de Gwenaël (28/11 au soir et 29/11 au matin, questions à choix,
// options recommandées) et audits Codex du 28/11 : vieux code (B1, B2, B3,
// G1, G3, G4, G6), toutes les étoiles, Safari.
//  1. « J'apprends » finit toujours : UNE règle de fin (5 justes sur les 6
//     derniers sans aide), la même pour le compteur, la fin de la série et
//     l'enregistrement ; la variété des calculs devient un objectif du
//     tirage (toutes les sortes dans la fin de série, jamais plus de 3
//     calculs sans aide de suite avec le même opérande) ;
//  2. « Je tente » et « J'apprends » toujours côte à côte, sans limite ;
//     plus de mise de côté de 7 jours (le signal « à voir en classe »
//     reste) ; un arrêt n'est écrit que si le suivi le déclare ;
//  3. un retour raté (deux calculs faux) : l'étoile part tout de suite ;
//  4. les textes ; 5. Safari et iPad (croix, double-tap, boulier).

import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const lire = chemin => fs.readFileSync(new URL(chemin, import.meta.url), "utf8");
const PAGE = lire("../outils/calcul_mental/defi_calcul_modules.html");
const CSS = lire("../outils/calcul_mental/defi_calcul.css");
const AIDES = lire("../outils/calcul_mental/defi_calcul_aides.js");
const J = "2026-11-30";
const plus = n => P.ajouterJours(J, n);
const de = cle => { const [module, niveau] = cle.split("-"); return {module, niveau: Number(niveau)}; };
const o = (jour, seance = false) => ({aujourdhui: jour, carte: CARTE, seance, source: 7});
const six = () => Array.from({length: 6}, () => ({juste: true, ms: 1500}));
const deuxFaux = () => [{juste: false, ms: 1500}, {juste: false, ms: 1500}];
const exiger = (r, quoi) => { assert.equal(r.refuse, undefined, `${quoi} : ${r.refuse}`); return r.parcours; };
const tenter = (p, cle, jour, reponses) => P.appliquerTentative(p, Object.assign(de(cle), {reponses}), o(jour));
const serie = (p, cle, jour, reponses) => P.appliquerSerie(p, Object.assign(de(cle), {genre: "apprends", reponses}), o(jour));
const etat = (p, cle, jour = J) => P.etatEtoile(p, CARTE, de(cle).module, de(cle).niveau, {aujourdhui: jour});
const ligne = (p, cle, jour = J) => { const {module, niveau} = de(cle); const l = P.normaliserParcours(p, {aujourdhui: jour}).modules[module]; return {b: l.b[niveau - 1], e: l.e[niveau - 1], r: l.r[niveau - 1], ar: l.ar[niveau - 1], pe: l.pe[niveau - 1]}; };
const seul = juste => ({juste, outil: "aucun"});
const dessin = juste => ({juste, outil: "image"});

// ------------------------------------------------------------ 1. une seule règle de fin

test("J'apprends : réussi dès 5 justes sur les 6 derniers sans aide — les sortes et les écritures ne comptent plus", () => {
  // Le cas d'Axelle (A10-2) et de l'audit (M3-1, 25 justes sur 25) : la page
  // passait toutesFormesVues: false, et le moteur ne finissait jamais.
  const cinq = [dessin(true), dessin(true), seul(true), seul(true), seul(true), seul(true), seul(true)];
  // (Lot « parcours d'une étoile » : J'apprends ne gagne plus l'étoile — la
  // règle des 5 sur 6 reste celle de « Je m'entraîne ».)
  assert.equal(P.suivreEntrainement(cinq, {genre: "apprends", depart: 1, toutesFormesVues: false}).reussi, false, "J'apprends ne gagne plus");
  for (const genre of ["entraine"]) {
    const s = P.suivreEntrainement(cinq, {genre, depart: 1, toutesFormesVues: false});
    assert.equal(s.reussi, true, `${genre} : 5 justes sur 5, l'option ignorée`);
    assert.equal(s.fini, true);
    assert.equal(`${s.justesDeSuite}/${s.sur}`, "5/5");
  }
  // « 5 justes sur 6 » au compteur = fini, avec un faux au milieu.
  const avecUnFaux = [seul(true), seul(false), dessin(true), seul(true), seul(true), seul(true), seul(true)];
  const s = P.suivreEntrainement(avecUnFaux, {genre: "entraine", depart: 2});
  assert.equal(`${s.justesDeSuite}/${s.sur}`, "5/6");
  assert.equal(s.reussi, true, "le compteur dit 5 sur 6 : la série s'arrête, l'étoile est gagnée");
  // Et la page ne passe plus la règle cachée.
  assert.doesNotMatch(PAGE, /toutesFormesVues|toutesSortesCouvertes|sortesDeLaFin|amenerSorteManquante/);
  assert.match(PAGE, /serie\.regles = reglesEntrainement\(serie\);/);
});

test("J'apprends enregistre sans gagner (lot « parcours d'une étoile ») : 5 justes sur 6, l'étoile n'est pas gagnée (le moteur ignore toutesFormesVues)", () => {
  const p = P.creerParcours();
  const reponses = [dessin(true), dessin(true), seul(true), seul(true), seul(true), seul(true), seul(true)];
  const r = P.appliquerSerie(p, Object.assign(de("A1-1"), {genre: "apprends", reponses, toutesFormesVues: false}), o(J));
  assert.equal(r.refuse, undefined);
  assert.equal(r.verdict.reussi, false);
  assert.ok(!r.evenements.some(e => e.type === "gagnee"));
  assert.equal(ligne(r.parcours, "A1-1").b, 0, "pas en boîte : l'étoile se gagne à « Je tente »");
});

test("vieux code G3 : une série remise avant sa fin n'écrit aucun arrêt", () => {
  const p = P.creerParcours();
  const r = serie(p, "A1-1", J, [dessin(true)]);
  assert.equal(r.verdict.reussi, false);
  assert.ok(!r.evenements.some(e => e.type === "arrete"), "pas d'arrêt");
  assert.equal(ligne(r.parcours, "A1-1").ar, 0, "rien d'écrit");
});

test("J'apprends arrêté au bout des SEUILS.apprends.maximum calculs (40 depuis le lot « parcours d'une étoile ») : « pause » ; au 3e arrêt, « à voir en classe » pour le professeur, mais l'étoile reste jouable (plus de 7 jours d'attente)", () => {
  let p = P.creerParcours();
  const vingtCinq = Array.from({length: P.SEUILS.apprends.maximum}, (_, i) => Object.assign(seul(i % 3 !== 0), {cas: 0, role: i % 2 ? "pareil" : "essai"}));
  for (let k = 1; k <= 3; k += 1) {
    const r = P.appliquerSerie(p, Object.assign(de("A1-1"), {genre: "apprends", reponses: vingtCinq, cas: 2}), o(J));
    p = exiger(r, `arrêt ${k}`);
    const arret = r.evenements.find(e => e.type === "arrete");
    assert.ok(arret, `arrêt ${k}`);
    assert.equal(arret.pause, true, "25 calculs : « On fait une pause »");
    assert.equal(arret.aVoir, k === 3);
    assert.equal(arret.retour, null, "plus de jour de retour");
  }
  const e = etat(p, "A1-1");
  assert.equal(e.aVoir, true, "le signal du professeur reste");
  assert.equal(e.attend, null, "elle n'attend plus");
  assert.deepEqual(e.actions, {tente: true, apprends: true, entraine: false}, "les deux boutons restent");
  assert.equal(ligne(p, "A1-1").e, null, "pas d'échéance");
  // L'étoile d'après dans sa ligne s'ouvre.
  assert.equal(etat(p, "A1-2").etat, "aGagner");
  // Un 4e J'apprends se joue (lot « parcours d'une étoile » : tous les cas
  // vus), puis « Je tente » la gagne.
  const lecon = [dessin(true), dessin(true), Object.assign(seul(true), {cas: 0, role: "essai"}), Object.assign(seul(true), {cas: 1, role: "essai"})];
  const g = P.appliquerSerie(p, Object.assign(de("A1-1"), {genre: "apprends", reponses: lecon, cas: 2}), o(J));
  assert.equal(g.refuse, undefined);
  assert.equal(g.verdict.vu, true);
  assert.equal(exiger(tenter(g.parcours, "A1-1", J, six()), "Je tente").modules.A1.b[0] > 0, true);
});

test("le temps de la séance passé : un arrêt ordinaire (« On continue demain »), pas une pause", () => {
  const r = P.appliquerSerie(P.creerParcours(), Object.assign(de("A1-1"), {genre: "apprends", reponses: [dessin(true), dessin(true), seul(true), seul(false)], tempsFini: true}), o(J));
  const arret = r.evenements.find(e => e.type === "arrete");
  assert.ok(arret);
  assert.equal(arret.pause, false);
});

test("une ancienne copie avec une date d'attente (7 jours) : l'étoile se joue quand même, la date est oubliée", () => {
  let p = P.creerParcours();
  const vingtCinq = Array.from({length: P.SEUILS.apprends.maximum}, (_, i) => Object.assign(seul(i % 3 !== 0), {cas: 0, role: i % 2 ? "pareil" : "essai"}));
  for (let k = 0; k < 3; k += 1) p = exiger(P.appliquerSerie(p, Object.assign(de("A1-1"), {genre: "apprends", reponses: vingtCinq, cas: 2}), o(J)), "arrêt");
  const vieille = JSON.parse(JSON.stringify(p));
  vieille.modules.A1.e[0] = plus(6);
  const e = etat(vieille, "A1-1");
  assert.equal(e.attend, null);
  assert.equal(e.actions.tente, true);
  assert.equal(ligne(vieille, "A1-1").e, null);
});

// ------------------------------------------------------------ 2. « Je tente » libre

test("« Je tente » raté trois fois le même jour : « Je tente » et « J'apprends » restent ; réussi, l'étoile est gagnée et revient le lendemain", () => {
  let p = P.creerParcours();
  for (let k = 1; k <= 3; k += 1) {
    const r = tenter(p, "A1-1", J, deuxFaux());
    p = exiger(r, `raté ${k}`);
    assert.equal(r.evenements[0].type, "tenteRate");
    assert.equal(r.evenements[0].ferme, false);
    const e = etat(p, "A1-1");
    assert.equal(e.tente, "", "plus de « aujourdhui » ni de « ferme »");
    assert.equal(e.rate, true);
    assert.deepEqual(e.actions, {tente: true, apprends: true, entraine: false}, `après le raté ${k}`);
  }
  assert.equal(ligne(p, "A1-1").r, 2, "le compte des ratés reste borné à 2 (signal du professeur ; format inchangé)");
  const r = tenter(p, "A1-1", J, six());
  p = exiger(r, "réussi");
  assert.equal(r.reussi, true);
  const g = r.evenements.find(e => e.type === "gagnee");
  assert.equal(g.duPremierCoup, false, "ratée avant : pas du premier coup");
  assert.equal(ligne(p, "A1-1").b, P.SEUILS.revision.entree);
  assert.equal(ligne(p, "A1-1").e, plus(1), "elle revient le lendemain");
  assert.equal(ligne(p, "A1-1").r, 0);
});

test("« Continuer » : après un « Je tente » raté, il propose J'apprends de cette étoile (s'il n'y a rien de plus facile) — plus jamais « Je tente » refusé", () => {
  const p = exiger(tenter(P.creerParcours(), "A1-1", J, deuxFaux()), "raté");
  const c = P.continuer(p, CARTE, {aujourdhui: J, sansPaquet: true});
  assert.equal(c.type, "etoile");
  assert.deepEqual([c.module, c.niveau, c.action], ["A1", 1, "apprends"]);
  // Le lendemain aussi (avant, « Je tente » redevenait permis et proposé).
  const d = P.continuer(p, CARTE, {aujourdhui: plus(1), sansPaquet: true});
  assert.deepEqual([d.module, d.niveau, d.action], ["A1", 1, "apprends"]);
  // Sans raté : « Je tente ».
  const n = P.continuer(P.creerParcours(), CARTE, {aujourdhui: J, sansPaquet: true});
  assert.equal(n.action, "tente");
});

test("« Continuer » passe une étoile « à voir en classe » après toutes les autres ; `sauf` écarte une étoile (« Une autre étoile » après une pause)", () => {
  let p = P.creerParcours();
  const vingtCinq = Array.from({length: P.SEUILS.apprends.maximum}, (_, i) => Object.assign(seul(i % 3 !== 0), {cas: 0, role: i % 2 ? "pareil" : "essai"}));
  for (let k = 0; k < 3; k += 1) p = exiger(P.appliquerSerie(p, Object.assign(de("A1-1"), {genre: "apprends", reponses: vingtCinq, cas: 2}), o(J)), "arrêt");
  const c = P.continuer(p, CARTE, {aujourdhui: J, sansPaquet: true});
  assert.notDeepEqual([c.module, c.niveau], ["A1", 1], "une autre étoile d'abord");
  assert.notEqual(c.raison, "aVoir");
  const s = P.continuer(P.creerParcours(), CARTE, {aujourdhui: J, sansPaquet: true, sauf: ["A1-1"]});
  assert.notDeepEqual([s.module, s.niveau], ["A1", 1]);
  const e = P.etatSeance(P.creerParcours(), CARTE, {aujourdhui: J, sauf: ["A1-1"]});
  assert.notEqual(`${e.but.module}-${e.but.niveau}`, "A1-1");
});

// ------------------------------------------------------------ 3. le retour raté

test("retour : faux puis juste, rien ne part ; faux puis faux, l'étoile part tout de suite et se regagne aussitôt ; regagnée, elle revient le lendemain", () => {
  assert.equal(P.SEUILS.retour.ratesDeSuite, 1);
  let p = exiger(tenter(P.creerParcours(), "A1-1", J, six()), "gagnée");
  // Du premier coup : boîte 4, retour dans 7 jours.
  const jour = ligne(p, "A1-1").e;
  // Faux puis juste.
  let r = P.appliquerRetour(p, Object.assign(de("A1-1"), {juste: false, ms: 1500, type: "P"}), {aujourdhui: jour, carte: CARTE});
  r = P.appliquerRetour(r.parcours, Object.assign(de("A1-1"), {juste: true, ms: 1500, type: "P", deuxieme: true}), {aujourdhui: jour, carte: CARTE});
  assert.ok(!r.mouvement.perdue);
  assert.ok(ligne(r.parcours, "A1-1").b > 0, "faux puis juste : elle reste");
  assert.equal(ligne(r.parcours, "A1-1").e, P.ajouterJours(jour, 1));
  // Faux puis faux, le lendemain.
  const lendemain = P.ajouterJours(jour, 1);
  r = P.appliquerRetour(r.parcours, Object.assign(de("A1-1"), {juste: false, ms: 1500, type: "P"}), {aujourdhui: lendemain, carte: CARTE});
  r = P.appliquerRetour(r.parcours, Object.assign(de("A1-1"), {juste: false, ms: 1500, type: "P", deuxieme: true}), {aujourdhui: lendemain, carte: CARTE});
  assert.equal(r.mouvement.perdue, true, "deux faux : l'étoile part le jour même");
  assert.ok(r.evenements.some(e => e.type === "perdue"));
  p = r.parcours;
  assert.equal(ligne(p, "A1-1", lendemain).b, 0);
  const e = etat(p, "A1-1", lendemain);
  assert.equal(e.etat, "aGagner");
  assert.equal(e.aRegagner, true);
  assert.deepEqual(e.actions, {tente: true, apprends: true, entraine: false}, "elle se regagne tout de suite");
  const g = tenter(p, "A1-1", lendemain, six());
  assert.equal(g.reussi, true);
  assert.equal(ligne(g.parcours, "A1-1", lendemain).b, P.SEUILS.revision.entree);
  assert.equal(ligne(g.parcours, "A1-1", lendemain).e, P.ajouterJours(lendemain, 1), "regagnée, elle revient le lendemain");
});

// ------------------------------------------------------------ la variété du tirage

test("le tirage de J'apprends : toutes les sortes du niveau restent dans la fin de série, sur 20 graines, les 31 étoiles du diagnostic comprises", () => {
  // (Lot V2 : sans les bases des tables — pas d'entraînement ici, Défi tables.)
  const cles = [...new Set(CARTE.lignes.flatMap(l => l.cles))].filter(cle => CORE.niveauDe(cle).niveau.apprends);
  const manques = [];
  for (const cle of cles) {
    const sortes = CORE.sortesDe(cle).map(s => s.n);
    if (sortes.length < 2) continue;
    for (let graine = 1; graine <= 20; graine += 1) {
      const s = CORE.genererSerie(cle, {graine, genre: "entraine", total: 25});
      const fin = s.slice(s.fenetre);
      const vues = new Set(fin.map(c => CORE.sorteDe(c)));
      // (Une sorte qui n'a plus aucun autre calcul — « moitié de 50, 70, 90 », trois en tout, déjà dans les
      // 9 premiers — ne peut pas revenir sans redonner un calcul déjà fait.)
      const exclure = [...s.map(c => c.texte), ...CORE.niveauDe(cle).niveau.apprends.textes];
      const absentes = sortes.filter(n => !vues.has(n) && CORE.unCalculVarie(cle, {graine, sorte: n, exclure}));
      if (absentes.length) manques.push(`${cle} graine ${graine} : ${absentes.join(", ")}`);
    }
  }
  assert.deepEqual(manques, []);
});

test("le tirage : jamais plus de 3 calculs de suite avec le même opérande dans la fin de série, quand le niveau a des calculs sans lui (« + 9 » d'Axelle)", () => {
  assert.deepEqual(CORE.operandesDe({texte: "65 + 9 = □"}), ["+65", "+9"]);
  assert.deepEqual(CORE.operandesDe({texte: "9 × 80 = □"}), ["×9", "×80"]);
  assert.deepEqual(CORE.operandesDe({texte: "880 − 9 = □"}), ["−9"]);
  assert.deepEqual(CORE.operandesDe({texte: "3,548 × 1 000 = □"}), ["×3,548", "×1000"]);
  assert.deepEqual(CORE.operandesDe({texte: "36 ÷ 1 000 = □"}), ["÷1000"]);
  assert.deepEqual(CORE.operandesDe({texte: "9 + □ = 10"}), [], "la case n'est pas un opérande");
  assert.deepEqual(CORE.operandesDe({texte: "moitié de 70 = □"}), []);
  const neuf = ["65 + 9 = □", "72 + 9 = □", "9 + 38 = □"].map(texte => ({texte}));
  assert.deepEqual(CORE.operandesAEviter(neuf), ["+9"], "trois « + 9 » de suite, à gauche ou à droite");
  assert.deepEqual(CORE.operandesAEviter(neuf.slice(0, 2)), []);
  const cles = [...new Set(CARTE.lignes.flatMap(l => l.cles))];
  const longues = [];
  for (const cle of cles) {
    for (let graine = 1; graine <= 20; graine += 1) {
      const s = CORE.genererSerie(cle, {graine, genre: "entraine", total: 25});
      for (let i = s.fenetre; i < s.length; i += 1) {
        // (Ce qui reste pour la suite : les calculs d'après, et la réserve.)
        const tous = [...s.slice(i), ...(s.reserve || [])];
        if (CORE.operandesAEviter(s.slice(0, i)).length === 0) continue;
        const eviter = CORE.operandesAEviter(s.slice(0, i));
        const sansLui = c => !CORE.operandesDe(c).some(op => eviter.includes(op));
        // (Le niveau a-t-il des calculs sans cet opérande ? « Ajouter 9 », « × 25 seul » : non.)
        if (!tous.some(sansLui)) continue;
        if (!sansLui(s[i])) longues.push(`${cle} graine ${graine} : un 4e « ${eviter.join(" ")} » au calcul ${i + 1}`);
      }
    }
  }
  assert.deepEqual(longues, []);
});

test("le tirage reste le même pour une même graine, et ne prend jamais un calcul de la leçon", () => {
  for (const cle of ["A10-2", "M3-1", "A1-1", "D2-2", "F11-2"]) {
    const exclure = CORE.niveauDe(cle).niveau.apprends.textes;
    // (Lot « réparations de l'audit élève » : « Sommes jusqu'à 5 » sans « + 0 »
    // n'a plus que 17 calculs hors de la leçon ; on en demande 15.)
    const total = cle === "A1-1" ? 15 : 25;
    const a = CORE.genererSerie(cle, {graine: 42, genre: "entraine", total, exclure});
    const b = CORE.genererSerie(cle, {graine: 42, genre: "entraine", total, exclure});
    assert.deepEqual(a.map(c => c.texte), b.map(c => c.texte));
    assert.equal(a.length, total);
    assert.ok(!a.some(c => exclure.includes(c.texte) || exclure.includes(c.cle)), cle);
    assert.equal(new Set(a.map(c => c.cle)).size, a.length, `${cle} : pas de doublon`);
  }
});

test("unCalculVarie : un calcul de la sorte voulue, d'un autre opérande, jamais exclu", () => {
  const c = CORE.unCalculVarie("A10-2", {graine: 3, sorte: 0, sauf: ["+9"], exclure: []});
  assert.ok(c);
  assert.equal(CORE.sorteDe(c), 0);
  assert.ok(!CORE.operandesDe(c).includes("+9"));
  assert.equal(CORE.unCalculVarie("A5-1", {graine: 3, sorte: null, sauf: ["+9"]}), null, "« Ajouter 9 » n'a que « + 9 »");
});

test("la page : la variété avant chaque calcul sans aide (varierLaSuite), pour tous les entraînements", () => {
  assert.match(PAGE, /if \(suivi\.outil === "aucun"\) varierLaSuite\(serie\);/);
  const f = PAGE.slice(PAGE.indexOf("function varierLaSuite("), PAGE.indexOf("// Au test, le premier faux d'une marche"));
  assert.match(f, /CORE\.operandesAEviter\(seuls\)/);
  assert.match(f, /2 \* sortes\.length - 1/);
  assert.match(f, /CORE\.unCalculVarie\(/);
  assert.match(f, /serie\.sansVariete/);
  // Rien de neuf dans la sorte qui manque (« 0,1 × 0,1 ») : un calcul vu avec l'aide revient, sans aide.
  assert.match(f, /const revus = serie\.reponses\.map\(r => r\.calcul\)\.filter\(calcul => calcul && manquantes\.includes\(CORE\.sorteDe\(calcul\)\) && !dejaSeuls\.has\(calcul\.texte\)\);/);
});

// ------------------------------------------------------------ vus par Gwenaël le 29/11

test("« 25 % de 48 = ? » sous une seule part : l'étiquette reste dans le dessin (la pointe de l'accolade ne bouge pas)", () => {
  const A = require("../outils/calcul_mental/defi_calcul_aides.js");
  for (const o of [{d: 4, pris: 1, tout: "48", accolade: "25 % de 48", grand: true}, {d: 4, pris: 1, tout: "48", accolade: "25 % de 48", trouve: {texte: "12", vert: true}}, {d: 5, pris: 1, tout: "15", accolade: "20 % de 15"}]) {
    const svg = A.toutParts(o);
    const largeur = Number(/viewBox="0 0 (\d+)/.exec(svg)[1]);
    const [, x, w] = /<rect x="([-\d.]+)" y="[-\d.]+" width="([\d.]+)" height="30"/.exec(svg).map(Number);
    assert.ok(x >= 0 && x + w <= largeur, `${o.accolade} : la case de l'étiquette (${x} à ${x + w}) dans 0…${largeur}`);
  }
});

test("au chargement, la carte attend d'être dessinée (plus d'écran « Commencer » seul) ; l'échelle de la carte ne dépend plus de l'étage affiché", () => {
  assert.match(PAGE, /<div id="ecran-carte" class="ck-ecran en-attente">/);
  assert.match(PAGE, /ecran\.classList\.toggle\("en-attente", suiviAttendu\);/, "renderCarte la montre");
  const f = PAGE.slice(PAGE.indexOf("function ajusterEchelle() {"), PAGE.indexOf("function ajusterEchelleSeule() {"));
  // (Lot « le haut ne bouge plus », 25/12/2026 : recommencé tant que l'étage le plus haut change ; mesuré par la recette haut-stable.)
  assert.match(f, /const remettre = carteLaPlusHaute\(\);\s*ajusterEchelleSeule\(\);\s*if \(!remettre\) break;\s*remettre\(\);/);
  assert.match(f, /if \(!lignesPosees\.plusHaut \|\| lignesPosees\.plusHaut\.etage === cherche\) break;/);
  assert.match(PAGE, /if \(h > haute \+ \.01\) \{ haute = h; lignesPosees\.plusHaut = e; \}/);
  assert.match(PAGE, /zone\.style\.minHeight = `\$\{Math\.max\(0, Math\.ceil\(haute - placeDeLEvaluation\(zone\)\)\)\}px`;/);
});

// ------------------------------------------------------------ 4. les textes

test("les textes du 29/11 : « Jusqu'à 6 calculs · 5 justes pour gagner », « Pas encore. », « Je retente », « On fait une pause », l'étoile partie", () => {
  // (Lot V1, choix de Gwenaël du 29/11 : « Je tente » jusqu'au bout — le compte de l'étoile, « 6 calculs · 5 justes pour gagner ».)
  assert.match(PAGE, /return `\$\{compte\.calculs\}\\u00a0calculs · \$\{compte\.justes\}\\u00a0justes pour\\u00a0gagner`;/);
  assert.match(PAGE, /6&nbsp;calculs sans aide, parfois un peu plus \(les ronds en haut les comptent\), ou un par fait pour ce qui se sait par cœur · une erreur permise, deux à partir de 10&nbsp;calculs\./, "Comment ça marche ?");
  assert.match(PAGE, /: "Pas encore validée"\}\. \$\{nom\}`/);
  assert.match(PAGE, /\["J’apprends", "primary", apprendre\], \["Je retente", "secondary", retenter\]/);
  assert.match(PAGE, /lienDiscret\("← La carte", \(\) => ouvrirCarte\(\)\)/);
  assert.match(PAGE, /titre: "On fait une pause"/);
  assert.match(PAGE, /\["Une autre étoile", "primary"/);
  assert.match(PAGE, /const TEXTE_PARTIE = "Deux calculs faux : l’étoile est partie\. Tu peux la regagner tout de suite\.";/);
  assert.match(PAGE, /Deux faux&nbsp;: l’étoile part, et je peux la regagner tout de suite\./);
  assert.match(PAGE, /"Entraînement terminé"/, "G4 : « Je m'entraîne encore » ne promet plus demain");
  const sansCommentaires = PAGE.replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*\/\/.*$/gm, "");
  for (const parti of ["Tu as déjà tenté aujourd’hui", "Tu pourras retenter demain", "Ce calcul, on l’apprend ensemble", "On le revoit demain",
    "l’étoile revient demain&nbsp;; encore deux faux", "Ce calcul, ton professeur le reverra avec toi", "6 calculs. 5 justes"]) {
    assert.ok(!sansCommentaires.includes(parti), `« ${parti} » est parti`);
  }
  // La ligne « ✓ fait » a toujours un nom d'étape.
  assert.match(PAGE, /"perles-deux-barres": "avec les perles", "perles-barres": "avec les perles"/);
  // (Lot « parcours d'une étoile » : le chemin est « La leçon », « Les cas
  // (k sur N) », « Je tente » — chaque étape a son nom.)
  assert.match(PAGE, /\{nom: "La leçon", etat: /);
  // « Plus facile » : une rangée à part, sous les deux boutons.
  assert.match(PAGE, /const facile = e\.rate \? PARCOURS\.plusFacile\(/);
  assert.match(CSS, /\.ck-choix\.ck-facile \{/);
});

test("aucun mot genré dans les textes neufs", () => {
  for (const mot of ["Pas encore validée", "Je retente", "On fait une pause", "Une autre étoile", "Entraînement terminé", "Jusqu’à 6 calculs · 5 justes pour gagner", "Tu peux la regagner tout de suite."]) {
    assert.doesNotMatch(mot, /\b(il|elle|lui|venu|venue|prêt|prête|seul|seule)\b/i, mot);
  }
});

// ------------------------------------------------------------ 5. Safari et iPad

test("iPad : plus de zoom au double-tap sur toute la page ; la croix dessinée au centre du rond ; le boulier remesuré à l'arrivée du pavé et à la rotation", () => {
  assert.match(CSS, /html, body, body \* \{ touch-action: manipulation; \}/);
  assert.ok(CSS.indexOf("html, body, body * { touch-action: manipulation; }") < CSS.indexOf(".perles-cadre {"), "avant les outils à glisser (touch-action: none)");
  assert.match(PAGE, /<button id="panneau-fermer" class="ck-fermer" type="button" aria-label="Fermer"><\/button>/);
  assert.match(CSS, /\.ck-fermer \{[^}]*padding: 0;/);
  assert.match(CSS, /\.ck-fermer::before, \.ck-fermer::after \{ content: ""; position: absolute; left: 50%; top: 50%;/);
  assert.match(CSS, /\.ck-fermer::before \{ transform: translate\(-50%, -50%\) rotate\(45deg\); \}/);
  assert.match(PAGE, /remesurerOutil\(\);\n\s+\$\("expression"\)\.focus/);
  assert.match(PAGE, /window\.addEventListener\("resize", \(\) => remesurerOutil\(\)\);/);
  assert.match(AIDES, /get deborde\(\) \{ return cadre\.offsetHeight > scene\.clientHeight \+ 1 \|\| cadre\.offsetWidth > scene\.clientWidth \+ 1 \|\| chevauchement\(\) > 1; \}/);
  assert.match(AIDES, /degager\(\) \{/);
  assert.match(AIDES, /if \(chevauchement\(\) > 1\) \{ boulier\.efface = true; cadre\.hidden = true; \}/);
  assert.match(PAGE, /if \(typeof manip\.degager === "function"\) manip\.degager\(\);/);
});

test("les deux copies du moteur et du noyau (outils/ et _serveur/public/prof/) sont identiques", () => {
  for (const f of ["defi_calcul_mon_parcours.js", "defi_calcul_core.js"]) {
    assert.equal(lire(`../_serveur/public/prof/${f}`), lire(`../outils/calcul_mental/${f}`), f);
  }
});
