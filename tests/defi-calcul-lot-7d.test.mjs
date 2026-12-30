// Défi calcul, lot 7d « Les derniers modules » (18/11/2026) : M11 « Quotient
// et reste », A9 « Regrouper pour calculer », C4 « Remonter un calcul », M9
// « Distributivité : retrancher » — 8 compétences ; les 125 sont construites.
// Choix de Gwenaël du 18/11 (questions à choix, planches du lot) : la barre
// en parts et le reste (M11), les flèches à l'envers (C4), le rectangle dont
// on retire une bande (M9), le dessin seul (A9). Décisions du lot : M11 au
// CM1 (les deux niveaux) ; un produit par 9, 19, 98 ou 99 n'est jamais dans
// « Distributivité : décomposer ».
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");

const espaces = t => String(t).replace(/[\u202f\u00a0]/g, " ");
const NIVEAUX = ["M11-1", "M11-2", "A9-1", "A9-2", "C4-1", "C4-2", "M9-1", "M9-2"];
const TOUS = new Map();
function tous(cle) {
  if (TOUS.has(cle)) return TOUS.get(cle);
  const vus = new Map();
  const {niveau} = CORE.niveauDe(cle);
  for (let graine = 1; graine <= 150; graine += 1) niveau.composer(CORE.mulberry32(graine * 7919 + 3), 80, []).forEach(c => vus.set(c.cle, c));
  niveau.imposes.forEach(c => vus.set(c.cle, c));
  const liste = [...vus.values()];
  TOUS.set(cle, liste);
  return liste;
}
const textesSvg = svg => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => espaces(m[1]));
const ariaDe = svg => espaces((svg.match(/aria-label="([^"]*)"/) || [, ""])[1]);
const ecrite = n => espaces(CORE.formaterNombre(n));
// Le calcul d'un texte, la case remplacée par la réponse : les deux côtés égaux.
function verifie(calcul) {
  // (Lot « décomposition en deux cases » : « 31 = □ × 4 + □ », chaque case remplie à son tour.)
  const remplie = CORE.enPlusieursCases(calcul) ? calcul.attendus.reduce((x, v) => x.replace("□", `(${v})`), espaces(calcul.texte)) : espaces(calcul.texte).replace("□", `(${calcul.reponse})`);
  const t = remplie.replace(/ (\d{3})/g, "$1").replace(/(\d),(\d)/g, "$1.$2").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  const [g, d] = t.split("=");
  return Math.abs(Function(`return ${g}`)() - Function(`return ${d}`)()) < 1e-9;
}

test("lot 7d : 8 compétences construites ; les 125 de la carte le sont ; M11 au CM1", () => {
  // (Lot K1b : six étages — le CM1 est l'étage 4, le CM2 le 5, « vers la 6e » le 6.)
  const paliers = {"M11-1": 4, "M11-2": 4, "A9-1": 5, "A9-2": 6, "C4-1": 5, "C4-2": 5, "M9-1": 6, "M9-2": 6};
  NIVEAUX.forEach(cle => {
    const t = CORE.niveauDe(cle);
    assert.ok(t && t.module.construit && t.niveau.apprends, cle);
    assert.equal(t.niveau.palier, paliers[cle], cle);
    assert.equal(t.niveau.type, "P", cle);
  });
  const carte = CORE.carte();
  // (Lot 6 « programmes 2 » : 127 — F9-1 aux bases, F6-2 au CM1.)
  assert.equal(carte.modules.filter(m => m.construit && m.niveaux).reduce((s, m) => s + m.niveaux, 0), 368); // (lot « la première », C : sept de plus) // (lot « la première », B : huit de plus) // (lot « la première » : neuf de plus) // (lot « la seconde complète » : sept de plus) // (lot « les manques du collège » : dix de plus) // (lot « la seconde » : seize de plus) // (lot 3e-B : P5 construit, une place) // (lot 3e-A : X5, X6, M14 construits, cinq places) // (lot CP « Jusqu'à 20 » : A1-9 ; L2 deux places, F15 et C2 une de plus, réservées) // (lot 4e-B1 : X2, X3, X4, X7 construits, neuf places dont une réservée) // (lot 4e-A2 : F7, F12, F13, F15 construits, neuf places dont deux réservées) // (lot 4e-A1 : R5 et R6 construits, cinq places) // (lot 5e-C1 : L1 construit, quatre places) // (lot 5e-B2 : D13 et D15 construits, trois places) // (lot 5e-B1 : huit de plus, et C5-2 réservé ; lot 5e-A2 : six relatifs) // (lot V2 : 169 construits et les mêmes 12 réservés) // (lot « la 6e complète » : 151 construits et les 12 niveaux encore réservés des modules ouverts — D10 1, D11 2, D12 1, D14 2, F10 2, P1 2, P2 2) // (lot K1b : neuf de plus, 132 avant) // (lot 5e-C2b : L2 construit, huit places) // (lot « ajouts de la 3e » : quatre de plus)
  assert.equal(P.parcoursConstruit(carte).length, 364) /* (lot « Décimaux : un peu de tout » : D14-3) */; // (lot « la première », C : sept de plus) // (lot CP « Jusqu’à 20 » : A1-9) // (lot « compléter le cycle 4 » : trois de plus) // (lot 4e-B1 : huit de plus) // (lot 4e-A2 : sept de plus) // (lot 4e-A1 : cinq de plus) // (lot 5e-C1 : cinq de plus ; lot 5e-B2 : cinq de plus) // (lot V2 ; lot 5e-A2 : six relatifs) // (lot 5e-C2b : trois de plus) // (lot 3e-A : sept de plus) // (lot 3e-B : treize de plus) // (lot « ajouts de la 3e » : quatre de plus) // (lot « les manques du collège » : dix de plus) // (lot « la première » : neuf de plus)
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(p => P.parcoursConstruit(carte).filter(c => P.palierDe(carte, c.module, c.niveau) === p).length), [21, 32, 32, 44, 49, 35] /* (lot « Décimaux : un peu de tout » : D14-3 en 6e) */  /* (lot « les manques du collège ») */ /* (lot CP « Jusqu’à 20 » : A1-9) */ /* (lot V2 ; [14, 20, 19, 33, 43, 22] avant) */);
  // M11 : juste avant « Diviser en décomposant » (un module et son voisin se suivent).
  const o = [...CORE.ORDRE];
  assert.ok(o.indexOf("M11-1") < o.indexOf("M12-1") && o.indexOf("M12-1") < o.indexOf("M11-2") && o.indexOf("M11-2") < o.indexOf("F9-2"));
});

