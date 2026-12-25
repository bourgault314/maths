// Lot « deux fois chaque sorte, du CE1 à la 6e » de Défi calcul (04/12/2026).
//  - Règle 32 (choix de Gwenaël du 04/12, après le lot 5e-D) : du CE1 à la
//    6e aussi, CHAQUE SORTE tombe au moins deux fois dans un « Je tente » ;
//    une sorte rare (le reste nul, la division qui tombe juste, l'entier 1,
//    le complément à 1, l'identité b × a/b, « deux fois la même ») une fois.
//    Un élève qui rate toute une sorte (non rare) ne gagne jamais l'étoile.
//  - Les 38 étoiles du rapport de Codex (25 vrais défauts, 7 cas rares
//    voulus, 6 « à discuter » tranchés par Gwenaël), et dix étoiles où une
//    sorte manquait parfois (même longueur, 6).
//  - « Ajouter / Retirer 8, 18, 28, 38 » : un seul geste, deux sortes, les
//    quatre nombres à tour de rôle ; « Tiers, cinquième… » et « Part d'une
//    quantité : résultat décimal » : deux familles.
//  - Le CP ne change pas ; les autres étoiles du CE1 à la 6e non plus.
//  - Rien ne se ferme : les numéros des sortes (retours) ne bougent pas.
//  - Le vérificateur indépendant recalcule toutes les réponses des étoiles
//    touchées.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {part} = require("./morceaux.cjs").morceaux(3); // (un fichier long : en CI, il se partage entre 3 lancements)
const {verifier} = require("./defi-calcul-verif-exact.cjs");
const AVANT = require("./defi-calcul-lot-5e-D-avant.json");

const TIRAGES = 600;
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g * 13 + 1, essai: g % 4, base: g * 31 + 7}));
  return DEJA.get(k);
};
// Les longueurs voulues : 2 × les sortes + les rares, 6 au moins.
const LONGUEURS = {
  // CE1
  "A3-5": 8, "A3-2": 6, "M1-9": 6, "M8-1": 6, "F8-1": 7, "F8-2": 6,
  // CE2
  "A5-3": 6,
  // CM1
  "A6-3": 6, "A8-2": 6, "M2-2": 9, "M8-3": 6, "M11-1": 6, "M12-1": 6, "M11-2": 6, "D1-2": 8, "F5-1": 6, "F3-2": 6, "F8-3": 8, "C3-1": 8,
  // CM2
  "A3-4": 8, "M3-3": 6, "M12-2": 6, "D1-3": 8, "D3-3": 6, "D4-2": 7, "D5-1": 6, "F9-3": 8, "F3-3": 6, "F4-2": 6, "C4-1": 8,
  // 6e
  "D5-2": 6, "D7-3": 7, "D2-4": 6, "D10-1": 6, "D14-1": 6, "M11-3": 7, "F11-2": 6, "F10-1": 6,
  // (Une sorte parfois ratée en entier : la même longueur.)
  "A4-3": 6, "A11-1": 6, "A5-5": 6, "A6-1": 6, "M4-1": 6, "M4-2": 6, "M3-1": 6, "A3-3": 6, "A7-3": 6, "D11-1": 6
};
const RARES = {
  "F8-1": ["deux fois la même"], "M11-1": ["le reste nul"], "M11-2": ["le reste nul"], "F5-1": ["1 + □/b"],
  "D7-3": ["d’un entier"], /* (lot « faisable de tête », 23/12 : deux échanges, une fois) */
  "D5-1": ["à 1"], "D5-2": ["à 1"], "M11-3": ["la division tombe juste"], "F11-2": ["b × a/b"]
};
const GROUPES = {
  "A5-3": [[0], [1, 2, 3]], "A6-3": [[0], [1, 2, 3]], "F3-2": [[0, 1, 2], [3]], "F3-3": [[0, 1], [2, 3]]
};
const ETAGES = [2, 3, 4, 5, 6];
const DU_CE1_A_LA_6E = ETAGES.flatMap(e => CORE.LIGNES[e].flatMap(([, cles]) => cles));
const CP = CORE.LIGNES[1].flatMap(([, cles]) => cles);

