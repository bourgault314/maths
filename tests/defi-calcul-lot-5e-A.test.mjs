// Défi calcul — lot 5e-A « l'étage de la 5e » (02/12/2026), première moitié :
// la table des modules de tout le collège (carte v3), la version 19 de la
// progression, la place sur le serveur, l'étoile de 6e « Quotient et reste :
// diviseur à deux chiffres » (M11-3), la 5e cachée (réglage 7, défaut 6,
// « ?essai=1 »), les ceintures du collège, les onglets en deux rangées et la
// classe sous le nom de la ceinture (choix de Gwenaël du 02/12).
//
// Les témoins de version 18 (tests/defi-calcul-lot-5e-A-version-18.json) sont
// des progressions JOUÉES par le moteur du main d'avant le lot (45032d97) :
// la 6e finie avec sa ceinture, une 6e commencée, un début. Les rangs de la
// version 18 (tests/defi-calcul-lot-5e-A-rangs-18.json) viennent du même
// moteur.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFile(new URL(chemin, import.meta.url), "utf8");
const V18 = JSON.parse(await lire("./defi-calcul-lot-5e-A-version-18.json"));
const RANGS_18 = JSON.parse(await lire("./defi-calcul-lot-5e-A-rangs-18.json")).rangs;
const CARTE = CORE.carte();
const copie = x => JSON.parse(JSON.stringify(x));
const PAR_ETOILE = ["b", "e", "a", "x", "r", "q", "pe", "d", "s", "ar", "g", "w"];

// ------------------------------------------------------------ la table v3

test("la table du collège (carte v3, partie 6) : chaque module à son nombre d'étoiles définitif, cinq modules neufs à la fin", () => {
  const attendu = {R1: 1, R2: 2, R3: 1, R4: 2, R5: 3, R6: 2, C2: 5, C5: 2, X1: 3, X2: 2, X3: 2, X4: 2, X5: 2, X6: 2, X7: 3,
    M4: 10, M11: 3, D11: 2, D13: 1, D15: 2, F7: 2, F10: 2, F12: 2, F13: 3, P1: 4, P2: 3, P3: 3, P4: 4, E1: 6, L1: 4, L2: 10, F15: 3, M14: 1};
  // (Lot CP « Jusqu'à 20 », version 20 : C2, L2 et F15 ont les places de la 3e en plus — C2-5, L2-9 et
  // L2-10, F15-3 ; sept modules neufs après M14, P5 et les six lignes de la seconde.)
  Object.entries(attendu).forEach(([id, n]) => assert.equal(P.NIVEAUX[id], n, id));
  assert.deepEqual(P.CODES.slice(0, 103).slice(-29, -7) /* (lot « la première » : sept codes de plus au bout) */, ["D16", "E1", "L1", "L2", "F15", "M14", "P5", "X8", "X9", "R7", "E2", "L3", "P6", "L4", "E3", "P8", "R8", "N1", "N2", "P7", "M15", "G1"] /* (lot « la seconde complète » : G1) */ /* (lot « les manques du collège » : quatre de plus) */, "les neufs après D16 : l'ordre d'avant ne bouge pas");
  assert.deepEqual(P.CODES.slice(0, 103).slice(0, -28) /* (lot « la première » : sept codes de plus) */, Object.keys(P.NIVEAUX_18), "les codes d'avant, dans le même ordre");
  assert.deepEqual(P.CODES.slice(0, 103).slice(0, -23) /* (lot « la première » : sept codes de plus) */, Object.keys(P.NIVEAUX_19), "lot CP « Jusqu'à 20 » : les codes de la version 19, dans le même ordre");
  // Le noyau et la progression disent la même table.
  CARTE.modules.forEach(m => assert.equal(m.niveaux, P.NIVEAUX[m.id], m.id));
  assert.equal(CARTE.modules.length, 115); // (lot « la première » : S1, Q1 et cinq places) // (lot « la seconde complète » : G1) // (lot « les manques du collège » : N1, N2, P7, M15) // (lot CP « Jusqu'à 20 » : sept réservés de plus ; lot « corrections de la 3e » : quatre)
  // Rien de réservé n'est jouable : seules M11-3 et les étoiles d'avant le sont.
  const jouables = CARTE.modules.flatMap(m => m.paliers.map((pal, i) => (pal ? `${m.id}-${i + 1}` : null)).filter(Boolean));
  assert.equal(jouables.length, 364) /* (lot « Décimaux : un peu de tout » : D14-3) */; // (lot « la première », C : sept de plus) /* (lot « la seconde complète » : sept de plus) */ /* (lot « les manques du collège » : dix de plus) */ /* (lot « la seconde » : seize de plus) */ // (lot CP « Jusqu'à 20 » : A1-9) // (lot « compléter le cycle 4 » : D14-2, F15-2, L2-6) (lot 4e-B1 : huit de plus) // (lot 4e-A1 : les cinq relatifs × et ÷) // (lot 5e-C2a : une de plus ; lot 5e-C1 : cinq de plus ; lot 5e-B1 : huit de plus ; lot 5e-B2 : cinq de plus ; lot 5e-A2 : les six relatifs) // (lot 5e-C2b : trois de plus) // (lot 4e-A2 : les sept fractions × et ÷) // (lot 3e-A : sept de plus) // (lot 3e-B : treize de plus) // (lot « ajouts de la 3e » : quatre de plus) // (lot « la première » : neuf de plus)
  assert.ok(jouables.includes("M11-3"));
  // (Lot 5e-B2 : M4-9 se joue — « Décomposer avec les tables ».)
  // (Lot 5e-C2a : E1-1 se joue — « Équations : 𝑥 + b = c et a𝑥 = c » ; E1-2 non.)
  [] /* (lot « la seconde » : la seconde se joue aussi, X8-1, L3-1, P6-1) */ /* (lot 3e-B : E1-4, L2-8 et P4-4 se jouent ; la seconde, non) */ /* (lot 4e-B2 : E1-2 se joue) (lot 3e-A : X6-2 aussi) */.forEach(cle => assert.ok(!jouables.includes(cle), cle));
  assert.ok(jouables.includes("E1-1"));
  assert.ok(jouables.includes("M4-9"));
});

