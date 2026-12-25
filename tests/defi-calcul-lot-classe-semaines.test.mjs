import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";

// Défi calcul, lot « la classe, semaine par semaine » (vue prof, 15/12/2026,
// planche A-2).
//
// En haut de l'onglet, UNE liste à la place de « À aider » et de « Qui
// s'entraîne » : une ligne par élève, une case par semaine (ses jours de
// travail), ses étoiles, et « À voir ensemble ». Ceux qui ont besoin du
// professeur d'abord : qui bloque, qui n'a rien fait, qui a une étoile à
// regagner, puis les autres. La période est celle de la fiche (le même
// réglage). La liste lit `lireFicheCalcul` : elle dit comme la fiche.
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
  ${fonction("compteEtoiles")}
  ${ligne("CLASSE_SEMAINES")}
  ${ligne("RANGS_CLASSE")}
  const aujourdhuiSuivi = () => "2026-12-23";
  ${fonction("joursDeTravailCalcul")}
  ${fonction("lundisClasseCalcul")}
  ${fonction("nomsClasseCalcul")}
  ${fonction("ligneClasseCalcul")}
  ${fonction("lignesClasseCalcul")}
  const nomCompetenceCalcul = (module, niveau) => module + "-" + niveau;
  return {joursDeTravailCalcul, lignesClasseCalcul, lundisClasseCalcul, CLASSE_SEMAINES,etoilesDuPlan, bloqueCalcul, pourquoiBloqueCalcul, retenirCalcul, lireFicheCalcul, periodeDeCalcul, bilanPeriodeCalcul, dureeFicheCalcul, motEtoileCalcul,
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
const AUJ = "2026-12-23"; // un mercredi ; la semaine commence le lundi 21/12
const eleve = (id, prenom, donnees) => ({id, prenom, lu: donnees === null ? {lisible: true, commence: false} : lu(donnees)});
const jour = (j, minutes = 5) => [j, minutes, 10, 8];
const mots = c => c.lignes.map(l => `${l.eleve.prenom} : ${l.mots}`);

// Six élèves : Ana va bien (3 semaines de travail), Bob bloque sur deux étoiles, Cléo sur une,
// Dan n'a rien fait depuis le 01/12, Eve a une étoile à regagner, Fred n'a jamais commencé.
const CLASSE = [
  eleve(1, "Ana", {etoiles: {[E1.cle]: {etat: "gagnee", entree: "2026-12-16"}}, gestes: [["2026-12-16", E1, "gagneeTente"]],
    journal: ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-21", "2026-12-22"].map(j => jour(j))}),
  eleve(2, "Bob", {etoiles: {[E1.cle]: {etat: "essai", tentes: 2}, [E2.cle]: {etat: "classe", arrets: 3}}, journal: [jour("2026-12-22")]}),
  eleve(3, "Cléo", {etoiles: {[E3.cle]: {etat: "essai", tentes: 3}}, journal: [jour("2026-12-01")]}),
  eleve(4, "Dan", {etoiles: {[E1.cle]: {etat: "gagnee", entree: "2026-12-01"}}, journal: [jour("2026-12-01")]}),
  eleve(5, "Eve", {etoiles: {[E2.cle]: {etat: "perdue", perdues: 1, entree: "2026-12-15"}}, gestes: [["2026-12-15", E2, "gagneeTente"], ["2026-12-22", E2, "partie"]],
    journal: [jour("2026-12-15"), jour("2026-12-22")]}),
  eleve(6, "Fred", null)
];

test("l'ordre : qui bloque (le plus d'étoiles d'abord), qui n'a rien fait (le plus ancien d'abord), à regagner, puis les autres", () => {
  o.regler({sorte: "4", depuis: ""});
  const c = o.lignesClasseCalcul(CLASSE, AUJ);
  assert.deepEqual(mots(c), [
    `Bob : Bloque : ${E1.cle}\u00a0; ${E2.cle}`,
    `Cléo : Bloque : ${E3.cle}`,
    "Fred : Pas encore commencé",
    "Dan : Rien depuis mar. 01/12",
    `Eve : À regagner : ${E2.cle}`,
    "Ana : tout va bien"
  ]);
  assert.deepEqual(c.lignes.map(l => l.sorte), ["bloque", "bloque", "rien", "rien", "regagner", "bien"]);
});

test("les colonnes : une par semaine de la période ; dans chaque case, les jours de travail de l'élève", () => {
  o.regler({sorte: "4", depuis: ""});
  const c = o.lignesClasseCalcul(CLASSE, AUJ);
  assert.deepEqual(c.lundis, ["2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21"]);
  const ana = c.lignes.find(l => l.eleve.prenom === "Ana");
  assert.deepEqual(c.lundis.map(l => ana.jours.get(l) || 0), [0, 3, 3, 2]);
  assert.deepEqual([ana.travail, ana.gagnees, ana.total], [8, 1, 1]);
  o.regler({sorte: "semaine", depuis: ""});
  assert.deepEqual(o.lignesClasseCalcul(CLASSE, AUJ).lundis, ["2026-12-21"]);
  o.regler({sorte: "depuis", depuis: "2026-12-16"});
  assert.deepEqual(o.lignesClasseCalcul(CLASSE, AUJ).lundis, ["2026-12-14", "2026-12-21"], "depuis un mercredi : sa semaine entière est montrée");
  // Toute l'année : de la première semaine où quelqu'un a travaillé à celle-ci.
  o.regler({sorte: "annee", depuis: ""});
  assert.deepEqual(o.lignesClasseCalcul(CLASSE, AUJ).lundis, ["2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21"]);
  o.regler({sorte: "4", depuis: ""});
});

test("le tableau et « Notre classe, ensemble » comptent les mêmes jours que cette liste, séance finie ou pas (24/12/2026)", () => {
  o.regler({sorte: "4", depuis: ""});
  const c = o.lignesClasseCalcul(CLASSE, AUJ);
  c.lignes.forEach(l => {
    const j = o.joursDeTravailCalcul(l.eleve.lu, AUJ);
    assert.deepEqual([j.quatreSemaines, j.semaine], [l.travail, l.jours.get("2026-12-21") || 0], l.eleve.prenom);
  });
  // Une étoile gagnée en touchant la carte, sans aucune séance : ce jour compte.
  const seule = lu({etoiles: {[E1.cle]: {etat: "gagnee", entree: "2026-12-22"}}, gestes: [["2026-12-22", E1, "gagneeTente"]]});
  assert.deepEqual(o.joursDeTravailCalcul(seule), {semaine: 1, quatreSemaines: 1});
  assert.match(fonction("objectifCalcul"), /joursDeTravailCalcul\(lu\)\.semaine > 0/);
});

test("« Rien depuis… » : rien dans la période, ou plus rien depuis deux semaines pleines ; le lundi de « Cette semaine », personne n'est en retard", () => {
  // Cette semaine, un mercredi : Dan et Cléo n'ont rien fait cette semaine.
  o.regler({sorte: "semaine", depuis: ""});
  let c = o.lignesClasseCalcul(CLASSE, AUJ);
  assert.equal(c.debutDeSemaine, false);
  assert.equal(c.lignes.find(l => l.eleve.prenom === "Dan").mots, "Rien depuis mar. 01/12");
  // Le lundi : la semaine commence, qui a travaillé la semaine d'avant n'est pas en retard (Ana, Eve) ;
  // Dan, sans rien depuis deux semaines pleines, reste signalé.
  c = o.lignesClasseCalcul(CLASSE, "2026-12-21");
  assert.equal(c.debutDeSemaine, true);
  assert.deepEqual(c.lignes.filter(l => /^Rien depuis/.test(l.mots)).map(l => l.eleve.prenom), ["Dan"]);
  assert.deepEqual(c.lignes.filter(l => l.sorte === "bien" || l.sorte === "regagner").map(l => l.eleve.prenom), ["Eve", "Ana"]);
  // Toute l'année : Dan a travaillé dans la période, mais plus depuis le 01/12 (deux semaines pleines) : il reste signalé.
  o.regler({sorte: "annee", depuis: ""});
  c = o.lignesClasseCalcul(CLASSE, AUJ);
  assert.equal(c.lignes.find(l => l.eleve.prenom === "Dan").mots, "Rien depuis mar. 01/12");
  assert.equal(c.lignes.find(l => l.eleve.prenom === "Ana").sorte, "bien");
  assert.equal(o.CLASSE_SEMAINES.silence, 2);
  o.regler({sorte: "4", depuis: ""});
});

test("« à féliciter » : 3 jours de travail par semaine finie de la période, en moyenne", () => {
  assert.equal(o.CLASSE_SEMAINES.feliciter, 3);
  const assidu = eleve(7, "Gus", {journal: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-15", "2026-12-16", "2026-12-17"].map(j => jour(j))});
  o.regler({sorte: "4", depuis: ""});
  const c = o.lignesClasseCalcul([assidu, CLASSE[0]], AUJ);
  assert.deepEqual(mots(c), ["Gus : tout va bien · à féliciter", "Ana : tout va bien"], "9 jours sur 3 semaines finies : oui ; 8 jours : pas encore");
});

test("au-delà de deux étoiles, « et N autres » ; un élève sans prénom garde sa ligne", () => {
  const trois = eleve(8, "", {etoiles: {[E1.cle]: {etat: "essai", tentes: 2}, [E2.cle]: {etat: "essai", tentes: 2}, [E3.cle]: {etat: "essai", tentes: 2}, [E4.cle]: {etat: "essai", tentes: 2}}, journal: [jour("2026-12-22")]});
  const c = o.lignesClasseCalcul([trois], AUJ);
  assert.equal(c.lignes[0].mots, `Bloque : ${E1.cle}\u00a0; ${E2.cle} et 2 autres`);
});

test("la page : la carte en haut de l'onglet, la même période que la fiche, rien par innerHTML, aucun mot genré, le téléphone", () => {
  assert.ok(page.indexOf('id="dc-semaines"') > 0 && page.indexOf('id="dc-semaines"') < page.indexOf('id="objectif"'), "au-dessus de « Notre classe, ensemble »");
  assert.match(page, /<strong>Ma classe, semaine par semaine<\/strong>/);
  const dessin = fonction("dessinerSemainesClasse") + fonction("dessinerListeSemaines") + fonction("phraseClasseCalcul") + fonction("ligneClasseCalcul");
  assert.doesNotMatch(dessin, /innerHTML|insertAdjacentHTML/);
  assert.doesNotMatch(dessin, /\bil a\b|\bqu’il\b|\bvenus?\b|\babsents?\b|\bseul\b/);
  assert.doesNotMatch(dessin.replace(/\/\/.*$/gm, ""), /minutes\b|secondes/, "aucun temps dans la liste de la classe");
  // Le même réglage que la fiche : les mêmes boutons, et la fiche redessine la liste.
  assert.match(fonction("dessinerSemainesClasse"), /dessinerListeSemaines\(corps, c, aujourdhui, dessinerSemainesClasse\)/);
  assert.match(fonction("contenuCalcul"), /boutonsPeriodeCalcul\(aujourdhui, redessinerPeriode\)/);
  assert.match(fonction("redessinerPeriode"), /dessinerFenetreEleve\(\);\s*if \(!\$\("dc-semaines"\)\.hidden\) dessinerSemainesClasse\(\);\s*if \(!\$\("cv-haut"\)\.hidden\) redessinerPeriodeConv\(\);/);
  assert.match(fonction("dessinerTableauCalcul"), /dessinerSemainesClasse\(\);/);
  // Un prénom ouvre la fiche ; « Copier la liste ».
  assert.match(fonction("dessinerListeSemaines"), /nom\.append\(lienFiche\(l\.eleve\)\);[\s\S]*boutonCopier\(/);
  // Les anciennes cartes sont parties.
  for (const mort of ["dc-aider-liste", "dc-qui", "dessinerAider", "dessinerQuiSentraine", "aiderCalcul"]) assert.ok(!page.includes(mort), `plus de ${mort}`);
  // La carte est vidée et cachée hors de l'onglet.
  assert.match(script, /"dc-ouest", "dc-semaines", "dc-rates"\]\.forEach/);
  assert.match(page, /@media \(max-width: 560px\) \{\s*table\.dcs thead \{ display: none; \}/);
});
