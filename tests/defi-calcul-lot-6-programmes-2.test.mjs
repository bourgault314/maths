// Défi calcul, lot 6 « programmes 2 » (19/11/2026) : tout ce que la
// relecture de Codex a trouvé dans le contrôle des 125 compétences
// (defi-calcul-CODEX-RAPPORT-programmes.md), avec les choix de Gwenaël —
// deux niveaux neufs (F9-1 « Dénominateurs multiples : dans l'unité », CE2 ;
// F6-2 « Fractions égales : jusqu'à 20 », CM1), les × 0 dans les tables, et
// pour A3-3 trois sortes (« sans changer de millier », « + » et « − » en
// passant le millier).
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {seul} = require("./morceaux.cjs").morceaux(2); // (un fichier long : en CI, il se partage entre 2 lancements)
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[  ]/g, " ");
const tous = (cle, n = 120) => {
  const vus = new Map();
  // (Lot C1 : le vivier, c'est la série rangée et sa réserve.)
  for (let g = 1; g <= n; g += 1) ["valide", "entraine"].forEach(genre => { const s = CORE.genererSerie(cle, {graine: g * 37 + 11, genre, ...(genre === "entraine" ? {total: 60} : {})}); [...s, ...(s.reserve || [])].forEach(c => vus.set(c.cle, c)); });
  return [...vus.values()];
};
const textes = cle => new Set(tous(cle).map(c => espaces(c.texte)));
const fractions = texte => [...espaces(texte).matchAll(/(\d+)\/(\d+)/g)].map(m => [Number(m[1]), Number(m[2])]);

test("la carte : 169 compétences en six étages depuis le lot V2 (20, 26, 23, 34, 43, 23 ; 151 avant) ; F9 et F6 ont un niveau de plus, posé à sa place", () => {
  const carte = CORE.carte();
  const construits = P.parcoursConstruit(carte);
  assert.equal(construits.length, 364) /* (lot « Décimaux : un peu de tout » : D14-3) */; // (lot « la première », C : sept de plus) // (lot CP « Jusqu'à 20 » : A1-9) // (lot « compléter le cycle 4 » : trois de plus) // (lot 4e-B1 : huit de plus) // (lot 4e-A2 : sept de plus) // (lot 4e-A1 : cinq de plus) // (lot 5e-C1 : cinq de plus ; lot 5e-B1 : huit de plus ; lot 5e-B2 : cinq de plus ; lot 5e-A2 : six relatifs) // (lot 5e-C2b : trois de plus) // (lot 3e-A : sept de plus) // (lot 3e-B : treize de plus) // (lot « ajouts de la 3e » : quatre de plus) // (lot « les manques du collège » : dix de plus) // (lot « la première » : neuf de plus)
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(p => construits.filter(c => P.palierDe(carte, c.module, c.niveau) === p).length), [21, 32, 32, 44, 49, 35] /* (lot « Décimaux : un peu de tout » : D14-3 en 6e) */  /* (lot « les manques du collège » : N2-1 au CM2 ; N1-1, N2-2, P7-1, F11-4, M15-1 en 6e) */ /* (lot CP « Jusqu’à 20 » : A1-9) */);
  // (Lot K1b : les étages ont changé de numéro — 3 le CE2, 4 le CM1, 5 le CM2.)
  assert.deepEqual(CORE.moduleDe("F9").niveaux.map(n => [n.palier, espaces(n.nom)]), [[3, "Fractions + et − : dénominateur multiple de l’autre"], [4, "Fractions + et − : multiples jusqu’à 20"], [5, "Fractions + et − : multiples, plus difficiles"]]);
  assert.deepEqual(CORE.moduleDe("F6").niveaux.map(n => [n.palier, espaces(n.nom)]), [[3, "Fractions égales : multiplier"], [4, "Fractions égales : dénominateurs jusqu’à 20"], [5, "Fractions égales : diviser"], [5, "Fractions égales : le dénominateur"]]);
  assert.deepEqual([P.NIVEAUX.F6, P.NIVEAUX.F9], [4, 3]);
  const o = [...CORE.ORDRE];
  assert.ok(o.indexOf("F6-1") < o.indexOf("F9-1") && o.indexOf("F9-1") < o.indexOf("F9-2"), "F9-1 après F6-1 (les fractions égales des bases)");
  assert.ok(o.indexOf("F6-2") < o.indexOf("F9-2"), "F6-2 avant F9-2");
  assert.ok(o.indexOf("D8-3") < o.indexOf("D9-1"), "D9-1 après D8-3 : 1,47 × 5 = 14,7 ÷ 2");
});

