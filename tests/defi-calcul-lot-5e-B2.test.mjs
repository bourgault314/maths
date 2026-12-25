// Lot 5e-B2 de Défi calcul (03/12/2026) : « Décomposer avec les tables » au
// bout de la ligne « Tables, carrés et cubes », et une ligne neuve de
// « La 5e », « Décimaux : × et ÷ » (carte v3 du collège). Cinq étoiles
// construites dans les places réservées par le lot 5e-A, à leur taille :
// aucune donnée d'élève ne change. L'ordre « produit » des cases (« 56 = □ ×
// □ », toute bonne décomposition est juste ; « 1 × 56 » refusé sans compter
// ; « Bravo ! 24 = 4 × 6, et aussi 3 × 8. » — choix de Gwenaël du 03/12),
// la table de 2 à 10, la barre coupée, les sauts. Les bancs de tirage des
// règles de construction (partie 4).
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

const DECIMAUX = ["D11-2", "D13-1", "D15-1", "D15-2"];
const ETOILES = ["M4-9", ...DECIMAUX];
const TIRAGES = 300;
const espaces = t => String(t).replace(/[  ]/g, " ");
const lire = t => Number(String(t).replace(/ /g, "").replace(",", "."));
// Les nombres écrits d'un calcul (« 0,25 » compte 0,25).
const nombresEnonce = c => (espaces(c.texte).replace(" = □", "").match(/\d+(?: \d{3})*(?:,\d+)?/g) || []).map(lire);
const reponseLue = c => (Array.isArray(c.reponse) ? [...c.reponse].sort((a, b) => a - b).join("×") : String(c.reponse));
const tenter = (cle, g, essai = 0) => CORE.genererTentative(cle, {graine: g, essai, base: g * 7 + 3});
const memeTexte = (a, b) => espaces(a) === espaces(b);

test("M4-9, D11-2, D13, D15 : construits à leur taille réservée, rien ne change dans les données", () => {
  const tailles = {M4: [10, 0], D11: [2, 0], D13: [1, 0], D15: [2, 0]};
  Object.entries(tailles).forEach(([id, [n, reserve]]) => {
    const fiche = CORE.moduleDe(id);
    assert.ok(fiche && fiche.construit, `${id} construit`);
    assert.equal(fiche.niveaux.length, n, `${id} : ${n} niveaux construits`);
    assert.equal(fiche.niveaux.length + (fiche.enReserve || 0), P.NIVEAUX[id], `${id} : la taille de la progression ne bouge pas`);
    assert.equal(fiche.enReserve || 0, reserve);
  });
  ETOILES.forEach(cle => {
    const {niveau} = CORE.niveauDe(cle);
    assert.equal(niveau.palier, 7, `${cle} : la 5e`);
    assert.equal(niveau.type, "P", `${cle} : une procédure`);
  });
  assert.equal(CORE.VERSION_CARTE, 36, /* (lot « les manques du collège ») */ "VERSION_CARTE ne bouge pas");
  const source = readFileSync(new URL("../outils/calcul_mental/defi_calcul_mon_parcours.js", import.meta.url), "utf8");
  assert.match(source, /const VERSION = 36;/, "la version de la progression ne bouge pas"); // (lot « les manques du collège » : 24)
  assert.deepEqual(P.CODES.slice(0, 103).slice(-29, -23) /* (lot « la première » : sept codes de plus au bout) */, ["D16", "E1", "L1", "L2", "F15", "M14"], "l’ordre des modules ne bouge pas"); /* (lot « la seconde complète » : G1 au bout) */ // (lot « les manques du collège » : N1, N2, P7, M15 au bout) // (lot CP « Jusqu’à 20 » : sept modules neufs après M14 ; lot « corrections de la 3e » : quatre de plus)
  assert.equal(CORE.niveauDe("M4-9").niveau.nom, "Écrire un nombre comme un produit");
  assert.equal(espaces(CORE.niveauDe("D15-1").niveau.nom), "Diviser par 0,1 ; 0,5 ; 0,25");
});

