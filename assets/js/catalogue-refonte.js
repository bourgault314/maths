(function registerDataDieExperiment(global) {
  "use strict";

  function simulateDieThrows(throwCount = 60, random = Math.random) {
    if (!Number.isInteger(throwCount) || throwCount <= 0) {
      throw new RangeError("Le nombre de lancers doit être un entier strictement positif.");
    }
    if (typeof random !== "function") {
      throw new TypeError("La source de hasard doit être une fonction.");
    }

    const counts = [0, 0, 0, 0, 0, 0];
    let lastValue = 1;
    for (let index = 0; index < throwCount; index += 1) {
      const draw = random();
      if (!Number.isFinite(draw) || draw < 0 || draw >= 1) {
        throw new RangeError("La source de hasard doit produire un nombre dans [0, 1[.");
      }
      lastValue = 1 + Math.floor(draw * 6);
      counts[lastValue - 1] += 1;
    }

    return Object.freeze({
      throwCount,
      counts: Object.freeze(counts),
      lastValue
    });
  }

  function renderDieChart(experiment) {
    const baselineY = 43;
    const chartHeight = 31;
    const chartMaximum = Math.max(20, ...experiment.counts);
    const expectedCount = experiment.throwCount / 6;
    const expectedY = baselineY - chartHeight * expectedCount / chartMaximum;
    const sticks = experiment.counts
      .map((count, index) => {
        const x = 44 + index * 6.3;
        const y = baselineY - chartHeight * count / chartMaximum;
        return `<line x1="${x.toFixed(1)}" y1="${baselineY}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" fill="none" stroke="#be3e68" stroke-width="3" stroke-linecap="butt"/>`;
      })
      .join("");
    return `<g data-mathsgo-die-chart="${experiment.counts.join("-")}"><path d="M42 ${expectedY.toFixed(1)}H77" fill="none" stroke="#08aaa5" stroke-width="1.1" stroke-dasharray="2.4 1.8"/>${sticks}</g>`;
  }

  global.MATHSGO_DIE_EXPERIMENT = Object.freeze({ simulateDieThrows, renderDieChart });
})(typeof window !== "undefined" ? window : globalThis);

(function registerCatalogueThumbnailHelpers(global) {
  "use strict";

  function webpVariant(path) {
    return String(path || "").replace(/\.png(?=\?|$)/i, ".webp");
  }

  function eagerThumbnailCount(viewportWidth) {
    const width = Number(viewportWidth) || 0;
    if (width <= 680) return 1;
    if (width <= 920) return 2;
    return 3;
  }

  function thumbnailPriority(index, viewportWidth) {
    return Object.freeze({
      loading: index < eagerThumbnailCount(viewportWidth) ? "eager" : "lazy",
      fetchPriority: index === 0 ? "high" : ""
    });
  }

  global.MATHSGO_CATALOGUE_THUMBNAILS = Object.freeze({
    webpVariant,
    eagerThumbnailCount,
    thumbnailPriority
  });
})(typeof window !== "undefined" ? window : globalThis);

/* La vignette d'Anzan : à chaque ouverture du catalogue, un nombre de 2 à 4 chiffres
   est tiré UNE fois (le même sur toute la page, même quand les cartes se redessinent),
   puis posé sur le soroban et écrit à côté de l'éclair.
   Le fichier flash-anzan.svg reste le modèle et le repli : renderSvg(472) le redonne
   octet pour octet (un test y veille). */
(function registerAnzanThumbnail(global) {
  "use strict";

  const PATH = "assets/img/thumbnails/calcul-mental/flash-anzan.svg";
  const FALLBACK_NUMBER = 472;
  const RODS = ["471.7", "513.3", "555.0", "596.7", "638.3"];
  const BEAD_X = ["453.7", "495.3", "537.0", "578.7", "620.3"];
  const ACTIVE = "#087a71";
  const RESTING = "#c9d8e4";
  /* Pour un boulier jamais triste : au plus un 0, et jamais en dernier chiffre.
     On écarte aussi les quelques nombres à sous-entendu. */
  const EXCLUDED = new Set([69, 88, 420, 666, 1312, 1488]);

  function isDrawable(number) {
    if (!Number.isInteger(number) || number < 10 || number > 9999) return false;
    if (EXCLUDED.has(number) || number % 10 === 0) return false;
    return String(number).split("0").length - 1 <= 1;
  }

  function drawNumber(random = Math.random) {
    if (typeof random !== "function") {
      throw new TypeError("La source de hasard doit être une fonction.");
    }
    const next = () => {
      const value = random();
      if (!Number.isFinite(value) || value < 0 || value >= 1) {
        throw new RangeError("La source de hasard doit produire un nombre dans [0, 1[.");
      }
      return value;
    };
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const digits = 2 + Math.floor(next() * 3);
      const lowest = 10 ** (digits - 1);
      const number = lowest + Math.floor(next() * 9 * lowest);
      if (isDrawable(number)) return number;
    }
    return FALLBACK_NUMBER;
  }

  function beads(number) {
    const digits = String(number).padStart(RODS.length, "0").split("").map(Number);
    return digits.map((digit, rod) => {
      const x = BEAD_X[rod];
      const upper = digit >= 5;
      const lower = digit % 5;
      const lines = [
        `    <line x1="${RODS[rod]}" y1="76" x2="${RODS[rod]}" y2="254" stroke="#9fb4c4" stroke-width="4"/>`,
        `    <rect x="${x}" y="${upper ? "110.0" : "78.0"}" width="36" height="17" rx="8.5" fill="${upper ? ACTIVE : RESTING}"/>`
      ];
      for (let bead = 0; bead < 4; bead += 1) {
        const active = bead < lower;
        const y = (active ? 137 : 178) + 19 * bead;
        lines.push(`    <rect x="${x}" y="${y.toFixed(1)}" width="36" height="17" rx="8.5" fill="${active ? ACTIVE : RESTING}"/>`);
      }
      return lines.join("\n");
    }).join("\n");
  }

  function renderSvg(number) {
    if (!isDrawable(number) && number !== FALLBACK_NUMBER) {
      throw new RangeError("Nombre impossible à dessiner sur la vignette.");
    }
    const cardWidth = number >= 1000 ? 172 : 150;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="320" viewBox="0 0 720 320" role="img" aria-labelledby="title description">
  <title id="title">Anzan + −</title>
  <desc id="description">Un soroban qui affiche ${number}, à côté d’un nombre qui apparaît en éclair.</desc>
  <defs>
    <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#e9fbf7"/>
      <stop offset="1" stop-color="#edf5ff"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="7" stdDeviation="8" flood-color="#173a5e" flood-opacity=".15"/>
    </filter>
  </defs>
  <rect width="720" height="320" fill="url(#background)"/>
  <circle cx="42" cy="284" r="112" fill="#d7f3eb" opacity=".72"/>
  <circle cx="686" cy="28" r="98" fill="#fff0b8" opacity=".7"/>
  <g font-family="Inter, system-ui, sans-serif">
    <text x="42" y="67" fill="#087a71" font-size="15" font-weight="850" letter-spacing="2.6">CALCUL MENTAL</text>
    <text x="40" y="119" fill="#10294a" font-size="41" font-weight="850">Anzan <tspan fill="#0755b8">+ −</tspan></text>
    <text x="42" y="158" fill="#4f687b" font-size="19" font-weight="680">Des nombres en éclair,</text>
    <text x="42" y="183" fill="#4f687b" font-size="19" font-weight="680">à ajouter de tête</text>
    <g transform="translate(42 214)">
      <rect width="${cardWidth}" height="64" rx="16" fill="#fff" stroke="#c5d9e6" stroke-width="2" filter="url(#shadow)"/>
      <text x="22" y="44" fill="#f2b705" font-size="30" font-weight="900">⚡</text>
      <text x="60" y="46" fill="#10294a" font-size="34" font-weight="850" font-variant-numeric="tabular-nums">${number}</text>
    </g>
  </g>
  <g>
    <rect x="430" y="70" width="250" height="190" rx="18" fill="#fff" stroke="#10294a" stroke-width="9" filter="url(#shadow)"/>
${beads(number)}
    <rect x="430" y="128" width="250" height="8" fill="#10294a"/>
  </g>
</svg>
`;
  }

  function isAnzanThumbnail(thumbnail) {
    return String(thumbnail || "").split("?")[0] === PATH;
  }

  function dataUrl(number) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderSvg(number))}`;
  }

  global.MATHSGO_ANZAN_THUMBNAIL = Object.freeze({
    PATH,
    isDrawable,
    drawNumber,
    renderSvg,
    isAnzanThumbnail,
    dataUrl
  });
})(typeof window !== "undefined" ? window : globalThis);

