// Solèy, étapes 4 et 5 (19/12/2026) : Ma classe voit qui bloque, et ouvre le
// niveau. Le VRAI code de la page (_serveur/public/prof/index.php), JOUÉ dans
// un petit DOM (comme tests/soley-serveur-codex2.test.mjs), avec la copie du
// moteur (prof/soley-parcours.js) :
//   - l'onglet Solèy : « Bloque sur » (colonne et ligne sous le prénom au
//     téléphone), le tri « bloqués d'abord » ;
//   - la fiche : « Bloque sur : <niveau> (<monde>) », « Voir ce niveau ↗ »,
//     fruits et pièces, points de cours ;
//   - « À aider » de La classe : un blocage Solèy ;
//   - le lien est celui du moteur (lienDuNiveau, relu par niveauDuLien() du
//     jeu : tests/soley-parcours.test.mjs), jamais une chaîne de la page.
// Trois élèves : bloqué, pas bloqué, jamais joué.
// La recette au navigateur : tests/soley-ma-classe-ecrans.cjs.

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = chemin => readFileSync(join(racine, chemin), "utf8");
const prof = lire("_serveur/public/prof/index.php");
const BALISE = '<script nonce="<?= htmlspecialchars($nonce, ENT_QUOTES) ?>">';
const scriptProf = prof.slice(prof.indexOf(BALISE), prof.indexOf("</script>", prof.indexOf(BALISE)));
const exiger = createRequire(import.meta.url);
const SOLEY = exiger(join(racine, "_serveur/public/prof/soley-parcours.js"));

function blocDepuis(source, position) {
  const ouvre = source.indexOf("{", position);
  let profondeur = 0;
  for (let i = ouvre; i < source.length; i += 1) {
    if (source[i] === "{") profondeur += 1;
    else if (source[i] === "}") { profondeur -= 1; if (profondeur === 0) return source.slice(position, i + 1); }
  }
  throw new Error("bloc non fermé");
}
function fonctionDe(nom) {
  const m = new RegExp(`(?:async )?function ${nom}\\(`).exec(scriptProf);
  assert.ok(m, `la page doit définir ${nom}()`);
  return blocDepuis(scriptProf, m.index);
}
function constante(nom) {
  const position = scriptProf.indexOf(`const ${nom} = `);
  assert.ok(position >= 0, `la page doit définir ${nom}`);
  let i = position + `const ${nom} = `.length, profondeur = 0, dansTexte = "";
  for (; i < scriptProf.length; i += 1) {
    const c = scriptProf[i];
    if (dansTexte) { if (c === dansTexte && scriptProf[i - 1] !== "\\") dansTexte = ""; continue; }
    if (c === '"' || c === "'" || c === "`") { dansTexte = c; continue; }
    if ("[{(".includes(c)) profondeur += 1;
    else if ("]})".includes(c)) profondeur -= 1;
    else if (c === ";" && profondeur === 0) break;
  }
  return scriptProf.slice(position, i + 1);
}

// Un petit DOM : assez pour el(), la ligne du tableau, la fiche.
class Noeud {
  constructor(nom) { this.tagName = nom.toUpperCase(); this.enfants = []; this.attributs = {}; this.dataset = {}; this.ecouteurs = {}; this.className = ""; this._t = ""; this.style = {}; this.title = ""; }
  set textContent(v) { this.enfants = []; this._t = String(v); }
  get textContent() { return this.enfants.length ? this.enfants.map(e => (typeof e === "string" ? e : e.textContent)).join("") : this._t; }
  set innerHTML(v) { throw new Error("innerHTML interdit ici : " + v); }
  append(...n) { this.enfants.push(...n); }
  appendChild(n) { this.enfants.push(n); return n; }
  setAttribute(k, v) { this.attributs[k] = String(v); }
  getAttribute(k) { return k in this.attributs ? this.attributs[k] : null; }
  get href() { return this.attributs.href || ""; }
  set href(v) { this.attributs.href = String(v); }
  get classList() { const n = this; return {add(c) { n.className = `${n.className} ${c}`.trim(); }, contains(c) { return n.className.split(/\s+/).includes(c); }}; }
  addEventListener(t, f) { (this.ecouteurs[t] = this.ecouteurs[t] || []).push(f); }
  tous(predicat, liste = []) { this.enfants.forEach(e => { if (typeof e !== "string") { if (predicat(e)) liste.push(e); e.tous(predicat, liste); } }); return liste; }
}
const documentFaux = {createElement: nom => new Noeud(nom), createTextNode: t => t};

