// Défi conversions — le banc des étoiles (lot 2 de la reprise, 05/12/2026).
//
// 200 « Je tente » par étoile : « peut-on la gagner sans savoir ? » et « la
// même question revient-elle trop ? », mesurés.
//   node --test tests/defi-conversions-etoiles-banc.test.mjs   (une quinzaine de secondes)
// Les règles de chaque « Je tente » (longueur, sortes, rares, deux choix,
// règle de lecture, réponses égales) sont dans
// tests/defi-conversions-etoiles.test.mjs, rejoué ici sur 200 graines.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

process.env.ETOILES_GRAINES = process.env.ETOILES_GRAINES || "200";
await import("./defi-conversions-etoiles.test.mjs");

const require = createRequire(import.meta.url);
const C = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");
const N = 200;

// La chance d'avoir au plus `faux` erreurs quand la question i est juste
// avec la probabilité ps[i].
function chance(ps, faux) {
  let d = [1];
  ps.forEach(p => {
    const n = Array(d.length + 1).fill(0);
    d.forEach((v, k) => { n[k] += v * p; n[k + 1] += v * (1 - p); });
    d = n;
  });
  return d.slice(0, faux + 1).reduce((a, b) => a + b, 0);
}
// Au hasard : une chance sur le nombre de choix ; relier trois objets : une
// sur six ; écrire, ranger, cocher : aucune.
const auHasard = q => (G.choixDe(q) ? 1 / G.choixDe(q) : q.forme === "associer" ? 1 / 6 : 0);

// Les étoiles dont le vivier est petit PAR NATURE : par cœur (les mêmes
// faits à chaque fois, c'est voulu), une liste fermée de situations
// (repères, estimations), un cas rare qui n'a qu'une ou quelques questions,
// ou des problèmes écrits un par un (5e, 4e). Une même question peut y
// revenir dans plus d'un « Je tente » sur six. La liste ne doit pas grandir.
const PETITS = new Set(["R1", "R2", "P1", "D2", "R3", "R4", "R5", "R6", "P2", "P4", "C6", "R7", "R8", "R9", "A1", "A3", "V1", "D4", "D5", "Q5",
  "R10", "V2", "V3", "Q7", "Q8", "Q11", "D6", "G1", "P5", "P6", "P6b", "Q9", "Q9b",
  // (06/12 : les trois étoiles de 3e, des problèmes de brevet écrits un par un.)
  "Q9c", "Q9d", "Q9e",
  // (24/12 : les prix et les recettes de 6e, écrits un par un.)
  "Q9f"]);
// Les étoiles où répondre au hasard à UNE sorte laisse plus d'une chance sur
// trois de gagner : « Ce que veulent dire les préfixes » (par cœur, quatre
// réponses proposées). Les 4 étoiles tout en choix n'y sont plus : aucune
// erreur n'y est permise (Gwenaël, 05/12).
const DEVINABLES = new Set(["P2"]);
// Les sortes « à côté » d'une étoile, qui n'ont qu'une ou deux questions et
// ne comptent pas dans « une sorte au hasard » : dans « Mes premiers
// repères », la règle à lire (1 question) et les noms des unités (2) — les
// 10 questions choisies par Gwenaël le 07/12/2026 ; l'étoile porte sur les
// repères, qui tombent tous, et ceux-là ne se devinent pas.
// (14/12/2026 : dans « Les relations des bases », l'autre sens — « 1 000 kg
// = … t » — n'a plus qu'une question par « Je tente », choix de Gwenaël.)
const A_COTE = {R1: ["regle", "nom"], P1: ["grand"]};

test("le banc : 200 « Je tente » par étoile — le hasard ne gagne pas, les questions ne reviennent pas trop", () => {
  const bilan = [];
  C.ORDRE_ETOILES.forEach(code => {
    const e = C.etoile(code);
    const vues = {};
    let toutAuHasard = 0;
    let uneSorteAuHasard = 0;
    for (let g = 1; g <= N; g += 1) {
      const s = G.tente(code, {graine: g * 104729 + 13});
      s.forEach(q => { const k = q.cleBase || q.cle; vues[k] = (vues[k] || 0) + 1; });
      const ps = s.map(auHasard);
      toutAuHasard += chance(ps, e.fauxPermis);
      const sortes = [...new Set(s.filter(q => !q.rare && !(A_COTE[code] || []).includes(q.sorteEtoile)).map(q => q.sorteEtoile))];
      uneSorteAuHasard += Math.max(...sortes.map(id => chance(s.map((q, i) => (q.sorteEtoile === id ? ps[i] : 1)), e.fauxPermis)));
    }
    const max = Math.max(...Object.values(vues)) / N;
    bilan.push(`${code} ${Object.keys(vues).length} questions, la plus fréquente ${(100 * max).toFixed(0)} %, tout au hasard ${(100 * toutAuHasard / N).toFixed(2)} %, une sorte au hasard ${(100 * uneSorteAuHasard / N).toFixed(0)} %`);
    // Tout au hasard : moins d'une chance sur cent, pour toutes les étoiles.
    assert.ok(toutAuHasard / N < 0.01, `${code} : tout au hasard, ${(100 * toutAuHasard / N).toFixed(2)} %`);
    // Une sorte au hasard, le reste su : une chance sur trois au plus.
    if (!DEVINABLES.has(code)) assert.ok(uneSorteAuHasard / N <= 0.34, `${code} : une sorte au hasard, ${(100 * uneSorteAuHasard / N).toFixed(0)} %`);
    else assert.ok(uneSorteAuHasard / N > 0.34, `${code} n'est plus devinable : l'ôter de DEVINABLES`);
    // Aucune question dans plus d'un « Je tente » sur six (20 % : la marge du tirage).
    if (!PETITS.has(code)) assert.ok(max <= 0.2, `${code} : une question dans ${(100 * max).toFixed(0)} % des « Je tente »`);
  });
  if (process.env.ETOILES_BILAN) console.log(bilan.join("\n"));
});
