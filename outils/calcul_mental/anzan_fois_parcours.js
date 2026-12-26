// Anzan × ÷ — le parcours de l'élève (lots 1 et 2, 26/12/2026).
//
// Ce qui est gardé, et rien d'autre : les réglages, les séances (jour,
// réglages, calculs faits, score — jamais les calculs ni l'heure) et la plus
// haute étape réussie de chaque opération. La fusion suit le MODÈLE COMMUN des
// applis suivies (AGENTS.md) : un identifiant et un ordre par séance, l'union
// par identifiant, le même résultat dans les deux sens.
//
// Ce fichier vit seul : la page, Mon espace et Ma classe le chargent (le
// serveur en a une copie octet pour octet, _serveur/public/prof/). Les étapes y
// sont donc recopiées en court ; tests/anzan-fois-suivi.test.mjs les compare au
// moteur (anzan_fois_core.js). Le client du serveur est celui d'Anzan
// (flash_anzan_parcours.js), sans ses anciennes versions.
(function initAnzanFoisParcours(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MathsGoAnzanFoisParcours = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const VERSION = 1;
  const APPLI = "anzan-fois";
  const SUIVI_URL = "https://suivi.mathsgo.re";
  // « anzanfois », sans tiret : le ménage d'Anzan (flash_anzan_suivi.js) retire
  // les mémoires « mathsgo-anzan-… » d'un élève parti ; celles-ci ont le leur.
  const PREFIXE_MEMOIRE = "mathsgo-anzanfois-";
  const CLE_STOCKAGE = "mathsgo-anzanfois-parcours_v1";
  const CLE_STOCKAGE_PREMIERE = "mathsgo-anzan-fois-parcours_v1"; // quelques heures, le 26/12/2026
  const CLE_SYNC = "mathsgo-anzanfois-sync";
  const CLE_SEL = "mathsgo-anzanfois-sel";
  const CLE_CODE = "mathsgo-suivi-code";
  const CLE_IDENTITE = "mathsgo-suivi-identite";
  const CLE_DERNIER_GESTE = "mathsgo-suivi-dernier-geste";
  const SEANCES_MAX = 500;
  const ID_MAX = 999999;
  const ORDRE_MAX = 1000000;
  const COMPTE_MAX = 1000000;

  // -------------------------------------------------------------- les étapes
  const OPERATIONS = Object.freeze(["fois", "divise"]);
  const MODES = Object.freeze(["libre", "grade", "entrainement"]);
  const CALCULS = Object.freeze([5, 10, 20]);
  const LIMITES = Object.freeze([0, 5, 10, 15, 20, 30, 45, 60]);
  const DEFAUTS = Object.freeze({a: 2, b: 1, calculs: 10, limite: 0});
  const CHIFFRES_MAX = 4;
  const ENTRAINEMENT_CALCULS = 5;
  const NOMS_KYU = Object.freeze(["10e kyu", "9e kyu", "8e kyu", "7e kyu", "6e kyu", "5e kyu", "4e kyu", "pré-3e kyu", "3e kyu", "pré-2e kyu", "2e kyu", "pré-1er kyu", "1er kyu"]);
  const NB_KYU = NOMS_KYU.length;
  const NB_GRADES = 23; // par opération : 1 à 23 les multiplications, 24 à 46 les divisions
  // Combien d'étapes dans chaque grade. Leur numéro : grade × 100 + 10, 20, 30…
  const NB_ETAPES = Object.freeze([3, 2, 2, 3, 3, 2, 2, 4, 3, 5, 4, 4, 5, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]);
  const FEUILLE_JUSTES = Object.freeze([20, 24, 28, 32, 36, 40, 44, 48, 52, 58]);
  const CHAMPS = Object.freeze(["jour", "mode", "operation", "a", "b", "valeur", "calculs", "faits", "score", "id", "ordre"]);
  const [JOUR, MODE, OPERATION, A, B, VALEUR, CALCULS_PREVUS, FAITS, SCORE, ID, ORDRE] = CHAMPS.map((_, i) => i);
  const SEANCE_CHAMPS = CHAMPS;
  const CLES_SERVEUR = Object.freeze(["version", "epoque", "reglages", "rang", "operation", "fois", "divise", "a", "b", "calculs", "limite", "seances"]);
  const MOTS_SERVEUR = Object.freeze(["fois", "divise", "libre", "grade", "entrainement"]);
  const MOTIF_SEANCES_PHP = "/^[1-9]\\d{0,3}$/";

  const estEntier = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const entier = (v, min, max, defaut) => (estEntier(v, min, max) ? v : defaut);
  const cloner = valeur => JSON.parse(JSON.stringify(valeur));

  const gradeValide = n => estEntier(n, 1, 2 * NB_GRADES);
  const operationDuGrade = n => (n > NB_GRADES ? "divise" : "fois");
  const rangDuGrade = n => (n > NB_GRADES ? n - NB_GRADES : n);
  // Une étape d'après son numéro, ou null : {numero, grade, operation, rang, sur, feuille, calculs, seuil}.
  function etape(numero) {
    if (!Number.isInteger(numero) || numero % 10) return null;
    const grade = Math.floor(numero / 100);
    const rang = (numero % 100) / 10;
    if (!gradeValide(grade)) return null;
    const sur = NB_ETAPES[rangDuGrade(grade) - 1];
    if (rang < 1 || rang > sur) return null;
    const dan = rangDuGrade(grade) - NB_KYU;
    const feuille = dan > 0 && rang === sur;
    return {numero, grade, operation: operationDuGrade(grade), rang, sur, feuille, calculs: feuille ? 60 : 10, seuil: feuille ? FEUILLE_JUSTES[dan - 1] : 8};
  }
  function nomGrade(n) {
    if (!gradeValide(n)) return "";
    const r = rangDuGrade(n);
    const dan = r - NB_KYU;
    return (dan > 0 ? (dan === 1 ? "1er dan" : `${dan}e dan`) : NOMS_KYU[r - 1]).replace(" ", "\u00a0");
  }
  const signe = operation => (operation === "divise" ? "÷" : "×");
  const passageValable = (e, faits, score) => Boolean(e) && score >= e.seuil && (e.feuille || faits >= e.calculs);

  // ------------------------------------------------------------------ le jour
  function dateOuNull(v) {
    const m = typeof v === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!m || m[1] < "2000") return null;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.toISOString().slice(0, 10) === v ? v : null;
  }
  function jourLocal(instant) {
    const d = instant === undefined ? new Date() : new Date(instant);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  // ----------------------------------------------------------------- le format
  const creer = () => ({version: VERSION, epoque: 0, reglages: {}, seances: {}});

  function normaliserReglagesDe(brut) {
    const r = brut && typeof brut === "object" ? brut : {};
    return {
      a: entier(r.a, 1, CHIFFRES_MAX, DEFAUTS.a), b: entier(r.b, 1, CHIFFRES_MAX, DEFAUTS.b),
      calculs: CALCULS.includes(r.calculs) ? r.calculs : DEFAUTS.calculs, limite: LIMITES.includes(r.limite) ? r.limite : DEFAUTS.limite
    };
  }
  function normaliserReglages(brut) {
    const r = {};
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) return r;
    if (OPERATIONS.includes(brut.operation)) r.operation = brut.operation;
    OPERATIONS.forEach(o => { if (brut[o] && typeof brut[o] === "object") r[o] = normaliserReglagesDe(brut[o]); });
    if (Object.keys(r).length && estEntier(brut.rang, 1, COMPTE_MAX)) r.rang = brut.rang;
    return r;
  }

  // Une séance propre (une liste de CHAMPS), ou null : rien n'est réparé.
  function normaliserSeance(brut) {
    if (!Array.isArray(brut) || brut.length !== CHAMPS.length) return null;
    const s = brut.slice();
    if (!dateOuNull(s[JOUR]) || !MODES.includes(s[MODE]) || !OPERATIONS.includes(s[OPERATION])) return null;
    // La toute première version (quelques heures, le 26/12/2026) tirait jusqu'à
    // 999 999 999 : ramené sous la borne du serveur, toujours au même nombre (I1).
    if (estEntier(s[ID], ID_MAX + 1, 999999999)) s[ID] = 1 + (s[ID] - 1) % ID_MAX;
    if (!estEntier(s[ID], 1, ID_MAX) || !estEntier(s[ORDRE], 1, ORDRE_MAX)) return null;
    if (s[MODE] === "libre") {
      if (!estEntier(s[A], 1, CHIFFRES_MAX) || !estEntier(s[B], 1, CHIFFRES_MAX) || !LIMITES.includes(s[VALEUR]) || !CALCULS.includes(s[CALCULS_PREVUS])) return null;
    } else {
      const e = etape(s[VALEUR]);
      if (!e || e.operation !== s[OPERATION] || s[A] !== 0 || s[B] !== 0) return null;
      if (s[CALCULS_PREVUS] !== (s[MODE] === "grade" ? e.calculs : ENTRAINEMENT_CALCULS)) return null;
    }
    if (!estEntier(s[FAITS], 1, s[CALCULS_PREVUS]) || !estEntier(s[SCORE], 0, s[FAITS])) return null;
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

  // Deux appareils hors ligne ont pu tirer le même identifiant pour deux
  // séances différentes (I3) : ce qu'elles SONT les distingue, et la seconde
  // reçoit un autre identifiant, toujours le même quel que soit l'appareil.
  const empreinteSeance = s => JSON.stringify(s.filter((_, i) => i !== FAITS && i !== SCORE && i !== ID && i !== ORDRE));
  function autreId(texte) {
    let h = 2166136261;
    for (let i = 0; i < texte.length; i += 1) h = Math.imul(h ^ texte.charCodeAt(i), 16777619) >>> 0;
    return 1 + h % ID_MAX;
  }
  function uneParSeance(seances) {
    const parId = new Map();
    seances.map(s => [s, empreinteSeance(s)]).sort((x, y) => (x[0][ID] - y[0][ID]) || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0)).forEach(([s, texte]) => {
      let id = s[ID];
      for (let saut = 0; parId.has(id) && parId.get(id).texte !== texte; saut += 1) id = autreId(`${s[ID]}:${saut}:${texte}`);
      const deja = parId.get(id);
      const garde = deja ? plusAvancee(deja.seance, s).slice() : s.slice();
      garde[ID] = id;
      parId.set(id, {texte, seance: garde});
    });
    return [...parId.values()].map(x => x.seance);
  }
  // Les 500 gardées : une séance reste si elle est récente par son ORDRE ou par
  // son JOUR (I4). L'ordre seul jetait la séance du jour d'un appareil qui ne
  // connaissait pas les autres ; le jour seul croirait une horloge fausse.
  function lesPlusRecentes(triees) {
    if (triees.length <= SEANCES_MAX) return triees;
    const rang = new Map(triees.map((s, i) => [s, i]));
    [...triees].sort((x, y) => (x[JOUR] < y[JOUR] ? -1 : x[JOUR] > y[JOUR] ? 1 : avant(x, y))).forEach((s, i) => { if (i > rang.get(s)) rang.set(s, i); });
    const gardees = new Set([...triees].sort((x, y) => (rang.get(y) - rang.get(x)) || avant(y, x)).slice(0, SEANCES_MAX));
    return triees.filter(s => gardees.has(s));
  }

  // Range les séances : une par identifiant, dans l'ordre, les 500 dernières,
  // aux places 1, 2, 3… Les étapes réussies sont comptées AVANT cette borne.
  function ranger(p, seances) {
    const triees = uneParSeance(seances).sort(avant);
    triees.forEach(s => {
      if (s[MODE] === "grade" && passageValable(etape(s[VALEUR]), s[FAITS], s[SCORE]) && s[VALEUR] > (p[s[OPERATION]] || 0)) p[s[OPERATION]] = s[VALEUR];
    });
    p.seances = {};
    lesPlusRecentes(triees).forEach((s, i) => { p.seances[String(i + 1)] = s.slice(); });
    return p;
  }

  // Une copie dont la liste des séances est illisible ne vaut rien, son époque
  // non plus : elle ne doit pas l'emporter sur une copie saine (I6). Sans la clé
  // « seances », c'est la remise à zéro du serveur : valable.
  const abime = brut => brut.seances !== undefined && (brut.seances === null || typeof brut.seances !== "object");
  function normaliser(brut) {
    const p = creer();
    if (!brut || typeof brut !== "object" || Array.isArray(brut) || abime(brut)) return p;
    p.epoque = entier(brut.epoque, 0, COMPTE_MAX, 0);
    p.reglages = normaliserReglages(brut.reglages);
    // La plus haute étape réussie, absente tant qu'il n'y en a pas.
    OPERATIONS.forEach(o => { const e = etape(brut[o]); if (e && e.operation === o) p[o] = brut[o]; });
    const seances = brut.seances && typeof brut.seances === "object" ? Object.values(brut.seances) : [];
    return ranger(p, seances.map(normaliserSeance).filter(Boolean));
  }
  function estVide(parcours) {
    const p = normaliser(parcours);
    return !Object.keys(p.seances).length && !Object.keys(p.reglages).length && !p.fois && !p.divise;
  }

  // Deux copies du même parcours (deux appareils). Une époque plus haute (le
  // professeur a remis à zéro ou restauré) l'emporte en bloc.
  function fusionner(premier, second) {
    const x = normaliser(premier);
    const y = normaliser(second);
    if (x.epoque !== y.epoque) return x.epoque > y.epoque ? x : y;
    const f = creer();
    f.epoque = x.epoque;
    OPERATIONS.forEach(o => { const m = Math.max(x[o] || 0, y[o] || 0); if (m) f[o] = m; });
    const rx = x.reglages.rang || 0;
    const ry = y.reglages.rang || 0;
    const tx = JSON.stringify(x.reglages);
    const ty = JSON.stringify(y.reglages);
    f.reglages = JSON.parse(rx !== ry ? (ry > rx ? ty : tx) : (ty > tx ? ty : tx));
    return normaliser(ranger(f, listes(x).concat(listes(y))));
  }

  // --------------------------------------------------- les gestes de l'appli
  function idLibre(parcours, tirage) {
    const pris = new Set(listes(normaliser(parcours)).map(s => s[ID]));
    let id = estEntier(tirage, 1, ID_MAX) ? tirage : 1 + Math.floor(Math.random() * ID_MAX);
    while (pris.has(id)) id = id >= ID_MAX ? 1 : id + 1;
    return id;
  }

  // Note une séance (à chaque calcul validé) : la même, retrouvée par son
  // identifiant, avance et garde son jour et son ordre. `seance` : {id, mode,
  // operation, reglages | etape, faits, score} ; `jourPremier` et `ordre`,
  // gardés par la page depuis la première note, la remettent à sa place si une
  // fusion l'a fait sortir des 500. Rend un parcours neuf.
  function noterSeance(parcours, seance, jour) {
    const p = normaliser(parcours);
    const seances = listes(p);
    const libre = seance.mode === "libre";
    const deja = seances.find(s => s[ID] === seance.id && s[MODE] === seance.mode && s[OPERATION] === seance.operation && (libre || s[VALEUR] === seance.etape));
    let ordre = deja ? deja[ORDRE] : estEntier(seance.ordre, 1, ORDRE_MAX) ? seance.ordre : seances.reduce((m, s) => Math.max(m, s[ORDRE]), 0) + 1;
    if (ordre > ORDRE_MAX) {
      seances.sort(avant).forEach((s, i) => { s[ORDRE] = i + 1; });
      ordre = seances.length + 1;
    }
    const r = seance.reglages || {};
    const e = libre ? null : etape(seance.etape);
    const neuve = normaliserSeance([
      deja ? deja[JOUR] : dateOuNull(seance.jourPremier) || dateOuNull(jour) || jourLocal(), seance.mode, seance.operation,
      libre ? r.a : 0, libre ? r.b : 0, libre ? r.limite : seance.etape,
      libre ? r.calculs : (seance.mode === "grade" ? e && e.calculs : ENTRAINEMENT_CALCULS),
      seance.faits, seance.score, seance.id, ordre
    ]);
    if (!neuve) return p;
    return ranger(p, seances.concat([neuve]));
  }
  // La place d'une séance (son jour, son ordre), ou null.
  function placeDeId(parcours, id) {
    const s = listes(normaliser(parcours)).find(x => x[ID] === id);
    return s ? {jourPremier: s[JOUR], ordre: s[ORDRE]} : null;
  }

  function sauverReglages(parcours, reglages) {
    const p = normaliser(parcours);
    const rang = Math.min(COMPTE_MAX, (p.reglages.rang || 0) + 1);
    p.reglages = normaliserReglages({...reglages, rang});
    return p;
  }
  const pourServeur = parcours => normaliser(parcours);

  // ------------------------------------------------------- ce qu'on en lit
  // La plus haute étape réussie d'une opération (0 : aucune).
  const acquis = (parcours, operation) => normaliser(parcours)[operation] || 0;

  // Les séances, la plus récente d'abord, prêtes à dessiner.
  function historique(parcours) {
    return listes(normaliser(parcours)).sort(avant).reverse().map(s => {
      const e = s[MODE] === "libre" ? null : etape(s[VALEUR]);
      const vue = {
        id: s[ID], jour: s[JOUR], mode: s[MODE], operation: s[OPERATION],
        reglages: e ? null : {a: s[A], b: s[B], calculs: s[CALCULS_PREVUS], limite: s[VALEUR]},
        etape: e ? e.numero : 0, grade: e ? e.grade : 0,
        calculs: s[CALCULS_PREVUS], faits: s[FAITS], score: s[SCORE],
        // Une feuille des dan ne se finit presque jamais : ce n'est pas « arrêtée ».
        feuille: Boolean(e && e.feuille && s[MODE] === "grade"),
        arretee: s[FAITS] < s[CALCULS_PREVUS] && !(e && e.feuille && s[MODE] === "grade")
      };
      if (s[MODE] === "grade") vue.reussi = passageValable(e, s[FAITS], s[SCORE]);
      return vue;
    });
  }

  // Le compte : les calculs, les jours, le premier et le dernier jour.
  function resume(parcours) {
    const h = historique(parcours);
    const jours = h.map(s => s.jour).sort();
    return {
      calculs: h.reduce((n, s) => n + s.faits, 0), justes: h.reduce((n, s) => n + s.score, 0),
      jours: new Set(h.map(s => s.jour)).size, seances: h.length,
      premier: jours[0] || null, dernier: jours[jours.length - 1] || null
    };
  }
  function texteResume(r) {
    return r.calculs ? `${r.calculs} calcul${r.calculs > 1 ? "s" : ""} · ${r.jours} jour${r.jours > 1 ? "s" : ""} d’entraînement` : "";
  }

  // Le plus haut grade GAGNÉ (sa dernière étape réussie), 0 : aucun.
  function gradeReussi(parcours, operation) {
    const e = etape(acquis(parcours, operation));
    if (!e) return 0;
    return e.rang === e.sur ? e.grade : (rangDuGrade(e.grade) > 1 ? e.grade - 1 : 0);
  }
  // « 8e kyu · étape 2 sur 4 » : ce qui est à tenter ; rien avant la première
  // étape réussie, rien quand tout est gagné.
  function texteEnCours(parcours, operation) {
    const e = etape(acquis(parcours, operation));
    if (!e) return "";
    const suivante = e.rang < e.sur ? etape(e.numero + 10) : (rangDuGrade(e.grade) < NB_GRADES ? etape((e.grade + 1) * 100 + 10) : null);
    return suivante ? `${nomGrade(suivante.grade)} · étape ${suivante.rang} sur ${suivante.sur}` : "";
  }

  // Ce que « Ma classe » montre : la même forme que le moteur d'Anzan, une
  // entrée par opération.
  function resumeProf(parcours) {
    const r = resume(parcours);
    const parMode = {};
    OPERATIONS.forEach(o => { parMode[o] = {grade: gradeReussi(parcours, o), enCours: texteEnCours(parcours, o), etape: acquis(parcours, o)}; });
    const phrases = OPERATIONS.map(o => {
      const m = parMode[o];
      const morceaux = [m.grade ? `${nomGrade(m.grade)} réussi` : "", m.enCours ? `${m.enCours} en cours` : ""].filter(Boolean);
      return morceaux.length ? `${signe(o)} ${morceaux.join(", ")}` : "";
    }).filter(Boolean);
    return {...r, texte: texteResume(r), dernieres: historique(parcours).slice(0, 10), commence: r.calculs > 0, parMode, texteGrade: phrases.length ? `🥋 ${phrases.join(" — ")}` : ""};
  }

  // « 🥋 × 8e kyu », « Étape 2 sur 4 · réussie » ; null pour une séance libre.
  function libelleGrade(s) {
    const e = s && s.mode !== "libre" ? etape(s.etape) : null;
    if (!e) return null;
    const nom = `${signe(e.operation)} ${nomGrade(e.grade)}`;
    if (s.mode === "entrainement") return {mode: `🎯 ${nom}`, details: `Entraînement · étape ${e.rang} sur ${e.sur}`};
    const verdict = passageValable(e, s.faits, s.score) ? "réussie" : !e.feuille && s.faits < e.calculs ? "arrêtée" : s.score >= e.seuil - (e.feuille ? 4 : 2) ? "presque" : "pas encore";
    return {mode: `🥋 ${nom}`, details: `Étape ${e.rang} sur ${e.sur} · ${verdict}`};
  }
  // Une séance libre : « 2 chiffres × 1 chiffre · 10 s par calcul ».
  function texteReglages(s) {
    const c = n => `${n}\u00a0chiffre${n > 1 ? "s" : ""}`;
    const r = s.reglages;
    if (!r) return "";
    return `${s.operation === "divise" ? `résultat à ${c(r.a)}\u00a0· diviseur à ${c(r.b)}` : `${c(r.a)} × ${c(r.b)}`}${r.limite ? `\u00a0· ${r.limite}\u00a0s par calcul` : ""}`;
  }

  function resumeTuile(parcours) {
    const texte = texteResume(resume(parcours));
    return {texte, vide: !texte};
  }

  // Pour « La classe » et la fiche d'un élève : la même forme de réponse que
  // les autres moteurs (defi_tables_mon_parcours.js, resumeSuivi).
  function jourPlus(jour, nombre) {
    const d = new Date(`${jour}T12:00:00`);
    if (Number.isNaN(d.getTime())) return jour;
    d.setDate(d.getDate() + nombre);
    return jourLocal(d);
  }

  function lundiDu(jour) {
    const d = new Date(`${jour}T12:00:00`);
    if (Number.isNaN(d.getTime())) return jour;
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return jourLocal(d);
  }

  function resumeSuivi(parcours, options) {
    const o = typeof options === "string" ? {aujourdhui: options} : (options || {});
    const aujourdhui = dateOuNull(o.aujourdhui) || jourLocal();
    const lundi = lundiDu(aujourdhui);
    const debut = jourPlus(lundi, -21);
    const toutes = historique(parcours).reverse();
    const faites = toutes.filter(s => s.jour <= aujourdhui).sort((x, y) => (x.jour < y.jour ? -1 : x.jour > y.jour ? 1 : 0));
    const jours = [];
    faites.filter(s => s.jour >= debut).forEach(s => {
      const e = etape(s.etape);
      const ligne = {mode: s.mode === "libre" ? s.operation : s.mode, calculs: s.faits, justes: s.score, prevus: s.calculs, grade: s.grade,
        reussi: s.mode === "grade" ? (s.reussi ? 1 : 0) : null};
      if (e) { ligne.etape = e.rang; ligne.sur = e.sur; }
      const dernier = jours[jours.length - 1];
      if (dernier && dernier.jour === s.jour) dernier.lignes.push(ligne);
      else jours.push({jour: s.jour, lignes: [ligne]});
    });
    // Un grade est gagné par le passage réussi de sa DERNIÈRE étape.
    const gagnes = faites.filter(s => s.reussi && s.jour >= lundi && etape(s.etape).rang === etape(s.etape).sur).map(s => s.grade);
    const feliciter = OPERATIONS.map(op => Math.max(0, ...gagnes.filter(n => operationDuGrade(n) === op))).filter(Boolean).map(grade => ({type: "grade", grade}));
    const dates = toutes.map(s => s.jour).sort();
    return {
      appli: APPLI, aujourdhui, debut,
      connuDepuis: toutes.length >= SEANCES_MAX ? dates[0] : null,
      dernier: faites.length ? faites[faites.length - 1].jour : null,
      jours, aider: [], feliciter
    };
  }

  // ------------------------------------------------------------- empreintes
  //
  // Le même rangement que Défi tables (lot 8) et Coffres : la clé d'une case à code porte
  // l'EMPREINTE du code, pas le code — SHA-256 répété ITERATIONS_EMPREINTE fois
  // de « sel:code », tronqué à 16 caractères, le sel étant tiré une fois par
  // appareil. Qui lit le stockage d'une tablette n'en tire aucun code.

  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const ITERATIONS_EMPREINTE = 10000;
  const LONGUEUR_EMPREINTE = 16;
  const memoEmpreintes = new Map();

  function octetsUtf8(texte) {
    const chaine = String(texte);
    const octets = [];
    for (let i = 0; i < chaine.length; i += 1) {
      let point = chaine.charCodeAt(i);
      if (point >= 0xd800 && point <= 0xdbff && i + 1 < chaine.length) {
        const suivant = chaine.charCodeAt(i + 1);
        if (suivant >= 0xdc00 && suivant <= 0xdfff) {
          point = 0x10000 + ((point - 0xd800) << 10) + (suivant - 0xdc00);
          i += 1;
        }
      }
      if (point < 0x80) octets.push(point);
      else if (point < 0x800) octets.push(0xc0 | (point >> 6), 0x80 | (point & 63));
      else if (point < 0x10000) octets.push(0xe0 | (point >> 12), 0x80 | ((point >> 6) & 63), 0x80 | (point & 63));
      else octets.push(0xf0 | (point >> 18), 0x80 | ((point >> 12) & 63), 0x80 | ((point >> 6) & 63), 0x80 | (point & 63));
    }
    return octets;
  }

  function sha256Octets(source) {
    const octets = source.slice();
    const longueurBits = octets.length * 8;
    octets.push(0x80);
    while (octets.length % 64 !== 56) octets.push(0);
    for (let i = 7; i >= 0; i -= 1) octets.push(Math.floor(longueurBits / Math.pow(2, i * 8)) & 255);
    const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const w = new Array(64);
    for (let debut = 0; debut < octets.length; debut += 64) {
      for (let t = 0; t < 16; t += 1) {
        const o = debut + t * 4;
        w[t] = ((octets[o] << 24) | (octets[o + 1] << 16) | (octets[o + 2] << 8) | octets[o + 3]) >>> 0;
      }
      for (let t = 16; t < 64; t += 1) {
        const x = w[t - 15];
        const y = w[t - 2];
        const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (let t = 0; t < 64; t += 1) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (hh + S1 + ch + SHA256_K[t] + w[t]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }
    const resultat = [];
    h.forEach(mot => resultat.push((mot >>> 24) & 255, (mot >>> 16) & 255, (mot >>> 8) & 255, mot & 255));
    return resultat;
  }

  function enHex(octets) {
    return octets.map(o => o.toString(16).padStart(2, "0")).join("");
  }

  function sha256Hex(texte) {
    return enHex(sha256Octets(octetsUtf8(texte)));
  }

  // Le sel est-il déjà sur l'appareil ? (charger ne le crée pas.)
  function selPresent(stockage) {
    try {
      const sel = stockage.getItem(CLE_SEL);
      return typeof sel === "string" && /^[0-9a-f]{32}$/.test(sel);
    } catch (_) {
      return false;
    }
  }

  function selAppareil(stockage) {
    try {
      if (!stockage) return "";
      const existant = stockage.getItem(CLE_SEL);
      if (typeof existant === "string" && /^[0-9a-f]{32}$/.test(existant)) return existant;
      const octets = new Array(16);
      let tire = false;
      try {
        const alea = typeof globalThis !== "undefined" && globalThis.crypto && globalThis.crypto.getRandomValues;
        if (alea) {
          const tampon = new Uint8Array(16);
          globalThis.crypto.getRandomValues(tampon);
          for (let i = 0; i < 16; i += 1) octets[i] = tampon[i];
          tire = true;
        }
      } catch (_) {}
      if (!tire) for (let i = 0; i < 16; i += 1) octets[i] = Math.floor(Math.random() * 256);
      const sel = octets.map(o => o.toString(16).padStart(2, "0")).join("");
      stockage.setItem(CLE_SEL, sel);
      return sel;
    } catch (_) {
      return "";
    }
  }

  function empreinteCode(code, sel) {
    const memo = sel + ":" + code;
    const connue = memoEmpreintes.get(memo);
    if (connue) return connue;
    let h = sha256Octets(octetsUtf8(memo));
    for (let i = 1; i < ITERATIONS_EMPREINTE; i += 1) h = sha256Octets(h);
    const empreinte = enHex(h).slice(0, LONGUEUR_EMPREINTE);
    memoEmpreintes.set(memo, empreinte);
    return empreinte;
  }

  function estEmpreinte(valeur) {
    return typeof valeur === "string" && valeur.length === LONGUEUR_EMPREINTE && /^[0-9a-f]+$/.test(valeur);
  }

  // ------------------------------------------------------------- le code élève

  const ALPHABET_CODE = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const LONGUEUR_CODE = 6;

  function normaliserCode(brut) {
    if (typeof brut !== "string") return "";
    return brut.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, LONGUEUR_CODE);
  }

  function codeValide(brut) {
    const code = normaliserCode(brut);
    if (code.length !== LONGUEUR_CODE) return false;
    for (let i = 0; i < code.length; i += 1) if (ALPHABET_CODE.indexOf(code[i]) < 0) return false;
    return true;
  }

  function chargerCode(stockage) {
    try {
      const code = stockage && stockage.getItem(CLE_CODE);
      return codeValide(code) ? normaliserCode(code) : "";
    } catch (_) {
      return "";
    }
  }

  function sauverCode(stockage, brut) {
    try {
      if (!stockage || !codeValide(brut)) return false;
      stockage.setItem(CLE_CODE, normaliserCode(brut));
      return true;
    } catch (_) {
      return false;
    }
  }

  function effacerCode(stockage) {
    try {
      if (stockage) {
        stockage.removeItem(CLE_CODE);
        stockage.removeItem(CLE_IDENTITE);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  const PRENOM_MAX = 24;

  function nettoyerPrenom(valeur) {
    if (typeof valeur !== "string") return "";
    return valeur.replace(/\s+/g, " ").trim().slice(0, PRENOM_MAX);
  }

  function chargerIdentiteOnglet(stockage, code) {
    try {
      const propre = normaliserCode(code || "");
      const brut = stockage && codeValide(propre) ? stockage.getItem(CLE_IDENTITE) : null;
      if (!brut) return null;
      const lu = JSON.parse(brut);
      if (!lu || typeof lu !== "object" || lu.code !== propre) return null;
      return {prenom: nettoyerPrenom(lu.prenom), classe: typeof lu.classe === "string" ? lu.classe.slice(0, 40) : ""};
    } catch (_) {
      return null;
    }
  }

  function sauverIdentiteOnglet(stockage, code, identite) {
    try {
      const propre = normaliserCode(code || "");
      if (!stockage || !codeValide(propre) || !identite || typeof identite !== "object") return false;
      stockage.setItem(CLE_IDENTITE, JSON.stringify({
        code: propre,
        prenom: nettoyerPrenom(identite.prenom),
        classe: typeof identite.classe === "string" ? identite.classe.slice(0, 40) : ""
      }));
      return true;
    } catch (_) {
      return false;
    }
  }

  // ------------------------------------------------------- les cases locales
  function cleStockage(code, stockage) {
    const propre = normaliserCode(code || "");
    return codeValide(propre) ? CLE_STOCKAGE + ":" + empreinteCode(propre, selAppareil(stockage)) : CLE_STOCKAGE;
  }
  // Lire n'écrit rien — pas même le sel : sans sel, aucune case à code n'existe.
  function charger(stockage, code) {
    try {
      if (!stockage) return creer();
      const aCode = codeValide(normaliserCode(code || ""));
      if (aCode && !selPresent(stockage)) return creer();
      const lue = cle => { try { return JSON.parse(stockage.getItem(cle) || "null"); } catch (_) { return null; } };
      const case_ = normaliser(lue(cleStockage(code, stockage)));
      // La case de la première version : un onglet resté ouvert peut encore l'écrire.
      return aCode ? case_ : fusionner(case_, lue(CLE_STOCKAGE_PREMIERE));
    } catch (_) {
      return creer();
    }
  }
  function sauver(stockage, parcours, code) {
    try {
      if (!stockage) return null;
      const propre = normaliser(parcours);
      stockage.setItem(cleStockage(code, stockage), JSON.stringify(propre));
      // Reprise par charger : elle n'a plus à rester (un effacement efface tout).
      if (!codeValide(normaliserCode(code || ""))) stockage.removeItem(CLE_STOCKAGE_PREMIERE);
      return propre;
    } catch (_) {
      return null;
    }
  }
  // « Effacer mon historique » (le visiteur) : une case vide, d'une époque plus
  // haute, pour qu'un second onglet ouvert ne ramène pas ce qui est effacé. Les
  // réglages restent.
  function effacer(parcours) {
    const p = normaliser(parcours);
    return Object.assign(creer(), {epoque: Math.min(COMPTE_MAX, p.epoque + 1), reglages: p.reglages});
  }

  // L'état de synchronisation d'une case, rangé À CÔTÉ d'elle : la dernière
  // révision connue du serveur, si du travail attend d'être envoyé (dirty), si
  // le code a été refusé (detache), quand la case a bougé (maj).
  function cleSync(code, stockage) {
    const propre = normaliserCode(code || "");
    return codeValide(propre) ? CLE_SYNC + ":" + empreinteCode(propre, selAppareil(stockage)) : CLE_SYNC;
  }

  function syncNeutre() {
    return {revision: 0, dirty: false, detache: false, maj: 0};
  }

  function normaliserSync(lu) {
    const sync = syncNeutre();
    if (!lu || typeof lu !== "object") return sync;
    sync.revision = entier(lu.revision, 0, 1000000000, 0);
    sync.dirty = Boolean(lu.dirty);
    sync.detache = Boolean(lu.detache);
    sync.maj = entier(lu.maj, 0, Number.MAX_SAFE_INTEGER, 0);
    return sync;
  }

  function lireSyncBrut(stockage, cle) {
    try {
      const brut = stockage && stockage.getItem(cle);
      return brut ? normaliserSync(JSON.parse(brut)) : syncNeutre();
    } catch (_) {
      return syncNeutre();
    }
  }

  function chargerSync(stockage, code) {
    try {
      return lireSyncBrut(stockage, cleSync(code, stockage));
    } catch (_) {
      return syncNeutre();
    }
  }

  function sauverSync(stockage, code, sync) {
    try {
      if (!stockage) return false;
      stockage.setItem(cleSync(code, stockage), JSON.stringify(normaliserSync(Object.assign(syncNeutre(), sync || {}))));
      return true;
    } catch (_) {
      return false;
    }
  }

  function effacerSync(stockage, code) {
    try {
      if (stockage) stockage.removeItem(cleSync(code, stockage));
      return true;
    } catch (_) {
      return false;
    }
  }

  function clesDuStockage(stockage) {
    const cles = [];
    try {
      if (!stockage || typeof stockage.length !== "number" || typeof stockage.key !== "function") return cles;
      for (let i = 0; i < stockage.length; i += 1) {
        const cle = stockage.key(i);
        if (typeof cle === "string") cles.push(cle);
      }
    } catch (_) {}
    return cles;
  }

  // Vrai si une clé du stockage laisse lire un code élève : ce que le lot 8 de
  // Défi tables interdit, et ce que les tests vérifient après une séance.
  function clesRevelentUnCode(stockage) {
    return clesDuStockage(stockage).some(cle => {
      return cle.split(":").slice(1).some(morceau => morceau.length === LONGUEUR_CODE && codeValide(morceau));
    });
  }

  // La purge : une case à code que personne n'a ouverte depuis 90 jours quitte
  // l'appareil (élève parti, tablette de CDI). Le serveur garde tout. La case
  // active (« garder »), la case sans code et une case sans date ne bougent pas.
  const DUREE_CONSERVATION_MS = 90 * 24 * 60 * 60 * 1000;

  function purger(stockage, options) {
    const o = options || {};
    const maintenant = typeof o.maintenant === "number" ? o.maintenant : Date.now();
    const duree = typeof o.duree === "number" ? o.duree : DUREE_CONSERVATION_MS;
    let retirees = 0;
    try {
      if (!stockage) return 0;
      const gardee = codeValide(o.garder || "") ? cleSync(o.garder, stockage) : null;
      clesDuStockage(stockage).forEach(cle => {
        if (cle.indexOf(CLE_SYNC + ":") !== 0 || cle === gardee) return;
        const empreinte = cle.slice(CLE_SYNC.length + 1);
        if (!estEmpreinte(empreinte)) return;
        const sync = lireSyncBrut(stockage, cle);
        // Du travail jamais reçu par le professeur attend un an, pas trois mois
        // (I2) ; un code qui ne marche plus n'attend plus rien.
        const delai = sync.dirty && !sync.detache ? 4 * duree : duree;
        if (!sync.maj || maintenant - sync.maj <= delai) return;
        stockage.removeItem(cle);
        stockage.removeItem(CLE_STOCKAGE + ":" + empreinte);
        retirees += 1;
      });
    } catch (_) {}
    return retirees;
  }

  // ------------------------------------------------------------- le client
  //
  // Ce que porte l'adresse d'entrée : le billet (#b=…) que l'espace élève a mis
  // dans le fragment. Lu par le petit script du <head> de la page (qui le range
  // dans window.MATHSGO_ENTREE et nettoie l'adresse) ; repli ici. Une ancre
  // ordinaire (#enq-bonus) n'est pas une entrée.
  function lireEntree(fenetre) {
    const e = fenetre && fenetre.MATHSGO_ENTREE;
    if (e && typeof e === "object") return {billet: String(e.billet || "")};
    let adresse = "";
    try { adresse = (fenetre && fenetre.location && fenetre.location.hash) || ""; } catch (_) { adresse = ""; }
    const fragment = adresse.replace(/^#/, "");
    if (!/(^|&)b=/.test(fragment)) return {billet: ""};
    try {
      return {billet: new URLSearchParams(fragment).get("b") || ""};
    } catch (_) {
      return {billet: ""};
    }
  }
  const GARDE_INACTIVITE_MS = 10 * 60 * 1000;
  const GARDE_ESSAIS_MAX = 3;
  const ENVOI_GROUPE_MS = 700;
  const PALIERS_RELANCE_MS = [2000, 10000, 60000];

  // Les textes du repère de suivi, les mêmes que Défi tables ; chaque page les
  // dessine à sa façon (bandeau sur la carte, pastille dans les outils).
  const TEXTES = Object.freeze({
    detache: "Ton code ne marche plus · demande le nouveau à ton professeur",
    erreur: "Suivi par ton professeur · impossible d’envoyer ce travail",
    horsLigne: "Suivi par ton professeur · travail gardé ici, pas encore envoyé",
    pasGarde: "Suivi par ton professeur · pas encore envoyé, laisse cette page ouverte",
    suivi: "Suivi par ton professeur",
    expire: "Ce lien a expiré, repasse par ton espace",
    injoignable: "Le serveur ne répond pas, repasse par ton espace",
    sortie: "Se déconnecter",
    espace: "Mon espace"
  });

  // env : { fenetre, document, navigator, fetch, stockage(), stockageSession(),
  //         horloge (Date), rendre: {parcours(), repere(), garde()}, enJeu() }
  // Tout est facultatif : sans fenêtre ni réseau, le client reste muet et la
  // case sans code fonctionne comme aujourd'hui.
  function creerClient(env) {
    const o = env || {};
    const fenetre = o.fenetre || (typeof window !== "undefined" ? window : null);
    const doc = o.document || (typeof document !== "undefined" ? document : null);
    const nav = o.navigator || (typeof navigator !== "undefined" ? navigator : null);
    const horloge = o.horloge || Date;
    const appelReseau = o.fetch || (typeof fetch === "function" ? fetch : null);
    const stockage = typeof o.stockage === "function" ? o.stockage : () => {
      try { return fenetre ? fenetre.localStorage : null; } catch (_) { return null; }
    };
    const stockageSession = typeof o.stockageSession === "function" ? o.stockageSession : () => {
      try { return fenetre ? fenetre.sessionStorage : null; } catch (_) { return null; }
    };
    const rendre = Object.assign({parcours() {}, repere() {}, garde() {}}, o.rendre || {});
    const enJeu = typeof o.enJeu === "function" ? o.enJeu : () => false;
    const minuteur = (fn, ms) => (fenetre && typeof fenetre.setTimeout === "function" ? fenetre.setTimeout(fn, ms) : setTimeout(fn, ms));
    const annuler = id => { if (fenetre && typeof fenetre.clearTimeout === "function") fenetre.clearTimeout(id); else clearTimeout(id); };
    const maintenant = () => horloge.now();

    const ENTREE = lireEntree(fenetre);

    // Le code actif : celui de l'onglet, et rien d'autre. Un billet est une
    // entrée NEUVE : l'identité que l'onglet gardait ne compte plus, et le code
    // n'arrive qu'après l'échange avec le serveur.
    if (ENTREE.billet) effacerCode(stockageSession());
    let codeSuivi = ENTREE.billet ? "" : chargerCode(stockageSession());
    purger(stockage(), {maintenant: maintenant(), garder: codeSuivi});
    let parcours = charger(stockage(), codeSuivi);
    let sync = chargerSync(stockage(), codeSuivi);
    let suiviIdentite = chargerIdentiteOnglet(stockageSession(), codeSuivi);
    // « Prêt » : le serveur a été lu (ou n'a pas pu l'être, ou personne n'est
    // suivi) — l'appli attend ce moment pour connaître les réglages du compte
    // et l'historique. Résolu une seule fois, avec {actif, lu}.
    let resoudrePret = null;
    let pretResolu = false;
    const pret = new Promise(resoudre => { resoudrePret = resoudre; });
    function direPret(lu) {
      if (pretResolu) return;
      pretResolu = true;
      resoudrePret({actif: suiviActif(), lu: Boolean(lu)});
    }
    let suiviHorsLigne = false;
    let caseRefusee = false; // l'appareil n'a pas pu ranger la case
    let derniereRelance = 0;
    // Les marches du Flash, relecture Codex du 29/11/2026 : rien ne part au
    // serveur tant qu'une lecture n'a pas montré qu'il protège la version 2
    // (« version_min » dans sa réponse, lib/applis.php). Un serveur d'avant le
    // FTP accepterait une ligne de version 2 puis la servirait à un onglet
    // resté sur l'ancien moteur, qui la réécrirait avec les anciens numéros
    // (une étape de plus, des séances perdues). Le site mis en ligne AVANT le
    // FTP reste donc sur l'appareil, comme hors ligne, jusqu'au rechargement.
    let serveurPret = false;
    let serveurAncien = false;
    let lectureEnVol = false;
    let envoiEnAttente = null;
    // Vrai tant qu'un envoi groupé est programmé et n'est pas encore parti.
    // Tenu à part de l'identifiant du minuteur : un minuteur qui s'exécute
    // avant de rendre son identifiant (les tests) laisserait l'identifiant
    // debout après le départ.
    let envoiGroupe = false;
    let envoiEnVol = false;
    let renvoiDemande = false;
    let relance = null;
    let echecsSuccessifs = 0;
    let fusionsSuccessives = 0;
    let erreurDefinitive = false;
    let entreeRefusee = null; // "expire" | "injoignable" | null
    let billetEnCours = false;

    function suiviActif() { return Boolean(codeSuivi); }

    function ecrireSync() {
      if (!sync.maj) sync.maj = maintenant();
      sauverSync(stockage(), codeSuivi, sync);
    }

    // Ce qui est rangé peut contenir plus que la mémoire de la page : la case
    // de la version 1, qu'un onglet resté sur l'ancien moteur a écrite (les
    // marches du Flash, relecture Codex du 29/11/2026). La page le reprend —
    // ce qui part au serveur et ce qu'elle rangera ensuite en tiennent compte.
    // Relecture GPT du 26/12/2026 (B1, B2) : la case est relue et fusionnée au
    // moment d'écrire — un autre onglet a pu y ranger une séance pendant qu'on
    // attendait le serveur. Si l'appareil refuse d'écrire (mémoire pleine), la
    // page garde tout en mémoire et `caseRefusee` le dit.
    function sauverCase() {
      parcours = fusionner(parcours, charger(stockage(), codeSuivi));
      const range = sauver(stockage(), parcours, codeSuivi);
      caseRefusee = !range;
      if (range) parcours = range;
    }

    function prenomAffiche() {
      return suiviActif() && suiviIdentite && suiviIdentite.prenom ? suiviIdentite.prenom : "";
    }

    // Un seul point de contact avec le serveur : il n'échoue jamais, il renvoie
    // un statut 0 quand rien n'a répondu.
    async function appelSuivi(chemin, options) {
      if (!appelReseau) return {statut: 0, donnees: null};
      try {
        const controle = typeof AbortController === "function" ? new AbortController() : null;
        const garde = controle ? minuteur(() => controle.abort(), 8000) : null;
        try {
          const reponse = await appelReseau(SUIVI_URL + chemin, Object.assign(
            {cache: "no-store"}, controle ? {signal: controle.signal} : {}, options || {}));
          const donnees = await reponse.json().catch(() => null);
          let reessai = null;
          try {
            const valeur = reponse.headers && reponse.headers.get ? reponse.headers.get("Retry-After") : null;
            if (valeur && /^\d+$/.test(valeur)) reessai = parseInt(valeur, 10);
          } catch (_) {}
          return {statut: reponse.status, donnees, reessai};
        } finally {
          if (garde !== null) annuler(garde);
        }
      } catch (_) {
        return {statut: 0, donnees: null};
      }
    }

    const corpsTexte = objet => ({
      method: "POST",
      headers: {"Content-Type": "text/plain;charset=UTF-8"},
      body: JSON.stringify(objet)
    });

    // Le code ne voyage JAMAIS dans l'adresse d'une requête (journaux de
    // l'hébergeur) : il part dans le corps, comme l'enregistrement.
    // La version du moteur part avec la lecture (les marches du Flash,
    // 28/11/2026) : le serveur ne sert pas une progression à une page plus
    // ancienne qu'elle, et une page qui ne dit rien vaut la version 1 —
    // refusée (lib/applis.php, « version_sans_declaration »).
    function lireParcoursDuServeur(code) {
      return appelSuivi("/api/parcours.php", corpsTexte({code, appli: APPLI, lire: true, version: VERSION}));
    }

    function lireIdentiteDuServeur(code) {
      return appelSuivi("/api/eleve.php", corpsTexte({code}));
    }

    function echangerBillet(billet) {
      return appelSuivi("/api/eleve.php", corpsTexte({billet, appli: APPLI}));
    }

    // base_revision : la révision que cet appareil a lue en dernier. Le serveur
    // refuse (409) d'écrire par-dessus un état qu'on n'a pas vu, et le renvoie :
    // on fusionne, on renvoie.
    function paquetParcours(code, source, baseRevision) {
      const paquet = {code, appli: APPLI, parcours: pourServeur(source)};
      if (Number.isInteger(baseRevision)) paquet.base_revision = baseRevision;
      return JSON.stringify(paquet);
    }

    function envoiPossible() {
      // Lot « code en cases » (exigence de l'audit GPT, F01) : pendant que
      // « C'est toujours toi ? » est posée — ou dès que l'absence a assez duré
      // pour qu'elle le soit —, RIEN ne part : ni envoi groupé, ni relance, ni
      // envoi de fermeture d'onglet. Le travail reste rangé ici et part quand
      // l'élève a retapé son code (ou à sa prochaine entrée sur cet appareil).
      return suiviActif() && !sync.detache && !erreurDefinitive && !envoisRetenus();
    }

    // try : appelée avant que la garde soit déclarée plus bas, elle répond « non ».
    function envoisRetenus() {
      try { return gardeVisible || absenceTropLongue(); } catch (_) { return false; }
    }

    // Envoi groupé : jamais plus d'une fois par 700 ms, jamais deux en même temps.
    function envoyerParcours() {
      if (!envoiPossible()) return;
      annulerEnvoiGroupe();
      envoiGroupe = true;
      envoiEnAttente = minuteur(() => {
        envoiEnAttente = null;
        envoiGroupe = false;
        envoyerMaintenant();
      }, ENVOI_GROUPE_MS);
    }

    function annulerEnvoiGroupe() {
      if (envoiEnAttente !== null) annuler(envoiEnAttente);
      envoiEnAttente = null;
      envoiGroupe = false;
    }

    function envoyerMaintenant() {
      if (!envoiPossible()) return;
      // Pas encore de lecture qui montre un serveur prêt (hors ligne au
      // démarrage) : on relit d'abord ; la lecture fusionne et envoie.
      if (!serveurPret) { if (!serveurAncien && !lectureEnVol) lireEtFusionner(codeSuivi, true); return; }
      if (envoiEnVol) { renvoiDemande = true; return; }
      envoiEnVol = true;
      renvoiDemande = false;
      const code = codeSuivi;
      const base = sync.revision;
      const paquet = paquetParcours(code, parcours, base);
      const parti = JSON.stringify(pourServeur(parcours));
      appelSuivi("/api/parcours.php", {
        method: "POST",
        headers: {"Content-Type": "text/plain;charset=UTF-8"},
        body: paquet
      }).then(reponse => {
        envoiEnVol = false;
        // Réponse tardive d'un élève qui n'est plus là : elle ne touche à rien.
        if (code !== codeSuivi) return;
        traiterReponseEnvoi(reponse, base, parti);
      });
    }

    function planifierRelance(delai) {
      if (relance !== null) annuler(relance);
      relance = minuteur(() => {
        relance = null;
        if (sync.dirty) envoyerMaintenant();
      }, delai);
    }

    //  200  parti — on note la révision ; du nouveau pendant le vol repart aussitôt ;
    //  409  l'état a bougé ailleurs — fusion avec ce que le serveur renvoie, sa
    //       révision, renvoi (deux fois de suite au plus, puis 10 s) ;
    //  404  le code ne vaut plus rien — détaché, tout est gardé ici ;
    //  400/413  refusé pour de bon — pas de relance ;
    //  429  trop de demandes — on attend ce que le serveur demande (Retry-After) ;
    //  5xx/0  panne ou coupure — relances à 2 s, 10 s, 60 s, puis au retour du
    //       réseau et au prochain démarrage.
    function traiterReponseEnvoi(reponse, base, parti) {
      const donnees = reponse.donnees;
      if (reponse.statut === 200 && donnees && donnees.ok) {
        sync.revision = Number.isInteger(donnees.revision) ? donnees.revision : base + 1;
        // Du nouveau pendant le vol : soit un envoi direct demandé (renvoiDemande),
        // soit un envoi GROUPÉ encore en attente (relecture de Code, lot 1 SPLAT!, repris ici) —
        // dans les deux cas la case n'est pas à jour sur le serveur, « dirty »
        // reste levé, sinon une fermeture d'onglet avant les 700 ms perdrait la
        // dernière série (sendBeacon ne part que si dirty).
        // Un autre onglet a pu ranger du travail entre-temps : la case en a alors
        // plus que ce qui vient de partir, et cela repart aussi.
        sauverCase();
        const reste = parti !== undefined && JSON.stringify(pourServeur(parcours)) !== parti;
        sync.dirty = renvoiDemande || envoiGroupe || reste;
        echecsSuccessifs = 0;
        fusionsSuccessives = 0;
        suiviHorsLigne = false;
        ecrireSync();
        rendre.repere();
        if (suiviIdentite === null) chargerIdentite(codeSuivi);
        if (renvoiDemande) envoyerMaintenant();
        else if (reste && !envoiGroupe) envoyerParcours();
        return;
      }
      if (reponse.statut === 409 && donnees && donnees.parcours !== undefined) {
        parcours = fusionner(parcours, normaliser(donnees.parcours));
        sync.revision = Number.isInteger(donnees.revision) ? donnees.revision : base;
        sync.dirty = true;
        sauverCase();
        ecrireSync();
        if (!enJeu()) rendre.parcours();
        fusionsSuccessives += 1;
        if (fusionsSuccessives <= 2) envoyerMaintenant();
        else planifierRelance(10000);
        return;
      }
      if (reponse.statut === 404) {
        detacher();
        return;
      }
      if (reponse.statut === 400 || reponse.statut === 413) {
        erreurDefinitive = true;
        suiviHorsLigne = true;
        rendre.repere();
        try { console.warn("Anzan × ÷ : envoi refusé par le serveur (" + reponse.statut + ")", donnees); } catch (_) {}
        return;
      }
      suiviHorsLigne = true;
      rendre.repere();
      if (reponse.statut === 429) {
        planifierRelance((reponse.reessai || 60) * 1000);
        return;
      }
      if (echecsSuccessifs < PALIERS_RELANCE_MS.length) planifierRelance(PALIERS_RELANCE_MS[echecsSuccessifs]);
      echecsSuccessifs += 1;
    }

    // À la fermeture de la page, le navigateur se charge de l'envoi tout seul ;
    // sa réponse ne se lit pas : « dirty » reste levé, le prochain démarrage
    // confirmera (au pire par un 409 sans conséquence).
    function envoyerAvantDeFermer() {
      if (!envoiPossible() || !sync.dirty || !serveurPret) return;
      annulerEnvoiGroupe();
      const paquet = paquetParcours(codeSuivi, parcours, sync.revision);
      try {
        if (nav && typeof nav.sendBeacon === "function") {
          nav.sendBeacon(SUIVI_URL + "/api/parcours.php", new Blob([paquet], {type: "text/plain;charset=UTF-8"}));
          return;
        }
      } catch (_) {}
      appelSuivi("/api/parcours.php", {method: "POST", headers: {"Content-Type": "text/plain;charset=UTF-8"}, body: paquet});
    }

    // Le parcours a bougé sur cet appareil : on range la case, et sous un code
    // on marque « à envoyer » puis on envoie (groupé).
    function noterChangement() {
      sauverCase();
      if (suiviActif()) {
        sync.dirty = true;
        sync.maj = maintenant();
        ecrireSync();
      }
      envoyerParcours();
    }

    function sauverParcours(nouveau) {
      if (nouveau) parcours = normaliser(nouveau);
      noterChangement();
    }

    // Les gestes de l'appli, par le moteur : la case locale d'abord, le
    // serveur ensuite. Le jour est celui de l'horloge de la page.
    // noterUneSeance rend le NUMÉRO de la séance ; c'est son identifiant
    // (seance.id, tiré par la page au départ) qui la retrouve d'un calcul au
    // suivant (voir noterSeance).
    function noterUneSeance(seance) {
      const avantNote = JSON.stringify(parcours);
      parcours = noterSeance(parcours, seance, jourLocal(maintenant()));
      // Rien de nouveau (la séance finie sans autre calcul) : rien à envoyer
      // (4e relecture Codex : le même parcours partait deux fois).
      if (JSON.stringify(parcours) !== avantNote) noterChangement();
      return parcours;
    }
    function sauverLesReglages(reglages) {
      parcours = sauverReglages(parcours, reglages);
      noterChangement();
      return parcours;
    }

    // Le code a été refusé pour de bon : plus d'envoi, l'élève reste dans SA
    // case, son travail continue de s'y ranger.
    function detacher() {
      sync.detache = true;
      ecrireSync();
      suiviIdentite = null;
      suiviHorsLigne = false;
      if (relance !== null) { annuler(relance); relance = null; }
      rendre.repere();
    }

    function reprendreLesEnvois() {
      if (envoiPossible() && sync.dirty) envoyerMaintenant();
    }
    // Du travail attend encore (serveur en panne, ou pas encore à jour) : on
    // réessaie au retour sur la page, puis toutes les cinq minutes (I7).
    function relancerDeTempsEnTemps(retour) {
      if (!sync.dirty || !envoiPossible() || envoiEnVol || lectureEnVol) return;
      if (maintenant() - derniereRelance < (retour ? 10000 : 5 * 60 * 1000)) return;
      derniereRelance = maintenant();
      serveurAncien = false;
      envoyerMaintenant();
    }

    async function chargerIdentite(code) {
      const reponse = await lireIdentiteDuServeur(code);
      if (code !== codeSuivi) return;
      if (reponse.statut === 200 && reponse.donnees && reponse.donnees.ok) {
        suiviIdentite = {prenom: reponse.donnees.prenom || "", classe: reponse.donnees.classe || ""};
        sauverIdentiteOnglet(stockageSession(), code, suiviIdentite);
      } else if (reponse.statut === 404) {
        suiviIdentite = null;
      }
      rendre.repere();
      if (!enJeu()) rendre.parcours();
    }

    // L'état du repère, pour que chaque page le dessine : etat ∈ cache
    // (personne n'est suivi), refuse (billet refusé), detache, erreur,
    // hors-ligne, ok ; le texte à lire ; prénom et classe à part.
    function etatRepere() {
      if (!suiviActif() && entreeRefusee) {
        return {etat: "refuse", texte: entreeRefusee === "expire" ? TEXTES.expire : TEXTES.injoignable, prenom: "", classe: ""};
      }
      if (!suiviActif()) return {etat: "cache", texte: "", prenom: "", classe: ""};
      const prenom = prenomAffiche();
      const classe = suiviIdentite && suiviIdentite.classe ? suiviIdentite.classe : "";
      if (sync.detache) return {etat: "detache", texte: TEXTES.detache, prenom, classe};
      if (erreurDefinitive) return {etat: "erreur", texte: TEXTES.erreur, prenom, classe};
      if (suiviHorsLigne) return {etat: "hors-ligne", texte: caseRefusee ? TEXTES.pasGarde : TEXTES.horsLigne, prenom, classe};
      return {etat: "ok", texte: TEXTES.suivi + (prenom ? " · " + prenom : "") + (classe ? " · " + classe : ""), prenom, classe};
    }

    // Adopter un code en cours de route (après l'échange d'un billet) : la case
    // de ce code, son état d'envoi, et rien de l'état d'avant.
    function adopterCode(code) {
      codeSuivi = code;
      noterDernierGeste(maintenant());
      entreeRefusee = null;
      suiviIdentite = null;
      suiviHorsLigne = false;
      erreurDefinitive = false;
      echecsSuccessifs = 0;
      fusionsSuccessives = 0;
      parcours = charger(stockage(), codeSuivi);
      sync = chargerSync(stockage(), codeSuivi);
      rendre.repere();
      rendre.parcours();
    }

    // L'entrée par un billet : l'échange d'abord, puis tout se passe comme si le
    // code était dans l'onglet. Un billet refusé laisse la page sans code et le dit.
    async function entrerParBillet(billet) {
      billetEnCours = true;
      rendre.parcours();
      const reponse = await echangerBillet(billet);
      billetEnCours = false;
      const donnees = reponse.statut === 200 && reponse.donnees && reponse.donnees.ok ? reponse.donnees : null;
      const code = donnees && donnees.type === "entree" ? normaliserCode(donnees.code || "") : "";
      if (!codeValide(code)) {
        entreeRefusee = reponse.statut === 404 || donnees ? "expire" : "injoignable";
        rendre.repere();
        if (!enJeu()) rendre.parcours();
        direPret(false);
        return false;
      }
      adopterCode(code);
      suiviIdentite = {prenom: donnees.prenom || "", classe: donnees.classe || ""};
      sauverIdentiteOnglet(stockageSession(), code, suiviIdentite);
      demarrerSuivi();
      return true;
    }

    // « Se déconnecter » : on envoie ce qui restait, on oublie le code, on
    // revient à la case sans code (celle de l'élève reste sur l'appareil), puis
    // l'espace élève oublie lui aussi ce code dans cet onglet (?oublier=1).
    function quitterSuivi() {
      envoyerAvantDeFermer();
      if (relance !== null) { annuler(relance); relance = null; }
      annulerEnvoiGroupe();
      codeSuivi = "";
      entreeRefusee = null;
      suiviIdentite = null;
      suiviHorsLigne = false;
      erreurDefinitive = false;
      echecsSuccessifs = 0;
      fusionsSuccessives = 0;
      gardeVisible = false;
      gardeErreur = "";
      gardeEssais = 0;
      noterDernierGeste(maintenant());
      effacerCode(stockageSession());
      parcours = charger(stockage(), "");
      sync = chargerSync(stockage(), "");
      rendre.repere();
      rendre.garde();
      rendre.parcours();
      try { fenetre.location.assign(SUIVI_URL + "/?oublier=1"); } catch (_) {}
    }

    // Le garde-fou de temps (Défi tables, lot « appareil partagé ») : après dix
    // minutes sans un geste, ou quand la page redevient visible après une aussi
    // longue absence, on redemande « C'est toujours toi ? » — et il faut RETAPER
    // le code (comparaison locale, aucun appel) ; trois erreurs rendent l'onglet
    // au camarade suivant. L'instant du dernier geste vit dans l'ONGLET (un F5 ne
    // remet pas le compteur à zéro), sous la clé de Défi tables.
    function lireDernierGeste() {
      try {
        const onglet = stockageSession();
        const brut = onglet ? onglet.getItem(CLE_DERNIER_GESTE) : null;
        if (brut !== null && brut !== "") {
          const lu = Number(brut);
          if (Number.isFinite(lu) && lu >= 0 && lu <= maintenant()) return lu;
        }
      } catch (_) {}
      return maintenant();
    }

    function noterDernierGeste(instant) {
      derniereActivite = instant;
      try {
        const onglet = stockageSession();
        if (onglet) onglet.setItem(CLE_DERNIER_GESTE, String(instant));
      } catch (_) {}
    }

    let derniereActivite = lireDernierGeste();
    let gardeVisible = false;
    let gardeEssais = 0;
    let gardeErreur = "";

    function absenceTropLongue() {
      return suiviActif() && maintenant() - derniereActivite >= GARDE_INACTIVITE_MS;
    }

    function verifierGarde() {
      if (gardeVisible || !absenceTropLongue()) return false;
      gardeVisible = true;
      gardeEssais = 0;
      gardeErreur = "";
      rendre.garde();
      return true;
    }

    function retenir(evenement) {
      if (!evenement || typeof evenement.preventDefault !== "function") return;
      evenement.preventDefault();
      if (typeof evenement.stopPropagation === "function") evenement.stopPropagation();
    }

    // À brancher sur pointerdown / keydown / touchstart (capture). `dansLaGarde`
    // dit si le geste vise la question elle-même : tant qu'elle est posée, seuls
    // ses boutons répondent.
    function noterActivite(evenement, dansLaGarde) {
      if (gardeVisible) {
        if (!dansLaGarde) retenir(evenement);
        return;
      }
      if (absenceTropLongue()) {
        retenir(evenement);
        verifierGarde();
        return;
      }
      noterDernierGeste(maintenant());
    }

    function nettoyerCodeSaisi(brut) {
      let propre = "";
      const base = normaliserCode(brut);
      for (let i = 0; i < base.length; i += 1) if (ALPHABET_CODE.indexOf(base[i]) >= 0) propre += base[i];
      return propre;
    }

    function repondreGarde(cestMoi, codeTape) {
      if (!cestMoi) {
        gardeErreur = "";
        gardeEssais = 0;
        quitterSuivi();
        return false;
      }
      if (nettoyerCodeSaisi(codeTape) === codeSuivi && suiviActif()) {
        gardeVisible = false;
        gardeErreur = "";
        gardeEssais = 0;
        noterDernierGeste(maintenant());
        rendre.garde();
        // Ce qui attendait pendant la question part maintenant (le démarrage
        // remis à après la question relit le serveur et envoie lui-même).
        if (demarrageEnAttente) demarrerSuivi();
        else if (sync.dirty) envoyerParcours();
        return true;
      }
      gardeEssais += 1;
      if (gardeEssais >= GARDE_ESSAIS_MAX) {
        gardeErreur = "";
        gardeEssais = 0;
        quitterSuivi();
        return false;
      }
      gardeErreur = "Ce n’est pas le bon code.";
      rendre.garde();
      return false;
    }

    // Les écouteurs de la page : retour du réseau et retour du cache arrière-
    // avant (ce qui attendait part), fermeture (sendBeacon), gestes et
    // visibilité (la garde), un contrôle par minute.
    let branche = false;
    function brancher() {
      if (branche) return;
      branche = true;
      try {
        if (fenetre && typeof fenetre.addEventListener === "function") {
          fenetre.addEventListener("online", reprendreLesEnvois);
          fenetre.addEventListener("pageshow", evenement => { if (evenement && evenement.persisted) reprendreLesEnvois(); });
          fenetre.addEventListener("pagehide", envoyerAvantDeFermer);
        }
        if (doc && typeof doc.addEventListener === "function") {
          doc.addEventListener("visibilitychange", () => {
            if (doc.visibilityState === "hidden") envoyerAvantDeFermer();
            if (doc.visibilityState === "visible") { verifierGarde(); relancerDeTempsEnTemps(true); }
          });
          // Lot « code en cases » : le clic et le clic du milieu aussi (un lien
      // s'ouvre parfois sans « pointerdown » ; repris de l'audit GPT).
      ["pointerdown", "keydown", "touchstart", "click", "auxclick"].forEach(type => {
            doc.addEventListener(type, evenement => {
              const cible = evenement && evenement.target;
              const dansLaGarde = Boolean(cible && typeof cible.closest === "function" && cible.closest("[data-suivi-garde]"));
              noterActivite(evenement, dansLaGarde);
            }, true);
          });
        }
        if (fenetre && typeof fenetre.setInterval === "function") fenetre.setInterval(() => { verifierGarde(); relancerDeTempsEnTemps(false); }, 60000);
      } catch (_) {}
      verifierGarde();
      rendre.garde();
    }

    // Au démarrage sous un code : le serveur fait foi, fusion avec la case du
    // code, renvoi seulement si cet appareil apporte quelque chose.
    // Démarrage remis à après la question (relecture GPT, D01) ; var : lue
    // avant que cette ligne ne soit passée, elle vaut « non ».
    var demarrageEnAttente = false;
    function demarrerSuivi() {
      if (!suiviActif()) { direPret(false); return; }
      sauverCode(stockageSession(), codeSuivi);
      // Du travail dans la case et aucune révision confirmée : à envoyer.
      if (!sync.detache && sync.revision === 0 && !sync.dirty && !estVide(parcours)) {
        sync.dirty = true;
        ecrireSync();
      }
      rendre.repere();
      if (sync.detache) { direPret(false); return; }
      // Lot « code en cases », relecture GPT (D01) : rouverte (F5, adresse
      // retapée) alors que la question est due, l'appli ne relit RIEN au serveur
      // — ni l'identité, ni le parcours, ni l'évaluation : le démarrage attend le
      // bon code (repondreGarde le relance).
      if (envoisRetenus()) { demarrageEnAttente = true; direPret(false); return; }
      demarrageEnAttente = false;
      chargerIdentite(codeSuivi);
      lireEtFusionner(codeSuivi, false);
    }

    // Lire le parcours au serveur, fusionner, renvoyer si cet appareil apporte
    // quelque chose. `relance` : une lecture refaite avant un envoi (le
    // démarrage avait trouvé le serveur injoignable) — en cas d'échec, les
    // mêmes paliers que les envois (2 s, 10 s, 60 s), puis plus rien jusqu'au
    // retour du réseau.
    function lireEtFusionner(code, relance) {
      // Après une lecture refaite avant un envoi, l'envoi part tout de suite.
      const partir = () => (relance ? envoyerMaintenant() : envoyerParcours());
      lectureEnVol = true;
      lireParcoursDuServeur(code).then(reponse => {
        lectureEnVol = false;
        if (code !== codeSuivi) { direPret(false); return; }
        if (reponse.statut === 404) {
          detacher();
          if (!enJeu()) rendre.parcours();
          direPret(false);
          return;
        }
        suiviHorsLigne = reponse.statut !== 200 || !reponse.donnees || !reponse.donnees.ok;
        // Un serveur qui ne dit pas protéger la version 2 : d'avant le FTP.
        if (!suiviHorsLigne && !(Number.isInteger(reponse.donnees.version_min) && reponse.donnees.version_min >= VERSION)) {
          serveurAncien = true;
          suiviHorsLigne = true;
          try { console.warn("Anzan × ÷ : le serveur de suivi n'est pas encore à jour, rien n'est envoyé."); } catch (_) {}
        }
        if (!suiviHorsLigne) serveurPret = true;
        if (!suiviHorsLigne && reponse.donnees.existe) {
          const distant = normaliser(reponse.donnees.parcours);
          const fusion = fusionner(parcours, distant);
          sync.revision = Number.isInteger(reponse.donnees.revision) ? reponse.donnees.revision : 0;
          // Relecture Codex du 29/11/2026 : on renvoie seulement si la fusion
          // diffère de ce que le serveur a. « dirty » seul ne suffit plus : un
          // onglet resté sur l'ancien moteur le lève (son envoi refusé) sans
          // rien avoir de neuf pour ce compte — la fusion le montre.
          // (Comparée APRÈS sauverCase : la case de la version 1 rangée avec
          // elle peut y ajouter ce qu'un onglet d'avant a fait.)
          parcours = fusion;
          sauverCase();
          sync.dirty = JSON.stringify(pourServeur(parcours)) !== JSON.stringify(pourServeur(distant));
          ecrireSync();
          if (sync.dirty) partir();
        } else if (!suiviHorsLigne) {
          sauverCase();
          sync.revision = 0;
          ecrireSync();
          if (!estVide(parcours)) { sync.dirty = true; ecrireSync(); partir(); }
        } else if (sync.dirty && !serveurAncien) {
          if (!relance) planifierRelance(2000);
          else {
            if (echecsSuccessifs < PALIERS_RELANCE_MS.length) planifierRelance(PALIERS_RELANCE_MS[echecsSuccessifs]);
            echecsSuccessifs += 1;
          }
        }
        rendre.repere();
        if (!enJeu()) rendre.parcours();
        direPret(!suiviHorsLigne);
      });
    }

    // Tout en un, pour une page : brancher les écouteurs, puis entrer (billet
    // ou code d'onglet). Rend une promesse qui se résout quand on sait qui joue.
    async function demarrer() {
      brancher();
      if (ENTREE.billet) return entrerParBillet(ENTREE.billet);
      demarrerSuivi();
      return suiviActif();
    }

    // Les réglages du compte tels qu'on les connaît ({} tant que l'élève n'en
    // a pas choisi), pour que l'appli les dessine.
    function reglagesDuCompte() { return parcours && parcours.reglages ? cloner(parcours.reglages) : {}; }

    return {
      get codeSuivi() { return codeSuivi; },
      get parcours() { return parcours; },
      get sync() { return sync; },
      get suiviHorsLigne() { return suiviHorsLigne; },
      get suiviIdentite() { return suiviIdentite; },
      get erreurDefinitive() { return erreurDefinitive; },
      get entreeRefusee() { return entreeRefusee; },
      get billetEnCours() { return billetEnCours; },
      pret: () => pret,
      get gardeVisible() { return gardeVisible; },
      get gardeErreur() { return gardeErreur; },
      ENTREE, TEXTES, GARDE_INACTIVITE_MS, GARDE_ESSAIS_MAX,
      suiviActif, prenomAffiche, etatRepere,
      appelSuivi, echangerBillet, lireParcoursDuServeur, paquetParcours,
      envoyerParcours, envoyerMaintenant, envoyerAvantDeFermer,
      sauverParcours, noterUneSeance, sauverLesReglages,
      demarrer, demarrerSuivi, entrerParBillet, adopterCode, quitterSuivi, brancher, reglagesDuCompte,
      verifierGarde, noterActivite, repondreGarde
    };
  }

  return Object.freeze({
    VERSION, APPLI, SUIVI_URL, PREFIXE_MEMOIRE, CLE_STOCKAGE, CLE_STOCKAGE_PREMIERE, CLE_SYNC, CLE_SEL, CLE_CODE, CLE_IDENTITE, CLE_DERNIER_GESTE,
    OPERATIONS, MODES, CALCULS, LIMITES, NB_GRADES, NB_KYU, NB_ETAPES, SEANCE_CHAMPS, SEANCES_MAX, ID_MAX, ORDRE_MAX, COMPTE_MAX,
    CLES_SERVEUR, MOTS_SERVEUR, MOTIF_SEANCES_PHP, TEXTES, GARDE_INACTIVITE_MS, GARDE_ESSAIS_MAX, ENVOI_GROUPE_MS, ITERATIONS_EMPREINTE, LONGUEUR_EMPREINTE,
    LONGUEUR_CODE, DUREE_CONSERVATION_MS,
    etape, nomGrade, operationDuGrade, signe, jourLocal, creer, normaliser, normaliserReglages, normaliserSeance, estVide, fusionner,
    idLibre, noterSeance, placeDeId, sauverReglages, pourServeur, acquis, historique, resume, texteResume, gradeReussi, texteEnCours,
    resumeProf, resumeSuivi, resumeTuile, libelleGrade, texteReglages,
    sha256Hex, selAppareil, empreinteCode, cleStockage, charger, sauver, effacer, cleSync, chargerSync, sauverSync, effacerSync, purger, clesRevelentUnCode,
    normaliserCode, codeValide, chargerCode, sauverCode, effacerCode, nettoyerPrenom, chargerIdentiteOnglet, sauverIdentiteOnglet, lireEntree, creerClient
  });
});
