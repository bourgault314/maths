// Lot « la proportionnalité au CM1 et au CM2 » de Défi calcul (15/12/2026) :
// deux étoiles de proportionnalité « calcul nu », au bout de P7 —
//  - P7-3 « Proportionnalité : le double, la moitié » (CM1, au bout de « Je
//    multiplie ») : le double, × 3, 4, 5, × 10, la moitié ;
//  - P7-4 « Proportionnalité : j'ajoute, je passe par 1 » (CM2, au bout de
//    « Je divise ») : 3 fois moins, revenir à 1, ajouter deux colonnes,
//    passer par 1.
// Planches v2 validées par Gwenaël le 15/12 (PROPOSITION.md du dossier
// proportionnalite-cm1-cm2) : une unité de chaque côté, sans phrase
// (« 3 kg → 7 € ; 6 kg → □ € ») ; l'aide est une DOUBLE DROITE GRADUÉE, sauf
// « passer par 1 » (le tableau de la 5e). Retouche du 15/12 : les couples
// s'écrivent TOUJOURS un par ligne, alignés sur la flèche — au CM1, au CM2,
// et aussi en 6e et en 5e (P7-1, P7-2). Version 28 (la première, lot A, a pris la 27).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const V27 = JSON.parse(lire("tests/defi-calcul-lot-proportionnalite-cm1-cm2-version-27.json"));
const espaces = t => String(t).replace(/[  ]/g, " ");
const copie = x => JSON.parse(JSON.stringify(x));
const CARTE = CORE.carte();
const JOUR = "2026-12-16";
const ETOILES = ["P7-3", "P7-4"];
const NOMS = ["Proportionnalité : le double, la moitié", "Proportionnalité : j'ajoute, je passe par 1"];
const PALIERS = [4, 5];
const SORTES = {"P7-3": ["pc-double", "pc-fois", "pc-dix", "pc-moitie"], "P7-4": ["pa-moins", "pa-unite", "pa-somme", "pa-par1"]};
const tenue = (parcours, cle) => {
  const [id, n] = cle.split("-");
  return Boolean(parcours.modules[id] && parcours.modules[id].b[Number(n) - 1] > 0);
};
const etage = e => CARTE.ordre.filter(c => CARTE.lignes.some(l => l.etage === e && l.cles.includes(c)));
function tous(cle, n = 60) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}
// Les couples d'un texte : « 3 kg → 7 € ; 6 kg → □ € » → [[3, 7], [6, null]].
const couples = texte => espaces(texte).split(" ; ").map(c => c.split(" → ").map(m => {
  const x = /\d+(?:,\d+)?/.exec(m);
  return x ? Number(x[0].replace(",", ".")) : null;
}));

// ------------------------------------------------------------- la carte

test("deux étoiles, leurs noms, leurs paliers ; au bout de « Je multiplie » (CM1) et de « Je divise » (CM2) ; la version 28", () => {
  ETOILES.forEach((cle, i) => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, PALIERS[i], cle);
    assert.equal(espaces(CORE.nomCompetence(module.id, niveau.n)).replace("’", "'"), NOMS[i], cle);
    assert.ok(CARTE.ordre.includes(cle), cle);
  });
  const ligneDe = cle => CARTE.lignes.find(l => l.cles.includes(cle));
  assert.equal(ligneDe("P7-3").etage, 4);
  assert.equal(espaces(ligneDe("P7-3").nom), "Je multiplie");
  assert.equal(ligneDe("P7-3").cles.at(-1), "P7-3");
  assert.equal(ligneDe("P7-4").etage, 5);
  assert.equal(espaces(ligneDe("P7-4").nom), "Je divise");
  assert.deepEqual(ligneDe("P7-4").cles.slice(-2), ["P7-4", "M15-2"]); // (lot « les étoiles qui manquent »)
  // (Le CM1 et le CM2 gagnent une étoile chacun ; aucune autre n'a bougé.)
  assert.deepEqual([4, 5].map(e => etage(e).length), [42, 47]);
  [4, 5].forEach(e => {
    assert.deepEqual(etage(e).filter(c => !ETOILES.includes(c) && !/^(?:O|H1-)/.test(c) && !["N1-7", "N2-1", "N2-3", "M15-1", "M15-2"].includes(c)), V27.etages[e].filter(c => c !== "N2-1"), `étage ${e}`); // (lot « les étoiles qui manquent »)
    assert.deepEqual([...P.ETAGES_27[e]].sort(), [...V27.etages[e]].sort(), `ETAGES_27, étage ${e}`);
  });
  assert.equal(P.VERSION, 36);
  assert.equal(CORE.VERSION_CARTE, 36);
  assert.equal(P.CLE_STOCKAGE, "mathsgo-defi-calcul-progression-36");
  assert.equal(P.CLE_STOCKAGE_27, V27.cleStockage, "la case de la version 27 garde sa clé");
  assert.equal(P.NIVEAUX.P7, 4);
  assert.equal(P.NIVEAUX_27.P7, 2);
});

