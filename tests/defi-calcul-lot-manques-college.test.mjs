// Lot « les manques du collège » de Défi calcul (10/12/2026) : dix étoiles
// que l'audit du programme du collège (09/12) a trouvées absentes —
// comparer (< = >), arrondir, la proportionnalité de tête, retrouver le
// tout, le plus petit multiple commun. Conception validée par Gwenaël le
// 09/12 à 18 h 30 (LOT-MANQUES-DU-COLLEGE-CONCEPTION.md et ses planches).
// La version passe de 23 à 24 (le lot « retouches » ne la change pas).
//  - Comparer : trois cases < = > à la place du pavé ; la réponse est un
//    code (1 <, 5 =, 3 >), comme la case du sens de la seconde.
//  - Les aides : la pile de la 3e ; un seul « ? » à la fois.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {part} = require("./morceaux.cjs").morceaux(4); // (un fichier long : en CI, il se partage entre 4 lancements)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const V23 = JSON.parse(lire("tests/defi-calcul-lot-manques-college-version-23.json"));
const espaces = t => String(t).replace(/[  ]/g, " ");
const copie = x => JSON.parse(JSON.stringify(x));
const CARTE = CORE.carte();
const JOUR = "2026-12-10";
const SERIES = 2000;
const ETOILES = ["N1-1", "N1-2", "N1-3", "N1-4", "N2-1", "N2-2", "P7-1", "P7-2", "F11-4", "M15-1"];
const NOMS = ["Comparer des décimaux", "Comparer des relatifs", "Comparer des fractions", "Comparer des rationnels", "Arrondi à l’unité",
  "Arrondir au dixième, au centième", "Proportionnalité de tête", "Proportionnalité : passer par 1", "Retrouver le tout", "Le plus petit multiple commun"];
const PALIERS = [6, 7, 7, 8, 5, 6, 6, 7, 6, 6];
const LONGUEURS = {"N1-1": 8, "N1-2": 8, "N1-3": 8, "N1-4": 8, "N2-1": 7, "N2-2": 9, "P7-1": 8, "P7-2": 8, "F11-4": 8, "M15-1": 8};
const TOURS = [8, 8, 8, 8, 5, 8, 8, 8, 8, 8];
const COMPARER = ["N1-1", "N1-2", "N1-3", "N1-4"];
const SIGNEES = ["N1-2", "N1-4"];
const VIRGULE = ["N2-2", "P7-1", "P7-2"];
const fiche = id => CORE.MODULES.find(m => m.id === id);
const tenue = (parcours, cle) => {
  const [id, n] = cle.split("-");
  return Boolean(parcours.modules[id] && parcours.modules[id].b[Number(n) - 1] > 0);
};
const etage = e => CARTE.ordre.filter(c => CARTE.lignes.some(l => l.etage === e && l.cles.includes(c)));
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g}));
  return DEJA.get(k);
};
function tous(cle, n = 40) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  niveau.imposes.forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}
const nombres = texte => (espaces(texte).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, " ").replace(/(\d) (?=\d{3}\b)/g, "$1").match(/\d+(?:,\d+)?/g) || [])
  .map(x => Number(x.replace(",", ".")));

// ------------------------------------------------------------- la carte

