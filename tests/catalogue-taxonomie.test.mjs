import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const catalogueSourceUrl = new URL("../assets/js/catalogue-refonte-data.js", import.meta.url);

function loadCatalogue() {
  const context = vm.createContext({ window: {} });
  vm.runInContext(readFileSync(catalogueSourceUrl, "utf8"), context, {
    filename: catalogueSourceUrl.pathname
  });
  assert.ok(context.window.MATHSGO_CATALOGUE, "Le fichier doit exposer window.MATHSGO_CATALOGUE.");
  return context.window.MATHSGO_CATALOGUE;
}

const catalogue = loadCatalogue();
const resources = Array.from(catalogue.resources || []);
const published = resources.filter((resource) => resource.status === "published");
const classifications = catalogue.resourceClassifications || {};
const families = Array.from(catalogue.resourceFamilies || []);
const resourcesByPath = new Map(resources.map((resource) => [resource.path, resource]));
const publishedByPath = new Map(published.map((resource) => [resource.path, resource]));

const allowedGroups = new Set([
  "manipuler",
  "entrainer",
  "generer",
  "imprimer",
  "activites",
  "cours",
  "jeux",
  "classe" // « Pour la classe », la section de tête de la page Splat (11/10/2026)
]);

const expectedGroupCounts = {
  manipuler: 47, // + Mon boulier en classe (26/12/2026), + Le volume du pavé droit et du cube (26/11/2026), + Un nombre, trois écritures — au tableau (03/12/2026)
  entrainer: 34, // + Anzan × ÷ (26/12/2026), + Flash Anzan (22/10/2026), + Défi conversions (07/12/2026)
  generer: 34,
  imprimer: 32, // + les épreuves de soroban (26/12/2026), + le gabarit « Un nombre, trois écritures » (01/12/2026)
  activites: 15, // + le Module Attention (11/11/2026)
  cours: 12, // la progression SPLAT! cycle 3 (Digipad) masquée le 25/09/2026 : « ça on enlève » ; livrets bleu/jaune et Mathigon retirés le 06/11/2026
  jeux: 12,
  classe: 4 // « Comment on joue ? » de la page Splat : le film, la vidéo, le diaporama PDF, puis le diaporama en ligne (11/10/2026)
};

const expectedVisibleCardCounts = {
  manipuler: 43, // + Mon boulier en classe (26/12/2026), + Le volume du pavé droit et du cube (26/11/2026), + Un nombre, trois écritures — au tableau (03/12/2026)
  entrainer: 32, // + Anzan × ÷ (26/12/2026), + Défi conversions (07/12/2026)
  generer: 34,
  imprimer: 29, // + les épreuves de soroban (26/12/2026), + le gabarit « Un nombre, trois écritures » (01/12/2026)
  activites: 13, // + le Module Attention (11/11/2026)
  cours: 8,
  jeux: 12,
  classe: 1
};

function resolvedPrimaryGroup(resource) {
  return classifications[resource.path]?.primaryGroup || null;
}

function assertPathsInGroup(group, paths) {
  for (const path of paths) {
    const resource = publishedByPath.get(path);
    assert.ok(resource, `${path} doit rester une ressource publiée.`);
    assert.equal(resolvedPrimaryGroup(resource), group, `${path} doit être classée dans « ${group} ».`);
  }
}

test("le catalogue conserve 200 entrées dont 190 publiées", () => {
  assert.equal(catalogue.schemaVersion, 5);
  assert.equal(resources.length, 200); // + Anzan × ÷ (26/12/2026), + Mon boulier en classe (26/12/2026), + Mon boulier (25/12/2026), + Trois pyramides, un cube (23/12/2026), + Défi conversions (07/12/2026), + la page Papiers à imprimer (12/11/2026), + Le volume du pavé droit et du cube (26/11/2026), + le gabarit « Un nombre, trois écritures » (01/12/2026), + son outil au tableau (03/12/2026)
  assert.equal(published.length, 190);
  assert.equal(new Set(resources.map((resource) => resource.path)).size, resources.length, "Chaque chemin doit être unique.");
});