test("F9-1 (CE2) : les 156 écritures dans l'unité (et 22 depuis le correctif), aux dénominateurs jusqu'à 12 ; F9-2 garde le reste", seul(2, () => {
  const f91 = tous("F9-1", 300);
  const t91 = new Set(f91.map(c => espaces(c.texte)));
  assert.equal(t91.size, 178, "156 + 22 (correctif : résultat 1, demis et quarts)");
  f91.forEach(c => {
    const fr = fractions(c.texte);
    assert.ok(fr.every(([n, d]) => d <= 12 && n <= d), espaces(c.texte));
    const den = Number(/□\/(\d+)/.exec(espaces(c.texte))[1]);
    assert.ok(c.reponse <= den, `${espaces(c.texte)} : au plus 1`);
  });
  assert.deepEqual(CORE.sortesDe("F9-1").map(s => s.nom), ["addition", "soustraction"]);
  ["1/3 + 1/6 = □/6", "5/6 − 1/12 = □/12", "2/5 + 3/10 = □/10"].forEach(t => assert.ok(t91.has(t) || CORE.niveauDe("F9-1").niveau.imposes.some(c => espaces(c.texte) === t) || espaces(CORE.niveauDe("F9-1").niveau.apprends.calculs.montre.texte) === t, t));
  const t92 = textes("F9-2");
  assert.deepEqual([...t91].filter(t => t92.has(t)), [], "aucun calcul commun");
  tous("F9-2").forEach(c => {
    const fr = fractions(c.texte);
    const den = Number(/□\/(\d+)/.exec(espaces(c.texte))[1]);
    assert.ok(fr.some(([n, d]) => n > d || d > 12) || c.reponse > den, `${espaces(c.texte)} : au-delà de 1 ou au-delà de 12 parts`);
  });
  // Dessiné avec la barre partagée et les bandes, comme les fractions du CE2.
  const a = CORE.niveauDe("F9-1").niveau.apprends;
  assert.equal(a.manipule.outil, "bandes");
  f91.slice(0, 60).forEach(c => assert.equal(CORE.aideDe(c).outil, "barre-droite", espaces(c.texte)));
  // La leçon du CM1 ne garde pas un calcul du CE2 (1/5 + 7/10 = 9/10).
  assert.equal(espaces(CORE.niveauDe("F9-2").niveau.apprends.calculs.ecris.texte), "3/5 + 7/10 = □/10");
}));

test("F6-2 (CM1) : multiplier une fraction plus grande que 1 jusqu'à 20, ou jusqu'à un dénominateur de 13 à 20 ; diviser et chercher le dénominateur jusqu'à 20 (correctif) ; le CM2 garde au-delà de 20", () => {
  const multiplie = c => ["multiplier", "multiplier-gauche"].includes(c.forme);
  const auCM1 = c => (multiplie(c)
    ? (c.donnees.a > c.donnees.d ? c.donnees.k * c.donnees.d <= 20 : c.donnees.k * c.donnees.d >= 13 && c.donnees.k * c.donnees.d <= 20)
    : c.donnees.k * c.donnees.d <= 20);
  tous("F6-2").forEach(c => assert.ok(auCM1(c), espaces(c.texte)));
  ["F6-3", "F6-4"].forEach(cle => tous(cle).forEach(c => assert.ok(!auCM1(c), `${cle} : ${espaces(c.texte)}`)));
  const t62 = textes("F6-2");
  ["5/2 = □/6", "2/7 = □/14"].forEach(t => assert.ok(t62.has(t), t));
  assert.ok(tous("F6-2").some(c => c.donnees.a > c.donnees.d && c.donnees.k * c.donnees.d <= 12), "même avec de petits dénominateurs (5/2 = □/6)");
  assert.ok(tous("F6-2").some(c => c.donnees.a < c.donnees.d), "même plus petite que 1 (2/7 = □/14)");
  assert.deepEqual(CORE.sortesDe("F6-2").map(s => s.nom), ["multiplier", "diviser", "le dénominateur"]);
  const cles = ["F6-1", "F6-2", "F6-3", "F6-4"];
  cles.forEach((a, i) => cles.slice(i + 1).forEach(b => {
    const ta = textes(a); const tb = textes(b);
    assert.deepEqual([...ta].filter(t => tb.has(t)), [], `${a} et ${b}`);
  }));
  assert.equal(espaces(CORE.niveauDe("F6-2").niveau.apprends.calculs.montre.texte), "4/3 = □/6");
  assert.equal(espaces(CORE.niveauDe("F6-3").niveau.apprends.ecris.consigne), "10/25 = (10 ÷ 5)/(25 ÷ 5)");
});

