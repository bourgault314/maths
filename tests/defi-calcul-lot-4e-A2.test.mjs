// Lot 4e-A2 de Défi calcul (05/12/2026) : la deuxième ligne de « La 4e »
// (toujours cachée), « Fractions : × et ÷ » — sept étoiles construites dans
// les modules F7, F12, F13 et F15 réservés à leur taille (F7-2 et F15-2
// restent en réserve) : aucune donnée d'élève ne change.
//  - Choix de Gwenaël du 05/12 : les sept aides de la planche (la chaîne
//    de fractions : la table, le carré unité, les paquets, l'unité coupée,
//    la barre, l'escalier) ; une fraction négative, un calcul par « Je
//    tente », dans « Fraction × fraction », « Diviser par une fraction » et
//    « Deux opérations », le « − » dans la case du haut ; la fraction
//    irréductible exigée dans les deux étoiles « Simplifier » — une
//    fraction juste mais encore simplifiable est refusée sans compter
//    (« Encore simplifiable »), ailleurs une fraction égale est juste.
//  - Les règles de construction 0 à 39 dès la construction : chaque sorte
//    deux fois (règle 32), rien qui se devine (règles 26 et 37), le mauvais
//    ordre qui piège (règle 27), aucun calcul dans plus d'un « Je tente »
//    sur six (règles 38 et 39), toutes les réponses recalculées par le
//    vérificateur indépendant, jamais de barre oblique dans un dessin.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
// (Lot « les manques du collège » : dix étoiles neuves glissées dans les lignes du CM2 à la 4e ; l'ordre d'avant se lit sans elles.)
const MANQUES = new Set(["N2-1", "N1-1", "N2-2", "P7-1", "F11-4", "M15-1", "N1-2", "N1-3", "P7-2", "N1-4"]);
const sansManques = ordre => ordre.filter(cle => !CORE.NEUVES_EM.includes(cle) && !CORE.NEUVES_MO.includes(cle) && !CORE.NEUVES_PB.includes(cle) && !MANQUES.has(cle));
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const TIRAGES = 600;
const ETOILES = ["F7-1", "F12-1", "F12-2", "F13-1", "F13-2", "F13-3", "F15-1"];
const NOMS = ["Simplifier une fraction", "Fraction × fraction", "Multiplier des fractions en simplifiant", "L’inverse", "Diviser par un demi, un quart…", "Diviser des fractions", "Deux opérations sur les fractions"];
const LONGUEURS = {"F7-1": 6, "F12-1": 6, "F12-2": 6, "F13-1": 8, "F13-2": 6, "F13-3": 6, "F15-1": 8};
const SIGNEES = ["F12-1", "F13-3", "F15-1"];
const IRREDUCTIBLES = ["F7-1", "F12-2"];
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g * 13 + 1, essai: g % 4, base: g * 31 + 7}));
  return DEJA.get(k);
};
// Tous les calculs d'une étoile, pris dans ses tirages.
function tous(cle, n = 40) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  niveau.imposes.forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}
const fiche = id => CORE.MODULES.find(m => m.id === id);
const imposé = (cle, texte) => CORE.niveauDe(cle).niveau.imposes.find(c => espaces(c.texte) === texte);
const negative = c => Boolean(c.donnees && c.donnees.signe);

// ------------------------------------------------------------- la ligne

