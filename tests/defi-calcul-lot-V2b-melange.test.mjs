// Défi calcul — lot V2b « Je tente et écritures » (30/11/2026, choix de
// Gwenaël du 30/11 : décisions de 20 h à 20 h 33, puis les 7 points du
// document « les seuls changements à voir », 21 h 30). Ce que le test garde
// (les « bancs de tirage » de la règle de construction n° 5 et de la
// partie 5) :
//  - « Je tente » est un TEST : ordre tiré au hasard puis entrelacé — pas de
//    blocs par sorte quand on peut l'éviter, jamais deux réponses égales à
//    la suite quand on peut l'éviter, par cœur pas de suite récitable, le
//    premier et le dernier calcul varient ; la même graine rend la même
//    série ; l'ordre ne change rien au choix ;
//  - le sens des faits par cœur part d'une base tirée à chaque visite ;
//  - aucune écriture dont la réponse ne change jamais quand les nombres
//    changent ; aucune réponse lisible dans l'énoncé (hors faits-règles) ;
//  - les retouches A, B, C, D et les 7 points ;
//  - les numéros de sortes gardés dans les progressions ne bougent pas ;
//  - les calculs ratés savent écrire « □ < 30/9 < □ ».
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {part, entier, seul} = require("./morceaux.cjs").morceaux(3); // (un fichier long : en CI, il se partage entre 3 lancements)
const PARCOURS = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const PAGE = lire("../outils/calcul_mental/defi_calcul_modules.html");
const AIDES_JS = lire("../outils/calcul_mental/defi_calcul_aides.js");
const AVANT = JSON.parse(lire("./defi-calcul-lot-V2b-sortes-avant.json"));
const CARTE = CORE.carte();
const graine = g => Math.imul(g, 2654435761) >>> 0;
const NOMBRE = /\d{1,3}(?:[  ]\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;
const nombres = t => (String(t).match(NOMBRE) || []).map(x => Number(x.replace(/[  ]/g, "").replace(",", ".")));
// (Lot 4e-B1 : un exposant est un nombre qui change, « 2³ × 2⁴ » comme « 5² × 5⁶ ».)
const squelette = t => String(t).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, "ⁿ").replace(NOMBRE, "n").replace(/[\s  ]/g, "");
const egales = (a, b) => (typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 1e-9 : JSON.stringify(a) === JSON.stringify(b));
const paire = (cle, c) => `${CORE.sorteDansNiveau(cle, c)}|${c.forme}`;
const PAR_COEUR = CARTE.ordre.filter(cle => CORE.cibleTentative(cle).faits);
// Le moins de voisins égaux possible dans une suite de n éléments où le plus
// fréquent revient `max` fois.
const voisinsInevitables = (n, max) => Math.max(0, max - (n - max) - 1);
const comptes = liste => { const m = new Map(); liste.forEach(x => m.set(x, (m.get(x) || 0) + 1)); return m; };
// Le rang de chaque fait dans l'ordre de la table (comme le moteur).
const rangs = cle => {
  const tri = CORE.cibleTentative(cle).faits.slice().sort((x, y) => {
    const a = nombres(x);
    const b = nombres(y);
    for (let i = 0; i < Math.max(a.length, b.length); i += 1) if ((a[i] ?? -1) !== (b[i] ?? -1)) return (a[i] ?? -1) - (b[i] ?? -1);
    return x < y ? -1 : 1;
  });
  return new Map(tri.map((f, i) => [f, i]));
};
const GRAINES = 60;

test("lot V2b : l'ordre d'un « Je tente » — pas de blocs, pas deux réponses égales à la suite quand on peut l'éviter (169 étoiles)", () => {
  const blocs = [];
  const memes = [];
  let total = 0;
  entier(1, CARTE.ordre).forEach(cle => {
    for (let g = 1; g <= GRAINES; g += 1) {
      const serie = CORE.genererTentative(cle, {graine: graine(g), essai: g % 2, base: g * 7});
      total += 1;
      const k = serie.map(c => paire(cle, c));
      const voisins = k.slice(1).filter((x, i) => x === k[i]).length;
      if (voisins > voisinsInevitables(k.length, Math.max(...comptes(k).values()))) blocs.push(`${cle} ${g} : ${k.join(" ")}`);
      const r = serie.map(c => JSON.stringify(c.reponse));
      const egaux = serie.slice(1).filter((c, i) => egales(c.reponse, serie[i].reponse)).length;
      if (egaux > voisinsInevitables(r.length, Math.max(...comptes(r).values()))) memes.push(`${cle} ${g} : ${serie.map(c => c.texte).join(" | ")}`);
    }
  });
  // (Quand les deux règles se gênent, la réponse passe d'abord : au plus
  // 1 % des « Je tente » gardent deux calculs du même cas côte à côte.)
  assert.ok(blocs.length <= total / 100, `${blocs.length} / ${total} :\n${blocs.slice(0, 10).join("\n")}`);
  assert.deepEqual(memes.slice(0, 10), []);
});

