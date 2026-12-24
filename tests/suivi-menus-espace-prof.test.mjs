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
  assert.match(fonction("ouvrirSeries"), /vue = "appli";\s*pageSeries = true;\s*afficherAppli\("defi-calcul"\);/);
  for (const nom of ["allerAAppli", "ouvrirApplis", "ouvrirEleves", "ouvrirLaClasse", "ouvrirReglages"]) assert.match(fonction(nom), /pageSeries = false;/, nom);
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