// (Lot V2 « les étoiles coupées » : les produits des tables, × 0 compris,
// sont dans les bases — « Table de 2 », M4-3 ; « Tables de 2 à 5 dans tous
// les sens » n'a plus que les trous et les divisions, sans × 0.)
test("× 0 dans les tables (Table de 2, M4-3 depuis le lot V2) : 7 × 0, 0 × 7 ; jamais un trou × 0 ; pas d'aide, la bande en correction ; l'erreur « recopié »", () => {
  const zeros = tous("M4-3", 300).filter(c => c.donnees.p === 0);
  const t = new Set(zeros.map(c => espaces(c.texte)));
  ["7 × 0 = □", "0 × 7 = □", "10 × 0 = □", "0 × 1 = □"].forEach(x => assert.ok(t.has(x), x));
  ["M4-1", "M4-2"].forEach(cle => tous(cle, 100).forEach(c => assert.notEqual(c.donnees.p, 0, `${cle} : ${espaces(c.texte)}`)));
  zeros.forEach(c => {
    assert.equal(c.reponse, 0);
    assert.doesNotMatch(espaces(c.texte), /^0 × □/);
    // (Lot « bande à trous », choix de Gwenaël du 09/12 : l'aide est la bande
    // de 0, ou la case 0 × n, à trouver — testé à son lot.)
    assert.ok(CORE.aideDe(c).trous, espaces(c.texte));
    assert.equal(CORE.imageDe(c).outil, "bande");
  });
  assert.equal(CORE.nouveauteDe(zeros[0], "M4-3"), null, "pas d'annonce");
  const sept = zeros.find(c => espaces(c.texte) === "7 × 0 = □");
  const d = CORE.diagnostiquer(sept, 7);
  assert.equal(d.c, 4);
  assert.doesNotMatch(espaces(d.texte), /0/, "la phrase n'écrit pas la réponse");
  assert.equal(espaces(CORE.diagnostiquer(zeros.find(c => espaces(c.texte) === "0 × 7 = □"), 7).texte), "7 : tu as recopié 7. Ici, on ne prend 7 aucune fois.");
  assert.equal(CORE.moduleDe("M5").erreurs.length, 3, "M5 n'a pas de × 0");
  assert.equal(CORE.tableARevoir([{juste: false, calcul: sept}, {juste: false, calcul: sept}]), 7, "Défi tables : la table de 7, jamais une table de 0");
  // (Lot V2 : la carte des tables était dans Défi tables ; lot « J'apprends des tables » : ici, avec × 0.)
  assert.ok(CORE.carteParCoeur("M4-3").blocs.some(b => (b.liste || []).includes("7 × 0 = 0 × 7 = 0")));
});

test("× 9, × 19, × 98, × 99 : tout le programme dans « Distributivité : décomposer » ; « retrancher » prend d'autres facteurs", () => {
  const m82 = textes("M8-2");
  [98, 99].forEach(x => [3, 6, 7, 9].forEach(y => [`${x} × ${y} = □`, `${y} × ${x} = □`].forEach(t => assert.ok(m82.has(t), t))));
  const m83 = textes("M8-3");
  // Lot « faisable de tête », 23/12 : × 98 et × 99 seulement avec 11 ; plus de 31 × 99.)
  [11, 12, 21, 31].forEach(b => (b === 11 ? [19, 98, 99] : [19]).forEach(a => {
    // (Lot V2b, point 5 : l'égalité à trou porte la case sur un produit.)
    [`${a} × ${b} = □`, `${b} × ${a} = □`, `${b} × ${a} = □ + ${(b % 10) * a}`].forEach(t => assert.ok(m83.has(t), t));
  }));
  const produit = t => { const m = /^(\d+) × (\d+) = □$/.exec(t); return m ? [Number(m[1]), Number(m[2])].sort((x, y) => x - y).join("×") : null; };
  const m8 = new Set(["M8-1", "M8-2", "M8-3"].flatMap(cle => [...textes(cle)].map(produit)).filter(Boolean));
  // (Lot « faisable de tête », 23/12 : × 9 de 21 à 89 se fait des deux façons — au CE2 en décomposant, en 6e en retirant.)
  ["M9-1", "M9-2"].forEach(cle => tous(cle).filter(c => c.donnees.m !== 9).forEach(c => assert.ok(!m8.has(produit(espaces(c.texte))), `${espaces(c.texte)} : aussi dans M8`)));
  assert.equal(CORE.moduleDe("M9").exemple, "34 × 9");
  assert.equal(espaces(CORE.niveauDe("M9-2").niveau.apprends.calculs.montre.texte), "15 × 99 = □");
});