(() => {
  "use strict";

  const catalogue = window.MATHSGO_CATALOGUE;
  if (!catalogue) return;

  const rootPrefix = document.body.dataset.rootPrefix || "";
  const published = catalogue.resources.filter((resource) => resource.status === "published");
  const domainMap = new Map(catalogue.domains.map((domain) => [domain.id, domain]));
  const notionMap = new Map(catalogue.notions.map((notion) => [notion.id, notion]));
  const collectionMap = new Map((catalogue.collections || []).map((collection) => [collection.id, collection]));
  const typeMap = new Map(catalogue.types.map((type) => [type.id, type]));
  const useMap = new Map((catalogue.uses || []).map((use) => [use.id, use]));
  const resourceClassifications = catalogue.resourceClassifications || {};
  const resourceFamilies = catalogue.resourceFamilies || [];
  const thumbnailHelpers = window.MATHSGO_CATALOGUE_THUMBNAILS;
  const dataDieFaces = Object.freeze({
    1: [[17, 30]],
    2: [[10, 23], [24, 37]],
    3: [[10, 23], [17, 30], [24, 37]],
    4: [[10, 23], [24, 23], [10, 37], [24, 37]],
    5: [[10, 23], [24, 23], [17, 30], [10, 37], [24, 37]],
    6: [[10, 23], [24, 23], [10, 30], [24, 30], [10, 37], [24, 37]]
  });
  const dataDieExperiment = window.MATHSGO_DIE_EXPERIMENT?.simulateDieThrows(60) || null;
  const dataDieValue = dataDieExperiment?.lastValue || 1;
  const anzanThumbnail = window.MATHSGO_ANZAN_THUMBNAIL || null;
  const anzanThumbnailNumber = anzanThumbnail ? anzanThumbnail.drawNumber() : null;
  const resourceFamilyByPath = new Map();
  resourceFamilies.forEach((family) => {
    (family.paths || []).forEach((path) => resourceFamilyByPath.set(path, family));
  });
  const mainDomainIds = [
    "nombres-calculs",
    "algebre",
    "proportionnalite-mesures",
    "geometrie",
    "donnees",
    "informatique"
  ];

  const domainDesign = {
    "nombres-calculs": { icon: "factor-tree" },
    algebre: { icon: "splat" },
    "proportionnalite-mesures": { icon: "equal-volume-vase" },
    geometrie: { icon: "seigaiha" },
    donnees: { icon: "probability-statistics" },
    informatique: { icon: "koch" },
    "jeux-recherches": { icon: "strategy" },
    cps: { icon: "cps" }
  };

  const notionDesign = {
    numeration: {
      description: "Bouliers, abaques et représentations des nombres.",
      keywords: "boulier rekenrek soroban décimaux nombres",
      icon: "abacus",
      hub: "bouliers/index.html"
    },
    fractions: {
      description: "Relier fractions, quotients et nombres rationnels.",
      keywords: "bandes disques mur partage quotient rationnel",
      icon: "fractions",
      hub: "fractions/index_fractions.html"
    },
    relatifs: {
      description: "Donner du sens aux nombres positifs et négatifs.",
      keywords: "jetons positif négatif somme différence",
      icon: "relatifs",
      hub: "nombres_relatifs/index.html"
    },
    divisibilite: {
      description: "Explorer les entiers, diviseurs, multiples et PGCD.",
      keywords: "entier diviseur multiple pgcd sachets mur nombre premier",
      icon: "divisibilite"
    },
    "calculs-poses": {
      description: "Poser les opérations et comprendre chaque étape du calcul.",
      keywords: "calcul posé opération addition soustraction multiplication division potence",
      icon: "calculs-poses"
    },
    puissances: {
      description: "Construire et visualiser les puissances.",
      keywords: "exposant carré feuille pliage",
      icon: "powers"
    },
    "racines-carrees": {
      description: "Comprendre la racine carrée par les aires et les longueurs.",
      keywords: "racine carré irrationnel aire longueur pythagore",
      icon: "roots"
    },
    "calcul-mental": {
      description: "S’entraîner, automatiser et projeter en classe.",
      keywords: "automatismes dnb calcul mental cahier tables défis coffres opérations",
      icon: "automatismes"
    },
    proportionnalite: {
      description: "Ratios, grandeurs et situations proportionnelles.",
      keywords: "ratio échelle proportion partage",
      icon: "proportionnalite"
    },
    pourcentages: {
      description: "Visualiser et calculer les pourcentages.",
      keywords: "pourcent grille cent taux",
      icon: "percent"
    },
    fonctions: {
      description: "Relier formules, tableaux de valeurs et graphiques.",
      keywords: "fonction image antécédent graphique tableau dépendance affine linéaire",
      icon: "function"
    },
    conversions: {
      description: "Convertir les longueurs, aires et volumes.",
      keywords: "unités longueur aire volume glisse",
      icon: "conversions",
      hub: "conversions/index.html"
    },
    "aires-perimetres": {
      description: "Comparer, mesurer et raisonner sur les figures.",
      keywords: "aire périmètre surface rectangle triangle",
      icon: "area"
    },
    volumes: {
      description: "Remplir, compter les couches et comprendre les formules.",
      keywords: "volume pavé cube cubes unités couches cm3 dm3 litre",
      icon: "volume"
    },
    "temps-durees": {
      description: "Lire l’heure et comprendre les durées.",
      keywords: "horloge heure minute durée temps",
      icon: "clock"
    },
    "calcul-litteral": {
      description: "Généraliser et manipuler les expressions algébriques.",
      keywords: "développer réduire expression tuiles x",
      icon: "tiles",
      hub: "calcul_litteral/index.html",
      hiddenFromBrowse: true
    },
    equations: {
      description: "Représenter l’inconnue et résoudre des équations.",
      keywords: "équation balance equasplat equabarre inconnue",
      icon: "splat",
      hub: "splat/index.html",
      hiddenFromBrowse: true
    },
    "schemas-barres": {
      description: "Modéliser les problèmes avec des schémas en barres.",
      keywords: "problème résolution partie tout barres singapour enquête",
      icon: "bars"
    },
    patterns: {
      description: "Observer, prolonger et généraliser des motifs.",
      keywords: "suite motif algèbre généralisation",
      icon: "patterns",
      hub: "labo-des-regularites.html"
    },
    angles: {
      description: "Mesurer, construire et manipuler les angles.",
      keywords: "rapporteur gabarit triangle bandes",
      icon: "angles",
      hub: "angles/index.html"
    },
    "construction-geometrique": {
      description: "Manipuler librement des segments et construire des figures.",
      keywords: "manipulation construction rapporteur équerre bandes segments",
      icon: "construction-geometrique"
    },
    reperage: {
      description: "Se situer, décrire des positions et placer des points sur une droite ou dans un repère.",
      keywords: "espace position devant derrière gauche droite abscisse ordonnée coordonnées droite graduée plan repère",
      icon: "coordinates"
    },
    transformations: {
      description: "Faire agir symétries, rotations et translations sur les figures.",
      keywords: "symétrie axiale centrale demi-tour translation rotation image",
      icon: "transformations"
    },
    triangles: {
      description: "Construire, caractériser et raisonner avec les triangles.",
      keywords: "triangle médiane hauteur médiatrice bissectrice cercle circonscrit",
      icon: "triangles"
    },
    "triangles-proprietes": {
      description: "Étudier les propriétés des triangles et la somme de leurs angles.",
      keywords: "triangle propriétés angles somme construction",
      icon: "triangles"
    },
    parallelogrammes: {
      description: "Construire et caractériser les parallélogrammes.",
      keywords: "parallélogramme rectangle losange carré diagonales quadrilatère",
      icon: "parallelograms"
    },
    "espace-constructions": {
      description: "Représenter les solides, leurs patrons et leurs sections.",
      keywords: "cube solide patron prisme pyramide 3d",
      icon: "cube"
    },
    "mesures-geometriques": {
      description: "Construire des figures et comparer leur aire et leur périmètre.",
      keywords: "aire périmètre quadrillage figure mesure",
      icon: "area"
    },
    pythagore: {
      description: "Voir et comprendre le théorème de Pythagore.",
      keywords: "triangle rectangle carré hypoténuse moulin",
      icon: "pythagore"
    },
    thales: {
      description: "Mesurer des longueurs et raisonner avec des droites parallèles.",
      keywords: "thales parallèles pyramide ombre agrandissement réduction",
      icon: "thales",
      showWhenEmpty: true
    },
    statistiques: {
      description: "Organiser, représenter et interpréter des données, notamment avec la moyenne.",
      keywords: "statistique graphique diagramme données moyenne répartition équilibrer barres",
      icon: "probability-statistics"
    },
    probabilites: {
      description: "Expérimenter le hasard et quantifier les chances.",
      keywords: "probabilité hasard dé pièce urne fréquence événement",
      icon: "hasard",
      showWhenEmpty: true
    },
    "pensee-informatique": {
      description: "Décomposer un problème et construire des algorithmes.",
      keywords: "algorithme programmation blocs variable boucle condition scratch",
      icon: "computing"
    },
    strategie: {
      description: "Anticiper, raisonner et élaborer une stratégie.",
      keywords: "jeu nim yavalath carrés gloutons points carrés stratégie plateau",
      icon: "strategy",
      hub: "club_maths/index.html"
    },
    explorations: {
      description: "Chercher, conjecturer et découvrir des structures.",
      keywords: "engrenages chaos tables modulaires recherche",
      icon: "gears",
      hub: "club_maths/index.html"
    },
    "jeux-courts": {
      description: "Jouer quelques minutes avec sa mémoire, son attention et sa précision.",
      keywords: "jeu court mémoire attention inhibition réflexe précision dodo galets",
      icon: "jeux-courts"
    },
    "rentree-cohesion": {
      description: "Faire connaissance, créer du lien et bien démarrer l'année.",
      keywords: "rentrée accueil cohésion groupe faire connaissance communication écoute",
      icon: "strategy"
    },
    "competences-psychosociales": {
      description: "Bilans, connaissance de soi, émotions, coopération et engagement.",
      keywords: "cps compétences psychosociales bilan connaissance de soi émotions coopération engagement",
      icon: "cps"
    },
    "bilans-cps": {
      description: "Ancien accès direct aux bilans et à la connaissance de soi.",
      keywords: "cps bilan connaissance de soi",
      icon: "cps",
      hiddenFromBrowse: true
    }
  };

  const collectionDesign = {
    bouliers: {
      description: "Choisir entre Rekenrek, Montessori, Soroban et abaque de Gerbert.",
      icon: "abacus",
      inlineGroup: "manipuler"
    },
    rekenrek: {
      description: "Suivre une progression structurée avec le Rekenrek.",
      icon: "abacus",
      thumbnail: "assets/img/thumbnails/bouliers/rekenrek-photo.svg?v=2"
    },
    montessori: {
      description: "Manipuler les nombres et les opérations avec le boulier Montessori.",
      icon: "abacus",
      thumbnail: "assets/img/thumbnails/bouliers/montessori-photo.svg?v=2"
    },
    soroban: {
      description: "Découvrir et utiliser le boulier japonais.",
      icon: "abacus",
      thumbnail: "assets/img/thumbnails/bouliers/soroban-photo.svg?v=1"
    },
    gerbert: {
      description: "Découvrir les outils de l’abaque de Gerbert.",
      icon: "abacus",
      thumbnail: "assets/img/thumbnails/bouliers/gerbert-photo.svg?v=1"
    },
    "division-posee": {
      description: "Comprendre, s’entraîner ou imprimer un gabarit pour la division posée.",
      thumbnail: "assets/img/thumbnails/numeration/division-posee.svg?v=2"
    },
    "addition-posee": {
      description: "Comprendre, s’entraîner ou imprimer les gabarits d’addition d’entiers et de décimaux.",
      thumbnail: "assets/img/thumbnails/numeration/addition-posee.svg?v=2"
    },
    "soustraction-posee": {
      description: "Comprendre la soustraction par échanges ou imprimer les gabarits pour entiers et décimaux.",
      thumbnail: "assets/img/thumbnails/numeration/soustraction-posee.svg?v=1"
    },
    "multiplication-posee": {
      description: "Comprendre la multiplication posée d’entiers et de décimaux, étape par étape.",
      thumbnail: "assets/img/thumbnails/numeration/multiplication-posee.svg?v=1"
    },
    "tuiles-algebriques": {
      description: "Retrouver les plateaux, générateurs et livrets de tuiles algébriques.",
      icon: "tiles"
    },
    splat: {
      description: "Explorer SPLAT!, Petit SPLAT!, SPLAT! Équations et ÉquaSplat autour de l’inconnue.",
      icon: "splat"
    }
  };

  const state = {
    domain: new URLSearchParams(window.location.search).get("domain") || "",
    query: "",
    notion: new URLSearchParams(window.location.search).get("notion") || "",
    collection: new URLSearchParams(window.location.search).get("collection") || "",
    game: ""
  };
  let pendingBreadcrumbFocusLevel = "";
  let pendingBreadcrumbFocusCard = "";

  const domainGrid = document.getElementById("domain-grid");
  const notionGrid = document.getElementById("notion-grid");
  const resourceGrid = document.getElementById("resource-grid");
  const title = document.getElementById("results-title");
  const summary = document.getElementById("results-summary");
  const pageTitle = document.getElementById("page-title");
  const heroLead = document.getElementById("hero-lead");
  const splatUniverseMark = document.getElementById("splat-universe-mark");
  const breadcrumb = document.getElementById("catalogue-breadcrumb");
  const searchInput = document.getElementById("catalogue-search");
  const clearButton = document.getElementById("search-clear");
  const siteShell = document.querySelector(".site-shell");
  const mainPanel = document.querySelector(".main-panel");
  const gameView = document.getElementById("short-game-view");
  const shortGames = window.MathsGoShortGames;
  let disposeGame = null;

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function normalise(value) {
    return String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  let thumbnailRenderIndex = 0;
  let thumbnailViewportWidth = 0;

  function beginThumbnailRender() {
    thumbnailRenderIndex = 0;
    thumbnailViewportWidth = window.innerWidth || document.documentElement.clientWidth;
  }

  function thumbnailMarkup(thumbnail) {
    const source = anzanThumbnailNumber && anzanThumbnail.isAnzanThumbnail(thumbnail)
      ? anzanThumbnail.dataUrl(anzanThumbnailNumber)
      : rootPrefix + thumbnail;
    const priority = thumbnailHelpers.thumbnailPriority(thumbnailRenderIndex, thumbnailViewportWidth);
    thumbnailRenderIndex += 1;
    const priorityAttribute = priority.fetchPriority ? ` fetchpriority="${priority.fetchPriority}"` : "";
    const image = `<img${priorityAttribute} src="${escapeHtml(source)}" alt="" loading="${priority.loading}" data-catalogue-thumbnail>`;
    if (!/\.png(?:\?|$)/i.test(thumbnail)) return image;

    const webpSource = rootPrefix + thumbnailHelpers.webpVariant(thumbnail);
    return `<picture class="catalogue-thumbnail-picture"><source srcset="${escapeHtml(webpSource)}" type="image/webp">${image}</picture>`;
  }

  function words(value) {
    return normalise(value).split(" ").filter(Boolean);
  }

  const moteur = window.MathsGoRecherche || null;

  function allWordsMatch(haystack, query) {
    if (moteur) return moteur.score({ title: "", description: haystack }, query) > 0;
    const target = normalise(haystack);
    return words(query).every((word) => target.includes(word));
  }

  // Score d'une ressource pour la recherche : titre > mots-clés > notions > description.
  function resourceScore(resource) {
    if (!moteur || !state.query) return 0;
    return moteur.score({
      title: resource.title,
      description: resource.description,
      keywords: [...(resource.keywords || []), ...resourceTags(resource)],
      notions: resource.notions.map((id) => notionMap.get(id)?.title || ""),
      collections: resourceCollections(resource).map((id) => collectionMap.get(id)?.title || ""),
      domains: resource.domains.map((id) => domainMap.get(id)?.title || "")
    }, state.query);
  }

  function stateFromUrl() {
    const params = new URLSearchParams(window.location.search);
    let urlWasSanitised = false;
    state.domain = params.get("domain") || "";
    state.notion = params.get("notion") || "";
    state.collection = params.get("collection") || "";
    const requestedGame = params.get("jeu") || "";
    state.game = shortGames && Object.hasOwn(shortGames.games, requestedGame) ? requestedGame : "";
    if (requestedGame && !state.game) urlWasSanitised = true;
    if (state.game) {
      state.domain = "jeux-recherches";
      state.notion = "jeux-courts";
      state.collection = "";
    }
    state.query = (!state.domain && !state.notion && !state.collection && !state.game) ? (params.get("q") || "").slice(0, 80) : "";

    if (state.notion && !notionMap.has(state.notion)) {
      state.notion = "";
      urlWasSanitised = true;
    }
    if (state.collection && !collectionMap.has(state.collection)) {
      state.collection = "";
      urlWasSanitised = true;
    }
    if (state.domain && !domainMap.has(state.domain)) {
      state.domain = "";
      urlWasSanitised = true;
    }
    if (state.notion) state.domain = notionMap.get(state.notion)?.domain || state.domain;
    if (state.collection) state.domain = collectionMap.get(state.collection)?.domain || state.domain;

    if (state.notion && notionResourceCount(state.notion, state.domain) === 0) {
      state.notion = "";
      urlWasSanitised = true;
    }
    if (state.collection && collectionResourceCount(state.collection) === 0) {
      state.collection = "";
      urlWasSanitised = true;
    }
    if (state.domain && domainResourceCount(state.domain) === 0) {
      state.domain = "";
      urlWasSanitised = true;
    }

    return urlWasSanitised;
  }

  function viewLevel() {
    if (state.game) return "game";
    if (state.collection) return "collection";
    if (state.notion) return "notion";
    if (state.domain) return "domain";
    return state.query ? "search" : "entry";
  }

  function catalogueUrl() {
    const params = new URLSearchParams();
    if (state.domain) params.set("domain", state.domain);
    if (state.notion) params.set("notion", state.notion);
    if (state.collection) params.set("collection", state.collection);
    if (state.game) params.set("jeu", state.game);
    if (!state.domain && !state.notion && !state.collection && !state.game && state.query.trim()) params.set("q", state.query.trim());
    const query = params.toString();
    return `${window.location.pathname}${query ? `?${query}` : ""}`;
  }

  function rememberCurrentScroll() {
    try {
      history.replaceState({
        ...(history.state || {}),
        catalogue: true,
        level: viewLevel(),
        scrollY: window.scrollY
      }, "", catalogueUrl());
    } catch (_error) {
      // L'ouverture directe depuis un dossier Windows peut interdire l'API History.
      // La navigation doit continuer à fonctionner dans ce cas.
    }
  }

  function writeHistory(mode, fromLevel = null) {
    const previousEntryOffset = Number.isInteger(history.state?.entryHistoryOffset)
      ? history.state.entryHistoryOffset
      : 0;
    const entryHistoryOffset = mode === "push"
      ? (fromLevel === "entry" ? 1 : (fromLevel === "domain" && previousEntryOffset ? previousEntryOffset + 1 : 0))
      : previousEntryOffset;
    const historyState = {
      catalogue: true,
      level: viewLevel(),
      fromLevel,
      entryHistoryOffset,
      scrollY: 0
    };

    try {
      history[mode === "push" ? "pushState" : "replaceState"](historyState, "", catalogueUrl());
    } catch (_error) {
      // Même repli que ci-dessus pour une consultation hors serveur web.
    }
  }

  function afterLayout(callback) {
    window.requestAnimationFrame(() => window.requestAnimationFrame(callback));
  }

  function scrollInstantlyTo(top) {
    const previousScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo({ top, behavior: "auto" });
    document.documentElement.style.scrollBehavior = previousScrollBehavior;
  }

  function moveToTopAndFocus() {
    scrollInstantlyTo(0);
    afterLayout(() => {
      // Sur Safari mobile, le passage de la grille à une vue profonde peut
      // rétablir l’ancien ancrage après la première demande de défilement.
      pageTitle.focus({ preventScroll: true });
      scrollInstantlyTo(0);
    });
  }

  function focusBreadcrumbDestination(level, cardId = "") {
    if (!level || level !== viewLevel()) return;
    const returnedCard = (level === "domain" || level === "notion") && cardId
      ? [...notionGrid.querySelectorAll("[data-notion-card], [data-collection-card]")]
        .find((card) => card.dataset.notionCard === cardId || card.dataset.collectionCard === cardId)
      : null;
    const destination = level === "entry" ? title : (returnedCard || pageTitle);
    if (destination === title || destination === pageTitle) destination.tabIndex = -1;
    destination.focus({ preventScroll: true });
  }

  function entryChooserTop() {
    if (!window.matchMedia("(max-width: 920px)").matches) return 0;
    return Math.max(0, Math.round(title.getBoundingClientRect().top + window.scrollY - 16));
  }

  function moveToEntryChooserAndFocus() {
    afterLayout(() => {
      const destinationY = entryChooserTop();
      focusBreadcrumbDestination("entry");
      scrollInstantlyTo(destinationY);
      rememberCurrentScroll();
    });
  }

  function renderBreadcrumb(level, selectedDomain, selectedNotion, selectedCollection) {
    breadcrumb.hidden = level === "entry" || level === "search";
    if (level === "entry" || level === "search") {
      breadcrumb.innerHTML = "";
      return;
    }

    const parts = [
      `<button type="button" class="breadcrumb-back" data-breadcrumb-target="entry"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg> Tous les domaines</button>`
    ];

    if (selectedDomain && level !== "domain") {
      parts.push(`<button type="button" class="breadcrumb-parent" data-breadcrumb-target="domain" title="Revenir à ${escapeHtml(selectedDomain.title)}">${escapeHtml(selectedDomain.title)}</button>`);
    }

    const parentNotion = selectedNotion?.parent ? notionMap.get(selectedNotion.parent) : null;
    if (level === "game") {
      parts.push('<button type="button" class="breadcrumb-parent" data-breadcrumb-target="short-games">Jeux courts</button>');
    }
    if (parentNotion) {
      parts.push(`<button type="button" class="breadcrumb-parent" data-breadcrumb-target="notion-parent" data-notion-parent="${escapeHtml(parentNotion.id)}" title="Revenir à ${escapeHtml(parentNotion.title)}">${escapeHtml(parentNotion.title)}</button>`);
    }

    breadcrumb.innerHTML = parts.join("");
  }

  function icon(name) {
    const icons = window.MATHSGO_ICON_LIBRARY || {};
    if (name && name.startsWith("generative:")) {
      const familyId = name.slice("generative:".length);
      const generator = window.MathsGoGenerativeIcons;
      if (generator && typeof generator.createSvg === "function") {
        const svg = generator.createSvg(familyId, {
          seed: generator.dailySeed(familyId),
          label: ""
        });
        if (familyId === "mosaic") {
          const frame = svg.querySelector(":scope > rect");
          const clippedGroup = svg.querySelector("g[clip-path]");
          const definitions = svg.querySelector(":scope > defs");
          if (frame) frame.remove();
          if (definitions) definitions.remove();
          if (clippedGroup) {
            clippedGroup.removeAttribute("clip-path");
            clippedGroup.setAttribute(
              "transform",
              "translate(80 80) rotate(-3) scale(1.08) translate(-80 -80)"
            );
          }
          svg.classList.add("mathsgo-mosaic-menu-icon");
        }
        svg.removeAttribute("role");
        svg.removeAttribute("aria-label");
        svg.setAttribute("aria-hidden", "true");
        return svg.outerHTML;
      }
      return icons.frequencies;
    }
    const markup = icons[name] || icons.explorations;
    const sharedRenderer = window.MATHSGO_DOMAIN_ICON_RENDERER;
    const rendered = sharedRenderer && typeof sharedRenderer.renderIcon === "function"
      ? sharedRenderer.renderIcon(name, { library: icons })
      : markup;
    if (name !== "probability-statistics" || !rendered) return rendered;
    const pips = dataDieFaces[dataDieValue]
      .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="2.2"/>`)
      .join("");
    const dieMarkup = rendered.replace(
      /<g fill="#9d174d" data-mathsgo-die-face="">.*?<\/g>/,
      `<g fill="#9d174d" data-mathsgo-die-face="${dataDieValue}">${pips}</g>`
    );
    if (!dataDieExperiment) return dieMarkup;

    const chartMarkup = window.MATHSGO_DIE_EXPERIMENT.renderDieChart(dataDieExperiment);
    return dieMarkup.replace(
      /<g data-mathsgo-die-chart="">.*?<\/g>/,
      chartMarkup
    );
  }

  function collectionVisual(collection) {
    const design = collectionDesign[collection.id] || {};
    if (design.thumbnail) {
      return `<span class="notion-icon collection-thumbnail">${thumbnailMarkup(design.thumbnail)}</span>`;
    }
    return `<span class="notion-icon">${icon(design.icon)}</span>`;
  }

  function isOperationEntry(collection) {
    return collection?.presentation === "operation";
  }

  function typeIcon(resource, group = "") {
    const types = resource.types || [];
    const exerciseIcon = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="5" width="24" height="21" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m10 15 4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const generatorIcon = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 8h18M7 16h18M7 24h18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="8" r="3" fill="#fff" stroke="currentColor" stroke-width="1.7"/><circle cx="21" cy="16" r="3" fill="#fff" stroke="currentColor" stroke-width="1.7"/><circle cx="15" cy="24" r="3" fill="#fff" stroke="currentColor" stroke-width="1.7"/></svg>`;
    if ((group || resourceClassification(resource).primaryGroup) === "entrainer") return exerciseIcon;
    if ((group || resourceClassification(resource).primaryGroup) === "generer") return generatorIcon;
    if (resource.kind === "document" || types.includes("imprimable")) {
      return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 3h12l6 6v20H7Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M19 3v7h6M11 16h10M11 21h10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
    }
    if (types.includes("generateur")) {
      return generatorIcon;
    }
    if (types.includes("exerciseur")) {
      return exerciseIcon;
    }
    return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m4 9 18-4 6 15-18 5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="11" cy="13" r="2.5" fill="currentColor"/><rect x="18" y="10" width="5" height="5" rx="1" fill="currentColor"/><path d="M13 21h9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
  }

  function domainStyle(domainId) {
    const domain = domainMap.get(domainId) || catalogue.domains[0];
    return `--accent:${escapeHtml(domain.color)};--soft:${escapeHtml(domain.soft)}`;
  }

  function resourceDisplayDomain(resource) {
    if (state.domain && resource.domains.includes(state.domain)) return state.domain;
    return resource.domains[0] || "nombres-calculs";
  }

  function notionHaystack(notion) {
    const design = notionDesign[notion.id] || {};
    return [notion.title, design.description, design.keywords].join(" ");
  }

  function domainResourceCount(domainId) {
    // Compter les contenus atteignables depuis les portes visibles du domaine,
    // pas les simples étiquettes transversales d'une ressource rangée ailleurs.
    const notions = catalogue.notions.filter((notion) => (
      notion.domain === domainId && !notion.parent && !notionDesign[notion.id]?.hiddenFromBrowse
    ));
    const collections = (catalogue.collections || []).filter((collection) => (
      collection.domain === domainId && !collection.parent && !collection.hiddenFromBrowse
    ));
    return resourceCount([
      ...notions.flatMap((notion) => notionResources(notion.id, domainId)),
      ...collections.flatMap((collection) => collectionResources(collection.id))
    ]);
  }

  function resourceClassification(resource) {
    return resourceClassifications[resource.path] || {};
  }

  // Une ressource peut aussi s'afficher dans une seconde notion (« alsoInNotions ») sans
  // quitter la sienne : Unités de volume en 3D dans Volumes, le volume du pavé dans
  // Espace, solides et patrons (26/11/2026). Même principe que alsoInCollections.
  function resourceBelongsToNotion(resource, notionId) {
    const classification = resourceClassification(resource);
    if ((classification.hiddenFromNotions || []).includes(notionId)) return false;
    if ((classification.alsoInNotions || []).includes(notionId)) return true;
    const primaryNotion = classification.primaryNotion;
    return primaryNotion ? primaryNotion === notionId : resource.notions.includes(notionId);
  }

  function resourcePrimaryNotion(resource) {
    return resourceClassification(resource).primaryNotion || resource.notions[0] || "";
  }

  function resourceCollections(resource) {
    const collections = new Set(resourceClassification(resource).collections || resource.collections || []);
    if (resource.path.startsWith("outils/bouliers/")) collections.add("bouliers");
    if (resource.path.startsWith("outils/bouliers/rekenrek/")) collections.add("rekenrek");
    if (resource.path.startsWith("outils/bouliers/boulier_montessori/")) collections.add("montessori");
    if (resource.path.startsWith("outils/bouliers/soroban/")) collections.add("soroban");
    if (resource.path.startsWith("outils/bouliers/abaque_de_gerbert/")) collections.add("gerbert");
    return [...collections];
  }

  function resourceBelongsToCollapsedCollection(resource) {
    return resourceCollections(resource).some((id) => collectionMap.get(id)?.collapseInNotion);
  }

  // Une ressource peut aussi s'afficher dans la page d'une collection sans en faire partie
  // (« alsoInCollections ») : ÉquaBarre dans la page Splat (11/10/2026). Elle ne se replie pas
  // dans la collection, donc elle garde sa place dans sa notion (Schémas en barres).
  function resourceShownInCollection(resource, collectionId) {
    return resourceCollections(resource).includes(collectionId)
      || (resourceClassification(resource).alsoInCollections || []).includes(collectionId);
  }

  function resourceTags(resource) {
    return [...(resource.tags || []), ...(resourceClassification(resource).tags || [])];
  }

  function displayItems(resources) {
    const items = [];
    const seenFamilies = new Set();
    resources.forEach((resource) => {
      const family = resourceFamilyByPath.get(resource.path);
      if (!family) {
        items.push({ resource });
        return;
      }
      if (seenFamilies.has(family.id)) return;
      seenFamilies.add(family.id);
      const variants = (family.paths || [])
        .map((path) => published.find((candidate) => candidate.path === path))
        .filter(Boolean);
      if (variants.length) items.push({ family, variants });
    });
    return items;
  }

  // Ordre des cartes dans une section. Par défaut l'alphabet : une ressource ajoutée
  // plus tard se range toute seule au bon endroit, sans que personne ait à y penser.
  // Un « rang » explicite reprend la main là où la progression compte — sur l'abaque de
  // Gerbert, additions puis soustractions puis multiplications, que l'alphabet inverse.
  function compareCards(a, b) {
    const rangA = Number.isFinite(a.rang) ? a.rang : Infinity;
    const rangB = Number.isFinite(b.rang) ? b.rang : Infinity;
    if (rangA !== rangB) return rangA - rangB;
    return String(a.title || "").localeCompare(String(b.title || ""), "fr", { numeric: true });
  }

  function collectionCardRank(collectionId, path) {
    if (collectionId !== "splat") return Infinity;
    if (path === "outils/splat_tache_barre.html") return 0;
    if (path === "outils/splat.html") return 1;
    if (path === "outils/splat_equations.html") return 2;
    if (path === "outils/equasplat.html") return 3;
    // ÉquaBarre, le jumeau en barres d'ÉquaSplat, juste après lui ; ÉquaScribe (en chantier) en dernier (11/10/2026).
    if (path === "outils/equabarre.html") return 4;
    if (path === "outils/equascribe.html") return 5;
    // Pour la classe : les livrets d'abord, puis « Comment on joue ? » (famille de rang 7) — 11/10/2026.
    if (path === "outils/livrets_splat.html") return 6;
    return Infinity;
  }

  function cardSortKey(item) {
    if (item.resource) {
      const section = collectionSection(state.collection, item.resource.path);
      if (section) return { title: item.resource.title, rang: section.paths.indexOf(item.resource.path) };
      const collectionRank = collectionCardRank(state.collection, item.resource.path);
      if (Number.isFinite(collectionRank)) return { title: item.resource.title, rang: collectionRank };
    }
    if (item.family) return { title: item.family.title, rang: item.family.rang };
    return { title: item.resource.title, rang: resourceClassification(item.resource).rang };
  }

  function sortCards(items) {
    return items.slice().sort((a, b) => compareCards(cardSortKey(a), cardSortKey(b)));
  }

  // Une ressource publiée = un chemin du catalogue, même si sa carte regroupe
  // plusieurs variantes. Les dossiers ne s'ajoutent jamais à leurs contenus.
  function uniqueResources(resources) {
    return [...new Map(resources.map((resource) => [resource.path, resource])).values()];
  }

  function resourceCount(resources) {
    return uniqueResources(resources).length;
  }

  function resourceCountLabel(count) {
    return `${count} ressource${count > 1 ? "s" : ""}`;
  }

  function resourcesFromCards(items, collections = []) {
    return uniqueResources([
      ...items.flatMap((item) => item.variants || [item.resource]),
      ...collections.flatMap((collection) => collectionResources(collection.id))
    ]);
  }

  function childNotions(parentId) {
    return catalogue.notions.filter((notion) => notion.parent === parentId);
  }

  function notionResources(notionId, domainId = "") {
    const children = childNotions(notionId);
    if (children.length) {
      return uniqueResources(children.flatMap((child) => notionResources(child.id, domainId)));
    }
    const resources = published.filter((resource) => (
      (!domainId || resource.domains.includes(domainId)) &&
      resourceBelongsToNotion(resource, notionId) &&
      !resourceBelongsToCollapsedCollection(resource)
    ));
    return resourcesFromCards(displayItems(resources), matchingNotionCollections(notionId));
  }

  function notionResourceCount(notionId, domainId = "") {
    return resourceCount(notionResources(notionId, domainId));
  }

  function collectionResources(collectionId) {
    const children = (catalogue.collections || []).filter((collection) => collection.parent === collectionId);
    if (children.length) {
      return uniqueResources(children.flatMap((child) => collectionResources(child.id)));
    }
    return resourcesFromCards(displayItems(published.filter((resource) => resourceShownInCollection(resource, collectionId))));
  }

  function collectionResourceCount(collectionId) {
    return resourceCount(collectionResources(collectionId));
  }

  function resourceFacets(resource) {
    const facets = new Set();
    const types = resource.types || [];
    const uses = resource.uses || [];
    const tags = resourceTags(resource);
    const source = normalise([resource.title, resource.path, resource.description, ...(resource.keywords || []), ...tags].join(" "));

    if (uses.includes("manipuler") || types.includes("plateau")) facets.add("manipuler");
    if (uses.includes("entrainer") || types.includes("exerciseur")) facets.add("entrainer");
    if (types.includes("generateur") || source.includes("generateur") || source.includes("maker")) facets.add("generer");
    if (
      source.match(/gabarit|rapporteur|materiel|cartes|grille|patron|tuiles a decouper/) ||
      (resource.filters || []).includes("materiel-imprimer")
    ) facets.add("gabarits");
    if (resource.kind === "document" || types.includes("imprimable") || uses.includes("imprimer")) facets.add("imprimer");
    if (source.match(/activite|seance|recherche|enquete|detective|puzzle|problemes|narration|feuille coupee/)) facets.add("activites");
    if (source.match(/cours|synthese/) || resource.path.includes("livret_litteral")) facets.add("cours");
    if (
      resource.domains.includes("jeux-recherches") ||
      tags.some((tag) => ["jeu", "strategie", "exploration"].includes(normalise(tag))) ||
      source.match(/yavalath|tables modulaires|grand pari/)
    ) facets.add("jeux");
    return facets;
  }

  function domainHref(domainId) {
    return `?domain=${encodeURIComponent(domainId)}`;
  }

  function renderDomains() {
    domainGrid.hidden = false;
    notionGrid.hidden = true;
    resourceGrid.hidden = true;
    notionGrid.innerHTML = "";
    resourceGrid.innerHTML = "";

    const cards = mainDomainIds.map((domainId) => {
      const domain = domainMap.get(domainId);
      const count = domainResourceCount(domainId);
      const design = domainDesign[domainId] || {};
      const tag = count ? "a" : "div";
      const attributes = count
        ? `href="${escapeHtml(domainHref(domainId))}" data-domain-card="${escapeHtml(domainId)}"`
        : `data-domain-card="${escapeHtml(domainId)}" data-domain-disabled="true" aria-disabled="true"`;
      return `<${tag} class="domain-card${count ? "" : " domain-card-disabled"}" ${attributes} style="${domainStyle(domainId)}">
        <span class="domain-card-icon" aria-hidden="true">${icon(design.icon)}</span>
        <span class="domain-card-copy"><strong>${escapeHtml(domain.title)}</strong><small>${escapeHtml(domain.short)}</small><em>${count ? `${count} ressource${count > 1 ? "s" : ""}` : "Bientôt"}</em></span>
        <span class="domain-card-arrow" aria-hidden="true">${count ? "→" : ""}</span>
      </${tag}>`;
    });

    ["jeux-recherches", "cps"].forEach((domainId) => {
      const domain = domainMap.get(domainId);
      const count = domainResourceCount(domainId);
      const tag = "a";
      const attributes = `href="${escapeHtml(domainHref(domainId))}" data-domain-card="${escapeHtml(domainId)}"`;
      cards.push(`<${tag} class="domain-card domain-card-secondary" ${attributes} style="${domainStyle(domainId)}">
        <span class="domain-card-icon" aria-hidden="true">${icon(domainDesign[domainId].icon)}</span>
        <span class="domain-card-copy"><strong>${escapeHtml(domain.title)}</strong><small>${escapeHtml(domain.short)}</small><em>${count ? `${count} ressource${count > 1 ? "s" : ""}` : "Bientôt"}</em></span>
        <span class="domain-card-arrow" aria-hidden="true">→</span>
      </${tag}>`);
    });
    domainGrid.innerHTML = cards.join("");
  }

  function matchingNotions() {
    return catalogue.notions.filter((notion) => {
      if (state.domain && notion.domain !== state.domain) return false;
      if (notion.parent) return false;
      if (notionDesign[notion.id]?.hiddenFromBrowse) return false;
      if (!notionResourceCount(notion.id, notion.domain) && !notionDesign[notion.id]?.showWhenEmpty) return false;
      if (state.query && !allWordsMatch(notionHaystack(notion), state.query)) return false;
      return true;
    });
  }

  function matchingCollections() {
    return (catalogue.collections || []).filter((collection) => {
      if (state.domain && collection.domain !== state.domain) return false;
      if (collection.parent) return false;
      if (collection.hiddenFromBrowse) return false;
      return collectionResourceCount(collection.id) > 0;
    });
  }

  function collectionRootId(collectionId) {
    let collection = collectionMap.get(collectionId);
    const visited = new Set();
    while (collection?.parent && !visited.has(collection.id)) {
      visited.add(collection.id);
      collection = collectionMap.get(collection.parent) || collection;
    }
    return collection?.id || collectionId;
  }

  function matchingSearchCollections() {
    if (!state.query) return [];
    const candidates = (catalogue.collections || []).filter((collection) => {
      if (collection.searchable === false) return false;
      if (!collectionResourceCount(collection.id)) return false;
      const design = collectionDesign[collection.id] || {};
      const notionTitles = (collection.notions || []).map((id) => notionMap.get(id)?.title || "");
      return allWordsMatch([
        collection.title,
        design.description,
        ...notionTitles
      ].join(" "), state.query);
    });
    const titleMatches = candidates.filter((collection) => allWordsMatch(collection.title, state.query));
    if (!titleMatches.length) return candidates;
    const titleMatchIds = new Set(titleMatches.map((collection) => collection.id));
    return titleMatches.filter((collection) => {
      let parentId = collection.parent;
      while (parentId) {
        if (titleMatchIds.has(parentId)) return false;
        parentId = collectionMap.get(parentId)?.parent || "";
      }
      return true;
    });
  }

  function matchingNotionCollections(notionId) {
    if (!notionId) return [];
    return (catalogue.collections || []).filter((collection) => (
      !collection.parent
      && collection.collapseInNotion
      && (collection.notions || []).includes(notionId)
      && collectionResourceCount(collection.id) > 0
    ));
  }

  function childCollections(collectionId) {
    return (catalogue.collections || []).filter((collection) => (
      collection.parent === collectionId && collectionResourceCount(collection.id) > 0
    )).sort(compareCards);
  }

  function resourceHaystack(resource) {
    const domains = resource.domains.map((id) => domainMap.get(id)?.title || "");
    const notions = resource.notions.map((id) => notionMap.get(id)?.title || "");
    const collections = resourceCollections(resource).map((id) => collectionMap.get(id)?.title || id);
    return [
      resource.title,
      resource.description,
      ...(resource.keywords || []),
      ...resourceTags(resource),
      ...domains,
      ...notions,
      ...collections
    ].join(" ");
  }

  function matchingResources() {
    const collectionTitleMatches = state.query && !state.notion && !state.collection
      ? new Set((catalogue.collections || [])
        .filter((collection) => collection.searchable !== false && allWordsMatch(collection.title, state.query))
        .map((collection) => collectionRootId(collection.id)))
      : new Set();
    const resources = published.filter((resource) => {
      if (state.domain && !resource.domains.includes(state.domain)) return false;
      if (state.notion && !resourceBelongsToNotion(resource, state.notion)) return false;
      if (state.notion && resourceBelongsToCollapsedCollection(resource)) return false;
      if (state.collection && !resourceShownInCollection(resource, state.collection)) return false;
      if (collectionTitleMatches.size && resourceCollections(resource).some((id) => collectionTitleMatches.has(collectionRootId(id)))) return false;
      if (state.query && !allWordsMatch(resourceHaystack(resource), state.query)) return false;
      return true;
    });
    return resources;
  }

  function notionHref(notion) {
    return `?domain=${encodeURIComponent(notion.domain)}&notion=${encodeURIComponent(notion.id)}`;
  }

  function collectionHref(collection) {
    if (collection.navigation === "hub" && collection.hub) return collection.hub;
    return `?domain=${encodeURIComponent(collection.domain)}&collection=${encodeURIComponent(collection.id)}`;
  }

  function renderNotions(notions, collections) {
    domainGrid.hidden = true;
    notionGrid.hidden = false;
    resourceGrid.hidden = true;
    resourceGrid.innerHTML = "";
    const notionCards = notions.map((notion) => {
      const design = notionDesign[notion.id] || {};
      const count = notionResourceCount(notion.id, notion.domain);
      const tag = count ? "a" : "article";
      const attributes = count
        ? `data-notion-card="${escapeHtml(notion.id)}" href="${escapeHtml(notionHref(notion))}"`
        : `data-notion-card="${escapeHtml(notion.id)}" data-notion-disabled="true" aria-disabled="true"`;
      return `<${tag} class="notion-card${count ? "" : " notion-card-disabled"}" ${attributes} style="${domainStyle(notion.domain)}">
        <span class="notion-top">
          <span class="notion-icon">${design.thumbnail ? thumbnailMarkup(design.thumbnail) : icon(design.icon)}</span>
          <h3>${escapeHtml(notion.title)}</h3>
        </span>
        <p>${escapeHtml(design.description || "Découvrir les outils de ce thème.")}</p>
        <span class="notion-count">${count ? `${count} ressource${count > 1 ? "s" : ""}` : "Bientôt"}</span>
      </${tag}>`;
    });
    const collectionCards = collections.map((collection) => {
      const design = collectionDesign[collection.id] || {};
      const count = collectionResourceCount(collection.id);
      const hasThumbnail = Boolean(design.thumbnail);
      const operationEntry = isOperationEntry(collection);
      return `<a class="notion-card ${operationEntry ? "operation-entry-card" : "collection-card"}${hasThumbnail ? " collection-card-visual" : ""}" data-collection-card="${escapeHtml(collection.id)}" href="${escapeHtml(collectionHref(collection))}" style="${domainStyle(collection.domain)}">
        ${hasThumbnail ? `<span class="resource-thumbnail collection-card-thumbnail">${thumbnailMarkup(design.thumbnail)}</span>` : ""}
        ${operationEntry ? "" : `<span class="collection-label">Collection</span>`}
        <span class="notion-top">
          ${hasThumbnail ? "" : collectionVisual(collection)}
          <h3>${escapeHtml(collection.title)}</h3>
        </span>
        <p>${escapeHtml(design.description || (operationEntry ? "Choisir l’outil adapté à cet usage." : "Retrouver cette collection d’outils."))}</p>
        <span class="notion-count">${resourceCountLabel(count)}</span>
      </a>`;
    });
    notionGrid.innerHTML = [...notionCards, ...collectionCards].join("") || `<p class="empty-state">Aucun thème ne correspond à cette recherche.</p>`;
  }

  function resourceMeta(resource) {
    const notion = notionMap.get(resourcePrimaryNotion(resource));
    const fallback = (resource.types || []).map((id) => typeMap.get(id)?.label).find(Boolean);
    return notion?.title || fallback || "Outil interactif";
  }

  const resourceUseOrder = ["manipuler", "projeter", "imprimer", "entrainer"];
  const primaryUseByGroup = {
    manipuler: "manipuler",
    entrainer: "entrainer",
    imprimer: "imprimer"
  };

  function usageLabels(uses, group) {
    const declared = new Set(uses || []);
    const primaryUse = primaryUseByGroup[group];
    const secondary = resourceUseOrder.filter((id) => declared.has(id) && id !== primaryUse);
    const selected = secondary.length
      ? secondary.slice(0, 2)
      : resourceUseOrder.filter((id) => declared.has(id)).slice(0, 2);
    return selected.map((id) => useMap.get(id)?.label).filter(Boolean);
  }

  function resourceUsageMeta(resource, group = primaryResourceGroup(resource)) {
    return usageLabels(resource.uses, group).join(" · ");
  }

  function familyUsageMeta(family, variants) {
    const commonUses = resourceUseOrder.filter((id) => variants.every((resource) => (resource.uses || []).includes(id)));
    const sourceUses = commonUses.length ? commonUses : (variants[0]?.uses || []);
    return usageLabels(sourceUses, family.group).join(" · ");
  }

  const resourceGroups = [
    { id: "manipuler", label: "Manipuler et visualiser" },
    { id: "entrainer", label: "S’entraîner" },
    { id: "generer", label: "Créer et personnaliser" },
    { id: "imprimer", label: "Prêts à imprimer" },
    { id: "activites", label: "Activités et séances" },
    { id: "cours", label: "Cours et progressions" },
    { id: "jeux", label: "Jeux et explorations" },
    { id: "classe", label: "Pour la classe" }
  ];

  const resourceGroupIds = new Set(resourceGroups.map((group) => group.id));

  // Mise en page propre à une collection (page Splat, 11/10/2026, idée de Claire) : l'ordre de
  // ses sections, et les cartes qu'on y range dans une autre section que d'habitude.
  // Les sections non citées suivent dans l'ordre général. Ailleurs (notions, recherche), rien ne change.
  const collectionLayouts = {
    splat: {
      groupOrder: ["classe", "jeux", "generer", "manipuler"],
      regroup: { "outils/livrets_splat.html": "classe" }
    },
    // Page Rekenrek (25/12/2026, ordre validé par Gwenaël) : rangée par thème, dans l'ordre où on apprend,
    // les fiches à imprimer avec les outils du même thème. L'ordre des chemins est l'ordre des cartes.
    // Un outil ajouté plus tard sans être cité ici s'affiche à la suite, dans sa section habituelle.
    rekenrek: {
      sections: [
        // L'appli de l'élève et, à côté, la même pour toute la classe (place choisie par Gwenaël le 26/12/2026).
        { id: "rekenrek-eleves", label: "Mon boulier : pour l’élève et pour la classe", paths: [
          "outils/bouliers/rekenrek/mon_boulier.html",
          "outils/bouliers/rekenrek/mon_boulier_classe.html"
        ] },
        { id: "rekenrek-montrer", label: "Montrer au tableau", paths: [
          "outils/bouliers/rekenrek/rekenrek.html"
        ] },
        { id: "rekenrek-lire", label: "Construire et lire un nombre", paths: [
          "outils/bouliers/rekenrek/pousser_des_nombres.html",
          "outils/bouliers/rekenrek/lecture_de_nombres.html",
          "outils/bouliers/rekenrek/lecture_0_100_generateur.html",
          "outils/bouliers/rekenrek/lecture_0_100_generateur2.html",
          "outils/bouliers/rekenrek/generateur_rekenrek_cartes.html"
        ] },
        { id: "rekenrek-completer", label: "Compléter à 10, 20 ou 100", paths: [
          "outils/bouliers/rekenrek/cache-cache.html",
          "outils/bouliers/rekenrek/cache cache.html",
          "outils/bouliers/rekenrek/cache cache barre.html"
        ] },
        { id: "rekenrek-comparer", label: "Trouver le voisin, comparer", paths: [
          "outils/bouliers/rekenrek/suivant_precedent.html",
          "outils/bouliers/rekenrek/comparateur.html",
          "outils/bouliers/rekenrek/voisins_generateur_compact.html"
        ] },
        { id: "rekenrek-doubles", label: "S’appuyer sur 5 et sur les doubles", paths: [
          "outils/bouliers/rekenrek/force_5.html",
          "outils/bouliers/rekenrek/force_5_soustraction.html",
          "outils/bouliers/rekenrek/jeu_des_doubles.html",
          "outils/bouliers/rekenrek/presque_doubles.html",
          "outils/bouliers/rekenrek/double_niv1.html",
          "outils/bouliers/rekenrek/double_niv2.html",
          "outils/bouliers/rekenrek/presque double.html",
          "outils/bouliers/rekenrek/rekenrek_sheet_generator_somme.html"
        ] },
        { id: "rekenrek-dizaine", label: "Passer la dizaine", paths: [
          "outils/bouliers/rekenrek/pont_dizaine.html",
          "outils/bouliers/rekenrek/grignoteur.html",
          "outils/bouliers/rekenrek/ajouter9_ajouter8.html",
          "outils/bouliers/rekenrek/enlever9_enlever8.html"
        ] },
        { id: "rekenrek-tables", label: "Tables et défis", paths: [
          "outils/bouliers/rekenrek/tables.html",
          "outils/bouliers/rekenrek/boss_final.html",
          "outils/bouliers/rekenrek/tables_generateur.html"
        ] },
        { id: "rekenrek-plus-loin", label: "Pour aller plus loin", paths: [
          "outils/bouliers/boulier_montessori/transition_rekenrek-montessori.html",
          "outils/bouliers/rekenrek/rekenrek_FD.html"
        ] }
      ]
    }
  };

  function groupsForCollection(collectionId) {
    const order = collectionLayouts[collectionId]?.groupOrder || [];
    const first = order.map((id) => resourceGroups.find((group) => group.id === id)).filter(Boolean);
    const sections = collectionLayouts[collectionId]?.sections || [];
    return [...sections, ...first, ...resourceGroups.filter((group) => !order.includes(group.id))];
  }

  function collectionSection(collectionId, path) {
    return collectionLayouts[collectionId]?.sections?.find((section) => section.paths.includes(path));
  }

  function displayResourceGroup(item) {
    const section = item.resource && collectionSection(state.collection, item.resource.path);
    if (section) return section.id;
    const regroup = collectionLayouts[state.collection]?.regroup;
    if (regroup && item.resource && resourceGroupIds.has(regroup[item.resource.path])) return regroup[item.resource.path];
    const familyGroup = item.family?.group;
    if (familyGroup && resourceGroupIds.has(familyGroup)) return familyGroup;
    const representative = item.resource || item.variants?.[0];
    return primaryResourceGroup(representative);
  }

  function primaryResourceGroup(resource) {
    const explicitGroup = resourceClassification(resource).primaryGroup;
    if (explicitGroup && resourceGroups.some((group) => group.id === explicitGroup)) return explicitGroup;
    const facets = resourceFacets(resource);
    const types = resource.types || [];
    const uses = resource.uses || [];
    const source = normalise([
      resource.title,
      resource.path,
      resource.description,
      ...(resource.keywords || []),
      ...resourceTags(resource)
    ].join(" "));

    // Les trois identités pédagogiques fortes priment sur le support technique.
    if (facets.has("jeux")) return "jeux";
    if (facets.has("activites")) return "activites";
    if (facets.has("cours")) return "cours";

    // Un entraînement suppose une boucle question-réponse avec validation.
    const hasResponseValidationLoop = types.includes("exerciseur") && (
      uses.includes("entrainer") ||
      source.match(/verifier|verification|valider|validation|score|feedback|correction automatique|reponse/)
    );
    if (hasResponseValidationLoop) return "entrainer";

    // Un support produit à partir de réglages est une création, même s’il s’imprime.
    if (facets.has("generer")) return "generer";

    // Les plateaux ouverts et objets déplaçables restent des manipulations.
    if (facets.has("manipuler")) return "manipuler";

    // Le dernier cas est un document fixe, directement prêt à imprimer.
    if (facets.has("gabarits")) return "imprimer";
    if (facets.has("imprimer")) return "imprimer";
    return "manipuler";
  }

  function isExternalResourcePath(value) {
    return /^https?:\/\//i.test(String(value || ""));
  }

  // Une ressource peut pointer vers une page du site (chemin relatif) ou vers une
  // référence extérieure (vidéo, article) : dans ce cas on n'ajoute pas le préfixe
  // du site et on ouvre dans un nouvel onglet.
  function resourceLinkAttributes(resource) {
    if (isExternalResourcePath(resource.path)) {
      return `href="${escapeHtml(resource.path)}" target="_blank" rel="noopener noreferrer"`;
    }
    const game = resourceClassification(resource).shortGame;
    const openInCatalogue = game !== "carres-gloutons" || state.notion === "jeux-courts";
    const gameAttribute = openInCatalogue && shortGames && Object.hasOwn(shortGames.games, game) ? ` data-short-game="${escapeHtml(game)}"` : "";
    // Une vidéo ou un PDF à regarder avant de le garder (« Comment on joue ? », 11/10/2026) : un nouvel onglet,
    // on regarde, puis on télécharge avec le bouton du navigateur ; la page Splat reste ouverte derrière.
    const newTabAttribute = resourceClassification(resource).newTab ? ` target="_blank" rel="noopener"` : "";
    return `href="${escapeHtml(rootPrefix + resource.path)}"${gameAttribute}${newTabAttribute}`;
  }

  function resourceCard(resource) {
    const domainId = resourceDisplayDomain(resource);
    const classification = resourceClassification(resource);
    const thumbnail = classification.thumbnail || resource.thumbnail;
    const title = classification.cardTitle || resource.title;
    const description = classification.cardDescription || resource.description;
    const group = primaryResourceGroup(resource);
    const usages = resourceUsageMeta(resource, group);
    return `<a class="resource-card${thumbnail ? " resource-card-visual" : ""}" ${resourceLinkAttributes(resource)} style="${domainStyle(domainId)}">
      ${thumbnail
        ? `<span class="resource-thumbnail">${thumbnailMarkup(thumbnail)}</span>`
        : `<span class="resource-type-icon">${typeIcon(resource, group)}</span>`}
      <span class="resource-copy"><h3>${escapeHtml(title)}</h3>${thumbnail ? `<span class="resource-description">${escapeHtml(description)}</span>` : `<span class="resource-meta">${escapeHtml(resourceMeta(resource))}</span>`}${usages ? `<span class="resource-meta resource-uses">${escapeHtml(usages)}</span>` : ""}</span>
      <span class="resource-arrow" aria-hidden="true">→</span>
    </a>`;
  }

  function variantLabel(resource, family) {
    const explicitLabel = family?.labels?.[resource.path];
    if (explicitLabel) return explicitLabel;
    const parts = resource.title.split("—");
    return (parts.length > 1 ? parts.at(-1) : resource.title).trim();
  }

  function resourceFamilyCard(family, variants) {
    const representative = variants[0];
    const domainId = resourceDisplayDomain(representative);
    // « hideCount » : une famille dont les variantes ne sont pas des versions du même outil (le film, la vidéo
    // et le diaporama de « Comment on joue ? ») n'affiche pas « 3 versions · » (11/10/2026).
    const versionLabel = family.hideCount ? "" : `${variants.length} version${variants.length > 1 ? "s" : ""}`;
    const thumbnail = family.thumbnail;
    const description = family.cardDescription || family.description || "Choisir une version.";
    const usages = familyUsageMeta(family, variants);
    return `<details class="resource-family-card${thumbnail ? " resource-family-card-visual" : ""}" style="${domainStyle(domainId)}">
      <summary class="resource-family-summary">
        ${thumbnail
          ? `<span class="resource-thumbnail">${thumbnailMarkup(thumbnail)}</span>`
          : `<span class="resource-type-icon">${typeIcon(representative, family.group)}</span>`}
        <span class="resource-copy"><h3>${escapeHtml(family.title)}</h3>${thumbnail ? `<span class="resource-description">${escapeHtml(versionLabel ? `${versionLabel} · ${description}` : description)}</span>` : `<span class="resource-meta">${escapeHtml(versionLabel ? `${versionLabel} · ${description}` : description)}</span>`}${usages ? `<span class="resource-meta resource-uses">${escapeHtml(usages)}</span>` : ""}</span>
        <span class="resource-family-toggle" aria-hidden="true">⌄</span>
      </summary>
      ${family.lignes ? familyRows(family, variants) : `<div class="resource-variants" aria-label="${escapeHtml(`Versions de ${family.title}`)}">
        ${variants.map((resource) => `<a ${resourceLinkAttributes(resource)}><span>${escapeHtml(variantLabel(resource, family))}</span><span aria-hidden="true">→</span></a>`).join("")}
      </div>`}
    </details>`;
  }

  // « lignes » : une ligne par contenu, avec « Voir » (la page en ligne) et « Télécharger » (le fichier), au lieu
  // d'une liste de liens qui se ressemblent tous (« Comment on joue ? » : le film et le diaporama, 11/10/2026).
  // « Télécharger » enregistre le fichier (attribut download) au lieu de l'ouvrir.
  const ICONE_VOIR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a.8.8 0 0 0 1.2.7l10.4-6.5a.8.8 0 0 0 0-1.4L9.2 4.8A.8.8 0 0 0 8 5.5z" fill="currentColor"/></svg>`;
  const ICONE_TELECHARGER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function familyRows(family, variants) {
    const parChemin = new Map(variants.map((resource) => [resource.path, resource]));
    const lignes = family.lignes
      .map((ligne) => ({ ligne, voir: parChemin.get(ligne.voir), fichier: parChemin.get(ligne.telecharger) }))
      .filter(({ voir, fichier }) => voir || fichier);
    return `<div class="resource-variants resource-variant-rows" aria-label="${escapeHtml(family.title)}">
        ${lignes.map(({ ligne, voir, fichier }) => `<div class="resource-variant-row">
          <span class="resource-variant-row-title">${escapeHtml(ligne.titre)}</span>
          <span class="resource-variant-row-actions">${voir ? `<a class="resource-variant-action" ${resourceLinkAttributes(voir)} aria-label="${escapeHtml(`Voir ${ligne.titre.toLowerCase()}`)}">${ICONE_VOIR}<span>Voir</span></a>` : ""}
          ${fichier ? `<a class="resource-variant-action" href="${escapeHtml(rootPrefix + fichier.path)}" download aria-label="${escapeHtml(`Télécharger ${ligne.titre.toLowerCase()}`)}">${ICONE_TELECHARGER}<span>Télécharger</span></a>` : ""}</span>
        </div>`).join("")}
      </div>`;
  }

  function collectionResourceCard(collection) {
    const design = collectionDesign[collection.id] || {};
    return `<a class="resource-card resource-card-visual collection-resource-card" data-collection-card="${escapeHtml(collection.id)}" href="${escapeHtml(collectionHref(collection))}" style="${domainStyle(collection.domain)}">
      <span class="resource-thumbnail collection-resource-icon">${icon(design.icon)}</span>
      <span class="resource-copy"><h3>${escapeHtml(collection.title)}</h3><span class="resource-description">${escapeHtml(design.description || "Retrouver cette collection d’outils.")}</span><span class="resource-meta">${resourceCountLabel(collectionResourceCount(collection.id))}</span></span>
      <span class="resource-arrow" aria-hidden="true">→</span>
    </a>`;
  }

  const PORTAIL_EVALUATIONS = { title: "Évaluations nationales", path: "outils/evaluations_nationales/",
    description: "Choisis ta classe de la 6e à la 3e, puis un sujet officiel ou un sujet jumeau.",
    keywords: ["évaluations nationales", "test de positionnement", "6e", "5e", "4e", "3e"], notions: [], domains: [] };

  function bestResultsBlock(resources) {
    if (!moteur || !moteur.chercher || !state.query.trim() || state.notion || state.collection) return "";
    const fiches = resources.map((resource) => ({
      resource, path: resource.path, title: resource.title, description: resource.description,
      keywords: [...(resource.keywords || []), ...resourceTags(resource)],
      notions: resource.notions.map((id) => notionMap.get(id)?.title || ""),
      collections: resourceCollections(resource).map((id) => collectionMap.get(id)?.title || ""),
      domains: resource.domains.map((id) => domainMap.get(id)?.title || "")
    }));
    const best = moteur.chercher([...fiches, PORTAIL_EVALUATIONS], state.query).slice(0, 3);
    const utile = best.some((entry) => !entry.fiche.resource || entry.lien !== entry.fiche.path || entry.indice);
    if (!best.length || (resources.length <= 3 && !utile)) return "";
    const cards = best.map(({ fiche, lien, indice }) => {
      // L'indice (« Choisis la table de 7… ») s'écrit DANS la carte, sous sa description.
      const hint = indice ? `<span class="resource-meta resource-hint">${escapeHtml(indice)}</span>` : "";
      if (!fiche.resource) {
        return `<a class="resource-card" href="${escapeHtml(rootPrefix + lien)}"><span class="resource-type-icon" aria-hidden="true"></span><span class="resource-copy"><h3>${escapeHtml(fiche.title)}</h3><span class="resource-meta">${escapeHtml(fiche.description)}</span>${hint}</span><span class="resource-arrow" aria-hidden="true">→</span></a>`;
      }
      let card = resourceCard(fiche.resource);
      if (lien !== fiche.path) card = card.replace(`href="${escapeHtml(rootPrefix + fiche.path)}"`, `href="${escapeHtml(rootPrefix + lien)}"`);
      return hint ? card.replace(/<\/span>(\s*<span class="resource-arrow")/, `${hint}</span>$1`) : card;
    });
    return `<section class="resource-group resource-group-best" aria-labelledby="resource-group-best">
        <div class="resource-group-heading"><h2 id="resource-group-best">Les plus proches de « ${escapeHtml(state.query.trim())} »</h2></div>
        <div class="resource-group-grid">${cards.join("")}</div>
      </section>`;
  }

  function renderResources(resources, directCollections = [], directTitle = "Accès direct") {
    domainGrid.hidden = true;
    notionGrid.hidden = true;
    resourceGrid.hidden = false;
    notionGrid.innerHTML = "";
    if (!resources.length && !directCollections.length) {
      const portail = bestResultsBlock([]);
      resourceGrid.innerHTML = state.notion
        ? `<p class="empty-state">Cet univers est prêt à accueillir ses premiers outils.</p>`
        : portail || `<div class="empty-state"><p>Aucun outil ne correspond à « ${escapeHtml(state.query.trim())} ».</p>
          <p>Essayez un mot plus court (« fraction », « tables », « Pythagore »), parcourez <a href="${escapeHtml(rootPrefix)}outils/toutes-les-ressources.html">toutes les ressources</a> ou <a href="${escapeHtml(rootPrefix)}outils/">les domaines</a>.</p></div>`;
      return;
    }

    const inlineCollections = directCollections.filter((collection) => collectionDesign[collection.id]?.inlineGroup);
    const separateCollections = directCollections.filter((collection) => !collectionDesign[collection.id]?.inlineGroup);

    const directAccess = separateCollections.length
      ? `<section class="search-direct" aria-labelledby="search-direct-title">
        <div class="resource-group-heading">
          <h2 id="search-direct-title">${escapeHtml(directTitle)}</h2>
        </div>
        <div class="search-direct-grid">${separateCollections.map((collection) => {
          const design = collectionDesign[collection.id] || {};
          const operationEntry = isOperationEntry(collection);
          return `<a class="notion-card ${operationEntry ? "operation-entry-card" : "collection-card"}" data-collection-card="${escapeHtml(collection.id)}" href="${escapeHtml(collectionHref(collection))}" style="${domainStyle(collection.domain)}">
            ${operationEntry ? "" : `<span class="collection-label">Collection</span>`}
            <span class="notion-top">
              ${collectionVisual(collection)}
              <h3>${escapeHtml(collection.title)}</h3>
            </span>
            <p>${escapeHtml(design.description || (operationEntry ? "Choisir l’outil adapté à cet usage." : "Retrouver cette collection d’outils."))}</p>
            <span class="notion-count">${resourceCountLabel(collectionResourceCount(collection.id))}</span>
          </a>`;
        }).join("")}</div>
      </section>`
      : "";

    const groups = groupsForCollection(state.collection);
    const grouped = new Map(groups.map((group) => [group.id, []]));
    const groupedCollections = new Map(groups.map((group) => [group.id, []]));
    displayItems(resources).forEach((item) => {
      const groupId = displayResourceGroup(item);
      grouped.get(groupId).push(item);
      // Une ressource peut aussi s'afficher dans une seconde section (« alsoInGroups ») :
      // « Un nombre, trois écritures » se projette (Manipuler) et fabrique son gabarit
      // (Créer / personnaliser), 03/12/2026. Même principe que alsoInNotions.
      if (item.resource) {
        (resourceClassification(item.resource).alsoInGroups || []).forEach((other) => {
          if (other !== groupId && grouped.has(other)) grouped.get(other).push(item);
        });
      }
    });
    inlineCollections.forEach((collection) => {
      groupedCollections.get(collectionDesign[collection.id]?.inlineGroup)?.push(collection);
    });
    const groupedResources = groups.map((group) => {
      const groupItems = sortCards(grouped.get(group.id));
      const groupCollections = groupedCollections.get(group.id).slice().sort(compareCards);
      const groupCount = resourceCount(resourcesFromCards(groupItems, groupCollections));
      if (!groupCount) return "";
      return `<section class="resource-group" aria-labelledby="resource-group-${escapeHtml(group.id)}">
        <div class="resource-group-heading">
          <h2 id="resource-group-${escapeHtml(group.id)}">${escapeHtml(group.label)}</h2>
          <span>${resourceCountLabel(groupCount)}</span>
        </div>
        <div class="resource-group-grid">${groupCollections.map(collectionResourceCard).join("")}${groupItems.map((item) => item.family
          ? resourceFamilyCard(item.family, item.variants)
          : resourceCard(item.resource)).join("")}</div>
      </section>`;
    }).join("");
    resourceGrid.innerHTML = directAccess + bestResultsBlock(resources) + groupedResources;
  }

  function render() {
    beginThumbnailRender();
    if (disposeGame) { disposeGame(); disposeGame = null; }
    if (gameView) gameView.hidden = !state.game;
    mainPanel.classList.toggle("catalogue-game-view", Boolean(state.game));
    clearButton.hidden = !state.query;

    const selectedNotion = notionMap.get(state.notion);
    const selectedCollection = collectionMap.get(state.collection);
    const selectedDomain = domainMap.get(state.domain);
    const showResources = Boolean(state.notion || state.collection || state.query);
    const level = viewLevel();
    const enteringDeepView = level === "domain" || level === "notion" || level === "collection" || level === "game";

    if (
      enteringDeepView &&
      !document.body.classList.contains("catalogue-is-deep") &&
      window.matchMedia("(min-width: 921px)").matches
    ) {
      const stageTop = Math.max(16, Math.round(siteShell.getBoundingClientRect().top));
      document.documentElement.style.setProperty("--catalogue-stage-top", `${stageTop}px`);
    }

    mainPanel.classList.toggle("catalogue-deep-view", enteringDeepView);
    const isSplatCollection = selectedCollection?.id === "splat";
    mainPanel.classList.toggle("catalogue-splat-view", isSplatCollection);
    if (splatUniverseMark) splatUniverseMark.hidden = !isSplatCollection;
    document.body.classList.toggle("catalogue-is-deep", enteringDeepView);
    document.body.classList.toggle("catalogue-is-search", level === "search");
    mainPanel.dataset.catalogueView = level;
    renderBreadcrumb(level, selectedDomain, selectedNotion, selectedCollection);

    if (state.game && gameView) {
      domainGrid.hidden = true;
      notionGrid.hidden = true;
      resourceGrid.hidden = true;
      pageTitle.textContent = shortGames.games[state.game];
      heroLead.textContent = "";
      disposeGame = shortGames.mount(gameView, state.game, returnToShortGames);
      return;
    }

    if (!state.domain && !state.notion && !state.query) {
      renderDomains();
      pageTitle.textContent = "Explorer les outils";
      heroLead.textContent = "Recherchez un outil ou choisissez un domaine.";
      title.textContent = "Choisissez un domaine";
      summary.textContent = resourceCountLabel(resourceCount(published));
      return;
    }

    if (showResources) {
      const notionChildren = selectedNotion ? childNotions(selectedNotion.id) : [];
      if (notionChildren.length) {
        renderNotions(notionChildren, []);
        pageTitle.textContent = selectedNotion.title;
        heroLead.textContent = notionDesign[selectedNotion.id]?.description || "Choisissez une notion.";
        title.textContent = "Choisissez une notion";
        summary.textContent = `${resourceCountLabel(notionResourceCount(selectedNotion.id, state.domain))} · ${notionChildren.length} notion${notionChildren.length > 1 ? "s" : ""}`;
        return;
      }

      const children = selectedCollection ? childCollections(selectedCollection.id) : [];
      if (children.length) {
        renderNotions([], children);
        pageTitle.textContent = selectedCollection.title;
        heroLead.textContent = collectionDesign[selectedCollection.id]?.description || "Choisissez une famille d’outils.";
        title.textContent = `Choisissez un outil — ${selectedCollection.title}`;
        summary.textContent = `${resourceCountLabel(collectionResourceCount(selectedCollection.id))} · ${children.length} famille${children.length > 1 ? "s" : ""}`;
        return;
      }

      const resources = matchingResources();
      const directCollections = selectedNotion
        ? matchingNotionCollections(selectedNotion.id)
        : (state.query ? matchingSearchCollections() : []);
      const onlyOperationEntries = directCollections.length > 0
        && directCollections.every(isOperationEntry);
      renderResources(
        resources,
        directCollections,
        selectedNotion && onlyOperationEntries ? "Choisir une opération" : selectedNotion ? "Choisir une famille" : "Accès direct"
      );

      if (selectedCollection) {
        pageTitle.textContent = selectedCollection.title;
        heroLead.textContent = collectionDesign[selectedCollection.id]?.description || "Les outils disponibles dans cette collection.";
        title.textContent = `Les outils — ${selectedCollection.title}`;
      } else if (selectedNotion) {
        pageTitle.textContent = selectedNotion.title;
        heroLead.textContent = notionDesign[selectedNotion.id]?.description || "Les outils disponibles pour ce thème.";
        title.textContent = `Les outils — ${selectedNotion.title}`;
      } else {
        pageTitle.textContent = "Résultats de la recherche";
        heroLead.textContent = `Les outils correspondant à « ${state.query.trim()} ».`;
        title.textContent = "Outils trouvés";
      }

      summary.textContent = [
        resourceCountLabel(resourceCount(resourcesFromCards(displayItems(resources), directCollections))),
        directCollections.length
          ? `${directCollections.length} ${selectedNotion && onlyOperationEntries ? `opération${directCollections.length > 1 ? "s" : ""}` : selectedNotion ? `famille${directCollections.length > 1 ? "s" : ""}` : `accès direct${directCollections.length > 1 ? "s" : ""}`}`
          : ""
      ].filter(Boolean).join(" · ");
      return;
    }

    const notions = matchingNotions();
    const collections = matchingCollections();
    renderNotions(notions, collections);
    pageTitle.textContent = selectedDomain ? selectedDomain.title : "Choisissez une notion";
    heroLead.textContent = selectedDomain
      ? `Les thèmes de ${selectedDomain.title.toLowerCase()} présents sur maths&go.`
      : "Retrouvez les notions illustrées de maths&go.";
    title.textContent = state.query
      ? "Notions trouvées"
      : (selectedDomain?.id === "algebre"
        ? "Choisissez un univers"
        : (selectedDomain ? "Choisissez une notion ou une collection" : "Les notions"));
    summary.textContent = notions.length || collections.length
      ? [
        selectedDomain ? resourceCountLabel(domainResourceCount(selectedDomain.id)) : "",
        notions.length ? `${notions.length} notion${notions.length > 1 ? "s" : ""}` : "",
        collections.length ? `${collections.length} collection${collections.length > 1 ? "s" : ""}` : ""
      ].filter(Boolean).join(" · ")
      : "Cette porte est prête pour les prochaines ressources.";
  }

  domainGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-domain-card]");
    if (!button) return;
    if (button.dataset.domainDisabled === "true") return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const fromLevel = viewLevel();
    rememberCurrentScroll();
    state.domain = button.dataset.domainCard || "";
    state.game = "";
    state.notion = "";
    state.collection = "";
    state.query = "";
    searchInput.value = "";
    writeHistory("push", fromLevel);
    render();
    moveToTopAndFocus();
  });

  function openNotionOrCollection(event) {
    const link = event.target.closest("[data-notion-card], [data-collection-card]");
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.dataset.notionDisabled === "true") return;
    const collection = collectionMap.get(link.dataset.collectionCard);
    const notion = notionMap.get(link.dataset.notionCard);
    if (!collection && !notion) return;
    if (collection?.navigation === "hub" && collection.hub) return;
    event.preventDefault();
    const fromLevel = viewLevel();
    rememberCurrentScroll();
    state.domain = collection?.domain || notion.domain;
    state.game = "";
    state.notion = notion?.id || "";
    state.collection = collection?.id || "";
    state.query = "";
    searchInput.value = "";
    writeHistory("push", fromLevel);
    render();
    moveToTopAndFocus();
  }

  notionGrid.addEventListener("click", openNotionOrCollection);
  resourceGrid.addEventListener("click", openNotionOrCollection);

  // Une famille dépliée grandit seule (11/10/2026). La grille étire chaque carte à la hauteur de la plus
  // haute de sa rangée : déplier « Comment on joue ? » agrandissait aussi « Les livrets SPLAT! » à côté.
  // Les cartes de la rangée gardent leur hauteur de carte fermée ; les autres rangées ne bougent pas.
  function hauteurFermee(carte) {
    const variantes = carte.open && carte.querySelector(".resource-variants");
    if (!variantes) return carte.getBoundingClientRect().height;
    variantes.style.display = "none";
    const hauteur = carte.getBoundingClientRect().height;
    variantes.style.display = "";
    return hauteur;
  }

  function caleRangeesDesFamilles() {
    resourceGrid.querySelectorAll(".resource-group-grid").forEach((grille) => {
      const cartes = [...grille.children];
      cartes.forEach((carte) => { carte.style.alignSelf = ""; carte.style.minHeight = ""; });
      if (!grille.querySelector(":scope > .resource-family-card[open]")) return;
      cartes.forEach((carte) => { carte.style.alignSelf = "start"; });
      const rangees = new Map();
      cartes.forEach((carte) => {
        const haut = Math.round(carte.offsetTop);
        if (!rangees.has(haut)) rangees.set(haut, []);
        rangees.get(haut).push(carte);
      });
      rangees.forEach((rangee) => {
        if (!rangee.some((carte) => carte.matches(".resource-family-card[open]"))) {
          rangee.forEach((carte) => { carte.style.alignSelf = ""; });
          return;
        }
        const hauteur = Math.max(...rangee.map(hauteurFermee));
        rangee.forEach((carte) => { if (!carte.open) carte.style.minHeight = `${hauteur}px`; });
      });
    });
  }

  // « toggle » ne remonte pas : on l'écoute à la capture
  resourceGrid.addEventListener("toggle", (event) => {
    if (event.target.matches?.(".resource-family-card")) caleRangeesDesFamilles();
  }, true);
  let calageEnAttente = false;
  window.addEventListener("resize", () => {
    if (calageEnAttente) return;
    calageEnAttente = true;
    requestAnimationFrame(() => { calageEnAttente = false; caleRangeesDesFamilles(); });
  });

  resourceGrid.addEventListener("click", (event) => {
    const link = event.target.closest("[data-short-game]");
    if (!link || !gameView || !shortGames || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!Object.hasOwn(shortGames.games, link.dataset.shortGame)) return;
    event.preventDefault();
    const fromLevel = viewLevel();
    rememberCurrentScroll();
    state.game = link.dataset.shortGame;
    state.domain = "jeux-recherches";
    state.notion = "jeux-courts";
    state.collection = "";
    state.query = "";
    searchInput.value = "";
    writeHistory("push", fromLevel);
    render();
    moveToTopAndFocus();
  });

  function returnToShortGames() {
    if (history.state?.fromLevel === "notion" && state.game) {
      pendingBreadcrumbFocusLevel = "notion";
      pendingBreadcrumbFocusCard = "";
      history.back();
      return;
    }
    state.game = "";
    state.domain = "jeux-recherches";
    state.notion = "jeux-courts";
    state.collection = "";
    writeHistory("replace");
    render();
    moveToTopAndFocus();
  }

  let searchUrlTimer = 0;
  searchInput.addEventListener("input", () => {
    state.game = "";
    state.query = searchInput.value;
    state.notion = "";
    state.collection = "";
    render();
    window.clearTimeout(searchUrlTimer);
    searchUrlTimer = window.setTimeout(() => writeHistory("replace"), 400);
  });

  clearButton.addEventListener("click", () => {
    searchInput.value = "";
    state.query = "";
    searchInput.focus();
    render();
  });

  breadcrumb.addEventListener("click", (event) => {
    const control = event.target.closest("[data-breadcrumb-target]");
    if (!control) return;
    const target = control.dataset.breadcrumbTarget;
    if (target === "short-games") { returnToShortGames(); return; }
    state.game = "";

    if (target === "notion-parent") {
      const parentId = control.dataset.notionParent || notionMap.get(state.notion)?.parent || "";
      if (!parentId || !notionMap.has(parentId)) return;
      if (history.state?.fromLevel === "notion") {
        pendingBreadcrumbFocusLevel = "notion";
        pendingBreadcrumbFocusCard = state.notion;
        history.back();
        return;
      }
      state.domain = notionMap.get(parentId).domain;
      state.notion = parentId;
      state.collection = "";
      writeHistory("replace");
      render();
      moveToTopAndFocus();
      return;
    }

    if (target === "domain") {
      if ((state.notion || state.collection) && history.state?.fromLevel === "domain") {
        pendingBreadcrumbFocusLevel = "domain";
        pendingBreadcrumbFocusCard = state.notion || state.collection;
        history.back();
        return;
      }
      state.domain = notionMap.get(state.notion)?.domain || collectionMap.get(state.collection)?.domain || state.domain;
      state.notion = "";
      state.collection = "";
      writeHistory("replace");
      render();
      moveToTopAndFocus();
      return;
    }

    if (target === "entry") {
      const entryHistoryOffset = history.state?.entryHistoryOffset || 0;
      if (entryHistoryOffset > 0) {
        pendingBreadcrumbFocusLevel = "entry";
        pendingBreadcrumbFocusCard = "";
        history.go(-entryHistoryOffset);
        return;
      }
      state.domain = "";
      state.notion = "";
      state.collection = "";
      state.query = "";
      searchInput.value = "";
      writeHistory("replace");
      render();
      moveToEntryChooserAndFocus();
    }
  });

  window.addEventListener("popstate", (event) => {
    const breadcrumbFocusLevel = pendingBreadcrumbFocusLevel;
    const breadcrumbFocusCard = pendingBreadcrumbFocusCard;
    pendingBreadcrumbFocusLevel = "";
    pendingBreadcrumbFocusCard = "";
    const urlWasSanitised = stateFromUrl();
    if (urlWasSanitised) writeHistory("replace", event.state?.fromLevel || null);
    searchInput.value = state.query;
    render();
    const scrollY = Number.isFinite(event.state?.scrollY) ? event.state.scrollY : 0;
    afterLayout(() => {
      const destinationY = breadcrumbFocusLevel === "entry"
        ? entryChooserTop()
        : scrollY;
      focusBreadcrumbDestination(breadcrumbFocusLevel, breadcrumbFocusCard);
      scrollInstantlyTo(destinationY);
      if (breadcrumbFocusLevel === "entry") rememberCurrentScroll();
    });
  });

  const urlWasSanitised = stateFromUrl();
  searchInput.value = state.query;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  writeHistory("replace", urlWasSanitised ? null : (history.state?.fromLevel || null));
  render();
})();
