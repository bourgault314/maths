// Défi calcul, lot « Ce qui résiste » (vue prof, 15/12/2026, planche A-3) :
// la VRAIE page « Ma classe », au navigateur, sur une copie du VRAI serveur
// (PHP, SQLite), avec cinq élèves fabriqués par le VRAI moteur, à
// l'ordinateur (1366 × 657) et au téléphone (390 × 844). L'horloge de la page
// est arrêtée au lundi 25/01/2027.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-ce-qui-resiste-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit ; machine lente : LENT=8.
//
// Ce que la recette regarde, à chaque format (aucune erreur de page, rien ne
// sort sur le côté) :
//   la carte   « Ce qui résiste » : la 3e étoile, essayée par 3 élèves et
//              gagnée sans accroc par une seule, avec un vrai calcul raté de
//              la classe (sans dire de qui) et « ouvrir en classe » ; les
//              deux autres listes, vides, ne sont pas montrées ;
//   prénoms    aucun dans la carte ; « Essayée par 3 élèves » les ouvre,
//              rangés en deux groupes ;
//   le tableau « Télécharger » donne une ligne par étoile, des nombres, sans
//              aucun prénom (Chrome ; Safari : le bouton est là).
// (Les listes « aides » et « ne tiennent pas » demandent des J'apprends
// arrêtés et des retours ratés sur plusieurs semaines : elles sont vérifiées
// par tests/defi-calcul-lot-ce-qui-resiste.test.mjs.)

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
  // Dylan : E1 et E2 gagnées, « Je tente » de E3 raté deux jours de suite (4 calculs ratés gardés).
  let dylan = P.creerParcours();
  dylan = journee(dylan, il_y_a(12), 300, p => tente(p, E1, il_y_a(12), JUSTE));
  dylan = journee(dylan, il_y_a(10), 360, p => tente(p, E2, il_y_a(10), JUSTE));
  dylan = journee(dylan, il_y_a(4), 240, p => erreur(erreur(tente(p, E3, il_y_a(4), RATE), E3, il_y_a(4), 600), E3, il_y_a(4), 601));
  dylan = journee(dylan, il_y_a(3), 180, p => erreur(erreur(tente(p, E3, il_y_a(3), RATE), E3, il_y_a(3), 610), E3, il_y_a(3), 611));
  // Maya : « Je tente » de E3 raté une fois (un calcul raté, le plus récent de la classe), puis gagnée.
  let maya = P.creerParcours();
  maya = journee(maya, il_y_a(9), 300, p => tente(p, E1, il_y_a(9), JUSTE));
  maya = journee(maya, il_y_a(8), 300, p => tente(p, E2, il_y_a(8), JUSTE));
  maya = journee(maya, il_y_a(2), 240, p => erreur(tente(p, E3, il_y_a(2), RATE), E3, il_y_a(2), 620));
  maya = journee(maya, il_y_a(1), 300, p => tente(p, E3, il_y_a(1), JUSTE));
  // Léa : les trois étoiles du premier coup.
  let lea = P.creerParcours();
  [[17, E1], [9, E2], [2, E3]].forEach(([n, e]) => { lea = journee(lea, il_y_a(n), 420, p => tente(p, e, il_y_a(n), JUSTE)); });
  // Théo : une étoile ; Zoé : rien.
  const theo = journee(P.creerParcours(), il_y_a(20), 300, p => tente(p, E1, il_y_a(20), JUSTE));
  return {Dylan: dylan, "Léa": lea, Maya: maya, "Théo": theo, "Zoé": null};
}