const AUJ = "2026-12-18";
const nieme = (monde, k) => SOLEY.CARTE_NIVEAUX.filter(l => l[1] === monde && !l[7]).map(l => SOLEY.nomDuNiveau(l[0])).sort((a, b) => a.place - b.place)[k - 1].id;
const gagner = (p, id, jour, fruits = 0, pieces = 9) => SOLEY.noterVictoire(SOLEY.noterOuverture(p, id, jour), id, {fruits, pieces}, jour);
// lireSoley de la page, joué tel quel.
const lireSoley = new Function("SOLEY", `${fonctionDe("lireSoley")}\nreturn lireSoley;`)(SOLEY);

const COINCE = nieme("lagon", 4);
function parcoursBloque() {
  let p = SOLEY.creer();
  for (let k = 1; k <= 3; k += 1) p = gagner(p, nieme("lagon", k), "2026-12-10", 1, 2);
  p = SOLEY.noterCours(p, "demi", "2026-12-10");
  ["2026-12-14", "2026-12-16", AUJ].forEach(j => { p = SOLEY.noterOuverture(p, COINCE, j); });
  return SOLEY.noterCoupDePouce(p, COINCE, AUJ);
}
function parcoursLibre() {
  let p = SOLEY.creer();
  for (let k = 1; k <= 4; k += 1) p = gagner(p, nieme("lagon", k), "2026-12-17", 0, 3);
  return SOLEY.noterOuverture(p, nieme("lagon", 5), AUJ); // un seul jour : pas bloqué
}
const ELEVES = () => [
  {id: 1, prenom: "Léa", code: "AAA111", maj_le: `${AUJ}T10:00:00Z`, parcours: parcoursBloque()},
  {id: 2, prenom: "Noé", code: "BBB222", maj_le: `${AUJ}T10:00:00Z`, parcours: parcoursLibre()},
  {id: 3, prenom: "Camille", code: "CCC333", maj_le: null, parcours: null}
].map(e => Object.assign(e, {lu: lireSoley(e.parcours)}));

// ------------------------------------------------------------ les briques
const SOURCES_SOLEY = ["dateLisible", "jourSoley", "nomNiveauSoley", "joursBloqueSoley", "lienVoirNiveauSoley", "el", "ficheChiffres", "paragrapheVide", "contenuSoley"]
  .map(fonctionDe).join("\n");
const briques = (moteur = SOLEY) => new Function("document", "SOLEY", `${SOURCES_SOLEY}\nreturn {joursBloqueSoley, lienVoirNiveauSoley, contenuSoley, nomNiveauSoley};`)(documentFaux, moteur);

test("joursBloqueSoley : les jours d'essai, le coup de pouce, depuis quand — en mots", () => {
  const {joursBloqueSoley} = briques();
  const b = SOLEY.bloqueSur(parcoursBloque());
  assert.equal(b.id, COINCE);
  assert.match(joursBloqueSoley(b), /^3 jours d’essai · coup de pouce ouvert · depuis le lun\. 14\/12$/);
  assert.equal(joursBloqueSoley(b, true), "3 jours d’essai · coup de pouce ouvert", "sans le jour (« À aider »)");
  assert.equal(joursBloqueSoley({jours: 10}), "10 jours d’essai ou plus");
  assert.equal(joursBloqueSoley({jours: 0, coupDePouce: true}), "coup de pouce ouvert");
  assert.equal(joursBloqueSoley(null), "");
  assert.equal(joursBloqueSoley({jours: "<b>", coupDePouce: "oui", depuis: "<img>"}), "", "rien d'abîmé ne passe");
});

test("lienVoirNiveauSoley : l'adresse du MOTEUR (lienDuNiveau), un nouvel onglet, noopener ; rien sans moteur ou sans adresse sûre", () => {
  const {lienVoirNiveauSoley} = briques();
  const b = SOLEY.bloqueSur(parcoursBloque());
  const lien = lienVoirNiveauSoley(b);
  assert.equal(lien.tagName, "A");
  assert.equal(lien.getAttribute("href"), SOLEY.lienDuNiveau(COINCE));
  assert.equal(lien.getAttribute("href"), `https://mathsgo.re/outils/club_maths/soley.html?niveau=${SOLEY.nomDuNiveau(COINCE).lien}&classe`);
  assert.deepEqual([lien.target, lien.rel, lien.className, lien.textContent], ["_blank", "noopener", "soley-voir", "Voir ce niveau ↗"]);
  assert.equal(lienVoirNiveauSoley(b, true).className, "bouton secondaire soley-voir");
  // Le clic n'ouvre pas aussi la fiche (le lien est dans la ligne du tableau).
  let arrete = false;
  lien.ecouteurs.click.forEach(f => f({stopPropagation: () => { arrete = true; }}));
  assert.ok(arrete);
  assert.equal(lienVoirNiveauSoley({id: "lg99", nom: "x"}), null, "niveau inconnu");
  assert.equal(briques(null).lienVoirNiveauSoley(b), null, "moteur absent");
  assert.equal(briques({lienDuNiveau: () => "javascript:alert(1)"}).lienVoirNiveauSoley(b), null, "une adresse qui n'est pas celle du jeu : pas de lien");
  // La page n'écrit jamais l'adresse du jeu elle-même.
  assert.doesNotMatch(scriptProf, /soley\.html\?niveau=/);
});

