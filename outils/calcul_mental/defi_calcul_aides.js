// Défi calcul — les aides visuelles (lot 1a, 03/10/2026 ; lot 1b le même jour).
//
//  - perles100 : le rekenrek de 100 perles de Défi tables (« Je pousse les
//    perles »), copié puis adapté. Même géométrie, mêmes gestes au doigt ;
//    le geste attendu devient une LISTE D'ÉTAPES : + 10 = une rangée entière
//    d'un coup, + N = N perles d'un coup sur la rangée entamée, − N = N
//    perles retirées d'un coup de la rangée entamée. Pousser une par une est
//    refusé : compter de un en un est ce que le boulier doit faire quitter.
//  - droiteSauts : la droite à sauts (SVG). Positions proportionnelles
//    bornées (un petit saut garde une largeur lisible), étiquettes dans des
//    pilules, le saut direct dessous, le saut oublié en gras.
//  - glisseNombres : le « Glisse-nombre » d'Automatismes
//    (auto/scripts/shared/visuals/numbers/place-value-table.js), COPIÉ et
//    non partagé : colonnes au choix (des centaines de mille aux unités pour
//    M2, des milliers aux millièmes pour D2), un événement « decalage »
//    quand la bande s'arrête, aucun zéro écrit à la place de l'élève (une
//    case vide est le zéro à écrire). Les chiffres glissent ; la virgule,
//    fixe, ne bouge jamais.
//  - tableauFleches : le tableau de numération fixe à flèches (SVG) de la
//    planche 4 : le nombre en haut, l'arrivée en bas, une flèche par chiffre.
//
// Les aides qu'on touche (rekenrek, glisse-nombres) se jouent aussi au
// clavier, et leurs refus sont lus par un lecteur d'écran.
(function initDefiCalculAides(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHSGO_DEFI_CALCUL_AIDES = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // ---------------------------------------------------------------- le rekenrek

  const PERLES = Object.freeze({
    rangees: 10, parRangee: 10,
    montant: .45, hauteurRangee: 1.49, largeurCadre: 20.9, hauteurCadre: 14.9,
    maxi: 55, mini: 14, miniTelephone: 12, miniFini: 5,
    ecart: 10, ecartSerre: 5, perleAuDoigt: 22
  });

  // Les trois refus de Défi tables. Ils ne disent que la direction, jamais
  // le nombre.
  const MESSAGES_REFUS = Object.freeze({
    rangee: "Finis la rangée d’abord\u00a0!",
    trop: "Trop de perles\u00a0!",
    peu: "Pas assez de perles\u00a0!"
  });

  // Une zone lue par un lecteur d'écran, invisible : les refus, et ce que
  // le clavier vient de choisir. Le même texte deux fois de suite est relu.
  function zoneAnnonce() {
    const zone = document.createElement("p");
    zone.className = "sr-only dc-annonce";
    zone.setAttribute("aria-live", "assertive");
    zone.setAttribute("aria-atomic", "true");
    let minuteur = 0;
    zone.annoncer = texte => {
      clearTimeout(minuteur);
      zone.textContent = "";
      minuteur = setTimeout(() => { zone.textContent = texte; }, 40);
    };
    zone.arreter = () => clearTimeout(minuteur);
    return zone;
  }
  let compteurAides = 0;

  // Lot 7-0 (14/11/2026, choix de Gwenaël : « jamais bloqué à l'outil ») :
  // après 3 gestes refusés de suite (ou 3 « Suivant » avant le geste),
  // l'outil MONTRE le geste — les perles à pousser brillent, la colonne
  // d'arrivée, le jeton, le calcul ou la bande à toucher — et l'élève le
  // refait lui-même. Le geste réussi éteint la lumière ; le compte repart
  // à zéro pour le geste suivant. Dans « On te montre » comme avec l'outil.
  const MONTRER_APRES = 3;
  // Le texte qui montre le geste prend la place de la consigne sans rien
  // faire bouger : la consigne garde sa hauteur tant qu'il est là.
  function figerConsigne(consigne) {
    if (consigne.dataset.fige) return;
    consigne.dataset.fige = "1";
    consigne.style.minHeight = `${consigne.offsetHeight}px`;
  }
  function libererConsigne(consigne) {
    if (!consigne.dataset.fige) return;
    delete consigne.dataset.fige;
    consigne.style.minHeight = "";
  }
  // (`guide` : « On fait ensemble », le geste à faire brille dès le début ;
  // la consigne garde ses mots tant que `insiste` est faux.)
  function suiviRefus(guide = false) {
    let refus = 0;
    let montre = false;
    return {
      // Rend vrai quand ce refus allume le geste.
      refuse() {
        refus += 1;
        if (montre || refus < MONTRER_APRES) return false;
        montre = true;
        return true;
      },
      accepte() { refus = 0; montre = false; },
      get montre() { return guide || montre; },
      get insiste() { return montre; },
      get refus() { return refus; }
    };
  }
  const accorder = (nombre, singulier, pluriel) => `${nombre} ${nombre > 1 ? pluriel : singulier}`;

  // Les perles poussées au départ : des rangées pleines, puis la rangée
  // entamée.
  function etatsDe(depart) {
    return Array.from({length: PERLES.rangees}, (_, r) => Math.max(0, Math.min(PERLES.parRangee, depart - r * PERLES.parRangee)));
  }

  const rangeeEntamee = etats => etats.findIndex(valeur => valeur > 0 && valeur < PERLES.parRangee);

  // Le geste attendu, et le seul accepté :
  //  + 10 : une rangée entière, d'un coup, sur la première rangée vide ;
  //  + N  : N perles d'un coup sur la rangée entamée (sinon la première vide) ;
  //  − N  : N perles retirées d'un coup de la rangée entamée.
  function gesteAttendu(etats, geste) {
    if (geste >= PERLES.parRangee) {
      const vide = etats.findIndex(valeur => valeur === 0);
      return {rangees: vide >= 0 ? [vide] : [], ecart: PERLES.parRangee};
    }
    const entamee = rangeeEntamee(etats);
    if (geste > 0) {
      // Quand la rangée entamée n'a plus la place (49 − 10 + 2 : 9 perles,
      // on en remet 2), la première rangée vide.
      const vide = etats.findIndex(valeur => valeur === 0);
      const rangee = entamee >= 0 && etats[entamee] + geste <= PERLES.parRangee ? entamee : vide;
      return {rangees: rangee >= 0 ? [rangee] : [], ecart: geste};
    }
    // En reculant : la rangée entamée ; sans rangée entamée (on part d'une
    // dizaine entière, 50 − 6, ou on vient de vider la rangée, 42 − 2 − 6),
    // ou quand elle n'a pas assez de perles (21 + 10 − 2 : 1 perle, on en
    // retire 2 ; « − 10 » des modules lot 2, 63 − 20 : une rangée entière),
    // la dernière rangée pleine.
    const pleine = etats.map(valeur => valeur > 0).lastIndexOf(true);
    const derniere = etats.lastIndexOf(PERLES.parRangee);
    const rangee = entamee >= 0 && etats[entamee] >= -geste ? entamee : entamee >= 0 && derniere >= 0 ? derniere : pleine;
    return {rangees: rangee >= 0 ? [rangee] : [], ecart: geste};
  }

  // null si le geste est le bon, sinon le motif du refus : « rangee »,
  // « trop », « peu » (avec leur phrase), ou « ailleurs » (les perles
  // reviennent, la consigne tremble, sans phrase).
  function verifierGeste(etats, geste, rangee, ecart) {
    if (!ecart) return null;
    const attendu = gesteAttendu(etats, geste);
    if (geste > 0) {
      if (ecart < 0) return {motif: "ailleurs"};
      // Une rangée entière attendue, le geste est fait ailleurs (finir la
      // rangée entamée, une rangée plus bas) : sans phrase.
      if (!attendu.rangees.includes(rangee)) return {motif: geste >= PERLES.parRangee ? "ailleurs" : "rangee"};
      if (ecart > attendu.ecart) return {motif: "trop"};
      if (ecart < attendu.ecart) return {motif: "peu"};
      return null;
    }
    if (ecart > 0) return {motif: "trop"};
    if (!attendu.rangees.includes(rangee)) return {motif: "ailleurs"};
    if (ecart < attendu.ecart) return {motif: "trop"};
    if (ecart > attendu.ecart) return {motif: "peu"};
    return null;
  }

  // Le rekenrek dans `zone`. options : {depart, gestes, consigne, traces,
  // surFini, droite, sansReponse, reponse}. Rend {detruire, mesurer, deborde, fini}.
  //
  // `sansReponse` (relecture 1, 05/11/2026 : l'entraînement, tous les
  // outils) : sous l'outil, seulement ce qu'il reste à faire (« 68 + … =
  // 70 ») ; ni les étapes faites ni le résultat. C'est l'élève qui lit
  // l'outil et écrit la réponse. Dans J'apprends, rien ne change.
  //
  // `droite` (lot « relier », 31/10/2026 : « Je manipule » de J'apprends) :
  // une droite au-dessus du boulier reporte chaque geste — un saut par
  // geste, avec son point d'arrivée, le dernier en vert. Avant le geste,
  // rien : seul le départ est écrit. Les places sont celles de tous les
  // gestes : rien ne bouge quand un saut apparaît.
  //
  // Au clavier, le même geste qu'au doigt : ↑ ↓ choisissent la rangée,
  // ← → la perle (celle que le doigt attraperait), Entrée la fait glisser
  // avec ses voisines. Un cadre bleu montre la rangée et la perle, seulement
  // quand on joue au clavier.
  function perles100(zone, options) {
    const {depart, gestes, consigne: texteConsigne, traces = [], surFini = null, droite: avecDroite = false, reponse = null, sansReponse = false} = options;
    // `rangees` (lot 3a, 13/11/2026 : le double, choix de Gwenaël) : les
    // perles poussées rangée par rangée — double de 17 : 10, 7, 10, 7. Sans
    // geste à faire, le boulier est fini dès le départ : on le lit.
    const etatsDepart = Array.isArray(options.rangees)
      ? Array.from({length: PERLES.rangees}, (_, r) => Math.max(0, Math.min(PERLES.parRangee, options.rangees[r] || 0)))
      : etatsDe(depart);
    const boulier = {
      taille: 0, ecart: PERLES.ecart, etats: etatsDepart, etape: 0, finie: !gestes.length, dix: new Set(),
      drag: null, dom: null, observer: null, image: 0, refus: 0, curseur: null
    };
    const suivi = suiviRefus(options.guide === true);
    compteurAides += 1;

    const bloc = document.createElement("div");
    bloc.className = "perles-zone";
    const consigne = document.createElement("p");
    consigne.className = "consigne perles-consigne";
    consigne.id = `dc-consigne-${compteurAides}`;
    consigne.textContent = texteConsigne;
    const annonce = zoneAnnonce();
    const scene = document.createElement("div");
    scene.className = "perles-scene";
    const cadre = document.createElement("div");
    cadre.className = "perles-cadre";
    const montants = ["gauche", "droite"].map(cote => {
      const montant = document.createElement("span");
      montant.className = `perles-montant ${cote}`;
      return montant;
    });
    const interieur = document.createElement("div");
    interieur.className = "perles-interieur";
    interieur.setAttribute("role", "application");
    interieur.setAttribute("aria-roledescription", "boulier");
    interieur.setAttribute("aria-label", "Boulier de 100 perles. Flèches pour choisir la rangée et la perle, Entrée pour la faire glisser.");
    interieur.setAttribute("aria-describedby", consigne.id);
    interieur.tabIndex = 0;
    const rangees = [];
    for (let r = 0; r < PERLES.rangees; r += 1) {
      const rangee = document.createElement("div");
      rangee.className = "perles-rangee";
      const tige = document.createElement("span");
      tige.className = "perles-tige";
      rangee.append(tige);
      const liste = [];
      for (let i = 0; i < PERLES.parRangee; i += 1) {
        const perle = document.createElement("span");
        // Rouges et blanches par paquets de 5, damier inversé à partir de la
        // 6e rangée : l'œil compte cinq puis cinq.
        const rouge = r < 5 ? i < 5 : i >= 5;
        perle.className = `perle ${rouge ? "rouge" : "blanche"}`;
        rangee.append(perle);
        liste.push(perle);
      }
      // Lot 3b (idée de Gwenaël du 13/11 : « entourer le 10 ») : la rangée
      // que le geste finit s'entoure, avec « 10 » à côté.
      const dix = document.createElement("span");
      dix.className = "perles-dix";
      dix.hidden = true;
      dix.innerHTML = "<b>10</b>";
      rangee.append(dix);
      interieur.append(rangee);
      rangees.push({element: rangee, perles: liste, dix});
    }
    cadre.append(montants[0], montants[1], interieur);
    scene.append(cadre);
    const trace = document.createElement("p");
    trace.className = "dc-trace";
    trace.setAttribute("role", "status");
    trace.setAttribute("aria-live", "polite");
    const droite = avecDroite ? document.createElement("div") : null;
    if (droite) droite.className = "perles-droite";
    bloc.append(...[consigne, droite, scene, trace, annonce].filter(Boolean));
    zone.replaceChildren(bloc);
    boulier.dom = {scene, cadre, interieur, montants, rangees};

    // Où se trouve la perle d'indice i : poussée à gauche, ou au repos à
    // droite ; le vide entre les deux groupes garde toujours la même largeur.
    const positionPerle = (index, poussee) => (poussee ? index : boulier.ecart + index) * boulier.taille;

    // Lot 7-0 : les perles du geste attendu ({r, de, a} : rangée r, perles
    // de l'indice de à a exclu), quand l'outil montre le geste.
    function perlesAMontrer() {
      const geste = gestes[boulier.etape];
      if (!(suivi.montre || boulier.demo === "brille") || geste === undefined || boulier.finie) return null;
      let r = rangeeImposee !== null && !boulier.etape ? rangeeImposee : -1;
      let ecart = geste;
      if (r < 0) {
        const attendu = gesteAttendu(boulier.etats, geste);
        r = attendu.rangees.length ? attendu.rangees[0] : -1;
        ecart = attendu.ecart;
      }
      if (r < 0) return null;
      const e = boulier.etats[r];
      return ecart > 0 ? {r, de: e, a: Math.min(PERLES.parRangee, e + ecart)} : {r, de: Math.max(0, e + ecart), a: e};
    }
    const consigneCourante = () => {
      if (!suivi.montre) return texteConsigne;
      return gestes[boulier.etape] < 0 ? "Retire les perles qui brillent." : "Pousse les perles qui brillent.";
    };

    function dessiner(animer) {
      if (!boulier.taille) return;
      const montrees = boulier.brille || [perlesAMontrer()].filter(Boolean);
      const taille = boulier.taille;
      const montant = Math.max(4, Math.round(taille * PERLES.montant));
      const hauteurRangee = Math.round(taille * PERLES.hauteurRangee);
      const largeur = taille * (PERLES.parRangee + boulier.ecart);
      cadre.style.width = `${largeur + montant * 2}px`;
      cadre.style.height = `${hauteurRangee * PERLES.rangees}px`;
      interieur.style.width = `${largeur}px`;
      interieur.style.height = `${hauteurRangee * PERLES.rangees}px`;
      interieur.style.marginLeft = `${montant}px`;
      montants.forEach(element => { element.style.width = `${montant}px`; });
      rangees.forEach((rangee, r) => {
        rangee.element.style.height = `${hauteurRangee}px`;
        rangee.dix.hidden = !boulier.dix.has(r);
        rangee.dix.style.width = `${taille * PERLES.parRangee + 6}px`;
        rangee.perles.forEach((perle, i) => {
          perle.style.width = `${taille}px`;
          perle.style.height = `${taille}px`;
          perle.style.transition = animer ? `left ${boulier.demo ? ".7s ease-in-out" : ".18s ease-out"}` : "none";
          perle.style.left = `${positionPerle(i, i < boulier.etats[r])}px`;
          perle.classList.toggle("dc-montre", montrees.some(m => m.r === r && i >= m.de && i < m.a));
        });
      });
    }

    // La géométrie est RECALCULÉE pour chaque écran, pas zoomée : perle =
    // min(largeur / 20,9 ; hauteur / 14,9 ; 55 px), jamais moins de 14 (au
    // téléphone 12, et 5 une fois le geste fait : il ne se manipule plus). Sous
    // 22 px (téléphone), le vide se resserre à 5 perles si la perle y gagne.
    function mesurer(parLObservateur = false) {
      const largeur = scene.clientWidth || zone.clientWidth || 320;
      let hauteur = scene.clientHeight;
      // Téléphone (audit du 31/10) : la place du boulier est celle que la
      // page lui laisse (defi_calcul.css), même petite ; le repli à 45 % de
      // la fenêtre dès 120 px dessinait un boulier de 300 px dans une place
      // de 110, par-dessus le pavé. Ailleurs, la place suit le boulier et le
      // repli le fait grandir ; c'est l'échelle du cadre qui le ramène.
      const telephone = window.matchMedia("(max-width: 620px)").matches;
      // Correctif « le boulier qui tremble » (17/12, ordinateurs de la
      // classe, écran de 1080 lignes) : quand c'est l'observateur qui
      // remesure et que la scène a moins de 120 px, le boulier garde sa
      // taille. La scène suit le boulier : le repli le faisait grandir, la
      // scène ne lui laissait pas la place, il rapetissait sous 120 px, et
      // ainsi de suite à chaque image (trois tailles en boucle, l'écran
      // paraissait flou). Seule la page (l'échelle, la rotation) prend le
      // repli.
      if (!telephone && parLObservateur && boulier.taille && hauteur > 0 && !(hauteur > 120)) return;
      if (telephone ? !scene.getClientRects().length : !(hauteur > 120)) {
        hauteur = Math.round(window.innerHeight * .45);
        // Lot « boulier trop petit » (17/12, planche B1 validée) : jamais plus
        // haut que la scène ne peut l'être (36 % de l'écran à l'entraînement).
        // Sinon il débordait de sa scène à toutes les échelles.
        const plusHaut = parseFloat(window.getComputedStyle(scene).maxHeight);
        if (plusHaut > 0) hauteur = Math.min(hauteur, plusHaut);
      }
      // Lot correctif du 29/11 : rétréci pour dégager le pavé (degager), il
      // ne regrandit pas avant la mesure suivante voulue par la page.
      if (boulier.plafond) hauteur = Math.min(hauteur, (boulier.plafond + .5) * PERLES.hauteurCadre);
      // Le geste fait, le boulier ne se manipule plus : au téléphone, il peut
      // rapetisser sous la taille du doigt pour laisser la place au pavé.
      const mini = options.demo || boulier.finie && (telephone || boulier.plafond) ? PERLES.miniFini : !telephone ? PERLES.mini : PERLES.miniTelephone;
      const taillePour = largeurCadre => Math.max(mini, Math.floor(Math.min(
        largeur / largeurCadre, hauteur / PERLES.hauteurCadre, PERLES.maxi)));
      let ecart = PERLES.ecart;
      let taille = taillePour(PERLES.largeurCadre);
      const tailleSerree = taillePour(PERLES.largeurCadre - PERLES.ecart + PERLES.ecartSerre);
      if (taille < PERLES.perleAuDoigt && tailleSerree > taille) {
        ecart = PERLES.ecartSerre;
        taille = tailleSerree;
      }
      // Le geste fait, sur un écran trop court même pour ce petit boulier
      // (iPhone SE avec le bandeau de suivi), il s'efface : la trace du
      // geste reste, au-dessus du pavé.
      cadre.hidden = Boolean(boulier.efface) || (telephone && boulier.finie && Math.round(taille * PERLES.hauteurRangee) * PERLES.rangees > hauteur + 1);
      if (taille === boulier.taille && ecart === boulier.ecart) return;
      boulier.taille = taille;
      boulier.ecart = ecart;
      dessiner(false);
    }

    // Lot correctif du 29/11 : de combien le boulier passe sur le pavé (en
    // pixels de l'écran), le geste fait ; 0 avant le geste ou sans pavé.
    function chevauchement() {
      if (!boulier.finie || cadre.hidden) return 0;
      const question = zone.closest(".question");
      const pave = question && question.querySelector(".keypad");
      if (!pave || !pave.getClientRects().length) return 0;
      const dessous = pave.getBoundingClientRect();
      const lui = cadre.getBoundingClientRect();
      // (Téléphone couché : le pavé est à côté, il ne le recouvre pas ; le
      // boulier tient alors dans la place du dessin.)
      if (lui.right <= dessous.left || lui.left >= dessous.right) return Math.max(0, lui.bottom + (trace.textContent ? trace.offsetHeight + 8 : 0) - zone.getBoundingClientRect().bottom);
      if (lui.bottom <= dessous.top || lui.top >= dessous.bottom) return 0;
      return lui.bottom - dessous.top;
    }

    function dessinerDroite() {
      if (!droite) return;
      const faits = boulier.etape;
      // (À l'élève de répondre : le nombre cherché est « ? », puis ce qu'il
      // tape. C'est le bout de la droite (42 + 35 = □) ; ou l'écart, et le
      // bout est alors un nombre du calcul, écrit (54 + □ = 100). Un seul
      // saut dirait l'écart : le « ? » est dans son étiquette.)
      const aTrouver = sansReponse && faits === gestes.length;
      const boutCherche = aTrouver && reponse === depart + gestes.reduce((somme, val) => somme + val, 0);
      const sautCherche = aTrouver && gestes.length === 1 && reponse === Math.abs(gestes[0]) && !boutCherche;
      droite.innerHTML = pointsDansLeDessin(droiteSauts({
        depart, boulier: true,
        sauts: gestes.map((val, i) => (i >= faits ? {val, cache: true} : sautCherche ? {val, masque: true} : {val})),
        caches: gestes.map((_, i) => i + 1).filter(i => i > faits),
        ...(boutCherche ? {inconnues: [faits]} : {acquis: faits ? [faits] : []})
      }));
    }

    function ecrireTraces() {
      dessinerDroite();
      const lignes = [];
      for (const ligne of traces) {
        const faite = boulier.etape >= ligne.apres;
        if (faite && sansReponse) continue;
        const b = document.createElement("b");
        b.className = faite ? "ok" : "ici";
        b.textContent = faite ? ligne.texte : ligne.attente;
        lignes.push(b);
        if (!faite) break;
      }
      trace.replaceChildren(...lignes);
    }

    function leverRefus() {
      clearTimeout(boulier.refus);
      boulier.refus = 0;
      if (!consigne.classList.contains("est-refus")) return;
      consigne.textContent = consigneCourante();
      consigne.classList.remove("est-refus");
    }

    function refuser(refus) {
      clearTimeout(boulier.refus);
      if (suivi.refuse()) {
        figerConsigne(consigne);
        // Le 3e refus : le geste se montre (lot 7-0).
        consigne.textContent = consigneCourante();
        consigne.classList.remove("est-refus");
        dessiner(false);
        annonce.annoncer(consigne.textContent);
        return;
      }
      consigne.textContent = suivi.montre ? consigneCourante() : MESSAGES_REFUS[refus.motif] || texteConsigne;
      // Le refus sans phrase relit la consigne.
      annonce.annoncer(consigne.textContent);
      // Le tremblement rejoue à chaque refus, même enchaîné.
      consigne.classList.remove("est-refus");
      void consigne.offsetWidth;
      consigne.classList.add("est-refus");
      boulier.refus = setTimeout(leverRefus, 1800);
    }

    // « On te montre » (Gwenaël, 23/12/2026) : le même boulier que l'élève,
    // qui fait les gestes tout seul — les perles brillent, puis glissent.
    function montrerSeul() {
      const geste = gestes[boulier.etape];
      const attendu = geste === undefined ? null : gesteAttendu(boulier.etats, geste);
      if (!attendu || !attendu.rangees.length) return;
      // (Plusieurs dizaines à la suite, 48 + 50 : elles partent ensemble.)
      let dizaines = 0;
      while (Math.abs(geste) === PERLES.parRangee && gestes[boulier.etape + dizaines] === geste) dizaines += 1;
      if (dizaines > 1) {
        const etats = boulier.etats.slice();
        const lot = [];
        for (let k = 0; k < dizaines; k += 1) {
          const {rangees: [r], ecart} = gesteAttendu(etats, geste);
          if (r === undefined) break;
          lot.push({r, de: Math.min(etats[r], etats[r] + ecart), a: Math.max(etats[r], etats[r] + ecart)});
          etats[r] += ecart;
        }
        boulier.brille = lot;
        dessiner(true);
        boulier.minuteur = setTimeout(() => {
          boulier.brille = null;
          boulier.demo = "glisse";
          boulier.etats = etats;
          boulier.etape += dizaines;
          boulier.finie = boulier.etape >= gestes.length;
          dessiner(true);
          ecrireTraces();
          boulier.minuteur = setTimeout(montrerSeul, 1300);
        }, 1100);
        return;
      }
      const rangee = rangeeImposee !== null && !boulier.etape ? rangeeImposee : attendu.rangees[0];
      boulier.demo = "brille";
      dessiner(true);
      boulier.minuteur = setTimeout(() => {
        boulier.demo = "glisse";
        jouer(rangee, boulier.etats[rangee] + attendu.ecart);
        boulier.minuteur = setTimeout(montrerSeul, 1300);
      }, 1100);
    }

    // Les doubles n'ont pas de geste (l'élève lit le boulier) : on montre le
    // premier nombre, puis le même se pose dessous ; un presque-double, la
    // perle en plus à la fin.
    const moitie = options.demo && !gestes.length && Array.isArray(options.rangees) ? options.rangees.length / 2 : 0;
    const poses = [];
    if (moitie) {
      const haut = options.rangees.slice(0, moitie);
      const bas = options.rangees.slice(moitie);
      const pareil = haut.map((n, i) => Math.min(n, bas[i]));
      const etats = (a, b) => boulier.etats.map((_, i) => a.concat(b)[i] || 0);
      boulier.etats = etats(pareil, pareil.map(() => 0));
      boulier.finie = false;
      boulier.etape = -1;
      poses.push(etats(pareil, pareil));
      if (haut.concat(bas).some((n, i) => n !== pareil.concat(pareil)[i])) poses.push(etats(haut, bas));
    }
    function poserSeul() {
      const suivant = poses.shift();
      if (!suivant) {
        boulier.finie = true;
        boulier.etape = traces.length;
        ecrireTraces();
        return;
      }
      boulier.brille = suivant.map((a, r) => ({r, de: boulier.etats[r], a})).filter(m => m.a > m.de);
      dessiner(true);
      boulier.minuteur = setTimeout(() => {
        boulier.brille = null;
        boulier.etats = suivant;
        dessiner(true);
        boulier.minuteur = setTimeout(poserSeul, 1300);
      }, 1100);
    }

    function pointerDown(event) {
      if (boulier.finie || boulier.demo) return;
      const rect = interieur.getBoundingClientRect();
      const hauteurRangee = rect.height / PERLES.rangees;
      const rangee = Math.min(PERLES.rangees - 1, Math.max(0, Math.floor((event.clientY - rect.top) / hauteurRangee)));
      // L'échelle de la page (zoom du cadre) : le doigt est en pixels
      // d'écran, les perles en pixels du boulier.
      const zoom = rect.width / interieur.offsetWidth || 1;
      const x = (event.clientX - rect.left) / zoom;
      // La perle la plus proche du doigt : on attrape la rangée, pas une
      // cible de 44 px.
      let index = 0;
      let meilleure = Infinity;
      for (let i = 0; i < PERLES.parRangee; i += 1) {
        const centre = positionPerle(i, i < boulier.etats[rangee]) + boulier.taille / 2;
        const distance = Math.abs(centre - x);
        if (distance < meilleure) { meilleure = distance; index = i; }
      }
      boulier.drag = {rangee, index, zoom, depart: event.clientX, position: positionPerle(index, index < boulier.etats[rangee])};
      if (interieur.setPointerCapture) { try { interieur.setPointerCapture(event.pointerId); } catch (_) {} }
      event.preventDefault();
    }

    function pointerMove(event) {
      const drag = boulier.drag;
      if (!drag) return;
      const etat = boulier.etats[drag.rangee];
      const pousse = drag.index >= etat;
      const premiere = pousse ? etat : drag.index;
      const derniere = pousse ? drag.index : etat - 1;
      const ecart = (event.clientX - drag.depart) / drag.zoom;
      const rangee = rangees[drag.rangee];
      for (let i = premiere; i <= derniere; i += 1) {
        const origine = positionPerle(i, !pousse);
        const gauche = Math.max(positionPerle(i, true), Math.min(positionPerle(i, false), origine + ecart));
        rangee.perles[i].style.transition = "none";
        rangee.perles[i].style.left = `${gauche}px`;
        if (i === drag.index) drag.position = gauche;
      }
    }

    // Un geste fini (au doigt ou au clavier) : la rangée passe de son état
    // à `nouvel` perles poussées, si c'est le geste attendu.
    // Lot 3b (le presque-double, 7 + 8) : `rangeeGeste`, la rangée imposée
    // au premier geste (celle du plus grand nombre) ; deux rangées entamées,
    // la règle commune prendrait la première.
    const rangeeImposee = Number.isInteger(options.rangeeGeste) ? options.rangeeGeste : null;
    function refusDe(numero, ecart) {
      const geste = gestes[boulier.etape];
      if (rangeeImposee === null || boulier.etape || !ecart) return verifierGeste(boulier.etats, geste, numero, ecart);
      if (numero !== rangeeImposee || ecart < 0) return {motif: "ailleurs"};
      return ecart > geste ? {motif: "trop"} : ecart < geste ? {motif: "peu"} : null;
    }
    function jouer(numero, nouvel) {
      const ecart = nouvel - boulier.etats[numero];
      const refus = refusDe(numero, ecart);
      if (refus) {
        dessiner(true);
        refuser(refus);
        return;
      }
      if (options.entourerDix && ecart > 0 && nouvel === PERLES.parRangee) boulier.dix.add(numero);
      boulier.etats[numero] = nouvel;
      if (ecart) { suivi.accepte(); libererConsigne(consigne); }
      dessiner(true);
      if (!ecart) return;
      leverRefus();
      consigne.textContent = texteConsigne;
      boulier.etape += 1;
      ecrireTraces();
      if (boulier.etape >= gestes.length) {
        boulier.finie = true;
        bloc.classList.add("est-finie");
        if (typeof surFini === "function") surFini();
      }
    }

    function pointerUp() {
      const drag = boulier.drag;
      if (!drag) return;
      boulier.drag = null;
      const etat = boulier.etats[drag.rangee];
      const pousse = drag.index >= etat;
      // Tout ou rien, à une perle près : un groupe qui n'est pas arrivé
      // revient d'où il vient.
      const tolerance = boulier.taille;
      let nouvel = etat;
      if (pousse && drag.position <= positionPerle(drag.index, true) + tolerance) nouvel = drag.index + 1;
      if (!pousse && drag.position >= positionPerle(drag.index, false) - tolerance) nouvel = drag.index;
      jouer(drag.rangee, nouvel);
    }

    // ---- au clavier
    function montrerCurseur() {
      rangees.forEach((rangee, r) => {
        rangee.element.classList.toggle("curseur", Boolean(boulier.curseur) && boulier.curseur.rangee === r);
        rangee.perles.forEach((perle, i) => perle.classList.toggle("curseur", Boolean(boulier.curseur) && boulier.curseur.rangee === r && boulier.curseur.index === i));
      });
    }
    function annoncerCurseur() {
      const {rangee, index} = boulier.curseur;
      const etat = boulier.etats[rangee];
      const poussees = etat ? accorder(etat, "perle poussée", "perles poussées") : "aucune perle poussée";
      annonce.annoncer(`Rangée ${rangee + 1}\u00a0: ${poussees}. Perle ${index + 1}.`);
    }
    // Le curseur part de la rangée entamée (sinon la première qui n'est pas
    // pleine), sur la première perle au repos.
    function placerCurseur() {
      if (boulier.curseur) return;
      let rangee = rangeeImposee !== null && !boulier.etape ? rangeeImposee : rangeeEntamee(boulier.etats);
      if (rangee < 0) rangee = boulier.etats.findIndex(valeur => valeur < PERLES.parRangee);
      if (rangee < 0) rangee = PERLES.rangees - 1;
      boulier.curseur = {rangee, index: Math.min(PERLES.parRangee - 1, boulier.etats[rangee])};
    }
    function toucheClavier(event) {
      if (boulier.finie || boulier.demo) return;
      const fleches = {ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1]};
      if (fleches[event.key]) {
        const nouveau = !boulier.curseur;
        placerCurseur();
        if (!nouveau) {
          const [dr, di] = fleches[event.key];
          boulier.curseur.rangee = Math.max(0, Math.min(PERLES.rangees - 1, boulier.curseur.rangee + dr));
          boulier.curseur.index = Math.max(0, Math.min(PERLES.parRangee - 1, boulier.curseur.index + di));
        }
        montrerCurseur();
        annoncerCurseur();
      } else if (event.key === "Enter" || event.key === " ") {
        if (event.repeat) { event.preventDefault(); event.stopPropagation(); return; }
        placerCurseur();
        const {rangee, index} = boulier.curseur;
        // Comme le doigt qui attrape la perle `index` et va au bout : au
        // repos, elle est poussée avec celles d'avant ; poussée, elle est
        // retirée avec celles d'après.
        jouer(rangee, index >= boulier.etats[rangee] ? index + 1 : index);
        montrerCurseur();
      } else return;
      event.preventDefault();
      // Entrée est à lui tant que le geste n'est pas fait (sinon « Suivant »).
      event.stopPropagation();
    }

    interieur.addEventListener("pointerdown", pointerDown);
    interieur.addEventListener("pointermove", pointerMove);
    interieur.addEventListener("pointerup", pointerUp);
    interieur.addEventListener("pointercancel", pointerUp);
    interieur.addEventListener("keydown", toucheClavier);
    interieur.addEventListener("focus", () => { placerCurseur(); montrerCurseur(); });
    if (typeof ResizeObserver === "function") {
      // Lot « cinq aides » (recette WebKit du lot correctif du 28/11) : Safari
      // signalait « ResizeObserver loop completed with undelivered
      // notifications » — mesurer() change la taille de ce qu'il observe.
      // La mesure se fait à l'image suivante, une seule fois par image.
      boulier.observer = new ResizeObserver(() => {
        if (boulier.image) return;
        boulier.image = requestAnimationFrame(() => { boulier.image = 0; mesurer(true); });
      });
      boulier.observer.observe(scene);
    }
    if (options.demo) {
      boulier.demo = "attend";
      interieur.tabIndex = -1;
      interieur.setAttribute("aria-label", "Boulier de 100 perles\u00a0: les gestes se font tout seuls.");
      boulier.minuteur = setTimeout(moitie ? poserSeul : montrerSeul, 700);
    }
    ecrireTraces();
    mesurer();
    // Rien à pousser : fini tout de suite (après que la page a rangé l'outil).
    if (boulier.finie) {
      bloc.classList.add("est-finie");
      if (typeof surFini === "function") Promise.resolve().then(surFini);
    }

    return {
      detruire() {
        clearTimeout(boulier.refus);
        clearTimeout(boulier.minuteur);
        annonce.arreter();
        if (boulier.observer) boulier.observer.disconnect();
        if (boulier.image) cancelAnimationFrame(boulier.image);
      },
      outil: "perles",
      mesurer,
      // Lot 7-0 : « Suivant » avant le geste compte comme un refus.
      refuserSansGeste() { if (!boulier.finie) refuser({motif: "attente"}); },
      get montre() { return suivi.montre; },
      // Vrai quand le boulier, à sa plus petite taille, dépasse la place
      // qu'on lui laisse (la page le lit pour régler son échelle).
      // Lot correctif du 29/11 (audit Safari, iPad 1080 × 730) : ou quand,
      // le geste fait, il passe sur le pavé — la scène peut dépasser de son
      // cadre (sa hauteur minimale) sans que rien ne le dise.
      get deborde() { return cadre.offsetHeight > scene.clientHeight + 1 || cadre.offsetWidth > scene.clientWidth + 1 || chevauchement() > 1; },
      // Lot correctif du 29/11 : le geste fait, si le boulier passe encore sur
      // le pavé (à l'échelle que la page a trouvée), il rapetisse jusqu'à le
      // dégager (5 px la perle au moins : il ne se manipule plus) ; toutes
      // les touches restent visibles. `liberer` : à la rotation, la page lui
      // rend sa taille avant de remesurer.
      degager() {
        for (let garde = 0; garde < 60 && chevauchement() > 1 && boulier.taille > PERLES.miniFini; garde += 1) {
          boulier.plafond = boulier.taille - 1;
          mesurer();
        }
        // Même à sa plus petite taille, il passe encore sur le pavé : il
        // s'efface (comme au téléphone, lot 3b) — le pavé d'abord.
        if (chevauchement() > 1) { boulier.efface = true; cadre.hidden = true; }
      },
      liberer() { if (boulier.plafond || boulier.efface) { boulier.plafond = 0; boulier.efface = false; cadre.hidden = false; mesurer(); } },
      get chevauche() { return chevauchement(); },
      get fini() { return boulier.finie; },
      get etape() { return boulier.etape; },
      get total() { return boulier.etats.reduce((somme, valeur) => somme + valeur, 0); }
    };
  }

  // ------------------------------------------------------------ la droite à sauts

  const DROITE = Object.freeze({
    largeur: 560, y: 104, hauteur: 158, hauteurDirect: 196,
    gauche: 60, droite: 490, droiteRetour: 465, sautMin: 85,
    arcMin: 15, arcMax: 46
  });
  // La droite du boulier (lot « relier », 31/10/2026) : la même, plus basse
  // (le boulier garde sa place), un saut par geste. Au-delà de 4 gestes
  // (37 + ? = 100 : + 3, puis six fois + 10), les sauts et les nombres se
  // serrent, et les étiquettes s'écrivent plus petit.
  const DROITE_BOULIER = Object.freeze({
    largeur: 560, y: 72, hauteur: 124, hauteurDirect: 124,
    gauche: 40, droite: 515, droiteRetour: 500, sautMin: 70,
    arcMin: 12, arcMax: 24
  });
  const DROITE_BOULIER_SERREE = Object.freeze(Object.assign({}, DROITE_BOULIER, {sautMin: 52, serree: true}));
  // (« On fait ensemble », 25/12/2026 : plus étroite, donc écrite plus gros au
  // téléphone, où il n'y a qu'elle à l'écran.)
  const DROITE_FILM = Object.freeze({
    largeur: 392, y: 104, hauteur: 160, hauteurDirect: 196,
    gauche: 40, droite: 350, droiteRetour: 344, sautMin: 66,
    arcMin: 15, arcMax: 46
  });
  const geometrieDroite = o => (Number.isInteger(o.film) ? DROITE_FILM : !o.boulier ? DROITE : o.sauts.length > 4 ? DROITE_BOULIER_SERREE : DROITE_BOULIER);
  const ESPACE_FINE = " ";

  // (Lot 7b : un décimal s'écrit avec sa virgule — 13,6 ; 0,05 — arrondi au
  // millionième ; les milliers de la partie entière seulement.)
  function nombre(n) {
    const v = Math.abs(Number(n));
    if (!Number.isFinite(v)) return String(Math.abs(n));
    const [entiere, decimales] = v.toFixed(6).split(".");
    const reste = decimales.replace(/0+$/, "");
    return entiere.replace(/\B(?=(\d{3})+(?!\d))/g, ESPACE_FINE) + (reste ? `,${reste}` : "");
  }

  // (Lot T1 : `vide`, un saut d'un trou jamais demandé — l'étiquette sans
  // nombre ni « ? ».)
  const etiquetteSaut = saut => (saut.vide ? "" : `${saut.val < 0 ? "−" : "+"} ${saut.masque ? "?" : nombre(saut.val)}`);

  // Où tombe chaque point : positions proportionnelles aux nombres, mais un
  // petit saut garde au moins `sautMin` pixels (sinon « + 3 » ou « − 1 » ne
  // se lirait pas). Rend {valeurs, x, bornes}.
  function planDroite(o) {
    const g = geometrieDroite(o);
    const valeurs = [o.depart];
    o.sauts.forEach(saut => valeurs.push(valeurs[valeurs.length - 1] + saut.val));
    // Lot C4a : la dizaine passée (`repere`) garde sa place, comme un point
    // de la droite à trois sauts d'avant (sinon son nombre touche les cases).
    const avecRepere = Number.isFinite(o.repere) ? [...valeurs, o.repere] : valeurs;
    const tries = [...new Set(avecRepere)].sort((a, b) => a - b);
    const retour = o.sauts.some(saut => saut.val < 0);
    const gauche = g.gauche;
    const droite = retour ? g.droiteRetour : g.droite;
    const ecarts = tries.slice(1).map((v, i) => v - tries[i]);
    const largeurs = ecarts.map(() => 0);
    const fixes = new Set();
    // Les sauts trop petits prennent la largeur minimale ; les autres se
    // partagent le reste, à proportion.
    for (let tour = 0; tour <= ecarts.length; tour += 1) {
      const reste = (droite - gauche) - fixes.size * g.sautMin;
      const somme = ecarts.reduce((s, e, i) => (fixes.has(i) ? s : s + e), 0);
      let change = false;
      ecarts.forEach((e, i) => {
        if (fixes.has(i)) { largeurs[i] = g.sautMin; return; }
        largeurs[i] = somme ? e / somme * reste : reste;
        if (largeurs[i] < g.sautMin && fixes.size < ecarts.length - 1) { fixes.add(i); change = true; }
      });
      if (!change) break;
    }
    const xDe = new Map([[tries[0], gauche]]);
    tries.slice(1).forEach((v, i) => xDe.set(v, xDe.get(tries[i]) + largeurs[i]));
    const plan = {valeurs, x: valeurs.map(v => Math.round(xDe.get(v))), gauche, droite};
    if (Number.isFinite(o.repere)) plan.xRepere = Math.round(xDe.get(o.repere));
    return plan;
  }

  let compteurDroites = 0;

  // La droite à sauts, en SVG (chaîne).
  //   depart   : le nombre de départ
  //   sauts    : [{val: +20}, {val: −1}] ; masque: true écrit « + ? » ;
  //              cache: true ne dessine pas le saut (sa place reste : rien
  //              ne bouge quand il apparaît)
  //   direct   : le saut direct, dessiné dessous (+ 19) ; directCache : sa
  //              place est gardée, il n'est pas dessiné
  //   inconnue : le rang du point montré « ? » (0 = départ) ; inconnues :
  //              plusieurs rangs
  //   acquis   : les rangs des points montrés en vert (trouvés)
  //   vides    : (lot T1, 19/12) les rangs des arrivées à trouver plus
  //              tard : un trait sans case, jusqu'à leur question
  //   caches   : les rangs des points pas encore dessinés (la droite du
  //              boulier : le point vient avec son geste)
  //   gras     : le rang (à partir de 1) du saut en gras
  //   boulier  : la droite plus basse qui suit le boulier
  //   enCours  : (lot « la flèche en cours », planche N3 validée le 18/12)
  //              les rangs (à partir de 1) des sauts du calcul en cours : ils
  //              se tracent sous les yeux de l'élève ; ceux d'avant pâlissent,
  //              ceux d'après ne sont pas encore dessinés (leur place reste),
  //              et le saut direct attend la fin
  //   directEnCours : la fin, le saut direct se trace, tous les sauts pâles
  //   film     : (« On fait ensemble », 25/12/2026) combien de sauts sont
  //              faits ; le dernier se trace, ceux d'avant restent nets ; les
  //              points d'après ne sont pas encore là (`arriveeConnue` : sauf
  //              le dernier, donné par l'énoncé).
  //              `fige` : le dessin fini de « À retenir », rien ne se trace.
  function droiteSauts(o) {
    const g = geometrieDroite(o);
    const plan = planDroite(o);
    const {largeur: W, y} = g;
    const H = o.direct ? g.hauteurDirect : g.hauteur;
    // Les tailles d'écriture : celles de la droite, un peu plus petites
    // quand les sauts se serrent.
    const T = g.serree ? {saut: 14, car: 8.5, pilule: 10, point: 15, carPoint: 9, mini: 40, haut: 22} : {saut: 17, car: 11, pilule: 16, point: 19, carPoint: 11, mini: 50, haut: 26};
    compteurDroites += 1;
    const id = `dc-fl-${compteurDroites}`;
    const fleche = (nom, couleur) => `<marker id="${id}-${nom}" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="13" markerHeight="13" orient="auto"><path d="M0 0L10 5L0 10z" fill="${couleur}"/></marker>`;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireDroite(o)}"><defs>${fleche("b", "#0755b8")}${fleche("n", "#143451")}${fleche("o", "#9a4a00")}</defs>`
      + `<line x1="14" y1="${y}" x2="${W - 14}" y2="${y}" stroke="#143451" stroke-width="3" stroke-linecap="round"/>`;
    const enFilm = Number.isInteger(o.film);
    const suivi = Array.isArray(o.enCours) || Boolean(o.directEnCours);
    const enCours = Array.isArray(o.enCours) ? o.enCours : [];
    // (Lot « des cases, plus de ? », 19/12/2026, demande de Gwenaël : plus
    // de « ? » sur la droite ; une case vide, déjà à la largeur de son
    // nombre (rien ne bouge quand il est trouvé). `remplir` dit la case qui
    // recopie ce qui est tapé : « p2 » (le point de rang 2), « s0 » (le
    // saut 0), « » aucune. Sans `remplir`, la seule case cherchée, s'il n'y
    // en a qu'une.)
    const lesInconnues = [...(Array.isArray(o.inconnues) ? o.inconnues : []), ...(Number.isInteger(o.inconnue) ? [o.inconnue] : [])];
    const lesMasques = o.sauts.map((saut, i) => (saut.masque && !saut.vide && !saut.cache ? i : -1)).filter(i => i >= 0);
    const remplir = o.remplir !== undefined ? o.remplir
      : lesInconnues.length + lesMasques.length === 1 ? (lesInconnues.length ? `p${lesInconnues[0]}` : `s${lesMasques[0]}`) : "";
    const premierEnCours = enCours.length ? Math.min(...enCours) : Infinity;
    o.sauts.forEach((saut, index) => {
      if (saut.cache || (enFilm && index + 1 > o.film)) return;
      // (Lot « la flèche en cours » : un saut d'après n'est pas encore là.)
      if (suivi && !o.directEnCours && index + 1 > Math.max(0, ...enCours)) return;
      const etat = enFilm ? (index + 1 === o.film && !o.fige ? "trace" : "") : !suivi || o.directMasque ? "" : enCours.includes(index + 1) ? "trace" : index + 1 < premierEnCours || o.directEnCours ? "pale" : "";
      const retour = saut.val < 0;
      const xa = plan.x[index];
      const xb = plan.x[index + 1];
      const x1 = retour ? xa - 15 : xa;
      const x2 = retour ? xb + 6 : xb - 4;
      // Relecture 2b (11/11/2026, remarque 45) : le petit saut d'un détour
      // (+ 10 puis − 1 ; − 10 puis + 1) a un arc plus grand, et son
      // étiquette juste au-dessus de lui (avant : un arc minuscule et
      // l'étiquette posée au bout de la droite, loin de lui).
      const detour = index > 0 && Math.sign(saut.val) !== Math.sign(o.sauts[0].val);
      const h = Math.max(detour && !o.boulier ? 28 : g.arcMin, Math.min(g.arcMax, 8 + Math.abs(x2 - x1) * .095));
      const mx = (x1 + x2) / 2;
      const couleur = retour ? "#9a4a00" : "#0755b8";
      const gras = o.gras === index + 1;
      const arc = `d="M${x1} ${y - 8} Q${mx} ${y - 8 - 2 * h} ${x2} ${y - 8}" fill="none"`;
      // La flèche en cours se trace (trait plein, plus épais), sa pointe et
      // son étiquette arrivent au bout ; les flèches d'avant pâlissent.
      if (etat === "trace") {
        s += `<path class="dc-fl-trace" pathLength="1" ${arc} stroke="${couleur}" stroke-width="5.5"/>`
          + `<path class="dc-fl-bout" ${arc} stroke="none" marker-end="url(#${id}-${retour ? "o" : "b"})"/><g class="dc-fl-bout">`;
      } else {
        if (etat === "pale") s += '<g opacity=".3">';
        s += `<path ${arc} stroke="${couleur}" stroke-width="${gras ? 5.5 : 3.5}"${retour && !suivi ? ' stroke-dasharray="7 5"' : ""} marker-end="url(#${id}-${retour ? "o" : "b"})"/>`;
      }
      const texte = etiquetteSaut(saut);
      const masque = saut.masque && !saut.vide;
      const lw = Math.max(masque ? etiquetteSaut({val: saut.val}).length : texte.length, saut.vide ? 3 : 0) * T.car + T.pilule;
      // Le petit retour a son étiquette à côté, à droite : sur l'arc, elle
      // cacherait la pointe du grand saut.
      // Quand on ne fait que reculer (523 − 3 − 4), l'étiquette reste sur l'arc.
      // Le petit saut en avant d'un détour en arrière (A6 : − 10 puis + 1) a
      // son étiquette à gauche, pour la même raison.
      // Sur la droite du boulier (les sauts y sont serrés), le petit saut du
      // détour garde son étiquette au-dessus de son arc, une pilule plus haut
      // que celle du saut d'avant.
      // Hors du boulier, l'étiquette du petit saut est posée juste au-dessus
      // de son arc (sur l'arc, elle cacherait la pointe du grand saut).
      const dessus = detour && !o.boulier;
      const audessus = detour && o.boulier;
      const lx = dessus || audessus ? Math.max(lw / 2 + 2, Math.min(W - lw / 2 - 2, mx)) : mx;
      // (« On fait ensemble » : un petit saut a son étiquette au-dessus de son
      // arc, qui reste visible quand il se trace.)
      const petit = enFilm && !detour && Math.abs(x2 - x1) < lw + 34;
      const ly = dessus || petit ? y - 8 - h - T.haut / 2 - 4 : audessus ? y - 8 - h - T.haut - 4 : y - 8 - h;
      s += `<rect x="${lx - lw / 2}" y="${ly - T.haut / 2 - 2}" width="${lw}" height="${T.haut}" rx="${T.haut / 2}" fill="${retour ? "#fff3e0" : "#eaf2ff"}" stroke="${couleur}" stroke-width="${gras ? 3 : 2}"/>`;
      if (masque) {
        // « + □ » : le signe, puis une case vide à la place du nombre.
        const gx = lx - lw / 2 + T.pilule / 2;
        const bx = gx + 1.6 * T.car;
        const bw = lx + lw / 2 - T.pilule / 2 + 4 - bx;
        const miroir = remplir === `s${index}` ? ' class="dc-miroir" data-case="seul" data-vide=""' : "";
        s += `<text x="${gx}" y="${ly + (g.serree ? 3 : 4)}" font-size="${T.saut}" fill="${couleur}">${saut.val < 0 ? "−" : "+"}</text>`
          + `<rect data-cherche="" x="${bx}" y="${ly - T.haut / 2 + 1}" width="${bw}" height="${T.haut - 6}" rx="4" fill="none" stroke="none"/>` // (Gwenaël, 23/12 : juste le « ? », sans case ; l'élève tape en bas)
          + `<text${miroir} x="${bx + bw / 2}" y="${ly + (g.serree ? 3 : 4)}" text-anchor="middle" font-size="${T.saut - 1}" font-weight="700" fill="${couleur}"></text>`;
      } else s += `<text x="${lx}" y="${ly + (g.serree ? 3 : 4)}" text-anchor="middle" font-size="${T.saut}" fill="${couleur}">${texte}</text>`;
      if (etat) s += "</g>";
    });
    const inconnues = Array.isArray(o.inconnues) ? o.inconnues : [];
    const caches = Array.isArray(o.caches) ? o.caches : [];
    const vides = Array.isArray(o.vides) ? o.vides : [];
    plan.valeurs.forEach((valeur, index) => {
      if (caches.includes(index)) return;
      // (« On fait ensemble » : un nombre arrive avec sa flèche, pas avant.)
      if (enFilm && index > o.film && !(o.arriveeConnue && index === o.sauts.length)) return;
      const vient = enFilm && !o.fige && index > 0 && index === o.film && !(o.arriveeConnue && index === o.sauts.length);
      const x = plan.x[index];
      if (vides.includes(index)) {
        s += `<line x1="${x}" y1="${y - 9}" x2="${x}" y2="${y + 9}" stroke="#143451" stroke-width="3" stroke-linecap="round"/>`;
        return;
      }
      const inconnue = o.inconnue === index || inconnues.includes(index);
      const acquis = Array.isArray(o.acquis) && o.acquis.includes(index);
      const texte = inconnue ? "" : nombre(valeur);
      const w = Math.max(T.mini, nombre(valeur).length * T.carPoint + 18);
      const style = acquis ? ["#e5f7eb", "#147447", "#147447", 2.5] : inconnue ? ["#fff", "#0755b8", "#0755b8", 3.5] : ["#fff", "#9fb6c6", "#143451", 2];
      const hp = T.point + 13;
      s += `${vient ? '<g class="dc-fl-bout">' : ""}<line x1="${x}" y1="${y - 9}" x2="${x}" y2="${y + 9}" stroke="#143451" stroke-width="3" stroke-linecap="round"/>`
        + `<rect${inconnue ? ' data-cherche=""' : ""} x="${x - w / 2}" y="${y + 15}" width="${w}" height="${hp}" rx="8" fill="${style[0]}" stroke="${style[1]}" stroke-width="${style[3]}"/>`
        + `<text${inconnue && remplir === `p${index}` ? ' class="dc-miroir" data-case="seul" data-vide=""' : ""} x="${x}" y="${y + 5.5 + hp}" text-anchor="middle" font-size="${T.point}" fill="${style[2]}">${texte}</text>${vient ? "</g>" : ""}`;
    });
    // Lot C4a (planches 9 à 13, validées le 22/11) : deux sauts, et la
    // dizaine passée par le petit saut marquée d'un trait plus long et de
    // son nombre en gris — un repère, pas une case à trouver.
    if (Number.isFinite(plan.xRepere)) {
      s += `<line x1="${plan.xRepere}" y1="${y - 13}" x2="${plan.xRepere}" y2="${y + 13}" stroke="#143451" stroke-width="3.5" stroke-linecap="round"/>`
        + `<text x="${plan.xRepere}" y="${y + 32}" text-anchor="middle" font-size="16" fill="#5b7286">${nombre(o.repere)}</text>`;
    }
    if (o.direct && !o.directCache && (!enFilm || o.film === o.sauts.length) && (!suivi || o.directEnCours)) {
      const x1 = plan.x[0];
      const x2 = plan.x[plan.x.length - 1];
      const yy = y + 52;
      const mx = (x1 + x2) / 2;
      const lw = etiquetteSaut({val: o.direct}).length * 11 + 16;
      // (Un trou, « 71 + □ = 100 » : ce qu'on cherche, c'est tout le saut.)
      const miroir = remplir === "d" ? ' class="dc-miroir" data-case="seul" data-vide="?"' : "";
      const texte = o.directMasque ? `${o.direct < 0 ? "−" : "+"} <tspan${miroir}>?</tspan>` : etiquetteSaut({val: o.direct});
      const arc = `d="M${x1} ${yy} Q${mx} ${yy + 44} ${x2} ${yy}" fill="none"`;
      const vient = enFilm && !o.fige;
      s += vient ? '<g class="dc-fl-bout">' : "";
      s += (o.directEnCours
        ? `<path class="dc-fl-trace dc-fl-vite" pathLength="1" ${arc} stroke="#143451" stroke-width="5.5"/><path class="dc-fl-bout dc-fl-vite" ${arc} stroke="none" marker-end="url(#${id}-n)"/><g class="dc-fl-bout dc-fl-vite">`
        : `<path ${arc} stroke="#143451" stroke-width="3.5" marker-end="url(#${id}-n)"/>`)
        + `<rect x="${mx - lw / 2}" y="${yy + 9}" width="${lw}" height="26" rx="13" fill="#fff" stroke="#143451" stroke-width="2"/>`
        + `<text x="${mx}" y="${yy + 28}" text-anchor="middle" font-size="17" fill="#143451">${texte}</text>`
        + (o.directEnCours || vient ? "</g>" : "");
    }
    return s + "</svg>";
  }

  // La même droite, en mots, pour un lecteur d'écran.
  function decrireDroite(o) {
    const plan = planDroite(o);
    const inconnues = Array.isArray(o.inconnues) ? o.inconnues : [];
    const caches = Array.isArray(o.caches) ? o.caches : [];
    const vides = Array.isArray(o.vides) ? o.vides : [];
    // Un saut pas encore dessiné n'est pas lu (son arrivée non plus).
    // (Relecture Codex du lot T1 : ni un saut d'après la flèche en cours.)
    const suivi = Array.isArray(o.enCours) || Boolean(o.directEnCours);
    const dernier = Array.isArray(o.enCours) ? Math.max(0, ...o.enCours) : 0;
    const morceaux = o.sauts.filter((saut, index) => !saut.cache && !(Number.isInteger(o.film) && index + 1 > o.film) && !(suivi && !o.directEnCours && index + 1 > dernier)).map(saut => {
      const index = o.sauts.indexOf(saut);
      const arrivee = o.inconnue === index + 1 || inconnues.includes(index + 1) || caches.includes(index + 1) || vides.includes(index + 1) ? "un nombre à trouver" : nombre(plan.valeurs[index + 1]);
      return `${saut.val < 0 ? "moins" : "plus"} ${saut.masque || saut.vide ? "un nombre à trouver" : nombre(saut.val)} : ${arrivee}`;
    });
    const repere = Number.isFinite(o.repere) ? ` On passe ${nombre(o.repere)}.` : "";
    return `Droite : on part de ${nombre(o.depart)}.${morceaux.length ? ` ${morceaux.join(". Puis ")}.` : ""}${repere}`;
  }

  // ------------------------------------------- le tableau « compter en dizaines »
  //
  // Lot C4a (22/11/2026, planches 0 à 13 validées par Gwenaël) : le nombre
  // réécrit dans le rang qu'on compte (une colonne large : « dizaines »,
  // « centaines », « milliers »), puis les rangs qui ne bougent pas (gris).
  // On calcule dans la colonne large (74 + 8 = 82 dizaines). Trois sortes,
  // décrites par le cœur (defi_calcul_core.js) : le chiffre qui change (toutes
  // les colonnes, celle du rang en bleu), casser une centaine (une 2e ligne
  // grise : 4 centaines et 10 dizaines), compter en dizaines (2 colonnes).
  //   cols : [{nom, large}] ; lignes : [{label, cells}] ; res : {label, cells}
  //   une cellule : null (rien), ou {t: texte, e: "" | "cherche" | "trouve" | "garde"}
  //   lab : la largeur de la colonne des étiquettes (122 d'habitude)
  const TABLEAU_RANG = Object.freeze({largeur: 560, titre: 34, rangee: 54, interligne: 8, ecart: 8});
  function tableauRang(o) {
    const {largeur: W, titre: T, rangee: R, interligne: I, ecart: GAP} = TABLEAU_RANG;
    const n = o.cols.length;
    const petit = n >= 5 ? 68 : n >= 4 ? 78 : 96;
    const grand = n >= 5 ? 80 : n >= 4 ? 150 : 168;
    const LAB = o.lab || (n >= 5 ? 112 : 122);
    const larg = o.cols.map(c => (c.large ? grand : petit));
    const total = LAB + larg.reduce((a, b) => a + b, 0) + GAP * (n - 1);
    const x0 = (W - total) / 2;
    const xs = [];
    let xx = x0 + LAB;
    larg.forEach(l => { xs.push(xx); xx += l + GAP; });
    const yL = i => T + 8 + i * (R + I);
    const yTrait = yL(o.lignes.length) + 2;
    const yRes = yTrait + 10;
    const H = yRes + R + 6;
    let s = `<svg class="dc-rang" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireTableauRang(o)}">`;
    o.cols.forEach((c, i) => {
      // (« d. de mille » sortait de sa colonne, coupé des deux côtés.)
      const taille = Math.min(c.large ? (n >= 5 ? 16 : 20) : (n >= 5 ? 13 : 16), Math.floor((larg[i] - 4) / (chaineLargeur(c.nom, 1) * .9)));
      s += `<rect x="${xs[i]}" y="0" width="${larg[i]}" height="${T}" rx="7" fill="${c.large ? "#dbe8f7" : "#e3ecf2"}"/>`
        + `<text x="${xs[i] + larg[i] / 2}" y="24" text-anchor="middle" font-size="${taille}" fill="${c.large ? "#0755b8" : "#2c4a63"}">${c.nom}</text>`;
    });
    const cellule = (i, y, cel) => {
      const {t, e = ""} = cel;
      const fond = e === "trouve" ? "#e5f7eb" : e === "garde" ? "#eef2f5" : "#fff";
      const bord = e === "cherche" ? "#0755b8" : e === "trouve" ? "#147447" : e === "garde" ? "#8a9caa" : "#143451";
      const encre = e === "trouve" ? "#147447" : e === "cherche" ? "#0755b8" : e === "garde" ? "#5b7286" : "#143451";
      // (Lot « des cases, plus de ? », 19/12 : la cellule cherchée est une
      // case vide ; en J'écris, ce que l'élève tape s'y écrit — o.remplir.)
      const texte = String(t);
      const taille = texte.length > 4 ? 25 : 29;
      const rect = `<rect${texte === "?" ? ' data-cherche=""' : ""} x="${xs[i] + 1}" y="${y}" width="${larg[i] - 2}" height="${R}" rx="9" fill="${fond}" stroke="${bord}" stroke-width="${e === "cherche" || e === "trouve" || texte === "?" ? 3 : 1.8}"/>`;
      if (texte === "?") return rect + (o.remplir ? `<text class="dc-miroir" data-case="seul" data-vide="" x="${xs[i] + larg[i] / 2}" y="${y + R / 2 + 10}" text-anchor="middle" font-size="${larg[i] < 90 ? 25 : 29}" font-weight="700" fill="#0755b8"></text>` : "");
      return rect + (texte !== "" ? `<text x="${xs[i] + larg[i] / 2}" y="${y + R / 2 + 10}" text-anchor="middle" font-size="${taille}" fill="${encre}">${texte}</text>` : "");
    };
    // (`trouve` : une fois le nombre trouvé, « + ? » devient « + 20 ».)
    const ligne = (l, y, couleur) => {
      const label = l.trouve && l.cells.some(c => c && c.e === "trouve") ? l.trouve : l.label;
      if (label) s += `<text x="${x0 + LAB - 14}" y="${y + R / 2 + 9}" text-anchor="end" font-size="25" fill="${couleur}">${label}</text>`;
      l.cells.forEach((cel, i) => { if (cel) s += cellule(i, y, cel); });
    };
    o.lignes.forEach((l, k) => ligne(l, yL(k), "#143451"));
    s += `<line x1="${x0 + LAB - 40}" y1="${yTrait}" x2="${x0 + total}" y2="${yTrait}" stroke="#143451" stroke-width="3" stroke-linecap="round"/>`;
    ligne(o.res, yRes, "#0755b8");
    return s + "</svg>";
  }

  // Le même tableau, en mots, pour un lecteur d'écran.
  function decrireTableauRang(o) {
    // (Lot C4c : « les unités à trouver », « 1 centaine » — plus « un nombre
    // à trouver unités » ni « 1 centaines ».)
    const singulier = nom => String(nom).replace(/^(\S+?)s\b/, "$1");
    const cellule = (cel, nom) => {
      if (cel.t === "?") return `les ${nom} à trouver`;
      const valeur = Number(String(cel.t).replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));
      return `${cel.t} ${Number.isFinite(valeur) && Math.abs(valeur) < 2 ? singulier(nom) : nom}`;
    };
    const dire = l => {
      const morceaux = l.cells.map((cel, i) => (cel && cel.t !== "" ? cellule(cel, o.cols[i].nom) : null)).filter(Boolean);
      // (Lot C4d : une ligne sans case — « ÷ 2 » — se lit seule, sans « : ».)
      if (!morceaux.length) return l.label || "";
      return `${l.label ? `${l.label} : ` : ""}${morceaux.join(", ")}`;
    };
    const phrases = [...o.lignes, o.res].map(dire).filter(t => t.trim()).map(t => t.charAt(0).toUpperCase() + t.slice(1));
    return `Tableau, en ${o.cols.find(c => c.large).nom}. ${phrases.join(". ")}.`;
  }


  // ------------------------------------------------------- le glisse-nombres

  // Les noms des colonnes, par rang (0 = unités).
  // (Lot « couverture », 06/11/2026 : les millions — 900 × 7 000, 9 000 ×
  // 7 000 au CM2.)
  const RANGS = Object.freeze({
    7: "Dizaines de millions", 6: "Millions",
    5: "Centaines de mille", 4: "Dizaines de mille", 3: "Milliers", 2: "Centaines", 1: "Dizaines", 0: "Unités",
    "-1": "Dixièmes", "-2": "Centièmes", "-3": "Millièmes"
  });
  const PAD = 3; // de quoi glisser de 3 colonnes de chaque côté

  // L'écriture d'un nombre sans espace, virgule française, sans zéro inutile.
  function ecriture(nombre) {
    return String(Number(Number(nombre).toFixed(6))).replace(".", ",");
  }

  // Le même, avec l'espace fine des milliers (« 1 200 », « 4 107,5 »).
  function ecritureLisible(nombreDonne) {
    const [entiere, decimales] = ecriture(nombreDonne).split(",");
    return nombre(Number(entiere)) + (decimales ? `,${decimales}` : "");
  }

  // Les chiffres d'un nombre, par rang : « 0,25 » → {0: "0", −1: "2", −2: "5"}.
  function chiffresParRang(nombre) {
    const [entiere, decimales = ""] = ecriture(nombre).split(",");
    const rangs = new Map();
    [...entiere].forEach((chiffre, i) => rangs.set(entiere.length - 1 - i, chiffre));
    [...decimales].forEach((chiffre, i) => rangs.set(-1 - i, chiffre));
    return rangs;
  }

  // Les chiffres d'un nombre dans les colonnes (le rang de chaque colonne,
  // de gauche à droite) ; '' pour une case vide.
  function chiffresDansColonnes(nombre, colonnes) {
    const rangs = chiffresParRang(nombre);
    return colonnes.map(rang => rangs.get(rang) || "");
  }

  // Ce que montre la bande quand elle a glissé de `decalage` colonnes vers
  // la gauche (négatif : vers la droite). Les zéros de tête tombent
  // (0,6 × 10 se lit 6, pas 06) ; pendant le glissement, une case vide RESTE
  // vide : c'est le zéro à écrire, l'outil ne l'écrit pas à la place de
  // l'élève.
  function bandeApres(base, decalage, indexUnites) {
    const vue = base.map((_, i) => base[i + decalage] || "");
    let gauche = vue.findIndex(chiffre => chiffre !== "");
    while (gauche >= 0 && gauche < indexUnites && vue[gauche] === "0" && vue.some((chiffre, i) => i > gauche && chiffre !== "")) {
      vue[gauche] = "";
      gauche += 1;
    }
    return vue;
  }

  // Les zéros de position, écrits une fois la bande lâchée au bon endroit
  // (lot 3) : les cases vides entre le premier chiffre et les unités (2 700),
  // et entre les unités et le dernier chiffre après la virgule (3,05) ; un
  // nombre sans partie entière a son 0 des unités (0,25). Rend les indices.
  function zerosDePosition(vue, indexUnites) {
    const pleins = vue.map((chiffre, i) => (chiffre !== "" ? i : -1)).filter(i => i >= 0);
    if (!pleins.length) return [];
    const premier = Math.min(pleins[0], indexUnites);
    const dernier = Math.max(pleins[pleins.length - 1], indexUnites);
    return vue.map((chiffre, i) => (chiffre === "" && i >= premier && i <= dernier ? i : -1)).filter(i => i >= 0);
  }

  // Suivre un glissement jusqu'au lâcher, même hors de la bande (copié de
  // auto/scripts/shared/interactions/pointer-drag.js).
  function suivreGlissement(element, depart, {bouge, fin}) {
    const vue = element.ownerDocument && element.ownerDocument.defaultView ? element.ownerDocument.defaultView : globalThis;
    const id = depart.pointerId;
    let actif = true;
    const memeDoigt = event => actif && (id === undefined || event.pointerId === id);
    const surBouge = event => { if (memeDoigt(event)) bouge(event); };
    const finir = event => {
      if (!memeDoigt(event)) return;
      actif = false;
      vue.removeEventListener("pointermove", surBouge);
      vue.removeEventListener("pointerup", finir);
      vue.removeEventListener("pointercancel", finir);
      try { element.releasePointerCapture?.(id); } catch (_) {}
      fin(event);
    };
    try { element.setPointerCapture?.(id); } catch (_) {}
    vue.addEventListener("pointermove", surBouge, {passive: false});
    vue.addEventListener("pointerup", finir);
    vue.addEventListener("pointercancel", finir);
  }

  const versLeCote = decalage => (decalage > 0 ? "vers la gauche" : "vers la droite");
  const direDecalage = decalage => (decalage ? `${accorder(Math.abs(decalage), "colonne", "colonnes")} ${versLeCote(decalage)}` : "à sa place");

  // Le glisse-nombres dans `zone`. options :
  //   depart    : le nombre posé dans la bande
  //   colonnes  : les rangs des colonnes, de gauche à droite ([5 … 0], [3 … −3])
  //   decalage  : le glissement attendu (2 : deux colonnes vers la gauche)
  //   consigne, refus (la phrase d'un glissement faux ; null : la consigne
  //   tremble), traces [{apres: 1, attente, texte}], surFini
  // Rend {detruire, mesurer, deborde, fini, decalage}. La bande émet
  // l'événement « decalage » ({detail: {decalage, accepte}}) à chaque arrêt.
  //
  // On fait glisser la bande grise (doigt, souris), ou on touche un chiffre
  // puis sa colonne d'arrivée ; au clavier, ← → font glisser
  // d'une colonne, Entrée lâche la bande.
  // Le geste à montrer : le chiffre des unités et sa colonne d'arrivée. S'il
  // sort du tableau (850 ÷ 10 dans un tableau d'entiers), le chiffre qui
  // devient celui des unités : le 5, des dizaines aux unités.
  function gesteDuGlisse(colonnes, decalage) {
    const unites = colonnes.indexOf(0);
    return colonnes[unites - decalage] === undefined ? {de: unites + decalage, vers: unites} : {de: unites, vers: unites - decalage};
  }
  function glisseNombres(zone, options) {
    const {depart, colonnes, decalage: attendu, consigne: texteConsigne, refus: texteRefus = null, traces = [], surFini = null, sansReponse = false} = options;
    const nombreColonnes = colonnes.length;
    const indexUnites = colonnes.indexOf(0);
    const virgule = colonnes.includes(-1);
    const base = chiffresDansColonnes(depart, colonnes);
    const etat = {decalage: 0, fini: false, pas: 1, departX: 0, departPx: 0, px: 0, refus: 0, observer: null, glisse: false};
    const suivi = suiviRefus(options.guide === true);
    compteurAides += 1;

    const bloc = document.createElement("div");
    bloc.className = "glisse-zone";
    const consigne = document.createElement("p");
    consigne.className = "consigne glisse-consigne";
    consigne.id = `dc-consigne-${compteurAides}`;
    consigne.textContent = texteConsigne;
    const annonce = zoneAnnonce();

    const outil = document.createElement("div");
    outil.className = "place-value-tool";
    const grille = document.createElement("div");
    grille.className = "place-value-grid";
    grille.style.setProperty("--colonnes", String(nombreColonnes));
    const ligne = (classe, enfants) => {
      const element = document.createElement("div");
      element.className = classe;
      element.append(...enfants);
      return element;
    };
    const titres = colonnes.map((rang, index) => {
      const titre = document.createElement("div");
      titre.className = "place-value-head";
      titre.dataset.placeValueTarget = String(index);
      const nom = RANGS[rang];
      const coupure = nom.indexOf(" de ");
      // « Centaines de mille » sur deux lignes : la colonne est étroite.
      if (coupure > 0) titre.append(nom.slice(0, coupure), document.createElement("br"), nom.slice(coupure + 1));
      else titre.textContent = nom;
      titre.setAttribute("aria-label", `Colonne des ${nom.toLowerCase()}`);
      return titre;
    });
    const cellulesBande = Array.from({length: nombreColonnes + 2 * PAD}, () => {
      const cellule = document.createElement("span");
      cellule.className = "place-value-strip-digit";
      return cellule;
    });
    const bande = ligne("place-value-strip", cellulesBande);
    bande.style.gridTemplateColumns = `repeat(${nombreColonnes + 2 * PAD}, minmax(0, 1fr))`;
    bande.style.width = `calc(100% * ${nombreColonnes + 2 * PAD} / ${nombreColonnes})`;
    const fenetres = colonnes.map(() => ligne("place-value-window", []));
    const barre = document.createElement("div");
    barre.className = "place-value-drag-bar";
    barre.tabIndex = 0;
    barre.setAttribute("role", "slider");
    barre.setAttribute("aria-label", "Bande des chiffres, à faire glisser avec les flèches. Entrée pour la lâcher.");
    barre.setAttribute("aria-describedby", consigne.id);
    barre.setAttribute("aria-valuemin", String(-PAD));
    barre.setAttribute("aria-valuemax", String(PAD));
    barre.append(document.createElement("span"));
    const apercu = ligne("place-value-preview-row", [
      ligne("place-value-strip-viewport", [bande]),
      ligne("place-value-window-row", fenetres),
      barre
    ]);
    const fixes = base.map((chiffre, index) => {
      const cellule = document.createElement("span");
      cellule.className = `place-value-fixed-digit${index === indexUnites ? " is-units-digit" : ""}`;
      cellule.textContent = chiffre;
      return cellule;
    });
    // (Tout chiffre du nombre se touche ; le premier au clavier est celui du
    // geste à montrer.)
    const geste = gesteDuGlisse(colonnes, attendu);
    const sources = fixes.filter((cellule, index) => cellule.textContent.trim() || index === geste.de);
    sources.forEach(source => {
      const rang = colonnes[fixes.indexOf(source)];
      source.dataset.placeValueSource = "";
      source.setAttribute("role", "button");
      source.tabIndex = source === fixes[geste.de] ? 0 : -1;
      source.setAttribute("aria-pressed", "false");
      source.setAttribute("aria-label", `Choisir le chiffre des ${RANGS[rang].toLowerCase()}, puis sa colonne d’arrivée`);
    });
    const fixe = ligne("place-value-fixed-row", fixes);
    if (virgule) {
      // La virgule, fixe, entre les unités et les dixièmes.
      const position = `calc(${(indexUnites + 1) / nombreColonnes * 100}% - 4px)`;
      [apercu, fixe].forEach(rangee => {
        const marque = document.createElement("span");
        marque.className = "place-value-comma";
        marque.setAttribute("aria-hidden", "true");
        marque.textContent = ",";
        marque.style.left = position;
        rangee.append(marque);
      });
    }
    grille.append(ligne("place-value-head-row", titres), apercu, fixe);
    outil.append(grille);
    const trace = document.createElement("p");
    trace.className = "dc-trace";
    trace.setAttribute("role", "status");
    trace.setAttribute("aria-live", "polite");
    bloc.append(consigne, outil, trace, annonce);
    zone.replaceChildren(bloc);

    const borner = (valeur, minimum, maximum) => Math.min(maximum, Math.max(minimum, valeur));

    function ecrireChiffres(decalage) {
      const vue = bandeApres(base, decalage, indexUnites);
      cellulesBande.forEach(cellule => { cellule.textContent = ""; cellule.classList.remove("is-units-digit", "is-zero-position"); });
      vue.forEach((chiffre, index) => {
        const cellule = cellulesBande[PAD + index + decalage];
        if (!cellule) return;
        cellule.textContent = chiffre;
        cellule.classList.toggle("is-units-digit", index === indexUnites);
      });
      // La bande lâchée au bon endroit : les zéros de position s'écrivent,
      // en gris, dans les cases restées vides (2 700 : un 0 aux dizaines, un
      // 0 aux unités).
      if (etat.fini && indexUnites >= 0) {
        zerosDePosition(vue, indexUnites).forEach(index => {
          const cellule = cellulesBande[PAD + index + decalage];
          if (!cellule) return;
          cellule.textContent = "0";
          cellule.classList.add("is-zero-position");
        });
      }
    }
    function poser(px, animer) {
      const transition = animer ? "transform .34s cubic-bezier(.2,.75,.25,1)" : "none";
      barre.style.transition = transition;
      bande.style.transition = transition;
      barre.style.transform = `translateX(${px}px)`;
      bande.style.transform = `translateX(${-PAD * etat.pas + px}px)`;
      etat.px = px;
    }
    function appliquer(decalage, animer = true) {
      etat.decalage = borner(Math.round(decalage), -PAD, PAD);
      ecrireChiffres(etat.decalage);
      poser(-etat.decalage * etat.pas, animer);
      barre.setAttribute("aria-valuenow", String(etat.decalage));
      barre.setAttribute("aria-valuetext", direDecalage(etat.decalage));
    }
    function mesurer() {
      etat.pas = grille.clientWidth / nombreColonnes || 1;
      appliquer(etat.decalage, false);
    }

    function ecrireTraces() {
      trace.replaceChildren(...(etat.fini && sansReponse ? [] : traces).map(t => {
        const b = document.createElement("b");
        b.className = etat.fini ? "ok" : "ici";
        b.textContent = etat.fini ? t.texte : t.attente;
        return b;
      }));
    }

    // Lot 7-0 : le geste montré — le chiffre des unités et sa colonne
    // d'arrivée brillent.
    const MONTRE_GLISSE = "Glisse vers la colonne qui brille.";
    const consigneCourante = () => (suivi.insiste ? MONTRE_GLISSE : texteConsigne);
    function montrerGeste() {
      [fixes[geste.de], titres[geste.vers]].forEach(element => { element.classList.toggle("dc-montre", suivi.montre && !etat.fini); });
    }
    function leverRefus() {
      clearTimeout(etat.refus);
      etat.refus = 0;
      if (!consigne.classList.contains("est-refus")) return;
      consigne.textContent = consigneCourante();
      consigne.classList.remove("est-refus");
    }
    function refuser() {
      clearTimeout(etat.refus);
      if (suivi.refuse()) {
        figerConsigne(consigne);
        consigne.textContent = consigneCourante();
        consigne.classList.remove("est-refus");
        montrerGeste();
        annonce.annoncer(consigne.textContent);
        return;
      }
      consigne.textContent = suivi.insiste ? consigneCourante() : texteRefus || texteConsigne;
      consigne.classList.remove("est-refus");
      void consigne.offsetWidth;
      consigne.classList.add("est-refus");
      annonce.annoncer(consigne.textContent);
      etat.refus = setTimeout(leverRefus, 1800);
    }

    // La bande s'est arrêtée : le bon glissement finit le temps, un autre
    // est refusé et la bande revient à sa place.
    function lacher() {
      if (etat.fini || !etat.decalage) return;
      const accepte = etat.decalage === attendu;
      bloc.dispatchEvent(new CustomEvent("decalage", {bubbles: true, detail: {decalage: etat.decalage, accepte}}));
      if (!accepte) {
        appliquer(0, true);
        refuser();
        return;
      }
      leverRefus();
      suivi.accepte(); libererConsigne(consigne);
      consigne.textContent = texteConsigne;
      etat.fini = true;
      montrerGeste();
      bloc.classList.add("est-finie");
      barre.setAttribute("aria-disabled", "true");
      sources.forEach(source => source.removeAttribute("tabindex"));
      ecrireChiffres(etat.decalage);
      ecrireTraces();
      if (typeof surFini === "function") surFini();
    }

    // ---- toucher un chiffre, puis sa colonne d'arrivée
    let choisie = null;
    const finirChoix = () => {
      choisie = null;
      outil.classList.remove("tap-selecting");
      sources.forEach(source => source.setAttribute("aria-pressed", "false"));
      titres.forEach(titre => { titre.removeAttribute("tabindex"); titre.removeAttribute("role"); });
    };
    const basculerChoix = source => {
      if (etat.fini) return;
      const actif = choisie !== source;
      finirChoix();
      if (!actif) return;
      choisie = source;
      outil.classList.add("tap-selecting");
      source.setAttribute("aria-pressed", "true");
      titres.forEach(titre => { titre.tabIndex = 0; titre.setAttribute("role", "button"); });
    };
    sources.forEach(source => {
      source.addEventListener("click", () => basculerChoix(source));
      source.addEventListener("keydown", event => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        basculerChoix(source);
      });
    });
    titres.forEach(titre => {
      const choisir = () => {
        if (!choisie || etat.fini) return;
        mesurer();
        appliquer(fixes.indexOf(choisie) - Number(titre.dataset.placeValueTarget), true);
        finirChoix();
        barre.focus?.({preventScroll: true});
        lacher();
      };
      titre.addEventListener("click", choisir);
      titre.addEventListener("keydown", event => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        choisir();
      });
    });

    // ---- glisser la bande
    barre.addEventListener("pointerdown", event => {
      if (event.button > 0 || etat.fini) return;
      event.preventDefault();
      finirChoix();
      mesurer();
      // Le cadre peut être agrandi ou réduit (--echelle) : le doigt est en
      // pixels d'écran, la bande en pixels du cadre.
      const zoom = grille.getBoundingClientRect().width / (grille.offsetWidth || 1) || 1;
      etat.departX = event.clientX;
      etat.departPx = etat.px;
      etat.glisse = true;
      suivreGlissement(barre, event, {
        bouge(mouvement) {
          const px = borner(etat.departPx + (mouvement.clientX - etat.departX) / zoom, -PAD * etat.pas, PAD * etat.pas);
          const suivant = borner(Math.round(-px / etat.pas), -PAD, PAD);
          if (suivant !== etat.decalage) {
            etat.decalage = suivant;
            ecrireChiffres(suivant);
          }
          poser(px, false);
        },
        fin() {
          etat.glisse = false;
          appliquer(etat.decalage, true);
          lacher();
        }
      });
    });
    barre.addEventListener("keydown", event => {
      if (etat.fini) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        mesurer();
        appliquer(etat.decalage + (event.key === "ArrowLeft" ? 1 : -1), true);
        annonce.annoncer(direDecalage(etat.decalage));
      } else if (event.key === "Enter" || event.key === " ") {
        if (!event.repeat) lacher();
      } else return;
      event.preventDefault();
      // Entrée est à la bande tant que le glissement n'est pas fait.
      event.stopPropagation();
    });

    if (typeof ResizeObserver === "function") {
      etat.observer = new ResizeObserver(() => { if (!etat.glisse) mesurer(); });
      etat.observer.observe(grille);
    }
    ecrireTraces();
    montrerGeste();
    mesurer();

    return {
      outil: "glisse",
      element: bloc,
      refuserSansGeste() { if (!etat.fini) refuser(); },
      get montre() { return suivi.montre; },
      detruire() {
        clearTimeout(etat.refus);
        annonce.arreter();
        if (etat.observer) etat.observer.disconnect();
      },
      mesurer,
      get deborde() { return bloc.scrollWidth > zone.clientWidth + 1; },
      get fini() { return etat.fini; },
      get decalage() { return etat.decalage; }
    };
  }

  // ------------------------------------------------------- le tableau à flèches

  const TABLEAU = Object.freeze({colonne: 68, ecart: 8, bord: 6, titre: 30, rangee: 46, entre: 40});
  let compteurTableaux = 0;

  // Où vont les chiffres : ceux du départ, glissés de `k` colonnes (vers la
  // gauche si k > 0), sauf les zéros de tête et ceux qui sortent du
  // tableau ; les cases de l'arrivée que rien n'atteint sont les zéros à
  // écrire.
  function planTableau(o) {
    const k = Math.round(Math.log10(o.p)) * (o.operation === "÷" ? -1 : 1);
    const haut = chiffresParRang(o.depart);
    const bas = chiffresParRang(o.arrivee);
    const rangs = [...haut.keys(), ...bas.keys(), 0];
    if (o.virgule) rangs.push(-1);
    const premier = Math.max(...rangs);
    const dernier = Math.min(...rangs);
    const colonnes = [];
    for (let rang = premier; rang >= dernier; rang -= 1) colonnes.push(rang);
    const plusHautBas = Math.max(...bas.keys());
    // Le 0 des unités d'un nombre sous 1 (0,6 ÷ 10) ne glisse pas : le 0
    // des dixièmes de 0,06 est un zéro à écrire.
    const fleches = [...haut.entries()]
      .filter(([rang, chiffre]) => !(rang === 0 && chiffre === "0" && Math.abs(Number(o.depart)) < 1))
      .map(([rang, chiffre]) => ({de: rang, vers: rang + k, chiffre}))
      .filter(f => f.vers <= plusHautBas && f.vers >= dernier);
    const atteints = new Set(fleches.map(f => f.vers));
    const zeros = [...bas.keys()].filter(rang => !atteints.has(rang));
    return {k, colonnes, haut, bas, fleches, zeros};
  }

  // Le tableau en SVG (chaîne). o : {depart, arrivee, p, operation ("×" ou
  // "÷"), virgule (montrer la virgule même sans décimale), inconnue (la
  // rangée du bas est à trouver : « ? » partout, les flèches restent),
  // masque (l'étiquette dit « × ? »)}.
  function tableauFleches(o) {
    const plan = planTableau(o);
    const {colonne: C, ecart: E, bord: B, titre, rangee: R, entre: G} = TABLEAU;
    // (« Centaines de mille », sur deux lignes : la place de les lire au
    // téléphone.)
    const T = plan.colonnes.some(rang => RANGS[rang].includes(" de ")) ? titre + 8 : titre;
    const n = plan.colonnes.length;
    // L'étiquette « × 100 » se pose hors des colonnes, du côté où les
    // flèches ne vont pas (à droite pour ×, à gauche pour ÷) : elle ne
    // cache jamais une flèche.
    // « × ? » tant que l'élève ne l'a pas écrit (`etiquetteTrouvee`).
    // Lot « la 6e complète » : `o.etiquette` dit l'opération autrement —
    // « × 0,1 » sur le tableau de ÷ 10 (multiplier par 0,1, c'est diviser
    // par 10).
    const etiquette = o.etiquette && !(o.masque && !o.etiquetteTrouvee) ? o.etiquette : `${o.operation} ${o.masque && !o.etiquetteTrouvee ? "?" : nombre(o.p)}`;
    // (Lot 4e-B1 : « × 10⁴ » ; l'exposant cherché, `etiquetteCachee` « × 10^? » :
    // le « ? » s'écrit en haut, comme un exposant.)
    const cachee = o.masque && !o.etiquetteTrouvee && o.etiquetteCachee;
    // Dans J'écris, la pilule a déjà la largeur de « × 100 » : rien ne bouge
    // quand l'élève l'écrit.
    const lw = (cachee ? "× 10 ?" : "etiquetteTrouvee" in o ? o.etiquette || `${o.operation} ${nombre(o.p)}`
      // (Dans l'aide, le « ? » se remplit : la place d'un « × 1 000 ».)
      : etiquette.endsWith("?") ? `${o.operation} ${nombre(Math.max(1000, o.p))}` : etiquette).length * 10 + 18;
    const marge = lw + 10;
    const gaucheEtiquette = plan.k < 0;
    const W = B * 2 + n * C + (n - 1) * E + marge;
    const yHaut = T + 6;
    const yBas = yHaut + R + G;
    const H = yBas + R + 4;
    const x0 = B + (gaucheEtiquette ? marge : 0);
    const x = rang => x0 + plan.colonnes.indexOf(rang) * (C + E);
    compteurTableaux += 1;
    const id = `dc-tf-${compteurTableaux}`;
    let s = `<svg class="dc-tableau" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${decrireTableau(o, plan)}">`
      + `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0755b8"/></marker></defs>`;
    let ordreBas = 0;
    let ordreHaut = 0;
    // (Lot « des cases, plus de ? », 19/12/2026, demande de Gwenaël : plus
    // de « ? » ; des cases vides. `remplir` dit quelles cases recopient ce
    // qui est tapé : « bas » (l'aide, et J'écris quand la ligne demande le
    // nombre du bas), « haut » (J'écris de M3 : le résultat de la table),
    // « etiquette » (le nombre de « × □ »). Les autres restent vides.)
    const remplir = o.remplir !== undefined ? o.remplir : Array.isArray(o.trouves) ? "" : o.masque && !o.etiquetteTrouvee && !o.inconnue ? "etiquette" : "bas";
    plan.colonnes.forEach(rang => {
      const nom = RANGS[rang];
      const coupure = nom.indexOf(" de ");
      const cx = x(rang) + C / 2;
      s += `<rect x="${x(rang)}" y="0" width="${C}" height="${T}" rx="7" fill="#e3ecf2"/>`;
      s += coupure > 0
        ? `<text data-titre="" x="${cx}" y="16" text-anchor="middle" font-size="12" fill="#2c4a63">${nom.slice(0, coupure)}</text><text data-titre="" x="${cx}" y="31.5" text-anchor="middle" font-size="12" fill="#2c4a63">${nom.slice(coupure + 1)}</text>`
        : `<text data-titre="" x="${cx}" y="${T / 2 + (T > titre ? 4.5 : 4)}" text-anchor="middle" font-size="12" fill="#2c4a63">${nom}</text>`;
      // M3 (modules lot 3) : dans J'écris, le nombre du haut est le
      // résultat de la table, que l'élève écrit d'abord — « ? » tant qu'il
      // ne l'a pas trouvé (`haut: "cherche"`), en vert ensuite (« trouve »).
      const chiffreHaut = plan.haut.has(rang) ? (o.haut === "cherche" ? "" : plan.haut.get(rang)) : "";
      const hautVert = o.haut === "trouve" && plan.haut.has(rang);
      const hautBleu = o.haut === "cherche" && plan.haut.has(rang);
      s += `<rect${hautBleu ? ' data-cherche=""' : ""} x="${x(rang) + 1}" y="${yHaut}" width="${C - 2}" height="${R}" rx="9" fill="${hautVert ? "#e5f7eb" : hautBleu ? "#fff" : "#e9eef2"}" stroke="${hautVert ? "#147447" : hautBleu ? "#0755b8" : "#143451"}" stroke-width="${hautVert ? 2.5 : 2}"/>`
        + (hautBleu && remplir === "haut" ? `<text class="dc-tf-a-remplir" data-ordre="${ordreHaut++}" x="${cx}" y="${yHaut + 33}" text-anchor="middle" font-size="27" font-weight="700" fill="#0755b8"></text>` : "")
        + (chiffreHaut ? `<text x="${cx}" y="${yHaut + 33}" text-anchor="middle" font-size="${hautBleu ? 22 : 27}"${hautVert ? ' font-weight="700"' : ""} fill="${hautVert ? "#147447" : hautBleu ? "#0755b8" : "#143451"}">${chiffreHaut}</text>` : "");
      const zero = plan.zeros.includes(rang);
      const fleche = plan.fleches.find(f => f.vers === rang);
      // L'aide (`inconnue`) montre les flèches, pas la rangée du bas : chaque
      // case d'arrivée dit « ? », les chiffres comme les zéros — sinon le
      // tableau écrirait la réponse.
      // J'écris (lot « relier ») : `trouves` dit les cases du bas que l'élève
      // a remplies en écrivant une égalité juste — elles s'écrivent, en vert.
      const trouve = Boolean(o.inconnue && Array.isArray(o.trouves) && o.trouves.includes(rang) && (fleche || zero));
      const cherche = o.inconnue && (fleche || zero) && !trouve;
      const chiffreBas = cherche ? "" : fleche ? fleche.chiffre : zero ? "0" : "";
      s += zero
        ? `<rect${cherche ? ' data-cherche=""' : ""} x="${x(rang) + 1.5}" y="${yBas + .5}" width="${C - 3}" height="${R - 1}" rx="9" fill="${trouve ? "#e5f7eb" : "#fff"}" stroke="${trouve ? "#147447" : "#0755b8"}" stroke-width="3" stroke-dasharray="6 4"/>`
        : `<rect${cherche ? ' data-cherche=""' : ""} x="${x(rang) + 1}" y="${yBas}" width="${C - 2}" height="${R}" rx="9" fill="${trouve ? "#e5f7eb" : "#fff"}" stroke="${cherche ? "#0755b8" : trouve ? "#147447" : "#143451"}" stroke-width="${trouve ? 2.5 : 2}"/>`;
      // Lot « aides validées » (A-2, 15/12/2026, idée de Gwenaël du 07/12) :
      // dans l'aide (pas dans J'écris, où l'on tape autre chose), chaque « ? »
      // du bas porte son rang, de gauche à droite — la page y écrit les
      // chiffres tapés, au fur et à mesure (la virgule ne prend pas de case).
      if (cherche && remplir === "bas") s += `<text class="dc-tf-a-remplir" data-ordre="${ordreBas++}" x="${cx}" y="${yBas + 33}" text-anchor="middle" font-size="27" font-weight="700" fill="#0755b8"></text>`;
      if (chiffreBas) s += `<text x="${cx}" y="${yBas + 33}" text-anchor="middle" font-size="${cherche ? 22 : 27}"${trouve ? ' font-weight="700"' : ""} fill="${trouve ? "#147447" : zero || cherche ? "#0755b8" : "#143451"}">${chiffreBas}</text>`;
    });
    // La virgule, fixe, au même endroit dans les deux rangées.
    if (plan.colonnes.includes(-1)) {
      const xv = x(0) + C + E / 2 - 3;
      [yHaut, yBas].forEach(y => { s += `<path d="M${xv} ${y + R - 14}h7l-4 14h-6z" fill="#c62828"/>`; });
    }
    plan.fleches.forEach(f => {
      const x1 = x(f.de) + C / 2;
      const x2 = x(f.vers) + C / 2 + (plan.k > 0 ? 8 : plan.k < 0 ? -8 : 0);
      s += `<line x1="${x1}" y1="${yHaut + R + 3}" x2="${x2}" y2="${yBas - 4}" stroke="#0755b8" stroke-width="3" stroke-linecap="round" marker-end="url(#${id})"/>`;
    });
    const lx = gaucheEtiquette ? B + lw / 2 : W - B - lw / 2;
    const verte = Boolean(o.masque && o.etiquetteTrouvee);
    s += `<rect x="${lx - lw / 2}" y="${yHaut + R + G / 2 - 13}" width="${lw}" height="26" rx="13" fill="${verte ? "#e5f7eb" : "#eaf2ff"}" stroke="${verte ? "#147447" : "#0755b8"}" stroke-width="${verte ? 2.5 : 2}"/>`;
    // (Lot « des cases » : « × □ », « × 10^□ » — une petite case vide dans
    // la pilule, à la place du « ? » ; elle recopie ce qui est tapé quand la
    // ligne demande ce nombre.)
    if (o.masque && !o.etiquetteTrouvee) {
      const yc = yHaut + R + G / 2;
      const avant = cachee ? `${o.operation} 10` : o.operation;
      const aw = Array.from(avant).length * 9.5 + 4;
      const gx = lx - lw / 2 + 8;
      const [bx, by, bw, bh, taille] = cachee ? [gx + aw + 1, yc - 12, 18, 15, 12] : [gx + aw + 2, yc - 9, Math.max(22, lw - aw - 18), 18, 14];
      // (Le nombre tapé ne s'y écrit que s'il tient dans la case : la pilule
      // garde sa largeur, le dessin ne bouge pas.)
      const tient = Array.from(nombre(o.p).replace(/\s/g, "")).length * taille * 0.6 <= bw + 4;
      const miroir = remplir === "etiquette" && tient ? ' class="dc-miroir" data-case="seul" data-vide=""' : "";
      return s + `<text x="${gx}" y="${yc + 6}" font-size="16" fill="#0755b8">${avant}</text>`
        + `<rect data-cherche="" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="none"/>`
        + `<text${miroir} x="${cachee ? bx + bw / 2 : bx + 3}" y="${by + bh - 3}" text-anchor="${cachee ? "middle" : "start"}" font-size="${taille}" font-weight="800" fill="#0755b8"></text></svg>`;
    }
    s += `<text x="${lx}" y="${yHaut + R + G / 2 + 6}" text-anchor="middle" font-size="16"${verte ? ' font-weight="700"' : ""} fill="${verte ? "#147447" : "#0755b8"}">${cachee ? cachee.replace(/\^(.+)$/, (_, e) => `<tspan dy="-6" font-size="12" font-weight="800">${e}</tspan>`) : etiquette}</text>`;
    return s + "</svg>";
  }

  // (Lot « des cases, plus de ? ») J'écris : le dessin d'une ligne, avec les
  // cases qui recopient ce qui est tapé — celles qui attendent exactement la
  // réponse de la ligne (le nombre du bas, celui du haut, ou celui de la
  // pilule). Les autres cases restent vides. Le dessin n'est pas changé.
  function avecCasesARemplir(dessin, reponse, texte) {
    const r = Number(reponse);
    if (!dessin || typeof dessin !== "object" || (!Number.isFinite(r) && !Array.isArray(reponse) && !/□\/□/.test(String(texte || "")))) return dessin;
    const meme = v => Number.isFinite(Number(v)) && Math.abs(Number(v) - r) < 1e-9;
    const voir = x => {
      if (Array.isArray(x)) { const y = x.map(voir); return y.some((v, i) => v !== x[i]) ? y : x; }
      if (!x || typeof x !== "object") return x;
      if (x.outil === "tableau-fleches") {
        const remplir = x.inconnue && meme(x.arrivee) && x.haut !== "cherche" ? "bas"
          : x.haut === "cherche" && meme(x.depart) ? "haut"
            : x.masque && !x.etiquetteTrouvee && meme(x.p) ? "etiquette" : "";
        return Object.assign({}, x, {remplir});
      }
      if (x.outil === "droite-sauts" && Array.isArray(x.sauts)) {
        const valeurs = [x.depart];
        x.sauts.forEach(saut => valeurs.push(valeurs[valeurs.length - 1] + saut.val));
        const inconnues = [...(Array.isArray(x.inconnues) ? x.inconnues : []), ...(Number.isInteger(x.inconnue) ? [x.inconnue] : [])];
        const point = inconnues.filter(i => meme(valeurs[i])).sort((a, b) => a - b)[0];
        const saut = x.sauts.findIndex(sa => sa.masque && !sa.vide && !sa.cache && meme(Math.abs(sa.val)));
        const remplir = x.directMasque && x.direct && meme(Math.abs(x.direct)) ? "d" : point !== undefined ? `p${point}` : saut >= 0 ? `s${saut}` : "";
        return Object.assign({}, x, {remplir});
      }
      if (x.outil === "barres" && x.masque) {
        const morceaux = x.morceaux && x.morceaux.length ? x.morceaux : [x.n];
        const moitie = x.sorte === "moitie";
        const trouves = Array.isArray(x.trouves) ? x.trouves : [];
        const morceau = morceaux.findIndex((m, i) => !trouves.includes(i) && meme(moitie ? m / 2 : m * 2));
        const remplir = morceau >= 0 ? `m${morceau}` : !x.fini && meme(moitie ? x.n / 2 : x.n * 2) ? "total" : "";
        return Object.assign({}, x, {remplir});
      }
      if (x.outil === "deux-barres" && x.masque && Array.isArray(x.cherche)) {
        const [ligne, i] = x.cherche;
        const valeur = (x[ligne] || [])[i];
        const [ha, hb] = x.haut;
        const [bc, bd] = x.bas;
        const ecart = x.sorte === "somme" ? Math.abs(ha - bc) : Math.abs(bd - hb);
        const remplir = meme(valeur) && !x.fini ? "case" : (x.sorte === "somme" || x.sorte === "ecart") && meme(ecart) ? "ecart" : "";
        return Object.assign({}, x, {remplir});
      }
      if (x.outil === "barre-droite") {
        // La graduation cachée qui vaut la réponse ; ou le numérateur cherché
        // sous la barre (« ?/12 », 12 parts par unité), quand la ligne
        // demande des douzièmes (« … = □/12 »).
        const caches = [].concat(x.cache === null || x.cache === undefined ? [] : x.cache);
        const m = x.bas && !x.bas.trouve && !x.bas.masque ? /^\?\/(\d+)$/.exec(String(x.bas.texte)) : null;
        const bas = m && Number(m[1]) === x.d && meme(x.bas.a - x.bas.de) && (texte === undefined || String(texte).includes(`□/${m[1]}`));
        const deux = x.bas && !x.bas.trouve && !x.bas.masque && String(x.bas.texte) === "?/?" && String(texte || "").includes("□/□");
        const remplir = caches.find(k => meme(k)) !== undefined ? caches.find(k => meme(k)) : bas ? "bas" : deux ? "bas2" : "";
        return Object.assign({}, x, {remplir});
      }
      if (x.outil === "t3-pile" && Array.isArray(x.blocs)) {
        // (Aucun morceau cherché ne vaut la réponse : la pile reste telle
        // quelle — les miroirs V9 de la page gardent la main.)
        // (Deux questions qui ont la même réponse : la première seulement.)
        const rangs = [];
        const chercher = v => {
          if (Array.isArray(v)) v.forEach(chercher);
          else if (v && typeof v === "object") {
            if (Number.isInteger(v.cache) && v.cache >= (x.trouves || 0) && v.vu !== undefined && t3MemeValeur(v.vu, r)) rangs.push(v.cache);
            Object.values(v).forEach(chercher);
          }
        };
        chercher(x.blocs);
        const y = Object.assign({}, x, {remplir: r}, rangs.length ? {remplirCache: Math.min(...rangs)} : {});
        return t3Pile(y).includes('data-case="seul"') ? y : x;
      }
      if (x.outil === "numeration" && Array.isArray(x.lignes)) {
        const ligne = x.lignes.findIndex(l => l.cherche && !l.trouvee && meme(l.nombre));
        if (ligne >= 0) return Object.assign({}, x, {remplir: `l${ligne}`});
        // Le résultat : les cellules cherchées dont le chiffre est celui de
        // la réponse de la ligne, au même rang (« 5/10 = 0,5 » : les dixièmes).
        if (!x.inconnue || !x.resultat) return x;
        const attendus = rangsDe(r);
        const res = rangsDe(x.resultat.nombre, x.resultat.unite || 0);
        const pris = new Set([...(x.trouves || []), ...(x.garder || [])]);
        const cherches = [...res.keys()].filter(rang => !pris.has(rang));
        const vont = cherches.filter(rang => attendus.get(rang) === res.get(rang));
        return vont.length ? Object.assign({}, x, {remplir: "res", remplirNombre: r}) : x;
      }
      if (x.outil === "decimaux-en-ligne" && x.ligneDizaine && !x.tape) {
        // (La ligne dont la case attend la réponse : 1, puis 79 + 1.)
        const {n, d} = x.ligneDizaine;
        const ici = x.lignes.some(l => (l.gaucheCase && l.gaucheCase.ici) || l.droite.some(m => m.ici));
        return ici && [d, x.valeur, n + d].some(meme) ? Object.assign({}, x, {remplir: true}) : x;
      }
      if (x.outil === "bande" && !x.trous && x.masque && !x.fini && Number.isInteger(x.cherche)) {
        return meme(x.cherche * x.table) ? Object.assign({}, x, {remplir: true}) : x;
      }
      if (x.outil === "bande" && x.trous && !x.fini) {
        const k = Array.from({length: 11}, (_, j) => j).find(j => etatTrou(x, j) === "cherche" && meme(j * x.table));
        return k !== undefined ? Object.assign({}, x, {remplir: true}) : x;
      }
      if (x.outil === "litteral" && x.masque && !x.fini && !x.donne) {
        const lu = v => Number(String(v).replace(/^[+\s]+/, "").replace(/\s/g, "").replace("−", "-").replace(",", "."));
        const jetons = [x.ligne, ...(x.lignes || [])].filter(Array.isArray).flat().filter(m => m && typeof m === "object" && !(x.trouves || []).includes(m.id));
        const m = jetons.find(j => meme(lu(j.v))) || jetons.find(j => Math.abs(Math.abs(lu(j.v)) - Math.abs(r)) < 1e-9);
        return m ? Object.assign({}, x, {remplir: m.id}) : x;
      }
      if (x.outil === "tableau-rang" && x.res) {
        const cherchees = [...(x.lignes || []), x.res].reduce((n, l) => n + (l && l.cells ? l.cells.filter(c => c && c.t === "?").length : 0), 0);
        // (« 4 + 20 = □ » : la case attend les 2 dizaines, pas 24.)
        return Object.assign({}, x, {remplir: cherchees === 1 && (!Number.isFinite(x.valeur) || meme(x.valeur))});
      }
      if (x.outil === "sauts-comptes" && x.masque && !x.fini) return meme(Math.round(x.fin / x.pas)) ? Object.assign({}, x, {remplir: true}) : x;
      if (x.outil === "jetons-relatifs" && x.masque && !x.fini && !x.regroupe) return meme(x.reste) ? Object.assign({}, x, {remplir: true}) : x;
      if (x.outil === "droite-relatifs" && x.masque && !x.fini) {
        const cherche = x.oppose ? -x.n : x.trouDepart ? x.depart : x.trouSaut ? null : x.arrivee;
        return cherche !== null && meme(cherche) ? Object.assign({}, x, {remplir: true}) : x;
      }
      if (x.outil === "fois-fraction" && !(x.montre && !(x.apres && x.apres.cache))) {
        const lu = v => Number(String(v).replace(/\s/g, "").replace(",", "."));
        const ici = x.cache ? x[x.cache[0] === "g" ? "gauche" : "droite"][x.cache[1] === "n" ? 0 : 1] : null;
        const remplir = !x.montre && ici !== null && (x.haut || x.bas) && meme(lu(ici)) ? "case"
          : x.apres && x.apres.cache && meme(lu(x.apres.texte)) ? "apres" : "";
        return remplir ? Object.assign({}, x, {remplir}) : x;
      }
      if (x.outil === "meme-ecart" && x.masque) {
        const etape = x.etape || 0;
        return (etape === 0 && meme(Math.abs(x.d - x.b))) || (etape === 1 && meme(x.r)) ? Object.assign({}, x, {remplir: true}) : x;
      }
      if (x.outil === "paquets" && x.masque && x.cherche === "les deux" && !x.construit) {
        const etape = x.etape || 0;
        return (etape < 2 && meme(x.q)) || etape === 2 ? Object.assign({}, x, {remplir: true}) : x;
      }
      let change = false;
      const copie = {};
      Object.keys(x).forEach(k => { copie[k] = voir(x[k]); if (copie[k] !== x[k]) change = true; });
      return change ? copie : x;
    };
    return voir(dessin);
  }

  // Le dessin d'une question à étapes (Gwenaël, 23/12/2026 : « quand il écrit
  // son nombre, ça remplace là-haut ») : le « ? » qui vaut la réponse de
  // l'étape se remplit pendant la frappe. Un « ? » qui ne la vaut pas reste
  // tel quel. `apres` : le dessin de l'étape suivante ; `parLeSuivant` :
  // CORE.miroirsDEtape, qui y lit où la réponse s'écrit ; `avant` : les
  // réponses des étapes déjà faites (null : pas d'étapes).
  // Une chaîne d'égalités à deux « ? » différents (« = 1 ÷ 2^? = 2^? ») : à
  // chaque étape le sien ; ceux d'avant sont écrits, ceux d'après attendent.
  // Une pile de lignes : un nombre déjà trouvé à l'étape d'avant est écrit.
  // (« □/□ » : le dernier nombre trouvé fait partie de la fraction à écrire,
  // il redevient « ? ».)
  function unPointALaFois(dessin, reponse, avant, fraction = false) {
    const vaut = (vu, r) => Number(String(vu).replace("−", "-").replace(",", ".").replace(/[𝑥²³]+$/u, "")) === Number(r);
    if (dessin && dessin.outil === "t3-pile" && dessin.masque && !dessin.fini && Number.isInteger(dessin.trouves)) {
      const cherches = [];
      const chercher = v => {
        if (v && typeof v === "object") {
          if (Number.isInteger(v.cache) && v.vu !== undefined) cherches.push(v);
          Object.values(v).forEach(chercher);
        }
      };
      chercher(dessin.blocs);
      const reste = avant.slice();
      let trouves = dessin.trouves;
      for (const cache of [...new Set(cherches.map(m => m.cache))].filter(c => c >= trouves).sort((x, y) => x - y)) {
        const {vu} = cherches.find(m => m.cache === cache);
        const rang = reste.findIndex(r => vaut(vu, r));
        const encore = cherches.some(m => m.cache > cache && vaut(m.vu, reponse));
        if (rang < 0 || (vaut(vu, reponse) && !encore)) break;
        if (fraction && !cherches.some(m => m.cache > cache)) break;
        reste.splice(rang, 1);
        trouves = cache + 1;
      }
      // (Les lignes d'après attendent leur tour : jamais deux « ? » de
      // nombres différents.)
      const ici = cherches.filter(m => m.cache === trouves);
      // (Rien ici : la question en cours est dans un dessin de la pile.)
      const unSeul = !dessin.unSeul && ici.every(m => vaut(m.vu, reponse)) && cherches.some(m => m.cache > trouves && !vaut(m.vu, reponse));
      return trouves > dessin.trouves || unSeul ? Object.assign({}, dessin, {trouves}, unSeul ? {unSeul: "ligne"} : {}) : dessin;
    }
    if (!dessin || dessin.outil !== "fractions-chaine" || !dessin.masque || dessin.fini || dessin.trouves) return dessin;
    const caches = (dessin.lignes || []).flat().filter(m => m && m.exp === "?" && m.expCache === 0 && m.expVu !== undefined);
    const valeurs = [...new Set(caches.map(m => m.expVu))];
    const rang = valeurs.findIndex(v => Number(v.replace("−", "-")) === Number(reponse));
    if (valeurs.length < 2 || rang < 0) return dessin;
    return Object.assign({}, dessin, {trouves: rang, unSeul: true,
      lignes: dessin.lignes.map(l => l.map(m => (caches.includes(m) ? Object.assign({}, m, {expCache: valeurs.indexOf(m.expVu)}) : m)))});
  }
  const SE_REMPLIT = /class="(?:dc-miroir|dc-tf-a-remplir)/;
  function dessinQuiSeRemplit(dessin, apres, etape, parLeSuivant, avant = null) {
    const unSeul = avant ? unPointALaFois(dessin, etape && etape.reponse, avant, Boolean(etape) && /□\/□/.test(String(etape.texte))) : dessin;
    if (unSeul !== dessin) {
      dessin = unSeul;
      apres = Object.assign({}, unSeul, {trouves: unSeul.trouves + 1});
    }
    if (!dessin || !etape) return dessin;
    const seul = d => Object.assign({}, d, {seulPoint: true});
    const ailleurs = d => Boolean(apres) && d.outil !== "t3-pile" && !(d.outil === "barre-droite" && d.bas && Math.abs(d.bas.a - d.bas.de) === Math.abs(etape.reponse)) && remplitAilleurs(dessinerImage(d), dessinerCases(apres), etape);
    if (SE_REMPLIT.test(dessinerImage(dessin)) && !ailleurs(dessin)) return seul(dessin);
    const essais = [() => avecCasesARemplir(dessin, etape.reponse, etape.texte), () => (apres ? parLeSuivant(dessin, apres, etape) : dessin)];
    for (const essai of essais) {
      const autre = essai();
      if (autre !== dessin && SE_REMPLIT.test(dessinerImage(autre)) && !ailleurs(autre)) return seul(autre);
    }
    // (Rien à remplir ici : le « ? » du calcul entier attend sa question.)
    return ailleurs(dessin) ? Object.assign({}, dessin, {sansRemplir: true}) : dessin;
  }

  // Le même tableau, en mots, pour un lecteur d'écran (sans la réponse
  // quand elle est cherchée).
  function decrireTableau(o, plan = planTableau(o)) {
    const glisse = `chaque chiffre glisse de ${accorder(Math.abs(plan.k), "colonne", "colonnes")} ${versLeCote(plan.k)}`;
    const depart = o.haut === "cherche" ? "Tableau de numération. En haut, un nombre à trouver." : `Tableau de numération. En haut, ${ecritureLisible(o.depart)}.`;
    if (o.masque && o.etiquetteTrouvee && !o.inconnue) return `${depart} ${o.operation === "÷" ? "Divisé" : "Multiplié"} par ${nombre(o.p)}. En bas, ${ecritureLisible(o.arrivee)}.`;
    // (Lot C4d : J'écris de « Entre eux » — la flèche dit « × ? » jusqu'à la
    // ligne 10 × 10 : le lecteur d'écran ne dit ni 100 ni les colonnes.)
    const cache = o.inconnue && o.masque && !o.etiquetteTrouvee;
    const par = cache ? `${o.operation === "÷" ? "Divisé" : "Multiplié"} par un nombre à trouver` : `${o.operation === "÷" ? "Divisé" : "Multiplié"} par ${nombre(o.p)} : ${glisse}`;
    const tout = Array.isArray(o.trouves) && [...plan.bas.keys()].every(rang => o.trouves.includes(rang));
    if (o.inconnue && tout) return `${depart} ${par}. En bas, ${ecritureLisible(o.arrivee)}.`;
    if (o.inconnue && Array.isArray(o.trouves) && o.trouves.length) {
      // Les chiffres déjà écrits par l'élève, chacun avec sa colonne.
      const lus = [...plan.bas.entries()].filter(([rang]) => o.trouves.includes(rang)).map(([rang, chiffre]) => `${chiffre} aux ${RANGS[rang].toLowerCase()}`);
      return `${depart} ${par}. En bas : ${lus.join(", ")}, le reste à trouver.`;
    }
    if (o.masque && !o.inconnue) return `${depart} En bas, ${ecritureLisible(o.arrivee)}. On a multiplié par combien ? Compte les colonnes.`;
    if (o.inconnue) {
      const vides = plan.zeros.length && !cache ? ` ${accorder(plan.zeros.length, "case reste vide", "cases restent vides")}.` : "";
      return `${depart} ${par}.${vides}`;
    }
    return `${depart} ${o.operation === "÷" ? "Divisé" : "Multiplié"} par ${nombre(o.p)} : ${glisse}. En bas, ${ecritureLisible(o.arrivee)}.`;
  }

  // ------------------------------------------------- le schéma en barres

  // Le schéma en barres de M1 (doubles et moitiés, modules lot 1,
  // 31/10/2026), dessiné avec Gwenaël : des rangées COLLÉES, alignées.
  //  - double de 17 : 10 | 7 ‖ 10 | 7 (le nombre deux fois), puis 10 | 10 |
  //    7 | 7 (les morceaux par paires), puis 20 | 14, chaque double sous sa
  //    paire ; l'accolade dessous, c'est le double ;
  //  - moitié de 74, le même schéma à l'envers : 70 | 4, puis chaque morceau
  //    coupé en deux juste dessous (35 | 35 | 2 | 2), puis deux barres égales
  //    (35 | 2 ‖ 35 | 2) ; l'accolade sous la première, c'est la moitié.
  //    Les dizaines impaires restent à leur rang (70 + 4, pas 60 + 14).
  // Dans l'aide (`masque`), ce que l'élève cherche est vide et l'accolade
  // dit « ? ». Traits noirs, cases blanches : lisible en noir et blanc.
  const BARRES = Object.freeze({largeur: 560, gauche: 40, droite: 520, haut: 50, rang: 46, ecart: 26, mini: 46});

  // Les largeurs des cases d'une barre : proportionnelles, mais pas plus
  // étroites que `mini` (un « 3 » à côté d'un « 20 » doit se lire).
  function largeursDe(valeurs, total, mini = BARRES.mini) {
    // (Lot C3 : neuf parts de 80 ne tiennent pas dans la barre — « 41 − 34 =
    // □ ÷ 9 » donnait une case de largeur négative ; le minimum ne dépasse
    // jamais une part égale.)
    mini = Math.min(mini, total / Math.max(1, valeurs.length));
    const largeurs = valeurs.map(() => 0);
    const fixes = new Set();
    for (let tour = 0; tour <= valeurs.length; tour += 1) {
      const reste = total - fixes.size * mini;
      const somme = valeurs.reduce((s, v, i) => (fixes.has(i) ? s : s + v), 0);
      let change = false;
      valeurs.forEach((v, i) => {
        if (fixes.has(i)) { largeurs[i] = mini; return; }
        largeurs[i] = somme ? v / somme * reste : reste;
        if (largeurs[i] < mini && fixes.size < valeurs.length - 1) { fixes.add(i); change = true; }
      });
      if (!change) break;
    }
    return largeurs;
  }

  // Une barre : ses cases (valeur écrite, ou vide), un trait de coupe au
  // milieu de chaque case si `coupe`.
  function barreSvg(x, y, largeur, cases, {coupe = false, inconnue = false, mini = BARRES.mini} = {}) {
    const largeurs = largeursDe(cases.map(c => c.valeur), largeur, mini);
    let s = "";
    let xx = x;
    cases.forEach((c, i) => {
      const w = largeurs[i];
      s += `<rect x="${xx}" y="${y}" width="${w}" height="${BARRES.rang}" fill="${inconnue ? "#f3f6fa" : "#fff"}" stroke="#143451" stroke-width="2.5"/>`;
      if (coupe) s += `<line x1="${xx + w / 2}" y1="${y - 7}" x2="${xx + w / 2}" y2="${y + BARRES.rang + 7}" stroke="#143451" stroke-width="2" stroke-dasharray="5 4"/>`;
      if (c.texte) {
        const tx = coupe ? xx + w / 4 : xx + w / 2;
        s += `<text x="${tx}" y="${y + 30}" text-anchor="middle" font-size="${c.texte.length > 4 ? 16 : 19}" fill="#143451">${c.texte}</text>`;
      }
      xx += w;
    });
    return s;
  }

  // Une rangée de cases aux largeurs données (le double : les rangées
  // s'alignent sur les mêmes largeurs).
  // `inconnue` : vrai (toutes les cases sont cherchées), ou un état par
  // case : « cherche » (vide, grisée), « trouve » (ce que l'élève vient
  // d'écrire juste, en vert), sinon connue.
  // (Lot « aides de la recherche » V4, V5 : l'état « encours » — la case
  // de la question qui se joue, vide, au bord bleu épais, dessiné par-dessus
  // ses voisines.)
  // (Lot « des cases, plus de ? », 19/12 : `miroir[i]` — la case i, vide,
  // écrit ce que l'élève tape.)
  function casesSvg(x, y, largeurs, textes, inconnue = false, miroir = false) {
    let s = "";
    let bords = "";
    let xx = x;
    largeurs.forEach((w, i) => {
      const etat = Array.isArray(inconnue) ? inconnue[i] : inconnue ? "cherche" : "";
      const fond = etat === "cherche" || etat === "encours" ? "#f3f6fa" : etat === "trouve" ? "#e5f7eb" : "#fff";
      s += `<rect x="${xx}" y="${y}" width="${w}" height="${BARRES.rang}" fill="${fond}" stroke="#143451" stroke-width="2.5"/>`;
      if (etat === "encours") bords += `<rect x="${xx}" y="${y}" width="${w}" height="${BARRES.rang}" fill="none" stroke="#0755b8" stroke-width="3.5"/>`;
      if (textes[i]) s += `<text x="${xx + w / 2}" y="${y + 30}" text-anchor="middle" font-size="${textes[i].length > 4 ? 16 : 19}"${etat === "trouve" ? ' font-weight="700"' : ""} fill="${etat === "trouve" ? "#147447" : "#143451"}">${textes[i]}</text>`;
      else if (miroir && miroir[i]) s += `<text class="dc-miroir" data-case="seul" data-vide="" x="${xx + w / 2}" y="${y + 30}" text-anchor="middle" font-size="19" font-weight="700" fill="#0755b8"></text>`;
      xx += w;
    });
    return s + bords;
  }
  // Le trait d'une accolade sous [x1, x2] : foncé, la pointe ronde, comme
  // `accolade` ; il se resserre quand la place manque (une demi-case, un
  // seul chiffre) au lieu de se croiser.
  function traitAccolade(x1, x2, y, couleur = "#143451", epaisseur = 2.5) {
    const n = v => Number(v).toFixed(1);
    const mx = (x1 + x2) / 2;
    const r = Math.min(10, (x2 - x1) * 0.28);
    const p = Math.min(8, (x2 - x1) * 0.22);
    return `<path d="M${n(x1)} ${y} Q${n(x1)} ${y + 9} ${n(x1 + r)} ${y + 9} L${n(mx - p)} ${y + 9} Q${n(mx)} ${y + 9} ${n(mx)} ${y + 17} Q${n(mx)} ${y + 9} ${n(mx + p)} ${y + 9} L${n(x2 - r)} ${y + 9} Q${n(x2)} ${y + 9} ${n(x2)} ${y}" fill="none" stroke="${couleur}" stroke-width="${epaisseur}"/>`;
  }

  // Une accolade horizontale sous [x1, x2], et son étiquette.
  // (Lot correctif 28-11, vu par Gwenaël en 6e : « 25 % de 48 = ? » sous
  // une seule part sortait du dessin à gauche. `bornes` : la case de
  // l'étiquette reste entre ces deux abscisses ; la pointe de l'accolade,
  // elle, ne bouge pas.)
  // (Lot « des cases, plus de ? », 19/12 : texte = {attendu, miroir} — une
  // case vide de la largeur de la réponse, qui ne bouge pas quand elle
  // s'écrit ; `miroir` : ce que l'élève tape s'y écrit.)
  // (`place` : l'étiquette d'un « ? » seul garde la place du nombre à taper.)
  function accolade(x1, x2, y, texte, inconnue, trouve = false, bornes = null, place = "") {
    const vide = texte && typeof texte === "object" ? texte : null;
    if (vide) texte = "";
    const mx = (x1 + x2) / 2;
    const lw = Math.max(46, Math.max(vide ? String(vide.attendu).length : texte.length, place.length) * 11 + 18);
    const cx = bornes ? Math.min(Math.max(mx, bornes[0] + lw / 2), bornes[1] - lw / 2) : mx;
    const bord = inconnue ? "#0755b8" : trouve ? "#147447" : "#143451";
    return `<path d="M${x1} ${y} Q${x1} ${y + 9} ${x1 + 10} ${y + 9} L${mx - 8} ${y + 9} Q${mx} ${y + 9} ${mx} ${y + 17} Q${mx} ${y + 9} ${mx + 8} ${y + 9} L${x2 - 10} ${y + 9} Q${x2} ${y + 9} ${x2} ${y}" fill="none" stroke="#143451" stroke-width="2.5"/>`
      + `<rect${vide ? ' data-cherche=""' : ""} x="${cx - lw / 2}" y="${y + 20}" width="${lw}" height="30" rx="8" fill="${trouve ? "#e5f7eb" : "#fff"}" stroke="${bord}" stroke-width="${inconnue || trouve ? 3 : 2}"/>`
      + `<text${vide && vide.miroir ? ' class="dc-miroir" data-case="seul" data-vide=""' : ""} x="${cx}" y="${y + 41}" text-anchor="middle" font-size="19" font-weight="700" fill="${vide ? "#0755b8" : trouve ? "#147447" : "#143451"}">${texte}</text>`;
  }

  // (Lot « quatre aides guidées » : la même accolade, seule, sous un calcul
  // écrit dans la page ; elle s'étire à la largeur de ce qu'elle réunit.)
  const accoladeDeCalcul = () => '<svg viewBox="0 0 200 18" preserveAspectRatio="none" focusable="false"><path d="M1 1 Q1 9 8 9 L90 9 Q100 9 100 17 Q100 9 110 9 L192 9 Q199 9 199 1" fill="none" stroke="#143451" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>';

  // Lot « le calcul écrit une seule fois » (23/12/2026, demande de Gwenaël) :
  // quand l'élève tape dans l'encadré du bas, la page pose sur le dessin
  // `calculEnBas`, le calcul écrit dans cet encadré (« 17 × 0,5 = □ ») ; le
  // dessin ne le réécrit pas, il garde seulement son « ? ». `repete` : ce
  // texte du dessin (« 17 × 0,5 », « 4(𝑥 − 2) = □𝑥 − □ ») est ce calcul.
  const sansEspaces = t => String(t).replace(/[\s()]/g, "").replace(/\?/g, "□");
  const repete = (o, texte) => {
    if (!o.calculEnBas) return false;
    const bas = sansEspaces(o.calculEnBas);
    const t = sansEspaces(texte);
    return t === bas || `${t}□` === bas || `${t}=□` === bas;
  };

  // Une accolade au-dessus de [x1, x2] : le nombre de départ.
  function accoladeHaut(x1, x2, y, texte) {
    const mx = (x1 + x2) / 2;
    return `<path d="M${x1} ${y} Q${x1} ${y - 8} ${x1 + 10} ${y - 8} L${mx - 8} ${y - 8} Q${mx} ${y - 8} ${mx} ${y - 15} Q${mx} ${y - 8} ${mx + 8} ${y - 8} L${x2 - 10} ${y - 8} Q${x2} ${y - 8} ${x2} ${y}" fill="none" stroke="#143451" stroke-width="2"/>`
      + `<text x="${mx}" y="${y - 21}" text-anchor="middle" font-size="18" font-weight="700" fill="#143451">${texte}</text>`;
  }

  function barres(o) {
    const {largeur: W, gauche, droite} = BARRES;
    const L = droite - gauche;
    const moitie = o.sorte === "moitie";
    const morceaux = o.morceaux && o.morceaux.length ? o.morceaux : [o.n];
    const reponse = moitie ? o.n / 2 : o.n * 2;
    const y1 = BARRES.haut;
    const y2 = y1 + BARRES.rang + BARRES.ecart;
    const H = y2 + BARRES.rang + 62;
    const cache = Boolean(o.masque);
    // J'écris (lot « relier », 31/10/2026) : `trouves` dit les morceaux dont
    // l'élève a écrit le double (ou la moitié) — leurs cases se remplissent,
    // en vert ; `fini` : la dernière égalité, l'accolade (et, pour la
    // moitié, les deux barres égales). Le reste attend, vide.
    const ecrit = cache && Array.isArray(o.trouves);
    const vu = i => !cache || (ecrit && o.trouves.includes(i));
    const finiVu = !cache || (ecrit && Boolean(o.fini));
    const etat = visible => (visible ? "trouve" : "cherche");
    // Les cases du haut écrivent toujours ce qu'on sait ; celles du bas ce
    // qu'on cherche (vides dans l'aide).
    // (Lot 7b, D8 : `ecrits`, les morceaux tels qu'ils s'écrivent — 0,10.)
    const connu = morceaux.map((m, i) => ({valeur: m, texte: o.ecrits && o.ecrits[i] ? o.ecrits[i] : nombre(m)}));
    const cherche = morceaux.map((m, i) => {
      const v = moitie ? m / 2 : m * 2;
      return {valeur: v, texte: vu(i) ? nombre(v) : ""};
    });
    // (V5 : `enCours`, le morceau de la question qui se joue.)
    const etats = morceaux.map((_, i) => (ecrit && o.enCours === i && !vu(i) ? "encours" : etat(vu(i))));
    // (Lot « des cases, plus de ? », 19/12 : plus de « ? » sous l'accolade,
    // une case vide ; `remplir` — « total » : l'accolade écrit ce que
    // l'élève tape, « m1 » : les cases du morceau 1 ; sans J'écris,
    // l'accolade, c'est la réponse.)
    const remplir = o.remplir !== undefined ? o.remplir : ecrit ? "" : "total";
    const sousAccolade = () => (finiVu ? nombre(reponse) : {attendu: nombre(reponse), miroir: remplir === "total"});
    const enMiroir = morceaux.map((_, i) => remplir === `m${i}`);
    // (Lot 7b, D8 : un nombre à virgule — « 0,05 » — a besoin d'une case
    // plus large que « 3 » ; les entiers de M1 gardent leurs largeurs.)
    const tousLesTextes = [...connu.map(c => c.texte), ...morceaux.map(m => nombre(moitie ? m / 2 : m * 2)), nombre(reponse)];
    const mini = tousLesTextes.some(t => t.includes(",")) ? Math.max(BARRES.mini, Math.max(...tousLesTextes.map(t => t.length)) * 12 + 14) : BARRES.mini;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireBarres(o)}">`;
    // Le nombre de départ, au-dessus de sa barre (ou de chacune des deux).
    const titre = (x, w) => accoladeHaut(x + 2, x + w - 2, y1 - 3, o.ecrit || nombre(o.n));
    if (moitie) {
      // La moitié, le même schéma que le double, à l'envers (proposition
      // du 31/10) : le nombre découpé (40 | 6), puis chaque morceau coupé
      // en deux juste en dessous (20 | 20 | 3 | 3), puis les morceaux
      // rangés en deux barres égales (20 | 3 ‖ 20 | 3) : l'accolade sous la
      // première, c'est la moitié. Un seul morceau (30) : 30, puis 15 ‖ 15.
      // Chaque moitié de case doit pouvoir porter son nombre : 2 × mini.
      const largeurs = largeursDe(morceaux, L, 2 * mini);
      const demis = largeurs.flatMap(w => [w / 2, w / 2]);
      const textesDemis = cherche.flatMap(c => [c.texte, c.texte]);
      const rangees = morceaux.length > 1 ? 3 : 2;
      s = s.replace(/viewBox="0 0 \d+ [\d.]+"/, `viewBox="0 0 ${W} ${y1 + rangees * BARRES.rang + 62}"`);
      s += titre(gauche, L) + casesSvg(gauche, y1, largeurs, connu.map(c => c.texte));
      let y = y1 + BARRES.rang;
      if (rangees === 3) {
        s += casesSvg(gauche, y, demis, textesDemis, ecrit ? etats.flatMap(e => [e, e]) : cache, enMiroir.flatMap(m => [m, m]));
        y += BARRES.rang;
      }
      const uneMoitie = largeurs.map(w => w / 2);
      // J'écris : les deux barres égales se remplissent avec la dernière
      // égalité (quand le nombre a deux morceaux ; un seul morceau, 30 →
      // 15 ‖ 15 : avec son égalité à lui).
      const barreVue = i => (rangees === 3 ? finiVu : vu(i) || finiVu);
      const textesMoitie = morceaux.map((m, i) => (barreVue(i) ? nombre(m / 2) : ""));
      const etatsMoitie = ecrit ? morceaux.map((_, i) => etat(barreVue(i))) : cache;
      const miroirMoitie = rangees === 3 ? false : enMiroir;
      s += casesSvg(gauche, y, uneMoitie, textesMoitie, etatsMoitie, miroirMoitie) + casesSvg(gauche + L / 2, y, uneMoitie, textesMoitie, etatsMoitie, miroirMoitie);
      s += `<line x1="${gauche + L / 2}" y1="${y}" x2="${gauche + L / 2}" y2="${y + BARRES.rang + 4}" stroke="#143451" stroke-width="5"/>`;
      s += accolade(gauche + 2, gauche + L / 2 - 2, y + BARRES.rang + 4, sousAccolade(), !finiVu, ecrit && finiVu);
    } else {
      // Le double (choix de Gwenaël, 31/10) : trois rangées collées. Le
      // nombre deux fois (10 | 7 | 10 | 7), puis les mêmes morceaux rangés
      // par paires (10 | 10 | 7 | 7), puis chaque paire réunie (20 | 14),
      // juste en dessous de sa paire. Un nombre d'un seul morceau (8) : la
      // rangée du milieu n'a rien à ranger, elle n'est pas dessinée.
      const paires = morceaux.flatMap(m => [m, m]);
      const largeursPaires = largeursDe(paires, L, mini);
      const rangees = morceaux.length > 1 ? 3 : 2;
      s = s.replace(/viewBox="0 0 \d+ [\d.]+"/, `viewBox="0 0 ${W} ${y1 + rangees * BARRES.rang + 62}"`);
      s += titre(gauche, L / 2) + titre(gauche + L / 2, L / 2);
      s += barreSvg(gauche, y1, L / 2, connu, {mini}) + barreSvg(gauche + L / 2, y1, L / 2, connu, {mini});
      s += `<line x1="${gauche + L / 2}" y1="${y1 - 4}" x2="${gauche + L / 2}" y2="${y1 + BARRES.rang}" stroke="#143451" stroke-width="5"/>`;
      let y = y1 + BARRES.rang;
      if (rangees === 3) {
        s += casesSvg(gauche, y, largeursPaires, paires.map(m => nombre(m)));
        y += BARRES.rang;
      }
      const largeursDoubles = morceaux.map((_, i) => largeursPaires[2 * i] + largeursPaires[2 * i + 1]);
      s += casesSvg(gauche, y, largeursDoubles, cherche.map(c => c.texte), ecrit ? etats : cache, enMiroir);
      s += accolade(gauche + 2, droite - 2, y + BARRES.rang + 4, sousAccolade(), !finiVu, ecrit && finiVu);
    }
    return s + "</svg>";
  }

  // Le même schéma, en mots, pour un lecteur d'écran (sans la réponse dans
  // l'aide).
  function decrireBarres(o) {
    const morceaux = o.morceaux && o.morceaux.length ? o.morceaux : [o.n];
    const decoupe = morceaux.length > 1 ? ` : ${morceaux.map(nombre).join(" et ")}` : "";
    const reponse = o.sorte === "moitie" ? o.n / 2 : o.n * 2;
    const fin = o.masque && !(Array.isArray(o.trouves) && o.fini) ? "un nombre à trouver" : nombre(reponse);
    // J'écris : ce que l'élève a déjà écrit.
    const ecrits = o.masque && Array.isArray(o.trouves) && o.trouves.length && !o.fini
      ? ` Déjà écrit : ${o.trouves.map(i => nombre(o.sorte === "moitie" ? morceaux[i] / 2 : morceaux[i] * 2)).join(" et ")}.` : "";
    return o.sorte === "moitie"
      ? `Schéma : la barre de ${o.ecrit || nombre(o.n)}${decoupe}, coupée en deux barres égales.${ecrits} Une barre : ${fin}.`
      : `Schéma : deux barres de ${nombre(o.n)}${decoupe}, mises bout à bout.${ecrits} Ensemble : ${fin}.`;
  }

  // ------------------------------------- le double du double (M6, modules lot 3)

  // × 4 et × 8 sur le schéma en barres de M1 (rangées COLLÉES, alignées) :
  // le nombre 4 (ou 8) fois, puis chaque paire réunie juste en dessous
  // (23 | 23 | 23 | 23, puis 46 | 46), et l'accolade sous la dernière
  // rangée, c'est le produit. L'accolade du haut dit « 4 fois 23 ».
  //   o : {n, fois (4 ou 8), masque (l'aide : ce qu'on cherche est vide),
  //        trouves (J'écris : le nombre de rangées du dessous déjà
  //        écrites), fini (la dernière égalité : l'accolade)}
  function barresFois(o) {
    if (o.moitie) return barresMoitie(o);
    const {largeur: W, gauche, droite} = BARRES;
    const L = droite - gauche;
    const etages = Math.round(Math.log2(o.fois));
    const y1 = BARRES.haut;
    const H = y1 + etages * BARRES.rang + 62;
    const cache = Boolean(o.masque);
    const ecrit = cache && Number.isInteger(o.trouves);
    const ligneVue = r => !cache || (ecrit && o.trouves >= r);
    const finiVu = !cache || (ecrit && Boolean(o.fini));
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireBarresFois(o)}">`;
    s += accoladeHaut(gauche + 2, droite - 2, y1 - 3, `${o.fois} fois ${nombre(o.n)}`);
    for (let r = 0; r < etages; r += 1) {
      const nombreCases = o.fois / 2 ** r;
      const valeur = o.n * 2 ** r;
      const vue = r === 0 || ligneVue(r);
      // (V4 : `enCours`, la rangée de la question qui se joue.)
      const etat = r === 0 ? "" : !cache ? "" : vue ? "trouve" : ecrit && o.enCours === r ? "encours" : "cherche";
      s += casesSvg(gauche, y1 + r * BARRES.rang, Array(nombreCases).fill(L / nombreCases), Array(nombreCases).fill(vue ? nombre(valeur) : ""), Array(nombreCases).fill(ecrit ? etat : cache && r > 0 ? "cherche" : ""));
    }
    const produit = o.n * o.fois;
    s += accolade(gauche + 2, droite - 2, y1 + etages * BARRES.rang + 4, finiVu ? nombre(produit) : "?", !finiVu, ecrit && finiVu);
    return s + "</svg>";
  }

  // ------------------------------- la moitié de la moitié (M13, lot 7b)

  // ÷ 4 et ÷ 8 : le schéma de × 4, × 8 à l'envers (rangées COLLÉES,
  // alignées). La barre du nombre, puis ses deux moitiés juste en dessous
  // (140, puis 70 | 70), puis encore (35 | 35 | 35 | 35) ; l'accolade sous
  // la première case de la dernière rangée, c'est le quotient.
  //   o : {n, fois (4 ou 8), masque (l'aide : ce qu'on cherche est vide),
  //        trouves (J'écris : le nombre de rangées déjà écrites sous la
  //        barre), fini (la dernière égalité : la dernière rangée et
  //        l'accolade)}
  const MOITIES = Object.freeze({haut: 14});
  function barresMoitie(o) {
    const {largeur: W, gauche, droite} = BARRES;
    const L = droite - gauche;
    const etages = Math.round(Math.log2(o.fois));
    const y1 = MOITIES.haut;
    const R = BARRES.rang;
    const H = y1 + (etages + 1) * R + 62;
    const cache = Boolean(o.masque);
    const ecrit = cache && Number.isInteger(o.trouves);
    const finiVu = !cache || (ecrit && Boolean(o.fini));
    const ligneVue = r => r === 0 || !cache || (r < etages ? ecrit && o.trouves >= r : finiVu);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireBarresMoitie(o)}">`;
    for (let r = 0; r <= etages; r += 1) {
      const cases = 2 ** r;
      const vue = ligneVue(r);
      // (V7 : `enCours`, la rangée de la question qui se joue.)
      const etat = r === 0 || !cache ? "" : vue ? (ecrit ? "trouve" : "") : ecrit && o.enCours === r ? "encours" : "cherche";
      s += casesSvg(gauche, y1 + r * R, Array(cases).fill(L / cases), Array(cases).fill(vue ? nombre(o.n / cases) : ""), Array(cases).fill(etat));
    }
    // Le milieu, en trait épais : les deux moitiés.
    s += `<line x1="${gauche + L / 2}" y1="${y1 + R}" x2="${gauche + L / 2}" y2="${y1 + (etages + 1) * R + 4}" stroke="#143451" stroke-width="5"/>`;
    const w = L / o.fois;
    s += accolade(gauche + 2, gauche + w - 2, y1 + (etages + 1) * R + 4, finiVu ? nombre(o.n / o.fois) : "?", !finiVu, ecrit && finiVu);
    return s + "</svg>";
  }
  function decrireBarresMoitie(o) {
    const etages = Math.round(Math.log2(o.fois));
    const lignes = [];
    for (let r = 1; r < etages; r += 1) {
      const vue = !o.masque || (Number.isInteger(o.trouves) && o.trouves >= r);
      lignes.push(vue ? `${2 ** r} barres de ${nombre(o.n / 2 ** r)}` : `${2 ** r} barres à trouver`);
    }
    const fin = !o.masque || (Number.isInteger(o.trouves) && o.fini) ? nombre(o.n / o.fois) : "un nombre à trouver";
    return `Schéma : la barre de ${nombre(o.n)}, coupée en deux, ${etages > 2 ? "puis encore deux fois" : "puis encore en deux"}${lignes.length ? ` : ${lignes.join(", puis ")}` : ""}. Une des ${o.fois} barres : ${fin}.`;
  }

  function decrireBarresFois(o) {
    const etages = Math.round(Math.log2(o.fois));
    const lignes = [];
    for (let r = 1; r < etages; r += 1) {
      const vue = !o.masque || (Number.isInteger(o.trouves) && o.trouves >= r);
      lignes.push(`${o.fois / 2 ** r} barres de ${vue ? nombre(o.n * 2 ** r) : "un nombre à trouver"}`);
    }
    const fin = !o.masque || (Number.isInteger(o.trouves) && o.fini) ? nombre(o.n * o.fois) : "un nombre à trouver";
    return `Schéma : ${o.fois} barres de ${nombre(o.n)}${lignes.length ? `, réunies deux par deux : ${lignes.join(", puis ")}` : ""}. Ensemble : ${fin}.`;
  }

  // ---------------------------- la question en bas (lot A, distributivité)

  // Lot A « la distributivité, question en bas » (14/12/2026 ; planche 19,
  // ligne 1, validée par Gwenaël) : le rectangle de M8 et la barre partagée
  // de M12-2 ne portent plus de « ? ». Chaque calcul du dessin a sa case :
  //   « vide »    pas encore demandé : la case vide, bord gris ;
  //   « cherche » demandé maintenant (la question du bas) : la case vide,
  //               bord bleu, qui recopie ce que l'élève tape (`dc-miroir`) ;
  //   « trouve »  trouvé : en vert ;
  //   « donne »   donné après deux fautes, ou le dessin révélé : écrit, sans vert.
  //   o : {question, masque, trouves (les morceaux trouvés), cherche (le
  //        morceau en cours, ou "tout"), fini, donnes (morceaux donnés)}
  const QUESTION = Object.freeze({bleu: "#0755b8", fond: "#e8f0fc", vert: "#147447", fondVert: "#e5f7eb", gris: "#9fb6c6", encre: "#143451"});
  function etatQuestion(o, i) {
    if (!o.masque) return {etat: "donne"};
    const donne = Array.isArray(o.donnes) && o.donnes.includes(i);
    if (i === "tout") return {etat: o.fini ? "trouve" : o.cherche === "tout" ? "cherche" : "vide"};
    if (Array.isArray(o.trouves) && o.trouves.includes(i)) return {etat: donne ? "donne" : "trouve"};
    return {etat: o.cherche === i ? "cherche" : "vide"};
  }
  // La case d'un calcul du dessin, centrée sur (cx, cy). Sa largeur ne dit
  // pas le nombre de chiffres (au moins trois).
  function boiteQuestion(cx, cy, valeur, etat, taille = 21) {
    const texte = nombre(valeur);
    const w = Math.max(texte.length, 3) * (taille * 0.62) + 22;
    const [fond, bord, encre, epais] = etat === "cherche" ? ["#fff", QUESTION.bleu, QUESTION.encre, 3]
      : etat === "trouve" ? [QUESTION.fondVert, QUESTION.vert, QUESTION.vert, 2.5]
        : etat === "donne" ? ["#fff", QUESTION.encre, QUESTION.encre, 2] : ["#fff", QUESTION.gris, QUESTION.encre, 1.5];
    const ecrit = etat === "trouve" || etat === "donne" ? texte : "";
    const classe = etat === "cherche" ? ` class="dc-miroir" data-case="seul" data-vide=""` : "";
    return `<rect x="${cx - w / 2}" y="${cy - 16}" width="${w}" height="32" rx="8" fill="${fond}" stroke="${bord}" stroke-width="${epais}"/>`
      + `<text${classe} x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="${taille}" font-weight="700" fill="${encre}">${ecrit}</text>`;
  }
  // « 36 × 3 = □ » : le calcul puis sa case, centrés ensemble sur cx.
  function egaliteQuestion(cx, cy, gauche, valeur, etat, taille = 20) {
    // (Sans calcul à gauche : la case seule, centrée.)
    const bw = Math.max(nombre(valeur).length, 3) * (taille * 0.62) + 22;
    if (!gauche) return boiteQuestion(cx, cy, valeur, etat, taille);
    const texte = `${gauche} =`;
    const tw = texte.length * taille * 0.56;
    const debut = cx - (tw + 8 + bw) / 2;
    const encre = etat === "cherche" ? QUESTION.bleu : QUESTION.encre;
    return `<text x="${debut + tw}" y="${cy + 7}" text-anchor="end" font-size="${taille}" font-weight="${etat === "cherche" ? 800 : 700}" fill="${encre}">${texte}</text>`
      + boiteQuestion(debut + tw + 8 + bw / 2, cy, valeur, etat, taille);
  }
  // L'accolade sous [x1, x2], et dessous « 36 × 3 = □ ».
  function accoladeQuestion(x1, x2, y, gauche, valeur, etat) {
    const mx = (x1 + x2) / 2;
    return `<path d="M${x1} ${y} Q${x1} ${y + 9} ${x1 + 10} ${y + 9} L${mx - 8} ${y + 9} Q${mx} ${y + 9} ${mx} ${y + 17} Q${mx} ${y + 9} ${mx + 8} ${y + 9} L${x2 - 10} ${y + 9} Q${x2} ${y + 9} ${x2} ${y}" fill="none" stroke="${QUESTION.encre}" stroke-width="2.5"/>`
      + egaliteQuestion(mx, y + 36, gauche, valeur, etat);
  }

  // ------------------------------------------ le rectangle découpé (M8, lot 3)

  // 13 × 7 = 10 × 7 + 3 × 7 : un rectangle de 13 de long et 7 de haut,
  // coupé en 10 | 3. Quadrillé (`quadrille`) au niveau 1, où les carreaux
  // se comptent ; un simple rectangle ensuite (23 × 7, 6 × 47).
  //   o : {a (la hauteur, le facteur qu'on garde), b (la longueur), morceaux
  //        (b découpé : [10, 3]), quadrille, masque, trouves (J'écris : les
  //        morceaux dont l'élève a écrit le produit), fini}
  // Chaque morceau dit son calcul (« 10 × 7 ») et, en dessous, son produit
  // (« ? » tant qu'il est cherché). L'accolade sous le rectangle, c'est le
  // produit entier.
  // Lisible au téléphone (01/11) : le rectangle prend toute la largeur ;
  // quadrillé, ses carreaux s'aplatissent un peu plutôt que de le rétrécir.
  const RECTANGLE = Object.freeze({largeur: 560, gauche: 58, droite: 540, haut: 46, hauteurMax: 124, hauteurSimple: 112, mini: 118, dehors: 100});
  function rectangle(o) {
    const {largeur: W, gauche, droite, haut} = RECTANGLE;
    const L = droite - gauche;
    const morceaux = o.morceaux && o.morceaux.length ? o.morceaux : [o.b];
    let largeurs;
    let hauteur;
    let x0 = gauche;
    let carreauHaut = 0;
    // Quadrillé, un petit morceau (11 = 10 + 1, 12 = 10 + 2) est trop étroit
    // pour son calcul : le rectangle laisse la place à droite, et le calcul
    // du petit morceau s'écrit dehors, juste à côté.
    let dehors = false;
    if (o.quadrille) {
      dehors = morceaux.length > 1 && morceaux[morceaux.length - 1] * L / o.b < RECTANGLE.dehors;
      const carreau = (dehors ? L - RECTANGLE.dehors : L) / o.b;
      largeurs = morceaux.map(m => m * carreau);
      carreauHaut = Math.min(carreau, RECTANGLE.hauteurMax / o.a);
      hauteur = o.a * carreauHaut;
    } else {
      largeurs = largeursDe(morceaux, L, RECTANGLE.mini);
      hauteur = RECTANGLE.hauteurSimple;
    }
    const total = largeurs.reduce((s, w) => s + w, 0);
    const H = haut + hauteur + 70;
    const cache = Boolean(o.masque);
    const ecrit = cache && Array.isArray(o.trouves);
    const vu = i => !cache || (ecrit && o.trouves.includes(i));
    const finiVu = !cache || (ecrit && Boolean(o.fini));
    // Lot « cinq aides » (audit A du 28/11, rang 4) : l'aide du nombre
    // manquant (« 11 × 13 = 10 × 13 + □ × 13 », M8-3). Le même rectangle ;
    // la largeur du petit morceau est « ? », les produits ne se calculent
    // pas ; l'accolade du bas dit le tout, « 11 × 13 ».
    const trou = cache && Boolean(o.trou);
    const dernier = morceaux.length - 1;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireRectangle(o)}">`;
    // La hauteur, à gauche.
    s += `<line x1="${x0 - 16}" y1="${haut}" x2="${x0 - 16}" y2="${haut + hauteur}" stroke="#143451" stroke-width="2"/>`
      + `<line x1="${x0 - 22}" y1="${haut}" x2="${x0 - 10}" y2="${haut}" stroke="#143451" stroke-width="2"/>`
      + `<line x1="${x0 - 22}" y1="${haut + hauteur}" x2="${x0 - 10}" y2="${haut + hauteur}" stroke="#143451" stroke-width="2"/>`
      + `<text x="${x0 - 30}" y="${haut + hauteur / 2 + 7}" text-anchor="end" font-size="19" font-weight="700" fill="#143451">${nombre(o.a)}</text>`;
    let x = x0;
    morceaux.forEach((m, i) => {
      const w = largeurs[i];
      const etat = !cache ? "" : vu(i) ? "trouve" : "cherche";
      const fond = (o.question ? etatQuestion(o, i).etat === "trouve" : etat === "trouve") ? "#e5f7eb" : "#fff";
      s += `<rect x="${x}" y="${haut}" width="${w}" height="${hauteur}" fill="${fond}"/>`;
      if (o.quadrille) {
        const c = w / m;
        for (let k = 1; k < m; k += 1) s += `<line x1="${x + k * c}" y1="${haut}" x2="${x + k * c}" y2="${haut + hauteur}" stroke="#9fb6c6" stroke-width="1"/>`;
        for (let k = 1; k < o.a; k += 1) s += `<line x1="${x}" y1="${haut + k * carreauHaut}" x2="${x + w}" y2="${haut + k * carreauHaut}" stroke="#9fb6c6" stroke-width="1"/>`;
      }
      s += `<rect x="${x}" y="${haut}" width="${w}" height="${hauteur}" fill="none" stroke="#143451" stroke-width="3"/>`;
      if (trou && i === dernier) s += accoladeHaut(x + 3, x + w - 3, haut - 3, "") + pastille(x + w / 2, haut - 28, "?", "cherche", 18);
      else s += accoladeHaut(x + 3, x + w - 3, haut - 3, nombre(m));
      // Le calcul du morceau, et son produit dessous, sur une étiquette
      // blanche (lisible par-dessus le quadrillage).
      const aCote = dehors && i === morceaux.length - 1;
      const cx = aCote ? x + w + RECTANGLE.dehors / 2 + 6 : x + w / 2;
      const cy = haut + hauteur / 2;
      if (aCote) s += `<line x1="${x + w / 2}" y1="${cy}" x2="${cx - 36}" y2="${cy}" stroke="#9fb6c6" stroke-width="2" stroke-dasharray="4 3"/>`;
      // (Lot A « la distributivité, question en bas » : `question` — le
      // morceau en cours en bleu, sa case vide recopie ce qui est tapé ; la
      // même écriture qu'en bas, « 3 × 30 » quand le calcul est « 3 × 36 ».)
      if (o.question) {
        const q = etatQuestion(o, i);
        if (q.etat === "cherche") s += `<rect x="${x + 1.5}" y="${haut + 1.5}" width="${w - 3}" height="${hauteur - 3}" fill="${QUESTION.fond}" fill-opacity="${o.quadrille ? 0.75 : 1}"/>`;
        const texteQ = o.gauche ? `${nombre(o.a)} × ${nombre(m)}` : `${nombre(m)} × ${nombre(o.a)}`;
        const lwQ = Math.max(texteQ.length * 12 + 14, 50);
        s += `<rect x="${cx - lwQ / 2}" y="${cy - 34}" width="${lwQ}" height="30" rx="8" fill="#fff" stroke="${q.etat === "cherche" ? QUESTION.bleu : "#9fb6c6"}" stroke-width="${q.etat === "cherche" ? 2.5 : 1.5}"/>`
          + `<text x="${cx}" y="${cy - 12}" text-anchor="middle" font-size="20" font-weight="${q.etat === "cherche" ? 800 : 400}" fill="${q.etat === "cherche" ? QUESTION.bleu : "#143451"}">${texteQ}</text>`
          + boiteQuestion(cx, cy + 18, m * o.a, q.etat);
        x += w;
        return;
      }
      const calcul = `${trou && i === dernier ? "?" : nombre(m)} × ${nombre(o.a)}`;
      const produit = vu(i) ? nombre(m * o.a) : "?";
      const lw = Math.max(calcul.length * 12 + 14, 50);
      const dy = trou ? 17 : 0;
      s += `<rect x="${cx - lw / 2}" y="${cy - 34 + dy}" width="${lw}" height="30" rx="8" fill="#fff" stroke="#9fb6c6" stroke-width="1.5"/>`
        + `<text x="${cx}" y="${cy - 12 + dy}" text-anchor="middle" font-size="20" fill="#143451">${calcul}</text>`;
      if (trou) { x += w; return; }
      const pw = Math.max(produit.length * 13 + 22, 46);
      const style = etat === "trouve" ? ["#e5f7eb", "#147447", "#147447", 2.5] : etat === "cherche" ? ["#fff", "#0755b8", "#0755b8", 3] : ["#fff", "#143451", "#143451", 2];
      s += `<rect x="${cx - pw / 2}" y="${cy + 2}" width="${pw}" height="32" rx="8" fill="${style[0]}" stroke="${style[1]}" stroke-width="${style[3]}"/>`
        + `<text x="${cx}" y="${cy + 25}" text-anchor="middle" font-size="21" font-weight="700" fill="${style[2]}">${produit}</text>`;
      x += w;
    });
    // Le trait de coupe, épais.
    x = x0;
    largeurs.slice(0, -1).forEach(w => {
      x += w;
      s += `<line x1="${x}" y1="${haut - 6}" x2="${x}" y2="${haut + hauteur + 6}" stroke="#143451" stroke-width="5"/>`;
    });
    if (o.question) {
      const tout = o.gauche ? `${nombre(o.a)} × ${nombre(o.b)}` : `${nombre(o.b)} × ${nombre(o.a)}`;
      return s + accoladeQuestion(x0 + 2, x0 + total - 2, haut + hauteur + 4, tout, o.a * o.b, etatQuestion(o, "tout").etat) + "</svg>";
    }
    s += trou ? accolade(x0 + 2, x0 + total - 2, haut + hauteur + 4, `${nombre(o.b)} × ${nombre(o.a)}`, false)
      : accolade(x0 + 2, x0 + total - 2, haut + hauteur + 4, finiVu ? nombre(o.a * o.b) : "?", !finiVu, ecrit && finiVu);
    return s + "</svg>";
  }

  function decrireRectangle(o) {
    const morceaux = o.morceaux && o.morceaux.length ? o.morceaux : [o.b];
    if (o.masque && o.trou) {
      const connus = morceaux.slice(0, -1).map(nombre).join(" et ");
      return `Rectangle de ${nombre(o.b)} sur ${nombre(o.a)} : ${nombre(o.b)} × ${nombre(o.a)}. Coupé en ${connus} et un morceau à trouver : ${connus} × ${nombre(o.a)}, et ? × ${nombre(o.a)}. ${nombre(o.b)}, c’est ${connus} et combien ?`;
    }
    const parts = morceaux.map((m, i) => {
      const vu = !o.masque || (Array.isArray(o.trouves) && o.trouves.includes(i));
      return `${nombre(m)} × ${nombre(o.a)} : ${vu ? nombre(m * o.a) : "un nombre à trouver"}`;
    });
    const fin = !o.masque || (Array.isArray(o.trouves) && o.fini) ? nombre(o.a * o.b) : "un nombre à trouver";
    return `Rectangle de ${nombre(o.b)} sur ${nombre(o.a)}, coupé en ${morceaux.map(nombre).join(" et ")}. ${parts.join(". ")}. En tout : ${fin}.`;
  }

  // -------------------------------------------- les parts égales (M5, lot 3)

  // 100 = 4 × 25, 60 = 4 × 15 : la barre du nombre repère (accolade au-
  // dessus), coupée en parts égales. Ce qu'on cherche :
  //   « part »   : chaque part est vide (60 = 4 × ?, 60 ÷ 4) ;
  //   « nombre » : les parts sont écrites, l'accolade du bas couvre `pris`
  //                parts (3 × 25 : 3 parts sur les 4 de 100) et dit « ? » ;
  //   « parts »  : les parts sont écrites, on cherche combien il y en a
  //                (100 ÷ 25) : l'accolade du bas dit « ? parts ».
  //   o : {total, parts, cherche, pris, masque, trouves (J'écris : les
  //        parts déjà écrites, ou true), fini}
  function partsEgales(o) {
    const {largeur: W, gauche, droite} = BARRES;
    const L = droite - gauche;
    const y1 = BARRES.haut;
    const part = o.total / o.parts;
    const cache = Boolean(o.masque);
    const ecrit = cache && o.trouves !== undefined;
    const finiVu = !cache || (ecrit && Boolean(o.fini));
    const H = y1 + BARRES.rang + 62;
    const pris = o.cherche === "nombre" ? o.pris : o.parts;
    // Au-delà de la barre du repère (6 × 25 = 150) : la barre de 100 se
    // prolonge de parts « en plus », en pointillés.
    const casesTotal = Math.max(o.parts, pris);
    const w = L / casesTotal * (casesTotal > o.parts ? 1 : 1);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrirePartsEgales(o)}">`;
    // (4 × 25 : le tout est la réponse, il ne s'écrit qu'une fois trouvé.)
    if (finiVu || o.cherche !== "nombre" || pris !== o.parts) s += accoladeHaut(gauche + 2, gauche + o.parts * w - 2, y1 - 3, nombre(o.total));
    const partVue = !cache || o.cherche !== "part" || (ecrit && (o.trouves === true || finiVu));
    const etat = cache && o.cherche === "part" ? (partVue ? "trouve" : "cherche") : "";
    // (`premiere` : une seule part posée, le reste de la barre à remplir.)
    if (o.premiere) return `${s}${casesSvg(gauche, y1, [w, L - w], [nombre(part), ""], ["", ""])}</svg>`;
    s += casesSvg(gauche, y1, Array(o.parts).fill(w), Array(o.parts).fill(partVue ? nombre(part) : ""), Array(o.parts).fill(etat));
    for (let k = o.parts; k < casesTotal; k += 1) {
      s += `<rect x="${gauche + k * w}" y="${y1}" width="${w}" height="${BARRES.rang}" fill="#fff" stroke="#143451" stroke-width="2.5" stroke-dasharray="7 5"/>`
        + `<text x="${gauche + k * w + w / 2}" y="${y1 + 30}" text-anchor="middle" font-size="19" fill="#143451">${nombre(part)}</text>`;
    }
    if (o.cherche === "part") {
      s += accolade(gauche + 2, gauche + w - 2, y1 + BARRES.rang + 4, partVue ? nombre(part) : "?", !partVue, ecrit && partVue);
    } else if (o.cherche === "parts") {
      s += accolade(gauche + 2, gauche + o.parts * w - 2, y1 + BARRES.rang + 4, finiVu ? `${o.parts} parts` : "? parts", !finiVu, ecrit && finiVu);
    } else {
      s += accolade(gauche + 2, gauche + pris * w - 2, y1 + BARRES.rang + 4, finiVu ? nombre(pris * part) : "?", !finiVu, ecrit && finiVu);
    }
    return s + "</svg>";
  }

  function decrirePartsEgales(o) {
    const part = o.total / o.parts;
    const vu = !o.masque || (o.trouves !== undefined && o.fini);
    if (o.cherche === "part") return `Schéma : la barre de ${nombre(o.total)}, coupée en ${o.parts} parts égales. Une part : ${vu ? nombre(part) : "un nombre à trouver"}.`;
    if (o.cherche === "parts") return `Schéma : la barre de ${nombre(o.total)}, coupée en parts de ${nombre(part)}. Combien de parts : ${vu ? o.parts : "un nombre à trouver"}.`;
    return `Schéma : ${vu || o.pris !== o.parts ? `la barre de ${nombre(o.total)}, coupée` : "une barre coupée"} en ${o.parts} parts de ${nombre(part)}. ${o.pris} parts : ${vu ? nombre(o.pris * part) : "un nombre à trouver"}.`;
  }

  // ------------------------------------------ la bande de la table (M4, lot 3)

  // La bande de Défi tables : les 11 multiples de la table (0, 7, 14 … 70),
  // les rangs au-dessus (0×7 … 10×7, n × table, collé, comme Défi tables —
  // lot 2b, 12/11/2026 ; avant : « × 0 … × 10 », qui se lit à l'envers),
  // les sauts « + 7 » dessous.
  //   o : {table, cherche : le rang dont le multiple est cherché (7 × 8 :
  //        8), ou `rang` : le rang cherché d'un multiple montré (56 ÷ 7,
  //        7 × ? = 56 : rang 8, écrit « × ? »), masque, fini}
  const BANDE = Object.freeze({largeur: 560, gauche: 10, droite: 550, haut: 38, rang: 48});
  // Lot 2b (12/11/2026, demande de Gwenaël) : chaque saut « + 7 » finit par
  // une petite pointe — on avance de gauche à droite.
  let compteurBandes = 0;
  const pointeBande = (id, taille) => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="${taille}" markerHeight="${taille}" orient="auto"><path d="M0 0L10 5L0 10z" fill="#7d93a6"/></marker></defs>`;
  // Relecture 2b (11/11/2026, remarque 50) : au téléphone (`deuxLignes`),
  // la bande se range sur deux lignes (× 0 à × 5, × 6 à × 10) : des cases
  // deux fois plus larges, des nombres deux fois plus grands (avant : des
  // chiffres d'environ 6 px, et de la place libre dessous).
  // Lot « la bande à trous » (09/12/2026, planche JT-4) : `trous` — seules
  // les cases `ecrites` (0, ou la bande de 0), les `reperes` (5 ×, 10 ×, en
  // bleu) et les `trouvees` (remplies par l'élève, en vert) portent leur
  // nombre ; la case `cherche` est bleue (« ? ») ; les autres, un tiret
  // gris. Les sauts se dessinent entre deux cases écrites, et `saut` (celui
  // à faire) en bleu. `fini` : la case cherchée est trouvée (en vert).
  function etatTrou(o, k) {
    if (k === o.cherche) return o.fini ? "trouve" : "cherche";
    if ((o.trouvees || []).includes(k)) return "trouve";
    if ((o.reperes || []).includes(k)) return "repere";
    if ((o.ecrites || []).includes(k)) return "ecrite";
    return "vide";
  }
  const TROU_FOND = {trouve: "#e5f7eb", repere: "#eaf2ff", cherche: "#f2f7ff", vide: "#f6f8fa", ecrite: "#fff"};
  const TROU_BORD = {trouve: "#147447", repere: "#0755b8", cherche: "#0755b8", vide: "#b8c6d3", ecrite: "#143451"};
  const TROU_ENCRE = {trouve: "#147447", repere: "#0755b8", cherche: "#0755b8", vide: "#8a9bab", ecrite: "#143451"};
  // Une case de la bande à trous : {etat, texte, fond, bord, encre, epais}.
  function caseTrou(o, k) {
    const etat = etatTrou(o, k);
    // (Lot « les derniers ? », 23/12 : la case cherchée est vide.)
    const texte = etat === "vide" ? "—" : etat === "cherche" ? "" : nombre(k * o.table);
    return {etat, texte, fond: TROU_FOND[etat], bord: TROU_BORD[etat], encre: TROU_ENCRE[etat], epais: etat !== "vide" && etat !== "ecrite"};
  }
  // Le saut de k à k + 1 : « fait » (deux cases écrites), « suivant » (à
  // faire, en bleu) ou rien.
  function sautTrou(o, k) {
    if (o.saut === k && !o.fini) return "suivant";
    const vu = j => !["vide", "cherche"].includes(etatTrou(o, j));
    return vu(k) && vu(k + 1) ? "fait" : null;
  }

  function bandeTable(o) {
    if (o.deuxLignes) return bandeDeuxLignes(o);
    if (o.trous) return bandeTrous(o);
    const {largeur: W, gauche, droite, haut, rang: R} = BANDE;
    const w = (droite - gauche) / 11;
    const H = haut + R + 44;
    const cache = Boolean(o.masque);
    const vu = !cache || Boolean(o.fini);
    compteurBandes += 1;
    const id = `dc-bt-${compteurBandes}`;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireBandeTable(o)}">${pointeBande(id, 9)}`;
    for (let k = 0; k <= 10; k += 1) {
      const x = gauche + k * w;
      const cx = x + w / 2;
      const estCherche = o.cherche === k;
      const estRang = o.rang === k;
      // L'aide (`masque`) : « ? » en bleu ; trouvé (J'écris, `fini`) : en
      // vert ; la réponse montrée (sans masque) : en bleu, comme un repère.
      const etatCase = estCherche ? (cache ? (vu ? "trouve" : "cherche") : "repere") : estRang ? "repere" : "";
      const fond = etatCase === "trouve" ? "#e5f7eb" : etatCase === "repere" ? "#eaf2ff" : "#fff";
      const bord = etatCase === "trouve" ? "#147447" : etatCase === "cherche" || etatCase === "repere" ? "#0755b8" : "#143451";
      const rangTexte = estRang && cache && !vu ? `□×${o.table}` : `${k}×${o.table}`; // (lot « les derniers ? »)
      const rangCouleur = estRang ? (cache && vu ? "#147447" : "#0755b8") : "#5b7286";
      s += `<text x="${cx}" y="${haut - 10}" text-anchor="middle" font-size="${estRang ? 15 : 14}"${estRang ? ' font-weight="700"' : ""} fill="${rangCouleur}">${rangTexte}</text>`;
      s += `<rect${estCherche && cache && !vu ? ' data-cherche=""' : ""} x="${x}" y="${haut}" width="${w}" height="${R}" fill="${fond}" stroke="${bord}" stroke-width="${etatCase ? 3 : 2}"/>`;
      const texte = estCherche && cache && !vu ? "" : nombre(k * o.table); // (lot « les derniers ? » : case vide)
      s += `<text${estCherche && cache && !vu && o.remplir ? ' class="dc-miroir" data-case="seul" data-vide=""' : ""} x="${cx}" y="${haut + 30}" text-anchor="middle" font-size="${texte.length > 2 ? 17 : 20}"${etatCase ? ' font-weight="700"' : ""} fill="${etatCase === "trouve" ? "#147447" : etatCase === "cherche" ? "#0755b8" : "#143451"}">${texte}</text>`;
      if (k < 10) {
        const xa = cx + 4;
        const xb = cx + w - 4;
        s += `<path d="M${xa} ${haut + R + 4} Q${(xa + xb) / 2} ${haut + R + 20} ${xb} ${haut + R + 4}" fill="none" stroke="#7d93a6" stroke-width="1.6" marker-end="url(#${id})"/>`;
        if (k % 2 === 0) s += `<text x="${(xa + xb) / 2}" y="${haut + R + 36}" text-anchor="middle" font-size="14" fill="#5b7286">+ ${o.table}</text>`;
      }
    }
    return s + "</svg>";
  }

  // La bande à trous sur une ligne (ordinateur, tablette).
  function bandeTrous(o) {
    const {largeur: W, gauche, droite, haut, rang: R} = BANDE;
    const w = (droite - gauche) / 11;
    const H = haut + R + 44;
    compteurBandes += 1;
    const id = `dc-bt-${compteurBandes}`;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireBandeTable(o)}">${pointeBande(id, 9)}${pointeBleue(id, 11)}`;
    for (let k = 0; k <= 10; k += 1) {
      const x = gauche + k * w;
      const cx = x + w / 2;
      const c = caseTrou(o, k);
      const ici = c.etat === "cherche";
      s += `<text x="${cx}" y="${haut - 10}" text-anchor="middle" font-size="${ici ? 15 : 14}"${ici ? ' font-weight="700"' : ""} fill="${ici ? "#0755b8" : "#5b7286"}">${k}×${o.table}</text>`;
      s += `<rect${ici ? ' data-cherche=""' : ""} x="${x}" y="${haut}" width="${w}" height="${R}" fill="${c.fond}" stroke="${c.bord}" stroke-width="${ici ? 3.5 : c.epais ? 3 : 2}"/>`;
      // (En J'écris, la case de la ligne — `o.remplir` — écrit ce que l'élève tape.)
      s += `<text${ici && o.remplir ? ' class="dc-miroir" data-case="seul" data-vide=""' : ""} x="${cx}" y="${haut + 30}" text-anchor="middle" font-size="${c.texte.length > 2 ? 17 : 20}" font-weight="700" fill="${c.encre}">${c.texte}</text>`;
      const saut = k < 10 ? sautTrou(o, k) : null;
      if (saut) {
        const xa = cx + 4;
        const xb = cx + w - 4;
        const bleu = saut === "suivant";
        s += `<path d="M${xa} ${haut + R + 4} Q${(xa + xb) / 2} ${haut + R + 20} ${xb} ${haut + R + 4}" fill="none" stroke="${bleu ? "#0755b8" : "#7d93a6"}" stroke-width="${bleu ? 2.6 : 1.6}" marker-end="url(#${bleu ? `${id}-b` : id})"/>`;
        s += `<text x="${(xa + xb) / 2}" y="${haut + R + 36}" text-anchor="middle" font-size="${bleu ? 15 : 13}"${bleu ? ' font-weight="800"' : ""} fill="${bleu ? "#0755b8" : "#5b7286"}">+${o.table}</text>`;
      }
    }
    return s + "</svg>";
  }
  const pointeBleue = (id, taille) => `<defs><marker id="${id}-b" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="${taille}" markerHeight="${taille}" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0755b8"/></marker></defs>`;

  function bandeDeuxLignes(o) {
    if (o.trous) return bandeTrousDeuxLignes(o);
    const W = BANDE.largeur;
    const parLigne = 6;
    const w = (W - 20) / parLigne;
    const haut = 30;
    const R = 62;
    const ligneH = haut + R + 48;
    const cache = Boolean(o.masque);
    const vu = !cache || Boolean(o.fini);
    compteurBandes += 1;
    const id = `dc-bt-${compteurBandes}`;
    let s = `<svg viewBox="0 0 ${W} ${ligneH * 2 + 4}" role="img" aria-label="${decrireBandeTable(o)}">${pointeBande(id, 12)}`;
    for (let k = 0; k <= 10; k += 1) {
      const ligne = k < parLigne ? 0 : 1;
      const rangDansLigne = k - ligne * parLigne;
      const y0 = ligne * (ligneH + 4);
      const x = 10 + rangDansLigne * w;
      const cx = x + w / 2;
      const estCherche = o.cherche === k;
      const estRang = o.rang === k;
      const etatCase = estCherche ? (cache ? (vu ? "trouve" : "cherche") : "repere") : estRang ? "repere" : "";
      const fond = etatCase === "trouve" ? "#e5f7eb" : etatCase === "repere" ? "#eaf2ff" : "#fff";
      const bord = etatCase === "trouve" ? "#147447" : etatCase === "cherche" || etatCase === "repere" ? "#0755b8" : "#143451";
      const rangTexte = estRang && cache && !vu ? `□×${o.table}` : `${k}×${o.table}`; // (lot « les derniers ? »)
      const rangCouleur = estRang ? (cache && vu ? "#147447" : "#0755b8") : "#5b7286";
      s += `<text x="${cx}" y="${y0 + haut - 8}" text-anchor="middle" font-size="${estRang ? 24 : 22}"${estRang ? ' font-weight="700"' : ""} fill="${rangCouleur}">${rangTexte}</text>`;
      s += `<rect${estCherche && cache && !vu ? ' data-cherche=""' : ""} x="${x}" y="${y0 + haut}" width="${w}" height="${R}" fill="${fond}" stroke="${bord}" stroke-width="${etatCase ? 4 : 2.5}"/>`;
      const texte = estCherche && cache && !vu ? "" : nombre(k * o.table); // (lot « les derniers ? » : case vide)
      s += `<text${estCherche && cache && !vu && o.remplir ? ' class="dc-miroir" data-case="seul" data-vide=""' : ""} x="${cx}" y="${y0 + haut + 42}" text-anchor="middle" font-size="${texte.length > 2 ? 30 : 34}"${etatCase ? ' font-weight="700"' : ""} fill="${etatCase === "trouve" ? "#147447" : etatCase === "cherche" ? "#0755b8" : "#143451"}">${texte}</text>`;
      // Les sauts « + 7 » sous la ligne (le dernier de la 1re ligne mène à
      // la 2e : pas d'arc, la ligne suivante continue).
      if (k < 10 && rangDansLigne < parLigne - 1) {
        const xa = cx + 6;
        const xb = cx + w - 6;
        const yb = y0 + haut + R + 4;
        s += `<path d="M${xa} ${yb} Q${(xa + xb) / 2} ${yb + 22} ${xb} ${yb}" fill="none" stroke="#7d93a6" stroke-width="2" marker-end="url(#${id})"/>`
          + `<text x="${(xa + xb) / 2}" y="${yb + 38}" text-anchor="middle" font-size="19" fill="#5b7286">+ ${o.table}</text>`;
      }
    }
    return s + "</svg>";
  }

  // La bande à trous au téléphone, sur deux lignes (× 0 à × 5, × 6 à × 10).
  // Le saut de 5 × à 6 × change de ligne : sous la case 5 ×, une flèche
  // qui descend, « + 2 ».
  function bandeTrousDeuxLignes(o) {
    const W = BANDE.largeur;
    const parLigne = 6;
    const w = (W - 20) / parLigne;
    const haut = 30;
    const R = 62;
    const ligneH = haut + R + 48;
    compteurBandes += 1;
    const id = `dc-bt-${compteurBandes}`;
    let s = `<svg viewBox="0 0 ${W} ${ligneH * 2 + 4}" role="img" aria-label="${decrireBandeTable(o)}">${pointeBande(id, 12)}${pointeBleue(id, 14)}`;
    for (let k = 0; k <= 10; k += 1) {
      const ligne = k < parLigne ? 0 : 1;
      const rangDansLigne = k - ligne * parLigne;
      const y0 = ligne * (ligneH + 4);
      const x = 10 + rangDansLigne * w;
      const cx = x + w / 2;
      const c = caseTrou(o, k);
      const ici = c.etat === "cherche";
      s += `<text x="${cx}" y="${y0 + haut - 8}" text-anchor="middle" font-size="${ici ? 24 : 22}"${ici ? ' font-weight="700"' : ""} fill="${ici ? "#0755b8" : "#5b7286"}">${k}×${o.table}</text>`;
      s += `<rect${ici ? ' data-cherche=""' : ""} x="${x}" y="${y0 + haut}" width="${w}" height="${R}" fill="${c.fond}" stroke="${c.bord}" stroke-width="${ici ? 5 : c.epais ? 4 : 2.5}"/>`;
      s += `<text${ici && o.remplir ? ' class="dc-miroir" data-case="seul" data-vide=""' : ""} x="${cx}" y="${y0 + haut + 42}" text-anchor="middle" font-size="${c.texte.length > 2 ? 30 : 34}" font-weight="700" fill="${c.encre}">${c.texte}</text>`;
      const saut = k < 10 ? sautTrou(o, k) : null;
      if (!saut) continue;
      const bleu = saut === "suivant";
      const yb = y0 + haut + R + 4;
      const trait = `stroke="${bleu ? "#0755b8" : "#7d93a6"}" stroke-width="${bleu ? 3 : 2}" marker-end="url(#${bleu ? `${id}-b` : id})"`;
      const etiquette = (xt, yt) => `<text x="${xt}" y="${yt}" text-anchor="middle" font-size="${bleu ? 22 : 19}"${bleu ? ' font-weight="800"' : ""} fill="${bleu ? "#0755b8" : "#5b7286"}">+ ${o.table}</text>`;
      if (rangDansLigne < parLigne - 1) {
        const xa = cx + 6;
        const xb = cx + w - 6;
        s += `<path d="M${xa} ${yb} Q${(xa + xb) / 2} ${yb + 22} ${xb} ${yb}" fill="none" ${trait}/>` + etiquette((xa + xb) / 2, yb + 38);
      } else {
        // (De 5 × à 6 × : la flèche descend vers la ligne suivante.)
        // (L'étiquette sous la flèche : la 2e ligne n'a rien à droite.)
        s += `<path d="M${cx} ${yb} L${cx} ${yb + 30}" fill="none" ${trait}/>` + etiquette(cx, yb + 54);
      }
    }
    return s + "</svg>";
  }

  function decrireBandeTable(o) {
    if (o.trous) return `Bande de la table de ${o.table} à remplir : ${o.cherche} × ${o.table}, ${o.fini ? nombre(o.cherche * o.table) : "un nombre à trouver"}.`;
    const vu = !o.masque || Boolean(o.fini);
    if (Number.isInteger(o.rang)) return `Bande de la table de ${o.table} : ${nombre(o.rang * o.table)}, c’est ${o.table} fois ${vu ? o.rang : "un nombre à trouver"}.`;
    return `Bande de la table de ${o.table} : ${o.table} fois ${o.cherche}, ${vu ? nombre(o.cherche * o.table) : "un nombre à trouver"}.`;
  }

  // ------------------------------------- le rectangle de points (M4, lot 3)

  // Décision du 01/11 : pour une division (56 ÷ 7) et un nombre manquant
  // (6 × ? = 54), le rectangle de points montre le sens — « dans 56,
  // combien de fois 7 ? » : 56 points rangés par paquets de 7, un paquet
  // par colonne (entourée). En haut, « ? fois » (le nombre de paquets, ce
  // qu'on cherche) ; à gauche, les points d'un paquet ; un cadre autour de
  // tout, et « 56 points en tout » dessous. Dans « À retenir »
  // (`lignes`), les lignes en pointillés : 9 fois 6, c'est aussi 6 fois 9.
  // Le dessin est compact (au téléphone, J'écris lui laisse 21 % de la
  // hauteur) : sa largeur suit le nombre de paquets.
  //   o : {rangees (le nombre de paquets), parRangee (les points d'un
  //        paquet), masque (« ? fois »), fini (J'écris : trouvé, en vert),
  //        colonnes (À retenir : les lignes aussi)}
  const POINTS = Object.freeze({haut: 64, pas: 19, rayon: 7, gauche: 78, marge: 22});
  function rectanglePoints(o) {
    const {haut: y0, pas, rayon, gauche, marge} = POINTS;
    const largeur = o.rangees * pas;
    const hauteur = o.parRangee * pas;
    const W = Math.max(gauche + largeur + marge, 250);
    const x0 = gauche + (W - gauche - marge - largeur) / 2;
    const H = y0 + hauteur + 54;
    const cache = Boolean(o.masque);
    const vu = !cache || Boolean(o.fini);
    const xm = x0 + largeur / 2;
    const ym = y0 + hauteur / 2;
    const etiquette = (x, y, texte, etat) => {
      const w = Math.max(40, texte.length * 11.5 + 18);
      const [fond, bord, encre] = etat === "cherche" ? ["#fff", "#0755b8", "#0755b8"] : etat === "trouve" ? ["#e5f7eb", "#147447", "#147447"] : ["#fff", "#143451", "#143451"];
      return `<rect x="${x - w / 2}" y="${y - 15}" width="${w}" height="30" rx="8" fill="${fond}" stroke="${bord}" stroke-width="${etat ? 3 : 2}"/>`
        + `<text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="${encre}">${texte}</text>`;
    };
    let s = `<svg class="dc-points" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireRectanglePoints(o)}">`;
    // Un paquet par colonne, entouré.
    for (let i = 0; i < o.rangees; i += 1) s += `<rect x="${x0 + i * pas + 1}" y="${y0 - 2}" width="${pas - 2}" height="${hauteur + 4}" rx="9" fill="#eef4fb" stroke="#9fb6c6" stroke-width="1.3"/>`;
    if (o.colonnes) for (let j = 0; j < o.parRangee; j += 1) s += `<rect x="${x0 - 2}" y="${y0 + j * pas + 1}" width="${largeur + 4}" height="${pas - 2}" rx="9" fill="none" stroke="#b07d00" stroke-width="2" stroke-dasharray="4 3"/>`;
    for (let i = 0; i < o.rangees; i += 1) for (let j = 0; j < o.parRangee; j += 1)
      s += `<circle cx="${x0 + i * pas + pas / 2}" cy="${y0 + j * pas + pas / 2}" r="${rayon}" ${o.perles ? (j < 5 ? 'fill="#d64545" stroke="#a32c2c" stroke-width="1.6"' : 'fill="#f4f1ea" stroke="#8a8f96" stroke-width="1.6"') : 'fill="#143451"'}/>`;
    s += `<rect x="${x0 - 6}" y="${y0 - 6}" width="${largeur + 12}" height="${hauteur + 12}" rx="12" fill="none" stroke="#143451" stroke-width="2.5"/>`;
    // En haut : combien de paquets (« ? fois »).
    // (Lot « ⇄ Autre façon » : un produit, 5 × 3 — les paquets sont
    // donnés, c'est le nombre de points en tout qu'on cherche.)
    const produit = Boolean(o.produit);
    s += accoladeHaut(x0 + 2, x0 + largeur - 2, y0 - 9, "") + etiquette(xm, y0 - 40, vu || produit ? `${nombre(o.rangees)} fois` : "? fois", cache && !produit ? (vu ? "trouve" : "cherche") : "");
    // À gauche : les points d'un paquet.
    s += `<path d="M${x0 - 10} ${y0 + 1} Q${x0 - 18} ${y0 + 1} ${x0 - 18} ${y0 + 10} L${x0 - 18} ${ym - 7} Q${x0 - 18} ${ym} ${x0 - 25} ${ym} Q${x0 - 18} ${ym} ${x0 - 18} ${ym + 7} L${x0 - 18} ${y0 + hauteur - 10} Q${x0 - 18} ${y0 + hauteur - 1} ${x0 - 10} ${y0 + hauteur - 1}" fill="none" stroke="#143451" stroke-width="2"/>`;
    s += etiquette(x0 - 48, ym, nombre(o.parRangee), "");
    s += etiquette(W / 2, y0 + hauteur + 31, produit && !vu ? "? points en tout" : `${nombre(o.rangees * o.parRangee)} points en tout`, produit && cache ? (vu ? "trouve" : "cherche") : "");
    return s + "</svg>";
  }

  function decrireRectanglePoints(o) {
    const vu = !o.masque || Boolean(o.fini);
    if (o.produit) return `${nombre(o.rangees)} paquets de ${nombre(o.parRangee)} points : ${vu ? `${nombre(o.rangees * o.parRangee)} points en tout` : "combien de points en tout ? un nombre à trouver"}.`;
    return `${nombre(o.rangees * o.parRangee)} points en paquets de ${nombre(o.parRangee)} : ${vu ? `${nombre(o.rangees)} paquets` : "combien de paquets ? un nombre à trouver"}.`;
  }

  // ============================================ modules lot 4 (04/11/2026)
  // M7, M10, M12, C1, C3 : le palier 2, les entiers.

  // Une étiquette arrondie (le « ? » cherché en bleu, le trouvé en vert).
  // « 18 + 82 = ? » : le résultat à part, pour qu'il se remplisse tout seul.
  const resultatSeul = svg => svg.replace(/= \?<\/text>/, "= <tspan>?</tspan></text>");
  function pastille(x, y, texte, etat = "", taille = 19) {
    const w = Math.max(40, texte.replace(/<[^>]*>/g, "").length * (taille * 0.6) + 18);
    const [fond, bord, encre, epais] = etat === "cherche" ? ["#fff", "#0755b8", "#0755b8", 3]
      : etat === "trouve" ? ["#e5f7eb", "#147447", "#147447", 3] : ["#fff", "#143451", "#143451", 2];
    return `<rect x="${x - w / 2}" y="${y - 16}" width="${w}" height="32" rx="8" fill="${fond}" stroke="${bord}" stroke-width="${epais}"/>`
      + `<text x="${x}" y="${y + 7}" text-anchor="middle" font-size="${taille}" font-weight="700" fill="${encre}">${texte}</text>`;
  }

  // --------------------------------------------- dix fois le nombre (M7)

  // × 5, c'est × 10 puis la moitié : le nombre 10 fois (46 | 46 | … | 46),
  // l'accolade du haut « 46 × 10 = 460 », un trait épais au milieu, et
  // l'accolade sous la première moitié « 46 × 5 = ? ». × 50 : dix cases de
  // 240 (24 × 10), « 24 × 100 = 2 400 », puis « 24 × 50 = ? ».
  //   o : {n (le nombre), p (10 ou 100), masque, trouves (J'écris : le
  //        produit par p est écrit), fini}
  const DIX = Object.freeze({largeur: 540, gauche: 10, droite: 530, haut: 54});
  // Lot « les dernières aides » (B, 14/12/2026 ; planche 19, ligne 2,
  // validée par Gwenaël) : « Avec le dessin » se joue en deux questions,
  // en bas, en gros — « 16 × 10 = □ », puis « 16 × 5 = □ ». Dans le
  // dessin, la même écriture : le morceau en cours est en bleu (toute la
  // bande, puis sa moitié) ; sa case vide recopie ce que l'élève tape
  // (`dc-miroir`), puis passe au vert ; sous la moitié, « la moitié de
  // 160 ». Plus de « ? » : une case vide.
  //   o : {n, p, pas: true, trouves (0, 1, 2 : les questions faites),
  //        donne (la question donnée après deux fautes : sans vert),
  //        gauche (5 × 16 : la moitié s'écrit dans l'ordre du calcul)}
  function dixFoisPas(o) {
    const {largeur: W, gauche, droite, haut} = DIX;
    const L = droite - gauche;
    const w = L / 10;
    const R = BARRES.rang;
    const k = Math.max(0, Math.min(2, Number(o.trouves) || 0));
    const H = haut + R + 76;
    const caseTexte = nombre(o.n * o.p / 10);
    const taille = caseTexte.length > 4 ? 13 : caseTexte.length > 3 ? 15 : caseTexte.length > 2 ? 18 : 21;
    const dix = o.n * o.p;
    const moitie = o.n * o.p / 2;
    const fois = nombre(o.p / 2);
    const bleu = "#0755b8";
    const vert = "#147447";
    const encre = "#143451";
    // Une égalité et sa case : vide et bleue (on tape : `dc-miroir`),
    // vide et grise (pas encore), écrite en vert (trouvée) ou sans vert
    // (donnée).
    const egalite = (x, y, texte, valeur, etat) => {
      const seule = repete(o, texte);
      const tw = seule ? 0 : texte.length * 13 + 14;
      const cw = Math.max(60, nombre(valeur).length * 15 + 22);
      const x0 = x - (tw + cw) / 2;
      const [fond, bord, ink, ep] = etat === "cherche" ? ["#eef5ff", bleu, bleu, 3] : etat === "trouve" ? ["#e5f7eb", vert, vert, 3] : etat === "donne" ? ["#f4f7fb", "#5b7286", encre, 2.5] : ["#fff", "#9fb6c6", encre, 2];
      const couleurTexte = etat === "cherche" ? bleu : etat === "trouve" ? vert : encre;
      let t = `${seule ? "" : `<text x="${x0 + tw - 6}" y="${y + 8}" text-anchor="end" font-size="23" font-weight="800" fill="${couleurTexte}">${texte} =</text>`}`
        + `<rect x="${x0 + tw}" y="${y - 18}" width="${cw}" height="36" rx="8" fill="${fond}" stroke="${bord}" stroke-width="${ep}"/>`;
      const cx = x0 + tw + cw / 2;
      if (etat === "cherche") t += `<text class="dc-miroir" data-case="seul" data-vide="" x="${cx}" y="${y + 8}" text-anchor="middle" font-size="23" font-weight="800" fill="${bleu}"></text>`;
      else if (etat === "trouve" || etat === "donne") t += `<text x="${cx}" y="${y + 8}" text-anchor="middle" font-size="23" font-weight="800" fill="${ink}">${nombre(valeur)}</text>`;
      return {s: t, droite: x0 + tw + cw};
    };
    const etatDe = q => (k > q ? (o.donne === q || o.revele ? "donne" : "trouve") : k === q ? "cherche" : "");
    let s = `<svg class="dc-dix-pas" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireDixFoisPas(o)}">`;
    // En haut : « 16 × 10 = □ », sur toute la bande.
    s += accoladeHaut(gauche + 2, droite - 2, haut - 3, "").replace(/<text[^>]*><\/text>/, "");
    s += egalite(gauche + L / 2, haut - 30, `${nombre(o.n)} × ${nombre(o.p)}`, dix, etatDe(0)).s;
    for (let c = 0; c < 10; c += 1) {
      const x = gauche + c * w;
      // Le morceau en cours en bleu clair : toute la bande, puis sa moitié ;
      // tout trouvé, la moitié en vert clair.
      const fond = k === 0 ? "#eaf2ff" : c < 5 ? (k === 1 ? "#eaf2ff" : o.revele ? "#fff" : "#e5f7eb") : "#eef1f5";
      s += `<rect x="${x}" y="${haut}" width="${w}" height="${R}" fill="${fond}" stroke="${encre}" stroke-width="2"/>`
        + `<text x="${x + w / 2}" y="${haut + 30}" text-anchor="middle" font-size="${taille}" fill="${encre}">${caseTexte}</text>`;
    }
    s += `<line x1="${gauche + L / 2}" y1="${haut - 8}" x2="${gauche + L / 2}" y2="${haut + R + 8}" stroke="${encre}" stroke-width="5"/>`;
    // Sous la moitié : « 16 × 5 = □ », et « la moitié de 160 ».
    const x1 = gauche + 2;
    const x2 = gauche + L / 2 - 2;
    const ya = haut + R + 4;
    const mx = (x1 + x2) / 2;
    s += `<path d="M${x1} ${ya} Q${x1} ${ya + 9} ${x1 + 10} ${ya + 9} L${mx - 8} ${ya + 9} Q${mx} ${ya + 9} ${mx} ${ya + 17} Q${mx} ${ya + 9} ${mx + 8} ${ya + 9} L${x2 - 10} ${ya + 9} Q${x2} ${ya + 9} ${x2} ${ya}" fill="none" stroke="${encre}" stroke-width="2.5"/>`;
    const bas = egalite(mx, ya + 36, o.gauche ? `${fois} × ${nombre(o.n)}` : `${nombre(o.n)} × ${fois}`, moitie, etatDe(1));
    s += bas.s;
    if (k >= 1) s += `<text x="${bas.droite + 12}" y="${ya + 43}" font-size="19" font-weight="800" fill="${k === 1 ? bleu : o.revele ? encre : vert}">la moitié de ${nombre(dix)}</text>`;
    return s + "</svg>";
  }
  function decrireDixFoisPas(o) {
    const k = Number(o.trouves) || 0;
    return `Schéma : ${nombre(o.n * o.p / 10)}, dix fois : ${nombre(o.n)} × ${nombre(o.p)} = ${k >= 1 ? nombre(o.n * o.p) : "un nombre à trouver"}. La moitié, cinq cases : ${k >= 2 ? nombre(o.n * o.p / 2) : "un nombre à trouver"}.`;
  }
  function dixFois(o) {
    if (o.pas) return dixFoisPas(o);
    const {largeur: W, gauche, droite, haut} = DIX;
    const L = droite - gauche;
    const w = L / 10;
    const R = BARRES.rang;
    const cache = Boolean(o.masque);
    const ecrit = cache && o.trouves !== undefined;
    const toutVu = !cache || (ecrit && Boolean(o.trouves));
    const finiVu = !cache || (ecrit && Boolean(o.fini));
    const H = haut + R + 62;
    const caseTexte = nombre(o.n * o.p / 10);
    const taille = caseTexte.length > 3 ? 15 : caseTexte.length > 2 ? 18 : 21;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireDixFois(o)}">`;
    const total = `${nombre(o.n)} × ${nombre(o.p)} = ${toutVu ? nombre(o.n * o.p) : "?"}`;
    s += accoladeHaut(gauche + 2, droite - 2, haut - 3, "").replace(/<text[^>]*><\/text>/, "");
    s += `<text x="${gauche + L / 2}" y="${haut - 22}" text-anchor="middle" font-size="21" font-weight="700" fill="${cache && !toutVu ? "#0755b8" : ecrit && toutVu ? "#147447" : "#143451"}">${total}</text>`;
    for (let k = 0; k < 10; k += 1) {
      const x = gauche + k * w;
      s += `<rect x="${x}" y="${haut}" width="${w}" height="${R}" fill="${k < 5 ? "#fff" : "#eef1f5"}" stroke="#143451" stroke-width="2"/>`
        + `<text x="${x + w / 2}" y="${haut + 30}" text-anchor="middle" font-size="${taille}" fill="#143451">${caseTexte}</text>`;
    }
    s += `<line x1="${gauche + L / 2}" y1="${haut - 8}" x2="${gauche + L / 2}" y2="${haut + R + 8}" stroke="#143451" stroke-width="5"/>`;
    const moitie = `${nombre(o.n)} × ${nombre(o.p / 2)} = ${finiVu ? nombre(o.n * o.p / 2) : "?"}`;
    s += accolade(gauche + 2, gauche + L / 2 - 2, haut + R + 4, moitie, !finiVu, ecrit && finiVu);
    return s + "</svg>";
  }
  function decrireDixFois(o) {
    const vu = !o.masque || Boolean(o.fini);
    return `Schéma : ${nombre(o.n * o.p / 10)}, dix fois : ${nombre(o.n)} × ${nombre(o.p)}. La moitié, cinq cases : ${vu ? nombre(o.n * o.p / 2) : "un nombre à trouver"}.`;
  }

  // ------------------------------------------ les facteurs regroupés (M10)

  // 5 × 43 × 2 : les facteurs en étiquettes, un arc relie ceux qui font 10
  // (« 5 × 2 = 10 ») ; dessous, le produit rangé (43 × 10) et l'accolade.
  //   o : {avant (le calcul écrit d'abord, s'il a fallu couper un nombre :
  //        « 16 × 25 »), facteurs, paire [i, j], groupe (10, 100), reste
  //        (le facteur qui reste), groupeDevant (23 × 20 : « 46 × 10 »,
  //        le groupe d'abord), groupeConnu (false : 23 × 2 reste « ? » dans
  //        l'aide), masque, trouves, fini}
  const FACTEURS = Object.freeze({largeur: 420, tuile: 70, signe: 32});
  function facteursRegroupes(o) {
    const {tuile, signe} = FACTEURS;
    const cache = Boolean(o.masque);
    const ecrit = cache && o.trouves !== undefined;
    // Dans l'aide, le groupe connu (5 × 2 = 10, 4 × 25 = 100) est écrit :
    // c'est lui qu'on montre ; un groupe à calculer (23 × 2) reste « ? ».
    const groupeVu = !cache || (ecrit ? Boolean(o.trouves) : o.groupeConnu !== false);
    const finiVu = !cache || (ecrit && Boolean(o.fini));
    // Relecture 2b (11/11/2026, remarque 69) : le calcul de départ (« 28 ×
    // 25 = ») s'écrit sur la ligne des facteurs, devant eux (« 28 × 25 = 7
    // × 4 × 25 ») ; seul au-dessus, son « = » restait sans suite.
    const y1 = 74;
    const avantTexte = o.avant && !o.calculEnBas ? `${o.avant} =` : "";
    const avantLargeur = avantTexte ? avantTexte.length * 12.4 + 10 : 0;
    // Lot C4c : le nombre manquant (« 2 × 199 × 5 = 199 × ? », « 42 × 5 =
    // ? × 10 ») a son aide. `trou` : "groupe" (2 × 5 = ?) ou "reste" (le
    // facteur coupé : 42 = ? × 2, l'accolade « 42 » sous les deux tuiles) ;
    // pas d'accolade du produit (on ne le demande pas).
    const trou = cache && !finiVu ? o.trou || null : null;
    const coupe = trou === "reste" && o.coupe !== undefined;
    const y2 = y1 + 92 + (coupe ? 40 : 0);
    const H = y2 + (trou ? 60 : 108);
    const largeurTuile = t => Math.max(tuile, String(t).length * 15 + 26);
    // (Correctif du 03/12 : « 16 × 25 = 4 × 4 × 25 » sortait à droite ; le
    // dessin s'élargit pour tenir les facteurs et le calcul de départ.)
    const largeurHaut = o.facteurs.reduce((a, v) => a + largeurTuile(nombre(v)), 0) + signe * (o.facteurs.length - 1) + avantLargeur + 24;
    const W = Math.max(FACTEURS.largeur, Math.ceil(largeurHaut));
    const rangee = (valeurs, y, etats, decale = 0) => {
      const ws = valeurs.map(largeurTuile);
      const total = ws.reduce((a, b) => a + b, 0) + signe * (valeurs.length - 1);
      let x = (W - total) / 2 + decale;
      const centres = [];
      const bords = [];
      let s = "";
      valeurs.forEach((v, i) => {
        const etat = etats[i] || "";
        const [fond, bord, encre] = etat === "groupe" ? ["#eaf2ff", "#0755b8", "#0755b8"] : etat === "cherche" ? ["#f3f6fa", "#0755b8", "#0755b8"] : etat === "trouve" ? ["#e5f7eb", "#147447", "#147447"] : ["#fff", "#143451", "#143451"];
        s += `<rect x="${x}" y="${y}" width="${ws[i]}" height="50" rx="10" fill="${fond}" stroke="${bord}" stroke-width="${etat ? 3 : 2.5}"/>`
          + `<text x="${x + ws[i] / 2}" y="${y + 34}" text-anchor="middle" font-size="25" font-weight="700" fill="${encre}">${v}</text>`;
        centres.push(x + ws[i] / 2);
        bords.push([x, x + ws[i]]);
        x += ws[i];
        if (i < valeurs.length - 1) { s += `<text x="${x + signe / 2}" y="${y + 33}" text-anchor="middle" font-size="24" fill="#143451">×</text>`; x += signe; }
      });
      return {s, centres, bords, gauche: (W - total) / 2 + decale, droite: (W + total) / 2 + decale};
    };
    // À sa taille, comme l'escalier de C1 : étroit, il deviendrait trop haut.
    let s = `<svg class="dc-escalier" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${decrireFacteurs(o)}">`;
    const [i, j] = o.paire;
    const haut = trou === "reste"
      ? rangee(o.facteurs.map((v, k) => (k === 0 ? "?" : nombre(v))), y1, o.facteurs.map((_, k) => (k === 0 ? "cherche" : k === i || k === j ? "groupe" : "")), avantLargeur / 2)
      : rangee(o.facteurs.map(nombre), y1, o.facteurs.map((_, k) => (k === i || k === j ? "groupe" : "")), avantLargeur / 2);
    s += haut.s;
    if (coupe) s += accolade(haut.bords[0][0] + 2, haut.bords[1][1] - 2, y1 + 54, nombre(o.coupe), false);
    if (avantTexte) s += `<text x="${haut.gauche - 10}" y="${y1 + 33}" text-anchor="end" font-size="22" font-weight="700" fill="#5b7286">${avantTexte}</text>`;
    // L'arc au-dessus des deux facteurs qui vont ensemble.
    const xa = haut.centres[i];
    const xb = haut.centres[j];
    s += `<path d="M${xa} ${y1 - 4} C${xa} ${y1 - 46} ${xb} ${y1 - 46} ${xb} ${y1 - 4}" fill="none" stroke="#0755b8" stroke-width="3"/>`;
    s += resultatSeul(pastille((xa + xb) / 2, y1 - 38, `${nombre(o.facteurs[i])} × ${nombre(o.facteurs[j])} = ${groupeVu ? nombre(o.groupe) : "?"}`, cache && !groupeVu ? "cherche" : ecrit && groupeVu ? "trouve" : "", 18));
    // Dessous : le produit rangé, le groupe à part.
    s += `<text x="${W / 2 + avantLargeur / 2}" y="${y2 - 14}" text-anchor="middle" font-size="22" fill="#5b7286">=</text>`;
    const tuileGroupe = groupeVu ? nombre(o.groupe) : "?";
    const etatGroupe = cache && !groupeVu ? "cherche" : "groupe";
    const bas = trou === "reste"
      ? rangee(["?", tuileGroupe], y2, ["cherche", etatGroupe], avantLargeur / 2)
      : o.groupeDevant
        ? rangee([tuileGroupe, nombre(o.reste)], y2, [etatGroupe, ""], avantLargeur / 2)
        : rangee([nombre(o.reste), tuileGroupe], y2, ["", etatGroupe], avantLargeur / 2);
    s += bas.s;
    // (Tant que le groupe se cherche, le résultat attend : ni case, ni « ? ».)
    if (!trou && !(o.seulPoint && cache && !groupeVu)) s += accolade(bas.gauche + 2, bas.droite - 2, y2 + 54, finiVu ? nombre(o.reste * o.groupe) : "?", !finiVu, ecrit && finiVu, null, o.calculEnBas ? nombre(o.reste * o.groupe) : "");
    return s + "</svg>";
  }
  function decrireFacteurs(o) {
    const vu = !o.masque || Boolean(o.fini);
    // (Lot C4c : le nombre manquant.)
    if (!vu && o.trou === "reste") return `${o.avant ? `${o.avant} = ` : ""}un nombre à trouver × ${o.facteurs.slice(1).map(nombre).join(" × ")} : ${nombre(o.coupe)}, c’est ce nombre × ${nombre(o.facteurs[1])}. ${nombre(o.facteurs[o.paire[0]])} × ${nombre(o.facteurs[o.paire[1]])} = ${nombre(o.groupe)}, puis un nombre à trouver × ${nombre(o.groupe)}.`;
    if (!vu && o.trou === "groupe") return `${o.facteurs.map(nombre).join(" × ")} : ${nombre(o.facteurs[o.paire[0]])} × ${nombre(o.facteurs[o.paire[1]])} = un nombre à trouver, puis ${nombre(o.reste)} × ce nombre.`;
    const [i, j] = o.paire;
    const groupeVu = !o.masque || (o.trouves !== undefined ? Boolean(o.trouves) : o.groupeConnu !== false);
    const groupe = groupeVu ? nombre(o.groupe) : "un nombre à trouver";
    return `${o.facteurs.map(nombre).join(" × ")} : ${nombre(o.facteurs[i])} × ${nombre(o.facteurs[j])} = ${groupe}, puis ${o.groupeDevant ? `${groupe} × ${nombre(o.reste)}` : `${nombre(o.reste)} × ${groupe}`} : ${vu ? nombre(o.reste * o.groupe) : "un nombre à trouver"}.`;
  }

  // ------------------------------------------- la barre à partager (M12)

  // 96 ÷ 8 = 80 ÷ 8 + 16 ÷ 8 : la barre de 96 coupée en 80 | 16, chaque
  // morceau coupé en 8 parts (traits fins), et sous chaque morceau son
  // calcul (« 80 ÷ 8 = ? »). Un seul morceau (240 ÷ 6) : sa barre coupée en
  // 6, et « 240 ÷ 6 = ? » dessous. Pas tout à fait à l'échelle : un petit
  // morceau doit pouvoir porter son calcul. Quand l'écart est grand (240 et
  // 3), le grand morceau porte une coupure, et une ligne le dit.
  //   o : {n, d, morceaux, masque, trouves (J'écris : les morceaux déjà
  //        partagés), fini}
  function barrePartagee(o) {
    const {largeur: W, gauche, droite} = BARRES;
    const L = droite - gauche;
    const R = 54;
    const morceaux = o.morceaux && o.morceaux.length ? o.morceaux : [o.n];
    const d = o.d;
    const cache = Boolean(o.masque);
    const ecrit = cache && Array.isArray(o.trouves);
    const unSeul = morceaux.length === 1;
    const vu = i => !cache || (ecrit && (o.trouves.includes(i) || (unSeul && Boolean(o.fini))));
    const largeurs = unSeul ? [L] : largeursDe(morceaux, L, 150);
    const grand = morceaux.indexOf(Math.max(...morceaux));
    const petit = morceaux.indexOf(Math.min(...morceaux));
    const coupee = !unSeul && morceaux[grand] / morceaux[petit] > 4 * largeurs[grand] / largeurs[petit];
    const y1 = unSeul ? 12 : BARRES.haut;
    // Deux morceaux : le quotient entier s'écrit dessous (« 96 ÷ 8 = ? »).
    const H = y1 + R + (unSeul ? 64 : 104) + (coupee ? 22 : 0);
    const finiVu = !cache || (ecrit && Boolean(o.fini));
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireBarrePartagee(o)}">`;
    if (!unSeul) s += accoladeHaut(gauche + 2, droite - 2, y1 - 3, nombre(o.n));
    let x = gauche;
    morceaux.forEach((m, i) => {
      const w = largeurs[i];
      const etat = !cache ? "" : vu(i) ? "trouve" : "";
      const vert = o.question ? etatQuestion(o, i).etat === "trouve" : etat === "trouve";
      s += `<rect x="${x}" y="${y1}" width="${w}" height="${R}" fill="${vert ? "#e5f7eb" : "#fff"}"/>`;
      for (let k = 1; k < d; k += 1) s += `<line x1="${x + k * w / d}" y1="${y1}" x2="${x + k * w / d}" y2="${y1 + R}" stroke="#9fb6c6" stroke-width="1.6"/>`;
      s += `<rect x="${x}" y="${y1}" width="${w}" height="${R}" fill="none" stroke="#143451" stroke-width="2.5"/>`;
      const t = nombre(m);
      const tw = t.length * 13 + 16;
      s += `<rect x="${x + w / 2 - tw / 2}" y="${y1 + 12}" width="${tw}" height="30" rx="6" fill="#fff"/>`
        + `<text x="${x + w / 2}" y="${y1 + 35}" text-anchor="middle" font-size="22" font-weight="700" fill="#143451">${t}</text>`;
      // (Lot A « question en bas » : « 30 ÷ 3 = □ » sous chaque morceau,
      // le morceau en cours en bleu, sa case recopie ce qui est tapé.)
      if (o.question) {
        const q = etatQuestion(o, i);
        if (q.etat === "cherche") {
          s += `<rect x="${x + 1.5}" y="${y1 + 1.5}" width="${w - 3}" height="${R - 3}" fill="${QUESTION.fond}"/>`;
          for (let k = 1; k < d; k += 1) s += `<line x1="${x + k * w / d}" y1="${y1}" x2="${x + k * w / d}" y2="${y1 + R}" stroke="#9fb6c6" stroke-width="1.6"/>`;
          s += `<rect x="${x + w / 2 - tw / 2}" y="${y1 + 12}" width="${tw}" height="30" rx="6" fill="#fff"/>`
            + `<text x="${x + w / 2}" y="${y1 + 35}" text-anchor="middle" font-size="22" font-weight="700" fill="${QUESTION.bleu}">${t}</text>`;
        }
        s += accoladeQuestion(x + 3, x + w - 3, y1 + R + 4, repete(o, `${nombre(m)} ÷ ${d}`) ? "" : `${nombre(m)} ÷ ${d}`, m / d, q.etat);
        x += w;
        return;
      }
      const calcul = `${repete(o, `${nombre(m)} ÷ ${d}`) ? "" : `${nombre(m)} ÷ ${d} = `}${vu(i) ? nombre(m / d) : "?"}`;
      s += accolade(x + 3, x + w - 3, y1 + R + 4, calcul, cache && !vu(i), ecrit && vu(i));
      x += w;
    });
    if (coupee) {
      // La coupure : deux traits en dents de scie, du blanc entre les deux.
      const xc = gauche + largeurs.slice(0, grand).reduce((t, w) => t + w, 0) + largeurs[grand] * 0.8;
      const dents = Array.from({length: 7}, (_, i) => `${i % 2 ? 6 : -6}`);
      const bord = dx => dents.map((e, i) => `${(xc + dx + Number(e)).toFixed(1)} ${(y1 - 3 + i * (R + 6) / 6).toFixed(1)}`);
      s += `<path d="M${bord(-6).join(" L")} L${bord(6).reverse().join(" L")} Z" fill="#fff"/>`
        + `<path d="M${bord(-6).join(" L")}" fill="none" stroke="#143451" stroke-width="2"/><path d="M${bord(6).join(" L")}" fill="none" stroke="#143451" stroke-width="2"/>`
        + `<text x="${gauche + L / 2}" y="${H - 5}" text-anchor="middle" font-size="16" font-weight="700" fill="#5b7286">Barre coupée : ${nombre(morceaux[grand])} est bien plus long que ${nombre(morceaux[petit])}.</text>`;
    }
    if (!unSeul) {
      s += `<line x1="${gauche + largeurs[0]}" y1="${y1 - 6}" x2="${gauche + largeurs[0]}" y2="${y1 + R + 6}" stroke="#143451" stroke-width="5"/>`;
      if (o.question) return s + egaliteQuestion(gauche + L / 2, y1 + R + 86, repete(o, `${nombre(o.n)} ÷ ${d}`) ? "" : `${nombre(o.n)} ÷ ${d}`, o.n / d, etatQuestion(o, "tout").etat, 21) + "</svg>";
      const encre = !cache ? "#143451" : finiVu ? "#147447" : "#0755b8";
      s += `<text x="${gauche + L / 2}" y="${y1 + R + 92}" text-anchor="middle" font-size="21" font-weight="700" fill="${encre}">${repete(o, `${nombre(o.n)} ÷ ${d}`) ? "" : `${nombre(o.n)} ÷ ${d} = `}${finiVu ? nombre(o.n / d) : "?"}</text>`;
    }
    return s + "</svg>";
  }
  function decrireBarrePartagee(o) {
    const morceaux = o.morceaux && o.morceaux.length ? o.morceaux : [o.n];
    const vu = !o.masque || (Array.isArray(o.trouves) && o.fini);
    const coupe = morceaux.length > 1 ? ` : ${morceaux.map(nombre).join(" et ")}, chacun coupé en ${o.d} parts` : ` coupée en ${o.d} parts`;
    return `Schéma : la barre de ${nombre(o.n)}${coupe}. Une part : ${vu ? nombre(o.n / o.d) : "un nombre à trouver"}.`;
  }

  // ---------------------------------------- les parenthèses en escalier (C1)

  // 3 × (10 − 6) : le calcul, une accolade sous la parenthèse et son
  // résultat ; la ligne suivante remplace la parenthèse par ce nombre
  // (3 × 4), et ainsi de suite jusqu'au résultat.
  //   o : {lignes: [{jetons: ["3", "×", "(", "10", "−", "6", ")"],
  //        sous: [[2, 6]], valeurs: [4], nouveaux: [indices des jetons
  //        qui viennent d'une accolade]}], masque, trouves (J'écris : le
  //        nombre d'accolades déjà trouvées, dans l'ordre), fini}
  // Lot « retouches » (v24, 10/12/2026 ; mise en page de Gwenaël validée
  // le 09/12, planche 3 de l'audit « visuel des aides ») : chaque ligne
  // s'écrit JUSTE SOUS SON ACCOLADE — le nombre qui remplace un calcul est
  // une case centrée sous l'accolade de ce calcul, les autres jetons restent
  // sous leur place —, un « = » en colonne devant chaque ligne après la
  // première, comme au cahier, et une dernière ligne « = □ » sous la
  // dernière accolade. Plus de « ? » sous les accolades : la case de la
  // ligne d'après EST la réponse de l'accolade. Caché, la case qu'on cherche
  // maintenant a le bord bleu (vide, elle recopie ce qui est tapé : plus de
  // « ? » depuis le 19/12) ; les suivantes sont vides ;
  // les trouvées s'écrivent en vert. (Avant : la valeur dans une étiquette
  // sous l'accolade ET une case « ? » plus bas, des « ? » de valeurs
  // différentes.)
  const ESCALIER = Object.freeze({haut: 14, ligne: 80, police: 32, marge: 16, echelle: 0.95, egal: 40, pour: 26});
  function largeurJeton(t) {
    if (t === "(" || t === ")") return 15;
    // (Lot 5e-C1 : « (3𝑥)² » — la parenthèse et son carré.)
    if (t === ")²") return 26;
    if (/^[×÷+−=]$/.test(t)) return 36;
    // (Lot 5e-C1 : le 𝑥 rond compte pour une lettre.)
    return Math.max(26, Array.from(t).length * 19 + 8);
  }
  // La ligne d'après vient-elle de celle-ci, chaque accolade remplacée par
  // son nombre ? Rend, pour chaque jeton de la ligne d'après, {garde: index
  // du jeton d'au-dessus} ou {accolade: k} ; null sinon (la lettre
  // remplacée, « 4𝑥 + 2 » puis « 4 × 2 + 2 »).
  function escalierSuite(haut, bas) {
    if (!haut.sous.length) return null;
    const debuts = new Map(haut.sous.map(([a, b], k) => [a, [b, k]]));
    const suite = [];
    for (let t = 0; t < haut.jetons.length; t += 1) {
      if (debuts.has(t)) { const [b, k] = debuts.get(t); suite.push({accolade: k}); t = b; } else suite.push({garde: t});
    }
    if (suite.length !== bas.jetons.length) return null;
    const ok = suite.every((m, j) => (m.garde !== undefined
      ? bas.jetons[j] === haut.jetons[m.garde] && !(bas.nouveaux || []).includes(j)
      : (bas.nouveaux || []).includes(j)));
    return ok ? suite : null;
  }
  // La case où l'on tape, dans un dessin (lot « taper dans le dessin ») :
  // le même bord bleu que la case du calcul, un curseur ; la page écrit ce
  // qui est tapé dans `dc-case-tape-texte` (et rougit la case, fausse).
  function caseATaper(x, y, w, h, taille) {
    const cx = (x + w / 2).toFixed(1);
    return `<g class="dc-case-tape"><rect class="dc-case-tape-bord" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="8" fill="#eef5ff" stroke="#0f6cf9" stroke-width="4"/>`
      + `<line class="dc-case-curseur" x1="${cx}" y1="${(y + 8).toFixed(1)}" x2="${cx}" y2="${(y + h - 8).toFixed(1)}" stroke="#0f6cf9" stroke-width="2.5"/>`
      + `<text class="dc-case-tape-texte" x="${cx}" y="${(y + h / 2 + taille * .36).toFixed(1)}" text-anchor="middle" font-size="${taille}" font-weight="700" fill="#0755b8"></text></g>`;
  }
  function parenthesesEscalier(o) {
    const {haut, ligne, police, marge} = ESCALIER;
    const cache = Boolean(o.masque);
    const ecrit = cache && Number.isInteger(o.trouves);
    // Les accolades, dans l'ordre où on les calcule (`ordre` : un ordre
    // donné, « le produit d'abord » quand deux accolades sont sur une ligne).
    const ordre = Array.isArray(o.ordre) ? o.ordre.slice() : [];
    if (!ordre.length) o.lignes.forEach((l, i) => l.sous.forEach((_, k) => ordre.push(`${i}-${k}`)));
    const finiVu = !cache || (ecrit && Boolean(o.fini));
    // La case qu'on cherche : la suivante en J'écris (ou à étapes) ; sinon,
    // le résultat.
    const ici = !cache || finiVu ? -1 : ecrit ? o.trouves : ordre.length - 1;
    const etatDe = cle => {
      const rang = ordre.indexOf(cle);
      if (!cache) return "repere";
      // (Lot « taper dans le dessin » : une case donnée après deux fautes,
      // `donne`, s'écrit sans vert.)
      if (ecrit && !finiVu && rang < ici && rang === o.donne) return "donne";
      if (finiVu || (ecrit && rang < ici)) return "trouve";
      return rang === ici ? "cherche" : "vide";
    };
    // Les lignes, et la dernière : le résultat sous la dernière accolade.
    const derniere = o.lignes[o.lignes.length - 1];
    const lignes = o.lignes.slice();
    if (derniere.sous.length) {
      const jetons = [];
      const nouveaux = [];
      const origines = [];
      const debuts = new Map(derniere.sous.map(([a, b], k) => [a, [b, k]]));
      for (let t = 0; t < derniere.jetons.length; t += 1) {
        if (debuts.has(t)) {
          const [b, k] = debuts.get(t);
          const v = derniere.valeurs[k];
          nouveaux.push(jetons.length);
          origines.push([o.lignes.length - 1, k]);
          jetons.push(v < 0 ? `−${nombre(-v)}` : nombre(v));
          t = b;
        } else jetons.push(derniere.jetons[t]);
      }
      lignes.push({jetons, sous: [], valeurs: [], nouveaux, origines});
    }
    // Un nombre venu d'une accolade prend la place d'une case (plus large).
    const largeurs = l => l.jetons.map((t, k) => ((l.nouveaux || []).includes(k) || (l.donnes || []).includes(k) ? Math.max(48, largeurJeton(t) + 14) : largeurJeton(t)));
    // Les places : la première ligne d'un trait ; chaque ligne d'après sous
    // la précédente (sous son accolade, ou alignée à gauche si la ligne ne
    // vient pas d'accolades) ; rien ne se chevauche.
    const places = [];
    lignes.forEach((l, i) => {
      const ws = largeurs(l);
      const voulus = [];
      const suite = i ? escalierSuite(lignes[i - 1], l) : null;
      if (suite) {
        const p = places[i - 1];
        suite.forEach((m, j) => {
          if (m.garde !== undefined) voulus.push(p.centres[m.garde]);
          else { const [a, b] = lignes[i - 1].sous[m.accolade]; voulus.push((p.bords[a][0] + p.bords[b][1]) / 2); }
        });
      } else {
        let x = i ? places[i - 1].bords[0][0] : 0;
        ws.forEach(w => { voulus.push(x + w / 2); x += w; });
      }
      const centres = [];
      const bords = [];
      let droite = -Infinity;
      ws.forEach((w, k) => {
        // (Une parenthèse fermante reste collée à ce qu'elle ferme.)
        const g = k && l.jetons[k] === ")" && suite && suite[k].garde !== undefined ? droite : Math.max(voulus[k] - w / 2, droite);
        bords.push([g, g + w]);
        centres.push(g + w / 2);
        droite = g + w;
      });
      places.push({ws, centres, bords});
    });
    // Le « = » en colonne, devant la ligne qui commence le plus à gauche
    // (au collège seulement, `o.egal` : l'école garde son escalier sans
    // « = », lot 5e-B1).
    const EGAL = ESCALIER.egal;
    // (Lot « les dernières aides », C, planche 19 ligne 3 : `avant` — le
    // calcul de départ, en gris, devant la première ligne et son « = » :
    // « 26 × 20 = 26 × 2 × 10 ». Le « = » de la première ligne se range
    // dans la colonne des autres.)
    const avant = o.avant && o.egal ? String(o.avant) : "";
    const avantW = avant ? Array.from(avant).reduce((a, c) => a + (c === " " ? police * .3 : /[×÷+−]/.test(c) ? police * .75 : police * .62), 0) + 6 : 0;
    const gaucheEgal = lignes.length > 1 && o.egal ? Math.min(...places.slice(avant ? 0 : 1).map(p => p.bords[0][0])) - EGAL : 0;
    const gauche = o.egal ? Math.min(places[0].bords[0][0], gaucheEgal - avantW) : Math.min(...places.map(p => p.bords[0][0]));
    const droite = Math.max(...places.map(p => p.bords[p.bords.length - 1][1]));
    const W0 = droite - gauche + 2 * marge;
    const W = Math.max(260, W0);
    const dx = marge + (W - W0) / 2 - gauche;
    const ys = [];
    let y = haut;
    lignes.forEach((_, i) => { ys.push(y); y += ligne + (i === 0 && o.pour ? ESCALIER.pour : 0); });
    const H = ys[ys.length - 1] + 50;
    // À sa taille (un peu réduite) : un escalier étroit ne prend pas toute
    // la largeur, il deviendrait trop haut.
    let s = `<svg class="dc-escalier" viewBox="0 0 ${W} ${H}" width="${Math.round(W * ESCALIER.echelle)}" height="${Math.round(H * ESCALIER.echelle)}" role="img" aria-label="${decrireParentheses(o)}">`;
    const COULEURS = {trouve: ["#e5f7eb", "#147447", "#147447"], cherche: ["#fff", "#0755b8", "#0755b8"], repere: ["#eaf2ff", "#0755b8", "#143451"], vide: ["#fff", "#9fb6c6", "#143451"], donne: ["#f4f7fb", "#5b7286", "#143451"]};
    // (Lot « taper dans le dessin », 11/12/2026, planches 9 et 11 validées
    // par Gwenaël : `tape` — la case cherchée EST la case où l'on écrit,
    // bord bleu épais, le curseur ; la page y recopie ce qui est tapé. Les
    // lignes d'après et les accolades de la ligne en cours n'apparaissent
    // qu'une fois la case trouvée ; la place du dessin ne bouge pas.)
    const tape = Boolean(o.tape) && ecrit && !finiVu;
    let ligneIci = Infinity;
    if (tape) lignes.forEach((l, i) => (l.nouveaux || []).forEach((_, p) => { if (l.origines && l.origines[p] && etatDe(`${l.origines[p][0]}-${l.origines[p][1]}`) === "cherche") ligneIci = Math.min(ligneIci, i); }));
    lignes.forEach((l, i) => {
      if (i > ligneIci) return;
      const y0 = ys[i];
      const {ws, bords} = places[i];
      if (i > 0 && o.egal) s += `<text x="${gaucheEgal + dx + EGAL / 2}" y="${y0 + 31}" text-anchor="middle" font-size="${police}" font-weight="400" fill="#143451">=</text>`;
      if (i === 0 && avant) s += `<text x="${gaucheEgal + dx}" y="${y0 + 31}" text-anchor="end" font-size="${police}" font-weight="700" fill="#5b7286">${avant}</text>`
        + `<text x="${gaucheEgal + dx + EGAL / 2}" y="${y0 + 31}" text-anchor="middle" font-size="${police}" font-weight="400" fill="#5b7286">=</text>`;
      l.jetons.forEach((t, k) => {
        const x = bords[k][0] + dx;
        const venu = (l.nouveaux || []).indexOf(k);
        let texte = t;
        let encre = "#143451";
        // (Lot 5e-C1 : `donnes` — le nombre mis à la place de la lettre,
        // dans une case donnée : « 3 × [4] + 2 ».)
        if ((l.donnes || []).includes(k)) s += `<rect x="${x + 3}" y="${y0}" width="${ws[k] - 6}" height="42" rx="8" fill="#eaf2ff" stroke="#0755b8" stroke-width="2.5"/>`;
        if (venu >= 0) {
          const [li, ki] = l.origines[venu];
          const etat = etatDe(`${li}-${ki}`);
          const [fond, bord, ink] = COULEURS[etat];
          texte = etat === "cherche" || etat === "vide" ? "" : t;
          encre = ink;
          if (tape && etat === "cherche") {
            s += caseATaper(x + 3, y0, ws[k] - 6, 42, police);
            return;
          }
          s += `<rect${etat === "cherche" ? ' data-cherche=""' : ""} x="${x + 3}" y="${y0}" width="${ws[k] - 6}" height="42" rx="8" fill="${fond}" stroke="${bord}" stroke-width="${etat === "vide" ? 2 : etat === "cherche" ? 3 : 2.5}"/>`;
          // (Lot « des cases, plus de ? », 19/12/2026, demande de Gwenaël :
          // la case cherchée est vide, bord bleu, et recopie ce que l'élève
          // tape en bas, chiffre après chiffre — `dc-miroir`, comme le
          // rectangle et la barre du lot A.)
          if (etat === "cherche") {
            s += `<text class="dc-miroir" data-case="seul" data-vide="" x="${x + ws[k] / 2}" y="${y0 + 31}" text-anchor="middle" font-size="${police}" font-weight="700" fill="#0755b8"></text>`;
            return;
          }
        }
        if (texte) s += `<text x="${x + ws[k] / 2}" y="${y0 + 31}" text-anchor="middle" font-size="${police}"${/^[()×÷+−]$/.test(t) ? ' font-weight="400"' : ' font-weight="700"'} fill="${encre}">${texte}</text>`;
      });
      // (Lot 5e-C1 : sous la ligne de la lettre, « 𝑥 = 4 ».)
      if (i === 0 && o.pour) s += `<text x="${(bords[0][0] + bords[bords.length - 1][1]) / 2 + dx}" y="${y0 + 72}" text-anchor="middle" font-size="24" font-weight="800" fill="#0755b8">↓ ${o.pour}</text>`;
      // Les accolades : sans étiquette, la case de la ligne d'après dit le nombre.
      if (i === ligneIci) return;
      l.sous.forEach(([a, b]) => {
        const x1 = bords[a][0] + dx + 3;
        const x2 = bords[b][1] + dx - 3;
        const mx = (x1 + x2) / 2;
        const ya = y0 + 44;
        s += `<path d="M${x1} ${ya} Q${x1} ${ya + 9} ${x1 + 10} ${ya + 9} L${mx - 8} ${ya + 9} Q${mx} ${ya + 9} ${mx} ${ya + 17} Q${mx} ${ya + 9} ${mx + 8} ${ya + 9} L${x2 - 10} ${ya + 9} Q${x2} ${ya + 9} ${x2} ${ya}" fill="none" stroke="#143451" stroke-width="2.5"/>`;
      });
    });
    return s + "</svg>";
  }
  function decrireParentheses(o) {
    const vu = !o.masque || Boolean(o.fini);
    const premiere = o.lignes[0].jetons.join(" ").replace(/\( /g, "(").replace(/ \)/g, ")");
    const fin = o.lignes[o.lignes.length - 1].valeurs[0];
    // (Lot 5e-C1 : remplacer la lettre.)
    if (o.pour) {
      const remplace = o.lignes[1].jetons.join(" ").replace(/\( /g, "(").replace(/ \)/g, ")");
      return `${premiere}, ${o.pour} : on écrit ${remplace}, puis on calcule, une ligne après l’autre. Résultat : ${vu ? (fin < 0 ? `−${nombre(-fin)}` : nombre(fin)) : "un nombre à trouver"}.`;
    }
    if (o.egal) {
      const [a, b] = o.lignes[0].sous[0];
      let jetons = o.lignes[0].jetons.slice(a, b + 1);
      if (jetons[0] === "(" && jetons[jetons.length - 1] === ")") jetons = jetons.slice(1, -1);
      return `${premiere} : d’abord ${jetons.join(" ")}, puis le reste, une ligne après l’autre. Résultat : ${vu ? (fin < 0 ? `−${nombre(-fin)}` : nombre(fin)) : "un nombre à trouver"}.`;
    }
    return `${premiere} : d'abord ce qui est entre parenthèses, puis le reste. Résultat : ${vu ? (fin < 0 ? `−${nombre(-fin)}` : nombre(fin)) : "un nombre à trouver"}.`;
  }

  // -------------------------------------------- deux barres égales (C3)

  // Une égalité, c'est deux barres de la même longueur, COLLÉES l'une sous
  // l'autre (comme les rangées de M1 et de M6) :
  //  - « tout » : 347 = 20 + ? → la barre de 347, juste dessous 20 | ? ;
  //  - « somme » : 144 + 7 = 142 + ? → 144 | 7, juste dessous 142 | ? ;
  //    142 s'arrête avant 144 : le bout qui manque (2) a sa petite
  //    accolade, sous la barre du bas ; le « ? », c'est ce bout plus 7 ;
  //  - « ecart » : 142 − 14 = ? − 17 → on retire un bout de chaque barre
  //    (hachuré gris, comme le retrait de SPLAT! : le nombre posé dessus,
  //    sans « − ») ; ce qui reste est pareil, la barre du bas dépasse de 3.
  // Pas tout à fait à l'échelle : un petit bout doit porter son nombre.
  //   o : {sorte, haut: [valeurs], bas: [valeurs], cherche: ["haut"|"bas",
  //        index], masque, trouves (J'écris : le nombre d'étapes faites),
  //        fini}
  function deuxBarres(o) {
    const {largeur: W, gauche, droite} = BARRES;
    const L = droite - gauche;
    const R = 52;
    const cache = Boolean(o.masque);
    const ecrit = cache && o.trouves !== undefined;
    const finiVu = !cache || (ecrit && Boolean(o.fini));
    const etapeVue = !cache || (ecrit && (Number(o.trouves) >= 1 || Boolean(o.fini)));
    const [ligneCherche, caseCherche] = o.cherche;
    const estCherche = (ligne, i) => ligne === ligneCherche && i === caseCherche;
    // (Lot « des cases, plus de ? », 19/12 : la case cherchée reste vide ;
    // `remplir` — « case » : elle écrit ce que l'élève tape, « ecart » :
    // la case sous l'accolade du bout qui manque ; sans J'écris, la case.)
    const texteDe = (ligne, i, v) => (estCherche(ligne, i) && !finiVu ? "" : nombre(v));
    const remplir = o.remplir !== undefined ? o.remplir : ecrit ? "" : "case";
    const MIROIR = ' class="dc-miroir" data-case="seul" data-vide=""';
    const etatDe = (ligne, i) => (estCherche(ligne, i) ? (!cache ? "" : finiVu ? "trouve" : "cherche") : "");
    const y1 = 46;
    const y2 = y1 + R;
    const H = y2 + R + 62;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireDeuxBarres(o)}">`;
    s += `<defs><pattern id="dc-retire" patternUnits="userSpaceOnUse" width="16" height="16" patternTransform="rotate(135)"><rect width="16" height="16" fill="#e5e7eb"/><rect width="8" height="16" fill="#b7bcc4"/></pattern></defs>`;
    const caseSvg = (x, y, w, texte, etat, retire = false, perles = false) => {
      const fond = retire ? "url(#dc-retire)" : etat === "cherche" ? "#f3f6fa" : etat === "trouve" ? "#e5f7eb" : "#fff";
      const encre = etat === "trouve" ? "#147447" : etat === "cherche" ? "#0755b8" : retire ? "#4d575d" : "#143451";
      const vide = etat === "cherche" && !texte && !perles;
      let t = `<rect${vide ? ' data-cherche=""' : ""} x="${x}" y="${y}" width="${w}" height="${R}" fill="${fond}" stroke="#143451" stroke-width="2.5"/>`;
      if (texte) t += `<text x="${x + w / 2}" y="${y + 34}" text-anchor="middle" font-size="${texte.length > 4 ? 19 : 22}" font-weight="700" fill="${encre}">${texte}</text>`;
      else if (vide && remplir === "case") t += `<text${MIROIR} x="${x + w / 2}" y="${y + 34}" text-anchor="middle" font-size="22" font-weight="700" fill="#0755b8"></text>`;
      return t;
    };
    // Le contour de la case cherchée, par-dessus (sinon les cases voisines
    // couvrent son bord bleu).
    const contour = (x, y, w, etat) => (etat ? `<rect x="${x}" y="${y}" width="${w}" height="${R}" fill="none" stroke="${etat === "trouve" ? "#147447" : "#0755b8"}" stroke-width="3.5"/>` : "");
    let dessus = "";
    if (o.sorte === "tout" && o.perles) return s + barresEnPerles(o, {caseSvg, contour, texteDe, etatDe, y1, y2, R, L, gauche, finiVu, miroir: remplir === "case" ? MIROIR : ""}) + "</svg>";
    if (o.sorte === "tout") {
      s += caseSvg(gauche, y1, L, texteDe("haut", 0, o.haut[0]), etatDe("haut", 0));
      dessus += contour(gauche, y1, L, etatDe("haut", 0));
      const ws = largeursDe(o.bas, L, 80);
      let x = gauche;
      o.bas.forEach((v, i) => { s += caseSvg(x, y2, ws[i], texteDe("bas", i, v), etatDe("bas", i)); dessus += contour(x, y2, ws[i], etatDe("bas", i)); x += ws[i]; });
      return s + dessus + "</svg>";
    }
    const [a, b] = o.haut;
    const [c, d] = o.bas;
    const ecart = o.sorte === "somme" ? Math.abs(a - c) : Math.abs(d - b);
    const pasEcart = 44;
    if (o.sorte === "somme") {
      // Le premier morceau du haut à sa longueur (mais un petit morceau
      // garde de quoi porter son nombre), et le bout qui manque (2) à une
      // largeur fixe, lisible.
      const wa = Math.min(L - 92 - pasEcart, Math.max(92 + pasEcart, L * a / (a + b)));
      const wb = L - wa;
      const plusCourt = c < a;
      const wc = plusCourt ? wa - pasEcart : wa + pasEcart;
      s += caseSvg(gauche, y1, wa, texteDe("haut", 0, a), etatDe("haut", 0)) + caseSvg(gauche + wa, y1, wb, texteDe("haut", 1, b), etatDe("haut", 1));
      s += caseSvg(gauche, y2, wc, texteDe("bas", 0, c), etatDe("bas", 0)) + caseSvg(gauche + wc, y2, L - wc, texteDe("bas", 1, d), etatDe("bas", 1));
      dessus += contour(gauche, y2, wc, etatDe("bas", 0)) + contour(gauche + wc, y2, L - wc, etatDe("bas", 1)) + contour(gauche + wa, y1, wb, etatDe("haut", 1)) + contour(gauche, y1, wa, etatDe("haut", 0));
      // La coupe du haut prolongée en pointillés dans la barre du bas, et
      // l'accolade du bout qui manque (ou qui dépasse), sous la barre.
      s += dessus;
      s += `<line x1="${gauche + wa}" y1="${y2}" x2="${gauche + wa}" y2="${y2 + R}" stroke="#143451" stroke-width="2" stroke-dasharray="5 4"/>`;
      const [x1, x2] = [Math.min(gauche + wa, gauche + wc), Math.max(gauche + wa, gauche + wc)];
      s += accolade(x1 + 1, x2 - 1, y2 + R + 4, etapeVue ? nombre(ecart) : {attendu: nombre(ecart), miroir: remplir === "ecart"}, cache && !etapeVue, ecrit && etapeVue);
      s += `<text x="${gauche + L / 2}" y="${y1 - 14}" text-anchor="middle" font-size="18" fill="#5b7286">deux barres de la même longueur</text>`;
      return s + "</svg>";
    }
    // « ecart » : 142 − 14 = ? − 17. Le reste a la même longueur en haut et
    // en bas ; on a retiré 14 en haut, 17 en bas : la barre du bas dépasse.
    const wRetire = 92;
    const plusLong = d > b;
    const wReste = L - wRetire - pasEcart;
    const wHaut = wRetire + (plusLong ? 0 : pasEcart);
    const wBas = wRetire + (plusLong ? pasEcart : 0);
    s += caseSvg(gauche, y1, wReste, "", "") + caseSvg(gauche + wReste, y1, wHaut, nombre(b), "", true);
    s += caseSvg(gauche, y2, wReste, "", "") + caseSvg(gauche + wReste, y2, wBas, nombre(d), "", true);
    s += `<text x="${gauche + wReste / 2}" y="${y2 + 3}" text-anchor="middle" font-size="16" fill="#5b7286" dy="-8"></text>`;
    s += `<line x1="${gauche + wReste}" y1="${y1}" x2="${gauche + wReste}" y2="${y2 + R}" stroke="#143451" stroke-width="5"/>`;
    // Le bout qui dépasse : sa petite accolade au-dessus (3 de plus).
    const xFinHaut = gauche + wReste + wHaut;
    const xFinBas = gauche + wReste + wBas;
    const [x1, x2] = [Math.min(xFinHaut, xFinBas), Math.max(xFinHaut, xFinBas)];
    s += `<line x1="${x1}" y1="${plusLong ? y2 : y1}" x2="${x1}" y2="${plusLong ? y2 + R : y1 + R}" stroke="#143451" stroke-width="2" stroke-dasharray="5 4"/>`;
    s += `<path d="M${x1 + 2} ${y2 - 4} Q${x1 + 2} ${y2 - 12} ${x1 + 8} ${y2 - 12} L${x2 - 8} ${y2 - 12} Q${x2 - 2} ${y2 - 12} ${x2 - 2} ${y2 - 4}" fill="none" stroke="#143451" stroke-width="2"/>`
      + `<text x="${(x1 + x2) / 2}" y="${y2 - 18}" text-anchor="middle" font-size="19" font-weight="700" fill="${etapeVue ? (cache ? "#147447" : "#143451") : "#0755b8"}"${!etapeVue && remplir === "ecart" ? ' class="dc-miroir" data-case="seul" data-vide="□"' : ""}>${etapeVue ? nombre(ecart) : "□"}</text>`; // (lot « les derniers ? », 23/12 : « □ »)
    s += accoladeHaut(gauche + 2, xFinHaut - 2, y1 - 3, texteDe("haut", 0, a));
    s += accolade(gauche + 2, xFinBas - 2, y2 + R + 4, texteDe("bas", 0, c), etatDe("bas", 0) === "cherche", etatDe("bas", 0) === "trouve");
    return s + "</svg>";
  }
  // Lot « aides de la recherche » V2 (planche du 18/12/2026, validée par
  // Gwenaël) : jusqu'à 10, la barre du bas a une perle par unité, aux
  // couleurs du boulier (les 5 premières rouges, puis blanches, comptées
  // depuis la gauche) ; ce qu'on cherche, des ronds vides en pointillés
  // bleus (des perles quand c'est trouvé) ; les nombres SOUS la barre. Les
  // cases ont la largeur de leurs perles. La barre du haut ne change pas.
  function barresEnPerles(o, {caseSvg, contour, texteDe, etatDe, y1, y2, R, L, gauche, finiVu, miroir = ""}) {
    let s = caseSvg(gauche, y1, L, texteDe("haut", 0, o.haut[0]), etatDe("haut", 0));
    let dessus = contour(gauche, y1, L, etatDe("haut", 0));
    const total = o.bas.reduce((a, b) => a + b, 0) || 1;
    const pas = L / total;
    const rayon = Math.min(12, pas * 0.36);
    let x = gauche;
    let rang = 0;
    o.bas.forEach((v, i) => {
      const w = pas * v;
      const etat = etatDe("bas", i);
      s += caseSvg(x, y2, w, "", etat, false, true);
      dessus += contour(x, y2, w, etat);
      const vide = etat === "cherche" || (o.cherche[0] === "bas" && o.cherche[1] === i && !finiVu);
      for (let k = 0; k < v; k += 1) {
        const cx = x + pas * (k + 0.5);
        const cy = y2 + R / 2;
        const rouge = rang < 5;
        s += vide
          ? `<circle cx="${cx}" cy="${cy}" r="${rayon}" fill="#fff" stroke="#0755b8" stroke-width="2" stroke-dasharray="4 3"/>`
          : `<circle cx="${cx}" cy="${cy}" r="${rayon}" fill="${rouge ? "#d64545" : "#f4f1ea"}" stroke="${rouge ? "#a32c2c" : "#8a8f96"}" stroke-width="2"/>`;
        rang += 1;
      }
      const texte = texteDe("bas", i, v);
      // (Lot « des cases, plus de ? » : le nombre cherché, une case vide sous ses perles.)
      const caseVide = vide && !texte;
      const encre = etat === "trouve" ? "#147447" : caseVide ? "#0755b8" : "#143451";
      if (caseVide) s += `<rect data-cherche="" x="${x + w / 2 - 23}" y="${y2 + R + 5}" width="46" height="30" rx="8" fill="#fff" stroke="#0755b8" stroke-width="3"/>`;
      s += `<text${caseVide ? miroir : ""} x="${x + w / 2}" y="${y2 + R + 26}" text-anchor="middle" font-size="22" font-weight="700" fill="${encre}">${texte}</text>`;
      x += w;
    });
    return s + dessus;
  }
  function decrireDeuxBarres(o) {
    const vu = !o.masque || Boolean(o.fini);
    const lire = (ligne, valeurs) => valeurs.map((v, i) => (o.cherche[0] === ligne && o.cherche[1] === i && !vu ? "un nombre à trouver" : nombre(v)));
    if (o.sorte === "tout") return `Deux barres de la même longueur : ${lire("haut", o.haut)[0]} en haut ; dessous, ${lire("bas", o.bas).join(" et ")}.`;
    if (o.sorte === "ecart") return `Deux barres : ${lire("haut", o.haut)[0]}, dont on retire ${nombre(o.haut[1])}, et ${lire("bas", o.bas)[0]}, dont on retire ${nombre(o.bas[1])}. Ce qui reste est pareil.`;
    return `Deux barres de la même longueur : ${lire("haut", o.haut).join(" et ")} en haut, ${lire("bas", o.bas).join(" et ")} en bas.`;
  }

  // ------------------------------------ toucher le calcul à faire (C1, lot 4)

  // Je manipule de C1 (décision du 04/11, planche « choix-4 ») : le calcul
  // écrit en grand ; l'élève touche ce qu'il calcule en premier. Touché au
  // bon endroit (dans la parenthèse la plus à l'intérieur), elle se referme
  // sur son nombre, en vert, et le calcul s'écrit dessous (« 10 − 6 = 4 ») ;
  // ailleurs, la consigne tremble et rien ne se passe, comme les perles
  // refusent un geste faux. On recommence à la ligne suivante, jusqu'au
  // résultat.
  //   options : {lignes (l'escalier du noyau), consigne, refus (null : la
  //              consigne tremble sans phrase), surFini, sansReponse}
  // Rend {outil: "toucher", detruire, mesurer, deborde, fini, etape}.
  //
  // `sansReponse` (l'entraînement, relecture 1) : l'outil ne calcule rien.
  // Le calcul touché s'entoure, sans son nombre, et rien ne s'écrit
  // dessous ; c'est fini quand ce qu'on calcule en premier est trouvé.
  function toucherCalcul(zone, options) {
    const {lignes, consigne: texteConsigne, refus: texteRefus = null, surFini = null, sansReponse = false} = options;
    const etat = {ligne: 0, faits: new Set(), fini: false, refus: 0, etape: 0};
    // (Un résultat négatif garde son signe : −4 × 5 = −20.)
    const relatif = v => `${v < 0 ? "−" : ""}${nombre(v)}`;
    const suivi = suiviRefus(options.guide === true);
    compteurAides += 1;
    const bloc = document.createElement("div");
    bloc.className = "dc-toucher";
    const consigne = document.createElement("p");
    consigne.className = "consigne";
    consigne.id = `dc-consigne-${compteurAides}`;
    consigne.textContent = texteConsigne;
    const calcul = document.createElement("div");
    calcul.className = "dc-toucher-calcul";
    calcul.setAttribute("role", "group");
    calcul.setAttribute("aria-describedby", consigne.id);
    const trace = document.createElement("p");
    trace.className = "dc-trace dc-toucher-trace";
    trace.setAttribute("role", "status");
    trace.setAttribute("aria-live", "polite");
    const annonce = zoneAnnonce();
    bloc.append(consigne, calcul, trace, annonce);
    zone.replaceChildren(bloc);

    const texteAccolade = (l, k) => {
      const [a, b] = l.sous[k];
      let jetons = l.jetons.slice(a, b + 1);
      if (jetons[0] === "(" && jetons[jetons.length - 1] === ")") jetons = jetons.slice(1, -1);
      return jetons.join(" ").replace(/\( /g, "(").replace(/ \)/g, ")");
    };
    const ecrites = [];

    // La ligne en cours : ses jetons, ceux des accolades déjà faites
    // remplacés par leur nombre (en vert), comme à la ligne suivante.
    function dessiner() {
      const l = lignes[etat.ligne];
      const morceaux = [];
      for (let k = 0; k < l.jetons.length; k += 1) {
        const accolade = l.sous.findIndex(([a]) => a === k);
        if (accolade >= 0 && etat.faits.has(accolade)) {
          if (sansReponse) morceaux.push({groupe: l.jetons.slice(l.sous[accolade][0], l.sous[accolade][1] + 1)});
          else morceaux.push({texte: relatif(l.valeurs[accolade]), trouve: true});
          k = l.sous[accolade][1];
          continue;
        }
        morceaux.push({texte: l.jetons[k], index: k, venu: l.nouveaux.includes(k)});
      }
      // Lot 7-0 : le geste montré — le calcul à faire en premier brille.
      const aFaire = suivi.montre && !etat.fini ? l.sous.find((_, i) => !etat.faits.has(i)) : null;
      const montre = index => Boolean(aFaire) && index !== undefined && index >= aFaire[0] && index <= aFaire[1];
      const jetonSeul = texte => {
        const jeton = document.createElement("span");
        jeton.textContent = texte;
        jeton.className = `dc-jeton${/^[()×÷+−]$/.test(texte) ? " est-signe" : ""}${/^[()]$/.test(texte) ? " est-parenthese" : ""}`;
        return jeton;
      };
      calcul.replaceChildren(...morceaux.map(m => {
        if (m.groupe) {
          // Entouré, sans son nombre : c'est l'élève qui le calcule.
          const groupe = document.createElement("span");
          groupe.className = "dc-jetons-choisis";
          groupe.append(...m.groupe.map(jetonSeul));
          return groupe;
        }
        const jeton = document.createElement("span");
        jeton.textContent = m.texte;
        const signe = /^[()×÷+−]$/.test(m.texte);
        jeton.className = `dc-jeton${signe ? " est-signe" : ""}${m.trouve ? " est-trouve" : ""}${m.venu ? " est-venu" : ""}${/^[()]$/.test(m.texte) ? " est-parenthese" : ""}${montre(m.index) ? " dc-montre" : ""}`;
        if (!etat.fini && m.index !== undefined) {
          jeton.tabIndex = 0;
          jeton.setAttribute("role", "button");
          jeton.dataset.index = String(m.index);
          jeton.setAttribute("aria-label", `${m.texte} : le calculer en premier`);
        }
        return jeton;
      }));
    }
    function ecrireTraces() {
      trace.replaceChildren(...ecrites.map(t => {
        const b = document.createElement("b");
        b.className = "ok";
        b.textContent = t;
        return b;
      }));
    }
    const MONTRE_TOUCHER = "Touche le calcul qui brille.";
    const consigneCourante = () => (suivi.insiste ? MONTRE_TOUCHER : texteConsigne);
    function leverRefus() {
      clearTimeout(etat.refus);
      etat.refus = 0;
      if (!consigne.classList.contains("est-refus")) return;
      consigne.textContent = consigneCourante();
      consigne.classList.remove("est-refus");
    }
    function refuser() {
      clearTimeout(etat.refus);
      if (suivi.refuse()) {
        figerConsigne(consigne);
        consigne.textContent = consigneCourante();
        consigne.classList.remove("est-refus");
        dessiner();
        annonce.annoncer(consigne.textContent);
        return;
      }
      consigne.textContent = suivi.insiste ? consigneCourante() : texteRefus || texteConsigne;
      consigne.classList.remove("est-refus");
      void consigne.offsetWidth;
      consigne.classList.add("est-refus");
      annonce.annoncer(consigne.textContent);
      etat.refus = setTimeout(leverRefus, 1800);
    }
    // Un jeton touché : dans une accolade pas encore faite, elle se ferme ;
    // ailleurs, refusé.
    function toucher(index) {
      if (etat.fini) return;
      const l = lignes[etat.ligne];
      const k = l.sous.findIndex(([a, b], i) => !etat.faits.has(i) && index >= a && index <= b);
      bloc.dispatchEvent(new CustomEvent("toucher", {bubbles: true, detail: {index, accepte: k >= 0}}));
      if (k < 0) { refuser(); return; }
      leverRefus();
      suivi.accepte(); libererConsigne(consigne);
      consigne.textContent = options.guide ? "Puis touche le calcul qui reste." : texteConsigne;
      etat.faits.add(k);
      etat.etape += 1;
      if (sansReponse) annonce.annoncer(`${texteAccolade(l, k)} : d’abord`);
      else {
        ecrites.push(`${texteAccolade(l, k)} = ${relatif(l.valeurs[k])}`);
        annonce.annoncer(ecrites[ecrites.length - 1]);
      }
      if (etat.faits.size === l.sous.length) {
        if (etat.ligne === lignes.length - 1 || sansReponse) {
          etat.fini = true;
          bloc.classList.add("est-finie");
        } else {
          etat.ligne += 1;
          etat.faits = new Set();
        }
      }
      dessiner();
      ecrireTraces();
      if (etat.fini && typeof surFini === "function") surFini();
    }
    calcul.addEventListener("click", event => {
      const jeton = event.target.closest && event.target.closest(".dc-jeton");
      if (!jeton || jeton.dataset.index === undefined) return;
      toucher(Number(jeton.dataset.index));
    });
    calcul.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const jeton = event.target.closest && event.target.closest(".dc-jeton");
      if (!jeton || jeton.dataset.index === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      toucher(Number(jeton.dataset.index));
    });
    dessiner();
    ecrireTraces();
    return {
      refuserSansGeste() { if (!etat.fini) refuser(); },
      get montre() { return suivi.montre; },
      outil: "toucher",
      element: bloc,
      detruire() {
        clearTimeout(etat.refus);
        annonce.arreter();
      },
      mesurer() {},
      get deborde() { return bloc.scrollWidth > zone.clientWidth + 1; },
      get fini() { return etat.fini; },
      get etape() { return etat.etape; },
      toucher
    };
  }

  // ============================================ modules lot 5 (04/11/2026) :
  // les décimaux du palier 2 (D1, D3, D4).

  // ------------------------------------------- les fractions, comme au cahier
  //
  // Dans un texte de calcul, « 2/10 » s'écrit en fraction : le numérateur,
  // la barre, le dénominateur. `noeudsCalcul` rend les morceaux d'une page ;
  // la case « □ » devient `caseReponse()` — dans « □/10 », elle est le
  // numérateur. Un lecteur d'écran lit « 2 sur 10 ».
  // Modules lot 6 : la case peut être au dénominateur (« 4/7 = 12/□ »).
  // (Lot 3b, fractions égales : « 3/5 = (3 × 4)/(5 × 4) » — un numérateur
  // ou un dénominateur entre parenthèses s'écrit sans elles, sur la fraction.)
  // Lot 7e : le nom d'une fraction, pour les lecteurs d'écran (« 3 quarts »,
  // « 1 demi », « 2 cinquièmes », « 7 vingtièmes ») ; une case : « combien
  // de huitièmes », « 3 parts de combien » ; un calcul entre parenthèses :
  // « 3 × 4 sur 5 × 4 ».
  const UNITES_MOTS = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
  const DIZAINES_MOTS = {2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante"};
  function nombreEnMots(n) {
    if (n <= 16) return UNITES_MOTS[n];
    if (n < 20) return `dix-${UNITES_MOTS[n - 10]}`;
    const dz = Math.floor(n / 10);
    const u = n % 10;
    if (!DIZAINES_MOTS[dz]) return null;
    if (!u) return DIZAINES_MOTS[dz];
    return u === 1 ? `${DIZAINES_MOTS[dz]} et un` : `${DIZAINES_MOTS[dz]}-${UNITES_MOTS[u]}`;
  }
  function ordinalDe(d) {
    if (d === 100) return "centième";
    if (d === 1000) return "millième";
    const mots = nombreEnMots(d);
    if (!mots) return null;
    if (/un$/.test(mots)) return `${mots}ième`;
    if (/cinq$/.test(mots)) return `${mots}uième`;
    if (/neuf$/.test(mots)) return `${mots.slice(0, -1)}vième`;
    return `${mots.replace(/e$/, "")}ième`;
  }
  function nomFraction(numerateur, denominateur) {
    const net = t => String(t).replace(/[\u202f\u00a0 ]/g, "");
    const n = net(numerateur);
    const d = net(denominateur);
    const entier = t => /^\d+$/.test(t);
    const parts = (dd, pluriel) => {
      const v = Number(dd);
      if (v === 2) return pluriel ? "demis" : "demi";
      if (v === 3) return "tiers";
      if (v === 4) return pluriel ? "quarts" : "quart";
      const o = ordinalDe(v);
      return o ? `${o}${pluriel ? "s" : ""}` : null;
    };
    if (entier(d) && (n === "□" || n === "?")) {
      const nom = parts(d, true);
      if (nom) return `combien de ${nom}`;
    }
    if (entier(n) && (d === "□" || d === "?")) return `${Number(n)} parts de combien`;
    if (entier(n) && entier(d)) {
      const nom = parts(d, Number(n) > 1);
      if (nom) return `${Number(n)} ${nom}`;
    }
    return `${sansParentheses(numerateur)} sur ${sansParentheses(denominateur)}`;
  }
  function lireFractions(texte) {
    return String(texte).replace(new RegExp(MOTIF_FRACTION.source, "g"), (tout, n, d) => nomFraction(n, d)).replace(/\//g, " sur ");
  }
  // (Lot 3e-A : une puissance en haut et en bas, « 7⁶/7² », est une
  // fraction aussi — les exposants restent collés à leur nombre ; entre
  // parenthèses, des puissances et « … » : « (10³ × 10⁸) », « (4 × 4 × …
  // × 4) ».)
  // (Lot « la seconde » : la lettre en haut ou en bas — « 𝑥/4 », « 2𝑥/3 »,
  // « 18/𝑥 », « 25/(𝑥 + 3) » ; une parenthèse avec + ou − seulement quand
  // elle a la lettre : « (3 + 4)/7 » d'avant ne change pas.)
  // (Lot « la seconde complète », 15/12/2026 : « (□𝑥 □)/(𝑥 + 1) » — des
  // cases dans le numérateur — et « /(𝑥(𝑥 + 2)) », le dénominateur produit.)
  // (Lot « la première », partie B : « 𝑥³/3 », « □/𝑥² », « □/√𝑥 »,
  // « □/(2𝑥 + 1)² » — la puissance reste dans le dénominateur.)
  const MOTIF_FRACTION = /(√\d+|\d*𝑥[²³]?|\((?:[\d +−□]|𝑥)*𝑥(?:[\d +−□]|𝑥)*\)|\([\d\u202f\u00a0 ×÷?…⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+\)|\d[\d\u202f\u00a0]*[⁰¹²³⁴⁵⁶⁷⁸⁹]*|□|\?)\/(\(𝑥\(𝑥 [+−] \d+\)\)|\d*𝑥[²³]?|√𝑥|\((?:[\d +−]|𝑥)*𝑥(?:[\d +−]|𝑥)*\)[²³]?|\([\d\u202f\u00a0 ×÷?…⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+\)|\d[\d\u202f\u00a0]*\d[⁰¹²³⁴⁵⁶⁷⁸⁹]*|\d[⁰¹²³⁴⁵⁶⁷⁸⁹]*|□|\?)/g;
  const sansParentheses = t => String(t).replace(/^\((.*)\)$/, "$1");
  // Relecture 2b (11/11/2026, remarque 62) : `signes` — dans un calcul qui
  // a une fraction, les signes (=, +, −, ×, ÷) s'écrivent à la taille des
  // fractions (avant : un « = » très grand à côté de « 3/4 »).
  // (Lot « les étoiles qui manquent », 23/12/2026 : LA LETTRE QUI CHANGE.
  // « 4𝑎 = 7 », « 𝑛/4 » — un texte qui n'a qu'une lettre, 𝑎, 𝑦 ou 𝑛, se
  // dessine comme avec 𝑥 (ses fractions, ses racines, ses cases), puis la
  // lettre reprend sa place.)
  const lettreSeule = texte => {
    const vues = String(texte).match(/[𝑥𝑎𝑏𝑦𝑛]/gu);
    return vues && vues[0] !== "𝑥" && vues[0] !== "𝑏" && vues.every(l => l === vues[0]) ? vues[0] : "";
  };
  const versLettre = (noeud, lettre) => {
    if (noeud.nodeType === 3) { if (noeud.textContent.includes("𝑥")) noeud.textContent = noeud.textContent.split("𝑥").join(lettre); }
    else [...noeud.childNodes].forEach(n => versLettre(n, lettre));
    return noeud;
  };
  function noeudsCalcul(texte, options = {}) {
    const lettre = lettreSeule(texte == null ? "" : texte);
    if (!lettre) return noeudsEnX(texte, options);
    return noeudsEnX(String(texte).split(lettre).join("𝑥"), options).map(n => versLettre(n, lettre));
  }
  function noeudsEnX(texte, {caseReponse = null, insecable = t => t, signes = false} = {}) {
    const chaine = String(texte == null ? "" : texte);
    const morceaux = [];
    const petits = signes && new RegExp(MOTIF_FRACTION.source).test(chaine);
    const ecrire = part => {
      if (!petits) { morceaux.push(document.createTextNode(insecable(part))); return; }
      part.split(/([=+−×÷])/).forEach(bout => {
        if (!bout) return;
        if (!/^[=+−×÷]$/.test(bout)) { morceaux.push(document.createTextNode(insecable(bout))); return; }
        const signe = document.createElement("span");
        signe.className = "dc-signe";
        signe.textContent = bout;
        morceaux.push(signe);
      });
    };
    // Lot V2b (retouche B) : « □ < 30/9 < □ » — encadrer, les deux entiers ;
    // ses deux cases sont demandées à part, comme celles d'une fraction à
    // deux cases (« num » : l'entier d'avant, « den » : celui d'après).
    // (Lot « décomposition en deux cases » : « 51/7 = □ + □/7 » — l'entier,
    // puis le reste, au numérateur — et « 31 = □ × 4 + □ » — le quotient,
    // puis le reste — se demandent de même.)
    const propre = chaine.replace(/[\u00a0\u202f]/g, " ");
    // (Lot 5e-B2 : « 56 = □ × □ » — deux nombres des tables.)
    const encadre = /^□ < \d+\/\d+ < □$/.test(propre) || /^\d+\/\d+ = □ \+ □\/\d+$/.test(propre) || /^\d+ = □ × \d+ \+ □$/.test(propre)
      || /^\d+ = □ × □$/.test(propre)
      // (Lot « heures et durées » : « □ h □ min », « □ h □ », « □ min □ s »,
      // « □ j □ h » — la première, puis la deuxième.)
      || /□ (?:h|min|j) □(?: (?:min|s|h))?$/.test(propre)
      // (Lot 4e-B1 : « □ < √17 < □ » — l'entier d'avant, puis celui d'après.)
      || /^□ < √\d+ < □$/.test(propre)
      // (Lot « les étoiles qui manquent » : « Au dixième : □ < 4,37 < □ ».)
      || /^Au dixième : □ < [\d,]+ < □$/.test(propre)
      // (Lot « la seconde » : « √72 = □√□ » — le nombre devant, puis celui
      // sous la racine ; « √50 + √72 = □√□ », pareil.)
      || /^√\d+(?: \+ √\d+)? = □√□$/.test(propre)
      // (Lot 5e-C2b : le calcul littéral — « 3(2𝑥 − 5) = □𝑥 − □ »,
      // « 6𝑥 + 9 = 3(□𝑥 + □) » : le nombre devant 𝑥, puis le nombre seul.)
      || (/𝑥/u.test(propre) && !/□\/□/.test(propre) && (propre.match(/□/g) || []).length === 2)
      // (Lot 3e-A : deux cases, dont une en exposant — « 72 = 2^□ × 3^□ »,
      // « 56 000 = □ × 10^□ » — ou deux facteurs manquants, « 84 = 2² × □ ×
      // □ » : la première, puis la deuxième.)
      || (/\^□/.test(propre) && (propre.match(/□/g) || []).length === 2)
      || /^\d+ = \d+[²³⁴⁵⁶⁷⁸⁹]? × □ × □$/.test(propre)
      // (Lot 3e-B : trois cases et plus — « □𝑥² □𝑥 □ », « 60 partagé en 1 :
      // 2 : 3 → □, □ et □ » — et les deux parts d'un ratio, « → □ et □ » :
      // dans l'ordre du texte.)
      || (!/□\/□/.test(propre) && (propre.match(/□/g) || []).length >= 3)
      || /→ □ et □$/.test(propre)
      // (Lot « la seconde complète » : un point ou un vecteur, « (□ ; □) » ;
      // « (√5 + 1)² = □ □√5 » — le nombre seul, puis le nombre devant la racine.)
      || /\(□ ; □\)$/.test(propre)
      || / = □ □√\d+$/.test(propre)
      // (Lot « la première » : deux nombres dont on connaît la somme et le
      // produit, « somme 6, produit −40 : □ et □ » — le plus petit, puis le plus grand.)
      || / : □ et □$/.test(propre)
      // (Lot « la première », partie C : des degrés aux radians, « 135° =
      // □π/□ » — le nombre devant π, puis le bas.)
      || / = □π\/□$/u.test(propre)
      // (Lot « les petits problèmes » : une heure, une durée, « □ h □ min ».)
      || /(?:^| )□ (?:h|min) □ (?:min|s)$/.test(propre);
    let casesPosees = 0;
    const partieSuivante = () => ["num", "den", "c2", "c3", "c4", "c5"][casesPosees++];
    // (Lot 4e-B1 : deux écritures neuves, pensées pour servir aussi en 3e.
    // LA CASE EN EXPOSANT, « ^□ » : petite et en haut, assez grande pour le
    // doigt (choix de Gwenaël du 05/12, « la case moyenne ») ; « ^? » dans
    // une phrase. LA RACINE, « √81 », « √□ » : le signe dessiné, la barre
    // au-dessus du nombre ou de la case.)
    const caseDe = () => {
      const partie = encadre ? partieSuivante() : undefined;
      return caseReponse ? (partie ? caseReponse(partie) : caseReponse()) : document.createTextNode("□");
    };
    const exposant = contenu => {
      const xp = document.createElement("span");
      xp.className = "dc-xp";
      const e = document.createElement("span");
      e.className = "dc-exp";
      e.append(...[].concat(contenu));
      xp.append(e);
      return xp;
    };
    const racine = contenu => {
      const r = document.createElement("span");
      r.className = "dc-rac";
      const lu = document.createElement("span");
      lu.className = "sr-only";
      lu.textContent = "racine carrée de ";
      const sig = document.createElement("span");
      sig.className = "dc-rac-sig";
      sig.setAttribute("aria-hidden", "true");
      // (Lot « racines d'un seul tenant », 19/12/2026, remarque de Gwenaël :
      // « la barre dessinée à part, ça fait deux trucs séparés ». Le signe
      // et la barre sont UN SEUL trait : le chemin file vers la droite bien
      // au-delà du signe, et la racine le coupe au bout de ce qu'elle couvre
      // (.dc-rac, overflow-x: clip) — comme le symbole d'un livre de maths.)
      sig.innerHTML = '<svg viewBox="0 0 62 100" preserveAspectRatio="none" focusable="false"><path d="M3 60 L15 52 L31 95 L57 5 L100000 5" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="miter" stroke-miterlimit="3" stroke-linecap="butt" vector-effect="non-scaling-stroke"/></svg>';
      const sous = document.createElement("span");
      sous.className = "dc-rac-sous";
      sous.append(contenu);
      r.append(lu, sig, sous);
      return r;
    };
    // (Lot « la seconde complète » : « AB⃗ », « u⃗ » — les lettres, une
    // flèche dessinée au-dessus, .dc-vec.)
    const vecteur = lettres => {
      const v = document.createElement("span");
      v.className = "dc-vec";
      v.textContent = lettres;
      const lu = document.createElement("span");
      lu.className = "sr-only";
      lu.textContent = "vecteur ";
      return [lu, v];
    };
    const ajouterTexte = t => {
      if (!t) return;
      // (Lot « la première », partie B : un exposant qui a une lettre,
      // « e^(2𝑥 + 1) », « e^(□𝑥 □) » — en haut, en petit, ses cases dedans.)
      if (/\^\([^()]*\)/.test(t)) {
        t.split(/\^\(([^()]*)\)/).forEach((bout, i) => {
          if (i % 2 === 0) { ajouterTexte(bout); return; }
          const k = morceaux.length;
          ajouterCases(bout);
          morceaux.push(exposant(morceaux.splice(k)));
        });
        return;
      }
      if (/\u20d7/.test(t)) {
        // (« ‖u⃗‖ » d'un seul tenant : dans une phrase, la ligne ne se coupe
        // pas avant la 2e barre.)
        t.split(/(‖[A-Za-z]{1,2}\u20d7‖|[A-Za-z]{1,2}\u20d7)/).forEach((bout, i) => {
          if (i % 2 === 0) { ajouterTexte(bout); return; }
          const [, norme, lettres] = /^(‖?)([A-Za-z]+)/.exec(bout);
          if (!norme) { morceaux.push(...vecteur(lettres)); return; }
          const tout = document.createElement("span");
          tout.style.whiteSpace = "nowrap";
          tout.append(norme, ...vecteur(lettres), norme);
          morceaux.push(tout);
        });
        return;
      }
      if (/\^[□?]|√/.test(t)) {
        // (Lot « racines d'un seul tenant » : « √𝑥 » aussi — la barre
        // couvre le 𝑥 ; avant, c'était le « √ » de la police, sans barre.)
        // (Correctif « √((−10)²) », 16/12 : une paire de parenthèses DANS
        // celles de la racine, « √((−7)²) » — la barre couvre « (−7)² ».
        // Avant, ce texte ne se découpait pas : tout le reste du calcul,
        // « = » et la case compris, passait sous la barre. Seuls les
        // morceaux découpés (rangs impairs) sont des racines.)
        t.split(/(\^□|\^\?|√\((?:[^()□]|\([^()□]*\))*\)|√(?:□|𝑥|\d[\d\u202f\u00a0]*\d|\d|[abΔ?](?![A-Za-zà-ÿ])))/).forEach((bout, i) => {
          if (!bout) return;
          if (i % 2 === 0) ajouterCases(bout);
          else if (bout === "^□") morceaux.push(exposant(caseDe()));
          else if (bout === "^?") morceaux.push(exposant(document.createTextNode("?")));
          else if (bout.startsWith("√(")) morceaux.push(racine(document.createTextNode(insecable(bout.slice(2, -1)))));
          else morceaux.push(racine(bout === "√□" ? caseDe() : document.createTextNode(insecable(bout.slice(1)))));
        });
        return;
      }
      ajouterCases(t);
    };
    // (Lot « la seconde » : « √(5 × 20) » — la barre couvre « 5 × 20 » ; un
    // « √ » qui reste, quel qu'il soit, s'écrit tel quel : avant, ce morceau
    // repassait sans fin par ajouterTexte.)
    const ajouterCases = t => {
      const parts = t.split("□");
      parts.forEach((part, i) => {
        if (part) ecrire(part);
        if (i < parts.length - 1) {
          const partie = encadre ? partieSuivante() : undefined;
          morceaux.push(caseReponse ? (partie ? caseReponse(partie) : caseReponse()) : document.createTextNode("□"));
        }
      });
    };
    let dernier = 0;
    for (const m of chaine.matchAll(MOTIF_FRACTION)) {
      ajouterTexte(chaine.slice(dernier, m.index));
      const fraction = document.createElement("span");
      fraction.className = "dc-frac";
      // Lot 7e : sans case à remplir, la fraction se lit par son nom
      // (« 3 quarts ») ; les chiffres affichés sont cachés au lecteur d'écran.
      const avecCase = Boolean(caseReponse) && (m[1].includes("□") || m[2] === "□");
      // Lot 6 « fraction à deux cases » : « □/□ », la fraction est la
      // réponse ; ses deux cases sont demandées à part, « num » et « den ».
      const deuxCases = m[1] === "□" && m[2] === "□";
      if (avecCase && deuxCases) fraction.classList.add("dc-frac-cases");
      const num = document.createElement("span");
      num.className = "dc-frac-num";
      if (m[1] === "□" && caseReponse) num.append(deuxCases ? caseReponse("num") : encadre ? caseReponse(partieSuivante()) : caseReponse());
      // (Lot « la seconde complète » : « (□𝑥 □)/(𝑥 + 1) », les cases dans
      // le numérateur, dans l'ordre du texte.)
      else if (m[1].includes("□") && caseReponse) { const k = morceaux.length; ajouterCases(sansParentheses(m[1])); num.append(...morceaux.splice(k)); }
      else if (/^√(?:𝑥|\d+)$/.test(m[1])) num.append(racine(document.createTextNode(insecable(m[1].slice(1)))));
      else num.textContent = insecable(sansParentheses(m[1]));
      const sur = document.createElement("span");
      sur.className = "sr-only";
      sur.textContent = " sur ";
      const den = document.createElement("span");
      den.className = "dc-frac-den";
      if (m[2] === "□" && caseReponse) den.append(deuxCases ? caseReponse("den") : caseReponse());
      // (Lot « racines d'un seul tenant » : « □/√𝑥 », « 1/√5 » — la racine
      // du bas est dessinée, sa barre au-dessus.)
      else if (/^√(?:𝑥|\d+)$/.test(m[2])) den.append(racine(document.createTextNode(insecable(m[2].slice(1)))));
      else den.textContent = insecable(sansParentheses(m[2]));
      if (avecCase) fraction.append(num, sur, den);
      else {
        num.setAttribute("aria-hidden", "true");
        den.setAttribute("aria-hidden", "true");
        sur.textContent = nomFraction(m[1], m[2]);
        fraction.append(num, sur, den);
      }
      // Lot 6 : « 5 ÷ 6 = 5/6 » — un texte soudé à la fraction par une
      // espace insécable (« =\u00a0 ») ne s'en sépare pas en fin de ligne.
      const avant = morceaux[morceaux.length - 1];
      // (Dans un texte seulement — une bulle, une consigne — : un calcul à
      // l'écran tient déjà sur une ligne.)
      if (!caseReponse && avant && avant.nodeType === 3 && /\u00a0$/.test(avant.textContent)) {
        const t = avant.textContent;
        const coupe = Math.max(t.lastIndexOf(" "), t.lastIndexOf("\u202f")) + 1;
        const soude = document.createElement("span");
        soude.className = "dc-soude";
        soude.append(document.createTextNode(t.slice(coupe)), fraction);
        if (coupe > 0) avant.textContent = t.slice(0, coupe);
        else morceaux.pop();
        morceaux.push(soude);
      } else morceaux.push(fraction);
      dernier = m.index + m[0].length;
    }
    ajouterTexte(chaine.slice(dernier));
    // (Lot « racines d'un seul tenant », 19/12/2026 : la racine ne se
    // sépare pas de ce qui la touche — « (√a)² », « 4√𝑥 », « 2√3. » — : la
    // ligne ne se coupe plus entre « ( » et la racine. Les lettres collées
    // avant et après passent avec elle dans un .dc-soude.)
    for (let i = 0; i < morceaux.length; i += 1) {
      const r = morceaux[i];
      if (!(r.nodeType === 1 && /(^| )dc-rac( |$)/.test(r.className || ""))) continue;
      const avant = morceaux[i - 1], apres = morceaux[i + 1];
      const debut = avant && avant.nodeType === 3 ? (avant.textContent.match(/[^ \u00a0\u202f]*$/) || [""])[0] : "";
      const fin = apres && apres.nodeType === 3 ? (apres.textContent.match(/^[^ \u00a0\u202f]*/) || [""])[0] : "";
      // (Relecture Codex du 19/12 : « 2√3(√3 − 5) » — la 2e racine rejoint
      // le morceau soudé juste avant quand rien ne les sépare.)
      if (avant && avant.nodeType === 1 && /(^| )dc-soude( |$)/.test(avant.className || "") && avant.lastChild && avant.lastChild.nodeType === 3 && /[^ \u00a0\u202f]$/.test(avant.lastChild.textContent)) {
        avant.append(r);
        if (fin) { avant.append(document.createTextNode(fin)); if (fin === apres.textContent) morceaux.splice(i + 1, 1); else apres.textContent = apres.textContent.slice(fin.length); }
        morceaux.splice(i, 1);
        i -= 1;
        continue;
      }
      if (!debut && !fin) continue;
      const soude = document.createElement("span");
      soude.className = "dc-soude";
      if (debut) soude.append(document.createTextNode(debut));
      soude.append(r);
      if (fin) soude.append(document.createTextNode(fin));
      let k = i;
      if (fin) { if (fin === apres.textContent) morceaux.splice(i + 1, 1); else apres.textContent = apres.textContent.slice(fin.length); }
      if (debut) { if (debut === avant.textContent) { morceaux.splice(i - 1, 1); k = i - 1; } else avant.textContent = avant.textContent.slice(0, -debut.length); }
      morceaux[k] = soude;
      i = k;
    }
    return morceaux;
  }
  // Un texte écrit dans un élément, ses fractions dessinées.
  function ecrireTexte(element, texte, options = {}) {
    element.replaceChildren(...noeudsCalcul(texte, options));
    return element;
  }

  // « À retenir » (relecture 1, 05/11/2026) : la règle en phrase, puis le
  // calcul seul sur sa ligne. « Pour passer la dizaine, …, puis j'ajoute
  // le reste : 47 + 8 = 47 + 3 + 5 = 55. » → {phrase: « Pour passer la
  // dizaine, …, puis j'ajoute le reste. », calcul: « 47 + 8 = 47 + 3 + 5 =
  // 55 »}. Seulement quand ce qui suit le dernier « : » est un calcul et
  // rien d'autre (des nombres, des signes, « moitié de », « double de »),
  // et que la phrase n'en a pas déjà un ; sinon null (le bilan reste tel
  // quel). Un bilan qui n'est qu'un calcul (M12 : « 96 ÷ 8 = 80 ÷ 8 + 16 ÷
  // 8 = 10 + 2 = 12. ») : {phrase: "", calcul}.
  function bilanEnDeux(texte) {
    const seul = String(texte || "").replace(/\.$/, "");
    // (Lot 7b : « double de 13,6 = 27,2 » est un calcul seul.)
    if (seul.includes("=") && !/[A-Za-zÀ-ÖØ-öø-ÿ’:.;]/.test(seul.replace(/\d[.,]\d/g, "").replace(/\b(moitié|double) de\b/gi, ""))) return {phrase: "", calcul: seul};
    const m = /^(.*\S)[\s\u00a0\u202f]+:[\s\u00a0\u202f]+([^:]*)$/.exec(String(texte || ""));
    if (!m) return null;
    const phrase = m[1];
    const calcul = m[2].replace(/\.$/, "");
    if (phrase.includes("=") || !calcul.includes("=") || /[.;]/.test(calcul.replace(/\d[.]\d/g, ""))) return null;
    if (/[A-Za-zÀ-ÖØ-öø-ÿ’]/.test(calcul.replace(/\b(moitié|double) de\b/gi, ""))) return null;
    return {phrase: `${phrase}.`, calcul};
  }
  // Un calcul écrit dans une phrase ne se coupe pas en fin de ligne (« 18 ÷
  // 2 ⏎ = 9 ») : les espaces autour de ses signes deviennent insécables.
  function souderCalculs(texte) {
    return String(texte || "").replace(/([\d)])[ \u00a0]([×÷+−=])[ \u00a0](?=[\d(])/g, "$1\u00a0$2\u00a0");
  }

  // Une fraction en SVG, écrite comme sur le cahier : le numérateur, la
  // barre, le dénominateur. `num` peut être « ? » (la case à trouver).
  // `dans` : la largeur de la part où elle est écrite. Sa barre garde un vrai
  // espace de chaque côté (Gwenaël, 25/12/2026 : celles des douzièmes se
  // touchaient et coupaient tout le rectangle en deux).
  const barreDansLaPart = (w, chiffres, taille, dans) => (dans ? Math.min(w, Math.max(chiffres * taille * .6, dans * .68 - 2)) : w);
  function fractionSvg(x, y, num, den, {taille = 20, encre = "#143451", cherche = false, dans = 0} = {}) {
    const n = String(num);
    const d = String(den);
    const long = Math.max(n.length, d.length);
    const w = barreDansLaPart(long * taille * .62 + 6, long, taille, dans);
    return `<text x="${x}" y="${y - 5}" text-anchor="middle" font-size="${taille}" font-weight="700" fill="${cherche && n === "?" ? "#0755b8" : encre}">${n}</text>`
      + `<line x1="${x - w / 2}" y1="${y}" x2="${x + w / 2}" y2="${y}" stroke="${encre}" stroke-width="2.2" stroke-linecap="round"/>`
      + `<text x="${x}" y="${y + taille + 1}" text-anchor="middle" font-size="${taille}" font-weight="700" fill="${cherche && d === "?" ? "#0755b8" : encre}">${d}</text>`;
  }
  // Un morceau de calcul écrit dans un dessin : « 2/10 » en fraction, le
  // reste en texte (« + », « 0,3 », « 4 »).
  function morceauSvg(x, y, texte, opts = {}) {
    const m = /^([−+] )?(\d[\d\u202f\u00a0]*|\?)\/(\d[\d\u202f\u00a0]*|\?)$/.exec(String(texte));
    const taille = opts.taille || 20;
    const encre = opts.encre || "#143451";
    if (!m) return `<text x="${x}" y="${y + 7}" text-anchor="middle" font-size="${taille}" font-weight="700" fill="${encre}">${texte}</text>`;
    const large = Math.max(m[2].length, m[3].length) * taille * .62 + 6;
    const signe = m[1] ? `<text x="${x - large / 2 - 4}" y="${y + 7}" text-anchor="middle" font-size="${taille}" font-weight="700" fill="${encre}">${m[1].trim()}</text>` : "";
    return signe + fractionSvg(x + (m[1] ? 8 : 0), y, m[2], m[3], opts);
  }

  // --------------------------------------------- le tableau de numération (D1, D4)
  //
  // Des lignes de chiffres rangées dans les colonnes (unités, dixièmes…),
  // comme une addition posée : chaque morceau du calcul sur sa ligne, son
  // écriture à gauche (« 2/10 », « + 0,3 »), puis un trait et la ligne du
  // résultat. La virgule : un trait rouge entre les unités et les dixièmes,
  // du haut en bas.
  //   o : {lignes: [{nombre, unite (le rang de son chiffre des unités : −1
  //        pour « 3 dixièmes »), texte, cherche (ses chiffres sont « ? » :
  //        J'écris de D4, « 3/100 = 0,03 » les écrit), trouvee (écrits par
  //        l'élève, en vert)}], resultat: {nombre, unite, texte},
  //        inconnue (la ligne du résultat est à trouver : « ? »), garder (les
  //        rangs du résultat qui restent écrits, en gris : D4, ce qui ne
  //        change pas), trouves (J'écris : les rangs déjà écrits par l'élève),
  //        retenue (le rang, ou les rangs, qui reçoivent une retenue : un
  //        petit « 1 » rouge au-dessus du trait), colonnes (les rangs,
  //        sinon ceux des nombres)}
  // Serré en hauteur : au téléphone, le tableau partage la place avec le
  // calcul, la touche « , » et le pavé.
  const NUMERATION = Object.freeze({colonne: 56, ecart: 5, bord: 4, titre: 22, rangee: 38, texte: 80, interligne: 4});
  function rangsDe(nombreDonne, unite = 0) {
    const rangs = new Map();
    chiffresParRang(nombreDonne).forEach((chiffre, rang) => rangs.set(rang + unite, chiffre));
    return rangs;
  }
  function planNumeration(o) {
    const lignes = o.lignes.map(l => ({texte: l.texte, rangs: rangsDe(l.nombre, l.unite || 0), cherche: Boolean(l.cherche), trouvee: Boolean(l.trouvee)}));
    const resultat = {texte: o.resultat.texte || "", rangs: rangsDe(o.resultat.nombre, o.resultat.unite || 0)};
    const tous = [0, -1, ...lignes.flatMap(l => [...l.rangs.keys()]), ...resultat.rangs.keys()];
    const colonnes = o.colonnes ? o.colonnes.slice() : [];
    if (!o.colonnes) for (let r = Math.max(...tous); r >= Math.min(...tous); r -= 1) colonnes.push(r);
    const retenues = o.retenue === undefined || o.retenue === null ? [] : [].concat(o.retenue);
    return {lignes, resultat, colonnes, retenues};
  }
  function tableauNumeration(o) {
    const plan = planNumeration(o);
    const {colonne: C, ecart: E, bord: B, titre: T, rangee: R, texte: TX, interligne: I} = NUMERATION;
    const n = plan.colonnes.length;
    const x0 = B + TX;
    const W = x0 + n * C + (n - 1) * E + B;
    const x = rang => x0 + plan.colonnes.indexOf(rang) * (C + E);
    const yLigne = i => T + 6 + i * (R + I);
    const yTrait = yLigne(plan.lignes.length) + 2;
    const yRes = yTrait + 8;
    const H = yRes + R + 3;
    let s = `<svg class="dc-numeration" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${decrireNumeration(o, plan)}">`;
    plan.colonnes.forEach(rang => {
      const nom = RANGS[rang];
      const cx = x(rang) + C / 2;
      const coupure = nom.indexOf(" de ");
      s += `<rect x="${x(rang)}" y="0" width="${C}" height="${T}" rx="7" fill="#e3ecf2"/>`;
      s += coupure > 0
        ? `<text x="${cx}" y="10" text-anchor="middle" font-size="9" fill="#2c4a63">${nom.slice(0, coupure)}</text><text x="${cx}" y="19" text-anchor="middle" font-size="9" fill="#2c4a63">${nom.slice(coupure + 1)}</text>`
        : `<text x="${cx}" y="15.5" text-anchor="middle" font-size="${nom.length > 8 ? 10.5 : 11.5}" fill="#2c4a63">${nom}</text>`;
    });
    // (Lot « les derniers ? », 23/12 : la cellule cherchée est vide ; en
    // J'écris, la ligne qui vaut la réponse — `o.remplir`, « l0 » ou « res »
    // — se remplit chiffre après chiffre pendant la frappe, comme le
    // tableau à flèches.)
    const cellule = (rang, y, chiffre, etat, ordre = null) => {
      if (chiffre === "?") {
        return `<rect data-cherche="" x="${x(rang) + 1}" y="${y}" width="${C - 2}" height="${R}" rx="8" fill="#fff" stroke="#0755b8" stroke-width="2.5"/>`
          // (Sans `ordre`, un texte vide quand même : les miroirs V9 de l'aide
          // le trouvent juste après son cadre.)
          + `<text${ordre !== null ? ` class="dc-tf-a-remplir" data-ordre="${ordre}"` : ""} x="${x(rang) + C / 2}" y="${y + R / 2 + 9}" text-anchor="middle" font-size="26" font-weight="700" fill="#0755b8"></text>`;
      }
      const fond = etat === "trouve" ? "#e5f7eb" : etat === "garde" ? "#eef2f5" : "#fff";
      const bord = etat === "cherche" ? "#0755b8" : etat === "trouve" ? "#147447" : etat === "garde" ? "#8a9caa" : "#143451";
      const encre = etat === "trouve" ? "#147447" : etat === "cherche" ? "#0755b8" : etat === "garde" ? "#5b7286" : "#143451";
      return `<rect x="${x(rang) + 1}" y="${y}" width="${C - 2}" height="${R}" rx="8" fill="${fond}" stroke="${bord}" stroke-width="${etat === "cherche" || etat === "trouve" ? 2.5 : 1.6}"/>`
        + (chiffre ? `<text x="${x(rang) + C / 2}" y="${y + R / 2 + (chiffre === "?" ? 7 : 9)}" text-anchor="middle" font-size="${chiffre === "?" ? 20 : 26}"${etat === "trouve" ? ' font-weight="700"' : ""} fill="${encre}">${chiffre}</text>` : "");
    };
    plan.lignes.forEach((l, i) => {
      const y = yLigne(i);
      s += morceauSvg(B + TX / 2 + 2, y + R / 2 - 1, l.texte, {taille: 16});
      plan.colonnes.forEach(rang => {
        if (!l.rangs.has(rang)) return;
        const etat = l.trouvee ? "trouve" : l.cherche ? "cherche" : "";
        const ordre = o.remplir === `l${i}` ? [...l.rangs.keys()].sort((p, q) => q - p).indexOf(rang) : null;
        s += cellule(rang, y, l.cherche && !l.trouvee ? "?" : l.rangs.get(rang), etat, ordre);
      });
    });
    s += `<line x1="${x0 - 10}" y1="${yTrait}" x2="${W - B}" y2="${yTrait}" stroke="#143451" stroke-width="3" stroke-linecap="round"/>`;
    // (F1, lot 6b : « 3/? » devient « 3/100 », en vert, quand l'élève l'a trouvé.)
    if (plan.resultat.texte) s += morceauSvg(B + TX / 2 + 2, yRes + R / 2 - 1, plan.resultat.texte, Object.assign({taille: 16, cherche: true}, o.resultat.trouve ? {encre: "#147447"} : {}));
    const garder = new Set(o.garder || []);
    const trouves = new Set(o.trouves || []);
    plan.resultat.rangs.forEach((chiffre, rang) => {
      if (!plan.colonnes.includes(rang)) return;
      const etat = !o.inconnue ? "" : trouves.has(rang) ? "trouve" : garder.has(rang) ? "garde" : "cherche";
      // (Les chiffres tapés vont à leur rang : « 0,5 » écrit son 5 dans les
      // dixièmes — l'ordre est celui du chiffre dans le nombre attendu.)
      const attendus = o.remplir === "res" ? rangsDe(o.remplirNombre !== undefined ? o.remplirNombre : o.resultat.nombre) : null;
      const ordre = attendus && attendus.get(rang) === chiffre ? [...attendus.keys()].sort((p, q) => q - p).indexOf(rang) : null;
      s += cellule(rang, yRes, etat === "cherche" ? "?" : chiffre, etat, ordre);
    });
    // La retenue : un petit « 1 » rouge, en haut à droite de sa colonne,
    // juste au-dessus du trait.
    plan.retenues.filter(rang => plan.colonnes.includes(rang)).forEach(rang => {
      s += `<circle cx="${x(rang) + C - 8}" cy="${yTrait - 6}" r="7.5" fill="#fff" stroke="#c62828" stroke-width="2"/><text x="${x(rang) + C - 8}" y="${yTrait - 1.5}" text-anchor="middle" font-size="12" font-weight="700" fill="#c62828">1</text>`;
    });
    // La virgule : un trait rouge entre les unités et les dixièmes.
    if (plan.colonnes.includes(0) && plan.colonnes.includes(-1)) {
      const xv = x(0) + C + E / 2;
      s += `<line x1="${xv}" y1="${T + 4}" x2="${xv}" y2="${H - 2}" stroke="#c62828" stroke-width="3.5" stroke-linecap="round"/>`;
    }
    return s + "</svg>";
  }
  // Le même tableau, en mots (sans la réponse quand elle est cherchée).
  function decrireNumeration(o, plan = planNumeration(o)) {
    const lire = rangs => [...rangs.entries()].map(([rang, chiffre]) => `${chiffre} aux ${RANGS[rang].toLowerCase()}`).join(", ");
    const ecrit = texte => lireFractions(texte);
    const lignes = plan.lignes.map(l => `${ecrit(l.texte)} : ${l.cherche && !l.trouvee ? "à écrire" : lire(l.rangs)}`).join(" ; ");
    const retenue = plan.retenues.length ? ` Une retenue aux ${plan.retenues.map(rang => RANGS[rang].toLowerCase()).join(" et aux ")}.` : "";
    if (!o.inconnue) return `Tableau de numération. ${lignes}.${retenue} En bas, ${lire(plan.resultat.rangs)}.`;
    const connus = new Set([...(o.garder || []), ...(o.trouves || [])]);
    const deja = [...plan.resultat.rangs.entries()].filter(([rang]) => connus.has(rang));
    const tout = deja.length === plan.resultat.rangs.size;
    if (tout) return `Tableau de numération. ${lignes}.${retenue} En bas, ${lire(plan.resultat.rangs)}.`;
    const bas = deja.length ? `En bas : ${lire(new Map(deja))}, le reste à trouver.` : "En bas, le nombre à trouver.";
    return `Tableau de numération. ${lignes}.${retenue} ${bas}`;
  }

  // --------------------------------------------------- le carré de 100 (D1)
  //
  // Une unité = un carré partagé en 100 petits carrés : une bande (une
  // colonne de 10) est un dixième, un petit carré un centième. Les unités
  // entières sont des carrés pleins ; le dernier carré est colorié en
  // partie (les dixièmes, puis les centièmes dans la colonne suivante).
  // Aucun chiffre dessus : c'est un dessin à lire. Le bleu des carrés
  // coloriés est un gris moyen à l'impression.
  //   o : {unites, dixiemes, centiemes}
  const CARRE = Object.freeze({cote: 100, ecart: 14, marge: 6, plein: "#5d86c8", clair: "#fff", trait: "#143451"});
  function carreSvg(x, y, cote, pleines, centiemes, {grille = true} = {}) {
    const c = cote / 10;
    let s = `<rect x="${x}" y="${y}" width="${cote}" height="${cote}" fill="${CARRE.clair}"/>`;
    if (pleines) s += `<rect x="${x}" y="${y}" width="${pleines * c}" height="${cote}" fill="${CARRE.plein}"/>`;
    if (centiemes) s += `<rect x="${x + pleines * c}" y="${y}" width="${c}" height="${centiemes * c}" fill="${CARRE.plein}"/>`;
    if (grille) {
      for (let k = 1; k < 10; k += 1) {
        s += `<line x1="${x + k * c}" y1="${y}" x2="${x + k * c}" y2="${y + cote}" stroke="${CARRE.trait}" stroke-width="1.1" opacity=".9"/>`;
        s += `<line x1="${x}" y1="${y + k * c}" x2="${x + cote}" y2="${y + k * c}" stroke="${CARRE.trait}" stroke-width=".5" opacity=".45"/>`;
      }
    }
    return s + `<rect x="${x}" y="${y}" width="${cote}" height="${cote}" fill="none" stroke="${CARRE.trait}" stroke-width="2.4"/>`;
  }
  // Décision du 04/11 (planche choix-4) : l'unité EST le grand carré —
  // les unités entières sont des carrés de la même taille que le carré
  // entamé, jamais plus petites (la fiche ne propose le carré que pour une
  // partie entière de 0 à 3 : quatre carrés au plus, sur une rangée).
  // (Lot 9, F1-2 : 1/4 et 3/4 de 100 — le carré coupé en 4 blocs de 25 d'un
  // trait épais, les `quarts` premiers coloriés.)
  function carreQuartsSvg(x, y, cote, quarts) {
    const m = cote / 2;
    let s = carreSvg(x, y, cote, 0, 0);
    [[0, 0], [1, 0], [0, 1], [1, 1]].slice(0, quarts).forEach(([i, j]) => {
      s += `<rect x="${x + i * m}" y="${y + j * m}" width="${m}" height="${m}" fill="${FRACTIONS.bleu}"/>`;
      for (let k = 1; k < 5; k += 1) s += `<path d="M${x + i * m + k * cote / 10} ${y + j * m} v${m} M${x + i * m} ${y + j * m + k * cote / 10} h${m}" stroke="${CARRE.trait}" stroke-width="1.2"/>`;
    });
    return s + `<path d="M${x + m} ${y - 3} v${cote + 6} M${x - 3} ${y + m} h${cote + 6}" stroke="${CARRE.trait}" stroke-width="5"/><rect x="${x}" y="${y}" width="${cote}" height="${cote}" fill="none" stroke="${CARRE.trait}" stroke-width="4"/>`;
  }
  function carreCent(o) {
    const unites = o.unites || 0;
    const reste = (o.dixiemes || 0) > 0 || (o.centiemes || 0) > 0;
    const M = CARRE.marge;
    // `places` (lot 3c) : la place de plusieurs carrés dès le début (5/2 =
    // □/100 : trois carrés, même vides), pour que rien ne bouge.
    const nb = Math.max(1, unites + (reste ? 1 : 0), o.places || 0);
    const parRangee = nb > 5 ? Math.ceil(nb / 2) : nb;
    const rangees = Math.ceil(nb / parRangee);
    const cote = CARRE.cote;
    const W = parRangee * cote + (parRangee - 1) * CARRE.ecart + 2 * M;
    const H = rangees * cote + (rangees - 1) * CARRE.ecart + 2 * M;
    let s = `<svg class="dc-carre" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${decrireCarre(o)}">`;
    for (let k = 0; k < nb; k += 1) {
      const plein = k < unites;
      const x = M + (k % parRangee) * (cote + CARRE.ecart);
      const y = M + Math.floor(k / parRangee) * (cote + CARRE.ecart);
      s += o.quarts ? carreQuartsSvg(x, y, cote, o.quarts) : carreSvg(x, y, cote, plein ? 10 : o.dixiemes || 0, plein ? 0 : o.centiemes || 0);
      // (Lot 5e-C1 : `parts` — le carré coupé en demis ou en
      // cinquièmes, d'un trait épais : 1,2 = 6/5, chaque cinquième fait 20
      // petits carrés.)
      if (o.parts === 2 || o.parts === 5) for (let p = 1; p < o.parts; p += 1) s += `<line x1="${x + p * cote / o.parts}" y1="${y - 3}" x2="${x + p * cote / o.parts}" y2="${y + cote + 3}" stroke="${CARRE.trait}" stroke-width="4"/>`;
    }
    return s + "</svg>";
  }
  function decrireCarre(o) {
    const morceaux = [];
    if (o.quarts) return `Un carré de 100 petits carrés, coupé en 4 quarts : ${accorder(o.quarts, "quart colorié", "quarts coloriés")}.`;
    if (o.unites) morceaux.push(accorder(o.unites, "carré entier", "carrés entiers"));
    if (o.dixiemes) morceaux.push(accorder(o.dixiemes, "bande", "bandes"));
    if (o.centiemes) morceaux.push(accorder(o.centiemes, "petit carré", "petits carrés"));
    return `Carrés de 100 : un carré entier est une unité, une bande un dixième, un petit carré un centième. Colorié : ${morceaux.join(", ") || "rien"}.`;
  }

  // La règle du carré à colorier, sans page (testée par node --test) : un
  // toucher colorie la bande suivante tant qu'il manque des dixièmes, puis
  // le petit carré suivant ; tout colorié, il est refusé (« de trop »).
  // Rend le nouvel état, ou null pour un refus.
  function carreGeste(etat, voulu) {
    if (etat.dixiemes === voulu.dixiemes && etat.centiemes === voulu.centiemes) return null;
    return etat.dixiemes < voulu.dixiemes ? {dixiemes: etat.dixiemes + 1, centiemes: etat.centiemes} : {dixiemes: etat.dixiemes, centiemes: etat.centiemes + 1};
  }

  // Le carré de 100 à colorier (D1, Je manipule) : les unités sont déjà
  // là, à gauche, des carrés pleins DE LA MÊME TAILLE (décision du 04/11) ;
  // dans le carré à colorier, chaque toucher colorie la
  // bande suivante (un dixième), puis, les dixièmes faits, le petit carré
  // suivant (un centième). Le geste est forcé (on ne colorie pas une case à
  // la fois au hasard) ; une fois tout colorié, un toucher de plus ne
  // change rien. Au bout, l'appli écrit le calcul.
  //   options : {unites, dixiemes, centiemes, consigne, traces, surFini}
  // Au clavier : Entrée ou Espace sur le grand carré.
  function carreManip(zone, options) {
    const {unites = 0, dixiemes = 0, centiemes = 0, consigne: texteConsigne, traces = [], surFini = null, sansReponse = false} = options;
    const etat = {dixiemes: 0, centiemes: 0, fini: false, refus: 0, etape: 0};
    const suivi = suiviRefus(options.guide === true);
    compteurAides += 1;
    const bloc = document.createElement("div");
    bloc.className = "dc-carre-manip";
    const consigne = document.createElement("p");
    consigne.className = "consigne";
    consigne.id = `dc-consigne-${compteurAides}`;
    ecrireTexte(consigne, texteConsigne);
    const scene = document.createElement("div");
    scene.className = "dc-carre-scene";
    // Les unités : des carrés pleins, de la taille du carré à colorier.
    scene.style.setProperty("--n", String(unites + 1));
    scene.classList.toggle("deux-rangees", unites + 1 >= 3);
    const petits = Array.from({length: unites}, () => {
      const unite = document.createElement("div");
      unite.className = "dc-carre-unite";
      unite.setAttribute("role", "img");
      unite.setAttribute("aria-label", "Un carré entier : une unité");
      unite.innerHTML = `<svg viewBox="0 0 204 204">${carreSvg(2, 2, 200, 10, 0)}</svg><b class="dc-carre-nombre" aria-hidden="true">1</b>`;
      return unite;
    });
    const grand = document.createElement("div");
    grand.className = "dc-carre-grand";
    grand.tabIndex = 0;
    grand.setAttribute("role", "button");
    grand.setAttribute("aria-describedby", consigne.id);
    const trace = document.createElement("p");
    trace.className = "dc-trace";
    trace.setAttribute("role", "status");
    trace.setAttribute("aria-live", "polite");
    const annonce = zoneAnnonce();
    scene.append(...petits, grand);
    bloc.append(consigne, scene, trace, annonce);
    zone.replaceChildren(bloc);

    const compte = () => [etat.dixiemes ? accorder(etat.dixiemes, "dixième", "dixièmes") : "", etat.centiemes ? accorder(etat.centiemes, "centième", "centièmes") : ""].filter(Boolean).join(" et ");
    // Lot « les dixièmes s'écrivent » (planche N1 validée par Gwenaël le
    // 18/12/2026, « 1,7 est une notation ») : « 1 » sous chaque carré plein,
    // et sous le carré à colorier le nombre colorié, à chaque toucher :
    // 0,1 ; 0,2 ; … (puis 0,71 ; 0,72 ; … pour les centièmes).
    const ecrit = () => {
      const n = etat.dixiemes * 10 + etat.centiemes;
      if (!n) return "";
      if (n >= 100) return "1";
      return `0,${String(n).padStart(2, "0").replace(/0$/, "")}`;
    };
    function dessiner() {
      grand.innerHTML = `<svg viewBox="0 0 204 204">${carreSvg(2, 2, 200, etat.dixiemes, etat.centiemes)}</svg><b class="dc-carre-nombre" aria-hidden="true">${ecrit()}</b>`;
      grand.setAttribute("aria-label", etat.fini ? `Carré de 100 : ${compte()} coloriés.` : `Carré de 100${etat.dixiemes || etat.centiemes ? ` : ${compte()} coloriés` : ""}. Touche pour colorier.`);
      const pilule = document.createElement("b");
      if (sansReponse) {
        // Rien sous le carré : l'élève compte ce qu'il a colorié.
      } else if (etat.fini && traces.length) {
        pilule.className = "ok";
        ecrireTexte(pilule, traces[traces.length - 1].texte);
      } else if (etat.dixiemes || etat.centiemes) {
        pilule.className = "ici";
        pilule.textContent = `${compte()}…`;
      }
      trace.replaceChildren(...(pilule.className ? [pilule] : []));
    }
    function leverRefus() {
      clearTimeout(etat.refus);
      etat.refus = 0;
      consigne.classList.remove("est-refus");
    }
    // Lot 7-0 : le carré ne refuse rien avant d'être fini ; seul
    // « Suivant » avant le geste compte. Au 3e, le carré à colorier brille.
    const MONTRE_CARRE = "Touche le carré qui brille pour colorier.";
    function refuser() {
      clearTimeout(etat.refus);
      if (suivi.refuse()) {
        figerConsigne(consigne);
        ecrireTexte(consigne, MONTRE_CARRE);
        grand.classList.add("dc-montre");
        consigne.classList.remove("est-refus");
        annonce.annoncer(consigne.textContent);
        return;
      }
      consigne.classList.remove("est-refus");
      void consigne.offsetWidth;
      consigne.classList.add("est-refus");
      annonce.annoncer(consigne.textContent);
      etat.refus = setTimeout(leverRefus, 1800);
    }
    function toucher() {
      // (Tout est fait : un toucher de plus ne change rien, et ne demande rien.)
      if (etat.fini) return;
      const apres = carreGeste(etat, {dixiemes, centiemes});
      if (!apres) { refuser(); return; }
      leverRefus();
      if (suivi.montre) ecrireTexte(consigne, texteConsigne);
      suivi.accepte(); libererConsigne(consigne);
      grand.classList.remove("dc-montre");
      etat.dixiemes = apres.dixiemes;
      etat.centiemes = apres.centiemes;
      etat.etape += 1;
      if (etat.dixiemes === dixiemes && etat.centiemes === centiemes) {
        etat.fini = true;
        bloc.classList.add("est-finie");
      }
      dessiner();
      annonce.annoncer(etat.fini && traces.length && !sansReponse ? lireFractions(traces[traces.length - 1].texte) : compte());
      if (etat.fini && typeof surFini === "function") surFini();
    }
    grand.addEventListener("click", toucher);
    grand.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      event.stopPropagation();
      toucher();
    });
    // Rien à colorier (4 = … : n'arrive pas, la fiche ne le propose pas).
    if (!dixiemes && !centiemes) etat.fini = true;
    grand.classList.toggle("dc-montre", suivi.montre && !etat.fini);
    dessiner();
    return {
      outil: "carre",
      element: bloc,
      refuserSansGeste() { if (!etat.fini) refuser(); },
      get montre() { return suivi.montre; },
      detruire() {
        clearTimeout(etat.refus);
        annonce.arreter();
      },
      mesurer() {},
      get deborde() { return bloc.scrollWidth > zone.clientWidth + 1; },
      get fini() { return etat.fini; },
      get etape() { return etat.etape; },
      get colorie() { return {dixiemes: etat.dixiemes, centiemes: etat.centiemes}; },
      toucher
    };
  }

  // ------------------------------------- les carrés de 100 qui calculent (D5, D6, D7)
  //
  // Lot 7a (14/11/2026) : les fiches de Gwenaël « J'additionne avec les
  // grilles » (décision du 04/11 : les grilles reviennent dans D5 et D6).
  // Seule la partie décimale se dessine (les unités se calculent à part :
  // 8,6 + 7,8 = 15 + 1,4) : un ou deux carrés de 100, l'unité est le grand
  // carré. Les cases se comptent dans l'ordre de D1 : les bandes (un
  // dixième) de gauche à droite, les petits carrés (un centième) de haut en
  // bas dans la bande entamée ; le deuxième carré prend la suite du premier.
  //  - « completer » (D5) : le nombre colorié, ce qui manque jusqu'à 1 reste
  //    blanc ; trouvé, ce qui manque est hachuré ;
  //  - « ajouter » (D6) : le premier nombre colorié, ce qu'on ajoute hachuré
  //    à la suite (dans le 2e carré si ça dépasse) ;
  //  - « enlever » (D7) : le premier nombre colorié (une unité « cassée »
  //    dans le 1er carré quand il faut un échange), ce qu'on enlève barré, à
  //    partir de la fin.
  // Aucun chiffre dessus : c'est un dessin à lire.
  //   o : {op, carres, bleu (cases coloriées au départ), autre (cases
  //   hachurées ou barrées), cache (vrai : ce qui manque n'est pas encore
  //   hachuré), montre}
  const CARRE_OP = Object.freeze({hachure: "#0755b8", barre: "#143451", enleve: "#e6ecf3", cassee: "#c86a12"});
  let compteurCarresOp = 0;
  function casesOpSvg(x0, y0, cote, debut, fin, rendu) {
    // Les cases [debut, fin[ d'UN carré (0 à 100), en rectangles : les
    // bandes entières d'un seul trait, le reste case par case.
    const c = cote / 10;
    let s = "";
    let i = debut;
    while (i < fin) {
      const colonne = Math.floor(i / 10);
      const ligne = i % 10;
      if (ligne === 0 && fin - i >= 10) {
        s += rendu(x0 + colonne * c, y0, c, cote);
        i += 10;
      } else {
        const bout = Math.min(fin, (colonne + 1) * 10);
        s += rendu(x0 + colonne * c, y0 + ligne * c, c, (bout - i) * c);
        i = bout;
      }
    }
    return s;
  }
  function carreOpSvg(x, y, cote, k, o, ids) {
    const c = cote / 10;
    const debut = k * 100;
    const dansCarre = (a, b) => [Math.max(0, a - debut), Math.min(100, b - debut)];
    let s = `<rect x="${x}" y="${y}" width="${cote}" height="${cote}" fill="${CARRE.clair}"/>`;
    const plein = (bx, by, w, h) => `<rect x="${bx}" y="${by}" width="${w}" height="${h}" fill="${CARRE.plein}"/>`;
    const hachure = (bx, by, w, h) => `<rect x="${bx}" y="${by}" width="${w}" height="${h}" fill="url(#${ids.h})"/>`;
    // (Le barré se dessine case par case : la croix tombe dans sa case.)
    const barre = (bx, by, w, h) => {
      let t = `<rect x="${bx}" y="${by}" width="${w}" height="${h}" fill="${CARRE_OP.enleve}"/>`;
      for (let cy = by; cy < by + h - .1; cy += c) {
        const m = c * .2;
        t += `<path d="M${bx + m} ${cy + m}L${bx + c - m} ${cy + c - m}M${bx + c - m} ${cy + m}L${bx + m} ${cy + c - m}" stroke="${CARRE_OP.barre}" stroke-width="1.2"/>`;
      }
      return t;
    };
    const bleu = o.bleu || 0;
    const autre = o.autre || 0;
    if (o.op === "enlever") {
      const reste = bleu - (o.cache ? 0 : autre);
      const [a1, b1] = dansCarre(0, reste);
      if (b1 > a1) s += casesOpSvg(x, y, cote, a1, b1, plein);
      const [a2, b2] = dansCarre(reste, bleu);
      if (b2 > a2) s += casesOpSvg(x, y, cote, a2, b2, barre);
    } else {
      const [a1, b1] = dansCarre(0, bleu);
      if (b1 > a1) s += casesOpSvg(x, y, cote, a1, b1, plein);
      if (!o.cache) {
        const [a2, b2] = dansCarre(bleu, bleu + autre);
        if (b2 > a2) s += casesOpSvg(x, y, cote, a2, b2, hachure);
      }
    }
    for (let j = 1; j < 10; j += 1) {
      s += `<line x1="${x + j * c}" y1="${y}" x2="${x + j * c}" y2="${y + cote}" stroke="${CARRE.trait}" stroke-width="1.1" opacity=".9"/>`;
      s += `<line x1="${x}" y1="${y + j * c}" x2="${x + cote}" y2="${y + j * c}" stroke="${CARRE.trait}" stroke-width=".5" opacity=".45"/>`;
    }
    // Lot C4d : un dixième cassé (1,6 − 1,51) — sa bande entourée en
    // tirets épais : 1 bande = 10 petits carrés (lisible en noir et blanc).
    const cassee = Number.isInteger(o.bandeCassee) && k === Math.floor(o.bandeCassee / 10)
      ? `<rect x="${x + (o.bandeCassee % 10) * c - 1.5}" y="${y - 1.5}" width="${c + 3}" height="${cote + 3}" fill="none" stroke="${CARRE_OP.cassee}" stroke-width="3" stroke-dasharray="6 3" rx="2"/>` : "";
    return s + `<rect x="${x}" y="${y}" width="${cote}" height="${cote}" fill="none" stroke="${CARRE.trait}" stroke-width="2.4"${o.montre ? ' class="dc-montre"' : ""}/>` + cassee;
  }
  // Les motifs : la hachure de ce qu'on ajoute (traits bleus sur blanc), le
  // barré de ce qu'on enlève (une croix sur un gris très clair) — lisibles
  // imprimés en noir et blanc.
  function motifsOp() {
    compteurCarresOp += 1;
    const ids = {h: `dc-op-h-${compteurCarresOp}`, b: `dc-op-b-${compteurCarresOp}`};
    const defs = `<defs><pattern id="${ids.h}" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><line x1="0" y1="0" x2="0" y2="5" stroke="${CARRE_OP.hachure}" stroke-width="2.6"/></pattern>`
      + "</defs>";
    return {ids, defs};
  }
  function carresOp(o) {
    const nb = Math.max(1, o.carres || 1);
    const M = CARRE.marge;
    const cote = CARRE.cote;
    const W = nb * cote + (nb - 1) * CARRE.ecart + 2 * M;
    const H = cote + 2 * M;
    const {ids, defs} = motifsOp();
    let s = `<svg class="dc-carre dc-carre-op" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${decrireCarresOp(o)}">${defs}`;
    for (let k = 0; k < nb; k += 1) s += carreOpSvg(M + k * (cote + CARRE.ecart), M, cote, k, o, ids);
    return s + "</svg>";
  }
  // Des cases en mots : « 7 bandes », « 3 bandes et 5 petits carrés »,
  // « 1 carré entier et 4 bandes ».
  function casesEnMots(cases) {
    const entiers = Math.floor(cases / 100);
    const bandes = Math.floor((cases % 100) / 10);
    const petits = cases % 10;
    return [entiers ? accorder(entiers, "carré entier", "carrés entiers") : "", bandes ? accorder(bandes, "bande", "bandes") : "", petits ? accorder(petits, "petit carré", "petits carrés") : ""]
      .filter(Boolean).join(" et ") || "rien";
  }
  function decrireCarresOp(o) {
    const debut = `${o.carres > 1 ? "Deux carrés" : "Un carré"} de 100 : un carré entier est une unité, une bande un dixième, un petit carré un centième.`;
    if (o.op === "completer") return `${debut} Colorié : ${casesEnMots(o.bleu)}. ${o.cache ? "Le reste est blanc : il faut le compter." : `Hachuré, ce qui manque : ${casesEnMots(o.autre)}.`}`;
    if (o.op === "ajouter") return `${debut} Colorié : ${casesEnMots(o.bleu)}. ${o.cache ? "On ajoute des cases : il faut les compter." : `Hachuré, ce qu'on ajoute : ${casesEnMots(o.autre)}.`}`;
    const cassee = Number.isInteger(o.bandeCassee) ? " Une bande est cassée en 10 petits carrés : elle est entourée." : "";
    return `${debut} Colorié au départ : ${casesEnMots(o.bleu)}. ${o.cache ? "On enlève des cases : il faut les compter." : `Barré, ce qu'on enlève : ${casesEnMots(o.autre)}.`}${cassee}`;
  }

  // La règle des carrés qui calculent, sans page (testée par node --test) :
  // un toucher fait le morceau suivant. Compléter : les petits carrés
  // jusqu'au bout de la bande entamée, puis les bandes. Ajouter, enlever :
  // les dixièmes du nombre (10 cases par toucher), puis ses centièmes (1
  // case). `fait` : les cases déjà faites ; `voulu` : {autre, dixiemes,
  // centiemes}. Rend le nouveau nombre de cases faites, ou null (fini).
  function carreOpGeste(fait, voulu, op, bleu = 0) {
    if (fait >= voulu.autre) return null;
    if (op === "completer") {
      const ici = bleu + fait;
      return fait + (ici % 10 ? 1 : 10);
    }
    return fait + (fait < voulu.dixiemes * 10 ? 10 : 1);
  }

  // Les carrés qui calculent, à toucher (On te montre, avec l'outil, et
  // l'entraînement après deux erreurs) : le premier nombre est déjà
  // colorié ; chaque toucher (n'importe où sur les carrés) fait le morceau
  // suivant ; tout fait, un toucher de plus ne change rien. Au bout,
  // l'appli écrit le calcul.
  //   options : {op, carres, bleu, autre, dixiemes, centiemes, consigne,
  //   traces, surFini, sansReponse}
  // Au clavier : Entrée ou Espace sur les carrés.
  function carresOpManip(zone, options) {
    const {op, carres = 1, bleu = 0, autre = 0, dixiemes = 0, centiemes = 0, consigne: texteConsigne, traces = [], surFini = null, sansReponse = false} = options;
    const etat = {fait: 0, fini: false, refus: 0, etape: 0};
    const suivi = suiviRefus(options.guide === true);
    compteurAides += 1;
    const bloc = document.createElement("div");
    bloc.className = "dc-carre-manip dc-carre-op-manip";
    const consigne = document.createElement("p");
    consigne.className = "consigne";
    consigne.id = `dc-consigne-${compteurAides}`;
    ecrireTexte(consigne, texteConsigne);
    const scene = document.createElement("div");
    scene.className = "dc-carre-scene dc-carre-op-scene";
    scene.style.setProperty("--n", String(carres));
    const grand = document.createElement("div");
    grand.className = "dc-carre-grand";
    grand.tabIndex = 0;
    grand.setAttribute("role", "button");
    grand.setAttribute("aria-describedby", consigne.id);
    const trace = document.createElement("p");
    trace.className = "dc-trace";
    trace.setAttribute("role", "status");
    trace.setAttribute("aria-live", "polite");
    const annonce = zoneAnnonce();
    scene.append(grand);
    bloc.append(consigne, scene, trace, annonce);
    zone.replaceChildren(bloc);
    const verbe = op === "enlever" ? "barré" : op === "ajouter" ? "ajouté" : "colorié";
    const compte = () => `${casesEnMots(etat.fait).replace("carré entier", "unité")} ${verbe}${etat.fait > 1 ? "s" : ""}`;
    function dessiner() {
      const o = {op, carres, bleu, autre: etat.fait, montre: grand.classList.contains("dc-montre")};
      grand.innerHTML = carresOp(o).replace(/ width="\d+" height="\d+" role="img" aria-label="[^"]*"/, ' aria-hidden="true"');
      grand.setAttribute("aria-label", etat.fini ? decrireCarresOp(Object.assign({}, o, {autre: etat.fait})) : `${decrireCarresOp(Object.assign({}, o, {cache: !etat.fait}))} Touche pour continuer.`);
      const pilule = document.createElement("b");
      if (sansReponse) {
        // Rien sous les carrés : l'élève compte.
      } else if (etat.fini && traces.length) {
        pilule.className = "ok";
        ecrireTexte(pilule, traces[traces.length - 1].texte);
      } else if (etat.fait) {
        pilule.className = "ici";
        const [d, c] = [Math.floor(etat.fait / 10), etat.fait % 10];
        pilule.textContent = `${[d ? accorder(d, "dixième", "dixièmes") : "", c ? accorder(c, "centième", "centièmes") : ""].filter(Boolean).join(" et ")}…`;
      }
      trace.replaceChildren(...(pilule.className ? [pilule] : []));
    }
    function leverRefus() {
      clearTimeout(etat.refus);
      etat.refus = 0;
      consigne.classList.remove("est-refus");
    }
    // Lot 7-0 : comme le carré de D1, rien n'est refusé avant la fin ; seul
    // « Suivant » avant le geste compte. Au 3e, les carrés brillent.
    const MONTRE = "Touche les carrés qui brillent.";
    function refuser() {
      clearTimeout(etat.refus);
      if (suivi.refuse()) {
        figerConsigne(consigne);
        ecrireTexte(consigne, MONTRE);
        grand.classList.add("dc-montre");
        consigne.classList.remove("est-refus");
        annonce.annoncer(consigne.textContent);
        return;
      }
      consigne.classList.remove("est-refus");
      void consigne.offsetWidth;
      consigne.classList.add("est-refus");
      annonce.annoncer(consigne.textContent);
      etat.refus = setTimeout(leverRefus, 1800);
    }
    function toucher() {
      // (Tout est fait : un toucher de plus ne change rien, et ne demande rien.)
      if (etat.fini) return;
      const apres = carreOpGeste(etat.fait, {autre, dixiemes, centiemes}, op, bleu);
      if (apres === null) { refuser(); return; }
      leverRefus();
      if (suivi.montre) ecrireTexte(consigne, texteConsigne);
      suivi.accepte(); libererConsigne(consigne);
      grand.classList.remove("dc-montre");
      etat.fait = apres;
      etat.etape += 1;
      if (etat.fait >= autre) {
        etat.fini = true;
        bloc.classList.add("est-finie");
      }
      dessiner();
      annonce.annoncer(etat.fini && traces.length && !sansReponse ? lireFractions(traces[traces.length - 1].texte) : compte());
      if (etat.fini && typeof surFini === "function") surFini();
    }
    grand.addEventListener("click", toucher);
    grand.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      event.stopPropagation();
      toucher();
    });
    if (!autre) etat.fini = true;
    grand.classList.toggle("dc-montre", suivi.montre && !etat.fini);
    dessiner();
    return {
      outil: "carre-op",
      element: bloc,
      refuserSansGeste() { if (!etat.fini) refuser(); },
      get montre() { return suivi.montre; },
      detruire() {
        clearTimeout(etat.refus);
        annonce.arreter();
      },
      mesurer() {},
      get deborde() { return bloc.scrollWidth > zone.clientWidth + 1; },
      get fini() { return etat.fini; },
      get etape() { return etat.etape; },
      get fait() { return etat.fait; },
      toucher
    };
  }

  // ------------------------------------------------- le tableau à jetons (D4)
  //
  // Le nombre de départ en jetons, colonne par colonne, rangés en carré de
  // 3 × 3, chaque jeton écrit avec sa valeur (1 ; 0,1 ; 0,01 ; 0,001), dans
  // sa colonne nommée, comme les disques de Singapour (décision du 04/11 :
  // la colonne et le jeton disent la même chose ; des ronds vides ne se
  // comprenaient pas). Sous le tableau, la réserve : un jeton de chaque sorte. L'élève touche le bon jeton de la réserve (4,45 + 0,3 :
  // le jeton 0,1) : les 3 jetons arrivent d'un coup dans leur colonne
  // (retrancher : ils s'en vont, barrés) ; un autre jeton : la consigne
  // tremble. Avec une retenue, la colonne a 10 jetons ou plus : l'élève
  // touche le paquet de 10, qui devient 1 jeton dans la colonne de gauche,
  // autant de fois qu'il faut (3,96 + 0,05).
  //   options : {depart, rang, chiffre, signe, colonnes, consigne, traces,
  //   surFini}
  const VALEURS_JETONS = Object.freeze({3: "1000", 2: "100", 1: "10", 0: "1", "-1": "0,1", "-2": "0,01", "-3": "0,001"});
  // Les mêmes colonnes en monnaie (idée de Gwenaël, 23/12/2026) : 1 €, puis
  // 10 c (un dixième d'euro) et 1 c (un centième). Pas de millièmes.
  const VALEURS_PIECES = Object.freeze({1: "10\u00a0€", 0: "1\u00a0€", "-1": "10c", "-2": "1c"});
  const CLASSES_PIECES = Object.freeze({1: "billet", 0: "euro", "-1": "or", "-2": "cuivre"});
  // La règle du tableau à jetons, sans page (testée par node --test).
  // L'état : {comptes {rang: nombre de jetons}, phase (« reserve »,
  // « echange », « fini »), echange (le rang du paquet à échanger)}. Un
  // geste : {reserve: rang} (un jeton de la réserve) ou {echange: rang} (le
  // paquet de 10 d'une colonne). Rend le nouvel état, ou null pour un refus.
  // (Gwenaël, 23/12/2026 : « il va falloir pouvoir faire les échanges ».
  // Quand il n'y a pas assez de jetons à retirer, phase « casse » : un jeton
  // de la colonne de gauche s'échange contre 10 jetons ; geste {casse: rang},
  // autant de fois qu'il faut — 3 010 − 70.)
  // (Un nombre à deux chiffres, 850 − 96 : `pas`, [{rang, chiffre}], les
  // dizaines puis les unités, comme les sauts de la droite. `etat.pas` : le
  // numéro du pas en cours ; les échanges se font à chaque pas.)
  const jetonsPas = (etat, regle) => (regle.pas ? Object.assign({}, regle, regle.pas[Math.min((etat && etat.pas) || 0, regle.pas.length - 1)]) : regle);
  function jetonsDepart(regle) {
    const {depart, colonnes} = regle;
    const chiffres = chiffresParRang(depart);
    return Object.assign(jetonsAvant(Object.fromEntries(colonnes.map(r => [r, Number(chiffres.get(r) || 0)])), jetonsPas(null, regle)), regle.pas ? {pas: 0} : {});
  }
  function jetonsAvant(comptes, {rang, chiffre, signe, colonnes}) {
    if (signe < 0 && comptes[rang] < chiffre) {
      const riche = colonnes.slice().sort((a, b) => a - b).find(r => r > rang && comptes[r] > 0);
      if (riche !== undefined) return {comptes, phase: "casse", echange: riche};
    }
    return {comptes, phase: "reserve", echange: null};
  }
  function jetonsSuite(comptes, colonnes) {
    const pleine = colonnes.slice().reverse().find(rang => comptes[rang] >= 10 && colonnes.includes(rang + 1));
    return pleine === undefined ? {comptes, phase: "fini", echange: null} : {comptes, phase: "echange", echange: pleine};
  }
  function jetonsGeste(etat, geste, regle) {
    const apres = jetonsUnGeste(etat, geste, jetonsPas(etat, regle));
    if (!apres || !regle.pas) return apres;
    const pas = etat.pas || 0;
    if (apres.phase !== "fini" || pas + 1 >= regle.pas.length) return Object.assign(apres, {pas});
    return Object.assign(jetonsAvant(apres.comptes, jetonsPas({pas: pas + 1}, regle)), {pas: pas + 1});
  }
  function jetonsUnGeste(etat, geste, {rang, chiffre, signe = 1, colonnes}) {
    if (etat.phase === "reserve" && geste.reserve === rang) {
      const comptes = Object.assign({}, etat.comptes, {[rang]: etat.comptes[rang] + signe * chiffre});
      return jetonsSuite(comptes, colonnes);
    }
    if (etat.phase === "casse" && geste.casse === etat.echange) {
      const r = etat.echange;
      return jetonsAvant(Object.assign({}, etat.comptes, {[r]: etat.comptes[r] - 1, [r - 1]: etat.comptes[r - 1] + 10}), {rang, chiffre, signe, colonnes});
    }
    if (etat.phase === "echange" && geste.echange === etat.echange) {
      const r = etat.echange;
      const comptes = Object.assign({}, etat.comptes, {[r]: etat.comptes[r] - 10, [r + 1]: etat.comptes[r + 1] + 1});
      return jetonsSuite(comptes, colonnes);
    }
    return null;
  }
  function jetonsManip(zone, options) {
    const {depart, signe = 1, colonnes, pas = null, traces = [], surFini = null, guide = false, sansReponse = false} = options;
    const regle = Object.assign({rang: options.rang, chiffre: options.chiffre, signe, colonnes}, pas ? {pas} : {});
    // (Les mêmes gestes avec de la monnaie : `pieces`.)
    const monnaie = options.pieces === true;
    const VALEURS = monnaie ? VALEURS_PIECES : VALEURS_JETONS;
    const nomme = (n, r) => (monnaie ? `${accorder(n, r === 1 ? "billet" : "pièce", r === 1 ? "billets" : "pièces")} de ${VALEURS[r]}` : `${accorder(n, "jeton", "jetons")} de ${dit(r)}`);
    const pionDe = (r, suite = "") => `dc-pion l${monnaie ? 4 : VALEURS[r].length}${monnaie ? ` dc-piece ${CLASSES_PIECES[r]}` : ""}${suite}`;
    let jeu = jetonsDepart(Object.assign({depart}, regle));
    // (Le pas en cours : son jeton, combien, et sa consigne.)
    const enCours = () => jetonsPas(jeu, Object.assign({consigne: options.consigne}, regle));
    const compte = {get: r => jeu.comptes[r]};
    const etat = {get phase() { return jeu.phase; }, get echange() { return jeu.echange; }, get fini() { return jeu.phase === "fini"; }, refus: 0, etape: 0, venus: new Map(), partis: new Map(), echanges: []};
    const suivi = suiviRefus(options.guide === true);
    compteurAides += 1;
    const bloc = document.createElement("div");
    bloc.className = `dc-jetons colonnes-${colonnes.length}${monnaie ? " dc-monnaie" : ""}`;
    bloc.style.setProperty("--colonnes", String(colonnes.length));
    const consigne = document.createElement("p");
    consigne.className = "consigne";
    consigne.id = `dc-consigne-${compteurAides}`;
    const tableau = document.createElement("div");
    tableau.className = "dc-jetons-tableau";
    tableau.setAttribute("role", "group");
    tableau.setAttribute("aria-label", monnaie ? "Le tableau à pièces" : "Le tableau à jetons");
    const reserve = document.createElement("div");
    reserve.className = "dc-reserve";
    reserve.setAttribute("role", "group");
    reserve.setAttribute("aria-label", "La réserve");
    const titreReserve = document.createElement("span");
    titreReserve.className = "dc-reserve-titre";
    titreReserve.textContent = "Réserve";
    reserve.append(titreReserve, ...colonnes.map(rang => {
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.className = pionDe(rang, " dc-pion-reserve");
      bouton.dataset.rang = String(rang);
      bouton.dataset.valeur = VALEURS[rang];
      bouton.textContent = VALEURS[rang];
      bouton.setAttribute("aria-label", monnaie ? `${rang === 1 ? "Billet" : "Pièce"} de ${VALEURS[rang]}` : `Jeton de ${VALEURS[rang]}`);
      bouton.addEventListener("click", () => toucherReserve(rang));
      return bouton;
    }));
    const trace = document.createElement("p");
    trace.className = "dc-trace";
    trace.setAttribute("role", "status");
    trace.setAttribute("aria-live", "polite");
    const annonce = zoneAnnonce();
    // (Les deux prix, en euros et centimes : « 5 € 30 c + 1 € 33 c ».)
    const prix = document.createElement("p");
    prix.className = "dc-prix";
    prix.textContent = options.prix || "";
    prix.hidden = !options.prix;
    bloc.append(consigne, prix, tableau, reserve, trace, annonce);
    zone.replaceChildren(bloc);

    const dit = r => (r === 3 ? "1\u00a0000" : VALEURS[r]);
    // (Fini par un échange : ce qui vient de se passer, « 10 jetons de 1 = 1
    // jeton de 10 », pas la consigne d'avant.)
    // (Fini, ensemble : ce que l'élève lit dans le tableau, « Il reste
    // 4 centaines, 5 dizaines et 6 unités. »)
    const phraseLue = () => {
      const n = r => compte.get(r) || 0;
      const euros = 10 * n(1) + n(0), centimes = 10 * n(-1) + n(-2);
      const morceaux = monnaie
        ? [euros ? `${euros}\u00a0€` : "", centimes ? `${centimes}\u00a0c` : ""].filter(Boolean)
        : colonnes.filter(n).map(r => accorder(n(r), RANGS[r].toLowerCase().replace(/s$/, ""), RANGS[r].toLowerCase()).replace(" ", "\u00a0"));
      const liste = morceaux.length > 1 ? `${morceaux.slice(0, -1).join(", ")} et ${morceaux[morceaux.length - 1]}` : morceaux[0] || "0";
      return `${signe > 0 ? "En tout" : "Il reste"} : ${liste}.`;
    };
    const texteNormal = () => (guide && etat.fini ? phraseLue() : etat.fini && etat.echanges.length && signe > 0 ? etat.echanges[etat.echanges.length - 1] : etat.phase === "echange"
      ? `Échange ${nomme(10, etat.echange)} contre ${nomme(1, etat.echange + 1)}\u00a0: touche le paquet de 10.`
      : etat.phase === "casse"
        ? monnaie
          ? `Pas assez de pièces de ${dit(enCours().rang)}. Échange ${etat.echange === 1 ? "un billet" : "une pièce"} de ${dit(etat.echange)} contre ${nomme(10, etat.echange - 1)}.`
          : `Pas assez de jetons de ${dit(enCours().rang)}. Échange un jeton de ${dit(etat.echange)} contre ${nomme(10, etat.echange - 1)}.`
        : enCours().consigne);
    // Lot 7-0 : le geste montré — le jeton de la réserve, ou le paquet.
    const texteDeLaConsigne = () => (suivi.insiste && !etat.fini
      ? (etat.phase === "echange" ? "Touche le paquet qui brille." : monnaie ? `Touche ${(etat.phase === "casse" ? etat.echange : enCours().rang) === 1 ? "le billet" : "la pièce"} qui brille.` : "Touche le jeton qui brille.")
      : texteNormal());
    function dessiner() {
      ecrireTexte(consigne, texteDeLaConsigne());
      tableau.replaceChildren(...colonnes.map(rang => {
        const colonne = document.createElement("div");
        colonne.className = `dc-jetons-col${rang === -1 ? " apres-virgule" : ""}`;
        colonne.dataset.rang = String(rang);
        const tete = document.createElement("span");
        tete.className = "tete";
        tete.textContent = RANGS[rang];
        const pile = document.createElement("div");
        pile.className = "pile";
        const n = compte.get(rang);
        const venus = etat.venus.get(rang) || 0;
        const partis = etat.partis.get(rang) || 0;
        const pions = [];
        for (let i = 0; i < n; i += 1) {
          const pion = document.createElement("span");
          pion.className = pionDe(rang, i >= n - venus ? " est-venu" : "");
          pion.textContent = VALEURS[rang];
          pions.push(pion);
        }
        for (let i = 0; i < partis; i += 1) {
          const pion = document.createElement("span");
          pion.className = pionDe(rang, " est-parti");
          pion.textContent = VALEURS[rang];
          pions.push(pion);
        }
        // Le paquet de 10 à échanger : les 10 premiers jetons, entourés.
        if (etat.phase === "echange" && etat.echange === rang) {
          const paquet = document.createElement("span");
          paquet.className = "dc-paquet";
          paquet.append(...pions.splice(0, 10));
          pile.append(paquet, ...pions);
          colonne.classList.add("a-echanger");
          if (suivi.montre) paquet.classList.add("dc-montre");
          colonne.tabIndex = 0;
          colonne.setAttribute("role", "button");
          colonne.setAttribute("aria-label", `Le paquet de ${nomme(10, rang)} : l’échanger`);
        } else if (etat.phase === "casse" && etat.echange === rang) {
          // (Le jeton à échanger contre 10 plus petits : le dernier.)
          const dernier = pions[n - 1];
          if (dernier) dernier.classList.add("a-casser");
          if (dernier && suivi.montre) dernier.classList.add("dc-montre");
          pile.append(...pions);
          colonne.classList.add("a-echanger");
          colonne.tabIndex = 0;
          colonne.setAttribute("role", "button");
          colonne.setAttribute("aria-label", `${nomme(1, rang)} : l’échanger contre ${nomme(10, rang - 1)}`);
        } else {
          pile.append(...pions);
          colonne.setAttribute("aria-label", `${RANGS[rang]} : ${nomme(n, rang)}`);
        }
        colonne.append(tete, pile);
        return colonne;
      }));
      reserve.querySelectorAll("button").forEach(bouton => {
        bouton.disabled = etat.fini;
        bouton.classList.toggle("dc-montre", suivi.montre && !etat.fini && etat.phase === "reserve" && Number(bouton.dataset.rang) === enCours().rang);
      });
      const pilules = [];
      if (guide) {
        // (L’échange qui vient d’être fait reste écrit.)
        pilules.push(...(etat.vientDEchanger ? etat.echanges.slice(-1) : []).map(texte => {
          const b = document.createElement("b");
          b.className = "ici";
          b.textContent = texte;
          return b;
        }));
      } else if (sansReponse) {
        // Rien sous le tableau : l'élève lit les jetons.
      } else if (etat.fini && traces.length) {
        const b = document.createElement("b");
        b.className = "ok";
        ecrireTexte(b, traces[traces.length - 1].texte);
        pilules.push(b);
      } else if (etat.echanges.length) {
        const b = document.createElement("b");
        b.className = "ici";
        b.textContent = etat.echanges[etat.echanges.length - 1];
        pilules.push(b);
      }
      trace.replaceChildren(...pilules);
    }
    function leverRefus() {
      clearTimeout(etat.refus);
      etat.refus = 0;
      consigne.classList.remove("est-refus");
    }
    function refuser() {
      clearTimeout(etat.refus);
      if (suivi.refuse()) {
        figerConsigne(consigne);
        consigne.classList.remove("est-refus");
        dessiner();
        annonce.annoncer(consigne.textContent);
        return;
      }
      consigne.classList.remove("est-refus");
      void consigne.offsetWidth;
      consigne.classList.add("est-refus");
      annonce.annoncer(consigne.textContent);
      etat.refus = setTimeout(leverRefus, 1800);
    }
    // Après un geste accepté : une colonne de 10 jetons ou plus attend son
    // échange (la plus à droite d'abord, jetonsSuite) ; sinon, c'est fini.
    function toucherReserve(rang) {
      // (Le sens du pas : 126 + 99, un jeton de 100 en plus, puis un de 1 en moins.)
      const {chiffre, signe: sens} = enCours();
      const apres = jetonsGeste(jeu, {reserve: rang}, regle);
      bloc.dispatchEvent(new CustomEvent("jeton", {bubbles: true, detail: {rang, accepte: Boolean(apres)}}));
      if (etat.fini) return;
      if (!apres) { refuser(); return; }
      leverRefus();
      suivi.accepte(); libererConsigne(consigne);
      etat.etape += 1;
      jeu = apres;
      etat.vientDEchanger = false;
      etat.venus.clear();
      etat.partis.clear();
      if (sens > 0) etat.venus.set(rang, chiffre);
      else etat.partis.set(rang, chiffre);
      if (etat.fini) bloc.classList.add("est-finie");
      dessiner();
      annonce.annoncer(etat.fini && traces.length && !sansReponse ? lireFractions(traces[traces.length - 1].texte) : nomme(chiffre, rang));
      if (etat.fini && typeof surFini === "function") surFini();
    }
    // L'échange sous les yeux de l'élève (Gwenaël, 23/12/2026 : dix jetons
    // qu'on touche et qui deviennent une dizaine) : les dix se rassemblent,
    // deviennent le jeton de 10, qui va dans sa colonne ; à l'envers, le
    // jeton part et s'ouvre en dix. Le tableau est déjà à jour dessous :
    // rien n'attend la fin du mouvement.
    const placeDe = el => {
      const r = el.getBoundingClientRect();
      const t = tableau.getBoundingClientRect();
      // (La zone peut être réduite, `zoom` ; le bord du tableau ne compte pas.)
      const z = t.width / tableau.offsetWidth || 1;
      return {x: (r.left - t.left) / z, y: (r.top - t.top) / z};
    };
    const bouge = typeof window !== "undefined" && typeof Element !== "undefined" && typeof Element.prototype.animate === "function"
      && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    function volant(modele, images, duree, options) {
      const v = modele.cloneNode(true);
      v.classList.remove("est-venu", "a-casser", "dc-montre");
      v.classList.add("dc-pion-volant");
      v.setAttribute("aria-hidden", "true");
      tableau.append(v);
      const fin = () => v.remove();
      const a = v.animate(images.map(([p, plus]) => Object.assign({transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) scale(${(plus && plus.taille) || 1})`}, plus && plus.opacity !== undefined ? {opacity: plus.opacity} : {}, plus && plus.offset !== undefined ? {offset: plus.offset} : {})), Object.assign({duration: duree, easing: "ease-in-out", fill: "both"}, options));
      a.onfinish = fin;
      a.oncancel = fin;
    }
    const apparaitre = (el, attente) => el.animate([{opacity: 0, offset: 0}, {opacity: 0, offset: .98}, {opacity: 1, offset: 1}], {duration: attente, fill: "backwards"});
    const pionsDuRang = rang => [...tableau.querySelectorAll(`.dc-jetons-col[data-rang="${rang}"] .dc-pion:not(.est-parti)`)];
    function avecRassemblement(rang, redessiner) {
      const dix = bouge ? [...tableau.querySelectorAll(".dc-paquet .dc-pion")] : [];
      const places = dix.map(placeDe);
      redessiner();
      const arrive = pionsDuRang(rang + 1).pop();
      if (dix.length !== 10 || !arrive) return 0;
      arrive.classList.remove("est-venu");
      const milieu = {x: places.reduce((s, p) => s + p.x, 0) / 10, y: places.reduce((s, p) => s + p.y, 0) / 10};
      dix.forEach((pion, i) => volant(pion, [[places[i], {opacity: 1, offset: 0}], [milieu, {opacity: 1, offset: .9}], [milieu, {opacity: 0, offset: 1}]], 650));
      volant(arrive, [[milieu, {taille: .6, opacity: 0, offset: 0}], [milieu, {taille: 1.35, opacity: 1, offset: .3}], [milieu, {taille: 1.35, opacity: 1, offset: .5}], [placeDe(arrive), {opacity: 1, offset: 1}]], 900, {delay: 580});
      apparaitre(arrive, 1480);
      return 1700;
    }
    function avecOuverture(rang, redessiner) {
      const parti = bouge ? pionsDuRang(rang).pop() : null;
      const depuis = parti ? placeDe(parti) : null;
      redessiner();
      const dix = pionsDuRang(rang - 1).slice(-10);
      if (!parti || dix.length !== 10) return;
      const places = dix.map(placeDe);
      const milieu = {x: places.reduce((s, p) => s + p.x, 0) / 10, y: places.reduce((s, p) => s + p.y, 0) / 10};
      volant(parti, [[depuis, {opacity: 1, offset: 0}], [milieu, {taille: 1.35, opacity: 1, offset: .6}], [milieu, {taille: 1.35, opacity: 1, offset: .85}], [milieu, {taille: .8, opacity: 0, offset: 1}]], 900);
      dix.forEach((pion, i) => {
        pion.classList.remove("est-venu");
        volant(pion, [[milieu, {opacity: 0, offset: 0}], [milieu, {opacity: 1, offset: .1}], [places[i], {opacity: 1, offset: 1}]], 600, {delay: 800});
        apparaitre(pion, 1400);
      });
    }
    function echanger(rang) {
      if (etat.fini) return;
      const apres = jetonsGeste(jeu, {echange: rang}, regle);
      if (!apres) { refuser(); return; }
      leverRefus();
      suivi.accepte(); libererConsigne(consigne);
      etat.etape += 1;
      jeu = apres;
      etat.venus.set(rang, 0);
      etat.venus.set(rang + 1, 1);
      etat.vientDEchanger = true;
      etat.echanges.push(`${nomme(10, rang)} = ${nomme(1, rang + 1)}`);
      if (etat.fini) bloc.classList.add("est-finie");
      const attente = avecRassemblement(rang, dessiner);
      annonce.annoncer(etat.fini && traces.length && !sansReponse ? lireFractions(traces[traces.length - 1].texte) : etat.echanges[etat.echanges.length - 1]);
      // (La réponse se demande quand le jeton de 10 est arrivé : avant, le
      // tableau rapetisserait pendant le mouvement.)
      if (etat.fini && typeof surFini === "function") {
        if (attente) etat.suite = setTimeout(surFini, attente);
        else surFini();
      }
    }
    function casser(rang) {
      if (etat.fini) return;
      const apres = jetonsGeste(jeu, {casse: rang}, regle);
      if (!apres) { refuser(); return; }
      leverRefus();
      suivi.accepte(); libererConsigne(consigne);
      etat.etape += 1;
      jeu = apres;
      etat.venus.clear();
      etat.venus.set(rang - 1, 10);
      etat.vientDEchanger = true;
      etat.echanges.push(`${nomme(1, rang)} = ${nomme(10, rang - 1)}`);
      avecOuverture(rang, dessiner);
      annonce.annoncer(etat.echanges[etat.echanges.length - 1]);
    }
    // Un toucher dans le tableau : l'échange (sur la bonne colonne), sinon
    // la consigne tremble.
    tableau.addEventListener("click", event => {
      const colonne = event.target.closest && event.target.closest(".dc-jetons-col");
      if (!colonne || etat.fini) return;
      const rang = Number(colonne.dataset.rang);
      if (etat.phase === "echange") echanger(rang);
      else if (etat.phase === "casse") casser(rang);
      else refuser();
    });
    tableau.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const colonne = event.target.closest && event.target.closest(".dc-jetons-col");
      if (!colonne) return;
      event.preventDefault();
      event.stopPropagation();
      (etat.phase === "casse" ? casser : echanger)(Number(colonne.dataset.rang));
    });
    dessiner();
    return {
      outil: "jetons",
      element: bloc,
      refuserSansGeste() { if (!etat.fini) refuser(); },
      get montre() { return suivi.montre; },
      detruire() {
        clearTimeout(etat.refus);
        clearTimeout(etat.suite);
        annonce.arreter();
      },
      mesurer() {},
      get deborde() { return bloc.scrollWidth > zone.clientWidth + 1; },
      get fini() { return etat.fini; },
      get etape() { return etat.etape; },
      get phase() { return etat.phase; },
      get comptes() { return Object.assign({}, jeu.comptes); },
      toucherReserve,
      echanger
    };
  }

  // ============================================ modules lot 6 (04/11/2026) :
  // les fractions du CM1 (F2, F5, F6, F8). Décisions de Gwenaël du 04/11
  // (planches choix-1 à choix-4, puis la version 2, choix-5 à choix-7) :
  //  - tout se pose sur la DROITE GRADUÉE : l'unité, c'est l'écart entre deux
  //    entiers, la même pour toutes les bandes et toute la barre d'un dessin ;
  //    plus de bande « 1 » de référence au-dessus ;
  //  - Je manipule : les bandes du site (palette de la charte, étiquette
  //    « 1/d » toujours écrite), posées bout à bout ; gestes poser, couper,
  //    fondre, enlever ; ce qu'on touche est entouré de bleu ;
  //  - Je représente, l'aide, J'écris, la correction, « À retenir » : le
  //    schéma en barres, une seule barre de 0 à a posée sur la droite, les
  //    parts prises en bleu, enlevées hachurées, l'accolade « ?/4 » dessous.

  // La palette des bandes (`COULEURS_BANDES_FRACTIONS` de
  // packages/charte/src/charte.js, recopiée : Défi calcul se charge sans
  // module ES). Les dénominateurs absents du site (7, 9, 11…) : gris.
  const COULEURS_BANDES = Object.freeze({1: "#fff7e6", 2: "#facc15", 3: "#e9d5ff", 4: "#84cc16", 5: "#0ea5e9", 6: "#f97316", 8: "#f472b6", 10: "#b91c1c", 12: "#7dd3fc"});
  const BANDE_GRISE = "#cbd5e1";
  const couleurBande = d => COULEURS_BANDES[d] || BANDE_GRISE;
  // Sur le rouge des dixièmes, l'étiquette s'écrit en blanc (en noir, elle
  // ne se lit pas en noir et blanc).
  const encreBande = d => (d === 10 ? "#fff" : "#111827");
  const FRACTIONS = Object.freeze({largeur: 400, gauche: 18, longueur: 360, bande: 44, barre: 38, bleu: "#5d86c8", clair: "#dce7f7", cherche: "#0755b8", trouve: "#147447", encre: "#143451", enleve: "#6b7c8f"});

  // Une étiquette dans un dessin : « 1/4 » en fraction, « 1 » ou « ? » en
  // texte (centrée sur y).
  // (Lot « le dessin se construit » : le « ? » du dessin qui recopie ce que
  // l'élève tape dans la case `numero` du calcul — la page le remplit.)
  // (Lot « des cases, plus de ? », 19/12 : un texte vide — la case du dessin
  // sans « ? » — reste vide tant que l'élève n'a rien tapé, `data-vide`.)
  const miroirSvg = (svg, numero) => (numero === undefined ? svg : svg.replace(/<text ([^>]*)>(\?|)<\/text>|<text /, (tout, attributs, contenu) => (attributs === undefined
    ? `<text class="dc-miroir" data-case="${numero}" `
    : `<text class="dc-miroir" data-case="${numero}"${contenu ? "" : ' data-vide=""'} ${attributs}>${contenu}</text>`)));
  // (Lot « des cases, plus de ? » : `cases` — un « ? » devient une petite
  // case vide, à la place du nombre.)
  function etiquetteSvg(x, y, texte, {taille = 18, encre = FRACTIONS.encre, cases = false, dans = 0} = {}) {
    const t = String(texte);
    const m = /^(\?|\d+)\/(\?|\d+)$/.exec(t);
    const couleur = valeur => (valeur === "?" ? FRACTIONS.cherche : encre);
    const montre = valeur => (cases && valeur === "?" ? "" : valeur);
    const petiteCase = (cy, valeur) => (cases && valeur === "?" ? `<rect data-cherche="" x="${x - taille * .7}" y="${(cy - taille * .88).toFixed(2)}" width="${(taille * 1.4).toFixed(2)}" height="${(taille * 1.08).toFixed(2)}" rx="4" fill="#fff" stroke="${FRACTIONS.cherche}" stroke-width="2"/>` : "");
    if (!m) return petiteCase(y + taille * .36, t) + `<text x="${x}" y="${y + taille * .36}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${couleur(t)}">${montre(t)}</text>`;
    const long = Math.max(m[1].length, m[2].length, cases ? 2 : 0);
    const w = barreDansLaPart(long * taille * .62 + 6, long, taille, dans);
    return petiteCase(y - 3, m[1]) + `<text x="${x}" y="${y - 3}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${couleur(m[1])}">${montre(m[1])}</text>`
      + `<line x1="${x - w / 2}" y1="${y + 1}" x2="${x + w / 2}" y2="${y + 1}" stroke="${encre}" stroke-width="2"/>`
      + petiteCase(y + taille + 1, m[2]) + `<text x="${x}" y="${y + taille + 1}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${couleur(m[2])}">${montre(m[2])}</text>`;
  }
  // « 3/4 » se lit « 3 quarts » (lot 7e : le livret de CE1 déconseille
  // « 3 sur 4 », qui fait voir deux entiers séparés).
  const lireFraction = texte => lireFractions(texte);
  // Des hachures dans un rectangle, sans `clipPath` (deux dessins dans une
  // page ne se marchent pas dessus) : chaque trait est coupé au bord.
  function hachuresSvg(x, y, w, h, couleur = FRACTIONS.bleu) {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>`;
    for (let t = -h + 4; t < w; t += 9) {
      const de = Math.max(0, -t);
      const a = Math.min(h, w - t);
      if (a <= de) continue;
      s += `<line x1="${(x + t + de).toFixed(2)}" y1="${(y + h - de).toFixed(2)}" x2="${(x + t + a).toFixed(2)}" y2="${(y + h - a).toFixed(2)}" stroke="${couleur}" stroke-width="2.2"/>`;
    }
    return s;
  }

  // La droite graduée, de 0 à a : un trait épais à chaque entier, un petit
  // trait à chaque part (`d` parts par unité, si elles se voient). Les
  // entiers écrits dessous ; `cache` : l'entier cherché porte « ? » ;
  // `ecrits` : {entier: « 18/6 »} — l'entier réécrit en fraction (J'écris,
  // en vert, ou en noir sur la correction).
  //   Rend {svg, bas} (le bas des étiquettes).
  // `entiers` : les premières unités sans leurs petits traits (F5-3, des
  // blocs pleins).
  // Modules lot 6b (F1) : `nombres` [{k, texte, cherche, trouve}] — les
  // décimaux écrits sous les graduations (k : la graduation, en parts de
  // 1/d) ; ils remplacent les entiers. Les graduations franchies portent
  // leur décimal, celle qu'on cherche « ? » (décision du 04/11, 20 h 15).
  const estCachee = (k, cache) => (Array.isArray(cache) ? cache.includes(k) : k === cache);
  // (Lot « des cases, plus de ? », 19/12 : la graduation cachée, une case
  // vide ; `remplir` — l'entier dont la case écrit ce que l'élève tape.)
  function droiteSvg(y, a, d, {cache = null, ecrits = {}, hautEtiquettes = 24, entiers = 0, nombres = null, remplir = null} = {}) {
    const {gauche: G, longueur: L, encre} = FRACTIONS;
    const u = L / a;
    let s = `<line x1="${G}" y1="${y}" x2="${G + L + 12}" y2="${y}" stroke="${encre}" stroke-width="2.4"/>`
      + `<path d="M${G + L + 12} ${y - 6} L${G + L + 22} ${y} L${G + L + 12} ${y + 6}" fill="${encre}"/>`;
    if (d > 1 && u / d >= 5) {
      for (let k = entiers * d + 1; k < a * d; k += 1) if (k % d) s += `<line x1="${(G + k * u / d).toFixed(2)}" y1="${y - 7}" x2="${(G + k * u / d).toFixed(2)}" y2="${y + 7}" stroke="${encre}" stroke-width="2"/>`;
    }
    if (nombres) {
      for (let k = 0; k <= a; k += 1) s += `<line x1="${(G + k * u).toFixed(2)}" y1="${y - 11}" x2="${(G + k * u).toFixed(2)}" y2="${y + 11}" stroke="${encre}" stroke-width="3"/>`;
      nombres.forEach(n => {
        const x = G + n.k * u / d;
        if (n.cherche) {
          s += `<rect data-cherche="" x="${(x - 14).toFixed(2)}" y="${y + 13}" width="28" height="24" rx="6" fill="#fff" stroke="${FRACTIONS.cherche}" stroke-width="2.6"/>` + etiquetteSvg(x, y + 25, "", {taille: 17});
        } else {
          s += etiquetteSvg(x, y + 24, n.texte, {taille: String(n.texte).length > 3 ? 14 : 16, encre: n.trouve ? FRACTIONS.trouve : encre});
        }
      });
      return {svg: s, bas: y + 13 + hautEtiquettes};
    }
    for (let k = 0; k <= a; k += 1) {
      const x = G + k * u;
      s += `<line x1="${x.toFixed(2)}" y1="${y - 11}" x2="${x.toFixed(2)}" y2="${y + 11}" stroke="${encre}" stroke-width="3"/>`;
      const ecrit = ecrits[k];
      // (Lot V2b : « □ < 43/8 < □ » — deux entiers cachés.)
      if (estCachee(k, cache)) {
        const vide = etiquetteSvg(x, y + 25, "", {taille: 17, encre: FRACTIONS.cherche});
        s += `<rect data-cherche="" x="${(x - 14).toFixed(2)}" y="${y + 13}" width="28" height="24" rx="6" fill="#fff" stroke="${FRACTIONS.cherche}" stroke-width="2.6"/>` + (remplir === k ? miroirSvg(vide, "seul") : vide);
      } else if (ecrit) {
        s += etiquetteSvg(x, y + 30, ecrit.texte, {taille: 16, encre: ecrit.trouve ? FRACTIONS.trouve : encre});
      } else {
        s += etiquetteSvg(x, y + 24, String(k), {taille: 17});
      }
    }
    return {svg: s, bas: y + 13 + hautEtiquettes};
  }
  const lireDroite = (a, cache, ecrits = {}, nombres = null) => (nombres
    ? `Graduations : ${nombres.slice().sort((p, q) => p.k - q.k).map(n => (n.cherche ? "?" : n.texte)).join(" ; ")}.`
    : `Graduations : ${Array.from({length: a + 1}, (_, k) => (estCachee(k, cache) ? "?" : ecrits[k] ? lireFraction(ecrits[k].texte) : String(k))).join(", ")}.`);

  // ----------------------------------------- le schéma en barres sur la droite
  //
  // Une seule barre, de 0 à a, posée sur la droite graduée ; d parts fines
  // par unité, un trait épais à chaque entier et toutes les `gros` parts
  // (F6 : chaque tiers coupé en 5). Les `pris` premières parts en bleu ;
  // parmi elles, les `retire` dernières hachurées (on les enlève) ;
  // `entiers` : les premières unités en blocs pleins, sans leurs parts
  // (F5-3 : 43 parts fines ne se lisaient pas). Au-dessus, des crochets
  // {de, a, texte, trouve} (en parts) ; dessous, l'accolade {de, a, texte,
  // cherche, trouve}. Aucun chiffre de la réponse : on compte des parts.
  //   o : {outil: "barre-droite", a, d, pris, retire, entiers, gros, haut,
  //        bas, cache, ecrits, hautEtiquettes}
  function planBarreDroite(o) {
    const a = o.a || 1;
    const d = o.d || 1;
    const u = FRACTIONS.longueur / a;
    const w = u / d;
    const entiers = Array.from({length: a + 1}, (_, k) => FRACTIONS.gauche + k * u);
    const parts = Array.from({length: a * d}, (_, k) => ({x: FRACTIONS.gauche + k * w, w}));
    return {a, d, u, w, entiers, parts};
  }
  function barreDroite(o) {
    const plan = planBarreDroite(o);
    const {a, d, w} = plan;
    const {gauche: G, longueur: L, barre: R, encre, bleu} = FRACTIONS;
    const haut = o.haut || [];
    const yb = haut.length ? (haut.some(h => String(h.texte).includes("/")) ? 46 : 32) : 6;
    const pris = o.pris || 0;
    const retire = o.retire || 0;
    const entiers = o.entiers || 0;
    let s = "";
    for (let k = 0; k < a * d; k += 1) {
      const x = G + k * w;
      if (k < pris - retire) s += `<rect x="${x.toFixed(2)}" y="${yb}" width="${(w + .6).toFixed(2)}" height="${R}" fill="${bleu}"/>`;
      else if (k < pris) s += hachuresSvg(x, yb, w, R);
      else s += `<rect x="${x.toFixed(2)}" y="${yb}" width="${w.toFixed(2)}" height="${R}" fill="#fff"/>`;
    }
    // Relecture 2b (11/11/2026, remarque 63 : « les petites bandes des
    // douzièmes se voient mal ») : entre deux parts bleues, le trait fin est
    // BLANC (un trait sombre fin sur le bleu ne se voyait pas) ; sur le
    // blanc, il est un peu plus épais.
    for (let k = 1; k < a * d; k += 1) {
      if (k < entiers * d && k % d) continue;
      const fin = !(k % d === 0) && !(o.gros && k % o.gros === 0);
      const epais = k % d === 0 ? 4 : o.gros && k % o.gros === 0 ? 3.4 : 1.8;
      const surBleu = fin && k < pris - retire;
      s += `<line x1="${(G + k * w).toFixed(2)}" y1="${yb}" x2="${(G + k * w).toFixed(2)}" y2="${yb + R}" stroke="${surBleu ? "#fff" : encre}" stroke-width="${surBleu ? 2.4 : epais}"/>`;
    }
    s += `<rect x="${G}" y="${yb}" width="${L}" height="${R}" fill="none" stroke="${encre}" stroke-width="2.6"/>`;
    // Lot C4c (au-delà de 12 parts) : chaque bloc plein porte « 5/5 » — une
    // unité, c'est 5 cinquièmes (le geste de la leçon).
    // (Lot « cinq aides », remarque de Gwenaël du 29/11 : « 5/5 » touchait
    // le haut du bloc — centré dans sa hauteur.)
    if (o.blocs) for (let k = 0; k < entiers; k += 1) s += etiquetteSvg(G + (k + .5) * d * w, yb + R / 2 - 1, `${d}/${d}`, {taille: 14, encre: "#fff"});
    haut.forEach(h => {
      // Un crochet caché (J'écris : il apparaît à son étape) garde sa place.
      if (h.masque) return;
      const x1 = G + h.de * w;
      const x2 = G + h.a * w;
      const couleur = h.trouve ? FRACTIONS.trouve : encre;
      s += `<path d="M${(x1 + 2).toFixed(2)} ${yb - 3} L${(x1 + 2).toFixed(2)} ${yb - 9} L${(x2 - 2).toFixed(2)} ${yb - 9} L${(x2 - 2).toFixed(2)} ${yb - 3}" fill="none" stroke="${couleur}" stroke-width="2"/>`
        + etiquetteSvg((x1 + x2) / 2, String(h.texte).includes("/") ? yb - 30 : yb - 20, h.texte, {taille: 16, encre: couleur})
        // (Lot « le dessin se construit » : l'entier trouvé, « 3/3 = 1 ».)
        + (h.egal !== undefined ? `<text x="${((x1 + x2) / 2 + 16).toFixed(2)}" y="${String(h.texte).includes("/") ? yb - 22 : yb - 14}" text-anchor="start" font-size="17" font-weight="800" fill="${couleur}">= ${nombre(h.egal)}</text>` : "");
    });
    const droite = droiteSvg(yb + R + 14, a, d, {cache: o.cache, ecrits: o.ecrits || {}, hautEtiquettes: o.hautEtiquettes || 24, entiers, nombres: o.nombres || null, remplir: Number.isInteger(o.remplir) ? o.remplir : null});
    s += droite.svg;
    let H = droite.bas + 4;
    if (o.bas) {
      const x1 = G + o.bas.de * w + 2;
      const x2 = G + o.bas.a * w - 2;
      const mx = (x1 + x2) / 2;
      const ya = droite.bas;
      const fraction = String(o.bas.texte).includes("/");
      const bord = o.bas.trouve ? FRACTIONS.trouve : o.bas.cherche ? FRACTIONS.cherche : encre;
      const lw = 54;
      const lh = fraction ? 44 : 28;
      // (Lot « le dessin se construit » : la boîte cachée garde sa place.)
      if (!o.bas.masque) s += `<path d="M${x1.toFixed(2)} ${ya} Q${x1.toFixed(2)} ${ya + 7} ${(x1 + 7).toFixed(2)} ${ya + 7} L${(mx - 6).toFixed(2)} ${ya + 7} Q${mx.toFixed(2)} ${ya + 7} ${mx.toFixed(2)} ${ya + 13} Q${mx.toFixed(2)} ${ya + 7} ${(mx + 6).toFixed(2)} ${ya + 7} L${(x2 - 7).toFixed(2)} ${ya + 7} Q${x2.toFixed(2)} ${ya + 7} ${x2.toFixed(2)} ${ya}" fill="none" stroke="${encre}" stroke-width="2.4"/>`
        + `<rect x="${(mx - lw / 2).toFixed(2)}" y="${ya + 15}" width="${lw}" height="${lh}" rx="8" fill="#fff" stroke="${bord}" stroke-width="${o.bas.cherche || o.bas.trouve ? 2.8 : 2}"/>`
        + miroirSvg(etiquetteSvg(mx, ya + 15 + (fraction ? 20 : 14), o.bas.texte, {taille: 17, encre: o.bas.trouve ? FRACTIONS.trouve : encre, cases: true}), o.bas.miroir !== undefined ? o.bas.miroir : o.remplir === "bas" ? "seul" : undefined)
          // (« ?/? » : numérateur et dénominateur tapés, les cases 0 et 1.)
          .replace(o.remplir === "bas2" && o.bas.miroir === undefined ? /<text ([^>]*)><\/text>/g : /$^/, (() => {
            let n = 0;
            return (tout, attributs) => `<text class="dc-miroir" data-case="${n++}" data-vide="" ${attributs}></text>`;
          })());
      H = ya + 15 + lh + 4;
    }
    return `<svg class="dc-fractions" viewBox="0 0 ${FRACTIONS.largeur} ${Math.ceil(H)}" role="img" aria-label="${decrireBarreDroite(o)}">${s}</svg>`;
  }
  // Ce que dit le dessin, sans la réponse (les textes écrits seulement) :
  // « 3/4 » se lit « 3 sur 4 ».
  function decrireBarreDroite(o) {
    const morceaux = ["Schéma en barres posé sur la droite graduée.", lireDroite(o.a || 1, o.cache, o.ecrits || {}, o.nombres || null)];
    if (o.blocs && o.entiers) morceaux.push(o.entiers === 1 ? `La première unité est un bloc plein : ${lireFraction(`${o.d}/${o.d}`)}.` : `Les premières unités sont des blocs pleins : ${lireFraction(`${o.d}/${o.d}`)} chacune.`);
    morceaux.push(o.retire ? "Des parts sont en bleu, d’autres sont hachurées : on les enlève." : "Des parts sont en bleu.");
    const hauts = (o.haut || []).filter(h => !h.masque);
    if (hauts.length) morceaux.push(`Au-dessus : ${hauts.map(h => lireFraction(h.texte)).join(", ")}.`);
    if (o.bas && !o.bas.masque) morceaux.push(`${o.bas.cherche ? "En dessous, à trouver" : "En dessous"} : ${lireFraction(o.bas.texte)}.`);
    return morceaux.join(" ");
  }

  // Lot 9 « les quatre aides » (F1-2, planche C1f validée par Gwenaël le
  // 19/12/2026) : la barre où les parts se posent une à une (« 1/2 » jaune,
  // « 1/4 » vert, les couleurs de ses bandes), puis deux droites face à
  // face, fractions et décimaux, le même 0 et le même 1. Le nombre donné en
  // orange, une ligne en tirets d'une droite à l'autre, la case (`masque`)
  // sur la droite qu'on cherche : ce que l'élève tape s'y écrit.
  //   o : {a (unités), d (parts d'une unité), pris, v (le décimal),
  //        cherche: "decimal" | "numerateur" | "denominateur", masque}
  function barreDeuxDroites(o) {
    const {gauche: G, longueur: L, encre, cherche: bleu} = FRACTIONS;
    const {a, d, pris} = o;
    const w = L / (a * d);
    const X = k => G + k * w;
    const orange = "#c2570c";
    const n1 = v => Number(v).toFixed(1);
    const texte = (x, y, t, {taille = 16, couleur = encre, ancre = "middle"} = {}) => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${ancre}" font-size="${taille}" font-weight="800" fill="${couleur}">${t}</text>`;
    // La case (vide, elle recopie ce qui est tapé), ou la réponse écrite
    // (à l'encre : la correction n'est pas peinte comme trouvée).
    const reponse = (x, y, l, h, valeur, taille) => `<rect${o.masque ? ' data-cherche=""' : ""} x="${n1(x - l / 2)}" y="${n1(y)}" width="${l}" height="${h}" rx="5" fill="${o.masque ? "#fff" : "#fff"}" stroke="${o.masque ? bleu : encre}" stroke-width="2.4"/>`
      + `<text${o.masque ? ' class="dc-miroir" data-case="seul" data-vide=""' : ""} x="${n1(x)}" y="${n1(y + h / 2 + taille * .36)}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${o.masque ? bleu : encre}">${o.masque ? "" : valeur}</text>`;
    // Une fraction : `haut`, `bas` ; "case" : à trouver.
    const fraction = (x, y, haut, bas, couleur, taille, trou = null) => {
      const l = Math.max(taille, Math.max(String(haut).length, String(bas).length) * taille * .62 + 4);
      const wc = taille * 1.9;
      const hc = taille * 1.3;
      const lt = trou ? Math.max(l, wc) : l;
      return (trou === "haut" ? reponse(x, y - hc - 3, wc, hc, haut, taille) : texte(x, y - 5, haut, {taille, couleur}))
        + `<line x1="${n1(x - lt / 2)}" y1="${n1(y)}" x2="${n1(x + lt / 2)}" y2="${n1(y)}" stroke="${couleur}" stroke-width="2"/>`
        + (trou === "bas" ? reponse(x, y + 3, wc, hc, bas, taille) : texte(x, y + taille + 1, bas, {taille, couleur}));
    };
    const trou = o.cherche === "numerateur" ? "haut" : o.cherche === "denominateur" ? "bas" : null;
    const yb = 6;
    const hb = 42;
    const y1 = yb + hb + 34;
    const y2 = y1 + 84;
    let s = `<rect x="${G}" y="${yb}" width="${L}" height="${hb}" fill="${COULEURS_BANDES[1]}"/>`;
    // Les parts, posées une à une (la page les fait arriver l'une après
    // l'autre, `dc-pose` ; sans mouvement si l'appareil le demande).
    const tp = Math.min(17, w * .42);
    for (let k = 0; k < pris; k += 1) {
      s += `<g${o.masque ? ` class="dc-pose" style="animation-delay:${(.15 + k * .35).toFixed(2)}s"` : ""}><rect x="${n1(X(k))}" y="${yb}" width="${n1(w)}" height="${hb}" fill="${couleurBande(d)}" stroke="#111827" stroke-width="1.8"/>`
        + (trou === "bas" ? fraction(X(k) + w / 2, yb + hb / 2 - 4, "1", String(d), encre, 14, "bas") : fraction(X(k) + w / 2, yb + hb / 2, "1", String(d), encre, tp)) + "</g>";
    }
    for (let u = 1; u < a; u += 1) s += `<line x1="${n1(X(u * d))}" y1="${yb}" x2="${n1(X(u * d))}" y2="${yb + hb}" stroke="${encre}" stroke-width="4"/>`;
    s += `<rect x="${G}" y="${yb}" width="${L}" height="${hb}" fill="none" stroke="${encre}" stroke-width="3"/>`;
    // La verticale du nombre.
    const xn = X(pris);
    s += `<path d="M${n1(xn)} ${yb + hb + 2} L${n1(xn)} ${y1} M${n1(xn)} ${y1 + 58} L${n1(xn)} ${y2}" stroke="${orange}" stroke-width="2" stroke-dasharray="5 4"/>`;
    [["fractions", y1], ["décimaux", y2]].forEach(([nom, y]) => {
      s += texte(G, y - 14, nom, {taille: 16, couleur: "#4b5b6a", ancre: "start"})
        + `<line x1="${G}" y1="${y}" x2="${G + L + 10}" y2="${y}" stroke="${encre}" stroke-width="2.4"/><path d="M${G + L + 10} ${y - 5} L${G + L + 19} ${y} L${G + L + 10} ${y + 5} Z" fill="${encre}"/>`;
      for (let k = 0; k <= a * d; k += 1) {
        const entier = k % d === 0;
        s += `<line x1="${n1(X(k))}" y1="${y - (entier ? 9 : 6)}" x2="${n1(X(k))}" y2="${y + (entier ? 9 : 6)}" stroke="${encre}" stroke-width="${entier ? 3 : 2}"/>`;
      }
    });
    for (let k = 0; k <= a * d; k += 1) {
      const entier = k % d === 0;
      const ici = k === pris;
      // (Le dénominateur cherché : seulement 0, le nombre et 1.)
      if (!ici && !entier && (k > pris || trou === "bas")) continue;
      if (ici) s += fraction(X(k), y1 + 34, String(pris), String(d), o.cherche === "decimal" ? orange : encre, 15, trou);
      else s += entier ? texte(X(k), y1 + 28, String(k / d), {taille: 17}) : fraction(X(k), y1 + 34, String(k), String(d), encre, 15);
      const decimal = nombre(k / d);
      if (ici && o.cherche === "decimal") s += reponse(X(k), y2 + 13, Math.max(34, String(decimal).length * 10 + 12), 27, decimal, 16);
      else s += texte(X(k), y2 + 30, decimal, {taille: entier ? 17 : 15, couleur: ici ? orange : encre});
    }
    return `<svg class="dc-fractions dc-deux-droites" viewBox="0 0 ${FRACTIONS.largeur} ${y2 + 44}" role="img" aria-label="${decrireDeuxDroites(o)}">${s}</svg>`;
  }
  function decrireDeuxDroites(o) {
    const cache = o.masque;
    const lu = o.cherche === "numerateur" && cache ? `un nombre à trouver, sur ${o.d}` : o.cherche === "denominateur" && cache ? `${o.pris} sur un nombre à trouver` : `${o.pris} sur ${o.d}`;
    return `Une barre, ${accorder(o.pris, "part posée", "parts posées")}. Dessous, deux droites graduées face à face. Fractions : ${lu}. Décimaux : ${o.cherche === "decimal" && cache ? "un nombre à trouver" : nombre(o.v)}.`;
  }

  // Lot 9 « les quatre aides » (M10-3, planche Q6 validée par Gwenaël le
  // 19/12/2026) : « 12 × 25 », 12 sachets de 25, rangés par 4. Le geste :
  // en toucher 4 du même groupe — ils s'entourent, « 100 » dessous ; puis
  // tous les groupes sont entourés et la ligne du calcul s'écrit. Au-delà
  // de 6 groupes, un seul groupe est dessiné en grand, les autres en petit.
  //   o : {q (les groupes), avant ("12 × 25"), geste, touches, groupes, masque, fini}
  function sachetsImage(o) {
    const W = 400;
    const {q} = o;
    const orange = "#c2570c";
    const encre = "#143451";
    const touches = o.touches || [];
    const grand = q <= 6;
    const plein = t => touches.filter(x => x.split("-")[0] === String(t)).length >= 4;
    const choisi = touches.length ? touches[0].split("-")[0] : null;
    const texte = (x, y, t, taille, couleur) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${couleur}">${t}</text>`;
    const pas = grand ? 30 : 42;
    const cote = pas - 2;
    const hs = grand ? 32 : 40;
    // Un groupe de 4 sachets « 25 », à partir de x.
    const groupe = (x, y, g) => {
      const entoure = o.groupes || plein(g);
      let s = "";
      for (let i = 0; i < 4; i += 1) {
        const id = `${g}-${i}`;
        const pris = !entoure && touches.includes(id);
        const sachet = `<rect x="${x + i * pas + 1}" y="${y}" width="${cote}" height="${hs}" rx="4" fill="${pris ? "#fff4e8" : "#eaf3fb"}" stroke="${pris ? orange : encre}" stroke-width="${pris ? 3 : 1.8}"/>${texte(x + i * pas + pas / 2, y + hs / 2 + 6, "25", grand ? 15 : 19, pris ? orange : encre)}`;
        const zone = `<rect x="${x + i * pas}" y="${y - 8}" width="${pas}" height="${hs + 18}" fill="#fff" fill-opacity="0"/>`;
        if (!o.geste || entoure || pris) s += sachet;
        else s += `<g ${choisi === null || choisi === String(g) ? `class="dc-geste-cible" data-geste="${id}"` : `data-geste-faux="${id}"`}>${zone}${sachet}</g>`;
      }
      if (entoure) s += `<rect x="${x - 3}" y="${y - 7}" width="${4 * pas + 6}" height="${hs + 14}" rx="14" fill="none" stroke="${orange}" stroke-width="3"/>${texte(x + 2 * pas, y + hs + 28, "100", 18, orange)}`;
      return s;
    };
    let s = "";
    let y = 12;
    if (grand) {
      for (let r = 0; r < q; r += 3) {
        const n = Math.min(3, q - r);
        const x0 = (W - (n * 130 - 10)) / 2;
        for (let i = 0; i < n; i += 1) s += groupe(x0 + i * 130, y, r + i);
        y += 74;
      }
    } else {
      s += groupe((W - 4 * pas) / 2, y, 0);
      y += 84;
      const parRang = 8;
      for (let i = 1; i < q; i += 1) {
        const rang = Math.floor((i - 1) / parRang);
        const n = Math.min(parRang, q - 1 - rang * parRang);
        const x = (W - n * 48) / 2 + ((i - 1) % parRang) * 48 + 3;
        const yy = y + rang * 38;
        if (o.groupes) s += `<rect x="${x}" y="${yy}" width="42" height="30" rx="9" fill="#fff4e8" stroke="${orange}" stroke-width="2.4"/>${texte(x + 21, yy + 21, "100", 16, orange)}`;
        else for (let k = 0; k < 4; k += 1) s += `<rect x="${x + 2 + k * 9.6}" y="${yy + 9}" width="8.4" height="13" rx="2" fill="#eaf3fb" stroke="${encre}" stroke-width="1.3"/>`;
      }
      y += Math.ceil((q - 1) / parRang) * 38 + 4;
    }
    // La ligne du calcul (sa place est gardée pendant le geste).
    if (o.groupes) {
      const debut = `${o.avant} = ${q} × 100 =`;
      const vu = nombre(q * 100);
      const cherche = o.masque && !o.fini;
      const wt = decLargeur(debut, 21);
      const wc = cherche ? 72 : decLargeur(vu, 21);
      const x0 = (W - wt - wc - 8) / 2;
      s += `<text x="${(x0 + wt).toFixed(1)}" y="${y + 24}" text-anchor="end" font-size="21" font-weight="800" fill="#0755b8">${debut}</text>`;
      if (cherche) s += `<rect data-cherche="" x="${(x0 + wt + 8).toFixed(1)}" y="${y + 1}" width="${wc}" height="31" rx="7" fill="#fff" stroke="#0755b8" stroke-width="2.6"/>`;
      s += `<text${cherche ? ' class="dc-miroir" data-case="seul" data-vide=""' : ""} x="${(x0 + wt + 8 + wc / 2).toFixed(1)}" y="${y + 24}" text-anchor="middle" font-size="21" font-weight="800" fill="${cherche ? "#0755b8" : "#147447"}">${cherche ? "" : vu}</text>`;
    }
    y += 38;
    return `<svg class="dc-sachets" viewBox="0 0 ${W} ${y}" role="img" aria-label="${decrireSachets(o)}">${s}</svg>`;
  }
  function decrireSachets(o) {
    if (!o.groupes) return `${o.q * 4} sachets de 25, rangés par 4.`;
    return `${o.q} groupes de 4 sachets de 25 : ${o.q} groupes de 100. ${o.avant} = ${o.q} × 100 = ${o.masque && !o.fini ? "un nombre à trouver" : nombre(o.q * 100)}.`;
  }

  // ------------------------------------------------- les bandes sur la droite
  //
  // Je manipule (F2, F5, F6, F8) : les bandes du site posées bout à bout
  // au-dessus de la droite graduée (0 à a), la réserve dessous. Le geste est
  // forcé, une étape à la fois :
  //  - poser {d, n} : toucher la bonne bande de la réserve, n bandes « 1/d »
  //    se posent au bout ;
  //  - couper {piece, en} : toucher la bande entourée de bleu, elle se coupe
  //    en `en` morceaux égaux (le demi en deux quarts ; « 1 » en tiers) ;
  //  - fondre {piece, n, d} : toucher le paquet entouré de bleu (n bandes
  //    bout à bout), il devient UNE bande « 1/d » (5 cinquièmes → « 1 », de
  //    la couleur des cinquièmes) ;
  //  - enlever {piece, parmi} : toucher une des bandes à enlever ; la plus à
  //    droite passe en pointillés.
  // Un faux toucher fait trembler la consigne. Au bout, l'appli écrit le
  // calcul, avec l'étape (« 1/2 + 1/4 = 2/4 + 1/4 = 3/4 »).
  //   Une bande : {d (1 pour « 1 »), de (la couleur d'une bande « 1 » : celle
  //   des parts qui l'ont faite, ou qu'elle va donner), enleve, neuf}.

  // La règle, sans page (testée par node --test). L'état : {pieces, etape,
  // fini}. Un geste : {reserve: d} ou {piece: i}. Rend le nouvel état, ou
  // null pour un refus.
  function bandesDepart(depart) {
    return {pieces: depart.map(p => Object.freeze({d: p.d, de: p.de || p.d, enleve: Boolean(p.enleve), neuf: false})), etape: 0, fini: false};
  }
  function bandesGeste(etat, geste, etapes) {
    const e = etapes[etat.etape];
    if (!e || etat.fini) return null;
    const pieces = etat.pieces.map(p => Object.freeze(Object.assign({}, p, {neuf: false})));
    const bande = (d, de = d) => Object.freeze({d, de, enleve: false, neuf: true});
    let apres = null;
    if (e.geste === "poser" && geste.reserve === e.d) {
      apres = pieces.concat(Array.from({length: e.n}, () => bande(e.d)));
    } else if (e.geste === "couper" && geste.piece === e.piece) {
      const p = pieces[e.piece];
      apres = [...pieces.slice(0, e.piece), ...Array.from({length: e.en}, () => bande(p.d * e.en)), ...pieces.slice(e.piece + 1)];
    } else if (e.geste === "fondre" && geste.piece >= e.piece && geste.piece < e.piece + e.n) {
      const p = pieces[e.piece];
      apres = [...pieces.slice(0, e.piece), bande(e.d, e.d === 1 ? p.d : e.d), ...pieces.slice(e.piece + e.n)];
    } else if (e.geste === "enlever" && e.parmi.includes(geste.piece) && !pieces[geste.piece].enleve) {
      apres = pieces.slice();
      apres[e.piece] = Object.freeze(Object.assign({}, pieces[e.piece], {enleve: true, neuf: true}));
    }
    if (!apres) return null;
    const etape = etat.etape + 1;
    return {pieces: apres, etape, fini: etape >= etapes.length};
  }
  // La longueur posée, en unités (les bandes enlevées comptent : elles
  // restent dessinées).
  const longueurBandes = pieces => pieces.reduce((s, p) => s + 1 / p.d, 0);
  // Les places des bandes sur la droite (x, largeur), pour les tests et la
  // page : une unité a la même longueur pour toutes.
  function planBandes(pieces, a) {
    const u = FRACTIONS.longueur / a;
    let x = FRACTIONS.gauche;
    return pieces.map(p => {
      const place = {x, w: u / p.d};
      x += u / p.d;
      return place;
    });
  }
  // Le dessin de l'outil : les bandes, la droite, la réserve. `cible` : les
  // bandes à entourer de bleu [de, a[ ; `reserve` : les bandes de la réserve
  // (rien quand il n'y a rien à poser).
  // Modules lot 6b (F1) : les décimaux sous la droite, d'après la
  // longueur posée — les graduations franchies portent leur décimal, la
  // graduation où arrivent les bandes « ? » (quand c'est fini), les entiers
  // toujours ; jamais le décimal de l'arrivée (c'est la réponse).
  const decimalDe = (k, grad) => String(Math.round(k / grad * 1000) / 1000).replace(".", ",");
  // `arrivee` : la graduation où les bandes vont arriver (4/2 : l'entier
  // 2) — rien n'y est écrit avant la fin.
  function nombresBandes(longueur, a, grad, fini, arrivee = null) {
    const fin = Math.round(longueur * grad);
    const nombres = [];
    for (let k = 0; k <= a * grad; k += 1) {
      if (fini && k === fin) nombres.push(Object.freeze({k, texte: "?", cherche: true}));
      else if (k === arrivee) continue;
      else if (k % grad === 0 || k < fin) nombres.push(Object.freeze({k, texte: decimalDe(k, grad)}));
    }
    return nombres;
  }
  // `montre` (lot 7-0) : l'étape attendue, quand l'outil montre le geste —
  // la bande de la réserve à poser, ou les bandes à couper, fondre, enlever
  // brillent.
  function bandesSvg({pieces, a, grad, reserve = [], reserveVide = false, cible = null, fini = false, nombres = null, image = false, revele = null, montre = null}) {
    const {gauche: G, longueur: L, bande: h, encre} = FRACTIONS;
    const u = L / a;
    const places = planBandes(pieces, a);
    const y = 8;
    let s = "";
    pieces.forEach((p, i) => {
      const {x, w} = places[i];
      const fond = p.enleve ? "#fff" : couleurBande(p.d === 1 ? p.de : p.d);
      s += `<rect data-piece="${i}" x="${x.toFixed(2)}" y="${y}" width="${w.toFixed(2)}" height="${h}" fill="${fond}" stroke="${p.enleve ? FRACTIONS.enleve : "#111827"}" stroke-width="${p.enleve ? 2 : 1.4}"${p.enleve ? ' stroke-dasharray="6 4"' : ""}/>`;
      if (w >= 16) s += `<g pointer-events="none">${etiquetteSvg(x + w / 2, y + h / 2, p.d === 1 ? "1" : `1/${p.d}`, {taille: w < 26 ? 11 : w < 34 ? 13 : 16, dans: w, encre: p.enleve ? FRACTIONS.enleve : encreBande(p.d === 1 ? p.de : p.d)})}</g>`;
      // Les bandes qui viennent d'arriver : un éclair vert qui s'efface
      // (lot « bandes et croix ») — jamais quand c'est fini, et l'outil
      // l'oublie aussitôt dessiné (un nouveau dessin ne le remontre pas).
      if (p.neuf && !p.enleve && !fini) s += `<rect class="dc-bande-neuve" x="${(x + 1.6).toFixed(2)}" y="${y + 1.6}" width="${Math.max(0, w - 3.2).toFixed(2)}" height="${h - 3.2}" fill="none" stroke="${FRACTIONS.trouve}" stroke-width="3" pointer-events="none"/>`;
    });
    if (montre && montre.geste !== "poser") {
      const indices = montre.geste === "enlever" ? montre.parmi.filter(i => pieces[i] && !pieces[i].enleve)
        : montre.geste === "fondre" ? Array.from({length: montre.n}, (_, k) => montre.piece + k) : [montre.piece];
      indices.forEach(i => {
        const p = places[i];
        if (p) s += `<rect class="dc-montre" x="${(p.x - 5).toFixed(2)}" y="${y - 6}" width="${(p.w + 10).toFixed(2)}" height="${h + 12}" rx="8" fill="none" stroke="#f58220" stroke-width="5" pointer-events="none"/>`;
      });
    }
    if (cible) {
      const p1 = places[cible[0]];
      const p2 = places[cible[1] - 1];
      s += `<rect class="dc-cible" x="${(p1.x - 3).toFixed(2)}" y="${y - 4}" width="${(p2.x + p2.w - p1.x + 6).toFixed(2)}" height="${h + 8}" rx="7" fill="none" stroke="${FRACTIONS.cherche}" stroke-width="3.5" pointer-events="none"/>`;
    }
    if (fini) {
      const bout = places.filter((_, i) => !pieces[i].enleve).pop();
      if (bout) s += `<line x1="${(bout.x + bout.w).toFixed(2)}" y1="${y + h}" x2="${(bout.x + bout.w).toFixed(2)}" y2="${y + h + 14}" stroke="${FRACTIONS.cherche}" stroke-width="2" stroke-dasharray="4 3"/>`;
    }
    // Les décimaux : à l'arrivée, « ? », ou le décimal sur la correction
    // (`revele`).
    const marques = nombres && revele !== null ? nombres.map(n => (n.cherche ? Object.freeze({k: n.k, texte: revele}) : n)) : nombres;
    const droite = droiteSvg(y + h + 14, a, grad, {nombres: marques});
    s += droite.svg;
    let H = droite.bas + 2;
    if (reserve.length) {
      s += `<line x1="${G}" y1="${H}" x2="${G + L}" y2="${H}" stroke="#cfdde8" stroke-width="2"/>`;
      const yr = H + 8;
      const largeurs = reserve.map(d => u / d);
      let x = G + (L - largeurs.reduce((m, n) => m + n, 0) - (reserve.length - 1) * 14) / 2;
      reserve.forEach((d, k) => {
        if (reserveVide) { x += largeurs[k] + 14; return; }
        if (montre && montre.geste === "poser" && montre.d === d) s += `<rect class="dc-montre" x="${(x - 5).toFixed(2)}" y="${yr - 5}" width="${(largeurs[k] + 10).toFixed(2)}" height="${h + 6}" rx="8" fill="none" stroke="#f58220" stroke-width="5" pointer-events="none"/>`;
        s += `<g data-reserve="${d}" class="dc-bande-reserve"><rect x="${x.toFixed(2)}" y="${yr}" width="${largeurs[k].toFixed(2)}" height="${h - 4}" fill="${couleurBande(d)}" stroke="#111827" stroke-width="1.4"/>`
          + `<g pointer-events="none">${etiquetteSvg(x + largeurs[k] / 2, yr + (h - 4) / 2, `1/${d}`, {taille: largeurs[k] < 34 ? 12 : 16, dans: largeurs[k], encre: encreBande(d)})}</g></g>`;
        x += largeurs[k] + 14;
      });
      H = yr + h;
    }
    if (image) return `<svg class="dc-fractions dc-bandes-image" viewBox="0 0 ${FRACTIONS.largeur} ${Math.ceil(H)}" role="img" aria-label="${decrireBandesImage(pieces, marques)}">${s}</svg>`;
    return `<svg class="dc-bandes-svg" viewBox="0 0 ${FRACTIONS.largeur} ${Math.ceil(H)}">${s}</svg>`;
  }
  // F1 : les bandes posées, dessinées comme une image (Je représente,
  // l'aide de l'entraînement, la correction, « À retenir »).
  //   o : {outil: "bandes-droite", pieces, a, grad, decimaux, revele (le
  //        décimal de l'arrivée, sur la correction ; sinon « ? »)}
  function bandesImage(o) {
    const nombres = o.decimaux ? nombresBandes(longueurBandes(o.pieces), o.a, o.grad, true) : null;
    return bandesSvg({pieces: o.pieces, a: o.a, grad: o.grad, fini: true, nombres, image: true, revele: o.revele === undefined ? null : o.revele});
  }
  // Sans la réponse : les bandes posées et les graduations écrites.
  function decrireBandesImage(pieces, nombres) {
    const graduations = nombres ? ` ${lireDroite(0, null, {}, nombres)}` : "";
    return `Bandes posées sur la droite graduée : ${pieces.filter(p => !p.enleve).map(p => (p.d === 1 ? "1" : nomFraction(1, p.d))).join(", ")}.${graduations}`;
  }
  // Ce que voit l'élève, pour un lecteur d'écran.
  function decrireBandes(pieces) {
    if (!pieces.length) return "La droite graduée, rien n’est posé.";
    const restes = pieces.filter(p => !p.enleve).map(p => (p.d === 1 ? "1" : nomFraction(1, p.d)));
    const enleves = pieces.filter(p => p.enleve).length;
    return `Sur la droite : ${restes.join(", ") || "rien"}${enleves ? ` ; ${accorder(enleves, "bande enlevée", "bandes enlevées")}` : ""}.`;
  }

  // L'outil à toucher. options : {a, grad, depart, etapes (chacune avec sa
  // consigne), reserve, traces, surFini}. Au clavier : Entrée ou Espace font
  // le geste attendu.
  function bandesManip(zone, options) {
    const {a, grad = 1, depart = [], etapes, reserve = [], traces = [], surFini = null, decimaux = false, arrivee = null, ecritures = null, surEcriture = null, sansReponse = false} = options;
    let jeu = bandesDepart(depart);
    const etat = {refus: 0, premier: true};
    const suivi = suiviRefus(options.guide === true);
    compteurAides += 1;
    const bloc = document.createElement("div");
    bloc.className = "dc-bandes";
    const consigne = document.createElement("p");
    consigne.className = "consigne";
    consigne.id = `dc-consigne-${compteurAides}`;
    const scene = document.createElement("div");
    scene.className = "dc-bandes-scene dc-attente";
    scene.tabIndex = 0;
    scene.setAttribute("role", "button");
    scene.setAttribute("aria-describedby", consigne.id);
    const trace = document.createElement("p");
    trace.className = "dc-trace";
    trace.setAttribute("role", "status");
    trace.setAttribute("aria-live", "polite");
    const annonce = zoneAnnonce();
    // Lot « aides validées » (A-3) : le « × 2 » de la fraction qu'on vient
    // de couper, au-dessus de la consigne ; le calcul réécrit (la page le
    // pose dans la carte du calcul, `surEcriture`).
    const fois = document.createElement("div");
    fois.className = "dc-bandes-fois";
    fois.hidden = true;
    bloc.append(fois, consigne, scene, trace, annonce);
    zone.replaceChildren(bloc);
    let ecritureVue = "";
    function majEcriture() {
      if (!ecritures) return;
      const vue = jeu.fini ? null : [...ecritures.liste].reverse().find(e => jeu.etape >= e.apres) || null;
      fois.hidden = !vue;
      fois.innerHTML = vue ? foisFraction({op: "×", k: vue.fois.k, gauche: vue.fois.gauche, droite: vue.fois.droite, cache: null, montre: true, trouve: true, haut: true, bas: true, trouveHaut: true, trouveBas: true}) : "";
      const texte = jeu.fini ? ecritures.fin.texte : vue ? vue.texte : "";
      if (texte !== ecritureVue) {
        ecritureVue = texte;
        if (texte && typeof surEcriture === "function") surEcriture(texte, jeu.fini);
      }
    }

    const attendue = () => etapes[jeu.etape] || null;
    function cible() {
      const e = attendue();
      if (!e || jeu.fini) return null;
      if (e.geste === "couper") return [e.piece, e.piece + 1];
      if (e.geste === "fondre") return [e.piece, e.piece + e.n];
      return null;
    }
    function dessiner() {
      const e = attendue();
      // Fini : la consigne s'efface, la trace écrit le calcul.
      // Lot 7-0 : le geste montré — la bande à toucher brille.
      ecrireTexte(consigne, jeu.fini ? "" : suivi.insiste ? (e.geste === "enlever" ? "Touche une bande qui brille." : "Touche la bande qui brille.") : e.consigne);
      // La réserve, tant qu'il y a une bande à poser (la même place après :
      // rien ne bouge, elle est seulement vide).
      const poser = etapes.some(x => x.geste === "poser");
      const resteAPoser = !jeu.fini && etapes.slice(jeu.etape).some(x => x.geste === "poser");
      // F1 (lot 6b) : les décimaux s'écrivent sous les graduations franchies.
      const nombres = decimaux ? nombresBandes(longueurBandes(jeu.pieces.filter(p => !p.enleve)), a, grad, jeu.fini, arrivee) : null;
      scene.innerHTML = bandesSvg({pieces: jeu.pieces, a, grad, reserve: poser ? reserve : [], reserveVide: poser && !resteAPoser, cible: cible(), fini: jeu.fini, nombres, montre: suivi.montre && !jeu.fini ? e : null});
      scene.setAttribute("aria-label", `${decrireBandes(jeu.pieces)}${jeu.fini ? "" : " Touche pour faire le geste."}`);
      const pilules = [];
      if (jeu.fini && traces.length && !sansReponse) {
        const b = document.createElement("b");
        b.className = "ok";
        ecrireTexte(b, traces[traces.length - 1].texte);
        pilules.push(b);
      }
      if (jeu.fini && ecritures && ecritures.fin.ligne.length) {
        const ligne = document.createElement("span");
        ligne.className = "dc-bandes-ligne";
        ligne.append(...ecritures.fin.ligne.map(t => ecrireTexte(document.createElement("span"), t)));
        pilules.push(ligne);
      }
      trace.replaceChildren(...pilules);
      majEcriture();
    }
    function leverRefus() {
      clearTimeout(etat.refus);
      etat.refus = 0;
      consigne.classList.remove("est-refus");
    }
    function refuser() {
      clearTimeout(etat.refus);
      if (suivi.refuse()) {
        figerConsigne(consigne);
        consigne.classList.remove("est-refus");
        dessiner();
        annonce.annoncer(consigne.textContent);
        return;
      }
      consigne.classList.remove("est-refus");
      void consigne.offsetWidth;
      consigne.classList.add("est-refus");
      annonce.annoncer(consigne.textContent);
      etat.refus = setTimeout(leverRefus, 1800);
    }
    function jouer(geste) {
      if (jeu.fini) return;
      const apres = bandesGeste(jeu, geste, etapes);
      bloc.dispatchEvent(new CustomEvent("bande", {bubbles: true, detail: Object.assign({accepte: Boolean(apres)}, geste)}));
      if (!apres) { refuser(); return; }
      leverRefus();
      suivi.accepte(); libererConsigne(consigne);
      jeu = apres;
      if (etat.premier) { etat.premier = false; scene.classList.remove("dc-attente"); }
      if (jeu.fini) bloc.classList.add("est-finie");
      dessiner();
      // L'éclair vert est montré une fois : les bandes ne sont plus neuves.
      jeu = Object.assign({}, jeu, {pieces: jeu.pieces.map(p => (p.neuf ? Object.freeze(Object.assign({}, p, {neuf: false})) : p))});
      annonce.annoncer(jeu.fini && traces.length && !sansReponse ? lireFraction(traces[traces.length - 1].texte) : decrireBandes(jeu.pieces));
      if (jeu.fini && typeof surFini === "function") surFini();
    }
    // Le geste attendu, comme si l'élève touchait la bonne chose (clavier).
    function gesteAttendu() {
      const e = attendue();
      if (!e) return null;
      if (e.geste === "poser") return {reserve: e.d};
      return {piece: e.piece};
    }
    scene.addEventListener("click", event => {
      const cibleTouchee = event.target.closest && event.target.closest("[data-piece], [data-reserve]");
      if (!cibleTouchee) { if (!jeu.fini) refuser(); return; }
      if (cibleTouchee.hasAttribute("data-reserve")) jouer({reserve: Number(cibleTouchee.getAttribute("data-reserve"))});
      else jouer({piece: Number(cibleTouchee.getAttribute("data-piece"))});
    });
    scene.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      event.stopPropagation();
      const geste = gesteAttendu();
      if (geste) jouer(geste);
    });
    if (!etapes.length) jeu.fini = true;
    dessiner();
    return {
      outil: "bandes",
      element: bloc,
      refuserSansGeste() { if (!jeu.fini) refuser(); },
      get montre() { return suivi.montre; },
      detruire() {
        clearTimeout(etat.refus);
        annonce.arreter();
      },
      mesurer() {},
      get deborde() { return bloc.scrollWidth > zone.clientWidth + 1; },
      get fini() { return jeu.fini; },
      get etape() { return jeu.etape; },
      get pieces() { return jeu.pieces.map(p => ({d: p.d, de: p.de, enleve: p.enleve})); },
      jouer,
      gesteAttendu
    };
  }

  // ------------------------------------------- F3 : le tout et ses parts
  //
  // Modules lot 6b (décisions du 04/11, planche choix-6 et retouches de
  // 20 h 15) : en haut, une barre entière avec le tout écrit dedans
  // (« 60 kg ») ; dessous, COLLÉE, une barre de même longueur coupée en d
  // cases égales ; la 1re case, la part cherchée, en bleu clair entourée
  // d'un trait bleu épais, le « ? » écrit dedans en bleu. Aucun chiffre de
  // la réponse : la correction l'écrit dans la case.
  //   o : {outil: "tout-parts", tout (texte), d, trouve: null | {texte, vert}}
  const PARTS = Object.freeze({barre: 46, barreGrande: 64, pas: 24, rayon: 9, parRangeeTas: 14, clair: "#dce7f7"});
  function caseCherchee(x, y, w, h, texte, couleur, {grand = false} = {}) {
    // (Lot « les fractions de 6e » : une fraction s'écrit à la française,
    // numérateur sur la barre — « Fraction et quotient », une part de 2,
    // c'est 2/3.)
    const frac = /^(\d+)\/(\d+)$/.exec(String(texte));
    if (frac) {
      const t = Math.min(grand ? 20 : 15, (h - 10) / 2.2, (w - 6) / (Math.max(frac[1].length, frac[2].length) * .62 + .4));
      return `<rect x="${x.toFixed(2)}" y="${y}" width="${w.toFixed(2)}" height="${h}" fill="${PARTS.clair}"/>`
        + etiquetteSvg(x + w / 2, y + h / 2 - 2, texte, {taille: Number(t.toFixed(1)), encre: couleur, dans: w});
    }
    const taille = Math.min(24, (w - 8) / (Math.max(1, String(texte).length) * .6));
    return `<rect x="${x.toFixed(2)}" y="${y}" width="${w.toFixed(2)}" height="${h}" fill="${PARTS.clair}"/>`
      + `<text x="${(x + w / 2).toFixed(2)}" y="${(y + h / 2 + taille * .36).toFixed(2)}" text-anchor="middle" font-size="${taille.toFixed(1)}" font-weight="800" fill="${couleur}">${texte}</text>`;
  }
  // Lot 7c (F4, « 2/3 de 12 œufs ») : `pris` parts prises (2 et plus),
  // en bleu clair, entourées ensemble ; `part` : la valeur d'une part,
  // écrite dans les parts prises (en vert à l'étape qui la trouve) ;
  // l'accolade sous les parts prises, c'est la réponse (`trouve`, ou « ? »).
  // Lot « quatre aides guidées » (23/12/2026) : `unePart` — 75 % de 8, une
  // étape après l'autre. 0 : la première part cherchée, son accolade « 25 %
  // de 8 » ; son « ? » se remplit pendant la frappe, et la même valeur
  // s'écrit dans toutes les parts. 1 : les parts prises en couleur, « 75 %
  // de 8 = ? ». 2 : la réponse, en vert.
  function partsUneParUne(o) {
    const {gauche: G, longueur: L, encre, cherche, trouve} = FRACTIONS;
    const R = PARTS.barre;
    const w = L / o.d;
    const y1 = 4;
    const y2 = y1 + R;
    const k0 = o.unePart;
    const pris = k0 ? o.pris : 1;
    const texte = (x, y, t, couleur, miroir = null) => `<text${miroir === null ? "" : ` class="dc-miroir" data-case="seul" data-vide="${miroir}"`} x="${x.toFixed(2)}" y="${y + R / 2 + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="${couleur}">${t}</text>`;
    let s = `<rect x="${G}" y="${y1}" width="${L}" height="${R}" fill="#fff" stroke="${encre}" stroke-width="2.6"/>` + texte(G + L / 2, y1, o.tout, encre);
    for (let k = 0; k < o.d; k += 1) {
      const x = G + k * w;
      s += `<rect x="${x.toFixed(2)}" y="${y2}" width="${w.toFixed(2)}" height="${R}" fill="${k < pris ? PARTS.clair : "#fff"}" stroke="${encre}" stroke-width="2.6"/>`;
      s += k0 ? texte(x + w / 2, y2, o.part.texte, k < pris ? trouve : encre) : texte(x + w / 2, y2, k ? "" : "?", cherche, k ? "" : "?");
    }
    s += `<rect x="${G + 1.6}" y="${y2 + 1.6}" width="${(w * pris - 3.2).toFixed(2)}" height="${R - 3.2}" fill="none" stroke="${k0 === 2 ? trouve : cherche}" stroke-width="3.5"/>`;
    const nom = !k0 ? o.nomPart : `${o.calculEnBas ? "" : `${o.accolade} = `}${k0 === 2 ? o.trouve.texte : "?"}`;
    let sous = accolade(G + 2, G + pris * w - 2, y2 + R + 4, nom, k0 === 1, k0 === 2, [2, FRACTIONS.largeur - 2], k0 && o.calculEnBas ? "000" : "");
    if (k0 === 1) sous = sous.replace(/\?<\/text>$/, '<tspan class="dc-miroir" data-case="seul" data-vide="?">?</tspan></text>');
    return `<svg class="dc-fractions dc-tout-parts" viewBox="0 0 ${FRACTIONS.largeur} ${y2 + R + 58}" role="img" aria-label="${decrireToutParts(k0 ? o : {tout: o.tout, d: o.d})}">${s}${sous}</svg>`;
  }
  function toutParts(o) {
    if (Number.isInteger(o.unePart)) return partsUneParUne(o);
    const {gauche: G, encre, cherche} = FRACTIONS;
    // Lot « la 6e complète » : plus de parts prises que de parts dans le
    // tout (5/4 × 8) — le tout garde sa barre, les parts de plus la
    // prolongent dessous, en tirets ; une accolade nommée (`accolade`,
    // « 25 % de 48 ») se pose même sous une seule part.
    const parts = Math.max(o.d, o.pris || 0);
    const L = FRACTIONS.longueur * o.d / parts;
    // (Lot « les fractions de 6e », choix de Gwenaël : `grand` — des parts
    // plus hautes, pour qu'une fraction écrite dans une part se lise au
    // téléphone.)
    const R = o.grand ? PARTS.barreGrande : PARTS.barre;
    const g = {grand: Boolean(o.grand)};
    const w = L / o.d;
    const y1 = 4;
    const y2 = y1 + R;
    const pris = o.pris >= 2 || o.accolade ? o.pris : 0;
    // Lot « les fractions de 6e » (« Fraction et quotient », 7 × 3/7) : le
    // tout est cherché (`toutCherche`) — la barre du haut porte « ? » (ou la
    // réponse, `trouve`), entourée de bleu ; la première part dit sa valeur.
    const tc = Boolean(o.toutCherche);
    const texteTout = tc ? (o.trouve ? o.trouve.texte : "?") : o.tout;
    const couleurTout = tc ? (o.trouve ? (o.trouve.vert ? FRACTIONS.trouve : encre) : cherche) : encre;
    let s = `<rect x="${G}" y="${y1}" width="${L}" height="${R}" fill="${tc ? PARTS.clair : "#fff"}"/>`
      + `<text x="${G + L / 2}" y="${y1 + R / 2 + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="${couleurTout}">${texteTout}</text>`;
    // V7 (18/12, « une part d'abord ») : la part cherchée (`part.cherche`)
    // porte un « ? » bleu ; l'accolade attend (`attendTout`), sans « ? ».
    const couleurPart = o.part && o.part.vert ? FRACTIONS.trouve : o.part && o.part.cherche ? cherche : encre;
    for (let k = o.d; k < parts; k += 1) {
      s += caseCherchee(G + k * w, y2, w, R, o.part ? o.part.texte : "", couleurPart);
      s += `<rect x="${(G + k * w).toFixed(2)}" y="${y2}" width="${w.toFixed(2)}" height="${R}" fill="none" stroke="${encre}" stroke-width="2.6" stroke-dasharray="6 4"/>`;
    }
    for (let k = 0; k < o.d; k += 1) {
      if (pris && k < pris) s += caseCherchee(G + k * w, y2, w, R, o.part ? o.part.texte : "", couleurPart);
      else if (!pris && k === 0 && tc) s += caseCherchee(G, y2, w, R, o.part ? o.part.texte : "", encre, g);
      else if (!pris && k === 0) s += caseCherchee(G, y2, w, R, o.trouve ? o.trouve.texte : "?", o.trouve ? (o.trouve.vert ? FRACTIONS.trouve : encre) : cherche, g);
      else s += `<rect x="${(G + k * w).toFixed(2)}" y="${y2}" width="${w.toFixed(2)}" height="${R}" fill="#fff"/>`;
    }
    s += `<rect x="${G}" y="${y1}" width="${L}" height="${R}" fill="none" stroke="${encre}" stroke-width="2.6"/>`;
    for (let k = 0; k < o.d; k += 1) s += `<rect x="${(G + k * w).toFixed(2)}" y="${y2}" width="${w.toFixed(2)}" height="${R}" fill="none" stroke="${encre}" stroke-width="2.6"/>`;
    const vert = pris ? Boolean(o.trouve && o.trouve.vert) : Boolean(o.trouve && o.trouve.vert);
    if (tc) s += `<rect x="${G + 1.6}" y="${y1 + 1.6}" width="${(L - 3.2).toFixed(2)}" height="${R - 3.2}" fill="none" stroke="${vert ? FRACTIONS.trouve : cherche}" stroke-width="3.5"/>`;
    else s += `<rect x="${G + 1.6}" y="${y2 + 1.6}" width="${(w * (pris || 1) - 3.2).toFixed(2)}" height="${R - 3.2}" fill="none" stroke="${vert ? FRACTIONS.trouve : cherche}" stroke-width="3.5"/>`;
    let bas = y2 + R + 4;
    if (pris) {
      const valeur = o.trouve ? o.trouve.texte : o.attendTout ? "" : "?";
      s += accolade(G + 2, G + pris * w - 2, y2 + R + 4, o.accolade && !(valeur && repete(o, o.accolade)) ? `${o.accolade}${valeur ? ` = ${valeur}` : ""}` : valeur, !o.trouve && !o.attendTout, Boolean(o.trouve && o.trouve.vert), [2, FRACTIONS.largeur - 2], repete(o, o.accolade || "") ? "000" : "");
      bas = y2 + R + 4 + 54;
    }
    return `<svg class="dc-fractions dc-tout-parts" viewBox="0 0 ${FRACTIONS.largeur} ${bas}" role="img" aria-label="${decrireToutParts(o)}">${s}</svg>`;
  }
  function decrireToutParts(o) {
    if (o.toutCherche) return `Schéma en barres. En haut, le tout, à trouver${o.trouve ? ` : ${o.trouve.texte}` : " : ?"}. En dessous, ${o.d} parts égales ; une part : ${o.part ? o.part.texte : "?"}.`;
    if (o.pris >= 2 || o.accolade) {
      const part = o.part ? ` Une part : ${o.part.texte}.` : "";
      return `Schéma en barres. En haut, le tout : ${o.tout}. En dessous, ${o.d} parts égales ; les ${o.pris} premières sont prises.${part} Ensemble : ${o.trouve ? o.trouve.texte : "?"}.`;
    }
    return `Schéma en barres. En haut, le tout : ${o.tout}. En dessous, ${o.d} parts égales. La première part, ${o.trouve ? `: ${o.trouve.texte}` : "à trouver : ?"}.`.replace("part, :", "part :");
  }

  // Les billes « façon Singapour » (F3, Je manipule) : les billes sont dans
  // la barre du haut (le tas) ; un toucher sur le tas = un tour de
  // distribution, une bille tombe dans chaque case. Le tas vide, la 1re
  // case se colorie (la part cherchée) ; un toucher de plus ne change
  // rien. La règle, sans page (testée par node --test). L'état :
  // {tours, fini} ; un geste : {tas: true} ou {case: i}. Rend le nouvel
  // état, ou null pour un refus.
  function billesDepart() {
    return {tours: 0, prises: [], fini: false};
  }
  // Lot 7c (F4, `prendre` : a parts) : le tas vide, on prend les parts —
  // un toucher sur une case encore libre la prend ; fini quand a cases
  // sont prises. L'état garde `prises` (les cases prises, dans l'ordre).
  function billesGeste(etat, geste, {n, d, prendre = 0}) {
    if (etat.fini || !geste) return null;
    const partage = etat.tours * d === n;
    if (prendre >= 2 && partage) {
      const prises = etat.prises || [];
      if (!Number.isInteger(geste.case) || geste.case < 0 || geste.case >= d || prises.includes(geste.case)) return null;
      const apres = [...prises, geste.case];
      return {tours: etat.tours, prises: apres, fini: apres.length === prendre};
    }
    if (geste.tas !== true || (etat.tours + 1) * d > n) return null;
    const tours = etat.tours + 1;
    return {tours, prises: [], fini: prendre >= 2 ? false : tours * d === n};
  }
  // La place des billes : le tas en rangées de 14, chaque case en rangées
  // de ce qui y tient ; les hauteurs sont fixées au départ (rien ne bouge
  // pendant le partage).
  function planBilles({n, d}) {
    const {pas} = PARTS;
    const w = FRACTIONS.longueur / d;
    const parCase = Math.max(1, Math.floor((w - 4) / pas));
    const hTas = Math.max(PARTS.barre, Math.ceil(n / PARTS.parRangeeTas) * pas + 12);
    const hCase = Math.max(PARTS.barre, Math.ceil(n / d / parCase) * pas + 12);
    return {w, parCase, hTas, hCase};
  }
  function rangeesDe(nombre, parRangee, cx, cy) {
    const rangees = Math.ceil(nombre / parRangee);
    const places = [];
    for (let b = 0; b < nombre; b += 1) {
      const r = Math.floor(b / parRangee);
      const dansRangee = Math.min(parRangee, nombre - r * parRangee);
      places.push([cx - (dansRangee - 1) * PARTS.pas / 2 + (b % parRangee) * PARTS.pas, cy - (rangees - 1) * PARTS.pas / 2 + r * PARTS.pas]);
    }
    return places;
  }
  function billesSvg({n, d, tout, tours, fini, cible = false, montre = false, prendre = 0, prises = []}) {
    const {gauche: G, longueur: L, encre, bleu, cherche} = FRACTIONS;
    const {w, parCase, hTas, hCase} = planBilles({n, d});
    const y1 = 6;
    const y2 = y1 + hTas;
    const tas = n - tours * d;
    const bille = (x, y, couleur, bord = encre, epais = 1.6) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${PARTS.rayon}" fill="${couleur}" stroke="${bord}" stroke-width="${epais}"/>`;
    let s = `<g data-tas="1"><rect x="${G}" y="${y1}" width="${L}" height="${hTas}" fill="#fff"/>`;
    if (tas) rangeesDe(tas, PARTS.parRangeeTas, G + L / 2, y1 + hTas / 2).forEach(([x, y]) => { s += bille(x, y, "#dbe6f5"); });
    else s += `<text x="${G + L / 2}" y="${y1 + hTas / 2 + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="${encre}">${tout}</text>`;
    s += "</g>";
    const aPrendre = prendre >= 2;
    const partage = tours * d === n;
    for (let k = 0; k < d; k += 1) {
      const x = G + k * w;
      const prise = aPrendre ? prises.includes(k) : k === 0 && fini;
      s += `<rect data-case="${k}" x="${x.toFixed(2)}" y="${y2}" width="${w.toFixed(2)}" height="${hCase}" fill="${prise ? PARTS.clair : "#fff"}"/>`;
      // (Le doigt posé sur une bille touche sa case.)
      s += '<g pointer-events="none">';
      rangeesDe(tours, parCase, x + w / 2, y2 + hCase / 2).forEach(([bx, by], b) => {
        const neuve = !fini && !(aPrendre && partage) && b === tours - 1;
        s += bille(bx, by, prise ? bleu : neuve ? "#e5f7eb" : "#dbe6f5", neuve ? FRACTIONS.trouve : encre, neuve ? 2.6 : 1.6);
      });
      s += "</g>";
    }
    s += `<rect x="${G}" y="${y1}" width="${L}" height="${hTas}" fill="none" stroke="${encre}" stroke-width="2.6" pointer-events="none"/>`;
    for (let k = 0; k < d; k += 1) s += `<rect x="${(G + k * w).toFixed(2)}" y="${y2}" width="${w.toFixed(2)}" height="${hCase}" fill="none" stroke="${encre}" stroke-width="2.6" pointer-events="none"/>`;
    if (aPrendre) {
      // Chaque case prise s'entoure ; tant qu'il en manque, les cases libres
      // sont la cible (la suivante brille quand le geste est montré).
      prises.forEach(k => { s += `<rect x="${(G + k * w + 1.6).toFixed(2)}" y="${y2 + 1.6}" width="${(w - 3.2).toFixed(2)}" height="${hCase - 3.2}" fill="none" stroke="${cherche}" stroke-width="3.5" pointer-events="none"/>`; });
      if (partage && !fini && cible) s += `<rect class="dc-cible" x="${G - 3}" y="${y2 - 3}" width="${L + 6}" height="${hCase + 6}" rx="7" fill="none" stroke="${cherche}" stroke-width="2" stroke-dasharray="6 5" pointer-events="none"/>`;
      if (partage && !fini && montre) {
        const k = [...Array(d).keys()].find(i => !prises.includes(i));
        s += `<rect class="dc-montre" x="${(G + k * w - 5).toFixed(2)}" y="${y2 - 5}" width="${(w + 10).toFixed(2)}" height="${hCase + 10}" rx="9" fill="none" stroke="#f58220" stroke-width="5" pointer-events="none"/>`;
      }
    } else if (fini) s += `<rect x="${G + 1.6}" y="${y2 + 1.6}" width="${(w - 3.2).toFixed(2)}" height="${hCase - 3.2}" fill="none" stroke="${cherche}" stroke-width="3.5" pointer-events="none"/>`;
    if (cible && !partage) s += `<rect class="dc-cible" x="${G - 3}" y="${y1 - 3}" width="${L + 6}" height="${hTas + 6}" rx="7" fill="none" stroke="${cherche}" stroke-width="3.5" pointer-events="none"/>`;
    if (montre && !partage) s += `<rect class="dc-montre" x="${G - 8}" y="${y1 - 8}" width="${L + 16}" height="${hTas + 16}" rx="10" fill="none" stroke="#f58220" stroke-width="5" pointer-events="none"/>`;
    return `<svg class="dc-billes-svg" viewBox="0 0 ${FRACTIONS.largeur} ${y2 + hCase + 4}">${s}</svg>`;
  }
  // Ce que voit l'élève, pour un lecteur d'écran.
  function decrireBilles({n, d, tours, fini, prendre = 0, prises = []}) {
    const tas = n - tours * d;
    const fin = prendre >= 2 ? (prises.length ? ` Cases prises : ${prises.length} sur ${prendre}.` : "") : fini ? " La première case est coloriée." : "";
    return `${d} cases. Le tas : ${tas ? accorder(tas, "bille", "billes") : "vide"}. Dans chaque case : ${tours ? accorder(tours, "bille", "billes") : "rien"}.${fin}`;
  }

  // L'outil à toucher. options : {n, d, tout, consigne, consigneFin, traces,
  // surFini}. Au clavier : Entrée ou Espace font un tour.
  function billesManip(zone, options) {
    const {n, d, tout, consigne: texteConsigne, consigneFin = "", traces = [], surFini = null, prendre = 0, consignePrendre = "", sansReponse = false} = options;
    let jeu = billesDepart();
    const etat = {refus: 0, premier: true};
    const suivi = suiviRefus(options.guide === true);
    compteurAides += 1;
    const bloc = document.createElement("div");
    bloc.className = "dc-bandes dc-billes";
    const consigne = document.createElement("p");
    consigne.className = "consigne";
    consigne.id = `dc-consigne-${compteurAides}`;
    const scene = document.createElement("div");
    scene.className = "dc-bandes-scene dc-billes-scene dc-attente";
    scene.tabIndex = 0;
    scene.setAttribute("role", "button");
    scene.setAttribute("aria-describedby", consigne.id);
    const trace = document.createElement("p");
    trace.className = "dc-trace";
    trace.setAttribute("role", "status");
    trace.setAttribute("aria-live", "polite");
    const annonce = zoneAnnonce();
    bloc.append(consigne, scene, trace, annonce);
    zone.replaceChildren(bloc);

    function dessiner() {
      // Lot 7-0 : le geste montré — le tas brille.
      // (Lot 7c : après le partage, on prend les parts — une case touchée.)
      const aPrendre = prendre >= 2 && jeu.tours * d === n;
      ecrireTexte(consigne, jeu.fini ? consigneFin : aPrendre ? (suivi.insiste ? "Touche la case qui brille." : consignePrendre) : suivi.insiste ? "Touche le tas qui brille." : texteConsigne);
      scene.innerHTML = billesSvg({n, d, tout, tours: jeu.tours, fini: jeu.fini, cible: true, montre: suivi.montre, prendre, prises: jeu.prises || []});
      scene.setAttribute("aria-label", `${decrireBilles({n, d, tours: jeu.tours, fini: jeu.fini, prendre, prises: jeu.prises || []})}${jeu.fini ? "" : aPrendre ? " Touche une case." : " Touche le tas."}`);
      const pilule = document.createElement("b");
      if (sansReponse) {
        // Rien sous les cases : l'élève compte les billes d'une case.
      } else if (jeu.fini && traces.length) {
        pilule.className = "ok";
        ecrireTexte(pilule, traces[traces.length - 1].texte);
      } else if (jeu.tours && prendre >= 2 && (jeu.prises || []).length) {
        pilule.textContent = `${jeu.prises.length} part${jeu.prises.length > 1 ? "s" : ""} : ${accorder(jeu.prises.length * jeu.tours, "bille", "billes")}`;
      } else if (jeu.tours) {
        pilule.textContent = `${accorder(jeu.tours, "bille", "billes")} dans chaque case`;
      }
      trace.replaceChildren(...(pilule.textContent ? [pilule] : []));
    }
    function leverRefus() {
      clearTimeout(etat.refus);
      etat.refus = 0;
      consigne.classList.remove("est-refus");
    }
    function refuser() {
      clearTimeout(etat.refus);
      if (suivi.refuse()) {
        figerConsigne(consigne);
        consigne.classList.remove("est-refus");
        dessiner();
        annonce.annoncer(consigne.textContent);
        return;
      }
      consigne.classList.remove("est-refus");
      void consigne.offsetWidth;
      consigne.classList.add("est-refus");
      annonce.annoncer(consigne.textContent);
      etat.refus = setTimeout(leverRefus, 1800);
    }
    function jouer(geste) {
      // (Tout est fait : un toucher de plus ne change rien, et ne demande rien.)
      if (jeu.fini) return;
      const apres = billesGeste(jeu, geste, {n, d, prendre});
      bloc.dispatchEvent(new CustomEvent("bille", {bubbles: true, detail: Object.assign({accepte: Boolean(apres)}, geste)}));
      if (!apres) { refuser(); return; }
      leverRefus();
      suivi.accepte(); libererConsigne(consigne);
      jeu = apres;
      if (etat.premier) { etat.premier = false; scene.classList.remove("dc-attente"); }
      if (jeu.fini) bloc.classList.add("est-finie");
      dessiner();
      annonce.annoncer(jeu.fini && traces.length && !sansReponse ? lireFraction(traces[traces.length - 1].texte) : decrireBilles({n, d, tours: jeu.tours, fini: jeu.fini, prendre, prises: jeu.prises || []}));
      if (jeu.fini && typeof surFini === "function") surFini();
    }
    scene.addEventListener("click", event => {
      const tas = event.target.closest && event.target.closest("[data-tas]");
      const caseTouchee = event.target.closest && event.target.closest("[data-case]");
      jouer(tas ? {tas: true} : caseTouchee ? {case: Number(caseTouchee.getAttribute("data-case"))} : {case: true});
    });
    scene.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      event.stopPropagation();
      jouer(gesteAttendu());
    });
    // Le geste attendu : le tas, puis (F4) la première case libre.
    function gesteAttendu() {
      if (prendre >= 2 && jeu.tours * d === n) {
        const k = [...Array(d).keys()].find(i => !(jeu.prises || []).includes(i));
        return {case: k};
      }
      return {tas: true};
    }
    dessiner();
    return {
      outil: "billes",
      element: bloc,
      refuserSansGeste() { if (!jeu.fini) refuser(); },
      get montre() { return suivi.montre; },
      detruire() {
        clearTimeout(etat.refus);
        annonce.arreter();
      },
      // (Lot 7c : la consigne garde la hauteur de sa plus haute phrase — la
      // dernière écrit une fraction sur deux étages : rien ne bouge.)
      mesurer() {
        if (!consigne.isConnected) return;
        const actuel = [...consigne.childNodes];
        consigne.style.minHeight = "";
        let haut = 0;
        [texteConsigne, consignePrendre, consigneFin, "Touche le tas qui brille.", "Touche la case qui brille."].filter(Boolean).forEach(t => {
          ecrireTexte(consigne, t);
          haut = Math.max(haut, consigne.offsetHeight);
        });
        consigne.replaceChildren(...actuel);
        if (haut) consigne.style.minHeight = `${haut}px`;
        // De même pour la ligne sous les billes : la trace finale écrit sa
        // fraction sur deux étages.
        if (sansReponse || !traces.length) return;
        const sous = [...trace.childNodes];
        trace.style.minHeight = "";
        const pilule = document.createElement("b");
        pilule.className = "ok";
        ecrireTexte(pilule, traces[traces.length - 1].texte);
        trace.replaceChildren(pilule);
        const bas = trace.offsetHeight;
        trace.replaceChildren(...sous);
        if (bas) trace.style.minHeight = `${Math.max(bas, trace.offsetHeight)}px`;
      },
      get deborde() { return bloc.scrollWidth > zone.clientWidth + 1; },
      get fini() { return jeu.fini; },
      get etape() { return jeu.tours; },
      get tours() { return jeu.tours; },
      // (Lot 7c : les parts prises, dans l'ordre.)
      get prises() { return (jeu.prises || []).slice(); },
      jouer,
      gesteAttendu
    };
  }


  // PROTOTYPE relecture 2 : les paires qui font 10 (A1-1, « À retenir »),
  // une rangée par paire ; perles : la rangée de 10 perles coupée.
  function pairesDix(o) {
    const lignes = o.paires;
    const h = 40;
    const W = o.perles ? 440 : 320;
    let s = "";
    lignes.forEach(([a, b], i) => {
      const y = 8 + i * h;
      let x = 6;
      if (o.perles) {
        for (let k = 0; k < 10; k += 1) {
          const rouge = k < 5;
          const coupe = o.pas ? a / o.pas : a;
          const cx = x + 13 + k * 24 + (k >= coupe ? 10 : 0);
          s += `<circle cx="${cx}" cy="${y + 15}" r="10.5" fill="${rouge ? "#d64545" : "#f4f1ea"}" stroke="${rouge ? "#a32c2c" : "#8a8f96"}" stroke-width="2"/>`;
        }
        const trait = o.pas ? a / o.pas : a;
        s += `<line x1="${x + 13 + trait * 24 - 6}" y1="${y - 2}" x2="${x + 13 + trait * 24 - 6}" y2="${y + 32}" stroke="#143451" stroke-width="3"/>`;
        x = 268;
      } else x = o.total >= 100 ? 50 : 70;
      s += `<text x="${x}" y="${y + 23}" font-size="24" font-weight="900" fill="#143451">${a} + ${b} = ${o.total}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${lignes.length * h + 12}" role="img" aria-label="${lignes.map(([a, b]) => `${a} + ${b} = ${o.total}`).join(", ")}">${s}</svg>`;
  }

  // Lot 3b (décision 4 du lot 3, idée de Gwenaël du 13/11/2026) : le
  // presque-double sur le rekenrek, en dessin. 7 + 8 : 7 perles sur une
  // rangée, 7 sur la suivante (le double), puis 1 perle de plus, entourée en
  // vert, sur la rangée du plus grand nombre. Dessous : « 7 + 7 + 1 = ? »,
  // ou le calcul fini.
  //   o : {a (le plus petit nombre), plus (la rangée de la perle en plus :
  //        0 ou 1), total, texte (« 7 + 8 »), revele}
  function presqueDouble(o) {
    const ligne = o.revele ? `${o.texte} = ${o.a} + ${o.a} + 1 = ${o.total}` : `${o.a} + ${o.a} + 1 = ?`;
    // (Lot V2, J'écris des presque-doubles : `sansPlus`, la perle en plus
    // n'est pas encore entourée — rien de vert avant la première étape.)
    return rekenrekImage({rangees: [o.a + (o.plus === 0 ? 1 : 0), o.a + (o.plus === 1 ? 1 : 0)], entoure: o.sansPlus ? null : {rangee: o.plus, perle: o.a}, ligne,
      label: `${o.a} perles sur une rangée, ${o.a} sur la suivante, puis 1 de plus : ${ligne}`});
  }
  // Le rekenrek en dessin (lot 3b) : quelques rangées, leurs perles
  // poussées à gauche (5 rouges, 5 blanches), une perle entourée en vert
  // avec « + 1 », une ligne de calcul dessous.
  //   o : {rangees: [7, 8], entoure: {rangee, perle} | null, ligne, label}
  function rekenrekImage(o) {
    const pas = 24, r = 10.5, vide = 74, x0 = 18, W = 352, h = 40, n = o.rangees.length;
    const bas = 4 + n * h + 2;
    let s = `<rect x="6" y="4" width="8" height="${n * h + 2}" rx="3" fill="#c8a06a"/><rect x="${W - 14}" y="4" width="8" height="${n * h + 2}" rx="3" fill="#c8a06a"/>`;
    o.rangees.forEach((poussees, rangee) => {
      const y = 25 + rangee * h;
      s += `<line x1="10" y1="${y}" x2="${W - 10}" y2="${y}" stroke="#8a6d4a" stroke-width="2.4"/>`;
      for (let k = 0; k < 10; k += 1) {
        const rouge = k < 5;
        const cx = x0 + 6 + k * pas + (k >= poussees ? vide : 0);
        s += `<circle cx="${cx}" cy="${y}" r="${r}" fill="${rouge ? "#d64545" : "#f4f1ea"}" stroke="${rouge ? "#a32c2c" : "#8a8f96"}" stroke-width="2"/>`;
        if (o.entoure && o.entoure.rangee === rangee && o.entoure.perle === k) s += `<circle cx="${cx}" cy="${y}" r="${r + 4.5}" fill="none" stroke="#147447" stroke-width="3.4"/>`
          + `<text x="${cx + 38}" y="${y + 7}" text-anchor="middle" font-size="19" font-weight="900" fill="#147447">+ 1</text>`;
      }
    });
    const hauteur = o.ligne ? bas + 42 : bas + 4;
    if (o.ligne) s += `<text x="${W / 2}" y="${bas + 32}" text-anchor="middle" font-size="22" font-weight="900" fill="#143451">${String(o.ligne).replace(/ /g, " ")}</text>`;
    return `<svg viewBox="0 0 ${W} ${hauteur}" role="img" aria-label="${o.label || `Boulier : ${o.rangees.join(", ")} perles poussées`}">${s}</svg>`;
  }

  // Lot 3b (règle de Gwenaël du 12/11/2026) : une fraction égale dont le
  // dessin aurait plus de 12 parts ne se dessine plus en barre ; le calcul
  // « × 4 en haut et en bas » se dessine : les deux fractions, une flèche au
  // numérateur, une au dénominateur, le même « × 4 » (« ÷ 4 ») sur les deux.
  //   o : {op (« × » ou « ÷ »), k, gauche: [n, d], droite: [n, d] (une case
  //        inconnue : « ? »), haut, bas (le « × 4 » de la flèche est écrit ;
  //        sinon « × ? »), trouve (la case est trouvée : en vert),
  //        trouveHaut, trouveBas (en vert : J'écris)}
  // Lot « les fractions de 6e » (28/11/2026) : `avant` (« 1,4 = », écrit à
  // gauche) et `apres` ({texte, cache, trouve} : « = 0,6 », écrit à droite)
  // — « 3/5 = 6/10 = 0,6 », les cinquièmes passés en dixièmes.
  function foisFraction(o) {
    const yb = 104, taille = 30;
    const largeurTexte = t => String(t).length * taille * .56 + 14;
    const wa = o.avant ? Math.max(0, String(o.avant).length * taille * .56 - 30) : 0;
    const vw = o.apres ? Math.max(60, largeurTexte(o.apres.place ? "0".repeat(o.apres.place) : o.apres.texte)) : 0;
    const wb = o.apres ? vw + 10 : 0;
    const W = 300 + wa + wb, xg = 82 + wa, xd = 218 + wa, xm = (xg + xd) / 2;
    const vert = "#147447", bleu = "#0755b8", encre = "#143451", orange = "#c86a12";
    const nombre = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    // Lot 7e (remarque de Gwenaël du 15/11) : « × ? » et la case « ? » ne
    // sont pas le même nombre. Tant que le « × ? » n'est pas trouvé, la case
    // reste vide ; son « ? » vient quand une flèche porte « × 4 ».
    const kConnu = Boolean(o.haut || o.bas);
    const ecrire = (x, y, v, place) => {
      // (Taper dans le dessin : `tapeIci`, la case où l'on écrit ; `tapeVide`,
      // une case pas encore atteinte, vide, sans « ? ».)
      if (place === o.cache && !o.montre && o.tapeIci) return caseATaper(x - 24, y - 30, 48, 40, taille);
      // (Le « ? » est plus loin, après le « = » : sa place l'attend, vide.)
      if (place === o.cache && !o.montre && (o.tapeVide || (kConnu && o.apres && o.apres.cache))) return `<rect x="${x - 19}" y="${y - 27}" width="38" height="36" rx="7" fill="#fff" stroke="#9fb6c6" stroke-width="2"/>`;
      // (Gwenaël, 23/12 : le « ? », sans case ; ce qu'il tape le remplace.)
      if (place === o.cache && !o.montre && kConnu) return `<text${o.remplir === "case" ? ' class="dc-miroir" data-case="seul" data-vide="?"' : ""} x="${x}" y="${y}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${bleu}">?</text>`;
      if (place === o.cache && !o.montre) return `<rect x="${x - 19}" y="${y - 27}" width="38" height="36" rx="7" fill="#fff" stroke="${bleu}" stroke-width="2.4" stroke-dasharray="5 4"/>`;
      return `<text x="${x}" y="${y}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${place === o.cache && o.trouve ? vert : encre}">${nombre(v)}</text>`;
    };
    const fraction = (x, [n, d], cote) => {
      const w = Math.max(nombre(n).length, nombre(d).length, 1) * taille * .62 + 12;
      return ecrire(x, yb - 9, n, `${cote}n`) + `<line x1="${x - w / 2}" y1="${yb}" x2="${x + w / 2}" y2="${yb}" stroke="${encre}" stroke-width="3" stroke-linecap="round"/>` + ecrire(x, yb + 34, d, `${cote}d`);
    };
    // Une flèche en arc, du nombre de gauche au nombre de droite, au-dessus
    // des numérateurs ou sous les dénominateurs ; son « × 4 » au sommet.
    const fleche = (enHaut, ecrit, trouve) => {
      const sens = enHaut ? -1 : 1;
      const y1 = enHaut ? yb - 44 : yb + 46;
      const yc = y1 + sens * 72;
      const couleur = trouve ? vert : orange;
      // (Correctif « programmes 2 » : `envers`, la flèche va de droite à
      // gauche — « ?/8 = 7/2 », de 7/2 vers ?/8.)
      const xa = o.envers ? xd - 4 : xg + 4, xb = o.envers ? xg + 4 : xd - 4;
      // La pointe suit la tangente au bout de l'arc.
      const dx = xb - xm, dy = y1 - yc, l = Math.hypot(dx, dy);
      const ux = dx / l, uy = dy / l, c = Math.cos(.5), sn = Math.sin(.5), L = 13;
      const p1 = [xb - L * (ux * c - uy * sn), y1 - L * (uy * c + ux * sn)];
      const p2 = [xb - L * (ux * c + uy * sn), y1 - L * (uy * c - ux * sn)];
      const pointe = `M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L ${xb} ${y1} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
      const texte = ecrit ? `${o.op} ${nombre(o.k)}` : `${o.op} ?`;
      const ym = (y1 + yc) / 2;
      return `<path d="M ${xa} ${y1} Q ${xm} ${yc} ${xb} ${y1}" fill="none" stroke="${couleur}" stroke-width="3"/><path d="${pointe}" fill="none" stroke="${couleur}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
        + `<rect x="${xm - 36}" y="${ym - 14}" width="72" height="28" rx="14" fill="#fff" stroke="${ecrit ? couleur : bleu}" stroke-width="2"/><text x="${xm}" y="${ym + 7.5}" text-anchor="middle" font-size="21" font-weight="900" fill="${ecrit ? couleur : bleu}">${texte}</text>`;
    };
    let s = fraction(xg, o.gauche, "g") + `<text x="${xm}" y="${yb + 10}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${encre}">=</text>` + fraction(xd, o.droite, "d");
    s += fleche(true, o.haut, o.trouveHaut) + fleche(false, o.bas, o.trouveBas);
    if (o.avant) s += `<text x="${xg - 36}" y="${yb + 10}" text-anchor="end" font-size="${taille}" font-weight="800" fill="${encre}">${o.avant}</text>`;
    if (o.apres) {
      const xe = xd + 55, xv = xd + 75 + vw / 2;
      s += `<text x="${xe}" y="${yb + 10}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${encre}">=</text>`;
      s += o.apres.cache
        ? `<text${o.remplir === "apres" ? ' class="dc-miroir" data-case="seul" data-vide="?"' : ""} x="${xv}" y="${yb + 10}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${bleu}">?</text>`
        : `<text x="${xv}" y="${yb + 10}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${o.apres.trouve ? vert : encre}">${o.apres.texte}</text>`;
    }
    const lire = ([n, d], cote) => nomFraction(`${cote}n` === o.cache && !o.montre ? "?" : n, `${cote}d` === o.cache && !o.montre ? "?" : d);
    return `<svg class="dc-fois" viewBox="0 0 ${W} 228" role="img" aria-label="${o.avant ? `${o.avant} ` : ""}${lire(o.gauche, "g")} égale ${lire(o.droite, "d")}${o.apres ? ` égale ${o.apres.cache && !o.montre ? "?" : o.apres.texte}` : ""} : ${o.op === "×" ? "fois" : "divisé par"} ${o.haut || o.bas ? o.k : "le même nombre"} au numérateur et au dénominateur.">${s}</svg>`;
  }

  // Lot « cinq aides » (audit A du 28/11, rang 2 ; choix de Gwenaël du
  // 29/11) : deux fractions à réécrire (« 1/24 + 1/3 + 1/6 = □/24 ») — les
  // deux schémas « × 8 en haut et en bas », côte à côte ; dessous, le calcul
  // réécrit avec les mêmes parts, en fractions : « 1/24 + ?/24 + ?/24 =
  // ?/24 », qui se remplit à mesure (en vert ce que l'élève vient d'écrire).
  //   o : {liste: [foisFraction…], somme: {termes: [{s, n, vu, vert}], total,
  //        d, totalVu, totalVert}}
  function foisFractions(o) {
    const L = 210, ecart = 24, haut = 200;
    const W = o.liste.length * L + (o.liste.length - 1) * ecart;
    const encre = "#143451", vert = "#147447", bleu = "#0755b8";
    let s = "";
    const ici = o.tape ? o.liste.findIndex(x => !x.montre) : -1;
    o.liste.forEach((x0, i) => {
      const x = o.tape && !x0.montre ? Object.assign({}, x0, i === ici ? {tapeIci: true} : {tapeVide: true}) : x0;
      const dedans = foisFraction(x).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
      s += `<g transform="translate(${i * (L + ecart) - 45} -6)">${dedans}</g>`;
    });
    const lus = o.liste.map(x => foisFraction(x).match(/aria-label="([^"]*)"/)[1]);
    let H = haut;
    let ligne = "";
    if (o.somme) {
      const {termes, total, d, totalVu, totalVert} = o.somme;
      // Des fractions à la française : le numérateur, le trait, le
      // dénominateur ; « ? » en bleu tant qu'il n'est pas trouvé.
      const taille = 24, yb = haut + 30;
      const morceaux = [];
      termes.forEach((t, i) => {
        if (i) morceaux.push({signe: t.s < 0 ? "−" : "+"});
        morceaux.push({n: t.vu ? String(t.n) : "?", couleur: !t.vu ? bleu : t.vert ? vert : encre, vide: o.tape && !t.vu});
      });
      morceaux.push({signe: "="});
      // (Taper dans le dessin : le total est la case où l'on écrit quand les
      // deux fractions sont réécrites ; avant, une case vide.)
      morceaux.push({n: totalVu ? String(total) : "?", couleur: !totalVu ? bleu : totalVert ? vert : encre, vide: o.tape && !totalVu && ici >= 0, ici: o.tape && !totalVu && ici < 0});
      const largeur = m => (m.signe ? 30 : Math.max(m.n.length, String(d).length) * taille * .62 + 12);
      const tout = morceaux.reduce((x, m) => x + largeur(m), 0);
      let x = (W - tout) / 2;
      morceaux.forEach(m => {
        const w = largeur(m);
        const cx = x + w / 2;
        if (m.signe) s += `<text x="${cx.toFixed(1)}" y="${yb + 9}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${encre}">${m.signe}</text>`;
        else s += (m.ici ? caseATaper(cx - 24, yb - 34, 48, 34, taille) : m.vide ? `<rect x="${(cx - 17).toFixed(1)}" y="${yb - 32}" width="34" height="30" rx="6" fill="#fff" stroke="#9fb6c6" stroke-width="2"/>` : `<text x="${cx.toFixed(1)}" y="${yb - 6}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${m.couleur}">${m.n}</text>`)
          + `<line x1="${(cx - w / 2 + 4).toFixed(1)}" y1="${yb + 1}" x2="${(cx + w / 2 - 4).toFixed(1)}" y2="${yb + 1}" stroke="${encre}" stroke-width="2.6" stroke-linecap="round"/>`
          + `<text x="${cx.toFixed(1)}" y="${yb + taille + 4}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${encre}">${d}</text>`;
        x += w;
      });
      H += 66;
      const lu = morceaux.map(m => (m.signe ? (m.signe === "−" ? "moins" : m.signe === "+" ? "plus" : "égale") : m.n === "?" ? nomFraction("?", d) : nomFraction(m.n, d))).join(" ");
      ligne = ` ${lu.charAt(0).toUpperCase()}${lu.slice(1)}.`;
    }
    return `<svg class="dc-fois dc-fois-deux" viewBox="0 0 ${W} ${H}" role="img" aria-label="${lus.join(" ")}${ligne}">${s}</svg>`;
  }

  // ------------------------------------------- lot 4e-A2 : fractions × et ÷
  //
  // Les aides des sept étoiles « Fractions : × et ÷ » (planche
  // « planche-4e-A2-0-aides-proposees », choix de Gwenaël du 05/12/2026 :
  // « oui, comme la planche »), prises dans son livret de 4e (FRA-07 à
  // FRA-11, ARI-05) : une CHAÎNE d'égalités de fractions écrites à la
  // française, où les facteurs communs sont barrés en haut et en bas ;
  // au-dessus, selon l'étoile, la table commune (les deux nombres
  // entourés), le carré unité découpé, les paquets de parts, l'unité coupée
  // en parts, la barre coupée et numérotée.
  //   o : {titre, table: {k, n, entoures, rangs}, carre: {a, b, c, d},
  //        paquets: {n, c, d}, unite: {n}, barre: {unites, num, den, d},
  //        lignes: [[membre]], accolade: {ligne, de, a, texte, cache},
  //        masque, trouves, fini}
  //   un membre : {t, cache} (un signe, un mot, un nombre) ou {f: [haut, bas]},
  //   haut et bas : [{v, barre, cache}] (« 3 × 5 », le 5 barré).
  // `cache` : le rang de ce que l'élève trouve (J'écris : 0, 1, 2…) — « ? »
  // en bleu tant que `masque` et pas trouvé ; trouvé (trouves > cache), en
  // vert ; sans `masque` (la correction), à l'encre.
  const FQ = Object.freeze({taille: 26, encre: "#143451", bleu: "#0755b8", vert: "#147447", orange: "#c86a12", plein: "#5d86c8", clair: "#dce7f7"});
  // (`connus` : les caches que l'élève a déjà — le dénominateur donné de
  // « 15/35 = □/7 ».)
  // (Lot « les fractions, une case à la fois » : `donne`, la case donnée
  // après deux fautes — écrite à l'encre, pas en vert.)
  const chaineEtat = (o, cache) => (cache === undefined || cache === null || !o.masque || (o.connus || []).includes(cache) ? ""
    : o.fini || (Number.isInteger(o.trouves) && o.trouves > cache) ? (cache === o.donne ? "donne" : "trouve") : "cherche");
  const chaineCouleur = etat => (etat === "trouve" ? FQ.vert : etat === "cherche" ? FQ.bleu : FQ.encre);
  const chaineLu = (o, v, cache) => (chaineEtat(o, cache) === "cherche" ? (o.unSeul && !o.fini && Number.isInteger(o.trouves) && cache > o.trouves ? "" : "?") : String(v));
  // Lot « aides validées » (A-1, 15/12/2026, planche A-1) : les décimaux
  // qui se multiplient, en ligne, étape par étape — « 0,3 × 7 = 3 dixièmes
  // × 7 », « = □ dixièmes », puis « = □ ». Le « = » des lignes d'après sous
  // celui de la première ; l'élève tape dans la case (`ici`) ; ce qu'il a
  // trouvé reste écrit, en vert ; « 600 × 0,1 » souligné, « 600 dixièmes »
  // dessous. Les entiers en bleu, les 0,1 en orange.
  //   o : {outil: "decimaux-en-ligne", consigne [lignes], lignes [{gauche,
  //        droite: [{t, c, sous, dans} | {ici}]}], petit, tape}
  const DEC_LIGNE = Object.freeze({encre: "#143451", bleu: "#0755b8", orange: "#c86a12", vert: "#147447", gris: "#5a6b7a"});
  // (Le texte est en gras : un peu plus large que chaineLargeur ne le compte.)
  const decLargeur = (texte, taille) => Array.from(String(texte)).reduce((x, ch) => x + (/\s/.test(ch) ? .3 : /[×÷+−=]/.test(ch) ? .66 : /[,’:.]/.test(ch) ? .3 : /\d/.test(ch) ? .64 : /[mw]/.test(ch) ? .9 : /[ilj]/.test(ch) ? .3 : .6) * taille, 0);
  function decimauxEnLigne(o) {
    const taille = o.petit ? 20 : 22;
    const marge = 8;
    // (0,24 touchait les bords de sa case.)
    const caseL = o.petit ? 64 : 48;
    const larg = m => (m.ici ? caseL + 4 : decLargeur(m.t, taille));
    const consigne = Array.isArray(o.consigne) ? o.consigne : [];
    // (23/12, « rien ne bouge » : la phrase du haut s'efface à la 2e étape,
    // `placeConsigne` garde sa place — le calcul ne remonte pas.)
    const place = !consigne.length && Array.isArray(o.placeConsigne) ? o.placeConsigne : [];
    // (`gaucheCase` : « 79 + □ », la case à gauche du premier « = ».)
    const gaucheCase = o.lignes[0].gaucheCase;
    const gaucheL = decLargeur(`${o.lignes[0].gauche} `, taille) + 4 + (gaucheCase ? caseL + 6 : 0);
    const egalL = decLargeur("= ", taille);
    // (La place de la case reste gardée une fois le nombre trouvé : 21 + □ = 30.)
    const place1 = m => (o.ligneDizaine && m.c !== undefined && m.c !== "orange" && !/[+−]/.test(m.t) ? Math.max(larg(m), caseL + 4) : larg(m));
    const largeurs = o.lignes.map(l => (l.gauche ? gaucheL : 0) + egalL + l.droite.reduce((x, m) => x + place1(m), 0));
    const W = Math.ceil(Math.max(...largeurs, ...consigne.concat(place, o.largeurPour || []).map(t => decLargeur(t, 15) + 4)) + 2 * marge);
    const xEgal = marge + gaucheL;
    let y = 4;
    let s = "";
    consigne.forEach(t => {
      y += 20;
      s += `<text x="${(W / 2).toFixed(1)}" y="${y}" text-anchor="middle" font-size="15" font-weight="700" fill="${DEC_LIGNE.vert}">${alEchapper(t)}</text>`;
    });
    if (consigne.length) y += 8;
    if (place.length) y += 20 * place.length + 8;
    // (Planche N13 : l'accolade orange sous « 10 − 3 » ; la case qu'elle
    // désigne, à la ligne du dessous, se met sous sa pointe.)
    let accolade = null;
    o.lignes.forEach((l, i) => {
      const haut = y;
      const base = haut + 30;
      if (l.gauche) s += `<text x="${marge}" y="${base}" font-size="${taille}" font-weight="700" fill="${DEC_LIGNE.encre}">${alEchapper(l.gauche)}</text>`;
      if (l.gaucheCase) {
        const xg = xEgal - caseL - 8;
        s += l.gaucheCase.ici && o.tape ? caseATaper(xg, haut + 4, caseL, 36, taille)
          : `<text x="${xg.toFixed(1)}" y="${base}" font-size="${taille}" font-weight="700" fill="${DEC_LIGNE[l.gaucheCase.ici ? "bleu" : l.gaucheCase.c] || DEC_LIGNE.encre}"${(l.gaucheCase.ici || l.gaucheCase.t === "?") && o.remplir ? ' class="dc-miroir" data-case="seul" data-vide="">' : `>${l.gaucheCase.ici ? "?" : l.gaucheCase.t}`}</text>`;
      }
      s += `<text x="${xEgal.toFixed(1)}" y="${base}" font-size="${taille}" font-weight="700" fill="${DEC_LIGNE.encre}">=</text>`;
      let x = xEgal + egalL;
      let souligne = null;
      l.droite.forEach(m => {
        const w = larg(m);
        if (m.accolade === "de") accolade = {de: x, a: x + w, base};
        if (m.accolade === "a" && accolade) { accolade.a = x + w; accolade.sous = m.ici ? 9 : 5; }
        // (La case désignée : centrée sous la pointe, sans dépasser la ligne.)
        const xm = m.accolade === "pointe" && accolade && accolade.base < base
          ? Math.min(Math.max(x, (accolade.de + accolade.a) / 2 - w / 2), W - marge - w) : x;
        if (m.ici) {
          s += o.tape ? caseATaper(xm + 2, haut + 4, caseL, 36, taille)
            : `<text${o.remplir ? ' class="dc-miroir" data-case="seul" data-vide=""' : ""} x="${(xm + w / 2).toFixed(1)}" y="${base}" text-anchor="middle" font-size="${taille}" font-weight="700" fill="${DEC_LIGNE.bleu}">${o.remplir ? "" : "?"}</text>`;
        } else if (m.accolade === "pointe") {
          s += `<text x="${(xm + w / 2).toFixed(1)}" y="${base}" text-anchor="middle" font-size="${taille}" font-weight="700" fill="${DEC_LIGNE[m.c] || DEC_LIGNE.encre}">${alEchapper(m.t)}</text>`;
        } else {
          s += `<text x="${x.toFixed(1)}" y="${base}" font-size="${taille}" font-weight="700" fill="${DEC_LIGNE[m.c] || DEC_LIGNE.encre}" xml:space="preserve">${alEchapper(m.t)}</text>`;
        }
        if (m.sous) souligne = {de: x, a: x + w, texte: m.sous};
        else if (m.dans && souligne) souligne.a = x + w;
        // (Ce qui suit la case désignée : « 13 + 0,4 ».)
        x = (m.accolade === "pointe" ? xm : x) + w;
      });
      y = haut + 40;
      if (accolade && accolade.base === base) {
        const x1 = accolade.de + 2, x2 = accolade.a - 2, xc = (x1 + x2) / 2, h = 5, yb = base + accolade.sous;
        s += `<path class="dc-accolade" d="M${x1.toFixed(1)},${yb} q0,${h} ${h},${h} L${(xc - h).toFixed(1)},${yb + h} q${h},0 ${h},${h} q0,-${h} ${h},-${h} L${(x2 - h).toFixed(1)},${yb + h} q${h},0 ${h},-${h}" fill="none" stroke="${DEC_LIGNE.orange}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      if (souligne) {
        s += `<line x1="${souligne.de.toFixed(1)}" y1="${base + 6}" x2="${souligne.a.toFixed(1)}" y2="${base + 6}" stroke="${DEC_LIGNE.gris}" stroke-width="1.5"/>`
          + `<text x="${souligne.de.toFixed(1)}" y="${base + 24}" font-size="14" font-weight="600" fill="${DEC_LIGNE.gris}">${alEchapper(souligne.texte)}</text>`;
        y += 16;
      }
      if (i === o.lignes.length - 1) y += 2;
    });
    // (`hauteurMin` : les dessins d'un même calcul, étape après étape, gardent
    // la même hauteur — le calcul en ligne de 40 − 3 a la consigne puis
    // 2 lignes, ensuite 3 lignes.)
    const H = Math.ceil(Math.max(y + 4, o.hauteurMin || 0));
    const dit = o.lignes.map(l => `${l.gauche ? `${l.gauche} ` : ""}${l.gaucheCase ? `${l.gaucheCase.ici || l.gaucheCase.t === "?" ? "un nombre à trouver" : l.gaucheCase.t} ` : ""}= ${l.droite.map(m => (m.ici ? "une case à remplir" : m.t)).join("")}`).join(", ");
    return `<svg class="dc-decimaux-en-ligne" data-serre="" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${alEchapper(`${consigne.join(" ")} ${dit}`.trim())}">${s}</svg>`;
  }
  function chaineLargeur(texte, taille) {
    return Array.from(String(texte).replace(/\u20d7/g, "")).reduce((x, ch) => x + (ch === " " || ch === " " ? .3 : /[×÷−+=]/.test(ch) ? .72 : /[,’]/.test(ch) ? .3 : .6) * taille, 0);
  }
  // Une ligne de texte où chaque fraction (« 1/4 », « −1/2 ») s'écrit à
  // la française, centrée sur x : jamais de barre oblique à l'écran.
  function chaineTexteSvg(x, y, texte, {taille = 17, encre = FQ.encre} = {}) {
    const morceaux = String(texte).split(/(−?\d+\/\d+)/).filter(t => t !== "");
    const tf = taille * .82;
    const larg = t => {
      const m = /^(−?)(\d+)\/(\d+)$/.exec(t);
      return m ? Math.max(m[2].length, m[3].length) * tf * .62 + 8 + (m[1] ? tf * .7 : 0) : chaineLargeur(t, taille);
    };
    const W = morceaux.reduce((a, t) => a + larg(t), 0);
    let cx = x - W / 2;
    let out = "";
    morceaux.forEach(t => {
      const w = larg(t);
      const m = /^(−?)(\d+)\/(\d+)$/.exec(t);
      if (m) {
        if (m[1]) out += `<text x="${(cx + tf * .35).toFixed(1)}" y="${y}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${encre}">−</text>`;
        out += fractionSvg(cx + (m[1] ? tf * .7 : 0) + (w - (m[1] ? tf * .7 : 0)) / 2, y - taille * .35, m[2], m[3], {taille: tf, encre});
      } else out += `<text x="${cx.toFixed(1)}" y="${y}" font-size="${taille}" font-weight="800" fill="${encre}">${t.replace(/ /g, "\u00a0")}</text>`;
      cx += w;
    });
    return out;
  }
  function chaineJetons(o, jetons, taille) {
    const espace = taille * .3;
    const textes = jetons.map(j => chaineLu(o, j.v, j.cache));
    // (La largeur ne dépend pas de ce qui est caché : le dessin garde sa
    // taille d'une étape à l'autre.)
    // (Taper dans la fraction : une case à remplir garde la place de sa case.)
    const largeurs = jetons.map(j => Math.max(chaineLargeur(String(j.v), taille), chaineLargeur("?", taille), (o.tape || o.cases) && j.cache !== undefined ? taille * 1.25 : 0));
    const total = largeurs.reduce((a, b) => a + b, 0) + espace * Math.max(0, jetons.length - 1);
    return {textes, largeurs, total, espace};
  }
  function chaineJetonsSvg(o, jetons, cx, y, taille, partie) {
    const m = chaineJetons(o, jetons, taille);
    let x = cx - m.total / 2;
    let s = "";
    jetons.forEach((j, i) => {
      const w = m.largeurs[i];
      const etat = chaineEtat(o, j.cache);
      // (Lot « les dernières aides » : la case vide de l'escalier des
      // fractions tapé, `boite` ; `couleur` : ce qui a été tapé, en vert.)
      if (j.boite !== undefined) { s += caseFracSvg(x + w / 2, y, w + 6, taille, j.boite); x += w + m.espace; return; }
      // (Lot « les fractions, une case à la fois » : on tape dans la
      // fraction — la case qu'on cherche, bord bleu ; les suivantes, vides.)
      // (Lot « fraction simplifiée », demande de Gwenaël du 19/12 : plus de
      // « ? » dans le dessin de J'écris — `cases` : la case cherchée, bord
      // bleu, recopie ce qui est tapé en bas (`dc-miroir`, une seule case) ;
      // les suivantes, vides.)
      if (o.cases && !o.tape && etat === "cherche") {
        const bw = Math.max(w, taille * 1.15);
        const bx = x + (w - bw) / 2;
        const by = y - taille * .93;
        const bh = Math.round(taille * 1.2);
        // (Une ligne à deux cases, « □/□ » : le numérateur et le
        // dénominateur du dessin, chacun sa case, `dc-case-frac`.)
        // (La dernière ligne trouve tout ce qui reste ; un facteur d'un
        // nombre pas encore trouvé, `facteur`, reste une case vide.)
        const ici = !j.facteur && (j.cache === o.trouves || (o.dernier && j.cache > o.trouves));
        if (ici && o.cases > 1 && partie !== undefined) { s += caseFracSvg(x + w / 2, y, bw, taille, partie); x += w + m.espace; return; }
        s += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh}" rx="7" fill="${ici ? "#eef5ff" : "#fff"}" stroke="${ici ? "#0f6cf9" : "#9fb6c6"}" stroke-width="${ici ? 3 : 2}"/>`;
        if (ici && o.cases === 1) s += `<text class="dc-miroir" data-case="seul" data-vide="" x="${(x + w / 2).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${FQ.bleu}"></text>`;
        x += w + m.espace;
        return;
      }
      if (o.tape && etat === "cherche") {
        const bw = Math.max(w, taille * 1.15);
        const bx = x + (w - bw) / 2;
        const by = y - taille * .93;
        const bh = Math.round(taille * 1.2);
        s += j.cache === o.trouves ? caseATaper(bx, by, bw, bh, taille)
          : `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh}" rx="7" fill="#fff" stroke="#9fb6c6" stroke-width="2"/>`;
        x += w + m.espace;
        return;
      }
      s += `<text x="${(x + w / 2).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${j.couleur || chaineCouleur(etat)}">${m.textes[i]}</text>`;
      // (Un « ? » ne se barre pas : le facteur se barre quand il est trouvé.
      // Taper dans la fraction : il se barre à la fin, quand les deux cases
      // sont remplies — le trait se trace.)
      if (j.barre && etat !== "cherche" && (!o.tape || o.fini)) s += `<line${o.tape ? ' class="dc-barre-neuve" pathLength="1"' : ""} x1="${(x - 2).toFixed(1)}" y1="${(y + 4).toFixed(1)}" x2="${(x + w + 2).toFixed(1)}" y2="${(y - taille * .78).toFixed(1)}" stroke="${FQ.orange}" stroke-width="3" stroke-linecap="round"/>`;
      x += w + m.espace;
    });
    return s;
  }
  function membreLargeur(o, m, taille) {
    if (m.f) return Math.max(chaineJetons(o, m.f[0], taille).total, chaineJetons(o, m.f[1], taille).total) + 14;
    // (Lot 4e-B1 : `vu`, ce qu'un « ? » devient une fois trouvé ; `exp`,
    // l'exposant écrit en petit, en haut à droite.)
    if (m.petit) return chaineLargeur(String(m.t), Math.round(taille * .72)) + 16;
    const base = Math.max(chaineLargeur(String(m.t), taille), chaineLargeur("?", taille), m.vu !== undefined ? chaineLargeur(String(m.vu), taille) : 0) + (o.serre ? 9 : 16);
    return base + chaineExpLargeur(m, taille);
  }
  // L'exposant d'un membre (lot 4e-B1) : « 2⁵ », « 5^? » (`expCache` : à
  // trouver, `expVu` une fois trouvé). Sa largeur ne dépend pas de ce qui
  // est caché.
  const chaineExpTaille = taille => Math.round(taille * .62);
  const chaineExpLargeur = (m, taille) => (m.exp === undefined ? 0
    : Math.max(...[m.exp, m.expVu, "?"].filter(v => v !== undefined).map(v => chaineLargeur(String(v), chaineExpTaille(taille)))) + 4);
  function chaineMembreSimple(o, m, x, w, yb, tailleLigne) {
    // (`petit` : une phrase dans la chaîne, « 6 facteurs en tout ».)
    const taille = m.petit ? Math.round(tailleLigne * .72) : tailleLigne;
    const etat = chaineEtat(o, m.cache);
    // (`apres` : le même signe écrit une 2e fois, il attend d'être trouvé.)
    const texte = etat === "cherche" ? (m.apres ? "" : "?") : m.vu !== undefined ? String(m.vu) : String(m.t);
    const we = chaineExpLargeur(m, taille);
    const cx = x + (w - we) / 2;
    const y = yb + 9;
    let s = "";
    // (La parenthèse entourée : l'exposant touche ce qui est dedans.)
    if (m.entoure) {
      const lt = chaineLargeur(texte, taille);
      s += `<rect x="${(cx - lt / 2 - 9).toFixed(1)}" y="${(y - taille * .86).toFixed(1)}" width="${(lt + 18).toFixed(1)}" height="${(taille * 1.12).toFixed(1)}" rx="${(taille * .5).toFixed(1)}" fill="none" stroke="${FQ.orange}" stroke-width="2.6"/>`;
    }
    if (m.boite !== undefined) return s + caseFracSvg(cx, y, chaineLargeur(texte, taille) + 6, taille, m.boite);
    s += `<text x="${cx.toFixed(1)}" y="${y}" text-anchor="middle" font-size="${taille}" font-weight="${/^[×÷−+=()]$/.test(m.t) ? 500 : 800}" fill="${m.couleur || chaineCouleur(etat)}">${texte}</text>`;
    if (m.exp !== undefined) {
      const ee = chaineEtat(o, m.expCache);
      const e = ee === "cherche" ? (o.unSeul && m.expCache > o.trouves ? "" : "?") : m.expVu !== undefined ? m.expVu : m.exp;
      // (L'exposant laisse la place du nombre cherché : tapé, « 36 » passait
      // sous le 3 de « 36³ ».)
      const lt = Math.max(chaineLargeur(texte, taille), etat === "cherche" ? chaineLargeur(String(m.vu !== undefined ? m.vu : m.t), taille) : 0);
      s += `<text x="${(cx + lt / 2 + (m.entoure ? 10 : 1)).toFixed(1)}" y="${(y - taille * .48).toFixed(1)}" font-size="${chaineExpTaille(taille)}" font-weight="800" fill="${chaineCouleur(ee)}">${e}</text>`;
    }
    return s;
  }
  // Une ligne de la chaîne : {svg, largeur, bords (les x de chaque membre)}.
  function chaineLigne(o, membres, x0, yb, taille) {
    let x = x0;
    let s = "";
    const bords = [];
    membres.forEach(m => {
      const w = membreLargeur(o, m, taille);
      const cx = x + w / 2;
      // (Lot « les fractions, une case à la fois » : « = 2/3 » attend la fin
      // — sa place est gardée.)
      if (m.fin && o.tape && !o.fini) { bords.push([x, x + w]); x += w; return; }
      if (m.fin && o.tape) s += '<g class="dc-fin-neuve">';
      if (m.f) {
        s += chaineJetonsSvg(o, m.f[0], cx, yb - 8, taille, 0)
          + `<line x1="${(x + 4).toFixed(1)}" y1="${yb}" x2="${(x + w - 4).toFixed(1)}" y2="${yb}" stroke="${FQ.encre}" stroke-width="2.6" stroke-linecap="round"/>`
          + chaineJetonsSvg(o, m.f[1], cx, yb + taille + 2, taille, 1);
      } else s += chaineMembreSimple(o, m, x, w, yb, taille);
      if (m.note) s += `<text x="${cx.toFixed(1)}" y="${yb - taille - 16}" text-anchor="middle" font-size="16" font-weight="800" fill="${FQ.orange}">${m.note}</text>`;
      if (m.fin && o.tape) s += "</g>";
      bords.push([x, x + w]);
      x += w;
    });
    return {s, largeur: x - x0, bords, note: membres.some(m => m.note)};
  }
  // La table commune : « × 5 : 5 10 15 20… », les deux nombres entourés,
  // dessous « 3 × 5 », « 7 × 5 » (« ? × 5 » à trouver).
  function chaineTable(o, t, y) {
    const c = 36;
    const e = 4;
    const g = 56;
    let s = `<text x="${g - 10}" y="${y + 25}" text-anchor="end" font-size="19" font-weight="800" fill="${FQ.encre}">× ${t.k}</text>`;
    // (Deux nombres entourés côte à côte, « 12 » et « 18 » dans la table de
    // 6 : leurs « ? × 6 » se marchaient dessus — le second descend d'une ligne.)
    const voisins = t.entoures.length === 2 && Math.abs(t.entoures[0] - t.entoures[1]) === t.k;
    for (let i = 1; i <= t.n; i += 1) {
      const v = i * t.k;
      const x = g + (i - 1) * (c + e);
      const k = t.entoures.indexOf(v);
      const on = k >= 0;
      s += `<rect x="${x}" y="${y + 2}" width="${c}" height="34" rx="7" fill="${on ? "#fff3e6" : "#fff"}" stroke="${on ? FQ.orange : "#9fb6c6"}" stroke-width="${on ? 3 : 1.4}"/>`
        + `<text x="${x + c / 2}" y="${y + 25}" text-anchor="middle" font-size="${v >= 100 ? 14 : 17}" font-weight="${on ? 800 : 600}" fill="${on ? FQ.orange : "#2c4a63"}">${nombre(v)}</text>`;
      // (Lot « les fractions, une case à la fois » : `sansRangs`, plus de
      // « 2 × 6 » sous les nombres entourés.)
      if (on && !t.sansRangs) {
        const cache = t.caches ? t.caches[k] : undefined;
        s += `<text x="${x + c / 2}" y="${y + 56 + (voisins && v === Math.max(...t.entoures) ? 20 : 0)}" text-anchor="middle" font-size="15" font-weight="800" fill="${chaineCouleur(chaineEtat(o, cache)) === FQ.encre ? FQ.orange : chaineCouleur(chaineEtat(o, cache))}">${chaineLu(o, t.rangs[k], cache)} × ${t.k}</text>`;
      }
    }
    return {s, largeur: g + t.n * (c + e), hauteur: t.sansRangs ? 40 : voisins ? 84 : 64};
  }
  // Le carré unité découpé : b colonnes, d rangées ; a colonnes en bleu
  // clair, c rangées hachurées ; les cases des deux, pleines.
  function chaineCarre(o, q, y) {
    const cote = 150;
    const x0 = 70;
    const y0 = y + 26;
    const cw = cote / q.b;
    const rh = cote / q.d;
    let s = `<rect x="${x0}" y="${y0}" width="${cote}" height="${cote}" fill="#fff"/>`;
    s += `<rect x="${x0}" y="${y0}" width="${(q.a * cw).toFixed(1)}" height="${cote}" fill="${FQ.clair}"/>`;
    s += hachuresSvg(x0, y0 + cote - q.c * rh, cote, q.c * rh, FQ.plein).replace(/<rect[^>]*\/>/, "");
    s += `<rect x="${x0}" y="${(y0 + cote - q.c * rh).toFixed(1)}" width="${(q.a * cw).toFixed(1)}" height="${(q.c * rh).toFixed(1)}" fill="${FQ.plein}"/>`;
    for (let k = 1; k < q.b; k += 1) s += `<line x1="${(x0 + k * cw).toFixed(1)}" y1="${y0}" x2="${(x0 + k * cw).toFixed(1)}" y2="${y0 + cote}" stroke="${FQ.encre}" stroke-width="1.4"/>`;
    for (let k = 1; k < q.d; k += 1) s += `<line x1="${x0}" y1="${(y0 + k * rh).toFixed(1)}" x2="${x0 + cote}" y2="${(y0 + k * rh).toFixed(1)}" stroke="${FQ.encre}" stroke-width="1.4"/>`;
    s += `<rect x="${x0}" y="${y0}" width="${cote}" height="${cote}" fill="none" stroke="${FQ.encre}" stroke-width="2.6"/>`;
    s += `<text x="${(x0 + q.a * cw / 2).toFixed(1)}" y="${y0 - 8}" text-anchor="middle" font-size="15" font-weight="800" fill="${FQ.encre}">${q.a} sur ${q.b}</text>`;
    s += `<text x="${x0 - 8}" y="${(y0 + cote - q.c * rh / 2 + 5).toFixed(1)}" text-anchor="end" font-size="15" font-weight="800" fill="${FQ.encre}">${q.c} sur ${q.d}</text>`;
    const tx = x0 + cote + 18;
    const ligne = (yy, texte, couleur = FQ.encre) => `<text x="${tx}" y="${yy}" font-size="17" font-weight="800" fill="${couleur}">${texte}</text>`;
    const vu = (v, cache) => {
      const etat = chaineEtat(o, cache);
      return etat === "cherche" && o.seulPoint && cache === (o.trouves || 0)
        ? `<tspan class="dc-miroir" data-case="seul" data-vide="?" fill="${chaineCouleur(etat)}">?</tspan>`
        : `<tspan fill="${chaineCouleur(etat)}">${etat === "cherche" ? "?" : v}</tspan>`;
    };
    s += ligne(y0 + 22, `${q.a} bande${q.a > 1 ? "s" : ""} sur ${q.b}`);
    s += ligne(y0 + 48, `${q.c} rangée${q.c > 1 ? "s" : ""} sur ${q.d}`);
    // (Une ligne à la fois : celle d'après attend, sans second « ? ».)
    const attend = cache => o.masque && !o.fini && (o.unSeul || o.seulPoint) && Number.isInteger(o.trouves) && cache > o.trouves;
    if (!attend(1)) s += ligne(y0 + 84, `le carré : ${q.b} × ${q.d} = ${vu(q.b * q.d, 1)} cases`);
    if (!attend(0)) s += ligne(y0 + 110, `les deux : ${q.a} × ${q.c} = ${vu(q.a * q.c, 0)} cases`);
    return {s, largeur: tx + 250, hauteur: cote + 40};
  }
  // Des paquets de parts : n rangées de c parts de 1/d (« 3 × 5/4 » : 3
  // rangées de 5 quarts).
  function chainePaquets(o, p, y) {
    const w = Math.min(46, 330 / Math.max(p.c, 1));
    const h = 30;
    let s = "";
    for (let r = 0; r < p.n; r += 1) {
      const yy = y + 4 + r * (h + 6);
      s += `<text x="${22}" y="${yy + 21}" text-anchor="middle" font-size="15" font-weight="800" fill="${FQ.encre}">${r + 1}</text>`;
      for (let k = 0; k < p.c; k += 1) {
        const x = 40 + k * w;
        s += `<rect x="${x.toFixed(1)}" y="${yy}" width="${w.toFixed(1)}" height="${h}" fill="${FQ.clair}" stroke="${FQ.encre}" stroke-width="1.6"/>`;
        if (w >= 30) s += fractionSvg(x + w / 2, yy + 14, 1, p.d, {taille: 11, dans: w});
      }
    }
    const H = p.n * (h + 6) + 8;
    return {s, largeur: 40 + p.c * w + 10, hauteur: H};
  }
  // L'unité coupée en n parts de 1/n : « n parts de 1/n font 1 ».
  function chaineUnite(o, u, y) {
    const L = 360;
    const g = 20;
    const h = 40;
    const y0 = y + 42;
    const pw = L / u.n;
    let s = `<rect x="${g}" y="${y0}" width="${L}" height="${h}" fill="${FQ.clair}"/>`;
    for (let k = 1; k < u.n; k += 1) s += `<line x1="${(g + k * pw).toFixed(1)}" y1="${y0}" x2="${(g + k * pw).toFixed(1)}" y2="${y0 + h}" stroke="${FQ.encre}" stroke-width="1.6"/>`;
    // (`part` : l'inverse d'un entier — la part, 1/6, est ce qu'on cherche.)
    const partCachee = u.part !== undefined && chaineEtat(o, u.part) === "cherche";
    if (pw >= 26 && !partCachee) for (let k = 0; k < u.n; k += 1) s += fractionSvg(g + (k + .5) * pw, y0 + 19, 1, u.n, {taille: pw >= 40 ? 14 : 11, dans: pw});
    s += `<rect x="${g}" y="${y0}" width="${L}" height="${h}" fill="none" stroke="${FQ.encre}" stroke-width="2.6"/>`;
    s += `<text x="${g}" y="${y0 + h + 19}" text-anchor="middle" font-size="15" font-weight="700" fill="${FQ.encre}">0</text><text x="${g + L}" y="${y0 + h + 19}" text-anchor="middle" font-size="15" font-weight="700" fill="${FQ.encre}">1</text>`;
    const etat = chaineEtat(o, u.cache);
    s += chaineTexteSvg(g + L / 2, y + 24, partCachee ? `${u.n} parts égales font 1` : `${etat === "cherche" ? "?" : u.n} parts de 1/${u.n} font 1`, {encre: chaineCouleur(etat)});
    return {s, largeur: L + 2 * g, hauteur: h + 66};
  }
  // La barre coupée : « combien de 1/d dans … ? ». Les unités (traits
  // épais), coupées en d parts ; la longueur prise en bleu clair, la
  // première part pleine ; les parts prises numérotées quand elles se
  // voient ; l'accolade : « ? fois 1/d ».
  function chaineBarre(o, b, y) {
    const L = 372;
    const g = 16;
    const h = 44;
    const total = b.unites || 1;
    const u = L / total;
    const pris = b.unites ? b.unites : b.num / b.den;
    const parts = Math.round(pris * b.d);
    const pw = u / b.d;
    // (« 1/7 ÷ 1/14 » : les deux étiquettes, 1/14 et 1/7, se touchaient —
    // la fraction prise monte d'un étage.)
    const proche = !b.unites && pris * u / 2 - Math.max(pw / 2, 12) < 34;
    const y0 = y + (proche ? 64 : 30);
    const etat = chaineEtat(o, b.cache);
    let s = `<rect x="${g}" y="${y0}" width="${(pris * u).toFixed(1)}" height="${h}" fill="${FQ.clair}"/>`;
    s += `<rect x="${g}" y="${y0}" width="${pw.toFixed(1)}" height="${h}" fill="${FQ.plein}"/>`;
    for (let k = 1; k < total * b.d; k += 1) {
      const x = g + k * pw;
      s += `<line x1="${x.toFixed(1)}" y1="${y0}" x2="${x.toFixed(1)}" y2="${y0 + h}" stroke="${FQ.encre}" stroke-width="${k % b.d ? 1.2 : 2.8}"/>`;
    }
    if (!b.unites) for (let k = 1; k < b.den; k += 1) { const x = g + k * u / b.den; s += `<line x1="${x.toFixed(1)}" y1="${y0 - 7}" x2="${x.toFixed(1)}" y2="${y0}" stroke="${FQ.encre}" stroke-width="2.2"/>`; }
    s += `<rect x="${g}" y="${y0}" width="${L}" height="${h}" fill="none" stroke="${FQ.encre}" stroke-width="2.6"/>`;
    if (etat !== "cherche" && pw >= 15) for (let k = 1; k <= parts; k += 1) s += `<text x="${(g + (k - .5) * pw).toFixed(1)}" y="${y0 + h / 2 + 6}" text-anchor="middle" font-size="${pw < 24 ? 12 : 15}" font-weight="800" fill="${k === 1 ? "#fff" : chaineCouleur(etat)}">${k}</text>`;
    for (let k = 0; k <= total; k += 1) s += `<text x="${(g + k * u).toFixed(1)}" y="${y0 + h + 19}" text-anchor="middle" font-size="15" font-weight="700" fill="${FQ.encre}">${k}</text>`;
    s += fractionSvg(g + Math.max(pw / 2, 12), y0 - 22, 1, b.d, {taille: 13, encre: FQ.plein});
    if (proche) s += `<line x1="${(g + pris * u / 2).toFixed(1)}" y1="${y0 - 44}" x2="${(g + pris * u / 2).toFixed(1)}" y2="${y0 - 8}" stroke="${FQ.encre}" stroke-width="1.2"/>`;
    if (!b.unites) s += fractionSvg(g + pris * u / 2 + (proche ? 14 : 0), y0 - (proche ? 56 : 22), b.num, b.den, {taille: 13});
    const ya = y0 + h + 28;
    const x2 = g + pris * u;
    s += `<path d="M${g} ${ya} Q${g} ${ya + 9} ${g + 10} ${ya + 9} L${(g + x2) / 2 - 8} ${ya + 9} Q${(g + x2) / 2} ${ya + 9} ${(g + x2) / 2} ${ya + 17} Q${(g + x2) / 2} ${ya + 9} ${(g + x2) / 2 + 8} ${ya + 9} L${x2 - 10} ${ya + 9} Q${x2} ${ya + 9} ${x2} ${ya}" fill="none" stroke="${FQ.encre}" stroke-width="2.4"/>`;
    s += chaineTexteSvg((g + x2) / 2, ya + 38, `${etat === "cherche" ? "?" : parts} fois 1/${b.d}`, {taille: 18, encre: chaineCouleur(etat)});
    return {s, largeur: L + 2 * g, hauteur: ya + 60 - y};
  }
  // Lot « les dernières aides » (C, planche 10 de la revue des aides de 4e) :
  // l'escalier des fractions qui se tape, une ligne à la fois. `tapeFrac` :
  // l'étape (0, la ligne 2 attend ; 1, la ligne 3 attend ; 2, fini) ;
  // `tapes[k]` : ce que l'élève a tapé à l'étape k (« 2/20 »), écrit en vert
  // tel quel ; une étape donnée (null) s'écrit sans vert. Les cases de la
  // ligne qui attend : des cases vides (`dc-case-frac`), où la page écrit ce
  // qui est tapé (`dc-miroir`). Les accolades, sans rien dessous : la ligne
  // suivante est la réponse.
  function fractionsChaineTape(o) {
    const taille = o.taille || 28;
    const k = o.tapeFrac;
    const tapes = Array.isArray(o.tapes) ? o.tapes : [];
    const nb = Math.min(o.lignes.length, k + 2);
    const BOITE = "000";
    const lignesVues = o.lignes.slice(0, nb).map((membres, i) => {
      // La ligne i est la réponse de l'étape i − 1.
      const etape = i - 1;
      const vus = etape >= 0 && etape < k && typeof tapes[etape] === "string" ? tapes[etape].split("/") : null;
      let rang = 0;
      const lu = (v, cache) => {
        if (cache === undefined || cache === null) return {v, couleur: FQ.encre};
        const r = rang;
        rang += 1;
        if (etape === k) return {v: BOITE, boite: r};
        if (vus && vus[r] !== undefined && vus[r] !== "") return {v: vus[r].replace("-", "−"), couleur: FQ.vert};
        return {v, couleur: FQ.encre};
      };
      return membres.map(m => {
        if (m.f) return {f: m.f.map(js => js.map(j => Object.assign({}, j, lu(j.v, j.cache), {cache: undefined})))};
        const l = lu(m.t, m.cache);
        return Object.assign({}, m, {t: l.v, couleur: l.couleur, boite: l.boite, cache: undefined});
      });
    });
    const o2 = {masque: false};
    const EGAL = 36;
    const egal = i => (i ? EGAL : 0);
    const mesures = lignesVues.map((membres, i) => chaineLigne(o2, membres, egal(i), taille + 14, taille));
    const largeur = Math.max(...mesures.map((l, i) => l.largeur + egal(i)));
    const W = Math.max(260, largeur + 16);
    const x0 = (W - largeur) / 2;
    const haut = 2 * taille + 26;
    let y = 6;
    let s = "";
    mesures.forEach((l, i) => {
      s += `<g transform="translate(${x0.toFixed(1)} ${y})">`;
      if (egal(i)) s += `<text x="${EGAL / 2}" y="${taille + 23}" text-anchor="middle" font-size="${taille}" font-weight="500" fill="${FQ.encre}">=</text>`;
      s += l.s;
      // L'accolade sous la ligne dont on cherche le résultat : l'opération
      // de l'accolade de départ, puis toute la ligne.
      const avecAccolade = i < nb - 1 || (i === nb - 1 && i <= k && i < o.lignes.length - 1);
      if (avecAccolade) {
        const acc = i === 0 && o.accolade ? o.accolade : {de: 0, a: l.bords.length - 1};
        const [x1] = l.bords[acc.de];
        const [, x2] = l.bords[acc.a];
        const ya = haut - 2;
        const mx = (x1 + x2) / 2;
        s += `<path d="M${x1 + 3} ${ya} Q${x1 + 3} ${ya + 9} ${x1 + 13} ${ya + 9} L${mx - 8} ${ya + 9} Q${mx} ${ya + 9} ${mx} ${ya + 16} Q${mx} ${ya + 9} ${mx + 8} ${ya + 9} L${x2 - 13} ${ya + 9} Q${x2 - 3} ${ya + 9} ${x2 - 3} ${ya}" fill="none" stroke="${FQ.orange}" stroke-width="2.6"/>`;
        // (Lot « la fraction simplifiée dès la 4e », 19/12 : sous l'accolade,
        // le produit en une seule fraction, les facteurs communs barrés.)
        const barre = Array.isArray(o.barres) ? o.barres[i] : null;
        if (barre) {
          const ts = Math.round(taille * .72);
          const b = chaineLigne(o2, barre, 0, ts + 14, ts);
          const bx = Math.max(-x0 + 4, Math.min(W - x0 - b.largeur - 4, mx - b.largeur / 2));
          s += `<g transform="translate(${bx.toFixed(1)} ${ya + 18})">${b.s}</g>`;
          y += 2 * ts + 30;
        }
      }
      s += "</g>";
      y += haut + (avecAccolade ? 26 : 4);
    });
    const lu = m => (m.f ? `${m.f[0].map(j => (j.boite !== undefined ? "case à remplir" : j.v)).join(" ")} sur ${m.f[1].map(j => (j.boite !== undefined ? "case à remplir" : j.v)).join(" ")}` : m.boite !== undefined ? "case à remplir" : m.t);
    const aria = lignesVues.map((l, i) => `${i ? "égale " : ""}${l.map(lu).join(" ")}`).join(", ").replace(/"/g, "");
    return `<svg class="dc-chaine dc-chaine-tape" viewBox="0 0 ${Math.ceil(W)} ${Math.ceil(y + 4)}" role="img" aria-label="${aria}">${s}</svg>`;
  }
  // Une case vide du dessin où s'écrit ce qui est tapé (lot « les dernières
  // aides ») : `data-case`, le rang de la case du calcul.
  function caseFracSvg(cx, yBase, w, taille, rang) {
    const h = Math.round(taille * 1.12);
    const y = yBase - taille * .84 - 3;
    return `<g class="dc-case-frac" data-case="${rang}"><rect x="${(cx - w / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="7" fill="#fff" stroke="#9fb6c6" stroke-width="2.2"/>`
      + `<text class="dc-miroir" data-case="${rang}" data-vide="" x="${cx.toFixed(1)}" y="${yBase.toFixed(1)}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${FQ.bleu}"></text></g>`;
  }
  function fractionsChaine(o) {
    if (o.tapeFrac !== undefined) return fractionsChaineTape(o);
    // (`titreAvant` : tant que le signe se cherche, le titre ne le dit pas.)
    if (o.titreAvant && o.masque && !o.fini && !(o.trouves > 0)) o = Object.assign({}, o, {titre: o.titreAvant});
    const taille = o.taille || FQ.taille;
    const morceaux = [];
    // (Un titre long passe à la ligne : il rapetissait tout le dessin.)
    const titres = !o.titre ? [] : chaineLargeur(o.titre, 17) <= 400 ? [o.titre] : (() => {
      const mots = o.titre.split(" "), moitie = o.titre.length / 2;
      let k = 1;
      while (k < mots.length - 1 && mots.slice(0, k + 1).join(" ").length <= moitie + 4) k += 1;
      return [mots.slice(0, k).join(" "), mots.slice(k).join(" ")];
    })();
    if (titres.length) morceaux.push({s: titres.map((t, k) => `<text x="0" y="${18 + 22 * k}" font-size="17" font-weight="800" fill="${FQ.encre}">${t}</text>`).join(""), largeur: Math.max(...titres.map(t => chaineLargeur(t, 17))) * 1.02, hauteur: 4 + 22 * titres.length, gauche: true});
    if (o.table) morceaux.push(Object.assign(chaineTable(o, o.table, 0)));
    if (o.carre) morceaux.push(chaineCarre(o, o.carre, 0));
    if (o.paquets) morceaux.push(chainePaquets(o, o.paquets, 0));
    if (o.unite) morceaux.push(chaineUnite(o, o.unite, 0));
    if (o.barre) morceaux.push(chaineBarre(o, o.barre, 0));
    // Les lignes de la chaîne (la 2e et les suivantes commencent par « = »).
    const EGAL = 34;
    // (`sansEgal` : des lignes qui ne se suivent pas par « = » — l'inverse
    // d'un décimal, « 1,75 = 7/4 », puis « 7/4 × ? = 1 ».)
    const egal = i => (i && !o.sansEgal ? EGAL : 0);
    const lignes = (o.lignes || []).map((membres, i) => chaineLigne(o, membres, egal(i), taille + 14, taille));
    const largeurChaine = lignes.length ? Math.max(...lignes.map((l, i) => l.largeur + egal(i))) : 0;
    // (Une note au-dessus d'un membre, « l’inverse » : de la place en haut
    // et sur les côtés.)
    const notes = lignes.some(l => l.note);
    const W = Math.max(260, largeurChaine + (notes ? 44 : 12), ...morceaux.map(m => m.largeur + 8));
    let y = 6;
    let s = "";
    morceaux.forEach(m => {
      const x = m.gauche ? 6 : (W - m.largeur) / 2;
      s += `<g transform="translate(${x.toFixed(1)} ${y})">${m.s}</g>`;
      y += m.hauteur + 8;
    });
    const x0 = (W - largeurChaine) / 2;
    // (Lot 4e-B1, `serre` : une ligne sans fraction ne garde pas la place
    // d'un numérateur, et ses accolades — `accolades`, plusieurs, le
    // nombre de facteurs dessous — touchent presque les nombres (« trop
    // éloignée », Gwenaël, 05/12).)
    const avecFraction = i => (o.lignes[i] || []).some(m => m.f);
    // (V9, `unSeul` : une ligne qui attend un « ? » d'après n'apparaît qu'à
    // son tour ; sa place est gardée.)
    const attend = i => o.unSeul && o.masque && !o.fini && Number.isInteger(o.trouves)
      && JSON.stringify(o.lignes[i] || []).match(/"cache":\d+/g)?.some(t => Number(t.slice(8)) > o.trouves);
    lignes.forEach((l, i) => {
      if (attend(i)) {
        y += 2 * taille + 26 + (l.note ? 20 : 0) + 4;
        return;
      }
      if (o.serre && !avecFraction(i)) {
        y = chaineLigneSerree(o, l, i, x0, y, taille, egal(i), EGAL, (t) => { s += t; }, W);
        return;
      }
      const haut = 2 * taille + 26;
      if (l.note) y += 20;
      s += `<g transform="translate(${x0.toFixed(1)} ${y})">`;
      if (egal(i)) s += `<text x="${EGAL / 2}" y="${taille + 23}" text-anchor="middle" font-size="${taille}" font-weight="500" fill="${FQ.encre}">=</text>`;
      s += l.s;
      const acc = o.accolade && o.accolade.ligne === i ? o.accolade : null;
      if (acc) {
        const [x1] = l.bords[acc.de];
        const [, x2] = l.bords[acc.a];
        const etat = chaineEtat(o, acc.cache);
        const ya = haut - 2;
        const mx = (x1 + x2) / 2;
        s += `<path d="M${x1 + 3} ${ya} Q${x1 + 3} ${ya + 9} ${x1 + 13} ${ya + 9} L${mx - 8} ${ya + 9} Q${mx} ${ya + 9} ${mx} ${ya + 16} Q${mx} ${ya + 9} ${mx + 8} ${ya + 9} L${x2 - 13} ${ya + 9} Q${x2 - 3} ${ya + 9} ${x2 - 3} ${ya}" fill="none" stroke="${FQ.orange}" stroke-width="2.6"/>`;
        // (Le résultat de l'étape sous l'accolade : une fraction, ou « ? ».)
        const sous = etat === "cherche" ? "?" : acc.q ? (acc.q[1] === 1 ? String(acc.q[0]).replace("-", "−") : `${acc.q[0] < 0 ? "−" : ""}${Math.abs(acc.q[0])}/${acc.q[1]}`) : acc.texte;
        // (Lot 4e-A2, relecture de la ceinture : la fraction sous l'accolade
        // était trop petite — elle prend la taille d'un nombre du calcul.)
        s += chaineTexteSvg(mx, ya + 52, sous, {taille: 26, encre: etat ? chaineCouleur(etat) : FQ.orange});
      }
      s += "</g>";
      y += haut + (acc ? 70 : 4);
    });
    // (`cases`, J'écris : un nombre encore à trouver hors des cases — sous
    // une accolade, « ? fois 1/10 » — s'écrit « □ », pas « ? ».)
    if (o.cases) s = s.replace(/>\?(?=[\s<])/g, ">□");
    return `<svg class="dc-chaine" viewBox="0 0 ${Math.ceil(W)} ${Math.ceil(y + 4)}" role="img" aria-label="${decrireFractionsChaine(o)}">${s}</svg>`;
  }
  // Une ligne serrée (lot 4e-B1) : le texte, puis ses accolades juste
  // dessous ; rend le y de la ligne suivante.
  function chaineLigneSerree(o, l, i, x0, y, taille, egal, EGAL, ecrire, W) {
    const monte = taille - 14;
    let s = `<g transform="translate(${x0.toFixed(1)} ${y - monte})">`;
    if (egal) s += `<text x="${EGAL / 2}" y="${taille + 23}" text-anchor="middle" font-size="${taille}" font-weight="500" fill="${FQ.encre}">=</text>`;
    s += l.s;
    const accs = (o.accolades || []).filter(a => a.ligne === i);
    const ya = taille + 31;
    // (Deux accolades étroites côte à côte — « 3 × 3² » : 1 facteur, 2
    // facteurs — : l'étiquette qui toucherait la précédente descend d'un rang.)
    let droite = -Infinity;
    let rangs = 1;
    accs.forEach(acc => {
      const [x1] = l.bords[acc.de];
      const [, x2] = l.bords[acc.a];
      const etat = chaineEtat(o, acc.cache);
      const mx = (x1 + x2) / 2;
      s += `<path d="M${x1 + 5} ${ya} Q${x1 + 5} ${ya + 8} ${x1 + 14} ${ya + 8} L${mx - 7} ${ya + 8} Q${mx} ${ya + 8} ${mx} ${ya + 14} Q${mx} ${ya + 8} ${mx + 7} ${ya + 8} L${x2 - 14} ${ya + 8} Q${x2 - 5} ${ya + 8} ${x2 - 5} ${ya}" fill="none" stroke="${FQ.orange}" stroke-width="2.4"/>`;
      const sous = etat === "cherche" ? acc.texte : acc.vu !== undefined ? acc.vu : acc.texte;
      // (L'étiquette reste dans le dessin, même sous une accolade étroite au bord.)
      const lw = chaineLargeur(sous, 17) / 2 + 4;
      const cx = Math.min(Math.max(mx, -x0 + lw), W - x0 - lw);
      // (La place se mesure sur le plus long des deux textes, « ? facteurs »
      // ou « 2 facteurs » : le dessin garde sa taille d'une étape à l'autre.)
      const lm = Math.max(chaineLargeur(acc.texte, 17), chaineLargeur(acc.vu !== undefined ? acc.vu : acc.texte, 17)) / 2 + 4;
      const bas = cx - lm < droite ? 1 : 0;
      if (!bas) droite = cx + lm;
      else rangs = 2;
      s += chaineTexteSvg(cx, ya + 33 + bas * 20, sous, {taille: 17, encre: etat ? chaineCouleur(etat) : FQ.orange});
    });
    ecrire(s + "</g>");
    return y + taille + 26 + (accs.length ? 44 + (rangs - 1) * 20 : 0);
  }
  function decrireFractionsChaine(o) {
    const lu = (v, cache) => chaineLu(o, v, cache);
    const jetons = js => js.map(j => `${lu(j.v, j.cache)}${j.barre ? " (simplifié)" : ""}`).join(" ");
    // (Lot 4e-B1 : l'exposant se lit, « 2 exposant 5 ».)
    const exposant = m => (m.exp === undefined ? "" : ` exposant ${lu(m.expVu !== undefined ? m.expVu : m.exp, m.expCache)}`);
    const membre = m => (m.f ? `${jetons(m.f[0])} sur ${jetons(m.f[1])}` : `${lu(m.vu !== undefined ? m.vu : m.t, m.cache)}${exposant(m)}`);
    const phrases = [];
    if (o.titre) phrases.push(o.titre);
    if (o.table) phrases.push(`La table de ${o.table.k} : ${o.table.entoures.map(nombre).join(" et ")} y sont entourés.`);
    if (o.carre) phrases.push(`Le carré unité : ${o.carre.a} bandes sur ${o.carre.b}, ${o.carre.c} rangées sur ${o.carre.d}.`);
    if (o.paquets) phrases.push(`${o.paquets.n} rangées de ${o.paquets.c} parts de 1/${o.paquets.d}.`);
    if (o.unite) phrases.push(`L’unité coupée en ${o.unite.n} parts.`);
    if (o.barre) phrases.push(`La barre coupée en parts de 1/${o.barre.d}.`);
    (o.lignes || []).forEach((l, i) => {
      phrases.push(`${i && !o.sansEgal ? "égale " : ""}${l.map(membre).join(" ")}`);
      (o.accolades || []).filter(a => a.ligne === i).forEach(a => phrases.push(`(dessous : ${chaineEtat(o, a.cache) === "cherche" ? a.texte : a.vu !== undefined ? a.vu : a.texte})`));
    });
    return phrases.join(" ").replace(/"/g, "");
  }

  // L'image d'une aide, quelle qu'elle soit (la page ne connaît que ça).

  // ============================================ lot 7d (18/11/2026)

  // ------------------------------------------- les paquets et le reste (M11)

  // 46 = 6 × 7 + □ : la barre de 46 (accolade au-dessus), coupée en parts
  // de 7 — à l'échelle, le reste est plus court qu'une part — et le reste
  // au bout, hachuré (lisible en noir et blanc). Sous les parts :
  // « 6 × 7 = ? » (« ? × 7 » quand on cherche le nombre de parts) ; sous le
  // reste, le reste. Le reste nul : une petite case vide au bout.
  //   o : {n, q, d, r, cherche ("reste" | "quotient"), masque, etape (J'écris :
  //        1, les parts sont comptées ; 2, tout)}
  const PAQUETS = Object.freeze({largeur: 560, gauche: 16, droite: 544, haut: 44, rang: 52, resteMin: 40});
  function paquetsReste(o) {
    const {largeur: W, gauche, droite, rang, resteMin} = PAQUETS;
    // (La barre pleine prend la place de l'accolade : le dessin garde sa hauteur.)
    let y = o.tout ? 8 : PAQUETS.haut;
    const cache = Boolean(o.masque);
    const etape = cache ? (o.etape || 0) : 3;
    const pVu = etape >= 1;
    const fini = etape >= 2;
    // (Lot « le dessin se construit », planche 15b validée par Gwenaël le
    // 12/12 : « Avec le dessin » en trois étapes — au départ, la barre du
    // tout seule ; ce que font les parts trouvé, la partie et le reste ; le
    // nombre de parts trouvé, les parts.)
    const construit = cache && Boolean(o.construit);
    const vide = construit && etape === 0;
    // (Lot « décomposition en deux cases » : « 31 = □ × 4 + □ », on cherche
    // les deux — le quotient se montre à l'étape 2, le reste à la 3e.)
    const deux = o.cherche === "les deux";
    const qVu = deux ? etape >= 2 : o.cherche !== "quotient" || fini;
    const rVu = deux ? etape >= 3 : o.cherche !== "reste" || fini;
    const L = droite - gauche;
    // La largeur d'une unité : le reste garde de quoi écrire son nombre.
    const brut = L / (o.q * o.d + o.r);
    const wr0 = o.r ? Math.max(resteMin, o.r * brut) : resteMin * .8;
    let w = Math.min(brut * o.d, (L - wr0) / o.q);
    let wr = Math.min(wr0, w - 8 > resteMin ? Math.max(resteMin, o.r * w / o.d) : wr0);
    const total = o.q * w + wr;
    const x0 = gauche + (L - total) / 2;
    // (Correctif 5e-A, choix de Gwenaël du 02/12 : quand ça tombe juste, la
    // case « ? » du reste est là tant qu'il est à trouver — le dessin est
    // celui d'un calcul avec un reste, il ne donne rien. Le 0 trouvé, la
    // case disparaît et les parts remplissent toute la barre du tout, qui
    // ne change pas de place ni de taille.)
    const sansReste = !o.r && (!cache || rVu);
    if (sansReste) {
      w = total / o.q;
      wr = 0;
    }
    const xr = x0 + o.q * w;
    // (Lot 5e-A, M11-3 : l'échelle des multiples — sous chaque coupure, ce
    // que font les parts jusque-là : 13, 26, 39… Elle se montre avec les
    // parts.)
    const echelle = Boolean(o.echelle) && qVu && pVu;
    const bas = o.echelle ? 30 : 0;
    // (Lot 5e-A, choix de Gwenaël du 02/12 : « 83 » dans une barre pleine,
    // collée au-dessus des parts, au lieu de l'accolade — `tout`.)
    const tout = Boolean(o.tout);
    const haut = tout ? rang - 10 : 0;
    const H = y + rang + 104 + bas + haut;
    let s = `<svg class="dc-paquets" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrirePaquets(o)}">`
      + `<defs><pattern id="dc-hachures-reste" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="9" stroke="#9fb6c6" stroke-width="2.6"/></pattern></defs>`;
    if (tout) {
      // (Correctif 5e-A : la barre du tout couvre les parts et la case du
      // reste ; quand ça tombe juste et que le 0 est trouvé, les parts
      // seules — elles la remplissent.)
      const xt = xr + wr;
      s += `<rect x="${x0}" y="${y}" width="${xt - x0}" height="${haut}" fill="#fff" stroke="#143451" stroke-width="2.5"/>`
        + `<text x="${x0 + (xt - x0) / 2}" y="${y + haut / 2 + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="#143451">${nombre(o.n)}</text>`;
      y += haut;
    } else s += accoladeHaut(x0 + 2, (o.r ? xr + wr : xr) - 2, y - 3, nombre(o.n));
    if (vide) {
      // (La ligne des parts, en pointillés : le dessin garde sa place.)
      return s + `<rect x="${x0}" y="${y}" width="${(o.r ? xr + wr : xr) - x0}" height="${rang}" fill="none" stroke="#9fb6c6" stroke-width="2" stroke-dasharray="6 5"/></svg>`;
    }
    // On cherche le nombre de parts : la barre n'est pas encore coupée (on
    // ne compte pas les parts sur le dessin).
    if (!qVu) s += `<rect x="${x0}" y="${y}" width="${o.q * w}" height="${rang}" fill="${cache && pVu ? "#e5f7eb" : "#eef4fb"}" stroke="#143451" stroke-width="2.5"/>`
      + `<text x="${x0 + o.q * w / 2}" y="${y + rang / 2 + 7}" text-anchor="middle" font-size="19" font-weight="700" fill="#143451">des parts de ${nombre(o.d)}${construit ? " : combien ?" : ""}</text>`;
    for (let i = 0; qVu && i < o.q; i += 1) {
      s += `<rect x="${x0 + i * w}" y="${y}" width="${w}" height="${rang}" fill="${cache && pVu ? "#e5f7eb" : "#eef4fb"}" stroke="#143451" stroke-width="2.5"/>`
        + `<text x="${x0 + i * w + w / 2}" y="${y + rang / 2 + 7}" text-anchor="middle" font-size="${w < 40 ? 17 : 20}" font-weight="700" fill="#143451">${nombre(o.d)}</text>`;
    }
    // Le reste : hachuré ; nul, une case vide en pointillés tant qu'il est à
    // trouver. (Correctif 5e-A, choix de Gwenaël du 02/12 : quand ça tombe
    // juste, plus de case une fois le reste connu — les parts remplissent la
    // barre, il ne reste rien. Sa place reste vide : rien ne bouge.)
    const etatR = !cache ? "" : rVu ? (o.cherche === "reste" || deux ? "trouve" : "") : "cherche";
    if (!sansReste) {
      s += `<rect x="${xr}" y="${y}" width="${wr}" height="${rang}" fill="${o.r ? "url(#dc-hachures-reste)" : "#fff"}" stroke="#143451" stroke-width="2.5" stroke-dasharray="${o.r ? "none" : "6 4"}"/>`;
      // (Le reste n'a sa case « ? » qu'à son étape, et s'y écrit en tapant.)
      const unSeul = construit || deux;
      if (!(unSeul && !qVu)) s += !rVu && (construit || o.remplir) ? miroirSvg(pastille(xr + wr / 2, y + rang / 2, "?", etatR, 19), 1) : pastille(xr + wr / 2, y + rang / 2, rVu ? nombre(o.r) : "?", etatR, 19);
    }
    if (echelle) {
      for (let i = 1; i <= o.q; i += 1) {
        const x = x0 + i * w;
        s += `<line x1="${x}" y1="${y + rang}" x2="${x}" y2="${y + rang + 6}" stroke="#143451" stroke-width="2"/>`
          + `<text x="${x}" y="${y + rang + 27}" text-anchor="middle" font-size="${w < 46 ? 16 : 19}" font-weight="800" fill="#143451">${nombre(i * o.d)}</text>`;
      }
    }
    // Sous les parts : combien de parts, et combien elles font.
    if (construit && !qVu) s += accolade(x0 + 2, xr - 2, y + rang + 4 + bas, nombre(o.q * o.d), false, true);
    else s += (svg => (deux && !qVu && o.remplir ? svg.replace(">? ×", '><tspan class="dc-miroir" data-case="seul" data-vide="?">?</tspan> ×') : svg))(accolade(x0 + 2, xr - 2, y + rang + 4 + bas, `${qVu ? nombre(o.q) : "?"} × ${nombre(o.d)}${pVu ? ` = ${nombre(o.q * o.d)}` : deux ? "" : " = ?"}`, cache && !(pVu && qVu), cache && pVu && qVu));
    if (!sansReste) s += `<text x="${xr + wr / 2}" y="${y + rang + 26 + bas}" text-anchor="middle" font-size="16" font-weight="700" fill="#5b7286">reste</text>`;
    return s + "</svg>";
  }
  function decrirePaquets(o) {
    const cache = Boolean(o.masque);
    const etape = cache ? (o.etape || 0) : 3;
    const deux = o.cherche === "les deux";
    const qVu = deux ? etape >= 2 : o.cherche !== "quotient" || etape >= 2;
    const rVu = deux ? etape >= 3 : o.cherche !== "reste" || etape >= 2;
    const pVu = etape >= 1;
    const multiples = o.echelle && qVu && pVu ? ` Les multiples de ${nombre(o.d)} : ${Array.from({length: o.q}, (_, i) => nombre((i + 1) * o.d)).join(", ")}.` : "";
    const reste = rVu && !o.r ? "Il ne reste rien." : `Le reste : ${rVu ? nombre(o.r) : "un nombre à trouver"}.`;
    return `La barre de ${nombre(o.n)}, en parts de ${nombre(o.d)} : ${qVu ? `${nombre(o.q)} parts` : "combien de parts : un nombre à trouver"}, ${pVu ? `elles font ${nombre(o.q * o.d)}` : "ce qu’elles font : un nombre à trouver"}.${multiples} ${reste}`;
  }


  // ------------------------------------------- les termes regroupés (A9)

  // 27 + 48 + 73 : les termes en étiquettes ; un arc relie ceux qui font un
  // compte rond (« 27 + 73 = 100 ») — deux paires (quatre termes) : un arc
  // au-dessus, un arc dessous. Plus bas : les comptes ronds, puis ce qui
  // reste, et l'accolade. Le dessin de M10, avec « + ».
  //   o : {termes, paires, groupes, seuls, masque, trouves (J'écris : les
  //        comptes ronds déjà écrits), fini}
  const TERMES = Object.freeze({largeur: 460, tuile: 64, signe: 30});
  function termesRegroupes(o) {
    const {largeur: W, tuile, signe} = TERMES;
    const cache = Boolean(o.masque);
    const ecrit = cache && o.trouves !== undefined;
    const groupeVu = k => !cache || !ecrit || k < o.trouves;
    const finiVu = !cache || (ecrit && Boolean(o.fini));
    const deux = o.paires.length > 1;
    const y1 = 58;
    const y2 = y1 + (deux ? 150 : 96);
    const H = y2 + 104;
    const largeurTuile = t => Math.max(tuile, String(t).length * 15 + 24);
    const rangee = (valeurs, y, etats) => {
      const ws = valeurs.map(largeurTuile);
      const total = ws.reduce((a, b) => a + b, 0) + signe * (valeurs.length - 1);
      let x = (W - total) / 2;
      const centres = [];
      let s = "";
      valeurs.forEach((v, i) => {
        const e = etats[i] || "";
        const [fond, bord, encre] = e === "groupe" ? ["#eaf2ff", "#0755b8", "#0755b8"] : e === "cherche" ? ["#f3f6fa", "#0755b8", "#0755b8"] : ["#fff", "#143451", "#143451"];
        s += `<rect x="${x}" y="${y}" width="${ws[i]}" height="48" rx="10" fill="${fond}" stroke="${bord}" stroke-width="${e ? 3 : 2.5}"/>`
          + `<text x="${x + ws[i] / 2}" y="${y + 33}" text-anchor="middle" font-size="24" font-weight="700" fill="${encre}">${v}</text>`;
        centres.push(x + ws[i] / 2);
        x += ws[i];
        if (i < valeurs.length - 1) { s += `<text x="${x + signe / 2}" y="${y + 32}" text-anchor="middle" font-size="24" fill="#143451">+</text>`; x += signe; }
      });
      return {s, centres, gauche: (W - total) / 2, droite: (W + total) / 2};
    };
    // (À sa taille, comme les facteurs de M10 : étirée, l'image à quatre
    // nombres cachait « Valider » en 1366 × 657.)
    let s = `<svg class="dc-escalier dc-termes" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${decrireTermes(o)}">`;
    const dansPaire = new Set(o.paires.flat());
    const haut = rangee(o.termes.map(nombre), y1, o.termes.map((_, k) => (dansPaire.has(k) ? "groupe" : "")));
    s += haut.s;
    o.paires.forEach(([i, j], k) => {
      const xa = haut.centres[i];
      const xb = haut.centres[j];
      const etat = cache && !groupeVu(k) ? "cherche" : ecrit && groupeVu(k) ? "trouve" : "";
      const texte = `${nombre(o.termes[i])} + ${nombre(o.termes[j])} = ${groupeVu(k) ? nombre(o.groupes[k]) : "?"}`;
      if (k === 0) {
        s += `<path d="M${xa} ${y1 - 4} C${xa} ${y1 - 40} ${xb} ${y1 - 40} ${xb} ${y1 - 4}" fill="none" stroke="#0755b8" stroke-width="3"/>`;
        s += resultatSeul(pastille((xa + xb) / 2, y1 - 34, texte, etat, 19));
      } else {
        s += `<path d="M${xa} ${y1 + 52} C${xa} ${y1 + 88} ${xb} ${y1 + 88} ${xb} ${y1 + 52}" fill="none" stroke="#0755b8" stroke-width="3" stroke-dasharray="8 4"/>`;
        s += resultatSeul(pastille((xa + xb) / 2, y1 + 84, texte, etat, 19));
      }
    });
    s += `<text x="${W / 2}" y="${y2 - 14}" text-anchor="middle" font-size="22" fill="#5b7286">=</text>`;
    const bas = rangee([...o.groupes.map((g, k) => (groupeVu(k) ? nombre(g) : "?")), ...o.seuls.map(i => nombre(o.termes[i]))], y2,
      [...o.groupes.map((_, k) => (cache && !groupeVu(k) ? "cherche" : "groupe")), ...o.seuls.map(() => "")]);
    s += bas.s;
    // (Tant qu'un groupe se cherche, le résultat attend : ni case, ni « ? ».)
    if (!(o.seulPoint && cache && o.groupes.some((_, k) => !groupeVu(k)))) s += accolade(bas.gauche + 2, bas.droite - 2, y2 + 52, finiVu ? nombre(o.termes.reduce((a, b) => a + b, 0)) : "?", !finiVu, ecrit && finiVu);
    return s + "</svg>";
  }
  function decrireTermes(o) {
    const cache = Boolean(o.masque);
    const ecrit = cache && o.trouves !== undefined;
    const vu = k => !cache || !ecrit || k < o.trouves;
    const fini = !cache || (ecrit && Boolean(o.fini));
    const ronds = o.paires.map(([i, j], k) => `${nombre(o.termes[i])} + ${nombre(o.termes[j])} = ${vu(k) ? nombre(o.groupes[k]) : "un nombre à trouver"}`).join(" ; ");
    return `${o.termes.map(nombre).join(" + ")} : ${ronds}. En tout : ${fini ? nombre(o.termes.reduce((a, b) => a + b, 0)) : "un nombre à trouver"}.`;
  }

  // ------------------------------------------- remonter les flèches (C4)

  // (2 × □) − 5 = 23 : trois cases, le nombre cherché à gauche. Au-dessus,
  // les flèches du calcul (→ × 2 → − 5) ; dessous, les flèches à l'envers
  // (÷ 2 ← + 5 ←) : on remonte de la droite vers la gauche. J'écris remplit
  // la case du milieu, puis le nombre cherché.
  //   o : {valeurs [x, milieu, fin], ops [[signe, v], [signe, v]], masque,
  //        etape (J'écris : 1, la case du milieu ; 2, tout)}
  const CHAINE = Object.freeze({largeur: 500, caseL: 96, haut: 46, caseH: 64});
  const INVERSE_SIGNE = Object.freeze({"+": "−", "−": "+", "×": "÷", "÷": "×"});
  let compteurChaines = 0;
  function chaineRemonter(o) {
    const {largeur: W, caseL, haut: y, caseH} = CHAINE;
    const cache = Boolean(o.masque);
    const etape = cache ? (o.etape || 0) : 3;
    const vus = [etape >= 2, etape >= 1, true];
    const pas = (W - 3 * caseL) / 2;
    const xs = [0, 1, 2].map(i => i * (caseL + pas));
    const H = y + caseH + 56;
    compteurChaines += 1;
    const id = `dc-ch-${compteurChaines}`;
    let s = `<svg class="dc-chaine" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireChaine(o)}">`
      + `<defs><marker id="${id}-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5b7286"/></marker>`
      + `<marker id="${id}-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0755b8"/></marker></defs>`;
    // (Lot « les dernières aides », C, planche 20 validée par Gwenaël :
    // `tape` — on tape dans la case du schéma, une à la fois, en
    // remontant : d'abord celle du milieu, puis celle de gauche. Une case
    // pas encore cherchée est vide, grise ; la flèche qui y mène n'est pas
    // encore utile : grisée. Une case donnée après deux fautes, `donne`,
    // s'écrit sans vert.)
    const tape = Boolean(o.tape) && cache && etape < 2;
    const ici = tape ? (etape === 0 ? 1 : 0) : -1;
    o.valeurs.forEach((v, i) => {
      if (tape && i === ici) { s += caseATaper(xs[i] + 2, y, caseL - 4, caseH, 28); return; }
      if (tape && !vus[i]) { s += `<rect x="${xs[i] + 2}" y="${y}" width="${caseL - 4}" height="${caseH}" rx="10" fill="#fff" stroke="#c9d6e2" stroke-width="2"/>`; return; }
      const cherche = cache && !vus[i];
      const trouve = cache && vus[i] && i < 2 && !(o.donne === 1 - i);
      const [fond, bord, encre, ep] = cherche ? ["#fff", "#0755b8", "#0755b8", 3] : trouve ? ["#e5f7eb", "#147447", "#147447", 3] : ["#fff", "#143451", "#143451", 2.5];
      s += `<rect x="${xs[i] + 2}" y="${y}" width="${caseL - 4}" height="${caseH}" rx="10" fill="${fond}" stroke="${bord}" stroke-width="${ep}"/>`
        + `<text x="${xs[i] + caseL / 2}" y="${y + caseH / 2 + 10}" text-anchor="middle" font-size="28" font-weight="700" fill="${encre}">${vus[i] ? nombre(v) : "?"}</text>`;
    });
    o.ops.forEach(([signe, v], i) => {
      const xa = xs[i] + caseL + 4;
      const xb = xs[i + 1] - 4;
      const mx = (xa + xb) / 2;
      // Le calcul, en haut, de gauche à droite (gris).
      const ya = y + 16;
      s += `<line x1="${xa}" y1="${ya}" x2="${xb - 2}" y2="${ya}" stroke="#5b7286" stroke-width="2.4" marker-end="url(#${id}-a)"/>`
        + `<text x="${mx}" y="${ya - 9}" text-anchor="middle" font-size="24" font-weight="700" fill="#5b7286">${signe} ${nombre(v)}</text>`;
      // Je remonte, en bas, de droite à gauche (bleu).
      const yr = y + caseH - 16;
      // (Taper dans le schéma : la flèche de gauche attend que la case du
      // milieu soit trouvée.)
      if (tape && i === 0 && etape === 0) {
        s += `<line x1="${xb}" y1="${yr}" x2="${xa + 2}" y2="${yr}" stroke="#c9d6e2" stroke-width="3.2"/>`
          + `<path d="M${xa + 2} ${yr} l9 -5.5 v11 z" fill="#c9d6e2"/>`
          + `<g opacity=".45">${pastille(mx, yr + 30, `${INVERSE_SIGNE[signe]} ${nombre(v)}`, "", 23)}</g>`;
        return;
      }
      s += `<line x1="${xb}" y1="${yr}" x2="${xa + 2}" y2="${yr}" stroke="#0755b8" stroke-width="3.2" marker-end="url(#${id}-r)"/>`;
      s += pastille(mx, yr + 30, `${INVERSE_SIGNE[signe]} ${nombre(v)}`, "", 23);
    });
    return s + "</svg>";
  }
  function decrireChaine(o) {
    const cache = Boolean(o.masque);
    const etape = cache ? (o.etape || 0) : 3;
    const [x, milieu, fin] = o.valeurs;
    const [[s1, v1], [s2, v2]] = o.ops;
    return `Le calcul : le nombre cherché, ${s1} ${nombre(v1)}, puis ${s2} ${nombre(v2)}, donne ${nombre(fin)}. Je remonte : ${nombre(fin)} ${INVERSE_SIGNE[s2]} ${nombre(v2)} = ${etape >= 1 ? nombre(milieu) : "un nombre à trouver"}, puis ${INVERSE_SIGNE[s1]} ${nombre(v1)} : ${etape >= 2 ? nombre(x) : "un nombre à trouver"}.`;
  }

  // ------------------------------------------- le rectangle dont on retire une bande (M9)

  // 45 × 9 = 45 × 10 − 45 : le rectangle de 45 sur 10 (accolade « 10 »
  // au-dessus) ; à droite, la bande de 1 qu'on retire, en gris (lisible en
  // noir et blanc) ; dans le grand rectangle, « 45 × 10 » et son produit ;
  // dans la bande, « 45 × 1 » ; sous ce qui reste, l'accolade « 45 × 9 ».
  // À l'échelle (relecture du 23/12/2026) : la bande vaut 1 ou 2 parts sur
  // 10, 20 ou 100, son calcul est écrit à côté ; jusqu'à 20, les parts se voient.
  //   o : {a (le nombre), b (9, 19, 99, 98), rond (10, 20, 100), enleve (1
  //        ou 2), masque, etape (J'écris : 1, le grand produit ; × 98 : 2,
  //        la bande), etapes}
  const RETIRE = Object.freeze({largeur: 560, gauche: 70, droite: 430, haut: 52, hauteur: 116, cote: 500});
  function rectangleRetire(o) {
    const {largeur: W, gauche, droite, haut, hauteur, cote} = RETIRE;
    const bande = (droite - gauche) * o.enleve / o.rond;
    const cache = Boolean(o.masque);
    const etapes = o.etapes || (o.enleve === 2 ? 3 : 2);
    const etape = cache ? (o.etape || 0) : etapes;
    const grandVu = etape >= 1;
    const petitVu = o.enleve === 1 || etape >= 2 || !cache;
    const finiVu = etape >= etapes;
    const x1 = droite - bande;
    const H = haut + hauteur + 72;
    let s = `<svg class="dc-retire" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireRetire(o)}">`;
    // La hauteur, à gauche : le nombre.
    s += `<line x1="${gauche - 16}" y1="${haut}" x2="${gauche - 16}" y2="${haut + hauteur}" stroke="#143451" stroke-width="2"/>`
      + `<line x1="${gauche - 22}" y1="${haut}" x2="${gauche - 10}" y2="${haut}" stroke="#143451" stroke-width="2"/>`
      + `<line x1="${gauche - 22}" y1="${haut + hauteur}" x2="${gauche - 10}" y2="${haut + hauteur}" stroke="#143451" stroke-width="2"/>`
      + `<text x="${gauche - 26}" y="${haut + hauteur / 2 + 7}" text-anchor="end" font-size="19" font-weight="700" fill="#143451">${nombre(o.a)}</text>`;
    // Le grand rectangle, puis la bande retirée.
    s += `<rect x="${gauche}" y="${haut}" width="${droite - gauche}" height="${hauteur}" fill="${cache && grandVu ? "#e5f7eb" : "#fff"}" stroke="#143451" stroke-width="3"/>`;
    if (o.rond <= 20) for (let k = 1; k < o.rond - o.enleve; k += 1) {
      const x = (gauche + (droite - gauche) * k / o.rond).toFixed(1);
      s += `<line x1="${x}" y1="${haut + 2}" x2="${x}" y2="${haut + hauteur - 2}" stroke="#c9d6e0" stroke-width="1.4"/>`;
    }
    s += `<rect x="${x1.toFixed(1)}" y="${haut}" width="${bande.toFixed(1)}" height="${hauteur}" fill="#9fb0bf" stroke="#143451" stroke-width="${bande < 15 ? 1 : 3}"${bande < 15 ? "" : ' stroke-dasharray="9 5"'}/>`;
    // Le trait qui relie la bande à son calcul.
    s += `<path d="M${droite + 3} ${haut + hauteur / 2} H${cote - 43}" fill="none" stroke="#5b7286" stroke-width="2"/>`;
    s += accoladeHaut(gauche + 3, droite - 3, haut - 3, nombre(o.rond));
    const etiquette = (cx, cy, calcul, valeur, etat) => {
      const lw = Math.max(calcul.length * 11 + 14, 50);
      const pw = Math.max(valeur.length * 13 + 22, 46);
      const style = etat === "trouve" ? ["#e5f7eb", "#147447", "#147447", 2.5] : etat === "cherche" ? ["#fff", "#0755b8", "#0755b8", 3] : ["#fff", "#143451", "#143451", 2];
      return `<rect x="${cx - lw / 2}" y="${cy - 34}" width="${lw}" height="30" rx="8" fill="#fff" stroke="#9fb6c6" stroke-width="1.5"/>`
        + `<text x="${cx}" y="${cy - 12}" text-anchor="middle" font-size="19" fill="#143451">${calcul}</text>`
        + `<rect x="${cx - pw / 2}" y="${cy + 2}" width="${pw}" height="32" rx="8" fill="${style[0]}" stroke="${style[1]}" stroke-width="${style[3]}"/>`
        + `<text x="${cx}" y="${cy + 25}" text-anchor="middle" font-size="20" font-weight="700" fill="${style[2]}">${valeur}</text>`;
    };
    const cy = haut + hauteur / 2;
    // V7 (18/12, « une question à la fois ») : avec `unSeul`, seul le
    // nombre de l'étape en cours porte un « ? » ; ceux d'après attendent,
    // vides.
    const attend = rang => cache && o.unSeul && etape < rang;
    s += etiquette((gauche + x1) / 2, cy, `${nombre(o.a)} × ${nombre(o.rond)}`, grandVu || !cache ? nombre(o.a * o.rond) : "?", !cache ? "" : grandVu ? "trouve" : "cherche");
    s += etiquette(cote, cy, `${nombre(o.a)} × ${o.enleve}`, petitVu ? `− ${nombre(o.a * o.enleve)}` : attend(1) ? "" : "?", !cache || o.enleve === 1 ? "" : petitVu ? "trouve" : attend(1) ? "" : "cherche");
    // Sous ce qui reste : le produit cherché.
    const finAttend = attend(etapes - 1);
    s += accolade(gauche + 2, x1 - 2, haut + hauteur + 4, `${nombre(o.a)} × ${nombre(o.b)}${finAttend ? "" : ` = ${finiVu || !cache ? nombre(o.a * o.b) : "?"}`}`, cache && !finiVu && !finAttend, cache && finiVu);
    s += `<text x="${cote}" y="${cy - 42}" text-anchor="middle" font-size="17" font-weight="700" fill="#5b7286">on retire</text>`;
    return s + "</svg>";
  }
  function decrireRetire(o) {
    const cache = Boolean(o.masque);
    const etapes = o.etapes || (o.enleve === 2 ? 3 : 2);
    const etape = cache ? (o.etape || 0) : etapes;
    return `Rectangle de ${nombre(o.a)} sur ${nombre(o.rond)} : ${nombre(o.a)} × ${nombre(o.rond)} = ${etape >= 1 ? nombre(o.a * o.rond) : "un nombre à trouver"}. On retire une bande de ${nombre(o.a)} sur ${o.enleve} : ${o.enleve === 1 || etape >= 2 ? nombre(o.a * o.enleve) : "un nombre à trouver"}. Il reste ${nombre(o.a)} × ${nombre(o.b)} : ${etape >= etapes ? nombre(o.a * o.b) : "un nombre à trouver"}.`;
  }

  // Lot « la 6e complète » (27/11/2026) : le carré du produit (« Décimal ×
  // décimal », choix de Gwenaël du 27/11 : la meilleure aide) — le carré de
  // 100 ; `a` bandes (les dixièmes du premier nombre) en bleu clair, `b`
  // rangées (ceux du second) en hachures ; là où elles se croisent, les
  // a × b petits carrés en bleu foncé : le produit, en centièmes. Lisible en
  // noir et blanc (le clair, les hachures, le foncé). `texte` : le produit
  // écrit sous le carré (« ? » dans l'aide).
  function carreProduit(o) {
    const cote = 150;
    const c = cote / 10;
    const M = 6;
    const x0 = M;
    const y0 = M;
    const texteX = x0 + cote + 18;
    let s = `<rect x="${x0}" y="${y0}" width="${cote}" height="${cote}" fill="#fff"/>`;
    s += `<rect x="${x0}" y="${y0}" width="${o.a * c}" height="${cote}" fill="${FRACTIONS.clair}"/>`;
    s += hachuresSvg(x0, y0 + cote - o.b * c, cote, o.b * c, FRACTIONS.bleu);
    s += `<rect x="${x0}" y="${y0 + cote - o.b * c}" width="${o.a * c}" height="${o.b * c}" fill="${CARRE.plein}"/>`;
    for (let k = 1; k < 10; k += 1) {
      s += `<line x1="${x0 + k * c}" y1="${y0}" x2="${x0 + k * c}" y2="${y0 + cote}" stroke="${CARRE.trait}" stroke-width="1" opacity=".55"/>`;
      s += `<line x1="${x0}" y1="${y0 + k * c}" x2="${x0 + cote}" y2="${y0 + k * c}" stroke="${CARRE.trait}" stroke-width="1" opacity=".55"/>`;
    }
    s += `<rect x="${x0}" y="${y0}" width="${cote}" height="${cote}" fill="none" stroke="${CARRE.trait}" stroke-width="2.4"/>`;
    const ligne = (y, texte, poids = 700) => `<text x="${texteX}" y="${y}" font-size="16" font-weight="${poids}" fill="${FRACTIONS.encre}">${texte}</text>`;
    s += ligne(y0 + 22, `${o.a} bandes\u00a0: 0,${o.a}`);
    s += ligne(y0 + 48, `${o.b} rangées\u00a0: 0,${o.b}`);
    s += ligne(y0 + 74, "un petit carré\u00a0= 0,01");
    s += ligne(y0 + 112, `${o.a} × ${o.b} = ${o.compte || o.trouve ? o.produit : "?"} petits carrés`, 800);
    const valeur = o.texte || "?";
    const couleur = o.trouve ? FRACTIONS.trouve : o.texte === "?" ? FRACTIONS.cherche : FRACTIONS.encre;
    s += `<text x="${texteX}" y="${y0 + 142}" font-size="18" font-weight="800" fill="${couleur}">0,${o.a} × 0,${o.b} = ${valeur}</text>`;
    const W = texteX + 230;
    const H = cote + 2 * M;
    return `<svg class="dc-carre-produit" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireCarreProduit(o)}">${s}</svg>`;
  }
  function decrireCarreProduit(o) {
    return `Carré de 100 : ${o.a} bandes coloriées, ${o.b} rangées hachurées ; là où elles se croisent, ${o.a} × ${o.b} petits carrés. Un petit carré vaut 0,01. 0,${o.a} × 0,${o.b} = ${o.texte || "?"}.`;
  }
  // Lot « la 6e complète » : les arrondis (« Où va la virgule ? », planche
  // 3, n° 6) — chaque nombre et, dessous, son arrondi (une flèche) ; leur
  // produit ; les trois cases, la bonne en vert quand `bonne` est donnée.
  function arrondis(o) {
    const ecrit = x => nombre(x);
    const encre = FRACTIONS.encre;
    const xa = 50;
    const xb = 150;
    const id = `dc-ar-${(compteurTableaux += 1)}`;
    let s = `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path d="M0 0L10 5L0 10z" fill="${encre}"/></marker></defs>`;
    const texte = (x, y, t, taille = 22, poids = 800, couleur = encre) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${taille}" font-weight="${poids}" fill="${couleur}">${t}</text>`;
    s += texte(xa, 26, ecrit(o.a)) + texte(100, 26, "×") + texte(xb, 26, ecrit(o.b));
    s += `<line x1="${xa}" y1="34" x2="${xa}" y2="56" stroke="${encre}" stroke-width="2.4" marker-end="url(#${id})"/>`;
    s += `<line x1="${xb}" y1="34" x2="${xb}" y2="56" stroke="${encre}" stroke-width="2.4" marker-end="url(#${id})"/>`;
    // J'écris (`montre`, 0 à 3) : les arrondis s'écrivent un à un, en vert,
    // à mesure que l'élève les trouve ; « ? » en bleu avant.
    const jecris = Number.isInteger(o.montre);
    const morceau = (x, y, valeur, rang, avant = "") => (!jecris ? texte(x, y, `${avant}${ecrit(valeur)}`)
      : o.montre >= rang ? texte(x, y, `${avant}${ecrit(valeur)}`, 22, 800, FRACTIONS.trouve)
        : texte(x, y, `${avant}?`, 22, 800, "#0755b8"));
    s += morceau(xa, 84, o.ra, 1) + texte(100, 84, "×") + morceau(xb, 84, o.rb, 2) + morceau(212, 84, o.e, 3, "= ");
    const choix = Array.isArray(o.choix) && !o.sansChoix ? o.choix : [];
    choix.forEach((v, i) => {
      const x = 268 + i * 74;
      const bonne = o.bonne !== null && o.bonne !== undefined && Math.abs(v - o.bonne) < 1e-9;
      s += `<rect x="${x}" y="58" width="66" height="38" rx="9" fill="${bonne ? "#e6f3ec" : "#fff"}" stroke="${bonne ? FRACTIONS.trouve : "#9fb0bf"}" stroke-width="${bonne ? 3 : 1.6}"/>`;
      s += texte(x + 33, 84, ecrit(v), 18, 800, bonne ? FRACTIONS.trouve : encre);
    });
    // (Sans les trois cases — J'écris, où l'élève choisit sous le dessin —,
    // le dessin s'arrête après le produit.)
    const W = o.sansChoix ? 256 : 268 + 3 * 74;
    // (J'écris : les trois réponses se lisent dès la première étape, sous le
    // dessin — on sait pourquoi on arrondit ; à la dernière, ce sont les
    // boutons.)
    const aVenir = jecris && o.sansChoix && Array.isArray(o.choix);
    if (aVenir && o.montre < 3) {
      s += texte(W / 2, 124, "À la fin, je choisis :", 15, 700, REL.gris);
      o.choix.forEach((v, i) => {
        const x = 21 + i * 74;
        s += `<rect x="${x}" y="134" width="66" height="32" rx="8" fill="#fff" stroke="#9fb0bf" stroke-width="1.6"/>`;
        s += texte(x + 33, 156, ecrit(v), 17, 800, encre);
      });
    }
    return `<svg class="dc-arrondis" viewBox="0 0 ${W} ${aVenir || o.gardePlace ? 172 : 104}" role="img" aria-label="${decrireArrondis(o)}">${s}</svg>`;
  }
  function decrireArrondis(o) {
    const vu = rang => !Number.isInteger(o.montre) || o.montre >= rang;
    const lu = (valeur, rang) => (vu(rang) ? nombre(valeur) : "à trouver");
    const choix = (o.sansChoix ? [] : o.choix || []).map(nombre).join(", ");
    return `${nombre(o.a)} est proche de ${lu(o.ra, 1)}, ${nombre(o.b)} est proche de ${lu(o.rb, 2)} : produit des arrondis, ${lu(o.e, 3)}.${choix ? ` Les trois réponses : ${choix}.` : ""}${o.bonne !== null && o.bonne !== undefined && !o.sansChoix ? ` La bonne : ${nombre(o.bonne)}.` : ""}`;
  }


  // ------------------------------------------- lot 5e-A2 : les relatifs
  //
  // Les aides des six étoiles « Relatifs : + et − » (dessins de la nuit du
  // 27/11, carte v2 du collège, décisions 5 et 11, validées) :
  //  - la droite graduée, zéro au milieu (R1-1, R2-2, R4-2) : les sauts
  //    au-dessus, le passage par 0 quand on le traverse ;
  //  - les jetons +1 (vert) et −1 (rouge), le signe écrit dedans — lisibles
  //    en noir et blanc ; une paire (un + sur un −) fait 0 (R2-1, R3-1) ;
  //  - les positifs et les négatifs rangés à part (R4-1).
  // `masque` : la réponse est à trouver (« ? ») ; `etape` : J'écris, ce qui
  // est déjà trouvé (0 : rien ; 1 : la première ligne).
  // (Le vert des jetons +1 et des positifs n'est pas celui du « trouvé » :
  // dans les dessins, le vert #147447 veut dire « l'élève l'a trouvé ».)
  const REL = Object.freeze({largeur: 480, encre: "#143451", bleu: "#0755b8", vert: "#1e7a46", rouge: "#c62828",
    vertClair: "#e3f3ea", rougeClair: "#fbe5e5", gris: "#5b7286", trouve: "#147447"});
  // Un nombre avec son signe (« −5 », « 1,5 ») ; nombre() n'écrit pas le
  // signe.
  const relatif = v => `${v < 0 ? "−" : ""}${nombre(Math.abs(v))}`;
  // Après « × » ou « ÷ », un nombre négatif a ses parenthèses
  // (« −2 × (−6) », Gwenaël, 23/12/2026).
  const relatifApres = (v, i) => (i && v < 0 ? `(${relatif(v)})` : relatif(v));
  const largeRelatif = (v, i) => Math.max(52, relatif(v).length * 15 + 22) + (i && v < 0 ? 16 : 0);
  const sautTexte = v => `${v < 0 ? "−" : "+"} ${nombre(Math.abs(v))}`;
  let compteurRelatifs = 0;

  // Le pas des graduations : 1, 0,5, 0,25 ou 0,1, le plus grand qui tombe
  // juste sur tous les nombres du dessin.
  function pasRelatifs(valeurs) {
    return [1, 0.5, 0.25, 0.1].find(p => valeurs.every(v => Math.abs(v / p - Math.round(v / p)) < 1e-6)) || 0.1;
  }
  // UN DESSIN PAS À PAS (« On fait ensemble », 25/12/2026) : `film`, le pas
  // montré ; un morceau qui porte un `pas` plus loin n'est pas encore là, celui
  // du pas montré arrive (une flèche se trace). Rien ne change de place. Sans
  // `film`, le dessin est entier, comme avant ; `fige` : rien ne bouge.
  const plusTard = (o, pas) => Number.isInteger(o.film) && pas !== undefined && pas > o.film;
  const arrive = (o, pas) => Number.isInteger(o.film) && pas === o.film && !o.fige && pas > 0;
  const auPas = (o, pas, dessin, classe = "dc-vient") => (plusTard(o, pas) ? "" : arrive(o, pas) ? `<g class="${classe}">${dessin}</g>` : dessin);
  const seTrace = (o, pas) => (arrive(o, pas) ? ' class="dc-fl-trace" pathLength="1"' : "");
  function droiteRelatifs(o) {
    const W = REL.largeur;
    const cache = Boolean(o.masque);
    const fini = !cache || Boolean(o.fini);
    const etape = fini ? 9 : (o.etape || 0);
    compteurRelatifs += 1;
    const id = `dc-rel-${compteurRelatifs}`;
    // Les nombres du dessin.
    const sauts = (o.sauts || []).map(([a, b]) => [a, b]);
    const valeurs = o.oppose ? [o.n, -o.n, 0] : [0, ...sauts.flat()];
    const pas = pasRelatifs(valeurs);
    let min = Math.min(...valeurs);
    let max = Math.max(...valeurs);
    const marge = Math.max(pas, Math.ceil((max - min) * 0.08 / pas) * pas);
    min = Math.floor((min - marge) / pas) * pas;
    max = Math.ceil((max + marge) / pas) * pas;
    if (max - min < 6 * pas) { min -= 2 * pas; max += 2 * pas; }
    const gauche = 24;
    const droite = W - 30;
    const X = v => gauche + (v - min) / (max - min) * (droite - gauche);
    const y = 112;
    const H = o.trouSaut ? 210 : 186; // (186 : la pastille sous l’axe, bord compris, tient entière)
    // Le nombre à trouver (pas d'étiquette sur l'axe à sa place tant qu'il
    // est caché).
    const cherche = o.oppose ? -o.n : o.trouDepart ? o.depart : o.trouSaut ? null : o.arrivee;
    const chercheCache = cache && !fini && cherche !== null && cherche !== undefined && (o.trouDepart || o.oppose || !o.trouSaut);
    let s = `<svg class="dc-relatifs dc-droite-relatifs" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireDroiteRelatifs(o)}">`
      + `<defs><marker id="${id}-b" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto"><path d="M0 0L10 5L0 10z" fill="${REL.bleu}"/></marker>`
      + `<marker id="${id}-n" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="13" markerHeight="13" orient="auto"><path d="M0 0L10 5L0 10z" fill="${REL.encre}"/></marker></defs>`;
    s += `<line x1="${gauche - 14}" y1="${y}" x2="${droite + 18}" y2="${y}" stroke="${REL.encre}" stroke-width="2.5" marker-end="url(#${id}-n)"/>`;
    // Les graduations : un trait par pas ; les entiers plus longs, écrits
    // (un sur deux quand ils sont serrés) ; 0 en gras.
    const n = Math.round((max - min) / pas);
    const entiers = Math.round(max) - Math.round(min);
    const sautEntiers = entiers > 16 ? 2 : 1;
    for (let i = 0; i <= n; i += 1) {
      const v = Math.round((min + i * pas) * 1e6) / 1e6;
      const entier = Math.abs(v - Math.round(v)) < 1e-9;
      s += `<line x1="${X(v)}" y1="${y - (entier ? 8 : 4)}" x2="${X(v)}" y2="${y + (entier ? 8 : 4)}" stroke="${REL.encre}" stroke-width="${v === 0 ? 3.2 : entier ? 1.8 : 1.2}"/>`;
      const ecrit = entier && (v === 0 || Math.round(v) % sautEntiers === 0);
      const estCherche = chercheCache && Math.abs(v - cherche) < 1e-9;
      if (ecrit && !estCherche) s += `<text x="${X(v)}" y="${y + 30}" text-anchor="middle" font-size="${v === 0 ? 18 : 16}" font-weight="${v === 0 ? 900 : 700}" fill="${REL.encre}">${relatif(v)}</text>`;
    }
    // Un point marqué, avec son nombre dans une pastille sous l'axe quand il
    // n'est pas écrit sur l'axe (un décimal), ou « ? » quand on le cherche.
    const point = (v, {cherche: c = false, trouve = false} = {}) => {
      // (Lot « bandes et croix » : une petite croix, comme la droite des
      // carrés — un rond cachait la graduation.)
      const xv = X(v);
      let t = `<path class="dc-croix" d="M${xv - 7} ${y - 7} L${xv + 7} ${y + 7} M${xv - 7} ${y + 7} L${xv + 7} ${y - 7}" fill="none" stroke="${trouve ? REL.trouve : REL.bleu}" stroke-width="3.4" stroke-linecap="round"/>`;
      const entier = Math.abs(v - Math.round(v)) < 1e-9;
      const surAxe = entier && (v === 0 || Math.round(v) % sautEntiers === 0);
      if (c) t += o.remplir ? miroirSvg(pastille(X(v), y + 52, "?", "cherche", 18), "seul") : pastille(X(v), y + 52, "?", "cherche", 18);
      else if (!surAxe) t += pastille(X(v), y + 52, relatif(v), trouve ? "trouve" : "", 16);
      return t;
    };
    // Les sauts : un arc au-dessus, son étiquette (« − 4 », « + ? »).
    const arc = (a, b, texte, etat = "", dessus = 0, rang = undefined) => {
      if (plusTard(o, rang)) return "";
      const xa = X(a);
      const xb = X(b);
      const m = (xa + xb) / 2;
      const h = Math.min(52, 20 + Math.abs(xb - xa) * 0.22) + dessus;
      const retour = b < a;
      const x2 = retour ? xb + 5 : xb - 5;
      if (arrive(o, rang)) {
        const d = `d="M${xa} ${y - 10} Q${m} ${y - 10 - 2 * h} ${x2} ${y - 10}" fill="none"`;
        return `<path class="dc-fl-trace" pathLength="1" ${d} stroke="${REL.bleu}" stroke-width="4"/><path class="dc-fl-bout" ${d} stroke="none" marker-end="url(#${id}-b)"/>`
          + (texte === null ? "" : `<g class="dc-fl-bout">${pastille(m, y - 10 - h - 4, texte, etat, 17)}</g>`);
      }
      return `<path d="M${xa} ${y - 10} Q${m} ${y - 10 - 2 * h} ${x2} ${y - 10}" fill="none" stroke="${REL.bleu}" stroke-width="3"${retour ? ' stroke-dasharray="7 4"' : ""} marker-end="url(#${id}-b)"/>`
        + (texte === null ? "" : pastille(m, y - 10 - h - 4, texte, etat, 17));
    };
    if (o.oppose) {
      // L'opposé : deux arcs depuis 0, de même longueur, de chaque côté.
      s += arc(0, o.n, `${nombre(Math.abs(o.n))} pas`, "", 0, 1) + arc(0, -o.n, `${nombre(Math.abs(o.n))} pas`, "", 0, 2);
      s += point(o.n) + auPas(o, 2, point(-o.n, {cherche: chercheCache, trouve: cache && !chercheCache}), "dc-fl-bout");
      return s + "</svg>";
    }
    if (o.trouDepart) {
      // « □ − 7 = −12 » : on part d'un nombre caché, on arrive au nombre donné.
      const [[a, b]] = sauts;
      s += arc(a, b, (o.etiquettes || [sautTexte(b - a)])[0], "", 0, 1);
      s += point(b) + auPas(o, 2, point(a, {cherche: chercheCache, trouve: cache && !chercheCache}));
      return s + "</svg>";
    }
    if (o.trouSaut) {
      // « −3 + □ = 5 » : les deux points sont donnés ; les sauts à trouver
      // (étape 0 : « ? » ; étape 1 : leurs longueurs ; la fin : le saut
      // entier, sous l'axe).
      sauts.forEach(([a, b], k) => { s += arc(a, b, etape >= 1 ? sautTexte(b - a) : `${b > a ? "+" : "−"} ?`, cache && !o.aide && etape >= 1 ? "trouve" : "", 0, k + 1); });
      s += point(o.depart) + point(o.arrivee);
      // (Le saut entier, sous l'axe, entre les deux points : au-dessus, il
      // cachait les étiquettes des sauts.)
      // (Lot 5e-D : « 5 − □ = 8 » — le saut est + 3, mais □ est −3 :
      // « − □ = + 3 » dès que le saut est trouvé, puis « donc □ = −3 ».)
      if (o.retire) {
        if (fini || etape >= 1) {
          const texte = `− □ = ${sautTexte(o.arrivee - o.depart)}${fini ? `, donc □ = ${relatif(o.total)}` : ""}`;
          const w = Math.max(40, texte.length * 17 * 0.6 + 18);
          const xm = Math.min(Math.max((X(o.depart) + X(o.arrivee)) / 2, w / 2 + 6), W - w / 2 - 6);
          s += auPas(o, sauts.length + 1, pastille(xm, y + 74, texte, fini && cache ? "trouve" : "", 17));
        }
        return s + "</svg>";
      }
      if (fini) s += auPas(o, sauts.length + 1, pastille((X(o.depart) + X(o.arrivee)) / 2, y + 74, `en tout : ${sautTexte(o.total)}`, cache ? "trouve" : "", 17));
      return s + "</svg>";
    }
    // Une somme : le départ, (0), l'arrivée.
    // (Lot « aides concrètes » : un aller et un retour, « −3 + 7 − 5 », dont
    // les étiquettes se touchent : le plus long saut passe plus haut.)
    const milieux = sauts.map(([a, b]) => (X(a) + X(b)) / 2);
    const long = sauts.map(([a, b]) => Math.abs(b - a));
    const hautDe = sauts.length === 2 && Math.abs(milieux[0] - milieux[1]) < 64 ? (long[0] >= long[1] ? 0 : 1) : -1;
    sauts.forEach(([a, b], k) => {
      const vu = !cache || k === 0 || etape >= 1;
      // (`dernierSaut: "cache"` : de 0 à l'arrivée, le saut est la réponse.)
      if (o.dernierSaut === "cache" && cache && !fini && k > 0) { s += arc(a, b, null, "", k === hautDe ? 26 : 0); return; }
      s += arc(a, b, vu ? sautTexte(b - a) : `${b > a ? "+" : "−"} ?`, cache && !o.aide && k > 0 && etape >= 1 ? "trouve" : "", k === hautDe ? 26 : 0, k + 1);
    });
    s += point(o.depart) + auPas(o, sauts.length, point(o.arrivee, {cherche: chercheCache, trouve: cache && !chercheCache}), "dc-fl-bout");
    return s + "</svg>";
  }
  function decrireDroiteRelatifs(o) {
    const cache = Boolean(o.masque);
    if (o.oppose) return `Droite graduée, zéro au milieu : ${relatif(o.n)} et ${cache ? "un nombre à trouver" : relatif(-o.n)}, à ${nombre(Math.abs(o.n))} pas de 0, de chaque côté.`;
    const morceaux = (o.sauts || []).map(([a, b], k) => (k > 0 && o.dernierSaut === "cache" && cache && !o.fini ? "encore un saut" : `${sautTexte(b - a)}`)).join(", puis ");
    if (o.trouDepart) return `Droite graduée, zéro au milieu : on part d’un nombre ${cache ? "à trouver" : relatif(o.depart)}, ${morceaux}, et on arrive à ${relatif(o.arrivee)}.`;
    if (o.trouSaut && o.retire) return `Droite graduée, zéro au milieu : de ${relatif(o.depart)} à ${relatif(o.arrivee)}${cache ? " : de combien on avance ? Soustraire le nombre cherché, c’est avancer d’autant." : ` : ${morceaux} ; soustraire ${relatif(o.total)}, c’est avancer de ${nombre(Math.abs(o.total))}`}.`;
    if (o.trouSaut) return `Droite graduée, zéro au milieu : de ${relatif(o.depart)} à ${relatif(o.arrivee)}${cache ? " : de combien on avance ?" : ` : ${morceaux}`}.`;
    return `Droite graduée, zéro au milieu : on part de ${relatif(o.depart)}, ${morceaux} : on arrive à ${cache ? "un nombre à trouver" : relatif(o.arrivee)}.`;
  }

  // Les jetons. Une somme « a + b » : la rangée du haut, les jetons de a ;
  // celle du bas, ceux de b ; une colonne + sur − est une paire (0), dans
  // des pointillés. Une soustraction « a − b » : les jetons de a ; s'il en
  // manque pour retirer b, des paires ajoutées (0) ; les jetons retirés
  // sont barrés.
  function jetonRelatif(x, y, plus, {barre = false, r = 13} = {}) {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${plus ? REL.vertClair : REL.rougeClair}" stroke="${plus ? REL.vert : REL.rouge}" stroke-width="2.4"${barre ? ' opacity=".5"' : ""}/>`
      + `<text x="${x}" y="${y + 6.5}" text-anchor="middle" font-size="20" font-weight="900" fill="${plus ? REL.vert : REL.rouge}"${barre ? ' opacity=".6"' : ""}>${plus ? "+" : "−"}</text>`
      + (barre ? `<path d="M${x - 12} ${y + 12}L${x + 12} ${y - 12}" stroke="${REL.encre}" stroke-width="2.6"/>` : "");
  }
  const pairesVuesDe = o => (o.geste === "paires" ? Math.min(o.paires, (o.touches || []).length) : o.paires);
  // (Lot « aides concrètes », 23/12/2026, demande de Gwenaël pour « −3 + 7 −
  // 5 » : les jetons de chaque nombre, dans l'ordre du calcul ; ils se
  // regroupent ensuite, les + en haut, les − en bas.)
  function jetonsEnOrdre(o) {
    const W = REL.largeur;
    const parRangee = 4;
    const paquets = o.regroupe.map(v => ({v, n: Math.abs(v), col: Math.min(parRangee, Math.abs(v))}));
    const total = paquets.reduce((a, p) => a + p.col, 0);
    const pas = Math.min(32, (W - 20 - 2 * 26) / total);
    const large = total * pas + 2 * 26;
    let x = (W - large) / 2;
    let s = `<svg class="dc-relatifs dc-jetons-relatifs" viewBox="0 0 ${W} 178" role="img" aria-label="Jetons, dans l’ordre du calcul : ${o.regroupe.map(relatif).join(", puis ")}. Les positifs ensemble, les négatifs ensemble : combien ? À trouver.">`;
    paquets.forEach(p => {
      const w = p.col * pas;
      s += `<rect x="${(x - 3).toFixed(1)}" y="8" width="${(w + 6).toFixed(1)}" height="${3 * 34 + 8}" rx="12" fill="none" stroke="#9fb6c6" stroke-width="1.8"/>`;
      for (let i = 0; i < p.n; i += 1) s += jetonRelatif(x + pas / 2 + (i % parRangee) * pas, 29 + Math.floor(i / parRangee) * 34, p.v > 0, {r: Math.min(14, pas * .43)});
      s += `<text x="${(x + w / 2).toFixed(1)}" y="144" text-anchor="middle" font-size="21" font-weight="900" fill="${p.v > 0 ? REL.vert : REL.rouge}">${p.v > 0 ? "+" : "−"} ${p.n}</text>`;
      x += w + 26;
    });
    return s + "</svg>";
  }
  function jetonsRelatifs(o) {
    if (o.regroupe && o.masque && !o.fini) return jetonsEnOrdre(o);
    const W = REL.largeur;
    const cache = Boolean(o.masque);
    const fini = !cache || Boolean(o.fini);
    // Les colonnes : en haut les +, en bas les − (une paire = une colonne
    // pleine).
    let colonnes = [];
    let legende;
    if (o.soustraire) {
      const depart = Math.abs(o.depart);
      const plusDepart = o.depart > 0;
      // Les jetons de départ.
      for (let i = 0; i < depart; i += 1) colonnes.push({haut: plusDepart ? {} : null, bas: plusDepart ? null : {}});
      // Les paires ajoutées.
      // (Lot « gestes et questions », planche 4 validée le 17/12 : au geste
      // « paires », seulement celles que l'élève a déjà ajoutées — une par
      // toucher du bouton.)
      const pairesVues = o.geste === "paires" ? Math.min(o.paires, (o.touches || []).length) : o.paires;
      for (let i = 0; i < pairesVues; i += 1) colonnes.push({haut: {}, bas: {}, paire: true});
      // Les jetons retirés : du signe de b, les premiers trouvés (d'abord
      // dans les paires ajoutées).
      const plusRetire = o.retire > 0;
      const ligneRetire = plusRetire ? "haut" : "bas";
      colonnes.forEach((c, i) => { if (c[ligneRetire]) c[ligneRetire].id = `${ligneRetire[0]}${i}`; });
      if (o.geste === "paires") {
        // (Rien n'est encore barré.)
      } else if (o.geste === "retirer" || Array.isArray(o.retires)) {
        // (Au geste « retirer » : les jetons que l'élève a touchés ; ensuite,
        // les mêmes, gardés — `retires`.)
        const choisis = o.geste === "retirer" ? (o.touches || []) : o.retires;
        colonnes.forEach(c => { if (c[ligneRetire] && choisis.includes(c[ligneRetire].id)) c[ligneRetire].barre = true; });
        if (o.geste === "retirer") colonnes.forEach(c => { if (c[ligneRetire] && !c[ligneRetire].barre) c[ligneRetire].cible = true; });
      } else {
        let aRetirer = Math.abs(o.retire);
        [...colonnes].reverse().forEach(c => {
          if (aRetirer > 0 && c[ligneRetire]) { c[ligneRetire].barre = true; aRetirer -= 1; }
        });
      }
      // (Masqué, au début de J'écris : sans leur nombre — c'est ce qu'on
      // ajoute, la première ligne le fait trouver.)
      legende = o.geste === "paires" ? (pairesVues ? `${pairesVues} ${pairesVues > 1 ? "paires ajoutées" : "paire ajoutée"} (= 0)` : "")
        : !o.paires ? "" : cache && !fini && !o.aide && !(o.etape >= 1) ? "des paires ajoutées (= 0)" : `${o.paires} ${o.paires > 1 ? "paires ajoutées" : "paire ajoutée"} (= 0)`;
    } else {
      if (Math.sign(o.a) === Math.sign(o.b)) {
        // Deux nombres du même signe : une rangée chacun, rien ne s'annule.
        const k = Math.max(Math.abs(o.a), Math.abs(o.b));
        for (let i = 0; i < k; i += 1) colonnes.push({haut: i < Math.abs(o.a) ? {signe: o.a > 0} : null, bas: i < Math.abs(o.b) ? {signe: o.b > 0} : null, seul: true});
        legende = "";
      } else {
        const plus = [o.a, o.b].filter(v => v > 0).reduce((s, v) => s + v, 0);
        const moins = [o.a, o.b].filter(v => v < 0).reduce((s, v) => s - v, 0);
        const k = Math.max(plus, moins);
        for (let i = 0; i < k; i += 1) colonnes.push({haut: i < plus ? {} : null, bas: i < moins ? {} : null, paire: i < Math.min(plus, moins)});
        legende = Math.min(plus, moins) ? `${Math.min(plus, moins)} ${Math.min(plus, moins) > 1 ? "paires" : "paire"} : 0` : "";
      }
    }
    // (Au geste « paires » : la place de toutes les paires est prise dès le
    // début, pour que les jetons ne bougent pas à chaque paire ajoutée.)
    const place = o.geste === "paires" ? colonnes.length + o.paires - pairesVuesDe(o) : colonnes.length;
    const dx = Math.min(38, (W - 40) / Math.max(place, 1));
    const r = Math.min(15, dx * 0.42);
    const x0 = (W - dx * (place - 1)) / 2;
    const yh = 30;
    const yb = 72;
    const H = o.geste === "paires" ? 196 : 178;
    // (« On te montre » qui bouge : `film`, ce qui est déjà là à cette étape,
    // à sa place du dessin fini. "depart", les jetons du début ; "demande",
    // ceux à retirer, en tirets quand il en manque ; "ajoute" ; "paires" ;
    // "retire" ; sans `film`, le dessin fini.)
    const film = o.film || "";
    if (film === "depart" || film === "demande" || film === "ajoute") legende = "";
    let s = `<svg class="dc-relatifs dc-jetons-relatifs${o.geste ? " dc-geste" : ""}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireJetonsRelatifs(o)}">`;
    // Les paires, entourées de pointillés.
    let debut = -1;
    colonnes.forEach((c, i) => {
      const paire = !c.seul && (c.paire || (c.haut && c.bas)) && !["depart", "demande", "ajoute"].includes(film);
      if (paire && debut < 0) debut = i;
      if ((!paire || i === colonnes.length - 1) && debut >= 0) {
        const fin = paire ? i : i - 1;
        s += `<rect x="${x0 + debut * dx - dx / 2 + 2}" y="${yh - r - 7}" width="${(fin - debut + 1) * dx - 4}" height="${yb - yh + 2 * r + 14}" rx="12" fill="none" stroke="${REL.gris}" stroke-width="1.8" stroke-dasharray="5 4"/>`;
        debut = -1;
      }
    });
    // (Lot « gestes et questions » : un jeton à toucher porte `data-geste`,
    // avec un halo bleu en tirets ; une zone de toucher plus large que lui.)
    // (Pour « On te montre » : le jeton nommé, la croix à part.)
    const jetonDuFilm = (x, y, j, plus, c, nom) => {
      const venu = o.soustraire ? !c.paire : c.seul ? nom[0] === "h" : plus === (o.a > 0);
      if (!venu && film === "depart") return "";
      const demande = film === "demande" && j.barre;
      if (!venu && film === "demande") return demande ? `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${plus ? REL.vert : REL.rouge}" stroke-width="2.4" stroke-dasharray="4 4"/>` : "";
      const croix = j.barre && !["depart", "demande", "paires"].includes(film);
      const [rond, trait] = [jetonRelatif(x, y, plus, {barre: croix, r}), croix ? jetonRelatif(x, y, plus, {barre: true, r}).match(/<path[^>]*>/)[0] : ""];
      return `<g data-piece="${nom}">${rond.replace(trait, "")}</g>${trait}`
        + (demande ? `<circle cx="${x}" cy="${y}" r="${r + 4}" fill="none" stroke="#165bc1" stroke-width="2.5"/>` : "");
    };
    const jeton = (x, y, j, plus, c, nom) => {
      if (o.film !== undefined) return jetonDuFilm(x, y, j, plus, c, nom);
      if (!j.cible) return jetonRelatif(x, y, plus, {barre: j.barre, r});
      return `<g class="dc-geste-cible" data-geste="${j.id}"><circle cx="${x}" cy="${y}" r="${r + 9}" fill="#fff" fill-opacity="0"/>`
        + `<circle cx="${x}" cy="${y}" r="${r + 5}" fill="none" stroke="#165bc1" stroke-width="2.5" stroke-dasharray="4 3"/>${jetonRelatif(x, y, plus, {r})}</g>`;
    };
    colonnes.forEach((c, i) => {
      const x = x0 + i * dx;
      if (c.haut) s += jeton(x, yh, c.haut, c.seul ? c.haut.signe : true, c, `h${i}`);
      if (c.bas) s += jeton(x, yb, c.bas, c.seul ? c.bas.signe : false, c, `b${i}`);
    });
    if (legende) s += `<text x="${W / 2}" y="${yb + r + 28}" text-anchor="middle" font-size="16" font-weight="800" fill="${REL.gris}">${legende}</text>`;
    // Le geste « paires » : le bouton « Ajouter une paire + − », pas de
    // « il reste » (rien n'est encore retiré).
    if (o.geste === "paires") {
      const n = (o.touches || []).length;
      const bw = 270;
      const by = 136;
      return s + `<g class="dc-geste-cible dc-geste-bouton" data-geste="p${n}" role="button" aria-label="Ajouter une paire">`
        + `<rect x="${(W - bw) / 2}" y="${by}" width="${bw}" height="48" rx="12" fill="#fff" stroke="#0755b8" stroke-width="2.5"/>`
        + `<text x="${W / 2 - 26}" y="${by + 31}" text-anchor="middle" font-size="19" font-weight="800" fill="#0755b8">Ajouter une paire</text>`
        + jetonRelatif(W / 2 + 88, by + 24, true, {r: 11}) + jetonRelatif(W / 2 + 114, by + 24, false, {r: 11}) + "</g></svg>";
    }
    if (o.geste === "retirer" || o.sansReste || film) return s + "</svg>";
    // Ce qui reste.
    const reste = o.reste;
    const tous = !o.soustraire && Math.sign(o.a) === Math.sign(o.b);
    const mot = tous ? "en tout" : "il reste";
    const texte = fini ? (reste ? `${mot} ${nombre(Math.abs(reste))} ${Math.abs(reste) > 1 ? "jetons" : "jeton"} ${reste > 0 ? "+" : "−"} : ${relatif(reste)}` : "il ne reste rien : 0") : `${mot} : ${o.remplir ? '<tspan class="dc-miroir" data-case="seul" data-vide="?">?</tspan>' : "?"}`;
    s += pastille(W / 2, 156, texte, !cache ? "" : fini ? "trouve" : "cherche", 19);
    return s + "</svg>";
  }
  function decrireJetonsRelatifs(o) {
    const fin = o.masque ? "Combien en reste-t-il ? À trouver." : `Il reste : ${relatif(o.reste)}.`;
    if (o.soustraire) return `Jetons : au départ ${nombre(Math.abs(o.depart))} jetons ${o.depart > 0 ? "+" : "−"}. On retire ${nombre(Math.abs(o.retire))} jetons ${o.retire > 0 ? "+" : "−"}${o.paires ? `, après avoir ajouté ${o.paires} paires d’un jeton + et d’un jeton − (elles valent 0)` : ""}. ${fin}`;
    return `Jetons : ${relatif(o.a)} et ${relatif(o.b)}. Un jeton + et un jeton − font 0. ${fin}`;
  }

  // Les positifs et les négatifs rangés (R4-1) : deux boîtes, puis le
  // calcul qui reste.
  function relatifsRanges(o) {
    const W = REL.largeur;
    const cache = Boolean(o.masque);
    const fini = !cache || Boolean(o.fini);
    const etape = fini ? 9 : (o.etape || 0);
    // La boîte qui a deux nombres se calcule d'abord (étape 1).
    const deuxPlus = o.plus.length > 1;
    const vuPlus = !cache || !deuxPlus || etape >= 1;
    const vuMoins = !cache || deuxPlus || etape >= 1;
    const H = o.ecrit ? 206 : 178;
    let y = 30;
    let s = `<svg class="dc-relatifs dc-ranges" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireRanges(o)}">`;
    s += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="22" font-weight="900" fill="${REL.encre}">${o.texte}</text>`;
    if (o.ecrit) {
      y += 30;
      s += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="19" font-weight="800" fill="${REL.gris}">= ${o.ecrit}</text>`;
    }
    const yb = y + 18;
    const boite = (x, titre, valeurs, somme, vu, plus) => {
      const [fond, bord] = plus ? [REL.vertClair, REL.vert] : [REL.rougeClair, REL.rouge];
      const detail = valeurs.length > 1 ? `${valeurs.map((v, i) => (i === 0 ? relatif(v) : `${v < 0 ? "−" : "+"} ${nombre(Math.abs(v))}`)).join(" ")} = ${vu ? relatif(somme) : "?"}` : relatif(somme);
      const lb = (W - 3 * 20) / 2;
      return `<rect x="${x}" y="${yb}" width="${lb}" height="74" rx="12" fill="${fond}" stroke="${bord}" stroke-width="2.4"/>`
        + `<text x="${x + lb / 2}" y="${yb + 26}" text-anchor="middle" font-size="16" font-weight="800" fill="${bord}">${titre}</text>`
        + `<text x="${x + lb / 2}" y="${yb + 56}" text-anchor="middle" font-size="21" font-weight="900" fill="${bord}">${detail}</text>`;
    };
    s += boite(20, "les positifs", o.plus, o.sp, vuPlus, true) + boite(W / 2 + 10, "les négatifs", o.moins, o.sm, vuMoins, false);
    const fin = `${vuPlus ? relatif(o.sp) : "?"} − ${vuMoins ? nombre(Math.abs(o.sm)) : "?"} = ${fini ? relatif(exact(o.sp + o.sm)) : "?"}`;
    // (Tant qu'une boîte est à calculer, la ligne du bas attend : « 9 − ? = ? »
    // mettait trois « ? » de deux nombres différents.)
    if (vuPlus && vuMoins) s += pastille(W / 2, yb + 104, fin, !cache ? "" : fini ? "trouve" : "cherche", 20);
    return s + "</svg>";
  }
  const exact = x => Math.round(x * 1e6) / 1e6;
  function decrireRanges(o) {
    const cache = Boolean(o.masque);
    const vu = !cache || Boolean(o.fini) || (o.etape || 0) >= 1;
    const [plus, moins] = [vu || o.plus.length < 2 ? relatif(o.sp) : "à trouver", vu || o.plus.length > 1 ? relatif(o.sm) : "à trouver"];
    return `${o.texte}${o.ecrit ? `, c’est ${o.ecrit}` : ""}. Les positifs : ${plus}. Les négatifs : ${moins}. ${cache ? "Le résultat est à trouver." : `Le résultat : ${relatif(exact(o.sp + o.sm))}.`}`;
  }

  // ------------------------------------- lot 4e-A1 : les relatifs × et ÷
  //
  // « Le signe, puis la distance à zéro » (le cours de Gwenaël, livret
  // 4e-REL-06 et 4e-REL-07) : les facteurs posés côte à côte, les négatifs
  // entourés de rouge et numérotés ①②③ ; dessous, le signe (pair :
  // positif ; impair : négatif), puis le produit des distances à zéro, puis
  // le résultat. Un quotient, un facteur manquant : la même multiplication,
  // une case « ? » à la place du facteur cherché, le produit au bout. Avec
  // un seul facteur négatif et de petits nombres (3 × (−5)) : les paquets de
  // jetons −1, comme dans le cours.
  //   o : {facteurs [valeurs, null pour la case], produit (un trou),
  //        negatifs, distance (« 7 × 4 »), grandeur, cherche, paquets
  //        {nombre, taille}, masque, etape (J'écris : 1, la distance est
  //        trouvée), fini}
  // Rien de vert au début ; ce qui est trouvé passe au vert ; révélé : tout
  // écrit, sans vert.
  const CERCLES = ["①", "②", "③", "④", "⑤"];
  function facteursRelatifs(o) {
    const W = REL.largeur;
    const cache = Boolean(o.masque);
    const fini = !cache || Boolean(o.fini);
    const etape = fini ? 9 : (o.etape || 0);
    const distanceVue = !cache || etape >= 1;
    const etat = vu => (!cache ? "" : vu ? "trouve" : "cherche");
    if (o.paquets) return paquetsRelatifs(o, {cache, fini, etape, distanceVue, etat});
    const trou = o.produit !== undefined && o.produit !== null;
    if (!trou) return produitRelatifs(o, {cache, fini, etape});
    return divisionRelatifs(o, {cache, fini, etape});
  }
  // Lot « quatre aides guidées » (23/12/2026, planche v3 relue par
  // Gwenaël) : un produit — les facteurs ; les négatifs en rouge, comptés ;
  // « 1 facteur négatif : impair, le produit est négatif » ; puis le signe
  // écrit dans le calcul, « = −(7 × 2 × 4) », et le résultat. (Avant : deux
  // cases, « distance à zéro » et « résultat ».) « Avec le dessin » se joue
  // en étapes, `signes` : 0, l'élève touche les négatifs (`touches`) ; 1, il
  // les compte, SANS numéro dessous (il donnerait la réponse) ; 2, le signe
  // est écrit ; 3, tout. Dans les deux premières, la place du bas reste
  // vide : rien ne bouge.
  function produitRelatifs(o, {cache, fini, etape}) {
    const W = REL.largeur;
    const guide = Number.isInteger(o.signes) ? o.signes : null;
    const touches = o.touches || [];
    const large = largeRelatif;
    const total = o.facteurs.reduce((t, v, i) => t + large(v, i), 30 * (o.facteurs.length - 1));
    const y = 16;
    const h = 46;
    let x = (W - total) / 2;
    let rang = 0;
    let s = "";
    o.facteurs.forEach((v, i) => {
      if (i) {
        s += `<text x="${x + 15}" y="${y + 31}" text-anchor="middle" font-size="24" font-weight="400" fill="${REL.encre}">×</text>`;
        x += 30;
      }
      const w = large(v, i);
      const rouge = v < 0 && (guide !== 0 || touches.includes(`f${i}`));
      const cible = guide === 0 ? ` class="dc-geste-cible" ${v < 0 ? "data-geste" : "data-geste-faux"}="f${i}"` : "";
      s += `<g${cible}><rect x="${x + 3}" y="${y}" width="${w - 6}" height="${h}" rx="10" fill="${rouge ? REL.rougeClair : "#fff"}" stroke="${rouge ? REL.rouge : REL.encre}" stroke-width="${rouge ? 2.6 : 2}"/>`
        + `<text x="${x + w / 2}" y="${y + 31}" text-anchor="middle" font-size="22" font-weight="800" fill="${rouge ? REL.rouge : REL.encre}">${relatifApres(v, i)}</text></g>`;
      // (Les numéros dès trois facteurs seulement : avec deux, on voit qu'il
      // y en a deux — choix de Gwenaël, 05/12.)
      if (v < 0 && (guide === null || guide >= 2) && o.facteurs.length >= 3) {
        s += `<text x="${x + w / 2}" y="${y + h + 22}" text-anchor="middle" font-size="18" font-weight="800" fill="${REL.rouge}">${CERCLES[rang] || ""}</text>`;
        rang += 1;
      }
      x += w;
    });
    // (Le compte et le signe : dans les étapes, la phrase est au-dessus.)
    // (`place`, « On fait ensemble » : la même hauteur à chaque étape, et le
    // compte écrit dès que les négatifs sont en rouge.)
    let bas = y + h + 30;
    if (guide === null || o.place) {
      const n = o.negatifs;
      if (guide !== 0) s += `<text x="${W / 2}" y="${bas + 24}" text-anchor="middle" font-size="17" font-weight="800" fill="${REL.gris}">${n} ${n > 1 ? "facteurs négatifs" : "facteur négatif"} : ${n % 2 ? "impair, le produit est négatif" : "pair, le produit est positif"}</text>`;
      bas += 32;
    }
    if (guide === null || guide >= 2) {
      const moins = o.negatifs % 2 === 1;
      const signe = moins ? `<tspan fill="${REL.rouge}">−</tspan>(${o.distance})` : o.distance;
      const vert = cache && fini ? ` fill="${REL.trouve}"` : "";
      const valeur = fini ? `<tspan${vert}> = ${relatif(o.cherche)}</tspan>`
        : guide === 2 || etape >= 1 ? `<tspan class="dc-miroir" data-case="seul" data-vide=" = ${moins && guide === 2 ? "−" : ""}?" data-avant=" = ${moins && guide === 2 ? "−" : ""}"> = ${moins && guide === 2 ? "−" : ""}?</tspan>` : "";
      s += `<text x="${W / 2}" y="${bas + 30}" text-anchor="middle" font-size="23" font-weight="800" fill="${REL.encre}">= ${signe}${valeur}</text>`;
    }
    return `<svg class="dc-relatifs dc-facteurs-relatifs" viewBox="0 0 ${W} ${bas + 44}" role="img" aria-label="${guide === 0 || guide === 1 ? `Les facteurs : ${o.facteurs.map(relatifApres).join(" × ")}.` : decrireFacteursRelatifs(o)}">${s}</svg>`;
  }
  // Une division (« 18 ÷ −9 ») ou un facteur manquant (« ? × −5 = 15 »),
  // en étapes (`signes`, comme `produitRelatifs`). Un seul « ? » : après le
  // calcul pour le quotient, dans sa case pour le facteur (pendant
  // qu'il compte, ce « ? » ne suit pas la frappe : `data-point-unique`).
  function divisionRelatifs(o, {cache, fini, etape}) {
    const W = REL.largeur;
    const guide = Number.isInteger(o.signes) ? o.signes : null;
    const vert = cache && fini;
    const touches = o.touches || [];
    const moins = o.cherche < 0;
    const connu = o.facteurs.find(v => v !== null);
    const morceaux = o.quotient ? [{v: o.produit}, {signe: "÷"}, {v: connu, apres: true}]
      : o.facteurs.flatMap((v, i) => (i ? [{signe: "×"}] : []).concat(v === null ? {trou: true, apres: i > 0} : {v, apres: i > 0})).concat({signe: "="}, {v: o.produit});
    const large = m => (m.signe ? 30 : m.trou ? (m.apres ? 92 : 76) : largeRelatif(m.v, m.apres));
    let x = (W - morceaux.reduce((t, m) => t + large(m), 0)) / 2;
    const y = 16;
    const h = 46;
    let s = "";
    const miroir = (avant, suite = "") => `<tspan class="dc-miroir" data-case="seul" data-vide="${avant}?${suite}" data-avant="${avant}"${suite ? ` data-suite="${suite}"` : ""}>${avant}?${suite}</tspan>`;
    morceaux.forEach((m, i) => {
      const w = large(m);
      if (m.signe) {
        s += `<text x="${x + 15}" y="${y + 31}" text-anchor="middle" font-size="24" font-weight="400" fill="${REL.encre}">${m.signe}</text>`;
      } else if (m.trou) {
        const c = vert ? REL.trouve : fini ? REL.encre : REL.bleu;
        // (Un facteur négatif après « × » a ses parenthèses, dès le « ? ».)
        const signe = moins && guide === 2;
        const entoure = signe && m.apres;
        s += `<rect x="${x + 3}" y="${y}" width="${w - 6}" height="${h}" rx="10" fill="${vert ? "#e5f7eb" : "#fff"}" stroke="${c}" stroke-width="3"/>`
          + `<text x="${x + w / 2}" y="${y + 31}" text-anchor="middle" font-size="22" font-weight="800" fill="${c}"${guide !== null && guide < 2 ? ' data-point-unique="0"' : ""}>${fini ? relatifApres(o.cherche, m.apres) : guide === 2 ? miroir(`${entoure ? "(" : ""}${signe ? "−" : ""}`, entoure ? ")" : "") : "?"}</text>`;
      } else {
        const rouge = m.v < 0 && (guide !== 0 || touches.includes(`f${i}`));
        const cible = guide === 0 ? ` class="dc-geste-cible" ${m.v < 0 ? "data-geste" : "data-geste-faux"}="f${i}"` : "";
        s += `<g${cible}><rect x="${x + 3}" y="${y}" width="${w - 6}" height="${h}" rx="10" fill="${rouge ? REL.rougeClair : "#fff"}" stroke="${rouge ? REL.rouge : REL.encre}" stroke-width="${rouge ? 2.6 : 2}"/>`
          + `<text x="${x + w / 2}" y="${y + 31}" text-anchor="middle" font-size="22" font-weight="800" fill="${rouge ? REL.rouge : REL.encre}">${relatifApres(m.v, m.apres)}</text></g>`;
      }
      x += w;
    });
    let bas = y + h + 30;
    if (guide === null || o.place) {
      // (Seuls les deux nombres connus se comptent : la réponse, déjà écrite
      // dans sa case, n'en fait pas partie — relecture du 23/12/2026.)
      const connus = o.quotient ? [o.produit, connu] : [connu, o.produit];
      const n = connus.filter(v => v < 0).length;
      [`Les deux nombres connus : ${relatif(connus[0])} et ${relatif(connus[1])}.`,
        `${n ? n : "Aucun"} négatif${n > 1 ? "s" : ""} : le ${o.quotient ? "quotient" : "facteur"} est ${n % 2 ? "négatif" : "positif"}.`].forEach((ligne, i) => {
        if (guide !== 0) s += `<text x="${W / 2}" y="${bas + 24 + i * 24}" text-anchor="middle" font-size="17" font-weight="800" fill="${REL.gris}">${ligne}</text>`;
      });
      bas += 56;
    }
    if (guide === null || guide >= 2) {
      const calcul = moins ? `<tspan fill="${REL.rouge}">−</tspan>(${o.distance})` : o.distance;
      const valeur = !o.quotient ? "" : fini ? `<tspan${vert ? ` fill="${REL.trouve}"` : ""}> = ${relatif(o.cherche)}</tspan>`
        : guide === 2 || etape >= 1 ? miroir(` = ${moins && guide === 2 ? "−" : ""}`) : "";
      s += `<text x="${W / 2}" y="${bas + 30}" text-anchor="middle" font-size="23" font-weight="800" fill="${REL.encre}">${o.quotient ? "= " : ""}${calcul}${valeur}</text>`;
    }
    return `<svg class="dc-relatifs dc-facteurs-relatifs" viewBox="0 0 ${W} ${bas + 44}" role="img" aria-label="${guide !== null && guide < 2 ? "Les nombres du calcul." : decrireFacteursRelatifs(o)}">${s}</svg>`;
  }
  // Les paquets : 3 × (−5), c'est 3 paquets de 5 jetons −.
  function paquetsRelatifs(o, {cache, fini, etat}) {
    const W = REL.largeur;
    const {nombre: k, taille: n} = o.paquets;
    const r = 9;
    const pas = 22;
    const cols = n > 6 ? 3 : 2;
    const lignes = Math.ceil(n / cols);
    const lp = cols * pas + 14;
    const ecart = 12;
    const total = k * lp + (k - 1) * ecart;
    const x0 = (W - total) / 2;
    const y0 = 18;
    const hp = lignes * pas + 14;
    let s = `<svg class="dc-relatifs dc-facteurs-relatifs" viewBox="0 0 ${W} ${y0 + hp + 118}" role="img" aria-label="${decrireFacteursRelatifs(o)}">`;
    for (let g = 0; g < k; g += 1) {
      const x = x0 + g * (lp + ecart);
      s += `<rect x="${x}" y="${y0}" width="${lp}" height="${hp}" rx="10" fill="none" stroke="${REL.gris}" stroke-width="1.8" stroke-dasharray="5 4"/>`;
      for (let j = 0; j < n; j += 1) {
        const cx = x + 7 + pas / 2 + (j % cols) * pas;
        const cy = y0 + 7 + pas / 2 + Math.floor(j / cols) * pas;
        s += jetonRelatif(cx, cy, false, {r});
      }
      s += `<text x="${x + lp / 2}" y="${y0 + hp + 22}" text-anchor="middle" font-size="17" font-weight="800" fill="${REL.rouge}">−${nombre(n)}</text>`;
    }
    const texte = fini ? `${nombre(k * n)} jetons − : ${relatif(-k * n)}` : "en tout : ?";
    s += `<text x="${W / 2}" y="${y0 + hp + 52}" text-anchor="middle" font-size="17" font-weight="800" fill="${REL.gris}">${nombre(k)} paquets de ${nombre(n)} jetons −</text>`;
    s += pastille(W / 2, y0 + hp + 90, texte, etat(fini), 19);
    return s + "</svg>";
  }
  function decrireFacteursRelatifs(o) {
    const fin = o.masque && !o.fini ? "Le résultat est à trouver." : `Le résultat : ${relatif(o.cherche)}.`;
    if (o.paquets) return `${nombre(o.paquets.nombre)} paquets de ${nombre(o.paquets.taille)} jetons −1. ${fin}`;
    const ecrits = o.facteurs.map((v, i) => (v === null ? "?" : relatifApres(v, i))).join(" × ");
    if (o.produit !== undefined && o.produit !== null) return `${ecrits} = ${relatif(o.produit)}. On cherche le facteur ? : même règle des signes. ${fin}`;
    return `Les facteurs : ${ecrits}. ${o.negatifs} ${o.negatifs > 1 ? "facteurs négatifs" : "facteur négatif"}. Distance à zéro : ${o.distance}. ${fin}`;
  }

  // ------------------------------------- le carré quadrillé (lot 5e-B1, X1)

  // L'aide des carrés (comme Automatismes V2 et le cours de Gwenaël) : un
  // carré de n carreaux de côté.
  //   o : {n, mode : "aire" (le côté est donné, l'aire « ? ») | "cote" (les
  //        n² carreaux, le côté « ? ») | "decomposition" (11² et 12² : le
  //        carré coupé après 10 colonnes), masque, trouves (J'écris : les
  //        étapes faites), fini}
  // Rien de vert au début ; ce qui est trouvé passe au vert ; révélé : tout
  // écrit, sans vert.
  const QUADRILLE = Object.freeze({cote: 180, gauche: 72, haut: 50, fond: "#dce7f7", trait: "#9fb6c6", bord: "#143451"});
  function carreQuadrille(o) {
    const {cote, gauche, haut, fond, trait, bord} = QUADRILLE;
    const n = o.n;
    const cache = Boolean(o.masque);
    const fait = Number.isInteger(o.trouves) ? o.trouves : 0;
    const finiVu = !cache || Boolean(o.fini);
    const etat = vu => (!cache ? "" : vu ? "trouve" : "cherche");
    const decompose = o.mode === "decomposition";
    if (n === 0) {
      return `<svg class="dc-quadrille" viewBox="0 0 300 64" role="img" aria-label="${decrireQuadrille(o)}">`
        + `<text x="150" y="40" text-anchor="end" font-size="22" font-weight="700" fill="${bord}">0 × 0 =</text>`
        + pastille(186, 33, finiVu ? "0" : "?", etat(finiVu), 21) + "</svg>";
    }
    const c = cote / n;
    const r = n - 10;
    const droite = gauche + cote;
    const W = droite + (decompose ? 130 : 40);
    const H = haut + cote + 64;
    let s = `<svg class="dc-quadrille" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireQuadrille(o)}">`;
    if (decompose) {
      s += `<rect x="${gauche}" y="${haut}" width="${10 * c}" height="${cote}" fill="${cache && fait >= 1 ? "#e5f7eb" : fond}"/>`;
      s += hachuresSvg(gauche + 10 * c, haut, r * c, cote, "#5d86c8");
    } else {
      s += `<rect x="${gauche}" y="${haut}" width="${cote}" height="${cote}" fill="${cache && finiVu ? "#e5f7eb" : fond}"/>`;
    }
    for (let k = 1; k < n; k += 1) {
      s += `<line x1="${gauche + k * c}" y1="${haut}" x2="${gauche + k * c}" y2="${haut + cote}" stroke="${trait}" stroke-width="1"/>`;
      s += `<line x1="${gauche}" y1="${haut + k * c}" x2="${droite}" y2="${haut + k * c}" stroke="${trait}" stroke-width="1"/>`;
    }
    s += `<rect x="${gauche}" y="${haut}" width="${cote}" height="${cote}" fill="none" stroke="${bord}" stroke-width="2.6"/>`;
    // Le côté : en haut et à gauche (« ? » quand on le cherche).
    const coteCherche = o.mode === "cote" && cache && !finiVu;
    const texteCote = coteCherche ? "?" : nombre(n);
    if (decompose) {
      s += `<line x1="${gauche + 10 * c}" y1="${haut - 6}" x2="${gauche + 10 * c}" y2="${haut + cote + 6}" stroke="${bord}" stroke-width="5"/>`;
      s += accoladeHaut(gauche + 2, gauche + 10 * c - 2, haut - 3, "10") + accoladeHaut(gauche + 10 * c + 2, droite - 2, haut - 3, nombre(r));
    } else if (o.mode === "cote") {
      s += `<path d="M${gauche + 2} ${haut - 3} Q${gauche + 2} ${haut - 11} ${gauche + 12} ${haut - 11} L${droite - 12} ${haut - 11} Q${droite - 2} ${haut - 11} ${droite - 2} ${haut - 3}" fill="none" stroke="${bord}" stroke-width="2"/>`;
      s += pastille((gauche + droite) / 2, haut - 30, texteCote, etat(finiVu), 18);
    } else {
      s += accoladeHaut(gauche + 2, droite - 2, haut - 3, nombre(n));
    }
    s += `<line x1="${gauche - 14}" y1="${haut}" x2="${gauche - 14}" y2="${haut + cote}" stroke="${bord}" stroke-width="2"/>`
      + `<line x1="${gauche - 20}" y1="${haut}" x2="${gauche - 8}" y2="${haut}" stroke="${bord}" stroke-width="2"/>`
      + `<line x1="${gauche - 20}" y1="${haut + cote}" x2="${gauche - 8}" y2="${haut + cote}" stroke="${bord}" stroke-width="2"/>`;
    s += o.mode === "cote"
      ? pastille(gauche - 46, haut + cote / 2, texteCote, etat(finiVu), 17)
      : `<text x="${gauche - 22}" y="${haut + cote / 2 + 7}" text-anchor="end" font-size="19" font-weight="700" fill="${bord}">${nombre(n)}</text>`;
    const y = haut + cote + 36;
    const mx = (gauche + droite) / 2;
    if (decompose) {
      // Les deux morceaux, chacun son produit ; dessous, le carré entier.
      // V7 (18/12, « une question à la fois ») : avec `unSeul`, seule la
      // pastille de l'étape en cours porte un « ? » ; les suivantes attendent.
      const attend = rang => cache && o.unSeul && fait < rang;
      const valeurDe = (vu, valeur, rang) => (vu ? valeur : attend(rang) ? " " : "?");
      const etatDe = (vu, rang) => (attend(rang) && !vu ? "" : etat(vu));
      const boite = (cx, cy, calcul, valeur, vu, rang) => {
        const lw = Math.max(calcul.length * 11 + 14, 56);
        return `<rect x="${cx - lw / 2}" y="${cy - 34}" width="${lw}" height="30" rx="8" fill="#fff" stroke="${trait}" stroke-width="1.5"/>`
          + `<text x="${cx}" y="${cy - 12}" text-anchor="middle" font-size="18" fill="${bord}">${calcul}</text>`
          + pastille(cx, cy + 18, valeurDe(vu, valeur, rang), etatDe(vu, rang), 19);
      };
      s += boite(gauche + 5 * c, haut + cote / 2, `${nombre(n)} × 10`, nombre(10 * n), !cache || fait >= 1, 0);
      const xd = droite + 66;
      s += `<line x1="${gauche + (10 + r / 2) * c}" y1="${haut + cote / 2}" x2="${xd - 36}" y2="${haut + cote / 2}" stroke="${trait}" stroke-width="2" stroke-dasharray="4 3"/>`;
      s += boite(xd, haut + cote / 2, `${nombre(n)} × ${nombre(r)}`, nombre(n * r), !cache || fait >= 2, 1);
      s += `<text x="${mx - 4}" y="${y + 7}" text-anchor="end" font-size="20" font-weight="700" fill="${bord}">${nombre(n)}² =</text>`
        + pastille(mx + 36, y, valeurDe(finiVu, nombre(n * n), 2), etatDe(finiVu, 2), 20);
    } else if (o.mode === "cote") {
      s += `<text x="${mx}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="${bord}">${nombre(n * n)} carreaux</text>`;
    } else {
      s += `<text x="${mx + 6}" y="${y + 7}" text-anchor="end" font-size="20" font-weight="700" fill="${bord}">${nombre(n)} × ${nombre(n)} =</text>`
        + pastille(mx + 44, y, finiVu ? nombre(n * n) : "?", etat(finiVu), 20);
    }
    return s + "</svg>";
  }
  function decrireQuadrille(o) {
    const vu = !o.masque || Boolean(o.fini);
    const n = o.n;
    if (n === 0) return `Zéro carreau de côté : 0 × 0 = ${vu ? "0" : "un nombre à trouver"}.`;
    if (o.mode === "cote") return `Un carré de ${nombre(n * n)} carreaux. Son côté : ${vu ? `${nombre(n)} carreaux` : "un nombre à trouver"}.`;
    if (o.mode === "decomposition") return `Un carré de ${nombre(n)} carreaux de côté, coupé après 10 colonnes : ${nombre(n)} × 10 et ${nombre(n)} × ${nombre(n - 10)}. En tout : ${vu ? nombre(n * n) : "un nombre à trouver"}.`;
    return `Un carré de ${nombre(n)} carreaux de côté : ${nombre(n)} rangées de ${nombre(n)}. En tout : ${vu ? nombre(n * n) : "un nombre à trouver"}.`;
  }

  // ------------------------------------------- le cube (lot 5e-B1, X1-3)

  // n couches de n × n petits cubes, en perspective cavalière (comme l'appli
  // du pavé droit de maths&go) : chaque face visible quadrillée.
  //   o : {n, cote (on cherche le nombre : « 125 = □³ »), masque, trouves, fini}
  const CUBE = Object.freeze({arete: 120, fuite: 0.5, gauche: 50, haut: 16, face: "#dce7f7", dessus: "#eef4fb", cote: "#c3d6ef", trait: "#5b7286", bord: "#143451"});
  function cubeImage(o) {
    const {arete: E, fuite, gauche, haut} = CUBE;
    const n = o.n;
    const cache = Boolean(o.masque);
    const finiVu = !cache || Boolean(o.fini);
    const etat = vu => (!cache ? "" : vu ? "trouve" : "cherche");
    const dx = E * fuite * Math.cos(Math.PI / 4);
    const dy = E * fuite * Math.sin(Math.PI / 4);
    // (La ligne la plus longue, « 5 × 5 × 5 = 25 × 5 = », tient à gauche, et
    // le cube ne bouge pas d'une question à l'autre.)
    const longue = o.deuxTemps ? `${n} × ${n} × ${n} = ${n * n} × ${n} =`.length * 10.4 : 0;
    const x0 = Math.max(gauche, Math.round(longue - 14 - (E + dx) / 2));
    const y0 = haut + dy;
    const mx = x0 + (E + dx) / 2;
    const etapes = Number.isInteger(o.trouves) ? o.trouves : 0;
    // (Relecture du 24/12/2026 : on cherche d'abord 5 × 5 ; ce nombre s'écrit
    // dans « 5 × 5 × 5 = ? × 5 », pas à la place du résultat.)
    const dabord = !o.cote && cache && !finiVu && etapes === 0 && Boolean(o.deuxTemps);
    const milieu = !o.cote && (o.couche !== undefined || (cache && !finiVu && (etapes >= 1 || dabord))) ? ` = ${nombre(n * n)} × ${nombre(n)}` : "";
    const ligne = o.cote ? "" : `${nombre(n)} × ${nombre(n)} × ${nombre(n)}${milieu} =`;
    const ligneVue = dabord ? `${nombre(n)} × ${nombre(n)} × ${nombre(n)} = <tspan fill="#0755b8">?</tspan> × ${nombre(n)}` : ligne;
    const W = Math.max(x0 + E + dx + 24, mx + Math.max(ligne.length, longue / 10.4) * 5.6 + 80);
    const H = y0 + E + 64;
    const p = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    let s = `<svg class="dc-cube" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" role="img" aria-label="${decrireCube(o)}">`;
    if (o.monte) return s + cubeQuiMonte(o, {x0, y0, dx, dy, mx}) + "</svg>";
    s += `<path d="M${p(x0, y0)} L${p(x0 + dx, y0 - dy)} L${p(x0 + E + dx, y0 - dy)} L${p(x0 + E, y0)} Z" fill="${CUBE.dessus}"/>`;
    s += `<path d="M${p(x0 + E, y0)} L${p(x0 + E + dx, y0 - dy)} L${p(x0 + E + dx, y0 + E - dy)} L${p(x0 + E, y0 + E)} Z" fill="${CUBE.cote}"/>`;
    s += `<rect x="${x0}" y="${y0}" width="${E}" height="${E}" fill="${CUBE.face}"/>`;
    const c = E / n;
    // (`couche`, pas à pas : la couche du haut est plus foncée.)
    if (o.couche) {
      s += `<path d="M${p(x0, y0)} L${p(x0 + dx, y0 - dy)} L${p(x0 + E + dx, y0 - dy)} L${p(x0 + E, y0)} Z" fill="#a9c5ee"/>`
        + `<path d="M${p(x0 + E, y0)} L${p(x0 + E + dx, y0 - dy)} L${p(x0 + E + dx, y0 + c - dy)} L${p(x0 + E, y0 + c)} Z" fill="#7da5de"/>`
        + `<rect x="${x0}" y="${y0}" width="${E}" height="${c}" fill="#93b5e7"/>`;
    }
    let g = "";
    for (let k = 1; k < n; k += 1) {
      g += `M${p(x0 + k * c, y0)} L${p(x0 + k * c, y0 + E)} M${p(x0, y0 + k * c)} L${p(x0 + E, y0 + k * c)}`;
      g += ` M${p(x0 + k * c, y0)} L${p(x0 + k * c + dx, y0 - dy)} M${p(x0 + k * dx / n, y0 - k * dy / n)} L${p(x0 + E + k * dx / n, y0 - k * dy / n)}`;
      g += ` M${p(x0 + E + k * dx / n, y0 - k * dy / n)} L${p(x0 + E + k * dx / n, y0 + E - k * dy / n)} M${p(x0 + E, y0 + k * c)} L${p(x0 + E + dx, y0 + k * c - dy)}`;
    }
    s += `<path d="${g}" stroke="${CUBE.trait}" stroke-width="1" fill="none"/>`;
    s += `<path d="M${p(x0, y0)} L${p(x0 + dx, y0 - dy)} L${p(x0 + E + dx, y0 - dy)} L${p(x0 + E + dx, y0 + E - dy)} L${p(x0 + E, y0 + E)} L${p(x0, y0 + E)} Z M${p(x0, y0)} L${p(x0 + E, y0)} L${p(x0 + E + dx, y0 - dy)} M${p(x0 + E, y0)} L${p(x0 + E, y0 + E)}" stroke="${CUBE.bord}" stroke-width="2.4" fill="none" stroke-linejoin="round"/>`;
    // L'arête, à gauche : n (ou « ? »).
    const encre = o.cote && cache ? (finiVu ? "#147447" : "#0755b8") : CUBE.bord;
    const cote = o.cote && cache && !finiVu ? "?" : nombre(n);
    s += `<line x1="${x0 - 14}" y1="${y0}" x2="${x0 - 14}" y2="${y0 + E}" stroke="${CUBE.bord}" stroke-width="2"/>`
      + `<line x1="${x0 - 20}" y1="${y0}" x2="${x0 - 8}" y2="${y0}" stroke="${CUBE.bord}" stroke-width="2"/>`
      + `<line x1="${x0 - 20}" y1="${y0 + E}" x2="${x0 - 8}" y2="${y0 + E}" stroke="${CUBE.bord}" stroke-width="2"/>`
      + `<text x="${x0 - 22}" y="${y0 + E / 2 + 7}" text-anchor="end" font-size="19" font-weight="700" fill="${encre}">${cote}</text>`;
    const y = y0 + E + 36;
    if (o.cote) {
      s += `<text x="${mx}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="${encre}">${[0, 1, 2].map(() => (cote === "?" ? '<tspan class="dc-miroir" data-case="seul" data-vide="?">?</tspan>' : cote)).join(" × ")} = ${nombre(n ** 3)}</text>`;
    } else {
      s += `<text x="${mx + 20}" y="${y + 7}" text-anchor="end" font-size="20" font-weight="700" fill="${CUBE.bord}">${ligneVue}</text>`
        + (dabord ? "" : pastille(mx + 64, y, finiVu ? nombre(n ** 3) : "?", etat(finiVu), 20));
    }
    return s + "</svg>";
  }
  // Le cube en train de se construire (Gwenaël, 25/12/2026 : « la construction
  // du premier niveau, puis des autres »). `monte` : {rangees} de la première
  // couche, ou {couches} posées ; ce qui vient d'arriver est plus foncé.
  function cubeQuiMonte(o, {x0, y0, dx, dy, mx}) {
    const {arete: E} = CUBE;
    const n = o.n, c = E / n, {rangees = n, couches = 1} = o.monte;
    const p = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    // Un pavé posé : `bas` et `haut` en couches, `loin` et `pres` en rangées
    // depuis le fond.
    const pave = (bas, haut, loin, pres, neuf) => {
      const [f, d, k] = neuf ? ["#93b5e7", "#a9c5ee", "#7da5de"] : [CUBE.face, CUBE.dessus, CUBE.cote];
      const at = (i, etage, rang) => p(x0 + i * c + (n - rang) * dx / n, y0 + E - etage * c - (n - rang) * dy / n);
      const plan = (points, fond) => `<path d="M${points.join(" L")} Z" fill="${fond}" stroke="${CUBE.bord}" stroke-width="2.2" stroke-linejoin="round"/>`;
      let g = "";
      for (let i = 1; i < n; i += 1) g += `M${at(i, bas, pres)} L${at(i, haut, pres)} L${at(i, haut, loin)} `;
      for (let e = bas + 1; e < haut; e += 1) g += `M${at(0, e, pres)} L${at(n, e, pres)} L${at(n, e, loin)} `;
      for (let r = loin + 1; r < pres; r += 1) g += `M${at(0, haut, r)} L${at(n, haut, r)} L${at(n, bas, r)} `;
      return plan([at(0, bas, pres), at(n, bas, pres), at(n, haut, pres), at(0, haut, pres)], f)
        + plan([at(0, haut, pres), at(n, haut, pres), at(n, haut, loin), at(0, haut, loin)], d)
        + plan([at(n, bas, pres), at(n, haut, pres), at(n, haut, loin), at(n, bas, loin)], k)
        + `<path d="${g}" stroke="${CUBE.trait}" stroke-width="1" fill="none"/>`;
    };
    const arrive = dessin => `<g class="dc-tombe">${dessin}</g>`;
    const compte = couches > 1 ? `${couches} couches de ${nombre(n * n)}` : rangees < n ? `${rangees} rangée${rangees > 1 ? "s" : ""} de ${n}` : `${n} × ${n} = ${nombre(n * n)}`;
    const s = couches > 1 ? pave(0, couches - 1, 0, n, false) + arrive(pave(couches - 1, couches, 0, n, true))
      : (rangees > 1 ? pave(0, 1, 0, rangees - 1, false) : "") + arrive(pave(0, 1, rangees - 1, rangees, true));
    return s + `<text x="${mx}" y="${y0 + E + 43}" text-anchor="middle" font-size="20" font-weight="700" fill="${CUBE.bord}">${compte}</text>`;
  }
  function decrireCube(o) {
    const vu = !o.masque || Boolean(o.fini);
    if (o.cote) return `Un cube de ${nombre(o.n ** 3)} petits cubes. Sur une arête : ${vu ? nombre(o.n) : "un nombre à trouver"}.`;
    return `Un cube de ${nombre(o.n)} couches de ${nombre(o.n)} × ${nombre(o.n)} petits cubes. En tout : ${vu ? nombre(o.n ** 3) : "un nombre à trouver"}.`;
  }

  // ------------------------------ le facteur commun (lot 5e-B1, C5-1)

  // 17 × 5 + 3 × 5 : deux rectangles de même hauteur (5) collés, 17 et 3 de
  // long : ensemble, 20 × 5. 8 × 34 − 8 × 4 : le rectangle de 34, dont on
  // retire une bande de 4 (hachurée) : il reste 30 × 8.
  //   o : {k, a, b, diff, textes (les deux produits, comme écrits), masque,
  //        trouves (J'écris : 1, la somme des facteurs ; 2, le produit)}
  // (Plus étroit que le rectangle d'M8 : au téléphone, ses calculs restent
  // lisibles.)
  const FACTEUR = Object.freeze({largeur: 440, gauche: 56, droite: 426, haut: 46, hauteur: 104, petit: 112});
  function facteurCommun(o) {
    const {largeur: W, gauche, droite, haut, hauteur, petit} = FACTEUR;
    const L = droite - gauche;
    const cache = Boolean(o.masque);
    const etape = cache ? (Number.isInteger(o.trouves) ? o.trouves : 0) : 2;
    const total = o.diff ? o.a - o.b : o.a + o.b;
    const H = haut + hauteur + 72;
    const wb = Math.max(petit, L * o.b / (o.diff ? o.a : o.a + o.b));
    const xb = droite - wb;
    let s = `<svg class="dc-facteur" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireFacteur(o)}">`;
    s += `<line x1="${gauche - 16}" y1="${haut}" x2="${gauche - 16}" y2="${haut + hauteur}" stroke="#143451" stroke-width="2"/>`
      + `<line x1="${gauche - 22}" y1="${haut}" x2="${gauche - 10}" y2="${haut}" stroke="#143451" stroke-width="2"/>`
      + `<line x1="${gauche - 22}" y1="${haut + hauteur}" x2="${gauche - 10}" y2="${haut + hauteur}" stroke="#143451" stroke-width="2"/>`
      + `<text x="${gauche - 26}" y="${haut + hauteur / 2 + 7}" text-anchor="end" font-size="19" font-weight="700" fill="#143451">${nombre(o.k)}</text>`;
    const etiquette = (cx, texte) => {
      const lw = Math.max(texte.length * 12 + 16, 60);
      return `<rect x="${cx - lw / 2}" y="${haut + hauteur / 2 - 17}" width="${lw}" height="34" rx="8" fill="#fff" stroke="#9fb6c6" stroke-width="1.5"/>`
        + `<text x="${cx}" y="${haut + hauteur / 2 + 7}" text-anchor="middle" font-size="21" fill="#143451">${texte}</text>`;
    };
    const fondGarde = cache && etape >= 2 ? "#e5f7eb" : "#dce7f7";
    if (o.diff) {
      s += `<rect x="${gauche}" y="${haut}" width="${xb - gauche}" height="${hauteur}" fill="${fondGarde}"/>`;
      s += hachuresSvg(xb, haut, wb, hauteur, "#5b7286");
      s += `<rect x="${gauche}" y="${haut}" width="${L}" height="${hauteur}" fill="none" stroke="#143451" stroke-width="3"/>`;
      s += `<rect x="${xb}" y="${haut}" width="${wb}" height="${hauteur}" fill="none" stroke="#143451" stroke-width="3" stroke-dasharray="9 5"/>`;
      // (23/12 : « 4 × 28 » est le rectangle entier, bande retirée comprise ;
      // écrit dans la partie qui reste, il trompait. Il est sur l'accolade du
      // haut, comme « 4 × ? » sur celle du bas ; la partie qui reste est vide.)
      s += accoladeHaut(gauche + 3, droite - 3, haut - 3, o.textes[0]);
      s += etiquette(xb + wb / 2, o.textes[1]);
      s += `<text x="${xb + wb / 2}" y="${haut + hauteur + 30}" text-anchor="middle" font-size="17" font-weight="700" fill="#5b7286">on retire</text>`;
    } else {
      s += `<rect x="${gauche}" y="${haut}" width="${L}" height="${hauteur}" fill="${fondGarde}"/>`;
      s += `<rect x="${gauche}" y="${haut}" width="${L}" height="${hauteur}" fill="none" stroke="#143451" stroke-width="3"/>`;
      s += `<line x1="${xb}" y1="${haut - 6}" x2="${xb}" y2="${haut + hauteur + 6}" stroke="#143451" stroke-width="5"/>`;
      s += accoladeHaut(gauche + 3, xb - 3, haut - 3, nombre(o.a)) + accoladeHaut(xb + 3, droite - 3, haut - 3, nombre(o.b));
      s += etiquette((gauche + xb) / 2, o.textes[0]) + etiquette(xb + wb / 2, o.textes[1]);
    }
    const fin = o.diff ? xb : droite;
    // (Le facteur commun à sa place : « 7 × ? » quand il est à gauche.)
    const produit = t => (o.gauche ? `${nombre(o.k)} × ${t}` : `${t} × ${nombre(o.k)}`);
    // (Lot « quatre aides guidées », `unSeul` : le « ? » de « ? × 3 » se
    // remplit pendant la frappe ; ensuite « 10 × 3 », puis « 10 × 3 = 30 ».)
    if (o.unSeul && etape < 2) {
      const large = produit(nombre(total)) + (etape ? " = 000" : "");
      const texte = etape
        ? `${produit(nombre(total))}<tspan class="dc-miroir" data-case="seul" data-vide=" = ?" data-avant=" = "> = ?</tspan>`
        : produit('<tspan class="dc-miroir" data-case="seul" data-vide="?">?</tspan>');
      return s + accolade(gauche + 2, fin - 2, haut + hauteur + 4, large, true).replace(`>${large}</text>`, `>${texte}</text>`) + "</svg>";
    }
    const t = etape === 0 ? produit("?") : `${produit(nombre(total))} = ${etape === 1 ? "?" : nombre(total * o.k)}`;
    s += accolade(gauche + 2, fin - 2, haut + hauteur + 4, t, cache && etape < 2, cache && etape >= 2);
    return s + "</svg>";
  }
  function decrireFacteur(o) {
    const cache = Boolean(o.masque);
    const etape = cache ? (Number.isInteger(o.trouves) ? o.trouves : 0) : 2;
    const total = o.diff ? o.a - o.b : o.a + o.b;
    const debut = o.diff
      ? `Un rectangle de ${nombre(o.a)} sur ${nombre(o.k)}, dont on retire une bande de ${nombre(o.b)} sur ${nombre(o.k)}`
      : `Deux rectangles de même hauteur, ${nombre(o.k)} : ${nombre(o.a)} et ${nombre(o.b)} de long, collés`;
    return `${debut}. Il reste ${etape >= 1 ? nombre(total) : "un nombre à trouver"} sur ${nombre(o.k)} : ${etape >= 2 ? nombre(total * o.k) : "un nombre à trouver"}.`;
  }

  // ------------------------------- lot 5e-B2 (03/12/2026) : la table, la barre coupée, les sauts
  //
  // « Décomposer avec les tables » (56 = □ × □, choix de Gwenaël du 03/12) :
  // la table de 2 à 10 entière, l'élève y cherche le nombre ; la correction
  // entoure toutes les cases où il se trouve (24 : quatre cases), et les
  // nombres de la ligne et de la colonne. `trouves` (J'écris) : les façons
  // déjà trouvées, entourées.
  function tableProduits(o) {
    const c = 30;
    const g = 40;
    const h = 40;
    const W = g + 9 * c + 4;
    const H = h + 9 * c + 4;
    const cache = Boolean(o.masque);
    const facons = (o.facons || []).slice(0, cache ? Math.max(0, Number(o.trouves) || 0) : undefined);
    const entouree = (a, b) => facons.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    const tete = new Set(facons.flat());
    // (`donne` : la réponse donnée au 2e essai faux de J'écris — écrite, pas
    // peinte comme trouvée : du bleu, pas du vert.)
    const vert = o.donne ? "#143451" : "#147447";
    const clair = o.donne ? "#dce7f7" : "#e5f7eb";
    let s = `<svg class="dc-table-produits" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireTableProduits(o)}">`;
    s += `<text x="${g - c / 2}" y="${h - c / 2 + 5}" text-anchor="middle" font-size="15" font-weight="700" fill="#143451">×</text>`;
    for (let i = 0; i < 9; i += 1) {
      const v = i + 2;
      const vu = tete.has(v);
      const fond = vu ? clair : "#eaf2ff";
      const encre = vu ? vert : "#143451";
      s += `<rect x="${g + i * c}" y="${h - c}" width="${c}" height="${c}" fill="${fond}" stroke="#9fb6c6"/>`
        + `<text x="${g + i * c + c / 2}" y="${h - c / 2 + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="${encre}">${v}</text>`
        + `<rect x="${g - c}" y="${h + i * c}" width="${c}" height="${c}" fill="${fond}" stroke="#9fb6c6"/>`
        + `<text x="${g - c / 2}" y="${h + i * c + c / 2 + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="${encre}">${v}</text>`;
    }
    for (let i = 0; i < 9; i += 1) for (let j = 0; j < 9; j += 1) {
      const a = i + 2;
      const b = j + 2;
      const on = a * b === o.n && entouree(a, b);
      s += `<rect x="${g + j * c}" y="${h + i * c}" width="${c}" height="${c}" fill="${on ? clair : "#fff"}" stroke="#9fb6c6"/>`
        + `<text x="${g + j * c + c / 2}" y="${h + i * c + c / 2 + 4.5}" text-anchor="middle" font-size="12.5" font-weight="${on ? 800 : 500}" fill="${on ? vert : "#2c4a63"}">${a * b}</text>`;
      if (on) s += `<circle cx="${g + j * c + c / 2}" cy="${h + i * c + c / 2}" r="12.5" fill="none" stroke="${vert}" stroke-width="2.4"/>`;
    }
    s += `<rect x="${g - c}" y="${h - c}" width="${10 * c}" height="${10 * c}" fill="none" stroke="#143451" stroke-width="2"/>`;
    return s + "</svg>";
  }
  function decrireTableProduits(o) {
    const vues = (o.facons || []).slice(0, o.masque ? Math.max(0, Number(o.trouves) || 0) : undefined);
    const debut = `La table de multiplication de 2 à 10. On y cherche ${nombre(o.n)}`;
    return vues.length ? `${debut} : ${vues.map(([a, b]) => `${nombre(a)} × ${nombre(b)}`).join(", ")}.` : `${debut}.`;
  }

  // × 0,5, × 0,25 (D13) : la barre du nombre coupée en 2 (en 4) ; la
  // première part est le résultat (« 48 × 0,5 = ? »). La moitié se marque
  // d'un trait épais, au quart aussi. `trouves` (J'écris du quart) : 1, la
  // moitié est écrite dessus ; `fini` : tout.
  function foisPart(o) {
    // (Un cadre serré, 420 de large : au téléphone, les nombres se lisent.)
    const W = 420;
    const gauche = 16;
    const droite = 404;
    const L = droite - gauche;
    const R = 62;
    const y1 = 46;
    const d = o.d;
    const w = L / d;
    const cache = Boolean(o.masque);
    const fini = !cache || Boolean(o.fini);
    const part = nombre(o.n / d);
    // (Le calcul est écrit dans l'encadré du bas : pas d'étiquette dessous,
    // le « ? » reste dans la barre.)
    const seule = repete(o, o.texte);
    const H = y1 + R + (seule ? (d === 4 && cache && o.trouves !== undefined ? 64 : 12) : 74);
    const taille = d === 4 ? 24 : 28;
    let s = `<svg class="dc-fois-part" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireFoisPart(o)}">`;
    // Le nombre entier, au-dessus de la barre.
    const mx = (gauche + droite) / 2;
    s += `<path d="M${gauche + 2} ${y1 - 4} Q${gauche + 2} ${y1 - 12} ${gauche + 12} ${y1 - 12} L${mx - 8} ${y1 - 12} Q${mx} ${y1 - 12} ${mx} ${y1 - 19} Q${mx} ${y1 - 12} ${mx + 8} ${y1 - 12} L${droite - 12} ${y1 - 12} Q${droite - 2} ${y1 - 12} ${droite - 2} ${y1 - 4}" fill="none" stroke="#143451" stroke-width="2.2"/>`
      + `<text x="${mx}" y="${y1 - 24}" text-anchor="middle" font-size="24" font-weight="800" fill="#143451">${nombre(o.n)}</text>`;
    for (let k = 0; k < d; k += 1) {
      const x = gauche + k * w;
      const premiere = k === 0;
      s += `<rect x="${x}" y="${y1}" width="${w}" height="${R}" fill="${premiere ? (fini ? "#e5f7eb" : "#dce7f7") : "#fff"}"/>`;
      if (fini) s += `<text x="${x + w / 2}" y="${y1 + R / 2 + taille / 3}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${premiere ? "#147447" : "#143451"}">${part}</text>`;
      else if (premiere) s += `<text x="${x + w / 2}" y="${y1 + R / 2 + 10}" text-anchor="middle" font-size="28" font-weight="800" fill="#0755b8"${seule ? ' class="dc-miroir" data-case="seul" data-vide="?"' : ""}>?</text>`;
    }
    for (let k = 1; k < d; k += 1) {
      const epais = d === 4 && k === 2 ? 5 : 2.5;
      s += `<line x1="${gauche + k * w}" y1="${y1 - (epais > 3 ? 6 : 0)}" x2="${gauche + k * w}" y2="${y1 + R + (epais > 3 ? 6 : 0)}" stroke="#143451" stroke-width="${epais}"/>`;
    }
    s += `<rect x="${gauche}" y="${y1}" width="${L}" height="${R}" fill="none" stroke="#143451" stroke-width="3"/>`;
    // (Le quart, à l'étape de la moitié : la moitié s'écrit dans la barre.)
    if (d === 4 && cache && !fini && Number(o.trouves) >= 1) {
      s += `<text x="${gauche + 2.75 * w}" y="${y1 + R + 52}" text-anchor="middle" font-size="21" font-weight="800" fill="#147447">la moitié : ${nombre(o.n / 2)}</text>`;
    }
    if (seule) return s + "</svg>";
    // Sous la première part, le calcul.
    const x2 = gauche + w;
    const bx = (gauche + x2) / 2;
    const texte = `${o.texte} = ${fini ? part : "?"}`;
    const lw = Math.max(70, texte.length * 13 + 22);
    const cx = Math.min(Math.max(bx, lw / 2 + 2), W - lw / 2 - 2);
    const bord = cache && !fini ? "#0755b8" : cache && fini ? "#147447" : "#143451";
    s += `<path d="M${gauche + 3} ${y1 + R + 4} Q${gauche + 3} ${y1 + R + 13} ${gauche + 13} ${y1 + R + 13} L${bx - 8} ${y1 + R + 13} Q${bx} ${y1 + R + 13} ${bx} ${y1 + R + 21} Q${bx} ${y1 + R + 13} ${bx + 8} ${y1 + R + 13} L${x2 - 13} ${y1 + R + 13} Q${x2 - 3} ${y1 + R + 13} ${x2 - 3} ${y1 + R + 4}" fill="none" stroke="#143451" stroke-width="2.5"/>`
      + `<rect x="${cx - lw / 2}" y="${y1 + R + 25}" width="${lw}" height="38" rx="9" fill="${cache && fini ? "#e5f7eb" : "#fff"}" stroke="${bord}" stroke-width="${cache ? 3 : 2}"/>`
      + `<text x="${cx}" y="${y1 + R + 52}" text-anchor="middle" font-size="23" font-weight="800" fill="${cache && fini ? "#147447" : cache ? "#0755b8" : "#143451"}">${texte}</text>`;
    return s + "</svg>";
  }
  function decrireFoisPart(o) {
    const fini = !o.masque || Boolean(o.fini);
    return `Schéma : la barre de ${nombre(o.n)} coupée en ${o.d} parts égales. ${o.texte} : une part, ${fini ? nombre(o.n / o.d) : "un nombre à trouver"}.`;
  }

  // Diviser par 0,5 ; 0,25 ; par un décimal (D15) : combien de sauts de
  // `pas` de 0 à `fin` ? Les sauts sont dessinés ; la correction les numérote
  // et écrit leur nombre.
  function sautsComptes(o) {
    // (Un cadre serré, 420 de large : au téléphone, les nombres se lisent.)
    const W = 420;
    const gauche = 22;
    const droite = 388;
    const y = 92;
    const n = Math.round(o.fin / o.pas);
    const pas = (droite - gauche) / n;
    const cache = Boolean(o.masque);
    const fini = !cache || Boolean(o.fini);
    // (`donne` : la réponse donnée au 2e essai faux — écrite en bleu foncé.)
    const vert = o.donne ? "#143451" : "#147447";
    const H = y + 88;
    const X = v => gauche + (v / o.fin) * (droite - gauche);
    let s = `<svg class="dc-sauts-comptes" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireSautsComptes(o)}">`;
    s += `<line x1="${gauche - 8}" y1="${y}" x2="${droite + 16}" y2="${y}" stroke="#143451" stroke-width="2.5"/>`
      + `<path d="M${droite + 16} ${y - 6} L${droite + 26} ${y} L${droite + 16} ${y + 6} Z" fill="#143451"/>`;
    if (o.parUnite) {
      // (Prototype : une arche par unité, « 10 sauts », puis les petits sauts du reste.)
      const u = Math.floor(o.fin + 1e-9);
      const parU = Math.round(1 / o.pas);
      const reste = n - u * parU;
      const couleur = fini ? vert : "#0755b8";
      for (let v = 0; v <= u; v += 1) s += `<line x1="${X(v)}" y1="${y - 9}" x2="${X(v)}" y2="${y + 9}" stroke="#143451" stroke-width="2.4"/>`;
      s += `<line x1="${X(o.fin)}" y1="${y - 9}" x2="${X(o.fin)}" y2="${y + 9}" stroke="#143451" stroke-width="2.4"/>`;
      for (let v = 0; v < u; v += 1) {
        const x1 = X(v), x2 = X(v + 1);
        s += `<path d="M${x1 + 2} ${y - 3} Q${(x1 + x2) / 2} ${y - 60} ${x2 - 2} ${y - 3}" fill="none" stroke="${couleur}" stroke-width="2.4"/>`
          + `<text x="${(x1 + x2) / 2}" y="${y - 38}" text-anchor="middle" font-size="${X(1) - X(0) < 44 ? 13 : 16}" font-weight="800" fill="${couleur}">${parU}</text>`;
      }
      for (let k = 0; k < reste; k += 1) {
        const x1 = X(u + k * o.pas), x2 = X(u + (k + 1) * o.pas);
        s += `<line x1="${x2}" y1="${y - 6}" x2="${x2}" y2="${y + 6}" stroke="#143451" stroke-width="1.6"/>`
          + `<path d="M${x1 + 1} ${y - 3} Q${(x1 + x2) / 2} ${y - 22} ${x2 - 1} ${y - 3}" fill="none" stroke="${couleur}" stroke-width="2"/>`;
      }
      [0, ...Array.from({length: u}, (_, i) => i + 1).filter(v => X(o.fin) - X(v) > 34), o.fin].forEach(v => { s += `<text x="${X(v)}" y="${y + 32}" text-anchor="middle" font-size="${v === o.fin || v === 0 ? 22 : 18}" font-weight="700" fill="#143451">${nombre(v)}</text>`; });
      s += `<text x="${W / 2}" y="${y + 74}" text-anchor="middle" font-size="24" font-weight="800" fill="${couleur}">${fini ? nombre(n) : "?"} sauts de ${nombre(o.pas)}</text>`;
      return s + "</svg>";
    }
    for (let k = 0; k <= n; k += 1) s += `<line x1="${gauche + k * pas}" y1="${y - 7}" x2="${gauche + k * pas}" y2="${y + 7}" stroke="#143451" stroke-width="2"/>`;
    // Les nombres : 0, la fin, et les entiers entre les deux quand ils
    // tombent sur un saut (÷ 0,5, ÷ 0,25).
    const ecrits = new Set([0, o.fin]);
    if (Number.isInteger(Math.round(1 / o.pas * 1000) / 1000)) for (let v = 1; v < o.fin; v += 1) if (X(o.fin) - X(v) > 34) ecrits.add(v);
    ecrits.forEach(v => { s += `<text x="${X(v)}" y="${y + 32}" text-anchor="middle" font-size="22" font-weight="700" fill="#143451">${nombre(v)}</text>`; });
    const parUnite = Math.round(1 / o.pas * 1000) / 1000;
    const enTout = Number.isInteger(parUnite) && parUnite > 1 ? parUnite : 5;
    for (let k = 0; k < n; k += 1) {
      const x1 = gauche + k * pas;
      const x2 = x1 + pas;
      const haut = Math.min(30, pas * 0.6 + 8);
      // (Pas à pas : `film`, combien de sauts ; ceux d'après `avant` se tracent
      // l'un après l'autre.)
      if (o.film !== undefined && k >= o.film) break;
      const neuf = o.film !== undefined && !o.fige && k >= (o.avant || 0);
      const attente = neuf ? `animation-delay:${Math.round((k - (o.avant || 0)) * Math.min(260, 1500 / n))}ms;animation-duration:.3s` : "";
      s += `<path${neuf ? ` class="dc-fl-trace" pathLength="1" style="${attente}"` : ""} d="M${x1 + 2} ${y - 3} Q${(x1 + x2) / 2} ${y - 3 - 2 * haut} ${x2 - 2} ${y - 3}" fill="none" stroke="${fini ? vert : "#0755b8"}" stroke-width="2.4"/>`;
      // (2e relecture de Codex, point 10 : `cacheNumero`, le numéro d'un saut
      // qui écrirait la réponse — 0,75 ÷ 0,25 : le 3e saut — n'est pas écrit.)
      // (Trop de sauts : les numéros se touchaient. Un seul par unité, « 4, 8,
      // 12… », ou de 5 en 5.)
      if (fini && k + 1 !== o.cacheNumero && (pas >= 18 || (k + 1) % enTout === 0)) s += `<text${neuf ? ` class="dc-vient" style="${attente}"` : ""} x="${(x1 + x2) / 2}" y="${y - haut - 10}" text-anchor="middle" font-size="${pas < 26 ? 14 : 18}" font-weight="800" fill="${vert}">${k + 1}</text>`;
    }
    if (o.film === undefined || o.film >= n) s += `<text${o.film !== undefined && !o.fige ? ' class="dc-fl-bout"' : ""} x="${W / 2}" y="${y + 74}" text-anchor="middle" font-size="24" font-weight="800" fill="${fini ? vert : "#0755b8"}">${fini ? nombre(n) : o.remplir ? '<tspan class="dc-miroir" data-case="seul" data-vide="?">?</tspan>' : "?"} sauts de ${nombre(o.pas)}</text>`;
    return s + "</svg>";
  }
  function decrireSautsComptes(o) {
    const fini = !o.masque || Boolean(o.fini);
    return `Une droite de 0 à ${nombre(o.fin)}, en sauts de ${nombre(o.pas)}. ${fini ? `${nombre(Math.round(o.fin / o.pas))} sauts` : "Combien de sauts ? Un nombre à trouver"}.`;
  }

  // ------------------------------- lot 5e-C1 (03/12/2026) : les multiples, la barre de 100 cases
  //
  // « Dénominateurs plus grands » (5/6 + 3/8 = □/□, F10-2) : les deux
  // lignes de multiples, 6, 12, 18, 24… et 8, 16, 24… ; le premier nombre
  // commun est entouré à la correction (et dans J'écris, quand l'élève l'a
  // trouvé). Dessous, `suite` : les flèches de « Dénominateurs différents »
  // (fois-fractions), au même dénominateur.
  //   o : {a, b, D, masque, trouve, suite}
  function multiplesCommuns(o) {
    const W = 420;
    // (Lot « les fractions, une case à la fois », planche 15 validée le
    // 14/12 : `tape` — « Table de 9 », « Table de 6 », puis « Le premier
    // nombre commun : » et la case où l'on tape ; les flèches viennent après,
    // les tables partent.)
    const tape = Boolean(o.tape) && Boolean(o.masque) && !o.fini && !o.trouve;
    const g = tape ? 116 : 66;
    // (Chaque ligne va jusqu'au nombre commun, et un de plus quand il y a la
    // place ; les cases rétrécissent pour tenir dans 420.)
    const plusLongue = Math.max(o.D / o.a, o.D / o.b);
    const ecart = 5;
    const c = Math.min(44, Math.floor((W - g - 4) / plusLongue) - ecart);
    const cache = Boolean(o.masque);
    // (Lot « les manques du collège » : dans J'écris de « Le plus petit
    // multiple commun », le moteur de la 3e dit `trouves` / `fini` — la case
    // trouvée, le nombre commun s'entoure en vert.)
    const vu = !cache || Boolean(o.trouve) || Boolean(o.fini) || (Number.isInteger(o.trouves) && o.trouves > 0);
    const vert = o.donne ? "#143451" : "#147447";
    const ligne = (d, y) => {
      const n = Math.min(Math.floor((W - g - 4) / (c + ecart)), o.D / d + 1);
      let t = `<text x="${g - 14}" y="${y + 29}" text-anchor="end" font-size="${tape ? 18 : 20}" font-weight="800" fill="#143451">${tape ? `Table de ${d}` : `× ${d}`}</text>`;
      for (let k = 1; k <= n; k += 1) {
        const x = g + (k - 1) * (c + ecart);
        const v = k * d;
        const on = vu && !o.pasEncore && v === o.D;
        t += `<rect x="${x}" y="${y}" width="${c}" height="42" rx="7" fill="${on ? (o.donne ? "#eaf2ff" : "#e5f7eb") : "#fff"}" stroke="${on ? vert : "#9fb6c6"}" stroke-width="${on ? 3 : 1.6}"/>`
          + `<text x="${x + c / 2}" y="${y + 29}" text-anchor="middle" font-size="${v >= 100 || c < 38 ? 17 : 20}" font-weight="${on ? 800 : 600}" fill="${on ? vert : "#2c4a63"}">${nombre(v)}</text>`;
      }
      return t;
    };
    let s = ligne(o.a, 14) + ligne(o.b, 66);
    if (tape) {
      const texte = "Le premier nombre commun :";
      const lt = texte.length * 19 * .5;
      const x0 = (W - lt - 70) / 2;
      s += `<text x="${(x0 + lt).toFixed(1)}" y="${148}" text-anchor="end" font-size="19" font-weight="800" fill="#0755b8">${texte}</text>`
        + caseATaper(x0 + lt + 12, 124, 58, 36, 22);
      return `<svg class="dc-multiples" viewBox="0 0 ${W} 166" role="img" aria-label="${decrireMultiples(o)}">${s}</svg>`;
    }
    const texte = `Le premier nombre des deux lignes : ${vu ? nombre(o.D) : "?"}`;
    s += `<text x="${W / 2}" y="${148}" text-anchor="middle" font-size="19" font-weight="800" fill="${!cache ? "#143451" : vu ? vert : "#0755b8"}">${texte}</text>`;
    let H = 164;
    if (o.suite) {
      const dedans = dessinerImageSeul(o.suite);
      const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(dedans);
      if (m) {
        const [w, h] = [Number(m[1]), Number(m[2])];
        const larg = Math.min(W, w);
        const haut = h * larg / w;
        s += dedans.replace(/^<svg[^>]*>/, `<svg x="${(W - larg) / 2}" y="${H + 6}" width="${larg}" height="${haut}" viewBox="0 0 ${w} ${h}">`);
        H += haut + 10;
      }
    }
    return `<svg class="dc-multiples" viewBox="0 0 ${W} ${Math.round(H)}" role="img" aria-label="${decrireMultiples(o)}">${s}</svg>`;
  }
  function decrireMultiples(o) {
    const vu = !o.masque || Boolean(o.trouve);
    if (o.tape && !vu) return `La table de ${nombre(o.a)} et la table de ${nombre(o.b)}, sur deux lignes. Le premier nombre commun : à taper.`;
    return `Les multiples de ${nombre(o.a)} et de ${nombre(o.b)}, sur deux lignes. Le premier nombre des deux lignes : ${vu ? nombre(o.D) : "un nombre à trouver"}.`;
  }

  // Lot « les fractions, une case à la fois » (14/12/2026 ; planche 26b,
  // validée par Gwenaël le 14/12) : SON MUR DES FRACTIONS
  // (outils/fractions/mur_fractions.html), dans « Avec le dessin » de
  // « Additionner, soustraire : dénominateurs différents » (6e). Trois rangs
  // de la même longueur : la première fraction (« sixièmes »), le rang commun
  // (« douzièmes », ses petites cases vides), la seconde (« quarts », pâle
  // tant que son tour n'est pas venu) ; le nom de chaque rang à gauche ; les
  // couleurs des bandes de l'appli (les mêmes que le mur). Un trait en
  // tirets marque où finit chaque fraction. Dessous, l'égalité qui se
  // cherche : « 1/6 = □/12 » — la case recopie ce qui est tapé en bas —,
  // puis « 1/6 = 2/12 » en vert (à l'encre quand il a été donné).
  //   o : {a (unités), D, haut: {n, d, N}, bas: {n, d, N}, etape (0 ou 1), donne}
  const NOMS_RANGS = Object.freeze({2: "demis", 3: "tiers", 4: "quarts", 5: "cinquièmes", 6: "sixièmes", 7: "septièmes", 8: "huitièmes", 9: "neuvièmes", 10: "dixièmes", 12: "douzièmes"});
  function murFractions(o) {
    const W = 420;
    const x0 = 112;
    const L = W - x0 - 10;
    const h = 40;
    const ys = [10, 54, 98];
    const encre = "#143451", bleu = "#0755b8", vert = "#147447", orange = "#c86a12", pale = "#9fb6c6";
    const a = o.a || 1;
    const second = o.etape >= 1;
    const touches = o.touches || [];
    const cibleGeste = o.geste === "bas" ? o.bas.N : o.geste === "haut" ? o.haut.N : 0;
    const rangs = [
      {d: o.haut.d, pris: o.haut.n, nom: encre, etiquettes: true},
      // (Lot « gestes et questions » : pendant le geste, le rang commun ne
      // montre que les parts touchées ; après, `rang` dit quelle fraction
      // il couvre.)
      {d: o.D, pris: o.geste ? 0 : o.rang === "bas" ? o.bas.N : o.rang === "haut" || second ? o.haut.N : 0, nom: bleu, etiquettes: false, commun: true},
      {d: o.bas.d, pris: o.bas.n, nom: second ? encre : pale, etiquettes: true, pale: !second}
    ];
    let s = "";
    rangs.forEach((r, k) => {
      const y = ys[k];
      const n = a * r.d;
      const w = L / n;
      let t = `<text x="${x0 - 10}" y="${y + h / 2 + 6}" text-anchor="end" font-size="17" font-weight="800" fill="${r.nom}">${NOMS_RANGS[r.d] || `1/${r.d}`}</text>`;
      let g = "";
      for (let i = 0; i < n; i += 1) {
        const x = x0 + i * w;
        const touche = r.commun && o.geste && touches.includes(`c${i}`);
        const rect = `<rect x="${x.toFixed(2)}" y="${y}" width="${w.toFixed(2)}" height="${h}" fill="${i < r.pris || touche ? couleurBande(r.d) : "#fff"}" stroke="${encre}" stroke-width="1.4"/>`;
        // (Le geste : toucher les parts communes sous la fraction ; les
        // autres parts répondent « pas celle-là ».)
        g += r.commun && o.geste ? `<g ${touche ? "data-geste-fait" : i < cibleGeste ? "data-geste" : "data-geste-faux"}="c${i}">${rect}</g>` : rect;
        if (r.etiquettes && w >= 22) g += etiquetteSvg(x + w / 2, y + h / 2 - 3, `1/${r.d}`, {taille: w < 30 ? 12 : 14, dans: w, encre: i < r.pris ? encreBande(r.d) : encre});
      }
      // (Deux unités : le trait de l'unité, plus épais.)
      for (let u = 1; u < a; u += 1) g += `<line x1="${(x0 + u * L / a).toFixed(2)}" y1="${y}" x2="${(x0 + u * L / a).toFixed(2)}" y2="${y + h}" stroke="${encre}" stroke-width="3.2"/>`;
      s += t + (r.pale ? `<g opacity=".35">${g}</g>` : g);
    });
    const bord = (n, d) => x0 + L * n / d / a;
    s += `<line x1="${bord(o.haut.n, o.haut.d).toFixed(2)}" y1="4" x2="${bord(o.haut.n, o.haut.d).toFixed(2)}" y2="${ys[1] + h + 4}" stroke="${orange}" stroke-width="3" stroke-dasharray="6 4"/>`;
    if (second) s += `<line x1="${bord(o.bas.n, o.bas.d).toFixed(2)}" y1="${ys[1] - 4}" x2="${bord(o.bas.n, o.bas.d).toFixed(2)}" y2="${ys[2] + h + 4}" stroke="${vert}" stroke-width="3" stroke-dasharray="6 4"/>`;
    // Lot « aides validées » (A-3, 15/12/2026, planche A-3) : la première
    // égalité trouvée (« 1/2 = 3/6 ») s'écrit sous le mur avec son « × 3 »
    // en haut et en bas — « même nombre en haut et en bas » ; la question
    // suivante est en bas, dans la carte du calcul.
    if (o.fois && second) {
      const k = o.D / o.haut.d;
      const fois = foisFraction({op: "×", k, gauche: [o.haut.n, o.haut.d], droite: [o.haut.N, o.D], cache: null, montre: true,
        trouve: !o.donne, haut: true, bas: true, trouveHaut: !o.donne, trouveBas: !o.donne});
      const hf = 132;
      const wf = Math.round(hf * Number(/viewBox="0 0 ([\d.]+) 228"/.exec(fois)[1]) / 228);
      const yf = ys[2] + h + 8;
      const xf = 40;
      s += fois.replace("<svg ", `<svg x="${xf}" y="${yf}" width="${wf}" height="${hf}" `);
      const xt = xf + wf + 24;
      ["même nombre", "au numérateur", "et au dénominateur"].forEach((t, i) => {
        s += `<text x="${xt}" y="${yf + hf / 2 - 16 + i * 22}" font-size="17" font-weight="700" fill="#5a6b7a">${t}</text>`;
      });
      const aria = `Le mur des fractions : les ${NOMS_RANGS[o.haut.d] || ""}, les ${NOMS_RANGS[o.D] || ""}, les ${NOMS_RANGS[o.bas.d] || ""}. ${nomFraction(o.haut.n, o.haut.d)} égale ${nomFraction(o.haut.N, o.D)} : fois ${k} au numérateur et au dénominateur. Combien de ${NOMS_RANGS[o.D] || ""} dans ${nomFraction(o.bas.n, o.bas.d)} ?`;
      return `<svg class="dc-mur" viewBox="0 0 ${W} ${yf + hf + 4}" role="img" aria-label="${aria}">${s}</svg>`;
    }
    // L'égalité sous le mur : la fraction, « = », puis la case (qui recopie
    // ce qui est tapé) ou le nombre trouvé.
    const yb = ys[2] + h + 42;
    const egalite = (cx, f, ici, couleur) => {
      let e = fractionSvg(cx - 40, yb, f.n, f.d, {taille: 21, encre: ici ? bleu : encre})
        + `<text x="${cx}" y="${yb + 8}" text-anchor="middle" font-size="22" font-weight="800" fill="${ici ? bleu : encre}">=</text>`;
      if (ici) {
        e += `<rect x="${cx + 21}" y="${yb - 31}" width="38" height="28" rx="6" fill="#fff" stroke="${pale}" stroke-width="2"/>`
          + `<text class="dc-miroir" data-case="seul" data-vide="" x="${cx + 40}" y="${yb - 10}" text-anchor="middle" font-size="21" font-weight="700" fill="${bleu}"></text>`
          + `<line x1="${cx + 22}" y1="${yb}" x2="${cx + 58}" y2="${yb}" stroke="${encre}" stroke-width="2.2" stroke-linecap="round"/>`
          + `<text x="${cx + 40}" y="${yb + 22}" text-anchor="middle" font-size="21" font-weight="700" fill="${encre}">${o.D}</text>`;
      } else e += fractionSvg(cx + 40, yb, f.N, o.D, {taille: 21, encre: couleur});
      return e;
    };
    s += egalite(second ? W * .3 : W / 2, o.haut, !second, o.donne ? encre : vert);
    if (second) s += egalite(W * .74, o.bas, true);
    const lu = f => `${nomFraction(f.n, f.d)}`;
    const aria = `Le mur des fractions : les ${NOMS_RANGS[o.haut.d] || ""}, les ${NOMS_RANGS[o.D] || ""}, les ${NOMS_RANGS[o.bas.d] || ""}. ${second ? `${lu(o.haut)} égale ${nomFraction(o.haut.N, o.D)}. Combien de ${NOMS_RANGS[o.D] || ""} dans ${lu(o.bas)} ?` : `Combien de ${NOMS_RANGS[o.D] || ""} dans ${lu(o.haut)} ?`}`;
    return `<svg class="dc-mur" viewBox="0 0 ${W} ${yb + 32}" role="img" aria-label="${aria}">${s}</svg>`;
  }

  // « 1 % d'un nombre » (P2-2) : le gabarit de Gwenaël — la barre du
  // nombre, dessous la barre de 100 cases toutes pareilles (comme le
  // générateur de pourcentages du site). Retouche de Gwenaël du 03/12 : pas
  // de loupe — on écrit d'abord 1 % (une case, sa flèche), puis on prend
  // 3 % (l'accolade sous les cases prises). `etape` (J'écris) : 1, le 1 %
  // est écrit ; `fini` : tout.
  //   o : {N, a, une, r, masque, etape, fini}
  function barreCent(o) {
    const W = 420;
    const gauche = 14;
    const droite = 406;
    const L = droite - gauche;
    const w = L / 100;
    const y0 = 40;
    const R0 = 46;
    const y1 = y0 + R0;
    const R1 = 44;
    const cache = Boolean(o.masque);
    const fini = !cache || Boolean(o.fini);
    const uneVue = fini || Number(o.etape) >= 1;
    const vert = o.donne ? "#143451" : "#147447";
    const pris = Math.min(100, o.a);
    let s = `<rect x="${gauche}" y="${y0}" width="${L}" height="${R0}" fill="#fff" stroke="#143451" stroke-width="2.5"/>`
      + `<text x="${(gauche + droite) / 2}" y="${y0 + 32}" text-anchor="middle" font-size="24" font-weight="800" fill="#143451">${nombre(o.N)}</text>`
      + `<text x="${gauche}" y="${y0 - 10}" font-size="17" font-weight="800" fill="#143451">1 case = 1 %</text>`
      + `<text x="${droite}" y="${y0 - 10}" text-anchor="end" font-size="17" font-weight="700" fill="#143451">100 %</text>`;
    s += `<rect x="${gauche}" y="${y1}" width="${pris * w}" height="${R1}" fill="#5d86c8"/>`;
    for (let k = 1; k < 100; k += 1) s += `<line x1="${gauche + k * w}" y1="${y1}" x2="${gauche + k * w}" y2="${y1 + R1}" stroke="#143451" stroke-width="0.9"/>`;
    s += `<rect x="${gauche}" y="${y1}" width="${L}" height="${R1}" fill="none" stroke="#143451" stroke-width="2.5"/>`;
    // 1 % : la flèche vers la première case, et ce qu'elle vaut.
    const y2 = y1 + R1;
    const etiquette = (x, y, texte, etat) => {
      const lw = Math.max(/^[?\d,\s]+$/.test(texte) ? Math.max(nombre(o.r).length, 3) * 11 + 22 : 0, Array.from(texte).length * 11 + 22);
      const [fond, bord, encre] = etat === "cherche" ? ["#fff", "#0755b8", "#0755b8"] : etat === "trouve" ? ["#e5f7eb", vert, vert] : ["#fff", "#143451", "#143451"];
      return `<rect x="${x}" y="${y}" width="${lw}" height="34" rx="9" fill="${fond}" stroke="${bord}" stroke-width="${etat ? 3 : 2}"/>`
        + `<text x="${x + lw / 2}" y="${y + 24}" text-anchor="middle" font-size="19" font-weight="800" fill="${encre}">${texte}</text>`;
    };
    const unePart = o.a === 1;
    const texteUn = unePart && repete(o, `1 % de ${nombre(o.N)}`) ? (uneVue ? nombre(o.une) : "?") : `1 % ${unePart ? `de ${nombre(o.N)} ` : ""}= ${uneVue ? nombre(o.une) : "?"}`;
    const etatUn = !cache ? "" : uneVue ? "trouve" : "cherche";
    // (10 % et 50 %, le rappel de la 6e : la moitié, le dixième — pas de
    // 1 % à écrire.)
    const avecUn = o.a < 10 || o.avecUn;
    if (avecUn) {
      s += `<path d="M${gauche + w / 2} ${y2 + 2} L${gauche + w / 2 + 34} ${y2 + 26}" stroke="#143451" stroke-width="2"/>`
        + `<path d="M${gauche + w / 2} ${y2 + 2} l2 9 l6 -6 Z" fill="#143451"/>`
        + etiquette(gauche + w / 2 + 36, y2 + 12, texteUn, etatUn);
    }
    let H = y2 + 56;
    // Puis les a cases prises : l'accolade, « 3 % de 210 = ? ».
    // (V9, `unSeul` : « 2 % de 120 = ? » n'apparaît qu'une fois le 1 %
    // trouvé ; sa place est gardée.)
    if (o.a > 1 && o.unSeul && avecUn && !uneVue) H = y2 + 120;
    else if (o.a > 1) {
      const yA = avecUn ? y2 + 56 : y2 + 4;
      const x2 = gauche + pris * w;
      const texte = `${repete(o, `${nombre(o.a)} % de ${nombre(o.N)}`) ? "" : `${nombre(o.a)} % de ${nombre(o.N)} = `}${fini ? nombre(o.r) : "?"}`;
      s += traitAccolade(gauche + 1, x2 - 1, yA)
        + etiquette(gauche, yA + 20, texte, !cache ? "" : fini ? "trouve" : "cherche");
      H = yA + 64;
    }
    return `<svg class="dc-barre-cent" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireBarreCent(o)}">${s}</svg>`;
  }
  function decrireBarreCent(o) {
    const fini = !o.masque || Boolean(o.fini);
    const uneVue = fini || Number(o.etape) >= 1;
    return `Schéma : la barre de ${nombre(o.N)}, et dessous 100 cases : une case, c’est 1 %${uneVue && o.a < 10 ? `, ${nombre(o.une)}` : ""}. ${nombre(o.a)} % de ${nombre(o.N)} : ${fini ? nombre(o.r) : "un nombre à trouver"}.`;
  }

  // « Un nombre, plusieurs écritures » (P1-2, choix de Gwenaël du 03/12) :
  // les trois droites de sa séance d'AP de 4e — fractions, décimaux,
  // pourcentages, de 0 à 2, le même 0 et le même 1 : même verticale, même
  // nombre. L'écriture donnée est placée (une croix) ; l'écriture cherchée
  // est « ? » sur sa droite, puis écrite à la correction.
  //   o : {v (le nombre), d (graduation de la droite des fractions), n
  //        (numérateur, sur d), donnee, cherchee ("fraction" | "decimal" |
  //        "pourcent"), masque, donne}
  const TROIS_DROITES = Object.freeze([["fraction", "fractions"], ["decimal", "décimaux"], ["pourcent", "pourcentages"]]);
  function troisDroites(o) {
    const W = 420;
    const gauche = 30;
    const droite = 376;
    // (Lot « aides concrètes » : `max: 1`, de 0 à 1 seulement.)
    const max = o.max || 2;
    const X = v => gauche + (v / max) * (droite - gauche);
    const cache = Boolean(o.masque);
    const vert = o.donne ? "#143451" : "#147447";
    const ecart = 118;
    const y0 = 78;
    const x = X(o.v);
    const fraction = (cx, y, num, den, couleur, taille = 19) => `<text x="${cx}" y="${y}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${couleur}">${num}</text>`
      + `<line x1="${cx - Math.max(13, Math.max(num.length, den.length) * 5.5)}" y1="${y + 6}" x2="${cx + Math.max(13, Math.max(num.length, den.length) * 5.5)}" y2="${y + 6}" stroke="${couleur}" stroke-width="2.2"/>`
      + `<text x="${cx}" y="${y + 6 + taille + 2}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${couleur}">${den}</text>`;
    // (Avant 1, les écritures du nombre couvraient les noms : ils passent à
    // droite.)
    const nomADroite = o.v < max / 2;
    let s = `<line x1="${x}" y1="${y0 - 52}" x2="${x}" y2="${y0 + 2 * ecart + 6}" stroke="#0755b8" stroke-width="2" stroke-dasharray="5 4"/>`;

    TROIS_DROITES.forEach(([sorte, nom], i) => {
      const y = y0 + i * ecart;
      const pas = sorte === "fraction" ? 1 / (o.grad || o.d) : 0.1;
      s += `<text x="${nomADroite ? droite + 22 : o.v < 1.35 ? 4 : gauche - 4}" y="${y - 44}"${nomADroite ? ' text-anchor="end"' : ""} font-size="18" font-weight="700" fill="#5b7286">${nom}</text>`
        + `<line x1="${gauche - 6}" y1="${y}" x2="${droite + 14}" y2="${y}" stroke="#143451" stroke-width="2.2"/>`
        + `<path d="M${droite + 14} ${y - 5} L${droite + 23} ${y} L${droite + 14} ${y + 5} Z" fill="#143451"/>`;
      const n = Math.round(max / pas);
      for (let k = 0; k <= n; k += 1) {
        const v = k * pas;
        const entier = Math.abs(v - Math.round(v)) < 1e-9;
        s += `<line x1="${X(v)}" y1="${y - (entier ? 9 : 5)}" x2="${X(v)}" y2="${y + (entier ? 9 : 5)}" stroke="#143451" stroke-width="${entier ? 2.4 : 1.3}"/>`;
      }
      [0, 1, 2].filter(e => e <= max).forEach(e => {
        const t = sorte === "pourcent" ? `${e * 100} %` : String(e);
        // (Sous la croix, rien : l'écriture du nombre est au-dessus.)
        s += `<text x="${X(e)}" y="${y + 30}" text-anchor="middle" font-size="21" font-weight="700" fill="#143451">${t}</text>`;
      });
      // L'écriture de ce nombre sur cette droite.
      const donnee = sorte === o.donnee;
      const cherchee = sorte === o.cherchee;
      // (Sans fraction simple — 1,35 —, la droite des fractions reste
      // graduée en dixièmes, sans écriture.)
      if (sorte === "fraction" && (o.n === null || o.n === undefined)) return;
      const montree = donnee || !cache || (cherchee && Boolean(o.fini));
      const couleur = donnee ? "#143451" : cache && cherchee ? vert : "#143451";
      if (donnee) s += `<path d="M${x - 7} ${y - 7} L${x + 7} ${y + 7} M${x - 7} ${y + 7} L${x + 7} ${y - 7}" stroke="#143451" stroke-width="3"/>`;
      const yE = y - 16;
      const largeur = sorte === "fraction" ? Math.max(40, Math.max(String(o.n).length, String(o.d).length) * 14 + 16) : 88;
      const hauteur = sorte === "fraction" ? 58 : 36;
      const cx = Math.min(Math.max(x, gauche + largeur / 2), droite - largeur / 2);
      if (!montree && !cherchee) return;
      const fond = !montree ? "#fff" : donnee ? "#eaf2ff" : cache ? "#e5f7eb" : "#fff";
      const bord = !montree ? "#0755b8" : donnee ? "#0755b8" : cache ? vert : "#143451";
      s += `<rect x="${cx - largeur / 2}" y="${yE - hauteur}" width="${largeur}" height="${hauteur}" rx="8" fill="${fond}" stroke="${bord}" stroke-width="2.5"/>`;
      if (!montree) s += `<text x="${cx}" y="${yE - hauteur / 2 + 8}" text-anchor="middle" font-size="25" font-weight="800" fill="#0755b8">?</text>`;
      else if (sorte === "fraction") s += fraction(cx, yE - hauteur + 23, String(o.n), String(o.d), couleur, 20);
      else s += `<text x="${cx}" y="${yE - 10}" text-anchor="middle" font-size="23" font-weight="800" fill="${couleur}">${sorte === "pourcent" ? `${nombre(Math.round(o.v * 100))} %` : nombre(o.v)}</text>`;
    });
    const H = y0 + 2 * ecart + 40;
    return `<svg class="dc-trois-droites" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireTroisDroites(o)}">${s}</svg>`;
  }
  function decrireTroisDroites(o) {
    const ecrit = {fraction: `${nombre(o.n)} sur ${nombre(o.d)}`, decimal: nombre(o.v), pourcent: `${nombre(Math.round(o.v * 100))} %`};
    const vu = !o.masque || Boolean(o.fini);
    return `Trois droites de 0 à ${o.max || 2}, le même 0 et le même 1 : fractions, décimaux, pourcentages. ${ecrit[o.donnee]} est placé ; sur la même verticale, ${vu ? ecrit[o.cherchee] : "un nombre à trouver"}.`;
  }

  // ------------------------------- lot 4e-B1 (05/12/2026) : la droite des carrés
  //
  // « □ < √17 < □ » (X3-2, choix de Gwenaël du 05/12) : les carrés
  // parfaits sur une droite, à leur vraie place (relecture du 23/12/2026 :
  // de 16 à 25, 9 ; de 25 à 36, 11) ; le nombre placé d'une
  // croix (comme les trois droites de P1-2), entre ses deux carrés voisins,
  // écrits en orange. Sous ces deux carrés, leurs racines : « ? » dans
  // l'aide — l'élève doit savoir que 16 = 4² —, puis écrites en vert. Sous
  // les autres carrés, rien : la droite ne donne pas la réponse (règle 40).
  //   o : {n, k (√n est entre k et k + 1), masque, trouves (J'écris : 1, la
  //        racine d'avant trouvée ; 2, les deux), fini}
  function droiteCarres(o) {
    const {n, k} = o;
    const a = Math.min(12, k + 3);
    const de = Math.max(1, Math.min(k - 2, a - 5));
    const g = 34;
    const W = 440;
    const place = v => g + (v - de * de) / (a * a - de * de) * (W - g * 2);
    const X = r => place(r * r);
    const y = 78;
    const vu = i => !o.masque || o.fini || (Number.isInteger(o.trouves) && o.trouves > i);
    const xn = place(n);
    let s = `<line x1="${g - 18}" y1="${y}" x2="${W - g + 18}" y2="${y}" stroke="#143451" stroke-width="2.4"/>`
      + `<path d="M${W - g + 18} ${y - 5} L${W - g + 27} ${y} L${W - g + 18} ${y + 5} Z" fill="#143451"/>`;
    for (let r = de; r <= a; r += 1) {
      const voisin = r === k || r === k + 1;
      s += `<line x1="${X(r)}" y1="${y - 9}" x2="${X(r)}" y2="${y + 9}" stroke="#143451" stroke-width="2.4"/>`
        + `<text x="${X(r)}" y="${y - 18}" text-anchor="middle" font-size="${voisin ? 22 : 19}" font-weight="800" fill="${voisin ? FQ.orange : "#143451"}">${nombre(r * r)}</text>`;
      if (voisin) {
        const i = r - k;
        const etat = !o.masque ? "" : vu(i) ? "trouve" : "cherche";
        s += auPas(o, i + 1, `<text x="${X(r)}" y="${y + 38}" text-anchor="middle" font-size="22" font-weight="800" fill="${chaineCouleur(etat)}">${etat === "cherche" ? "?" : r}</text>`);
      }
    }
    // Le nombre : une croix sur la droite, son nom au-dessus (un trait le
    // relie, au-dessus des carrés) ; √n dessous, à la correction.
    // (Le trait s'arrête au-dessus des carrés : il ne barre pas 49 quand le
    // nombre est 50.)
    s += `<line x1="${xn}" y1="${y - 52}" x2="${xn}" y2="${y - 40}" stroke="${FQ.encre}" stroke-width="1.6" stroke-dasharray="4 3"/>`
      + `<text x="${xn}" y="${y - 58}" text-anchor="middle" font-size="19" font-weight="800" fill="${FQ.encre}">${nombre(n)}</text>`
      + `<path d="M${xn - 7} ${y - 7} L${xn + 7} ${y + 7} M${xn - 7} ${y + 7} L${xn + 7} ${y - 7}" stroke="${FQ.encre}" stroke-width="3.2" stroke-linecap="round"/>`;
    if (!o.masque || o.fini) s += auPas(o, 3, `<text x="${xn}" y="${y + 66}" text-anchor="middle" font-size="19" font-weight="800" fill="${FQ.encre}">√${nombre(n)}</text>`);
    const H = y + 76;
    return `<svg class="dc-droite-carres" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireDroiteCarres(o)}">${s}</svg>`;
  }
  function decrireDroiteCarres(o) {
    const vu = i => !o.masque || o.fini || (Number.isInteger(o.trouves) && o.trouves > i);
    const racine = i => (vu(i) ? `sa racine, ${nombre(o.k + i)}` : "sa racine à trouver");
    return `La droite des carrés parfaits. ${nombre(o.n)} est placé entre ${nombre(o.k * o.k)}, ${racine(0)}, et ${nombre((o.k + 1) ** 2)}, ${racine(1)}.`;
  }

  // ------------------------------- lot 3e-A (08/12/2026) : trois dessins neufs
  //
  // Comme les planches validées par Gwenaël le 06/12 (planche-3e-1, -1b).
  // Le « ? » bleu : ce que l'élève cherche ; vert : trouvé (J'écris) ; la
  // correction écrit tout. Aucun dessin ne donne la réponse (règle 40).
  const T3D = Object.freeze({encre: "#143451", bleu: "#0755b8", vert: "#147447", orange: "#c86a12", gris: "#5b7286", trait: "#d5dee8", fond: "#fff4e8"});
  const t3Texte = (x, y, texte, {taille = 22, encre = T3D.encre, poids = 800, ancre = "middle"} = {}) =>
    `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${ancre}" font-size="${taille}" font-weight="${poids}" fill="${encre}">${String(texte).replace(/ /g, " ")}</text>`;
  // Une ligne de morceaux {t, exp, cache, vu} centrée sur cx, en un seul
  // texte : l'exposant en petit et en haut (« exp », ou les chiffres en
  // exposant d'un morceau, « 10⁻⁵ ») ; un « ? » caché en bleu, trouvé en
  // vert. Rend aussi une largeur estimée (pour la taille du dessin).
  // (« u⃗ » : la flèche de la police manque sur certains appareils, un carré
  // vide la remplaçait. Une petite flèche « → », remontée au-dessus de la
  // lettre, comme .dc-vec dans le calcul.)
  const t3Vecteurs = (texte, taille) => {
    const bouts = String(texte).split(/([A-Za-z])\u20d7/);
    if (bouts.length === 1) return texte;
    const px = v => (v * taille).toFixed(1);
    return bouts.map((bout, i) => (i % 2
      ? `${bout}<tspan dx="-${px(.58)}" dy="-${px(.6)}" font-size="${px(.55)}">→</tspan>`
      : i ? `<tspan dx="${px(.03)}" dy="${px(.6)}">${bout || "\u200b"}</tspan>` : bout)).join("");
  };
  const T3_EXPOSANTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  // (Lot « les manques du collège » : une case `ensuite`, plus loin que
  // celle que J'écris demande, ne s'écrit pas encore — un seul « ? ».)
  // (Une case `vide` — un nombre de la ligne du bas, trouvé plus haut — ne
  // s'écrit pas non plus tant qu'elle est cherchée : jamais un 2e « ? ».)
  // (V9, 19/12 : `unSeul`, une question à la fois — tout « ? » d'après
  // attend, sans rien écrire.)
  const t3Ensuite = (o, m) => !(o.une && o.une.ici === m.cache) && Boolean((m.ensuite || (o.unSeul && o.masque && !o.fini)) && Number.isInteger(o.trouves) && m.cache > o.trouves);
  const t3MemeValeur = (texte, reponse) => {
    const v = Number(String(texte).replace(/[\s\u00a0\u202f]/g, "").replace("−", "-").replace(",", "."));
    return String(texte).trim() !== "" && Number.isFinite(v) && Math.abs(v - Number(reponse)) < 1e-9;
  };
  function t3Morceaux(o, morceaux, cx, y, {taille = 24, encre = T3D.encre} = {}) {
    const haut = Math.round(taille * .42);
    const petit = Math.round(taille * .62);
    let enHaut = false;
    let largeur = 0;
    let spans = "";
    const span = (texte, couleur, exposant, miroir = "") => {
      if (!texte) return;
      const dy = exposant && !enHaut ? -haut : !exposant && enHaut ? haut : 0;
      enHaut = exposant;
      largeur += chaineLargeur(texte, exposant ? petit : taille);
      spans += `<tspan${miroir}${dy ? ` dy="${dy}"` : ""}${exposant ? ` font-size="${petit}"` : ""} fill="${couleur}">${t3Vecteurs(String(texte).replace(/ /g, " "), exposant ? petit : taille)}</tspan>`;
    };
    morceaux.forEach((m, i) => {
      const etat = chaineEtat(o, m.cache);
      // (Les petits problèmes : le « ? » du schéma sait où s'écrit ce que
      // l'élève tape — une case, ou deux pour une durée — et garde ce qui
      // l'entoure, « + ? », « ? parts ».)
      if (Array.isArray(m.frappe) && etat === "cherche") {
        const [couleur, seul] = [chaineCouleur(etat), m.frappe.length === 1];
        span(m.avant || "", couleur, false);
        m.frappe.forEach((suite, i) => {
          spans += `<tspan class="dc-miroir" data-case="${seul ? "seul" : i}" data-vide="${i ? "" : m.t}"${seul ? "" : ` data-suite="${suite}"`} fill="${couleur}">${i ? "" : m.t}</tspan>`;
        });
        if (seul) span(m.frappe[0], couleur, false);
        largeur += chaineLargeur("?", taille);
        return;
      }
      // (24/12/2026 : le trou d'après garde sa petite case, grise, quand un
      // mot, un nombre ou une racine le suit — sans elle, « 5√3 + 5√3 = √3 ».)
      const suite = morceaux[i + 1];
      if (etat === "cherche" && t3Ensuite(o, m) && !m.attend && !m.lettre && !m.vide && !m.exp && suite && suite.cache === undefined && /^\s*[\p{L}\d√%÷²]/u.test(String(suite.t))) {
        span("▢", "#9fb6c6", false);
        return;
      }
      // (Lot « les derniers ? », 23/12 : le nombre cherché, une case « □ » ;
      // en J'écris, celle qui vaut la réponse de la ligne — `o.remplir` —
      // écrit ce que l'élève tape.)
      // (`attend` : un petit calcul de l'énoncé, « 24 + 12 », tant que
      // l'élève ne l'a pas fait ; `lettre` : l'inconnue, à partir de la 6e.)
      const texte = m.cache === undefined ? m.t : etat === "cherche" ? (m.attend || m.lettre ? m.t : t3Ensuite(o, m) || m.vide ? "" : "□") : (m.vu !== undefined ? m.vu : m.t);
      if (etat === "cherche" && texte === "□" && o.remplir !== undefined && (o.remplirCache === undefined || m.cache === o.remplirCache) && t3MemeValeur(m.vu !== undefined ? m.vu : m.t, o.remplir)) {
        spans += `<tspan class="dc-miroir" data-case="seul" data-vide="□"${m.exp ? ` font-size="${petit}"` : ""} fill="${chaineCouleur(etat)}">□</tspan>`;
        largeur += chaineLargeur("□", m.exp ? petit : taille);
        return;
      }
      // (Lot 3e-B : `orange`, ce qui va ensemble — la parenthèse commune.)
      const couleur = etat && !(m.attend && etat === "cherche") ? chaineCouleur(etat) : m.orange ? T3D.orange : m.bleu ? T3D.bleu : m.vert ? T3D.vert : encre;
      // (V9 : une case vide qui vaut une case de la réponse — « un
      // positif », « un négatif » — recopie ce que l'élève tape.)
      const seule = Boolean(o.une) && o.une.ici === m.cache;
      const miroir = etat === "cherche" && (texte === "" || seule) && Array.isArray(o.miroirsDe) ? o.miroirsDe.find(x => x.cache === m.cache) : null;
      if (miroir) {
        spans += `<tspan class="dc-miroir" data-case="${miroir.case}"${seule ? "" : ' data-vide=""'}${m.exp ? ` font-size="${petit}"` : ""} fill="${couleur}">${seule ? "?" : ""}</tspan>`;
        return;
      }
      if (m.exp) { span(texte, couleur, true); return; }
      // (« 10⁻⁵ » écrit dans un morceau : les chiffres en exposant montent.)
      String(texte).split(/(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/).forEach(bout => {
        if (/^⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+$/.test(bout)) span(bout.replace("⁻", "−").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => String(T3_EXPOSANTS.indexOf(c))), couleur, true);
        else span(bout, couleur, false);
      });
    });
    return {s: `<text x="${cx.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${encre}">${spans}</text>`, largeur};
  }

  // L'ARBRE DES FACTEURS (M14-1, livret ARI-05) : le nombre cassé en deux
  // facteurs, puis chacun, jusqu'aux nombres premiers, entourés en orange ;
  // dessous, le produit des nombres premiers et une accolade « ? facteurs 2 »
  // par nombre premier qui revient ; enfin la ligne du calcul, « 72 = 2^? ×
  // 3^? ». Un facteur cherché (les facteurs manquants) est « ? » partout.
  //   o : {n, arbre {v, premier, cache, f: [gauche, droite]}, groupes [{p, k,
  //        cache, facteur}], fin [{t, exp, cache, vu}], masque, trouves, fini}
  function arbreFacteurs(o) {
    const feuilles = noeud => (noeud.premier ? 1 : feuilles(noeud.f[0]) + feuilles(noeud.f[1]));
    const profondeur = noeud => (noeud.premier ? 0 : 1 + Math.max(profondeur(noeud.f[0]), profondeur(noeud.f[1])));
    const pas = 54;
    const haut = 66;
    const W = Math.max(340, feuilles(o.arbre) * pas + 40);
    let s = "";
    const lu = noeud => {
      const etat = chaineEtat(o, noeud.cache);
      return {texte: etat === "cherche" ? "?" : nombre(noeud.v), couleur: etat ? chaineCouleur(etat) : noeud.premier ? T3D.orange : T3D.encre};
    };
    const poser = (noeud, x0, y) => {
      const n = feuilles(noeud);
      const cx = x0 + n * pas / 2;
      const {texte, couleur} = lu(noeud);
      if (noeud.premier) s += `<circle cx="${cx.toFixed(1)}" cy="${(y - 8).toFixed(1)}" r="20" fill="${T3D.fond}" stroke="${T3D.orange}" stroke-width="2.6"/>`;
      s += t3Texte(cx, y, texte, {taille: noeud.premier ? 22 : 24, encre: couleur});
      if (noeud.premier) return;
      const ng = feuilles(noeud.f[0]);
      const xg = x0 + ng * pas / 2;
      const xd = x0 + ng * pas + feuilles(noeud.f[1]) * pas / 2;
      s += `<line x1="${(cx - 8).toFixed(1)}" y1="${y + 8}" x2="${(xg + 6).toFixed(1)}" y2="${y + haut - 32}" stroke="${T3D.gris}" stroke-width="2"/>`
        + `<line x1="${(cx + 8).toFixed(1)}" y1="${y + 8}" x2="${(xd - 6).toFixed(1)}" y2="${y + haut - 32}" stroke="${T3D.gris}" stroke-width="2"/>`;
      poser(noeud.f[0], x0, y + haut);
      poser(noeud.f[1], x0 + ng * pas, y + haut);
    };
    poser(o.arbre, (W - feuilles(o.arbre) * pas) / 2, 30);
    let y = 30 + profondeur(o.arbre) * haut + 64;
    // Le produit des nombres premiers, rangés ; une accolade sous chaque
    // nombre premier qui revient (ou dont on cherche le nombre).
    const morceaux = [];
    const accolades = [];
    o.groupes.forEach((g, i) => {
      if (i) morceaux.push({t: "×"});
      const de = morceaux.length;
      for (let k = 0; k < g.k; k += 1) {
        if (k) morceaux.push({t: "×"});
        morceaux.push(g.facteur ? {t: "?", vu: String(g.p), cache: g.cache} : {t: String(g.p)});
      }
      if (!g.facteur && (g.k > 1 || g.cache !== undefined)) accolades.push({de, a: morceaux.length - 1, g});
    });
    const taille = 24;
    const larg = morceaux.map(m => Math.max(chaineLargeur(m.t, taille), m.vu ? chaineLargeur(m.vu, taille) : 0) + (m.t === "×" ? 8 : 4));
    const total = larg.reduce((a, b) => a + b, 0);
    let x = (W - total) / 2;
    const bords = [];
    morceaux.forEach((m, i) => {
      const etat = chaineEtat(o, m.cache);
      const texte = m.cache === undefined ? m.t : etat === "cherche" ? "?" : m.vu;
      s += t3Texte(x + larg[i] / 2, y, texte, {taille, encre: etat ? chaineCouleur(etat) : T3D.encre, poids: m.t === "×" ? 500 : 800});
      bords.push([x, x + larg[i]]);
      x += larg[i];
    });
    let rangs = 0;
    // (Deux accolades étroites côte à côte — « 2 × 2 × 3 × 3 » — :
    // l'étiquette qui toucherait la précédente descend d'un rang.)
    let droite = -Infinity;
    accolades.forEach(({de, a, g}) => {
      // (Sous un seul nombre, « 5 » : un peu plus large que lui.)
      const bord = de === a ? -2 : 2;
      const x1 = bords[de][0] + bord;
      const x2 = bords[a][1] - bord;
      const mx = (x1 + x2) / 2;
      const ya = y + 8;
      s += traitAccolade(x1, x2, ya, T3D.orange, 2.4);
      const etat = chaineEtat(o, g.cache);
      const combien = etat === "cherche" ? "?" : String(g.k);
      const etiquette = `${combien} facteur${g.k > 1 || etat === "cherche" ? "s" : ""} ${g.p}`;
      // (La place se mesure sur « ? facteurs 2 » : le dessin ne bouge pas
      // d'une étape à l'autre.)
      const demi = chaineLargeur(`${g.k > 9 ? "10" : "?"} facteurs ${g.p}`, 17) / 2 + 6;
      const bas = mx - demi < droite ? 1 : 0;
      if (!bas) droite = mx + demi;
      // (Le nombre à part, une fois la ligne du bas partie : c'est ici que
      // ce que l'élève tape s'écrit ; « facteurs » s'accorde, `data-un`.)
      const ligne = t3Texte(mx, ya + 36 + bas * 22, etiquette, {taille: 17, encre: etat ? chaineCouleur(etat) : T3D.orange});
      s += !o.calculEnBas ? ligne : ligne.replace(/>(\?|\d+)([^<]*)</, (tout, nombreVu, mot) =>
        `><tspan>${nombreVu}</tspan><tspan data-un="\u00a0facteur\u00a0${g.p}" data-plusieurs="\u00a0facteurs\u00a0${g.p}">${mot}</tspan><`);
      rangs = Math.max(rangs, 1 + bas);
    });
    // (L'encadré du bas écrit déjà ce calcul : le dessin s'arrête là.)
    if (o.calculEnBas) return `<svg class="dc-arbre-facteurs" viewBox="0 0 ${Math.ceil(W)} ${y + (rangs === 2 ? 74 : rangs ? 52 : 16)}" role="img" aria-label="${decrireArbreFacteurs(o)}">${s}</svg>`;
    y += rangs === 2 ? 108 : rangs ? 86 : 46;
    // La ligne du calcul.
    const fin = t3Morceaux(o, o.fin, W / 2, y, {taille: 26});
    s += fin.s;
    const H = y + 16;
    return `<svg class="dc-arbre-facteurs" viewBox="0 0 ${Math.ceil(Math.max(W, fin.largeur + 20))} ${H}" role="img" aria-label="${decrireArbreFacteurs(o)}">${s}</svg>`;
  }
  function decrireArbreFacteurs(o) {
    const lu = noeud => (chaineEtat(o, noeud.cache) === "cherche" ? "un nombre à trouver" : nombre(noeud.v));
    const casse = noeud => (noeud.premier ? [] : [`${lu(noeud)} = ${lu(noeud.f[0])} × ${lu(noeud.f[1])}`, ...casse(noeud.f[0]), ...casse(noeud.f[1])]);
    return `L’arbre de ${nombre(o.n)} : ${casse(o.arbre).join(", ")}. Les nombres premiers sont entourés ; dessous, on compte les facteurs.`;
  }

  // L'ESCALIER DES PUISSANCES (X5-1, livret PUI-05) : une puissance par
  // marche, de haut en bas ; à chaque marche vers le bas, « ÷ 2 » (une
  // flèche orange à droite) ; un pointillé sous l'exposant 0. La dernière
  // marche est le calcul : la valeur, ou l'exposant, est « ? ».
  //   o : {base, marches [{e, v, cache, cherche}], pas, masque, trouves, fini}
  function escalierPuissances(o) {
    const pasY = 54;
    const y0 = 40;
    // (Les flèches à droite de la plus longue valeur : 0,000 001 ne les
    // touche pas.)
    const largeurValeur = m => (/\//.test(String(m.v)) ? chaineLargeur(String(m.v).split("/")[1], 21) + 8 : chaineLargeur(String(m.v), 26));
    const xFleche = 194 + Math.max(...o.marches.map(largeurValeur)) + 26;
    const W = xFleche + 90;
    // (L'exposant s'écrit en chiffres, petit et en haut : « 2 » puis « −3 ».)
    const enChiffres = e => String(e).replace("⁻", "−").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => String("⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)));
    let s = "";
    o.marches.forEach((m, i) => {
      const y = y0 + i * pasY;
      const etat = chaineEtat(o, m.cache);
      const cache = etat === "cherche";
      const couleur = etat ? chaineCouleur(etat) : T3D.encre;
      // La puissance, alignée à droite sur « = ».
      const base = String(o.base);
      const e = cache && m.cherche === "exposant" ? "?" : enChiffres(m.e);
      const wb = chaineLargeur(base, 28);
      const we = chaineLargeur(e, 17) + 2;
      const xb = 150 - wb - we;
      s += t3Texte(xb, y, base, {taille: 28, ancre: "start"})
        + t3Texte(xb + wb + 1, y - 13, e, {taille: 17, encre: m.cherche === "exposant" ? couleur : T3D.encre, ancre: "start"});
      s += t3Texte(172, y, "=", {taille: 28, poids: 500});
      const v = cache && m.cherche === "valeur" ? (String(m.v).includes("/") ? `1/?` : "?") : m.v;
      const ev = m.cherche === "valeur" ? couleur : T3D.encre;
      const f = /^(\d+)\/(.+)$/.exec(String(v));
      // (Une fraction : « 1/? » en cherchant, le « ? » en bleu ; trouvée, en vert.)
      if (f) s += fractionSvg(212, y - 9, f[1], f[2], {taille: 21, encre: etat === "trouve" && m.cherche === "valeur" ? ev : T3D.encre, cherche: true});
      else s += t3Texte(194, y, v, {taille: 26, encre: ev, ancre: "start"});
      if (i < o.marches.length - 1) {
        s += `<path d="M${xFleche} ${y - 6} q24 ${pasY / 2} 0 ${pasY}" fill="none" stroke="${T3D.orange}" stroke-width="2.4"/>`
          + `<path d="M${xFleche - 6} ${y + pasY - 4} l6 4 l-3 -8" fill="none" stroke="${T3D.orange}" stroke-width="2.4"/>`
          + t3Texte(xFleche + 30, y + pasY / 2 + 6, o.pas, {taille: 18, encre: T3D.orange, ancre: "start"});
      }
      if (m.e === "⁰" && i < o.marches.length - 1) s += `<line x1="40" y1="${y + 18}" x2="${xFleche - 8}" y2="${y + 18}" stroke="${T3D.gris}" stroke-width="1.5" stroke-dasharray="5 5"/>`;
    });
    const H = y0 + (o.marches.length - 1) * pasY + 30;
    return `<svg class="dc-escalier" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireEscalier(o)}">${s}</svg>`;
  }
  function decrireEscalier(o) {
    const lu = m => {
      const cache = chaineEtat(o, m.cache) === "cherche";
      return `${o.base} exposant ${cache && m.cherche === "exposant" ? "à trouver" : m.e.replace("⁻", "moins ").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c))} égale ${cache && m.cherche === "valeur" ? "un nombre à trouver" : String(m.v).replace("/", " sur ")}`;
    };
    return `L’escalier des puissances de ${o.base} : à chaque marche vers le bas, on divise par ${o.base}. ${o.marches.map(lu).join(" ; ")}.`;
  }

  // LA LIGNE DE GWENAËL (X6-1, son aide d'Automatismes, dnb_06 ; choix du
  // 06/12, seule, sans sauts ni ponts) : le nombre écrit, son premier
  // chiffre qui n'est pas 0 encadré en orange (« ↑ le premier chiffre qui
  // n'est pas 0 ») ; dessous, les lignes : ce que vaut ce chiffre, puis le
  // nombre en « 3,? × 10^? » (en bleu, sous un trait), les mots en petit.
  //   o : {titre, ecrit, encadre, legende, lignes [{morceaux [{t, exp,
  //        cache, vu}], bleu, trait, petit}], masque, trouves, fini}
  // Lot « les dernières aides » (F, 14/12/2026 ; planche 22, validée par
  // Gwenaël, d'après son aide d'Automatismes) : le premier chiffre encadré
  // et ce qu'il vaut, donné — « 0,02 = 2 × 0,01 » —, aucun « ? », plus de
  // renvoi à une autre étoile. L'élève tape l'exposant d'abord, dans la
  // case du calcul ; trouvé, le dessin écrit « = 2 × 10⁻² » en vert, et la
  // règle du nombre devant ; puis il tape le nombre devant.
  //   o.pasDe : {gauche: "0,02 = 2 × 0,01", droite: "2 × 10⁻²", fin:
  //   "0,024 = 2,4 × 10⁻²"} ; o.pas : 0, 1 (l'exposant trouvé) ; o.donne
  //   (l'exposant donné : sans vert) ; sans `masque` : tout, la réponse
  //   comprise (la correction).
  function ligneScientifiquePas(o) {
    const chiffres = Array.from(String(o.ecrit));
    const tc = 34;
    const largeurs = chiffres.map(c => (c === "," ? tc * .36 : c === " " || c === "\u00a0" || c === "\u202f" ? tc * .28 : tc * .72));
    const total = largeurs.reduce((a, b) => a + b, 0);
    const tout = !o.masque;
    const k = tout ? 1 : Number(o.pas) || 0;
    const haut = [{t: o.pasDe.gauche}];
    if (k >= 1) haut.push({t: ` = ${o.pasDe.droite}`, vert: !o.donne && !tout});
    const regle = ["Devant × 10 : un seul chiffre avant la virgule,", "de 1 à 9, puis les autres chiffres."];
    const W = Math.max(340, total + 40, chaineLargeur(`${o.pasDe.gauche} = ${o.pasDe.droite}`, 25) + 30, chaineLargeur(regle[0], 17) + 24);
    let s = "";
    let x = (W - total) / 2;
    const yc = 48;
    chiffres.forEach((c, i) => {
      const cx = x + largeurs[i] / 2;
      if (i === o.encadre) s += `<rect x="${(cx - 14).toFixed(1)}" y="${yc - 32}" width="28" height="42" rx="5" fill="${T3D.fond}" stroke="${T3D.orange}" stroke-width="3" stroke-dasharray="6 4"/>`
        + `<path d="M${cx.toFixed(1)} ${yc + 24} v-10 m-6 6 l6 -6 l6 6" fill="none" stroke="${T3D.orange}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (c.trim()) s += t3Texte(cx, yc, c, {taille: tc, encre: i === o.encadre ? T3D.orange : T3D.encre});
      x += largeurs[i];
    });
    s += t3Texte(W / 2, yc + 44, o.legende, {taille: 17, encre: T3D.orange, poids: 800});
    let y = yc + 88;
    s += t3Morceaux(o, haut, W / 2, y, {taille: 25, encre: T3D.encre}).s;
    // (Avec le lot « C'est vrai, mais… », la règle est dite avant, dans la
    // bulle au-dessus du calcul : le dessin ne la répète pas — `regle`.)
    if (k >= 1 && o.regle) regle.forEach((ligne, i) => { y += i ? 24 : 36; s += t3Texte(W / 2, y, ligne, {taille: 17, encre: T3D.gris, poids: 700}); });
    if (tout && o.pasDe.fin) { y += 44; s += t3Morceaux(o, [{t: o.pasDe.fin}], W / 2, y, {taille: 25, encre: T3D.bleu}).s; }
    const H = y + 18;
    return `<svg class="dc-ligne-scientifique" viewBox="0 0 ${Math.ceil(W)} ${Math.ceil(H)}" role="img" aria-label="${decrireLigneScientifiquePas(o)}">${s}</svg>`;
  }
  function decrireLigneScientifiquePas(o) {
    const k = !o.masque ? 1 : Number(o.pas) || 0;
    return `${o.ecrit} : le chiffre ${Array.from(String(o.ecrit))[o.encadre]} est encadré, ${o.legende}. ${o.pasDe.gauche}${k >= 1 ? ` = ${o.pasDe.droite}` : ""}.${!o.masque && o.pasDe.fin ? ` ${o.pasDe.fin}.` : ""}`.replace(/\s+/g, " ").replace(/"/g, "");
  }
  function ligneScientifique(o) {
    if (o.pasDe) return ligneScientifiquePas(o);
    const chiffres = Array.from(String(o.ecrit));
    const tc = 32;
    const largeurs = chiffres.map(c => (c === "," ? tc * .36 : c === " " || c === " " || c === " " ? tc * .28 : tc * .72));
    const total = largeurs.reduce((a, b) => a + b, 0);
    const lignes = o.lignes.map(l => ({l, taille: l.petit ? 15 : 23}));
    const mesures = lignes.map(({l, taille}) => l.morceaux.reduce((a, m) => a + chaineLargeur(m.vu !== undefined && m.vu.length > m.t.length ? m.vu : m.t, m.exp ? taille * .62 : taille), 0));
    // (La légende est centrée sous SON chiffre, souvent loin du milieu : le
    // dessin s'élargit pour qu'elle tienne en entier. Pas de flèche devant :
    // elle tombait à gauche, loin du chiffre encadré.)
    const milieuEncadre = largeurs.slice(0, o.encadre).reduce((a, b) => a + b, 0) + (largeurs[o.encadre] || 0) / 2;
    const place = 2 * Math.abs(milieuEncadre - total / 2) + chaineLargeur(o.legende, 15) + 20;
    const W = Math.max(360, total + 40, place, ...mesures.map(m => m + 30));
    let s = "";
    let y = 14;
    let x = (W - total) / 2;
    const yc = y + 34;
    chiffres.forEach((c, i) => {
      const cx = x + largeurs[i] / 2;
      if (i === o.encadre) s += `<rect x="${(cx - 13).toFixed(1)}" y="${yc - 30}" width="26" height="40" rx="5" fill="${T3D.fond}" stroke="${T3D.orange}" stroke-width="3" stroke-dasharray="6 4"/>`;
      if (c.trim()) s += t3Texte(cx, yc, c, {taille: tc, encre: i === o.encadre ? T3D.orange : T3D.encre});
      if (i === o.encadre) s += t3Texte(cx, yc + 32, o.legende, {taille: 15, encre: T3D.orange, poids: 700});
      x += largeurs[i];
    });
    y = yc + 76;
    lignes.forEach(({l, taille}) => {
      if (l.trait) { y += 14; s += `<line x1="30" y1="${y - taille - 14}" x2="${W - 30}" y2="${y - taille - 14}" stroke="${T3D.trait}" stroke-width="2"/>`; }
      const encre = l.petit ? T3D.gris : l.bleu ? T3D.bleu : T3D.encre;
      s += t3Morceaux(o, l.morceaux, W / 2, y, {taille, encre}).s;
      y += l.petit ? 34 : 42;
    });
    const H = y - 12;
    return `<svg class="dc-ligne-scientifique" viewBox="0 0 ${Math.ceil(W)} ${Math.ceil(H)}" role="img" aria-label="${decrireLigneScientifique(o)}">${s}</svg>`;
  }
  function decrireLigneScientifique(o) {
    const ligne = l => l.morceaux.map(m => (chaineEtat(o, m.cache) === "cherche" ? " un nombre à trouver " : m.exp ? ` exposant ${m.vu !== undefined ? m.vu : m.t}` : m.vu !== undefined ? m.vu : m.t)).join("");
    return `${o.ecrit} : le chiffre ${Array.from(String(o.ecrit))[o.encadre]} est encadré, ${o.legende}. ${o.lignes.map(ligne).join(". ")}.`.replace(/\s+/g, " ").replace(/"/g, "");
  }

  // ------------------------------- lot 3e-B (09/12/2026) : la pile de la 3e
  //
  // Les aides des six dernières lignes de « La 3e », comme les planches
  // validées par Gwenaël le 06-07/12 (planche-3e-2, -3, -4) : un dessin fait
  // de blocs empilés, centrés — une ligne de calcul, les deux côtés d'une
  // équation et leurs flèches (« ÷ (−3) » de chaque côté), les facteurs
  // dans leurs boîtes (produit nul), deux colonnes « ou », le tableau à
  // quatre cases, les barres de cases (taux, ratio). Le « ? » bleu : ce
  // que l'élève cherche ; vert : trouvé (J'écris) ; la correction écrit
  // tout. Aucun dessin ne donne la réponse (règle 40).
  //   o : {blocs: [bloc], masque, trouves, fini}
  //   bloc : {ligne: [morceau], ton} | {cotes: {gauche, droite, op}}
  //        | {boites: {facteurs: [[morceau]], fin}} | {colonnes: [[{ligne, ton}]], entre}
  //        | {grille: {coin, haut: [[morceau]], gauche: [[morceau]], cases: [[morceau]], orange: [k]}}
  //        | {barres: {rangees: [{titre, n, valeur, orange: [i], hachure: [i]}], accolade: {rangee, de, a, morceaux}, total}}
  //   morceau : {t, cache, vu, exp} (t3Morceaux)
  const T3P_TONS = Object.freeze({
    fort: {taille: 24, encre: T3D.encre, haut: 40},
    bleu: {taille: 24, encre: T3D.bleu, haut: 40},
    vert: {taille: 19, encre: T3D.vert, haut: 32},
    // (Lot « les dernières aides » : une ligne trouvée, écrite en gros.)
    "vert-fort": {taille: 26, encre: T3D.vert, haut: 42},
    "vert-moyen": {taille: 22, encre: T3D.vert, haut: 36},
    formule: {taille: 34, encre: T3D.bleu, haut: 52},
    "gris-moyen": {taille: 19, encre: T3D.gris, haut: 32},
    "controle-moyen": {taille: 19, encre: T3D.gris, haut: 32},
    orange: {taille: 19, encre: T3D.orange, haut: 32},
    phrase: {taille: 18, encre: T3D.encre, haut: 30},
    gris: {taille: 16, encre: T3D.gris, haut: 28},
    controle: {taille: 16, encre: T3D.gris, haut: 28}
  });
  const t3pTon = ton => T3P_TONS[ton] || T3P_TONS.fort;
  // (La largeur ne dépend pas de ce qui est caché : le dessin garde sa
  // taille d'une étape à l'autre.)
  const t3pLargeur = (morceaux, taille) => morceaux.reduce((a, m) => {
    const t = m.vu !== undefined && String(m.vu).length > String(m.t).length ? m.vu : m.t;
    return a + chaineLargeur(t, m.exp ? taille * .62 : taille);
  }, 0);
  const t3pAvecLoupe = (l) => (l.ton === "controle" || l.ton === "controle-moyen" ? [{t: "🔎 "}, ...l.ligne] : l.ligne);
  function t3pLigne(o, l) {
    const ton = t3pTon(l.ton);
    const morceaux = t3pAvecLoupe(l);
    if (l.frac) return t3pLigneFrac(o, morceaux, ton, l.frac);
    // (Une phrase qui a une fraction, « Soustraire −1/3, c’est ajouter
    // 1/3. » : la fraction s'écrit à la française, jamais avec une barre
    // oblique ; la ligne est plus haute.)
    const texte = morceaux.map(m => m.t).join("");
    if (!morceaux.some(m => m.cache !== undefined || m.exp) && /\d\/\d/.test(texte)) {
      const h = ton.haut + ton.taille;
      return {w: chaineLargeur(texte, ton.taille) + 16, h,
        draw: (cx, y) => chaineTexteSvg(cx, (y + h * .62).toFixed(1), texte, {taille: ton.taille, encre: ton.encre})};
    }
    return {w: t3pLargeur(morceaux, ton.taille) + 16, h: ton.haut,
      draw: (cx, y) => t3Morceaux(o, morceaux, cx, y + ton.haut * .7, {taille: ton.taille, encre: ton.encre}).s};
  }
  // (Lot « les manques du collège » : `frac`, une ligne dont les fractions
  // s'écrivent à la française même avec un « ? » — « 6/8 ? 7/8 » : chaque
  // fraction en deux étages, le « ? » à sa place, bleu puis vert.)
  // (Lot « la seconde complète » : `frac: "x"`, des fractions avec 𝑥 —
  // « 3/𝑥 », « 2(𝑥 + 1)/(𝑥 + 1) », « 𝑥/(𝑥(𝑥 + 2)) » ; les parenthèses
  // du dehors ne s'écrivent pas.)
  const T3P_FRAC_X = /(−?(?:\d*(?:𝑥|\((?:[^()]|\([^()]*\))*\))|\d+)\/(?:\d*𝑥|\d+|\((?:[^()]|\([^()]*\))*\)))/;
  // (Lot « racines d'un seul tenant », relecture Codex du 19/12 :
  // « √2/2 » (T1-2) — la racine reste dans le numérateur, où la page dessine
  // son signe et sa barre ; avant, le « √ » restait seul devant la fraction.)
  function t3pLigneFrac(o, morceaux, ton, sorte = true) {
    const tf = ton.taille * .82;
    const bouts = [];
    morceaux.forEach(m => {
      const etat = chaineEtat(o, m.cache);
      const texte = m.cache === undefined ? m.t : etat === "cherche" ? (t3Ensuite(o, m) || m.vide ? "" : "□") : (m.vu !== undefined ? m.vu : m.t);
      const encre = etat ? chaineCouleur(etat) : m.orange ? T3D.orange : ton.encre;
      // (`den` : le dénominateur est donné, « 3/4 = ?/12 » — le « ? » en haut.)
      if (m.den !== undefined && texte === "□") {
        const num = String(m.vu).split("/")[0];
        bouts.push({t: "", f: ["", "", "?", String(m.den)], encre: ton.encre, cherche: true, largeur: Math.max(num.length, String(m.den).length) * tf * .62 + 10});
        return;
      }
      String(texte).split(sorte === "x" ? T3P_FRAC_X : /(−?√?\d+\/\d+)/).filter(t => t !== "").forEach(t => {
        const f = sorte === "x" ? (() => {
          const m = /^(−?)(\d*(?:𝑥|\((?:[^()]|\([^()]*\))*\))|\d+)\/(\d*𝑥|\d+|\((?:[^()]|\([^()]*\))*\))$/.exec(t);
          return m ? [m[0], m[1], m[2].replace(/^\((.*)\)$/, "$1"), m[3].replace(/^\((.*)\)$/, "$1")] : null;
        })() : /^(−?)(√?\d+)\/(\d+)$/.exec(t);
        const largeur = f ? Math.max(f[2].length, f[3].length) * tf * .62 + 10 + (f[1] ? tf * .7 : 0)
          // (« = 7 ÷ 9 = 0,777… » est plus large que compté : il s'écrivait
          // sur la fraction.)
          : chaineLargeur(t, ton.taille) * (/…/.test(t) ? 1.06 : 1) + (t.match(/…/g) || []).length * ton.taille * .5;
        bouts.push({t, f, encre, largeur});
      });
    });
    const W = bouts.reduce((a, b) => a + b.largeur, 0);
    const h = ton.haut + ton.taille;
    return {w: W + 16, h, draw: (cx, y) => {
      const yb = y + h * .62;
      let x = cx - W / 2;
      let s = "";
      bouts.forEach(b => {
        if (b.f) {
          const dx = b.f[1] ? tf * .7 : 0;
          if (b.f[1]) s += t3Texte(x + tf * .35, yb, "−", {taille: ton.taille, encre: b.encre});
          s += fractionSvg(x + dx + (b.largeur - dx) / 2, yb - ton.taille * .35, b.f[2], b.f[3], {taille: tf, encre: b.encre, cherche: Boolean(b.cherche)});
        } else s += t3Texte(x + b.largeur / 2, yb, b.t, {taille: ton.taille, encre: b.encre});
        x += b.largeur;
      });
      return s;
    }};
  }
  // (Lot « les manques du collège » : le tableau de proportionnalité, deux
  // lignes ; des flèches courbes au-dessus (ligne du haut) et au-dessous
  // (ligne du bas) d'une colonne à l'autre, l'opération écrite sur la
  // flèche — la même en haut et en bas. Le « ? » de la réponse dans sa case.)
  //   t : {colonnes: [{h: [morceau], b: [morceau]}], fleches: [{de, a, op: [morceau], haut}]}
  // (Prototype CM1-CM2, 15/12 : la double droite graduée — les quantités
  // en haut, ce qu'elles donnent en bas, à la même place ; les écarts
  // proportionnels, 0 en face de 0 ; des graduations d'une unité quand le
  // haut ne dépasse pas 20.)
  function t3pDouble(o, d) {
    const taille = 25;
    const L = 330;
    const g = 46;
    const max = Math.max(...d.points.map(p => p.v));
    const fl = d.fleches || [];
    const nh = fl.filter(f => f.haut).length;
    const nb = fl.filter(f => !f.haut).length;
    const mh = nh ? 30 + 22 * nh : 14;
    const mb = nb ? 30 + 22 * nb : 14;
    const ecart = 60;
    return {w: L + g + 60, h: mh + 30 + ecart + 30 + mb, draw: (cx, y0) => {
      const x0 = cx - (L + g) / 2 + g;
      const X = v => x0 + (v / max) * L;
      const yH = y0 + mh + 30;
      const yB = yH + ecart;
      const n = v => v.toFixed(1);
      let s = "";
      [[yH, d.haut], [yB, d.bas]].forEach(([y, u]) => {
        s += `<line x1="${n(x0)}" y1="${y}" x2="${n(x0 + L + 16)}" y2="${y}" stroke="${T3D.encre}" stroke-width="2.2"/>`
          + `<path d="M ${n(x0 + L + 8)} ${y - 6} L ${n(x0 + L + 18)} ${y} L ${n(x0 + L + 8)} ${y + 6}" fill="none" stroke="${T3D.encre}" stroke-width="2.2" stroke-linejoin="round"/>`
          + t3Texte(x0 - 30, y + 6, u, {taille: 18, encre: T3D.gris, poids: 700});
        if (max <= 20) for (let v = 1; v <= max; v += 1) s += `<line x1="${n(X(v))}" y1="${y - 5}" x2="${n(X(v))}" y2="${y + 5}" stroke="${T3D.gris}" stroke-width="1.2"/>`;
      });
      const pres = Math.min(...d.points.map(p => X(p.v) - x0)) < 34;
      [{v: 0, h: pres ? [] : [{t: "0"}], b: pres ? [] : [{t: "0"}], zero: true}, ...d.points].forEach(p => {
        const x = X(p.v);
        s += `<line x1="${n(x)}" y1="${yH - 9}" x2="${n(x)}" y2="${yH + 9}" stroke="${T3D.encre}" stroke-width="2.4"/>`
          + `<line x1="${n(x)}" y1="${yB - 9}" x2="${n(x)}" y2="${yB + 9}" stroke="${T3D.encre}" stroke-width="2.4"/>`
          + `<line x1="${n(x)}" y1="${yH + 14}" x2="${n(x)}" y2="${yB - 14}" stroke="${T3D.gris}" stroke-width="1.2" stroke-dasharray="3 4"/>`
          + auPas(o, (p.pas || [])[0], t3Morceaux(o, p.h, x, yH - 15, {taille: p.zero ? 17 : taille, encre: p.zero ? T3D.gris : T3D.encre}).s)
          + auPas(o, (p.pas || [])[1], t3Morceaux(o, p.b, x, yB + 33, {taille: p.zero ? 17 : taille, encre: p.zero ? T3D.gris : T3D.encre}).s, "dc-fl-bout");
      });
      fl.forEach(f => {
        if (plusTard(o, f.pas)) return;
        const xa = X(d.points[f.de].v);
        const xb = X(d.points[f.a].v);
        const dir = xb > xa ? 1 : -1;
        const x1 = xa + dir * 8;
        const x2 = xb - dir * 8;
        const rang = fl.filter(g => g.haut === f.haut).indexOf(f);
        const yb = f.haut ? yH - 38 - rang * 22 : yB + 42 + rang * 22;
        const sens = f.haut ? -1 : 1;
        const yc = yb + sens * Math.min(26, 10 + Math.abs(x2 - x1) / 6);
        s += `<path${seTrace(o, f.pas)} d="M ${n(x1)} ${yb} Q ${n((x1 + x2) / 2)} ${n(yc)} ${n(x2)} ${yb}" fill="none" stroke="${T3F.couleur}" stroke-width="2.2" stroke-linecap="round"/>`;
        const tx = x2 - (x1 + x2) / 2;
        const ty = yb - yc;
        const tl = Math.hypot(tx, ty) || 1;
        const ux = tx / tl;
        const uy = ty / tl;
        const ah = 7;
        const bx = x2 - ux * ah;
        const by = yb - uy * ah;
        s += auPas(o, f.pas, `<path d="M ${n(bx - uy * ah * .7)} ${n(by + ux * ah * .7)} L ${n(x2)} ${n(yb)} L ${n(bx + uy * ah * .7)} ${n(by - ux * ah * .7)}" fill="none" stroke="${T3F.couleur}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
          + t3Morceaux(o, f.op, (x1 + x2) / 2, f.haut ? (yb + yc) / 2 - 8 : (yb + yc) / 2 + 22, {taille: 18, encre: T3F.couleur}).s, "dc-fl-bout");
      });
      return s;
    }};
  }
  function t3pTableau(o, t) {
    const taille = 22;
    const cw = Math.max(70, ...t.colonnes.map(c => Math.max(t3pLargeur(c.h, taille), t3pLargeur(c.b, taille)) + 26));
    const ch = 48;
    const nc = t.colonnes.length;
    const fl = t.fleches || [];
    const mh = fl.some(f => f.haut) ? 46 : 8;
    // (« ÷ 2 » sous la flèche : la phrase d'après ne le touche pas.)
    const mb = fl.some(f => !f.haut) ? 60 : 8;
    return {w: cw * nc + 40, h: mh + 2 * ch + mb, draw: (cx, y0) => {
      const x0 = cx - cw * nc / 2;
      const y = y0 + mh;
      let s = "";
      t.colonnes.forEach((c, i) => {
        [c.h, c.b].forEach((m, j) => {
          const x = x0 + cw * i;
          const yy = y + ch * j;
          s += `<rect x="${x.toFixed(1)}" y="${yy}" width="${cw}" height="${ch}" fill="#fff" stroke="${T3D.encre}" stroke-width="2"/>`
            + auPas(o, (c.pas || [])[j], t3Morceaux(o, m, x + cw / 2, yy + 32, {taille}).s, j || (c.pas || [])[1] === undefined ? "dc-fl-bout" : "dc-vient");
        });
      });
      fl.forEach(f => {
        if (plusTard(o, f.pas)) return;
        const xa = x0 + cw * f.de + cw / 2 + 8;
        const xb = x0 + cw * f.a + cw / 2 - 8;
        const yb = f.haut ? y - 4 : y + 2 * ch + 4;
        const sens = f.haut ? -1 : 1;
        const yc = yb + sens * 30;
        const n = v => v.toFixed(1);
        s += `<path${seTrace(o, f.pas)} d="M ${n(xa)} ${yb} Q ${n((xa + xb) / 2)} ${n(yc)} ${n(xb)} ${yb}" fill="none" stroke="${T3F.couleur}" stroke-width="2.2" stroke-linecap="round"/>`;
        // La pointe, posée sur la tangente d'arrivée.
        const tx = xb - (xa + xb) / 2;
        const ty = yb - yc;
        const tl = Math.hypot(tx, ty) || 1;
        const ux = tx / tl;
        const uy = ty / tl;
        const ah = 7;
        const bx = xb - ux * ah;
        const by = yb - uy * ah;
        s += auPas(o, f.pas, `<path d="M ${n(bx - uy * ah * .7)} ${n(by + ux * ah * .7)} L ${n(xb)} ${n(yb)} L ${n(bx + uy * ah * .7)} ${n(by - ux * ah * .7)}" fill="none" stroke="${T3F.couleur}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
          + t3Morceaux(o, f.op, (xa + xb) / 2, f.haut ? yc + 2 : yc + 12, {taille: 18, encre: T3F.couleur}).s, "dc-fl-bout");
      });
      return s;
    }};
  }
  // Les deux côtés : « −3𝑥 = 12 », deux flèches et « ÷ (−3) » de chaque côté.
  function t3pCotes(o, c) {
    const taille = 28;
    const wg = t3pLargeur(c.gauche, taille);
    const wd = t3pLargeur(c.droite, taille);
    const wp = chaineLargeur(c.op, 18) + 26;
    const demi = Math.max(wg, wd, wp + 50) + 20;
    return {w: 2 * demi + 20, h: 112, draw: (cx, y) => {
      let s = t3Morceaux(o, c.gauche, cx - 14 - wg / 2, y + 32, {taille}).s
        + t3Texte(cx, y + 32, "=", {taille})
        + t3Morceaux(o, c.droite, cx + 14 + wd / 2, y + 32, {taille}).s;
      const fleche = (xf, xp) => `<line x1="${xf.toFixed(1)}" y1="${y + 46}" x2="${xf.toFixed(1)}" y2="${y + 96}" stroke="${T3D.orange}" stroke-width="2.6"/>`
        + `<path d="M${(xf - 6).toFixed(1)} ${y + 89} l6 8 l6 -8" fill="none" stroke="${T3D.orange}" stroke-width="2.6"/>`
        + `<rect x="${(xp - wp / 2).toFixed(1)}" y="${y + 57}" width="${wp.toFixed(1)}" height="28" rx="14" fill="#fff" stroke="${T3D.orange}" stroke-width="2"/>`
        + t3Texte(xp, y + 77, c.op, {taille: 18, encre: T3D.orange});
      s += fleche(cx - 24 - Math.min(wg, 60) / 2, cx - 34 - Math.min(wg, 60) / 2 - wp / 2 - 8) + fleche(cx + 24 + Math.min(wd, 60) / 2, cx + 34 + Math.min(wd, 60) / 2 + wp / 2 + 8);
      return s;
    }};
  }
  // Lot « ajouts de la 3e » (09/12/2026, planche validée par Gwenaël le
  // 09/12, « les flèches des 2 côtés comme dans SPLAT ») : les lignes d'une
  // équation alignées sur « = », et entre deux lignes, une flèche arrondie de
  // chaque côté avec la même opération (« − 5𝑥 » | « − 5𝑥 »). Le dessin de
  // la flèche est celui de SPLAT (splat_equations.html, drawOperationArrow) :
  // un arc qui bombe vers l'extérieur, la pointe posée sur la tangente
  // d'arrivée, l'étiquette sans cadre ; toutes les flèches d'un côté ont la
  // même abscisse. Sans plateau (l'élève qui veut les taches va dans SPLAT).
  //   f : {lignes: [{g: [morceau], d: [morceau]}], ops: [{g, d} | {note} | null], signe}
  // (Lot « retouches », v24 : les étiquettes des flèches un peu plus grandes
  // et moins grasses — 19 px, graisse 700 au lieu de 17 px, 800 — et le ÷ de
  // la police SignesNets : « ÷ (−5) » ne ressemble plus à « + 5 ».)
  const T3F = Object.freeze({taille: 24, pas: 46, note: 24, etiquette: 19, ecart: 17, poidsEtiquette: 700, marge: 10, couleur: "#b45309"});
  // (« On te montre » avance pas à pas : dans un bloc, `pas` dit l'étape où
  // arrive chaque ligne, chaque nombre trouvé.)
  function t3pFleches(o, f) {
    const pas = f.pas || [];
    const wg = f.lignes.map(l => t3pLargeur(l.g, T3F.taille));
    const wd = f.lignes.map(l => t3pLargeur(l.d, T3F.taille));
    const ops = f.ops || [];
    const bulge = Math.round(T3F.etiquette * .9);
    const we = Math.max(0, ...ops.filter(op => op && !op.note).map(op => Math.max(chaineLargeur(op.g, T3F.etiquette), chaineLargeur(op.d, T3F.etiquette))));
    // (Lot « taper dans le dessin » : `tape`, les nombres cherchés dans des
    // cases — un peu plus de place avant les flèches.)
    const tape = Boolean(o.tape) && o.masque;
    const demiG = Math.max(...wg) + T3F.ecart + T3F.marge + (tape ? 16 : 0);
    const demiD = Math.max(...wd) + T3F.ecart + T3F.marge + (tape ? 16 : 0);
    const demi = Math.max(demiG, demiD) + bulge + 6 + we;
    const ys = [];
    let y = T3F.taille + 6;
    f.lignes.forEach((_, i) => { ys.push(y); y += T3F.pas + (ops[i] && ops[i].note ? T3F.note : 0); });
    const h = ys[ys.length - 1] + 14;
    return {w: 2 * demi + 20, h, draw: (cx, y0) => {
      let s = "";
      // (Chaque membre collé au « = » : sa largeur telle qu'on la voit, un
      // « ? » compris.)
      // (Un nombre cherché seul garde sa place : « 𝑥 = 33 », tapé, touchait le « = ».)
      const vue = morceaux => morceaux.reduce((a, m) => a + chaineLargeur(m.cache === undefined ? m.t : chaineEtat(o, m.cache) === "cherche" && !o.pointEnCours && morceaux.length > 1 ? "?" : (m.vu !== undefined ? m.vu : m.t), T3F.taille), 0);
      // (Lot « un seul ? dans les flèches » : un nombre pas encore atteint,
      // `ensuite`, est une case vide à bord gris, comme dans l'escalier.)
      // (Le sens d'une inéquation, au milieu : une case plus étroite, et la
      // case du nombre un peu plus loin, pour qu'elles ne se touchent pas.)
      // (La classe : sansCaseAutourDuPoint laisse cette case après « 𝑥 = ».)
      const caseVide = (morceaux, xc, yy, w = 38) => (!o.sansVide && morceaux.length === 1 && chaineEtat(o, morceaux[0].cache) === "cherche" && t3Ensuite(o, morceaux[0])
        ? `<rect class="dc-vide-ensuite" x="${(xc - w / 2).toFixed(1)}" y="${(yy - T3F.taille + 1).toFixed(1)}" width="${w}" height="${T3F.taille + 8}" rx="7" fill="#fff" stroke="#9fb6c6" stroke-width="2"/>` : "");
      // (Taper dans l'équation, planche 12 validée par Gwenaël le 11/12 : le
      // nombre cherché maintenant est la case où l'on écrit ; un nombre
      // trouvé reste dans sa case, en vert ; donné, sans vert.)
      const enCase = morceaux => {
        if (!tape || morceaux.length !== 1 || !Number.isInteger(morceaux[0].cache) || morceaux[0].exp) return "";
        const m = morceaux[0];
        const etat = chaineEtat(o, m.cache);
        if (etat === "cherche") return t3Ensuite(o, m) || m.vide ? "" : "ici";
        return etat === "trouve" ? "trouve" : (o.connus || []).includes(m.cache) ? "donne" : "";
      };
      const dansCase = (morceaux, cote, yy) => {
        const sorte = enCase(morceaux);
        const m = morceaux[0];
        const lu = m.vu !== undefined ? m.vu : m.t;
        const w = Math.max(46, chaineLargeur(lu, T3F.taille) + 20);
        const h = T3F.taille + 10;
        const x = cote === "d" ? cx + T3F.ecart - 2 : cx - T3F.ecart + 2 - w;
        const y = yy - T3F.taille + 0;
        if (sorte === "ici") return caseATaper(x, y, w, h, T3F.taille);
        const [fond, bord, encre] = sorte === "trouve" ? ["#e5f7eb", T3D.vert, T3D.vert] : ["#f4f7fb", "#5b7286", T3D.encre];
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="8" fill="${fond}" stroke="${bord}" stroke-width="2.5"/>`
          + t3Texte(x + w / 2, yy + 1, lu, {taille: T3F.taille, encre});
      };
      f.lignes.forEach((l, i) => {
        const yy = y0 + ys[i];
        if (pas[i] !== undefined) {
          s += auPas(o, pas[i], t3Morceaux(o, l.g, cx - T3F.ecart - vue(l.g) / 2, yy, {taille: T3F.taille}).s
            + (l.s ? t3Morceaux(o, l.s, cx, yy, {taille: T3F.taille}).s : t3Texte(cx, yy, f.signe || "=", {taille: T3F.taille}))
            + t3Morceaux(o, l.d, cx + T3F.ecart + vue(l.d) / 2, yy, {taille: T3F.taille}).s);
          return;
        }
        if (tape && !l.s && (enCase(l.g) || enCase(l.d))) {
          s += (enCase(l.g) ? dansCase(l.g, "g", yy) : t3Morceaux(o, l.g, cx - T3F.ecart - vue(l.g) / 2, yy, {taille: T3F.taille}).s)
            + t3Texte(cx, yy, f.signe || "=", {taille: T3F.taille})
            + (enCase(l.d) ? dansCase(l.d, "d", yy) : t3Morceaux(o, l.d, cx + T3F.ecart + vue(l.d) / 2, yy, {taille: T3F.taille}).s);
          return;
        }
        s += caseVide(l.g, cx - T3F.ecart - 19, yy) + (l.s ? caseVide(l.d, cx + T3F.ecart + 19, yy, 30) + caseVide(l.s, cx, yy, 26) : caseVide(l.d, cx + T3F.ecart + 19, yy));
        s += t3Morceaux(o, l.g, cx - T3F.ecart - vue(l.g) / 2, yy, {taille: T3F.taille}).s
          + (l.s ? t3Morceaux(o, l.s, cx, yy, {taille: T3F.taille}).s : t3Texte(cx, yy, f.signe || "=", {taille: T3F.taille}))
          + t3Morceaux(o, l.d, cx + T3F.ecart + vue(l.d) / 2, yy, {taille: T3F.taille}).s;
      });
      const xl = cx - demiG;
      const xr = cx + demiD;
      const ah = Math.round(T3F.etiquette * .345) + 1;
      const trait = d => `<path d="${d}" fill="none" stroke="${T3F.couleur}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
      const fleche = (x, y1, y2, dir) => {
        const ym = (y1 + y2) / 2;
        const tx = -dir * bulge;
        const ty = y2 - ym;
        const tl = Math.hypot(tx, ty) || 1;
        const ux = tx / tl;
        const uy = ty / tl;
        const bx = x - ux * ah;
        const by = y2 - uy * ah;
        const n = v => v.toFixed(1);
        return trait(`M ${n(x)} ${n(y1)} Q ${n(x + dir * bulge)} ${n(ym)} ${n(x)} ${n(y2)}`)
          + trait(`M ${n(bx - uy * ah * .7)} ${n(by + ux * ah * .7)} L ${n(x)} ${n(y2)} L ${n(bx + uy * ah * .7)} ${n(by - ux * ah * .7)}`);
      };
      ops.forEach((op, i) => {
        if (!op || i + 1 >= f.lignes.length) return;
        const y1 = y0 + ys[i] - 14;
        const y2 = y0 + ys[i + 1] - 14;
        if (op.note) { s += auPas(o, pas[i + 1], t3Texte(cx, y0 + ys[i] + 21, op.note, {taille: 15, encre: T3D.vert})); return; }
        const ym = (y1 + y2) / 2;
        s += auPas(o, pas[i + 1], fleche(xl, y1, y2, -1) + fleche(xr, y1, y2, 1)
          + t3Texte(xl - bulge - 4, ym + 6, op.g, {taille: T3F.etiquette, encre: T3F.couleur, ancre: "end", poids: T3F.poidsEtiquette})
          + t3Texte(xr + bulge + 4, ym + 6, op.d, {taille: T3F.etiquette, encre: T3F.couleur, ancre: "start", poids: T3F.poidsEtiquette}));
      });
      return s;
    }};
  }
  // Les facteurs dans leurs boîtes : « (𝑥 − 3) × (𝑥 + 4) = 0 ».
  function t3pBoites(o, b) {
    const taille = 22;
    const ws = b.facteurs.map(m => t3pLargeur(m, taille) + 24);
    const wx = 40;
    const wfin = chaineLargeur(b.fin, taille) + 14;
    const total = ws.reduce((a, w) => a + w, 0) + wx * (ws.length - 1) + wfin;
    return {w: total + 20, h: 62, draw: (cx, y) => {
      let x = cx - total / 2;
      let s = "";
      ws.forEach((w, i) => {
        if (i) { s += t3Texte(x + wx / 2, y + 38, "×", {taille: 24, poids: 500}); x += wx; }
        s += `<rect x="${x.toFixed(1)}" y="${y + 8}" width="${w.toFixed(1)}" height="44" rx="10" fill="#fff" stroke="${T3D.orange}" stroke-width="2.6"/>`
          + t3Morceaux(o, b.facteurs[i], x + w / 2, y + 38, {taille}).s;
        x += w;
      });
      s += t3Texte(x + wfin / 2 + 4, y + 38, b.fin, {taille: 24});
      return s;
    }};
  }
  // (Lot « retouches », v24, choix de Gwenaël du 10/12, proposition A :
  // « deux nombres ont le même carré ».) Le carré en haut (81), deux cases
  // dessous (un positif, un négatif), une flèche « au carré » de chaque
  // case vers le carré. Un seul « ? » : le premier nombre cherché (le
  // carré, puis le positif, puis le négatif) ; les cases d'après restent
  // vides (bord gris), jamais deux « ? » de valeurs différentes.
  //   m : {carre: [morceau], cases: [[morceau], [morceau]], noms, fleche}
  function t3pMemeCarre(o, m) {
    const taille = 24;
    const W = 340;
    const h = 196;
    return {w: W, h, draw: (cx, y) => {
      const lus = [m.carre, ...m.cases].map(ms => ms[0]);
      const etats = lus.map(x => chaineEtat(o, x.cache));
      const premier = etats.indexOf("cherche");
      const boite = (x, yb, w, i, fond) => {
        const etat = etats[i];
        const vide = etat === "cherche" && i !== premier;
        const bord = etat === "trouve" ? T3D.vert : vide ? "#9fb6c6" : T3D.bleu;
        const remplissage = etat === "trouve" ? "#e5f7eb" : etat === "cherche" ? "#fff" : fond;
        let r = `<rect x="${(x - w / 2).toFixed(1)}" y="${yb}" width="${w}" height="44" rx="9" fill="${remplissage}" stroke="${bord}" stroke-width="${vide ? 2 : 2.6}"/>`;
        if (!vide) r += t3Morceaux(o, [lus[i]], x, yb + 31, {taille}).s;
        else {
          // (V9 : la case vide recopie ce que l'élève tape.)
          const miroir = Array.isArray(o.miroirsDe) ? o.miroirsDe.find(z => z.cache === lus[i].cache) : null;
          if (miroir) r += `<text class="dc-miroir" data-case="${miroir.case}" data-vide="" x="${x.toFixed(1)}" y="${yb + 31}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${T3D.bleu}"></text>`;
        }
        return r;
      };
      const xg = cx - 118;
      const xd = cx + 118;
      const yh = y + 8;
      const yb = y + 108;
      let s = boite(cx, yh, 76, 0, "#eaf2ff") + boite(xg, yb, 76, 1, "#fff") + boite(xd, yb, 76, 2, "#fff");
      const trait = d => `<path d="${d}" fill="none" stroke="${T3F.couleur}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
      const fleche = (x1, y1, x2, y2) => {
        const a = Math.atan2(y2 - y1, x2 - x1);
        const p = 10;
        const n = v => v.toFixed(1);
        return trait(`M ${n(x1)} ${n(y1)} L ${n(x2)} ${n(y2)}`)
          + trait(`M ${n(x2 - p * Math.cos(a - .5))} ${n(y2 - p * Math.sin(a - .5))} L ${n(x2)} ${n(y2)} L ${n(x2 - p * Math.cos(a + .5))} ${n(y2 - p * Math.sin(a + .5))}`);
      };
      s += fleche(xg + 12, yb - 4, cx - 42, yh + 40) + fleche(xd - 12, yb - 4, cx + 42, yh + 40);
      s += t3Texte(cx - 92, yh + 58, m.fleche, {taille: 17, encre: T3F.couleur, poids: 700, ancre: "end"})
        + t3Texte(cx + 92, yh + 58, m.fleche, {taille: 17, encre: T3F.couleur, poids: 700, ancre: "start"});
      s += t3Texte(xg, yb + 70, m.noms[0], {taille: 16, encre: T3D.gris, poids: 700})
        + t3Texte(xd, yb + 70, m.noms[1], {taille: 16, encre: T3D.gris, poids: 700});
      return s;
    }};
  }
  // Deux colonnes, « ou » entre les deux.
  function t3pColonnes(o, c) {
    const cols = c.colonnes.map(lignes => lignes.map(l => t3pLigne(o, l)));
    const wc = Math.max(...cols.flat().map(l => l.w), 120);
    const h = Math.max(...cols.map(lignes => lignes.reduce((a, l) => a + l.h, 0)));
    return {w: 2 * wc + 60, h: h + 6, draw: (cx, y) => {
      let s = t3Texte(cx, y + 26, c.entre || "ou", {taille: 19, encre: T3D.gris, poids: 700});
      cols.forEach((lignes, i) => {
        let yy = y;
        const x = cx + (i ? 1 : -1) * (wc / 2 + 30);
        lignes.forEach(l => { s += l.draw(x, yy); yy += l.h; });
      });
      return s;
    }};
  }
  // Le tableau : le coin « × », les termes en haut et à gauche (gris clair),
  // les produits dans les cases ; `orange` : les cases qui vont ensemble.
  function t3pGrille(o, g) {
    // (Lot « les dernières aides », planche 28 : `serre` — la colonne des
    // titres à sa largeur, les autres étroites : le tableau s'écrit plus
    // gros à l'écran.)
    const taille = g.serre ? 24 : 21;
    const tout = [...g.haut, ...g.gauche, ...g.cases];
    const cw = g.serre ? Math.max(52, ...[...g.haut, ...g.cases].map(m => t3pLargeur(m, taille) + 16)) : Math.max(88, ...tout.map(m => t3pLargeur(m, taille) + 18));
    const cw0 = g.serre ? Math.max(cw, ...[...g.gauche, [{t: g.coin || "×"}]].map(m => t3pLargeur(m, taille) + 18)) : cw;
    const ch = g.serre ? 50 : 46;
    const nl = g.gauche.length;
    const nc = g.haut.length;
    // (Lot « ajouts de la 3e » : `titre`, le calcul écrit au-dessus de son
    // tableau — « −4(2𝑥 + 3) ».)
    const ht = g.titre ? 34 : 0;
    const large = cw0 + cw * nc;
    return {w: Math.max(large, g.titre ? t3pLargeur(g.titre, taille) : 0) + 20, h: ch * (nl + 1) + 10 + ht, draw: (cx, y0) => {
      const x0 = cx - large / 2;
      const y = y0 + ht;
      let s = g.titre ? t3Morceaux(o, g.titre, cx, y0 + 25, {taille}).s : "";
      const pas = g.pas || {};
      const cel = (i, j, morceaux, {tete = false, orange = false, quand} = {}) => {
        const lc = i === 0 ? cw0 : cw;
        const x = x0 + (i === 0 ? 0 : cw0 + (cw * (i - 1)));
        const yy = y + ch * j;
        s += `<rect x="${x.toFixed(1)}" y="${yy}" width="${lc}" height="${ch}" fill="${tete ? "#f3f6fa" : orange ? T3D.fond : "#fff"}" stroke="${T3D.encre}" stroke-width="2"/>`
          + auPas(o, quand, t3Morceaux(o, morceaux, x + lc / 2, yy + 31 + (ch - 46) / 2, {taille, encre: orange ? T3D.orange : T3D.encre}).s);
      };
      // (Un coin vide, `coin: ""` : des coordonnées, pas une multiplication.)
      cel(0, 0, [{t: g.coin === undefined ? "×" : g.coin}], {tete: true});
      const trouvee = m => (m.some(x => x.cache !== undefined) ? pas.tetes : undefined);
      g.haut.forEach((m, i) => cel(i + 1, 0, m, {tete: true, quand: trouvee(m)}));
      g.gauche.forEach((m, j) => {
        cel(0, j + 1, m, {tete: true, quand: trouvee(m)});
        g.haut.forEach((_, i) => { const k = j * nc + i; cel(i + 1, j + 1, g.cases[k], {orange: (g.orange || []).includes(k), quand: Array.isArray(pas.cases) ? pas.cases[k] : pas.cases}); });
      });
      return s;
    }};
  }
  // Les barres de cases : une rangée par ligne (son titre au-dessus, ou à
  // gauche), des cases égales ; `orange` : les cases en plus ; `hachure` :
  // les cases enlevées ; une accolade sous des cases (« ? % »), ou une
  // accolade à droite de toutes les rangées (« 30 en tout »).
  function t3pBarres(o, b) {
    const cw0 = b.largeurCase || (Math.max(...b.rangees.map(r => r.n)) > 10 ? 22 : 54);
    const nmax = Math.max(...b.rangees.map(r => r.n));
    // (Lot « les manques du collège » : `egales`, des rangées de même
    // longueur — l'unité — coupées en parts différentes, « 3/5 et 3/8 ».)
    const cwDe = r => (b.egales ? nmax * cw0 / r.n : cw0);
    const cw = cw0;
    const gauche = b.titresAGauche ? Math.max(...b.rangees.map(r => chaineLargeur(r.titre, 18))) + 16 : 0;
    const droite = b.total ? chaineLargeur(b.total, 19) + 50 : 0;
    const hr = b.haute ? b.haute + 16 : b.titresAGauche ? 56 : 80;
    const acc = b.accolade ? 54 : 0;
    const wbarres = nmax * cw;
    const W = Math.max(gauche + wbarres + droite, ...b.rangees.map(r => (b.titresAGauche ? 0 : 2 * chaineLargeur(r.titre, 17) - wbarres - droite))) + 20; // (le titre part du bord de la barre, elle-même au milieu)
    return {w: W, h: hr * b.rangees.length + acc + 6, draw: (cx, y) => {
      const x0 = cx - (gauche + wbarres + droite) / 2 + gauche;
      let s = "";
      const pas = b.pas || {};
      const id = `dc-t3-hachure-${(compteurT3 += 1)}`;
      s += `<defs><pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="${T3D.gris}" stroke-width="2"/></pattern></defs>`;
      b.rangees.forEach((r, j) => {
        const yr = y + j * hr + (b.titresAGauche ? 8 : 30);
        // (Lot « aides concrètes » : une fraction s'écrit avec sa barre.)
        const frac = b.titresAGauche && /^(\d+)\/(\d+)$/.exec(r.titre);
        if (frac) {
          const wf = Math.max(chaineLargeur(frac[1], 18), chaineLargeur(frac[2], 18)) + 6;
          const xf = x0 - 12 - wf / 2;
          s += t3Texte(xf, yr + (b.haute || 40) / 2 - 5, frac[1], {taille: 18}) + `<line x1="${(xf - wf / 2).toFixed(1)}" y1="${yr + (b.haute || 40) / 2 + 1}" x2="${(xf + wf / 2).toFixed(1)}" y2="${yr + (b.haute || 40) / 2 + 1}" stroke="${T3D.encre}" stroke-width="2"/>` + t3Texte(xf, yr + (b.haute || 40) / 2 + 18, frac[2], {taille: 18});
        } else if (b.titresAGauche) s += t3Texte(x0 - 12, yr + (b.haute || 40) / 2 + 7, r.titre, {taille: 18, ancre: "end"});
        else s += t3Morceaux(o, [{t: r.titre}], x0 + chaineLargeur(r.titre, 17) / 2, yr - 8, {taille: 17}).s;
        const cr = cwDe(r);
        for (let i = 0; i < r.n; i += 1) {
          const orange = (r.orange || []).includes(i);
          const hachure = (r.hachure || []).includes(i);
          s += `<rect x="${(x0 + i * cr).toFixed(1)}" y="${yr}" width="${cr.toFixed(1)}" height="${b.haute || 40}" fill="${hachure ? `url(#${id})` : orange ? T3D.fond : "#fff"}" stroke="${orange || hachure ? T3D.orange : T3D.encre}" stroke-width="2"/>`;
          // (Comparer des fractions, Gwenaël, 23/12/2026 : « 1/4 » dans chaque part.)
          if (r.part) s += r.part[1] === 1 ? t3Texte(x0 + i * cr + cr / 2, yr + b.haute / 2 + 8, "1", {taille: 21, encre: orange ? T3D.orange : T3D.encre})
            : fractionSvg(x0 + i * cr + cr / 2, yr + b.haute / 2, r.part[0], r.part[1], {taille: cr < 28 ? 13 : cr < 34 ? 14 : 17, dans: cr, encre: orange ? "#8a3a05" : T3D.encre});
          if (r.valeur && cr >= 40) s += auPas(o, pas.valeur, t3Morceaux(o, r.valeur, x0 + i * cr + cr / 2, yr + 28, {taille: 19, encre: orange ? T3D.orange : T3D.encre}).s);
        }
      });
      if (b.accolade) {
        const a = b.accolade;
        const yr = y + a.rangee * hr + (b.titresAGauche ? 8 : 30) + 44;
        const xa = x0 + a.de * cw + 3;
        const xb = x0 + (a.a + 1) * cw - 3;
        const m = (xa + xb) / 2;
        s += auPas(o, pas.accolade, `<path d="M${xa.toFixed(1)} ${yr} q0 8 8 8 L${(m - 6).toFixed(1)} ${yr + 8} q6 0 6 8 q0 -8 6 -8 L${(xb - 8).toFixed(1)} ${yr + 8} q8 0 8 -8" fill="none" stroke="${T3D.orange}" stroke-width="2.6"/>`
          + t3Morceaux(o, a.morceaux, m, yr + 40, {taille: 20, encre: T3D.orange}).s);
      }
      if (b.total) {
        const ya = y + (b.titresAGauche ? 8 : 30);
        const yb = y + (b.rangees.length - 1) * hr + (b.titresAGauche ? 8 : 30) + 40;
        const xt = x0 + wbarres + 12;
        const m = (ya + yb) / 2;
        s += `<path d="M${xt} ${ya} q10 0 10 10 L${xt + 10} ${(m - 8).toFixed(1)} q0 8 8 8 q-8 0 -8 8 L${xt + 10} ${(yb - 10).toFixed(1)} q0 10 -10 10" fill="none" stroke="${T3D.orange}" stroke-width="2.6"/>`
          + t3Texte(xt + 26, m + 7, b.total, {taille: 19, encre: T3D.orange, ancre: "start"});
      }
      return s;
    }};
  }
  // (Lot « la seconde » : la droite graduée.) Des CROIX, jamais des ronds
  // (choix de Gwenaël, 09/12) ; les nombres sous la droite ; des ponts (un
  // arc orange et sa longueur au-dessus) ; des crochets verts, l'intervalle
  // en vert épais.
  //   d : {de, a, croix: [{v, ton, nom}], ponts: [{de, a, nom}], crochets: [b1, b2]}
  // (Lot « les manques du collège » : `reperes` [{v, nom, ton}], des nombres
  // sous un trait plus long, sans croix — les deux unités de l'arrondi, en
  // rouge ; `pointilles` [{v, nom}], le milieu en pointillé, son nombre en
  // dessous, comme les repères (au-dessus, il gênait celui de la croix) ;
  // une croix `haut` a son nombre au-dessus.)
  const T3P_ENCRES = Object.freeze({fort: T3D.encre, orange: T3D.orange, bleu: T3D.bleu, gris: T3D.gris, vert: T3D.vert, rouge: "#c62828"});
  function t3pDroite(o, d) {
    const n = Math.max(1, d.a - d.de);
    const u = o.une ? Math.max(14, Math.min(44, Math.floor(400 / n))) : Math.max(16, Math.min(44, Math.floor(620 / n)));
    // (Lot « les dernières aides », planche 28 : `gros`, une droite graduée
    // de demi en demi, écrite en gros — 14 px au moins sur un téléphone.)
    const taille = d.gros ? 27 : u < 26 && !o.une ? 16 : 19;
    const ponts = d.ponts || [];
    const enHaut = (d.croix || []).some(c => c.haut);
    const deuxEnHaut = (d.croix || []).filter(c => c.haut).length > 1;
    const haut = (ponts.length ? 52 : deuxEnHaut ? 62 : enHaut ? 40 : 14) + (d.gros ? 12 : 0);
    const yl = haut + 8;
    const w = n * u + 56;
    return {w: w + 10, h: yl + (d.gros ? 56 : 44), draw: (cx, y0) => {
      const x0 = cx - (n * u) / 2;
      const X = v => x0 + (v - d.de) * u;
      const y = y0 + yl;
      const n1 = v => v.toFixed(1);
      let s = "";
      if (d.crochets && !plusTard(o, d.pasCrochets)) {
        const [b1, b2] = d.crochets;
        s += `<line${arrive(o, d.pasCrochets) ? ' class="dc-fl-bout"' : ""} x1="${n1(X(b1))}" y1="${y}" x2="${n1(X(b2))}" y2="${y}" stroke="${T3D.vert}" stroke-width="7" stroke-linecap="butt" opacity=".55"/>`;
      }
      s += `<line x1="${n1(x0 - 14)}" y1="${y}" x2="${n1(x0 + n * u + 18)}" y2="${y}" stroke="${T3D.encre}" stroke-width="2.2"/>`
        + `<path d="M ${n1(x0 + n * u + 10)} ${y - 6} L ${n1(x0 + n * u + 20)} ${y} L ${n1(x0 + n * u + 10)} ${y + 6}" fill="none" stroke="${T3D.encre}" stroke-width="2.2" stroke-linejoin="round"/>`;
      for (let v = d.de; v <= d.a; v += 1) {
        const t = v === 0 ? 9 : 5;
        s += `<line x1="${n1(X(v))}" y1="${y - t}" x2="${n1(X(v))}" y2="${y + t}" stroke="${v === 0 ? T3D.encre : T3D.gris}" stroke-width="${v === 0 ? 2.2 : 1.4}"/>`;
      }
      if (d.crochets && !plusTard(o, d.pasCrochets)) {
        d.crochets.forEach((b, i) => {
          const x = X(b);
          const sens = i ? -1 : 1;
          s += `<path${arrive(o, d.pasCrochets) ? ' class="dc-fl-bout"' : ""} d="M ${n1(x + sens * 7)} ${y - 13} L ${n1(x)} ${y - 13} L ${n1(x)} ${y + 13} L ${n1(x + sens * 7)} ${y + 13}" fill="none" stroke="${T3D.vert}" stroke-width="3.2" stroke-linejoin="round"/>`;
        });
      }
      ponts.forEach(p => {
        if (plusTard(o, p.pas)) return;
        const xa = X(Math.min(p.de, p.a)) + 3;
        const xb = X(Math.max(p.de, p.a)) - 3;
        const hp = Math.min(30, 10 + (xb - xa) / 4);
        s += `<path${seTrace(o, p.pas)} d="M ${n1(xa)} ${y - 8} Q ${n1((xa + xb) / 2)} ${n1(y - 8 - 2 * hp)} ${n1(xb)} ${y - 8}" fill="none" stroke="${T3D.orange}" stroke-width="2.4"/>`
          + auPas(o, p.pas, t3Morceaux(o, p.nom, (xa + xb) / 2, y - 14 - hp, {taille: 18, encre: T3D.orange}).s, "dc-fl-bout");
      });
      const avec0 = (d.croix || []).some(c => c.v === 0) || Boolean(d.reperes);
      if (!avec0 && d.de <= 0 && d.a >= 0) {
        // (Un nombre trop près de 0, « −1 » : le 0 passe au-dessus de la droite.)
        const pris = (d.croix || []).some(c => !c.haut && Math.abs(X(c.v) - X(0)) < 30);
        s += t3Texte(X(0), pris ? y - 13 : y + 30, "0", {taille, encre: T3D.gris, poids: 700});
      }
      (d.pointilles || []).forEach(p => {
        const x = X(p.v);
        // (Lot « les manques du collège » : une croix tout près du milieu —
        // 0,555… au centième — son nombre au-dessus n'est pas barré.)
        const pres = (d.croix || []).some(c => c.haut && Math.abs(X(c.v) - x) < 60);
        s += auPas(o, p.pas, `<line x1="${n1(x)}" y1="${y - (pres ? 10 : 24)}" x2="${n1(x)}" y2="${y + 12}" stroke="${T3D.gris}" stroke-width="1.8" stroke-dasharray="4 4"/>`
          + t3Morceaux(o, p.nom || [], x, y + 32, {taille: 15, encre: T3D.gris}).s);
      });
      (d.reperes || []).forEach(r => {
        const x = X(r.v);
        const encre = T3P_ENCRES[r.ton] || T3D.gris;
        s += `<line x1="${n1(x)}" y1="${y - (d.gros ? 12 : 10)}" x2="${n1(x)}" y2="${y + (d.gros ? 12 : 10)}" stroke="${d.gros ? T3D.encre : encre}" stroke-width="${r.ton === "rouge" ? 3 : d.gros ? 2.4 : 1.8}"/>`
          + auPas(o, r.pas, t3Morceaux(o, r.nom || [], x, y + (d.gros ? 40 : 32), {taille, encre}).s);
      });
      // (Deux nombres en haut, trop près l'un de l'autre : le second monte.)
      const enHautX = [];
      (d.croix || []).forEach(c => {
        const x = X(c.v);
        const encre = T3P_ENCRES[c.ton] || T3D.encre;
        const monte = c.haut && enHautX.some(xx => Math.abs(xx - x) < 74) ? 24 : 0;
        if (c.haut) enHautX.push(x);
        s += auPas(o, c.pas, `<path d="M ${n1(x - 7)} ${y - 7} L ${n1(x + 7)} ${y + 7} M ${n1(x - 7)} ${y + 7} L ${n1(x + 7)} ${y - 7}" stroke="${encre}" stroke-width="3.4" stroke-linecap="round"/>`
          + (monte ? `<line x1="${n1(x)}" y1="${y - 10}" x2="${n1(x)}" y2="${y - 34}" stroke="${encre}" stroke-width="1.2"/>` : "")
          + t3Morceaux(o, c.nom || [], x, c.haut ? y - 16 - monte : y + 31, {taille, encre}).s, c.apresArc ? "dc-fl-bout" : "dc-vient");
      });
      return s;
    }};
  }
  // (Lot « la seconde complète », 15/12/2026 : le repère quadrillé de
  // « Dans un repère ».) Des CROIX, jamais des ronds (choix de Gwenaël du
  // 09/12) ; les axes, 0 et 1 écrits ; des traits (un segment, une droite
  // en pointillé) ; des marches en orange, « avance 3 » sous le trait
  // horizontal, « monte 4 » à côté du trait vertical.
  //   r : {de: [x, y], a: [x, y], points: [{x, y, nom: [morceau], ton, droite}],
  //        traits: [{de: [x, y], a: [x, y], ton, pointille, droite}],
  //        marches: [{de: [x, y], a: [x, y], avance: [morceau], monte: [morceau]}]}
  function t3pRepere(o, r) {
    const [x1, y1] = r.de;
    const [x2, y2] = r.a;
    // (Lot « aides concrètes » : `serre`, un petit quadrillage aux noms plus
    // gros, lisible au téléphone ; `ky`, une hauteur d'unité réduite.)
    const u = r.serre ? Math.max(15, Math.min(30, Math.floor(190 / (y2 - y1) / (r.ky || 1)))) : o.une ? Math.max(10, Math.min(28, Math.floor((o.une.cote ? 180 : 130) / (y2 - y1)), Math.floor((o.une.cote ? 170 : 250) / (x2 - x1)))) : Math.max(18, Math.min(34, Math.floor(330 / Math.max(x2 - x1, y2 - y1))));
    const uy = u * (r.ky || 1);
    const W = (x2 - x1) * u;
    const H = (y2 - y1) * uy;
    const marge = 18;
    const taille = r.serre ? 21 : 17;
    return {w: W + 2 * marge + (o.une && o.une.cote ? 74 : 140), h: H + 2 * marge + 14, draw: (cx, y0) => {
      const ox = cx - W / 2 - (o.une && o.une.cote ? 26 : 0);
      const oy = y0 + marge;
      const X = v => ox + (v - x1) * u;
      const Y = v => oy + (y2 - v) * uy;
      const n1 = v => v.toFixed(1);
      let s = "";
      for (let v = x1; v <= x2; v += 1) s += `<line x1="${n1(X(v))}" y1="${n1(Y(y1))}" x2="${n1(X(v))}" y2="${n1(Y(y2))}" stroke="${T3D.trait}" stroke-width="1"/>`;
      for (let v = y1; v <= y2; v += 1) s += `<line x1="${n1(X(x1))}" y1="${n1(Y(v))}" x2="${n1(X(x2))}" y2="${n1(Y(v))}" stroke="${T3D.trait}" stroke-width="1"/>`;
      const axes = !r.sansAxes; // (un simple quadrillage : seul l'écart compte)
      if (axes && y1 <= 0 && y2 >= 0) s += `<line x1="${n1(X(x1))}" y1="${n1(Y(0))}" x2="${n1(X(x2))}" y2="${n1(Y(0))}" stroke="${T3D.gris}" stroke-width="2"/>`;
      if (axes && x1 <= 0 && x2 >= 0) s += `<line x1="${n1(X(0))}" y1="${n1(Y(y1))}" x2="${n1(X(0))}" y2="${n1(Y(y2))}" stroke="${T3D.gris}" stroke-width="2"/>`;
      if (axes && x1 <= 0 && x2 >= 0 && y1 <= 0 && y2 >= 0) {
        s += t3Texte(X(0) - 8, Y(0) + 16, "0", {taille: o.une ? 16 : 14, encre: T3D.gris, poids: 700});
        if (x2 >= 1) s += t3Texte(X(1), Y(0) + 16, "1", {taille: o.une ? 16 : 14, encre: T3D.gris, poids: 700});
        if (y2 >= 1) s += t3Texte(X(0) - 9, Y(1) + 5, "1", {taille: o.une ? 16 : 14, encre: T3D.gris, poids: 700});
      }
      // (Lot « aides concrètes » : `trace`, une courbe point par point ;
      // `fleche`, un vecteur.)
      if (r.trace) s += `<path d="${r.trace.map(([xv, yv], i) => `${i ? "L" : "M"}${n1(X(xv))} ${n1(Y(yv))}`).join(" ")}" fill="none" stroke="${T3D.encre}" stroke-width="2.4"/>`;
      (r.traits || []).forEach(t => {
        if (t.fleche) {
          const [xa, ya, xb, yb] = [X(t.de[0]), Y(t.de[1]), X(t.a[0]), Y(t.a[1])];
          const g = Math.atan2(yb - ya, xb - xa);
          const encreF = T3P_ENCRES[t.ton] || T3D.bleu;
          s += `<line x1="${n1(xa)}" y1="${n1(ya)}" x2="${n1(xb - 6 * Math.cos(g))}" y2="${n1(yb - 6 * Math.sin(g))}" stroke="${encreF}" stroke-width="3.2"${t.pointille ? ' stroke-dasharray="7 5"' : ""}/>`
            + `<path d="M${n1(xb)} ${n1(yb)} L${n1(xb - 13 * Math.cos(g - .42))} ${n1(yb - 13 * Math.sin(g - .42))} L${n1(xb - 13 * Math.cos(g + .42))} ${n1(yb - 13 * Math.sin(g + .42))} Z" fill="${encreF}"/>`;
          // (Son nom, à côté du milieu, du côté dit.)
          if (t.nom) s += t3Morceaux(o, t.nom, (xa + xb) / 2 + (t.cote || 1) * 20 * Math.sin(g), (ya + yb) / 2 - (t.cote || 1) * 20 * Math.cos(g) + 7, {taille, encre: encreF}).s;
          return;
        }
        let [a, b] = [t.de, t.a];
        if (t.droite && a[0] !== b[0]) {
          // (Une droite : prolongée jusqu'au bord du quadrillage.)
          const m = (b[1] - a[1]) / (b[0] - a[0]);
          const en = xv => [xv, a[1] + m * (xv - a[0])];
          const bornes = [x1, x2].map(en).concat([y1, y2].map(yv => [a[0] + (yv - a[1]) / m, yv]))
            .filter(([xv, yv]) => xv >= x1 - 1e-9 && xv <= x2 + 1e-9 && yv >= y1 - 1e-9 && yv <= y2 + 1e-9);
          if (bornes.length >= 2) { bornes.sort((p, q) => p[0] - q[0]); [a, b] = [bornes[0], bornes[bornes.length - 1]]; }
        }
        const encre = T3P_ENCRES[t.ton] || T3D.bleu;
        s += `<line x1="${n1(X(a[0]))}" y1="${n1(Y(a[1]))}" x2="${n1(X(b[0]))}" y2="${n1(Y(b[1]))}" stroke="${encre}" stroke-width="${t.pointille ? 2 : 3}"${t.pointille ? ' stroke-dasharray="6 5"' : ""} stroke-linecap="round"/>`;
      });
      (r.marches || []).forEach(m => {
        if (plusTard(o, r.pas)) return;
        const [a, b] = [m.de, m.a];
        const coin = [b[0], a[1]];
        s += `<path d="M ${n1(X(a[0]))} ${n1(Y(a[1]))} L ${n1(X(coin[0]))} ${n1(Y(coin[1]))} L ${n1(X(b[0]))} ${n1(Y(b[1]))}" fill="none" stroke="${T3D.orange}" stroke-width="3.2" stroke-linejoin="round"/>`;
        const bas = b[1] > a[1];
        // (Petit quadrillage : un fond blanc sous le nombre, la courbe ou l'axe
        // ne passent pas dessus.)
        const fond = (cx0, y00, L) => (r.serre ? `<rect x="${n1(cx0 - L / 2 - 1)}" y="${n1(y00 - taille * .8)}" width="${n1(L + 2)}" height="${n1(taille * .9)}" rx="4" fill="#fff"/>` : "");
        if (m.avance) {
          // (Un petit repère : le mot commence sous A, plus loin de sa croix.)
          const L = t3Morceaux(o, m.avance, 0, 0, {taille}).largeur;
          const sens = coin[0] >= a[0] ? 1 : -1;
          const milieu = (X(a[0]) + X(coin[0])) / 2;
          const xm = o.une ? sens * Math.max(sens * milieu, sens * X(a[0]) + L / 2 - 6) : milieu;
          const ym = Y(coin[1]) + (bas ? (o.une ? 24 : 20) : (o.une ? -13 : -8));
          s += fond(xm, ym, L) + t3Morceaux(o, m.avance, xm, ym, {taille, encre: T3D.orange}).s;
        }
        if (m.monte) {
          const largeur = t3Morceaux(o, m.monte, 0, 0, {taille, encre: T3D.orange});
          const dx = (b[0] >= a[0] ? 1 : -1) * ((largeur.largeur || 70) / 2 + 20);
          s += fond(X(coin[0]) + dx, (Y(coin[1]) + Y(b[1])) / 2 + 6, largeur.largeur || 20) + t3Morceaux(o, m.monte, X(coin[0]) + dx, (Y(coin[1]) + Y(b[1])) / 2 + 6, {taille, encre: T3D.orange}).s;
        }
      });
      (r.points || []).forEach(p => {
        const x = X(p.x);
        const y = Y(p.y);
        const encre = T3P_ENCRES[p.ton] || T3D.encre;
        s += `<path d="M ${n1(x - 7)} ${n1(y - 7)} L ${n1(x + 7)} ${n1(y + 7)} M ${n1(x - 7)} ${n1(y + 7)} L ${n1(x + 7)} ${n1(y - 7)}" stroke="${encre}" stroke-width="3.4" stroke-linecap="round"/>`;
        if (p.nom) {
          const t = t3Morceaux(o, p.nom, 0, 0, {taille, encre});
          // (Une étape à la fois, un repère plus petit : A et B du côté où
          // rien d'autre n'est écrit.)
          const marche = o.une && (r.marches || []).find(m => [m.de, m.a].some(q => q[0] === p.x && q[1] === p.y));
          const depart = marche && marche.de[0] === p.x && marche.de[1] === p.y;
          const gauche = marche ? depart === marche.a[0] >= marche.de[0] : p.droite === false || (p.droite === undefined && x > ox + W * .6);
          const dessous = marche ? !depart && marche.a[1] < marche.de[1] : p.bas;
          const w = t.largeur || 60;
          s += t3Morceaux(o, p.nom, gauche ? x - 10 - w / 2 : x + 10 + w / 2, marche && depart ? y + 6 : dessous ? y + 22 : y - 9, {taille, encre}).s;
        }
      });
      return s;
    }};
  }
  // (Lot « la première », partie C, 16/12/2026 : le CERCLE
  // TRIGONOMÉTRIQUE.) Le cercle de rayon 1, ses deux axes, « 1 » et « −1 »
  // aux bouts ; des points en CROIX (jamais des ronds), chacun avec son
  // angle écrit dehors ; `projection` : le pointillé jusqu'à l'axe du
  // cosinus (vertical) ou du sinus (horizontal), et la marque orange sur
  // l'axe — la valeur, elle, n'est jamais écrite (règle 40) ; `rayon` : le
  // trait du centre au point.
  //   {points: [{a (en radians), ton, nom: [morceaux], projection: "cos" | "sin", rayon}]}
  function t3pCercle(o, c) {
    // (Une étape à la fois, au téléphone : le cercle un peu plus petit, ses
    // noms plus gros.)
    const R = o.une ? 74 : 92;
    const marge = o.une ? 34 : 52;
    const taille = 17;
    const petite = o.une ? 17 : 14;
    const axe = o.une ? 17 : 13;
    return {w: 2 * R + 2 * marge + 40, h: 2 * R + 2 * marge, draw: (cx, y0) => {
      const ox = cx;
      const oy = y0 + marge + R;
      const n1 = v => v.toFixed(1);
      let s = `<line x1="${n1(ox - R - 22)}" y1="${n1(oy)}" x2="${n1(ox + R + 22)}" y2="${n1(oy)}" stroke="${T3D.gris}" stroke-width="2"/>`
        + `<line x1="${n1(ox)}" y1="${n1(oy - R - 22)}" x2="${n1(ox)}" y2="${n1(oy + R + 22)}" stroke="${T3D.gris}" stroke-width="2"/>`
        + `<circle cx="${n1(ox)}" cy="${n1(oy)}" r="${R}" fill="none" stroke="${T3D.encre}" stroke-width="2.4"/>`;
      // (`nu` : l'angle seul, sans les repères du cosinus et du sinus.)
      if (!c.nu) s += t3Texte(ox + R + 8, oy + 17, "1", {taille: petite, encre: T3D.gris, poids: 700, ancre: "start"})
        + t3Texte(ox - R - 8, oy + 17, "−1", {taille: petite, encre: T3D.gris, poids: 700, ancre: "end"})
        + t3Texte(ox + 7, oy - R - 6, "1", {taille: petite, encre: T3D.gris, poids: 700, ancre: "start"})
        + t3Texte(ox + 7, oy + R + 18, "−1", {taille: petite, encre: T3D.gris, poids: 700, ancre: "start"})
        + t3Texte(ox + R + 14, oy - 6, "cos", {taille: axe, encre: T3D.gris, poids: 700, ancre: "start"})
        + t3Texte(ox - 9, oy - R - 6, "sin", {taille: axe, encre: T3D.gris, poids: 700, ancre: "end"});
      (c.points || []).forEach(p => {
        const x = ox + R * Math.cos(p.a);
        const y = oy - R * Math.sin(p.a);
        const encre = T3P_ENCRES[p.ton] || T3D.encre;
        if (p.rayon) s += `<line x1="${n1(ox)}" y1="${n1(oy)}" x2="${n1(x)}" y2="${n1(y)}" stroke="${encre}" stroke-width="1.6"/>`;
        if (p.projection === "cos" || p.projection === "sin") {
          const [px, py] = p.projection === "cos" ? [x, oy] : [ox, y];
          s += `<line x1="${n1(x)}" y1="${n1(y)}" x2="${n1(px)}" y2="${n1(py)}" stroke="${T3D.orange}" stroke-width="2.2" stroke-dasharray="5 4"/>`
            + (p.projection === "cos"
              ? `<line x1="${n1(px)}" y1="${n1(py - 7)}" x2="${n1(px)}" y2="${n1(py + 7)}" stroke="${T3D.orange}" stroke-width="4" stroke-linecap="round"/>`
              : `<line x1="${n1(px - 7)}" y1="${n1(py)}" x2="${n1(px + 7)}" y2="${n1(py)}" stroke="${T3D.orange}" stroke-width="4" stroke-linecap="round"/>`);
        }
        s += `<path d="M ${n1(x - 7)} ${n1(y - 7)} L ${n1(x + 7)} ${n1(y + 7)} M ${n1(x - 7)} ${n1(y + 7)} L ${n1(x + 7)} ${n1(y - 7)}" stroke="${encre}" stroke-width="3.4" stroke-linecap="round"/>`;
        if (p.nom) {
          const w = t3Morceaux(o, p.nom, 0, 0, {taille, encre}).largeur || 40;
          const lx = x + Math.cos(p.a) * (w / 2 + (c.nu ? 20 : 14));
          const ly = y - Math.sin(p.a) * 22 + 6;
          s += t3Morceaux(o, p.nom, lx, ly, {taille, encre}).s;
        }
      });
      return s;
    }};
  }
  // (Lot « la seconde » : la grille de 100 cases, « 20 % de 40 % ».) Les
  // cases `clair` en orange clair ; les cases `fonce` (une partie des
  // claires) en orange foncé, seulement quand ce « ? » est trouvé — la
  // réponse ne se compte pas sur le dessin avant (règle 40).
  function t3pCent(o, c) {
    const cw = 22;
    return {w: 10 * cw + 20, h: 10 * cw + 14, draw: (cx, y0) => {
      const x0 = cx - 5 * cw;
      const voit = !plusTard(o, c.pas) && (c.cache === undefined || chaineEtat(o, c.cache) !== "cherche");
      let s = "";
      for (let k = 0; k < 100; k += 1) {
        const x = x0 + (k % 10) * cw;
        const y = y0 + 6 + Math.floor(k / 10) * cw;
        const fonce = voit && k < c.fonce;
        const clair = k < c.clair;
        s += `<rect x="${x}" y="${y}" width="${cw}" height="${cw}" fill="${fonce ? T3D.orange : clair ? "#fbd9b4" : "#fff"}" stroke="${clair ? T3D.orange : T3D.trait}" stroke-width="1.4"/>`;
      }
      return s + `<rect x="${x0}" y="${y0 + 6}" width="${10 * cw}" height="${10 * cw}" fill="none" stroke="${T3D.encre}" stroke-width="2"/>`;
    }};
  }
  // Les tuiles de Gwenaël (celles de « Réduire » et « Développer ») dans
  // une pile : des 𝑥 debout, des 𝑥² carrés ; une tuile et son opposée,
  // entourées, font 0.
  // (La même forme partout, TUILE_X : 𝑥 fait 3,2 fois son petit côté, 𝑥²
  // est un carré de côté 𝑥.)
  //   t : {nom: "𝑥" ou "𝑥²", termes: [2, −1], grand, u: le petit côté de 𝑥}
  // (« On te montre » qui bouge : chaque tuile a son nom — sa famille, son
  // terme, son rang — le même à chaque étape.)
  function t3pTuile(t) {
    const carre = t.nom.endsWith("²");
    const u = t.grand ? 26 : t.u || 14;
    const h = u * TUILE_X;
    const w = carre ? h : u;
    const taille = carre ? 16 : t.grand ? 19 : 14;
    return {w, h, pas: w + (t.grand ? 6 : 3), tuile: (x, y, n, terme, i) => {
      const lab = `${n < 0 ? "−" : ""}${t.nom}`;
      return litPiece(`${carre ? "c" : "x"}${terme}-${i}`, carre && n > 0 ? litTuileCarre(x, y, w, h, lab, taille) : litTuile(x, y, w, h, lab, n < 0, n < 0 && !t.grand ? (carre ? 14 : Math.min(taille, u - 2)) : taille));
    }};
  }
  // (La première étape : les termes dans l'ordre du calcul, un écart entre
  // deux. `familles` : les 𝑥², puis les 𝑥 — « 2𝑥² − 3𝑥 + 𝑥² » les alterne.)
  function t3pEnOrdre(o, {familles, unParUn}) {
    const dessins = familles.map(t3pTuile);
    const h = Math.max(...dessins.map(d => d.h));
    const places = [];
    let [x, y, W] = [0, 0, 0];
    for (let terme = 0; terme < Math.max(...familles.map(f => f.termes.length)); terme += 1) familles.forEach((f, k) => {
      const n = f.termes[terme] || 0;
      const {w, pas} = dessins[k];
      for (let i = 0; i < Math.abs(n); i += 1) {
        if (x + w > 320) { x = 0; y += h + 10; }
        places.push({k, n, terme, i, x, y});
        W = Math.max(W, x + w);
        x += pas + (unParUn ? 16 : 0);
      }
      if (n && x) x += 16;
    });
    return {w: W + 20, h: y + h + 16, draw: (cx, y0) => places.map(p => dessins[p.k].tuile(cx - W / 2 + p.x, y0 + 8 + p.y, p.n, p.terme, p.i)).join("")};
  }
  function t3pTuiles(o, t) {
    const {orange} = EQUATION;
    const {w, h, pas, tuile} = t3pTuile(t);
    const [a, b = 0] = t.termes;
    const paires = a * b < 0 && !t.sansPaires ? Math.min(Math.abs(a), Math.abs(b)) : 0;
    const na = Math.abs(a);
    const nb = Math.abs(b);
    // (Deux rangées quand il y a trop de tuiles, ou des paires à montrer.)
    const deux = Boolean(paires) || (na + nb) * pas > 320;
    // (Plus de neuf carrés : une rangée de plus, au-dessus.)
    const seuls = paires && na > nb && na * pas > 420 ? Math.min(na - nb, Math.floor(na / 2)) : 0;
    const colonnes = seuls ? na - seuls : deux ? Math.max(na, nb) : na + nb;
    const ecart = deux || !nb || t.serre ? 0 : 14;
    const W = colonnes * pas + ecart + (paires ? 60 : 0);
    const haut = seuls ? h + 14 : 0;
    const H = haut + (deux ? 2 * h + 10 : h);
    return {w: W + 20, h: H + 16, draw: (cx, y) => {
      const x0 = cx - W / 2;
      const y0 = y + 8 + haut;
      let s = "";
      for (let i = 0; i < na; i += 1) s += i < seuls ? tuile(x0 + i * pas, y + 8, a, 0, i) : tuile(x0 + (i - seuls) * pas, y0, a, 0, i);
      // (Les opposées se rangent sous les dernières tuiles.)
      const debut = deux ? (paires && nb <= na ? na - seuls - nb : 0) : na;
      for (let i = 0; i < nb; i += 1) s += tuile(x0 + (debut + i) * pas + ecart, y0 + (deux ? h + 10 : 0), b, 1, i);
      if (paires) {
        for (let i = 0; i < paires; i += 1) s += `<rect x="${x0 + (debut + i) * pas - 2}" y="${y0 - 4}" width="${w + 4}" height="${2 * h + 18}" rx="8" fill="none" stroke="${orange}" stroke-width="2.6"/>`;
        s += `<text x="${x0 + colonnes * pas + 8}" y="${y0 + h + 12}" font-size="19" font-weight="800" fill="${orange}">= 0</text>`;
      }
      return s;
    }};
  }
  // Le rectangle de tuiles : le bord du haut (a tuiles 𝑥, b tuiles 1), 𝑥 à
  // gauche, dedans des 𝑥² et des 𝑥. `cherche` : ce que le « ? » cache —
  // « dedans » (𝑥 × 𝑥), « x » ou « un » (le bord, pour factoriser).
  function t3pAire(o, r) {
    const {encre} = EQUATION;
    const nb = Math.abs(r.b || 0);
    const grand = r.a * 20 * TUILE_X + nb * 20 <= 250;
    const u1 = grand ? 20 : 14;
    const ux = u1 * TUILE_X;
    const L = r.a * ux + nb * u1;
    const neg = (r.b || 0) < 0;
    const trouve = chaineEtat(o, r.cache) !== "cherche";
    const vu = quoi => trouve || (r.cherche !== quoi && !(r.cherche === "haut" && quoi !== "dedans"));
    // (« J'ai 1 tuile 𝑥² et 6 tuiles 𝑥 » : en vrac, avant de les ranger.)
    if (r.vrac) {
      const e = 9;
      const V = r.a * (ux + e) + nb * (u1 + e) - e;
      return {w: V + 20, h: ux + u1 + 28, draw: (cx, y) => {
        const y0 = y + u1 + 14;
        const [f, g] = grand ? [17, 13] : [14, 11];
        let x = cx - V / 2;
        let s = "";
        for (let i = 0; i < r.a; i += 1) { s += litPiece(`c0-${i}`, litTuileCarre(x, y0, ux, ux, `${r.nom}²`, f)); x += ux + e; }
        for (let i = 0; i < nb; i += 1) { s += litPiece(`x0-${i}`, litTuile(x, y0, u1, ux, neg ? `−${r.nom}` : r.nom, neg, neg ? g : f)); x += u1 + e; }
        return s;
      }};
    }
    return {w: L + 2 * u1 + 40, h: ux + u1 + 28, draw: (cx, y) => {
      const x0 = cx - L / 2;
      const y0 = y + u1 + 14;
      const [f, g] = grand ? [17, 13] : [14, 11];
      let s = "";
      for (let i = 0; i < r.a; i += 1) {
        const x = x0 + i * ux;
        s += vu("x") ? litPiece(`hx${i}`, litTuile(x, y0 - u1 - 6, ux, u1, r.nom, false, f), `c0-${i}`) : litVide(x, y0 - u1 - 6, ux, u1);
        s += vu("dedans") ? litPiece(`c0-${i}`, litTuileCarre(x, y0, ux, ux, `${r.nom}²`, f), `hx${i}`) : litVide(x, y0, ux, ux);
      }
      for (let i = 0; i < nb; i += 1) {
        const x = x0 + r.a * ux + i * u1;
        s += (vu("un") ? litPiece(`hu${i}`, litTuile(x, y0 - u1 - 6, u1, u1, neg ? "−1" : "1", neg, g), `x0-${i}`) : litVide(x, y0 - u1 - 6, u1, u1))
          + litPiece(`x0-${i}`, litTuile(x, y0, u1, ux, neg ? `−${r.nom}` : r.nom, neg, neg ? g : f));
      }
      s += litPiece("gauche", litTuile(x0 - u1 - 6, y0, u1, ux, r.nom, false, f))
        + `<line x1="${x0 - u1 - 10}" y1="${y0 - 3}" x2="${x0 + L + 4}" y2="${y0 - 3}" stroke="${encre}" stroke-width="2"/>`
        + `<line x1="${x0 - 3}" y1="${y0 - u1 - 10}" x2="${x0 - 3}" y2="${y0 + ux + 4}" stroke="${encre}" stroke-width="2"/>`;
      return s;
    }};
  }
  let compteurT3 = 0;
  // Un dessin d'un autre outil, dans la pile (le carré quadrillé, la chaîne
  // barrée) : `cache` — il se montre quand ce « ? » est trouvé ; sans
  // `cache`, il suit les étapes de la pile.
  const t3pEtatDe = (o, bloc) => (bloc.cache !== undefined
    ? {masque: chaineEtat(o, bloc.cache) === "cherche"}
    : {masque: o.masque, trouves: o.trouves, fini: o.fini, connus: o.connus, ...(o.unSeulDedans ? {unSeul: true} : {})});
  function t3pImage(o, bloc) {
    const dedans = dessinerImageSeul(Object.assign({}, bloc.image, t3pEtatDe(o, bloc), bloc.touches ? {geste: o.geste, touches: o.touches} : {}));
    const m = /^\s*<svg([^>]*)>([\s\S]*)<\/svg>\s*$/.exec(dedans);
    if (!m) return {w: 0, h: 0, draw: () => ""};
    const vb = /viewBox="([^"]+)"/.exec(m[1]);
    const [, , w, h] = vb ? vb[1].trim().split(/[\s,]+/).map(Number) : [0, 0, 0, 0];
    // (Lot « aides concrètes » : `titre`, le nombre écrit au-dessus du dessin.)
    if (bloc.titre) return {w: w + 10, h: h + 38, draw: (cx, y) => t3Texte(cx, y + 26, bloc.titre, {taille: 26}) + `<g transform="translate(${(cx - w / 2).toFixed(1)} ${(y + 34).toFixed(1)})">${m[2]}</g>`};
    return {w: w + 10, h: h + 8, draw: (cx, y) => `<g${bloc.enLignes ? ' data-en-lignes=""' : ""} transform="translate(${(cx - w / 2).toFixed(1)} ${(y + 4).toFixed(1)})">${m[2]}</g>`};
  }
  // (Lot « ajouts de la 3e » : `cote`, des blocs côte à côte — deux
  // tableaux ; `apparait` : un bloc qui ne se montre qu'une fois ce « ? »
  // trouvé — la ligne développée, quand le tableau est plein. Sa place est
  // gardée : le dessin ne saute pas.)
  function t3pCote(o, blocs) {
    const parts = blocs.map(b => t3pBloc(o, b));
    const ecart = 16;
    const w = parts.reduce((a, b) => a + b.w, 0) + ecart * (parts.length - 1);
    return {w, h: Math.max(...parts.map(b => b.h)), draw: (cx, y) => {
      let x = cx - w / 2;
      return parts.map(b => { const s = b.draw(x + b.w / 2, y); x += b.w + ecart; return s; }).join("");
    }};
  }
  // (V9 : avec `unSeul`, une ligne — ou un dessin — qui attend un « ? »
  // d'après n'apparaît qu'à son tour ; sa place est gardée.)
  const t3pAttend = (o, bloc) => {
    if (!o.unSeul || !o.masque || o.fini || !Number.isInteger(o.trouves)) return false;
    if (bloc.image) return Number.isInteger(bloc.cache) && bloc.cache > o.trouves;
    const porte = (b, ici) => Boolean(b.ligne) && b.ligne.some(m => Number.isInteger(m.cache) && (ici ? m.cache === o.trouves : m.cache > o.trouves));
    // (Une ligne à deux « ? » : elle reste si c'est la seule qui porte celui
    // de la question en cours ; l'autre attend, sans rien écrire.)
    if (o.unSeul === "ligne" && porte(bloc, true) && !o.blocs.some(b => porte(b, true) && !porte(b, false))) return false;
    return porte(bloc, false);
  };
  // Lot 9 « les quatre aides » (F11-4, planche Q5b) : une seule barre — le
  // tout coupé en d parts, les n parts connues en orange, l'accolade « le
  // tout » au-dessus, « 7 parts = 14 » dessous ; puis les lignes, chacune
  // avec sa case. Une part trouvée s'écrit dans chaque part orange, le tout
  // trouvé dans les autres aussi.
  //   u : {d, n, part, tout, dessous, kPart, kTout, lignes [{t, vu, cache, suite, apres}]}
  function t3pUneBarre(o, u) {
    const N = Math.max(u.d, u.n);
    const cw = Math.min(54, 396 / N);
    const L = N * cw;
    const cherche = k => k !== undefined && chaineEtat(o, k) === "cherche";
    const taille = 20;
    const caseW = l => Math.max(44, chaineLargeur(l.vu, taille) + 18);
    const large = l => chaineLargeur(l.t, taille) + caseW(l) + chaineLargeur(l.suite || "", taille);
    const W = Math.max(L, ...u.lignes.map(large)) + 24;
    const yb = 46;
    const hb = 44;
    const yl = yb + hb + 48;
    const h = yl + u.lignes.length * 36;
    return {w: W, h, draw: (cx, y0) => {
      const x0 = cx - L / 2;
      const X = k => x0 + k * cw;
      const bas = (xa, xb, y, sens, couleur) => { const m = (xa + xb) / 2; return `<path d="M${xa.toFixed(1)} ${y} q0 ${8 * sens} 8 ${8 * sens} L${(m - 6).toFixed(1)} ${y + 8 * sens} q6 0 6 ${8 * sens} q0 ${-8 * sens} 6 ${-8 * sens} L${(xb - 8).toFixed(1)} ${y + 8 * sens} q8 0 8 ${-8 * sens}" fill="none" stroke="${couleur}" stroke-width="2.6"/>`; };
      const pas = u.pas || {};
      const toutVu = !cherche(u.kTout) && !plusTard(o, pas.tout);
      let s = bas(X(0) + 1, X(u.d) - 1, y0 + yb - 5, -1, T3D.bleu)
        + t3Texte((X(0) + X(u.d)) / 2, y0 + 20, toutVu ? `le tout = ${u.tout}` : "le tout", {taille, encre: T3D.bleu});
      const t = Math.min(20, cw / (String(u.part).length * .62 + .5));
      for (let i = 0; i < N; i += 1) {
        const orange = i < u.n;
        const vu = orange ? !cherche(u.kPart) && !plusTard(o, pas.part) : toutVu;
        s += `<rect x="${X(i).toFixed(1)}" y="${y0 + yb}" width="${cw.toFixed(1)}" height="${hb}" fill="${orange ? T3D.fond : "#fff"}" stroke="${orange ? T3D.orange : T3D.encre}" stroke-width="2"/>`
          + t3Texte(X(i) + cw / 2, y0 + yb + 29, vu ? u.part : "", {taille: t, encre: orange ? T3D.orange : T3D.bleu});
      }
      // (Une fraction plus grande que 1 : un trait épais où finit le tout.)
      if (u.n > u.d) s += `<line x1="${X(u.d).toFixed(1)}" y1="${y0 + yb - 4}" x2="${X(u.d).toFixed(1)}" y2="${y0 + yb + hb + 4}" stroke="${T3D.bleu}" stroke-width="4"/>`;
      const m = (X(0) + X(u.n)) / 2;
      const demi = chaineLargeur(u.dessous, taille) / 2;
      s += bas(X(0) + 1, X(u.n) - 1, y0 + yb + hb + 5, 1, T3D.orange)
        + t3Texte(Math.max(m, cx - W / 2 + demi + 4), y0 + yb + hb + 42, u.dessous, {taille, encre: T3D.orange});
      u.lignes.forEach((l, i) => {
        if ((l.apres !== undefined && cherche(l.apres)) || plusTard(o, (pas.lignes || [])[i])) return;
        const y = y0 + yl + i * 36 + 24;
        const enCours = cherche(l.cache);
        const derniere = i === u.lignes.length - 1;
        const encre = enCours || derniere ? T3D.bleu : T3D.gris;
        const wc = enCours ? caseW(l) : chaineLargeur(l.vu, taille);
        let x = cx - (chaineLargeur(l.t, taille) + wc + chaineLargeur(l.suite || "", taille)) / 2;
        const wt = chaineLargeur(l.t, taille);
        s += t3Texte(x + wt - (enCours ? 2 : 8), y, l.t.trimEnd(), {taille, encre, ancre: "end"});
        x += wt;
        if (enCours) s += `<rect data-cherche="" x="${(x + 2).toFixed(1)}" y="${y - 22}" width="${(wc - 4).toFixed(1)}" height="29" rx="7" fill="#fff" stroke="${T3D.bleu}" stroke-width="2.6"/>`;
        // (La case de la ligne recopie ce que l'élève tape, comme les parts.)
        const miroir = enCours && (o.miroirsDe || []).some(m => m.cache === l.cache || (m.cache === null && String(l.vu).replace(/\s/g, "") === String(m.valeur)));
        s += t3Texte(x + wc / 2, y, enCours ? "" : l.vu, {taille, encre}).replace("<text ", miroir ? '<text class="dc-miroir" data-case="seul" data-vide="" ' : "<text ");
        if (l.suite) s += t3Texte(x + wc + 2, y, l.suite, {taille, encre, ancre: "start"});
      });
      return s;
    }};
  }
  function lireUneBarre(o, u) {
    const cherche = k => k !== undefined && chaineEtat(o, k) === "cherche";
    return `Une barre : le tout, ${u.d} parts${cherche(u.kTout) ? "" : `, ${u.tout}`} ; ${u.dessous}. ${u.lignes.filter(l => l.apres === undefined || !cherche(l.apres)).map(l => `${l.t}${cherche(l.cache) ? "un nombre à trouver" : l.vu}`).join(" ; ")}`;
  }
  // (Lot « les étoiles qui manquent » : « 𝑥 × 𝑥 », un carré de côté 𝑥, son
  // aire au milieu — `nom` la lettre, `morceaux` l'aire.)
  function t3pCarreX(o, c) {
    return {w: 220, h: 150, draw: (cx, y) => `<rect x="${(cx - 52).toFixed(1)}" y="${y + 34}" width="104" height="104" fill="${T3D.fond}" stroke="${T3D.orange}" stroke-width="2.6"/>`
      + t3Texte(cx, y + 26, c.nom, {taille: 24}) + t3Texte(cx - 70, y + 94, c.nom, {taille: 24}) + t3Morceaux(o, c.morceaux, cx, y + 96, {taille: 28}).s};
  }
  // Lot « les mots et le choix de l'opération » (23/12/2026, planches de
  // Gwenaël) : LE SCHÉMA, des rectangles, des accolades et des étiquettes
  // posés par le moteur (defi_calcul_core.js, moSchema) dans un cadre.
  // Le nombre cherché ne recopie pas la frappe quand la réponse est un choix
  // (le code 1 à 4 du bouton n'est pas le nombre du schéma).
  const T3S_FONDS = Object.freeze({bleu: "#dce7f7", orange: "#fdecd9", blanc: "#fff", tirets: "#fff", hache: "#f3f5f7"});
  // (Lot « les petits problèmes » : ce qu'on retire est hachuré, comme dans
  // les Enquêtes de Splat ; un écart est une flèche à deux pointes.)
  function t3sHachures(x, y, w, h) {
    let d = "";
    for (let c = 9; c < w + h; c += 9) {
      const [x1, y1] = c <= h ? [0, c] : [c - h, h];
      const [x2, y2] = c <= w ? [c, 0] : [w, c - w];
      d += `M${(x + x1).toFixed(1)} ${(y + y1).toFixed(1)} L${(x + x2).toFixed(1)} ${(y + y2).toFixed(1)}`;
    }
    return `<path d="${d}" fill="none" stroke="#8fa1b0" stroke-width="1.5"/>`;
  }
  const t3sAccolade = (x1, x2, y, haut) => {
    const m = (x1 + x2) / 2;
    const s = haut ? -1 : 1;
    const c = Math.min(8, (x2 - x1) / 5);
    return `<path d="M${x1.toFixed(1)} ${y.toFixed(1)} q0 ${7 * s} ${c.toFixed(1)} ${7 * s} L${(m - c).toFixed(1)} ${(y + 7 * s).toFixed(1)} q${c.toFixed(1)} 0 ${c.toFixed(1)} ${7 * s} q0 ${-7 * s} ${c.toFixed(1)} ${-7 * s} L${(x2 - c).toFixed(1)} ${(y + 7 * s).toFixed(1)} q${c.toFixed(1)} 0 ${c.toFixed(1)} ${-7 * s}" fill="none" stroke="${T3D.encre}" stroke-width="2.4"/>`;
  };
  // (Lot « les petits problèmes », 23/12/2026 : une accolade debout, une
  // flèche, un pont fléché au-dessus d'une droite, une fraction écrite à la
  // française.)
  const t3sPointe = (x, y, angle, encre) => `<path d="M0 0 L-9 -5 L-9 5 Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})" fill="${encre}"/>`;
  function t3sAccoladeDebout(x, y1, y2) {
    const m = (y1 + y2) / 2;
    const c = Math.min(8, (y2 - y1) / 5);
    return `<path d="M${x.toFixed(1)} ${y1.toFixed(1)} q7 0 7 ${c.toFixed(1)} L${(x + 7).toFixed(1)} ${(m - c).toFixed(1)} q0 ${c.toFixed(1)} 7 ${c.toFixed(1)} q-7 0 -7 ${c.toFixed(1)} L${(x + 7).toFixed(1)} ${(y2 - c).toFixed(1)} q0 ${c.toFixed(1)} -7 ${c.toFixed(1)}" fill="none" stroke="${T3D.encre}" stroke-width="2.4"/>`;
  }
  const t3sFleche = (x1, y1, x2, y2) => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${(x2 - 6).toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${T3D.encre}" stroke-width="2.4"/>${t3sPointe(x2, y2, 0, T3D.encre)}`;
  function t3sPont(x1, x2, y, haut) {
    // (Un arc : deux montants courbes, plat en haut ; la pointe à l'arrivée.)
    const s = x2 > x1 ? 1 : -1;
    const c = Math.min(26, Math.abs(x2 - x1) / 2);
    return `<path d="M${x1.toFixed(1)} ${y.toFixed(1)} C${x1.toFixed(1)} ${haut.toFixed(1)} ${(x1 + s * 4).toFixed(1)} ${haut.toFixed(1)} ${(x1 + s * c).toFixed(1)} ${haut.toFixed(1)} L${(x2 - s * c).toFixed(1)} ${haut.toFixed(1)} C${(x2 - s * 4).toFixed(1)} ${haut.toFixed(1)} ${x2.toFixed(1)} ${haut.toFixed(1)} ${x2.toFixed(1)} ${(haut > y ? y + 6 : y - 6).toFixed(1)}" fill="none" stroke="${T3D.orange}" stroke-width="2.4"/>${t3sPointe(x2, y, haut > y ? -90 : 90, T3D.orange)}`;
  }
  function t3sFraction(o, m, x, y, taille) {
    const etat = chaineEtat(o, m.cache);
    // (La fraction cherchée : « ? » sur le trait, puis ce que l'élève tape,
    // case par case.)
    if (m.frappe === "fraction" && etat === "cherche") {
      const [petit, encre] = [Math.min(17, taille * .85), chaineCouleur(etat)];
      const place = (rang, vide, bas) => `<text class="dc-miroir" data-case="${rang}" data-vide="${vide}" x="${x.toFixed(1)}" y="${bas.toFixed(1)}" text-anchor="middle" font-size="${petit}" font-weight="800" fill="${encre}">${vide}</text>`;
      return `${place(0, m.t, y - 10)}<line x1="${(x - 13).toFixed(1)}" y1="${(y - 6).toFixed(1)}" x2="${(x + 13).toFixed(1)}" y2="${(y - 6).toFixed(1)}" stroke="${encre}" stroke-width="2"/>${place(1, "", y + 9)}`;
    }
    const lu = /^(−?)(\d+)\/(\d+)$/.exec(etat === "cherche" ? (m.attend ? m.t : "") : String(m.cache !== undefined && m.vu !== undefined ? m.vu : m.t));
    if (!lu) return "";
    const petit = Math.min(17, taille * .85);
    const encre = etat && !m.attend ? chaineCouleur(etat) : m.vert ? T3D.vert : T3D.encre;
    const w = Math.max(chaineLargeur(lu[2], petit), chaineLargeur(lu[3], petit)) + 6;
    return `${lu[1] ? t3Texte(x - w / 2 - 8, y - 2, "−", {taille: petit, encre}) : ""}${t3Texte(x, y - 10, lu[2], {taille: petit, encre})}<line x1="${(x - w / 2).toFixed(1)}" y1="${(y - 6).toFixed(1)}" x2="${(x + w / 2).toFixed(1)}" y2="${(y - 6).toFixed(1)}" stroke="${encre}" stroke-width="2"/>${t3Texte(x, y + 9, lu[3], {taille: petit, encre})}`;
  }
  const t3sFige = o => Object.assign({}, o, {remplir: undefined, miroirsDe: undefined});
  function t3pSchema(o, sch) {
    const q = sch.choix ? t3sFige(o) : o;
    return {w: sch.w, h: sch.h + 6, draw: (cx, y0) => {
      const x0 = cx - sch.w / 2;
      const forme = z => {
        if (z.d) return `<line x1="${(x0 + z.d[0] + 5).toFixed(1)}" y1="${(y0 + z.d[1]).toFixed(1)}" x2="${(x0 + z.d[2] - 5).toFixed(1)}" y2="${(y0 + z.d[1]).toFixed(1)}" stroke="${T3D.orange}" stroke-width="2.4"/>${t3sPointe(x0 + z.d[2], y0 + z.d[1], 0, T3D.orange)}${t3sPointe(x0 + z.d[0], y0 + z.d[1], 180, T3D.orange)}`;
        if (z.r) return `<rect x="${(x0 + z.r[0]).toFixed(1)}" y="${(y0 + z.r[1]).toFixed(1)}" width="${z.r[2].toFixed(1)}" height="${z.r[3].toFixed(1)}" fill="${T3S_FONDS[z.fond]}" stroke="${T3D.encre}" stroke-width="2.4"${z.rond ? ` rx="${Math.min(9, z.r[3] / 3).toFixed(1)}"` : ""}${z.fond === "tirets" ? ' stroke-dasharray="6 4"' : ""}/>${z.fond === "hache" ? t3sHachures(x0 + z.r[0], y0 + z.r[1], z.r[2], z.r[3]) : ""}`;
        // (Lot « aides concrètes » : `fl`, une flèche d'une case à l'autre.)
        // (`coupe`, une barre coupée : elle est bien plus longue que ça.)
        if (z.coupe) {
          const [x, y, h] = [x0 + z.coupe[0], y0 + z.coupe[1], z.coupe[2]];
          const dents = [0, 1, 2, 3, 4].map(i => [i % 2 ? 5 : -5, i * (h + 6) / 4]);
          const bord = (dx, sens) => (sens ? dents.slice().reverse() : dents).map(([ex, ey]) => `${(x + dx + ex).toFixed(1)} ${(y - 3 + ey).toFixed(1)}`);
          return `<path d="M${bord(-4).join(" L")} L${bord(4, true).join(" L")} Z" fill="#fff" stroke="none"/>`
            + [-4, 4].map(dx => `<path d="M${bord(dx).join(" L")}" fill="none" stroke="${T3D.encre}" stroke-width="2"/>`).join("");
        }
        if (z.fl) return `<path d="M${(x0 + z.fl[0]).toFixed(1)} ${(y0 + z.fl[2]).toFixed(1)} H${(x0 + z.fl[1]).toFixed(1)} m-7 -5 l7 5 l-7 5" fill="none" stroke="${T3D.orange}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
        if (z.l) return `<line x1="${(x0 + z.l[0]).toFixed(1)}" y1="${(y0 + z.l[1]).toFixed(1)}" x2="${(x0 + z.l[2]).toFixed(1)}" y2="${(y0 + z.l[3]).toFixed(1)}" stroke="${z.fort ? T3D.encre : "#9fb6c6"}" stroke-width="${z.fort ? 2.4 : 1.2}"/>`;
        // (`o`, un rond : une bille.)
        // (« On fait ensemble » : une place vide, et l'endroit à toucher.)
        // (`pose` : la place que l'élève remplit ; son jeton attend, caché.)
        if (z.boite) return `<g data-boite="">${z.boite.map(forme).join("")}</g>`;
        if (z.vide && z.pose !== undefined) {
          const [x, y] = [(x0 + z.vide[0]).toFixed(1), y0 + z.vide[1]];
          return `<g data-pose="${z.pose}"><circle cx="${x}" cy="${y.toFixed(1)}" r="${z.vide[2] - 1}" fill="#fff" stroke="#8aa0b2" stroke-width="1.8" stroke-dasharray="4 3"/>`
            + `<g class="dc-jeton-pose"><circle cx="${x}" cy="${y.toFixed(1)}" r="${z.vide[2]}" fill="${T3D.orange}"/><path d="M${x - 2.4} ${(y - 2.4).toFixed(1)} l3 -2.4 v9.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></g></g>`;
        }
        if (z.vide) return `<circle cx="${(x0 + z.vide[0]).toFixed(1)}" cy="${(y0 + z.vide[1]).toFixed(1)}" r="${z.vide[2] - 1}" fill="#fff" stroke="#8aa0b2" stroke-width="1.8" stroke-dasharray="4 3"/>`;
        if (z.touche) return `<g data-touche="" aria-label="${z.nom}"><rect class="dc-appel" x="${(x0 + z.touche[0] - 4).toFixed(1)}" y="${(y0 + z.touche[1] - 4).toFixed(1)}" width="${z.touche[2] + 8}" height="${z.touche[3] + 8}" rx="9" fill="#fff" fill-opacity="0" stroke="#e8710a" stroke-width="4"/></g>`;
        if (z.o && z.piece) return `<g data-piece="${z.piece}"${z.de ? ` data-de="${z.de}"` : ""}><circle cx="${(x0 + z.o[0]).toFixed(1)}" cy="${(y0 + z.o[1]).toFixed(1)}" r="${z.o[2]}" fill="${T3P_ENCRES[z.ton] || T3D.bleu}"/>`
          + `<text x="${(x0 + z.o[0]).toFixed(1)}" y="${(y0 + z.o[1] + 4.3).toFixed(1)}" text-anchor="middle" font-size="${z.nom.length > 2 ? 11.5 : 13}" font-weight="800" fill="#fff">${z.nom}</text></g>`;
        if (z.o) return `<circle cx="${(x0 + z.o[0]).toFixed(1)}" cy="${(y0 + z.o[1]).toFixed(1)}" r="${z.o[2]}" fill="${T3P_ENCRES[z.ton] || T3D.bleu}"/>`
          // (`nom` : ce que vaut le jeton.)
          + (z.nom ? `<text x="${(x0 + z.o[0]).toFixed(1)}" y="${(y0 + z.o[1] + 4.5).toFixed(1)}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">${z.nom}</text>` : "");
        if (z.a) return t3sAccolade(x0 + z.a[0], x0 + z.a[1], y0 + z.a[2], z.haut);
        if (z.v) return t3sAccoladeDebout(x0 + z.v[0], y0 + z.v[1], y0 + z.v[2]);
        if (z.c) return `<circle cx="${(x0 + z.c[0]).toFixed(1)}" cy="${(y0 + z.c[1]).toFixed(1)}" r="${z.c[2]}" fill="${T3S_FONDS[z.fond]}" stroke="${T3D.encre}" stroke-width="2.4"/>`;
        if (z.f) return t3sFleche(x0 + z.f[0], y0 + z.f[1], x0 + z.f[2], y0 + z.f[3]);
        if (z.e) return `<rect x="${(x0 + z.e[0]).toFixed(1)}" y="${(y0 + z.e[1]).toFixed(1)}" width="${z.e[2].toFixed(1)}" height="${z.e[3].toFixed(1)}" fill="#fff"/>`;
        if (z.p) return t3sPont(x0 + z.p[0], x0 + z.p[1], y0 + z.p[2], y0 + z.p[3]);
        const fraction = z.t && z.m.length === 1 ? t3sFraction(q, z.m[0], x0 + z.t[0], y0 + z.t[1], z.taille || 20) : "";
        if (fraction) return fraction;
        if (z.t && z.halo) return t3Morceaux(q, z.m, x0 + z.t[0], y0 + z.t[1], {taille: z.taille || 20}).s.replace("<text ", '<text paint-order="stroke" stroke="#f3f5f7" stroke-width="7" stroke-linejoin="round" ');
        if (z.t) return t3Morceaux(q, z.m, x0 + z.t[0], y0 + z.t[1], {taille: z.taille || 20}).s.replace('text-anchor="middle"', `text-anchor="${z.ancre || "middle"}"`);
        const cherche = z.m.some(m => chaineEtat(o, m.cache) === "cherche");
        const w = Math.max(56, t3Morceaux(Object.assign({}, q, {masque: false}), z.m, 0, 0, {taille: 19}).largeur + 26);
        const x = Math.max(x0 + 2, Math.min(x0 + sch.w - w - 2, x0 + z.b[0] - w / 2));
        // (Gwenaël, 23/12 : l'élève tape en bas ; dans le dessin, un simple
        // « ? », sans case, qui se remplit pendant la frappe. `fond` : une
        // plage blanche, quand il est posé sur un quadrillage.)
        const seul = t3Morceaux(Object.assign({}, q, {masque: false}), z.m, 0, 0, {taille: 22}).largeur + 14;
        const rien = z.m.every(m => chaineEtat(q, m.cache) === "cherche" && (t3Ensuite(q, m) || m.vide));
        return (z.fond && !rien ? `<rect x="${(x + w / 2 - seul / 2).toFixed(1)}" y="${(y0 + z.b[1] - 16).toFixed(1)}" width="${seul.toFixed(1)}" height="30" rx="8" fill="#fff"/>` : "")
          + t3Morceaux(q, z.m, x + w / 2, y0 + z.b[1] + 6.5, {taille: 22, encre: cherche || o.donnee ? T3D.bleu : T3D.vert}).s;
      };
      return sch.formes.map(z => auPas(o, z.pas, forme(z))).join("");
    }};
  }
  // UNE ACCOLADE sous la partie qui se calcule d'abord (`dabord`), et ce
  // qu'elle dit (« d'abord », « 2 + 4 ») ; le signe qui reste (`signe`) est
  // entouré quand la réponse est donnée.
  function t3pAccolade(o, u) {
    const taille = u.taille || 27;
    const large = u.morceaux.map(m => chaineLargeur(m.t, taille) + (m.signe ? 10 : 0));
    const w = large.reduce((a, b) => a + b, 0);
    return {w: w + 24, h: 82, draw: (cx, y0) => {
      let x = cx - w / 2;
      return u.morceaux.map((m, i) => {
        const [g, d] = [x, x + large[i]];
        x = d;
        let s = t3Texte((g + d) / 2, y0 + 30, m.t.trim(), {taille, encre: m.dabord ? T3D.bleu : T3D.encre});
        if (m.signe && chaineEtat(o, u.cache) !== "cherche" && !plusTard(o, (u.pas || {}).signe)) s += `<circle cx="${((g + d) / 2).toFixed(1)}" cy="${(y0 + 30 - taille * .36).toFixed(1)}" r="${(taille * .58).toFixed(1)}" fill="none" stroke="${T3D.vert}" stroke-width="2.6"/>`;
        if (m.dabord) s += auPas(o, (u.pas || {}).dabord, t3sAccolade(g + 3, d - 3, y0 + 40, false) + t3Texte((g + d) / 2, y0 + 75, u.dessous, {taille: 19, encre: T3D.bleu}));
        return s;
      }).join("");
    }};
  }
  // Lot « heures et durées » (23/12/2026) : L'AXE DU TEMPS, celui de Défi
  // conversion — des instants, et des bonds entre eux ; `retour` : je recule.
  function t3pTemps(o, d) {
    const larg = d.bonds.map(b => b.l);
    const W = larg.reduce((a, b) => a + b, 0);
    const n = v => v.toFixed(1);
    return {w: W + 96, h: 116, draw: (cx, y0) => {
      const xs = [cx - W / 2];
      larg.forEach(l => xs.push(xs[xs.length - 1] + l));
      const fin = xs[xs.length - 1];
      const y = y0 + 72;
      let s = `<line x1="${n(xs[0] - 22)}" y1="${n(y)}" x2="${n(fin + 26)}" y2="${n(y)}" stroke="${T3D.encre}" stroke-width="2.4"/>`
        + `<path d="M ${n(fin + 18)} ${n(y - 6)} l 9 6 l -9 6" fill="none" stroke="${T3D.encre}" stroke-width="2.4" stroke-linejoin="round"/>`;
      d.bonds.forEach((b, i) => {
        // (`quarts` : un petit trait par quart d'heure ; `coupe` : l'axe coupé.)
        for (let k = 1; k < (b.quarts || 1); k += 1) s += `<path d="M ${n(xs[i] + b.l * k / b.quarts)} ${n(y - 6)} v 12" stroke="${T3D.encre}" stroke-width="1.6"/>`;
        if (b.coupe) { const c = (xs[i] + xs[i + 1]) / 2; s += `<path d="M ${n(c - 5)} ${n(y)} h 10" stroke="#fff" stroke-width="5"/><path d="M ${n(c - 9)} ${n(y + 8)} l 8 -16 M ${n(c + 1)} ${n(y + 8)} l 8 -16" fill="none" stroke="${T3D.encre}" stroke-width="2.2"/>`; }
        if (plusTard(o, b.pas)) return;
        const [a, z] = d.retour ? [xs[i + 1] - 5, xs[i] + 5] : [xs[i] + 5, xs[i + 1] - 5];
        const sens = z > a ? 1 : -1;
        const m = (a + z) / 2;
        s += `<path${seTrace(o, b.pas)} d="M ${n(a)} ${n(y - 10)} Q ${n(m)} ${n(y - 52)} ${n(z)} ${n(y - 12)}" fill="none" stroke="${T3D.orange}" stroke-width="2.4"/>`
          + auPas(o, b.pas, `<path d="M ${n(z - sens * 12)} ${n(y - 13)} L ${n(z)} ${n(y - 10)} L ${n(z - sens * 4)} ${n(y - 22)}" fill="none" stroke="${T3D.orange}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`
          + t3Morceaux(o, b.n, m, y - 42, {taille: 20, encre: T3D.orange}).s, "dc-fl-bout");
      });
      // (Deux heures trop proches : celle du bord s'écarte.)
      const long = d.instants.map(t => chaineLargeur(t.map(m => (m.vu !== undefined ? m.vu : m.t)).join(""), 20));
      const pousse = d.instants.map((t, i) => {
        const j = i === 0 ? 1 : i === xs.length - 1 ? i - 1 : -1;
        return j < 0 || !long[i] || !long[j] ? 0 : (i ? 1 : -1) * Math.max(0, (long[i] + long[j]) / 2 + 10 - Math.abs(xs[i] - xs[j]));
      });
      d.instants.forEach((t, i) => {
        s += auPas(o, (d.pas || [])[i], `<line x1="${n(xs[i])}" y1="${n(y - 9)}" x2="${n(xs[i])}" y2="${n(y + 9)}" stroke="${T3D.encre}" stroke-width="2.6"/>` + t3Morceaux(o, t, xs[i] + pousse[i], y + 34, {taille: 20}).s, "dc-fl-bout");
      });
      return s;
    }};
  }
  // L'HORLOGE, celle de Défi conversion : `min` minutes coloriées depuis 12.
  function t3pHorloge(o, d) {
    return {w: 200, h: 196, draw: (cx, y0) => {
      const cy = y0 + 98;
      const R = 88;
      const P = (a, r) => [cx + r * Math.sin(a), cy - r * Math.cos(a)].map(v => v.toFixed(1)).join(" ");
      const A = m => 2 * Math.PI * m / 60;
      let s = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${d.min >= 60 ? "#fbdcb8" : "#fff"}" stroke="${T3D.encre}" stroke-width="4"/>`;
      if (d.min < 60) s += `<path d="M ${cx} ${cy} L ${P(0, R - 3)} A ${R - 3} ${R - 3} 0 ${d.min > 30 ? 1 : 0} 1 ${P(A(d.min), R - 3)} Z" fill="#fbdcb8"/>`;
      for (let m = 0; m < 60; m += 1) s += `<path d="M ${P(A(m), R - 3)} L ${P(A(m), m % 5 ? R - 8 : R - 14)}" stroke="${T3D.encre}" stroke-width="${m % 5 ? 1 : 2.6}"/>`;
      for (let h = 1; h <= 12; h += 1) {
        const [x, y] = P(A(h * 5), R - 27).split(" ").map(Number);
        s += t3Texte(x, y + 7, String(h), {taille: 19});
      }
      return s + `<path d="M ${cx} ${cy} L ${P(A((8 + d.min / 60) * 5), R - 54)}" stroke="${T3D.encre}" stroke-width="7" stroke-linecap="round"/><path d="M ${cx} ${cy} L ${P(A(d.min), R - 40)}" stroke="${T3D.orange}" stroke-width="5" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="${T3D.encre}"/>`;
    }};
  }
  // DES PAQUETS de 60 (ou de 24) et ce qui reste, l'accolade dessous.
  function t3pPaquets(o, d) {
    // (Le reste a sa vraie longueur, ou juste la place de son nombre : 2 h
    // ne font pas la moitié de 24 h.)
    const vrai = d.reste ? d.reste.map(m => (m.vu !== undefined ? m.vu : m.t)).join("") : "";
    const l = Math.min(d.n < 3 ? 120 : 92, 330 / (d.n + (d.reste ? Number(vrai) / Number(d.dedans) : 0)));
    const reste = d.reste ? Math.max(vrai.length > 1 ? 32 : 22, Number(vrai) * l / Number(d.dedans)) : 0;
    const cases = [...Array.from({length: d.n}, () => ({haut: d.haut, dedans: d.dedans, l})), ...(d.reste ? [{haut: "", dedans: d.reste, l: reste, bout: true}] : [])];
    const W = cases.reduce((a, c) => a + c.l, 0);
    return {w: W + 30, h: 116, draw: (cx, y0) => {
      const y = y0 + 26;
      let x = cx - W / 2;
      const s = cases.map(c => {
        const g = x;
        x += c.l;
        return `<rect x="${g.toFixed(1)}" y="${y}" width="${c.l.toFixed(1)}" height="40" fill="${c.bout ? "#fdecd9" : "#fff"}" stroke="${c.bout ? T3D.orange : T3D.encre}" stroke-width="2.2"/>`
          + (c.bout ? auPas(o, (d.pas || {}).reste, t3Morceaux(o, c.dedans, g + c.l / 2, y + 28, {taille: 21, encre: T3D.orange}).s) : t3Texte(g + c.l / 2, y + 28, c.dedans, {taille: 21})) + (c.haut ? t3Texte(g + c.l / 2, y - 8, c.haut, {taille: 18, encre: T3D.gris}) : "");
      }).join("");
      return s + t3sAccolade(cx - W / 2 + 3, cx + W / 2 - 3, y + 45, false) + auPas(o, (d.pas || {}).accolade, t3Morceaux(o, d.accolade, cx, y + 84, {taille: 21, encre: T3D.orange}).s);
    }};
  }
  // LE TOUR DU CADRAN QUI SE DÉROULE (Gwenaël, 23/12/2026 : le concret avant
  // l'abstrait). Un seul dessin : `u` = 0, l'horloge ; `u` = 1, la droite
  // graduée de 5 min en 5 min ; entre les deux, le tour s'ouvre. `deb` → `m` :
  // la part coloriée, en minutes ; `total` : la longueur de la droite (120,
  // quand on passe l'heure pile : `z` = 1 s'en approche) ; `tour` : ce qui
  // s'écrit autour du cadran ; `reperes`, `haut` : sous et sur la droite ;
  // `sauts` (visibles quand `s` = 1) ; `parts` : des couleurs ; `dix` : le tour
  // partagé en 10. `film` : « On te montre », la même taille à chaque étape.
  const T3P_PALE = "#fbdcb8";
  const t3pMelange = (a, b, t) => a + (b - a) * t;
  function t3pTour(o, d) {
    const {total = 60, u = 0, m = 0, deb = 0, s = 0, z = 0, h = 8, tour = [], reperes = [], haut = [], sauts = [], dix = false, film = false} = d;
    const R = 90;
    const LARG = 318;
    const seul = !film && u === 0;
    const droite = !film && u === 1;
    const n = v => v.toFixed(1);
    const V = Math.max(0, (u - 0.25) / 0.75);
    return {w: seul ? 260 : 390, h: droite ? 122 : 232, draw: (cx, y0) => {
      const cy = y0 + 116;
      const milieu = droite ? y0 + 80 : cy;
      const voir = (dessin, a) => (a <= 0.02 ? "" : a >= 0.99 ? dessin : `<g opacity="${n(a)}">${dessin}</g>`);
      const ecris = (x, y, morceaux, taille, encre) => t3Morceaux(o, morceaux, x, y, {taille, encre}).s;
      // La courbe part du 12 vers la droite et s'ouvre, sans sortir du cadre.
      const angle = (1 - V) * total / 60 * 2 * Math.PI;
      const forme = (q, l) => (angle > 1e-4 ? [l / angle * Math.sin(angle * q), l / angle * (1 - Math.cos(angle * q))] : [l * q, 0]);
      const points = Array.from({length: 121}, (_, i) => forme(i / 120, 1));
      const [xs, ys] = [points.map(p => p[0]), points.map(p => p[1])];
      const bords = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const pres = z && u === 1 ? 1 + z : 1;
      const L = pres * Math.min(LARG / (bords[1] - bords[0]), t3pMelange(2 * R, 180, V) / Math.max(1e-6, bords[3] - bords[2]));
      const gx = cx - L * (bords[0] + bords[1]) / 2;
      const gy = milieu - L * (bords[2] + bords[3]) / 2;
      const P = (min, dehors = 0) => {
        const q = min / total;
        const [x, y] = forme(q, L);
        return [gx + x + dehors * Math.sin(angle * q), gy + y - dehors * Math.cos(angle * q)];
      };
      const trait = (a, b, dehors = 0) => {
        const pas = Math.max(2, Math.ceil((b - a) / 1.5));
        return Array.from({length: pas + 1}, (_, i) => `${i ? "L" : "M"} ${P(a + (b - a) * i / pas, dehors).map(n).join(" ")}`).join(" ");
      };
      const C = (min, r) => [cx + r * Math.sin(Math.PI * min / 30), cy - r * Math.cos(Math.PI * min / 30)];
      const part = (a, b, couleur) => (b - a >= 60 ? `<circle cx="${cx}" cy="${n(cy)}" r="${R}" fill="${couleur}"/>`
        : `<path d="M ${cx} ${n(cy)} L ${C(a, R).map(n).join(" ")} A ${R} ${R} 0 ${b - a > 30 ? 1 : 0} 1 ${C(b, R).map(n).join(" ")} Z" fill="${couleur}"/>`);
      const parts = (d.parts || [[deb, m, T3P_PALE]]).map(([a, b, c]) => [a, Math.min(b, m), c]).filter(([a, b]) => b > a);
      const cadran = Math.max(0, 1 - 5 * u);
      const taille = (t, petite) => (t.some(k => k.cache !== undefined) ? 21 : petite);
      let g = "";
      if (cadran > 0) {
        let c = `<circle cx="${cx}" cy="${n(cy)}" r="${R}" fill="#fff"/>` + parts.map(p => part(...p)).join("");
        if (dix) for (let i = 0; i < 10; i += 1) c += `<path d="M ${cx} ${n(cy)} L ${C(6 * i, R).map(n).join(" ")}" stroke="${T3D.orange}" stroke-width="1.4" stroke-dasharray="4 4"/>`;
        for (let i = 0; i < 60; i += 1) if (i % 5) c += `<path d="M ${C(i, R - 1).map(n).join(" ")} L ${C(i, R - 6).map(n).join(" ")}" stroke="${T3D.encre}" stroke-width="1"/>`;
        for (let i = 1; i <= 12; i += 1) { const [x, y] = C(5 * i, R - 26); c += t3Texte(x, y + 7, String(i), {taille: 19}); }
        g += voir(c, cadran);
      }
      if (u > 0) g += parts.map(([a, b, c]) => `<path d="${trait(a, b, 9)}" fill="none" stroke="${c}" stroke-width="${n(13 * Math.min(1, 5 * u))}"/>`).join("");
      const bout = pres > 1 ? 1.12 / pres : 1;
      g += `<path d="${trait(total / 2 * (1 - bout), total / 2 * (1 + bout))}" fill="none" stroke="${T3D.encre}" stroke-width="${n(t3pMelange(4, 2.6, V))}"/>`;
      for (let i = 0; i <= total; i += 5) {
        const gros = i % 15 === 0;
        const [x, y] = P(i, t3pMelange(0, gros ? -9 : -6, V));
        if (pres === 1 || Math.abs(x - cx) < LARG / 2 + 18) g += `<path d="M ${n(x)} ${n(y)} L ${P(i, t3pMelange(-12, gros ? 9 : 6, V)).map(n).join(" ")}" stroke="${T3D.encre}" stroke-width="${gros ? 2.6 : 1.5}"/>`;
      }
      // Les nombres : autour du cadran, puis dans la courbe, puis sous la droite.
      if (u < 0.25) tour.forEach(([min, t]) => { const [x, y] = C(min, R + (min % 30 ? 19 : 15)); g += voir(ecris(x, y + 7, t, taille(t, 19), T3D.gris), 1 - 8 * u); });
      else {
        const long = t => t.map(k => (k.vu !== undefined ? k.vu : k.t)).join("").length > 3;
        const pose = u > 0.95;
        reperes.forEach(([min, t], i) => {
          const [x, y] = P(min, -27);
          // (Pendant que le tour s'ouvre, deux instants tout proches n'en écrivent qu'un.)
          if (!pose && min > 0 && reperes[i + 1] && Math.hypot(...P(reperes[i + 1][0], -27).map((v, k) => v - [x, y][k])) < 24) return;
          // (Deux heures proches : celles des bords s'écartent.)
          const pousse = [[reperes[i + 1], -1], [reperes[i - 1], 1]].map(([v, sens]) => (v && pose && long(t) && (sens < 0 ? i === 0 : i === reperes.length - 1) ? sens * Math.max(0, 57 - Math.abs(P(v[0])[0] - P(min)[0])) : 0));
          g += voir(ecris(x + pousse[0] + pousse[1], y + 6, t, taille(t, !pose && long(t) ? 14 : 18), T3D.gris), Math.min(1, 7 * (u - 0.2)) * (min === 0 || min === total ? Math.min(1, 7 * V) : 1));
        });
      }
      if (u > 0.9 && s > 0) {
        haut.forEach(([min, t]) => { g += voir(ecris(P(min)[0], milieu - 28, t, taille(t, 18), T3D.gris), s); });
        sauts.forEach(([a, b, t]) => {
          const [x, X] = [P(a)[0] + 3, P(b)[0] - 3];
          const y = milieu - 22;
          const creux = Math.min(42, 20 + (X - x) / 2);
          g += voir(`<path d="M ${n(x)} ${n(y)} Q ${n((x + X) / 2)} ${n(y - creux)} ${n(X)} ${n(y - 2)}" fill="none" stroke="${T3D.orange}" stroke-width="2.4"/>`
            + `<path d="M ${n(X - 10)} ${n(y - 6)} L ${n(X)} ${n(y)} L ${n(X - 1)} ${n(y - 13)}" fill="none" stroke="${T3D.orange}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`
            + ecris((x + X) / 2, y - creux / 2 - 7, t, 19, T3D.orange), s);
        });
      }
      if (cadran > 0) {
        const aiguille = (min, r, couleur, l, plus = "") => `<path d="M ${cx} ${n(cy)} L ${C(min, r).map(n).join(" ")}" stroke="${couleur}" stroke-width="${l}" stroke-linecap="round"${plus}/>`;
        g += voir((deb ? aiguille(deb, R - 22, T3D.orange, 3, ` stroke-dasharray="1 7"`) : "") + aiguille((h % 12 + m / 60) * 5, R - 46, T3D.encre, 7) + aiguille(m, R - 22, T3D.orange, 5)
          + `<circle cx="${cx}" cy="${n(cy)}" r="6" fill="${T3D.encre}"/>`, cadran);
      }
      return g;
    }};
  }
  // Un petit cadran par heure (« 2 h 20 min ») : `m`, les minutes déjà faites.
  function t3pCadrans(o, d) {
    const r = d.n > 2 ? 54 : 66;
    const large = 2 * r + 16;
    const n = v => v.toFixed(1);
    return {w: d.n * large + 8, h: 2 * r + 16, draw: (milieu, y0) => Array.from({length: d.n}, (_, i) => {
      const cx = milieu + (i - (d.n - 1) / 2) * large;
      const cy = y0 + r + 6;
      const m = Math.max(0, Math.min(60, d.m - 60 * i));
      const C = (min, l) => [cx + l * Math.sin(Math.PI * min / 30), cy - l * Math.cos(Math.PI * min / 30)];
      const lu = (min, l) => C(min, l).map(n).join(" ");
      let g = `<circle cx="${n(cx)}" cy="${n(cy)}" r="${r}" fill="${m >= 60 ? T3P_PALE : "#fff"}" stroke="${T3D.encre}" stroke-width="3.4"/>`;
      if (m > 0 && m < 60) g += `<path d="M ${n(cx)} ${n(cy)} L ${lu(0, r - 2)} A ${r - 2} ${r - 2} 0 ${m > 30 ? 1 : 0} 1 ${lu(m, r - 2)} Z" fill="${T3P_PALE}"/>`;
      for (let k = 0; k < 12; k += 1) g += `<path d="M ${lu(5 * k, r - 2)} L ${lu(5 * k, r - 9)}" stroke="${T3D.encre}" stroke-width="2.2"/>`;
      [12, 3, 6, 9].forEach(k => { const [x, y] = C(5 * k, r - 21); g += t3Texte(x, y + 6, String(k), {taille: 17}); });
      return g + `<path d="M ${n(cx)} ${n(cy)} L ${lu(m, r - 15)}" stroke="${T3D.orange}" stroke-width="4.5" stroke-linecap="round"/><circle cx="${n(cx)}" cy="${n(cy)}" r="5" fill="${T3D.encre}"/>`;
    }).join("")};
  }
  function t3pBloc(o, bloc) {
    if (bloc.vide) {
      const place = t3pBloc(o, Object.assign({}, bloc, {vide: undefined}));
      return {w: place.w, h: place.h, draw: () => ""};
    }
    if (t3pAttend(o, bloc)) {
      const place = t3pBloc(Object.assign({}, o, {unSeul: false}), bloc);
      return {w: place.w, h: place.h, draw: () => ""};
    }
    if (bloc.apparait !== undefined && chaineEtat(o, bloc.apparait) === "cherche") {
      const place = t3pBloc(o, Object.assign({}, bloc, {apparait: undefined}));
      return {w: place.w, h: place.h, draw: () => ""};
    }
    if (bloc.schema) return t3pSchema(o, bloc.schema);
    if (bloc.cote) return t3pCote(o, bloc.cote);
    if (bloc.image) return t3pImage(o, bloc);
    if (bloc.ligne) return t3pLigne(o, bloc);
    if (bloc.cotes) return t3pCotes(o, bloc.cotes);
    if (bloc.carreX) return t3pCarreX(o, bloc.carreX);
    if (bloc.tuiles) return t3pTuiles(o, bloc.tuiles);
    if (bloc.enOrdre) return t3pEnOrdre(o, bloc.enOrdre);
    if (bloc.aire) return t3pAire(o, bloc.aire);
    if (bloc.fleches) return t3pFleches(o, bloc.fleches);
    if (bloc.boites) return t3pBoites(o, bloc.boites);
    if (bloc.colonnes) return t3pColonnes(o, bloc);
    if (bloc.memeCarre) return t3pMemeCarre(o, bloc.memeCarre);
    if (bloc.grille) return t3pGrille(o, bloc.grille);
    if (bloc.barres) return t3pBarres(o, bloc.barres);
    if (bloc.uneBarre) return t3pUneBarre(o, bloc.uneBarre);
    if (bloc.droite) return t3pDroite(o, bloc.droite);
    if (bloc.cent) return t3pCent(o, bloc.cent);
    if (bloc.tableau) return t3pTableau(o, bloc.tableau);
    if (bloc.repere) return t3pRepere(o, bloc.repere);
    if (bloc.double) return t3pDouble(o, bloc.double);
    if (bloc.cercle) return t3pCercle(o, bloc.cercle);
    if (bloc.schema) return t3pSchema(o, bloc.schema);
    if (bloc.accolade) return t3pAccolade(o, bloc.accolade);
    if (bloc.temps) return t3pTemps(o, bloc.temps);
    if (bloc.horloge) return t3pHorloge(o, bloc.horloge);
    if (bloc.paquets) return t3pPaquets(o, bloc.paquets);
    if (bloc.cadran || bloc.graduee) return t3pTour(o, bloc.cadran || bloc.graduee);
    if (bloc.cadrans) return t3pCadrans(o, bloc.cadrans);
    return {w: 0, h: 0, draw: () => ""};
  }
  // (Lot « petits textes », 17/12/2026 : au téléphone, une longue phrase
  // élargissait toute la pile — « Le coefficient directeur, la pente : ce
  // qui monte ÷ ce qui avance. » faisait 700 de large, et le repère, les
  // nombres, tout rapetissait à 4-6 px. Une phrase plus large que les
  // dessins de la pile (380 au moins) passe à la ligne entre deux mots,
  // jamais au milieu d'un « ? » ni d'un exposant.)
  const T3P_LARGEUR_PHRASE = 380;
  // « a √(16 × 10) b » → ["a ", "√(16 × 10) ", "b"] : coupé après chaque
  // espace, sauf dans les parenthèses d'une racine.
  function t3pMotsHorsRacine(t, entieres = true) {
    const bouts = [];
    let courant = "", prof = 0, dansRacine = 0;
    for (let i = 0; i < t.length; i += 1) {
      const c = t[i];
      courant += c;
      if (c === "(") {
        prof += 1;
        // (Une courte parenthèse de calcul, « (27 + 23) », « (𝑥 + 3) », reste
        // entière, comme celle d'une racine.)
        if (!dansRacine && (t[i - 1] === "√" || entieres && /^\([^()]{1,14}\)/.test(t.slice(i)) && !/^\([^()]*[a-zà-ÿ]{2}/.test(t.slice(i)))) dansRacine = prof;
      }
      else if (c === ")") { if (dansRacine === prof) dansRacine = 0; prof = Math.max(0, prof - 1); }
      else if (c === " " && !dansRacine) { bouts.push(courant); courant = ""; }
    }
    if (courant) bouts.push(courant);
    if (!entieres) return bouts;
    // (« f ′(3) » ne se coupe pas ; un signe passe à la ligne avec la
    // parenthèse qui le suit.)
    return bouts.reduce((liste, bout) => {
      const avant = liste[liste.length - 1];
      if (avant !== undefined && (bout[0] === "′" || (bout[0] === "(" && /^[×÷+−] $/.test(avant)))) liste[liste.length - 1] += bout;
      else liste.push(bout);
      return liste;
    }, []);
  }
  function t3pCouper(o, l, largeurMax, entieres = true) {
    if (l.vide) {
      const place = t3pCouper(o, Object.assign({}, l, {vide: undefined}), largeurMax);
      return place && {w: place.w, h: place.h, draw: () => ""};
    }
    if (t3pAttend(o, l)) {
      const place = t3pCouper(Object.assign({}, o, {unSeul: false}), l, largeurMax);
      return place && {w: place.w, h: place.h, draw: () => ""};
    }
    if (!l.ligne || l.frac || l.apparait !== undefined || l.cache !== undefined) return null;
    const ton = t3pTon(l.ton);
    const morceaux = t3pAvecLoupe(l);
    if (t3pLargeur(morceaux, ton.taille) + 16 <= largeurMax) return null;
    const texte = morceaux.map(m => m.t).join("");
    if (!morceaux.some(m => m.cache !== undefined || m.exp) && /\d\/\d/.test(texte)) return null;
    // Les mots : un morceau simple se coupe à ses espaces ; un « ? », un
    // exposant reste entier, collé au mot d'avant.
    const mots = [];
    morceaux.forEach((m, source) => {
      const simple = m.cache === undefined && !m.exp && m.vu === undefined;
      // (Relecture Codex du 19/12 : « √(16 × 10) » ne se coupe pas à ses
      // espaces — la page dessine le signe et la barre sur toute la racine.)
      const bouts = simple ? t3pMotsHorsRacine(String(m.t), entieres) : [String(m.t)];
      bouts.forEach((b, k) => {
        const mot = Object.assign({}, m, {t: b, source});
        // (Un signe seul, « ? », « : », « ; », reste avec le mot d'avant.)
        const ponctuation = /^[?!:;»\]]+ *$/.test(b);
        if (mots.length && (ponctuation || ((k > 0 || !/^ /.test(b)) && !/ $/.test(mots[mots.length - 1].map(x => x.t).join(""))))) mots[mots.length - 1].push(mot);
        else mots.push([mot]);
      });
    });
    const lignes = [[]];
    mots.forEach(mot => {
      const essai = [...lignes[lignes.length - 1], ...mot];
      if (lignes[lignes.length - 1].length && t3pLargeur(essai, ton.taille) + 16 > largeurMax) lignes.push([...mot]);
      else lignes[lignes.length - 1] = essai;
    });
    // (Une étape seule : la question se coupe après son « : », « ordonnée : »
    // puis « (4 + (−2)) ÷ 2 = ? », quand les deux bouts tiennent.)
    if (o.une && lignes.length > 1 && l.ligne.some(m => m.cache !== undefined)) {
      const k = mots.findIndex(mot => /: *$/.test(mot.map(m => m.t).join("")));
      const deux = k >= 0 && k < mots.length - 1 ? [mots.slice(0, k + 1).flat(), mots.slice(k + 1).flat()] : [];
      if (deux.length && deux.every(x => t3pLargeur(x, ton.taille) + 16 <= largeurMax * 1.2)) lignes.splice(0, lignes.length, ...deux);
    }
    if (lignes.length < 2) return entieres ? t3pCouper(o, l, largeurMax, false) : null;
    // (La loupe 🔎 n'est écrite qu'une fois, en tête.)
    // (Les mots d'un même morceau se recollent : un texte par morceau,
    // comme avant la coupure.)
    const recolle = ligne => ligne.reduce((acc, m) => {
      const d = acc[acc.length - 1];
      if (d && d.source === m.source) acc[acc.length - 1] = Object.assign({}, d, {t: d.t + m.t});
      else acc.push(m);
      return acc;
    }, []).map(m => { const c = Object.assign({}, m); delete c.source; return c; });
    const parts = lignes.map(recolle).map(ligne => {
      const propre = ligne.map((m, k) => (k === ligne.length - 1 ? Object.assign({}, m, {t: String(m.t).replace(/ +$/, "")}) : m));
      return {w: t3pLargeur(propre, ton.taille) + 16, h: ton.haut, draw: (cx, y) => t3Morceaux(o, propre, cx, y + ton.haut * .7, {taille: ton.taille, encre: ton.encre}).s};
    });
    // (Une parenthèse gardée entière qui élargirait le dessin se coupe.)
    if (entieres && parts.some(b => b.w > largeurMax)) return t3pCouper(o, l, largeurMax, false);
    return {w: Math.max(...parts.map(b => b.w)), h: parts.reduce((a, b) => a + b.h, 0), draw: (cx, y) => {
      let yy = y;
      return parts.map(b => { const r = b.draw(cx, yy); yy += b.h; return r; }).join("");
    }};
  }
  // (« Une part = 45 ÷ 3 = ? » : « 45 ÷ 3 » est dans l'encadré du bas, la
  // ligne devient « Une part = ? » ; « 2 × 5 = ? » toute seule attend, à sa
  // place (`vide`), que sa réponse soit trouvée ; « 2 × 2 = ? et √3 × √3 = 3 »
  // garde sa fin. Le calcul de départ, la seule question : sa ligne s'en va.)
  function t3pSansCalcul(o) {
    const bas = sansEspaces(o.calculEnBas);
    const etapes = bas !== sansEspaces(o.calculEntier);
    const blocs = [];
    o.blocs.forEach(b => {
      const trous = (b.ligne || []).filter(m => m.cache !== undefined).length;
      if (!b.ligne || !trous) { blocs.push(b); return; }
      // Les morceaux comme ils sont écrits ; ceux de la question, « □ ».
      const cherche = m => m.cache !== undefined && (o.masque ? chaineEtat(o, m.cache) === "cherche" : true);
      const lus = b.ligne.map(m => (cherche(m) ? "□" : m.vu !== undefined ? m.vu : m.t));
      const tout = sansEspaces(lus.join(""));
      const entier = sansEspaces(b.ligne.map(m => (m.cache !== undefined ? "□" : m.t)).join(""));
      if (tout === bas || entier === bas) {
        if (etapes) blocs.push(Object.assign({}, b, {vide: true}));
        return;
      }
      const k = b.ligne.findIndex((m, i) => m.cache !== undefined && i > 0 && (() => {
        const avant = sansEspaces(lus.slice(0, i).join(""));
        return cherche(m) && bas.endsWith("=□") && avant.endsWith(bas.slice(0, -1)) && /(^|[=:])$/.test(avant.slice(0, -(bas.length - 1)));
      })());
      if (k < 0) { blocs.push(b); return; }
      // Ce qui reste devant (« Une part = », « En haut : ») ; rien, et une
      // suite : la suite seule, sans son « et ».
      const avant = lus.slice(0, k).join("");
      const reste = /^(.*[=:])[^=:]*=\s*$/.exec(avant);
      if (reste) blocs.push(Object.assign({}, b, {ligne: [{t: `${reste[1]} `}, ...b.ligne.slice(k)]}));
      else blocs.push(Object.assign({}, b, {ligne: b.ligne.slice(k + 1).map((m, i) => (i ? m : Object.assign({}, m, {t: String(m.t).replace(/^\s*et\s+/, "")})))}));
    });
    return Object.assign({}, o, {blocs});
  }
  // (`tour` : des dessins qui prennent la même place l'un après l'autre, un
  // par étape ; le dernier reste ensuite : le dessin garde sa taille.)
  function t3pDesTours(o) {
    const tours = (o.blocs || []).filter(b => b.tour !== undefined).map(b => b.tour);
    if (!tours.length) return o;
    const k = Number.isInteger(o.film) ? Math.min(o.film, Math.max(...tours)) : !o.masque || o.fini ? Math.max(...tours) : Math.min(o.trouves || 0, Math.max(...tours));
    return Object.assign({}, o, {blocs: o.blocs.filter(b => b.tour === undefined || b.tour === k)});
  }
  function t3Pile(o) {
    o = t3pDesTours(o);
    if (o.calculEnBas) return t3Pile(Object.assign(t3pSansCalcul(o), {calculEnBas: undefined}));
    const dessins = o.blocs.map(b => (b.ligne ? null : t3pBloc(o, b)));
    // (`une`, une étape à la fois : la largeur de phrase choisie par la page.)
    // À côté du dessin, un calcul (en bleu) ne se coupe pas.
    const largeurMax = o.une && o.une.cote ? Math.max(o.une.largeur, ...o.blocs.filter(b => b.ligne && b.ton === "bleu" && !/[a-zé]{4}.*[a-zé]{4}/u.test(texteDeLigne(b))).map(b => t3pLigne(o, b).w))
      : Math.max(o.une ? o.une.largeur : T3P_LARGEUR_PHRASE, ...dessins.filter(Boolean).map(b => b.w));
    let coupe = false;
    const blocs = o.blocs.map((b, k) => dessins[k] || (b.ligne && (() => { const c = t3pCouper(o, b, largeurMax); if (c) coupe = true; return c; })()) || t3pBloc(o, b));
    // (Une pile coupée garde la largeur de coupe : la même à chaque étape de
    // « J'écris », quoi que montrent ses « ? ».)
    const W = o.une && o.une.cote ? 0 : Math.ceil(Math.max(300, coupe && !o.une ? largeurMax : 0, ...blocs.map(b => b.w)));
    let y = 6;
    let s = "";
    if (!W) {
      const [dessin, ecrits] = [true, false].map(d => blocs.filter((_, k) => Boolean(dessins[k]) === d));
      const large = Math.max(...dessin.map(b => b.w));
      const droite = Math.max(...ecrits.map(b => b.w));
      const haut = liste => liste.reduce((a, b) => a + b.h, 0);
      const H = Math.max(haut(dessin), haut(ecrits));
      [[dessin, large / 2], [ecrits, large + 10 + droite / 2]].forEach(([liste, x]) => {
        let yy = y + (H - haut(liste)) / 2;
        liste.forEach(b => { s += b.draw(x, yy); yy += b.h; });
      });
      return `<svg class="dc-t3-pile" viewBox="0 0 ${Math.ceil(large + 10 + droite)} ${Math.ceil(H + 12)}" role="img" aria-label="${decrireT3Pile(o)}">${s}</svg>`;
    }
    // (`vide` : la place d'une ligne qui viendra à la dernière étape.)
    blocs.forEach((b, k) => { if (!o.blocs[k].vide) s += auPas(o, o.blocs[k].pas, b.draw(W / 2, y)); y += b.h; });
    return `<svg class="dc-t3-pile"${o.ligneEnCours ? ' data-ligne-en-cours=""' : ""} viewBox="0 0 ${W} ${Math.ceil(y + 6)}" role="img" aria-label="${decrireT3Pile(o)}">${s}</svg>`;
  }
  // Les aides de la 3e à la 1re au téléphone (choix de Gwenaël, 24/12/2026 :
  // « une étape à la fois ») : le dessin reste, et sous lui seulement ce qui
  // sert à l'étape en cours ; la suivante prend sa place.
  //  - une ligne à trouver emmène les lignes écrites juste avant elle ; les
  //    lignes de la fin vont avec la dernière étape ;
  //  - des flèches s'arrêtent à la ligne cherchée, et ce qui est écrit
  //    dessous parle de la dernière ;
  //  - une étape montrée seule doit se comprendre seule : ETAPE_DITE.
  // `ici` : le cache cherché ; `controle` faux : sans les lignes « 🔎 » ;
  // `largeur` : celle des phrases (moins de lignes, un dessin moins haut) ;
  // `cote` : le dessin à gauche, ce qui est écrit à droite ; `deux` : des
  // flèches, seulement la ligne cherchée et celle d'avant.
  function cachesDe(v, liste = new Set()) {
    if (v && typeof v === "object") {
      if (Number.isInteger(v.cache)) liste.add(v.cache);
      Object.values(v).forEach(x => cachesDe(x, liste));
    }
    return liste;
  }
  // `reste` : la règle, la formule sert à chaque étape ; `jamais` : une
  // ligne « 🔎 » de la fin qui parle d'une étape d'avant ; `dit` : ce qui manque à une
  // étape sans la ligne d'avant ; `court` : la même phrase, en moins long.
  const ETAPE_DITE = Object.freeze({
    reste: /=.*‖|les exposants\.$|la somme, \+ le produit\.$|= 0\.$|le signe du (produit|quotient) \?$|^Un morceau à la fois|le rayon r\.$/u,
    jamais: /^Le nombre devant 𝑥 : l’opposé/u,
    dit: [[/^p = /u, "Je pars de A, je reviens à 𝑥 = 0."]],
    court: [["Le coefficient directeur, la pente : ce qui monte ÷ ce qui avance.", "La pente : ce qui monte ÷ ce qui avance."]]
  });
  const texteDeLigne = b => (b.ligne || []).map(m => m.t).join("").replace(/[\s\u00a0\u202f\u2060]+/g, " ").trim();
  const enCourt = b => {
    const court = b.ligne && ETAPE_DITE.court.find(([long]) => sansEspaces(texteDeLigne(b)) === sansEspaces(long));
    return court ? Object.assign({}, b, {ligne: [{t: court[1]}]}) : b;
  };
  const cachesDePile = o => [...cachesDe(o.blocs)].sort((x, y) => x - y);
  function uneEtape(o, ici, {controle = true, largeur = T3P_LARGEUR_PHRASE, cote = false, deux = false} = {}) {
    const une = {largeur, cote, ici};
    if (!o || o.outil !== "t3-pile" || !o.masque || o.fini) return o;
    const caches = cachesDePile(o);
    if (!caches.length) return Object.assign({}, o, {une, blocs: controle ? o.blocs : o.blocs.filter(b => b.ton !== "controle")});
    const derniere = caches[caches.length - 1];
    const flecheA = o.blocs.findIndex(b => b.fleches);
    const groupes = [];
    let avant = [];
    o.blocs.forEach((b, k) => {
      if (flecheA >= 0) {
        if (k > flecheA) avant.push(k);
        return;
      }
      if (!b.ligne && !b.image) return;
      const siens = [...cachesDe(b)];
      const max = Math.max(-1, ...siens);
      const finis = groupes.length ? groupes[groupes.length - 1].max : -1;
      avant.push(k);
      if (max <= finis) return;
      groupes.push({max, blocs: avant, ligne: k});
      avant = [];
    });
    if (flecheA >= 0) groupes.push({max: derniere, blocs: avant, fleches: true});
    else if (groupes.length) groupes[groupes.length - 1].blocs.push(...avant);
    else return Object.assign({}, o, {une, blocs: controle ? o.blocs : o.blocs.filter(b => b.ton !== "controle")});
    const groupe = groupes.find(g => g.max >= ici) || groupes[groupes.length - 1];
    const blocs = [];
    o.blocs.forEach((b, k) => {
      if (b.ton === "controle" && ((!controle && (groupe.blocs.includes(k) || !ETAPE_DITE.reste.test(texteDeLigne(b)))) || (groupes.length > 1 && ETAPE_DITE.jamais.test(texteDeLigne(b))))) return;
      if (flecheA >= 0) {
        if (k < flecheA) { if (ici === caches[0]) blocs.push(b); return; }
        // (La droite qui prouve la règle : dans « On te montre » et la
        // correction ; ici, la règle seule.)
        if (k > flecheA) { if (!b.droite && ici >= flechesFin(b, o.blocs[flecheA].fleches, caches)) blocs.push(b); return; }
        const f = b.fleches;
        const trouvee = f.lignes.findIndex(l => Math.max(-1, ...cachesDe(l)) >= ici);
        const fin = trouvee < 0 ? f.lignes.length - 1 : trouvee;
        const de = deux ? Math.max(0, fin - 1) : 0;
        blocs.push(Object.assign({}, b, {fleches: Object.assign({}, f, {lignes: f.lignes.slice(de, fin + 1), ops: (f.ops || []).slice(de, fin)})}));
        return;
      }
      if (!b.ligne && !b.image) { blocs.push(b); return; }
      if (!groupe.blocs.includes(k)) {
        if (k < groupe.ligne && ETAPE_DITE.reste.test(texteDeLigne(b)) && !cachesDe(b).size) blocs.push(b);
        return;
      }
      const dit = k === groupe.ligne && groupe.blocs[0] === k && groupe !== groupes[0] && ETAPE_DITE.dit.find(([debut]) => debut.test(texteDeLigne(b)));
      if (dit) blocs.push({ligne: [{t: dit[1]}], ton: "vert"});
      blocs.push(enCourt(b));
    });
    // (Le calcul de l'étape est dans l'encadré du bas, et rien d'autre ne
    // l'accompagne : la phrase du début reste.)
    const montre = blocs.length && (o.calculEnBas ? t3pSansCalcul(Object.assign({}, o, {blocs})).blocs : blocs).some(b => !b.vide);
    const debut = montre || !groupes[0].blocs ? [] : o.blocs.filter((b, k) => groupes[0].blocs.includes(k) && !blocs.includes(b) && !cachesDe(b).size && b.ton !== "controle");
    // (Les petites lignes, à la taille des autres.)
    const lisible = b => (b.ligne && !b.frac && (b.ton === "gris" || b.ton === "controle") ? Object.assign({}, b, {ton: `${b.ton}-moyen`}) : b);
    return Object.assign({}, o, {une, blocs: [...debut, ...blocs].map(lisible)});
  }
  // Ce qui suit les flèches parle de leur dernière ligne : le premier nombre
  // cherché sur elle.
  function flechesFin(b, f, caches) {
    const fin = [...cachesDe(f.lignes[f.lignes.length - 1])].filter(c => !f.lignes.slice(0, -1).some(l => cachesDe(l).has(c)));
    return fin.length ? Math.min(...fin) : caches[caches.length - 1];
  }
  function decrireT3Pile(o) {
    o = t3pDesTours(o);
    const lu = m => (chaineEtat(o, m.cache) === "cherche" ? " un nombre à trouver " : m.exp ? ` exposant ${m.vu !== undefined ? m.vu : m.t}` : m.vu !== undefined ? m.vu : m.t);
    const ligne = morceaux => morceaux.map(lu).join("");
    const bloc = b => {
      if (b.vide) return "";
      if (b.enOrdre) return "Les tuiles, dans l’ordre du calcul";
      // (Ce qui n'apparaît pas encore ne se lit pas non plus.)
      if (b.apparait !== undefined && chaineEtat(o, b.apparait) === "cherche") return "";
      if (b.ligne) return ligne(b.ligne);
      if (b.image) return ((/aria-label="([^"]*)"/.exec(dessinerImageSeul(Object.assign({}, b.image, t3pEtatDe(o, b)))) || [])[1] || "");
      if (b.cote) return b.cote.map(bloc).filter(Boolean).join(" ; ");
      if (b.cotes) return `${ligne(b.cotes.gauche)} = ${ligne(b.cotes.droite)} : ${b.cotes.op} de chaque côté`;
      if (b.fleches) return b.fleches.lignes.map((l, i) => `${ligne(l.g)} ${l.s ? ligne(l.s) : b.fleches.signe || "="} ${ligne(l.d)}${b.fleches.ops && b.fleches.ops[i] && i + 1 < b.fleches.lignes.length ? (b.fleches.ops[i].note ? `, ${b.fleches.ops[i].note}` : `, puis ${b.fleches.ops[i].g} de chaque côté`) : ""}`).join(" ; ");
      if (b.boites) return `${b.boites.facteurs.map(ligne).join(" fois ")} ${b.boites.fin}, chaque facteur dans sa boîte`;
      if (b.colonnes) return b.colonnes.map(c => c.map(l => ligne(l.ligne)).join(", ")).join(` ${b.entre || "ou"} `);
      if (b.memeCarre) return `${b.memeCarre.noms[0]}, ${ligne(b.memeCarre.cases[0])}, et ${b.memeCarre.noms[1]}, ${ligne(b.memeCarre.cases[1])} : ${b.memeCarre.fleche}, chacun donne ${ligne(b.memeCarre.carre)}`;
      if (b.grille) return `${b.grille.titre ? `${ligne(b.grille.titre)}, ` : ""}Le tableau : en haut ${b.grille.haut.map(ligne).join(" et ")}, à gauche ${b.grille.gauche.map(ligne).join(" et ")} ; les cases ${b.grille.cases.map(ligne).join(", ")}`;
      if (b.droite) return `La droite graduée : ${(b.droite.croix || []).map(c => ligne(c.nom || [])).join(", ")}${(b.droite.ponts || []).length ? ` ; les écarts ${b.droite.ponts.map(p => ligne(p.nom)).join(" et ")}` : ""}${b.droite.crochets ? ", l’intervalle en vert" : ""}${(b.droite.reperes || []).some(r => r.ton === "rouge") ? `, entre ${b.droite.reperes.filter(r => r.ton === "rouge").map(r => ligne(r.nom)).join(" et ")}` : ""}`;
      if (b.schema) return b.schema.lu.replace(/\.$/, "");
      if (b.cent) return `100 cases : ${b.cent.clair} en orange clair${b.cent.cache === undefined || chaineEtat(o, b.cent.cache) !== "cherche" ? `, ${b.cent.fonce} en orange foncé` : ""}`;
      if (b.uneBarre) return lireUneBarre(o, b.uneBarre);
      if (b.barres) return `${b.barres.rangees.map(r => `${r.titre} : ${r.n} case${r.n > 1 ? "s" : ""}`).join(" ; ")}${b.barres.accolade ? `, dessous ${ligne(b.barres.accolade.morceaux)}` : ""}${b.barres.total ? `, ${b.barres.total}` : ""}`;
      if (b.repere) return `Le repère : ${(b.repere.points || []).map(p => ligne(p.nom || [])).join(", ")}${(b.repere.marches || []).length ? ` ; ${b.repere.marches.map(m => `${ligne(m.avance || [])}, ${ligne(m.monte || [])}`).join(" ; ")}` : ""}`;
      if (b.double) return `Deux droites graduées, ${b.double.haut} en haut, ${b.double.bas} en bas : ${b.double.points.map(c => `${ligne(c.h)} ${b.double.haut} donne ${ligne(c.b)} ${b.double.bas}`).join(", ")}`;
      if (b.tuiles) return `Les tuiles : ${b.tuiles.termes.filter(Boolean).map(n => `${Math.abs(n)} tuile${Math.abs(n) > 1 ? "s" : ""} ${n < 0 ? "−" : ""}${b.tuiles.nom}`).join(" et ")}`;
      if (b.aire) return `Le rectangle de tuiles, ${b.aire.nom} à gauche : dedans, ${b.aire.a} tuile${b.aire.a > 1 ? "s" : ""} ${b.aire.nom}²${b.aire.b ? ` et ${Math.abs(b.aire.b)} tuile${Math.abs(b.aire.b) > 1 ? "s" : ""} ${b.aire.b < 0 ? "−" : ""}${b.aire.nom}` : ""}`;
      if (b.schema) return b.schema.lu.replace(/\.$/, "");
      if (b.temps) return `L’axe du temps : ${b.temps.instants.map(t => ligne(t).trim()).filter(Boolean).join(", ")} ; ${b.temps.retour ? "je recule de" : "les bonds"} ${b.temps.bonds.map(x => ligne(x.n)).join(", ")}`;
      if (b.horloge) return b.horloge.min >= 60 ? "Une horloge : la grande aiguille fait un tour" : `Une horloge : la grande aiguille va du 12 au ${b.horloge.min / 5}`;
      if (b.cadran) return b.cadran.m - (b.cadran.deb || 0) >= 60 ? "Une horloge : la grande aiguille fait un tour" : `Une horloge : la grande aiguille ${b.cadran.deb ? `va du ${b.cadran.deb / 5} au` : "va du 12 au"} ${(b.cadran.m % 60 || 60) / 5}`.replace(".", ",");
      if (b.graduee) return `Une droite graduée de 5 en 5 : ${b.graduee.reperes.map(([, t]) => ligne(t).trim()).filter(Boolean).join(", ")}${b.graduee.sauts.length ? ` ; les bonds ${b.graduee.sauts.map(([, , t]) => ligne(t)).join(", ")}` : ""}`;
      if (b.cadrans) return `${b.cadrans.n} horloges : une par heure, la grande aiguille avance jusqu’à la dernière minute`;
      if (b.paquets) return `Une barre : ${b.paquets.n} fois ${b.paquets.dedans}${b.paquets.reste ? `, et ${ligne(b.paquets.reste)}` : ""} ; dessous, ${ligne(b.paquets.accolade)}`;
      if (b.accolade) return `${ligne(b.accolade.morceaux)} ; ${b.accolade.dessous} : ${ligne(b.accolade.morceaux.filter(m => m.dabord)).trim()}`;
      if (b.cercle) return `Le cercle trigonométrique : ${(b.cercle.points || []).map(p => `${ligne(p.nom || [])}${p.projection ? `, son ${p.projection === "cos" ? "cosinus" : "sinus"} sur l’axe` : ""}`).join(" ; ")}`;
      if (b.tableau) return `Le tableau : ${b.tableau.colonnes.map(c => `${ligne(c.h)} donne ${ligne(c.b)}`).join(", ")}${(b.tableau.fleches || []).length ? ` ; les flèches ${b.tableau.fleches.map(f => ligne(f.op)).join(" et ")}` : ""}`;
      return "";
    };
    return o.blocs.map(bloc).filter(Boolean).join(". ").replace(/\s+/g, " ").replace(/[<>"&]/g, "") + ".";
  }

  // ------------------------------- lot 5e-C2a (03/12/2026) : les équations
  //
  // « 𝑥 + 7 = 12 ; 𝑥 = □ » (E1-1). Trois dessins (choix de Gwenaël du
  // 03/12, planche « planche-5e-C2-1 ») :
  //  - `barre` : le schéma en barres — le tout en haut, les parts dessous,
  //    la case cherchée en bleu (« ? »), les autres parts « 𝑥 » ; dessous,
  //    la ligne du calcul (« 𝑥 = 12 − 7 = ? »). La correction écrit la
  //    réponse en vert dans les parts ;
  //  - `cotes` : la solution en fraction — les deux côtés alignés sur « = »,
  //    « ÷ 4 » des deux côtés (flèches orange), puis « 𝑥 = 7 ÷ 4 = ? » ; la
  //    correction écrit la fraction, et le décimal quand il tombe juste ;
  //  - `splat` : SPLAT! — deux plateaux, une barre entre les deux (même
  //    quantité de chaque côté) ; la tache de SPLAT! Équations (blobPath,
  //    copiée telle quelle : 40 points, 5 lobes, noir, contour
  //    rgba(0,0,0,0.18) de 5) porte le 𝑥 rond en blanc ; les jetons enlevés
  //    sont hachurés, jamais barrés ; les jetons des relatifs sont vert et
  //    rouge (REL), le signe écrit dedans.
  //   o : {sorte: "barre", tout, parts [{x} | {v}], valeur, ligne, masque, fini, donne}
  //       {sorte: "cotes", a, c, membre, valeur ("7/4"), decimal, masque, fini, donne}
  //       {sorte: "splat", gauche, droite [{tache, marque} | {v, barre, trouve, marque}],
  //        lignes [{texte, valeur, gris, trouve}], rel, places, masque, fini, donne}
  const EQUATION = Object.freeze({largeur: 480, encre: "#143451", bleu: "#0755b8", vert: "#147447", vertClair: "#e5f7eb",
    gris: "#5b7286", clair: "#f3f6fa", orange: "#c86a12", plateau: "#f7f8fa", bordPlateau: "#c5ccd3"});
  const LETTRE_X = "𝑥";
  let compteurEquations = 0;
  // La tache de SPLAT! (outils/splat_equations.html, blobPath).
  function blobPath(cx, cy, r) {
    const n = 40;
    const lobes = 5;
    const pts = [];
    for (let i = 0; i < n; i += 1) {
      const a = (Math.PI * 2 * i) / n;
      const k = 0.90 + 0.16 * Math.sin(lobes * a) + 0.04 * Math.sin(2 * lobes * a);
      pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]);
    }
    const v = x => x.toFixed(1);
    let d = `M ${v(pts[0][0])} ${v(pts[0][1])}`;
    for (let i = 0; i < n; i += 1) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      d += ` C ${v(p1[0] + (p2[0] - p0[0]) / 6)} ${v(p1[1] + (p2[1] - p0[1]) / 6)}, ${v(p2[0] - (p3[0] - p1[0]) / 6)} ${v(p2[1] - (p3[1] - p1[1]) / 6)}, ${v(p2[0])} ${v(p2[1])}`;
    }
    return `${d} Z`;
  }
  // Un nombre écrit avec son signe (« −9 »).
  const nombreSigne = v => (typeof v === "number" ? `${v < 0 ? "−" : ""}${nombre(Math.abs(v))}` : String(v));
  // La largeur d'un texte (une estimation : les chiffres et les signes).
  const largeurTexte = (texte, taille) => Array.from(String(texte)).length * taille * 0.56;
  // Ce que montre le dessin : la réponse (correction, fin de J'écris) ou
  // le « ? ».
  const equationFini = o => !o.masque || Boolean(o.fini) || Boolean(o.donne);
  const couleurTrouvee = o => (o.donne ? EQUATION.encre : EQUATION.vert);

  // La case de 𝑥, le nombre cherché : 𝑥 en bleu, puis sa valeur en vert.
  function equationCherche(o, x, y, w, h) {
    const {encre, bleu, clair, vertClair} = EQUATION;
    const fini = equationFini(o);
    const vert = couleurTrouvee(o);
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fini ? (o.donne ? "#fff" : vertClair) : clair}" stroke="${encre}" stroke-width="2.5"/>`
      + `<text x="${x + w / 2}" y="${y + h / 2 + 8}" text-anchor="middle" font-size="23" font-weight="700" fill="${fini ? vert : bleu}">${fini ? `${LETTRE_X} = ` + nombre(o.valeur) : LETTRE_X}</text>`
      + `<rect x="${x + 1.7}" y="${y + 1.7}" width="${w - 3.4}" height="${h - 3.4}" fill="none" stroke="${fini ? vert : bleu}" stroke-width="3.5"/>`;
  }
  // « 𝑥/3 = 5 » (Gwenaël, 23/12/2026) : 𝑥 en haut, coupé en trois parts
  // 𝑥/3 ; chaque part vaut 5.
  function equationPartage(o) {
    const {largeur: W, encre, bleu} = EQUATION;
    const {a, c} = o.divise;
    const G = 20;
    const L = W - 2 * G;
    const w = L / a;
    const fini = equationFini(o);
    let s = "";
    for (let i = 0; i < a; i += 1) {
      const x = G + i * w;
      s += `<rect x="${x}" y="52" width="${w}" height="58" fill="#fff" stroke="${encre}" stroke-width="2.5"/>`
        + fractionSvg(x + w / 2, 81, LETTRE_X, a, {taille: 20, encre})
        + `<rect x="${x}" y="110" width="${w}" height="44" fill="#fff" stroke="${encre}" stroke-width="2.5"/>`
        + `<text x="${x + w / 2}" y="140" text-anchor="middle" font-size="${w < 40 ? 19 : 22}" font-weight="700" fill="${encre}">${nombre(c)}</text>`;
    }
    s += equationCherche(o, G, 6, L, 46)
      + `<text x="${W / 2}" y="188" text-anchor="middle" font-size="22" font-weight="800" fill="${fini ? couleurTrouvee(o) : bleu}">${o.ligne}${fini ? nombre(o.valeur) : "<tspan>?</tspan>"}</text>`;
    return `<svg class="dc-equation" viewBox="0 0 ${W} 200" role="img" aria-label="${decrireEquation(o)}">${s}</svg>`;
  }
  function equationBarre(o) {
    const {largeur: W, encre, bleu, clair, vertClair} = EQUATION;
    const G = 20;
    const L = W - 2 * G;
    const R = 52;
    const y1 = 6;
    const y2 = y1 + R;
    const fini = equationFini(o);
    const vert = couleurTrouvee(o);
    // (Lot 4e-B2 : le haut peut être fait de parts — « 3𝑥 − 5 = 16 », le
    // haut 𝑥 𝑥 𝑥, le bas 16 et 5.)
    if (o.divise) return equationPartage(o);
    // (« 𝑥 − 8 = 15 » : 𝑥, tout seul en haut, est le nombre cherché.)
    const seul = Boolean(o.haut) && o.haut.length === 1 && o.haut[0].x;
    let s = seul ? equationCherche(o, G, y1, L, R)
      : o.haut
      ? o.haut.map((p, i) => `<rect x="${G + i * L / o.haut.length}" y="${y1}" width="${L / o.haut.length}" height="${R}" fill="#fff" stroke="${encre}" stroke-width="2.5"/>`
        + `<text x="${G + (i + 0.5) * L / o.haut.length}" y="${y1 + 34}" text-anchor="middle" font-size="22" font-weight="700" fill="${encre}">${p.x ? LETTRE_X : nombre(p.v)}</text>`).join("")
      : `<rect x="${G}" y="${y1}" width="${L}" height="${R}" fill="#fff" stroke="${encre}" stroke-width="2.5"/>`
      + `<text x="${G + L / 2}" y="${y1 + 34}" text-anchor="middle" font-size="23" font-weight="700" fill="${encre}">${nombre(o.tout)}</text>`;
    // Les parts : 𝑥 + 7, à leur longueur (une petite part garde de quoi
    // porter son nombre) ; a𝑥, a parts égales ; a𝑥 + b (lot 4e-B2), les 𝑥
    // égaux et le nombre à sa longueur.
    const ws = o.parts.some(p => !p.x) && (o.parts.length === 2 || o.parts.some(p => p.x))
      ? largeursDe(o.parts.map(p => (p.x ? o.valeur : p.v)), L, o.parts.length > 2 ? 52 : 96)
      : o.parts.map(() => L / o.parts.length);
    const premiere = o.parts.findIndex(p => p.x);
    let x = G;
    let dessus = "";
    o.parts.forEach((p, i) => {
      const w = ws[i];
      if (p.x) {
        const cherchee = i === premiere;
        const fond = fini ? (o.donne ? "#fff" : vertClair) : cherchee ? clair : "#fff";
        const texte = fini ? nombre(o.valeur) : cherchee && !o.enX ? "?" : LETTRE_X;
        const couleur = fini ? vert : cherchee ? bleu : encre;
        s += `<rect x="${x}" y="${y2}" width="${w}" height="${R}" fill="${fond}" stroke="${encre}" stroke-width="2.5"/>`
          + `<text x="${x + w / 2}" y="${y2 + 34}" text-anchor="middle" font-size="${w < 48 ? 19 : 22}" font-weight="700" fill="${couleur}">${texte}</text>`;
        if (cherchee) dessus += `<rect x="${x + 1.7}" y="${y2 + 1.7}" width="${w - 3.4}" height="${R - 3.4}" fill="none" stroke="${fini ? vert : bleu}" stroke-width="3.5"/>`;
      } else {
        s += `<rect x="${x}" y="${y2}" width="${w}" height="${R}" fill="#fff" stroke="${encre}" stroke-width="2.5"/>`
          + `<text x="${x + w / 2}" y="${y2 + 34}" text-anchor="middle" font-size="22" font-weight="700" fill="${encre}">${nombre(p.v)}</text>`;
      }
      x += w;
    });
    s += dessus;
    // (Le « ? » de la ligne se remplit pendant la frappe, quand il est seul.)
    const fin = fini ? nombre(o.valeur) : o.parts.some(p => p.x) ? "?" : "<tspan>?</tspan>";
    s += `<text x="${W / 2}" y="${y2 + R + 34}" text-anchor="middle" font-size="22" font-weight="800" fill="${fini ? vert : bleu}">${o.ligne}${fin}</text>`;
    const H = y2 + R + 46;
    return `<svg class="dc-equation" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireEquation(o)}">${s}</svg>`;
  }

  function equationCotes(o) {
    const {largeur: W, encre, bleu, gris, orange} = EQUATION;
    const fini = equationFini(o);
    const vert = couleurTrouvee(o);
    const cx = W / 2;
    // (Lot 3e-B : le signe écrit — « ÷ (−3) » pour −3, « −12 » pour −12 ;
    // `nombre` écrit la valeur absolue, et « ÷ 3 » se lisait pour −3.)
    const signe = v => `${Number(v) < 0 ? "−" : ""}${nombre(v)}`;
    const div = `÷ ${Number(o.a) < 0 ? `(${signe(o.a)})` : nombre(o.a)}`;
    const wDiv = Math.max(64, largeurTexte(div, 18) + 22);
    let s = `<text x="${cx - 14}" y="38" text-anchor="end" font-size="28" font-weight="800" fill="${encre}">${o.membre}</text>`
      + `<text x="${cx}" y="38" text-anchor="middle" font-size="28" font-weight="800" fill="${encre}">=</text>`
      + `<text x="${cx + 14}" y="38" text-anchor="start" font-size="28" font-weight="800" fill="${encre}">${signe(o.c)}</text>`;
    // Les deux flèches, et « ÷ 4 » de chaque côté.
    const fleche = (xf, xp) => `<line x1="${xf}" y1="52" x2="${xf}" y2="100" stroke="${orange}" stroke-width="2.6"/>`
      + `<path d="M${xf - 6} 93 l6 8 l6 -8" fill="none" stroke="${orange}" stroke-width="2.6"/>`
      + `<rect x="${xp - wDiv / 2}" y="62" width="${wDiv}" height="28" rx="14" fill="#fff" stroke="${orange}" stroke-width="2"/>`
      + `<text x="${xp}" y="82" text-anchor="middle" font-size="18" font-weight="800" fill="${orange}">${div}</text>`;
    s += fleche(cx - 40, cx - 54 - wDiv / 2) + fleche(cx + 34, cx + 48 + wDiv / 2);
    // « 𝑥 = 7 ÷ 4 = ? », la fraction à la française quand elle est trouvée.
    const debut = `${LETTRE_X} = ${signe(o.c)} ${div} = `;
    // (Lot 3e-B : une solution négative s'écrit avec le vrai « − ».)
    const [num, den] = String(o.valeur).replace(/^-/, "−").split("/");
    const wFin = fini ? Math.max(num.length, den.length) * 24 * 0.62 + 6 : largeurTexte("?", 26);
    const wDebut = largeurTexte(debut, 26);
    const x0 = cx - (wDebut + wFin) / 2;
    s += `<text x="${x0 + wDebut}" y="138" text-anchor="end" font-size="26" font-weight="800" fill="${fini ? vert : bleu}">${debut.trim()}</text>`;
    s += fini ? fractionSvg(x0 + wDebut + wFin / 2 + 4, 131, num, den, {taille: 23, encre: vert})
      : `<text x="${x0 + wDebut + 4}" y="138" text-anchor="start" font-size="26" font-weight="800" fill="${bleu}">?</text>`;
    let H = 166;
    if (fini && o.decimal !== null && o.decimal !== undefined) {
      s += `<text x="${cx}" y="${H + 14}" text-anchor="middle" font-size="19" font-weight="700" fill="${gris}">en décimal\u00a0: ${signe(o.decimal)}\u00a0; et ${Number(o.decimal) < 0 ? `(${signe(o.decimal)})` : nombre(o.decimal)} × ${Number(o.a) < 0 ? `(${signe(o.a)})` : nombre(o.a)} = ${signe(o.c)}</text>`;
      H += 30;
    }
    return `<svg class="dc-equation" viewBox="0 0 ${W} ${H}" role="img" aria-label="${decrireEquation(o)}">${s}</svg>`;
  }

  function equationSplat(o) {
    const {encre, bleu, gris, plateau, bordPlateau} = EQUATION;
    const W = o.largeur || EQUATION.largeur;
    const vert = couleurTrouvee(o);
    const id = `dc-hachure-${(compteurEquations += 1)}`;
    const m = W / 2;
    const pw = m - 14;
    const places = Math.max(o.places || 0, o.gauche.length, o.droite.length);
    // (`unRang`, E1-3 : après le geste, une seule rangée, plus basse.)
    const deuxRangs = places > 4 && !o.unRang;
    const parRang = deuxRangs ? Math.ceil(places / 2) : Math.max(places, 1);
    const pas = Math.min(o.unRang ? 38 : 56, (pw - 12) / parRang);
    const r = Math.min(23, pas * 0.43);
    const H = deuxRangs ? 128 : o.unRang ? 44 : 84;
    let s = `<defs><pattern id="${id}" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)"><rect width="8" height="8" fill="rgba(255,255,255,0.35)"/><rect width="2.5" height="8" fill="rgba(91,114,134,0.5)"/></pattern></defs>`;
    s += `<rect x="6" y="4" width="${pw}" height="${H}" rx="9" fill="${plateau}" stroke="${bordPlateau}" stroke-width="2"/>`
      + `<rect x="${m + 8}" y="4" width="${pw}" height="${H}" rx="9" fill="${plateau}" stroke="${bordPlateau}" stroke-width="2"/>`
      + `<line x1="${m + 1}" y1="0" x2="${m + 1}" y2="${H + 8}" stroke="${encre}" stroke-width="4"/>`;
    // (Lot 9, E1-3 : `enleve`, le nombre de taches à toucher de chaque côté ;
    // une tache touchée, `touches`, se hachure. Sans toucher — le geste
    // donné —, les premières.)
    const touchees = cote => (o.touches || []).filter(t => t[0] === cote);
    const avecTouches = (liste, cote) => (!o.enleve ? liste : liste.map((obj, i) => {
      if (!obj.tache) return obj;
      const faites = touchees(cote);
      const id = `${cote}${i}`;
      if (faites.includes(id) || (!o.geste && !(o.touches || []).length && i < o.enleve)) return Object.assign({}, obj, {barre: true});
      return o.geste ? Object.assign({}, obj, {geste: id, assez: faites.length >= o.enleve}) : obj;
    }));
    const objet = (obj, cx, cy) => {
      let t = "";
      if (obj.geste) {
        const nu = objet(Object.assign({}, obj, {geste: null}), cx, cy);
        const zone = `<rect x="${(cx - pas / 2).toFixed(1)}" y="${(cy - 26).toFixed(1)}" width="${pas.toFixed(1)}" height="52" fill="#fff" fill-opacity="0"/>`;
        return obj.assez ? `<g data-geste-faux="${obj.geste}">${zone}${nu}</g>`
          : `<g class="dc-geste-cible" data-geste="${obj.geste}">${zone}${nu}<circle cx="${cx}" cy="${cy}" r="${(pas * .49).toFixed(1)}" fill="none" stroke="#165bc1" stroke-width="2.4" stroke-dasharray="4 3"/></g>`;
      }
      if (obj.tache) {
        // (La tache déborde de son rayon — ses lobes, son contour : quatre
        // taches côte à côte ne se touchent pas.)
        const rt = Math.min(r, pas * 0.39);
        t += `<path d="${blobPath(cx, cy, rt)}" fill="#000" stroke="rgba(0,0,0,0.18)" stroke-width="5"/>`
          + `<text class="dc-lettre" x="${cx}" y="${cy + rt * 0.32}" text-anchor="middle" font-size="${Math.round(rt * 0.95)}" font-weight="700" fill="#fff">${LETTRE_X}</text>`;
        // (Lot 4e-B2 : 𝑥 des deux côtés — la même tache enlevée des deux
        // plateaux, hachurée comme un jeton.)
        if (obj.barre) t += `<path d="${blobPath(cx, cy, rt)}" fill="url(#${id})" stroke="${gris}" stroke-width="2.5"/>`;
      } else {
        const neg = obj.v < 0;
        const trouve = Boolean(obj.trouve);
        const fond = trouve ? EQUATION.vertClair : o.rel ? (neg ? REL.rougeClair : REL.vertClair) : "#fff";
        const bord = trouve ? EQUATION.vert : o.rel ? (neg ? REL.rouge : REL.vert) : encre;
        const texte = nombreSigne(obj.v);
        const couleur = trouve ? EQUATION.vert : bord;
        t += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fond}" stroke="${bord}" stroke-width="2.5"/>`
          + `<text x="${cx}" y="${cy + 6.5}" text-anchor="middle" font-size="${texte.length > 2 ? Math.min(17, r * 0.8) : Math.min(20, r * 0.95)}" font-weight="800" fill="${couleur}">${texte}</text>`;
        // Enlevé : hachuré, comme dans SPLAT! (jamais barré).
        if (obj.barre) t += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})" stroke="${gris}" stroke-width="2.5"/>`;
      }
      // « Une tache, une part » : les deux entourés.
      if (obj.marque) t += `<circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="none" stroke="${bleu}" stroke-width="2.4" stroke-dasharray="5 3"/>`;
      return t;
    };
    const placer = (liste, x0) => {
      const n = liste.length;
      const rangs = deuxRangs && n > parRang ? 2 : 1;
      const parLigne = Math.ceil(n / rangs);
      liste.forEach((obj, i) => {
        const rang = Math.floor(i / parLigne);
        const dansRang = rang === rangs - 1 ? n - parLigne * (rangs - 1) : parLigne;
        const k = i - rang * parLigne;
        const cx = x0 + pw / 2 + (k - (dansRang - 1) / 2) * pas;
        const cy = 4 + (rangs === 2 ? (rang === 0 ? H * 0.29 : H * 0.71) : H / 2);
        s += objet(obj, cx, cy);
      });
    };
    const listes = [avecTouches(o.gauche, "g"), avecTouches(o.droite, "d")];
    placer(listes[0], 6);
    placer(listes[1], m + 8);
    let y = H + 36;
    (o.lignes || []).forEach(l => {
      const voile = o.masque && !o.fini && !o.donne && !l.trouve;
      const valeur = l.valeur === undefined ? "" : voile ? "?" : l.valeur;
      const couleur = l.gris ? gris : valeur === "?" ? bleu : (l.trouve || !o.masque) && l.valeur !== undefined ? vert : encre;
      s += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-size="${l.gris ? 18 : 21}" font-weight="${l.gris ? 700 : 800}" fill="${couleur}">${l.texte}${valeur}</text>`;
      y += 32;
    });
    return `<svg class="dc-equation dc-splat" viewBox="0 0 ${W} ${(o.lignes || []).length ? y - 18 : H + 10}" role="img" aria-label="${decrireEquation(o)}">${s}</svg>`;
  }

  function equationImage(o) {
    if (o.sorte === "cotes") return equationCotes(o);
    if (o.sorte === "splat") return equationSplat(o);
    return equationBarre(o);
  }
  function decrireEquation(o) {
    const fini = equationFini(o);
    if (o.divise) return `Le schéma en barres : 𝑥 en haut ; dessous, ${o.divise.a} parts égales, 𝑥 sur ${o.divise.a} ; chaque part vaut ${nombre(o.divise.c)}. ${fini ? `𝑥 = ${nombre(o.valeur)}` : "𝑥, un nombre à trouver"}.`;
    if (o.sorte === "barre") {
      const parts = o.parts.map(p => (p.x ? "𝑥" : nombre(p.v))).join(", ");
      return `Le schéma en barres : le tout, ${o.haut && o.haut.length === 1 && o.haut[0].x ? "𝑥" : nombre(o.tout)} ; dessous, les parts : ${parts}. ${fini ? `𝑥 = ${nombre(o.valeur)}` : "𝑥, un nombre à trouver"}.`;
    }
    if (o.sorte === "cotes") return `${o.membre} = ${Number(o.c) < 0 ? "−" : ""}${nombre(o.c)} : je divise par ${Number(o.a) < 0 ? "−" : ""}${nombre(o.a)} de chaque côté. ${fini ? `𝑥 = ${String(o.valeur).replace(/^-/, "−").replace("/", " sur ")}` : "𝑥, un nombre à trouver"}.`;
    const cote = liste => liste.map(obj => (obj.tache ? "une tache 𝑥" : `${nombreSigne(obj.v)}${obj.barre ? " (enlevé)" : ""}`)).join(", ");
    const lignes = (o.lignes || []).map(l => `${l.texte}${l.valeur === undefined ? "" : o.masque && !o.fini && !o.donne && !l.trouve ? "?" : l.valeur}`).join(". ");
    return `SPLAT!, deux plateaux, la même quantité de chaque côté. À gauche : ${cote(o.gauche)}. À droite : ${cote(o.droite)}. ${lignes}.`.replace(/\?\./g, "un nombre à trouver.");
  }

  // ============================================ lot 5e-C2b : le calcul littéral
  // Choix de Gwenaël du 03/12 (planche « planche-5e-C2-1 ») : ses tuiles
  // vert et rouge dans « On te montre » (son générateur, ses fiches de 3e),
  // puis l'abstraction — son tableau (« × | 2𝑥 | −5 » sur « 3 | ? | ? », et
  // à l'envers pour factoriser), les deux familles marquées pour réduire.
  // Les « ? » ont un nom (`id`) ; `trouves` : ceux déjà trouvés (J'écris,
  // la leçon) ; sans `masque`, tout est trouvé (la correction, en vert) ;
  // `donne` : la réponse montrée (« Je ne sais pas »), à l'encre.
  // (Le vert des tuiles n'est pas le vert « trouvé », règle 26.)
  // (24/12, choix de Gwenaël : la même tuile 𝑥 partout, celle de son site,
  // 3,2 fois la tuile 1 — jamais 2 fois juste, 𝑥 aurait l'air de valoir 2.)
  const TUILE_X = 3.2;
  const LITTERAL = Object.freeze({largeur: 380, tuileV: "#6cc070", tuileVB: "#2e7d32", tuileR: "#e8483e", tuileRB: "#a61b13", texteTuile: "#10261a"});
  const litTrouve = (o, id) => !o.masque || Boolean(o.donne) || (o.trouves || []).includes(id);
  // Une ligne : du texte et des {id, v} — « ? » tant que pas trouvé.
  // (V9 : `miroirsLit`, le « ? » de chaque case — il recopie ce que
  // l'élève tape.)
  // (Lot « les derniers ? », 23/12 : « □ » à la place du « ? » ; en
  // J'écris, `remplir` = la case de la ligne en cours, elle écrit ce que
  // l'élève tape.)
  const litMiroir = (o, id, suite = "", vide = "□") => (o.remplir === id
    ? ` class="dc-miroir" data-case="seul" data-vide="${vide}"${suite ? ` data-suite="${suite}"` : ""}`
    : o.miroirsLit && o.miroirsLit[id] !== undefined
      ? ` class="dc-miroir" data-case="${o.miroirsLit[id]}" data-vide="${vide}"${suite ? ` data-suite="${suite}"` : ""}` : "");
  // (« −2𝑥 − 18 » : le signe du deuxième terme est une soustraction, avec ses
  // espaces, comme dans le calcul.)
  const litSuite = (ligne, i) => (i > 1 && /^−\d/.test(ligne[i].v) && / $/.test(ligne[i - 1]) && !/[=+−×(] $/.test(ligne[i - 1]) ? `− ${ligne[i].v.slice(1)}` : ligne[i].v);
  const litLigne = (o, ligne) => ligne.map((m, i) => (typeof m === "string" ? m : litTrouve(o, m.id) ? litSuite(ligne, i) : litMiroir(o, m.id) ? `<tspan${litMiroir(o, m.id)}>□</tspan>` : "□")).join("");
  const litLigneFinie = (o, ligne) => ligne.every(m => typeof m === "string" || litTrouve(o, m.id));
  const litCouleurLigne = (o, ligne, attente = EQUATION.bleu) => (!litLigneFinie(o, ligne) ? attente : o.donne ? EQUATION.encre : EQUATION.vert);
  // (La largeur d'un texte, à peu près : pour placer les cadres des familles.)
  const litLargeur = (texte, fs) => [...texte].reduce((t, c) => t + (c === " " ? 0.28 : /[(),]/.test(c) ? 0.36 : 0.6) * fs, 0);
  function litTuile(x, y, w, h, lab, neg, fs) {
    const {tuileV, tuileVB, tuileR, tuileRB, texteTuile} = LITTERAL;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${neg ? tuileR : tuileV}" stroke="${neg ? tuileRB : tuileVB}" stroke-width="2"/>`
      + (lab ? `<text x="${x + w / 2}" y="${y + h / 2 + fs * 0.36}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${texteTuile}">${lab}</text>` : "");
  }
  // (« On te montre » qui bouge : une tuile nommée se suit d'une étape à
  // l'autre ; `de`, la tuile dont elle part quand elle apparaît.)
  const litPiece = (nom, tuile, de) => `<g data-piece="${nom}"${de ? ` data-de="${de}"` : ""}>${tuile}</g>`;
  const litVide = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${EQUATION.clair}" stroke="${EQUATION.bleu}" stroke-width="2" stroke-dasharray="5 3"/>`;
  // Réduire : les termes, les 𝑥 encadrés en bleu, les nombres entourés en
  // orange pointillé ; le « − » reste dans le cadre de son terme. Dessous,
  // une ligne par famille.
  function litFamilles(o) {
    const W = LITTERAL.largeur;
    const {encre, bleu, orange} = EQUATION;
    const fs = 23;
    const pad = 8;
    const sep = litLargeur(" + ", fs) + 4;
    const morceaux = o.termes.map((t, i) => ({t, ecrit: (i && t.op === "−" ? "− " : "") + t.t, plus: i > 0 && t.op !== "−"}));
    const largeurs = morceaux.map(m => litLargeur(m.ecrit, fs) + 2 * pad);
    const total = largeurs.reduce((a, b) => a + b, 0) + morceaux.slice(1).reduce((a, m) => a + (m.plus ? sep : 10), 0);
    let x = (W - total) / 2;
    const y = 10;
    const h = 38;
    let s = "";
    morceaux.forEach((m, i) => {
      if (i) {
        if (m.plus) { s += `<text x="${x + sep / 2}" y="${y + 27}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${encre}">+</text>`; x += sep; }
        else x += 10;
      }
      const w = largeurs[i];
      s += m.t.x
        ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="${bleu}" stroke-width="2.5"/>`
        : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="none" stroke="${orange}" stroke-width="2.5" stroke-dasharray="5 3"/>`;
      s += `<text x="${x + w / 2}" y="${y + 27}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${encre}">${m.ecrit}</text>`;
      x += w;
    });
    let yl = y + h + 36;
    (o.lignes || []).forEach(ligne => {
      const famille = ligne.some(m => typeof m !== "string" && m.id === "n") ? orange : bleu;
      s += `<text x="${W / 2}" y="${yl}" text-anchor="middle" font-size="21" font-weight="800" fill="${litCouleurLigne(o, ligne, famille)}">${litLigne(o, ligne)}</text>`;
      yl += 32;
    });
    return `<svg class="dc-equation dc-litteral" viewBox="0 0 ${W} ${yl - 18}" role="img" aria-label="${decrireLitteral(o)}">${s}</svg>`;
  }
  // Le tableau de ses fiches : « × », le bord du haut, le bord de gauche,
  // les cases ; dessous, la ligne du calcul.
  // (La ligne du calcul, ses cases « □ » : pour la comparer à l'encadré.)
  const litLigneNue = ligne => ligne.map(m => (typeof m === "object" ? "□" : m)).join("");
  // (`data-point-en-cours` : deux cases cherchées côte à côte, un seul « ? »,
  // celui de la case où l'élève tape — la page le déplace avec lui.)
  function litTableau(o) {
    const {encre, bleu, clair, vertClair} = EQUATION;
    const W = LITTERAL.largeur;
    const cw = 92;
    const ch = 46;
    const x0 = (W - cw * (o.haut.length + 1)) / 2;
    const y0 = 6;
    const cellule = (x, y, texte, id, gras) => {
      const cherche = (o.cherche || []).includes(id);
      const trouve = cherche && litTrouve(o, id);
      const vert = o.donne ? encre : EQUATION.vert;
      // (« 2(2𝑥 − 5) = □𝑥 − □ » : le « − » est déjà écrit devant la case,
      // l'élève tape 10 ; dans le tableau, 2 × (−5) s'écrit −10.)
      const dansLigne = o.ligne.find(m => m && typeof m === "object" && m.id === id);
      const avant = o.miroirsLit && o.remplir !== id && /^−/.test(String(texte)) && dansLigne && /^\d/.test(String(dansLigne.v)) ? ' data-avant="−"' : "";
      const [ecrit, couleur, fond] = !cherche ? [texte, encre, "#fff"] : trouve ? [texte, vert, o.donne ? "#fff" : vertClair] : ["", bleu, clair];
      let r = `<rect${cherche && !trouve ? ' data-cherche=""' : ""} x="${x}" y="${y}" width="${cw}" height="${ch}" fill="${fond}" stroke="${encre}" stroke-width="2"/>`
        + `<text${cherche && !trouve ? litMiroir(o, id, (nombreDe(texte) || {suite: ""}).suite, "") + avant : ""} x="${x + cw / 2}" y="${y + 31}" text-anchor="middle" font-size="22" font-weight="${gras ? 800 : 700}" fill="${couleur}">${ecrit}</text>`;
      if (cherche) r += `<rect x="${x + 1.7}" y="${y + 1.7}" width="${cw - 3.4}" height="${ch - 3.4}" fill="none" stroke="${trouve ? vert : bleu}" stroke-width="3.5"/>`;
      return r;
    };
    let s = `<rect x="${x0}" y="${y0}" width="${cw}" height="${ch}" fill="${clair}" stroke="${encre}" stroke-width="2"/>`
      + `<text x="${x0 + cw / 2}" y="${y0 + 31}" text-anchor="middle" font-size="23" font-weight="700" fill="${encre}">×</text>`;
    o.haut.forEach((t, i) => { s += cellule(x0 + cw * (i + 1), y0, t, `h${i}`, true); });
    s += cellule(x0, y0 + ch, o.k, "k", true);
    o.cases.forEach((t, i) => { s += cellule(x0 + cw * (i + 1), y0 + ch, t, `c${i}`, false); });
    if (o.sansLigne || repete(o, litLigneNue(o.ligne))) return `<svg class="dc-equation dc-litteral" data-point-en-cours="" viewBox="0 0 ${W} ${y0 + 2 * ch + 6}" role="img" aria-label="${decrireLitteral(o)}">${s}</svg>`;
    const yl = y0 + 2 * ch + 38;
    s += `<text x="${W / 2}" y="${yl}" text-anchor="middle" font-size="21" font-weight="800" fill="${litCouleurLigne(o, o.ligne)}">${litLigne(o, o.ligne)}</text>`;
    return `<svg class="dc-equation dc-litteral" data-point-en-cours="" viewBox="0 0 ${W} ${yl + 12}" role="img" aria-label="${decrireLitteral(o)}">${s}</svg>`;
  }
  // La ligne du calcul sous les tuiles. `sansLigne` (« J'apprends ») : le
  // calcul est déjà écrit au-dessus, le dessin prend sa place.
  const litAvecLigne = (o, s, W, yl, attente) => {
    const ligne = o.sansLigne ? "" : `<text x="${W / 2}" y="${yl}" text-anchor="middle" font-size="21" font-weight="800" fill="${litCouleurLigne(o, o.ligne, attente)}">${litLigne(o, o.ligne)}</text>`;
    return `<svg class="dc-equation dc-litteral" viewBox="0 0 ${W} ${o.sansLigne ? yl - 26 : yl + 12}" role="img" aria-label="${decrireLitteral(o)}">${s}${ligne}</svg>`;
  };
  // « On te montre », réduire : une rangée de tuiles. Étape 0, dans l'ordre
  // de l'expression ; 1, les 𝑥 ensemble (encadrés en bleu) ; 2, les 1
  // ensemble, la paire nulle entourée (« = 0 »). La taille ne change pas.
  function litDeuxRangs(o, groupes, {pas, tl, hx, orange}) {
    const W = Math.max(...groupes.map(g => g.length * pas + 30), o.sansLigne ? 0 : litLargeur(litLigne({}, o.ligne), 21) + 24);
    let y = 10;
    let s = "";
    groupes.forEach(g => {
      // (Rangées mélangées, avant le tri : les 1 posés au pied des 𝑥.)
      const h = g.some(t => t.x) ? hx : tl;
      const debut = (W - g.length * pas + pas - tl) / 2;
      const nulles = g.some(t => t.debut);
      g.forEach((t, i) => {
        const x = debut + i * pas;
        s += litPiece(`t${t.rang}`, t.x ? litTuile(x, y, tl, h, t.neg ? `−${LETTRE_X}` : LETTRE_X, t.neg, 17) : litTuile(x, y + h - tl, tl, tl, t.neg ? "−1" : "1", t.neg, 13));
        if (t.debut) s += `<rect x="${x - 2}" y="${y - 4}" width="${pas + tl + 4}" height="${h + 8}" rx="9" fill="none" stroke="${orange}" stroke-width="3"/>`
          + `<text x="${x + (pas + tl) / 2}" y="${y + h + 22}" text-anchor="middle" font-size="16" font-weight="800" fill="${orange}">= 0</text>`;
      });
      y += h + (nulles ? 36 : 18);
    });
    const yl = y + 18;
    return litAvecLigne(o, s, W, yl);
  }
  function litRangee(o) {
    const {bleu, orange} = EQUATION;
    const pas = 30;
    const tl = 26;
    const hx = tl * TUILE_X;
    const tuiles = [];
    o.termes.forEach((t, i) => { for (let k = 0; k < t.nombre; k += 1) tuiles.push({x: t.x, neg: t.neg, terme: i, rang: tuiles.length}); });
    // (« On te montre », la 1re étape : les termes dans l'ordre du calcul,
    // posés sur la même ligne, un écart entre deux termes.)
    if (o.enOrdre) {
      const entre = 16;
      const L = (tuiles.length - 1) * pas + tl + (o.termes.length - 1) * entre;
      const pieces = tuiles.map((t, i) => {
        const x = 15 + i * pas + t.terme * entre;
        return litPiece(`t${t.rang}`, t.x ? litTuile(x, 10, tl, hx, t.neg ? `−${LETTRE_X}` : LETTRE_X, t.neg, 17) : litTuile(x, 10 + hx - tl, tl, tl, t.neg ? "−1" : "1", t.neg, 13));
      });
      return `<svg class="dc-equation dc-litteral" viewBox="0 0 ${L + 30} ${hx + 20}" role="img" aria-label="Les tuiles, dans l’ordre du calcul.">${pieces.join("")}</svg>`;
    }
    const etape = o.masque ? (o.donne ? 2 : Math.min(2, o.etape || 0)) : 2;
    let groupes;
    // (Les paires nulles d'une famille : ce qui reste d'abord, puis chaque
    // tuile et son opposée, entourées.)
    const apparier = liste => {
      const pos = liste.filter(t => !t.neg);
      const neg = liste.filter(t => t.neg);
      const paires = Math.min(pos.length, neg.length);
      const ordre = pos.slice(0, pos.length - paires).concat(neg.slice(paires));
      for (let k = 0; k < paires; k += 1) ordre.push(Object.assign({paire: k, debut: true}, pos[pos.length - paires + k]), Object.assign({paire: k}, neg[k]));
      return ordre;
    };
    if (etape === 0) groupes = [tuiles];
    else {
      // (Lot « compléter le cycle 4 », « Réduire avec des négatifs » : les
      // paires 𝑥 et −𝑥 aussi, dès que les 𝑥 sont ensemble — `pairesX`.)
      const xs = o.pairesX && !o.sansPaires ? apparier(tuiles.filter(t => t.x)) : tuiles.filter(t => t.x);
      const uns = tuiles.filter(t => !t.x);
      groupes = [xs, etape === 1 || o.sansPaires ? uns : apparier(uns)];
    }
    const ecart = 22;
    // (`deuxRangs` : les 𝑥 sur une rangée, les 1 dessous — des tuiles plus
    // grandes au téléphone.)
    if (o.deuxRangs && etape === 0) groupes = tuiles.length > 14 ? [tuiles.slice(0, Math.ceil(tuiles.length / 2)), tuiles.slice(Math.ceil(tuiles.length / 2))] : [tuiles];
    if (o.deuxRangs) return litDeuxRangs(o, groupes.filter(g => g.length), {pas, tl, hx, orange});
    const largeur = tuiles.length * pas + (groupes.length - 1) * ecart;
    // (La largeur au plus juste : au téléphone, le dessin prend la place.)
    // (La même largeur à chaque étape : l'écart des deux groupes compte
    // dès le début.)
    const W = Math.max(tuiles.length * pas + ecart + 40, o.sansLigne ? 0 : litLargeur(litLigne({}, o.ligne), 21) + 24);
    let x = (W - largeur) / 2;
    const y = 10;
    let s = "";
    groupes.forEach((g, gi) => {
      if (gi) x += ecart;
      const debut = x;
      g.forEach(t => {
        s += t.x ? litTuile(x, y, tl, hx, t.neg ? `−${LETTRE_X}` : LETTRE_X, t.neg, 17) : litTuile(x, y + hx - tl, tl, tl, t.neg ? "−1" : "1", t.neg, 13);
        if (t.debut && t.x) {
          s += `<rect x="${x - 4}" y="${y - 4}" width="${pas + tl + 8}" height="${hx + 8}" rx="9" fill="none" stroke="${orange}" stroke-width="3"/>`
            + `<text x="${x + (pas + tl) / 2}" y="${y + hx + 26}" text-anchor="middle" font-size="18" font-weight="800" fill="${orange}">= 0</text>`;
        } else if (t.debut) {
          s += `<rect x="${x - 4}" y="${y + hx - tl - 4}" width="${pas + tl + 8}" height="${tl + 8}" rx="9" fill="none" stroke="${orange}" stroke-width="3"/>`
            + `<text x="${x + (pas + tl) / 2}" y="${y + hx + 26}" text-anchor="middle" font-size="18" font-weight="800" fill="${orange}">= 0</text>`;
        }
        x += pas;
      });
      if (etape >= 1 && gi === 0) s += `<rect x="${debut - 5}" y="${y - 5}" width="${x - debut - pas + tl + 10}" height="${hx + 10}" rx="8" fill="none" stroke="${bleu}" stroke-width="2.5" stroke-dasharray="6 4"/>`;
    });
    const yl = y + hx + 58;
    return litAvecLigne(o, s, W, yl);
  }
  // « On te montre », développer et factoriser : le rectangle de k
  // rangées, le bord du haut (a𝑥 ± b), le bord de gauche (k), la croix du
  // tableau. Développer : les bords sont là, l'intérieur se remplit (les 𝑥
  // à la 1re ligne, les 1 à la 2e). Factoriser : l'intérieur est là, je
  // cherche le bord du haut.
  function litRectangle(o) {
    const {encre, bleu} = EQUATION;
    const u1 = 20;
    const ux = u1 * TUILE_X;
    const h = u1;
    const neg = o.b < 0;
    const nb = Math.abs(o.b);
    const L = o.a * ux + nb * u1;
    // (La largeur au plus juste : au téléphone, le dessin prend la place ;
    // la ligne la plus longue est celle qui est finie.)
    const W = Math.max(L + 84, o.sansLigne ? 0 : litLargeur(litLigne({}, o.ligne), 21) + 24);
    const x0 = (W - L) / 2 + 18;
    const y0 = h + 12;
    const dev = o.mode === "developper";
    const xsVus = dev ? o.plein || litTrouve(o, o.xNeg ? "c1" : "c0") : litTrouve(o, "h0");
    const unsVus = dev ? o.plein || litTrouve(o, o.xNeg ? "c0" : "c1") : litTrouve(o, "h1");
    let s = "";
    // Le bord du haut.
    let x = x0;
    for (let i = 0; i < o.a; i += 1) { s += dev || xsVus ? litPiece(`hx${i}`, litTuile(x, y0 - h - 6, ux, h, o.xNeg ? `−${LETTRE_X}` : LETTRE_X, Boolean(o.xNeg), 17), `x0-${i}`) : litVide(x, y0 - h - 6, ux, h); x += ux; }
    for (let i = 0; i < nb; i += 1) { s += dev || unsVus ? litPiece(`hu${i}`, litTuile(x, y0 - h - 6, u1, h, neg ? "−1" : "1", neg, 12), `u0-${i}`) : litVide(x, y0 - h - 6, u1, h); x += u1; }
    // Le bord de gauche : k (lot 4e-B2 : un k négatif, des tuiles −1 ; les
    // tuiles de l'intérieur sont RETOURNÉES, rouge pour vert — le bouton
    // « Opposé » de Gwenaël).
    const kNeg = o.k < 0;
    const nk = Math.abs(o.k);
    for (let j = 0; j < nk; j += 1) s += litPiece(`k${j}`, litTuile(x0 - h - 6, y0 + j * h, h, h, kNeg ? "−1" : "1", kNeg, 12));
    // L'intérieur.
    for (let j = 0; j < nk; j += 1) {
      x = x0;
      for (let i = 0; i < o.a; i += 1) { s += !dev || xsVus ? litPiece(`x${j}-${i}`, litTuile(x, y0 + j * h, ux, h, kNeg !== Boolean(o.xNeg) ? `−${LETTRE_X}` : LETTRE_X, kNeg !== Boolean(o.xNeg), 17), `hx${i}`) : litVide(x, y0 + j * h, ux, h); x += ux; }
      for (let i = 0; i < nb; i += 1) { s += !dev || unsVus ? litPiece(`u${j}-${i}`, litTuile(x, y0 + j * h, u1, h, neg !== kNeg ? "−1" : "1", neg !== kNeg, 12), `hu${i}`) : litVide(x, y0 + j * h, u1, h); x += u1; }
    }
    // (« On te montre », factoriser : les tuiles pas encore rangées.)
    if (o.vrac) return `<svg class="dc-equation dc-litteral" viewBox="0 0 ${W} ${y0 + nk * h + 14}" role="img" aria-label="Les tuiles, en tas.">${litVrac(o, {W, H: y0 + nk * h + 14, ux, u1, h, nb, nk, neg})}</svg>`;
    // La croix du tableau.
    s += `<line x1="${x0 - h - 10}" y1="${y0 - 3}" x2="${x0 + L + 4}" y2="${y0 - 3}" stroke="${encre}" stroke-width="2"/>`
      + `<line x1="${x0 - 3}" y1="${y0 - h - 10}" x2="${x0 - 3}" y2="${y0 + nk * h + 4}" stroke="${encre}" stroke-width="2"/>`;
    const yl = y0 + nk * h + 40;
    return litAvecLigne(o, s, W, yl, bleu);
  }
  // Développer deux parenthèses (L2-7) : le même rectangle, avec 𝑥 et des 1
  // sur les deux bords. Dedans : les 𝑥², les 𝑥 debout, les 𝑥 couchées, les 1.
  // Une tuile est rouge quand ses deux bords n'ont pas la même couleur.
  //   o : {outil: "litteral", sorte: "produit", haut: [a, b], gauche: [c, d]} pour
  //   (c𝑥 + d)(a𝑥 + b) ; `vues` : 0, les bords ; 1, les 𝑥² ; 2, les 𝑥 ; 3, tout.
  function litProduit(o) {
    const {encre} = EQUATION;
    const u = 20;
    const ux = u * TUILE_X;
    const vues = o.vues === undefined ? 3 : o.vues;
    const bord = ([a, b]) => Array.from({length: a + Math.abs(b)}, (_, i) => ({x: i < a, neg: i >= a && b < 0, debut: i < a ? i * ux : a * ux + (i - a) * u, cote: i < a ? ux : u}));
    const haut = bord(o.haut);
    const gauche = bord(o.gauche);
    const long = tuiles => tuiles.reduce((somme, t) => somme + t.cote, 0);
    const L = long(haut);
    const H = long(gauche);
    // (Au moins 250 de large : un petit rectangle ne devient pas géant à l'ordinateur.)
    const W = Math.max(250, L + u + 30);
    const x0 = (W - L - u - 30) / 2 + u + 18;
    const y0 = u + 12;
    const nom = (lettre, neg) => (neg ? "−" : "") + lettre;
    const fs = lettre => (lettre === "1" ? 12 : 16);
    let s = "";
    haut.forEach((t, i) => { const l = t.x ? LETTRE_X : "1"; s += litPiece(`h${i}`, litTuile(x0 + t.debut, y0 - u - 6, t.cote, u, nom(l, t.neg), t.neg, fs(l))); });
    gauche.forEach((t, j) => { const l = t.x ? LETTRE_X : "1"; s += litPiece(`g${j}`, litTuile(x0 - u - 6, y0 + t.debut, u, t.cote, nom(l, t.neg), t.neg, fs(l))); });
    gauche.forEach((g, j) => haut.forEach((h, i) => {
      const [x, y] = [x0 + h.debut, y0 + g.debut];
      const rang = h.x && g.x ? 1 : h.x || g.x ? 2 : 3;
      if (rang > vues) { s += litVide(x, y, h.cote, g.cote); return; }
      const neg = h.neg !== g.neg;
      const l = rang === 2 ? LETTRE_X : "1";
      s += litPiece(`c${j}-${i}`, rang === 1 ? litTuileCarre(x, y, h.cote, g.cote, `${LETTRE_X}²`) : litTuile(x, y, h.cote, g.cote, nom(l, neg), neg, fs(l)), rang === 2 && g.x ? `h${i}` : rang === 2 ? `g${j}` : `h${i}`);
    }));
    s += `<line x1="${x0 - u - 10}" y1="${y0 - 3}" x2="${x0 + L + 4}" y2="${y0 - 3}" stroke="${encre}" stroke-width="2"/>`
      + `<line x1="${x0 - 3}" y1="${y0 - u - 10}" x2="${x0 - 3}" y2="${y0 + H + 4}" stroke="${encre}" stroke-width="2"/>`;
    return `<svg class="dc-equation dc-litteral" viewBox="0 0 ${W} ${y0 + H + 8}" role="img" aria-label="${decrireLitteral(o)}">${s}</svg>`;
  }
  // Les mêmes tuiles avant d'être rangées : les 𝑥, puis les 1, en tas, dans
  // la place du rectangle.
  function litVrac(o, {W, H, ux, u1, h, nb, nk, neg}) {
    const xs = [];
    const uns = [];
    for (let j = 0; j < nk; j += 1) {
      for (let i = 0; i < o.a; i += 1) xs.push(`x${j}-${i}`);
      for (let i = 0; i < nb; i += 1) uns.push(`u${j}-${i}`);
    }
    const ecart = 5;
    const ranger = (noms, w, parLigne) => noms.map((nom, i) => ({nom, x: (i % parLigne) * (w + ecart), y: Math.floor(i / parLigne) * (h + ecart)}));
    const tient = w => Math.floor((W - 10 + ecart) / (w + ecart));
    const blocs = [ranger(xs, ux, Math.min(tient(ux), Math.max(3, Math.ceil(xs.length / 2)))), ranger(uns, u1, Math.min(tient(u1), 10))];
    const haut = b => b[b.length - 1].y + h;
    let y = Math.max(2, (H - haut(blocs[0]) - haut(blocs[1]) - 14) / 2);
    let s = "";
    blocs.forEach((bloc, n) => {
      const w = n ? u1 : ux;
      const x0 = (W - Math.max(...bloc.map(t => t.x)) - w) / 2;
      bloc.forEach(t => { s += litPiece(t.nom, litTuile(x0 + t.x, y + t.y, w, h, n ? (neg ? "−1" : "1") : LETTRE_X, Boolean(n && neg), n ? 12 : 17)); });
      y += haut(bloc) + 14;
    });
    return s;
  }
  function litteralImage(o) {
    if (o.sorte === "tableau") return litTableau(o);
    if (o.sorte === "tuiles") return litRangee(o);
    if (o.sorte === "rectangle") return litRectangle(o);
    if (o.sorte === "aire") return litAire(o);
    if (o.sorte === "produit") return litProduit(o);
    return litFamilles(o);
  }
  function decrireLitteral(o) {
    const ligne = l => litLigne(o, l).replace(/<[^>]+>/g, "").replace(/[?□]/g, "un nombre à trouver");
    if (o.sorte === "familles") {
      const xs = o.termes.filter(t => t.x).map(t => (t.op === "−" ? `− ${t.t}` : t.t)).join(", ");
      const ns = o.termes.filter(t => !t.x).map(t => (t.op === "−" ? `− ${t.t}` : t.t)).join(", ");
      return `Les deux familles : les termes en 𝑥, ${xs}${ns ? ` ; les nombres, ${ns}` : ""}. ${(o.lignes || []).map(ligne).join(". ")}.`;
    }
    if (o.sorte === "tableau") {
      const cellule = (t, id) => ((o.cherche || []).includes(id) && !litTrouve(o, id) ? "un nombre à trouver" : t);
      return `Le tableau : sur le bord du haut, ${o.haut.map((t, i) => cellule(t, `h${i}`)).join(" et ")} ; sur le bord de gauche, ${cellule(o.k, "k")} ; dans les cases, ${o.cases.map((t, i) => cellule(t, `c${i}`)).join(" et ")}. ${ligne(o.ligne)}.`;
    }
    if (o.sorte === "tuiles") return `Les tuiles : les 𝑥 ensemble, les 1 ensemble, ${o.pairesX ? "une tuile 𝑥 et une tuile −𝑥 font 0, " : ""}une tuile 1 et une tuile −1 font 0. ${ligne(o.ligne)}.`;
    if (o.sorte === "produit") {
      const bord = ([a, b]) => `${a > 1 ? a : ""}𝑥 ${b < 0 ? "−" : "+"} ${Math.abs(b)}`;
      const [a, b] = o.haut;
      const [c, d] = o.gauche;
      const sorte = (n, nom) => `${Math.abs(n)} tuiles ${n < 0 ? "−" : ""}${nom}`;
      return `Le rectangle de tuiles : en haut, ${bord(o.haut)} ; à gauche, ${bord(o.gauche)}. Dedans : ${sorte(a * c, "𝑥²")}, ${sorte(b * c, "𝑥")} et ${sorte(a * d, "𝑥")}, ${sorte(b * d, "1")}.`;
    }
    // (Relecture Codex du 06/12 : k négatif, « 3 rangées retournées », pas « −3 rangées ».)
    return `Le rectangle de tuiles : ${Math.abs(o.k)} rangées${o.k < 0 ? " retournées" : ""} de ${o.xNeg ? "−" : ""}${o.a}𝑥 ${o.b < 0 ? "−" : "+"} ${Math.abs(o.b)}. ${ligne(o.ligne)}.`;
  }

  // Lot « parcours d'une étoile » (planche PE-2 validée par Gwenaël le
  // 05/12, aides des décimaux) : un dessin avec des lignes écrites autour —
  // au-dessus (`avant`), en dessous (`apres`). Une ligne : {texte, ton} ;
  // ton "vert" (ce qui est déjà fait), "regle" (la règle, dans un cadre
  // bleu : « ÷ 0,5, c'est × 2 »), "controle" (🔎 l'ordre de grandeur, en
  // gris), "fort" (l'étape à faire, plus grande) ; sinon une phrase. Le
  // dessin (`image`, facultatif) garde son tracé, centré. Une seule image
  // SVG, pour que la page la mesure comme les autres.
  const AL_TONS = Object.freeze({
    phrase: {taille: 18, haut: 30, couleur: "#143451"},
    vert: {taille: 19, haut: 31, couleur: "#147447"},
    fort: {taille: 22, haut: 36, couleur: "#143451"},
    regle: {taille: 20, haut: 48, couleur: "#0755b8"},
    controle: {taille: 16, haut: 28, couleur: "#5b6b7c"}
  });
  const alEchapper = texte => String(texte).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function avecLignes(o) {
    const dedans = o.image ? dessinerImageSeul(o.image) : "";
    const m = /^\s*<svg([^>]*)>([\s\S]*)<\/svg>\s*$/.exec(dedans);
    let W = 0, H = 0, corps = "", label = "";
    if (m) {
      const vb = /viewBox="([^"]+)"/.exec(m[1]);
      const [, , w, h] = vb ? vb[1].trim().split(/[\s,]+/).map(Number) : [0, 0, 0, 0];
      W = w; H = h; corps = m[2];
      label = (/aria-label="([^"]*)"/.exec(m[1]) || [])[1] || "";
    }
    const ton = l => AL_TONS[l.ton] || AL_TONS.phrase;
    const texteDe = l => (l.ton === "controle" ? `🔎 ${l.texte}` : l.texte);
    const largeurDe = l => Array.from(texteDe(l)).length * ton(l).taille * 0.56 + (l.ton === "regle" ? 40 : 12);
    const avant = Array.isArray(o.avant) ? o.avant : [];
    const apres = Array.isArray(o.apres) ? o.apres : [];
    const largeur = Math.ceil(Math.max(W, 260, ...[...avant, ...apres].map(largeurDe)));
    let y = 6;
    let s = "";
    const ligne = l => {
      const t = ton(l);
      const milieu = y + t.haut / 2;
      if (l.ton === "regle") {
        const w = Math.min(largeur - 4, largeurDe(l));
        s += `<rect x="${((largeur - w) / 2).toFixed(1)}" y="${(y + 4).toFixed(1)}" width="${w.toFixed(1)}" height="${t.haut - 8}" rx="14" fill="#f2f7ff" stroke="${t.couleur}" stroke-width="3"/>`;
      }
      s += `<text x="${largeur / 2}" y="${(milieu + t.taille * 0.35).toFixed(1)}" text-anchor="middle" font-size="${t.taille}" font-weight="${l.ton === "controle" ? 700 : 800}" fill="${t.couleur}">${alEchapper(texteDe(l))}</text>`;
      y += t.haut;
    };
    avant.forEach(ligne);
    if (corps) {
      s += `<g transform="translate(${((largeur - W) / 2).toFixed(1)} ${y.toFixed(1)})">${corps}</g>`;
      y += H + 4;
    }
    apres.forEach(ligne);
    const aria = [...avant.map(l => alEchapper(texteDe(l))), label, ...apres.map(l => alEchapper(texteDe(l)))].filter(Boolean).join(" ");
    return `<svg class="dc-avec-lignes" viewBox="0 0 ${largeur} ${Math.ceil(y + 4)}" role="img" aria-label="${aria}">${s}</svg>`;
  }

  // ============================================ lot 4e-B2 (06/12/2026) : les pourcentages, la lettre
  //
  // Les gabarits du livret de Gwenaël (4e-PCT) : la barre des pourcentages
  // en haut, la barre des valeurs dessous, alignées case par case (10 cases
  // de 10 % ; 5 %, une demi-case, la moitié de 10 %). L'évolution (hausse,
  // baisse, coefficient) : la barre 100 % et la part qui change, séparées
  // par une LIMITE NETTE (un trait épais) — la décision dnb_35 de Gwenaël ;
  // la part retirée est hachurée (jamais barrée), la part ajoutée est au
  // bout, après la limite.
  //   o : {outil: "gabarit-pourcent", mode: "composer" | "cherche", N, t,
  //        unite, lignes [{texte, valeur, trouve, gris}], etape, masque, fini, donne}
  //       {outil: "gabarit-pourcent", mode: "evolution", N (ou null : le
  //        coefficient), t, sens ("hausse" | "baisse"), cherche ("valeur" |
  //        "coefficient" | "taux"), lignes, masque, fini, donne}
  const GABARIT = Object.freeze({largeur: 400, gauche: 14, encre: "#143451", bleu: "#0755b8", vert: "#147447", vertClair: "#e5f7eb",
    pris: "#fbe3c8", prisBord: "#c86a12", clair: "#f3f6fa", gris: "#5b7286"});
  let compteurGabarits = 0;
  const gabaritFini = o => !o.masque || Boolean(o.fini) || Boolean(o.donne);
  // Les lignes écrites sous un dessin : « 10 % de 60 = ? », en bleu tant
  // que le « ? » reste, en vert quand c'est trouvé.
  function lignesSous(o, y, W) {
    const {encre, bleu, gris} = GABARIT;
    const vert = o.donne ? encre : GABARIT.vert;
    let s = "";
    (o.lignes || []).forEach((l, i) => {
      // (V9, `unSeul` : la ligne d'après attend son tour, à sa place.)
      if (o.unSeul && o.masque && !o.fini && !o.donne && i > (Number(o.etape) || 0)) { y += 32; return; }
      const vu = !o.masque || o.fini || o.donne || l.trouve || (Number(o.etape) || 0) > i;
      const valeur = l.valeur === undefined ? "" : vu ? l.valeur : "?";
      const couleur = l.gris ? gris : l.valeur === undefined ? encre : vu ? vert : bleu;
      // (`texteVu` : la ligne quand l'étape d'avant est trouvée — « 60 + ?
      // = ? » devient « 60 + 15 = ? ».)
      const avantVu = !o.masque || o.fini || o.donne || (Number(o.etape) || 0) >= i;
      const texte = avantVu && l.texteVu ? l.texteVu : l.texte;
      // (Le calcul de l'encadré du bas : sa place reste, sans le réécrire.)
      if (l.valeur !== undefined && repete(o, texte)) { y += 32; return; }
      s += `<text x="${W / 2}" y="${y + 24}" text-anchor="middle" font-size="${l.gris ? 18 : 21}" font-weight="${l.gris ? 700 : 800}" fill="${couleur}">${texte}${valeur}</text>`;
      y += 32;
    });
    return {s, y};
  }
  // Une barre de cases : `cases` largeurs, des textes, des cases prises.
  function rangeeCases(x0, y, h, largeurs, textes, {pris = [], hachures = [], id = "", couleurs = [], taille = 15, gras = 700} = {}) {
    const {encre, pris: fond} = GABARIT;
    let s = "";
    let x = x0;
    largeurs.forEach((w, i) => {
      const remplir = hachures.includes(i) ? `url(#${id})` : pris.includes(i) ? fond : "#fff";
      s += `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" fill="${remplir}" stroke="${encre}" stroke-width="1.6"/>`;
      if (textes[i] && hachures.includes(i)) s += `<rect x="${(x + w / 2 - Array.from(textes[i]).length * taille * 0.32 - 6).toFixed(1)}" y="${(y + h / 2 - taille * 0.7).toFixed(1)}" width="${(Array.from(textes[i]).length * taille * 0.64 + 12).toFixed(1)}" height="${(taille * 1.4).toFixed(1)}" rx="5" fill="#fff"/>`;
      if (textes[i]) s += `<text x="${(x + w / 2).toFixed(1)}" y="${y + h / 2 + taille * 0.36}" text-anchor="middle" font-size="${w < 30 ? Math.min(taille, 12) : taille}" font-weight="${gras}" fill="${couleurs[i] || encre}">${textes[i]}</text>`;
      x += w;
    });
    return s;
  }
  const motifHachure = id => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fff"/><rect width="2.5" height="8" fill="rgba(91,114,134,0.55)"/></pattern>`;
  // Une accolade sous [x1, x2], son texte dessous (dans un cadre).
  function accoladeSous(x1, x2, y, texte, etat, miroir) {
    const {encre, bleu} = GABARIT;
    const vert = etat === "donne" ? encre : GABARIT.vert;
    const mx = (x1 + x2) / 2;
    const [bord, couleur, fond] = etat === "cherche" ? [bleu, bleu, "#fff"] : etat === "trouve" ? [vert, vert, GABARIT.vertClair] : [encre, encre, "#fff"];
    const lw = Array.from(texte).length * 11 + 22;
    // (Le cadre du texte reste dans le dessin, même sous une demi-case au bord.)
    const {largeur: W, gauche: G} = GABARIT;
    const cx = Math.min(Math.max(mx, G + lw / 2), W - G - lw / 2);
    return traitAccolade(x1 + 1, x2 - 1, y)
      + `<rect x="${(cx - lw / 2).toFixed(1)}" y="${y + 18}" width="${lw.toFixed(1)}" height="32" rx="9" fill="${fond}" stroke="${bord}" stroke-width="${etat ? 3 : 2}"/>`
      + `<text x="${cx.toFixed(1)}" y="${y + 40}" text-anchor="middle" font-size="18" font-weight="800" fill="${couleur}">${miroir === undefined ? texte : texte.replace("?", `<tspan class="dc-miroir" data-case="${miroir}">?</tspan>`)}</text>`;
  }
  // Composer (« 35 % de 60 ») et le pourcentage cherché (« 18 = □ % de
  // 60 ») : les deux barres de 10 cases. Composer : les cases prises (t ÷
  // 10, une demi-case pour 5 %) sont colorées, l'accolade dit « 35 % de 60
  // = ? ». Cherché : rien n'est pris tant que ce n'est pas trouvé (le nombre
  // de cases prises serait la réponse, règle 40) ; à la correction, les
  // cases prises et le pourcentage.
  function gabaritDix(o) {
    const {largeur: W, gauche: G, encre, bleu} = GABARIT;
    const L = W - 2 * G;
    const w = L / 10;
    const fini = gabaritFini(o);
    const vert = o.donne ? encre : GABARIT.vert;
    const montrer = o.mode === "composer" || fini;
    const pleines = Math.floor(o.t / 10);
    const demi = o.t % 10 === 5;
    const etape = Number(o.etape) || 0;
    const uneVue = fini || etape >= 1 || !o.masque;
    const une = nombre(o.N / 10);
    let s = "";
    let y = 4;
    // La barre des pourcentages.
    // (Au téléphone, « 10 % » ne tient pas dans chaque case : « 1 case =
    // 10 % » au-dessus, comme « 1 case = 1 % » en 5e.)
    y += 18;
    s += `<text x="${G}" y="${y - 6}" font-size="16" font-weight="800" fill="${encre}">1 case = 10 %</text>`
      + `<text x="${G + L}" y="${y - 6}" text-anchor="end" font-size="16" font-weight="800" fill="${encre}">100 %</text>`;
    s += rangeeCases(G, y, 30, Array(10).fill(w), [], {pris: montrer ? entreCases(pleines) : []});
    if (montrer && demi) s += demiCase(G + pleines * w, y, w, 30, "");
    s += `<rect x="${G}" y="${y}" width="${L}" height="30" fill="none" stroke="${encre}" stroke-width="2.5"/>`;
    y += 2;
    y += 32 + 14;
    // La barre des valeurs.
    const tete = `${nombre(o.N)}${o.unite ? ` ${o.unite}` : ""}`;
    s += `<rect x="${G}" y="${y}" width="${L}" height="28" fill="${GABARIT.clair}" stroke="${encre}" stroke-width="2"/>`
      + `<text x="${W / 2}" y="${y + 20}" text-anchor="middle" font-size="16" font-weight="800" fill="${encre}">${tete}</text>`;
    y += 28;
    const textes = Array.from({length: 10}, (_, i) => (uneVue ? une : i === 0 ? "?" : ""));
    const couleurs = Array.from({length: 10}, (_, i) => (uneVue ? (o.masque && !o.donne ? vert : encre) : i === 0 ? bleu : encre));
    // (La case coupée en deux par 5 % : son nombre s'écrit dans sa moitié
    // droite, la moitié gauche est à la demi-case — rien ne se chevauche.)
    const coupee = montrer && demi ? pleines : -1;
    const ecritAPart = coupee >= 0 ? textes[coupee] : "";
    if (coupee >= 0) textes[coupee] = "";
    s += rangeeCases(G, y, 34, Array(10).fill(w), textes, {pris: montrer ? entreCases(pleines) : [], couleurs, taille: 16, gras: 800});
    if (ecritAPart) s += `<text x="${(G + coupee * w + w * 0.75).toFixed(1)}" y="${y + 21.5}" text-anchor="middle" font-size="${Array.from(ecritAPart).length > 2 ? 10 : 12}" font-weight="800" fill="${couleurs[coupee]}">${ecritAPart}</text>`;
    // (La demi-case s'écrit quand sa ligne, « 5 % = 3 ÷ 2 », est trouvée — pas avant.)
    const iDemi = (o.lignes || []).findIndex(l => /^5\s%/.test(String(l.texte)));
    const demiVue = fini || !o.masque || (iDemi >= 0 ? etape > iDemi : uneVue);
    if (montrer && demi) s += demiCase(G + pleines * w, y, w, 34, demiVue ? nombre(o.N / 20) : "");
    if (!uneVue) s += `<rect x="${G + 1.7}" y="${y + 1.7}" width="${w - 3.4}" height="${34 - 3.4}" fill="none" stroke="${bleu}" stroke-width="3"/>`;
    y += 34;
    // L'accolade des cases prises.
    if (montrer) {
      const x2 = G + (pleines + (demi ? 0.5 : 0)) * w;
      const texte = o.mode === "composer" ? `${nombre(o.t)} % de ${nombre(o.N)} = ${fini ? nombre(o.r) : "?"}` : `${nombre(o.r)} = ${nombre(o.t)} % de ${nombre(o.N)}`;
      s += accoladeSous(G, x2, y + 2, texte, !o.masque ? "" : o.donne ? "donne" : fini ? "trouve" : "cherche");
    }
    // (La place de l'accolade est gardée même vide : rien ne bouge d'un dessin à l'autre.)
    y += 56;
    const sous = lignesSous(o, y, W);
    s += sous.s;
    return `<svg class="dc-gabarit" viewBox="0 0 ${W} ${Math.ceil(sous.y + 6)}" role="img" aria-label="${decrireGabarit(o)}">${s}</svg>`;
  }
  const entreCases = n => Array.from({length: n}, (_, i) => i);
  // La demi-case (5 %) : la moitié colorée, un pointillé au milieu.
  function demiCase(x, y, w, h, texte) {
    const {encre, pris} = GABARIT;
    return `<rect x="${(x + 0.8).toFixed(1)}" y="${y + 0.8}" width="${(w / 2 - 0.8).toFixed(1)}" height="${h - 1.6}" fill="${pris}"/>`
      + `<line x1="${(x + w / 2).toFixed(1)}" y1="${y}" x2="${(x + w / 2).toFixed(1)}" y2="${y + h}" stroke="${encre}" stroke-width="1.6" stroke-dasharray="3 3"/>`
      + (texte ? `<text x="${(x + w / 4).toFixed(1)}" y="${y + h / 2 + 4.5}" text-anchor="middle" font-size="${texte.length > 3 ? 10 : 12}" font-weight="800" fill="${encre}">${texte}</text>` : "");
  }
  // L'évolution : la barre 100 % puis la part qui change, une limite nette.
  // Hausse : la part ajoutée au bout, après la limite (« + 15 % ») ; baisse :
  // la part retirée, hachurée, derrière la limite (« − 25 % »). Sous la
  // barre 100 %, les valeurs (Augmenter, Diminuer) ou « × 1 » (le
  // coefficient). Les cases de 10 % aident à calculer la part.
  function gabaritEvolution(o) {
    const {largeur: W, gauche: G, encre, bleu} = GABARIT;
    const fini = gabaritFini(o);
    const vert = o.donne ? encre : GABARIT.vert;
    const id = `dc-gabarit-${(compteurGabarits += 1)}`;
    const hausse = o.sens === "hausse";
    const total = hausse ? 100 + o.t : 100;
    const L = W - 2 * G;
    const k = L / total;
    const garde = hausse ? 100 : 100 - o.t;
    const xLimite = G + garde * k;
    const xFin = G + total * k;
    const tauxCache = o.cherche === "taux" && !fini;
    const avecN = o.N !== null && o.N !== undefined;
    const etape = Number(o.etape) || 0;
    // Les cases de 10 % (une case coupée là où la part commence).
    const morceaux = (de, a) => { const l = []; let p = de; while (p < a - 1e-9) { const fin = Math.min(a, (Math.floor(p / 10 + 1e-9) + 1) * 10); l.push(fin - p); p = fin; } return l; };
    const avant = morceaux(0, garde);
    const apres = morceaux(garde, total);
    let s = `<defs>${motifHachure(id)}</defs>`;
    let y = 24;
    // (Une petite part au bord, « − 3 % » : le texte reste dans le dessin.)
    const haut = (x1, x2, texte, couleur) => {
      const demiLarge = Array.from(String(texte)).length * 4.6 + 2;
      const cx = Math.min(Math.max((x1 + x2) / 2, G + demiLarge), W - G - demiLarge);
      return `<text x="${cx.toFixed(1)}" y="${y - 7}" text-anchor="middle" font-size="16" font-weight="800" fill="${couleur}">${texte}</text>`;
    };
    // (Lot E, planche 27 : le coefficient, une question à la fois. Étape
    // 0 : « 100 − 60 = □ » (ou « × 0,92 → □ % »), ce qui reste ou le tout
    // se cherche, seul « ? » du dessin, qui recopie la frappe ; étape 1 :
    // il s'écrit en vert, le coefficient (ou le taux) est le seul « ? ».)
    const une = Boolean(o.une) && !avecN;
    const e0 = une && !fini && etape === 0;
    const vertU = o.masque ? vert : encre;
    const lire = o.cherche === "taux";
    if (!hausse && une) {
      const cx = G + garde * k / 2;
      s += e0
        ? `<text x="${(cx + 4).toFixed(1)}" y="${y - 7}" text-anchor="end" font-size="16" font-weight="800" fill="${bleu}"><tspan class="dc-miroir" data-case="0">?</tspan></text><text x="${(cx + 8).toFixed(1)}" y="${y - 7}" font-size="16" font-weight="800" fill="${bleu}">%</text>`
        : haut(G, xLimite, `${nombre(garde)} %`, vertU);
    } else s += haut(G, xLimite, hausse ? "100 %" : `${nombre(garde)} %`, encre);
    if (!(une && lire && e0)) s += haut(xLimite, xFin, `${hausse ? "+" : "−"} ${tauxCache ? "?" : nombre(o.t)} %`, tauxCache ? bleu : une && lire && o.masque ? vert : GABARIT.prisBord);
    const yHaut = y;
    let unAuBout = "";
    const tous = [...avant, ...apres];
    // (Le taux cherché : les cases de la part n'écrivent rien — « 8 % »
    // serait la réponse, règle 40.)
    s += rangeeCases(G, y, 30, tous.map(c => c * k), [],
      {pris: hausse ? apres.map((_, i) => avant.length + i) : [], hachures: hausse ? [] : apres.map((_, i) => avant.length + i), id, taille: 12});
    y += 30 + 10;
    if (avecN) {
      // La barre des valeurs : N sur 100 % ; la part, « ? » tant qu'elle
      // n'est pas trouvée.
      const part = o.N * o.t / 100;
      const partVue = !o.masque || fini || etape >= 1;
      const tete = `${nombre(o.N)}${o.unite ? `\u00a0${o.unite}` : ""}`;
      if (!hausse) {
        s += `<rect x="${G}" y="${y}" width="${(100 * k).toFixed(1)}" height="26" fill="${GABARIT.clair}" stroke="${encre}" stroke-width="2"/>`
          + `<text x="${(G + 50 * k).toFixed(1)}" y="${y + 19}" text-anchor="middle" font-size="16" font-weight="800" fill="${encre}">${tete}</text>`;
        y += 26;
      }
      const resteVu = !o.masque || fini;
      if (hausse) s += rangeeCases(G, y, 34, [100 * k, o.t * k], [tete, partVue ? nombre(part) : "?"], {pris: [1], couleurs: [encre, partVue && o.masque ? vert : partVue ? encre : bleu], taille: 16, gras: 800});
      else s += rangeeCases(G, y, 34, [garde * k, o.t * k], [resteVu ? nombre(o.N - part) : "?", partVue ? nombre(part) : "?"], {hachures: [1], id, couleurs: [resteVu && o.masque ? vert : resteVu ? encre : bleu, partVue && o.masque ? vert : partVue ? encre : bleu], taille: 16, gras: 800});
      y += 34;
    } else {
      // (Lot E : le texte ne passe pas sous la limite — décalé à côté.)
      let cxU = G + 50 * k;
      if (une && Math.abs(xLimite - cxU) < 72) cxU = xLimite + 72 <= W - G - 64 ? xLimite + 72 : xLimite - 72;
      unAuBout = `<text x="${cxU.toFixed(1)}" y="${y + 18}" text-anchor="middle" font-size="17" font-weight="800" fill="${encre}">100 % → × 1</text>`;
      if (!une) s += unAuBout;
      y += 26;
    }
    // La limite nette : un trait épais, du haut au bas des barres.
    s += `<line x1="${xLimite.toFixed(1)}" y1="${yHaut - 4}" x2="${xLimite.toFixed(1)}" y2="${y + 4}" stroke="${encre}" stroke-width="5" stroke-linecap="round"/>`;
    // (Lot E : « 100 % → × 1 » passe devant la limite, lisible.)
    if (une && unAuBout) s += unAuBout;
    const etat = !o.masque ? "" : o.donne ? "donne" : fini ? "trouve" : "cherche";
    if (une) {
      const tout = `${nombre(hausse ? 100 + o.t : garde)} %`;
      const debut = lire ? `× ${nombre(o.k)} → ` : !e0 ? `${tout} → × ` : "";
      const texte = lire ? `${debut}${e0 ? "?" : tout}`
        : e0 ? (hausse ? "En tout ? %" : "Il reste ? %") : `${debut}${fini ? nombre(o.k) : "?"}`;
      const etatU = !o.masque ? "" : lire ? (e0 ? "cherche" : o.donne ? "donne" : "trouve") : (fini ? (o.donne ? "donne" : "trouve") : "cherche");
      s += accoladeSous(G, hausse ? xFin : xLimite, y + 6, lire && e0 ? `${debut}? %` : texte, etatU, e0 ? 0 : undefined);
      y += 60;
    } else if (o.accolade) { s += accoladeSous(G, hausse ? xFin : xLimite, y + 6, fini ? o.accolade.replace("?", o.vu || "?") : o.accolade, etat); y += 60; }
    const sous = lignesSous(o, y, W);
    s += sous.s;
    return `<svg class="dc-gabarit" viewBox="0 0 ${W} ${Math.ceil(sous.y + 6)}" role="img" aria-label="${decrireGabarit(o)}">${s}</svg>`;
  }
  function gabaritPourcent(o) {
    if (o.une && o.N !== null && o.N !== undefined) return gabaritUne(o);
    return o.mode === "evolution" ? gabaritEvolution(o) : gabaritDix(o);
  }

  // Lot E « les pourcentages en une barre » (14/12/2026 ; planches 9 et 21,
  // validées par Gwenaël) : UNE barre, comme son exerciseur — le total
  // au-dessus, 10 cases de 10 % (une demi-case pour 5 %), une accolade
  // sous les cases comptées. Augmenter : la part au bout, en orange, après
  // une limite nette ; diminuer : la part retirée, hachurée. Une question à
  // la fois : `jalons[etape]` est ce qui se cherche — sa place dans la
  // barre recopie ce que l'élève tape (`dc-miroir`, un seul « ? ») ; ce qui
  // vient après n'est pas encore écrit (jamais deux « ? » de valeurs
  // différentes, jamais un nombre pas encore trouvé).
  //   o : {outil: "gabarit-pourcent", une: true, mode: "composer" |
  //        "cherche" | "evolution", sens, N, t, r, p, dix, cinq, jalons,
  //        masque, etape, fini, donne}
  function gabaritUne(o) {
    const {largeur: W, gauche: G, encre, bleu, prisBord, gris} = GABARIT;
    const fini = gabaritFini(o);
    const etape = fini ? Infinity : Number(o.etape) || 0;
    const jalons = o.jalons || ["dix", "fin"];
    const rang = nom => jalons.indexOf(nom);
    // Un jalon : pas encore là (-1), cherché maintenant (0), trouvé (1).
    const etat = nom => (rang(nom) < 0 ? -1 : etape > rang(nom) ? 1 : etape === rang(nom) ? 0 : -1);
    const vert = o.donne ? encre : GABARIT.vert;
    const couleurVu = o.masque ? vert : encre;
    const id = `dc-gabarit-${(compteurGabarits += 1)}`;
    const t = o.t;
    const demi = t % 10 === 5;
    const evolution = o.mode === "evolution";
    const hausse = evolution && o.sens === "hausse";
    const baisse = evolution && !hausse;
    // Les cases : {x, w, demi, part} — `part` : comptée (prise, ajoutée,
    // retirée).
    const total = hausse ? 100 + t : 100;
    const w = (W - 2 * G) / (total / 10);
    const cases = [];
    let x = G;
    const ajouter = (largeur, quoi) => { cases.push(Object.assign({x, w: largeur}, quoi)); x += largeur; };
    const coupee = (premiere, seconde) => { ajouter(w / 2, {demi: true, part: premiere}); ajouter(w / 2, {demi: true, part: seconde, suite: true}); };
    if (hausse) {
      for (let i = 0; i < 10; i += 1) ajouter(w, {part: false});
      for (let i = 0; i < Math.floor(t / 10); i += 1) ajouter(w, {part: true});
      if (demi) ajouter(w / 2, {demi: true, part: true});
    } else if (baisse) {
      const garde = 100 - t;
      for (let i = 0; i < Math.floor(garde / 10); i += 1) ajouter(w, {part: false});
      if (demi) coupee(false, true);
      for (let i = 0; i < Math.floor(t / 10); i += 1) ajouter(w, {part: true});
    } else {
      for (let i = 0; i < Math.floor(t / 10); i += 1) ajouter(w, {part: true});
      // (Le pourcentage cherché : la case coupée ne se voit qu'une fois les
      // cases comptées — avant, elle dirait « et demie ».)
      if (demi && (o.mode !== "cherche" || etat("dix") === 1)) coupee(true, false);
      while (x < W - G - 1e-6) ajouter(w, {part: false});
    }
    const xPart = cases.filter(c => c.part);
    const xGarde = cases.filter(c => !c.part);
    const bornes = liste => [Math.min(...liste.map(c => c.x)), Math.max(...liste.map(c => c.x + c.w))];
    // Ce qui est écrit.
    const dixVu = etat("dix") === 1;
    // (Cherché : la demi-case ne dit sa valeur qu’à la fin — elle peut
    // valoir le taux cherché, « 45 = □ % de 300 » : 15.)
    const cinqVu = rang("cinq") >= 0 ? etat("cinq") === 1 : fini;
    const prisVu = o.mode === "cherche" ? dixVu : true;
    let s = `<defs>${motifHachure(id)}</defs>`;
    // La ligne du haut : « Chaque case : 10 % » ; la part, « + 30 % ».
    let y = 18;
    s += `<text x="${G}" y="${y}" font-size="15" font-weight="800" fill="${encre}">Chaque case : 10 %</text>`;
    if (evolution) {
      const [a, b] = bornes(xPart);
      const texte = `${hausse ? "+" : "−"} ${nombre(t)} %`;
      const demiLarge = texte.length * 4.8 + 2;
      const cx = Math.min(Math.max((a + b) / 2, G + demiLarge), W - G - demiLarge);
      s += `<text x="${cx.toFixed(1)}" y="${y}" text-anchor="middle" font-size="16" font-weight="800" fill="${prisBord}">${texte}</text>`;
    }
    y += 8;
    // Le total, au-dessus des 100 %.
    const [g0, g1] = hausse ? [G, G + 10 * w] : [G, W - G];
    s += `<rect x="${g0}" y="${y}" width="${(g1 - g0).toFixed(1)}" height="26" fill="${GABARIT.clair}" stroke="${encre}" stroke-width="2"/>`
      + `<text x="${((g0 + g1) / 2).toFixed(1)}" y="${y + 19}" text-anchor="middle" font-size="17" font-weight="800" fill="${encre}">${nombre(o.N)}</text>`;
    y += 26;
    const yBarre = y;
    const h = 36;
    cases.forEach(c => {
      const fond = c.part && (baisse) ? `url(#${id})` : c.part && prisVu ? GABARIT.pris : "#fff";
      s += `<rect x="${c.x.toFixed(1)}" y="${y}" width="${c.w.toFixed(1)}" height="${h}" fill="${fond}" stroke="${encre}" stroke-width="${c.suite ? 0 : 1.6}"/>`;
    });
    // (La demi-case : un pointillé au milieu de la case coupée.)
    cases.filter(c => c.suite).forEach(c => {
      s += `<rect x="${(c.x - c.w).toFixed(1)}" y="${y}" width="${(2 * c.w).toFixed(1)}" height="${h}" fill="none" stroke="${encre}" stroke-width="1.6"/>`
        + `<line x1="${c.x.toFixed(1)}" y1="${y}" x2="${c.x.toFixed(1)}" y2="${y + h}" stroke="${encre}" stroke-width="1.6" stroke-dasharray="3 3"/>`;
    });
    s += `<rect x="${G}" y="${y}" width="${(x - G).toFixed(1)}" height="${h}" fill="none" stroke="${encre}" stroke-width="2.5"/>`;
    // La limite nette (augmenter, diminuer) : un trait épais, sous les
    // nombres (la demi-case du bout reste lisible).
    if (evolution) {
      const xl = hausse ? G + 10 * w : bornes(xGarde)[1];
      s += `<line x1="${xl.toFixed(1)}" y1="${baisse ? yBarre : yBarre - 30}" x2="${xl.toFixed(1)}" y2="${y + h + 4}" stroke="${encre}" stroke-width="5" stroke-linecap="round"/>`;
    }
    // La demi-case est étroite : son nombre s'y écrit s'il tient (« 3 »,
    // « 12 ») ; sinon (« 1,5 », « 120 »), il s'écrit sous une petite
    // accolade, « 5 % de 30 = 1,5 », et c'est là qu'il se tape.
    const demiTient = Array.from(nombre(o.cinq)).length * 0.58 * 11 <= w / 2 - 2;
    // (Augmenter, diminuer de 5 % : la part EST la demi-case — sa question
    // se tape sous l'accolade de la part.)
    const cinqEnAccolade = rang("cinq") >= 0 && (!demiTient || (evolution && t === 5));
    // Les nombres des cases.
    const ecrire = (c, texte, couleur, miroir = false) => {
      const taille = Math.min(16, Math.max(10, (c.w - 3) / Math.max(1, Array.from(texte).length) / 0.55));
      const fondBlanc = c.part && baisse ? `<rect x="${(c.x + c.w / 2 - Math.min(c.w - 4, Array.from(texte).length * taille * 0.62 + 4) / 2).toFixed(1)}" y="${(y + h / 2 - taille * 0.7).toFixed(1)}" width="${Math.min(c.w - 4, Array.from(texte).length * taille * 0.62 + 4).toFixed(1)}" height="${(taille * 1.4).toFixed(1)}" rx="4" fill="#fff"/>` : "";
      const t = `<text x="${(c.x + c.w / 2).toFixed(1)}" y="${(y + h / 2 + taille * 0.36).toFixed(1)}" text-anchor="middle" font-size="${taille.toFixed(1)}" font-weight="800" fill="${couleur}">${texte}</text>`;
      return fondBlanc + (miroir ? miroirSvg(t, 0) : t);
    };
    const cadreBleu = c => `<rect x="${(c.x + 1.8).toFixed(1)}" y="${y + 1.8}" width="${(c.w - 3.6).toFixed(1)}" height="${h - 3.6}" fill="none" stroke="${bleu}" stroke-width="3"/>`;
    const premiere = cases.find(c => !c.demi);
    const demiCherchee = cases.find(c => c.demi && c.part);
    cases.forEach(c => {
      if (!c.demi) {
        if (dixVu) s += ecrire(c, nombre(o.dix), couleurVu);
        else if (c === premiere && etat("dix") === 0) s += cadreBleu(c) + ecrire(c, "?", bleu, true);
      } else if (!c.part) return;
      // (La demi-case coupée : seule la moitié comptée s'écrit — à côté,
      // l'autre moitié resterait trop petite pour deux nombres.)
      else if (cinqVu) { if (demiTient) s += ecrire(c, nombre(o.cinq), couleurVu); }
      else if (c === demiCherchee && etat("cinq") === 0) s += cadreBleu(c) + (cinqEnAccolade ? "" : ecrire(c, "?", bleu, true));
    });
    y += h;
    // Une étiquette sous une accolade : « 30 % de 20 = □ », le □ recopie ce
    // qui est tapé quand c'est la question ; vert une fois trouvé.
    const accolade = (x1, x2, yA, avant, valeur, e) => {
      const mx = (x1 + x2) / 2;
      let a = traitAccolade(x1 + 1, x2 - 1, yA);
      const cherche = e === 0;
      const vu = cherche ? "?" : valeur;
      // (La case d'une question garde la place d'un nombre à virgule.)
      const lb = Math.max(cherche ? 56 : 34, Array.from(vu).length * 10.5 + 16);
      // (« 5 % de 150 = 15 ÷ 2 = □ » en bas : son début suffit.)
      const seule = repete(o, avant.replace(/ =$/, "")) || Boolean(cherche && o.calculEnBas && sansEspaces(o.calculEnBas).startsWith(sansEspaces(avant)));
      const la = seule ? -6 : Array.from(avant).length * 9.4;
      const L = la + 6 + lb;
      const cx = Math.min(Math.max(mx, G + L / 2), W - G - L / 2);
      const x0 = cx - L / 2;
      const [bord, couleur, fond] = cherche ? [bleu, bleu, "#fff"] : o.masque && !o.donne ? [GABARIT.vert, GABARIT.vert, GABARIT.vertClair] : [encre, encre, "#fff"];
      a += `${seule ? "" : `<text x="${(x0 + la).toFixed(1)}" y="${yA + 37}" text-anchor="end" font-size="17" font-weight="800" fill="${cherche ? bleu : encre}">${avant}</text>`}`
        + `<rect x="${(x0 + la + 6).toFixed(1)}" y="${yA + 18}" width="${lb.toFixed(1)}" height="28" rx="6" fill="${fond}" stroke="${bord}" stroke-width="${cherche ? 3 : 2}"/>`;
      const texte = `<text x="${(x0 + la + 6 + lb / 2).toFixed(1)}" y="${yA + 38}" text-anchor="middle" font-size="18" font-weight="800" fill="${couleur}">${vu}</text>`;
      return a + (cherche ? miroirSvg(texte, 0) : texte);
    };
    const pas = 56;
    y += 6;
    if (o.mode === "cherche") {
      // On compte de case en case sous la barre ; l'accolade ; « 3 cases : □ % ».
      if (dixVu) {
        const comptees = cases.filter(c => c.part);
        const fins = comptees.map(c => c.x + c.w);
        const valeurs = comptees.map((c, i) => nombre(comptees.slice(0, i + 1).reduce((v, d) => v + (d.demi ? o.cinq : o.dix), 0)));
        const longueur = Math.max(...valeurs.map(v => Array.from(v).length));
        const taille = longueur > 3 ? 11 : 13;
        fins.forEach((xf, i) => {
          const derniere = i === fins.length - 1;
          s += `<text x="${(xf - 2).toFixed(1)}" y="${y + 12}" text-anchor="end" font-size="${taille}" font-weight="800" fill="${derniere ? prisBord : encre}">${valeurs[i]}</text>`;
        });
        const [a, b] = bornes(comptees);
        const yA = y + 18;
        const mx = (a + b) / 2;
        s += traitAccolade(a + 1, b - 1, yA);
        const phrase = `${nombre(o.r)}, c’est ${casesEnMots(t / 10)}`;
        const demiLarge = phrase.length * 4.6;
        const cx = Math.min(Math.max(mx, G + demiLarge), W - G - demiLarge);
        s += `<text x="${cx.toFixed(1)}" y="${yA + 35}" text-anchor="middle" font-size="16" font-weight="800" fill="${prisBord}">${phrase}</text>`;
        // « 3 cases : □ % » : la question (ou sa réponse).
        const e = etat("fin");
        const avant = `${majusculeMot(casesEnMots(t / 10))} :`;
        const vu = e === 0 ? "?" : nombre(t);
        const lb = Math.max(e === 0 ? 46 : 34, Array.from(vu).length * 10.5 + 16);
        const la = Array.from(avant).length * 9.4;
        const L = la + 6 + lb + 22;
        const x0 = W / 2 - L / 2;
        const [bord, couleur, fond] = e === 0 ? [bleu, bleu, "#fff"] : o.masque && !o.donne ? [GABARIT.vert, GABARIT.vert, GABARIT.vertClair] : [encre, encre, "#fff"];
        const yq = yA + 46;
        s += `<text x="${(x0 + la).toFixed(1)}" y="${yq + 20}" text-anchor="end" font-size="18" font-weight="800" fill="${e === 0 ? bleu : encre}">${avant}</text>`
          + `<rect x="${(x0 + la + 6).toFixed(1)}" y="${yq}" width="${lb.toFixed(1)}" height="28" rx="6" fill="${fond}" stroke="${bord}" stroke-width="${e === 0 ? 3 : 2}"/>`;
        const texte = `<text x="${(x0 + la + 6 + lb / 2).toFixed(1)}" y="${yq + 20}" text-anchor="middle" font-size="18" font-weight="800" fill="${couleur}">${vu}</text>`;
        s += (e === 0 ? miroirSvg(texte, 0) : texte)
          + `<text x="${(x0 + la + 12 + lb).toFixed(1)}" y="${yq + 20}" font-size="18" font-weight="800" fill="${e === 0 ? bleu : encre}">%</text>`;
        // (« 3 = □ % de 60 » : la demi-case seule — « c'est 5 % » serait la réponse.)
        if (demi) s += `<text x="${W / 2}" y="${yq + 50}" text-anchor="middle" font-size="14" font-weight="700" fill="${gris}">${t === 5 ? "Une demi-case, c’est la moitié d’une case." : "Une demi-case, c’est 5 %."}</text>`;
      }
      y += 18 + 46 + 28 + (demi ? 34 : 8);
    } else {
      // Composer : la moitié si elle ne tient pas dans sa demi-case, puis la
      // part. Augmenter, diminuer : la part, puis le tout (ou ce qui reste).
      const etages = [];
      if (cinqEnAccolade && !(evolution && t === 5)) etages.push([[demiCherchee.x, demiCherchee.x + demiCherchee.w], `5 % de ${nombre(o.N)} =`, nombre(o.cinq), etat("cinq")]);
      const part = `${nombre(t)} % de ${nombre(o.N)} =`;
      if (o.mode === "composer") {
        etages.push([bornes(xPart), part, nombre(o.r), etat("fin")]);
      } else {
        etages.push([bornes(xPart), part, nombre(o.p), rang("part") >= 0 ? etat("part") : t === 5 && rang("cinq") >= 0 ? etat("cinq") : etat("fin") >= 0 ? 1 : -1]);
        etages.push([hausse ? [G, x] : bornes(xGarde), `${nombre(o.N)} ${hausse ? "+" : "−"} ${nombre(o.p)} =`, nombre(o.r), etat("fin")]);
      }
      // Une seule accolade, collée à la barre : celle de l'étape en cours.
      // Ce qui est déjà trouvé s'écrit en dessous, sans accolade (retour de
      // Gwenaël, 23/12 : un texte entre deux accolades, « c'est bizarre »).
      const vus = etages.filter(e => e[3] >= 0);
      if (vus.length) {
        const [[a, b], avant, valeur, e] = vus[vus.length - 1];
        s += accolade(a, b, y, avant, valeur, e);
      }
      vus.slice(0, -1).forEach(([, avant, valeur], i) => {
        s += `<text x="${W / 2}" y="${y + pas + 18 + 26 * i}" text-anchor="middle" font-size="17" font-weight="800" fill="${encre}">${avant} <tspan fill="${couleurVu}">${valeur}</tspan></text>`;
      });
      y += pas + 26 * (etages.length - 1);
      if (demi && o.mode === "composer") { s += `<text x="${W / 2}" y="${y + 18}" text-anchor="middle" font-size="14" font-weight="700" fill="${gris}">Une demi-case, c’est 5 % : la moitié d’une case.</text>`; y += 24; }
    }
    return `<svg class="dc-gabarit dc-gabarit-une" viewBox="0 0 ${W} ${Math.ceil(y + 4)}" role="img" aria-label="${decrireUne(o, etat)}">${s}</svg>`;
  }
  // « 3 cases », « 1 case et demie », « une demi-case ».
  function casesEnMots(n) {
    const k = Math.floor(n + 1e-9);
    const demi = n - k > 0.25;
    if (!k) return "une demi-case";
    return `${k} case${k > 1 ? "s" : ""}${demi ? " et demie" : ""}`;
  }
  const majusculeMot = t => t.charAt(0).toUpperCase() + t.slice(1);
  function decrireUne(o, etat) {
    const t = o.t;
    const debut = o.mode === "evolution"
      ? `Une barre : ${nombre(o.N)} en 10 cases de 10 %, ${o.sens === "hausse" ? `et ${nombre(t)} % ajoutés au bout` : `dont ${nombre(t)} % retirés, hachurés`}.`
      : `Une barre : ${nombre(o.N)} en 10 cases de 10 %.`;
    const dix = etat("dix") === 1 ? ` Chaque case vaut ${nombre(o.dix)}.` : " Une case vaut combien ?";
    return `${debut}${dix}`;
  }
  function decrireGabarit(o) {
    const fini = gabaritFini(o);
    // (La ligne lue comme elle est écrite : « 9 × 32 = 288 » une fois les
    // lignes d'avant trouvées, `texteVu`.)
    const lignes = (o.lignes || []).map((l, i) => `${(fini || (Number(o.etape) || 0) >= i) && l.texteVu ? l.texteVu : l.texte}${l.valeur === undefined ? "" : fini || l.trouve || (Number(o.etape) || 0) > i ? l.valeur : "un nombre à trouver"}`).join(". ").replace(/\?/g, "un nombre à trouver");
    if (o.mode === "evolution") {
      return `Le gabarit : la barre 100 %${o.N !== null && o.N !== undefined ? ` (${nombre(o.N)})` : ""}, puis, après une limite nette, la part ${o.sens === "hausse" ? "ajoutée au bout" : "retirée, hachurée"}${o.cherche === "taux" && !fini ? "" : ` (${nombre(o.t)} %)`}. ${lignes}.`;
    }
    return `Le gabarit : la barre de 100 % en 10 cases de 10 %, et dessous la barre de ${nombre(o.N)} en 10 cases égales. ${lignes}.`;
  }

  // Quatrième proportionnelle (P3-3) : les fractions égales, les flèches ×
  // et ÷ entre elles (choix de la carte v3) — en haut pour les numérateurs,
  // en bas pour les dénominateurs, le même nombre. Le passage par la
  // fraction simple (« 3/12 = 1/4 = 5/20 ») : deux gestes.
  //   o : {outil: "fractions-fleches", fractions [[n, d], …] (n ou d : {v,
  //        cache} — un nombre à trouver), fleches ["÷ 3", "× 5"], lignes,
  //        masque, fini, donne, etape}
  function fractionsFleches(o) {
    const {encre, bleu, orange} = EQUATION;
    const vert = o.donne ? encre : EQUATION.vert;
    const fini = gabaritFini(o);
    const W = 420;
    const n = o.fractions.length;
    const pas = W / n;
    const yb = 92;
    const taille = 28;
    let s = `<defs><marker id="dc-ff-fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="${orange}"/></marker></defs>`;
    const etape = Number(o.etape) || 0;
    const ecrit = m => {
      if (typeof m !== "object") return [nombre(m), encre];
      const vu = !o.masque || fini || (m.etape !== undefined && etape > m.etape);
      return vu ? [nombre(m.v), o.masque ? vert : encre] : [o.unSeul && m.etape > etape ? "" : "?", bleu];
    };
    o.fractions.forEach(([num, den], i) => {
      const cx = pas * (i + 0.5);
      const [tn, cn] = ecrit(num);
      const [td, cd] = ecrit(den);
      const w = Math.max(tn.length, td.length) * taille * 0.62 + 8;
      s += `<text x="${cx}" y="${yb - 8}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${cn}">${tn}</text>`
        + `<line x1="${cx - w / 2}" y1="${yb}" x2="${cx + w / 2}" y2="${yb}" stroke="${encre}" stroke-width="2.6" stroke-linecap="round"/>`
        + `<text x="${cx}" y="${yb + taille + 2}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${cd}">${td}</text>`;
      if (i) s += `<text x="${pas * i}" y="${yb + 9}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${encre}">=</text>`;
    });
    // Les flèches : au-dessus des numérateurs, au-dessous des dénominateurs.
    (o.fleches || []).forEach((f, i) => {
      const x1 = pas * (i + 0.5) + 16;
      const x2 = pas * (i + 1.5) - 16;
      const mx = (x1 + x2) / 2;
      s += `<path d="M${x1} ${yb - 40} Q${mx} ${yb - 74} ${x2} ${yb - 40}" fill="none" stroke="${orange}" stroke-width="2.6" marker-end="url(#dc-ff-fl)"/>`
        + `<text x="${mx}" y="${yb - 62}" text-anchor="middle" font-size="19" font-weight="800" fill="${orange}">${f}</text>`
        + `<path d="M${x1} ${yb + 44} Q${mx} ${yb + 78} ${x2} ${yb + 44}" fill="none" stroke="${orange}" stroke-width="2.6" marker-end="url(#dc-ff-fl)"/>`
        + `<text x="${mx}" y="${yb + 82}" text-anchor="middle" font-size="19" font-weight="800" fill="${orange}">${f}</text>`;
    });
    const sous = lignesSous(Object.assign({}, o, {masque: o.masque && !fini ? true : o.masque}), yb + 92, W);
    s += sous.s;
    const aria = `Des fractions égales : ${o.fractions.map(([a, b]) => `${ecrit(a)[0]} sur ${ecrit(b)[0]}`).join(", ")}. Les flèches : ${(o.fleches || []).join(", puis ")}, au numérateur et au dénominateur.`.replace(/\?/g, "un nombre à trouver");
    return `<svg class="dc-fractions-fleches" viewBox="0 0 ${W} ${Math.ceil(sous.y + 6)}" role="img" aria-label="${aria}">${s}</svg>`;
  }

  // Multiplier a𝑥 × b𝑥 (L2-4) : le rectangle de tuiles du livret (LIT-01).
  // Les facteurs sur les bords (le haut : b tuiles 𝑥 couchées ; la gauche :
  // a tuiles 𝑥 debout, ou a tuiles 1) ; l'intérieur : une case par paire,
  // 𝑥 × 𝑥 = la tuile 𝑥², 1 × 𝑥 = la tuile 𝑥. Dans l'aide, l'intérieur est
  // en pointillé (à remplir) ; à la correction, les tuiles.
  //   o : {outil: "litteral", sorte: "aire", a, b, gaucheX, ligne, masque, trouves, donne}
  function litAire(o) {
    const {encre} = EQUATION;
    const ux = 52;
    const u1 = ux / TUILE_X;
    const gw = o.gaucheX ? ux : u1;
    const L = o.b * ux;
    const H = o.a * gw;
    const W = Math.max(L + u1 + 90, litLargeur(litLigne({}, o.ligne), 21) + 24);
    const x0 = (W - L) / 2 + u1 / 2 + 6;
    const y0 = u1 + 12;
    const rempli = !o.masque || Boolean(o.donne) || (o.trouves || []).includes("c0");
    let s = "";
    for (let i = 0; i < o.b; i += 1) s += litTuile(x0 + i * ux, y0 - u1 - 6, ux, u1, LETTRE_X, false, 15);
    for (let j = 0; j < o.a; j += 1) s += o.gaucheX ? litTuile(x0 - u1 - 6, y0 + j * gw, u1, gw, LETTRE_X, false, 15) : litTuile(x0 - u1 - 6, y0 + j * gw, u1, gw, "1", false, 12);
    for (let j = 0; j < o.a; j += 1) {
      for (let i = 0; i < o.b; i += 1) {
        const x = x0 + i * ux;
        const y = y0 + j * gw;
        s += rempli ? litTuileCarre(x, y, ux, gw, o.gaucheX ? `${LETTRE_X}²` : LETTRE_X) : litVide(x, y, ux, gw);
      }
    }
    s += `<line x1="${x0 - u1 - 10}" y1="${y0 - 3}" x2="${x0 + L + 4}" y2="${y0 - 3}" stroke="${encre}" stroke-width="2"/>`
      + `<line x1="${x0 - 3}" y1="${y0 - u1 - 10}" x2="${x0 - 3}" y2="${y0 + H + 4}" stroke="${encre}" stroke-width="2"/>`;
    const seule = repete(o, litLigneNue(o.ligne));
    const yl = y0 + H + (seule ? -4 : 40);
    if (!seule) s += `<text x="${W / 2}" y="${yl}" text-anchor="middle" font-size="21" font-weight="800" fill="${litCouleurLigne(o, o.ligne)}">${litLigne(o, o.ligne)}</text>`;
    const aria = `Le rectangle de tuiles : en haut, ${o.b} tuiles ${LETTRE_X} ; à gauche, ${o.a} tuiles ${o.gaucheX ? LETTRE_X : "1"} ; dedans, ${rempli ? `${o.a * o.b} tuiles ${o.gaucheX ? `${LETTRE_X}²` : LETTRE_X}` : "les cases à remplir"}. ${litLigne(o, o.ligne).replace(/<[^>]+>/g, "").replace(/\?/g, "un nombre à trouver")}.`;
    return `<svg class="dc-equation dc-litteral" viewBox="0 0 ${W} ${yl + 12}" role="img" aria-label="${aria}">${s}</svg>`;
  }
  // La tuile 𝑥² (bleu clair : ni le vert « trouvé », ni le vert des tuiles 𝑥).
  function litTuileCarre(x, y, w, h, lab, taille = 16) {
    const carre = lab.endsWith("²");
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${carre ? "#9cc3ec" : LITTERAL.tuileV}" stroke="${carre ? "#1f5f9e" : LITTERAL.tuileVB}" stroke-width="2"/>`
      + `<text x="${x + w / 2}" y="${y + h / 2 + 6}" text-anchor="middle" font-size="${taille}" font-weight="700" fill="${LITTERAL.texteTuile}">${lab}</text>`;
  }

  // Lot « aides de la recherche » V6 (planche du 18/12/2026, validée par
  // Gwenaël) : « 179 − 47 = □ − 44 » sur la droite (pas à l'échelle) — deux
  // arcs de même longueur, « écart 179 − 47 » et « même écart » : les deux
  // nombres reculent (ou avancent) ensemble. Sous la droite, les deux
  // petites flèches du décalage (« − 3 »).
  //   o : {a, b, d, r (le nombre cherché), etape (0 : le décalage cherché,
  //        1 : le nombre cherché, 2 : fini), masque}
  let compteurEcarts = 0;
  function memeEcart(o) {
    const encre = "#143451";
    const bleu = "#0755b8";
    const vert = "#147447";
    const or = "#9a4a00";
    const pale = "#c9d3dc";
    const id = `dc-me-${(compteurEcarts += 1)}`;
    const etape = o.masque ? (o.etape || 0) : 2;
    const k = Math.abs(o.d - o.b);
    const signe = o.d < o.b ? "−" : "+";
    const [xg, xg2, xd, xd2] = [40, 100, 336, 396];
    // (À gauche, les deux petits nombres ; à droite, les deux grands ; dans
    // l'ordre de la droite.)
    const xb = o.b < o.d ? xg : xg2;
    const xdd = o.b < o.d ? xg2 : xg;
    const xa = o.a < o.r ? xd : xd2;
    const xr = o.a < o.r ? xd2 : xd;
    let s = `<svg class="dc-meme-ecart" viewBox="0 0 436 214" role="img" aria-label="${decrireMemeEcart(o, etape)}">`
      + `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>`;
    s += `<line x1="8" y1="109" x2="428" y2="109" stroke="${encre}" stroke-width="3" stroke-linecap="round"/>`;
    const arc = (x1, x2, h, couleur, texte) => {
      const mx = (x1 + x2) / 2;
      const lw = texte.length * 9.6 + 22;
      return `<path d="M${x1} 96 Q ${mx} ${96 - h} ${x2} 96" fill="none" stroke="${couleur}" stroke-width="3"/>`
        + `<rect x="${mx - lw / 2}" y="${96 - h / 2 - 13}" width="${lw}" height="26" rx="13" fill="#fff" stroke="${couleur}" stroke-width="2"/>`
        + `<text x="${mx}" y="${96 - h / 2 + 5}" text-anchor="middle" font-size="16" font-weight="700" fill="${couleur}">${texte}</text>`;
    };
    s += arc(xb, xa, 150, encre, `écart ${nombre(o.a)} − ${nombre(o.b)}`);
    s += arc(xdd, xr, 64, "#5a6b7b", "même écart");
    [xg, xg2, xd, xd2].forEach(x => { s += `<line x1="${x}" y1="100" x2="${x}" y2="118" stroke="${encre}" stroke-width="3" stroke-linecap="round"/>`; });
    const boite = (x, texte, couleur, fond = "#fff", epais = 2) => {
      const w = Math.max(54, texte.length * 12 + 18);
      return `<rect x="${x - w / 2}" y="124" width="${w}" height="32" rx="8" fill="${fond}" stroke="${couleur}" stroke-width="${epais}"/>`
        + `<text x="${x}" y="146.5" text-anchor="middle" font-size="19" font-weight="700" fill="${couleur === "#9fb6c6" ? encre : couleur}">${texte}</text>`;
    };
    s += boite(xb, nombre(o.b), "#9fb6c6") + boite(xdd, nombre(o.d), "#9fb6c6") + boite(xa, nombre(o.a), "#9fb6c6");
    s += etape >= 2 ? boite(xr, nombre(o.r), o.masque ? vert : encre, o.masque ? "#e5f7eb" : "#fff") : etape === 1 && o.remplir ? miroirSvg(boite(xr, "?", bleu, "#fff", 3.5), "seul") : boite(xr, etape === 1 ? "?" : "", bleu, "#fff", etape === 1 ? 3.5 : 2);
    const petite = (x1, x2, texte, couleur, active) => {
      const mx = (x1 + x2) / 2;
      const bout = x2 + (x2 < x1 ? 8 : -8);
      return `<line x1="${x1}" y1="168" x2="${bout}" y2="168" stroke="${couleur}" stroke-width="${active ? 3.5 : 2.5}" marker-end="url(#${id})"/>`
        + `<rect x="${mx - 28}" y="180" width="56" height="24" rx="12" fill="${active ? "#fff4ea" : "#fff"}" stroke="${couleur}" stroke-width="${active ? 3 : 2}"/>`
        + `<text x="${mx}" y="197" text-anchor="middle" font-size="15" font-weight="700" fill="${couleur}">${texte}</text>`;
    };
    const decalage = vu => `${signe} ${vu ? nombre(k) : "?"}`;
    if (!o.masque) {
      s += petite(xb, xdd, decalage(true), encre, false) + petite(xa, xr, decalage(true), encre, false);
    } else {
      const premier = petite(xb, xdd, decalage(etape >= 1), etape >= 1 ? vert : or, etape === 0);
      s += etape === 0 && o.remplir ? premier.replace("?</text>", '<tspan class="dc-miroir" data-case="seul" data-vide="?">?</tspan></text>') : premier;
      s += petite(xa, xr, etape >= 1 ? decalage(true) : signe, etape >= 2 ? vert : etape === 1 ? or : pale, etape === 1);
    }
    return s + "</svg>";
  }
  function decrireMemeEcart(o, etape) {
    const sens = o.d < o.b ? "reculent" : "avancent";
    return `Droite : ${nombre(o.b)} et ${nombre(o.a)}, puis ${nombre(o.d)} et ${etape >= 2 ? nombre(o.r) : "un nombre à trouver"}. Les deux nombres ${sens} ensemble de ${etape >= 1 ? nombre(Math.abs(o.d - o.b)) : "?"} : l’écart ne change pas.`;
  }

  // V9 (19/12, « le schéma se remplit partout ») : les dessins dont le seul
  // « ? » est toujours la réponse de la question en cours (mesuré sur toutes
  // les étoiles, outils/v9-point-unique) — la page y recopie ce que l'élève
  // tape (`data-un-point`). Les autres (droites, numération, flèches…) :
  // leur « ? » peut être autre chose, rien ne change.
  const UN_POINT_SUR = new Set(["tableau-rang", "barre-droite", "tout-parts", "deux-barres", "fractions-chaine", "bande", "barres",
    "facteurs", "termes", "barres-fois", "carre-quadrille", "bandes-droite", "facteurs-relatifs", "fractions-fleches",
    "escalier-puissances", "equation", "parts", "cube", "ligne-scientifique", "litteral", "arbre-facteurs"]);
  // Règle de Gwenaël (23/12) : la case vide, c'est là où l'élève tape ;
  // dans le dessin, ce qui est cherché garde son « ? », qui se remplit
  // pendant la frappe (la case miroir revient à « ? » quand on efface).
  // Un seul endroit pour tous les dessins :
  //  - un « □ » écrit redevient « ? » ;
  //  - les cases miroirs vides (la même valeur, ex. les 7 parts d'une
  //    barre) : « ? » dans celle de la case cherchée (après `data-cherche`),
  //    sinon dans la première ; les autres se remplissent à la frappe ;
  //  - sans case miroir, la première case cherchée vide reçoit « ? », et
  //    ses voisines collées sur la même ligne (les chiffres d'un même
  //    nombre, les cases d'un même tableau) ; les cases plus loin (le saut
  //    suivant, la question d'après) restent vides : jamais deux « ? » de
  //    questions différentes.
  // (Gwenaël, 23/12/2026, 22 h 45 : « Pourquoi le point d'interrogation, tu
  // l'as mis dans une case ? On peut juste mettre point d'interrogation. »)
  // La case s'efface autour du « ? » — ou d'une place encore vide :
  //  - à la fin d'un calcul écrit dans le dessin (« 24 × 10 = ? ») ;
  //  - dans une fraction, au-dessus ou au-dessous du trait ;
  //  - sous l'étiquette d'un morceau de rectangle (« 80 × 7 », puis « ? »).
  // Elle reste quand le « ? » tient la place d'un nombre du dessin : une
  // part de barre, une case de tableau, l'étiquette d'une droite.
  // Jamais plusieurs « ? » différents : quand l'un se remplit pendant la
  // frappe, les autres (la question d'après) attendent leur tour.
  function seulPointQuiSeRemplit(svg) {
    if (!SE_REMPLIT.test(svg)) return svg;
    // (Rien que des places vides : la première à remplir porte le « ? ».)
    if (!/>[^<]*\?[^<]*<\/(text|tspan)>/.test(svg)) {
      svg = svg.replace(/<text class="dc-miroir" data-case="\d+" data-vide=""([^>]*)><\/text>/, tout => tout.replace('data-vide=""', 'data-vide="?"').replace("></text>", ">?</text>"));
    }
    // (Un « ? » au milieu d'une phrase y reste : sans lui, elle ne se lit plus.)
    return svg.replace(/<text((?:\s[^>]*)?)>(= )?(?:\?|<tspan([^>]*)>\?<\/tspan>)<\/text>/g, (tout, attributs, egal, dedans) => (/dc-miroir|dc-tf-a-remplir/.test(attributs + (dedans || ""))
      ? tout : `<text${attributs}>${egal ? "=" : ""}</text>`));
  }
  const CADRE_OU_TEXTE = /<rect ([^>]*)\/>|<text([^>]*)>((?:(?!<\/text>).)*)<\/text>/g;
  const mesureSvg = (attributs, nom) => Number((attributs.match(new RegExp(`(?:^|\\s)${nom}="([-\\d.]+)"`)) || [])[1] || 0);
  function sansCaseAutourDuPoint(svg, outil) {
    if (/dc-case-tape/.test(svg)) return svg;
    const cadres = [];
    const textes = [];
    for (const m of svg.matchAll(CADRE_OU_TEXTE)) {
      if (m[1] !== undefined) {
        cadres.push({index: m.index, fin: m.index + m[0].length, trait: / ?stroke="(?!none)/.test(m[1]), geste: /data-geste|class=/.test(m[1]),
          x: mesureSvg(m[1], "x"), y: mesureSvg(m[1], "y"), l: mesureSvg(m[1], "width"), h: mesureSvg(m[1], "height")});
      } else {
        const t = m[3].replace(/<[^>]*>/g, "").trim();
        const large = Array.from(t).length * (mesureSvg(m[2], "font-size") || 16) * .56;
        const x = mesureSvg(m[2], "x");
        textes.push({index: m.index, t, x, y: mesureSvg(m[2], "y"), fin: /anchor="end"/.test(m[2]) ? x : /anchor="middle"/.test(m[2]) ? x + large / 2 : x + large});
      }
    }
    const petits = cadres.filter(c => c.trait && !c.geste && c.l >= 12 && c.l <= 132 && c.h >= 12 && c.h <= (outil === "fractions-chaine" ? 80 : 54));
    // (La chaîne de fractions décale ses lignes : le texte écrit juste après.)
    const dedans = c => textes.filter(t => outil === "fractions-chaine" ? t.index === c.fin && t.x >= c.x && t.x <= c.x + c.l : t.x >= c.x && t.x <= c.x + c.l && t.y >= c.y && t.y <= c.y + c.h + 4);
    const effaces = new Set(petits.filter(c => {
      const lus = dedans(c);
      if (lus.some(t => t.t !== "" && t.t !== "?")) return false;
      const milieu = c.y + c.h / 2 + 6;
      if (outil === "mur-fractions") return lus.some(t => t.t === "?");
      if (/^(rectangle|fractions-chaine|dix-fois|partage)$/.test(outil)) return true;
      if (outil === "barre-droite") return cadres.some(g => g !== c && g.l < 80 && g.x <= c.x && g.x + g.l >= c.x + c.l && g.y <= c.y && g.y + g.h >= c.y + c.h);
      return textes.some(t => /[=≈]$/.test(t.t) && Math.abs(t.y - milieu) < 12 && c.x - t.fin > -16 && c.x - t.fin < 66
        && !petits.some(p => p !== c && Math.abs(p.y - c.y) < 12 && p.x > t.x && p.x < c.x));
    }).map(c => c.index));
    if (!effaces.size) return svg;
    return svg.replace(CADRE_OU_TEXTE, (tout, cadre, a, b, position) => (effaces.has(position)
      ? tout.replace(/ (fill|stroke)="[^"]*"/g, ' $1="none"') : tout));
  }
  const FEUILLE_CHERCHEE = /(<rect data-cherche=""[^>]*\/>)?<(text|tspan)((?:\s[^>]*)?)>([^<]*)<\/\2>/g;
  const estMiroirSeul = attributs => /class="dc-miroir"/.test(attributs) && /data-case="seul"/.test(attributs);
  function pointsDansLeDessin(dessin) {
    const miroirs = [...dessin.matchAll(FEUILLE_CHERCHEE)].filter(m => estMiroirSeul(m[3]) && /^□?$/.test(m[4]));
    const avecPoint = new Set((miroirs.some(m => m[1]) ? miroirs.filter(m => m[1]) : miroirs.slice(0, 1)).map(m => m.index));
    let svg = dessin
      .replace(FEUILLE_CHERCHEE, (tout, rect = "", balise, attributs, texte, position) => {
        if (!estMiroirSeul(attributs) || !/^□?$/.test(texte)) return tout;
        // (Au milieu d'une phrase — « 2 ou ? : le plus près ? » —, jamais un trou.)
        const point = avecPoint.has(position) || balise === "tspan" ? "?" : "";
        return `${rect}<${balise}${attributs.replace(/data-vide="□?"/, `data-vide="${point}"`)}>${point}</${balise}>`;
      })
      .replace(/data-vide="□"/g, 'data-vide="?"')
      .replace(/>([^<>]*□[^<>]*)</g, (tout, texte) => `>${texte.replace(/□/g, "?")}<`);
    if (/>\?<\/(text|tspan)>/.test(svg)) return svg;
    // Les cases cherchées encore vides : la première et ses voisines collées.
    const nombre = (attributs, nom) => Number((attributs.match(new RegExp(` ${nom}="([-\\d.]+)"`)) || [])[1] || 0);
    // (Celles qui se rempliront pendant la frappe d'abord : le « ? » est là
    // où va ce qu'il tape.)
    const toutes = [...svg.matchAll(/<rect data-cherche=""([^>]*)\/>(<text\b(?![^>]*data-case="seul")[^>]*><\/text>|(?!<text))/g)];
    const aRemplir = toutes.filter(m => /dc-tf-a-remplir/.test(m[2]));
    const cases = aRemplir.length ? aRemplir : toutes;
    if (!cases.length) return svg;
    const boite = m => ({x: nombre(m[1], "x"), y: nombre(m[1], "y"), l: nombre(m[1], "width"), h: nombre(m[1], "height")});
    const choisies = new Set([cases[0].index]);
    for (let k = 1, avant = boite(cases[0]); k < cases.length; k += 1) {
      const b = boite(cases[k]);
      if (Math.abs(b.y - avant.y) > 1 || Math.abs(b.h - avant.h) > 1 || b.x - (avant.x + avant.l) > 12 || b.x < avant.x) break;
      choisies.add(cases[k].index);
      avant = b;
    }
    return svg.replace(/<rect data-cherche=""([^>]*)\/>(<text\b(?![^>]*data-case="seul")[^>]*><\/text>|(?!<text))/g, (tout, attributs, texte, position) => {
      if (!choisies.has(position)) return tout;
      const rect = tout.slice(0, tout.length - texte.length);
      if (texte) return `${rect}${texte.replace(/data-vide=""/, 'data-vide="?"').replace("></text>", ">?</text>")}`;
      const b = {x: nombre(attributs, "x"), y: nombre(attributs, "y"), l: nombre(attributs, "width"), h: nombre(attributs, "height")};
      const taille = Math.min(20, b.h * .6);
      return `${rect}<text x="${(b.x + b.l / 2).toFixed(1)}" y="${(b.y + b.h / 2 + taille * .36).toFixed(1)}" text-anchor="middle" font-size="${taille.toFixed(1)}" font-weight="700" fill="#0755b8">?</text>`;
    });
  }
  // Le dessin avant la règle du « ? » : ses cases cherchées, vides
  // (`data-cherche`), et ses cases miroirs (les tests des cases).
  function dessinerCases(image) {
    if (!image) return "";
    if (image.lettre) return dessinerCases(enX(image, image.lettre)).split("𝑥").join(image.lettre);
    return image.miroirsDe && (image.masque || image.miroirsVu) ? marquerMiroirs(image) : dessinerImageSeul(image);
  }
  // (Lot « les étoiles qui manquent » : `lettre` — le dessin d'un calcul
  // écrit avec 𝑎, 𝑦 ou 𝑛 se dessine en 𝑥, puis sa lettre prend la place de 𝑥.)
  const enX = (valeur, lettre) => {
    if (typeof valeur === "string") return valeur.split(lettre).join("𝑥");
    if (Array.isArray(valeur)) return valeur.map(v => enX(v, lettre));
    if (!valeur || typeof valeur !== "object") return valeur;
    return Object.fromEntries(Object.entries(valeur).filter(([champ]) => champ !== "lettre").map(([champ, v]) => [champ, enX(v, lettre)]));
  };
  function dessinerImage(image) {
    return image && image.lettre ? dessinerEnX(enX(image, image.lettre)).split("𝑥").join(image.lettre) : dessinerEnX(image);
  }
  function dessinerEnX(image) {
    if (!image) return "";
    if (image.calculEnBas && image.miroirsVu && !image.miroirsVu.calculEnBas) image = Object.assign({}, image, {miroirsVu: Object.assign({}, image.miroirsVu, {calculEnBas: image.calculEnBas, calculEntier: image.calculEntier})});
    const points = sansCaseAutourDuPoint(pointsDansLeDessin(dessinerCases(image)), image.outil);
    const svg = image.seulPoint ? seulPointQuiSeRemplit(points) : points;
    if (image.pointEnCours && image.masque !== false) return svg.replace(/^<svg\b([^>]*)>/, "<svg$1 data-point-en-cours=\"\">");
    return (UN_POINT_SUR.has(image.outil) || image.unSeul || image.unPoint) && image.masque !== false && !image.sansRemplir ? svg.replace(/^<svg\b([^>]*)>/, "<svg$1 data-un-point=\"1\">") : svg;
  }
  // V9 (19/12, « ce qu'on tape s'écrit aussi dans le schéma, partout ») :
  // `miroirsDe` (le cœur : le « ? » qui vaut chaque case) — le dessin se
  // dessine une 2e fois avec ce « ? » connu ; les textes qui passent de
  // « ? » à la valeur de la case deviennent la case miroir (`dc-miroir`,
  // la page y écrit ce que l'élève tape ; `data-suite`, ce qui suit le
  // nombre, « 𝑥² »). Les deux dessins doivent avoir les mêmes textes, sinon
  // rien n'est marqué.
  const FEUILLE = /<(text|tspan)((?:\s[^>]*)?)>([^<]*)<\/\1>/g;
  const nombreDe = t => {
    const x = /^([+−-]?)\s*(𝑥.*)$/.exec(String(t).trim());
    if (x) return {n: x[1] && x[1] !== "+" ? -1 : 1, suite: x[2]};
    const m = /^\(?([+−-]?)\s*(\d[\d\s\u00a0\u202f]*(?:,\d+)?)(.*)$/.exec(String(t).trim());
    if (!m) return null;
    const n = Number(m[2].replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));
    return Number.isFinite(n) ? {n: m[1] && m[1] !== "+" ? -n : n, suite: m[3].replace(/\)$/, "").trim()} : null;
  };
  // Les « ? » de `a` et ce qu'ils deviennent dans `b` : les textes communs
  // s'alignent (la plus longue suite commune) ; entre deux textes communs,
  // un « ? » prend le texte d'en face (s'il est seul, avec les exposants
  // qui le suivent : « 4𝑥 », « 2 » → « 4𝑥² »).
  // (`exposant(j)` : le texte j de `b` est écrit en exposant. Le 4 de 7/4 n'en
  // est pas un : il s'écrivait « 7⁴ », audit du 25/12/2026.)
  function pointsDevenus(a, b, exposant) {
    const n = a.length;
    const m = b.length;
    // (Autant de textes des deux côtés, et les mêmes hors des « ? » : face
    // à face.)
    if (n === m && a.every((t, i) => t.trim() === "?" || t === b[i])) return a.map((t, i) => [i, b[i]]).filter(([i, t]) => a[i].trim() === "?" && t !== a[i]);
    if (n * m > 250000) return [];
    const L = Array.from({length: n + 1}, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i -= 1) for (let j = m - 1; j >= 0; j -= 1) L[i][j] = a[i] === b[j] && a[i].trim() !== "?" ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const paires = [];
    let i = 0;
    let j = 0;
    let ai = 0;
    let bj = 0;
    const EXP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
    const bloc = (i1, j1) => {
      const as = [];
      for (let k = ai; k < i1; k += 1) as.push(k);
      const bs = b.slice(bj, j1);
      const points = as.filter(k => a[k].trim() === "?");
      if (!points.length || !bs.length) return;
      if (as.length === bs.length) as.forEach((k, x) => { if (a[k].trim() === "?") paires.push([k, bs[x]]); });
      else if (as.length === 1) paires.push([as[0], bs[0] + bs.slice(1).map((t, x) => (!/^−?\d+$/.test(t) ? t : exposant(bj + 1 + x) ? t.replace("−", "⁻").replace(/\d/g, c => EXP[c]) : "")).join("")]);
      else if (bs.length > as.length) {
        // (Des exposants en plus en face : chacun suit le texte d'avant.)
        let reste = bs.length - as.length;
        let q = 0;
        for (const k of as) {
          let vu = bs[q++];
          while (reste > 0 && q < bs.length && /^−?\d+$/.test(bs[q]) && exposant(bj + q) && !/^−?\d+$/.test(vu)) { vu += bs[q++].replace("−", "⁻").replace(/\d/g, c => EXP[c]); reste -= 1; }
          if (a[k].trim() === "?") paires.push([k, vu]);
        }
      }
    };
    while (i < n && j < m) {
      if (a[i] === b[j] && a[i].trim() !== "?") { bloc(i, j); i += 1; j += 1; ai = i; bj = j; }
      else if (L[i + 1][j] >= L[i][j + 1]) i += 1;
      else j += 1;
    }
    bloc(n, m);
    return paires;
  }
  // (Relecture du 24/12/2026 : ce qui est tapé s'écrivait parfois dans le
  // « ? » du calcul entier.) Les textes d'un dessin, avec leur place : le
  // même texte, au même endroit du dessin d'après, dit ce que devient un « ? ».
  // (Un groupe décalé, `translate`, compte aussi.)
  const GROUPE_OU_TEXTE = /<g\b([^>]*)>|<\/g>|<text\b([^>]*)>((?:(?!<\/text>).)*)<\/text>/g;
  function textesPlaces(svg) {
    const pile = [[0, 0]];
    const textes = [];
    for (const m of svg.matchAll(GROUPE_OU_TEXTE)) {
      const [dx, dy] = pile[pile.length - 1];
      if (m[0] === "</g>") pile.pop();
      else if (m[1] !== undefined) {
        const t = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(m[1]);
        pile.push([dx + (t ? Number(t[1]) : 0), dy + (t ? Number(t[2]) : 0)]);
      } else textes.push({index: m.index, fin: m.index + m[0].length, x: dx + mesureSvg(m[2], "x"), y: dy + mesureSvg(m[2], "y"),
        attributs: m[2], t: m[3].replace(/<[^>]*>/g, "").replace(/\u00a0/g, " ").trim()});
    }
    return textes;
  }
  const auMemeEndroit = (textes, e) => textes.filter(z => Math.abs(z.x - e.x) <= 6 && Math.abs(z.y - e.y) <= 2)
    .sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
  const encoreCherche = t => t === "" || t === "?" || t === "□";
  const vautNombre = (t, v) => { const lu = nombreDe(t); return Boolean(lu) && lu.suite.trim() === "" && Math.abs(Math.abs(lu.n) - Math.abs(v)) < 1e-9; };
  // « ? points en tout » devenu « 36 points en tout » : ce qui a pris la
  // place du « ? », ou null.
  function devenuDans(avant, apres) {
    const bouts = avant.split("?");
    if (bouts.length !== 2 || !apres || !apres.startsWith(bouts[0]) || !apres.endsWith(bouts[1]) || apres.length <= bouts[0].length + bouts[1].length) return null;
    return apres.slice(bouts[0].length, apres.length - bouts[1].length).trim();
  }
  // Tout ce qui se remplit est-il à une place où le dessin d'après attend
  // encore, ou montre un autre nombre ?
  function remplitAilleurs(svg, svgApres, etape) {
    const parts = /^−?\d+\/\d+$/.test(String(etape.ecrite || "")) ? etape.ecrite.replace("−", "").split("/").map(Number) : [];
    const {reponse} = etape;
    const places = textesPlaces(svg).filter(e => /dc-miroir/.test(svg.slice(e.index, e.fin)) || (/data-un-point/.test(svg) && e.t === "?"));
    if (!places.length || !Number.isFinite(reponse)) return false;
    const apres = textesPlaces(svgApres);
    return places.every(e => {
      const ici = auMemeEndroit(apres, e);
      return Boolean(ici) && (encoreCherche(ici.t) || (/^[+−]?\s?\d[\d\s,]*$/.test(ici.t) && ![reponse, ...parts].some(v => vautNombre(ici.t, v))));
    });
  }
  function marquerMiroirs(image) {
    const sans = Object.assign({}, image, {miroirsDe: undefined, miroirsVu: undefined});
    // (Un dessin qui a déjà ses cases miroirs les garde.)
    const deja = dessinerImageSeul(sans);
    if (/class="(dc-miroir|dc-tf-a-remplir)/.test(deja)) return deja;
    const svg = dessinerImageSeul(image);
    const feuilles = [...svg.matchAll(FEUILLE)];
    // (Lot « des cases, plus de ? » (#1569) : une case vide, juste après son
    // cadre, tient la place d'un « ? ». Elle reste vide tant
    // que rien n'est tapé.)
    const caseVide = feuilles.map((f, i) => f[3] === "" && /<rect\b[^>]*\/>\s*$/.test(svg.slice(i ? feuilles[i - 1].index + feuilles[i - 1][0].length : 0, f.index)));
    // (Lot « les derniers ? », 23/12 : un « □ » tient aussi la place d'un « ? ».)
    const textes = feuilles.map((f, i) => (caseVide[i] ? "?" : /^[□▢]$/.test(f[3].trim()) ? f[3].replace(/[□▢]/, "?") : f[3]));
    const marques = new Map();
    const places = textesPlaces(svg);
    const enPlus = [];
    image.miroirsDe.forEach(m => {
      // (Un « ? » connu par son numéro, `cache` ; sinon, le dessin tout
      // montré, `masque: false`.)
      const montre = Number.isInteger(m.cache) ? Object.assign({}, sans, {connus: [...(image.connus || []), m.cache]},
        // (Une ligne qui n'apparaît qu'ensuite ne compte pas dans la comparaison.)
        Array.isArray(image.blocs) && image.blocs.some(b => b.apparait === m.cache) ? {blocs: image.blocs.map(b => (b.apparait === m.cache ? Object.assign({}, b, {vide: true}) : b))} : {}) : image.miroirsVu || Object.assign({}, sans, {masque: false});
      const svgMontre = dessinerImageSeul(montre);
      const feuillesMontre = [...svgMontre.matchAll(FEUILLE)];
      const autre = feuillesMontre.map(f => f[3]);
      const enExposant = j => feuillesMontre[j][1] === "tspan" && /\bdy="-/.test(feuillesMontre[j][2]);
      const vus = [];
      const placesMontre = textesPlaces(svgMontre);
      const parPlace = image.outil !== "t3-pile";
      const jumeau = i => {
        const e = places.find(z => z.index <= feuilles[i].index && feuilles[i].index < z.fin);
        return e && parPlace ? auMemeEndroit(placesMontre, e) : null;
      };
      // (Un texte centré se décale un peu quand le nombre s'écrit.)
      const phrase = (i, t) => { const e = places.find(z => z.index <= feuilles[i].index && feuilles[i].index < z.fin);
        return e && parPlace ? placesMontre.filter(z => Math.abs(z.y - e.y) <= 2 && Math.abs(z.x - e.x) <= 24).map(z => devenuDans(t === undefined ? e.t : t, z.t)).find(vu => vu !== null) : undefined; };
      const seule = i => places.some(z => z.index <= feuilles[i].index && feuilles[i].index < z.fin && encoreCherche(z.t));
      // (Un « ? » que le dessin d'après cherche encore n'est pas celui de
      // cette question ; s'il est devenu un nombre, c'est celui-là.)
      const paires = pointsDevenus(textes, autre, enExposant).filter(([i]) => !(jumeau(i) && seule(i))).concat(
        feuilles.map((f, i) => [i, textes[i].trim() === "?" && seule(i) && jumeau(i) ? jumeau(i).t : ""]).filter(([, vu]) => !encoreCherche(vu)),
        // (« 5 × 2 = ? », le « ? » dans son propre morceau de ligne.)
        feuilles.map((f, i) => [i, textes[i].trim() === "?" && !seule(i) ? phrase(i) : undefined]).filter(([, vu]) => vu !== undefined));
      const dedans = parPlace ? feuilles.map((f, i) => [i, /\?/.test(f[3]) && f[3].trim() !== "?" ? phrase(i, f[3].replace(/\u00a0/g, " ").trim()) : undefined])
        .filter(([i, vu]) => vu !== undefined && !marques.has(i) && vautNombre(vu, m.valeur)) : [];
      dedans.forEach(([i]) => marques.set(i, {case: m.case, dedans: true}));
      // (Les places vides du dessin, que le dessin d'après remplit avec ce
      // nombre : les deux moitiés d'une barre.)
      if (image.outil === "barres-fois" && m.cache === null) placesMontre.filter(z => vautNombre(z.t, m.valeur) && !auMemeEndroit(places, z))
        .forEach(z => enPlus.push(`<text class="dc-miroir" data-case="${m.case}" data-vide="${enPlus.length ? "" : "?"}"${z.attributs.replace("#147447", "#0755b8")}>${enPlus.length ? "" : "?"}</text>`));
      // (Le tableau de numération : un « ? » par chiffre — les chiffres
      // tapés s'y écrivent un à un, comme au tableau à flèches.)
      if (m.texte !== undefined) {
        // (Un signe, « ⩽ » : la page écrit celui que l'élève choisit.)
        paires.filter(([i, vu]) => !marques.has(i) && String(vu).replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim() === m.texte).forEach(([i]) => marques.set(i, {case: m.case, suite: ""}));
        return;
      }
      const chiffres = paires.filter(([i, vu]) => /^\d$/.test(String(vu).trim()) && !marques.has(i));
      if (m.case === "seul" && chiffres.length >= 2 && chiffres.length === paires.length
        && chiffres.map(([, vu]) => String(vu).trim()).join("") === String(m.valeur).replace(/[^\d]/g, "")) {
        chiffres.forEach(([i], k) => marques.set(i, {chiffre: k}));
        return;
      }
      paires.forEach(([i, vu]) => {
        const lu = nombreDe(String(vu).replace(/\u00a0/g, " "));
        if (!marques.has(i) && lu && Math.abs(Math.abs(lu.n) - Math.abs(m.valeur)) < 1e-9 && !/^[\d,]/.test(lu.suite) && lu.suite.length <= 3) vus.push({i, exact: Math.abs(lu.n - m.valeur) < 1e-9, suite: lu.suite,
          // (« 5𝑦² − 6𝑦 = 𝑦(5𝑦 − □) » : le tableau écrit « −6 », l'élève tape 6.)
          avant: m.case === "seul" && m.valeur > 0 && lu.n < 0 ? "−" : ""});
      });
      // (« 1 ÷ 10³ = 10^? » : le « ? » qui vaut −3, pas celui qui vaut 3.)
      const justes = vus.some(v => v.exact) ? vus.filter(v => v.exact) : vus;
      justes.forEach(v => marques.set(v.i, {case: m.case, suite: v.suite, avant: v.avant}));
    });
    if (!marques.size && !enPlus.length) return svg;
    let fin = "";
    let depuis = 0;
    feuilles.forEach((f, i) => {
      const mq = marques.get(i);
      if (!mq) return;
      if (mq.dedans) {
        fin += svg.slice(depuis, f.index) + f[0].replace(/\?(?=[^<>]*<\/(?:text|tspan)>$)/, `<tspan class="dc-miroir" data-case="${mq.case}" data-vide="?">?</tspan>`);
        depuis = f.index + f[0].length;
        return;
      }
      if (mq.chiffre !== undefined) {
        fin += svg.slice(depuis, f.index) + `<${f[1]} class="dc-tf-a-remplir" data-ordre="${mq.chiffre}"${f[2].replace(/\sclass="[^"]*"/, "")}>${caseVide[i] ? "" : f[3].trim() === "□" ? "□" : "?"}</${f[1]}>`;
        depuis = f.index + f[0].length;
        return;
      }
      const attrs = f[2].replace(/\sclass="[^"]*"/, "");
      const suite = mq.suite ? ` data-suite="${mq.suite.replace(/"/g, "&quot;")}"` : "";
      const avant = mq.avant ? ` data-avant="${mq.avant}"` : "";
      const vide = caseVide[i] ? "" : /^[□▢]$/.test(f[3].trim()) ? f[3].trim() : "?";
      fin += svg.slice(depuis, f.index) + `<${f[1]} class="dc-miroir" data-case="${mq.case}" data-vide="${vide}"${avant}${suite}${attrs}>${vide}</${f[1]}>`;
      depuis = f.index + f[0].length;
    });
    fin += svg.slice(depuis);
    return enPlus.length ? fin.replace(/<\/svg>$/, `${enPlus.join("")}</svg>`) : fin;
  }

  // Les pièces de monnaie (Gwenaël, 23/12/2026), dessinées comme dans Défi
  // conversion : or et argent, or, cuivre ; le « c » collé au nombre. Voir `acPieces` dans le cœur.
  const PIECES = Object.freeze({
    100: Object.freeze({r: 14.5, nom: "1\u00a0€", fond: "#f2cf63", bord: "#7a6a3a", coeur: "#dfe4e8"}),
    50: Object.freeze({r: 15.5, nom: "50c", fond: "#f2cf63", bord: "#a57d12"}),
    10: Object.freeze({r: 14, nom: "10c", fond: "#f2cf63", bord: "#a57d12"}),
    5: Object.freeze({r: 14, nom: "5c", fond: "#e5a878", bord: "#8a4a1f"}),
    1: Object.freeze({r: 13, nom: "1c", fond: "#e5a878", bord: "#8a4a1f"})
  });
  function piecesDessinees({groupes, cadres = false, titre = "", dit = ""}) {
    const PAS = 32;
    const HAUT = 33;
    const piece = (x, y, {v, vide, ouverte}) => {
      const p = PIECES[v];
      const texte = `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11.5" font-weight="900" fill="${vide ? "#5b7286" : "#143451"}">${p.nom}</text>`;
      if (vide || ouverte) return `<circle cx="${x}" cy="${y}" r="${p.r}" fill="#fff" stroke="${ouverte ? "#0755b8" : "#8a9caa"}" stroke-width="${ouverte ? 2.5 : 1.8}"${ouverte ? "" : ' stroke-dasharray="4 3"'}/>${ouverte ? "" : texte}`;
      return `<circle cx="${x}" cy="${y}" r="${p.r}" fill="${p.fond}" stroke="${p.bord}" stroke-width="1.5"/>${p.coeur ? `<circle cx="${x}" cy="${y}" r="${p.r * .76}" fill="${p.coeur}" stroke="#8a8f94" stroke-width=".8"/>` : ""}${texte}`;
    };
    const ecrit = (x, y, t, ancre = "middle") => `<text x="${x}" y="${y}" text-anchor="${ancre}" font-size="15" font-weight="850" fill="#143451">${t}</text>`;
    const ligne = g => g.pieces.flatMap(p => Array.from({length: p.n}, () => p));
    let corps = "";
    let W;
    let y = titre ? 26 : 6;
    if (cadres) {
      // Côte à côte : cinq pièces par ligne, chaque sorte sur ses lignes.
      const large = 5 * PAS + 14;
      W = 2 * large + 14;
      if (titre) corps += ecrit(W / 2, 17, titre);
      let bas = 0;
      groupes.forEach((g, i) => {
        const x0 = i * (large + 14);
        let yy = y + (g.titre ? 24 : 6);
        if (g.titre) corps += ecrit(x0 + large / 2, y + 14, g.titre);
        const debut = yy;
        // (50 c sur la ligne des 10 c, 5 c sur celle des 1 c.)
        [[100], [50, 10], [5, 1]].forEach(sorte => {
          const rang = g.pieces.filter(p => sorte.includes(p.v)).flatMap(p => Array.from({length: p.n}, () => p));
          rang.forEach((p, k) => { corps += piece(x0 + 7 + PAS / 2 + (k % 5) * PAS, yy + 20 + Math.floor(k / 5) * HAUT, p); });
          yy += Math.ceil(rang.length / 5) * HAUT;
        });
        bas = Math.max(bas, yy + 8);
        corps += `<!--cadre ${x0} ${debut}-->`;
      });
      corps = corps.replace(/<!--cadre (\d+) (\d+)-->/g, (_, x0, debut) => `<rect x="${Number(x0) + 1}" y="${debut}" width="${large - 2}" height="${bas - debut}" rx="10" fill="none" stroke="#9fb6c6" stroke-width="1.8"/>`);
      y = bas + 4;
    } else {
      // Une rangée par groupe, un petit écart après la 5e pièce ; `titre` :
      // ce qu'on partage, une rangée par part.
      const marge = groupes.some(g => g.titre && !g.large) ? 44 : 6;
      const plus = Math.max(...groupes.map(g => ligne(g).length));
      W = Math.max(marge + plus * PAS + (plus > 5 ? 10 : 0) + 6, groupes.some(g => g.large) ? 210 : titre ? 270 : 0);
      groupes.forEach(g => {
        const l = ligne(g);
        if (g.large) { corps += ecrit(W / 2, y + 14, g.titre); y += 22; }
        else if (g.titre) corps += ecrit(marge - 8, y + HAUT / 2 + 5, g.titre, "end");
        const x0 = g.large ? (W - l.length * PAS - (l.length > 5 ? 10 : 0)) / 2 : marge;
        l.forEach((p, k) => { corps += piece(x0 + PAS / 2 + k * PAS + (k >= 5 ? 10 : 0), y + HAUT / 2, p); });
        if (titre) corps += `<rect x="1" y="${y - 1}" width="${W - 2}" height="${HAUT + 2}" rx="9" fill="none" stroke="#9fb6c6" stroke-width="1.8"/>`;
        y += HAUT + (titre ? 7 : 3);
      });
      if (titre) corps = ecrit(W / 2, 17, titre) + corps;
    }
    return `<svg data-egal="" viewBox="0 0 ${W} ${y + 3}" role="img" aria-label="Des pièces : ${dit.replace(/"/g, "")}">${corps}</svg>`;
  }
  function dessinerImageSeul(image) {
    if (image.outil === "meme-ecart") return memeEcart(image);
    if (image.outil === "avec-lignes") return avecLignes(image);
    if (image.outil === "decimaux-en-ligne") return decimauxEnLigne(image);
    // (Lot 5e-C1 : les multiples, la barre de 100 cases, les trois droites.)
    // (Lot 5e-C2a : les équations — la barre, les deux côtés, SPLAT!)
    // (Lot 4e-A2 : les fractions × et ÷ — la chaîne barrée.)
    if (image.outil === "fractions-chaine") return fractionsChaine(image);
    // (Lot 4e-B2 : les gabarits des pourcentages, les fractions et leurs
    // flèches.)
    if (image.outil === "gabarit-pourcent") return gabaritPourcent(image);
    if (image.outil === "fractions-fleches") return fractionsFleches(image);
    if (image.outil === "equation") return equationImage(image);
    // (Lot 5e-C2b : le calcul littéral — les tuiles, le tableau, les familles.)
    if (image.outil === "litteral") return litteralImage(image);
    if (image.outil === "trois-droites") return troisDroites(image);
    if (image.outil === "multiples-communs") return multiplesCommuns(image);
    if (image.outil === "mur-fractions") return murFractions(image);
    if (image.outil === "barre-cent") return barreCent(image);
    // (Lot 5e-A2 : les relatifs.)
    if (image.outil === "droite-relatifs") return droiteRelatifs(image);
    if (image.outil === "jetons-relatifs") return jetonsRelatifs(image);
    if (image.outil === "relatifs-ranges") return relatifsRanges(image);
    // (Lot 4e-A1 : les relatifs × et ÷.)
    if (image.outil === "facteurs-relatifs") return facteursRelatifs(image);
    // (Lot 5e-B1 : les carrés, les cubes, le facteur commun.)
    if (image.outil === "carre-quadrille") return carreQuadrille(image);
    // (Lot 4e-B1 : la droite des carrés.)
    if (image.outil === "droite-carres") return droiteCarres(image);
    // (Lot 3e-A : l'arbre des facteurs, l'escalier des puissances, la ligne de Gwenaël.)
    if (image.outil === "arbre-facteurs") return arbreFacteurs(image);
    if (image.outil === "escalier-puissances") return escalierPuissances(image);
    if (image.outil === "ligne-scientifique") return ligneScientifique(image);
    // (Lot 3e-B : la pile de la 3e.)
    if (image.outil === "t3-pile") return t3Pile(image);
    // (Lot 5e-B2 : la table, la barre coupée, les sauts.)
    if (image.outil === "table-produits") return tableProduits(image);
    if (image.outil === "fois-part") return foisPart(image);
    if (image.outil === "sauts-comptes") return sautsComptes(image);
    if (image.outil === "cube") return cubeImage(image);
    if (image.outil === "facteur-commun") return facteurCommun(image);
    if (image.outil === "carre-produit") return carreProduit(image);
    if (image.outil === "arrondis") return arrondis(image);
    if (image.outil === "tableau-fleches") return tableauFleches(image);
    if (image.outil === "barres") return barres(image);
    if (image.outil === "barres-fois") return barresFois(image);
    if (image.outil === "rectangle") return image.retire ? rectangleRetire(image) : rectangle(image);
    if (image.outil === "paquets") return paquetsReste(image);
    if (image.outil === "termes") return termesRegroupes(image);
    if (image.outil === "chaine") return chaineRemonter(image);
    if (image.outil === "parts") return partsEgales(image);
    if (image.outil === "bande") return bandeTable(image);
    if (image.outil === "points") return rectanglePoints(image);
    if (image.outil === "pieces") return piecesDessinees(image);
    if (image.outil === "dix-fois") return dixFois(image);
    if (image.outil === "facteurs") return facteursRegroupes(image);
    if (image.outil === "partage") return barrePartagee(image);
    if (image.outil === "parentheses") return parenthesesEscalier(image);
    if (image.outil === "deux-barres") return deuxBarres(image);
    if (image.outil === "numeration") return tableauNumeration(image);
    if (image.outil === "carre") return carreCent(image);
    if (image.outil === "carre-op") return carresOp(image);
    if (image.outil === "sachets") return sachetsImage(image);
    if (image.deux && (image.outil === "barre-droite" || image.outil === "bandes-droite")) return barreDeuxDroites(image);
    if (image.outil === "barre-droite") return barreDroite(image);
    if (image.outil === "bandes-droite") return bandesImage(image);
    if (image.outil === "tout-parts") return toutParts(image);
    if (image.outil === "paires") return pairesDix(image);
    if (image.outil === "presque-double") return presqueDouble(image);
    if (image.outil === "rekenrek") return rekenrekImage(image);
    if (image.outil === "fois-fraction") return foisFraction(image);
    if (image.outil === "fois-fractions") return foisFractions(image);
    if (image.outil === "tableau-rang") return tableauRang(image);
    return droiteSauts(image);
  }

  return Object.freeze({
    // Lot 7e : le nom d'une fraction pour le lecteur d'écran (« 3 quarts »).
    lireFractions,
    PERLES,
    MESSAGES_REFUS,
    MONTRER_APRES,
    suiviRefus,
    etatsDe,
    gesteAttendu,
    verifierGeste,
    perles100,
    presqueDouble,
    rekenrekImage,
    foisFraction,
    DROITE,
    planDroite,
    droiteSauts,
    decrireDroite,
    TABLEAU_RANG,
    tableauRang,
    decrireTableauRang,
    RANGS,
    chiffresParRang,
    chiffresDansColonnes,
    bandeApres,
    zerosDePosition,
    glisseNombres,
    gesteDuGlisse,
    TABLEAU,
    planTableau,
    tableauFleches,
    decrireTableau,
    BARRES,
    barres,
    decrireBarres,
    barresFois,
    RECTANGLE,
    rectangle,
    partsEgales,
    BANDE,
    bandeTable,
    POINTS,
    rectanglePoints,
    dixFois,
    facteursRegroupes,
    barrePartagee,
    parenthesesEscalier,
    accoladeDeCalcul,
    avecCasesARemplir,
    dessinQuiSeRemplit,
    uneEtape,
    cachesDePile,
    aCote: o => o.blocs.filter(b => !b.ligne).length === 1 && o.blocs.some(b => b.repere || b.cercle || b.cent) && o.blocs.some(b => b.ligne),
    tableProduits,
    foisPart,
    sautsComptes,
    deuxBarres,
    toucherCalcul,
    NUMERATION,
    planNumeration,
    tableauNumeration,
    decrireNumeration,
    carreCent,
    decrireCarre,
    carreGeste,
    carreManip,
    carresOp,
    decrireCarresOp,
    carreOpGeste,
    carresOpManip,
    casesEnMots,
    jetonsDepart,
    jetonsGeste,
    jetonsManip,
    VALEURS_JETONS,
    COULEURS_BANDES,
    FRACTIONS,
    planBarreDroite,
    barreDroite,
    decrireBarreDroite,
    bandesDepart,
    bandesGeste,
    longueurBandes,
    planBandes,
    bandesSvg,
    decrireBandes,
    bandesManip,
    nombresBandes,
    bandesImage,
    PARTS,
    toutParts,
    decrireToutParts,
    billesDepart,
    billesGeste,
    planBilles,
    billesSvg,
    decrireBilles,
    billesManip,
    noeudsCalcul,
    ecrireTexte,
    bilanEnDeux,
    souderCalculs,
    droiteRelatifs,
    jetonsRelatifs,
    relatifsRanges,
    facteursRelatifs,
    equationImage,
    decrireEquation,
    blobPath,
    dessinerImage,
    dessinerCases
  });
});