const SORTES_7D = {
  // (Lot « décomposition » : tout s'écrit en entier ; « le quotient » n'a plus de calcul — son numéro reste dans les progressions.)
  "M11-1": ["avec un reste", "le reste nul"], "M11-2": ["avec un reste", "le reste nul"],
  "A9-1": ["trois nombres", "quatre nombres"], "A9-2": ["trois nombres", "quatre nombres"],
  "C4-1": ["× puis −", "× puis +", "+ puis ×", "÷ puis +"], "C4-2": ["× puis +", "× puis −", "+ puis ×"],
  "M9-1": ["× 9", "× 19"], "M9-2": ["× 99", "× 98"]
};
test("lot 7d : chaque calcul est juste, chaque sorte est tirée, 2 à 4 sortes", () => {
  NIVEAUX.forEach(cle => {
    const liste = tous(cle);
    liste.forEach(c => assert.ok(verifie(c), `${cle} : ${c.texte} = ${c.reponse}`));
    const sortes = CORE.sortesDe(cle);
    assert.ok(sortes.length >= 2 && sortes.length <= 4, cle);
    assert.deepEqual(sortes.map(s => s.nom), SORTES_7D[cle], `${cle} : ses sortes`);
    // Tirées par le niveau lui-même, sans compter ses imposés.
    const tires = CORE.niveauDe(cle).niveau.composer(CORE.mulberry32(17), 80, []);
    sortes.forEach(s => assert.ok(tires.some(c => CORE.sorteDe(c) === s.n), `${cle} : la sorte « ${s.nom} » est tirée`));
    // Les imposés couvrent deux sortes différentes.
    const imposes = CORE.niveauDe(cle).niveau.imposes;
    assert.equal(new Set(imposes.map(c => CORE.sorteDe(c))).size, imposes.length, `${cle} : imposés de sortes différentes`);
  });
});

