// Défi calcul, lot P1 refait (27/11/2026) — les DONNÉES. La progression passe
// en version 14 : la sorte d'un calcul raté à un retour est rangée dans `x`
// (× 4 : 0 à 243), sans clé de plus ; pas de classe de l'élève. Une
// progression de version 13 (le compte de test de Gwenaël) se relit SANS RIEN
// PERDRE et sans rien transformer ; une version 12 passe toujours par la
// reprise du lot K1b.
// Les témoins de version 13 (tests/defi-calcul-lot-P1-version-13.json) sont
// JOUÉS par le moteur du main da8c3b1 (P1/_travail/outils/generer-version-13.cjs).
// (Lot « la 6e complète » : le moteur est en version 15 ; une version 13 se
// relit toujours sans rien perdre — F11 reçoit une case vide au bout. La
// relecture d'une version 14 : defi-calcul-lot-6e-complete-donnees.)

import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
// (Lot 5e-A, version 19 : neuf étages — `ceintures`, `paliers` et `quarts` ont
// neuf places ; une copie d'avant en a six, complétées de vides à la relecture.)
const neufPlaces = (champ, v) => (["ceintures", "paliers", "quarts"].includes(champ) && Array.isArray(v) && v.length >= 6 && v.length < 11 ? [...v, ...Array(11 - v.length).fill(champ === "quarts" ? 0 : null)] : v); // (lot CP « Jusqu’à 20 » : dix places, la seconde ; lot « la première » : onze)
const CARTE = CORE.carte();
const V13 = JSON.parse(await readFile(new URL("./defi-calcul-lot-P1-version-13.json", import.meta.url), "utf8"));
const V12 = JSON.parse(await readFile(new URL("./defi-calcul-lot-K1b-version-12.json", import.meta.url), "utf8"));
const PAR_ETOILE = ["b", "e", "a", "x", "r", "q", "pe", "d", "s", "ar", "g"];
const copie = x => JSON.parse(JSON.stringify(x));
const etoilesDe = carte => carte.etages.flatMap(e => e.lignes.flatMap(l => l.etoiles));

test("le format : version 14 (15 au lot « la 6e complète »), la version 13 se relit, la 12 est reprise ; rien d'autre que ce que le moteur décrit", () => {
  assert.equal(P.VERSION, 34) /* (lot « la seconde complète » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */; // (lot « deux appareils » : 16 ; lot V2 : 17 ; lot V3 : 18)
  assert.equal(P.VERSION_13, 13);
  assert.equal(P.VERSION_REPRISE, 12);
  assert.equal(V13.version, 13, "les témoins viennent d'un moteur de version 13");
  assert.deepEqual(Object.keys(P.creerParcours()), ["version", "epoque", "prenom", "modules", "seance", "seances", "journal", "jours", "ceintures", "paliers", "quarts", "rates", "gestes", "carnet", "points"]) /* (lot « Je fais le point » : `points`) */ /* (lot « journal des étoiles » : `gestes`) */; // (lot V3 : `rates`)
  const p = P.normaliserParcours(V13.temoins["trois-semaines"].parcours, {aujourdhui: V13.temoins["trois-semaines"].vu.jour});
  // (Lot « deux appareils » : `w`.)
  Object.values(p.modules).forEach(l => assert.deepEqual(Object.keys(l).sort(), ["a", "ar", "b", "c", "d", "e", "g", "m", "pe", "q", "r", "s", "vu", "w", "x"]));
});

