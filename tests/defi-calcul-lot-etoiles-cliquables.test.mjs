import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";

// Défi calcul, lot « les étoiles se touchent » (vue prof, 16/12/2026, demande
// de Gwenaël : « je vois l'élève, il a du mal sur une étoile, je clique
// dessus et ça m'emmène sur cette étoile »).
//
// « ouvrir en classe ↗ » existait dans « Où ça bloque » et dans les cartes
// de la classe. Désormais le NOM d'une étoile est lui-même un lien, partout
// où la liste de la classe et la fiche l'écrivent : « Bloque : … » et « À
// regagner : … » de « Ma classe, semaine par semaine », « Ses semaines »,
// les journées, « Ses étoiles ». Il ouvre l'étoile dans Défi calcul, en mode
// professeur, dans un nouvel onglet.

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const page = readFileSync(join(racine, "_serveur/public/prof/index.php"), "utf8");
function fonction(nom) {
  const position = page.indexOf(`function ${nom}(`);
  assert.ok(position > 0, `la page doit définir ${nom}()`);
  let profondeur = 0;
  for (let i = page.indexOf("{", position); i < page.length; i += 1) {
    if (page[i] === "{") profondeur += 1;
    else if (page[i] === "}") { profondeur -= 1; if (profondeur === 0) return page.slice(position, i + 1); }
  }
  throw new Error("bloc non fermé");
}

// Un faux document, juste assez pour exécuter les deux fonctions.
function faux() {
  const noeud = tag => ({tag, enfants: [], attributs: {}, append(...x) { this.enfants.push(...x); }, get texte() { return this.enfants.map(e => (typeof e === "string" ? e : e.texte !== undefined ? e.texte : "")).join("") || this.textContent || ""; }});
  return {createElement: noeud, createTextNode: t => ({texte: t}), createDocumentFragment: () => noeud("#fragment")};
}
const outils = new Function("document", `
  const APPLI_CALCUL = "https://mathsgo.re/outils/calcul_mental/defi_calcul_modules.html";
  const nomCompetenceCalcul = (module, niveau) => "étoile " + module + "-" + niveau;
  ${fonction("lienOuvrirEnClasse")}
  ${fonction("lienEtoileCalcul")}
  ${fonction("liensEtoilesCalcul")}
  return {lienEtoileCalcul, liensEtoilesCalcul};
`)(faux());

test("le nom d'une étoile est un lien : l'étoile, en mode professeur, dans un nouvel onglet", () => {
  const a = outils.lienEtoileCalcul({module: "A2", niveau: 3});
  assert.equal(a.tag, "a");
  assert.equal(a.href, "https://mathsgo.re/outils/calcul_mental/defi_calcul_modules.html?prof=1&module=A2&niveau=3");
  assert.deepEqual([a.target, a.rel, a.className, a.textContent], ["_blank", "noopener", "dc-etoile-lien", "étoile A2-3"]);
  assert.equal(a.title, "Ouvrir cette étoile dans Défi calcul, en mode professeur (nouvel onglet)");
});

test("plusieurs noms : chacun son lien, séparés par un point-virgule", () => {
  const f = outils.liensEtoilesCalcul([{module: "A1", niveau: 1}, {module: "M1", niveau: 2}, {module: "A2", niveau: 3}]);
  assert.deepEqual(f.enfants.map(e => (e.tag ? `<${e.textContent}>` : e.texte)), ["<étoile A1-1>", "\u00a0; ", "<étoile M1-2>", "\u00a0; ", "<étoile A2-3>"]);
  assert.equal(outils.liensEtoilesCalcul([]).enfants.length, 0);
});

test("la liste de la classe : « Bloque : … » et « À regagner : … » gardent leurs mots, les noms en liens, « et 2 autres » en texte", () => {
  const ligne = fonction("ligneClasseCalcul");
  assert.match(ligne, /mots: `Bloque : \$\{nomsClasseCalcul\(f\.bloque\)\}`, debut: "Bloque : ", aOuvrir: f\.bloque\}/);
  assert.match(ligne, /mots: `À regagner : \$\{nomsClasseCalcul\(f\.regagner\)\}`, debut: "À regagner : ", aOuvrir: f\.regagner\}/);
  // (24/12/2026 : la liste sert aussi à Défi conversions ; les liens de Défi calcul par défaut.)
  assert.match(fonction("dessinerSemainesClasse"), /dessinerListeSemaines\(corps, c, aujourdhui, dessinerSemainesClasse\);/);
  assert.match(page, /function dessinerListeSemaines\(corps, c, aujourdhui, redessiner, liens = liensEtoilesCalcul\)/);
  const dessin = fonction("dessinerListeSemaines");
  assert.match(dessin, /const voir = el\("td", `dcs-v \$\{l\.sorte\}`, l\.aOuvrir \? "" : l\.mots\);/);
  assert.match(dessin, /voir\.append\(document\.createTextNode\(l\.debut\), liens\(l\.aOuvrir\.slice\(0, CLASSE_SEMAINES\.noms\)\)\);/);
  assert.match(dessin, /if \(reste > 0\) voir\.append\(document\.createTextNode\(` et \$\{reste\} autre\$\{reste > 1 \? "s" : ""\}`\)\);/);
});

