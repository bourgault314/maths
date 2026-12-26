import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const catalogueSourceUrl = new URL("../assets/js/catalogue-refonte-data.js", import.meta.url);
const catalogueScriptUrl = new URL("../assets/js/catalogue-refonte.js", import.meta.url);

const catalogueScript = readFileSync(catalogueScriptUrl, "utf8");
const catalogueStyles = readFileSync(new URL("../assets/css/catalogue-refonte.css", import.meta.url), "utf8");

// Le comparateur est extrait du fichier livré au navigateur puis exécuté tel quel :
// le test ne réimplémente pas la règle, il fait tourner celle qui part en ligne.
function loadCompareCards() {
  const bloc = catalogueScript.match(/function compareCards\(a, b\) \{[\s\S]*?\n {2}\}/);
  assert.ok(bloc, "compareCards doit rester une fonction isolée de catalogue-refonte.js.");
  const sandbox = {};
  vm.runInNewContext(`${bloc[0]}\nthis.compareCards = compareCards;`, sandbox);
  return sandbox.compareCards;
}

function loadCollectionCardRank() {
  const bloc = catalogueScript.match(/function collectionCardRank\(collectionId, path\) \{[\s\S]*?\n {2}\}/);
  assert.ok(bloc, "collectionCardRank doit rester une fonction isolée de catalogue-refonte.js.");
  const sandbox = {};
  vm.runInNewContext(`${bloc[0]}\nthis.collectionCardRank = collectionCardRank;`, sandbox);
  return sandbox.collectionCardRank;
}

function loadCatalogue() {
  const context = vm.createContext({ window: {} });
  vm.runInContext(readFileSync(catalogueSourceUrl, "utf8"), context, {
    filename: catalogueSourceUrl.pathname
  });
  return context.window.MATHSGO_CATALOGUE;
}

const compareCards = loadCompareCards();
const collectionCardRank = loadCollectionCardRank();
const catalogue = loadCatalogue();
const classifications = catalogue.resourceClassifications || {};
const families = catalogue.resourceFamilies || [];
const familyByPath = new Map();
for (const family of families) {
  for (const path of family.paths || []) familyByPath.set(path, family);
}

// Reproduit le repli des variantes sur une carte unique, comme displayItems.
function cardsFor(collectionId, groupId) {
  const seen = new Set();
  const cards = [];
  for (const resource of catalogue.resources) {
    if (resource.status !== "published") continue;
    const classification = classifications[resource.path] || {};
    if (!(classification.collections || []).includes(collectionId)) continue;
    const family = familyByPath.get(resource.path);
    if (family) {
      if (seen.has(family.id)) continue;
      seen.add(family.id);
      if (family.group === groupId) cards.push({ title: family.title, rang: family.rang });
      continue;
    }
    if (classification.primaryGroup === groupId) {
      cards.push({ title: resource.title, rang: classification.rang });
    }
  }
  return cards.sort(compareCards).map((card) => card.title);
}

test("le tri est réellement branché sur le rendu des sections", () => {
  assert.match(
    catalogueScript,
    /const groupItems = sortCards\(grouped\.get\(group\.id\)\);/,
    "renderResources doit trier les cartes d’une section avant de les écrire."
  );
  assert.match(
    catalogueScript,
    /collection\.parent === collectionId && collectionResourceCount\(collection\.id\) > 0\s*\)\)\.sort\(compareCards\);/,
    "les sous-familles d’une collection doivent passer par le même comparateur."
  );
  assert.match(
    catalogueScript,
    /function sortCards\(items\) \{\s*return items\.slice\(\)\.sort\(\(a, b\) => compareCards\(cardSortKey\(a\), cardSortKey\(b\)\)\);\s*\}/,
    "sortCards doit trier une copie, sans réordonner la liste d’origine."
  );
  assert.match(
    catalogueScript,
    /const collectionRank = collectionCardRank\(state\.collection, item\.resource\.path\);/,
    "le rang propre à une collection doit alimenter la clé du tri final."
  );
  assert.match(
    catalogueScript,
    /if \(item\.family\) return \{ title: item\.family\.title, rang: item\.family\.rang \};/,
    "une carte de famille doit tirer son rang de la famille, pas d’une de ses variantes."
  );
});

test("sans rang, les cartes d’une section suivent l’alphabet", () => {
  const cartes = [
    { title: "Tables de multiplication" },
    { title: "Ajouter 8 ou 9" },
    { title: "Le Grignoteur" }
  ].sort(compareCards);
  assert.deepEqual(cartes.map((c) => c.title), [
    "Ajouter 8 ou 9",
    "Le Grignoteur",
    "Tables de multiplication"
  ]);
});

