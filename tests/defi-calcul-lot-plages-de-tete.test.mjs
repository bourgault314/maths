// Lot « plages de tête » de Défi calcul (07/12/2026) — l'audit « tous les
// calculs se font de tête », les choix de Gwenaël :
//  1. UNE liste des puissances à calculer pour toute l'appli : 2 jusqu'à
//     2¹⁰ ; 3 jusqu'à 3⁴ ; 4, 5 et 6 jusqu'au cube ; 7 à 12 au carré ; 10
//     libre ; 3⁵, 4⁴, 5⁴ « longues », une au plus par « Je tente » (« Puissance
//     et produit », « Petites puissances, le signe »).
//  2. « Composer un pourcentage » (4e) : 15, 35, 45 % sur des nombres
//     jusqu'à 200 ; 55 et 65 % seulement sur 20, 40, 60, 80 ; un résultat à
//     virgule seulement avec 5 % et 15 %, sur des nombres jusqu'à 150.
//  3. « Augmenter » : le taux en deux morceaux, 15 % seulement, jusqu'à 200.
//  4. « Diminuer » : un résultat à virgule seulement avec 5 %.
//  5. CM2 « Fraction d'une quantité : résultat décimal » : « 3/4 de »
//     jusqu'à 15.
//  6. 5e « Dénominateurs plus grands » : la moitié des calculs donnent le
//     dénominateur commun (« 2/5 − 1/4 = □/20 ») ; un dénominateur commun
//     jusqu'à 36.
//  7. 4e « le signe dans la case », comme en 3e : « □𝑥 □ » et « □ □𝑥 »
//     (« Développer avec un signe − », « Réduire avec des négatifs ») ; un
//     nombre tapé sans signe s'affiche « + 7 », jamais dans la première case.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {seul} = require("./morceaux.cjs").morceaux(3); // (un fichier long : en CI, il se partage entre 3 lancements)
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const TIRAGES = 2000;
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g * 13 + 1, essai: g % 4, base: g * 31 + 7}));
  return DEJA.get(k);
};
const chaque = (cle, faire) => { for (let g = 1; g <= TIRAGES; g += 1) faire(tenter(cle, g), g); };
const decimal = r => !Number.isInteger(Math.round(r * 1e6) / 1e6);

// ------------------------------------------------------------- 1. les puissances

test("la liste des puissances de tête : 2¹⁰, 3⁴, les cubes de 4 à 6, les carrés jusqu'à 12, 10 libre ; 3⁵, 4⁴, 5⁴ longues", () => {
  const oui = [[2, 10], [2, 7], [3, 4], [4, 3], [5, 3], [6, 3], [7, 2], [12, 2], [10, 6], [3, 5], [4, 4], [5, 4]];
  const non = [[2, 11], [3, 6], [4, 5], [5, 5], [6, 4], [7, 3], [8, 3], [9, 3], [11, 3], [12, 3]];
  oui.forEach(([a, n]) => assert.ok(CORE.pxDeTete(a, n), `${a}^${n}`));
  non.forEach(([a, n]) => assert.ok(!CORE.pxDeTete(a, n), `${a}^${n}`));
  assert.deepEqual([...CORE.PX_LONGUES], ["3,5", "4,4", "5,4"]);
});

test("« Écrire et calculer une puissance » et « le signe » : seulement des puissances de la liste, une longue au plus (2 000 tirages), les trois longues tombent", () => {
  const longuesVues = new Set();
  ["X2-1", "X2-2"].forEach(cle => chaque(cle, (t, g) => {
    t.forEach(c => {
      // (Le produit écrit, « 5 × 5 × 5 = 5^□ », se compte : il ne bouge pas.)
      if (c.forme === "p-produit") return;
      assert.ok(CORE.pxDeTete(c.px.a, c.px.n), `${cle} #${g} : ${c.texte}`);
      if (c.donnees.longue) longuesVues.add(`${c.px.a},${c.px.n}`);
    });
    assert.ok(t.filter(c => c.donnees.longue).length <= 1, `${cle} #${g} : ${t.map(c => c.texte).join(" | ")}`);
  }));
  assert.deepEqual([...longuesVues].sort(), ["3,5", "4,4", "5,4"]);
});

test("les calculs signalés par Gwenaël ne tombent plus : 5⁵, 3⁷, 7⁴, 8^□ = 512, (−7)³", () => {
  const textes = new Set();
  ["X2-1", "X2-2"].forEach(cle => chaque(cle, t => t.forEach(c => textes.add(String(c.texte).replace(/\s/g, "")))));
  ["5⁵=□", "3⁷=□", "7⁴=□", "6⁴=□", "12³=□", "8^□=512", "7^□=343", "(−7)³=□", "(−9)³=□"].forEach(t => assert.ok(!textes.has(t), t));
});

