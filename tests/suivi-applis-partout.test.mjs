// Une appli ouverte au catalogue du suivi doit être connue PARTOUT (24/12/2026,
// demande de Gwenaël : « on fait évoluer certains trucs et tu ne fais pas
// évoluer tout ce qui est lié »). Ajouter une appli sans la dessiner dans la
// fiche, sans la compter dans « À féliciter », sans dire aux élèves ce qu'elle
// garde : ce test rougit et nomme l'endroit.
import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = chemin => readFileSync(join(racine, chemin), "utf8");
const catalogue = lire("_serveur/public/lib/applis.php");
const prof = lire("_serveur/public/prof/index.php");
const eleve = lire("_serveur/public/index.php");
const infos = lire("_serveur/public/infos.php");

// Le catalogue : une entrée par « 'cle' => [ » à 4 espaces ; ouverte =
// « 'disponible' => true ».
const bloc = catalogue.slice(catalogue.indexOf("const CATALOGUE_APPLIS = ["), catalogue.indexOf("\n];", catalogue.indexOf("const CATALOGUE_APPLIS = [")));
const entrees = [...bloc.matchAll(/^ {4}'([a-z-]+)' => \[\n([\s\S]*?)^ {4}\],/gm)].map(([, cle, corps]) => ({cle, corps, nom: /'nom' => '([^']+)'/.exec(corps)[1]}));
const ouvertes = entrees.filter(e => /^ {8}'disponible' => true,/m.test(e.corps));
// Mes cours n'est pas une appli à progression : ni ceinture, ni bravo.
const suivies = ouvertes.filter(e => e.cle !== "cours");

function fonction(source, nom) {
  const debut = source.search(new RegExp(`\\n  function ${nom}\\(`));
  assert.notEqual(debut, -1, `${nom} introuvable`);
  return source.slice(debut, source.indexOf("\n  }\n", debut));
}

test("le catalogue est lu : les dix applis ouvertes", () => {
  assert.deepEqual(ouvertes.map(e => e.cle).sort(), ["cours", "coffres", "defi-calcul", "defi-conversions", "defi-tables", "flash-anzan", "anzan-fois", "mon-boulier", "soley", "splat"].sort());
});

test("page du professeur : onglet, liste, dessin, couleur, « Progression », « À féliciter » et « Activité » pour chaque appli", () => {
  const applis = prof.slice(prof.indexOf("const APPLIS = ["), prof.indexOf("\n  ];", prof.indexOf("const APPLIS = [")));
  for (const {cle} of ouvertes) {
    assert.ok(applis.includes(`{cle: "${cle}"`), `${cle} : APPLIS`);
    assert.ok(prof.includes(`<button type="button" data-appli="${cle}"`), `${cle} : son onglet`);
    assert.ok(existsSync(join(racine, `_serveur/public/images/menu/${{"flash-anzan": "boulier-plus", "anzan-fois": "boulier-fois"}[cle] || cle}.webp`)), `${cle} : son image`);
  }
  const couleurs = prof.slice(prof.indexOf("const COULEURS_APPLIS = {"), prof.indexOf("};", prof.indexOf("const COULEURS_APPLIS = {")));
  for (const {cle} of suivies) {
    assert.ok(couleurs.includes(`"${cle}":`), `${cle} : COULEURS_APPLIS`);
    for (const nom of ["ouEnEst", "feliciterDe", "texteLigne"]) assert.ok(fonction(prof, nom).replace("estAnzan(cle)", 'cle === "flash-anzan" cle === "anzan-fois"').includes(`cle === "${cle}"`), `${cle} : ${nom}`);
  }
});

test("Mon espace : la ligne de la tuile et le détail d'un jour pour chaque appli", () => {
  for (const {cle} of suivies) {
    for (const nom of ["ligneDe", "detailDuJour"]) assert.ok(fonction(eleve, nom).replace("ANZANS.includes(cle)", 'cle === "flash-anzan" cle === "anzan-fois"').includes(`cle === "${cle}"`), `${cle} : ${nom}`);
  }
});

test("« Ton espace, en clair » : une appli qui garde les erreurs (« rates ») le dit aux élèves et aux parents", () => {
  const gardent = suivies.filter(e => /'cles' => \[[^\]]*'rates'/.test(e.corps));
  assert.deepEqual(gardent.map(e => e.cle), ["defi-calcul", "defi-conversions"]);
  // (24/12/2026 : l'élève le lit en deux mots, « tes erreurs » ; le détail est dit une fois, aux parents.)
  assert.match(infos, /<strong>Ce qu’on garde<\/strong><small>[^<]*tes erreurs/, "aux élèves");
  const parents = infos.slice(infos.indexOf('id="parents"'));
  for (const {nom} of gardent) {
    assert.match(parents, new RegExp(`<p>Pour [^<]*${nom}[^<]*les 100 dernières erreurs`), `${nom} : aux parents`);
  }
});
