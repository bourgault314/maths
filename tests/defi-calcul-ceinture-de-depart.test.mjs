// Lot « ceinture de départ » de Défi calcul (24/12/2026, demande de
// Gwenaël) : le professeur choisit d'où partent « Commencer » et
// « Continuer » — pour la classe, et autrement pour un élève. Sans réglage :
// le CP, exactement comme avant. Rien ne se ferme, rien ne se donne.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const J = "2027-01-04";
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const neuf = () => P.creerParcours();
const suite = (p, o = {}) => P.continuer(p, CARTE, Object.assign({aujourdhui: J, sansPaquet: true}, o));
const cles = etage => P.carteEleve(neuf(), CARTE, {aujourdhui: J}).etages[etage - 1].lignes.flatMap(l => l.etoiles.map(e => e.cle));
const essai = (p, cle, juste) => {
  const [module, n] = cle.split("-");
  const total = CORE.tailleTentative(cle);
  return P.appliquerTentative(p, {module, niveau: Number(n), reponses: Array.from({length: total}, () => ({juste, ms: 2000}))},
    {aujourdhui: J, carte: CARTE, ouvertes: [cle]}).parcours;
};
const gagnerEtage = (p, etage) => cles(etage).reduce((q, cle) => essai(q, cle, true), p);

