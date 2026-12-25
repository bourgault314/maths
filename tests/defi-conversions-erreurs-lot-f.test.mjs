// Défi conversions, lot F de l'audit du 12/12/2026 : l'appli garde les 100
// dernières réponses fausses de chaque élève (parcours en version 4), et la
// fiche de l'élève dans Ma classe les montre (« Ses erreurs »).
//  - le moteur : une rangée de 21 nombres par réponse fausse, aucun texte ;
//    l'alphabet figé ; la relecture d'une version 3 sans rien perdre ;
//  - la fusion (AGENTS.md, « Fusion des données ») : union par identifiant,
//    l'ordre puis l'identifiant, la borne après le tri, les deux sens, une
//    réouverture qui ne renvoie rien, une donnée abîmée, des identifiants
//    qui ne montent pas avec le temps ; plus de resserrement (correctif
//    après Codex, 13/12) ;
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

test("lot F : une liste `rates` ; une rangée de 21 nombres, aucun texte", () => {
  assert.ok(P.VERSION >= 4);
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
// (Correctif après Codex, 13/12/2026, avant toute mise en ligne : « ‑ »,
// le trait d'union insécable des seuls noms de lieux, cède sa place à « ^ »,
// les puissances de dix écrites à plat.)
const EMPREINTE_ALPHABET = "4a9f49ab71999744";

test("lot F : une version 3 se relit sans rien perdre ; la fusion d'une v3 et d'une v4 garde les deux", () => {
  const v3 = {version: 3, epoque: 2, etoiles: {R1: [2, "2026-12-13", J, 0, 0, 2, 0, 0, 0, 0, J]}, faits: {}, ceintures: [null, null, null, null, null, null],
    seances: {1: [J, 3, 2, 1, 1, 1, 1, 0, 300, 12, 1]}};
  const lu = P.normaliser(v3);
  assert.equal(lu.version, P.VERSION);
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

// Une rangée valide (celle que le moteur écrit), avec l'identifiant et
// l'ordre voulus.
function rangee(id, ordre, code = "C3", donnee = "47 cL") {
  const r = P.noterRate(P.creer(), erreur(code, {donnee}), J, {tirage: 1}).rates["1"].slice();
  r[R.id] = id;
  r[R.ordre] = ordre;
  return r;
}
const copie = rangees => P.normaliser({version: 4, epoque: 0, etoiles: {}, faits: {}, ceintures: [null, null, null, null, null, null], seances: {},
  rates: Object.fromEntries(rangees.map((r, i) => [String(i + 1), r]))});
const ids = p => Object.values(p.rates).map(r => r[R.id]);

test("correctif Codex, bloquant 1 : plus de resserrement ; à la borne des entiers, plus rien ne s'ajoute", () => {
  // Le cas de Codex : 100 erreurs aux ordres 999 901 à 1 000 000, puis une
  // de plus. Avant : les ordres resserrés, la nouvelle effacée par la
  // fusion avec la vieille copie. Maintenant : rien ne bouge.
  const pleine = copie(Array.from({length: 100}, (_, i) => rangee(1000 + i, 999901 + i)));
  const apres = P.noterRate(pleine, erreur("D6"), J, {tirage: 700});
  assert.equal(JSON.stringify(apres), JSON.stringify(pleine), "à la borne, la réponse ne s'ajoute pas (un million : jamais atteint)");
  assert.equal(JSON.stringify(P.fusionner(apres, pleine)), JSON.stringify(pleine));
  assert.equal(JSON.stringify(P.fusionner(pleine, apres)), JSON.stringify(pleine));
  // Loin de la borne, l'ordre suivant, sans rien renuméroter.
  const p = copie([rangee(5, 10), rangee(6, 500)]);
  const q = P.noterRate(p, erreur("D6"), J, {tirage: 424242});
  assert.deepEqual(Object.values(q.rates).map(r => r[R.ordre]), [10, 500, 501]);
  assert.equal(P.rates(q)[0].etoile, "D6", "la nouvelle est bien la dernière");
});

test("correctif Codex, bloquant 1 : un même identifiant à deux ordres — la plus haute vue gagne, la fusion est associative", () => {
  // Le cas de Codex : l'identifiant 7 aux ordres 1 000 et 99, une troisième
  // copie de 100 erreurs aux ordres 100 à 199.
  const a = copie([rangee(7, 1000)]);
  const b = copie([rangee(7, 99, "C1", "3 m")]);
  const c = copie(Array.from({length: 100}, (_, i) => rangee(2000 + i, 100 + i)));
  const g = P.fusionner(P.fusionner(a, b), c);
  const d = P.fusionner(a, P.fusionner(b, c));
  const e = P.fusionner(P.fusionner(b, c), a);
  assert.equal(JSON.stringify(g), JSON.stringify(d));
  assert.equal(JSON.stringify(g), JSON.stringify(e));
  assert.ok(ids(g).includes(7), "l'identifiant 7 reste, à son ordre 1 000");
  assert.equal(Object.values(g.rates).find(r => r[R.id] === 7)[R.ordre], 1000);
  assert.equal(ids(g).length, 100);
  // Des copies tirées au hasard, des identifiants en commun à des ordres
  // différents : les deux sens, les trois parenthésages, l'idempotence.
  let x = 17;
  const hasard = n => { x = (x * 1103515245 + 12345) % 2147483648; return x % n; };
  for (let essai = 0; essai < 60; essai += 1) {
    const tirer = () => copie(Array.from({length: 20 + hasard(90)}, () => rangee(1 + hasard(140), 1 + hasard(400), ["C1", "C3", "D6"][hasard(3)], `${hasard(50)} cL`)));
    const [u, v, w] = [tirer(), tirer(), tirer()];
    const t = y => JSON.stringify(y);
    assert.equal(t(P.fusionner(u, v)), t(P.fusionner(v, u)), `essai ${essai} : les deux sens`);
    assert.equal(t(P.fusionner(P.fusionner(u, v), w)), t(P.fusionner(u, P.fusionner(v, w))), `essai ${essai} : associative`);
    assert.equal(t(P.fusionner(P.fusionner(u, v), v)), t(P.fusionner(u, v)), `essai ${essai} : idempotente`);
  }
});

test("correctif Codex, bloquant 3 : des morceaux recollés que l'écriture refuse sont écartés (« Le » + « o » ≠ « Leo »)", () => {
  const p = copie([rangee(1, 1), rangee(2, 2)]);
  const sale = JSON.parse(JSON.stringify(p));
  const le = P.MORCEAUX.indexOf("Le");
  const o = P.MORCEAUX_2.indexOf("o");
  assert.ok(le > 0 && o > 0);
  // La question « Leo » : « Le », puis le passage à la deuxième liste, « o ».
  sale.rates["1"].splice(R.texte, 8, le * 10000 + 99 * 100 + o, 0, 0, 0, 0, 0, 0, 0);
  assert.equal(P.enMorceaux("Leo"), null, "l'écriture refuse « Leo »");
  const n = P.normaliser(sale);
  assert.deepEqual(ids(n), [2], "la rangée recollée est écartée, sa voisine reste");
  assert.equal(P.rates(n).some(r => /Leo/.test(r.texte)), false);
});

test("correctif Codex : les questions d'exposant gardent leurs deux réponses ; le décalage ne lit plus le début", () => {
  const p = P.noterRate(P.creer(), {code: "P6", activite: "tente", texte: "1 km = 10^… µm", donnee: "10^8 µm", attendue: "10^9 µm"}, J);
  const lu = P.rates(p)[0];
  assert.deepEqual([lu.texte, lu.donnee, lu.attendue], ["1 km = 10^… µm", "10^8 µm", "10^9 µm"]);
  assert.equal(lu.grandeur, "longueur");
  assert.equal(lu.decalage, false);
  assert.ok(P.enMorceaux("3 × 10^−12 nm"), "le moins des exposants négatifs");
  // La page : la question « 10^… », la bonne réponse et la sienne à plat.
  assert.match(html, /if \(q\.forme === "exposant" && m\.exposant && m\.avant\) return `\$\{m\.avant\} 10\^… \$\{m\.apres \|\| ""\}`\.trim\(\);/);
  assert.match(html, /attendue: qn\.forme === "exposant" \? puissanceAPlat\(qn\.reponseTexte\)/);
  // Les vraies questions P6 : la page les écrit, le moteur les garde.
  const plat = t => String(t || "").replace(/10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, e) => `10^${[...e].map(c => ({"⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "−"})[c]).join("")}`);
  let n = 0;
  let gardees = 0;
  for (let g = 1; g <= 8; g += 1) G.tente("P6", {graine: g}).filter(q => q.forme === "exposant").forEach(q => {
    n += 1;
    const r = P.rates(P.noterRate(P.creer(), {code: "P6", activite: "tente", texte: ecritureCourte(q), donnee: "", attendue: plat(q.reponseTexte)}, J))[0];
    if (r && /10\^… /.test(r.texte) && /10\^−?\d/.test(r.attendue)) gardees += 1;
  });
  assert.ok(n > 10 && gardees / n >= 0.9, `${gardees} sur ${n}`);
  // La fiche remet les exposants.
  assert.match(prof, /\.replace\(\/10\\\^\(−\?\\d\+\)\/g, \(m, e\) => "10" \+ \[\.\.\.e\]\.map\(c => EXPOSANTS_CONV\[c\]\)\.join\(""\)\)/);
  // Le cas de Codex : « 1 h 3 min » face à « 10 h 5 min » n'est pas un facteur 10.
  assert.equal(P.estDecalage("1 h 3 min", "10 h 5 min"), false);
  assert.equal(P.estDecalage("10^8 µm", "10^9 µm"), false);
  assert.equal(P.estDecalage("4,7 cL", "47 cL"), true);
});

test("correctif Codex : le résumé de la fiche se fait sur la liste montrée (sans les jours à venir)", () => {
  assert.match(prof, /const ceQuIlRate = typeof CONV\.ceQuIlRate === "function" && rates\.length \? CONV\.ceQuIlRate\(rates\) : null;/);
  let p = P.noterRate(P.creer(), erreur("C3"), J);
  p = P.noterRate(p, erreur("C3", {jnsp: true}), "2026-12-13");
  p = P.noterRate(p, erreur("C3", {jnsp: true}), "2026-12-13");
  const montrees = P.rates(p).filter(r => r.jour <= J);
  assert.equal(montrees.length, 1);
  const resume = P.ceQuIlRate(montrees);
  assert.deepEqual([resume.total, resume.jnsp], [1, 0], "« Je ne sais pas » de demain : ni dans la liste, ni dans le résumé");
  assert.equal(P.ceQuIlRate(p).total, 3, "un parcours : tout");
});

// Un stockage de navigateur, en mémoire.
function memoire() {
  const boite = new Map();
  return {boite, getItem: k => (boite.has(k) ? boite.get(k) : null), setItem: (k, v) => boite.set(k, String(v)), removeItem: k => boite.delete(k),
    get length() { return boite.size; }, key: i => [...boite.keys()][i] ?? null};
}

test("correctif Codex, bloquant 2 : la version 4 a sa case ; un onglet de version 3 ne perd plus son geste", () => {
  assert.equal(P.CLE_STOCKAGE, "mathsgo-defi-conversions-parcours-5", "(la version 5 depuis le 24/12/2026, la même règle)");
  assert.equal(P.CLE_STOCKAGE_3, "mathsgo-defi-conversions-parcours", "la case de la version 3 garde sa clé");
  const st = memoire();
  const caseV3 = plus => Object.assign({version: 3, epoque: 0, etoiles: {}, faits: {}, ceintures: [null, null, null, null, null, null], seances: {}}, plus);
  // Avant la mise en ligne : la case de la version 3 (une ceinture gagnée).
  st.setItem(P.CLE_STOCKAGE_3, JSON.stringify(caseV3({ceintures: ["2026-12-01", null, null, null, null, null]})));
  // Un onglet de version 4 s'ouvre : il relit la case de la version 3.
  let onglet4 = P.charger(st);
  assert.equal(onglet4.ceintures[0], "2026-12-01", "la case de la version 3 relue");
  onglet4 = P.noterRate(onglet4, erreur("C1"), J, {tirage: 11});
  assert.ok(P.sauver(st, onglet4));
  assert.equal(JSON.parse(st.getItem(P.CLE_STOCKAGE_3)).ceintures[0], null, "relue puis vidée (elle garde l'époque)…");
  assert.ok(st.getItem(P.CLE_STOCKAGE_3 + ":v3"), "…mise de côté une fois");
  // L'ancien onglet (version 3) joue encore : il écrit dans SA case (une
  // deuxième ceinture, gagnée là).
  st.setItem(P.CLE_STOCKAGE_3, JSON.stringify(caseV3({ceintures: ["2026-12-01", J, null, null, null, null]})));
  // L'onglet de version 4 écrit encore : il ne retire pas ce qu'il n'a pas relu.
  assert.ok(P.sauver(st, onglet4));
  assert.ok(st.getItem(P.CLE_STOCKAGE_3), "le geste de l'ancien onglet reste");
  // Rechargé : le geste et l'erreur sont là tous les deux.
  const relu = P.charger(st);
  assert.deepEqual(relu.ceintures.slice(0, 2), ["2026-12-01", J], "le geste de l'onglet de version 3");
  assert.equal(P.rates(relu)[0].etoile, "C1", "l'erreur de l'onglet de version 4");
});

test("2e relecture Codex : un onglet de version 3 qui efface après la migration lit l'époque juste", () => {
  const st = memoire();
  const caseV3 = plus => JSON.stringify(Object.assign({version: 3, epoque: 0, etoiles: {}, faits: {}, ceintures: [null, null, null, null, null, null], seances: {}}, plus));
  // Le cas de Codex : un premier effacement en version 3 (époque 1), puis
  // une ceinture gagnée.
  st.setItem(P.CLE_STOCKAGE_3, caseV3({epoque: 1, ceintures: [J, null, null, null, null, null]}));
  const onglet4 = P.charger(st);
  assert.equal(onglet4.epoque, 1);
  assert.ok(P.sauver(st, onglet4));
  // La case de la version 3 reste, vide, à l'époque de la version 4.
  const tenue = JSON.parse(st.getItem(P.CLE_STOCKAGE_3));
  assert.deepEqual([tenue.version, tenue.epoque, tenue.ceintures[0]], [3, 1, null]);
  assert.ok(st.getItem(P.CLE_STOCKAGE_3 + ":v3"), "la copie d'avant, mise de côté");
  assert.ok(P.sauver(st, onglet4) && st.getItem(P.CLE_STOCKAGE_3 + ":v3"), "à la même époque, la copie reste");
  // L'ancien onglet efface encore : il lit l'époque 1 de sa case et écrit 2
  // (ce que fait le moteur de la version 3 : l'époque de sa case + 1).
  st.setItem(P.CLE_STOCKAGE_3, caseV3({epoque: JSON.parse(st.getItem(P.CLE_STOCKAGE_3)).epoque + 1}));
  assert.equal(P.sauver(st, onglet4), false, "l'onglet de version 4 ne réécrit pas par-dessus");
  const relu = P.charger(st);
  assert.equal(relu.epoque, 2);
  assert.equal(relu.ceintures[0], null, "l'effacement tient");
  // 3e relecture Codex : la version 4 enregistre cet effacement ; la copie
  // de la migration (R1… à l'époque 1) part avec.
  assert.ok(st.getItem(P.CLE_STOCKAGE_3 + ":v3"), "encore là avant la sauvegarde");
  // Relu sans changement, la case de la version 3 ne refait rien revenir.
  assert.ok(P.sauver(st, relu));
  assert.equal(st.getItem(P.CLE_STOCKAGE_3 + ":v3"), null, "la copie d'une époque effacée est retirée");
  assert.equal([...st.boite.values()].some(v => v.includes(J)), false, "plus rien de l'historique effacé nulle part");
  assert.equal(JSON.stringify(P.charger(st)), JSON.stringify(relu));
});

test("2e relecture Codex : effacer et purger retirent aussi les copies mises de côté", () => {
  const st = memoire();
  const caseV3 = plus => JSON.stringify(Object.assign({version: 3, epoque: 0, etoiles: {}, faits: {}, ceintures: [null, null, null, null, null, null], seances: {}}, plus));
  st.setItem(P.CLE_STOCKAGE_3, caseV3({ceintures: [J, null, null, null, null, null]}));
  assert.ok(P.sauver(st, P.charger(st)));
  assert.ok(st.getItem(P.CLE_STOCKAGE_3 + ":v3"));
  P.effacer(st);
  assert.equal(st.getItem(P.CLE_STOCKAGE_3 + ":v3"), null, "plus de copie après « Effacer mon historique »");
  assert.equal([...st.boite.values()].some(v => v.includes(J)), false, "plus rien de l'historique nulle part");
  // Sous un code, la purge (90 jours sans ouvrir) : les deux cases et leurs copies.
  const code = "ABCDEF";
  const cle3 = P.cleStockage(code, st, P.CLE_STOCKAGE_3);
  st.setItem(cle3, caseV3({ceintures: [J, J, null, null, null, null]}));
  assert.ok(P.sauver(st, P.charger(st, code), code));
  assert.ok(st.getItem(cle3 + ":v3"));
  P.sauverSync(st, code, {maj: 1, dirty: false});
  P.purger(st, {maintenant: 10 ** 13});
  assert.equal(st.getItem(cle3 + ":v3"), null, "la copie part avec la purge");
  assert.equal(st.getItem(P.cleStockage(code, st)), null);
});

test("2e relecture Codex : Ma classe lit les 64 étoiles en une fois", () => {
  assert.match(prof, /const lues = typeof CONV\.etoilesDe === "function" \? CONV\.etoilesDe\(parcours\) : null;/);
  const p = jouer(P.creer(), 100, 5);
  const toutes = P.etoilesDe(p);
  assert.deepEqual(Object.keys(toutes), P.CODES);
  P.CODES.forEach(c => assert.deepEqual(toutes[c], P.etoileDe(p, c)));
});

test("correctif Codex, bloquant 2 : un effacement fait par un onglet de version 3 n'est plus réécrit", () => {
  const st = memoire();
  let onglet4 = P.noterRate(P.creer(), erreur("C1"), J, {tirage: 11});
  assert.ok(P.sauver(st, onglet4));
  // L'onglet de version 3 efface (époque 1) dans sa case.
  st.setItem(P.CLE_STOCKAGE_3, JSON.stringify({version: 3, epoque: 1, etoiles: {}, faits: {}, ceintures: [null, null, null, null, null, null], seances: {}}));
  onglet4 = P.noterRate(onglet4, erreur("C3"), J, {tirage: 12});
  assert.equal(P.sauver(st, onglet4), false, "l'onglet de version 4 (époque 0) ne réécrit pas");
  const relu = P.charger(st);
  assert.equal(relu.epoque, 1);
  assert.equal(P.estVide(relu), true, "l'effacement tient");
  // Effacer depuis la version 4 vide aussi la case de la version 3.
  st.setItem(P.CLE_STOCKAGE_3, JSON.stringify({version: 3, epoque: 1, etoiles: {}, faits: {}, ceintures: [J, null, null, null, null, null], seances: {}}));
  const vide = P.effacer(st);
  assert.equal(vide.epoque, 2);
  assert.deepEqual(JSON.parse(st.getItem(P.CLE_STOCKAGE_3)), {version: 3, epoque: 2, etoiles: {}, faits: {}, ceintures: [null, null, null, null, null, null], seances: {}},
    "la case de la version 3 : vide, à la nouvelle époque");
  assert.equal(P.estVide(P.charger(st)), true);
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
  assert.ok(octets < 60000, `${octets} octets`);
});

// La question en court, comme la page l'écrit (recopiée d'ici : un test
// vérifie que c'est la même).
function ecritureCourte(q) {
  if (["associer", "ranger", "plusieurs"].includes(q.forme)) return "";
  const m = q.morceaux || {};
  if (q.forme === "exposant" && m.exposant && m.avant) return `${m.avant} 10^… ${m.apres || ""}`.trim();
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
  assert.match(html, /defi_conversions_parcours\.js\?v=20261224-journal-prix/);
});

test("lot F : le serveur accepte `rates` et la version du moteur seulement", () => {
  const bloc = applis.slice(applis.indexOf("    'defi-conversions' => ["), applis.indexOf("    'splat' => ["));
  assert.match(bloc, /'cles' => \['version', 'epoque', 'etoiles', 'faits', 'ceintures', 'seances', 'rates', 'gestes', 'carnet', 'types'\],/);
  assert.match(bloc, /'version_min' => 5,\n\s+'version_sans_declaration' => 2,\n\s+'version_max' => 5,/);
  assert.match(bloc, /'\/\^\[1-9\]\\d\{0,2\}\\z\/'/, "les places 1 à 100 suivent le motif des séances");
  assert.equal(lire("../_serveur/public/prof/defi_conversions_parcours.js"), lire("../outils/conversions/defi_conversions_parcours.js"), "le moteur copié octet pour octet");
});

test("lot F : la fiche de l'élève montre ses erreurs, les 3 dernières de chaque étoile qui bloque", () => {
  assert.match(prof, /const rates = typeof CONV\.rates === "function" \? CONV\.rates\(parcours\)\.filter\(r => r\.jour <= aujourdhui\) : \[\];/);
  assert.match(prof, /if \(\(lu\.rates \|\| \[\]\)\.length\) cellule\.append\(blocErreursConv\(lu\)\);/);
  assert.match(prof, /const rates = \(lu\.rates \|\| \[\]\)\.filter\(r => r\.etoile === etoile\.cle\);[\s\S]*rates\.slice\(0, FICHE_CALCUL\.erreursParEtoile\)/);
  const debut = prof.indexOf("  // ----- Défi conversions, lot F « ses erreurs »");
  const bloc = prof.slice(debut, prof.indexOf("  // « 23 oct. » — l'année en plus", debut));
  assert.ok(bloc.length > 1000);
  assert.doesNotMatch(bloc, /innerHTML|insertAdjacentHTML/, "tout par createElement et textContent");
  assert.doesNotMatch(bloc, /\b(il|elle) (rate|a répondu|bloque)\b|avec lui|avec elle/, "des mots sans genre");
  assert.match(bloc, /"Toutes ses erreurs"[\s\S]*listeRatesConv\(rates, parCode\)/);
});
