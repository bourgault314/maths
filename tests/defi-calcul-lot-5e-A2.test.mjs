// Lot 5e-A2 de Défi calcul (02/12/2026) : « Relatifs : + et − », la première
// ligne de « La 5e » (carte v3 du collège). Six étoiles construites dans les
// modules réservés par le lot 5e-A, à leur taille : aucune donnée d'élève ne
// change. La touche « − » au pavé, seulement dans ces étoiles. Les bancs de
// tirage des règles de construction (partie 4) sur les six étoiles.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
// (Lot « les manques du collège » : dix étoiles neuves glissées dans les lignes du CM2 à la 4e ; l'ordre d'avant se lit sans elles.)
const MANQUES = new Set(["N2-1", "N1-1", "N2-2", "P7-1", "F11-4", "M15-1", "N1-2", "N1-3", "P7-2", "N1-4"]);
// (Lot « la seconde complète » : les sept étoiles neuves de la seconde, au bout, se lisent à part.)
const NEUVES_2DE = new Set(["X9-3", "E2-5", "L3-3", "G1-1", "G1-2", "G1-3", "G1-4"]);
const sansManques = ordre => ordre.filter(cle => !CORE.NEUVES_EM.includes(cle) && !CORE.NEUVES_MO.includes(cle) && !CORE.NEUVES_PB.includes(cle) && !MANQUES.has(cle) && !NEUVES_2DE.has(cle));
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");

const ETOILES = ["R1-1", "R2-1", "R3-1", "R2-2", "R4-1", "R4-2"];
const TIRAGES = 300;
const nombresEnonce = c => (String(c.texte).match(/\d+(?:,\d+)?/g) || []).map(x => Number(x.replace(",", ".")));
const rare = c => Boolean(c.donnees && c.donnees.rare);

test("les modules R1 à R4 : construits à leur taille réservée, rien ne change dans les données", () => {
  const tailles = {R1: 1, R2: 2, R3: 1, R4: 2};
  Object.entries(tailles).forEach(([id, n]) => {
    const fiche = CORE.moduleDe(id);
    assert.ok(fiche && fiche.construit, `${id} construit`);
    assert.equal(fiche.niveaux.length, n, `${id} : ${n} niveaux`);
    assert.equal(P.NIVEAUX[id], n, `${id} : la taille de la progression ne bouge pas`);
    fiche.niveaux.forEach(niveau => assert.equal(niveau.palier, 7, `${id}-${niveau.n} : la 5e`));
  });
  assert.equal(CORE.VERSION_CARTE, 36, /* (lot « les manques du collège ») */ "VERSION_CARTE ne bouge pas");
  const source = readFileSync(new URL("../outils/calcul_mental/defi_calcul_mon_parcours.js", import.meta.url), "utf8");
  assert.match(source, /const VERSION = 36;/, "la version de la progression ne bouge pas"); // (lot « les manques du collège » : 24)
  assert.deepEqual(P.CODES.slice(0, 103).slice(-29, -23) /* (lot « la première » : sept codes de plus au bout) */, ["D16", "E1", "L1", "L2", "F15", "M14"], "l’ordre des modules ne bouge pas"); /* (lot « la seconde complète » : G1 au bout) */ // (lot « les manques du collège » : N1, N2, P7, M15 au bout) // (lot CP « Jusqu’à 20 » : sept modules neufs après M14 ; lot « corrections de la 3e » : quatre de plus)
});

test("la ligne « Relatifs : + et − » : six étoiles de la 5e, dans l'ordre de la carte v3", () => {
  const carte = CORE.carte();
  const etage = carte.etages ? carte.etages.find(e => e.etage === 7) : null;
  const lignes = CORE.LIGNES ? CORE.LIGNES[7] : null;
  if (lignes) {
    assert.equal(lignes.length, 7); // (lot 5e-C1 : fractions et pourcentages, la lettre ; lot 5e-B1 : les priorités, les carrés et les cubes, après ; lot 5e-B2 : les décimaux)
    assert.equal(lignes[0][0].replace(/ /g, " "), "Relatifs : + et −");
    assert.deepEqual([...lignes[0][1]], [...ETOILES.slice(0, 2), "N1-2", ...ETOILES.slice(2)]); // (lot « les manques du collège » : « Comparer des relatifs » après « Ajouter deux relatifs »)
  }
  if (etage) assert.ok(etage);
  assert.deepEqual(sansManques(CORE.ORDRE).slice(-126, -120) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première », B : huit de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */ /* (lot « la seconde » : seize de plus au bout) */, ETOILES, /* (lot 4e-B2 : onze étoiles et six morceaux de plus au bout) */ // (lot 4e-A1 : cinq étoiles de la 4e après ; lot 4e-A2 : sept de plus ; lot 4e-B1 : huit de plus) // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : treize étoiles de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
    "au palier 7, après la 6e (lot 5e-B1 : huit étoiles après elles ; lot 5e-B2 : cinq de plus ; lot 5e-C1 : cinq de plus ; lot 5e-C2a : une de plus)");
  ETOILES.forEach(cle => assert.ok(CORE.niveauDe(cle).niveau.apprends, `${cle} : une leçon`));
});

