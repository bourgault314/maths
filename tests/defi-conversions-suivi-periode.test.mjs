import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

// Défi conversions, le suivi par période dans Ma classe (24/12/2026, images
// validées par Gwenaël) : une période pour la classe et la fiche (celle de
// Défi calcul), la classe semaine par semaine, l'année et les semaines d'un
// élève, les erreurs qui reviennent. Les règles de la page, recopiées telles
// quelles de _serveur/public/prof/index.php ; la page, au navigateur :
// tests/defi-conversions-lot-5-ecrans.cjs.

const exiger = createRequire(import.meta.url);
const CONV = exiger("../_serveur/public/prof/defi_conversions_parcours.js");
const CONV_CARTE = exiger("../_serveur/public/prof/conversions_carte.js");
const page = readFileSync(new URL("../_serveur/public/prof/index.php", import.meta.url), "utf8");
const morceau = (debut, fin) => {
  const a = page.indexOf(debut);
  const b = page.indexOf(fin, a);
  assert.ok(a > 0 && b > a, `trouvé : ${debut}`);
  return page.slice(a, b);
};
const fonction = nom => morceau(`  function ${nom}(`, "\n  }\n") + "\n  }\n";
const ligne = debut => morceau(debut, "\n") + "\n";
const AUJ = "2026-12-24"; // un jeudi ; sa semaine commence le lundi 21

const R = new Function("CONV", "CONV_CARTE", `
  let periodeCalcul = {sorte: "4", depuis: ""};
  const aujourdhuiSuivi = () => "${AUJ}";
  const jourCourtCalcul = j => j;
  ${["jourPlus", "lundiDuJour", "pluriel", "joursConv", "semaineCalcul", "bilanPeriodeCalcul", "periodeDeCalcul", "lundisClasseCalcul", "lireFicheConv", "sansNomConv", "ligneClasseConv", "erreursClasseConv"].map(fonction).join("\n")}
  ${["  const jourValideCalcul", "  const GAINS_GESTES", "  const ORDRE_GESTES_FICHE", "  const foisFiche", "  const connuFiche", "  const SECONDES_JOUR_CONV", "  const nomEtoileConv", "  const gainsDejaConv", "  const CLASSE_SEMAINES", "  const RANGS_CLASSE"].map(ligne).join("")}
  ${morceau("  const MOTS_GESTES_FICHE", "};")}};
  ${morceau("  const FICHE_CALCUL", "});")}});
  ${morceau("  const BLOQUE_CONV = Object.freeze(", "  // La ceinture en cours d'un élève lu")}
  return {sansNomConv, lireFicheConv, ligneClasseConv, erreursClasseConv, bilanPeriodeCalcul, lundisClasseCalcul, etoileConv, periode: p => { periodeCalcul = p; return periodeDeCalcul("${AUJ}"); }};`)(CONV, CONV_CARTE);

const s = (jour, x) => Object.assign({jour, posees: 0, justes: 0, tentes: 0, reussis: 0, lecons: 0, gagnees: 0, perdues: 0, secondes: 300}, x);
const lu = (p, plus) => Object.assign({lisible: true, commence: true, tenues: 2, dernier: null, seances: [], rates: [], gestes: [], carnet: [], journalDepuis: null,
  parEtoile: new Map(CONV.CODES.map(c => [c, R.etoileConv(CONV.etoileDe(p, c))]))}, plus);
const g = (jour, etoile, quoi) => ({jour, etoile, quoi});
const QUATRE = R.periode({sorte: "4"});

test("la période : quatre semaines, cette semaine, depuis, l'année", () => {
  assert.equal(QUATRE.debut, "2026-11-30");
  assert.equal(R.periode({sorte: "semaine"}).debut, "2026-12-21");
  assert.equal(R.periode({sorte: "depuis", depuis: "2026-12-03"}).debut, "2026-12-03");
  assert.equal(R.periode({sorte: "annee"}).debut, "");
});

