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
//   {version: 4, epoque, etoiles: {code: [11 valeurs]}, ceintures: [6 dates
//   ou null], seances: {"1": [11 valeurs], …}, rates: {"1": [21 entiers],
//   …}} — `rates` : lot F (12/12/2026), les 100 dernières réponses fausses
//   (voir « les réponses fausses ») ; la version 3 n'en a pas et se relit
//   sans rien perdre. La version 4 a sa propre case dans l'appareil
//   (CLE_STOCKAGE), celle de la version 3 est relue (correctif après Codex).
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
// LE SERVEUR DE SUIVI (lot 5, 06/12/2026). L'élève venu de Mon espace (un
// billet #b=… échangé contre son code, jamais le code dans l'adresse) a SA
// case sur l'appareil (la clé porte l'empreinte du code) et son parcours
// part au serveur sous « defi-conversions » : le client (creerClient) est
// celui d'Anzan, recopié — lecture, envoi groupé (700 ms), relances, conflit
// 409 puis fusion, sendBeacon à la fermeture, « C'est toujours toi ? » après
// dix minutes sans geste. Le serveur ne garde que ce qui est déclaré
// (_serveur/public/lib/applis.php) ; ce fichier est copié octet pour octet
// dans _serveur/public/prof/ (la tuile de Mon espace, Ma classe : carteEleve,
// resumeTuile, resumeSuivi, resumeProf). Sans code, rien ne change.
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

  const VERSION = 4;
  // (Lot F, 12/12/2026 : la version 3 se relit SANS RIEN PERDRE, `rates`
  // vide ; voir « les réponses fausses ».)
  const VERSION_SANS_RATES = 3;
  const APPLI = "defi-conversions";
  // Correctif après Codex du lot F (13/12/2026, bloquant 2) : la version 4
  // a SA case, à côté de celle de la version 3 (comme Défi calcul et
  // Anzan). Un onglet de version 3 resté ouvert refuse d'écrire sur une case
  // plus récente que lui : dans la même case, son geste se perdait au
  // rechargement. Il écrit maintenant dans SA case, que la version 4 relit
  // et fusionne (charger) ; un effacement fait par lui garde son époque.
  const CLE_STOCKAGE = "mathsgo-defi-conversions-parcours-4";
  const CLE_STOCKAGE_3 = "mathsgo-defi-conversions-parcours";
  // Lot 5 (06/12/2026) : le serveur de suivi. Sous un code, la case porte
  // l'empreinte du code ; son état d'envoi est rangé à côté ; le sel est
  // tiré une fois par appareil. Les clés d'onglet sont celles de toutes les
  // applis suivies, volontairement les mêmes (Défi tables, SPLAT!, Coffres,
  // Anzan, Défi calcul).
  const SUIVI_URL = "https://suivi.mathsgo.re";
  const CLE_SYNC = "mathsgo-defi-conversions-sync";
  const CLE_SEL = "mathsgo-defi-conversions-sel";
  const CLE_CODE = "mathsgo-suivi-code";
  const CLE_IDENTITE = "mathsgo-suivi-identite";
  const CLE_DERNIER_GESTE = "mathsgo-suivi-dernier-geste";

  // Les codes figés des étoiles et leurs rangs (1 à 54 : les étapes ; 55 à
  // 59 : les cinq étoiles coupées au lot 2 de la reprise ; 60 à 62 : les
  // trois étoiles de 3e « Problèmes de brevet », 06/12/2026 ; 63 : l'étoile
  // de 6e de « Plans et cartes » ; 64 : « Problèmes : prix et quantités »,
  // 6e, 24/12/2026).
  const CODES = Object.freeze(["R1", "R2", "P1", "C1", "C2", "D1", "Q1", "R3", "R4", "R5", "R6", "P2", "P3", "P4", "C3", "C4",
    "C5", "C6", "C7", "C8", "D2", "Q2", "R7", "R8", "R9", "A1", "A2", "D3", "Q3", "Q4", "A3", "V1", "D4", "D5", "Q5", "Q6",
    "A4", "R10", "V2", "V3", "V4", "Q7", "Q8", "D6", "G1", "P5", "P6", "Q9",
    "E1", "D7", "Q10", "A5", "C9", "Q11",
    "Q2b", "C9b", "D3b", "P6b", "Q9b",
    "Q9c", "Q9d", "Q9e",
    "Q11b",
    "Q9f"]);
  const RANG = {};
  CODES.forEach((c, i) => { RANG[c] = i + 1; });
  const MOTIF_ETOILE = /^(?:R(?:[1-9]|10)|P[1-6]|C[1-9]|A[1-5]|V[1-4]|D[1-7]|G1|Q(?:[1-9]|1[01])|E1|Q2b|C9b|D3b|P6b|Q9[b-f]|Q11b)$/;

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
    return {version: VERSION, epoque: 0, etoiles: {}, faits: {}, ceintures: [null, null, null, null, null, null], seances: {}, rates: {}};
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
  // d'une autre version (1 ou 2 : le couloir ; 5 : un moteur plus récent) se
  // lit vide, ÉPOQUE COMPRISE (relecture Codex du lot 5, point 4 : son époque
  // ne doit pas l'emporter sur un parcours sain à la fusion) ; ses octets
  // restent dans le stockage (voir sauver).
  function normaliser(brut) {
    const p = creer();
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) return p;
    // Une autre version (ancienne v1/v2 ou plus récente) : rien, et l'époque
    // 0, pour qu'un document qu'on ne sait pas lire ne gagne jamais une fusion
    // contre un parcours v3 (relecture Codex du lot 5, point 4). Ses octets
    // restent récupérables : sauver() les met de côté (v1/v2) ou n'y touche
    // pas (version plus récente).
    if (brut.version !== VERSION && brut.version !== VERSION_SANS_RATES) return p;
    p.epoque = entier(brut.epoque, 0, ORDRE_MAX, 0);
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
    ranger(p, propres);
    // Lot F : les réponses fausses (une version 3 n'en a pas).
    return rangerRates(p, brut.version === VERSION ? lireRates(brut.rates) : []);
  }

  function estVide(brut) {
    const p = normaliser(brut);
    return !Object.keys(p.etoiles).length && !Object.keys(p.seances).length && !Object.keys(p.rates).length && p.ceintures.every(c => !c);
  }

  function cloner(p) {
    return JSON.parse(JSON.stringify(p));
  }

  // ---------------------------------------------------------------- la fusion
  // La même dans les deux sens. Étoile par étoile : le geste le plus récent
  // gagne en bloc ; le même jour, le plus prudent (une 2e question qui
  // attend ; une étoile tenue plutôt que pas tenue, car c'est l'état
  // d'après ; puis la boîte la plus basse), puis un choix fixe sur le texte.
  // Ce qui ne recule jamais est gardé des deux côtés : le premier gain, les
  // compteurs, la leçon.
  function fusionnerEtoiles(a, b) {
    const ga = a[E.geste] || "";
    const gb = b[E.geste] || "";
    let base;
    if (ga !== gb) base = ga > gb ? a : b;
    else if (a[E.attente] !== b[E.attente]) base = a[E.attente] > b[E.attente] ? a : b;
    // Le même jour, l'étoile TENUE (boîte 1 à 7) l'emporte sur l'étoile pas
    // tenue (boîte 0) : ratée le matin, gagnée l'après-midi, c'est le gain
    // qui compte (2e relecture Codex, 07/12/2026). Retouches du 08/12/2026
    // (même relecture, « l'ordre des synchronisations change le résultat ») :
    // on regarde la boîte de chaque copie, plus la date du premier gain. Cette
    // date est fusionnée (la plus ancienne des deux) : une copie ratée
    // aujourd'hui pouvait en hériter d'une autre, et le résultat dépendait
    // alors de l'ordre des envois. La boîte, elle, vient toujours du même
    // geste que la date du geste : le choix ne dépend plus de l'ordre.
    else if ((a[E.boite] > 0) !== (b[E.boite] > 0)) base = a[E.boite] > 0 ? a : b;
    else if (a[E.boite] !== b[E.boite]) base = a[E.boite] < b[E.boite] ? a : b;
    // Le dernier départage ne regarde que ce qui vient en bloc de l'état
    // choisi — pas le premier gain ni les compteurs, eux-mêmes fusionnés :
    // sinon le regroupement des envois pouvait changer la sorte (relecture
    // Codex des cas rares, 08/12/2026).
    else {
      const propre = x => JSON.stringify([E.boite, E.echeance, E.sorte, E.attente, E.geste].map(i => x[i]));
      base = propre(a) >= propre(b) ? a : b;
    }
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
    rangerRates(f, listeRates(a).concat(listeRates(b)));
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
  // (24/12/2026 : `tours` = {image, seul}, l'ordre des sortes que donne
  // G.lecon : la sorte dont il reste un cas de « Je tente » à essayer. La
  // leçon s'allonge seulement pour cela, 12 questions au plus. Les sortes à
  // deux réponses au choix, que « Je tente » ne pose jamais, gardent leur
  // outil et une question sans aide. Avant, elles faisaient la moitié de
  // « À toi » dans R3 à R6.)
  // Les ronds d'« À toi » (24/12/2026) : une sorte est réussie quand sa part
  // des questions sans aide est juste, et sa dernière réponse aussi. Une
  // sorte qui ne vient qu'avec l'outil : sa dernière réponse est juste.
  function sortesReussies(reponses, sortes, tours = null) {
    const seul = tours && tours.seul && tours.seul.length ? tours.seul : sortes;
    return sortes.filter(id => {
      const siennes = (reponses || []).filter(r => r && r.sorte === id);
      const derniere = siennes[siennes.length - 1];
      if (!derniere || !derniere.juste || derniere.jnsp) return false;
      const part = seul.filter(x => x === id).length;
      return siennes.filter(r => r.juste && !r.jnsp && r.outil === "aucun").length >= part;
    });
  }
  function suivreLecon(reponses, sortes, {tours = null} = {}) {
    const liste = Array.isArray(reponses) ? reponses.filter(Boolean) : [];
    const ids = Array.isArray(sortes) && sortes.length ? sortes.slice() : ["?"];
    const n = ids.length;
    const {avecOutil, sansOutil, erreurs, maximum} = SEUILS.entraine;
    const seul = tours && tours.seul && tours.seul.length ? tours.seul : ids;
    const objectif = Math.max(sansOutil, n, tours ? seul.length : 0);
    // (Une leçon plus longue permet une erreur de plus : 7 justes sur 9.)
    const fenetre = objectif + (objectif >= 7 ? 2 : 1);
    const plan = ids.map(id => [id, "outil"]);
    while (plan.length < avecOutil) plan.push([ids[plan.length % n], "outil"]);
    const image = tours && tours.image && tours.image.length ? tours.image : ids.slice().reverse();
    for (let k = 0; plan.length < 2 * avecOutil; k += 1) plan.push([image[k % image.length], "image"]);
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
    else suite = {sorte: ids.find(id => !couvertes.has(id)) || seul[tour % seul.length], outil: "aucun"};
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
    const rates = ratesDe(p);
    return {etoiles, tenues: etoiles.filter(e => e.tenue).length, solides: etoiles.filter(e => e.solide).length, total: CODES.length,
      ceintures: p.ceintures.slice(), derniere: toutes.length ? toutes[toutes.length - 1][I.jour] : null,
      enRetard: aujourdhui ? retoursDus(p, aujourdhui).length : 0,
      // Lot F : les réponses fausses (de la plus récente) et leur résumé.
      rates, ceQuIlRate: ceQuIlRate(rates)};
  }

  // ------------------------------------------- les réponses fausses (lot F)
  //
  // Lot F de l'audit du 12/12/2026 (Gwenaël, 12/12 : « voir les erreurs
  // qu'ils font, voir où ça bloque ») : VERSION 4, une liste de plus,
  // `rates`, les 100 dernières réponses fausses de l'élève — la question, sa
  // réponse, la bonne, l'étoile, le jour, l'activité. Le professeur les voit
  // (resumeProf, `rates` et `ceQuIlRate`) ; l'élève ne voit rien de neuf.
  //
  // Le serveur ne garde AUCUN texte : une réponse fausse est une rangée de
  // 21 nombres, rangée comme une séance (`rates` : {"1": rangée, "2": …},
  // aux places 1, 2, 3… dans l'ordre du temps) :
  //   0      l'identifiant (1 à 999 999), tiré par la page ;
  //   1      l'ordre (1 à 1 000 000) : le plus grand ordre connu des
  //          réponses fausses, plus un (AGENTS.md, « Fusion des données ») ;
  //   2      l'étoile : son rang dans CODES (1 à 64) ;
  //   3      le jour (0 : le 01/01/2026 ; jamais pour ranger, seulement pour
  //          le dire) ;
  //   4      l'activité + 10 × la sorte de réponse : activité 1 « Je tente »,
  //          2 J'apprends (À toi), 3 « Je m'entraîne », 4 Mes conversions du
  //          jour ; réponse 0 écrite, 1 « Je ne sais pas », 2 donnée mais
  //          pas écrite ici (relier, ranger, cocher, un mot hors alphabet) ;
  //   5-12   la question, en MORCEAUX (huit nombres, trois morceaux chacun) ;
  //   13-16  la réponse donnée, en morceaux (quatre nombres) ;
  //   17-20  la bonne réponse, en morceaux (quatre nombres).
  // Un morceau est un caractère (un chiffre, un signe) ou un MOT de deux
  // listes fermées (MORCEAUX, puis MORCEAUX_2 derrière le morceau 99) : des
  // unités et les mots courts des questions de l'appli, aucun prénom. Une
  // question trop longue ou hors alphabet (un problème, un énoncé de repère)
  // est gardée SANS son texte : le professeur voit l'étoile, la réponse
  // donnée et la bonne (la page écrit d'abord la question en court,
  // `ecritureCourte` de defi_conversions.html : « 4,7 L = … cL »).
  // ON N'AJOUTE QU'AU BOUT des deux listes (98 au plus chacune), et on
  // n'insère jamais une étoile au milieu de CODES : une rangée déjà
  // enregistrée se relirait autrement.
  //
  // Les rangées suivent le modèle commun de fusion : union par identifiant,
  // l'ordre puis l'identifiant pour ranger, la borne (100) prise après le
  // tri. Correctif après Codex (13/12/2026, bloquant 1) : deux vues d'un
  // même identifiant, on garde la PLUS HAUTE dans ce même rangement (ordre,
  // identifiant, puis le texte de la rangée) — jamais une plus basse, qui
  // pouvait tomber sous la coupe d'un côté et pas de l'autre ; et les ordres
  // ne sont plus jamais resserrés (une vieille copie aux ordres hauts
  // reprenait le dessus) : à la borne des entiers (un million de réponses
  // fausses, jamais atteint), plus rien ne s'ajoute.
  const RATES = Object.freeze({garder: 100, taille: 21, question: 8, reponse: 4, base: 100, parNombre: 3,
    id: 0, ordre: 1, etoile: 2, jour: 3, quoi: 4, texte: 5, donnee: 13, attendue: 17});
  const ACTIVITES = Object.freeze({tente: 1, apprends: 2, entraine: 3, retour: 4});
  const SORTES_REPONSE = Object.freeze({ecrite: 0, jnsp: 1, nonEcrite: 2});
  const JOUR_ZERO = "2026-01-01";
  const JOURS_MAX = 99999;
  const NOMBRE_RATE_MAX = 999999;
  const ECHAPPE = 99;
  const MORCEAUX = Object.freeze(["",
    "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", " ", "…", "=", ",", "?", ":", "-", ".", "/", "⁄", "×", "+", "−", "÷", "€", "²", "³",
    "⁻", ";", "<", ">", "·", "≈", "«", "»", "¼", "½", "¾", "(", ")", "^", "m", "cm", "h", "de", "min", "dm", "L", "kg", "g", "km", "Une",
    "Un", "cL", "une", "Oui", "Non", "est", "le", "ce", "mesure", "mm", "environ", "s", "fois", "la", "a", "Le", "plus", "mL", "aire",
    "Qu'est", "t", "dL", "A", "en", "pèse", "La", "un", "c", "Quelle", "contient", "d'eau", "à", "volume", "Même", "et", "qui", "jours",
    "l'aire", "que", "ans", "mg", "ou", "périmètre", "longueur", "combien", "vraisemblable"]);
  const MORCEAUX_2 = Object.freeze(["",
    "petit", "je", "B", "durée", "Je", "heures", "Lequel", "Vrai", "Quel", "lait", "ha", "cg", "Est", "grand", "Volume", "d'environ",
    "brique", "c'est", "mois", "masse", "quart", "grande", "hL", "feuille", "riz", "heure", "voiture", "d'un", "dam", "du", "contenance",
    "terrain", "Combien", "moins", "petite", "tout", "carreaux", "figure", "dag", "long", "d'une", "Dans", "Faux", "bouteille", "des",
    "hm", "dg", "quelle", "unité", "piscine", "main", "semaines", "cube", "hauteur", "verre", "pièce", "En", "paquet", "µm", "hg",
    "canette", "Mo", "Aire", "daL", "veut", "dire", "dans", "siècles", "pour", "demie", "ko", "faux", "trombone", "Durée", "o", "quarts",
    "largeur", "au", "nm", "µg", "ng", "µL", "Go", "W", "kW", "MW", "GW", "Mm", "q", "trois", "deux", "d'heure", "demi", "milli", "centi",
    "kilo", "déci", "déca"]);
  const INDEX_MORCEAU = new Map(MORCEAUX.map((m, i) => [m, i]));
  const INDEX_MORCEAU_2 = new Map(MORCEAUX_2.map((m, i) => [m, i]));
  const LETTRE = /[A-Za-zµÀ-ÖØ-öø-ÿœŒ’']/;

  // Le texte rangé avant d'être mis en morceaux : les espaces qui groupent
  // les chiffres d'un nombre partent (« 2 000 » → « 2000 » ; la page du
  // professeur les remet), les espaces insécables deviennent des espaces, «
  // ’ » devient « ' ».
  function texteRange(texte) {
    return String(texte == null ? "" : texte)
      .replace(/(\d)[   ](?=\d{3}(?!\d))/g, "$1")
      .replace(/[  ]/g, " ").replace(/’/g, "'").replace(/\s+/g, " ").trim();
  }

  // Un texte en morceaux : la liste de leurs numéros (un mot de la deuxième
  // liste : ECHAPPE puis son numéro), ou null si un mot ou un caractère
  // n'est pas dans l'alphabet.
  function enMorceaux(texte) {
    const source = texteRange(texte);
    const morceaux = [];
    for (let i = 0; i < source.length;) {
      let bout;
      if (LETTRE.test(source[i])) {
        let fin = i;
        while (fin < source.length && LETTRE.test(source[fin])) fin += 1;
        bout = source.slice(i, fin);
      } else bout = String.fromCodePoint(source.codePointAt(i));
      if (INDEX_MORCEAU.has(bout) && bout) morceaux.push(INDEX_MORCEAU.get(bout));
      else if (INDEX_MORCEAU_2.has(bout) && bout) morceaux.push(ECHAPPE, INDEX_MORCEAU_2.get(bout));
      else return null;
      i += bout.length;
    }
    return morceaux;
  }

  // Des morceaux en `places` nombres (trois par nombre, base 100), ou null
  // s'ils n'y tiennent pas. Le dernier nombre entamé est complété de zéros.
  function emballer(morceaux, places) {
    if (!morceaux || morceaux.length > places * RATES.parNombre) return null;
    const nombres = new Array(places).fill(0);
    morceaux.forEach((m, i) => {
      const k = Math.floor(i / RATES.parNombre);
      nombres[k] = nombres[k] * RATES.base + m;
    });
    const reste = morceaux.length % RATES.parNombre;
    if (reste) nombres[Math.floor(morceaux.length / RATES.parNombre)] *= RATES.base ** (RATES.parNombre - reste);
    return nombres;
  }

  // Le texte de `nombres`, ou null si un nombre sort de ses bornes, si un
  // morceau n'existe pas, ou s'il en vient un après la fin.
  function deballer(nombres) {
    let texte = "";
    let fini = false;
    let echappe = false;
    for (const n of nombres) {
      if (!Number.isInteger(n) || n < 0 || n > NOMBRE_RATE_MAX) return null;
      for (let p = RATES.parNombre - 1; p >= 0; p -= 1) {
        const m = Math.floor(n / RATES.base ** p) % RATES.base;
        if (m === 0) { if (echappe) return null; fini = true; continue; }
        if (fini) return null;
        if (echappe) {
          if (m >= MORCEAUX_2.length) return null;
          texte += MORCEAUX_2[m];
          echappe = false;
          continue;
        }
        if (m === ECHAPPE) { echappe = true; continue; }
        if (m >= MORCEAUX.length) return null;
        texte += MORCEAUX[m];
      }
    }
    return echappe ? null : texte;
  }

  function indexDuJour(jour) {
    const [a, m, j] = jour.split("-").map(Number);
    return Math.round((Date.UTC(a, m - 1, j) - Date.UTC(2026, 0, 1)) / 86400000);
  }
  function jourDeIndex(n) {
    return ajouterJours(JOUR_ZERO, n);
  }

  // Correctif après la relecture Codex du 18/12/2026 : une durée en trois
  // morceaux, « 3 h 56 min 54 s », fait 13 morceaux pour 12 places ; la
  // réponse de l'élève et la bonne se perdaient (le professeur voyait
  // seulement « réponse fausse »). Quand un texte ne tient pas, on le range
  // SERRÉ : sans l'espace entre un nombre et le mot qui le suit, ni entre h
  // ou min et le nombre qui suit, ni autour de « × » (« 3h56min54s », 10
  // morceaux ; « 2,632×10^4m »). Même alphabet, même format : une page plus
  // ancienne relit la rangée sans la jeter. La lecture remet les espaces
  // (`aerer` : un texte rangé ne colle jamais un chiffre à une lettre).
  const serrer = texte => texteRange(texte).replace(/(\d) (?=[A-Za-zµ])/g, "$1").replace(/(\d)(h|min) (?=\d)/g, "$1$2").replace(/ × /g, "×");
  const aerer = texte => (texte ? texte.replace(/(\d)(?=[A-Za-zµ])/g, "$1 ").replace(/(^|[^A-Za-zµÀ-ÖØ-öø-ÿœŒ'’])(h|min)(?=\d)/g, "$1$2 ").replace(/(\S)×(?=\S)/g, "$1 × ") : texte);
  const emballerTexte = (texte, places) => emballer(enMorceaux(texte), places) || emballer(enMorceaux(serrer(texte)), places);

  // Une rangée lue : valide (une copie), ou null. Rien n'est réparé : une
  // rangée abîmée est écartée entière.
  function rangeeValide(brut) {
    if (!Array.isArray(brut) || brut.length !== RATES.taille) return null;
    const r = brut.map(v => (typeof v === "number" || (typeof v === "string" && /^\d+$/.test(v)) ? Number(v) : NaN));
    if (!r.every(v => Number.isInteger(v) && v >= 0 && v <= ORDRE_MAX)) return null;
    if (r[RATES.id] < 1 || r[RATES.id] > ID_MAX || r[RATES.ordre] < 1) return null;
    if (r[RATES.etoile] < 1 || r[RATES.etoile] > CODES.length) return null;
    if (r[RATES.jour] > JOURS_MAX) return null;
    const activite = r[RATES.quoi] % 10;
    const sorte = Math.floor(r[RATES.quoi] / 10);
    if (!Object.values(ACTIVITES).includes(activite) || !Object.values(SORTES_REPONSE).includes(sorte)) return null;
    const texte = deballer(r.slice(RATES.texte, RATES.donnee));
    const donnee = deballer(r.slice(RATES.donnee, RATES.attendue));
    const attendue = deballer(r.slice(RATES.attendue));
    if (texte === null || donnee === null || attendue === null) return null;
    // Correctif après Codex (bloquant 3) : une rangée doit être celle que le
    // moteur aurait écrite pour son texte. Des morceaux recollés que
    // l'écriture refuse (« Le » + « o » relus « Leo ») sont écartés.
    if (![[texte, RATES.texte, RATES.question], [donnee, RATES.donnee, RATES.reponse], [attendue, RATES.attendue, RATES.reponse]]
      .every(([t, debut, places]) => JSON.stringify(t === "" ? new Array(places).fill(0) : emballer(enMorceaux(t), places)) === JSON.stringify(r.slice(debut, debut + places)))) return null;
    // Une réponse « écrite » a un texte ; les autres n'en ont pas.
    if ((sorte === SORTES_REPONSE.ecrite) !== (donnee !== "")) return null;
    return r;
  }

  const avantRangee = (x, y) => {
    if (x[RATES.ordre] !== y[RATES.ordre]) return x[RATES.ordre] - y[RATES.ordre];
    if (x[RATES.id] !== y[RATES.id]) return x[RATES.id] - y[RATES.id];
    const a = JSON.stringify(x);
    const b = JSON.stringify(y);
    return a < b ? -1 : a > b ? 1 : 0;
  };

  // Range des rangées propres : une par identifiant (deux vues différentes :
  // la plus haute dans le rangement, le même choix dans tous les sens), dans
  // l'ordre du temps, les 100 plus récentes, aux places 1, 2, 3… Modifie p.
  function rangerRates(p, liste) {
    const parId = new Map();
    liste.forEach(r => {
      const deja = parId.get(r[RATES.id]);
      parId.set(r[RATES.id], deja && avantRangee(deja, r) >= 0 ? deja : r);
    });
    const triees = [...parId.values()].sort(avantRangee);
    p.rates = {};
    triees.slice(Math.max(0, triees.length - RATES.garder)).forEach((r, i) => { p.rates[String(i + 1)] = r.slice(); });
    return p;
  }

  function listeRates(p) {
    return Object.keys(p.rates || {}).map(Number).sort((a, b) => a - b).map(n => p.rates[String(n)]);
  }

  function lireRates(brut) {
    const objet = brut && typeof brut === "object" && !Array.isArray(brut) ? brut : {};
    const propres = [];
    Object.keys(objet).forEach(cle => {
      if (!/^[1-9]\d{0,2}$/.test(cle)) return;
      const r = rangeeValide(objet[cle]);
      if (r) propres.push(r);
    });
    return propres;
  }

  // La rangée d'une réponse fausse, ou null. `rate` : {code (l'étoile),
  // activite ("tente", "apprends", "entraine", "retour"), texte (la question,
  // écrite en court), donnee (sa réponse, écrite ; "" ou null), jnsp (« Je ne
  // sais pas »), attendue (la bonne, écrite)}.
  function rangeeDe(rate, jour, id, ordre) {
    if (!rate || typeof rate !== "object") return null;
    const etoile = RANG[rate.code];
    const activite = ACTIVITES[rate.activite];
    if (!etoile || !activite || !dateOuNull(jour)) return null;
    const j = indexDuJour(jour);
    if (j < 0 || j > JOURS_MAX) return null;
    const question = emballerTexte(rate.texte, RATES.question) || new Array(RATES.question).fill(0);
    const bonne = emballerTexte(rate.attendue, RATES.reponse) || new Array(RATES.reponse).fill(0);
    let sorte = SORTES_REPONSE.jnsp;
    let donnee = new Array(RATES.reponse).fill(0);
    if (!rate.jnsp) {
      const ecrite = texteRange(rate.donnee) ? emballerTexte(rate.donnee, RATES.reponse) : null;
      if (ecrite) { sorte = SORTES_REPONSE.ecrite; donnee = ecrite; } else sorte = SORTES_REPONSE.nonEcrite;
    }
    return rangeeValide([id, ordre, etoile, j, activite + 10 * sorte, ...question, ...donnee, ...bonne]);
  }

  // Une réponse fausse : la page l'appelle à chaque réponse fausse (« Je ne
  // sais pas » compris) de « Je tente », J'apprends (À toi, hors exemples),
  // « Je m'entraîne » et Mes conversions du jour. Rend le parcours (une
  // copie), la réponse ajoutée au bout ; rien ne change si elle ne s'écrit
  // pas. Rien d'autre ne bouge : ni étoile, ni séance. `tirage` : pour les
  // tests (l'identifiant voulu).
  function noterRate(parcours, rate, jour, {tirage} = {}) {
    const p = normaliser(parcours);
    const liste = listeRates(p);
    const pris = new Set(liste.map(r => r[RATES.id]));
    let id = Number.isInteger(tirage) && tirage >= 1 && tirage <= ID_MAX ? tirage : 1 + Math.floor(Math.random() * ID_MAX);
    while (pris.has(id)) id = id >= ID_MAX ? 1 : id + 1;
    const ordre = liste.reduce((m, r) => Math.max(m, r[RATES.ordre]), 0) + 1;
    if (ordre > ORDRE_MAX) return p;
    const rangee = rangeeDe(rate, jour, id, ordre);
    if (!rangee) return p;
    return rangerRates(p, liste.concat([rangee]));
  }

  // Le nombre d'un texte de réponse (« 4,7 », « 2 000 », « 4,7 cL »), en
  // millionièmes exacts, ou null : sert à reconnaître un décalage de
  // virgule. Correctif après Codex : le texte ENTIER doit être un nombre et
  // au plus une unité — « 1 h 3 min » ou « 10^8 µm » ne se lisent plus par
  // leur début.
  function nombreDe(texte) {
    const m = /^\s*(\d+)(?:,(\d{1,6}))?(?:\s*[A-Za-zµ²³€/]+)?\s*$/u.exec(String(texte).replace(/(\d)[   ](?=\d{3}(?!\d))/g, "$1"));
    if (!m) return null;
    return {entier: BigInt(m[1] + (m[2] || "").padEnd(6, "0")), echelle: 6};
  }
  // Vrai si `donnee` vaut `attendue` × 10, 100, 1 000… ou ÷ (et pas la même).
  function estDecalage(donnee, attendue) {
    const a = nombreDe(donnee);
    const b = nombreDe(attendue);
    if (!a || !b || a.entier === 0n || b.entier === 0n || a.entier === b.entier) return false;
    const [grand, petit] = a.entier > b.entier ? [a.entier, b.entier] : [b.entier, a.entier];
    if (grand % petit !== 0n) return false;
    let q = grand / petit;
    while (q % 10n === 0n) q /= 10n;
    return q === 1n;
  }

  // La grandeur d'une réponse, d'après son unité.
  const GRANDEURS = Object.freeze([
    ["aire", /(?:mm|cm|dm|m|dam|hm|km)²|\bha\b|\ba\b/u],
    ["volume", /³/u],
    ["vitesse", /km\/h|m\/s/u],
    ["longueur", /(?:^|[\s\d])(?:µm|nm|mm|cm|dm|m|dam|hm|km)(?:$|[\s,;])/u],
    ["masse", /(?:^|[\s\d])(?:µg|ng|mg|cg|dg|g|dag|hg|kg|t|q)(?:$|[\s,;])/u],
    ["contenance", /(?:^|[\s\d])(?:µL|mL|cL|dL|L|daL|hL)(?:$|[\s,;])/u],
    ["durée", /(?:^|[\s\d])(?:h|min|s|jours?|semaines?|mois|ans?|siècles?)(?:$|[\s,;])/u],
    ["argent", /€|(?:^|[\s\d])c(?:$|[\s,;])/u]]);
  function grandeurDe(texte) {
    const t = texteRange(texte);
    if (!t) return null;
    const g = GRANDEURS.find(([, motif]) => motif.test(t));
    return g ? g[0] : null;
  }

  // Les réponses fausses, à lire : de la plus récente à la plus ancienne,
  // {code, jour, activite, texte, donnee, attendue, jnsp, nonEcrite,
  // grandeur, decalage}. `texte` vaut "" quand la question n'a pas pu
  // s'écrire, `donnee` "" quand la réponse ne s'écrit pas.
  function ratesDe(p) {
    return listeRates(p).slice().reverse().map(r => {
      const sorte = Math.floor(r[RATES.quoi] / 10);
      const donnee = aerer(deballer(r.slice(RATES.donnee, RATES.attendue)));
      const attendue = aerer(deballer(r.slice(RATES.attendue)));
      return {etoile: CODES[r[RATES.etoile] - 1], jour: jourDeIndex(r[RATES.jour]), activite: r[RATES.quoi] % 10,
        texte: aerer(deballer(r.slice(RATES.texte, RATES.donnee))), donnee, attendue,
        jnsp: sorte === SORTES_REPONSE.jnsp, nonEcrite: sorte === SORTES_REPONSE.nonEcrite,
        grandeur: grandeurDe(attendue), decalage: sorte === SORTES_REPONSE.ecrite && estDecalage(donnee, attendue)};
    });
  }

  // Ce qu'il rate, sur les réponses fausses gardées : combien, depuis
  // quand, par grandeur et par étoile (du plus au moins), combien de « Je
  // ne sais pas », combien de décalages de virgule (sa réponse vaut la
  // bonne × ou ÷ 10, 100, 1 000…) parmi les réponses écrites.
  function ceQuIlRate(rates) {
    const compter = cle => {
      const m = new Map();
      rates.forEach(r => { const k = r[cle]; if (k) m.set(k, (m.get(k) || 0) + 1); });
      return [...m.entries()].map(([k, n]) => ({cle: k, n})).sort((x, y) => y.n - x.n || (x.cle < y.cle ? -1 : 1));
    };
    return {total: rates.length, depuis: rates.length ? rates[rates.length - 1].jour : null,
      parGrandeur: compter("grandeur"), parEtoile: compter("etoile"),
      jnsp: rates.filter(r => r.jnsp).length,
      ecrites: rates.filter(r => !r.jnsp && !r.nonEcrite).length,
      decalages: rates.filter(r => r.decalage).length};
  }

  // ------------------------------------------------- pour le serveur de suivi
  // (Lot 5, 06/12/2026.) Ce qui part au serveur : le parcours propre, rien
  // d'autre — des codes d'étoiles, des noms de faits, des entiers, des dates.
  function pourServeur(parcours) {
    return normaliser(parcours);
  }

  // La carte d'un élève, ceinture par ceinture, pour la tuile de Mon espace
  // et la page du professeur. `carte` : conversions_carte.js (la page le
  // donne ; ce fichier ne le charge pas). Seules les ceintures prêtes
  // comptent (celles que l'élève voit). Rend {ceintures: [{n, nom, classes,
  // total, tenues, gagnee, jour}], courant (la première ceinture pas
  // gagnée, sinon la dernière), portee (la plus haute ceinture gagnée, 0
  // sinon), tenues, total, dues (les étoiles qui reviennent `aujourdhui`)}.
  function carteEleve(parcours, carte, {aujourdhui} = {}) {
    const p = normaliser(parcours);
    const paliers = carte && Array.isArray(carte.PALIERS) ? carte.PALIERS.filter(x => typeof carte.palierPret !== "function" || carte.palierPret(x.n)) : [];
    const liste = paliers.map(x => {
      const codes = typeof carte.etoilesDuPalier === "function" ? carte.etoilesDuPalier(x.n).map(e => e.code) : [];
      const jour = p.ceintures[x.n - 1] || null;
      return {n: x.n, nom: x.ceinture, classes: x.classes, total: codes.length, tenues: codes.filter(c => estTenue(p, c)).length, gagnee: Boolean(jour), jour};
    });
    const courant = liste.find(c => !c.gagnee) || liste[liste.length - 1] || null;
    const gagnees = liste.filter(c => c.gagnee);
    return {
      ceintures: liste,
      courant: courant ? courant.n : null,
      portee: gagnees.length ? gagnees[gagnees.length - 1].n : 0,
      tenues: liste.reduce((t, c) => t + c.tenues, 0),
      total: liste.reduce((t, c) => t + c.total, 0),
      dues: dateOuNull(aujourdhui) ? retoursDus(p, aujourdhui).length : 0
    };
  }

  // La tuile de Mon espace : rien tant qu'aucune étoile n'est tenue et
  // qu'aucune ceinture n'est gagnée (une barre vide ressemble à un reproche,
  // la règle des autres applis) ; sinon la ceinture en cours et ses étoiles,
  // « Ceinture orange · 5 étoiles sur 17 ».
  function resumeTuile(parcours, carte) {
    const c = carteEleve(parcours, carte);
    if (!c.tenues && !c.portee) return {vide: true};
    const ici = c.ceintures.find(x => x.n === c.courant);
    const n = ici ? ici.tenues : 0;
    return {vide: false, ceinture: ici ? ici.n : null, nom: ici ? ici.nom : "", fait: n, total: ici ? ici.total : 0,
      texte: `${ici ? `Ceinture ${ici.nom} · ` : ""}${n} étoile${n > 1 ? "s" : ""} sur ${ici ? ici.total : 0}`, portee: c.portee};
  }

  // Le chantier « Suivre ses élèves » (lot S1) : la même réponse que les
  // autres moteurs suivis. Un jour de travail : une séance avec du travail
  // (une question posée, un « Je tente », une leçon finie, une minute de
  // travail). Une ligne par séance : {retours (questions de « Mes
  // conversions du jour »), justes, tentes, reussis, lecons, gagnees,
  // perdues, minutes}. À aider : rien (aucune règle décidée). À féliciter,
  // depuis lundi : une ceinture gagnée ({type: "ceinture", ceinture}) et les
  // étoiles gagnées pour la première fois ({type: "etoiles", etoiles}).
  function jourPlus(jour, nombre) {
    return ajouterJours(jour, nombre);
  }
  function lundiDu(jour) {
    const [a, m, j] = jour.split("-").map(Number);
    const d = new Date(Date.UTC(a, m - 1, j));
    return ajouterJours(jour, -((d.getUTCDay() + 6) % 7));
  }
  function resumeSuivi(parcours, options) {
    const o = typeof options === "string" ? {aujourdhui: options} : (options || {});
    const aujourdhui = dateOuNull(o.aujourdhui) || jourLocal();
    const p = normaliser(parcours);
    const lundi = lundiDu(aujourdhui);
    const debut = jourPlus(lundi, -21);
    const toutes = listes(p);
    const travail = s => s[I.posees] > 0 || s[I.tentes] > 0 || s[I.lecons] > 0 || s[I.gagnees] > 0 || s[I.secondes] >= 60;
    const faites = toutes.filter(s => travail(s) && s[I.jour] <= aujourdhui).sort((x, y) => (x[I.jour] < y[I.jour] ? -1 : x[I.jour] > y[I.jour] ? 1 : 0));
    const jours = [];
    faites.filter(s => s[I.jour] >= debut).forEach(s => {
      const ligne = {retours: s[I.posees], justes: s[I.justes], tentes: s[I.tentes], reussis: s[I.reussis], lecons: s[I.lecons],
        gagnees: s[I.gagnees], perdues: s[I.perdues], minutes: Math.round(s[I.secondes] / 60)};
      const dernierJour = jours[jours.length - 1];
      if (dernierJour && dernierJour.jour === s[I.jour]) dernierJour.lignes.push(ligne);
      else jours.push({jour: s[I.jour], lignes: [ligne]});
    });
    const feliciter = [];
    p.ceintures.forEach((jour, k) => { if (jour && jour >= lundi && jour <= aujourdhui) feliciter.push({type: "ceinture", ceinture: k + 1}); });
    const neuves = CODES.filter(c => { const g = etoileDe(p, c)[E.gagnee]; return g && g >= lundi && g <= aujourdhui; }).length;
    if (neuves) feliciter.push({type: "etoiles", etoiles: neuves});
    const dates = toutes.map(s => s[I.jour]).sort();
    return {
      appli: APPLI,
      aujourdhui,
      debut,
      connuDepuis: toutes.length >= SEUILS.seances && dates.length ? dates[0] : null,
      dernier: faites.length ? faites.map(s => s[I.jour]).sort().pop() : null,
      jours,
      aider: [],
      feliciter
    };
  }

  // ------------------------------------------------------------- empreintes
  //
  // Lot 5 : le rangement d'Anzan, de Défi tables (lot 8) et de Coffres,
  // recopié — la clé d'une case à code porte l'EMPREINTE du code, pas le
  // code : SHA-256 répété ITERATIONS_EMPREINTE fois de « sel:code », tronqué
  // à 16 caractères, le sel étant tiré une fois par appareil. Qui lit le
  // stockage d'une tablette n'en tire aucun code.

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
  // Sans code : la case de l'appareil, sous mathsgo-defi-conversions-parcours
  // (celle d'avant le lot 5, inchangée). Sous un code : la même clé suivie de
  // l'EMPREINTE du code (jamais le code en clair) — deux élèves sur une
  // tablette ont chacun leur case.

  function cleStockage(code, stockage, base = CLE_STOCKAGE) {
    const propre = normaliserCode(code || "");
    return codeValide(propre) ? base + ":" + empreinteCode(propre, selAppareil(stockage)) : base;
  }

  // La case de la version 3 (son contenu tel quel, et son parcours relu), ou
  // null. Ce qui en a été relu par CET onglet est noté : écrire la case de
  // la version 4 la remplace ensuite par une case de version 3 VIDE qui
  // porte l'époque de la version 4 (mise de côté une fois sous « <clé>:v3 »)
  // — sauf si un onglet de version 3 l'a changée depuis (elle sera relue au
  // prochain chargement). 2e relecture Codex (13/12/2026) : la case n'est
  // plus retirée, un onglet de version 3 qui efface repartait de l'époque 0
  // et son effacement se perdait ; il lit maintenant l'époque juste et
  // efface au-dessus.
  const anciennesRelues = new Map();
  function caseTenue(epoque) {
    return JSON.stringify({version: VERSION_SANS_RATES, epoque, etoiles: {}, faits: {}, ceintures: [null, null, null, null, null, null], seances: {}});
  }
  // Les copies mises de côté d'une case (versions 1 à 3).
  function retirerCopies(stockage, cle) {
    [1, 2, 3].forEach(v => stockage.removeItem(cle + ":v" + v));
  }
  // 3e relecture Codex (13/12/2026) : les copies mises de côté d'une époque
  // plus ancienne que la case qu'on écrit ont été effacées depuis (par un
  // onglet de version 3, ou un « Revenir à… ») — elles partent aussi.
  function retirerCopiesDepassees(stockage, cle, epoque) {
    [1, 2, 3].forEach(v => {
      const brut = stockage.getItem(cle + ":v" + v);
      if (brut === null) return;
      let lu = null;
      try { lu = JSON.parse(brut); } catch (_) { lu = null; }
      const sienne = lu && typeof lu === "object" && Number.isInteger(lu.epoque) && lu.epoque >= 0 ? lu.epoque : 0;
      if (sienne < epoque) stockage.removeItem(cle + ":v" + v);
    });
  }
  function caseAncienne(stockage, code) {
    const cle = cleStockage(code, stockage, CLE_STOCKAGE_3);
    const brut = stockage.getItem(cle);
    if (!brut) return null;
    let lu = null;
    try { lu = JSON.parse(brut); } catch (_) { return null; }
    if (!lu || typeof lu !== "object" || (lu.version !== VERSION_SANS_RATES && lu.version !== VERSION)) return null;
    return {cle, brut, parcours: normaliser(lu)};
  }

  // Lire n'écrit RIEN — pas même le sel de l'appareil : sans sel, aucune case
  // à code ne peut exister.
  function charger(stockage, code) {
    try {
      if (!stockage) return creer();
      if (codeValide(normaliserCode(code || "")) && !selPresent(stockage)) return creer();
      const brut = stockage.getItem(cleStockage(code, stockage));
      const ici = brut ? normaliser(JSON.parse(brut)) : null;
      const ancienne = caseAncienne(stockage, code);
      if (!ancienne) return ici || creer();
      anciennesRelues.set(ancienne.cle, ancienne.brut);
      return ici ? fusionner(ici, ancienne.parcours) : ancienne.parcours;
    } catch (e) {
      return creer();
    }
  }
  // Écrire REMPLACE la case par l'état de la page, comme Défi calcul et
  // Anzan (07/12/2026, soir). La fusion à l'écriture essayée le matin (point 1
  // de la relecture Codex : deux onglets hors ligne) faisait retomber en boîte
  // 0 une étoile ratée puis gagnée le même jour, et ouvrait d'autres trous
  // (2e relecture Codex) : abandonnée. Deux onglets du même élève hors ligne
  // en même temps : le dernier qui écrit gagne ; un vrai « un seul onglet à la
  // fois » se fera à part.
  // Relecture Codex du lot 5, point 4 : une case d'une version plus récente
  // que ce moteur n'est jamais réécrite ; une case d'une version d'avant (1
  // ou 2) est mise de côté telle quelle, une fois, sous « <clé>:v<n> ».
  // Rend la case rangée (ou false).
  function ecrire(stockage, parcours, code) {
    try {
      if (!stockage) return false;
      const cle = cleStockage(code, stockage);
      const brut = stockage.getItem(cle);
      if (brut) {
        let lu = null;
        try { lu = JSON.parse(brut); } catch (_) { lu = null; }
        const version = lu && typeof lu === "object" ? lu.version : undefined;
        if (Number.isInteger(version) && version > VERSION) return false;
        // Retouches du 08/12/2026 (relecture Codex du 07/12, « effacement
        // annulé ») : un onglet resté ouvert d'AVANT « Effacer mon
        // historique » (ou d'avant un « Revenir à… » du professeur) a une
        // époque plus ancienne que la case : il ne la réécrit plus.
        if (version === VERSION && normaliser(lu).epoque > normaliser(parcours).epoque) return false;
        if (Number.isInteger(version) && version >= 1 && version < VERSION) {
          const cleAncienne = cle + ":v" + version;
          if (stockage.getItem(cleAncienne) === null) stockage.setItem(cleAncienne, brut);
        }
      }
      // (Correctif après Codex, bloquant 2 : la case de la version 3 compte
      // aussi — un effacement fait par un onglet de version 3, époque plus
      // haute, n'est plus réécrit par un onglet de version 4.)
      const ancienne = caseAncienne(stockage, code);
      if (ancienne && ancienne.parcours.epoque > normaliser(parcours).epoque) return false;
      const range = normaliser(parcours);
      stockage.setItem(cle, JSON.stringify(range));
      if (ancienne && anciennesRelues.get(ancienne.cle) === ancienne.brut) {
        if (stockage.getItem(ancienne.cle + ":v3") === null) stockage.setItem(ancienne.cle + ":v3", ancienne.brut);
        const tenue = caseTenue(range.epoque);
        stockage.setItem(ancienne.cle, tenue);
        anciennesRelues.set(ancienne.cle, tenue);
      }
      retirerCopiesDepassees(stockage, cle, range.epoque);
      retirerCopiesDepassees(stockage, cleStockage(code, stockage, CLE_STOCKAGE_3), range.epoque);
      return range;
    } catch (e) {
      return false;
    }
  }
  function sauver(stockage, parcours, code) {
    return Boolean(ecrire(stockage, parcours, code));
  }
  // « Effacer mon historique » (visiteur sans code) : l'époque monte, rien
  // d'autre ne reste. Une case à code est retirée : son époque est celle du
  // serveur (l'élève connecté n'a pas ce lien ; « Revenir à… » est au
  // professeur).
  function effacer(stockage, code) {
    try {
      if (codeValide(normaliserCode(code || ""))) {
        if (stockage) {
          stockage.removeItem(cleStockage(code, stockage));
          stockage.removeItem(cleStockage(code, stockage, CLE_STOCKAGE_3));
          retirerCopies(stockage, cleStockage(code, stockage));
          retirerCopies(stockage, cleStockage(code, stockage, CLE_STOCKAGE_3));
        }
        return creer();
      }
      const avantEffacer = charger(stockage, "");
      const p = creer();
      p.epoque = Math.min(ORDRE_MAX, avantEffacer.epoque + 1);
      if (stockage) {
        stockage.setItem(CLE_STOCKAGE, JSON.stringify(p));
        // (2e relecture Codex : la case de la version 3 garde l'époque —
        // vide —, et les copies mises de côté partent avec l'historique.)
        const tenue = caseTenue(p.epoque);
        stockage.setItem(CLE_STOCKAGE_3, tenue);
        anciennesRelues.set(CLE_STOCKAGE_3, tenue);
        retirerCopies(stockage, CLE_STOCKAGE);
        retirerCopies(stockage, CLE_STOCKAGE_3);
      }
      return p;
    } catch (e) {
      return creer();
    }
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
  // Ni une case dont le travail n'est pas encore parti (« dirty », relecture
  // Codex du lot 5, point 5) : elle peut être le seul exemplaire.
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
        if (!sync.maj || maintenant - sync.maj <= duree || sync.dirty) return;
        stockage.removeItem(cle);
        stockage.removeItem(CLE_STOCKAGE + ":" + empreinte);
        stockage.removeItem(CLE_STOCKAGE_3 + ":" + empreinte);
        retirerCopies(stockage, CLE_STOCKAGE + ":" + empreinte);
        retirerCopies(stockage, CLE_STOCKAGE_3 + ":" + empreinte);
        retirees += 1;
      });
    } catch (_) {}
    return retirees;
  }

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
    // Repris d'Anzan (les marches du Flash, relecture Codex du 29/11/2026) :
    // rien ne part au serveur tant qu'une lecture n'a pas montré qu'il connaît
    // Défi conversions et protège sa version 3 (« version_min » dans sa
    // réponse, lib/applis.php). Le site mis en ligne AVANT le FTP du serveur
    // (« Application inconnue », 400) garde donc le travail sur l'appareil,
    // comme hors ligne, jusqu'au rechargement.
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

    // Rend false quand l'onglet est PÉRIMÉ : la case rangée a une époque plus
    // haute (« Revenir à… » du professeur, lu par un autre onglet). L'onglet
    // reprend alors la case rangée et redessine : l'élève voit tout de suite
    // l'historique restauré au lieu de jouer sur l'ancien (relecture Codex
    // des cas rares, 08/12/2026).
    function sauverCase() {
      if (ecrire(stockage(), parcours, codeSuivi)) return true;
      const rangee = charger(stockage(), codeSuivi);
      if (rangee.epoque <= parcours.epoque) return true;
      parcours = rangee;
      sync = chargerSync(stockage(), codeSuivi);
      rendre.parcours();
      return false;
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
    // La version du moteur part avec la lecture (comme Anzan) : le serveur ne
    // sert pas une progression à une page plus ancienne qu'elle, et une page
    // qui ne dit rien vaut la version 2 — refusée (lib/applis.php,
    // « version_sans_declaration »).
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
      appelSuivi("/api/parcours.php", {
        method: "POST",
        headers: {"Content-Type": "text/plain;charset=UTF-8"},
        body: paquetParcours(code, parcours, base)
      }).then(reponse => {
        envoiEnVol = false;
        // Réponse tardive d'un élève qui n'est plus là : elle ne touche à rien.
        if (code !== codeSuivi) return;
        traiterReponseEnvoi(reponse, base);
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
    function traiterReponseEnvoi(reponse, base) {
      const donnees = reponse.donnees;
      if (reponse.statut === 200 && donnees && donnees.ok) {
        sync.revision = Number.isInteger(donnees.revision) ? donnees.revision : base + 1;
        // Du nouveau pendant le vol : soit un envoi direct demandé (renvoiDemande),
        // soit un envoi GROUPÉ encore en attente (relecture de Code, lot 1 SPLAT!, repris ici) —
        // dans les deux cas la case n'est pas à jour sur le serveur, « dirty »
        // reste levé, sinon une fermeture d'onglet avant les 700 ms perdrait la
        // dernière série (sendBeacon ne part que si dirty).
        sync.dirty = renvoiDemande || envoiGroupe;
        echecsSuccessifs = 0;
        fusionsSuccessives = 0;
        suiviHorsLigne = false;
        ecrireSync();
        rendre.repere();
        if (suiviIdentite === null) chargerIdentite(codeSuivi);
        if (renvoiDemande) envoyerMaintenant();
        return;
      }
      if (reponse.statut === 409 && donnees && donnees.parcours !== undefined) {
        // (Relecture Codex des cas rares, 08/12/2026 : la case rangée entre
        // aussi dans la fusion — un autre onglet a pu y ranger un gain de la
        // même époque ; une case d'époque plus basse, elle, s'efface d'elle-même.)
        parcours = fusionner(fusionner(parcours, normaliser(donnees.parcours)), charger(stockage(), codeSuivi));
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
        try { console.warn("Défi conversions : envoi refusé par le serveur (" + reponse.statut + ")", donnees); } catch (_) {}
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
      if (!sauverCase()) return;
      if (suiviActif()) {
        sync.dirty = true;
        sync.maj = maintenant();
        ecrireSync();
      }
      envoyerParcours();
    }

    // Rien de neuf (la page range après chaque geste) : rien ne part.
    function sauverParcours(nouveau) {
      const propre = nouveau ? normaliser(nouveau) : parcours;
      if (JSON.stringify(propre) === JSON.stringify(parcours)) return;
      parcours = propre;
      noterChangement();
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
      if (suiviHorsLigne) return {etat: "hors-ligne", texte: TEXTES.horsLigne, prenom, classe};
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
            if (doc.visibilityState === "visible") verifierGarde();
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
        if (fenetre && typeof fenetre.setInterval === "function") fenetre.setInterval(verifierGarde, 60000);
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
        // Un serveur qui ne dit pas protéger la version 3 : d'avant le FTP.
        if (!suiviHorsLigne && !(Number.isInteger(reponse.donnees.version_min) && reponse.donnees.version_min >= VERSION)) {
          serveurAncien = true;
          suiviHorsLigne = true;
          try { console.warn("Défi conversions : le serveur de suivi n'est pas encore à jour, rien n'est envoyé."); } catch (_) {}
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
      sauverParcours,
      demarrer, demarrerSuivi, entrerParBillet, adopterCode, quitterSuivi, brancher,
      verifierGarde, noterActivite, repondreGarde
    };
  }


  return Object.freeze({
    VERSION,
    APPLI,
    CLE_STOCKAGE,
    CLE_STOCKAGE_3,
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
    // lot F : les réponses fausses
    RATES,
    MORCEAUX,
    MORCEAUX_2,
    noterRate,
    rates: parcours => ratesDe(normaliser(parcours)),
    // (Un parcours, ou la liste déjà lue par rates() — la page du
    // professeur lui donne la liste qu'elle montre, sans les jours à venir.)
    ceQuIlRate: x => ceQuIlRate(Array.isArray(x) ? x : ratesDe(normaliser(x))),
    enMorceaux,
    estDecalage,
    grandeurDe,
    secondesDuJour,
    listes: parcours => listes(normaliser(parcours)),
    etoileDe: (parcours, code) => etoileDe(normaliser(parcours), code),
    // (2e relecture Codex du lot F : les 64 étoiles en une seule relecture du
    // parcours, pour Ma classe.)
    etoilesDe: parcours => { const p = normaliser(parcours); return Object.fromEntries(CODES.map(c => [c, etoileDe(p, c)])); },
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
    sortesReussies,
    tenues,
    mesurer,
    resumeProf,
    carteEleve,
    resumeTuile,
    resumeSuivi,
    pourServeur,
    charger,
    sauver,
    effacer,
    // lot 5 : le serveur de suivi
    SUIVI_URL,
    CLE_SYNC,
    CLE_SEL,
    CLE_CODE,
    CLE_IDENTITE,
    CLE_DERNIER_GESTE,
    LONGUEUR_CODE,
    LONGUEUR_EMPREINTE,
    normaliserCode,
    codeValide,
    chargerCode,
    sauverCode,
    effacerCode,
    selAppareil,
    empreinteCode,
    cleStockage,
    chargerSync,
    sauverSync,
    effacerSync,
    clesRevelentUnCode,
    purger,
    lireEntree,
    creerClient,
    dateOuNull,
    jourLocal,
    ajouterJours
  });
});
