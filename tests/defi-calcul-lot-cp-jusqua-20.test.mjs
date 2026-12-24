// Défi calcul — lot CP « Jusqu'à 20 » (07-08/12/2026, choix de Gwenaël du
// 07/12 : « Doubles jusqu'à 10 » avant les presque-doubles ; une étoile de
// plus, « Passer 10 avec 7 et 6 » ; la version 20 dans ce lot).
//
// Les témoins de version 19 (tests/defi-calcul-lot-cp-jusqua-20-version-19.json)
// sont des progressions JOUÉES par le moteur d'avant le lot (base e0f26b3 +
// « J'apprends des tables », generer-version-19.cjs dans le dossier du lot) :
// 5, 10, 15 et 20 étoiles du CP, le CP fini et 30 étoiles de plus,
// « Doubles et presque-doubles » gagnée sans « Doubles jusqu'à 10 », un
// « Je tente » raté. Les rangs de la version 19 viennent du même moteur.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFile(new URL(chemin, import.meta.url), "utf8");
const V19 = JSON.parse(await lire("./defi-calcul-lot-cp-jusqua-20-version-19.json"));
const CARTE = CORE.carte();
const copie = x => JSON.parse(JSON.stringify(x));
const graine = g => Math.imul(g, 2654435761) >>> 0;
const JOUR = "2026-12-09";
const tenue = (parcours, cle) => {
  const [id, n] = cle.split("-");
  return Boolean(parcours.modules[id] && parcours.modules[id].b[Number(n) - 1] > 0);
};
const LIGNE_CP = ["A1-1", "A1-4", "A1-5", "A1-6", "A1-2", "M1-1", "A1-7", "A1-8", "A1-9", "A1-3"];
const PASSER_7_6 = ["7 + 4", "4 + 7", "7 + 5", "5 + 7", "6 + 5", "5 + 6", "7 + 6", "6 + 7"];
const textesDe = (cle, nombre = 60) => {
  const vus = new Set();
  for (let g = 1; g <= nombre; g += 1) {
    const s = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25});
    [...s, ...(s.reserve || [])].forEach(c => vus.add(c.texte.replace(/ = □$/, "")));
    CORE.genererTentative(cle, {graine: graine(g)}).forEach(c => vus.add(c.texte.replace(/ = □$/, "")));
  }
  return vus;
};

// ------------------------------------------------------------ la carte

test("la ligne « Jusqu'à 20 » : Doubles jusqu'à 10 avant les presque-doubles, Passer 10 avec 7 et 6 après Passer 10 avec 9 et 8", () => {
  const ligne = CARTE.lignes.find(l => l.etage === 1 && l.nom === "Jusqu’à 20");
  assert.deepEqual(ligne.cles, LIGNE_CP);
  assert.ok(!CARTE.lignes.some(l => l !== ligne && l.cles.includes("M1-1")), "Doubles jusqu'à 10 n'est que dans « Jusqu'à 20 »");
  assert.equal(CORE.niveauDe("A1-9").niveau.nom, "Passer 10 avec 7 et 6");
  assert.equal(CORE.niveauDe("M1-1").niveau.nom, "Doubles jusqu’à 10");
  // L'ordre du parcours suit la ligne.
  const cp = CARTE.ordre.filter(c => CARTE.lignes.some(l => l.etage === 1 && l.cles.includes(c)));
  assert.equal(cp.length, 21, "le CP : 21 étoiles (20 avant le lot)");
  assert.deepEqual(cp.slice(0, 10), LIGNE_CP);
  assert.deepEqual(V19.ordreCP.filter(c => c !== "M1-1"), cp.filter(c => c !== "M1-1" && c !== "A1-9"), "le reste du CP ne bouge pas");
});

