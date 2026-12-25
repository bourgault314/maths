import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";

// Défi calcul, lot « Ce qui résiste » (vue prof, 15/12/2026, planche A-3).
//
// La carte « À reprendre en classe » devient « Ce qui résiste » : trois
// listes d'étoiles, comptées sur toute la classe depuis le début —
//   · difficiles à gagner (essayée par 3 élèves ou plus, gagnée sans accroc
//     par moins de 60 % d'entre eux) ;
//   · les aides qui ne suffisent pas (J'apprends arrêté chez 2 élèves ou plus) ;
//   · celles qui ne tiennent pas (parties au retour chez 2 élèves ou plus).
// Sous chaque étoile, un VRAI calcul raté de la classe (plus d'exemple
// fabriqué), et « ouvrir en classe ». « Télécharger le tableau » : une
// ligne par étoile de la carte, des nombres seulement, aucun prénom.
//
// Ces tests EXÉCUTENT les fonctions pures de la page avec les VRAIS moteurs.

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
function ligne(nom, lignes = 1) {
  const position = script.indexOf(`const ${nom} = `);
  assert.ok(position > 0, `la page doit définir ${nom}`);
  let fin = position;
  for (let k = 0; k < lignes; k += 1) fin = script.indexOf("\n", fin + 1);
  return script.slice(position, fin);
}

const fabrique = new Function("CALCUL_CORE", "CALCUL", "eleves", `
  const calculDeLaClasse = undefined;
  let planGrilleCalcul = null, planGrilleEtage = 0;
  const grillesLues = new WeakMap();
  const elevesDeLOnglet = () => eleves;
  ${ligne("ETATS_GRILLE")}
  ${ligne("gagneeGrille")}
  ${ligne("CLASSES_ETAGES")}
  ${ligne("ETOILE_VIDE")}
  ${ligne("etoilesDuPlan")}
  ${ligne("etoileDe")}
  ${fonction("planCalcul")}
  ${fonction("grilleDe")}
  ${fonction("nomCompetenceCalcul")}
  ${ligne("RESISTE")}
  ${fonction("bilanEtoilesClasse")}
  ${fonction("ceQuiResiste")}
  ${ligne("COLONNES_RESISTE", 2)}
  ${fonction("tableauResiste")}
  return {etoilesDuPlan, bilanEtoilesClasse, ceQuiResiste, tableauResiste, nomCompetenceCalcul, RESISTE, COLONNES_RESISTE};
`);
const outils = eleves => fabrique(CALCUL_CORE, CALCUL, eleves);
const PLAN = outils([]).etoilesDuPlan();
const [E1, E2, E3, E4] = PLAN;

function lu({etoiles = {}, gestes = [], rates = []}) {
  const modules = new Map();
  PLAN.forEach(x => { if (!modules.has(x.module)) modules.set(x.module, {id: x.module, grille: [], tentes: [], arrets: [], perdues: [], tenteLe: [], echeances: [], entrees: []}); });
  PLAN.forEach(x => {
    const m = modules.get(x.module), e = etoiles[x.cle] || {};
    const i = x.niveau - 1;
    m.grille[i] = e.etat || "vide"; m.tentes[i] = e.tentes || 0; m.arrets[i] = e.arrets || 0; m.perdues[i] = e.perdues || 0;
    m.tenteLe[i] = null; m.echeances[i] = null; m.entrees[i] = null;
  });
  return {lisible: true, commence: true, modules: [...modules.values()], causes: [],
    rates: rates.map(([jour, x, texte, donnee, attendue, minute = 0]) => ({jour, minute, module: x.module, niveau: x.niveau, texte, donnee, attendue, activite: "tente"})),
    gestes: gestes.map(([jour, x, quoi]) => ({jour, module: x.module, niveau: x.niveau, quoi}))};
}
const eleve = (id, prenom, donnees) => ({id, prenom, lu: donnees === null ? {lisible: true, commence: false} : lu(donnees)});
const ids = liste => liste.map(e => e.prenom).join(" ");

