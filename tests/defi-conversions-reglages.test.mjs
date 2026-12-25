// Les réglages de Défi conversions (25/12/2026, demande de Gwenaël : comme
// Défi calcul) : la durée d'une séance, la ceinture de départ, jusqu'à quelle
// ceinture — pour la classe, et autrement pour un élève. Le moteur ici ; le
// serveur dans _serveur/tests/lancer.php ; les écrans, sur le vrai serveur,
// dans tests/defi-conversions-reglages-ecrans.cjs.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const P = require("../outils/conversions/defi_conversions_parcours.js");
const CARTE = require("../outils/conversions/conversions_carte.js");
const lire = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

const CODE = "ABCDEF";
const LIGNES = CARTE.PALIERS.flatMap(p => CARTE.lignesDuPalier(p.n).map(l => ({palier: p.n, codes: l.etoiles.map(e => e.code)})));
const lignes = (palier, depart) => P.ordreDesCeintures(palier, depart).flatMap(n => LIGNES.filter(l => l.palier === n));
const premiere = n => CARTE.lignesDuPalier(n)[0].etoiles[0].code;
const memoire = () => { const m = new Map(); return {getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k)}; };

test("sans réglage, rien ne change : 10 minutes, les six ceintures, le CE1", () => {
  const defaut = {minutes: 10, palier: 6, depart: 1};
  [undefined, null, [], {}, {"defi-calcul": {minutes: 15, etage: 2}}, {"defi-conversions": null}, {"defi-conversions": {minutes: 12, etage: 7, depart: 0}}, {"defi-conversions": {minutes: "15", etage: 2.5}}]
    .forEach(r => assert.deepEqual(P.reglagesDeSeance(r), defaut, JSON.stringify(r)));
  assert.equal(P.SEUILS.minutes, 10);
  const p = P.creer();
  assert.deepEqual(P.etoileSuivante(p, lignes(6, 1)), P.etoileSuivante(p, LIGNES));
  assert.deepEqual(P.carteEleve(p, CARTE), P.carteEleve(p, CARTE, {palier: 6, depart: 1}));
});

test("les réglages lus : le départ ne dépasse jamais la dernière ceinture", () => {
  assert.deepEqual(P.reglagesDeSeance({"defi-conversions": {minutes: 15, etage: 4, depart: 2}}), {minutes: 15, palier: 4, depart: 2});
  assert.deepEqual(P.reglagesDeSeance({"defi-conversions": {etage: 3, depart: 5}}), {minutes: 10, palier: 3, depart: 3});
});