test("« La 4e » : la ligne « Fractions : × et ÷ » après « Relatifs : × et ÷ », sept étoiles, palier 8 ; F7-2 et F15-2 en réserve", () => {
  assert.deepEqual(CORE.LIGNES[8].map(([nom]) => espaces(nom)), ["Relatifs : × et ÷", "Fractions : × et ÷", "Puissances", "Puissances de 10 et racines", "Pourcentages et proportionnalité", "Calcul littéral et équations", "Mots et problèmes"]); // (lot 4e-B1 : deux lignes après ; lot 4e-B2 : deux de plus)
  assert.deepEqual([...CORE.LIGNES[8][1][1]], [...ETOILES, "F15-2", "N1-4"]); // (lot « les manques du collège » : « Comparer des rationnels » au bout) // (lot « compléter le cycle 4 » : « Les quatre opérations sur les fractions » au bout)
  assert.deepEqual(sansManques(CORE.ORDRE).slice(-99, -92) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première », B : huit de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */ /* (lot « la seconde complète » : sept de plus au bout) */ /* (lot « la seconde » : seize de plus au bout) */, ETOILES); // (lot 4e-B1 : huit de plus après ; lot 4e-B2 : onze de plus) // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : treize étoiles de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  ETOILES.forEach((cle, i) => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, 8, cle);
    assert.equal(niveau.type, "P", cle);
    assert.equal(espaces(CORE.nomCompetence(module.id, niveau.n)), NOMS[i], cle);
  });
  // (Les modules gardent leur taille réservée : aucun rang ne bouge.)
  [["F7", 2, 0], ["F12", 2, 0], ["F13", 3, 0], ["F15", 3, 0]] /* (lot 3e-B : F15-3 construite) */ /* (lot CP « Jusqu'à 20 » : F15-3 réservée, « Fractions : les signes partout ») */ /* (lot « compléter le cycle 4 » : F15-2 construite) */ /* (lot 3e-A : F7-2 construite) */.forEach(([id, n, r]) => {
    assert.equal(fiche(id).niveaux.length, n, id);
    assert.equal(fiche(id).enReserve || 0, r, id);
  });
  assert.equal(CORE.carte().modules.find(m => m.id === "F7").niveaux, 2);
  assert.equal(CORE.carte().modules.find(m => m.id === "F15").niveaux, 3); // (lot CP « Jusqu’à 20 » : la place F15-3 de la 3e)
});

test("cachée jusqu'au lot « ouvrir la 4e », puis ouverte : sans réglage, huit ceintures ; réglé à 8, la 4e a vingt étoiles en quatre lignes (lot 4e-B1 ; douze en deux au lot 4e-A2)", () => {
  const carte = CORE.carte();
  const sans = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-05"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « ouvrir la 4e », 06/12/2026 : la 4e sans réglage) // (lot « ajouts de la 3e » : la 3e sans réglage) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  const huit = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-05", palier: 8});
  const marron = huit.etages.find(e => e.etage === 8);
  assert.equal(marron.total, 41); // (lot « les manques du collège » : « Comparer des rationnels ») // (lot 4e-B1 : huit de plus ; lot 4e-B2 : onze de plus ; lot « compléter le cycle 4 » : deux de plus) // (lot « ajouts de la 3e » : « Enchaîner avec des décimaux »)
  assert.deepEqual(marron.lignes.map(l => l.etoiles.length), [6, 9, 4, 4, 6, 9, 3]) /* (lot « compléter le cycle 4 ») */ /* (lot « les manques du collège » : « Comparer des rationnels ») */; // (lot 4e-B2) // (lot « ajouts de la 3e » : « Enchaîner avec des décimaux » au bout des relatifs)
  assert.equal(P.SEUILS.seance.paliers, 11); // (lot « ouvrir la 4e ») // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
});

test("la page : l'adresse de cache montée ; les copies du professeur identiques", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261226-3`)));
  assert.match(page, /defi_calcul\.css\?v=20261226-2/);
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
});

// ------------------------------------------------------------- la règle 32

test("règle 32 : 6, 6, 6, 8, 6, 6, 8 calculs, aucune sorte rare, une erreur permise", () => {
  const carte = CORE.carte();
  ETOILES.forEach(cle => {
    assert.ok(CORE.REGLE_32[cle], cle);
    assert.equal(CORE.tailleTentative(cle), LONGUEURS[cle], cle);
    assert.deepEqual(CORE.sortesTentative(cle).filter(g => g.rare), [], cle);
    assert.equal(CORE.fauxPermisTentative(LONGUEURS[cle]), 1);
    assert.ok(CORE.sortesTentative(cle).length <= 4, `${cle} : quatre sortes au plus`);
    assert.ok(new Set(tous(cle).map(c => c.forme)).size <= 6, `${cle} : six écritures au plus (règle 34)`);
    const [id, n] = cle.split("-");
    assert.equal(carte.modules.find(m => m.id === id).tentes[Number(n) - 1], LONGUEURS[cle], `${cle} : la carte`);
  });
});

test("règle 32 : chaque sorte deux fois sur 600 « Je tente » ; sans une sorte, l'étoile n'est jamais gagnée (0 %)", () => {
  ETOILES.forEach(cle => {
    const sortes = CORE.sortesTentative(cle);
    const gagnees = new Map(sortes.map(s => [s.n, 0]));
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, LONGUEURS[cle], `${cle} #${g}`);
      sortes.forEach(s => {
        const n = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).length;
        assert.ok(n >= 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
        if (n <= CORE.fauxPermisTentative(t.length)) gagnees.set(s.n, gagnees.get(s.n) + 1);
      });
    }
    sortes.forEach(s => assert.equal(gagnees.get(s.n), 0, `${cle} : sans « ${s.nom} »`));
  });
});