test("dix étoiles, leurs noms, leurs paliers ; les lignes de la carte ; la version 24", () => {
  ETOILES.forEach((cle, i) => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    // (Lot « les étoiles qui manquent » : N2-1 au CM1, M15-1 au CM2 — la même clé, rien de perdu.)
    assert.equal(niveau.palier, {"N2-1": 4, "M15-1": 5}[cle] || PALIERS[i], cle);
    assert.equal(espaces(CORE.nomCompetence(module.id, niveau.n)), NOMS[i], cle);
    assert.ok(CARTE.ordre.includes(cle), cle);
    assert.ok(P.CODES.includes(module.id), cle);
  });
  const ligne = (e, nom) => CARTE.lignes.find(l => l.etage === e && espaces(l.nom) === nom).cles;
  assert.deepEqual(ligne(5, "Décimaux : + et −").slice(-1), ["D7-1"]);
  assert.deepEqual(ligne(6, "Décimaux : + et −").slice(0, 3), ["N1-1", "N2-4", "N2-2"]);
  assert.deepEqual(ligne(6, "Fractions"), ["F1-3", "F11-2", "N1-8", "F11-3", "F11-4", "F10-1"]);
  assert.deepEqual(ligne(6, "Proportionnalité et pourcentages"), ["P7-1", "P1-1", "P1-4", "P2-1"]);
  assert.deepEqual(ligne(7, "Relatifs : + et −").slice(0, 3), ["R1-1", "R2-1", "N1-2"]);
  assert.deepEqual(ligne(7, "Fractions, pourcentages, proportionnalité"), ["N1-3", "F10-2", "P1-2", "P2-2", "P7-2"]);
  assert.deepEqual(ligne(8, "Fractions : × et ÷").slice(-1), ["N1-4"]);
  // (Quatre étages gagnent des étoiles ; aucune autre n'a bougé d'étage.)
  assert.deepEqual([5, 6, 7, 8].map(e => etage(e).length), [49, 35, 38, 41]); // (lot « la proportionnalité au CM1 et au CM2 » : P7-4 au CM2) /* (lot « Décimaux : un peu de tout » : 30 en 6e) */
  [5, 6, 7, 8].forEach(e => {
    assert.deepEqual(etage(e).filter(c => !ETOILES.includes(c) && !CORE.NEUVES_EM.includes(c) && !CORE.NEUVES_MO.includes(c) && !CORE.NEUVES_PB.includes(c) && !CORE.NEUVES_HD.includes(c) && c !== "P7-4" && c !== "D14-3"), V23.etages[e], `étage ${e}`); // (lot « la proportionnalité au CM1 et au CM2 » : P7-4 au CM2) (lot « Décimaux : un peu de tout » : D14-3 en 6e)
    assert.deepEqual([...P.ETAGES_23[e]].sort(), [...V23.etages[e]].sort(), `ETAGES_23, étage ${e}`);
  });
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « journal des étoiles » : 25) */;
  assert.equal(CORE.VERSION_CARTE, 36);
  assert.equal(P.CLE_STOCKAGE, "mathsgo-defi-calcul-progression-36");
  assert.equal(P.CLE_STOCKAGE_23, V23.cleStockage, "la case de la version 23 garde sa clé");
  assert.deepEqual([P.NIVEAUX.F11, P.NIVEAUX.N1, P.NIVEAUX.N2, P.NIVEAUX.P7, P.NIVEAUX.M15], [4, 8, 4, 4, 2]); // lot « la proportionnalité au CM1 et au CM2 » : P7 4
  assert.equal(P.NIVEAUX_23.F11, 3);
});

test("les étoiles neuves ne ferment rien ; chacune s'ouvre derrière celle d'avant dans sa ligne", () => {
  const neuves = new Set(CARTE.neuves || []);
  ETOILES.forEach(cle => assert.ok(neuves.has(cle), `${cle} : neuve`));
  // (Un élève neuf : la première de sa ligne est à gagner, les autres
  // attendent celle d'avant.)
  ETOILES.forEach(cle => {
    const [id, n] = cle.split("-");
    const ligne = CARTE.lignes.find(l => l.cles.includes(cle)).cles;
    const attendu = ligne[0] === cle ? "aGagner" : "fermee";
    assert.equal(P.etatEtoile(P.creerParcours(), CARTE, id, Number(n), {aujourdhui: JOUR}).etat, attendu, cle);
  });
  // (Un élève de version 23 qui avait fini sa ligne : l'étoile neuve au
  // bout de la ligne s'ouvre ; une étoile qu'il tenait ne se ferme pas.)
  const t = V23.temoins["6-24"];
  const p = P.normaliserParcours(copie(t.parcours), {aujourdhui: JOUR});
  assert.equal(P.etatEtoile(p, CARTE, "F11", 4, {aujourdhui: JOUR}).etat, "aGagner");
  assert.equal(P.etatEtoile(p, CARTE, "F10", 1, {aujourdhui: JOUR}).etat, "gagnee");
});

