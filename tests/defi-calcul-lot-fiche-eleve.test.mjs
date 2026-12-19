import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";

// Défi calcul, lot « la fiche d'un élève » (vue prof, 15/12/2026).
//
// La fenêtre d'un élève, refaite autour du journal des étoiles (version 25
// du moteur) : le bilan de la PÉRIODE choisie par le professeur (cette
// semaine, 4 semaines, depuis une date, toute l'année), « Où ça bloque »
// (une liste, sa règle : « Je tente » raté 2 fois, J'apprends arrêté 3 fois,
// l'étoile partie 2 fois), « Son année » (une colonne par semaine), « Ses
// semaines » (le nom des étoiles ; ouverte, ses journées et ses erreurs),
// « Ses étoiles » par leur nom. Le temps de travail est montré (décision du
// 13/12, qui remplace « aucun temps » du 07/11).
//
// Ces tests EXÉCUTENT les fonctions pures de la page avec les VRAIS moteurs
// servis par le serveur.

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const page = readFileSync(join(racine, "_serveur/public/prof/index.php"), "utf8");
const BALISE = '<script nonce="<?= htmlspecialchars($nonce, ENT_QUOTES) ?>">';
const script = page.slice(page.indexOf(BALISE), page.indexOf("</script>", page.indexOf(BALISE)));
const exiger = createRequire(import.meta.url);
const CALCUL_CORE = exiger(join(racine, "_serveur/public/prof/defi_calcul_core.js"));
const CALCUL = exiger(join(racine, "_serveur/public/prof/defi_calcul_mon_parcours.js"));

function blocDepuis(source, position) {
  const ouvre = source.indexOf("{", position);
  let profondeur = 0;
  for (let i = ouvre; i < source.length; i += 1) {
    if (source[i] === "{") profondeur += 1;
    else if (source[i] === "}") { profondeur -= 1; if (profondeur === 0) return source.slice(position, i + 1); }
  }
  throw new Error("bloc non fermé");
}
function fonction(nom) {
  const m = new RegExp(`function ${nom}\\(`).exec(script);
  assert.ok(m, `la page doit définir ${nom}()`);
  return blocDepuis(script, m.index);
}
// Une constante d'une ligne (« const X = … ; » jusqu'à la fin de la ligne), ou de deux lignes.
function ligne(nom, lignes = 1) {
  const position = script.indexOf(`const ${nom} = `);
  assert.ok(position > 0, `la page doit définir ${nom}`);
  let fin = position;
  for (let k = 0; k < lignes; k += 1) fin = script.indexOf("\n", fin + 1);
  return script.slice(position, fin);
}

const fabrique = new Function("CALCUL_CORE", "CALCUL", `
  const calculDeLaClasse = undefined;
  let planGrilleCalcul = null, planGrilleEtage = 0;
  const grillesLues = new WeakMap();
  ${ligne("ETATS_GRILLE")}
  ${ligne("gagneeGrille")}
  ${ligne("ETOILE_VIDE")}
  ${ligne("etoilesDuPlan")}
  ${ligne("etoileDe")}
  ${ligne("FICHE_CALCUL", 2)}
  ${ligne("GAINS_GESTES")}
  ${ligne("ORDRE_GESTES_FICHE")}
  ${ligne("MOTS_GESTES_FICHE", 2)}
  ${ligne("foisFiche")}
  ${ligne("connuFiche")}
  ${ligne("PERIODES_CALCUL")}
  ${ligne("jourValideCalcul")}
  let periodeCalcul = {sorte: "4", depuis: ""};
  ${fonction("jourPlus")}
  ${fonction("lundiDuJour")}
  ${fonction("jourCourtCalcul")}
  ${fonction("planCalcul")}
  ${fonction("grilleDe")}
  ${fonction("bloqueCalcul")}
  ${fonction("pourquoiBloqueCalcul")}
  ${fonction("retenirCalcul")}
  ${fonction("semaineCalcul")}
  ${fonction("lireFicheCalcul")}
  ${fonction("periodeDeCalcul")}
  ${fonction("bilanPeriodeCalcul")}
  ${fonction("dureeFicheCalcul")}
  ${fonction("motEtoileCalcul")}
  return {etoilesDuPlan, bloqueCalcul, pourquoiBloqueCalcul, retenirCalcul, lireFicheCalcul, periodeDeCalcul, bilanPeriodeCalcul, dureeFicheCalcul, motEtoileCalcul,
    FICHE_CALCUL, regler: p => { periodeCalcul = p; }};
`);
const o = fabrique(CALCUL_CORE, CALCUL);
const PLAN = o.etoilesDuPlan();
const [E1, E2, E3, E4] = PLAN; // quatre étoiles du CP

