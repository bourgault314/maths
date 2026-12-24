// Défi calcul, lot « Je fais le point » (19/12/2026, planche P-2 validée par
// Gwenaël, version 32) : la VRAIE page de l'élève et la VRAIE page « Ma
// classe », au navigateur, sur une copie du VRAI serveur (PHP, SQLite).
// Élèves fabriqués par le VRAI moteur.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-je-fais-le-point.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit.
//
// Ce que la recette regarde (aucune erreur de page, rien ne sort sur le côté) :
//   réglage (20/12, demande de Gwenaël) « Je fais le point » de la classe,
//           FERMÉ au départ : Inès ne voit que « Commencer » ; le professeur
//           l'ouvre dans Régler de Défi calcul (Fermé / Ouvert), il est rangé ;
//   Inès    (code, 60 étoiles, téléphone) le bouton « 📝 Je fais le point »
//           à côté de « Commencer », de la même taille (choix F, 19/12) ; il
//           ouvre : sur quoi, combien, « ← La carte » qui referme ; 10 calculs
//           (7 justes) ; « 7 / 10 », « Point terminé », ses erreurs ; le point
//           arrive au serveur (six nombres, rien d'autre
//           ne change dans ses étoiles) ; rechargée : son point est relu (7 / 10,
//           aujourd'hui » ; un second point : ses derniers scores ;
//   Inès    (ordinateur) le même encadré, à sa place ;
//   Tom     (code, 3 étoiles) pas d'encadré (10 étoiles au moins) ;
//   visiteur (sans code, 30 étoiles sur l'appareil) l'encadré, un point de 10
//           rangé dans l'appareil ;
//   prof    la fiche d'Inès : « Je fais le point » et ses scores, le plus récent
//           d'abord ; celle de Tom : « pas encore lancé ».

"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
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
const AUJ = "2027-01-08";
const net = t => (t || "").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim();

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
  return parcours;
}
const CLASSE = {"Inès": eleveAvec(60), "Tom": eleveAvec(3)};
const VISITEUR = eleveAvec(30);

function servirLeSite() {
  const types = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": types[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}

async function demarrer(etats, origine) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-point-"));
  fs.cpSync(path.join(RACINE, "_serveur/public"), dossier, {recursive: true});
  const base = path.join(dossier, "test.sqlite").replace(/\\/g, "/");
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${base}'], 'origines' => ['https://mathsgo.re', '${origine}'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG', 'records_depuis' => '2026-01-01T00:00:00.000000Z'];\n`);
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
  const sql = prenoms.map(p => `INSERT INTO progressions (eleve_id, appli, donnees, maj_le, revision, donnees_avant) VALUES (${ids[prenoms.indexOf(p)]}, 'defi-calcul', '${JSON.stringify(etats[p]).replace(/'/g, "''")}', '${AUJ}T04:00:00.000000Z', 1, NULL);`).join("\n");
  fs.writeFileSync(path.join(dossier, "seed.sql"), sql);
  cp.execFileSync("php", ["-r", `$p=new PDO("sqlite:${base}"); $p->exec(file_get_contents($argv[1]));`, path.join(dossier, "seed.sql")]);
  const lire = requete => JSON.parse(cp.execFileSync("php", ["-r", `$p=new PDO("sqlite:${base}"); echo json_encode($p->query($argv[1])->fetchAll(PDO::FETCH_ASSOC));`, requete]).toString());
  const eleves = Object.fromEntries(lire("SELECT id, code, prenom FROM eleves").map(e => [e.prenom, {id: Number(e.id), code: e.code}]));
  return {url, connexion, lire, eleves, regler: async point => (await api({action: "classes.modifier", classe_id: classe, reglages: {"defi-calcul": {point}}}, await connexion())), arreter: () => php.kill()};
}

function phpPresent() {
  try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; }
}