test("« Continuer » : du départ vers le haut, puis les ceintures d'avant", () => {
  assert.deepEqual(P.ordreDesCeintures(), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(P.ordreDesCeintures(5, 3), [3, 4, 5, 1, 2]);
  assert.deepEqual(P.ordreDesCeintures(2, 6), [2, 1]);
  let p = P.creer();
  assert.equal(P.etoileSuivante(p, lignes(4, 3)).code, premiere(3));
  const gagnerTout = n => CARTE.etoilesDuPalier(n).forEach(e => { p = P.gagner(p, e.code, "2026-12-25", {parTente: true}).parcours; });
  gagnerTout(3); gagnerTout(4);
  assert.equal(P.etoileSuivante(p, lignes(4, 3)).palier, 1, "après la dernière ceinture montrée, celles d'avant");
  gagnerTout(1); gagnerTout(2);
  assert.equal(P.etoileSuivante(p, lignes(4, 3)), null, "rien au-delà");
});

test("une étoile au-delà de la dernière ceinture ne revient pas, sans rien perdre", () => {
  const [bas, haut] = [premiere(1), premiere(5)];
  let p = P.creer();
  [bas, haut].forEach(c => { p = P.gagner(p, c, "2026-12-01", {parTente: true}).parcours; });
  const montree = c => CARTE.etoile(c).palier <= 3;
  assert.deepEqual(P.retoursDus(p, "2026-12-25").sort(), [bas, haut].sort());
  assert.deepEqual(P.retoursDus(p, "2026-12-25", montree), [bas]);
  const du = P.paquetDuJour(p, "2026-12-25", montree);
  assert.deepEqual([du.total, du.reste, du.paquet.map(x => x.code)], [1, 0, [bas]]);
  assert.ok(P.estTenue(p, haut), "elle reste gagnée");
  // Pour le professeur : ce qui revient et la ceinture en cours suivent, la liste reste entière.
  const c = P.carteEleve(p, CARTE, {aujourdhui: "2026-12-25", palier: 3, depart: 2});
  assert.deepEqual([c.dues, c.courant, c.ceintures.length, c.tenues], [1, 2, 6, 2]);
});

test("l'onglet garde les réglages, liés au code", () => {
  const s = memoire();
  assert.ok(P.sauverReglagesOnglet(s, CODE, {"defi-conversions": {minutes: 15, etage: 4, depart: 2}}));
  assert.deepEqual(P.chargerReglagesOnglet(s, CODE), {minutes: 15, palier: 4, depart: 2});
  assert.deepEqual(P.chargerReglagesOnglet(s, "GHJKLM"), P.reglagesParDefaut(), "un autre code : les défauts");
  assert.deepEqual(P.chargerReglagesOnglet(s, ""), P.reglagesParDefaut(), "sans code : les défauts");
  s.setItem(P.CLE_REGLAGES, "{abîmé");
  assert.deepEqual(P.chargerReglagesOnglet(s, CODE), P.reglagesParDefaut());
});

test("le client : les réglages du serveur, relus au retour une fois par minute au plus, oubliés en partant", async () => {
  const session = memoire();
  session.setItem(P.CLE_CODE, CODE);
  let regles = {"defi-conversions": {minutes: 15, etage: 4, depart: 2}};
  let lectures = 0;
  let redessine = 0;
  let heure = 1.8e12;
  const repond = donnees => ({ok: true, status: 200, headers: {get: () => null}, json: async () => donnees, text: async () => JSON.stringify(donnees)});
  const local = memoire();
  const client = P.creerClient({stockage: () => local, stockageSession: () => session, horloge: {now: () => heure}, rendre: {parcours: () => { redessine += 1; }},
    fetch: async url => {
      if (String(url).includes("eleve.php")) { lectures += 1; return repond({ok: true, prenom: "Léa", classe: "6e A", reglages: regles}); }
      return repond({ok: true, existe: false, version_min: P.VERSION});
    }});
  const laisser = () => new Promise(r => setTimeout(r, 20));
  assert.deepEqual(client.reglages, P.reglagesParDefaut(), "avant la réponse, les défauts");
  client.demarrerSuivi();
  await laisser();
  assert.deepEqual(client.reglages, {minutes: 15, palier: 4, depart: 2});
  assert.ok(redessine, "la page se redessine");
  regles = {};
  client.rafraichirReglages();
  await laisser();
  assert.equal(lectures, 1, "moins d'une minute : pas de nouvelle lecture");
  heure += 61000;
  client.rafraichirReglages();
  await laisser();
  assert.equal(lectures, 2);
  assert.deepEqual(client.reglages, P.reglagesParDefaut(), "rendus au défaut");
  assert.ok(session.getItem(P.CLE_REGLAGES));
  client.quitterSuivi();
  assert.deepEqual(client.reglages, P.reglagesParDefaut());
  assert.equal(session.getItem(P.CLE_REGLAGES), null, "le code ne reste pas dans l'onglet");
});

test("ouverte hors ligne, la page lit les réglages dès que le réseau revient", async () => {
  const session = memoire();
  session.setItem(P.CLE_CODE, CODE);
  const local = memoire();
  const ecoute = {};
  let enLigne = false;
  let lectures = 0;
  const heure = 1.8e12;
  const repond = donnees => ({ok: true, status: 200, headers: {get: () => null}, json: async () => donnees, text: async () => JSON.stringify(donnees)});
  const client = P.creerClient({stockage: () => local, stockageSession: () => session, horloge: {now: () => heure}, rendre: {},
    fenetre: {addEventListener: (nom, f) => { ecoute[nom] = f; }, location: {assign() {}}},
    fetch: async url => {
      if (!enLigne) throw new Error("hors ligne");
      lectures += 1;
      return String(url).includes("eleve.php") ? repond({ok: true, prenom: "Léa", classe: "6e A", reglages: {"defi-conversions": {minutes: 15, etage: 2}}}) : repond({ok: true, existe: false, version_min: P.VERSION});
    }});
  const laisser = () => new Promise(r => setTimeout(r, 20));
  client.brancher();
  client.demarrerSuivi();
  await laisser();
  assert.equal(client.etatRepere().etat, "hors-ligne");
  enLigne = true;
  ecoute.online();
  await laisser();
  assert.deepEqual(client.reglages, {minutes: 15, palier: 2, depart: 1});
  assert.equal(client.etatRepere().etat, "ok");
  assert.equal(lectures, 2, "l'identité et le parcours, une fois chacun");
  ecoute.online();
  await laisser();
  assert.equal(lectures, 2, "le réseau qui va et vient ne relit pas à chaque fois");
});

// Un client dont le réseau se coupe, dont l'heure avance, et qui note ses appels.
function banc({session = memoire(), local = memoire()} = {}) {
  session.setItem(P.CLE_CODE, CODE);
  const ecoute = {};
  const b = {session, local, ecoute, enLigne: false, heure: 1.8e12, identites: 0, lectures: 0, envois: [], regles: {"defi-conversions": {minutes: 15, etage: 2}}, laisser: () => new Promise(r => setTimeout(r, 20))};
  const repond = donnees => ({ok: true, status: 200, headers: {get: () => null}, json: async () => donnees});
  b.client = P.creerClient({stockage: () => local, stockageSession: () => session, horloge: {now: () => b.heure}, rendre: {},
    fenetre: {addEventListener: (nom, f) => { ecoute[nom] = f; }, location: {assign() {}}},
    fetch: async (url, options) => {
      if (b.coupure) { await b.coupure; throw new Error("coupé"); }
      if (!b.enLigne) throw new Error("hors ligne");
      if (String(url).includes("eleve.php")) { b.identites += 1; const r = b.regles; if (b.retenir) await b.retenir; return repond({ok: true, prenom: "Léa", classe: "6e A", reglages: r}); }
      const corps = JSON.parse(options.body);
      if (corps.parcours) { b.envois.push(corps.parcours); return repond({ok: true, revision: b.envois.length}); }
      b.lectures += 1;
      return repond({ok: true, existe: b.existe !== false, revision: 1, version_min: P.VERSION, parcours: P.pourServeur ? P.pourServeur(P.creer()) : P.creer()});
    }});
  b.client.brancher();
  return b;
}

test("hors ligne, deux onglets : au retour du réseau, l'onglet inactif garde et envoie le travail de l'autre", async () => {
  const un = banc();
  const deux = banc({local: un.local});
  un.client.demarrerSuivi();
  deux.client.demarrerSuivi();
  await un.laisser();
  const code = premiere(1);
  deux.client.sauverParcours(P.gagner(P.creer(), code, "2026-12-25", {parTente: true}).parcours);
  un.enLigne = true;
  un.ecoute.online();
  await new Promise(r => setTimeout(r, 900));
  assert.ok(P.estTenue(P.charger(un.local, CODE), code), "la case garde l'étoile");
  assert.ok(un.envois.length && P.estTenue(P.normaliser(un.envois.at(-1)), code), "elle est envoyée");
});

test("une seule lecture à l'ouverture, une seule identité à la fois", async () => {
  const b = banc();
  b.enLigne = true;
  b.client.rafraichirReglages();
  b.client.demarrerSuivi();
  b.client.rafraichirReglages();
  await b.laisser();
  assert.deepEqual([b.identites, b.lectures], [1, 1]);
  let lacher;
  b.retenir = new Promise(r => { lacher = r; });
  b.heure += 61000;
  b.client.rafraichirReglages();
  b.heure += 61000;
  b.client.rafraichirReglages();
  lacher();
  await b.laisser();
  assert.equal(b.identites, 2);
});

test("le réseau revient pendant « C'est toujours toi ? » : le bon code relit les réglages", async () => {
  const b = banc();
  b.client.demarrerSuivi();
  await b.laisser();
  b.heure += 11 * 60000;
  b.client.verifierGarde();
  b.enLigne = true;
  b.ecoute.online();
  await b.laisser();
  assert.deepEqual([b.identites, b.lectures], [0, 0], "rien pendant la question");
  b.client.repondreGarde(true, CODE);
  await b.laisser();
  assert.deepEqual([b.identites, b.lectures], [1, 1]);
  assert.equal(b.client.reglages.minutes, 15);
  assert.equal(b.client.etatRepere().etat, "ok");
});

test("le réseau revient pendant que les lectures du démarrage échouent : elles sont refaites", async () => {
  const b = banc();
  let lacher;
  b.coupure = new Promise(ok => { lacher = ok; });
  b.client.demarrerSuivi();
  b.ecoute.online();
  b.enLigne = true;
  b.coupure = null;
  lacher();
  await b.laisser();
  assert.deepEqual([b.identites, b.lectures, b.client.etatRepere().etat, b.client.reglages.minutes], [1, 1, "ok", 15]);
});

test("première fusion, rien encore au serveur : elle est aussi rangée sur l'appareil", async () => {
  const un = banc();
  const deux = banc({local: un.local});
  un.existe = false;
  const [a, z] = [premiere(1), premiere(2)];
  un.client.demarrerSuivi();
  deux.client.demarrerSuivi();
  await un.laisser();
  [[un, a], [deux, z]].forEach(([b, c]) => b.client.sauverParcours(P.gagner(P.creer(), c, "2026-12-25", {parTente: true}).parcours));
  un.enLigne = true;
  un.ecoute.online();
  await new Promise(ok => setTimeout(ok, 900));
  const range = P.charger(un.local, CODE);
  assert.ok(P.estTenue(range, a) && P.estTenue(range, z), "les deux étoiles sur l'appareil");
});

test("les pages : la même liste de ceintures que la carte, et rien d'écrit en dur", () => {
  const prof = lire("_serveur/public/prof/index.php");
  const debut = prof.indexOf("const PALIERS_CONV = ") + "const PALIERS_CONV = ".length;
  const paliers = new Function(`return ${prof.slice(debut, prof.indexOf(";", debut))};`)();
  assert.deepEqual(paliers.map(p => p.slice(0, 2)), CARTE.PALIERS.map(p => [p.n, `Ceinture ${p.ceinture} · ${p.classes.replace(" · ", p.n === 1 ? "-" : " et ")}`]));
  assert.match(lire("_serveur/public/lib/applis.php"), /'reglages' => \['minutes' => \['choix' => \[10, 15\]\], 'etage' => \['choix' => \[6, 1, 2, 3, 4, 5\]\], 'depart' => \['choix' => \[1, 2, 3, 4, 5, 6\]\]\],/);
  const page = lire("outils/conversions/defi_conversions.html");
  assert.doesNotMatch(page, /P\.SEUILS\.minutes|etoileSuivante\([^)]*, LIGNES/, "la page passe par les réglages");
  assert.match(page, /const reglages = \(\) => \(suivi\(\) \? SUIVI\.client\.reglages : P\.reglagesParDefaut\(\)\);/, "sans code, mode professeur, mode d'essai : les défauts");
});
