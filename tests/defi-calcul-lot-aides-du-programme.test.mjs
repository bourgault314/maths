// Défi calcul, lot « aides du programme » (23/12/2026) : les aides et leurs
// phrases mises d'accord avec les programmes officiels — quatre planches
// validées par Gwenaël —, et trois petits défauts d'écran.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const exiger = createRequire(import.meta.url);
const CORE = exiger("../outils/calcul_mental/defi_calcul_core.js");
const MP = exiger("../outils/calcul_mental/defi_calcul_mon_parcours.js");

// Ce qu'une étoile pose vraiment : cent séries, et les cas de J'apprends.
const poses = cle => {
  const {niveau} = CORE.niveauDe(cle);
  const vus = new Map();
  for (let g = 1; g <= 100; g += 1) niveau.composer(CORE.mulberry32(g), 10, []).forEach(c => vus.set(c.texte, c));
  for (let g = 1; g <= 10; g += 1) (CORE.casDApprendre(cle, {graine: g}) || []).forEach(cas => cas.calculs.forEach(c => vus.set(c.texte, c)));
  return [...vus.values()];
};
const dessin = calcul => { const d = CORE.dessinAEtapesDe(calcul); return d ? d.dessins[0] : CORE.aideDe(calcul); };
const nombres = t => (String(t).replace(/[\s\u00a0\u202f]/g, "").match(/\d+/g) || []).map(Number);
const plat = t => String(t).replace(/[\u00a0\u202f]/g, " ");

test("+ 19, + 18, − 19, − 18 : le détour par la dizaine seulement quand les unités passent la dizaine", () => {
  let detours = 0;
  let droits = 0;
  for (const cle of ["A5-2", "A5-3", "A5-4", "A6-1", "A6-2", "A6-3", "A6-4"]) {
    for (const calcul of poses(cle)) {
      const image = dessin(calcul);
      const [a, b] = nombres(calcul.texte);
      if (!image || !image.sauts || !Number.isFinite(b) || b % 100 >= 98) continue;
      const moins = calcul.texte.includes("−");
      const passe = moins ? a % 10 < b % 10 : a % 10 + b % 10 > 10;
      const signes = new Set(image.sauts.map(s => Math.sign(s.val)));
      if (signes.size > 1) { detours += 1; assert.ok(passe, `${cle} ${calcul.texte} : un détour pour rien`); }
      else droits += 1;
    }
  }
  assert.ok(detours > 100 && droits > 50, `${detours} détours, ${droits} tout droit`);
});

test("La phrase dit le chemin du dessin : elle avance, recule ou revient comme lui", () => {
  for (const cle of ["A5-2", "A5-3", "A6-2", "A6-3", "A7-2"]) {
    let vus = 0;
    for (const calcul of poses(cle)) {
      const image = dessin(calcul);
      const phrase = CORE.rappelDe(calcul);
      if (!image || !image.sauts || !phrase) continue;
      vus += 1;
      const detour = new Set(image.sauts.map(s => Math.sign(s.val))).size > 1;
      if (/de trop|je rends|je redonne|je soustrais 1|je soustrais 2/i.test(phrase)) assert.ok(detour, `${calcul.texte} : « ${phrase} »`);
      if (/^J’enlève/.test(phrase) && !detour) assert.ok(image.sauts.every(s => s.val < 0), `${calcul.texte} : « ${phrase} »`);
      if (/j’avance/i.test(phrase)) assert.ok(image.sauts.every(s => s.val > 0), `${calcul.texte} : « ${phrase} »`);
    }
    assert.ok(vus > 20, cle);
  }
});

test("Table de 10 : « 6 × 10, c'est 6 dizaines », et le tableau dizaines / unités", () => {
  for (const calcul of poses("M4-8")) {
    if (!/× 10 = □$/.test(plat(calcul.texte))) continue;
    const [a] = nombres(calcul.texte);
    if (a < 2 || a === 10) continue;
    assert.match(plat(CORE.rappelDe(calcul)), new RegExp(`${a} dizaines`));
    assert.equal(dessin(calcul).outil, "tableau-fleches");
  }
});

