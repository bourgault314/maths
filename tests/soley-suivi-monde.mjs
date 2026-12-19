// Le faux monde de Solèy sous un code d'élève (relectures Codex n°2 et n°3,
// 18/12/2026) : le client (soley/js/parcours.js) seul dans un faux onglet
// (`onglet`), le moteur et l'habillage (soley/js/suivi.js) dans une fausse
// page (`page`), l'entrée (soley/js/entree.js), un serveur de suivi simulé
// (`serveurSoley`) et un stockage qui refuse d'écrire (`stockagePlein`).
// Partagé par tests/soley-suivi-codex2.test.mjs et soley-suivi-codex3.test.mjs.
// Les faux stockage, serveur et temps sont ceux de Défi tables
// (defi-tables-faux-monde.mjs), le document celui de SPLAT!
// (splat-suivi-monde.mjs).

import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import vm from "node:vm";
import {fauxStockage, fauxServeur, fauxTemps, tic} from "./defi-tables-faux-monde.mjs";
import {fauxDocumentPage, fauxElement} from "./splat-suivi-monde.mjs";

const require = createRequire(import.meta.url);
export const P = require("../outils/club_maths/soley/js/parcours.js");
export const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
export const SOURCE_MOTEUR = lire("outils/club_maths/soley/js/parcours.js");
export const SOURCE_SUIVI = lire("outils/club_maths/soley/js/suivi.js");
export const SOURCE_ENTREE = lire("outils/club_maths/soley/js/entree.js");
export const A = "AXKQ7T";
export const BILLET = "0123456789abcdef0123456789abcdef";
export const JOUR = "2026-12-18";
export const SAVE = "soley-save-v5";
export const FERME = "Solèy s’ouvre après ta séance de Défi calcul.";
export const reponse = (status, donnees, entetes = {}) => ({status, headers: {get: n => entetes[n] ?? null}, json: async () => donnees});
export const victoire = (id, jour = JOUR) => P.noterVictoire(P.creer(), id, {fruits: 0, pieces: 1}, jour);
export const SAUVEGARDE = JSON.stringify({done: {"lagon:Premier rayon": true, "lagon:Zigzag dans le corail": true}, fruits: {}, pieces: {}, cours: {porte: true}});

// Le serveur de suivi simulé (celui de soley-suivi-codex.test.mjs), avec en
// plus : l'identité retenue à part (`retenirIdentite`), une réponse forcée à
// la LECTURE (`forcerLecture`), une identité en panne (`identiteKo`) ; depuis
// la relecture Codex n°3 : une identité forcée (`identiteForcee` : 404, 429…),
// une lecture muette (`lectureMuette`), des lectures retenues à part
// (`retenirLectures`, `relacherLectures()`).
export function serveurSoley({identite = {prenom: "Léa", classe: "405", reglages: {}}} = {}) {
  const serveur = fauxServeur({identite});
  const brut = serveur.fetch;
  serveur.billets = [];
  serveur.identiteKo = false;
  serveur.retenirIdentite = false;
  serveur.identitesRetenues = [];
  serveur.forcerLecture = null;
  serveur.relacherIdentite = () => serveur.identitesRetenues.splice(0).forEach(fin => fin());
  serveur.fetch = (url, options) => {
    const corps = options && options.body ? JSON.parse(String(options.body)) : {};
    if (url.endsWith("/api/eleve.php") && "billet" in corps) {
      serveur.billets.push(corps);
      const r = corps.billet === BILLET
        ? reponse(200, {ok: true, type: "entree", code: A, ...identite})
        : reponse(404, {ok: false, erreur: "Ce lien a expiré."});
      if (serveur.retenir) return new Promise(res => serveur.retenues.push(() => res(r)));
      return Promise.resolve(r);
    }
    if (url.endsWith("/api/eleve.php")) {
      serveur.identitesLues += 1;
      const repondre = () => {
        const f = serveur.identiteForcee;
        if (f) return reponse(f.statut, f.donnees ?? {ok: false}, f.entetes || {});
        if (serveur.identiteKo) return reponse(500, {ok: false});
        return reponse(200, {ok: true, ...serveur.identiteVue});
      };
      // Retenue : la réponse est celle du moment où on la relâche.
      if (serveur.retenirIdentite) return new Promise(res => serveur.identitesRetenues.push(() => res(repondre())));
      if (serveur.identiteForcee || serveur.identiteKo) return Promise.resolve(repondre());
      // Réseau coupé ou muet : comme le faux serveur de Défi tables.
      if (serveur.mode !== "ok") return brut(url, options);
      if (serveur.retenir) return new Promise(res => serveur.retenues.push(() => res(repondre())));
      return Promise.resolve(repondre());
    }
    if (corps.lire && serveur.forcerLecture) {
      const f = serveur.forcerLecture;
      return Promise.resolve(reponse(f.statut, f.donnees ?? {ok: false}, f.entetes || {}));
    }
    // (Relecture Codex n°3) une lecture qui ne répond JAMAIS, même pas à l'annulation ;
    // des lectures retenues à part (leur réponse est celle du moment de la demande).
    if (corps.lire && serveur.lectureMuette) return new Promise(() => {});
    if (corps.lire && serveur.retenirLectures) {
      const r = brut(url, options);
      return new Promise(res => serveur.lecturesRetenues.push(() => res(r)));
    }
    return brut(url, options);
  };
  serveur.identiteForcee = null;
  serveur.identitesLues = 0;
  serveur.lectureMuette = false;
  serveur.retenirLectures = false;
  serveur.lecturesRetenues = [];
  serveur.relacherLectures = () => serveur.lecturesRetenues.splice(0).forEach(fin => fin());
  serveur.identiteVue = identite;
  return serveur;
}

