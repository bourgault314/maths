// Défi conversions — les étoiles (lot 2 de la reprise, 05/12/2026).
//
// La table des 64 étoiles (conversions_carte.js) et les trois tirages de
// conversions_generateurs.js : « Je tente », un retour, « À toi ».
//   node --test tests/defi-conversions-etoiles.test.mjs
// Le grand banc (200 « Je tente » par étoile, la variété mesurée) est à
// part : tests/defi-conversions-etoiles-banc.test.mjs.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const C = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");

const GRAINES = Number(process.env.ETOILES_GRAINES || 25);
const nomDe = ids => ids.join("+");
// La réponse attendue, sous la forme que `verifier` reçoit.
function bonneSaisie(q) {
  if (q.forme === "qcm" || q.forme === "vrai-faux") return q.bon;
  if (q.forme === "associer") return q.bonnes;
  if (q.forme === "ranger") return q.ordre;
  if (q.forme === "plusieurs") return q.bons;
  return q.reponse;
}

test("la carte : 64 étoiles, des codes et des rangs définitifs", () => {
  assert.equal(C.ETOILES.length, 64);
  assert.equal(C.ORDRE_ETOILES.length, 64);
  assert.deepEqual(C.ETOILES.map(e => e.rang).sort((a, b) => a - b), Array.from({length: 64}, (_, i) => i + 1));
  assert.equal(new Set(C.ETOILES.map(e => e.code)).size, 64);
  // Les 54 premières gardent le code et le rang de leur étape.
  C.ETAPES.forEach(etape => {
    const e = C.etoile(etape.code);
    assert.ok(e, etape.code);
    assert.equal(e.rang, etape.rang, etape.code);
    assert.equal(e.etape, etape.code);
    assert.equal(e.palier, etape.palier);
  });
  // Les cinq neuves : rangs 55 à 59, dans l'ordre où elles ont été créées ;
  // puis les trois étoiles de 3e (06/12), rangs 60 à 62, le plan (63) et
  // les prix et quantités (24/12, rang 64).
  assert.deepEqual(C.ETOILES.filter(e => e.rang > 54).map(e => `${e.rang}:${e.code}:${e.etape}`),
    ["55:Q2b:Q2", "56:C9b:C9", "57:D3b:D3", "58:P6b:P6", "59:Q9b:Q9", "60:Q9c:Q9", "61:Q9d:Q9", "62:Q9e:Q9", "63:Q11b:Q11", "64:Q9f:Q9"]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(n => C.etoilesDuPalier(n).length), [10, 17, 11, 8, 8, 10]);
  // La seconde moitié d'une étape est juste après la première.
  // (06/12 : Q11b est dans la ceinture d'avant, mais la liste de l'étape commence par Q11.)
  assert.deepEqual(C.etoilesDeLEtape("Q11").map(e => e.code), ["Q11", "Q11b"]);
  assert.deepEqual([C.etoile("Q11b").palier, C.etoile("Q11").palier, C.etape("Q11").palier], [4, 5, 5]);
  ["Q2", "C9", "D3", "P6", "Q9"].forEach(code => {
    const i = C.ORDRE_ETOILES.indexOf(code);
    assert.equal(C.ORDRE_ETOILES[i + 1], `${code}b`, code);
    // (06/12 : l’étape Q9 porte aussi les trois étoiles de 3e ; 24/12 : les prix, en 6e.)
    assert.deepEqual(C.etoilesDeLEtape(code).map(e => e.code), code === "Q9" ? ["Q9", "Q9f", "Q9b", "Q9c", "Q9d", "Q9e"] : [code, `${code}b`]);
  });
  // Les lignes d'une ceinture reprennent toutes ses étoiles.
  [1, 2, 3, 4, 5, 6].forEach(n => {
    assert.deepEqual(C.lignesDuPalier(n).flatMap(l => l.etoiles.map(e => e.code)), C.etoilesDuPalier(n).map(e => e.code));
  });
  C.ETOILES.forEach(e => {
    assert.ok(e.nom && e.nomCourt, e.code);
    assert.ok(e.sortes.length >= 1 && e.sortes.length <= 4, `${e.code} : 4 sortes au plus`);
    assert.ok(e.questions >= C.TENTE.minimum && e.questions <= Math.max(C.TENTE.maximum, C.TENTE.coeurMaximum), `${e.code} : ${e.questions} questions`);
    // Une erreur permise ; aucune dans les 4 étoiles tout en choix (Gwenaël, 05/12).
    assert.equal(e.fauxPermis, e.toutChoix ? 0 : 1, e.code);
  });
});

