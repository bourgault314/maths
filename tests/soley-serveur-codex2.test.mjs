// Solèy, étape 3 : la relecture Codex n°2 (18/12/2026), côté PAGES du
// serveur — Mon espace (_serveur/public/index.php) et Ma classe
// (_serveur/public/prof/index.php), leur vrai code JOUÉ (comme
// tests/suivi-b3-aujourdhui.test.mjs et tests/suivi-s2-correctif-codex.test.mjs).
//   B1 — la copie de Mon espace garde la tuile Solèy FERMÉE (et redessine
//        quand une porte s'ouvre ou se ferme) ;
//   B2 — Solèy, une récompense, n'est jamais une étape « Aujourd'hui »
//        (élève ET professeur), sans rien changer pour les autres applis ;
//   B3 — une victoire Solèy du jour compte pour le dernier jour du bilan ;
//   C6 — la fiche dit les intitulés des points de cours.
// Le serveur (PHP) est gardé par _serveur/tests/lancer.php (« soley-codex2 »).

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = chemin => readFileSync(join(racine, chemin), "utf8");
const espace = lire("_serveur/public/index.php");
const prof = lire("_serveur/public/prof/index.php");
const BALISE = '<script nonce="<?= htmlspecialchars($nonce, ENT_QUOTES) ?>">';
const scriptProf = prof.slice(prof.indexOf(BALISE), prof.indexOf("</script>", prof.indexOf(BALISE)));
const exiger = createRequire(import.meta.url);
const SOLEY = exiger(join(racine, "_serveur/public/prof/soley-parcours.js"));
const FERME = "Solèy s’ouvre après ta séance de Défi calcul.";

function blocDepuis(source, position) {
  const ouvre = source.indexOf("{", position);
  let profondeur = 0;
  for (let i = ouvre; i < source.length; i += 1) {
    if (source[i] === "{") profondeur += 1;
    else if (source[i] === "}") { profondeur -= 1; if (profondeur === 0) return source.slice(position, i + 1); }
  }
  throw new Error("bloc non fermé");
}
function fonctionDe(source, nom) {
  const m = new RegExp(`(?:async )?function ${nom}\\(`).exec(source);
  assert.ok(m, `la page doit définir ${nom}()`);
  return blocDepuis(source, m.index);
}
function constante(source, nom) {
  const position = source.indexOf(`const ${nom} = `);
  assert.ok(position >= 0, `la page doit définir ${nom}`);
  let i = position + `const ${nom} = `.length, profondeur = 0, dansTexte = "";
  for (; i < source.length; i += 1) {
    const c = source[i];
    if (dansTexte) { if (c === dansTexte && source[i - 1] !== "\\") dansTexte = ""; continue; }
    if (c === '"' || c === "'" || c === "`") { dansTexte = c; continue; }
    if ("[{(".includes(c)) profondeur += 1;
    else if ("]})".includes(c)) profondeur -= 1;
    else if (c === ";" && profondeur === 0) break;
  }
  return source.slice(position, i + 1);
}

const APPLI = (cle, enPlus = {}) => ({cle, nom: cle, description: "", url: `https://mathsgo.re/${cle}.html`, ancre: null, disponible: true, ...enPlus});

// ------------------------------------------------------------ B1 : la copie de Mon espace

function laCopie() {
  const magasin = {};
  const stockage = () => ({getItem: k => (k in magasin ? magasin[k] : null), setItem: (k, v) => { magasin[k] = String(v); }, removeItem: k => { delete magasin[k]; }});
  const code = espace.slice(espace.indexOf('  const CLE_COPIE = "mathsgo-suivi-espace";'), espace.indexOf("  // Les tuiles du haut, notées à chaque lecture"));
  return {magasin, ...new Function("stockage", "lireCode", "hautCourant",
    `${code}\nreturn {lireCopie, garderCopie, ecrireCopie};`)(stockage, () => "ABC234", null)};
}