test("÷ 4, ÷ 8 : jusqu'à 999 ; les quotients ronds hors des tables ; ÷ 8 compte trois moitiés", () => {
  const m13 = new Set([...textes("M13-1", 200), ...textes("M13-2", 200)]);
  ["992 ÷ 4 = □", "996 ÷ 4 = □", "4 × □ = 992", "4 × □ = 996", "440 ÷ 4 = □", "880 ÷ 8 = □", "992 ÷ 8 = □"].forEach(t => assert.ok(m13.has(t), t));
  // (Lot « faisable de tête », 23/12 : ÷ 8 reste sous 1 000.)
  tous("M13-2").forEach(c => assert.ok(c.donnees.n < 1000, espaces(c.texte)));
  const m12 = new Set(["M12-1", "M12-2", "M12-3"].flatMap(cle => [...textes(cle)]));
  assert.ok(m12.has("120 ÷ 4 = □") || CORE.niveauDe("M12-1").niveau.imposes.length, "M12-1 garde 120 ÷ 4");
  ["440 ÷ 4 = □", "880 ÷ 8 = □"].forEach(t => assert.ok(!m12.has(t), t));
  const c = tous("M13-2").find(x => espaces(x.texte) === "96 ÷ 8 = □");
  assert.equal(espaces(CORE.diagnostiquer(c, 768).texte), "768, c’est 96 × 8. Ici, on coupe 96 en deux, puis encore en deux, puis encore en deux.");
  const q = tous("M13-1").find(x => espaces(x.texte) === "140 ÷ 4 = □") || CORE.niveauDe("M13-1").niveau.apprends.calculs.montre;
  assert.equal(espaces(CORE.diagnostiquer(q, 560).texte), "560, c’est 140 × 4. Ici, on coupe 140 en deux, puis encore en deux.");
});

test("Quotient et reste : un reste égal au diviseur, c'est encore un paquet", () => {
  // (Lot « décomposition en deux cases », 02/12 : « 17 = □ × 5 + □ », le
  // quotient et le reste ; un reste de 5, c'est encore un paquet.)
  const d = tous("M11-1").find(x => espaces(x.texte) === "17 = □ × 5 + □");
  assert.equal(espaces(CORE.diagnostiquer(d, [2, 7]).texte), "7 : c’est plus que 5, on peut encore faire un paquet. Le reste est toujours plus petit que 5.");
  assert.equal(espaces(CORE.diagnostiquer(d, [2, 5]).texte), "5, c’est encore un paquet de 5. Le reste est toujours plus petit que 5.");
});

test("× 10 et ÷ 10 des décimaux : au CM1 le résultat sous 1, au CM2 les millièmes", seul(1, () => {
  const d31 = textes("D3-1", 200);
  for (let k = 1; k <= 9; k += 1) [`${k} ÷ 10 = □`, `0,${k} ÷ 10 = □`].forEach(t => assert.ok(d31.has(t), t));
  assert.ok([...d31].some(t => /^\d,\d ÷ 10 = □$/.test(t) && !t.startsWith("0")), "4,5 ÷ 10");
  tous("D3-1").forEach(c => assert.ok(CORE.decimalesDe(c.reponse) <= 2, espaces(c.texte)));
  assert.deepEqual(CORE.sortesDe("D3-1").map(s => s.nom), ["un entier", "un décimal", "plus petit que 1"]);
  const d33 = textes("D3-3");
  for (let k = 1; k <= 9; k += 1) [`${k} ÷ 10 = □`, `0,${k} ÷ 10 = □`].forEach(t => assert.ok(!d33.has(t), t));
  assert.equal(espaces(CORE.niveauDe("D3-3").niveau.apprends.calculs.montre.texte), "0,45 ÷ 10 = □");
  const d32 = tous("D3-2").filter(c => c.donnees.p === 10);
  assert.ok(d32.length && d32.every(c => c.reponse >= 1 && CORE.decimalesDe(c.reponse) === 3), "10,68 ÷ 10 = 1,068");
  const d22 = tous("D2-2").filter(c => c.donnees.p === 10);
  assert.ok(d22.length && d22.every(c => CORE.decimalesDe(c.donnees.n) === 3), "79,461 × 10");
  assert.deepEqual(["D2-2", "D3-2"].map(cle => espaces(CORE.nomCompetence(...cle.split("-")))), ["Décimal × 10, × 100, × 1 000", "Décimal ÷ 10, ÷ 100, ÷ 1 000"]);
}));

