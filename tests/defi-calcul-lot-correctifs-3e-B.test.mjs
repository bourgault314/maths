// Défi calcul — lot « correctifs de la relecture 3e-B » (09/12/2026).
// La relecture de Codex de la PR 3e-B (#1411) a trouvé, dans la 3e :
//  1. « Simplifier un quotient littéral » : l'aide écrivait « 𝑥 × 𝑥 × … × 𝑥 »
//     et barrait les 𝑥 visibles — on croyait qu'il ne restait rien en haut.
//     Tous les 𝑥 sont écrits (jamais plus de sept).
//  2. « Équations : 𝑥² = a » : 𝑥² = 4 sortait souvent, et 4 ÷ 2 donne aussi
//     2 — l'erreur typique tombait juste. Plus de ±2.
//  3. « 𝑥² − 49 = (𝑥 − □)(𝑥 + □) » : « −7 et −7 » donne les mêmes facteurs
//     dans l'autre ordre — juste aussi.
//  4. Une fraction tapée avec le signe en bas, « 4/−21 », se lit −4/21.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const espaces = t => String(t).replace(/[  ]/g, " ");
const SERIES = 1000;
const tenter = (cle, g) => CORE.genererTentative(cle, {graine: g});
const tous = cle => {
  const vus = new Map();
  for (let g = 1; g <= SERIES; g += 1) tenter(cle, g).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
};

test("« Simplifier un quotient avec 𝑥 » : l'aide écrit tous les 𝑥, aucun « … »", () => {
  const calculs = tous("L2-10");
  assert.ok(calculs.length >= 100, `${calculs.length} calculs`);
  let sept = 0;
  calculs.forEach(c => {
    const aide = JSON.stringify(CORE.aideDe(c));
    assert.ok(!aide.includes("…"), `${espaces(c.texte)} : pas de « … » dans l'aide`);
    // La ligne de J'écris aussi : autant de 𝑥 que les exposants en disent.
    const exposants = [...espaces(c.texte).split(" = ")[0].matchAll(/𝑥([⁰¹²³⁴⁵⁶⁷⁸⁹]*)/gu)]
      .map(m => (m[1] ? Number([...m[1]].map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(d)).join("")) : 1));
    const total = exposants.reduce((a, b) => a + b, 0);
    assert.equal((espaces(c.px.consigne || "").split(" = ")[1].match(/𝑥/gu) || []).length, total, `${espaces(c.texte)} : ${c.px.consigne}`);
    if (Math.max(...exposants) === 7) sept += 1;
  });
  assert.ok(sept > 0, "un 𝑥⁷ est bien tiré (le plus long)");
});

test("« Équations : 𝑥² = 49 » : plus de 𝑥² = 4 ; la moitié n'est jamais la racine", () => {
  // (Lot « les cas du brevet » : « 𝑥² = −4 ; nombre de solutions » n'a pas deux racines à écrire.)
  const calculs = tous("E1-5").filter(c => c.forme !== "eq-combien");
  assert.ok(calculs.length > 10);
  calculs.forEach(c => {
    assert.ok(c.attendus.every(x => Math.abs(x) >= 3), espaces(c.texte));
    assert.notEqual(c.donnees.moitie, c.donnees.racine, `${espaces(c.texte)} : la moitié du carré n'est pas la racine`);
  });
  const lecon = CORE.niveauDe("E1-5").niveau;
  assert.ok(!lecon.imposes.some(c => espaces(c.texte).startsWith("5𝑥² = 20")), "le calcul imposé a changé");
  assert.ok(lecon.imposes.some(c => espaces(c.texte).startsWith("2𝑥² = 18")));
});

