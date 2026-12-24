// Défi conversions, relecture Codex du lot 5 (07/12/2026) : un test par point
// corrigé, qui échouait avant la correction.
//  - point 1 : abandonné le 07/12 au soir (voir plus bas) ;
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
function memoire() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k),
    key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, _m: m
  };
}
const attendre = ms => new Promise(resolve => setTimeout(resolve, ms));
const gagner = (p, code) => P.gagner(p, code, J, {parTente: true, faits: G.faitsEtoile(code), parJour: 10}).parcours;

// Deux onglets sur le même appareil, même code ; les envois n'arrivent pas.
function onglet(st, repondre) {
  const session = new Map([["mathsgo-suivi-code", "ABCDEF"]]);
  const stockageSession = {getItem: k => (session.has(k) ? session.get(k) : null), setItem: (k, v) => session.set(k, String(v)), removeItem: k => session.delete(k)};
  const envois = [];
  const fetch = (url, options) => {
    if (/eleve\.php$/.test(url)) return Promise.resolve({status: 200, json: () => Promise.resolve({ok: true, prenom: "Rania", classe: "405"}), headers: {get: () => null}});
    const corps = JSON.parse(options.body);
    // La lecture a eu lieu le matin (serveur à jour) ; ensuite, plus de réseau.
    if (corps.lire) return Promise.resolve({status: 200, json: () => Promise.resolve({ok: true, existe: false, revision: 0, version_min: P.VERSION}), headers: {get: () => null}});
    envois.push(corps);
    if (repondre) { const r = repondre(corps, envois.length); return Promise.resolve({status: r.status, json: () => Promise.resolve(r.corps), headers: {get: () => null}}); }
    return Promise.reject(new Error("hors ligne"));
  };
  const c = P.creerClient({stockage: () => st, stockageSession: () => stockageSession, fetch, horloge: {now: () => new Date("2026-12-06T10:00:00").getTime()}});
  return {c, envois};
}

// Point 1 (deux onglets hors ligne) : la fusion à l'écriture essayée le
// 07/12 au matin est abandonnée le soir (elle faisait retomber en boîte 0
// une étoile ratée puis gagnée le même jour, et la 2e relecture Codex y a
// trouvé d'autres trous). Écrire remplace la case, comme Défi calcul et
// Anzan : le dernier onglet qui écrit gagne.
test("écrire remplace la case : ce que l'onglet range est exactement son état", () => {
  const st = memoire();
  P.sauver(st, gagner(P.creer(), "R1"), "ABCDEF");
  const p = gagner(P.creer(), "R2");
  P.sauver(st, p, "ABCDEF");
  assert.equal(JSON.stringify(P.charger(st, "ABCDEF")), JSON.stringify(P.normaliser(p)));
});

test("point 4 : une case d'une version plus récente n'est jamais écrasée ; une v1/v2 est mise de côté ; époque 0 pour l'inconnu", () => {
  const st = memoire();
  P.sauver(st, P.creer(), "ABCDEF");
  const cle = P.cleStockage("ABCDEF", st);
  // (« Demain » : la version d'après celle du moteur.)
  const v4 = JSON.stringify({version: P.VERSION + 1, epoque: 9, etoiles: {R1: "format de demain"}});
  st.setItem(cle, v4);
  assert.equal(P.sauver(st, gagner(P.creer(), "R2"), "ABCDEF"), false, "refusé");
  assert.equal(st.getItem(cle), v4, "la case de demain est intacte");
  assert.equal(P.normaliser(JSON.parse(v4)).epoque, 0, "une version inconnue ne gagne pas une fusion par son époque");
  const avecV4 = P.fusionner(JSON.parse(v4), gagner(P.creer(), "R2"));
  assert.ok(avecV4.etoiles.R2, "la fusion garde le travail du jour");
  // Une ancienne version : gardée à part une fois, puis la case repart en v4.
  const v2 = JSON.stringify({version: 2, epoque: 3, etapes: {R1: [J, J, J, 2, 0, 0, 0, J, J, 5]}});
  st.setItem(cle, v2);
  assert.equal(P.sauver(st, gagner(P.creer(), "R2"), "ABCDEF"), true);
  assert.equal(st.getItem(cle + ":v2"), v2, "l'ancienne case est mise de côté telle quelle");
  assert.equal(JSON.parse(st.getItem(cle)).version, P.VERSION);
  assert.equal(P.clesRevelentUnCode(st), false, "la clé de côté ne dit pas le code");
});

