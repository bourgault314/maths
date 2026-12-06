// Défi conversions — lot 4 (05/12/2026) : l'audit « peut-on répondre sans
// savoir ? » de Codex. Ce que l'audit a trouvé ne revient pas :
//   - la règle graduée : le plus petit choix ne gagne plus à coup sûr ;
//   - « proche de… » : le choix du milieu non plus ;
//   - les deux sortes d'un groupe sont posées toutes les deux ;
//   - après un retour raté, la 2e question n'a pas la réponse corrigée ;
//   - la masse de l'eau : recopier le nombre ne suffit plus.
//   node --test tests/defi-conversions-lot4-audit.test.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const C = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");

const nombre = t => Number(String(t).replace(/[^\d,]/g, "").replace(",", "."));
const part = (code, garder, gagne) => {
  let vues = 0;
  let prises = 0;
  for (let g = 1; g <= 600; g += 1) G.tente(code, {graine: g}).filter(garder).forEach(q => { vues += 1; if (gagne(q)) prises += 1; });
  assert.ok(vues >= 100, `${code} : ${vues} questions seulement`);
  return prises / vues;
};

test("la règle graduée : le plus petit des trois choix ne gagne plus à coup sûr", () => {
  const p = part("R1", q => q.donnees && q.donnees.type === "regle", q => Math.min(...q.choix.map(Number)) === Number(q.choix[q.bon]));
  assert.ok(p > 0.3 && p < 0.7, `le plus petit gagne ${Math.round(100 * p)} %`);
});

test("« proche de… » : le choix du milieu ne gagne plus à coup sûr", () => {
  const p = part("R7", q => /proche de/.test(q.texte), q => {
    const v = q.choix.map(nombreAvecUnite).sort((a, b) => a - b);
    return v[1] === nombreAvecUnite(q.choix[q.bon]);
  });
  assert.ok(p < 0.6, `le milieu gagne ${Math.round(100 * p)} %`);
});
// (« 3 000 L », « 30 cL » : dans une même question, les trois choix ont la même unité.)
function nombreAvecUnite(t) { return nombre(t); }

test("un groupe de deux sortes : les deux sont posées dans « Je tente »", () => {
  C.ETOILES.filter(e => e.sortes.some(grp => grp.length > 1)).forEach(e => {
    const vues = new Set();
    for (let g = 1; g <= 60; g += 1) G.tente(e.code, {graine: g}).forEach(q => vues.add(G.sorte(q).id));
    e.sortes.filter(grp => grp.length > 1).flat().forEach(id => assert.ok(vues.has(id), `${e.code} : la sorte ${id} n'est jamais posée`));
  });
});

test("après un retour raté, la deuxième question n'a pas la réponse qui vient d'être corrigée", () => {
  C.ETOILES.forEach(e => {
    for (let numero = 0; numero < 12; numero += 1) {
      G.retour(e.code, {numero, graine: 5 + numero}).forEach(q => {
        if (q.rare || Array.isArray(q.reponse)) return;
        const [q2] = G.retour(e.code, {numero, graine: 5 + numero, sorteRatee: q.sorteEtoile, reponseRatee: String(q.reponse), exclure: [q.cle, q.cleBase || q.cle]});
        if (!q2 || q2.sorteEtoile === q.sorteEtoile) return;
        assert.notEqual(String(q2.reponse), String(q.reponse), `${e.code} retour ${numero} : « ${q.texte} » puis « ${q2.texte} »`);
      });
    }
  });
  // Le cas de l'audit : « 1 cm² est … de 1 dm² », puis « 1 dm² est … de 1 m² ».
  for (let numero = 0; numero < 12; numero += 1) {
    G.retour("A3", {numero, graine: 9}).filter(q => /centième/.test(String(q.reponse))).forEach(q => {
      const [q2] = G.retour("A3", {numero, graine: 9, sorteRatee: q.sorteEtoile, reponseRatee: String(q.reponse), exclure: [q.cle]});
      assert.notEqual(String(q2.reponse), String(q.reponse), `« ${q.texte} » puis « ${q2.texte} »`);
    });
  }
});

