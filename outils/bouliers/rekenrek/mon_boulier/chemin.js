/*
 * Mon boulier — où mène le gros bouton orange, sans écran. Testé par tests/mon-boulier-chemin.test.mjs.
 * L'ordre voulu par Gwenaël : tous les entraînements de l'activité, puis ses évaluations l'une après l'autre (dix questions
 * sur les dés juste après dix dés, ce serait redondant), puis l'activité d'après du même menu ; le menu suivant seulement
 * quand celui-ci est fini. Les tables gardent leur évaluation après chacune. Rien n'est fermé : l'enfant peut aller ailleurs.
 * La grande section a sa règle à elle (26/12/2026) : pas d'évaluation à part. Les dix premières réponses du jour comptent ;
 * huit justes, et l'étape a sa coche. Sinon l'enfant s'entraîne, et l'étape revient en premier un autre jour.
 * À part de evaluations.js, dont le serveur de suivi garde une copie : ceci ne regarde que l'élève.
 */
(function (global) {
  "use strict";

  const M = typeof module === "object" && module.exports ? require("./core.js") : global.MonBoulier;
  const E = typeof module === "object" && module.exports ? require("./evaluations.js") : global.MonBoulierEvaluations;

  const { questions, valide: ASSEZ } = E.REGLE;
  const sorte = (m) => m.replace("-tete", "");
  const ECOUTE = "ecoute"; // la comptine à écouter : aucune question, rien à réussir

  const lignes = (journal, { classe, palier, activite }, facons) => journal.filter((l) => l.a === activite && l.c === classe && l.p === palier && facons.includes(l.m));
  const justes = (liste) => liste.length === questions && liste.filter(M.reussie).length >= ASSEZ;

  // Réussie en ce moment : huit des dix dernières questions, justes du premier coup.
  const reussie = (journal, ici, m) => justes(lignes(journal, ici, [m]).slice(-questions));
  // Déjà réussie un jour, avec ou sans le boulier : on n'y ramène pas.
  function dejaReussie(journal, ici, porte) {
    const vues = lignes(journal, ici, [porte, `${porte}-tete`]);
    return vues.some((_, i) => justes(vues.slice(i, i + questions)));
  }

  const portes = ({ classe, palier, activite }) => M.portes(classe, activite, palier);
  const evaluationsDe = ({ classe, palier, activite }) => E.pour(classe, palier, activite);
  const evaluationDe = ({ classe, palier, activite }, m) => E.evaluationDe(classe, palier, activite, m);
  const aFaire = (journal, ici) => portes(ici).filter((q) => q !== ECOUTE && !dejaReussie(journal, ici, q));

  // ---- La grande section : les dix premières réponses du jour ----

  // « Je compte », « Je trace » et « J'écris » n'ont pas de coche à gagner : aller au bout, ou dix réussites.
  const SANS_EVALUATION = [M.COMPTER, M.TRACER, M.MANUSCRIT];
  const parJour = ({ classe, activite }) => classe === 0 && !SANS_EVALUATION.includes(activite);
  // Avant cette règle, huit justes à la suite suffisaient : ce qui était gagné le reste.
  const DEPUIS = Date.UTC(2026, 11, 26, 15);
  const jourDe = (t) => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
  // Les dix premières réponses de chaque jour, dans l'ordre des jours ; un jour où il n'y en a pas dix ne compte pas.
  function premieres(journal, ici, m) {
    const jours = new Map();
    for (const l of lignes(journal, ici, [m])) { const j = jourDe(l.t); if (!jours.has(j)) jours.set(j, []); if (jours.get(j).length < questions) jours.get(j).push(l); }
    return [...jours].filter(([, liste]) => liste.length === questions).sort((a, b) => a[0] - b[0]);
  }
  const dixGagnantes = (journal, ici, m) => premieres(journal, ici, m).find(([, liste]) => justes(liste))?.[1] ?? null;
  const gagnee = (journal, ici, m) => dixGagnantes(journal, ici, m) !== null || dejaReussie(journal.filter((l) => l.t < DEPUIS), ici, m);
  const acquise = (journal, evaluations, ici, m) => { const e = evaluationDe(ici, m); return Boolean(e && E.valide(evaluations, e)) || gagnee(journal, ici, m); };
  // Faite aujourd'hui sans la coche : on n'y ramène pas avant un autre jour.
  const tentee = (journal, ici, m, jour) => premieres(journal, ici, m).some(([j]) => j === jour);
  const aTenter = (journal, evaluations, ici, jour) => (m) => !acquise(journal, evaluations, ici, m) && !tentee(journal, ici, m, jour);
  // La petite marque : déjà faite, pas encore sue.
  function aRevenir(journal, evaluations, classe, palier, activite, m) {
    const ici = { classe, palier, activite };
    return parJour(ici) && !acquise(journal, evaluations, ici, m) && premieres(journal, ici, m).length > 0;
  }
  // Ce qui attend depuis un autre jour, dans l'ordre des menus.
  function aRefaire(journal, evaluations, classe, palier, maintenant = Date.now()) {
    if (classe !== 0) return [];
    return M.groupes(palier, classe).flatMap((menu) => M.activites(palier, menu, classe).flatMap((activite) => {
      const ici = { classe, palier, activite };
      if (!parJour(ici) || finie(journal, evaluations, classe, palier, activite)) return [];
      return entrainements(ici).filter((m) => aRevenir(journal, evaluations, classe, palier, activite, m) && !tentee(journal, ici, m, jourDe(maintenant))).map((porte) => ({ menu, activite, porte }));
    }));
  }
  // Les évaluations que ces réponses viennent de gagner, à garder comme les autres : la coche ne s'en va plus, le nombre
  // du jour, le niveau suivant et le professeur la connaissent. Leurs dix questions sont celles de la dernière étape gagnée.
  function gagnees(journal, evaluations, classe, palier, activite) {
    const ici = { classe, palier, activite };
    if (!parJour(ici)) return [];
    return evaluationsDe(ici).filter((e) => !E.valide(evaluations, e)).flatMap((e) => {
      const listes = e.prets.map((l) => l.map((m) => dixGagnantes(journal, ici, m)).find(Boolean));
      if (!listes.every(Boolean)) return [];
      const dix = listes.reduce((a, b) => (b.at(-1).t > a.at(-1).t ? b : a));
      return [{ t: dix.at(-1).t, c: classe, p: palier, e: e.id, s: ASSEZ, q: dix.map((l) => ({ m: l.m, k: tireDe(l), n: l.n, r: M.reussie(l) ? null : l.e[0] ?? 0 })) }];
    });
  }
  // Le journal garde la réponse attendue et le calcul, pas le nombre tiré : on le retrouve.
  function tireDe({ a, p, m, n, c, o = "" }) {
    if (a === M.PROBLEMES) return n; // « Tout mélangé » : la sorte d'histoire n'est pas gardée
    return M.tirables(a, p, m, c).find((k) => { const s = M.question(p, a, m, k); return s.attendu === n && M.ecriture(s) === o; }) ?? n;
  }

  // Une activité est finie quand toutes ses évaluations sont réussies. Jusqu'à 5, où il n'y en a pas, quand chaque façon
  // de jouer est réussie. « Je compte », « Je trace » et « J'écris » gardent leur règle : aller au bout, ou dix réussites.
  function finie(journal, evaluations, classe, palier, activite) {
    const ici = { classe, palier, activite };
    if (parJour(ici)) return E.activiteValide(evaluations, classe, palier, activite) || entrainements(ici).every((m) => acquise(journal, evaluations, ici, m));
    if (evaluationsDe(ici).length > 0) return E.activiteValide(evaluations, classe, palier, activite);
    if (activite !== M.COMPTER && aFaire(journal, ici).length === 0) return true;
    return SANS_EVALUATION.includes(activite) && E.faite(evaluations, journal, classe, palier, activite);
  }
  // La coche d'une façon de jouer, petite tant qu'une évaluation la suit : huit sur dix du premier coup à l'entraînement, ou déjà son évaluation.
  function entrainee(journal, evaluations, classe, palier, activite, m) {
    const ici = { classe, palier, activite };
    if (parJour(ici)) return acquise(journal, evaluations, ici, m);
    const e = evaluationDe(ici, m);
    return dejaReussie(journal, ici, m) || Boolean(e && E.valide(evaluations, e));
  }

  // Les entraînements d'une activité, dans l'ordre. Un calcul se fait aussi boulier caché quand son évaluation le demande.
  function entrainements(ici) {
    const p = portes(ici).filter((q) => q !== ECOUTE);
    const demandes = evaluationsDe(ici).map((e) => e.prets.map((l) => l[0])).flat();
    return p.flatMap((q) => [q, ...demandes.filter((m) => m === `${q}-tete` && !p.includes(m))]);
  }
  // Celui d'après, puis ceux qui manquent avant. Ce que l'évaluation a déjà validé n'est plus à faire.
  function entrainementSuivant(journal, evaluations, ici, m, maintenant) {
    const tous = entrainements(ici);
    const rang = tous.indexOf(m);
    const manque = parJour(ici) ? aTenter(journal, evaluations, ici, jourDe(maintenant)) : (q) => { const e = evaluationDe(ici, q); return !dejaReussie(journal, ici, q) && !(e && E.valide(evaluations, e)); };
    return [...tous.slice(rang + 1), ...tous.slice(0, Math.max(0, rang))].find(manque) ?? null;
  }
  // La première évaluation pas encore réussie. Si l'entraînement qu'elle demande n'est plus sûr, on y revient d'abord.
  function evaluationSuivante(journal, evaluations, ici) {
    const p = portes(ici);
    const rang = (e) => p.indexOf(e.portes[0]);
    const e = evaluationsDe(ici).sort((a, b) => rang(a) - rang(b)).find((x) => !E.valide(evaluations, x));
    if (!e) return null;
    const manque = e.prets.find((l) => !l.some((m) => reussie(journal, ici, m)));
    return manque ? { porte: manque[0] } : { evaluer: e };
  }

  // Les tables : chacune a son évaluation, juste après elle.
  function tableSuivante(journal, evaluations, ici, m) {
    const p = portes(ici);
    const rang = p.indexOf(sorte(m));
    const porte = [...p.slice(rang + 1), ...p.slice(0, Math.max(0, rang))].find((q) => !E.valide(evaluations, evaluationDe(ici, q)));
    return porte ? { porte } : null;
  }

  // Le flash : savoir une vitesse suffit pour la coche, mais la suivante se propose une fois.
  function plusVite(journal, ici, m) {
    const tous = entrainements(ici);
    const q = m && parJour(ici) ? tous[tous.indexOf(m) + 1] : undefined;
    return q && lignes(journal, ici, [q]).length === 0 && evaluationsDe(ici).some((e) => e.prets.some((l) => l.includes(m) && l.includes(q))) ? q : null;
  }

  // L'étape d'après dans l'activité, « m » étant réussie ; null quand elle est terminée.
  function etapeSuivante(journal, evaluations, ici, m, maintenant) {
    if (ici.activite === M.TABLES) {
      const suite = E.ensuite(journal, evaluations, ici.classe, ici.palier, ici.activite, m);
      return suite?.evaluer || suite?.porte ? suite : tableSuivante(journal, evaluations, ici, m);
    }
    const porte = entrainementSuivant(journal, evaluations, ici, m, maintenant);
    if (plusVite(journal, ici, m)) return { porte: plusVite(journal, ici, m) };
    if (parJour(ici)) return porte && !finie(journal, evaluations, ici.classe, ici.palier, ici.activite) ? { porte } : null;
    return porte ? { porte } : evaluationSuivante(journal, evaluations, ici);
  }

  // Par où commencer une activité, ou la reprendre : { porte } ou { evaluer }.
  function entree(journal, evaluations, classe, palier, activite, maintenant = Date.now()) {
    const ici = { classe, palier, activite };
    const p = portes(ici);
    if (p[0] === ECOUTE && p.every((q) => (parJour(ici) ? lignes(journal, ici, [q]).length === 0 : !dejaReussie(journal, ici, q)))) return { porte: ECOUTE };
    if (activite === M.TABLES) {
      const { porte } = tableSuivante(journal, evaluations, ici, "") ?? { porte: p[0] };
      const e = evaluationDe(ici, porte);
      return !E.valide(evaluations, e) && E.prete(journal, e) ? { evaluer: e } : { porte };
    }
    return etapeSuivante(journal, evaluations, ici, "", maintenant) ?? { porte: p.find((q) => q !== ECOUTE) };
  }
  // Reste-t-il de quoi jouer dans cette activité ? Pas si tout ce qui manque attend demain.
  function aJouer(journal, evaluations, classe, palier, activite, maintenant = Date.now()) {
    const ici = { classe, palier, activite };
    return !finie(journal, evaluations, classe, palier, activite) && (!parJour(ici) || entrainements(ici).some(aTenter(journal, evaluations, ici, jourDe(maintenant))));
  }

  // L'activité d'après : la suite du menu, puis ce qui y manque encore, puis les autres menus dans l'ordre.
  function activiteSuivante(journal, evaluations, classe, palier, activite, maintenant = Date.now()) {
    const [refaire] = aRefaire(journal, evaluations, classe, palier, maintenant);
    if (refaire) return refaire;
    const menus = M.groupes(palier, classe).map((menu) => ({ menu, liste: M.activites(palier, menu, classe) }));
    const rang = menus.findIndex(({ liste }) => liste.includes(activite));
    const { menu, liste } = menus[rang];
    const place = liste.indexOf(activite);
    const ordre = [{ menu, liste: [...liste.slice(place + 1), ...liste.slice(0, place)] }, ...menus.slice(rang + 1), ...menus.slice(0, rang)];
    for (const m of ordre) {
      const a = m.liste.find((x) => aJouer(journal, evaluations, classe, palier, x, maintenant));
      if (a !== undefined) return { menu: m.menu, activite: a, ...entree(journal, evaluations, classe, palier, a, maintenant) };
    }
    return menus.every((m) => m.liste.every((x) => finie(journal, evaluations, classe, palier, x))) ? { niveau: true } : { demain: true };
  }

  // Une autre activité, sans finir celle-ci : plus loin dans le menu, puis dans les menus d'après, puis depuis le début.
  function autreActivite(journal, evaluations, classe, palier, activite, maintenant = Date.now()) {
    const toutes = M.groupes(palier, classe).flatMap((menu) => M.activites(palier, menu, classe).map((a) => ({ menu, activite: a })));
    const rang = toutes.findIndex((x) => x.activite === activite);
    return [...toutes.slice(rang + 1), ...toutes.slice(0, rang)].find((x) => aJouer(journal, evaluations, classe, palier, x.activite, maintenant)) ?? null;
  }

  // Au bravo : { encore }, { evaluer }, { porte }, { menu, activite, porte ou evaluer }, { niveau } quand tout est fini,
  // ou { demain } quand ce qui manque ne revient qu'un autre jour.
  function apresBravo(journal, evaluations, classe, palier, activite, m, maintenant = Date.now()) {
    const ici = { classe, palier, activite };
    if (activite === M.COMPTER) return activiteSuivante(journal, evaluations, classe, palier, activite, maintenant);
    if (parJour(ici)) {
      // Une étape revenue d'un autre jour : les autres qui attendent passent avant la suite.
      const [refaire] = premieres(journal, ici, m).some(([j]) => j < jourDe(maintenant)) ? aRefaire(journal, evaluations, classe, palier, maintenant) : [];
      return refaire ?? etapeSuivante(journal, evaluations, ici, m, maintenant) ?? activiteSuivante(journal, evaluations, classe, palier, activite, maintenant);
    }
    if (!reussie(journal, ici, m)) return { encore: true };
    return etapeSuivante(journal, evaluations, ici, m) ?? activiteSuivante(journal, evaluations, classe, palier, activite, maintenant);
  }

  // Après une évaluation réussie : ce qui reste de l'activité, sinon l'activité d'après.
  function apresEvaluation(journal, evaluations, e, maintenant = Date.now()) {
    const { classe, palier, activite } = e;
    const etape = activite === M.TABLES ? tableSuivante(journal, evaluations, e, e.portes.at(-1)) : etapeSuivante(journal, evaluations, { classe, palier, activite }, "", maintenant);
    return etape ?? activiteSuivante(journal, evaluations, classe, palier, activite, maintenant);
  }

  const api = { parJour, gagnees, aRevenir, aRefaire, aJouer, finie, entrainee, entrainements, entree, activiteSuivante, autreActivite, apresBravo, apresEvaluation, ECOUTE };
  if (typeof module === "object" && module.exports) module.exports = api;
  else global.MonBoulierChemin = api;
})(typeof globalThis === "object" ? globalThis : this);