test("un moteur d'avant (sans gestes) : le nom des premiers gains, le reste en nombres, rien d'inventé", () => {
  const p = CONV.gagner(CONV.creer(), "C1", "2026-12-10", {parTente: true}).parcours;
  const f = R.lireFicheConv(lu(p, {seances: [s("2026-12-10", {tentes: 3, reussis: 2, gagnees: 2, perdues: 1})]}), AUJ);
  const j = f.jours[0];
  assert.equal(j.avant, true);
  assert.deepEqual(j.premieres.map(x => x.cle), ["C1"]);
  assert.equal(j.enPlus.replace(/\u00a0/g, " "), "1 gain sur une étoile déjà gagnée, 1 étoile partie au retour, « Je tente » raté 1 fois");
  const b = R.bilanPeriodeCalcul(f, QUATRE.debut);
  assert.deepEqual([b.gagnees, b.parties], [1, 0], "sans nom : dit, jamais compté");
  assert.equal(f.semaines.length, 3, "une semaine sans travail est montrée");
  assert.equal(f.semaines[1].jours.length, 0);
});

test("avec les gestes : chaque étoile par son nom, comptée une seule fois", () => {
  const p = CONV.gagner(CONV.creer(), "C1", "2026-12-15", {parTente: true}).parcours;
  const f = R.lireFicheConv(lu(p, {journalDepuis: "2026-12-10", seances: [s("2026-12-15", {tentes: 3, reussis: 1, gagnees: 1}), s("2026-12-16"), s("2026-12-08", {gagnees: 1})],
    gestes: [g("2026-12-16", "C1", "gagneeTente"), g("2026-12-15", "P1", "tenteRate"), g("2026-12-15", "P1", "tenteRate"), g("2026-12-15", "C1", "gagneeTente"), g("2026-12-15", "R1", "rateRetour"), g("2026-12-30", "R1", "partie"), g("2026-12-15", "ZZ", "partie")]}), AUJ);
  const j = f.jours.find(x => x.jour === "2026-12-15");
  assert.equal(j.avant, false);
  assert.deepEqual(j.lignes.map(l => [l.etoile.cle, l.sorte]), [["P1", "rate"], ["C1", "gain"]]);
  assert.match(j.lignes[0].mots, /raté 2 fois/);
  assert.deepEqual(j.faux.map(x => x.cle), ["R1"]);
  assert.deepEqual(j.premieres, [], "un gain déjà noté n'est pas redit");
  assert.equal(f.jours.find(x => x.jour === "2026-12-08").avant, true);
  assert.equal(f.jours[0].jour, "2026-12-16", "un geste à venir est écarté");
  const b = R.bilanPeriodeCalcul(f, "2026-12-10");
  assert.equal(b.gagnees, 1, "deux appareils, deux jours : une étoile");
});

test("relecture Codex : la même étoile sur deux appareils, le vrai moteur, comptée une fois (avec ou sans gestes)", () => {
  const de = (jour, id) => CONV.noterSeance(CONV.gagner(CONV.creer(), "C1", jour, {parTente: true}).parcours, {id, tentes: 1, reussis: 1, gagnees: 1, secondes: 300}, jour).parcours;
  const p = CONV.fusionner(de("2026-12-20", 11), de("2026-12-21", 12));
  assert.equal(CONV.etoileDe(p, "C1")[CONV.E.gagnee], "2026-12-20");
  const seances = [s("2026-12-21", {tentes: 1, reussis: 1, gagnees: 1}), s("2026-12-20", {tentes: 1, reussis: 1, gagnees: 1})];
  const gestes = [g("2026-12-21", "C1", "gagneeTente"), g("2026-12-20", "C1", "gagneeTente")];
  [{seances}, {seances, gestes, journalDepuis: "2026-12-20"}].forEach(plus => {
    const f = R.lireFicheConv(lu(p, plus), AUJ);
    assert.equal(R.bilanPeriodeCalcul(f, QUATRE.debut).gagnees, 1);
    assert.equal(R.bilanPeriodeCalcul(f, "2026-12-21").gagnees, 0, "gagnée avant la période");
    assert.match(f.jours[0].enPlus.replace(/\u00a0/g, " "), /1 gain sur une étoile déjà gagnée/);
    assert.equal(f.semaines.reduce((t, x) => t + x.gagnees.length + x.autresGagnees, 0), 1);
  });
});

test("2e relecture Codex : le doublon d'un autre appareil reste un jour de travail", () => {
  const p = CONV.gagner(CONV.creer(), "C1", "2026-12-14", {parTente: true}).parcours;
  const f = R.lireFicheConv(lu(p, {journalDepuis: "2026-12-14", gestes: [g("2026-12-22", "C1", "gagneeTente"), g("2026-12-14", "C1", "gagneeTente")]}), AUJ);
  const b = R.bilanPeriodeCalcul(f, QUATRE.debut);
  assert.deepEqual([b.gagnees, b.jours], [1, 2]);
});

