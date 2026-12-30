// Défi calcul, lot C3 « les exemples résolus, les leçons qui montent »
// (22/11/2026, choix de Gwenaël du 20/11 après l'audit de cohérence, planche
// validée le 22/11) :
//  - une écriture que la leçon n'a jamais montrée arrive avec un exemple
//    résolu à sa première apparition (le calcul fait, son dessin, une phrase
//    de méthode), puis « À toi » et un calcul pareil ; il ne compte pas ;
//    jamais au test ; dans Mes calculs du jour, au premier retour d'une
//    compétence entrée par un test (sans J'apprends) ;
//  - les leçons dont l'exemple était parmi les plus durs prennent un calcul
//    moyen, J'écris au moins aussi dur ; « Fraction et quotient » dit que la
//    fraction est une division ;
//  - « Moitiés : centièmes » : le piège 8,10 dans les 9 premiers calculs de
//    chaque série (constat G4 de Codex sur le lot C2).

import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[  ]/g, " ");
const PAGE = lire("../outils/calcul_mental/defi_calcul_modules.html");

// Les calculs d'un niveau : de grands tirages, la série rangée et sa réserve.
const vivier = (cle, graines = 8) => {
  const vus = new Map();
  const t = CORE.niveauDe(cle);
  for (let g = 1; g <= graines; g += 1) {
    t.niveau.composer(CORE.mulberry32(g * 101), 120, []).forEach(c => vus.set(c.texte, c));
    const s = CORE.genererSerie(cle, {graine: g * 13, total: 25});
    [...s, ...(s.reserve || [])].forEach(c => vus.set(c.texte, c));
    CORE.genererSerie(cle, {graine: g * 17, total: 25, ordonne: false}).forEach(c => vus.set(c.texte, c));
  }
  return [...vus.values()];
};
const lecon = cle => CORE.niveauDe(cle).niveau.apprends.calculs;

