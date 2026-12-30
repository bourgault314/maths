// Défi calcul — lot V2c « retours et J'apprends » (01/12/2026 ; décidé le
// 30/11, règles de construction 21, 22 et 23 ; le point 5 tranché par
// Gwenaël le 01/12 : « interdire l'envers »). Ce que le test garde :
//  - Mes calculs du jour : le premier calcul d'un retour ne se devine plus
//    par la date (l'élève, par une empreinte de son code, jamais le code ;
//    un visiteur sans code : un nombre tiré à chaque visite) ; chaque
//    sorte + écriture, et chaque fait (le cas, le nombre qui tourne), passe
//    à son tour d'un retour au suivant ; deux appareils du même élève posent
//    le même calcul le même jour ;
//  - le 2e calcul après un faux n'a jamais la même réponse que le premier ;
//  - J'apprends commence par un calcul tiré parmi les plus faciles ;
//  - les exemples de la leçon ne reviennent pas au « Je tente » d'une
//    procédure ; jamais le même calcul à l'envers dans un même « Je tente »
//    de procédure (« 30 + □ = 100 » puis « 100 − 70 = □ ») ;
//  - aucune donnée d'élève ne change.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {part, entier} = require("./morceaux.cjs").morceaux(6); // (un fichier long : en CI, il se partage entre 6 lancements)
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const PAGE = lire("../outils/calcul_mental/defi_calcul_modules.html");
const CARTE = CORE.carte();
const graine = g => Math.imul(g, 2654435761) >>> 0;
const jourDe = n => new Date(Date.parse("2026-12-01T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const paire = c => `${CORE.sorteDe(c)}|${c.forme}`;
const fait = (cle, c) => { const f = CORE.faitDeTentative(cle, c); return f ? f[0] : null; };
const PAR_COEUR = CARTE.ordre.filter(cle => CORE.cibleTentative(cle).faits);
// (Lot 4e-B1 : « 3 125 », la réponse écrite avec une espace insécable, est un seul nombre.)
const NOMBRE = /\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;
const nombres = t => (String(t).match(NOMBRE) || []).map(x => Number(x.replace(/[\s\u00a0\u202f]/g, "").replace(",", ".")));
const sac = c => [...nombres(c.texte), ...nombres(CORE.reponseEcrite(c))].sort((a, b) => a - b).join("|");
const egales = (a, b) => (typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 1e-9 : JSON.stringify(a) === JSON.stringify(b));
const corps = nom => {
  const debut = PAGE.indexOf(`function ${nom}(`);
  assert.ok(debut >= 0, nom);
  let i = PAGE.indexOf("{", debut);
  let n = 0;
  for (let j = i; j < PAGE.length; j += 1) {
    if (PAGE[j] === "{") n += 1;
    if (PAGE[j] === "}") { n -= 1; if (!n) return PAGE.slice(debut, j + 1); }
  }
  return PAGE.slice(debut);
};

// ============================================================ 1. les retours

test("retours : l'empreinte d'un élève est un hachage de son code — jamais le code, jamais la même pour deux codes", () => {
  const a = CORE.empreinteDeRetours("7K3M9P");
  assert.equal(a, CORE.empreinteDeRetours("7K3M9P"), "la même sur deux appareils");
  assert.ok(Number.isInteger(a) && a >= 0 && a < 2 ** 32, "un nombre de 32 bits");
  assert.notEqual(a, CORE.empreinteDeRetours("7K3M9Q"));
  assert.notEqual(a, CORE.graineDe("7K3M9P"), "pas la graine du code tout court");
  // La page : l'empreinte du code, ou un nombre tiré à chaque visite.
  assert.match(corps("empreinteDesRetours"), /return codeSuivi \? CORE\.empreinteDeRetours\(codeSuivi\) : EMPREINTE_VISITE;/);
  // (Correctif 5e-A, relecture de Codex : le nombre tiré est gardé sur l'appareil — un retour repris retrouve son premier calcul.)
  assert.match(PAGE, /const tiree = \(\(Date\.now\(\) \^ Math\.floor\(Math\.random\(\) \* 4294967296\)\) >>> 0\) \|\| 1;/);
  assert.match(PAGE, /const CLE_EMPREINTE_VISITE = "mathsgo-defi-calcul-visite";/);
  assert.match(PAGE, /if \(MODE_PROF\) return tiree;/, "le mode professeur n'écrit rien sur l'appareil");
  const jour = corps("lancerCalculsDuJour");
  assert.match(jour, /const empreinte = empreinteDesRetours\(\);\s*const graine = CORE\.graineDe\(`\$\{aujourdhui\}:\$\{empreinte\}`\);/, "l'ordre du paquet : le jour et l'empreinte");
  assert.match(jour, /CORE\.calculDeRetour\(cleDe\(tire\.module, tire\.niveau\),\s*\{jour, empreinte, compteur, sorte: tire\.sorte \|\| 0, sauf: problemesPoses, deja: vuesAvant\(cleDe\(tire\.module, tire\.niveau\), jour\)\}\)/);
  assert.match(jour, /const compteur = compteurDEtoile\(tire\.module, tire\.niveau\);/);
  assert.match(corps("compteurDEtoile"), /ligne\.g\[niveau - 1\]/, "le compteur de l'étoile, celui de la progression (rien de neuf n'est gardé)");
});

test("retours : la date ne donne plus le calcul — 169 étoiles, 5 jours, 40 élèves au même compteur (avant : 85 étoiles, et les 34 faits par cœur)", () => {
  let sortesDevinees = 0;
  let faitsDevines = 0;
  part(CARTE.ordre).forEach(cle => {
    let memesPaires = 0;
    let memesFaits = 0;
    for (let d = 0; d < 5; d += 1) {
      const tires = Array.from({length: 40}, (_, i) => CORE.calculDeRetour(cle, {jour: jourDe(d), empreinte: CORE.empreinteDeRetours(`Eleve-${i}`), compteur: 12}));
      if (new Set(tires.map(paire)).size === 1) memesPaires += 1;
      if (PAR_COEUR.includes(cle) && new Set(tires.map(c => fait(cle, c))).size === 1) memesFaits += 1;
    }
    // (Une étoile dont une écriture est rare — « 2 × 75 » ne vient que pour
    // deux doubles sur huit — pose presque toujours l'autre : ce n'est pas la
    // date qui la donne.)
    const vues = new Map();
    for (let g = 1; g <= 8; g += 1) CORE.genererSerie(cle, {graine: g * 7919, total: 60, ordonne: false}).forEach(c => vues.set(paire(c), (vues.get(paire(c)) || 0) + 1));
    const total = [...vues.values()].reduce((a, b) => a + b, 0);
    const vraies = [...vues.values()].filter(v => v >= 0.15 * total).length;
    if (memesPaires === 5 && vraies > 1) sortesDevinees += 1;
    if (memesFaits === 5) faitsDevines += 1;
  });
  assert.equal(sortesDevinees, 0, "aucune étoile dont la sorte et l'écriture sont les mêmes pour toute la classe");
  assert.equal(faitsDevines, 0, "aucun fait par cœur le même pour toute la classe");
});

test("retours : deux appareils du même élève, le même jour et le même compteur, posent le même calcul", () => {
  entier(5, CARTE.ordre).forEach(cle => {
    const e = CORE.empreinteDeRetours("7K3M9P");
    const a = CORE.calculDeRetour(cle, {jour: "2026-12-03", empreinte: e, compteur: 7});
    const b = CORE.calculDeRetour(cle, {jour: "2026-12-03", empreinte: e, compteur: 7});
    assert.equal(a.texte, b.texte, cle);
    // La sorte gardée (ratée la fois d'avant) d'abord.
    // (Lot « les retours », relecture Codex : pour une étoile par cœur, la
    // sorte gardée est le fait — CORE.numeroDeRetour.)
    const k = CORE.numeroDeRetour(a);
    if (k) assert.equal(CORE.numeroDeRetour(CORE.calculDeRetour(cle, {jour: "2026-12-04", empreinte: e, compteur: 9, sorte: k})), k, `${cle} : la sorte gardée`);
  });
});

test("retours : chaque sorte + écriture, et chaque fait par cœur, passe à son tour (boîte 7 : avant, la même sorte et le même fait tous les 60 jours)", () => {
  // Trois étoiles ont une écriture si rare que le générateur la donne à
  // peine (« Doubles des centaines » : « 2 × □ » sur deux faits ; « Milliers
  // dans les grands nombres », « 0,1 et 1/10 ») : elles sont regardées à part.
  const RARES = new Set(["M1-11", "A3-4", "D10-2"]);
  const manques = [];
  entier(3, CARTE.ordre).forEach(cle => {
    const t = CORE.tournantDeRetour(cle);
    const faits = PAR_COEUR.includes(cle) && t ? t.valeurs.map(v => v.valeur) : [];
    const posees = new Set();
    for (let g = 1; g <= 8; g += 1) CORE.genererSerie(cle, {graine: g * 7919, total: 60, ordonne: false}).forEach(c => posees.add(paire(c)));
    const n = 2 * Math.max(posees.size, faits.length, 1);
    const vuesP = new Set();
    const vuesF = new Set();
    for (let k = 0; k < n; k += 1) {
      const c = CORE.calculDeRetour(cle, {jour: jourDe(60 * k), empreinte: CORE.empreinteDeRetours("7K3M9P"), compteur: 20 + k});
      vuesP.add(paire(c));
      if (faits.length) vuesF.add(fait(cle, c));
    }
    if (!RARES.has(cle) && [...posees].some(p => !vuesP.has(p))) manques.push(`${cle} : ${vuesP.size}/${posees.size} sortes`);
    if (faits.some(f => !vuesF.has(f))) manques.push(`${cle} : ${vuesF.size}/${faits.length} faits`);
  });
  assert.deepEqual(manques, []);
});

test("retours : un tour de cartes — chaque fait une fois par paquet, dans un ordre propre à l'élève, jamais deux fois de suite à la jonction", () => {
  const cle = "M1-1";
  const n = CORE.tournantDeRetour(cle).valeurs.length;
  const ordres = new Set();
  ["7K3M9P", "AB12CD", "XY98ZT"].forEach(code => {
    const e = CORE.empreinteDeRetours(code);
    const suite = Array.from({length: 3 * n}, (_, k) => fait(cle, CORE.calculDeRetour(cle, {jour: jourDe(k), empreinte: e, compteur: k})));
    for (let p = 0; p < 3; p += 1) assert.equal(new Set(suite.slice(p * n, (p + 1) * n)).size, n, `${code}, paquet ${p + 1} : chaque fait une fois`);
    suite.forEach((f, i) => { if (i) assert.notEqual(f, suite[i - 1], `${code} : deux fois ${f} de suite`); });
    ordres.add(suite.slice(0, n).join(","));
  });
  assert.equal(ordres.size, 3, "trois élèves, trois ordres");
});

test("retours : le 2e calcul qui attendait (la page fermée entre les deux) écarte le premier — retrouvé un cran de compteur plus tôt — et celui d'avant le lot", () => {
  const jour = corps("lancerCalculsDuJour");
  assert.match(jour, /const premier = premierCalcul\(tire, tire\.premierLe \|\| aujourdhui, compteur - 1\);\s*const autreQue = \[premier, premierAvantV2c\(tire, tire\.premierLe \|\| aujourdhui\)\]\.filter\(Boolean\);/);
  // Le moteur : un faux au premier calcul fait monter le compteur d'un cran.
  const p = P.creerParcours();
  p.modules.M3 = {b: [4], e: ["2026-12-01"], g: [5007]};
  const apres = P.appliquerRetour(p, {module: "M3", niveau: 1, juste: false, deuxieme: false, sorte: 1}, {carte: CARTE, aujourdhui: "2026-12-01"}).parcours;
  assert.equal(apres.modules.M3.g[0], P.normaliserParcours(p, {aujourdhui: "2026-12-01"}).modules.M3.g[0] + 1);
});

// ============================================================ 2. le 2e calcul après un faux

test("le 2e calcul après un faux n'a jamais la même réponse que le premier (169 étoiles × 60 ; avant : 3 409 sur 67 600, dans 104 étoiles)", () => {
  let autreSorte = 0;
  entier(1, CARTE.ordre).forEach(cle => {
    for (let i = 0; i < 60; i += 1) {
      const premier = CORE.calculDeRetour(cle, {jour: jourDe(i % 9), empreinte: CORE.empreinteDeRetours(`E${i % 7}`), compteur: i});
      const second = CORE.genererUn(cle, graine(i + 1), {autreQue: premier, memeSorte: true});
      assert.notEqual(second.texte, premier.texte, `${cle} : ${premier.texte}`);
      // (« Choisir l'opération », « une somme, une différence… » : on touche un choix, le même peut revenir.)
      if (!/^(O1-3|O2-\d)$/.test(cle)) assert.ok(!egales(second.reponse, premier.reponse), `${cle} : ${premier.texte} puis ${second.texte}`);
      if (CORE.numeroDeSorte(second) !== CORE.numeroDeSorte(premier)) autreSorte += 1;
    }
  });
  // (Une autre sorte seulement quand la sienne n'a qu'une réponse : rare.)
  assert.ok(autreSorte < 169 * 60 * 0.03, `${autreSorte} fois une autre sorte`);
  // Le cas de Codex : « 21 − 17 = □ » puis « 33 − 29 = □ ».
  const ecart = CORE.genererSerie("A8-1", {graine: 3, total: 60, ordonne: false}).find(c => c.reponse === 4);
  if (ecart) for (let g = 1; g <= 40; g += 1) assert.notEqual(CORE.genererUn("A8-1", g, {autreQue: ecart, memeSorte: true}).reponse, 4);
  // Une liste : chacun est écarté.
  const [a, b] = CORE.genererSerie("M4-1", {graine: 5, total: 10, ordonne: false});
  for (let g = 1; g <= 30; g += 1) {
    const c = CORE.genererUn("M4-1", g, {autreQue: [a, b], memeSorte: true});
    assert.ok(!egales(c.reponse, a.reponse) && !egales(c.reponse, b.reponse));
  }
});

// ============================================================ 3. J'apprends

test("J'apprends : le premier calcul est tiré parmi les plus faciles (avant : 25 étoiles commençaient toujours pareil)", () => {
  // « Pourcentages usuels en fraction » : la leçon prend 50 % et 75 % ;
  // le quart ne peut venir qu'avec 25 %, qui reste en tête.
  // (Lot « J'apprends des tables » : « Table de 10 » n'a que 5 faits ; la
  // leçon prend 7 × 10 et 10 × 6, il reste un seul plus facile, 6 × 10.
  // Une autre leçon casse J'écris ou l'ordre qui monte.)
  // (Lot « la première », C : « Cosinus et sinus remarquables » n'a qu'une vingtaine de calculs ;
  // la leçon prend cos(π/3) et sin(π/4) : le plus facile qui reste, cos(π/2), ouvre toujours.)
  const FIXE = new Set(["P1-4", "M4-8", "T1-2"]);
  const fixes = [];
  entier(2, CARTE.ordre).forEach(cle => {
    const t = CORE.niveauDe(cle);
    if (!t || !t.niveau.apprends) return;
    const premiers = new Set();
    for (let g = 1; g <= 60; g += 1) {
      const s = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25, exclure: t.niveau.apprends.textes || []});
      if (!s.length) continue;
      premiers.add(s[0].texte);
      // La suite monte à partir de lui : dans les 9 premiers, aucun calcul de
      // son écriture n'est plus facile que lui.
      const r = CORE.rangDansEcriture(s[0], cle);
      // (Comme avant le lot, une seule exception : « Soustraire 9 : à 3
      // chiffres », où la fiche place « 100 − 9 » dans les 9 premiers.)
      // (Lot « la seconde complète » : « Revenir au départ » ne pose jamais une paire dans les deux sens —
      // « Hausse de 100 % » attend quand « Baisse de 50 % » est déjà passée, ou
      // passe après les autres pour que les deux sens ne se suivent pas : ses
      // calculs marqués d'une paire ne suivent pas l'ordre qui monte.)
      const paire = c => (c.donnees && typeof c.donnees.paire === "string" ? c.donnees.paire : null);
      if (cle !== "A11-3") s.slice(1, 9).filter(c => c.forme === s[0].forme && !paire(c)).forEach(c => assert.ok(CORE.rangDansEcriture(c, cle) >= r - 1e-9, `${cle} : ${s[0].texte} puis ${c.texte}, plus facile`));
    }
    if (premiers.size === 1 && !FIXE.has(cle)) fixes.push(`${cle} : ${[...premiers][0]}`);
  });
  assert.deepEqual(fixes, []);
  // La même graine rend la même série.
  const s1 = CORE.genererSerie("M1-1", {graine: 77, genre: "entraine", total: 25}).map(c => c.texte);
  const s2 = CORE.genererSerie("M1-1", {graine: 77, genre: "entraine", total: 25}).map(c => c.texte);
  assert.deepEqual(s1, s2);
});