test("la page : les copies du professeur identiques ; le serveur accepte les modules neufs et la version 24", () => {
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
  const applis = lire("_serveur/public/lib/applis.php");
  assert.match(applis, /'version_min' => 29/);
  assert.match(applis, /\|N1\|N2\|P7\|M15/);
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /caseDeComparaison/);
});

test("le tour des retours : figé pour les dix étoiles", () => {
  assert.deepEqual(ETOILES.map(cle => CORE.tourDeRetour(cle)), TOURS.map((n, i) => (ETOILES[i] === "N1-3" ? 8 : n)));
  ETOILES.forEach(cle => assert.equal(CORE.tourDeRetour(cle), CORE.tourDeRetourCalcule(cle), cle));
});

// ------------------------------------------------------------- la version 23 relue

test("les rangs (règle 14) : chaque place de la version 23 garde son rang ; les places neuves viennent après, une fois chacune", () => {
  Object.entries(V23.rangs).forEach(([cle, rang]) => {
    const [id, n] = cle.split("-");
    assert.equal(P.rangDe(id, Number(n)), rang, cle);
  });
  const max = Math.max(...Object.values(V23.rangs));
  const neufs = ["F11-4", "N1-1", "N1-2", "N1-3", "N1-4", "N2-1", "N2-2", "P7-1", "P7-2", "M15-1"];
  const rangs = neufs.map(cle => { const [id, n] = cle.split("-"); return P.rangDe(id, Number(n)); });
  rangs.forEach((r, i) => assert.ok(r > max, `${neufs[i]} : ${r}`));
  assert.equal(new Set(rangs).size, rangs.length);
});

Object.entries(V23.temoins).forEach(([nom, t]) => {
  test(`témoin « ${nom} » (version 23) : relu en version 24, rien de perdu, les places neuves vides, la ceinture ne recule pas (G9)`, () => {
    const avant = copie(t.parcours);
    assert.equal(avant.version, 23);
    const p = P.normaliserParcours(copie(avant), {aujourdhui: JOUR});
    assert.equal(p.version, 36);
    t.etoiles.forEach(cle => assert.ok(tenue(p, cle), `${cle} reste gagnée`));
    ETOILES.forEach(cle => assert.ok(!tenue(p, cle), `${cle} : à gagner`));
    Object.entries(avant.modules).forEach(([id, ligne]) => {
      Object.entries(ligne).forEach(([champ, valeur]) => {
        if (!Array.isArray(valeur)) return;
        valeur.forEach((v, i) => assert.deepEqual(p.modules[id][champ][i], v, `${id}-${i + 1} ${champ}`));
      });
    });
    avant.ceintures.forEach((date, i) => { if (date) assert.equal(p.ceintures[i], date, `ceinture ${i + 1}`); });
    const c = P.etatCeintures(p, CARTE);
    assert.equal(c.prochaine, t.prochaine);
    assert.ok(c.quarts >= t.quarts, `${nom} : ${c.quarts} quarts, ${t.quarts} avant`);
    assert.equal(c.etoiles, t.compte, `${nom} : le compte dit vrai`);
    assert.equal(c.total, etage(t.etage).length);
  });
});

// ------------------------------------------------------------- les écritures

