// Lot 5e-C1 de Défi calcul (03/12/2026) : deux lignes neuves de « La 5e »
// (carte v3 du collège), « Fractions et pourcentages » (Dénominateurs plus
// grands, Un nombre, plusieurs écritures, 1 % d'un nombre) et le début de
// « La lettre et les équations » (Remplacer la lettre, avec un carré). Cinq
// étoiles dans les places réservées par le lot 5e-A : aucune donnée d'élève
// ne change. Les aides choisies par Gwenaël le 03/12 : les multiples puis
// les flèches, ses trois droites (AP de 4e), son gabarit « 1 case = 1 % »,
// la lettre remplacée puis l'escalier. Les bancs de tirage des règles de
// construction (partie 4).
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

const FRACTIONS = ["F10-2", "P1-2", "P2-2"];
const LETTRE = ["L1-1", "L1-2"];
const ETOILES = [...FRACTIONS, ...LETTRE];
const TIRAGES = 300;
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const lire = t => Number(String(t).replace(/ /g, "").replace(",", "."));
// Les nombres écrits d'un calcul (« 1,35 » compte 1,35 ; « 3𝑥 » compte 3).
const nombresEnonce = c => (espaces(c.texte).replace(" = □", "").match(/\d+(?: \d{3})*(?:,\d+)?/g) || []).map(lire);
const reponseLue = c => (c.ecrite || String(c.reponse));
const tenter = (cle, g, essai = 0) => CORE.genererTentative(cle, {graine: g, essai, base: g * 7 + 3});
const memeTexte = (a, b) => espaces(a) === espaces(b);
const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
function trouver(cle, forme, filtre = () => true) {
  for (let g = 1; g <= 200; g += 1) {
    const c = tenter(cle, g).find(x => x.forme === forme && filtre(x));
    if (c) return c;
  }
  throw new Error(`${cle} ${forme}`);
}