// ------------------------------------------------------------- 2 à 4. les pourcentages

test("« 5 %, 15 %, 40 %… d’un nombre » : 15/35/45 % jusqu'à 200, 55/65 % sur 20 à 80, une virgule avec 5 % ou 15 % jusqu'à 150", seul(2, () => {
  const vus = new Set();
  chaque("P3-1", (t, g) => t.forEach(c => {
    const {t: taux, N} = c.b2;
    vus.add(taux);
    if ([15, 35, 45].includes(taux) && !decimal(c.reponse)) assert.ok(N <= 200, `#${g} : ${c.texte}`);
    if ([55, 65].includes(taux)) assert.ok([20, 40, 60, 80].includes(N), `#${g} : ${c.texte}`);
    if (decimal(c.reponse)) assert.ok([5, 15].includes(taux) && N <= 150, `#${g} : ${c.texte}`);
  }));
  [5, 15, 35, 45, 55, 65].forEach(taux => assert.ok(vus.has(taux), `${taux} %`));
}));

test("« Augmenter d’un pourcentage » : le taux en deux morceaux, 15 % seulement, jusqu'à 200 ; « Diminuer » : une virgule seulement avec 5 %", seul(2, () => {
  chaque("P4-2", (t, g) => t.forEach(c => {
    assert.ok(![35, 45, 55, 65].includes(c.b2.t), `#${g} : ${c.texte}`);
    if (c.b2.t === 15) assert.ok(c.b2.N <= 200, `#${g} : ${c.texte}`);
  }));
  chaque("P4-3", (t, g) => t.forEach(c => {
    // (Lot « les cas du brevet » : « 45 diminué de 10 % », vu au brevet 2026 ; 4,5 puis 40,5, un seul chiffre après la virgule.)
    if (decimal(c.reponse)) assert.ok(c.b2.t === 5 || (c.b2.t === 10 && Number.isInteger(c.b2.N) && c.b2.N <= 100), `#${g} : ${c.texte}`);
  }));
  assert.ok(CORE.niveauDe("P4-3").niveau.imposes.every(c => !decimal(c.reponse) || c.b2.t === 5 || c.b2.t === 10));
}));

// ------------------------------------------------------------- 5. « 3/4 de » en CM2

test("CM2, « Fraction d'une quantité : résultat décimal » : « 3/4 de » jusqu'à 15", seul(3, () => {
  chaque("F4-2", (t, g) => t.forEach(c => {
    if (c.f4.a === 3 && c.f4.d === 4) assert.ok(c.f4.N <= 15, `#${g} : ${c.texte}`);
  }));
}));

// ------------------------------------------------------------- 6. « Dénominateurs plus grands »

test("5e « Fractions + et − : dénominateurs plus grands » : la moitié avec le dénominateur donné (une par sorte), jamais au-delà de 36, jamais deux fois les mêmes fractions", seul(3, () => {
  chaque("F10-2", (t, g) => {
    const donnes = t.filter(c => c.f102.donne);
    assert.equal(donnes.length, t.length / 2, `#${g} : ${t.map(c => c.texte).join(" | ")}`);
    const formes = [...new Set(t.map(c => c.forme))];
    formes.forEach(forme => assert.equal(donnes.filter(c => c.forme === forme).length, t.filter(c => c.forme === forme).length / 2, `#${g} ${forme}`));
    t.forEach(c => {
      assert.ok(c.f102.D <= 36, `#${g} : ${c.texte}`);
      if (c.f102.donne) {
        assert.ok(String(c.texte).endsWith(`□/${c.f102.D}`), c.texte);
        assert.equal(c.reponse, c.f102.N, c.texte);
      } else assert.ok(String(c.texte).endsWith("□/□"), c.texte);
    });
    assert.equal(new Set(t.map(c => [c.f102.a, c.f102.d1, c.f102.b, c.f102.d2].join())).size, t.length, `#${g}`);
  });
}));

// ------------------------------------------------------------- 7. le signe dans la case

test("4e, le signe dans la case : « □𝑥 □ », « □ □𝑥 » ; plus de « (□) » ni de « − □ »", seul(3, () => {
  ["L2-5", "L2-6"].forEach(cle => chaque(cle, (t, g) => t.forEach(c => {
    assert.ok(!c.texte.includes("(□)") && !c.texte.includes("− □"), `${cle} #${g} : ${c.texte}`);
    if (CORE.nombreDeCases(c.texte) === 2) assert.ok(/□[𝑥𝑎𝑦𝑛] □$|= □ □[𝑥𝑎𝑦𝑛]$/u.test(c.texte), c.texte);
  })));
  // (« 5(3 − 2𝑥) = □ □𝑥 » : 15 puis −10.)
  const bx = CORE.niveauDe("L2-5").niveau.imposes.find(c => c.forme === "dn-bx");
  assert.deepEqual(bx.attendus, [12, -8]);
  // (Taper le signe : « 2 » et « 8 » pour −2(𝑥 + 4) est faux ; « 12 » et
  // « 8 » pour 4(3 − 2𝑥) aussi.)
  const a = CORE.niveauDe("L2-5").niveau.imposes.find(c => c.forme !== "dn-bx");
  assert.ok(CORE.estJuste(a, [-2, -8], "-2/-8"));
  assert.ok(!CORE.estJuste(a, [2, 8], "2/8") && !CORE.estJuste(a, [-2, 8], "-2/8"));
  assert.ok(CORE.estJuste(bx, [12, -8], "12/-8") && !CORE.estJuste(bx, [12, 8], "12/8"));
}));