// ------------------------------------------------------------- les bancs

test("tout tombe, pas deux fois le même calcul, jamais deux réponses égales à la suite, le premier calcul change", () => {
  ETOILES.forEach(cle => {
    const cible = CORE.cibleTentative(cle).axes;
    const premiers = new Map();
    for (let g = 1; g <= 300; g += 1) {
      const t = tenter(cle, g);
      const axes = new Set(t.flatMap(c => CORE.axesDuJeTente(cle, c)));
      cible.forEach(a => assert.ok(axes.has(a), `${cle} #${g} : ${a}`));
      t.forEach((c, i) => { if (i) assert.ok(!CORE.memeNombre(c.reponse, t[i - 1].reponse), `${cle} #${g} : ${c.texte} après ${t[i - 1].texte}`); });
      premiers.set(t[0].texte, (premiers.get(t[0].texte) || 0) + 1);
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : pas deux fois le même calcul`);
    }
    assert.ok(Math.max(...premiers.values()) <= 30, `${cle} : le premier calcul change`);
  });
});

test("presque pareils : jamais les mêmes nombres dans un autre ordre, ni la même réponse au signe près, dans un « Je tente »", () => {
  const nombres = c => (espaces(c.texte).replace(/ = (□\/□|□)$/, "").match(/\d+(?:,\d+)?/g) || []).sort().join(" ");
  ETOILES.forEach(cle => {
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(new Set(t.map(nombres)).size, t.length, `${cle} #${g} : ${t.map(c => c.texte).join(" | ")}`);
      assert.equal(new Set(t.map(c => Math.abs(c.reponse).toFixed(9))).size, t.length, `${cle} #${g} : les réponses`);
    }
  });
});

test("règles 38 et 39 : aucun calcul ne revient dans plus d'un « Je tente » sur six (200 tirages, chaque étoile)", () => {
  ETOILES.forEach(cle => {
    const vus = new Map();
    for (let g = 1; g <= 200; g += 1) CORE.genererTentative(cle, {graine: g}).forEach(c => vus.set(c.texte, (vus.get(c.texte) || 0) + 1));
    const [texte, n] = [...vus].sort((x, y) => y[1] - x[1])[0];
    assert.ok(n <= 33, `${cle} : « ${texte} » dans ${n} « Je tente » sur 200`);
  });
});

test("règle 26 : jamais 0, jamais une réponse égale à une fraction de l'énoncé (« Simplifier une fraction » : la fraction écrite change)", () => {
  ETOILES.forEach(cle => tous(cle).forEach(c => {
    assert.notEqual(c.reponse, 0, c.texte);
    const fractions = (espaces(c.texte).match(/\d+\/\d+/g) || []);
    if (cle === "F7-1") assert.ok(!fractions.includes(c.ecrite), `${c.texte} → ${c.ecrite}`);
    else fractions.map(t => t.split("/").map(Number)).forEach(([a, b]) => assert.ok(!CORE.memeNombre(a / b, Math.abs(c.reponse)), `${cle} : ${c.texte} → ${c.reponse}`));
  }));
});

test("« L’inverse » : retourner tout ne suffit pas — deux décimaux dans chaque « Je tente » (règle 19)", () => {
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter("F13-1", g);
    assert.ok(t.filter(c => c.forme === "fi-decimal").length >= 2, `#${g}`);
  }
  assert.equal(CORE.lireReponse("2/5"), 0.4);
  const c = imposé("F13-1", "l’inverse de 0,25 = □");
  assert.equal(c.reponse, 4);
});

