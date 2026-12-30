// Lot 5e-C2b de Défi calcul (04/12/2026) : le calcul littéral — « Réduire »
// (L2-1), « Développer : k(a𝑥 + b) » (L2-2), « Factoriser : k𝑥 + kb »
// (L2-3), au bout de « La lettre et les équations » de « La 5e » (carte v3
// du collège), dans les trois premières places du module L2 réservé par le
// lot 5e-A : aucune donnée d'élève ne change. La 5e a 28 étoiles sur 28.
// Les aides choisies par Gwenaël le 03/12 (planche « planche-5e-C2-1 ») :
// ses tuiles vert et rouge dans « On te montre » ; son tableau (et à
// l'envers) et les deux familles pendant le calcul et dans J'écris. Le
// signe « mixte » : écrit dans l'expression, le facteur reste positif — ni
// touche « − », ni virgule.
// Les bancs de tirage des règles de construction (partie 4).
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

const TIRAGES = 300;
const ETOILES = {
  // (Lot 5e-D, règle 32 : a𝑥 + b𝑥 et a𝑥 − b𝑥 une seule sorte, un décimal rare ;
  // le facteur à droite, une sorte de « Développer ».)
  "L2-1": {sortes: ["a𝑥 ± b𝑥", "le 1 caché", "deux familles", "un décimal"], ecritures: ["r-plus", "r-moins", "r-un", "r-deux", "r-deux-d"], groupes: {"r-un-d": "r-un", "r-un-m": "r-un"}},
  "L2-2": {sortes: ["le 1 caché : k(𝑥 ± b)", "k(a𝑥 + b)", "k(a𝑥 − b)", "le facteur à droite"], ecritures: ["d-un-plus", "d-plus", "d-droite", "d-moins"], groupes: {"d-un-moins": "d-un-plus", "d-un-droite": "d-un-plus"}},
  "L2-3": {sortes: ["les cases dans la parenthèse", "une différence", "le facteur à trouver", "le facteur et la parenthèse"], ecritures: ["f-plus", "f-moins", "f-facteur", "f-seul"], groupes: {}}
};
const CLES = Object.keys(ETOILES);
const espaces = t => String(t).replace(/[  ]/g, " ");
const reponses = c => c.attendus || [c.reponse];
const reponseLue = c => (c.ecrite || String(c.reponse));
// (Lot 5e-D : un décimal se lit entier, « 1,6 ».)
const lus = t => (t.match(/\d+(?:,\d+)?/g) || []).map(x => Number(x.replace(",", ".")));
const nombresEnonce = c => lus(espaces(c.texte).split(" = ")[0]).concat(lus(espaces(c.texte).split(" = ")[1]));
const tenter = (cle, g, essai = 0) => CORE.genererTentative(cle, {graine: g, essai, base: g * 7 + 3});
// (Lot « les cas du brevet », 30/12/2026, choix de Gwenaël : « 5𝑥 + 5 = 5(𝑥 + □) »,
// « 12𝑥 + 4 = 4(3𝑥 + □) » — un 1 dans la parenthèse de L2-3.)
const unDedans = c => /^f-/.test(c.forme) && (c.l2.a === 1 || c.l2.b === 1);
const lireFichier = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
// Un calcul d'une écriture, pris dans les tirages.
function trouver(cle, forme, filtre = () => true) {
  const niveau = CORE.niveauDe(cle).niveau;
  for (let g = 1; g <= 60; g += 1) {
    const c = niveau.composer(CORE.mulberry32(g), 400, []).find(x => x.forme === forme && filtre(x));
    if (c) return c;
  }
  throw new Error(`${cle} ${forme} : introuvable`);
}