test("la recherche gabarit trouve les fiches Thalès mais pas le générateur de matériel décimal", () => {
  const normalise = (value) => value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const matches = new Set(published
    .filter((resource) => normalise([
      resource.title,
      resource.description,
      ...(resource.keywords || []),
      ...(classifications[resource.path]?.tags || [])
    ].join(" ")).includes("gabarit"))
    .map((resource) => resource.path));

  for (const path of [
    "outils/fiche_thales_direct_a_verifier.pdf",
    "outils/fiche_reciproque_thales.pdf",
    "outils/fiche_thales_criteres_a_verifier.pdf",
    "outils/multiples_et_fractions_d_une_quantite.pdf",
    "outils/gabarit_droites_graduees.pdf",
    "outils/gabarit_reperes_plan.pdf",
    "outils/angles/gabarit_somme_angles_triangle.pdf",
    "outils/fractions/gabarit_un_nombre_trois_ecritures.pdf"
  ]) {
    assert.ok(matches.has(path), `${path} doit sortir pour la recherche « gabarit ».`);
  }
  assert.ok(
    !matches.has("outils/fabrication_materiel/numeration_decimale_maker.html"),
    "Le générateur de matériel décimal n'est pas un gabarit plastifiable à remplir."
  );
});

test("chaque ressource a un groupe principal déterministe parmi les huit groupes autorisés", () => {
  const missing = resources
    .filter((resource) => !resolvedPrimaryGroup(resource))
    .map((resource) => resource.path);
  assert.deepEqual(missing, [], "Ajouter classifications[path].primaryGroup à chaque ressource.");

  const invalid = resources
    .map((resource) => [resource.path, resolvedPrimaryGroup(resource)])
    .filter(([, group]) => !allowedGroups.has(group));
  assert.deepEqual(invalid, [], "Aucun autre identifiant de groupe ne doit être utilisé.");

  assert.deepEqual(
    [...new Set(published.map(resolvedPrimaryGroup))].sort(),
    [...allowedGroups].sort(),
    "Les huit groupes doivent être représentés."
  );

  const inconsistentNotions = published
    .filter((resource) => {
      const primaryNotion = classifications[resource.path]?.primaryNotion;
      return primaryNotion && !(resource.notions || []).includes(primaryNotion);
    })
    .map((resource) => resource.path);
  assert.deepEqual(inconsistentNotions, [], "La notion principale doit aussi être déclarée sur la ressource.");
});

test("aucune carte publiée ne conserve la description générique", () => {
  const genericDescription = /^Une ressource maths&go pour travailler(?:\b|…|\.\.\.)/i;
  const rawGeneric = published
    .filter((resource) => genericDescription.test((resource.description || "").trim()))
    .map((resource) => resource.path);
  const offenders = published
    .filter((resource) => {
      const effectiveDescription = classifications[resource.path]?.cardDescription || resource.description || "";
      return genericDescription.test(effectiveDescription.trim());
    })
    .map((resource) => resource.path);
  assert.deepEqual(rawGeneric, [], "Nettoyer aussi la description source, pas seulement le texte de carte.");
  assert.deepEqual(offenders, []);
});

test("la répartition arbitrée des 183 ressources reste stable", () => {
  const actual = Object.fromEntries([...allowedGroups].map((group) => [group, 0]));
  for (const resource of published) actual[resolvedPrimaryGroup(resource)] += 1;
  assert.deepEqual(actual, expectedGroupCounts);
});

test("les murs et les outils Rekenrek respectent la frontière manipulation, entraînement et génération", () => {
  assertPathsInGroup("generer", [
    "outils/fractions/mur_fractions.html",
    "outils/plateaux_manipulation/mur_diviseurs.html",
    "outils/bouliers/rekenrek/double_niv1.html",
    "outils/bouliers/rekenrek/double_niv2.html",
    "outils/bouliers/rekenrek/presque double.html",
    "outils/bouliers/rekenrek/cache cache.html",
    "outils/bouliers/rekenrek/cache cache barre.html"
  ]);

  assertPathsInGroup("manipuler", [
    "outils/plateaux_manipulation/mur_diviseurs_pgcd.html"
  ]);

  assertPathsInGroup("entrainer", [
    "outils/bouliers/rekenrek/ajouter9_ajouter8.html",
    "outils/bouliers/rekenrek/enlever9_enlever8.html",
    "outils/bouliers/rekenrek/force_5.html",
    "outils/bouliers/rekenrek/force_5_soustraction.html",
    "outils/bouliers/rekenrek/grignoteur.html",
    "outils/bouliers/rekenrek/pont_dizaine.html",
    "outils/bouliers/rekenrek/jeu_des_doubles.html",
    "outils/bouliers/rekenrek/suivant_precedent.html",
    "outils/bouliers/rekenrek/presque_doubles.html",
    "outils/bouliers/rekenrek/cache-cache.html",
    "outils/bouliers/rekenrek/comparateur.html",
    "outils/bouliers/rekenrek/pousser_des_nombres.html",
    "outils/bouliers/rekenrek/lecture_de_nombres.html",
    "outils/bouliers/rekenrek/tables.html"
  ]);
});

