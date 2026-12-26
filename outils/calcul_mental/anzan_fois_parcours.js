// Anzan × ÷ — le parcours de l'élève (lot 1, 26/12/2026).
//
// Ce qui est gardé, et rien d'autre : les réglages, les séances (jour,
// réglages, calculs faits, score — jamais les calculs ni l'heure) et la plus
// haute étape réussie de chaque opération. Le format est déjà celui que le
// serveur de suivi sait garder (des entiers, des dates, des mots d'une liste
// fermée), et la fusion suit le MODÈLE COMMUN des applis suivies (AGENTS.md) :
// un identifiant et un ordre par séance, l'union par identifiant, le même
// résultat dans les deux sens. Le branchement au serveur est un lot à part ;
// pour l'instant, ce parcours ne vit que sur l'appareil du visiteur.
(function initAnzanFoisParcours(root, factory) {
  const api = factory(typeof module === "object" && module.exports ? require("./anzan_fois_core.js") : root.MATHSGO_ANZAN_FOIS_CORE);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MathsGoAnzanFoisParcours = api;
})(typeof globalThis !== "undefined" ? globalThis : this, CORE => {
  "use strict";

  const VERSION = 1;
  const CLE = "mathsgo-anzan-fois-parcours_v1";
  const SEANCES_MAX = 500;
  const ID_MAX = 999999999;
  const ORDRE_MAX = 1000000;
  const COMPTE_MAX = 1000000;
  const MODES = Object.freeze(["libre", "grade", "entrainement"]);
  // [jour, mode, opération, a, b, étape ou limite de temps, calculs prévus, faits, justes, identifiant, ordre]
  const CHAMPS = Object.freeze(["jour", "mode", "operation", "a", "b", "valeur", "calculs", "faits", "score", "id", "ordre"]);
  const [JOUR, MODE, OPERATION, , , VALEUR, CALCULS, FAITS, SCORE, ID, ORDRE] = CHAMPS.map((_, i) => i);

  const estEntier = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  function dateValide(v) {
    const m = typeof v === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!m || m[1] < "2000") return false;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.toISOString().slice(0, 10) === v;
  }
  function jourLocal(maintenant = new Date()) {
    const d = new Date(maintenant);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  const creer = () => ({version: VERSION, epoque: 0, reglages: {}, seances: {}});
  const operationDe = numero => (CORE.etape(numero) ? CORE.etape(numero).operation : null);

  // Une séance propre, ou null.
  function normaliserSeance(brut) {
    if (!Array.isArray(brut) || brut.length !== CHAMPS.length) return null;
    const s = brut.slice();
    if (!dateValide(s[JOUR]) || !MODES.includes(s[MODE]) || !CORE.OPERATIONS.includes(s[OPERATION])) return null;
    if (!estEntier(s[ID], 1, ID_MAX) || !estEntier(s[ORDRE], 1, ORDRE_MAX)) return null;
    if (s[MODE] === "libre") {
      const r = CORE.normaliser(s[OPERATION], {a: s[3], b: s[4], calculs: s[CALCULS], limite: s[VALEUR]});
      if (r.a !== s[3] || r.b !== s[4] || r.calculs !== s[CALCULS] || r.limite !== s[VALEUR]) return null;
    } else {
      const e = CORE.etape(s[VALEUR]);
      if (!e || e.operation !== s[OPERATION] || s[3] !== 0 || s[4] !== 0) return null;
      if (s[CALCULS] !== (s[MODE] === "grade" ? e.calculs : CORE.ENTRAINEMENT_CALCULS)) return null;
    }
    if (!estEntier(s[FAITS], 1, s[CALCULS]) || !estEntier(s[SCORE], 0, s[FAITS])) return null;
    return s;
  }

  const avant = (x, y) => (x[ORDRE] - y[ORDRE]) || (x[ID] - y[ID]);
  function plusAvancee(x, y) {
    if (x[FAITS] !== y[FAITS]) return y[FAITS] > x[FAITS] ? y : x;
    if (x[SCORE] !== y[SCORE]) return y[SCORE] > x[SCORE] ? y : x;
    if (x[ORDRE] !== y[ORDRE]) return y[ORDRE] < x[ORDRE] ? y : x;
    return JSON.stringify(y) > JSON.stringify(x) ? y : x;
  }
  const listes = p => Object.keys(p.seances).map(Number).sort((x, y) => x - y).map(n => p.seances[String(n)]);

  // Range les séances : une par identifiant, dans l'ordre, les 500 dernières,
  // aux places 1, 2, 3… Les étapes réussies sont comptées AVANT cette borne.
  function ranger(p, seances) {
    const parId = new Map();
    seances.forEach(s => parId.set(s[ID], parId.has(s[ID]) ? plusAvancee(parId.get(s[ID]), s) : s));
    const triees = [...parId.values()].sort(avant);
    triees.forEach(s => {
      if (s[MODE] === "grade" && CORE.verdict(s[VALEUR], s[FAITS], s[SCORE]) === "reussi" && s[VALEUR] > (p[s[OPERATION]] || 0)) p[s[OPERATION]] = s[VALEUR];
    });
    p.seances = {};
    triees.slice(-SEANCES_MAX).forEach((s, i) => { p.seances[String(i + 1)] = s.slice(); });
    return p;
  }

  function normaliserReglages(brut) {
    const r = {};
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) return r;
    if (CORE.OPERATIONS.includes(brut.operation)) r.operation = brut.operation;
    CORE.OPERATIONS.forEach(o => { if (brut[o] && typeof brut[o] === "object") r[o] = CORE.normaliser(o, brut[o]); });
    if (Object.keys(r).length && estEntier(brut.rang, 1, COMPTE_MAX)) r.rang = brut.rang;
    return r;
  }

  function normaliser(brut) {
    const p = creer();
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) return p;
    if (estEntier(brut.epoque, 0, COMPTE_MAX)) p.epoque = brut.epoque;
    p.reglages = normaliserReglages(brut.reglages);
    // La plus haute étape réussie, absente tant qu'il n'y en a pas.
    CORE.OPERATIONS.forEach(o => { if (operationDe(brut[o]) === o) p[o] = brut[o]; });
    const seances = brut.seances && typeof brut.seances === "object" ? Object.values(brut.seances) : [];
    return ranger(p, seances.map(normaliserSeance).filter(Boolean));
  }

  // Deux copies du même parcours (deux appareils). Une époque plus haute (le
  // professeur a remis à zéro) efface l'autre.
  function fusionner(premier, second) {
    const x = normaliser(premier);
    const y = normaliser(second);
    if (x.epoque !== y.epoque) return x.epoque > y.epoque ? x : y;
    const f = creer();
    f.epoque = x.epoque;
    CORE.OPERATIONS.forEach(o => { const m = Math.max(x[o] || 0, y[o] || 0); if (m) f[o] = m; });
    const rx = x.reglages.rang || 0;
    const ry = y.reglages.rang || 0;
    const tx = JSON.stringify(x.reglages);
    const ty = JSON.stringify(y.reglages);
    f.reglages = JSON.parse(rx !== ry ? (ry > rx ? ty : tx) : (ty > tx ? ty : tx));
    return normaliser(ranger(f, listes(x).concat(listes(y))));
  }

  function idLibre(parcours, tirage) {
    const pris = new Set(listes(normaliser(parcours)).map(s => s[ID]));
    let id = estEntier(tirage, 1, ID_MAX) ? tirage : 1 + Math.floor(Math.random() * ID_MAX);
    while (pris.has(id)) id = id >= ID_MAX ? 1 : id + 1;
    return id;
  }

  // Note une séance (à chaque calcul validé) : la même, retrouvée par son
  // identifiant, avance et garde son jour et son ordre. `seance` : {id, mode,
  // operation, reglages | etape, faits, score}. Rend un parcours neuf.
  function noterSeance(parcours, seance, jour = jourLocal()) {
    const p = normaliser(parcours);
    const seances = listes(p);
    const deja = seances.find(s => s[ID] === seance.id);
    let ordre = deja ? deja[ORDRE] : seances.reduce((m, s) => Math.max(m, s[ORDRE]), 0) + 1;
    if (ordre > ORDRE_MAX) {
      seances.sort(avant).forEach((s, i) => { s[ORDRE] = i + 1; });
      ordre = seances.length + 1;
    }
    const libre = seance.mode === "libre";
    const r = seance.reglages || {};
    const e = libre ? null : CORE.etape(seance.etape);
    const neuve = normaliserSeance([
      deja ? deja[JOUR] : jour, seance.mode, seance.operation,
      libre ? r.a : 0, libre ? r.b : 0, libre ? r.limite : seance.etape,
      libre ? r.calculs : (seance.mode === "grade" ? e && e.calculs : CORE.ENTRAINEMENT_CALCULS),
      seance.faits, seance.score, seance.id, ordre
    ]);
    if (!neuve) return p;
    return ranger(p, seances.filter(s => s[ID] !== seance.id).concat([neuve]));
  }

  function sauverReglages(parcours, reglages) {
    const p = normaliser(parcours);
    const rang = Math.min(COMPTE_MAX, (p.reglages.rang || 0) + 1);
    p.reglages = normaliserReglages({...reglages, rang});
    return p;
  }

  // La plus haute étape réussie d'une opération (0 : aucune).
  const acquis = (parcours, operation) => normaliser(parcours)[operation] || 0;

  // Les séances, la plus récente d'abord, prêtes à dessiner.
  function historique(parcours) {
    return listes(normaliser(parcours)).sort(avant).reverse().map(s => ({
      jour: s[JOUR], mode: s[MODE], operation: s[OPERATION],
      reglages: s[MODE] === "libre" ? {a: s[3], b: s[4], calculs: s[CALCULS], limite: s[VALEUR]} : null,
      etape: s[MODE] === "libre" ? 0 : s[VALEUR],
      calculs: s[CALCULS], faits: s[FAITS], score: s[SCORE],
      // Une feuille des dan ne se finit presque jamais : ce n'est pas « arrêtée ».
      arretee: s[FAITS] < s[CALCULS] && !(s[MODE] === "grade")
    }));
  }
  function bilan(parcours) {
    const h = historique(parcours);
    return {seances: h.length, calculs: h.reduce((n, s) => n + s.faits, 0), jours: new Set(h.map(s => s.jour)).size};
  }

  // La case de l'appareil. Une case illisible ne casse rien.
  function lire(stockage) {
    try { return normaliser(JSON.parse(stockage.getItem(CLE) || "null")); } catch (_) { return creer(); }
  }
  function ecrire(stockage, parcours) {
    try { stockage.setItem(CLE, JSON.stringify(normaliser(parcours))); return true; } catch (_) { return false; }
  }
  // Effacer l'historique efface aussi les grades, pas les réglages.
  function effacer(parcours) {
    const p = creer();
    p.reglages = normaliser(parcours).reglages;
    return p;
  }

  return Object.freeze({VERSION, CLE, CHAMPS, SEANCES_MAX, ORDRE_MAX, ID_MAX, creer, normaliser, fusionner, idLibre, noterSeance, sauverReglages, acquis, historique, bilan, lire, ecrire, effacer, jourLocal});
});
