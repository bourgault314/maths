import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { SEO_TEXTES, TITRES_DU_CATALOGUE_SUFFISANTS } from "../scripts/lib/seo-textes.mjs";
import {
  buildDirectoryHtml,
  buildCollectionResourceSections,
  buildSitemapXml,
  allHtmlFilePaths,
  hasNoindexDirective,
  loadCatalogue,
  metadataPages,
  nonPublicHtmlPaths,
  publicEntries,
  publicUrlForPath,
  publishedCollectionResources,
  relativeHref,
  updateHtmlMetadata,
  updateHtmlNoindex
} from "../scripts/lib/seo-publication.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogue = loadCatalogue(root);
const published = catalogue.resources.filter(({ status }) => status === "published");

test("les URL d’index utilisent leur adresse publique courte", () => {
  assert.equal(publicUrlForPath("index.html"), "https://mathsgo.re/");
  assert.equal(publicUrlForPath("auto/index.html"), "https://mathsgo.re/auto/");
  assert.equal(
    publicUrlForPath("outils/bouliers/rekenrek/cache cache.html"),
    "https://mathsgo.re/outils/bouliers/rekenrek/cache%20cache.html"
  );
  assert.equal(
    relativeHref("outils/bouliers/rekenrek/index.html", "outils/bouliers/rekenrek/cache cache.html"),
    "cache%20cache.html"
  );
});

