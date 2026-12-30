// Lot 5e-B1 de Défi calcul (03/12/2026) : « Priorités » et « Tables, carrés
// et cubes », deux lignes de « La 5e » (carte v3 du collège). Huit étoiles
// construites dans les modules réservés par le lot 5e-A, à leur taille :
// aucune donnée d'élève ne change. L'escalier des priorités avec ses « = »
// en colonne (choix de Gwenaël du 03/12), le carré quadrillé, le cube, le
// facteur commun. Les bancs de tirage des règles de construction (partie 4).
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

const PRIORITES = ["C2-1", "C2-2", "C2-3", "C2-4", "C5-1"];
const CARRES = ["X1-1", "X1-2", "X1-3"];
const ETOILES = [...PRIORITES, ...CARRES];
const PAR_COEUR = ["X1-1", "X1-2"];
const TIRAGES = 300;
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
// Les nombres écrits (« 5² » compte 5, « 10³ » compte 10).
const nombresEnonce = c => (espaces(c.texte).replace(" = □", "").match(/\d+(?: \d{3})*/g) || []).map(x => Number(x.replace(/ /g, "")));
const rare = c => c.module === "X1" && c.forme === "cube" && c.donnees.n === 10;
// (Comme la page : la base du sens des faits par cœur est tirée à chaque
// visite — règle 22.)
const tenter = (cle, g, essai = 0) => CORE.genererTentative(cle, {graine: g, essai, base: g * 7 + 3});

test("les modules C2, C5 et X1 : construits à leur taille réservée, rien ne change dans les données", () => {
  const tailles = {C2: [5, 0], C5: [2, 0], X1: [3, 0]}; // (lot 3e-B : C2-5 et C5-2 construites) // (lot CP « Jusqu'à 20 » : C2-5 réservée, « Calculs mélangés »)
  Object.entries(tailles).forEach(([id, [n, reserve]]) => {
    const fiche = CORE.moduleDe(id);
    assert.ok(fiche && fiche.construit, `${id} construit`);
    assert.equal(fiche.niveaux.length, n, `${id} : ${n} niveaux construits`);
    assert.equal(fiche.niveaux.length + (fiche.enReserve || 0), P.NIVEAUX[id], `${id} : la taille de la progression ne bouge pas`);
    fiche.niveaux.forEach(niveau => assert.equal(niveau.palier, `${id}-${niveau.n}` === "C2-5" || `${id}-${niveau.n}` === "C5-2" ? 9 : 7, `${id}-${niveau.n} : la 5e`)); // (lot 3e-B : C2-5 et C5-2 sont de la 3e)
    assert.equal(fiche.enReserve || 0, reserve);
  });
  assert.equal(CORE.VERSION_CARTE, 36, /* (lot « les manques du collège ») */ "VERSION_CARTE ne bouge pas");
  const source = readFileSync(new URL("../outils/calcul_mental/defi_calcul_mon_parcours.js", import.meta.url), "utf8");
  assert.match(source, /const VERSION = 36;/, "la version de la progression ne bouge pas"); // (lot « les manques du collège » : 24)
  assert.deepEqual(P.CODES.slice(0, 103).slice(-29, -23) /* (lot « la première » : sept codes de plus au bout) */, ["D16", "E1", "L1", "L2", "F15", "M14"], "l’ordre des modules ne bouge pas"); /* (lot « la seconde complète » : G1 au bout) */ // (lot « les manques du collège » : N1, N2, P7, M15 au bout) // (lot CP « Jusqu’à 20 » : sept modules neufs après M14 ; lot « corrections de la 3e » : quatre de plus)
  assert.equal(CORE.niveauDe("X1-1").niveau.type, "F");
  assert.equal(CORE.niveauDe("X1-2").niveau.type, "F");
});