test("l'ordre : du départ vers le haut, puis les ceintures d'avant", () => {
  assert.deepEqual(P.ordreDesEtages(6), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(P.ordreDesEtages(6, 1), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(P.ordreDesEtages(6, 4), [4, 5, 6, 1, 2, 3]);
  // Un départ au-delà de « Jusqu'à quelle ceinture » vaut la dernière.
  assert.deepEqual(P.ordreDesEtages(3, 8), [3, 1, 2]);
  for (const faux of [0, -1, 12, 2.5, "4", null, undefined, NaN]) assert.deepEqual(P.ordreDesEtages(3, faux), [1, 2, 3], String(faux));
});

test("les réglages lus : rien d'écrit au CP, et l'onglet les garde", () => {
  assert.deepEqual(P.reglagesDeSeance({}), {minutes: 10, palier: 11});
  assert.deepEqual(P.reglagesDeSeance({"defi-calcul": {depart: 1}}), {minutes: 10, palier: 11});
  assert.deepEqual(P.reglagesDeSeance({"defi-calcul": {depart: 4, etage: 8}}), {minutes: 10, palier: 8, depart: 4});
  assert.deepEqual(P.reglagesDeSeance({"defi-calcul": {depart: "4"}}), {minutes: 10, palier: 11});
  const m = new Map();
  const onglet = {getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k)};
  assert.ok(P.sauverReglagesOnglet(onglet, "7K3M9P", {"defi-calcul": {depart: 4}}));
  assert.deepEqual(P.chargerReglagesOnglet(onglet, "7K3M9P"), {minutes: 10, palier: 11, depart: 4});
  P.sauverReglagesOnglet(onglet, "7K3M9P", {});
  assert.deepEqual(P.chargerReglagesOnglet(onglet, "7K3M9P"), {minutes: 10, palier: 11});
  assert.equal(m.size, 0);
});

test("un élève neuf : « Continuer » et la carte partent de la ceinture choisie, tout reste ouvert", () => {
  assert.equal(suite(neuf()).etage, 1);
  for (let depart = 1; depart <= 11; depart += 1) {
    assert.equal(suite(neuf(), {depart}).etage, depart);
    const carte = P.carteEleve(neuf(), CARTE, {aujourdhui: J, depart});
    assert.equal(carte.courant, depart);
    assert.deepEqual(carte.etages, P.carteEleve(neuf(), CARTE, {aujourdhui: J}).etages, "aucune étoile ne change d'état");
    const s = P.etatSeance(neuf(), CARTE, {aujourdhui: J, depart});
    assert.equal(s.continuer.etage, depart);
    assert.equal(s.but.etage, depart);
  }
  assert.equal(suite(neuf(), {depart: 9, palier: 5}).etage, 5, "jamais au-delà de « Jusqu'à »");
});

test("la ceinture finie, il monte ; tout le haut fini, il revient aux ceintures d'avant", () => {
  let p = gagnerEtage(neuf(), 4);
  assert.equal(suite(p, {depart: 4, palier: 5}).etage, 5);
  p = gagnerEtage(p, 5);
  const c = suite(p, {depart: 4, palier: 5});
  assert.equal(c.type, "etoile");
  assert.equal(c.etage, 1);
  assert.equal(P.etatCeintures(p, CARTE, 5, 4).prochaine, 1);
});

test("un élève déjà avancé : ses étoiles et ses ceintures ne bougent pas", () => {
  const p = gagnerEtage(neuf(), 1);
  const avant = JSON.stringify(p);
  assert.equal(suite(p).etage, 2);
  assert.equal(suite(p, {depart: 6}).etage, 6);
  assert.equal(JSON.stringify(p), avant);
  assert.equal(P.etatCeintures(p, CARTE, 11, 6).porte, 1);
  assert.equal(P.resumeProf(p, CARTE, J, {depart: 6}).ceintures.prochaine, 6);
  assert.equal(P.resumeProf(p, CARTE, J).ceintures.prochaine, 2);
});

test("« Je tente » raté au départ : l'étoile plus facile de la même famille, ou J'apprends — jamais un saut au hasard sous le départ", () => {
  let descendus = 0;
  for (let depart = 2; depart <= 11; depart += 1) {
    const premiere = suite(neuf(), {depart});
    const p = essai(neuf(), `${premiere.module}-${premiere.niveau}`, false);
    const c = suite(p, {depart});
    const facile = P.plusFacile(p, CARTE, premiere.module, premiere.niveau, {aujourdhui: J});
    if (facile) { descendus += 1; assert.equal(c.raison, "plusFacile"); assert.ok(c.etage < depart); }
    else { assert.equal(`${c.module}-${c.niveau}`, `${premiere.module}-${premiere.niveau}`); assert.equal(c.action, "apprends"); }
  }
  assert.ok(descendus > 0);
});

test("deux ratés de suite, sous le départ : pas de saut au CP (relecture Codex, point 2)", () => {
  let vus = 0;
  for (let depart = 3; depart <= 11; depart += 1) {
    // À chaque étoile proposée dans la ceinture de départ : la rater, puis
    // rater l'étoile plus facile ; sinon la gagner, et passer à la suivante.
    let p = neuf();
    for (let tour = 0; tour < 12; tour += 1) {
      const c = suite(p, {depart, palier: depart});
      if (c.type !== "etoile" || c.etage !== depart) break;
      const unRate = essai(p, `${c.module}-${c.niveau}`, false);
      const facile = suite(unRate, {depart, palier: depart});
      if (facile.raison === "plusFacile" && facile.etage < depart) {
        vus += 1;
        const deuxRates = essai(unRate, `${facile.module}-${facile.niveau}`, false);
        const apres = suite(deuxRates, {depart, palier: depart});
        const encore = P.plusFacile(deuxRates, CARTE, facile.module, facile.niveau, {aujourdhui: J});
        const permises = [c, facile, encore].filter(Boolean).map(e => `${e.module}-${e.niveau}`);
        assert.ok(apres.etage >= depart || permises.includes(`${apres.module}-${apres.niveau}`),
          `départ ${depart} : ${c.module}-${c.niveau} puis ${facile.module}-${facile.niveau} ratées → ${apres.module}-${apres.niveau} (étage ${apres.etage})`);
      }
      p = essai(p, `${c.module}-${c.niveau}`, true);
    }
  }
  assert.ok(vus > 10, `${vus} cas joués`);
});

test("la page du professeur : la prochaine ceinture jamais au-delà de « Jusqu'à » (relecture Codex, point 4)", () => {
  const p = gagnerEtage(neuf(), 4);
  const c = P.resumeProf(p, CARTE, J, {depart: 4, palier: 4}).ceintures;
  assert.equal(c.prochaine, 1);
  assert.equal(c.porte, 4, "la ceinture gagnée reste portée");
});

test("le serveur : un choix de 1 à 11, le CP d'abord ; l'élève l'emporte sur sa classe, même pour le CP", t => {
  const php = spawnSync("php", ["-v"]);
  if (php.status !== 0) { t.skip("PHP absent"); return; }
  const applis = fileURLToPath(new URL("../_serveur/public/lib/applis.php", import.meta.url));
  const code = `require ${JSON.stringify(applis)};
    $classe = ['applis' => 'defi-calcul', 'reglages' => json_encode(reglages_recus(['defi-calcul' => ['depart' => 4]], []))];
    $faux = 0; foreach ([0, 12, '4', 4.0, null] as $v) { try { reglages_recus(['defi-calcul' => ['depart' => $v]], []); } catch (InvalidArgumentException $e) { $faux++; } }
    echo json_encode(['classe' => reglages_de_classe($classe), 'cp' => reglages_recus(['defi-calcul' => ['depart' => 1]], reglages_de_classe($classe)),
      'suit' => acces_de_l_eleve($classe, null)['reglages'], 'lui' => acces_de_l_eleve($classe, null, reglages_eleve_pour_la_base(reglages_eleve_recus(['defi-calcul' => ['depart' => 1]])))['reglages'], 'faux' => $faux]);`;
  const r = spawnSync("php", ["-r", code], {encoding: "utf8"});
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const lu = JSON.parse(r.stdout);
  assert.deepEqual(lu.classe, {"defi-calcul": {depart: 4}});
  assert.deepEqual(lu.suit, {"defi-calcul": {depart: 4}});
  assert.deepEqual(lu.lui, {"defi-calcul": {depart: 1}});
  assert.equal(lu.cp["defi-calcul"]?.depart, undefined, "le CP ne s'écrit pas");
  assert.equal(lu.faux, 5);
});

test("la page de l'élève donne le départ partout où « Continuer » se décide ; le visiteur sans code part de sa dernière étoile gagnée (30/12)", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /const departRegle = \(\) => \(visiteurSansCode\(\) \? departDuVisiteur\(\) : reglagesSeance\(\)\.depart \|\| 1\);/);
  assert.match(page, /const visiteurSansCode = \(\) => !MODE_PROF && !codeSuivi && !essaiActif;/);
  assert.match(page, /const optionsCarte = .*depart: departRegle\(\)/);
  assert.match(page, /const optionsDeBilan = .*depart: departRegle\(\)/);
  assert.match(page, /terminerCalculsDuJour\(.*depart: departRegle\(\)/);
  assert.match(page, /if \(!codeSuivi\) return PARCOURS\.reglagesParDefaut\(\);/);
  assert.equal(P.reglagesParDefaut().depart, undefined);
  assert.equal(lire("_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("outils/calcul_mental/defi_calcul_mon_parcours.js"));
});