// ============================================================ 4. le « Je tente »

test("« Je tente » d'une procédure : les exemples de la leçon n'y reviennent pas (avant : 114 étoiles, dont 2 à chaque fois)", () => {
  // « Compléments à 100 : dizaines » n'a que cinq paires de dizaines pour six
  // calculs : elle reprend des exemples (le vivier est trop petit).
  // (Lot « la seconde complète » : « Revenir au départ » a six paires pour six calculs, chacune une fois — la
  // paire de la leçon, 20 % et 25 %, revient forcément, dans un sens ou dans l'autre.)
  const PETITS = new Set(["A2-2", "P6-2"]);
  const revus = [];
  part(CARTE.ordre).forEach(cle => {
    const est = CORE.exempleDeLecon(cle);
    // (Lot « petits problèmes » : l'exemple montré est une carte déjà passée du paquet de l'élève — defi-calcul-lot-petits-problemes.)
    if (!est || PETITS.has(cle) || CORE.estProblemes(cle)) return;
    for (let g = 1; g <= 60; g += 1) {
      const vu = CORE.genererTentative(cle, {graine: graine(g)}).find(est);
      if (vu) { revus.push(`${cle} : ${vu.texte}`); break; }
    }
  });
  assert.deepEqual(revus, []);
  // Par cœur : rien n'est écarté (les faits doivent tous tomber).
  PAR_COEUR.forEach(cle => assert.equal(CORE.exempleDeLecon(cle), null, cle));
  // Ce qu'est un exemple : les textes de la leçon, et l'égalité d'À retenir
  // (ses nombres, quelle que soit l'écriture).
  const tous = new Map();
  for (let g = 1; g <= 6; g += 1) CORE.genererSerie("A2-3", {graine: g * 104729, total: 60, ordonne: false}).forEach(c => tous.set(c.texte, c));
  assert.ok([...tous.values()].some(c => CORE.exempleDeLecon("A2-3")(c) && c.texte === "37 + □ = 100"), "« 37 + 63 = 37 + 3 + 60 = 100 » écarte « 37 + □ = 100 »");
});