test("point 4 : une case v1 ou v2 à l'époque haute ne vide jamais un parcours v3 sain à la fusion", () => {
  const sain = gagner(gagner(P.creer(), "R1"), "R2");
  for (const version of [1, 2, P.VERSION + 1, 99]) {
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

// Le même jour (2e relecture Codex, 07/12/2026) : une étoile ratée le matin
// puis gagnée l'après-midi reste gagnée, sur l'appareil, dans l'envoi, et
// quand elle se fusionne avec l'état du matin (409, relecture du serveur).
test("même jour (moteur) : raté puis gagné, l'étoile est rangée en boîte 2 avec sa date de retour", () => {
  for (const code of ["", "ABCDEF"]) {
    const st = memoire();
    let p = P.noterTenteRate(P.charger(st, code), "R1", J);
    P.sauver(st, p, code);
    p = gagner(p, "R1");
    P.sauver(st, p, code);
    const e = P.charger(st, code).etoiles.R1;
    assert.equal(e[P.E.boite], 2, `boîte 2 (${code || "visiteur"})`);
    assert.ok(e[P.E.echeance], "une date de retour");
  }
});

test("même jour (fusion) : l'état du matin (raté) ne fait jamais retomber l'étoile gagnée, dans les deux sens", () => {
  const matin = P.noterTenteRate(P.creer(), "R1", J);
  const soir = gagner(matin, "R1");
  const autre = gagner(P.creer(), "R2");
  for (const [x, y] of [[matin, soir], [soir, matin]]) {
    const f = P.fusionner(x, y);
    assert.equal(f.etoiles.R1[P.E.boite], 2);
    assert.ok(f.etoiles.R1[P.E.echeance]);
    assert.ok(Object.keys(f.faits.R1 || {}).length > 0, "ses faits viennent avec");
  }
  // Le conflit (409) : le serveur a l'échec du matin et l'étoile d'un autre appareil.
  const serveur = P.fusionner(matin, autre);
  const f = P.fusionner(soir, serveur);
  assert.equal(f.etoiles.R1[P.E.boite], 2, "R1 reste gagnée");
  assert.ok(f.etoiles.R2, "R2 de l'autre appareil arrive");
});

test("même jour (client) : l'élève suivi rate puis gagne ; la case et l'envoi ont l'étoile en boîte 2", async () => {
  const st = memoire();
  const a = onglet(st);
  await a.c.demarrer();
  await attendre(20);
  a.c.sauverParcours(P.noterTenteRate(a.c.parcours, "R1", J));
  a.c.sauverParcours(gagner(a.c.parcours, "R1"));
  assert.equal(P.charger(st, "ABCDEF").etoiles.R1[P.E.boite], 2, "sur l'appareil");
  a.c.envoyerMaintenant();
  await attendre(50);
  assert.ok(a.envois.length, "un envoi est parti");
  assert.equal(a.envois[a.envois.length - 1].parcours.etoiles.R1[P.E.boite], 2, "dans l'envoi");
});

test("même jour, deux appareils qui ont tous deux gagné : toujours le plus prudent (la boîte la plus basse)", () => {
  const base = gagner(P.creer(), "R1");
  const haut = JSON.parse(JSON.stringify(base));
  haut.etoiles.R1[P.E.boite] = 3;
  assert.equal(P.fusionner(base, haut).etoiles.R1[P.E.boite], 2);
  assert.equal(P.fusionner(haut, base).etoiles.R1[P.E.boite], 2);
});

// Retouches du 08/12/2026, point 11 : les deux cas rares de la 2e relecture
// Codex (07/12), qui échouaient avant la correction.
test("effacement : un onglet visiteur resté ouvert d'avant « Effacer mon historique » ne rétablit plus les étoiles effacées", () => {
  const st = memoire();
  P.sauver(st, gagner(P.creer(), "R1"), "");
  const vieilOnglet = P.charger(st, "");
  assert.ok(vieilOnglet.etoiles.R1, "l'autre onglet a R1");
  const efface = P.effacer(st);
  assert.equal(efface.epoque, 1);
  // Le vieil onglet joue un geste : il ne réécrit plus la case.
  assert.equal(P.sauver(st, gagner(vieilOnglet, "R2"), ""), false, "écriture refusée");
  const lu = P.charger(st, "");
  assert.equal(lu.epoque, 1, "l'époque de l'effacement tient");
  assert.deepEqual(Object.keys(lu.etoiles), [], "aucune étoile effacée ne revient");
  // Un onglet de la même époque écrit normalement.
  assert.ok(P.sauver(st, gagner(lu, "R2"), ""), "un onglet à jour écrit");
  assert.ok(P.charger(st, "").etoiles.R2);
});

test("deux appareils hors ligne, même étoile, même jour (l'un rate, l'autre gagne) : le même résultat quel que soit l'ordre des envois", () => {
  const veille = "2026-12-05";
  const serveur = P.gagner(P.creer(), "R1", veille, {parTente: true, faits: G.faitsEtoile("R1"), parJour: 10}).parcours;
  const rate = P.noterTenteRate(P.creer(), "R1", J);   // appareil A, reparti sans R1
  const gagne = gagner(P.creer(), "R1");               // appareil B, reparti sans R1
  const ab = P.fusionner(P.fusionner(serveur, rate), gagne);
  const ba = P.fusionner(P.fusionner(serveur, gagne), rate);
  assert.deepEqual(ab.etoiles.R1, ba.etoiles.R1, "même étoile dans les deux ordres");
  assert.equal(ab.etoiles.R1[P.E.boite], 2, "le gain du jour l'emporte");
  assert.ok(ab.etoiles.R1[P.E.echeance], "avec sa date de retour");
  assert.equal(ab.etoiles.R1[P.E.gagnee], veille, "le premier gain reste celui de la veille");
});

// Correctif de la relecture Codex des cas rares (08/12/2026).
test("fusion d'une étoile : le regroupement des envois ne change plus la sorte (associativité, contre-exemple de Codex)", () => {
  const avec = e => { const p = P.creer(); p.etoiles.C1 = e; return P.normaliser(p); };
  const A = avec([2, "2026-12-10", "2026-12-07", 2, 0, 0, 0, 0, 1, 1, "2026-12-08"]);
  const B = avec([0, null, null, 2, 0, 0, 0, 0, 0, 0, "2026-12-08"]);
  const C = avec([2, "2026-12-10", "2026-12-07", 1, 0, 0, 0, 0, 2, 1, "2026-12-08"]);
  assert.ok(A.etoiles.C1 && B.etoiles.C1 && C.etoiles.C1, "les trois copies sont lues");
  const gauche = P.fusionner(P.fusionner(A, B), C).etoiles.C1;
  const droite = P.fusionner(A, P.fusionner(B, C)).etoiles.C1;
  assert.deepEqual(gauche, droite);
});

test("après « Revenir à… » : un onglet périmé reprend la case rangée au lieu de jouer sur l'ancien historique", async () => {
  const st = memoire();
  const a = onglet(st);
  await a.c.demarrer();
  await attendre(20);
  // Un autre onglet a lu la restauration du professeur : époque 1, R1 seulement.
  const restauree = gagner(P.creer(), "R1");
  restauree.epoque = 1;
  P.sauver(st, restauree, "ABCDEF");
  a.c.sauverParcours(gagner(a.c.parcours, "R2"));
  assert.equal(a.c.parcours.epoque, 1, "l'onglet reprend l'époque rangée");
  assert.ok(a.c.parcours.etoiles.R1 && !a.c.parcours.etoiles.R2, "il voit l'historique restauré");
  const lu = P.charger(st, "ABCDEF");
  assert.equal(lu.epoque, 1);
  assert.ok(!lu.etoiles.R2, "la case restaurée n'est pas touchée");
});

test("conflit (409) : la case rangée par un autre onglet, même époque, entre dans la fusion", async () => {
  const st = memoire();
  const serveur = gagner(P.creer(), "R1");
  const a = onglet(st, (corps, n) => (n === 1 ? {status: 409, corps: {ok: false, parcours: P.pourServeur(serveur), revision: 5}} : {status: 200, corps: {ok: true, revision: 6 + n}}));
  await a.c.demarrer();
  await attendre(20);
  a.c.sauverParcours(gagner(a.c.parcours, "R2"));
  // Un autre onglet range R3 dans la même case (même époque), sans pouvoir l'envoyer.
  const autre = gagner(P.charger(st, "ABCDEF"), "R3");
  P.sauver(st, autre, "ABCDEF");
  a.c.envoyerMaintenant();
  await attendre(80);
  const lu = P.charger(st, "ABCDEF");
  assert.ok(lu.etoiles.R1, "R1 du serveur");
  assert.ok(lu.etoiles.R2, "R2 de cet onglet");
  assert.ok(lu.etoiles.R3, "R3 de l'autre onglet n'est pas écrasée");
});

test("fusion d'une étoile, 3 copies tirées au hasard : le regroupement et l'ordre ne changent jamais le résultat", () => {
  let graine = 11;
  const alea = n => { graine = (graine * 16807) % 2147483647; return graine % n; };
  const jours = [null, "2026-12-06", "2026-12-07", "2026-12-08"];
  const copie = () => {
    const boite = alea(4);
    const e = [boite, boite ? "2026-12-1" + alea(4) : null, alea(2) ? jours[1 + alea(2)] : null, alea(3), alea(2), alea(2), alea(3), alea(3),
      alea(3), alea(2), jours[1 + alea(3)]];
    const p = P.creer();
    p.etoiles.C1 = e;
    return P.normaliser(p);
  };
  for (let n = 0; n < 3000; n += 1) {
    const [a, b, c] = [copie(), copie(), copie()];
    const ref = P.fusionner(P.fusionner(a, b), c).etoiles.C1;
    for (const r of [P.fusionner(a, P.fusionner(b, c)), P.fusionner(P.fusionner(c, b), a), P.fusionner(b, P.fusionner(c, a))]) {
      assert.deepEqual(r.etoiles.C1, ref, `essai ${n}`);
    }
  }
});