test("la 5e reste cachée par défaut ; « jusqu'à la 5e » la montre, avec ses six étoiles", () => {
  const carte = CORE.carte();
  const etages = palier => P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-02", palier}).etages;
  assert.ok(!etages(6).some(e => e.etage === 7), "réglé sur la 6e : pas de 5e");
  const cinquieme = etages(7).find(e => e.etage === 7);
  assert.ok(cinquieme, "réglé à 7 : la 5e");
  assert.equal(cinquieme.total, 38); // (lot « les manques du collège » : trois de plus) // (lot 5e-C2b : trois de plus ; lot 5e-C2a : une de plus ; lot 5e-C1 : cinq de plus ; lot 5e-B1 : huit de plus ; lot 5e-B2 : cinq de plus)
  assert.equal(etages(7).length, 7);
  assert.equal(P.reglagesParDefaut().palier, 11, "lot « le jour validé » : le défaut est la 5e ; lot « ouvrir la 4e » : la 4e"); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
});

// (Lot 5e-C2a : et les équations, E1-1 — la solution négative.)
const AVEC_SIGNE = [...ETOILES, "O7-1", "O7-2" /* (lot « petits problèmes » : une température sous zéro) */, "E4-3", "L5-2" /* (lot « les étoiles qui manquent » : 𝑥 < −4) */, "V1-1", "V1-2", "V1-3", "V1-4", "V1-5", "V1-6", "V2-1", "V2-2" /* (lot « la première », B : toutes) */, "T1-3", "W1-1", "W1-2", "W1-3", "P9-1" /* (lot « la première », C : sur tout le cercle, les vecteurs, les cercles, les baisses) */, "S1-1", "S1-2", "S1-3", "Q1-1", "Q1-2", "Q1-3", "Q1-4", "Q1-5" /* (lot « la première » : tout sauf les sommes) */, "N1-2", "N1-4" /* (lot « les manques du collège » : comparer des négatifs) */, "E1-1", "R5-1", "R5-2", "R5-3", "R6-1", "R6-2", "F12-1", "F13-3", "F15-1", "X2-2", "L1-3", "E1-2", "L2-5", "F15-2", "L2-6", "X5-1", "X7-3", "X5-2", "X6-1", "X6-2", "F15-3", "C2-5", "E1-4", "E1-5", "E1-6", "L1-4", "L2-9", "L2-7", "L2-8", "E3-1", "L4-1", "R8-1", "X8-1", "X8-2", "R7-1", "R7-2", "E2-1", "E2-2", "E2-3", "L3-1", "P6-1", "X9-3", "E2-5", "L3-3", "G1-1", "G1-2", "G1-3", "G1-4"]; // (lot « J’écris bloqués » : la distance aussi, son J’écris demande −3 − 2) // (lot « la seconde complète » : six des sept étoiles neuves, pas la distance) // (lot « la seconde » : neuf étoiles avec des négatifs) // (lot « ajouts de la 3e » : équations avec des parenthèses, développer et réduire, enchaîner avec des décimaux) (lot 3e-B : les neuf étoiles de la 3e où une réponse est négative) // (lot 3e-A : les puissances et la notation scientifique) // (lot « compléter le cycle 4 » : les quatre opérations sur les fractions, réduire avec des négatifs) (lot 4e-A1 : les relatifs × et ÷) // (lot 4e-A2 : une fraction négative) // (lot 4e-B1 : le signe des puissances) // (lot 4e-B2 : un négatif, une solution négative, développer avec −)
test("la touche « − » : seulement dans les six étoiles des relatifs ; la virgule dans « Relatifs décimaux » et « Ajouter, soustraire plusieurs relatifs »", () => {
  const carte = CORE.carte();
  carte.modules.filter(m => m.construit).map(m => CORE.moduleDe(m.id)).forEach(fiche => fiche.niveaux.forEach(niveau => {
    const cle = `${fiche.id}-${niveau.n}`;
    const c = CORE.genererUn(cle, 1);
    if (!c) return;
    assert.equal(CORE.signeDuTexte(fiche.id, c.texte, niveau.n), AVEC_SIGNE.includes(cle), `${cle} : la touche « − »`);
  }));
  ETOILES.forEach(cle => {
    const [id, n] = cle.split("-");
    const c = CORE.genererUn(cle, 2);
    // (Lot 5e-D : « Plusieurs relatifs » enchaîne aussi des décimaux — la
    // virgule pour toute l'étoile.)
    assert.equal(CORE.virguleDuTexte(id, c.texte, Number(n)), cle === "R2-2" || cle === "R4-1", `${cle} : la virgule`);
  });
});