test("la page : les copies du professeur identiques ; le serveur garde « version_min » 27 (déposé avant la page)", () => {
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
  assert.match(lire("_serveur/public/lib/applis.php"), /'version_min' => 29,/);
});

test("le tour des retours : figé pour les deux étoiles", () => {
  ETOILES.forEach(cle => assert.equal(CORE.tourDeRetour(cle), CORE.tourDeRetourCalcule(cle), cle));
});

// ------------------------------------------------------------- la version 27 relue

test("les rangs (règle 14) : chaque place de la version 27 garde son rang ; P7-3 et P7-4 viennent après", () => {
  Object.entries(V27.rangs).forEach(([cle, rang]) => {
    const [id, n] = cle.split("-");
    assert.equal(P.rangDe(id, Number(n)), rang, cle);
  });
  const max = Math.max(...Object.values(V27.rangs));
  const rangs = ETOILES.map(cle => { const [id, n] = cle.split("-"); return P.rangDe(id, Number(n)); });
  rangs.forEach((r, i) => assert.ok(r > max, `${ETOILES[i]} : ${r}`));
  assert.equal(new Set(rangs).size, 2);
});

Object.entries(V27.temoins).forEach(([nom, t]) => {
  test(`témoin « ${nom} » (version 27) : relu en version 28, rien de perdu, P7-3 et P7-4 vides, la ceinture ne recule pas (G9)`, () => {
    const avant = copie(t.parcours);
    assert.equal(avant.version, 27);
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
    // (« Arrondir… » N2-1 est passée du CM2 au CM1.)
    assert.equal(c.etoiles, t.compte - (t.etage === 5 && t.etoiles.includes("N2-1") ? 1 : 0), `${nom} : le compte dit vrai`);
    assert.equal(c.total, etage(t.etage).length);
  });
});

test("un élève de CM1 qui avait fini « Je multiplie » : P7-3 s'ouvre ; ce qu'il tenait ne se ferme pas", () => {
  const t = V27.temoins["4-34"];
  const p = P.normaliserParcours(copie(t.parcours), {aujourdhui: JOUR});
  assert.equal(P.etatEtoile(p, CARTE, "P7", 3, {aujourdhui: JOUR}).etat, "aGagner");
  assert.equal(P.etatEtoile(p, CARTE, "M10", 1, {aujourdhui: JOUR}).etat, "gagnee");
});

// ------------------------------------------------------------- les calculs

test("les textes : une unité de chaque côté, sans phrase ; le journal des calculs ratés les écrit tous", () => {
  ETOILES.forEach(cle => {
    const niveau = CORE.niveauDe(cle).niveau;
    [...tous(cle), ...niveau.imposes].forEach(c => {
      const t = espaces(c.texte);
      assert.match(t, /^\d+ (kg|m|L) → \d+ € ; (\d+ (kg|m|L) → \d+ € ; )?\d+ (kg|m|L) → □ €$/u, `${cle} : ${t}`);
      const morceaux = P.enMorceaux(c.texte);
      assert.ok(morceaux, `${cle} : ${t} s'écrit au journal`);
      // (13 nombres de trois morceaux : le texte entier, sans le raccourcir.)
      assert.ok(morceaux.length <= 39, `${cle} : ${t} (${morceaux.length} morceaux)`);
    });
  });
});

test("chaque calcul est juste, entier, de tête ; la réponse ne se lit pas dans l'énoncé ; le bas n'est jamais un multiple du haut au CM1", () => {
  ETOILES.forEach(cle => tous(cle).forEach(c => {
    const cs = couples(c.texte);
    const [x1, y1] = cs[0];
    const x = cs.at(-1)[0];
    const r = Number(String(c.reponse).replace(",", "."));
    assert.ok(Number.isInteger(r) && r > 0, `${c.texte} : ${c.reponse}`);
    // Proportionnel : même rapport que le premier couple.
    assert.equal(r * x1, y1 * x, `${c.texte} = ${r}`);
    cs.slice(1, -1).forEach(([a, b]) => assert.equal(b * x1, y1 * a, c.texte));
    assert.ok(r <= (cle === "P7-3" ? 150 : 100), `${c.texte} : ${r}`);
    const nombres = cs.flat().filter(v => v !== null);
    assert.ok(!nombres.includes(r), `${c.texte} : ${r} est déjà écrit`);
    // « J'ajoute l'écart » (l'erreur typique) ne tombe jamais juste.
    assert.notEqual(y1 + (x - x1), r, `${c.texte} : l'écart tombe juste`);
    if (cle === "P7-3") assert.ok(y1 % x1 !== 0, `${c.texte} : passer par 1 marcherait`);
  }));
});