test("le mauvais ordre piège toujours dans « Deux opérations » (règle 27) ; deux étapes, des dénominateurs de tête", () => {
  // (L'exemple de la carte ne sert qu'à la leçon. Depuis la relecture du
  // 23/12/2026, son étape, 1/6, n'est plus son résultat, 5/6.)
  const lecon = "1 − 2/3 × 1/4 = □/□";
  for (let g = 1; g <= 300; g += 1) assert.ok(!tenter("F15-1", g).some(c => espaces(c.texte) === lecon), `#${g}`);
  const l = tous("F15-1", 60).filter(c => espaces(c.texte) !== lecon);
  assert.deepEqual([...new Set(l.map(c => c.forme))].sort(), ["fo-par-fois", "fo-par-quot", "fo-prod", "fo-quot"]);
  l.forEach(c => {
    const faute = c.fq.faute;
    assert.ok(faute === null || !CORE.memeNombre(faute[0] / faute[1], c.reponse), `${c.texte} : le mauvais ordre donne ${faute}`);
    assert.ok(c.fq.r[1] <= 24 && Math.abs(c.fq.r[0]) <= 20, c.texte);
    assert.ok(!CORE.memeNombre(c.fq.p[0] / c.fq.p[1], c.reponse), `${c.texte} : l'étape n'est pas le résultat`);
  });
  const e = imposé("F15-1", "3/4 ÷ 3/8 − 1/3 = □/□");
  assert.equal(e.ecrite, "5/3");
  assert.deepEqual(e.fq.faute, [18, 1], "3/4 ÷ (3/8 − 1/3) = 18");
});

// ------------------------------------------------------------- le signe

test("une fraction négative, un calcul par « Je tente », dans les trois étoiles choisies ; le « − » dans la case du haut", () => {
  ETOILES.forEach(cle => {
    for (let g = 1; g <= TIRAGES; g += 1) {
      const n = tenter(cle, g).filter(negative).length;
      assert.equal(n, SIGNEES.includes(cle) ? 1 : 0, `${cle} #${g}`);
    }
  });
  SIGNEES.forEach(cle => tous(cle).filter(negative).forEach(c => {
    assert.ok(c.reponse < 0, c.texte);
    assert.match(c.ecrite, /^−\d+\/\d+$/, `${c.texte} : ${c.ecrite}`);
    // (Un facteur négatif entre parenthèses, comme au cahier.)
    if (cle !== "F15-1") assert.match(espaces(c.texte), /\(−\d+\/\d+\)/, c.texte);
  }));
  // (« Deux opérations » : le résultat est négatif, pas un facteur.)
  assert.ok(tous("F15-1").some(c => negative(c) && c.forme === "fo-prod" && !/−\d/.test(espaces(c.texte).replace(/ − /g, " "))));
});

test("règle 30 : la touche « − » dans toute l'étoile pour les trois étoiles signées, jamais dans les quatre autres", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => assert.equal(CORE.signeDuTexte(c.module, c.texte, c.niveau), SIGNEES.includes(cle), `${cle} : ${c.texte}`)));
});

test("la fraction négative tapée : « −20/49 » juste, « 20/49 » faux (le signe oublié), « −40/98 » juste (une fraction égale)", () => {
  const c = tous("F12-1").find(x => negative(x) && espaces(x.texte) === "5/7 × (−4/7) = □/□") || tous("F12-1").find(negative);
  const [num, den] = c.ecrite.replace("−", "").split("/").map(Number);
  const juste = e => CORE.estJuste(c, CORE.lireReponse(e), e);
  assert.equal(juste(`−${num}/${den}`), true);
  assert.equal(juste(`${num}/${den}`), false);
  // (Lot « la fraction simplifiée dès la 4e », 19/12 : une fraction égale
  // mais simplifiable n'est plus juste ; elle est refusée sans compter.)
  assert.equal(juste(`−${num * 2}/${den * 2}`), false);
  assert.equal(CORE.lireReponseDe(c, `−${num * 2}/${den * 2}`), null);
  assert.equal(CORE.diagnostiquer(c, CORE.lireReponse(`${num}/${den}`), `${num}/${den}`).nom, "le signe oublié");
  assert.equal(CORE.fractionEgaleAutrement(c, c.ecrite), false);
  assert.equal(CORE.fractionEgaleAutrement(c, `−${num * 2}/${den * 2}`), true);
});

// ------------------------------------------------------------- l'irréductible