test("« 𝑥² − b² = (𝑥 − □)(𝑥 + □) » : b et b, ou −b et −b ; jamais deux signes différents", () => {
  const calculs = tous("L2-8").filter(c => c.forme === "il-fact-diff");
  assert.ok(calculs.length >= 10);
  calculs.forEach(c => {
    const [b] = c.attendus;
    const nom = espaces(c.texte);
    const essai = texte => CORE.estJuste(c, CORE.lireReponseDe(c, texte), texte);
    assert.equal(essai(`${b}/${b}`), true, nom);
    assert.equal(essai(`−${b}/−${b}`), true, nom);
    assert.equal(essai(`−${b}/${b}`), false, nom);
    assert.equal(essai(`${b}/−${b}`), false, nom);
    assert.equal(essai(`${b + 1}/${b + 1}`), false, nom);
  });
  // Les autres sortes ne changent pas : une seule liste juste.
  tous("L2-8").filter(c => c.forme !== "il-fact-diff").forEach(c => assert.ok(!c.cases || !c.cases.aussi, espaces(c.texte)));
});

test("une fraction avec le signe en bas : « 4/−21 » vaut −4/21", () => {
  assert.equal(CORE.lireReponse("4/−21"), -4 / 21);
  assert.equal(CORE.lireReponse("4/-21"), -4 / 21);
  assert.equal(CORE.lireReponse("−4/−21"), 4 / 21);
  assert.equal(CORE.lireReponse("−4/21"), -4 / 21);
  assert.equal(CORE.lireReponse("4/−0"), null);
  assert.equal(CORE.lireReponse("4/−"), null);
  assert.equal(CORE.lireReponse("−−4"), null);
  // Dans « Fractions : les signes partout », juste comme −4/21.
  let vus = 0;
  tous("F15-3").filter(c => c.reponse < 0 && typeof c.ecrite === "string").forEach(c => {
    const [num, den] = c.ecrite.replace("−", "").split("/");
    const tape = `${num}/−${den}`;
    assert.equal(CORE.estJuste(c, CORE.lireReponseDe(c, tape), tape), true, `${espaces(c.texte)} : ${tape}`);
    const faux = `${num}/${den}`;
    assert.equal(CORE.estJuste(c, CORE.lireReponseDe(c, faux), faux), false, `${espaces(c.texte)} : ${faux}`);
    vus += 1;
  });
  assert.ok(vus >= 50, `${vus} calculs négatifs`);
});

// Version 21 (choix de Gwenaël, 09/12) : une page de version 20 restée ouverte
// pendant la mise à jour relisait le journal des calculs ratés sans connaître
// les mots neufs du lot 3e-B, et jetait ces calculs. La version monte : le
// serveur la renvoie recharger (tests du serveur, « correctifs de la
// relecture 3e-B ») ; ici, la page de version 21 relit la case de la version
// 20 de l'appareil, sans rien perdre, et la réunit encore si une page de
// version 20 y a écrit entre-temps.
test("version 21 : la case de la version 20 est relue et réunie, les calculs ratés gardés", async () => {
  const {readFileSync} = await import("node:fs");
  const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
  const copie = x => JSON.parse(JSON.stringify(x));
  assert.deepEqual([P.VERSION, CORE.VERSION_CARTE, P.VERSION_20], [36, 36, 20]); /* (lot « la première ») */ // (lot « les manques du collège » : 24) // (lot « la seconde » : version 23)
  assert.equal(P.CLE_STOCKAGE, "mathsgo-defi-calcul-progression-36");
  assert.equal(P.CLE_STOCKAGE_20, "mathsgo-defi-calcul-progression-20");
  assert.equal(P.tropRecente({version: 23}), false);
  assert.equal(P.tropRecente({version: 37}), true); // (lot « la première »)
  const v20 = JSON.parse(readFileSync(new URL("../_serveur/tests/parcours-version-20-defi-calcul.json", import.meta.url), "utf8"));
  assert.equal(v20.version, 20);
  assert.ok(v20.rates.length > 0);
  const m = new Map();
  const s = {getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k),
    key: i => [...m.keys()][i], get length() { return m.size; }};
  const cle20 = P.cleStockage("", s, P.CLE_STOCKAGE_20);
  assert.equal(cle20, "mathsgo-defi-calcul-progression-20");
  const sansPrenom = Object.assign(copie(v20), {prenom: ""});
  s.setItem(cle20, JSON.stringify(sansPrenom));
  const lue = P.charger(s, "");
  assert.equal(lue.version, 36);
  assert.deepEqual(lue.rates, v20.rates, "les calculs ratés de la version 20, tels quels");
  assert.deepEqual(Object.keys(lue.modules).sort(), Object.keys(v20.modules).sort(), "chaque module");
  assert.equal(P.sauver(s, lue, ""), true);
  assert.equal(JSON.parse(s.getItem(P.cleStockage("", s))).version, 36, /* (lot « la première ») */ "rangée sous la clé de la version 25 (lot « la seconde » : 23 ; lot « les manques du collège » : 24 ; lot « journal des étoiles » : 25)");
  // Une page de version 20 encore ouverte sur l'appareil récrit sa case avec un calcul raté EN MOINS (ce que
  // faisait le défaut : un calcul aux mots neufs jeté à la lecture). Une rangée = 23 nombres.
  const LARGEUR = 23;
  assert.equal(v20.rates.length % LARGEUR, 0);
  const page20 = copie(sansPrenom);
  assert.equal(P.caseAncienne(s, ""), false);
  page20.epoque = lue.epoque;
  page20.rates = page20.rates.slice(LARGEUR);
  s.setItem(cle20, JSON.stringify(page20));
  assert.equal(P.caseAncienne(s, ""), true, "la case de la version 20 a changé");
  const relue = P.avecLaCaseDuMoment(s, "", lue, {aujourdhui: "2026-12-09", carte: CORE.carte()});
  assert.equal(relue.lectureSeule, false);
  assert.equal(relue.parcours.rates.length, v20.rates.length, "la réunion ne perd aucun calcul raté");
});

