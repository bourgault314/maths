// Lot « compléter le cycle 4 » de Défi calcul (06/12/2026) — les six points
// validés par Gwenaël :
//  1. « Somme ou produit ? » devient « Les quatre opérations » : une
//     opération par calcul, les deux cas de signes de chaque opération, et
//     un piège (les mêmes nombres qu'un autre calcul, dans une autre
//     opération) — 9 calculs, 8 justes (choix du 06/12).
//  2. « Multiplier deux relatifs » : un résultat entier et un décimal dans
//     chaque série.
//  3. « Diviser, le facteur manquant » : des décimaux (−4,8 ÷ 4 ; 3,5 ÷
//     (−0,5) ; (−0,5) × □ = 3), sans allonger le « Je tente ».
//  4. « Les quatre opérations sur les fractions » passe de la 3e à la 4e
//     (F15-2), au bout de « Fractions : × et ÷ » : chaque opération deux
//     fois, une fraction négative au plus.
//  5. Une étoile neuve de 5e, « Décimaux : les quatre opérations » (D14-2),
//     au bout de « Décimaux : × et ÷ » : chaque opération deux fois, les
//     aides des étoiles de décimaux qui existent.
//  6. Une étoile neuve de 4e, « Réduire avec des négatifs » (L2-6), avant
//     « Multiplier : a𝑥 × b𝑥 » : « □𝑥 + (□) », l'élève tape le signe ; la
//     leçon avec les tuiles retournées (une tuile 𝑥 et une tuile −𝑥 font 0).
// Les places D14-2 et L2-6 étaient réservées (L2-6 empruntée à la 3e, choix
// du 06/12) et jamais jouées : la table de la progression ne change pas.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[  ]/g, " ");
const TIRAGES = 300;
const NEUVES = ["R6-1", "F15-2", "D14-2", "L2-6"];
const TOUCHEES = ["R5-1", "R5-2", ...NEUVES];
const LONGUEURS = {"R5-1": 8, "R5-2": 8, "R6-1": 9, "F15-2": 8, "D14-2": 8, "L2-6": 6};
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g * 13 + 1, essai: g % 4, base: g * 31 + 7}));
  return DEJA.get(k);
};
function tous(cle, n = 40) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  niveau.imposes.forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}
const fiche = id => CORE.MODULES.find(m => m.id === id);
const nom = cle => espaces(CORE.niveauDe(cle).niveau.nom);
// (Lot « le hasard des tirages » : les cas comptés par « Je tente » — un
// quotient décimal de R5-2 compte aussi pour son cas de signes.)
const casDe = (cle, c) => CORE.axesDuJeTente(cle, c).filter(a => a.startsWith("cas "));

// ------------------------------------------------------------- les places

test("les places : D14-2, F15-2 et L2-6 construites dans des places réservées ; la table de la progression ne change pas (version 19)", () => {
  [["D14", 3, 0, 3] /* (lot « Décimaux : un peu de tout » : D14-3 construite dans la place réservée) */, ["F15", 3, 0, 3], ["L2", 10, 0, 10]] /* (lot 3e-B : F15-3, L2-7 à L2-10 construites) */ /* (lot CP « Jusqu’à 20 » : F15-3, L2-9, L2-10 réservées pour la 3e) */.forEach(([id, n, r, total]) => {
    assert.equal(fiche(id).niveaux.length, n, id);
    assert.equal(fiche(id).enReserve || 0, r, id);
    assert.equal(P.NIVEAUX[id], total, `${id} : la taille de la progression`);
  });
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */;
  assert.match(lire("outils/calcul_mental/defi_calcul_mon_parcours.js"), /const VERSION = 36;/);
});