test("lot V2b : par cœur, pas de suite récitable (trois faits qui montent ou descendent d'un cran, ou de deux à partir de 8 faits)", () => {
  const recites = [];
  PAR_COEUR.forEach(cle => {
    const r = rangs(cle);
    // (Moins de 8 faits : d'un cran ; 8 et plus : d'un ou deux crans.)
    const pas = r.size >= 8 ? 2 : 1;
    for (let g = 1; g <= GRAINES; g += 1) {
      const serie = CORE.genererTentative(cle, {graine: graine(g), essai: g % 2, base: g});
      const x = serie.map(c => r.get(CORE.faitDeTentative(cle, c)[0]));
      if (x.slice(2).some((v, i) => { const a = x[i + 1] - x[i]; const b = v - x[i + 1]; return a * b > 0 && Math.abs(a) <= pas && Math.abs(b) <= pas; })) {
        recites.push(`${cle} ${g} : ${serie.map(c => c.texte).join(" | ")}`);
      }
    }
  });
  assert.deepEqual(recites.slice(0, 10), []);
  assert.equal(PAR_COEUR.length >= 34, true, `${PAR_COEUR.length} étoiles par cœur`);
});

test("lot V2b : le premier et le dernier calcul changent d'un « Je tente » à l'autre (169 étoiles)", () => {
  const fixes = [];
  part(CARTE.ordre).forEach(cle => {
    const premiers = new Map();
    const derniers = new Map();
    for (let g = 1; g <= GRAINES; g += 1) {
      const serie = CORE.genererTentative(cle, {graine: graine(g), essai: 0, base: g});
      premiers.set(serie[0].texte, (premiers.get(serie[0].texte) || 0) + 1);
      derniers.set(serie[serie.length - 1].texte, (derniers.get(serie[serie.length - 1].texte) || 0) + 1);
    }
    // (Le plus fréquent : jamais plus de deux fois sur cinq — « Table de 10 »,
    // 5 calculs que l'ordre contraint beaucoup, est la plus serrée.)
    if (Math.max(...premiers.values()) > GRAINES * 0.4) fixes.push(`${cle} premier : ${[...premiers].sort((a, b) => b[1] - a[1])[0].join(" ×")}`);
    if (Math.max(...derniers.values()) > GRAINES * 0.4) fixes.push(`${cle} dernier : ${[...derniers].sort((a, b) => b[1] - a[1])[0].join(" ×")}`);
  });
  assert.deepEqual(fixes, []);
});

test("lot V2b : la même graine rend la même série ; l'ordre n'est plus du plus simple au plus dur", seul(2, () => {
  let croissants = 0;
  let vus = 0;
  CARTE.ordre.forEach(cle => {
    const a = CORE.genererTentative(cle, {graine: 4242, essai: 1, base: 9});
    const b = CORE.genererTentative(cle, {graine: 4242, essai: 1, base: 9});
    assert.deepEqual(a.map(c => c.texte), b.map(c => c.texte), cle);
    for (let g = 1; g <= 10; g += 1) {
      const d = CORE.genererTentative(cle, {graine: graine(g)}).map(c => CORE.difficulte(c));
      vus += 1;
      if (d.every((x, i) => !i || d[i - 1] <= x)) croissants += 1;
    }
  });
  // (Avant le lot : tous rangés. Une étoile dont tous les calculs ont la
  // même difficulté compte comme « rangée » : il en reste peu.)
  assert.ok(croissants < vus / 10, `${croissants} / ${vus} rangés du plus simple au plus dur`);
}));

test("lot V2b : ordonnerTentative ne fait que changer l'ordre (le choix ne bouge pas)", () => {
  ["M4-3", "A1-1", "F11-2", "D16-1", "A2-1"].forEach(cle => {
    const serie = CORE.genererTentative(cle, {graine: 77});
    const rng = CORE.mulberry32(5);
    const autre = CORE.ordonnerTentative(cle, serie, rng);
    assert.deepEqual(autre.map(c => c.texte).sort(), serie.map(c => c.texte).sort(), cle);
  });
});

test("lot V2b : le sens des faits par cœur part d'une base tirée à chaque visite ; la moitié dans chaque sens ; il change au « Je tente » suivant", () => {
  PAR_COEUR.forEach(cle => {
    const faits = CORE.cibleTentative(cle).faits;
    const vus = new Map(faits.map(f => [f, new Set()]));
    for (let base = 1; base <= 40; base += 1) {
      const premier = CORE.genererTentative(cle, {graine: graine(base), essai: 0, base: base * 104729});
      premier.forEach(c => { const [f, sens] = CORE.faitDeTentative(cle, c); vus.get(f).add(sens); });
    }
    // Au premier « Je tente », chaque fait qui a deux sens est vu dans les deux.
    const deuxSens = faits.filter(f => {
      const sens = new Set();
      for (let g = 1; g <= 30; g += 1) CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 40}).forEach(c => { const x = CORE.faitDeTentative(cle, c); if (x[0] === f) sens.add(x[1]); });
      return sens.size === 2;
    });
    const unSeul = deuxSens.filter(f => vus.get(f).size < 2);
    assert.ok(unSeul.length <= Math.ceil(deuxSens.length / 10), `${cle} : ${unSeul.join(", ")} vus dans un seul sens au premier « Je tente »`);
  });
  // Avant le lot, la base était la même pour tout le monde : sans `base`, le
  // moteur garde l'ancienne (les recettes, les tests d'avant).
  const sans = CORE.genererTentative("M4-7", {graine: 5}).map(c => CORE.faitDeTentative("M4-7", c).join(":")).sort();
  const avecDefaut = CORE.genererTentative("M4-7", {graine: 5, base: null}).map(c => CORE.faitDeTentative("M4-7", c).join(":")).sort();
  assert.deepEqual(sans, avecDefaut);
  // La page tire la base à la première visite d'une étoile, et la garde en mémoire.
  assert.match(PAGE, /const memoire = essaisDeTentative\.get\(cle\) \|\| \{essai: 0, base: nouvelleGraine\(\) % 1000003\};/);
  assert.match(PAGE, /CORE\.genererTentative\(cle, \{graine: nouvelleGraine\(\), essai: memoire\.essai, base: memoire\.base, deja[^}]*\}\)/);
});