test("L2-1, L2-2, L2-3 construites dans les trois premières places réservées de L2, rien ne change dans les données", () => {
  const fiche = CORE.moduleDe("L2");
  assert.ok(fiche && fiche.construit, "L2 construit");
  assert.equal(fiche.niveaux.length, 10); // (lot 3e-B : L2-7 à L2-10) // (lot 4e-B2 : L2-4 et L2-5 dans les places suivantes ; lot « compléter le cycle 4 » : L2-6)
  assert.equal(fiche.enReserve || 0, 0); // (lot 3e-B : plus rien en réserve) // (lot CP « Jusqu'à 20 » : L2-9 et L2-10 réservées)
  assert.equal(fiche.niveaux.length + (fiche.enReserve || 0), P.NIVEAUX.L2, "la taille de la progression ne bouge pas");
  assert.deepEqual(CLES.map(cle => espaces(CORE.niveauDe(cle).niveau.nom)), ["Réduire une expression", "Développer : 4(5𝑥 + 3)", "Factoriser : 15𝑥 + 10"]);
  CLES.forEach(cle => {
    const {niveau} = CORE.niveauDe(cle);
    assert.equal(niveau.palier, 7, `${cle} : la 5e`);
    assert.equal(niveau.type, "P");
  });
  assert.equal(CORE.VERSION_CARTE, 36, /* (lot « les manques du collège ») */ "VERSION_CARTE ne bouge pas");
  assert.match(lireFichier("outils/calcul_mental/defi_calcul_mon_parcours.js"), /const VERSION = 36;/ /* (lot « les manques du collège ») */, "la version de la progression ne bouge pas");
  assert.deepEqual(P.CODES.slice(0, 103).slice(-29, -23) /* (lot « la première » : sept codes de plus au bout) */, ["D16", "E1", "L1", "L2", "F15", "M14"], "l’ordre des modules ne bouge pas"); /* (lot « la seconde complète » : G1 au bout) */ // (lot « les manques du collège » : N1, N2, P7, M15 au bout) // (lot CP « Jusqu’à 20 » : sept modules neufs après M14 ; lot « corrections de la 3e » : quatre de plus)
});

test("au bout de « La lettre et les équations » ; la 5e a vingt-huit étoiles sur vingt-huit, cachée par défaut", () => {
  const lignes = CORE.LIGNES[7];
  assert.deepEqual([...lignes[5][1]], ["L1-1", "L1-2", "E1-1", "E4-1", "E4-2", ...CLES]);
  assert.deepEqual(sansManques(CORE.ORDRE).slice(-101, -97) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première », B : huit de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */ /* (lot « la seconde » : seize de plus au bout) */, ["E1-1", ...CLES]); /* (lot 4e-B2 : onze étoiles et six morceaux de plus au bout) */ // (lot 4e-B1 : huit étoiles et dix morceaux de plus au bout) // (lot 4e-A1 : la 4e après ; lot 4e-A2 : sept de plus) // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : treize étoiles de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  const carte = CORE.carte();
  const etages = palier => P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-04", palier}).etages;
  assert.ok(!etages(6).some(e => e.etage === 7), "réglé sur la 6e : pas de 5e");
  assert.equal(etages(7).find(e => e.etage === 7).total, 38); // (lot « les manques du collège » : trois de plus)
  assert.equal(P.reglagesParDefaut().palier, 11, "lot « le jour validé » : le défaut est la 5e ; lot « ouvrir la 4e » : la 4e"); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
});

test("les touches : jamais « − » (le signe est écrit dans l'expression, le facteur reste positif) ; la virgule dans « Réduire » seulement (lot 5e-D : un décimal)", () => {
  CLES.forEach(cle => { for (let g = 1; g <= 30; g += 1) tenter(cle, g).forEach(c => {
    assert.equal(CORE.signeDuTexte("L2", c.texte, c.niveau), false, c.texte);
    assert.equal(CORE.virguleDuTexte("L2", c.texte, c.niveau), cle === "L2-1", c.texte);
    reponses(c).forEach(r => assert.ok((Number.isInteger(r) || (cle === "L2-1" && c.l2.dec)) && r >= 1, `${c.texte} → ${r}`));
  }); });
});