test("les lignes : la 5e a 29 étoiles, la 4e 33 ; les noms en mots d'élève", () => {
  const decimaux = CORE.LIGNES[7].find(([n]) => espaces(n) === "Décimaux : × et ÷")[1];
  assert.deepEqual([...decimaux], ["D11-2", "D13-1", "D15-1", "D15-2", "D14-2"]);
  const fractions = CORE.LIGNES[8].find(([n]) => espaces(n) === "Fractions : × et ÷")[1];
  assert.equal(fractions[fractions.length - 2], "F15-2"); // (lot « les manques du collège » : « Comparer des rationnels » au bout, après elle)
  const lettre = CORE.LIGNES[8].find(([n]) => espaces(n) === "Calcul littéral et équations")[1];
  assert.deepEqual([...lettre], ["L1-3", "L5-1", "E1-2", "E1-3", "L2-6", "L2-4", "L5-2", "L2-5", "L5-3"]);
  assert.deepEqual(NEUVES.map(nom), ["Relatifs : les quatre opérations", "Les quatre opérations sur les fractions", "Décimaux : les quatre opérations", "Réduire avec des négatifs"]);
  assert.equal(CORE.niveauDe("D14-2").niveau.palier, 7);
  ["R6-1", "F15-2", "L2-6"].forEach(cle => assert.equal(CORE.niveauDe(cle).niveau.palier, 8, cle));
  const carte = CORE.carte();
  const etages = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-06", palier: 8}).etages;
  assert.equal(etages.find(e => e.etage === 7).total, 38); // (lot « les manques du collège » : N1-2, N1-3, P7-2)
  assert.equal(etages.find(e => e.etage === 8).total, 41); // (lot « les manques du collège » : N1-4) // (lot « ajouts de la 3e » : « Enchaîner avec des décimaux »)
  // (L'ordre de « Continuer » : la nouvelle étoile à sa place dans la ligne.)
  const o = CORE.ORDRE;
  assert.ok(o.indexOf("D14-2") === o.indexOf("D15-2") + 1);
  assert.ok(o.indexOf("F15-2") === o.indexOf("F15-1") + 1);
  assert.ok(o.indexOf("L2-6") === o.indexOf("L2-4") - 1);
});

// ------------------------------------------------------------- Je tente

test("règle 32 : 8, 8, 9, 8, 8, 6 calculs ; chaque sorte deux fois ; chaque cas de la carte à chaque « Je tente »", () => {
  TOUCHEES.forEach(cle => {
    assert.equal(CORE.tailleTentative(cle), LONGUEURS[cle], cle);
    assert.ok(CORE.REGLE_32[cle], `${cle} : déclarée dans la règle 32`);
    const cible = CORE.cibleTentative(cle).axes.filter(a => a.startsWith("cas "));
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, LONGUEURS[cle], `${cle} graine ${g}`);
      const vus = new Set(t.flatMap(c => casDe(cle, c)));
      cible.forEach(a => assert.ok(vus.has(a), `${cle} graine ${g} : ${a}`));
      const parSorte = new Map();
      t.filter(c => !(c.donnees && c.donnees.piege)).forEach(c => { const s = CORE.axesTentative(cle, c).find(a => a.startsWith("sorte ")); parSorte.set(s, (parSorte.get(s) || 0) + 1); });
      [...parSorte.values()].forEach(n => assert.ok(n >= 2, `${cle} graine ${g} : une sorte une seule fois`));
    }
  });
  // (Une erreur permise : jusqu'à 9 calculs.)
  Object.values(LONGUEURS).forEach(n => assert.equal(CORE.fauxPermisTentative(n), 1));
});

test("« Relatifs : les quatre opérations » : les huit cas, et un piège — les mêmes nombres qu'un autre calcul, dans une autre opération, une autre réponse", () => {
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter("R6-1", g);
    const pieges = t.filter(c => c.donnees && c.donnees.piege);
    assert.equal(pieges.length, 1, `graine ${g}`);
    const p = pieges[0];
    const autre = t.find(c => c.texte === p.donnees.piege);
    assert.ok(autre, `graine ${g} : le calcul du piège est dans la série`);
    assert.notEqual(p.forme, autre.forme);
    assert.notEqual(p.reponse, autre.reponse);
    const nombres = c => (espaces(c.texte).match(/\d+/g) || []).map(Number).sort((a, b) => a - b).join(",");
    assert.equal(nombres(p), nombres(autre), `${p.texte} / ${autre.texte}`);
    assert.deepEqual(new Set(t.map(c => c.forme)), new Set(["o4-plus", "o4-moins", "o4-fois", "o4-div"]));
  }
});