test("le sitemap contient chaque ressource publiée et chaque collection une seule fois", () => {
  const entries = publicEntries(catalogue);
  const urls = entries.map(({ url }) => url);
  assert.equal(new Set(urls).size, urls.length);
  for (const resource of published) {
    // Les références extérieures (vidéo, article) n'ont pas d'URL sur le site.
    if (/^https?:\/\//i.test(resource.path)) continue;
    assert.ok(urls.includes(publicUrlForPath(resource.path)), resource.path);
  }
  for (const collection of catalogue.collections) {
    const url = publicUrlForPath(`outils/${collection.hub}`);
    if (collection.navigation === "hub") assert.ok(urls.includes(url), collection.id);
    else assert.ok(!urls.includes(url), `${collection.id} : ancien index déclaré`);
  }
  const xml = buildSitemapXml(catalogue);
  assert.equal((xml.match(/<loc>/g) || []).length, entries.length);
});

test("l’annuaire contient un lien HTML direct vers chaque ressource publiée", () => {
  const html = buildDirectoryHtml(catalogue);
  for (const resource of published) {
    assert.ok(html.includes(`href="${publicUrlForPath(resource.path)}"`), resource.path);
  }
});

test("l’annuaire généré expose le socle légal et la mention de confidentialité", () => {
  const html = buildDirectoryHtml(catalogue);
  assert.doesNotMatch(html, /consentement\.(css|js)/, "plus de bannière de consentement depuis le lot 10b");
  assert.match(html, /src="\.\.\/assets\/js\/mention-confidentialite\.js"/);
  assert.match(html, /href="mailto:gwenael@mathsgo\.re\?subject=Contact%20depuis%20mathsgo\.re"/);
  assert.match(html, /href="\/mentions-legales\.html"/);
  assert.match(html, /href="\/confidentialite\.html"/);
  assert.match(html, /<span data-mathsgo-confidentialite>Sans cookie ni traceur<\/span>/);
});

test("l’annuaire range les bouliers en Numération et réserve Calcul mental aux ressources validées", () => {
  const html = buildDirectoryHtml(catalogue);
  const section = (notionId) => {
    const start = html.indexOf(`<section class="notion" aria-labelledby="notion-${notionId}">`);
    assert.notEqual(start, -1, notionId);
    return html.slice(start, html.indexOf("</section>", start));
  };
  const calculMental = section("calcul-mental");
  const numeration = section("numeration");
  const others = section("autres");
  const expected = [
    "outils/automatismes/CM_Livret_A5.html",
    "outils/calcul_mental/coffres_magiques_solo.html",
    "outils/calcul_mental/defi_calcul_modules.html",
    "outils/calcul_mental/defi_tables.html",
    "outils/calcul_mental/flash_anzan.html",
    "outils/calcul_mental/fiche_tables_multiplication.pdf",
    "outils/calcul_mental/fiche_parcours_tables.pdf",
    "outils/calcul_mental/cartes_tables.pdf",
    "outils/calcul_mental/anzan_fois.html",
    "outils/calcul_mental/epreuves_soroban.html"
  ];

  assert.equal((calculMental.match(/<li>/g) || []).length, expected.length);
  for (const resourcePath of expected) assert.ok(calculMental.includes(publicUrlForPath(resourcePath)), resourcePath);
  assert.doesNotMatch(calculMental, /\/outils\/bouliers\//);
  assert.doesNotMatch(calculMental, /href="https:\/\/mathsgo\.re\/auto\/"/);
  assert.match(numeration, /\/outils\/bouliers\//);
  assert.match(others, /href="https:\/\/mathsgo\.re\/auto\/"/);
});

test("le hub Rekenrek suit exactement les ressources publiées de sa collection", () => {
  const resources = publishedCollectionResources(catalogue, "rekenrek");
  const sections = buildCollectionResourceSections(catalogue, "rekenrek");
  assert.equal(resources.length, 31);
  for (const resource of resources) {
    assert.ok(sections.includes(`href="${relativeHref("outils/bouliers/rekenrek/index.html", resource.path)}"`), resource.path);
  }
  assert.doesNotMatch(sections, /rekenrek_sheet_generator_lecture\.html|rekenrek_sheet_generator_double_niv1\.html/);
});

test("les métadonnées sont ajoutées de façon idempotente", () => {
  const page = metadataPages(catalogue).find(({ path: pagePath }) => pagePath === "outils/bouliers/rekenrek/rekenrek.html");
  const input = "<!doctype html><html><head><meta charset=\"utf-8\"><title>Ancien titre</title></head><body></body></html>";
  const once = updateHtmlMetadata(input, page);
  const twice = updateHtmlMetadata(once, page);
  assert.equal(twice, once);
  assert.match(once, /<meta name="description"/);
  assert.match(once, /<link rel="canonical" href="https:\/\/mathsgo\.re\/outils\/bouliers\/rekenrek\/rekenrek\.html">/);
  assert.match(once, /<meta name="robots" content="index, follow, max-image-preview:large">/);
});

test("les pages hors catalogue public reçoivent un noindex idempotent", () => {
  const input = "<!doctype html><html><head><title>Travail en cours</title></head><body></body></html>";
  const once = updateHtmlNoindex(input, "travail.html");
  const twice = updateHtmlNoindex(once, "travail.html");
  assert.equal(twice, once);
  assert.match(once, /<meta name="robots" content="noindex, follow">/);

  for (const relativePath of nonPublicHtmlPaths(root, catalogue)) {
    const html = fs.readFileSync(path.join(root, relativePath), "utf8");
    assert.ok(hasNoindexDirective(html), relativePath);
  }
});

test("le recensement HTML ignore les dossiers techniques exclus de la publication", () => {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), "mathsgo-seo-"));
  try {
    fs.mkdirSync(path.join(fixtureRoot, "outils"));
    fs.mkdirSync(path.join(fixtureRoot, "_site"));
    fs.mkdirSync(path.join(fixtureRoot, ".cache"));
    fs.writeFileSync(path.join(fixtureRoot, "index.html"), "");
    fs.writeFileSync(path.join(fixtureRoot, "outils", "outil.HTML"), "");
    fs.writeFileSync(path.join(fixtureRoot, "_site", "copie.html"), "");
    fs.writeFileSync(path.join(fixtureRoot, ".cache", "copie.html"), "");

    assert.deepEqual(allHtmlFilePaths(fixtureRoot), ["index.html", "outils/outil.HTML"]);
  } finally {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
  }
});