test("chaque écriture jamais montrée a son exemple résolu, avec une phrase faite sur ses nombres", () => {
  let ecritures = 0;
  // (Lot V2 : les bases des tables n'ont pas de leçon ici — Défi tables ; jamais d'exemple.)
  CORE.ORDRE.filter(cle => !CORE.niveauDe(cle).niveau.apprends).forEach(cle => vivier(cle, 2).forEach(c => assert.equal(CORE.demandeExemple(c, cle), false, `${cle} ${c.texte}`)));
  CORE.ORDRE.filter(cle => CORE.niveauDe(cle).niveau.apprends).forEach(cle => {
    const montrees = new Set([lecon(cle).montre.forme, lecon(cle).ecris.forme]);
    const parForme = new Map();
    vivier(cle, 4).forEach(c => { if (!parForme.has(c.forme)) parForme.set(c.forme, []); parForme.get(c.forme).push(c); });
    parForme.forEach((calculs, forme) => {
      const demande = !montrees.has(forme) && !CORE.ECRITURES_MIROIR.has(forme) && !(["A1-4", "A1-5", "A1-6"].includes(cle) && forme === "somme") && !(cle === "M1-14" && forme === "fois-25") /* (lot « les étoiles qui manquent » : « 3 × 25 », un fait à savoir) */; // (lot V2 : les amis de 10, A1-6)
      calculs.forEach(c => assert.equal(CORE.demandeExemple(c, cle), demande, `${cle} ${c.texte}`));
      if (!demande) {
        calculs.forEach(c => assert.equal(CORE.methodeExemple(c, cle), null, `${cle} ${c.texte} : pas d'exemple`));
        return;
      }
      ecritures += 1;
      calculs.forEach(c => {
        const phrase = CORE.methodeExemple(c, cle);
        assert.ok(phrase, `${cle} ${c.texte} : une phrase`);
        assert.doesNotMatch(phrase, /undefined|NaN|\bnull\b|\$\{|dernier chiffre/, `${cle} ${c.texte} : ${phrase}`); // (lot 3e-B : « la paire nulle » est un mot, pas null)
        // La phrase est faite sur le calcul : elle dit sa réponse.
        // (Lot « les fractions de 6e » : une réponse en fraction, « 3 ÷ 7 = □/□ » → 3/7.)
        // (Lot V2b : un encadrement, « 5 < 28/5 < 6 », ses deux entiers.)
        if (c.encadre) assert.ok(espaces(phrase).includes(`${c.bas} < `) && espaces(phrase).includes(` < ${c.haut}`), `${cle} ${c.texte} : ${phrase}`);
        // (Lot « décomposition en deux cases » : « 20 = 4 × 5 + 0 », le calcul rempli.)
        // (Lot « plages de tête » : une case signée, « □𝑥 □ », se lit « − 14 »
        // ou « + 14 » dans la phrase.)
        // (Lot 3e-A : une case en exposant, « 2^□ », se lit « 2² », « 2 » pour 2¹ ; une mantisse, « 3,47 » ;
        // une phrase de la 3e peut enchaîner les égalités — « … = 8,4 × 10⁻¹ × 10⁻² = 8,4 × 10⁻³ » : le membre de droite suffit.)
        // (Lot « petits problèmes » : ses calculs finissent sur la réponse, « 13 h 40 + 1 h 35 = 15 h 15 » ou « … = 1/3 » ; l'énoncé n'est jamais recopié.)
        else if (/^O[3-9]-/.test(cle) && CORE.enPlusieursCases(c)) {
          const [a, b] = c.attendus;
          const fin = /□ h □/.test(espaces(c.texte)) ? `${a} h${b ? ` ${String(b).padStart(2, "0")}` : ""}`
            : /□ min □ s/.test(espaces(c.texte)) ? `${a} min${b ? ` ${b} s` : ""}` : c.ecrite || a + "/" + b;
          assert.ok(fin && [`= ${fin}.`, `soit ${fin}.`].some(f => espaces(phrase).endsWith(f)), `${cle} ${c.texte} : ${phrase}`);
          assert.doesNotMatch(phrase, /\?/, `${cle} : l'énoncé recopié`);
        }
        else if (CORE.enPlusieursCases(c)) {
          const plein = c.attendus.reduce((t, v, i) => t.replace(/\^?□/, m => (m[0] === "^" ? (v === 1 ? "" : String(v)).replace("-", "⁻").replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]) : CORE.caseDeSens(c.texte, i) ? CORE.ecritureDeCase(c.texte, i, String(v)) /* (lot « la seconde » : la case du sens, son signe) */ : CORE.caseSignee(c.texte, i) ? `${v < 0 ? "−" : "+"} ${Math.abs(v)}` : espaces(CORE.formaterNombre(v)))), espaces(c.texte)); /* (lot 4e-B2 : « □𝑥 + (□) », une case négative) */
          assert.ok(espaces(phrase).includes(plein) || espaces(phrase).includes(plein.replace(/(^|[ (−+])1𝑥/gu, "$1𝑥")) /* (lot 3e-B : la case vaut −1, la phrase écrit « −𝑥 + 7 ») */ || espaces(phrase).endsWith(`je tape ${c.attendus.map(v => espaces(CORE.formaterNombre(v))).join(", ")}.`) /* (lot 3e-B : « 𝑥² − 4. Dans les cases, je tape 1, 0, −4. ») */ || (cle === "P5-1" && c.attendus.every(v => new RegExp(`= ${espaces(CORE.formaterNombre(v))}(?!\\d|,\\d)`).test(espaces(phrase)))) /* (lot 3e-B : le ratio, « 4 × 6 = 24, 1 × 6 = 6, 5 × 6 = 30 ») */ || (/^(X5|X6|X7|M14)$/.test(c.module) && espaces(phrase).includes(`= ${plein.split(" = ").slice(1).join(" = ")}.`)) || (CORE.niveauDe(cle).niveau.palier >= 9 /* (lot « la seconde » : 10 aussi) */ && / ; 𝑥 = /u.test(espaces(c.texte)) && c.attendus.every(v => new RegExp(`𝑥 = ${espaces(CORE.formaterNombre(v)).replace("-", "−")}(?!\\d|,\\d)`, "u").test(espaces(phrase)))) /* (lot 3e-B : « 𝑥 = □ ou 𝑥 = □ », les deux solutions dans la phrase, « 𝑥 = −3 ou 𝑥 = 3 » ou « 3𝑥 − 3 = 0, 𝑥 = 1 ; ou … 𝑥 = 6 ») */ || (cle === "E2-5" && espaces(phrase).includes(plein.split(" ; ").pop())) || (cle === "L3-3" && espaces(phrase).includes(plein.split(" = ").pop())) || (c.module === "G1" && (() => { const t = espaces(c.texte), i = t.indexOf("□"), debut = Math.max(t.lastIndexOf(" : ", i) + 3, t.lastIndexOf(" ; ", i) + 3, t.lastIndexOf(" = ", i) + 3, 0); return espaces(phrase).includes(plein.slice(debut)) || espaces(phrase).includes(plein.slice(debut).replace(/(^|[ (−+])1𝑥/gu, "$1𝑥")); })()) /* (G1 : le morceau rempli, « B(−4 ; −7) », « 𝑦 = −2𝑥 + 6 ») */ /* (lot « la seconde complète » : « 𝑥 = −4√6 ou 𝑥 = 4√6 », les deux solutions en racine ; « donc (−3𝑥 + 2)/(𝑥(𝑥 + 1)) », la fraction remplie) */, `${cle} ${c.texte} : ${phrase}`);
        }
        // (Lot 3e-A : l'exposant cherché, « 1/64 = 4^□ », se lit en exposant, « 4⁻³ ».)
        // (Lot « les manques du collège » : comparer — la réponse est un signe, « Donc 3,5 > 3,45. »)
        else if (/^O/.test(cle) && c.choix) assert.ok(espaces(phrase).includes(espaces(CORE.choixLu(c.texte, c.reponse))), `${cle} ${c.texte} : ${phrase}`); // (lot « les mots et le choix de l'opération » : le bon choix)
        else if (CORE.caseDeComparaison(c.texte, 0)) assert.ok(espaces(phrase).includes(espaces(c.texte).replace("□", CORE.SENS_DE_CASE[c.reponse])), `${cle} ${c.texte} : ${phrase}`);
        else if (CORE.caseTrigo(c.texte, 0)) assert.ok(espaces(phrase).includes(espaces(c.texte).replace("□", CORE.trigoLu(c.reponse))), `${cle} ${c.texte} : ${phrase}`); // (lot « la première », C : la case de la rangée, « sin(60°) = √3/2 »)
        else if (/\^□/.test(c.texte)) assert.ok(espaces(phrase).includes(String(c.reponse).replace("-", "⁻").replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d])), `${cle} ${c.texte} : ${phrase}`);
        else assert.ok(espaces(phrase).includes(c.ecrite || espaces(CORE.formaterNombre(c.reponse))), `${cle} ${c.texte} : ${phrase}`);
        assert.match(phrase, /\.$/, `${cle} : une phrase finie`);
        // Aucun mot genré, rien d'un autre calcul.
        assert.doesNotMatch(espaces(phrase), /\b(il|elle|lui|celui|celle|venu|venue)\b(?! (manque|reste|faut|y a))/, `${cle} : ${phrase}`);
      });
    });
  });
  // Les 65 compétences de l'audit (nonens) : 103 écritures.
  assert.ok(ecritures >= 100, `${ecritures} écritures`);
});