test("comparer : trois cases < = >, un code dans la réponse ; jamais pour un autre calcul de l'appli", () => {
  assert.deepEqual([...CORE.SENS_DE_CASE], ["", "<", "⩽", ">", "⩾", "="]);
  COMPARER.forEach(cle => tous(cle, 6).forEach(c => {
    assert.equal(CORE.caseDeComparaison(c.texte, 0), true, c.texte);
    assert.equal(CORE.caseDeSens(c.texte, 0), true, c.texte);
    assert.equal(CORE.caseSignee(c.texte, 0), false, c.texte);
    assert.deepEqual([...c.choix], [1, 5, 3], c.texte);
    assert.ok([1, 5, 3].includes(c.reponse), c.texte);
    const lisible = espaces(CORE.reponseLisible(c, CORE.ecrireReponse(c, c.reponse)));
    assert.match(lisible, /^[<=>]$/, `${c.texte} : ${lisible}`);
  }));
  // (Aucun calcul des autres étoiles n'a la forme « a □ b ».)
  CARTE.ordre.filter(cle => !COMPARER.includes(cle) && !/^N1-[5-8]$/.test(cle)).forEach(cle => {
    const s = CORE.genererTentative(cle, {graine: 7});
    s.forEach(c => assert.equal(CORE.caseDeComparaison(c.texte, 0), false, `${cle} : ${c.texte}`));
  });
});

test("les textes : le journal des calculs ratés les écrit tous (13 nombres au plus) ; les mots neufs au bout de la 2e table", () => {
  assert.deepEqual([...P.MORCEAUX_2].slice(-76, -67) /* (lot « les mots du programme » : six mots de plus au bout) */ /* (lot « les mots des programmes » : sept mots de plus au bout) */ /* (lot « la première » : trente-huit morceaux de plus au bout) */ /* (lot « la seconde complète » : seize mots de plus au bout) */, ["≈", "Arrondi", "au", "l’unité", "dixième", "centième", "petit", "multiple", "commun"]);
  ETOILES.forEach(cle => tous(cle, 8).forEach(c => {
    const m = P.enMorceaux(c.texte);
    assert.ok(m, `${c.texte} : un mot hors des deux tables`);
    assert.ok(m.length <= 39, `${c.texte} : ${m.length}`);
    assert.ok(nombres(c.texte).length <= 13, c.texte);
  }));
});

// ------------------------------------------------------------- le hasard

const PAUVRES = {"N1-2": {"cr-signes": 20}, "N2-1": {"ar-milieu": 20, "ar-dizaine": 20}, "N2-2": {"ad-milieu": 20}, "N1-4": {"cr-puissance": 20}, "M15-1": {"mc-petits": 10, "mc-dix": 10, "mc-commun": 18, "mc-premiers": 22}}; // (M15-1, 24/12/2026 : chaque série a un « avec 10 » qui fait 30 ; « 6 et 15 », « 5 et 6 », 30 aussi, restent dans J’apprends et les calculs du jour.)
const FOIS = {"N2-1": {0: 2, 1: 2, 2: 2, 3: 1}, "N2-2": {0: 2, 1: 2, 2: 2, 3: 2, 4: 1}};
test("2 000 « Je tente » par étoile : chaque sorte deux fois (le milieu une fois), rien de pareil, « = » deux fois au plus, chaque modèle", () => {
  part(ETOILES).forEach(cle => {
    const sortes = CORE.sortesTentative(cle);
    const cible = CORE.cibleTentative(cle).axes;
    const parModele = new Map();
    const parSorte = new Map();
    for (let g = 1; g <= SERIES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, LONGUEURS[cle], `${cle} #${g}`);
      sortes.forEach(s => {
        const n = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).length;
        assert.equal(n, (FOIS[cle] || {})[s.n] || 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
      });
      const axes = new Set(t.flatMap(c => CORE.axesTentative(cle, c)));
      cible.filter(a => cle !== "N1-3" || !a.startsWith("cas ") /* (lot « les étoiles qui manquent » : 12 cas pour 8 calculs) */).forEach(a => assert.ok(axes.has(a), `${cle} #${g} : ${a}`));
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : deux fois le même calcul`);
      if (COMPARER.includes(cle)) {
        // (Trois réponses possibles : « = » deux fois au plus, chaque signe
        // au moins une fois.)
        assert.ok(t.filter(c => c.reponse === 5).length <= 2, `${cle} #${g} : trop de =`);
        [1, 3].forEach(r => assert.ok(t.some(c => c.reponse === r), `${cle} #${g} : ${r}`));
      } else assert.equal(new Set(t.map(c => c.reponse)).size, t.length, `${cle} #${g} : deux fois la même réponse (règle 3)`);
      t.forEach(c => {
        assert.notEqual(c.reponse, 0, `${cle} : ${c.texte}`);
        const sorte = sortes.find(s => s.n === CORE.sorteDeTentative(cle, c));
        const k = `${sorte.nom}|${(c.donnees && c.donnees.modele) || "—"}`;
        if (!parModele.has(k)) parModele.set(k, new Set());
        parModele.get(k).add(g);
        if (!parSorte.has(c.forme)) parSorte.set(c.forme, new Set());
        parSorte.get(c.forme).add(c.texte);
      });
    }
    parModele.forEach((series, k) => assert.ok(series.size >= SERIES * 0.05, `${cle} « ${k} » : ${series.size} séries`));
    parSorte.forEach((textes, forme) => assert.ok(textes.size >= ((PAUVRES[cle] || {})[forme] || 30), `${cle} ${forme} : ${textes.size} calculs`));
  });
});