test("« Je tente » d'une procédure : jamais le même calcul à l'envers (choix de Gwenaël du 01/12 ; avant : 14 étoiles, « Compléter : de 30 à 100 » à chaque fois)", () => {
  // (« Compléments à 100 : dizaines » : cinq paires de dizaines pour six
  // calculs — une paire revient forcément.)
  const PETITS = new Set(["A2-2"]);
  const envers = [];
  part(CARTE.ordre).forEach(cle => {
    // (Lot « petits problèmes » : deux histoires différentes peuvent tomber sur les mêmes nombres.)
    if (PAR_COEUR.includes(cle) || PETITS.has(cle) || CORE.estProblemes(cle)) return;
    for (let g = 1; g <= 60; g += 1) {
      const t = CORE.genererTentative(cle, {graine: graine(g)});
      const vus = new Map();
      const double = t.find(c => { const k = sac(c); if (vus.has(k)) return true; vus.set(k, c); return false; });
      if (double) { envers.push(`${cle} : ${vus.get(sac(double)).texte} / ${double.texte}`); break; }
    }
  });
  assert.deepEqual(envers, []);
  // A2-2 : jamais plus d'une paire deux fois.
  for (let g = 1; g <= 60; g += 1) {
    const t = CORE.genererTentative("A2-2", {graine: graine(g)});
    assert.ok(new Set(t.map(sac)).size >= t.length - 1, t.map(c => c.texte).join(" · "));
  }
});