for (const [nom, t] of Object.entries(V13.temoins)) {
  test(`version 13 « ${nom} » relue en version 15 sans rien perdre : chaque étoile, la séance, le journal, les ceintures (${t.quoi})`, () => {
    const jour = t.vu.jour;
    const avant = t.parcours;
    const apres = P.normaliserParcours(copie(avant), {aujourdhui: jour});
    assert.equal(apres.version, P.VERSION); // (16 depuis le lot « deux appareils »)
    // (Lot « la 6e complète » : une ligne plus longue en version 15 — F11 — garde ses cases, la neuve est vide.)
    const vide = {b: 0, e: null, a: 0, x: 0, r: 0, q: null, pe: 0, d: null, s: null, ar: 0, g: 0};
    // (Lot correctif du 29/11 : une étoile pas tenue n'a plus d'échéance — l'attente de 7 jours d'une
    // étoile « à voir en classe » est oubliée.)
    const sansAttente = (l, champ) => (champ === "e" ? l.e.map((jour, i) => (l.b[i] ? jour : null)) : l[champ]);
    Object.entries(avant.modules).forEach(([id, l]) => PAR_ETOILE.forEach(champ => {
      assert.deepEqual(apres.modules[id][champ].slice(0, l[champ].length), sansAttente(l, champ), `${id}.${champ}`);
      apres.modules[id][champ].slice(l[champ].length).forEach(v => assert.deepEqual(v, vide[champ], `${id}.${champ} : la case neuve est vide`));
    }));
    ["seance", "seances", "journal", "jours", "ceintures", "paliers", "quarts", "epoque", "prenom"].forEach(champ => assert.deepEqual(apres[champ], neufPlaces(champ, avant[champ]), champ));
    // Ce que l'élève voit : les mêmes étoiles tenues, gagnées un jour, à regagner ; les ceintures. (Tout est ouvert
    // maintenant : des étoiles fermées en version 13 s'ouvrent, aucune ouverte ne se ferme.)
    const carte = P.carteEleve(apres, CARTE, {aujourdhui: jour});
    const etoiles = etoilesDe(carte);
    assert.deepEqual(etoiles.filter(e => e.etat === "gagnee").map(e => e.cle).sort(), [...t.vu.tenues].sort(), "les étoiles tenues"); // (lot CP « Jusqu’à 20 » : M1-1 a changé de place dans l’ordre)
    assert.deepEqual(etoiles.filter(e => e.dejaGagnee).map(e => e.cle).sort(), [...t.vu.unJour].sort(), "gagnées un jour");
    assert.deepEqual(etoiles.filter(e => e.aRegagner).map(e => e.cle).sort(), [...t.vu.aRegagner].sort(), "à regagner");
    const ouvertes = new Set(etoiles.filter(e => e.etat !== "fermee").map(e => e.cle));
    // (Lot CP « Jusqu'à 20 », choix de Gwenaël du 07/12 : « Doubles jusqu'à 10 » entre dans la ligne
    // « Jusqu'à 20 », après « 10 + un chiffre » ; pas encore jouée, elle attend cette étoile.)
    const attendDix = cle => cle === "M1-1" && etoiles.find(e => e.cle === "M1-1").dabord === "A1-2";
    t.vu.ouvertes.filter(cle => !attendDix(cle)).forEach(cle => assert.ok(ouvertes.has(cle), `${cle} reste ouverte`));
    assert.deepEqual(carte.etages.filter(e => e.ouvert).map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], "tout est ouvert"); // (lot « ajouts de la 3e » : la 3e ouverte, défaut 9) ; (lot « le jour validé » : la 5e aussi ; lot « ouvrir la 4e » : la 4e) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
    // Les mêmes calculs dus, aux mêmes échéances.
    const dus = (p, moteur) => moteur.tirerCalculsDuJour(p, CARTE, {aujourdhui: jour, maximum: 999}).map(c => `${c.module}-${c.niveau}`).sort();
    assert.deepEqual(dus(apres, P), dus(avant, P), "Mes calculs du jour");
    // Relue deux fois : la même.
    assert.deepEqual(P.normaliserParcours(copie(apres), {aujourdhui: jour}), apres);
  });
}

test("une progression reçue en version 13 est récrite une fois en version 15 (apporte), même quand l'appareil n'apporte rien ; relue en 14, plus rien ne repart", () => {
  const t = V13.temoins["trois-semaines"];
  const jour = t.vu.jour;
  const r = P.recevoir(P.creerParcours(), copie(t.parcours), {aujourdhui: jour, carte: CARTE});
  assert.equal(r.lectureSeule, false);
  assert.equal(r.apporte, true);
  assert.equal(r.parcours.version, P.VERSION);
  const r2 = P.recevoir(r.parcours, copie(r.parcours), {aujourdhui: jour, carte: CARTE});
  assert.equal(r2.apporte, false);
});

