// Défi calcul, évaluation personnalisée, lot 1 « l'aperçu du professeur »
// (17/12/2026) : la VRAIE page « Ma classe », au navigateur, sur une copie du
// VRAI serveur (PHP, SQLite), avec une classe inventée — six élèves fabriqués
// par le VRAI moteur (246, 166, 105, 60, 21 étoiles, et une élève sans rien) —
// à l'ordinateur (1366 × 657) et au téléphone (390 × 844).
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-evaluation-apercu-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit ; machine lente : LENT=8.
//
// Ce que la recette regarde, à chaque format (aucune erreur de page, rien ne
// sort sur le côté, AUCUNE écriture vers le serveur) :
//   fermée    la carte est là, fermée, sans un prénom dedans ;
//   ouverte   une ligne par élève ; chaque nombre de la page (étoiles
//             gagnées, part du niveau, liste) est celui que la règle donne,
//             recalculé ici à part ; les trois nombres du haut ;
//   sortes    « Tout le niveau, c'est tout », « Seulement ses étoiles » (le
//             niveau s'éteint, l'élève sans étoile n'a rien) ;
//   autrement un élève réglé plus bas que la classe, puis remis ;
//   la liste  « Voir la liste » : les étoiles par ceinture, par leur nom ;
//   nombres   20 calculs, liste de 60 ;
//   refermée  plus un prénom ; un autre onglet : la carte est cachée.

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
const EVAL = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_evaluation.js"));
const C = CORE.carte();
const ETOILES = EVAL.etoilesDeLaCarte(C);
const HAUT = EVAL.etageMax(ETOILES);
const SORTIE = process.env.SORTIE || "";
const WEBKIT = process.env.NAVIGATEUR === "webkit";
const LENT = Number(process.env.LENT) || 0;
const AUJ = "2027-01-25";
const NOMS = {1: "CP", 2: "CE1", 3: "CE2", 4: "CM1", 5: "CM2", 6: "6e", 7: "5e", 8: "4e", 9: "3e", 10: "2de", 11: "1re spé"};

