// Défi calcul, lot 7-0 « Retouches du moule » (14/11/2026, trois choix de
// Gwenaël en jouant, options recommandées) :
//  1. le dessin à étapes — avec la droite à plusieurs sauts, l'élève écrit
//     d'abord où il arrive après le premier saut, puis le résultat ;
//  2. jamais bloqué à l'outil — après 3 gestes refusés, l'outil montre le
//     geste et l'élève le refait (ici : la règle du compte ; les outils
//     eux-mêmes sont joués au navigateur, tests/defi-calcul-lot-7-0-ecrans.cjs) ;
//  3. le test « Tu connais déjà ? » s'arrête au palier en cours ; les marches
//     d'un palier plus haut d'un module commencé ont leur test.

import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
// Lot F4 : ces tests suivent le parcours module par module — les tests de
// palier y sont déjà joués (tests/defi-calcul-lot-F4.test.mjs les joue).
const sansTestDePalier = p => Object.assign(p, {paliers: ["2026-01-01", "2026-01-01", "2026-01-01", "2026-01-01"]});

const CARTE = CORE.carte();
const J = "2026-11-16";
const NIVEAUX = CORE.ORDRE.filter(cle => {
  const trouve = CORE.niveauDe(cle);
  return trouve && trouve.niveau.apprends;
});
const blanc = texte => String(texte).replace(/[  ]/g, " ");
const valeur = texte => Number(blanc(texte).replace(/ /g, "").replace(",", "."));
const multiSauts = image => Boolean(image && image.outil === "droite-sauts" && image.sauts.length >= 2);

// --------------------------------------------------------- 1. le dessin à étapes

// « 59 + 1 = □ » → [59, "+", 1] ; « 436 + □ = 440 » → [436, "+", "□", 440].
function premiereEtapeVraie(etape) {
  const t = blanc(etape.texte);
  let m = /^([\d ]+) ([+−]) ([\d ]+) = □$/.exec(t);
  if (m) return Math.abs((m[2] === "+" ? valeur(m[1]) + valeur(m[3]) : valeur(m[1]) - valeur(m[3])) - etape.reponse) < 1e-9;
  m = /^([\d ]+) \+ □ = ([\d ]+)$/.exec(t);
  if (m) return Math.abs(valeur(m[2]) - valeur(m[1]) - etape.reponse) < 1e-9;
  return false;
}