test("la masse de l'eau : recopier le nombre de l'énoncé ne gagne plus trois fois sur quatre", () => {
  const p = part("V3", q => q.sorteV3 === "eau", q => {
    const m = q.texte.replace(/[   ]/g, "").match(/[\d,]+/);
    return m && m[0] === String(q.reponse);
  });
  assert.ok(p < 0.6, `recopier gagne ${Math.round(100 * p)} %`);
});

test("les retours : toutes les sortes et tous les cas rares d'une étoile sont vus une fois en six retours au plus", () => {
  // (Choix de Gwenaël du 05/12 : une question par retour, mais les cas rares
  // passent après le premier tour des sortes. Six retours : deux mois.)
  C.ETOILES.forEach(e => {
    const attendues = e.sortes.map(grp => grp.join("+")).concat(e.rares);
    const vues = new Set();
    for (let numero = 0; numero < 6; numero += 1) G.retour(e.code, {numero, graine: 3 + numero}).forEach(q => vues.add(q.sorteEtoile));
    attendues.forEach(s => assert.ok(vues.has(s), `${e.code} : ${s} n'est pas revenue en six retours`));
  });
});

test("la décomposition : une fois sur deux, recopier un chiffre de la mesure ne suffit plus", () => {
  let vues = 0;
  let dures = 0;
  for (let g = 1; g <= 600; g += 1) {
    G.tente("C5", {graine: g}).filter(q => q.donnees && q.donnees.type === "decomp").forEach(q => {
      vues += 1;
      assert.equal(G.verifier(q, String(q.reponse)).juste, true, q.texte);
      if (!q.donnees.dur) return;
      dures += 1;
      assert.ok(String(q.reponse).length === 2, `${q.texte} : ${q.reponse}`);
      if (q.donnees.dur === "petite") assert.equal(G.verifier(q, q.donnees.chiffre).erreur, 6, q.texte);
    });
  }
  assert.ok(vues >= 100 && dures / vues > 0.35 && dures / vues < 0.65, `${dures} dures sur ${vues}`);
});

test("le retour complet : une question de chaque sorte et de chaque cas rare, à partir de la boîte d'une semaine", () => {
  const P = require("../outils/conversions/defi_conversions_parcours.js");
  C.ETOILES.forEach(e => {
    const attendues = e.sortes.map(grp => grp.join("+")).concat(e.rares);
    const s = G.retour(e.code, {numero: 2, graine: 11, complet: true});
    // (Une étoile par cœur : une question par fait, à chaque retour.)
    if (e.parCoeur) { assert.ok(s.length >= 2 && s.length <= e.parCoeur + 1, e.code); return; }
    if (attendues.length <= (e.toutChoix ? 2 : 1)) { assert.equal(s.length, e.toutChoix ? 2 : 1, e.code); return; }
    assert.deepEqual(s.map(q => q.sorteEtoile).sort(), attendues.slice().sort(), `${e.code} : une question par sorte`);
    assert.equal(new Set(s.map(q => q.cleBase || q.cle)).size, s.length, `${e.code} : deux fois la même question`);
    s.forEach(q => assert.equal(q.etoile, e.code));
  });
  // Le parcours dit quand : à chaque retour, dès le lendemain (lot « réglage
  // des retours », 06/12/2026, après l'étude sur élèves simulés ; avant :
  // à partir de la boîte d'une semaine).
  let p = P.creer();
  p = P.gagner(p, "P1", "2026-11-01", {parTente: false}).parcours;
  assert.equal(P.SEUILS.boites.complet, 2);
  assert.equal(P.paquetDuJour(p, "2026-11-02").paquet[0].complet, true);
  p = P.noterRetour(p, "P1", "juste", "2026-11-02");
  assert.equal(P.paquetDuJour(p, "2026-11-05").paquet[0].complet, true);
  // Le paquet du jour : 30 (choix de Gwenaël du 06/12/2026, « paquet plus long »).
  assert.equal(P.SEUILS.questions, 30);
});
