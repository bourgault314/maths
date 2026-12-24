// Défi calcul, évaluation personnalisée, lot 2 « le serveur » (18/12/2026) :
// la règle (defi_calcul_evaluation.js), le moteur (defi_calcul_core.js) et le
// VRAI serveur (PHP, SQLite) joués ensemble, de bout en bout, sans navigateur.
//
// Une classe inventée : Léa (105 étoiles), Noah (60), Kévin (21), Zoé (rien).
// Le professeur ouvre un entraînement « même liste pour toute la classe »
// (niveau CP → CM1, 40 étoiles, 30 calculs), avec une liste à part pour Kévin
// (le CP seul). Les élèves s'entraînent, le professeur lance l'officielle :
// les mêmes étoiles, dans le même ordre, pour tous ceux qui ont la liste
// commune — et des nombres différents d'un élève à l'autre. Puis une
// évaluation « liste de chacun », figée sur les étoiles gagnées à l'ouverture.
//
// PHP absent sur le poste : le test est sauté (la batterie du serveur,
// _serveur/tests/lancer.php, joue le serveur à part).

import assert from "node:assert/strict";
import cp from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import {test} from "node:test";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";

const require = createRequire(import.meta.url);
const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const EVAL = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_evaluation.js"));
const C = CORE.carte();
const ETOILES = EVAL.etoilesDeLaCarte(C);
const HAUT = EVAL.etageMax(ETOILES);
const AUJ = "2027-01-25";

function phpPresent() {
  try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; }
}

// Un élève qui a gagné `n` étoiles, ceinture après ceinture (comme la recette du lot 1).
function eleveAvec(n) {
  let parcours = P.creerParcours();
  const gagnees = [];
  let jour = P.ajouterJours(AUJ, -Math.ceil(n / 6) - 1);
  let duJour = 0;
  for (let etage = 1; etage <= HAUT && gagnees.length < n; etage += 1) {
    let bouge = true;
    while (bouge && gagnees.length < n) {
      bouge = false;
      for (const x of ETOILES) {
        if (x.etage !== etage || gagnees.length >= n || gagnees.includes(x.cle)) continue;
        const suite = P.appliquerTentative(parcours, {module: x.module, niveau: x.niveau, reponses: Array(12).fill({juste: true, ms: 2200})}, {aujourdhui: jour, carte: C, palier: HAUT});
        if (suite && suite.reussi) {
          parcours = suite.parcours; gagnees.push(x.cle); bouge = true;
          duJour += 1;
          if (duJour >= 6) { duJour = 0; jour = P.ajouterJours(jour, 1); }
        }
      }
    }
  }
  assert.equal(gagnees.length, n, `${n} étoiles gagnées`);
  return parcours;
}

async function demarrer(prenoms) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-eval-"));
  fs.cpSync(path.join(RACINE, "_serveur/public"), dossier, {recursive: true});
  const base = path.join(dossier, "test.sqlite").replace(/\\/g, "/");
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${base}'], 'origines' => ['https://mathsgo.re'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG', 'records_depuis' => '2026-01-01T00:00:00.000000Z'];\n`);
  const port = await new Promise(resolve => { const t = net.createServer(); t.listen(0, "127.0.0.1", () => { const n = t.address().port; t.close(() => resolve(n)); }); });
  const php = cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], {stdio: "ignore"});
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i += 1) { try { await fetch(url + "/api/eleve.php", {method: "POST", body: "{}"}); break; } catch (_) { await new Promise(r => setTimeout(r, 200)); } }
  const poster = async (chemin, corps, jeton) => {
    const r = await fetch(url + chemin, {method: "POST", headers: Object.assign({"Content-Type": "application/json"}, jeton ? {Authorization: `Bearer ${jeton}`} : {}), body: JSON.stringify(corps)});
    return {code: r.status, json: await r.json()};
  };
  const installe = await fetch(url + "/installer.php", {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({jeton: "JETON-DE-TEST-ASSEZ-LONG", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})});
  assert.match(await installe.text(), /Compte créé/, "le serveur de test s’installe");
  const jeton = (await poster("/api/prof.php", {action: "connexion", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})).json.jeton;
  const prof = (action, corps = {}) => poster("/api/prof.php", Object.assign({action}, corps), jeton);
  const classe = (await prof("classes.creer", {libelle: "405", applis: ["defi-calcul"]})).json.id;
  const crees = (await prof("eleves.ajouter", {classe_id: classe, nombre: prenoms.length})).json.eleves;
  const eleves = {};
  for (let i = 0; i < prenoms.length; i += 1) {
    await prof("eleves.nommer", {eleve_id: crees[i].id, prenom: prenoms[i], initiale: ""});
    eleves[prenoms[i]] = {id: crees[i].id, code: crees[i].code};
  }
  const eleve = (prenom, corps = {}) => poster("/api/evaluation-calcul.php", Object.assign({code: eleves[prenom].code}, corps));
  return {classe, eleves, prof: (action, corps = {}) => prof(action, Object.assign({classe_id: classe}, corps)), eleve, arreter: () => php.kill()};
}