test("les phrases de la planche validée, mot pour mot", () => {
  const trouver = (cle, texte) => vivier(cle).find(c => espaces(c.texte) === texte);
  assert.equal(espaces(CORE.methodeExemple(trouver("M1-1", "double de □ = 12"), "M1-1")),
    "12, c’est 10 et 2. Je coupe chaque morceau en deux : 5 et 1. 5 + 1 = 6 : le double de 6, c’est 12.");
  // (Lot K1b : au CE1, les dénominateurs 2, 3, 4, 5, 6, 8 et 10 — plus de douzièmes ; la même phrase en dixièmes.)
  // (Lot CE1 « deux cases » : « □/□ » — la phrase finit par la fraction à écrire.)
  assert.equal(espaces(CORE.methodeExemple(trouver("F8-1", "7/10 − 5/10 = □/□"), "F8-1")),
    "Je soustrais des dixièmes : 7 dixièmes − 5 dixièmes = 2 dixièmes, donc 7/10 − 5/10 = 2/10.");
  const egalite = vivier("C3-1").find(c => c.forme === "retire" && /^\d \d{2}6 − □ = \d \d{2}2?6$/.test(espaces(c.texte)) && c.reponse === 10);
  assert.match(espaces(CORE.methodeExemple(egalite, "C3-1")), /^De .+, seul le chiffre des dizaines change : \d dizaines − \d dizaines? = 1 dizaine\. On a soustrait 10\.$/);
  // Compter en dizaines, en centaines (choix 3 de Gwenaël, tri C4-0).
  const dizaines = vivier("A3-1").find(c => c.forme === "difference" && espaces(c.texte) === "92 − 40 = □");
  // (Lot K1b : avant, 92 − 40 ne sortait pas du vivier d'A3-1 — cette ligne ne tournait jamais,
  // et gardait la phrase d'avant le lot C4a. Au CP, A3-1 le tire : la phrase est celle que le
  // moteur dit depuis le lot C4a, « Dans 77, le chiffre des dizaines est 7… », inchangée ici.)
  assert.ok(dizaines, "92 − 40 est un calcul d'A3-1, au CP");
  assert.equal(espaces(CORE.methodeExemple(dizaines, "A3-1")), "Dans 92, le chiffre des dizaines est 9. 9 − 4 = 5 : 92 − 40 = 52.");
  // F11-2 : la fraction, c'est une division.
  assert.equal(espaces(CORE.methodeExemple(trouver("F11-2", "6/3 = □"), "F11-2")), "La fraction, c’est une division : 6/3 = 6 ÷ 3 = 2.");
});

