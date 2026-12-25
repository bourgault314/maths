// Le moteur du parcours élève de Solèy (outils/club_maths/soley/js/parcours.js),
// étape 1 du branchement au serveur de suivi (18/12/2026) : identifiants figés,
// carte réduite, format, fusion, pont avec la sauvegarde du jeu, résumés.
// Aucune page ne le charge encore : ce test est sa seule garde.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { calculer, chargerNiveaux, sourceRegeneree } from "../scripts/soley-carte-parcours.mjs";

const require = createRequire(import.meta.url);
const racine = new URL("../", import.meta.url);
const CHEMIN = "outils/club_maths/soley/js/parcours.js";
const lire = (c) => fs.readFileSync(new URL(c, racine), "utf8").replace(/\r\n/g, "\n");
const M = require("../" + CHEMIN);
const { LV, WORLDS, COURS } = chargerNiveaux();
const lvId = (l) => l.w + ":" + l.name;

// Un hasard rejouable (graine fixe) pour les parcours tirés.
function hasard(graine) {
  let s = graine >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const JOURS = ["2026-11-02", "2026-11-30", "2026-12-01", "2026-12-15", "2026-12-17", "2026-12-18"];
function parcoursAuHasard(alea, options = {}) {
  let p = M.creer();
  const pris = (liste) => liste[Math.floor(alea() * liste.length)];
  const gestes = 5 + Math.floor(alea() * 40);
  for (let k = 0; k < gestes; k++) {
    const ligne = pris(M.CARTE_NIVEAUX);
    const jour = pris(JOURS);
    const quoi = alea();
    if (quoi < 0.45) p = M.noterOuverture(p, ligne[0], jour);
    else if (quoi < 0.8) p = M.noterVictoire(p, ligne[0], { fruits: Math.floor(alea() * 4), pieces: 1 + Math.floor(alea() * 9) }, jour);
    else if (quoi < 0.9) p = M.noterCoupDePouce(p, ligne[0], jour);
    else p = M.noterCours(p, pris(M.COURS)[1], jour);
  }
  if (options.epoque) p.epoque = options.epoque;
  return p;
}

// ------------------------------------------------------------ Identifiants et carte
test("la carte réduite est à jour avec levels.js (sinon : node scripts/soley-carte-parcours.mjs --ecrire)", () => {
  const resultat = calculer(M, { LV, WORLDS, COURS });
  assert.deepEqual(resultat.neufs, [], "niveaux ou cours sans identifiant");
  assert.deepEqual(resultat.retires, [], "niveaux disparus de levels.js");
  const source = lire(CHEMIN);
  assert.equal(sourceRegeneree(source, resultat), source);
});

// LA CORRESPONDANCE EN SERVICE (18/12/2026, relecture de Codex) : figée ici, À LA MAIN,
// indépendamment du script et de la carte. Des élèves auront des réussites rangées sous
// ces identifiants : une ligne ne change jamais. Un niveau renommé garde son identifiant
// (son ancien nom passe dans ANCIENS_NOMS) ; un niveau retiré garde sa ligne, marquée.
const EN_SERVICE = [
  "lg01 lagon:Premier rayon", "lg02 lagon:Zigzag dans le corail", "lg03 lagon:Moitié-moitié",
  "lg04 lagon:Le tour du lagon", "lg05 lagon:La part perdue", "lg06 lagon:Partage en tiers",
  "lg07 lagon:Les quatre quarts", "lg08 lagon:La moitié de la moitié", "lg09 lagon:Les six sixièmes",
  "lg10 lagon:Le tiers de la moitié", "lg11 lagon:La moitié du quart", "cn01 canne:Premier coup de sabre",
  "cn02 canne:Le letchi difficile", "cn03 canne:La part perdue devient le trésor", "cn04 canne:La case qui tourne le dos",
  "cn05 canne:La croisée des rayons", "cn06 canne:Le tour du champ", "cn07 canne:Le grand tri",
  "cn08 canne:La chambre close", "cn09 canne:Les deux chemins du sixième", "pi01 pitons:C'est pareil !",
  "pi02 pitons:Trois écritures", "pi03 pitons:Quel rayon passe ?", "pi04 pitons:Le sentier des écritures",
  "pi05 pitons:Le col des comparaisons", "pi06 pitons:La crête des passes", "pi07 pitons:Égal ou pas ?",
  "pi08 pitons:Quarts ou sixièmes ?", "pi09 pitons:Huitièmes ou douzièmes ?", "pi10 pitons:Le piton des Neiges",
  "pi11 pitons:Tout en douzièmes",
  "fo01 foret:Recoller les morceaux", "fo02 foret:Deux tiers", "fo03 foret:La passe étroite",
  "fo04 foret:Trois quarts", "fo05 foret:Les huitièmes", "fo06 foret:Cinq sixièmes",
  "fo07 foret:Les douzièmes", "fo08 foret:Le champ de fougères", "fo09 foret:La clairière",
  "fo10 foret:Le tamis", "fo11 foret:La forêt de Bélouve",
  "vo01 volcan:La loupe", "vo02 volcan:Trois demis",
  "vo03 volcan:Bouquet de neuvièmes", "vo04 volcan:Deux neuvièmes", "vo05 volcan:Le grand labyrinthe",
  "vo06 volcan:L'éruption", "vo07 volcan:La Plaine des Sables", "vo08 volcan:Le Piton de la Fournaise",
  "vo09 volcan:Le labyrinthe de lave", "vo10 volcan:Le cœur du volcan", "so01 soleils:Un soleil qui vaut 2",
  "so02 soleils:Deux tiers d'un coup", "so03 soleils:Deux soleils", "so04 soleils:Un et demi",
  "so05 soleils:Trois petits soleils", "so06 soleils:Quatre tiers", "so07 soleils:Les soleils jumeaux",
  "so08 soleils:La passe des soleils", "so09 soleils:Le demi et le tiers", "so10 soleils:L'éclipse",
  "so11 soleils:Le rayon vert", "ma01 marche:Écritures décimales", "ma02 marche:Les pourcentages",
  "ma03 marche:L'étiquette 0,75", "ma04 marche:Remise de 25 %", "ma05 marche:L'addition du marché",
  "ma06 marche:Le grand marché", "ma07 marche:La balance", "ma08 marche:Le marché rusé",
  "ma09 marche:Le marché de nuit", "ma10 marche:Le compte juste", "tu01 tunnels:Le serpent", "tu02 tunnels:La fourche",
  "tu03 tunnels:Le tourbillon", "tu04 tunnels:Le prisme scellé", "tu05 tunnels:La galerie scellée",
  "tu06 tunnels:Les demi-tunnels", "tu07 tunnels:L'impasse aux letchis", "tu08 tunnels:Le grand réseau",
  "mf01 mafate:L'entrée du cirque", "mf02 mafate:Deux soleils sur les îlets", "mf03 mafate:La passe de la Rivière",
  "mf04 mafate:Les trois cheminées", "mf05 mafate:Le labyrinthe des remparts", "mf06 mafate:Les verrous du cirque",
  "mf07 mafate:Le sommet",
  "tu09 tunnels:Le tiers et le sixième", "tu10 tunnels:Le tiers oublié", "tu11 tunnels:Trop gros pour passer",
  "tu12 tunnels:Deux façons de faire 2/3", "tu13 tunnels:La loupe au bon moment", "tu14 tunnels:À chacun son soleil",
  "tu15 tunnels:La virgule sous la roche", "tu16 tunnels:La galerie des sixièmes", "tu17 tunnels:Le prisme pris dans la lave",
  "tu18 tunnels:Il manque un prisme", "mf08 mafate:Le rempart carré", "mf09 mafate:Aurère",
  "mf10 mafate:La Nouvelle", "mf11 mafate:Îlet à Bourse", "mf12 mafate:Les seizièmes",
  "mf13 mafate:Roche Plate", "mf14 mafate:Les deux versants", "mf15 mafate:Le tour du cirque"
];
const COURS_EN_SERVICE = ["c01 demi", "c02 tiers", "c03 quart", "c04 sixieme", "c05 recouper", "c06 porte", "c07 neuvieme", "c08 douzieme", "c09 equivalence", "c10 ecritures", "c11 comparaison", "c12 somme", "c13 denominateur", "c14 moities"];

test("aucun identifiant en service n'a changé de niveau (sinon : une migration testée, pas une retouche)", () => {
  for (const entree of EN_SERVICE) {
    const [id, cle] = [entree.slice(0, 4), entree.slice(5)];
    const ligne = M.CARTE_NIVEAUX.find((l) => l[0] === id);
    assert.ok(ligne, `${id} a disparu de la carte`);
    const actuelle = ligne[1] + ":" + ligne[2];
    const renomme = M.ANCIENS_NOMS.some((a) => a[0] === id && a[1] === cle);
    assert.ok(actuelle === cle || renomme, `${id} était « ${cle} », la carte dit « ${actuelle} » sans ancien nom`);
    assert.equal(M.idDuNiveau(cle), id, `une vieille sauvegarde « ${cle} » doit retrouver ${id}`);
  }
  for (const entree of COURS_EN_SERVICE) {
    const [id, nom] = entree.split(" ");
    assert.deepEqual(M.COURS.find((c) => c[0] === id).slice(), [id, nom]);
  }
});

test("chaque niveau de LV a un identifiant unique, bien formé, du bon monde, et l'aller-retour tient", () => {
  const ids = new Set();
  for (const l of LV) {
    const id = M.idDuNiveau(lvId(l));
    assert.ok(id, `pas d'identifiant pour ${lvId(l)}`);
    assert.ok(!ids.has(id), `identifiant en double : ${id}`);
    ids.add(id);
    assert.match(id, /^[a-z]{2}[0-9]{2}$/);
    assert.equal(M.MONDES.find((m) => m.code === id.slice(0, 2)).id, l.w);
    assert.equal(M.cleJeuDe(id), lvId(l));
    assert.equal(M.idDeCodeDernier(M.codeDernier(id)), id);
  }
  assert.equal(ids.size, LV.length);
  assert.equal(new Set(M.CARTE_NIVEAUX.map((l) => l[0])).size, M.CARTE_NIVEAUX.length, "un identifiant n'est jamais réutilisé");
});

test("la carte dit ce que dit LV : fruits, par, découverte, défi", () => {
  for (const l of LV) {
    const ligne = M.CARTE_NIVEAUX.find((c) => c[0] === M.idDuNiveau(lvId(l)));
    assert.deepEqual(ligne.slice(1), [l.w, l.name, l.fruits.length, l.sol.length, l.dec || "", l.defi ? 1 : 0, 0]);
  }
});

test("les mondes du moteur sont ceux de WORLDS, dans le même ordre, et les codes sont distincts", () => {
  const mondes = JSON.parse(JSON.stringify(WORLDS)); // LV et WORLDS viennent d'un autre contexte vm
  assert.deepEqual(M.MONDES.map((m) => m.id), mondes.map((w) => w.id));
  assert.deepEqual(M.MONDES.map((m) => m.nom), mondes.map((w) => w.label));
  assert.deepEqual(M.MONDES.map((m) => m.rang), mondes.map((_, i) => i + 1));
  assert.equal(new Set(M.MONDES.map((m) => m.code)).size, M.MONDES.length);
});

test("les points de cours ont tous un identifiant, et rien qu'un", () => {
  assert.deepEqual(M.COURS.map((c) => c[1]).sort(), Object.keys(COURS).sort());
  assert.equal(new Set(M.COURS.map((c) => c[0])).size, M.COURS.length);
  M.COURS.forEach((c) => assert.match(c[0], /^c[0-9]{2}$/));
});

// Les tests du SCRIPT jouent sur une petite carte inventée, pas sur la vraie : un
// renommage ou un retrait légitime de la vraie carte ne doit pas les faire rougir
// (relecture de Codex).
const MONDE_VIDE = { CARTE_NIVEAUX: [], COURS: [], ANCIENS_NOMS: [], MONDES: M.MONDES };
const niveau = (name, w = "lagon") => ({ w, name, fruits: [], sol: [[0, 1, 1]] });
function moteurDe(resultat) {
  const ctx = vm.createContext({ module: { exports: {} } });
  vm.runInContext(sourceRegeneree(lire(CHEMIN), resultat), ctx);
  return ctx.module.exports;
}
// Une étape de la vie de la carte : levels.js devient `lv`, le script tourne.
function etape(moteur, lv, options) {
  const r = calculer(moteur, { LV: lv, WORLDS, COURS: {} }, options);
  return { r, moteur: moteurDe(r) };
}
const plat2 = (v) => JSON.parse(JSON.stringify(v));

test("script : un niveau neuf prend le numéro SUIVANT, un retiré garde sa ligne et sa trace", () => {
  let { r, moteur } = etape(MONDE_VIDE, [niveau("A"), niveau("B"), niveau("C")]);
  assert.deepEqual(r.neufs, ["lg01 lagon:A", "lg02 lagon:B", "lg03 lagon:C"]);
  // Les points de cours aussi : le numéro suivant, jamais un trou ni un doublon.
  const cours = calculer(moteur, { LV: [niveau("A"), niveau("B"), niveau("C")], WORLDS, COURS: { demi: {}, tiers: {} } });
  assert.deepEqual(cours.neufs, ["c01 cours demi", "c02 cours tiers"]);
  const coursSuite = calculer(moteurDe(cours), { LV: [niveau("A"), niveau("B"), niveau("C")], WORLDS, COURS: { demi: {}, tiers: {}, quart: {} } });
  assert.deepEqual(coursSuite.neufs, ["c03 cours quart"]);
  ({ r, moteur } = etape(moteur, [niveau("A"), niveau("C"), niveau("D")]));
  assert.deepEqual([r.neufs, r.retires], [["lg04 lagon:D"], ["lg02 lagon:B"]]);
  assert.deepEqual(plat2(r.lignes.find((l) => l[0] === "lg02")), ["lg02", "lagon", "B", 0, 1, "", 0, 1]);
  // Relancé, rien ne bouge ; le retiré ne reprend pas vie, son numéro ne resert pas.
  const encore = calculer(moteur, { LV: [niveau("A"), niveau("C"), niveau("D"), niveau("E")], WORLDS, COURS: {} });
  assert.deepEqual([encore.neufs, encore.retires], [["lg05 lagon:E"], []]);
  // Une vieille sauvegarde du niveau retiré garde sa trace dans le parcours, sans place dans le jeu.
  const p = moteur.depuisSauvegarde({ done: { "lagon:B": true, "lagon:A": true } }, "2026-12-18");
  assert.deepEqual(Object.keys(p.n), ["lg01", "lg02"]);
  assert.deepEqual(plat2(moteur.versSauvegarde(p).done), { "lagon:A": true });
  // Un niveau neuf ne reprend JAMAIS le nom d'un retiré.
  assert.throws(() => calculer(moteur, { LV: [niveau("A"), niveau("B"), niveau("C"), niveau("D")], WORLDS, COURS: {} }), /a déjà servi/);
});

test("script : renommer garde l'identifiant, l'ancienne sauvegarde retrouve le niveau", () => {
  let { moteur } = etape(MONDE_VIDE, [niveau("Premier rayon"), niveau("B")]);
  // Sans --renommer : un retiré et un neuf (le script le signale).
  const brut = calculer(moteur, { LV: [niveau("Le premier rayon"), niveau("B")], WORLDS, COURS: {} });
  assert.deepEqual([brut.neufs, brut.retires], [["lg03 lagon:Le premier rayon"], ["lg01 lagon:Premier rayon"]]);
  const { r, moteur: m2 } = etape(moteur, [niveau("Le premier rayon"), niveau("B")], { renommer: ["lg01", "Le premier rayon"] });
  assert.deepEqual([r.neufs, r.retires, plat2(r.anciens)], [[], [], [["lg01", "lagon:Premier rayon"]]]);
  assert.equal(m2.idDuNiveau("lagon:Premier rayon"), "lg01");
  assert.equal(m2.idDuNiveau("lagon:Le premier rayon"), "lg01");
  const p = m2.depuisSauvegarde({ done: { "lagon:Premier rayon": true }, pieces: { "lagon:Premier rayon": 1 } }, "2026-12-18");
  assert.deepEqual(plat2(p.n), { lg01: { r: "2026-12-18", p: 1, o: "2026-12-18", d: "2026-12-18" } });
  assert.deepEqual(plat2(m2.versSauvegarde(p).done), { "lagon:Le premier rayon": true });
});

test("script : un renommage ne transfère jamais une réussite (A1 → A2, puis un autre niveau en A1 : refusé)", () => {
  let { moteur } = etape(MONDE_VIDE, [niveau("X"), niveau("Y")]);
  ({ moteur } = etape(moteur, [niveau("A1"), niveau("Y")], { renommer: ["lg01", "A1"] }));
  ({ moteur } = etape(moteur, [niveau("A2"), niveau("Y")], { renommer: ["lg01", "A2"] }));
  assert.throws(() => calculer(moteur, { LV: [niveau("A2"), niveau("A1")], WORLDS, COURS: {} }, { renommer: ["lg02", "A1"] }), /a déjà servi \(à lg01\)/);
  // Revenir au nom qu'il portait, pour le MÊME niveau, reste permis ? Non : la clé
  // retrouverait déjà lg01 par ANCIENS_NOMS ; le script refuse les doublons de toute sorte.
  assert.throws(() => calculer(moteur, { LV: [niveau("A1"), niveau("Y")], WORLDS, COURS: {} }, { renommer: ["lg01", "A1"] }), /a déjà servi/);
  assert.equal(moteur.idDuNiveau("lagon:A1"), "lg01");
  assert.equal(moteur.idDuNiveau("lagon:X"), "lg01");
});

test("script : un renommage se fait seul dans son monde (une faute vers un nom neuf est refusée)", () => {
  const { moteur } = etape(MONDE_VIDE, [niveau("Premier rayon"), niveau("B")]);
  // « Rayon 1 » renommé ET « Rayon 2 » ajouté le même jour : --renommer lg01 "Rayon 2" serait accepté
  // sans cette règle, et la réussite de lg01 irait au mauvais niveau (relecture de Codex).
  const lv = [niveau("Rayon 1"), niveau("B"), niveau("Rayon 2")];
  assert.throws(() => calculer(moteur, { LV: lv, WORLDS, COURS: {} }, { renommer: ["lg01", "Rayon 2"] }), /se fait seul dans son monde/);
  assert.throws(() => calculer(moteur, { LV: lv, WORLDS, COURS: {} }, { renommer: ["lg01", "Rayon 1"] }), /se fait seul dans son monde/);
  // Un niveau neuf dans un AUTRE monde ne gêne pas.
  const autre = calculer(moteur, { LV: [niveau("Rayon 1"), niveau("B"), niveau("X", "canne")], WORLDS, COURS: {} }, { renommer: ["lg01", "Rayon 1"] });
  assert.deepEqual(autre.neufs, ["cn01 canne:X"]);
});

test("script : une faute de frappe dans --renommer est refusée avant d'écrire", () => {
  const { moteur } = etape(MONDE_VIDE, [niveau("Premier rayon"), niveau("B")]);
  const lv = [niveau("Premier nom"), niveau("B")];
  assert.throws(() => calculer(moteur, { LV: lv, WORLDS, COURS: {} }, { renommer: ["lg01", "Premer nom"] }), /exactement un niveau « lagon:Premer nom »/);
  // levels.js pas encore renommé : refusé aussi.
  assert.throws(() => calculer(moteur, { LV: [niveau("Premier rayon"), niveau("B")], WORLDS, COURS: {} }, { renommer: ["lg01", "Premier nom"] }), /exactement un niveau/);
  assert.throws(() => calculer(moteur, { LV: lv, WORLDS, COURS: {} }, { renommer: ["lg09", "Premier nom"] }), /pas un niveau en service/);
});

test("script : en ligne de commande il dit que la carte est à jour ; importé, il ne fait rien", () => {
  const script = fileURLToPath(new URL("../scripts/soley-carte-parcours.mjs", import.meta.url));
  assert.match(execFileSync(process.execPath, [script], { encoding: "utf8" }), /La carte de parcours\.js est à jour/);
  // Importé depuis l'entrée standard (argv[1] vaut alors « - ») : aucune erreur, aucune sortie.
  const sortie = execFileSync(process.execPath, ["--input-type=module", "-"], { input: `import ${JSON.stringify(pathToFileURL(script).href)};`, encoding: "utf8" });
  assert.equal(sortie, "");
});
// ------------------------------------------------------------ Format et lecture stricte
test("une donnée abîmée est nettoyée champ par champ, jamais devinée", () => {
  const p = M.normaliser({
    version: 7, epoque: -3, inconnu: "texte",
    n: {
      lg01: { r: "2026-02-31", f: "3", p: 0, o: "hier", d: "2026-12-18", j: ["2026-12-18", "x", 3], i: "oui", x: 1 },
      lg02: { r: "2026-12-17", f: 2, p: 4, j: ["2026-12-15", "2026-12-17", "2026-12-18", "2026-12-15"] },
      // Des scores sans réussite : une donnée abîmée, pas un demi-résultat (relecture de Codex).
      lg05: { f: 1, p: 1, d: "2026-12-16" },
      lg00: { r: "2026-12-17" },
      "lagon:Premier rayon": { r: "2026-12-17" },
      zz01: { r: "2026-12-17" },
      tu99: { r: "2026-12-17", f: 1 },
      lg03: "réussi",
      lg04: {}
    },
    c: { c01: "2026-12-15", c02: true, demi: "2026-12-15", c99: "2026-12-16", c00: "2026-12-16", "c03\n": "2026-12-16" },
    jours: ["2026-12-18", "pas une date", "2026-12-17", "2026-12-17"],
    journal: { victoires: [2, 5, "x", 1], nouveaux: [1] },
    dernier: 1234, ordre: 5
  });
  assert.deepEqual(p, {
    version: 1, epoque: 0,
    n: {
      lg01: { o: "2026-12-18", d: "2026-12-18", j: ["2026-12-18"] },
      lg02: { r: "2026-12-17", f: 2, p: 4, o: "2026-12-15", d: "2026-12-17", j: ["2026-12-15"] },
      lg05: { o: "2026-12-16", d: "2026-12-16" },
      // Un identifiant bien formé mais inconnu de cette version est GARDÉ
      // (un niveau ajouté depuis, vu par une page plus ancienne).
      tu99: { r: "2026-12-17", f: 1, o: "2026-12-17", d: "2026-12-17" }
    },
    c: { c01: "2026-12-15", c99: "2026-12-16" },
    jours: ["2026-12-17", "2026-12-18"],
    journal: { victoires: [1, 2], nouveaux: [2, 0] }
  });
  // Deux lectures des mêmes données s'écrivent à l'identique (ordre des clés compris).
  const reparee = { n: { lg01: { d: "2026-12-18", j: ["2026-12-18"] } } };
  assert.ok(M.egaux(reparee, M.normaliser(reparee)));
  assert.ok(M.egaux(reparee, M.fusionner(reparee, reparee)));
  assert.equal(JSON.stringify(M.normaliser(M.normaliser(reparee))), JSON.stringify(M.normaliser(reparee)));
  // Les dates : la règle de checkdate() du serveur, années anciennes comprises.
  assert.deepEqual(M.normaliser({ c: { c01: "0096-02-29", c02: "0000-01-01", c03: "1900-02-29", c04: "2028-02-29" } }).c, { c01: "0096-02-29", c04: "2028-02-29" });
  assert.equal(M.jourLocal(new Date(2026, 11, 18, 23, 59)), "2026-12-18");
  assert.deepEqual(M.normaliser(null), M.creer());
  assert.deepEqual(M.normaliser([1, 2]), M.creer());
  assert.deepEqual(M.normaliser("{}"), M.creer());
});

test("aucun texte ne sort du moteur vers le serveur : que des nombres, des booléens et des dates", () => {
  const alea = hasard(7);
  for (let k = 0; k < 50; k++) {
    const p = M.pourServeur(parcoursAuHasard(alea));
    const visiter = (v, chemin) => {
      if (Array.isArray(v)) return v.forEach((x, i) => visiter(x, chemin + "." + i));
      if (v && typeof v === "object") {
        return Object.keys(v).forEach((cle) => {
          assert.ok(M.CLES_SERVEUR.includes(cle) || M.motifsPhp().some((m) => new RegExp(m.slice(1, -1).replace(/\\z$/, "$")).test(cle)), `clé ${chemin}.${cle}`);
          visiter(v[cle], chemin + "." + cle);
        });
      }
      if (typeof v === "string") assert.match(v, /^\d{4}-\d{2}-\d{2}$/, `texte en ${chemin}`);
      else assert.ok(typeof v === "number" || typeof v === "boolean", `valeur en ${chemin}`);
    };
    visiter(p, "");
  }
});

const JOURS_ESSAI = Array.from({ length: 12 }, (_, k) => new Date(Date.UTC(2026, 9, 1 + k)).toISOString().slice(0, 10));
test("le pire parcours tient sous les plafonds du serveur (2 000 clés, 40 000 octets)", () => {
  let p = M.creer();
  for (let j = 0; j < 70; j++) {
    const jour = new Date(Date.UTC(2026, 8, 1 + j)).toISOString().slice(0, 10);
    M.CARTE_NIVEAUX.forEach((l) => { p = M.noterOuverture(p, l[0], jour); });
  }
  // Tous les niveaux ouverts des dizaines de jours, puis réussis, Coup de pouce partout,
  // tous les cours, et des niveaux à venir (identifiants libres jusqu'à 99 par monde).
  M.CARTE_NIVEAUX.forEach((l) => {
    p = M.noterCoupDePouce(p, l[0], "2026-11-09");
    p = M.noterVictoire(p, l[0], { fruits: 20, pieces: 99 }, "2026-11-30");
  });
  M.COURS.forEach((c) => { p = M.noterCours(p, c[0], "2026-11-09"); });
  const mesure = M.mesurer(p);
  assert.ok(p.jours.length === M.JOURNAL_JOURS, "60 jours gardés, pas plus");
  assert.ok(mesure.cles < 2000 && mesure.octets < 40000, JSON.stringify(mesure));
  assert.equal(M.depasse(p), null);
  // Le vrai pire cas (relecture de Codex) : chaque niveau rempli au maximum (dix jours
  // d'essai, tous les champs), deux copies fusionnées. Mesuré ainsi, le format tient
  // jusqu'à 149 niveaux (150 avant le temps des fruits). Ce test rougira quand la carte en
  // approchera : il faudra alors des plafonds déclarés pour Solèy (lib/applis.php,
  // « cles_max », « octets_max »), pas une coupe des données.
  const plein = (nombre, debut) => {
    const q = { n: {}, c: {}, jours: p.jours, journal: p.journal, dernier: 903, ordre: 999999 };
    const ids = M.CARTE_NIVEAUX.map((l) => l[0]);
    M.MONDES.forEach((m) => { for (let k = 1; k <= 99; k++) ids.push(m.code + String(k).padStart(2, "0")); });
    Array.from(new Set(ids)).slice(0, nombre).forEach((id, k) => {
      if (k % 2 === debut) q.n[id] = { r: "2026-11-30", f: 20, p: 99, o: "2026-09-01", d: "2026-11-30", j: JOURS_ESSAI, i: true, e: 9999, t: 86400, g: 9999, s: 86400 };
    });
    M.COURS.forEach((c) => { q.c[c[0]] = "2026-11-09"; });
    return q;
  };
  assert.ok(M.CARTE_NIVEAUX.length <= 149, "la carte approche du plafond mesuré : déclarer des plafonds pour Solèy");
  const fusion = M.fusionner(plein(149, 0), plein(149, 1));
  assert.equal(Object.keys(fusion.n).length, 149);
  assert.equal(M.depasse(fusion), null, JSON.stringify(M.mesurer(fusion)));
  // Et le jour où ça dépasse, le moteur le DIT (le client n'enverra pas), il ne coupe rien.
  const trop = M.fusionner(plein(400, 0), plein(400, 1));
  assert.equal(Object.keys(trop.n).length, 400);
  assert.equal(M.depasse(trop), "octets");
});

test("une page plus ancienne garde TOUS les niveaux qu'elle ne connaît pas (relecture de Codex)", () => {
  // Une version future ajoute 41 niveaux à la canne (cn10 à cn50) : la page d'aujourd'hui
  // relit, l'élève ouvre un niveau, rien ne disparaît.
  const futur = { n: {} };
  for (let k = 10; k <= 50; k++) futur.n["cn" + k] = { r: "2026-12-17" };
  const relu = M.noterOuverture(futur, "lg01", "2026-12-18");
  for (let k = 10; k <= 50; k++) assert.ok(relu.n["cn" + k] && relu.n["cn" + k].r === "2026-12-17", "cn" + k);
  assert.deepEqual(relu.journal.nouveaux, [41, 0]);
  // Des entrées vides n'évincent pas une vraie réussite.
  const vides = { n: { vo99: { r: "2026-12-17" } } };
  for (let k = 10; k <= 49; k++) vides.n["cn" + k] = {};
  assert.deepEqual(Object.keys(M.normaliser(vides).n), ["vo99"]);
});

// ------------------------------------------------------------ Fusion
test("fusion : commutative, associative, idempotente, sur des parcours tirés au hasard", () => {
  const alea = hasard(42);
  for (let k = 0; k < 200; k++) {
    const a = parcoursAuHasard(alea), b = parcoursAuHasard(alea), c = parcoursAuHasard(alea);
    const ab = M.fusionner(a, b);
    assert.deepEqual(ab, M.fusionner(b, a), "commutative");
    assert.deepEqual(M.fusionner(ab, c), M.fusionner(a, M.fusionner(b, c)), "associative");
    assert.deepEqual(M.fusionner(ab, ab), ab, "idempotente");
    assert.deepEqual(M.fusionner(ab, a), ab, "rien de neuf à recevoir d'une copie déjà connue");
    assert.ok(M.egaux(M.fusionner(a, M.creer()), a), "un parcours vide n'apporte rien");
  }
});

test("fusion niveau par niveau : r et o les plus anciens, d le plus récent, f max, p min, e max, i OU", () => {
  const a = { n: { fo03: { r: "2026-12-17", f: 9, p: 6, o: "2026-12-10", d: "2026-12-17", j: ["2026-12-10", "2026-12-16"] } }, dernier: 403 };
  const b = { n: { fo03: { r: "2026-12-15", f: 9, p: 4, o: "2026-12-12", d: "2026-12-18", j: ["2026-12-12"], i: true } } };
  // Le 16 tombe : il est après la réussite (le 15) que l'autre appareil apporte.
  assert.deepEqual(M.fusionner(a, b).n.fo03, { r: "2026-12-15", f: 9, p: 4, o: "2026-12-10", d: "2026-12-18", j: ["2026-12-10", "2026-12-12"], i: true });
});

test("le compte de pièces ne vaut qu'avec tous les fruits, dans la même partie (Gwenael, 25/12/2026)", () => {
  const [id, , , fruits, par] = M.CARTE_NIVEAUX.find((l) => !l[7] && l[3] >= 1 && l[4] >= 3);
  const jouer = (p, f, pieces) => M.noterVictoire(p, id, { fruits: f, pieces }, "2026-12-25");
  const sans = jouer(M.creer(), 0, par - 1);
  assert.equal(sans.n[id].p, undefined);
  assert.equal(M.soleils(sans, id), 1);
  const avec = jouer(sans, fruits, par + 1);
  assert.equal(M.soleils(avec, id), 2);
  assert.equal(M.soleils(jouer(avec, 0, par - 1), id), 2, "le minimum sans le fruit ne donne pas le 3e");
  assert.equal(M.soleils(jouer(avec, fruits, par), id), 3);
  // Une ancienne copie (le serveur, un autre appareil) garde les pièces d'une partie sans fruit : oubliées.
  const ancienne = { n: { [id]: { r: "2026-12-20", f: 0, p: par - 1 } } };
  assert.equal(M.soleils(M.fusionner(ancienne, avec), id), 2);
  assert.equal(M.soleils(M.fusionner(avec, ancienne), id), 2);
  assert.equal(M.soleils({ n: { [id]: { r: "2026-12-20", f: fruits, p: par - 1 } } }, id), 3, "déjà gagné : gardé");
});

test("des scores sans réussite ne fabriquent pas de petits soleils à la fusion (relecture de Codex)", () => {
  const abime = { n: { lg02: { f: 1, p: 1 } } };
  const vrai = M.noterVictoire(M.creer(), "lg02", { fruits: 0, pieces: 4 }, "2026-12-18");
  assert.equal(M.soleils(vrai, "lg02"), 1);
  assert.equal(M.soleils(M.fusionner(abime, vrai), "lg02"), 1);
  assert.equal(M.soleils(M.fusionner(vrai, abime), "lg02"), 1);
});

test("fusion : une époque plus haute (restauration du professeur) l'emporte en bloc", () => {
  const vieux = parcoursAuHasard(hasard(1));
  const restaure = M.normaliser(Object.assign(parcoursAuHasard(hasard(2)), { epoque: 1 }));
  assert.deepEqual(M.fusionner(vieux, restaure), restaure);
  assert.deepEqual(M.fusionner(restaure, vieux), restaure);
});

test("fusion : `dernier` suit le passage le plus récent, dans les deux sens", () => {
  let tel = M.noterOuverture(M.creer(), "lg04", "2026-12-15");
  let tablette = M.noterOuverture(M.creer(), "pi02", "2026-12-17");
  assert.equal(M.fusionner(tel, tablette).dernier, M.codeDernier("pi02"));
  assert.equal(M.fusionner(tablette, tel).dernier, M.codeDernier("pi02"));
  // L'élève reprend sur le téléphone, après la mise en commun : c'est ce niveau-là, même
  // s'il a un plus petit code et le même jour.
  tel = M.noterOuverture(M.fusionner(tel, tablette), "lg05", "2026-12-17");
  assert.equal(M.fusionner(tel, tablette).dernier, M.codeDernier("lg05"));
  assert.equal(M.fusionner(tablette, tel).dernier, M.codeDernier("lg05"));
  // Deux appareils hors ligne au même ordre : un choix fixe (le plus grand code), le même dans les deux sens.
  const x = M.noterOuverture(M.creer(), "lg02", "2026-12-17"), y = M.noterOuverture(M.creer(), "mf01", "2026-12-16");
  assert.equal(M.fusionner(x, y).dernier, M.codeDernier("mf01"));
  assert.equal(M.fusionner(y, x).dernier, M.codeDernier("mf01"));
});

test("le journal garde les 60 derniers jours, après la fusion", () => {
  let a = M.creer(), b = M.creer();
  for (let j = 0; j < 50; j++) a = M.noterOuverture(a, "lg01", new Date(Date.UTC(2026, 8, 1 + 2 * j)).toISOString().slice(0, 10));
  for (let j = 0; j < 50; j++) b = M.noterVictoire(b, "lg02", { fruits: 1, pieces: 3 }, new Date(Date.UTC(2026, 8, 2 + 2 * j)).toISOString().slice(0, 10));
  const p = M.fusionner(a, b);
  assert.equal(p.jours.length, 60);
  assert.deepEqual(p.jours, p.jours.slice().sort());
  assert.equal(p.jours[59], "2026-12-09");
  assert.equal(p.journal.victoires.length, 60);
  assert.equal(p.journal.nouveaux.reduce((s, x) => s + x, 0), p.jours.includes("2026-09-02") ? 1 : 0);
});

test("les premières réussites du journal sont exactes après fusion (cas de la relecture de Codex)", () => {
  // Une copie dont le journal manque : sa réussite du 17 entre quand même au journal.
  const sansJournal = { n: { lg04: { r: "2026-12-17" } } };
  const avecJournal = M.noterVictoire(M.creer(), "lg04", { fruits: 0, pieces: 6 }, "2026-12-18");
  const f = M.fusionner(sansJournal, avecJournal);
  assert.deepEqual([f.n.lg04.r, f.jours, f.journal.nouveaux], ["2026-12-17", ["2026-12-17", "2026-12-18"], [1, 0]]);
  const tel = M.noterVictoire(M.creer(), "lg01", { fruits: 0, pieces: 1 }, "2026-12-18");
  const tab = M.noterVictoire(M.creer(), "lg02", { fruits: 0, pieces: 3 }, "2026-12-18");
  assert.deepEqual(M.fusionner(tel, tab).journal.nouveaux, [2]);
  const le17 = M.noterVictoire(M.creer(), "lg04", { fruits: 0, pieces: 6 }, "2026-12-17");
  const le18 = M.noterVictoire(M.creer(), "lg04", { fruits: 2, pieces: 6 }, "2026-12-18");
  assert.deepEqual(M.fusionner(le17, le18).journal, { victoires: [1, 1], nouveaux: [1, 0] });
  const save = { done: { "lagon:Premier rayon": true } };
  assert.deepEqual(M.fusionner(M.depuisSauvegarde(save, "2026-12-17"), M.depuisSauvegarde(save, "2026-12-18")).journal.nouveaux, [1, 0]);
});

test("les jours d'essai se comptent entre appareils, et une date ancienne n'en invente pas (relecture de Codex)", () => {
  const tel = M.noterOuverture(M.creer(), "fo03", "2026-12-17");
  const tab = M.noterOuverture(M.creer(), "fo03", "2026-12-18");
  const p = M.fusionner(tel, tab);
  assert.deepEqual(p.n.fo03.j, ["2026-12-17", "2026-12-18"]);
  assert.equal(M.bloqueSur(p).id, "fo03");
  let q = M.noterOuverture(M.creer(), "fo03", "2026-12-18");
  for (let k = 0; k < 3; k++) q = M.noterOuverture(q, "fo03", "2026-12-17");
  assert.deepEqual(q.n.fo03.j, ["2026-12-17", "2026-12-18"]);
  // Au-delà de dix jours, le compte s'arrête à 10 (« 10 ou plus »), dans tous les sens de fusion.
  let a = M.creer(), b = M.creer();
  JOURS_ESSAI.forEach((j, k) => { if (k % 2) a = M.noterOuverture(a, "fo03", j); else b = M.noterOuverture(b, "fo03", j); });
  assert.equal(M.fusionner(a, b).n.fo03.j.length, 10);
  assert.deepEqual(M.fusionner(a, b), M.fusionner(b, a));
});

// ------------------------------------------------------------ Ce que le jeu note
test("un niveau joué trois jours sans réussite compte 3 jours d'essai ; la réussite arrête le compte", () => {
  let p = M.creer();
  p = M.noterOuverture(p, "fo03", "2026-12-15");
  p = M.noterOuverture(p, "fo03", "2026-12-15");
  p = M.noterOuverture(p, "fo03", "2026-12-16");
  p = M.noterOuverture(p, "fo03", "2026-12-17");
  assert.deepEqual(p.n.fo03.j, ["2026-12-15", "2026-12-16", "2026-12-17"]);
  p = M.noterVictoire(p, "fo03", { fruits: 1, pieces: 7 }, "2026-12-17");
  p = M.noterOuverture(p, "fo03", "2026-12-18");
  // Le jour de la réussite n'est pas un jour « sans réussite ».
  assert.deepEqual(p.n.fo03, { r: "2026-12-17", f: 1, p: 7, o: "2026-12-15", d: "2026-12-18", j: ["2026-12-15", "2026-12-16"], s: 0 });
  assert.deepEqual(p.journal, { victoires: [0, 0, 1, 0], nouveaux: [0, 0, 1, 0] });
  // Un meilleur score se garde, un moins bon ne fait rien reculer.
  p = M.noterVictoire(p, "fo03", { fruits: 0, pieces: 9 }, "2026-12-18");
  p = M.noterVictoire(p, "fo03", { fruits: 2, pieces: 5 }, "2026-12-18");
  assert.deepEqual([p.n.fo03.r, p.n.fo03.f, p.n.fo03.p], ["2026-12-17", 2, 5]);
  assert.deepEqual(p.journal, { victoires: [0, 0, 1, 2], nouveaux: [0, 0, 1, 0] });
  assert.equal(p.dernier, 403);
  // L'ordre ne monte qu'à l'OUVERTURE (relecture de Codex) : cinq ouvertures, trois victoires.
  assert.equal(p.ordre, 5);
});

test("Coup de pouce et cours : notés une fois, jour le plus ancien", () => {
  let p = M.noterCoupDePouce(M.creer(), "lg04", "2026-12-18");
  assert.deepEqual(p.n.lg04, { o: "2026-12-18", d: "2026-12-18", j: ["2026-12-18"], i: true });
  // Ouvert le 17, Coup de pouce le 18 sans rouvrir (page restée ouverte) : le 18 compte.
  const nuit = M.noterCoupDePouce(M.noterOuverture(M.creer(), "lg04", "2026-12-17"), "lg04", "2026-12-18");
  assert.deepEqual([nuit.n.lg04.d, nuit.n.lg04.j.length, nuit.jours], ["2026-12-18", 2, ["2026-12-17", "2026-12-18"]]);
  p = M.noterCours(p, "demi", "2026-12-18");
  p = M.noterCours(p, "c01", "2026-12-17");
  p = M.noterCours(p, "inconnu", "2026-12-17");
  assert.deepEqual(p.c, { c01: "2026-12-17" });
  // Un geste sans jour valide ou sur un niveau mal formé ne fait rien.
  assert.deepEqual(M.noterOuverture(p, "lagon:Premier rayon", "2026-12-18"), p);
  assert.deepEqual(M.noterOuverture(p, "lg01", "18/12/2026"), p);
});

// ------------------------------------------------------------ Le pont avec le jeu
function contexteJeu(save) {
  const ctx = vm.createContext({
    localStorage: { getItem: (k) => (k === "soley-save-v5" ? JSON.stringify(save) : null), setItem() {} },
    URLSearchParams
  });
  for (const f of ["levels.js", "engine.js"]) vm.runInContext(lire("outils/club_maths/soley/js/" + f), ctx);
  return ctx;
}

test("sauvegarde du jeu → parcours → sauvegarde : rien ne se perd", () => {
  const save = { done: {}, fruits: {}, pieces: {}, cours: { demi: true, tiers: true } };
  LV.forEach((l, i) => {
    if (i % 3) return;
    save.done[lvId(l)] = true;
    save.fruits[lvId(l)] = l.fruits.length;
    save.pieces[lvId(l)] = l.sol.length + (i % 2);
  });
  const p = M.depuisSauvegarde(save, "2026-12-18");
  assert.deepEqual(M.versSauvegarde(p), save);
  assert.equal(p.journal.nouveaux[0], Object.keys(save.done).length);
  // Une sauvegarde bricolée (comptes en texte, niveau inconnu) n'entre pas telle quelle.
  const sale = M.depuisSauvegarde({ done: { "lagon:Premier rayon": true, "lagon:Inventé": true, "lagon:Moitié-moitié": "oui" }, fruits: { "lagon:Premier rayon": "<b>" } }, "2026-12-18");
  assert.deepEqual(sale.n, { lg01: { r: "2026-12-18", o: "2026-12-18", d: "2026-12-18" } });
});

test("les petits soleils du moteur sont ceux du jeu (etoiles(i) d'engine.js), niveau par niveau", () => {
  const alea = hasard(99);
  for (let k = 0; k < 8; k++) {
    const p = parcoursAuHasard(alea);
    const ctx = contexteJeu(M.versSauvegarde(p));
    LV.forEach((l, i) => {
      assert.equal(M.soleils(p, M.idDuNiveau(lvId(l))), vm.runInContext(`etoiles(${i})`, ctx), lvId(l));
    });
  }
});

// ------------------------------------------------------------ Résumés
// Les scénarios prennent leurs niveaux dans la carte EN SERVICE, par leur place dans
// le jeu, et leurs effectifs dans LV : un retrait ou un renommage légitime ne les fait
// pas rougir (relecture de Codex).
const ORDRE = (monde) => M.CARTE_NIVEAUX.filter((l) => l[1] === monde && !l[7]).map((l) => M.nomDuNiveau(l[0])).sort((a, b) => a.place - b.place);
const nieme = (monde, k) => ORDRE(monde)[k - 1].id;
const effectif = (...mondes) => LV.filter((l) => mondes.includes(l.w)).length;

test("« Bloque sur » : le niveau non réussi le plus récent, joué deux jours ou avec le Coup de pouce", () => {
  const a = nieme("lagon", 4), b = nieme("pitons", 3);
  let p = M.creer();
  assert.equal(M.bloqueSur(p), null);
  p = M.noterOuverture(p, a, "2026-12-15");
  assert.equal(M.bloqueSur(p), null, "un seul jour : pas encore bloqué");
  p = M.noterOuverture(p, a, "2026-12-16");
  assert.equal(M.bloqueSur(p).id, a);
  assert.equal(M.bloqueSur(p).jours, 2);
  p = M.noterCoupDePouce(M.noterOuverture(p, b, "2026-12-17"), b, "2026-12-17");
  const bloque = M.bloqueSur(p);
  assert.deepEqual([bloque.id, bloque.nom, bloque.nomMonde, bloque.place, bloque.coupDePouce, bloque.lien],
    [b, M.CARTE_NIVEAUX.find((l) => l[0] === b)[2], "Les pitons", 3, true, "pitons-3"]);
  p = M.noterVictoire(p, b, { fruits: 0, pieces: 5 }, "2026-12-18");
  assert.equal(M.bloqueSur(p).id, a);
});

test("à jour égal, « Bloque sur » et « dernier réussi » prennent le plus loin dans l'ordre DU JEU (défis après les ordinaires)", () => {
  // Une paire où l'ordre d'arrivée et l'ordre du jeu s'opposent : un défi arrivé
  // AVANT un niveau ordinaire de son monde (la forêt, aujourd'hui) — relecture de Codex.
  let paire = null;
  for (const m of M.MONDES) {
    const lignes = ORDRE(m.id);
    const defi = lignes.find((n) => n.defi && lignes.some((o) => !o.defi && o.id > n.id));
    if (defi) { paire = [lignes.find((o) => !o.defi && o.id > defi.id).id, defi.id]; break; }
  }
  if (!paire) return; // plus aucun cas où les deux ordres s'opposent : rien à départager
  const [ordinaire, defi] = paire;
  assert.ok(M.nomDuNiveau(defi).place > M.nomDuNiveau(ordinaire).place);
  let q = M.noterCoupDePouce(M.noterOuverture(M.creer(), ordinaire, "2026-12-18"), ordinaire, "2026-12-18");
  q = M.noterCoupDePouce(M.noterOuverture(q, defi, "2026-12-18"), defi, "2026-12-18");
  assert.equal(M.bloqueSur(q).id, defi);
  q = M.noterVictoire(q, defi, { fruits: 0, pieces: 9 }, "2026-12-18");
  q = M.noterVictoire(q, ordinaire, { fruits: 0, pieces: 9 }, "2026-12-18");
  assert.equal(M.resumeProf(q).dernierReussi.id, defi);
});

test("résumés : rien tant qu'aucune réussite, puis « N niveaux réussis sur M » comptés sur les mondes ouverts", () => {
  const l1 = nieme("lagon", 1), c1 = nieme("canne", 1);
  let p = M.noterOuverture(M.creer(), l1, "2026-12-18");
  assert.deepEqual(M.resumeTuile(p), { vide: true, lignes: [] });
  p = M.noterVictoire(p, l1, { fruits: 0, pieces: 1 }, "2026-12-18");
  p = M.noterVictoire(M.noterOuverture(p, c1, "2026-12-18"), c1, { fruits: 1, pieces: 5 }, "2026-12-18");
  const s1 = M.soleils(p, l1), s2 = M.soleils(p, c1);
  const toutes = M.resumeTuile(p);
  assert.equal(toutes.total, LV.length);
  assert.deepEqual(toutes.lignes, [`2 niveaux réussis sur ${LV.length}`, `${s1 + s2} ☀`]);
  assert.equal(toutes.reprendre.id, c1);
  const lagon = M.resumeTuile(p, { mondes: ["lagon"] });
  assert.deepEqual(lagon.lignes, [`1 niveau réussi sur ${effectif("lagon")}`, `${s1} ☀`]);
  const prof = M.resumeProf(p, { mondes: ["lagon", "canne"] });
  assert.equal(prof.reussis, 2);
  assert.equal(prof.total, effectif("lagon", "canne"));
  assert.equal(prof.mondes.length, 2);
  assert.equal(prof.mondes[0].niveaux.length, effectif("lagon"));
  assert.equal(prof.dernierReussi.id, c1);
  assert.equal(prof.derniereActivite, "2026-12-18");
  // Les réglages du serveur donnent des NUMÉROS de monde : ils valent les identifiants.
  assert.deepEqual(M.resumeTuile(p, { mondes: [1] }).lignes, lagon.lignes);
  // La reprise et le blocage ne proposent jamais un monde fermé à la classe (relecture de Codex).
  const p1 = nieme("pitons", 1);
  let q = M.noterVictoire(M.noterOuverture(M.creer(), l1, "2026-12-16"), l1, { fruits: 0, pieces: 1 }, "2026-12-16");
  q = M.noterOuverture(M.noterOuverture(q, p1, "2026-12-17"), p1, "2026-12-18");
  assert.equal(M.resumeTuile(q, { mondes: ["lagon"] }).reprendre, null);
  assert.equal(M.resumeProf(q, { mondes: ["lagon"] }).bloqueSur, null);
  assert.equal(M.resumeTuile(q).reprendre.id, p1);
});

test("la place et le lien d'un niveau sont ceux du jeu : niveauDuLien() d'ui.js ouvre le bon (relecture de Codex)", () => {
  const ctx = contexteJeu({});
  const source = lire("outils/club_maths/soley/js/ui.js");
  const debut = source.indexOf("function niveauDuLien(){");
  const fin = source.indexOf("\n}\n", debut) + 3;
  vm.runInContext(source.slice(debut, fin) + "\nthis.__lien = function(q){ location = {search: q}; return niveauDuLien(); };", ctx);
  for (const l of M.CARTE_NIVEAUX.filter((x) => !x[7])) {
    const n = M.nomDuNiveau(l[0]);
    const i = ctx.__lien("?niveau=" + n.lien).i;
    assert.equal(lvId(LV[i]), M.cleJeuDe(l[0]), `${l[0]} → ${n.lien}`);
    // Un défi vient après tous les niveaux ordinaires de son monde.
    if (n.defi) assert.ok(n.place > LV.filter((x) => x.w === l[1] && !x.defi).length, l[0]);
  }
});

// ------------------------------------------------------------ Étapes 4 et 5 (19/12/2026) : Ma classe
test("« Voir ce niveau » (étape 5) : lienDuNiveau ouvre CE niveau en mode classe — relu par niveauDuLien() d'ui.js et modeClasse d'engine.js", () => {
  const ctx = contexteJeu({});
  const source = lire("outils/club_maths/soley/js/ui.js");
  const debut = source.indexOf("function niveauDuLien(){");
  const fin = source.indexOf("\n}\n", debut) + 3;
  vm.runInContext(source.slice(debut, fin) + "\nthis.__lien = function(q){ location = {search: q}; return niveauDuLien(); };", ctx);
  for (const l of M.CARTE_NIVEAUX.filter((x) => !x[7])) {
    const lien = M.lienDuNiveau(l[0]);
    const adresse = new URL(lien);
    assert.equal(adresse.origin + adresse.pathname, M.ADRESSE_JEU, l[0]);
    assert.equal(M.ADRESSE_JEU, "https://mathsgo.re/outils/club_maths/soley.html");
    assert.ok(adresse.searchParams.has("classe"), `${l[0]} : le mode classe`);
    assert.equal(adresse.hash, "", "aucun billet, aucun code");
    assert.deepEqual([...adresse.searchParams.keys()].sort(), ["classe", "niveau"], "rien d'autre dans l'adresse");
    const i = ctx.__lien(adresse.search).i;
    assert.equal(lvId(LV[i]), M.cleJeuDe(l[0]), `${l[0]} → ${lien}`);
  }
  assert.equal(M.lienDuNiveau("lg99"), null, "un niveau inconnu : pas de lien");
  assert.equal(M.lienDuNiveau("zz01"), null);
  assert.equal(M.lienDuNiveau("<b>"), null);
  // Le mode classe du jeu (engine.js) reconnaît l'adresse : tout est ouvert. Sans code
  // d'élève dans l'onglet, le jeu écrit — comme avant ce lot — dans la sauvegarde DE
  // L'APPAREIL (soley-save-v5), jamais dans une clé du suivi (question ouverte connue,
  // SOLEY.md §7 : une victoire jouée en classe reste sur l'appareil du professeur).
  const ecrites = [];
  const jeu = vm.createContext({
    localStorage: { getItem: () => null, setItem: (k) => ecrites.push(k), removeItem: (k) => ecrites.push(k) },
    sessionStorage: { getItem: () => null, setItem: (k) => ecrites.push(k), removeItem: (k) => ecrites.push(k) },
    location: { search: new URL(M.lienDuNiveau(nieme("foret", 2))).search, hash: "" },
    URLSearchParams
  });
  for (const f of ["levels.js", "engine.js"]) vm.runInContext(lire("outils/club_maths/soley/js/" + f), jeu);
  assert.equal(vm.runInContext("modeClasse", jeu), true);
  assert.equal(vm.runInContext("sousCode()", jeu), false, "pas sous un code d'élève");
  assert.equal(vm.runInContext("mondeDeverrouille('mafate')", jeu), true, "tout est ouvert");
  vm.runInContext("save.done[lvId(0)]=true; persist();", jeu);
  assert.deepEqual(ecrites, ["soley-save-v5"]);
});

test("« Bloque sur » dit depuis quand (étape 4) : le jour de la première ouverture", () => {
  const a = nieme("lagon", 5);
  let p = M.noterOuverture(M.creer(), a, "2026-12-10");
  p = M.noterOuverture(p, a, "2026-12-14");
  p = M.noterOuverture(p, a, "2026-12-18");
  const b = M.bloqueSur(p);
  assert.deepEqual([b.id, b.jours, b.depuis, b.dernierPassage, b.coupDePouce], [a, 3, "2026-12-10", "2026-12-18", false]);
  assert.equal(M.resumeProf(p).bloqueSur.depuis, "2026-12-10");
  // Le moteur s'arrête à 10 jours d'essai (« 10 ou plus »).
  let q = M.creer();
  for (let k = 1; k <= 14; k++) q = M.noterOuverture(q, a, `2026-11-${String(k).padStart(2, "0")}`);
  assert.equal(M.bloqueSur(q).jours, 10);
  assert.equal(M.bloqueSur(q).depuis, "2026-11-01");
  // Un parcours abîmé : o illisible → repris sur le premier jour d'essai (normaliser).
  const brut = { n: { [a]: { o: "hier", d: "2026-12-18", j: ["2026-12-12", "2026-12-15"] } } };
  assert.equal(M.bloqueSur(brut).depuis, "2026-12-12");
});

test("la fiche du professeur (étape 4) : fruits et pièces des niveaux réussis, sur ceux du niveau et la solution", () => {
  const ligne = M.CARTE_NIVEAUX.find((l) => !l[7] && l[3] >= 2);
  const id = ligne[0];
  let p = M.noterVictoire(M.noterOuverture(M.creer(), id, "2026-12-18"), id, { fruits: 1, pieces: ligne[4] + 2 }, "2026-12-18");
  const autre = nieme(ligne[1], 1) === id ? nieme(ligne[1], 2) : nieme(ligne[1], 1);
  p = M.noterOuverture(p, autre, "2026-12-18");
  const niveaux = M.resumeProf(p).mondes.find((m) => m.id === ligne[1]).niveaux;
  const n = niveaux.find((x) => x.id === id);
  assert.deepEqual([n.reussi, n.fruits, n.fruitsMax, n.pieces, n.par, n.soleils], [true, 1, ligne[3], null, ligne[4], 1], "sans tous les fruits, pas de compte de pièces");
  const tout = M.noterVictoire(p, id, { fruits: ligne[3], pieces: ligne[4] + 2 }, "2026-12-18");
  const n2 = M.resumeProf(tout).mondes.find((m) => m.id === ligne[1]).niveaux.find((x) => x.id === id);
  assert.deepEqual([n2.fruits, n2.pieces, n2.soleils], [ligne[3], ligne[4] + 2, 2]);
  const o = niveaux.find((x) => x.id === autre);
  assert.deepEqual([o.reussi, o.fruits, o.pieces], [false, null, null], "pas réussi : pas de score");
});

// ------------------------------------------------------------ Les mesures par niveau (23/12/2026)
test("le travail s'ajoute jusqu'à la première réussite, puis il est figé ; bornes ; un niveau jamais ouvert ne reçoit rien", () => {
  let p = M.noterTravail(M.creer(), "lg02", { essais: 3, secondes: 20 });
  assert.deepEqual(p.n, {});
  p = M.noterOuverture(p, "lg02", "2026-12-20");
  assert.equal(M.noterTravail(p, "lg02", { essais: 0, secondes: 0 }).n.lg02.e, undefined, "zéro ne s'écrit pas");
  p = M.noterTravail(p, "lg02", { essais: 3, secondes: 20 });
  p = M.noterTravail(p, "lg02", { essais: 2, secondes: 15 });
  assert.deepEqual([p.n.lg02.e, p.n.lg02.t], [5, 35]);
  p = M.noterVictoire(p, "lg02", { fruits: 1, pieces: 3 }, "2026-12-20");
  const g2 = M.noterTravail(p, "lg02", { essais: 9, secondes: 99 }).n.lg02;
  assert.deepEqual([g2.e, g2.t], [5, 35], "figé");
  let g = M.noterOuverture(M.creer(), "lg03", "2026-12-20");
  g = M.noterTravail(g, "lg03", { essais: 1e9, secondes: 1e9 });
  assert.deepEqual([g.n.lg03.e, g.n.lg03.t], [9999, 86400]);
  assert.equal(M.normaliser({ n: { lg03: { o: "2026-12-20", e: -1, t: "8" } } }).n.lg03.e, undefined);
});

test("la fusion garde le plus grand travail, dans les deux sens, sans jamais le doubler", () => {
  const base = M.noterOuverture(M.creer(), "lg02", "2026-12-20");
  const a = M.noterTravail(base, "lg02", { essais: 8, secondes: 40 }), b = M.noterTravail(base, "lg02", { essais: 3, secondes: 90 });
  const f = M.fusionner(a, b);
  assert.deepEqual([f.n.lg02.e, f.n.lg02.t], [8, 90]);
  assert.deepEqual(M.fusionner(b, a), f);
  assert.deepEqual(M.fusionner(f, a), f);
});

test("après la réussite, le travail se compte à part jusqu'à tous les fruits, puis il est figé", () => {
  const [id, , , max] = M.CARTE_NIVEAUX.find((l) => l[3] >= 2 && !l[7]);
  const jour = "2026-12-24";
  const joue = (p, essais, secondes) => M.noterTravail(p, id, { essais, secondes });
  const gagne = (p, fruits) => M.noterVictoire(p, id, { fruits, pieces: 4 }, jour);
  const suite = (p) => [p.n[id].e, p.n[id].t, p.n[id].g, p.n[id].s];
  let p = gagne(joue(M.noterOuverture(M.creer(), id, jour), 5, 60), max - 1);
  assert.deepEqual(suite(p), [5, 60, undefined, 0], "le compte s'ouvre à zéro");
  p = joue(p, 3, 40);
  p = joue(gagne(p, max - 1), 2, 20);
  assert.deepEqual(suite(p), [5, 60, 5, 60], "regagner sans tous les fruits n'arrête rien");
  p = joue(gagne(p, max), 9, 99);
  assert.deepEqual(suite(p), [5, 60, 5, 60], "tous les fruits : figé");
  const direct = joue(gagne(joue(M.noterOuverture(M.creer(), id, jour), 5, 60), max), 9, 99);
  assert.deepEqual(suite(direct), [5, 60, undefined, 0], "du premier coup");
  // Réussi avant cette mesure : on ne sait pas, on ne compte pas.
  const ancien = M.normaliser({ n: { [id]: { r: jour, f: 0, p: 4, e: 5, t: 60 } } });
  assert.deepEqual(suite(joue(ancien, 3, 40)), [5, 60, undefined, undefined]);
  assert.deepEqual(M.fusionner(p, ancien), M.fusionner(ancien, p));
  assert.deepEqual(suite(M.fusionner(ancien, direct)), [5, 60, undefined, 0], "le zéro survit à la fusion");
  assert.deepEqual(suite(M.fusionner(p, direct)), [5, 60, 5, 60]);
  assert.equal(M.normaliser({ n: { [id]: { o: jour, g: 2, s: 3 } } }).n[id].s, undefined, "pas de suite sans réussite");
  const sans = M.CARTE_NIVEAUX.find((l) => l[3] === 0);
  if (sans) assert.equal(M.noterVictoire(M.creer(), sans[0], { fruits: 0, pieces: 4 }, jour).n[sans[0]].s, undefined, "sans fruits, pas de suite");
});

test("mesuresDesNiveaux : les fruits, du premier coup ou en y revenant", () => {
  const [id, , , max] = M.CARTE_NIVEAUX.find((l) => l[3] >= 2 && !l[7]);
  const lire = (apres) => M.mesuresDesNiveaux({ eleves: 10, niveaux: { [id]: { eleves: 10, reussis: 10, fruits: [], pieces: [], apres } } }).mondes.flatMap((m) => m.niveaux).find((n) => n.id === id);
  const n = lire({ [max]: { directs: 2, revenus: 3, poses: 12, secondes: 240 }, 0: { directs: 4, revenus: 1, poses: null, secondes: null } });
  assert.deepEqual([n.suivis, n.duPremierCoup, n.ensuite, n.fruitsPoses, n.fruitsSecondes, n.cherchent], [10, 0.2, 3, 12, 240, 1]);
  for (const rien of [undefined, {}, [], "x"]) {
    const v = lire(rien);
    assert.deepEqual([v.suivis, v.duPremierCoup, v.fruitsSecondes, v.cherchent], [0, null, null, 0], "serveur d'avant");
  }
});

test("mesuresDesNiveaux : des totaux du serveur aux avis, seulement à partir de huit élèves", () => {
  const totaux = (n) => ({ mesures: n, poses: 2, secondes: 20, eleves: n, reussis: n, aide: 0, laisses: 0, fruits: [], pieces: [] });
  const lire = (niveaux, id = "lg02") => M.mesuresDesNiveaux({ eleves: 10, niveaux }).mondes.flatMap((m) => m.niveaux).find((n) => n.id === id);
  const dur = { ...totaux(10), reussis: 3, laisses: 7 };
  const n = lire({ lg02: dur, lg03: totaux(10) });
  assert.deepEqual([n.eleves, n.reussis, n.poses, n.secondes, n.laisses, n.avis, n.suivant], [10, 3, 2, 20, 7, "dur", 1]);
  assert.equal(n.suivantNom, lire({ lg02: dur, lg03: totaux(10) }, "lg03").nom);
  assert.equal(lire({ lg02: { ...totaux(10), reussis: 4 }, lg03: { ...totaux(10), reussis: 6 } }).avis, "dur", "vingt points tout juste");
  assert.equal(lire({ lg02: dur }).avis, "laisse", "sans niveau suivant comparable : pas « mal placé »");
  assert.equal(lire({ lg02: { ...totaux(7), reussis: 2 }, lg03: totaux(10) }).avis, null, "sept élèves : pas d'avis");
  const defi = M.mesuresDesNiveaux({}).mondes.flatMap((m) => m.niveaux).find((x) => x.defi).id;
  assert.equal(lire({ [defi]: totaux(8) }, defi).avis, "facile");
  assert.equal(lire({ [defi]: { ...totaux(8), mesures: 3 } }, defi).avis, null, "trois durées mesurées ne suffisent pas");
  for (const rien of [undefined, null, [], "x", { niveaux: [1] }]) assert.equal(M.mesuresDesNiveaux(rien).eleves, 0);
});

// ------------------------------------------------------------ Le motif du serveur
test("les motifs PHP acceptent tous les identifiants et refusent le reste (preg_match du vrai PHP si présent)", (t) => {
  const motifs = M.motifsPhp();
  const bons = M.CARTE_NIVEAUX.map((l) => l[0]).concat(M.COURS.map((c) => c[0]));
  const mauvais = ["lagon:Premier rayon", "lg1", "lg001", "LG01", "zz01", "c1", "c001", "demi", "lg01 ", "n", "r", "lg00", "c00", "lg01\n", "c01\n"];
  const accepte = (cle) => motifs.some((m) => new RegExp(m.slice(1, -1).replace(/\\z$/, "$")).test(cle));
  bons.forEach((cle) => assert.ok(accepte(cle), cle));
  mauvais.forEach((cle) => assert.ok(!accepte(cle), cle));
  let php = null;
  try { php = execFileSync("php", ["-r", "echo 1;"], { encoding: "utf8" }); } catch { php = null; }
  if (php !== "1") return t.skip("PHP absent");
  const code = `$m=json_decode($argv[1]);$b=json_decode($argv[2]);$x=json_decode($argv[3]);
    foreach($b as $c){$ok=false;foreach($m as $r)if(preg_match($r,$c)===1)$ok=true;if(!$ok){echo "refuse $c";exit(1);}}
    foreach($x as $c){foreach($m as $r)if(preg_match($r,$c)===1){echo "accepte $c";exit(1);}}
    echo "ok";`;
  assert.equal(execFileSync("php", ["-r", code, JSON.stringify(motifs), JSON.stringify(bons), JSON.stringify(mauvais)], { encoding: "utf8" }), "ok");
});

// Étape 2 (« le jeu sous un code d'élève », 18/12/2026) : le jeu charge le moteur, AVANT ses
// modules (engine.js y prend la sauvegarde de l'élève à code) ; les ateliers jamais.
test("le jeu charge le moteur avant ses modules ; les ateliers ne le chargent jamais", () => {
  const jeu = lire("outils/club_maths/soley.html");
  const moteur = jeu.indexOf('<script src="soley/js/parcours.js?v=');
  assert.ok(moteur > 0, "soley.html charge le moteur, avec sa version");
  assert.ok(moteur < jeu.indexOf('<script src="soley/js/engine.js'), "avant engine.js");
  for (const page of ["outils/club_maths/soley-atelier.html", "outils/club_maths/soley-atelier-eleve.html"]) {
    assert.ok(!/parcours\.js|suivi\.js|entree\.js|code-en-cases/.test(lire(page)), page);
  }
});