// Ce que l'appli de l'élève fera (lot 3) : les étoiles d'un passage viennent
// de `graineEtoiles` (la graine du passage à l'entraînement ; celle de
// l'officielle, commune, le jour J) ; les NOMBRES viennent toujours de la
// graine du passage, propre à l'élève.
function calculsDuPassage(liste, graineEtoiles, grainePassage, combien) {
  const dansLaListe = ETOILES.filter(x => liste.includes(x.cle));
  return EVAL.passageDe(dansLaListe, graineEtoiles, combien).map(pose => {
    const graine = EVAL.hacher(`nombres|${grainePassage}|${pose.graine}`);
    const calcul = CORE.genererUn(pose.cle, graine);
    assert.ok(calcul && typeof calcul.texte === "string" && calcul.texte.length > 0, `${pose.cle} : un calcul`);
    return {cle: pose.cle, texte: calcul.texte, attendu: JSON.stringify(calcul.reponse).slice(0, 60)};
  });
}

async function passer(s, prenom, passage, calculs, fausses = []) {
  let numero = 0;
  for (const c of calculs) {
    numero += 1;
    const juste = !fausses.includes(numero);
    const r = await s.eleve(prenom, {passage: passage.id, numero, cle: c.cle, texte: c.texte, reponse: juste ? c.attendu : "", attendu: c.attendu, juste, dixiemes: 40});
    assert.equal(r.code, 200, `${prenom}, calcul ${numero} (${c.cle} : ${c.texte}) : ${JSON.stringify(r.json)}`);
    assert.equal(r.json.enregistree, "ok");
  }
}