test("Proportionnalité, 6e et 5e : une unité à chaque nombre, le tableau à flèches gardé", () => {
  for (const cle of ["P7-1", "P7-2"]) for (const calcul of poses(cle)) {
    const texte = plat(calcul.texte);
    const lignes = texte.split(";");
    const unites = lignes.map(l => l.replace(/[\d\s,□]/g, ""));
    assert.ok(unites.every(u => u === unites[0] && /^(kg→€|m→kg|h→L)$/.test(u)), texte);
    const image = JSON.stringify(calcul.donnees.image || CORE.aideDe(calcul));
    assert.match(image, /"tableau"/);
    assert.doesNotMatch(image, /"double"/);
    // Le journal du professeur accepte cette écriture.
    const jour = "2026-12-23";
    const [rate] = MP.ratesDe(MP.noterRate(MP.creerParcours(), {module: "P7", niveau: calcul.niveau, texte: calcul.texte, ecrit: "1", attendue: CORE.ecrireReponse(calcul, calcul.reponse), activite: 1}, {aujourdhui: jour, minute: 600}).rates);
    assert.equal(rate.texte.replace(/\s/g, ""), calcul.texte.replace(/\s/g, ""), "le journal garde le calcul entier");
  }
});

test("Un calcul raté avant ce lot (sans unités) revient quand même en premier dans J'apprends", () => {
  for (const cle of ["P7-1", "P7-2"]) {
    CORE.niveauDe(cle).niveau.composer(CORE.mulberry32(5), 10, []).forEach(calcul => {
      const ancien = plat(calcul.texte).replace(/ (kg|€|m|h|L)(?= |$)/g, "");
      assert.match(ancien, /^[\d,□]+ → [\d,□]+ ; ([\d,□ →;]+)$/);
      const cas = CORE.casDApprendre(cle, {graine: 3, rates: [ancien]});
      assert.ok(cas.some(c => c.rate), `${cle} : « ${ancien} » retrouvé`);
    });
  }
});

test("Comparer des décimaux : jamais plus de trois décimales, donc jamais de colonne sans nom", () => {
  for (const calcul of poses("N1-1")) assert.doesNotMatch(calcul.texte.replace(/[\u00a0\u202f ]/g, ""), /,\d{4}/, calcul.texte);
});

// ------------------------------------------- relecture de Codex (23/12/2026)
test("Les unités ne changent pas le tirage : le premier retour garde ses calculs et leur ordre", () => {
  const nus = cle => (graine => CORE.premierRetour(cle, graine).map(c => plat((c.calcul || c).texte).replace(/ (kg|€|m|h|L)(?= |$)/g, "")));
  assert.deepEqual(nus("P7-1")(1080442001), ["8 → 400 ; 4 → □", "4 → 6 ; 5 → 7,5 ; 9 → □", "2 → 8 ; 4 → □"]);
});

test("Table de 10 : le message d'erreur parle des dizaines du tableau, plus de la bande", () => {
  poses("M4-8").filter(c => c.forme === "produit").forEach(calcul => [-10, 10, -1, 1].forEach(e => {
    const d = CORE.diagnostiquer(calcul, calcul.reponse + e);
    if (d) assert.doesNotMatch(d.texte, /bande/, `${calcul.texte} → ${calcul.reponse + e} : ${d.texte}`);
  }));
});

test("La phrase n'écrit pas la réponse : 49 − 29, « J'enlève les dizaines, puis les unités. »", () => {
  for (const cle of ["A5-2", "A5-3", "A5-4", "A6-1", "A6-2", "A6-3", "A6-4", "A7-2"]) for (const calcul of poses(cle)) {
    const phrase = CORE.rappelDe(calcul);
    if (phrase) assert.ok(!(plat(phrase).replace(/(\d) (?=\d{3})/g, "$1").match(/\d+/g) || []).map(Number).includes(calcul.reponse), `${calcul.texte} : « ${phrase} »`);
  }
});

test("71 + 19 aux perles : 9 perles finissent la rangée, puis une rangée de 10, comme le calcul en ligne", () => {
  const calcul = [...poses("A5-2")].find(c => c.donnees.n % 10 === 1 && c.donnees.a === 19 && c.donnees.n < 80);
  assert.deepEqual([...CORE.manipulationDe(calcul).gestes], [9, 10], calcul.texte);
});