test("bancs de tirage : toutes les sortes et toutes les écritures tombent, pas deux réponses égales à la suite, pas de blocs, premier calcul variable, jamais deux calculs presque pareils", () => {
  CLES.forEach(cle => {
    const voulu = ETOILES[cle];
    assert.deepEqual(CORE.sortesDe(cle).map(s => espaces(s.nom)), voulu.sortes);
    const sortes = CORE.sortesDe(cle).map(s => s.n);
    const premiers = new Map();
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, CORE.tailleTentative(cle), `${cle} : ${t.length} calculs`);
      const vues = new Set(t.map(c => CORE.sorteDe(c)));
      sortes.forEach(n => assert.ok(vues.has(n), `${cle} graine ${g} : la sorte ${n} tombe`));
      const ecritures = new Set(t.map(c => voulu.groupes[c.forme] || c.forme));
      voulu.ecritures.forEach(e => assert.ok(ecritures.has(e), `${cle} graine ${g} : l'écriture ${e} tombe`));
      assert.equal(new Set(t.map(c => espaces(c.texte))).size, t.length, `${cle} graine ${g} : jamais deux fois le même calcul`);
      // (Les mêmes nombres, un autre signe ou le facteur de l'autre côté :
      // presque pareils, règle 9.)
      const sacs = t.map(c => nombresEnonce(c).slice().sort((a, b) => a - b).join(" "));
      assert.equal(new Set(sacs).size, t.length, `${cle} graine ${g} : deux calculs presque pareils (${t.map(c => c.texte).join(" | ")})`);
      t.forEach((c, i) => {
        if (i > 0) assert.notEqual(reponseLue(c), reponseLue(t[i - 1]), `${cle} graine ${g} : deux réponses égales à la suite`);
        if (i > 1) assert.ok(!(CORE.sorteDe(c) === CORE.sorteDe(t[i - 1]) && CORE.sorteDe(c) === CORE.sorteDe(t[i - 2])), `${cle} graine ${g} : trois calculs de la même sorte à la suite`);
        assert.ok(!espaces(c.texte).includes("69") && !reponseLue(c).includes("69"), c.texte);
      });
      premiers.set(t[0].texte, (premiers.get(t[0].texte) || 0) + 1);
    }
    const plus = Math.max(...premiers.values());
    assert.ok(plus <= TIRAGES * 0.1, `${cle} : le premier calcul change (${plus} fois le même)`);
  });
});

test("rien ne se recopie : aucune case ne vaut un nombre de l'énoncé — sauf le 1 caché de « Développer » (k × 𝑥 = k𝑥), un calcul au plus par « Je tente » ; et le 1 dans la parenthèse de « Factoriser »", () => {
  CLES.forEach(cle => { for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter(cle, g);
    let caches = 0;
    t.forEach(c => {
      const nombres = nombresEnonce(c);
      const unCache = /^d-un/.test(c.forme);
      if (unCache) { caches += 1; assert.equal(c.attendus[0], c.l2.k, c.texte); }
      reponses(c).forEach((r, i) => {
        if (unCache && i === 0) return;
        if (unDedans(c)) { assert.ok(r >= 1, c.texte); return; }
        assert.ok(!nombres.includes(r), `${c.texte} → ${r} se recopie`);
        assert.ok(r >= 2, `${c.texte} → ${r}`);
      });
    });
    assert.ok(caches <= 1, `${cle} graine ${g} : ${caches} calculs du 1 caché`);
    if (cle === "L2-2") assert.equal(caches, 1, `graine ${g} : le 1 caché tombe une fois`);
  } });
});

