import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {page, script, fonction, constante, reglerRejoue, texte} from "./suivi-regler-banc.mjs";

// Les menus de l'espace prof (24/12/2026, version 4 choisie par Gwenaël) : une
// colonne à gauche (un menu qui s'ouvre au téléphone), la page « Applis » (ce
// que la classe a, d'un coup d'œil, avec un interrupteur) et la page « Séries
// et évaluations ». Le vrai navigateur : tests/suivi-menus-espace-prof-ecrans.cjs.

const style = page.slice(page.indexOf("<style>"), page.indexOf("</style>"));
const classe = (applis = ["defi-tables", "splat"]) => ({id: 9, libelle: "405", applis, reglages: {splat: {mondes: [1, 2]}}, droit: "proprietaire"});
const eleves = [{id: 1, prenom: "Rania", initiale: "", code: "A"}, {id: 2, prenom: "Lucas", initiale: "", code: "B"}];

// ------------------------------------------------------------ la colonne

test("la colonne : la classe tout en haut, puis La classe, Applis et les applis, Séance en direct, Séries, Élèves, Réglages, et le compte en bas", () => {
  const colonne = page.slice(page.indexOf('<nav class="colonne" id="colonne"'), page.indexOf("</nav>"));
  const rangs = ["bouton-classes", "onglet-classe", "onglet-applis", "choix-appli", "seance-direct", "onglet-series", "onglet-eleves", "onglet-reglages", "colonne-compte", "colonne-deconnexion"]
    .map(id => colonne.indexOf(`id="${id}"`));
  rangs.forEach((rang, i) => assert.ok(rang > (rangs[i - 1] || 0), `rang ${i}`));
  const APPLIS = new Function(`${constante("APPLIS")}\nreturn APPLIS;`)();
  assert.deepEqual([...colonne.matchAll(/data-appli="([\w-]+)"/g)].map(m => m[1]), APPLIS.map(a => a.cle), "toutes les applis, dans l'ordre du catalogue");
  assert.match(script, /\$\("onglets"\)\.addEventListener\("click", evenement => \{[\s\S]*?fermerColonne\(\);[\s\S]*?\}, true\);/, "le menu du téléphone se referme avant que la colonne soit redessinée");
  assert.match(fonction("montrer"), /classList\.toggle\("en-classe", ecran === "ecran-classe"\);/);
});

test("la colonne à la déconnexion : ni prénom ni page ouverte ; elle ne s'imprime pas", () => {
  const zones = new Function(`${constante("ZONES_TEXTE")}\n${constante("ZONES_MESSAGE")}\n${constante("BLOCS_A_CACHER")}\nreturn {ZONES_TEXTE, ZONES_MESSAGE, BLOCS_A_CACHER};`)();
  assert.ok(zones.ZONES_TEXTE.includes("liste-applis"), "« seulement Rania » part aussi");
  assert.ok(zones.ZONES_MESSAGE.includes("message-applis"));
  assert.ok(zones.BLOCS_A_CACHER.includes("vue-applis"));
  assert.match(fonction("oublierEtat"), /pageSeries = false;/);
  assert.match(fonction("dessinerApplis"), /if \(!classe \|\| vue !== "applis"\) \{ liste\.textContent = ""; return; \}/, "hors de sa page, la liste est vide");
  assert.match(style, /@media screen and \(min-width: 1000px\)/, "la colonne fixe est pour l'écran, pas pour le papier");
});

test("« Séries et évaluations » : sa page, vidée en la quittant ; un bouton y mène depuis Défi calcul", () => {
  assert.match(fonction("ouvrirSeries"), /afficherAppli\("defi-calcul", \{vue: "appli", pageSeries: true\}\);/);
  assert.match(fonction("allerAAppli"), /afficherAppli\(cle, \{vue: "appli", pageSeries: false\}\);/);
  for (const nom of ["ouvrirApplis", "ouvrirEleves", "ouvrirLaClasse", "ouvrirReglages"]) assert.match(fonction(nom), /pageSeries = false;/, nom);
  // 26/12/2026 : de cette page, un bouton mène aux évaluations de Défi tables.
  assert.match(page, /id="vers-eval-tables" hidden>Évaluations de Défi tables ›<\/button>/);
  assert.match(fonction("allerAuxEvaluationsDeTables"), /await afficherAppli\("defi-tables", \{vue: "appli", pageSeries: false\}\);/);
  assert.match(fonction("poserAppli"), /\$\("vers-eval-tables"\)\.hidden = droitClasse === "lecture" \|\| !eleves\.length/);
  assert.match(fonction("poserVue"), /if \(\$\("dc-eval"\)\.open !== surSeries\(\)\) \$\("dc-eval"\)\.open = surSeries\(\);/);
  assert.match(page, /<button type="button" class="secondaire vers-series" id="vers-series" hidden>Séries et évaluations ›<\/button>/);
});

