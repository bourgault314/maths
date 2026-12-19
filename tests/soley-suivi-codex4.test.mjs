// Solèy, étapes 2 et 3 : la relecture Codex n°4 (gpt-6.3-astra, 19/12/2026,
// « je déconseille la fusion en l'état »), côté JEU — un scénario EXÉCUTÉ par
// point, dans le faux monde de tests/soley-suivi-monde.mjs (le client, le jeu
// levels.js + engine.js dans un vm) et, pour ce qui passe par ui.js, dans la
// VRAIE page au navigateur (Playwright, comme tests/en-tete-commun.test.mjs ;
// sauté si Playwright manque). Chaque test porte le nom du point qu'il garde
// (« R1 »… « T7 ») et ROUGIT quand on retire la correction (vérifié à la main,
// point par point, avant le dépôt : SOLEY.md §7, relecture Codex n°4).
// Le côté serveur (R3, T7) : section « soley-codex4 » de _serveur/tests/lancer.php.
//
// Rappel (décision du chef de chantier, relecture n°3) : pas de journal des
// gestes — le parcours est un ÉTAT, l'époque la plus haute gagne en bloc.

import test, {after} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve, extname, sep} from "node:path";
import {fileURLToPath} from "node:url";
import vm from "node:vm";
import {fauxStockage, fauxTemps, tic} from "./defi-tables-faux-monde.mjs";
import {fauxDocumentPage, fauxElement} from "./splat-suivi-monde.mjs";
import {P, lire, SOURCE_MOTEUR, SOURCE_SUIVI, A, BILLET, JOUR, SAVE, FERME, victoire, SAUVEGARDE, reponse,
  serveurSoley, onglet, page, deuxTics, stockagePlein, canalCommun} from "./soley-suivi-monde.mjs";

