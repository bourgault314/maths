// Solèy, étapes 2 et 3 : la relecture Codex n°3 (gpt-6.3-astra, 18/12/2026,
// « je déconseille la fusion en l'état »), côté JEU — un scénario EXÉCUTÉ par
// point, dans le faux monde de tests/soley-suivi-monde.mjs. Chaque test porte
// le nom du point qu'il garde (« A1 », « B6 »…) et ROUGIT quand on retire la
// correction (vérifié à la main, point par point, avant le dépôt).
//
// Décision du chef de chantier (18/12/2026) : le journal des gestes de la
// relecture n°2 (B1 à B5) est RETIRÉ. Le parcours est un état ; une époque
// plus haute (restauration par le professeur) l'emporte en bloc, comme dans
// les autres applis suivies ; la protection principale reste : sous un code
// ou un billet, la carte attend la première lecture du parcours ET de
// l'identité (« Chargement… »).
// Le côté serveur (A10, A12, B8, C6-C8) : tests/soley-serveur-codex2.test.mjs
// et _serveur/tests/lancer.php (« soley-codex3 »).

import test from "node:test";
import assert from "node:assert/strict";
import {fauxStockage, fauxTemps, tic} from "./defi-tables-faux-monde.mjs";
import {P, SOURCE_MOTEUR, A, JOUR, SAVE, FERME, victoire, SAUVEGARDE,
  serveurSoley, onglet, page, deuxTics, stockagePlein} from "./soley-suivi-monde.mjs";

