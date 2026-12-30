// Défi calcul, lot « le prof et le serveur » (29/11/2026) : la VRAIE page
// « Ma classe », au navigateur, sur une copie du VRAI serveur (PHP, SQLite),
// à l'ordinateur (1366 × 657) et au téléphone (390 × 844). La classe du lot
// K2 (24 élèves fabriqués par le moteur), plus :
//   Noé    J'apprends arrêté 4 fois sur une étoile, deux « Je tente » ratés
//          sur une autre ;
//   Lou    tout le CP gagné, cinq séances sans rien gagner, réglé « jusqu'au
//          CP » (G8 : plus dans « À aider ») ;
//   Ilona  une étoile perdue au retour ;
//   Camille, Inès : rien reçu (29 élèves, 27 parcours reçus).
// Ce que le lot change, à l'écran : « À reprendre » ne promet plus qu'on peut
// projeter, « Exemple d'erreur », « Repérée chez N élèves · 27 parcours
// reçus » ; « À aider » sans Lou, avec « J'apprends arrêté 4 fois » ; la
// fiche (« 2 essais ratés ou plus », « retour raté : deux calculs faux »,
// plus d'attente de 7 jours) ; la bulle d'une case. Aucune erreur de page,
// rien ne sort sur le côté.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-prof-serveur-ecrans.cjs
// Captures : SORTIE=<dossier> node tests/defi-calcul-lot-prof-serveur-ecrans.cjs
// Il faut php dans le PATH ; CHROMIUM_EXECUTABLE_PATH pour un Chrome à soi.
"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");
const RACINE = path.join(__dirname, "..");
const SORTIE = process.env.SORTIE || "";
if (SORTIE) fs.mkdirSync(SORTIE, {recursive: true});
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const C = CORE.carte();
const AUJ = "2026-11-27";
// La classe du lot K2 (24 élèves fabriqués par le moteur), reprise telle quelle.
const k2 = fs.readFileSync(path.join(RACINE, "tests/defi-calcul-lot-K2-ecrans.cjs"), "utf8");
const fabriquerClasse = new Function("P", "CORE", "C", "AUJ", k2.slice(k2.indexOf("function fabriquerClasse()"), k2.indexOf("// ----- une copie du serveur")) + "\nreturn fabriquerClasse;")(P, CORE, C, AUJ);
// Noé, Lou et Ilona, fabriqués par le moteur.
function elevesEnPlus() {
  const J = "2026-11-02";
  const de = cle => { const [module, n] = cle.split("-"); return {module, niveau: Number(n)}; };
  const o6 = j => ({aujourdhui: j, carte: C, seance: false, source: 7});
  const si = (p, r) => (r.refuse ? p : r.parcours);
  // (Lot V1 : 12 justes — un « Je tente » a 6 calculs, ou un par fait par cœur ; le moteur garde les premiers.)
  const six = () => Array.from({length: 12}, () => ({juste: true, ms: 1500}));
  const arreter = (p, c, j) => si(p, P.appliquerSerie(p, Object.assign(de(c), {genre: "apprends", tempsFini: true, reponses: Array.from({length: 25}, (_, i) => ({juste: i % 3 !== 0, outil: "aucun"}))}), o6(j)));
  const rater = (p, c, j) => si(p, P.appliquerTentative(p, Object.assign(de(c), {reponses: [{juste: false, ms: 1500}, {juste: false, ms: 1500}]}), o6(j)));
  const retour = (p, c, j, juste) => si(p, P.appliquerRetour(p, Object.assign(de(c), {juste, ms: 1500, type: "P"}), {aujourdhui: j, carte: C}));
  let noe = P.creerParcours();
  [0, 1, 2, 12].forEach(d => { noe = arreter(noe, "A2-1", P.ajouterJours(J, d)); });
  noe = rater(rater(noe, "A1-1", P.ajouterJours(J, 3)), "A1-1", P.ajouterJours(J, 4));
  let lou = P.creerParcours();
  let reste = P.carteEleve(P.creerParcours(), C, {aujourdhui: J}).etages[0].lignes.flatMap(x => x.etoiles.map(e => e.cle));
  for (let t = 0; t < 20 && reste.length; t += 1) reste = reste.filter(c => { const r = P.appliquerTentative(lou, Object.assign(de(c), {reponses: six()}), o6(J)); if (r.refuse) return true; lou = r.parcours; return false; });
  let jour = J;
  for (let k = 0; k < 5; k += 1) {
    jour = P.ajouterJours(jour, k === 0 ? 7 : 2);
    lou = P.ouvrirSeance(lou, C, {aujourdhui: jour, alea: .3});
    P.tirerCalculsDuJour(lou, C, {aujourdhui: jour}).forEach(x => { lou = P.appliquerRetour(lou, {module: x.module, niveau: x.niveau, juste: true, ms: 2000}, {aujourdhui: jour, carte: C}).parcours; });
    lou = P.terminerCalculsDuJour(lou, {aujourdhui: jour, carte: C}).parcours;
    lou = P.noterTemps(lou, 300);
    lou = P.fermerSeance(lou, C, {aujourdhui: jour, force: true}).parcours;
  }
  let ilona = si(P.creerParcours(), P.appliquerTentative(P.creerParcours(), Object.assign(de("A1-1"), {reponses: six()}), o6(J)));
  [7, 8].forEach(d => { const j = P.ajouterJours(J, d); ilona = retour(retour(ilona, "A1-1", j, false), "A1-1", j, false); });
  return {"Noé": noe, Lou: lou, Ilona: ilona};
}
const PLUS = elevesEnPlus();

