// Lot « parcours d'une étoile » de Défi calcul (05/12/2026, choix de Gwenaël
// du 05/12, planches PE-1 et PE-2 validées) :
//  1. J'apprends ne donne plus l'étoile. Après la leçon, chaque cas de
//     « Je tente » est d'abord ESSAYÉ seul (« Montre-moi » donne le dessin) ;
//     faux : le dessin, puis un pareil sans aide. Tous vus : « Tu as vu tous
//     les cas », puis « Je tente » ou « Je m'entraîne encore ». Seul « Je
//     tente » gagne ; gagnée après la leçon, elle revient le lendemain.
//  2. L'entraînement varie : « du plus facile au plus dur » par paquets ;
//     J'écris tiré parmi tous les calculs qui conviennent.
//  3. Le premier retour : 3 calculs de sortes différentes ; aucun faux, elle
//     monte ; un faux, elle revient demain ; deux, elle part.
//  + les aides des décimaux (÷ 0,5 c'est × 2 ; 800 centièmes = 800 ÷ 100 ;
//    dixièmes × dixièmes = centièmes ; un contrôle).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const PAGE = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
const J = "2026-12-05";
const DEMAIN = "2026-12-06";
const G = g => Math.imul(g, 2654435761) >>> 0;

// Une leçon puis tous les cas (deux cas, essayés justes).
const vuTout = (p, module = "A1", niveau = 1, jour = J) => {
  p = P.noterLeconCommencee(p, {module, niveau}, {aujourdhui: jour});
  const reponses = [{juste: true, outil: "image"}, {juste: true, outil: "image"},
    {juste: true, outil: "aucun", cas: 0, role: "essai"}, {juste: true, outil: "aucun", cas: 1, role: "essai"}];
  return P.appliquerSerie(p, {module, niveau, genre: "apprends", reponses, causes: {}, cas: 2}, {aujourdhui: jour, carte: CARTE});
};
const six = Array.from({length: 12}, () => ({juste: true, ms: 2000}));

test("J'apprends : tous les cas vus — pas d'étoile, la leçon est faite, l'élève est prêt pour « Je tente »", () => {
  const suivi = vuTout(P.creerParcours());
  assert.equal(suivi.verdict.vu, true);
  assert.equal(suivi.verdict.reussi, false);
  assert.ok(suivi.evenements.some(e => e.type === "vu"));
  assert.ok(!suivi.evenements.some(e => e.type === "gagnee"));
  const l = suivi.parcours.modules.A1;
  assert.equal(l.b[0], 0, "pas gagnée");
  assert.equal(l.a[0], 1, "la leçon est faite");
  assert.equal(l.ar[0] % 3, P.REPRISE.seul, "la reprise : aux cas, prêt");
  const e = P.etatEtoile(suivi.parcours, CARTE, "A1", 1, {aujourdhui: J});
  assert.equal(e.pret, true);
  assert.equal(e.enCours, false, "ce n'est plus un J'apprends en cours");
});

test("J'apprends : un cas pas encore vu — rien n'est fini ; l'essai juste et le « pareil » juste comptent, pas le dessin", () => {
  const regles = {genre: "apprends", manip: false, cas: 2};
  const s1 = P.suivreEntrainement([{juste: true, outil: "aucun", cas: 0, role: "essai"}], regles);
  assert.equal(s1.vu, false);
  const s2 = P.suivreEntrainement([{juste: true, outil: "aucun", cas: 0, role: "essai"}, {juste: true, outil: "image", cas: 1, role: "dessin"}], regles);
  assert.equal(s2.vu, false, "avec le dessin : pas encore vu");
  const s3 = P.suivreEntrainement([{juste: true, outil: "aucun", cas: 0, role: "essai"}, {juste: true, outil: "image", cas: 1, role: "dessin"},
    {juste: true, outil: "aucun", cas: 1, role: "pareil"}], regles);
  assert.equal(s3.vu, true);
  assert.equal(s3.reussi, false, "J'apprends ne se réussit plus");
});