test("B1 — la copie de Mon espace garde la tuile Solèy FERMÉE : au retour (ou hors ligne), elle n'est pas un lien", () => {
  const {magasin, lireCopie, garderCopie} = laCopie();
  // La comparaison de ouvrir() (une constante locale, « fermes »), jouée telle quelle.
  const ouvrir = fonctionDe(espace, "ouvrir");
  const fermesDe = new Function(`${constante(ouvrir, "fermes")}\nreturn fermes;`)();
  const donnees = {prenom: "Léa", classe: "405", jour: [], applis: [APPLI("defi-calcul"), APPLI("soley", {ferme: FERME})]};
  garderCopie("ABC234", donnees, {});
  const copie = lireCopie("ABC234");
  assert.equal(copie.applis.find(a => a.cle === "soley").ferme, FERME, "la phrase est gardée");
  assert.equal(copie.applis.find(a => a.cle === "defi-calcul").ferme, undefined, "les autres tuiles : comme avant");
  // Une copie trafiquée : seule une chaîne courte vaut « fermée ».
  const brute = JSON.parse(magasin["mathsgo-suivi-espace"]);
  brute.applis[1].ferme = {texte: "x"};
  brute.applis[0].ferme = "  ";
  magasin["mathsgo-suivi-espace"] = JSON.stringify(brute);
  assert.deepEqual(lireCopie("ABC234").applis.map(a => a.ferme), [undefined, undefined]);
  brute.applis[1].ferme = "x".repeat(300);
  magasin["mathsgo-suivi-espace"] = JSON.stringify(brute);
  assert.equal(lireCopie("ABC234").applis[1].ferme.length, 120, "bornée");
  // Comparaison : la copie et la réponse du serveur disent-elles la même chose ?
  assert.notEqual(fermesDe(donnees.applis), fermesDe([APPLI("defi-calcul"), APPLI("soley")]), "ouverte depuis : différent");
  assert.equal(fermesDe(donnees.applis), fermesDe(lireCopie("ABC234").applis.map(a => (a.cle === "soley" ? {...a, ferme: FERME} : a))));
  // La porte dessinée depuis la copie : porteDe la rend sans lien (phraseFermee la lit).
  assert.match(fonctionDe(espace, "porteDe"), /const porte = document\.createElement\(fermee \? "div" : "a"\);/);
  assert.match(ouvrir, /else if \(copie && fermes\(donnees\.applis\) !== fermes\(copie\.applis\)\) \{[\s\S]{0,300}afficherEspace\(donnees, code, copie\.jauges\);\s*garderCopie\(code, donnees, copie\.jauges\);/, "une porte qui s'ouvre ou se ferme : redessinée tout de suite");
});

// ------------------------------------------------------------ B2 : Aujourd'hui

const debutJour = espace.indexOf("  // ===================================================== lot B1 : « Aujourd'hui »");
const finJour = espace.indexOf("  // ------------------------------------------------------- la séance en direct");
const SECTION_JOUR = espace.slice(debutJour, finJour);
const {etapesDuJour} = new Function("document", "$", "icone", "adresseAppli", "ouvrirAppli",
  `${SECTION_JOUR}\nreturn {etapesDuJour};`)({}, () => ({}), () => "", () => "", () => {});

test("B2 — Mon espace : Solèy n'est jamais l'étape du jour, ni dans la liste (même rangée avant) ni en automatique", () => {
  const cles = liste => liste.map(a => a.cle);
  assert.deepEqual(cles(etapesDuJour([APPLI("soley")], [])), [], "seul Solèy : pas d'étape du jour");
  assert.deepEqual(cles(etapesDuJour([APPLI("soley")], ["soley"])), [], "une liste qui nomme Solèy : sauté");
  assert.deepEqual(cles(etapesDuJour([APPLI("defi-calcul"), APPLI("soley")], ["soley", "defi-calcul"])), ["defi-calcul"]);
  assert.deepEqual(cles(etapesDuJour([APPLI("soley"), APPLI("splat"), APPLI("cours")], [])), ["splat", "cours"], "automatique : la première activité qui n'est pas Solèy");
  // Rien ne change pour les autres applis.
  assert.deepEqual(cles(etapesDuJour([APPLI("defi-tables"), APPLI("splat"), APPLI("cours")], [])), ["defi-tables", "cours"]);
  assert.deepEqual(cles(etapesDuJour([APPLI("defi-tables"), APPLI("splat"), APPLI("cours")], ["splat", "defi-tables", "cours"])), ["splat", "defi-tables", "cours"]);
  assert.deepEqual(cles(etapesDuJour([APPLI("coffres"), APPLI("flash-anzan")], [])), ["coffres"]);
});

test("B2 — Ma classe : Solèy n'est jamais proposé dans « Ma liste » ; les autres portes, comme avant", () => {
  const code = [constante(scriptProf, "HORS_DU_JOUR"), constante(scriptProf, "APPLIS"), fonctionDe(scriptProf, "clesLues"), fonctionDe(scriptProf, "portesDuJour")].join("\n");
  const portesDuJour = classe => new Function("classe", `${code}\nreturn portesDuJour();`)(classe);
  assert.deepEqual(portesDuJour({portes: ["defi-tables", "splat", "cours", "soley"]}), ["defi-tables", "splat", "cours"], "une réponse ancienne qui nommerait Solèy : pas proposé");
  assert.deepEqual(portesDuJour({portes: ["defi-calcul", "coffres", "flash-anzan", "defi-conversions"]}), ["coffres", "flash-anzan", "defi-calcul", "defi-conversions"], "les autres : dans l'ordre du catalogue, comme avant");
});

// ------------------------------------------------------------ B3 : le bilan de Ma classe

const SOURCES_BILAN = ["jourPlus", "lundiDuJour", "joursEntre", "pluriel", "moteurSuivi", "suiviApp", "eleveDe",
  "applisDuBilan", "bilanEleve", "coupureDe", "aiderDe", "feliciterDe", "nomDeLAppli", "nomCompetenceCalcul", "nomModuleCalcul",
  // (Étape 4, 19/12/2026 : « À aider » nomme le niveau où l'élève bloque dans Solèy.)
  "dateLisible", "jourSoley", "nomNiveauSoley", "joursBloqueSoley"]
  .map(n => fonctionDe(scriptProf, n)).join("\n");
const CONSTANTES_BILAN = ["APPLIS", "RANGS_AIDER", "JOURS_ABSENT", "memoSuivi"].map(n => constante(scriptProf, n)).join("\n");
function bilanRejoue(tableaux) {
  return new Function("PARCOURS", "CALCUL", "CALCUL_CORE", "SPLAT", "COFFRES", "ANZAN", "tableaux",
    `let eleves = [];\n${CONSTANTES_BILAN}\n${SOURCES_BILAN}\nreturn {bilanEleve, aiderDe};`)(null, null, null, null, null, null, tableaux);
}
const AUJ = "2026-12-18";
const lireSoley = parcours => Object.assign({}, SOLEY.resumeProf(parcours), {lisible: true, commence: true});

test("B3 — une victoire Solèy du jour = un jour de travail : pas « Rien de fini, dans aucune appli »", () => {
  const gagne = SOLEY.noterVictoire(SOLEY.creer(), "lg01", {fruits: 0, pieces: 1}, AUJ);
  const ouvert = SOLEY.noterOuverture(SOLEY.creer(), "lg02", AUJ);
  const eleve = (id, parcours) => ({id, prenom: `É${id}`, maj_le: `${AUJ}T10:00:00Z`, parcours, lu: lireSoley(parcours), acces: {applis: ["soley"]}});
  const tableaux = {soley: [eleve(1, gagne), eleve(2, ouvert)], "defi-tables": [{id: 1, maj_le: null, parcours: null}, {id: 2, maj_le: null, parcours: null}]};
  const p = bilanRejoue(tableaux);
  const lea = p.bilanEleve(1, AUJ);
  assert.equal(lea.dernier, AUJ, "le dernier jour de travail : la victoire Solèy");
  assert.equal(lea.absent, null, "ni absente, ni « rien de fini »");
  assert.ok(!lea.aider.some(a => a.genre === "absent"), "pas de « Faire une première séance ensemble »");
  const noe = p.bilanEleve(2, AUJ);
  assert.deepEqual(noe.absent, {aucun: true}, "un niveau seulement ouvert n'est pas une victoire : comme avant");
  // Une victoire d'il y a trois semaines : « Rien depuis 21 jours ».
  const vieux = SOLEY.noterVictoire(SOLEY.creer(), "lg01", {fruits: 0, pieces: 1}, "2026-11-27");
  const q = bilanRejoue({soley: [eleve(3, vieux)]});
  assert.equal(q.bilanEleve(3, AUJ).absent.jours, 21);
  // Pas de colonne hebdomadaire : les semaines ne bougent pas.
  assert.deepEqual(lea.semaines.map(s => s.jours), [0, 0, 0, 0]);
  assert.equal(lea.jours.size, 0);
});

// ------------------------------------------------------------ C6 : la fiche

test("C6 — la fiche Solèy dit « Le sixième », plus « sixieme »", () => {
  const code = ["dateLisible", "jourSoley", "nomNiveauSoley", "ficheChiffres", "paragrapheVide", "contenuSoley", "el"].map(n => fonctionDe(scriptProf, n)).join("\n");
  class Noeud {
    constructor(nom) { this.nom = nom; this.enfants = []; this.className = ""; this._t = ""; this.attributs = {}; this.dataset = {}; this.style = {}; }
    set textContent(v) { this.enfants = []; this._t = String(v); }
    get textContent() { return this.enfants.length ? this.enfants.map(e => (typeof e === "string" ? e : e.textContent)).join("") : this._t; }
    append(...n) { this.enfants.push(...n); }
    appendChild(n) { this.enfants.push(n); return n; }
    setAttribute(k, v) { this.attributs[k] = v; }
    get classList() { const n = this; return {add(c) { n.className += " " + c; }}; }
  }
  const documentFaux = {createElement: nom => new Noeud(nom), createTextNode: t => t};
  let p = SOLEY.noterVictoire(SOLEY.creer(), "lg09", {fruits: 0, pieces: 3}, AUJ);
  p = SOLEY.noterCours(p, "sixieme", AUJ);
  p = SOLEY.noterCours(p, "equivalence", AUJ);
  const contenu = new Function("document", "SOLEY", `${code}\nreturn contenuSoley;`)(documentFaux, SOLEY);
  const texte = contenu({lu: lireSoley(p)}).textContent;
  assert.match(texte, /Points de cours vus/);
  assert.match(texte, /Le sixième · /);
  assert.match(texte, /La même part, écrite autrement · /);
  assert.doesNotMatch(texte, /sixieme|equivalence/);
});

// ====================================================== relecture Codex n°3 (18/12/2026)
// Les mêmes pages, pour les points de la relecture n°3 côté serveur : C6 (B1
// exécuté dans un DOM), A10 (la dernière victoire du bilan), B8 (la ligne de
// Ma classe). Le reste (A12, C7, C8) : _serveur/tests/lancer.php.

// Un petit DOM (le faux des autres tests, assez pour porteDe).
class NoeudDom {
  constructor(nom) { this.tagName = nom.toUpperCase(); this.enfants = []; this.attributs = {}; this.dataset = {}; this.ecouteurs = {}; this.className = ""; this._t = "";
    this.style = {proprietes: {}, setProperty: (k, v) => { this.style.proprietes[k] = v; }}; }
  set textContent(v) { this.enfants = []; this._t = String(v); }
  get textContent() { return this.enfants.length ? this.enfants.map(e => (typeof e === "string" ? e : e.textContent)).join("") : this._t; }
  set innerHTML(v) { this.enfants = []; this._t = ""; this.html = String(v); }
  append(...n) { this.enfants.push(...n); }
  appendChild(n) { this.enfants.push(n); return n; }
  setAttribute(k, v) { this.attributs[k] = String(v); }
  getAttribute(k) { return k in this.attributs ? this.attributs[k] : null; }
  get href() { return this.attributs.href || ""; }
  set href(v) { this.attributs.href = String(v); }
  addEventListener(t, f) { (this.ecouteurs[t] = this.ecouteurs[t] || []).push(f); }
}

test("C6 / B1 (n°3) — porteDe EXÉCUTÉE : la tuile Solèy fermée de la copie n'est pas un lien (pas de href) ; rouverte, le lien revient", () => {
  const {garderCopie, lireCopie} = laCopie();
  const code = ["phraseFermee", "porteDe"].map(n => fonctionDe(espace, n)).join("\n")
    + "\n" + ["TEINTES", "TEINTE_DEFAUT", "PORTES_LONGUES"].map(n => constante(espace, n)).join("\n");
  const adresses = [];
  const porteDe = new Function("document", "icone", "adresseAppli", "ouvrirAppli", "ligneDe", "insigneDe", "pastilleMonde", "ETATS_MONDE", "dessinCeintureConv", "texteCourt",
    `${code}\nreturn porteDe;`)({createElement: nom => new NoeudDom(nom)}, () => "<svg></svg>",
    (appli, billet) => { adresses.push(appli.cle); return `${appli.url}#b=${billet}`; }, () => {},
    () => { const l = new NoeudDom("span"); l.textContent = "Prêt"; return l; }, () => null, () => null, {}, () => null, t => t);
  garderCopie("ABC234", {prenom: "Léa", classe: "405", jour: [], applis: [APPLI("soley", {ferme: FERME})]}, {});
  const fermee = porteDe(lireCopie("ABC234").applis[0], null, {billet: "0123456789abcdef0123456789abcdef"}, "ABC234", 0).enfants[0];
  assert.equal(fermee.tagName, "DIV", "fermée (lue dans la copie, au retour ou hors ligne) : pas un lien");
  assert.equal(fermee.getAttribute("href"), null, "aucune adresse");
  assert.equal(fermee.getAttribute("aria-disabled"), "true");
  assert.deepEqual(fermee.ecouteurs, {}, "aucun clic");
  assert.match(fermee.textContent, /Solèy s’ouvre après ta séance de Défi calcul\./, "la phrase à la place de la ligne");
  assert.deepEqual(adresses, [], "aucun billet demandé");
  garderCopie("ABC234", {prenom: "Léa", classe: "405", jour: [], applis: [APPLI("soley")]}, {});
  const ouverte = porteDe(lireCopie("ABC234").applis[0], null, {billet: "0123456789abcdef0123456789abcdef"}, "ABC234", 0).enfants[0];
  assert.equal(ouverte.tagName, "A", "rouverte : le lien revient");
  assert.match(ouverte.getAttribute("href"), /^https:\/\/mathsgo\.re\/soley\.html#b=[0-9a-f]{32}$/);
  assert.equal((ouverte.ecouteurs.click || []).length, 1);
});

test("A10 (n°3) — le bilan : une victoire Solèy d'il y a 3 mois, suivie de 60 jours d'ouvertures, compte encore ; une date future abîmée ne la cache pas", () => {
  const jourPlus = (jour, n) => { const d = new Date(`${jour}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  let p = SOLEY.noterVictoire(SOLEY.creer(), "lg01", {fruits: 0, pieces: 1}, "2026-09-01");
  for (let k = 1; k <= 60; k += 1) p = SOLEY.noterOuverture(p, "lg02", jourPlus("2026-09-01", k));
  const eleve = (id, parcours) => ({id, prenom: `É${id}`, maj_le: `${AUJ}T10:00:00Z`, parcours, lu: lireSoley(parcours), acces: {applis: ["soley"]}});
  const vieux = bilanRejoue({soley: [eleve(1, p)]}).bilanEleve(1, AUJ);
  assert.equal(vieux.dernier, "2026-09-01", "le dernier jour de travail : la vraie victoire, au-delà du journal glissant");
  assert.equal(vieux.absent.jours, 108, "« Rien depuis 108 jours », pas « Rien de fini »");
  const brut = JSON.parse(JSON.stringify(SOLEY.noterVictoire(SOLEY.creer(), "lg01", {fruits: 0, pieces: 1}, "2026-12-15")));
  brut.n.lg03 = {r: "2027-02-01", o: "2027-02-01", d: "2027-02-01"};
  const futur = bilanRejoue({soley: [eleve(2, brut)]}).bilanEleve(2, AUJ);
  assert.equal(futur.dernier, "2026-12-15", "la date future est écartée, la vraie victoire reste");
  assert.equal(futur.absent, null);
  // Le bilan d'une semaine passée (son dimanche) : la victoire la plus récente jusqu'à ce jour-là,
  // même s'il y en a une plus récente depuis (la page choisit dans joursVictoire).
  let deux = SOLEY.noterVictoire(SOLEY.creer(), "lg01", {fruits: 0, pieces: 1}, "2026-12-10");
  deux = SOLEY.noterVictoire(deux, "lg02", {fruits: 0, pieces: 1}, "2026-12-17");
  assert.equal(bilanRejoue({soley: [eleve(3, deux)]}).bilanEleve(3, "2026-12-13").dernier, "2026-12-10", "au dimanche 13 : la victoire du 10");
  assert.equal(bilanRejoue({soley: [eleve(4, brut)]}).bilanEleve(4, "2026-12-13").dernier ?? null, null, "aucune victoire avant le 13");
});

test("B8 (n°3) — Ma classe : « Visible par toute la 405 · fermé en ce moment » ; les trois réglages en mots", () => {
  const texte = new Function(`${scriptProf.slice(scriptProf.indexOf("const SOLEY_TOUJOURS"), scriptProf.indexOf("function ouvertureDeLaClasse"))}\n${fonctionDe(scriptProf, "texteOuvertureSoley")}\nreturn texteOuvertureSoley;`)();
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(texte), ["toujours ouvert", "s’ouvre après une séance de Défi calcul", "fermé en ce moment", "ouvert en ce moment",
    "s’ouvre après une séance de Défi tables", "s’ouvre après une séance de Défi calcul ou de Défi tables", "s’ouvre après une séance de Défi calcul et une de Défi tables"]);
  const poser = fonctionDe(scriptProf, "poserQuiVoit");
  assert.match(poser, /cle === "soley" \? `Visible par toute la \$\{classe\.libelle\}` : `Ouvert à toute la \$\{classe\.libelle\}`/);
  assert.doesNotMatch(scriptProf, /en ce moment \(à la main\)/);
});