const OUVERT = {prenom: "Léa", classe: "405", reglages: {}, applis: [{cle: "soley"}]};
const SOURCE_LEVELS = lire("outils/club_maths/soley/js/levels.js");
const SOURCE_ENGINE = lire("outils/club_maths/soley/js/engine.js");
const jourPlus = (jour, n) => { const d = new Date(`${jour}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const instants = liste => liste.map(a => a.instant);

// ===================================================================== R1
test("R1 — purge : une case ILLISIBLE (lecture qui lève, contenu abîmé) n'est JAMAIS supprimée ; absente ou vide, elle part", () => {
  const reel = fauxStockage();
  const loin = 1 + P.DUREE_CONSERVATION_MS + 1;
  P.sauver(reel, victoire("lg01"), A);
  P.sauverSync(reel, A, {revision: 1, dirty: false, maj: 1, confirme: P.empreinteParcours(P.creer())});
  const cle = P.cleStockage(A, reel);
  const contenu = reel.getItem(cle);
  // La lecture de la case lève (appareil capricieux, quota, extension) : on n'en sait rien.
  const capricieux = {
    getItem(k) { if (k === cle) throw new Error("SecurityError"); return reel.getItem(k); },
    setItem: (k, v) => reel.setItem(k, v), removeItem: k => reel.removeItem(k), key: i => reel.key(i),
    get length() { return reel.length; }
  };
  assert.equal(P.purger(capricieux, {maintenant: loin}), 0, "lecture impossible : on ne supprime pas");
  assert.equal(reel.getItem(cle), contenu, "la case (une victoire non confirmée) est intacte");
  assert.ok(reel.getItem(P.cleSync(A, reel)), "son état d'envoi aussi");
  // Un contenu abîmé (JSON illisible) : illisible aussi, gardé.
  reel.setItem(cle, "{\"n\":{\"lg01\":{\"r\":\"2026-12");
  assert.equal(P.purger(reel, {maintenant: loin}), 0, "contenu illisible : gardé");
  assert.ok(reel.getItem(cle));
  // Une case vide LUE correctement : rien à perdre, elle part avec son état d'envoi.
  reel.setItem(cle, JSON.stringify(P.creer()));
  assert.equal(P.purger(reel, {maintenant: loin}), 1, "vide et lisible : purgée");
  assert.equal(reel.getItem(cle), null);
  // Une case absente : l'état d'envoi orphelin part.
  P.sauverSync(reel, A, {revision: 1, dirty: false, maj: 1});
  assert.equal(P.purger(reel, {maintenant: loin}), 1, "absente : l'état d'envoi part");
});

// ===================================================================== R2 / R8 / T6
test("R8 (a) / T6 — identité ET parcours en panne en même temps : chacun à 0, 2, 12, 72 s (paliers séparés), puis plus rien", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.mode = "coupe";
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  await temps.avancer(200000);
  await deuxTics();
  assert.deepEqual(instants(m.identites()), [0, 2000, 12000, 72000], "identité");
  assert.deepEqual(instants(m.lectures()), [0, 2000, 12000, 72000], "parcours");
});

test("R8 (a) / T6 — une réussite du parcours ne remet pas à zéro les paliers d'une identité en panne", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.identiteKo = true;
  serveur.forcerLecture = {statut: 500, donnees: {ok: false}};
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  await temps.avancer(1000);
  serveur.forcerLecture = null;      // le parcours revient (sa relance de 2 s réussira)
  await temps.avancer(200000);
  await deuxTics();
  assert.deepEqual(instants(m.lectures()), [0, 2000], "parcours : relu à 2 s, réussi");
  assert.deepEqual(instants(m.identites()), [0, 2000, 12000, 72000], "identité : ses paliers à elle (pas 0, 10, 70 s)");
});

test("R2 / T6 — un 429 de 120 s vaut aussi pour les LECTURES : rien avant 120 s, puis une tentative à l'échéance (paliers intacts)", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.identiteForcee = {statut: 429, donnees: {ok: false}, entetes: {"Retry-After": "120"}};
  serveur.forcerLecture = {statut: 429, donnees: {ok: false}, entetes: {"Retry-After": "120"}};
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  await temps.avancer(30000);
  // Le réseau « revient » et l'élève revient sur l'onglet pendant le délai : toujours rien.
  m.declencher("online");
  m.document.visibilityState = "visible";
  m.document.declencher("visibilitychange");
  await deuxTics();
  await temps.avancer(89000);
  await deuxTics();
  assert.deepEqual(instants(m.identites()), [0], "identité : rien pendant le délai");
  assert.deepEqual(instants(m.lectures()), [0], "parcours : rien pendant le délai");
  serveur.identiteForcee = null;
  serveur.forcerLecture = null;
  await temps.avancer(2000);
  await deuxTics();
  assert.deepEqual(instants(m.identites()), [0, 120000], "identité : relue à l'échéance");
  assert.deepEqual(instants(m.lectures()), [0, 120000], "parcours : relu à l'échéance");
  assert.equal(m.client.identiteARelire, false);
  assert.equal(m.client.lectureARefaire, false);
  assert.equal(m.client.suiviHorsLigne, false, "le serveur est revenu : tout est relu");
  // Et si le 429 revient à l'échéance, une nouvelle tentative à la nouvelle échéance (jamais « plus rien »).
  const t2 = fauxTemps();
  const s2 = serveurSoley();
  s2.forcerLecture = {statut: 429, donnees: {ok: false}, entetes: {"Retry-After": "120"}};
  const n = onglet({codeOnglet: A, serveur: s2, temps: t2});
  await n.client.demarrer();
  await deuxTics();
  await t2.avancer(400000);
  await deuxTics();
  assert.deepEqual(instants(n.lectures()), [0, 120000, 240000, 360000], "toujours une tentative programmée");
  // Le 429 ne consomme pas de palier : une PANNE à l'échéance repart au premier (2 s), pas au deuxième.
  const t3 = fauxTemps();
  const s3 = serveurSoley();
  s3.forcerLecture = {statut: 429, donnees: {ok: false}, entetes: {"Retry-After": "120"}};
  const k = onglet({codeOnglet: A, serveur: s3, temps: t3});
  await k.client.demarrer();
  await deuxTics();
  await t3.avancer(100000);
  s3.forcerLecture = {statut: 500, donnees: {ok: false}};
  await t3.avancer(200000);
  await deuxTics();
  assert.deepEqual(instants(k.lectures()), [0, 120000, 122000, 132000, 192000], "429 puis panne : 2 s, 10 s, 60 s");
});

test("R8 (b) — retour sur l'onglet après une panne de l'IDENTITÉ seule : le parcours est relu aussi (une restauration)", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.poser(A, victoire("lg03", "2026-12-10"), 2);
  serveur.identiteKo = true;
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  await temps.avancer(100000);
  serveur.identiteKo = false;
  serveur.poser(A, Object.assign(P.creer(), {epoque: 1}), 5);
  const lectures = m.lectures().length, identites = m.identites().length;
  m.document.visibilityState = "visible";
  m.document.declencher("visibilitychange");
  await deuxTics();
  assert.equal(m.identites().length, identites + 1, "l'identité est relue");
  assert.equal(m.lectures().length, lectures + 1, "le parcours aussi");
  assert.equal(m.client.parcours.epoque, 1, "la restauration est connue");
});

test("R8 (b) — retour sur l'onglet après une panne d'ÉCRITURE seule : l'identité est relue aussi (une fermeture)", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  serveur.forcer = {statut: 503, donnees: {ok: false}};
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await temps.avancer(100000);
  await deuxTics();
  assert.equal(m.client.suiviHorsLigne, true, "l'écriture est en panne");
  serveur.forcer = null;
  serveur.identiteVue = {prenom: "Léa", classe: "405", reglages: {}, applis: [{cle: "soley", ferme: FERME}]};
  const lectures = m.lectures().length, identites = m.identites().length;
  m.document.visibilityState = "visible";
  m.document.declencher("visibilitychange");
  await deuxTics();
  assert.equal(m.identites().length, identites + 1, "l'identité est relue");
  assert.equal(m.lectures().length, lectures + 1, "le parcours aussi");
  assert.equal(m.client.fermeture, FERME, "la fermeture est connue");
});

test("T6 — l'échéance de 8 s ANNULE vraiment la requête (signal)", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.lectureMuette = true;
  const m = onglet({codeOnglet: A, serveur, temps});
  m.client.demarrer();
  await deuxTics();
  const signal = m.lectures()[0].options.signal;
  assert.ok(signal, "la requête porte un signal d'annulation");
  assert.equal(signal.aborted, false);
  await temps.avancer(8100);
  await deuxTics();
  assert.equal(signal.aborted, true, "annulée à 8 s");
});

// ===================================================================== R3 / T3
test("R3 / T3 — deux victoires du MÊME niveau à deux dates, puis 60 jours d'ouvertures : la dernière victoire est la seconde", () => {
  let p = P.noterVictoire(P.creer(), "lg01", {fruits: 0, pieces: 2}, "2027-01-01");
  p = P.noterVictoire(p, "lg01", {fruits: 1, pieces: 1}, "2027-01-02");
  assert.equal(p.n.lg01.r, "2027-01-01", "r reste la PREMIÈRE réussite");
  assert.equal(p.v, "2027-01-02", "v : le jour de la dernière victoire");
  for (let k = 1; k <= 60; k += 1) p = P.noterOuverture(p, "lg02", jourPlus("2027-01-02", k));
  assert.equal(p.jours.includes("2027-01-02"), false, "le journal glissant a perdu le 2 janvier");
  const r = P.resumeProf(p, {aujourdhui: "2027-03-15"});
  assert.equal(r.derniereVictoire, "2027-01-02", "pas le 1er janvier");
  assert.ok(r.joursVictoire.includes("2027-01-02"));
  // Fusion : le plus récent à époque égale ; une époque plus haute l'emporte EN BLOC.
  const a = Object.assign(victoire("lg01", "2027-01-01"), {v: "2027-02-01"});
  const b = victoire("lg02", "2027-01-05");
  assert.equal(P.fusionner(a, b).v, "2027-02-01");
  assert.equal(P.fusionner(b, a).v, "2027-02-01", "commutative");
  assert.equal(P.fusionner(a, Object.assign(P.creer(), {epoque: 1})).v, undefined, "la restauration du professeur l'emporte en bloc");
  // Format : une date réelle, ou rien ; elle part au serveur (CLES_SERVEUR).
  assert.equal(P.normaliser({v: "2027-02-30"}).v, undefined, "une date abîmée est retirée");
  assert.ok(P.CLES_SERVEUR.includes("v"));
  assert.equal(P.pourServeur(a).v, "2027-02-01");
  assert.equal(P.noterOuverture(P.creer(), "lg01", JOUR).v, undefined, "une ouverture n'est pas une victoire");
});

test("T3 — un parcours d'avant (sans `v`) : les jours du journal avec victoire comptent toujours", () => {
  // lg01 réussi le 1er, regagné le 2 (le journal le dit, pas `r`), et une copie qui n'a pas `v`.
  const brut = {n: {lg01: {r: "2027-01-01", o: "2027-01-01", d: "2027-01-02"}}, jours: ["2027-01-01", "2027-01-02"],
    journal: {victoires: [1, 1], nouveaux: [1, 0]}};
  const r = P.resumeProf(brut, {aujourdhui: "2027-01-10"});
  assert.equal(r.derniereVictoire, "2027-01-02", "le journal garde la seconde victoire");
});

// ===================================================================== R6
test("R6 — « Non » pas rangé, stockage rétabli, « Oui » dans l'autre onglet AVANT la nouvelle tentative : rien n'est importé (BroadcastChannel)", async () => {
  const temps = fauxTemps();
  const canal = canalCommun();
  const local = stockagePlein({});
  local.reel.setItem(SAVE, SAUVEGARDE);
  const serveur = serveurSoley();
  const t1 = page({codeOnglet: A, local, serveur, temps, canal});
  const t2 = page({codeOnglet: A, local, serveur, temps, canal});
  t1.s.lancer();
  t2.s.lancer();
  await deuxTics();
  const q1 = t1.s.elementsQuestion(), q2 = t2.s.elementsQuestion();
  assert.ok(q1 && q2, "la question dans les deux onglets");
  local.etat.sync = true;
  q1.non.declencher("click");
  assert.equal(q1.erreur.hidden, false, "pas rangé : A le dit");
  await deuxTics();
  local.etat.sync = false;           // le stockage revient, AVANT la tentative automatique de A (15 s)
  await temps.avancer(1000);
  q2.oui.declencher("click");
  await deuxTics();
  assert.deepEqual(P.charger(local.reel, A).n, {}, "rien n'est importé : le « Non » de A l'emporte");
  assert.deepEqual(t2.s.client.parcours.n, {});
  assert.equal(P.chargerSync(local.reel, A).question, true, "la réponse rangée est un « Non »");
  assert.equal(t2.s.elementsQuestion(), null, "B ferme sa question");
  await temps.avancer(20000);
  await deuxTics();
  assert.equal(t1.s.elementsQuestion(), null, "A aussi");
  assert.equal(serveur.etat(A), null, "rien n'est parti au serveur");
});

test("R6 — le stockage reste indisponible : au bout de quelques essais, « Jouer sans importer » laisse jouer (la question reviendra)", async () => {
  const temps = fauxTemps();
  const local = stockagePlein({});
  local.reel.setItem(SAVE, SAUVEGARDE);
  const serveur = serveurSoley();
  const t1 = page({codeOnglet: A, local, serveur, temps});
  t1.document.documentElement.classList.add("suivi-attente");
  const ouvertures = [];
  t1.s.lancer();
  t1.s.apresEntree(() => ouvertures.push(1));
  await deuxTics();
  const q = t1.s.elementsQuestion();
  assert.ok(q);
  local.etat.sync = true;
  q.non.declencher("click");
  assert.equal(q.passer, undefined, "pas tout de suite");
  q.non.declencher("click");
  assert.ok(q.passer && !q.passer.hidden, "au deuxième essai raté : « Jouer sans importer »");
  assert.match(q.passer.textContent, /Jouer sans importer/);
  q.passer.declencher("click");
  await deuxTics();
  assert.equal(t1.s.elementsQuestion(), null, "la question se ferme");
  assert.equal(t1.attente(), false, "la carte est libérée");
  assert.deepEqual(ouvertures, [1], "le lien direct s'ouvre");
  assert.deepEqual(P.charger(local.reel, A).n, {}, "rien n'est importé");
  assert.equal(P.chargerSync(local.reel, A).question, false, "rien de rangé : la question reviendra");
  // Sans clic, le bouton vient aussi au bout de 30 s (les tentatives automatiques ratent).
  const t3 = page({codeOnglet: A, local, serveur, temps: fauxTemps()});
  t3.s.lancer();
  await deuxTics();
  const q3 = t3.s.elementsQuestion();
  q3.oui.declencher("click");
  assert.equal(q3.passer, undefined);
  await t3.temps.avancer(31000);
  assert.ok(q3.passer && !q3.passer.hidden, "30 s après le premier échec");
});

// ===================================================================== R7 (le moteur seul ; la page : plus bas)
test("R7 — « Oui » : la question ne se ferme pas d'elle-même pendant son traitement ; le jeu relit AVANT le lien direct", async () => {
  const local = fauxStockage({[SAVE]: SAUVEGARDE});
  const serveur = serveurSoley();
  const p = page({codeOnglet: A, local, serveur});
  const ordre = [];
  // Le jeu relit sa sauvegarde (surParcours) : relevé dans l'ordre des événements.
  const s = p.fenetre.MathsGoSoleySuivi.creer({fenetre: p.fenetre, document: p.document, fetch: (u, o) => serveur.fetch(u, o),
    horloge: {now: () => p.temps.maintenant}, navigator: {sendBeacon: () => true}, nettoyer: x => x,
    surParcours: () => ordre.push("le jeu relit : " + Object.keys(s.sauvegarde().cours).join(","))});
  p.document.documentElement.classList.add("suivi-attente");
  s.lancer();
  s.apresEntree(() => ordre.push("lien direct"));
  await deuxTics();
  const q = s.elementsQuestion();
  assert.ok(q);
  ordre.length = 0;
  q.oui.declencher("click");
  const lien = ordre.indexOf("lien direct");
  assert.ok(lien > 0, JSON.stringify(ordre));
  assert.ok(ordre.slice(0, lien).some(e => e.includes("porte")), "le jeu a relu `porte` avant le lien : " + JSON.stringify(ordre));
});

// ===================================================================== R9 / T1
// levels.js + engine.js dans un vm (le JEU), sous un code, avec le moteur et l'habillage.
function jeu({local, session, serveur}) {
  P.sauverCode(session, A);
  session.setItem(P.CLE_DERNIER_GESTE, String(Date.now()));
  const document = fauxDocumentPage();
  const r = fauxElement("p"); r.id = "suivi-repere"; document.body.append(r);
  const ctx = {localStorage: local, sessionStorage: session, location: {search: "", hash: "", pathname: "/outils/club_maths/soley.html"},
    document, console, URLSearchParams, setTimeout, clearTimeout, setInterval: () => 1, navigator: {sendBeacon: () => true},
    fetch: (url, options = {}) => serveur.fetch(url, options)};
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.addEventListener = () => {};
  vm.createContext(ctx);
  vm.runInContext(SOURCE_MOTEUR, ctx);
  vm.runInContext(SOURCE_SUIVI, ctx);
  vm.runInContext(SOURCE_LEVELS, ctx);
  vm.runInContext(SOURCE_ENGINE, ctx);
  return {ctx, eval: c => vm.runInContext(c, ctx)};
}
const attendre = ms => new Promise(r => setTimeout(r, ms));

for (const ordre of ["l'accusé avant l'événement storage", "l'événement storage avant l'accusé", "sans événement storage"]) {
  test(`R9 / T1 — A envoie (accusé retenu), B range lg02 ; ${ordre} : le JEU de A voit lg02, et lg02 part au serveur`, async () => {
    const local = fauxStockage();
    const serveur = serveurSoley();
    const a = jeu({local, session: fauxStockage(), serveur});
    a.eval("SUIVI.lancer()");
    await attendre(30);
    assert.equal(a.eval("SUIVI.client.lectureEnCours"), false);
    serveur.retenir = true;
    a.eval("suiviNoter('ouverture', lvId(0))");
    await attendre(800);
    assert.equal(serveur.retenues.length, 1, "l'envoi de A est en vol");
    // B : un autre onglet du même élève, hors ligne ; il range sa victoire dans la case.
    const coupe = serveurSoley();
    coupe.mode = "coupe";
    const b = onglet({codeOnglet: A, local, serveur: coupe});
    await b.client.demarrer();
    await deuxTics();
    b.client.noterUneVictoire("lg02", {fruits: 0, pieces: 1});
    assert.ok(P.charger(local, A).n.lg02.r, "lg02 est dans la case");
    const cleJeu = P.cleJeuDe("lg02");
    const evenement = `SUIVI.client.caseChangeeAilleurs({key: ${JSON.stringify(P.cleStockage(A, local))}, storageArea: localStorage})`;
    if (ordre.startsWith("l'événement")) a.eval(evenement);
    serveur.retenir = false;
    serveur.relacher();
    await attendre(30);
    if (ordre.startsWith("l'accusé")) a.eval(evenement);
    assert.equal(a.eval(`save.done[${JSON.stringify(cleJeu)}]`), true, "la sauvegarde du JEU a lg02");
    await attendre(800);
    assert.ok(serveur.etat(A).parcours.n.lg02 && serveur.etat(A).parcours.n.lg02.r, "lg02 part au serveur depuis A");
    assert.equal(a.eval("SUIVI.client.sync.dirty"), false, "puis tout est confirmé");
    b.client.eteindre();
    a.eval("SUIVI.client.eteindre()");
  });
}

test("T1 — une lecture EN PANNE relit d'abord la case : la victoire de l'autre onglet entre dans la page (et le jeu redessine)", async () => {
  const temps = fauxTemps();
  const local = fauxStockage();
  const serveur = serveurSoley();
  // La lecture de A est retenue, et répondra 500 (panne).
  const retenues = [];
  const brut = serveur.fetch;
  serveur.fetch = (url, options) => {
    const corps = options && options.body ? JSON.parse(String(options.body)) : {};
    if (corps.lire) return new Promise(res => retenues.push(() => res(reponse(500, {ok: false}))));
    return brut(url, options);
  };
  serveur.relacherLectures = () => retenues.splice(0).forEach(fin => fin());
  const a = onglet({codeOnglet: A, local, serveur, temps});
  a.client.demarrer();
  await deuxTics();
  assert.equal(a.client.lectureEnCours, true);
  const b = onglet({codeOnglet: A, local, serveur: serveurSoley(), temps: fauxTemps()});
  b.serveur.mode = "coupe";
  await b.client.demarrer();
  await deuxTics();
  b.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  a.rendus.length = 0;
  serveur.relacherLectures();
  await deuxTics();
  assert.equal(a.client.suiviHorsLigne, true, "la lecture est en panne");
  assert.ok(a.client.parcours.n.lg01 && a.client.parcours.n.lg01.r, "A a relu la case");
  assert.ok(a.rendus.includes("parcours"), "le jeu redessine");
});

test("T1 — ce que le VRAI client enregistre après un échange : l'empreinte de ce que le serveur a confirmé ; la purge la reconnaît", async () => {
  const temps = fauxTemps();
  const local = fauxStockage();
  const serveur = serveurSoley();
  const m = onglet({codeOnglet: A, local, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await temps.avancer(700);
  await deuxTics();
  assert.equal(m.client.sync.dirty, false, "confirmé");
  const surDisque = P.chargerSync(local, A);
  assert.equal(surDisque.confirme, P.empreinteParcours(serveur.etat(A).parcours), "l'empreinte de ce que le serveur a");
  assert.equal(surDisque.confirme, P.empreinteParcours(P.charger(local, A)), "… qui est exactement la case");
  m.client.eteindre();
  const loin = temps.maintenant + P.DUREE_CONSERVATION_MS + 1000;
  // Un autre onglet range une victoire que le serveur n'a pas : gardée.
  const avecPlus = P.fusionner(P.charger(local, A), victoire("lg02"));
  local.setItem(P.cleStockage(A, local), JSON.stringify(avecPlus));
  assert.equal(P.purger(local, {maintenant: loin, garder: "BZ4MHP"}), 0, "une victoire non confirmée : gardée");
  // Exactement le confirmé : purgée.
  local.setItem(P.cleStockage(A, local), JSON.stringify(serveur.etat(A).parcours));
  assert.equal(P.purger(local, {maintenant: loin, garder: "BZ4MHP"}), 1, "exactement ce que le serveur a confirmé : purgée");
});

// ===================================================================== R10
test("R10 — code détaché il y a longtemps, puis un billet VALIDE pour ce code : détachement levé, les deux lectures, le travail local part", async () => {
  const local = fauxStockage();
  P.sauver(local, victoire("lg05", "2026-12-01"), A);
  P.sauverSync(local, A, {revision: 0, dirty: true, detache: true, maj: 1});
  const serveur = serveurSoley();
  serveur.poser(A, victoire("lg03", "2026-12-10"), 2);
  const p = page({local, serveur, entree: {billet: BILLET, present: true}});
  p.document.documentElement.classList.add("suivi-attente");
  const ouvertures = [];
  p.s.lancer();
  p.s.apresEntree(() => ouvertures.push(1));
  await deuxTics();
  await p.temps.avancer(1000);
  await deuxTics();
  assert.equal(p.s.client.codeSuivi, A, "le billet a donné le code");
  assert.equal(p.s.bloque(), null, "pas de carte « code détaché »");
  assert.equal(p.s.client.sync.detache, false, "le détachement est levé");
  assert.equal(P.chargerSync(local, A).detache, false, "et sur l'appareil");
  assert.ok(p.lectures().length >= 1 && p.identites().length >= 1, "le parcours et l'identité sont lus");
  assert.deepEqual(ouvertures, [1], "on joue");
  assert.ok(serveur.etat(A).parcours.n.lg05 && serveur.etat(A).parcours.n.lg03, "le travail local part, celui du serveur reste");
});

// ===================================================================== R11
test("R11 — « Oui » : la case n'a pas pu s'écrire (réseau coupé, page fermée) — la réponse n'est PAS définitive, la question revient", async () => {
  const temps = fauxTemps();
  const local = stockagePlein({});
  local.reel.setItem(SAVE, SAUVEGARDE);
  const serveur = serveurSoley();
  const t1 = page({codeOnglet: A, local, serveur, temps, beacon: () => false});
  t1.s.lancer();
  await deuxTics();
  const q = t1.s.elementsQuestion();
  assert.ok(q);
  serveur.mode = "coupe";
  local.etat.cases = true;
  q.oui.declencher("click");
  await deuxTics();
  assert.equal(P.chargerSync(local.reel, A).question, false, "la case n'est pas rangée : la réponse ne l'est pas non plus");
  t1.fenetre.declencher("pagehide");
  t1.s.client.eteindre();
  // Tout revient ; l'élève rouvre Solèy.
  local.etat.cases = false;
  serveur.mode = "ok";
  const t2 = page({codeOnglet: A, local, serveur});
  t2.s.lancer();
  await deuxTics();
  assert.ok(t2.s.elementsQuestion(), "la question revient (le serveur et la case sont vides)");
  t2.s.elementsQuestion().oui.declencher("click");
  await t2.temps.avancer(1000);
  await deuxTics();
  assert.ok(serveur.etat(A).parcours.n.lg01 && serveur.etat(A).parcours.n.lg02, "cette fois les niveaux sont importés et envoyés");
  assert.equal(P.chargerSync(local.reel, A).question, true);
});

test("R11 — la case revient pendant la page : l'import en attente est rangé, ALORS la réponse devient définitive", async () => {
  const temps = fauxTemps();
  const local = stockagePlein({});
  local.reel.setItem(SAVE, SAUVEGARDE);
  const serveur = serveurSoley();
  serveur.mode = "coupe";
  const t1 = page({codeOnglet: A, local, serveur, temps});
  serveur.mode = "ok";
  t1.s.lancer();
  await deuxTics();
  serveur.mode = "coupe";
  local.etat.cases = true;
  t1.s.elementsQuestion().oui.declencher("click");
  await deuxTics();
  assert.equal(t1.s.elementsQuestion(), null, "l'élève joue (le repère dit « pas encore enregistré »)");
  assert.equal(t1.s.client.etatRepere().etat, "pas-garde");
  assert.equal(P.chargerSync(local.reel, A).question, false);
  local.etat.cases = false;
  await temps.avancer(15000);
  await deuxTics();
  assert.ok(P.charger(local.reel, A).n.lg01, "la case est rangée");
  assert.equal(P.chargerSync(local.reel, A).question, true, "la réponse aussi, maintenant");
});

// ===================================================================== R12
test("R12 — question ouverte (serveur vide), puis une relecture trouve un parcours : la proposition est annulée, « Oui » n'importe rien", async () => {
  const local = fauxStockage({[SAVE]: SAUVEGARDE});
  const serveur = serveurSoley();
  const p = page({codeOnglet: A, local, serveur});
  p.document.documentElement.classList.add("suivi-attente");
  p.s.lancer();
  await deuxTics();
  const q = p.s.elementsQuestion();
  assert.ok(q, "serveur vide : la question");
  serveur.poser(A, victoire("lg03", "2026-12-10"), 1);   // un autre appareil a joué
  p.fenetre.declencher("online");
  await deuxTics();
  assert.equal(p.s.elementsQuestion(), null, "la relecture trouve lg03 : la question est retirée");
  assert.equal(p.attente(), false, "on joue");
  q.oui.declencher("click");                              // un clic resté sur l'ancienne carte
  await p.temps.avancer(1000);
  await deuxTics();
  assert.deepEqual(Object.keys(serveur.etat(A).parcours.n), ["lg03"], "rien n'est importé");
  assert.deepEqual(Object.keys(p.s.client.parcours.n), ["lg03"]);
});

// ===================================================================== T2
test("T2 — identité 408 : une panne passagère (jamais un refus définitif)", async () => {
  const s = serveurSoley();
  s.identiteForcee = {statut: 408, donnees: {ok: false}};
  const q = page({codeOnglet: A, serveur: s});
  const vus = [];
  q.s.lancer();
  q.s.apresEntree(() => vus.push(1));
  await deuxTics();
  assert.equal(q.s.client.sync.detache, false, "408 : pas détaché");
  assert.deepEqual(vus, [1], "on joue sur la case");
  assert.equal(q.s.client.identiteARelire, true, "l'identité reste à relire");
});

test("T2 — démarrage à 9 min 59 s, parcours serveur NON vide (pas de question), réponses 2 s plus tard : la garde, pas de lien direct", async () => {
  const temps = fauxTemps();
  await temps.avancer(P.GARDE_INACTIVITE_MS * 2);
  const serveur = serveurSoley();
  serveur.poser(A, victoire("lg03", "2026-12-10"), 2);
  serveur.retenir = true;
  serveur.retenirIdentite = true;
  const p = page({codeOnglet: A, serveur, temps, geste: String(temps.maintenant - P.GARDE_INACTIVITE_MS + 1000)});
  p.document.documentElement.classList.add("suivi-attente");
  const ouvertures = [];
  p.s.lancer();
  p.s.apresEntree(() => ouvertures.push(1));
  await deuxTics();
  await temps.avancer(2000);
  serveur.retenir = false;
  serveur.relacher();
  serveur.relacherIdentite();
  await deuxTics();
  assert.equal(p.s.elementsQuestion(), null, "pas de question (le serveur a un parcours)");
  assert.deepEqual(ouvertures, [], "pas de lien direct");
  assert.equal(p.s.client.gardeVisible, true, "la garde, posée avant de libérer la carte");
  assert.equal(p.attente(), true);
});

// ===================================================================== la vraie page (ui.js)
const racine = fileURLToPath(new URL("../", import.meta.url));
const charger = createRequire(import.meta.url);
let navigateur;
try { navigateur = charger("playwright").chromium; } catch { /* facultatif en CI */ }
const ignorer = navigateur ? false : "Playwright absent : exécuter ce contrôle dans l’environnement de revue équipé.";
const PLAFOND = 120000;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".ico": "image/x-icon"};
let serveurHttp = null;
let base = "";
async function demarrerServeur() {
  if (serveurHttp) return base;
  serveurHttp = createServer(async (req, res) => {
    const chemin = resolve(racine, "." + decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!chemin.startsWith(racine.replace(/[\\/]$/, "") + sep) && chemin !== racine) { res.writeHead(403); res.end(); return; }
    try {
      const corps = await readFile(chemin);
      res.writeHead(200, {"Content-Type": TYPES[extname(chemin)] || "application/octet-stream"});
      res.end(corps);
    } catch {
      res.writeHead(404); res.end();
    }
  });
  await new Promise(ok => serveurHttp.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${serveurHttp.address().port}`;
  return base;
}
after(() => serveurHttp && serveurHttp.close());

// Le faux serveur du suivi (Léa, 405) : etat.parcours/revision, etat.ferme (tuile et écriture).
function fauxSuivi(etat) {
  etat.ecrits = [];
  return async route => {
    const req = route.request();
    let corps = {};
    try { corps = JSON.parse(req.postData() || "{}"); } catch { corps = {}; }
    const H = {"Access-Control-Allow-Origin": "*"};
    const json = (status, d) => route.fulfill({status, contentType: "application/json", body: JSON.stringify(d), headers: H});
    if (req.url().includes("/api/eleve.php")) {
      const tuile = etat.ferme ? {cle: "soley", ferme: etat.ferme} : {cle: "soley"};
      return json(200, {ok: true, prenom: "Léa", classe: "405", applis: [tuile], reglages: {}});
    }
    if (corps.lire) return json(200, etat.parcours ? {ok: true, existe: true, parcours: etat.parcours, revision: etat.revision} : {ok: true, existe: false, revision: 0});
    if (etat.ferme) return json(403, {ok: false, motif: "ferme", erreur: etat.ferme});
    etat.ecrits.push(corps.parcours);
    etat.parcours = corps.parcours;
    etat.revision = (etat.revision || 0) + 1;
    return json(200, {ok: true, revision: etat.revision});
  };
}

async function ouvrirSousCode(nav, {etat, adresse = "/outils/club_maths/soley.html", sauvegarde = null}) {
  const contexte = await nav.newContext({viewport: {width: 1200, height: 800}});
  await contexte.route("https://suivi.mathsgo.re/**", fauxSuivi(etat));
  await contexte.addInitScript(([code, save]) => {
    if (sessionStorage.getItem("__init")) return;
    sessionStorage.setItem("__init", "1");
    sessionStorage.setItem("mathsgo-suivi-code", code);
    sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now()));
    if (save) localStorage.setItem("soley-save-v5", save);
  }, [A, sauvegarde]);
  const pg = await contexte.newPage();
  const erreurs = [];
  pg.on("pageerror", e => erreurs.push(String(e)));
  await pg.goto((await demarrerServeur()) + adresse);
  return {contexte, pg, erreurs};
}