test("J'apprends arrêté pendant les cas : il reprend aux cas (dessin, 1), il est « en cours »", () => {
  let p = P.noterLeconCommencee(P.creerParcours(), {module: "A1", niveau: 1}, {aujourdhui: J});
  const reponses = Array.from({length: 4}, (_, i) => ({juste: false, outil: "aucun", cas: 0, role: i % 2 ? "pareil" : "essai"}));
  const suivi = P.appliquerSerie(p, {module: "A1", niveau: 1, genre: "apprends", reponses, causes: {}, cas: 3, tempsFini: true}, {aujourdhui: J, carte: CARTE});
  assert.ok(suivi.evenements.some(e => e.type === "arrete"));
  const l = suivi.parcours.modules.A1;
  assert.equal(l.ar[0] % 3, P.REPRISE.dessin);
  const e = P.etatEtoile(suivi.parcours, CARTE, "A1", 1, {aujourdhui: J});
  assert.equal(e.enCours, true);
  assert.equal(e.pret, false);
});

test("relecture de Codex : arrêté pendant la leçon, il reprend la leçon ; prêt, un arrêt dans « Je m'entraîne encore » ne change rien", () => {
  // 4b : arrêté avant les cas (J'écris pas fait) — la reprise est la leçon (0), un arrêt compté.
  const lecon = Array.from({length: 4}, () => ({juste: true, outil: "image"}));
  const dansLaLecon = P.appliquerSerie(P.creerParcours(), {module: "A1", niveau: 1, genre: "apprends", reponses: lecon, causes: {}, cas: 3, tempsFini: true}, {aujourdhui: J, carte: CARTE});
  assert.deepEqual([P.arretsDe(dansLaLecon.parcours.modules.A1, 0), P.repriseDe(dansLaLecon.parcours.modules.A1, 0)], [1, P.REPRISE.montre]);
  // 1a : Léa a vu tous les cas (prête), puis s'arrête au temps dans « Je m'entraîne encore » : elle reste prête, aucun arrêt.
  const prete = vuTout(P.creerParcours()).parcours;
  const encore = Array.from({length: 4}, (_, i) => ({juste: false, outil: "aucun", cas: 0, role: i % 2 ? "pareil" : "essai"}));
  const r = P.appliquerSerie(prete, {module: "A1", niveau: 1, genre: "apprends", reponses: encore, causes: {}, cas: 3, tempsFini: true, depart: P.REPRISE.seul}, {aujourdhui: J, carte: CARTE});
  assert.equal(r.refuse, undefined);
  assert.equal(r.parcours.modules.A1.ar[0], prete.modules.A1.ar[0], "rien d'écrit");
  const e = P.etatEtoile(r.parcours, CARTE, "A1", 1, {aujourdhui: J});
  assert.deepEqual([e.pret, e.enCours], [true, false]);
});

test("relecture de Codex : le contrôle de « Décimal × décimal » loin d'un entier encadre (1,5 × 0,2 : entre 0,2 et 0,4)", () => {
  const t = CORE.niveauDe("D12-1");
  const calculs = t.niveau.composer(CORE.mulberry32(3), 400, []).filter(c => !c.donnees.carre);
  const demi = calculs.find(c => Math.abs(c.donnees.a - Math.round(c.donnees.a)) > 0.2 && c.donnees.a >= 1);
  assert.ok(demi, "un calcul loin d'un entier");
  const controle = CORE.aideDe(demi).apres[0].texte.replace(/[\u00a0\u202f]/g, " ");
  assert.match(controle, /^Contrôle : entre \d+ × /);
  calculs.forEach(c => {
    const a = CORE.aideDe(c);
    const lignes = [...a.avant, ...a.apres].map(l => l.texte);
    assert.ok(!lignes.some(l => l.replace(/[\u00a0\u202f]/g, " ").includes(`= ${CORE.ecrireReponse(c, c.reponse)}.`)), `${c.texte} : la réponse n'est pas écrite`);
  });
});

