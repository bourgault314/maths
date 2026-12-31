// Défi calcul — l'évaluation personnalisée : la RÈGLE (lot 1 « l'aperçu du
// professeur », 17/12/2026 ; conception validée par Gwenaël le 17/12/2026).
//
// Ce fichier ne connaît ni texte, ni générateur, ni format enregistré : on
// lui donne la carte (defi_calcul_core.js, `carte()`), les étoiles qu'un
// élève tient, un réglage et une graine ; il dit dans quoi on tire et ce qui
// peut tomber. Il ne lit et n'écrit rien (ni serveur, ni appareil). Au lot 1,
// seule la page du professeur le charge (copie octet pour octet dans
// _serveur/public/prof/), pour son aperçu en lecture seule.
//
// La règle, en quatre phrases :
//  - le professeur choisit DANS QUOI ON TIRE (`sorte`) et un NIVEAU (de
//    telle ceinture à telle ceinture) :
//      « niveauPlus »  le niveau, plus les étoiles que l'élève a gagnées
//                      au-delà ;
//      « niveau »      tout le niveau, quoi qu'il ait fait, et rien d'autre ;
//      « etoiles »     seulement les étoiles qu'il tient (le niveau ne
//                      compte pas) ;
//    cela donne le SAC de l'élève ;
//  - chaque étoile a un RANG tiré au hasard, fixe pour un élève et une
//    évaluation (`rang(graine, cle)` : il ne dépend que de la graine et de
//    l'étoile, pas du sac). La LISTE de l'élève (« ce qui peut tomber »), ce
//    sont les `taille` étoiles du sac au plus petit rang ;
//  - rien n'est donc gardé : la liste se refait chaque jour avec les étoiles
//    du jour, et ne bouge pas pour rien — une étoile qui entre dans le sac
//    en chasse AU PLUS UNE de la liste, une étoile déjà dans le sac qui
//    devient gagnée n'y change rien ;
//  - un passage pose `calculs` calculs, une étoile de la liste par calcul ;
//    une liste plus courte que `calculs` donne jusqu'à deux calculs par
//    étoile, jamais plus.
(function initDefiCalculEvaluation(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHSGO_DEFI_CALCUL_EVALUATION = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const SORTES = Object.freeze(["niveauPlus", "niveau", "etoiles"]);
  // Les nombres par défaut (justifiés dans la conception) : 30 calculs (une
  // note à ± 1,5 point près, qui tient en une dizaine de minutes), une liste
  // de 40 (deux entraînements en montrent 37 ou 38).
  const DEFAUT = Object.freeze({sorte: "niveauPlus", de: 1, a: 1, taille: 40, calculs: 30});
  const TAILLES = Object.freeze([20, 30, 40, 50, 60]);
  const CALCULS = Object.freeze([10, 20, 30, 40]);
  // Une étoile ne tombe jamais plus de deux fois dans un passage.
  const FOIS_MAX = 2;

  const entier = (valeur, repli) => (Number.isInteger(valeur) ? valeur : repli);
  const borner = (valeur, mini, maxi) => Math.max(mini, Math.min(maxi, valeur));

  // Les étoiles de la carte, dans l'ordre des ceintures puis de la carte :
  // [{cle: "A1-2", module: "A1", niveau: 2, etage: 1}]. Un niveau d'étage 0
  // n'est pas sur la carte : il n'est pas une étoile.
  function etoilesDeLaCarte(carte) {
    const modules = carte && Array.isArray(carte.modules) ? carte.modules : [];
    const liste = [];
    modules.forEach((fiche, place) => {
      if (!fiche || typeof fiche.id !== "string" || !Array.isArray(fiche.paliers)) return;
      fiche.paliers.forEach((etage, index) => {
        if (Number.isInteger(etage) && etage > 0) liste.push({cle: `${fiche.id}-${index + 1}`, module: fiche.id, niveau: index + 1, etage, place});
      });
    });
    liste.sort((p, q) => p.etage - q.etage || p.place - q.place || p.niveau - q.niveau);
    return liste.map(({cle, module, niveau, etage}) => ({cle, module, niveau, etage}));
  }

  // La plus haute ceinture de la carte (11 : la première, au 17/12/2026).
  function etageMax(etoiles) {
    return (etoiles || []).reduce((haut, x) => Math.max(haut, x.etage), 1);
  }

  // Les étoiles que l'élève TIENT aujourd'hui (dans ses boîtes), d'après la
  // lecture du moteur (`resumeProf` de defi_calcul_mon_parcours.js : pour
  // chaque module, `boites`). Une étoile perdue, pas encore regagnée, n'y
  // est pas.
  function gagneesDe(resume) {
    const tenues = new Set();
    const modules = resume && Array.isArray(resume.modules) ? resume.modules : [];
    modules.forEach(m => {
      if (!m || typeof m.id !== "string" || !Array.isArray(m.boites)) return;
      m.boites.forEach((boite, index) => { if (Number.isInteger(boite) && boite > 0) tenues.add(`${m.id}-${index + 1}`); });
    });
    return tenues;
  }

  // Un réglage lisible, quoi qu'on reçoive. `haut` : la plus haute ceinture
  // de la carte.
  function normaliserReglage(reglage, haut = 11) {
    const r = reglage && typeof reglage === "object" ? reglage : {};
    const maxi = Math.max(1, entier(haut, 11));
    const de = borner(entier(r.de, DEFAUT.de), 1, maxi);
    const a = borner(entier(r.a, de), de, maxi);
    return {
      sorte: SORTES.includes(r.sorte) ? r.sorte : DEFAUT.sorte,
      de,
      a,
      taille: borner(entier(r.taille, DEFAUT.taille), 5, 100),
      calculs: borner(entier(r.calculs, DEFAUT.calculs), 5, 60)
    };
  }

  // Le sac d'un élève : les étoiles dans lesquelles on tire.
  function sacDe(etoiles, gagnees, reglage) {
    const r = normaliserReglage(reglage, etageMax(etoiles));
    const tenues = gagnees instanceof Set ? gagnees : new Set(gagnees || []);
    return (etoiles || []).filter(x => {
      if (r.sorte === "etoiles") return tenues.has(x.cle);
      if (x.etage < r.de) return false;
      if (x.etage <= r.a) return true;
      return r.sorte === "niveauPlus" && tenues.has(x.cle);
    });
  }

  // Un entier de 32 bits tiré d'un texte (FNV-1a, puis un mélange final) :
  // le même partout, sans dépendre de l'ordre des appels.
  function hacher(texte) {
    let h = 0x811c9dc5;
    const t = String(texte);
    for (let i = 0; i < t.length; i += 1) {
      h ^= t.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  }

  // La graine d'un élève dans une évaluation : la graine de l'évaluation et
  // ce qui désigne l'élève (son numéro sur le serveur).
  function graineEleve(graineEvaluation, eleve) {
    return hacher(`eleve|${graineEvaluation}|${eleve}`);
  }

  // Le rang d'une étoile pour une graine : il ne dépend que des deux.
  function rang(graine, cle) {
    return hacher(`rang|${graine}|${cle}`);
  }

  const parRang = graine => (p, q) => rang(graine, p.cle) - rang(graine, q.cle) || (p.cle < q.cle ? -1 : p.cle > q.cle ? 1 : 0);

  // La liste d'un élève : les `taille` étoiles de son sac au plus petit
  // rang, rendues dans l'ordre de la carte.
  function listeDe(sac, graine, taille = DEFAUT.taille) {
    const n = borner(entier(taille, DEFAUT.taille), 0, 1000);
    const prises = new Set((sac || []).slice().sort(parRang(graine)).slice(0, n).map(x => x.cle));
    return (sac || []).filter(x => prises.has(x.cle));
  }

  // Combien de calculs un passage peut poser avec cette liste.
  // (Lot « un seul outil », 19/12/2026 : `autant` — le professeur a choisi
  // lui-même les étoiles (« 2 étoiles, 10 calculs »). Le passage pose alors
  // tous les calculs demandés, chaque étoile autant de fois qu'il faut.)
  function calculsPossibles(longueurDeListe, calculs = DEFAUT.calculs, autant = false) {
    const longueur = Math.max(0, entier(longueurDeListe, 0));
    const voulus = Math.max(0, entier(calculs, DEFAUT.calculs));
    if (autant === true) return longueur ? voulus : 0;
    return Math.min(voulus, FOIS_MAX * longueur);
  }

  // Un passage : les étoiles posées, dans l'ordre, pour une graine de
  // passage (l'entraînement n° k, le jour de l'évaluation). Une étoile de
  // la liste par calcul tant qu'il en reste ; puis un second tour, jamais un
  // troisième. Rend [{cle, module, niveau, etage, graine}] : `graine` sert à
  // tirer le calcul (`CORE.genererUn(cle, graine)`), différente à chaque
  // place.
  // (`autant` : les étoiles choisies par le professeur — autant de tours
  // qu'il faut pour poser tous les calculs, chaque tour dans un autre ordre.)
  function passageDe(liste, graine, calculs = DEFAUT.calculs, autant = false) {
    const combien = calculsPossibles((liste || []).length, calculs, autant);
    const poses = [];
    for (let tour = 0; (autant === true || tour < FOIS_MAX) && poses.length < combien; tour += 1) {
      const ordre = (liste || []).slice().sort(parRang(hacher(`tour|${graine}|${tour}`)));
      for (const x of ordre) {
        if (poses.length >= combien) break;
        poses.push({cle: x.cle, module: x.module, niveau: x.niveau, etage: x.etage, graine: hacher(`calcul|${graine}|${tour}|${x.cle}`)});
      }
    }
    return poses;
  }

  // Ce que le professeur voit d'un élève AVANT d'ouvrir quoi que ce soit.
  //   niveau     : les étoiles du niveau demandé, et celles qu'il y tient ;
  //   sac        : la taille de son sac, et ce qu'il y tient ;
  //   liste      : sa liste, chaque étoile dite gagnée ou non ;
  //   aLui       : les étoiles de sa liste qu'il tient ;
  //   calculs    : ce qu'un passage posera vraiment ;
  //   part       : « tout » (toute sa liste est à lui), « moitie » (la
  //                moitié ou plus), « moins », ou « vide » (rien à poser).
  function apercuEleve(etoiles, gagnees, reglage, graine) {
    const r = normaliserReglage(reglage, etageMax(etoiles));
    const tenues = gagnees instanceof Set ? gagnees : new Set(gagnees || []);
    const duNiveau = (etoiles || []).filter(x => x.etage >= r.de && x.etage <= r.a);
    const sac = sacDe(etoiles, tenues, r);
    const liste = listeDe(sac, graine, r.taille).map(x => ({cle: x.cle, module: x.module, niveau: x.niveau, etage: x.etage, gagnee: tenues.has(x.cle)}));
    const aLui = liste.filter(x => x.gagnee).length;
    const part = !liste.length ? "vide" : aLui === liste.length ? "tout" : aLui * 2 >= liste.length ? "moitie" : "moins";
    return {
      reglage: r,
      gagnees: (etoiles || []).filter(x => tenues.has(x.cle)).length,
      niveau: {total: duNiveau.length, gagnees: duNiveau.filter(x => tenues.has(x.cle)).length},
      sac: {total: sac.length, gagnees: sac.filter(x => tenues.has(x.cle)).length},
      liste,
      aLui,
      pasGagnees: liste.length - aLui,
      calculs: calculsPossibles(liste.length, r.calculs),
      part
    };
  }

  return Object.freeze({
    SORTES,
    DEFAUT,
    TAILLES,
    CALCULS,
    FOIS_MAX,
    etoilesDeLaCarte,
    etageMax,
    gagneesDe,
    normaliserReglage,
    sacDe,
    hacher,
    graineEleve,
    rang,
    listeDe,
    calculsPossibles,
    passageDe,
    apercuEleve
  });
});
