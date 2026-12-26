// Anzan × ÷ — la page (lot 1, 26/12/2026) : elle dessine, le moteur
// (anzan_fois_core.js) calcule, le parcours (anzan_fois_parcours.js) garde.
// Les écrans et les gestes sont ceux d'Anzan (flash_anzan.html).
(function () {
  "use strict";
  const CORE = window.MATHSGO_ANZAN_FOIS_CORE;
  const PARCOURS = window.MathsGoAnzanFoisParcours;
  const $ = id => document.getElementById(id);
  const corps = document.body;
  const racine = document.documentElement;
  const nouveau = (balise, classe, texte) => {
    const el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    return el;
  };
  const NOM_OPERATION = {fois: "Multiplications", divise: "Divisions"};

  // La visite du professeur (?visite=1) : tout est ouvert, rien n'est gardé.
  const VISITE = /[?&]visite=1(&|$)/.test(String(window.location.search || ""));
  // Le suivi de classe (26/12/2026) : l'habillage d'Anzan, avec le moteur
  // d'ici. Sans code dans l'onglet, rien ne part et rien ne se voit.
  const SUIVI = !VISITE && window.MathsGoFlashAnzanSuivi
    ? window.MathsGoFlashAnzanSuivi.creer({moteur: PARCOURS, surRepere: () => majSuivi(), surParcours: () => surParcoursChange(), enJeu: () => corps.classList.contains("en-seance")})
    : null;
  const suiviActif = () => Boolean(SUIVI && SUIVI.actif());
  // L'élève venu de son espace : sous un code, pendant l'échange de son billet,
  // ou quand ce billet a été refusé. Rien de lui ne touche la case du visiteur.
  const modeEleve = () => Boolean(SUIVI && (SUIVI.actif() || SUIVI.attente() || SUIVI.client.entreeRefusee));
  const appareil = () => { try { return window.localStorage; } catch (_) { return null; } };

  // Trois endroits : le compte de l'élève ; la case de l'appareil (le visiteur) ;
  // la mémoire de la page (la visite, un billet en route ou refusé). On relit
  // toujours avant d'écrire : un autre onglet a pu avancer.
  let parcours = PARCOURS.creer();
  function relire() {
    if (suiviActif()) parcours = SUIVI.lire() || parcours;
    else if (!VISITE && !modeEleve()) parcours = PARCOURS.fusionner(parcours, PARCOURS.charger(appareil(), ""));
  }
  function garder(suivant) {
    parcours = suivant;
    if (suiviActif()) { SUIVI.client.sauverParcours(suivant); parcours = SUIVI.client.parcours; }
    else if (!VISITE && !modeEleve()) PARCOURS.sauver(appareil(), parcours, "");
  }
  relire();

  // ------------------------------------------------------------ les réglages
  let operation = parcours.reglages.operation || "fois";
  const reglagesDe = o => CORE.normaliser(o, parcours.reglages[o]);
  function changer(cle, valeur) {
    relire();
    const r = {operation, fois: reglagesDe("fois"), divise: reglagesDe("divise")};
    if (cle) r[operation] = CORE.normaliser(operation, {...r[operation], [cle]: valeur});
    garder(PARCOURS.sauverReglages(parcours, r));
    dessinerReglages();
  }
  const EXEMPLES_A = [0, 7, 47, 394, 3816];
  const EXEMPLES_B = [0, 8, 36, 258, 2475];
  function dessinerReglages() {
    const r = reglagesDe(operation);
    document.querySelectorAll("[data-operation]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.operation === operation)));
    const titre = (id, quoi) => { $(id).replaceChildren("Chiffres ", nouveau("small", "", quoi)); };
    titre("lab-a", operation === "fois" ? "du 1er nombre" : "du résultat");
    titre("lab-b", operation === "fois" ? "du 2e nombre" : "du diviseur");
    $("val-a").textContent = r.a;
    $("val-b").textContent = r.b;
    $("val-limite").textContent = r.limite ? `${r.limite}\u00a0s` : "sans";
    document.querySelectorAll("[data-calculs]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.calculs) === r.calculs)));
    document.querySelectorAll("[data-pas]").forEach(b => { b.disabled = voisin(r, b.dataset.pas, Number(b.dataset.sens)) === null; });
    const ex = CORE.texteCalcul(CORE.calculDe(operation, EXEMPLES_A[r.a], EXEMPLES_B[r.b]));
    $("resume-reglages").replaceChildren(nouveau("span", "", "Par exemple "), nouveau("strong", "", ex));
    const tete = nouveau("span", "bg-tete", texteAToi());
    $("bg-det").replaceChildren(tete);
    $("vers-historique").hidden = PARCOURS.resume(parcours).seances === 0;
    ajusterEchelle();
  }
  function voisin(r, cle, sens) {
    if (cle === "limite") {
      // « sans » est après 60 s : plus on appuie sur +, plus on a de temps.
      const l = [...CORE.LIMITES.slice(1), 0];
      const i = l.indexOf(r.limite) + sens;
      return i >= 0 && i < l.length ? l[i] : null;
    }
    const v = r[cle] + sens;
    return v >= CORE.BORNES[cle].min && v <= CORE.BORNES[cle].max ? v : null;
  }
  document.querySelectorAll("[data-operation]").forEach(b => b.addEventListener("click", () => { operation = b.dataset.operation; changer(); }));
  document.querySelectorAll("[data-pas]").forEach(b => b.addEventListener("click", () => {
    const v = voisin(reglagesDe(operation), b.dataset.pas, Number(b.dataset.sens));
    if (v !== null) changer(b.dataset.pas, v);
  }));
  document.querySelectorAll("[data-calculs]").forEach(b => b.addEventListener("click", () => changer("calculs", Number(b.dataset.calculs))));

  function montrerEcran(nom) {
    ["reglages", "historique", "grades", "seance"].forEach(e => { $(`ecran-${e}`).hidden = e !== nom; });
    corps.classList.toggle("en-seance", nom === "seance");
    placerRepere();
    ajusterEchelle();
    window.scrollTo(0, 0);
  }
  function versReglages() {
    arreterTout();
    relire();
    montrerEcran("reglages");
    dessinerReglages();
    $("titre").focus({preventScroll: true});
  }

  // ------------------------------------------------------------- la séance
  const seance = {mode: "libre", operation: "fois", reglages: null, etape: 0, calculs: [], resultats: [], index: 0, phase: "aucune",
    reponse: "", id: 0, acquisAvant: 0, tempsFini: false, debut: 0, duree: 0, limite: 0, fin: 0, jeton: 0, image: 0, attente: 0};
  const rng = CORE.mulberry32((Math.random() * 4294967296) >>> 0);
  let veille = null;
  async function garderEcranAllume() {
    if (veille || !("wakeLock" in navigator)) return;
    try { veille = await navigator.wakeLock.request("screen"); veille.addEventListener("release", () => { veille = null; }); } catch (_) { veille = null; }
  }
  function arreterTout() {
    seance.jeton += 1;
    window.clearTimeout(seance.attente);
    window.cancelAnimationFrame(seance.image);
    seance.fin = 0;
    seance.limite = 0;
    seance.phase = "aucune";
    $("chrono-global").hidden = true;
    $("chrono").hidden = true;
    if (veille) { veille.release().catch(() => {}); veille = null; }
  }
  function montrerVue(nom) { ["jeu", "correction", "fin"].forEach(v => { $(`vue-${v}`).hidden = v !== nom; }); }

  // mode : « libre » (les réglages), « entrainement » ou « grade » (une étape).
  function demarrer(mode, numero = 0) {
    arreterTout();
    relire();
    const e = numero ? CORE.etape(numero) : null;
    seance.mode = mode;
    seance.etape = numero;
    seance.operation = e ? e.operation : operation;
    seance.reglages = e ? null : reglagesDe(operation);
    seance.calculs = e ? CORE.tirerEtape(numero, rng, mode === "entrainement" ? CORE.ENTRAINEMENT_CALCULS : undefined)
      : CORE.tirerSeance(operation, seance.reglages, rng);
    seance.resultats = [];
    seance.index = 0;
    seance.tempsFini = false;
    seance.duree = 0;
    seance.acquisAvant = PARCOURS.acquis(parcours, seance.operation);
    seance.id = PARCOURS.idLibre(parcours);
    seance.place = null;
    if (SUIVI) SUIVI.parcoursChange(seance, true);
    $("avis-parcours").hidden = true;
    $("envoi-fin").hidden = true;
    $("passer").hidden = !(mode === "grade" && e.feuille);
    $("rangee-valider").classList.toggle("avec-revoir", !$("passer").hidden);
    montrerEcran("seance");
    montrerVue("jeu");
    garderEcranAllume();
    preparerSon();
    decompter(3);
  }
  function texteCompte() { $("compte").textContent = `Calcul ${seance.index + 1} / ${seance.calculs.length}`; }
  // Le chiffre du décompte au centre EXACT de son rond (26/12/2026) : chaque
  // police pose ses chiffres un peu plus haut ou plus à gauche dans leur case
  // (Nunito, celle des ordinateurs sans Inter, de 2 px). On mesure l'encre du
  // chiffre dans la police affichée, et on décale d'autant.
  function centrerChiffre(rond, texte) {
    const chiffre = document.createElement("span");
    chiffre.className = "chiffre";
    chiffre.textContent = texte;
    rond.replaceChildren(chiffre);
    try {
      const style = window.getComputedStyle(rond);
      const taille = parseFloat(style.fontSize);
      const pinceau = document.createElement("canvas").getContext("2d");
      pinceau.font = `${style.fontWeight} ${taille}px ${style.fontFamily}`;
      const m = pinceau.measureText(texte);
      const ligne = (taille - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
      const dx = m.width / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
      const dy = taille / 2 - (ligne - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      if (Number.isFinite(dx) && Number.isFinite(dy)) chiffre.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
    } catch (e) { /* pas de mesure : le chiffre reste comme avant */ }
  }
  // Le décompte bipe, comme dans Anzan : trois notes graves, puis une aiguë au
  // premier calcul. Silence complet : le volume de l'appareil.
  let audio = null;
  function preparerSon() {
    try {
      const Contexte = window.AudioContext || window.webkitAudioContext;
      if (!audio && Contexte) audio = new Contexte();
      if (audio && audio.state === "suspended") audio.resume().catch(() => {});
    } catch (_) { audio = null; }
  }
  function bip(frequence) {
    if (!audio || audio.state !== "running") return;
    try {
      const t = audio.currentTime + 0.01;
      const note = audio.createOscillator();
      const volume = audio.createGain();
      note.frequency.value = frequence;
      volume.gain.setValueAtTime(0, t);
      volume.gain.linearRampToValueAtTime(0.22, t + 0.008);
      volume.gain.setValueAtTime(0.22, t + 0.07);
      volume.gain.linearRampToValueAtTime(0, t + 0.11);
      note.connect(volume).connect(audio.destination);
      note.start(t);
      note.stop(t + 0.12);
    } catch (_) { /* pas de son : tant pis */ }
  }
  function decompter(n) {
    seance.phase = "decompte";
    texteCompte();
    $("operation").hidden = true;
    $("zone-rep").hidden = true;
    $("vue-jeu").classList.remove("avec-reponse");
    $("decompte").hidden = false;
    centrerChiffre($("decompte"), String(n));
    bip(440);
    const jeton = seance.jeton;
    seance.attente = window.setTimeout(() => {
      if (jeton !== seance.jeton) return;
      if (n > 1) decompter(n - 1); else { $("decompte").hidden = true; if (seance.mode === "grade") lancerChronoTotal(); bip(880); poserCalcul(); }
    }, 800);
  }
  // Un seul chrono pour toute l'étape, jugé à l'heure : un onglet mis de côté
  // retrouve le bon temps.
  function lancerChronoTotal() {
    const total = CORE.etape(seance.etape).chrono * 1000;
    seance.fin = performance.now() + total;
    $("chrono-global-s").textContent = CORE.texteReste(total);
    $("chrono-global").hidden = false;
  }
  function battre() {
    const jeton = seance.jeton;
    window.cancelAnimationFrame(seance.image);
    const tic = () => {
      if (jeton !== seance.jeton) return;
      const t = performance.now();
      if (seance.fin) {
        $("chrono-global-s").textContent = CORE.texteReste(seance.fin - t);
        if (t >= seance.fin) { seance.tempsFini = true; finir(); return; }
      }
      if (seance.limite) {
        const reste = Math.max(0, seance.limite - t);
        $("chrono").style.setProperty("--reste", (reste / (seance.reglages.limite * 1000)).toFixed(4));
        $("chrono-s").textContent = Math.ceil(reste / 1000);
        if (!reste) { valider(true); return; }
      }
      if (seance.phase === "reponse") seance.image = window.requestAnimationFrame(tic);
    };
    if (seance.fin || seance.limite) seance.image = window.requestAnimationFrame(tic);
  }
  function poserCalcul() {
    const c = seance.calculs[seance.index];
    texteCompte();
    montrerVue("jeu");
    seance.reponse = "";
    seance.phase = "reponse";
    const op = $("operation");
    op.replaceChildren(nouveau("span", "", CORE.parPaquets(c.gauche)), nouveau("b", "", CORE.signe(c.operation)), nouveau("span", "", CORE.parPaquets(c.droite)));
    op.setAttribute("aria-label", `${c.gauche} ${c.operation === "divise" ? "divisé par" : "fois"} ${c.droite}`);
    op.hidden = false;
    $("zone-rep").hidden = false;
    $("vue-jeu").classList.add("avec-reponse");
    dessinerReponse();
    tailleOperation();
    seance.debut = performance.now();
    seance.limite = seance.mode === "libre" && seance.reglages.limite ? seance.debut + seance.reglages.limite * 1000 : 0;
    $("chrono").hidden = !seance.limite;
    battre();
  }
  // Le calcul sur une ligne, le plus gros possible, à la même taille pour
  // toute la série : rien ne saute d'un calcul au suivant.
  function tailleOperation() {
    const scene = $("scene");
    const longueur = Math.max(...seance.calculs.map(c => CORE.texteCalcul(c).length));
    const l = Math.max(120, scene.clientWidth - 24);
    const h = Math.max(60, scene.clientHeight);
    $("operation").style.fontSize = `${Math.floor(Math.min(l / (longueur * 0.6), h * 0.5, 104))}px`;
  }
  function dessinerReponse() {
    $("case").textContent = seance.reponse ? CORE.parPaquets(seance.reponse) : "";
    $("case").classList.toggle("vide", seance.reponse === "");
    $("valider").disabled = seance.reponse === "";
  }
  function touche(cle) {
    if (seance.phase !== "reponse") return;
    if (/^\d$/.test(cle)) {
      if (seance.reponse.length >= 8) return;
      seance.reponse = seance.reponse === "0" ? cle : seance.reponse + cle;
    } else seance.reponse = cle === "clear" ? "" : seance.reponse.slice(0, -1);
    dessinerReponse();
  }
  // Au téléphone, une touche agit dès que le doigt la touche (comme Anzan).
  function auToucher(bouton, action) {
    let toucheA = 0;
    bouton.addEventListener("pointerdown", e => { if (e.pointerType === "touch" && !bouton.disabled) { toucheA = Date.now(); action(); } });
    bouton.addEventListener("touchend", e => { if (toucheA && e.cancelable) e.preventDefault(); });
    bouton.addEventListener("click", e => {
      const meme = toucheA && Date.now() - toucheA < 1000 && e.detail !== 0;
      toucheA = 0;
      if (!meme) action();
    });
  }
  $("keypad").querySelectorAll("[data-key]").forEach(b => auToucher(b, () => touche(b.dataset.key)));
  auToucher($("valider"), () => valider(false));
  auToucher($("passer"), () => repondre({ecrit: "", juste: false, passe: true}));

  function valider(tempsEcoule) {
    if (seance.phase !== "reponse") return;
    if (!tempsEcoule && seance.limite && performance.now() >= seance.limite) tempsEcoule = true;
    if (!tempsEcoule && seance.reponse === "") return;
    const juste = !tempsEcoule && Number(seance.reponse) === seance.calculs[seance.index].resultat;
    repondre({ecrit: seance.reponse, juste, tempsEcoule});
  }
  function repondre(resultat) {
    if (seance.phase !== "reponse") return;
    // Une réponse arrivée après la fin du chrono ne compte pas.
    if (seance.fin && performance.now() >= seance.fin) { seance.tempsFini = true; finir(); return; }
    seance.duree += performance.now() - seance.debut;
    seance.limite = 0;
    seance.resultats.push({calcul: seance.calculs[seance.index], ...resultat});
    if (!noter()) return;
    if (seance.mode === "grade") { suivant(); return; }
    seance.phase = "correction";
    montrerCorrection(seance.resultats[seance.resultats.length - 1]);
  }
  // Faux si la séance s'arrête là : le professeur a changé le parcours.
  function noter() {
    relire();
    if (SUIVI && SUIVI.parcoursChange(seance)) {
      versReglages();
      $("avis-parcours").textContent = SUIVI.AVIS_CHANGE;
      $("avis-parcours").hidden = false;
      return false;
    }
    garder(PARCOURS.noterSeance(parcours, {...seance.place, id: seance.id, mode: seance.mode, operation: seance.operation, reglages: seance.reglages, etape: seance.etape,
      faits: seance.resultats.length, score: seance.resultats.filter(r => r.juste).length}));
    seance.place = seance.place || PARCOURS.placeDeId(parcours, seance.id);
    return true;
  }
  function suivant() {
    seance.index += 1;
    if (seance.index >= seance.calculs.length) finir(); else poserCalcul();
  }

  // --------------------------------------------------------- la correction
  function dessinerExplication(ou, calcul) {
    ou.replaceChildren(...CORE.expliquer(calcul).map(l => {
      const p = nouveau("p", "etape-calcul");
      p.append(nouveau("span", "", l.calcul));
      if (l.suite) { const suite = nouveau("strong", "", l.suite); suite.prepend(nouveau("span", "op", "→ ")); p.append(suite); }
      return p;
    }));
  }
  function montrerCorrection(r) {
    montrerVue("correction");
    const v = $("verdict");
    v.className = `verdict ${r.juste ? "ok" : "ko"}`;
    const egalite = nouveau("p", "egalite", `${CORE.texteCalcul(r.calcul)} =`);
    if (r.juste) {
      const ligne = nouveau("div", "juste");
      ligne.append(nouveau("span", "rond", "✓"), nouveau("span", "val", CORE.parPaquets(r.calcul.resultat)), nouveau("span", "lecteur", "Juste"));
      v.replaceChildren(egalite, ligne);
    } else {
      const titre = nouveau("div", "titre");
      titre.append(nouveau("span", "rond", r.tempsEcoule ? "⏱" : "✗"), r.tempsEcoule ? "Temps écoulé" : "Pas tout à fait");
      v.replaceChildren(titre, egalite, nouveau("div", "val", CORE.parPaquets(r.calcul.resultat)));
      if (r.ecrit) {
        const ecrit = nouveau("div", "ecrit", "Tu as écrit ");
        ecrit.append(nouveau(r.tempsEcoule && Number(r.ecrit) === r.calcul.resultat ? "span" : "s", "", CORE.parPaquets(r.ecrit)));
        v.append(ecrit);
      }
    }
    dessinerExplication($("suite"), r.calcul);
    $("bloc-calcul").hidden = !$("suite").childNodes.length;
    replier(r.juste); // une erreur montre tout de suite comment faire
    $("suivant").textContent = seance.index + 1 >= seance.calculs.length ? "Fin de la séance →" : "Calcul suivant →";
    const reste = seance.calculs.length - seance.index - 1;
    $("encore").textContent = reste ? `Encore ${reste}\u00a0calcul${reste > 1 ? "s" : ""}` : "";
  }
  function replier(oui) {
    $("suite").hidden = oui;
    $("voir-calcul").setAttribute("aria-expanded", String(!oui));
    $("voir-calcul-fleche").textContent = oui ? "▾" : "▴";
  }
  $("voir-calcul").addEventListener("click", () => replier(!$("suite").hidden));
  $("suivant").addEventListener("click", () => { if (seance.phase === "correction") suivant(); });

  // ------------------------------------------------------------ le bilan
  function finir() {
    arreterTout();
    seance.phase = "fin";
    montrerVue("fin");
    const justes = seance.resultats.filter(r => r.juste).length;
    const faits = seance.resultats.length;
    const prevus = seance.calculs.length;
    $("compte").textContent = faits < prevus && !seance.tempsFini ? "Séance arrêtée" : "Séance terminée";
    const passage = seance.mode === "grade";
    $("fin-grade").hidden = !passage;
    $("vue-fin").classList.toggle("passage", passage);
    const note = (el, total) => el.replaceChildren(String(justes), nouveau("small", "", ` / ${total}`));
    note($("score"), faits || prevus);
    const e = seance.etape ? CORE.etape(seance.etape) : null;
    $("tag-fin").textContent = `${CORE.signe(seance.operation)} ${e ? `${CORE.nomGrade(e.grade)} · entraînement` : CORE.texteReglages(seance.operation, seance.reglages)}${faits < prevus ? ` · arrêtée à ${faits} sur ${prevus}` : ""}`;
    // Le temps mis, corrections non comprises, et celui de l'examen.
    const secondes = Math.max(1, Math.round(seance.duree / 1000));
    $("fin-temps").hidden = passage || !faits;
    $("fin-temps").textContent = `⏱ ${CORE.texteChrono(secondes)} pour ${faits}\u00a0calcul${faits > 1 ? "s" : ""}${e && !e.feuille ? `. À l’examen : ${CORE.texteChrono(Math.round(e.chrono * faits / e.calculs))}.` : ""}`;
    dessinerListe($("liste"));
    $("liste").hidden = passage;
    $("vers-reglages").textContent = seance.mode === "libre" ? "Réglages" : "Le grade";
    if (passage) dessinerFinGrade(justes, faits, e);
    majEnvoi();
  }
  function dessinerListe(liste) {
    liste.replaceChildren(...seance.resultats.map((r, i) => {
      const li = nouveau("li", "item");
      const ligne = nouveau("div", "ligne-item");
      const texte = nouveau("span", "r");
      if (r.ecrit && !r.juste) texte.append(nouveau("s", "", CORE.parPaquets(r.ecrit)));
      texte.append(`${CORE.texteCalcul(r.calcul)} = ${CORE.parPaquets(r.calcul.resultat)}`);
      const voir = nouveau("button", "voir", "Voir");
      voir.type = "button";
      voir.setAttribute("aria-expanded", "false");
      const suite = nouveau("div", "suite etapes-calcul");
      suite.hidden = true;
      voir.addEventListener("click", () => {
        if (!suite.childNodes.length) dessinerExplication(suite, r.calcul);
        suite.hidden = !suite.hidden;
        voir.setAttribute("aria-expanded", String(!suite.hidden));
        voir.textContent = suite.hidden ? "Voir" : "Cacher";
      });
      const m = nouveau("span", `m ${r.juste ? "v" : "x"}`, r.juste ? "✓" : (r.passe ? "–" : "✗"));
      m.setAttribute("aria-label", r.juste ? "juste" : (r.passe ? "passé" : "faux"));
      m.setAttribute("role", "img");
      ligne.append(nouveau("span", "n", String(i + 1)), m, texte);
      if (!r.juste && CORE.expliquer(r.calcul).length) ligne.append(voir);
      li.append(ligne, suite);
      return li;
    }));
  }
  let actionsFin = [null, null];
  function dessinerFinGrade(justes, faits, e) {
    const verdict = CORE.verdict(e.numero, faits, justes);
    const etapes = CORE.etapesDuGrade(e.grade);
    const reussi = verdict === "reussi";
    const gradeGagne = reussi && e === etapes[etapes.length - 1];
    const bloc = $("fin-grade");
    bloc.classList.toggle("reussi", gradeGagne);
    bloc.classList.toggle("avec-carte", gradeGagne);
    $("vue-fin").classList.toggle("avec-carte", gradeGagne);
    $("fin-grade-emoji").hidden = gradeGagne || reussi;
    $("fin-grade-emoji").textContent = verdict === "presque" ? "💪" : "🌱";
    const pips = $("fin-grade-pips");
    pips.hidden = !reussi || gradeGagne;
    pips.replaceChildren(...etapes.flatMap((x, i) => {
      const faite = x.numero <= e.numero;
      const rond = nouveau("i", faite ? "faite" : "", faite ? "✓" : String(x.rang));
      return i ? [nouveau("b", faite ? "faite" : ""), rond] : [rond];
    }));
    $("fin-grade-titre").textContent = gradeGagne ? `${CORE.nomGrade(e.grade)} réussi !` : reussi ? "Étape réussie !" : verdict === "presque" ? "Presque !" : "Pas encore";
    const carte = $("fin-grade-carte");
    carte.hidden = !gradeGagne;
    carte.replaceChildren(...(gradeGagne ? [grandeEstampe(e.grade)] : []));
    $("fin-grade-score").replaceChildren(String(justes), nouveau("small", "", ` / ${e.calculs}`));
    const points = $("fin-grade-points");
    points.classList.toggle("soixante", e.calculs > 10);
    points.replaceChildren(...Array.from({length: e.calculs}, (_, i) => nouveau("i", !seance.resultats[i] ? "rien" : seance.resultats[i].juste ? "" : seance.resultats[i].passe ? "rien" : "x")));
    const suivante = CORE.ETAPES[e.operation].find(x => x.numero > e.numero) || null;
    const neuf = reussi && e.numero > seance.acquisAvant;
    $("fin-grade-ouvert").hidden = !(neuf && suivante);
    if (suivante) $("fin-grade-ouvert").textContent = suivante.grade === e.grade ? `🔓 L’étape ${suivante.rang} est ouverte` : `🔓 Le ${CORE.nomGrade(suivante.grade)} est ouvert`;
    const sous = [];
    if (seance.tempsFini && !reussi) sous.push("Temps écoulé.");
    if (!reussi) sous.push(faits < e.calculs && justes >= e.seuil ? "Il fallait aller au bout." : `Il faut ${e.seuil}\u00a0justes.`);
    $("fin-grade-sous").hidden = !sous.length;
    $("fin-grade-sous").textContent = sous.join(" ");
    const a = $("fin-grade-a");
    const b = $("fin-grade-b");
    if (reussi) {
      a.textContent = "Les grades";
      actionsFin = [() => versGrades(0, 0, e.grade), () => (suivante ? versGrades(suivante.grade, suivante.numero) : versGrades(0, 0, e.grade))];
      b.textContent = suivante ? (suivante.grade === e.grade ? `Étape ${suivante.rang} →` : `${CORE.nomGrade(suivante.grade)} →`) : "Terminé";
    } else {
      a.textContent = "🎯 M’entraîner";
      b.textContent = "Retenter";
      actionsFin = [() => demarrer("entrainement", e.numero), () => demarrer("grade", e.numero)];
    }
    $("fin-grade-calculs").hidden = !faits;
    $("fin-grade-calculs").setAttribute("aria-expanded", "false");
    $("fin-grade-calculs").textContent = "Voir mes calculs";
  }
  $("fin-grade-a").addEventListener("click", () => actionsFin[0] && actionsFin[0]());
  $("fin-grade-b").addEventListener("click", () => actionsFin[1] && actionsFin[1]());
  $("fin-grade-calculs").addEventListener("click", () => {
    const ouvrir = $("liste").hidden;
    $("liste").hidden = !ouvrir;
    $("fin-grade-calculs").setAttribute("aria-expanded", String(ouvrir));
    $("fin-grade-calculs").textContent = ouvrir ? "Cacher mes calculs" : "Voir mes calculs";
  });
  const quitter = () => (seance.mode === "libre" ? versReglages() : versGrades(CORE.etape(seance.etape).grade, seance.etape));
  $("vers-reglages").addEventListener("click", quitter);
  $("rejouer").addEventListener("click", () => demarrer(seance.mode, seance.etape));
  $("partir").addEventListener("click", () => demarrer("libre"));
  $("retour").addEventListener("click", () => { if (seance.phase === "fin" || !seance.resultats.length) quitter(); else finir(); });

  // Le clavier de l'ordinateur. Un bouton atteint avec Tab garde son Entrée.
  let parPointeur = null;
  document.addEventListener("pointerdown", e => { parPointeur = e.target.closest ? e.target.closest("button, a") : null; }, true);
  document.addEventListener("keydown", e => {
    if (e.key === "Tab") parPointeur = null;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const bouton = e.target.closest ? e.target.closest("button, a") : null;
    if (e.key === "Enter" && bouton && bouton !== parPointeur) return;
    if (seance.phase === "reponse") {
      const cle = /^\d$/.test(e.key) ? e.key : {Backspace: "backspace", Delete: "clear"}[e.key];
      if (cle) { e.preventDefault(); touche(cle); } else if (e.key === "Enter") { e.preventDefault(); if (!e.repeat) valider(false); }
    } else if (seance.phase === "correction" && e.key === "Enter") { e.preventDefault(); if (!e.repeat) suivant(); }
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && corps.classList.contains("en-seance") && seance.phase !== "fin") garderEcranAllume();
  });

  // ------------------------------------------------------------- les grades
  let groupe = -1;
  let ficheGrade = 0;
  let ficheEtape = 0;
  const etat = o => CORE.etat(o, PARCOURS.acquis(parcours, o), VISITE);
  const groupeDe = n => CORE.GROUPES.findIndex(g => CORE.rangDuGrade(n) <= g.fin);
  function texteAToi() {
    const g = etat(operation).find(x => x.actuel);
    if (!g) return "Tous réussis !";
    const e = g.etapes.find(x => !x.reussie);
    return `À toi : ${CORE.nomGrade(g.numero)}${g.etapes.length > 1 ? `, étape ${e.rang} sur ${g.etapes.length}` : ""}`;
  }
  // L'estampe d'un grade : papier crème, nom japonais, sceau rouge si réussi.
  function estampe(n, classe, reussi, part = 0) {
    const jp = CORE.nomJaponais(n);
    const el = nouveau("span", `es ${classe}${jp.length > 2 ? " long" : ""}${CORE.estDan(n) ? " dan" : ""}${reussi ? "" : " grisee"}`);
    el.setAttribute("aria-hidden", "true");
    const texte = nouveau("span", "es-jp", jp);
    if (!reussi && part) { el.classList.add("partielle"); el.style.setProperty("--encre", `color-mix(in srgb, #143451 ${Math.round(part * 100)}%, #a3b1ba)`); }
    el.append(texte);
    if (reussi) el.append(nouveau("span", "gr-sceau", "合"));
    return el;
  }
  function grandeEstampe(n) {
    const jp = CORE.nomJaponais(n);
    const el = nouveau("div", `es grande${jp.length > 2 ? " long" : ""}${CORE.estDan(n) ? " dan" : ""}`);
    el.append(nouveau("span", "es-jp", jp), nouveau("span", "es-sceau", "合"), nouveau("p", "es-fr", `${CORE.signe(CORE.operationDuGrade(n))} ${CORE.nomGrade(n)}`));
    return el;
  }
  function detail(g) {
    const reste = g.etapes.find(e => !e.reussie);
    const n = g.etapes.length;
    if (g.actuel && n > 1) return `Étape ${reste.rang} sur ${n} · ${CORE.texteEtape(reste.numero)}`;
    const derniere = CORE.texteEtape(g.etapes[n - 1].numero);
    return n > 1 ? `${derniere} · ${n}\u00a0étapes` : derniere;
  }
  function dessinerGrades() {
    const liste = etat(operation);
    const actuel = liste.find(g => g.actuel);
    if (groupe < 0) groupe = actuel ? groupeDe(actuel.numero) : CORE.GROUPES.length - 1;
    const decalage = operation === "divise" ? CORE.NB_GRADES : 0;
    const NOTES = ["Pour s’échauffer, avant l’épreuve japonaise.", "Les nombres de l’épreuve japonaise.", "La feuille de l’épreuve japonaise : 60 calculs en 3 min."];
    $("grades-compte").textContent = `${VISITE ? "👁 Visite : tout est ouvert, rien n’est enregistré. " : ""}${NOTES[groupe]}`;
    $("grades-groupes").replaceChildren(...CORE.GROUPES.map((g, i) => {
      const b = nouveau("button", "option", g.nom);
      b.type = "button";
      b.setAttribute("aria-pressed", String(i === groupe));
      b.append(nouveau("small", "", `${CORE.nomGrade(g.debut)} → ${CORE.nomGrade(g.fin)}`));
      b.addEventListener("click", () => { groupe = i; dessinerGrades(); ajusterEchelle(); $("grades-groupes").children[i].focus({preventScroll: true}); });
      return b;
    }));
    const {debut, fin} = CORE.GROUPES[groupe];
    $("grades-liste").replaceChildren(...liste.filter(g => g.numero - decalage >= debut && g.numero - decalage <= fin).map(g => {
      const statut = g.reussi ? "reussi" : g.actuel ? "actuel" : g.ouvert ? "ouvert" : "ferme";
      const li = nouveau("li", `gr-item ${statut}`);
      const ligne = nouveau(g.ouvert ? "button" : "div", "gr-ligne");
      if (g.ouvert) { ligne.type = "button"; ligne.dataset.grade = g.numero; ligne.addEventListener("click", () => versGrades(g.numero)); }
      const nom = nouveau("span", "gr-nom", g.nom);
      nom.setAttribute("data-jp", CORE.nomJaponais(g.numero));
      const milieu = nouveau("span");
      milieu.append(nom, nouveau("span", "gr-det", detail(g)));
      const droite = nouveau("span", "gr-droite");
      if (g.reussi) droite.append("✓", nouveau("small", "", "réussi"));
      else if (g.ouvert) droite.append(nouveau("span", "gr-passer", g.actuel ? "À toi ▶" : "Voir ▶"));
      else droite.append(nouveau("span", "lecteur", "fermé"));
      const place = nouveau("span");
      ligne.append(place, milieu, droite);
      li.append(ligne, g.ouvert ? estampe(g.numero, "gr-carte", g.reussi, g.etapes.filter(e => e.reussie).length / g.etapes.length) : nouveau("span", "gr-carte vide", "🔒"));
      return li;
    }));
  }
  function dessinerFiche() {
    const g = etat(operation).find(x => x.numero === ficheGrade);
    if (!g.etapes.some(e => e.numero === ficheEtape && e.ouverte)) ficheEtape = (g.etapes.find(e => !e.reussie && e.ouverte) || g.etapes[0]).numero;
    const e = CORE.etape(ficheEtape);
    $("fiche-niveau").textContent = `${NOM_OPERATION[operation]} · grade ${CORE.rangDuGrade(ficheGrade)} sur ${CORE.NB_GRADES}`;
    const onglets = $("fiche-etapes");
    const n = g.etapes.length;
    onglets.hidden = n < 2;
    onglets.style.setProperty("--etapes", n);
    onglets.classList.toggle("serre", n > 3);
    onglets.replaceChildren(...g.etapes.map(x => {
      const b = nouveau("button", `option${x.reussie ? " reussie" : ""}`, `Étape ${x.rang}`);
      b.type = "button";
      b.setAttribute("aria-pressed", String(x.numero === ficheEtape));
      b.setAttribute("aria-label", `Étape ${x.rang}, ${x.reussie ? "réussie" : x.ouverte ? "à toi" : "fermée"}`);
      b.disabled = !x.ouverte;
      b.append(nouveau("small", "", x.reussie ? (n > 3 ? "✓" : "✓ réussie") : x.ouverte ? "à toi" : "🔒"));
      b.addEventListener("click", () => { ficheEtape = x.numero; dessinerFiche(); ajusterEchelle(); onglets.querySelector('[aria-pressed="true"]').focus({preventScroll: true}); });
      return b;
    }));
    $("fiche-regles").replaceChildren(...CORE.reglesEtape(ficheEtape).map(([fort, texte]) => {
      const li = nouveau("li");
      li.append(nouveau("b", fort.length > 11 ? "long" : "", fort), nouveau("span", "", texte));
      return li;
    }));
    $("fiche-conseil").hidden = !e.feuille;
    if (e.feuille) {
      const erreurs = e.calculs - e.seuil;
      $("fiche-conseil").textContent = erreurs > 2
        ? `C’est normal de ne pas finir : ${e.seuil}\u00a0calculs justes suffisent. Tu peux passer un calcul trop long.`
        : `Ici, il faut presque toute la feuille : ${erreurs}\u00a0erreurs permises.`;
    }
    $("fiche-carte-place").replaceChildren(estampe(ficheGrade, "fiche-carte", g.reussi, g.etapes.filter(x => x.reussie).length / n));
  }
  function versGrades(n, etapeChoisie = 0, revenir = 0) {
    arreterTout();
    relire();
    const quittee = revenir || ficheGrade;
    ficheGrade = n;
    ficheEtape = etapeChoisie;
    if (n) { operation = CORE.operationDuGrade(n); groupe = groupeDe(n); }
    $("grades-liste-vue").hidden = Boolean(n);
    $("grades-fiche-vue").hidden = !n;
    $("grades-eyebrow").textContent = `Les grades · ${CORE.signe(operation)} ${NOM_OPERATION[operation]}`;
    $("grades-titre").textContent = n ? CORE.nomGrade(n) : "Les grades";
    $("grades-titre").setAttribute("data-jp", n ? CORE.nomJaponais(n) : "");
    $("grades-retour").setAttribute("aria-label", n ? "Retour aux grades" : "Retour aux réglages");
    $("grades-retour").title = n ? "Les grades" : "Réglages";
    if (n) dessinerFiche(); else dessinerGrades();
    montrerEcran("grades");
    if (!n) montrerLaLigne(quittee);
    $("grades-titre").focus({preventScroll: true});
  }
  // Au téléphone, la liste s'ouvre sur le grade à passer.
  function montrerLaLigne(n) {
    const liste = $("grades-liste");
    const ligne = (n && liste.querySelector(`[data-grade="${n}"]`)) || liste.querySelector(".gr-item.actuel");
    if (!ligne) return;
    const r = ligne.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 12) window.scrollTo(0, Math.max(0, r.top + r.height / 2 - window.innerHeight / 2));
  }
  $("vers-grades").addEventListener("click", () => { groupe = -1; ficheGrade = 0; versGrades(0); });
  $("grades-retour").addEventListener("click", () => (ficheGrade ? versGrades(0) : versReglages()));
  $("fiche-entrainer").addEventListener("click", () => demarrer("entrainement", ficheEtape));
  $("fiche-passer").addEventListener("click", () => demarrer("grade", ficheEtape));

  // ----------------------------------------------------------- l'historique
  const PAR_PAGE = 10;
  let montrees = PAR_PAGE;
  const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  function dessinerHistorique() {
    const h = PARCOURS.historique(parcours);
    $("historique-compte").textContent = PARCOURS.texteResume(PARCOURS.resume(parcours)) || "Aucune séance pour l’instant.";
    $("historique-liste").hidden = !h.length;
    // L'élève à code ne peut rien effacer (comme dans Anzan).
    $("historique-effacer").hidden = !h.length || modeEleve();
    $("historique-confirm").hidden = true;
    $("historique-liste").replaceChildren(...h.slice(0, montrees).map(x => {
      const li = nouveau("li", "hist-item");
      const [, m, j] = x.jour.split("-").map(Number);
      const milieu = nouveau("span");
      const e = x.etape ? CORE.etape(x.etape) : null;
      const titre = !e ? NOM_OPERATION[x.operation] : `${CORE.nomGrade(e.grade)}${CORE.etapesDuGrade(e.grade).length > 1 ? `, étape ${e.rang}` : ""}`;
      milieu.append(nouveau("span", "hist-mode", `${CORE.signe(x.operation)} ${titre}`),
        nouveau("span", "hist-reglages", e ? `${x.mode === "grade" ? "passage" : "entraînement"} · ${CORE.texteEtape(x.etape)}` : `${CORE.texteReglages(x.operation, x.reglages)} · ${CORE.texteLimite(x.reglages.limite)}`));
      const score = nouveau("span", "hist-score", `${x.score}/${x.mode === "grade" ? x.calculs : x.faits}`);
      if (e && x.mode === "grade" && CORE.verdict(x.etape, x.faits, x.score) === "reussi") score.append(nouveau("small", "reussie", "réussie ✓"));
      else if (x.arretee) score.append(nouveau("small", "", "arrêtée"));
      li.append(nouveau("span", "hist-jour", `${j === 1 ? "1er" : j} ${MOIS[m - 1]}`), milieu, score);
      return li;
    }));
    $("historique-plus").hidden = h.length <= montrees;
  }
  $("vers-historique").addEventListener("click", () => { montrees = PAR_PAGE; relire(); dessinerHistorique(); montrerEcran("historique"); $("historique-titre").focus({preventScroll: true}); });
  $("historique-retour").addEventListener("click", versReglages);
  $("historique-plus").addEventListener("click", () => { montrees += PAR_PAGE; dessinerHistorique(); });
  $("historique-effacer").addEventListener("click", () => { $("historique-effacer").hidden = true; $("historique-confirm").hidden = false; $("historique-confirm-non").focus(); });
  $("historique-confirm-non").addEventListener("click", dessinerHistorique);
  $("historique-confirm-oui").addEventListener("click", () => { if (modeEleve()) return; relire(); garder(PARCOURS.effacer(parcours)); versReglages(); });

  // ------------------------------------------------- plein écran et tailles
  (function pleinEcran() {
    const boutons = [...document.querySelectorAll("[data-fullscreen-toggle]")];
    const natif = () => document.fullscreenElement || document.webkitFullscreenElement;
    const sync = () => {
      const actif = Boolean(natif()) || racine.classList.contains("fullscreen-fallback");
      corps.classList.toggle("fullscreen-active", actif);
      boutons.forEach(b => {
        b.setAttribute("aria-pressed", String(actif));
        b.setAttribute("aria-label", actif ? "Quitter le plein écran" : "Passer en plein écran");
        b.title = actif ? "Quitter le plein écran" : "Plein écran";
      });
      redimensionner();
    };
    const basculer = async () => {
      if (natif() || racine.classList.contains("fullscreen-fallback")) {
        racine.classList.remove("fullscreen-fallback");
        const sortir = document.exitFullscreen || document.webkitExitFullscreen;
        if (natif() && sortir) { try { await sortir.call(document); } catch (_) { /* rien */ } }
      } else {
        const entrer = racine.requestFullscreen || racine.webkitRequestFullscreen;
        try { if (!entrer) throw new Error("repli"); await entrer.call(racine); } catch (_) { racine.classList.add("fullscreen-fallback"); }
      }
      sync();
    };
    boutons.forEach(b => b.addEventListener("click", basculer));
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    document.addEventListener("keydown", e => { if (e.key === "Escape" && racine.classList.contains("fullscreen-fallback")) basculer(); });
  })();
  // Au téléphone, le menu s'étire jusqu'au bas de la zone visible (48 px au plus).
  function etirerMenu() {
    racine.style.setProperty("--t-extra", "0px");
    if (!window.matchMedia("(max-width: 620px)").matches || $("ecran-reglages").hidden) return;
    const libre = $("sonde-hauteur").offsetHeight - 8 - ($("panel").getBoundingClientRect().bottom + window.scrollY);
    if (libre > 1) racine.style.setProperty("--t-extra", `${Math.min(48, Math.floor(libre))}px`);
  }
  // Sur ordinateur, le cadre tient entier dans la fenêtre (réduit à × 0,75 au plus).
  function ajusterEchelle() {
    racine.style.setProperty("--echelle", "1");
    if (window.innerWidth < 1024 || corps.classList.contains("en-seance")) { etirerMenu(); return; }
    corps.classList.add("mesure-cadre");
    const tient = z => { racine.style.setProperty("--echelle", z.toFixed(3)); return corps.offsetHeight <= window.innerHeight; };
    let z = 1;
    while (z > 0.75 && !tient(z)) z -= 0.01;
    corps.classList.remove("mesure-cadre");
    racine.style.setProperty("--echelle", Math.max(0.75, z).toFixed(3));
  }
  function redimensionner() { ajusterEchelle(); if (seance.phase === "reponse") tailleOperation(); }
  window.addEventListener("resize", redimensionner);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redimensionner);

  // ----------------------------------------------- ce que voit l'élève à code
  // La ligne « ● Suivi · prénom · classe » vit sous le titre de l'écran affiché.
  function placerRepere() {
    const ecran = ["historique", "grades"].map(e => $(`ecran-${e}`)).find(e => !e.hidden) || $("ecran-reglages");
    const haut = ecran.querySelector(".cadre-haut");
    if (haut.nextElementSibling !== $("suivi-repere")) haut.after($("suivi-repere"));
  }
  function majSuivi() {
    if (!SUIVI) return;
    const eleve = modeEleve();
    racine.classList.toggle("suivi-eleve", eleve);
    if (eleve) {
      $("lien-retour").href = SUIVI.adresseEspace();
      $("lien-retour").setAttribute("aria-label", "Retour à mon espace");
      $("lien-retour").title = "Mon espace";
    }
    SUIVI.dessinerBloc($("suivi-repere"));
    placerRepere();
    // pastilleHtml échappe elle-même le prénom (flash_anzan_suivi.js).
    const pastille = eleve ? SUIVI.pastilleHtml() : "";
    if ($("suivi-pastille-slot").dataset.html !== pastille) {
      $("suivi-pastille-slot").dataset.html = pastille;
      $("suivi-pastille-slot").innerHTML = pastille;
    }
    majEnvoi();
  }
  // « Envoyé à ton professeur », seulement quand c'est vrai.
  function majEnvoi() {
    const envoi = $("envoi-fin");
    envoi.hidden = true;
    if (!suiviActif() || seance.phase !== "fin" || !seance.resultats.length || !PARCOURS.placeDeId(SUIVI.client.parcours, seance.id)) return;
    const e = SUIVI.client.etatRepere();
    if (e.etat === "ok" && SUIVI.client.sync.dirty) return; // en route
    envoi.className = `envoi${e.etat === "detache" ? " detache" : e.etat === "ok" ? "" : " hors-ligne"}`;
    envoi.textContent = e.etat === "ok" ? "Envoyé à ton professeur" : e.texte;
    envoi.hidden = false;
  }
  // Le compte a changé sans geste d'ici (autre appareil, billet échangé) :
  // jamais en pleine séance, le client attend.
  function surParcoursChange() {
    if (!SUIVI || corps.classList.contains("en-seance")) return;
    // Un autre élève, ou le visiteur : on repart de SA case, sans rien mêler.
    parcours = PARCOURS.creer();
    relire();
    if (!$("ecran-reglages").hidden) { operation = parcours.reglages.operation || operation; dessinerReglages(); }
    else if (!$("ecran-grades").hidden) { if (ficheGrade) dessinerFiche(); else dessinerGrades(); ajusterEchelle(); }
    else if (!$("ecran-historique").hidden) dessinerHistorique();
  }

  dessinerReglages();
  if (SUIVI && (SUIVI.attente() || SUIVI.actif())) {
    majSuivi();
    SUIVI.lancer();
    // On montre les réglages quand on sait qui entre — six secondes au plus.
    Promise.race([SUIVI.client.pret(), new Promise(suite => window.setTimeout(suite, 6000))]).then(() => {
      racine.classList.remove("suivi-attente");
      surParcoursChange();
      majSuivi();
    });
  }
})();
