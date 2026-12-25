import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");

// La page « Ma classe » (suivi.mathsgo.re/prof/) lit les progressions avec le
// moteur de « Mon parcours ». Depuis le lot S2 (30/08/2026), elle ne le charge
// plus depuis mathsgo.re : sa politique de contenu n'accepte aucun script d'un
// autre domaine (un tel script s'exécuterait avec les droits de la session du
// professeur). Une COPIE vit donc dans _serveur/public/prof/, servie par
// suivi.mathsgo.re.
//
// La source unique reste l'appli. Ce test échoue dès que l'une des deux bouge
// sans l'autre : tout lot qui touche defi_tables_mon_parcours.js recopie le
// fichier dans _serveur/public/prof/ ET le met dans son dossier à déposer.
const ORIGINAL = "outils/calcul_mental/defi_tables_mon_parcours.js";
const COPIE = "_serveur/public/prof/defi_tables_mon_parcours.js";

test("le moteur servi par suivi.mathsgo.re est la copie exacte de celui de l'appli", () => {
  const original = readFileSync(join(racine, ORIGINAL));
  const copie = readFileSync(join(racine, COPIE));
  assert.ok(original.length > 1000, `${ORIGINAL} doit être le vrai moteur`);
  assert.ok(
    original.equals(copie),
    `${COPIE} diffère de ${ORIGINAL} (${copie.length} contre ${original.length} octets) : `
      + `recopie le fichier (cp ${ORIGINAL} ${COPIE}) et ajoute-le au dossier à déposer.`
  );
});

// Lot « splat-suivi-3 » (07/10/2026) : même règle pour le moteur de SPLAT!. La
// tuile SPLAT! de l'espace élève le charge pour dessiner les mondes, « Ma
// classe » le chargera pour son tableau. Tout lot qui touche
// assets/js/splat-parcours.js recopie le fichier dans _serveur/public/prof/ ET
// le met dans son dossier à déposer.
const ORIGINAL_SPLAT = "assets/js/splat-parcours.js";
const COPIE_SPLAT = "_serveur/public/prof/splat-parcours.js";

test("le moteur SPLAT! servi par suivi.mathsgo.re est la copie exacte de celui du site", () => {
  const original = readFileSync(join(racine, ORIGINAL_SPLAT));
  const copie = readFileSync(join(racine, COPIE_SPLAT));
  assert.ok(original.length > 1000, `${ORIGINAL_SPLAT} doit être le vrai moteur`);
  assert.ok(
    original.equals(copie),
    `${COPIE_SPLAT} diffère de ${ORIGINAL_SPLAT} (${copie.length} contre ${original.length} octets) : `
      + `recopie le fichier (cp ${ORIGINAL_SPLAT} ${COPIE_SPLAT}) et ajoute-le au dossier à déposer.`
  );
});

// Lot « Coffres magiques sur le suivi » (21/10/2026) : même règle pour le
// moteur de Coffres. La tuile de l'espace élève le charge pour ses lignes de
// niveaux, « Ma classe » pour son onglet. Tout lot qui touche
// assets/js/coffres-parcours.js recopie le fichier dans _serveur/public/prof/
// ET le met dans son dossier à déposer.
const ORIGINAL_COFFRES = "assets/js/coffres-parcours.js";
const COPIE_COFFRES = "_serveur/public/prof/coffres-parcours.js";

test("le moteur Coffres magiques servi par suivi.mathsgo.re est la copie exacte de celui du site", () => {
  const original = readFileSync(join(racine, ORIGINAL_COFFRES));
  const copie = readFileSync(join(racine, COPIE_COFFRES));
  assert.ok(original.length > 1000, `${ORIGINAL_COFFRES} doit être le vrai moteur`);
  assert.ok(
    original.equals(copie),
    `${COPIE_COFFRES} diffère de ${ORIGINAL_COFFRES} (${copie.length} contre ${original.length} octets) : `
      + `recopie le fichier (cp ${ORIGINAL_COFFRES} ${COPIE_COFFRES}) et ajoute-le au dossier à déposer.`
  );
});

// Lot « Qui voit quoi », lot 4a (23/10/2026) : même règle pour le moteur
// d'Anzan. La tuile de l'espace élève le charge pour sa ligne « N calculs ·
// M jours », « Ma classe » pour son onglet (lot 4b). Tout lot qui touche
// outils/calcul_mental/flash_anzan_parcours.js recopie le fichier dans
// _serveur/public/prof/ ET le met dans son dossier à déposer.
const ORIGINAL_ANZAN = "outils/calcul_mental/flash_anzan_parcours.js";
const COPIE_ANZAN = "_serveur/public/prof/flash_anzan_parcours.js";

test("le moteur Anzan servi par suivi.mathsgo.re est la copie exacte de celui de l'appli", () => {
  const original = readFileSync(join(racine, ORIGINAL_ANZAN));
  const copie = readFileSync(join(racine, COPIE_ANZAN));
  assert.ok(original.length > 1000, `${ORIGINAL_ANZAN} doit être le vrai moteur`);
  assert.ok(
    original.equals(copie),
    `${COPIE_ANZAN} diffère de ${ORIGINAL_ANZAN} (${copie.length} contre ${original.length} octets) : `
      + `recopie le fichier (cp ${ORIGINAL_ANZAN} ${COPIE_ANZAN}) et ajoute-le au dossier à déposer.`
  );
});