test("« Écrire un nombre comme un produit » au bout de sa ligne ; la ligne « Décimaux : × et ÷ », dans l'ordre de la carte v3", () => {
  const lignes = CORE.LIGNES[7];
  assert.deepEqual(lignes.map(([nom]) => espaces(nom)), ["Relatifs : + et −", "Priorités", "Tables, carrés et cubes", "Décimaux : × et ÷", "Fractions, pourcentages, proportionnalité", "Calcul littéral et équations", "Mots et problèmes"]); // (lot 5e-C1 : deux lignes de plus)
  assert.deepEqual([...lignes[2][1]], ["X1-1", "X1-2", "X1-3", "M4-9"]);
  assert.deepEqual([...lignes[3][1]], [...DECIMAUX, "D14-2"]); // (lot « compléter le cycle 4 » : « Décimaux : les quatre opérations » au bout)
  assert.deepEqual(sansManques(CORE.ORDRE).slice(-112, -107) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première », B : huit de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */ /* (lot « la seconde » : seize de plus au bout) */, ETOILES); /* (lot 4e-B2 : onze étoiles et six morceaux de plus au bout) */ // (lot 4e-B1 : huit étoiles et dix morceaux de plus au bout) // (lot 4e-A1 : cinq de plus ; lot 4e-A2 : sept) // (lot 5e-C1 : cinq de plus après ; lot 5e-C2a : une de plus ; lot 5e-C2b : trois de plus) // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : treize étoiles de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  ETOILES.forEach(cle => assert.ok(CORE.niveauDe(cle).niveau.apprends, `${cle} : une leçon`));
});

test("la 5e reste cachée par défaut ; « jusqu'à la 5e » la montre, avec ses dix-neuf étoiles ; pas de touche « − », la virgule aux décimaux", () => {
  const carte = CORE.carte();
  const etages = palier => P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-03", palier}).etages;
  assert.ok(!etages(6).some(e => e.etage === 7), "réglé sur la 6e : pas de 5e");
  assert.equal(etages(7).find(e => e.etage === 7).total, 38); // (lot « les manques du collège » : trois de plus) // (lot 5e-C1 : cinq de plus ; lot 5e-C2a : une de plus ; lot 5e-C2b : trois de plus)
  assert.equal(P.reglagesParDefaut().palier, 11, "lot « le jour validé » : le défaut est la 5e ; lot « ouvrir la 4e » : la 4e"); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  ETOILES.forEach(cle => {
    const [id, n] = cle.split("-");
    for (let g = 1; g <= 10; g += 1) tenter(cle, g).forEach(c => {
      assert.equal(CORE.signeDuTexte(id, c.texte, Number(n)), false, `${cle} : pas de touche « − »`);
      assert.equal(CORE.virguleDuTexte(id, c.texte, Number(n)), cle !== "M4-9", `${cle} : ${c.texte} — la virgule ${cle === "M4-9" ? "non" : "oui"}`);
    });
  });
});

test("bancs de tirage : tout tombe, pas de recopie, pas deux réponses égales à la suite, pas de blocs, premier calcul variable ; « avec 10 » une fois au plus", () => {
  ETOILES.forEach(cle => {
    const sortes = CORE.sortesDe(cle).map(s => s.n);
    assert.ok(sortes.length >= 3 && sortes.length <= 4, `${cle} : ${sortes.length} sortes`);
    const premiers = new Map();
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.ok(t.length >= 6, `${cle} : ${t.length} calculs`);
      const vues = new Set(t.map(c => CORE.sorteDe(c)));
      sortes.forEach(n => assert.ok(vues.has(n), `${cle} graine ${g} : la sorte ${n} tombe`));
      assert.equal(new Set(t.map(c => espaces(c.texte))).size, t.length, `${cle} graine ${g} : jamais deux fois le même calcul`);
      if (cle === "M4-9") assert.ok(t.filter(c => c.forme === "deco-dix").length <= 1, `graine ${g} : « avec 10 », un calcul au plus`);
      t.forEach((c, i) => {
        const cases = CORE.casesAttendues(c);
        cases.forEach(v => assert.ok(!nombresEnonce(c).some(x => Math.abs(x - v) < 1e-9), `${cle} : ${c.texte} → ${v} se recopie`));
        if (!Array.isArray(c.reponse)) assert.ok(c.reponse > 0 && Number.isFinite(c.reponse), `${cle} : ${c.texte}`);
        if (i > 0) assert.notEqual(reponseLue(c), reponseLue(t[i - 1]), `${cle} graine ${g} : deux réponses égales à la suite`);
        if (i > 1) assert.ok(!(CORE.sorteDe(c) === CORE.sorteDe(t[i - 1]) && CORE.sorteDe(c) === CORE.sorteDe(t[i - 2])), `${cle} graine ${g} : trois calculs de la même sorte à la suite`);
      });
      premiers.set(t[0].texte, (premiers.get(t[0].texte) || 0) + 1);
    }
    const plus = Math.max(...premiers.values());
    assert.ok(plus <= TIRAGES * 0.1, `${cle} : le premier calcul change (${plus} fois le même)`);
  });
});

