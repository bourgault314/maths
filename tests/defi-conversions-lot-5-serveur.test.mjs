// Défi conversions, lot 5 (06/12/2026) : l'appli sur le serveur de suivi.
//  - les deux parcours de référence du serveur sont à jour (le moteur les
//    fabrique, _serveur/tests/lancer.php les passe au filtre) ;
//  - tout ce que le moteur écrit passe les motifs du catalogue
//    (lib/applis.php) : les 63 codes d'étoile, tous les noms de faits ;
//  - l'appareil ne garde jamais un code d'élève en clair ;
//  - la tuile de Mon espace, le résumé de « Ma classe » ;
//  - le client : la lecture dit sa version (5 depuis le journal des étoiles), il n'envoie rien tant que le
//    serveur ne protège pas cette version, puis envoie ; un conflit (409)
//    fusionne sans rien perdre.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {parcoursOrdinaire, parcoursPire, CHEMIN, CHEMIN_PIRE} from "../scripts/generer-parcours-reference-defi-conversions.mjs";

const require = createRequire(import.meta.url);
const P = require("../outils/conversions/defi_conversions_parcours.js");
const G = require("../outils/conversions/conversions_generateurs.js");
const CARTE = require("../outils/conversions/conversions_carte.js");
const APPLIS = readFileSync(new URL("../_serveur/public/lib/applis.php", import.meta.url), "utf8");

function memoire() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k),
    key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, _m: m
  };
}
const attendre = ms => new Promise(resolve => setTimeout(resolve, ms));

// Le bloc « defi-conversions » du catalogue, et ses motifs (PCRE → JS).
function blocCatalogue() {
  const debut = APPLIS.indexOf("'defi-conversions' => [");
  assert.ok(debut > 0, "« defi-conversions » est au catalogue");
  const fin = APPLIS.indexOf("\n    ],\n", debut);
  return APPLIS.slice(debut, fin);
}
function motifs() {
  const bloc = blocCatalogue();
  const zone = bloc.slice(bloc.indexOf("'motifs' => ["));
  return [...zone.matchAll(/'\/(.+?)\/(u?)',/g)].map(m => new RegExp(m[1].replace(/\\z/g, "$"), m[2]));
}

test("les parcours de référence du serveur sont à jour", () => {
  assert.deepEqual(JSON.parse(readFileSync(CHEMIN, "utf8")), parcoursOrdinaire(),
    "relancer : node scripts/generer-parcours-reference-defi-conversions.mjs");
  assert.deepEqual(JSON.parse(readFileSync(CHEMIN_PIRE, "utf8")), parcoursPire(),
    "relancer : node scripts/generer-parcours-reference-defi-conversions.mjs");
  const pire = JSON.stringify(parcoursPire());
  assert.ok(pire.length < 60000, `le pire cas tient sous 60 000 octets (${pire.length})`);
});

test("les 63 codes d'étoile et tous les noms de faits passent les motifs du catalogue ; le reste non", () => {
  const m = motifs();
  const passe = cle => m.some(r => r.test(cle));
  assert.equal(P.CODES.length, 63);
  for (const code of P.CODES_GARDES) assert.ok(passe(code), `étoile ${code}`);
  let n = 0;
  for (const e of CARTE.ETOILES) for (const f of G.faitsEtoile(e.code)) { n += 1; assert.ok(passe(f), `fait ${f} (${e.code})`); }
  assert.ok(n > 100, `des faits (${n})`);
  for (const sale of ["Rania", "ZZ9", "r:c2:prenom", "r:c2\n", "u:kg-t ", "s:mardi", "0", "1000"]) assert.ok(!passe(sale), `« ${sale} » refusé`);
  assert.match(blocCatalogue(), /'version_min' => 5,/);
  assert.match(blocCatalogue(), /'version_max' => 5,/);
  assert.match(readFileSync(new URL("../outils/conversions/defi_conversions_parcours.js", import.meta.url), "utf8"), /^\s*const VERSION = 5;/m,
    "Mon espace lit ce format dans le fichier (format_moteur)");
});

test("sur l'appareil, aucune clé ne dit un code d'élève ; chaque code a sa case", async () => {
  const st = memoire();
  const p = P.gagner(P.creer(), "R2", "2026-12-06", {parTente: true}).parcours;
  assert.equal(P.sauver(st, p, "ABCDEF"), true);
  P.sauver(st, P.creer(), "GHJKLM");
  const cles = [...st._m.keys()];
  assert.ok(cles.every(k => !/ABCDEF|GHJKLM/i.test(k) && !/ABCDEF|GHJKLM/.test(st.getItem(k))), cles.join(", "));
  assert.equal(P.clesRevelentUnCode(st), false);
  assert.ok(P.charger(st, "ABCDEF").etoiles.R2, "l'étoile de l'un");
  assert.ok(!P.charger(st, "GHJKLM").etoiles.R2, "rien chez l'autre");
  assert.ok(!P.charger(st, "").etoiles.R2, "ni chez le visiteur");
});