const OUVERT = {prenom: "Léa", classe: "405", reglages: {}, applis: [{cle: "soley"}]};
const FERMEE = {prenom: "Léa", classe: "405", reglages: {}, applis: [{cle: "soley", ferme: FERME}]};
const jourPlus = (jour, n) => { const d = new Date(`${jour}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// ===================================================================== B1-B5
test("B1-B5 — le journal des gestes est RETIRÉ : plus d'API ; une vieille clé « evenements » est ignorée puis effacée, jamais rejouée", async () => {
  for (const nom of ["EVENEMENTS_MAX", "normaliserEvenement", "appliquerEvenement", "evenementCouvert", "rejouer", "unionEvenements"]) {
    assert.equal(P[nom], undefined, `${nom} n'existe plus`);
  }
  assert.doesNotMatch(SOURCE_MOTEUR, /evenementCouvert|unionEvenements|rejouer\(|sync\.evenements/);
  const temps = fauxTemps();
  const local = fauxStockage();
  const serveur = serveurSoley();
  // Un état d'envoi d'avant (relecture n°2) : un geste « en attente » qui n'est PAS dans la case.
  local.setItem(P.cleSync(A, local), JSON.stringify({revision: 0, dirty: false, maj: 1, question: false,
    evenements: [[JOUR, "v", "lg09", 0, 1], ["abîmé"], 12]}));
  assert.deepEqual(P.chargerSync(local, A), {revision: 0, dirty: false, detache: false, maj: 1, question: false}, "relu sans erreur, sans le champ");
  const m = onglet({codeOnglet: A, local, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  m.client.noterUneOuverture("lg01");
  await temps.avancer(700);
  await deuxTics();
  assert.doesNotMatch(local.getItem(P.cleSync(A, local)), /evenements/, "effacé à la première écriture");
  assert.equal(serveur.etat(A).parcours.n.lg09, undefined, "jamais rejoué");
  assert.equal(m.client.parcours.n.lg09, undefined);
});

test("B1-B5 — LIMITE ASSUMÉE : une restauration par le professeur l'emporte sur ce que l'élève a joué hors ligne (même règle que les autres applis)", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.poser(A, Object.assign(P.creer(), {epoque: 1}), 4);
  const local = fauxStockage();
  P.sauver(local, victoire("lg05", "2026-12-01"), A);
  P.sauverSync(local, A, {revision: 2, dirty: false, maj: 1});
  serveur.mode = "coupe";
  const p = page({codeOnglet: A, local, serveur, temps});
  p.s.lancer();
  await deuxTics();
  p.s.noter("victoire", "lagon:Premier rayon", {fruits: 0, pieces: 1});
  assert.ok(P.charger(local, A).n.lg01, "hors ligne : la victoire est sur l'appareil");
  serveur.mode = "ok";
  p.fenetre.declencher("online");
  await deuxTics();
  await temps.avancer(3000);
  await deuxTics();
  assert.equal(p.s.client.parcours.epoque, 1, "l'époque du professeur l'emporte en bloc");
  assert.equal(p.s.client.parcours.n.lg01, undefined, "la victoire hors ligne est perdue (limite écrite, SOLEY.md §7)");
  assert.equal(P.charger(local, A).n.lg01, undefined, "et sur l'appareil");
  assert.deepEqual(serveur.etat(A).parcours.n, {}, "le serveur garde la restauration");
  assert.equal(p.s.client.sync.dirty, false);
});

// ===================================================================== A1
for (const ordre of ["la réponse avant l'événement storage", "l'événement storage avant la réponse"]) {
  test(`A1 / C2 — deux onglets, lecture tardive « existe:false » (${ordre}) : la victoire de l'autre onglet reste à envoyer, jamais purgée`, async () => {
    const temps = fauxTemps();
    const local = fauxStockage();
    const serveur = serveurSoley();
    serveur.retenirLectures = true;
    const a = onglet({codeOnglet: A, local, serveur, temps});
    a.client.demarrer();
    await deuxTics();
    assert.equal(a.client.lectureEnCours, true, "la lecture de l'onglet A est retenue (le serveur est vide)");
    serveur.retenirLectures = false;
    const b = onglet({codeOnglet: A, local, serveur, temps});
    await b.client.demarrer();
    await deuxTics();
    serveur.mode = "coupe";
    b.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
    assert.equal(P.chargerSync(local, A).dirty, true, "B : à envoyer");
    if (ordre.startsWith("l'événement")) a.declencher("storage", {key: P.cleStockage(A, local), storageArea: local});
    serveur.relacherLectures();
    await deuxTics();
    assert.ok(a.client.parcours.n.lg01 && a.client.parcours.n.lg01.r, "A a relu la case AVANT de traiter la réponse");
    assert.equal(a.client.sync.dirty, true, "A : rien de confirmé ne couvre lg01");
    assert.equal(P.chargerSync(local, A).dirty, true, "l'appareil dit toujours « à envoyer »");
    assert.ok(P.charger(local, A).n.lg01, "la case garde lg01");
    assert.equal(P.purger(local, {maintenant: temps.maintenant + 2 * P.DUREE_CONSERVATION_MS}), 0, "J+180 : pas de purge");
    // B se ferme ; A envoie quand le réseau revient.
    b.client.eteindre();
    serveur.mode = "ok";
    await temps.avancer(12000);
    await deuxTics();
    assert.ok(serveur.etat(A) && serveur.etat(A).parcours.n.lg01.r, "lg01 arrive au serveur");
    assert.equal(a.client.sync.dirty, false, "puis tout est confirmé");
  });
}

test("A1 — la purge ne retire jamais une case dont le contenu n'est pas celui que le serveur a confirmé (même sans « dirty »)", () => {
  const local = fauxStockage();
  const loin = 1 + P.DUREE_CONSERVATION_MS + 1;
  P.sauver(local, victoire("lg01"), A);
  P.sauverSync(local, A, {revision: 1, dirty: false, maj: 1, confirme: P.empreinteParcours(P.creer())});
  assert.equal(P.purger(local, {maintenant: loin}), 0, "confirmé : un parcours vide ; la case a lg01 → gardée");
  P.sauverSync(local, A, {revision: 1, dirty: false, maj: 1});
  assert.equal(P.purger(local, {maintenant: loin}), 0, "rien de confirmé → gardée");
  P.sauverSync(local, A, {revision: 1, dirty: true, maj: 1, confirme: P.empreinteParcours(victoire("lg01"))});
  assert.equal(P.purger(local, {maintenant: loin}), 0, "« dirty » → gardée");
  P.sauverSync(local, A, {revision: 1, dirty: false, maj: 1, confirme: P.empreinteParcours(victoire("lg01"))});
  assert.equal(P.purger(local, {maintenant: loin}), 1, "exactement ce que le serveur a confirmé → purgée");
  assert.equal(local.getItem(P.cleStockage(A, local)), null);
});

// ===================================================================== A2
test("A2 / C3 — parcours serveur NON vide lu d'abord, identité retardée puis 404 « Code inconnu » : rien ne s'ouvre, la carte qui bloque", async () => {
  const serveur = serveurSoley();
  serveur.poser(A, victoire("lg03", "2026-12-10"), 2);
  serveur.retenirIdentite = true;
  const p = page({codeOnglet: A, serveur});
  p.document.documentElement.classList.add("suivi-attente");
  const ouvertures = [];
  p.s.lancer();
  p.s.apresEntree(() => ouvertures.push("lien direct"));
  await deuxTics();
  assert.equal(p.s.client.lectureEnCours, false, "le parcours est lu");
  assert.ok(p.s.client.parcours.n.lg03, "et il n'est pas vide");
  assert.deepEqual(ouvertures, [], "le lien direct attend l'identité");
  assert.equal(p.attente(), true);
  serveur.identiteForcee = {statut: 404, donnees: {ok: false, erreur: "Code inconnu."}};
  serveur.relacherIdentite();
  await deuxTics();
  assert.deepEqual(ouvertures, [], "refus définitif : le lien direct ne s'ouvre jamais");
  assert.equal(p.s.client.sync.detache, true, "le code est détaché");
  assert.equal(p.s.elementsFerme().getAttribute("data-motif"), "detache", "la carte qui bloque");
  assert.equal(p.s.client.etatRepere().etat, "detache", "le suivi ne paraît pas actif");
  assert.equal(p.envois().length, 0);
  // Un 400 « Code élève invalide » aussi ; un 500 ou un 429, non (panne passagère).
  for (const [statut, refus] of [[400, true], [500, false], [429, false], [0, false]]) {
    const s = serveurSoley();
    s.identiteForcee = statut ? {statut, donnees: {ok: false}} : null;
    if (!statut) s.identiteKo = true;
    const q = page({codeOnglet: A, serveur: s});
    const vus = [];
    q.s.lancer();
    q.s.apresEntree(() => vus.push(1));
    await deuxTics();
    assert.equal(q.s.client.sync.detache, refus, `identité ${statut || "muette"} : ${refus ? "refus définitif" : "panne passagère"}`);
    assert.deepEqual(vus, refus ? [] : [1], `${statut} : ${refus ? "rien ne s'ouvre" : "on joue sur la case"}`);
    if (!refus) assert.equal(q.s.client.identiteARelire, true, `${statut} : l'identité reste à relire`);
  }
});

test("A2 — une case locale déjà modifiée ne part PAS tant que l'identité est en lecture ; « fermé » : jamais", async () => {
  for (const [identite, part] of [[FERMEE, false], [OUVERT, true]]) {
    const temps = fauxTemps();
    const local = fauxStockage();
    P.sauver(local, victoire("lg05"), A);
    P.sauverSync(local, A, {revision: 1, dirty: true, maj: 1});
    const serveur = serveurSoley();
    serveur.poser(A, victoire("lg03", "2026-12-10"), 1);
    serveur.retenirIdentite = true;
    const m = onglet({codeOnglet: A, local, serveur, temps});
    await m.client.demarrer();
    await deuxTics();
    await temps.avancer(3000);
    assert.equal(m.envois().length, 0, "rien ne part pendant la lecture de l'identité");
    serveur.identiteVue = identite;
    serveur.relacherIdentite();
    await deuxTics();
    await temps.avancer(1000);
    await deuxTics();
    assert.equal(m.envois().length, part ? 1 : 0, part ? "ouvert : l'envoi part après l'identité" : "fermé : rien n'est jamais parti");
    if (!part) assert.equal(m.client.fermeture, FERME);
  }
});

// ===================================================================== A3
test("A3 — ancienne identité dans l'onglet, actualisation en panne, accusé pendant la garde : relue après le bon code (prénom, fermeture)", async () => {
  const temps = fauxTemps();
  await temps.avancer(P.GARDE_INACTIVITE_MS);
  const serveur = serveurSoley();
  serveur.identiteKo = true;
  const session = fauxStockage();
  P.sauverIdentiteOnglet(session, A, {prenom: "Léa", classe: "405"});
  const m = onglet({codeOnglet: A, session, serveur, temps, geste: String(temps.maintenant - P.GARDE_INACTIVITE_MS + 3000)});
  await m.client.demarrer();
  await deuxTics();
  assert.deepEqual(m.client.suiviIdentite, {prenom: "Léa", classe: "405"}, "l'ancienne identité de l'onglet reste affichée");
  assert.equal(m.client.identiteARelire, true, "l'échec de l'actualisation est retenu");
  serveur.retenir = true;
  m.client.noterUneOuverture("lg01");
  await temps.avancer(700);
  await temps.avancer(2500);
  assert.equal(m.client.verifierGarde(), true, "la garde");
  serveur.identiteKo = false;
  serveur.identiteVue = {prenom: "Léa-Rose", classe: "405", reglages: {}, applis: [{cle: "soley", ferme: FERME}]};
  const avant = m.identites().length;
  serveur.retenir = false;
  serveur.relacher();
  await deuxTics();
  assert.equal(m.identites().length, avant, "pas de relecture pendant la garde");
  m.client.repondreGarde(true, A);
  await deuxTics();
  assert.equal(m.identites().length, avant + 1, "relue après le bon code");
  assert.equal(m.client.suiviIdentite.prenom, "Léa-Rose", "le prénom à jour");
  assert.equal(m.client.fermeture, FERME, "la fermeture récente est connue");
  assert.equal(m.client.identiteARelire, false);
});

// ===================================================================== A4
test("A4 — après eteindre(), toute méthode publique qui écrit est inerte", async () => {
  const temps = fauxTemps();
  const m = onglet({codeOnglet: A, temps});
  await m.client.demarrer();
  await deuxTics();
  const cle = P.cleStockage(A, m.local);
  const caseAvant = m.local.getItem(cle);
  const syncAvant = m.local.getItem(P.cleSync(A, m.local));
  const envois = m.envois().length;
  m.client.eteindre();
  m.client.sauverParcours(victoire("lg07"));
  m.client.noterUneVictoire("lg08", {fruits: 0, pieces: 1});
  m.client.importerSauvegarde(JSON.parse(SAUVEGARDE));
  m.client.noterQuestionRepondue();
  m.client.adopterCode("BZ4MHP");
  m.client.demarrerSuivi();
  m.client.relire();
  m.client.retenterEcriture();
  m.client.envoyerMaintenant();
  m.client.envoyerAvantDeFermer();
  await temps.avancer(20000);
  await deuxTics();
  assert.equal(m.local.getItem(cle), caseAvant, "la case n'a pas bougé");
  assert.equal(m.local.getItem(P.cleSync(A, m.local)), syncAvant, "ni son état d'envoi");
  assert.equal(m.client.codeSuivi, A);
  assert.equal(m.client.parcours.n.lg07, undefined);
  assert.equal(m.envois().length, envois, "rien n'est parti");
});

// ===================================================================== A5
test("A5 — démarrage à 9 min 59 s, réponses 2 s plus tard, AUCUN contrôle de garde entre-temps : ni question d'import, ni lien direct ; la garde", async () => {
  const temps = fauxTemps();
  await temps.avancer(P.GARDE_INACTIVITE_MS * 2);
  const serveur = serveurSoley();
  serveur.retenir = true;
  serveur.retenirIdentite = true;
  const local = fauxStockage({[SAVE]: SAUVEGARDE});
  const p = page({codeOnglet: A, local, serveur, temps, geste: String(temps.maintenant - P.GARDE_INACTIVITE_MS + 1000)});
  p.document.documentElement.classList.add("suivi-attente");
  const ouvertures = [];
  p.s.lancer();
  p.s.apresEntree(() => ouvertures.push(1));
  await deuxTics();
  await temps.avancer(2000);
  assert.equal(p.s.client.gardeVisible, false, "personne n'a encore vérifié la garde (le contrôle périodique ne bat pas)");
  serveur.retenir = false;
  serveur.relacher();
  serveur.relacherIdentite();
  await deuxTics();
  assert.equal(p.s.elementsQuestion(), null, "pas de question d'import");
  assert.deepEqual(ouvertures, [], "pas de lien direct");
  assert.equal(p.s.client.gardeVisible, true, "la garde, posée par la décision elle-même");
  p.s.client.repondreGarde(true, A);
  await deuxTics();
  assert.ok(p.s.elementsQuestion(), "après le bon code : la question");
});

// ===================================================================== A6 / C4
test("A6 / C4 — seule l'écriture de l'état d'envoi échoue, Solèy fermé, deux échecs de suite, stockage rétabli seul : la nouvelle tentative est réarmée", async () => {
  const temps = fauxTemps();
  const local = stockagePlein({});
  const serveur = serveurSoley();
  const m = onglet({codeOnglet: A, local, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  local.etat.sync = true;
  serveur.forcer = {statut: 403, donnees: {ok: false, motif: "ferme", erreur: FERME}};
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await temps.avancer(700);
  await deuxTics();
  assert.equal(m.client.fermeture, FERME, "le serveur ferme Solèy");
  assert.equal(P.chargerSync(local.reel, A).dirty, false, "l'appareil n'a pas pu noter « à envoyer »");
  await temps.avancer(15000);
  assert.equal(P.chargerSync(local.reel, A).dirty, false, "1re tentative : échoue encore");
  await temps.avancer(5000);
  local.etat.sync = false;  // ≈ 20 s : le stockage revient, rien d'autre ne se passe
  await temps.avancer(15000);
  assert.equal(P.chargerSync(local.reel, A).dirty, true, "2e tentative (réarmée) : « à envoyer » est rangé");
  assert.equal(m.client.ecritureRatee, false);
});

// ===================================================================== A7
test("A7 — identité 429 (120 s), puis un envoi en vol répond 429 (5 s) : rien ne repart avant 120 s", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  serveur.retenir = true;
  serveur.forcer = {statut: 429, donnees: {ok: false}, entetes: {"Retry-After": "5"}};
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await temps.avancer(700);
  assert.equal(m.envois().length, 1, "l'envoi est en vol");
  serveur.identiteForcee = {statut: 429, donnees: {ok: false}, entetes: {"Retry-After": "120"}};
  m.declencher("online");
  await deuxTics();
  serveur.retenir = false;
  serveur.forcer = null;
  serveur.identiteForcee = null;
  serveur.relacher();
  await deuxTics();
  await temps.avancer(10000);
  await deuxTics();
  assert.equal(m.envois().length, 1, "le 429 de 5 s ne raccourcit pas celui de 120 s");
  await temps.avancer(115000);
  await deuxTics();
  assert.equal(m.envois().length, 2, "reparti une fois les 120 s passées");
  assert.ok(serveur.etat(A).parcours.n.lg01.r);
});

// ===================================================================== A10
test("A10 / B3 — la dernière victoire au-delà du journal glissant ; une date future abîmée ne cache pas une vraie victoire", () => {
  let p = P.noterVictoire(P.creer(), "lg01", {fruits: 0, pieces: 1}, "2026-09-01");
  for (let k = 1; k <= 60; k += 1) p = P.noterOuverture(p, "lg02", jourPlus("2026-09-01", k));
  assert.equal(p.jours.includes("2026-09-01"), false, "le journal (60 jours) a perdu le jour de la victoire");
  const r = P.resumeProf(p, {aujourdhui: "2026-12-18"});
  assert.equal(r.derniereVictoire, "2026-09-01", "la date de réussite du niveau la garde");
  assert.deepEqual(r.joursVictoire, ["2026-09-01"]);
  // Une date de réussite FUTURE (abîmée) à côté d'une vraie.
  const brut = JSON.parse(JSON.stringify(victoire("lg01", "2026-12-10")));
  brut.n.lg03 = {r: "2027-03-01", o: "2027-03-01", d: "2027-03-01"};
  const r2 = P.resumeProf(brut, {aujourdhui: "2026-12-18"});
  assert.equal(r2.derniereVictoire, "2026-12-10", "la vraie victoire, pas la date future");
  assert.deepEqual(r2.joursVictoire, ["2026-12-10", "2027-03-01"], "toutes les dates, la page choisit selon son jour");
  assert.equal(P.resumeProf(P.noterOuverture(P.creer(), "lg02", JOUR), {aujourdhui: JOUR}).derniereVictoire, null, "une ouverture n'est pas une victoire");
});

// ===================================================================== A15 / C1
function espionFocus(p) {
  const creer = p.document.createElement;
  p.document.createElement = balise => {
    const el = creer(balise);
    el.focus = () => { el.focusee = true; el.hrefAuFocus = el.getAttribute("href"); };
    return el;
  };
}

test("A15 / C1 — derrière la carte qui bloque, TOUT le jeu est inerte ; le focus va au lien déjà complet ; rouvert, tout est rendu", async () => {
  const serveur = serveurSoley();
  serveur.identiteVue = FERMEE;
  const p = page({codeOnglet: A, serveur});
  espionFocus(p);
  p.s.lancer();
  await deuxTics();
  const carte = p.s.elementsFerme();
  assert.ok(carte, "la carte « fermé »");
  const autres = p.document.body.children.filter(n => n !== carte);
  assert.ok(autres.length >= 4, "la ligne de suivi et les trois écrans du jeu");
  for (const n of autres) {
    assert.equal(n.getAttribute("inert"), "", `${n.id} : inerte`);
    assert.equal(n.getAttribute("aria-hidden"), "true", `${n.id} : caché aux lecteurs d'écran`);
  }
  assert.equal(carte.getAttribute("inert"), null, "la carte elle-même reste vivante");
  const retour = p.s.morceauxFerme().retour;
  assert.equal(retour.focusee, true, "le focus va au lien");
  assert.equal(retour.hrefAuFocus, "https://suivi.mathsgo.re/?retour=1", "… une fois son adresse posée");
  assert.equal(p.s.jeuBloque(), true, "les commandes d'ouverture refusent d'agir (ui.js : jeuBloque)");
  // Le professeur rouvre : au retour du réseau, l'identité se relit, la carte part, tout revient.
  serveur.identiteVue = OUVERT;
  p.fenetre.declencher("online");
  await deuxTics();
  assert.equal(p.s.elementsFerme(), null, "la carte s'en va");
  for (const n of autres) assert.equal(n.getAttribute("inert"), null, `${n.id} : rendu`);
  assert.equal(p.s.jeuBloque(), false);
});

test("A15 — pendant « Chargement… », les écrans du jeu sont inertes ; libérés avec la carte", async () => {
  const serveur = serveurSoley();
  serveur.retenirIdentite = true;
  const p = page({codeOnglet: A, serveur});
  p.document.documentElement.classList.add("suivi-attente");
  p.s.lancer();
  await deuxTics();
  const ecrans = ["wlist", "lvscreen", "play"].map(id => p.document.getElementById(id));
  for (const e of ecrans) assert.equal(e.getAttribute("inert"), "", `${e.id} : inerte pendant le chargement`);
  assert.equal(p.document.getElementById("suivi-repere").getAttribute("inert"), null, "la ligne de suivi reste utilisable");
  assert.equal(p.s.jeuBloque(), true);
  serveur.relacherIdentite();
  await deuxTics();
  assert.equal(p.attente(), false);
  for (const e of ecrans) assert.equal(e.getAttribute("inert"), null, `${e.id} : libéré`);
  assert.equal(p.s.jeuBloque(), false);
});

// ===================================================================== A17 / C3
test("A17 — « Non » qui n'a pas pu être rangé : la question reste et le dit ; l'autre onglet ne peut pas importer ; rangé à la nouvelle tentative", async () => {
  const temps = fauxTemps();
  const local = stockagePlein({});
  local.reel.setItem(SAVE, SAUVEGARDE);
  const serveur = serveurSoley();
  const t1 = page({codeOnglet: A, local, serveur, temps});
  const t2 = page({codeOnglet: A, local, serveur, temps});
  t1.s.lancer();
  t2.s.lancer();
  await deuxTics();
  const q1 = t1.s.elementsQuestion(), q2 = t2.s.elementsQuestion();
  assert.ok(q1 && q2, "la question dans les deux onglets");
  local.etat.sync = true;
  q1.non.declencher("click");
  assert.equal(t1.s.elementsQuestion(), q1, "pas rangée : la question reste ouverte");
  assert.equal(q1.erreur.hidden, false, "et le dit");
  assert.match(q1.erreur.textContent, /pas pu être enregistrée/);
  assert.equal(P.chargerSync(local.reel, A).question, false);
  q2.oui.declencher("click");
  assert.deepEqual(t2.s.client.parcours.n, {}, "l'autre onglet n'importe rien tant qu'il ne peut pas ranger sa réponse");
  assert.deepEqual(P.charger(local.reel, A).n, {});
  assert.equal(t2.s.elementsQuestion(), q2, "sa question reste aussi");
  assert.equal(q2.erreur.hidden, false);
  // Le stockage revient seul : le « Non » en attente est rangé à la nouvelle tentative.
  local.etat.sync = false;
  await temps.avancer(15000);
  await deuxTics();
  assert.equal(P.chargerSync(local.reel, A).question, true, "le « Non » est rangé");
  assert.equal(t1.s.elementsQuestion(), null, "rangé : la question se ferme");
  t2.fenetre.declencher("storage", {key: P.cleSync(A, local), storageArea: local});
  assert.equal(t2.s.elementsQuestion(), null, "l'autre onglet le sait : fermée, sans import");
  assert.deepEqual(P.charger(local.reel, A).n, {}, "rien n'a été importé");
  assert.equal(P.chargerSync(local.reel, A).question, true);
});

// ===================================================================== B6
test("B6 (a) — une lecture qui ne répond jamais (ni à l'annulation) : « Chargement… » ne dure pas plus de 8 s ; une réponse tardive est ignorée", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.lectureMuette = true;
  const p = page({codeOnglet: A, serveur, temps});
  p.document.documentElement.classList.add("suivi-attente");
  const ouvertures = [];
  p.s.lancer();
  p.s.apresEntree(() => ouvertures.push(1));
  await deuxTics();
  await temps.avancer(7000);
  assert.equal(p.attente(), true, "à 7 s : on attend encore");
  await temps.avancer(1500);
  await deuxTics();
  assert.equal(p.s.client.lectureEnCours, false, "à 8 s : la lecture est perdue");
  assert.equal(p.attente(), false, "la carte se libère : on joue sur la case");
  assert.deepEqual(ouvertures, [1]);
  assert.equal(p.s.client.etatRepere().etat, "hors-ligne");
  // Une réponse qui arrive APRÈS l'échéance : ignorée (rien n'est lu ni fusionné).
  const s2 = serveurSoley();
  s2.poser(A, Object.assign(victoire("lg04"), {epoque: 2}), 9);
  s2.retenirLectures = true;
  const m = onglet({codeOnglet: A, serveur: s2, temps: fauxTemps()});
  m.client.demarrer();
  await deuxTics();
  await m.temps.avancer(8500);
  await deuxTics();
  assert.equal(m.client.lectureEnCours, false);
  s2.relacherLectures();
  await deuxTics();
  assert.equal(m.client.parcours.n.lg04, undefined, "la réponse tardive n'est pas lue");
  assert.equal(m.client.sync.revision, 0);
});

test("B6 (b) — au retour du réseau, l'identité ET le parcours se relisent, même sans travail à envoyer (restauration, fermeture)", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.poser(A, victoire("lg03", "2026-12-10"), 2);
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  assert.equal(m.client.sync.dirty, false, "rien à envoyer");
  const lectures = m.lectures().length, identites = m.identites().length;
  serveur.poser(A, Object.assign(P.creer(), {epoque: 1}), 5);
  serveur.identiteVue = FERMEE;
  m.declencher("online");
  await deuxTics();
  assert.equal(m.lectures().length, lectures + 1, "le parcours est relu");
  assert.equal(m.identites().length, identites + 1, "l'identité est relue");
  assert.equal(m.client.parcours.epoque, 1, "la restauration est connue");
  assert.equal(m.client.parcours.n.lg03, undefined);
  assert.equal(m.client.fermeture, FERME, "la fermeture est connue");
});

