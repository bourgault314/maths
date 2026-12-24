// « Le travail du jour » (suivi.mathsgo.re, 24/12/2026, choix de Gwenaël). Remplace
// le bloc « Aujourd'hui » des lots B1, B2 et B3 (et leurs deux fichiers de tests) :
//  - Ma classe › Réglages : six cases (Défi tables, Défi calcul, Défi
//    conversions, et au choix Anzan, SPLAT! et Solèy), sans ordre, et quand Solèy
//    s'ouvre ; un seul envoi, rien avant « Enregistrer » ;
//  - Mon espace : la carte « À faire », sous « Ma semaine » : les séances du
//    jour, cochées quand elles sont finies. Le SERVEUR dit lesquelles
//    (api/eleve.php, « aFaire »). Rien de coché : pas de carte.
//
// Ce test JOUE le vrai code des deux pages. La règle (seance_finie, ce qui ouvre
// Solèy, « avant », les 409) est gardée par _serveur/tests/lancer.php.

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = chemin => readFileSync(join(racine, chemin), "utf8");
const page = lire("_serveur/public/index.php");
const style = page.slice(page.indexOf("<style>"), page.indexOf("</style>"));
const prof = lire("_serveur/public/prof/index.php");
const applisPhp = lire("_serveur/public/lib/applis.php");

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

// Une constante d'une ligne ou d'un bloc, telle qu'elle est écrite (« const x = … ; »).
function constanteDe(source, debut) {
  const i = source.indexOf(`  const ${debut}`);
  assert.ok(i > 0, `la page doit définir ${debut}`);
  return source.slice(i, source.indexOf(";\n", i) + 1);
}

// ------------------------------------------------------------ un faux document

class Noeud {
  constructor(nom) { this.nom = nom; this.enfants = []; this.attributs = {}; this.dataset = {}; this.className = "";
    this.hidden = false; this.disabled = false; this.checked = false; this.value = ""; this._texte = ""; this.href = "";
    this.innerHTML = ""; this.ecouteurs = {}; this.offsetHeight = 90; this.proprietes = {}; const n = this;
    this.style = {setProperty(k, v) { n.proprietes[k] = v; }};
  }
  set textContent(v) { this.enfants = []; this._texte = String(v); }
  get textContent() { return this.enfants.length ? this.enfants.map(e => (typeof e === "string" ? e : e.textContent)).join("") : this._texte; }
  append(...n) { this.enfants.push(...n); }
  setAttribute(k, v) { this.attributs[k] = String(v); }
  addEventListener(type, f) { this.ecouteurs[type] = f; }
  tous(sortie = []) { this.enfants.forEach(e => { if (typeof e !== "string") { sortie.push(e); e.tous(sortie); } }); return sortie; }
  querySelector(sel) { const v = /^input\[value="(.+)"\]$/.exec(sel)[1]; const n = this.tous().find(e => e.nom === "input" && e.value === v); return n ? Object.assign(n, {focus() { n.focalise = true; }}) : null; }
}
const documentFaux = {createElement: nom => new Noeud(nom)};

const NOMS = {"defi-tables": "Défi tables", "splat": "SPLAT!", "cours": "Mes cours", "coffres": "Coffres magiques",
  "flash-anzan": "Anzan", "defi-calcul": "Défi calcul", "defi-conversions": "Défi conversions", "soley": "Solèy"};
const APPLI = cle => ({cle, nom: NOMS[cle] || cle, url: `https://mathsgo.re/${cle}.html`, ancre: null, disponible: true});

// ------------------------------------------------------------ Mon espace : la carte « À faire »

const AUJOURDHUI = "2026-12-24";
class Horloge extends Date { constructor(...a) { if (a.length) super(...a); else super(2026, 11, 24, 16, 30); } }

