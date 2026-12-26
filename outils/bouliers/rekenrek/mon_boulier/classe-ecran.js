/*
 * Mon boulier en classe — les écrans à projeter. Deux façons de travailler avec toute la classe : le nombre du jour
 * (une fiche de quatre cases) et des questions pour l'ardoise. Ni code, ni score, ni réponse à toucher : le professeur montre.
 * Tout est en rem ; 1 rem = un centième et demi environ de la largeur du tableau, pour rester lisible du fond de la classe.
 */
(function () {
  "use strict";

  const M = window.MonBoulier;
  const C = window.MonBoulierClasse;
  const P = window.MonBoulierPapier;
  const HISTOIRES = window.MonBoulierHistoires.fr;
  const { de: unDe, main: uneMain } = window.MonBoulierMains;
  const racine = document.getElementById("appli");
  const mot = (n) => M.enLettres(n, "fr");
  const CLE = "mathsgo-boulier-classe";
  const NOMS = ["Grande section", "CP", "CE1 et plus"];
  const MENUS = { compte: "Je compte", ecrit: "Je lis et j’écris", compare: "Je compare", cherche: "Je cherche", calcule: "Je calcule" };
  const { CANARD, CUILLERE, MARE } = window.MonBoulierDessins;

  const etat = {
    ecran: "accueil", classe: 1, palier: 20, bleu: false,
    fiche: 0, voulues: [], nombre: 14, cases: [], ici: null, choix: null,
    id: "ajouter", facon: "tout", combien: 5, fin: false, tout: false, // « tout » : des questions de toutes les activités
    questions: [], q: 0, phase: "poser", // « poser », puis « corriger » quand tout se corrige à la fin
    crayon: false,
    // Imprimer : la fiche du jour, des exercices ou une évaluation. Le tirage reste le même tant qu'on n'en demande pas un autre.
    genre: "jour", fichesVoulues: "une", numero: "vide", parPage: 1, evaluation: null, deuxVersions: true, corrige: true, tirage: null, liste: false,
    melange: false, exercices: [],
  };
  try {
    const garde = JSON.parse(localStorage.getItem(CLE));
    if (garde && M.CLASSES[garde.classe]?.paliers.includes(garde.palier)) Object.assign(etat, { classe: garde.classe, palier: garde.palier, bleu: garde.bleu === true, combien: garde.combien === 10 ? 10 : 5, fin: garde.fin === true });
  } catch { /* rien de gardé */ }
  const garder = () => { try { const { classe, palier, bleu, combien, fin } = etat; localStorage.setItem(CLE, JSON.stringify({ classe, palier, bleu, combien, fin })); } catch { /* navigation privée */ } };

  const trait = (d, epaisseur = 2.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${epaisseur}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const MAISON = trait('<path d="M3.500 11.500L12 4l8.500 7.500M6 10v10h12V10M10 20v-5h4v5"/>');
  const RETOUR = trait('<path d="M15 5l-7 7 7 7"/>', 3);
  const SUITE = trait('<path d="M9 5l7 7-7 7"/>', 3.4);
  const CRAYON = trait('<path d="M4 20l1-5L16 4l4 4L9 19z"/>');
  const GOMME = trait('<path d="M8 20h12M4 14l9-9 7 7-8 8H9z"/>');
  const PLEIN = trait('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>');
  const IMPRIMANTE = trait('<path d="M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z"/>');
  const DES = trait('<path d="M4 4h16v16H4z"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" stroke-width="3.600"/>');
  const HAUT_PARLEUR = trait('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', 2.2);

  // ---- Le boulier ----
  // Chaque boulier garde ce qui est affiché : redessiné, il repart de là et ses billes glissent.
  const bouliers = {};
  const estRouge = (r, i) => (r < 5 ? i < 5 : i >= 5);
  // « bille » : son diamètre, en rem. Les billes se touchent ; le vide fait la moitié d'une rangée.
  function boulier(id, rangees, bille, { touche = false, store = false } = {}) {
    const serre = rangees.length > 4;
    const b = (bouliers[id] = { avant: bouliers[id]?.rangees.length === rangees.length ? bouliers[id].rangees : rangees, rangees: [...rangees], bille, large: bille * (serre ? 14.5 : 15.5), pas: bille * (serre ? 1.1 : 1.35), store });
    const billes = rangees.map((_, r) => `<div class="tige" style="top:${(r + 0.5) * b.pas}rem;height:${bille * 0.1}rem"></div>`
      + Array.from({ length: 10 }, (__, i) => `<${touche ? "button" : "span"} class="bille${estRouge(r, i) ? " r" : ""}" data-r="${r}" data-i="${i}" style="left:${place(b, b.avant[r], i)}rem;top:${(r + 0.5) * b.pas - bille / 2}rem;width:${bille}rem;height:${bille}rem"${touche ? ` aria-label="Bille ${10 * r + i + 1}"` : ""}></${touche ? "button" : "span"}>`).join("")
      + (store && rangees[r] < 10 ? `<div class="store" style="top:${r * b.pas}rem;height:${b.pas}rem;left:${(rangees[r] + 0.08) * bille}rem;font-size:${bille * 0.7}rem">?</div>` : "")).join("");
    return `<div class="boulier${touche ? " touche" : ""}" data-boulier="${id}" style="width:${b.large}rem;height:${rangees.length * b.pas}rem;border-width:0 ${bille * 0.45}rem">${billes}</div>`;
  }
  const place = (b, n, i) => (i < n ? i * b.bille : b.large - (10 - i) * b.bille);
  function glisser() {
    racine.querySelectorAll("[data-boulier]").forEach((e) => {
      const b = bouliers[e.dataset.boulier];
      void e.offsetWidth; // les billes sont d'abord là où elles étaient
      e.querySelectorAll(".bille").forEach((x) => { x.style.left = `${place(b, b.rangees[x.dataset.r], Number(x.dataset.i))}rem`; });
      b.avant = b.rangees;
    });
  }
  function pousser(bille) {
    const id = bille.closest("[data-boulier]").dataset.boulier;
    const b = bouliers[id];
    const g = M.geste(b.rangees, Number(bille.dataset.r), Number(bille.dataset.i), "", 100);
    if (!g) return;
    b.rangees[bille.dataset.r] = g.reste;
    if (id === "fiche") caseIci().rangees = [...b.rangees];
    if (id === "question") laQuestion().rangees = [...b.rangees];
    const compte = racine.querySelector("[data-compte]");
    if (compte) compte.textContent = M.somme(b.rangees);
    glisser();
  }
  const tailleBille = (rangees, haut, large) => Math.min(large / (rangees.length > 4 ? 15.4 : 16.4), haut / (rangees.length * (rangees.length > 4 ? 1.1 : 1.35)));

  // ---- Les morceaux : une boîte vide se remplit quand la réponse est montrée ----
  const boite = (x, vu, cherche = true) => `<i class="boite${cherche ? (vu ? " trouve" : " vide") : ""}">${cherche && !vu ? "?" : x}</i>`;
  const ligne = (...x) => `<span class="calcul">${x.join(" ")}</span>`;
  const somme = (a, b, t, classe = etat.classe) => (classe === 0 ? ligne(a, "et", b, '<span class="colle">, c’est</span>', t) : ligne(a, "+", b, "=", t));
  const cadres = (n, cases) => `<span class="cadres${cases > 10 ? " deux" : ""}">${Array.from({ length: cases / 10 }, (_, r) => `<span>${Array.from({ length: 10 }, (__, i) => `<b>${10 * r + i < n ? `<i class="${i < 5 ? "r" : ""}"></i>` : ""}</b>`).join("")}</span>`).join("")}</span>`;
  const pluriel = (n, un) => `${un}${n > 1 ? "s" : ""}`;
  // La ligne : une bande de cases en grande section, une demi-droite graduée ensuite.
  function droite(n, { fleche, ecrit, bande }) {
    if (bande) return `<span class="bande">${Array.from({ length: Math.min(10, etat.palier) }, (_, i) => `<b class="${fleche && i + 1 === n ? "ici" : ""}">${i + 1 === n ? (ecrit ? n : fleche ? "?" : "") : [1, 5, 10].includes(i + 1) ? i + 1 : ""}</b>`).join("")}</span>`;
    const debut = n === 100 ? 90 : Math.floor(n / 10) * 10;
    const x = (i) => 8 + 9 * i;
    const loin = (i) => i === n - debut || (ecrit && Math.abs(n - debut - i) === 1);
    return `<svg class="droite" viewBox="0 0 106 32" aria-hidden="true"><path d="M3 17h99M98 13.500l4.500 3.500-4.500 3.500" fill="none" stroke="#16304f" stroke-width="1"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${x(i)} ${i % 5 ? 15 : 13.500}v${i % 5 ? 4 : 7}" stroke="#16304f" stroke-width=".9"/>`).join("")}${[0, 10].filter((i) => !loin(i)).map((i) => `<text x="${x(i)}" y="29" text-anchor="middle">${debut + i}</text>`).join("")}${ecrit ? `<text class="trouve" x="${x(n - debut)}" y="29" text-anchor="middle">${n}</text>` : ""}${fleche ? `<path d="M${x(n - debut)} 1.500v9M${x(n - debut) - 2.6} 7.500l2.600 3.200 2.600-3.200" fill="none" stroke="#e8690b" stroke-width="1.600" stroke-linecap="round"/>` : ""}</svg>`;
  }

  // ---- Le nombre du jour ----
  const contexte = (n = etat.nombre) => ({ n, classe: etat.classe, palier: etat.palier });
  const lesFiches = () => C.fiches(etat.classe, etat.palier);
  const caseIci = () => etat.cases[etat.ici];
  const titreDe = (genre) => C.CASES[genre].titre(contexte());
  const nombreMontre = () => { const c = etat.cases.find((x) => x.genre === "lire"); return !c || c.vu; };
  function monterFiche() {
    etat.cases = C.casesPour(etat.voulues, contexte()).map((genre) => ({ genre, vu: false, coupe: 0, rangees: M.ranger(genre === "lire" ? etat.nombre : 0, Math.max(20, etat.palier)) }));
    etat.tirage = null;
    delete bouliers.fiche;
  }
  function choisirFiche(i) {
    etat.fiche = i;
    etat.voulues = [...lesFiches()[i][1]];
    if (!etat.voulues.every((g) => C.CASES[g].va(contexte())) || !C.nombres(etat.palier).includes(etat.nombre)) etat.nombre = C.nombreAuHasard(etat.voulues, etat, etat.nombre);
    monterFiche();
  }
  function changerNombre(n) {
    etat.nombre = n;
    monterFiche();
  }
  function montrerCase(c, vu = !c.vu) {
    c.vu = vu;
    if (c.genre === "construire") c.rangees = M.ranger(vu ? etat.nombre : 0, c.rangees.length * 10);
    if (c.genre === "autrement") c.rangees = vu ? facons()[c.coupe % facons().length] : [0, 0];
  }
  // La façon habituelle (une rangée puis l'autre) est celle de « Construis-le » : ici, les autres d'abord.
  const facons = () => { const n = etat.nombre; return M.facons(n, 2, 10).filter((f) => f.join() !== M.ranger(n, 20).join()).reverse(); };
  const coupe = (c) => { const liste = C.coupes(etat.nombre); return liste[c.coupe % liste.length]; };
  const plusieurs = (c) => c.vu && ((["partage", "barres", "famille"].includes(c.genre) && C.coupes(etat.nombre).length > 1) || (c.genre === "autrement" && facons().length > 1));

  // Le dedans d'une case. « grand » : elle est ouverte, seule au tableau.
  function dedans(c, grand, id) {
    const n = etat.nombre;
    const { vu } = c;
    const N = nombreMontre() || c.genre === "lire" ? n : "?";
    switch (c.genre) {
      case "construire":
      case "autrement":
      case "lire": {
        const bille = grand ? tailleBille(c.rangees, 56, 138) : tailleBille(c.rangees, 24, 60);
        return boulier(id, c.rangees, bille, { touche: grand && (c.genre !== "lire" || vu) }) + (c.genre === "lire" && grand ? ligne(boite(n, vu)) : c.genre === "autrement" && vu ? ligne(...(etat.classe ? [c.rangees[0], "+", c.rangees[1]] : [c.rangees[0], "et", c.rangees[1]])) : "");
      }
      case "ecrire": return ligne(`<i class="boite haute${vu ? " trouve" : " vide"}">${vu ? n : ""}</i>`);
      case "cadre": return cadres(vu ? n : 0, n > 10 ? 20 : 10);
      case "completer": return somme(N, boite(C.but(n, etat.palier) - n, vu), C.but(n, etat.palier));
      case "lettres": return ligne(`<i class="boite longue${vu ? " trouve" : " vide"}">${vu ? mot(n) : ""}</i>`);
      case "double": return somme(N, N, boite(2 * n, vu));
      case "moitie": return somme(boite(n / 2, vu), boite(n / 2, vu), N);
      case "partage": { const [a, b] = coupe(c); return `<span class="tout-parties"><svg viewBox="0 0 60 36" aria-hidden="true"><path d="M26 12L14 24M34 12L46 24" stroke="#16304f" stroke-width="1"/></svg><i class="rond tout">${N}</i><i class="rond gauche ${vu ? "trouve" : "vide"}">${vu ? a : "?"}</i><i class="rond droit ${vu ? "trouve" : "vide"}">${vu ? b : "?"}</i></span>`; }
      case "barres": { const [a, b] = coupe(c); return `<span class="barres"><i>${N}</i><span><i class="${vu ? "trouve" : "vide"}" style="flex-grow:${vu ? Math.max(a, n / 4) : 1}">${vu ? a : "?"}</i><i class="${vu ? "trouve" : "vide"}" style="flex-grow:${vu ? Math.max(b, n / 4) : 1}">${vu ? b : "?"}</i></span></span>`; }
      case "famille": { const [a, b] = coupe(c); const x = (v) => boite(v, vu); return `<span class="famille">${ligne(x(a), "+", x(b), "=", N)}${ligne(x(b), "+", x(a), "=", N)}${ligne(N, "−", x(a), "=", x(b))}${ligne(N, "−", x(b), "=", x(a))}</span>`; }
      case "decomposer": return `<span class="famille">${C.ecritures(n, etat.palier).map((e) => ligne(N, "=", vu ? `<em>${e}</em>` : '<i class="boite longue vide"></i>')).slice(0, grand ? 4 : 3).join("")}</span>`;
      case "dizaines": { const [d, r] = [Math.floor(n / 10), n % 10]; return ligne(boite(d, vu), pluriel(vu ? d : 2, "dizaine"), boite(r, vu), pluriel(vu ? r : 2, "unité")); }
      case "voisins": return ligne(boite(n - 1, vu), boite(N, vu, false), boite(n + 1, vu));
      case "dixautour": return ligne(boite(n - 10, vu), boite(N, vu, false), boite(n + 10, vu));
      case "ligne": return droite(n, { fleche: vu, ecrit: vu, bande: etat.classe === 0 });
      case "doigts": case "canards": case "des": return P.image(c.genre, vu ? n : null, etat.bleu);
      case "dessin": return vu ? P.image("dessin", n) : "";
      case "suite": case "rebours": return ligne(boite(N, vu, false), ...[1, 2, 3].map((k) => boite(c.genre === "suite" ? n + k : n - k, vu)));
      case "comparer": return ligne(boite(n - 1, vu), "&lt;", boite(N, vu, false), "&lt;", boite(n + 1, vu));
      case "encadrer": return ligne(boite(10 * Math.floor(n / 10), vu), "&lt;", boite(N, vu, false), "&lt;", boite(10 * Math.floor(n / 10) + 10, vu));
      case "probleme": return vu ? `<span class="exemple">${P.exemple(n)}</span>` : "";
      case "parite": return ligne(boite(n % 2 ? "impair" : "pair", vu));
      default: return `<span class="savoirs">${vu ? C.savoirs(contexte()).map((x) => `<b>${x}</b>`).join("") : ""}</span>`;
    }
  }

  function carte(reglage) {
    const deux = etat.cases.length === 2;
    const cases = etat.cases.map((c, i) => `<button class="case g-${c.genre}${reglage && etat.choix === i ? " choisie" : ""}" data-faire="${reglage ? "choisirCase" : "ouvrirCase"}" data-v="${i}"><b class="nom">${titreDe(c.genre)}</b><span class="dedans">${dedans(c, false, `case${i}`)}</span></button>`).join("");
    return `<div class="carte${deux ? " deux-cases" : ""}">${cases}${deux ? "" : `<div class="centre"><small>Le nombre du jour</small><strong>${nombreMontre() || reglage ? etat.nombre : "?"}</strong></div>`}</div>`;
  }

  function ecranReglerJour() {
    const [min, max] = [C.nombres(etat.palier)[0], etat.palier];
    const fiches = lesFiches().map(([nom], i) => `<button data-faire="fiche" data-v="${i}" aria-pressed="${etat.fiche === i}">${nom}</button>`).join("");
    const choix = etat.choix === null ? "" : `<div class="voile" data-faire="fermerChoix"><div class="liste" role="dialog" aria-label="Changer cette case"><h2>Changer cette case</h2><div>${C.possibles(contexte()).filter((g) => g === etat.cases[etat.choix].genre || !etat.cases.some((c) => c.genre === g)).map((g) => `<button data-faire="genre" data-v="${g}" aria-pressed="${etat.cases[etat.choix].genre === g}">${titreDe(g)}</button>`).join("")}</div></div></div>`;
    return `${haut("Le nombre du jour")}<main class="reglages">
      <section class="gauche-reglages">
        <h2>Le nombre</h2>
        <div class="compteur"><button data-faire="moins" aria-label="Un de moins"${etat.nombre <= min ? " disabled" : ""}>−</button><strong>${etat.nombre}</strong><button data-faire="plus" aria-label="Un de plus"${etat.nombre >= max ? " disabled" : ""}>+</button>${etat.palier > 20 ? '<button class="dix" data-faire="moinsDix">− 10</button><button class="dix" data-faire="plusDix">+ 10</button>' : ""}<button class="hasard" data-faire="hasard">${DES}Au hasard</button></div>
        <h2>La fiche</h2><div class="fiches">${fiches}</div>
      </section>
      <section class="apercu"><div class="mini-ecran">${carte(true)}</div><p>Touche une case pour la changer.</p></section>
      </main>${bas(imprimerAussi("jour"), bouton("projeterFiche", "Projeter", true))}${choix}`;
  }
  function ecranFiche() {
    if (etat.ici !== null) {
      const c = caseIci();
      const autre = plusieurs(c) ? `<button class="action clair" data-faire="autreCoupe">Une autre façon</button>` : "";
      return `<main class="seule g-${c.genre}"><header><strong>${nombreMontre() ? etat.nombre : "?"}</strong><h1>${titreDe(c.genre)}</h1></header><div class="dedans grand${c.rangees.length > 4 ? " cent" : ""}">${dedans(c, true, "fiche")}</div></main>
        ${bas(`<button class="action clair" data-faire="fermerCase">${RETOUR}La fiche</button>`, `${autre}<button class="action clair" data-faire="montrerIci">${c.vu ? "Cacher" : "Montrer la réponse"}</button>${bouton("caseSuivante", etat.ici < etat.cases.length - 1 ? "Case suivante" : "La fiche", c.vu)}`)}`;
    }
    const tout = etat.cases.every((c) => c.vu);
    return `<main class="projete">${carte(false)}</main>${bas(`<button class="action clair" data-faire="reglerJour">${RETOUR}Changer la fiche</button>`, `<button class="action clair" data-faire="toutMontrer">${tout ? "Tout cacher" : "Tout montrer"}</button>${bouton("autreNombre", "Autre nombre", tout)}`)}`;
  }

  // ---- Les questions ----
  const laQuestion = () => etat.questions[etat.q];
  const definition = (id = etat.id) => C.QUESTIONS.find((q) => q.id === id);
  const surPapier = () => etat.ecran === "imprimer";
  const lesFacons = (d = definition()) => (surPapier() ? C.faconsPapier(etat.classe, etat.palier, d) : d.facons(etat.classe, etat.palier, d.activite));
  const calculPossible = (s) => [M.AJOUTER, M.ENLEVER, M.TABLES].includes(s.activite);
  const SIGNE = { [M.AJOUTER]: "+", [M.ENLEVER]: "−", [M.TABLES]: "×" };
  const SIGNES = ["&lt;", "=", "&gt;"];
  function choisirQuestion(id) {
    etat.id = id;
    etat.facon = C.faconDepart(lesFacons());
  }
  function lancer() {
    etat.questions = (etat.tout ? C.tirerDeTout(etat) : C.tirer(etat)).map((s) => ({ s, vu: false, rangees: null, aide: false, flash: s.activite === M.FLASH ? "attend" : "" }));
    // Là où l'on pousse les billes pour répondre, le boulier est au tableau dès le début.
    for (const q of etat.questions) if (aPousser(q.s)) q.rangees = [...depart(q.s)];
    Object.assign(etat, { q: 0, phase: "poser", ecran: "question" });
    for (const cle of Object.keys(bouliers)) delete bouliers[cle];
    arriver();
  }
  function arriver() {
    clearTimeout(minuterie);
    delete bouliers.question;
    if (laQuestion().flash) laQuestion().flash = "attend";
    taire();
    if (aEcouter(laQuestion().s) && !laQuestion().vu) dire(mot(laQuestion().s.nombre));
  }
  let minuterie = 0;
  function eclair() {
    const q = laQuestion();
    q.flash = "visible";
    dessiner();
    clearTimeout(minuterie);
    minuterie = setTimeout(() => { if (q.flash === "visible") { q.flash = "cache"; dessiner(); } }, 1000 * M.secondesFlash(q.s.porte));
  }

  const aEcouter = (s) => s.porte === "oreille";
  const aPousser = (s) => [M.COMPTER, M.CONTINUER].includes(s.activite) || (s.activite === M.DECOMPOSER && s.porte !== "rond");
  const depart = (s) => { const p = s.activite === M.COMPTER ? M.ranger(0, Math.max(20, s.palier)) : M.plateau(s, false); return p.length === 1 ? [...p, 0] : p; };
  const arrivee = (s) => (s.activite === M.CONTINUER ? M.ranger(s.nombre, 10 * depart(s).length) : M.faconsDe(s)[0]);
  // La voix sert seulement à la dictée : ailleurs, c'est le professeur qui parle.
  function dire(texte) {
    const synthese = window.speechSynthesis;
    if (!synthese) return;
    const parole = new SpeechSynthesisUtterance(texte);
    parole.lang = "fr-FR";
    parole.rate = 0.85;
    parole.voice = M.meilleureVoix(synthese.getVoices(), "fr");
    synthese.cancel();
    synthese.speak(parole);
  }
  const sansVoix = () => { const voix = window.speechSynthesis?.getVoices(); return !voix || (voix.length > 0 && !voix.some((v) => /^fr/i.test(v.lang))); };
  const taire = () => window.speechSynthesis?.cancel();

  function consigne(s) {
    switch (s.activite) {
      case M.LIRE: return s.porte === "lettres" ? "Combien de billes ? Écris-le en lettres" : "Combien de billes ?";
      case M.COMPTER: return `On compte ensemble jusqu’à ${s.palier}`;
      case M.CONTINUER: return `Il y en a déjà ${s.montre}. Continue jusqu’à ${s.nombre}`;
      case M.RANG: return s.porte === "place" ? "Quelle est la place du canard entouré ?" : `Montre le ${M.rang(s.nombre, "fr")} canard en partant de la mare`;
      case M.TRACER: return "Trace-le dans l’air, puis sur l’ardoise";
      case M.COMPARER: return { plus: "Où y en a-t-il le plus ?", moins: "Où y en a-t-il le moins ?", autant: "Où y a-t-il autant de billes que de canards ?" }[s.porte];
      case M.COUVERTS: return s.porte === "manque" ? "Combien de cuillères manque-t-il ?" : "Combien de cuillères faut-il ?";
      case M.DECOMPOSER: return s.porte === "rond" ? `${s.nombre}, c’est ${s.montre} et combien ?` : `Fais ${s.nombre} sur ${s.porte === "trois" ? "trois" : "deux"} rangées, de plusieurs façons`;
      case M.FLASH: return "Combien de billes as-tu vues ?";
      case M.CONSTRUIRE: return aEcouter(s) ? "Construis le nombre que tu entends" : "Construis ce nombre sur ton boulier";
      case M.MANUSCRIT: return aEcouter(s) ? "Écris le nombre que tu entends" : "Écris ce nombre en chiffres";
      case M.MONTRER: return s.porte === "de" ? "Combien de points ?" : "Combien de doigts sont levés ?";
      case M.SUITE: return C.consigneComptine(s.porte);
      case M.DIZAINES: return s.porte === "nombre" ? "Quel est ce nombre ?" : s.cherche === "dizaines" ? `Dans ${s.nombre}, combien de dizaines entières ?` : `Dans ${s.nombre}, quel est le chiffre des unités ?`;
      case M.VOISIN: return s.porte === "apres" ? "Quel nombre vient juste après ?" : "Quel nombre vient juste avant ?";
      case M.SIGNES: return "Quel signe va au milieu ?";
      case M.RANGER: return s.porte === "croissant" ? "Range du plus petit au plus grand" : "Range du plus grand au plus petit";
      case M.DROITE: return { lire: s.classe === 0 ? "Quel nombre va dans la case orange ?" : "Quel nombre est sous la flèche ?", placer: `Où est ${s.nombre} ?`, entre: `Quelle dizaine vient juste avant ${s.nombre} ?` }[s.porte];
      case M.CACHEES: return `Il y a ${s.palier} billes en tout. Combien sont cachées ?`;
      case M.DOUBLES: return `Quel est le double de ${s.nombre} ?`;
      case M.MOITIES: return `Quelle est la moitié de ${s.nombre} ?`;
      case M.PARITE: return "Pair ou impair ?";
      case M.COLONNES: case M.RETRAIT: return `Pose ${s.termes.join(s.activite === M.RETRAIT ? " − " : " + ")}`;
      case M.PROBLEMES: return "";
      default: return "C’est combien ?";
    }
  }
  // L'opération posée. Pour la soustraction, on casse une dizaine, comme dans « Soustraction posée ».
  function posee(s, vu) {
    const moins = s.activite === M.RETRAIT;
    const [d, r] = [(n) => Math.floor(n / 10) || "", (n) => n % 10];
    const casse = moins && M.casse(s.termes);
    const retenue = moins ? 0 : Math.floor(s.termes.reduce((t, n) => t + (n % 10), 0) / 10);
    const haut = vu && casse ? [d(s.termes[0]) - 1, 10 + r(s.termes[0])] : vu && retenue ? [retenue, ""] : ["", ""];
    const ligneDe = (n, i) => `<span>${i === s.termes.length - 1 ? (moins ? "−" : "+") : ""}</span><b class="${vu && casse && i === 0 ? "barre" : ""}">${d(n)}</b><b class="${vu && casse && i === 0 ? "barre" : ""}">${r(n)}</b>`;
    return `<span class="posee"><span></span><small>${haut[0]}</small><small>${haut[1]}</small>${s.termes.map(ligneDe).join("")}<hr><span></span><b class="trouve">${vu ? d(s.attendu) : ""}</b><b class="trouve">${vu ? r(s.attendu) : ""}</b></span>`;
  }
  // Le calcul du problème, la réponse dans sa boîte.
  const resoudre = (s) => ligne(...C.calculDuProbleme(s).split(/[[\]]/).map((x, i) => (i % 2 ? boite(x, true) : x.trim() && `<span${x.startsWith(",") ? ' class="colle"' : ""}>${x.trim()}</span>`)));
  // La question, en grand ou en petit dans le récapitulatif : tout suit la taille des lettres autour.
  function enonce(q, vu, { grand = true, id = "" } = {}) {
    const { s } = q;
    const N = s.nombre;
    const T = (x) => boite(x, vu);
    const petit = (rangees, store = false) => boulier(id, rangees, tailleBille(rangees, grand ? (rangees.length > 4 ? 50 : 40) : 9.5, grand ? 138 : 25), { touche: grand && vu && !store, store });
    if (calculPossible(s)) return ligne(s.termes[0], SIGNE[s.activite], s.trou ? T(s.attendu) : s.termes[1], "=", s.trou ? s.total : T(s.attendu));
    switch (s.activite) {
      case M.LIRE: return petit(q.rangees || M.plateau(s)) + (grand || vu ? ligne(s.porte === "lettres" ? `<i class="boite longue${vu ? " trouve" : " vide"}">${vu ? mot(N) : ""}</i>` : T(N)) : "");
      case M.COMPTER: return grand ? pousses(q, id) + ligne(boite(`<span data-compte>${M.somme(q.rangees)}</span>`, true, false)) : "";
      case M.CONTINUER: return grand ? pousses(q, id) : ligne(s.montre, "→", boite(N, vu));
      case M.TRACER: return `<span class="modele">${N}</span>`;
      case M.RANG: {
        const file = Array.from({ length: Math.min(10, s.palier) }, (_, i) => `<span class="${(s.porte === "place" || vu) && i + 1 === s.attendu ? "entoure" : ""}"><svg viewBox="-2 2 48 44" aria-hidden="true">${CANARD(i < 5 ? "#e25a5a" : etat.bleu ? "#5fa3dd" : "#fff")}</svg><small>${vu ? i + 1 : ""}</small></span>`).join("");
        return `<span class="file">${MARE}${file}</span>${vu && s.porte === "place" ? ligne(`<em>${s.attendu}<sup>${s.attendu === 1 ? "er" : "e"}</sup></em>`) : ""}`;
      }
      case M.COMPARER: {
        const canards = s.places ? `<svg class="troupe" viewBox="-2 0 155 52" aria-hidden="true">${s.places.map((k) => `<g transform="translate(${(k % 6) * 25 + ((k * 7) % 5)} ${Math.floor(k / 6) * 25 + ((k * 5) % 4)}) scale(.46)">${CANARD("#f9c23c")}</g>`).join("")}</svg>` : "";
        return `${canards}<span class="paires">${s.paire.map((n, i) => `<span class="${vu ? (n === s.attendu ? "bonne" : "autre") : ""}"><b>${"ABC"[i]}</b>${boulier(`${id}-${i}`, s.palier > 10 ? M.ranger(n, 20) : [n], grand ? (s.palier > 10 || s.places ? 4.8 : 6.6) : 1.15)}<b>${vu ? n : ""}</b></span>`).join("")}</span>`;
      }
      case M.COUVERTS: return tableMise(s, vu) + (vu ? ligne(T(s.attendu)) : "");
      case M.DECOMPOSER:
        if (s.porte === "rond") return `<span class="tout-parties"><svg viewBox="0 0 60 36" aria-hidden="true"><path d="M26 12L14 24M34 12L46 24" stroke="#16304f" stroke-width="1"/></svg><i class="rond tout">${N}</i><i class="rond gauche">${s.montre}</i><i class="rond droit ${vu ? "trouve" : "vide"}">${vu ? s.attendu : "?"}</i></span>`;
        return `${grand ? pousses(q, id) : vu ? "" : ligne(N)}${vu ? `<span class="toutes">${M.faconsDe(s).map((f) => `<em>${f.join(s.classe ? " + " : " et ")}</em>`).join("")}</span>` : ""}`;
      case M.FLASH: {
        const rangees = M.plateau(s);
        if (!grand && !vu) return ligne(T(s.attendu)); // les billes ne se remontrent pas avant la correction
        if (vu || q.flash === "visible") return petit(q.rangees || rangees) + (vu ? ligne(T(s.attendu)) : "");
        const bille = tailleBille(rangees, rangees.length > 4 ? 50 : 40, 138);
        return `<button class="rideau" data-faire="eclair" style="width:${bille * (rangees.length > 4 ? 15.4 : 16.4)}rem;height:${rangees.length * bille * (rangees.length > 4 ? 1.1 : 1.35)}rem">${q.flash === "attend" ? "Regardez bien…" : "?"}</button>`;
      }
      case M.CONSTRUIRE:
      case M.MANUSCRIT:
        if (s.activite === M.CONSTRUIRE && !aEcouter(s)) return ligne(s.porte === "lettres" ? `<i class="boite longue">${mot(N)}</i>` : boite(N, vu, false));
        return aEcouter(s) ? (vu ? ligne(T(N)) : grand ? `<button class="parle" data-faire="reecouter" aria-label="Réécouter">${HAUT_PARLEUR}</button>${sansVoix() ? "<small>Cet appareil n’a pas de voix française. Choisis une autre façon de jouer.</small>" : ""}` : ligne(T(N))) : ligne(`<i class="boite longue">${mot(N)}</i>`, T(N));
      case M.MONTRER: return `<span class="images">${s.images.map((x) => (s.porte === "de" ? unDe(x) : uneMain(x))).join("")}</span>${vu ? (s.parts.length > 1 ? somme(...s.parts, T(N)) : ligne(T(N))) : ""}`;
      case M.SUITE: return ligne(...s.bande.map((x) => boite(x, vu, false)), T(s.attendu));
      case M.DIZAINES: {
        const parts = [`${Math.floor(N / 10)} ${pluriel(Math.floor(N / 10), "dizaine")}`, `${N % 10} ${pluriel(N % 10, "unité")}`];
        return s.porte === "nombre" ? `<span class="phrase">${(s.unitesDabord ? parts.reverse() : parts).join(" et ")}</span>${ligne(T(N))}` : ligne(boite(N, vu, false), "→", T(s.attendu));
      }
      case M.VOISIN: return s.porte === "apres" ? ligne(boite(s.montre, vu, false), T(s.attendu)) : ligne(T(s.attendu), boite(s.montre, vu, false));
      case M.SIGNES: return ligne(s.termes[0], T(SIGNES[s.attendu]), s.termes[1]);
      case M.RANGER: return `${ligne(...s.cartes.map((x) => boite(x, vu, false)))}${vu ? ligne(...s.ordre.map((x) => `<em>${x}</em>`).join(`|${SIGNES[s.porte === "croissant" ? 0 : 2]}|`).split("|")) : ""}`;
      case M.DROITE: return s.porte === "entre" ? ligne(T(s.attendu), boite(N, vu, false)) : droite(N, { fleche: s.porte === "lire" || vu, ecrit: vu, bande: s.classe === 0 });
      case M.CACHEES: return petit(M.ranger(s.montre, s.palier), !vu) + (vu ? somme(s.montre, T(s.attendu), s.palier, s.classe) : "");
      case M.DOUBLES: return somme(N, N, T(s.attendu), s.classe);
      case M.MOITIES: return somme(T(s.attendu), T(s.attendu), N, s.classe);
      case M.PARITE: return ligne(boite(N, vu, false), T(N % 2 ? "impair" : "pair"));
      case M.COLONNES: case M.RETRAIT: return posee(s, vu);
      default: return `<span class="histoire">${HISTOIRES[s.facon][s.histoire](...s.termes)}</span>${vu ? `${resoudre(s)}` : ""}`;
    }
  }
  const pousses = (q, id) => boulier(id, q.rangees, tailleBille(q.rangees, 46, q.rangees.length > 4 ? 100 : 138), { touche: true });
  function tableMise(s, vu) {
    const { large, haut } = M.TABLE;
    const [l, h] = [large + 12, (s.palier === 5 ? 2 : 3) * haut + 8];
    const la = s.porte === "manque" ? s.montre : 0;
    return `<svg class="mise" viewBox="0 0 ${l} ${h}" aria-hidden="true"><rect x="1" y="1" width="${l - 2}" height="${h - 2}" rx="7" fill="#f3dcb8" stroke="#a9814e" stroke-width="1.400"/>${s.assiettes.map(([px, py], i) => {
      const [x, y] = [px + 6, py + 6];
      return `<circle cx="${x + 12}" cy="${y + 15.5}" r="9" fill="#fff" stroke="#16304f" stroke-width="1"/><circle cx="${x + 12}" cy="${y + 15.5}" r="5.500" fill="none" stroke="#a9c6dc" stroke-width=".9"/>${i < la || vu ? `<g transform="translate(${x + 22} ${y}) rotate(90) scale(.5)">${CUILLERE(i < la ? "#dfe6ec" : "#f9c23c")}</g>` : ""}`;
    }).join("")}</svg>`;
  }
  // Le boulier de la correction, à part de l'énoncé : il part du début du calcul, le professeur pousse les billes.
  const plateaux = (s) => (s.activite === M.CONSTRUIRE || (s.activite === M.MANUSCRIT) ? [M.ranger(0, Math.max(20, s.palier)), M.ranger(s.nombre, Math.max(20, s.palier))]
    : s.activite === M.VOISIN ? [M.ranger(s.montre, Math.max(20, s.palier)), M.ranger(s.attendu, Math.max(20, s.palier))]
      : s.activite === M.DIZAINES ? [M.ranger(s.nombre, s.palier), M.ranger(s.nombre, s.palier)]
        : [M.AJOUTER, M.ENLEVER, M.TABLES, M.DOUBLES, M.MOITIES, M.PROBLEMES, M.COLONNES, M.RETRAIT, M.PARITE].includes(s.activite) ? [M.plateau(s, false), M.plateau(s, true)].map((x) => (x.length === 1 ? [...x, 0] : x)) : null);
  const aUnBoulier = (q) => { const p = plateaux(q.s); return p && p[0].length > 0; };
  const pareils = (a, b) => a.join() === b.join();
  const peutMontrer = () => !etat.fin || etat.phase === "corriger";
  function montrerReponse() {
    const q = laQuestion();
    q.vu = true;
    taire();
    clearTimeout(minuterie);
    if (aPousser(q.s)) q.rangees = [...arrivee(q.s)];
    if (aUnBoulier(q)) q.rangees ||= [...plateaux(q.s)[0]];
  }

  function ecranReglerQuestions() {
    const liste = C.questionsPour(etat.classe, etat.palier);
    const facons = lesFacons();
    return `${haut("Questions pour l’ardoise")}<main class="reglages questions">${colonnes(liste)}
      <div class="options">${facons.length > 1 ? choix(definition().nom, "facon", facons.map(([p, nom]) => [p, nom, p === etat.facon])) : ""}
      <div class="deux-choix">${choix("Questions", "combien", [5, 10].map((n) => [n, n, n === etat.combien]))}${choix("Corriger", "fin", [["", "Après chaque question", !etat.fin], ["1", "Tout à la fin", etat.fin]])}</div></div></main>${bas(imprimerAussi("exercice"), `<button class="action clair" data-faire="lancerTout">${DES}Un peu de tout</button>${bouton("lancerUne", "Commencer", true)}`)}`;
  }
  const choix = (nom, faire, options) => `<div class="choix"><b>${nom}</b>${options.map(([v, texte, oui]) => `<button data-faire="${faire}" data-v="${v}" aria-pressed="${oui}">${texte}</button>`).join("")}</div>`;
  const imprimerAussi = (genre) => `<button class="action clair" data-faire="imprimerAussi" data-v="${genre}">${IMPRIMANTE}Imprimer</button>`;
  // Les activités, rangées dans les grandes cases de l'appli.
  const colonnes = (liste) => `<div class="colonnes">${Object.keys(MENUS).filter((m) => liste.some((q) => C.menuDe(q) === m)).map((m) => `<section class="g-${m}"><h2>${MENUS[m]}</h2>${liste.filter((q) => C.menuDe(q) === m).map((q) => `<button data-faire="activite" data-v="${q.id}" aria-pressed="${surPapier() && etat.melange ? etat.exercices.some((e) => e.id === q.id) : q.id === etat.id}">${q.nom}</button>`).join("")}</section>`).join("")}</div>`;

  // ---- Imprimer ----
  const evaluations = () => C.evaluationsPour(etat.classe, etat.palier, definition());
  const aImprimer = () => C.imprimables(etat.classe, etat.palier).filter((q) => etat.melange || etat.genre !== "evaluation" || C.evaluationsPour(etat.classe, etat.palier, q).length);
  // Une activité qui ne s'imprime pas, ou qui n'a pas d'évaluation ici, laisse sa place à la première qui va.
  function preparer() {
    if (etat.genre === "jour") { etat.tirage ||= paquetDeFiches(); return; }
    if (etat.melange) { tirerMelange(); return; }
    const liste = aImprimer();
    if (liste.length && !liste.some((q) => q.id === etat.id)) choisirQuestion((liste.find((q) => q.id === "billes") || liste[0]).id);
    if (etat.genre === "evaluation" && !evaluations().some((x) => x.id === etat.evaluation)) etat.evaluation = evaluations()[0]?.id ?? null;
    if (!etat.tirage) etat.tirage = etat.genre === "exercice" ? C.exercice(etat) : etat.evaluation && C.versions(evaluations().find((x) => x.id === etat.evaluation).e);
  }
  // Plusieurs activités sur la même feuille : ce qui n'existe pas dans la classe choisie s'en va.
  function tirerMelange() {
    const ici = aImprimer();
    etat.exercices = etat.exercices.filter((e) => ici.some((q) => q.id === e.id)).map((e) => { const q = definition(e.id); return lesFacons(q).some(([p]) => p === e.facon) ? e : { id: e.id, facon: C.faconSeule(etat.classe, etat.palier, q) }; });
    if (!etat.exercices.length) etat.exercices = C.melange(etat.classe, etat.palier);
    etat.tirage ||= [];
    // Ajouter ou retirer un exercice ne change pas les autres.
    etat.tirage = etat.exercices.map((e) => etat.tirage.find((t) => t.id === e.id && t.facon === e.facon) || tirerExercice(e));
  }
  function tirerExercice({ id, facon }) {
    const reglage = { classe: etat.classe, palier: etat.palier, id, facon };
    const nomFacon = lesFacons(definition(id)).find(([p]) => p === facon)?.[1];
    return { id, facon, nom: definition(id).nom + (nomFacon ? ` · ${nomFacon}` : ""), versions: C.questionsMelees(reglage, P.combienMelees(C.exercice(reglage)[0])) };
  }
  function listeDuMelange() {
    return `<div class="melange">${etat.exercices.map(({ id, facon }, i) => { const facons = lesFacons(definition(id)); return `<div><b>${i + 1}. ${definition(id).nom}</b>${facons.length > 1 ? `<select data-choix="${i}" aria-label="Façon de jouer">${facons.map(([p, nom]) => `<option value="${p}"${p === facon ? " selected" : ""}>${nom}</option>`).join("")}</select>` : ""}<button data-faire="retirer" data-v="${id}" aria-label="Retirer ${definition(id).nom}"${etat.exercices.length > 1 ? "" : " disabled"}>×</button></div>`; }).join("")}
      <p><button data-faire="ouvrirListe">Choisir les activités</button><button data-faire="autreMelange">${DES}Au hasard</button></p></div>`;
  }
  // Les fiches du jour à imprimer : une, toutes celles qui sont prêtes, ou des nouvelles ; vides, avec le nombre choisi,
  // ou chacune avec le sien.
  const COMBIEN = 6;
  function paquetDeFiches() {
    const { classe, palier, numero, fichesVoulues, voulues, nombre } = etat;
    const ici = { classe, palier };
    const pris = [];
    const autre = (cases) => { let n = 0; for (let i = 0; i < 200; i += 1) { n = C.nombreAuHasard(cases, ici, pris.at(-1)); if (!pris.includes(n)) break; } pris.push(n); return n; };
    if (fichesVoulues === "nouvelles") {
      const pour = Array.from({ length: COMBIEN }, () => (numero === "un" ? nombre : autre(["construire"])));
      return C.fichesNouvelles(ici, pour).map((cases, i) => ({ cases, nombre: numero === "vide" ? null : pour[i] }));
    }
    const modeles = fichesVoulues === "toutes" ? lesFiches().map(([, cases]) => cases) : Array(numero === "differents" ? Math.min(COMBIEN, C.combienVont(voulues, ici)) : 1).fill(voulues);
    return modeles.map((cases) => {
      if (numero === "vide") return { cases, nombre: null };
      const n = numero === "un" ? nombre : autre(cases);
      return { cases: C.casesPour(cases, { ...ici, n }), nombre: n };
    });
  }
  function papier() {
    preparer();
    const { classe, palier, bleu, corrige, parPage, deuxVersions, tirage } = etat;
    const reglage = { classe, palier, bleu, corrige };
    if (etat.genre === "jour") return P.pagesDuJour({ ...reglage, parPage, fiches: tirage });
    if (etat.melange) return P.pagesMelange({ ...reglage, exercices: tirage, note: etat.genre === "evaluation", deuxVersions });
    if (!tirage) return { couchee: false, pages: [] };
    const facon = etat.genre === "exercice" ? lesFacons().find(([p]) => p === etat.facon)?.[1] : evaluations().find((x) => x.id === etat.evaluation).nom;
    const titre = definition().nom + (facon ? ` · ${facon}` : "");
    return etat.genre === "exercice" ? P.pagesExercice({ ...reglage, titre, questions: tirage }) : P.pagesEvaluation({ ...reglage, titre, versions: tirage, deuxVersions });
  }
  function ecranImprimer() {
    const { couchee, pages } = papier();
    // La feuille est prête dès cet écran : le bouton, comme le raccourci du navigateur, n'a plus qu'à imprimer.
    document.getElementById("papier").innerHTML = `<style>@page { size: A4 ${couchee ? "landscape" : "portrait"}; margin: 0; }</style>${pages.join("")}`;
    const genres = [["jour", "Nombre du jour"], ["exercice", "Exercices"], ["evaluation", "Évaluation"]];
    const facons = lesFacons();
    const evals = evaluations();
    const uneSeule = etat.genre === "evaluation" && !etat.melange && etat.tirage && P.uneVersion(etat.tirage[0]);
    const reglages = etat.genre === "jour"
      ? `${choix("", "fichesVoulues", [["une", "Une fiche"], ["toutes", "Toutes"], ["nouvelles", `${COMBIEN} nouvelles`]].map(([v, nom]) => [v, nom, v === etat.fichesVoulues]))}
        ${etat.fichesVoulues === "une" ? `<div class="fiches">${lesFiches().map(([nom], i) => `<button data-faire="fiche" data-v="${i}" aria-pressed="${etat.fiche === i}">${nom}</button>`).join("")}</div>` : ""}
        ${choix("", "numero", [["vide", "Vides"], ["un", `Avec le ${etat.nombre}`], ["differents", "Nombres différents"]].map(([v, nom]) => [v, nom, v === etat.numero]))}
        ${etat.numero === "un" ? `<div class="compteur petit"><button data-faire="moins" aria-label="Un de moins">−</button><strong>${etat.nombre}</strong><button data-faire="plus" aria-label="Un de plus">+</button><button class="hasard" data-faire="hasard">${DES}Au hasard</button></div>` : ""}
        ${choix("Par feuille", "parPage", [[1, "Une grande", etat.parPage === 1], [2, "Deux, à couper", etat.parPage === 2]])}`
      : `${choix("", "melange", [["", "Une activité", !etat.melange], ["1", "Plusieurs mélangées", etat.melange]])}
        ${etat.melange ? listeDuMelange() : `<button class="changer" data-faire="ouvrirListe"><b>${definition().nom}</b><span>Changer</span></button>`}
        ${etat.melange ? "" : etat.genre === "exercice" ? (facons.length > 1 ? choix("", "facon", facons.map(([p, nom]) => [p, nom, p === etat.facon])) : "") : evals.length > 1 ? choix("", "evaluation", evals.map((x) => [x.id, x.nom, x.id === etat.evaluation])) : ""}
        ${etat.genre === "evaluation" && etat.tirage ? (uneSeule ? "<p>Tu dis ou tu montres les questions : elles sont sur le corrigé.</p>" : choix("", "deuxVersions", [["1", "Versions A et B", etat.deuxVersions], ["", "Une seule", !etat.deuxVersions]])) : ""}`;
    const sansCorrige = (etat.genre === "jour" && etat.numero === "vide") || (etat.genre === "exercice" && !etat.melange && etat.id === "tracer");
    const vide = pages.length ? "" : "<p>Il n’y a pas d’évaluation jusqu’à 5. Choisis « jusqu’à 10 » ou « Plusieurs mélangées ».</p>";
    const liste = etat.liste ? `<div class="voile" data-faire="fermerListe"><div class="liste toutes-activites" role="dialog" aria-label="Choisir une activité">${colonnes(aImprimer())}${etat.melange ? `<p><span>${etat.exercices.length} sur ${C.EXERCICES} au plus</span><button class="action fort" data-faire="fermerListe">C’est bon</button></p>` : ""}</div></div>` : etat.choix ? changerCasePapier() : "";
    const memes = etat.genre === "jour" ? etat.fichesVoulues !== "nouvelles" && etat.numero !== "differents" : !etat.melange && etat.id === "tracer";
    return `${haut("Imprimer")}<main class="reglages imprimer"><section class="gauche-reglages"><div class="genres">${genres.map(([g, nom]) => `<button data-faire="genreImprime" data-v="${g}" aria-pressed="${etat.genre === g}">${nom}</button>`).join("")}</div>
      ${pages.length ? reglages : choix("", "melange", [["", "Une activité", true], ["1", "Plusieurs mélangées", false]])}${vide}${sansCorrige || !pages.length ? "" : choix("Corrigé", "corrige", [["1", "Avec", etat.corrige], ["", "Sans", !etat.corrige]])}</section>
      <section class="pages">${pages.join("")}</section></main>
      ${bas(etat.genre === "jour" ? "<p>Touche une case de la feuille pour la changer.</p>" : "", `${memes || !pages.length ? "" : `<button class="action clair" data-faire="autreTirage">${DES}${etat.genre === "jour" ? "Autres fiches" : "Autres questions"}</button>`}<button class="action fort" data-faire="imprimer" data-principal${pages.length ? "" : " disabled"}>${IMPRIMANTE}Imprimer ${pages.length > 1 ? `les ${pages.length} pages` : "la page"}</button>`)}${liste}`;
  }
  // Dans l'aperçu, chaque case d'une fiche se change, comme avant de projeter. Les corrigés suivent.
  function cliquerLesCases() {
    if (etat.genre !== "jour") return;
    const fiches = [...racine.querySelectorAll(".pages .fiche:not(.corrigee)")];
    fiches.forEach((fiche, i) => {
      const k = Math.min(i, etat.tirage.length - 1); // la fiche seule, en double sur sa feuille
      if (etat.tirage[k].cases.length === 4) fiche.querySelectorAll(".case").forEach((c, j) => { c.dataset.faire = "choisirPapier"; c.dataset.v = `${k} ${j}`; c.tabIndex = 0; c.setAttribute("role", "button"); });
    });
  }
  function changerCasePapier() {
    const [i, j] = etat.choix;
    const { cases, nombre } = etat.tirage[i];
    const ici = { classe: etat.classe, palier: etat.palier };
    const vont = nombre === null ? C.possiblesSansNombre(ici) : C.possibles({ ...ici, n: nombre });
    return `<div class="voile" data-faire="fermerChoix"><div class="liste" role="dialog" aria-label="Changer cette case"><h2>Changer cette case</h2><div>${vont.filter((g) => g === cases[j] || !cases.includes(g)).map((g) => `<button data-faire="genrePapier" data-v="${g}" aria-pressed="${g === cases[j]}">${P.titreDuJour(g, nombre, ici)}</button>`).join("")}</div></div></div>`;
  }
  // Toutes les pages se voient d'un coup, aussi grandes que possible.
  function ajusterPages() {
    const cadre = racine.querySelector(".pages");
    const pages = cadre ? [...cadre.querySelectorAll(".page")] : [];
    if (!pages.length) return;
    const mm = 96 / 25.4;
    const [l, h] = (pages[0].classList.contains("couchee") ? [297, 210] : [210, 297]).map((x) => x * mm);
    const vide = 2 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    const zoom = Math.max(...pages.map((_, i) => { const colonnes = i + 1; const lignes = Math.ceil(pages.length / colonnes); return Math.min((cadre.clientWidth - vide * (colonnes + 1)) / (colonnes * l), (cadre.clientHeight - vide * (lignes + 1)) / (lignes * h)); }));
    for (const page of pages) page.style.zoom = zoom;
  }
  function ecranQuestion() {
    const q = laQuestion();
    const { s } = q;
    const corrige = q.vu && peutMontrer();
    const avec = aUnBoulier(q) && corrige;
    const [debut, bout] = avec ? plateaux(s) : [[], []];
    const cote = avec && (debut.length > 4 || [M.COLONNES, M.RETRAIT].includes(s.activite));
    const place = cote ? [54, 74] : s.activite === M.PROBLEMES ? [22, 110] : [32, 128];
    const chemin = corrige && [M.AJOUTER, M.ENLEVER].includes(s.activite) && M.chemin(s) ? `<span class="chemin">${ligne(s.termes[0], SIGNE[s.activite], s.termes[1], "=", M.chemin(s))}</span>` : "";
    const points = `<span class="points" aria-label="Question ${etat.q + 1} sur ${etat.questions.length}"><b>${etat.q + 1}</b> sur ${etat.questions.length}</span>`;
    const glisse = avec && !pareils(debut, bout) ? `<button class="action clair" data-faire="auBoulier">${pareils(q.rangees, bout) ? "Revenir au début" : "Voir sur le boulier"}</button>` : "";
    const fin = etat.q === etat.questions.length - 1;
    const principal = s.activite === M.COMPTER || (s.activite === M.TRACER && fin) ? bouton("reglerQuestions", "Autre activité", true) : s.activite === M.TRACER ? bouton("suivante", "Chiffre suivant", true) : q.flash === "attend" && !q.vu ? bouton("eclair", "Montrer les billes", true) : peutMontrer() && !q.vu ? bouton("montrer", "Montrer la réponse", true) : bouton("suivante", fin ? (etat.fin && etat.phase === "poser" ? "On corrige" : "Récapitulatif") : "Question suivante", true);
    const revoir = q.flash === "cache" && !q.vu ? '<button class="action clair" data-faire="eclair">Revoir</button>' : "";
    return `<main class="question a-${s.activite}${avec ? " avec" : ""}${cote ? " cote" : ""}${debut.length > 4 || s.palier > 20 ? " cent" : ""}">${consigne(s) ? `<h1>${consigne(s)}</h1>` : ""}<div class="enonce"><div class="texte">${enonce(q, corrige, { id: "question" })}${chemin}</div>${avec ? `<div class="correction">${boulier("question", q.rangees, tailleBille(q.rangees, ...place), { touche: true })}</div>` : ""}</div></main>
      ${bas(`<button class="rond" data-faire="precedente" aria-label="Question précédente"${etat.q ? "" : " disabled"}>${RETOUR}</button>${points}`, `${revoir}${glisse}${principal}`)}`;
  }
  function ecranRecap() {
    const tout = etat.questions.every((q) => q.vu);
    const cartes = etat.questions.map((q, i) => `<button data-faire="revoirQuestion" data-v="${i}" class="a-${q.s.activite}${q.vu ? " vue" : ""}"><small>${i + 1}</small><span>${enonce(q, q.vu, { grand: false, id: `recap${i}` })}</span></button>`).join("");
    return `<main class="recap"><h1>${tout ? "Ce qu’on a fait" : "On corrige"}</h1><div class="grille n${etat.combien} ${etat.questions.every((q) => q.s.activite === M.PROBLEMES) ? "textes" : ""}">${cartes}</div></main>
      ${bas(`<button class="action clair" data-faire="reglerQuestions">${RETOUR}Autre activité</button>`, `${tout ? "" : '<button class="action clair" data-faire="toutCorriger">Toutes les réponses</button>'}${tout ? bouton("lancer", `${etat.combien} autres questions`, true) : bouton("corriger", "Une par une", true)}`)}`;
  }

  // ---- Le cadre commun ----
  const bouton = (faire, nom, fort) => `<button class="action${fort ? " fort" : " clair"}" data-faire="${faire}" data-principal>${nom}${SUITE}</button>`;
  const pleinPossible = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  const outils = () => `${["fiche", "question", "recap"].includes(etat.ecran) ? `<button class="rond${etat.crayon ? " actif" : ""}" data-faire="crayon" aria-label="Crayon" aria-pressed="${etat.crayon}">${CRAYON}</button>${etat.crayon ? `<button class="rond" data-faire="gomme" aria-label="Tout effacer">${GOMME}</button>` : ""}` : ""}${pleinPossible ? `<button class="rond" data-faire="plein" aria-label="Plein écran">${PLEIN}</button>` : ""}`;
  const bas = (gauche, droite) => `<footer><div>${etat.ecran.startsWith("regler") ? "" : `<button class="rond" data-faire="accueil" aria-label="Menu">${MAISON}</button>`}${gauche}</div><div class="outils">${outils()}</div><div>${droite}</div></footer>`;
  const onglets = () => `<div class="onglets">${NOMS.map((nom, c) => `<button data-faire="classe" data-v="${c}" aria-pressed="${c === etat.classe}">${nom}</button>`).join("")}<span></span>${M.CLASSES[etat.classe].paliers.map((p) => `<button data-faire="palier" data-v="${p}" aria-pressed="${p === etat.palier}">jusqu’à ${p}</button>`).join("")}</div>`;
  const haut = (titre) => `<header class="haut"><button class="rond" data-faire="accueil" aria-label="Menu">${MAISON}</button><h1>${titre}</h1>${onglets()}</header>`;

  function ecranAccueil() {
    const mini = '<span class="mini-fiche"><i></i><i></i><i></i><i></i><b>14</b></span>';
    return `<main class="accueil"><h1>Mon boulier, avec toute la classe</h1>${onglets()}
      <div class="portes"><button data-faire="reglerJour">${mini}<b>Le nombre du jour</b><small>Un nombre, quatre cases à remplir ensemble</small></button>
      <button data-faire="reglerQuestions"><span class="mini-ardoise">${etat.classe ? "8 + 5" : "5 et 3"}</span><b>Questions pour l’ardoise</b><small>5 ou 10 questions, puis on corrige ensemble</small></button>
      <button data-faire="ouvrirImprimer"><span class="mini-feuilles"><i></i><i><b>14</b></i></span><b>Imprimer</b><small>Fiches à plastifier, exercices, évaluations</small></button></div>
      <div class="pied-accueil"><a href="https://mathsgo.re/outils/bouliers/rekenrek/rekenrek.html" target="_blank" rel="noopener">Boulier seul, à manipuler</a><button data-faire="couleur"><i class="r"></i><i class="${etat.bleu ? "b" : ""}"></i>Billes ${etat.bleu ? "rouges et bleues" : "rouges et blanches"}</button>${pleinPossible ? `<button data-faire="plein">${PLEIN}Plein écran</button>` : ""}</div></main>`;
  }

  const ECRANS = { accueil: ecranAccueil, reglerJour: ecranReglerJour, fiche: ecranFiche, reglerQuestions: ecranReglerQuestions, question: ecranQuestion, recap: ecranRecap, imprimer: ecranImprimer };
  function dessiner() {
    racine.className = `e-${etat.ecran}${etat.bleu ? " bleu" : ""}${etat.crayon ? " ecrit" : ""}`;
    racine.innerHTML = ECRANS[etat.ecran]();
    // Hors de l'écran « Imprimer », le raccourci du navigateur imprime ce qu'on voit, pas la dernière feuille.
    if (!surPapier()) document.getElementById("papier").replaceChildren();
    glisser();
    ajuster();
    ajusterPages();
    if (surPapier()) cliquerLesCases();
  }
  // Un énoncé trop grand se resserre, jamais coupé : le tableau n'a pas de barre de défilement.
  function ajuster() {
    racine.querySelectorAll(".case .dedans, .grille button > span, .enonce, .dedans.grand").forEach((e) => {
      e.style.zoom = "";
      const trop = Math.max(e.scrollWidth / e.clientWidth, e.scrollHeight / e.clientHeight);
      if (trop > 1.01) for (let z = 0.95 / trop, i = 0; i < 4; i += 1, z *= 0.94) { e.style.zoom = z; if (e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1) break; }
    });
  }

  // ---- Le crayon : écrire au tableau par-dessus la page. Il s'efface quand on change d'écran. ----
  const toile = document.getElementById("crayon");
  const encre = toile.getContext("2d");
  let dernier = null;
  function effacerEncre() {
    const net = window.devicePixelRatio || 1;
    toile.width = window.innerWidth * net;
    toile.height = window.innerHeight * net;
    encre.scale(net, net);
    Object.assign(encre, { lineCap: "round", lineJoin: "round", strokeStyle: "#1450c8", lineWidth: Math.max(3, window.innerWidth / 260) });
  }
  toile.addEventListener("pointerdown", (e) => { dernier = [e.clientX, e.clientY]; toile.setPointerCapture(e.pointerId); tracer(e); });
  toile.addEventListener("pointermove", (e) => { if (dernier) tracer(e); });
  for (const fin of ["pointerup", "pointercancel"]) toile.addEventListener(fin, () => { dernier = null; });
  function tracer(e) {
    encre.beginPath();
    encre.moveTo(...dernier);
    dernier = [e.clientX, e.clientY];
    encre.lineTo(...dernier);
    encre.stroke();
  }

  // ---- Les gestes ----
  function changerClasse(classe, palier = M.CLASSES[classe].paliers.includes(etat.palier) ? etat.palier : M.CLASSES[classe].paliers.at(classe === 1 ? 1 : -1)) {
    Object.assign(etat, { classe, palier, choix: null, tirage: null });
    garder();
    choisirFiche(Math.max(0, Math.min(etat.fiche, lesFiches().length - 1))); // -1 : une fiche composée case par case
    const ici = C.questionsPour(classe, palier);
    if (!ici.some((q) => q.id === etat.id)) choisirQuestion((ici.find((q) => q.id === "billes") || ici[0]).id);
    else if (!lesFacons().some(([p]) => p === etat.facon)) choisirQuestion(etat.id);
  }
  function aller(ecran) { clearTimeout(minuterie); taire(); Object.assign(etat, { ecran, ici: null, choix: null, crayon: false });
    // Une façon de jouer choisie pour le papier n'existe pas toujours au tableau.
    if (ecran === "reglerQuestions" && !(C.questionsPour(etat.classe, etat.palier).includes(definition()) && lesFacons().some(([p]) => p === etat.facon))) choisirQuestion(C.questionsPour(etat.classe, etat.palier).includes(definition()) ? etat.id : "billes");
  }
  const borner = (n) => Math.max(C.nombres(etat.palier)[0], Math.min(etat.palier, n));
  const GESTES = {
    accueil: () => aller("accueil"),
    classe: (v) => changerClasse(Number(v)),
    palier: (v) => changerClasse(etat.classe, Number(v)),
    couleur: () => { etat.bleu = !etat.bleu; garder(); },
    plein: () => {
      const page = document.documentElement;
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (page.requestFullscreen || page.webkitRequestFullscreen).call(page)?.catch?.(() => {});
    },
    crayon: () => { etat.crayon = !etat.crayon; },
    gomme: () => effacerEncre(),
    reglerJour: () => aller("reglerJour"),
    plus: () => changerNombre(borner(etat.nombre + 1)),
    moins: () => changerNombre(borner(etat.nombre - 1)),
    plusDix: () => changerNombre(borner(etat.nombre + 10)),
    moinsDix: () => changerNombre(borner(etat.nombre - 10)),
    hasard: () => changerNombre(C.nombreAuHasard(etat.voulues, etat, etat.nombre)),
    fiche: (v) => choisirFiche(Number(v)),
    choisirCase: (v) => { if (etat.cases.length === 4) etat.choix = Number(v); },
    fermerChoix: () => { etat.choix = null; },
    genre: (v) => { etat.voulues = etat.cases.map((c, i) => (i === etat.choix ? v : c.genre)); etat.fiche = lesFiches().findIndex(([, g]) => g.join() === etat.voulues.join()); etat.choix = null; monterFiche(); },
    projeterFiche: () => { monterFiche(); aller("fiche"); },
    ouvrirCase: (v) => { etat.ici = Number(v); delete bouliers.fiche; },
    fermerCase: () => { etat.ici = null; },
    montrerIci: () => montrerCase(caseIci()),
    autreCoupe: () => {
      caseIci().coupe += 1;
      if (caseIci().genre === "autrement") montrerCase(caseIci(), true);
      else etat.cases.forEach((c) => { c.coupe = caseIci().coupe; }); // le schéma et la famille d'égalités parlent des mêmes nombres
    },
    caseSuivante: () => { etat.ici = etat.ici < etat.cases.length - 1 ? etat.ici + 1 : null; delete bouliers.fiche; },
    toutMontrer: () => { const vu = !etat.cases.every((c) => c.vu); etat.cases.forEach((c) => montrerCase(c, vu)); },
    autreNombre: () => changerNombre(C.nombreAuHasard(etat.voulues, etat, etat.nombre)),
    reglerQuestions: () => aller("reglerQuestions"),
    melange: (v) => Object.assign(etat, { melange: v === "1", tirage: null }),
    retirer: (v) => { etat.exercices = etat.exercices.filter((e) => e.id !== v); },
    autreMelange: () => Object.assign(etat, { exercices: C.melange(etat.classe, etat.palier), tirage: null }),
    activite: (v) => {
      if (surPapier() && etat.melange) {
        const la = etat.exercices.some((e) => e.id === v);
        if (la && etat.exercices.length > 1) GESTES.retirer(v);
        else if (!la && etat.exercices.length < C.EXERCICES) etat.exercices = [...etat.exercices, { id: v, facon: C.faconSeule(etat.classe, etat.palier, definition(v)) }];
        return;
      }
      choisirQuestion(v); Object.assign(etat, { tirage: null, liste: false });
    },
    facon: (v) => { etat.facon = v; etat.tirage = null; },
    combien: (v) => { etat.combien = Number(v); garder(); },
    fin: (v) => { etat.fin = v === "1"; garder(); },
    ouvrirImprimer: () => aller("imprimer"),
    imprimerAussi: (v) => { Object.assign(etat, { genre: v, tirage: null, fichesVoulues: "une", melange: false }); aller("imprimer"); },
    genreImprime: (v) => Object.assign(etat, { genre: v, tirage: null }),
    fichesVoulues: (v) => Object.assign(etat, { fichesVoulues: v, tirage: null }),
    numero: (v) => Object.assign(etat, { numero: v, tirage: null }),
    choisirPapier: (v) => { etat.choix = v.split(" ").map(Number); },
    genrePapier: (v) => {
      const [i, j] = etat.choix;
      etat.tirage[i] = { ...etat.tirage[i], cases: etat.tirage[i].cases.map((g, k) => (k === j ? v : g)) };
      etat.choix = null;
      if (etat.fichesVoulues !== "une" || etat.numero === "differents") return;
      etat.voulues = etat.tirage[i].cases; // la même fiche se retrouve au tableau
      etat.fiche = lesFiches().findIndex(([, g]) => g.join() === etat.voulues.join());
      const { tirage } = etat;
      monterFiche();
      etat.tirage = tirage;
    },
    parPage: (v) => { etat.parPage = Number(v); },
    evaluation: (v) => Object.assign(etat, { evaluation: v, tirage: null }),
    deuxVersions: (v) => { etat.deuxVersions = v === "1"; },
    corrige: (v) => { etat.corrige = v === "1"; },
    ouvrirListe: () => { etat.liste = true; },
    fermerListe: () => { etat.liste = false; },
    autreTirage: () => { etat.tirage = null; },
    imprimer: () => window.print(),
    lancer: () => lancer(),
    lancerUne: () => { etat.tout = false; lancer(); },
    lancerTout: () => { etat.tout = true; lancer(); },
    eclair: () => eclair(),
    reecouter: () => dire(mot(laQuestion().s.nombre)),
    montrer: () => montrerReponse(),
    auBoulier: () => { const q = laQuestion(); const [debut, bout] = plateaux(q.s); q.rangees = [...(pareils(q.rangees, bout) ? debut : bout)]; },
    precedente: () => { if (etat.q) { etat.q -= 1; arriver(); } },
    suivante: () => { if (etat.q < etat.questions.length - 1) { etat.q += 1; arriver(); } else aller("recap"); },
    toutCorriger: () => { etat.questions.forEach((q, i) => { etat.q = i; montrerReponse(); }); etat.phase = "corriger"; },
    corriger: () => { etat.phase = "corriger"; etat.q = Math.max(0, etat.questions.findIndex((q) => !q.vu)); aller("question"); arriver(); },
    revoirQuestion: (v) => { etat.phase = "corriger"; etat.q = Number(v); aller("question"); arriver(); },
  };
  const MEME_ENCRE = ["crayon", "gomme", "plein", "montrerIci", "montrer", "auBoulier", "toutMontrer", "autreCoupe", "reecouter", "eclair"];
  function faire(nom, v) {
    if (!MEME_ENCRE.includes(nom)) effacerEncre();
    if (nom !== "crayon" && nom !== "gomme" && nom !== "plein" && !MEME_ENCRE.includes(nom)) etat.crayon = false;
    GESTES[nom](v);
    if (!["eclair", "plein", "imprimer"].includes(nom)) dessiner();
  }
  racine.addEventListener("click", (e) => {
    const b = e.target.closest("[data-faire]");
    if (b && !b.disabled && !(b.classList.contains("voile") && e.target.closest(".liste"))) faire(b.dataset.faire, b.dataset.v);
  });
  racine.addEventListener("change", (e) => { const i = e.target.dataset.choix; if (i) { etat.exercices[i] = { ...etat.exercices[i], facon: e.target.value }; dessiner(); } });
  // Toucher une bille pousse tout le paquet, comme en vrai ; on peut aussi la faire glisser.
  racine.addEventListener("pointerdown", (e) => { const b = e.target.closest(".touche .bille"); if (b) pousser(b); });
  racine.addEventListener("keydown", (e) => { const b = e.target.closest?.(".touche .bille"); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); pousser(b); } });
  racine.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches?.('.case[role="button"]')) faire(e.target.dataset.faire, e.target.dataset.v); });
  // La télécommande de diaporama, ou le clavier : avancer, reculer.
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape" && etat.choix !== null) faire("fermerChoix");
    else if (e.key === "Escape" && etat.liste) faire("fermerListe");
    else if (e.key === "Escape" && etat.ici !== null) faire("fermerCase");
    if (!["fiche", "question", "recap"].includes(etat.ecran)) return;
    const surBouton = document.activeElement?.closest?.("button");
    if (["PageDown", "ArrowRight"].includes(e.key) || (e.key === " " && !surBouton)) {
      e.preventDefault();
      if (etat.ecran === "fiche" && etat.ici === null) faire("ouvrirCase", Math.max(0, etat.cases.findIndex((c) => !c.vu)));
      else if (etat.ecran === "fiche" && !caseIci().vu) faire("montrerIci");
      else { const b = racine.querySelector("[data-principal]"); faire(b.dataset.faire); }
    }
    if (["PageUp", "ArrowLeft"].includes(e.key)) { e.preventDefault(); if (etat.ecran === "question") faire("precedente"); else if (etat.ici !== null) faire("fermerCase"); }
  });

  function tailler() {
    const [w, h] = [window.innerWidth, window.innerHeight];
    document.documentElement.style.fontSize = `${Math.min(w / 160, h / 90)}px`;
    effacerEncre();
    ajuster();
    ajusterPages();
  }
  window.addEventListener("resize", tailler);
  changerClasse(etat.classe, etat.palier);
  document.documentElement.style.fontSize = `${Math.min(window.innerWidth / 160, window.innerHeight / 90)}px`;
  dessiner();
  effacerEncre();
  document.fonts?.ready.then(ajuster);
})();
