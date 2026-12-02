/* maths&go — Évaluations nationales : déroulé d'un test (accueil, passation sans aide, bilan).
   Aucune donnée ne sort de l'appareil : le dernier résultat est gardé dans le navigateur seulement. */
(function () {
  "use strict";
  const { hasard, construire, typo } = window.EN;
  // Interrupteur unique des boutons « Je m'entraîne » du bilan. Éteint tant que les automatismes et les cours
  // vers lesquels ils mènent ne sont pas prêts ; chaque question garde son champ `entrainement` pour le jour où on le rallume.
  const ENTRAINEMENT_VISIBLE = false;
  const params = new URLSearchParams(location.search);
  // Lot EN11 : un test masqué dans reglages.js (EN_REGLAGES.masques) se comporte comme un sujet inconnu.
  const masques = (window.EN_REGLAGES && window.EN_REGLAGES.masques) || [];
  const sujet = masques.includes(params.get("sujet")) ? null : window.EN_SUJETS[params.get("sujet")];
  // Lot EN-A1 : sans sujet connu, on va à l'accueil de l'appli (le choix de la classe et du test).
  if (!sujet) { location.replace("./"); return; }
  const vueProf = params.get("prof") === "1";
  const $ = (s) => document.querySelector(s);
  const CLE = "mathsgo-en-" + sujet.id;
  // Un test sans sujet jumeau (lot EN9, Résolution de problèmes : la variété se décidera problème par problème) n'affiche
  // ni « Un sujet jumeau » ni « Refaire mes questions ratées » : refaire le même sujet après avoir vu le bilan n'apprend rien.
  const avecJumeaux = sujet.jumeaux !== false;

  // graine : écrit les questions (1 pour le sujet officiel) ; ordre (lot EN-M) : range les questions et les réponses de ce
  // passage (un nouveau à chaque passage, sujets officiels compris). items est dans l'ordre de passage.
  let passation = null; // { type, officiel, graine, ordre, items:[{q, t, g, choix(ordre affiché)}], reponses:[], debut, i }
  let minuteur = null;
  // Réponse tapée sur le pavé (lot EN8a, saisie.js) : la question en cours, ou null.
  let saisieEnCours = null;
  const fermerSaisie = () => { if (saisieEnCours) saisieEnCours.fermer(); saisieEnCours = null; };

  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || "null"); } catch (e) { return null; } };
  const ecrire = (v) => { try { localStorage.setItem(CLE, JSON.stringify(v)); } catch (e) { /* stockage indisponible : tant pis */ } };
  const nouvelleGraine = () => 1 + Math.floor(Math.random() * 2147483646);
  // Sujets officiels jouables ; un sujet sans liste n'a que son sujet le plus récent.
  const officiels = sujet.officiels || [{ cle: String(sujet.annee), annee: sujet.annee, titre: `Le sujet officiel ${sujet.annee}`, detail: "" }];
  // Repères d'un passage : ceux de son sujet officiel ; un sujet généré prend ceux du sujet officiel le plus récent.
  const seuilsDe = (officiel) => (officiel && officiel.seuils) || sujet.seuils;
  const groupe = (score, seuils) => {
    const s = seuils.find((x) => score <= x.max) || seuils[seuils.length - 1];
    return { nom: s.nom, rang: seuils.indexOf(s) };
  };
  const duree = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`; };

  function montrer(id) {
    for (const v of ["#accueil", "#passe", "#bilan"]) $(v).hidden = v !== id;
    document.body.classList.toggle("en-passation", id === "#passe");
    document.body.classList.toggle("sur-accueil", id === "#accueil");
    window.scrollTo(0, 0);
  }

  // ---------- Accueil ----------
  // Lot EN-A1 : les textes de l'écran du choix ne se coupent pas n'importe où — guillemets collés à leur mot, mois et
  // année, « 15 / 22 », un petit mot (à, de, en…) collé à ce qui le suit, un tiret jamais en début de ligne.
  const NB = "\u00a0";
  const colle = (s) => String(s)
    .replace(/« /g, "«" + NB).replace(/ »/g, NB + "»")
    .replace(/(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre) (\d{4})/g, "$1" + NB + "$2")
    .replace(/(\d) \/ (\d)/g, "$1" + NB + "/" + NB + "$2")
    .replace(/(^|[\s(])(à|de|en|le|la|un|une|et) (?=\S)/g, "$1$2" + NB)
    .replace(/ — /g, NB + "— ");
  function accueil() {
    clearInterval(minuteur);
    calculatrice.question(false);
    fermerSaisie();
    $("#niveau").textContent = `${sujet.famille || "Évaluation nationale"} · ${sujet.niveau}`;
    // Lot EN-A1 : la flèche ramène à la liste des tests de la classe, sur l'accueil de l'appli.
    $("#retour").href = `./?niveau=${encodeURIComponent(sujet.niveau)}`;
    $("#retour").setAttribute("aria-label", `Retour aux tests de ${sujet.niveau}`);
    $("#retour-texte").textContent = sujet.niveau;
    $("#titre").textContent = sujet.titre;
    $("#descriptif").textContent = colle(`${sujet.questions.length} questions · ${sujet.consignes}`);
    $("#officiels").innerHTML = officiels.map((o, k) => `<button class="carte officiel" type="button" data-officiel="${k}">
            <span class="ico" aria-hidden="true">📄</span>
            <span><strong>${colle(o.titre)}</strong>${o.detail ? `<small>${colle(o.detail)}</small>` : ""}</span>
            <span class="go">Commencer</span>
          </button>`).join("");
    $("#officiels").querySelectorAll("[data-officiel]").forEach((b) => b.addEventListener("click", () => lancer("officiel", null, officiels[Number(b.dataset.officiel)])));
    $("#lancer-jumeau").hidden = !avecJumeaux;
    grilleProf();
    // Lot EN11 : un test qui ne vient pas d'Eduscol (le test de l'académie) donne sa source tel quel, sans lien ni licence.
    $("#source").innerHTML = sujet.sourceHtml ? colle(sujet.sourceHtml)
      : `Questions : ${colle(sujet.source.replace(/(, Eduscol)?, licence Etalab 2\.0\.?$/, ""))} — <a href="${sujet.lienSource}" target="_blank" rel="noopener">Eduscol</a>, licence Etalab 2.0.`;
    const dernier = lire();
    // Lot EN-A1 : les questions ratées du dernier sujet (celles qui existent encore dans le test) se refont depuis cet
    // écran, en version jumelle ; la carte remplace alors la ligne « Ton dernier sujet ». Pas de jumeaux : pas de carte.
    const rates = dernier && Array.isArray(dernier.rates) ? dernier.rates.filter((n) => sujet.questions.some((q) => q.num === n)) : [];
    const carteRates = avecJumeaux && rates.length > 0;
    $("#dernier").hidden = !dernier || carteRates;
    $("#refaire-accueil").hidden = !carteRates;
    if (dernier) {
      // Un sujet officiel peut avoir un nom court (4e Géométrie : « exercice 7 : l'étagère ») ; sans repères, pas de groupe.
      const o = officiels.find((x) => x.cle === dernier.officiel);
      const quoi = dernier.type !== "officiel" ? "jumeau" : o && o.court ? o.court : officiels.length > 1 && dernier.officiel ? "officiel " + dernier.officiel.replace("-", " et ") : "officiel";
      const phrase = colle(`Ton dernier sujet (${quoi}) : ${dernier.score} / ${dernier.total}${dernier.groupe ? " — " + dernier.groupe : ""}`);
      $("#dernier").textContent = phrase;
      if (carteRates) {
        $("#refaire-accueil-titre").textContent = rates.length > 1 ? `Refaire mes ${rates.length} questions ratées` : "Refaire ma question ratée";
        $("#refaire-accueil-detail").textContent = phrase + ".";
        // Le jumeau du sujet officiel de ce passage (4e : le sujet 2024-2025 garde « 14 − 6 »).
        const modele = officiels.find((x) => x.cle === dernier.modele) || officiels[0];
        $("#refaire-accueil").onclick = () => lancer("jumeau", rates, null, modele);
      }
    }
    montrer("#accueil");
  }

  // Lot EN-N (choix de Gwenaël, 02/12/2026) : dans la vue prof (?prof=1), une grille des numéros du sujet. Un clic projette
  // la question dans l'ordre du sujet, réponses dans l'ordre du PDF (A, B, C, D), sans la bonne réponse. Une grille par
  // sujet officiel quand il y en a plusieurs (4e : 2026 et 2024-2025), réduite aux questions qui changent.
  function grilleProf() {
    const zone = $("#projeter");
    zone.hidden = !vueProf;
    if (!vueProf) return;
    // Un autre sujet officiel (4e 2024-2025, exercice 7 au choix) n'a que ses questions qui diffèrent du premier : les autres
    // sont les mêmes, une seule grille suffit (l'écran tient sur ordinateur).
    const empreinte = (it) => JSON.stringify([it.g.enonce, it.g.figure || "", it.choix.map((c) => c.html)]);
    const premier = new Map(construire(sujet, hasard(1), officiels[0], null, officiels[0], null).map((it) => [it.q.num, empreinte(it)]));
    const bouton = (k, num) => `<button type="button" class="projeter-num" data-officiel="${k}" data-num="${num}" aria-label="Projeter la question ${num}">${num}</button>`;
    zone.innerHTML = `<h2 class="projeter-titre">Projeter une question</h2>` + officiels.map((o, k) => {
      const nums = k === 0 ? sujet.questions.map((q) => q.num)
        : construire(sujet, hasard(1), o, null, o, null).filter((it) => empreinte(it) !== premier.get(it.q.num)).map((it) => it.q.num);
      if (!nums.length) return "";
      if (k) return `<p class="projeter-ligne"><span>${colle(o.court || o.titre)}, ce qui change :</span>${nums.map((n) => bouton(k, n)).join("")}</p>`;
      return `${officiels.length > 1 ? `<p class="projeter-sujet">${colle(o.court || o.titre)}</p>` : ""}<div class="projeter-grille">${nums.map((n) => bouton(k, n)).join("")}</div>`;
    }).join("");
    zone.querySelectorAll(".projeter-num").forEach((b) => b.addEventListener("click", () => projeter(officiels[Number(b.dataset.officiel)], Number(b.dataset.num))));
  }
  function projeter(officiel, num) {
    clearInterval(minuteur);
    // Graine 1, sans hasard d'ordre : le sujet officiel tel que publié (questions et réponses dans l'ordre du PDF).
    const items = construire(sujet, hasard(1), officiel, null, officiel, null);
    passation = { type: "officiel", officiel, modele: officiel, graine: 1, ordre: null, items, reponses: [], debut: Date.now(),
      i: Math.max(0, items.findIndex((it) => it.q.num === num)), reprise: false, projection: true };
    reperer();
    montrer("#passe");
    afficherQuestion();
  }

  // ---------- Passation ----------
  function lancer(type, numeros, officiel, modeleImpose) {
    const graine = type === "officiel" ? 1 : nouvelleGraine();
    // Lot EN-M (choix de Gwenaël, 02/12/2026) : à chaque passage, l'ordre des questions et des réponses change, avec un
    // hasard à part (l'énoncé officiel ne bouge pas, un jumeau reste celui de sa graine).
    const ordre = nouvelleGraine();
    officiel = type === "officiel" ? officiel || officiels[0] : null;
    // Lot EN10 : un jumeau est le jumeau d'UN sujet officiel et ne tire que ses tâches : le plus récent, ou, pour refaire
    // ses questions ratées, celui du passage qu'on vient de faire (4e : le sujet 2024-2025 garde « 14 − 6 »).
    const modele = officiel || modeleImpose || (numeros && passation && passation.modele) || officiels[0];
    const items = construire(sujet, hasard(graine), officiel, numeros, modele, hasard(ordre));
    passation = { type, officiel, modele, graine, ordre, items, reponses: [], debut: Date.now(), i: 0, reprise: Boolean(numeros) };
    reperer();
    $("#chrono").textContent = "0:00";
    clearInterval(minuteur);
    minuteur = setInterval(() => {
      const s = Math.floor((Date.now() - passation.debut) / 1000);
      $("#chrono").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    }, 1000);
    montrer("#passe");
    afficherQuestion();
  }

  // Lot EN-M : de quoi rejouer ce passage précis en recette (?graine=…&ordre=…), lu sur la page par les vérifications.
  function reperer() {
    $("#passe").dataset.graine = String(passation.graine);
    $("#passe").dataset.ordre = passation.ordre ? String(passation.ordre) : "";
  }

  function afficherQuestion() {
    const { items, i } = passation;
    const it = items[i];
    // Lot EN-N (choix de Gwenaël, 02/12/2026) : depuis que les questions se mélangent (EN-M), chaque question porte SON
    // numéro du sujet (celui du PDF, de Grist et du bilan : « on regarde la 23 » en classe), jamais sa place dans le
    // passage. L'avancement ne se voit plus que par la barre ; le compteur reste pour les lecteurs d'écran.
    $("#compteur").textContent = passation.projection ? "" : `Avancement : ${i + 1} sur ${items.length}`;
    $("#progres").style.width = `${(i / items.length) * 100}%`;
    $("#q-num").textContent = `Question ${it.q.num}`;
    // Typographie (EN.typo) : « ? » jamais seul à la ligne, un nombre et son unité jamais séparés (1 cm, 18 km/h…).
    $("#q-enonce").innerHTML = typo(it.g.enonce);
    $("#q-figure").innerHTML = it.g.figure || "";
    $("#q-figure").hidden = !it.g.figure;
    // Sur ordinateur, une question avec figure se met sur deux colonnes (figure à gauche, réponses à droite).
    // Une figure très large (droite graduée, bande) reste au-dessus des réponses : à côté, elle deviendrait minuscule.
    const vb = (it.g.figure || "").match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    // Exemples Eduscol de 4e (lot EN8b) : une question peut le forcer (figureDessus : les deux programmes de calcul de NC Q7
    // restent au-dessus ; figureAGauche : le triangle de EA Q7 se met à gauche du pavé, sinon la question défilerait).
    const large = it.g.figureDessus ? true : it.g.figureAGauche ? false : vb && Number(vb[1]) / Number(vb[2]) > 2.2;
    // Une figure « à côté » (le diagramme de l'œuf) se range à droite de l'énoncé : les réponses gardent toute la largeur.
    // Une question à long énoncé (6e, positionnement, la voiture) : l'énoncé à gauche, la figure puis les réponses à droite.
    $("#q-carte").classList.toggle("avec-figure", Boolean(it.g.figure) && !large && !it.g.figureACote && !it.g.choixACote);
    $("#q-carte").classList.toggle("figure-a-cote", Boolean(it.g.figure && it.g.figureACote));
    $("#q-carte").classList.toggle("figure-grande", it.g.figureACote === "grande");
    $("#q-carte").classList.toggle("choix-a-cote", Boolean(it.g.figure && it.g.choixACote));
    // Exemples Eduscol : à partir de la tablette, une réponse tapée (ou une question « serrée ») garde sa figure à gauche.
    $("#q-carte").classList.toggle("serre", Boolean(it.g.figure && (it.g.saisie || it.g.serre)));
    $("#q-carte").classList.toggle("long", Boolean(it.g.long)); // énoncé long : un peu plus petit sur ordinateur
    $("#q-carte").classList.toggle("avec-grille", Boolean(it.g.grille));
    // NC Q7 de 4e : les questions a) et b) à gauche, les cases et le pavé à droite (sous les programmes).
    $("#q-carte").classList.toggle("reponse-a-droite", Boolean(it.g.reponseADroite));
    $("#q-apres").innerHTML = typo(it.g.apres || "");
    $("#q-apres").hidden = !it.g.apres;
    const zone = $("#q-choix");
    const disposition = it.g.disposition || it.q.disposition || "grille";
    zone.className = "choix " + disposition;
    zone.innerHTML = "";
    fermerSaisie();
    // Grille : une case par ligne ; « Valider » s'allume quand chaque ligne a sa réponse.
    passation.selection = it.g.grille ? it.g.grille.lignes.map(() => null) : null;
    if (it.g.grille) afficherGrille(it.g.grille, zone);
    else it.choix.forEach((ch, k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "choix-btn" + (it.g.choixFigures ? " choix-figure" : "");
      b.setAttribute("aria-pressed", "false");
      b.innerHTML = `<span class="case" aria-hidden="true"></span><span class="choix-texte">${typo(ch.html + (it.g.suffixe || ""))}</span>`;
      b.addEventListener("click", () => {
        zone.querySelectorAll(".choix-btn").forEach((x) => x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", "true");
        passation.selection = k;
        $("#valider").disabled = false;
      });
      zone.appendChild(b);
    });
    ajusterColonnes();
    $("#valider").disabled = true;
    $("#valider").textContent = i === items.length - 1 ? "Terminer" : "Valider";
    // Lot EN-N : projection d'une question par le professeur (grille de la vue prof) — rien ne se valide, rien n'est
    // gardé ; « Question suivante » avance dans l'ordre du sujet, « Toutes les questions » ramène à la grille.
    if (passation.projection) {
      $("#valider").disabled = false;
      $("#valider").textContent = i === items.length - 1 ? "Toutes les questions" : "Question suivante";
    }
    // Exemples Eduscol (lot EN8a) : réponse tapée sur le pavé de l'appli, réponse sur la feuille (pas comptée),
    // ou réponse donnée ici avec l'argumentation sur la feuille.
    if (it.g.saisie) saisieEnCours = window.ENSaisie.monter(zone, it.g.saisie, typo, (pret) => { $("#valider").disabled = !pret; });
    if (it.g.feuille) {
      zone.className = "choix feuille";
      zone.innerHTML = `<p class="sur-feuille">✍️ Réponds sur ta feuille.</p>`;
      $("#valider").disabled = false;
      if (i < items.length - 1) $("#valider").textContent = "Suivant";
    }
    if (it.g.preuve) zone.insertAdjacentHTML("beforeend", `<p class="sur-feuille petit">✍️ L’argumentation s’écrit sur ta feuille.</p>`);
    $("#passer").style.visibility = it.g.feuille ? "hidden" : "";
    $("#passer").textContent = passation.projection ? "← Toutes les questions" : "Je ne sais pas";
    $("#chrono").style.visibility = passation.projection ? "hidden" : "";
    $("#q-corps").scrollTop = 0;
    calculatrice.question(sujet.calculatrice && it.q.calculatrice !== false);
    ajusterTaille();
  }

  // Question en grille (lot EN5b, comme sur le papier : Vrai / Faux, Aigu / Droit / Obtus…) : un tableau, une ligne par
  // affirmation, une case à cocher par colonne. Une seule case par ligne ; le point n'est donné que si toutes les lignes
  // sont justes (choix de Gwenaël, 14/11/2026).
  // Lot EN8b (4e NC Q4) : une grille peut avoir, sur chaque ligne, une case à remplir au pavé (grille.saisie : « Écriture
  // décimale : □ »). La case est toujours là, grisée tant que la colonne grille.saisie.si (« oui ») n'est pas cochée,
  // vidée si on coche l'autre colonne : rien ne bouge à l'écran.
  function afficherGrille(grille, zone) {
    const n = grille.colonnes.length;
    const avecCases = Boolean(grille.saisie);
    zone.className = "choix tvf" + (avecCases ? " tvf-cases" : "");
    const largeur = avecCases ? 12 : n === 2 ? 21 : 15.5; // % de chaque colonne de cases ; le reste pour la ligne
    const largeurCase = avecCases ? 48 : 0; // % de la colonne « Écriture décimale : □ »
    const caseHtml = (j) => typo(grille.saisie.modele).replace(window.ENSaisie.MARQUE, `<button type="button" class="saisie-case" data-case="${j}" aria-pressed="false" aria-label="${(grille.lignes[j].texte || "").replace(/<[^>]+>/g, "")} : ${grille.saisie.modele.replace(/[□:]/g, "").trim()}"></button>`);
    zone.innerHTML = `<table><colgroup><col style="width:${100 - n * largeur - largeurCase}%">${grille.colonnes.map(() => `<col style="width:${largeur}%">`).join("")}${avecCases ? `<col style="width:${largeurCase}%">` : ""}</colgroup>
      <thead><tr><td></td>${grille.colonnes.map((c) => `<th scope="col">${typo(c)}</th>`).join("")}${avecCases ? "<td></td>" : ""}</tr></thead>
      <tbody>${grille.lignes.map((l, j) => `<tr><th scope="row">${typo(l.html)}</th>${grille.colonnes.map((c, k) =>
        `<td><button type="button" class="tvf-case" data-ligne="${j}" data-colonne="${k}" aria-pressed="false" aria-label="${(l.texte || l.html).replace(/<[^>]+>/g, "")} : ${c}"><span class="case" aria-hidden="true"></span></button></td>`).join("")}${avecCases ? `<td class="tvf-saisie"><span class="tvf-saisie-in">${caseHtml(j)}</span></td>` : ""}</tr>`).join("")}</tbody></table>${avecCases ? window.ENSaisie.pave(grille.lignes.map(() => "nombre")) : ""}`;
    if (avecCases) {
      saisieEnCours = window.ENSaisie.brancher(zone, grille.lignes.map(() => "nombre"), () => { $("#valider").disabled = !pret(); }, grille.lignes.map(() => false));
    }
    zone.querySelectorAll(".tvf-case").forEach((b) => b.addEventListener("click", () => {
      const j = Number(b.dataset.ligne), k = Number(b.dataset.colonne);
      zone.querySelectorAll(`.tvf-case[data-ligne="${j}"]`).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const avant = passation.selection[j];
      passation.selection[j] = k;
      if (avecCases && avant !== k) saisieEnCours.allumer(j, k === grille.saisie.si);
      $("#valider").disabled = !pret();
    }));
  }
  // Prêt à valider : une réponse choisie ; une grille : une case par ligne (et, si la grille a des cases à remplir,
  // chaque case allumée écrite jusqu'au bout).
  const pret = () => {
    if (!Array.isArray(passation.selection)) return passation.selection !== null;
    if (!passation.selection.every((k) => k !== null)) return false;
    const it = passation.items[passation.i];
    if (!it.g.grille || !it.g.grille.saisie || !saisieEnCours) return true;
    const g = it.g.grille.saisie;
    return saisieEnCours.valeurs().every((v, j) => passation.selection[j] !== g.si || window.ENSaisie.lireNombre(v) !== null);
  };
  // Une ligne de grille est-elle juste ? (colonne juste ; avec une case à remplir : le bon nombre, toute écriture égale.)
  const ligneJuste = (grille, j, cols, textes) => {
    const l = grille.lignes[j];
    if (!cols || cols[j] !== l.juste) return false;
    if (!grille.saisie || l.juste !== grille.saisie.si) return true;
    return window.ENSaisie.caseJuste((textes || [])[j] || "", l.attendu, "nombre");
  };
  // La réponse d'une grille : la colonne de chaque ligne, ou (grille avec cases) { cols, textes }.
  const colonnesDe = (k) => (Array.isArray(k) ? k : k && k.cols ? k.cols : null);
  // Lot EN-C1 : une expression ne se coupe jamais (EN.typo). Si une réponse ne tient plus dans sa colonne (téléphone :
  // « 4 × 4 × 4 × 4 × 4 » sur une demi-largeur), les réponses passent sur une seule colonne : rien ne déborde.
  function ajusterColonnes() {
    const zone = $("#q-choix");
    zone.classList.remove("une-colonne");
    if (!zone.querySelector(".choix-btn")) return; // grille, pavé, réponse sur la feuille : pas concernés
    const deborde = zone.scrollWidth > zone.clientWidth + 1 || [...zone.children].some((b) => b.scrollWidth > b.clientWidth + 1);
    zone.classList.toggle("une-colonne", deborde);
  }
  // Une police qui arrive après l'affichage change la largeur des réponses : on refait la mesure.
  // Lot EN-D1 (18/11/2026) : sur ordinateur et au tableau, la question prend la plus grande taille qui tient ENTIÈRE dans
  // le cadre, sans défiler : on part de la taille que permet l'écran (largeur / 720, hauteur / 405, entre 1 et 2,4) et on
  // descend par pas de 0,05 tant que quelque chose déborde, jamais sous 1 (et, si même 1 ne tient pas, l'écran redevient
  // exactement celui d'avant le lot : classe « taille-base »). Téléphone et petite
  // tablette (moins de 700 px de large) : rien ne change. --kb (les boutons du bas) est arrondi au 1/16 pour que la page
  // tombe sur un pixel entier (sinon une barre de défilement d'un demi-pixel apparaît).
  function ajusterTaille() {
    const racine = document.documentElement;
    const largeur = window.innerWidth, hauteur = window.innerHeight;
    racine.classList.remove("taille-base");
    if (largeur < 700) {
      racine.style.removeProperty("--k");
      racine.style.removeProperty("--kb");
      ajusterColonnes();
      return;
    }
    const corps = $("#q-corps");
    const deborde = () => corps.scrollHeight > corps.clientHeight
      || document.body.getBoundingClientRect().height > hauteur
      || [...corps.children].some((el) => el.scrollWidth > el.clientWidth + 1);
    let k = Math.min(2.4, Math.max(1, Math.min(largeur / 720, hauteur / 405)));
    for (let n = 0; n < 40; n++) {
      racine.style.setProperty("--k", k.toFixed(2));
      racine.style.setProperty("--kb", String(Math.round(16 * (1 + (k - 1) / 2)) / 16));
      ajusterColonnes();
      if (!deborde()) return;
      if (k <= 1) break;
      k = Math.max(1, k - 0.05);
    }
    // Même à 1, ça ne tient pas (fenêtre basse, longue question) : l'énoncé reprend sa taille d'avant le lot.
    racine.classList.add("taille-base");
    ajusterColonnes();
  }
  const remesurer = () => { if (passation && !$("#passe").hidden) ajusterTaille(); };
  window.addEventListener("resize", remesurer);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remesurer);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", remesurer);

  function repondre(k) {
    passation.reponses.push(Array.isArray(k) ? k.slice() : k);
    passation.i++;
    if (passation.i < passation.items.length) afficherQuestion();
    else bilan();
  }

  // ---------- Bilan ----------
  function bilan() {
    clearInterval(minuteur);
    calculatrice.question(false);
    fermerSaisie();
    const { items, reponses } = passation;
    const temps = Date.now() - passation.debut;
    // Une réponse est l'indice d'un choix, ou (réponse tapée) l'objet rendu par ENSaisie.corriger. Les questions
    // « sur la feuille » ne sont pas comptées.
    // Lot EN-M : les questions sont passées dans le désordre ; le bilan est rangé dans l'ordre du sujet (numéros officiels).
    // Une question se repère par son numéro, une réponse par son contenu (it.choix[k] est l'objet choisi, pas sa place).
    const rang = (it) => sujet.questions.indexOf(it.q);
    const tous = items.map((it, i) => {
      const k = reponses[i];
      if (it.g.grille) return { it, choisi: k, juste: Boolean(colonnesDe(k)) && it.g.grille.lignes.every((l, j) => ligneJuste(it.g.grille, j, colonnesDe(k), k.textes)) };
      const choisi = k === null ? null : typeof k === "object" ? k : it.choix[k];
      return { it, choisi, juste: Boolean(choisi && choisi.juste) };
    }).sort((a, b) => rang(a.it) - rang(b.it));
    const resultats = tous.filter((x) => !x.it.g.feuille);
    const score = resultats.filter((x) => x.juste).length;
    const total = resultats.length;
    $("#score").textContent = `${score} / ${total}`;
    $("#duree").textContent = `en ${duree(temps)}`;
    const zoneGroupe = $("#groupe");
    const seuils = seuilsDe(passation.officiel); // null : pas de repères publiés (exemples Eduscol), donc pas de groupe
    zoneGroupe.hidden = !passation.reprise && !seuils;
    if (passation.reprise) {
      zoneGroupe.textContent = score === total ? "Toutes tes questions ratées sont réussies !" : "Questions ratées refaites";
      zoneGroupe.className = "groupe " + (score === total ? "g2" : "g1");
      // Lot EN-A1 : ne restent « à refaire » que les questions encore ratées (le score du sujet ne change pas).
      const d = lire();
      if (d && Array.isArray(d.rates)) { d.rates = resultats.filter((x) => !x.juste).map((x) => x.it.q.num); ecrire(d); }
    } else {
      const g = seuils ? groupe(score, seuils) : null;
      if (g) {
        zoneGroupe.textContent = g.nom;
        zoneGroupe.className = "groupe g" + g.rang;
      }
      // Lot EN-A1 : on garde aussi le sujet officiel de référence et les numéros des questions ratées (pour les refaire
      // depuis l'écran du test, plus tard).
      ecrire({ type: passation.type, officiel: passation.officiel ? passation.officiel.cle : null, modele: passation.modele ? passation.modele.cle : null,
        graine: passation.graine, ordre: passation.ordre || null, score, total, groupe: g ? g.nom : null, rates: resultats.filter((x) => !x.juste).map((x) => x.it.q.num), date: new Date().toISOString() });
    }
    $("#seuils").hidden = passation.reprise;
    $("#seuils").textContent = !seuils ? sujet.sansReperes || "Eduscol ne donne pas de repères pour ces exemples : pas de groupe."
      : `Repères officiels sur ${sujet.questions.length} : ${seuils.map((s, i) => `${s.nom.toLowerCase()} ${i === 0 ? `jusqu’à ${s.max}` : i === seuils.length - 1 ? `à partir de ${seuils[i - 1].max + 1}` : `de ${seuils[i - 1].max + 1} à ${s.max}`}`).join(" · ")}.`;
    // Sujet généré : le groupe s'affiche, avec la mention que les repères ont été fixés pour le vrai sujet.
    // Lot EN11 : sans repères (le test de l'académie a des jumeaux, mais pas de repères), pas d'indication non plus.
    $("#indication").hidden = passation.reprise || passation.type === "officiel" || !seuils;

    const parDomaine = Object.entries(sujet.domaines).map(([code, nom]) => {
      const r = resultats.filter((x) => x.it.q.domaine === code);
      return r.length ? `<li><span>${nom}</span><b>${r.filter((x) => x.juste).length} / ${r.length}</b></li>` : "";
    }).join("");
    $("#domaines").innerHTML = parDomaine;

    const rates = resultats.filter((x) => !x.juste);
    // D'abord où s'entraîner (un lien par automatisme), puis le détail question par question.
    const parAutomatisme = new Map();
    for (const x of rates) {
      const e = x.it.t.entrainement || x.it.q.entrainement;
      if (!e) continue; // Résolution de problèmes : pas d'automatisme associé
      if (!parAutomatisme.has(e.url)) parAutomatisme.set(e.url, { e, nums: [] });
      parAutomatisme.get(e.url).nums.push(x.it.q.num);
    }
    $("#a-revoir").hidden = rates.length === 0;
    $("#bloc-entrainement").hidden = !ENTRAINEMENT_VISIBLE || rates.length === 0;
    $("#liens-entrainement").innerHTML = [...parAutomatisme.values()].map(({ e, nums }) =>
      `<li><a class="entrainer" href="${e.url}"><span><strong>${e.libelle}</strong><small>${nums.length > 1 ? "Questions " + nums.slice(0, -1).join(", ") + " et " + nums[nums.length - 1] : "Question " + nums[0]}</small></span><span aria-hidden="true">→</span></a></li>`).join("");
    const minuscule = (t) => t.charAt(0).toLowerCase() + t.slice(1);
    // La bonne réponse d'une question : son choix juste, ou (réponse tapée) les valeurs attendues.
    const bonneReponse = (it) => (it.g.saisie ? window.ENSaisie.corriger(it.g.saisie, []).bonne : (it.choix.find((c) => c.juste) || {}).html || "");
    $("#liste-revoir").innerHTML = rates.map(({ it, choisi }) => {
      if (it.g.grille) return revoirGrille(it, choisi, minuscule);
      // Les pièges reconnus : celui du choix, ou ceux d'une réponse tapée (une ligne fausse peut en avoir un).
      const erreurs = !choisi ? [] : choisi.erreurs || (choisi.erreur ? [choisi.erreur] : []);
      const debut = it.g.saisie ? "Cette réponse" : "Ce choix";
      return `<li>
        <p class="revoir-titre"><span class="pastille">${it.q.num}</span>${typo(it.g.competence || it.t.competence || it.q.competence)}</p>
        <div class="revoir-reponses">
          <span class="donnee">${choisi ? "Ta réponse : " + typo(choisi.html) : "Pas de réponse"}</span>
          <span class="attendue">Bonne réponse : ${typo(bonneReponse(it))}</span>
        </div>
        ${vueProf ? erreurs.map((e) => `<p class="erreur-prof">${debut} montre souvent que l’élève ${minuscule(e).replace(/\.$/, "")}.</p>`).join("") : ""}
      </li>`;
    }).join("");
    // Sur la feuille (exemples Eduscol) : l'élève voit quelles questions ne sont pas comptées ; la vue prof donne, pour
    // chaque question à lire sur la feuille, la réponse attendue et les indicateurs de réussite de la fiche professeur.
    const surFeuille = tous.filter((x) => x.it.g.feuille);
    const aLire = tous.filter((x) => x.it.g.feuille || x.it.g.preuve);
    const nums = (liste) => liste.map((x) => x.it.q.num);
    const enMots = (n) => (n.length > 1 ? n.slice(0, -1).join(", ") + " et " + n[n.length - 1] : String(n[0]));
    $("#bloc-feuille").hidden = vueProf ? aLire.length === 0 : surFeuille.length === 0;
    $("#feuille-titre").textContent = vueProf ? "À lire sur la feuille" : "Sur ta feuille";
    $("#feuille-eleve").textContent = !surFeuille.length ? "" : surFeuille.length > 1
      ? `Questions ${enMots(nums(surFeuille))} : sur ta feuille, elles ne sont pas comptées ici.`
      : `Question ${surFeuille[0].it.q.num} : sur ta feuille, elle n’est pas comptée ici.`;
    $("#feuille-eleve").hidden = !surFeuille.length;
    $("#liste-feuille").innerHTML = !vueProf ? "" : aLire.map(({ it }) => {
      const indicateurs = it.t.indicateurs || it.q.indicateurs || [];
      const attendu = it.t.attendu || it.q.attendu || bonneReponse(it);
      return `<li>
        <p class="revoir-titre"><span class="pastille">${it.q.num}</span>${typo(it.t.competence || it.q.competence)}</p>
        <p class="feuille-attendu"><strong>Réponse attendue :</strong> ${typo(attendu)}</p>
        ${indicateurs.length ? `<p class="feuille-indic">Indicateurs de réussite (fiche professeur) :</p><ul class="indicateurs">${indicateurs.map((x) => `<li>${typo(x)}</li>`).join("")}</ul>` : ""}
      </li>`;
    }).join("");
    $("#refaire-rates").hidden = rates.length === 0 || !avecJumeaux;
    $("#nouveau-jumeau").hidden = !avecJumeaux;
    $("#refaire-rates").onclick = () => lancer("jumeau", rates.map((x) => x.it.q.num));
    montrer("#bilan");
  }

  // Une grille ratée : combien de lignes justes, la bonne grille ; la vue prof dit chaque ligne fausse et ce qu'elle montre.
  // Grille avec cases (4e NC Q4) : la bonne grille donne aussi le nombre attendu (« 30/60 → oui : 0,5 ») ; une ligne dont
  // la colonne est juste mais le nombre faux est dite à part, avec son piège s'il est connu.
  function revoirGrille(it, choisi, minuscule) {
    const grille = it.g.grille, { colonnes, lignes } = grille;
    const cols = colonnesDe(choisi), textes = (choisi && choisi.textes) || [];
    const SA = window.ENSaisie;
    const justes = cols ? lignes.filter((l, j) => ligneJuste(grille, j, cols, textes)).length : 0;
    const fausses = cols ? lignes.map((l, j) => ({ l, j, k: cols[j] })).filter(({ j }) => !ligneJuste(grille, j, cols, textes)) : [];
    const nombreAttendu = (l) => (grille.saisie && l.juste === grille.saisie.si ? ` : ${SA.ecrire(l.attendu)}` : "");
    const phrase = ({ l, j, k }) => {
      const nom = typo(l.texte || l.html);
      if (k !== l.juste) return `« ${nom} » : « ${colonnes[k]} » au lieu de « ${colonnes[l.juste]} ». Ce choix montre souvent que l’élève ${minuscule(l.erreurs[k]).replace(/\.$/, "")}.`;
      // La colonne est juste, le nombre écrit est faux.
      const tape = SA.ecrireTape(textes[j] || "", "nombre");
      const piege = SA.piegeDe({ attendus: [l.attendu], pieges: l.pieges || [] }, [textes[j] || ""]);
      return `« ${nom} » : ${typo(grille.saisie.modele.replace(/\s*:\s*□/, "").toLowerCase())} « ${tape} » au lieu de « ${SA.ecrire(l.attendu)} ».${piege ? ` Cette réponse montre souvent que l’élève ${minuscule(piege.erreur).replace(/\.$/, "")}.` : ""}`;
    };
    return `<li class="revoir-grille">
        <p class="revoir-titre"><span class="pastille">${it.q.num}</span>${typo(it.t.competence || it.q.competence)}</p>
        <div class="revoir-reponses">
          <span class="donnee">${cols ? `Ta grille : ${justes} ${justes > 1 ? "lignes justes" : "ligne juste"} sur ${lignes.length}` : "Pas de réponse"}</span>
          <span class="attendue grille-bonne">Bonne grille :${lignes.map((l) => `<span>${typo(l.texte || l.html)} <b>→ ${colonnes[l.juste]}${nombreAttendu(l)}</b></span>`).join("")}</span>
        </div>
        ${vueProf ? fausses.map((f) => `<p class="erreur-prof">${phrase(f)}</p>`).join("") : ""}
      </li>`;
  }

  // ---------- Calculatrice (tests « Résolution de problèmes ») ----------
  // Comme dans le vrai test, elle est intégrée à la question : un bouton dans la barre des boutons l'ouvre par-dessus la
  // page (rien ne bouge), elle repart à zéro à chaque question. Les calculs restent dans l'appareil, rien n'est gardé.
  const calculatrice = (function () {
    const panneau = $("#calculatrice"), bouton = $("#calc-ouvrir");
    let saisie = "", avant = "", fini = false;
    const OPS = "+−×÷";
    const ecran = () => {
      $("#calc-avant").textContent = avant;
      $("#calc-ecran").textContent = saisie || "0";
    };
    const ouvrir = (oui) => {
      panneau.hidden = !oui;
      bouton.setAttribute("aria-expanded", String(oui));
      document.body.classList.toggle("calc-ouverte", oui); // téléphone : place gardée sous la page pour lire la question
    };
    function touche(t) {
      if (t === "C") { saisie = ""; avant = ""; fini = false; }
      else if (t === "←") { if (fini) { saisie = ""; avant = ""; fini = false; } else saisie = saisie.slice(0, -1); }
      else if (t === "=") {
        if (!saisie || fini) return ecran();
        const v = window.EN.calculer(saisie);
        avant = saisie + " =";
        saisie = window.EN.ecrireCalcul(v);
        fini = true;
        if (v === null) saisie = "Erreur";
      } else if (OPS.includes(t)) {
        if (fini) { saisie = saisie === "Erreur" ? "" : saisie; avant = ""; fini = false; }
        // Deux signes de suite : le second remplace le premier (sauf « − » pour un nombre négatif).
        if (saisie && OPS.includes(saisie.slice(-1)) && t !== "−") saisie = saisie.slice(0, -1);
        if (saisie.length < 40) saisie += t;
      } else {
        if (fini) { saisie = ""; avant = ""; fini = false; }
        if (saisie.length < 40) saisie += t;
      }
      ecran();
    }
    panneau.querySelectorAll("[data-touche]").forEach((b) => b.addEventListener("click", () => touche(b.dataset.touche)));
    bouton.addEventListener("click", () => ouvrir(panneau.hidden));
    $("#calc-fermer").addEventListener("click", () => { ouvrir(false); bouton.focus(); });
    // Au clavier (ordinateur) : chiffres, virgule ou point, + - * / x : ( ), Entrée ou =, retour arrière, Échap.
    const CLAVIER = { "+": "+", "-": "−", "*": "×", "x": "×", "X": "×", "/": "÷", ":": "÷", ",": ",", ".": ",", "(": "(", ")": ")", "=": "=", "Enter": "=", "Backspace": "←", "Delete": "C" };
    document.addEventListener("keydown", (e) => {
      if (panneau.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") { e.preventDefault(); ouvrir(false); bouton.focus(); return; }
      const t = /^[0-9]$/.test(e.key) ? e.key : CLAVIER[e.key];
      if (!t) return;
      e.preventDefault();
      touche(t);
    });
    return {
      // Nouvelle question : la calculatrice repart à zéro, fermée ; le bouton n'est là que si la question l'a.
      question(avec) {
        saisie = ""; avant = ""; fini = false;
        ecran();
        ouvrir(false);
        // visibility (pas display) : « Je ne sais pas » et « Valider » ne bougent pas quand le bouton n'est pas là.
        bouton.style.visibility = avec ? "visible" : "hidden";
        bouton.disabled = !avec;
        bouton.hidden = !sujet.calculatrice;
        // Lot EN-D1 : sur grand écran, le cadre laisse la place de la calculatrice à sa droite (evaluation.html).
        document.body.classList.toggle("avec-calculatrice", Boolean(sujet.calculatrice));
      },
    };
  })();

  // ---------- Plein écran (comme Défi tables et Anzan ; le bouton est caché au téléphone) ----------
  (function pleinEcran() {
    const racine = document.documentElement, boutons = [...document.querySelectorAll("[data-fullscreen-toggle]")];
    const natif = () => document.fullscreenElement || document.webkitFullscreenElement;
    const actif = () => Boolean(natif()) || racine.classList.contains("fullscreen-fallback");
    const sync = () => {
      document.body.classList.toggle("fullscreen-active", actif());
      boutons.forEach((b) => {
        b.setAttribute("aria-pressed", String(actif()));
        b.setAttribute("aria-label", actif() ? "Quitter le plein écran" : "Passer en plein écran");
        b.title = actif() ? "Quitter le plein écran" : "Plein écran";
      });
    };
    const sortir = async () => {
      racine.classList.remove("fullscreen-fallback");
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (natif() && exit) { try { await exit.call(document); } catch (e) { /* rien */ } }
      sync();
    };
    const entrer = async () => {
      const demande = racine.requestFullscreen || racine.webkitRequestFullscreen;
      if (demande) { try { await demande.call(racine); sync(); return; } catch (e) { /* repli CSS */ } }
      racine.classList.add("fullscreen-fallback");
      sync();
    };
    boutons.forEach((b) => b.addEventListener("click", () => (actif() ? sortir() : entrer())));
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && racine.classList.contains("fullscreen-fallback")) { e.preventDefault(); sortir(); } });
  })();

  // ---------- Branchements ----------
  $("#lancer-jumeau").addEventListener("click", () => lancer("jumeau"));
  $("#nouveau-jumeau").addEventListener("click", () => lancer("jumeau"));
  $("#retour-accueil").addEventListener("click", accueil);
  $("#valider").addEventListener("click", () => {
    if (passation.projection) {
      if (passation.i < passation.items.length - 1) { passation.i++; afficherQuestion(); } else accueil();
      return;
    }
    const it = passation.items[passation.i];
    if (it.g.feuille) return repondre(null); // sur la feuille : pas comptée
    if (it.g.saisie) return saisieEnCours && repondre(window.ENSaisie.corriger(it.g.saisie, saisieEnCours.valeurs()));
    if (!pret()) return;
    if (it.g.grille && it.g.grille.saisie) return repondre({ cols: passation.selection.slice(), textes: saisieEnCours.valeurs() });
    repondre(passation.selection);
  });
  $("#passer").addEventListener("click", () => (passation.projection ? accueil() : repondre(null)));
  $("#abandonner").addEventListener("click", () => { if (passation.projection || confirmerAbandon()) accueil(); });
  function confirmerAbandon() {
    const zone = $("#confirmation");
    if (zone.hidden) { zone.hidden = false; return false; }
    return true;
  }
  $("#garder").addEventListener("click", () => { $("#confirmation").hidden = true; });
  $("#quitter").addEventListener("click", () => { $("#confirmation").hidden = true; accueil(); });

  // Recette : ?graine=… rejoue un sujet jumeau précis (graine=1 : le sujet officiel, ?officiel=<clé> pour en choisir un),
  // ?q=… ouvre directement une question (sa place dans le passage).
  // Lot EN-M : sans &ordre=…, les questions et les réponses sont dans l'ordre du sujet (l'ordre du PDF, pour les
  // vérifications) ; avec &ordre=… (lu sur la page : data-ordre de #passe), le passage est rejoué exactement, ordre compris.
  accueil();
  const g = Number(params.get("graine"));
  if (Number.isInteger(g) && g > 0) {
    const choisi = officiels.find((o) => o.cle === params.get("officiel")) || officiels[0];
    const officiel = g === 1 || !avecJumeaux ? choisi : null;
    // Lot EN10 : ?officiel=<clé> avec une graine > 1 rejoue le jumeau de ce sujet officiel (4e : ?officiel=2024-2025).
    const o = Number(params.get("ordre"));
    const ordre = Number.isInteger(o) && o > 0 ? o : null;
    const items = construire(sujet, hasard(g), officiel, null, choisi, ordre ? hasard(ordre) : null);
    passation = { type: officiel ? "officiel" : "jumeau", officiel, modele: choisi, graine: g, ordre, items, reponses: [], debut: Date.now(), i: Math.max(0, Math.min(items.length - 1, (Number(params.get("q")) || 1) - 1)), reprise: false };
    reperer();
    montrer("#passe");
    afficherQuestion();
  }
})();