// Une page d'élève (code : `code` ; visiteur : `appareil`, le parcours rangé dans l'appareil).
async function ouvrirEleve(nav, site, s, {code = null, appareil = null, vp, nom}) {
  const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2, hasTouch: vp.width <= 620, isMobile: !WEBKIT && vp.width <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${AUJ}T10:00:00+04:00`)});
  await p.addInitScript(([code, cle, appareil]) => {
    try {
      if (code) { sessionStorage.setItem("mathsgo-suivi-code", code); sessionStorage.setItem("mathsgo-suivi-dernier-geste", "9999999999999"); }
      if (appareil && !localStorage.getItem(cle)) localStorage.setItem(cle, appareil);
    } catch (e) {}
    window.open = () => null;
  }, [code, P.CLE_STOCKAGE, appareil ? JSON.stringify(appareil) : null]);
  if (s) await p.route("https://suivi.mathsgo.re/**", async r => {
    const u = new URL(r.request().url());
    try { await r.fulfill({response: await r.fetch({url: s.url + u.pathname + u.search})}); } catch (_) { await r.abort().catch(() => {}); }
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(String(e)));
  const pause = async ms => { await p.clock.runFor(ms); await p.waitForTimeout(40); };
  const charger = async () => { await p.goto(site + "/outils/calcul_mental/defi_calcul_modules.html?test"); for (let i = 0; i < 30; i += 1) await pause(100); };
  await charger();
  // (Lot « onglet Séries », 23/12 : le point est dans l'onglet « Séries ».)
  const encadre = () => p.evaluate(() => { const e = document.getElementById("series-point"); const cache = e.hidden || document.getElementById("carte-series").hidden; return {cache, texte: cache ? "" : (e.innerText || "").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim()}; });
  const attendre = async (motif, quoi) => {
    for (let i = 0; i < 40; i += 1) { const e = await encadre(); if (motif === null ? e.cache : !e.cache && motif.test(e.texte)) return e; await pause(500); }
    assert.fail(`${nom} : ${quoi} (encadré : « ${(await encadre()).texte} »)`);
  };
  const cliquer = async (texte, dans = "#carte-series") => {
    const ok = await p.evaluate(([t, d]) => { const b = [...document.querySelectorAll(`${d} button`)].find(x => x.innerText.replace(/\s+/g, " ").trim().startsWith(t)); if (b) b.click(); return Boolean(b); }, [texte, dans]);
    assert.ok(ok, `${nom} : le bouton « ${texte} »`);
    await pause(600);
  };
  const repondre = async juste => {
    const c = await p.evaluate(() => { const T = window.__MATHSGO_DEFI_CALCUL_TEST__; const K = window.MATHSGO_DEFI_CALCUL_CORE; const c = T.calcul(); return c ? {texte: c.texte, ecrit: K.ecrireReponse(c, c.reponse), rang: c.choix ? c.choix.indexOf(c.reponse) : -1} : null; });
    if (!c) return null;
    if (!juste) await p.evaluate(() => document.getElementById("skip").click());
    else {
      if (c.rang >= 0) await p.evaluate(i => document.querySelectorAll(".dc-choix-case")[i].click(), c.rang);
      else await p.keyboard.type(String(c.ecrit).replace(/[\s\u00a0\u202f]/g, "").replace(/−/g, "-"));
      await pause(100);
      await p.keyboard.press("Enter");
    }
    await pause(1200);
    return c;
  };
  const jouer = async (quand, combien) => {
    let n = 0;
    for (; n < combien; n += 1) { if (!await repondre(quand(n))) break; }
    for (let i = 0; i < 5; i += 1) await pause(1000);
    return n;
  };
  const visible = () => p.evaluate(() => document.body.innerText.replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim());
  const sansDebord = async quoi => assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), vp.width, `${nom}, ${quoi} : rien ne sort sur le côté`);
  const photo = async n => { if (SORTIE) await p.screenshot({path: path.join(SORTIE, `point-${n}.png`)}); };
  // Lot « onglet Séries » (23/12, planche S-1) : le point vit dans l'onglet
  // « 📝 Séries », en haut, à côté de « ⭐ Mon parcours » ; « Commencer » est seul.
  const bouton = () => p.evaluate(() => {
    const n = document.getElementById("dc-onglets");
    const b = document.getElementById("onglet-series");
    const r = b.getBoundingClientRect();
    return {vu: !n.hidden && r.width > 0, texte: b.firstChild.textContent.trim()};
  });
  const attendreBouton = async () => {
    for (let i = 0; i < 40; i += 1) { const b = await bouton(); if (b.vu) { assert.equal(b.texte, "📝 Séries", `${nom} : le texte de l'onglet`); return b; } await pause(500); }
    assert.fail(`${nom} : l'onglet « Séries »`);
  };
  const ouvrirPoint = async () => { await attendreBouton(); await p.evaluate(() => document.getElementById("onglet-series").click()); await pause(600); };
  const versLaCarte = async () => { await p.evaluate(() => document.getElementById("onglet-parcours").click()); await pause(600); };
  return {p, ctx, erreurs, pause, charger, encadre, attendre, cliquer, jouer, visible, sansDebord, photo, bouton, attendreBouton, ouvrirPoint, versLaCarte};
}