test("2e relecture Codex : regagnée sans journal, pas de « +0 » ni de « aucune étoile »", () => {
  const p = CONV.gagner(CONV.creer(), "C1", "2026-12-14", {parTente: true}).parcours;
  const l = lu(p, {seances: [s("2026-12-23", {tentes: 1, reussis: 1, gagnees: 1}), s("2026-12-22", {perdues: 1})]});
  const f = R.lireFicheConv(l, AUJ);
  assert.deepEqual(R.sansNomConv(f, "2026-12-22"), {gains: 1, parties: 1});
  const ligne = R.ligneClasseConv({lu: l}, f, R.periode({sorte: "depuis", depuis: "2026-12-22"}), ["2026-12-21"], false);
  assert.deepEqual([ligne.gagnees, ligne.incertain], [0, true]);
  assert.match(fonction("phraseFicheConv"), /"aucune nouvelle étoile"/);
  assert.match(page, /if \(c\.periode\.debut && \(l\.gagnees \|\| !l\.incertain\)\)/);
});

test("3e relecture Codex : regagnée le matin du jour où le journal commence", () => {
  const p = CONV.gagner(CONV.creer(), "C1", "2026-12-14", {parTente: true}).parcours;
  const cas = (seance, gestes) => R.lireFicheConv(lu(p, {seances: [s("2026-12-23", seance)], journalDepuis: "2026-12-23", gestes}), AUJ);
  const f = cas({tentes: 2, reussis: 1, gagnees: 1, perdues: 1}, [g("2026-12-23", "Q9f", "tenteRate")]);
  assert.deepEqual(R.sansNomConv(f, "2026-12-22"), {gains: 1, parties: 1});
  assert.equal(R.bilanPeriodeCalcul(f, "2026-12-22").gagnees, 0, "sans nom, jamais ajoutée aux étoiles");
  assert.match(f.jours[0].enPlus.replace(/\u00a0/g, " "), /1 gain sur une étoile déjà gagnée, 1 étoile partie au retour/);
  // Tout est nommé : rien n'est dit une seconde fois.
  const nomme = cas({tentes: 1, reussis: 1, gagnees: 1, perdues: 1}, [g("2026-12-23", "C1", "partie"), g("2026-12-23", "C1", "regagnee")]);
  assert.deepEqual(R.sansNomConv(nomme, "2026-12-22"), {gains: 0, parties: 0});
  assert.equal(R.bilanPeriodeCalcul(nomme, "2026-12-22").gagnees, 1);
});

test("relecture Codex : un premier gain sans séance gardée compte ce jour-là", () => {
  const p = CONV.gagner(CONV.creer(), "C1", "2026-12-15", {parTente: true}).parcours;
  const f = R.lireFicheConv(lu(p), AUJ);
  assert.deepEqual(f.jours.map(j => [j.jour, j.premieres.length]), [["2026-12-15", 1]]);
  assert.equal(R.bilanPeriodeCalcul(f, QUATRE.debut).gagnees, 1);
});

test("relecture Codex : « Depuis le… » en milieu de semaine, la case ne compte que la période", () => {
  const periode = R.periode({sorte: "depuis", depuis: "2026-12-16"});
  const l = lu(CONV.creer(), {seances: [s("2026-12-15"), s("2026-12-17")]});
  const ligne = R.ligneClasseConv({lu: l}, R.lireFicheConv(l, AUJ), periode, R.lundisClasseCalcul([], periode.debut, AUJ), false);
  assert.equal(ligne.jours.get("2026-12-14"), 1);
  assert.equal(ligne.travail, 1);
});

test("un premier gain du matin où les gestes commencent n'est pas perdu", () => {
  const p = CONV.gagner(CONV.creer(), "C1", "2026-12-15", {parTente: true}).parcours;
  const f = R.lireFicheConv(lu(p, {journalDepuis: "2026-12-15", gestes: [g("2026-12-15", "P1", "tenteRate")]}), AUJ);
  assert.deepEqual(f.jours[0].premieres.map(x => x.cle), ["C1"]);
});