async function demarrer(etats, sansRien, reglages) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-ps-"));
  fs.cpSync(path.join(RACINE, "_serveur/public"), dossier, {recursive: true});
  const base = path.join(dossier, "test.sqlite");
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${base}'], 'origines' => ['https://mathsgo.re'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG', 'records_depuis' => '2026-01-01T00:00:00.000000Z'];\n`);
  const port = await new Promise(r => { const t = require("node:net").createServer(); t.listen(0, "127.0.0.1", () => { const n = t.address().port; t.close(() => r(n)); }); });
  const php = cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], {stdio: "ignore"});
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i += 1) { try { await fetch(url + "/api/eleve.php", {method: "POST", body: "{}"}); break; } catch (_) { await new Promise(r => setTimeout(r, 200)); } }
  const api = async (corps, jeton) => (await (await fetch(url + "/api/prof.php", {method: "POST", headers: Object.assign({"Content-Type": "application/json"}, jeton ? {Authorization: `Bearer ${jeton}`} : {}), body: JSON.stringify(corps)})).json());
  await fetch(url + "/installer.php", {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({jeton: "JETON-DE-TEST-ASSEZ-LONG", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})});
  const connexion = async () => (await api({action: "connexion", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})).jeton;
  const jeton = await connexion();
  const classe = (await api({action: "classes.creer", libelle: "405", applis: ["defi-calcul"]}, jeton)).id;
  const prenoms = [...Object.keys(etats), ...sansRien];
  await api({action: "eleves.ajouter", classe_id: classe, nombre: prenoms.length}, jeton);
  const ids = ((await api({action: "tableau", classe_id: classe, appli: "defi-calcul"}, jeton)).eleves || []).map(e => e.id).sort((a, b) => a - b);
  for (let i = 0; i < prenoms.length; i += 1) await api({action: "eleves.nommer", eleve_id: ids[i], prenom: prenoms[i], initiale: ""}, jeton);
  for (const [prenom, r] of Object.entries(reglages)) {
    const x = await api({action: "eleves.reglages", eleve_id: ids[prenoms.indexOf(prenom)], avant: {}, reglages: {"defi-calcul": r}}, jeton);
    assert.ok(x.ok !== false, "réglage de " + prenom + " : " + JSON.stringify(x));
  }
  const sql = Object.keys(etats).map((p, i) => `INSERT INTO progressions (eleve_id, appli, donnees, maj_le, revision, donnees_avant) VALUES (${ids[i]}, 'defi-calcul', '${JSON.stringify(etats[p]).replace(/'/g, "''")}', '2026-11-27T15:00:00.000000Z', 1, NULL);`).join("\n");
  fs.writeFileSync(path.join(dossier, "seed.sql"), sql);
  cp.execFileSync("php", ["-r", `$p=new PDO('sqlite:${base}'); $p->exec(file_get_contents($argv[1]));`, path.join(dossier, "seed.sql")]);
  return {url, connexion, arreter: () => php.kill()};
}