// ------------------------------------------------------------ l'interrupteur

const banc = options => { const b = reglerRejoue({classe: classe(), eleves, ...options}); b.f.poser({vue: "applis"}); return b; };

test("l'interrupteur ouvre à toute la classe : la liste entière part, avec « avant » ; le message est dans la page « Applis »", async () => {
  const b = banc();
  await b.f.ouvrirATouteLaClasse("coffres");
  const envois = b.serveur.appels.filter(a => a.action === "classes.modifier");
  assert.equal(envois.length, 1);
  assert.deepEqual(envois[0].corps.applis, ["defi-tables", "splat", "coffres"]);
  assert.deepEqual(envois[0].corps.avant.applis, ["defi-tables", "splat"]);
  assert.match(texte(b.$("message-applis")), /^Coffres magiques ouvert à toute la 405/);
  assert.equal(texte(b.$("message-appli")), "");
});

test("l'interrupteur ferme : on demande d'abord ; « Annuler » n'envoie rien ; les réglages ne partent pas", async () => {
  const non = banc({reponses: [false]});
  await non.f.fermerATouteLaClasse("splat");
  assert.match(non.questions[0].texte, /Leur travail reste enregistré : rien n’est effacé\./);
  assert.equal(non.serveur.appels.length, 0);
  const oui = banc({reponses: [true]});
  await oui.f.fermerATouteLaClasse("splat");
  const [envoi] = oui.serveur.appels;
  assert.equal(envoi.action, "classes.modifier");
  assert.deepEqual(envoi.corps.applis, ["defi-tables"]);
  assert.equal("reglages" in envoi.corps, false);
  assert.deepEqual(oui.serveur.etat.classe.reglages.splat, {mondes: [1, 2]}, "rouverte, elle retrouve ses réglages");
});

