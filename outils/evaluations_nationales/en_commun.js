/* maths&go — Évaluations nationales : outils communs (hasard reproductible, écriture des nombres, figures).
   Chargé par la page et par les tests node (aucune dépendance). */
(function (racine) {
  "use strict";

  // Hasard reproductible : une graine donne toujours le même sujet.
  function hasard(graine) {
    let a = graine >>> 0;
    const suivant = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const entier = (min, max) => min + Math.floor(suivant() * (max - min + 1));
    const parmi = (liste) => liste[Math.floor(suivant() * liste.length)];
    const melanger = (liste) => {
      const copie = liste.slice();
      for (let i = copie.length - 1; i > 0; i--) {
        const j = Math.floor(suivant() * (i + 1));
        [copie[i], copie[j]] = [copie[j], copie[i]];
      }
      return copie;
    };
    return { suivant, entier, parmi, melanger };
  }

  const ESP = " "; // espace insécable entre les classes de chiffres

  // Écrit un nombre donné en chaîne « 1234,5 » ou nombre : groupes de trois à gauche de la virgule.
  function nb(valeur) {
    const texte = typeof valeur === "number" ? nombreVersTexte(valeur) : String(valeur);
    const [ent, dec] = texte.split(",");
    const signe = ent.startsWith("-") ? "−" : "";
    const chiffres = ent.replace("-", "");
    const groupes = [];
    for (let i = chiffres.length; i > 0; i -= 3) groupes.unshift(chiffres.slice(Math.max(0, i - 3), i));
    return signe + groupes.join(ESP) + (dec !== undefined ? "," + dec : "");
  }

  // 3.2 → "3,2" sans erreur d'arrondi (au plus 6 décimales).
  function nombreVersTexte(x) {
    let t = (Math.round(x * 1e6) / 1e6).toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
    return t.replace(".", ",");
  }

  // Décale la virgule d'un nombre écrit en texte : « 754,82 », +1 → « 7548,2 » ; −2 → « 7,5482 ».
  function decaler(texte, rangs) {
    let [ent, dec = ""] = texte.split(",");
    let chiffres = ent + dec;
    let position = ent.length + rangs;
    if (position <= 0) {
      chiffres = "0".repeat(1 - position) + chiffres;
      position = 1;
    }
    if (position >= chiffres.length) chiffres += "0".repeat(position - chiffres.length);
    let e = chiffres.slice(0, position).replace(/^0+(?=\d)/, "");
    let d = chiffres.slice(position).replace(/0+$/, "");
    return d ? e + "," + d : e;
  }

  // Fraction empilée.
  const frac = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;
  // Angle avec son chapeau ; angLong pour un angle nommé par trois lettres (chapeau sur les trois).
  const ang = (lettre) => `<span class="chapeau">${lettre}</span>`;
  const angLong = (lettres) => `<span class="chapeau long">${lettres}</span>`;
  // Lettre du calcul littéral, en italique (𝑥 rond).
  const lettre = (l) => `<i class="lettre">${l}</i>`;
  const MOINS = "−"; // signe moins typographique

  // Nombres en lettres (orthographe rectifiée de 1990 : traits d'union partout), de 0 à 999 999.
  const UNITES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix",
    "onze", "douze", "treize", "quatorze", "quinze", "seize"];
  const DIZAINES = { 2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante" };
  function moinsDeCent(n) {
    if (n <= 16) return UNITES[n];
    if (n < 20) return "dix-" + UNITES[n - 10];
    const d = Math.floor(n / 10), u = n % 10;
    if (d <= 6) return DIZAINES[d] + (u === 0 ? "" : u === 1 ? "-et-un" : "-" + UNITES[u]);
    if (d === 7) return "soixante-" + (u === 1 ? "et-onze" : moinsDeCent(10 + u));
    if (d === 8) return u === 0 ? "quatre-vingts" : "quatre-vingt-" + UNITES[u];
    return "quatre-vingt-" + moinsDeCent(10 + u);
  }
  function moinsDeMille(n) {
    const c = Math.floor(n / 100), r = n % 100;
    if (c === 0) return moinsDeCent(r);
    const cent = c === 1 ? "cent" : UNITES[c] + "-cent" + (r === 0 ? "s" : "");
    return r === 0 ? cent : cent + "-" + moinsDeCent(r);
  }
  function enLettres(n) {
    if (n < 1000) return moinsDeMille(n);
    const m = Math.floor(n / 1000), r = n % 1000;
    let tete = m === 1 ? "mille" : moinsDeMille(m).replace(/-cents$/, "-cent").replace(/^quatre-vingts$/, "quatre-vingt") + "-mille";
    return r === 0 ? tete : tete + "-" + moinsDeMille(r);
  }

  // ---------- Figures (SVG) ----------
  const COUL = { trait: "#143451", lettre: "#0d6e45", grille: "#c3ccd4", bleu: "#7b83f0", bleuBord: "#2626c9" };

  function svg(largeur, hauteur, contenu, etiquette, largeurMax) {
    return `<svg class="figure" viewBox="0 0 ${largeur} ${hauteur}" style="max-width:${largeurMax || Math.round(Math.max(largeur * 1.15, 340))}px" role="img" aria-label="${etiquette || "Figure"}" xmlns="http://www.w3.org/2000/svg">${contenu}</svg>`;
  }

  function quadrillage(x0, y0, colonnes, lignes, pas, couleur, tirets) {
    let s = "";
    for (let i = 0; i <= colonnes; i++)
      s += `<line x1="${x0 + i * pas}" y1="${y0}" x2="${x0 + i * pas}" y2="${y0 + lignes * pas}" stroke="${couleur}" stroke-width="1"${tirets ? ' stroke-dasharray="3 3"' : ""}/>`;
    for (let j = 0; j <= lignes; j++)
      s += `<line x1="${x0}" y1="${y0 + j * pas}" x2="${x0 + colonnes * pas}" y2="${y0 + j * pas}" stroke="${couleur}" stroke-width="1"${tirets ? ' stroke-dasharray="3 3"' : ""}/>`;
    return s;
  }


  // ---------- Banque de tâches ----------
  // Une question du sujet = une case de compétence. Elle a sa tâche principale (ses propres champs, sujet le plus récent)
  // et parfois d'autres tâches connues pour la même case (`variantes`), par exemple la question d'une autre année.
  function taches(q) {
    return [q].concat((q.variantes || []).map((v) => Object.assign({ domaine: q.domaine, num: q.num }, v)));
  }
  // La tâche d'un sujet officiel : celle dont les années contiennent l'année demandée (sans années : toutes).
  function tacheOfficielle(q, annee) {
    return taches(q).find((t) => !t.annees || t.annees.includes(annee)) || q;
  }
  // Un sujet généré garde la structure (même nombre de questions, même ordre) et tire, dans chaque case, une des tâches
  // connues. On ne tire au hasard que s'il y a le choix : les sujets sans variantes gardent exactement leur suite de hasard.
  // Lot EN10 : avec une année, seules les tâches de ce sujet officiel sont tirées (le jumeau du sujet 2026 de 4e ne pose
  // plus « 14 − 6 », la question de 2024-2025) ; sans année, toutes les tâches connues (la future banque).
  function tirerTache(q, r, annee) {
    const t = annee === undefined ? taches(q) : taches(q).filter((x) => !x.annees || x.annees.includes(annee));
    return t.length > 1 ? r.parmi(t) : t[0] || q;
  }

  // ---------- Jumeau strict (lot EN10, décidé avec Gwenaël le 14/11) ----------
  // Un jumeau strict ne change que les nombres et la présentation (ordre des termes, figure tournée, prénom, contexte), avec
  // les mêmes pièges de la DEPP. Les formes qui changent le cas, le sens, l'écriture, la difficulté ou la nature de la bonne
  // réponse restent dans le code (la banque par compétence les reprendra) : `sujet.horsStrict[num].formes` les nomme, et le
  // jumeau les écarte. Le sujet officiel ne passe jamais par ici.
  function horsStrict(sujet, q) {
    const h = sujet && sujet.horsStrict && sujet.horsStrict[q.num];
    return h ? h.formes : [];
  }
  function genererJumeau(sujet, q, t, r) {
    const hors = horsStrict(sujet, q);
    for (let essai = 0; essai < 500; essai++) {
      const g = t.generer(r, false);
      if (!hors.includes(g.forme)) return g;
    }
    throw new Error(`Jumeau strict impossible à tirer (${sujet.id} Q${q.num})`);
  }
  // La banque (plus tard) : toutes les formes connues, toutes les tâches.
  function genererBanque(q, r) {
    return tirerTache(q, r).generer(r, false);
  }

  // Construit les questions d'un passage. officiel : l'entrée de sujet.officiels jouée, ou null pour un sujet généré.
  // modele (lot EN10) : le sujet officiel dont le sujet généré est le jumeau (par défaut le plus récent) ; il ne tire que
  // les tâches de ce sujet-là.
  // ordre (lot EN-M, choix de Gwenaël le 02/12/2026) : un SECOND hasard, tiré à chaque passage, qui mélange l'ordre des
  // questions ET l'ordre des réponses, sujets officiels compris (contre la copie sur le voisin, comme la plateforme
  // académique). Il est à part de r : r écrit les questions (l'énoncé officiel reste celui du PDF, un jumeau reste le même
  // pour une même graine), ordre ne fait que les ranger. Sans ordre (tests, recette ?graine=… sans &ordre=…), le passage
  // garde l'ordre du sujet : c'est « l'ordre du PDF » des vérifications.
  // Exceptions (voir rangerQuestions et reponsesRangees) : les parties d'un test restent dans l'ordre, les questions
  // liées restent ensemble, les lignes d'une grille ne bougent pas, les étiquettes rangées restent rangées.
  function construire(sujet, r, officiel, numeros, modele, ordre) {
    // Un test sans sujet jumeau (positionnement 6e, exemples Eduscol) joue toujours son sujet officiel, quelle que soit la
    // graine (avant le lot EN-M, son `melange: false` d'office le garantissait pour les réponses).
    if (!officiel && sujet.jumeaux === false) officiel = modele || (sujet.officiels || [])[0] || null;
    const qs = numeros ? sujet.questions.filter((q) => numeros.includes(q.num)) : sujet.questions;
    const annee = (officiel || modele || (sujet.officiels || [])[0] || { annee: sujet.annee }).annee;
    const items = qs.map((q) => {
      const t = officiel ? tacheOfficielle(q, officiel.annee) : tirerTache(q, r, annee);
      const g = officiel ? t.generer(r, true) : genererJumeau(sujet, q, t, r);
      // Lot EN-J (15/11) : dans un jumeau, la bonne réponse change TOUJOURS de place. Ce premier mélange se tire toujours
      // avec r, comme avant le lot EN-M : la suite du hasard (donc chaque jumeau d'une graine) ne bouge pas. Seul le tirage
      // peut l'empêcher (melange: false), quand ses réponses sont des étiquettes dans l'ordre et qu'il place lui-même la
      // bonne réponse au hasard. Le sujet officiel, lui, part de l'ordre du PDF.
      const melange = !officiel && g.melange !== false;
      // Une question en grille (une case à cocher par ligne : Vrai / Faux…) n'a pas de liste de réponses : ses lignes
      // restent dans l'ordre de l'outil, sans tirage (la suite du hasard des autres questions ne bouge pas).
      if (g.grille) return { q, t, g, choix: [] };
      return { q, t, g, choix: melange ? r.melanger(g.choix) : g.choix.slice() };
    });
    if (!ordre) return items;
    // Lot EN-M : d'abord l'ordre des questions, puis l'ordre des réponses de chaque question (dans l'ordre du sujet).
    const ranges = rangerQuestions(items, ordre);
    for (const it of items) if (it.choix.length > 1 && !reponsesRangees(it.g)) it.choix = ordre.melanger(it.choix);
    return ranges;
  }

  // Lot EN-M : l'ordre des questions d'un passage.
  // - Les PARTIES restent dans l'ordre (q.partie : 1, 2… ; par exemple une partie sans calculatrice, un écran de passage,
  //   puis une partie avec calculatrice) ; on mélange à l'intérieur de chaque partie.
  // - Les questions LIÉES (même figure, même énoncé, une question qui sert à la suivante : même q.lien) restent ensemble
  //   et dans leur ordre ; le bloc entier change de place.
  // Aucune question d'un test actuel n'a de partie ni de lien (relevé du 02/12/2026, liste dans la notice du lot) : chaque
  // question est complète en elle-même ; le mécanisme est là pour les tests qui en auront (EN11, modules ciblés).
  function rangerQuestions(items, ordre) {
    const parties = [];
    for (const it of items) {
      const p = it.q.partie || 0;
      let partie = parties.find((x) => x.p === p);
      if (!partie) parties.push((partie = { p, blocs: [] }));
      const dernier = partie.blocs[partie.blocs.length - 1];
      if (it.q.lien && dernier && dernier[0].q.lien === it.q.lien) dernier.push(it);
      else partie.blocs.push([it]);
    }
    return parties.flatMap((x) => ordre.melanger(x.blocs).flat());
  }

  // Lot EN-M : les réponses qui ne se mélangent pas. Des étiquettes rangées (« Figure 1 » à « Figure 4 », « le point A »
  // à « le point D », « Production 1 » à « Production 4 », A B C D) : le tirage le dit (rangees: true). Et, décision prise
  // avec le lot (réversible), « Oui / Non » et « Vrai / Faux » : comme les colonnes d'une grille, ils gardent leur place.
  const BINAIRES = ["Oui|Non", "Vrai|Faux"];
  function reponsesRangees(g) {
    if (g.rangees === true) return true;
    const textes = (g.choix || []).map((c) => String(c.html).replace(/<[^>]+>/g, "").trim());
    return textes.length === 2 && BINAIRES.some((b) => b.split("|").every((x) => textes.includes(x)));
  }

  // ---------- Élision (lot EN10) ----------
  // « de », « que », « le », « la » s'élident devant une voyelle ou un h muet : d’Inès, qu’Emma, d’oranges, d’huile,
  // d’élèves. Un prénom en H ou en Y suivi d'une voyelle ne s'élide pas (de Hugo, de Yanis, comme dans le reste du site),
  // ni un nom en h aspiré (de huit, la hauteur) : seuls les noms en h muet de la liste s'élident.
  const H_MUET = /^h(?:uile|eure|abit|abitant|erbe|istoire|iver|ôpita|ôte|omme|onneur|orloge|uître|ectare|ectomètre|ectolitre|ectogramme)/;
  function sElide(mot) {
    const m = String(mot).replace(/^<[^>]*>/, "");
    return /^(?:[aeiouàâéèêëîïôöùûüœæ]|y(?![aeiouyàâéèêëîïôöùûü]))/i.test(m) || H_MUET.test(m);
  }
  function elider(petit, mot) {
    if (!sElide(mot)) return `${petit} ${mot}`;
    return `${petit.replace(/[ea]$/, "")}’${mot}`;
  }
  const de = (mot) => elider("de", mot), que = (mot) => elider("que", mot);

  // ---------- Typographie française ----------
  // Espace insécable avant « ? : ; ! » et après « ; une fraction empilée reste collée au signe qui la suit ;
  // un nombre et son unité ne se séparent jamais (1 cm, 18 km/h, 2 h 15 min, 50°…). Seul le texte est touché,
  // jamais l'intérieur d'une balise (figures SVG).
  // Lot EN-C1 : aussi les unités écrites en mot (135 minutes, 12 euros, 3 pages…) — une liste fermée : « 3 croissants »
  // reste sécable — et « 2 h 15 min » d'un seul tenant.
  const UNITES_MOTS = "secondes?|minutes?|heures?|jours?|semaines?|mois|ans|années?|siècles?|euros?|centimes?|pages?"
    + "|millimètres?|centimètres?|décimètres?|mètres?|kilomètres?|milligrammes?|grammes?|kilogrammes?|tonnes?"
    + "|millilitres?|centilitres?|décilitres?|litres?|degrés?";
  const UNITES_MESURE = "km/h|km²|mm²|mm³|cm²|cm³|dm²|dm³|m²|m³|mm|cm|dm|dam|hm|km|m|mL|cL|dL|daL|hL|L|mg|cg|dg|dag|hg|kg|g|min|h|s|°C|°|%|€|" + UNITES_MOTS;
  const RE_UNITE = new RegExp(`(\\d) (${UNITES_MESURE})(?![\\p{L}\\d²³'’])`, "gu");

  // Lot EN-C1 : une expression mathématique ne se coupe jamais en fin de ligne (4 × 4 × 4 × 4 × 4, BC² = BA² + AC²,
  // 563 < 564/100 < 565, 2n² + 3n² + 4n + 5) : elle est mise dans une <span class="insecable"> (white-space:nowrap).
  // Le HTML est lu en « signes » : une fraction, une lettre en italique, un exposant comptent pour un seul signe ;
  // toute autre balise est une frontière (jamais traversée), une figure SVG n'est jamais touchée.
  const ATOME = /^(?:<span class="frac"><span>(?:[^<]|<(i|sup)\b[^>]*>[^<]*<\/\1>)*<\/span><span>(?:[^<]|<(i|sup)\b[^>]*>[^<]*<\/\2>)*<\/span><\/span>|<i class="lettre">[^<]*<\/i>|<sup>[^<]*<\/sup>|<sub>[^<]*<\/sub>|<span class="chapeau[^"]*">[^<]*<\/span>)/;
  const ATOME_SIGNE = "", BORD = "", INF = "", SUP = ""; // atome, frontière, &lt; et &gt;
  const NOMBRE = "\\d+(?:[\\u00a0\\u202f]\\d{3})*(?:,\\d+)?";
  // Un terme : nombre, lettre seule ou majuscules (AC, BC), atome, « … » ; avec ses parenthèses, son signe moins, son carré
  // et son unité (24 cm). « 2n² », « 4,5x », « 7(x + 2) », « (−5) » sont des termes ; un mot (« les », « Quelle ») n'en est pas.
  const LETTRE = "(?<![\\p{L}])(?:[A-Z]{1,3}|[a-z])(?![\\p{L}'’])";
  const BRIQUE = `(?:${NOMBRE}|${ATOME_SIGNE}|${LETTRE}|…|\\.\\.\\.)`;
  // Un terme peut porter un mot après lui : son unité (24 cm) ou ce qu'il compte (« 100 unités = … », « … dizaines »).
  const TERME = `(?:\\([ \\u00a0]?)*[−-]?${BRIQUE}(?:${BRIQUE}|[²³]|\\(|[ \\u00a0]?\\))*(?:[ \\u00a0](?:(?:${UNITES_MESURE})(?![\\p{L}\\d'’])|\\p{L}{2,}(?![\\p{L}'’])))?`;
  const OPERATEUR = `[ \\u00a0]*[+−×÷=≈≤≥:${INF}${SUP}][ \\u00a0]*`;
  const RE_EXPRESSION = new RegExp(`${TERME}(?:${OPERATEUR}${TERME})+(?:\\u00a0[?!;:»])?`, "gu");
  function expressionsInsecables(html) {
    const signes = [], vrais = []; // un signe par caractère (ou atome), et ce qu'il vaut dans le HTML
    let i = 0;
    while (i < html.length) {
      const reste = html.slice(i);
      let n = 0, signe = BORD;
      const atome = reste.match(ATOME);
      if (reste.startsWith("<svg")) { const f = reste.indexOf("</svg>"); n = f < 0 ? reste.length : f + 6; }
      else if (atome) { n = atome[0].length; signe = ATOME_SIGNE; }
      else if (reste[0] === "<") { const f = reste.indexOf(">"); n = f < 0 ? reste.length : f + 1; }
      else if (reste.startsWith("&lt;")) { n = 4; signe = INF; }
      else if (reste.startsWith("&gt;")) { n = 4; signe = SUP; }
      else if (/^&#?\w+;/.test(reste)) n = reste.match(/^&#?\w+;/)[0].length;
      else { signe = String.fromCodePoint(reste.codePointAt(0)); n = signe.length; }
      signes.push(signe);
      vrais.push(reste.slice(0, n));
      i += n;
    }
    const chaine = signes.join(""), rang = []; // rang[position dans la chaîne] = numéro du signe
    signes.forEach((s, k) => { for (let u = 0; u < s.length; u++) rang.push(k); });
    let sortie = "", k = 0;
    for (const m of chaine.matchAll(RE_EXPRESSION)) {
      const debut = rang[m.index], fin = rang[m.index + m[0].length - 1] + 1;
      sortie += vrais.slice(k, debut).join("") + '<span class="insecable">' + vrais.slice(debut, fin).join("") + "</span>";
      k = fin;
    }
    return sortie + vrais.slice(k).join("");
  }

  function typo(html) {
    const texte = String(html).split(/(<svg[\s\S]*?<\/svg>|<[^>]+>)/).map((morceau) => (morceau.startsWith("<") ? morceau
      : morceau.replace(/ ([?:;!»])/g, " $1").replace(/« /g, "« ").replace(RE_UNITE, "$1 $2")
        .replace(/(\d h) (\d)/g, "$1 $2"))).join("");
    return expressionsInsecables(texte)
      .replace(/(<span class="frac"><span>[^<]*<\/span><span>[^<]*<\/span><\/span>)( [?:;!»])/g, '<span class="insecable">$1$2</span>');
  }

  // ---------- Calculatrice (tests « Résolution de problèmes » : la DEPP l'intègre à la question) ----------
  // Calcule « 3×1,2+2 », « (55−15)÷4 »… : + − × ÷, parenthèses (celles qui manquent à la fin sont fermées), priorités
  // respectées, comme une calculatrice de collège. Renvoie un nombre, ou null si le calcul n'a pas de sens (division par
  // zéro, signe en trop, nombre trop grand).
  function calculer(expression) {
    let s = String(expression).replace(/\s/g, "").replace(/,/g, ".").replace(/[×*]/g, "*").replace(/[÷/:]/g, "/").replace(/[−–]/g, "-");
    const ouvertes = (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length;
    if (ouvertes > 0) s += ")".repeat(ouvertes);
    let i = 0;
    const ERREUR = {};
    const nombre = () => {
      const m = /^(\d+(\.\d*)?|\.\d+)/.exec(s.slice(i));
      if (!m) throw ERREUR;
      i += m[0].length;
      return parseFloat(m[0]);
    };
    const facteur = () => {
      if (s[i] === "-") { i++; return -facteur(); }
      if (s[i] === "(") {
        i++;
        const v = somme();
        if (s[i] !== ")") throw ERREUR;
        i++;
        return v;
      }
      return nombre();
    };
    const produit = () => {
      let v = facteur();
      while (s[i] === "*" || s[i] === "/") {
        const op = s[i++], w = facteur();
        if (op === "/" && w === 0) throw ERREUR;
        v = op === "*" ? v * w : v / w;
      }
      return v;
    };
    const somme = () => {
      let v = produit();
      while (s[i] === "+" || s[i] === "-") {
        const op = s[i++], w = produit();
        v = op === "+" ? v + w : v - w;
      }
      return v;
    };
    try {
      if (!s) return null;
      const v = somme();
      if (i !== s.length || !Number.isFinite(v) || Math.abs(v) >= 1e12) return null;
      return Number(v.toPrecision(12)) + 0; // 3 × 1,2 = 3,6 (et pas 3,5999999999999996) ; + 0 efface « −0 »
    } catch (e) {
      return null;
    }
  }
  // Écran de la calculatrice : virgule, au plus 10 chiffres significatifs, pas d'espace entre les chiffres.
  function ecrireCalcul(v) {
    if (v === null) return "Erreur";
    const t = Number(v.toPrecision(10)).toLocaleString("en-US", { maximumFractionDigits: 10, useGrouping: false });
    return t === "-0" ? "0" : t.replace(".", ",").replace("-", "−");
  }

  racine.EN = { calculer, ecrireCalcul, typo, taches, tacheOfficielle, tirerTache, construire, rangerQuestions, reponsesRangees, horsStrict, genererJumeau, genererBanque, elider, de, que, hasard, nb, nombreVersTexte, decaler, frac, ang, angLong, lettre, MOINS, enLettres, svg, quadrillage, COUL, ESP };
})(typeof window !== "undefined" ? window : globalThis);