test("les rangs (règle 14) : chaque place de la version 18 garde son rang ; les places neuves viennent après, une fois chacune", () => {
  Object.entries(RANGS_18).forEach(([cle, rang]) => {
    const [id, n] = cle.split("-");
    assert.equal(P.rangDe(id, Number(n)), rang, cle);
  });
  // Les places d'aujourd'hui : chacune son rang, retrouvé par competenceDeRang.
  const vus = new Map();
  P.CODES.forEach(id => {
    for (let n = 1; n <= P.NIVEAUX[id]; n += 1) {
      const r = P.rangDe(id, n);
      assert.ok(!vus.has(r), `${id}-${n} et ${vus.get(r)} : le même rang ${r}`);
      vus.set(r, `${id}-${n}`);
      assert.deepEqual(P.competenceDeRang(r), {module: id, niveau: n});
    }
  });
  assert.ok(P.rangDe("M4", 9) >= 247 && P.rangDe("M11", 3) >= 247, "les deux places neuves jouables ou réservées viennent après la version 18");
  // Une place réservée disparue (R1-2) : son rang ne rend plus rien.
  assert.equal(P.competenceDeRang(RANGS_18["R1-2"]), null);
});

// ------------------------------------------------------------ la version 19

test("la version 19 : VERSION et VERSION_CARTE ensemble ; neuf ceintures ; le serveur refuse une page de version 18", async () => {
  // (Lot CP « Jusqu'à 20 » : 20, dix ceintures.)
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « journal des étoiles » : 25) */ /* (lot « les manques du collège » : 24) */ /* (lot « la seconde » : 23) */;
  assert.equal(CORE.VERSION_CARTE, 36); // (lot « les manques du collège »)
  const neuf = P.creerParcours();
  assert.equal(neuf.ceintures.length, 11); // (lot « la première »)
  assert.equal(neuf.paliers.length, 11); /* (lot « la première ») */
  assert.equal(neuf.quarts.length, 11); /* (lot « la première ») */
  const applis = await lire("../_serveur/public/lib/applis.php");
  assert.match(applis, /'version_min' => 29,/);
  const motif = applis.match(/'motifs' => \['\/\^\(\?:(A1\|[^)]*)\)\\z\/'/)[1].split("|");
  assert.deepEqual(motif, [...P.CODES], "les cinq modules neufs sont dans la liste autorisée, dans l'ordre du moteur");
  // La copie du professeur, octet pour octet.
  assert.equal(await lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"), await lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"));
  assert.equal(await lire("../outils/calcul_mental/defi_calcul_core.js"), await lire("../_serveur/public/prof/defi_calcul_core.js"));
});

Object.entries(V18.temoins).forEach(([nom, t]) => {
  test(`version 18 « ${nom} » relue en version 19 sans rien perdre (${t.quoi})`, () => {
    assert.equal(t.parcours.version, 18);
    const avant = copie(t.parcours);
    const lu = P.normaliserParcours(t.parcours, {aujourdhui: t.vu.jour});
    assert.deepEqual(t.parcours, avant, "la copie lue n'est pas touchée");
    assert.equal(lu.version, 36); // (lot « les manques du collège » : 24) // (lot CP « Jusqu'à 20 » : relue en version 20 ; lot « correctifs de la relecture 3e-B » : 21)
    // Chaque place jouable en version 18 : tout est à sa place.
    Object.entries(avant.modules).forEach(([id, ligne]) => {
      PAR_ETOILE.forEach(champ => {
        // (Un module réservé raccourci — D11, R1… — : ses places coupées étaient vides.)
        const k = Math.min(ligne[champ].length, P.NIVEAUX[id]);
        assert.deepEqual(lu.modules[id][champ].slice(0, k), ligne[champ].slice(0, k), `${id}.${champ}`);
        ligne[champ].slice(k).forEach(v => assert.ok(!v, `${id}.${champ} : une place coupée n'était pas vide`));
      });
      assert.deepEqual(lu.modules[id].c, ligne.c, `${id}.c`);
    });
    // Les places neuves : vides.
    ["M4", "M11"].forEach(id => {
      const l = lu.modules[id];
      if (!l) return;
      // (M4-10, « Diviser avec les tables », est la dernière place de M4 : vide aussi.)
      const i = P.NIVEAUX[id] - 1;
      assert.deepEqual([l.b[i], l.d[i], l.r[i], l.g[i], l.w[i]], [0, null, 0, 0, 0], `${id}-${i + 1} vide`);
    });
    // La séance, le journal, les jours, les calculs ratés : tels quels ; les ceintures : six places, puis trois vides.
    ["seance", "seances", "journal", "jours", "rates", "epoque"].forEach(champ => assert.deepEqual(lu[champ], avant[champ], champ));
    // (Lot CP « Jusqu'à 20 » : dix places, quatre vides.)
    assert.deepEqual(lu.ceintures, [...avant.ceintures, null, null, null, null, null] /* (lot « la première ») */);
    assert.deepEqual(lu.paliers, [...avant.paliers, null, null, null, null, null] /* (lot « la première ») */);
    assert.deepEqual(lu.quarts, [...avant.quarts, 0, 0, 0, 0, 0] /* (lot « la première ») */);
    // Ce que l'élève voit : les mêmes états pour chaque étoile d'avant, les mêmes ceintures.
    // (Lot « le jour validé » : la 5e se montre par défaut ; le témoin a été vu jusqu'à la 6e.)
    const carte = P.carteEleve(lu, CARTE, {aujourdhui: t.vu.jour, palier: 6});
    const etats = Object.fromEntries(carte.etages.flatMap(e => e.lignes.flatMap(l => l.etoiles)).map(e => [e.cle, e.etat]));
    // (Lot CP « Jusqu'à 20 » : « Doubles et presque-doubles » vient après « Doubles jusqu'à 10 » —
    // étoile neuve depuis le lot V2, elle attend celle juste avant elle : gagnée, elle l'ouvre (elle
    // attendait « 10 + un chiffre ») ; rien ne se ferme. Le CP a une étoile de plus, « Passer 10 avec 7 et 6 ».)
    const ouvertes = new Set(nom === "debut" ? ["A1-7"] : []);
    Object.entries(t.vu.etats).forEach(([cle, etat]) => assert.equal(etats[cle], ouvertes.has(cle) ? "aGagner" : etat, cle));
    ouvertes.forEach(cle => assert.equal(t.vu.etats[cle], "fermee", cle));
    carte.etages.forEach(e => {
      const vu = t.vu.etages.find(x => x[0] === e.etage);
      assert.equal(e.ceinture || null, vu[3], `ceinture de l'étage ${e.etage}`);
      if (e.etage < 6) assert.deepEqual([e.etoiles, e.total], [vu[1], vu[2] + (e.etage === 1 ? 1 : 0) + (e.etage === 5 ? 2 : 0) + (e.etage === 4 ? 1 : 0) + ([0, 0, 6, 9, 9, 4][e.etage] || 0) /* (lots « les étoiles qui manquent », « heures et durées », « Diviser avec les tables ») */], `étage ${e.etage}`); // (lot « les manques du collège » : « Arrondi à l'unité » au CM2) (lot « la proportionnalité au CM1 et au CM2 » : P7-3 au CM1, P7-4 au CM2)
    });
    // Stable : relire la version 19 ne change rien.
    assert.deepEqual(P.normaliserParcours(lu, {aujourdhui: t.vu.jour}), lu);
  });
});