test("la tuile de Mon espace et le résumé de « Ma classe »", () => {
  assert.deepEqual(P.resumeTuile(P.creer(), CARTE), {vide: true}, "rien tant qu'aucune étoile n'est tenue");
  const r = P.resumeTuile(parcoursOrdinaire(), CARTE);
  assert.equal(r.vide, false);
  assert.match(r.texte, /^Ceinture \S+ · \d+ étoiles? sur \d+$/);
  assert.doesNotMatch(r.texte, /\b[A-Z]\d/, "aucun code d'étoile");
  const s = P.resumeSuivi(parcoursOrdinaire(), {aujourdhui: "2026-12-06"});
  assert.equal(s.appli, "defi-conversions");
  assert.ok(s.jours.length >= 1 && s.dernier);
  assert.ok(s.feliciter.some(f => f.type === "etoiles" && f.etoiles > 0), "des étoiles gagnées depuis lundi");
});

// Un client sous le code ABCDEF, un appareil et un faux serveur.
function client(st, {distant = null, aJour = true, conflit = null} = {}) {
  const onglet = new Map([["mathsgo-suivi-code", "ABCDEF"]]);
  const session = {getItem: k => (onglet.has(k) ? onglet.get(k) : null), setItem: (k, v) => onglet.set(k, String(v)), removeItem: k => onglet.delete(k)};
  const serveur = {distant, revision: distant ? 5 : 0, lectures: [], envois: [], conflit};
  const reponse = (status, d) => Promise.resolve({status, json: () => Promise.resolve(d), headers: {get: () => null}});
  const fetch = (url, options) => {
    const corps = JSON.parse(options.body);
    if (/eleve\.php$/.test(url)) return reponse(200, {ok: true, prenom: "Rania", classe: "405"});
    assert.equal(corps.appli, "defi-conversions");
    if (corps.lire) {
      serveur.lectures.push(corps);
      const annonce = aJour ? {version_min: 5} : {};
      return reponse(200, serveur.distant ? {ok: true, existe: true, parcours: serveur.distant, revision: serveur.revision, ...annonce} : {ok: true, existe: false, revision: 0, ...annonce});
    }
    serveur.envois.push(corps);
    if (serveur.conflit) {
      // Un autre appareil a écrit entre-temps : 409 et l'état actuel.
      serveur.distant = serveur.conflit;
      serveur.conflit = null;
      serveur.revision += 1;
      return reponse(409, {ok: false, conflit: true, parcours: serveur.distant, revision: serveur.revision});
    }
    serveur.distant = corps.parcours;
    serveur.revision += 1;
    return reponse(200, {ok: true, revision: serveur.revision});
  };
  const c = P.creerClient({stockage: () => st, stockageSession: () => session, fetch, horloge: {now: () => new Date("2026-12-06T10:00:00").getTime()}});
  return {c, serveur};
}

test("serveur d'avant le FTP : la page lit en disant sa version 5, et n'envoie RIEN ; serveur à jour : l'envoi part", async () => {
  const st = memoire();
  const {c, serveur} = client(st, {aJour: false});
  await c.demarrer();
  await attendre(20);
  assert.deepEqual(serveur.lectures.map(l => l.version), [5], "la lecture dit la version 5");
  c.sauverParcours(P.gagner(c.parcours, "R2", "2026-12-06", {parTente: true}).parcours);
  await attendre(900);
  assert.equal(serveur.envois.length, 0, "rien n'est parti");
  assert.ok(P.charger(st, "ABCDEF").etoiles.R2, "le travail est rangé sur l'appareil");
  const b = client(memoire());
  await b.c.demarrer();
  await attendre(20);
  b.c.sauverParcours(P.gagner(b.c.parcours, "R2", "2026-12-06", {parTente: true}).parcours);
  await attendre(900);
  assert.equal(b.serveur.envois.length, 1);
  assert.equal(b.serveur.envois[0].parcours.version, 5);
  assert.ok(b.serveur.envois[0].parcours.etoiles.R2);
  assert.equal(b.serveur.envois[0].base_revision, 0);
});

test("un conflit (un autre appareil a écrit) : la page fusionne et renvoie les deux étoiles", async () => {
  const autre = P.pourServeur(P.gagner(P.creer(), "R1", "2026-12-06", {parTente: true, faits: G.faitsEtoile("R1"), parJour: 10}).parcours);
  const {c, serveur} = client(memoire(), {conflit: autre});
  await c.demarrer();
  await attendre(20);
  c.sauverParcours(P.gagner(c.parcours, "R2", "2026-12-06", {parTente: true}).parcours);
  await attendre(1500);
  assert.ok(serveur.envois.length >= 2, `renvoyé après le conflit (${serveur.envois.length})`);
  const dernier = serveur.envois[serveur.envois.length - 1].parcours;
  assert.ok(dernier.etoiles.R1 && dernier.etoiles.R2, "les deux étoiles");
  assert.ok(c.parcours.etoiles.R1, "la page a reçu l'étoile de l'autre appareil");
});
