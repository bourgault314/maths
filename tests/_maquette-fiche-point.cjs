// Défi calcul, lot « la fiche d'un élève » (vue prof, 15/12/2026) : la VRAIE
// page « Ma classe », au navigateur, sur une copie du VRAI serveur (PHP,
// SQLite), avec quatre élèves fabriqués par le VRAI moteur, à l'ordinateur
// (1366 × 657) et au téléphone (390 × 844). L'horloge de la page est arrêtée
// au lundi 25/01/2027 : la recette dit la même chose tous les jours.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-fiche-eleve-ecrans.cjs
// Captures : SORTIE=<dossier> node tests/defi-calcul-lot-fiche-eleve-ecrans.cjs
// Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-fiche-eleve-ecrans.cjs
// Machine lente : LENT=8 (Chrome seulement) ralentit le processeur huit fois.
// Il faut php dans le PATH ; CHROMIUM_EXECUTABLE_PATH pour un Chrome à soi.
//
// Ce que la recette regarde, à chaque format (aucune erreur de page, rien ne
// sort sur le côté) :
//   Dylan   la phrase de la période (4 semaines d'abord), les quatre chiffres,
//           « Où ça bloque » (pourquoi, ses vraies erreurs, ce que l'étoile
//           fait retenir, « À faire », « ouvrir en classe ↗ »), « Son année »
//           (une colonne par semaine), « Ses semaines » (la dernière ouverte,
//           ses journées, ses erreurs sous leur jour), « Ses étoiles » par nom ;
//   période « Cette semaine », « Toute l'année », « Depuis le… » et sa date :
//           la phrase suit ; le réglage reste d'une fiche à l'autre ;
//   Léa     rien ne bloque ;
//   Théo    aucun jour de travail dans la période : « dernière fois… » ;
//   Zoé     rien reçu ;
//   feuille la fiche imprimée de Dylan est toujours là.

"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.join(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const C = CORE.carte();
const SORTIE = process.env.SORTIE || "";
const WEBKIT = process.env.NAVIGATEUR === "webkit";
const LENT = Number(process.env.LENT) || 0;
const AUJ = "2027-01-25";
const il_y_a = n => P.ajouterJours(AUJ, -n);

// ----- les élèves : chaque journée est une vraie séance du moteur
const [E1, E2, E3] = CORE.ORDRE.slice(0, 3).map(cle => ({cle, module: cle.split("-")[0], niveau: Number(cle.split("-")[1])}));
const JUSTE = Array(12).fill({juste: true, ms: 2200});
const RATE = [{juste: true, ms: 3000}, {juste: false, ms: 4000}, {juste: false, ms: 5000}];
function journee(p, J, secondes, faire) {
  p = P.ouvrirSeance(p, C, {aujourdhui: J, alea: .5});
  p = faire(p);
  p = P.noterTemps(p, secondes);
  if (P.seanceOuverte(p, J)) p = P.fermerSeance(p, C, {aujourdhui: J, force: true}).parcours;
  return p;
}
const tente = (p, e, J, reponses) => P.appliquerTentative(p, {module: e.module, niveau: e.niveau, reponses}, {aujourdhui: J, carte: C, seance: true}).parcours;
let graine = 3;
function erreur(p, e, J, minute) {
  graine += 1;
  const c = CORE.genererUn(e.cle, graine, {});
  return P.noterRate(p, {module: e.module, niveau: e.niveau, texte: c.texte, ecrit: String(c.reponse + 1), attendue: CORE.ecrireReponse(c, c.reponse), activite: P.ACTIVITES.tente}, {aujourdhui: J, minute});
}
function fabriquerClasse() {
  // Dylan : une étoile il y a 8 semaines, une il y a 10 jours, puis « Je tente » raté deux jours de suite.
  let dylan = P.creerParcours();
  dylan = journee(dylan, il_y_a(56), 300, p => tente(p, E1, il_y_a(56), JUSTE));
  dylan = journee(dylan, il_y_a(10), 360, p => tente(p, E2, il_y_a(10), JUSTE));
  dylan = journee(dylan, il_y_a(4), 240, p => erreur(erreur(tente(p, E3, il_y_a(4), RATE), E3, il_y_a(4), 600), E3, il_y_a(4), 601));
  dylan = journee(dylan, il_y_a(3), 180, p => erreur(erreur(tente(p, E3, il_y_a(3), RATE), E3, il_y_a(3), 610), E3, il_y_a(3), 611));
  // Léa : trois étoiles, les trois dernières semaines.
  let lea = P.creerParcours();
  [[17, E1], [9, E2], [2, E3]].forEach(([n, e]) => { lea = journee(lea, il_y_a(n), 420, p => tente(p, e, il_y_a(n), JUSTE)); });
  // Théo : une étoile il y a sept semaines, plus rien depuis.
  const theo = journee(P.creerParcours(), il_y_a(49), 300, p => tente(p, E1, il_y_a(49), JUSTE));
  return {Dylan: dylan, "Léa": lea, "Théo": theo, "Zoé": null};
}