test("ÉquaBarre et ÉquaSplat restent publics, leurs récepteurs import restent techniques", () => {
  const publicPaths = new Set(publicEntries(catalogue).map(({ filePath }) => filePath));
  const privatePaths = new Set(nonPublicHtmlPaths(root, catalogue));
  for (const relativePath of ["outils/equabarre.html", "outils/equasplat.html"]) {
    assert.ok(publicPaths.has(relativePath), relativePath);
    assert.ok(!hasNoindexDirective(fs.readFileSync(path.join(root, relativePath), "utf8")), relativePath);
  }
  for (const relativePath of ["outils/equabarre_import_splat.html", "outils/equasplat_import_splat.html"]) {
    assert.ok(privatePaths.has(relativePath), relativePath);
    assert.ok(hasNoindexDirective(fs.readFileSync(path.join(root, relativePath), "utf8")), relativePath);
  }

  const questionEngine = fs.readFileSync(path.join(root, "auto/scripts/02-question-engine.js"), "utf8");
  // ÉquaBarre et ÉquaSplat reçoivent désormais directement les équations : les
  // anciennes pages *_import_splat.html ne sont plus que des redirections et
  // plus personne ne doit pointer vers elles.
  assert.match(questionEngine, /outils\/equabarre\.html/);
  assert.doesNotMatch(questionEngine, /equabarre_import_splat\.html/);
  assert.match(questionEngine, /const EQUASPLAT_IMPORT_URL='https:\/\/mathsgo\.re\/outils\/equasplat\.html';/);
  assert.doesNotMatch(questionEngine, /equasplat_import_splat\.html/);
  // Les Automatismes envoient la charge ÉquaSplat dans ?data= : la page doit
  // savoir la lire là (et pas seulement dans l'ancre).
  assert.match(questionEngine, /EQUASPLAT_IMPORT_URL\+'\?data='\+encodeURIComponent\(JSON\.stringify\(payload\)\)/);
  const equasplat = fs.readFileSync(path.join(root, "outils/equasplat.html"), "utf8");
  assert.match(equasplat, /if\(search\.has\("data"\)\) return search\.get\("data"\);/);
  assert.match(equasplat, /if\(hashParams\.has\("data"\)\) return hashParams\.get\("data"\);/);

  // Les redirections doivent conserver les données transmises dans l'adresse.
  for (const [redirectPath, target] of [
    ["outils/equabarre_import_splat.html", /equabarre\.html/],
    ["outils/equasplat_import_splat.html", /equasplat\.html/]
  ]) {
    const redirectPage = fs.readFileSync(path.join(root, redirectPath), "utf8");
    assert.match(redirectPage, target, redirectPath);
    assert.match(redirectPage, /location\.search/, redirectPath);
    assert.match(redirectPage, /location\.hash/, redirectPath);
  }

  // Les deux autres émetteurs sont des liens jumeaux du précédent : ils doivent
  // viser ÉquaBarre par la même adresse et lui envoyer la charge dans l'ancre.
  // Ces fichiers pèsent plusieurs centaines de kilo-octets : on teste les motifs
  // à la main pour qu'un échec affiche une phrase et non la page entière.
  for (const relativePath of ["outils/splat.html", "outils/splat_equations.html"]) {
    const emitter = fs.readFileSync(path.join(root, relativePath), "utf8");
    assert.ok(
      /const EQUABAR_IMPORT_URL = "\.\/equabarre\.html";/.test(emitter),
      `${relativePath} doit viser ./equabarre.html`
    );
    assert.ok(
      !/equabarre_import_splat\.html/.test(emitter),
      `${relativePath} ne doit plus mentionner equabarre_import_splat.html`
    );
    assert.ok(
      /\$\{EQUABAR_IMPORT_URL\}#data=\$\{encodeEquabarPayload\(payload\)\}/.test(emitter),
      `${relativePath} doit transmettre la charge dans l'ancre #data=`
    );
  }

  // Splat Équations envoie aussi ses équations à ÉquaSplat (mode billes compris) :
  // même adresse directe, même ancre #data=.
  const splatEquations = fs.readFileSync(path.join(root, "outils/splat_equations.html"), "utf8");
  assert.ok(
    /const EQUASPLAT_IMPORT_URL = "\.\/equasplat\.html";/.test(splatEquations),
    "splat_equations.html doit viser ./equasplat.html"
  );
  assert.ok(
    !/equasplat_import_splat\.html/.test(splatEquations),
    "splat_equations.html ne doit plus mentionner equasplat_import_splat.html"
  );
  assert.ok(
    /\$\{EQUASPLAT_IMPORT_URL\}#data=\$\{encodeEquabarPayload\(payload\)\}/.test(splatEquations),
    "splat_equations.html doit transmettre la charge ÉquaSplat dans l'ancre #data="
  );
});