test("lot 7d : les bornes (rapport de Codex du 14/11)", () => {
  // M11 : n = q × d + r, 0 ≤ r < d ; paquets de 2 à 5, puis de 6 à 9 ; 2 à 9 parts.
  ["M11-1", "M11-2"].forEach((cle, i) => tous(cle).forEach(c => {
    const {n, q, d, r} = c.donnees;
    assert.ok(n === q * d + r && r >= 0 && r < d && q >= 2 && q <= 9, c.texte);
    assert.ok(i ? d >= 6 && d <= 9 : d >= 2 && d <= 5, c.texte);
    assert.equal(c.forme === "reste-nul", r === 0, c.texte);
    // Le diviseur à droite du « × » (exemples de réussite CM1, p. 11).
    assert.match(espaces(c.texte), new RegExp(`× ${d} \\+`), c.texte);
  }));
  // La seule réponse 0 de l'appli : le reste nul. (Lot 6 « programmes 2 » :
  // et les × 0 des tables, M4-1.)
  CORE.MODULES.filter(m => m.construit).forEach(m => m.niveaux.forEach(n => {
    // (Lot V2 : les × 0 des tables sont dans « Table de 2 », M4-3.)
    // (Lot 5e-A2 : deux opposés font 0, un calcul rare des relatifs.)
    if (m.id === "M11" || `${m.id}-${n.n}` === "M4-3") return;
    // (Lot 5e-B1 : 0² et « le carré de 0 », un fait par cœur des carrés.)
    if (`${m.id}-${n.n}` === "X1-1") { assert.ok(CORE.genererSerie("X1-1", {graine: 4}).every(c => c.reponse !== 0 || c.donnees.n === 0), "X1-1"); return; }
    // (Lot 3e-A : 9⁵ ÷ 9⁵ = 9^□, le cas rare de « Multiplier et diviser des puissances ».)
    if (`${m.id}-${n.n}` === "X7-3") { assert.ok(CORE.genererSerie("X7-3", {graine: 4}).every(c => c.reponse !== 0 || c.forme === "q-zero"), "X7-3"); return; }
    if (`${m.id}-${n.n}` === "R2-1") { assert.ok(CORE.genererSerie("R2-1", {graine: 4}).every(c => c.reponse !== 0 || c.forme === "r-opposes"), "R2-1"); return; }
    // (Lot « les cas du brevet » : « 𝑥² = −4 ; nombre de solutions : 0 ».)
    if (`${m.id}-${n.n}` === "E1-5") { assert.ok(CORE.genererSerie("E1-5", {graine: 4}).every(c => c.reponse !== 0 || c.forme === "eq-combien"), "E1-5"); return; }
    // (Lot « la seconde » : +25 % puis −20 % → 0 %, la sorte « on revient au départ » de « Deux évolutions ».)
    if (`${m.id}-${n.n}` === "P6-1") { assert.ok(CORE.genererSerie("P6-1", {graine: 4}).every(c => c.reponse !== 0 || c.forme === "evo-zero"), "P6-1"); return; }
    // (Lot « la seconde complète » : det(u⃗, v⃗) = 0, la sorte « un déterminant nul » de « Vecteurs : somme, × k, déterminant ».)
    if (`${m.id}-${n.n}` === "G1-2") { assert.ok(CORE.genererSerie("G1-2", {graine: 4}).every(c => c.reponse !== 0 || c.forme === "vs-nul"), "G1-2"); return; }
    const serie = CORE.genererSerie(`${m.id}-${n.n}`, {graine: 4});
    assert.ok(serie.every(c => c.reponse !== 0), `${m.id}-${n.n}`);
  }));
  // A9 : trois ou quatre nombres ; chaque paire fait un compte rond, aucun autre.
  tous("A9-1").forEach(c => {
    assert.ok(c.donnees.termes.every(Number.isInteger), c.texte);
    assert.ok(c.donnees.groupes[0] === 100 && c.donnees.groupes.every(g => g % 10 === 0), c.texte);
    assert.ok(c.donnees.termes.length === 3 || c.donnees.paires.length === 2, c.texte);
  });
  tous("A9-2").forEach(c => {
    assert.ok(c.donnees.termes.some(t => !Number.isInteger(t)) && c.donnees.termes.every(t => CORE.decimalesDe(t) <= 1), c.texte);
    assert.ok(c.donnees.groupes.every(Number.isInteger), c.texte);
  });
  ["A9-1", "A9-2"].forEach(cle => tous(cle).forEach(c => {
    const [i, j] = c.donnees.paires[0];
    assert.ok(!(i === 0 && j === 1), `${c.texte} : jamais deux termes voisins au début`);
  }));
  // C4 : deux opérations ; réponse entière au niveau 1, décimale au niveau 2.
  tous("C4-1").forEach(c => assert.ok(Number.isInteger(c.reponse) && c.reponse > 0, c.texte));
  // (Lot « faisable de tête », 23/12 : ,5 jusqu'à 9,5 ; ,25 et ,75 en divisant par 4 un nombre de 15 au plus.)
  tous("C4-2").forEach(c => assert.ok(c.reponse < 10 && (Number.isInteger(c.reponse * 2) || (c.donnees.a === 4 && c.donnees.milieu <= 15)), c.texte));
  for (let g = 1; g <= 200; g += 1) assert.ok(CORE.genererTentative("C4-2", {graine: g * 131, essai: g % 5, base: g}).some(c => !Number.isInteger(c.reponse * 2)), `C4-2, tirage ${g} : une réponse en ,25 ou ,75`);
  tous("C4-2").forEach(c => assert.ok(!Number.isInteger(c.reponse) && CORE.decimalesDe(c.reponse) <= 2 && c.reponse > 0, c.texte));
  // M9 : × 9 et × 19 ; × 99 et × 98 ; jamais 2, 4, 5, 8 ni une dizaine entière.
  ["M9-1", "M9-2"].forEach((cle, i) => tous(cle).forEach(c => {
    assert.ok((i ? [99, 98] : [9, 19]).includes(c.donnees.m), c.texte);
    assert.ok(![2, 4, 5, 8].includes(c.donnees.n) && c.donnees.n % 10 !== 0, c.texte);
  }));
});