test("les deux lignes « Priorités » et « Tables, carrés et cubes », dans l'ordre de la carte v3", () => {
  const lignes = CORE.LIGNES[7];
  assert.deepEqual(lignes.map(([nom]) => espaces(nom)), ["Relatifs : + et −", "Priorités", "Tables, carrés et cubes", "Décimaux : × et ÷", "Fractions, pourcentages, proportionnalité", "Calcul littéral et équations", "Mots et problèmes"]); // (lot 5e-B2 : les décimaux, après ; lot 5e-C1 : deux lignes de plus)
  assert.deepEqual([...lignes[1][1]], PRIORITES);
  assert.deepEqual([...lignes[2][1]], [...CARRES, "M4-9"]); // (lot 5e-B2 : « Décomposer avec les tables » au bout)
  assert.deepEqual(sansManques(CORE.ORDRE).slice(-120, -112) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première », B : huit de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */ /* (lot « la seconde » : seize de plus au bout) */ /* (lot 3e-B : treize de plus au bout) */ /* (lot 4e-B2 : onze étoiles et six morceaux de plus au bout) */, ["C2-1", "X1-1", "C2-2", "X1-2", "C2-3", "X1-3", "C2-4", "C5-1"], "au palier 7, les deux lignes à tour de rôle (lot 5e-C2a : une étoile de plus après ; lot 4e-A2 : sept)"); // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  ETOILES.forEach(cle => assert.ok(CORE.niveauDe(cle).niveau.apprends, `${cle} : une leçon`));
  assert.equal(espaces(CORE.niveauDe("X1-1").niveau.nom), "Carrés : de 0 à 6");
  assert.equal(CORE.niveauDe("C2-1").niveau.nom, "Calculer de gauche à droite");
});

test("la 5e reste cachée par défaut ; « jusqu'à la 5e » la montre, avec ses quatorze étoiles ; pas de touche « − »", () => {
  const carte = CORE.carte();
  const etages = palier => P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-03", palier}).etages;
  assert.ok(!etages(6).some(e => e.etage === 7), "réglé sur la 6e : pas de 5e");
  assert.equal(etages(7).find(e => e.etage === 7).total, 38); // (lot « les manques du collège » : trois de plus) // (lot 5e-B2 : cinq de plus ; lot 5e-C1 : cinq de plus ; lot 5e-C2a : une de plus ; lot 5e-C2b : trois de plus)
  assert.equal(P.reglagesParDefaut().palier, 11, "lot « le jour validé » : le défaut est la 5e ; lot « ouvrir la 4e » : la 4e"); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  ETOILES.forEach(cle => {
    const [id, n] = cle.split("-");
    const c = CORE.genererUn(cle, 1);
    assert.equal(CORE.signeDuTexte(id, c.texte, Number(n)), false, `${cle} : pas de touche « − » (choix de Gwenaël du 03/12)`);
    assert.equal(CORE.virguleDuTexte(id, c.texte, Number(n)), false, `${cle} : pas de virgule`);
  });
});

