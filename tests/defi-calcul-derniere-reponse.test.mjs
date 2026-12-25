// Défi calcul : la dernière réponse, donnée pendant qu'un envoi est en route
// (25/12/2026). Les vraies fonctions de la page, devant un faux serveur ; la
// recette au navigateur est tests/defi-calcul-derniere-reponse-ecrans.cjs.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const P = createRequire(import.meta.url)("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const PAGE = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
function corps(nom) {
  const debut = PAGE.indexOf(`function ${nom}(`);
  assert.ok(debut >= 0, `function ${nom}`);
  let profondeur = 0;
  // (Les accolades d'un paramètre décomposé ne sont pas celles du corps.)
  for (let i = PAGE.indexOf(") {", debut) + 2; i < PAGE.length; i += 1) {
    if (PAGE[i] === "{") profondeur += 1;
    else if (PAGE[i] === "}" && --profondeur === 0) return PAGE.slice(debut, i + 1);
  }
  throw new Error(nom);
}
const JOUR = "2027-01-25";
const rate = (parcours, minute) => P.noterRate(parcours, {module: "A1", niveau: 1, texte: "3 + 4 = □", ecrit: "8", attendue: "7", activite: 4}, {aujourdhui: JOUR, minute});
const manque = (parcours, serveur) => P.recevoir(parcours, serveur, {aujourdhui: JOUR}).apporte;
const tours = async () => { for (let i = 0; i < 30; i += 1) await Promise.resolve(); };

// Le départ : `reponses`, ce que le serveur répond, dans l'ordre.
function depart({avant, apres, statuts, depasse = () => false}) {
  const monde = {entrees: 0, marques: [], annonces: [], gestes: {}, partis: [], confies: [], sortie: 0, limite: null};
  const PARCOURS = P;
  const fabrique = new Function("monde", "PARCOURS", "window", "Event", `
    const ATTENTE_DEPART_MS = 2000;
    const confierAuNavigateur = paquet => { monde.confies.push(JSON.parse(paquet)); return true; };
    const posterParcours = paquet => { monde.partis.push(JSON.parse(paquet)); return monde.repondre(); };
    let departEnCours = null;
    const ecranCourant = "ecran-carte", suivreHistorique = () => { monde.entrees += 1; };
    const stockageSession = () => ({setItem: (cle, valeur) => { monde.marques.push([cle, valeur]); }});
    ${corps("paquetParcours")}
    ${corps("retenirLeDepart")}
    ${corps("finirLesEnvois")}
    return finirLesEnvois;`);
  const fenetre = {setTimeout: f => { monde.limite = f; return 1; }, clearTimeout() {}, dispatchEvent: e => { monde.annonces.push([e.type, fenetre.mathsgoDepartEnCours]); }, addEventListener: (type, f) => { monde.gestes[type] = f; }};
  const finir = fabrique(monde, PARCOURS, fenetre, class { constructor(type) { this.type = type; } });
  monde.repondre = () => (statuts.length ? Promise.resolve(statuts.shift()) : new Promise(() => {}));
  finir({code: "ABC234", parcours: apres, options: {aujourdhui: JOUR}, vol: monde.repondre(), base: 4, travail: JSON.stringify(avant), depasse}, () => { monde.sortie += 1; });
  return monde;
}
const AVANT = rate(P.creerParcours(), 1);
const APRES = rate(AVANT, 2);

test("se déconnecter pendant un envoi : la dernière réponse repart avec la révision confirmée, puis la page part", async () => {
  const m = depart({avant: AVANT, apres: APRES, statuts: [{statut: 200, donnees: {ok: true, revision: 5}}, {statut: 200, donnees: {ok: true, revision: 6}}]});
  await tours();
  assert.deepEqual(m.partis.map(x => [x.code, x.base_revision]), [["ABC234", 5]]);
  assert.equal(manque(APRES, m.partis[0].parcours), false, "le paquet a la dernière réponse");
  assert.equal(m.sortie, 1);
});

test("l'envoi en route emportait déjà tout : rien de plus ne part", async () => {
  const m = depart({avant: APRES, apres: APRES, statuts: [{statut: 200, donnees: {ok: true, revision: 5}}]});
  await tours();
  assert.deepEqual([m.partis.length, m.confies.length, m.sortie], [0, 0, 1]);
});