test("chaque calcul : juste (vérificateur indépendant) ; la réponse ne se lit pas dans l'énoncé ; l'erreur typique donne un autre nombre", () => {
  let n = 0;
  ETOILES.forEach(cle => {
    tous(cle, 40).forEach(c => {
      const v = verifier(c);
      assert.ok(v.ok, `${cle} : ${c.texte} → ${c.reponse} (${v.detail})`);
      n += 1;
      if (!COMPARER.includes(cle)) {
        // (Arrondir : « 1,999 ≈ 2 » écrit 1,999, pas 2 ; règle 3.)
        assert.ok(!nombres(c.texte).some(x => CORE.memeNombre(x, Math.abs(c.reponse))), `${cle} : ${c.texte} → ${c.reponse} se lit dans l'énoncé`);
        Object.entries(c.donnees || {}).forEach(([k, x]) => {
          if (["modele", "rare"].includes(k)) return;
          if (typeof x === "number" && x !== -999) assert.ok(!CORE.memeNombre(x, c.reponse), `${cle} : ${c.texte}, ${k} = la réponse`);
        });
      }
    });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(c).ok, c.texte));
  });
  assert.ok(n > 2000, `${n} calculs`);
  const v = (texte, r) => verifier({texte, reponse: r}).ok;
  assert.equal(v("3,5 □ 3,45", 3), true);
  assert.equal(v("3,5 □ 3,45", 1), false);
  assert.equal(v("0,7 □ 0,70", 5), true);
  assert.equal(v("−3 □ −5", 1), false);
  assert.equal(v("Arrondi au dixième : 3,15 ≈ □", 3.2), true);
  assert.equal(v("Arrondi au dixième : 3,15 ≈ □", 3.1), false);
  assert.equal(v("Arrondi au centième : 2/3 ≈ □", 0.67), true);
  assert.equal(v("4 → 300 ; 6 → □", 450), true);
  assert.equal(v("4 → 300 ; 6 → □", 400), false);
  assert.equal(v("4 h → 300 L ; 6 h → □ L", 450), true);
  assert.equal(v("4 h → 300 L ; 6 h → □ L", 400), false);
  assert.equal(v("4 h → 300 L ; 6 kg → □ L", 450), false);
  assert.equal(v("2/5 de □ = 12", 4.8), false);
  assert.equal(v("25 % de □ = 8", 32), true);
  assert.equal(v("Le plus petit multiple commun de 6 et 8 : □", 48), false);
});