test("un rang explicite passe devant l’alphabet, et les cartes sans rang suivent", () => {
  const cartes = [
    { title: "Aaa sans rang" },
    { title: "Zzz rang 2", rang: 2 },
    { title: "Mmm rang 1", rang: 1 }
  ].sort(compareCards);
  assert.deepEqual(cartes.map((c) => c.title), [
    "Mmm rang 1",
    "Zzz rang 2",
    "Aaa sans rang"
  ]);
});

test("Splat affiche Petit Splat, Splat classique, puis Splat équations", () => {
  const paths = [
    "outils/splat_equations.html",
    "outils/splat.html",
    "outils/splat_tache_barre.html"
  ];
  paths.sort((a, b) => collectionCardRank("splat", a) - collectionCardRank("splat", b));
  assert.deepEqual(paths, [
    "outils/splat_tache_barre.html",
    "outils/splat.html",
    "outils/splat_equations.html"
  ]);
  assert.equal(collectionCardRank("", "outils/splat.html"), Infinity, "l’ordre spécial reste limité à la collection Splat.");
});

// « Prêts à imprimer » de la collection Splat, trié comme à l’écran : la clé de cardSortKey
// (rang propre à la collection, sinon celui de la classification) passée au vrai comparateur.
test("dans la collection Splat, les livrets tiennent en une seule carte", () => {
  const imprimer = Array.from(catalogue.resources)
    .filter((resource) => resource.status === "published")
    .filter((resource) => {
      const classification = classifications[resource.path] || {};
      return (classification.collections || []).includes("splat") && classification.primaryGroup === "imprimer";
    })
    .map((resource) => {
      const rang = collectionCardRank("splat", resource.path);
      return { path: resource.path, title: resource.title, rang: Number.isFinite(rang) ? rang : classifications[resource.path].rang };
    })
    .sort(compareCards)
    .map((carte) => carte.path);
  assert.deepEqual(imprimer, [
    "outils/livrets_splat.html"
  ], "Une seule carte « Les livrets SPLAT! » depuis le lot L : elle mène aux livrets de tous les mondes.");
});

// La page Splat (11/10/2026, idée de Claire, ordre choisi par Gwenaël) : les sections dans son ordre
// à elle, extraites du fichier livré au navigateur et exécutées telles quelles.
function loadSplatLayout() {
  const groupes = catalogueScript.match(/const resourceGroups = \[[\s\S]*?\n {2}\];/);
  const mises = catalogueScript.match(/const collectionLayouts = \{[\s\S]*?\n {2}\};/);
  const ordre = catalogueScript.match(/function groupsForCollection\(collectionId\) \{[\s\S]*?\n {2}\}/);
  assert.ok(groupes && mises && ordre, "resourceGroups, collectionLayouts et groupsForCollection doivent rester isolés.");
  const sandbox = {};
  vm.runInNewContext(`${groupes[0]}\n${mises[0]}\n${ordre[0]}\nthis.groupsForCollection = groupsForCollection;\nthis.collectionLayouts = collectionLayouts;`, sandbox);
  return sandbox;
}

test("la page Splat : Pour la classe, l’univers, Créer, puis Manipuler ; ailleurs l’ordre ne change pas", () => {
  const { groupsForCollection, collectionLayouts } = loadSplatLayout();
  assert.deepEqual(Array.from(groupsForCollection("splat").slice(0, 4), (groupe) => groupe.label), [
    "Pour la classe",
    "Jeux et explorations",
    "Créer et personnaliser",
    "Manipuler et visualiser"
  ]);
  assert.equal(groupsForCollection("").map((groupe) => groupe.id).join(","), "manipuler,entrainer,generer,imprimer,activites,cours,jeux,classe");
  assert.equal(groupsForCollection("montessori")[0].id, "manipuler", "une autre collection garde l’ordre général.");
  assert.equal(collectionLayouts.splat.regroup["outils/livrets_splat.html"], "classe", "sur la page Splat, les livrets montent dans « Pour la classe ».");
  assert.equal(classifications["outils/livrets_splat.html"].primaryGroup, "imprimer", "ailleurs (recherche), les livrets restent « Prêts à imprimer ».");
});