// Un élève qui a gagné `n` étoiles, ceinture après ceinture, dans l'ordre où
// la carte les ouvre, six par jour, par de vrais « Je tente » sans faute.
function eleveAvec(n) {
  let parcours = P.creerParcours();
  const gagnees = [];
  let jour = P.ajouterJours(AUJ, -Math.ceil(n / 6) - 1);
  let duJour = 0;
  for (let etage = 1; etage <= HAUT && gagnees.length < n; etage += 1) {
    let bouge = true;
    while (bouge && gagnees.length < n) {
      bouge = false;
      for (const x of ETOILES) {
        if (x.etage !== etage || gagnees.length >= n || gagnees.includes(x.cle)) continue;
        const suite = P.appliquerTentative(parcours, {module: x.module, niveau: x.niveau, reponses: Array(12).fill({juste: true, ms: 2200})}, {aujourdhui: jour, carte: C, palier: HAUT});
        if (suite && suite.reussi) {
          parcours = suite.parcours; gagnees.push(x.cle); bouge = true;
          duJour += 1;
          if (duJour >= 6) { duJour = 0; jour = P.ajouterJours(jour, 1); }
        }
      }
    }
  }
  assert.equal(gagnees.length, n, `${n} étoiles gagnées`);
  return {parcours, gagnees: new Set(gagnees)};
}
const CLASSE = {"Inès": eleveAvec(246), "Paul": eleveAvec(187), "Léa": eleveAvec(105), "Noah": eleveAvec(60), "Kévin": eleveAvec(21), "Zoé": {parcours: null, gagnees: new Set()}};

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
  if (!phpPresent()) { console.log("Lot « évaluation personnalisée, l'aperçu » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const etats = Object.fromEntries(Object.entries(CLASSE).map(([prenom, e]) => [prenom, e.parcours]));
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
    // Tout ce qui part vers le serveur, avec son action.
    const envois = [];
    page.on("request", r => { if (r.method() !== "GET") { let action = ""; try { action = JSON.parse(r.postData() || "{}").action || ""; } catch (_) { action = "?"; } envois.push(`${r.method()} ${new URL(r.url()).pathname} ${action}`); } });
    await page.goto(s.url + "/prof/index.php");
    await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 6, null, {timeout: 60000});
    await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
    await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && document.querySelectorAll("#tableau tbody tr").length >= 6, null, {timeout: 60000});
    await page.waitForFunction(() => !document.getElementById("dc-eval").hidden, null, {timeout: 60000});
    await page.waitForTimeout(800 * attente);
    const sansDebord = async quoi => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, `${format}, ${quoi} : rien ne sort sur le côté`);
    const capture = async n => {
      if (!SORTIE) return;
      // (La barre du haut reste collée : la carte se range dessous.)
      await page.evaluate(() => { document.getElementById("dc-eval").scrollIntoView({block: "start"}); window.scrollBy(0, -90); });
      await page.waitForTimeout(200);
      await page.screenshot({path: path.join(SORTIE, `evaluation-${format}-${n}.png`), fullPage: false});
      // La carte entière : la fenêtre agrandie à sa hauteur, le temps de la photo.
      const haut = await page.evaluate(() => Math.ceil(document.getElementById("dc-eval").getBoundingClientRect().height));
      await page.setViewportSize({width: vp.width, height: Math.max(vp.height, haut + 130)});
      await page.evaluate(() => { document.getElementById("dc-eval").scrollIntoView({block: "start"}); window.scrollBy(0, -90); });
      await page.waitForTimeout(200);
      const boite = await page.evaluate(() => { const r = document.getElementById("dc-eval").getBoundingClientRect(); return {x: Math.max(0, r.x - 8), y: Math.max(0, r.y - 8), width: r.width + 16, height: r.height + 16}; });
      await page.screenshot({path: path.join(SORTIE, `evaluation-${format}-${n}-carte.png`), clip: boite});
      await page.setViewportSize(vp);
    };
    const lire = () => page.evaluate(() => {
      const net = t => (t || "").replace(/\u00a0|\u202f/g, " ").replace(/\s+/g, " ").trim();
      const carte = document.getElementById("dc-eval");
      return {
        cache: carte.hidden,
        ouverte: carte.open,
        corps: net(document.getElementById("dc-eval-corps").textContent),
        sorte: (carte.querySelector('.dc-paliers-choix button[data-sorte][aria-pressed="true"]') || {dataset: {}}).dataset.sorte || "",
        liste: (carte.querySelector('.dc-paliers-choix button[data-liste][aria-pressed="true"]') || {dataset: {}}).dataset.liste || "",
        graine: Number(document.getElementById("dc-eval-corps").dataset.graine) || 0,
        de: carte.querySelector("#dce-de") ? {v: carte.querySelector("#dce-de").value, eteint: carte.querySelector("#dce-de").disabled} : null,
        a: carte.querySelector("#dce-a") ? {v: carte.querySelector("#dce-a").value, eteint: carte.querySelector("#dce-a").disabled} : null,
        niveau: net((carte.querySelector(".dce-ligne .sous") || {}).textContent),
        parts: [...carte.querySelectorAll(".dce-parts > div")].map(d => ({part: d.dataset.part, n: Number(d.dataset.n), mots: net(d.textContent)})),
        eleves: [...carte.querySelectorAll(".dce-eleve")].map(li => ({
          id: Number(li.dataset.eleve), part: li.dataset.part,
          nom: net(li.querySelector(".nom").textContent),
          gagnees: net(li.querySelector(".c-gagnees").textContent),
          niveau: net(li.querySelector(".c-niveau").childNodes[0] ? li.querySelector(".c-niveau").childNodes[0].textContent : ""),
          propre: li.querySelector(".c-niveau select") ? li.querySelector(".c-niveau select").value : null,
          mots: net(li.querySelector(".dce-mots").textContent),
          largeurs: [...li.querySelectorAll(".dce-barre i")].map(i => i.style.width),
          liste: li.querySelector(".dce-liste") ? {texte: net(li.querySelector(".dce-liste").textContent),
            gagnees: li.querySelectorAll(".dce-liste .gagnee").length, pas: li.querySelectorAll(".dce-liste .pas").length,
            ceintures: [...li.querySelectorAll(".dce-liste p b")].map(b => net(b.textContent))} : null
        })),
        autrement: net((carte.querySelector(".dce-autrement") || {}).textContent)
      };
    });
    const choisir = async (id, valeur) => { await page.selectOption(`#${id}`, String(valeur)); await page.waitForTimeout(250 * attente); };
    const sorte = async nom => { await page.click(`#dc-eval .dc-paliers-choix button[data-sorte="${nom}"]`); await page.waitForTimeout(250 * attente); };
    // Ce que la règle donne, recalculé ici (les mêmes graines que la page : le tirage du moment, que la carte
    // donne, et le numéro de l'élève ; avec « Même liste pour toute la classe », le tirage seul).
    let graine = 0;
    let commune = false;
    const attendu = (e, reglage) => EVAL.apercuEleve(ETOILES, CLASSE[e.nom].gagnees, reglage, commune ? graine : EVAL.graineEleve(graine, e.id));
    const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
    const comparer = (c, reglageDe, quoi) => {
      assert.deepEqual(c.eleves.map(e => e.nom), ["Inès", "Kévin", "Léa", "Noah", "Paul", "Zoé"].filter(n => c.eleves.some(e => e.nom === n)), `${format}, ${quoi} : les six élèves`);
      assert.equal(c.eleves.length, 6, `${format}, ${quoi} : une ligne par élève`);
      const parts = {tout: 0, moitie: 0, moins: 0};
      c.eleves.forEach(e => {
        const r = reglageDe(e);
        const a = attendu(e, r);
        assert.equal(String(parseInt(e.gagnees, 10)), String(CLASSE[e.nom].gagnees.size), `${format}, ${quoi}, ${e.nom} : ses étoiles gagnées`);
        if (r.sorte !== "etoiles") assert.equal(e.niveau, `${a.niveau.gagnees} sur ${a.niveau.total}`, `${format}, ${quoi}, ${e.nom} : sa part du niveau`);
        const auDela = a.sac.gagnees - a.niveau.gagnees;
        assert.equal(/au-delà/.test(e.gagnees), r.sorte === "niveauPlus" && auDela > 0, `${format}, ${quoi}, ${e.nom} : « au-delà du niveau »`);
        if (r.sorte === "niveauPlus" && auDela > 0) assert.match(e.gagnees, new RegExp(`dont ${auDela} au-delà du niveau`));
        if (!a.liste.length) assert.equal(e.mots, "aucune étoile : rien ne peut tomber", `${format}, ${quoi}, ${e.nom} : rien`);
        else {
          assert.ok(e.mots.startsWith(pluriel(a.aLui, "gagnée")), `${format}, ${quoi}, ${e.nom} : « ${e.mots} » commence par ${a.aLui} gagnées`);
          assert.equal(/pas encore/.test(e.mots), a.pasGagnees > 0);
          if (a.pasGagnees) assert.ok(e.mots.includes(`${a.pasGagnees} pas encore`), `${format}, ${quoi}, ${e.nom} : ${a.pasGagnees} pas encore`);
          assert.equal(/liste de \d+/.test(e.mots), a.liste.length < r.taille, `${format}, ${quoi}, ${e.nom} : la liste courte est dite`);
          assert.equal(/seulement/.test(e.mots), a.calculs < r.calculs, `${format}, ${quoi}, ${e.nom} : les calculs en moins sont dits`);
        }
        assert.equal(e.part, a.part, `${format}, ${quoi}, ${e.nom} : sa part`);
        assert.equal(parseFloat(e.largeurs[0]).toFixed(2), (100 * a.aLui / r.taille).toFixed(2), `${format}, ${quoi}, ${e.nom} : la barre verte`);
        assert.equal(parseFloat(e.largeurs[1]).toFixed(2), (100 * a.pasGagnees / r.taille).toFixed(2), `${format}, ${quoi}, ${e.nom} : la barre claire`);
        if (r.sorte === "etoiles") parts[a.liste.length >= r.calculs ? "tout" : a.calculs < r.calculs ? "moins" : "moitie"] += 1;
        else parts[a.part === "vide" ? "moins" : a.part] += 1;
      });
      assert.deepEqual(c.parts.map(p => [p.part, p.n]), [["tout", parts.tout], ["moitie", parts.moitie], ["moins", parts.moins]], `${format}, ${quoi} : les trois nombres du haut`);
      return parts;
    };

    // 0. Fermée : la carte est là, sans un prénom.
    let c = await lire();
    assert.equal(c.cache, false, `${format} : la carte est dans l'onglet`);
    assert.equal(c.ouverte, false, `${format} : fermée au départ`);
    assert.equal(c.corps, "", `${format} : fermée, elle ne contient rien`);
    await capture("0-fermee");

    // 1. Ouverte : le niveau de la classe au départ ; puis du CP au CM2.
    const avantOuverture = envois.length;
    await page.evaluate(() => document.getElementById("onglet-series").click());
    await page.waitForFunction(() => document.querySelectorAll("#dc-eval .dce-eleve").length >= 6, null, {timeout: 30000});
    c = await lire();
    // Lot 3 (18/12) : « Même liste pour toute la classe » au départ — tirée dans le niveau, la même pour les six ;
    // « Tirer une autre liste » en tire une autre ; puis « Liste de chacun », l'aperçu du lot 1.
    graine = c.graine;
    commune = true;
    assert.ok(graine > 0, `${format} : la carte donne son tirage`);
    assert.equal(c.liste, "commune", `${format} : « Même liste pour toute la classe » au départ`);
    assert.equal(c.sorte, "", `${format} : liste commune, pas de « Dans quoi on tire »`);
    const niveauClasse = {sorte: "niveau", de: 1, a: Number(c.a.v), taille: 40, calculs: 30};
    comparer(c, () => niveauClasse, "la même liste pour tous");
    c.eleves.forEach(e => assert.equal(e.propre, null, `${format} : liste commune, pas de niveau par élève`));
    const listesCommunes = c.eleves.map(e => attendu(e, niveauClasse).liste.map(x => x.cle).join(" "));
    assert.equal(new Set(listesCommunes).size, 1, `${format} : les six ont la même liste`);
    await page.click("#dce-autre-liste");
    await page.waitForTimeout(250 * attente);
    c = await lire();
    assert.notEqual(c.graine, graine, `${format} : « Tirer une autre liste » change le tirage`);
    graine = c.graine;
    comparer(c, () => niveauClasse, "une autre liste commune");
    assert.notEqual(c.eleves.map(e => attendu(e, niveauClasse).liste.map(x => x.cle).join(" "))[0], listesCommunes[0], `${format} : et la liste`);
    await sansDebord("la même liste pour tous");
    await capture("0b-meme-liste");
    await page.click('#dc-eval .dc-paliers-choix button[data-liste="chacun"]');
    await page.waitForTimeout(250 * attente);
    commune = false;
    c = await lire();
    assert.equal(c.graine, graine, `${format} : changer de façon ne retire pas`);
    assert.equal(c.liste, "chacun");
    assert.equal(c.sorte, "niveauPlus", `${format} : « Le niveau + ses étoiles en plus » au départ`);
    assert.equal(c.de.v, "1");
    const palierClasse = Number(c.a.v);
    assert.ok(palierClasse >= 1 && palierClasse <= HAUT, `${format} : le niveau part du réglage de la classe (${NOMS[palierClasse]})`);
    comparer(c, () => ({sorte: "niveauPlus", de: 1, a: palierClasse, taille: 40, calculs: 30}), "au départ");
    await choisir("dce-a", 5);
    c = await lire();
    const N5 = ETOILES.filter(x => x.etage <= 5).length;
    assert.equal(c.niveau, `· ${N5} étoiles`, `${format} : du CP au CM2, ${N5} étoiles`);
    const base = {sorte: "niveauPlus", de: 1, a: 5, taille: 40, calculs: 30};
    let parts = comparer(c, () => base, "CP à CM2");
    const par = nom => c.eleves.find(e => e.nom === nom);
    assert.equal(par("Léa").niveau, `105 sur ${N5}`);
    assert.equal(par("Zoé").niveau, `0 sur ${N5}`);
    assert.equal(par("Zoé").mots, "0 gagnée · 40 pas encore", `${format} : l'élève sans rien a quand même sa liste, dans le niveau`);
    assert.equal(par("Inès").part, "tout");
    assert.equal(par("Paul").part, "tout");
    assert.ok(parts.tout >= 2 && parts.moins >= 2, `${format} : des élèves dans les parts du haut`);
    await sansDebord("CP à CM2");
    await capture("1-niveau-plus");

    // 2. « Voir la liste » de Léa : 40 étoiles, par ceinture, par leur nom.
    await page.evaluate(() => [...document.querySelectorAll("#dc-eval .dce-eleve")].find(li => li.querySelector(".nom").textContent.trim() === "Léa").querySelector("button.secondaire").click());
    await page.waitForTimeout(250 * attente);
    c = await lire();
    let lea = par("Léa");
    const aLea = attendu(lea, base);
    assert.ok(lea.liste, `${format} : la liste de Léa est ouverte`);
    assert.equal(lea.liste.gagnees, aLea.aLui);
    assert.equal(lea.liste.pas, aLea.pasGagnees);
    assert.equal(lea.liste.gagnees + lea.liste.pas, 40);
    assert.deepEqual(lea.liste.ceintures, [...new Set(aLea.liste.map(x => x.etage))].sort((p, q) => p - q).map(n => `${NOMS[n]} :`), `${format} : rangée par ceinture`);
    aLea.liste.forEach(x => assert.ok(lea.liste.texte.includes(`${x.gagnee ? "★" : "☆"} ${(n => n.charAt(0).toUpperCase() + n.slice(1))(CORE.nomCompetence(x.module, x.niveau))}`.replace(/\u00a0|\u202f/g, " ").replace(/\s+/g, " ")), `${format} : ${x.cle} est dans la liste, par son nom`));
    assert.doesNotMatch(lea.liste.texte, /undefined|null|NaN|niveau \d/, `${format} : chaque étoile a un nom`);
    assert.equal(c.eleves.filter(e => e.liste).length, 1, `${format} : une seule liste ouverte`);
    await sansDebord("la liste de Léa");
    await capture("2-liste");

    // 3. Autrement pour Kévin : jusqu'au CE2 ; la liste de Léa reste ouverte et ne bouge pas.
    const idKevin = par("Kévin").id;
    await page.selectOption(`#dc-eval .dce-eleve[data-eleve="${idKevin}"] .c-niveau select`, "3");
    await page.waitForTimeout(250 * attente);
    c = await lire();
    const N3 = ETOILES.filter(x => x.etage <= 3).length;
    assert.equal(par("Kévin").niveau, `21 sur ${N3}`, `${format} : Kévin, jusqu'au CE2`);
    assert.equal(par("Kévin").propre, "3");
    assert.match(c.autrement, /^Autrement pour quelques élèves : Kévin, jusqu’à CE2/, `${format} : la ligne « Autrement »`);
    comparer(c, e => (e.nom === "Kévin" ? Object.assign({}, base, {a: 3}) : base), "Kévin autrement");
    assert.deepEqual(par("Léa").liste, lea.liste, `${format} : la liste de Léa n'a pas bougé`);
    await capture("3-autrement");
    await page.click("#dce-remettre");
    await page.waitForTimeout(250 * attente);
    c = await lire();
    assert.equal(c.autrement, "", `${format} : tout est remis comme la classe`);
    assert.equal(par("Kévin").propre, "0");
    comparer(c, () => base, "remis");

    // 4. « Tout le niveau, c'est tout ».
    await sorte("niveau");
    c = await lire();
    comparer(c, () => Object.assign({}, base, {sorte: "niveau"}), "tout le niveau");
    assert.doesNotMatch(par("Inès").gagnees, /au-delà/);

    // 5. « Seulement ses étoiles » : le niveau s'éteint, Zoé n'a rien, Kévin a une liste de 21.
    await sorte("etoiles");
    c = await lire();
    assert.equal(c.de.eteint && c.a.eteint, true, `${format} : le niveau ne se règle plus`);
    assert.equal(c.niveau, "· ne compte pas ici");
    parts = comparer(c, () => Object.assign({}, base, {sorte: "etoiles"}), "seulement ses étoiles");
    assert.deepEqual(parts, {tout: 4, moitie: 1, moins: 1}, `${format} : quatre ont assez d'étoiles, Kévin un peu moins, Zoé trop peu`);
    assert.equal(par("Zoé").mots, "aucune étoile : rien ne peut tomber");
    assert.equal(par("Kévin").mots, "21 gagnées · liste de 21");
    assert.equal(par("Kévin").propre, null, `${format} : pas de niveau par élève ici`);
    assert.equal(par("Léa").liste.pas, 0, `${format} : la liste de Léa, ouverte, n'a plus que ses étoiles`);
    await sansDebord("seulement ses étoiles");
    await capture("4-seulement-ses-etoiles");

    // 6. Les nombres : 20 calculs, liste de 60 ; puis 40 calculs, liste de 20 (des étoiles deux fois).
    await sorte("niveauPlus");
    await choisir("dce-calculs", 20);
    await choisir("dce-taille", 60);
    c = await lire();
    comparer(c, () => Object.assign({}, base, {taille: 60, calculs: 20}), "20 calculs, liste de 60");
    assert.equal(par("Léa").liste.gagnees + par("Léa").liste.pas, 60);
    await choisir("dce-calculs", 40);
    await choisir("dce-taille", 20);
    c = await lire();
    comparer(c, () => Object.assign({}, base, {taille: 20, calculs: 40}), "40 calculs, liste de 20");
    assert.match(c.corps, /des étoiles tombent deux fois \(jamais trois\) : au plus 40 calculs/, `${format} : la liste plus courte que les calculs est expliquée`);
    await sansDebord("les nombres");

    // 7. Un prénom ouvre sa fiche.
    await page.evaluate(() => [...document.querySelectorAll("#dc-eval .dce-eleve .nom button")].find(b => b.textContent.trim() === "Noah").click());
    await page.waitForTimeout(800 * attente);
    assert.match(await page.evaluate(() => document.getElementById("fe-titre").textContent), /Noah/, `${format} : la fiche de Noah`);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300 * attente);

    // 8. Rien n'est parti vers le serveur pour l'aperçu (la fiche, elle, peut lire).
    const depuis = envois.slice(avantOuverture).filter(e => !/ (fiche|eleve|tableau|progression|versions)[^ ]*$/.test(e));
    assert.deepEqual(depuis.filter(e => /modifier|enregistrer|ouvrir|creer|supprimer|acces|reglage|evaluation/i.test(e)), [], `${format} : aucune écriture (${depuis.join(" ; ")})`);

    // 9. Refermée : plus un prénom ; un autre onglet : cachée.
    await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
    await page.waitForTimeout(250 * attente);
    c = await lire();
    assert.equal(c.ouverte, false);
    assert.equal(c.corps, "", `${format} : refermée, plus un prénom`);
    await page.evaluate(() => document.getElementById("onglet-series").click());
    await page.waitForFunction(() => document.querySelectorAll("#dc-eval .dce-eleve").length >= 6, null, {timeout: 30000});
    c = await lire();
    assert.equal(c.a.v, "5", `${format} : rouverte, les choix sont restés`);
    await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-tables"]').click());
    await page.waitForTimeout(800 * attente);
    c = await lire();
    assert.equal(c.cache, true, `${format} : dans un autre onglet, la carte est cachée`);
    assert.equal(c.corps, "", `${format} : et vide`);
    assert.deepEqual(erreurs, [], `${format} : aucune erreur de page`);
    if (SORTIE) fs.writeFileSync(path.join(SORTIE, `evaluation-${format}-envois.txt`), envois.slice(avantOuverture).join("\n") + "\n");
    await ctx.close();
    console.log(`${format} : l'aperçu de l'évaluation personnalisée est conforme.`);
  }
  await nav.close();
  s.arreter();
  console.log(`Lot « évaluation personnalisée, l'aperçu du professeur » : recette des écrans réussie${WEBKIT ? " (Safari)" : ""}${LENT ? ` (processeur ralenti ${LENT} fois)` : ""}.`);
})().catch(e => { console.error(e); process.exit(1); });