test("la 6e finie en version 18 : la ceinture bleue reste portée ; « La 6e » redevient incomplète (règle 13) — 23 sur 24, l'étoile neuve à gagner", () => {
  const t = V18.temoins["sixieme-finie"];
  const lu = P.normaliserParcours(t.parcours, {aujourdhui: t.vu.jour});
  const carte = P.carteEleve(lu, CARTE, {aujourdhui: t.vu.jour});
  const sixieme = carte.etages.find(e => e.etage === 6);
  assert.deepEqual([sixieme.etoiles, sixieme.total], [23, 35]); // (lot « les manques du collège » : cinq étoiles de 6e de plus) /* (lot « Décimaux : un peu de tout » : 30 en 6e) */
  assert.equal(sixieme.ceinture, t.parcours.ceintures[5], "la ceinture gagnée ne se reprend jamais (règle 12)");
  const m113 = sixieme.lignes.flatMap(l => l.etoiles).find(e => e.cle === "M11-3");
  assert.equal(m113.etat, "aGagner");
  // (Lot CP « Jusqu'à 20 » : « Passer 10 avec 7 et 6 », neuve au CP — « Le CP » redevient incomplet lui aussi,
  // 20 sur 21, sa ceinture gardée ; la carte s'ouvre sur lui, la première ceinture pas complète.)
  const cp = carte.etages.find(e => e.etage === 1);
  assert.deepEqual([cp.etoiles, cp.total], [20, 21]);
  assert.equal(cp.ceinture, t.parcours.ceintures[0], "la ceinture du CP gardée");
  assert.equal(carte.courant, 1, "la carte s'ouvre sur « Le CP », la première ceinture pas complète (« La 6e » avant le lot CP)");
  assert.equal(P.etatCeintures(lu, CARTE).porte, 6);
  // « Je tente » sur M11-3 : elle se gagne, la ceinture ne bouge pas.
  const r = P.appliquerTentative(lu, {module: "M11", niveau: 3, reponses: Array.from({length: 6}, () => ({juste: true}))}, {aujourdhui: t.vu.jour, carte: CARTE});
  assert.ok(r.reussi);
  assert.equal(r.parcours.ceintures[5], t.parcours.ceintures[5]);
  assert.equal(P.carteEleve(r.parcours, CARTE, {aujourdhui: t.vu.jour}).etages.find(e => e.etage === 6).etoiles, 24);
});

test("la 6e commencée : M11-3 est au bout de « Je multiplie, je divise », fermée tant que l'étoile d'avant n'est pas gagnée", () => {
  const ligne = CARTE.lignes.find(l => l.etage === 6 && l.cles.includes("M11-3"));
  assert.deepEqual(ligne.cles, ["M9-1", "M10-3", "M12-3", "M9-2", "M11-3"]);
  assert.equal(ligne.nom, "Je multiplie, je divise");
  const t = V18.temoins["en-route-6e"];
  const lu = P.normaliserParcours(t.parcours, {aujourdhui: t.vu.jour});
  const etoile = P.carteEleve(lu, CARTE, {aujourdhui: t.vu.jour}).etages.find(e => e.etage === 6).lignes.flatMap(l => l.etoiles).find(e => e.cle === "M11-3");
  const avant = P.carteEleve(lu, CARTE, {aujourdhui: t.vu.jour}).etages.find(e => e.etage === 6).lignes.flatMap(l => l.etoiles).find(e => e.cle === "M9-2");
  assert.equal(etoile.etat, avant.etat === "gagnee" ? "aGagner" : "fermee");
  // (Lot 5e-A2 : la dernière de la 6e ; les relatifs viennent après, au palier 7.)
  // (Lot « Décimaux : un peu de tout » : D14-3, le mélange des décimaux, vient après elle.)
  assert.equal(CORE.ORDRE.filter(cle => CORE.niveauDe(cle).niveau.palier <= 6 && !/^[HO]/.test(cle)).slice(-2)[0], "M11-3", "au bout de l'ordre de la carte : elle ne passe devant rien");
});

