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
    await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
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
    const fermerFiche = async () => { await page.keyboard.press("Escape"); await page.waitForTimeout(300 * attente); };
    const periode = async mots => {
      await page.evaluate(m => [...document.querySelectorAll("#fe-contenu .dcf-per button")].find(b => b.textContent === m).click(), mots);
      await page.waitForTimeout(300 * attente);
      assert.equal(await page.evaluate(() => document.querySelector('#fe-contenu .dcf-per button[aria-pressed="true"]').textContent), mots, `${format} : « ${mots} » est choisi`);
    };

    // 1. Dylan, les 4 dernières semaines.
    await ouvrirFiche("Dylan");
    assert.equal(await page.evaluate(() => document.querySelector('#fe-contenu .dcf-per button[aria-pressed="true"]').textContent), "4 semaines", `${format} : 4 semaines d'abord`);
    assert.equal(await phrase(), `Sur les 4 dernières semaines : 3 jours de travail sur 2 semaines, 13 min en tout, 1 étoile gagnée. Bloque sur 1 étoile : commencer par « ${nom(E3)} » (CP).`, `${format} : la phrase de Dylan`);
    let fiche = await texte();
    assert.match(fiche, /Ceinture\s+blanche[\s\S]*Étoiles\s+2 \/ \d+\s+\+1 sur les 4 dernières semaines[\s\S]*Bloque sur\s+1 étoile[\s\S]*Dernière fois\s+ven\. 22\/01/, `${format} : les quatre chiffres`);
    assert.match(fiche, /Où ça bloque[\s\S]*Une étoile bloque quand « Je tente » est raté 2 fois, ou J’apprends arrêté 3 fois, ou l’étoile partie 2 fois\./, `${format} : la règle est écrite`);
    assert.match(fiche, /ouvrir en classe ↗[\s\S]*« Je tente » raté 2 fois, la dernière fois ven\. 22\/01\.[\s\S]*a répondu[\s\S]*bonne réponse[\s\S]*Ce que l’étoile fait retenir : «[\s\S]*À faire : /, `${format} : la carte de l'étoile qui bloque`);
    assert.match(fiche, /Où ça bloque[\s\S]*Son année[\s\S]*Ses semaines[\s\S]*Ses étoiles/, `${format} : l'ordre des parties`);
    const carte = await page.evaluate(() => ({erreurs: document.querySelectorAll("#fe-contenu .dcf-carte .dc-rates li").length, lien: (document.querySelector("#fe-contenu .dcf-carte a") || {}).href || ""}));
    assert.equal(carte.erreurs, 3, `${format} : ses 3 dernières vraies erreurs sur l'étoile`);
    assert.match(carte.lien, /calcul_mental|defi/i, `${format} : « ouvrir en classe » mène à l'étoile`);
    await sansDebord("la fiche de Dylan");
    await capture("dylan-haut");

    // 2. Son année : une colonne par semaine, de sa première semaine à celle-ci.
    const annee = await page.evaluate(() => [...document.querySelectorAll("#fe-contenu .dcf-annee li")].map(li => li.innerText.replace(/\s+/g, " ").trim()));
    assert.equal(annee.length, 9, `${format} : 9 semaines, du 30/11 au 25/01 (${annee.join(" | ")})`);
    assert.match(annee[0], /\+1.*30\/11.*1 j/, `${format} : sa première semaine`);
    assert.match(annee[annee.length - 1], /25\/01/, `${format} : cette semaine, vide`);

    // 3. Ses semaines : la dernière semaine travaillée est ouverte, ses journées et ses erreurs dedans.
    const semaines = await page.evaluate(() => [...document.querySelectorAll("#fe-contenu details.dcf-sem")].map(d => ({ouverte: d.open, mots: d.querySelector("summary").innerText.replace(/\s+/g, " ")})));
    assert.ok(semaines.filter(x => x.ouverte).length === 1 && /du 18\/01 au 24\/01/.test(semaines.find(x => x.ouverte).mots), `${format} : la semaine du 18/01 est ouverte (${JSON.stringify(semaines)})`);
    assert.match(semaines.find(x => x.ouverte).mots, /7 min/, `${format} : son temps de la semaine`);
    assert.match(fiche, /ven\. 22\/01[\s·]+3 min[\s\S]*« Je tente » raté[\s\S]*jeu\. 21\/01[\s·]+4 min/, `${format} : ses journées, le temps de chacune`);
    for (let tour = 0; tour < 3; tour += 1) { await page.evaluate(() => document.querySelectorAll("#fe-contenu details").forEach(d => { d.open = true; })); await page.waitForTimeout(250 * attente); }
    fiche = await texte();
    assert.match(fiche, /Ses 2 erreurs ce jour-là[\s\S]*a répondu[\s\S]*ven\. 15\/01[\s·]+6 min[\s\S]*gagnée à « Je tente »/, `${format} : les semaines de la période, ouvertes`);
    assert.doesNotMatch(fiche.split("Ses semaines")[1].split("Ses étoiles ·")[0], /30\/11/, `${format} : « Ses semaines » s'arrête à la période`);
    assert.match(fiche, /Ses étoiles[\s\S]*Le CP[\s\S]*2 gagnées sur \d+/, `${format} : ses étoiles par ceinture`);
    for (const e of [E1, E2, E3]) assert.ok(fiche.split("Ses étoiles").pop().includes(nom(e)), `${format} : « ${nom(e)} » est nommée dans Ses étoiles`);
    await sansDebord("la fiche de Dylan, tout ouvert");
    await capture("dylan-entiere", {fullPage: true});

    // 4. La période : la phrase suit, et le réglage reste d'une fiche à l'autre.
    await periode("Cette semaine");
    assert.match(await phrase(), /^Cette semaine : aucun jour de travail \(dernière fois ven\. 22\/01\)\. Bloque sur 1 étoile/, `${format} : cette semaine`);
    await periode("Toute l’année");
    assert.match(await phrase(), /^Depuis le début : 4 jours de travail sur 3 semaines, 18 min en tout, 2 étoiles gagnées\. Bloque sur 1 étoile/, `${format} : toute l'année`);
    for (let tour = 0; tour < 3; tour += 1) { await page.evaluate(() => document.querySelectorAll("#fe-contenu details.dcf-sem").forEach(d => { d.open = true; })); await page.waitForTimeout(250 * attente); }
    assert.match((await texte()).split("Ses semaines")[1].split("Ses étoiles ·")[0], /du 30\/11 au 06\/12[\s\S]*lun\. 30\/11[\s·]+5 min[\s\S]*gagnée à « Je tente »/, `${format} : toute l'année, sa première semaine`);
    await sansDebord("toute l'année");
    await periode("Depuis le…");
    await page.locator('#fe-contenu .dcf-per input[type="date"]').fill("2027-01-18");
    await page.evaluate(() => document.querySelector('#fe-contenu .dcf-per input[type="date"]').dispatchEvent(new Event("change", {bubbles: true})));
    await page.waitForTimeout(300 * attente);
    assert.match(await phrase(), /^Depuis le lun\. 18\/01 : 2 jours de travail, 7 min en tout, aucune étoile gagnée\. Bloque sur 1 étoile/, `${format} : depuis une date`);
    await sansDebord("la date de la période");
    await capture("dylan-depuis");
    await fermerFiche();
    await ouvrirFiche("Léa");
    assert.match(await phrase(), /^Depuis le lun\. 18\/01 : 1 jour de travail, 7 min en tout, 1 étoile gagnée\. Rien ne bloque\.$/, `${format} : Léa, la même période`);
    await periode("4 semaines");
    assert.match(await phrase(), /^Sur les 4 dernières semaines : 3 jours de travail sur 3 semaines, 21 min en tout, 3 étoiles gagnées\. Rien ne bloque\.$/, `${format} : Léa, 4 semaines`);
    assert.doesNotMatch(await texte(), /Où ça bloque/, `${format} : Léa, pas de « Où ça bloque »`);
    await sansDebord("la fiche de Léa");
    await capture("lea");
    await fermerFiche();

    // 5. Théo : rien dans la période ; Zoé : rien reçu.
    await ouvrirFiche("Théo");
    assert.match(await phrase(), /^Sur les 4 dernières semaines : aucun jour de travail \(dernière fois lun\. 07\/12\)\. Rien ne bloque\.$/, `${format} : Théo`);
    await sansDebord("la fiche de Théo");
    await fermerFiche();
    await ouvrirFiche("Zoé");
    assert.match(await texte(), /Rien reçu pour l’instant/, `${format} : Zoé`);
    assert.equal(await page.evaluate(() => document.querySelector("#fe-contenu .dcf-per")), null, `${format} : Zoé, pas de période`);
    await fermerFiche();

    // 6. La feuille imprimée de Dylan est toujours là.
    await ouvrirFiche("Dylan");
    await page.evaluate(() => document.getElementById("dc-imprimer").click());
    await page.waitForTimeout(300 * attente);
    assert.match(await page.evaluate(() => document.getElementById("fd-corps").innerText), /Ses étoiles[\s\S]*Ses derniers calculs ratés[\s\S]*a répondu/, `${format} : la feuille`);
    assert.deepEqual(erreurs, [], `${format} : aucune erreur de page`);
    await ctx.close();
    console.log(`${format} : la fiche d'un élève est conforme.`);
  }
  await nav.close();
  s.arreter();
  console.log(`Lot « la fiche d'un élève » : recette des écrans réussie${WEBKIT ? " (Safari)" : ""}${LENT ? ` (processeur ralenti ${LENT} fois)` : ""}.`);
})().catch(e => { console.error(e); process.exit(1); });
