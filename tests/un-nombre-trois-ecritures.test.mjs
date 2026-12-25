import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

// Gabarit « Un nombre, trois écritures » : page 3 en huitièmes, et l'outil en ligne (au tableau et à imprimer) du 03/12/2026.

const racine = new URL("../", import.meta.url);
const lire = (chemin) => readFileSync(new URL(chemin, racine), "utf8");
const page = lire("outils/fractions/un_nombre_trois_ecritures.html");

function chargerCatalogue() {
  const contexte = vm.createContext({ window: {} });
  vm.runInContext(lire("assets/js/catalogue-refonte-data.js"), contexte);
  return contexte.window.MATHSGO_CATALOGUE;
}

// les fonctions de calcul de la page, sans navigateur
function fonctions() {
  const script = page.slice(page.indexOf("function pgcd("), page.indexOf("var ORDINAUX"));
  const contexte = vm.createContext({ etat: { simplifier: false } });
  vm.runInContext(`var NB = "\\u00a0"; var etat = this.etat;\n${script}\nthis.f = { decimal, valeurDecimale, valeurPourcent, fraction };`, contexte);
  return contexte.f;
}

test("le PDF du gabarit a trois pages, la troisième de 0 à 1 en huitièmes", () => {
  const pdf = readFileSync(new URL("outils/fractions/gabarit_un_nombre_trois_ecritures.pdf", racine)).toString("latin1");
  assert.match(pdf, /\/Type\s*\/Pages[^>]*\/Count 3/);
  const source = lire("_sources/gabarit-un-nombre-trois-ecritures/render.py");
  assert.match(source, /\("de 0 à 1, en huitièmes", 0, 1, 210, 8,/);
  assert.match(source, /\("de 0 à 1, en centièmes", 0, 1, 210, 100,/, "la page des centièmes reste");
});

test("l'outil en ligne est rangé dans Fractions (Manipuler) et s'affiche aussi dans Pourcentages", () => {
  const catalogue = chargerCatalogue();
  const chemin = "outils/fractions/un_nombre_trois_ecritures.html";
  const ressource = catalogue.resources.find((r) => r.path === chemin);
  assert.ok(ressource);
  assert.equal(ressource.status, "published");
  assert.ok(ressource.domains.includes("proportionnalite-mesures"), "sinon la carte n'apparaît pas dans Pourcentages");
  const classement = catalogue.resourceClassifications[chemin];
  assert.equal(classement.primaryNotion, "fractions");
  assert.equal(classement.primaryGroup, "manipuler");
  assert.deepEqual(Array.from(classement.alsoInNotions), ["pourcentages"]);
});

test("les deux réglages qui fabriquent le gabarit : le nombre d'unités et le partage de l'unité", () => {
  assert.match(page, /<h2>Droites de 0 à<\/h2>/);
  assert.match(page, /<h2>L'unité partagée en<\/h2>/);
  assert.match(page, /id="btnPremier">Seulement <span id="txtPremier">/);
  assert.match(page, /id="btnTout">Tout montrer/);
  assert.match(page, /id="btnRien">Tout cacher/);
});

test("la barre : couper, couper chaque part en 2, 3, 4 ou 5, reporter la part, recommencer ; les réglages rangés dans un tiroir", () => {
  assert.match(page, /<h2>La barre<\/h2>/);
  for (const id of ["btnCouper", "btnEnParts", "btnReporter", "btnZero"]) assert.match(page, new RegExp(`id="${id}"`));
  assert.match(page, /id="btnReporter">Reporter <span id="txtReporter">/);
  // une graduation n'existe que si la coupure qui la fait naître est faite
  assert.match(page, /function visible\(k\)\{ var r = k % etat\.n; return r === 0 \|\| r <= etat\.coupes; \}/);
  // couper chaque part en k garde la longueur de ce qui est reporté ou colorié (1/2 devient 3/6)
  assert.match(page, /<select id="kParts"[^>]*><option>2<\/option><option>3<\/option><option>4<\/option><option>5<\/option><\/select>/);
  assert.match(page, /etat\.parts \*= k;/);
  // le nombre de parts se tape, et l'on peut n'écrire que 0 et 1 sous les droites
  assert.match(page, /<input class="valeur" id="nVal" type="number"[^>]*min="1" max="100"/);
  assert.match(page, /id="rep01">Seulement 0 et 1</);
  // le tiroir se pose par-dessus le dessin : il ne fait rien bouger
  assert.match(page, /<section class="tiroir" id="tiroir" hidden/);
  assert.match(page, /\.tiroir\{position:absolute;/);
  assert.match(page, /<h2>Droites<\/h2>/);
});

test("écritures décimales et pourcentages exacts, ou premiers chiffres suivis de « … »", () => {
  const f = fonctions();
  assert.equal(f.valeurDecimale(1, 8), "0,125");
  assert.equal(f.valeurDecimale(4, 8), "0,5");
  assert.equal(f.valeurDecimale(15, 8), "1,875");
  assert.equal(f.valeurDecimale(3, 100), "0,03");
  assert.equal(f.valeurDecimale(1, 3), "0,333…");
  assert.equal(f.valeurDecimale(5, 6), "0,833…");
  assert.equal(f.valeurPourcent(1, 8), "12,5 %");
  assert.equal(f.valeurPourcent(1, 16), "6,25 %");
  assert.equal(f.valeurPourcent(2, 3), "66,6… %");
  assert.equal(f.valeurPourcent(1, 4), "25 %");
  assert.deepEqual(Array.from(f.fraction(2, 8)), [2, 8], "sans « Fractions simplifiées », on garde le partage");
});

test("la feuille imprimée reprend le pied centré du gabarit et un seul logo", () => {
  assert.match(page, /f-pied"><img src="\.\.\/\.\.\/assets\/img\/logos\/mathsgo\/m-print\.png" alt=""><span>mathsgo\.re · CC BY-NC-SA 4\.0<\/span>/);
  assert.match(page, /@page\{size:A4 landscape;margin:0\}/);
  assert.doesNotMatch(page, /mathsgo-logo-print/);
});

test("la carte s'affiche dans Manipuler et aussi dans Créer / personnaliser", () => {
  const catalogue = chargerCatalogue();
  const classement = catalogue.resourceClassifications["outils/fractions/un_nombre_trois_ecritures.html"];
  assert.deepEqual(Array.from(classement.alsoInGroups), ["generer"]);
  const script = lire("assets/js/catalogue-refonte.js");
  assert.match(script, /resourceClassification\(item\.resource\)\.alsoInGroups \|\| \[\]\)\.forEach/);
  assert.match(lire("outils/index.html"), /catalogue-refonte\.js\?v=vignettes-bouliers-20261225-1/);
});

test("lot 3 : changer le partage redonne toutes les graduations ; seul ↺ vide les droites", () => {
  const corps = page.slice(page.indexOf("function changerPartage(n){"), page.indexOf("PUCES.forEach"));
  assert.match(corps, /etat\.n = n; etat\.coupes = n - 1;/);
  assert.doesNotMatch(corps, /enCours/);
  // « Couper » n'est bloqué que quand tout est coupé (plus de limite à 50 : l'impasse à 100)
  assert.match(page, /\$\("btnCouper"\)\.disabled = toutCoupe\(\);/);
  // retaper le même nombre (Entrée) redonne les graduations
  assert.match(page, /if \(e\.key === "Enter"\) \{ e\.preventDefault\(\); nombreTape\(\);/);
});

test("lot 3 : 100 parts — dixièmes, demi-dixièmes, centièmes ; pointillés aux dixièmes seulement ; 200 graduations au plus", () => {
  const ctx = vm.createContext({});
  const debut = page.indexOf("function pgcd(");
  vm.runInContext(page.slice(debut, page.indexOf("\n}\n", debut) + 3) + page.slice(page.indexOf("function niveau(k, n){"), page.indexOf("// pas des écritures")) + "this.niveau = niveau; this.pointillee = pointillee;", ctx);
  const n = [0, 10, 25, 5, 37, 50, 75, 100].map((k) => ctx.niveau(k, 100));
  assert.deepEqual(n, [0, 1, 2, 2, 3, 1, 2, 0], "0,25 et 0,75 sont des demi-dixièmes comme 0,05, plus des grandes graduations");
  assert.ok(ctx.pointillee(30, 100) && !ctx.pointillee(25, 100) && !ctx.pointillee(5, 100));
  assert.deepEqual([4, 2, 6, 1].map((k) => ctx.niveau(k, 8)), [1, 2, 2, 3], "huitièmes : demi, quarts, huitièmes");
  assert.match(page, /var TOTAL_MAX = 200;/);
});

test("lot 3 : la part se reporte DANS la barre ; au-delà de 1, la barre suivante apparaît ; « Barre partagée » dans La barre", () => {
  assert.doesNotMatch(page, /etat\.reports/);
  assert.match(page, /var nbBarres = Math\.max\(1, Math\.min\(a, Math\.ceil\(etat\.parts \/ n\)\)\);/);
  const carte = page.slice(page.indexOf("<h2>La barre</h2>"), page.indexOf("<h2>Les écritures</h2>"));
  assert.match(carte, /id="rPartage" aria-pressed="false">Barre partagée</);
  assert.doesNotMatch(page, /id="rVide"/);
  // réglages et impression en haut à droite, à côté du plein écran
  const entete = page.slice(page.indexOf('<header class="bandeau">'), page.indexOf("</header>"));
  for (const id of ["btnReglages", "btnImprimer", "btnEcran"]) assert.match(entete, new RegExp(`id="${id}"`));
});

test("lot pointillés : aux unités par défaut, à chaque graduation ou aucun, dans les Réglages ; les pointillés orange restent", () => {
  const tiroir = page.slice(page.indexOf('<section class="tiroir"'), page.indexOf("</section>", page.indexOf('<section class="tiroir"')));
  assert.match(tiroir, /<h2>Pointillés entre les droites<\/h2>/);
  assert.match(tiroir, /data-p="unites" class="on">Aux unités</);
  assert.match(tiroir, /data-p="tous">À chaque graduation</);
  assert.match(tiroir, /data-p="aucun">Aucun</);
  assert.match(page, /pointilles: "unites" \}/, "par défaut : seulement aux unités");
  // la règle, jouée sans navigateur
  const ctx = vm.createContext({ etat: { pointilles: "unites" } });
  const debut = page.indexOf("function pgcd(");
  vm.runInContext("var etat = this.etat;\n" + page.slice(debut, page.indexOf("\n}\n", debut) + 3) + page.slice(page.indexOf("function niveau(k, n){"), page.indexOf("// pas des écritures")) + "this.aPointille = aPointille;", ctx);
  const sur8 = () => [0, 1, 3, 4, 8, 16, 24].map((k) => ctx.aPointille(k, 8));
  assert.deepEqual(sur8(), [true, false, false, false, true, true, true], "aux unités : 0, 1, 2, 3 seulement");
  ctx.etat.pointilles = "tous";
  assert.deepEqual(sur8(), [true, true, true, true, true, true, true]);
  assert.ok(ctx.aPointille(30, 100) && !ctx.aPointille(25, 100), "à chaque graduation : au-delà de 20 parts, les grandes seulement (comme avant)");
  ctx.etat.pointilles = "aucun";
  assert.deepEqual(sur8(), [false, false, false, false, false, false, false]);
  // une écriture qu'on fait apparaître garde son pointillé orange, quel que soit le réglage
  assert.match(page, /if \(!aPointille\(k, n\) && !montre\) continue;/);
  // le choix ne dépend pas du partage : changer 8 en 10 ne le touche pas
  const corps = page.slice(page.indexOf("function changerPartage(n){"), page.indexOf("PUCES.forEach"));
  assert.doesNotMatch(corps, /pointilles/);
});
