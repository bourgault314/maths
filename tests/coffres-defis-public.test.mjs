import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const tablesCore = require("../outils/calcul_mental/defi_tables_core.js");

const pageDefinitions = [
  {
    path: "outils/club_maths/carres_gloutons.html",
    canonical: "https://mathsgo.re/outils/club_maths/carres_gloutons.html",
    parent: "../index.html?domain=jeux-recherches&amp;notion=strategie"
  },
  {
    path: "outils/club_maths/coffres_magiques.html",
    canonical: "https://mathsgo.re/outils/club_maths/coffres_magiques.html",
    parent: "../index.html?domain=jeux-recherches&amp;notion=strategie"
  },
  {
    path: "outils/calcul_mental/coffres_magiques_solo.html",
    canonical: "https://mathsgo.re/outils/calcul_mental/coffres_magiques_solo.html",
    parent: "../index.html?domain=nombres-calculs&amp;notion=calcul-mental"
  },
  {
    path: "outils/calcul_mental/defi_tables.html",
    canonical: "https://mathsgo.re/outils/calcul_mental/defi_tables.html",
    parent: "../index.html?domain=nombres-calculs&amp;notion=calcul-mental"
  },
  {
    // Depuis le 06/11/2026, la carte « Défi calcul » mène à l'appli par
    // modules ; l'ancien défi chronométré reste à son adresse, hors catalogue.
    path: "outils/calcul_mental/defi_calcul_modules.html",
    canonical: "https://mathsgo.re/outils/calcul_mental/defi_calcul_modules.html",
    parent: "../index.html?domain=nombres-calculs&amp;notion=calcul-mental"
  }
];

const pages = Object.fromEntries(await Promise.all(pageDefinitions.map(async definition => [
  definition.path,
  await readFile(new URL(`../${definition.path}`, import.meta.url), "utf8")
])));
const engineSource = await readFile(new URL("../assets/js/coffres-moteur.js", import.meta.url), "utf8");
const catalogueSource = await readFile(new URL("../assets/js/catalogue-refonte-data.js", import.meta.url), "utf8");
const catalogueUi = await readFile(new URL("../assets/js/catalogue-refonte.js", import.meta.url), "utf8");
const clubHub = await readFile(new URL("../outils/club_maths/index.html", import.meta.url), "utf8");
const directory = await readFile(new URL("../outils/toutes-les-ressources.html", import.meta.url), "utf8");
const sitemap = await readFile(new URL("../sitemap.xml", import.meta.url), "utf8");
const privacy = await readFile(new URL("../confidentialite.html", import.meta.url), "utf8");

const catalogueContext = vm.createContext({ window: {} });
vm.runInContext(catalogueSource, catalogueContext);
const catalogue = catalogueContext.window.MATHSGO_CATALOGUE;