const principal = async () => {
  if (!phpPresent()) { console.log("Lot « Je fais le point » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const site = await servirLeSite();
  const origine = `http://127.0.0.1:${site.address().port}`;
  const s = await demarrer(CLASSE, origine);
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  try {
    const telephone = {width: 390, height: 844};
    const ordinateur = {width: 1366, height: 657};

    // ----- Le réglage de la classe (20/12, demande de Gwenaël) : fermé au départ -----
    // Ses élèves à code restent sur leur carte tant que le professeur n'a pas
    // ouvert « Je fais le point » pour la classe, dans Régler de Défi calcul.
    const ferme = await ouvrirEleve(nav, origine, s, {code: s.eleves["Inès"].code, vp: telephone, nom: "Inès (fermé)"});
    for (let i = 0; i < 6; i += 1) await ferme.pause(500);
    assert.equal((await ferme.bouton()).vu, false, "réglage fermé (le défaut) : Inès n'a pas de bouton « Je fais le point »");
    assert.equal(await ferme.p.evaluate(() => document.getElementById("carte-continuer").hidden), false, "réglage fermé : « Commencer » est là, seul");
    assert.equal(await ferme.p.evaluate(() => getComputedStyle(document.querySelector("#carte-continuer small")).display) !== "none", true, "réglage fermé : « Commencer » garde sa petite ligne");
    await ferme.photo("0-ferme-telephone");
    const ouvrirProf = async () => {
      const ctx = await nav.newContext({viewport: ordinateur, deviceScaleFactor: 2});
      await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
      const page = await ctx.newPage();
      await page.clock.setFixedTime(new Date(`${AUJ}T08:00:00Z`));
      const erreurs = [];
      page.on("pageerror", e => erreurs.push(String(e)));
      await page.goto(s.url + "/prof/index.php");
      await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 2, null, {timeout: 60000});
      await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
      await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && document.querySelectorAll("#tableau tbody tr").length >= 2, null, {timeout: 60000});
      await page.waitForTimeout(800);
      return {ctx, page, erreurs};
    };
    {
      const {ctx, page, erreurs} = await ouvrirProf();
      await page.evaluate(() => document.getElementById("regler-appli").click());
      await page.waitForFunction(() => document.getElementById("regler").open && document.getElementById("regler-defi-calcul-point"), null, {timeout: 20000});
      await page.waitForTimeout(300);
      const coche = () => page.evaluate(() => { const i = [...document.querySelectorAll('input[name="regler-defi-calcul-point"]')].find(x => x.checked); return i ? i.value : null; });
      const bloc = () => page.evaluate(() => { const t = document.getElementById("regler-defi-calcul-point"); return [t, t.nextElementSibling, t.nextElementSibling.nextElementSibling].map(x => x.innerText).join(" ").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim(); });
      assert.equal(await coche(), "0", "Régler : « Je fais le point » est fermé au départ");
      assert.equal(await bloc(), "« Je fais le point » Fermé Ouvert L’élève reste sur sa carte : pas de bouton « Je fais le point ».");
      await page.evaluate(() => document.getElementById("regler-defi-calcul-point").scrollIntoView({block: "center"}));
      await page.waitForTimeout(200);
      if (SORTIE) await page.screenshot({path: path.join(SORTIE, "point-0-regler-ferme.png")});
      await page.evaluate(() => [...document.querySelectorAll('input[name="regler-defi-calcul-point"]')].find(x => x.value === "1").click());
      await page.waitForTimeout(300);
      assert.equal(await coche(), "1", "Régler : « Ouvert » se coche");
      assert.equal(await bloc(), "« Je fais le point » Fermé Ouvert À côté de « Commencer », l’élève (10 étoiles gagnées au moins) peut se lancer 10, 20 ou 30 calculs sans aide. Rien ne se gagne ni ne se perd. Tu vois ses points sur sa fiche.");
      await page.evaluate(() => document.getElementById("regler-defi-calcul-point").scrollIntoView({block: "center"}));
      await page.waitForTimeout(200);
      if (SORTIE) await page.screenshot({path: path.join(SORTIE, "point-0-regler-ouvert.png")});
      await page.evaluate(() => document.getElementById("regler-enregistrer").click());
      await page.waitForFunction(() => !document.getElementById("regler").open, null, {timeout: 20000});
      const rangee = JSON.parse(s.lire("SELECT reglages FROM classes")[0].reglages || "{}");
      assert.equal(rangee["defi-calcul"] && rangee["defi-calcul"].point, 1, "le réglage est rangé pour la classe");
      assert.deepEqual(erreurs, [], "professeur (Régler) : aucune erreur de page");
      await ctx.close();
    }
    // L'onglet d'Inès resté ouvert (relecture Codex du 20/12, point 1) : au
    // retour dans l'onglet, le réglage est relu et le bouton arrive ; fermé
    // ensuite par le professeur, ouvrir le choix le relit et tout se referme ;
    // fermé pendant le choix, « Je commence » ne lance rien.
    const retourOnglet = async () => { await ferme.p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); for (let i = 0; i < 6; i += 1) await ferme.pause(500); };
    await retourOnglet();
    await ferme.attendreBouton();
    assert.equal((await s.regler(0)).ok, true, "le professeur le referme");
    await ferme.p.evaluate(() => document.getElementById("onglet-series").click());
    for (let i = 0; i < 6; i += 1) await ferme.pause(500);
    assert.equal((await ferme.bouton()).vu, false, "refermé : ouvrir le choix relit le réglage, le bouton s'en va");
    assert.equal((await ferme.encadre()).cache, true, "refermé : le choix « sur quoi, combien » se referme");
    assert.equal((await s.regler(1)).ok, true, "le professeur le rouvre");
    await retourOnglet();
    await ferme.ouvrirPoint();
    assert.match((await ferme.encadre()).texte, /Je commence/);
    assert.equal((await s.regler(0)).ok, true, "le professeur le referme pendant le choix");
    await ferme.p.evaluate(() => [...document.querySelectorAll("#series-point button")].find(b => b.innerText.startsWith("Je commence")).click());
    for (let i = 0; i < 8; i += 1) await ferme.pause(500);
    assert.equal(await ferme.p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.calcul()), null, "refermé pendant le choix : « Je commence » ne lance rien");
    assert.equal((await ferme.bouton()).vu, false, "et le bouton est parti");
    // Le serveur muet au moment de lancer (relecture Codex 2) : sans réponse
    // fraîche, rien ne se lance, même si le dernier « ouvert » est connu.
    assert.equal((await s.regler(1)).ok, true, "rouvert");
    await retourOnglet();
    await ferme.ouvrirPoint();
    const muet = r => r.abort();
    await ferme.p.route("**/api/eleve.php", muet);
    await ferme.p.evaluate(() => [...document.querySelectorAll("#series-point button")].find(b => b.innerText.startsWith("Je commence")).click());
    for (let i = 0; i < 8; i += 1) await ferme.pause(500);
    assert.equal(await ferme.p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.calcul()), null, "serveur muet : « Je commence » ne lance rien");
    await ferme.p.unroute("**/api/eleve.php", muet);
    // « C'est toujours toi ? » (relecture Codex 3) : pendant la question rien
    // n'est relu ; le bon code la lève, et le réglage est relu à ce moment-là.
    await ferme.versLaCarte();
    await ferme.attendreBouton();
    assert.equal((await s.regler(0)).ok, true, "refermé pendant l'absence");
    await ferme.p.clock.runFor(11 * 60000);
    await ferme.p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    for (let i = 0; i < 4; i += 1) await ferme.pause(500);
    assert.equal(await ferme.p.evaluate(() => document.getElementById("suivi-garde").hidden), false, "dix minutes : « C'est toujours toi ? »");
    await ferme.p.fill("#suivi-garde-code", s.eleves["Inès"].code);
    await ferme.p.evaluate(() => document.getElementById("suivi-garde-oui").click());
    for (let i = 0; i < 6; i += 1) await ferme.pause(500);
    assert.equal(await ferme.p.evaluate(() => document.getElementById("suivi-garde").hidden), true, "le bon code lève la question");
    assert.equal((await ferme.bouton()).vu, false, "le réglage est relu après la question : fermé, le bouton s'en va");
    assert.deepEqual(ferme.erreurs, []);
    await ferme.ctx.close();
    assert.equal((await s.regler(1)).ok, true, "ouvert pour la suite");

    // ----- Inès, au téléphone (réglage ouvert) -----
    const ines = await ouvrirEleve(nav, origine, s, {code: s.eleves["Inès"].code, vp: telephone, nom: "Inès"});
    await ines.attendreBouton();
    assert.equal((await ines.encadre()).cache, true, "sur « Mon parcours », pas d'encadré du point");
    assert.notEqual(await ines.p.evaluate(() => getComputedStyle(document.querySelector("#carte-continuer small")).display), "none", "« Commencer » seul garde sa petite ligne");
    assert.equal(await ines.p.evaluate(() => document.getElementById("carte-point")), null, "plus de bouton « Je fais le point » à côté de « Commencer »");
    await ines.sansDebord("les onglets");
    await ines.photo("1-deux-boutons-telephone");
    // L'onglet « Séries » : sur quoi, combien, tout de suite ; « Mon parcours » revient.
    await ines.ouvrirPoint();
    const choix = await ines.encadre();
    assert.match(choix.texte, /^📝 Je fais le point Sur quoi \? ◉ Toutes mes étoiles 60 étoiles gagnées choisi ○ Mes étoiles du CP 21 étoiles · ta ceinture gagnée ○ Mes étoiles du CE1 32 étoiles · ta ceinture gagnée ○ Mes étoiles du CE2 7 étoiles gagnées sur 29 /);
    assert.match(choix.texte, /Combien de calculs \? 10 20 30 Sans aide\. À la fin : ton score et tes erreurs\. Tes étoiles restent à toi\. Je commence · 20 calculs$/);
    assert.equal(await ines.p.evaluate(() => getComputedStyle(document.querySelector("#ecran-carte .ck-lignes") || document.body).display === "none" || !document.querySelector("#ecran-carte .ck-lignes")), true, "pendant « Sur quoi ? Combien ? », la carte s’efface");
    await ines.sansDebord("sur quoi, combien");
    await ines.photo("2-je-choisis");
    await ines.versLaCarte();
    assert.equal((await ines.encadre()).cache, true, "« Mon parcours » : l'encadré se referme");
    await ines.ouvrirPoint();
    await ines.p.evaluate(() => [...document.querySelectorAll(".pt-nb button")].find(b => b.textContent === "10").click());
    await ines.pause(300);
    assert.match((await ines.encadre()).texte, /Je commence · 10 calculs/);
    const avant = JSON.parse(s.lire(`SELECT donnees FROM progressions WHERE eleve_id = ${s.eleves["Inès"].id}`)[0].donnees);
    await ines.cliquer("Je commence");
    assert.match(await ines.visible(), /Je fais le point/, "la pastille du point pendant le jeu");
    await ines.photo("3-un-calcul");
    assert.equal(await ines.jouer(n => n % 3 !== 2, 10), 10, "10 calculs posés");
    const bilan = await ines.visible();
    assert.match(bilan, /7 \/ 10 Point terminé/);
    assert.match(bilan, /Tes erreurs : 3 étoiles à revoir|Tes erreurs : 2 étoiles à revoir|Tes erreurs : 1 étoile à revoir/);
    await ines.sansDebord("le score");
    await ines.photo("4-score");
    // Le point arrive au serveur : six nombres, rien d'autre ne change dans ses étoiles.
    let apres = null;
    for (let i = 0; i < 40; i += 1) {
      apres = JSON.parse(s.lire(`SELECT donnees FROM progressions WHERE eleve_id = ${s.eleves["Inès"].id}`)[0].donnees);
      if (Array.isArray(apres.points) && apres.points.length === 6) break;
      await ines.pause(1000);
    }
    assert.equal(apres.version, P.VERSION);
    assert.deepEqual(apres.points.slice(2), [P.ecartJours("2026-01-01", AUJ) + 1, 0, 7, 10], "le point au serveur : son jour, toutes ses étoiles, 7 sur 10");
    assert.deepEqual(apres.modules, avant.modules, "ses étoiles n'ont pas bougé");
    assert.deepEqual(apres.ceintures, avant.ceintures, "ses ceintures non plus");
    // Rechargée : son point revient.
    await ines.charger();
    await ines.attendreBouton();
    assert.deepEqual((await ines.p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.parcours().points)).slice(3), [0, 7, 10], "rechargée : son point est relu");
    await ines.photo("5-derniere-fois");
    // Un second point (tout juste) : ses deux derniers scores, son meilleur.
    await ines.ouvrirPoint();
    await ines.p.evaluate(() => [...document.querySelectorAll(".pt-nb button")].find(b => b.textContent === "10").click());
    await ines.pause(300);
    await ines.cliquer("Je commence");
    assert.equal(await ines.jouer(() => true, 10), 10);
    const bilan2 = await ines.visible();
    assert.match(bilan2, /10 \/ 10 Point terminé/);
    assert.match(bilan2, /Ton meilleur score sur tes étoiles\. Bravo !/);
    assert.equal(await ines.p.evaluate(() => document.querySelectorAll(".pt-hist > div").length), 2, "ses deux derniers scores");
    await ines.photo("6-meilleur-score");
    assert.deepEqual(ines.erreurs, [], "Inès, téléphone : aucune erreur de page");
    await ines.ctx.close();

    // ----- Inès, à l'ordinateur -----
    const inesO = await ouvrirEleve(nav, origine, s, {code: s.eleves["Inès"].code, vp: ordinateur, nom: "Inès (ordinateur)"});
    await inesO.attendreBouton();
    assert.notEqual(await inesO.p.evaluate(() => getComputedStyle(document.querySelector("#carte-continuer small")).display), "none", "à l'ordinateur, « Commencer » garde sa petite ligne");
    for (let i = 0; i < 20 && (await inesO.p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.parcours().points.length)) < 12; i += 1) await inesO.pause(500);
    assert.deepEqual((await inesO.p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.parcours().points)).filter((_, k) => k % 6 >= 4), [7, 10, 10, 10], "les deux points faits au téléphone reviennent du serveur");
    await inesO.sansDebord("les onglets");
    await inesO.photo("7-deux-boutons-ordinateur");
    assert.deepEqual(inesO.erreurs, []);
    await inesO.ctx.close();

    // ----- Tom, 3 étoiles : rien -----
    const tom = await ouvrirEleve(nav, origine, s, {code: s.eleves["Tom"].code, vp: telephone, nom: "Tom"});
    await tom.pause(3000);
    assert.doesNotMatch(await tom.visible(), /Je fais le point/, "Tom (3 étoiles) : pas de point sur sa carte");
    await tom.ouvrirPoint();
    const tomSeries = await tom.encadre();
    assert.equal(tomSeries.texte, "📝 Je fais le point Dès 10 étoiles gagnées. Tu en as 3.", "Tom (3 étoiles) : « Séries » dit quand le point s'ouvre");
    assert.deepEqual(tom.erreurs, []);
    await tom.ctx.close();

    // ----- Un visiteur sans code, 30 étoiles sur l'appareil -----
    const vis = await ouvrirEleve(nav, origine, null, {appareil: VISITEUR, vp: telephone, nom: "visiteur"});
    await vis.ouvrirPoint();
    await vis.p.evaluate(() => [...document.querySelectorAll(".pt-nb button")].find(b => b.textContent === "10").click());
    await vis.pause(300);
    await vis.cliquer("Je commence");
    assert.equal(await vis.jouer(n => n !== 0, 10), 10);
    assert.match(await vis.visible(), /9 \/ 10 Point terminé/);
    const range = await vis.p.evaluate(cle => JSON.parse(localStorage.getItem(cle)), P.CLE_STOCKAGE);
    assert.deepEqual(range.points.slice(3), [0, 9, 10], "le point du visiteur est rangé dans l'appareil");
    await vis.charger();
    await vis.attendreBouton();
    assert.deepEqual((await vis.p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.parcours().points)).slice(3), [0, 9, 10], "rechargée : son point est relu");
    await vis.photo("8-visiteur");
    assert.deepEqual(vis.erreurs, []);
    await vis.ctx.close();

    // ----- Le professeur : la fiche -----
    const {ctx, page, erreurs} = await ouvrirProf();
    const ligne = async prenom => {
      await page.evaluate(p => [...document.querySelectorAll("#tableau button.lien-eleve")].find(x => x.textContent === p).click(), prenom);
      await page.waitForTimeout(800);
      await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi calcul"); t && t.click(); });
      await page.waitForTimeout(500);
      return net(await page.evaluate(() => { const l = document.querySelector("#fe-contenu .dcf-points"); return l ? l.innerText : ""; }));
    };
    const lInes = await ligne("Inès");
    assert.equal(lInes, "Je fais le point · ce que l’élève se lance, sans aide, rien ne se gagne ni ne se perd 10 / 10 ven. 08/01 · toutes ses étoiles · 7 / 10 ven. 08/01 · toutes ses étoiles");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), ordinateur.width, "la fiche : rien ne sort sur le côté");
    if (SORTIE) {
      await page.evaluate(() => document.querySelector("#fe-contenu .dcf-points").scrollIntoView({block: "center"}));
      await page.waitForTimeout(200);
      await page.screenshot({path: path.join(SORTIE, "point-9-fiche-prof.png")});
    }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    assert.equal(await ligne("Tom"), "Je fais le point · pas encore lancé");
    assert.deepEqual(erreurs, [], "professeur : aucune erreur de page");
    await ctx.close();
    console.log(`Lot « Je fais le point » : recette réussie${WEBKIT ? " (Safari)" : ""}.`);
  } finally {
    await nav.close();
    s.arreter();
    site.close();
  }
};
principal().catch(e => { console.error(e); process.exit(1); });