test("« Je tente » gagné après la leçon : elle revient le lendemain ; sans leçon, du premier coup : dans une semaine", () => {
  const apres = P.appliquerTentative(vuTout(P.creerParcours()).parcours, {module: "A1", niveau: 1, reponses: six}, {aujourdhui: J, carte: CARTE});
  const gain = apres.evenements.find(e => e.type === "gagnee");
  assert.ok(gain);
  assert.equal(gain.duPremierCoup, false);
  assert.equal(apres.parcours.modules.A1.b[0], P.SEUILS.revision.entree);
  assert.equal(apres.parcours.modules.A1.e[0], DEMAIN);
  const seul = P.appliquerTentative(P.creerParcours(), {module: "A1", niveau: 1, reponses: six}, {aujourdhui: J, carte: CARTE});
  assert.equal(seul.evenements.find(e => e.type === "gagnee").duPremierCoup, true);
  assert.equal(seul.parcours.modules.A1.e[0], "2026-12-12");
});

test("après les cas vus, un « Je tente » raté d'avant ne compte plus : « Continuer » propose « Je tente »", () => {
  let p = P.appliquerTentative(P.creerParcours(), {module: "A1", niveau: 1, reponses: [{juste: false}, {juste: false}, {juste: false}]}, {aujourdhui: J, carte: CARTE}).parcours;
  assert.ok(p.modules.A1.r[0] > 0);
  p = vuTout(p).parcours;
  assert.equal(p.modules.A1.r[0], 0);
  const e = P.etatEtoile(p, CARTE, "A1", 1, {aujourdhui: J});
  assert.equal(e.rate, false);
  assert.equal(e.pret, true);
});

const gagneeHier = () => {
  let p = P.noterLeconCommencee(P.creerParcours(), {module: "A1", niveau: 1}, {aujourdhui: "2026-12-04"});
  return P.appliquerTentative(p, {module: "A1", niveau: 1, reponses: six}, {aujourdhui: "2026-12-04", carte: CARTE}).parcours;
};
const premier = (p, faux) => P.appliquerRetour(p, {module: "A1", niveau: 1, juste: faux === 0, ms: 2000, deuxieme: false, type: "P", cause: 0, sorte: 1,
  premier: {calculs: faux >= 2 ? 2 : 3, faux}}, {aujourdhui: J, carte: CARTE});

test("le premier retour (3 calculs) : aucun faux, elle monte ; un faux, elle reste et revient demain ; deux faux, elle part", () => {
  const p = gagneeHier();
  assert.equal(p.modules.A1.b[0], P.SEUILS.revision.entree);
  assert.equal(P.estPremierRetour(p.modules.A1.b[0], false), true);
  const zero = premier(p, 0);
  assert.equal(zero.mouvement.monte, true);
  assert.equal(zero.parcours.modules.A1.b[0], P.SEUILS.revision.entree + 1);
  const un = premier(p, 1);
  assert.equal(un.mouvement.monte, false);
  assert.equal(un.mouvement.perdue, false);
  assert.equal(un.parcours.modules.A1.b[0], P.SEUILS.revision.entree);
  assert.equal(un.parcours.modules.A1.e[0], DEMAIN);
  const deux = premier(p, 2);
  assert.equal(deux.mouvement.perdue, true);
  assert.equal(deux.parcours.modules.A1.b[0], 0);
  // Le journal compte les 3 calculs.
  assert.equal(P.SEUILS.retour.premierCalculs, 3);
});

test("les retours suivants ne changent pas : un calcul, un 2e après un faux ; `premier` n'y est pas lu", () => {
  const p = premier(gagneeHier(), 0).parcours;
  assert.equal(P.estPremierRetour(p.modules.A1.b[0], false), false);
  const plusTard = p.modules.A1.e[0];
  const r = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: false, ms: 2000, deuxieme: false, type: "P", cause: 0, premier: {calculs: 3, faux: 0}},
    {aujourdhui: plusTard, carte: CARTE});
  assert.equal(r.mouvement.secondAVenir, true, "un faux : le 2e calcul est attendu, comme avant");
});

