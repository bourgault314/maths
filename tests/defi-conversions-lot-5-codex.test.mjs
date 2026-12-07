// Défi conversions, relecture Codex du lot 5 (07/12/2026) : un test par point
// corrigé, qui échouait avant la correction.
//  - point 1 : deux onglets hors ligne sous le même code ne s'écrasent plus ;
//  - point 4 : une case d'une version inconnue n'est ni lue comme vide pour
//    l'écraser, ni gagnante d'une fusion ; une case v1/v2 est mise de côté ;
//  - point 5 : la purge des 90 jours garde une case dont le travail n'est pas
//    parti.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const P = require("../outils/conversions/defi_conversions_parcours.js");
const G = require("../outils/conversions/conversions_generateurs.js");

const J = "2026-12-06";
// Un localStorage ; vue(st) : le même, vu d'un autre onglet (chaque onglet
// a son propre objet localStorage sur les mêmes données).
function memoire(m = new Map()) {
  return {
    getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k),
    key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, _m: m
  };
}
const vue = st => memoire(st._m);
const attendre = ms => new Promise(resolve => setTimeout(resolve, ms));
const gagner = (p, code) => P.gagner(p, code, J, {parTente: true, faits: G.faitsEtoile(code), parJour: 10}).parcours;

// Deux onglets sur le même appareil, même code ; les envois n'arrivent pas.
function onglet(st) {
  const session = new Map([["mathsgo-suivi-code", "ABCDEF"]]);
  const stockageSession = {getItem: k => (session.has(k) ? session.get(k) : null), setItem: (k, v) => session.set(k, String(v)), removeItem: k => session.delete(k)};
  const envois = [];
  const fetch = (url, options) => {
    if (/eleve\.php$/.test(url)) return Promise.resolve({status: 200, json: () => Promise.resolve({ok: true, prenom: "Rania", classe: "405"}), headers: {get: () => null}});
    const corps = JSON.parse(options.body);
    // La lecture a eu lieu le matin (serveur à jour) ; ensuite, plus de réseau.
    if (corps.lire) return Promise.resolve({status: 200, json: () => Promise.resolve({ok: true, existe: false, revision: 0, version_min: 3}), headers: {get: () => null}});
    envois.push(corps);
    return Promise.reject(new Error("hors ligne"));
  };
  const c = P.creerClient({stockage: () => st, stockageSession: () => stockageSession, fetch, horloge: {now: () => new Date("2026-12-06T10:00:00").getTime()}});
  return {c, envois};
}

test("point 1 (moteur) : un onglet en retard qui sauve garde l'étoile que l'autre a rangée", () => {
  const st = memoire();
  const b = vue(st);
  P.sauver(st, P.creer(), "ABCDEF");
  // L'onglet B a été ouvert avant : il ne connaît pas R1.
  P.charger(b, "ABCDEF");
  assert.equal(P.sauver(st, gagner(P.creer(), "R1"), "ABCDEF"), true, "l'onglet A range R1");
  assert.equal(P.sauver(b, gagner(P.creer(), "R2"), "ABCDEF"), true, "l'onglet B range R2");
  const p = P.charger(st, "ABCDEF");
  assert.ok(p.etoiles.R1 && p.etoiles.R2, "les deux étoiles restent sur l'appareil");
});

test("point 1 (client) : deux onglets hors ligne, chacun gagne une étoile ; l'appareil et le prochain envoi ont les deux", async () => {
  const st = memoire();
  const a = onglet(st), b = onglet(vue(st));
  await a.c.demarrer();
  await b.c.demarrer();
  await attendre(20);
  a.c.sauverParcours(gagner(a.c.parcours, "R1"));
  b.c.sauverParcours(gagner(b.c.parcours, "R2"));
  // (Lu d'ailleurs : lire avec l'objet de A, ce serait A qui lit.)
  const p = P.charger(vue(st), "ABCDEF");
  assert.ok(p.etoiles.R1 && p.etoiles.R2, "rien d'écrasé sur l'appareil");
  assert.ok(b.c.parcours.etoiles.R1, "l'onglet B a repris l'étoile de A");
  // A envoie après B : son envoi porte aussi l'étoile de B.
  a.c.envoyerMaintenant();
  await attendre(50);
  const dernier = a.envois[a.envois.length - 1];
  assert.ok(dernier, "un envoi est parti");
  assert.ok(dernier.parcours.etoiles.R1 && dernier.parcours.etoiles.R2, "l'envoi porte les deux étoiles");
});