test("les arbitrages pédagogiques clés restent explicites", () => {
  assertPathsInGroup("cours", [
    "outils/fiche_thales_direct_a_verifier.pdf",
    "outils/fiche_reciproque_thales.pdf",
    "outils/fiche_thales_criteres_a_verifier.pdf",
    "outils/tuiles_algebriques/livret_litteral_blanc_gris.pdf",
    "outils/tuiles_algebriques/livret_litteral_vert_rouge.pdf",
    "outils/nombres_relatifs/nombres_relatifs_couleur_mathsgo.pdf",
    "outils/nombres_relatifs/nombres_relatifs_vert_rouge_ecriture_blanche.pdf",
    "outils/nombres_relatifs/nombres_relatifs_gris_blanc.pdf",
    "outils/nombres_relatifs/nombres_relatifs_vert_rouge_contour_noir.pdf"
  ]);

  assertPathsInGroup("activites", [
    "outils/club_maths/jeu_du_chaos.html",
    "outils/detective_des_grandeurs_additive__1.pdf",
    "outils/detective_des_grandeurs_additive__2.pdf",
    "outils/detective_des_grandeurs_multiplicative__1.pdf",
    "outils/fractions_multiples_problemes.pdf",
    "outils/plateaux_manipulation/puzzle_brousseau.html",
    "cps/bilan-s1.html",
    "cps/module-attention.html"
  ]);

  // Le Moulin de Pythagore est d'abord un plateau que l'on manipule : on y
  // déplace des pièces librement, sans déroulé de séance imposé.
  assertPathsInGroup("manipuler", ["outils/plateaux_manipulation/moulin_pythagore.html"]);

  assertPathsInGroup("generer", ["outils/labo-des-regularites.html"]);
  assertPathsInGroup("entrainer", [
    "auto/index.html",
    "outils/calcul_mental/coffres_magiques_solo.html",
    "outils/calcul_mental/defi_tables.html",
    "outils/calcul_mental/defi_calcul_modules.html",
    "outils/calcul_mental/flash_anzan.html"
  ]);
  assertPathsInGroup("imprimer", ["outils/angles/fiche_angles_triangles.pdf"]);
  assertPathsInGroup("jeux", [
    "outils/club_maths/carres_gloutons.html",
    "outils/club_maths/coffres_magiques.html",
    "outils/club_maths/tables_modulaires.html",
    "outils/chat/index.html"
  ]);
});

test("« Chat, c’est toi le chat ! » tient dans une seule carte qui mène à toutes ses formes", () => {
  const carte = publishedByPath.get("outils/chat/index.html");
  const classification = classifications["outils/chat/index.html"] || {};

  assert.ok(carte, "La page du jeu doit être la seule entrée du catalogue.");
  assert.equal(carte.title, "Chat, c’est toi le chat !");
  assert.equal(carte.kind, "tool");
  assert.deepEqual(Array.from(carte.uses || []), ["manipuler", "projeter", "imprimer"]);
  assert.deepEqual(
    Array.from(carte.domains || []),
    ["geometrie", "jeux-recherches"],
    "La carte doit rester en géométrie et apparaître aussi dans les jeux."
  );
  assert.deepEqual(
    Array.from(carte.notions || []),
    ["reperage", "strategie"],
    "La carte doit être accessible depuis Repérage et Jeux de stratégie."
  );
  assert.equal(classification.primaryGroup, "jeux");
  assert.equal(
    classification.primaryNotion,
    undefined,
    "La carte ne doit pas limiter l’affichage à une seule de ses deux notions."
  );
  assert.equal(
    classification.thumbnail,
    "assets/img/thumbnails/reperage/chat-cest-toi-le-chat-monde.png?v=1"
  );
  assert.equal(families.some((family) => (family.paths || []).includes(carte.path)), false);

  for (const texte of [carte.description, classification.cardDescription]) {
    assert.match(texte, /en ligne/i, "La carte doit annoncer le jeu en ligne.");
    assert.match(texte, /projeter/i, "La carte doit annoncer les défis à projeter.");
    assert.match(texte, /imprimer/i, "La carte doit annoncer les cartes à imprimer.");
    assert.doesNotMatch(texte, /\bGS\s*[-–—]\s*CP\b/i);
  }
  for (const keyword of ["cycle 3", "cycle 4", "école élémentaire", "collège", "jeu en ligne"]) {
    assert.ok(
      Array.from(carte.keywords || []).includes(keyword),
      `La carte doit conserver le mot-clé « ${keyword} ».`
    );
  }
  for (const tag of ["cycle-3", "cycle-4", "ecole-elementaire", "college", "jeu-en-ligne"]) {
    assert.ok(
      Array.from(classification.tags || []).includes(tag),
      `La carte doit conserver le tag « ${tag} ».`
    );
  }

  const pageUrl = new URL("../outils/chat/index.html", import.meta.url);
  const page = readFileSync(pageUrl, "utf8");
  assert.match(
    page,
    /de la maternelle au collège/i,
    "La page du jeu porte désormais l’âge du public, que les six anciennes cartes affichaient."
  );

  const regroupees = [
    "outils/chat-cest-toi-le-chat-en-ligne.html",
    "outils/chat-cest-toi-le-chat-projection.html",
    "outils/chat-cest-toi-le-chat-guide.pdf",
    "outils/chat-cest-toi-le-chat.pdf",
    "outils/chat-cest-toi-le-chat-recto-verso.pdf",
    "outils/chat-cest-toi-le-chat-cartes-compactes.pdf",
    "outils/chat-cest-toi-le-chat-cartes-compactes-recto-verso.pdf"
  ];
  for (const chemin of regroupees) {
    assert.equal(
      resourcesByPath.has(chemin),
      false,
      `${chemin} ne doit plus occuper sa propre carte du catalogue.`
    );
    assert.ok(
      existsSync(new URL(`../${chemin}`, import.meta.url)),
      `${chemin} doit rester en ligne.`
    );
    assert.ok(
      page.includes(`href="../${chemin.slice("outils/".length)}"`),
      `${chemin} doit rester atteignable depuis la page du jeu.`
    );
  }
});

