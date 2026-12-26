// « Suivre ses élèves », lot S3 « Mon espace côté élève » (08/11/2026).
//
// Choix de Gwenaël (07/11, planches 4 et 5 du chantier ; 08/11, les trois
// questions du lot) :
//  - « Ma semaine » en haut de Mon espace : 7 cases, ✓ un jour de travail,
//    TOUTES APPLIS ENSEMBLE ; « 3 jours cette semaine » — des jours, jamais
//    des « soirs », jamais un temps passé ; une semaine sans travail (le
//    lundi matin) : 7 cases vides, ni chiffre ni phrase ; l'élève qui n'a
//    encore jamais travaillé voit aussi ses 7 cases vides (24/12/2026) ;
//  - sous une tuile, en vert, ce qu'il a GAGNÉ cette semaine (une table
//    passée, un monde fini, un grade, des compétences sues dès la première),
//    seulement quand il y en a ; le lundi, les tuiles repartent à neuf ;
//  - les tuiles épurées : la phrase sous le nom de l'appli seulement tant que
//    l'élève ne l'a jamais ouverte (le serveur n'a aucun parcours pour elle).
// RIEN DE NOUVEAU N'EST DEMANDÉ AU SERVEUR : la page relit les parcours
// qu'elle lisait déjà pour les jauges, et les moteurs (resumeSuivi, lot S1)
// disent les jours et les gains.
//
// Ces tests EXÉCUTENT le bloc des jauges de la page tel qu'il y est écrit,
// avec les VRAIS moteurs servis par le serveur (prof/*.js), un faux serveur
// et une horloge fixée.

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";

// Anzan × ÷ (26/12/2026) : ce que les morceaux de page joués ici lisent hors d'eux.
globalThis.ANZANS = ["flash-anzan", "anzan-fois"];

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = chemin => readFileSync(join(racine, chemin), "utf8");
const page = lire("_serveur/public/index.php");
const exiger = createRequire(import.meta.url);
const prof = nom => exiger(join(racine, "_serveur/public/prof", nom));
const T = prof("defi_tables_mon_parcours.js");
const D = prof("defi_calcul_mon_parcours.js");
const DCORE = prof("defi_calcul_core.js");
const S = prof("splat-parcours.js");
const C = prof("coffres-parcours.js");
const A = prof("flash_anzan_parcours.js");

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

// Le bloc des jauges, des moteurs (JAUGES) jusqu'à leur lecture
// (lireJauges) : c'est là que vivent la lecture et le lot S3. (Lot B1 : la
// pose des jauges sur les tuiles est devenue les portes.)
const debut = page.indexOf("  const JAUGES = {");
const fin = page.indexOf("async function lireJauges", debut) + blocDepuis(page, page.indexOf("async function lireJauges", debut)).length;
const BLOC = page.slice(debut, fin).replace(/<\?=[\s\S]*?\?>/g, "0123456789");

const MOTEURS = [
  ["defi_tables_mon_parcours.js", "MATHSGO_DEFI_TABLES_MON_PARCOURS", T],
  ["splat-parcours.js", "MathsGoSplatParcours", S],
  ["coffres-parcours.js", "MathsGoCoffresParcours", C],
  ["flash_anzan_parcours.js", "MathsGoFlashAnzanParcours", A],
  ["defi_calcul_core.js", "MATHSGO_DEFI_CALCUL_CORE", DCORE],
  ["defi_calcul_mon_parcours.js", "MATHSGO_DEFI_CALCUL_MON_PARCOURS", D]
];

// Une horloge d'appareil fixée : `new Date()` sans argument rend `maintenant`.
function horloge(maintenant) {
  const Vraie = Date;
  return class extends Vraie {
    constructor(...args) { if (args.length) super(...args); else super(maintenant); }
    static now() { return new Vraie(maintenant).getTime(); }
  };
}