test("aucune écriture dont la réponse ne change jamais ; un quotient qui se lit dans le dividende ne sort pas", () => {
  ETOILES.forEach(cle => {
    const parSorte = new Map();
    for (let g = 1; g <= 100; g += 1) tenter(cle, g).forEach(c => {
      const s = CORE.sorteDe(c);
      if (!parSorte.has(s)) parSorte.set(s, new Set());
      parSorte.get(s).add(reponseLue(c));
    });
    parSorte.forEach((reponses, sorte) => assert.ok(reponses.size >= 4, `${cle} sorte ${sorte} : ${[...reponses].join(", ")}`));
  });
  ["D15-1", "D15-2"].forEach(cle => {
    for (let g = 1; g <= 100; g += 1) tenter(cle, g).forEach(c => {
      const chiffres = espaces(c.texte).split(" ÷ ")[0].replace(/\D/g, "");
      assert.ok(c.reponse >= 10 || !chiffres.endsWith(String(c.reponse)), `${c.texte} : ${c.reponse} se lit dans le dividende`);
    });
  });
});

test("deux étoiles d'une même ligne n'ont aucun calcul commun", () => {
  [["X1-1", "X1-2", "X1-3", "M4-9"], DECIMAUX].forEach(ligne => {
    const textes = new Map();
    ligne.forEach(cle => {
      for (let g = 1; g <= 200; g += 1) tenter(cle, g).forEach(c => {
        const t = espaces(c.texte);
        const avant = textes.get(t);
        assert.ok(!avant || avant === cle, `${t} : dans ${avant} et ${cle}`);
        textes.set(t, cle);
      });
    });
  });
});