test("lot 7d : une échelle par module — aucun calcul commun entre deux niveaux, ni avec un autre niveau de l'appli", () => {
  const ecrit = c => espaces(c.texte);
  const autres = new Map();
  CORE.MODULES.filter(m => m.construit).forEach(m => m.niveaux.forEach(n => {
    const cle = `${m.id}-${n.n}`;
    tous(cle).forEach(c => { if (!autres.has(ecrit(c))) autres.set(ecrit(c), new Set()); autres.get(ecrit(c)).add(cle); });
  }));
  NIVEAUX.forEach(cle => tous(cle).forEach(c => {
    // (Lot « faisable de tête », 23/12 : × 9 de 21 à 89 est aussi au CE2, en décomposant — la même multiplication, deux méthodes.)
    const ou = [...autres.get(ecrit(c))].filter(k => !(cle === "M9-1" && c.donnees.m === 9 && k === "M8-2"));
    assert.deepEqual(ou, [cle], `${c.texte} : dans un seul niveau`);
  }));
  // La règle commune avec « Distributivité : décomposer » (revue au lot 6
  // « programmes », 18/11, puis au lot 6 « programmes 2 », 19/11 : relecture
  // de Codex) : M8 garde tout ce que le programme demande — les × 9 d'un
  // nombre de 11 à 99, 19 × un chiffre, 98 et 99 × 3, 6, 7, 9 (bases), et
  // les 12 produits de 11, 12, 21, 31 par 19, 98, 99 (CM1, avec leurs
  // égalités à trou). M9 prend d'autres facteurs.
  const m8 = new Set(["M8-1", "M8-2"].flatMap(cle => tous(cle).map(c => espaces(c.texte))));
  ["13 × 9 = □", "9 × 46 = □", "19 × 3 = □", "9 × 19 = □"].forEach(t => assert.ok(m8.has(t), `${t} : dans les bases`));
  [98, 99].forEach(x => [3, 6, 7, 9].forEach(y => [`${x} × ${y} = □`, `${y} × ${x} = □`].forEach(t => assert.ok(m8.has(t), `${t} : dans les bases`))));
  const m83 = new Set(tous("M8-3").map(c => espaces(c.texte)));
  // (Lot « faisable de tête », 23/12 : × 98 et × 99 seulement avec 11.)
  [11, 12, 21, 31].forEach(b => (b === 11 ? [19, 98, 99] : [19]).forEach(a => {
    [`${a} × ${b} = □`, `${b} × ${a} = □`].forEach(t => assert.ok(m83.has(t), `${t} : au CM1`));
    const morceau = b - b % 10;
    // (Lot V2b, point 5 : la case sur un des deux produits.)
    assert.ok(m83.has(`${b} × ${a} = □ + ${(b - morceau) * a}`), `${b} × ${a} : son égalité à trou`);
  }));
  // M9-1 : × 9 d'un nombre de 21 à 89, × 19 d'un nombre à deux chiffres.
  // (Lot « la variété des tirages » : × 19 aussi de 32 à 35, comme × 99.)
  tous("M9-1").forEach(c => assert.ok(c.donnees.m === 9 ? c.donnees.n >= 21 && c.donnees.n <= 89 : c.donnees.n > 12 && c.donnees.n < 36 && c.donnees.n !== 21 && c.donnees.n !== 31, c.texte));
  // Le même produit écrit autrement (9 × 45 et 45 × 9) : pas ailleurs non plus.
  const produit = c => {
    const m = espaces(c.texte).match(/^(\d+) × (\d+) = □$/);
    return m ? [Number(m[1]), Number(m[2])].sort((a, b) => a - b).join("×") : null;
  };
  const produits = new Map();
  CORE.MODULES.filter(m => m.construit && m.id !== "M9").forEach(m => m.niveaux.forEach(n => tous(`${m.id}-${n.n}`).forEach(c => { const p = produit(c); if (p) produits.set(p, `${m.id}-${n.n}`); })));
  ["M9-1", "M9-2"].forEach(cle => tous(cle).filter(c => c.donnees.m !== 9).forEach(c => assert.ok(!produits.has(produit(c)), `${c.texte} : aussi dans ${produits.get(produit(c))}`)));
});