test("lire une réponse négative : « −5 », « -0,75 » ; le signe seul ou derrière n'est pas un nombre", () => {
  assert.equal(CORE.lireReponse("−5"), -5);
  assert.equal(CORE.lireReponse("-0,75"), -0.75);
  assert.equal(CORE.lireReponse("−12"), -12);
  assert.equal(CORE.lireReponse("12"), 12);
  assert.equal(CORE.lireReponse("−"), null);
  assert.equal(CORE.lireReponse("5−"), null);
  assert.equal(CORE.lireReponse("−−5"), null);
  assert.equal(CORE.lireReponse("2,5"), 2.5, "rien ne change pour l'école");
  assert.equal(CORE.lireReponse("3/4"), 0.75, "rien ne change pour l'école");
  const c = CORE.genererTentative("R1-1", {graine: 3}).find(x => x.reponse < 0);
  assert.ok(CORE.estJuste(c, CORE.lireReponse(CORE.ecrireReponse(c, c.reponse)), CORE.ecrireReponse(c, c.reponse)));
  assert.ok(!CORE.estJuste(c, CORE.lireReponse(CORE.ecrireReponse(c, -c.reponse)), CORE.ecrireReponse(c, -c.reponse)));
});

test("bancs de tirage : tout tombe, un calcul rare au plus, pas de recopie, pas deux réponses égales à la suite", () => {
  ETOILES.forEach(cle => {
    const sortes = CORE.sortesDe(cle).map(s => s.n);
    assert.ok(sortes.length >= 3, `${cle} : ${sortes.length} sortes`);
    const premiers = new Map();
    const signes = new Set();
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = CORE.genererTentative(cle, {graine: g});
      assert.ok(t.length >= 6, `${cle} : ${t.length} calculs`);
      const vues = new Set(t.map(c => CORE.sorteDe(c)));
      sortes.forEach(n => assert.ok(vues.has(n), `${cle} graine ${g} : la sorte ${n} tombe`));
      assert.ok(t.filter(rare).length <= 1, `${cle} graine ${g} : un calcul rare au plus`);
      t.forEach((c, i) => {
        if (!rare(c)) assert.ok(!nombresEnonce(c).some(x => Math.abs(x - Math.abs(c.reponse)) < 1e-9), `${cle} : ${c.texte} → ${c.reponse} se recopie`);
        if (i > 0) assert.notEqual(c.reponse, t[i - 1].reponse, `${cle} graine ${g} : deux réponses égales à la suite`);
        if (i > 1) assert.ok(!(CORE.sorteDe(c) === CORE.sorteDe(t[i - 1]) && CORE.sorteDe(c) === CORE.sorteDe(t[i - 2])), `${cle} graine ${g} : trois calculs de la même sorte à la suite`);
        signes.add(Math.sign(c.reponse));
      });
      premiers.set(t[0].texte, (premiers.get(t[0].texte) || 0) + 1);
    }
    const plus = Math.max(...premiers.values());
    assert.ok(plus <= TIRAGES * 0.1, `${cle} : le premier calcul change (${plus} fois le même)`);
    assert.ok(signes.has(1) && signes.has(-1), `${cle} : des réponses positives et négatives`);
  });
});

test("bancs de tirage : aucune écriture dont la réponse ne change jamais (sauf la somme de deux opposés, un calcul rare)", () => {
  ETOILES.forEach(cle => {
    const parForme = new Map();
    for (let g = 1; g <= 100; g += 1) CORE.genererTentative(cle, {graine: g}).forEach(c => {
      if (!parForme.has(c.forme)) parForme.set(c.forme, new Set());
      parForme.get(c.forme).add(c.reponse);
    });
    parForme.forEach((reponses, forme) => {
      if (forme === "r-opposes") { assert.deepEqual([...reponses], [0]); return; }
      assert.ok(reponses.size >= 4, `${cle} ${forme} : ${[...reponses].join(", ")}`);
    });
  });
});

test("deux étoiles de la ligne n'ont aucun calcul commun", () => {
  const textes = new Map();
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 200; g += 1) CORE.genererTentative(cle, {graine: g}).forEach(c => {
      const avant = textes.get(c.texte);
      assert.ok(!avant || avant === cle, `${c.texte} : dans ${avant} et ${cle}`);
      textes.set(c.texte, cle);
    });
  });
});