test("page Splat : les livrets puis « Comment on joue ? » ; ÉquaSplat, ÉquaBarre puis ÉquaScribe", () => {
  const famille = families.find((f) => f.id === "splat-comment-on-joue");
  assert.ok(famille, "la famille « Comment on joue ? » existe");
  assert.equal(famille.group, "classe");
  assert.deepEqual(Array.from(famille.paths), [
    "outils/splat_intro.html",
    "outils/splat_diaporama.html",
    "outils/splat_comment_on_joue.mp4",
    "outils/splat_comment_on_joue_diaporama.pdf"
  ]);
  // une ligne par contenu, « Voir » et « Télécharger » (11/10/2026) : plus quatre liens qui se ressemblent
  assert.deepEqual(JSON.parse(JSON.stringify(famille.lignes)), [
    { titre: "Le film", voir: "outils/splat_intro.html", telecharger: "outils/splat_comment_on_joue.mp4" },
    { titre: "Le diaporama", voir: "outils/splat_diaporama.html", telecharger: "outils/splat_comment_on_joue_diaporama.pdf" }
  ]);
  for (const ligne of famille.lignes) for (const chemin of [ligne.voir, ligne.telecharger]) assert.ok(famille.paths.includes(chemin), chemin);
  assert.equal(famille.cardDescription, "Le film et le diaporama : à voir en ligne ou à télécharger.");
  assert.match(catalogueScript, /\$\{family\.lignes \? familyRows\(family, variants\) : /);
  assert.match(catalogueScript, /href="\$\{escapeHtml\(rootPrefix \+ fichier\.path\)\}" download aria-label=/);
  assert.match(catalogueScript, /<span>Voir<\/span><\/a>/);
  assert.match(catalogueScript, /<span>Télécharger<\/span><\/a>/);
  // sur un écran étroit, les deux boutons passent ensemble sous le titre
  assert.match(catalogueStyles, /\.resource-variant-row \{\n  display: flex;\n  flex-wrap: wrap;/);
  assert.match(catalogueStyles, /\.resource-variant-row-title \{\n  flex: 1 0 auto;/);
  // le diaporama en ligne (l'ancien diaporama d'avant le film) s'ouvre directement diapo par diapo (11/10/2026)
  assert.equal(famille.labels["outils/splat_diaporama.html"], "Le diaporama en ligne");
  assert.ok(!classifications["outils/splat_diaporama.html"]?.newTab, "le diaporama en ligne s’ouvre dans l’onglet");
  const cartes = [
    { title: famille.title, rang: famille.rang },
    { title: "Les livrets SPLAT!", rang: collectionCardRank("splat", "outils/livrets_splat.html") }
  ].sort(compareCards);
  assert.deepEqual(cartes.map((c) => c.title), ["Les livrets SPLAT!", "Comment on joue ?"]);
  // la carte ne dit pas « 4 versions · » (le film, les diaporamas et la vidéo ne sont pas des versions d’un même outil),
  // et la vidéo et le PDF s’ouvrent dans un nouvel onglet : on regarde, puis on télécharge (11/10/2026)
  assert.equal(famille.hideCount, true);
  assert.match(catalogueScript, /const versionLabel = family\.hideCount \? "" : /);
  assert.equal(famille.labels["outils/splat_comment_on_joue.mp4"], "La vidéo (MP4)");
  assert.equal(famille.labels["outils/splat_comment_on_joue_diaporama.pdf"], "Le diaporama (PDF)");
  for (const path of ["outils/splat_comment_on_joue.mp4", "outils/splat_comment_on_joue_diaporama.pdf"]) {
    assert.equal(classifications[path].newTab, true, path);
  }
  assert.ok(!classifications["outils/splat_intro.html"]?.newTab, "le film en ligne s’ouvre dans l’onglet");
  assert.match(catalogueScript, /const newTabAttribute = resourceClassification\(resource\)\.newTab \? ` target="_blank" rel="noopener"` : "";/);
  const manipuler = ["outils/equascribe.html", "outils/equabarre.html", "outils/equasplat.html"]
    .sort((a, b) => collectionCardRank("splat", a) - collectionCardRank("splat", b));
  assert.deepEqual(manipuler, ["outils/equasplat.html", "outils/equabarre.html", "outils/equascribe.html"]);
});

// Une famille dépliée grandit seule : les cartes de sa rangée gardent leur hauteur de carte fermée
// (« Les livrets SPLAT! » grandissait avec « Comment on joue ? », relevé par Gwenaël le 11/10/2026).
test("déplier une famille n’agrandit pas les autres cartes de sa rangée", () => {
  assert.match(catalogueScript, /function caleRangeesDesFamilles\(\) \{/);
  // recalé à chaque ouverture ou fermeture (« toggle » ne remonte pas : écouté à la capture) et au redimensionnement
  assert.match(catalogueScript, /resourceGrid\.addEventListener\("toggle", \(event\) => \{\n\s*if \(event\.target\.matches\?\.\("\.resource-family-card"\)\) caleRangeesDesFamilles\(\);\n\s*\}, true\);/);
  assert.match(catalogueScript, /window\.addEventListener\("resize", \(\) => \{[\s\S]{0,160}caleRangeesDesFamilles\(\);/);
  // sans famille dépliée, rien n’est touché : toutes les cartes restent étirées comme avant
  assert.match(catalogueScript, /cartes\.forEach\(\(carte\) => \{ carte\.style\.alignSelf = ""; carte\.style\.minHeight = ""; \}\);\n\s*if \(!grille\.querySelector\(":scope > \.resource-family-card\[open\]"\)\) return;/);
  // dans la rangée de la famille dépliée, les autres cartes gardent la hauteur de la rangée fermée
  assert.match(catalogueScript, /const hauteur = Math\.max\(\.\.\.rangee\.map\(hauteurFermee\)\);\n\s*rangee\.forEach\(\(carte\) => \{ if \(!carte\.open\) carte\.style\.minHeight = `\$\{hauteur\}px`; \}\);/);
});

test("ÉquaBarre s’affiche dans la page Splat sans quitter Schémas en barres", () => {
  const equabarre = classifications["outils/equabarre.html"];
  assert.deepEqual(Array.from(equabarre.alsoInCollections), ["splat"]);
  assert.ok(!(equabarre.collections || []).includes("splat"),
    "membre de la collection Splat, ÉquaBarre serait replié dans sa carte et disparaîtrait de la notion Schémas en barres.");
  assert.match(catalogueScript, /if \(state\.collection && !resourceShownInCollection\(resource, state\.collection\)\) return false;/);
  assert.match(catalogueScript, /function resourceBelongsToCollapsedCollection\(resource\) \{\n {4}return resourceCollections\(resource\)/,
    "le repli dans les notions ne regarde que les vraies collections, pas alsoInCollections.");
});

test("les niveaux numérotés se rangent dans l’ordre des nombres", () => {
  const cartes = [
    { title: "Générateur Rekenrek — doubles, niveau 10" },
    { title: "Générateur Rekenrek — doubles, niveau 2" },
    { title: "Générateur Rekenrek — doubles, niveau 1" }
  ].sort(compareCards);
  assert.deepEqual(cartes.map((c) => c.title), [
    "Générateur Rekenrek — doubles, niveau 1",
    "Générateur Rekenrek — doubles, niveau 2",
    "Générateur Rekenrek — doubles, niveau 10"
  ]);
});

test("l’abaque de Gerbert garde sa progression : additions, soustractions, multiplications", () => {
  assert.deepEqual(cardsFor("gerbert", "entrainer"), [
    "Abaque de Gerbert – Additions",
    "Abaque de Gerbert – Soustractions",
    "Abaque de Gerbert — Multiplications"
  ], "L’alphabet coincerait les multiplications entre les additions et les soustractions.");
});

test("la vidéo ouvre les références de Gerbert, les deux textes IREM suivent", () => {
  assert.deepEqual(cardsFor("gerbert", "cours"), [
    "L’abaque de Gerbert — origine, histoire, utilisation",
    "L’abaque de Gerbert, par Alain Busser",
    "De l’abaque à jetons au calcul posé, par Nathalie Daval et Dominique Tournès"
  ]);
});

test("hors de sa page (recherche), Rekenrek garde l’ordre général", () => {
  assert.deepEqual(cardsFor("rekenrek", "manipuler"), [
    "Rekenrek interactif",
    "Du Rekenrek au boulier Montessori",
    "Rekenrek — fractions et centièmes",
    "Mon boulier en classe"
  ], "Le Rekenrek interactif ouvre la section, la transition Montessori suit, puis viennent les fractions et centièmes.");

  assert.deepEqual(cardsFor("rekenrek", "entrainer"), [
    "Ajouter 8 ou 9",
    "Enlever 8 ou 9",
    "Force 5 — additions",
    "Force 5 — soustractions",
    "Le Challenge Calcul",
    "Le Grignoteur",
    "Le Pont de la Dizaine",
    "Mon boulier",
    "Rekenrek - Le Voisin (Suivant/Précédent)",
    "Rekenrek — comparer et ranger",
    "Rekenrek — construire un nombre",
    "Rekenrek — entraînement aux doubles",
    "Rekenrek — entraînement aux presque-doubles",
    "Rekenrek — lecture flash",
    "Rekenrek — perles cachées",
    "Tables de multiplication"
  ]);
});

test("la page Rekenrek est rangée par thème, sans perdre ni répéter un outil", () => {
  const { groupsForCollection, collectionLayouts } = loadSplatLayout();
  const sections = Array.from(collectionLayouts.rekenrek.sections);
  assert.deepEqual(sections.map((section) => section.label), [
    "Mon boulier : pour l’élève et pour la classe",
    "Montrer au tableau",
    "Construire et lire un nombre",
    "Compléter à 10, 20 ou 100",
    "Trouver le voisin, comparer",
    "S’appuyer sur 5 et sur les doubles",
    "Passer la dizaine",
    "Tables et défis",
    "Pour aller plus loin"
  ]);
  assert.deepEqual(Array.from(groupsForCollection("rekenrek").slice(0, sections.length), (groupe) => groupe.id), sections.map((section) => section.id));
  const ranges = sections.flatMap((section) => Array.from(section.paths));
  const publies = Array.from(catalogue.resources)
    .filter((resource) => resource.status === "published")
    .map((resource) => resource.path)
    .filter((path) => (classifications[path]?.collections || []).includes("rekenrek"));
  assert.equal(new Set(ranges).size, ranges.length, "un outil n’apparaît que dans un thème.");
  // « Mon boulier » a sa place réservée avant même d’être au catalogue.
  const attendus = new Set([...publies, "outils/bouliers/rekenrek/mon_boulier.html"]);
  assert.deepEqual([...ranges].sort(), [...attendus].sort(), "tout outil publié du Rekenrek a sa place dans un thème.");
});

test("les quatre familles de bouliers gardent l’ordre voulu par Gwenaël", () => {
  // Array.from ramène la liste dans ce realm : les tableaux nés dans le contexte vm
  // ont un autre Array.prototype, et deepStrictEqual compare les prototypes.
  const familles = Array.from(catalogue.collections || [])
    .filter((collection) => collection.parent === "bouliers")
    .sort(compareCards)
    .map((collection) => collection.title);
  assert.deepEqual(familles, [
    "Rekenrek",
    "Boulier Montessori",
    "Abaque de Gerbert",
    "Soroban"
  ], "L’alphabet mettrait Gerbert en tête ; l’ordre choisi va du plus courant au plus rare.");
});

test("le générateur de fiches rentre dans le rang avec ses frères", () => {
  const generateurs = cardsFor("rekenrek", "generer");
  assert.deepEqual(generateurs, [
    "Générateur de cartes Rekenrek",
    "Générateur Rekenrek — compléments cachés",
    "Générateur Rekenrek — dizaines et unités",
    "Générateur Rekenrek — doubles, niveau 1",
    "Générateur Rekenrek — doubles, niveau 2",
    "Générateur Rekenrek — fiches",
    "Générateur Rekenrek — lecture de 0 à 100",
    "Générateur Rekenrek — nombres voisins",
    "Générateur Rekenrek — presque-doubles",
    "Générateur Rekenrek — schémas et compléments",
    "Générateur Rekenrek — tables de multiplication"
  ]);
  assert.ok(
    !generateurs.some((titre) => /^REKENREK/.test(titre)),
    "Plus aucun générateur ne doit crier son nom en capitales et finir isolé en fin de section."
  );
});

// Deux cartes à égalité laisseraient leur ordre à l'ordre du fichier de données,
// c'est-à-dire au hasard de la date d'ajout — précisément ce qu'on vient de corriger.
test("aucune section du site ne laisse deux cartes à égalité", () => {
  const groups = ["manipuler", "entrainer", "generer", "imprimer", "activites", "cours", "jeux", "classe"];
  const ex_aequo = [];
  for (const collection of catalogue.collections) {
    for (const group of groups) {
      const cards = cardsFor(collection.id, group).map((title) => ({ title }));
      for (let i = 0; i < cards.length; i += 1) {
        for (let j = i + 1; j < cards.length; j += 1) {
          if (compareCards(cards[i], cards[j]) === 0) {
            ex_aequo.push(`${collection.id} / ${group} : « ${cards[i].title} »`);
          }
        }
      }
    }
  }
  assert.deepEqual(ex_aequo, []);
});