test("bancs de tirage : tout tombe (sortes et écritures), un 10³ au plus, pas de recopie, pas deux réponses égales à la suite", () => {
  ETOILES.forEach(cle => {
    const sortes = CORE.sortesDe(cle).map(s => s.n);
    assert.ok(sortes.length >= 2 && sortes.length <= (cle === "X1-3" ? 5 : 4) /* (lot « les étoiles qui manquent » : « 3 × 5² − 7 », la sorte rare) */, `${cle} : ${sortes.length} sortes`);
    const formes = new Set(Object.values(CORE.niveauDe(cle).niveau.apprends ? {} : {}));
    const premiers = new Map();
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.ok(t.length >= 6, `${cle} : ${t.length} calculs`);
      const vues = new Set(t.map(c => CORE.sorteDe(c)));
      sortes.forEach(n => assert.ok(vues.has(n), `${cle} graine ${g} : la sorte ${n} tombe`));
      assert.ok(t.filter(rare).length <= 1, `${cle} graine ${g} : un 10³ au plus`);
      t.forEach((c, i) => {
        formes.add(c.forme);
        const parCoeur = PAR_COEUR.includes(cle) && c.donnees.n <= 1;
        if (!parCoeur) assert.ok(!nombresEnonce(c).some(x => Math.abs(x - c.reponse) < 1e-9), `${cle} : ${c.texte} → ${c.reponse} se recopie`);
        assert.ok(Number.isInteger(c.reponse) && c.reponse >= 0, `${cle} : ${c.texte} → ${c.reponse}`);
        if (i > 0) assert.notEqual(c.reponse, t[i - 1].reponse, `${cle} graine ${g} : deux réponses égales à la suite`);
        if (i > 1 && !PAR_COEUR.includes(cle)) assert.ok(!(CORE.sorteDe(c) === CORE.sorteDe(t[i - 1]) && CORE.sorteDe(c) === CORE.sorteDe(t[i - 2])), `${cle} graine ${g} : trois calculs de la même sorte à la suite`);
      });
      premiers.set(t[0].texte, (premiers.get(t[0].texte) || 0) + 1);
    }
    const plus = Math.max(...premiers.values());
    assert.ok(plus <= TIRAGES * 0.1, `${cle} : le premier calcul change (${plus} fois le même)`);
  });
  // Toutes les écritures (les places du produit, du quotient, de la
  // parenthèse ; le carré, le nombre au carré, en français) dans chaque
  // « Je tente ».
  // (10³ est un cube parmi les autres : il ne vient qu'un « Je tente » sur trois.)
  const ecritures = {"C2-2": 4, "C2-3": 4, "C2-4": 7, "C5-1": 4, "X1-3": 6} /* (lot « les étoiles qui manquent » : « 3 × 5² − 7 ») */;
  Object.entries(ecritures).forEach(([cle, n]) => {
    for (let g = 1; g <= 100; g += 1) {
      const t = tenter(cle, g);
      assert.equal(new Set(t.map(c => c.forme)).size, n, `${cle} graine ${g} : les ${n} écritures (${t.map(c => c.texte).join(" | ")})`);
    }
  });
  PAR_COEUR.forEach(cle => {
    for (let g = 1; g <= 100; g += 1) {
      const t = tenter(cle, g);
      const faits = t.map(c => c.donnees.n);
      assert.equal(new Set(faits).size, faits.length, `${cle} graine ${g} : un calcul par fait`);
      assert.equal(faits.length, cle === "X1-1" ? 7 : 6, `${cle} : tous les faits`);
      const ecrites = new Set(t.map(c => (c.forme.startsWith("fr-") ? "francais" : c.forme)));
      assert.equal(ecrites.size, 3, `${cle} graine ${g} : le carré, le nombre au carré, en français`);
    }
  });
});

test("par cœur : le sens alterne d'un « Je tente » à l'autre", () => {
  PAR_COEUR.forEach(cle => {
    let changes = 0;
    let total = 0;
    for (let g = 1; g <= 40; g += 1) {
      const sens = essai => new Map(tenter(cle, g, essai).map(c => [c.donnees.n, c.forme === "carre" || c.forme === "fr-carre"]));
      const a = sens(0);
      const b = sens(1);
      a.forEach((v, n) => { if (n >= 2) { total += 1; if (b.get(n) !== v) changes += 1; } });
    }
    assert.ok(changes >= total * 0.7, `${cle} : le sens change (${changes} sur ${total})`);
  });
});

// (Lot 5e-D, règle 32 : huit calculs, dix nombres pour neuf valeurs — de 2 à
// 9, et 10 pour le cube rare : deux reprises au plus, jamais trois fois le
// même nombre, jamais un cube et sa racine du même nombre.)
test("« Carrés et cubes dans un calcul » : un nombre au plus deux fois, deux reprises au plus, jamais un cube et sa racine du même nombre", () => {
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter("X1-3", g);
    const bases = t.flatMap(c => [...c.donnees.bases]);
    assert.ok(bases.length - new Set(bases).size <= 3 /* (onze nombres pour neuf valeurs, depuis la sorte rare « 3 × 5² − 7 ») */, `graine ${g} : ${bases.join(" ")}`);
    assert.ok(bases.every(b => bases.filter(x => x === b).length <= 2), `graine ${g} : ${bases.join(" ")}`);
    const cubes = t.filter(c => c.forme === "cube").map(c => c.donnees.bases[0]);
    assert.ok(!t.some(c => c.forme === "racine-cube" && cubes.includes(c.donnees.bases[0])), `graine ${g} : un cube et sa racine`);
  }
});