test("la fiche : bloqué (« Bloque sur », « Voir ce niveau », fruits, pièces, cours) / pas bloqué / jamais joué", () => {
  const {contenuSoley} = briques();
  const [lea, noe, camille] = ELEVES();
  const fiche = contenuSoley(lea);
  const texte = fiche.textContent.replace(/\u00a0/g, " ");
  const nom = SOLEY.nomDuNiveau(COINCE);
  assert.ok(texte.includes(`Bloque sur : ${nom.nom} (Le lagon, niveau ${nom.place})`), texte);
  assert.match(texte, /3 jours d’essai · coup de pouce ouvert · depuis le lun\. 14\/12 · dernier essai ven\. 18\/12/);
  assert.match(texte, /Monde en cours/);
  assert.match(texte, /Points de cours vus/);
  assert.match(texte, /Le demi · /);
  assert.match(texte, / pièces? \((solution|avec tous les fruits) : \d+\)/);
  const liens = fiche.tous(n => n.tagName === "A");
  assert.equal(liens.length, 1);
  assert.equal(liens[0].getAttribute("href"), SOLEY.lienDuNiveau(COINCE));
  assert.match(liens[0].className, /bouton/);
  const libre = contenuSoley(noe).textContent;
  assert.doesNotMatch(libre, /Bloque sur|Voir ce niveau/);
  assert.equal(contenuSoley(noe).tous(n => n.tagName === "A").length, 0);
  assert.equal(contenuSoley(camille).textContent, "Rien reçu pour l’instant.");
});

// ------------------------------------------------------------ le tableau de l'onglet
function tableau(liste) {
  const zones = {};
  const $ = id => (zones[id] = zones[id] || new Noeud("div"));
  const code = [SOURCES_SOLEY, ...["dessinerTableauSoley", "celluleNomTexte", "large", "finirLigne", "indiceTelephone", "boutonGeste", "menuGestes", "resumeDeLaClasse", "aDuTravail", "pluriel"].map(fonctionDe)].join("\n");
  const dessiner = new Function("document", "SOLEY", "$", "nomAffiche", "peutRevenir", "messager", "ouvrirFenetreEleve", "eleves", "appliAffichee", "droitClasse",
    `${code}\nreturn dessinerTableauSoley;`)(documentFaux, SOLEY, $, e => e.prenom || "", () => false, () => {}, () => {}, liste, "soley", "lecture");
  const corps = new Noeud("tbody");
  dessiner(corps, false, liste);
  return corps.enfants;
}

test("l'onglet : « Bloque sur » dans sa colonne (avec le lien) et sous le prénom au téléphone ; rien pour qui ne bloque pas ou n'a jamais joué", () => {
  const [lea, noe, camille] = tableau(ELEVES());
  const nom = SOLEY.nomDuNiveau(COINCE);
  // Colonnes : Élève, Niveaux réussis, Soleils, Bloque sur, Dernière fois, ⋯, ›.
  const bloque = lea.enfants[3];
  assert.equal(bloque.className, "soley-bloque large");
  assert.ok(bloque.textContent.startsWith(`Le lagon ${nom.place} · ${nom.nom}3 jours d’essai`), bloque.textContent);
  assert.equal(bloque.tous(n => n.tagName === "A")[0].getAttribute("href"), SOLEY.lienDuNiveau(COINCE));
  // Sous le prénom (APRÈS finirLigne, qui remplace le contenu de la cellule par le bouton).
  const indice = lea.enfants[0].tous(n => /indice-tel/.test(n.className));
  assert.equal(indice.length, 1);
  assert.equal(indice[0].className, "indice-tel fort soley-indice");
  assert.equal(indice[0].textContent, `bloque : Le lagon ${nom.place}`);
  assert.equal(lea.enfants[0].tous(n => n.className === "lien-eleve")[0].textContent, "Léa", "le bouton du prénom ne porte que le prénom");
  assert.match(lea.enfants[2].textContent, /^☀ \d+ \/ \d+$/);
  assert.equal(lea.enfants[1].tous(n => n.className === "soley-monde")[0].textContent, "Le lagon");
  for (const ligne of [noe, camille]) {
    assert.equal(ligne.enfants[3].textContent, "—");
    assert.equal(ligne.enfants[3].className, "sans large");
    assert.equal(ligne.enfants[0].tous(n => /indice-tel/.test(n.className)).length, 0);
    assert.equal(ligne.tous(n => n.tagName === "A").length, 0);
  }
  assert.equal(camille.enfants[2].textContent, "—");
});