test("R7 / T5 — la VRAIE page (engine.js + ui.js) : sauvegarde de l'appareil avec le cours `porte`, ?niveau=canne-4, « Oui » : le cours n'est pas présenté une seconde fois", {skip: ignorer, timeout: PLAFOND}, async () => {
  const nav = await navigateur.launch();
  try {
    const etat = {};
    const save = JSON.stringify({done: {"lagon:Premier rayon": true, "lagon:Zigzag dans le corail": true}, fruits: {}, pieces: {}, cours: {porte: true}});
    const {pg, erreurs} = await ouvrirSousCode(nav, {etat, adresse: "/outils/club_maths/soley.html?niveau=canne-4", sauvegarde: save});
    await pg.waitForSelector("#suivi-import-oui");
    await pg.click("#suivi-import-oui");
    await pg.waitForSelector("#play.active");
    await pg.waitForTimeout(300);
    assert.equal(await pg.evaluate(() => LV[cur].intro), "porte", "le niveau du lien direct (sa présentation : `porte`)");
    assert.equal(await pg.evaluate(() => document.getElementById("coursov").classList.contains("show")), false, "le cours `porte` n'est PAS remontré");
    assert.equal(await pg.evaluate(() => save.cours.porte), true, "la sauvegarde du jeu a `porte`");
    assert.deepEqual(erreurs, []);
  } finally { await nav.close(); }
});