test("le dessin à étapes : chaque droite à plusieurs sauts, sur des milliers de calculs tirés", () => {
  let vus = 0;
  const niveaux = new Set();
  NIVEAUX.forEach(cle => {
    for (let graine = 1; graine <= 12; graine += 1) {
      CORE.genererSerie(cle, {graine, genre: "entraine", total: 25, exclure: []}).forEach(calcul => {
        const aide = CORE.aideDe(calcul);
        const d = CORE.dessinAEtapesDe(calcul);
        // (Lot « aides validées », A-1 : les décimaux qui se multiplient —
        // D11, D12 — s'écrivent en ligne, tapés dans le dessin ; testé à son lot.)
        if (d && d.tape && d.dessins[0].outil === "decimaux-en-ligne") return;
        // Lot C4a : le tableau des rangs se joue aussi à étapes — la case du
        // rang (« 74 + 8 = □ »), puis le résultat (testé en détail au lot C4a).
        if (aide && aide.outil === "tableau-rang") {
          if (!aide.etape) { assert.equal(d, null, `${cle} ${calcul.texte}`); return; }
          assert.deepEqual(d.etapes.map(e => e.texte), [aide.etape.texte, calcul.texte], `${cle} ${calcul.texte}`);
          assert.deepEqual(d.dessins[0], aide);
          return;
        }
        // (Lot « cinq aides », 29/11 : les deux conversions de « au-delà de
        // 20 » et de « dénominateurs différents », les grandes fractions de
        // F5 se jouent aussi à étapes — testés au lot « cinq aides ».)
        // (Lot « décomposition en deux cases » : « 51/7 = □ + □/7 » et
        // « 31 = □ × 4 + □ » aussi — testés au lot « décomposition ».)
        // (Lot « plages de tête » : « 2/5 + 3/7 = □/35 », le dénominateur
        // donné de « Dénominateurs plus grands », se joue comme
        // « Dénominateurs différents » — les deux conversions.)
        // (Lot « bande à trous » : la bande des tables se remplit case par
        // case, plusieurs lignes — testé à son lot.)
        if (aide && aide.trous) return;
        // (Lot « un seul ? dans les flèches » : les flèches des équations se
        // jouent aussi à étapes, un nombre après l'autre — testé à son lot.)
        if (aide && d && aide.outil === "t3-pile" && (aide.blocs || []).some(b => b.fleches)) return;
        // (Lot « retouches », v24 : l'escalier des priorités se joue aussi à
        // étapes, une accolade après l'autre — testé à son lot.)
        if (aide && d && (aide.outil === "parentheses" || (aide.outil === "avec-lignes" && aide.image && aide.image.outil === "parentheses"))) return;
        // (Lot « fractions une case à la fois » : le mur des fractions de
        // F10-1, le dénominateur commun de F10-2 et la table de F7 se jouent à étapes
        // — testés à son lot.)
        if (d && (d.seule || calcul.f102 || calcul.module === "F7")) return;
        // (Lot A « la distributivité, question en bas » : le rectangle de M8 et
        // la barre partagée de M12-2 se jouent aussi à étapes, une question en
        // bas à la fois — testé à son lot.)
        if (d && d.enBas) return;
        // (Lot « les dernières aides », 14/12 : × 5 et × 50, Trous à deux
        // opérations, Avec 2 et 5, les fractions en escalier, Racines : sortir
        // un carré se jouent aussi à étapes — testés à leur lot.)
        if (d && ["M7", "D9", "C4", "M10", "F15", "X9"].includes(calcul.module)) return;
        if (aide && (aide.outil === "fois-fractions" || (calcul.module === "F5" && d) || (CORE.enPlusieursCases(calcul) && d) || (calcul.f102 && calcul.f102.donne && d))) return;
        // (Lot E « les pourcentages en une barre » et planche 27 : une question
        // à la fois, la barre ou les cases se remplissent — testé à son lot.)
        if (d && d.uneALaFois) return;
        // (Lot « aides concrètes », 23/12 : F9 et F10, une fraction à changer
        // puis la somme — « 8/3 = □/9 », « 8/3 + 5/9 = □/9 ».)
        if (d && aide && aide.outil === "fois-fraction" && ["F9", "F10"].includes(calcul.module)) {
          assert.equal(d.etapes[d.etapes.length - 1].reponse, calcul.reponse, `${cle} ${calcul.texte}`);
          return;
        }
        // (Lot « aides de la recherche », V4 à V7, 18/12 : une question à la
        // fois, la ligne du calcul se complète seule — testé à son lot.)
        if (d && d.finSeule) return;
        // (V9, 19/12 : une question par « ? », la suivante à son tour
        // — `unSeul` ; testé à son lot.)
        if (d && d.dessins && d.dessins[0] && d.dessins[0].unSeul) return;
        if (!multiSauts(aide)) { assert.equal(d, null, `${cle} ${calcul.texte} : pas de droite à sauts, pas d'étapes`); return; }
        vus += 1;
        niveaux.add(cle);
        assert.ok(d, `${cle} ${calcul.texte}`);
        assert.equal(d.etapes.length, 2, `${cle} ${calcul.texte} : la première case, puis le résultat`);
        assert.equal(d.etapes[1].texte, calcul.texte, "le résultat : le calcul lui-même");
        assert.equal(d.etapes[1].reponse, calcul.reponse);
        assert.ok(premiereEtapeVraie(d.etapes[0]), `${cle} ${d.etapes[0].texte} = ${d.etapes[0].reponse}`);
        assert.notEqual(d.etapes[0].reponse, calcul.reponse, "la première case n'est pas la réponse");
        // Les dessins : rien, la première case, tout ; même départ, mêmes sauts.
        assert.equal(d.dessins.length, 3);
        // (Lot « la flèche en cours », planche N3 du 18/12 : au début, l'aide
        // telle qu'avant, dont seule la première flèche se trace ; puis les
        // flèches qui restent ; à la fin, le saut direct.)
        // (Lot T1, choix de Gwenaël du 19/12 : un seul « ? » à la fois — les
        // arrivées d'après restent un trait vide, `vides`. Depuis le 25/12 :
        // cachées, `caches`, le trait vient avec sa flèche.)
        const enTrou = aide.sauts.some(s => s.masque);
        const inconnues = Array.isArray(aide.inconnues) ? aide.inconnues : aide.sauts.map((_, i) => i + 1);
        assert.deepEqual(d.dessins[0], Object.assign({}, aide, {enCours: [1]}, enTrou ? (d.dessins[0].directCache ? {direct: d.dessins[0].direct, directCache: true} : {}) : {inconnues: inconnues.filter(i => i === 1), caches: inconnues.filter(i => i !== 1)}),
          "au début, l'aide telle qu'avant, la première flèche en cours, un seul « ? »");
        // (24/12 : avec un trou, la 2e question cherche tout le saut, dessous.)
        if (d.dessins[1].directMasque) assert.equal(Math.abs(d.dessins[1].direct), Math.abs(calcul.reponse), calcul.texte);
        else assert.deepEqual(d.dessins[1].enCours, aide.sauts.map((_, i) => i + 1).slice(1), "puis les flèches qui restent");
        assert.equal(Boolean(d.dessins[2].directEnCours), Boolean(aide.direct) || Boolean(d.dessins[1].directMasque), "à la fin, le saut direct se trace");
        d.dessins.forEach(dessin => {
          assert.equal(dessin.depart, aide.depart);
          assert.deepEqual(dessin.sauts.map(s => s.val), aide.sauts.map(s => s.val));
        });
        const trou = aide.sauts.some(s => s.masque);
        // (Lot « aides de la recherche » V1, planche du 18/12 : 13 − 9, on
        // avance ; le + 3 est donné dès la 2e question.)
        const avance = cle === "A1-3" && calcul.donnees.d < 0 && aide.depart === -calcul.donnees.d;
        if (trou && avance) {
          assert.ok(d.dessins[1].sauts.every(s => !s.masque), "13 − 9 : les sauts donnés à la 2e question");
        } else if (trou) {
          assert.ok(d.dessins[0].sauts[0].masque, "le premier saut est « + ? » au début");
          assert.ok(!d.dessins[1].sauts[0].masque, "il s'écrit après la première case");
          // (Lot T1 : seul le dernier garde « + ? » ; ceux du milieu, une étiquette vide.)
          if (d.dessins[1].directMasque) assert.ok(d.dessins[1].sauts.slice(1).every(s => s.vide && !s.masque), "ceux qui restent : une étiquette vide");
          else assert.ok(d.dessins[1].sauts[aide.sauts.length - 1].masque, "le dernier reste « + ? »");
          assert.ok(d.dessins[1].sauts.slice(1, -1).every(s => s.vide && !s.masque), "ceux du milieu : une étiquette vide");
          assert.ok(d.dessins[2].sauts.every(s => !s.masque));
        } else {
          assert.ok(d.dessins[0].inconnues.includes(1), "l'arrivée du premier saut est « ? » au début");
          assert.ok(!d.dessins[1].inconnues.includes(1) && d.dessins[1].acquis.includes(1), "elle s'écrit en vert après la première case");
          assert.ok(d.dessins[1].inconnues.includes(aide.sauts.length), "le résultat reste « ? »");
          assert.deepEqual(d.dessins[2].inconnues, []);
          assert.ok(!d.premier.acquis.length, "donnée après deux faux : sans vert");
          assert.ok(!d.premier.enCours && !d.revele.enCours, "donné ou révélé : tout le dessin, comme avant");
        }
        // Le dessin, une fois dessiné, ne change pas de taille d'une étape à l'autre.
        const tailles = d.dessins.map(dessin => /viewBox="([^"]+)"/.exec(AIDES.dessinerImage(dessin))[1]);
        assert.equal(new Set(tailles).size, 1, `${cle} ${calcul.texte} : même taille`);
      });
    }
  });
  assert.ok(vus > 5000, `${vus} calculs`);
  // L'inventaire de la notice : 29 niveaux ont un dessin à plusieurs sauts
  // (30 depuis le lot 6 « programmes 2 » : A3-4, les milliers avec une retenue).
  // (Lot C4a : 26 — A3-2, A3-3, A3-4 comptent dans le tableau des rangs,
  // A2-2 n'a plus de nombres en 5.)
  // (Lot K1b : 28 — la liste d'avant, plus A10-5, A11-4 et A5-5 (les moitiés du CE1, qui
  // passent la dizaine comme avant), moins A11-2 : au CP, « Retrancher un chiffre d'une
  // dizaine » se fait sur le tableau.)
  // (Lot V2 : 29 — « Sommes jusqu'à 20 » (A1-2) devient « 10 + un chiffre », un seul saut
  // depuis 10 ; ses calculs qui passent 10 sont dans « Doubles et presque-doubles » (7 + 4,
  // 7 + 5) et « Passer 10 avec 9 et 8 », A1-7 et A1-8.)
  // (Lot CP « Jusqu'à 20 » : 7 + 4 et 7 + 5 passent dans « Passer 10 avec 7 et 6 », A1-9 ;
  // les presque-doubles, A1-7, n'ont plus de dessin à deux sauts.)
  assert.equal(niveaux.size, 31, [...niveaux].join(" "));
  assert.ok(!niveaux.has("A1-2") && !niveaux.has("A1-7") && niveaux.has("A1-8") && niveaux.has("A1-9"));
  assert.deepEqual(["A10-5", "A11-4", "A5-5"].filter(cle => !niveaux.has(cle)), []);
  assert.ok(niveaux.has("A11-2") /* (lot « les étoiles qui manquent » : « 17 − 2 ») */ && !niveaux.has("A10-1") && !niveaux.has("A10-4"));
});