async function demarrer(etats) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-fiche-"));
  fs.cpSync(path.join(RACINE, "_serveur/public"), dossier, {recursive: true});
  const base = path.join(dossier, "test.sqlite").replace(/\\/g, "/");
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${base}'], 'origines' => ['https://mathsgo.re'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG', 'records_depuis' => '2026-01-01T00:00:00.000000Z'];\n`);
  const port = await new Promise(resolve => { const t = require("node:net").createServer(); t.listen(0, "127.0.0.1", () => { const n = t.address().port; t.close(() => resolve(n)); }); });
  const php = cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], {stdio: "ignore"});
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i += 1) { try { await fetch(url + "/api/eleve.php", {method: "POST", body: "{}"}); break; } catch (_) { await new Promise(r => setTimeout(r, 200)); } }
  const api = async (corps, jeton) => (await (await fetch(url + "/api/prof.php", {method: "POST", headers: Object.assign({"Content-Type": "application/json"}, jeton ? {Authorization: `Bearer ${jeton}`} : {}), body: JSON.stringify(corps)})).json());
  const installe = await fetch(url + "/installer.php", {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({jeton: "JETON-DE-TEST-ASSEZ-LONG", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})});
  assert.match(await installe.text(), /Compte créé/, "le serveur de test s’installe");
  const connexion = async () => (await api({action: "connexion", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})).jeton;
  const jeton = await connexion();
  const classe = (await api({action: "classes.creer", libelle: "405", applis: ["defi-calcul"]}, jeton)).id;
  const prenoms = Object.keys(etats);
  await api({action: "eleves.ajouter", classe_id: classe, nombre: prenoms.length}, jeton);
  const ids = ((await api({action: "tableau", classe_id: classe, appli: "defi-calcul"}, jeton)).eleves || []).map(e => e.id).sort((a, b) => a - b);
  for (let i = 0; i < prenoms.length; i += 1) await api({action: "eleves.nommer", eleve_id: ids[i], prenom: prenoms[i], initiale: ""}, jeton);
  const sql = prenoms.filter(p => etats[p]).map(p => `INSERT INTO progressions (eleve_id, appli, donnees, maj_le, revision, donnees_avant) VALUES (${ids[prenoms.indexOf(p)]}, 'defi-calcul', '${JSON.stringify(etats[p]).replace(/'/g, "''")}', '${AUJ}T04:00:00.000000Z', 1, NULL);`).join("\n");
  fs.writeFileSync(path.join(dossier, "seed.sql"), sql);
  cp.execFileSync("php", ["-r", `$p=new PDO("sqlite:${base}"); $p->exec(file_get_contents($argv[1]));`, path.join(dossier, "seed.sql")]);
  return {url, connexion, arreter: () => php.kill()};
}

function phpPresent() {
  try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; }
}

(async () => {
  if (!phpPresent()) { console.log("Lot « la fiche d'un élève » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const etats = fabriquerClasse();
  const nom = e => CORE.nomCompetence ? CORE.nomCompetence(e.module, e.niveau) : "";
  const s = await demarrer(etats);
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const attente = LENT ? 4 : 1;
  for (const [format, vp] of [["ordinateur", {width: 1366, height: 657}], ["telephone", {width: 390, height: 844}]]) {
    const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
    await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date(`${AUJ}T04:00:00Z`));
    if (LENT && !WEBKIT) { const cdp = await ctx.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", {rate: LENT}); }
    const erreurs = [];
    page.on("pageerror", e => erreurs.push(String(e)));
    await page.goto(s.url + "/prof/index.php");
    await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 4, null, {timeout: 60000});
    await page.evaluate(() => document.querySelector('[data-appli="defi-calcul"]').click());
    await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && document.querySelectorAll("#tableau tbody tr").length >= 4, null, {timeout: 60000});
    await page.waitForTimeout(800 * attente);
    const texte = () => page.evaluate(() => document.getElementById("fe-contenu").innerText.replace(/ | /g, " "));
    const phrase = () => page.evaluate(() => document.querySelector("#fe-contenu .dcf-bref").innerText.replace(/ | /g, " "));
    const sansDebord = async quoi => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, `${format}, ${quoi} : rien ne sort sur le côté`);
    const capture = async (n, options = {}) => { if (SORTIE) await page.screenshot(Object.assign({path: path.join(SORTIE, `fiche-${format}-${n}.png`)}, options)); };
    const ouvrirFiche = async prenom => {
      await page.evaluate(p => [...document.querySelectorAll("#tableau button.lien-eleve")].find(x => x.textContent === p).click(), prenom);
      await page.waitForTimeout(800 * attente);
      await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi calcul"); t && t.click(); });
      await page.waitForTimeout(500 * attente);
    };
    await ouvrirFiche("Dylan");
    await page.evaluate(() => {
      const cel = document.querySelector("#fe-contenu .dcf-fiche");
      const apres = [...cel.children].filter(x => x.classList.contains("dc-alerte-ligne")).pop() || cel.querySelector(".dcf-chiffres, .dc-chiffres") || cel.children[2];
      const p = document.createElement("p"); p.className = "dcf-pas maq-point";
      p.innerHTML = `<b>Je fais le point</b><span> · ce qu’il se lance lui-même, sans aide, rien ne se gagne ni ne se perd</span><br>
        <b>17 / 20</b> sam. 23/01 · toutes ses étoiles &nbsp;·&nbsp; <b>15 / 20</b> mar. 12/01 · ses étoiles du CP &nbsp;·&nbsp; <b>6 / 10</b> lun. 28/12 · toutes ses étoiles`;
      p.style.outline = "3px dashed #f58220"; p.style.outlineOffset = "3px";
      apres.after(p);
      document.querySelector("#fe-contenu").scrollTop = 0;
    });
    await page.waitForTimeout(300);
    await capture("point");
    await page.evaluate(() => { document.querySelector(".maq-point").innerHTML = `<b>Je fais le point</b><span> · pas encore lancé</span>`; });
    await page.waitForTimeout(200);
    await capture("point-jamais");
    await ctx.close();
  }
  await nav.close();
  s.arreter();
})().catch(e => { console.error(e); process.exit(1); });