test("« Je tente » : tout tombe encore — chaque cas de chaque étoile dans chaque tirage", () => {
  entier(4, CARTE.ordre).forEach(cle => {
    const cible = CORE.cibleTentative(cle);
    for (let g = 1; g <= 12; g += 1) {
      const t = CORE.genererTentative(cle, {graine: graine(g)});
      const vus = new Set(t.flatMap(c => CORE.axesDuJeTente(cle, c)));
      cible.axes.forEach(a => assert.ok(vus.has(a), `${cle}, tirage ${g} : le cas « ${a} » manque`));
      if (cible.faits) cible.faits.forEach(f => assert.ok(t.some(c => fait(cle, c) === f), `${cle} : le fait ${f}`));
    }
  });
});

// ============================================================ 5. les données ne changent pas

test("aucune donnée d'élève ne change : progression 18, carte 18, la copie prof octet pour octet, l'adresse de cache montée, VERSION", () => {
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */;
  assert.equal(CORE.VERSION_CARTE, 36);
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.equal(lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"));
  assert.match(PAGE, /defi_calcul_core\.js\?v=20261230-1/);
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|V2c-retours|decomposition|5e-A|5e-A2|5e-B1|5e-B2|5e-C1|5e-C2a|retours-03-12|5e-C2b|5e-D|CE1-6e|jour-valide|4e-A1|4e-A1-correctif|variete-tirages|4e-A2|4e-B1|parcours-etoile|correctif-impasse-perles|4e-B2|ouvrir-4e|reparations-audit|completer-cycle4|retours|plages-de-tete|japprends-tables|cp-jusqua-20|3e-A|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-lot-5-serveur$|^lot defi-conversions-ma-classe-lot-a$/m);
  // (Les tirages ne gardent rien : ni la page, ni le moteur n'écrivent de champ neuf.)
  assert.ok(!/EMPREINTE_VISITE[^\n]*(localStorage|sessionStorage|storage\(\))/.test(PAGE), "l'empreinte d'un visiteur reste en mémoire");
});