test("lot 7d : l'aide ne donne jamais la réponse, la correction la montre (tous les calculs)", () => {
  NIVEAUX.forEach(cle => tous(cle).forEach(c => {
    const aide = CORE.aideDe(c);
    const svg = AIDES.dessinerImage(aide);
    assert.match(ariaDe(svg), /un nombre à trouver/, c.texte);
    const fin = textesSvg(AIDES.dessinerImage(CORE.imageDe(c)));
    // (Lot « décomposition » : « 31 = □ × 4 + □ » — la barre n'est pas
    // coupée, le reste porte « ? » ; la correction écrit les deux.)
    if (CORE.enPlusieursCases(c)) {
      // (23/12 : un seul « ? » à la fois — celui des parts, « ? × 4 » ; le
      // reste attend.)
      assert.ok(textesSvg(svg).includes(`des parts de ${c.donnees.d}`) && textesSvg(svg).some(t => t.includes("?")), c.texte);
      // (Correctif 5e-A, choix de Gwenaël du 02/12 : quand ça tombe juste, plus de case du 0 — les parts remplissent la barre.)
      assert.ok(fin.includes(`${c.donnees.q} × ${c.donnees.d} = ${c.donnees.p}`) && (c.donnees.r ? fin.includes(String(c.donnees.r)) : !fin.includes("reste")), c.texte);
      assert.doesNotMatch(svg, /<text[^>]*fill="#(?:9fb6c6|eef4fb|e5f7eb|eaf2ff)"/, c.texte);
      return;
    }
    const r = ecrite(c.reponse);
    assert.ok(!textesSvg(svg).some(t => t === r || t.endsWith(`= ${r}`)), `${c.texte} : la réponse sur l'aide`);
    // M11, le nombre de parts : la barre n'est pas coupée (on ne compte pas les parts).
    if (c.forme === "quotient") assert.ok(textesSvg(svg).includes(`des parts de ${c.donnees.d}`), c.texte);
    assert.ok(fin.some(t => t === r || t.endsWith(`= ${r}`) || t.startsWith(`${r} × `)), `${c.texte} : la correction`);
    // Lisible en noir et blanc : pas de texte en couleur claire.
    assert.doesNotMatch(svg, /<text[^>]*fill="#(?:9fb6c6|eef4fb|e5f7eb|eaf2ff)"/, c.texte);
  }));
});