// Un élève « lu » fait à la main : seules les étoiles nommées sont touchées.
function lu({etoiles = {}, gestes = [], rates = [], journal = []}) {
  const modules = new Map();
  PLAN.forEach(x => { if (!modules.has(x.module)) modules.set(x.module, {id: x.module, grille: [], tentes: [], arrets: [], perdues: [], tenteLe: [], echeances: [], entrees: []}); });
  PLAN.forEach(x => {
    const m = modules.get(x.module), e = etoiles[x.cle] || {};
    const i = x.niveau - 1;
    m.grille[i] = e.etat || "vide"; m.tentes[i] = e.tentes || 0; m.arrets[i] = e.arrets || 0; m.perdues[i] = e.perdues || 0;
    m.tenteLe[i] = e.tenteLe || null; m.echeances[i] = null; m.entrees[i] = e.entree || null;
  });
  return {lisible: true, commence: true, modules: [...modules.values()], causes: [], rates,
    gestes: gestes.map(([jour, x, quoi]) => ({jour, module: x.module, niveau: x.niveau, quoi})),
    journal: journal.map(([jour, minutes, calculs, justes, plus = {}]) => ({jour, minutes, calculs, justes, nouveautes: 0, prouvees: 0, rouges: 0, ...plus}))};
}
const AUJ = "2026-12-23"; // un mercredi ; le journal des étoiles commence le 15/12
const nomDe = x => x.cle;

test("la règle « bloque » : « Je tente » raté 2 fois, J'apprends arrêté 3 fois (à voir en classe), l'étoile partie 2 fois", () => {
  assert.deepEqual({tentes: o.FICHE_CALCUL.tentes, arrets: o.FICHE_CALCUL.arrets, perdues: o.FICHE_CALCUL.perdues}, {tentes: 2, arrets: 3, perdues: 2});
  assert.equal(o.bloqueCalcul({etat: "essai", tentes: 2, arrets: 0, perdues: 0}), true);
  assert.equal(o.bloqueCalcul({etat: "essai", tentes: 1, arrets: 2, perdues: 0}), false, "un « Je tente » raté et deux arrêts : pas encore");
  assert.equal(o.bloqueCalcul({etat: "classe", tentes: 0, arrets: 3, perdues: 0}), true);
  assert.equal(o.bloqueCalcul({etat: "perdue", tentes: 0, arrets: 0, perdues: 2}), true);
  assert.equal(o.bloqueCalcul({etat: "perdue", tentes: 0, arrets: 0, perdues: 1}), false, "partie une fois : à regagner, elle ne bloque pas");
  for (const etat of ["tenu", "gagnee", "rate", "vide"]) assert.equal(o.bloqueCalcul({etat, tentes: 2, arrets: 3, perdues: 2}), false, `${etat} ne bloque jamais`);
  // La règle est écrite dans la fiche, avec ces nombres.
  assert.match(fonction("contenuCalcul"), /Une étoile bloque quand « Je tente » est raté \$\{FICHE_CALCUL\.tentes\} fois, ou J’apprends arrêté \$\{FICHE_CALCUL\.arrets\} fois, ou l’étoile partie \$\{FICHE_CALCUL\.perdues\} fois\./);
});