test("chaque sorte d'une étape est dans une étoile, une seule fois", () => {
  C.ETAPES.forEach(etape => {
    const ids = G.sortes(etape.code, {toutes: true}).map(s => s.id);
    const vues = {};
    C.etoilesDeLEtape(etape.code).forEach(e => {
      [...e.sortes.flat(), ...e.rares.filter(r => !r.includes(".")), ...e.hors].forEach(id => {
        assert.ok(ids.includes(id), `${e.code} : la sorte « ${id} » n'existe pas`);
        vues[id] = (vues[id] || 0) + 1;
      });
      e.trois.forEach(nom => assert.ok(e.sortes.some(g => nomDe(g) === nom), `${e.code} : trois « ${nom} »`));
      // Un cas rare pris à une autre étape : une étoile d'avant, de la même ligne.
      e.rares.filter(r => r.includes(".")).forEach(r => {
        const [autre, id] = r.split(".");
        assert.ok(G.sortes(autre).some(s => s.id === id), `${e.code} : ${r}`);
        assert.equal(C.etape(autre).famille, e.famille, `${e.code} : ${r}, même ligne`);
        assert.ok(C.ORDRE_ETOILES.indexOf(autre) < C.ORDRE_ETOILES.indexOf(e.code), `${e.code} : ${r}, avant`);
      });
    });
    ids.forEach(id => assert.equal(vues[id], 1, `${etape.code} : la sorte « ${id} »`));
  });
});

test("« Je tente » : la longueur, chaque sorte, les rares, pas de doublon, la variété", () => {
  C.ETOILES.forEach(e => {
    const toutChoix = {};
    for (let g = 1; g <= GRAINES; g += 1) {
      const graine = g * 104729 + 13;
      const s = G.tente(e.code, {graine});
      const ou = `${e.code} graine ${graine}`;
      assert.equal(s.length, e.questions, `${ou} : la longueur`);
      assert.deepEqual(s.map(q => q.place), s.map((_, i) => i + 1), ou);
      s.forEach(q => assert.equal(q.etoile, e.code, ou));
      // Même graine, même « Je tente ».
      if (g === 1) assert.deepEqual(G.tente(e.code, {graine}).map(q => q.cle), s.map(q => q.cle), `${ou} : même graine`);
      const bases = s.map(q => q.cleBase || q.cle);
      assert.equal(new Set(bases).size, bases.length, `${ou} : deux fois la même question`);
      const compte = {};
      s.forEach(q => { compte[q.sorteEtoile] = (compte[q.sorteEtoile] || 0) + 1; });
      if (e.parCoeur) {
        e.sortes.forEach(grp => assert.ok(compte[nomDe(grp)] >= 1, `${ou} : la sorte ${nomDe(grp)}`));
      } else {
        e.sortes.forEach(grp => assert.ok(compte[nomDe(grp)] >= (e.trois.includes(nomDe(grp)) ? 3 : 2), `${ou} : la sorte ${nomDe(grp)}, ${compte[nomDe(grp)] || 0} fois`));
        e.rares.forEach(r => assert.equal(compte[r], e.doubles.includes(r) ? 2 : 1, `${ou} : le cas rare ${r}`));
      }
      // Jamais une sorte « hors » (deux choix), jamais deux choix (sauf R9).
      s.forEach(q => {
        const id = G.sorte(q).id;
        if (q.code === e.etape) assert.ok(!e.hors.includes(id), `${ou} : la sorte ${id} n'est jamais posée`);
        if (e.code !== "R9") assert.notEqual(G.choixDe(q), 2, `${ou} : une question à deux choix « ${q.texte} »`);
        (toutChoix[q.sorteEtoile] = toutChoix[q.sorteEtoile] || []).push(G.choixDe(q) > 0);
      });
      // Jamais plus de la moitié des questions avec la même règle de lecture.
      const regles = {};
      s.forEach(q => { const r = G.regleDe(q); if (r) regles[r] = (regles[r] || 0) + 1; });
      Object.entries(regles).forEach(([r, n]) => assert.ok(n <= Math.floor(s.length / 2), `${ou} : ${n} fois « ${r} »`));
      // Pas deux réponses égales à la suite ; pas trois fois de suite la même sorte.
      // (Sauf si une même réponse revient dans plus d'une question sur deux :
      // « 1 » dans les repères de masse, 1 g, 1 kg, 1 t.)
      const reponses = {};
      s.forEach(q => { reponses[String(q.reponse)] = (reponses[String(q.reponse)] || 0) + 1; });
      const evitable = Math.max(...Object.values(reponses)) <= Math.ceil(s.length / 2);
      for (let i = 1; i < s.length; i += 1) {
        if (evitable) assert.notEqual(String(s[i].reponse), String(s[i - 1].reponse), `${ou} : deux réponses égales de suite`);
        const meme = i > 1 && s[i].sorteEtoile === s[i - 1].sorteEtoile && s[i].sorteEtoile === s[i - 2].sorteEtoile;
        if (!e.parCoeur && e.sortes.length > 1 && compte[s[i].sorteEtoile] <= Math.ceil(s.length / 2)) assert.ok(!meme, `${ou} : un bloc de la sorte ${s[i].sorteEtoile}`);
      }
      // La bonne réponse est acceptée, la correction existe.
      s.forEach(q => {
        assert.equal(G.verifier(q, bonneSaisie(q)).juste, true, `${ou} : « ${q.texte} »`);
        assert.ok(q.resume || q.correction.length, `${ou} : sans correction`);
      });
      // Par cœur : autant de faits différents que l'étoile en a à savoir
      // (« relier » en demande trois d'un coup).
      if (e.parCoeur) {
        const faits = new Set(s.flatMap(q => G.faitsDe(q)));
        assert.ok(faits.size >= Math.min(s.length, e.parCoeur), `${ou} : ${faits.size} faits différents`);
      }
    }
    // `trois` dit vrai : les sortes tout en choix, et elles seules.
    if (!e.parCoeur && !e.toutChoix) {
      e.sortes.forEach(grp => {
        const t = toutChoix[nomDe(grp)] || [];
        assert.equal(t.length > 0 && t.every(Boolean), e.trois.includes(nomDe(grp)), `${e.code} : la sorte ${nomDe(grp)} ${t.every(Boolean) ? "n'a que des" : "a d'autres"} questions (que) à choix`);
      });
    }
    if (e.toutChoix) Object.values(toutChoix).forEach(t => assert.ok(t.every(Boolean), `${e.code} : tout en choix`));
  });
});

