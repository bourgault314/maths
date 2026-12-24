(function initMathsGoSoleySuivi(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MathsGoSoleySuivi = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (racine) => {
  "use strict";

  // Le suivi de classe DANS Solèy (étape 2 du branchement au serveur de suivi,
  // « le jeu sous un code d'élève », 18/12/2026) — l'habillage de Coffres
  // magiques (assets/js/coffres-suivi.js) repris, branché sur le moteur de
  // Solèy (soley/js/parcours.js, MathsGoSoleyParcours).
  //
  // Le moteur décide de tout : le format, la case de chaque code, les envois,
  // la garde d'inactivité. Ce fichier HABILLE :
  //   - il crée le client du moteur pour la page ;
  //   - il donne au jeu ce qu'il lui faut et rien d'autre : la sauvegarde de
  //     l'élève (sauvegarde(), au format du jeu) et noter(), qui range les
  //     ÉVÉNEMENTS (ouverture d'un niveau, victoire, Coup de pouce, point de
  //     cours) dans la case de l'élève puis les envoie (groupés, 700 ms) ;
  //   - il dessine ce que l'élève voit : sur l'accueil, la seconde ligne de la
  //     pastille des compteurs (« ● Suivi · Léa · 405 · Se déconnecter ») et la
  //     flèche ronde vers Mon espace ; dans la barre du jeu, un point
  //     vert (le prénom au toucher) ; la question « C'est toujours toi ? » de la garde ; une fois,
  //     la question « Ce téléphone a déjà N niveaux réussis. Sont-ils à toi ? ».
  //
  // EXCEPTION ÉCRITE AU MODÈLE COMMUN (AGENTS.md, « Applis suivies — modèle
  // commun » ; décision de Gwenaël, « version B », 18/12/2026) : Solèy n'a pas
  // de cadre blanc. La ligne de suivi est le MÊME élément #suivi-repere que
  // dans les autres applis, mêmes éléments, mêmes textes, même bouton, mais
  // restylé en couleurs claires sur le fond sombre de la pastille #hometot
  // (soley/css/soley.css). tests/en-tete-commun.test.mjs connaît l'exception.
  //
  // Sans code dans l'onglet, rien ne se voit, rien ne part, rien ne s'écrit :
  // la mémoire de l'appareil reste « soley-save-v5 », à l'octet. Sans le
  // moteur, creer() rend null : sous une entrée d'élève, le jeu ne retombe
  // PAS sur la mémoire de l'appareil (engine.js, `suiviManquant`, relecture
  // Codex n°1, point 1) ; pour le visiteur, rien ne change. Les ateliers ne
  // chargent jamais ce fichier.

  const ADRESSE_ESPACE = "https://suivi.mathsgo.re/";
  // Lot « code en cases » : le RETOUR vers Mon espace d'un élève suivi porte
  // ?retour=1 — seulement sous un code actif (un billet refusé n'a vu aucune
  // activité, son lien reste l'adresse nue).
  const ADRESSE_RETOUR = ADRESSE_ESPACE + "?retour=1";
  const CLE_SAUVEGARDE_JEU = "soley-save-v5";
  const ID_STYLE = "suivi-soley-style";
  const ID_GARDE = "suivi-garde";
  const ID_IMPORT = "suivi-import";
  const ID_FERME = "suivi-ferme";
  // La carte attend la fin de l'échange du billet (réponse, refus, ou l'abandon
  // de la requête par le moteur au bout de 8 s) ; ce délai n'est qu'un filet,
  // et il ne libère JAMAIS la carte pendant un échange en cours (relecture
  // Codex n°1, point 6).
  const ATTENTE_MAX_MS = 6000;

  // Le voile de la garde, celui de Coffres. La carte elle-même (six cases,
  // « Entrer », « Non, ce n'est pas moi ») vit dans le module commun
  // assets/js/code-en-cases.js (.cec-garde). Tout le reste de l'habillage (la
  // ligne, la flèche, la pastille, la question de l'import) est dans
  // soley/css/soley.css : c'est le dessin du jeu.
  const STYLE = [
    ".suivi-garde{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;",
    "padding:16px;background:rgba(16,24,46,.72);font-family:\"Segoe UI\",system-ui,-apple-system,BlinkMacSystemFont,sans-serif}",
    ".suivi-garde[hidden]{display:none}",
    ".suivi-garde-code{font-family:inherit;font-size:1.5rem;font-weight:700;line-height:1.2;letter-spacing:.18em;text-align:center;text-transform:uppercase;",
    "width:9em;max-width:100%;min-height:48px;padding:6px 8px;border:2px solid #c9d8e6;border-radius:12px;color:#10294a;background:#f7fbff}",
    ".suivi-garde-code:focus{outline:3px solid #7fb3e0;outline-offset:1px}",
    "@media (max-width:700px),(max-height:560px){.suivi-garde{align-items:flex-start;padding-top:max(16px,min(9vh,80px));overflow-y:auto}}"
  ].join("");

  const vide = () => ({done: {}, fruits: {}, pieces: {}, cours: {}});

  // options : {
  //   moteur        — MathsGoSoleyParcours (par défaut celui de la page) ;
  //   fenetre, document, navigator, fetch, horloge — le monde de la page (les
  //                   tests en donnent un faux) ;
  //   surParcours() — le jeu relit sa sauvegarde (la case a changé : billet
  //                   échangé, fusion avec le serveur, import, déconnexion,
  //                   victoire rangée par un autre onglet) ;
  //   surRepere()   — le jeu redessine ce qui dépend de l'état du suivi ;
  //   surLibre()    — la page n'attend plus l'élève : le jeu dessine la carte ;
  //   nettoyer(save) — la règle de relecture de « soley-save-v5 » du jeu
  //                   (propreSauvegarde d'engine.js) : la question de l'import
  //                   compte et importe ce que le jeu lui-même lirait.
  // }
  // Rend null sans moteur. Le client est CRÉÉ tout de suite (le code de
  // l'onglet est lu, la case choisie : engine.js en a besoin pour sa
  // sauvegarde) ; rien ne se branche ni ne part avant lancer().
  function creer(options) {
    const o = options || {};
    const P = o.moteur || racine.MathsGoSoleyParcours;
    if (!P || typeof P.creerClient !== "function") return null;
    const fenetre = o.fenetre || (typeof window !== "undefined" ? window : null);
    const doc = o.document || (typeof document !== "undefined" ? document : null);
    const surParcours = typeof o.surParcours === "function" ? o.surParcours : () => {};
    const surLibre = typeof o.surLibre === "function" ? o.surLibre : () => {};
    const surRepere = typeof o.surRepere === "function" ? o.surRepere : () => {};
    const nettoyer = typeof o.nettoyer === "function" ? o.nettoyer : null;
    const stockageLocal = () => {
      try { return fenetre ? fenetre.localStorage : null; } catch (_) { return null; }
    };
    const horloge = o.horloge || Date;

    // Vrai dès qu'un élève a été suivi dans CETTE page (puis « Se
    // déconnecter », un 404…) : la page ne retombe jamais sur la mémoire de
    // l'appareil, qui est peut-être celle d'un autre élève, et n'y écrit rien.
    let vu = false;
    // Relecture Codex n°2 (C2, A6, A13, C4) : la première lecture effective
    // du parcours (`lectureFaite`, et ce qu'elle a dit : `etatLu`), et la
    // décision de la question de l'import, prise UNE fois quand tout est
    // réuni (`importDecide`).
    let lectureFaite = false;
    let etatLu = null;
    let importDecide = false;

    const client = P.creerClient({
      fenetre,
      document: doc,
      navigator: o.navigator,
      fetch: o.fetch,
      horloge: o.horloge,
      // Le jeu relit toujours sa sauvegarde : c'est lui qui choisit de
      // redessiner l'écran qu'il montre (rechargerSauvegarde, engine.js).
      enJeu: () => false,
      rendre: {
        repere() { majTout(); },
        parcours() {
          if (client.suiviActif()) vu = true;
          try { surParcours(); } catch (_) {}
        },
        garde() { dessinerGarde(); essayerImport(); essayerApresEntree(); },
        // La première lecture effective du serveur (après la garde s'il le
        // fallait) : la question de l'import se décide après elle, pas à
        // « prêt », que la garde résout avant (relecture Codex n°1, point 13)
        // — et seulement quand tout est réuni : garde passée, identité lue,
        // Solèy ouvert (relecture Codex n°2, A13 et A6 : sinon elle était
        // refusée une fois pour toutes, ou posée avant d'apprendre que Solèy
        // était fermé).
        lu(etat) {
          lectureFaite = true;
          etatLu = etat || null;
          importDecide = false;
          essayerImport();
          essayerApresEntree();
        }
      }
    });
    if (client.suiviActif()) vu = true;

    // Vrai tant qu'un billet arrivé dans l'adresse n'a pas encore été échangé :
    // on ne sait pas encore QUI entre.
    function attente() {
      return Boolean(client.ENTREE && client.ENTREE.billet) && !client.suiviActif() && !client.entreeRefusee;
    }

    // L'élève venu de son espace : sous un code, pendant l'échange de son
    // billet, quand ce billet a été refusé (il vient quand même de là), ou
    // après sa déconnexion dans cette page. Le jeu prend alors sa sauvegarde
    // ICI et n'écrit jamais « soley-save-v5 ».
    function eleve() {
      if (client.suiviActif()) vu = true;
      return Boolean(vu || client.suiviActif() || attente() || client.entreeRefusee);
    }

    // La sauvegarde du jeu, au format du jeu : celle de l'élève sous un code,
    // une sauvegarde vide sinon (billet en cours d'échange ou refusé, élève
    // déconnecté). Toujours un objet neuf : le jeu peut le modifier.
    function sauvegarde() {
      if (!client.suiviActif()) return vide();
      try { return P.versSauvegarde(client.parcours); } catch (_) { return vide(); }
    }

    // Les événements du jeu. `cle` : la clé du jeu (« lagon:Premier rayon »,
    // lvId) pour un niveau ; la clé de COURS (« demi ») pour un point de cours.
    // Rien sans code, rien pour un niveau que la carte ne connaît pas (le
    // brouillon d'un atelier).
    function noter(type, cle, extra) {
      if (!client.suiviActif()) return false;
      try {
        if (type === "cours") { client.noterUnCours(cle); return true; }
        const id = P.idDuNiveau(cle);
        if (!id) return false;
        if (type === "ouverture") client.noterUneOuverture(id);
        else if (type === "victoire") client.noterUneVictoire(id, extra || {});
        else if (type === "travail") client.noterUnTravail(id, extra || {});
        else if (type === "pouce") client.noterUnCoupDePouce(id);
        else return false;
        return true;
      } catch (_) {
        return false;
      }
    }

    const creerEl = (balise, classe, texte) => {
      const n = doc.createElement(balise);
      if (classe) n.className = classe;
      if (texte !== undefined) n.textContent = texte;
      return n;
    };
    const court = texte => String(texte || "").replace(/^Suivi par ton professeur/, "Suivi");

    function poserStyle() {
      if (!doc || typeof doc.getElementById !== "function" || doc.getElementById(ID_STYLE)) return;
      const style = doc.createElement("style");
      style.id = ID_STYLE;
      style.textContent = STYLE;
      (doc.head || doc.documentElement).appendChild(style);
    }

    // La classe se montre entière ou pas du tout : on la remet, on mesure, on l'ôte si ça dépasse.
    // Un prénom très long, seul, se resserre un peu (75 % au plus) avant d'être coupé par « … ».
    let guetteur = null;
    function ajusterClasse(ligne) {
      const texte = ligne && ligne.querySelector ? ligne.querySelector(".repere-texte") : null;
      if (!texte) return;
      const prenom = texte.querySelector(".repere-prenom");
      ligne.classList.remove("sans-classe");
      if (prenom) prenom.style.fontSize = "";
      if (texte.scrollWidth <= texte.clientWidth) return;
      ligne.classList.add("sans-classe");
      if (prenom && texte.scrollWidth > texte.clientWidth) {
        prenom.style.fontSize = Math.max(0.75, Math.floor(texte.clientWidth / texte.scrollWidth * 100 - 1) / 100) + "em";
      }
    }

    // ------------------------------------------------- la ligne de l'accueil
    // « ● Suivi · Léa · 405 · Se déconnecter » : les mêmes morceaux, les mêmes
    // classes et le même bouton que coffres-suivi.js (dessinerBloc). Un billet
    // refusé le dit, avec le seul geste utile : repasser par l'espace.
    function dessinerBloc(el) {
      if (!el || !doc) return;
      const e = client.etatRepere();
      el.replaceChildren();
      el.classList.toggle("detache", e.etat === "detache" || e.etat === "refuse" || e.etat === "ferme");
      el.classList.toggle("hors-ligne", e.etat === "hors-ligne" || e.etat === "erreur" || e.etat === "pas-garde");
      if (e.etat === "cache") { el.hidden = true; return; }
      el.hidden = false;
      const puce = creerEl("span", "puce");
      puce.setAttribute("aria-hidden", "true");
      const texte = creerEl("span", "repere-texte");
      if (e.etat === "ok" && (e.prenom || e.classe)) {
        // « Suivi · » et « · 405 » sont chacun d'un bloc : sur téléphone, le premier ne se voit
        // pas (le point suffit) et le second s'en va s'il ne tient pas EN ENTIER (Gwenael, 24/12/2026).
        const mot = creerEl("span", "repere-mot");
        mot.append(creerEl("span", "morceau", "Suivi"), doc.createTextNode(" · "));
        texte.append(mot);
        if (e.prenom) texte.append(creerEl("span", "morceau repere-prenom", e.prenom));
        if (e.classe) {
          const fin = creerEl("span", "repere-fin");
          if (e.prenom) fin.append(doc.createTextNode(" · "));
          fin.append(creerEl("span", "morceau repere-classe", e.classe));
          texte.append(fin);
        }
      } else {
        texte.textContent = court(e.texte);
      }
      el.append(puce, texte);
      if (e.etat === "refuse" || e.etat === "ferme") {
        const espace = creerEl("a", "", client.TEXTES.espace);
        espace.href = adresseEspace();
        espace.addEventListener("click", () => client.oublierEntree());
        const lien = creerEl("span", "repere-lien");
        lien.append(doc.createTextNode(" · "), espace);
        el.append(lien);
        return;
      }
      const sortie = creerEl("button", "sortie", client.TEXTES.sortie);
      sortie.type = "button";
      sortie.addEventListener("click", () => client.quitterSuivi());
      // Le « · » voyage avec le bouton : un point resté seul en fin de ligne se lit mal.
      const groupe = creerEl("span", "sortie-bloc");
      groupe.append(doc.createTextNode(" · "), sortie);
      el.append(groupe);
    }

    function adresseEspace() {
      return client.suiviActif() ? ADRESSE_RETOUR : ADRESSE_ESPACE;
    }

    // L'accueil : la ligne (#suivi-repere) et la flèche (#lien-retour) entrent
    // DANS la pastille des compteurs (#hometot), la ligne sous les compteurs,
    // la flèche à gauche de la pastille. renderHome() réécrit les compteurs
    // (innerHTML) : il rappelle majAccueil(), qui y remet les MÊMES éléments.
    // Les deux éléments sont retenus ici à la première rencontre : une fois
    // dans la pastille, un innerHTML de renderHome les détache du document.
    let ligneAccueil = null;
    let flecheAccueil = null;
    function majAccueil() {
      if (!doc || typeof doc.getElementById !== "function") return;
      const pastille = doc.getElementById("hometot");
      const ligne = ligneAccueil = ligneAccueil || doc.getElementById("suivi-repere");
      const fleche = flecheAccueil = flecheAccueil || doc.getElementById("lien-retour");
      const montrer = eleve();
      if (fleche) {
        fleche.hidden = !montrer;
        fleche.setAttribute("href", adresseEspace());
        if (!fleche.dataset || !fleche.dataset.suiviOublie) {
          if (fleche.dataset) fleche.dataset.suiviOublie = "1";
          fleche.addEventListener("click", () => client.oublierEntree());
        }
        if (pastille && montrer && fleche.parentNode !== pastille) pastille.insertBefore(fleche, pastille.firstChild);
      }
      if (ligne) {
        dessinerBloc(ligne);
        if (pastille && !ligne.hidden && ligne.parentNode !== pastille) pastille.appendChild(ligne);
        ajusterClasse(ligne);
        // l'accueil se redessine souvent caché : on remesure quand la bulle paraît ou change de largeur
        if (pastille && !guetteur && typeof ResizeObserver === "function") {
          guetteur = new ResizeObserver(() => ajusterClasse(ligneAccueil));
          guetteur.observe(pastille);
        }
      }
    }

    // --------------------------------------- le point vert de l'écran de jeu
    // Un simple point devant « Le lagon · niveau 11 » (Gwenael, 24/12/2026 : la
    // pastille « ● Bou… » était coupée, « comme ça, il sert à rien »). On le
    // touche : le prénom entier et la classe, dans une bulle. Si l'envoi ne
    // marche plus, une phrase courte prend la place du sous-titre. Rien tant
    // que personne n'est suivi. Ni la barre ni le plateau ne changent de taille.
    const ALERTES = {
      "hors-ligne": ["Pas envoyé", ", gardé ici"],
      "pas-garde": ["Pas gardé", ", ne ferme pas"],
      erreur: ["Envoi raté"],
      detache: ["Code refusé"]
    };
    let bulle = null;

    function fermerBulle() {
      if (!bulle) return;
      bulle.el.remove();
      bulle.bouton.setAttribute("aria-expanded", "false");
      doc.removeEventListener("pointerdown", bulle.dehors, true);
      doc.removeEventListener("keydown", bulle.echap, true);
      bulle = null;
    }

    function ouvrirBulle(bouton, barre) {
      const e = client.etatRepere();
      const phrase = e.etat === "ok" ? "ton travail s’enregistre" : e.texte.replace(client.TEXTES.suivi + " · ", "");
      const el = creerEl("div", "suivi-bulle", [e.prenom, e.classe, phrase].filter(Boolean).join(" · "));
      el.setAttribute("role", "status");
      barre.append(el);
      const ancre = bouton.parentNode;
      el.style.top = ancre.offsetTop + ancre.offsetHeight + 6 + "px";
      el.style.left = Math.max(0, Math.min(ancre.offsetLeft - 4, barre.clientWidth - el.offsetWidth)) + "px";
      bouton.setAttribute("aria-expanded", "true");
      bulle = {el, bouton,
        dehors: ev => { if (!bouton.contains(ev.target)) fermerBulle(); },
        echap: ev => { if (ev.key === "Escape") fermerBulle(); }};
      doc.addEventListener("pointerdown", bulle.dehors, true);
      doc.addEventListener("keydown", bulle.echap, true);
    }

    function majPastille() {
      if (!doc || typeof doc.getElementById !== "function") return;
      const barre = doc.getElementById("topbar");
      const nom = doc.getElementById("pname");
      if (!barre || !nom) return;
      let el = barre.querySelector(".suivi-pastille");
      const e = client.etatRepere();
      if (e.etat === "cache" || e.etat === "refuse") {
        fermerBulle();
        // le titre sort de son enveloppe : la barre redevient celle du visiteur
        if (el) el.parentNode.replaceWith(nom);
        return;
      }
      if (!el) {
        // openLevel réécrit #pname : le point vit À CÔTÉ de lui, dans une
        // enveloppe commune, et se pose par-dessus son sous-titre (soley.css).
        el = creerEl("button", "suivi-pastille");
        el.type = "button";
        el.setAttribute("aria-expanded", "false");
        el.addEventListener("click", () => { if (bulle) fermerBulle(); else ouvrirBulle(el, barre); });
        const enveloppe = creerEl("div", "suivi-titre");
        nom.before(enveloppe);
        enveloppe.append(nom, el);
      }
      const signature = [e.etat, e.texte, e.prenom].join("|");
      if (el.dataset.signature === signature) return;
      el.dataset.signature = signature;
      fermerBulle();
      const alerte = ALERTES[e.etat];
      el.className = "suivi-pastille" + (e.etat === "detache" ? " detache" : alerte ? " hors-ligne" : "");
      el.parentNode.className = "suivi-titre" + (alerte ? " alerte" : "");
      el.setAttribute("title", e.texte);
      el.setAttribute("aria-label", e.texte);
      el.replaceChildren();
      const puce = creerEl("i");
      puce.setAttribute("aria-hidden", "true");
      el.append(puce);
      if (alerte) {
        const mot = creerEl("span", "mot");
        mot.append(creerEl("span", "base", alerte[0]));
        if (alerte[1]) mot.append(creerEl("span", "suite", alerte[1]));
        el.append(mot);
      }
    }

    // <html class="suivi-eleve"> : pas de pied, pas de bouton « Je suis
    // élève », la flèche (soley.css). Posé dès le <head> par soley/js/entree.js,
    // confirmé ici.
    function marquerPage() {
      const racineDoc = doc && doc.documentElement;
      if (!racineDoc || !racineDoc.classList) return;
      racineDoc.classList.toggle("suivi-eleve", eleve());
    }

    // ------------------------------------------------- les cartes qui bloquent
    // Étape 3 : Solèy FERMÉ — le serveur refuse Solèy à cet élève maintenant
    // (le réglage d'ouverture de sa classe : « après une séance de Défi
    // calcul », ou fermé à la main). Relecture Codex n°2 (C1, 18/12/2026) :
    // de même une ENTRÉE REFUSÉE (billet vide ou expiré, rechargement avant
    // l'échange, serveur muet pendant l'échange) et un code DÉTACHÉ (le
    // serveur ne le connaît plus) — avant, l'élève jouait quand même, et rien
    // n'était gardé. Une carte par-dessus le jeu, qui ne se ferme pas : ce qui
    // se passe, et le seul geste utile, revenir à Mon espace (la marque
    // d'entrée part avec ce geste, client.oublierEntree). Solèy fermé : rien
    // n'est perdu, le travail reste rangé ici et partira à la prochaine
    // ouverture — sauf si l'appareil a refusé de le ranger : la carte le dit
    // (C5), et le client retente.
    const CARTES = {
      expire: ["Ce lien a expiré.", "Repasse par ton espace pour rouvrir Solèy."],
      injoignable: ["Le serveur ne répond pas.", "Repasse par ton espace dans un instant pour rouvrir Solèy."],
      detache: ["Ton code ne marche plus.", "Demande le nouveau à ton professeur, puis repasse par ton espace."]
    };
    const PERTE = "Attention\u00a0: ton dernier travail n’a pas pu être enregistré sur cet appareil. Garde la page ouverte un instant, il va être réessayé.";
    const PAS_RANGEE = "Ta réponse n’a pas pu être enregistrée sur cet appareil. Garde la page ouverte, puis réessaie.";
    // Relecture Codex n°4 (R6, 19/12/2026) : l'élève n'est JAMAIS bloqué par
    // un appareil qui refuse d'écrire. Au deuxième essai raté, ou 30 s après
    // le premier, « Jouer sans importer » ferme la question sans rien ranger
    // ni importer : elle reviendra à une prochaine ouverture (sauf si un
    // « Non » qui attendait finit par être rangé).
    const PASSER = "Jouer sans importer";
    const PASSER_APRES_MS = 30000;

    // Ce qui bloque le jeu, ou null : "ferme", "expire", "injoignable", "detache".
    function bloque() {
      if (!client.suiviActif()) {
        const refus = client.entreeRefusee;
        if (!refus) return null;
        return refus === "ferme" || client.fermeture ? "ferme" : refus;
      }
      if (client.sync.detache) return "detache";
      if (client.fermeture) return "ferme";
      return null;
    }

    let carteFerme = null;
    let morceauxCarte = null;
    function dessinerFerme() {
      if (!doc || !doc.body || typeof doc.createElement !== "function") return;
      const motif = bloque();
      if (!motif) {
        if (carteFerme) { carteFerme.remove(); carteFerme = null; morceauxCarte = null; }
        return;
      }
      if (!carteFerme) {
        carteFerme = creerEl("div");
        carteFerme.id = ID_FERME;
        carteFerme.setAttribute("role", "alertdialog");
        carteFerme.setAttribute("aria-modal", "true");
        carteFerme.setAttribute("aria-labelledby", "suivi-ferme-titre");
        carteFerme.setAttribute("aria-describedby", "suivi-ferme-texte");
        const carte = creerEl("div", "carte");
        const soleil = creerEl("p", "soleil", "\u2600");
        soleil.setAttribute("aria-hidden", "true");
        const titre = creerEl("p", "titre");
        titre.id = "suivi-ferme-titre";
        const texte = creerEl("p", "question");
        texte.id = "suivi-ferme-texte";
        const perte = creerEl("p", "perte");
        perte.id = "suivi-ferme-perte";
        perte.setAttribute("role", "alert");
        perte.hidden = true;
        const retour = creerEl("a", "oui", "\u2190 " + client.TEXTES.espace);
        retour.id = "suivi-ferme-espace";
        retour.addEventListener("click", () => client.oublierEntree());
        carte.append(soleil, titre, texte, perte, retour);
        carteFerme.append(carte);
        doc.body.appendChild(carteFerme);
        morceauxCarte = {titre, texte, perte, retour, aFocaliser: true};
      }
      carteFerme.setAttribute("data-motif", motif);
      if (motif === "ferme") {
        const phrase = client.fermeture || client.TEXTES.ferme + ".";
        morceauxCarte.titre.textContent = client.TEXTES.ferme + ".";
        // La phrase du serveur, sauf quand elle redit le titre.
        const redit = phrase.replace(/\.$/, "") === client.TEXTES.ferme;
        morceauxCarte.texte.textContent = redit ? "Ton professeur l’ouvrira quand ce sera le moment." : phrase;
      } else {
        morceauxCarte.titre.textContent = CARTES[motif][0];
        morceauxCarte.texte.textContent = CARTES[motif][1];
      }
      // C5 : le travail n'a pas pu être rangé sur l'appareil et le serveur ne
      // l'a pas — dit DANS la carte, qui couvre le repère.
      const perdu = client.suiviActif() && client.ecritureRatee && client.sync.dirty;
      morceauxCarte.perte.hidden = !perdu;
      morceauxCarte.perte.textContent = perdu ? PERTE : "";
      morceauxCarte.retour.setAttribute("href", adresseEspace());
      // Relecture Codex n°3 (A15) : le focus va au lien une fois la carte
      // ENTIÈRE (son adresse posée), et le jeu derrière devient inerte.
      if (morceauxCarte.aFocaliser) {
        morceauxCarte.aFocaliser = false;
        try { morceauxCarte.retour.focus({preventScroll: true}); } catch (_) {}
      }
      // Rien ne s'ouvre derrière une carte qui bloque (un lien direct attendu).
      apresEntreeAttente = [];
      if (question) { question.racine.remove(); question = null; }
      finAttente();
    }

    // Relecture Codex n°3 (A15, C1) : derrière une carte qui bloque, TOUT le
    // jeu est inerte (`inert`, et caché aux lecteurs d'écran) : ni le doigt,
    // ni le clavier (Tab) n'y atteignent une commande — aria-modal ne suffit
    // pas. Pendant « Chargement… », les écrans du jeu (la carte des mondes,
    // la liste des niveaux, le plateau) le sont aussi. Seuls les éléments
    // marqués ici sont rendus ensuite (un `inert` posé par le jeu reste).
    const MARQUE_INERTE = "data-suivi-inerte";
    const ECRANS_DU_JEU = ["wlist", "lvscreen", "play"];
    let inertes = [];
    function majInertes() {
      if (!doc || !doc.body) return;
      let voulus = [];
      if (carteFerme) {
        const enfants = doc.body.children ? Array.prototype.slice.call(doc.body.children) : [];
        voulus = enfants.filter(n => n && n !== carteFerme && n.id !== ID_GARDE && typeof n.setAttribute === "function");
      } else if (enAttente() && typeof doc.getElementById === "function") {
        voulus = ECRANS_DU_JEU.map(id => doc.getElementById(id)).filter(Boolean);
      }
      inertes.filter(n => voulus.indexOf(n) < 0).forEach(n => {
        if (typeof n.removeAttribute === "function") {
          n.removeAttribute("inert");
          n.removeAttribute("aria-hidden");
          n.removeAttribute(MARQUE_INERTE);
        }
      });
      inertes = inertes.filter(n => voulus.indexOf(n) >= 0);
      voulus.forEach(n => {
        if (inertes.indexOf(n) >= 0) return;
        // Déjà inerte par le jeu lui-même : on n'y touche pas.
        if (typeof n.hasAttribute === "function" && n.hasAttribute("inert") && !n.hasAttribute(MARQUE_INERTE)) return;
        n.setAttribute("inert", "");
        n.setAttribute("aria-hidden", "true");
        n.setAttribute(MARQUE_INERTE, "");
        inertes.push(n);
      });
    }
    function enAttente() {
      const racineDoc = doc && doc.documentElement;
      return Boolean(racineDoc && racineDoc.classList && racineDoc.classList.contains("suivi-attente"));
    }

    // Relecture Codex n°3 (A15) : les commandes d'ouverture du jeu
    // (openWorld, openLevel, un lien direct) ne font rien tant qu'une carte
    // bloque ou que la page attend l'élève (« Chargement… »).
    function jeuBloque() {
      return Boolean(carteFerme) || enAttente();
    }

    function majTout() {
      marquerPage();
      majAccueil();
      majPastille();
      dessinerFerme();
      majInertes();
      fermerQuestionSiRepondue();
      essayerImport();
      essayerApresEntree();
      try { surRepere(); } catch (_) {}
    }

    // ------------------------------------------------------------- la garde
    // Les mots et le geste de Défi tables (repris de coffres-suivi.js) :
    // retaper son code, ou « Non » qui rend l'onglet au camarade suivant.
    function nettoyerCodeSaisi(brut) {
      let propre = "";
      const base = P.normaliserCode(brut);
      for (let i = 0; i < base.length; i += 1) {
        if (P.codeValide(base[i].repeat(P.LONGUEUR_CODE))) propre += base[i];
      }
      return propre;
    }

    let garde = null;
    function construireGarde() {
      poserStyle();
      const el = (balise, attributs, texte) => {
        const n = doc.createElement(balise);
        Object.keys(attributs || {}).forEach(nom => n.setAttribute(nom, attributs[nom]));
        if (texte !== undefined) n.textContent = texte;
        return n;
      };
      const racineGarde = el("div", {id: ID_GARDE, class: "suivi-garde", role: "dialog", "aria-modal": "true",
        "aria-labelledby": "suivi-garde-titre", "data-suivi-garde": ""});
      racineGarde.hidden = true;
      const carte = el("div", {class: "suivi-garde-carte cec-garde"});
      const titre = el("p", {id: "suivi-garde-titre", class: "cec-garde-titre"}, "C’est toujours toi\u00a0?");
      const ligne = el("div", {class: "cec-garde-ligne"});
      const erreur = el("p", {id: "suivi-garde-erreur", class: "cec-garde-erreur", role: "alert"});
      erreur.hidden = true;
      const consigne = el("p", {class: "cec-garde-consigne"}, "Retape ton code pour continuer.");
      ligne.append(erreur, consigne);
      const form = el("form", {id: "suivi-garde-form", class: "cec-garde-cadre", autocomplete: "off"});
      const label = el("label", {class: "cec-garde-lecteur", for: "suivi-garde-code"}, "Ton code, 6 caractères");
      const champ = el("input", {id: "suivi-garde-code", class: "suivi-garde-code", type: "text", inputmode: "latin",
        autocapitalize: "characters", autocomplete: "off", autocorrect: "off", spellcheck: "false", maxlength: "6", size: "6",
        "aria-describedby": "suivi-garde-erreur"});
      const oui = el("button", {id: "suivi-garde-oui", class: "cec-garde-entrer", type: "button"}, "Entrer");
      const non = el("button", {id: "suivi-garde-non", class: "cec-garde-non", type: "button"}, "Non, ce n’est pas moi");
      form.append(label, champ, oui);
      carte.append(titre, ligne, form, non);
      racineGarde.append(carte);
      doc.body.appendChild(racineGarde);
      const valider = () => client.repondreGarde(true, champ.value || "");
      // Le code en six cases : le module commun (chargé par la page avant ce
      // fichier) pose les cases autour du champ et tient la saisie.
      const outilCases = racine.MathsGoCodeEnCases;
      const cases = outilCases && typeof outilCases.monter === "function"
        ? outilCases.monter(champ, {nettoyer: nettoyerCodeSaisi}) : null;
      if (cases && champ.parentNode && champ.parentNode.classList) champ.parentNode.classList.add("suivi-garde-cases");
      if (!cases) champ.addEventListener("input", () => {
        const propre = nettoyerCodeSaisi(champ.value || "");
        if (champ.value !== propre) champ.value = propre;
      });
      form.addEventListener("submit", evenement => {
        if (evenement && typeof evenement.preventDefault === "function") evenement.preventDefault();
        valider();
      });
      oui.addEventListener("click", valider);
      non.addEventListener("click", () => client.repondreGarde(false));
      return {racine: racineGarde, titre, erreur, champ, cases, oui, non, form};
    }

    function dessinerGarde() {
      if (!doc || typeof doc.createElement !== "function") return;
      if (!client.gardeVisible) {
        if (garde) {
          garde.racine.hidden = true;
          if (garde.cases) garde.cases.vider();
          else garde.champ.value = "";
        }
        return;
      }
      if (!garde) garde = construireGarde();
      garde.racine.hidden = false;
      const prenom = client.prenomAffiche();
      garde.titre.textContent = prenom ? "C’est toujours toi, " + prenom + "\u00a0?" : "C’est toujours toi\u00a0?";
      garde.erreur.textContent = client.gardeErreur;
      garde.erreur.hidden = !client.gardeErreur;
      if (typeof garde.champ.focus === "function") {
        try { garde.champ.focus({preventScroll: true}); } catch (_) {}
      }
    }

    // ------------------------------------------------- la question de l'import
    // La progression faite SANS code sur cet appareil (« soley-save-v5 ») n'est
    // jamais reprise d'office : sur une tablette partagée, ce serait celle d'un
    // autre élève. Une seule fois par code et par appareil, si le serveur n'a
    // rien pour cet élève et que l'appareil a des niveaux réussis, le jeu
    // demande. « Oui » : ils entrent dans la case de l'élève (fusion, datés
    // d'aujourd'hui) et partent au serveur. « Non » : rien. Dans les deux cas,
    // la question n'est plus posée. La sauvegarde de l'appareil n'est jamais
    // modifiée.
    // Relue comme le jeu la relit (relecture Codex n°1, point 14) : un compte
    // écrit en texte (« 1 ») compte, un cours « false » n'est pas vu, un score
    // sans réussite ne compte pas, un ancien nom retrouve son niveau — sur une
    // COPIE : la sauvegarde de l'appareil n'est jamais modifiée.
    function sauvegardeAppareil() {
      try {
        const st = stockageLocal();
        const brut = st ? st.getItem(CLE_SAUVEGARDE_JEU) : null;
        const lu = brut ? JSON.parse(brut) : null;
        if (!lu || typeof lu !== "object" || Array.isArray(lu)) return null;
        return nettoyer ? nettoyer(lu) : lu;
      } catch (_) {
        return null;
      }
    }

    // Le nombre de niveaux réussis de l'appareil que la carte connaît.
    function reussisAppareil(save) {
      if (!save) return 0;
      try {
        const p = P.depuisSauvegarde(save, P.jourLocal(horloge.now()));
        return Object.keys(p.n).filter(id => p.n[id].r).length;
      } catch (_) {
        return 0;
      }
    }

    let question = null;
    let traitement = false;
    function poserQuestion(nombre, save) {
      if (!doc || !doc.body || question) return null;
      const racineQ = creerEl("div");
      racineQ.id = ID_IMPORT;
      racineQ.setAttribute("role", "dialog");
      racineQ.setAttribute("aria-modal", "true");
      racineQ.setAttribute("aria-labelledby", "suivi-import-texte");
      const carte = creerEl("div", "carte");
      const texte = creerEl("p", "question");
      texte.id = "suivi-import-texte";
      texte.append(doc.createTextNode("Ce téléphone a déjà "), creerEl("b", "", nombre + (nombre > 1 ? " niveaux réussis" : " niveau réussi")),
        doc.createTextNode(". Sont-ils à toi\u00a0?"));
      const boutons = creerEl("div", "boutons");
      const oui = creerEl("button", "oui", "Oui, ce sont les miens");
      oui.type = "button";
      oui.id = "suivi-import-oui";
      const non = creerEl("button", "non", "Non");
      non.type = "button";
      non.id = "suivi-import-non";
      boutons.append(oui, non);
      // Relecture Codex n°3 (A17) : la réponse qui n'a pas pu être rangée sur
      // l'appareil le dit, et la question reste ouverte.
      const erreur = creerEl("p", "erreur");
      erreur.id = "suivi-import-erreur";
      erreur.setAttribute("role", "alert");
      erreur.hidden = true;
      carte.append(texte, erreur, boutons);
      racineQ.append(carte);
      doc.body.appendChild(racineQ);
      // Fermée, la question rend la main : le lien direct attendu s'ouvre
      // APRÈS elle, sur la sauvegarde relue (relecture Codex n°2, C4).
      let echecs = 0;
      let minuteriePasser = null;
      // Le bouton n'existe qu'au moment où il sert (la question ordinaire
      // garde ses deux réponses).
      const montrerPasser = () => {
        if (!question || question.racine !== racineQ || question.passer) return;
        const passer = creerEl("button", "non", PASSER);
        passer.type = "button";
        passer.id = "suivi-import-passer";
        passer.addEventListener("click", () => fermer());
        boutons.append(passer);
        question.passer = passer;
      };
      const pasRangee = () => {
        erreur.hidden = false;
        erreur.textContent = PAS_RANGEE;
        echecs += 1;
        if (echecs >= 2) montrerPasser();
        else if (minuteriePasser === null) {
          try { minuteriePasser = fenetre.setTimeout(montrerPasser, PASSER_APRES_MS); } catch (_) {}
        }
      };
      const fermer = () => {
        racineQ.remove();
        if (minuteriePasser !== null) { try { fenetre.clearTimeout(minuteriePasser); } catch (_) {} minuteriePasser = null; }
        if (question && question.racine === racineQ) question = null;
        essayerApresEntree();
      };
      // Relecture Codex n°4 (R7, 19/12/2026) : pendant le traitement de SA
      // réponse, la question ne se ferme pas d'elle-même (le repère redessiné
      // par l'écriture de la réponse ou par l'import libérait le lien direct
      // AVANT que le jeu ait relu sa sauvegarde : le cours `porte` revenait).
      // Le jeu relit d'abord (surParcours), puis fermer() ouvre le lien.
      const traiter = fn => {
        traitement = true;
        try { fn(); } finally { traitement = false; }
      };
      oui.addEventListener("click", () => traiter(() => {
        // Relecture Codex n°2 (C3) puis n°3 (A17) : une réponse déjà RANGÉE
        // (« Non » dans un autre onglet du même élève) fait foi — rien
        // n'est importé.
        if (client.questionRangee()) { fermer(); return; }
        if (!client.suiviActif()) { fermer(); return; }
        // Relecture Codex n°4 (R12) : la condition revérifiée au moment
        // d'accepter — une relecture a trouvé un parcours sur le serveur.
        if (!client.serveurVide) { fermer(); return; }
        // Relecture Codex n°4 (R6) : un « Non » qui attend d'être rangé (le
        // sien ou celui d'un autre onglet) l'emporte : on essaie de le
        // ranger, on n'importe rien.
        if (client.refusEnAttente) {
          if (client.refuserImport()) fermer();
          else pasRangee();
          return;
        }
        // La réponse d'abord : tant qu'elle ne peut pas être rangée, rien
        // n'est importé, ici ni ailleurs (l'autre onglet doit ranger la
        // sienne avant d'importer).
        if (!client.noterQuestionRepondue()) { client.oublierQuestionRepondue(); pasRangee(); return; }
        // L'import ensuite. Relecture Codex n°4 (R11) : il n'est acquis que
        // RANGÉ sur l'appareil ; sinon notre réponse est retirée (la question
        // reviendra), et un import qui attend la case la remettra lui-même.
        const range = client.importerSauvegarde(save);
        if (!range) client.retirerReponse();
        if (range || client.importEnAttente) {
          try { surParcours(); } catch (_) {}
        }
        fermer();
      }));
      non.addEventListener("click", () => traiter(() => {
        if (client.questionRangee() || client.refuserImport()) { fermer(); return; }
        // Pas rangée : la page la garde et la retente (avec l'état d'envoi),
        // les autres onglets le savent (R6) ; la question se fermera quand
        // elle sera rangée (fermerQuestionSiRepondue).
        pasRangee();
      }));
      question = {racine: racineQ, oui, non, erreur};
      try { oui.focus({preventScroll: true}); } catch (_) {}
      return question;
    }

    // Appelée quand le serveur a été lu : faut-il poser la question ?
    function peutEtreDemander(etat) {
      if (!etat || !etat.actif || !etat.serveurVide || !client.suiviActif()) return false;
      if (client.questionDejaRepondue() || client.gardeVisible || bloque()) return false;
      const save = sauvegardeAppareil();
      const nombre = reussisAppareil(save);
      if (!nombre) return false;
      return Boolean(poserQuestion(nombre, save));
    }

    // Relecture Codex n°2 (A13, A6) : la décision attend que TOUT soit
    // réuni — la lecture faite, l'identité lue (Solèy peut être fermé), la
    // garde passée, rien qui bloque —, puis se prend une seule fois par
    // lecture. Rappelée à chaque changement (garde, repère, identité).
    function decisionImportEnAttente() {
      if (importDecide || !etatLu) return false;
      // (Relecture Codex n°4, R12 : et toujours vide à la DERNIÈRE lecture.)
      if (!etatLu.actif || !etatLu.serveurVide || !client.serveurVide || !client.suiviActif()) return false;
      if (client.questionDejaRepondue() || bloque()) return false;
      return true;
    }
    function essayerImport() {
      if (!decisionImportEnAttente() || question) return;
      // Relecture Codex n°3 (A5) : l'inactivité RÉELLE (le dernier geste),
      // pas seulement la garde affichée — le contrôle périodique ne passe
      // qu'une fois par minute.
      if (client.verifierGarde() || client.gardeVisible || !client.identiteLue) return;
      importDecide = true;
      peutEtreDemander(etatLu);
    }

    // C3 : répondue dans un autre onglet — la question ouverte ici se ferme,
    // sans rien importer.
    function fermerQuestionSiRepondue() {
      // (Relecture Codex n°3, A17 : RANGÉE sur l'appareil, pas seulement
      // donnée dans cette page.) Relecture Codex n°4 : jamais pendant le
      // traitement de sa propre réponse (R7) ; retirée aussi quand une
      // relecture trouve un parcours sur le serveur (R12 : la condition
      // « le serveur n'a rien » n'est plus vraie).
      if (traitement) return;
      if (question && (client.questionRangee() || !client.serveurVide)) {
        question.racine.remove();
        question = null;
        essayerApresEntree();
      }
    }

    // --------------------------------------------------- le retour du cache
    // Retour par le bouton « précédent » (cache arrière-avant) : la page
    // revient telle qu'on l'avait laissée, client compris. Or, entre-temps,
    // « Se déconnecter » a pu vider l'onglet, ou un autre appareil a pu
    // avancer. Sous un code (avant ou maintenant), on recharge : tout repart
    // de l'onglet, de la case et du serveur, garde comprise. Posé dès la
    // CRÉATION (engine.js, avant ui.js et le client) : c'est le premier
    // écouteur « pageshow » de la page ; il arrête les autres.
    try {
      if (fenetre && typeof fenetre.addEventListener === "function") {
        fenetre.addEventListener("pageshow", evenement => {
          if (!evenement || !evenement.persisted) return;
          let codeOnglet = "";
          try { codeOnglet = P.chargerCode(fenetre.sessionStorage); } catch (_) { codeOnglet = ""; }
          if (!eleve() && !codeOnglet) return;
          if (typeof evenement.stopImmediatePropagation === "function") evenement.stopImmediatePropagation();
          // L'ancien client se tait AVANT le rechargement (relecture Codex n°1,
          // point 10) : la fermeture de cette page ne doit rien envoyer sous
          // l'ancien code, ni lire une réponse tardive.
          try { client.eteindre(); } catch (_) {}
          try { fenetre.location.reload(); } catch (_) {}
        });
      }
    } catch (_) {}

    // --------------------------------------------------------------- lancer
    function finAttente() {
      const racineDoc = doc && doc.documentElement;
      const attendait = enAttente();
      if (racineDoc && racineDoc.classList) racineDoc.classList.remove("suivi-attente");
      majInertes();
      // La carte des mondes n'est dessinée qu'ICI, une seule fois (23/12/2026).
      if (attendait) { try { surLibre(); } catch (_) {} }
    }

    // Le filet : jamais pendant l'échange du billet (point 6), ni pendant la
    // lecture du parcours ou de l'identité, la garde ou la question de
    // l'import (relecture Codex n°2, C2 : la carte libérée avant la réponse
    // laissait jouer sur une case que le serveur allait remplacer). Chaque
    // appel au serveur abandonne au bout de 8 s : hors ligne, la carte se
    // libère alors, et l'élève joue sur sa case.
    function filetAttente() {
      if (client.billetEnCours || client.lectureEnCours || client.identiteEnCours) {
        try { fenetre.setTimeout(filetAttente, ATTENTE_MAX_MS); } catch (_) {}
        return;
      }
      // La garde et la question attendent l'élève : leur réponse libère la
      // carte (essayerApresEntree), pas le filet.
      if (client.gardeVisible || question || decisionImportEnAttente()) return;
      finAttente();
    }

    // ------------------------------------------------- l'élève est-il connu ?
    // Relecture Codex n°2 (C2 bloquant, A6, C4 ; décision du chef de
    // chantier, 18/12/2026) : sous un code EXISTANT ou un billet, la carte des
    // mondes (html.suivi-attente, « Chargement… » discret, soley.css) et les
    // liens directs ?niveau=… / ?notion=… (ui.js) attendent que l'élève soit
    // CONNU : billet échangé, garde passée, première lecture du parcours ET de
    // l'identité faites (réponse, ou panne : hors ligne, on joue sur la case
    // de l'appareil, qui part au retour du réseau — une restauration par le
    // professeur faite entre-temps l'emporte : limite assumée, SOLEY.md §7),
    // question de l'import répondue si elle est posée. Jamais si l'entrée est refusée, le code détaché ou Solèy fermé
    // (la carte qui bloque). Le visiteur : tout de suite, rien n'attend.
    function eleveConnu() {
      if (!client.suiviActif() || client.eteint || bloque()) return false;
      if (!lectureFaite || !client.identiteLue) return false;
      // Relecture Codex n°3 (A5) : l'inactivité réelle, avant de libérer.
      if (client.verifierGarde() || client.gardeVisible) return false;
      return !question && !decisionImportEnAttente();
    }
    let apresEntreeAttente = [];
    function apresEntree(fn) {
      if (typeof fn !== "function") return;
      if (!eleve()) { fn(); return; }
      apresEntreeAttente.push(fn);
      essayerApresEntree();
    }
    function essayerApresEntree() {
      if (!eleveConnu()) return;
      finAttente();
      const attendus = apresEntreeAttente;
      apresEntreeAttente = [];
      attendus.forEach(fn => { try { fn(); } catch (_) {} });
    }

    let lance = false;
    function lancer() {
      if (lance) return null;
      lance = true;
      majTout();
      // Le visiteur : aucun écouteur, rien dans l'onglet ni sur l'appareil (un
      // élève n'entre que par un billet, qui recharge la page).
      if (!eleve()) { finAttente(); return Promise.resolve(false); }
      try { if (fenetre && typeof fenetre.setTimeout === "function") fenetre.setTimeout(filetAttente, ATTENTE_MAX_MS); } catch (_) {}
      // (Relecture Codex n°2, C2 : « prêt » ne libère plus la carte — la
      // garde le résout avant la lecture ; essayerApresEntree le fait quand
      // l'élève est connu, dessinerFerme quand une carte bloque.)
      return client.demarrer();
    }

    marquerPage();

    return {
      client,
      moteur: P,
      ADRESSE_ESPACE,
      adresseEspace,
      attente,
      eleve,
      actif: () => client.suiviActif(),
      etat: () => client.etatRepere(),
      sauvegarde,
      noter,
      lancer,
      apresEntree,
      majAccueil,
      majPastille,
      dessinerBloc,
      peutEtreDemander,
      elementsGarde: () => garde,
      elementsQuestion: () => question,
      elementsFerme: () => carteFerme,
      morceauxFerme: () => morceauxCarte,
      bloque,
      eleveConnu,
      jeuBloque,
      quitter: () => client.quitterSuivi()
    };
  }

  return Object.freeze({ADRESSE_ESPACE, creer});
});