test("évaluation personnalisée, lot 2 : la règle, le moteur et le serveur de bout en bout", {skip: phpPresent() ? false : "PHP absent sur ce poste", timeout: 300000}, async () => {
  const parcours = {"Léa": eleveAvec(105), "Noah": eleveAvec(60), "Kévin": eleveAvec(21), "Zoé": null};
  const gagnees = Object.fromEntries(Object.entries(parcours).map(([p, x]) => [p, x ? EVAL.gagneesDe(P.resumeProf(x, C, AUJ)) : new Set()]));
  assert.deepEqual(Object.values(gagnees).map(g => g.size), [105, 60, 21, 0], "la règle relit les étoiles gagnées");
  const s = await demarrer(Object.keys(parcours));
  try {
    // ------------------------------------------------ même liste pour toute la classe
    const reglage = {sorte: "niveau", de: 1, a: 4, taille: 40, calculs: 30, liste: "commune", minutes: 20};
    const graineListe = "apercu-405";
    const commune = EVAL.listeDe(EVAL.sacDe(ETOILES, new Set(), reglage), graineListe, reglage.taille).map(x => x.cle);
    assert.equal(commune.length, 40, "quarante étoiles communes");
    const listeKevin = EVAL.listeDe(EVAL.sacDe(ETOILES, new Set(), Object.assign({}, reglage, {a: 1})), graineListe, reglage.taille).map(x => x.cle);
    assert.ok(listeKevin.length >= 15 && listeKevin.every(cle => ETOILES.find(x => x.cle === cle).etage === 1), "Kévin : le CP seul");
    let r = await s.prof("evalcalcul.ouvrir", {nom: "Rentrée", reglage, commune, listes: {[s.eleves["Kévin"].id]: listeKevin}});
    assert.equal(r.code, 200, JSON.stringify(r.json));
    assert.equal(r.json.evaluation.etat, "entrainement");
    assert.deepEqual(r.json.evaluation.eleves.map(e => [e.prenom, e.liste, e.propre]), [["Kévin", listeKevin.length, true], ["Léa", 40, false], ["Noah", 40, false], ["Zoé", 40, false]]);

    // Zoé, qui n'a aucune étoile, reçoit la liste de la classe : c'est ce qu'elle doit préparer.
    r = await s.eleve("Zoé");
    assert.deepEqual(r.json.evaluation.liste, commune, "la liste figée arrive à l’élève");
    assert.equal(r.json.evaluation.graine_officielle, null);

    // Deux entraînements de Léa : chacun trente calculs, pas les mêmes étoiles dans le même ordre.
    const vus = [];
    for (const fausses of [[3, 7, 12, 20], [5]]) {
      r = await s.eleve("Léa", {commencer: "entrainement"});
      assert.equal(r.code, 200, JSON.stringify(r.json));
      const passage = r.json.evaluation.en_cours;
      const calculs = calculsDuPassage(r.json.evaluation.liste, passage.graine, passage.graine, r.json.evaluation.calculs);
      assert.equal(calculs.length, 30);
      assert.equal(new Set(calculs.map(c => c.cle)).size, 30, "trente étoiles différentes de la liste");
      vus.push(calculs.map(c => c.cle));
      await passer(s, "Léa", passage, calculs, fausses);
    }
    assert.notDeepEqual(vus[0], vus[1], "deux entraînements : deux tirages");
    // (La graine de chaque passage est tirée au hasard par le serveur : deux tirages de 30 parmi 40
    // en voient moins de 35 environ une fois sur 140. Ici, seulement ce qui est toujours vrai ;
    // « presque toute la liste » se mesure sur 400 paires de graines fixes.)
    assert.ok(new Set([...vus[0], ...vus[1]]).size > 30, "le deuxième entraînement montre des étoiles que le premier n’avait pas");
    const liste = ETOILES.filter(x => commune.includes(x.cle));
    const ensemble = Array.from({length: 400}, (_, i) => new Set([2 * i + 1, 2 * i + 2].flatMap(g => EVAL.passageDe(liste, EVAL.hacher(`essai|${g}`), 30).map(x => x.cle))).size);
    assert.ok(ensemble.filter(n => n >= 35).length >= 380, "deux entraînements font voir presque toute la liste");
    r = await s.eleve("Léa");
    assert.deepEqual(r.json.evaluation.passages.map(p => [p.sorte, p.etat, p.justes, p.total]), [["entrainement", "fini", 26, 30], ["entrainement", "fini", 29, 30]], "ses deux scores sont gardés");
    assert.equal(r.json.evaluation.erreurs.length, 5, "ses cinq erreurs, avec le calcul");
    assert.ok(r.json.evaluation.erreurs.every(e => commune.includes(e.cle) && e.texte && e.reponse === "" && e.attendu), "chaque erreur dit l’étoile, le calcul, la bonne réponse");

    // ------------------------------------------------ l'officielle
    r = await s.prof("evalcalcul.lancer");
    assert.equal(r.json.evaluation.etat, "officielle");
    const officielle = {};
    for (const [prenom, fausses] of [["Léa", [2]], ["Noah", [1, 2, 3, 4, 5, 6]], ["Zoé", Array.from({length: 30}, (_, i) => i + 1)], ["Kévin", [10]]]) {
      r = await s.eleve(prenom, {commencer: "officielle"});
      assert.equal(r.code, 200, JSON.stringify(r.json));
      const e = r.json.evaluation;
      assert.equal(typeof e.graine_officielle, "number");
      officielle[prenom] = calculsDuPassage(e.liste, e.graine_officielle, e.en_cours.graine, e.calculs);
      await passer(s, prenom, e.en_cours, officielle[prenom], fausses);
    }
    const etoiles = prenom => officielle[prenom].map(c => c.cle);
    assert.deepEqual(etoiles("Noah"), etoiles("Léa"), "les mêmes étoiles, dans le même ordre");
    assert.deepEqual(etoiles("Zoé"), etoiles("Léa"));
    const pareils = officielle["Léa"].filter((c, i) => c.texte === officielle["Noah"][i].texte).length;
    assert.ok(pareils <= 10, `des nombres différents d’un élève à l’autre (${pareils} calculs identiques sur 30)`);
    assert.ok(etoiles("Kévin").every(cle => listeKevin.includes(cle)), "Kévin : ses étoiles à lui");
    assert.notDeepEqual(etoiles("Léa"), vus[0], "l’officielle n’est pas un entraînement déjà vu");

    r = await s.prof("evalcalcul.etat");
    const e = r.json.evaluation;
    assert.deepEqual([e.inscrits, e.commences, e.finis], [4, 4, 4]);
    assert.deepEqual(e.eleves.map(x => [x.prenom, x.officielle.justes, x.officielle.total, x.entrainements]), [["Kévin", 29, 30, 0], ["Léa", 29, 30, 2], ["Noah", 24, 30, 0], ["Zoé", 0, 30, 0]]);
    assert.deepEqual(e.eleves[1].meilleur, {justes: 29, total: 30});
    // Les étoiles les plus ratées, recomptées ici à partir de ce qui a été
    // posé : la plus ratée d'abord, puis l'ordre des clés. (Le test
    // attendait « le calcul 2 de la liste commune » en tête : faux une fois
    // sur quelques dizaines — les graines sont tirées par le serveur, et
    // Kévin, dont la liste est courte, voit une étoile deux fois ou rate au
    // calcul 10 une étoile que Noah et Zoé ont ratée aussi.)
    const comptes = new Map();
    for (const [prenom, fausses] of [["Léa", [2]], ["Noah", [1, 2, 3, 4, 5, 6]], ["Zoé", Array.from({length: 30}, (_, i) => i + 1)], ["Kévin", [10]]]) {
      officielle[prenom].forEach((c, i) => {
        const x = comptes.get(c.cle) || {cle: c.cle, posees: 0, ratees: 0};
        x.posees += 1;
        if (fausses.includes(i + 1)) x.ratees += 1;
        comptes.set(c.cle, x);
      });
    }
    const attendues = [...comptes.values()].sort((p, q) => q.ratees - p.ratees || (p.cle < q.cle ? -1 : p.cle > q.cle ? 1 : 0));
    assert.deepEqual(e.etoiles, attendues, "les étoiles les plus ratées, la plus ratée d’abord");
    assert.ok(e.etoiles[0].ratees >= 3 && e.etoiles.find(x => x.cle === etoiles("Léa")[1]).ratees >= 3, "le calcul 2 de la liste commune : raté par Léa, Noah et Zoé");

    r = await s.prof("evalcalcul.contenu");
    const lea = r.json.contenu.eleves.find(x => x.prenom === "Léa");
    assert.equal(lea.passages.length, 3);
    assert.deepEqual(lea.passages[0].reponses.map(x => x.texte), officielle["Léa"].map(c => c.texte), "le calcul posé est gardé tel qu’il a été posé");
    assert.equal(lea.passages[0].reponses[1].juste, false);

    r = await s.prof("evalcalcul.fermer");
    assert.equal(r.json.evaluation.etat, "fermee");
    assert.equal((await s.eleve("Léa")).json.evaluation, null);

    // ------------------------------------------------ liste de chacun, sans entraînement
    const chacun = {sorte: "etoiles", de: 1, a: 1, taille: 40, calculs: 30, liste: "chacun", minutes: 0};
    const listes = {};
    for (const prenom of Object.keys(parcours)) {
      const liste = EVAL.listeDe(EVAL.sacDe(ETOILES, gagnees[prenom], chacun), EVAL.graineEleve("eval-2", s.eleves[prenom].id), chacun.taille).map(x => x.cle);
      if (liste.length) listes[s.eleves[prenom].id] = liste;
    }
    assert.equal(Object.keys(listes).length, 3, "Zoé, sans étoile, n’a pas de liste");
    r = await s.prof("evalcalcul.ouvrir", {reglage: chacun, entrainement: false, listes});
    assert.equal(r.code, 200, JSON.stringify(r.json));
    assert.deepEqual(r.json.evaluation.eleves.map(x => [x.prenom, x.liste]), [["Kévin", 21], ["Léa", 40], ["Noah", 40], ["Zoé", null]]);
    assert.equal(r.json.evaluations.length, 2, "la première évaluation est gardée");
    r = await s.eleve("Kévin", {commencer: "officielle"});
    const k = r.json.evaluation;
    assert.ok(k.liste.every(cle => gagnees["Kévin"].has(cle)), "seulement des étoiles qu’il a gagnées");
    const calculs = calculsDuPassage(k.liste, k.graine_officielle, k.en_cours.graine, k.calculs);
    assert.equal(calculs.length, 30, "21 étoiles : trente calculs, neuf étoiles posées deux fois");
    await passer(s, "Kévin", k.en_cours, calculs);
    r = await s.eleve("Zoé", {commencer: "officielle"});
    assert.deepEqual([r.code, r.json.raison], [409, "liste"]);
    // Kévin gagne des étoiles APRÈS l'ouverture : sa liste ne bouge pas.
    assert.deepEqual((await s.eleve("Kévin")).json.evaluation.liste, k.liste, "la liste est figée");
  } finally {
    s.arreter();
  }
});
