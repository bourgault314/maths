// Défi calcul, lot « faisable de tête » (23/12/2026) : sept étoiles posaient des
// calculs trop durs de tête pour leur classe, deux arrivaient trop tôt (planches
// validées par Gwenaël) ; et les parenthèses autour d'un nombre négatif après
// « × », « ÷ » ou « + » dans les dessins.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const exiger = createRequire(import.meta.url);
const CORE = exiger("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = exiger("../outils/calcul_mental/defi_calcul_aides.js");

// Tout ce que l'élève peut rencontrer : « Je tente », les séries, J'apprends, les retours.
const calculsDe = cle => {
  const vus = new Map();
  const garder = c => c && vus.set(c.texte, c);
  for (let g = 1; g <= 60; g += 1) CORE.genererTentative(cle, {graine: g, base: g * 7}).forEach(garder);
  for (let g = 1; g <= 12; g += 1) {
    CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25}).forEach(garder);
    (CORE.casDApprendre(cle, {graine: g}) || []).forEach(cas => cas.calculs.forEach(garder));
    garder(CORE.genererUn(cle, g, {tour: g}));
  }
  return [...vus.values()];
};
const plat = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const nombres = t => (plat(t).match(/\d+(?: \d{3})*(?:,\d+)?/g) || []).map(x => Number(x.replace(/ /g, "").replace(",", ".")));

const REGLES = {
  "M1-9": c => !c.texte.includes("÷"),
  "M8-3": c => /(?:^|\D)(?:11|12|21|31)(?:\D|$)/.test(plat(c.texte)),
  "M11-3": c => { const [n, d] = nombres(c.texte); return n <= 200 && (d <= 12 || d % 5 === 0); },
  "D7-3": c => nombres(c.texte).every(x => x < 10),
  "C4-2": c => c.reponse <= 9.5 && Number.isInteger(c.reponse * 4)
};
for (const [cle, regle] of Object.entries(REGLES)) test(`${cle} : des nombres faisables de tête`, () => {
  const calculs = calculsDe(cle);
  assert.ok(calculs.length >= 20, `${cle} : ${calculs.length} calculs`);
  for (const c of calculs) assert.ok(regle(c), `${cle} : ${plat(c.texte)}`);
});

test("A3-2 : quatre additions, deux soustractions, mélangées", () => {
  const ordres = new Set();
  for (let g = 1; g <= 60; g += 1) {
    const signes = CORE.genererTentative("A3-2", {graine: g, base: g}).map(c => (c.texte.includes("−") ? "−" : "+"));
    assert.equal(signes.filter(s => s === "+").length, 4, signes.join(""));
    assert.equal(signes.length, 6);
    ordres.add(signes.join(""));
  }
  assert.ok(ordres.size >= 3, [...ordres].join(" "));
});

test("les étoiles réglées : chaque réponse, recalculée, est juste", () => {
  for (const cle of ["M13-2", "M9-1", "M12-3", "M8-3", "D7-3", "C4-2"]) for (const c of calculsDe(cle)) {
    const [gauche, droite] = plat(c.texte).replace("□", `(${c.reponse})`).split(" = ")
      .map(m => m.replace(/(\d) (?=\d{3})/g, "$1").replace(/,/g, ".").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-"));
    assert.match(gauche + droite, /^[\d.()+\-*/ ]+$/, plat(c.texte));
    // (Un calcul posé par ce dépôt, chiffres et signes seulement : vérifié juste au-dessus.)
    const vaut = e => Function(`return (${e})`)();
    assert.ok(Math.abs(vaut(gauche) - vaut(droite)) < 1e-9, `${cle} : ${plat(c.texte)} → ${c.reponse}`);
  }
});

// Gwenaël, 23/12/2026 : « il faut les parenthèses autour du −6 ».
test("un négatif après ×, ÷ ou + a toujours ses parenthèses dans les dessins", () => {
  const faux = /[×÷][\s\u00a0\u202f]*−[\d𝑥]|\+[\s\u00a0\u202f]−[\d𝑥]|−−/u;
  for (const cle of ["R5-1", "R5-2", "R5-3", "R6-1", "V1-5", "V2-2", "W1-1", "W1-2", "L2-8"]) for (const c of calculsDe(cle)) {
    for (const image of [CORE.imageDe(c), CORE.aideDe(c)]) {
      const svg = image ? String(AIDES.dessinerImage(image)).replace(/<\/text>/g, " | ").replace(/<[^>]*>/g, "") : "";
      assert.ok(!faux.test(svg), `${cle} ${plat(c.texte)} : ${svg}`);
    }
  }
});

// Relecture de Codex (23/12/2026) : la case du facteur manquant, à chaque étape.
test("R5-2 : le facteur manquant après × a ses parenthèses à chaque étape du dessin", () => {
  const faux = /×[\s\u00a0\u202f]*−/u;
  let negatifs = 0;
  for (const c of calculsDe("R5-2").filter(x => /× □/.test(plat(x.texte)))) {
    const dessin = CORE.dessinAEtapesDe(c);
    if (!dessin) continue;
    const vus = dessin.dessins.map(d => String(AIDES.dessinerImage(d)).replace(/<[^>]*>/g, ""));
    vus.forEach(t => assert.doesNotMatch(t, faux, plat(c.texte)));
    if (c.reponse >= 0) continue;
    negatifs += 1;
    assert.ok(vus[2].includes("(−?)"), vus[2]);
    assert.ok(vus[3].includes(`(${plat(CORE.formaterNombre(c.reponse))})`), vus[3]);
  }
  assert.ok(negatifs > 5, `${negatifs} facteurs négatifs`);
});

// Le signe ÷ vient au CE2 : au CP et au CE1, doubles et moitiés se disent en mots.
test("M1, CP et CE1 : aucun ÷ dans la leçon, J'écris, les étapes et les messages d'erreur", () => {
  const textes = o => (typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(textes) : []);
  for (const cle of ["M1-1", "M1-2", "M1-4", "M1-9", "M1-10"]) {
    const dits = textes(CORE.niveauDe(cle).niveau.apprends);
    for (let g = 1; g <= 30; g += 1) dits.push(...textes(CORE.ecrisTire(cle, {graine: g})));
    for (const c of calculsDe(cle)) {
      dits.push(...textes(CORE.ecrisDuCalcul(cle, c)), ...textes(CORE.dessinAEtapesDe(c)));
      for (const faux of [c.donnees.n * 2, c.donnees.n / 2, c.donnees.parChiffre]) if (faux !== undefined && faux !== c.reponse) dits.push(...textes(CORE.diagnostiquer(c, faux)));
    }
    assert.deepEqual([...new Set(dits.filter(t => t.includes("÷")))], [], cle);
  }
});