test("lot 7d : J'écris — une recette partagée par la leçon et les calculs tirés ; le calcul cherché d'abord ; le dessin se remplit à son étape", () => {
  NIVEAUX.forEach(cle => {
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    const refait = CORE.ecrisDuCalcul(cle, lecon.calculs.ecris);
    assert.deepEqual(refait.etapes.map(e => [espaces(e.texte), e.reponse]), lecon.ecris.etapes.map(e => [espaces(e.texte), e.reponse]), cle);
    for (let g = 1; g <= 60; g += 1) {
      const {calcul, ecris} = CORE.ecrisTire(cle, {graine: g * 31 + 7});
      const t = espaces(calcul.texte);
      assert.ok(espaces(ecris.consigne).startsWith(t.replace(/ = □$/, "").replace(/□/g, "?")), `${cle} : « ${espaces(ecris.consigne)} »`);
      // (Lot « décomposition » : la dernière étape donne le reste, la dernière case.)
      const derniere = CORE.enPlusieursCases(calcul) ? calcul.attendus[calcul.attendus.length - 1] : calcul.reponse;
      assert.ok(CORE.memeNombre(ecris.etapes[ecris.etapes.length - 1].reponse, derniere), `${t} : la dernière étape donne la réponse`);
      const svgs = ecris.dessins.map(AIDES.dessinerImage);
      assert.equal(svgs.length, ecris.etapes.length + 1, t);
      // Rien de vert au début ; chaque étape écrit sa réponse sur le dessin.
      assert.doesNotMatch(svgs[0], /#e5f7eb/, `${t} : rien de vert au début`);
      ecris.etapes.forEach((e, j) => {
        const r = ecrite(e.reponse);
        assert.ok(textesSvg(svgs[j + 1]).some(x => x === r || x.endsWith(`= ${r}`) || x === `− ${r}` || x.startsWith(`${r} × `)), `${t} : ${r} s'écrit à l'étape ${j + 1}`);
      });
      // Le dessin garde sa taille d'une étape à l'autre.
      assert.equal(new Set(svgs.map(s => s.match(/viewBox="([^"]+)"/)[1])).size, 1, `${t} : même taille`);
    }
  });
  const e = cle => CORE.niveauDe(cle).niveau.apprends.ecris;
  const lignes = cle => e(cle).etapes.map(x => [espaces(x.texte), x.reponse]);
  // (Lot « décomposition », choix du 02/12 : le multiple, le quotient, le reste.)
  assert.equal(espaces(e("M11-1").consigne), "23 = ? × 4 + ?");
  assert.deepEqual(lignes("M11-1"), [["Dans la table de 4, juste avant 23 : □", 20], ["20 = □ × 4", 5], ["23 − 20 = □", 3]]);
  assert.deepEqual(lignes("A9-1"), [["44 + 56 = □", 100], ["100 + 37 = □", 137]]);
  assert.equal(espaces(e("A9-1").consigne), "44 + 37 + 56 = 44 + 56 + 37");
  assert.equal(espaces(e("C4-1").consigne), "(3 × ?) − 6 = 21");
  assert.deepEqual(lignes("C4-1"), [["21 + 6 = □", 27], ["27 ÷ 3 = □", 9]]);
  assert.deepEqual(lignes("M9-1"), [["62 × 10 = □", 620], ["620 − 62 = □", 558]]);
  assert.equal(espaces(e("M9-1").consigne), "62 × 9 = 62 × 10 − 62");
  // × 98 : retirer deux fois le nombre (rapport de Codex).
  // (Lot 6 « programmes 2 » : 12 × 98 est rendu à M8-3 ; 14 × 98.)
  const r98 = CORE.ecrisDuCalcul("M9-2", tous("M9-2").find(c => espaces(c.texte) === "14 × 98 = □"));
  assert.deepEqual(r98.etapes.map(x => [espaces(x.texte), x.reponse]), [["14 × 100 = □", 1400], ["2 × 14 = □", 28], ["1 400 − 28 = □", 1372]]);
  // (Lot « décomposition » : « 23 = □ × 5 + □ », les mêmes trois étapes.)
  const q = CORE.ecrisDuCalcul("M11-1", tous("M11-1").find(c => espaces(c.texte) === "23 = □ × 5 + □"));
  assert.deepEqual(q.etapes.map(x => [espaces(x.texte), x.reponse]), [["Dans la table de 5, juste avant 23 : □", 20], ["20 = □ × 5", 4], ["23 − 20 = □", 3]]);
});

test("lot 7d : les annonces — le reste nul, le nombre de parts, quatre nombres, chaque schéma de C4, × 19, × 98", () => {
  const annonce = (cle, texte) => {
    const c = tous(cle).find(x => espaces(x.texte) === texte);
    assert.ok(c, texte);
    const n = CORE.nouveauteDe(c, cle);
    return espaces(n ? n.texte : CORE.annonceDe(c));
  };
  // (Lot « décomposition » : le quotient et le reste à trouver ; le compte peut tomber juste.)
  assert.match(annonce("M11-1", "20 = □ × 5 + □"), /le compte peut tomber juste : le reste est alors 0/);
  assert.match(annonce("A9-1", "18 + 25 + 82 + 35 = □"), /deux comptes ronds/);
  assert.match(annonce("C4-1", "3 × (2 + □) = 27"), /je remonte avec ÷, puis −/);
  assert.match(annonce("C4-1", "18 = 10 + (□ ÷ 5)"), /je remonte avec −, puis ×/);
  assert.match(annonce("M9-1", "16 × 19 = □"), /20 − 1/);
  assert.match(annonce("M9-2", "14 × 98 = □"), /2 fois le nombre/);
});

test("lot 7d : les erreurs connues, chacune la sienne", () => {
  const cas = [
    // (Lot « décomposition » : deux cases — inversés, un reste qui fait encore un paquet.)
    ["M11-1", "23 = □ × 5 + □", [3, 4], 3], ["M11-1", "23 = □ × 5 + □", [3, 8], 2], ["M11-1", "23 = □ × 5 + □", [4, 2], null],
    ["A9-1", "36 + 59 + 64 = □", 100, 2], ["A9-1", "36 + 59 + 64 = □", 123, 1],
    ["C4-1", "(2 × □) − 5 = 23", 41, 1], ["C4-1", "(2 × □) − 5 = 23", 9, 2], ["C4-1", "(2 × □) − 5 = 23", 16.5, 3], ["C4-1", "(2 × □) − 5 = 23", 28, 4],
    ["M9-1", "34 × 9 = □", 339, 1], ["M9-1", "34 × 9 = □", 374, 2], ["M9-2", "14 × 98 = □", 1386, 3], ["M9-1", "34 × 9 = □", 340, 4]
  ];
  cas.forEach(([cle, texte, faux, cause]) => {
    const c = tous(cle).find(x => espaces(x.texte) === texte) || CORE.niveauDe(cle).niveau.imposes.find(x => espaces(x.texte) === texte);
    assert.ok(c, texte);
    const d = CORE.diagnostiquer(c, faux);
    assert.equal(d ? d.c : null, cause, `${texte} → ${faux}`);
  });
  // Les 15 causes nouvelles : la page prof en a 171.
  // (Lot 6 « fraction à deux cases » : 3 de plus, la fraction cherchée — 174.
  // Lot 6 « programmes 2 » : « × 0 : le nombre recopié », dans la liste des
  // faits de M4 — 175.)
  assert.equal(CORE.MODULES.filter(m => m.construit).reduce((s, m) => s + m.erreurs.length, 0), 463); /* (lot « Décimaux : un peu de tout » : 4 erreurs de « Décimal × 10 » dans le mélange de D14) */ /* (lot « la première », C : 17 de plus — 3, 7, et les 7 du mélange) */ /* (lot « la première », B : 7 de plus) */ /* (lot « la première » : 10 de plus) */ /* (lot « la seconde complète » : 10 erreurs reconnues de plus) */ /* (lot « les manques du collège » : 10 de plus) */ /* (lot « la seconde » : 23 erreurs reconnues de plus) */ // (lot CE1 « deux cases » : F8, les dénominateurs ajoutés, le dénominateur changé) // (lot 3e-B : 28 causes — F15 4, C2 4, E1 6, L1 2, L2 6, C5 1, P4 3, P5 2) // (lot 3e-A : 13 causes — M14 1, X5 5, X6 4, X7 3) // (lot « compléter le cycle 4 » : 22 causes — D14 13, R6 2, L2 2, F15 5) // (lot 4e-B2 : 19 causes — P3 5, P4 4, L1 3, E1 3, L2 4) // (lot 4e-B1 : 9 causes — X2 3, X3 2, X4 1, X7 3) // (lot 4e-A2 : 13 causes — F7 2, F12 3, F13 5, F15 3) // (lot 4e-A1 : 7 causes — R5 2, R6 5) // (lot 5e-C1 : 9 causes — F10 2, P1 3, L1 4) // (lot 5e-B2 : 7 causes — M4 « un autre produit de la table », D13 3, D15 3) // (lot 5e-B1 : huit de plus ; lot 5e-A2 : 12 causes pour les quatre modules des relatifs — R1 2, R2 3, R3 3, R4 4) // (lot « la 6e complète » : 24 de plus — D10 3, D11 3, D12 2, D14 2, D16 2, F10 2, F11-3 3, P1 3, P2 4 ; lot « cinq aides » : D10, le nombre cherché — une colonne de trop ou de moins) // (lot 5e-C2b : 4 causes du calcul littéral) // (lot « ajouts de la 3e » : dix erreurs connues de plus)
});

test("lot 7d : À retenir reprend le calcul de On te montre, une égalité par ligne ; pas de 69", () => {
  NIVEAUX.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    const montre = espaces(a.represente.texte).replace("□", ecrite(a.represente.reponse));
    const bilan = espaces(a.bilan);
    const [gauche, droite] = [montre.slice(0, montre.lastIndexOf(" = ")), montre.slice(montre.lastIndexOf(" = ") + 3)];
    assert.ok(bilan.includes(gauche) && bilan.includes(droite), `${cle} : « ${bilan} » reprend ${montre}`);
    assert.doesNotMatch(bilan, /69/, cle);
  });
  // Le reste plus petit que le diviseur, dit en mots.
  assert.match(espaces(CORE.niveauDe("M11-1").niveau.apprends.bilan), /^Le reste est plus petit que 5 :/);
});

test("lot 7d : la page — adresses de cache, copie du moteur pour la page prof, VERSION, À retenir coupe aussi devant « ( »", async () => {
  const page = await readFile(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.match(page, /defi_calcul_core\.js\?v=20261230-1/);
  assert.match(page, /defi_calcul_aides\.js\?v=20261230-1/);
  assert.ok(page.includes("(?=[A-ZÀ-ÖØ-Þ\\d(]|(?:double|moitié) de )"));
  const coeur = await readFile(new URL("../outils/calcul_mental/defi_calcul_core.js", import.meta.url));
  const copie = await readFile(new URL("../_serveur/public/prof/defi_calcul_core.js", import.meta.url));
  assert.ok(coeur.equals(copie), "la copie de la page prof est identique, octet pour octet");
  const version = await readFile(new URL("../_serveur/public/VERSION", import.meta.url), "utf8");
  assert.match(version, /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|7d-derniers-modules|6-programmes|6-fraction-deux-cases|6-programmes-2|6-programmes-2-correctif|F4-personne-bloque|F4-correctif|C1-ordre|C2-doubles-moities|C3-exemples|C4a|C4b|C4c|C4d|K1-la-carte|K1b|P1|6e-complete|fractions-6e|K2-professeur|correctif-28-11|aides-rouges|deux-appareils|V1-tirage|V2-etoiles-coupees|V3-calculs-rates|V2b-melange|V2c-retours|decomposition|5e-A|5e-A2|5e-B1|5e-B2|5e-C1|5e-C2a|retours-03-12|5e-C2b|5e-D|CE1-6e|jour-valide|4e-A1|4e-A1-correctif|variete-tirages|4e-A2|4e-B1|parcours-etoile|correctif-impasse-perles|4e-B2|ouvrir-4e|reparations-audit|completer-cycle4|retours|plages-de-tete|japprends-tables|cp-jusqua-20|3e-A|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot plus-rapide-A$|^lot mon-espace-B1(?:-liens)?$|^lot ma-liste-B2$|^lot arriver-E$|^lot m-corrige$|^lot aujourdhui-B3$|^lot anzan-bareme-lot-1$|^lot anzan-marches-flash$|^lot defi-calcul-lot-prof-serveur$|^lot defi-conversions-lot-5-serveur$|^lot defi-conversions-ma-classe-lot-a$/m); // (lots 6 « programmes », « fraction à deux cases » et « programmes 2 » : le cœur change encore ; lot F4 et son correctif : le moteur ; lot C1 : le cœur ; lot C2 : le cœur, la progression en version 11)
});