test("le carnet de l'année : le plus grand des deux, un temps pas connu ne devient pas 0", () => {
  const f = R.lireFicheConv(lu(CONV.creer(), {seances: [s("2026-12-10", {posees: 4, justes: 3})],
    carnet: [{jour: "2026-12-10", minutes: 12, posees: 6, justes: 5}, {jour: "2026-09-01", minutes: null, posees: 2, justes: 1}]}), AUJ);
  assert.deepEqual(f.jours.map(j => [j.jour, j.minutes, j.calculs, j.justes]), [["2026-12-10", 12, 6, 5], ["2026-09-01", null, 2, 1]]);
});

test("la liste de la classe : qui bloque, qui n'a rien fait, qui a une étoile à regagner, les autres", () => {
  const lundis = R.lundisClasseCalcul([], QUATRE.debut, AUJ);
  assert.deepEqual(lundis, ["2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21"]);
  const de = (p, plus) => { const l = lu(p, plus); return R.ligneClasseConv({lu: l}, R.lireFicheConv(l, AUJ), QUATRE, lundis, false); };
  const recent = {seances: [s("2026-12-22")]};
  let p = CONV.creer();
  for (let k = 0; k < 2; k += 1) p = CONV.noterTenteRate(p, "P1", "2026-12-22");
  const bloque = de(p, recent);
  assert.equal(bloque.sorte, "bloque");
  assert.match(bloque.mots, /^Bloque : Les relations des bases$/);
  assert.equal(bloque.raison, "« Je tente » raté 2 fois");
  assert.match(de(p, {seances: [s("2026-11-10")]}).raison, /rien depuis 2026-11-10/);
  assert.equal(de(CONV.creer(), {seances: [s("2026-11-10")]}).mots, "Rien depuis 2026-11-10");
  let q = CONV.gagner(CONV.creer(), "C1", "2026-12-20", {parTente: true}).parcours;
  assert.equal(de(q, recent).sorte, "bien");
  q = CONV.noterRetour(q, "C1", "perdue", "2026-12-22", 1);
  assert.match(de(q, recent).mots, /^À regagner : /);
  assert.equal(R.ligneClasseConv({}, null, QUATRE, lundis, false).mots, "Pas encore commencé");
});

test("les erreurs qui reviennent : 2 élèves ou plus, dans la période, l'exemple le plus récent", () => {
  const e = (jour, etoile, x) => Object.assign({jour, etoile, texte: "1 kg = … g", donnee: "100 g", attendue: "1000 g", decalage: true}, x);
  const a = {lu: {rates: [e("2026-12-20", "P1", {donnee: "10 g"}), e("2026-12-10", "P1"), e("2026-12-10", "C1")]}};
  const b = {lu: {rates: [e("2026-12-22", "P1", {jnsp: true, decalage: false}), e("2026-12-01", "P1"), e("2026-11-01", "C1")]}};
  const r = R.erreursClasseConv([a, b, {lu: null}], QUATRE.debut, AUJ);
  assert.deepEqual(r.liste.map(o => [o.etoile.cle, o.eleves.length, o.n, o.decalages, o.jnsp]), [["P1", 2, 4, 3, 1]]);
  assert.equal(r.liste[0].exemple.donnee, "10 g");
  assert.deepEqual([r.decalage.eleves.length, r.decalage.n], [1, 3]);
});

test("la page : la même période partout, rien par innerHTML, les menus", () => {
  assert.match(fonction("contenuConversions"), /boutonsPeriodeCalcul\(auj, redessinerPeriode\)/);
  assert.match(fonction("dessinerSemainesConv"), /dessinerListeSemaines\(corps, .*redessinerPeriodeConv, liensEtoilesConv\)/);
  assert.match(fonction("redessinerPeriodeConv"), /dessinerSemainesConv\(toutes\);\s*dessinerReprendreConv\(toutes\);[\s\S]*garderPopEleves\(\);/, "la bulle des prénoms part avec ce qu'elle montre");
  ["contenuConversions", "dessinerSemainesConv", "dessinerReprendreConv", "lireFicheConv"].forEach(n => assert.doesNotMatch(fonction(n), /innerHTML|api\(|fetch\(/));
  assert.match(fonction("lireConversions"), /typeof CONV\.gestes === "function"/, "un moteur d'avant ne casse rien");
  assert.match(page, /"defi-conversions": "#0a7a6a"/);
  assert.match(page, /const COLONNES_DEPART = \["defi-tables", "defi-calcul", "defi-conversions"/);
  assert.doesNotMatch(page, /"retours seulement"/);
});