test("le calcul de l'exemple : la même écriture, un cran plus facile que « À toi », jamais le même", () => {
  let essais = 0, plusFacile = 0, memeMotif = 0;
  CORE.ORDRE.forEach(cle => {
    for (let g = 1; g <= 6; g += 1) {
      const s = CORE.genererSerie(cle, {graine: g * 7919, total: 25});
      const vus = new Set();
      s.forEach((c, i) => {
        if (!CORE.methodeExemple(c, cle) || vus.has(c.forme)) return;
        vus.add(c.forme);
        const exclure = s.slice(0, i + 1).map(x => x.texte);
        const ex = CORE.exempleAvant(c, {candidats: [...(s.reserve || []), ...s.slice(i + 1)], exclure, graine: CORE.graineDe(c.cle)});
        assert.ok(ex, `${cle} ${c.texte} : un exemple`);
        assert.equal(ex.forme, c.forme, `${cle} : la même écriture`);
        assert.notEqual(ex.texte, c.texte, `${cle} : jamais le même`);
        if (c.lettre && cle !== "L5-1" /* (une lettre par calcul) */) assert.ok(ex.texte.includes(c.lettre), `${cle} : ${ex.texte}, la même lettre que ${c.texte}`);
        assert.ok(!exclure.includes(ex.texte), `${cle} : jamais un calcul déjà joué`);
        assert.ok(CORE.methodeExemple(ex, cle), `${cle} ${ex.texte} : sa phrase`);
        essais += 1;
        // Un cran plus facile dès qu'il en existe un (la réserve, la suite,
        // le tirage de secours) ; sinon le plus facile qui n'est pas lui (le
        // premier calcul d'une écriture est souvent son plus facile : lot C1).
        // Les mêmes signes aux mêmes places dès qu'un calcul les a (« 3/4 +
        // □/4 = 1 » n'a pas pour exemple « 3/4 − □/4 = 1/2 ») ; parmi eux,
        // un plus facile dès qu'il en existe un.
        const tirage = CORE.niveauDe(cle).niveau.composer(CORE.mulberry32(CORE.graineDe(c.cle) >>> 0), 120, []);
        const squelette = x => espaces(x.texte).replace(/[𝑎𝑦𝑛]/gu, "𝑥").replace(/\d(?:[\d, ]*\d)?/g, "n"); // (lot « les étoiles qui manquent » : la lettre change, l'écriture non)
        const offerts = [...(s.reserve || []), ...s.slice(i + 1), ...tirage].filter(x => x.forme === c.forme && x.texte !== c.texte && !exclure.includes(x.texte) && CORE.methodeExemple(x, cle));
        const pareils = offerts.filter(x => squelette(x) === squelette(c));
        if (pareils.length) assert.equal(squelette(ex), squelette(c), `${cle} : ${ex.texte} pour ${c.texte}`);
        const existe = (pareils.length ? pareils : offerts).some(x => CORE.difficulte(x) < CORE.difficulte(c));
        if (existe) assert.ok(CORE.difficulte(ex) < CORE.difficulte(c), `${cle} : ${ex.texte} avant ${c.texte}`);
        if (CORE.difficulte(ex) < CORE.difficulte(c)) plusFacile += 1;
        if (ex.texte.replace(/[1-9]/g, "x") === c.texte.replace(/[1-9]/g, "x")) memeMotif += 1;
        // Toujours le même pour le même calcul (la graine).
        assert.equal(CORE.exempleAvant(c, {candidats: [...(s.reserve || []), ...s.slice(i + 1)], exclure, graine: CORE.graineDe(c.cle)}).texte, ex.texte);
      });
    }
  });
  // Jamais lui-même, même offert parmi les candidats et rien d'exclu (le
  // plus facile de son écriture : l'exemple est un autre calcul).
  ["M1-1", "A3-1", "F8-1", "C3-1", "D8-5", "C4-1"].forEach(cle => {
    const v = vivier(cle, 4);
    const formes = [...new Set(v.filter(c => CORE.demandeExemple(c, cle)).map(c => c.forme))];
    formes.forEach(forme => {
      const memes = v.filter(c => c.forme === forme).sort((x, y) => CORE.difficulte(x) - CORE.difficulte(y));
      [memes[0], memes[memes.length - 1]].forEach(c => {
        const ex = CORE.exempleAvant(c, {candidats: [c, Object.assign({}, c), ...memes], exclure: [], graine: 3});
        assert.ok(ex && ex.texte !== c.texte, `${cle} ${c.texte} : jamais lui-même`);
      });
    });
  });
  // Plus facile dès qu'il y en a un ; le même dessin le plus souvent.
  assert.ok(plusFacile > 0, `plus facile : ${plusFacile} sur ${essais}`);
  assert.ok(memeMotif / essais > 0.25, `le même dessin : ${memeMotif} sur ${essais}`);
});

