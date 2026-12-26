/*
 * Mon boulier — où mène le gros bouton orange, sans écran. Testé par tests/mon-boulier-chemin.test.mjs.
 * L'ordre voulu par Gwenaël : tous les entraînements de l'activité, puis ses évaluations l'une après l'autre (dix questions
 * sur les dés juste après dix dés, ce serait redondant), puis l'activité d'après du même menu ; le menu suivant seulement
 * quand celui-ci est fini. Les tables gardent leur évaluation après chacune. Rien n'est fermé : l'enfant peut aller ailleurs.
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

  // Une activité est finie quand toutes ses évaluations sont réussies. Jusqu'à 5, où il n'y en a pas, quand chaque façon
  // de jouer est réussie. « Je compte », « Je trace » et « J'écris » gardent leur règle : aller au bout, ou dix réussites.
  const SANS_EVALUATION = [M.COMPTER, M.TRACER, M.MANUSCRIT];
  function finie(journal, evaluations, classe, palier, activite) {
    const ici = { classe, palier, activite };
    if (evaluationsDe(ici).length > 0) return E.activiteValide(evaluations, classe, palier, activite);
    if (activite !== M.COMPTER && aFaire(journal, ici).length === 0) return true;
    return SANS_EVALUATION.includes(activite) && E.faite(evaluations, journal, classe, palier, activite);
  }
  // La petite coche d'une façon de jouer : huit sur dix du premier coup à l'entraînement, ou déjà son évaluation.
  function entrainee(journal, evaluations, classe, palier, activite, m) {
    const ici = { classe, palier, activite };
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
  function entrainementSuivant(journal, evaluations, ici, m) {
    const tous = entrainements(ici);
    const rang = tous.indexOf(m);
    const manque = (q) => { const e = evaluationDe(ici, q); return !dejaReussie(journal, ici, q) && !(e && E.valide(evaluations, e)); };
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

  // L'étape d'après dans l'activité, « m » étant réussie ; null quand elle est terminée.
  function etapeSuivante(journal, evaluations, ici, m) {
    if (ici.activite === M.TABLES) {
      const suite = E.ensuite(journal, evaluations, ici.classe, ici.palier, ici.activite, m);
      return suite?.evaluer || suite?.porte ? suite : tableSuivante(journal, evaluations, ici, m);
    }
    const porte = entrainementSuivant(journal, evaluations, ici, m);
    return porte ? { porte } : evaluationSuivante(journal, evaluations, ici);
  }

  // Par où commencer une activité, ou la reprendre : { porte } ou { evaluer }.
  function entree(journal, evaluations, classe, palier, activite) {
    const ici = { classe, palier, activite };
    const p = portes(ici);
    if (p[0] === ECOUTE && p.every((q) => !dejaReussie(journal, ici, q))) return { porte: ECOUTE };
    if (activite === M.TABLES) {
      const { porte } = tableSuivante(journal, evaluations, ici, "") ?? { porte: p[0] };
      const e = evaluationDe(ici, porte);
      return !E.valide(evaluations, e) && E.prete(journal, e) ? { evaluer: e } : { porte };
    }
    return etapeSuivante(journal, evaluations, ici, "") ?? { porte: p.find((q) => q !== ECOUTE) };
  }

  // L'activité d'après : la suite du menu, puis ce qui y manque encore, puis les autres menus dans l'ordre.
  function activiteSuivante(journal, evaluations, classe, palier, activite) {
    const menus = M.groupes(palier, classe).map((menu) => ({ menu, liste: M.activites(palier, menu, classe) }));
    const rang = menus.findIndex(({ liste }) => liste.includes(activite));
    const { menu, liste } = menus[rang];
    const place = liste.indexOf(activite);
    const ordre = [{ menu, liste: [...liste.slice(place + 1), ...liste.slice(0, place)] }, ...menus.slice(rang + 1), ...menus.slice(0, rang)];
    for (const m of ordre) {
      const a = m.liste.find((x) => !finie(journal, evaluations, classe, palier, x));
      if (a !== undefined) return { menu: m.menu, activite: a, ...entree(journal, evaluations, classe, palier, a) };
    }
    return { niveau: true };
  }

  // Une autre activité, sans finir celle-ci : plus loin dans le menu, puis dans les menus d'après, puis depuis le début.
  function autreActivite(journal, evaluations, classe, palier, activite) {
    const toutes = M.groupes(palier, classe).flatMap((menu) => M.activites(palier, menu, classe).map((a) => ({ menu, activite: a })));
    const rang = toutes.findIndex((x) => x.activite === activite);
    return [...toutes.slice(rang + 1), ...toutes.slice(0, rang)].find((x) => !finie(journal, evaluations, classe, palier, x.activite)) ?? null;
  }

  // Au bravo : { encore }, { evaluer }, { porte }, { menu, activite, porte ou evaluer }, ou { niveau } quand tout est fini.
  function apresBravo(journal, evaluations, classe, palier, activite, m) {
    const ici = { classe, palier, activite };
    if (activite === M.COMPTER) return activiteSuivante(journal, evaluations, classe, palier, activite);
    if (!reussie(journal, ici, m)) return { encore: true };
    return etapeSuivante(journal, evaluations, ici, m) ?? activiteSuivante(journal, evaluations, classe, palier, activite);
  }

  // Après une évaluation réussie : ce qui reste de l'activité, sinon l'activité d'après.
  function apresEvaluation(journal, evaluations, e) {
    const { classe, palier, activite } = e;
    const etape = activite === M.TABLES ? tableSuivante(journal, evaluations, e, e.portes.at(-1)) : etapeSuivante(journal, evaluations, { classe, palier, activite }, "");
    return etape ?? activiteSuivante(journal, evaluations, classe, palier, activite);
  }

  const api = { finie, entrainee, entrainements, entree, activiteSuivante, autreActivite, apresBravo, apresEvaluation, ECOUTE };
  if (typeof module === "object" && module.exports) module.exports = api;
  else global.MonBoulierChemin = api;
})(typeof globalThis === "object" ? globalThis : this);