test("règle 37 : le signe ne se devine pas — « − » partout, ou jamais, ne gagne pas", () => {
  ["R5-1", "R5-2", "R6-1", "L2-6"].forEach(cle => {
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      const valeurs = c => [].concat(c.attendus || c.reponse);
      const positifs = t.filter(c => valeurs(c).some(v => v > 0)).length;
      const negatifs = t.filter(c => valeurs(c).some(v => v < 0)).length;
      assert.ok(positifs >= 2 && negatifs >= 2, `${cle} graine ${g} : ${positifs} positifs, ${negatifs} négatifs`);
    }
  });
});

test("« Multiplier deux relatifs » : un résultat entier et un décimal ; « Diviser deux relatifs » : des décimaux, la virgule", () => {
  for (let g = 1; g <= TIRAGES; g += 1) {
    const m = tenter("R5-1", g);
    assert.ok(m.some(c => Number.isInteger(c.reponse)) && m.some(c => !Number.isInteger(c.reponse)), `R5-1 graine ${g}`);
    const d = tenter("R5-2", g);
    assert.ok(d.some(c => c.donnees && c.donnees.dec), `R5-2 graine ${g} : un décimal`);
  }
  const textes = tous("R5-2").map(c => espaces(c.texte));
  // (−4,8 ÷ 4 ; 3,5 ÷ (−0,5) : un décimal par un chiffre, par 0,5 — les signes tournent.)
  assert.ok(textes.includes("4,8 ÷ (−4) = □") && textes.some(x => /^−?\d,\d ÷ \(?−?\d\)? = □$/.test(x)), "un décimal ÷ un chiffre");
  assert.ok(textes.some(x => /^−?\d,5 ÷ \(?−?0,5\)? = □$/.test(x)), "÷ 0,5");
  assert.ok(textes.some(x => /^□ × \(−0,[25]\) = /.test(x)) && textes.some(x => /^0,[25] × □ = /.test(x)), "le facteur manquant décimal");
  ["R5-1", "R5-2"].forEach(cle => assert.equal(CORE.virguleDuTexte("R5", tenter(cle, 1)[0].texte, Number(cle.slice(-1))), true, cle));
});