test("l'interrupteur ne ferme pas la dernière appli, et rien ne part pour un collègue ni pendant un autre enregistrement", async () => {
  const seule = reglerRejoue({classe: classe(["splat"]), eleves, reponses: [true]});
  seule.f.poser({vue: "applis"});
  await seule.f.fermerATouteLaClasse("splat");
  assert.equal(seule.serveur.appels.length, 0);
  assert.match(texte(seule.$("message-applis")), /^Une classe garde au moins une appli/);
  const collegue = banc({droit: "ecriture", reponses: [true]});
  await collegue.f.fermerATouteLaClasse("splat");
  await collegue.f.ouvrirATouteLaClasse("coffres");
  assert.equal(collegue.serveur.appels.length, 0);
  assert.match(fonction("dessinerApplis"), /if \(proprietaire\) \{[\s\S]*?"inter"[\s\S]*?"secondaire regler"/, "ni interrupteur ni « Régler » pour un collègue");
});

test("fermer pendant qu'un autre onglet a changé la classe : rien n'est écrasé", async () => {
  const b = banc({reponses: [true]});
  b.serveur.changerLaClasseAilleurs({applis: ["defi-tables", "coffres", "splat"]});
  await b.f.fermerATouteLaClasse("splat");
  assert.deepEqual(b.serveur.etat.classe.applis, ["defi-tables", "coffres", "splat"]);
  assert.match(texte(b.$("message-applis")), /changée ailleurs/);
});

test("un même verrou : deux touches rapprochées n'envoient qu'une demande", async () => {
  const b = banc({reponses: [true, true]});
  await Promise.all([b.f.ouvrirATouteLaClasse("coffres"), b.f.ouvrirATouteLaClasse("flash-anzan")]);
  assert.equal(b.serveur.appels.filter(a => a.action === "classes.modifier").length, 1);
});

test("les recettes d'écran du lot sont inscrites", () => {
  assert.match(readFileSync(new URL("../scripts/verifier-navigateur.mjs", import.meta.url), "utf8"), /suivi-menus-espace-prof-ecrans\.cjs/);
});

// ------------------------------------------------- « La classe au travail »

const auTravail = (jours, incompletes = [], tableaux = {"defi-tables": [], splat: []}) => {
  // jours[id] : le nombre de jours travaillés, de la plus ancienne semaine (0) à celle en cours (7).
  const f = new Function("bilanEleve", "tableaux", `
    const applisDuBilan = () => ["defi-tables", "splat"], suiviApp = (cle, eleve) => (eleve.parcours && eleve.parcours.bon ? {jours: []} : null);
    ${fonction("eleveDe")}
    const jourPlus = (jour, n) => { const d = new Date(jour + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
    const lundiDuJour = jour => { const d = new Date(jour + "T12:00:00Z"); return jourPlus(jour, -((d.getUTCDay() + 6) % 7)); };
    ${fonction("semainesDeLaClasse")}
    return {semainesDeLaClasse, jourPlus, lundiDuJour};`);
  const lundi0 = "2026-11-02";
  const bilanEleve = (id, jour) => {
    const fin = Math.floor((new Date(`${jour}T12:00:00Z`) - new Date(`${lundi0}T12:00:00Z`)) / 86400000 / 7);
    return {semaines: [3, 2, 1, 0].map(k => fin - k).map(k => ({lundi: outils.jourPlus(lundi0, 7 * k), jours: jours[id][k], incomplete: incompletes.includes(`${id}-${k}`)}))};
  };
  const outils = f(bilanEleve, tableaux);
  const liste = Object.keys(jours).map(id => ({id: Number(id)}));
  const bilans = new Map(liste.map(e => [e.id, bilanEleve(e.id, "2026-12-24")]));
  return outils.semainesDeLaClasse(liste, bilans, "2026-12-24");
};

test("« La classe au travail » : huit semaines qui se suivent ; 3 jours ou plus, 1 ou 2 jours, rien ; une semaine mal connue n'est jamais « rien »", () => {
  const s = auTravail({1: [0, 1, 2, 3, 4, 5, 7, 1], 2: [3, 0, 0, 0, 0, 0, 0, 0], 3: [0, 0, 0, 0, 0, 0, 2, 3]}, ["2-1", "3-7"]);
  assert.deepEqual(s.map(x => x.lundi), ["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21"]);
  const ids = genre => s.map(x => x[genre].map(e => e.id).join());
  assert.deepEqual(ids("plus"), ["2", "", "", "1", "1", "1", "1", "3"]);
  assert.deepEqual(ids("peu"), ["", "1", "1", "", "", "", "3", "1"]);
  const partielle = auTravail({1: [2, 0, 0, 0, 0, 0, 0, 0], 2: [4, 0, 0, 0, 0, 0, 0, 0]}, ["1-0", "2-0"]);
  assert.deepEqual([partielle[0].inconnu, partielle[0].plus].map(l => l.map(e => e.id).join()), ["1", "2"], "2 jours connus d'une semaine coupée : on ne sait pas ; 4 : 3 jours ou plus");
  assert.deepEqual(ids("inconnu"), ["", "2", "", "", "", "", "", ""], "remis à zéro : on ne sait pas");
  assert.deepEqual(ids("rien"), ["1,3", "3", "2,3", "2,3", "2,3", "2,3", "2", "2"]);
});

test("« La classe au travail » : une appli pas lue (tous les élèves) ou une progression illisible (cet élève) : « on ne sait pas », jamais « rien » ni « 1 ou 2 jours »", () => {
  const jours = {1: [0, 0, 0, 0, 0, 0, 0, 3], 2: [0, 0, 0, 0, 0, 0, 0, 1], 3: [0, 0, 0, 0, 0, 0, 0, 0]};
  const cetteSemaine = tableaux => { const s = auTravail(jours, [], tableaux)[7]; return ["plus", "peu", "rien", "inconnu"].map(g => s[g].map(e => e.id).join()); };
  const bon = id => ({id, parcours: {bon: true}, maj_le: "2026-12-20"}), vide = id => ({id, parcours: null, maj_le: null});
  assert.deepEqual(cetteSemaine({"defi-tables": [bon(1), bon(2), vide(3)], splat: [vide(1), vide(2), vide(3)]}), ["1", "2", "3", ""], "tout est lu ; une appli jamais commencée ne compte pas");
  assert.deepEqual(cetteSemaine({"defi-tables": [bon(1), bon(2), bon(3)]}), ["1", "", "", "2,3"], "SPLAT! n'a pas pu être lu");
  for (const abime of [{parcours: {bon: false}, maj_le: "2026-12-20"}, {parcours: null, maj_le: "2026-12-20"}]) {
    assert.deepEqual(cetteSemaine({"defi-tables": [bon(1), bon(2), {id: 3, ...abime}], splat: []}), ["1", "2", "", "3"], "l'élève 3 seulement");
  }
});

test("« La classe au travail » : rien de plus demandé au serveur ; vidé avec La classe ; pas de graphique vide", () => {
  const source = fonction("dessinerClasseAuTravail") + fonction("semainesDeLaClasse");
  assert.doesNotMatch(source, /appel\(|fetch\(/);
  assert.match(source, /\$\("lc-travail"\)\.hidden = !semaines\.some\(/);
  assert.ok(constante("ZONES_LA_CLASSE").includes('"lc-travail-barres"'));
  assert.match(fonction("viderZonesClasse"), /"lc-travail"/);
});

// Relecture Codex (24/12/2026), défaut B : ce que la page sait ne plus savoir.
const oublie = new Function(`
  const jourPlus = (jour, n) => { const d = new Date(jour + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  ${fonction("oublieAvant")}
  return oublieAvant;`)();

test("graphique : 60 entraînements gardés dans Défi tables, le reste n'est pas « rien » ; la borne est celle du moteur", async () => {
  const jours = n => Array.from({length: n}, (_, i) => `2026-12-${String(1 + Math.floor(i / 4)).padStart(2, "0")}`);
  const eleve = n => ({parcours: {epoque: 0, horsSeance: {jours: jours(n)}}});
  assert.equal(oublie("defi-tables", eleve(60)), "2026-12-01");
  assert.equal(oublie("defi-tables", eleve(59)), null);
  const moteur = await import("../_serveur/public/prof/defi_tables_mon_parcours.js");
  assert.equal((moteur.default || moteur).SEUILS.seance.garder, 60);
  assert.match(fonction("oublieAvant"), /HORS_SEANCE_GARDES = 60;/);
});

test("graphique : recommencé à zéro, on ne sait rien d'avant la première trace, ni d'avant la dernière activité reçue", () => {
  const maj_le = "2026-12-17T21:00:00.000000Z";   // le 18 à La Réunion
  assert.equal(oublie("defi-calcul", {maj_le, parcours: {version: 35, epoque: 1}}), "2026-12-19");
  assert.equal(oublie("defi-calcul", {maj_le, parcours: {version: 35, epoque: 1, seances: ["2026-12-16", "2026-12-18"]}}), "2026-12-16");
  assert.equal(oublie("defi-calcul", {maj_le, parcours: {version: 35, epoque: 0}}), null, "jamais remis à zéro : « rien » veut dire rien");
  assert.equal(oublie("defi-calcul", {maj_le: null, parcours: null}), null);
  assert.match(fonction("dessinerClasseAuTravail"), /\["On ne sait pas", s\.inconnu\]/, "aucune cause donnée");
  assert.match(fonction("bilanEleve"), /oubliee: Boolean\(oublie && oublie > debutSemaine\)/);
});

// Défaut A : une classe vide, sans l'appli regardée, montre ses élèves à elle
// AVANT la seconde lecture. Défaut C : la page ne change qu'une fois l'appli lue.
const navigation = ({reponse}) => new Function("reponse", `
  const journal = [], messages = [];
  let classe = {id: 1, applis: ["defi-calcul"]}, vue = "applis", pageSeries = false, demandeAppli = 0, jeton = "j";
  let tableaux = {}, appliAffichee = "defi-tables", eleves = [];
  const APPLIS = [{cle: "defi-tables"}, {cle: "defi-calcul"}], window = {scrollTo() {}};
  const chargerMoteurDe = async () => {}, elevesLus = (cle, l) => l, api = () => reponse();
  const reprendreLaClasse = () => {}, reporterAccesDeLaListe = () => {}, retenirChoixAppli = () => {};
  const poserAppli = () => journal.push(vue + "/" + pageSeries + "/" + appliAffichee), redessin = {demander() {}};
  const messager = (zone, texte) => { if (texte) messages.push([zone, texte]); };
  const zoneVisible = () => true;
  ${constante("ZONES_PAR_VUE")}
  ${fonction("zoneAppli")}
  ${fonction("surErreur")}
  ${fonction("afficherAppli")}
  ${fonction("allerAAppli")}
  ${fonction("ouvrirSeries")}
  return {allerAAppli, ouvrirSeries, journal, messages, etat: () => ({vue, pageSeries, appliAffichee}), poser: v => { vue = v; }};`)(reponse);
const attendre = async () => { for (let i = 0; i < 5; i += 1) await new Promise(r => setImmediate(r)); };

test("« Résultats › » et « Séries » sans réseau : on reste sur la page, qui le dit en français", async () => {
  for (const geste of ["allerAAppli", "ouvrirSeries"]) for (const anglais of ["Failed to fetch", "Load failed", "NetworkError when attempting to fetch resource."]) {
    const b = navigation({reponse: async () => { throw new TypeError(anglais); }});
    b[geste]("defi-calcul");
    await attendre();
    assert.deepEqual(b.etat(), {vue: "applis", pageSeries: false, appliAffichee: "defi-tables"});
    assert.deepEqual(b.messages, [["message-applis", "Le serveur ne répond pas. Vérifie la connexion, puis réessaie."]]);
  }
});

test("« Résultats › » et « Séries » : la page change quand l'appli est lue ; une autre page choisie entre-temps reste", async () => {
  const b = navigation({reponse: async () => ({eleves: []})});
  b.ouvrirSeries();
  assert.equal(b.etat().vue, "applis");
  await attendre();
  assert.deepEqual(b.journal, ["appli/true/defi-calcul"]);
  const c = navigation({reponse: async () => ({eleves: []})});
  c.allerAAppli("defi-calcul");
  c.poser("eleves");
  await attendre();
  assert.equal(c.etat().vue, "eleves");
});

test("une classe vide ouverte depuis « Séries » : son tableau est dessiné avant la seconde lecture", () => {
  assert.match(fonction("ouvrirClasse"), /!presentes\.includes\(voulue\)\) \{\s*poserAppli\(\);[\s\S]*?dessinerTableau\(\);\s*await afficherAppli\(presentes\[0\]\);/);
});

// Défaut D.
test("« Régler » : changé ailleurs et relecture en panne, « Enregistrer » relit d'abord et n'efface rien", async () => {
  const b = banc();
  b.f.poser({appli: "splat"});
  b.f.ouvrirRegler("splat");
  b.f.etat().reglage.brouillon.listes.mondes.delete(2);
  b.serveur.changerLaClasseAilleurs({reglages: {splat: {mondes: [1, 2, 3]}}});
  b.serveur.relecture("panne");
  await b.f.enregistrerRegler();
  await b.f.enregistrerRegler();
  assert.deepEqual(b.serveur.etat.classe.reglages.splat, {mondes: [1, 2, 3]});
  assert.equal(b.serveur.appels.filter(a => a.action === "classes.modifier").length, 1, "le second appui n'envoie rien");
  assert.match(texte(b.$("regler-message")), /^Rien n’est enregistré : le réglage a changé ailleurs/);
  b.serveur.relecture("ok");
  await b.f.enregistrerRegler();
  assert.deepEqual([...b.f.etat().reglage.brouillon.listes.mondes], [1, 2, 3], "la fenêtre montre l'état actuel");
  b.f.etat().reglage.brouillon.listes.mondes.delete(2);
  await b.f.enregistrerRegler();
  assert.deepEqual(b.serveur.etat.classe.reglages.splat, {mondes: [1, 3]}, "le réglage refait passe");
});

test("l'interrupteur : enregistré et relecture en panne, il montre le nouvel état ; une autre classe choisie n'est pas annulée", async () => {
  const b = banc({reponses: [true]});
  b.serveur.relecture("panne");
  await b.f.ouvrirATouteLaClasse("coffres");
  assert.ok(b.f.etat().classe.applis.includes("coffres"));
  await b.f.fermerATouteLaClasse("splat");
  assert.equal(b.f.etat().classe.applis.includes("splat"), false);
  const c = banc();
  c.serveur.tenir(true);
  const envoi = c.f.ouvrirATouteLaClasse("coffres");
  c.f.poser({naviguer: true});
  c.serveur.lacher();
  await envoi;
  assert.deepEqual(c.journal, [], "pas de relecture par-dessus");
  assert.equal(c.f.etat().reglageEnCours, false);
});

test("« la 405 », « la CM1 », mais « la classe » pour un nom qui n'est pas forcément féminin (26/12/2026)", () => {
  const page = readFileSync(new URL("../_serveur/public/prof/index.php", import.meta.url), "utf8");
  const debut = page.indexOf("  function laClasse(");
  const laClasse = new Function(`${page.slice(debut, page.indexOf("\n  }", debut) + 4)}\nreturn laClasse;`)();
  assert.deepEqual(["405", "6e A", "CM1", "CP bleu", "cours particuliers", "Boulier", "CPE", ""].map((x) => laClasse(x)),
    ["la 405", "la 6e A", "la CM1", "la CP bleu", "la classe", "la classe", "la classe", "la classe"]);
  assert.deepEqual([laClasse("405", true), laClasse("cours particuliers", true)], ["La 405", "La classe"]);
  assert.equal(page.match(/\bla \$\{(?:classe\.)?libelle\}/gi).length, 1, "ailleurs, passer par laClasse()");
});