test("une copie de version 18 trafiquée ne donne rien aux places qu'une page d'avant ne jouait pas (M4-9, M11-3, R1, E1…)", () => {
  const J = "2026-12-02";
  const brut = copie(V18.temoins.debut.parcours);
  brut.modules.M11 = {vu: J, b: [5, 5, 7], d: [J, J, J], e: [J, J, J]};
  brut.modules.M4 = {vu: J, b: [0, 0, 0, 0, 0, 0, 0, 0, 6], d: [null, null, null, null, null, null, null, null, J]};
  brut.modules.R1 = {vu: J, b: [7, 7], d: [J, J]};
  brut.modules.E1 = {vu: J, b: [7, 7, 7, 7, 7, 7], d: [J, J, J, J, J, J]};
  brut.modules.P1 = {vu: J, b: [3, 7, 7, 3], d: [J, J, J, J]};
  const lu = P.normaliserParcours(brut, {aujourdhui: J});
  assert.deepEqual(lu.modules.M11.b, [5, 5, 0], "M11-3 vide");
  assert.deepEqual(lu.modules.M4.b, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "M4-9 et M4-10 vides");
  assert.deepEqual(lu.modules.R1.b, [0], "R1 réservé : vide, coupé à sa taille");
  assert.ok(!lu.modules.E1, "un module neuf n'existe pas dans une copie d'avant");
  assert.deepEqual(lu.modules.P1.b, [3, 0, 0, 3], "P1-2 et P1-3 étaient réservés");
  // En version 19, une copie qui porte M11-3 la garde (c'est une étoile).
  const v19 = Object.assign(copie(lu), {modules: Object.assign(copie(lu.modules), {M11: {vu: J, b: [5, 5, 4], d: [J, J, J], e: [J, J, J]}})});
  assert.deepEqual(P.normaliserParcours(v19, {aujourdhui: J}).modules.M11.b, [5, 5, 4]);
});

test("deux appareils : une copie de version 18 et une de version 19 se réunissent dans les deux sens, sans rien perdre", () => {
  const t = V18.temoins["en-route-6e"];
  const J = t.vu.jour;
  const v19 = P.normaliserParcours(t.parcours, {aujourdhui: J});
  const gagne = P.appliquerTentative(v19, {module: "A1", niveau: 1, reponses: [{juste: true}]}, {aujourdhui: J, carte: CARTE}).parcours;
  const ab = P.fusionner(gagne, t.parcours, {aujourdhui: J, carte: CARTE});
  const ba = P.fusionner(t.parcours, gagne, {aujourdhui: J, carte: CARTE});
  assert.deepEqual(ab, ba);
  assert.equal(ab.version, 36); // (lot « les manques du collège »)
  assert.deepEqual(ab.rates, P.normaliserParcours(t.parcours, {aujourdhui: J}).rates);
  // Un onglet de version 18 resté ouvert : la case de l'appareil en 19 est « plus récente » pour lui ; ici, la case de 18 est
  // relue et réécrite en 19 (caseAncienne).
  const stockage = new Map();
  const s = {getItem: k => (stockage.has(k) ? stockage.get(k) : null), setItem: (k, v) => stockage.set(k, String(v)), removeItem: k => stockage.delete(k), key: i => [...stockage.keys()][i], get length() { return stockage.size; }};
  s.setItem(P.CLE_STOCKAGE, JSON.stringify(t.parcours));
  assert.equal(P.caseAncienne(s, ""), true);
  assert.equal(P.versionEnAvance(s, ""), false);
  s.setItem(P.CLE_STOCKAGE, JSON.stringify(Object.assign(copie(t.parcours), {version: 37}))); // (lot « la première » : 27) (lot « la seconde » : 24 ; lot « les manques du collège » : 25)
  assert.equal(P.versionEnAvance(s, ""), true, "une case plus récente : la page passe en lecture seule");
});

// ------------------------------------------------------------ deux onglets, deux clés (correctif)

// Correctif 5e-A (relecture de Codex du 02/12, point bloquant) : sur le même appareil, une page de version 18 restée
// ouverte et une page de version 19. Elles avaient la même clé : entre la lecture et l'écriture de l'une, l'autre
// pouvait écrire, et une étoile disparaissait. La version 19 écrit sous une clé neuve ; l'ancienne case est relue et
// réunie, jamais écrasée.
function stockageDeTest() {
  const m = new Map();
  return {getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k),
    key: i => [...m.keys()][i], get length() { return m.size; }, m};
}
// Une page de version 18 qui range sa case : elle écrit TOUTE sa progression sous l'ancienne clé (sauver de 45032d97).
const ecrireEn18 = (s, cle, parcours) => s.setItem(cle, JSON.stringify(Object.assign(copie(parcours), {version: 18})));
const gagner = (parcours, id, n, jour = "2026-12-02") => {
  const p = copie(parcours);
  const ligne = p.modules[id] || {vu: jour, b: [], e: [], a: [], x: [], r: [], q: [], pe: [], d: [], s: [], ar: [], g: [], w: [], c: {}};
  const k = P.NIVEAUX[id];
  PAR_ETOILE.forEach(champ => { ligne[champ] = Array.from({length: k}, (_, i) => (ligne[champ] || [])[i] ?? (/^[eqds]$/.test(champ) ? null : 0)); });
  ligne.b[n - 1] = 1; ligne.e[n - 1] = jour; ligne.d[n - 1] = jour; ligne.g[n - 1] = 1;
  p.modules[id] = ligne;
  return p;
};
const tenue = (parcours, id, n) => Boolean(parcours.modules[id] && parcours.modules[id].b[n - 1] > 0);

