// Défi calcul, lot « le carnet de l'année » (17/12/2026, version 30) : la
// VRAIE page « Ma classe », au navigateur, sur une copie du VRAI serveur (PHP,
// SQLite), à l'ordinateur (1366 × 657) et au téléphone (390 × 844). L'horloge
// de la page est arrêtée au lundi 25/01/2027.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-carnet-de-l-annee-ecrans.cjs
// Captures : SORTIE=<dossier> node tests/defi-calcul-lot-carnet-de-l-annee-ecrans.cjs
// Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-carnet-de-l-annee-ecrans.cjs
// Machine lente : LENT=8 (Chrome seulement) ralentit le processeur huit fois.
// Il faut php dans le PATH ; CHROMIUM_EXECUTABLE_PATH pour un Chrome à soi.
//
// Deux élèves ont la MÊME année, fabriquée par le VRAI moteur : quatre jours
// par semaine (lundi, mardi, jeudi, vendredi), une séance de 10 minutes par
// jour, du lundi 07/09/2026 au vendredi 22/01/2027 — 80 jours de travail,
// 80 séances. Les séances n'en gardent que 60.
//   Inès   son parcours tel que le moteur l'écrit : le carnet garde les 80
//          jours ; « Toute l'année » dit 80 jours, 13 h 20, depuis septembre ;
//   Jade   le même parcours SANS carnet (ce qu'une page d'avant le lot aurait
//          envoyé) : le moteur le refait avec ce qu'il a, 60 jours, et rien
//          ne casse ;
// aucune erreur de page, rien ne sort sur le côté.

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

// Une journée : une vraie séance du moteur, 10 minutes de travail.
function journee(p, J) {
  p = P.ouvrirSeance(p, C, {aujourdhui: J, alea: .5});
  p = P.noterTemps(p, 600);
  if (P.seanceOuverte(p, J)) p = P.fermerSeance(p, C, {aujourdhui: J, force: true}).parcours;
  return p;
}
function fabriquerClasse() {
  let ines = P.creerParcours();
  const jours = [];
  for (let semaine = 0; semaine < 20; semaine += 1) [0, 1, 3, 4].forEach(k => jours.push(P.ajouterJours("2026-09-07", 7 * semaine + k)));
  jours.forEach(J => { ines = journee(ines, J); });
  assert.equal(jours.length, 80);
  assert.equal(jours[79], "2027-01-22");
  assert.equal(ines.seances.length, 60, "les séances n'en gardent que 60");
  assert.equal(ines.carnet.length, 80 * 4, "le carnet garde les 80 jours");
  const jade = JSON.parse(JSON.stringify(ines));
  delete jade.carnet;
  return {"Inès": ines, Jade: jade};
}

async function demarrer(etats) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-carnet-"));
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
  if (!phpPresent()) { console.log("Lot « le carnet de l'année » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const s = await demarrer(fabriquerClasse());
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
    await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 2, null, {timeout: 60000});
    await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
    await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && document.querySelectorAll("#tableau tbody tr").length >= 2, null, {timeout: 60000});
    await page.waitForTimeout(800 * attente);
    const texte = () => page.evaluate(() => document.getElementById("fe-contenu").innerText.replace(/[\u00a0\u202f]/g, " "));
    const phrase = () => page.evaluate(() => document.querySelector("#fe-contenu .dcf-bref").innerText.replace(/[\u00a0\u202f]/g, " "));
    const sansDebord = async quoi => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, `${format}, ${quoi} : rien ne sort sur le côté`);
    const capture = async (n, options = {}) => { if (SORTIE) await page.screenshot(Object.assign({path: path.join(SORTIE, `carnet-${format}-${n}.png`)}, options)); };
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
    };
    const annee = () => page.evaluate(() => [...document.querySelectorAll("#fe-contenu .dcf-annee li")].map(li => li.innerText.replace(/\s+/g, " ").trim()));

    // 1. Inès, toute l'année : les 80 jours, depuis septembre.
    await ouvrirFiche("Inès");
    await periode("Toute l’année");
    assert.equal(await phrase(), "Depuis le début : 80 jours de travail sur 20 semaines, 13 h 20 en tout, aucune étoile gagnée. Rien ne bloque.", `${format} : Inès, toute l'année`);
    const colonnes = await annee();
    assert.equal(colonnes.length, 21, `${format} : Son année, 21 semaines, du 07/09 au 25/01 (${colonnes.join(" | ")})`);
    assert.match(colonnes[0], /07\/09.*4 j/, `${format} : sa première semaine, celle du 07/09 : 4 jours`);
    for (let tour = 0; tour < 3; tour += 1) { await page.evaluate(() => document.querySelectorAll("#fe-contenu details.dcf-sem").forEach(d => { d.open = true; })); await page.waitForTimeout(250 * attente); }
    const semaines = (await texte()).split("Ses semaines")[1].split("Ses étoiles ·")[0];
    assert.match(semaines, /du 07\/09 au 13\/09[\s\S]*lun\. 07\/09[\s·]+10 min/, `${format} : sa première journée, avec ses minutes`);
    await sansDebord("Inès, toute l'année");
    await capture("ines-annee", {fullPage: true});
    // Sur 4 semaines (dont celle qui commence aujourd’hui, vide) : 12 jours.
    await periode("4 semaines");
    assert.match(await phrase(), /^Sur les 4 dernières semaines : 12 jours de travail sur 3 semaines, 2 h 00 en tout/, `${format} : Inès, 4 semaines`);
    await fermerFiche();

    // 2. Jade, le même parcours sans carnet : les 60 séances, rien ne casse.
    await ouvrirFiche("Jade");
    await periode("Toute l’année");
    assert.equal(await phrase(), "Depuis le début : 60 jours de travail sur 15 semaines, 10 h 00 en tout, aucune étoile gagnée. Rien ne bloque.", `${format} : Jade, sans carnet`);
    await sansDebord("Jade");
    await fermerFiche();

    // 3. La classe, semaine par semaine, sur toute l'année : Inès depuis le 07/09.
    const classe = await page.evaluate(() => (document.getElementById("dc-semaines") || {}).innerText || "");
    assert.match(classe.replace(/[\u00a0\u202f]/g, " "), /Inès/, `${format} : la classe nomme Inès`);
    await sansDebord("la classe");
    await capture("classe");
    assert.deepEqual(erreurs, [], `${format} : aucune erreur de page`);
    await ctx.close();
    console.log(`${format} : le carnet de l'année est conforme.`);
  }
  await nav.close();
  s.arreter();
  console.log(`Lot « le carnet de l'année » : recette des écrans réussie${WEBKIT ? " (Safari)" : ""}${LENT ? ` (processeur ralenti ${LENT} fois)` : ""}.`);
})().catch(e => { console.error(e); process.exit(1); });