async function demarrer(etats) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-classe-"));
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
  if (!phpPresent()) { console.log("Lot « Ce qui résiste » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const etats = fabriquerClasse();
  const nom = e => CORE.nomCompetence(e.module, e.niveau);
  const s = await demarrer(etats);
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const attente = LENT ? 4 : 1;
  for (const [format, vp] of [["ordinateur", {width: 1366, height: 657}], ["telephone", {width: 390, height: 844}]]) {
    const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2, acceptDownloads: true});
    await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date(`${AUJ}T04:00:00Z`));
    if (LENT && !WEBKIT) { const cdp = await ctx.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", {rate: LENT}); }
    const erreurs = [];
    page.on("pageerror", e => erreurs.push(String(e)));
    await page.goto(s.url + "/prof/index.php");
    await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 5, null, {timeout: 60000});
    await page.evaluate(() => document.querySelector('[data-appli="defi-calcul"]').click());
    await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && document.querySelectorAll("#tableau tbody tr").length >= 5, null, {timeout: 60000});
    await page.waitForTimeout(800 * attente);
    const sansDebord = async quoi => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, `${format}, ${quoi} : rien ne sort sur le côté`);
    const propre = t => t.replace(/ | /g, " ");

    // 1. La carte.
    const c = await page.evaluate(() => {
      const bloc = document.getElementById("dc-reprendre");
      return {cache: bloc.hidden, titre: bloc.querySelector("strong").textContent, texte: bloc.innerText,
        listes: [...bloc.querySelectorAll(".dc-sous-titre")].map(p => p.textContent),
        etoiles: [...bloc.querySelectorAll(".dc-cartes-erreurs > li")].map(li => ({nom: li.querySelector(".dc-tete-erreur b").textContent, sous: li.querySelector(".dc-tete-erreur small").textContent,
          bouton: li.querySelector(".bouton-nombre").textContent, rate: (li.querySelector(".dcr-rate li") || {innerText: ""}).innerText.replace(/\s+/g, " ").trim(),
          lien: li.querySelector(":scope > a").getAttribute("href")})),
        boutons: [...bloc.querySelectorAll(".dcr-pied button")].map(b => b.textContent)};
    });
    assert.equal(c.cache, false, `${format} : la carte est montrée`);
    assert.equal(c.titre, "Ce qui résiste");
    assert.deepEqual(c.listes.map(propre), ["Les étoiles difficiles à gagner · peu la gagnent sans rater « Je tente » ni arrêter J’apprends"], `${format} : une seule liste a quelque chose à dire`);
    assert.equal(c.etoiles.length, 1, `${format} : une étoile (${JSON.stringify(c.etoiles)})`);
    const e = c.etoiles[0];
    assert.equal(e.nom, nom(E3).charAt(0).toUpperCase() + nom(E3).slice(1));
    assert.match(propre(e.sous), /^CP · .+ · gagnée sans accroc : 1 sur 3$/, `${format} : ${e.sous}`);
    assert.equal(propre(e.bouton), "Essayée par 3 élèves");
    assert.match(propre(e.rate), /· a répondu \S+ · bonne réponse \S+ « Je tente » 5 calculs ratés gardés sur cette étoile$/, `${format} : un vrai calcul raté (${e.rate})`);
    assert.match(e.lien, /defi_calcul_modules\.html\?prof=1/, `${format} : ouvrir en classe`);
    assert.deepEqual(c.boutons, ["Télécharger le tableau (sans aucun prénom)"], `${format} : rien de caché, un seul bouton`);
    for (const prenom of ["Dylan", "Léa", "Maya", "Théo", "Zoé"]) assert.ok(!c.texte.includes(prenom), `${format} : pas de ${prenom} dans la carte`);
    assert.match(propre(c.texte), /compté sur 4 parcours reçus \(5 élèves dans la classe\)/, `${format} : sur les parcours reçus`);
    assert.doesNotMatch(c.texte, /À reprendre en classe|Exemple d’erreur|Les erreurs les plus fréquentes/);
    await sansDebord("la carte");
    if (SORTIE) await page.locator("#dc-reprendre").screenshot({path: path.join(SORTIE, `resiste-${format}-carte.png`)});

    // 2. Le nombre ouvre les prénoms, en deux groupes.
    await page.locator("#dc-reprendre .bouton-nombre").first().click();
    await page.waitForTimeout(300 * attente);
    const pop = propre(await page.evaluate(() => { const p = document.querySelector(".pop-eleves:not([hidden]), #pop-eleves:not([hidden])"); return p ? p.innerText.replace(/\s+/g, " ") : ""; }));
    assert.match(pop, /Avec un accroc, ou pas encore gagnée \(2\) : Dylan,? Maya/, `${format} : ${pop}`);
    assert.match(pop, /Gagnée sans accroc \(1\) : Léa/, `${format} : ${pop}`);
    assert.match(pop, /Copier la liste/);
    await sansDebord("les prénoms");
    if (SORTIE) await page.screenshot({path: path.join(SORTIE, `resiste-${format}-prenoms.png`)});
    await page.keyboard.press("Escape");
    await page.mouse.click(5, 5);
    await page.waitForTimeout(200 * attente);

    // 3. Le tableau à télécharger.
    assert.equal(await page.locator("#dc-resiste-telecharger").count(), 1);
    if (!WEBKIT) {
      const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#dc-resiste-telecharger")]);
      assert.equal(dl.suggestedFilename(), `defi-calcul-ce-qui-resiste-${AUJ}.csv`);
      const fichier = path.join(os.tmpdir(), `resiste-${process.pid}-${format}.csv`);
      await dl.saveAs(fichier);
      const texte = fs.readFileSync(fichier, "utf8");
      fs.unlinkSync(fichier);
      const lignes = texte.replace(/^﻿/, "").trim().split("\r\n");
      // Une ligne par étoile des ceintures de la classe (ici jusqu'à la
      // seconde : les ceintures au-dessus ne sont pas dans le tableau).
      const duPlan = P.carteEleve(P.creerParcours(), C, {aujourdhui: AUJ, palier: 10}).etages.reduce((s, e) => s + e.total, 0);
      assert.ok(duPlan > 280 && duPlan <= CORE.ORDRE.length, `${format} : ${duPlan} étoiles au plan`);
      assert.equal(lignes.length, duPlan + 1, `${format} : une ligne par étoile`);
      assert.match(lignes[0], /^Classe;Ligne;Étoile;Code;Essayée par;Gagnée par;Gagnée sans accroc;/);
      const de = x => lignes.find(l => l.split(";")[3] === x.cle).split(";").slice(4).join(";");
      assert.equal(de(E1), "4;4;4;0;0;0;0;0", `${format} : E1`);
      assert.equal(de(E2), "3;3;3;0;0;0;0;0", `${format} : E2`);
      assert.equal(de(E3), "3;2;1;2;0;0;0;5", `${format} : E3`);
      for (const prenom of ["Dylan", "Léa", "Maya", "Théo", "Zoé"]) assert.ok(!texte.includes(prenom), `${format} : pas de ${prenom} dans le tableau`);
    }
    assert.deepEqual(erreurs, [], `${format} : aucune erreur de page`);
    await ctx.close();
    console.log(`${format} : « Ce qui résiste » est conforme.`);
  }
  await nav.close();
  s.arreter();
  console.log(`Lot « Ce qui résiste » : recette des écrans réussie${WEBKIT ? " (Safari)" : ""}${LENT ? ` (processeur ralenti ${LENT} fois)` : ""}.`);
})().catch(e => { console.error(e); process.exit(1); });