function phpPresent() {
  try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; }
}

(async () => {
  if (!phpPresent()) { console.log("Lot « le prof et le serveur » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const etats = Object.assign(fabriquerClasse(), PLUS);
  const s = await demarrer(etats, ["Camille", "Inès"], {Lou: {etage: 1}});
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const mesures = {};
  for (const [format, vp] of [["ordinateur", {width: 1366, height: 657}], ["telephone", {width: 390, height: 844}]]) {
    const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
    await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
    const page = await ctx.newPage();
    const erreurs = [];
    page.on("pageerror", e => erreurs.push(String(e)));
    await page.goto(s.url + "/prof/index.php");
    await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 28, null, {timeout: 30000});
    await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
    await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && document.querySelectorAll("#tableau tbody tr").length >= 28 && !document.getElementById("dc-ouest").hidden, null, {timeout: 30000});
    await page.waitForTimeout(800);
    const boite = id => page.evaluate(i => { const e = document.getElementById(i); if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); return {x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height}; }, id);
    const m = mesures[format] = {};
    m.largeur = await page.evaluate(() => document.documentElement.scrollWidth);
    // (Lot « la classe, semaine par semaine », 15/12/2026 : « À aider » est devenue la liste de la classe.)
    m.aider = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#dc-semaines table.dcs tbody tr")].map(tr => [tr.querySelector(".dcs-nom").innerText.trim(), tr.querySelector(".dcs-v").innerText.trim()])));
    m.reprendre = await page.evaluate(() => document.getElementById("dc-reprendre").innerText);
    m.boites = {aider: await boite("dc-semaines"), reprendre: await boite("dc-reprendre"), objectif: await boite("objectif")};
    if (SORTIE) await page.screenshot({path: path.join(SORTIE, `${format}-page.png`), fullPage: true});
    // La fiche de Noé, onglet Défi calcul.
    const fiche = async prenom => {
      await page.evaluate(p => [...document.querySelectorAll("#tableau button.lien-eleve")].find(x => x.textContent === p).click(), prenom);
      await page.waitForTimeout(800);
      await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi calcul"); t && t.click(); });
      await page.waitForTimeout(500);
      const texte = await page.evaluate(() => document.getElementById("fe-contenu").innerText);
      await page.evaluate(() => { const b = [...document.querySelectorAll("#fe-contenu h3")].find(h => /Où ça bloque/.test(h.textContent)); b && b.scrollIntoView({block: "start"}); });
      await page.waitForTimeout(300);
      const dlg = await page.evaluate(() => { const d = document.querySelector("dialog[open]"); const b = d.getBoundingClientRect(); return {x: b.left, y: b.top, w: b.width, h: b.height}; });
      if (SORTIE) await page.screenshot({path: path.join(SORTIE, `${format}-fiche-${prenom}.png`)});
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      return {texte, dlg};
    };
    m.ficheNoe = await fiche("Noé");
    const perdue = "Ilona";
    m.prenomPerdue = perdue || null;
    if (perdue) m.fichePerdue = await fiche(perdue);
    // La bulle d'une case « à voir en classe » de Noé.
    // (Le premier bouton est « Toutes les ceintures » : n = 1, le CP.)
    for (const n of [1, 2, 3, 4, 5, 6]) {
      const trouve = await page.evaluate(n => {
        const b = [...document.querySelectorAll("#dc-ouest-paliers button")][n]; b && b.click();
        return true;
      }, n);
      await page.waitForTimeout(300);
      const ok = await page.evaluate(() => { const c = [...document.querySelectorAll("#dc-grille button.dc-g-case.classe")].find(x => x.getAttribute("aria-label").startsWith("Noé ·")); if (!c) return false; c.scrollIntoView({block: "center"}); return true; });
      if (ok) {
        await page.waitForTimeout(300);
        await page.evaluate(() => [...document.querySelectorAll("#dc-grille button.dc-g-case.classe")].find(x => x.getAttribute("aria-label").startsWith("Noé ·")).click());
        await page.waitForTimeout(300);
        m.bulle = await page.evaluate(() => document.getElementById("pop-eleves").innerText);
        if (SORTIE) await page.screenshot({path: path.join(SORTIE, `${format}-bulle-Noe.png`)});
        break;
      }
    }
    m.erreurs = erreurs;
    await ctx.close();
  }
  await nav.close();
  s.arreter();
  if (SORTIE) fs.writeFileSync(path.join(SORTIE, "mesures.json"), JSON.stringify(mesures, null, 2));
  for (const [format, m] of Object.entries(mesures)) {
    const vu = {ordinateur: 1366, telephone: 390}[format];
    assert.deepEqual(m.erreurs, [], `${format} : aucune erreur de page`);
    assert.equal(m.largeur, vu, `${format} : rien ne sort sur le côté`);
    // « Ce qui résiste » (lot du 15/12/2026 : la carte « À reprendre en classe » refaite — plus d'exemple
    // fabriqué ; le compte se dit une fois, en bas, sur les parcours reçus).
    assert.match(m.reprendre, /^Ce qui résiste\s+Les étoiles où la classe bute, depuis le début, avec un de ses vrais calculs ratés/, `${format} : le sous-titre, sans promesse de projection`);
    assert.doesNotMatch(m.reprendre, /projeter|réponse donnée|élèves sur|Exemple d’erreur|Repérée chez/, `${format} : plus de « on peut projeter », de « réponse donnée », de « N élèves sur 29 », d'exemple fabriqué`);
    assert.match(m.reprendre.replace(/\u00a0|\u202f/g, " "), /compté sur 27 parcours reçus \(29 élèves dans la classe\)/, `${format} : sur les parcours reçus`);
    assert.match(m.reprendre, /Télécharger le tableau \(sans aucun prénom\)/, `${format} : le tableau à télécharger`);
    // « À aider »
    assert.equal(m.aider["Noé"], "Bloque : Sommes jusqu’à 5\u00a0; Compléter\u00a0: de 73 à 80", `${format} : Noé bloque, les vrais noms des étoiles`);
    assert.doesNotMatch(m.aider["Lou"], /Bloque|regagner/, `${format} : Lou, qui a tout le CP, ne bloque pas (${m.aider["Lou"]})`);
    assert.match(m.aider["Ilona"], /^Rien depuis lun\. 09\/11$/, `${format} : Ilona, rien dans la période`);
    // La fiche et la bulle
    // (Lot « la fiche d'un élève », 15/12/2026 : « Où ça bloque », une carte par étoile.)
    assert.match(m.ficheNoe.texte, /Où ça bloque[\s\S]*Compléter\s: de 73 à 80[\s\S]*J’apprends arrêté 4\sfois, la dernière fois sam\. 14\/11\./, `${format} : fiche de Noé, J'apprends arrêté`);
    assert.match(m.ficheNoe.texte, /Sommes jusqu’à 5[\s\S]*« Je tente » raté 2\sfois, la dernière fois ven\. 06\/11\./, `${format} : fiche de Noé, « Je tente » raté`);
    assert.doesNotMatch(m.ficheNoe.texte, /seulement J’apprends|se rejoue|revient dans ses étoiles/);
    assert.match(m.fichePerdue.texte, /Gagnée lun\. 02\/11, puis partie au retour lun\. 09\/11\. Elle se regagne à « Je tente »\./, `${format} : fiche d'Ilona`);
    assert.match(m.bulle || "", /Noé : à voir en classe\s+J’apprends arrêté 4 fois : à voir en classe\s+ouvrir en classe/, `${format} : la bulle d'une case`);
  }
  console.log("Lot « le prof et le serveur » : recette des écrans réussie (ordinateur et téléphone).");
})().catch(e => { console.error(e); process.exit(1); });