test("l’ancien index Gerbert renvoie vers la collection Gerbert du catalogue", () => {
  const hub = fs.readFileSync(path.join(root, "outils/bouliers/abaque_de_gerbert/index.html"), "utf8");
  assert.match(hub, /url=\/outils\/\?domain=nombres-calculs&amp;collection=gerbert"/);
  assert.match(hub, /<meta name="robots" content="noindex, follow">/);
});

test("les workflows bloquent le SEO désynchronisé et excluent le gabarit Axelle", () => {
  const checksWorkflow = fs.readFileSync(path.join(root, ".github/workflows/verifications.yml"), "utf8");
  const publishWorkflow = fs.readFileSync(path.join(root, ".github/workflows/publier.yml"), "utf8");
  assert.match(checksWorkflow, /node scripts\/generate-seo\.mjs --check/);
  // Depuis le lot « vérifications plus rapides » (21/11/2026), la publication ne
  // rejoue plus ce contrôle : elle attend que « Vérifications » (qui le joue sur
  // main, job « controles ») soit vert sur le même commit.
  assert.match(publishWorkflow, /workflow_run:\s*\n\s*workflows: \["Vérifications"\]/);
  assert.match(publishWorkflow, /github\.event\.workflow_run\.conclusion == 'success'/);
  assert.match(publishWorkflow, /--exclude 'axelle\/daily\/template-index\.html'/);
  assert.match(publishWorkflow, /concurrency:[\s\S]*group:[\s\S]*'pages'[\s\S]*cancel-in-progress: false/);
  // Ce que ce test garde, c'est que le job de publication existe et publie ;
  // la manière d'écrire la version de l'action ne le regarde pas. Depuis le
  // lot serveur B, les actions sont épinglées par SHA de 40 caractères avec
  // la version en commentaire (« @d6db9016… # v4.0.5 ») : une étiquette
  // « @v4 » se déplace, et qui la déplace exécute son code dans la CI. Que
  // chaque action soit bien épinglée est vérifié, lui, par
  // tests/suivi-lot-serveur-b.test.mjs.
  assert.match(publishWorkflow,
    /publier:[\s\S]*runs-on: ubuntu-latest[\s\S]*actions\/deploy-pages@(?:v4|[0-9a-f]{40} # v4)/);
});

test("les sorties générées présentes dans le dépôt sont synchronisées", () => {
  assert.equal(fs.readFileSync(path.join(root, "sitemap.xml"), "utf8"), buildSitemapXml(catalogue));
  assert.equal(fs.readFileSync(path.join(root, "outils/toutes-les-ressources.html"), "utf8"), buildDirectoryHtml(catalogue));
});

test("les textes pour Google visent des pages publiques, sans doublon ni titre trop long", () => {
  const pages = new Map(metadataPages(catalogue).map((page) => [page.path, page]));
  for (const [pagePath, textes] of Object.entries(SEO_TEXTES)) {
    assert.ok(pages.has(pagePath), `${pagePath} : page inconnue`);
    assert.ok(textes.title.length <= 65, `${pagePath} : titre de ${textes.title.length} caractères`);
    assert.doesNotMatch(`${textes.title} ${textes.description || ""}`, /gratuit/i, pagePath);
  }
  const titres = [...pages.values()].map(({ title }) => title);
  assert.deepEqual(titres.filter((titre, i) => titres.indexOf(titre) !== i), []);
});

test("chaque outil publié a un titre et une description pensés pour Google", () => {
  for (const page of metadataPages(catalogue).filter(({ source }) => source === "catalogue")) {
    assert.ok(
      SEO_TEXTES[page.path] || TITRES_DU_CATALOGUE_SUFFISANTS.includes(page.path),
      `${page.path} : écrire son titre pour Google dans scripts/lib/seo-textes.mjs, puis « npm run seo:generer »`
    );
    assert.ok(page.description?.length >= 50, `${page.path} : description absente ou trop courte`);
  }
});