test("additions et soustractions de décimaux : sans ou avec échange entre unités et dixièmes", seul(2, () => {
  const d61 = tous("D6-1", 200);
  const entier = d61.filter(c => Number.isInteger(c.donnees.a) || Number.isInteger(c.donnees.b));
  assert.ok(entier.some(c => Number.isInteger(c.donnees.a)) && entier.some(c => Number.isInteger(c.donnees.b)), "2,3 + 4 et 4 + 2,3");
  assert.ok(entier.some(c => c.reponse > 10), "en passant 10");
  entier.forEach(c => {
    // (Lot « les aides dans l'ordre », 25/12/2026 : 9 + 4,4 passe la dizaine,
    // le calcul en ligne au lieu du tableau, et les jetons avant.)
    const passe = c.reponse >= 10;
    assert.equal(CORE.aideDe(c).outil, passe ? "decimaux-en-ligne" : "numeration", c.texte);
    const jetons = CORE.manipulationDe(c);
    assert.equal(jetons && jetons.outil, "jetons", c.texte);
  });
  const deuxTrois = entier.find(c => espaces(c.texte) === "2,3 + 4 = □");
  assert.equal(espaces(CORE.diagnostiquer(deuxTrois, 2.7).texte), "2,7 : 4, ce sont des unités. Les unités avec les unités.");
  assert.ok(textes("D6-2").has("1,8 + 0,2 = □"), "les dixièmes qui complètent l'unité : un échange");
  assert.ok(textes("D7-1", 200).has("6,2 − 2,2 = □") || tous("D7-1").some(c => c.donnees.xa === c.donnees.xb), "les dixièmes égaux");
  assert.deepEqual(["D6-1", "D6-2", "D7-1", "D7-2"].map(cle => espaces(CORE.niveauDe(cle).niveau.titre)),
    ["sans échange entre unités et dixièmes", "un échange entre unités et dixièmes (un chiffre après la virgule)", "sans échange entre unités et dixièmes", "un échange entre unités et dixièmes"]);
  assert.ok(CORE.niveauDe("D7-3").niveau.imposes.some(c => espaces(c.texte) === "5,02 − 0,3 = □"), "le repère du lot 7");
}));

test("décimal × 5, × 50 ; doubles et moitiés de petits décimaux", () => {
  const t5 = textes("D9-1", 300);
  ["1,47 × 5 = □", "0,7 × 5 = □"].forEach(t => assert.ok(t5.has(t), t));
  assert.ok(textes("D9-2", 300).has("0,48 × 50 = □"));
  const d82 = textes("D8-2", 200);
  assert.ok(d82.has("double de 0,7 = □") || d82.has("2 × 0,7 = □"), "le double de 0,7");
  const double = tous("D8-2").find(c => c.donnees.n < 1 && !["moitie", "division"].includes(c.forme));
  // (Lot C4d : compté en dixièmes — 0,7 = 7 dixièmes, le tableau.)
  assert.match(espaces(CORE.diagnostiquer ? CORE.imageDe(double).outil : ""), /tableau-rang/);
});

test("Remonter un calcul : l'égalité dans les deux sens, aux deux niveaux", () => {
  ["C4-1", "C4-2"].forEach(cle => {
    const l = tous(cle);
    assert.ok(l.some(c => /^\d/.test(espaces(c.texte)) && / = [\d,]+$/.test(espaces(c.texte)) === false), `${cle} : le nombre connu à gauche`);
    assert.ok(l.some(c => / = [\d,]+$/.test(espaces(c.texte))), `${cle} : le nombre connu à droite`);
  });
  assert.ok(textes("C4-2").has("11 = 8 + (2 × □)"));
  assert.ok(textes("C4-1").has("10 + (□ ÷ 5) = 18"));
});