test("pourquoi une étoile bloque : la raison, et le jour du dernier geste lu dans le journal", () => {
  const dernier = quoi => ({arrete: "2026-12-17", partie: "2026-12-18"})[quoi] || null;
  assert.equal(o.pourquoiBloqueCalcul({etat: "classe", arrets: 4, perdues: 0}, dernier, false), "J’apprends arrêté 4 fois, la dernière fois jeu. 17/12.");
  assert.equal(o.pourquoiBloqueCalcul({etat: "perdue", perdues: 2}, dernier, false), "Partie au retour 2 fois, la dernière fois ven. 18/12.");
  assert.equal(o.pourquoiBloqueCalcul({etat: "essai", tentes: 2, tenteLe: "2026-12-21"}, dernier, false), "« Je tente » raté 2 fois, la dernière fois lun. 21/12.");
  assert.equal(o.pourquoiBloqueCalcul({etat: "perdue", perdues: 1, entree: "2026-12-16"}, dernier, true), "Gagnée mer. 16/12, puis partie au retour ven. 18/12. Elle se regagne à « Je tente ».");
  assert.equal(o.pourquoiBloqueCalcul({etat: "essai", tentes: 2}, () => null, false), "« Je tente » raté 2 fois.", "sans jour connu : rien d'inventé");
});

test("les étoiles : qui bloque, à regagner, pas encore réussies — dans l'ordre de la carte", () => {
  const f = o.lireFicheCalcul(lu({etoiles: {
    [E1.cle]: {etat: "essai", tentes: 2}, [E2.cle]: {etat: "perdue", perdues: 1}, [E3.cle]: {etat: "essai", tentes: 1}, [E4.cle]: {etat: "gagnee", entree: "2026-12-16"}}}), AUJ);
  assert.deepEqual(f.bloque.map(nomDe), [E1.cle]);
  assert.deepEqual(f.regagner.map(nomDe), [E2.cle]);
  assert.deepEqual(f.unefois.map(nomDe), [E3.cle]);
  assert.equal(f.enEst, E1.etage, "sa classe : celle de sa première étoile pas encore gagnée");
});

test("une journée : une ligne par étoile, tout ce qui lui est arrivé, le signe de la fin ; les erreurs sous leur jour", () => {
  const rate = {module: E1.module, niveau: E1.niveau, jour: "2026-12-22", texte: "3 + □ = 10", donnee: "6", attendue: "7", activite: 1};
  const f = o.lireFicheCalcul(lu({
    gestes: [["2026-12-22", E1, "partie"], ["2026-12-22", E1, "tenteRate"], ["2026-12-22", E1, "regagnee"],
      ["2026-12-22", E2, "partie"], ["2026-12-22", E2, "tenteRate"], ["2026-12-22", E2, "tenteRate"],
      ["2026-12-22", E3, "arrete"], ["2026-12-22", E4, "rateRetour"], ["2026-12-22", E1, "rateRetour"]],
    rates: [rate, {...rate, jour: "2026-12-30"}],
    journal: [["2026-12-22", 7, 10, 6], ["2026-12-22", 5, 4, 4]]}), AUJ);
  assert.equal(f.jours.length, 1, "un calcul raté daté de demain n'ouvre pas de journée");
  const j = f.jours[0];
  assert.deepEqual([j.jour, j.minutes, j.calculs, j.justes, j.avant], ["2026-12-22", 12, 14, 10, false]);
  assert.deepEqual(j.lignes.map(l => [l.etoile.cle, l.sorte, l.mots]), [
    [E2.cle, "perte", "partie au retour, puis « Je tente » raté 2 fois"],
    [E3.cle, "rate", "J’apprends arrêté"],
    [E1.cle, "gain", "partie au retour, puis « Je tente » raté, puis regagnée"]]);
  assert.deepEqual(j.faux.map(nomDe), [E4.cle], "« un faux au retour, puis juste » : seulement l'étoile qui n'a pas déjà sa ligne");
  assert.deepEqual(j.rates, [rate]);
  assert.equal(f.dernierGeste(E2.cle, "partie"), "2026-12-22");
  assert.equal(f.dernierGeste(E2.cle, "arrete"), null);
});

test("le temps : la somme des minutes des séances du jour ; null quand aucune n'est connue ; une journée sans séance existe quand même", () => {
  const f = o.lireFicheCalcul(lu({gestes: [["2026-12-21", E1, "gagneeTente"]], journal: [["2026-12-22", null, 3, 3], ["2026-12-16", 9, 0, 0], ["2026-12-16", null, 2, 1]]}), AUJ);
  assert.deepEqual(f.jours.map(j => [j.jour, j.minutes]), [["2026-12-22", null], ["2026-12-21", null], ["2026-12-16", 9]]);
  assert.equal(o.dureeFicheCalcul(9), "9 min");
  assert.equal(o.dureeFicheCalcul(65), "1 h 05");
});

