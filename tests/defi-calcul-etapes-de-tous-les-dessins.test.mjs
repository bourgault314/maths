import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";

// Défi calcul, « On te montre » étape par étape (25/12/2026) : le dessin de
// chaque étoile se dévoile avec « Suivant ». Ici, sur beaucoup de tirages : des
// étapes complètes, des phrases sans trou, et des calculs justes.

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const exiger = createRequire(import.meta.url);
const module = nom => exiger(join(racine, "outils/calcul_mental", nom));
const CORE = module("defi_calcul_core.js");
const AIDES = module("defi_calcul_aides.js");
const ANIMATIONS = module("defi_calcul_animations.js");

const GRAINES = 6;
const TOUS = [];
for (const cle of CORE.carte().lignes.flatMap(l => l.cles)) {
  const vus = new Set();
  for (let graine = 1; graine <= GRAINES; graine += 1) {
    for (const cas of CORE.casDApprendre(cle, {graine}) || []) for (const calcul of cas.calculs) {
      if (vus.has(calcul.texte)) continue;
      vus.add(calcul.texte);
      const image = CORE.imageDe(calcul);
      if (!image) continue;
      const etapes = ANIMATIONS.etapesDe(image);
      if (Array.isArray(etapes) && etapes.length > 1) TOUS.push({cle, calcul, image, etapes});
    }
  }
}

const nombre = t => Number(t.replace(/[\s\u00a0\u202f()]/g, "").replace(",", ".").replace("−", "-"));
// « 12 × 3 = 36 » : juste ? (Seulement un calcul entier, sans rien autour.)
const NU = "−?\\d[\\d\\u202f\\u00a0]*(?:,\\d+)?";
const N = `(?:\\(${NU}\\)|${NU})`;
const CALCUL = new RegExp(`(^|[.:;,] |c’est |donc )(${N})((?: [+−×÷] ${N})+) = (${N})(?=[.,;: ]|$)(?! ?[/+−×÷=<>%])`, "gu");
function faux(phrase) {
  const pas = [];
  for (const [tout, , debut, suite, fin] of phrase.matchAll(CALCUL)) {
    const termes = [...suite.matchAll(new RegExp(` ([+−×÷]) (${N})`, "gu"))];
    let [somme, terme] = [0, nombre(debut)];
    termes.forEach(([, op, x]) => {
      if (op === "×") terme *= nombre(x);
      else if (op === "÷") terme /= nombre(x);
      else { somme += terme; terme = op === "+" ? nombre(x) : -nombre(x); }
    });
    if (Math.abs(somme + terme - nombre(fin)) > 1e-9) pas.push(tout);
  }
  return pas;
}

test("presque toutes les étoiles ont un dessin qui avance", () => {
  assert.ok(new Set(TOUS.map(t => t.cle)).size > 250, String(new Set(TOUS.map(t => t.cle)).size));
});