function monEspace(controleCache = true) {
  const el = {};
  const $ = id => el[id] || (el[id] = new Noeud(id));
  const ouverts = [];
  const outils = new Function("Date", "document", "$", "ouvrirAppli",
    `${["jourDeLAppareil", "seancesDuJour", "adresseAppli", "phraseFermee", "poserSeances", "montrerAttend", "mesurerAttend"].map(n => fonctionDe(page, n)).join("\n")}
     ${["MOIS_COURTS", "majuscule", "seancesEnMots", "COCHE_SEANCE"].map(n => constanteDe(page, n)).join("\n")}
     return {seancesDuJour, seancesEnMots, poserSeances, mesurerAttend, COCHE_SEANCE};`)(
    Horloge, documentFaux, $, (_e, _lien, appli, code, billet) => ouverts.push([appli.cle, code, billet]));
  $("controle").hidden = controleCache;
  const lignes = () => $("attend-seances").enfants.map(li => li.enfants[0]);
  return {...outils, $, ouverts, lignes};
}
const donneesDe = (seances, cles, extra = {}) => ({applis: ["defi-tables", "defi-calcul", "splat", "soley", "cours"].map(APPLI),
  aFaire: {jour: AUJOURDHUI, seances, cles}, ...extra});

test("À faire : ce que le professeur a coché, dans l'ordre des applis ; fini = coché ; toucher ouvre l'appli", () => {
  const e = monEspace();
  const seances = e.seancesDuJour(donneesDe(["splat", "defi-tables", "defi-calcul"], ["splat", "defi-calcul"]));
  assert.deepEqual(seances.map(s => [s.appli.cle, s.finie]), [["defi-tables", true], ["defi-calcul", false], ["splat", false]]);
  e.poserSeances(seances, "ABC234", "b1");
  assert.deepEqual([e.$("attend").hidden, e.$("attend-jour").hidden], [false, false]);
  assert.deepEqual([e.$("attend-mois").textContent, e.$("attend-numero").textContent], ["déc.", "24"]);
  assert.deepEqual(e.lignes().map(l => [l.nom, l.dataset.seance, l.className, l.innerHTML === e.COCHE_SEANCE]),
    [["a", "defi-tables", "finie", true], ["a", "defi-calcul", "", false], ["a", "splat", "", false]], "une coche seulement quand c'est fini");
  assert.deepEqual(e.lignes().map(l => l.textContent), ["Tables : séance finie", "Calcul : séance à faire", "SPLAT! : séance à faire"],
    "le nom court, et l'état pour qui écoute la page");
  assert.ok(e.lignes()[1].href.startsWith("https://mathsgo.re/defi-calcul.html#"));
  e.lignes()[1].ecouteurs.click({});
  assert.deepEqual(e.ouverts, [["defi-calcul", "ABC234", "b1"]], "comme sa porte");
});

test("À faire : rien de coché, une réponse d'hier, abîmée ou absente, une appli que l'élève n'a pas → rien", () => {
  const e = monEspace();
  const lues = aFaire => e.seancesDuJour({...donneesDe([], []), aFaire}).map(s => s.appli.cle);
  assert.deepEqual(lues({jour: AUJOURDHUI, seances: [], cles: []}), []);
  assert.deepEqual(lues({jour: "2026-12-23", seances: ["splat"], cles: ["splat"]}), [], "la copie d'hier ne dit rien d'aujourd'hui");
  for (const abime of [undefined, null, "texte", [], {jour: AUJOURDHUI}, {jour: AUJOURDHUI, seances: "splat", cles: []}, {jour: AUJOURDHUI, seances: ["splat"]}]) {
    assert.deepEqual(lues(abime), [], JSON.stringify(abime));
  }
  assert.deepEqual(lues({jour: AUJOURDHUI, seances: ["coffres", "<img>", "__proto__", "splat"], cles: []}), ["splat"], "seulement les applis de l'élève");
  e.poserSeances([], "ABC234", "");
  assert.equal(e.$("attend").hidden, true, "ni séance ni contrôle : pas de carte");
  e.mesurerAttend();
  assert.equal(e.$("applis").proprietes["--carte"], "0px", "et les ronds reprennent toute la place");
  const avec = monEspace(false);
  avec.poserSeances([], "ABC234", "");
  assert.deepEqual([avec.$("attend").hidden, avec.$("attend-jour").hidden], [false, true], "un contrôle seul : la carte, sans la ligne « Aujourd'hui »");
  avec.mesurerAttend();
  assert.equal(avec.$("applis").proprietes["--carte"], "100px");
});