// La lecture de la page, jouée : `parActivite` {cle: parcours | null | "panne"}.
async function lireLaSemaine(parActivite, maintenant, applis = Object.keys(parActivite), sansMoteur = []) {
  const appels = [];
  const fetch = (adresse, options) => {
    appels.push(adresse);
    const {appli} = JSON.parse(options.body);
    const parcours = parActivite[appli];
    if (parcours === "panne") return Promise.reject(new Error("réseau"));
    return Promise.resolve({ok: true, json: () => Promise.resolve(parcours
      ? {ok: true, existe: true, parcours: JSON.parse(JSON.stringify(parcours))}
      : {ok: true, existe: false, parcours: null})});
  };
  const fenetre = {};
  const noeud = () => ({ecouteurs: {}, addEventListener(t, f) { this.ecouteurs[t] = f; }, setAttribute() {}, append() {}});
  const doc = {createElement: noeud, createElementNS: noeud, createTextNode: t => t,
    head: {appendChild(script) {
      setTimeout(() => {
        const trouve = MOTEURS.find(([fichier]) => script.src.includes(`/${fichier}?`) && !sansMoteur.includes(fichier));
        if (trouve) fenetre[trouve[1]] = trouve[2];
        script.ecouteurs[trouve ? "load" : "error"]?.();
      }, 0);
    }}};
  const lecture = new Function("$", "window", "document", "fetch", "CSS", "Date",
    `const boulier = () => "", imagePrete = () => null;\n${BLOC}\n  return {lireJauges, CLE_ESPACE};`)(() => null, fenetre, doc, fetch, {escape: x => x}, horloge(maintenant));
  const donnees = {applis: applis.map(cle => ({cle, disponible: true, url: "https://mathsgo.re/x.html", ancre: null}))};
  const jauges = await lecture.lireJauges(donnees, "ABC234");
  return {jauges, espace: jauges[lecture.CLE_ESPACE], appels};
}

// ------------------------------------------------------- des parcours joués

const JEUDI = new Date(2026, 10, 12, 16, 30);          // jeudi 12/11, 16 h 30 (son lundi : le 9)
const LUNDI_SUIVANT = new Date(2026, 10, 16, 7, 30);   // lundi 16/11, 7 h 30

// Défi tables : des séances [jour, [table, etapes, calculs, justes, test]].
function seancesT(paires, reglage = () => {}) {
  const p = T.creerParcours();
  p.seances = paires.map(([jour]) => jour);
  T.JOURNAL.forEach((champ, index) => { p.journal[champ] = paires.map(([, e]) => (index < e.length ? e[index] : -1)); });
  reglage(p);
  return T.normaliserParcours(p);
}
// SPLAT! : les étapes du monde 1 réussies, aux jours donnés.
function splatMonde1(jours) {
  let p = S.creer();
  S.CARTE.ETAPES.filter(e => e[4] === 1).forEach((e, i) => {
    p = S.enregistrerSerie(p, e[0], {fait: true, etoiles: 6, cartes: 6, vues: 0}, jours[Math.min(i, jours.length - 1)]);
  });
  return S.pourServeur(p);
}
// Coffres : un trésor ouvert ce jour-là.
function coffresTresor(jour) {
  const quatre = ["sum", "sum", "sum", "difference", "difference", "difference", "product", "product", "quotient", "quotient"];
  let p = C.commencerPartie(C.creer(), {niveau: 1, ops: [1, 2, 3, 4], serie: quatre, familles: quatre.map(() => false)}, jour);
  quatre.forEach(o => { p = C.noterCle(p, o, jour); });
  p = C.noterTresor(p, jour);
  return C.pourServeur(p);
}
// Défi calcul : une séance jouée jusqu'au bout, tout juste (comme le test S2).
const CARTE_CALCUL = (() => { const c = DCORE.carte(); return {modules: c.modules.map(f => Object.assign({}, f, {construit: f.paliers.some(Boolean)})), ordre: c.ordre}; })();
// (Lot K1 « la carte chez l'élève » : une séance de la carte — Mes calculs du
// jour, tout juste, puis l'étoile que « Continuer » propose, apprise.)
let tirageD = 0;
function seanceD(p, jour) {
  tirageD += 1;
  p = D.ouvrirSeance(p, CARTE_CALCUL, {aujourdhui: jour, alea: (tirageD * 0.0137) % 1});
  D.tirerCalculsDuJour(p, CARTE_CALCUL, {aujourdhui: jour, maximum: 999}).forEach(c => {
    p = D.appliquerRetour(p, {module: c.module, niveau: c.niveau, juste: true, ms: 2000, type: "P"}, {aujourdhui: jour}).parcours;
  });
  p = D.noterTemps(p, 300);
  p = D.terminerCalculsDuJour(p, {aujourdhui: jour, carte: CARTE_CALCUL}).parcours;
  const suite = D.continuer(p, CARTE_CALCUL, {aujourdhui: jour});
  if (suite.type === "etoile" && D.seanceOuverte(p, jour)) {
    const reponses = [{juste: true, outil: "image"}, {juste: true, outil: "image"}, ...Array.from({length: 5}, () => ({juste: true, outil: "aucun"}))];
    p = D.noterTemps(p, 300);
    p = D.appliquerSerie(p, {module: suite.module, niveau: suite.niveau, genre: "apprends", reponses}, {aujourdhui: jour, carte: CARTE_CALCUL, seance: true}).parcours;
  }
  return D.seanceOuverte(p, jour) ? D.fermerSeance(p, CARTE_CALCUL, {aujourdhui: jour, force: true}).parcours : p;
}