// Les faits-règles : un fait par cœur toujours écrit pareil, ou dont la
// réponse est dans l'énoncé par nature (« × 0 », « + 0 », « 1/2 + 1/2 »,
// « 10 % = 1/10 »…). Gwenaël, 30/11 : ce ne sont pas des défauts.
// (Lot 4e-B1 : « le produit écrit en puissance », « 2 × 2 × 2 × 2 = 2^□ » —
// la définition, compter les facteurs ; un calcul au plus par « Je tente ».)
const REGLE_CONSTANTE = new Set(["M4-3", "A1-1", "F2-1", "F2-2", "F1-2", "D10-2", "M1-10", "D8-1", "P1-4", "F1-3", "M5-1", "A1-2", "X2-1"]);
test("lot V2b : aucune écriture dont la réponse ne change jamais quand les nombres changent (hors faits-règles)", () => {
  const constantes = [];
  entier(3, CARTE.ordre).forEach(cle => {
    const {niveau} = CORE.niveauDe(cle);
    const groupes = new Map();
    for (let g = 1; g <= 12; g += 1) {
      niveau.composer(CORE.mulberry32(graine(g)), 40, []).forEach(c => {
        const k = `${c.forme}|${squelette(c.texte)}`;
        if (!groupes.has(k)) groupes.set(k, {textes: new Set(), reponses: new Set()});
        groupes.get(k).textes.add(c.texte);
        groupes.get(k).reponses.add(JSON.stringify(c.reponse));
      });
    }
    groupes.forEach((v, k) => {
      // (Lot 5e-A2 : deux opposés font toujours 0 — un calcul rare, au plus un par « Je tente ».)
      if (cle === "R2-1" && k.startsWith("r-opposes|")) return;
      // (Lot 4e-A2 : a/b × b/a fait toujours 1 — un calcul rare, au plus un par « Je tente ».)
      if (cle === "F12-2" && k.startsWith("fa-un|")) return;
      // (Lot 4e-B1 : « 845 = 8,45 × □ », la puissance de 10 cherchée — un calcul rare, au plus un par « Je tente ».)
      // (« 700 = 7 × 10^□ », « 4 000 = 4 × 10^□ » : la réponse change avec le nombre
      // de chiffres, que le squelette ne voit pas — compter les rangs, c'est la méthode.)
      if ((cle === "X4-2" && k.startsWith("a-puissance|")) || (cle === "X4-1" && k.startsWith("d-ecrit|"))) return;
      // (Lot 3e-A : a⁰ = 1 et a⁵ ÷ a⁵ = a⁰ — les cas rares de la conception, au plus un par « Je tente ».)
      if ((cle === "X5-1" && k.startsWith("n-zero|")) || (cle === "X7-3" && k.startsWith("q-zero|"))) return;
      // (Lot « la seconde » : « le retour à 0 » de « Deux évolutions » fait toujours 0 % — le cas rare de la conception, au plus un par « Je tente ».)
      if (cle === "P6-1" && k.startsWith("evo-zero|")) return;
      // (Lot « les manques du collège » : comparer n'a que trois réponses, < = > — une sorte peut n'en donner qu'une, « des 0 qui ne changent rien » toujours « = ».)
      if (/^N1-/.test(cle)) return;
      // (Lot « les étoiles qui manquent » : « 6𝑥² + 𝑥 = 𝑥(6𝑥 + □) », le 1 caché — au plus un ou deux par « Je tente », l’autre calcul de la sorte demande le nombre devant 𝑥.)
      if (cle === "L5-3" && k.startsWith("fx-seul|")) return;
      // (Lot « les mots et le choix de l'opération » : la réponse est l'opération, que la situation fixe ; « Je tente » ne
      // redonne jamais la même situation.)
      if (/^O2-|^O1-3$/.test(cle)) return;
      // (Lot « la seconde complète » : deux vecteurs colinéaires ont toujours un déterminant nul — le cas rare de la conception,
      // au plus un par « Je tente » ; une pente ±0,5 vaut toujours 0,5 au signe près — rare aussi ; « AB sur un triplet » rend
      // 5, 10, 13, 15 ou 17 selon les écarts, que le squelette ne voit pas — 5 une fois sur deux.)
      if ((cle === "G1-2" && k.startsWith("vs-nul|")) || (cle === "G1-4" && k.startsWith("pe-demi|")) || (cle === "G1-3" && k.startsWith("ds-triplet|"))) return;
      // (Lot « les cas du brevet » : « 𝑥² = −4 ; nombre de solutions » fait toujours 0, c'est la règle à savoir ;
      // les autres calculs de la sorte, « 𝑥² = 7 » et « 𝑥² = 0 », donnent 2 et 1.)
      if (cle === "E1-5" && /^eq-combien\|.*=−n;/.test(k)) return;
      if (v.textes.size >= 4 && v.reponses.size === 1 && !REGLE_CONSTANTE.has(cle)) constantes.push(`${cle} ${k} → ${[...v.reponses][0]} (${[...v.textes].slice(0, 3).join(" ; ")})`);
    });
  });
  assert.deepEqual(constantes, []);
});