test("400 « Je tente » par étoile : les quatre sortes, jamais deux fois la même réponse", () => {
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 400; g += 1) {
      const serie = CORE.genererTentative(cle, {graine: g});
      const calculs = serie.calculs || serie;
      const formes = new Set(calculs.map(c => c.forme));
      SORTES[cle].forEach(f => assert.ok(formes.has(f) || calculs.some(c => c.donnees && c.donnees.vraie === f), `${cle} graine ${g} : ${f}`));
      const reponses = calculs.map(c => String(c.reponse));
      assert.equal(new Set(reponses).size, reponses.length, `${cle} graine ${g} : ${reponses}`);
    }
  });
});

test("aucun calcul commun, aux nombres près, avec la 6e (P7-1), la 5e (P7-2), ni entre les deux étoiles", () => {
  const propre = t => espaces(t).replace(/[^\d,→;□]/g, "");
  const de = cle => new Set(tous(cle).map(c => propre(c.texte)));
  const toutes = ["P7-1", "P7-2", "P7-3", "P7-4"].map(de);
  // (P7-1 et P7-2 entre elles : hors de ce lot.)
  for (let i = 0; i < 4; i += 1) for (let j = Math.max(i + 1, 2); j < 4; j += 1) {
    const communs = [...toutes[i]].filter(t => toutes[j].has(t));
    assert.deepEqual(communs, [], `P7-${i + 1} et P7-${j + 1}`);
  }
});

// ------------------------------------------------------------- les aides

test("l'aide : une double droite graduée (le tableau de la 5e pour « passer par 1 ») ; un seul « ? », la correction écrit tout", () => {
  const textes = svg => (svg.match(/>([^<>]+)</g) || []).map(t => espaces(t.slice(1, -1)).trim()).filter(Boolean);
  ETOILES.forEach(cle => tous(cle, 10).forEach(c => {
    const f = CORE.MODULES.find(m => m.id === c.module);
    const aide = f.aide(c);
    assert.ok(aide, `${c.texte} : une aide`);
    const svg = AIDES.dessinerImage(aide);
    assert.ok(svg.startsWith("<svg"), c.texte);
    const cherche = textes(svg).filter(t => t === "?");
    assert.equal(cherche.length, 1, `${c.texte} : un seul « ? » (${textes(svg).join(" | ")})`);
    const parUn = c.forme === "pa-par1";
    assert.equal(/Deux droites graduées/.test(svg), !parUn, `${c.texte} : ${parUn ? "le tableau" : "la double droite"}`);
    assert.match(svg, /aria-label="[^"]{10,}"/, `${c.texte} : se lit au lecteur d'écran`);
    const fin = AIDES.dessinerImage(f.image(c));
    assert.ok(!textes(fin).includes("?"), `${c.texte} : la correction écrit tout (${textes(fin).join(" | ")})`);
  }));
});

test("la page : les couples un par ligne, alignés sur la flèche — l'énoncé et la ligne de J'écris", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /function proportionEnLignes\(/);
  assert.match(page, /noeudsEquation\(couples, "→"\)/);
  assert.match(page, /const rangeesDe = texte =>/);
  // (La règle, rejouée : deux couples au moins et une flèche ; « 35 partagé
  // en 3 : 2 → □ et □ » et « −20 % puis +40 % → □ % » restent sur une ligne.)
  const corps = /function proportionEnLignes\(texte\) \{([\s\S]*?)\n      \}/.exec(page)[1];
  const enLignes = new Function("texte", corps);
  assert.deepEqual(enLignes("3 kg → 7 € ; 6 kg → □ €").map(c => c.map(espaces)), [["3 kg", "7 €"], ["6 kg", "□ €"]]);
  assert.equal(enLignes("4 → 300 ; 6 → □").length, 2, "la 6e aussi");
  assert.equal(enLignes("35 partagé en 3 : 2 → □ et □"), null);
  assert.equal(enLignes("−20 % puis +40 % → □ %"), null);
});