test("« Encore simplifiable » : dans les deux étoiles « Simplifier », une fraction juste mais simplifiable est refusée sans compter", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const doit = IRREDUCTIBLES.includes(cle) && c.forme !== "fa-un";
    assert.equal(Boolean(c.irreductible), doit, `${cle} : ${c.texte}`);
  }));
  const c = imposé("F7-1", "28/63 = □/□");
  assert.equal(c.ecrite, "4/9");
  assert.equal(espaces(CORE.refusDesCases(c, "8/18")), "Encore simplifiable : 8 et 18 sont tous les deux dans la table de 2.");
  assert.equal(CORE.lireReponseDe(c, "8/18"), null, "comme une case vide : ne compte pas");
  assert.equal(CORE.refusDesCases(c, "4/9"), "");
  assert.equal(CORE.lireReponseDe(c, "4/9"), 4 / 9);
  assert.equal(CORE.estJuste(c, 4 / 9, "4/9"), true);
  // (Une fraction fausse et simplifiable compte faux, sans refus.)
  assert.equal(CORE.refusDesCases(c, "4/6"), "");
  assert.equal(CORE.estJuste(c, CORE.lireReponse("4/6"), "4/6"), false);
  const a = imposé("F12-2", "5/6 × 3/10 = □/□");
  assert.match(espaces(CORE.refusDesCases(a, "15/60")), /^Encore simplifiable : 15 et 60 sont tous les deux dans la table de 15\.$/);
  // (Lot « la fraction simplifiée dès la 4e », 19/12 : « Fraction ×
  // fraction » aussi refuse sans compter, avec « C'est juste, mais
  // simplifie » ; `irreductible` n'est pas posé sur ses calculs, c'est la
  // règle du noyau qui s'applique.)
  const x = imposé("F12-1", "1/3 × 2/5 = □/□");
  assert.equal(espaces(CORE.refusDesCases(x, "4/30")), "C’est juste, mais simplifie : 4 et 30 sont tous les deux dans la table de 2.");
  assert.equal(CORE.lireReponseDe(x, "4/30"), null);
  assert.equal(CORE.estJuste(x, CORE.lireReponse("2/15"), "2/15"), true);
  // (La page : le refus passe par refusDesCases, dans les calculs et dans J'écris.)
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /if \(CORE\.refusDesCases && CORE\.refusDesCases\(calculDesCases\(\), state\.answer\)\) \{ showAnswerError\(\); return; \}/);
  assert.match(page, /CORE\.refusDesCases\(calcul, state\.answer\)/);
});

// ------------------------------------------------------------- le vérificateur

test("le vérificateur indépendant recalcule toutes les réponses (calculs, imposés, leçons, étapes de J'écris)", () => {
  let n = 0;
  ETOILES.forEach(cle => {
    tous(cle, 60).forEach(c => { const v = verifier(c); assert.ok(v.ok, `${cle} : ${c.texte} → ${c.ecrite || c.reponse} (${v.detail})`); n += 1; });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(c).ok, c.texte));
    a.ecris.etapes.forEach(e => {
      const t = espaces(e.texte);
      if (t.includes("□") && t.includes("=")) assert.ok(verifier(e).ok, `${cle} J'écris : ${t} → ${e.ecrite || e.reponse}`);
    });
  });
  assert.ok(n > 1500, `${n} calculs`);
  // (Il lit « l’inverse de », « de », les fractions comme un seul nombre.)
  assert.equal(verifier({texte: "l’inverse de 0,4 = □/□", reponse: 2.5, ecrite: "5/2"}).ok, true);
  assert.equal(verifier({texte: "3/4 de 2/9 = □/□", reponse: 1 / 6, ecrite: "1/6"}).ok, true);
  assert.equal(verifier({texte: "3/4 ÷ 3/8 − 1/3 = □/□", reponse: 5 / 3, ecrite: "5/3"}).ok, true);
  assert.equal(verifier({texte: "3/4 ÷ 3/8 − 1/3 = □/□", reponse: 18, ecrite: "18/1"}).ok, false);
  assert.equal(verifier({texte: "5/7 × (−4/7) = □/□", reponse: -20 / 49, ecrite: "−20/49"}).ok, true);
});

// ------------------------------------------------------------- les aides