// Aucune réponse lisible dans l'énoncé : le nombre cherché n'est pas écrit
// dans le calcul. Les faits-règles et les écritures de définition gardées
// par Gwenaël (30/11) sont listés ici, un par un : les doubles des sommes
// (3 + □ = 6), b × a/b = a et a/b × b = a (« Fraction et quotient », 4
// calculs sur 6 au plus), 3 × 1/10 = □/10, la règle « n × 1/n = 1 »,
// 10 % = 1/10.
const RECOPIE_PERMISE = {
  "A1-4": c => c.donnees.n === c.donnees.d,
  "A1-5": c => c.donnees.n === c.donnees.d,
  "A1-6": c => c.donnees.n === c.donnees.d,
  "F11-2": c => c.forme.startsWith("produit"),
  "F8-1": c => c.forme === "fois",
  "D10-2": c => CORE.faitDeTentative("D10-2", c)[0] === "n × 1/n = 1",
  "P1-4": c => c.p1.a === 10
};
const ETOILES_SANS_RECOPIE = ["A1-4", "A1-5", "A1-6", "F11-2", "F8-1", "M8-3", "D10-2", "M5-2", "P1-1", "P1-4", "F5-1", "M11-1", "M11-2", "M10-1", "M10-2", "F1-1", "F1-3", "F1-4", "D16-1"];
test("lot V2b : aucune réponse à recopier dans les étoiles du lot (hors faits-règles listés)", () => {
  const recopies = [];
  ETOILES_SANS_RECOPIE.forEach(cle => {
    for (let g = 1; g <= 80; g += 1) {
      CORE.genererTentative(cle, {graine: graine(g), essai: g % 2, base: g}).forEach(c => {
        if (typeof c.reponse !== "number" || Array.isArray(c.choix)) return;
        if (RECOPIE_PERMISE[cle] && RECOPIE_PERMISE[cle](c)) return;
        if (nombres(c.texte).some(n => egales(n, c.reponse))) recopies.push(`${cle} : ${c.texte} → ${c.reponse}`);
      });
    }
  });
  assert.deepEqual([...new Set(recopies)].slice(0, 15), []);
});

// (24/12/2026, demande de Gwenaël : « Sommes jusqu'à 7 » et « jusqu'à 9 » posent
// aussi la somme — tests/defi-calcul-lot-sommes-directes-cp.test.mjs ; la leçon
// et les amis de 10 gardent leurs trous seuls.)
test("lot V2b (A et point 1) : les amis de 10, les sommes jusqu'à 7, jusqu'à 9 — des trous, la case à trois places, un calcul par fait", () => {
  const avecSommes = cle => cle !== "A1-6";
  const trouOuSomme = (cle, c) => (avecSommes(cle) && c.forme === "somme") || (c.texte.includes("□") && !c.texte.endsWith("= □"));
  ["A1-4", "A1-5", "A1-6"].forEach(cle => {
    const faits = CORE.cibleTentative(cle).faits;
    assert.equal(CORE.tailleTentative(cle), Math.max(5, faits.length), cle);
    const places = new Set();
    for (let g = 1; g <= 40; g += 1) {
      const serie = CORE.genererTentative(cle, {graine: graine(g), essai: g % 2, base: g});
      serie.forEach(c => {
        assert.ok(trouOuSomme(cle, c), `${cle} : ${c.texte}`);
        if (c.forme !== "somme") places.add(CORE.placeDeCase(c.texte));
      });
      assert.equal(new Set(serie.map(c => CORE.faitDeTentative(cle, c)[0])).size, serie.length, cle);
    }
    assert.ok(places.size === 3, `${cle} : ${[...places].join(", ")}`);
    // J'apprends sans aide et les retours : des trous aussi.
    CORE.genererSerie(cle, {graine: 3, genre: "entraine", total: 30}).forEach(c => assert.ok(trouOuSomme(cle, c), `${cle} J'apprends : ${c.texte}`));
    for (let tour = 0; tour < 12; tour += 1) assert.ok(trouOuSomme(cle, CORE.genererUn(cle, 99 + tour, {tour})), cle);
    // La leçon des sommes jusqu'à 7, jusqu'à 9 : des trous, comme celle des amis de 10.
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    lecon.textes.forEach(t => assert.ok(!t.endsWith("= □"), `${cle} leçon : ${t}`));
  });
  // Une sorte « somme » gardée d'un retour raté retombe sur un trou.
  ["A1-6"].forEach(cle => {
    const un = CORE.genererUn(cle, 1234, {tour: 5, sorte: 1});
    assert.ok(un && !un.texte.endsWith("= □"), `${cle} : ${un && un.texte}`);
  });
});