test("« On te montre » sur la droite à plusieurs sauts (sans outil à manipuler) : à étapes, comme les doubles", () => {
  const avec = NIVEAUX.filter(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    return !a.manipule && multiSauts(a.represente.image);
  });
  // (Lot C2 : « un chiffre en passant la centaine » avant « Dizaines entières en passant la centaine ».)
  // (Lot C4a : A3-2 et A3-3 comptent dans le tableau, à étapes aussi.)
  // (Lot K1b : A10-5 et A5-5, les moitiés du CE1 d'« Ajouter un chiffre en passant la dizaine »
  // et d'« Ajouter 9 » : au-delà de 100, pas de perles, la leçon commence sur la droite ; A4-3
  // est au CE1, avant les étoiles du CE2.)
  assert.deepEqual(avec, ["A10-5", "A5-5", "A4-3", "A10-3", "A11-3", "A2-4", "A7-3", "A2-5", "A4-4", "A8-2", "A5-4", "A6-4"]);
  avec.forEach(cle => {
    const r = CORE.niveauDe(cle).niveau.apprends.represente;
    assert.equal(r.etapes.length, 2, cle);
    assert.equal(r.etapes[1].reponse, r.reponse, cle);
    assert.equal(r.dessins.length, 3, cle);
    assert.ok(r.consigne, `${cle} : la consigne reste au-dessus du dessin`);
  });
  const a = CORE.niveauDe("A2-5").niveau.apprends.represente;
  assert.deepEqual(a.etapes.map(e => [blanc(e.texte), e.reponse]), [["368 + □ = 370", 2], ["368 + □ = 1 000", 632]]);
  const b = CORE.niveauDe("A10-3").niveau.apprends.represente;
  assert.deepEqual(b.etapes.map(e => [blanc(e.texte), e.reponse]), [["196 + 4 = □", 200], ["196 + 7 = □", 203]]);
});