test("avant le journal des étoiles (15/12, ou le premier geste noté) : la première fois qu'une étoile est gagnée, et des nombres pour le reste", () => {
  const f = o.lireFicheCalcul(lu({
    etoiles: {[E1.cle]: {etat: "gagnee", entree: "2026-12-10"}, [E2.cle]: {etat: "tenu", entree: "2026-12-17"}},
    gestes: [["2026-12-17", E2, "gagneeTente"]],
    journal: [["2026-12-10", 8, 5, 5, {nouveautes: 1, prouvees: 2, rouges: 1}], ["2026-12-17", 6, 0, 0, {prouvees: 1}]]}), AUJ);
  assert.equal(f.depuis, "2026-12-15");
  const [apres, avant] = f.jours;
  assert.deepEqual([avant.jour, avant.avant, avant.premieres.map(nomDe), avant.autresGagnees, avant.parties, avant.lignes.length],
    ["2026-12-10", true, [E1.cle], 2, 1, 0]);
  assert.deepEqual([apres.jour, apres.avant, apres.premieres.length, apres.autresGagnees, apres.lignes.map(l => l.mots)], ["2026-12-17", false, 0, 0, ["gagnée à « Je tente »"]]);
  // Un élève dont le journal a commencé plus tôt (un essai) : ses jours sont lus dans le journal dès son premier geste.
  const tot = o.lireFicheCalcul(lu({gestes: [["2026-12-02", E1, "tenteRate"]], journal: [["2026-12-02", 5, 0, 0], ["2026-12-01", 5, 0, 0]]}), AUJ);
  assert.equal(tot.depuis, "2026-12-02");
  assert.deepEqual(tot.jours.map(j => j.avant), [false, true]);
});

test("les semaines : de la première connue à celle d'aujourd'hui, sans trou ; une étoile rangée d'après ce qui lui est arrivé en dernier", () => {
  const f = o.lireFicheCalcul(lu({
    gestes: [["2026-12-15", E1, "gagneeTente"], ["2026-12-18", E1, "partie"], ["2026-12-16", E2, "tenteRate"], ["2026-12-17", E2, "gagneeApprends"],
      ["2026-12-16", E3, "arrete"], ["2026-12-22", E1, "regagnee"]],
    journal: [["2026-12-01", 10, 6, 3], ["2026-12-15", 5, 0, 0], ["2026-12-16", 6, 0, 0], ["2026-12-17", 7, 0, 0], ["2026-12-18", 8, 4, 2], ["2026-12-22", 9, 0, 0]]}), AUJ);
  assert.deepEqual(f.semaines.map(s => [s.lundi, s.fin, s.cette, s.jours.length, s.minutes]), [
    ["2026-11-30", "2026-12-06", false, 1, 10], ["2026-12-07", "2026-12-13", false, 0, null], ["2026-12-14", "2026-12-20", false, 4, 26], ["2026-12-21", "2026-12-27", true, 1, 9]]);
  const s = f.semaines[2];
  assert.deepEqual([s.gagnees.map(nomDe), s.parties.map(nomDe), s.ratees.map(nomDe), s.calculs, s.justes], [[E2.cle], [E1.cle], [E3.cle], 4, 2],
    "gagnée le mardi puis partie le vendredi : partie ; ratée le mercredi puis gagnée le jeudi : gagnée");
  assert.deepEqual(f.semaines[3].gagnees.map(nomDe), [E1.cle]);
  // 53 semaines au plus.
  const long = o.lireFicheCalcul(lu({journal: [["2025-01-06", 5, 0, 0], ["2026-12-22", 5, 0, 0]]}), AUJ);
  assert.equal(long.semaines.length, 53);
  assert.equal(long.semaines[52].cette, true);
  // Rien reçu : la semaine d'aujourd'hui, vide.
  const vide = o.lireFicheCalcul(lu({}), AUJ);
  assert.deepEqual(vide.semaines.map(s => [s.lundi, s.jours.length]), [["2026-12-21", 0]]);
});