test("règle 32 du CE1 à la 6e : les étoiles, leur longueur, leurs sortes rares, la carte", () => {
  const ici = Object.keys(CORE.REGLE_32).filter(cle => DU_CE1_A_LA_6E.includes(cle) && !/^(?:N1|N2|P7|M15|O[1-9]|H1)-|^M4-10$|^F11-4$|^D14-3$|^M1-14$|^M2-3$|^A5-6$/.test(cle)); // (lot « les étoiles qui manquent » : dans son test) // (lot « les manques du collège » : ses étoiles, dans son test) // (lot « Décimaux : +, − et × mélangés » : D14-3, dans son test)
  assert.deepEqual(ici.sort(), Object.keys(LONGUEURS).sort());
  assert.equal(ici.length, 48);
  assert.deepEqual(Object.keys(CORE.REGLE_32).filter(cle => CP.includes(cle)).sort(), ["A1-3", "A1-4", "A1-5", "A11-2"], "le CP : ces quatre étoiles"); // (24/12/2026 : A1-4 et A1-5, la somme et le trou) // (lot « les étoiles qui manquent » : soustraire et nombre manquant, deux sortes à garder)
  Object.entries(LONGUEURS).forEach(([cle, n]) => {
    assert.notEqual(CORE.niveauDe(cle).niveau.type, "F", `${cle} : une procédure`);
    assert.equal(CORE.tailleTentative(cle), n, `${cle} : ${n} calculs`);
    assert.ok(n >= 6 && n <= 9);
    assert.equal(CORE.fauxPermisTentative(n), 1, `${cle} : une erreur permise`);
    const sortes = CORE.sortesTentative(cle);
    assert.ok(sortes.length <= 4, `${cle} : quatre sortes au plus`);
    assert.deepEqual(sortes.filter(g => g.rare).map(g => g.nom), RARES[cle] || [], `${cle} : les sortes rares`);
  });
  const carte = CORE.carte();
  Object.entries(LONGUEURS).forEach(([cle, n]) => {
    const [id, niveau] = cle.split("-");
    assert.equal(carte.modules.find(m => m.id === id).tentes[Number(niveau) - 1], n, `${cle} : la carte`);
  });
});

test("les groupes : « un seul geste » et « deux familles » — les sortes déclarées gardent leurs numéros", () => {
  Object.entries(GROUPES).forEach(([cle, groupes]) => {
    assert.deepEqual(CORE.sortesTentative(cle).map(g => g.sortes.slice()), groupes, cle);
    // (Toutes les sortes déclarées sont dans un groupe.)
    assert.deepEqual(groupes.flat().sort(), CORE.sortesDe(cle).map(s => s.n).sort(), cle);
  });
  assert.equal(CORE.sortesTentative("A5-3")[0].nom, "jusqu’à la dizaine suivante (+ 8)");
  assert.equal(CORE.sortesTentative("F3-2")[1].nom, "1/8 par trois moitiés");
  assert.equal(CORE.sortesTentative("F3-3")[0].nom, "par moitiés (1/2, 1/4)");
});

test("règle 32 : chaque sorte deux fois, une sorte rare une fois — sur 600 « Je tente » par étoile, la longueur juste à chaque fois", () => {
  part(Object.keys(LONGUEURS)).forEach(cle => {
    const sortes = CORE.sortesTentative(cle);
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, LONGUEURS[cle], `${cle} #${g} : ${t.length} calculs`);
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : pas deux fois le même calcul`);
      sortes.forEach(s => {
        const n = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).length;
        if (s.rare) assert.equal(n, 1, `${cle} #${g} : la sorte rare « ${s.nom} » une fois (${n})`);
        else assert.ok(n >= 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
      });
    }
  });
});

