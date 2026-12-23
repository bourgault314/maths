/* Défi calcul — « J'apprends » par types de calculs (étoile d'essai, 23/12/2026).
 *
 * Rien ne touche à l'écran ici : les types d'une étoile, et le compte des
 * points d'un type. La page (defi_calcul_modules.html) dessine et joue.
 *
 *   un type  une ligne de la liste (« 3 − (−4) »), avec un numéro FIXE ;
 *   un cas   ce que J'apprends fait déjà passer (CORE.casDApprendre), reconnu
 *            à l'écriture du calcul ; un type en a un ou plusieurs.
 *
 * Règles de Gwenaël (23/12/2026) : 2 places sous chaque aide, puis « Sans
 * aide » (une place pour CHAQUE cas, et deux au moins). UN SEUL point, à la
 * place du calcul en cours : juste, il avance d'une place, et passe à
 * l'onglet d'après ; faux, il recule d'une place. À la
 * première place d'une aide, un faux le laisse là ; deux de suite le ramènent
 * à l'aide d'avant.
 * Toucher un onglet garde le calcul.
 */
(function (racine) {
  "use strict";
  const POINTS = 2;
  const FAUX_PERMIS = 4;

  const TYPES = Object.freeze({
    "R3-1": Object.freeze([
      {n: 1, exemple: "3 − (−4)", cas: ["r-moins-neg"], phrase: "− (−4), c’est + 4."},
      {n: 2, exemple: "9 − (+3)", cas: ["r-pos-moins-pos"], phrase: "− (+3), c’est − 3."},
      {n: 3, exemple: "−4 − (−7)", cas: ["r-neg-moins-neg", "r-res-neg"], phrase: "− (−7), c’est + 7."},
      {n: 4, exemple: "−5 − (+3)", cas: ["r-neg-moins-pos"], phrase: "− (+3), c’est − 3."}
    ].map(type => Object.freeze(Object.assign(type, {cas: Object.freeze(type.cas)}))))
  });
  const typesDe = cle => TYPES[cle] || null;
  const typeDuCalcul = (cle, forme) => (typesDe(cle) || []).find(type => type.cas.includes(forme)) || null;

  // ------------------------------------------------- le point qui avance
  // `aides` : le nombre d'onglets d'aide ; le suivant est « Sans aide ».
  // `ici` : l'onglet ouvert ; `places` : où en est le point dans chacun.
  function commencer({aides, cas, seul = false}) {
    return {aides, cas: cas.slice(), places: Array(aides + 1).fill(0), faux: 0, deSuite: 0, ici: seul ? aides : 0};
  }
  const estSeul = (etat, onglet = etat.ici) => onglet === etat.aides;
  const nombreDePlaces = (etat, onglet) => (estSeul(etat, onglet) ? Math.max(POINTS, etat.cas.length) : POINTS);
  // La place du point dans l'onglet ouvert ; −1 dans les autres.
  const placeDuPoint = (etat, onglet) => (onglet === etat.ici ? etat.places[onglet] : -1);
  // Le cas du prochain calcul : sans aide, celui de la place du point ; avec
  // une aide, chaque cas à son tour.
  function prochainCas(etat, dernier = null) {
    const i = estSeul(etat) ? etat.places[etat.ici] : etat.cas.indexOf(dernier) + 1;
    return etat.cas[i % etat.cas.length];
  }
  // Rend vrai si le point est sorti de l'onglet, par la droite.
  function avancer(etat) {
    etat.places[etat.ici] += 1;
    if (etat.places[etat.ici] < nombreDePlaces(etat, etat.ici)) return false;
    etat.places[etat.ici] = 0;
    return true;
  }
  // (Avec une aide) Deux faux de suite à la première place : l'aide d'avant.
  function reculerAvecAide(etat) {
    if (etat.places[etat.ici] > 0) { reculer(etat); return; }
    etat.deSuite += 1;
    if (etat.deSuite < 2 || etat.ici === 0) return;
    etat.deSuite = 0;
    etat.ici -= 1;
    etat.places[etat.ici] = POINTS - 1;
  }
  const reculer = etat => { etat.places[etat.ici] = Math.max(0, etat.places[etat.ici] - 1); };
  // Une réponse. `aideVue` : il a regardé une aide pendant ce calcul ;
  // `reprise` : le calcul raté sans aide, refait avec l'aide.
  // Rend ce qui suit : "suivant" (un nouveau calcul), "aide" (le même calcul,
  // avec l'aide), "fini" (le type est réussi) ou "arret" (trop de faux).
  function repondre(etat, {juste, aideVue = false, reprise = false}) {
    if (estSeul(etat)) {
      if (juste) return !aideVue && !reprise && avancer(etat) ? "fini" : "suivant";
      reculer(etat);
      etat.faux += 1;
      return etat.faux >= FAUX_PERMIS ? "arret" : "aide";
    }
    // Le calcul refait ne fait pas bouger le point : retour à « Sans aide ».
    if (reprise) { etat.ici = etat.aides; return "suivant"; }
    if (!juste) { reculerAvecAide(etat); return "suivant"; }
    etat.deSuite = 0;
    if (avancer(etat)) etat.ici += 1;
    return "suivant";
  }

  // --------------------------------------------------- les marques de la liste
  // Un compteur par type, qui ne fait que monter : 0 rien, impair ✓, pair « à
  // revoir ». Deux appareils se réunissent en gardant le plus grand.
  const marqueDe = compteur => (!compteur ? "" : compteur % 2 ? "ok" : "revoir");
  function marquer(compteur, marque) {
    const c = compteur || 0;
    if (marqueDe(c) === marque) return c;
    return marque === "ok" ? c + 1 : c === 0 ? 2 : c + 1;
  }
  // « Commencer » : les types à revoir d'abord, puis ceux jamais réussis ;
  // `sauf` : celui qu'il vient de rater passe après les autres.
  function aProposer(types, compteurs, sauf = null) {
    const de = m => types.filter(t => marqueDe(compteurs[t.n]) === m);
    const file = [...de("revoir"), ...de("")];
    return file.find(t => t.n !== sauf) || file[0] || null;
  }
  // « Je tente » : un type est réussi si tous ses calculs sont justes ; un
  // type que le tirage n'a pas posé garde sa marque.
  function marquerTentative(cle, compteurs, reponses) {
    const apres = Object.assign({}, compteurs);
    (typesDe(cle) || []).forEach(type => {
      const siens = reponses.filter(r => type.cas.includes(r.forme));
      if (siens.length) apres[type.n] = marquer(apres[type.n], siens.every(r => r.juste) ? "ok" : "revoir");
    });
    return apres;
  }

  const API = Object.freeze({POINTS, FAUX_PERMIS, TYPES, typesDe, typeDuCalcul, commencer, estSeul, nombreDePlaces, placeDuPoint, prochainCas, repondre, marqueDe, marquer, aProposer, marquerTentative});
  if (typeof module === "object" && module.exports) module.exports = API;
  else racine.MATHSGO_DEFI_CALCUL_TYPES = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