test("les tableaux de proportionnalité partagent une carte avec deux choix explicites", () => {
  const withCoefficientPath = "outils/gabarits_proportionnalite_tableaux.pdf";
  const withoutCoefficientPath = "outils/gabarit_proportionnalite_tableau_sans_coefficient.pdf";
  const family = families.find(({ id }) => id === "gabarits-proportionnalite-tableaux");

  assert.equal(family?.title, "Tableaux de proportionnalité");
  assert.equal(family?.group, "imprimer");
  assert.deepEqual(Array.from(family?.paths || []), [withCoefficientPath, withoutCoefficientPath]);
  assert.equal(family?.labels?.[withCoefficientPath], "Avec coefficient");
  assert.equal(family?.labels?.[withoutCoefficientPath], "Sans coefficient");
});

test("la division posée forme une entrée d’opération, avec entraînement et gabarits trouvables", () => {
  const collection = Array.from(catalogue.collections || []).find(({ id }) => id === "division-posee");
  const appPath = "outils/division-posee/division-posee.html";
  const trainingPath = "outils/division-posee/division-posee-interactive.html";
  const templatePaths = [
    "outils/division-posee/gabarit-division-euclidienne.pdf",
    "outils/division-posee/gabarit-division-decimale.pdf"
  ];

  assert.equal(collection?.hiddenFromBrowse, true);
  assert.equal(collection?.collapseInNotion, true);
  assert.equal(collection?.navigation, "hub");
  assert.equal(collection?.presentation, "operation");
  assert.deepEqual(Array.from(collection?.notions || []), ["calculs-poses"]);
  assert.equal(classifications[appPath]?.primaryNotion, "calculs-poses");
  assert.equal(classifications[appPath]?.primaryGroup, "manipuler");
  assert.equal(classifications[trainingPath]?.primaryNotion, "calculs-poses");
  assert.equal(classifications[trainingPath]?.primaryGroup, "entrainer");
  assert.ok(publishedByPath.has(trainingPath));

  for (const path of templatePaths) {
    const resource = publishedByPath.get(path);
    assert.ok(resource, `${path} doit rester publié.`);
    assert.equal(classifications[path]?.primaryNotion, "calculs-poses");
    assert.equal(classifications[path]?.primaryGroup, "imprimer");
    assert.match(
      `${resource.title} ${(resource.keywords || []).join(" ")} ${(classifications[path]?.tags || []).join(" ")}`,
      /gabarit/i,
      `${path} doit être trouvé par la recherche « gabarit ».`
    );
  }
});