test("les règles de la carte : k jamais 1, le facteur positif ; jamais « 𝑥 + 𝑥 » ; le facteur donné n'est jamais une réponse ; factorisé jusqu'au bout", () => {
  const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
  for (let g = 1; g <= 100; g += 1) {
    tenter("L2-1", g).forEach(c => assert.ok(!/(^| )𝑥 \+ 𝑥 =/.test(espaces(c.texte)), c.texte));
    tenter("L2-2", g).forEach(c => {
      assert.ok(c.l2.k >= 2 && c.l2.b >= 2, c.texte);
      assert.match(espaces(c.texte), c.l2.moins ? /= □𝑥 − □$/ : /= □𝑥 \+ □$/, "le signe écrit dans l'expression");
    });
    tenter("L2-3", g).forEach(c => {
      const {k, a, b} = c.l2;
      assert.ok(k >= 2 && a >= 1 && b >= 1, c.texte);
      assert.ok(a !== k && b !== k, `${c.texte} : le facteur donné n'est pas une réponse`);
      assert.equal(pgcd(a, b), 1, `${c.texte} : factorisé jusqu'au bout`);
    });
  }
  // La carte : 3(2𝑥 − 5) dès la 5e.
  assert.ok(trouver("L2-2", "d-moins", c => c.l2.k === 3 && c.l2.a === 2 && c.l2.b === 5));
});

test("aucune écriture dont la réponse ne change jamais (chaque case varie)", () => {
  CLES.forEach(cle => {
    const parForme = new Map();
    for (let g = 1; g <= 80; g += 1) tenter(cle, g).forEach(c => {
      if (!parForme.has(c.forme)) parForme.set(c.forme, reponses(c).map(() => new Set()));
      reponses(c).forEach((r, i) => parForme.get(c.forme)[i].add(r));
    });
    parForme.forEach((cases, forme) => cases.forEach((valeurs, i) => assert.ok(valeurs.size >= 3, `${cle} ${forme} case ${i + 1} : ${[...valeurs]}`)));
  });
});

test("les erreurs connues : le 1 oublié, le signe oublié, la parenthèse oubliée, le produit à la place du facteur ; aucune ne tombe sur la bonne réponse ; chacune a sa bulle", () => {
  const voir = (c, r, n) => {
    const d = CORE.diagnostiquer(c, r, Array.isArray(r) ? r.join("/") : "");
    assert.ok(d && d.c === n, `${c.texte} → ${JSON.stringify(r)} : cause ${n} (${JSON.stringify(d)})`);
    const erreur = CORE.moduleDe("L2").erreurs.find(e => e.c === n);
    const bulle = erreur.retour(c, r);
    assert.ok(bulle.length > 10 && !/undefined|NaN/.test(bulle), bulle);
  };
  voir(trouver("L2-1", "r-un"), trouver("L2-1", "r-un").donnees.a, 1);
  const desordre = trouver("L2-1", "r-deux-d", c => c.l2.b === 1);
  voir(desordre, [desordre.l2.a, desordre.attendus[1]], 1);
  const moins = trouver("L2-1", "r-moins");
  voir(moins, moins.l2.a + moins.l2.b, 2);
  const deux = trouver("L2-1", "r-deux", c => c.donnees.signeN > 0);
  voir(deux, [deux.attendus[0], deux.donnees.signeN], 2);
  const dev = trouver("L2-2", "d-plus");
  voir(dev, [dev.attendus[0], dev.l2.b], 3);
  const fac = trouver("L2-3", "f-plus");
  voir(fac, [fac.donnees.ka, fac.attendus[1]], 4);
  const facteur = trouver("L2-3", "f-facteur");
  voir(facteur, facteur.donnees.ka, 4);
  CLES.forEach(cle => { for (let g = 1; g <= 60; g += 1) tenter(cle, g).forEach(c => assert.equal(CORE.diagnostiquer(c, c.reponse, c.ecrite || ""), null, c.texte)); });
  assert.equal(CORE.moduleDe("L2").erreurs.length, 16); // (lot 3e-B : six causes de la 3e) // (lot 4e-B2 : quatre causes de la 4e ; lot « compléter le cycle 4 » : deux de plus)
});