// ------------------------------------------------------------ Ma semaine

test("Ma semaine : les jours de travail de TOUTES les applis, chaque jour une fois, depuis lundi seulement", async () => {
  const dt = seancesT([["2026-11-06", [3, 4, 10, 9, 0]], ["2026-11-10", [3, 4, 10, 9, 0]], ["2026-11-12", [3, 4, 10, 10, 1]]]);
  const splat = splatMonde1(["2026-11-09", "2026-11-12"]);
  const coffres = coffresTresor("2026-11-11");
  const {espace} = await lireLaSemaine({"defi-tables": dt, "splat": splat, "coffres": coffres}, JEUDI);
  assert.deepEqual(espace.jours, ["2026-11-09", "2026-11-10", "2026-11-11", "2026-11-12"],
    "lundi (SPLAT!), mardi (Défi tables), mercredi (Coffres), jeudi (deux applis, compté une fois) ; vendredi 6 n'est pas de cette semaine");
  assert.equal(espace.connue, true);
});

test("Ma semaine : un jour à venir (horloge d'un autre appareil en avance) ne compte pas", async () => {
  const dt = seancesT([["2026-11-10", [3, 4, 10, 9, 0]], ["2026-11-14", [3, 4, 10, 9, 0]]]);
  const {espace} = await lireLaSemaine({"defi-tables": dt}, JEUDI);
  assert.deepEqual(espace.jours, ["2026-11-10"]);
});

test("le lundi matin : la semaine commence — aucun jour, mais l'élève a déjà travaillé (les 7 cases vides se montrent)", async () => {
  const dt = seancesT([["2026-11-10", [3, 4, 10, 9, 0]], ["2026-11-12", [4, 4, 10, 10, 1]]],
    p => { p.tables[4].acquise = "2026-11-12"; });
  const {espace, jauges} = await lireLaSemaine({"defi-tables": dt}, LUNDI_SUIVANT);
  assert.deepEqual(espace.jours, []);
  assert.equal(espace.connue, true, "la carte reste, vide (choix de Gwenaël, question 2)");
  assert.equal(jauges["defi-tables"].gain, undefined, "le gain de la semaine d'avant est parti (choix de Gwenaël, question 3)");
});