test("les erreurs connues : le signe oublié, les deux nombres ajoutés, le signe gardé, un nombre oublié", () => {
  ETOILES.forEach(cle => {
    const c = CORE.genererTentative(cle, {graine: 11}).find(x => x.reponse !== 0);
    const d = CORE.diagnostiquer(c, -c.reponse);
    assert.ok(d && d.c === 1, `${cle} : ${c.texte}, le signe oublié`);
    assert.match(d.texte, /pas le signe/);
  });
  const r21 = CORE.genererTentative("R2-1", {graine: 4}).find(c => c.forme === "r-contraires-neg");
  const somme = r21.donnees.apports.reduce((s, x) => s + Math.abs(x), 0);
  assert.equal(CORE.diagnostiquer(r21, somme).c, 2);
  const r31 = CORE.genererTentative("R3-1", {graine: 4}).find(c => c.forme === "r-moins-neg");
  assert.equal(CORE.diagnostiquer(r31, r31.reponse + 2 * r31.donnees.termes[1].v).c, 3);
  const r41 = CORE.genererTentative("R4-1", {graine: 4}).find(c => c.forme === "r-trois-sans");
  const oubli = r41.reponse - r41.donnees.apports[2];
  const diag = CORE.diagnostiquer(r41, oubli);
  assert.ok(diag && [1, 4].includes(diag.c), `R4-1 un nombre oublié : ${JSON.stringify(diag)}`);
});

test("J'apprends : la leçon, J'écris tiré dans l'écriture de la leçon, deux lignes qui ne donnent pas la réponse", () => {
  ETOILES.forEach(cle => {
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    assert.ok(lecon.exemple && lecon.bilan && lecon.ecris.etapes.length === 2, cle);
    assert.ok(!/undefined|NaN/.test(JSON.stringify(lecon)), `${cle} : rien d'indéfini`);
    for (let g = 1; g <= 30; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, `${cle} : J'écris tiré`);
      const [premiere] = tire.ecris.etapes;
      assert.ok(!(premiere.reponse === tire.calcul.reponse && tire.calcul.reponse < 0), `${cle} : la première ligne est une grandeur (${premiere.texte})`);
    }
  });
});

test("« Un exemple » : chaque écriture que la leçon ne montre pas a sa phrase", () => {
  ETOILES.forEach(cle => {
    const vues = new Set();
    for (let g = 1; g <= 60; g += 1) CORE.genererTentative(cle, {graine: g}).forEach(c => {
      if (vues.has(c.forme)) return;
      vues.add(c.forme);
      const montrees = CORE.niveauDe(cle).niveau.apprends.calculs;
      if ([montrees.montre.forme, montrees.ecris.forme].includes(c.forme)) return;
      const m = CORE.methodeExemple(c);
      assert.ok(m && m.length > 10, `${cle} ${c.forme} : ${m}`);
      assert.ok(!/undefined|NaN/.test(m), m);
    });
  });
});

test("les dessins : la droite, les jetons, les positifs et les négatifs ; l'aide cache la réponse", () => {
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 40; g += 1) CORE.genererTentative(cle, {graine: g}).forEach(c => {
      const aide = CORE.aideDe(c);
      const image = CORE.imageDe(c);
      assert.ok(["droite-relatifs", "jetons-relatifs", "relatifs-ranges"].includes(aide.outil), `${cle} : ${aide.outil}`);
      const svgAide = AIDES.dessinerImage(aide);
      const svgImage = AIDES.dessinerImage(image);
      [svgAide, svgImage].forEach(svg => {
        assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
        assert.ok(!/undefined|NaN/.test(svg), `${c.texte} : ${svg.slice(0, 200)}`);
      });
      const ecrit = CORE.ecrireReponse(c, c.reponse).replace(/[  ]/g, " ");
      if (aide.outil === "droite-relatifs" && !aide.trouSaut && c.reponse !== 0) {
        assert.ok(!svgAide.includes(`>${ecrit}<`), `${c.texte} : l'aide écrit la réponse ${ecrit}`);
        assert.ok(svgImage.includes(`>${ecrit}<`) || Math.abs(c.reponse) % 2 === 1, `${c.texte} : l'image montre la réponse`);
      }
      if (aide.outil === "jetons-relatifs") assert.match(svgAide, /: \?</);
    });
  });
});

test("les calculs ratés : tous les textes s'écrivent dans l'alphabet fermé, « − » compris", () => {
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 60; g += 1) CORE.genererTentative(cle, {graine: g}).forEach(c => {
      assert.ok(P.enMorceaux(c.texte), `${c.texte} : s'écrit`);
    });
  });
  assert.equal(P.MORCEAUX[P.MORCEAUX.indexOf("l’opposé") - 1], "<", "le mot neuf, au bout (lot 5e-B1 : d'autres après lui)");
  assert.ok(P.MORCEAUX.length <= 100);
});