test("le tri « Bloque sur » : au premier toucher, ceux qui bloquent d'abord (le plus récent en tête), puis ceux qui jouent, puis les autres", () => {
  const liste = ELEVES();
  // Un second élève bloqué, plus ancien.
  let p = SOLEY.creer();
  ["2026-12-01", "2026-12-03"].forEach(j => { p = SOLEY.noterOuverture(p, nieme("canne", 2), j); });
  liste.push({id: 4, prenom: "Inès", code: "DDD444", maj_le: "2026-12-03T10:00:00Z", parcours: p, lu: lireSoley(p)});
  const trier = new Function("eleves", "tri", "appliAffichee", "ordreDeLaFeuille", `${fonctionDe("trierEleves")}\ntrierEleves();`);
  const ordreFeuille = l => [...l].sort((a, b) => a.prenom.localeCompare(b.prenom, "fr"));
  trier(liste, {colonne: "soley-bloque", sens: -1}, "soley", ordreFeuille);
  assert.deepEqual(liste.map(e => e.prenom), ["Léa", "Inès", "Noé", "Camille"]);
  trier(liste, {colonne: "soley-bloque", sens: 1}, "soley", ordreFeuille);
  assert.deepEqual(liste.map(e => e.prenom), ["Camille", "Noé", "Inès", "Léa"]);
  // La colonne est un titre qui trie, comme les autres.
  assert.match(prof, /<th class="large"><button type="button" data-tri="soley-bloque">Bloque sur<\/button><\/th>/);
  assert.match(constante("TRIS"), /"soley": \["prenom", "soley-reussis", "soley-soleils", "soley-bloque", "date"\]/);
});

// ------------------------------------------------------------ « À aider »
const SOURCES_BILAN = ["jourPlus", "lundiDuJour", "joursEntre", "pluriel", "moteurSuivi", "suiviApp", "eleveDe",
  "applisDuBilan", "bilanEleve", "coupureDe", "oublieAvant", "aiderDe", "feliciterDe", "nomDeLAppli", "nomCompetenceCalcul", "nomModuleCalcul",
  "dateLisible", "jourSoley", "nomNiveauSoley", "joursBloqueSoley"].map(fonctionDe).join("\n");
const CONSTANTES_BILAN = ["APPLIS", "RANGS_AIDER", "JOURS_ABSENT", "memoSuivi"].map(constante).join("\n");
const bilanRejoue = tableaux => new Function("PARCOURS", "CALCUL", "CALCUL_CORE", "SPLAT", "COFFRES", "ANZAN", "tableaux",
  `let eleves = [];\n${CONSTANTES_BILAN}\n${SOURCES_BILAN}\nreturn {bilanEleve};`)(null, null, null, null, null, null, tableaux);

test("« À aider » de La classe : un blocage Solèy (la règle de la colonne), avec le niveau pour « Voir ce niveau » ; rien pour les autres", () => {
  const liste = ELEVES();
  const {bilanEleve} = bilanRejoue({soley: liste});
  const lea = bilanEleve(1, AUJ);
  const soley = lea.aider.filter(a => a.appli === "soley");
  assert.equal(soley.length, 1);
  const nom = SOLEY.nomDuNiveau(COINCE);
  assert.deepEqual([soley[0].genre, soley[0].rang, soley[0].texte], ["bloque", 1, `Le lagon ${nom.place} · ${nom.nom} : 3 jours d’essai · coup de pouce ouvert`]);
  assert.match(soley[0].faire, /Voir ce niveau/);
  assert.equal(soley[0].lien.soley.id, COINCE);
  assert.deepEqual(bilanEleve(2, AUJ).aider, [], "Noé ne bloque pas : rien");
  assert.ok(!bilanEleve(3, AUJ).aider.some(a => a.appli === "soley"), "Camille n'a jamais joué : seulement « Rien reçu »");
  // Un parcours illisible (moteur absent) : rien.
  const {bilanEleve: sansMoteur} = bilanRejoue({soley: liste.map(e => Object.assign({}, e, {lu: Object.assign({}, e.lu, {lisible: false})}))});
  assert.ok(!sansMoteur(1, AUJ).aider.some(a => a.appli === "soley"));
});

test("« À voir » de la fiche : « Voir ce niveau ↗ » pour Solèy ; Défi calcul garde « ouvrir en classe ↗ »", () => {
  const contenu = fonctionDe("contenuEnsemble");
  assert.match(contenu, /const voirSoley = raison\.lien && raison\.lien\.soley \? lienVoirNiveauSoley\(raison\.lien\.soley\) : null;/);
  assert.match(contenu, /else if \(raison\.lien && !raison\.lien\.soley\) faire\.append\(document\.createTextNode\(" "\), lienOuvrirEnClasse\(raison\.lien\.module, raison\.lien\.niveau\)\);/);
});