test("CORE.premierRetour : 3 calculs de sortes différentes quand il y en a, les mêmes pour la même graine", () => {
  for (const cle of ["A2-1", "M2-2", "D15-1", "L2-1", "X4-1"]) {
    const a = CORE.premierRetour(cle, 12345);
    assert.equal(a.length, 3, cle);
    assert.deepEqual(a.map(c => c.texte), CORE.premierRetour(cle, 12345).map(c => c.texte));
    const sortes = new Set(a.map(c => CORE.numeroDeSorte(c) || c.forme));
    assert.ok(sortes.size >= 2, `${cle} : ${a.map(c => c.texte).join(" ; ")}`);
  }
});

// Toutes les étoiles à leçon, les étoiles de la 4e comprises (4e-B1 : X2,
// X3, X4, X7) : la leçon et les cas couvrent tout ce que « Je tente » pose,
// dans au moins 95 % des tirages ; jamais plus de cas que le moteur n'en lit.
test("les cas de J'apprends couvrent toutes les variations du « Je tente » (95 % des tirages au moins), 4e comprise", () => {
  const etoiles = CORE.ORDRE.filter(cle => { const t = CORE.niveauDe(cle); return t && t.module.construit && typeof t.niveau.composer === "function" && t.niveau.apprends && !t.niveau.defiTables; });
  assert.ok(etoiles.some(cle => /^X[2347]-/.test(cle)), "les étoiles de la 4e sont là");
  const faibles = [];
  for (const cle of etoiles) {
    const t = CORE.niveauDe(cle);
    const lecon = t.niveau.apprends;
    const cible = CORE.cibleTentative(cle);
    let ok = 0;
    const N = 20;
    for (let g = 1; g <= N; g += 1) {
      const cas = CORE.casDApprendre(cle, {graine: G(g), exclure: lecon.textes || []});
      // (24/12/2026 : « Sommes jusqu'à 7 », « jusqu'à 9 », la somme et le trou, un type à la fois.)
      const parType = ["A1-4", "A1-5"].includes(cle) ? [cas.filter(c => c.axes.includes("sorte 0")), cas.filter(c => c.axes.includes("sorte 1"))] : [cas];
      parType.forEach(liste => assert.ok(liste.length >= 2 && liste.length <= P.SEUILS.apprends.casMax, `${cle} : ${liste.length} cas`));
      assert.ok(cas.every(c => c.calculs.length >= 3));
      const vus = new Set(cas.flatMap(c => c.axes));
      let manque;
      if (/^(?:fait|somme) /.test(cas[0].axes[0])) {
        // (Par cœur : le fait de « On te montre » est vu dans la leçon.)
        [lecon.calculs && lecon.calculs.montre].filter(Boolean).forEach(c => vus.add(`fait ${CORE.faitDeTentative(cle, c)[0]}`));
        manque = (cible.faits || []).filter(fait => (fait === "petite somme" ? ![...vus].some(v => v.startsWith("somme qui fait ")) : !vus.has(`fait ${fait}`)));
      } else {
        if (lecon.calculs && lecon.calculs.montre) CORE.axesTentative(cle, lecon.calculs.montre).forEach(axe => vus.add(axe));
        manque = cible.axes.filter(axe => !vus.has(axe));
      }
      if (!manque.length) ok += 1;
    }
    if (ok / N < 0.95) faibles.push(`${cle} ${ok}/${N}`);
  }
  assert.deepEqual(faibles, []);
});