test("Passer 10 avec 7 et 6 : les huit faits, dans les deux ordres, jamais ailleurs dans le CP sauf 6 + 5 et 7 + 6 (deux chemins)", () => {
  assert.deepEqual([...textesDe("A1-9")].sort(), [...PASSER_7_6].sort());
  const presque = textesDe("A1-7");
  ["7 + 4", "4 + 7", "7 + 5", "5 + 7"].forEach(t => assert.ok(!presque.has(t), `${t} a quitté Doubles et presque-doubles`));
  ["6 + 5", "5 + 6", "7 + 6", "6 + 7"].forEach(t => assert.ok(presque.has(t), `${t} reste dans Doubles et presque-doubles`));
  assert.equal(presque.size, 12);
  // « Je tente » : 8 calculs, tous différents, le premier varie.
  const premiers = new Map();
  for (let g = 1; g <= 50; g += 1) {
    const s = CORE.genererTentative("A1-9", {graine: graine(g)});
    assert.equal(s.length, CORE.tailleTentative("A1-9"));
    assert.equal(new Set(s.map(c => c.texte)).size, s.length);
    s.forEach(c => assert.ok([11, 12, 13].includes(Number(c.reponse)), c.texte));
    premiers.set(s[0].texte, (premiers.get(s[0].texte) || 0) + 1);
  }
  assert.ok(premiers.size >= 4 && Math.max(...premiers.values()) <= 15, JSON.stringify([...premiers]));
  // L'aide : « aller à 10 » (comme Passer 10 avec 9 et 8), jamais le double.
  for (let g = 1; g <= 10; g += 1) {
    CORE.genererSerie("A1-9", {graine: graine(g), genre: "entraine", total: 25}).forEach(c => {
      const aide = CORE.aideDe(c, "A1-9");
      const {n, d} = c.donnees;
      assert.equal(aide.outil, "droite-sauts", c.texte);
      // (Lot « aides concrètes » : on part du plus grand, 5 + 6 : 6 + 4 + 1.)
      const [grand, petit] = [Math.max(n, d), Math.min(n, d)];
      assert.equal(aide.depart, grand, c.texte);
      assert.deepEqual(aide.sauts.map(x => x.val), [10 - grand, petit - (10 - grand)], `${c.texte} : jusqu'à 10, puis le reste`);
    });
  }
});

test("Doubles et presque-doubles : J'écris prend 6 + 5 ; le premier calcul d'entraînement varie", () => {
  const t = CORE.niveauDe("A1-7");
  assert.ok(t.niveau.apprends.textes.includes("6 + 5 = □"));
  const premiers = new Set();
  for (let g = 1; g <= 40; g += 1) premiers.add(CORE.genererSerie("A1-7", {graine: graine(g), genre: "entraine", total: 25, exclure: t.niveau.apprends.textes})[0].texte);
  assert.ok(premiers.size >= 2, [...premiers].join(" ; "));
});

// ------------------------------------------------------------ la version 20

test("la version 20 : le noyau et la progression ensemble ; la clé neuve ; la version 19 relue", () => {
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */;
  assert.equal(CORE.VERSION_CARTE, 36);
  assert.equal(V19.version, 19);
  assert.equal(P.CLE_STOCKAGE, "mathsgo-defi-calcul-progression-36");
  assert.equal(P.CLE_STOCKAGE_19, V19.cleStockage, "la case de la version 19 garde sa clé");
  assert.equal(P.NIVEAUX.A1, 9);
  assert.equal(P.NIVEAUX_19.A1, 8);
});

test("les rangs (règle 14) : chaque place de la version 19 garde son rang ; les places neuves viennent après, une fois chacune", () => {
  Object.entries(V19.rangs).forEach(([cle, rang]) => {
    const [id, n] = cle.split("-");
    assert.equal(P.rangDe(id, Number(n)), rang, cle);
  });
  const anciens = new Set(Object.values(V19.rangs));
  const max = Math.max(...anciens);
  const neufs = Object.entries(P.NIVEAUX).flatMap(([id, n]) => Array.from({length: n}, (_, i) => `${id}-${i + 1}`)).filter(cle => !(cle in V19.rangs));
  assert.ok(neufs.includes("A1-9"));
  const rangs = neufs.map(cle => { const [id, n] = cle.split("-"); return P.rangDe(id, Number(n)); });
  rangs.forEach((r, i) => assert.ok(r > max, `${neufs[i]} : ${r}`));
  assert.equal(new Set(rangs).size, rangs.length, "une fois chacune");
});