test("À faire : Solèy qui attend le reste n'est pas un lien", () => {
  const e = monEspace();
  const donnees = donneesDe(["defi-tables", "soley"], ["defi-tables", "soley"]);
  donnees.applis.find(a => a.cle === "soley").ferme = "Solèy s’ouvre après ta séance de Défi tables.";
  e.poserSeances(e.seancesDuJour(donnees), "ABC234", "b1");
  assert.deepEqual(e.lignes().map(l => [l.nom, l.className, l.href !== ""]), [["a", "", true], ["span", "attente", false]]);
  assert.equal(e.lignes()[1].ecouteurs.click, undefined);
});

test("la comparaison de la copie et de la réponse voit une séance qui vient d'être finie", () => {
  const e = monEspace();
  const avant = donneesDe(["splat"], ["splat"]);
  assert.equal(e.seancesEnMots(avant), e.seancesEnMots(donneesDe(["splat"], ["splat"], {prenom: "Léa"})));
  assert.notEqual(e.seancesEnMots(avant), e.seancesEnMots(donneesDe(["splat"], [])));
  assert.match(fonctionDe(page, "ouvrir"), /if \(copie && \(seancesEnMots\(donnees\) !== seancesEnMots\(copie\)/);
});

test("Mon espace : la carte sous « Ma semaine » ; plus rien du grand bloc, ni flèche ni point sur les ronds", () => {
  const html = page.slice(page.indexOf('<section id="ecran-espace"'), page.indexOf("</main>"));
  assert.match(html, /<section class="attend" id="attend" aria-label="À faire" hidden>/);
  assert.ok(html.indexOf('id="semaine"') < html.indexOf('id="attend"') && html.indexOf('id="attend"') < html.indexOf('id="applis"'));
  assert.doesNotMatch(page, /poserJour\(|etapesDuJour|id="jour"|id="jour-bouton"|class="progres"|gainDe|JOUR_AUCUN/);
  assert.doesNotMatch(fonctionDe(page, "porteDe"), /aFaire|seances/);
  assert.deepEqual(fonctionDe(page, "poserSeances").match(/innerHTML[^;]*;/g), ["innerHTML = COCHE_SEANCE;"], "la coche dessinée dans la page, rien du serveur");
  assert.match(style, /\.attend/);
});

test("au clic, la porte est revalidée avec les accès frais : fermée ou déplacée, on ne part pas, l'espace est relu (correctif Codex, point 11)", async () => {
  const source = ["billetFrais", "adresseAppli", "ouvrirAppli"].map(nom => fonctionDe(page, nom)).join("\n") + "\nreturn ouvrirAppli;";
  const essayer = async applis => {
    const departs = []; const relus = [];
    const ouvrirAppli = new Function("fetch", "window", "lireCode", "revenirAuCode", "verifierGarde", "gardeVisible", "ouvrir", source)(
      () => Promise.resolve({ok: true, status: 200, json: () => Promise.resolve({ok: true, billet: "neuf", applis})}),
      {location: {assign: a => departs.push(a)}, setTimeout: () => 0}, () => "ABC234", () => {}, () => false, false, (code, silencieux) => relus.push([code, silencieux]));
    await ouvrirAppli({button: 0, preventDefault() {}}, {dataset: {}}, APPLI("splat"), "ABC234", "ancien");
    return {departs, relus};
  };
  assert.deepEqual(await essayer([APPLI("splat")]), {departs: ["https://mathsgo.re/splat.html#b=neuf"], relus: []});
  assert.deepEqual(await essayer([APPLI("defi-tables")]), {departs: [], relus: [["ABC234", true]]}, "fermée depuis le dessin");
  assert.deepEqual(await essayer([{...APPLI("splat"), url: "https://mathsgo.re/ailleurs.html"}]), {departs: [], relus: [["ABC234", true]]}, "adresse changée");
  assert.deepEqual((await essayer(undefined)).departs.length, 1, "une réponse sans liste (ancien serveur) : comme avant");
});

// ------------------------------------------------------------ Ma classe › Réglages

const debutCarte = prof.indexOf("  // --------------------------------- « Aujourd'hui, dans Mon espace » (lot B2, 21/11/2026)");
const finCarte = prof.indexOf("  // ------------------------------------------- « Régler … » (serveur pro, lot 5b)");
assert.ok(debutCarte > 0 && finCarte > debutCarte, "la section de la carte");
const SECTION_CARTE = prof.slice(debutCarte, finCarte);
const TOUTES = ["defi-tables", "defi-calcul", "defi-conversions", "flash-anzan", "splat", "soley"];
const classeDe = (extra = {}) => ({id: 9, libelle: "405", applis: TOUTES.concat("coffres"), portes: TOUTES.concat("coffres"), portes_classe: TOUTES.concat("coffres"),
  reglages: {}, jour: [], ...extra});

function laCarte(classe, repondre = null, eleves = []) {
  const elements = {};
  const $ = id => elements[id] || (elements[id] = new Noeud(id));
  const messages = {}, appels = [];
  const etat = {classe, eleves, relues: 0, relire: null};
  const outils = new Function("document", "$", "messager", "etat", "appelBorne",
    `let classe = etat.classe; let eleves = etat.eleves; let reglageEnCours = false; let droitClasse = "proprietaire"; let generation = 1; let jeton = "j"; let vue = "reglages"; let demandeAppli = 0;
     const SANS_VERIFICATION = "…"; function viderControle() {} function surErreur() {} function poserQuiVoit() {}
     async function relireBornee() { etat.relues += 1; if (!etat.relire) return false; classe = etat.relire(); return true; }
     ${["APPLIS = [", "SOLEY_TOUJOURS", "SOLEY_TRAVAUX = [", "travailSoley", "MINUTES_CALCUL", "minutesValable"].map(n => constanteDe(prof, n)).join("\n")}
     ${["el", "nomDeLAppli", "poserEtatDeClasse", "ouvertureDeLaClasse", "avantDeLaClasse", "parLaClasse"].map(n => fonctionDe(prof, n)).join("\n")}
     ${SECTION_CARTE}
     return {poserJourClasse, choisirAppliDuJour, enregistrerJour, viderCarteJour, brouillon: () => jourBrouillon, classe: () => classe, naviguer: () => { demandeAppli += 1; }};`)(
    documentFaux, $, (id, texte, type) => { messages[id] = [texte, type]; }, etat,
    async (action, corps) => { appels.push([action, corps]); return repondre ? repondre(corps) : {ok: true, jour: corps.jour, reglages: corps.reglages ? {...classe.reglages, ...corps.reglages} : undefined}; });
  outils.poserJourClasse(true);
  const cases = () => $("jour-choix").tous().filter(n => n.nom === "input");
  const ronds = () => $("jour-soley").tous().filter(n => n.nom === "input");
  return {...outils, $, etat, appels, messages, cases, ronds,
    cochees: () => cases().filter(c => c.checked).map(c => c.value),
    ouverture: () => ronds().filter(r => r.checked).map(r => Number(r.value)),
    choisirRond: valeur => ronds().find(r => r.value === String(valeur)).ecouteurs.change()};
}

test("la carte : six cases décochées, ce qu'il faut finir pour chacune ; une appli fermée à la classe est grisée", () => {
  const c = laCarte(classeDe({reglages: {"defi-calcul": {minutes: 15}}}));
  assert.deepEqual(c.cases().map(x => [x.value, x.checked, x.disabled]), TOUTES.map(cle => [cle, false, false]));
  assert.deepEqual(c.$("jour-choix").tous().filter(n => n.nom === "small").map(n => n.textContent),
    ["Sa séance : environ 5\u00a0minutes", "Sa séance : 15\u00a0minutes", "Sa séance : 10\u00a0minutes", "Une série finie", "Une série finie", "Un niveau gagné"]);
  assert.equal(c.$("jour-apercu").textContent, "Rien de coché : tes élèves ne voient rien de plus.");
  const sans = laCarte(classeDe({applis: ["defi-tables"], portes: ["defi-tables"], portes_classe: ["defi-tables"]}));
  assert.deepEqual(sans.cases().filter(x => !x.disabled).map(x => x.value), ["defi-tables"]);
  assert.equal(sans.$("jour-soley").hidden, true, "sans Solèy, pas de question sur son ouverture");
});

test("Enregistrer : rien ne part avant ; puis UN envoi, la liste, l'ouverture de Solèy et « avant » ; rien de changé, rien d'envoyé", async () => {
  const c = laCarte(classeDe());
  c.choisirAppliDuJour("splat", true);
  c.choisirAppliDuJour("defi-tables", true);
  assert.equal(c.cases().find(x => x.value === "defi-tables").focalise, true, "la case redessinée garde le clavier");
  c.choisirRond(7);
  assert.equal(c.appels.length, 0);
  assert.equal(c.$("jour-apercu").textContent, "");
  await c.enregistrerJour();
  assert.deepEqual(c.appels, [["classes.modifier", {classe_id: 9, jour: ["defi-tables", "splat"], reglages: {soley: {ouverture: 7}},
    avant: {jour: [], applis: TOUTES.concat("coffres"), portes: c.appels[0][1].avant.portes, reglages: {soley: {}}}}]]);
  assert.deepEqual(c.appels[0][1].avant.portes.slice().sort(), TOUTES.concat("coffres").sort());
  assert.deepEqual(c.messages["message-jour"], ["Enregistré pour la 405.", "ok"]);
  assert.deepEqual([c.cochees(), c.ouverture()], [["defi-tables", "splat"], [7]]);
  await c.enregistrerJour();
  assert.equal(c.appels.length, 1);
  assert.deepEqual(c.messages["message-jour"], ["Aucune modification dans cet onglet.", "info"]);
  c.choisirAppliDuJour("defi-tables", false);
  c.choisirAppliDuJour("splat", false);
  await c.enregistrerJour();
  assert.deepEqual([c.appels[1][1].jour, "reglages" in c.appels[1][1]], [[], false], "tout décoché : liste vide, Solèy pas retouché");
});

test("Solèy coché : « Quand le reste est fini » ; fermé à la main, la carte prévient qu'il ne se verra pas", () => {
  const c = laCarte(classeDe({jour: ["defi-calcul", "soley"]}));
  const noms = () => c.$("jour-soley").tous().filter(n => n.nom === "span").map(n => n.textContent);
  assert.deepEqual(noms(), ["À tout moment", "Quand le reste est fini", "Fermé pour l’instant"]);
  c.choisirRond(2);
  assert.match(c.$("jour-apercu").textContent, /^Solèy est fermé/);
  c.choisirAppliDuJour("soley", false);
  assert.equal(noms()[1], "Quand les séances cochées sont finies");
});

test("une classe réglée avant : sa règle tient jusqu'à l'enregistrement, ses applis proposées déjà cochées ; « Aucun » devient rien de coché", () => {
  const c = laCarte(classeDe({reglages: {soley: {ouverture: 6}}}));
  assert.deepEqual([c.cochees(), c.ouverture()], [["defi-tables", "defi-calcul"], [7]]);
  assert.match(c.$("jour-apercu").textContent, /^Pour l’instant, Solèy s’ouvre après une séance de Défi calcul et une de Défi tables\./);
  assert.deepEqual(laCarte(classeDe({jour: ["@aucun"]})).cochees(), []);
  assert.match(applisPhp, /\nconst JOUR_AUCUN = '@aucun';\n/);
  assert.match(prof, /\n {2}const JOUR_AUCUN = "@aucun";\n/);
});

test("refusé parce que la classe a changé ailleurs (409) : l'état vrai, même si la relecture échoue ; un second clic n'écrase rien", async () => {
  const c = laCarte(classeDe(), () => { throw Object.assign(new Error("changée"), {statut: 409,
    donnees: {ok: false, applis: ["defi-tables", "splat"], jour: ["splat"], portes: ["defi-tables", "splat"], portes_classe: ["defi-tables", "splat"]}}); });
  c.choisirAppliDuJour("defi-calcul", true);
  await c.enregistrerJour();
  assert.equal(c.etat.relues, 1);
  assert.deepEqual([c.cochees(), c.classe().effectifsPerimes], [["splat"], true]);
  assert.deepEqual(c.messages["message-jour"], ["La 405 a été changée ailleurs\u00a0: la carte montre l’état actuel, refais ton choix.", "erreur"]);
  await c.enregistrerJour();
  assert.equal(c.appels.length, 1, "la liste vraie est déjà en place : rien ne part");
});

test("une réponse illisible n'est pas un refus ; une autre classe demandée pendant l'envoi garde la priorité", async () => {
  const muet = laCarte(classeDe(), () => { throw Object.assign(new Error("Le serveur ne répond pas."), {statut: 200, donnees: null}); });
  muet.choisirAppliDuJour("splat", true);
  await muet.enregistrerJour();
  assert.match(muet.messages["message-jour"][0], /^Peut-être enregistré/);
  let lacher;
  const c = laCarte(classeDe(), corps => new Promise(ok => { lacher = () => ok({ok: true, jour: corps.jour}); }));
  c.choisirAppliDuJour("splat", true);
  const fin = c.enregistrerJour();
  assert.ok(c.cases().every(x => x.disabled), "pendant l'envoi, tout est grisé");
  await new Promise(r => setImmediate(r));
  c.naviguer();
  lacher();
  await fin;
  assert.equal(c.etat.relues, 0, "relire la première classe annulerait l'ouverture de la seconde");
  assert.match(fonctionDe(prof, "ouvrirClasse"), /demandeAppli \+= 1;/);
});

test("une appli donnée à quelques élèves : proposée, et la carte dit à combien", () => {
  const acces = portes => ({acces: {portes}});
  const c = laCarte(classeDe({applis: ["defi-tables"], portes: ["defi-tables", "flash-anzan"], portes_classe: ["defi-tables"]}), null,
    [acces(["defi-tables", "flash-anzan"]), acces(["defi-tables"]), acces(["defi-tables"])]);
  assert.match(c.$("jour-choix").textContent, /AnzanUne série finie · ouverte à 1\u00a0élève sur\u00a03/);
  assert.deepEqual(c.cases().filter(x => !x.disabled).map(x => x.value), ["defi-tables", "flash-anzan"], "Anzan se coche même quand une seule élève l'a");
});

test("quitter la classe ou se déconnecter range la carte ; un second clic sur Réglages garde le brouillon ; le propriétaire seul enregistre", () => {
  const c = laCarte(classeDe());
  c.choisirAppliDuJour("splat", true);
  c.poserJourClasse(false);
  assert.deepEqual(c.cochees(), ["splat"], "le brouillon reste");
  c.viderCarteJour();
  assert.deepEqual([c.brouillon(), c.cases().length, c.ronds().length, c.$("jour-apercu").textContent], [null, 0, 0, ""]);
  for (const nom of ["viderLaClasse", "viderZones"]) assert.match(fonctionDe(prof, nom), /viderCarteJour\(\);/, nom);
  assert.match(fonctionDe(prof, "ouvrirReglages"), /poserJourClasse\(false\);/);
  assert.match(fonctionDe(prof, "enregistrerJour"), /droitClasse !== "proprietaire"/);
  assert.doesNotMatch(SECTION_CARTE, /innerHTML/);
});

test("les cases de la page sont celles que le serveur accepte (seance_du_jour, six au plus)", () => {
  const catalogue = applisPhp.slice(applisPhp.indexOf("const CATALOGUE_APPLIS = ["), applisPhp.indexOf("\n];", applisPhp.indexOf("const CATALOGUE_APPLIS = [")));
  const cles = catalogue.split(/\n {4}(?=')/).slice(1).filter(bloc => /'seance_du_jour' => true/.test(bloc)).map(bloc => /^'([^']+)'/.exec(bloc)[1]);
  assert.deepEqual(cles.sort(), TOUTES.slice().sort());
  assert.match(prof, new RegExp(`const SEANCES_DU_JOUR = ${JSON.stringify(TOUTES).replace(/[[\]]/g, "\\$&").replace(/,/g, ", ")};`));
  assert.match(applisPhp, /\nconst JOUR_MAX = 6;/);
});

test("correctif Codex 4 et 6 — la page ne refait pas la règle des portes ; les réponses de l'écriture et d'un tableau frais sont appliquées à la classe concernée", () => {
  // Les portes : celles du serveur, jamais recalculées depuis les applis ou les chapitres.
  for (const nom of ["porteDeLaClasse", "eleveALaPorte", "portesDuJour"]) {
    assert.doesNotMatch(fonctionDe(prof, nom), /chapitres|\.applis|reglages/, `${nom} : pas de règle recopiée`);
  }
  assert.match(fonctionDe(prof, "eleveALaPorte"), /clesLues\(eleve\.acces\.portes\)/);
  assert.match(fonctionDe(prof, "portesDuJour"), /clesLues\(classe\.portes\)/);
  // poserAccesDeLEleve : la réponse d'un envoi réussi, et les portes de SA classe seulement.
  const eleve = {id: 3, ajouts: {}, acces: {applis: ["defi-tables"], portes: ["defi-tables"]}};
  const reportes = [];
  const jouer = (classe, donnees) => new Function("classe", "reporterAccesDeLaListe",
    `${fonctionDe(prof, "clesLues")}\n${fonctionDe(prof, "poserPortesDeClasse")}\n${fonctionDe(prof, "poserAccesDeLEleve")}\nposerAccesDeLEleve(arguments[2], arguments[3]); return classe;`)(classe, l => reportes.push(l), eleve, donnees);
  const autre = jouer({id: 8, portes: ["defi-tables"]}, {ajouts: {"flash-anzan": {}}, acces: {applis: ["defi-tables", "flash-anzan"], portes: ["defi-tables", "flash-anzan"]},
    classe_portes: {classe_id: 9, portes: ["defi-tables", "flash-anzan"], portes_classe: ["defi-tables"]}});
  assert.deepEqual(eleve.acces.portes, ["defi-tables", "flash-anzan"], "ce que voit l'élève : la réponse");
  assert.deepEqual(reportes, [[eleve]], "reporté sur les listes des autres onglets");
  assert.deepEqual(autre.portes, ["defi-tables"], "les portes d'une AUTRE classe ne touchent pas la classe ouverte");
  const meme = jouer({id: 9, portes: ["defi-tables"]}, {classe_portes: {classe_id: 9, portes: ["defi-tables", "flash-anzan"], portes_classe: ["defi-tables"]}});
  assert.deepEqual([meme.portes, meme.portes_classe], [["defi-tables", "flash-anzan"], ["defi-tables"]]);
  const regler = fonctionDe(prof, "enregistrerRegler");
  assert.match(regler, /const reponse = await appelBorne\("eleves\.acces"[^;]*;\s*reussis\.push\(eleve\);[\s\S]{0,400}if \(encoreLa\(\) && memeClasse\(\)\) poserAccesDeLEleve\(eleve, reponse\);/, "la réponse d'un envoi réussi, après vérification de la classe");
  assert.match(regler, /erreur\.statut === 409 && encoreLa\(\) && memeClasse\(\)\) poserAccesDeLEleve\(eleve, erreur\.donnees\);/, "un 409 tardif : seulement si c'est encore la même classe");
  assert.match(regler, /const reponse = await appelBorne\("classes\.modifier"[^;]*;\s*classeEcrite = true;[\s\S]{0,200}poserPortesDeClasse\(reponse\);/);
  // Un tableau frais (changement d'onglet) : la classe ET ses élèves, ensemble, si c'est encore la classe ouverte.
  const afficher = fonctionDe(prof, "afficherAppli");
  assert.match(afficher, /if \(!classe \|\| classe\.id !== classeId\) return;\s*if \(donnees && donnees\.classe && donnees\.classe\.id === classeId\) reprendreLaClasse\(donnees\.classe\);/);
  const reprise = new Function("classe", `${fonctionDe(prof, "reprendreLaClasse")}\nreprendreLaClasse(arguments[1]); return classe;`)(
    {id: 9, libelle: "405", applis: ["splat"], jour: [], portes: ["splat"], droit: "proprietaire", effectifsPerimes: true},
    {id: 9, libelle: "405", applis: ["defi-tables"], reglages: {}, jour: ["@aucun"], portes: ["defi-tables", "flash-anzan"], portes_classe: ["defi-tables"], droit: "lecture"});
  assert.deepEqual(reprise, {id: 9, libelle: "405", applis: ["defi-tables"], reglages: {}, jour: ["@aucun"], portes: ["defi-tables", "flash-anzan"], portes_classe: ["defi-tables"], droit: "proprietaire"},
    "activités, liste et portes reprises ; le droit reste celui de l'ouverture ; les comptes redeviennent sûrs");
});