test("la multiplication posée forme une entrée d’opération avec le seul pas-à-pas publié", () => {
  const collection = Array.from(catalogue.collections || []).find(({ id }) => id === "multiplication-posee");
  const appPath = "outils/multiplication-posee/multiplication-posee.html";

  assert.equal(collection?.hiddenFromBrowse, true);
  assert.equal(collection?.collapseInNotion, true);
  assert.equal(collection?.navigation, "hub");
  assert.equal(collection?.presentation, "operation");
  assert.deepEqual(Array.from(collection?.notions || []), ["calculs-poses"]);
  assert.equal(classifications[appPath]?.primaryNotion, "calculs-poses");
  assert.equal(classifications[appPath]?.primaryGroup, "manipuler");

  const multiplicationPaths = resources
    .filter(({ path }) => path.startsWith("outils/multiplication-posee/"))
    .map(({ path }) => path);
  assert.deepEqual(multiplicationPaths, [appPath]);
});

test("les références de Gerbert restent à l'intérieur de Bouliers et abaques", () => {
  const referencePaths = [
    "https://www.youtube.com/watch?v=_ubBAAgLiok",
    "https://iremi.univ-reunion.fr/?p=617",
    "https://www.univ-irem.fr/chapitre-2-de-l-abaque-a-jetons-au-calcul-pose"
  ];
  for (const path of referencePaths) {
    assert.deepEqual(
      Array.from(classifications[path]?.collections || []),
      ["bouliers", "gerbert"],
      `${path} ne doit pas ressortir seul dans Cours et progressions.`
    );
  }
});

test("aucun titre publié n’expose un marqueur technique ou de version", () => {
  const technicalMarker = /\b(?:finale?|layout|pro|stable|undo|version|v\d+|xl)\b|zoom étendu|barre haute|millim[eé]tr[eé]/i;
  const offenders = published
    .filter((resource) => technicalMarker.test(resource.title))
    .map((resource) => `${resource.path} — ${resource.title}`);
  assert.deepEqual(offenders, []);
});

test("les familles regroupent toutes leurs variantes sans perte ni chevauchement", () => {
  const seenPaths = new Map();

  for (const family of families) {
    assert.ok(family.id, "Chaque famille doit avoir un identifiant.");
    assert.ok(allowedGroups.has(family.group), `${family.id} doit utiliser un groupe autorisé.`);
    assert.ok((family.paths || []).length >= 2, `${family.id} doit réellement regrouper plusieurs variantes.`);

    const labelPaths = Object.keys(family.labels || {}).sort();
    assert.deepEqual(labelPaths, [...family.paths].sort(), `${family.id} doit libeller exactement toutes ses variantes.`);

    for (const path of family.paths) {
      assert.ok(resourcesByPath.has(path), `${family.id} référence une ressource inexistante : ${path}`);
      assert.ok(publishedByPath.has(path), `${family.id} ne doit pas absorber une ressource non publiée : ${path}`);
      assert.equal(seenPaths.has(path), false, `${path} apparaît dans plusieurs familles.`);
      assert.equal(resolvedPrimaryGroup(publishedByPath.get(path)), family.group, `${family.id} mélange des groupes différents.`);
      seenPaths.set(path, family.id);
    }
  }

  const standaloneCount = published.filter((resource) => !seenPaths.has(resource.path)).length;
  const representedResourceCount = standaloneCount + [...seenPaths.keys()].length;
  const visibleCardCount = standaloneCount + families.length;
  const visibleCardsByGroup = Object.fromEntries([...allowedGroups].map((group) => [group, 0]));

  for (const resource of published) {
    if (!seenPaths.has(resource.path)) visibleCardsByGroup[resolvedPrimaryGroup(resource)] += 1;
  }
  for (const family of families) visibleCardsByGroup[family.group] += 1;

  assert.equal(representedResourceCount, published.length, "Aucune variante publiée ne doit disparaître du catalogue.");
  assert.equal(visibleCardCount, 172, "Les 190 ressources doivent être représentées par 172 cartes après regroupement.");
  assert.deepEqual(visibleCardsByGroup, expectedVisibleCardCounts);
});

test("le gabarit « un nombre, trois écritures » est rangé dans Fractions et s'affiche aussi dans Pourcentages", () => {
  const path = "outils/fractions/gabarit_un_nombre_trois_ecritures.pdf";
  const resource = published.find((item) => item.path === path);
  assert.ok(resource, "le gabarit est publié");
  assert.equal(classifications[path].primaryNotion, "fractions");
  assert.deepEqual(Array.from(classifications[path].alsoInNotions), ["pourcentages"]);
  assert.ok(resource.domains.includes("proportionnalite-mesures"), "le domaine des pourcentages est déclaré, sinon la carte n'apparaît pas");
  for (const mot of ["gabarit", "fraction", "pourcentage", "nombres décimaux"]) {
    assert.ok(resource.keywords.includes(mot), `mot-clé « ${mot} »`);
  }
});
