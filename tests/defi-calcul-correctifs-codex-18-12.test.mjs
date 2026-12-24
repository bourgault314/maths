// Relecture Codex des PR fusionnées du 10 au 18/12/2026 (bilan du 18/12) :
// les correctifs de Défi calcul et de Défi conversions.
//  1. Première, dérivation : (−2/𝑥)′ a une dérivée POSITIVE (l'aide disait
//     « négative ») ; J'écris écrivait « −2² » en attendant 4 ; le diagnostic
//     de (e^(3𝑥 + 2))² donnait la règle du produit.
//  2. Défi conversions : une durée « 3 h 56 min 54 s » (13 morceaux) se
//     perdait dans la liste des réponses fausses.
//  3. D14 : réunir deux appareils effaçait les causes d'erreur 13 à 19.
//  4. J'apprends : les ratés gardés avant la version 29 (les anciens mots)
//     retrouvent leur calcul.
//  5. Les calculs du jour : le tour d'une étoile qui ne revient pas n'est
//     plus calculé (D14-3, ≈ 1 s).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CONV = require("../outils/conversions/defi_conversions_parcours.js");
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");

function tous(cle, n = 30) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  niveau.imposes.forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}
const lignesAide = c => c.px.image.blocs.map(b => b.ligne.map(m => m.t).join(""));

test("1. V1-2 : un nombre négatif en haut, le contrôle dit que le nombre en haut est positif (pas « la dérivée est positive », faux pour 𝑥 < 0 : (−2/𝑥²)′ = 4/𝑥³) ; « −1 × (−3) », jamais « −1 × −3 »", () => {
  const negatifs = tous("V1-2").filter(c => c.forme === "us-bas" && c.px.k < 0);
  const positifs = tous("V1-2").filter(c => c.forme === "us-bas" && c.px.k > 0);
  assert.ok(negatifs.length >= 3 && positifs.length >= 3);
  negatifs.forEach(c => {
    assert.ok(c.reponse > 0, c.texte);
    const lignes = lignesAide(c).join(" | ");
    assert.match(espaces(lignes), /− × − donne \+, le numérateur est positif/, c.texte);
    assert.doesNotMatch(lignes, /dérivée est/, c.texte);
    assert.doesNotMatch(lignes, /négative/, c.texte);
    assert.doesNotMatch(espaces(lignes + c.px.phrase + JSON.stringify(c.px.etapes)), /× −\d/, c.texte);
    const d = CORE.diagnostiquer(c, c.donnees.sansSigne);
    assert.ok(d && d.c === 2, c.texte);
    assert.doesNotMatch(espaces(d.texte), /négative/, c.texte);
  });
  positifs.forEach(c => {
    assert.ok(c.reponse < 0, c.texte);
    assert.match(espaces(lignesAide(c).join(" | ")), /− × \+ donne −, le numérateur est négatif/, c.texte);
  });
});

