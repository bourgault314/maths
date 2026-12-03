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
  assert.match(page, /etat\.reports \*= k; etat\.parts \*= k;/);
  // le nombre de parts se tape, et l'on peut n'écrire que 0 et 1 sous les droites
  assert.match(page, /<input class="valeur" id="nVal" type="number"[^>]*min="1" max="100"/);
  assert.match(page, /id="rep01">Seulement 0 et 1</);
  // le tiroir se pose par-dessus le dessin : il ne fait rien bouger
  assert.match(page, /<section class="tiroir" id="tiroir" hidden/);
  assert.match(page, /\.tiroir\{position:absolute;/);
  for (const r of ["Droites", "Coupures dans la barre"]) assert.match(page, new RegExp(`<h2>${r}</h2>`));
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
  assert.match(lire("outils/index.html"), /catalogue-refonte\.js\?v=trois-ecritures-20261203-2/);
});