test("« Les quatre opérations sur les fractions » : chaque opération deux fois, une fraction négative au plus ; « Décimaux : les quatre opérations » : une ou deux décimales", () => {
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter("F15-2", g);
    assert.ok(t.filter(c => espaces(c.texte).includes("−") && !/ − \d/.test(espaces(c.texte).replace(/^\(?−/, "")) || /\(−/.test(c.texte)).length <= 1, `F15-2 graine ${g}`);
    const d = tenter("D14-2", g);
    d.forEach(c => {
      const decimales = x => (String(x).split(".")[1] || "").length;
      assert.ok(decimales(c.reponse) <= 2, `${c.texte} = ${c.reponse}`);
      assert.ok(c.origine && ["D6", "D7", "D11", "D12", "D14", "D15"].includes(c.origine.module), c.texte);
    });
  }
  assert.equal(CORE.virguleDuTexte("D14", tenter("D14-2", 1)[0].texte, 2), true);
  assert.equal(CORE.signeDuTexte("D14", tenter("D14-2", 1)[0].texte, 2), false);
  assert.equal(CORE.signeDuTexte("L2", tenter("L2-6", 1)[0].texte, 6), true);
});

test("deux étoiles d'une même ligne n'ont aucun calcul commun", () => {
  const lignes = [CORE.LIGNES[7].find(([n]) => espaces(n) === "Décimaux : × et ÷")[1], CORE.LIGNES[8].find(([n]) => espaces(n) === "Fractions : × et ÷")[1],
    CORE.LIGNES[8].find(([n]) => espaces(n) === "Calcul littéral et équations")[1], CORE.LIGNES[8].find(([n]) => espaces(n) === "Relatifs : × et ÷")[1]];
  lignes.forEach(ligne => {
    const textes = new Map();
    // (Les étoiles neuves ou changées de ce lot contre les autres de la ligne.)
    ligne.forEach(cle => {
      for (let g = 1; g <= 150; g += 1) tenter(cle, g).forEach(c => {
        const t = espaces(c.texte);
        if (!textes.has(t)) textes.set(t, new Set());
        textes.get(t).add(cle);
      });
    });
    textes.forEach((cles, t) => {
      // (« Les quatre opérations » reprend les produits et les quotients des
      // tables, comme « Somme ou produit ? » avant elle : reconnaître
      // l'opération, c'est son but.)
      const autres = [...cles].filter(cle => cle !== "R6-1");
      if (autres.length > 1 && autres.some(cle => TOUCHEES.includes(cle))) assert.fail(`${t} : dans ${autres.join(" et ")}`);
    });
  });
});

test("la variété (règles 38 et 39) : aucun calcul dans plus d'un « Je tente » sur six", () => {
  TOUCHEES.forEach(cle => {
    const compte = new Map();
    for (let g = 1; g <= 200; g += 1) new Set(tenter(cle, g).map(c => c.texte)).forEach(t => compte.set(t, (compte.get(t) || 0) + 1));
    const max = Math.max(...compte.values());
    assert.ok(max <= 200 / 6, `${cle} : un calcul dans ${max} « Je tente » sur 200`);
  });
});

test("le vérificateur indépendant recalcule toutes les réponses (calculs, imposés, leçons)", () => {
  TOUCHEES.forEach(cle => {
    const lecon = CORE.niveauDe(cle).niveau.apprends.calculs;
    [...tous(cle), lecon.montre, lecon.ecris].forEach(c => {
      const r = verifier(c);
      assert.ok(r.ok, `${cle} : ${c.texte} = ${JSON.stringify(c.reponse)} (${r.detail})`);
    });
  });
});

// ------------------------------------------------------------- les aides, les erreurs

test("« Décimaux : les quatre opérations » : l'aide de l'étoile d'origine, selon l'opération", () => {
  const outils = new Map();
  tous("D14-2").forEach(c => {
    const aide = fiche("D14").aide(c);
    outils.set(`${c.origine.module}`, aide.outil);
    assert.ok(espaces(CORE.phraseDe(c)).startsWith("Regarde"), c.texte);
  });
  assert.equal(outils.get("D12"), "avec-lignes");
  assert.equal(outils.get("D11"), "tableau-rang");
  assert.equal(outils.get("D14"), "tableau-rang");
  assert.ok(["carre-op", "numeration"].includes(outils.get("D6")));
  assert.ok(["carre-op", "numeration"].includes(outils.get("D7")));
  assert.equal(outils.get("D15"), "sauts-comptes");
});

test("« Réduire avec des négatifs » : les familles pour l'aide, les tuiles retournées pour la leçon, les paires 𝑥 et −𝑥 entourées", () => {
  const lecon = CORE.niveauDe("L2-6").niveau.apprends;
  assert.deepEqual(lecon.represente.dessins.map(d => d.sorte), ["tuiles", "tuiles", "tuiles"]);
  assert.ok(lecon.represente.dessins.every(d => d.pairesX));
  const zeros = lecon.represente.dessins.map(d => (AIDES.dessinerImage(d).match(/= 0/g) || []).length);
  assert.deepEqual(zeros, [0, 1, 2], "4𝑥 + 1 − 𝑥 − 6 : une paire 𝑥, puis une paire 1");
  const c = tous("L2-6").find(x => x.forme === "rn-deux");
  assert.equal(fiche("L2").aide(c).sorte, "familles");
  // (Lot « plages de tête » : le signe dans la case, « □𝑥 □ ».)
  assert.match(espaces(c.texte), /= □𝑥 □$/);
  // (« Réduire » de la 5e ne change pas : pas de paires 𝑥.)
  const cinq = CORE.niveauDe("L2-1").niveau.apprends.represente.dessins;
  assert.ok(cinq.every(d => !d.pairesX));
});

test("les erreurs connues : chaque étoile d'origine garde les siennes ; le piège des opérations ; le signe du résultat, les signes oubliés", () => {
  const d = (c, r) => (CORE.diagnostiquer(c, r, Array.isArray(r) ? CORE.ecrireReponse(c, r) : "") || {}).nom;
  const dec = texte => tous("D14-2").find(c => espaces(c.texte) === texte);
  assert.equal(d(dec("12 ÷ 0,5 = □"), 6), "multiplié au lieu de diviser");
  assert.equal(d(dec("3,4 − 0,8 = □"), 3.6), "l’unité cassée oubliée");
  assert.deepEqual(fiche("D14").erreurs.map(e => e.c), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]); // (lot « Décimaux : un peu de tout » : 16 à 19, celles de « Décimal × 10 »)
  // (Une cause d'une autre étoile ne tombe jamais sur un calcul qui n'est pas d'elle.)
  const d14 = CORE.niveauDe("D14-1").niveau.imposes[0];
  assert.equal(d(d14, d14.reponse * 10), "la virgule au mauvais rang");
  const l = texte => tous("L2-6").find(c => espaces(c.texte) === texte);
  assert.equal(d(l("3𝑥 − 7𝑥 = □𝑥"), 4), "le signe du résultat");
  assert.equal(d(l("3𝑥 − 7𝑥 = □𝑥"), -10), "les signes oubliés");
  assert.equal(d(l("−2𝑥 + 5 − 4𝑥 + 1 = □𝑥 □"), [6, 6]), "le signe du résultat");
  const o = tous("R6-1").find(c => c.forme === "o4-moins" && c.donnees.cas === "moins un négatif");
  assert.ok(o, "un calcul « moins un négatif »");
});