// E1 : tout le monde la gagne, Ana et Bob du premier coup, Cléo et Dan après un accroc que seule la liste des gestes garde.
// E2 : essayée par quatre, gagnée sans accroc par Ana seulement ; J'apprends arrêté chez Bob et Cléo.
// E3 : gagnée puis partie chez Ana (2 fois) et Bob (1 fois).
// E4 : essayée par Dan seulement.
const CLASSE = [
  eleve(1, "Ana", {etoiles: {[E1.cle]: {etat: "tenu"}, [E2.cle]: {etat: "gagnee"}, [E3.cle]: {etat: "perdue", perdues: 2}},
    rates: [["2026-12-16", E2, "3 + □ = 7", "5", "4", 600], ["2026-12-18", E3, "2 + 2 = □", "5", "4"]]}),
  eleve(2, "Bob", {etoiles: {[E1.cle]: {etat: "gagnee"}, [E2.cle]: {etat: "classe", arrets: 3}, [E3.cle]: {etat: "gagnee"}},
    gestes: [["2026-12-17", E3, "partie"], ["2026-12-18", E3, "regagnee"]], rates: [["2026-12-17", E2, "1 + □ = 6", "4", "5"], ["2026-12-16", E2, "2 + □ = 6", "3", "4", 700]]}),
  eleve(3, "Cléo", {etoiles: {[E1.cle]: {etat: "gagnee"}, [E2.cle]: {etat: "gagnee", arrets: 1}},
    gestes: [["2026-12-16", E1, "tenteRate"], ["2026-12-17", E1, "gagneeApprends"]]}),
  eleve(4, "Dan", {etoiles: {[E1.cle]: {etat: "rate"}, [E2.cle]: {etat: "essai", tentes: 1}, [E4.cle]: {etat: "essai", tentes: 2}},
    gestes: [["2026-12-16", E1, "arrete"], ["2026-12-17", E1, "gagneeApprends"]]}),
  eleve(5, "Eve", null),
  {id: 6, prenom: "Fay", lu: null}
];

test("le bilan d'une étoile : qui l'a essayée, gagnée, sans accroc ; les accrocs d'une étoile gagnée viennent de la liste des gestes", () => {
  const o = outils(CLASSE);
  const bilan = o.bilanEtoilesClasse();
  assert.equal(bilan.length, PLAN.length, "une entrée par étoile de la carte");
  const de = x => bilan.find(b => b.etoile.cle === x.cle);
  const e1 = de(E1), e2 = de(E2), e3 = de(E3), e4 = de(E4);
  assert.deepEqual([ids(e1.essayee), ids(e1.gagnee), ids(e1.sans), ids(e1.tente), ids(e1.arrete)], ["Ana Bob Cléo Dan", "Ana Bob Cléo Dan", "Ana Bob", "Cléo", "Dan"]);
  assert.deepEqual([ids(e2.essayee), ids(e2.gagnee), ids(e2.sans), ids(e2.accroc), ids(e2.arrete), ids(e2.tente)], ["Ana Bob Cléo Dan", "Ana Cléo", "Ana", "Bob Cléo Dan", "Bob Cléo", "Dan"]);
  assert.deepEqual([ids(e3.essayee), ids(e3.partie), e3.fois, ids(e3.sans)], ["Ana Bob", "Ana Bob", 3, "Ana Bob"], "une étoile perdue a été gagnée ; un départ noté dans les gestes compte, même regagnée");
  assert.deepEqual([ids(e4.essayee), ids(e4.gagnee), ids(e4.accroc)], ["Dan", "", "Dan"]);
  // Chaque élève qui a essayé est d'un côté ou de l'autre, jamais des deux.
  bilan.forEach(b => assert.equal(b.accroc.length + b.sans.length, b.essayee.length, b.etoile.cle));
  // Ses vrais calculs ratés, le plus récent d'abord (le jour, puis la minute).
  assert.deepEqual(e2.rates.map(r => r.texte), ["1 + □ = 6", "2 + □ = 6", "3 + □ = 7"]);
  assert.equal(de(PLAN[10]).essayee.length, 0);
  // Qui n'a pas commencé, ou dont rien n'est lisible, ne compte nulle part.
  assert.ok(bilan.every(b => !b.essayee.some(e => e.prenom === "Eve" || e.prenom === "Fay")));
});