test("Mes calculs du jour : le moteur sait encore quel retour est le premier d'une étoile gagnée sans leçon, mais n'annonce plus d'exemple (lot P1)", () => {
  // Lot K1 « la carte chez l'élève » : une étoile gagnée par « Je tente »
  // n'a pas eu sa leçon : son premier retour montrait l'exemple. Le moteur le
  // sait par `a` (1 : leçon faite, ou déjà revenue une fois).
  // Lot P1 (choix de Gwenaël du 26/11) : plus d'exemple au premier retour —
  // l'élève se souvient, il ne recopie pas. Le paquet du jour dit
  // `premierRetour: false` ; la page ne lit plus premierRetourSansLecon.
  // Une étoile gagnée du premier coup revient au bout de 7 jours ; « Tente
  // toute la ceinture » n'existe plus.
  const aujourdhui = "2026-11-23";
  const avant = n => P.ajouterJours(aujourdhui, -n);
  const carte = CORE.carte();
  const retour = (p, juste, jour) => P.appliquerRetour(p, {module: "A1", niveau: 1, juste, ms: 3000, type: "P", cause: 0}, {aujourdhui: jour}).parcours;
  const six = Array.from({length: 6}, () => ({juste: true, ms: 1500}));
  // « Je tente » : gagnée du premier coup il y a 7 jours, elle revient aujourd'hui.
  let p = P.appliquerTentative(P.creerParcours(), {module: "A1", niveau: 1, reponses: six}, {aujourdhui: avant(7), carte}).parcours;
  assert.equal(P.premierRetourSansLecon(p, "A1", 1), true);
  assert.equal(P.tirerCalculsDuJour(p, carte, {aujourdhui})[0].premierRetour, false, "le paquet du jour n'annonce plus d'exemple");
  // Revenue une fois (juste, ou les deux calculs faux) : ce n'est plus son premier retour.
  assert.equal(P.premierRetourSansLecon(retour(p, true, aujourdhui), "A1", 1), false);
  // Un premier calcul faux : son 2e calcul attend, c'est toujours son premier retour.
  assert.equal(P.premierRetourSansLecon(retour(p, false, aujourdhui), "A1", 1), true);
  assert.equal(P.premierRetourSansLecon(retour(retour(p, false, aujourdhui), false, aujourdhui), "A1", 1), false, "les deux calculs faux : elle est revenue");
  // J'apprends : sa leçon est faite — jamais.
  // (Lot « parcours d'une étoile » : J'apprends ne gagne plus — la leçon,
  // puis « Je tente ».)
  let q = P.noterLeconCommencee(P.creerParcours(), {module: "A1", niveau: 1}, {aujourdhui: avant(4)});
  q = P.appliquerTentative(q, {module: "A1", niveau: 1, reponses: six}, {aujourdhui: avant(4), carte}).parcours;
  assert.equal(P.premierRetourSansLecon(q, "A1", 1), false);
  q = retour(q, true, avant(3));
  assert.deepEqual([q.modules.A1.b[0], P.premierRetourSansLecon(q, "A1", 1)], [3, false]);
  // Rien de gagné, une progression vide ou abîmée : non.
  assert.equal(P.premierRetourSansLecon(P.creerParcours(), "A1", 1), false);
  assert.equal(P.premierRetourSansLecon(null, "A1", 1), false);
  assert.equal(P.premierRetourSansLecon(p, "ZZ", 1), false);
});