test("la fiche : « Ses semaines », les journées et « Ses étoiles » écrivent des liens ; « Où ça bloque » garde « ouvrir en classe ↗ »", () => {
  // (24/12/2026 : `m` écrit les étoiles, celles de Défi calcul par défaut.)
  assert.match(page, /const MOTS_SEMAINES_CALCUL = \{lien: x => lienEtoileCalcul\(x\), liens: l => liensEtoilesCalcul\(l\), rate: x => ligneRate\(x, \{lien: true\}\), duJour: "Calculs du jour"\};/);
  for (const debut of ["ligneSemaineCalcul(classe, signe, titre, etoiles, enPlus, ", "ligneJourCalcul(j, ouvert, "]) assert.ok(page.includes(`function ${debut}m = MOTS_SEMAINES_CALCUL)`), debut);
  assert.match(fonction("ligneSemaineCalcul"), /if \(noms\.length\) s\.append\(document\.createTextNode\(" : "\), m\.liens\(noms\)\);/);
  const jour = fonction("ligneJourCalcul");
  assert.match(jour, /evenement\(l\.sorte, SIGNES\[l\.sorte\], m\.lien\(l\.etoile\), texte\(` : \$\{l\.mots\}`\)\)/);
  assert.match(jour, /texte\("Un faux au retour, puis juste : "\), m\.liens\(j\.faux\)/);
  assert.match(jour, /texte\("Gagnée : "\), m\.lien\(x\)/);
  assert.match(fonction("etoilesParNomCalcul"), /nom\.append\(lienEtoileCalcul\(x\)\);/);
  assert.match(fonction("carteBloqueCalcul"), /lienOuvrirEnClasse\(x\.module, x\.niveau\)/);
  // La feuille imprimée n'a pas de lien : du papier.
  assert.match(page, /lu\.rates\.forEach\(r => ul\.append\(ligneRate\(r, \{jour: true\}\)\)\);/);
  assert.match(page, /a\.dc-etoile-lien \{ color: inherit; font-weight: 700; text-decoration: underline dotted; text-underline-offset: 3px; \}/);
});

test("« Ce qui revient dans ses erreurs » : « ouvrir en classe ↗ », sur la première étoile de la ligne que l'élève ne tient pas encore", () => {
  assert.match(fonction("revientCalcul"), /lienOuvrirEnClasse\(c\.module, niveauAOuvrirCalcul\(lu, c\.module\)\)\);/);
  const etats = {"A1-1": "tenu", "A1-2": "tenu", "A1-3": "gagnee", "M1-1": "tenu", "M1-2": "tenu"};
  const f = new Function("etats", `
    const etoilesDuPlan = () => [["A1", 3], ["A1", 1], ["A1", 2], ["M1", 2], ["M1", 1]].map(([module, niveau]) => ({module, niveau}));
    const etoileDe = (lu, cle) => ({etat: etats[cle] || "vide"});
    ${fonction("niveauAOuvrirCalcul")}
    return niveauAOuvrirCalcul;`)(etats);
  assert.equal(f({}, "A1"), 3, "la première pas encore tenue, dans l'ordre des niveaux");
  assert.equal(f({}, "M1"), 1, "toutes tenues : la première");
  assert.equal(f({}, "ZZ"), 1, "une ligne inconnue : rien ne casse");
});

test("« Toutes ses erreurs » : une seule liste repliée, du plus récent au plus ancien, le nom de l'étoile en lien ; les semaines les gardent sous leur jour", () => {
  const toutes = fonction("toutesErreursCalcul");
  assert.match(toutes, /\.sort\(\(p, q\) => \(p\.jour < q\.jour \? 1 : p\.jour > q\.jour \? -1 : \(q\.minute \|\| 0\) - \(p\.minute \|\| 0\)\)\);/);
  assert.match(toutes, /if \(!rates\.length\) return null;/, "aucune erreur gardée : pas de partie vide");
  assert.match(toutes, /const details = el\("details", "dcf-toutes"\);/);
  assert.match(toutes, /el\("b", "", "Toutes ses erreurs"\)/);
  assert.match(toutes, /rates\.forEach\(r => ul\.append\(ligneRate\(r, \{jour: true, lien: true\}\)\)\);/);
  assert.match(toutes, /r\.jour <= aujourdhui/, "un jour à venir (horloge d'un appareil en avance) n'y est pas");
  const fiche = fonction("contenuCalcul");
  const ordre = ["revientCalcul(lu)", "toutesErreursCalcul(lu, aujourdhui)", "anneeCalcul(f)"].map(m => fiche.indexOf(m));
  assert.ok(ordre.every((x, i) => x > 0 && (i === 0 || x > ordre[i - 1])), "après « Ce qui revient », avant « Son année »");
  assert.match(fonction("ligneJourCalcul"), /j\.rates\.forEach\(r => ul\.append\(m\.rate\(r\)\)\);/);
  const debut = page.indexOf("function ligneRate(");
  const ligne = page.slice(debut, page.indexOf("\n  }\n", debut)); // (ses options s'écrivent entre accolades : « fonction » s'y arrêterait)
  assert.match(ligne, /if \(etoile && !lien\) morceaux\.push\(nomCompetenceCalcul\(r\.module, r\.niveau\)\);/);
  assert.match(ligne, /if \(etoile && lien\) \{ sous\.append\(lienEtoileCalcul\(r\)\);/);
  // « Pas encore réussies » : les noms en liens aussi.
  assert.match(fiche, /p\.append\(lienEtoileCalcul\(x\), document\.createTextNode\(" "\), el\("span", "", `\(\$\{e\.tenteLe \? jourCourtCalcul\(e\.tenteLe\) : "J’apprends"\}\)`\)\);/);
});