test("1. V1-4 : J'écris met le nombre négatif entre parenthèses avant de l'élever au carré, (−2)² = 4", () => {
  const cs = tous("V1-4").filter(c => c.forme === "nd-frac" && !c.px.racine && c.px.a < 0);
  assert.ok(cs.length >= 2);
  cs.forEach(c => c.px.etapes.forEach(([t, v]) => {
    assert.match(t, /^\(−\d+\)² = \?$/, c.texte);
    assert.equal(v, c.px.a * c.px.a);
  }));
  // Partout ailleurs : jamais « −a² » (ou une puissance paire) qui attend un nombre positif.
  for (const m of CORE.MODULES) for (const n of m.niveaux || []) {
    if (!/^(V|Q|S|T|W|P9|G1|L3|E2|X9)/.test(m.id)) continue;
    const niveau = CORE.niveauDe(`${m.id}-${n.n}`).niveau;
    niveau.composer(CORE.mulberry32(5), 40, []).forEach(c => ((c.px && c.px.etapes) || []).forEach(([t, v]) => {
      assert.ok(!(/(^|[^(\d,])−\d+(,\d+)?[²⁴⁶]/.test(t) && Number(v) > 0), `${m.id}-${n.n} : ${t}`);
    }));
  }
});

test("1. V2-1 : la mauvaise règle dit la règle du calcul — (e^(…))² : je multiplie ; ÷ : la parenthèse du dénominateur change de signe", () => {
  const cs = tous("V2-1");
  const attendu = c => {
    const op = c.forme === "rg-puiss" ? "puiss" : c.px.op;
    if (op === "puiss") return /Puissance d’une puissance : je multiplie/;
    if (op === "div") return /÷/;
    if (op === "egal") return /change de côté change de signe/;
    return c.forme === "rg-trou" ? /je soustrais/ : /× : j’ajoute/;
  };
  const vus = new Set();
  cs.forEach(c => {
    const faux = c.donnees.mauvaiseRegle;
    if (faux === -999 || faux === undefined) return;
    const d = CORE.diagnostiquer(c, faux);
    if (!d || d.c !== 1) return;
    vus.add(`${c.forme}/${c.px.op || ""}`);
    assert.match(espaces(d.texte), attendu(c), c.texte);
  });
  assert.ok(vus.has("rg-x/puiss"), [...vus].join(" "));
});

test("2. Défi conversions : une durée en trois morceaux garde la réponse de l'élève et la bonne ; une page plus ancienne relit la rangée", () => {
  const cas = [
    ["… = … h … min … s", "3 h 56 min 54 s", "3 h 56 min 55 s"],
    ["… = … h … min … s", "11 h 49 min 57 s", "11 h 49 min 56 s"],
    ["", "2,632 × 10^4 m", "2,632 × 10^3 m"],
    ["4,7 L = … cL", "47 cL", "470 cL"]
  ];
  cas.forEach(([texte, donnee, attendue]) => {
    const p = CONV.noterRate(CONV.normaliser({}), {code: "C3", activite: "tente", texte, donnee, attendue}, "2026-12-18", {tirage: 9});
    const [r] = CONV.rates(p);
    assert.deepEqual([r.donnee, r.attendue, r.nonEcrite], [donnee, attendue, false], donnee);
  });
  // (Une rangée qui ne tenait pas déjà : rangée d'abord telle quelle, comme avant.)
  const p = CONV.noterRate(CONV.normaliser({}), {code: "C3", activite: "tente", texte: "4,7 L = … cL", donnee: "47 cL", attendue: "470 cL"}, "2026-12-18", {tirage: 9});
  assert.deepEqual(p.rates["1"].slice(13), [50811, 540000, 0, 0, 50801, 115400, 0, 0]);
  // La rangée serrée est faite des morceaux d'avant : le moteur de la veille
  // (git : la version fusionnée) la relit sans la jeter.
  const q = CONV.noterRate(CONV.normaliser({}), {code: "C3", activite: "tente", texte: "", donnee: "3 h 56 min 54 s", attendue: "3 h 56 min 55 s"}, "2026-12-18", {tirage: 9});
  assert.equal(CONV.rates(CONV.normaliser(JSON.parse(JSON.stringify(q)))).length, 1);
});

test("3. D14 : la réunion de deux appareils garde toutes les causes d'erreur ; les places suivent le noyau", () => {
  const J = "2026-12-18";
  const avec = c => { const p = P.normaliserParcours({}, {aujourdhui: J}); p.modules = {D14: {vu: J, b: [0, 0, 0], c}}; return P.normaliserParcours(p, {aujourdhui: J}); };
  const douze = Object.fromEntries(Array.from({length: 12}, (_, i) => [String(i + 1), 1]));
  const tablette = avec(douze), telephone = avec({17: 2});
  for (const f of [P.fusionner(tablette, telephone, {aujourdhui: J}), P.fusionner(telephone, tablette, {aujourdhui: J})]) {
    assert.equal(f.modules.D14.c["17"], 2);
    assert.equal(Object.keys(f.modules.D14.c).length, 13);
  }
  // Toutes les causes d'un module tiennent : autant de places que d'erreurs connues.
  CORE.MODULES.forEach(m => {
    const n = (m.erreurs || []).length;
    const places = Math.max(P.SEUILS.causes, P.SEUILS.causesPar[m.id] || 0);
    assert.ok(n <= places, `${m.id} : ${n} erreurs pour ${places} places`);
    if (P.SEUILS.causesPar[m.id]) assert.equal(P.SEUILS.causesPar[m.id], n, m.id);
  });
});

test("4. J'apprends : un raté gardé dans les mots d'avant la version 29 retrouve son calcul", () => {
  const ancien = t => t.replace(/; taux de variation entre (\S+) et (\S+) =/u, "; de $1 à $2, pente =")
    .replace(/; coefficient directeur de \(AB\) : m =/u, "; pente de (AB) : m =")
    .replace(/; tangente en (\S+) : 𝑦 =/u, "; en $1 : 𝑦 =").replace(/; tangente : 𝑦 =/u, "; 𝑦 =")
    .replace(/^𝑥 ∈ \[/u, "[").replace(/^parabole 𝑦 = /u, "")
    .replace(/^deux racines de somme (\S+) et de produit (\S+) :/u, "somme $1, produit $2 :")
    .replace(/ ; taux global : □ %$/u, " → □ %").replace(/= 0,5uₙ/u, "= uₙ ÷ 2");
  const src = lire("outils/calcul_mental/defi_calcul_core.js");
  const i = src.indexOf("const motsDuProgramme"), j = src.indexOf("const ecritureDuJour", i);
  // eslint-disable-next-line no-eval
  const mots = eval(src.slice(i, j).replace("const motsDuProgramme = ", "(").replace(/;\s*$/, ")"));
  const net = t => espaces(t).replace(/\s/g, "");
  let changes = 0;
  ["V1-1", "G1-4", "V1-6", "R7-2", "Q1-5", "Q1-3", "P6-1", "P9-1", "S1-3"].forEach(cle => tous(cle, 12).forEach(c => {
    const t = espaces(c.texte);
    if (ancien(t) !== t) changes += 1;
    assert.equal(mots(net(ancien(t))), net(t), `${cle} : ${ancien(t)}`);
  }));
  assert.ok(changes > 500, String(changes));
  // Les écritures d'aujourd'hui ne bougent pas, dans toutes les étoiles.
  for (const m of CORE.MODULES) for (const n of m.niveaux || []) {
    CORE.niveauDe(`${m.id}-${n.n}`).niveau.composer(CORE.mulberry32(2), 30, []).forEach(c => assert.equal(mots(net(c.texte)), net(c.texte), `${m.id}-${n.n} ${c.texte}`));
  }
  // Et J'apprends choisit les mêmes cas avec l'ancien texte qu'avec le nouveau.
  const c = tous("V1-1", 4)[3];
  const cas = rates => CORE.casDApprendre("V1-1", {graine: 7, rates}).map(x => x.cle || JSON.stringify(x.axes || x));
  assert.deepEqual(cas([ancien(espaces(c.texte))]), cas([c.texte]));
});

test("5. Les calculs du jour : rien ne revient, rien n'est préparé — le tour de chaque étoile est figé", () => {
  const src = lire("outils/calcul_mental/defi_calcul_core.js");
  const bloc = src.slice(src.indexOf("const TOURS_RETOUR = Object.freeze({"), src.indexOf("});", src.indexOf("const TOURS_RETOUR = Object.freeze({")));
  const figes = new Set([...bloc.matchAll(/"([A-Z]\d+-\d+)"/g)].map(m => m[1]));
  CORE.MODULES.filter(m => m.construit).forEach(m => m.niveaux.forEach(n => assert.ok(figes.has(`${m.id}-${n.n}`) || CORE.estProblemes(`${m.id}-${n.n}`) /* (lot « petits problèmes » : un tour = ses types, lus sans tirer de série) */, `${m.id}-${n.n} n'est pas dans TOURS_RETOUR`)));
  assert.equal(CORE.tourDeRetour("D14-3"), CORE.tourDeRetourCalcule("D14-3"));
});