test("le mauvais ordre donne toujours un autre résultat", () => {
  const prio = (cle, forme) => {
    if (cle === "C2-1") return "droite";
    if (cle === "C2-4") return "sansPar";
    return /-d$/.test(forme) ? "gauche" : "droite";
  };
  ["C2-1", "C2-2", "C2-3", "C2-4"].forEach(cle => {
    for (let g = 1; g <= 100; g += 1) tenter(cle, g).forEach(c => {
      const plats = c.lignes[0].jetons.filter(t => t !== "(" && t !== ")");
      // (Lot « les cas du brevet » : « 5 × (3 − 1) + 7 », quatre nombres —
      // le même calcul sans ses parenthèses.)
      if (c.forme === "par-trois") {
        assert.equal(plats.length, 7, c.texte);
        const sans = Function(`return ${plats.join(" ").replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/")}`)();
        assert.ok(Math.abs(sans - c.reponse) > 1e-9, `C2-4 : ${c.texte} — sans les parenthèses : ${sans}`);
        return;
      }
      const lire = t => Number(String(t).replace(/[  ]/g, ""));
      const ops = {"+": (a, b) => a + b, "−": (a, b) => a - b, "×": (a, b) => a * b, "÷": (a, b) => a / b};
      const [a, o1, b, o2, d] = plats;
      const faux = {
        gauche: ops[o2](ops[o1](lire(a), lire(b)), lire(d)),
        droite: ops[o1](lire(a), ops[o2](lire(b), lire(d))),
        sansPar: ["×", "÷"].includes(o2) && !["×", "÷"].includes(o1) ? ops[o1](lire(a), ops[o2](lire(b), lire(d))) : ops[o2](ops[o1](lire(a), lire(b)), lire(d))
      }[prio(cle, c.forme)];
      assert.ok(Math.abs(faux - c.reponse) > 1e-9, `${cle} : ${c.texte} — le mauvais ordre donne ${faux}`);
    });
  });
});

test("aucune écriture dont la réponse ne change jamais (sauf 10³, un calcul au plus)", () => {
  ETOILES.forEach(cle => {
    const parForme = new Map();
    for (let g = 1; g <= 100; g += 1) tenter(cle, g).forEach(c => {
      if (!parForme.has(c.forme)) parForme.set(c.forme, new Set());
      parForme.get(c.forme).add(c.reponse);
    });
    parForme.forEach((reponses, forme) => {
      assert.ok(reponses.size >= 4, `${cle} ${forme} : ${[...reponses].join(", ")}`);
    });
  });
});

test("deux étoiles d'une même ligne n'ont aucun calcul commun ; « Les parenthèses d’abord » n'a aucun calcul du CM1", () => {
  [PRIORITES, CARRES].forEach(ligne => {
    const textes = new Map();
    ligne.forEach(cle => {
      for (let g = 1; g <= 200; g += 1) tenter(cle, g).forEach(c => {
        const avant = textes.get(c.texte);
        assert.ok(!avant || avant === cle, `${c.texte} : dans ${avant} et ${cle}`);
        textes.set(c.texte, cle);
      });
    });
  });
  const cm1 = new Set();
  for (let g = 1; g <= 200; g += 1) CORE.genererTentative("C1-1", {graine: g}).forEach(c => cm1.add(espaces(c.texte)));
  for (let g = 1; g <= 200; g += 1) CORE.genererTentative("C2-4", {graine: g}).forEach(c => assert.ok(!cm1.has(espaces(c.texte)), c.texte));
});