test("deux onglets (correctif) : la version 19 a sa clé ; une écriture de la version 18 glissée entre deux ne fait rien perdre", () => {
  const J = "2026-12-02";
  const s = stockageDeTest();
  const cle18 = P.cleStockage("", s, P.CLE_STOCKAGE_18);
  assert.equal(cle18, "mathsgo-defi-calcul-parcours", "l'ancienne clé, celle des versions 12 à 18");
  // (Lot CP « Jusqu'à 20 » : la version 20 a sa clé à son tour ; « progression » est celle de la version 19.)
  assert.equal(P.cleStockage("", s), "mathsgo-defi-calcul-progression-36", "la clé neuve"); // (lot « les manques du collège » : 24)
  assert.equal(P.cleStockage("", s, P.CLE_STOCKAGE_19), "mathsgo-defi-calcul-progression", "la clé de la version 19");
  const v18 = V18.temoins["en-route-6e"].parcours;
  ecrireEn18(s, cle18, v18);
  // La page de version 19 démarre : elle lit l'ancienne case.
  let page19 = P.charger(s, "");
  assert.equal(page19.version, 36); /* (lot « les manques du collège ») */ // (lot CP « Jusqu'à 20 » : la page d'aujourd'hui est en version 20 ; lot « correctifs de la relecture 3e-B » : 21)
  assert.equal(tenue(page19, "M11", 2), true, "ce que la version 18 avait est là");
  assert.equal(P.caseAncienne(s, ""), false, "rien de neuf dans l'ancienne case depuis la lecture");
  // Les deux onglets lisent, puis la version 19 range M11-3, puis la version 18 range une étoile à elle (A2-6) —
  // l'ordre du scénario de Codex.
  const page18 = gagner(v18, "A2", 6);
  page19 = gagner(page19, "M11", 3, J);
  assert.equal(P.sauver(s, page19, ""), true);
  ecrireEn18(s, cle18, page18);
  assert.equal(tenue(JSON.parse(s.getItem(P.cleStockage("", s))), "M11", 3), true, "la version 18 n'a pas écrit par-dessus la version 19");
  assert.equal(P.versionEnAvance(s, ""), false);
  // La page de version 19 range son geste suivant : elle voit que l'ancienne case a changé, et la réunit d'abord.
  assert.equal(P.caseAncienne(s, ""), true, "l'ancienne case a changé");
  const relue = P.avecLaCaseDuMoment(s, "", page19, {aujourdhui: J, carte: CARTE});
  assert.equal(relue.lectureSeule, false);
  assert.ok(tenue(relue.parcours, "M11", 3) && tenue(relue.parcours, "A2", 6), "les deux étoiles");
  assert.equal(P.caseAncienne(s, ""), false, "réunie une fois");
  P.sauver(s, relue.parcours, "");
  // Fermée, rouverte hors ligne : tout est là. L'ancienne case n'a pas été retirée.
  const rouverte = P.charger(s, "");
  assert.ok(tenue(rouverte, "M11", 3) && tenue(rouverte, "A2", 6) && tenue(rouverte, "M11", 2));
  assert.ok(s.getItem(cle18), "l'ancienne case reste : une page de version 18 peut encore y écrire");
  // L'autre ordre : la version 18 range, puis la version 19 range sans avoir rien relu — rien ne se perd non plus,
  // la réunion d'après rattrape tout (la version 18 écrit toujours toute sa progression).
  ecrireEn18(s, cle18, gagner(page18, "A3", 1));
  P.sauver(s, gagner(rouverte, "M11", 1), "");
  const encore = P.charger(s, "");
  assert.ok(tenue(encore, "A3", 1) && tenue(encore, "M11", 3) && tenue(encore, "A2", 6));
});

test("deux onglets (correctif) : effacer, recommencer, une époque abîmée, la purge, un code", () => {
  const J = "2026-12-02";
  const v18 = V18.temoins["en-route-6e"].parcours;
  // « Effacer mon historique » : la case neuve repart vide, d'une époque plus haute ; une page de version 18 qui
  // récrit son ancienne case ensuite ne fait rien revenir.
  let s = stockageDeTest();
  const cle18 = P.cleStockage("", s, P.CLE_STOCKAGE_18);
  ecrireEn18(s, cle18, v18);
  P.sauver(s, P.charger(s, ""), "");
  assert.equal(P.effacer(s, ""), true);
  assert.equal(s.getItem(cle18), null, "l'ancienne case est retirée");
  let vide = P.charger(s, "");
  assert.equal(Object.keys(vide.modules).length, 0);
  assert.equal(vide.epoque, 1);
  ecrireEn18(s, cle18, v18);
  vide = P.charger(s, "");
  assert.equal(Object.keys(vide.modules).length, 0, "l'ancienne case, d'une époque plus basse, perd en bloc");
  assert.equal(P.caseAncienne(s, ""), false);
  // Une époque PLUS HAUTE dans l'ancienne case (abîmée : une page de version 18 n'apprend plus rien du serveur) :
  // ramenée à celle de la case neuve, ses étoiles rejoignent les autres.
  s = stockageDeTest();
  P.sauver(s, gagner(P.creerParcours(), "M11", 3, J), "");
  ecrireEn18(s, cle18, Object.assign(copie(v18), {epoque: 999999}));
  const reunie = P.charger(s, "");
  assert.equal(reunie.epoque, 0);
  assert.ok(tenue(reunie, "M11", 3) && tenue(reunie, "M11", 2));
  // Une case neuve plus récente que ce moteur (une version 26 depuis le lot « les manques du collège ») : rendue telle quelle, rien n'est réuni.
  s.setItem(P.cleStockage("", s), JSON.stringify(Object.assign(P.creerParcours(), {version: 37}))) /* (lot « la première ») */;
  assert.equal(P.versionEnAvance(s, ""), true);
  // Sous un code : les deux clés portent l'empreinte du code, jamais le code ; la purge retire les deux.
  s = stockageDeTest();
  const code = "ABC234";
  const neuve = P.cleStockage(code, s);
  const ancienne = P.cleStockage(code, s, P.CLE_STOCKAGE_18);
  assert.ok(neuve.startsWith("mathsgo-defi-calcul-progression-36:") && ancienne.startsWith("mathsgo-defi-calcul-parcours:"));
  assert.equal(neuve.split(":")[1], ancienne.split(":")[1], "la même empreinte");
  ecrireEn18(s, ancienne, v18);
  P.sauver(s, P.charger(s, code), code);
  assert.equal(P.clesRevelentUnCode(s), false);
  P.sauverSync(s, code, {revision: 1, dirty: false, detache: false, maj: Date.parse("2026-01-01T00:00:00Z")});
  assert.equal(P.purger(s, {maintenant: Date.parse("2026-12-02T00:00:00Z")}), 1);
  assert.deepEqual([s.getItem(neuve), s.getItem(ancienne)], [null, null], "la purge retire les deux cases");
});

// ------------------------------------------------------------ la place sur le serveur

