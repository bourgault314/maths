// Lot B1 « Mon espace redessiné » (suivi.mathsgo.re, 21/11/2026 — maquette du
// 20/11 et planches validées par Gwenaël, ses choix par questions : teintes A,
// insigne Anzan = grade Flash, mots des planches, rien sous une porte jamais
// ouverte, le gain de la semaine en vert dans la porte).
//
// Ce que ce test garde :
//  - Nunito servie PAR LE SERVEUR (politique de contenu : font-src 'self'),
//    copie exacte de assets/vendor/polices/, et seulement côté Mon espace et
//    Mes cours : l'écran du code ne change pas ;
//  - le bloc « Aujourd'hui », JOUÉ : à faire, ensuite, c'est fait ; Mes cours
//    jamais « faite » ; une activité finie pour de bon sautée ; la séance en
//    direct et l'évaluation devant tout ; la même hauteur dans tous les états ;
//  - les portes, JOUÉES (menu refait le 23/12/2026) : un ordre fixe (rien ne
//    remonte), UNE information sous le nom, la flèche d'un progrès de la
//    semaine, rien sous une porte jamais ouverte ;
//  - rien de ce qui vient du serveur ou de la copie de l'onglet ne devient du
//    HTML.

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = chemin => readFileSync(join(racine, chemin), "utf8");
const page = lire("_serveur/public/index.php");
const style = page.slice(page.indexOf("<style>"), page.indexOf("</style>"));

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
  const m = new RegExp(`(?:async )?function ${nom}\\(`).exec(page);
  assert.ok(m, `la page doit définir ${nom}()`);
  return blocDepuis(page, m.index);
}

// ------------------------------------------------------------ la police

test("Nunito est servie par le suivi : copie exacte du site, préchargée, et rien d'un autre domaine", () => {
  for (const nom of ["nunito-latin-wght-normal.woff2", "nunito-latin-ext-wght-normal.woff2"]) {
    const original = readFileSync(join(racine, "assets/vendor/polices", nom));
    const copie = readFileSync(join(racine, "_serveur/public/polices", nom));
    assert.ok(original.length > 10000 && original.equals(copie),
      `_serveur/public/polices/${nom} doit être la copie exacte de assets/vendor/polices/${nom} (et partir dans le dossier à déposer)`);
    // Avec son empreinte (10 caractères du md5, calculés par PHP) : gardée un an (lot A).
    const variable = nom.includes("ext") ? "versionNunitoExt" : "versionNunito";
    assert.match(style, new RegExp(`src: url\\(polices/${nom.replace(/\./g, "\\.")}\\?v=<\\?= htmlspecialchars\\(\\$${variable}, ENT_QUOTES\\) \\?>\\) format\\("woff2"\\);`));
    assert.match(page, new RegExp(`\\$${variable} = is_file\\(\\$nunito(Ext)?\\) \\? substr\\(md5_file\\(\\$nunito(Ext)?\\), 0, 10\\) : '0';`));
  }
  assert.match(page, /<link rel="preload" href="polices\/nunito-latin-wght-normal\.woff2\?v=<\?= htmlspecialchars\(\$versionNunito, ENT_QUOTES\) \?>" as="font" type="font\/woff2" crossorigin>/,
    "préchargée : le texte de Mon espace ne change pas de police sous les yeux de l'élève");
  assert.doesNotMatch(page, /fonts\.googleapis|fonts\.gstatic|mathsgo\.re\/assets\/vendor/, "aucune police d'un autre domaine");
  const manifeste = lire("_serveur/public/VERSION");
  assert.match(manifeste, / polices\/nunito-latin-wght-normal\.woff2\n/, "au manifeste : verifier.php dit si elle manque après le FTP");
});