test("point 4 : une case d'une version plus récente n'est jamais écrasée ; une v1/v2 est mise de côté ; époque 0 pour l'inconnu", () => {
  const st = memoire();
  P.sauver(st, P.creer(), "ABCDEF");
  const cle = P.cleStockage("ABCDEF", st);
  const v4 = JSON.stringify({version: 4, epoque: 9, etoiles: {R1: "format de demain"}});
  st.setItem(cle, v4);
  assert.equal(P.sauver(st, gagner(P.creer(), "R2"), "ABCDEF"), false, "refusé");
  assert.equal(st.getItem(cle), v4, "la case de demain est intacte");
  assert.equal(P.normaliser(JSON.parse(v4)).epoque, 0, "une version inconnue ne gagne pas une fusion par son époque");
  const avecV4 = P.fusionner(JSON.parse(v4), gagner(P.creer(), "R2"));
  assert.ok(avecV4.etoiles.R2, "la fusion garde le travail du jour");
  // Une ancienne version : gardée à part une fois, puis la case repart en v3.
  const v2 = JSON.stringify({version: 2, epoque: 3, etapes: {R1: [J, J, J, 2, 0, 0, 0, J, J, 5]}});
  st.setItem(cle, v2);
  assert.equal(P.sauver(st, gagner(P.creer(), "R2"), "ABCDEF"), true);
  assert.equal(st.getItem(cle + ":v2"), v2, "l'ancienne case est mise de côté telle quelle");
  assert.equal(JSON.parse(st.getItem(cle)).version, 3);
  assert.equal(P.clesRevelentUnCode(st), false, "la clé de côté ne dit pas le code");
});

test("point 4 : une case v1 ou v2 à l'époque haute ne vide jamais un parcours v3 sain à la fusion", () => {
  const sain = gagner(gagner(P.creer(), "R1"), "R2");
  for (const version of [1, 2, 4, 99]) {
    const ancienne = {version, epoque: 50, etapes: {R1: [J, J, J, 2, 0, 0, 0, J, J, 5]}};
    assert.equal(P.normaliser(ancienne).epoque, 0, `v${version} : époque 0`);
    for (const fus of [P.fusionner(ancienne, sain), P.fusionner(sain, ancienne)]) {
      assert.ok(fus.etoiles.R1 && fus.etoiles.R2, `v${version} : les étoiles du parcours v3 restent`);
    }
  }
});

test("point 5 : la purge des 90 jours garde une case dont le travail n'est pas parti", () => {
  const st = memoire();
  const maintenant = new Date("2026-12-06T10:00:00").getTime();
  const vieux = maintenant - 100 * 24 * 60 * 60 * 1000;
  P.sauver(st, gagner(P.creer(), "R1"), "ABCDEF");
  P.sauverSync(st, "ABCDEF", {revision: 2, dirty: true, maj: vieux});
  P.sauver(st, gagner(P.creer(), "R1"), "GHJKLM");
  P.sauverSync(st, "GHJKLM", {revision: 2, dirty: false, maj: vieux});
  assert.equal(P.purger(st, {maintenant}), 1, "seule la case déjà envoyée part");
  assert.ok(P.charger(st, "ABCDEF").etoiles.R1, "le travail pas envoyé reste");
  assert.ok(!P.charger(st, "GHJKLM").etoiles.R1, "l'autre est purgée");
});

// Réparation de #1394 (07/12/2026, vu par Code) : un onglet ne se fusionne
// pas avec ce qu'il a lui-même rangé. Avant, la fusion gardait la boîte la
// plus basse du jour : l'étoile ratée le matin puis gagnée restait en boîte 0.
test("#1394 (moteur) : un « Je tente » raté puis gagné le même jour range l'étoile en boîte 2, avec sa date de retour", () => {
  for (const code of ["", "ABCDEF"]) {
    const st = memoire();
    let p = P.charger(st, code);
    p = P.noterTenteRate(p, "R1", J);
    P.sauver(st, p, code);
    p = P.gagner(p, "R1", J, {parTente: true, faits: G.faitsEtoile("R1"), parJour: 10}).parcours;
    P.sauver(st, p, code);
    const e = P.charger(st, code).etoiles.R1;
    assert.equal(e[P.E.boite], 2, `boîte 2 (${code || "visiteur"})`);
    assert.ok(e[P.E.echeance], "une date de retour");
  }
});

test("#1394 (client) : l'élève suivi rate puis gagne le même jour ; la case et l'envoi ont l'étoile en boîte 2", async () => {
  const st = memoire();
  const a = onglet(st);
  await a.c.demarrer();
  await attendre(20);
  a.c.sauverParcours(P.noterTenteRate(a.c.parcours, "R1", J));
  a.c.sauverParcours(gagner(a.c.parcours, "R1"));
  assert.equal(P.charger(st, "ABCDEF").etoiles.R1[P.E.boite], 2, "sur l'appareil");
  assert.equal(a.c.parcours.etoiles.R1[P.E.boite], 2, "dans la page");
  a.c.envoyerMaintenant();
  await attendre(50);
  assert.equal(a.envois[a.envois.length - 1].parcours.etoiles.R1[P.E.boite], 2, "dans l'envoi");
});

test("#1394 : un autre onglet a écrit entre-temps, la fusion a toujours lieu", () => {
  const st = memoire();
  const b = vue(st);
  let p = P.charger(st, "");
  P.charger(b, "");
  P.sauver(b, gagner(P.creer(), "R2"), "");
  p = P.noterTenteRate(p, "R1", J);
  P.sauver(st, p, "");
  const r = P.charger(st, "");
  assert.ok(r.etoiles.R1 && r.etoiles.R2, "R2 de l'autre onglet garde sa place");
});