test("la version 12 passe toujours par la reprise du lot K1b : les étoiles tenues sont les mêmes", () => {
  for (const [nom, t] of Object.entries(V12.temoins)) {
    const apres = P.normaliserParcours(copie(t.parcours), {aujourdhui: t.vu.jour});
    assert.equal(apres.version, P.VERSION, nom);
    const tenues = etoilesDe(P.carteEleve(apres, CARTE, {aujourdhui: t.vu.jour})).filter(e => e.etat === "gagnee").length;
    assert.equal(tenues, t.vu.tenues.length + t.vu.tenues.filter(cle => ["A10-1", "A10-2", "A11-2", "A2-1", "A3-1", "A5-1", "M1-1", "M1-2", "M1-4"].includes(cle)).length, `${nom} : chaque étoile coupée donne ses deux moitiés`);
  }
});

test("une version plus récente n'est jamais lue ; une version d'avant la 12 repart de zéro", () => {
  const futur = Object.assign(copie(V13.temoins.debut.parcours), {version: P.VERSION + 1});
  const r = P.recevoir(P.creerParcours(), futur, {aujourdhui: V13.temoins.debut.vu.jour, carte: CARTE});
  assert.equal(r.lectureSeule, true);
  const vieille = Object.assign(copie(V13.temoins.debut.parcours), {version: 11, epoque: 4});
  const relue = P.normaliserParcours(vieille);
  assert.deepEqual(relue.modules, {});
  assert.equal(relue.epoque, 4);
});

test("la fusion : la paire de version 13 fusionnée en 15 tient ce que fusionnait le moteur de la 13 ; une sorte ratée suit le bloc de son étoile", () => {
  const paire = V13.paires["deux-appareils"];
  const f = P.fusionner(copie(paire.a), copie(paire.b), {aujourdhui: paire.jour, carte: CARTE});
  Object.entries(paire.fusion.modules).forEach(([id, l]) => ["b", "e", "x", "pe", "g"].forEach(champ => assert.deepEqual(f.modules[id][champ].slice(0, l[champ].length), l[champ], `${id}.${champ}`)));
  assert.deepEqual(f.ceintures, neufPlaces("ceintures", paire.fusion.ceintures));
  // Deux appareils : sur l'un, A1-1 ratée à son retour (sorte 5) ; l'autre n'a rien fait.
  const J = "2026-06-01";
  // (Lot « parcours d'une étoile » : J'apprends, puis « Je tente » gagné — l'étoile en boîte 2.)
  const apprise = P.appliquerSerie(P.creerParcours(), {module: "A1", niveau: 1, genre: "apprends", cas: 1, reponses: [{juste: true, outil: "image"}, {juste: true, outil: "image"}, {juste: true, outil: "aucun", cas: 0, role: "essai"}]}, {aujourdhui: J, carte: CARTE}).parcours;
  let base = P.appliquerTentative(apprise, {module: "A1", niveau: 1, reponses: Array.from({length: 12}, () => ({juste: true, ms: 1500}))}, {aujourdhui: J, carte: CARTE}).parcours;
  const jour = P.ajouterJours(J, 1);
  // (Lot correctif du 29/11 : le premier calcul faux — le 2e attend, avec la sorte ; les deux faux, l'étoile part.)
  let a = P.appliquerRetour(base, {module: "A1", niveau: 1, juste: false, ms: 1500, type: "P", sorte: 5}, {aujourdhui: jour, carte: CARTE}).parcours;
  let ab = P.fusionner(a, base, {aujourdhui: jour, carte: CARTE});
  assert.deepEqual(ab, P.fusionner(base, a, {aujourdhui: jour, carte: CARTE}), "fusion(A, B) = fusion(B, A)");
  assert.equal(ab.modules.A1.x[0], 2 + 4 * 5, "le 2e calcul qui attend et sa sorte");
  assert.deepEqual(P.fusionner(ab, a, {aujourdhui: jour, carte: CARTE}), ab, "fusion(fusion(A, B), A) = fusion(A, B)");
  a = P.appliquerRetour(a, {module: "A1", niveau: 1, juste: false, ms: 1500, type: "P", sorte: 5, deuxieme: true}, {aujourdhui: jour, carte: CARTE}).parcours;
  ab = P.fusionner(a, base, {aujourdhui: jour, carte: CARTE});
  assert.deepEqual(ab, P.fusionner(base, a, {aujourdhui: jour, carte: CARTE}), "fusion(A, B) = fusion(B, A)");
  assert.deepEqual([ab.modules.A1.b[0], ab.modules.A1.pe[0], ab.modules.A1.x[0]], [0, 1, 0], "perdue : la perte passe devant la copie d'avant");
  assert.deepEqual(P.fusionner(ab, a, {aujourdhui: jour, carte: CARTE}), ab, "fusion(fusion(A, B), A) = fusion(A, B)");
});