test("aucun texte cassé : ni « undefined », ni « NaN », ni un moins court — leçons, aides, corrections, phrases, retours", () => {
  // (Dans un dessin, seulement ce qui s'écrit : pas les coordonnées.)
  const casse = t => /undefined|NaN|(^|[\s(])-\d/.test(espaces(String(t).startsWith("<svg") ? (String(t).match(/>([^<]*)</g) || []).join(" ") + (String(t).match(/aria-label="[^"]*"/) || [""])[0] : t));
  TOUCHEES.forEach(cle => {
    const {module, niveau} = CORE.niveauDe(cle);
    const f = fiche(module.id);
    const lecon = niveau.apprends;
    [lecon.bilan, lecon.represente.consigne, ...(lecon.represente.dessins || []).map(x => AIDES.dessinerImage(x)), AIDES.dessinerImage(lecon.image)].forEach(t => assert.ok(!casse(t), `${cle} leçon : ${t}`));
    tous(cle, 10).slice(0, 120).forEach(c => {
      [CORE.phraseDe(c), AIDES.dessinerImage(f.aide(c)), AIDES.dessinerImage(f.image(c))].forEach(t => assert.ok(!casse(t), `${cle} ${c.texte} : ${String(t).slice(0, 200)}`));
      const ecris = CORE.ecrisDuCalcul(cle, c);
      if (ecris) [ecris.consigne, ...ecris.etapes.map(e => e.texte)].forEach(t => assert.ok(!casse(t), `${cle} J'écris ${c.texte} : ${t}`));
    });
  });
});

test("J'apprends passe par tous les cas de la carte (règle 42)", () => {
  NEUVES.forEach(cle => {
    const cible = CORE.cibleTentative(cle).axes.filter(a => a.startsWith("cas "));
    const lecon = CORE.niveauDe(cle).niveau.apprends.calculs.montre;
    const montres = new Set(CORE.axesTentative(cle, lecon));
    for (let g = 1; g <= 5; g += 1) {
      const vus = new Set(CORE.casDApprendre(cle, {graine: g}).flatMap(groupe => groupe.axes));
      cible.filter(a => !montres.has(a)).forEach(a => assert.ok(vus.has(a), `${cle} graine ${g} : ${a}`));
    }
  });
});

test("la page : les copies du professeur identiques", () => {
  assert.equal(lire("_serveur/public/prof/defi_calcul_core.js"), lire("outils/calcul_mental/defi_calcul_core.js"));
  assert.equal(lire("_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("outils/calcul_mental/defi_calcul_mon_parcours.js"));
});