test("la place : le pire cas de toute la table du collège tient sous les plafonds de Défi calcul (3 000 clés, 60 000 octets ; 100 000 depuis le lot « journal des étoiles »)", async () => {
  const {parcoursComplet} = await import("../scripts/generer-parcours-reference-defi-calcul.mjs");
  const pire = P.mesurer(parcoursComplet({pire: true, causes: P.SEUILS.causes}));
  // (Lot CP « Jusqu'à 20 », version 20 : 2 380 clés, 47 125 octets — 2 191 et 44 105 en version 19.)
  assert.deepEqual(pire, {cles: 3261, octets: 96287} /* (lot « Je fais le point » : 2 814 et 83 112 avant ; ordres à la borne gardés, relecture Codex) */ /* (lot « le carnet de l'année » : 2 813 et 77 401 avant) */ /* (lot « la première » : 2 624 et 74 009 avant) */, "lot « la seconde complète » (version 26) : 2 624 et 74 009 ; lot « journal des étoiles » (version 25) : 2 597 et 73 317 (100 calculs ratés, le journal des étoiles plein) ; la carte v3 l’estimait à 2 190 clés et 47 500 octets (version 19) ; 2 380 et 47 125 en version 20, 2 488 et 48 261 en version 21 (quatre places réservées), 2 596 et 49 806 en version 24 (dix étoiles de plus)");
  assert.ok(pire.cles < 4000 && pire.octets < 120000); // (lot « journal des étoiles » : 60 000 avant)
  // Correctif 5e-A (relecture de Codex) : le majorant — chaque champ de chaque place à sa plus grande largeur, même quand
  // deux valeurs ne vont pas ensemble dans le jeu. Aucune progression ne dépasse : 810 clés et 12 549 octets de marge (lot « le jour validé » : 60 jours de travail au lieu de 14).
  const {majorantParChamp} = await import("../scripts/generer-parcours-reference-defi-calcul.mjs");
  const majorant = majorantParChamp();
  assert.deepEqual(P.mesurer(majorant), {cles: 3271, octets: 102250} /* (lot « les types de J’apprends » : 2 814 et 88 958 avant) */ /* (lot « Je fais le point » : 2 813 et 88 387 avant) */ /* (lot « le carnet de l'année » : 2 812 et 82 676 avant) */); // (lot « la seconde complète » : 2 596 et 78 174 avant) // (lot « journal des étoiles » : 2 595 et 53 663 avant) // (lot « les manques du collège » : 2 487 et 51 982 avant) // (lot CP « Jusqu'à 20 » : 621 clés et 9 230 octets de marge ; 2 190 et 47 451 en version 19)
  assert.equal((await lire("../_serveur/tests/parcours-majorant-defi-calcul.json")).trim(), JSON.stringify(majorant),
    "relance « node scripts/generer-parcours-reference-defi-calcul.mjs --majorant »");
  const applis = await lire("../_serveur/public/lib/applis.php");
  assert.match(applis, /'cles_max' => 4000,\s*'octets_max' => 120000,/); // (lot « journal des étoiles »)
});

// ------------------------------------------------------------ la 5e cachée