test("un autre appareil a écrit : les deux travaux sont réunis, aucun n'est écrasé", async () => {
  const ailleurs = rate(AVANT, 9);
  const m = depart({avant: AVANT, apres: APRES, statuts: [{statut: 200, donnees: {ok: true, revision: 5}}, {statut: 409, donnees: {parcours: ailleurs, revision: 6}}, {statut: 200, donnees: {ok: true, revision: 7}}]});
  await tours();
  assert.deepEqual(m.partis.map(x => x.base_revision), [5, 6]);
  assert.equal(manque(APRES, m.partis[1].parcours), false);
  assert.equal(manque(ailleurs, m.partis[1].parcours), false);
  assert.equal(m.sortie, 1);
});

test("serveur muet, en panne, ou code refusé : la page part, une seule fois", async () => {
  for (const statut of [0, 404, 429, 500]) {
    const m = depart({avant: AVANT, apres: APRES, statuts: [{statut, donnees: null}]});
    await tours();
    assert.deepEqual([m.partis.length, m.sortie], [0, 1], String(statut));
  }
  const muet = depart({avant: AVANT, apres: APRES, statuts: [{statut: 200, donnees: {ok: true, revision: 5}}]});
  await tours();
  assert.equal(muet.sortie, 0, "l'envoi est en route");
  muet.limite();
  assert.equal(muet.sortie, 1, "deux secondes au plus");
  assert.equal(muet.confies[0].base_revision, 5, "le navigateur finit l'envoi coupé par le départ");
});

test("pendant l'attente : la marque est posée, Mon espace prévenu, et un lien touché fait partir la page sans perdre l'envoi", async () => {
  const m = depart({avant: AVANT, apres: APRES, statuts: [{statut: 200, donnees: {ok: true, revision: 5}}]});
  assert.equal(m.entrees, 1, "« précédent » restera dans la page");
  assert.deepEqual(m.marques, [["mathsgo-suivi-depart", "1"]]);
  assert.deepEqual(m.annonces, [["mathsgo-depart", true]], "prévenu tout de suite, départ en cours");
  await tours();
  m.gestes.click({target: {closest: () => null}});
  assert.equal(m.sortie, 0, "un toucher à côté ne change rien");
  let retenu = 0;
  m.gestes.click({target: {closest: () => ({})}, preventDefault() { retenu += 1; }});
  assert.deepEqual([retenu, m.sortie, m.confies.length], [1, 1, 1]);
  assert.deepEqual(m.annonces[1], ["mathsgo-depart", false]);
});

test("un onglet mis à jour a écrit la case pendant l'attente : la page ancienne ne renvoie plus rien", async () => {
  const m = depart({avant: AVANT, apres: APRES, depasse: () => true, statuts: [{statut: 200, donnees: {ok: true, revision: 5}}]});
  await tours();
  assert.deepEqual([m.partis.length, m.confies.length, m.sortie], [0, 0, 1]);
});

test("l'appli cachée pendant un envoi : sa confirmation ne fait pas oublier la réponse donnée depuis", () => {
  const essai = (parcours, travail) => new Function("P0", "TRAVAIL", `
    let parcours = P0, renvoiDemande = false, envoiGroupe = false, echecsSuccessifs = 0, fusionsSuccessives = 0, suiviHorsLigne = false, renvois = 0;
    const suiviIdentite = {}, sync = {revision: 4, dirty: true};
    const sauverSync = () => {}, renderRepere = () => {}, envoisRetenus = () => false, envoyerMaintenant = () => { renvois += 1; };
    ${corps("traiterReponseEnvoi")}
    traiterReponseEnvoi({statut: 200, donnees: {ok: true, revision: 5}}, 4, TRAVAIL);
    return {dirty: sync.dirty, revision: sync.revision, renvois};`)(parcours, travail);
  assert.deepEqual(essai(APRES, JSON.stringify(AVANT)), {dirty: true, revision: 5, renvois: 1});
  assert.deepEqual(essai(APRES, JSON.stringify(APRES)), {dirty: false, revision: 5, renvois: 0});
});

test("la question « C'est toujours toi ? » : rien ne part au moment de quitter", () => {
  assert.match(corps("resteAvantDePartir"), /^function resteAvantDePartir\(\) \{\s*if \(!envoiPossible\(\) \|\| !sync\.dirty\) return null;/);
});