test("lot V2b (B) : encadrer une fraction, « □ < 30/9 < □ » — deux cases, juste seulement si les deux entiers sont bons", () => {
  const serie = CORE.genererTentative("F5-2", {graine: 5});
  const encadre = serie.filter(c => c.encadre);
  assert.ok(encadre.length >= 1, serie.map(c => c.texte).join(" | "));
  const c = CORE.niveauDe("F5-2").niveau.composer(CORE.mulberry32(3), 60, []).find(x => x.texte === "□ < 30/9 < □")
    || encadre[0];
  assert.ok(CORE.aEncadrementACases(c.texte) && CORE.aDeuxCases(c.texte));
  const [bas, haut] = [Math.floor(c.lu.a / c.lu.d), Math.floor(c.lu.a / c.lu.d) + 1];
  assert.equal(c.ecrite, `${bas}/${haut}`);
  assert.equal(CORE.estJuste(c, CORE.lireReponse(`${bas}/${haut}`), `${bas}/${haut}`), true);
  // Une fraction égale n'est pas juste ; un seul entier non plus.
  assert.equal(CORE.estJuste(c, CORE.lireReponse(`${2 * bas}/${2 * haut}`), `${2 * bas}/${2 * haut}`), false);
  assert.equal(CORE.estJuste(c, CORE.lireReponse(`${bas}/${haut + 1}`), `${bas}/${haut + 1}`), false);
  assert.equal(CORE.estJuste(c, null, `${bas}/`), false);
  assert.equal(CORE.fractionEgaleAutrement(c, `${2 * bas}/${2 * haut}`), false);
  assert.equal(CORE.reponseLisible(c, `${bas}/${haut}`), `${bas} et ${haut}`);
  assert.equal(CORE.reponseLisible({texte: "6 × □/□ = 5"}, "5/6"), "5/6");
  assert.equal(CORE.ecrireReponse(c, c.reponse), `${bas}/${haut}`);
  // Plus de « est entre 3 et □ » nulle part.
  for (let g = 1; g <= 20; g += 1) CORE.genererSerie("F5-2", {graine: g, genre: "entraine", total: 40}).forEach(x => assert.ok(!/est entre/.test(x.texte), x.texte));
  // La correction, l'exemple résolu : les deux entiers écrits.
  assert.match(CORE.phraseDe(c), new RegExp(`${bas} < ${c.lu.a}/${c.lu.d} < ${haut}`));
  // Le dessin cache les deux entiers.
  assert.deepEqual(CORE.aideDe(c).cache, [bas, haut]);
  // Le pavé : les deux cases de la fraction, posées aux deux places (les aides).
  // (Lot « décomposition en deux cases », 02/12 : la saisie à plusieurs
  // cases est générale — l'encadrement en est un cas, ses noms viennent du
  // moteur.)
  assert.match(AIDES_JS, /\/\^□ < \\d\+\\\/\\d\+ < □\$\/\.test\(propre\)/);
  assert.match(PAGE, /const saisieFraction = \(\) => casesFraction\(\)\.length >= 2;/);
  assert.deepEqual(CORE.nomsDesCases(c), ["l’entier d’avant", "l’entier d’après"]);
  assert.match(PAGE, /CORE\.reponseLisible\(question\.calcul, state\.answer\)/);
});

test("lot V2b (B) : les calculs ratés savent écrire l'encadrement ; ses réponses se lisent « 3 et 4 »", () => {
  // (Lot 5e-A2 : « l’opposé » au bout, après « < ».)
  assert.equal(PARCOURS.MORCEAUX[PARCOURS.MORCEAUX.indexOf("<") + 1], "l’opposé"); // (lots 5e-A2 et 5e-B1 : des mots neufs après lui)
  assert.equal(PARCOURS.MORCEAUX[94 - 41], "carré"); // (lot 3e-A : « ⁻ » au bout) // (lot 4e-B2 : six morceaux de plus au bout) (lot 4e-B1 : dix morceaux de plus au bout) (lot 4e-A2 : « l’inverse » au bout) (lot 5e-C1 : « Pour » et 𝑥 après ; lot 5e-C2a : « ; ») // (lot 5e-B1 : « ² », « ³ », « le », « carré » au bout) // (lot 3e-B : seize morceaux de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  assert.ok(PARCOURS.MORCEAUX.length <= 100);
  const p = PARCOURS.noterRate(PARCOURS.creerParcours(), {module: "F5", niveau: 2, texte: "□ < 30/9 < □", ecrit: "3/5", attendue: "3/4", activite: PARCOURS.ACTIVITES.tente},
    {aujourdhui: "2026-12-01", minute: 10});
  assert.deepEqual(PARCOURS.ratesDe(p.rates).map(r => [r.texte, r.donnee, r.attendue]), [["□ < 30/9 < □", "3 et 5", "3 et 4"]]);
  const vide = PARCOURS.noterRate(PARCOURS.creerParcours(), {module: "F5", niveau: 2, texte: "□ < 30/9 < □", ecrit: "", attendue: "3/4", activite: PARCOURS.ACTIVITES.tente},
    {aujourdhui: "2026-12-01", minute: 10});
  assert.equal(PARCOURS.ratesDe(vide.rates)[0].donnee, "");
  // Une fraction d'une autre étoile reste une fraction.
  const f = PARCOURS.noterRate(PARCOURS.creerParcours(), {module: "F11", niveau: 2, texte: "6 × □/□ = 5", ecrit: "6/5", attendue: "5/6", activite: PARCOURS.ACTIVITES.tente},
    {aujourdhui: "2026-12-01", minute: 10});
  assert.equal(PARCOURS.ratesDe(f.rates)[0].donnee, "6/5");
});

