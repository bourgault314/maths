// Défi conversions, lot F de l'audit du 12/12/2026 : l'appli garde les 100
// dernières réponses fausses de chaque élève (parcours en version 4), et la
// fiche de l'élève dans Ma classe les montre (« Ses erreurs »).
//  - le moteur : une rangée de 21 nombres par réponse fausse, aucun texte ;
//    l'alphabet figé ; la relecture d'une version 3 sans rien perdre ;
//  - la fusion (AGENTS.md, « Fusion des données ») : union par identifiant,
//    l'ordre puis l'identifiant, la borne après le tri, les deux sens, une
//    réouverture qui ne renvoie rien, une donnée abîmée, des identifiants
//    qui ne montent pas avec le temps, les ordres resserrés à la borne ;
//  - la page : chaque activité note ses réponses fausses ; la question en
//    court s'écrit pour les étoiles de conversion ;
//  - le serveur et la page du professeur.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const charger = createRequire(import.meta.url);
const P = charger("../outils/conversions/defi_conversions_parcours.js");
const G = charger("../outils/conversions/conversions_generateurs.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const html = lire("../outils/conversions/defi_conversions.html");
const prof = lire("../_serveur/public/prof/index.php");
const applis = lire("../_serveur/public/lib/applis.php");
const J = "2026-12-12";
const R = P.RATES;

const erreur = (code = "C3", plus = {}) => Object.assign({code, activite: "tente", texte: "4,7 L = … cL", donnee: "47 cL", attendue: "470 cL"}, plus);

test("lot F : version 4, une liste `rates` ; une rangée de 21 nombres, aucun texte", () => {
  assert.equal(P.VERSION, 4);
  const p = P.noterRate(P.creer(), erreur(), J, {tirage: 7});
  assert.deepEqual(Object.keys(p.rates), ["1"]);
  const r = p.rates["1"];
  assert.equal(r.length, 21);
  assert.ok(r.every(Number.isInteger), "rien que des entiers");
  assert.deepEqual(r.slice(0, 5), [7, 1, P.RANG.C3, 345, 1], "identifiant, ordre, étoile, jour (0 : le 01/01/2026), « Je tente »");
  assert.doesNotMatch(JSON.stringify(p), /cL|47/, "ni la question ni la réponse en clair");
  const lu = P.rates(p)[0];
  assert.deepEqual([lu.etoile, lu.jour, lu.activite, lu.texte, lu.donnee, lu.attendue, lu.jnsp, lu.nonEcrite], ["C3", J, 1, "4,7 L = … cL", "47 cL", "470 cL", false, false]);
  assert.equal(lu.grandeur, "contenance");
  assert.equal(lu.decalage, true, "47 au lieu de 470 : un décalage de virgule");
});

test("lot F : « Je ne sais pas », une réponse qui ne s'écrit pas, une question trop longue", () => {
  let p = P.noterRate(P.creer(), erreur("R1", {activite: "apprends", texte: "Un trombone pèse environ 1 …", jnsp: true, attendue: "1 g"}), J);
  p = P.noterRate(p, erreur("R1", {activite: "entraine", texte: "", donnee: "", attendue: ""}), J);
  p = P.noterRate(p, erreur("Q1", {activite: "retour", texte: "Léa pose bout à bout une planche de 2 m et une planche de 40 cm. Quelle longueur en tout ?", donnee: "42 cm", attendue: "240 cm"}), J);
  const [probleme, relie, jnsp] = P.rates(p);
  assert.deepEqual([jnsp.jnsp, jnsp.donnee, jnsp.texte, jnsp.activite], [true, "", "Un trombone pèse environ 1 …", 2]);
  assert.deepEqual([relie.nonEcrite, relie.donnee, relie.texte, relie.activite], [true, "", "", 3]);
  assert.deepEqual([probleme.texte, probleme.donnee, probleme.attendue, probleme.activite], ["", "42 cm", "240 cm", 4], "le problème sans son énoncé, la réponse gardée");
  assert.equal(P.noterRate(P.creer(), erreur("ZZ"), J).rates["1"], undefined, "une étoile inconnue ne s'écrit pas");
  assert.equal(P.noterRate(P.creer(), erreur("C3", {activite: "autre"}), J).rates["1"], undefined, "une activité inconnue non plus");
  assert.equal(P.noterRate(P.creer(), erreur("C3", {donnee: "Marie"}), J).rates["1"][4], 21, "un mot hors alphabet : réponse « pas écrite »");
});

test("lot F : l'alphabet est figé (on n'ajoute qu'au bout) et n'a aucun prénom", () => {
  assert.ok(P.MORCEAUX.length <= 99 && P.MORCEAUX_2.length <= 99, "98 morceaux au plus par liste (99 : le passage à la deuxième)");
  assert.equal(new Set(P.MORCEAUX.concat(P.MORCEAUX_2)).size, P.MORCEAUX.length + P.MORCEAUX_2.length - 1, "pas de doublon");
  const empreinte = createHash("sha256").update(JSON.stringify([P.MORCEAUX, P.MORCEAUX_2])).digest("hex").slice(0, 16);
  // Changer cette empreinte, c'est relire autrement toutes les rangées déjà
  // enregistrées : n'ajouter qu'au bout, puis la mettre à jour ici.
  assert.equal(empreinte, EMPREINTE_ALPHABET, "l'alphabet a changé : n'ajouter qu'au bout, jamais au milieu");
  ["Léa", "Kylian", "Inès", "Rayan", "Enzo", "Lina", "Saint", "Pierre"].forEach(nom => assert.ok(!P.MORCEAUX.includes(nom) && !P.MORCEAUX_2.includes(nom), nom));
});
const EMPREINTE_ALPHABET = "7429a170205fa44f";

test("lot F : une version 3 se relit sans rien perdre ; la fusion d'une v3 et d'une v4 garde les deux", () => {
  const v3 = {version: 3, epoque: 2, etoiles: {R1: [2, "2026-12-13", J, 0, 0, 2, 0, 0, 0, 0, J]}, faits: {}, ceintures: [null, null, null, null, null, null],
    seances: {1: [J, 3, 2, 1, 1, 1, 1, 0, 300, 12, 1]}};
  const lu = P.normaliser(v3);
  assert.equal(lu.version, 4);
  assert.equal(lu.epoque, 2);
  assert.deepEqual(lu.etoiles.R1, v3.etoiles.R1);
  assert.deepEqual(lu.seances, v3.seances);
  assert.deepEqual(lu.rates, {});
  const v4 = P.noterRate(Object.assign(P.creer(), {epoque: 2}), erreur(), J, {tirage: 5});
  for (const f of [P.fusionner(v3, v4), P.fusionner(v4, v3)]) {
    assert.ok(f.etoiles.R1 && f.seances["1"] && f.rates["1"]);
  }
  assert.equal(JSON.stringify(P.fusionner(v3, v4)), JSON.stringify(P.fusionner(v4, v3)), "la même dans les deux sens");
  // Une v3 ne porte jamais de réponses fausses : une liste `rates` posée sur
  // une v3 est ignorée (elle ne peut venir que d'une copie abîmée).
  assert.deepEqual(P.normaliser(Object.assign({}, v3, {rates: v4.rates})).rates, {});
});

// Un parcours joué : n réponses fausses, identifiants tirés au hasard.
function jouer(p, n, graine, jour = J) {
  let x = graine;
  for (let k = 0; k < n; k += 1) {
    x = (x * 1103515245 + 12345) % 2147483648;
    const codes = ["C1", "C3", "A2", "D6", "R1"];
    p = P.noterRate(p, erreur(codes[x % codes.length], {donnee: `${x % 97} cL`}), jour, {tirage: 1 + (x % 999999)});
  }
  return p;
}

test("lot F : fusion — deux appareils, une vieille copie, la borne, les deux sens, réouverture muette", () => {
  const base = jouer(P.creer(), 30, 1);
  const tel = jouer(base, 50, 2, "2026-12-13");
  const tablette = jouer(base, 40, 3, "2026-12-14");
  const ab = P.fusionner(tel, tablette);
  const ba = P.fusionner(tablette, tel);
  assert.equal(JSON.stringify(ab), JSON.stringify(ba), "symétrique");
  assert.equal(Object.keys(ab.rates).length, R.garder, "la borne : 100");
  assert.deepEqual(Object.keys(ab.rates), Array.from({length: 100}, (_, i) => String(i + 1)), "places 1 à 100");
  const ids = new Set(Object.values(ab.rates).map(r => r[R.id]));
  assert.equal(ids.size, 100, "chaque réponse une fois");
  // La borne se prend APRÈS le tri : ce sont les plus récentes (ordre, puis identifiant).
  const toutes = [...new Map([...Object.values(P.normaliser(tel).rates), ...Object.values(P.normaliser(tablette).rates)].map(r => [r[R.id], r])).values()]
    .sort((x, y) => x[R.ordre] - y[R.ordre] || x[R.id] - y[R.id]);
  assert.deepEqual(Object.values(ab.rates), toutes.slice(-100));
  // Une vieille copie ne retire rien ; réouverture : rien de neuf à envoyer.
  assert.equal(JSON.stringify(P.fusionner(ab, base)), JSON.stringify(ab));
  assert.equal(JSON.stringify(P.fusionner(ab, ab)), JSON.stringify(ab));
  assert.equal(JSON.stringify(P.normaliser(JSON.parse(JSON.stringify(ab)))), JSON.stringify(ab));
  // Associative sur trois copies.
  const autre = jouer(base, 20, 4);
  assert.equal(JSON.stringify(P.fusionner(P.fusionner(tel, tablette), autre)), JSON.stringify(P.fusionner(tel, P.fusionner(tablette, autre))));
});

test("lot F : des identifiants qui ne montent pas avec le temps ; l'ordre range, jamais le jour", () => {
  let p = P.noterRate(P.creer(), erreur("C1"), "2026-12-20", {tirage: 900000});
  p = P.noterRate(p, erreur("C3"), "2026-12-01", {tirage: 3});
  const lues = P.rates(p);
  assert.deepEqual(lues.map(r => r.etoile), ["C3", "C1"], "la plus récente d'abord, même si son jour (horloge fausse) est plus ancien");
  assert.deepEqual(Object.values(p.rates).map(r => r[R.ordre]), [1, 2]);
  // Un identifiant déjà pris : le suivant libre.
  const q = P.noterRate(p, erreur("A2"), J, {tirage: 3});
  assert.equal(Object.values(q.rates)[2][R.id], 4);
});

test("lot F : une rangée abîmée est écartée entière ; ses voisines restent", () => {
  const p = jouer(P.creer(), 3, 9);
  const sale = JSON.parse(JSON.stringify(p));
  sale.rates["1"][R.texte] = 990000;            // un morceau qui n'existe pas
  sale.rates["2"] = sale.rates["2"].slice(0, 20); // une rangée coupée
  sale.rates["7"] = "texte";
  sale.rates.abc = sale.rates["3"];
  const n = P.normaliser(sale);
  assert.deepEqual(Object.keys(n.rates), ["1"]);
  assert.deepEqual(n.rates["1"], p.rates["3"]);
  const ecriteVide = JSON.parse(JSON.stringify(p));
  ecriteVide.rates["1"].fill(0, R.donnee, R.attendue); // « écrite », mais rien d'écrit
  assert.equal(Object.keys(P.normaliser(ecriteVide).rates).length, 2);
});

test("lot F : à la borne des entiers, les ordres sont d'abord resserrés", () => {
  const p = jouer(P.creer(), 3, 11);
  p.rates["3"][R.ordre] = P.ORDRE_MAX;
  const q = P.noterRate(p, erreur("D6"), J, {tirage: 424242});
  assert.deepEqual(Object.values(q.rates).map(r => r[R.ordre]), [1, 2, 3, 4]);
  assert.equal(P.rates(q)[0].etoile, "D6", "la nouvelle est bien la dernière");
});

test("lot F : les décalages de virgule et les grandeurs", () => {
  assert.equal(P.estDecalage("47 cL", "470 cL"), true);
  assert.equal(P.estDecalage("0,47 L", "4,7 L"), true);
  assert.equal(P.estDecalage("4700 cL", "470 cL"), true);
  assert.equal(P.estDecalage("2 000 m", "2 m"), true, "les espaces qui groupent les chiffres");
  assert.equal(P.estDecalage("470 cL", "470 cL"), false);
  assert.equal(P.estDecalage("48 cL", "470 cL"), false);
  assert.equal(P.estDecalage("", "470 cL"), false);
  const g = t => P.grandeurDe(t);
  assert.deepEqual(["470 cL", "3 m", "4 kg", "6 dm²", "2 ha", "8 cm³", "45 min", "3 semaines 5 jours", "7 €", "2 m/s", "Une petite voiture"].map(g),
    ["contenance", "longueur", "masse", "aire", "aire", "volume", "durée", "durée", "argent", "vitesse", null]);
});

test("lot F : le pire cas (100 réponses fausses, chaque nombre au plus large) tient dans les bornes du serveur", () => {
  const pire = JSON.parse(lire("../_serveur/tests/parcours-pire-defi-conversions.json"));
  assert.equal(Object.keys(pire.rates).length, 100);
  const octets = JSON.stringify(pire).length;
  assert.ok(octets < 40000, `${octets} octets`);
});

// La question en court, comme la page l'écrit (recopiée d'ici : un test
// vérifie que c'est la même).
function ecritureCourte(q) {
  if (["associer", "ranger", "plusieurs"].includes(q.forme)) return "";
  const m = q.morceaux || {};
  const cases = Array.isArray(m.cases) ? m.cases.map(u => `… ${u}`).join(" ") : typeof m.apres === "string" ? `…${m.apres ? ` ${m.apres}` : ""}` : null;
  if (cases && m.avant && (/=/.test(m.avant) || !m.enonce)) return `${m.avant} ${cases}`;
  const r = String(q.resume || "");
  const v = String(q.reponseTexte || "");
  if (!q.choix && cases && v && /=/.test(r) && r.endsWith(v)) return `${r.slice(0, r.length - v.length).trim()} ${cases}`;
  return String(q.texte || "");
}

test("lot F : la question en court de la page est celle de ce test ; elle s'écrit pour les conversions", () => {
  const debut = html.indexOf("    function ecritureCourte(q) {");
  const corps = html.slice(debut, html.indexOf("\n    }\n", debut) + 6).replace(/^ {4}/gm, "").replace(/^\s*\/\/.*\n/gm, "");
  assert.equal(corps.trim(), ecritureCourte.toString().replace(/^\s*\/\/.*\n/gm, "").trim());
  // Sur 8 séries « Je tente » : les étoiles de conversion gardent toujours
  // leur question ; la bonne réponse se garde presque toujours.
  const part = (codes, quoi) => {
    let ok = 0;
    let n = 0;
    codes.forEach(code => { for (let g = 1; g <= 8; g += 1) G.tente(code, {graine: g}).forEach(q => {
      n += 1;
      const p = P.noterRate(P.creer(), {code, activite: "tente", texte: ecritureCourte(q), donnee: "", attendue: q.forme === "exposant" ? "" : q.reponseTexte}, J);
      const r = P.rates(p)[0];
      if (r && r[quoi]) ok += 1;
    }); });
    return ok / n;
  };
  assert.equal(part(["C1", "C3", "C4", "C8", "D1", "P3"], "texte"), 1, "les conversions : toujours la question");
  assert.ok(part(["A1", "A2", "A3", "D5", "D6", "C5", "C6", "V3"], "texte") >= 0.8, "aires, durées, volumes : presque toujours");
  const attendues = part(P.CODES, "attendue");
  assert.ok(attendues >= 0.75, `la bonne réponse, presque toujours (${Math.round(100 * attendues)} %)`);
});

test("lot F : la page note chaque réponse fausse de « Je tente », J'apprends, « Je m'entraîne » et Mes conversions du jour", () => {
  assert.match(html, /function noterErreur\(code, activite, qn, v\) \{\n\s+if \(v\.juste \|\| !code \|\| typeof P\.noterRate !== "function"/);
  assert.match(html, /changer\(p => P\.noterRate\(p, \{code, activite, texte: ecritureCourte\(qn\), donnee: reponseDonnee\(qn, v\), jnsp: Boolean\(v\.jnsp\)/);
  assert.match(html, /if \(!deuxieme\) noterErreur\(etoile \|\| code, "apprends", qn, v\);/);
  assert.match(html, /fait\(v\) \{\n\s+noterErreur\(code, "tente", qn, v\);/);
  assert.match(html, /fait\(v\) \{\n\s+noterErreur\(code, "entraine", qn, v\);/);
  assert.equal(html.match(/noterErreur\(it\.code, "retour", qn, v\);/g).length, 2, "les retours et les faits par cœur");
  // Les exemples (une réponse posée par l'appli) ne passent jamais par là.
  assert.doesNotMatch(html.slice(html.indexOf("interroger(ui, qn, {exemple: true"), html.indexOf("interroger(ui, qn, {exemple: true") + 300), /noterErreur/);
  assert.match(html, /defi_conversions_parcours\.js\?v=20261212-erreurs/);
});

test("lot F : le serveur accepte `rates` et la version 4 seulement", () => {
  const bloc = applis.slice(applis.indexOf("    'defi-conversions' => ["), applis.indexOf("    'splat' => ["));
  assert.match(bloc, /'cles' => \['version', 'epoque', 'etoiles', 'faits', 'ceintures', 'seances', 'rates'\],/);
  assert.match(bloc, /'version_min' => 4,\n\s+'version_sans_declaration' => 2,\n\s+'version_max' => 4,/);
  assert.match(bloc, /'\/\^\[1-9\]\\d\{0,2\}\\z\/'/, "les places 1 à 100 suivent le motif des séances");
  assert.equal(lire("../_serveur/public/prof/defi_conversions_parcours.js"), lire("../outils/conversions/defi_conversions_parcours.js"), "le moteur copié octet pour octet");
});

test("lot F : la fiche de l'élève montre « Ses erreurs », la dernière erreur de chaque étoile qui bloque", () => {
  assert.match(prof, /const rates = typeof CONV\.rates === "function" \? CONV\.rates\(parcours\)\.filter\(r => r\.jour <= aujourdhui\) : \[\];/);
  assert.match(prof, /if \(\(lu\.rates \|\| \[\]\)\.length\) cellule\.append\(blocErreursConv\(lu\)\);/);
  assert.match(prof, /const derniere = \(lu\.rates \|\| \[\]\)\.find\(r => r\.etoile === etoile\.cle\);/);
  const debut = prof.indexOf("  // ----- Défi conversions, lot F « ses erreurs »");
  const bloc = prof.slice(debut, prof.indexOf("  // « 23 oct. » — l'année en plus", debut));
  assert.ok(bloc.length > 1000);
  assert.doesNotMatch(bloc, /innerHTML|insertAdjacentHTML/, "tout par createElement et textContent");
  assert.doesNotMatch(bloc, /\b(il|elle) (rate|a répondu|bloque)\b|avec lui|avec elle/, "des mots sans genre");
  assert.match(bloc, /const RATES_CONV_VISIBLES = 12;/);
});