Object.entries(V19.temoins).forEach(([nom, t]) => {
  test(`témoin « ${nom} » (version 19) : relu en version 22, rien de perdu, les places neuves vides`, () => {
    const avant = copie(t.parcours);
    assert.equal(avant.version, 19);
    const p = P.normaliserParcours(copie(avant), {aujourdhui: JOUR});
    assert.equal(p.version, 36);
    t.etoiles.forEach(cle => assert.ok(tenue(p, cle), `${cle} reste gagnée`));
    assert.ok(!tenue(p, "A1-9"), "Passer 10 avec 7 et 6 : à gagner");
    // Chaque champ de chaque étoile de la version 19 est gardé tel quel.
    Object.entries(avant.modules).forEach(([id, ligne]) => {
      Object.entries(ligne).forEach(([champ, valeur]) => {
        if (!Array.isArray(valeur)) return;
        valeur.forEach((v, i) => assert.deepEqual(p.modules[id][champ][i], v, `${id}-${i + 1} ${champ}`));
      });
    });
    // Les ceintures portées restent portées.
    avant.ceintures.forEach((date, i) => { if (date) assert.equal(p.ceintures[i], date, `ceinture ${i + 1}`); });
    assert.equal(p.ceintures.length, 11);
    // Les étoiles gagnées restent ouvertes.
    t.etoiles.forEach(cle => {
      const [id, n] = cle.split("-");
      const e = P.etatEtoile(avant, CARTE, id, Number(n), {aujourdhui: JOUR});
      assert.equal(e && e.etat, "gagnee", cle);
    });
  });
});

test("le CP fini en version 19 : la ceinture reste portée ; « Le CP » redevient incomplet (règle 13), 20 sur 21, Passer 10 avec 7 et 6 ouverte", () => {
  const t = V19.temoins["cp-20"];
  const p = P.normaliserParcours(copie(t.parcours), {aujourdhui: JOUR});
  assert.ok(p.ceintures[0]);
  const cp = CARTE.ordre.filter(c => CARTE.lignes.some(l => l.etage === 1 && l.cles.includes(c)));
  assert.equal(cp.filter(c => tenue(p, c)).length, 20);
  const e = P.etatEtoile(t.parcours, CARTE, "A1", 9, {aujourdhui: JOUR});
  assert.notEqual(e.etat, "fermee", "elle attend Passer 10 avec 9 et 8, gagnée");
  const suite = P.continuer(p, CARTE, {aujourdhui: JOUR, sansPaquet: true});
  assert.equal(`${suite.module}-${suite.niveau}`, "A1-9", "Continuer propose Passer 10 avec 7 et 6");
  // Un élève neuf : elle est fermée tant que Passer 10 avec 9 et 8 n'est pas gagnée.
  assert.equal(P.etatEtoile(P.creerParcours(), CARTE, "A1", 9, {aujourdhui: JOUR}).etat, "fermee");
});

test("G9 : un élève du CP en route ne perd pas de quart de ceinture (5, 10, 15 étoiles sur 20 → 1, 2, 3 quarts)", () => {
  [[5, 1], [10, 2], [15, 3]].forEach(([n, quarts]) => {
    const t = V19.temoins[`cp-${n}`];
    const p = P.normaliserParcours(copie(t.parcours), {aujourdhui: JOUR});
    const c = P.etatCeintures(p, CARTE);
    assert.equal(c.prochaine, 1, `cp-${n}`);
    assert.equal(c.quarts, quarts, `cp-${n} : ${c.etoiles} sur ${c.total}`);
    assert.equal(c.total, 21);
  });
  // Une copie déjà en version 20 : les quarts calculés, sans rien garder (15 sur 21 → 2).
  const v20 = P.normaliserParcours(copie(V19.temoins["cp-15"].parcours), {aujourdhui: JOUR});
  v20.quarts[0] = 0;
  assert.equal(P.etatCeintures(P.normaliserParcours(copie(v20)), CARTE).quarts, 2);
});

test("Doubles et presque-doubles gagnée en version 19 sans Doubles jusqu'à 10 : elle reste gagnée et ouverte ; Doubles jusqu'à 10 est à faire", () => {
  const t = V19.temoins["presque-doubles-sans-doubles"];
  assert.ok(t.etoiles.includes("A1-7") && !t.etoiles.includes("M1-1"));
  const p = P.normaliserParcours(copie(t.parcours), {aujourdhui: JOUR});
  assert.ok(tenue(p, "A1-7") && tenue(p, "A1-8") && !tenue(p, "M1-1"));
  const m11 = P.etatEtoile(t.parcours, CARTE, "M1", 1, {aujourdhui: JOUR});
  assert.notEqual(m11.etat, "fermee", "Doubles jusqu'à 10 : ouverte (Les amis de 10 et 10 + un chiffre sont gagnées)");
  const a19 = P.etatEtoile(t.parcours, CARTE, "A1", 9, {aujourdhui: JOUR});
  assert.notEqual(a19.etat, "fermee", "Passer 10 avec 7 et 6 attend l'étoile juste avant, gagnée");
});

test("la place sur le serveur : applis.php demande la version 20", async () => {
  const applis = await lire("../_serveur/public/lib/applis.php");
  assert.match(applis, /'version_min' => 29/);
});