// Un onglet : le client seul (comme soley-suivi-codex.test.mjs).
export function onglet({entree = {}, local, session, serveur, codeOnglet = "", geste = true, temps, beacon = () => true, canal = null} = {}) {
  temps = temps || fauxTemps();
  local = local || fauxStockage();
  session = session || fauxStockage();
  if (codeOnglet) {
    P.sauverCode(session, codeOnglet);
    if (geste === true) session.setItem(P.CLE_DERNIER_GESTE, String(temps.maintenant));
    else if (typeof geste === "string") session.setItem(P.CLE_DERNIER_GESTE, geste);
  }
  serveur = serveur || serveurSoley();
  const appels = [];
  // (Relecture Codex n°4, T6 : l'instant de chaque appel, pour relever les relances.)
  const fetch = (url, options = {}) => {
    appels.push({url, options, corps: options.body ? JSON.parse(String(options.body)) : null, instant: temps.maintenant});
    return serveur.fetch(url, options);
  };
  const balises = [];
  const document = fauxDocumentPage();
  const ecouteurs = {};
  const rendus = [];
  const fenetre = {
    MATHSGO_ENTREE: Object.assign({billet: ""}, entree),
    location: {hash: "", pathname: "/outils/club_maths/soley.html", search: "", assign(url) { fenetre.allees.push(url); }},
    allees: [],
    setTimeout: (fn, ms) => temps.setTimeout(fn, ms),
    clearTimeout: id => temps.clearTimeout(id),
    setInterval: () => 1,
    addEventListener(type, fn) { (ecouteurs[type] = ecouteurs[type] || []).push(fn); }
  };
  if (canal) fenetre.BroadcastChannel = canal;
  const client = P.creerClient({
    fenetre, document, fetch, horloge: {now: () => temps.maintenant},
    navigator: {sendBeacon(url, blob) { balises.push({url, blob}); return beacon(); }},
    stockage: () => local, stockageSession: () => session,
    rendre: {parcours: () => rendus.push("parcours"), repere: () => rendus.push("repere"), garde: () => rendus.push("garde")}
  });
  return {client, local, session, serveur, fenetre, document, balises, rendus, appels, temps,
    declencher: (type, e = {}) => (ecouteurs[type] || []).forEach(fn => fn(e)),
    envois: () => appels.filter(a => a.corps && a.corps.parcours),
    lectures: () => appels.filter(a => a.corps && a.corps.lire),
    identites: () => appels.filter(a => a.url.endsWith("/api/eleve.php") && a.corps && !("billet" in a.corps))};
}