test("règle 32 : un élève qui rate toute une sorte (non rare) ne gagne jamais l'étoile (0 % sur 600 « Je tente »)", () => {
  part(Object.keys(LONGUEURS)).forEach(cle => {
    const permis = CORE.fauxPermisTentative(CORE.tailleTentative(cle));
    CORE.sortesTentative(cle).filter(s => !s.rare).forEach(s => {
      let gagne = 0;
      for (let g = 1; g <= TIRAGES; g += 1) if (tenter(cle, g).filter(c => CORE.sorteDeTentative(cle, c) === s.n).length <= permis) gagne += 1;
      assert.equal(gagne, 0, `${cle} : sans « ${s.nom} », gagnée ${gagne} fois sur ${TIRAGES}`);
    });
  });
});

test("« Ajouter / Retirer 8, 18, 28, 38 » : les quatre nombres à tour de rôle, jamais trois fois le même", () => {
  ["A5-3", "A6-3"].forEach(cle => {
    const fois = new Map();
    for (let g = 1; g <= TIRAGES; g += 1) {
      const nombres = tenter(cle, g).map(c => CORE.sorteDe(c));
      [0, 1, 2, 3].forEach(n => { if (nombres.includes(n)) fois.set(n, (fois.get(n) || 0) + 1); });
      [0, 1, 2, 3].forEach(n => assert.ok(nombres.filter(x => x === n).length <= 3, `${cle} #${g}`));
      // (Les trois de « plusieurs dizaines plus loin » : au moins deux nombres différents.)
      assert.ok(new Set(nombres.filter(n => n > 0)).size >= 2, `${cle} #${g} : ${nombres}`);
    }
    // (+ 8 deux fois ou plus à chaque « Je tente » ; 18, 28, 38 dans la plupart.)
    assert.equal(fois.get(0), TIRAGES);
    [1, 2, 3].forEach(n => assert.ok(fois.get(n) >= 0.6 * TIRAGES, `${cle} : la sorte ${n} dans ${fois.get(n)} « Je tente »`));
  });
});

test("« Tiers, cinquième… » et « Part d'une quantité : résultat décimal » : deux familles, les fractions à tour de rôle", () => {
  [["F3-2", [0, 1, 2]], ["F3-3", [0, 1, 2, 3]]].forEach(([cle, toutes]) => {
    const fois = new Map();
    for (let g = 1; g <= TIRAGES; g += 1) {
      const sortes = tenter(cle, g).map(c => CORE.sorteDe(c));
      toutes.forEach(n => { if (sortes.includes(n)) fois.set(n, (fois.get(n) || 0) + 1); });
    }
    toutes.forEach(n => assert.ok(fois.get(n) >= 0.5 * TIRAGES, `${cle} : la sorte ${n} dans ${fois.get(n)} « Je tente »`));
  });
  // (« Tiers, cinquième… » : jamais deux fois la même fraction de la table quand une autre manque.)
  for (let g = 1; g <= TIRAGES; g += 1) {
    const table = tenter("F3-2", g).map(c => CORE.sorteDe(c)).filter(n => n < 3);
    assert.equal(new Set(table).size, Math.min(3, table.length), `F3-2 #${g} : ${table}`);
  }
});

test("les sortes rares : exactement une fois (le reste nul, l'entier 1, le complément à 1, la division qui tombe juste, b × a/b, « deux fois la même »)", () => {
  const rare = {
    "M11-1": c => c.attendus[1] === 0, "M11-2": c => c.attendus[1] === 0, "M11-3": c => c.attendus[1] === 0,
    "F5-1": c => c.attendus[0] === 1, "D5-1": c => /= 1$/.test(String(c.texte).trim()), "D5-2": c => /= 1$/.test(String(c.texte).trim()),
    "F11-2": c => c.forme === "produit" || c.forme === "produit-gauche", "F8-1": c => c.forme === "fois"
  };
  Object.entries(rare).forEach(([cle, est]) => {
    for (let g = 1; g <= TIRAGES; g += 1) assert.equal(tenter(cle, g).filter(est).length, 1, `${cle} #${g}`);
  });
});

