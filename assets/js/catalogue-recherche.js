// Moteur de recherche du catalogue maths&go — SYNTHÈSE des deux audits (14/12/2026).
// Base : prototype Claude (score par champ, fautes tolérées, synonymes).
// Repris de ChatGPT : intentions explicites (alias par ressource, « table de 7 »,
// niveaux écrits 4ème / quatrième, portail des évaluations, lien direct vers les histoires).
// Fonctions pures, sans DOM, testables avec `node --test`.
// Remplace la règle actuelle « chaque mot tapé doit apparaître quelque part dans un
// long texte » (allWordsMatch) par : mots outils ignorés, pluriels ramenés au singulier,
// synonymes d'élèves et de professeurs, une faute de frappe tolérée, correspondance en
// début de mot (« aire » ne trouve plus « primaire »), et un score qui classe les
// résultats (titre > mots-clés > notion > description).
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MathsGoRecherche = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const MOTS_OUTILS = new Set("a au aux avec ce ces d de des du en et je j l la le les mon ma mes pour sur un une ou qui que quoi comment faire veux voudrais".split(" "));

  // Synonymes : clé = mot normalisé tapé, valeur = mots cherchés à sa place (un seul suffit).
  const SYNONYMES = {
    negatif: ["relatif", "negatif"], negatifs: ["relatif"],
    brevet: ["dnb", "brevet", "automatisme"], dnb: ["dnb", "brevet"],
    proba: ["probabilite", "proba", "hasard"], probas: ["probabilite"],
    stat: ["statistique", "moyenne"], stats: ["statistique", "stats"],
    multiplication: ["multiplication", "table", "fois"], fois: ["multiplication", "table"],
    table: ["table"], tables: ["table"],
    evaluation: ["evaluation", "evaluations", "test", "positionnement"],
    test: ["test", "evaluation"],
    pgcd: ["pgcd", "diviseur"], ppcm: ["multiple", "ppcm"],
    jeu: ["jeu", "jouer", "strategie"], jouer: ["jeu", "jouer", "strategie"],
    imprimer: ["imprimer", "pdf", "fiche", "gabarit", "papier"], imprimable: ["imprimer", "pdf"],
    projeter: ["projeter", "tableau", "videoprojection"],
    manipuler: ["manipuler", "plateau", "manipulation"],
    convertir: ["conversion", "convertir", "unite"],
    cm: ["unite", "longueur", "conversion"], m: [], km: ["unite", "conversion"],
    equation: ["equation", "inconnue"], inconnue: ["inconnue", "equation"],
    pythagore: ["pythagore"], thales: ["thales"],
    litteral: ["litteral", "algebre", "expression"], developper: ["developper", "litteral", "tuile"], factoriser: ["factoriser", "litteral", "tuile"],
    boulier: ["boulier", "rekenrek", "soroban", "abaque"],
    calculatrice: [], symetrie: ["symetrie", "transformation"],
    "6e": ["6e", "sixieme", "cycle 3"], "5e": ["5e", "cinquieme"], "4e": ["4e", "quatrieme"], "3e": ["3e", "troisieme", "brevet"]
  };

  // Champs et poids : là où le mot est trouvé compte autant que le fait de le trouver.
  const POIDS = { title: 10, alias: 9, keywords: 6, notions: 4, collections: 4, description: 2, domains: 1 };

  // Intentions explicites, par adresse. À terme : un champ « alias » dans
  // catalogue-refonte-data.js, relu par le professeur, plutôt qu'une table dans le moteur.
  const ALIAS = {
    "auto/index.html": ["brevet", "dnb", "brevet des colleges", "revision brevet"],
    "outils/calcul_mental/defi_tables.html": ["table", "table de multiplication"],
    "outils/calcul_mental/defi_calcul_modules.html": ["calcul mental", "calcul rapide", "defi calcul", "ceinture"],
    "outils/plateaux_manipulation/le_grand_pari.html": ["probabilite", "proba", "lancer de des"],
    "outils/livrets_splat.html": ["livret splat", "histoires splat", "histoire splat"],
    "outils/splat_tache_barre.html": ["petit splat"],
    "outils/plateaux_manipulation/moulin_pythagore.html": ["theoreme de pythagore"],
    "outils/plateaux_manipulation/stats_city.html": ["mediane", "etendue"],
    "outils/evaluations_nationales/": ["eval nat", "evaluations nationales", "evaluation nationale", "test de positionnement"]
  };

  function normalise(value) {
    return String(value ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase().replace(/[’']/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  }

  // Singulier approximatif : assez pour fractions/fraction, tables/table, équations/équation,
  // aux/al (« décimaux »), sans toucher aux mots courts ni aux nombres.
  function racine(word) {
    if (word.length <= 3 || /^\d/.test(word)) return word;
    if (word.endsWith("aux")) return word.slice(0, -3) + "al";
    if (word.endsWith("s") || word.endsWith("x")) return word.slice(0, -1);
    return word;
  }

  function mots(value) {
    return normalise(value).split(" ").filter(Boolean).map(racine);
  }

  // 4ème, 4eme, quatrième → 4e (un niveau n'exclut jamais une fiche, voir score()).
  const NIVEAUX = { sixieme: "6e", cinquieme: "5e", quatrieme: "4e", troisieme: "3e" };
  function niveau(w) {
    const m = w.match(/^([3-6])(?:e|eme|ieme)$/);
    return m ? m[1] + "e" : NIVEAUX[w] || "";
  }

  function motsRequete(query) {
    const all = normalise(query).split(" ").filter(Boolean).map((w) => niveau(w) || w);
    const utiles = all.filter((w) => /^\d+e$/.test(w) || (w.length > 1 && !MOTS_OUTILS.has(w) && !/^\d{1,3}$/.test(w)));
    return (utiles.length ? utiles : all).map((w) => ({ brut: w, formes: [...new Set([racine(w), ...(SYNONYMES[w] || []).map(racine)])].filter(Boolean) }));
  }

  // Distance d'édition bornée (Damerau, transpositions comprises) : « pytagore », « fration ».
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
    for (let i = 1; i <= a.length; i += 1) {
      let best = Infinity;
      for (let j = 1; j <= b.length; j += 1) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        best = Math.min(best, d[i][j]);
      }
      if (best > max) return max + 1;
    }
    return d[a.length][b.length];
  }

  // Force de la correspondance entre une forme cherchée et un mot du texte :
  // 1 mot identique, 0.8 début de mot (≥ 3 lettres), 0.6 une faute tolérée, 0 sinon.
  function correspondance(forme, mot) {
    if (forme === mot) return 1;
    if (forme.length >= 3 && mot.startsWith(forme)) return 0.8;
    const tolerance = forme.length >= 8 ? 2 : forme.length >= 5 ? 1 : 0;
    if (tolerance && distance(forme, mot, tolerance) <= tolerance) return 0.6;
    return 0;
  }

  function indexer(fiche) {
    const champs = {};
    Object.keys(POIDS).forEach((champ) => {
      const valeur = champ === "alias" ? [...(fiche.alias || []), ...(ALIAS[fiche.path] || [])] : fiche[champ];
      champs[champ] = mots(Array.isArray(valeur) ? valeur.join(" ") : valeur || "");
    });
    return champs;
  }

  // Score d'une fiche pour une requête. 0 = absente. Chaque mot utile de la requête
  // doit être trouvé (sinon 0), dans le champ où il pèse le plus.
  function score(fiche, query, index = indexer(fiche)) {
    const requete = motsRequete(query);
    if (!requete.length) return 0;
    let total = 0;
    for (const mot of requete) {
      let meilleur = 0;
      for (const [champ, liste] of Object.entries(index)) {
        for (const forme of mot.formes) {
          for (const m of liste) {
            const force = correspondance(forme, m);
            if (force) meilleur = Math.max(meilleur, force * POIDS[champ]);
          }
        }
      }
      // Un niveau (« 4e ») affine sans exclure : le catalogue ne porte pas encore les niveaux.
      if (!meilleur && /^\d+e$/.test(mot.brut)) continue;
      if (!meilleur) return 0;
      total += meilleur;
    }
    const titre = normalise(fiche.title);
    const phrase = requete.filter((m) => !/^\d+e$/.test(m.brut)).map((m) => m.brut).join(" ");
    const cle = (t) => normalise(t).split(" ").filter((w) => w && !MOTS_OUTILS.has(w)).map(racine).join(" ");
    if (phrase && [...(fiche.alias || []), ...(ALIAS[fiche.path] || [])].some((a) => cle(a) === cle(phrase))) total += 25;
    if (phrase && titre === phrase) total += 20;
    else if (phrase.length > 3 && titre.includes(phrase)) total += 8;
    if (fiche.featured) total += 2;
    return Math.round(total * 10) / 10;
  }

  // Classe des fiches ; renvoie [{fiche, score}] du plus utile au moins utile.
  // Renvoie [{fiche, score, lien, indice}] : lien = adresse à ouvrir (ancre ou
  // paramètre compris), indice = phrase à afficher sur la carte. Aucune fiche n'est
  // exclue par une intention : elle ne fait que passer devant.
  function chercher(fiches, query) {
    const q = normalise(query);
    const mq = motsRequete(query);
    const niv = mq.map((m) => m.brut).find((w) => /^\d+e$/.test(w)) || "";
    const table = q.match(/^(?:defi )?tables? (?:de |du )?(10|[2-9])$/);
    const histoires = /\bhistoires? (?:de )?splat\b/.test(q);
    const seulNiveau = niv && mq.length === 1;
    return fiches.map((fiche) => {
      // « table de 7 » : seul le mot « table(s) » compte, pas « tableau » (Glisse-entiers sortait).
      const motTable = () => Object.values(indexer(fiche)).some((liste) => liste.some((m) => m === "table" || m === "tables"));
      let s = table ? (/defi_tables\.html$/.test(fiche.path) ? 200 : (motTable() ? score(fiche, "table") : 0)) : score(fiche, query);
      let lien = fiche.path, indice = "";
      if (table && /defi_tables\.html$/.test(fiche.path)) indice = "Choisis la table de " + table[1] + " sur le premier écran.";
      if (histoires && /livrets_splat\.html$/.test(fiche.path)) { lien += "#histoires"; indice = "S’ouvre directement sur les histoires."; s += 30; }
      if (niv && /evaluations_nationales\/$/.test(fiche.path)) { lien += "?niveau=" + niv; if (seulNiveau) s += 30; }
      return { fiche, score: s, lien, indice };
    }).filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || String(a.fiche.title).localeCompare(String(b.fiche.title), "fr"));
  }

  return { normalise, racine, niveau, ALIAS, motsRequete, distance, correspondance, score, chercher, SYNONYMES };
});