test("les pièges : « le plus long », « 2/5 de 12 », « le produit », le mauvais rang — jamais justes", () => {
  ETOILES.forEach(cle => tous(cle, 20).forEach(c => {
    const d = c.donnees || {};
    ["tronque", "autreRang", "fractionDe", "oubliNum", "produit", "ajoute"].forEach(k => {
      if (typeof d[k] === "number" && d[k] !== -999) assert.ok(!CORE.memeNombre(d[k], c.reponse), `${c.texte} : ${k}`);
    });
  }));
  // (Le piège du produit tombe juste quand les deux nombres n'ont pas de
  // diviseur commun : alors il n'est pas noté.)
  tous("M15-1").forEach(c => {
    const [a, b] = nombres(c.texte);
    if (a * b === c.reponse) assert.equal(c.donnees.produit, -999, c.texte);
    else assert.equal(c.donnees.produit, a * b, c.texte);
  });
});

test("les touches : « − » là où un nombre est négatif, « , » là où une réponse est décimale", () => {
  ETOILES.forEach(cle => {
    const niveau = CORE.niveauDe(cle).niveau;
    assert.equal(Boolean(niveau.signe), SIGNEES.includes(cle), `${cle} : signe`);
    assert.equal(Boolean(niveau.virgule), VIRGULE.includes(cle), `${cle} : virgule`);
    tous(cle).forEach(c => { if (!Number.isInteger(c.reponse)) assert.ok(niveau.virgule, `${cle} : ${c.texte}`); });
  });
});

test("de tête : arrondir sans calculatrice, le multiple commun jusqu'à 60 et dix multiples par ligne au plus", () => {
  tous("M15-1").forEach(c => {
    const [a, b] = nombres(c.texte);
    assert.ok(c.reponse <= 60 && c.reponse / Math.min(a, b) <= 10, c.texte);
    assert.ok(a % b && b % a, `${c.texte} : l'un n'est pas multiple de l'autre (règle 41)`);
  });
  tous("F11-4").forEach(c => assert.ok(Number.isInteger(c.reponse) && c.reponse <= 120, c.texte));
  ["P7-1", "P7-2"].forEach(cle => tous(cle).forEach(c => assert.ok(c.reponse <= 1000, c.texte)));
});

// ------------------------------------------------------------- les aides

const textesDe = svg => (svg.match(/>([^<>]+)</g) || []).map(t => espaces(t.slice(1, -1)).trim()).filter(Boolean);
test("les aides : un seul « ? » (celui de la réponse), la correction écrit tout, des croix sur les droites, de vraies fractions", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const f = fiche(c.module);
    const aide = f.aide(c);
    assert.ok(aide, `${c.texte} : une aide`);
    const svg = AIDES.dessinerImage(aide);
    assert.ok(svg.startsWith("<svg"), c.texte);
    const vus = textesDe(svg);
    // (Lot 9 « les quatre aides » : F11-4, une seule barre — une case, plus de « ? ».)
    if (cle === "F11-4") {
      assert.equal((svg.match(/data-cherche/g) || []).length, 1, `${c.texte} : une seule case à remplir`);
      // (Règle de Gwenaël, 23/12 : la case garde son « ? », un seul.)
      assert.equal(vus.filter(t => t === "?").length, 1, `${c.texte} : un seul « ? », dans la case (${vus.join(" | ")})`);
    } else if (cle !== "M15-1") {
      const marques = vus.join(" ").match(/[?□]/g) || []; // (lot « les derniers ? » : ou « □ »)
      // (« … : le plus près ? », « Le premier nombre des deux lignes : ? »
      // sont des questions écrites ; le « ? » cherché est seul.)
      const cherche = vus.filter(t => /^[?□]$|= [?□]$|≈ [?□]$/.test(t));
      assert.ok(cherche.length >= 1 && marques.length >= 1, `${c.texte} : ce qui est cherché (${vus.join(" | ")})`);
    }
    assert.ok(!/\d\s*\/\s*\d/.test(vus.join(" ")), `${c.texte} : une barre oblique (${vus.join(" | ")})`);
    assert.doesNotMatch(svg, /<circle/, `${c.texte} : un point (des croix)`);
    assert.match(svg, /aria-label="[^"]{10,}"/, `${c.texte} : se lit au lecteur d'écran`);
    const fin = AIDES.dessinerImage(f.image(c));
    assert.ok(!/\?/.test(textesDe(fin).filter(t => !/[A-Za-zé]{3,}/.test(t)).join(" ")), `${c.texte} : la correction écrit tout (${textesDe(fin).join(" | ")})`);
    assert.ok(f.phrase(c).length > 20, `${c.texte} : la phrase`);
  }));
});