test("les aides : la chaîne de fractions, ce qui est cherché en « ? », jamais de barre oblique dans le dessin", () => {
  const vues = new Set();
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const f = fiche(c.module);
    const aide = f.aide(c);
    assert.equal(aide.outil, "fractions-chaine", c.texte);
    const svg = AIDES.dessinerImage(aide);
    assert.ok(svg.startsWith("<svg"), c.texte);
    assert.ok(/>[?□]</.test(svg), `${c.texte} : ce qui est cherché`);
    const textes = (svg.match(/>[^<>]+</g) || []).join(" ");
    assert.ok(!/\d\s*\/\s*\d/.test(textes), `${c.texte} : une barre oblique dans le dessin (${textes})`);
    const fin = AIDES.dessinerImage(f.image(c));
    assert.ok(!/>\?</.test(fin), `${c.texte} : la correction écrit tout`);
    ["table", "carre", "paquets", "unite", "barre", "accolade"].forEach(k => { if (aide[k]) vues.add(k); });
  }));
  assert.deepEqual([...vues].sort(), ["accolade", "barre", "carre", "paquets", "table", "unite"]);
  // (Le carré unité de « Fraction × fraction » : 2 bandes sur 3, 4 rangées sur 5.)
  const montre = CORE.niveauDe("F12-1").niveau.apprends.calculs.montre;
  assert.deepEqual({...fiche("F12").image(montre).carre}, {a: 2, b: 3, c: 4, d: 5});
  // (L'escalier de « Deux opérations » : l'accolade sous l'étape, sa valeur en fraction.)
  const esc = CORE.niveauDe("F15-1").niveau.apprends.calculs.montre;
  assert.deepEqual([...fiche("F15").image(esc).accolade.q], [1, 6]);
});

test("la fraction négative ne se devine pas dans l'aide de « Deux opérations » : le résultat en une seule fraction", () => {
  tous("F15-1").forEach(c => {
    const l = fiche("F15").aide(c).lignes;
    const fin = l[l.length - 1];
    assert.equal(fin.length, 1, `${c.texte} : ${JSON.stringify(fin)}`);
    assert.ok(fin[0].f, c.texte);
  });
});

test("les erreurs connues : simplifié d'un côté, retournée, additionné, multiplié en haut et en bas, recopiée, le premier nombre retourné, le mauvais ordre, une étape, le signe", () => {
  const d = (c, e) => (CORE.diagnostiquer(c, CORE.lireReponse(e), e) || {}).nom;
  const s = imposé("F7-1", "28/63 = □/□");
  assert.equal(d(s, "28/9"), "simplifié au numérateur ou au dénominateur seulement");
  assert.equal(d(s, "9/4"), "la fraction retournée");
  assert.equal(d(imposé("F12-1", "1/3 × 2/5 = □/□"), "3/8"), "additionné au lieu de multiplier");
  assert.equal(d(imposé("F12-1", "3 × 5/4 = □/□"), "15/12"), "multiplié au numérateur et au dénominateur");
  assert.equal(d(imposé("F13-1", "l’inverse de 5/3 = □/□"), "5/3"), "la fraction recopiée");
  assert.equal(d(imposé("F13-2", "3/4 ÷ 1/8 = □"), "3/32"), "multiplié au lieu de diviser");
  // (Un entier : « 3 ÷ 1/4 → 3/4 », la cause des parts, avec son retour.)
  const p = tous("F13-2").find(c => c.forme === "fc-entier");
  const faux = `${p.fq.x[0]}/${p.fq.d}`;
  assert.equal(d(p, faux), "divisé au lieu de compter les parts", p.texte);
  assert.match(espaces(CORE.diagnostiquer(p, CORE.lireReponse(faux), faux).texte || ""), /Combien de parts de 1\/\d+ dans \d+ \? Dans 1, il y en a \d+\./);
  const q = imposé("F13-3", "2/3 ÷ 4/5 = □/□");
  assert.equal(d(q, "8/15"), "multiplié au lieu de diviser");
  assert.equal(d(q, "6/5"), "le premier nombre retourné");
  const o = imposé("F15-1", "3/4 ÷ 3/8 − 1/3 = □/□");
  assert.equal(d(o, "18"), "calculé dans le mauvais ordre");
  assert.equal(d(o, "2"), "une étape seulement");
  // (Chaque module ne garde que ses causes.)
  assert.deepEqual(fiche("F7").erreurs.map(x => x.c), [8, 9]);
  assert.deepEqual(fiche("F12").erreurs.map(x => x.c), [1, 2, 3]);
  assert.deepEqual(fiche("F13").erreurs.map(x => x.c), [1, 4, 5, 6, 7]);
  assert.deepEqual(fiche("F15").erreurs.map(x => x.c), [1, 10, 11, 3, 5, 6, 12, 13, 20, 21, 22, 23]); // (lot 3e-B : les causes de « Fractions : les signes partout ») // (lot « compléter le cycle 4 » : les causes de ×, ÷, + et − pour « Les quatre opérations sur les fractions »)
});