test("les erreurs connues : de gauche à droite, par la droite, les parenthèses oubliées, une étape seulement ; un seul produit ; 4 × 2 ; la moitié", () => {
  const trouver = (cle, forme) => {
    for (let g = 1; g < 50; g += 1) {
      const c = tenter(cle, g).find(x => x.forme === forme);
      if (c) return c;
    }
    throw new Error(`${cle} ${forme}`);
  };
  const c22 = trouver("C2-2", "p-somme-d");
  assert.equal(CORE.diagnostiquer(c22, c22.donnees.gauche).c, 1);
  assert.match(CORE.diagnostiquer(c22, c22.donnees.gauche).texte, /gauche à droite/);
  const c21 = trouver("C2-1", "g-moins-moins");
  const d21 = CORE.diagnostiquer(c21, c21.donnees.droite);
  assert.equal(d21.c, 2);
  assert.match(d21.texte, /par la droite/);
  const c24 = trouver("C2-4", "fois-par-somme");
  assert.equal(CORE.diagnostiquer(c24, c24.donnees.sansPar).c, 3);
  assert.equal(CORE.diagnostiquer(c24, c24.donnees.p1).c, 4);
  const c5 = trouver("C5-1", "f-droite");
  assert.equal(CORE.diagnostiquer(c5, c5.donnees.pa).c, 1);
  assert.equal(CORE.diagnostiquer(c5, c5.donnees.total).c, 2);
  const carre = CORE.genererTentative("X1-1", {graine: 2}).find(x => x.forme === "carre" && x.donnees.n >= 3);
  if (carre) {
    const d = CORE.diagnostiquer(carre, 2 * carre.donnees.n);
    assert.equal(d.c, 1);
    assert.match(d.texte, / × 2\./);
  }
  const racine = trouver("X1-2", "racine");
  if (racine.donnees.moitie > 0) assert.equal(CORE.diagnostiquer(racine, racine.donnees.moitie).c, 2);
  let x13 = null;
  for (let g = 1; g < 80 && !x13; g += 1) x13 = tenter("X1-3", g).find(x => x.forme === "carre-produit" && x.donnees.foisExp > 0) || null;
  assert.equal(CORE.diagnostiquer(x13, x13.donnees.gaucheX).c, 3);
  assert.equal(CORE.diagnostiquer(x13, x13.donnees.foisExp).c, 1);
});

test("J'apprends : la leçon ; J'écris tiré, ses lignes et sa ligne du dessus (une égalité vraie, sans la réponse)", () => {
  ETOILES.forEach(cle => {
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    assert.ok(lecon.exemple && lecon.bilan && lecon.ecris.etapes.length >= 1, cle);
    assert.ok(!/undefined|NaN/.test(JSON.stringify(lecon)), `${cle} : rien d'indéfini`);
    if (PRIORITES.slice(0, 4).includes(cle)) assert.equal(lecon.manipule.outil, "toucher", `${cle} : toucher le calcul à faire en premier`);
    for (let g = 1; g <= 30; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, `${cle} : J'écris tiré`);
      assert.ok(tire.ecris.consigne && !/undefined|NaN/.test(JSON.stringify(tire.ecris)), `${cle} : ${tire.calcul.texte}`);
      const derniere = tire.ecris.etapes[tire.ecris.etapes.length - 1];
      assert.equal(derniere.reponse, tire.calcul.reponse, `${cle} : J'écris finit sur la réponse`);
      const membres = espaces(tire.ecris.consigne).split(" = ");
      assert.ok(!membres.slice(1).some(m => m.trim() === String(tire.calcul.reponse)), `${cle} : la ligne n'écrit pas la réponse (« ${tire.ecris.consigne} »)`);
    }
  });
  assert.equal(espaces(CORE.niveauDe("C2-2").niveau.apprends.ecris.consigne), "30 − 4 × 5 = 30 − (4 × 5)");
  assert.equal(espaces(CORE.niveauDe("C5-1").niveau.apprends.ecris.consigne), "7 × 23 + 7 × 7 = 7 × (23 + 7)");
  assert.equal(espaces(CORE.niveauDe("X1-2").niveau.apprends.ecris.consigne), "12² = 12 × 10 + 12 × 2");
});