test("le signe dans la case : « + 7 » s'affiche dans une case signée, jamais dans la première ni ailleurs dans l'appli", seul(1, () => {
  assert.equal(CORE.ecritureDeCase("−6𝑥 + 9 + 2𝑥 − 2 = □𝑥 □", 1, "7"), "+ 7");
  assert.equal(CORE.ecritureDeCase("−6𝑥 + 9 + 2𝑥 − 2 = □𝑥 □", 1, "−7"), "−7");
  assert.equal(CORE.ecritureDeCase("−6𝑥 + 9 + 2𝑥 − 2 = □𝑥 □", 0, "4"), "4");
  assert.equal(CORE.ecritureDeCase("5(3 − 2𝑥) = □ □𝑥", 1, "10"), "+ 10");
  assert.equal(CORE.ecritureDeCase("5(3 − 2𝑥) = □ □𝑥", 1, ""), "");
  // (Pour la 3e : « (𝑥 □)² », « □𝑥² □𝑥 □ ».)
  assert.equal(CORE.ecritureDeCase("𝑥² + 6𝑥 + 9 = (𝑥 □)²", 0, "3"), "+ 3");
  assert.deepEqual([0, 1, 2].map(i => CORE.caseSignee("(2𝑥 − 3)² = □𝑥² □𝑥 □", i)), [false, true, true]);
  // Aucune autre étoile n'a de case signée.
  const ailleurs = new Set();
  CORE.MODULES.forEach(m => (m.niveaux || []).forEach(niveau => {
    const cle = `${m.id}-${niveau.n}`;
    for (let g = 1; g <= 30; g += 1) {
      let t;
      try { t = CORE.genererTentative(cle, {graine: g}); } catch (e) { return; }
      t.forEach(c => { for (let i = 0; i < CORE.nombreDeCases(c.texte); i += 1) if (CORE.caseSignee(c.texte, i)) ailleurs.add(cle); });
    }
  }));
  assert.deepEqual([...ailleurs].sort(), ["G1-4", "L2-5", "L2-6", "L2-7", "L2-8", "L2-9", "L3-1", "L3-3", "L4-1", "L5-2", "Q1-3", "Q1-4", "Q1-5", "V1-3", "V1-5", "V1-6", "V2-1", "V2-2", "X9-3"]); // (lot « la première », B : la dérivée, la tangente, l’exposant) // (lot « la première » : le signe dans la case du second degré) // (lot « la seconde complète » : la pente et l’ordonnée, la lettre en bas, racines et identités) // (lot « la seconde » : Identités, les coefficients) (lot « ajouts de la 3e » : Développer et réduire) (lot 3e-B : « le signe dans la case » — Développer, Identités avec des lettres, Factoriser)
}));

test("la page : la case signée s'écrit par CORE.ecritureDeCase (la case où l'on tape, J'écris, la correction)", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.equal((page.match(/CORE\.ecritureDeCase\(/g) || []).length, 7); // (lot « les étoiles qui manquent » : le « ? » du dessin, rempli pendant la frappe) (lot « les manques du collège » : les cases < = >) (lot « la seconde » : la case seule du sens)
});

// ------------------------------------------------------------- la relecture de Codex