// ------------------------------------------------------------- J'apprends

test("J'apprends : « On te montre » à une case (règle 34), J'écris pas à pas, un bilan court ; les exemples ne reviennent pas", () => {
  const montres = {"F7-1": "15/35 = □/7", "F12-1": "2/3 × 4/5 = □/15", "F12-2": "2/3 × 9/10 = □/5", "F13-1": "l’inverse de 1/5 = □", "F13-2": "3 ÷ 1/4 = □", "F13-3": "4 ÷ 2/3 = □", "F15-1": "1 − 2/3 × 1/4 = □/6"};
  const ecris = {
    "F7-1": [["24 = □ × 6", 4], ["54 = □ × 6", 9], ["24/54 = □/□", 4 / 9]],
    // (Lot « la fraction simplifiée dès la 4e », choix de Gwenaël du 19/12 :
    // l'exemple de J'écris barre avant de multiplier.)
    "F12-1": [["Au numérateur, il reste : □", 2], ["Au dénominateur, il reste : □", 5], ["2/3 × 3/5 = □/□", 2 / 5]],
    "F12-2": [["Au numérateur, il reste : □", 1], ["Au dénominateur, il reste : □", 6], ["3/4 de 2/9 = □/□", 1 / 6]],
    "F13-1": [["0,4 = □/5", 2], ["l’inverse de 0,4 = □/□", 2.5]],
    "F13-2": [["3/5 = □/10", 6], ["3/5 ÷ 1/10 = □", 6]],
    "F13-3": [["Au numérateur, il reste : □", 3], ["Au dénominateur, il reste : □", 4], ["5/6 ÷ 10/9 = □/□", .75]],
    "F15-1": [["1/2 + 1/4 = □/□", .75], ["(1/2 + 1/4) × 2/5 = □/□", .3]]
  };
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.equal(espaces(a.represente.texte), montres[cle], cle);
    assert.ok(CORE.nombreDeCases(a.represente.texte) <= 1, `${cle} : une case`);
    const etapes = a.ecris.etapes.map(e => [espaces(e.texte), e.reponse]);
    assert.equal(etapes.length, ecris[cle].length, cle);
    etapes.forEach(([t, r], i) => { assert.equal(t, ecris[cle][i][0], cle); assert.ok(CORE.memeNombre(r, ecris[cle][i][1]), `${cle} : ${t} → ${r}`); });
    assert.equal(Boolean(a.ecris.etapes[a.ecris.etapes.length - 1].irreductible), IRREDUCTIBLES.includes(cle), cle);
    assert.equal(a.ecris.dessins.length, a.ecris.etapes.length + 1, `${cle} : un dessin par étape, puis le dessin fini`);
    assert.ok(a.bilan.length < 260, `${cle} : un bilan court`);
    const textes = [a.calculs.montre, a.calculs.ecris].map(c => espaces(c.texte));
    for (let g = 1; g <= 100; g += 1) assert.ok(!tenter(cle, g).some(c => textes.includes(espaces(c.texte))), `${cle} #${g}`);
  });
  // (Le dénominateur donné de « 15/35 = □/7 » est écrit dans le dessin.)
  const svg = AIDES.dessinerImage(CORE.niveauDe("F7-1").niveau.apprends.represente.image);
  assert.ok(/>7</.test(svg) && />\?</.test(svg));
});

test("les clés des calculs : stables, sans tiret après le niveau ; une clé, un calcul", () => {
  ETOILES.forEach(cle => {
    const vus = new Map();
    tous(cle).forEach(c => {
      assert.match(c.cle, new RegExp(`^${cle}-\\w+$`), c.cle);
      if (vus.has(c.cle)) assert.equal(vus.get(c.cle), c.texte, c.cle);
      vus.set(c.cle, c.texte);
    });
  });
});