test("deux cases : corrigées case par case ; la bulle dit ce qui est juste puis la case fausse", () => {
  const dev = trouver("L2-2", "d-moins");
  const [u, v] = dev.attendus;
  assert.deepEqual(CORE.casesJustes(dev, `${u}/${v + 1}`), [true, false]);
  assert.match(espaces(CORE.retourDeuxCases(dev, [u, v + 1])), /^Le nombre devant 𝑥 est juste/);
  assert.match(espaces(CORE.retourDeuxCases(dev, [u + 1, v])), /^Le nombre seul est juste/);
  const red = trouver("L2-1", "r-deux");
  assert.match(espaces(CORE.retourDeuxCases(red, [red.attendus[0], red.attendus[1] + 1])), /^Les 𝑥 sont justes/);
  assert.deepEqual(CORE.nomsDesCases(dev), ["le nombre devant 𝑥", "le nombre seul"]);
});

test("la leçon : « On te montre » avec les tuiles, à étapes (une case par ligne) ; J'écris avec le tableau ou les familles, une case par ligne ; un dessin de la même taille", () => {
  const largeur = svg => (svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/) || []).slice(1).join(" ");
  [["L2-1", "tuiles", "3𝑥 + 5 + 2𝑥 − 1"], ["L2-2", "rectangle", "3(2𝑥 − 5)"], ["L2-3", "rectangle", "6𝑥 + 15"]].forEach(([cle, sorte, debut]) => {
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    const r = lecon.represente;
    assert.ok(espaces(r.texte).startsWith(debut), r.texte);
    assert.equal(r.etapes.length, 2);
    r.etapes.forEach(e => assert.equal((e.texte.match(/□/g) || []).length, 1, `${e.texte} : une case`));
    assert.equal(r.dessins.length, 3);
    r.dessins.forEach(d => assert.equal(d.sorte, sorte));
    const tailles = r.dessins.map(d => largeur(AIDES.dessinerImage(d)));
    assert.equal(new Set(tailles).size, 1, `${cle} : la même taille (${tailles})`);
    assert.ok(!AIDES.dessinerImage(r.dessins[0]).includes("#147447"), "rien n'est encore trouvé (pas de vert « trouvé »)");
    const e = lecon.ecris;
    // (Des lignes d'une case ; la dernière donne la dernière case.)
    const attendus = lecon.calculs.ecris.attendus;
    assert.equal(e.etapes[e.etapes.length - 1].reponse, attendus[attendus.length - 1], `${cle} : la dernière ligne, la dernière case`);
    e.etapes.forEach(x => assert.equal((x.texte.match(/□/g) || []).length, 1, x.texte));
    const taillesE = e.dessins.map(d => largeur(AIDES.dessinerImage(d)));
    assert.equal(new Set(taillesE).size, 1, `${cle} J'écris : la même taille (${taillesE})`);
    assert.ok(lecon.calculs.ecris.texte !== lecon.calculs.montre.texte);
  });
});

test("J'écris tiré : un autre calcul de la même écriture, jamais celui de la leçon", () => {
  CLES.forEach(cle => {
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    for (let g = 1; g <= 20; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, `${cle} graine ${g}`);
      assert.equal(tire.calcul.forme, lecon.calculs.ecris.forme);
      assert.notEqual(tire.calcul.texte, lecon.calculs.ecris.texte);
      assert.equal(tire.ecris.dessins.length, tire.ecris.etapes.length + 1);
    }
  });
});