test("lot V2b (C) : pendant une visite, retour à la ceinture où l'élève était ; à l'ouverture, la première pas complète", () => {
  assert.match(PAGE, /state\.etage = etage !== null \? etage : state\.etageVu;/);
  assert.match(PAGE, /if \(e && e\.etage\) state\.etageVu = e\.etage;/);
  // (Lot « balayer les ceintures » : l'onglet et le balayage passent par la même fonction.)
  assert.match(PAGE, /function choisirCeinture\(etage\) \{\s*\n\s*state\.etage = etage;\s*\n\s*state\.etageVu = etage;/);
  assert.match(PAGE, /addEventListener\("click", \(\) => choisirCeinture\(e\.etage\)\)/);
  assert.match(PAGE, /etageVu: null,/);
  // « Recommencer à zéro » : la carte repart de la première ceinture.
  assert.match(PAGE, /state\.etage = null;\s*\n\s*state\.etageVu = null;/);
  // Rien n'est rangé sur l'appareil.
  assert.doesNotMatch(PAGE, /etageVu[^\n]*(localStorage|storage\(\)|sauver)/);
});

test("lot V2b (D) : plus de dénominateur toujours le même, de « × □ » toujours 10, de reste toujours 0", () => {
  for (let g = 1; g <= 30; g += 1) {
    ["F1-1", "F1-3", "F1-4"].forEach(cle => CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 40}).forEach(c => assert.notEqual(c.forme, "denominateur", `${cle} : ${c.texte}`)));
    ["M10-1", "M10-2"].forEach(cle => CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 40}).forEach(c => {
      // (« 24 × 5 = □ × 10 » reste : la moitié d'un côté, le double de l'autre.)
      assert.ok(!/× □$/.test(c.texte) || /^\d+ × 5 = □ × 10$/.test(c.texte), `${cle} : ${c.texte}`);
    }));
    ["M11-1", "M11-2"].forEach(cle => CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 40}).forEach(c => {
      // (Lot « décomposition », décision C du 01/12 : tout s'écrit en entier,
      // « 12 = □ × 4 + □ » — le quotient et le reste, toujours les deux.)
      assert.match(c.texte, /^\d+ = □ × \d \+ □$/);
      if (c.forme === "reste-nul") assert.deepEqual(c.attendus, [c.donnees.q, 0]);
    }));
  }
  // La leçon des dixièmes et des centièmes : J'écris cherche le décimal
  // (« 0,7 = □/10 » se recopierait).
  assert.equal(CORE.niveauDe("F1-1").niveau.apprends.calculs.ecris.texte, "□ = 7/10");
  assert.equal(CORE.niveauDe("F1-4").niveau.apprends.calculs.ecris.texte, "□ = 7/100");
  ["F1-1", "F1-4"].forEach(cle => CORE.genererSerie(cle, {graine: 2, genre: "entraine", total: 30}).forEach(c => assert.equal(c.forme, "decimal", c.texte)));
});

test("lot V2b (point 2) : Fraction et quotient — 4 calculs de la définition, 2 où il faut calculer ; recopier ne gagne plus", () => {
  for (let g = 1; g <= 200; g += 1) {
    const serie = CORE.genererTentative("F11-2", {graine: graine(g)});
    assert.equal(serie.length, 6);
    const formes = serie.map(c => c.forme);
    assert.equal(formes.filter(f => f === "quotient").length, 1, formes.join(" "));
    assert.equal(formes.filter(f => f === "quotient-numerateur").length, 1, formes.join(" "));
    assert.equal(formes.filter(f => f.startsWith("produit")).length, 1, formes.join(" "));
    // Recopier les nombres écrits : 4 justes au plus, il en faut 5.
    const recopie = serie.filter(c => ["produit", "produit-gauche", "division", "fraction", "fraction-gauche"].includes(c.forme)).length;
    assert.ok(recopie <= 4 && recopie < 6 - CORE.fauxPermisTentative(6) + 1, formes.join(" "));
  }
  const c = CORE.genererSerie("F11-2", {graine: 4, genre: "entraine", total: 60}).find(x => x.forme === "quotient-numerateur");
  assert.match(c.texte, /^□\/\d = \d+$/);
  assert.equal(c.reponse, c.f11.a);
});