test("relecture Codex : la correction écrit « −8 », jamais « + -8 » ; le bilan, le professeur et les ratés lisent « 12 − 8𝑥 »", () => {
  const bx = CORE.niveauDe("L2-5").niveau.imposes.find(c => c.forme === "dn-bx");
  const ecrite = CORE.reponseEcrite(bx);
  const morceaux = CORE.morceauxCases(ecrite);
  assert.deepEqual(morceaux.map((m, i) => CORE.ecritureDeCase(bx.texte, i, m)), ["12", "−8"]);
  assert.equal(CORE.ecritureDeCase(bx.texte, 1, "-8"), "−8");
  assert.equal(CORE.reponseLisible(bx, ecrite), "12 − 8𝑥");
  assert.equal(CORE.reponseLisible(bx, "12/8"), "12 + 8𝑥");
  const r = CORE.niveauDe("L2-6").niveau.imposes.find(c => CORE.nombreDeCases(c.texte) === 2);
  assert.equal(CORE.reponseLisible(r, "-6/6"), "−6𝑥 + 6");
  assert.equal(CORE.reponseLisible(r, "−9/−2"), "−9𝑥 − 2");
  // (Les ratés gardés dans la progression : la même lecture.)
  let p = P.creerParcours();
  p = P.noterRate(p, {module: bx.module, niveau: bx.niveau, texte: bx.texte, ecrit: "12/8", attendue: CORE.ecrireReponse(bx, bx.reponse), activite: 1}, {aujourdhui: "2026-12-07"});
  const [lu] = P.ratesDe(p.rates);
  assert.deepEqual([lu.donnee, lu.attendue].map(t => t.replace(/[  ]/g, " ")), ["12 + 8𝑥", "12 − 8𝑥"]);
  // (Un raté de l'ancienne écriture, « □ − □𝑥 », retrouve son cas dans J'apprends.)
  const cas = CORE.casDApprendre("L2-5", {graine: 1, rates: ["4(3 − 2𝑥) = □ − □𝑥"]});
  assert.ok(cas.some(g => g.rate && g.calculs.some(c => c.forme === "dn-bx")));
});

test("relecture Codex : « Fractions + et − : dénominateurs plus grands » — un tour de huit retours passe par les huit cas ; l'entraînement donne la moitié, jamais la même somme des deux façons", () => {
  assert.equal(CORE.tourDeRetour("F10-2"), 8);
  [1, 4, 17, 99, 1234].forEach(empreinte => ["2026-12-07", "2027-01-15"].forEach(jour => {
    const vus = new Set();
    for (let k = 0; k < 8; k += 1) {
      const c = CORE.calculDeRetour("F10-2", {jour, empreinte, compteur: k});
      vus.add(`${c.forme} ${c.f102.donne ? "donné" : "à trouver"}`);
    }
    assert.equal(vus.size, 8, `${empreinte} ${jour} : ${[...vus].join(", ")}`);
  }));
  // (Une longue série d'entraînement mêle plusieurs tirages : la moitié en
  // moyenne, jamais moins d'un quart.)
  let total = 0;
  for (let graine = 1; graine <= 60; graine += 1) {
    const serie = CORE.genererSerie("F10-2", {graine, total: 20, genre: "entraine"});
    const donnes = serie.filter(c => c.f102.donne).length;
    total += donnes;
    assert.ok(donnes >= 5 && donnes <= 15, `#${graine} : ${donnes} sur 20`);
    // (Une même somme ne s'écrit jamais des deux façons dans une série.)
    const ecritures = new Map();
    serie.forEach(c => {
      const cle = [c.f102.a, c.f102.d1, c.f102.moins ? "−" : "+", c.f102.b, c.f102.d2].join();
      ecritures.set(cle, new Set([...(ecritures.get(cle) || []), Boolean(c.f102.donne)]));
    });
    ecritures.forEach((vues, cle) => assert.equal(vues.size, 1, `#${graine} : ${cle} donné et à trouver`));
    // (Lot « fractions une case à la fois », 14/12 : le dénominateur commun se
    // joue maintenant pas à pas, une case à la fois — testé à son lot.)
    serie.forEach(c => assert.ok(CORE.dessinAEtapesDe(c), `${c.texte} : une case à la fois`));
  }
  assert.ok(total / 60 >= 9 && total / 60 <= 11, `moyenne ${total / 60}`);
  // (La leçon, « 5/6 + 3/8 = □/24 », compte comme un dénominateur donné.)
  const lecon = CORE.niveauDe("F10-2").niveau.apprends;
  assert.ok(JSON.stringify(lecon).includes("□/24"));
});

test("relecture Codex : J'écris de « Composer » ne demande pas deux fois la même moitié (5 %)", () => {
  for (let graine = 1; graine <= 80; graine += 1) {
    const {ecris} = CORE.ecrisTire("P3-1", {graine});
    const reponses = ecris.etapes.map(e => e.reponse);
    assert.equal(new Set(reponses).size, reponses.length, `#${graine} : ${ecris.etapes.map(e => e.texte).join(" | ")}`);
  }
});

// ------------------------------------------------------------- la livraison

test("la livraison : l'adresse de cache montée ; les copies du professeur identiques ; VERSION du lot", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /defi_calcul_core\.js\?v=20261230-1/);
  assert.equal(lire("_serveur/public/prof/defi_calcul_core.js"), lire("outils/calcul_mental/defi_calcul_core.js"));
  assert.match(lire("_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|plages-de-tete|japprends-tables|cp-jusqua-20|3e-A|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-ma-classe-lot-a$/m);
});