test("B6 (b) — retour de la page après une panne de lecture : relu tout de suite, même sans travail à envoyer ; jamais pendant la garde", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.mode = "coupe";
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  assert.equal(m.client.suiviHorsLigne, true, "la lecture a échoué");
  serveur.mode = "ok";
  serveur.poser(A, Object.assign(victoire("lg06", "2026-12-10"), {epoque: 1}), 3);
  m.document.visibilityState = "visible";
  m.document.declencher("visibilitychange");
  await deuxTics();
  assert.ok(m.client.parcours.n.lg06, "relu au retour de la page");
  assert.equal(m.client.suiviHorsLigne, false);
  // Pendant la garde, rien : relu après le bon code.
  const t2 = fauxTemps();
  const s2 = serveurSoley();
  s2.mode = "coupe";
  const g = onglet({codeOnglet: A, serveur: s2, temps: t2});
  await g.client.demarrer();
  await deuxTics();
  s2.mode = "ok";
  s2.poser(A, victoire("lg07", "2026-12-10"), 3);
  await t2.avancer(P.GARDE_INACTIVITE_MS + 61000);
  const avant = g.lectures().length;
  g.document.visibilityState = "visible";
  g.document.declencher("visibilitychange");
  g.declencher("online");
  await deuxTics();
  assert.equal(g.client.gardeVisible, true);
  assert.equal(g.lectures().length, avant, "rien pendant la garde");
  g.client.repondreGarde(true, A);
  await deuxTics();
  assert.ok(g.client.parcours.n.lg07, "relu après le bon code");
});
