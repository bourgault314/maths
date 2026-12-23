// Lot « diviser avec les tables » (23/12/2026) : le signe « ÷ » des tables est au
// CE2 dans le programme. L'étoile M4-10 le prend ; M4-1 et M4-2 (CE1) gardent
// leur clé et leur étoile gagnée, avec le nombre manquant seulement.
import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";

const exiger = createRequire(import.meta.url);
const CORE = exiger("../outils/calcul_mental/defi_calcul_core.js");
const MP = exiger("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const TYPES = exiger("../outils/calcul_mental/defi_calcul_types.js");
const {RAPPELS_METHODE} = exiger("../outils/calcul_mental/defi_calcul_rappels.js");
const plat = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const series = (cle, n = 200) => Array.from({length: n}, (_, k) => CORE.genererTentative(cle, {graine: 13 * k + 1, essai: 1 + k % 3, base: k}));
const tires = cle => [...new Map(series(cle).flat().map(c => [c.texte, c])).values()];

test("M4-10 : au CE2, en tête de la ligne « Les tables » ; elle ne ferme rien", () => {
  assert.equal(CORE.niveauDe("M4-10").niveau.palier, 3);
  assert.equal(plat(CORE.niveauDe("M4-10").niveau.nom), "Diviser avec les tables");
  assert.equal(CORE.LIGNES[3].find(([nom]) => nom === "Les tables")[1][0], "M4-10");
  assert.ok(CORE.NEUVES_DT.includes("M4-10"));
});

test("M4-10 : six divisions des tables, trois faciles et trois difficiles au moins deux fois chacune, jamais deux fois le même diviseur tant qu'il en reste", () => {
  for (const serie of series("M4-10")) {
    assert.equal(serie.length, 6);
    assert.equal(new Set(serie.map(c => c.texte)).size, 6);
    const petites = serie.filter(c => Math.min(c.donnees.a, c.donnees.b) <= 5).length;
    assert.ok(petites >= 2 && petites <= 4, serie.map(c => c.texte).join(" | "));
    assert.ok(new Set(serie.map(c => c.donnees.a)).size >= 4, serie.map(c => c.texte).join(" | "));
    for (const c of serie) {
      const [, p, a] = /^(\d+) ÷ (\d+) = □$/.exec(plat(c.texte)) || [];
      assert.ok(p && Number(p) / Number(a) === c.reponse && c.reponse >= 2 && c.reponse <= 10 && Number(a) <= 9, c.texte);
    }
  }
  assert.ok(tires("M4-10").length >= 60);
});

test("M4-1 et M4-2 : plus de « ÷ », ni dans les séries, ni dans la leçon, ni dans les noms ; aucun calcul ne domine", () => {
  for (const cle of ["M4-1", "M4-2"]) {
    const {niveau} = CORE.niveauDe(cle);
    assert.equal(niveau.palier, 2);
    assert.doesNotMatch(JSON.stringify([niveau.apprends, niveau.titre, niveau.nom, niveau.imposes]), /÷|division/, cle);
    const vus = {};
    for (const serie of series(cle)) {
      assert.equal(serie.length, 6);
      serie.forEach(c => { assert.doesNotMatch(c.texte, /÷/); vus[c.texte] = (vus[c.texte] || 0) + 1; });
    }
    Object.entries(vus).forEach(([t, n]) => assert.ok(n <= 100, `${cle} : ${t} dans ${n} séries sur 200`));
    // Le numéro de la sorte « ÷ » reste réservé : un retour d'avant n'en change pas de sens.
    assert.ok(!CORE.sortesDe(cle).some(s => s.nom === "c ÷ b"));
    for (let g = 1; g <= 40; g += 1) {
      const {calcul, ecris} = CORE.ecrisTire(cle, {graine: g});
      assert.match(plat(calcul.texte), /^\d+ = □ × \d+$/);
      assert.equal(ecris.etapes.length, 2);
      ecris.etapes.forEach(e => assert.ok(CORE.memeNombre(e.reponse, calcul.reponse), e.texte));
    }
  }
});

test("un retour d'avant, raté en « ÷ » au CE1, retombe sur un calcul de la même étoile", () => {
  for (const cle of ["M4-1", "M4-2"]) for (let g = 1; g <= 30; g += 1) {
    const c = CORE.genererUn(cle, g, {tour: g, sorte: 2});
    assert.ok(c && !/÷/.test(c.texte), `${cle} : ${c && c.texte}`);
  }
});

test("la progression : une place de plus au bout de M4 ; une copie de version 34 garde ses étoiles des tables", () => {
  const b = [7, 7, 7, 7, 7, 7, 7, 7, 0], e = b.map(x => (x ? "2026-11-20" : null)), a = b.map(x => (x ? 1 : 0));
  const lu = MP.normaliserParcours({version: 34, modules: {M4: {b, e, a}}}, {aujourdhui: "2026-12-24"});
  assert.deepEqual([lu.modules.M4.b, lu.modules.M4.e], [[...b, 0], [...e, null]], "les huit étoiles des tables restent, la neuve est vide");
  assert.equal(new Set(["M4-9", "M4-10", "H1-9", "O1-1"].map(k => MP.rangDe(k.split("-")[0], Number(k.split("-")[1])))).size, 4);
  assert.deepEqual(MP.competenceDeRang(MP.rangDe("M4", 10)), {module: "M4", niveau: 10});
});

test("la phrase d'aide et les cartes à réciter", () => {
  for (const c of tires("M4-10").slice(0, 20)) {
    const outil = CORE.aideDe(c).outil;
    assert.equal(outil, "points");
    assert.equal(plat(RAPPELS_METHODE["M4-10"](c, outil)), `Je compte de ${c.donnees.a} en ${c.donnees.a} jusqu’à ${c.donnees.p}.`);
  }
  assert.ok(TYPES.aDesCartes("M4-10", false));
  assert.equal(CORE.tourDeRetour("M4-10"), CORE.tourDeRetourCalcule("M4-10"));
});