test("les trois listes : difficiles (3 élèves ou plus, moins de 60 % sans accroc), aides (arrêté chez 2 ou plus), tenue (partie chez 2 ou plus)", () => {
  const o = outils(CLASSE);
  const r = o.ceQuiResiste();
  assert.deepEqual(r.difficiles.map(x => [x.etoile.cle, x.sans.length, x.essayee.length]), [[E2.cle, 1, 4], [E1.cle, 2, 4]], "la moins réussie d'abord ; E4 (un seul élève) et E3 (2 élèves) n'y sont pas");
  assert.deepEqual(r.aides.map(x => x.etoile.cle), [E2.cle], "E1 : arrêté chez Dan seulement");
  assert.deepEqual(r.tenue.map(x => [x.etoile.cle, x.fois]), [[E3.cle, 3]]);
  assert.deepEqual(o.RESISTE, {essayee: 3, sansAccroc: 60, plusieurs: 2, montrees: 3});
  // Une classe où tout va bien, une classe vide : rien.
  const calme = outils([1, 2, 3].map(i => eleve(i, `E${i}`, {etoiles: {[E1.cle]: {etat: "gagnee"}}}))).ceQuiResiste();
  assert.deepEqual([calme.difficiles.length, calme.aides.length, calme.tenue.length], [0, 0, 0]);
  assert.deepEqual(outils([]).ceQuiResiste(), {difficiles: [], aides: [], tenue: []});
  // 60 % tout rond n'est pas « difficile » : 3 sur 5.
  const cinq = [1, 2, 3, 4, 5].map(i => eleve(i, `E${i}`, {etoiles: {[E1.cle]: i <= 3 ? {etat: "gagnee"} : {etat: "essai", tentes: 1}}}));
  assert.equal(outils(cinq).ceQuiResiste().difficiles.length, 0);
  assert.equal(outils(cinq.slice(1)).ceQuiResiste().difficiles.length, 1, "2 sur 4");
});