// --------------------------------------------------------- 2. jamais bloqué

test("jamais bloqué : au 3e geste refusé de suite, l'outil montre le geste ; le geste réussi l'éteint", () => {
  assert.equal(AIDES.MONTRER_APRES, 3);
  const suivi = AIDES.suiviRefus();
  assert.equal(suivi.refuse(), false);
  assert.equal(suivi.refuse(), false);
  assert.equal(suivi.montre, false);
  assert.equal(suivi.refuse(), true, "le 3e refus allume le geste");
  assert.equal(suivi.montre, true);
  assert.equal(suivi.refuse(), false, "déjà montré : il reste allumé");
  assert.equal(suivi.montre, true);
  suivi.accepte();
  assert.equal(suivi.montre, false);
  assert.equal(suivi.refus, 0, "le compte repart à zéro pour le geste suivant");
});

test("jamais bloqué : la page fait compter « Suivant » avant le geste, dans On te montre comme avec l'outil", async () => {
  const {readFile} = await import("node:fs/promises");
  const page = await readFile(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.match(page, /else if \(state\.manip && typeof state\.manip\.refuserSansGeste === "function"\) state\.manip\.refuserSansGeste\(\);/);
  assert.match(page, /if \(state\.manip && typeof state\.manip\.refuserSansGeste === "function"\) state\.manip\.refuserSansGeste\(\);\n          return;/);
  const aides = await readFile(new URL("../outils/calcul_mental/defi_calcul_aides.js", import.meta.url), "utf8");
  ["perles", "glisse", "carre", "jetons", "bandes", "billes"].forEach(outil => {
    assert.match(aides, new RegExp(`outil: "${outil}",[\\s\\S]{0,120}refuserSansGeste\\(\\)`), outil);
  });
  assert.match(aides, /return \{\n      refuserSansGeste\(\) \{ if \(!etat\.fini\) refuser\(\); \},\n      get montre\(\) \{ return suivi\.montre; \},\n      outil: "toucher"/);
});

// --------------------------------------------------------- 3. le test au palier en cours

// Le moteur de la séance, réduit à l'avancée : test (module intact, ou
// marches d'un palier plus haut d'un module commencé) ou J'apprends.
function prochaine(p, palier) {
  const courante = P.competenceCourante(p, CARTE, palier);
  if (!courante) return null;
  const ligne = p.modules[courante.module] || {b: [], f: [], a: []};
  const intact = !p.modules[courante.module] || P.estIntact(ligne);
  return Object.assign({type: intact || P.testDeReprise(p, CARTE, courante) ? "test" : "apprends"}, courante);
}
// Joue un test : `rate(niveau)` dit si la marche est ratée.
function jouerTest(p, id, palier, rate = () => false) {
  const bornes = P.marchesDuTest(p, CARTE, id, palier);
  assert.ok(bornes, `${id} : des marches à jouer`);
  const niveaux = [];
  let marche = 0;
  for (let n = bornes.de; n <= bornes.jusqua; n += 1) {
    if (rate(n)) { niveaux.push({niveau: n, justes: 1, total: 3}); break; }
    niveaux.push({niveau: n, justes: 3, total: 3});
    marche = n;
  }
  const suivi = P.appliquerTest(p, {module: id, marche, niveaux}, {aujourdhui: J, carte: CARTE, palier});
  return {p: suivi.parcours, bornes, suivi};
}
function apprendre(p, id, n, palier) {
  const reponses = Array.from({length: 6}, () => ({juste: true, outil: "aucun"}));
  return P.appliquerSerie(p, {module: id, niveau: n, genre: "apprends", reponses}, {aujourdhui: J, carte: CARTE, palier}).parcours;
}
const palierDe = (id, n) => P.palierDe(CARTE, id, n);
const construits = () => P.parcoursConstruit(CARTE);
const entre = (p, id, n) => Boolean(p.modules[id] && p.modules[id].b[n - 1]);

// Joue tout le parcours ; `rate(id, n)` : la marche ratée au test. Vérifie à
// chaque pas qu'aucune compétence d'un palier plus haut n'entre ni ne
// commence avant que le palier en cours soit fini. Rend le journal.
function jouerTout({palier = 4, rate = () => false, p = sansTestDePalier(P.creerParcours()), pas = 400} = {}) {
  const journal = [];
  for (let i = 0; i < pas; i += 1) {
    const etape = prochaine(p, palier);
    if (!etape) break;
    const enCours = palierDe(etape.module, etape.niveau);
    if (etape.type === "test") {
      const joue = jouerTest(p, etape.module, palier, n => rate(etape.module, n));
      for (let n = joue.bornes.de; n <= joue.bornes.jusqua; n += 1) assert.equal(palierDe(etape.module, n), enCours, `${etape.module}-${n} : le test reste au palier ${enCours}`);
      p = joue.p;
      journal.push({type: "test", module: etape.module, de: joue.bornes.de, jusqua: joue.bornes.jusqua, palier: enCours});
    } else {
      p = apprendre(p, etape.module, etape.niveau, palier);
      journal.push({type: "apprends", module: etape.module, niveau: etape.niveau, palier: enCours});
    }
    // Rien d'un palier plus haut n'est entré ni commencé tant que le palier en cours n'est pas fini.
    const resteBas = construits().some(c => palierDe(c.module, c.niveau) < enCours && !entre(p, c.module, c.niveau));
    assert.ok(!resteBas, `pas ${i} : un palier plus bas n'est pas fini`);
    construits().filter(c => palierDe(c.module, c.niveau) > enCours).forEach(c => {
      const ligne = p.modules[c.module];
      if (!ligne) return;
      assert.ok(!ligne.b[c.niveau - 1] && !ligne.f[c.niveau - 1] && !ligne.a[c.niveau - 1], `${c.module}-${c.niveau} : rien au-delà du palier ${enCours}`);
    });
  }
  return {p, journal};
}

test("la page (lot K1) : plus de test d'entrée ; « Je tente » raté dit « Pas encore. » (lot correctif du 29/11 ; avant : « Ce calcul, on l'apprend ensemble. »)", async () => {
  const {readFile} = await import("node:fs/promises");
  const page = await readFile(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  ["marchesDuTest", "viendra plus tard"].forEach(mot => assert.ok(!page.includes(mot), mot));
  assert.ok(page.includes('"Pas encore validée"'));
});