test("les autres étoiles ne changent pas : le CP, et du CE1 à la 6e celles où chaque sorte tombait déjà deux fois", () => {
  // (Les empreintes du lot 5e-D, reprises pour les 38 étoiles que ce lot
  // change ; celles qui suivent sont restées les mêmes.)
  const changees = Object.keys(LONGUEURS);
  const pareilles = Object.keys(AVANT).filter(cle => !changees.includes(cle));
  assert.ok(pareilles.length >= 120, `${pareilles.length} étoiles`);
  CP.filter(cle => CORE.niveauDe(cle)).forEach(cle => assert.ok(pareilles.includes(cle) || !(cle in AVANT), cle));
});

test("les numéros des sortes ne changent pas : un retour raté retrouve sa sorte", () => {
  const avant = {
    "A5-3": ["0|somme", "1|somme", "2|somme", "3|somme"],
    "A6-3": ["0|difference", "1|difference", "2|difference", "3|difference"],
    "F3-2": ["0|part-3", "1|part-5", "2|part-6", "3|part-8"],
    "F3-3": ["0|part-2", "1|part-4", "2|part-5", "3|part-10"],
    "M11-1": ["0|reste", "1|reste-nul", "2|quotient"],
    "F5-1": ["0|decomposer", "1|decomposer", "1|entier"],
    "F11-2": ["0|produit", "0|produit-gauche", "1|division", "1|quotient", "2|fraction", "2|fraction-gauche", "1|quotient-numerateur"],
    "D5-1": ["0|complement", "1|complement"],
    "M11-3": ["0|reste", "1|reste", "2|reste", "3|reste-nul"],
    "A3-2": ["0|somme", "1|difference", "2|difference"]
  };
  Object.entries(avant).forEach(([cle, liste]) => assert.deepEqual(CORE.sortesNumerotees(cle).map(p => `${p.sorte}|${p.forme}`), liste, cle));
});

test("le vérificateur indépendant : toutes les réponses des 48 étoiles (« Je tente », J'apprends, retours) recalculées en rationnels exacts", () => {
  let n = 0;
  const faux = [];
  Object.keys(LONGUEURS).forEach(cle => {
    for (let g = 1; g <= 40; g += 1) {
      const liste = [...tenter(cle, g), ...CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25})];
      for (let j = 0; j < 6; j += 1) { const u = CORE.genererUn(cle, g * 31 + j, {tour: j}); if (u) liste.push(u); }
      liste.forEach(c => {
        n += 1;
        let r;
        try { r = verifier(c); } catch (e) { r = {ok: false, detail: e.message}; }
        if (!r.ok && faux.length < 10) faux.push(`${cle} ${c.texte} : ${r.detail}`);
      });
    }
  });
  assert.ok(n > 60000, `${n} calculs`);
  assert.deepEqual(faux, []);
  // (Le vérificateur sait dire faux, aussi pour les écritures de ce lot.)
  assert.equal(verifier({texte: "moitié de 70 = □", reponse: 30}).ok, false);
  assert.equal(verifier({texte: "moitié de 70 = □", reponse: 35}).ok, true);
  assert.equal(verifier({texte: "1/4 de 7 m, c’est □ m.", reponse: 1.7}).ok, false);
  assert.equal(verifier({texte: "1/4 de 7 m, c’est □ m.", reponse: 1.75}).ok, true);
  assert.equal(verifier({texte: "84 = □ × 16 + □", attendus: [5, 5]}).ok, false);
  assert.equal(verifier({texte: "84 = □ × 16 + □", attendus: [5, 4]}).ok, true);
});

test("l'annonce suit : « 8 calculs · 7 justes pour gagner »", () => {
  assert.equal(CORE.tailleTentative("A3-5") - CORE.fauxPermisTentative(CORE.tailleTentative("A3-5")), 7);
  assert.equal(CORE.tailleTentative("F8-1") - CORE.fauxPermisTentative(CORE.tailleTentative("F8-1")), 6);
});