// Lot E « Arriver » (21/11/2026, choix de Gwenaël) : l'écran du code passe à
// son tour en Nunito ; la question « C'est toujours toi ? » des applis, non.
test("la question « C'est toujours toi ? » ne change pas de police ; l'écran du code est en Nunito depuis le lot E", () => {
  const regles = style.replace(/\/\*[\s\S]*?\*\//g, "").match(/[^{}]*\{[^{}]*Nunito[^{}]*\}/g).map(r => r.trim());
  const selecteurs = regles.filter(r => !r.startsWith("@font-face")).map(r => r.slice(0, r.indexOf("{")));
  assert.deepEqual(selecteurs.map(s => s.trim()), ["#ecran-espace, #ecran-cours", "#ecran-code"]);
  assert.doesNotMatch(style, /\.garde[^{]*\{[^}]*Nunito/);
  // L'écran du code garde son HTML (logo, titre, phrase, six cases).
  const code = page.slice(page.indexOf('<section id="ecran-code">'), page.indexOf('<section id="ecran-espace"'));
  assert.match(code, /<h1>Mon espace<\/h1>\s*<p class="sous-titre">Entre le code que ton professeur t’a donné\.<\/p>/);
});

// ------------------------------------------------------------ un faux document

class Noeud {
  constructor(nom) { this.nom = nom; this.enfants = []; this.attributs = {}; this.dataset = {}; this.className = "";
    this.hidden = false; this._texte = ""; this.href = ""; this.id = ""; this.onclick = null; this.innerHTML = "";
    this.proprietes = {}; const n = this;
    this.style = {setProperty(k, v) { n.proprietes[k] = v; }};
    this.classList = {
      add(c) { if (!n.className.split(" ").includes(c)) n.className = `${n.className} ${c}`.trim(); },
      remove(c) { n.className = n.className.split(" ").filter(x => x && x !== c).join(" "); },
      contains(c) { return n.className.split(" ").includes(c); }
    };
  }
  set textContent(v) { this.enfants = []; this._texte = String(v); }
  get textContent() { return this.enfants.length ? this.enfants.map(e => (typeof e === "string" ? e : e.textContent)).join("") : this._texte; }
  append(...n) { this.enfants.push(...n); }
  setAttribute(k, v) { this.attributs[k] = String(v); }
  addEventListener() {}
  tous(sortie = []) { this.enfants.forEach(e => { if (typeof e !== "string") { sortie.push(e); e.tous(sortie); } }); return sortie; }
}
const documentFaux = {createElement: nom => new Noeud(nom), createElementNS: (_e, nom) => new Noeud(nom), createTextNode: t => t};

// La section des portes et celle du bloc, jouées telles qu'elles sont écrites.
const debutPortes = page.indexOf("  // ======================================================== lot B1 : les portes");
const debutJour = page.indexOf("  // ===================================================== lot B1 : « Aujourd'hui »");
const finJour = page.indexOf("  // ------------------------------------------------------- la séance en direct");
const morceau = (de, a) => page.slice(page.indexOf(de), page.indexOf(a, page.indexOf(de)));
const DESSINS = morceau("  const ETATS_MONDE = {", "  // ------------------------------------------- lot S3")
  .replace(/\n {2}function (?!elementSvg|pastilleMonde)\w+\([\s\S]*?\n {2}}\n/g, "\n");

function jouer(elements = {}, window = {}) {
  const $ = id => {
    if (!elements[id]) elements[id] = new Noeud(id);
    return elements[id];
  };
  return new Function("document", "window", "$", "icone", "boulier", "VERSION_IMAGES", "noeudImage", "adresseAppli", "ouvrirAppli", "CSS",
    `${DESSINS}\n${page.slice(debutPortes, finJour)}\nreturn {porteDe, ligneDe, poserJour, etapesDuJour};`)(
    documentFaux, window, $, cle => `<svg data-icone="${cle}"></svg>`, jours => `<svg data-jours="${jours}"></svg>`, "abc", nom => Object.assign(new Noeud("img"), {src: nom}), appli => `${appli.url}#b=billet`, () => {}, {escape: x => x});
}

const APPLI = cle => ({cle, nom: {"defi-tables": "Défi tables", "splat": "SPLAT!", "cours": "Mes cours", "coffres": "Coffres magiques",
  "flash-anzan": "Anzan", "defi-calcul": "Défi calcul"}[cle] || cle, url: `https://mathsgo.re/${cle}.html`, ancre: null, disponible: true});

// ------------------------------------------------------------ le bloc « Aujourd'hui »

function leBloc({applis, jauges = {}, faits = [], nCours = 3}) {
  const el = {};
  const {poserJour} = jouer(el);
  poserJour(applis.map(APPLI), jauges, {faits}, {billet: "b"}, "ABC234", nCours);
  const $ = id => el[id] || new Noeud(id);
  return {
    cache: el.jour.hidden, fini: el.jour.classList.contains("fini"),
    nom: $("jour-nom").textContent, sous: $("jour-sous").textContent,
    bouton: $("jour-bouton").hidden ? null : $("jour-bouton").textContent, href: $("jour-bouton").href,
    ensuite: $("jour-ensuite").textContent, faits: $("jour-faits").hidden ? null : $("jour-faits").enfants.map(e => e.textContent)
  };
}
const TABLES_DU_JOUR = {"defi-tables": {aujourdhui: {faite: false, texte: "🔔 …", quoi: "10 calculs, puis ton record"}}};

test("« Aujourd'hui », à faire : Défi tables d'abord (sa séance du jour), Mes cours ensuite", () => {
  const bloc = leBloc({applis: ["defi-tables", "coffres", "splat", "cours"], jauges: TABLES_DU_JOUR});
  assert.deepEqual([bloc.nom, bloc.sous, bloc.bouton, bloc.ensuite, bloc.fini],
    ["Défi tables", "10 calculs, puis ton record", "Commencer", "Ensuite : Mes cours", false]);
  assert.equal(bloc.href, "https://mathsgo.re/defi-tables.html#b=billet", "le bouton mène à l'appli avec le billet, jamais le code");
  assert.equal(leBloc({applis: ["defi-tables", "cours"]}).sous, "Ta première séance", "jamais ouverte : rien du moteur");
});

test("« Aujourd'hui », ensuite : Défi tables fait (son jour vert) → Mes cours, qui reste pour la journée", () => {
  const bloc = leBloc({applis: ["defi-tables", "splat", "cours"], jauges: TABLES_DU_JOUR, faits: ["defi-tables", "splat"]});
  assert.deepEqual([bloc.nom, bloc.sous, bloc.bouton, bloc.href, bloc.ensuite],
    ["Mes cours", "3 chapitres", "Ouvrir mes cours", "#cours", "✓ Défi tables"]);
  assert.equal(bloc.fini, false, "Mes cours n'est jamais « faite » : on ne sait pas si la leçon a été lue");
  const memeSiLaCopieLeDit = leBloc({applis: ["defi-tables", "cours"], faits: ["defi-tables", "cours"]});
  assert.deepEqual([memeSiLaCopieLeDit.nom, memeSiLaCopieLeDit.fini], ["Mes cours", false], "même si une copie trafiquée la dit faite");
});

test("« Aujourd'hui », c'est fait : « C'est fait ! », plus de bouton, ce qui a été fait", () => {
  const bloc = leBloc({applis: ["defi-tables", "coffres"], faits: ["defi-tables"], nCours: 0});
  assert.deepEqual([bloc.fini, bloc.nom, bloc.sous, bloc.bouton, bloc.faits, bloc.ensuite],
    [true, "C’est fait !", "Pour aujourd’hui, à toi de choisir.", null, ["✓ Défi tables"], ""]);
  // Le même bloc redessiné le lendemain repart à « à faire ».
  const lendemain = leBloc({applis: ["defi-tables", "coffres"], nCours: 0});
  assert.deepEqual([lendemain.fini, lendemain.bouton, lendemain.faits], [false, "Commencer", null]);
});

test("« Aujourd'hui » sans Défi tables : la première activité de la classe ; finie pour de bon, elle est sautée", () => {
  assert.equal(leBloc({applis: ["splat", "coffres", "cours"]}).nom, "SPLAT!");
  const splatFini = {splat: {fait: 40, total: 40}};
  const bloc = leBloc({applis: ["splat", "coffres", "cours"], jauges: splatFini});
  assert.deepEqual([bloc.nom, bloc.ensuite], ["Mes cours", ""], "SPLAT! fini pour de bon : on passe à la suite, sans « ✓ » de la journée");
  assert.equal(leBloc({applis: ["cours"]}).nom, "Mes cours", "une classe qui n'a que Mes cours");
  assert.equal(leBloc({applis: [], nCours: 0}).cache, true, "rien d'ouvert à la classe : pas de bloc");
});

test("« Aujourd'hui » : la séance en direct et l'évaluation passent devant ; même hauteur dans tous les états", () => {
  assert.match(style, /\.jour-zone > a:not\(\[hidden\]\) ~ \.jour-carte \{ display: none; \}/);
  const zone = page.slice(page.indexOf('<div class="jour-zone" id="jour-zone">'), page.indexOf('<section class="semaine"'));
  const ordre = ['id="direct-lien"', 'id="evaluation-lien"', 'id="jour"'].map(x => zone.indexOf(x));
  assert.ok(ordre[0] > 0 && ordre[1] > ordre[0] && ordre[2] > ordre[1], "les deux cartes-liens AVANT la carte de la journée");
  assert.match(style, /\n {2}\.jour-carte \{[^}]*min-height: 204px;[\s\S]*?@media \(max-width: 359px\) \{[^@]*\.jour-carte \{ min-height: 226px; \}/,
    "plus haut que le plus haut de ses états : rien ne bouge quand il change");
  assert.doesNotMatch(fonction("poserJour"), /\.style\.|scroll/, "le bloc ne change pas de taille par le script");
});

// ------------------------------------------------------------ les portes

function laPorte(cle, jauge, window = {}) {
  const {porteDe} = jouer({}, window);
  const li = porteDe(APPLI(cle), jauge, {billet: "b"}, "ABC234", 3);
  const porte = li.enfants[0];
  const noeuds = porte.tous();
  const ligne = noeuds.find(n => n.className.startsWith("porte-ligne"));
  // Ce que l'œil lit (les mots « a-lire-seul » sont pour le lecteur d'écran), et tout ce qui est dit.
  const vu = ligne.enfants.filter(n => n.className !== "a-lire-seul").map(n => n.textContent).join("");
  return {li, porte, ligne, progres: noeuds.find(n => n.className === "progres") || null, vu, dit: ligne.textContent,
    dessins: ligne.enfants.filter(n => !["span"].includes(n.nom) || /medaille/.test(n.className)).length};
}

test("une porte jamais ouverte : son dessin et son nom, rien dessous (sauf Solèy, un jeu, qui dit ce qu'on y fait)", () => {
  for (const cle of ["defi-tables", "coffres", "flash-anzan", "defi-calcul", "splat"]) {
    const {progres, dit, porte} = laPorte(cle, null);
    assert.equal(progres, null, cle);
    assert.equal(dit, "", `${cle} : choix de Gwenaël du 21/11, rien sous le nom`);
    assert.equal(porte.dataset.cle, cle);
  }
  assert.equal(laPorte("soley", null).vu, "Partage les rayons du soleil");
});

test("UNE information par porte, avec sa petite image ; ce qui n'est pas gagné ne se dit pas", () => {
  const lire = (cle, jauge, window) => { const p = laPorte(cle, jauge, window); return [p.vu, p.dit, p.dessins]; };
  // Défi tables : le rang.
  assert.deepEqual(lire("defi-tables", {aujourdhui: {quoi: "la table de 2"}}), ["", "", 0], "aucune table : pas de rang");
  assert.deepEqual(lire("defi-tables", {compte: "9 tables passées sur 9", rang: {niveau: 10, cle: "legende", nom: "Légende des tables", lu: "Légende des tables"}}),
    ["Légende", "Mon rang : Légende", 1], "la couronne");
  assert.deepEqual(lire("defi-tables", {rang: {niveau: 2, cle: "argent", nom: "Argent"}}), ["Argent", "Mon rang : Argent", 1], "sa médaille");
  assert.deepEqual(lire("defi-tables", {rang: {niveau: 2, cle: "etoiles", nom: "★★", lu: "2 étoiles"}}), ["★★", "Mon rang : 2 étoiles ★★", 0]);
  assert.equal(laPorte("defi-tables", {rang: {niveau: 2, cle: "<img>", nom: "x"}}).dit, "", "une clé de rang inconnue : rien");
  // Coffres : le plus haut niveau atteint.
  assert.equal(laPorte("coffres", {niveauGagne: 2, niveau: 3, coffres: 0, cles: "🔑 4 / 10"}).vu, "Niveau 3");
  assert.equal(laPorte("coffres", {niveauGagne: 3, niveau: 1, coffres: 1, cles: ""}).vu, "Niveau 3", "rejouer le niveau 1 ne fait pas redescendre");
  assert.equal(laPorte("coffres", {niveauGagne: "3", niveau: null}).vu, "");
  // Anzan : le grade et les jours ; le boulier du dessin affiche les jours.
  const anzan = laPorte("flash-anzan", {grade: "10e kyu", colonne: "8e kyu", jours: 11});
  assert.deepEqual([anzan.vu, anzan.dit, anzan.porte.innerHTML], ["10e kyu · 11 jours", "10e kyu · 11 jours d’entraînement", '<svg data-jours="11"></svg>']);
  assert.equal(laPorte("flash-anzan", {grade: "", colonne: "", jours: 1}).vu, "1 jour");
  assert.equal(laPorte("flash-anzan", {grade: "", colonne: "8e kyu", jours: 2}).vu, "8e kyu · 2 jours", "sans grade Flash, celui de Colonne");
  // Défi calcul : la ceinture PORTÉE, en 3D (images/menu) ; un nom sans image garde le dessin du noyau.
  const tailles = [];
  const CORE = {CEINTURES: [{nom: "Ceinture blanche", court: "blanche"}, {nom: "Ceinture blanche-jaune", court: "blanche-jaune"}, {nom: "Ceinture noire, 1er dan", court: "noire, 1er dan"}, {nom: "Ceinture rouge", court: "rouge"}],
    elementCeinture: (_d, n, o) => { tailles.push([n, o.taille]); return new Noeud("svg"); }};
  const fenetre = {MATHSGO_DEFI_CALCUL_CORE: CORE};
  assert.deepEqual(lire("defi-calcul", {fait: 17, total: 44, portee: 1}, fenetre), ["Blanche-jaune", "Ceinture Blanche-jaune", 1]);
  assert.deepEqual(lire("defi-calcul", {fait: 1, total: 44, portee: 0}, fenetre), ["Blanche", "Ceinture Blanche", 1], "la blanche du départ, comme au judo");
  const image3d = (cle, jauge) => { const n = laPorte(cle, jauge, fenetre).ligne.enfants[0]; return n.nom === "img" ? n.src : null; };
  assert.deepEqual([0, 1, 2].map(portee => image3d("defi-calcul", {portee})), ["ceinture-blanche", "ceinture-blanche-jaune", "ceinture-noire"]);
  assert.deepEqual(tailles, [], "le noyau ne dessine rien quand l'image existe");
  assert.equal(image3d("defi-calcul", {portee: 3}), null);
  assert.deepEqual(tailles, [[3, 44]], "une ceinture sans image : le dessin de l'appli");
  for (const portee of [undefined, 99, -1, "1"]) assert.equal(laPorte("defi-calcul", {fait: 1, portee}, fenetre).dit, "", `ceinture ${portee} : rien`);
  // Défi conversions : la plus haute gagnée, pas celle en cours.
  const conv = gagnees => ({fait: 7, total: 63, ceinturesConv: ["jaune", "orange", "verte"].map((nom, i) => ({n: i + 1, nom, couleur: "#f9bf3b", gagnee: i < gagnees}))});
  assert.deepEqual([0, 1, 2].map(n => lire("defi-conversions", conv(n))), [["Blanche", "Ceinture Blanche", 1], ["Jaune", "Ceinture Jaune", 1], ["Orange", "Ceinture Orange", 1]]);
  assert.deepEqual([0, 1, 2].map(n => image3d("defi-conversions", conv(n))), ["ceinture-blanche", "ceinture-jaune", "ceinture-orange"]);
  // Solèy : le monde et les soleils.
  const soley = laPorte("soley", {monde: {id: "pitons", nom: "Les pitons"}, soleils: 57});
  assert.deepEqual([soley.vu, soley.porte.innerHTML], ["Les pitons · ☀\u00a057", '<svg data-icone="soley"></svg>']);
  assert.equal(laPorte("soley", {monde: {id: "lagon", nom: "Le lagon"}, soleils: 0}).vu, "Le lagon");
});

test("un progrès cette semaine : une petite flèche, son sens dit et écrit au survol ; l'information reste", () => {
  const tables = laPorte("defi-tables", {rang: {niveau: 2, cle: "argent", nom: "Argent"}, gain: "↑ table de 4 passée cette semaine"});
  assert.equal(tables.vu, "Argent", "la ligne ne change pas");
  assert.deepEqual([tables.progres.attributs["aria-label"], tables.progres.attributs.title], ["table de 4 passée cette semaine", "table de 4 passée cette semaine"]);
  assert.equal(laPorte("defi-tables", {rang: {niveau: 2, cle: "argent", nom: "Argent"}, gain: ""}).progres, null);
});

test("SPLAT! et Mes cours : des portes comme les autres ; SPLAT! garde ses six mondes", () => {
  const splat = laPorte("splat", {fait: 13, total: 40, bonus: "✨ 1 bonus", mondes: [1, 2, 3, 4, 5, 6].map(n => ({numero: n, etat: n < 3 ? "fini" : "vide"}))});
  assert.ok(!splat.li.className, "un rond comme les autres (23/12/2026)");
  assert.equal(splat.porte.tous().filter(n => /monde-p/.test(n.attributs.class || "")).length, 6);
  const cours = laPorte("cours", null);
  assert.deepEqual([cours.porte.id, cours.porte.href, cours.vu], ["cours-lien", "#cours", "3 chapitres"]);
});

test("rien du serveur ni de la copie ne devient du HTML ; les textes se lisent sur le blanc", () => {
  const code = page.slice(debutPortes, finJour);
  assert.deepEqual(code.match(/innerHTML[^;]*;/g), ["innerHTML = dessinDePorte(appli.cle, jauge);", "innerHTML = CHECK_BLANC;", "innerHTML = dessinDePorte(appli.cle, jauges[appli.cle] || null);"],
    "seulement les dessins écrits dans la page");
  const piege = laPorte("defi-tables", {rang: {niveau: 1, cle: "or", nom: "<img src=x onerror=alert(1)>"}, gain: ""});
  assert.equal(piege.vu, "<img src=x onerror=alert(1)>", "écrit comme du texte");
  // Les portes sont blanches : le nom et la ligne, aux couleurs de la charte, se lisent (4,5 au moins, WCAG AA).
  assert.match(style, /--encre: var\(--blue-dark\); --doux: var\(--muted\); --action: var\(--blue\);/);
  const charte = lire("_serveur/public/suivi.css");
  const lumiere = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4))
    .reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
  for (const nom of ["blue-dark", "muted", "blue", "orange-texte"]) {
    const c = new RegExp(`--${nom}: (#[0-9a-f]{6});`).exec(charte)[1];
    assert.ok(1.05 / (lumiere(c) + .05) >= 4.5, `${nom} (${c}) ne se lit pas assez sur le blanc`);
  }
});

test("l'ordre des portes est fixe : Mes cours, la classe, SPLAT! ; la dernière rangée est centrée ; au téléphone, trois par rangée dès cinq", () => {
  const espace = fonction("afficherEspace");
  assert.match(espace, /const rang = a => \(a\.cle === "cours" \? 0 : a\.cle === "splat" \? 2 : 1\);/);
  assert.match(style, /\n {2}#applis \{ --colonnes: 2; [^}]*display: flex; flex-wrap: wrap; justify-content: center;/, "deux par rangée, la dernière centrée");
  assert.match(style, /#applis > li \{ flex: none; width: calc\(\(100% - \(var\(--colonnes\) - 1\) \* var\(--ecart\)\) \/ var\(--colonnes\) - \.1px\); \}/);
  // Grand écran (retour de Gwenaël, 21/11 : « les gros espaces blancs, non ») : portes toutes égales.
  assert.match(espace, /liste\.style\.setProperty\("--portes", String\(n <= 5 \? Math\.max\(n, 1\) : n === 6 \? 3 : 4\)\);/);
  assert.match(style, /#applis:has\(> li:nth-child\(5\)\) \{ --colonnes: var\(--portes, 4\); --ecart: 22px;/);
  // Téléphone (Gwenaël, 23/12/2026 : « est-ce qu'on le fait rentrer sur l'écran entier ? ») :
  // trois par rangée dès cinq activités, et des ronds réglés sur la hauteur visible, jamais sous 80 px.
  const telephone = style.slice(style.lastIndexOf("@media (max-width: 599px)"));
  assert.match(telephone, /#applis:has\(> li:nth-child\(5\)\) \{ --colonnes: 3;/);
  assert.match(telephone, /\.porte \.icone \{ width: min\(100% - 4px, 122px, max\(80px, calc\(\(100svh - var\(--reste\)\) \/ var\(--rangees\)\)\)\); \}/);
});

test("la copie de l'onglet : « faits » ne vaut que le jour de la lecture, et seulement pour des applis connues", () => {
  const source = ["jourDeLAppareil", "jourValide", "espaceLu"].map(fonction).join("\n");
  const Vraie = Date;
  const horloge = class extends Vraie { constructor(...a) { if (a.length) super(...a); else super(2026, 10, 20, 16, 30); } };
  const espaceLu = new Function("Date", "JAUGES", `const CLE_ESPACE = "@espace";\nconst JOUR_VALIDE = /^\\d{4}-\\d{2}-\\d{2}$/;\n${source}\nreturn espaceLu;`)(
    horloge, {"defi-tables": {}, "splat": {}});
  const lu = jour => espaceLu({"@espace": {aujourdhui: jour, faits: ["defi-tables", "<img>", "__proto__", "splat"], jours: [], travail: true}}).faits;
  assert.deepEqual(lu("2026-11-20"), ["defi-tables", "splat"]);
  assert.deepEqual(lu("2026-11-19"), [], "une copie de la veille : rien n'est « fait » aujourd'hui");
  assert.match(fonction("lireJauges"), /if \(semaine\.jours\.includes\(aujourdhui\)\) espace\.faits\.push\(cle\);/, "faite = le jour vert de l'appli");
});

// Menu du 23/12/2026 : sept coupelles, sans trait entre elles ni anneau autour
// du jour (« pas de tour en or », Gwenaël) ; aujourd'hui = un point bleu.
test("Ma semaine : sept coupelles qui tiennent à 320 px ; aujourd'hui, un petit point, pas d'anneau", () => {
  assert.doesNotMatch(style, /\.case-jour::before/, "plus de traits");
  assert.match(style, /\.semaine-jours \.aujourdhui::after \{[^}]*background: var\(--action\);/);
  const [, min, vw, max, rond, marges] = /--entre: clamp\((\d+)px, ([\d.]+)vw, (\d+)px\); --rond: min\((\d+)px, calc\(\(100vw - (\d+)px - 6 \* var\(--entre\)\) \/ 7\)\);/.exec(style).map(Number);
  for (const l of [320, 360, 390, 430, 768]) {
    const entre = Math.min(max, Math.max(min, l * vw / 100)), r = Math.min(rond, (l - marges - 6 * entre) / 7);
    assert.ok(7 * r + 6 * entre <= l - marges + .01, `${l} px : ça déborde`);
    assert.ok(r >= 30, `${l} px : des coupelles de ${r} px`);
  }
  // Retour de Gwenaël (23/12/2026) : un jour passé sans travail et un jour à
  // venir avaient deux creux différents. Une seule coupelle vide désormais.
  assert.ok(page.includes('boite.append(noeudImage(fait ? "jour-fait" : "jour-vide", 160, 160));'));
  assert.doesNotMatch(page, /jour-avenir/);
  assert.doesNotMatch(style, /\.avenir/, "rien ne distingue un jour à venir");
});