test("« Un exemple » : chaque écriture que la leçon ne montre pas a sa phrase", () => {
  CLES.forEach(cle => {
    const montrees = CORE.niveauDe(cle).niveau.apprends.calculs;
    const formes = new Set();
    for (let g = 1; g <= 40; g += 1) tenter(cle, g).forEach(c => formes.add(c.forme));
    [...formes].filter(forme => ![montrees.montre.forme, montrees.ecris.forme].includes(forme)).forEach(forme => {
      const m = CORE.methodeExemple(trouver(cle, forme));
      assert.ok(m && m.length > 10 && m.endsWith("."), `${cle} ${forme} : ${m}`);
      assert.ok(!/undefined|NaN/.test(m), m);
    });
  });
});

test("les dessins : le tableau (et à l'envers), les familles ; l'aide cache la réponse, la correction la montre en vert ; aucun calcul coupé en fin de ligne", () => {
  const fiche = CORE.moduleDe("L2");
  CLES.forEach(cle => { for (let g = 1; g <= 20; g += 1) tenter(cle, g).forEach(c => {
    const aide = AIDES.dessinerImage(fiche.aide(c));
    const correction = AIDES.dessinerImage(fiche.image(c));
    assert.match(aide, /<svg class="dc-equation dc-litteral"/);
    assert.ok(/>[?□]<|[?□]𝑥|= [?□]/.test(aide), `${c.texte} : l'aide a son « ? »`);
    assert.ok(!aide.includes("#147447"), `${c.texte} : l'aide ne montre rien en vert`);
    assert.ok(correction.includes("#147447") && !correction.includes(">?<") && !/\?/.test(correction.replace(/aria-label="[^"]*"/, "")), `${c.texte} : la correction en vert`);
    reponses(c).forEach(r => assert.ok(correction.includes(CORE.formaterNombre(r)), `${c.texte} : ${r} dans la correction`));
    const phrase = fiche.phrase(c);
    assert.ok(!/ [−+=×] /.test(phrase), `${phrase} : les signes collés`);
    assert.ok(!/undefined|NaN/.test(phrase + aide + correction), c.texte);
  }); });
  assert.equal(fiche.aide(trouver("L2-2", "d-plus")).sorte, "tableau");
  assert.deepEqual([...fiche.aide(trouver("L2-3", "f-facteur")).cherche], ["k"]);
  assert.deepEqual([...fiche.aide(trouver("L2-3", "f-plus")).cherche], ["h0", "h1"]);
  assert.equal(fiche.aide(trouver("L2-1", "r-deux")).sorte, "familles");
  // (Les couleurs : les tuiles vertes ne sont pas le vert « trouvé », règle 26.)
  const tuiles = AIDES.dessinerImage(CORE.niveauDe("L2-1").niveau.apprends.represente.dessins[0]);
  assert.ok(tuiles.includes("#6cc070") && tuiles.includes("#e8483e") && !tuiles.includes("#147447"));
});

test("les calculs ratés : tous les textes s'écrivent dans l'alphabet fermé, sans caractère neuf", () => {
  CLES.forEach(cle => { for (let g = 1; g <= 80; g += 1) tenter(cle, g).forEach(c => assert.ok(P.enMorceaux(c.texte), `${c.texte} : s'écrit`)); });
  assert.equal(P.MORCEAUX[P.MORCEAUX.indexOf("l’inverse") - 1], ";", "l'alphabet ne change pas (lot 4e-A2 : « l’inverse » après)");
});

test("la page : les écritures à deux cases du calcul littéral sont des cases à toucher ; le cache de la page monté", () => {
  const html = lireFichier("outils/calcul_mental/defi_calcul_modules.html");
  assert.ok(html.includes("defi_calcul_core.js?v=20261230-1"));
  const aides = lireFichier("outils/calcul_mental/defi_calcul_aides.js");
  assert.match(aides, /\/𝑥\/u\.test\(propre\) && !\/□\\\/□\/\.test\(propre\)/);
  assert.equal(lireFichier("outils/calcul_mental/defi_calcul_core.js"), lireFichier("_serveur/public/prof/defi_calcul_core.js"), "la copie du professeur");
});