test("après un « Je tente » raté, le cas des calculs ratés passe devant", () => {
  const cas = CORE.casDApprendre("M2-2", {graine: 7});
  const dernier = cas[cas.length - 1];
  const avec = CORE.casDApprendre("M2-2", {graine: 7, rates: [dernier.calculs[0].texte]});
  assert.equal(avec[0].cle, dernier.cle);
  assert.equal(avec[0].rate, true);
});

// L'entraînement : la même suite de 8 calculs ne revient pas plus de 2 fois
// sur 40 (avant : jusqu'à 25 fois). Exception : Doubles jusqu'à 10 (dix
// doubles en tout, la leçon en prend deux) — 5 au plus ; et, depuis le lot
// CP « Jusqu'à 20 » (08/12), Doubles et presque-doubles : 12 calculs (7 + 4
// et 7 + 5 sont partis dans « Passer 10 avec 7 et 6 »), la leçon en prend
// trois — 4 au plus.
const SUITES = ["F1-4", "P1-4", "F1-1", "M1-1", "M1-2", "M1-8", "F1-3", "M10-3", "M1-7", "M13-3", "M4-9", "D8-1", "F1-2", "A1-7", "M9-2",
  "A1-6", "A1-2", "M8-1", "M5-2", "F6-1", "X2-2", "X2-1", "X4-1"];
const SUITES_EXCEPTIONS = {"M1-1": 5, "A1-7": 4};
test("l'entraînement change d'ordre : « du plus facile au plus dur » par paquets", () => {
  for (const cle of SUITES) {
    const t = CORE.niveauDe(cle);
    const compte = new Map();
    for (let g = 1; g <= 40; g += 1) {
      const s = CORE.genererSerie(cle, {graine: G(g), genre: "entraine", total: 25, exclure: t.niveau.apprends.textes || []}).slice(0, 8).map(c => c.texte).join("|");
      compte.set(s, (compte.get(s) || 0) + 1);
    }
    const plus = Math.max(...compte.values());
    assert.ok(plus <= (SUITES_EXCEPTIONS[cle] || 2), `${cle} : la même suite ${plus} fois sur 40`);
  }
});

// J'écris : tiré parmi tous les calculs qui conviennent. Exceptions : un
// seul calcul possible (Demis et quarts ; 0,1 et 1/10).
const ECRIS_UN_SEUL = new Set(["F2-1", "D10-2"]);
test("J'écris varie : plus jamais le même calcul 40 fois sur 40 quand il y en a d'autres ; P1-4 n'a plus toujours le même", () => {
  for (const cle of ["P1-4", "M1-10", "M1-5", "M1-6", "A1-7", "M1-2", "F6-1", "F2-2", "M4-9", "M1-1", "F1-2"]) {
    const compte = new Map();
    for (let g = 1; g <= 40; g += 1) {
      const e = CORE.ecrisTire(cle, {graine: G(g)});
      if (e) compte.set(e.calcul.texte, (compte.get(e.calcul.texte) || 0) + 1);
    }
    assert.ok(compte.size >= 2, `${cle} : ${[...compte.keys()].join(" ; ")}`);
    assert.ok(Math.max(...compte.values()) <= 28, `${cle}`);
  }
  for (const cle of ECRIS_UN_SEUL) assert.ok(CORE.ecrisTire(cle, {graine: 1}));
});