test("« Un exemple » : chaque écriture que la leçon ne montre pas a sa phrase", () => {
  ETOILES.forEach(cle => {
    const vues = new Set();
    for (let g = 1; g <= 60; g += 1) tenter(cle, g).forEach(c => {
      if (vues.has(c.forme)) return;
      vues.add(c.forme);
      const montrees = CORE.niveauDe(cle).niveau.apprends.calculs;
      if ([montrees.montre.forme, montrees.ecris.forme].includes(c.forme)) return;
      const m = CORE.methodeExemple(c);
      assert.ok(m && m.length > 10 && m.endsWith("."), `${cle} ${c.forme} : ${m}`);
      assert.ok(!/undefined|NaN/.test(m), m);
    });
  });
});

test("les dessins : l'escalier avec ses « = » (collège seulement), le carré quadrillé, le cube, le facteur commun ; l'aide cache la réponse, la correction la montre", () => {
  const outils = {C2: ["parentheses"], C5: ["facteur-commun"], X1: ["carre-quadrille", "cube", "parentheses"]};
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 40; g += 1) tenter(cle, g).forEach(c => {
      const aide = CORE.aideDe(c);
      const image = CORE.imageDe(c);
      assert.ok(outils[c.module].includes(aide.outil), `${cle} : ${aide.outil}`);
      if (aide.outil === "parentheses") assert.equal(aide.egal, true, `${cle} : les « = » en colonne`);
      const svgAide = AIDES.dessinerImage(aide);
      const svgImage = AIDES.dessinerImage(image);
      [svgAide, svgImage].forEach(svg => {
        assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
        assert.ok(!/undefined|NaN/.test(svg), `${c.texte} : ${svg.slice(0, 200)}`);
      });
      const ecrit = espaces(CORE.formaterNombre(c.reponse));
      const textesAide = [...espaces(svgAide).matchAll(/>([^<]+)</g)].map(m => m[1].trim());
      if (!(c.module === "X1" && c.donnees.n <= 1)) assert.ok(!textesAide.includes(ecrit), `${c.texte} : l'aide écrit la réponse ${ecrit} (${textesAide.join(" | ")})`);
      assert.ok(textesAide.some(t => t.includes("?")) || svgAide.includes("data-cherche"), `${c.texte} : l'aide a son « ? » (ou sa case vide)`);
      assert.ok(espaces(svgImage).includes(ecrit), `${c.texte} : la correction montre la réponse`);
    });
  });
  // L'école garde son escalier, sans « = ».
  for (let g = 1; g <= 20; g += 1) CORE.genererTentative("C1-1", {graine: g}).forEach(c => {
    assert.ok(!CORE.aideDe(c).egal, c.texte);
    assert.ok(!/>=</.test(AIDES.dessinerImage(CORE.aideDe(c))), `${c.texte} : pas de « = » au CM1`);
  });
  // (Lot « retouches », v24 : la ligne du résultat, « = □ », s'ajoute sous
  // l'escalier — un « = » devant chaque ligne après la première.)
  const aideC2 = CORE.aideDe(CORE.niveauDe("C2-2").niveau.apprends.calculs.ecris);
  const svg = AIDES.dessinerImage(aideC2);
  assert.equal((svg.match(/>=</g) || []).length, aideC2.lignes.length, "un « = » devant chaque ligne après la première");
});

test("les calculs ratés : tous les textes s'écrivent dans l'alphabet fermé ; les mots neufs au bout", () => {
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 60; g += 1) tenter(cle, g).forEach(c => {
      assert.ok(P.enMorceaux(c.texte), `${c.texte} : s'écrit`);
    });
  });
  assert.deepEqual(P.MORCEAUX.slice(0, 94).slice(-45, -40) /* (lot 4e-B2 : six mots de plus au bout) */, ["l’opposé", "²", "³", "le", "carré"], "les mots neufs, au bout (lot 5e-C1 : « Pour » et 𝑥 après ; lot 5e-C2a : « ; »)"); // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : seize morceaux de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  assert.ok(P.MORCEAUX.length <= 100);
});