test("J'écris : à chaque dessin, un seul « ? » — les cases d'après attendent, vides (règle du 10/12)", () => {
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.equal(a.ecris.dessins.length, a.ecris.etapes.length + 1, `${cle} : un dessin par étape, puis le dessin fini`);
    a.ecris.dessins.slice(0, -1).forEach((d, k) => {
      const vus = textesDe(AIDES.dessinerImage(d)).join(" ");
      const valeurs = new Set();
      // (Un « ? » s'écrit pour la case de l'étape, pas pour celles d'avant,
      // trouvées, ni celles d'après, vides.)
      // (Une case `vide` — fin de lot, 10/12 — ne s'écrit pas tant qu'elle est cherchée : pas un « ? ».)
      JSON.stringify(d).replace(/"t":"\?","vu":"([^"]*)","cache":(\d+)(,"ensuite":true,"vide":true)?/g, (m, vu, cache, vide) => {
        if (!vide && Number(cache) === (d.trouves || 0) && !(d.connus || []).includes(Number(cache))) valeurs.add(vu);
        return m;
      });
      assert.ok(!JSON.stringify(d).replace(/"t":"\?","vu":"[^"]*","cache":\d+,"ensuite":true/g, "").includes('"t":"?"'), `${cle} : un « ? » sans « ensuite »`);
      assert.ok(valeurs.size <= 1, `${cle}, étape ${k + 1} : des « ? » de valeurs différentes (${[...valeurs]}) — ${vus}`);
    });
  });
});

test("Avec le schéma : les étapes écrites, seul le « ? » de la réponse", () => {
  ETOILES.forEach(cle => tous(cle, 4).forEach(c => {
    const aide = fiche(c.module).aide(c);
    const valeurs = new Set();
    JSON.stringify(aide).replace(/"t":"\?","vu":"([^"]*)","cache":(\d+)/g, (m, vu, cache) => {
      if (!(aide.connus || []).includes(Number(cache))) valeurs.add(vu);
      return m;
    });
    assert.ok(valeurs.size <= 1, `${c.texte} : ${[...valeurs]}`);
  }));
});

test("J'apprends : « On te montre » à une case, un bilan court ; les exemples de la leçon ne reviennent pas en « Je tente »", () => {
  part(ETOILES).forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.equal(CORE.nombreDeCases(a.represente.texte), 1, `${cle} : une case`);
    assert.ok(a.bilan.length < 420, `${cle} : un bilan court (${a.bilan.length})`);
    // (Règle 23 : un exemple de la leçon ne revient que pour un cas qui ne
    // tomberait pas sans lui — rarement, ici 2 « Je tente » sur 2 000 pour
    // « Arrondi à l'unité ».)
    const lecon = new Set([a.calculs.montre.texte, a.calculs.ecris.texte]);
    let revenus = 0;
    for (let g = 1; g <= SERIES; g += 1) revenus += tenter(cle, g).filter(c => lecon.has(c.texte)).length;
    assert.ok(revenus <= SERIES / 200, `${cle} : ${revenus} exemples de la leçon revenus`);
  });
});