test("les aides des décimaux (planche PE-2) : la règle et le contrôle sont sur le dessin", () => {
  const trouver = (cle, f) => { for (let g = 1; g < 200; g += 1) { const s = CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25}); const c = [...s, ...s.reserve].find(f); if (c) return c; } return null; };
  const espaces = t => String(t).replace(/[  ]/g, " ");
  const demi = trouver("D15-1", c => c.forme === "div-demi");
  const aDemi = CORE.aideDe(demi);
  assert.equal(aDemi.outil, "avec-lignes");
  // (Planche A3, 17/12 : tous les sauts jusqu'au vrai nombre, sans numéros.)
  assert.equal(aDemi.image.fin, demi.donnees.x, "les sauts de 0 jusqu'au nombre");
  assert.equal(aDemi.image.masque, true, "sans numéros");
  assert.match(espaces(JSON.stringify(aDemi)), /÷ 0,5, c’est × 2/);
  assert.match(espaces(JSON.stringify(aDemi)), /moins que 1 : plus grand/);
  const quart = CORE.aideDe(trouver("D15-1", c => c.forme === "div-quart"));
  assert.match(espaces(JSON.stringify(quart)), /÷ 0,25, c’est × 4/);
  const dixieme = CORE.aideDe(trouver("D15-1", c => c.forme === "div-dixieme"));
  assert.equal(dixieme.image.outil, "sauts-comptes", "÷ 0,1 : les sauts aussi (planche A3)");
  assert.match(espaces(JSON.stringify(dixieme)), /÷ 0,1, c’est × 10/);
  const d112 = trouver("D11-2", c => /0,02/.test(c.texte) && /400/.test(c.texte));
  const a112 = CORE.aideDe(d112);
  const t112 = espaces(JSON.stringify(a112));
  assert.match(t112, /0,02 = 2 centièmes/);
  assert.match(t112, /800 centièmes = 800 ÷ 100 = \?/);
  assert.equal(a112.image.outil, "tableau-fleches");
  assert.equal(a112.image.p, 100);
  const d12 = CORE.aideDe(trouver("D12-1", c => c.forme === "unites"));
  assert.match(espaces(JSON.stringify(d12)), /dixièmes × dixièmes = centièmes/);
  assert.match(espaces(JSON.stringify(d12)), /Contrôle : (?:c’est presque|entre)/);
  assert.match(espaces(JSON.stringify(CORE.aideDe(trouver("D12-1", c => c.forme === "centiemes")))), /dixièmes × centièmes = millièmes/);
  // (2e relecture de Codex, point 9 : le carré de 100 reste, avec la règle,
  // l'étape « 12 centièmes = ? » et le contrôle.)
  const carre = CORE.aideDe(trouver("D12-1", c => c.donnees.carre));
  assert.equal(carre.image.outil, "carre-produit", "le carré de 100 reste");
  assert.equal(carre.image.texte, "?", "sans la réponse");
  assert.match(espaces(JSON.stringify(carre)), /dixièmes × dixièmes = centièmes/);
  assert.match(espaces(JSON.stringify(carre)), /\d+ centièmes = \?/);
  assert.match(espaces(JSON.stringify(carre)), /plus petit que chacun des deux nombres/);
  // (J'écris garde le dessin seul : « 12 centièmes » écrirait sa 1re étape.)
  const ecris = CORE.niveauDe("D12-1").niveau.apprends.ecris;
  assert.doesNotMatch(espaces(JSON.stringify(ecris.dessins || [])), /centièmes = \?/);
  // Le dessin : une seule image, la règle dans son cadre, lisible à l'écran.
  const svg = AIDES.dessinerImage(aDemi);
  assert.match(svg, /^<svg class="dc-avec-lignes" viewBox="0 0 \d+ \d+" role="img" aria-label="[^"]+">/);
  assert.match(svg, /<rect [^>]*stroke="#0755b8"/);
  assert.equal((svg.match(/<svg/g) || []).length, 1, "le dessin du dedans n'est pas une 2e image");
  assert.doesNotMatch(svg, /&amp;amp;/);
});