test("jamais rien fait : « Ma semaine » se montre, vide (choix de Gwenaël, 24/12/2026) ; aucune jauge", async () => {
  const {espace, jauges} = await lireLaSemaine({"defi-tables": null, "splat": null}, JEUDI);
  assert.deepEqual([espace.connue, espace.jours], [true, []]);
  assert.deepEqual(Object.keys(jauges), ["@espace"]);
});

test("une appli ouverte sans rien finir : aucun jour de travail (une connexion seule ne compte pas)", async () => {
  const {espace} = await lireLaSemaine({"defi-tables": T.creerParcours(), "splat": null}, JEUDI);
  assert.deepEqual(espace.jours, []);
  assert.equal(espace.connue, true, "la carte se montre, vide");
});

test("une lecture en panne et aucun travail lu : la semaine n'est pas dite « connue »", async () => {
  for (const [parcours, sansMoteur] of [[{"defi-tables": null, "splat": "panne"}, []], [{"defi-tables": "panne", "splat": "panne"}, []],
    [{"defi-tables": null, "splat": splatMonde1(["2026-11-11"])}, ["splat-parcours.js"]]]) {
    const {espace} = await lireLaSemaine(parcours, JEUDI, undefined, sansMoteur);
    assert.equal(espace.connue, false);
  }
});

test("une appli en panne au serveur : le reste se lit, rien ne casse", async () => {
  const dt = seancesT([["2026-11-10", [3, 4, 10, 9, 0]]]);
  const {espace} = await lireLaSemaine({"defi-tables": dt, "splat": "panne"}, JEUDI);
  assert.deepEqual(espace.jours, ["2026-11-10"]);
});

test("un moteur qui ne se charge pas : le reste se lit", async () => {
  const dt = seancesT([["2026-11-10", [3, 4, 10, 9, 0]]]);
  const {espace, jauges} = await lireLaSemaine({"defi-tables": dt, "splat": splatMonde1(["2026-11-11"])}, JEUDI, undefined, ["splat-parcours.js"]);
  assert.deepEqual(espace.jours, ["2026-11-10"], "sans moteur, SPLAT! ne dit pas ses jours");
  assert.equal(jauges.splat, undefined);
});

// ------------------------------------------------------------ la page