test("la période : cette semaine, 4 semaines (celle-ci et les trois d'avant), depuis une date, toute l'année ; une date fausse ou à venir retombe sur 4 semaines", () => {
  o.regler({sorte: "semaine", depuis: ""});
  assert.deepEqual(o.periodeDeCalcul(AUJ), {debut: "2026-12-21", mots: "Cette semaine"});
  o.regler({sorte: "4", depuis: ""});
  assert.deepEqual(o.periodeDeCalcul(AUJ), {debut: "2026-11-30", mots: "Sur les 4 dernières semaines"});
  o.regler({sorte: "depuis", depuis: "2026-12-19"});
  assert.deepEqual(o.periodeDeCalcul(AUJ), {debut: "2026-12-19", mots: "Depuis le sam. 19/12"});
  o.regler({sorte: "annee", depuis: ""});
  assert.deepEqual(o.periodeDeCalcul(AUJ), {debut: "", mots: "Depuis le début"});
  for (const depuis of ["", "2026-13-40", "pas une date", "2027-01-05"]) {
    o.regler({sorte: "depuis", depuis});
    assert.equal(o.periodeDeCalcul(AUJ).debut, "2026-11-30", `« ${depuis} »`);
  }
  o.regler({sorte: "4", depuis: ""});
  assert.match(page, /let periodeCalcul = \{sorte: "4", depuis: ""\};/, "à l'ouverture : 4 semaines");
});

test("le bilan de la période : ses jours, ses semaines, son temps, ses étoiles gagnées et parties", () => {
  const f = o.lireFicheCalcul(lu({
    etoiles: {[E4.cle]: {etat: "gagnee", entree: "2026-12-08"}},
    gestes: [["2026-12-15", E1, "gagneeTente"], ["2026-12-18", E1, "partie"], ["2026-12-17", E2, "gagneeApprends"], ["2026-12-22", E3, "gagneeTente"]],
    journal: [["2026-12-08", 10, 0, 0, {prouvees: 2, rouges: 1}], ["2026-12-15", 5, 0, 0], ["2026-12-17", 7, 0, 0], ["2026-12-18", 8, 0, 0], ["2026-12-22", 9, 0, 0]]}), AUJ);
  assert.deepEqual(o.bilanPeriodeCalcul(f, "2026-12-21"), {jours: 1, semaines: 1, minutes: 9, gagnees: 1, parties: 0});
  assert.deepEqual(o.bilanPeriodeCalcul(f, "2026-12-14"), {jours: 4, semaines: 2, minutes: 29, gagnees: 2, parties: 1}, "E1 gagnée puis partie : partie");
  assert.deepEqual(o.bilanPeriodeCalcul(f, ""), {jours: 5, semaines: 3, minutes: 39, gagnees: 4, parties: 2}, "avant le journal : E4 par son premier jour, une autre et une partie par les nombres de la séance");
  assert.deepEqual(o.bilanPeriodeCalcul(f, "2026-12-23"), {jours: 0, semaines: 0, minutes: null, gagnees: 0, parties: 0});
});

test("« Ses étoiles » : le mot de chaque état, avec le jour du gain", () => {
  assert.equal(o.motEtoileCalcul({etat: "tenu", entree: "2026-12-16"}), "gagnée mer. 16/12 · a réussi un retour");
  assert.equal(o.motEtoileCalcul({etat: "gagnee"}), "gagnée");
  assert.equal(o.motEtoileCalcul({etat: "perdue", perdues: 1}), "partie, à regagner");
  assert.equal(o.motEtoileCalcul({etat: "perdue", perdues: 2}), "bloque : partie 2 fois");
  assert.equal(o.motEtoileCalcul({etat: "essai", tentes: 2}), "bloque : « Je tente » raté 2 fois");
  assert.equal(o.motEtoileCalcul({etat: "essai", tentes: 1}), "« Je tente » raté 1 fois");
  assert.equal(o.motEtoileCalcul({etat: "essai", tentes: 0, arrets: 1}), "J’apprends commencé");
  assert.equal(o.motEtoileCalcul({etat: "classe", arrets: 3}), "bloque : J’apprends arrêté 3 fois");
  assert.equal(o.motEtoileCalcul({etat: "vide"}), "pas encore");
});

test("presque chaque étoile a sa phrase « À retenir » ; sans elle, « À faire » garde un conseil", () => {
  const sans = PLAN.filter(x => !o.retenirCalcul(x.module, x.niveau));
  assert.ok(sans.length <= 3, `sans phrase : ${sans.map(nomDe)}`);
  assert.equal(o.retenirCalcul("pas-un-module", 1), "");
  assert.match(fonction("carteBloqueCalcul"), /\? "ouvrir l’étoile en classe et refaire J’apprends ensemble, en faisant dire la phrase à retenir\."\s*: "ouvrir l’étoile en classe et refaire J’apprends ensemble\."/);
});

