/*
 * Mon boulier — les écrans. Choisir sa classe → choisir une activité → (écouter, chiffres
 * ou lettres) → jouer ; à dix bonnes réponses, continuer ou changer d'activité. Les réponses
 * restent sur l'appareil, pour « Mon bilan » (l'enfant) et son détail (l'adulte).
 */
(function () {
  "use strict";

  const M = window.MonBoulier;
  const { COMPTER, CONSTRUIRE, LIRE, ECRIRE, FLASH, VOISIN, COMPARER, CACHEES } = M;
  const memoire = window.MonBoulierMemoire;

  const TEXTES = {
    fr: {
      appli: "Mon boulier", retour: "Retour", maison: "Menu", ecouter: "Écouter", langue: "Changer de langue",
      classe: "Tu es en quelle classe ?", classes: ["Grande section", "CP", "CE1 et plus"], jusqua: "jusqu’à ",
      billes: "Couleur des billes", blanc: "Blanc", bleu: "Bleu", voix: "Lire les consignes", toujours: "Toujours", auBouton: "Au haut-parleur", quoi: "Que veux-tu faire ?", classesDites: ["Grande section", "Cé pé", "Cé euh un, et plus"], bille: "Bille ", comment: "Comment veux-tu jouer ?", vitesse: "À quelle vitesse ?",
      activites: ["Je compte", "Je construis", "Je lis", "J’écris", "Flash", "Le voisin", "Je compare", "Billes cachées"],
      portes: { oreille: "J’écoute", chiffres: "En chiffres", lettres: "En lettres", apres: "Juste après", avant: "Juste avant", plus: "Le plus", moins: "Le moins", billes: "Avec le boulier" }, tete: "Sans le boulier", vitesses: ["Doucement", "Vite", "Très vite"],
      seconde: (s) => `${String(s).replace(".", ",")} s`,
      compter: "Pousse les billes une par une", compterDix: "Pousse les rangées de dix",
      consignes: [null, "Pousse le bon nombre de billes", "Quel est le nombre ?", "Écris ce nombre", "Combien de billes as-tu vues ?"],
      apres: "Quel nombre vient juste après ?", avant: "Quel nombre vient juste avant ?", plus: "Où y en a-t-il le plus ?", moins: "Où y en a-t-il le moins ?",
      cachees: (p) => `Il y a ${p} billes en tout. Combien sont cachées ?`, complete: (p) => `Complète pour faire ${p}`, plusGrand: "Quel est le plus grand nombre ?", plusPetit: "Quel est le plus petit nombre ?",
      font: (a, b, p) => `${a} et ${b}, ça fait ${p}`,
      touche: "Touche le nombre que tu entends",
      combien: "Combien de billes ?", regarde: "Regarde bien…", montrer: "Montrer", revoir: "Revoir",
      verifier: "Vérifier", suivant: "Suivant",
      oui: "Oui !", encore: "Essaie encore", montre: "Regarde : c’est ", bravo: "Bravo !", bonnes: " bonnes réponses", compteFini: "Bravo ! Tu as compté jusqu’à ", jusquIci: "Tu as compté jusqu’à ",
      effacer: "Effacer", bonnesReponses: "Bonnes réponses", continuer: "Continuer", changer: "Changer d’activité",
      bilan: "Mon bilan", bilanVide: "Joue un peu, et reviens voir ici !", connus: "Je connais bien", revoirs: "À revoir", encours: "J’apprends",
      trouve: (n) => (n > 1 ? `Tu as trouvé ${n} nombres du premier coup !` : n === 1 ? "Tu as trouvé 1 nombre du premier coup !" : "Continue, tu vas y arriver !"),
      detail: "Détail pour l’adulte", periodes: ["Aujourd’hui", "7 jours", "Tout"], rien: "Aucune réponse sur cette période.",
      colonnes: ["Activité", "Niveau", "Questions", "Justes", "Fausses"], porteDetail: { seul: "", oreille: "à l’oreille", chiffres: "en chiffres", lettres: "en lettres", apres: "juste après", avant: "juste avant", plus: "le plus", moins: "le moins", billes: "" },
      resume: (b) => `${b.total} question${b.total > 1 ? "s" : ""} : ${b.justes} juste${b.justes > 1 ? "s" : ""} du premier coup, ${b.fausses} fausse${b.fausses > 1 ? "s" : ""}.`,
      parActivite: "Par activité", nombresARevoir: "Les nombres à revoir", nombresConnus: "Les nombres bien connus", aucun: "Aucun pour l’instant.", surFois: (n, f, t) => `${n} : ${f} erreur${f > 1 ? "s" : ""} sur ${t}`,
      confusions: "Ses erreurs", confusion: (c, ou) => `<b>${c.n}</b> attendu, <b>${c.reponse}</b> répondu${c.fois > 1 ? `, ${c.fois} fois` : ""} <small>(${ou})</small>`,
      note: "Une réponse est comptée juste quand elle est bonne du premier coup. Un nombre est bien connu quand ses dernières réponses sont justes, là où l’enfant le construit, le lit ou l’écrit. Le bilan reste sur cet appareil, dans ce navigateur : il n’est envoyé nulle part.",
      vider: "Effacer le bilan", viderSur: "Oui, tout effacer", annuler: "Annuler",
    },
    en: {
      appli: "My rekenrek", retour: "Back", maison: "Menu", ecouter: "Listen", langue: "Change language",
      classe: "Which class are you in?", classes: ["Reception", "Year 1", "Year 2 and up"], jusqua: "up to ",
      billes: "Bead colour", blanc: "White", bleu: "Blue", voix: "Read instructions aloud", toujours: "Always", auBouton: "With the speaker", quoi: "What do you want to do?", classesDites: ["Reception", "Year 1", "Year 2 and up"], bille: "Bead ", comment: "How do you want to play?", vitesse: "How fast?",
      activites: ["I count", "I build", "I read", "I write", "Flash", "Neighbours", "I compare", "Hidden beads"],
      portes: { oreille: "I listen", chiffres: "In digits", lettres: "In words", apres: "Just after", avant: "Just before", plus: "The most", moins: "The fewest", billes: "With the rekenrek" }, tete: "Without the rekenrek", vitesses: ["Slowly", "Fast", "Very fast"],
      seconde: (s) => `${s} s`,
      compter: "Push the beads one by one", compterDix: "Push the rows of ten",
      consignes: [null, "Push the right number of beads", "What is the number?", "Write this number", "How many beads did you see?"],
      apres: "Which number comes just after?", avant: "Which number comes just before?", plus: "Which has the most?", moins: "Which has the fewest?",
      cachees: (p) => `There are ${p} beads in all. How many are hidden?`, complete: (p) => `Make it up to ${p}`, plusGrand: "Which number is greater?", plusPetit: "Which number is smaller?",
      font: (a, b, p) => `${a} and ${b} make ${p}`,
      touche: "Touch the number you hear",
      combien: "How many beads?", regarde: "Look carefully…", montrer: "Show me", revoir: "See again",
      verifier: "Check", suivant: "Next",
      oui: "Yes!", encore: "Try again", montre: "Look: it is ", bravo: "Well done!", bonnes: " correct answers", compteFini: "Well done! You counted to ", jusquIci: "You counted to ",
      effacer: "Delete", bonnesReponses: "Correct answers", continuer: "Keep going", changer: "Change activity",
      bilan: "My progress", bilanVide: "Play a little, then come back here!", connus: "I know these well", revoirs: "To practise", encours: "I’m learning",
      trouve: (n) => (n > 1 ? `You got ${n} numbers right first time!` : n === 1 ? "You got 1 number right first time!" : "Keep going, you’ll get there!"),
      detail: "Details for grown-ups", periodes: ["Today", "7 days", "All"], rien: "No answers in this period.",
      colonnes: ["Activity", "Level", "Questions", "Right", "Wrong"], porteDetail: { seul: "", oreille: "by ear", chiffres: "in digits", lettres: "in words", apres: "just after", avant: "just before", plus: "the most", moins: "the fewest", billes: "" },
      resume: (b) => `${b.total} question${b.total === 1 ? "" : "s"}: ${b.justes} right first time, ${b.fausses} wrong.`,
      parActivite: "By activity", nombresARevoir: "Numbers to practise", nombresConnus: "Numbers known well", aucun: "None yet.", surFois: (n, f, t) => `${n}: ${f} mistake${f === 1 ? "" : "s"} out of ${t}`,
      confusions: "Mistakes", confusion: (c, ou) => `expected <b>${c.n}</b>, answered <b>${c.reponse}</b>${c.fois > 1 ? `, ${c.fois} times` : ""} <small>(${ou})</small>`,
      note: "An answer counts as right when it is correct first time. A number is known well when its latest answers are right when building, reading or writing it. This stays on this device, in this browser: it is not sent anywhere.",
      vider: "Delete all progress", viderSur: "Yes, delete everything", annuler: "Cancel",
    },
  };

  const trait = (d, taille = 30, epaisseur = 3) => `<svg style="width:${taille / 10}rem;height:${taille / 10}rem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${epaisseur}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const HAUT_PARLEUR = '<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>';
  const FLECHE_RETOUR = '<path d="M15 5l-7 7 7 7"/>';
  const FLECHE_SUITE = '<path d="M9 5l7 7-7 7"/>';
  const GRILLE = '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>';
  const COCHE = '<path d="M4 13l5 5L20 6"/>';
  const BARRES = '<svg style="width:2.8rem;height:2.8rem" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21V12h5v9z" fill="#f58220"/><path d="M10 21V4h5v17z" fill="#0a8f8a"/><path d="M17 21V8h5v13z" fill="#0b5c8f"/></svg>';
  const rond = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d63a3a" stroke="#9c1f1f" stroke-width="1.2"/>`;
  const DESSINS = [
    `<path d="M3 24h42"/>${rond(9, 24)}${rond(20, 24)}${rond(38, 24)}`,
    `<path d="M3 24h42"/>${rond(8, 24)}${rond(18, 24)}${rond(28, 24)}<path d="M43 36H31M35 31l-5 5 5 5"/>`,
    `<path d="M3 15h42"/>${rond(9, 15)}${rond(19, 15)}${rond(29, 15)}<path d="M20 31l4-3v14M20 42h8" opacity="0"/><text x="24" y="44" text-anchor="middle" font-size="20" font-weight="700" fill="#16304f" stroke="none">3</text>`,
    '<path d="M8 40l3-10L32 9l7 7-21 21zM28 13l7 7"/>',
    '<path d="M27 4L12 27h11l-3 17 16-24H25z" fill="#f9c23c"/>',
    `<path d="M3 30h42"/>${rond(9, 30)}${rond(19, 30)}${rond(38, 30)}<path d="M19 20c3-8 14-8 17 0M37 13l-1 7-7-1"/>`,
    `${rond(8, 16)}${rond(18, 16)}${rond(28, 16)}${rond(38, 16)}${rond(8, 34)}${rond(18, 34)}`,
    `<path d="M3 24h42"/>${rond(8, 24)}${rond(18, 24)}<path d="M25 11h20v26H25z" fill="#16304f"/><path d="M32 21c0-5 7-5 7-1 0 3-3.5 3-3.5 6M35.5 31v.2" stroke="#fff"/>`,
  ];

  const dessin = (a) => `<svg viewBox="0 0 48 48" fill="none" stroke="#16304f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DESSINS[a]}</svg>`;
  const MAISON = '<path d="M3.5 11.5L12 4l8.5 7.5M6 10v10h12V10M10 20v-5h4v5"/>';

  const racine = document.getElementById("appli");
  const garde = memoire.reglages();
  const etat = {
    ecran: garde.classe === null ? "classe" : "activites",
    langue: garde.langue || (/^en/i.test(navigator.language || "") ? "en" : "fr"),
    classe: garde.classe ?? 0, palier: garde.palier ?? M.CLASSES[0].paliers[0], bleu: garde.bleu, voix: garde.voix,
    activite: COMPTER, porte: "seul",
    serie: null, rangees: [], tape: "", ratees: [], flash: "", // flash : « pret » → « attente » → « montre » → « cache »
    fete: false, periode: 2, effacement: false,
  };
  let minuterie = 0;
  let classeChoisie = garde.classe !== null;
  let T = TEXTES[etat.langue];

  function garder() {
    const { langue, classe, palier, bleu, voix } = etat;
    memoire.garderReglages({ langue, classe, palier, bleu, voix });
  }

  // ---- La voix ----

  const synthese = window.speechSynthesis;
  let paroles = []; // gardées ici : sans référence, certains navigateurs s'arrêtent après la première

  function voixDe(langue) {
    const voix = synthese.getVoices().filter((v) => v.lang.toLowerCase().startsWith(langue));
    const pays = (v) => /^(fr[-_]fr|en[-_]gb)$/i.test(v.lang);
    // Une voix installée sur l'appareil d'abord : les voix en ligne sautent parfois des phrases.
    return voix.find((v) => v.localService && pays(v)) || voix.find((v) => v.localService) || voix.find(pays) || voix[0];
  }
  function taire() {
    paroles = [];
    if (synthese) synthese.cancel();
    racine.querySelectorAll(".lu").forEach((e) => e.classList.remove("lu"));
  }
  // Chaque phrase est un texte, ou [texte, sélecteur] : le bouton désigné se soulève pendant qu'on le lit.
  function ajouterParoles(...phrases) {
    if (!synthese) return;
    try {
      const langue = etat.langue === "fr" ? "fr" : "en";
      const choisie = voixDe(langue);
      for (const phrase of phrases) {
        const [texte, bouton] = Array.isArray(phrase) ? phrase : [phrase, ""];
        const parole = new SpeechSynthesisUtterance(String(texte));
        parole.lang = langue === "fr" ? "fr-FR" : "en-GB";
        if (choisie) parole.voice = choisie;
        parole.rate = 0.85;
        if (bouton) {
          const lever = (oui) => { if (paroles.includes(parole)) racine.querySelector(bouton)?.classList.toggle("lu", oui); };
          parole.onstart = () => lever(true);
          parole.onend = () => lever(false);
          parole.onerror = () => lever(false);
        }
        paroles.push(parole);
        synthese.speak(parole);
      }
    } catch { /* pas de voix : le jeu continue à l'écran */ }
  }
  function dire(...phrases) {
    taire();
    ajouterParoles(...phrases);
  }
  // Ce que l'appli dit d'elle-même. Le haut-parleur, les nombres à écouter et « Je compte » parlent toujours.
  const voixSeule = () => etat.voix ?? M.CLASSES[etat.classe].voix;
  const direSeul = (...phrases) => { if (voixSeule()) dire(...phrases); else taire(); };
  const mot = (n) => M.enLettres(n, etat.langue);

  // ---- Ce que demande l'activité en cours ----

  const grand = () => etat.palier > 20;
  const seulement = (activite) => etat.activite === activite;
  const deTete = () => etat.porte.endsWith("-tete");
  const sorte = () => etat.porte.replace("-tete", "");
  const fini = () => etat.serie && (etat.serie.etat === "juste" || etat.serie.etat === "montre");
  const parDix = () => seulement(COMPTER) && grand();
  const pousse = () => (seulement(COMPTER) && M.somme(etat.rangees) < etat.palier) || (seulement(CONSTRUIRE) && !fini());
  // Une touche par nombre pour les petits ; dès qu'il faut deux chiffres pour écrire, un clavier.
  function clavier() {
    if (seulement(LIRE) && etat.porte === "lettres") return "mots";
    if (seulement(ECRIRE)) return etat.palier <= 10 ? "nombres" : "chiffres";
    if (seulement(LIRE) || seulement(FLASH) || seulement(VOISIN) || seulement(CACHEES)) return grand() ? "chiffres" : "nombres";
    return "";
  }
  function consigne() {
    if (seulement(COMPTER)) return parDix() ? T.compterDix : T.compter;
    if (seulement(VOISIN)) return T[sorte()];
    if (seulement(COMPARER)) return deTete() ? { plus: T.plusGrand, moins: T.plusPetit }[sorte()] : T[sorte()];
    if (seulement(CACHEES)) return (deTete() ? T.complete : T.cachees)(etat.palier);
    if (seulement(ECRIRE) && clavier() === "nombres" && etat.porte === "oreille") return T.touche;
    return T.consignes[etat.activite];
  }

  // ---- Les écrans de choix, lus bouton après bouton ----

  const cible = (faire, valeur) => `[data-faire="${faire}"]${valeur === undefined ? "" : `[data-valeur="${valeur}"]`}`;
  const lectureClasse = () => [T.classe, ...T.classesDites.map((nom, c) => [nom, cible("classe", c)])];
  const lectureActivites = () => [T.quoi, ...M.activites(etat.palier).map((a) => [T.activites[a], cible("activite", a)])];
  function lecturePortes() {
    const portes = M.portes(etat.classe, etat.activite);
    if (etat.activite === FLASH) return [T.vitesse, ...portes.map((p, i) => [T.vitesses[i], cible("porte", p)])];
    return [T.comment, ...portes.map((p) => {
      const sans = p.endsWith("-tete");
      const nom = T.portes[p.replace("-tete", "")];
      return [p === "billes-tete" ? T.tete : sans ? `${nom}, ${T.tete.toLowerCase()}` : nom, cible("porte", p)];
    })];
  }
  const lectureFete = () => [[T.changer, cible("changer")], [T.continuer, cible("continuer")]];

  // ---- Les changements d'écran ----

  function aller(ecran) {
    window.clearTimeout(minuterie);
    etat.ecran = ecran;
    etat.serie = null;
    etat.fete = false;
    etat.effacement = false;
    taire();
    dessiner();
  }
  function ouvrir(activite) {
    etat.activite = activite;
    const portes = M.portes(etat.classe, activite);
    if (portes.length === 1) { commencer(portes[0]); return; }
    aller("portes");
    direSeul(...lecturePortes());
  }
  function commencer(porte) {
    window.clearTimeout(minuterie);
    etat.ecran = "jeu";
    etat.porte = porte;
    etat.serie = seulement(COMPTER) ? null : M.nouvelleSerie(etat.palier, Math.random, { activite: etat.activite, porte });
    preparer();
    if (porte === "oreille") dire(...(voixSeule() ? [consigne()] : []), ...enonce());
    else direSeul(consigne(), ...enonce());
  }
  // Ce qui se dit à chaque question, en plus de la consigne du début.
  function enonce() {
    if (etat.porte === "oreille") return [mot(etat.serie.nombre)];
    if (seulement(VOISIN)) return [mot(etat.serie.montre)];
    return [];
  }
  function preparer() {
    window.clearTimeout(minuterie);
    etat.tape = "";
    etat.ratees = [];
    etat.fete = false;
    etat.flash = seulement(FLASH) ? "pret" : "";
    etat.rangees = M.ranger(seulement(COMPTER) || seulement(CONSTRUIRE) || seulement(ECRIRE) ? 0 : etat.serie.montre, etat.palier);
    dessiner();
  }
  function questionSuivante() {
    M.questionSuivante(etat.serie);
    preparer();
    if (etat.porte === "oreille") dire(...enonce());
    else direSeul(...enonce());
    if (seulement(FLASH)) montrerFlash();
  }
  function montrerFlash() {
    window.clearTimeout(minuterie);
    // Un court rideau d'abord : l'enfant se prépare, et les billes finissent de glisser sans qu'on les voie.
    etat.flash = "attente";
    etat.tape = "";
    dessiner();
    minuterie = window.setTimeout(() => {
      etat.flash = "montre";
      dessiner();
      minuterie = window.setTimeout(() => { etat.flash = "cache"; dessiner(); }, M.secondesFlash(etat.porte) * 1000);
    }, 700);
  }
  // Le bravo laisse d'abord voir la réponse sur le boulier.
  function feter() {
    minuterie = window.setTimeout(() => { etat.fete = true; dessiner(); if (voixSeule()) ajouterParoles(...lectureFete()); }, 1300);
  }
  function repondre(valeur) {
    if (!etat.serie || fini() || (etat.flash && etat.flash !== "cache")) return;
    const { serie } = etat;
    const resultat = M.repondre(serie, valeur);
    memoire.noterReponse(serie, { c: etat.classe, a: etat.activite, m: etat.porte }, valeur);
    etat.tape = "";
    if (resultat === "encore") {
      etat.ratees.push(valeur);
      direSeul(T.encore);
    } else {
      // Les billes cachées restent où elles sont : c'est le rideau qui s'ouvre.
      if (!seulement(CACHEES)) etat.rangees = M.ranger(serie.attendu, etat.palier);
      etat.flash = "";
      const phrase = seulement(CACHEES) ? T.font(mot(serie.montre), mot(serie.attendu), mot(etat.palier)) : mot(serie.attendu);
      if (resultat === "montre") direSeul(seulement(CACHEES) ? phrase : T.montre + phrase);
      else if (M.estBravo(serie)) direSeul(phrase, T.bravo, mot(serie.bonnes) + T.bonnes);
      else direSeul(phrase);
    }
    dessiner();
    if (M.estBravo(serie)) feter();
  }
  function taper(chiffre) {
    if (fini() || (etat.flash && etat.flash !== "cache")) return;
    if (etat.serie.etat === "encore") etat.serie.etat = "cherche";
    if (etat.tape.length < 3) etat.tape += chiffre;
    dessiner();
  }
  function effacer() { etat.tape = etat.tape.slice(0, -1); dessiner(); }
  function validerTape() { if (etat.tape !== "") repondre(Number(etat.tape)); }

  // Le gros bouton du bas : un seul à la fois.
  function action() {
    if (seulement(COMPTER) || M.estBravo(etat.serie)) return null;
    if (fini()) return { nom: T.suivant, faire: questionSuivante, suivant: true };
    if (seulement(CONSTRUIRE)) return { nom: T.verifier, faire: () => repondre(M.somme(etat.rangees)) };
    if (seulement(FLASH) && (etat.flash === "pret" || etat.flash === "cache")) return { nom: etat.flash === "pret" ? T.montrer : T.revoir, faire: montrerFlash };
    return null;
  }

  // ---- Le dessin ----

  const boutonVoix = (faire, nom = T.ecouter) => `<button class="rond voix" data-faire="${faire}" aria-label="${nom}">${trait(HAUT_PARLEUR, 34, 2.4)}</button>`;

  function haut() {
    // La maison mène au menu des activités ; la flèche, un seul écran en arrière quand ce n'est pas le même endroit.
    const accueil = etat.ecran === "classe";
    const maison = !accueil && etat.ecran !== "activites" && !(etat.ecran === "bilan" && !classeChoisie);
    const retour = etat.ecran === "detail" || etat.ecran === "activites" || (etat.ecran === "bilan" && !maison) || (etat.ecran === "jeu" && M.portes(etat.classe, etat.activite).length > 1);
    const titre = accueil ? T.appli : etat.ecran === "activites" ? T.classes[etat.classe] : etat.ecran === "bilan" ? T.bilan : etat.ecran === "detail" ? T.detail : T.activites[etat.activite];
    let milieu = "";
    if (etat.ecran === "jeu" && etat.serie) {
      const { bonnes } = etat.serie;
      const pleins = bonnes && bonnes % 10 === 0 && fini() ? 10 : bonnes % 10;
      milieu = Array.from({ length: 10 }, (_, i) => `<span class="point${i < pleins ? " plein" : ""}"></span>`).join("")
        + `<span class="compte" role="img" aria-label="${T.bonnesReponses} : ${bonnes}">${trait(COCHE, 32, 4)}${bonnes}</span>`;
    }
    const apres = etat.ecran === "classe" || etat.ecran === "activites" ? `<button class="apres" data-faire="bilan" aria-label="${T.bilan}">${BARRES}<span>${T.bilan}</span></button>` : "";
    return `<header class="haut">
      ${maison ? `<button class="rond" data-faire="maison" aria-label="${T.maison}">${trait(MAISON, 32, 2.6)}</button>` : ""}${retour ? `<button class="rond" data-faire="retour" aria-label="${T.retour}">${trait(FLECHE_RETOUR)}</button>` : ""}
      <h2>${titre}</h2><div class="milieu">${milieu}</div>${apres}
      ${etat.ecran === "jeu" ? "" : `<button class="langues" data-faire="langue" aria-label="${T.langue}"><span class="${etat.langue === "fr" ? "choisi" : ""}">FR</span><span class="${etat.langue === "en" ? "choisi" : ""}">EN</span></button>`}
    </header>`;
  }

  // Cinq billes d'une couleur, cinq de l'autre ; les couleurs s'échangent après cinq rangées.
  const estRouge = (r, i) => (r < 5 ? i < 5 : i >= 5);

  const reglage = (nom, faire, choix) => `<div class="reglage" role="group" aria-label="${nom}"><span>${nom}</span>${choix.map(([valeur, texte, choisi]) => `<button data-faire="${faire}" data-valeur="${valeur}" aria-pressed="${choisi}">${texte}</button>`).join("")}</div>`;

  function ecranClasse() {
    const minis = [[[10], 2.2], [[10, 10], 2.2], [Array(10).fill(10), 1.2]];
    const cartes = T.classes.map((nom, c) => {
      const [rangees, taille] = minis[c];
      const mini = rangees.map((n, r) => `<div>${Array.from({ length: n }, (_, i) => `<i class="${estRouge(r, i) ? "r" : ""}" style="width:${taille}rem;height:${taille}rem"></i>`).join("")}</div>`).join("");
      return `<button class="carte" data-faire="classe" data-valeur="${c}"><span class="mini">${mini}</span><b>${nom}</b><small>${T.jusqua}${M.CLASSES[c].paliers.at(-1)}</small></button>`;
    }).join("");
    return `<main class="ecran"><div class="titre"><h1>${T.classe}</h1>${boutonVoix("direClasse")}</div><div class="cartes">${cartes}</div>
      <div class="reglages">${reglage(T.billes, "billes", [["blanc", `<i class="r"></i><i></i>${T.blanc}`, !etat.bleu], ["bleu", `<i class="r"></i><i class="b"></i>${T.bleu}`, etat.bleu]])}
      ${reglage(T.voix, "voix", [["toujours", T.toujours, voixSeule()], ["bouton", T.auBouton, !voixSeule()]])}</div></main>`;
  }

  function ecranActivites() {
    const onglets = M.CLASSES[etat.classe].paliers.map((p) => `<button data-faire="palier" data-valeur="${p}" aria-pressed="${p === etat.palier}">${T.jusqua}${p}</button>`).join("");
    const cartes = M.activites(etat.palier).map((a, i) => `<button class="carte" data-faire="activite" data-valeur="${a}"><span class="numero">${i + 1}</span>
      ${dessin(a)}<b>${T.activites[a]}</b></button>`).join("");
    return `<main class="ecran"><div class="onglets">${boutonVoix("direActivites")}${onglets}</div><div class="cartes petites">${cartes}</div></main>`;
  }

  const SEPT = `<svg style="width:17rem;height:3rem" viewBox="0 0 74 12" aria-hidden="true">${[6, 16, 26, 36, 46, 56, 66].map((x, i) => (i < 5 ? rond(x, 6) : `<circle cx="${x}" cy="6" r="5" fill="#fff" stroke="#7d8c9b" stroke-width="1.2"/>`)).join("")}</svg>`;
  const grandDessin = (a) => dessin(a).replace("<svg", '<svg style="width:14rem;height:14rem"');
  // Quatre billes et deux billes ; un cadre entoure celles qu'on cherche.
  const comparaison = (ligne) => `<svg style="width:15rem;height:15rem" viewBox="0 0 48 48" fill="none" stroke="#16304f" stroke-width="2.4" aria-hidden="true">${[8, 18, 28, 38].map((x) => rond(x, 15)).join("")}${[8, 18].map((x) => rond(x, 33)).join("")}<rect x="1" y="${ligne ? 25.5 : 7.5}" width="${ligne ? 24 : 44}" height="15" rx="7" stroke="#f58220"/></svg>`;

  function ecranPortes() {
    const portes = M.portes(etat.classe, etat.activite);
    const cartes = portes.map((p, i) => {
      let image, nom;
      if (etat.activite === FLASH) {
        const eclair = `<svg style="width:5.4rem;height:5.4rem" viewBox="0 0 48 48" fill="#f9c23c" stroke="#16304f" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true"><path d="M27 4L12 27h11l-3 17 16-24H25z"/></svg>`;
        image = `<span class="image vitesse"><span style="display:flex">${eclair.repeat(i + 1)}</span>${T.seconde(M.secondesFlash(p))}</span>`;
        nom = T.vitesses[i];
      } else {
        const base = p.replace("-tete", "");
        const tete = base !== p;
        const face = { oreille: trait(HAUT_PARLEUR, 110, 2.4), chiffres: "7", lettres: mot(7), apres: `${tete ? "" : SEPT}7 ?`, avant: `${tete ? "" : SEPT}? 7`,
          plus: tete ? "7 &gt; 4" : comparaison(0), moins: tete ? "4 &lt; 7" : comparaison(1), billes: tete ? "7 + ?" : grandDessin(CACHEES) }[base];
        image = `<span class="image ${{ oreille: "oreille", chiffres: "chiffre" }[p] || ""}">${face}</span>`;
        nom = tete && base === "billes" ? T.tete : T.portes[base] + (tete ? `<small>${T.tete}</small>` : "");
      }
      return `<button class="carte" data-faire="porte" data-valeur="${p}">${image}<b>${nom}</b></button>`;
    }).join("");
    return `<main class="ecran"><div class="titre"><h1>${etat.activite === FLASH ? T.vitesse : T.comment}</h1>${boutonVoix("direPortes")}</div><div class="cartes${portes.length > 3 ? " quatre" : ""}">${cartes}</div></main>`;
  }

  // La taille du boulier selon l'écran, en rem. Les proportions sont celles des outils du site
  // (bille 38, rangée 56, tige 820, montants 30) : une rangée fait environ une bille et demie, et la
  // tige laisse un grand vide au milieu. Le vide se resserre un peu quand la place manque.
  function mesures() {
    const forme = document.documentElement.dataset.forme;
    if (seulement(COMPARER)) return { petite: { bille: 2.7, pas: 4, large: 35 }, haute: { bille: 4, pas: 5.9, large: 60 }, large: { bille: 4.7, pas: 6.9, large: 88 } }[forme];
    if (grand()) return { petite: { bille: 2.9, pas: 4, large: 43 }, haute: { bille: 4, pas: 5.6, large: 73 }, large: { bille: 3.9, pas: 5.6, large: 70 } }[forme];
    return { petite: { bille: 3, pas: 4.6, large: 43 }, haute: { bille: 4.4, pas: 6.5, large: 73 }, large: { bille: 5, pas: 7.4, large: 104 } }[forme];
  }
  // Billes cachées jusqu'à 5 : une tige de cinq billes, sinon les cinq autres feraient douter du total.
  const parTige = () => (seulement(CACHEES) && etat.palier === 5 ? 5 : 10);
  const gaucheBille = (m, i, n) => (i < n ? i * m.bille : m.large - (parTige() - i) * m.bille);

  function boulier(rangees = etat.rangees) {
    const m = mesures();
    const billes = rangees.map((n, r) => {
      const y = 0.8 + (r + 0.5) * m.pas;
      return `<div class="tige" style="top:${y}rem"></div>` + Array.from({ length: parTige() }, (_, i) => `<button class="bille${estRouge(r, i) ? " r" : ""}" data-r="${r}" data-i="${i}" ${pousse() ? "" : "tabindex=\"-1\""} aria-label="${T.bille}${10 * r + i + 1}"
        style="left:${gaucheBille(m, i, n)}rem;top:${y - m.bille / 2}rem;width:${m.bille}rem;height:${m.bille}rem"></button>`).join("") + (seulement(CACHEES) ? `<div class="store" data-r="${r}" style="top:${y - m.pas / 2}rem;height:${m.pas}rem"></div>` : "");
    }).join("");
    return `<div class="boulier" style="width:${m.large}rem;height:${rangees.length * m.pas + 1.6}rem">${billes}<div class="rideau" hidden></div></div>`;
  }

  // Le boulier reste en place d'une question à l'autre : ses billes glissent.
  function placerBilles() {
    const m = mesures();
    racine.querySelectorAll(".bille").forEach((b) => { b.style.left = `${gaucheBille(m, Number(b.dataset.i), etat.rangees[b.dataset.r])}rem`; });
    // Le store descend juste après la dernière bille visible : il ne dit rien de plus que les billes.
    racine.querySelectorAll(".store").forEach((store) => {
      const n = etat.rangees[store.dataset.r];
      store.style.left = fini() ? "100%" : `${n * m.bille + 0.3}rem`;
      store.textContent = fini() || n === 10 ? "" : "?";
      store.hidden = n === 10;
    });
    racine.querySelector(".boulier").classList.toggle("fige", !pousse());
    const rideau = racine.querySelector(".rideau");
    const cache = (etat.flash !== "" && etat.flash !== "montre") || (deTete() && !fini());
    rideau.hidden = !cache;
    rideau.classList.toggle("clair", deTete());
    rideau.textContent = !cache ? "" : etat.flash === "attente" ? T.regarde : deTete() ? "?" : T.combien;
  }

  function touches() {
    const genre = clavier();
    if (!genre) return "";
    const forme = document.documentElement.dataset.forme;
    const large = forme === "large";
    const petite = forme === "petite";
    const juste = (n) => (fini() && n === etat.serie.attendu ? " juste" : etat.ratees.includes(n) ? " ratee" : "");
    let boutons, colonnes, largeur;
    if (genre === "mots") {
      const choix = M.choixEnLettres(etat.serie.nombre, etat.palier);
      boutons = choix.map((n) => `<button class="mots${juste(n)}" data-faire="repondre" data-valeur="${n}">${mot(n)}</button>`).join("");
      colonnes = large ? (grand() ? 1 : 4) : 2;
      largeur = petite ? 21 : large && !grand() ? 25 : 34;
    } else if (genre === "nombres") {
      boutons = Array.from({ length: etat.palier + 1 }, (_, n) => `<button class="${juste(n)}" data-faire="repondre" data-valeur="${n}">${n}</button>`).join("");
      colonnes = large ? Math.min(11, etat.palier + 1) : petite ? (etat.palier > 10 ? 7 : 6) : etat.palier > 10 ? 7 : 6;
      largeur = petite ? (etat.palier > 10 ? 5.4 : 6.4) : 8.6;
    } else {
      const efface = `<button data-faire="effacer" aria-label="${T.effacer}">←</button>`;
      const ok = '<button class="ok" data-faire="valider">OK</button>';
      const chiffre = (c) => `<button data-faire="chiffre" data-valeur="${c}">${c}</button>`;
      const enLigne = !grand();
      boutons = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(chiffre).join("") + (enLigne ? chiffre(0) + efface + ok : efface + chiffre(0) + ok);
      colonnes = enLigne ? (large ? 12 : 6) : petite || !large ? 6 : 3;
      if (!enLigne && colonnes === 6) boutons = [1, 2, 3, 4, 5].map(chiffre).join("") + efface + [6, 7, 8, 9, 0].map(chiffre).join("") + ok;
      largeur = petite ? 6.4 : enLigne ? (large ? 8 : 10) : large ? 11 : 10;
    }
    return `<div class="touches" style="grid-template-columns:repeat(${colonnes},${largeur}rem)">${boutons}</div>`;
  }

  function rangeeNombre() {
    if (seulement(COMPTER)) return `<div class="nombre" aria-live="polite">${M.somme(etat.rangees)}</div>`;
    if (seulement(COMPARER)) return "";
    const { nombre, montre, attendu } = etat.serie;
    if (seulement(VOISIN) || (seulement(CACHEES) && (grand() || deTete()))) {
      const trou = `<div class="nombre${fini() ? " juste" : " trou"}" aria-live="polite">${fini() ? attendu : etat.tape || "?"}</div>`;
      const donne = `<div class="nombre">${montre}</div>`;
      if (seulement(CACHEES)) return `${donne}<span class="signe">+</span>${trou}<span class="signe">=</span><span class="signe">${etat.palier}</span>`;
      return sorte() === "avant" ? trou + donne : donne + trou;
    }
    let html = "";
    if (etat.porte === "oreille") html += `<button class="ecouter" data-faire="direNombre">${trait(HAUT_PARLEUR, 48, 2.4)}${T.ecouter}</button>`;
    if (seulement(CONSTRUIRE) && etat.porte === "chiffres") html += `<div class="nombre${fini() ? " juste" : ""}">${nombre}</div>`;
    if ((seulement(CONSTRUIRE) || seulement(ECRIRE)) && etat.porte === "lettres") html += `<div class="nombre mot">${mot(nombre)}</div>`;
    if (seulement(CONSTRUIRE) && fini() && etat.porte !== "chiffres") html += `<div class="nombre juste">${nombre}</div>`;
    if (clavier() === "chiffres") html += `<div class="nombre${fini() ? " juste" : ""}" aria-live="polite">${fini() ? nombre : etat.tape || "?"}</div>`;
    else if (clavier() === "nombres" && etat.tape) html += `<div class="nombre">${etat.tape}</div>`;
    return html;
  }

  // Je compare : deux bouliers, on touche celui qu'on choisit ; les nombres se montrent après, ou d'abord si c'est de tête.
  function paire() {
    const { serie } = etat;
    return `<div class="paire">${serie.paire.map((n) => {
      const classe = !fini() ? "" : n === serie.attendu ? " juste" : " autre";
      return `<button class="choix-boulier${classe}" data-faire="repondre" data-valeur="${n}" aria-label="${deTete() || fini() ? n : T.appli}">
        ${boulier(M.ranger(n, etat.palier)).replaceAll("<button", "<span").replaceAll("</button>", "</span>").replace('<div class="rideau" hidden></div>', deTete() && !fini() ? '<div class="rideau clair"></div>' : "")}
        <span class="etiquette">${deTete() || fini() ? n : ""}</span></button>`;
    }).join("")}</div>`;
  }

  function message() {
    if (seulement(COMPTER)) return M.somme(etat.rangees) === etat.palier ? `<div class="message">${T.oui}</div>` : "";
    const { serie } = etat;
    if (etat.flash === "montre" || etat.flash === "attente") return "";
    if (serie.etat === "encore") return `<div class="message encore">${T.encore}</div>`;
    if (fini() && seulement(CACHEES)) return `<div class="message${serie.etat === "montre" ? " encore" : ""}">${T.font(serie.montre, serie.attendu, etat.palier)}</div>`;
    if (serie.etat === "montre") return `<div class="message encore">${T.montre}${serie.attendu}</div>`;
    return serie.etat === "juste" ? `<div class="message">${T.oui}</div>` : "";
  }

  function panneau() {
    const a = action();
    const rangee = rangeeNombre();
    return `<div class="consigne">${boutonVoix("direConsigne")}<h1>${consigne()}</h1></div>
      ${rangee ? `<div class="rangee">${rangee}</div>` : ""}${seulement(COMPARER) ? paire() : touches()}
      <div class="bas"><div aria-live="polite">${message()}</div>${a ? `<button class="action${a.suivant ? " suivant" : ""}" data-faire="action">${a.nom}${a.suivant && etat.serie ? trait(FLECHE_SUITE, 30, 3.5) : ""}</button>` : ""}</div>`;
  }

  // « Changer d'activité » mène à la suivante du même menu ; après la dernière, on revient au menu.
  const activiteSuivante = () => M.activites(etat.palier).find((a) => a > etat.activite) ?? null;

  // Dix bonnes réponses : l'enfant choisit de continuer ou d'aller vers l'activité suivante.
  function fete() {
    const suivante = activiteSuivante();
    const boules = Array.from({ length: 10 }, (_, i) => `<i class="${i < 5 ? "r" : ""}"></i>`).join("");
    const phrase = seulement(COMPTER) ? T.jusquIci + etat.palier : etat.serie.bonnes + T.bonnes;
    return `<div class="fete" role="dialog" aria-modal="true" aria-label="${T.bravo}"><div class="carton">
      <div class="titre"><h1>${T.bravo}</h1>${boutonVoix("direFete")}</div><div class="boules">${boules}</div><p>${phrase}</p>
      <div class="choix"><button class="action clair" data-faire="changer">${suivante === null ? trait(GRILLE, 34, 2.6) : dessin(suivante)}${T.changer}</button>
      <button class="action suivant" data-faire="continuer">${T.continuer}${trait(FLECHE_SUITE, 30, 3.5)}</button></div></div></div>`;
  }

  // ---- Le bilan ----

  const SIGNES = { connu: COCHE, revoir: '<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 3v5h-5"/>', encours: "" };

  function ecranBilan() {
    const b = M.bilan(memoire.reponses());
    const detail = `<button class="lien" data-faire="detail">${T.detail}</button>`;
    if (b.nombres.length === 0) return `<main class="ecran"><div class="titre"><h1>${T.bilanVide}</h1>${boutonVoix("direBilan")}</div>${detail}</main>`;
    const plusGrand = Math.max(...memoire.reponses().filter((l) => l.a !== COMPTER && l.a <= FLASH).map((l) => l.p));
    const jusque = plusGrand <= 10 ? 10 : plusGrand <= 20 ? 20 : Math.ceil(plusGrand / 10) * 10;
    const etats = new Map(b.nombres.map((x) => [x.n, x.etat]));
    const cases = Array.from({ length: jusque }, (_, i) => {
      const e = etats.get(i + 1) || "";
      return `<button class="${e}" data-faire="direCase" data-valeur="${i + 1}" aria-label="${i + 1}${e ? `, ${T[{ connu: "connus", revoir: "revoirs", encours: "encours" }[e]]}` : ""}">${i + 1}${SIGNES[e] ? trait(SIGNES[e], 18, 4) : ""}</button>`;
    }).join("");
    const legende = [["connu", T.connus], ["encours", T.encours], ["revoir", T.revoirs]].map(([e, nom]) => `<span><i class="${e}">${SIGNES[e] ? trait(SIGNES[e], 18, 4) : ""}</i>${nom}</span>`).join("");
    return `<main class="ecran bilan"><div class="titre"><h1>${T.trouve(b.justes)}</h1>${boutonVoix("direBilan")}</div>
      <div class="grille${jusque > 20 ? " cent" : ""}">${cases}</div><div class="legende">${legende}</div>${detail}</main>`;
  }

  function depuis(periode) {
    const minuit = new Date();
    minuit.setHours(0, 0, 0, 0);
    if (periode === 1) minuit.setDate(minuit.getDate() - 6);
    return periode === 2 ? 0 : minuit.getTime();
  }
  const nomPorte = (m) => (m.startsWith("flash-") ? T.seconde(M.secondesFlash(m))
    : [T.porteDetail[m.replace("-tete", "")], m.endsWith("-tete") ? T.tete.toLowerCase() : ""].filter(Boolean).join(", "));

  function ecranDetail() {
    const b = M.bilan(memoire.reponses().filter((l) => l.t >= depuis(etat.periode)));
    const onglets = `<div class="onglets">${T.periodes.map((nom, i) => `<button data-faire="periode" data-valeur="${i}" aria-pressed="${i === etat.periode}">${nom}</button>`).join("")}</div>`;
    const liste = (lignes) => (lignes.length ? `<ul>${lignes.map((x) => `<li>${x}</li>`).join("")}</ul>` : `<p>${T.aucun}</p>`);
    const parEtat = (e) => b.nombres.filter((x) => x.etat === e);
    const corps = b.activites.length === 0 ? `<p>${T.rien}</p>` : `
      <p class="resume">${T.resume(b)}</p>
      <section><h2>${T.parActivite}</h2><table><thead><tr>${T.colonnes.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>
      ${b.activites.map((l) => `<tr><th>${T.activites[l.a]}${nomPorte(l.m) ? ` <small>${nomPorte(l.m)}</small>` : ""}</th><td>${T.jusqua}${l.p}</td><td>${l.total}</td><td>${l.justes}</td><td>${l.fausses}</td></tr>`).join("")}</tbody></table></section>
      <div class="deux"><section><h2>${T.nombresARevoir}</h2>${liste(parEtat("revoir").sort((x, y) => y.fausses / y.total - x.fausses / x.total || x.n - y.n).map((x) => T.surFois(`<b>${x.n}</b>`, x.fausses, x.total)))}
      <h2>${T.nombresConnus}</h2><p>${parEtat("connu").map((x) => x.n).join(", ") || T.aucun}</p></section>
      <section><h2>${T.confusions}</h2>${liste(b.confusions.slice(0, 40).map((c) => T.confusion(c, c.activites.map((a) => T.activites[a]).join(", "))))}</section></div>`;
    const vider = etat.effacement
      ? `<button class="danger" data-faire="viderSur">${T.viderSur}</button><button class="lien" data-faire="annuler">${T.annuler}</button>`
      : `<button class="lien" data-faire="vider">${T.vider}</button>`;
    return `<main class="detail">${onglets}${corps}<p class="note">${T.note}</p>${memoire.reponses().length ? `<div class="titre">${vider}</div>` : ""}</main>`;
  }

  function dessiner() {
    T = TEXTES[etat.langue];
    document.documentElement.lang = etat.langue;
    document.title = `${T.appli} | maths&go`;
    document.body.classList.toggle("bleu", etat.bleu);
    const focus = document.activeElement?.dataset?.faire && `[data-faire="${document.activeElement.dataset.faire}"]${document.activeElement.dataset.valeur ? `[data-valeur="${document.activeElement.dataset.valeur}"]` : ""}`;
    const signature = [etat.ecran, etat.activite, etat.palier, etat.langue, document.documentElement.dataset.forme].join();
    if (etat.ecran === "jeu" && racine.dataset.signature === signature) {
      racine.querySelector(".haut").outerHTML = haut();
      racine.querySelector(".panneau").innerHTML = panneau();
    } else {
      const corps = { classe: ecranClasse, activites: ecranActivites, portes: ecranPortes, bilan: ecranBilan, detail: ecranDetail }[etat.ecran];
      racine.innerHTML = haut() + (corps ? corps() : `<main class="jeu${grand() ? " grand" : ""}">${seulement(COMPARER) ? "" : boulier()}<div class="panneau">${panneau()}</div></main>`);
      racine.dataset.signature = signature;
      window.scrollTo(0, 0);
    }
    if (etat.ecran === "jeu" && !seulement(COMPARER)) placerBilles();
    racine.querySelector(".fete")?.remove();
    if (etat.fete) {
      racine.insertAdjacentHTML("beforeend", fete());
      racine.querySelector('[data-faire="continuer"]').focus({ preventScroll: true });
    }
    if (focus && !etat.fete) racine.querySelector(focus)?.focus({ preventScroll: true });
  }

  // ---- Les gestes ----

  const FAIRE = {
    retour: () => {
      if (etat.ecran === "jeu") aller(M.portes(etat.classe, etat.activite).length > 1 ? "portes" : "activites");
      else aller(etat.ecran === "detail" ? "bilan" : "classe");
    },
    langue: () => { etat.langue = etat.langue === "fr" ? "en" : "fr"; garder(); dessiner(); },
    billes: (v) => { etat.bleu = v === "bleu"; garder(); dessiner(); },
    voix: (v) => { etat.voix = v === "toujours"; garder(); dessiner(); },
    classe: (v) => { classeChoisie = true; etat.classe = Number(v); etat.palier = M.CLASSES[etat.classe].paliers[0]; garder(); aller("activites"); },
    palier: (v) => { etat.palier = Number(v); garder(); dessiner(); },
    activite: (v) => ouvrir(Number(v)),
    porte: (v) => commencer(v),
    continuer: () => { if (seulement(COMPTER)) { preparer(); direSeul(consigne()); } else questionSuivante(); },
    changer: () => { const a = activiteSuivante(); if (a === null) aller("activites"); else ouvrir(a); },
    maison: () => aller("activites"),
    bilan: () => aller("bilan"),
    detail: () => aller("detail"),
    periode: (v) => { etat.periode = Number(v); dessiner(); },
    vider: () => { etat.effacement = true; dessiner(); },
    annuler: () => { etat.effacement = false; dessiner(); },
    viderSur: () => { memoire.toutEffacer(); aller("detail"); },
    direBilan: () => { const b = M.bilan(memoire.reponses()); dire(b.nombres.length ? T.trouve(b.justes) : T.bilanVide); },
    direCase: (v) => dire(mot(Number(v))),
    action: () => action()?.faire(),
    repondre: (v) => repondre(Number(v)),
    chiffre: (v) => taper(v),
    effacer, valider: validerTape,
    direClasse: () => dire(...lectureClasse()),
    direActivites: () => dire(...lectureActivites()),
    direPortes: () => dire(...lecturePortes()),
    direFete: () => dire(T.bravo, ...lectureFete()),
    direConsigne: () => dire(consigne(), ...enonce()),
    direNombre: () => dire(mot(etat.serie.nombre)),
  };
  racine.addEventListener("click", (e) => {
    const b = e.target.closest("[data-faire]");
    if (b) FAIRE[b.dataset.faire](b.dataset.valeur);
    // Au clavier (Entrée, Espace), une bille se pousse sans passer par le doigt.
    const bille = e.target.closest(".bille");
    if (bille && e.detail === 0) pousserBille(Number(bille.dataset.r), Number(bille.dataset.i));
  });

  const facon = () => (seulement(COMPTER) ? (parDix() ? "dix" : "un") : "");
  function pousserBille(r, i) {
    if (!pousse()) return;
    const g = M.geste(etat.rangees, r, i, facon(), etat.palier);
    if (!g) return;
    etat.rangees[r] = g.reste;
    if (etat.serie?.etat === "encore") etat.serie.etat = "cherche";
    if (seulement(COMPTER)) {
      const n = M.somme(etat.rangees);
      if (n === etat.palier) {
        dire(mot(n), T.compteFini + mot(n));
        memoire.noterCompte(etat.classe, etat.palier);
        feter();
      } else dire(mot(n));
    }
    dessiner();
  }

  // On touche une bille, ou on la fait glisser : elle emmène celles qui sont devant elle.
  let prise = null;
  racine.addEventListener("pointerdown", (e) => {
    const bille = e.target.closest(".bille");
    if (!bille || prise || !pousse() || (e.pointerType === "mouse" && e.button !== 0)) return;
    const r = Number(bille.dataset.r);
    const i = Number(bille.dataset.i);
    const g = M.geste(etat.rangees, r, i, facon(), etat.palier);
    if (!g) return;
    const m = mesures();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const billes = [...racine.querySelectorAll(`.bille[data-r="${r}"]`)].filter((b) => b.dataset.i >= g.de && b.dataset.i <= g.a);
    prise = { id: e.pointerId, r, i, g, x: e.clientX, dx: 0, rem, vide: m.large - 10 * m.bille, m, n: etat.rangees[r], billes };
    try { bille.setPointerCapture(e.pointerId); } catch { /* le doigt est déjà levé */ }
  });
  racine.addEventListener("pointermove", (e) => {
    if (!prise || e.pointerId !== prise.id) return;
    const dx = (e.clientX - prise.x) / prise.rem;
    prise.dx = prise.g.versGauche ? Math.max(-prise.vide, Math.min(0, dx)) : Math.min(prise.vide, Math.max(0, dx));
    prise.tire = prise.tire || Math.abs(dx) > 1;
    if (!prise.tire) return;
    prise.billes.forEach((b) => { b.classList.add("tenue"); b.style.left = `${gaucheBille(prise.m, Number(b.dataset.i), prise.n) + prise.dx}rem`; });
  });
  function lacher(e, annule) {
    if (!prise || e.pointerId !== prise.id) return;
    const p = prise;
    prise = null;
    p.billes.forEach((b) => b.classList.remove("tenue"));
    if (!annule && (!p.tire || Math.abs(p.dx) > Math.min(p.vide / 3, 4))) pousserBille(p.r, p.i);
    else placerBilles();
  }
  racine.addEventListener("pointerup", (e) => lacher(e, false));
  racine.addEventListener("pointercancel", (e) => lacher(e, true));
  // Un appui long ne doit ni sélectionner, ni copier, ni emporter le boulier (iPad).
  for (const nom of ["contextmenu", "selectstart", "dragstart"]) document.addEventListener(nom, (e) => e.preventDefault());

  // Un vrai clavier marche aussi pour répondre.
  document.addEventListener("keydown", (e) => {
    if (etat.ecran !== "jeu" || etat.fete || !etat.serie || e.ctrlKey || e.metaKey || e.altKey) return;
    const genre = clavier();
    if (/^\d$/.test(e.key) && (genre === "chiffres" || genre === "nombres")) { taper(e.key); e.preventDefault(); }
    else if (e.key === "Backspace" && genre) { effacer(); e.preventDefault(); }
    else if (e.key === "Enter" && etat.tape !== "" && !fini()) { validerTape(); e.preventDefault(); }
    else if (e.key === "Enter" && document.activeElement?.tagName !== "BUTTON") { action()?.faire(); e.preventDefault(); }
  });

  // ---- La taille ----

  function ajuster() {
    const l = window.innerWidth;
    const h = window.innerHeight;
    const forme = l < 600 ? "petite" : l > h * 1.1 ? "large" : "haute";
    const [largeur, hauteur] = { petite: [48, 80], large: [118, 76], haute: [82, 108] }[forme];
    const rem = Math.max(4.5, Math.min(l / largeur, h / hauteur, 16));
    document.documentElement.style.fontSize = `${rem}px`;
    const change = document.documentElement.dataset.forme !== forme;
    document.documentElement.dataset.forme = forme;
    if (change && racine.dataset.signature) dessiner();
  }
  window.addEventListener("resize", ajuster);
  ajuster();
  dessiner();
})();