test("la fiche du professeur : l'exemple d'erreur d'une comparaison se lit < = >, jamais 1, 5 ou 3", () => {
  const page = lire("_serveur/public/prof/index.php");
  assert.match(page, /CALCUL_CORE\.caseDeComparaison && CALCUL_CORE\.caseDeComparaison\(calcul\.texte, 0\)/);
  const c = CORE.genererSerie("N1-1", {graine: 3, genre: "valide"}).find(x => CORE.caseDeComparaison(x.texte, 0));
  [1, 5, 3].forEach(code => assert.equal(CORE.reponseLisible(c, CORE.ecrireReponse(c, code)), CORE.SENS_DE_CASE[code]));
});

// (Contrôle de fin de lot, 10/12 : dans J'écris, un nombre qu'une étape
// cherche n'est jamais écrit avant elle — ni dans la ligne du haut, ni dans
// le dessin —, et l'aide « Avec le dessin » n'a qu'un « ? », la réponse.
// Les outils écrivent leurs nombres, c'est permis : la grille des rangs de
// N1-1 (on y lit le chiffre), les deux voisins de l'arrondi (N2), les
// listes de multiples (M15), la colonne « 1 » du tableau (P7-2), et le
// « × 4 en haut et en bas » qui tombe sur le numérateur cherché de 1/2 = 4/8.)
test("J'écris : rien de ce qu'une étape cherche n'est écrit avant elle ; l'aide, un seul « ? »", () => {
  const textes = svg => [...svg.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map(m => m[1].replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ")).join(" | ");
  const permis = {"N1-1": true, "N2-1": true, "N2-2": true, "M15-1": true};
  CORE.NEUVES_MC.forEach(cle => tous(cle, 25).forEach(c => {
    const ecris = CORE.ecrisDuCalcul(cle, c);
    const dans = new Set(nombres(c.texte));
    const reps = ecris.etapes.map(e => (CORE.caseDeComparaison(e.texte, 0) ? NaN : Number(String(e.reponse).replace(",", "."))));
    const premiere = reps[0];
    if (ecris.consigne && !Number.isNaN(premiere) && !dans.has(premiere) && ecris.etapes.length > 1) {
      assert.ok(!nombres(ecris.consigne.replace(/\?/g, " ")).slice(1).includes(premiere) || cle === "N2-1" || cle === "N2-2" || ecris.consigne.includes(`× ${premiere}`), `${cle} ${c.texte} : la ligne « ${ecris.consigne} » donne ${premiere}`);
    }
    if (!permis[cle]) ecris.dessins.forEach((d, k) => {
      const vus = new Set(nombres(textes(AIDES.dessinerImage(d))));
      const faites = new Set(reps.slice(0, k));
      reps.slice(k).filter(r => !faites.has(r) && !dans.has(r) && vus.has(r))
        .forEach(r => assert.ok((cle === "P7-2" && r === 1) || (cle === "N1-3" && new RegExp(`×\\s*${r}\\s+(en\\s+haut|au\\s+numérateur)`).test(textes(AIDES.dessinerImage(d)))), `${cle} ${c.texte} : ${r} est écrit dans le dessin ${k}, avant son étape`));
    });
    const dessin = AIDES.dessinerImage(CORE.niveauDe(cle).module.aide(c));
    const aide = textes(dessin).replace(/(dans\s+\S+|le\s+plus\s+près)\s*\?/g, "");
    // (Lot 9, F11-4 : la case vide de la barre tient lieu de « ? ».)
    const q = (aide.match(/[?□]/g) || []).length; // (règle du 23/12 : la case de F11-4 porte son « ? »)
    assert.ok(q === 1 || (cle === "P7-2" && q === 2 && /Combien\s+de\s+fois/.test(aide)), `${cle} ${c.texte} : ${q} « ? » dans l'aide`);
  }));
});