test("les nombres à 4 et 5 chiffres : 1 462 + 300 au CM1, 47 530 + 6 000 au CM2", () => {
  assert.deepEqual(CORE.sortesDe("A3-3").map(s => espaces(s.nom)), ["sans changer de millier", "+ en passant le millier", "− en passant le millier"]);
  assert.equal(espaces(CORE.nomCompetence("A3", 3)), "Jusqu’à 10 000 : ajouter, soustraire 90, 500…");
  const a33 = tous("A3-3");
  const garde = a33.filter(c => Math.floor(c.donnees.n / 1000) === Math.floor(c.reponse / 1000));
  [[1, 100], [-1, 100], [1, 10], [-1, 10]].forEach(([s, u]) => assert.ok(garde.some(c => Math.sign(c.donnees.d) === s && (u === 100) === (Math.abs(c.donnees.d) >= 100)), `${s} ${u}`));
  assert.ok(CORE.niveauDe("A3-3").niveau.imposes.some(c => espaces(c.texte) === "1 462 + 300 = □"));
  assert.ok(CORE.niveauDe("A3-4").niveau.imposes.some(c => espaces(c.texte) === "47 530 + 6 000 = □" && CORE.sorteDe(c) === 3), "le repère de Codex, avec sa retenue");
  const a34 = tous("A3-4");
  assert.equal(CORE.sortesDe("A3-4").length, 4);
  const retenue = a34.filter(c => CORE.sorteDe(c) === 3);
  assert.ok(retenue.some(c => c.reponse < 100000) && retenue.some(c => c.reponse >= 100000), "la retenue se propage ou non");
  retenue.forEach(c => assert.ok(c.donnees.d > 0 && c.donnees.d % 1000 === 0 && Math.floor(c.donnees.n / 10000) !== Math.floor(c.reponse / 10000), espaces(c.texte)));
});

test("les cinq exemples guidés, sous « À retenir » ; le niveau « ajouter 9 » ne tire plus 60 + 9 (lot V2b)", () => {
  const autre = cle => { const a = CORE.niveauDe(cle).niveau.apprends.autre; return espaces(`${a.phrase} ${a.calcul}`); };
  // (Lot K1b : « depuis une dizaine entière » est toute la leçon d'A11-2, au CP ; l'exemple
  // guidé est dans sa moitié du CE1, A11-4, à 3 chiffres. « Ajouter 9 » : A5-1 au CP garde le
  // sien (40 + 9 depuis la passe 3), A5-5 au CE1 a le même à 3 chiffres.)
  assert.equal(CORE.niveauDe("A11-2").niveau.apprends.autre, undefined);
  assert.match(espaces(CORE.niveauDe("A11-2").niveau.apprends.bilan), /je casse une dizaine en 10 unités : 40 − 3 = 30 \+ 10 − 3 = 37\.$/);
  assert.match(autre("A11-4"), /730 − 4 = 720 \+ 10 − 4 = 726/);
  // (Lot K1b, choix de Gwenaël le 26/11 : plus de 69 sur l'exemple mis en avant.)
  assert.match(autre("A5-1"), /40 \+ 9 = 49 ; 41 \+ 9 = 50/);
  assert.doesNotMatch(autre("A5-1"), /69/);
  assert.match(autre("A5-5"), /240 \+ 9 = 249 ; 241 \+ 9 = 250/);
  assert.match(autre("C3-2"), /121 − 24 = 118 − 21/);
  assert.match(autre("F5-2"), /2 < 8\/3 < 3/);
  assert.match(autre("M10-1"), /24 × 5 = 12 × 2 × 5 = 12 × 10 = 120/);
  // (Lot V2b, audit de Codex du 30/11 : les calculs ne partent plus d'une
  // dizaine ronde — le 9 s'y pose sans la méthode ; la leçon garde 40 + 9.)
  assert.ok(!tous("A5-1").some(c => c.donnees.n % 10 === 0), "plus de 60 + 9");
  assert.ok(!tous("A5-5").some(c => c.donnees.n % 10 === 0), "plus de 260 + 9");
});

test("la page : adresses de cache, copies du moteur pour la page prof", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /defi_calcul_core\.js\?v=20261226-7/);
  assert.match(page, /defi_calcul_mon_parcours\.js\?v=20261226-7/);
  assert.ok(lire("../_serveur/public/prof/defi_calcul_core.js") === lire("../outils/calcul_mental/defi_calcul_core.js"), "la copie du noyau, octet pour octet");
  assert.ok(lire("../_serveur/public/prof/defi_calcul_mon_parcours.js") === lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"), "la copie du moteur, octet pour octet");
});