// Le rapport complet de Codex (09/12, 12 h 21 UTC) : deux points de plus.
test("« Fractions signées » : le retour du signe d'une soustraction passe par l'opposé", () => {
  const erreur = CORE.moduleDe("F15").erreurs.find(e => e.c === 20);
  let vus = 0;
  for (let g = 1; g <= 300; g += 1) tenter("F15-3", g).forEach(c => {
    if (!c.fq || c.fq.op !== "−" || typeof c.donnees.signeFaux !== "number") return;
    const dit = espaces(erreur.retour(c, c.donnees.signeFaux));
    assert.equal(CORE.diagnostiquer(c, c.donnees.signeFaux, "").c, 20, c.texte);
    assert.match(dit, /^Le nombre est juste, pas le signe\. Soustraire −?\d+\/\d+, c’est ajouter −?\d+\/\d+ : /, dit);
    const [n] = c.fq.r;
    // La règle dite donne le bon signe : deux négatifs → négatif ; deux positifs → positif.
    if (/Deux négatifs/.test(dit)) assert.ok(n < 0, `${c.texte} : ${dit}`);
    if (/Deux positifs/.test(dit)) assert.ok(n > 0, `${c.texte} : ${dit}`);
    vus += 1;
  });
  assert.ok(vus > 50, `${vus} soustractions`);
  const c = {fq: {op: "−", x: [-1, 5], y: [1, 4]}};
  assert.equal(espaces(erreur.retour(Object.assign({}, c, {donnees: {}}), 0)).replace(/^Le nombre est juste, pas le signe\. /, ""),
    "Soustraire 1/4, c’est ajouter −1/4 : −1/5 + (−1/4). Deux négatifs : le résultat est négatif.");
});

test("« Équations avec des relatifs » : À retenir dit d'écrire une solution décimale avec une virgule", () => {
  const niveau = CORE.moduleDe("E1").niveaux.find(n => n.n === 4);
  const bilan = espaces(JSON.stringify(niveau));
  assert.match(bilan, /Si la division ne tombe pas juste, j’écris la solution avec une virgule : −2𝑥 = 7, 𝑥 = −3,5\./);
});