test("R5 / T4 — la VRAIE page : un cours affiché, puis Solèy FERMÉ ; Échap n'enchaîne aucun cours derrière la carte, openWorld/openLevel ne font rien", {skip: ignorer, timeout: PLAFOND}, async () => {
  const nav = await navigateur.launch();
  try {
    const etat = {};
    const {pg, erreurs} = await ouvrirSousCode(nav, {etat, adresse: "/outils/club_maths/soley.html?niveau=pitons-6"});
    await pg.waitForSelector("#coursov.show");
    assert.equal(await pg.evaluate(() => coursId), "neuvieme", "le premier cours de rattrapage");
    assert.equal(await pg.evaluate(() => SUIVI.client.parcours.c.c08), undefined, "le douzième n'est pas encore vu");
    // Le professeur ferme Solèy ; le jeu l'apprend (retour du réseau).
    etat.ferme = "Solèy est fermé pour l’instant.";
    await pg.evaluate(() => window.dispatchEvent(new Event("online")));
    await pg.waitForSelector("#suivi-ferme");
    assert.equal(await pg.evaluate(() => document.activeElement && document.activeElement.id), "suivi-ferme-espace", "le focus est sur « ← Mon espace »");
    await pg.keyboard.press("Escape");
    await pg.waitForTimeout(200);
    assert.equal(await pg.evaluate(() => document.getElementById("coursov").classList.contains("show")), true, "Échap ne fait rien derrière la carte (le raccourci global est gardé)");
    assert.equal(await pg.evaluate(() => SUIVI.client.parcours.c.c08), undefined, "Échap n'a enchaîné ni noté le cours suivant");
    // Et si le cours se ferme quand même (fermerCours appelé), la file ne s'enchaîne pas (coursSuivant est gardé).
    await pg.evaluate(() => fermerCours());
    assert.equal(await pg.evaluate(() => SUIVI.client.parcours.c.c08), undefined, "fermerCours n'enchaîne pas le douzième");
    assert.notEqual(await pg.evaluate(() => coursId), "douzieme", "le douzième n'est pas montré derrière la carte");
    // Les commandes d'ouverture du jeu (ui.js), appelées directement : rien.
    const avant = await pg.evaluate(() => ({ecran: document.querySelector(".screen.active").id, cur, n: Object.keys(SUIVI.client.parcours.n).length}));
    await pg.evaluate(() => { openWorld("lagon"); openLevel(0); });
    const apres = await pg.evaluate(() => ({ecran: document.querySelector(".screen.active").id, cur, n: Object.keys(SUIVI.client.parcours.n).length}));
    assert.deepEqual(apres, avant, "openWorld et openLevel ne font rien derrière la carte");
    assert.equal(await pg.evaluate(() => SUIVI.client.parcours.n.lg01), undefined, "aucune ouverture notée");
    assert.deepEqual(erreurs, []);
  } finally { await nav.close(); }
});
