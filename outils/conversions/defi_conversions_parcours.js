// Défi conversions — la progression d'un élève.
//
// VERSION 3 (lot 3 de la reprise, 05/12/2026) : LA CARTE À ÉTOILES de Défi
// calcul remplace le couloir (« Tu connais déjà ? », « Je valide », « Je me
// souviens », « Avant de partir », l'étoile « solide », la Légende). Les
// règles sont celles de Défi calcul (defi_calcul_mon_parcours.js, versions 14
// à 17), recopiées, jamais partagées :
//  - une ÉTOILE par compétence (59, la table est dans conversions_carte.js) ;
//    par ceinture, des lignes ; dans une ligne, les étoiles dans l'ordre :
//    la suivante s'ouvre quand celle d'avant a été gagnée une fois. Tout le
//    reste est ouvert dès le premier jour ;
//  - une étoile se GAGNE par « Je tente » seulement (les questions de
//    l'étoile, une erreur permise — aucune pour une étoile tout en choix).
//    « J'apprends » prépare et ne donne plus l'étoile (choix de Gwenaël du
//    06/12/2026, comme Défi calcul : la leçon finie mène à « Je tente »).
//    Gagnée DU PREMIER COUP à « Je
//    tente » (jamais ratée, jamais perdue, aucune leçon commencée), elle
//    entre en boîte 4 et revient dans 7 jours ; sinon en boîte 2 : demain ;
//  - elle ne BOUGE que dans « Mes conversions du jour » : une question ;
//    juste, elle monte d'une boîte (1, 1, 3, 7, 14, 30, 60 jours) ; fausse,
//    une 2e question de la même sorte ; juste, c'était un accident (rien ne
//    bouge, elle revient demain, et son prochain retour commence par cette
//    sorte) ; fausse aussi, l'étoile PART et se regagne ;
//  - une ceinture : toutes les étoiles de son palier tenues en même temps ;
//    une ceinture gagnée ne se reprend jamais.
//
// Aucun élève n'a joué avant la version 3 (l'appli n'est pas ouverte) : une
// progression de version 1 ou 2 REPART DE ZÉRO (seule son époque est gardée).
//
// LE FORMAT ENREGISTRÉ
//
//   {version: 3, epoque, etoiles: {code: [11 valeurs]}, ceintures: [6 dates
//   ou null], seances: {"1": [11 valeurs], …}}
//
//   etoiles[code] :
//     0 boîte        0 l'étoile n'est pas tenue · 1 à 7 gagnée
//     1 échéance     le jour où elle revient (tenue), sinon null
//     2 gagnée       le jour de son premier gain (date ou null) ; ne repasse
//                    jamais à null
//     3 « Je tente » ratés (0 à 9)
//     4 perdue       combien de fois (0 à 9)
//     5 leçon        0 jamais ouverte · 1 commencée · 2 finie une fois
//     6 arrêts       « On continue demain » dans la leçon (0 à 9) ; 3 : « à
//                    voir en classe » (pour le professeur ; l'étoile d'après
//                    s'ouvre)
//     7 retours      combien de retours finis (0 à 999) : les sortes de
//                    questions y passent à tour de rôle
//     8 sorte ratée  0 aucune · 1 à 60 : le rang (à partir de 1) de la sorte
//                    de la question ratée au dernier retour
//     9 attente      1 : la 2e question de cette sorte attend (la page a été
//                    fermée entre les deux) ; 0 sinon
//    10 dernier geste (date ou null) : à la fusion de deux appareils, le
//                    geste le plus récent gagne, étoile par étoile
//
//   seances[n] : 11 valeurs
//     0 jour · 1 retours posés (questions) · 2 retours justes · 3 « Je
//     tente » joués · 4 réussis · 5 leçons finies · 6 étoiles gagnées ·
//     7 étoiles perdues · 8 secondes de travail (0 à 7 200) ·
//     9 identifiant · 10 ordre
//
// Aucun prénom, aucune question, aucune réponse : des codes, des entiers, des
// dates. Les mêmes données donnent toujours le même JSON, octet pour octet.
// Ce fichier ne charge pas la carte (il doit pouvoir rester seul sur le
// serveur, lot 5) : la page lui donne les lignes et les paliers.
(function initDefiConversionsParcours(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHSGO_DEFI_CONVERSIONS_PARCOURS = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const VERSION = 3;
  const APPLI = "defi-conversions";
  const CLE_STOCKAGE = "mathsgo-defi-conversions-parcours";

  // Les codes figés des étoiles et leurs rangs (1 à 54 : les étapes ; 55 à
  // 59 : les cinq étoiles coupées au lot 2 de la reprise ; 60 à 62 : les
  // trois étoiles de 3e « Problèmes de brevet », 06/12/2026 ; 63 : l'étoile
  // de 6e de « Plans et cartes »).
  const CODES = Object.freeze(["R1", "R2", "P1", "C1", "C2", "D1", "Q1", "R3", "R4", "R5", "R6", "P2", "P3", "P4", "C3", "C4",
    "C5", "C6", "C7", "C8", "D2", "Q2", "R7", "R8", "R9", "A1", "A2", "D3", "Q3", "Q4", "A3", "V1", "D4", "D5", "Q5", "Q6",
    "A4", "R10", "V2", "V3", "V4", "Q7", "Q8", "D6", "G1", "P5", "P6", "Q9",
    "E1", "D7", "Q10", "A5", "C9", "Q11",
    "Q2b", "C9b", "D3b", "P6b", "Q9b",
    "Q9c", "Q9d", "Q9e",
    "Q11b"]);
  const RANG = {};
  CODES.forEach((c, i) => { RANG[c] = i + 1; });
  const MOTIF_ETOILE = /^(?:R(?:[1-9]|10)|P[1-6]|C[1-9]|A[1-5]|V[1-4]|D[1-7]|G1|Q(?:[1-9]|1[01])|E1|Q2b|C9b|D3b|P6b|Q9[b-e]|Q11b)$/;

  const SEUILS = Object.freeze({
    // À toi (réglages de Défi calcul, lot F4) : l'outil 2 justes, l'image 2
    // justes, puis sans aide ; réussi à 5 justes sur les 6 dernières
    // réponses sans aide ; une erreur ramène l'image, deux de suite l'outil ;
    // « Je ne sais pas » ramène l'outil ; 25 questions au plus.
    entraine: Object.freeze({avecOutil: 2, sansOutil: 5, fenetre: 6, erreurs: 2, maximum: 25}),
    // La leçon ne se rate pas : au bout de 25 questions, « On continue
    // demain » ; au 3e arrêt, l'étoile est « à voir en classe ».
    // (Retouche du 05/12, choix de Gwenaël à confirmer : une étoile « à voir
    // en classe » n'ouvre PAS la suivante de sa ligne — en conversions, elle
    // s'appuie sur celle d'avant ; `ouvreLaSuite: true` = Défi calcul.)
    apprends: Object.freeze({arrets: 3, max: 9, ouvreLaSuite: false}),
    // Les boîtes : 1, 1, 3, 7, 14, 30, 60 jours.
    // (Retouche du 05/12 : gagnée du premier coup à « Je tente », l'étoile
    // entre en boîte 2 comme les autres, elle revient le lendemain ;
    // `duPremierCoup: 4` = Défi calcul, 7 jours.)
    boites: Object.freeze({nombre: 7, delais: Object.freeze([1, 1, 3, 7, 14, 30, 60]), entree: 2, duPremierCoup: 2, solide: 4, complet: 2}),
    // (Étude du 06/12/2026 sur des élèves simulés : `complet` passe de 4 à 2,
    // toutes les sortes reviennent à CHAQUE retour — 4 à 8 points de plus au
    // contrôle sur les étoiles de sa classe, pour quinze secondes par jour.)
    // (Choix de Gwenaël du 05/12 au soir : à partir de la boîte `complet`
    // (une semaine), un retour pose une question de CHAQUE sorte de l'étoile ;
    // avant, une seule. `questions` : au plus tant de questions par paquet,
    // les étoiles qui ne tiennent pas attendent le paquet suivant.)
    questions: 30,
    // Mes conversions du jour : par paquets de 10 étoiles.
    paquet: 10,
    sortes: 60,
    compteur: 9,
    retours: 999,
    // La séance : 10 minutes de travail.
    minutes: 10,
    secondes: 7200,
    seances: 150
  });

  const ID_MAX = 999999;
  const ORDRE_MAX = 1000000;
  const LONGUEUR = 11;
  const E = Object.freeze({boite: 0, echeance: 1, gagnee: 2, tentes: 3, perdue: 4, lecon: 5, arrets: 6, retours: 7, sorte: 8, attente: 9, geste: 10});
  const I = Object.freeze({jour: 0, posees: 1, justes: 2, tentes: 3, reussis: 4, lecons: 5, gagnees: 6, perdues: 7, secondes: 8, id: 9, ordre: 10});
  const BORNES_SEANCE = [null, [0, 999], [0, 999], [0, 99], [0, 99], [0, 99], [0, 99], [0, 99], [0, SEUILS.secondes], [1, ID_MAX], [1, ORDRE_MAX]];

  // ---------------------------------------------------------------- outils

  function entier(valeur, minimum, maximum, defaut) {
    const nombre = typeof valeur === "string" && /^-?\d+$/.test(valeur) ? Number(valeur) : valeur;
    if (!Number.isInteger(nombre)) return defaut;
    return Math.min(maximum, Math.max(minimum, nombre));
  }

  // Une vraie date (le serveur fait checkdate : l'année 0000 n'existe pas).
  function dateOuNull(valeur) {
    if (typeof valeur !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return null;
    const [annee, mois, jour] = valeur.split("-").map(Number);
    if (annee < 1 || mois < 1 || mois > 12 || jour < 1) return null;
    const dernier = new Date(Date.UTC(annee, mois, 0)).getUTCDate();
    return jour <= dernier ? valeur : null;
  }

  // Le jour LOCAL de l'appareil (à La Réunion, le jour UTC bascule à 4 h).
  function jourLocal(instant) {
    const d = instant instanceof Date ? instant : new Date(typeof instant === "number" ? instant : Date.now());
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function ajouterJours(jour, n) {
    const [a, m, j] = jour.split("-").map(Number);
    const d = new Date(Date.UTC(a, m - 1, j + n));
    return d.toISOString().slice(0, 10);
  }

  function plusAncienne(a, b) {
    if (!a) return b;
    if (!b) return a;
    return a <= b ? a : b;
  }

  // ---------------------------------------------------------------- le format

  function creer() {
    return {version: VERSION, epoque: 0, etoiles: {}, faits: {}, ceintures: [null, null, null, null, null, null], seances: {}};
  }

  function etoileVide() {
    return [0, null, null, 0, 0, 0, 0, 0, 0, 0, null];
  }

  function normaliserEtoile(brut) {
    if (!Array.isArray(brut) || brut.length !== LONGUEUR) return null;
    const c = SEUILS.compteur;
    const e = [entier(brut[0], 0, SEUILS.boites.nombre, 0), dateOuNull(brut[1]), dateOuNull(brut[2]), entier(brut[3], 0, c, 0), entier(brut[4], 0, c, 0),
      entier(brut[5], 0, 2, 0), entier(brut[6], 0, SEUILS.apprends.max, 0), entier(brut[7], 0, SEUILS.retours, 0), entier(brut[8], 0, SEUILS.sortes, 0),
      entier(brut[9], 0, 1, 0), dateOuNull(brut[10])];
    // Une étoile tenue a une échéance et un premier gain ; une étoile pas
    // tenue n'a ni échéance, ni 2e question qui attend.
    if (e[E.boite] > 0) {
      if (!e[E.gagnee]) e[E.gagnee] = e[E.geste] || e[E.echeance];
      if (!e[E.gagnee]) return null;
      if (!e[E.echeance]) e[E.echeance] = e[E.geste] || e[E.gagnee];
    } else {
      e[E.echeance] = null;
      e[E.sorte] = 0;
      e[E.attente] = 0;
    }
    if (!e[E.sorte]) e[E.attente] = 0;
    return e;
  }

  // LES FAITS D'UNE ÉTOILE PAR CŒUR (choix de Gwenaël du 06/12/2026 : « une
  // boîte par fait », comme Défi calcul). `faits[code]` : {fait: [boîte,
  // échéance, dernier geste]} — un repère, le nom d'une unité, une relation,
  // un préfixe ; « s:… » pour une sorte de question qui n'est pas un fait.
  // Le moteur ne connaît pas la liste : la page la lui donne au gain
  // (`gagner`, option `faits`) et la tient à jour (`completerFaits`). Un
  // fait su monte d'une boîte, un fait raté retombe en boîte 1 et revient
  // demain : l'étoile, elle, ne part plus. Sa boîte et son échéance sont
  // celles de son fait le plus bas et de son fait le plus proche : la carte,
  // « Mes boîtes » et le paquet du jour les lisent comme avant.
  const MOTIF_FAIT = /^[a-z]:[^\s"\\]{1,32}$/;
  const FAITS_MAX = 40;
  function normaliserFaits(brut) {
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) return null;
    const f = {};
    Object.keys(brut).filter(k => MOTIF_FAIT.test(k)).sort().slice(0, FAITS_MAX).forEach(k => {
      const v = brut[k];
      if (!Array.isArray(v) || v.length !== 3) return;
      const echeance = dateOuNull(v[1]);
      if (!echeance) return;
      f[k] = [entier(v[0], 1, SEUILS.boites.nombre, 1), echeance, dateOuNull(v[2])];
    });
    return Object.keys(f).length ? f : null;
  }
  // La boîte et l'échéance de l'étoile, d'après ses faits. Modifie e.
  function deriver(e, faits) {
    const liste = Object.keys(faits).map(k => faits[k]);
    e[E.boite] = Math.min(...liste.map(v => v[0]));
    e[E.echeance] = liste.map(v => v[1]).sort()[0];
    e[E.sorte] = 0;
    e[E.attente] = 0;
    return e;
  }

  function estEtoileVide(e) {
    const vide = etoileVide();
    return e.every((v, i) => v === vide[i]);
  }

  function normaliserSeance(brut) {
    if (!Array.isArray(brut) || brut.length !== 11) return null;
    const jour = dateOuNull(brut[0]);
    if (!jour) return null;
    const s = [jour];
    for (let i = 1; i < 11; i += 1) {
      const [min, max] = BORNES_SEANCE[i];
      const v = typeof brut[i] === "number" || typeof brut[i] === "string" ? entier(brut[i], -1e15, 1e15, null) : null;
      if (v === null) return null;
      if ((i === I.id || i === I.ordre) && (v < min || v > max)) return null;
      s.push(Math.min(max, Math.max(min, v)));
    }
    if (s[I.justes] > s[I.posees]) s[I.justes] = s[I.posees];
    if (s[I.reussis] > s[I.tentes]) s[I.reussis] = s[I.tentes];
    return s;
  }

  // L'ORDRE DU TEMPS, le seul : l'ordre, puis l'identifiant. Jamais le jour
  // (l'horloge d'un appareil peut mentir), jamais le numéro (une place).
  function avant(x, y) {
    if (x[I.ordre] !== y[I.ordre]) return x[I.ordre] - y[I.ordre];
    return x[I.id] - y[I.id];
  }

  // La plus avancée de deux vues d'une même séance : le plus de travail
  // fait, puis un choix fixe sur le texte (le même dans les deux sens).
  function plusAvancee(a, b) {
    for (const i of [I.posees, I.tentes, I.lecons, I.gagnees, I.secondes, I.justes, I.reussis, I.perdues]) if (a[i] !== b[i]) return b[i] > a[i] ? b : a;
    if (a[I.ordre] !== b[I.ordre]) return b[I.ordre] < a[I.ordre] ? b : a;
    return JSON.stringify(b) > JSON.stringify(a) ? b : a;
  }

  function listes(p) {
    return Object.keys(p.seances).map(Number).sort((a, b) => a - b).map(n => p.seances[String(n)]);
  }

  // Range des séances propres : une par identifiant (la plus avancée), dans
  // l'ordre du temps, les 150 plus récentes, aux places 1, 2, 3…
  function ranger(p, liste) {
    const parId = new Map();
    liste.forEach(s => {
      const deja = parId.get(s[I.id]);
      parId.set(s[I.id], deja ? plusAvancee(deja, s) : s);
    });
    const triees = [...parId.values()].sort(avant);
    p.seances = {};
    triees.slice(Math.max(0, triees.length - SEUILS.seances)).forEach((s, i) => { p.seances[String(i + 1)] = s.slice(); });
    return p;
  }

  // À chaque lecture : un code inconnu est jeté, une date fausse devient
  // null, un entier sorti de ses bornes est ramené, une séance abîmée est
  // jetée. Les étoiles sont rangées par rang (même JSON partout). Une donnée
  // d'une version d'avant (1 ou 2 : le couloir) repart de zéro, son époque
  // gardée.
  function normaliser(brut) {
    const p = creer();
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) return p;
    p.epoque = entier(brut.epoque, 0, ORDRE_MAX, 0);
    if (brut.version !== VERSION) return p;
    const etoiles = brut.etoiles && typeof brut.etoiles === "object" && !Array.isArray(brut.etoiles) ? brut.etoiles : {};
    CODES.forEach(code => {
      if (!Object.prototype.hasOwnProperty.call(etoiles, code)) return;
      const e = normaliserEtoile(etoiles[code]);
      if (!e || estEtoileVide(e)) return;
      // (Les faits d'une étoile tenue seulement.)
      const f = e[E.boite] > 0 && brut.faits && typeof brut.faits === "object" && !Array.isArray(brut.faits) && Object.prototype.hasOwnProperty.call(brut.faits, code)
        ? normaliserFaits(brut.faits[code]) : null;
      if (f) { p.faits[code] = f; deriver(e, f); }
      p.etoiles[code] = e;
    });
    if (Array.isArray(brut.ceintures)) p.ceintures = p.ceintures.map((_, k) => dateOuNull(brut.ceintures[k]));
    const seances = brut.seances && typeof brut.seances === "object" && !Array.isArray(brut.seances) ? brut.seances : {};
    const propres = [];
    Object.keys(seances).forEach(cle => {
      if (!/^[1-9]\d{0,2}$/.test(cle)) return;
      const s = normaliserSeance(seances[cle]);
      if (s) propres.push(s);
    });
    return ranger(p, propres);
  }

  function estVide(brut) {
    const p = normaliser(brut);
    return !Object.keys(p.etoiles).length && !Object.keys(p.seances).length && p.ceintures.every(c => !c);
  }

  function cloner(p) {
    return JSON.parse(JSON.stringify(p));
  }

  // ---------------------------------------------------------------- la fusion
  // La même dans les deux sens. Étoile par étoile : le geste le plus récent
  // gagne en bloc ; le même jour, le plus prudent (une 2e question qui
  // attend, puis la boîte la plus basse), puis un choix fixe sur le texte.
  // Ce qui ne recule jamais est gardé des deux côtés : le premier gain, les
  // compteurs, la leçon.
  function fusionnerEtoiles(a, b) {
    const ga = a[E.geste] || "";
    const gb = b[E.geste] || "";
    let base;
    if (ga !== gb) base = ga > gb ? a : b;
    else if (a[E.attente] !== b[E.attente]) base = a[E.attente] > b[E.attente] ? a : b;
    else if (a[E.boite] !== b[E.boite]) base = a[E.boite] < b[E.boite] ? a : b;
    else base = JSON.stringify(a) >= JSON.stringify(b) ? a : b;
    const e = base.slice();
    e[E.gagnee] = plusAncienne(a[E.gagnee], b[E.gagnee]);
    [E.tentes, E.perdue, E.lecon, E.arrets, E.retours].forEach(i => { e[i] = Math.max(a[i], b[i]); });
    return normaliserEtoile(e);
  }

  function fusionner(premier, second) {
    const a = normaliser(premier);
    const b = normaliser(second);
    if (a.epoque !== b.epoque) return a.epoque > b.epoque ? a : b;
    const f = creer();
    f.epoque = a.epoque;
    CODES.forEach(code => {
      const ea = a.etoiles[code];
      const eb = b.etoiles[code];
      if (ea && eb) f.etoiles[code] = fusionnerEtoiles(ea, eb);
      else if (ea || eb) f.etoiles[code] = (ea || eb).slice();
      // Fait par fait : le geste le plus récent ; le même jour, la boîte la
      // plus basse, puis l'échéance la plus proche.
      const fa = a.faits[code];
      const fb = b.faits[code];
      if (!f.etoiles[code] || f.etoiles[code][E.boite] === 0 || (!fa && !fb)) return;
      const tous = {};
      [...new Set(Object.keys(fa || {}).concat(Object.keys(fb || {})))].sort().forEach(k => {
        const x = fa && fa[k];
        const y = fb && fb[k];
        if (!x || !y) { tous[k] = (x || y).slice(); return; }
        const gx = x[2] || "";
        const gy = y[2] || "";
        tous[k] = (gx !== gy ? (gx > gy ? x : y) : x[0] !== y[0] ? (x[0] < y[0] ? x : y) : x[1] <= y[1] ? x : y).slice();
      });
      f.faits[code] = tous;
    });
    f.ceintures = a.ceintures.map((d, k) => plusAncienne(d, b.ceintures[k]));
    ranger(f, listes(a).concat(listes(b)));
    return normaliser(f);
  }

  // ---------------------------------------------------------------- les séances

  function idLibre(parcours, tirage) {
    const p = normaliser(parcours);
    const pris = new Set(listes(p).map(s => s[I.id]));
    let id = Number.isInteger(tirage) && tirage >= 1 && tirage <= ID_MAX ? tirage : 1 + Math.floor(Math.random() * ID_MAX);
    while (pris.has(id)) id = id >= ID_MAX ? 1 : id + 1;
    return id;
  }

  // Le plus grand ordre connu, plus un ; à la borne, les ordres sont
  // d'abord resserrés 1, 2, 3… dans le même ordre. Modifie p.
  function ordreSuivant(p) {
    let plusGrand = 0;
    listes(p).forEach(s => { if (s[I.ordre] > plusGrand) plusGrand = s[I.ordre]; });
    if (plusGrand < ORDRE_MAX) return plusGrand + 1;
    const rangees = listes(p).slice().sort(avant);
    rangees.forEach((s, i) => { s[I.ordre] = i + 1; });
    ranger(p, rangees);
    return rangees.length + 1;
  }

  function seanceDeId(p, id) {
    return listes(p).find(s => s[I.id] === id) || null;
  }

  // Note la séance en cours (`seance` : {id, ordre?, jour?, posees, justes,
  // tentes, reussis, lecons, gagnees, perdues, secondes}). Une séance déjà
  // connue (même identifiant) garde son ORDRE et son JOUR. Rend {parcours,
  // ordre, jour}.
  function noterSeance(parcours, seance, jour) {
    const p = normaliser(parcours);
    const s = seance || {};
    const id = entier(s.id, 1, ID_MAX, null);
    if (id === null || id !== s.id) return {parcours: p, ordre: null, jour: null};
    const deja = seanceDeId(p, id);
    let ordre;
    let leJour;
    if (deja) { ordre = deja[I.ordre]; leJour = deja[I.jour]; }
    else if (Number.isInteger(s.ordre) && s.ordre >= 1 && s.ordre <= ORDRE_MAX) { ordre = s.ordre; leJour = dateOuNull(s.jour) || dateOuNull(jour) || jourLocal(); }
    else { ordre = ordreSuivant(p); leJour = dateOuNull(jour) || jourLocal(); }
    const n = (v, i) => entier(v, BORNES_SEANCE[i][0], BORNES_SEANCE[i][1], 0);
    const ligne = normaliserSeance([leJour, n(s.posees, 1), n(s.justes, 2), n(s.tentes, 3), n(s.reussis, 4), n(s.lecons, 5), n(s.gagnees, 6), n(s.perdues, 7),
      n(Math.round(Number(s.secondes) || 0), 8), id, ordre]);
    const autres = listes(p).filter(l => l[I.id] !== id);
    ranger(p, autres.concat([ligne]));
    return {parcours: p, ordre, jour: leJour};
  }

  // Les secondes de travail déjà notées ce jour-là (toutes ses séances).
  function secondesDuJour(parcours, jour) {
    return listes(normaliser(parcours)).filter(s => s[I.jour] === jour).reduce((t, s) => t + s[I.secondes], 0);
  }

  // ---------------------------------------------------------- l'état des étoiles

  function etoileDe(parcours, code) {
    const e = parcours.etoiles[code];
    return e ? e.slice() : etoileVide();
  }

  function poser(p, code, e) {
    if (!MOTIF_ETOILE.test(code)) return p;
    const propre = normaliserEtoile(e);
    if (propre && !estEtoileVide(propre)) p.etoiles[code] = propre;
    else delete p.etoiles[code];
    const range = {};
    CODES.forEach(c => { if (p.etoiles[c]) range[c] = p.etoiles[c]; });
    p.etoiles = range;
    if (p.faits[code] && (!p.etoiles[code] || p.etoiles[code][E.boite] === 0)) delete p.faits[code];
    return p;
  }

  function estTenue(parcours, code) {
    return etoileDe(parcours, code)[E.boite] > 0;
  }
  // « À voir en classe » : la leçon s'est arrêtée trois fois sans la donner.
  function aVoirEnClasse(e) {
    return e[E.boite] === 0 && e[E.arrets] >= SEUILS.apprends.arrets;
  }

  // La carte d'une ligne (`codes` : ses étoiles, dans l'ordre) : pour chaque
  // étoile, « gagnee » (tenue), « aGagner » (ouverte) ou « fermee ». La
  // première est ouverte ; la suivante s'ouvre quand celle d'avant a été
  // gagnée une fois (même perdue depuis). « À voir en classe » : elle reste
  // fermée (`SEUILS.apprends.ouvreLaSuite`).
  function etatsDeLaLigne(parcours, codes) {
    const p = normaliser(parcours);
    let ouverte = true;
    return (codes || []).map(code => {
      const e = etoileDe(p, code);
      const etat = e[E.boite] > 0 ? "gagnee" : ouverte ? "aGagner" : "fermee";
      ouverte = ouverte && (Boolean(e[E.gagnee]) || (SEUILS.apprends.ouvreLaSuite && aVoirEnClasse(e)));
      return {code, etat, perdue: e[E.boite] === 0 && Boolean(e[E.gagnee]), boite: e[E.boite], echeance: e[E.echeance], tentes: e[E.tentes], lecon: e[E.lecon],
        aVoir: aVoirEnClasse(e)};
    });
  }

  // « Continuer » : l'étoile que la carte propose. `lignes` : toutes les
  // lignes de la carte, dans l'ordre des ceintures ([{palier, codes}]). La
  // première étoile ouverte de la première ceinture pas finie, ligne par
  // ligne ; une étoile dont le « Je tente » vient d'être raté, ou « à voir
  // en classe », passe après les autres étoiles ouvertes de sa ceinture.
  // `eviter` : l'étoile qu'on vient de jouer (on ne la repropose pas tout de
  // suite s'il y en a une autre).
  function etoileSuivante(parcours, lignes, {eviter = null} = {}) {
    const p = normaliser(parcours);
    const paliers = [...new Set((lignes || []).map(l => l.palier))];
    for (const n of paliers) {
      const ouvertes = [];
      (lignes || []).filter(l => l.palier === n).forEach(l => {
        const o = etatsDeLaLigne(p, l.codes).find(x => x.etat === "aGagner");
        if (o) ouvertes.push(o);
      });
      if (!ouvertes.length) continue;
      const poids = o => (o.code === eviter ? 4 : 0) + (o.aVoir ? 2 : 0) + (o.tentes > 0 ? 1 : 0);
      const tri = ouvertes.map((o, k) => ({o, k})).sort((x, y) => poids(x.o) - poids(y.o) || x.k - y.k);
      const choix = tri[0].o;
      // Ce que « Continuer » lance : la leçon si « Je tente » a déjà été
      // raté ou si la leçon est commencée ; sinon « Je tente ».
      return {code: choix.code, palier: n, action: choix.lecon === 1 || (choix.tentes > 0 && choix.lecon !== 2) ? "apprends" : "tente"};
    }
    return null;
  }

  // ---------------------------------------------------------- les gestes
  // Chacun rend un parcours NEUF.

  // L'étoile est gagnée (par « Je tente » : `parTente`, ou par la leçon).
  // Rend {parcours, duPremierCoup}.
  // `faits` : pour une étoile par cœur, la liste de ses faits ; chacun entre
  // dans la même boîte que l'étoile. `parJour` : quand l'étoile a plus de
  // faits que cela (20 repères et noms, 25 relations), ils reviennent par
  // paquets de `parJour`, un paquet par jour — pas tous le lendemain.
  function gagner(parcours, code, jour, {parTente = false, faits = null, parJour = 0} = {}) {
    const p = normaliser(parcours);
    const e = etoileDe(p, code);
    if (!MOTIF_ETOILE.test(code) || e[E.boite] > 0) return {parcours: p, duPremierCoup: false};
    const duPremierCoup = parTente && e[E.tentes] === 0 && e[E.perdue] === 0 && e[E.lecon] === 0 && !e[E.gagnee];
    const b = SEUILS.boites;
    e[E.boite] = duPremierCoup ? b.duPremierCoup : b.entree;
    e[E.echeance] = ajouterJours(jour, b.delais[e[E.boite] - 1]);
    if (!e[E.gagnee]) e[E.gagnee] = jour;
    if (!parTente) e[E.lecon] = 2;
    e[E.sorte] = 0;
    e[E.attente] = 0;
    e[E.geste] = jour;
    poser(p, code, e);
    if (Array.isArray(faits) && faits.length && p.etoiles[code]) {
      const f = {};
      const n = entier(parJour, 0, FAITS_MAX, 0);
      faits.forEach((k, i) => { f[k] = [e[E.boite], n ? ajouterJours(e[E.echeance], Math.floor(i / n)) : e[E.echeance], jour]; });
      const propres = normaliserFaits(f);
      if (propres) p.faits[code] = propres;
    }
    return {parcours: p, duPremierCoup};
  }

  // La liste des faits d'une étoile par cœur TENUE, remise d'accord avec
  // celle du jour : un fait neuf (la liste a grandi, ou l'étoile vient d'un
  // parcours d'avant les boîtes par fait) entre dans la boîte de l'étoile,
  // dû comme elle ; un fait qui n'existe plus s'en va.
  function completerFaits(parcours, code, faits, jour) {
    const p = normaliser(parcours);
    const e = etoileDe(p, code);
    if (e[E.boite] === 0 || !Array.isArray(faits) || !faits.length) return p;
    const avant = p.faits[code] || {};
    const f = {};
    faits.forEach(k => { f[k] = avant[k] ? avant[k] : [e[E.boite], e[E.echeance], e[E.geste] || jour]; });
    const propres = normaliserFaits(f);
    if (!propres) return p;
    p.faits[code] = propres;
    return poser(p, code, deriver(e, propres));
  }

  // Un fait repassé dans « Mes conversions du jour » : juste, il monte d'une
  // boîte ; faux, il retombe en boîte 1 et revient demain. L'étoile reste.
  function noterFait(parcours, code, fait, juste, jour) {
    const p = normaliser(parcours);
    const e = etoileDe(p, code);
    const f = p.faits[code];
    if (e[E.boite] === 0 || !f || !f[fait]) return p;
    const b = SEUILS.boites;
    const boite = juste ? Math.min(b.nombre, f[fait][0] + 1) : 1;
    f[fait] = [boite, ajouterJours(jour, b.delais[boite - 1]), jour];
    e[E.retours] = Math.min(SEUILS.retours, e[E.retours] + 1);
    e[E.geste] = jour;
    return poser(p, code, deriver(e, f));
  }
  // Les faits d'une étoile : [{fait, boite, echeance}], [] si elle n'en a pas.
  function faitsDeLEtoile(parcours, code) {
    const f = normaliser(parcours).faits[code] || {};
    return Object.keys(f).map(k => ({fait: k, boite: f[k][0], echeance: f[k][1]}));
  }

  // Un « Je tente » raté : rien ne se ferme, le compte sert à « Continuer »
  // et au professeur.
  function noterTenteRate(parcours, code, jour) {
    const p = normaliser(parcours);
    const e = etoileDe(p, code);
    if (e[E.boite] > 0) return p;
    e[E.tentes] = Math.min(SEUILS.compteur, e[E.tentes] + 1);
    e[E.geste] = jour;
    return poser(p, code, e);
  }

  // La leçon : ouverte (« commencee »), ou arrêtée sur « On continue
  // demain » (« arretee »), ou finie (« finie » : elle ne donne plus
  // l'étoile depuis le 06/12/2026, « Continuer » mène alors à « Je tente »).
  // Une leçon rouverte après avoir été finie redevient « commencée ».
  function noterLecon(parcours, code, quoi, jour) {
    const p = normaliser(parcours);
    const e = etoileDe(p, code);
    if (e[E.boite] > 0) return p;
    if (quoi === "finie") e[E.lecon] = 2;
    else if (quoi === "commencee" || e[E.lecon] === 0) e[E.lecon] = 1;
    if (quoi === "arretee") e[E.arrets] = Math.min(SEUILS.apprends.max, e[E.arrets] + 1);
    e[E.geste] = jour;
    return poser(p, code, e);
  }

  // ---------------------------------------------------------- les retours

  // Le jour où une étoile tenue revient, vu d'aujourd'hui : un dernier geste
  // daté APRÈS aujourd'hui vient d'une horloge fausse (ou d'une donnée
  // trafiquée) : l'étoile est due tout de suite.
  function dueLe(e, jour) {
    if (e[E.boite] === 0) return null;
    return e[E.geste] && e[E.geste] > jour ? jour : e[E.echeance];
  }

  // Les étoiles qui reviennent ce jour-là : la plus anciennement due
  // d'abord, puis dans l'ordre des rangs.
  function retoursDus(parcours, jour) {
    const p = normaliser(parcours);
    return CODES.filter(c => {
      const d = dueLe(etoileDe(p, c), jour);
      return d && d <= jour;
    }).sort((x, y) => {
      const dx = dueLe(etoileDe(p, x), jour);
      const dy = dueLe(etoileDe(p, y), jour);
      return dx === dy ? RANG[x] - RANG[y] : (dx < dy ? -1 : 1);
    });
  }

  // Mes conversions du jour : le paquet (10 étoiles au plus) et ce qui
  // reste après lui. Pour chaque étoile : {code, numero (ses retours déjà
  // finis : la sorte à tour de rôle), sorte (le rang, à partir de 1, de la
  // sorte ratée la dernière fois, 0 sinon), attente (la 2e question attend)}.
  function paquetDuJour(parcours, jour) {
    const p = normaliser(parcours);
    const dus = retoursDus(p, jour);
    const item = code => {
      const e = etoileDe(p, code);
      // (Une étoile par cœur : ses faits dus, le plus anciennement dû d'abord.)
      const f = p.faits[code];
      const faits = f ? Object.keys(f).filter(k => f[k][1] <= jour || (f[k][2] && f[k][2] > jour)).sort((x, y) => (f[x][1] === f[y][1] ? (x < y ? -1 : 1) : f[x][1] < f[y][1] ? -1 : 1)) : null;
      return {code, numero: e[E.retours], sorte: e[E.sorte], attente: e[E.attente] === 1, complet: e[E.boite] >= SEUILS.boites.complet, faits};
    };
    return {paquet: dus.slice(0, SEUILS.paquet).map(item), reste: Math.max(0, dus.length - SEUILS.paquet), total: dus.length};
  }

  // Un retour, pas à pas. `issue` :
  //   "juste"     la question est juste : l'étoile monte d'une boîte ;
  //   "attend"    la question est fausse : la 2e de la même sorte attend
  //               (`sorte` : son rang à partir de 1) ;
  //   "retrouve"  la 2e est juste : rien ne bouge, elle revient demain, et
  //               son prochain retour commencera par cette sorte ;
  //   "perdue"    la 2e est fausse aussi : l'étoile part.
  function noterRetour(parcours, code, issue, jour, sorte = 0) {
    const p = normaliser(parcours);
    const e = etoileDe(p, code);
    if (e[E.boite] === 0) return p;
    // (Une étoile par cœur bouge fait par fait : `noterFait`.)
    if (p.faits[code]) return p;
    const b = SEUILS.boites;
    if (issue === "juste") {
      e[E.boite] = Math.min(b.nombre, e[E.boite] + 1);
      e[E.echeance] = ajouterJours(jour, b.delais[e[E.boite] - 1]);
      e[E.retours] = Math.min(SEUILS.retours, e[E.retours] + 1);
      e[E.sorte] = 0;
      e[E.attente] = 0;
    } else if (issue === "attend") {
      e[E.sorte] = entier(sorte, 1, SEUILS.sortes, 1);
      e[E.attente] = 1;
    } else if (issue === "retrouve") {
      e[E.echeance] = ajouterJours(jour, 1);
      e[E.retours] = Math.min(SEUILS.retours, e[E.retours] + 1);
      if (!e[E.sorte]) e[E.sorte] = entier(sorte, 0, SEUILS.sortes, 0);
      e[E.attente] = 0;
    } else if (issue === "perdue") {
      e[E.boite] = 0;
      e[E.echeance] = null;
      e[E.perdue] = Math.min(SEUILS.compteur, e[E.perdue] + 1);
      e[E.retours] = Math.min(SEUILS.retours, e[E.retours] + 1);
      e[E.sorte] = 0;
      e[E.attente] = 0;
    } else return p;
    e[E.geste] = jour;
    return poser(p, code, e);
  }

  // ------------------------------------------------------- les ceintures
  // `paliers` : {n: [codes]}. Une ceinture se gagne quand toutes les étoiles
  // de son palier sont tenues en même temps ; gagnée, elle reste.
  function majCeintures(parcours, paliers, jour) {
    const p = normaliser(parcours);
    const nouvelles = [];
    Object.keys(paliers || {}).map(Number).sort((a, b) => a - b).forEach(n => {
      const codes = paliers[n] || [];
      if (n < 1 || n > 6 || p.ceintures[n - 1] || !codes.length) return;
      if (codes.every(c => estTenue(p, c))) { p.ceintures[n - 1] = jour; nouvelles.push(n); }
    });
    return {parcours: p, nouvelles};
  }

  function ceintures(parcours, paliers) {
    const p = normaliser(parcours);
    return Object.keys(paliers || {}).map(Number).sort((a, b) => a - b).map(n => {
      const codes = paliers[n] || [];
      const tenues = codes.filter(c => estTenue(p, c)).length;
      return {n, total: codes.length, tenues, gagnee: Boolean(p.ceintures[n - 1]), jour: p.ceintures[n - 1] || null};
    });
  }

  // ------------------------------------------------------- « Je tente »
  // `resultats` : [true/false…] (« Je ne sais pas » : false). On va au bout ;
  // l'étoile est gagnée avec `fauxPermis` erreurs au plus.
  function suivreTente(resultats, total, fauxPermis) {
    const r = Array.isArray(resultats) ? resultats : [];
    const erreurs = r.filter(x => !x).length;
    const fini = r.length >= total;
    return {justes: r.length - erreurs, erreurs, fini, reussi: fini && erreurs <= fauxPermis, perdu: erreurs > fauxPermis, pourGagner: Math.max(0, total - fauxPermis)};
  }

  // ------------------------------------------------------- À toi (la leçon)
  // `reponses` : [{juste, outil: "outil" | "image" | "aucun", jnsp?}].
  // « Je ne sais pas » (jnsp) compte comme une erreur et ramène l'outil.
  // Réussi : 5 justes parmi les 6 dernières réponses données sans aide (la
  // fenêtre est gardée quand une aide revient pour une question).
  function suivreEntrainement(reponses) {
    const liste = Array.isArray(reponses) ? reponses.filter(Boolean) : [];
    const {avecOutil, sansOutil, fenetre, erreurs, maximum} = SEUILS.entraine;
    let outil = "outil";
    let outilDuDebut = true;
    let justesAvecAide = 0;
    let erreursDeSuite = 0;
    let sansAide = [];
    liste.forEach(r => {
      if (r.outil === "aucun") sansAide.push(Boolean(r.juste && !r.jnsp));
      if (r.juste && !r.jnsp) {
        erreursDeSuite = 0;
        if (r.outil !== "aucun") justesAvecAide += 1;
        if (outil === "outil" && outilDuDebut) {
          if (justesAvecAide >= avecOutil) { outil = "image"; justesAvecAide = 0; outilDuDebut = false; }
        } else if (outil === "outil") outil = "image";
        else if (outil === "image" && (justesAvecAide >= avecOutil || sansAide.length)) { outil = "aucun"; justesAvecAide = 0; }
      } else {
        erreursDeSuite += 1;
        justesAvecAide = 0;
        // Une erreur avec l'outil sous les yeux garde l'outil. Ailleurs : une
        // erreur ramène l'image (pour une question), deux de suite l'outil ;
        // « Je ne sais pas » ramène l'outil — et la fenêtre repart alors de
        // zéro : l'élève a eu besoin de l'outil.
        if (outil !== "outil") {
          outilDuDebut = false;
          outil = r.jnsp || erreursDeSuite >= erreurs ? "outil" : "image";
          if (outil === "outil") sansAide = [];
        }
      }
    });
    const derniers = sansAide.slice(-fenetre);
    const justes = derniers.filter(Boolean).length;
    const reussi = justes >= sansOutil;
    return {outil, reussi, fini: reussi || liste.length >= maximum, total: liste.length, justes, objectif: sansOutil, fenetre};
  }

  // « À toi » d'une étoile (05/12/2026, choix de Gwenaël : « l'outil une fois
  // par sorte ») : l'aide suit la SORTE de question, plus la place dans la
  // série. `sortes` : les sortes de la leçon, de la plus facile à la plus
  // difficile (G.lecon) ; `reponses` : [{juste, outil, sorte, jnsp?}].
  //   1. Le début aidé : la première question de chaque sorte avec son
  //      outil (deux fois au moins), puis l'image jusqu'à 4 questions aidées
  //      en tout (2 sortes : outil, outil, image, image, comme avant). Une
  //      erreur garde la sorte et donne l'outil.
  //   2. Sans aide : les sortes passent à tour de rôle. Une erreur ramène
  //      l'image SUR LA MÊME SORTE ; deux de suite, ou « Je ne sais pas »,
  //      son outil (la fenêtre repart alors de zéro).
  // Réussi : chaque sorte juste sans aide, et `objectif` justes (5, ou le
  // nombre de sortes s'il y en a plus) parmi les `objectif + 1` dernières
  // réponses sans aide. Rend aussi `sorte` : la sorte de la question à poser.
  function suivreLecon(reponses, sortes) {
    const liste = Array.isArray(reponses) ? reponses.filter(Boolean) : [];
    const ids = Array.isArray(sortes) && sortes.length ? sortes.slice() : ["?"];
    const n = ids.length;
    const {avecOutil, sansOutil, erreurs, maximum} = SEUILS.entraine;
    const objectif = Math.max(sansOutil, n);
    const fenetre = objectif + 1;
    const plan = ids.map(id => [id, "outil"]);
    while (plan.length < avecOutil) plan.push([ids[plan.length % n], "outil"]);
    for (let k = 0; plan.length < 2 * avecOutil; k += 1) plan.push([ids[n - 1 - (k % n)], "image"]);
    let pas = 0;
    let retour = null;
    let erreursDeSuite = 0;
    let tour = 0;
    let sansAide = [];
    const couvertes = new Set();
    liste.forEach(r => {
      const juste = Boolean(r.juste && !r.jnsp);
      if (pas < plan.length) {
        if (juste) pas += 1;
        else plan[pas] = [plan[pas][0], "outil"];
        return;
      }
      const sorte = ids.includes(r.sorte) ? r.sorte : ids[0];
      if (r.outil === "aucun") sansAide.push(juste);
      if (juste) {
        erreursDeSuite = 0;
        if (r.outil === "aucun") { couvertes.add(sorte); tour += 1; }
        retour = null;
        return;
      }
      erreursDeSuite += 1;
      couvertes.delete(sorte);
      const outil = r.jnsp || erreursDeSuite >= erreurs || r.outil === "outil" || (retour && retour.outil === "outil") ? "outil" : "image";
      if (outil === "outil" && !(retour && retour.outil === "outil")) { sansAide = []; couvertes.clear(); }
      retour = {sorte, outil};
    });
    const justes = sansAide.slice(-fenetre).filter(Boolean).length;
    const reussi = pas >= plan.length && !retour && justes >= objectif && ids.every(id => couvertes.has(id));
    let suite;
    if (pas < plan.length) suite = {sorte: plan[pas][0], outil: plan[pas][1]};
    else if (retour) suite = retour;
    else suite = {sorte: ids.find(id => !couvertes.has(id)) || ids[tour % n], outil: "aucun"};
    return {outil: suite.outil, sorte: suite.sorte, reussi, fini: reussi || liste.length >= maximum, total: liste.length, justes, objectif, fenetre};
  }

  // ---------------------------------------------------------- ce qu'on lit

  function tenues(parcours, codes) {
    const p = normaliser(parcours);
    return (codes || CODES).filter(c => estTenue(p, c));
  }

  // Le poids du parcours pour le serveur : clés (à tous les niveaux) et
  // octets du JSON (bornes du serveur : 2 000 clés, 40 000 octets).
  function mesurer(parcours) {
    const p = normaliser(parcours);
    let cles = 0;
    const compter = o => {
      if (o && typeof o === "object" && !Array.isArray(o)) Object.keys(o).forEach(k => { cles += 1; compter(o[k]); });
    };
    compter(p);
    return {cles, octets: new TextEncoder().encode(JSON.stringify(p)).length};
  }

  // Ce que verra la page du professeur (lot 5 ; gardé simple ici).
  function resumeProf(parcours, {aujourdhui} = {}) {
    const p = normaliser(parcours);
    const etoiles = CODES.map(code => {
      const e = etoileDe(p, code);
      return {code, tenue: e[E.boite] > 0, boite: e[E.boite], solide: e[E.boite] >= SEUILS.boites.solide, echeance: e[E.echeance], gagnee: e[E.gagnee],
        tentesRates: e[E.tentes], perdue: e[E.perdue], lecon: e[E.lecon], aVoirEnClasse: aVoirEnClasse(e)};
    });
    const toutes = listes(p);
    return {etoiles, tenues: etoiles.filter(e => e.tenue).length, solides: etoiles.filter(e => e.solide).length, total: CODES.length,
      ceintures: p.ceintures.slice(), derniere: toutes.length ? toutes[toutes.length - 1][I.jour] : null,
      enRetard: aujourdhui ? retoursDus(p, aujourdhui).length : 0};
  }

  // ---------------------------------------------------------- le stockage
  // Sans code : sur l'appareil, sous mathsgo-defi-conversions-parcours.
  function charger(stockage) {
    try {
      const brut = stockage && stockage.getItem(CLE_STOCKAGE);
      return normaliser(brut ? JSON.parse(brut) : null);
    } catch (e) {
      return creer();
    }
  }
  function sauver(stockage, parcours) {
    try {
      if (stockage) stockage.setItem(CLE_STOCKAGE, JSON.stringify(normaliser(parcours)));
      return true;
    } catch (e) {
      return false;
    }
  }
  // « Effacer mon historique » (visiteur sans code) : l'époque monte, rien
  // d'autre ne reste.
  function effacer(stockage) {
    try {
      const avantEffacer = charger(stockage);
      const p = creer();
      p.epoque = Math.min(ORDRE_MAX, avantEffacer.epoque + 1);
      if (stockage) stockage.setItem(CLE_STOCKAGE, JSON.stringify(p));
      return p;
    } catch (e) {
      return creer();
    }
  }

  return Object.freeze({
    VERSION,
    APPLI,
    CLE_STOCKAGE,
    CODES,
    RANG,
    SEUILS,
    I,
    E,
    ID_MAX,
    ORDRE_MAX,
    MOTIF_ETOILE,
    creer,
    normaliser,
    estVide,
    cloner,
    fusionner,
    idLibre,
    noterSeance,
    seanceDeId,
    secondesDuJour,
    listes: parcours => listes(normaliser(parcours)),
    etoileDe: (parcours, code) => etoileDe(normaliser(parcours), code),
    estTenue: (parcours, code) => estTenue(normaliser(parcours), code),
    etatsDeLaLigne,
    etoileSuivante,
    gagner,
    noterTenteRate,
    noterLecon,
    completerFaits,
    noterFait,
    faitsDeLEtoile,
    retoursDus,
    paquetDuJour,
    noterRetour,
    majCeintures,
    ceintures,
    suivreTente,
    suivreEntrainement,
    suivreLecon,
    tenues,
    mesurer,
    resumeProf,
    charger,
    sauver,
    effacer,
    dateOuNull,
    jourLocal,
    ajouterJours
  });
});