// Lot « le jour validé » (04/12/2026, choix de Gwenaël) : la 5e est finie,
// elle n'est plus cachée — le défaut devient 7 (voir
// defi-calcul-lot-jour-valide.test.mjs). Ce test garde ce qui ne change pas.
test("« La 5e » (depuis le lot « le jour validé ») : le défaut est la 5e (la 4e depuis le lot « ouvrir la 4e »), 6 se règle ; un étage sans étoile ne se montre jamais", async () => {
  assert.equal(P.SEUILS.seance.paliers, 11, "le défaut (lot « ouvrir la 4e » : la 4e)"); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(P.SEUILS.seance.etagesMax, 11, /* (lot « la première » : 11) */ /* (lot « la seconde » : 10) */ "le plus haut réglage (lot 4e-A1 : la 4e, cachée, se règle ; lot 3e-A : la 3e)");
  assert.deepEqual(P.reglagesParDefaut(), {minutes: 10, palier: 11}); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(P.reglagesDeSeance({"defi-calcul": {etage: 6}}).palier, 6);
  assert.equal(P.reglagesDeSeance({"defi-calcul": {etage: 8}}).palier, 8, "lot 4e-A1 : 8 se règle");
  assert.equal(P.reglagesDeSeance({}).palier, 11); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(P.reglagesDeSeance({"defi-calcul": {etage: 7}}).palier, 7, "lot « ouvrir la 4e » : 7 se règle");
  const p = P.creerParcours();
  assert.deepEqual(P.carteEleve(p, CARTE, {aujourdhui: "2026-12-02"}).etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « ajouts de la 3e » : la 3e sans réglage) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.deepEqual(P.carteEleve(p, CARTE, {aujourdhui: "2026-12-02", prof: true}).etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « ajouts de la 3e » : la 3e sans réglage) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.deepEqual(P.carteEleve(p, CARTE, {aujourdhui: "2026-12-02", palier: 7}).etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7]);
  // L'étage 9 est déclaré, sans étoile : jamais montré. (Lot 4e-A1 : le 8
  // a ses étoiles, caché par défaut — tests/defi-calcul-lot-4e-A1.test.mjs.)
  assert.deepEqual(P.carteEleve(p, CARTE, {aujourdhui: "2026-12-02", palier: 8}).etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(P.carteEleve(p, CARTE, {aujourdhui: "2026-12-02", palier: 6}).etages.map(e => e.etage), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(CORE.PALIERS.slice(6).map(x => [x.n, x.nom]), [[7, "La 5e"], [8, "La 4e"], [9, "La 3e"], [10, "La seconde"], [11, "La première, spécialité maths"]]); /* (lot « la première ») */ // (lot « la seconde »)
  const applis = await lire("../_serveur/public/lib/applis.php");
  assert.match(applis, /'etage' => \['choix' => \[11, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10\]\]/); // (lot 3e-A : 9 se règle) (lot 4e-A1 : 8, la 4e cachée ; lot « ouvrir la 4e » : 8 en tête, le défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.doesNotMatch(page, /ESSAI_5E/);
  const prof = await lire("../_serveur/public/prof/index.php");
  assert.match(prof, /\[7, "Ceinture violette · 5e", "Ceinture violette · 5e"\],/); // (lot 4e-A1 : la 4e en préparation après)
  assert.match(prof, /haut = Math\.max\(6, c\.palier, \.\.\.c\.elevePalier\.values\(\)\);/);
  // (Lot 4e-A1 : « le défaut » et « le plus haut » se séparent — la 4e est
  // en préparation : le défaut reste la 5e, le plus haut devient 8.)
  assert.match(prof, /const PALIER_CALCUL_HAUT = PALIERS_CALCUL\.length;\s+const PALIER_CALCUL_DEFAUT = Math\.max\(\.\.\.PALIERS_CALCUL\.filter\(ligne => !ligne\[3\]\)\.map\(\(\[n\]\) => n\)\);/);
  assert.match(prof, /"defi-calcul": \{paliers: PALIERS_CALCUL, defaut: PALIER_CALCUL_DEFAUT, point: true,/); // (les réglages de Défi conversions, 25/12/2026)
});

test("les ceintures du collège : violette, marron, noire, le nom écrit à côté ; la page du professeur les nomme", async () => {
  assert.deepEqual(CORE.CEINTURES.slice(7).map(c => [c.n, c.nom, c.couleur]), [[7, "Ceinture violette", "#7b42b4"], [8, "Ceinture marron", "#8a4c0a"], [9, "Ceinture noire", "#10294a"], [10, "Ceinture noire, 1er dan", "#10294a"], [11, "Ceinture noire, 2e dan", "#10294a"]]); /* (lot « la première ») */ // (lot « la seconde »)
  const prof = await lire("../_serveur/public/prof/index.php");
  assert.match(prof, /const CLASSES_CEINTURES = \["CP", "CE1", "CE2", "CM1", "CM2", "6e", "5e", "4e", "3e", "2de", "1re spé"\];/); /* (lot « la première ») */
});

// ------------------------------------------------------------ l'étoile de 6e

test("M11-3 « Quotient et reste : diviseur à deux chiffres » : deux cases, un diviseur facile de 11 à 50, un quotient de 2 à 9", () => {
  const trouve = CORE.niveauDe("M11-3");
  assert.equal(trouve.niveau.nom, "Quotient et reste : diviseur à deux chiffres");
  assert.equal(trouve.niveau.palier, 6);
  const tous = trouve.niveau.composer(CORE.mulberry32(7), 4000, []);
  tous.forEach(c => {
    const {n, q, d, r} = c.donnees;
    // Lot « faisable de tête », 23/12 : les multiples se disent de tête — plus de 17, 23 ou 47.
    assert.ok([11, 12, 15, 20, 25, 30, 40, 50].includes(d), `diviseur ${d}`);
    assert.ok(q >= 2 && q <= 9 && r >= 0 && r < d && n === q * d + r && n < 200, c.texte);
    assert.deepEqual(c.attendus, [q, r]);
    assert.match(c.texte, /^\d+ = □ × \d+ \+ □$/);
    if (r === 0) assert.ok(q >= 3, `${c.texte} : un double n'est pas « la division qui tombe juste »`);
  });
});

test("M11-3, les bancs de tirage (règles de construction, partie 4) : tout tombe, rien de constant, pas de blocs, premier calcul variable, pas deux réponses égales", () => {
  const premiers = new Map();
  const sortes = new Set();
  for (let g = 1; g <= 300; g += 1) {
    const t = CORE.genererTentative("M11-3", {graine: g * 7919, base: g});
    assert.ok(t.length >= 6, `${g} : ${t.length} calculs`);
    const s = t.map(c => CORE.sorteDansNiveau("M11-3", c));
    // Les quatre cas tombent ; le reste nul une fois au plus.
    assert.deepEqual([...new Set(s)].sort(), [0, 1, 2, 3], `${g} : ${s}`);
    assert.ok(t.filter(c => c.attendus[1] === 0).length <= 1, `${g} : deux restes nuls`);
    // Pas deux réponses égales à la suite (le quotient et le reste ensemble, ou le reste seul).
    for (let i = 1; i < t.length; i += 1) assert.notEqual(t[i].attendus.join("/"), t[i - 1].attendus.join("/"), `${g} : deux fois ${t[i].attendus}`);
    // Pas de blocs : jamais trois calculs de la même sorte à la suite.
    for (let i = 2; i < s.length; i += 1) assert.ok(!(s[i] === s[i - 1] && s[i] === s[i - 2]), `${g} : un bloc ${s}`);
    premiers.set(t[0].texte, (premiers.get(t[0].texte) || 0) + 1);
    s.forEach(x => sortes.add(x));
  }
  assert.ok(Math.max(...premiers.values()) <= 6, "le premier calcul change d'un « Je tente » à l'autre");
  // Aucune case dont la réponse ne change jamais.
  const tous = CORE.niveauDe("M11-3").niveau.composer(CORE.mulberry32(3), 2000, []);
  assert.ok(new Set(tous.map(c => c.attendus[0])).size >= 6 && new Set(tous.map(c => c.attendus[1])).size >= 20);
  // Rien ne se recopie : ni le quotient, ni le reste n'est un nombre de l'énoncé (hors reste égal au quotient, rare).
  const recopies = tous.filter(c => c.attendus.some(a => a === c.donnees.d || a === c.donnees.n));
  assert.ok(recopies.length / tous.length < 0.02, `${recopies.length} calculs qui recopient`);
});

test("M11-3, l'aide : la barre du tout au-dessus des parts, les multiples dans la phrase ; quand ça tombe juste, ni multiple à chercher, ni case du 0", () => {
  const c = CORE.niveauDe("M11-3").niveau.composer(CORE.mulberry32(5), 1, [])[0];
  const fiche = CORE.moduleDe("M11");
  const A = require("../outils/calcul_mental/defi_calcul_aides.js");
  // (Choix de Gwenaël du 02/12 : la barre pleine du tout, collée au-dessus des parts, pour les trois étoiles ; correctif :
  // plus d'échelle des multiples sous la barre — elle répétait « 6 × 13 = 78 ».)
  ["M11-1", "M11-2", "M11-3"].forEach(cle => CORE.niveauDe(cle).niveau.composer(CORE.mulberry32(2), 20, []).forEach(x => {
    assert.equal(fiche.image(x).tout, true, cle);
    assert.ok(!fiche.image(x).echelle, `${cle} : pas d'échelle sous la barre`);
  }));
  const svg = A.dessinerImage(fiche.image(c));
  assert.match(svg, new RegExp(`<rect x="[\\d.]+" y="8" width="[\\d.]+" height="42" fill="#fff"`), "la barre du tout");
  assert.match(svg, new RegExp(`height="42" fill="#fff" stroke="#143451" stroke-width="2.5"/><text [^>]*>${c.donnees.n}</text>`), "le tout écrit dans sa barre");
  assert.match(fiche.phrase(c), /^Regarde[\s\u00a0\u202f]*:[\s\u00a0\u202f]*\d+, \d+/, "les multiples, dans la phrase");
  const lecon = CORE.niveauDe("M11-3").niveau.apprends;
  assert.ok(!/\b69\b/.test(JSON.stringify(lecon)), "aucun 69 dans un exemple mis en avant");
  assert.match(lecon.bilan, /15, 30, 45, 60, 75/);
  // Correctif 5e-A (relecture de Codex, choix de Gwenaël du 02/12) : quand ça tombe juste, « juste avant 84 » n'a pas de
  // sens — J'apprends et J'écris sautent le multiple ; le dessin fini n'a plus de case du 0, et la barre du tout
  // s'arrête à la dernière part. Tant que le reste est à trouver, la case « ? » reste (rien ne bouge, rien n'est donné).
  ["M11-1", "M11-2", "M11-3"].forEach(cle => {
    const juste = CORE.niveauDe(cle).niveau.composer(CORE.mulberry32(3), 40, []).find(x => x.donnees.r === 0);
    assert.ok(juste, `${cle} : un calcul qui tombe juste`);
    const {n, q, d} = juste.donnees;
    const e = CORE.dessinAEtapesDe(juste);
    assert.deepEqual(e.etapes.map(x => [x.texte, x.reponse]), [[`${n} = □ × ${d}`, q], [juste.texte, [q, 0]]], cle);
    assert.equal(e.dessins.length, 3);
    const ecris = CORE.ecrisDuCalcul(cle, juste);
    assert.deepEqual(ecris.etapes.map(x => x.reponse), [q, 0], `${cle} J'écris`);
    const fin = A.dessinerImage(e.revele);
    assert.ok(!/>reste</.test(fin) && !/stroke-dasharray="6 4"/.test(fin), `${cle} : plus de case du 0`);
    // (Idée de Gwenaël du 02/12 : la case « ? » tant que le reste est à trouver ; le 0 trouvé, elle disparaît et les
    // parts remplissent toute la barre du tout, qui ne bouge pas.)
    const barre = svg => svg.match(/<rect x="([\d.]+)" y="8" width="([\d.]+)"/).slice(1, 3).map(Number);
    const parts = [...fin.matchAll(/<rect x="([\d.]+)" y="50" width="([\d.]+)"/g)];
    assert.equal(parts.length, q, `${cle} : les parts seules`);
    const bout = Number(parts[parts.length - 1][1]) + Number(parts[parts.length - 1][2]);
    const [x, largeur] = barre(fin);
    assert.ok(Math.abs(x + largeur - bout) < 0.01 && Math.abs(Number(parts[0][1]) - x) < 0.01, `${cle} : les parts remplissent la barre du tout`);
    assert.deepEqual(barre(A.dessinerImage(e.dessins[0])), barre(fin), `${cle} : la barre du tout ne change ni de place ni de taille`);
    assert.match(A.dessinerImage(e.dessins[1]), /stroke-dasharray="6 4"/, `${cle} : le reste encore à trouver garde sa case`);
  });
});

// ------------------------------------------------------------ la carte : les onglets et la classe

test("la carte : plus de six étages, deux rangées (l'école, puis le collège centré) ; six ou moins, une rangée comme avant ; la classe sous le nom de la ceinture", async () => {
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  const css = await lire("../outils/calcul_mental/defi_calcul.css");
  assert.match(page, /const deuxRangs = carte\.etages\.length > 6;/);
  // (Lot « la première » : onze étages, douze colonnes ; les deux rangées centrées.)
  assert.match(page, /const colonnes = 2 \* Math\.max\(5, carte\.etages\.length - 5\);/);
  assert.match(page, /if \(deuxRangs && rang === 5\) bouton\.style\.setProperty\("--depart", String\(1 \+ \(colonnes - 2 \* \(carte\.etages\.length - 5\)\) \/ 2\)\);/);
  assert.match(css, /\.ck-etages\.deux-rangs \{ grid-template-columns: repeat\(var\(--colonnes, 10\), minmax\(0, 1fr\)\); \}/);
  assert.match(css, /\.ck-etages\.deux-rangs > \.ck-onglet:nth-child\(1\), \.ck-etages\.deux-rangs > \.ck-onglet:nth-child\(6\) \{ grid-column: var\(--depart, 1\) \/ span 2; \}/);
  assert.match(css, /\.ck-etages \{ display: grid; grid-template-columns: repeat\(6, minmax\(0, 1fr\)\); gap: 4px; \}/, "six étages : la rangée d'avant");
  assert.match(page, /compte\.textContent = soude\(`\$\{CORE\.PALIERS\[etage\.etage - 1\]\.nom\} · \$\{texteCompte\(etage\)\}`\);/);
  // La place : « Ceinture blanche-jaune » et « Le CM2 · 43 étoiles sur 43 » ont été mesurés sur une ligne (planche des onglets).
  assert.ok(CORE.PALIERS.every(x => x.nom.length <= 6 || x.nom === "La seconde" || x.nom === "La première, spécialité maths")); // (lot « la seconde » : « La seconde · 16 étoiles sur 16 » vu sur une ligne, recette d'écrans du lot)
});