test("avec le vrai moteur : une étoile gagnée à « Je tente », une ratée, lues dans resumeProf", () => {
  const carte = CALCUL_CORE.carte();
  const jour = "2026-12-22";
  let p = CALCUL.creerParcours();
  p = CALCUL.appliquerTentative(p, {module: E1.module, niveau: E1.niveau, reponses: Array(12).fill({juste: true, ms: 2000})}, {aujourdhui: jour, carte}).parcours;
  p = CALCUL.appliquerTentative(p, {module: E2.module, niveau: E2.niveau, reponses: [{juste: false, ms: 3000}, {juste: false, ms: 3000}, {juste: false, ms: 3000}]}, {aujourdhui: jour, carte}).parcours;
  const f = o.lireFicheCalcul(CALCUL.resumeProf(p, carte, AUJ), AUJ);
  assert.deepEqual(f.jours.map(j => j.jour), [jour]);
  assert.deepEqual(f.jours[0].lignes.map(l => [l.etoile.cle, l.sorte, l.mots]), [[E2.cle, "rate", "« Je tente » raté"], [E1.cle, "gain", "gagnée à « Je tente »"]]);
  assert.deepEqual(f.semaines[f.semaines.length - 1].gagnees.map(nomDe), [E1.cle]);
});

test("la page : l'ordre de la fiche, les quatre boutons de période, tout par createElement, aucun texte genré, plus l'ancien code", () => {
  const fiche = fonction("contenuCalcul");
  const ordre = ["boutonsPeriodeCalcul(", "phraseFicheCalcul(", "ficheChiffres(", "\"Où ça bloque\"", "revientCalcul(", "anneeCalcul(f)", "semainesCalcul(f, periode)", "etoilesParNomCalcul(lu, f)"].map(m => fiche.indexOf(m));
  assert.ok(ordre.every((x, i) => x > 0 && (i === 0 || x > ordre[i - 1])), `l'ordre de la fiche : ${ordre}`);
  assert.match(script, /const PERIODES_CALCUL = \[\["semaine", "Cette semaine"\], \["4", "4 semaines"\], \["depuis", "Depuis le…"\], \["annee", "Toute l’année"\]\];/);
  assert.match(fonction("boutonsPeriodeCalcul"), /bouton\.setAttribute\("aria-pressed", periodeCalcul\.sorte === sorte \? "true" : "false"\);/);
  assert.match(fonction("boutonsPeriodeCalcul"), /date\.type = "date";\s*date\.max = aujourdhui;/);
  // Une étoile nommée s'ouvre en classe en un clic.
  assert.match(fonction("carteBloqueCalcul"), /lienOuvrirEnClasse\(x\.module, x\.niveau\)/);
  const lot = script.slice(script.indexOf("// ----- Défi calcul, lot « la fiche d'un élève »"), script.indexOf("// « ex. 61 + ? = 100"));
  assert.ok(lot.length > 15000);
  const code = lot.replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|outerHTML/);
  assert.doesNotMatch(code, /\bil a\b|\bavec lui\b|\bvenus?\b|\bqu’il\b|\bqu'il\b|\bil bloque\b|\belle bloque\b|\blui faire\b|\blui faisant\b/);
  // Rien n'est regénéré : ni exemple d'erreur inventé, ni cause par étoile.
  assert.doesNotMatch(code, /exempleErreur|ligneCauseEtoile/);
  for (const ancien of ["blocRatesEleve", "seancesCalcul(", "etoilesEnCases", "dernierRateEtoile", "seancesDeLAppli", "ratesFiche", "seancesFiche"]) {
    assert.ok(!script.includes(ancien), `plus de ${ancien}`);
  }
  // Le téléphone : les jours passent en blocs, la bande de l'année défile dans la sienne.
  assert.match(page, /\.dcf-annee \{[^}]*overflow-x: auto;/);
  assert.match(page, /@media \(max-width: 560px\) \{\s*\.dcf-sem-tete \{ display: none; \}/);
});