test("un retour : une question, les sortes à tour de rôle, une autre après un raté", () => {
  // (Les étoiles par cœur : une question par fait, test à part plus bas.)
  C.ETOILES.filter(e => !e.parCoeur).forEach(e => {
    const vues = new Set();
    const tours = 2 * e.sortes.length + e.rares.length;
    for (let numero = 0; numero < 2 * tours; numero += 1) {
      const s = G.retour(e.code, {numero, graine: 77 + numero});
      const ou = `${e.code} retour ${numero}`;
      assert.equal(s.length, e.toutChoix ? 2 : 1, `${ou} : le nombre de questions`);
      if (s.length === 2) assert.notEqual(s[0].cleBase || s[0].cle, s[1].cleBase || s[1].cle, ou);
      s.forEach(q => {
        vues.add(q.sorteEtoile);
        assert.equal(q.etoile, e.code);
        if (e.code !== "R9") assert.notEqual(G.choixDe(q), 2, `${ou} : deux choix`);
        assert.equal(G.verifier(q, bonneSaisie(q)).juste, true, `${ou} : « ${q.texte} »`);
        // Après un raté : la même sorte, une autre question, une autre réponse.
        const [q2] = G.retour(e.code, {numero, graine: 77 + numero, sorteRatee: q.sorteEtoile, reponseRatee: String(q.reponse), exclure: [q.cle, q.cleBase || q.cle]});
        assert.ok(q2, `${ou} : rien après un raté`);
        assert.notEqual(q2.cleBase || q2.cle, q.cleBase || q.cle, `${ou} : la même question après un raté`);
        // (Un cas rare peut n'avoir qu'une question : une autre sorte la remplace.)
        // (Lot 4 : une sorte dont toutes les réponses valent celle qui vient
        // d'être corrigée laisse sa place : la correction ne donne pas la suite.)
        if (!q.rare && q2.sorteEtoile !== q.sorteEtoile) assert.notEqual(String(q2.reponse), String(q.reponse), `${ou} : la sorte après un raté`);
      });
    }
    // En deux tours complets, toutes les sortes et tous les cas rares sont passés.
    e.sortes.forEach(grp => assert.ok(vues.has(nomDe(grp)), `${e.code} : la sorte ${nomDe(grp)} ne revient jamais`));
    e.rares.forEach(r => assert.ok(vues.has(r), `${e.code} : le cas rare ${r} ne revient jamais`));
  });
});

