// Défi conversions — « Projeter une série » (24/12/2026, maquette acceptée par
// Gwenaël le jour même). Mode professeur seulement (`?prof=1`).
//
// Le professeur coche des étoiles, choisit 5, 10 ou 20 questions, un temps et
// le moment de la réponse ; les questions défilent en grand au tableau, les
// élèves répondent sur l'ardoise ou le cahier. Repris de Défi calcul (PR 1562
// et 1592) : une étoile cochée par question, le minuteur, la pause, les
// touches, le corrigé, le plein écran. En plus : « Explication », la
// correction dessinée de l'appli à côté de la question. Rien n'est enregistré
// sur les élèves ; seuls les derniers réglages restent sur l'ordinateur.
//
// Deux parties : `tirer`, `pourArdoise`, `ligneCorrige`, `lireReglages` et
// `codesDemandes`, sans navigateur (tests/defi-conversions-projeter.test.mjs) ;
// `creer(outils)`, les écrans, avec les fonctions que la page lui prête
// (poserQuestion, remplirErreurZone… : la question et la correction sont
// celles de l'appli, jamais une copie).
(function initDefiConversionsProjeter(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.MathsGoDefiConversionsProjeter = api;
})(typeof window !== "undefined" ? window : null, function fabriquer(root) {
  "use strict";
  const LETTRES = ["A", "B", "C", "D", "E", "F"];
  const COMBIEN = [5, 10, 20];
  const SECONDES = [0, 20, 30, 45, 60, 90];
  const QUAND = ["chaque", "fin"];
  // « Relier » : trois objets et trois mesures à recopier, trop long sur une
  // ardoise. Toutes les étoiles qui en ont posent aussi d'autres questions.
  const ECARTEES = ["associer"];
  const CLE = "mathsgo-defi-conversions-projeter";
  const DEPART = {codes: [], combien: 10, secondes: 0, quand: "chaque"};

  const cleDe = q => q.cle || q.texte;

  // ------------------------------------------------------- sans navigateur
  // Une question par étoile, à tour de rôle, dans l'ordre reçu. Dans une
  // étoile, les « Je tente » de l'appli l'un après l'autre : toutes ses
  // sortes viennent. Jamais deux fois la même question ; une étoile à petit
  // répertoire (cinq repères) recommence quand elle a tout posé.
  function tirer(G, codes, combien, graine) {
    const files = codes.map((code, i) => ({code, tour: 0, graine: graine + i * 977, attente: [], prises: new Set(), derniere: ""}));
    const serie = [];
    if (!files.length) return serie;
    const suivante = f => {
      let sansNeuf = 0;
      while (sansNeuf < 400) {
        if (!f.attente.length) {
          f.attente = G.tente(f.code, {graine: f.graine + f.tour}).filter(q => !ECARTEES.includes(q.forme));
          f.tour += 1;
          if (!f.attente.length) { sansNeuf += 20; continue; }
        }
        const q = f.attente.shift();
        const cle = cleDe(q);
        if (!f.prises.has(cle)) { f.prises.add(cle); f.derniere = cle; return q; }
        sansNeuf += 1;
        // Tout est déjà venu : on recommence, sauf par la dernière posée.
        if (sansNeuf === 120) f.prises = new Set([f.derniere]);
      }
      return null;
    };
    for (let k = 0; serie.length < combien && k < combien * 4; k += 1) {
      const q = suivante(files[k % files.length]);
      if (q) serie.push(q);
    }
    return serie;
  }
  // Les lettres que l'élève doit avoir écrites (« B », « A C D », « C A B D »
  // dans l'ordre) ; "" quand il écrit un nombre.
  function lettres(q) {
    if (q.forme === "ranger") return q.ordre.map(k => LETTRES[k]);
    if (q.forme === "plusieurs") return q.bons.map(k => LETTRES[k]);
    return q.choix ? [LETTRES[q.bon]] : [];
  }
  // La question pour l'ardoise : des lettres à la place des gestes de l'écran.
  // Les textes ont la même place avant et après la réponse.
  function pourArdoise(q, montree) {
    const m = Object.assign({}, q.morceaux);
    // (Toujours « du plus petit au plus grand » dans l'appli : le signe est <.)
    if (q.forme === "ranger") m.consigne = montree ? lettres(q).join("  <  ") : "Écris les lettres dans l'ordre.";
    if (q.forme === "plusieurs") {
      m.phrase = String(m.phrase).replace(/^Coche tout ce qui/, "Trouve tout ce qui");
      m.consigne = "Il y en a plusieurs : écris leurs lettres.";
    }
    return Object.assign({}, q, {morceaux: m});
  }
  // Un nombre du moteur, écrit : « 12 500 », « −3 », « 0,0045 » (les
  // tranches de trois avant la virgule seulement).
  function nombre(v) {
    const [entier, reste] = String(v).replace("-", "−").split(",");
    return entier.replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f") + (reste === undefined ? "" : `,${reste}`);
  }
  // Une ligne du corrigé : les lettres, puis [avant, la réponse, après].
  function ligneCorrige(q) {
    const plat = t => String(t).replace(/\s/g, " ");
    // (Une espace qui ne se coupe pas devant « : », « ; » et « < ».)
    const r = String(q.resume).replace(/ ([;:<])/g, "\u00a0$1");
    const v = plat(q.reponseTexte);
    const k = q.forme === "ranger" ? -1 : plat(r).lastIndexOf(v);
    return {lettres: lettres(q).join(" "), morceaux: k < 0 ? [r, "", ""] : [r.slice(0, k), r.slice(k, k + v.length), r.slice(k + v.length)]};
  }
  // Des réglages lus (l'ordinateur, une adresse) : ce qui ne va pas est jeté.
  function lireReglages(brut, connus) {
    let lu = null;
    try { lu = typeof brut === "string" ? JSON.parse(brut) : brut; } catch (e) { lu = null; }
    if (!lu || typeof lu !== "object") lu = {};
    const bon = (liste, v, defaut) => (liste.includes(v) ? v : defaut);
    const voulus = new Set(Array.isArray(lu.codes) ? lu.codes : []);
    return {codes: connus.filter(c => voulus.has(c)), combien: bon(COMBIEN, lu.combien, DEPART.combien), secondes: bon(SECONDES, lu.secondes, DEPART.secondes), quand: bon(QUAND, lu.quand, DEPART.quand)};
  }
  // `?serie=C3,C7,D2` (le lien de Ma classe) : les étoiles déjà cochées. Un
  // code inconnu est ignoré ; aucun code connu : null.
  function codesDemandes(texte, connus) {
    const voulus = new Set(String(texte || "").slice(0, 600).split(","));
    const codes = connus.filter(c => voulus.has(c));
    return codes.length ? codes : null;
  }

  // ------------------------------------------------------------ les écrans
  function creer(O) {
    const document = root.document;
    const {el, T, G, CARTE, AIDES} = O;
    const CONNUS = CARTE.PALIERS.flatMap(p => CARTE.etoilesDuPalier(p.n).map(e => e.code)).filter(c => O.pretes.includes(c));
    const palierDe = code => CARTE.PALIERS.find(p => CARTE.etoilesDuPalier(p.n).some(e => e.code === code)).n;
    const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
    const question = t => String(t).replace(/ \?/g, "\u00a0?");
    const bouton = (mot, classe, action, id) => {
      const b = el("button", `pj-b${classe ? ` ${classe}` : ""}`, mot);
      b.type = "button";
      if (id) b.id = id;
      b.addEventListener("click", action);
      return b;
    };

    // --------------------------------------------------- 1. les réglages
    let r = null; // {codes, combien, secondes, quand}
    let palier = 1;
    function garder() {
      try { root.localStorage.setItem(CLE, JSON.stringify(r)); } catch (e) { /* rien à garder */ }
    }
    function ouvrir({codes = null, palierVu = null} = {}) {
      let garde = null;
      try { garde = root.localStorage.getItem(CLE); } catch (e) { garde = null; }
      r = lireReglages(garde, CONNUS);
      if (codes) r.codes = codes.filter(c => CONNUS.includes(c));
      palier = r.codes.length && (codes || !palierVu) ? palierDe(r.codes[0]) : palierVu || 1;
      reglages();
    }
    function basculer(codes) {
      const tous = codes.every(c => r.codes.includes(c));
      const voulus = new Set(tous ? r.codes.filter(c => !codes.includes(c)) : r.codes.concat(codes));
      r.codes = CONNUS.filter(c => voulus.has(c));
      reglages();
    }
    // « 4 cochées » sous une ceinture ; au téléphone, « 4 ✓ » (la feuille).
    function cochees(n) {
      const t = el("span", "pj-r-n", String(n));
      t.appendChild(el("i", "", T(n > 1 ? " cochées" : " cochée")));
      return t;
    }
    function reglages() {
      // Le même bouton garde le clavier, et la liste sa place, après un choix.
      const ici = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.pj : "";
      const ancien = document.querySelector(".pj-r-corps");
      const haut = ancien ? ancien.scrollTop : 0;
      const cadre = O.ecran();
      cadre.classList.add("pj-reglages");
      const reperer = (b, nom) => { b.type = "button"; b.dataset.pj = nom; return b; };
      const tete = el("div", "pj-r-tete");
      const retour = el("button", "rond");
      retour.type = "button";
      retour.setAttribute("aria-label", "Retour à la carte");
      retour.appendChild(O.fleche());
      retour.addEventListener("click", () => O.accueil(palier));
      tete.append(retour, el("h2", "", "Projeter une série"), el("span", "petit", T("Mode professeur · rien n'est enregistré")));

      const onglets = el("div", "ce-etages");
      onglets.setAttribute("role", "group");
      onglets.setAttribute("aria-label", "Les ceintures");
      CARTE.PALIERS.forEach(p => {
        const siens = CARTE.etoilesDuPalier(p.n).map(e => e.code).filter(c => CONNUS.includes(c));
        if (!siens.length) return;
        const n = siens.filter(c => r.codes.includes(c)).length;
        const b = reperer(el("button", `ce-onglet${p.n === palier ? " ici" : ""}`), `palier${p.n}`);
        b.setAttribute("aria-label", T(`Ceinture ${p.ceinture}, ${p.classes}${n ? ` : ${pluriel(n, "étoile")} ${n > 1 ? "cochées" : "cochée"}` : ""}`));
        if (p.n === palier) b.setAttribute("aria-current", "true");
        b.append(AIDES.ceinture(p.n, {etat: "gagnee", taille: 40, titre: ""}), el("span", "classe", O.classeCourte(p.n)), n ? cochees(n) : el("span", "", "\u00a0"));
        b.addEventListener("click", () => { palier = p.n; reglages(); });
        onglets.appendChild(b);
      });

      const corps = el("div", "pj-r-corps");
      const gauche = corps.appendChild(el("div", "pj-r-etoiles"));
      CARTE.lignesDuPalier(palier).forEach(l => {
        const etoiles = l.etoiles.filter(e => CONNUS.includes(e.code));
        if (!etoiles.length) return;
        const d = gauche.appendChild(el("div", "pj-r-ligne"));
        d.setAttribute("role", "group");
        d.setAttribute("aria-label", l.nom);
        const h = d.appendChild(el("h3", "", l.nom));
        if (etoiles.length > 1) {
          const codes = etoiles.map(e => e.code);
          const tout = reperer(el("button", "lien bleu", codes.every(c => r.codes.includes(c)) ? "décocher la ligne" : "toute la ligne"), `ligne${l.code}`);
          tout.addEventListener("click", () => basculer(codes));
          h.appendChild(tout);
        }
        const puces = d.appendChild(el("div", "pj-r-puces"));
        etoiles.forEach(e => {
          const oui = r.codes.includes(e.code);
          const b = reperer(el("button", oui ? "oui" : "", `${oui ? "✓ " : ""}${e.nomCourt || e.nom}`), e.code);
          b.dataset.code = e.code;
          b.setAttribute("aria-pressed", String(oui));
          b.addEventListener("click", () => basculer([e.code]));
          puces.appendChild(b);
        });
      });

      const droite = corps.appendChild(el("div", "pj-r-choix"));
      const rangee = (titre, cle, valeurs, mot) => {
        droite.appendChild(el("h3", "", question(titre)));
        const s = droite.appendChild(el("div", `pj-r-seg${cle === "secondes" ? " pj-r-temps" : ""}`));
        s.setAttribute("role", "group");
        s.setAttribute("aria-label", question(titre));
        valeurs.forEach(v => {
          const b = reperer(el("button", v === r[cle] ? "oui" : "", mot(v)), `${cle}${v}`);
          b.setAttribute("aria-pressed", String(v === r[cle]));
          b.addEventListener("click", () => { r[cle] = v; reglages(); });
          s.appendChild(b);
        });
      };
      rangee("Combien de questions ?", "combien", COMBIEN, String);
      rangee("Temps par question ?", "secondes", SECONDES, v => T(!v ? "Sans" : v < 60 ? `${v} s` : v === 60 ? "1 min" : "1 min 30"));
      rangee("La réponse ?", "quand", QUAND, v => (v === "fin" ? "À la fin" : "Après chacune"));
      const dit = droite.appendChild(el("p", "pj-r-dit"));
      const n = r.codes.length;
      if (!n) dit.textContent = "Coche au moins une étoile.";
      else {
        dit.append(document.createTextNode(T(`${pluriel(n, "étoile")} · `)));
        const vider = reperer(el("button", "lien bleu", "tout décocher"), "vider");
        vider.addEventListener("click", () => { r.codes = []; reglages(); });
        dit.appendChild(vider);
      }
      // (Plus d'étoiles que de questions : les dernières ne viendraient pas ; on le dit.)
      if (n > r.combien) droite.appendChild(el("p", "petit pj-r-trop", T(`Une étoile par question : ${pluriel(r.combien, "étoile")} sur ${n}, au hasard.`)));
      const lancer = reperer(el("button", "btn", "Projeter la série"), "lancer");
      lancer.id = "pj-lancer";
      lancer.disabled = !n;
      lancer.addEventListener("click", () => { garder(); projeter(); });
      droite.appendChild(lancer);
      const imprimer = droite.appendChild(el("p", "petit pj-r-imp", T("Sur papier : ")));
      const a = el("a", "lien bleu", T("le générateur de conversions"));
      a.href = "./conversions_exerciseur.html";
      imprimer.appendChild(a);
      O.ajouter(tete, onglets, corps);
      corps.scrollTop = haut;
      const garde = ici && cadre.querySelector(`[data-pj="${ici}"]`);
      if (garde) garde.focus({preventScroll: true});
    }

    // --------------------------------------------------- 2. le tableau
    let p = null; // {serie, index, fin, corrige, vues, montree, explication, reste, echeance, pause}
    let horloge = null;
    let dialogue = null;
    let plein = null;
    let pleinEcran = false;
    const graine = () => 1 + Math.floor(Math.random() * 99999);
    // (Plus d'étoiles que de questions : lesquelles viennent, au hasard, puis
    // remises dans l'ordre de la carte.)
    function nouvelleSerie() {
      let codes = r.codes.slice();
      if (codes.length > r.combien) {
        for (let i = codes.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [codes[i], codes[j]] = [codes[j], codes[i]]; }
        const pris = new Set(codes.slice(0, r.combien));
        codes = CONNUS.filter(c => pris.has(c));
      }
      return tirer(G, codes, r.combien, graine());
    }
    function preparer() {
      if (dialogue) return;
      dialogue = el("dialog", "pj-tableau");
      dialogue.id = "pj-tableau";
      dialogue.setAttribute("aria-label", "Série de questions, à projeter");
      dialogue.tabIndex = -1;
      plein = dialogue.appendChild(el("div", "pj-plein"));
      document.body.appendChild(dialogue);
      dialogue.addEventListener("close", finTableau);
      dialogue.addEventListener("keydown", touche);
      let l = 0;
      let h = 0;
      root.addEventListener("resize", () => {
        if (!p || (Math.abs(root.innerWidth - l) < 2 && Math.abs(root.innerHeight - h) < 2)) return;
        l = root.innerWidth;
        h = root.innerHeight;
        root.requestAnimationFrame(() => { if (p) dessiner(); });
      });
    }
    function projeter() {
      const serie = nouvelleSerie();
      if (!serie.length) return;
      preparer();
      p = {serie};
      if (!dialogue.open) dialogue.showModal();
      recommencer(serie);
      // Le plein écran se demande sur le bloc, pas sur la page (elle passait
      // par-dessus le tableau dans Safari) ni sur le <dialog> (la norme le
      // refuse) : relecture Codex de Défi calcul, 23/12.
      try {
        const demande = plein.requestFullscreen || plein.webkitRequestFullscreen;
        if (demande && !document.fullscreenElement && !document.webkitFullscreenElement) {
          pleinEcran = true;
          const promesse = demande.call(plein);
          if (promesse && promesse.catch) promesse.catch(() => { pleinEcran = false; });
        }
      } catch (e) { pleinEcran = false; }
    }
    function recommencer(serie) {
      p = {serie, index: 0, fin: false, corrige: false, vues: new Set(), montree: false, explication: false, reste: 0, echeance: 0, pause: false};
      aller(0);
    }
    function arreter() {
      if (horloge !== null) { root.clearInterval(horloge); horloge = null; }
    }
    function finTableau() {
      arreter();
      p = null;
      plein.textContent = "";
      if (!pleinEcran) return;
      pleinEcran = false;
      try {
        if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
        else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch (e) { /* déjà sorti */ }
    }
    // Aller à une question. Une réponse déjà montrée le reste ; après le
    // corrigé, on revoit sans minuteur.
    function aller(index) {
      arreter();
      p.explication = false;
      p.pause = false;
      if (index >= p.serie.length) { p.fin = true; p.corrige = true; p.index = p.serie.length - 1; dessiner(); return; }
      p.fin = false;
      p.index = Math.max(0, index);
      p.montree = p.corrige || p.vues.has(p.index);
      p.reste = r.secondes * 1000;
      p.echeance = Date.now() + p.reste;
      dessiner();
      if (minute()) horloge = root.setInterval(battre, 200);
    }
    const minute = () => Boolean(r.secondes && !p.montree && !p.fin);
    function repondre() {
      arreter();
      p.montree = true;
      p.vues.add(p.index);
      dessiner();
    }
    function tempsFini() {
      p.reste = 0;
      if (r.quand === "fin") aller(p.index + 1); else repondre();
    }
    function battre() {
      if (!p || p.pause || !minute()) return;
      p.reste = Math.max(0, p.echeance - Date.now());
      if (!p.reste) { tempsFini(); return; }
      ecrireTemps();
    }
    const secondesDites = () => T(pluriel(Math.ceil(p.reste / 1000), "seconde"));
    function ecrireTemps() {
      const barre = document.getElementById("pj-barre");
      const dit = document.getElementById("pj-dit");
      if (barre) barre.style.width = `${(100 * p.reste / (r.secondes * 1000)).toFixed(1)}%`;
      if (dit) dit.textContent = p.pause ? T(`En pause · ${secondesDites()}`) : secondesDites();
    }
    function pause() {
      if (!p || !minute()) return;
      if (p.pause) { p.pause = false; p.echeance = Date.now() + p.reste; }
      else { p.reste = Math.max(1, p.echeance - Date.now()); p.pause = true; }
      ecrireTemps();
      const b = document.getElementById("pj-pause");
      if (b) b.textContent = p.pause ? "Reprendre" : "Pause";
    }
    function expliquer() {
      if (!p || p.fin || !p.montree) return;
      p.explication = !p.explication;
      dessiner();
    }
    function avancer() {
      if (!p || p.fin) return;
      if (r.quand === "chaque" && !p.montree) repondre(); else aller(p.index + 1);
    }
    function reculer() {
      if (!p) return;
      if (p.fin) aller(p.serie.length - 1); else if (p.index) aller(p.index - 1);
    }
    function touche(ev) {
      if (!p || ev.altKey || ev.ctrlKey || ev.metaKey || ev.repeat) return;
      const surBouton = Boolean(ev.target && ev.target.closest && ev.target.closest("button"));
      const k = ev.key;
      let geste = null;
      if (k === "ArrowRight" || k === "PageDown" || (k === " " && !surBouton)) geste = avancer;
      else if (k === "ArrowLeft" || k === "PageUp") geste = reculer;
      else if (k === "p" || k === "P") geste = pause;
      else if (k === "e" || k === "E") geste = expliquer;
      if (!geste) return;
      ev.preventDefault();
      geste();
    }

    // La question de l'appli, puis ses réponses en cartes à lettres.
    function poser(bloc, brute, montree, colonnes) {
      const q = pourArdoise(brute, montree);
      const qEl = bloc.appendChild(el("div", "q pj-q"));
      O.poserQuestion(qEl, q).forEach((c, i) => {
        c.classList.remove("focus");
        c.removeAttribute("role");
        if (!montree) return;
        const v = Array.isArray(q.reponse) ? q.reponse[i] : q.reponse;
        c.textContent = nombre(v);
        c.classList.add("vert");
        O.dansLaCase(c);
      });
      if (q.forme === "ranger") qEl.classList.add("pj-ranger");
      if (montree && q.forme === "ranger") qEl.classList.add("pj-ordre");
      const cartes = q.choix || (q.forme === "ranger" ? q.mesures : q.forme === "plusieurs" ? q.cartes : null);
      if (!cartes) return;
      const objets = q.morceaux.sorte === "objets";
      // (« Quel assemblage ? » : les dessins s'appellent déjà A et B.)
      const deja = cartes[0] === "A" && cartes[1] === "B";
      const bonnes = lettres(q);
      const d = bloc.appendChild(el("div", `pj-choix${objets ? " objets" : ""}`));
      d.style.gridTemplateColumns = `repeat(${colonnes}, minmax(0, 1fr))`;
      cartes.forEach((t, k) => {
        const c = d.appendChild(el("div", montree ? (bonnes.includes(LETTRES[k]) ? "bon" : "eteint") : ""));
        c.appendChild(el("b", "", LETTRES[k]));
        if (objets) c.appendChild(AIDES.imageRepere(q.morceaux.reperes[k]));
        if (deja && k < 2) c.classList.add("seule");
        else c.appendChild(el("span", "", q.morceaux.sorte === "valeur" ? T(`${t} ${q.morceaux.apres}`) : t));
      });
    }
    function colonnesDe(q) {
      if (!q.choix) return q.forme === "ranger" || q.forme === "plusieurs" ? [2] : [1];
      if (q.morceaux.sorte === "objets") return [q.choix.length];
      return q.choix.length === 3 ? [3, 1] : [2, 1];
    }
    // Le bloc est écrit à sa taille d'appli, puis agrandi d'un seul tenant
    // (transform : tout ce qu'il contient, dessins compris, grandit pareil) ;
    // la largeur qui donne le plus gros gagne. `remplir` réécrit le bloc à
    // chaque largeur : l'appli coupe ses lignes d'après la place. La place se
    // choisit sur la question SANS sa réponse : rien ne bouge quand elle vient.
    function agrandir(scene, bloc, plafond, remplir, colonnes) {
      const large = scene.clientWidth - 8;
      const haut = scene.clientHeight - 8;
      const ecrire = (l, c, pourDeBon) => {
        bloc.style.transform = "translate(-50%, -50%)";
        bloc.style.width = `${l}rem`;
        if (remplir) { bloc.textContent = ""; remplir(bloc, c, pourDeBon); }
      };
      const deborde = () => {
        const b = bloc.getBoundingClientRect();
        return bloc.scrollWidth > bloc.clientWidth + 1
          || [...bloc.querySelectorAll(".pj-choix > div, .q > *")].some(n => n.scrollWidth > n.clientWidth + 2)
          || [...bloc.querySelectorAll(".l1 > *, .pb-fig > *, .horaire, .legende-a5")].some(n => { const a = n.getBoundingClientRect(); return a.left < b.left - 1 || a.right > b.right + 1; });
      };
      let mieux = null;
      colonnes.forEach(c => (remplir ? [14, 16, 18, 20, 22, 25, 28, 32, 37, 43] : [18, 21, 24, 28, 32]).forEach(l => {
        ecrire(l, c);
        const k = Math.min(large / bloc.offsetWidth, haut / bloc.offsetHeight, plafond);
        // (Une largeur où ça déborde ne sert que si aucune autre ne va.)
        const note = deborde() ? k / 100 : k;
        if (!mieux || note > mieux.note * 1.03) mieux = {note, k, l, c};
      }));
      ecrire(mieux.l, mieux.c, true);
      bloc.style.transform = `translate(-50%, -50%) scale(${mieux.k.toFixed(4)})`;
      return mieux.k;
    }
    function dessinerExplication(scene, q) {
      const bloc = scene.appendChild(el("div", "pj-bloc pj-exp"));
      const zone = bloc.appendChild(el("div", "zone ko panneau"));
      O.remplirErreurZone(zone, q, {animer: false, phrase: true});
      zone.className = "zone pj-zone";
      const etiquette = zone.querySelector(":scope > .etiq");
      if (etiquette) etiquette.remove();
      agrandir(scene, bloc, 2.6, null, [1]);
    }
    const tete = (gauche, titre) => {
      const haut = plein.appendChild(el("div", "pj-haut"));
      haut.append(el("span", "", gauche), el("b", "", titre), bouton("Quitter le tableau", "", () => dialogue.close(), "pj-quitter"));
    };
    function dessiner() {
      plein.textContent = "";
      if (p.fin) dessinerCorrige(); else dessinerQuestion();
      // (Le clavier reste au tableau : les flèches marchent toujours.)
      dialogue.focus({preventScroll: true});
    }
    function dessinerQuestion() {
      const q = p.serie[p.index];
      const dernier = p.index === p.serie.length - 1;
      tete(O.nomEtoile(q.etoile || q.code), T(`Question ${p.index + 1} sur ${p.serie.length}`));
      const scene = plein.appendChild(el("div", `pj-scene${p.explication ? " deux" : ""}`));
      if (r.secondes && !p.corrige) {
        const temps = plein.appendChild(el("div", "pj-temps"));
        const barre = temps.appendChild(el("i"));
        barre.id = "pj-barre";
        barre.style.width = p.montree ? "0" : `${(100 * p.reste / (r.secondes * 1000)).toFixed(1)}%`;
      }
      const bas = plein.appendChild(el("div", "pj-bas"));
      const gauche = bas.appendChild(el("div", "pj-gauche"));
      const dit = gauche.appendChild(el("span", "pj-dit", p.montree ? "La réponse" : !r.secondes ? "Sans minuteur" : p.pause ? T(`En pause · ${secondesDites()}`) : secondesDites()));
      dit.id = "pj-dit";
      const numeros = gauche.appendChild(el("div", "pj-numeros"));
      numeros.setAttribute("role", "group");
      numeros.setAttribute("aria-label", "Aller à une question");
      p.serie.forEach((_, i) => {
        const b = bouton(String(i + 1), i === p.index ? "ici" : "", () => aller(i));
        b.setAttribute("aria-label", T(`Question ${i + 1}`));
        if (i === p.index) b.setAttribute("aria-current", "true");
        numeros.appendChild(b);
      });
      const gestes = bas.appendChild(el("div", "pj-gestes"));
      if (p.index) gestes.appendChild(bouton("‹ Précédente", "", reculer, "pj-precedente"));
      if (minute()) gestes.appendChild(bouton(p.pause ? "Reprendre" : "Pause", "", pause, "pj-pause"));
      if (!p.montree && r.quand === "chaque") gestes.appendChild(bouton("Réponse", "", repondre, "pj-reponse"));
      if (p.montree) gestes.appendChild(bouton(p.explication ? "Cacher l'explication" : "Explication", "", expliquer, "pj-explication"));
      // (Après le corrigé, il reste à un geste, de n'importe quelle question.)
      if (p.corrige && !dernier) gestes.appendChild(bouton("Le corrigé", "", () => aller(p.serie.length), "pj-corrige-retour"));
      gestes.appendChild(bouton(dernier ? "Le corrigé ›" : "Suivante ›", "plein", () => aller(p.index + 1), "pj-suivante"));
      // Le pied est posé : la place de la question est la vraie.
      const place = p.explication ? scene.appendChild(el("div", "pj-moitie")) : scene;
      const moitie = p.explication ? scene.appendChild(el("div", "pj-moitie droite")) : null;
      agrandir(place, place.appendChild(el("div", "pj-bloc")), p.explication ? 3 : 4.2, (bloc, c, pourDeBon) => poser(bloc, q, p.montree && !!pourDeBon, c), colonnesDe(q));
      if (moitie) dessinerExplication(moitie, q);
    }
    function dessinerCorrige() {
      tete("", "Le corrigé");
      const liste = plein.appendChild(el("ol", "pj-corrige"));
      liste.id = "pj-corrige";
      liste.style.setProperty("--rangs", String(Math.ceil(p.serie.length / 2)));
      p.serie.forEach((q, i) => {
        const b = liste.appendChild(el("li")).appendChild(el("button"));
        b.type = "button";
        const ligne = ligneCorrige(q);
        const t = el("span", "t");
        if (ligne.lettres) t.append(el("b", "v", ligne.lettres), document.createTextNode(" · "));
        const [avant, vert, apres] = ligne.morceaux;
        t.append(el("span", "", avant), el("span", "v", vert), el("span", "", apres));
        b.append(el("span", "n", `${i + 1}.`), t);
        b.addEventListener("click", () => { aller(i); expliquer(); });
      });
      const bas = plein.appendChild(el("div", "pj-bas"));
      bas.appendChild(el("span", "pj-dit", T("Toucher une ligne : son explication")));
      const gestes = bas.appendChild(el("div", "pj-gestes"));
      gestes.append(bouton("‹ Revoir les questions", "", () => aller(0), "pj-revoir"),
        bouton("Une autre série, mêmes étoiles", "plein", () => { const s = nouvelleSerie(); if (s.length) recommencer(s); }, "pj-autre"));
      // Le plus gros texte qui tient entier (le pied est déjà posé).
      let taille = Math.min(root.innerWidth / 30, root.innerHeight / 17);
      for (; taille > 13; taille -= 1) {
        liste.style.fontSize = `${taille}px`;
        if (liste.scrollHeight <= liste.clientHeight + 1 && liste.scrollWidth <= liste.clientWidth + 1) break;
      }
    }
    return Object.freeze({ouvrir, codesDemandes: texte => codesDemandes(texte, CONNUS),
      // Pour la recette (tests/defi-conversions-projeter-ecrans.cjs) :
      // projeter des questions choisies.
      essai: (serie, reglage) => { r = lireReglages(reglage || {}, CONNUS); preparer(); p = {serie}; if (!dialogue.open) dialogue.showModal(); recommencer(serie); }});
  }

  return Object.freeze({creer, tirer, pourArdoise, ligneCorrige, nombre, lireReglages, codesDemandes, LETTRES, COMBIEN, SECONDES, QUAND, ECARTEES});
});