test("F10-2, P1-2, P2-2, L1-1, L1-2 : construits dans leurs places réservées, rien ne change dans les données", () => {
  const tailles = {F10: [2, 0], P1: [3, 1], P2: [2, 1], L1: [4, 0]}; // (lot 3e-B : L1-4 construite) // (lot 4e-B2 : L1-3 dans la troisième place)
  Object.entries(tailles).forEach(([id, [n, reserve]]) => {
    const fiche = CORE.moduleDe(id);
    assert.ok(fiche && fiche.construit, `${id} construit`);
    assert.equal(fiche.niveaux.length, n, `${id} : ${n} niveaux construits`);
    assert.equal(Math.max(fiche.niveaux.length + (fiche.enReserve || 0), ...fiche.niveaux.map(x => x.n)), P.NIVEAUX[id], `${id} : la taille de la progression ne bouge pas`);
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
  assert.equal(espaces(CORE.niveauDe("F10-2").niveau.nom), "Fractions + et − : dénominateurs plus grands");
  assert.equal(espaces(CORE.niveauDe("P2-2").niveau.nom), "1 %, 2 %, 3 %… d’un nombre");
  // (L1-3, L1-4 restent réservés ; L2 aussi, au lot 5e-C2b — E1 est
  // construit au lot 5e-C2a.)
  assert.ok(CORE.moduleDe("L2").construit); // (lot 5e-C2b : le calcul littéral)
});

test("deux lignes neuves, dans l'ordre de la carte v3 ; la 5e a vingt-quatre étoiles, cachée par défaut", () => {
  const lignes = CORE.LIGNES[7];
  assert.deepEqual(lignes.map(([nom]) => espaces(nom)), ["Relatifs : + et −", "Priorités", "Tables, carrés et cubes", "Décimaux : × et ÷", "Fractions, pourcentages, proportionnalité", "Calcul littéral et équations", "Mots et problèmes"]);
  assert.deepEqual([...lignes[4][1]], ["N1-3", ...FRACTIONS, "P7-2"]); // (lot « les manques du collège » : « Comparer des fractions » en tête, « Proportionnalité : passer par 1 » au bout)
  assert.deepEqual([...lignes[5][1]].slice(0, 2), LETTRE); // (lot 5e-C2a : les équations au bout)
  assert.deepEqual(sansManques(CORE.ORDRE).slice(-106, -101) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première », B : huit de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */ /* (lot « la seconde » : seize de plus au bout) */, ETOILES); /* (lot 4e-B2 : onze étoiles et six morceaux de plus au bout) */ // (lot 4e-B1 : huit étoiles et dix morceaux de plus au bout) // (lot 4e-A1 : cinq de plus ; lot 4e-A2 : sept) // (lot 5e-C2a : les équations après ; lot 5e-C2b : le calcul littéral) // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : treize étoiles de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  const carte = CORE.carte();
  const etages = palier => P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-03", palier}).etages;
  assert.ok(!etages(6).some(e => e.etage === 7), "réglé sur la 6e : pas de 5e");
  assert.equal(etages(7).find(e => e.etage === 7).total, 38); // (lot « les manques du collège » : trois de plus) // (lot 5e-C2a : une de plus ; lot 5e-C2b : trois de plus)
  assert.equal(P.reglagesParDefaut().palier, 11, "lot « le jour validé » : le défaut est la 5e ; lot « ouvrir la 4e » : la 4e"); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
});

test("les touches : jamais « − » ; la virgule dans « 1 % d'un nombre » et pour un décimal à écrire ; jamais dans une fraction ni pour la lettre", () => {
  ETOILES.forEach(cle => {
    const [id, n] = cle.split("-");
    for (let g = 1; g <= 20; g += 1) tenter(cle, g).forEach(c => {
      assert.equal(CORE.signeDuTexte(id, c.texte, Number(n)), false, `${cle} : pas de touche « − »`);
      const virgule = CORE.virguleDuTexte(id, c.texte, Number(n));
      if (cle === "P2-2") assert.equal(virgule, true, c.texte);
      if (cle === "F10-2" || LETTRE.includes(cle)) assert.equal(virgule, false, c.texte);
      if (cle === "P1-2") assert.equal(virgule, !c.texte.includes("□/"), c.texte);
    });
  });
});

test("bancs de tirage : tout tombe, pas de recopie, pas deux réponses égales à la suite, pas de blocs, premier calcul variable ; « 10 % ou 50 % » une fois au plus", () => {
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
      if (cle === "P2-2") assert.ok(t.filter(c => c.forme === "pc-rappel").length <= 1, `graine ${g} : « 10 % ou 50 % », un calcul au plus`);
      if (cle === "L1-2") {
        const paires = t.filter(c => c.forme === "l-ax2" || c.forme === "l-ax-2").map(c => `${c.donnees.a}-${c.donnees.x}`);
        assert.equal(new Set(paires).size, paires.length, `graine ${g} : 3𝑥² et (3𝑥)² avec les mêmes nombres`);
      }
      t.forEach((c, i) => {
        assert.ok(!nombresEnonce(c).some(x => Math.abs(x - c.reponse) < 1e-9), `${cle} : ${c.texte} → ${c.reponse} se recopie`);
        assert.ok(c.reponse > 0 && Number.isFinite(c.reponse), `${cle} : ${c.texte}`);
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

test("aucune écriture dont la réponse ne change jamais ; deux étoiles d'une même ligne sans calcul commun", () => {
  ETOILES.forEach(cle => {
    const parForme = new Map();
    for (let g = 1; g <= 100; g += 1) tenter(cle, g).forEach(c => {
      if (!parForme.has(c.forme)) parForme.set(c.forme, new Set());
      parForme.get(c.forme).add(reponseLue(c));
    });
    parForme.forEach((reponses, forme) => assert.ok(reponses.size >= 4, `${cle} ${forme} : ${[...reponses].join(", ")}`));
  });
  [FRACTIONS, LETTRE].forEach(ligne => {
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

test("Dénominateurs plus grands : le dénominateur à trouver, toute fraction égale est juste, le résultat irréductible, jamais un dénominateur multiple de l'autre", () => {
  // (Lot « plages de tête », 07/12 : la moitié des calculs donnent le
  // dénominateur commun — tests/defi-calcul-lot-plages-de-tete.test.mjs ;
  // ce test garde l'autre moitié.)
  for (let g = 1; g <= 100; g += 1) tenter("F10-2", g).filter(c => !c.f102.donne).forEach(c => {
    assert.match(espaces(c.texte), /^\d+\/\d+ [+−] \d+\/\d+ = □\/□$/, c.texte);
    const {d1, d2, D, N} = c.f102;
    assert.ok(d1 % d2 !== 0 && d2 % d1 !== 0, `${c.texte} : un dénominateur multiple de l'autre`);
    assert.equal(pgcd(N, D), 1, `${c.texte} : ${N}/${D} se simplifie`);
    assert.ok(D / Math.min(d1, d2) <= 9, `${c.texte} : la ligne des multiples tient`);
    assert.equal(c.ecrite, `${N}/${D}`);
    assert.ok(CORE.estJuste(c, CORE.lireReponse(c.ecrite), c.ecrite));
    const double = `${2 * N}/${2 * D}`;
    assert.ok(CORE.estJuste(c, CORE.lireReponse(double), double), `${double} est juste`);
    assert.ok(!CORE.estJuste(c, CORE.lireReponse(`${N}/${D + 1}`), `${N}/${D + 1}`));
  });
});

test("les erreurs connues : chaque cause a son calcul ; aucune ne tombe sur la bonne réponse", () => {
  const f = trouver("F10-2", "f-commun", c => !c.f102.donne);
  assert.equal(CORE.diagnostiquer(f, f.donnees.colles).c, 3);
  assert.equal(CORE.diagnostiquer(f, f.donnees.surProduit).c, 4);
  const fp = trouver("P1-2", "pc-frac-pct");
  assert.equal(CORE.diagnostiquer(fp, fp.donnees.colles).c, 4, `${fp.texte} : ${fp.donnees.colles}`);
  const pd = trouver("P1-2", "pc-decimal");
  assert.equal(CORE.diagnostiquer(pd, pd.donnees.rang1).c, 5);
  // (Lot 5e-D : un calcul où le pourcentage divisé tombe juste.)
  const pf = trouver("P1-2", "pc-pct-frac", c => c.donnees.parD > 0);
  assert.equal(CORE.diagnostiquer(pf, pf.donnees.parD).c, 6);
  const p2 = trouver("P2-2", "pc-petits");
  assert.equal(CORE.diagnostiquer(p2, p2.donnees.une).c, 1);
  assert.equal(CORE.diagnostiquer(p2, p2.donnees.rang).c, 3);
  const l = trouver("L1-1", "l-ax-b");
  assert.equal(CORE.diagnostiquer(l, l.donnees.colle).c, 1);
  assert.equal(CORE.diagnostiquer(l, l.donnees.ordre).c, 2);
  const l2 = trouver("L1-2", "l-x2-b");
  assert.equal(CORE.diagnostiquer(l2, l2.donnees.double).c, 3);
  const l3 = trouver("L1-2", "l-ax2");
  assert.equal(CORE.diagnostiquer(l3, l3.donnees.tout).c, 4);
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 30; g += 1) tenter(cle, g).forEach(c => assert.equal(CORE.diagnostiquer(c, c.reponse), null, c.texte));
  });
  // Les causes de F10-1, P1-1 et P2-1 ne parlent jamais des calculs neufs.
  [["F10-2", [1, 2]], ["P1-2", [1, 2, 3]]].forEach(([cle, vieilles]) => {
    for (let g = 1; g <= 30; g += 1) tenter(cle, g).forEach(c => {
      [c.reponse + 1, c.reponse * 10, c.reponse / 10].forEach(r => {
        const d = CORE.diagnostiquer(c, r);
        assert.ok(!d || !vieilles.includes(d.c), `${c.texte} : ${r} → cause ${d && d.c}`);
      });
    });
  });
});

test("chaque réponse fausse connue se tape au pavé : un entier quand la case n'a pas de virgule (« 175 % = □/4 » ne reçoit jamais 43,75)", () => {
  const CAUSES = ["colles", "surProduit", "rang1", "rang2", "parD", "une", "rang", "dix", "reste", "recopie", "colle", "ordre", "double", "tout"];
  ETOILES.forEach(cle => {
    const [id, n] = cle.split("-");
    for (let g = 1; g <= 150; g += 1) tenter(cle, g).forEach(c => {
      if (CORE.aDeuxCases(c.texte)) return;
      const virgule = CORE.virguleDuTexte(id, c.texte, Number(n));
      CAUSES.forEach(k => {
        const v = c.donnees[k];
        if (typeof v !== "number" || v <= 0) return;
        if (!virgule) assert.ok(Number.isInteger(v), `${c.texte} : ${k} = ${v}, sans touche « , »`);
      });
    });
  });
});

test("J'apprends : la leçon (« On te montre » à une case), J'écris tiré, la ligne du dessus n'écrit pas la réponse", () => {
  ETOILES.forEach(cle => {
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    assert.ok(lecon.exemple && lecon.bilan && lecon.ecris.etapes.length >= 1, cle);
    assert.ok(!/undefined|NaN/.test(JSON.stringify(lecon)), `${cle} : rien d'indéfini`);
    assert.equal((lecon.represente.texte.match(/□/g) || []).length, 1, `${cle} : « On te montre » à une case`);
    const vus = [lecon.calculs.montre.texte, lecon.calculs.ecris.texte];
    CORE.niveauDe(cle).niveau.imposes.forEach(i => assert.ok(!vus.some(v => memeTexte(v, i.texte)), `${cle} : ${i.texte} est dans la leçon`));
    for (let g = 1; g <= 30; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, `${cle} : J'écris tiré`);
      assert.ok(tire.ecris.consigne && !/undefined|NaN/.test(JSON.stringify(tire.ecris)), `${cle} : ${tire.calcul.texte}`);
      const derniere = tire.ecris.etapes[tire.ecris.etapes.length - 1];
      assert.ok(Math.abs(derniere.reponse - tire.calcul.reponse) < 1e-9, `${cle} : J'écris finit sur la réponse`);
      const membres = espaces(tire.ecris.consigne).split(" = ");
      assert.ok(!membres.slice(1).some(m => m.trim() === espaces(reponseLue(tire.calcul).replace(".", ","))), `${cle} : la ligne n'écrit pas la réponse (« ${tire.ecris.consigne} »)`);
      assert.equal(tire.ecris.dessins.length, tire.ecris.etapes.length + 1, `${cle} : un dessin par étape`);
    }
  });
  // (Lot 5e-D, règle 28 : un exemple moyen, « 5/6 + 3/8 ».)
  assert.equal(espaces(CORE.niveauDe("F10-2").niveau.apprends.represente.texte), "5/6 + 3/8 = □/24");
  assert.equal(espaces(CORE.niveauDe("F10-2").niveau.apprends.ecris.consigne), "5/6 − 3/8 = ?");
  assert.equal(espaces(CORE.niveauDe("L1-1").niveau.apprends.ecris.consigne), "4(𝑥 + 5) = 4 × (3 + 5)");
  assert.equal(espaces(CORE.niveauDe("P2-2").niveau.apprends.ecris.consigne), "4 % de 320 = 4 × (320 ÷ 100)");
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

test("les dessins : les multiples et les flèches, les trois droites, les 100 cases, l'escalier ; l'aide cache la réponse, la correction la montre", () => {
  const outils = {"F10-2": "multiples-communs", "P1-2": "trois-droites", "P2-2": "barre-cent", "L1-1": "parentheses", "L1-2": "parentheses"};
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 40; g += 1) tenter(cle, g).forEach(c => {
      const aide = CORE.aideDe(c);
      const image = CORE.imageDe(c);
      assert.equal(aide.outil, outils[cle], `${cle} : ${aide.outil}`);
      const svgAide = AIDES.dessinerImage(aide);
      const svgImage = AIDES.dessinerImage(image);
      [svgAide, svgImage].forEach(svg => {
        assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
        assert.ok(!/undefined|NaN|null/.test(svg), `${c.texte} : ${svg.slice(0, 200)}`);
      });
      const textesAide = [...espaces(svgAide).matchAll(/>([^<]+)</g)].map(m => m[1].trim());
      assert.ok(textesAide.some(t => t.includes("?")) || svgAide.includes("data-cherche"), `${c.texte} : l'aide a son « ? » (ou sa case vide)`);
      if (cle === "F10-2") {
        // Le dénominateur commun n'est pas entouré, la somme pas écrite.
        // (Lot « plages de tête » : le dénominateur donné, « □/20 », est
        // entouré dans l'aide — il est écrit dans le calcul.)
        if (!c.f102.donne) assert.ok(!svgAide.includes("#147447"), `${c.texte} : rien de trouvé dans l'aide`);
        assert.ok(svgImage.includes(`>${c.f102.N}<`) && svgImage.includes("#147447"), `${c.texte} : la correction`);
        return;
      }
      const ecrit = espaces(CORE.formaterNombre(c.reponse));
      const cherche = cle === "P1-2" && c.forme.endsWith("pourcent") || c.forme === "pc-frac-pct" ? `${ecrit} %` : ecrit;
      // (Les trois droites portent 0, 1, 2 et 0 %, 100 %, 200 % : ce ne
      // sont pas des réponses.)
      const axe = cle === "P1-2" && ["0", "1", "2", "0 %", "100 %", "200 %"].includes(cherche);
      if (!axe) assert.ok(!textesAide.some(t => t === cherche || t.endsWith(`= ${cherche}`)), `${c.texte} : l'aide écrit la réponse ${cherche} (${textesAide.join(" | ")})`);
      assert.ok(espaces(svgImage).includes(cherche), `${c.texte} : la correction montre ${cherche}`);
      assert.ok(espaces(CORE.phraseDe(c)).includes(ecrit), `${c.texte} : la phrase dit la réponse`);
    });
  });
});

test("les calculs ratés : tous les textes s'écrivent dans l'alphabet fermé (« Pour », le 𝑥 rond)", () => {
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 60; g += 1) tenter(cle, g).forEach(c => {
      const m = P.enMorceaux(c.texte);
      assert.ok(m, `${c.texte} : s'écrit`);
    });
  });
  assert.deepEqual(P.MORCEAUX.slice(0, 94).slice(-40, -38) /* (lot 4e-B2 : six mots de plus au bout) */, ["Pour", "𝑥"], "deux morceaux neufs, au bout (lot 5e-C2a : « ; » après ; lot 4e-A2 : « l’inverse »)"); // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : seize morceaux de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  assert.ok(P.enMorceaux("𝑥").length === 1, "le 𝑥 rond est un seul morceau");
  // Les anciens textes s'écrivent comme avant (rien ne se décale).
  assert.equal(P.MORCEAUX.indexOf("carré"), 94 - 41); /* (lot 4e-B2 : onze étoiles et six morceaux de plus au bout) */ // (lot 4e-A2 : « l’inverse » au bout) (lot 4e-B1 : huit étoiles et dix morceaux de plus au bout) // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : seize morceaux de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
});