test("la page : « Montre-moi », « Cas k sur N », la fin « Tu as vu tous les cas », le premier retour à 3 calculs", () => {
  assert.match(PAGE, /"Montre-moi"/);
  assert.match(PAGE, /Cas \$\{question\.cas \+ 1\} sur \$\{serie\.cas\}/);
  assert.match(PAGE, /essai: "Essaie seul", dessin: "Avec le schéma", pareil: "Pareil, sans aide"/);
  assert.match(PAGE, /✓ Tu as vu tous les cas\./);
  assert.match(PAGE, /À toi de jouer !/);
  assert.match(PAGE, /CORE\.premierRetour\(/);
  assert.match(PAGE, /PARCOURS\.estPremierRetour\(/);
  assert.match(PAGE, /On te montre, puis tu essaies chaque cas\./);
  assert.doesNotMatch(PAGE, /On te montre, puis tu t’entraînes\./);
  assert.match(PAGE, /defi_calcul_core\.js\?v=20261230-1/);
  assert.match(PAGE, /defi_calcul\.css\?v=20261230-1/);
  assert.match(readFileSync(new URL("../_serveur/public/VERSION", import.meta.url), "utf8"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|parcours-etoile|correctif-impasse-perles|4e-B2|ouvrir-4e|reparations-audit|completer-cycle4|retours|plages-de-tete|japprends-tables|cp-jusqua-20|3e-A|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-lot-5-serveur$|^lot defi-conversions-ma-classe-lot-a$/m, "VERSION du lot");
  // Les copies du professeur.
  for (const f of ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"]) {
    assert.equal(readFileSync(new URL(`../_serveur/public/prof/${f}`, import.meta.url), "utf8"),
      readFileSync(new URL(`../outils/calcul_mental/${f}`, import.meta.url), "utf8"), f);
  }
});

// ------------------------------------------------ 2e relecture de Codex
const etoileDe = (p, i = 0) => ({b: p.modules.A1.b[i], ar: p.modules.A1.ar[i], r: p.modules.A1.r[i], w: p.modules.A1.w[i]});

test("2e relecture de Codex (bloquant 2) : deux appareils — « prêt » et les arrêts se réunissent chacun à part ; le « Je tente » raté repris par la leçon ne revient pas", () => {
  // Le téléphone : un « Je tente » raté. La tablette (la même copie) : puis la leçon et tous les cas.
  const rate = P.appliquerTentative(P.creerParcours(), {module: "A1", niveau: 1, reponses: [{juste: false}, {juste: false}, {juste: false}]}, {aujourdhui: J, carte: CARTE}).parcours;
  const tablette = vuTout(rate).parcours;
  assert.equal(etoileDe(tablette).r, 0);
  const f = P.fusionner(rate, tablette, {aujourdhui: J, carte: CARTE});
  const fusion = f.parcours || f;
  assert.equal(fusion.modules.A1.r[0], 0, "le raté repris par la leçon ne revient pas");
  assert.equal(P.etatEtoile(fusion, CARTE, "A1", 1, {aujourdhui: J}).pret, true);
  // Un arrêt fait ailleurs (1 arrêt, aux cas) : « prêt » reste, le compte d'arrêts monte.
  const arrete = P.appliquerSerie(P.noterLeconCommencee(P.creerParcours(), {module: "A1", niveau: 1}, {aujourdhui: J}),
    {module: "A1", niveau: 1, genre: "apprends", reponses: [{juste: true, outil: "image"}, {juste: false, outil: "aucun", cas: 0, role: "essai"}], causes: {}, cas: 2, tempsFini: true},
    {aujourdhui: J, carte: CARTE}).parcours;
  const g = P.fusionner(arrete, tablette, {aujourdhui: J, carte: CARTE});
  const deux = g.parcours || g;
  assert.equal(P.repriseDe ? P.repriseDe(deux.modules.A1, 0) : deux.modules.A1.ar[0] % 3, P.REPRISE.seul, "toujours prêt");
  assert.equal(Math.floor(deux.modules.A1.ar[0] / 3), Math.max(Math.floor(arrete.modules.A1.ar[0] / 3), Math.floor(tablette.modules.A1.ar[0] / 3)));
});

test("2e relecture de Codex (points 5 et 6) : le premier retour à 3 calculs une seule fois, sans règle de lenteur", () => {
  const p = gagneeHier();
  assert.equal(P.estPremierRetour(p.modules.A1.b[0], false, p.modules.A1.w[0]), true, "juste après le gain");
  // Trois justes, lents (6 secondes) : elle monte quand même.
  const lent = P.appliquerRetour(p, {module: "A1", niveau: 1, juste: true, ms: 6000, deuxieme: false, type: "F", cause: 0, sorte: 1, premier: {calculs: 3, faux: 0}}, {aujourdhui: J, carte: CARTE});
  assert.equal(lent.mouvement.monte, true);
  assert.equal(lent.mouvement.lent, false);
  // Un faux : elle reste en boîte d'entrée, mais le lendemain c'est un retour ordinaire.
  const un = premier(p, 1).parcours;
  assert.equal(un.modules.A1.b[0], P.SEUILS.revision.entree);
  assert.equal(P.estPremierRetour(un.modules.A1.b[0], false, un.modules.A1.w[0]), false);
  const ensuite = P.appliquerRetour(un, {module: "A1", niveau: 1, juste: true, ms: 2000, deuxieme: false, type: "P", cause: 0, premier: {calculs: 3, faux: 0}}, {aujourdhui: DEMAIN, carte: CARTE});
  assert.equal(ensuite.mouvement.monte, true, "un calcul juste suffit, comme un retour ordinaire");
  assert.match(PAGE, /PARCOURS\.estPremierRetour\(boite, false, w\)/);
});

test("2e relecture de Codex (point 7) : le cas d'un calcul raté à « Je tente » est toujours le premier cas de J'apprends", () => {
  for (const cle of ["M5-2", "A1-3", "D15-1", "M3-1", "F4-1", "X4-1"]) {
    for (let g = 1; g <= 12; g += 1) {
      const t = CORE.genererTentative(cle, {graine: G(g)});
      const r = t[g % t.length];
      const cas = CORE.casDApprendre(cle, {graine: g, rates: [r]});
      assert.ok(cas.length >= 2, cle);
      assert.equal(cas[0].rate, true, `${cle}, graine ${g} : ${r.texte}`);
    }
  }
});

test("2e relecture de Codex (point 8) : « Multiplier par 20, 30… 90 » — trois sortes au premier retour", () => {
  const a = CORE.premierRetour("M3-1", 12345);
  assert.equal(new Set(a.map(c => CORE.numeroDeSorte(c))).size, 3, a.map(c => c.texte).join(" ; "));
});

test("2e relecture de Codex (point 10) : 0,75 ÷ 0,25 — le numéro du saut qui donne la réponse n'est pas écrit", () => {
  let c = null;
  for (let g = 1; g < 400 && !c; g += 1) { const s = CORE.genererSerie("D15-1", {graine: g, genre: "entraine", total: 25}); c = [...s, ...s.reserve].find(x => x.donnees.x < 1 && x.forme !== "div-dixieme"); }
  assert.ok(c, "un dividende plus petit que 1");
  const aide = CORE.aideDe(c);
  assert.equal(aide.image.masque, true, "aucun numéro de saut (planche A3)");
  const svg = AIDES.dessinerImage(aide);
  assert.doesNotMatch(svg, new RegExp(`font-weight="800" fill="#147447">${c.donnees.q}</text>`));
});

test("2e relecture de Codex (points 3, 4 et 11) : la page garde le premier retour et les cas vus sur l'appareil ; les mots", () => {
  assert.match(PAGE, /const CLE_CAS = "mathsgo-defi-calcul-cas";/);
  assert.match(PAGE, /lireAppareil\(CLE_PREMIERS\)/);
  assert.match(PAGE, /casGardes\(cle\)/);
  assert.match(PAGE, /garderCas\(cleDe\(serie\.module, serie\.niveau\), null\)/);
  assert.match(PAGE, /Sinon, demain&nbsp;: 3&nbsp;calculs, un faux permis\./);
  const prof = readFileSync(new URL("../_serveur/public/prof/index.php", import.meta.url), "utf8");
  assert.match(prof, /avec un passage par J’apprends/);
  assert.doesNotMatch(prof, /gagnées"\)\} après J’apprends/);
});
