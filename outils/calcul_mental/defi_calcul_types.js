/* Défi calcul — « J'apprends » par types de calculs (étoile d'essai, 23/12/2026).
 *
 * Rien ne touche à l'écran ici : les types d'une étoile, et le compte des
 * points d'un type. La page (defi_calcul_modules.html) dessine et joue.
 *
 *   un type  une ligne de la liste (« 3 − (−4) »), avec un numéro FIXE ;
 *   un cas   ce que J'apprends fait déjà passer (CORE.casDApprendre), reconnu
 *            à l'écriture du calcul ; un type en a un ou plusieurs.
 *
 * Règles de Gwenaël (23/12/2026) : 2 justes sous chaque aide, puis « Sans
 * aide » ; un calcul juste pour CHAQUE cas sans aide, et deux au moins ; un
 * faux ne retire pas de point ; toucher un onglet garde le calcul.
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

  // ------------------------------------------------------ les points d'un type
  // `aides` : le nombre d'onglets d'aide ; le suivant est « Sans aide ».
  function commencer({aides, cas, seul = false}) {
    return {aides, cas: cas.slice(), points: Array(aides).fill(0), justes: Object.fromEntries(cas.map(c => [c, 0])), faux: 0, ici: seul ? aides : 0};
  }
  const estSeul = (etat, onglet = etat.ici) => onglet === etat.aides;
  const voulus = etat => Math.max(POINTS, etat.cas.length);
  const quota = etat => (etat.cas.length === 1 ? POINTS : 1);
  function pointsDe(etat, onglet) {
    if (!estSeul(etat, onglet)) return {faits: etat.points[onglet], voulus: POINTS};
    return {faits: etat.cas.reduce((somme, c) => somme + Math.min(quota(etat), etat.justes[c]), 0), voulus: voulus(etat)};
  }
  const complet = (etat, onglet) => { const p = pointsDe(etat, onglet); return p.faits >= p.voulus; };
  // Le cas du prochain calcul : sans aide, celui qui manque le plus ; avec
  // une aide, chaque cas à son tour.
  function prochainCas(etat, dernier = null) {
    if (estSeul(etat)) {
      const reste = etat.cas.filter(c => etat.justes[c] < quota(etat));
      return reste.find(c => c !== dernier) || reste[0] || etat.cas[0];
    }
    const i = etat.cas.indexOf(dernier);
    return etat.cas[(i + 1) % etat.cas.length];
  }
  // L'onglet d'après : le premier qui n'a pas ses points, à droite ; sinon
  // « Sans aide ».
  function avancer(etat) {
    for (let i = etat.ici + 1; i <= etat.aides; i += 1) if (!complet(etat, i)) return i;
    return etat.aides;
  }
  // Une réponse. `aideVue` : il a regardé une aide pendant ce calcul ;
  // `reprise` : le calcul raté sans aide, refait avec l'aide.
  // Rend ce qui suit : "suivant" (un nouveau calcul), "aide" (le même calcul,
  // avec l'aide), "fini" (le type est réussi) ou "arret" (trop de faux).
  function repondre(etat, {cas, juste, aideVue = false, reprise = false}) {
    if (estSeul(etat)) {
      if (juste) {
        if (!aideVue && !reprise) etat.justes[cas] += 1;
        return complet(etat, etat.aides) ? "fini" : "suivant";
      }
      etat.faux += 1;
      return etat.faux >= FAUX_PERMIS ? "arret" : "aide";
    }
    // Le calcul refait ne donne aucun point : retour à « Sans aide ».
    if (reprise) { etat.ici = etat.aides; return "suivant"; }
    if (juste) etat.points[etat.ici] = Math.min(POINTS, etat.points[etat.ici] + 1);
    if (juste && complet(etat, etat.ici)) etat.ici = avancer(etat);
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

  const API = Object.freeze({POINTS, FAUX_PERMIS, TYPES, typesDe, typeDuCalcul, commencer, estSeul, pointsDe, complet, prochainCas, repondre, marqueDe, marquer, aProposer, marquerTentative});
  if (typeof module === "object" && module.exports) module.exports = API;
  else racine.MATHSGO_DEFI_CALCUL_TYPES = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