// Défi calcul (lot 2b, 31/10/2026) : même règle pour ses DEUX moteurs — le
// noyau (la carte, les noms, les erreurs connues) et la progression
// (resumeProf). La tuile de l'espace élève et « Ma classe » les chargent
// d'ici. Tout lot qui touche outils/calcul_mental/defi_calcul_core.js ou
// defi_calcul_mon_parcours.js recopie les fichiers dans _serveur/public/prof/
// ET les met dans son dossier à déposer.
for (const [ORIGINAL_CALCUL, COPIE_CALCUL] of [
  ["outils/calcul_mental/defi_calcul_core.js", "_serveur/public/prof/defi_calcul_core.js"],
  ["outils/calcul_mental/defi_calcul_mon_parcours.js", "_serveur/public/prof/defi_calcul_mon_parcours.js"]
]) {
  test(`le moteur Défi calcul servi par suivi.mathsgo.re (${COPIE_CALCUL}) est la copie exacte de celui de l'appli`, () => {
    const original = readFileSync(join(racine, ORIGINAL_CALCUL));
    const copie = readFileSync(join(racine, COPIE_CALCUL));
    assert.ok(original.length > 1000, `${ORIGINAL_CALCUL} doit être le vrai moteur`);
    assert.ok(
      original.equals(copie),
      `${COPIE_CALCUL} diffère de ${ORIGINAL_CALCUL} (${copie.length} contre ${original.length} octets) : `
        + `recopie le fichier (cp ${ORIGINAL_CALCUL} ${COPIE_CALCUL}) et ajoute-le au dossier à déposer.`
    );
  });
}

// Défi conversions (lot 5, 06/12/2026) : même règle pour ses DEUX fichiers —
// la carte (paliers, étoiles, noms) et le moteur de la progression. La tuile
// de l'espace élève et « Ma classe » les chargent d'ici. Tout lot qui touche
// outils/conversions/conversions_carte.js ou defi_conversions_parcours.js
// recopie les fichiers dans _serveur/public/prof/ ET les met dans la liste
// des fichiers à déposer par FTP.
for (const [ORIGINAL_CONV, COPIE_CONV] of [
  ["outils/conversions/conversions_carte.js", "_serveur/public/prof/conversions_carte.js"],
  ["outils/conversions/defi_conversions_parcours.js", "_serveur/public/prof/defi_conversions_parcours.js"]
]) {
  test(`le moteur Défi conversions servi par suivi.mathsgo.re (${COPIE_CONV}) est la copie exacte de celui de l'appli`, () => {
    const original = readFileSync(join(racine, ORIGINAL_CONV));
    const copie = readFileSync(join(racine, COPIE_CONV));
    assert.ok(original.length > 1000, `${ORIGINAL_CONV} doit être le vrai moteur`);
    assert.ok(
      original.equals(copie),
      `${COPIE_CONV} diffère de ${ORIGINAL_CONV} (${copie.length} contre ${original.length} octets) : `
        + `recopie le fichier (cp ${ORIGINAL_CONV} ${COPIE_CONV}) et ajoute-le à la liste FTP.`
    );
  });
}

// Solèy (étape 3, 18/12/2026) : même règle. La tuile de l'espace élève et
// « Ma classe » chargent le moteur d'ici. Tout lot qui touche
// outils/club_maths/soley/js/parcours.js recopie le fichier dans
// _serveur/public/prof/soley-parcours.js ET l'ajoute à la liste FTP.
const ORIGINAL_SOLEY = "outils/club_maths/soley/js/parcours.js";
const COPIE_SOLEY = "_serveur/public/prof/soley-parcours.js";

test("le moteur Solèy servi par suivi.mathsgo.re est la copie exacte de celui de l'appli", () => {
  const original = readFileSync(join(racine, ORIGINAL_SOLEY));
  const copie = readFileSync(join(racine, COPIE_SOLEY));
  assert.ok(original.length > 1000, `${ORIGINAL_SOLEY} doit être le vrai moteur`);
  assert.ok(
    original.equals(copie),
    `${COPIE_SOLEY} diffère de ${ORIGINAL_SOLEY} (${copie.length} contre ${original.length} octets) : `
      + `recopie le fichier (cp ${ORIGINAL_SOLEY} ${COPIE_SOLEY}) et ajoute-le à la liste FTP.`
  );
});

// Mon boulier (25/12/2026) : le bilan et la progression.
for (const [nom, copie] of [["core.js", "mon_boulier_core.js"], ["evaluations.js", "mon_boulier_evaluations.js"], ["parcours.js", "mon_boulier_parcours.js"]]) {
  test(`Mon boulier : ${copie} servi par suivi.mathsgo.re est la copie exacte de celui de l'appli`, () => {
    const original = `outils/bouliers/rekenrek/mon_boulier/${nom}`;
    assert.ok(readFileSync(join(racine, original)).equals(readFileSync(join(racine, "_serveur/public/prof", copie))),
      `recopie le fichier (cp ${original} _serveur/public/prof/${copie}) et ajoute-le à la liste FTP.`);
  });
}