test("lot V2b (point 3) : Fractions — même dénominateur, sans « fait 1 », avec un 2 dans les sommes de fractions unitaires", () => {
  for (let g = 1; g <= 30; g += 1) CORE.genererSerie("F8-1", {graine: g, genre: "entraine", total: 40}).forEach(c => {
    assert.ok(!/= □$/.test(c.texte), c.texte);
    if (c.forme === "unitaires") assert.match(c.texte, /(^| )2\/\d+ /);
  });
  assert.ok(!CORE.cibleTentative("F8-1").axes.some(a => a.includes("fait 1")));
  // « 1 moins une fraction » : les réponses varient (pas seulement 1, 3, 5, 7).
  const reponses = new Set();
  for (let g = 1; g <= 30; g += 1) CORE.genererSerie("F8-2", {graine: g, genre: "entraine", total: 40}).filter(c => c.forme === "un-moins-plusieurs").forEach(c => reponses.add(c.reponse));
  assert.ok([2, 4].some(r => reponses.has(r)), [...reponses].join(" "));
});

test("lot V2b (point 4) : Pourcentages usuels — la moitié dans chaque sens, « 3/4 = □ % »", () => {
  for (let g = 1; g <= 40; g += 1) {
    const serie = CORE.genererTentative("P1-4", {graine: graine(g), essai: g % 2, base: g});
    const inverses = serie.filter(c => c.forme === "usuel-inverse").length;
    assert.ok(Math.abs(inverses - (serie.length - inverses)) <= 1, serie.map(c => c.texte).join(" | "));
  }
  const c = CORE.niveauDe("P1-4").niveau.composer(CORE.mulberry32(2), 60, []).find(x => x.forme === "usuel-inverse" && x.p1.a === 75);
  assert.equal(c.texte.replace(/[\u00a0\u202f]/g, " "), "3/4 = □ %");
  assert.equal(c.reponse, 75);
});

test("lot V2b (point 5) : × 11, × 12, × 21, × 31 — la case sur un des deux produits", () => {
  const vus = new Set();
  for (let g = 1; g <= 60; g += 1) CORE.genererTentative("M8-3", {graine: graine(g)}).filter(c => c.forme === "trou").forEach(c => {
    const {a, b} = c.donnees;
    const [d, u] = [b - b % 10, b % 10];
    assert.ok(c.reponse === d * a || (c.reponse === u * a && u === 2), `${c.texte} → ${c.reponse}`);
    vus.add(c.reponse === d * a ? "grand" : "petit");
  });
  assert.deepEqual([...vus].sort(), ["grand", "petit"]);
});

test("lot V2b (point 6) : 0,1 et 1/10 — « n × 1/n = 1 » est une seule règle, 10, 100 ou 1 000 à tour de rôle", () => {
  assert.equal(CORE.tailleTentative("D10-2"), 6);
  const n = new Map();
  for (let g = 1; g <= 300; g += 1) {
    const serie = CORE.genererTentative("D10-2", {graine: graine(g), essai: g % 2, base: g});
    const regles = serie.filter(c => CORE.faitDeTentative("D10-2", c)[0] === "n × 1/n = 1");
    assert.equal(regles.length, 1, serie.map(c => c.texte).join(" | "));
    const k = Math.max(...[regles[0].donnees.a, regles[0].donnees.b, regles[0].reponse]);
    n.set(k, (n.get(k) || 0) + 1);
  }
  [10, 100, 1000].forEach(k => assert.ok((n.get(k) || 0) >= 60, `${k} : ${n.get(k)}`));
});

test("lot V2b (point 7) : Où va la virgule ? — 1, 2 ou 3 rangs ; 1, 10, 100 ou 1 000 ; le bon bouton à une place tirée", () => {
  const rangsVus = new Map();
  const proches = new Map();
  const places = new Map();
  const placeParCalcul = new Map();
  const comptes = new Map();
  for (let g = 1; g <= 300; g += 1) {
    CORE.genererTentative("D16-1", {graine: graine(g)}).forEach(c => {
      if (c.forme === "virgule") {
        const r = CORE.decimalesDe(c.donnees.a) + CORE.decimalesDe(c.donnees.b);
        rangsVus.set(r, (rangsVus.get(r) || 0) + 1);
      } else proches.set(c.reponse, (proches.get(c.reponse) || 0) + 1);
      const place = c.choix.findIndex(v => egales(v, c.reponse));
      places.set(place, (places.get(place) || 0) + 1);
      const k = `${c.forme}|${c.donnees.a}|${c.donnees.b}`;
      comptes.set(k, (comptes.get(k) || 0) + 1);
      if (!placeParCalcul.has(k)) placeParCalcul.set(k, new Set());
      placeParCalcul.get(k).add(place);
    });
  }
  [1, 2, 3].forEach(r => assert.ok((rangsVus.get(r) || 0) >= 150, `${r} rangs : ${rangsVus.get(r)}`));
  const totalProches = [...proches.values()].reduce((a, b) => a + b, 0);
  [1, 10, 100, 1000].forEach(p => assert.ok((proches.get(p) || 0) >= totalProches / 6, `proche de ${p} : ${proches.get(p)} / ${totalProches}`));
  [0, 1, 2].forEach(p => assert.ok((places.get(p) || 0) >= 300, `place ${p} : ${places.get(p)}`));
  // La place ne se calcule plus sur les nombres : le même calcul vient à
  // chacune des places, d'un tirage à l'autre.
  // (Lot V2c : « 3,7 × 2,9 » est l'exemple de la leçon, il ne vient plus au
  // « Je tente » — règle 23 ; on regarde les calculs venus au moins 15 fois.)
  const vus = [...placeParCalcul.entries()].filter(([k]) => (comptes.get(k) || 0) >= 15);
  vus.forEach(([k, s]) => assert.equal(s.size, 3, `${k} : ${[...s].join(", ")}`));
  assert.ok(vus.length >= 2, `${vus.length} calculs venus au moins 15 fois`);
});