test("la page : l'exemple résolu passe avant « À toi », ne compte pas, jamais au test ; « À toi » garde sa taille", () => {
  const debut = PAGE.indexOf("function poserExemple(serie)");
  const fin = PAGE.indexOf("function renderExemple(serie, question)");
  const pose = PAGE.slice(debut, fin);
  assert.ok(debut > 0 && fin > debut);
  // À l'entraînement (J'apprends, Je m'entraîne, Je m'entraîne encore) et
  // dans Mes calculs du jour seulement : jamais au test, jamais au test de palier.
  assert.match(pose, /if \(!jour && !estEntrainement\(serie\)\) return false;/);
  assert.match(PAGE, /const estEntrainement = serie => serie\.genre === "entraine" \|\| serie\.genre === "rattrape" \|\| \(serie\.genre === "apprends" && !serie\.temps\);/);
  // Une fois par écriture et par série, jamais deux de suite, jamais le
  // 2e calcul d'un faux de Mes calculs du jour.
  assert.match(pose, /serie\.exemplesVus\.includes\(ecriture\)/);
  assert.match(pose, /if \(precedente && precedente\.exemple\) return false;/);
  assert.match(pose, /question\.deuxieme/);
  // (Lot P1 : jamais dans Mes calculs du jour — l'exemple ne vient qu'après
  // un faux, avec la correction.)
  assert.match(pose, /if \(jour\) return false;/);
  assert.ok(!pose.includes("premierRetourSansLecon"));
  // L'exemple ne note rien : « À toi » passe à la suite sans réponse.
  const avancer = PAGE.slice(PAGE.indexOf("      function avancerSerie() {"), PAGE.indexOf("      function allongerSerie(serie) {"));
  assert.match(avancer, /serie\.questions\[serie\.index\]\.exemple\) \{\s+serie\.index \+= 1;\s+renderQuestion\(\);\s+return;/);
  const rendu = PAGE.slice(fin, PAGE.indexOf("// Lot 3b : le texte de la sorte nouvelle"));
  assert.doesNotMatch(rendu, /reponses\.push|noterRetour|appliquerRetour/);
  assert.match(rendu, /"Un exemple"/);
  assert.match(rendu, /"À toi\\u00a0→"/);
  assert.match(rendu, /dc-methode/);
  // La feuille : le pavé et « Je ne sais pas » gardent leur place.
  const css = lire("../outils/calcul_mental/defi_calcul.css");
  assert.match(css, /\.question\.dc-exemple \.keypad, \.question\.dc-exemple #skip, \.question\.dc-exemple #touches, \.question\.dc-exemple #touches-sens \{ visibility: hidden; \}/); // (lot « la seconde » : les touches du sens aussi)
  assert.match(css, /\.dc-bulle\.dc-methode \{ color: var\(--ink\); background: #eef5fb; font-weight: 750;/);
  // « À toi » : l'échelle de son exemple.
  assert.match(PAGE, /const exemple = echelleDeLExemple\(\);/);
  // Le dessin et le bouton ne bougent pas : « À toi » garde la place de la
  // phrase et l'échelle de l'exemple au pixel près ; le pavé ne laisse sa
  // place que si c'est la phrase qui déborde, et le bouton reste en bas.
  assert.match(rendu, /if \(deborde\(\) > sansPhrase \+ 1\) carte\.classList\.add\("sans-pave"\);/);
  assert.match(rendu, /question\.echelle\.bulle = parseFloat\(getComputedStyle\(bulle\.parentElement\)\.height\)/);
  assert.match(PAGE, /zoneBulle\.style\.minHeight = `\$\{exemple\.echelle\.bulle\}px`;/);
  assert.match(PAGE, /if \(exemple !== null && \(exemple < z \|\| memeCadre\)\) \{/);
  assert.match(css, /\.question\.dc-exemple\.sans-pave > \.actions \{ margin-top: auto; margin-bottom: 0; \}/);
  // Correctif : à la plus petite échelle, le dessin rapetisse (56 px au
  // moins), jamais le calcul ni le pavé ; « À toi » garde la hauteur du
  // cadre de son exemple, et la place du dessin quand il n'en a pas.
  assert.match(PAGE, /const plancher = Math\.min\(1, ECHELLE\.imageTelephone \/ haut\);/);
  assert.match(PAGE, /for \(let k = 0\.98; k >= plancher - 1e-9 && deborde\(\); k -= 0\.02\) \{/);
  assert.match(PAGE, /\$\("question-card"\)\.classList\.add\("a-toi-garde"\);/);
  assert.match(PAGE, /if \(garde\) \$\("question-card"\)\.classList\.add\("aide-image"\);/);
  assert.match(PAGE, /grandirDessin\(\);\n        alignerPaveAToi\(\);/);
  // L'annonce : « Nouveau : … » sur l'exemple, « À toi : … » ensuite.
  assert.match(pose, /question\.annonceAToi = String\(annonce\)\.replace\(\/\^Nouveau\/, "À toi"\);/);
  // Les adresses de cache, les copies pour la page prof, le manifeste.
  assert.match(PAGE, /defi_calcul_core\.js\?v=20261230-1/);
  assert.match(PAGE, /defi_calcul_mon_parcours\.js\?v=20261230-1/);
  assert.match(PAGE, /defi_calcul\.css\?v=20261230-1/);
  assert.equal(lire("../outils/calcul_mental/defi_calcul_core.js"), lire("../_serveur/public/prof/defi_calcul_core.js"));
  assert.equal(lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"), lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"));
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-C3-exemples$|^lot anzan-bareme-lot-1$|^lot anzan-marches-flash$|^lot defi-calcul-lot-prof-serveur$|^lot defi-calcul-lot-C4a$|^lot defi-calcul-lot-C4b$|^lot defi-calcul-lot-C4c$|^lot defi-calcul-lot-C4d$|^lot defi-calcul-lot-K1-la-carte$|^lot defi-calcul-lot-K1b$|^lot defi-calcul-lot-P1$|^lot defi-calcul-lot-6e-complete$|^lot defi-calcul-lot-fractions-6e$|^lot defi-calcul-lot-K2-professeur$|^lot defi-calcul-lot-correctif-28-11$|^lot defi-calcul-lot-aides-rouges$|^lot defi-calcul-lot-deux-appareils$|^lot defi-calcul-lot-V1-tirage$|^lot defi-calcul-lot-V2-etoiles-coupees$|^lot defi-calcul-lot-V3-calculs-rates$|^lot defi-calcul-lot-V2b-melange$|^lot defi-calcul-lot-V2c-retours$|^lot defi-calcul-lot-decomposition$|^lot defi-calcul-lot-5e-A$|^lot defi-calcul-lot-5e-A2$|^lot defi-calcul-lot-5e-B1$|^lot defi-calcul-lot-5e-B2$|^lot defi-calcul-lot-5e-C1$|^lot defi-calcul-lot-5e-C2a$|^lot defi-calcul-lot-retours-03-12$|^lot defi-calcul-lot-5e-C2b$|^lot defi-calcul-lot-5e-D$|^lot defi-calcul-lot-CE1-6e$|^lot defi-calcul-lot-jour-valide$|^lot defi-calcul-lot-4e-A1$|^lot defi-calcul-lot-4e-A1-correctif$|^lot defi-calcul-lot-variete-tirages$|^lot defi-calcul-lot-4e-A2$|^lot defi-calcul-lot-4e-B1$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|parcours-etoile|correctif-impasse-perles|4e-B2|ouvrir-4e|reparations-audit|completer-cycle4|retours|plages-de-tete|japprends-tables|cp-jusqua-20|3e-A|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-lot-5-serveur$|^lot defi-conversions-ma-classe-lot-a$/m);
});

test("les leçons : un exemple moyen, J'écris au moins aussi dur ; « Fraction et quotient » dit la division", () => {
  // Les leçons changées (l'exemple était dans le tiers du haut, ou J'écris
  // retombait sous lui) : l'exemple est un calcul moyen.
  // (Lot K1b : au CP, « Doubles jusqu'à 10 et des dizaines » montre double de 7 — un calcul moyen
  // du niveau ; double de 12 reste l'exemple de « Doubles de 11 à 20 », M1-7, au CE2.)
  assert.equal(espaces(lecon("M1-7").montre.texte), "double de 12 = □");
  const changees = {"M1-1": "double de 7 = □", "M1-3": "double de 38 = □", "M8-2": "28 × 7 = □", "F6-1": "1/2 = □/8", "C4-2": "6 + (2 × □) = 19"};
  Object.entries(changees).forEach(([cle, texte]) => {
    const m = lecon(cle).montre;
    assert.equal(espaces(m.texte), texte, cle);
    const r = CORE.rangDansEcriture(m, cle);
    assert.ok(r >= 0.3 && r < 2 / 3, `${cle} : ${texte} au rang ${r}`);
  });
  // Partout, dans la même écriture : J'écris jamais plus facile que
  // l'exemple (25 tirages par niveau ; d'une écriture à l'autre, c'est la
  // mesure du lot C1 qui compare).
  CORE.ORDRE.filter(cle => CORE.niveauDe(cle).niveau.apprends).forEach(cle => {
    const m = lecon(cle).montre;
    for (let g = 1; g <= 25; g += 1) {
      const e = CORE.ecrisTire(cle, {graine: g * 31337});
      if (!e || e.calcul.forme !== m.forme) continue;
      // (Lot « la seconde » : « Identités : les coefficients » montre un carré,
      // (3𝑥 − 2)², et J'écris un produit, (4𝑥 − 3)(4𝑥 + 3) — deux modèles d'une
      // même écriture, choisis par la conception ; leur rang ne se compare pas.)
      if (cle === "L3-1") continue;
      assert.ok(CORE.difficulte(e.calcul) >= CORE.difficulte(m), `${cle} : J'écris ${e.calcul.texte} sous l'exemple ${m.texte}`);
    }
  });
  // À retenir reprend le calcul de « On te montre ».
  assert.match(espaces(CORE.niveauDe("M1-1").niveau.apprends.bilan), /double de 7 = 7 \+ 7 = 14\.$/);
  assert.match(espaces(CORE.niveauDe("M1-7").niveau.apprends.bilan), /double de 12 = 12 \+ 12 = 24\.$/);
  assert.match(espaces(CORE.niveauDe("M1-3").niveau.apprends.bilan), /double de 38 = 2 × 30 \+ 2 × 8 = 76\.$/);
  assert.match(espaces(CORE.niveauDe("M8-2").niveau.apprends.bilan), /28 × 7 = 20 × 7 \+ 8 × 7 = 140 \+ 56 = 196\.$/);
  assert.match(espaces(CORE.niveauDe("F6-1").niveau.apprends.bilan), /1\/2 = 4\/8/);
  assert.match(espaces(CORE.niveauDe("C4-2").niveau.apprends.bilan), /19 − 6 = 13\. 13 ÷ 2 = 6,5\. 6 \+ \(2 × 6,5\) = 19\.$/);
  // C4-2 : un calcul de leçon se range avec ceux du niveau 2 (avant, avec
  // ceux du niveau 1 : il passait pour le plus dur).
  const c42 = lecon("C4-2").montre;
  assert.equal(CORE.difficulte(c42), CORE.difficulte(Object.assign({}, c42, {niveau: 2})));
  const c41 = lecon("C4-1").montre;
  assert.equal(CORE.difficulte(c41), CORE.difficulte(Object.assign({}, c41, {niveau: 1})));
  // « Fraction et quotient » : la fraction, c'est une division.
  const autre = CORE.niveauDe("F11-2").niveau.apprends.autre;
  assert.deepEqual([espaces(autre.phrase), autre.calcul], ["La fraction, c’est une division :", "6/3 = 6 ÷ 3 = 2"]);
});

test("« Moitié d’un décimal : centièmes » : le piège 8,10 dans les 9 premiers calculs, sur 100 graines (constat G4)", () => {
  const D8 = CORE.moduleDe("D8");
  const exclure = CORE.niveauDe("D8-5").niveau.apprends.textes;
  for (let graine = 1; graine <= 100; graine += 1) {
    [null, 2, 0].forEach(aides => {
      const s = CORE.genererSerie("D8-5", {graine, genre: "entraine", total: 25, exclure, aides});
      const i = s.findIndex(c => D8.dansLaFenetre(c));
      assert.ok(i >= 0 && i < 9, `graine ${graine}, aides ${aides} : ${s.slice(0, 9).map(c => c.texte).join(" | ")}`);
      // Rien ne redescend dans son écriture parmi les 9 premiers.
      const plusDur = new Map();
      s.slice(0, s.fenetre).forEach(c => {
        assert.ok(CORE.difficulte(c) >= (plusDur.get(c.forme) ?? -Infinity), `graine ${graine} : ${c.texte} redescend`);
        plusDur.set(c.forme, CORE.difficulte(c));
      });
    });
  }
  // Ailleurs, rien ne change : aucune autre fiche ne le demande.
  CORE.MODULES.filter(m => m.id !== "D8").forEach(m => assert.equal(m.dansLaFenetre, undefined, m.id));
});

test("le dessin révélé de chaque exemple se dessine : aucune case de largeur négative (« 41 − 34 = □ ÷ 9 »)", () => {
  const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
  CORE.ORDRE.forEach(cle => vivier(cle, 3).filter(c => CORE.demandeExemple(c, cle)).forEach(c => {
    const image = CORE.imageDe(c);
    if (!image) return;
    assert.doesNotMatch(AIDES.dessinerImage(image), /(width|height)="-/, `${cle} ${c.texte}`);
  }));
  const neuf = vivier("C3-1").find(c => c.forme === "difference-quotient" && c.donnees.k === 9);
  assert.ok(neuf);
  assert.doesNotMatch(AIDES.dessinerImage(CORE.imageDe(neuf)), /width="-/);
  assert.match(lire("../outils/calcul_mental/defi_calcul_modules.html"), /defi_calcul_aides\.js\?v=20261230-1/);
});