test("l'ordre « produit » : toute bonne décomposition est juste, case par case sinon ; « 1 × 56 » refusé sans compter", () => {
  const vivier = [];
  for (let g = 1; g <= 200; g += 1) tenter("M4-9", g).forEach(c => { if (!vivier.some(v => v.texte === c.texte)) vivier.push(c); });
  assert.ok(vivier.length >= 25, `${vivier.length} nombres`);
  vivier.forEach(c => {
    const n = c.donnees.n;
    assert.ok(CORE.enProduit(c) && CORE.enPlusieursCases(c), c.texte);
    // Toutes les façons, dans les deux ordres.
    for (let a = 2; a <= 10; a += 1) for (let b = 2; b <= 10; b += 1) {
      const ecrit = `${a}/${b}`;
      const juste = a * b === n;
      assert.equal(CORE.estJuste(c, CORE.lireReponseDe(c, ecrit), ecrit), juste, `${c.texte} : ${a} × ${b}`);
      assert.equal(CORE.listeJuste(c, [a, b]), juste);
      if (juste) {
        assert.deepEqual(CORE.casesJustes(c, ecrit), [true, true]);
        assert.equal(CORE.reponseEcritePour(c, ecrit), ecrit, "la correction garde sa décomposition");
        assert.equal(CORE.diagnostiquer(c, [a, b], ecrit), null);
      } else {
        // La correction : la bonne décomposition la plus proche (sa bonne
        // case est gardée), et la cause « un autre produit de la table ».
        const corrige = CORE.reponseEcritePour(c, ecrit).split("/").map(Number);
        assert.equal(corrige[0] * corrige[1], n);
        const parCase = CORE.casesJustes(c, ecrit);
        assert.deepEqual(parCase, [a === corrige[0], b === corrige[1]], `${ecrit} → ${corrige.join(" × ")}`);
        const d = CORE.diagnostiquer(c, [a, b], ecrit);
        assert.equal(d.c, 5);
        assert.equal(espaces(d.texte), `${a} × ${b} = ${a * b}, pas ${n}.`);
      }
    }
    // Juste mais hors des tables : refusé, sans compter (null, comme une case vide).
    const message = CORE.refusDesCases(c, `1/${n}`);
    assert.equal(espaces(message), `1 × ${n} = ${n}, c’est vrai. Ici, deux nombres des tables, de 2 à 10.`);
    assert.equal(CORE.lireReponseDe(c, `1/${n}`), null);
    assert.equal(CORE.refusDesCases(c, `${n}/1`) !== "", true);
    if (n % 2 === 0 && n / 2 > 10) assert.ok(CORE.refusDesCases(c, `2/${n / 2}`), `2 × ${n / 2}`);
    assert.equal(CORE.refusDesCases(c, "3/4"), "", "un produit faux n'est pas un refus");
  });
  // La bulle d'une bonne réponse quand il y a d'autres façons (choix de Gwenaël du 03/12).
  const c24 = vivier.find(c => c.donnees.n === 24) || vivier.find(c => c.forme === "deco-plusieurs");
  const [x, y] = CORE.faconsDe(c24).filter(([a, b]) => a <= b)[1];
  assert.match(espaces(CORE.autresFacons(c24, `${y}/${x}`)), new RegExp(`^${c24.donnees.n} = ${y} × ${x}, et aussi \\d+ × \\d+\\.$`));
  const une = vivier.find(c => c.forme === "deco-une");
  assert.equal(CORE.autresFacons(une, une.ecrite), "", "une seule façon : « Bravo ! » seulement");
  // « 3 × 6 » pour 24 se corrige en « 3 × 8 » : le bon facteur reste.
  if (c24.donnees.n === 24) {
    assert.equal(CORE.reponseEcritePour(c24, "3/6"), "3/8");
    assert.deepEqual(CORE.casesJustes(c24, "3/6"), [true, false]);
  }
  // La page du professeur trouve un exemple de « un autre produit de la table ».
  assert.ok(CORE.moduleDe("M4").erreurs.some(e => e.c === 5 && e.nom === "un autre produit de la table"));
});

test("les erreurs connues des décimaux : × 5 ou × 25, la moitié au lieu du quart, la virgule ; multiplié, divisé par un entier", () => {
  const trouver = (cle, forme) => {
    for (let g = 1; g < 60; g += 1) {
      const c = tenter(cle, g).find(x => x.forme === forme);
      if (c) return c;
    }
    throw new Error(`${cle} ${forme}`);
  };
  const demi = trouver("D13-1", "fois-demi");
  assert.equal(CORE.diagnostiquer(demi, demi.donnees.foisEntier).c, 1);
  // (× 0,5 : la virgule une colonne trop loin, c'est × 5 — la cause 1 ; la virgule une colonne en arrière, la 3.)
  assert.equal(CORE.diagnostiquer(demi, demi.donnees.deTrop).c, 1);
  assert.equal(CORE.diagnostiquer(demi, demi.donnees.deMoins).c, 3);
  const quart = trouver("D13-1", "fois-quart");
  assert.equal(CORE.diagnostiquer(quart, quart.donnees.moitie).c, 2);
  assert.match(CORE.diagnostiquer(quart, quart.donnees.moitie).texte, /la moitié de la moitié/);
  const d151 = trouver("D15-1", "div-demi");
  assert.equal(CORE.diagnostiquer(d151, d151.donnees.fois).c, 1);
  assert.equal(CORE.diagnostiquer(d151, d151.donnees.surEntier).c, 2);
  const d152 = trouver("D15-2", "dixiemes");
  assert.equal(CORE.diagnostiquer(d152, d152.donnees.deTrop).c, 3);
  const d112 = trouver("D11-2", "produit-gauche");
  assert.equal(CORE.diagnostiquer(d112, d112.donnees.deTrop).c, 1);
  // Aucune cause ne tombe sur la bonne réponse.
  DECIMAUX.forEach(cle => {
    for (let g = 1; g <= 30; g += 1) tenter(cle, g).forEach(c => assert.equal(CORE.diagnostiquer(c, c.reponse), null, c.texte));
  });
});