test("lot V2b (verts) : la table de 25, les pourcentages, demis et quarts, entier et reste, ajouter 9, les quantités, une fraction d'un nombre", () => {
  for (let g = 1; g <= 30; g += 1) {
    CORE.genererSerie("M5-2", {graine: g, genre: "entraine", total: 40}).filter(c => c.forme === "trou-facteur").forEach(c => {
      assert.match(c.texte, /^□ × 25 = \d+$/);
      assert.notEqual(c.reponse, 25);
    });
    CORE.genererSerie("P1-1", {graine: g, genre: "entraine", total: 40}).forEach(c => assert.notEqual(c.forme, "centiemes", c.texte));
    ["F2-1", "F2-2"].forEach(cle => CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 40}).forEach(c => {
      if (c.forme !== "somme") return;
      const d = Number((c.texte.match(/= □\/(\d)$/) || [])[1]);
      if (d) assert.notEqual(c.reponse, d, c.texte);
    }));
    CORE.genererSerie("F5-1", {graine: g, genre: "entraine", total: 40}).forEach(c => assert.ok(!/\/2 = \d+ \+ □\/2$/.test(c.texte), c.texte));
    ["A5-1", "A5-5"].forEach(cle => CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 40}).forEach(c => assert.notEqual(c.donnees.n % 10, 0, c.texte)));
    CORE.genererSerie("F11-3", {graine: g, genre: "entraine", total: 40}).forEach(c => assert.ok(!(c.f11.d === 10 && c.f11.N === 100), c.texte));
  }
  // Les deux divisions de la table de 25 changent.
  const divisions = new Set();
  for (let g = 1; g <= 60; g += 1) CORE.genererTentative("M5-2", {graine: graine(g), base: g}).filter(c => c.forme === "division").forEach(c => divisions.add(c.texte));
  assert.ok(divisions.size >= 5, [...divisions].join(" ; "));
  // Plusieurs quantités pour chaque unité.
  ["F3-1", "F3-2"].forEach(cle => {
    const parUnite = new Map();
    CORE.niveauDe(cle).niveau.composer(CORE.mulberry32(1), 2000, []).forEach(c => {
      const k = `${c.f3.d}|${c.f3.unite}`;
      if (!parUnite.has(k)) parUnite.set(k, new Set());
      parUnite.get(k).add(c.f3.N);
    });
    const seules = [...parUnite].filter(([, s]) => s.size < 2).map(([k]) => k);
    assert.deepEqual(seules, [], cle);
  });
});

test("lot V2b : les numéros de sortes gardés dans les progressions ne bougent pas (une écriture retirée garde le sien, vide)", () => {
  CARTE.ordre.forEach(cle => {
    // (Lot 5e-A : une étoile neuve — M11-3 — n'a pas de numéros d'avant.)
    if (!AVANT[cle]) return;
    // (Lot « faisable de tête » : le « ÷ 2 » de M1-9 garde son numéro, vide.)
    // (Lot « Diviser avec les tables » : de même pour le « ÷ » de M4-1 et M4-2, passé au CE2.)
    const avant = AVANT[cle].filter(x => !(cle === "M1-9" && x === "3|division") && !(["M4-1", "M4-2"].includes(cle) && x === "2|division"));
    const apres = CORE.sortesNumerotees(cle).map(p => `${p.sorte}|${p.forme}`);
    assert.deepEqual(apres.slice(0, avant.length), avant, cle);
  });
  // Une sorte vide retombe sur un calcul de l'étoile.
  [["F1-1", 2], ["F5-2", 4], ["P1-1", 1], ["M10-2", 4], ["A1-6", 1], ["M1-9", 3], ["M4-1", 2], ["M4-2", 2]].forEach(([cle, sorte]) => {
    const c = CORE.genererUn(cle, 31337, {tour: 3, sorte});
    assert.ok(c && c.module === cle.split("-")[0], `${cle} : ${c && c.texte}`);
  });
  // Aucune donnée d'élève ne change : la carte reste en version 18 (19 depuis le lot 5e-A).
  assert.equal(CORE.VERSION_CARTE, 36);
});

test("lot V2b : l'adresse de cache du noyau, des aides et du moteur de progression a monté", () => {
  assert.match(PAGE, /defi_calcul_core\.js\?v=20261230-1/);
  assert.match(PAGE, /defi_calcul_mon_parcours\.js\?v=20261230-1/);
  assert.match(PAGE, /defi_calcul_aides\.js\?v=20261230-1/);
});