test("le retour d'une étoile par cœur : une question par fait, tous les faits repassent", () => {
  // (Choix de Gwenaël du 06/12/2026.) Le nombre de retours pour revoir tous
  // les faits de l'étoile, au pire : écrit ici à part, étoile par étoile.
  const RETOURS = {R1: 6, P1: 1, R3: 2, R4: 2, R5: 2, P2: 4, P3: 3, P4: 3, R8: 2, R10: 2};
  const vrai = f => !f.startsWith("q:");
  const coeur = C.ETOILES.filter(e => e.parCoeur);
  assert.deepEqual(coeur.map(e => e.code).sort(), Object.keys(RETOURS).sort());
  coeur.forEach(e => {
    const univers = new Set();
    for (let g = 1; g <= 200; g += 1) G.tente(e.code, {graine: g * 31}).forEach(q => G.faitsDe(q).filter(vrai).forEach(f => univers.add(f)));
    for (let essai = 0; essai < 30; essai += 1) {
      const vus = new Set();
      const sortes = new Set();
      let n = 0;
      for (; n < 8 && [...univers].some(f => !vus.has(f)); n += 1) {
        const s = G.retour(e.code, {numero: n, graine: essai * 7919 + n * 104729});
        const ou = `${e.code} essai ${essai} retour ${n}`;
        assert.ok(s.length >= 2 && s.length <= e.parCoeur + 1, `${ou} : ${s.length} questions`);
        assert.equal(new Set(s.map(q => q.cleBase || q.cle)).size, s.length, `${ou} : deux fois la même question`);
        // Un fait n'est demandé qu'une fois par retour (une question qui en
        // associe trois peut en redire un).
        s.forEach(q => {
          assert.equal(q.etoile, e.code);
          assert.equal(G.verifier(q, bonneSaisie(q)).juste, true, `${ou} : « ${q.texte} »`);
          sortes.add(q.sorteEtoile);
          G.faitsDe(q).filter(vrai).forEach(f => vus.add(f));
          // Après un raté : une autre question.
          const [q2] = G.retour(e.code, {numero: n, graine: 5 + n, sorteRatee: q.sorteEtoile, reponseRatee: String(q.reponse), exclure: [q.cle, q.cleBase || q.cle]});
          assert.ok(q2 && (q2.cleBase || q2.cle) !== (q.cleBase || q.cle), `${ou} : rien de neuf après un raté`);
        });
      }
      assert.ok(n <= RETOURS[e.code], `${e.code} : ${n} retours pour revoir tous ses faits (${RETOURS[e.code]} au plus)`);
      if (essai === 0) e.sortes.concat(e.rares.map(r => [r])).forEach(grp => assert.ok(sortes.has(nomDe(grp)) || n < 2, `${e.code} : la sorte ${nomDe(grp)} ne revient pas`));
    }
  });
});

test("« À toi » : toutes les sortes de l'étoile dans les premières questions, et rien d'une autre étoile", () => {
  C.ETOILES.forEach(e => {
    [3, 41].forEach(graine => {
      const s = G.apprends(e.code, {graine});
      const ou = `${e.code} graine ${graine}`;
      assert.ok(s.length >= 9, `${ou} : ${s.length} questions`);
      const miennes = new Set([...e.sortes.flat(), ...e.rares.filter(r => !r.includes(".")), ...e.hors]);
      s.forEach(q => {
        assert.equal(q.code, e.etape, ou);
        assert.ok(miennes.has(G.sorte(q).id), `${ou} : la sorte ${G.sorte(q).id} est d'une autre étoile`);
      });
      const tete = new Set(s.slice(0, 9).map(q => G.sorte(q).id));
      G.sortes(e.etape, {toutes: true}).filter(r => miennes.has(r.id) && !r.fait).forEach(r => assert.ok(tete.has(r.id), `${ou} : la sorte ${r.id} absente des 9 premières`));
      // Une étoile coupée : ses premières questions montent.
      if (C.etoilesDeLEtape(e.etape).length > 1) {
        for (let i = 1; i < Math.min(9, s.length); i += 1) assert.ok(s[i].degre >= s[i - 1].degre, `${ou} : la tête monte`);
      }
    });
  });
});

test("une étoile inconnue : rien", () => {
  assert.deepEqual(G.tente("Z9"), []);
  assert.deepEqual(G.retour("Z9"), []);
  assert.deepEqual(G.apprends("Z9"), []);
  assert.equal(C.etoile("Z9"), null);
});