test("le tableau à télécharger : une ligne par étoile, des nombres, AUCUN prénom ni calcul d'élève ; lisible par un tableur", () => {
  const o = outils(CLASSE);
  const texte = o.tableauResiste();
  assert.ok(texte.startsWith("\ufeff"), "la marque qui fait lire les accents au tableur");
  const lignes = texte.slice(1).split("\r\n");
  assert.equal(lignes.pop(), "");
  assert.equal(lignes.length, PLAN.length + 1);
  assert.equal(lignes[0], "Classe;Ligne;Étoile;Code;Essayée par;Gagnée par;Gagnée sans accroc;« Je tente » raté chez;J’apprends arrêté chez;Partie au retour chez;Parties en tout;Calculs ratés gardés");
  const champs = l => l.match(/("(?:[^"]|"")*"|[^;]*)(?:;|$)/g).slice(0, -1).map(c => c.replace(/;$/, ""));
  lignes.forEach(l => assert.equal(champs(l).length, 12, l));
  const de = x => champs(lignes.find(l => champs(l)[3] === x.cle));
  assert.deepEqual(de(E1).slice(4), ["4", "4", "2", "1", "1", "0", "0", "0"]);
  assert.deepEqual(de(E2).slice(4), ["4", "2", "1", "1", "2", "0", "0", "3"]);
  assert.deepEqual(de(E3).slice(4), ["2", "2", "2", "0", "0", "2", "3", "1"]);
  assert.equal(de(E1)[2], o.nomCompetenceCalcul(E1.module, E1.niveau));
  for (const prenom of ["Ana", "Bob", "Cléo", "Dan", "Eve", "Fay"]) assert.ok(!new RegExp(`\\b${prenom}\\b`).test(texte), `pas de ${prenom}`);
  assert.doesNotMatch(texte, /□|3 \+ /, "aucun calcul tapé par un élève");
  // Un nom d'étoile qui contient « ; » ou des guillemets reste dans sa case.
  const code = fonction("tableauResiste");
  assert.match(code, /const champ = v => \(\/\[;"\\n\]\/\.test\(String\(v\)\) \? `"\$\{String\(v\)\.replace\(\/"\/g, '""'\)\}"` : String\(v\)\);/);
  assert.doesNotMatch(code, /nomAffiche|prenom|\.texte|\.donnee/);
});

test("la carte : trois listes, un vrai calcul raté sans dire de qui, aucun prénom écrit, plus d'exemple fabriqué ni d'« erreurs les plus fréquentes »", () => {
  const dessin = fonction("dessinerReprendre");
  assert.match(page, /<strong>Ce qui résiste<\/strong>/);
  for (const titre of ["Les étoiles difficiles à gagner", "Les aides qui ne suffisent pas", "Les étoiles qui ne tiennent pas"]) assert.ok(dessin.includes(`liste("${titre}"`), titre);
  assert.match(dessin, /const ligne = ligneRate\(o\.rates\[0\], \{etoile: false\}\);/, "le calcul, la réponse, la bonne réponse — pas l'élève");
  assert.match(dessin, /li\.append\(lienOuvrirEnClasse\(o\.etoile\.module, o\.etoile\.niveau\)\);/);
  assert.doesNotMatch(dessin.replace(/popPrenoms\([^)]*\)/g, ""), /nomAffiche|prenom|lienFiche/);
  assert.doesNotMatch(dessin, /innerHTML|exempleErreur/);
  assert.match(dessin, /\(resisteTout \? etoiles : etoiles\.slice\(0, RESISTE\.montrees\)\)/);
  assert.match(dessin, /telechargerTexte\(`defi-calcul-ce-qui-resiste-\$\{aujourdhuiSuivi\(\)\}\.csv`, tableauResiste\(bilanEtoilesClasse\(\)\)\)/);
  assert.match(dessin, /if \(!bilan\.some\(o => o\.essayee\.length\)\) \{ bloc\.hidden = true; return; \}/, "personne n'a commencé : pas de carte");
  for (const mort of ["erreursFrequentesCalcul", "niveauAReprendre", "etoilesQuiResistent", "detailResiste", "texteNombreCalcul", "boutonNombreCalcul", "dc-exemple", "dc-recus", "Les erreurs les plus fréquentes"]) {
    assert.ok(!page.includes(mort), `plus de ${mort}`);
  }
  // Au téléphone, le bouton du tableau passe à la ligne au lieu de sortir de l'écran.
  assert.match(page, /\.dcr-pied button \{ white-space: normal; max-width: 100%; \}/);
});

test("VERSION : le manifeste est celui du lot", () => {
  const version = readFileSync(join(racine, "_serveur/public/VERSION"), "utf8");
  assert.match(version, /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-[a-z0-9-]+$/m);
});

test("relecture Codex du 18/12 : une étoile perdue trois fois (« à voir en classe ») reste dans « Gagnée par », à l'écran comme dans le tableau", () => {
  const o = outils([
    eleve(1, "Gil", {etoiles: {[E1.cle]: {etat: "classe", perdues: 3}}}),
    eleve(2, "Hugo", {etoiles: {[E1.cle]: {etat: "classe", arrets: 3}}}),
    eleve(3, "Ivy", {etoiles: {[E1.cle]: {etat: "essai"}}, gestes: [["2026-12-16", E1, "gagneeTente"], ["2026-12-17", E1, "partie"]]}),
    // (Relecture Codex de la PR 1540 : une perte sans date de gain ni geste,
    // l'état relu est « vide » ; l'élève reste compté.)
    eleve(4, "Lou", {etoiles: {[E1.cle]: {etat: "vide", perdues: 1}}})
  ]);
  const e1 = o.bilanEtoilesClasse().find(b => b.etoile.cle === E1.cle);
  assert.deepEqual([ids(e1.essayee), ids(e1.gagnee), ids(e1.partie), e1.fois], ["Gil Hugo Ivy Lou", "Gil Ivy Lou", "Gil Ivy Lou", 5]);
  // (Hugo n'a jamais gagné l'étoile : elle est « à voir en classe » après trois J'apprends arrêtés.)
  assert.deepEqual([ids(e1.accroc), ids(e1.sans)], ["Hugo", "Gil Ivy Lou"]);
});