test("deux à huit étapes, un dessin à chacune, rien d'indéfini", () => {
  for (const {cle, calcul, etapes} of TOUS) {
    const nom = `${cle} ${calcul.texte}`;
    assert.ok(etapes.length <= 8, `${nom} : ${etapes.length} étapes`);
    for (const {image, phrase} of etapes) {
      const svg = AIDES.dessinerImage(image);
      assert.match(svg, /<svg/, nom);
      assert.doesNotMatch(svg + phrase, /NaN|undefined|\bnull\b|\[object/, `${nom} : ${phrase}`);
    }
  }
});

test("les phrases : finies par un point, courtes, et leurs calculs sont justes", () => {
  let combien = 0;
  for (const {cle, calcul, etapes} of TOUS) for (const {phrase} of etapes) {
    if (!phrase) continue;
    const nom = `${cle} ${calcul.texte} : ${phrase}`;
    assert.match(phrase, /[.?!…]$/, nom);
    assert.doesNotMatch(phrase, / {2}|\+ −|− −|× −|÷ −/, nom);
    assert.ok(phrase.length <= 120, nom);
    assert.deepEqual(faux(phrase), [], nom);
    combien += [...phrase.matchAll(CALCUL)].length;
  }
  assert.ok(combien > 500, String(combien));
});

test("à la dernière étape d'une pile, rien ne manque du dessin", () => {
  const textes = svg => [...svg.matchAll(/<text[^>]*>(.*?)<\/text>/g)].map(m => m[1].replace(/<[^>]+>/g, "")).sort();
  for (const {cle, calcul, image, etapes} of TOUS) {
    if (image.outil !== "t3-pile" || !etapes.at(-1).tout || image.film || image.masque || etapes.at(-1).image.blocs.length !== image.blocs.length) continue;
    assert.deepEqual(textes(AIDES.dessinerImage(etapes.at(-1).image)), textes(AIDES.dessinerImage(image)), `${cle} ${calcul.texte}`);
  }
});

// Gwenaël, 25/12/2026 : « il met des jetons dedans jusqu'à remplir, et ensuite
// l'étape où il met le chiffre » ; les valeurs s'écrivent sous les jetons.
test("A2-6 : une place à remplir par jeton manquant, les valeurs sous les jetons", () => {
  const calculs = (CORE.casDApprendre("A2-6", {graine: 1}) || []).flatMap(cas => cas.calculs);
  assert.ok(calculs.length > 2);
  calculs.forEach(calcul => {
    const [, c, d, u] = calcul.texte.match(/^(\d)(\d)(\d) /);
    const svg = AIDES.dessinerImage(CORE.aideDe(calcul));
    assert.equal((svg.match(/data-pose=/g) || []).length, 10 - u, calcul.texte);
    assert.match(svg, /data-boite/);
    [`>${c}00<`, ...(d > 0 ? [`>${d}0<`] : [])].forEach(t => assert.ok(svg.includes(t), `${calcul.texte} : ${t}`));
  });
});

// Gwenaël, 25/12/2026 : « un élève qui revient sur l'aide, il n'a plus le on
// fait ensemble » : le lien reste sous tous les calculs de « J'apprends ».
test("« On fait ensemble » reste accessible pendant les calculs", () => {
  const page = readFileSync(join(racine, "outils/calcul_mental/defi_calcul_modules.html"), "utf8");
  assert.match(page, /<button id="ensemble"[^>]*>On fait ensemble<\/button>/);
  assert.match(page, /\$\("ensemble"\)\.addEventListener\("click", revoirEnsemble\)/);
  assert.match(page, /\$\("ensemble"\)\.hidden = !serie\.points/);
});

// Gwenaël, 25/12/2026 : 4³, « la construction du premier niveau, puis des autres ».
test("4³ : la première couche rangée par rangée, puis chaque couche, aussi dans « À retenir »", () => {
  const image = CORE.imageDuCours("X1-3") || CORE.niveauDe("X1-3").niveau.apprends.image;
  const {etapes, fini} = ANIMATIONS.etapesDuCours(image);
  assert.deepEqual(etapes.map(e => e.image.monte || null), [{rangees: 1}, {rangees: 2}, {rangees: 3}, {rangees: 4}, {couches: 2}, {couches: 3}, {couches: 4}, null]);
  assert.equal(fini, image);
  assert.equal(etapes.at(-1).phrase, "16 × 4 = 64.");
});

// Gwenaël, 25/12/2026 : dans 5/12 et 5/9, les barres des douzièmes se
// touchaient, « on n'a pas l'impression que c'est des fractions ».
test("la barre d'une fraction écrite dans une part ne touche pas les bords", () => {
  const nombre = (attributs, nom) => Number((attributs.match(new RegExp(`(?:^| )${nom}="([-\\d.]+)"`)) || [])[1]);
  let vues = 0;
  ["N1-5", "N1-6", "F11-2", "F13-1"].forEach(cle => (CORE.casDApprendre(cle, {graine: 2}) || []).flatMap(cas => cas.calculs).forEach(calcul => {
    const svg = AIDES.dessinerImage(CORE.imageDe(calcul));
    const parts = [...svg.matchAll(/<rect ([^>]*stroke=[^>]*)>/g)].map(m => ["x", "y", "width", "height"].map(nom => nombre(m[1], nom))).filter(r => r[2] > 8 && r[3] > 14);
    [...svg.matchAll(/<line ([^>]*)>/g)].map(m => ["x1", "x2", "y1", "y2"].map(nom => nombre(m[1], nom))).filter(l => l[2] === l[3] && l[1] - l[0] < 45).forEach(([x1, x2, y]) => {
      const part = parts.filter(r => r[0] < (x1 + x2) / 2 && r[0] + r[2] > (x1 + x2) / 2 && r[1] < y - 5 && r[1] + r[3] > y + 5).sort((a, b) => a[2] - b[2])[0];
      if (!part) return;
      vues += 1;
      assert.ok(Math.min(x1 - part[0], part[0] + part[2] - x2) >= 4, `${calcul.texte} : la barre touche le bord de la part`);
    });
  }));
  assert.ok(vues > 100);
});

// (Joué au doigt dans la vraie page : defi-calcul-gestes-jusqu-au-bout-ecrans.cjs.)
test("le tableau qui glisse montre toujours un chiffre et une colonne qui existent", () => {
  let vus = 0;
  for (const cle of CORE.carte().ordre) for (let graine = 1; graine <= GRAINES; graine += 1) for (const cas of CORE.casDApprendre(cle, {graine})) for (const calcul of cas.calculs) {
    const m = CORE.manipulationDe(calcul);
    if (!m || m.outil !== "glisse") continue;
    vus += 1;
    const {de, vers} = AIDES.gesteDuGlisse(m.colonnes, m.decalage);
    assert.ok(m.colonnes[de] !== undefined && m.colonnes[vers] !== undefined, `${cle} ${calcul.texte}`);
    assert.equal(de - vers, m.decalage, `${cle} ${calcul.texte}`);
    // (Un chiffre du nombre, pas une case vide.)
    assert.ok(Math.abs(m.depart) >= 10 ** m.colonnes[de] || m.colonnes[de] === 0, `${cle} ${calcul.texte}`);
  }
  assert.ok(vus > 200, String(vus));
  // 850 ÷ 10 : le 5, des dizaines aux unités.
  assert.deepEqual(AIDES.gesteDuGlisse([5, 4, 3, 2, 1, 0], -1), {de: 4, vers: 5});
});

test("à la dernière étape, toute la réponse s'écrit, le bas de la fraction aussi", () => {
  const page = readFileSync(join(racine, "outils/calcul_mental/defi_calcul_modules.html"), "utf8");
  assert.match(page, /classList\.toggle\("a-venir", i >= vus && !fini\)/);
});

test("le doigt posé sur une bille touche sa case", () => {
  const svg = AIDES.billesSvg({n: 9, d: 3, tout: "9", tours: 3, fini: false, cible: true, prendre: 2, prises: []});
  const cases = svg.slice(svg.indexOf("data-case"));
  assert.equal((cases.match(/<circle/g) || []).length, 9);
  assert.doesNotMatch(cases.replace(/<g pointer-events="none">.*?<\/g>/g, ""), /<circle/);
});

// Safari rend la boîte d'un morceau de texte grande comme le texte entier : la
// barre des racines (« √12 = 2√3 ») rayait toute la ligne.
test("les racines des dessins : placées lettre par lettre, et toutes reconnues", () => {
  const page = readFileSync(join(racine, "outils/calcul_mental/defi_calcul_modules.html"), "utf8");
  const debut = page.indexOf("function barresRacines(svg) {");
  const trace = page.slice(debut, page.indexOf("\n      }\n", debut));
  assert.match(trace, /getStartPositionOfChar\(0\)\.x/);
  assert.doesNotMatch(trace, /getBoundingClientRect/);
  const radicande = new RegExp(page.match(/const RADICANDE = \/(.+)\/gu;/)[1], "gu");
  let vus = 0;
  for (const {cle, image} of TOUS) for (const texte of AIDES.dessinerImage(image).match(/<text[^]*?<\/text>/g) || []) {
    const ecrit = texte.replace(/<[^>]*>/g, "");
    if (!ecrit.includes("√")) continue;
    vus += 1;
    assert.equal((ecrit.match(radicande) || []).length, ecrit.split("√").length - 1, `${cle} ${ecrit}`);
  }
  assert.ok(vus > 100, String(vus));
});

// 26/12/2026 : une trentaine d'étoiles montraient parfois le calcul corrigé
// d'un coup (« 1/3 + □/3 = 1 », « 9𝑥 + 7 − 5𝑥 + 9 »…). Tout calcul tiré a
// maintenant ses étapes, ou une manipulation. (Les questions sans calcul, comme
// « Peut-on calculer… ? » en O6-1 : leur bulle seule.)
test("aucun calcul ne montre son dessin fini d'un coup", () => {
  const fixes = [];
  for (const cle of CORE.carte().lignes.flatMap(l => l.cles)) for (let graine = 1; graine <= 4; graine += 1) {
    for (const calcul of CORE.genererSerie(cle, {graine, genre: "entraine", total: 10, exclure: []})) {
      if (CORE.manipulationDe(calcul)) continue;
      // (Le dessin que « On fait ensemble » montre.)
      const image = (CORE.dessinAEtapesDe(calcul) || {}).corrige || CORE.imageDe(calcul);
      if (!image || ANIMATIONS.etapesDe(image)) continue;
      if (CORE.autresFaconsDe(calcul).some(f => ANIMATIONS.faitUnGeste(CORE.imageDeFacon(calcul, f)))) continue;
      if (cle !== "O6-1") fixes.push(`${cle} ${calcul.texte}`);
    }
  }
  assert.deepEqual([...new Set(fixes)], []);
});

test("les étapes ajoutées le 26/12 : ce qu'on cherche ne se dit qu'à la fin", () => {
  const phrases = image => ANIMATIONS.etapesDe(image).map(e => e.phrase);
  const trouver = (cle, texte) => {
    for (let graine = 1; graine < 200; graine += 1) {
      const calcul = CORE.genererSerie(cle, {graine, genre: "entraine", total: 10, exclure: []}).find(c => texte.test(c.texte));
      if (calcul) return CORE.imageDe(calcul);
    }
    return assert.fail(`${cle} ${texte}`);
  };
  assert.deepEqual(phrases(trouver("F8-2", /^1\/3 \+ □\/3 = 1$/)), ["J’ai 1/3. Je veux 1, c’est 3/3.", "De 1/3 à 3/3, il manque 2/3."]);
  assert.deepEqual(phrases(trouver("D10-2", /^0,01 × □ = 1$/)), ["J’écris 0,01 et 1 dans le tableau.", "Le 1 monte de 2 rangs : × 100."]);
  assert.deepEqual(phrases(trouver("X1-3", /^27 = □³$/)), ["Un cube de 27 petits cubes. Combien sur un côté ?", "3 × 3 × 3 = 27 : il y en a 3 sur un côté."]);
  const [entier, , hausse] = phrases(trouver("P4-1", /^× 1,\d+\s: hausse/));
  assert.equal(entier, "La barre entière, c’est 100 % : × 1.");
  assert.match(hausse, /^De 100 % à 1\d\d % : une hausse de \d+ %\.$/);
});

// (Relecture de Codex, 26/12/2026 : ce que les dernières phrases doivent dire,
// avec les nombres du calcul.)
test("la dernière phrase dit le nombre cherché, sans phrase fausse avant", () => {
  const dites = (cle, garder) => TOUS.filter(t => t.cle === cle && garder.test(t.calcul.texte)).map(t => ({calcul: t.calcul, tout: t.etapes.map(e => e.phrase).join(" ").replace(/[\u00a0\u202f]/g, " ")}));
  const chaque = (cle, garder, juger) => {
    const liste = dites(cle, garder);
    assert.ok(liste.length > 0, cle);
    liste.forEach(({calcul, tout}) => juger(calcul, tout, `${cle} ${calcul.texte} : ${tout}`));
  };
  chaque("E1-3", /^(\d*). \+ .* \+ /u, (c, tout, nom) => {
    const [, a, x, p, b, q] = /^(\d+)(\D+?) \+ (\d+) = (\d*)\D+? \+ (\d+)/u.exec(c.texte) || [];
    if (!a) return;
    assert.ok(tout.includes(`Il reste ${a - (b || 1) > 1 ? a - (b || 1) : ""}${x} + ${p} = ${q}.`), nom);
  });
  chaque("M10-2", /^\d+ × \d+ = □$/, (c, tout, nom) => { const m = /(\d[\d ]*), c’est ([\d ]+(?: × [\d ]+)+)\./.exec(tout); assert.equal(m[2].split(" × ").reduce((n, x) => n * nombre(x), 1), nombre(m[1]), nom); });
  chaque("F13-1", /^l’inverse de/, (c, tout, nom) => assert.ok(tout.includes(`l’inverse de ${/de ([\d,/]+)/.exec(c.texte)[1]}, c’est `), nom));
  chaque("M3-3", /□ =/, (c, tout, nom) => assert.ok(tout.endsWith(`donc ${c.texte.replace("□", c.reponse).replace(/[\u00a0\u202f]/g, " ")}.`), nom));
  chaque("D10-2", /1\/□$/, (c, tout, nom) => assert.match(tout.replace(/(?<=\d) (?=\d{3})/g, ""), new RegExp(`le nombre cherché est ${c.reponse}\\.$`), nom));
  chaque("F5-2", /^\d+\/\d+ = □ \+/, (c, tout, nom) => assert.match(tout, new RegExp(`, c’est ${c.attendus ? c.attendus[0] : c.reponse[0]}\\. `), nom));
  chaque("F15-1", /\(/, (c, tout, nom) => { if (/D’abord/.test(tout)) assert.match(tout, /D’abord (l’addition|la soustraction) entre parenthèses/, nom); });
});