test("l'espace élève charge ses moteurs d'ici, avec une version qui suit leur contenu", () => {
  const page = readFileSync(join(racine, "_serveur/public/index.php"), "utf8");
  assert.match(page, /url: "prof\/defi_tables_mon_parcours\.js\?v=<\?= htmlspecialchars\(\$versionMoteur, ENT_QUOTES\) \?>"/);
  assert.match(page, /url: "prof\/splat-parcours\.js\?v=<\?= htmlspecialchars\(\$versionSplat, ENT_QUOTES\) \?>"/);
  assert.match(page, /\$versionSplat = version_moteur\('splat-parcours\.js'\);/,
    "la version dans l'adresse est l'empreinte du fichier déposé : un nouveau dépôt n'est jamais masqué par le cache");
  assert.match(page, /url: "prof\/coffres-parcours\.js\?v=<\?= htmlspecialchars\(\$versionCoffres, ENT_QUOTES\) \?>"/);
  assert.match(page, /\$versionCoffres = version_moteur\('coffres-parcours\.js'\);/);
  assert.match(page, /url: "prof\/flash_anzan_parcours\.js\?v=<\?= htmlspecialchars\(\$versionAnzan, ENT_QUOTES\) \?>"/);
  assert.match(page, /\$versionAnzan = version_moteur\('flash_anzan_parcours\.js'\);/);
  assert.match(page, /avant: \{url: "prof\/defi_calcul_core\.js\?v=<\?= htmlspecialchars\(\$versionCalculCore, ENT_QUOTES\) \?>"/,
    "Défi calcul : le noyau d'abord");
  assert.match(page, /url: "prof\/defi_calcul_mon_parcours\.js\?v=<\?= htmlspecialchars\(\$versionCalcul, ENT_QUOTES\) \?>"/);
  assert.match(page, /\$versionCalculCore = version_moteur\('defi_calcul_core\.js'\);/);
  assert.match(page, /\$versionCalcul = version_moteur\('defi_calcul_mon_parcours\.js'\);/);
  assert.match(page, /avant: \{url: "prof\/conversions_carte\.js\?v=<\?= htmlspecialchars\(\$versionConversionsCarte, ENT_QUOTES\) \?>"/,
    "Défi conversions : la carte d'abord");
  assert.match(page, /url: "prof\/defi_conversions_parcours\.js\?v=<\?= htmlspecialchars\(\$versionConversions, ENT_QUOTES\) \?>"/);
  assert.match(page, /\$versionConversionsCarte = version_moteur\('conversions_carte\.js'\);/);
  assert.match(page, /\$versionConversions = version_moteur\('defi_conversions_parcours\.js'\);/);
  assert.match(page, /url: "prof\/soley-parcours\.js\?v=<\?= htmlspecialchars\(\$versionSoley, ENT_QUOTES\) \?>"/);
  assert.match(page, /\$versionSoley = version_moteur\('soley-parcours\.js'\);/);
  assert.match(page, /url: "prof\/mon_boulier_parcours\.js\?v=<\?= htmlspecialchars\(\$versionMonBoulier, ENT_QUOTES\) \?>"/);
  assert.doesNotMatch(page, /https?:\/\/[^"']*\.js/, "aucun script d'un autre domaine");
});

test("la page prof charge le moteur d'ici, jamais depuis mathsgo.re", () => {
  const page = readFileSync(join(racine, "_serveur/public/prof/index.php"), "utf8");
  assert.match(page, /<script src="defi_tables_mon_parcours\.js\?v=<\?= /,
    "le <script> du moteur doit être relatif, avec une version qui suit le contenu du fichier");
  assert.doesNotMatch(page, /<script[^>]+src="https?:\/\//,
    "aucun script ne doit être chargé depuis un autre domaine");
});

test("chaque script en ligne des pages du serveur porte le nonce de la politique de contenu", () => {
  for (const chemin of ["_serveur/public/index.php", "_serveur/public/prof/index.php",
    "_serveur/public/direct.php", "_serveur/public/prof/direct.php"]) {
    const page = readFileSync(join(racine, chemin), "utf8");
    // Les attributs jusqu'au « > » de la balise — sans s'arrêter au « ?> » de PHP.
    const balises = [...page.matchAll(/<script\b((?:\?>|[^>])*?)>/g)];
    const enLigne = balises.filter(([, attributs]) => !/\bsrc=/.test(attributs));
    assert.ok(enLigne.length >= 1, `${chemin} : au moins un script en ligne`);
    for (const [balise, attributs] of enLigne) {
      assert.match(attributs, /nonce="<\?= htmlspecialchars\(\$nonce, ENT_QUOTES\) \?>"/,
        `${chemin} : ${balise} doit porter le nonce, sinon la politique de contenu le bloque`);
    }
    assert.doesNotMatch(page, /\son[a-z]+="/i, `${chemin} : pas d'attribut on…= (interdit par la politique de contenu)`);
  }
});