function inlineScripts(html) {
  return [...html.matchAll(/<script(?![^>]+\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]);
}

test("les cinq adaptations sont publiques, autonomes et reliées à leur vrai parent", () => {
  for (const definition of pageDefinitions) {
    const html = pages[definition.path];
    assert.match(html, new RegExp(`<link rel="canonical" href="${definition.canonical.replaceAll("/", "\\/")}">`), definition.path);
    assert.match(html, /<meta name="robots" content="index, follow, max-image-preview:large">/, definition.path);
    assert.match(html, new RegExp(`href="${definition.parent.replace(/[?]/g, "\\?")}"`), definition.path);
    assert.doesNotMatch(html, /Axelle|Bureau|game-pass/i, definition.path);
    // Le stockage de session servait au laissez-passer du club : banni des
    // adaptations publiques. Défi tables l'emploie depuis le lot A1 pour une
    // autre raison — l'identité de l'élève suivi y vit le temps d'un onglet —
    // et, depuis le lot « Coffres magiques sur le suivi » (21/10/2026), Coffres
    // solo pour la même raison (l'amorce du <head> lit le code de l'onglet).
    if (!["outils/calcul_mental/defi_tables.html", "outils/calcul_mental/coffres_magiques_solo.html", "outils/calcul_mental/defi_calcul_modules.html"].includes(definition.path)) {
      assert.doesNotMatch(html, /sessionStorage/i, definition.path);
    }
    for (const source of inlineScripts(html)) assert.doesNotThrow(() => new vm.Script(source), definition.path);
  }
});

test("les règles et durées approuvées restent explicites", () => {
  const duel = pages["outils/club_maths/coffres_magiques.html"];
  assert.match(duel, /const KEYS_TO_WIN = 5;/);
  // Les quatre opérations vivent désormais dans le moteur partagé par le solo et le duo.
  assert.match(duel, /const engine = window\.MATHSGO_COFFRES_MOTEUR;/);
  assert.match(engineSource, /const OPERATIONS = \["sum", "difference", "product", "quotient"\];/);
  assert.match(duel, /positionInBlock = \(challengeNumber - 1\) % \(selectedOperations\.length \* 2\)/);
  assert.match(duel, /operationCycle\[Math\.floor\(positionInBlock \/ 2\)\]/);

  const solo = pages["outils/calcul_mental/coffres_magiques_solo.html"];
  assert.match(solo, /const GOAL = 10;/);
  assert.match(solo, /modes = shuffle\(settingsCore.soloSeries\(selectedOperations\)\)/);

  assert.deepEqual(tablesCore.PRESETS.learn, {
    total: 11,
    duration: null,
    questionTypes: ["direct"],
    selection: "single",
    order: "ordered",
    learnActivity: "construct"
  });
  assert.equal(tablesCore.PRESETS.train.total, 10);
  assert.equal(tablesCore.PRESETS.train.duration, null);
  assert.equal(tablesCore.normalizeConfiguration({mode: "train", tables: [3], total: 20}).total, 20);
  assert.equal(tablesCore.PRESETS.test.total, 25);
  assert.equal(tablesCore.PRESETS.test.duration, 120);
  assert.equal(tablesCore.PRESETS.test.testLevel, 1);
  assert.equal(tablesCore.PRESETS.evaluation.total, 25);
  assert.equal(tablesCore.PRESETS.evaluation.duration, 60);
  // L'ancien défi chronométré, hors catalogue depuis le 06/11/2026, reste en
  // ligne à son adresse, inchangé, sans être indexé.
  const ancienDefi = readFileSync(new URL("../outils/calcul_mental/defi_calcul.html", import.meta.url), "utf8");
  assert.match(ancienDefi, /const TOTAL = 30;[\s\S]*const DURATION = 180;/);
  assert.match(ancienDefi, /<meta name="robots" content="noindex, follow">/);
});

test("les deux portes Coffres donnent accès aux modes solo et duo", () => {
  const coffresPaths = [
    "outils/club_maths/coffres_magiques.html",
    "outils/calcul_mental/coffres_magiques_solo.html"
  ];

  for (const path of coffresPaths) {
    const html = pages[path];
    assert.match(html, /id="mode-dialog"[^>]*role="dialog"[^>]*aria-modal="true"[^>]*aria-labelledby="mode-title"/, path);
    assert.match(html, /id="choose-solo"[\s\S]*<strong>Solo — S’entraîner<\/strong>/, path);
    assert.match(html, /id="choose-duo"[\s\S]*<strong>Duo — Se défier<\/strong>/, path);
    assert.match(html, /data-change-mode>Réglages/, path);
    assert.match(html, /function modeUrl\(nextMode,[\s\S]*coffres_magiques_solo\.html[\s\S]*coffres_magiques\.html[\s\S]*new URLSearchParams\(\{ mode: nextMode, from: origin \}\)/, path);
    assert.match(html, /settingsCore.createChoices\(modeDialog, CURRENT_MODE, confirmSettings\)/, path);
    assert.match(html, /window\.location\.replace\(modeUrl\(config.mode, config.operations, config.level\)\)/, path);
  }

  for (const path of coffresPaths) {
    const resource = catalogue.resources.find(item => item.path === path);
    const classification = catalogue.resourceClassifications[path];
    const catalogueCopy = `${resource?.description || ""} ${classification?.cardDescription || ""}`;
    assert.equal(classification?.cardTitle, "Coffres magiques — solo ou duo", `${path} : le titre sous la miniature sépare encore les deux modes`);
    assert.match(catalogueCopy, /solo/i, `${path} : le catalogue n’annonce pas le solo`);
    assert.match(catalogueCopy, /duo|à deux/i, `${path} : le catalogue n’annonce pas le duo`);
  }
  assert.match(catalogueUi, /const title = classification\.cardTitle \|\| resource\.title;[\s\S]*<h3>\$\{escapeHtml\(title\)\}<\/h3>/);
});

test("le catalogue publie les cinq cartes dans les groupes validés", () => {
  const expected = new Map([
    ["outils/club_maths/carres_gloutons.html", ["jeux-recherches", "strategie", "jeux"]],
    ["outils/club_maths/coffres_magiques.html", ["jeux-recherches", "strategie", "jeux"]],
    ["outils/calcul_mental/coffres_magiques_solo.html", ["nombres-calculs", "calcul-mental", "entrainer"]],
    ["outils/calcul_mental/defi_tables.html", ["nombres-calculs", "calcul-mental", "entrainer"]],
    ["outils/calcul_mental/defi_calcul_modules.html", ["nombres-calculs", "calcul-mental", "entrainer"]]
  ]);

  for (const [path, [domain, notion, group]] of expected) {
    const resource = catalogue.resources.find(item => item.path === path);
    const classification = catalogue.resourceClassifications[path];
    assert.equal(resource?.status, "published", path);
    assert.ok(resource?.domains.includes(domain), path);
    assert.equal(classification?.primaryNotion || resource.notions[0], notion, path);
    assert.equal(classification?.primaryGroup, group, path);
    assert.ok(classification?.thumbnail, path);
  }
  assert.equal(catalogue.resourceClassifications["outils/club_maths/carres_gloutons.html"].thumbnail, "assets/img/thumbnails/jeux/carres-gloutons.svg?v=5");
  assert.deepEqual(Array.from(catalogue.resources.find(item => item.path === "outils/club_maths/carres_gloutons.html").notions), ["strategie", "jeux-courts"]);
  assert.equal(catalogue.resourceClassifications["outils/club_maths/carres_gloutons.html"].primaryNotion, undefined, "Les deux rubriques doivent rester accessibles");
  const duelCoffres = catalogue.resourceClassifications["outils/club_maths/coffres_magiques.html"];
  assert.equal(duelCoffres.thumbnail, "assets/img/thumbnails/jeux/coffres-magiques.svg?v=2");
  for (const tag of ["quatre-operations", "somme", "difference", "produit", "quotient"]) {
    assert.ok(duelCoffres.tags.includes(tag), tag);
  }
});

test("Calcul mental expose exactement les dix ressources autonomes validées", () => {
  const design = catalogueUi.match(/"calcul-mental":\s*\{([\s\S]*?)\n\s*\},\n\s*proportionnalite:/)?.[1] || "";
  const notion = catalogue.notions.find(item => item.id === "calcul-mental");
  const bouliers = catalogue.collections.find(collection => collection.id === "bouliers");
  const boulierCollections = catalogue.collections.filter(collection => collection.id === "bouliers" || collection.parent === "bouliers");
  const boulierResources = catalogue.resources.filter(resource => resource.path.startsWith("outils/bouliers/"));
  const collectionMap = new Map(catalogue.collections.map(collection => [collection.id, collection]));
  const expectedPaths = [
    "outils/automatismes/CM_Livret_A5.html",
    "outils/calcul_mental/coffres_magiques_solo.html",
    "outils/calcul_mental/defi_calcul_modules.html",
    "outils/calcul_mental/defi_tables.html",
    "outils/calcul_mental/flash_anzan.html",
    "outils/calcul_mental/anzan_fois.html",
    "outils/calcul_mental/epreuves_soroban.html",
    "outils/calcul_mental/fiche_tables_multiplication.pdf",
    "outils/calcul_mental/fiche_parcours_tables.pdf",
    "outils/calcul_mental/cartes_tables.pdf"
  ].sort();

  const visiblePaths = catalogue.resources.filter(resource => {
    if (resource.status !== "published" || !resource.domains.includes("nombres-calculs")) return false;
    const classification = catalogue.resourceClassifications[resource.path] || {};
    if ((classification.hiddenFromNotions || []).includes("calcul-mental")) return false;
    const belongs = classification.primaryNotion
      ? classification.primaryNotion === "calcul-mental"
      : resource.notions.includes("calcul-mental");
    const collections = new Set(classification.collections || resource.collections || []);
    if (resource.path.startsWith("outils/bouliers/")) collections.add("bouliers");
    const collapsed = [...collections].some(id => collectionMap.get(id)?.collapseInNotion);
    return belongs && !collapsed;
  }).map(resource => resource.path).sort();

  assert.equal(notion?.title, "Calcul mental");
  assert.doesNotMatch(design, /hiddenFromBrowse\s*:\s*true/);
  assert.deepEqual(Array.from(bouliers?.notions || []), ["numeration"]);
  for (const collection of boulierCollections) assert.deepEqual(Array.from(collection.notions), ["numeration"], collection.id);
  assert.deepEqual(Array.from(boulierResources.filter(resource => resource.notions.includes("calcul-mental")), resource => resource.path), []);
  assert.deepEqual(Array.from(boulierResources.filter(resource => catalogue.resourceClassifications[resource.path]?.primaryNotion !== "numeration"), resource => resource.path), []);
  assert.deepEqual(Array.from(visiblePaths), expectedPaths);
  // Vérifier la règle livrée au navigateur, sans imposer la forme interne
  // du compteur (les collections sont désormais développées récursivement).
  const membershipSource = catalogueUi.match(/  function resourceBelongsToNotion\([^]*?\n  \}/)?.[0];
  assert.ok(membershipSource);
  const membershipContext = vm.createContext({
    resourceClassification: resource => catalogue.resourceClassifications[resource.path] || {}
  });
  vm.runInContext(membershipSource, membershipContext);
  for (const path of expectedPaths) {
    const resource = catalogue.resources.find(item => item.path === path);
    assert.equal(membershipContext.resourceBelongsToNotion(resource, "calcul-mental"), true, path);
  }
  for (const resource of boulierResources) {
    assert.equal(membershipContext.resourceBelongsToNotion(resource, "calcul-mental"), false, resource.path);
  }

  const automatismes = catalogue.resources.find(resource => resource.path === "auto/index.html");
  assert.equal(automatismes?.status, "published");
  assert.equal(membershipContext.resourceBelongsToNotion(automatismes, "calcul-mental"), false);
  assert.ok(catalogue.resourceClassifications[automatismes.path].hiddenFromNotions.includes("calcul-mental"));
});

test("les cinq pages restent accessibles par le sitemap et Toutes les ressources", () => {
  for (const definition of pageDefinitions) {
    const occurrences = sitemap.split(`<loc>${definition.canonical}</loc>`).length - 1;
    assert.equal(occurrences, 1, definition.path);
    assert.ok(directory.includes(`href="${definition.canonical}"`), definition.path);
  }

  assert.ok(directory.includes('href="https://mathsgo.re/auto/"'));
});

test("les cinq pages n'ont plus de pied de page (24/10/2026) ni la mention « Sans cookie ni traceur » (23/10/2026)", () => {
  for (const definition of pageDefinitions) {
    const html = pages[definition.path];
    assert.doesNotMatch(html, /consentement\.(css|js)/, definition.path);
    assert.doesNotMatch(html, /<script[^>]*mention-confidentialite\.js/, definition.path);

    // Plus de pied de page dans les applis (24/10/2026, choix de Gwenaël) : les
    // liens légaux et « Me contacter » restent sur l'accueil et les pages de navigation.
    assert.doesNotMatch(html, /<footer class="site-footer"/, definition.path);
    assert.doesNotMatch(html, /href="[^"]*mentions-legales\.html"|href="mailto:gwenael@mathsgo\.re/, definition.path);
    assert.doesNotMatch(html, /Sans cookie ni traceur/, definition.path);
  }
});

test("la politique de confidentialité explique les meilleurs scores locaux des deux défis", () => {
  assert.match(privacy, /mathsgo-defi-tables-best-v1/);
  assert.match(privacy, /mathsgo-defi-calcul-best-v1/);
  assert.match(privacy, /ne sont ni des cookies publicitaires ni des données d’audience/);
  assert.match(privacy, /supprimez les données du site dans les réglages du navigateur/);
});

test("l’ancien index Club maths renvoie vers le domaine Jeux du catalogue", () => {
  // Coffres magiques est trouvé par le catalogue ; l’ancien index n’est plus qu’une redirection.
  assert.match(clubHub, /url=\/outils\/\?domain=jeux-recherches"/);
  assert.match(clubHub, /<meta name="robots" content="noindex, follow">/);
});

test("les cinq miniatures sont des SVG 720 × 320", async () => {
  const thumbnails = [
    "assets/img/thumbnails/jeux/carres-gloutons.svg",
    "assets/img/thumbnails/jeux/coffres-magiques.svg",
    "assets/img/thumbnails/calcul-mental/coffres-magiques-solo.svg",
    "assets/img/thumbnails/calcul-mental/defi-tables.svg",
    "assets/img/thumbnails/calcul-mental/defi-calcul.svg"
  ];
  for (const path of thumbnails) {
    const svg = await readFile(new URL(`../${path}`, import.meta.url), "utf8");
    assert.match(svg, /<svg[^>]+width="720"[^>]+height="320"[^>]+viewBox="0 0 720 320"/, path);
    if (path.endsWith("coffres-magiques.svg")) {
      assert.match(svg, /quatre opérations/);
      assert.match(svg, /un quotient de 4/);
    }
  }
});