// Le moteur et l'habillage dans une fausse fenêtre, comme dans la page ; la
// ligne de suivi #suivi-repere est dans le document.
export function page({local, session, codeOnglet = "", geste = true, entree = {billet: ""}, serveur, temps, beacon = () => true, canal = null} = {}) {
  temps = temps || fauxTemps();
  local = local || fauxStockage();
  session = session || fauxStockage();
  if (codeOnglet) {
    P.sauverCode(session, codeOnglet);
    if (geste === true) session.setItem(P.CLE_DERNIER_GESTE, String(temps.maintenant));
    else if (typeof geste === "string") session.setItem(P.CLE_DERNIER_GESTE, geste);
  }
  serveur = serveur || serveurSoley();
  const document = fauxDocumentPage();
  const ligne = fauxElement("p");
  ligne.id = "suivi-repere";
  document.body.append(ligne);
  // Les écrans du jeu (soley.html) : la carte des mondes, la liste des niveaux, le plateau.
  for (const id of ["wlist", "lvscreen", "play"]) { const e = fauxElement("div"); e.id = id; document.body.append(e); }
  const ecouteurs = {};
  const appels = [];
  const balises = [];
  const fenetre = {
    MATHSGO_ENTREE: entree, localStorage: local, sessionStorage: session, rechargee: 0, allees: [],
    location: {hash: "", pathname: "/outils/club_maths/soley.html", search: "", assign(url) { fenetre.allees.push(url); }, reload() { fenetre.rechargee += 1; }},
    setTimeout: (fn, ms) => temps.setTimeout(fn, ms),
    clearTimeout: id => temps.clearTimeout(id),
    setInterval: () => 1,
    addEventListener(type, fn) { (ecouteurs[type] = ecouteurs[type] || []).push(fn); },
    declencher(type, evenement = {}) {
      const e = {type, arrete: false, stopImmediatePropagation() { e.arrete = true; }, ...evenement};
      for (const fn of ecouteurs[type] || []) { fn(e); if (e.arrete) break; }
      return e;
    }
  };
  if (canal) fenetre.BroadcastChannel = canal;
  new Function("window", "globalThis", SOURCE_MOTEUR)(fenetre, fenetre);
  new Function("window", "globalThis", "document", SOURCE_SUIVI)(fenetre, fenetre, document);
  const fetch = (url, options = {}) => {
    appels.push({url, options, corps: options.body ? JSON.parse(String(options.body)) : null, instant: temps.maintenant});
    return serveur.fetch(url, options);
  };
  const s = fenetre.MathsGoSoleySuivi.creer({fenetre, document, fetch, horloge: {now: () => temps.maintenant},
    navigator: {sendBeacon(url, blob) { balises.push({url, blob}); return beacon(); }},
    nettoyer: save => save});
  return {s, fenetre, document, local, session, serveur, temps, appels, balises, ligne,
    attente: () => document.documentElement.classList.contains("suivi-attente"),
    envois: () => appels.filter(a => a.corps && a.corps.parcours),
    lectures: () => appels.filter(a => a.corps && a.corps.lire),
    identites: () => appels.filter(a => a.url.endsWith("/api/eleve.php") && a.corps && !("billet" in a.corps))};
}

// entree.js dans une fausse fenêtre.
export function entree({hash = "", session = fauxStockage()} = {}) {
  const html = {className: ""};
  const fenetre = {
    location: {hash, pathname: "/outils/club_maths/soley.html", search: ""},
    sessionStorage: session,
    history: {replaceState(a, b, url) { fenetre.location.hash = url.indexOf("#") >= 0 ? url.slice(url.indexOf("#")) : ""; }},
    document: {documentElement: html},
    addEventListener() {}
  };
  vm.runInNewContext(SOURCE_ENTREE, {window: fenetre});
  return {fenetre, session, html};
}

export const deuxTics = async () => { await tic(); await tic(); };


// ===================================================================== A16
export function stockagePlein({cases = false, sync = false}) {
  const reel = fauxStockage();
  const etat = {cases, sync};
  const s = {
    getItem: k => reel.getItem(k), removeItem: k => reel.removeItem(k), key: i => reel.key(i), get length() { return reel.length; },
    setItem(k, v) {
      if (etat.cases && k.startsWith(P.CLE_STOCKAGE + ":")) throw new Error("QuotaExceededError");
      if (etat.sync && k.startsWith(P.CLE_SYNC + ":")) throw new Error("QuotaExceededError");
      reel.setItem(k, v);
    },
    reel, etat
  };
  return s;
}


// Relecture Codex n°4 (R6) : un faux BroadcastChannel, partagé par les onglets
// qui reçoivent la MÊME classe (un « navigateur ») ; les messages arrivent
// plus tard (microtâche), comme dans le vrai.
export function canalCommun() {
  const abonnes = new Set();
  return class FauxCanal {
    constructor(nom) { this.nom = String(nom); this.onmessage = null; this.ecouteurs = []; abonnes.add(this); }
    postMessage(donnees) {
      const copie = JSON.parse(JSON.stringify(donnees));
      for (const a of abonnes) {
        if (a === this || a.nom !== this.nom) continue;
        queueMicrotask(() => {
          if (!abonnes.has(a)) return;
          if (typeof a.onmessage === "function") a.onmessage({data: copie});
          a.ecouteurs.forEach(fn => fn({data: copie}));
        });
      }
    }
    addEventListener(type, fn) { if (type === "message") this.ecouteurs.push(fn); }
    close() { abonnes.delete(this); }
  };
}