test("rien de nouveau n'est demandé au serveur : les mêmes trois adresses qu'avant le lot", () => {
  const adresses = [...page.matchAll(/fetch\("([^"]+)"/g)].map(m => m[1]);
  // Lot « cours-ouvertures » (10/11/2026) : une quatrième, api/cours.php, qui ne fait que noter
  // le jour où l'élève touche une fiche de « Mes cours » (rien n'en revient à la page).
  assert.deepEqual([...new Set(adresses)].sort(), ["api/cours.php", "api/direct.php", "api/eleve.php", "api/parcours.php"]);
  assert.equal(adresses.filter(a => a === "api/parcours.php").length, 1, "une seule lecture de parcours, celle des jauges");
});

test("Ma semaine : construite par textContent, jamais en HTML ; aucun temps passé ; des jours, pas des soirs", () => {
  for (const nom of ["poserSemaine", "ligneDe", "espaceLu"]) {
    assert.doesNotMatch(fonction(nom), /innerHTML|insertAdjacentHTML/, `${nom} ne fabrique pas de HTML`);
  }
  assert.match(fonction("poserSemaine"), /`\$\{compte\} jour\$\{compte > 1 \? "s" : ""\}`/);
  const s3 = page.slice(page.indexOf("// ------------------------------------------- lot S3"), page.indexOf("  async function lireJauges"));
  assert.doesNotMatch(s3 + fonction("poserSemaine"), /minute|soir|\bmin\b/i, "ni minutes ni soirs");
});

// Les fonctions de la page sur les jours, avec une horloge fixée.
function lesJours(maintenant, autres = []) {
  const noms = ["jourDeLAppareil", "jourDecale", "lundiDeJour", "jourValide", ...autres];
  return new Function("Date", "JAUGES", `const CLE_ESPACE = "@espace";\nconst JOUR_VALIDE = /^\\d{4}-\\d{2}-\\d{2}$/;\n`
    + `${noms.map(fonction).join("\n")}\nreturn {${noms.join(", ")}};`)(horloge(maintenant),
    {"defi-tables": {}, "splat": {}, "coffres": {}, "flash-anzan": {}, "defi-calcul": {}});
}

test("la copie de l'onglet : une semaine abîmée ou trafiquée ne passe pas (des dates et des clés seulement)", () => {
  const {espaceLu} = lesJours(JEUDI, ["espaceLu"]);
  assert.equal(espaceLu({}), null);
  assert.equal(espaceLu({"@espace": "texte"}), null);
  assert.deepEqual(espaceLu({"@espace": {jours: ["2026-11-10", "<img src=x>", 3], connue: "oui", ouvertes: ["splat", {}]}}),
    {details: {}, revoir: [], aujourdhui: "", jours: ["2026-11-10"], connue: false});
  // Correctif S3 (Codex, nº 5) : la copie trafiquée du relecteur.
  assert.deepEqual(espaceLu({"@espace": {
    aujourdhui: "2026-02-30", connue: true,
    jours: ["2026-02-31", "2026-99-99", "<img src=x>", "2026-11-10"],
    ouvertes: ["splat", "<img src=x>", "inconnue", "__proto__", "constructor", "toString", {}]
  }}), {details: {}, revoir: [], aujourdhui: "", jours: ["2026-11-10"], connue: true},
  "des dates du calendrier et les applis que la page connaît, rien d'autre");
  assert.equal(espaceLu({"@espace": {aujourdhui: "2026-11-12"}}).aujourdhui, "2026-11-12", "le jour de la lecture est gardé");
});

// Correctif S3 (Codex, nº 3) : la page restée ouverte la nuit.
test("la page restée ouverte jusqu'au lendemain se rouvre pour le nouveau jour ; le même jour, rien ne se relit", () => {
  const source = `${["jourDeLAppareil", "revoirSiNouveauJour"].map(fonction).join("\n")}\nreturn revoirSiNouveauJour;`;
  const essayer = ({maintenant, jourAffiche, codeAffiche = "ABC234", code = "ABC234", cache = false}) => {
    const ouvertures = [];
    const revoir = new Function("Date", "$", "lireCode", "ouvrir", "codeAffiche", "jourAffiche", source)(
      horloge(maintenant), () => ({hidden: cache}), () => code, (c, s) => ouvertures.push([c, s]), codeAffiche, jourAffiche);
    revoir();
    return ouvertures;
  };
  assert.deepEqual(essayer({maintenant: LUNDI_SUIVANT, jourAffiche: "2026-11-15"}), [["ABC234", true]], "dimanche → lundi : l'espace se rouvre");
  assert.deepEqual(essayer({maintenant: JEUDI, jourAffiche: "2026-11-12"}), [], "le même jour : rien");
  assert.deepEqual(essayer({maintenant: LUNDI_SUIVANT, jourAffiche: "2026-11-15", code: ""}), [], "déconnecté entre-temps : rien");
  assert.deepEqual(essayer({maintenant: LUNDI_SUIVANT, jourAffiche: "2026-11-15", codeAffiche: ""}), [], "sur l'écran du code : rien");
  assert.deepEqual(essayer({maintenant: LUNDI_SUIVANT, jourAffiche: "2026-11-15", code: "BOB234"}), [], "un autre code : c'est le retour de cache qui décide");
  assert.match(page, /if \(document\.visibilityState === "visible"\) revoirSiNouveauJour\(\);/, "au retour visible de l'onglet");
});

// Correctif S3 (Codex, nº 4) : un code que le serveur ne connaît plus.
test("api/direct.php répond « code inconnu » (404) : tout part tout de suite ; une panne (503) ne fait rien oublier", async () => {
  const essayer = async statut => {
    const menages = [];
    const demander = new Function("fetch", "$", "poserTuileEvaluation", "resumeEvaluation", "noterHaut", "lireCode", "revenirAuCode",
      `let directCode = "ABC234"; let hautCourant = null;\n${fonction("demanderDirect")}\nreturn demanderDirect;`)(
      () => Promise.resolve({ok: statut === 200, status: statut, json: () => Promise.resolve(statut === 200 ? {ok: true, direct: false} : {ok: false})}),
      () => ({}), () => {}, () => null, () => {}, () => "ABC234", () => menages.push(1));
    const attente = await demander("ABC234");
    return {attente, menages: menages.length};
  };
  assert.deepEqual(await essayer(404), {attente: 0, menages: 1}, "404 : le ménage, la surveillance s'arrête");
  assert.deepEqual(await essayer(503), {attente: 6000, menages: 0}, "503 : le code reste, on redemandera");
});

test("un clic d'activité quand le serveur ne connaît plus le code : pas de départ avec l'ancien billet, le ménage", async () => {
  const source = `let derniereDemande = null;\n${fonction("billetFrais")}\n${fonction("adresseAppli")}\n${fonction("ouvrirAppli")}\nreturn ouvrirAppli;`;
  let pannes = 0;
  const essayer = async (statut, billets = {}) => {
    const departs = [];
    const menages = [];
    // Lot « code en cases » : ouvrirAppli consulte la question « C'est
    // toujours toi ? » (verifierGarde, gardeVisible) — ici, l'élève est actif.
    const ouvrirAppli = new Function("fetch", "window", "lireCode", "revenirAuCode", "verifierGarde", "gardeVisible", "direPanne", source)(
      () => Promise.resolve({ok: statut === 200, status: statut, json: () => Promise.resolve(statut === 200 ? {ok: true, billet: billets.neuf ?? "neuf"} : {ok: false})}),
      {location: {assign: a => departs.push(a)}, setTimeout: () => 0}, () => "ABC234", () => menages.push(1), () => false, false, () => { pannes += 1; });
    const lien = {dataset: {}};
    await ouvrirAppli({button: 0, preventDefault() {}}, lien, {url: "https://mathsgo.re/x.html", ancre: null}, "ABC234", billets.entree ?? "ancien");
    return {departs, menages: menages.length, enCours: "enCours" in lien.dataset};
  };
  assert.deepEqual(await essayer(404), {departs: [], menages: 1, enCours: false});
  assert.deepEqual(await essayer(200), {departs: ["https://mathsgo.re/x.html#b=neuf"], menages: 0, enCours: true});
  assert.deepEqual((await essayer(503)).departs, ["https://mathsgo.re/x.html#b=ancien"], "une panne : le billet de l'entrée sert de secours, comme avant");
  assert.equal(pannes, 0);
  // Sans aucun billet, l'appli s'ouvrirait avec le code gardé d'avant, peut-être celui d'un autre élève.
  assert.deepEqual(await essayer(503, {entree: ""}), {departs: [], menages: 0, enCours: false}, "une panne et pas de billet d'entrée : on reste, la porte se retouche");
  assert.deepEqual(await essayer(200, {neuf: "", entree: ""}), {departs: [], menages: 0, enCours: false}, "une réponse sans billet : pareil");
  assert.equal(pannes, 2, "l'élève est prévenu à chaque fois");
  assert.match(fonction("fermerFeuille"), /fermerPanne\(\);/, "la question « C'est toujours toi ? » et le départ ferment le message");
});

test("une porte jamais ouverte n'a pas de ligne (lot B1, choix de Gwenaël) ; « Se déconnecter » efface la semaine", () => {
  const espace = fonction("afficherEspace");
  assert.match(fonction("ligneDe"), /if \(!jauge \|\| typeof jauge !== "object"\) return cle === "soley" \? ecrire\("Partage les rayons du soleil"\) : ligne;/);
  assert.doesNotMatch(fonction("porteDe") + fonction("ligneDe"), /description/, "la phrase de présentation n'est plus sur la porte");
  assert.match(espace, /const espace = espaceLu\(jauges\);/);
  assert.match(fonction("revenirAuCode"), /poserSemaine\(null\);/);
  assert.match(fonction("poserSemaine"), /if \(!portes\) \{ carte\.hidden = true; fermerFeuille\(\); return; \}/,
    "un élève affiché voit toujours ses sept jours ; seul l'écran du code les cache");
  assert.match(fonction("poserSemaine"), /connue \? " : pas de travail" : ""/, "un jour qu'on n'a pas pu lire n'est pas dit « pas de travail »");
});

test("la carte « Ma semaine » est entre les tuiles du haut et le prochain contrôle, puis les activités, cachée au départ", () => {
  const html = page.slice(page.indexOf('<section id="ecran-espace"'), page.indexOf("</main>"));
  const ordre = ["id=\"direct-lien\"", "id=\"evaluation-lien\"", "id=\"semaine\"", "id=\"controle\"", "id=\"applis\""].map(x => html.indexOf(x));
  assert.ok(ordre.every((x, i) => x > 0 && (i === 0 || x > ordre[i - 1])), "séance en direct, évaluation, Ma semaine, contrôle, activités");
  assert.match(html, /<section class="semaine" id="semaine" aria-labelledby="semaine-titre" hidden>/);
});

// ------------------------------------------- la feuille d'un jour (23/12/2026)
//
// Choix de Gwenaël (« Toucher un jour ») : un jour travaillé s'ouvre sur ce
// que l'élève a fait ce jour-là, puis « À retravailler », trois choses au plus.

test("la feuille d'un jour : ce qui a été fait et gagné, appli par appli, avec les vrais moteurs", async () => {
  const {espace} = await lireLaSemaine({
    // table, étapes, calculs, justes, test (1 : réussi, 2 : raté)
    "defi-tables": seancesT([["2026-11-04", [3, 2, 10, 9, 1]], ["2026-11-10", [7, 2, 20, 18, 1]], ["2026-11-11", [8, 2, 20, 4, 2]]]),
    "coffres": coffresTresor("2026-11-10"),
    "splat": splatMonde1(["2026-11-10"])
  }, JEUDI);
  assert.deepEqual(Object.keys(espace.details).sort(), ["2026-11-10", "2026-11-11"], "cette semaine seulement");
  const mardi = Object.fromEntries(espace.details["2026-11-10"].map(x => [x.cle, x]));
  assert.deepEqual(mardi["defi-tables"], {cle: "defi-tables", fait: "Table de 7 · 18 justes sur 20", gagne: "Test de la table de 7 réussi"});
  assert.deepEqual(mardi.coffres, {cle: "coffres", fait: "10 clés gagnées", gagne: "1 trésor ouvert"});
  assert.match(mardi.splat.gagne, /^Étapes 1, 2, .* et \d+ réussies$/);
  // Jamais un reproche : ni le score sous la moitié, ni le test raté.
  assert.deepEqual(espace.details["2026-11-11"], [{cle: "defi-tables", fait: "Table de 8 · 20 calculs", gagne: ""}]);
});

test("la feuille d'un jour : les jours rendus par chaque moteur ont tous leur détail", async () => {
  const ref = nom => JSON.parse(lire(`_serveur/tests/${nom}`));
  for (const [cle, P, fichier] of [["defi-tables", T, "parcours-reference.json"], ["flash-anzan", A, "parcours-reference-anzan.json"],
    ["defi-calcul", D, "parcours-reference-defi-calcul.json"], ["splat", S, "parcours-reference-splat.json"], ["coffres", C, "parcours-reference-coffres.json"]]) {
    const {dernier} = P.resumeSuivi(ref(fichier), {aujourdhui: "2026-12-31"});
    const {espace} = await lireLaSemaine({[cle]: ref(fichier)}, new Date(`${dernier}T16:00:00`));
    assert.deepEqual(Object.keys(espace.details).sort(), espace.jours, cle);
    Object.values(espace.details).flat().forEach(x => {
      assert.ok(x.fait || x.gagne, `${cle} : une phrase`);
      assert.doesNotMatch(x.fait + x.gagne, /undefined|NaN|null|minute|pas encore|raté/i, cle);
    });
  }
});

test("« À retravailler » : les calculs que Défi tables fera revoir, une ligne par appli ; rien quand il n'y a rien", async () => {
  const ref = JSON.parse(lire("_serveur/tests/parcours-reference.json"));
  const attendus = T.calculsATravailler(T.normaliserParcours(ref)).slice(0, 2).map(c => c.replace("-", " × ")).join(" et ");
  const {espace} = await lireLaSemaine({"defi-tables": ref, "coffres": coffresTresor("2026-11-10")}, JEUDI);
  assert.deepEqual(espace.revoir, [{cle: "defi-tables", quoi: attendus}]);
  assert.match(attendus, /^\d+ × \d+ et \d+ × \d+$/);
  const {espace: propre} = await lireLaSemaine({"coffres": coffresTresor("2026-11-10")}, JEUDI);
  assert.deepEqual(propre.revoir, []);
  // Défi calcul : une étoile perdue, par le nom que l'appli lui donne.
  const calcul = JSON.parse(lire("_serveur/tests/parcours-reference-defi-calcul.json"));
  const {espace: etoile} = await lireLaSemaine({"defi-calcul": calcul}, new Date("2026-12-13T16:00:00"));
  const noms = D.carteEleve(calcul, DCORE.carte(), {aujourdhui: "2026-12-13"}).etages.flatMap(e => e.lignes.flatMap(l => l.etoiles))
    .filter(e => e.etat === "aGagner" && (e.aRegagner || e.rate)).map(e => DCORE.nomCompetence(e.module, e.niveau));
  assert.ok(etoile.revoir.length === 1 && noms.includes(etoile.revoir[0].quoi));
});

test("la feuille relue de la copie de l'onglet : applis connues, une fois chacune, phrases courtes, trois choses au plus", () => {
  const {espaceLu} = lesJours(JEUDI, ["espaceLu"]);
  const lu = espaceLu({"@espace": {
    details: {"2026-11-10": [{cle: "splat", fait: "x".repeat(900), gagne: {}}, {cle: "splat", fait: "deux"}, {cle: "__proto__"}, null, 3], "2026-02-31": [{cle: "splat"}], "<b>": [], "2026-11-11": "rien"},
    revoir: [{cle: "defi-tables", quoi: "7 × 8"}, {cle: "inconnue", quoi: "x"}, {cle: "splat", quoi: ""}, {cle: "coffres", quoi: 5}]
  }});
  assert.deepEqual(lu.details, {"2026-11-10": [{cle: "splat", fait: "x".repeat(160), gagne: ""}]});
  assert.deepEqual(lu.revoir, [{cle: "defi-tables", quoi: "7 × 8"}]);
  assert.deepEqual(espaceLu({"@espace": {details: [], revoir: "x"}}).details, {});
});

test("la feuille : textes en textContent, fermée par la question de garde et le départ, « Revoir » prend un billet frais", () => {
  assert.doesNotMatch(fonction("remplirFeuille"), /innerHTML|insertAdjacentHTML/);
  assert.equal(fonction("ligneFeuille").match(/innerHTML/g).length, 1, "seulement le dessin de la page");
  assert.match(fonction("ligneFeuille"), /dessin\.innerHTML = icone\(cle\);/);
  assert.match(fonction("montrerGarde"), /fermerFeuille\(\);/);
  assert.match(fonction("ouvrirFeuille"), /if \(verifierGarde\(\)/);
  assert.match(fonction("remplirFeuille"), /ouvrirAppli\(event, lien, appli, portes\.code, portes\.billet\)/);
  assert.match(fonction("porteOuverte"), /!appli\.ferme/);
  assert.match(page, /<dialog class="feuille" id="feuille-jour" aria-labelledby="feuille-titre">/);
});