test("J'apprends : la leçon (« On te montre » à une case), J'écris tiré, la ligne du dessus n'écrit pas la réponse", () => {
  ETOILES.forEach(cle => {
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    assert.ok(lecon.exemple && lecon.bilan && lecon.ecris.etapes.length >= 1, cle);
    assert.ok(!/undefined|NaN/.test(JSON.stringify(lecon)), `${cle} : rien d'indéfini`);
    assert.equal((lecon.represente.texte.match(/□/g) || []).length, 1, `${cle} : « On te montre » à une case`);
    // La leçon n'est pas dans le test (règle 23) : les imposés sont d'autres calculs.
    const vus = [lecon.calculs.montre.texte, lecon.calculs.ecris.texte];
    CORE.niveauDe(cle).niveau.imposes.forEach(i => assert.ok(!vus.some(v => memeTexte(v, i.texte)), `${cle} : ${i.texte} est dans la leçon`));
    for (let g = 1; g <= 30; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, `${cle} : J'écris tiré`);
      assert.ok(tire.ecris.consigne && !/undefined|NaN/.test(JSON.stringify(tire.ecris)), `${cle} : ${tire.calcul.texte}`);
      const derniere = tire.ecris.etapes[tire.ecris.etapes.length - 1];
      const attendue = CORE.enPlusieursCases(tire.calcul) ? tire.calcul.attendus[tire.calcul.attendus.length - 1] : tire.calcul.reponse;
      assert.equal(derniere.reponse, attendue, `${cle} : J'écris finit sur la réponse`);
      const membres = espaces(tire.ecris.consigne).split(" = ");
      const ecrite = CORE.enPlusieursCases(tire.calcul) ? `${tire.calcul.attendus[0]} × ${tire.calcul.attendus[1]}` : espaces(CORE.formaterNombre(tire.calcul.reponse));
      assert.ok(!membres.slice(1).some(m => m.trim() === ecrite), `${cle} : la ligne n'écrit pas la réponse (« ${tire.ecris.consigne} »)`);
    }
  });
  assert.equal(espaces(CORE.niveauDe("M4-9").niveau.apprends.represente.texte), "42 = 6 × □");
  assert.deepEqual(CORE.niveauDe("M4-9").niveau.apprends.ecris.etapes.map(e => espaces(e.texte)), ["4 × □ = 24", "3 × □ = 24"]);
  assert.equal(espaces(CORE.niveauDe("D13-1").niveau.apprends.ecris.consigne), "36 × 0,25 = 36 ÷ 4");
  assert.equal(espaces(CORE.niveauDe("D15-1").niveau.apprends.ecris.consigne), "2 ÷ 0,25 = 2 × 4");
  assert.equal(espaces(CORE.niveauDe("D15-2").niveau.apprends.ecris.consigne), "2,8 ÷ 0,7 = 28 ÷ 7");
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

test("les dessins : la table, le tableau des rangs, la barre coupée, les sauts, le tableau à flèches ; l'aide cache la réponse, la correction la montre", () => {
  // (Lot « parcours d'une étoile » : D11-2 et D15-1 ont leurs lignes — la
  // règle, le contrôle —, planche PE-2 ; « ÷ 0,5 » n'a plus de « ? » : les
  // sauts de 0 à 1 et « c'est × 2 » sont l'aide.)
  const outils = {"M4-9": ["table-produits"], "D11-2": ["avec-lignes"], "D13-1": ["fois-part"], "D15-1": ["avec-lignes"], "D15-2": ["sauts-comptes"]};
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 40; g += 1) tenter(cle, g).forEach(c => {
      const aide = CORE.aideDe(c);
      const image = CORE.imageDe(c);
      assert.ok(outils[cle].includes(aide.outil), `${cle} : ${aide.outil}`);
      const svgAide = AIDES.dessinerImage(aide);
      const svgImage = AIDES.dessinerImage(image);
      [svgAide, svgImage].forEach(svg => {
        assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
        assert.ok(!/undefined|NaN/.test(svg), `${c.texte} : ${svg.slice(0, 200)}`);
      });
      if (cle === "M4-9") {
        // La table entière, rien d'entouré (choix de Gwenaël du 03/12) ; la
        // correction entoure chaque case où le nombre se trouve.
        assert.equal((svgAide.match(/<circle/g) || []).length, 0, `${c.texte} : rien d'entouré dans l'aide`);
        const facons = CORE.faconsDe(c).length;
        assert.equal((svgImage.match(/<circle/g) || []).length, facons, `${c.texte} : ${facons} cases entourées`);
        return;
      }
      const ecrit = espaces(CORE.formaterNombre(c.reponse));
      // (Lot « parcours d'une étoile » : le tableau à flèches montre les
      // chiffres du départ — « 800 » —, comme partout ; ce sont les lignes
      // qui ne doivent pas écrire la réponse.)
      // (Et les sauts de 0 à 1 de « ÷ 0,5 » comptent 1, 2 : ce n'est pas la réponse.)
      const lignesSeules = aide.outil === "avec-lignes" && aide.image && !aide.image.masque;
      const svgLu = lignesSeules ? AIDES.dessinerImage({outil: "avec-lignes", avant: aide.avant, apres: aide.apres}) + (/>\?</.test(svgAide) ? "<x>?</x>" : "") : svgAide;
      const textesAide = [...espaces(svgLu).matchAll(/>([^<]+)</g)].map(m => m[1].trim());
      assert.ok(!textesAide.includes(ecrit) && !textesAide.some(t => t.endsWith(`= ${ecrit}`) || t === `${ecrit} sauts de ${espaces(CORE.formaterNombre(c.donnees.m || 0))}`), `${c.texte} : l'aide écrit la réponse ${ecrit} (${textesAide.join(" | ")})`);
      if (!(cle === "D15-1" && aide.image && aide.image.outil === "sauts-comptes" && !aide.image.masque)) assert.ok(textesAide.some(t => t.includes("?")), `${c.texte} : l'aide a son « ? »`);
      // (Le tableau des rangs montre le compte dans le rang — « 210 »
      // centièmes —, comme « Décimal × un chiffre » ; la phrase dit 2,1.)
      const montre = image.outil === "tableau-rang" ? espaces(CORE.formaterNombre(c.donnees.R)) : ecrit;
      assert.ok(espaces(svgImage).includes(montre), `${c.texte} : la correction montre la réponse`);
      assert.ok(espaces(CORE.phraseDe(c)).includes(ecrit), `${c.texte} : la phrase dit la réponse`);
    });
  });
});

test("les calculs ratés : tous les textes s'écrivent dans l'alphabet fermé ; une décomposition se relit « 7 × 9 »", () => {
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 60; g += 1) tenter(cle, g).forEach(c => assert.ok(P.enMorceaux(c.texte), `${c.texte} : s'écrit`));
  });
  assert.deepEqual(P.MORCEAUX.slice(0, 94).slice(-44, -40) /* (lot 4e-B2 : six mots de plus au bout) */, ["²", "³", "le", "carré"], "aucun mot neuf (lot 5e-C1 : « Pour » et 𝑥 après ; lot 5e-C2a : « ; » ; lot 4e-A2 : « l’inverse »)"); // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : seize morceaux de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  const c = tenter("M4-9", 1)[0];
  assert.equal(espaces(CORE.reponseLisible(c, "7/9")), "7 × 9");
  assert.equal(CORE.ecrireReponse(c, [7, 9]), "7/9");
});

test("« Écrire un nombre comme un produit » ne propose jamais de revoir une table dans Défi tables", () => {
  const c = tenter("M4-9", 1)[0];
  const reponses = [1, 2, 3].map(() => ({juste: false, calcul: c}));
  assert.equal(CORE.tableARevoir(reponses), null);
});
