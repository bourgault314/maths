// L'ordre d'apparition (Gwenaël, 25/12/2026, sur 126 + 99 : « ne pas faire
// apparaître tout de suite 226 et 225, ne faire apparaître que quand la
// flèche arrive au bout ») : ni un nombre, ni un trait de la droite avant
// l'étape qui le trouve. Et, au même moment : les jetons avant la droite
// (« pour soustraire, il faut casser »), le calcul en ligne là où une
// dizaine passe, avec une aide concrète avant.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = globalThis.MATHSGO_DEFI_CALCUL_CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const ANIMATIONS = require("../outils/calcul_mental/defi_calcul_animations.js");

const net = t => String(t).replace(/[\s\u00a0\u202f]/g, "");
const calculs = (cle, graines = 6) => {
  const vus = new Map();
  for (let graine = 1; graine <= graines; graine += 1) CORE.casDApprendre(cle, {graine}).forEach(c => c.calculs.forEach(x => vus.set(x.texte, x)));
  return [...vus.values()];
};
const toutes = CORE.MODULES.flatMap(m => m.niveaux.map(n => `${m.id}-${n.n}`));
const nombres = svg => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => net(m[1])).filter(t => /^\d/.test(t));
const traits = svg => (svg.match(/<line x1="[\d.]+" y1="[\d.]+" x2="[\d.]+" y2="[\d.]+" stroke="#143451" stroke-width="3"/g) || []).length - 1; // (sans la droite elle-même)
const facons = c => [CORE.aideDe(c), ...CORE.autresFaconsDe(c)].filter(f => f && CORE.outilDe(f) === "droite-sauts" && !f.boulier);

test("la droite animée : un nombre arrive avec sa flèche", () => {
  let films = 0;
  toutes.filter(cle => cle.startsWith("A")).forEach(cle => calculs(cle, 3).filter(c => /=□$/.test(net(c.texte))).forEach(c => facons(c).forEach(f => {
    const etapes = ANIMATIONS.etapesDe(CORE.imageDeFacon(c, f));
    if (!etapes || etapes.length < 2 || f.sauts.length < 2 || f.depart === c.reponse) return; // (un seul saut : le nombre arrive au bout de sa flèche)
    films += 1;
    const cherche = net(CORE.formaterNombre ? CORE.formaterNombre(c.reponse) : c.reponse);
    const premier = nombres(AIDES.dessinerImage(etapes[0].image));
    assert.ok(!premier.includes(cherche), `${cle} ${c.texte} : ${premier.join(" ; ")}`);
    // (540 + □ = 700, 503 − 494 = □ : ce que l'énoncé donne est là dès le début.)
    const fin = f.depart + f.sauts.reduce((s, saut) => s + saut.val, 0);
    if (fin !== c.reponse) assert.ok(premier.includes(net(fin)), `${cle} ${c.texte} : ${fin} est donné`);
  })));
  assert.ok(films > 200, String(films));
});

test("la droite où l'élève répond : pas de trait avant sa flèche", () => {
  let vus = 0;
  ["A4-2", "A5-4", "A5-5", "A6-4", "A7-3", "A10-5", "A11-3"].forEach(cle => calculs(cle).forEach(c => facons(c).forEach(f => {
    const e = f === CORE.aideDe(c) ? CORE.dessinAEtapesDe(c) : CORE.etapesDeFacon(c, f);
    if (!e || !e.dessins || e.dessins.length < 3) return;
    vus += 1;
    const [un, deux] = e.dessins.map(d => traits(AIDES.dessinerImage(d)));
    assert.ok(un < deux, `${cle} ${c.texte} : ${un} puis ${deux} traits`);
  })));
  assert.ok(vus > 100, String(vus));
});

test("126 + 99 aux jetons : + 100 puis − 1, le bon compte, et la droite après", () => {
  const jouer = o => {
    const regle = {rang: o.rang, chiffre: o.chiffre, signe: o.signe, colonnes: o.colonnes, pas: o.pas};
    let etat = AIDES.jetonsDepart(Object.assign({depart: o.depart}, regle));
    let casses = 0;
    for (let i = 0; i < 20 && etat.phase !== "fini"; i += 1) {
      const pas = o.pas[etat.pas];
      if (etat.phase === "casse") casses += 1;
      etat = AIDES.jetonsGeste(etat, etat.phase === "reserve" ? {reserve: pas.rang} : etat.phase === "casse" ? {casse: etat.echange} : {echange: etat.echange}, regle);
      assert.ok(etat, "un geste accepté");
      Object.values(etat.comptes).forEach(n => assert.ok(n >= 0));
    }
    assert.equal(etat.phase, "fini");
    return {total: Object.entries(etat.comptes).reduce((s, [r, n]) => s + n * 10 ** r, 0), chiffres: Object.values(etat.comptes).every(n => n <= 9), casses};
  };
  let casses = 0;
  ["A5-2", "A5-3", "A5-4", "A5-5", "A6-1", "A6-2", "A6-3", "A6-4"].forEach(cle => {
    const grands = calculs(cle, 12).filter(c => c.donnees.n + c.donnees.a > 100);
    assert.ok(grands.length > 10, cle);
    grands.forEach(c => {
      const o = CORE.manipulationDe(c);
      if (o && o.outil === "perles") return;
      // (281 + 19 tombe pile sur la dizaine : le calcul en ligne.)
      if (CORE.aideDe(c).ligneDizaine) return;
      assert.ok(o && o.outil === "jetons" && o.arrondi, `${cle} ${c.texte}`);
      const fin = jouer(o);
      assert.equal(fin.total, c.reponse, `${cle} ${c.texte}`);
      assert.ok(fin.chiffres, `${cle} ${c.texte} : au plus neuf jetons par colonne`);
      casses += fin.casses;
      assert.ok(!o.pas.some(p => net(p.consigne).includes(net(c.reponse)) && c.reponse > 100), c.texte);
    });
  });
  assert.ok(casses > 0, "un jeton se casse quand il en manque");
});

test("là où une dizaine passe : le calcul en ligne, et une aide concrète avant", () => {
  const attendus = {"A2-1": /79\+/, "D4-3": /./, "D6-1": /./};
  Object.keys(attendus).forEach(cle => {
    const enLigne = calculs(cle).filter(c => (CORE.aideDe(c) || {}).ligneDizaine);
    assert.ok(enLigne.length > 5, `${cle} : ${enLigne.length}`);
    enLigne.forEach(c => {
      assert.ok(CORE.manipulationDe(c), `${cle} ${c.texte} : une aide concrète avant`);
      const e = CORE.dessinAEtapesDe(c);
      assert.equal(e.etapes[1].texte, c.texte);
      // (Le résultat ne s'écrit qu'à la fin ; dans 79 + □ = 80, c'est 1.)
      const cherche = net(String(c.reponse).replace(".", ","));
      if (cle !== "A2-1") assert.ok(!nombres(AIDES.dessinerImage(e.dessins[0])).includes(cherche) && !nombres(AIDES.dessinerImage(e.dessins[1])).includes(cherche), `${cle} ${c.texte}`);
    });
  });
  // Sans échange, le tableau reste : 2,5 + 2 ; 2,43 + 0,5.
  assert.ok(calculs("D6-1").filter(c => !CORE.aideDe(c).ligneDizaine && (Number.isInteger(c.donnees.a) || Number.isInteger(c.donnees.b))).every(c => CORE.aideDe(c).outil === "numeration"));
  assert.ok(calculs("D4-1", 2).every(c => CORE.aideDe(c).outil === "numeration"));
});