// (Lot « la 6e complète » : D16, un module de plus — 1 679 clés et 31 127 octets ; 1 980 et 34 064 ; 1 980 et 36 323.)
test("la taille, mesurée (version 16) : la référence (1 754 clés, 32 693 octets sans le prénom) ; toutes les étoiles tenues et 12 causes (2 055, 35 659) ; le pire cas (2 055, 36 315) — sous les bornes du serveur", async () => {
  const {parcoursComplet} = await import("../scripts/generer-parcours-reference-defi-calcul.mjs");
  const reference = JSON.parse(await readFile(new URL("../_serveur/tests/parcours-reference-defi-calcul.json", import.meta.url), "utf8"));
  const {prenom, ...envoyee} = reference;
  assert.equal(prenom, "");
  // (Lot « deux appareils », version 16 : `w` dans chaque module.)
  // (Lot V2, version 17 : dix-huit étoiles, aucune clé de plus.)
  assert.deepEqual(P.mesurer(envoyee), {cles: 2505, octets: 48050} /* (lot « Je fais le point » : 2 401 et 46 124 avant) */ /* (lot Â« le carnet de lâannÃ©e Â» : 2 400 et 44 888 avant) */ /* (lot « la première ») */) /* (lot « la seconde complète » : 2 216 et 41 302 avant) */ /* (lot « journal des étoiles » : 2 215 et 41 232 avant) */ /* (lot « les manques du collège » : 2 123 et 39 871 avant) */; // (lot « corrections de la 3e » : 2 031 et 38 847 en version 20)
  assert.deepEqual(P.mesurer(parcoursComplet()), {cles: 2506, octets: 48062} /* (lot « Je fais le point » : 2 402 et 46 136 avant) */ /* (lot Â« le carnet de lâannÃ©e Â» : 2 401 et 44 900 avant) */ /* (lot « la première ») */ /* (lot « la seconde complète » : 2 217 et 41 314 avant) */ /* (lot « journal des étoiles » : 2 216 et 41 244 avant) */ /* (lot « les manques du collège » : 2 124 et 39 883 avant) */, "le fichier versionné est ce que rend le générateur");
  assert.ok(Math.max(...Object.values(reference.modules).flatMap(l => l.x)) > 3, "la référence porte des sortes ratées");
  assert.deepEqual(P.mesurer(parcoursComplet({entier: true, causes: P.SEUILS.causes})), {cles: 2918, octets: 52110} /* (lot « Je fais le point » : 2 814 et 50 184 avant) */ /* (lot Â« le carnet de lâannÃ©e Â» : 2 813 et 48 948 avant) */ /* (lot « la première ») */) /* (lot « la seconde complète » : 2 597 et 45 048 avant) */ /* (lot « journal des étoiles » : 2 596 et 44 978 avant) */ /* (lot « les manques du collège » : 2 488 et 43 462 avant) */;
  const pire = P.mesurer(parcoursComplet({pire: true, causes: P.SEUILS.causes}));
  assert.deepEqual(pire, {cles: 2974, octets: 88529} /* (lot « Je fais le point » : 2 814 et 83 112 avant ; ordres à la borne gardés, relecture Codex) */ /* (lot Â« le carnet de lâannÃ©e Â» : 2 813 et 77 401 avant) */ /* (lot « la première » : 2 624 et 74 009 avant) */) /* (lot « la seconde complète » : 2 597 et 73 317 avant) */ /* (lot « journal des étoiles » : 2 596 et 49 806 avant) */ /* (lot « les manques du collège » : 2 488 et 48 261 avant) */; // (lot V3 : trente calculs ratés) // (lot correctif du 29/11 : plus d'échéance pour une étoile pas tenue ; lot « deux appareils » : `w`)
  assert.ok(pire.cles < 3000 && pire.octets < 100000); // (lot « journal des étoiles » : 60 000 avant) // (les plafonds de Défi calcul depuis le lot « le prof et le serveur »)
});