// (Contrôle repris de tests/defi-calcul-relier.test.mjs, qui laisse les
// fractions de côté : dans J'écris, la réponse d'une étape n'est jamais
// écrite dans le dessin avant son étape — sauf « il reste » : on lit ce qui
// n'est pas barré, c'est la méthode ; sauf la table de « Simplifier par une
// table », qui écrit ses produits, c'est l'outil. « l’inverse de 0,4 » :
// « 0,4 = □/5 » cache le 2 de 2/5.)
test("J'écris : la réponse d'une étape n'est jamais dans le dessin avant son étape", () => {
  const nombres = svg => (svg.match(/>([^<]+)</g) || []).map(t => t.slice(1, -1).trim()).filter(t => /^\d+(,\d+)?$/.test(t)).map(t => Number(t.replace(",", ".")));
  const dans = t => (espaces(t).match(/\d+(,\d+)?/g) || []).map(x => Number(x.replace(",", ".")));
  let vus = 0;
  ETOILES.filter(cle => cle !== "F7-1").forEach(cle => {
    const lecons = [CORE.niveauDe(cle).niveau.apprends.ecris];
    for (let g = 1; g <= 60; g += 1) { const e = CORE.ecrisTire(cle, {graine: g * 977}); if (e) lecons.push(e.ecris); }
    lecons.forEach(e => {
      const calcul = new Set(dans(e.etapes[e.etapes.length - 1].texte));
      e.dessins.forEach((d, k) => {
        const ecrits = nombres(AIDES.dessinerImage(d));
        e.etapes.slice(k).forEach(etape => {
          if (/il reste/.test(etape.texte)) return;
          const r = Number(etape.reponse);
          if (calcul.has(r) || e.etapes.slice(0, k).some(x => Number(x.reponse) === r)) return;
          vus += 1;
          assert.ok(!ecrits.includes(r), `${cle} : ${espaces(etape.texte)} → ${r}, écrit dans le dessin ${k}`);
        });
      });
    });
  });
  assert.ok(vus > 300, `${vus} contrôles`);
  const e = CORE.niveauDe("F13-1").niveau.apprends.ecris;
  assert.equal(espaces(e.etapes[0].texte), "0,4 = □/5");
  assert.ok(!nombres(AIDES.dessinerImage(e.dessins[0])).includes(2), "le 2 de 2/5 est caché");
  assert.ok(nombres(AIDES.dessinerImage(e.dessins[1])).includes(2), "puis trouvé");
});

// (La ligne de J'écris, au-dessus du dessin : tests/defi-calcul-relecture-1.test.mjs
// garde ces sept étoiles telles quelles — leur ligne est une égalité qui a
// son propre « ? », « 24/54 = (? × 6)/(? × 6) », « 0,4 × ? = 1 ». Ici : une
// égalité, sans mot, qui part du calcul cherché, sans la réponse.)
test("J'écris annonce le but : une égalité sans mot, depuis le calcul, jamais la réponse", () => {
  let n = 0;
  ETOILES.forEach(cle => {
    const lecons = [{ecris: CORE.niveauDe(cle).niveau.apprends.ecris}];
    for (let g = 1; g <= 40; g += 1) { const t = CORE.ecrisTire(cle, {graine: g * 131}); if (t) lecons.push(t); }
    lecons.forEach(({ecris}) => {
      n += 1;
      const ligne = espaces(ecris.consigne || "");
      const fin = ecris.etapes[ecris.etapes.length - 1];
      const premier = espaces(fin.texte).replace(/^l’inverse de /, "").match(/^\(?−?[\d,]+(\/\d+)?/)[0].replace("(", "");
      const reponse = espaces(fin.ecrite || CORE.formaterNombre(fin.reponse));
      assert.match(ligne, /=/, `${cle} : « ${ligne} »`);
      assert.doesNotMatch(ligne, /[A-Za-zÀ-ÖØ-öø-ÿ]/, `${cle} : sans mot, « ${ligne} »`);
      assert.ok(ligne.replace("(", "").startsWith(premier), `${cle} : « ${ligne} » part de ${premier}`);
      assert.ok(!ligne.split(" = ").slice(1).includes(reponse), `${cle} : « ${ligne} » ne donne pas ${reponse}`);
    });
  });
  assert.ok(n > 250, `${n} lignes`);
});
