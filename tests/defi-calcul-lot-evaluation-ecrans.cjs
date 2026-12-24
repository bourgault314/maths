// Défi calcul, évaluation personnalisée, lot 3 « les écrans » (18/12/2026) :
// TOUTE la chaîne au navigateur, sur une copie du VRAI serveur (PHP, SQLite) :
// la VRAIE page « Ma classe » du professeur (1366 × 657) et la VRAIE page de
// deux élèves (téléphone 390 × 664, ordinateur 1366 × 657), fabriqués par le
// VRAI moteur (Inès 246 étoiles, Noah 60).
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-evaluation-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit.
//
// Ce que la recette regarde (aucune erreur de page, rien ne sort sur le côté) :
//   avant      la carte du professeur ouverte : RIEN n'est écrit ; l'élève ne voit rien ;
//   ouvrir     « Ouvrir l'entraînement » (liste commune, CP → 4e) : une question, puis
//              la liste de 40 figée sur le serveur, la même pour tous ;
//   élève      l'encadré « Entraînement ouvert », ses nombres (à lui / à gagner) ;
//              « Ce qui peut tomber » : 40 étoiles ; une étoile fermée sur sa carte
//              s'ouvre (« elle est ouverte pour toi ») ;
//   entraîne   30 calculs sans aide : chaque réponse arrive au serveur, dans l'ordre,
//              des étoiles de la liste seulement ; le score de l'écran est celui du
//              serveur ; sa progression n'est pas touchée ;
//   prof       « 1 élève sur 3 s'est entraîné », son score ;
//   lancer     l'encadré devient « Je commence », la carte est fermée ; deux élèves
//              passent : les MÊMES étoiles dans le MÊME ordre, d'autres nombres ;
//   fermer     le fichier (une ligne par calcul), l'encadré disparaît chez l'élève ;
//   effacer    il ne reste rien sur le serveur.
// Relecture Codex du lot 3 (18/12) :
//   reprendre  la page rechargée au 4e calcul d'un entraînement : « Je reprends » reprend CE passage ;
//   chrono     le jour de l'évaluation, le temps descend sans que l'élève réponde ;
//   coupure    réseau coupé puis page rechargée : les réponses gardées dans l'onglet partent à la reprise ;
//   courte     « Seulement ses étoiles », 3 étoiles : 6 calculs, « sur 6 », fini ;
//   arrivé     un élève ajouté après l'ouverture : « Lui faire une liste », avec une question.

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
const AUJ = "2027-01-25";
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
  return {parcours, gagnees: new Set(gagnees)};
}
const CLASSE = {"Inès": eleveAvec(246), "Noah": eleveAvec(60), "Tom": eleveAvec(3), "Zoé": {parcours: null, gagnees: new Set()}};

// Les pages de l'élève (le dépôt, tel quel).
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
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-classe-"));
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
  const sql = prenoms.filter(p => etats[p]).map(p => `INSERT INTO progressions (eleve_id, appli, donnees, maj_le, revision, donnees_avant) VALUES (${ids[prenoms.indexOf(p)]}, 'defi-calcul', '${JSON.stringify(etats[p]).replace(/'/g, "''")}', '${AUJ}T04:00:00.000000Z', 1, NULL);`).join("\n");
  fs.writeFileSync(path.join(dossier, "seed.sql"), sql);
  cp.execFileSync("php", ["-r", `$p=new PDO("sqlite:${base}"); $p->exec(file_get_contents($argv[1]));`, path.join(dossier, "seed.sql")]);
  // Lire la base, à part des pages (ce que le serveur a VRAIMENT gardé).
  const lire = requete => JSON.parse(cp.execFileSync("php", ["-r", `$p=new PDO("sqlite:${base}"); echo json_encode($p->query($argv[1])->fetchAll(PDO::FETCH_ASSOC));`, requete]).toString());
  const eleves = Object.fromEntries(lire("SELECT id, code, prenom FROM eleves").map(e => [e.prenom, {id: Number(e.id), code: e.code}]));
  return {url, connexion, lire, eleves, api, jeton, classe, arreter: () => php.kill()};
}

function phpPresent() {
  try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; }
}

// Une page d'élève : son horloge à elle (avancée à la main), et le serveur de suivi ramené sur le serveur de test.
// (Le dernier geste rangé « dans le futur » : la page repart de SON horloge, même rechargée après une longue avance.)
async function ouvrirEleve(nav, site, s, prenom, vp) {
  const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2, hasTouch: vp.width <= 620, isMobile: !WEBKIT && vp.width <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${AUJ}T10:00:00+04:00`)});
  await p.addInitScript(code => { try { sessionStorage.setItem("mathsgo-suivi-code", code); sessionStorage.setItem("mathsgo-suivi-dernier-geste", "9999999999999"); } catch (e) {} window.open = () => null; }, s.eleves[prenom].code);
  const refus = [];
  const reseau = {coupe: false};
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const u = new URL(r.request().url());
    if (reseau.coupe) { await r.abort().catch(() => {}); return; }
    try {
      const reponse = await r.fetch({url: s.url + u.pathname + u.search});
      if (u.pathname.endsWith("evaluation-calcul.php") && reponse.status() !== 200) refus.push(`${reponse.status()} ${r.request().postData()}`);
      await r.fulfill({response: reponse});
    } catch (_) { await r.abort().catch(() => {}); }
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(String(e)));
  const pause = async ms => { await p.clock.runFor(ms); await p.waitForTimeout(40); };
  await p.goto(site + "/outils/calcul_mental/defi_calcul_modules.html?test");
  for (let i = 0; i < 30; i += 1) await pause(100);
  // (Lot « Je fais le point », 19/12/2026 : quand le professeur ne demande rien, l'élève de 10 étoiles
  // ou plus voit à la place l'encadré de son point, une ligne et « Je me teste › » ; pour cette
  // recette, c'est « pas d'encadré du professeur ». Il est joué par tests/defi-calcul-lot-je-fais-le-point.cjs.)
  const encadre = () => p.evaluate(() => { const e = document.getElementById("carte-evaluation"); return {cache: e.hidden, texte: (e.innerText || "").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim()}; });
  // L'encadré attendu : la page relit le serveur toutes les 20 secondes.
  const attendre = async (motif, quoi) => {
    for (let i = 0; i < 60; i += 1) { const e = await encadre(); if (motif === null ? e.cache : !e.cache && motif.test(e.texte)) return e; await pause(1000); }
    assert.fail(`${prenom} : ${quoi} (encadré : « ${(await encadre()).texte} »)`);
  };
  // Répond au calcul affiché : juste (au clavier, ou sur le bon bouton), ou « Je ne sais pas ».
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
  const commencer = async () => { await p.evaluate(() => document.querySelector("#carte-evaluation .primary").click()); await pause(800); };
  // Joue jusqu'au bout (ou `combien` calculs) ; rend le nombre de calculs joués.
  const jouer = async (quand, combien = 40) => {
    let n = 0;
    for (; n < combien; n += 1) { if (!await repondre(quand(n))) break; }
    for (let i = 0; i < 5; i += 1) await pause(1000);
    return n;
  };
  const passer = async quand => { await commencer(); return jouer(quand); };
  const recharger = async () => { await p.goto(site + "/outils/calcul_mental/defi_calcul_modules.html?test"); for (let i = 0; i < 30; i += 1) await pause(100); };
  const chrono = async () => { const t = await p.evaluate(() => document.getElementById("time").textContent.trim()); const m = /^(\d+):(\d\d)$/.exec(t); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
  const visible = () => p.evaluate(() => document.body.innerText.replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim());
  const photo = async nom => { if (SORTIE) await p.screenshot({path: path.join(SORTIE, `evaluation-ecrans-${nom}.png`)}); };
  return {p, ctx, erreurs, refus, reseau, pause, encadre, attendre, repondre, commencer, jouer, passer, recharger, chrono, visible, photo};
}

const principal = async () => {
  if (!phpPresent()) { console.log("Lot « évaluation personnalisée, les écrans » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const site = await servirLeSite();
  const origine = `http://127.0.0.1:${site.address().port}`;
  const s = await demarrer(Object.fromEntries(Object.entries(CLASSE).map(([prenom, e]) => [prenom, e.parcours])), origine);
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  try {
    // ----- Le professeur -----
    const vp = {width: 1366, height: 657};
    const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2, acceptDownloads: true});
    await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
    const page = await ctx.newPage();
    const erreurs = [];
    page.on("pageerror", e => erreurs.push(String(e)));
    const envois = [];
    page.on("request", r => { if (r.method() !== "GET") { let action = ""; try { action = JSON.parse(r.postData() || "{}").action || ""; } catch (_) { action = "?"; } envois.push(action); } });
    await page.goto(s.url + "/prof/index.php");
    await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 4, null, {timeout: 60000});
    await page.evaluate(() => document.querySelector('[data-appli="defi-calcul"]:not(#bouton-applis)').click());
    await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && !document.getElementById("dc-eval").hidden, null, {timeout: 60000});
    await page.waitForTimeout(800);
    const carte = async () => net(await page.evaluate(() => document.getElementById("dc-eval").innerText));
    const cours = async () => net(await page.evaluate(() => document.getElementById("dc-eval-cours").innerText));
    const attendreCours = async (motif, quoi) => {
      for (let i = 0; i < 40; i += 1) { if (motif.test(await cours())) return; await page.waitForTimeout(500); }
      assert.fail(`professeur : ${quoi} (« ${(await cours()).slice(0, 400)} »)`);
    };
    const sansDebord = async quoi => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, `professeur, ${quoi} : rien ne sort sur le côté`);
    const photo = async nom => {
      if (!SORTIE) return;
      const haut = await page.evaluate(() => Math.ceil(document.getElementById("dc-eval").getBoundingClientRect().height));
      await page.setViewportSize({width: vp.width, height: Math.max(vp.height, haut + 130)});
      await page.evaluate(() => { document.getElementById("dc-eval").scrollIntoView({block: "start"}); window.scrollBy(0, -90); });
      await page.waitForTimeout(200);
      const boite = await page.evaluate(() => { const r = document.getElementById("dc-eval").getBoundingClientRect(); return {x: Math.max(0, r.x - 8), y: Math.max(0, r.y - 8), width: r.width + 16, height: r.height + 16}; });
      await page.screenshot({path: path.join(SORTIE, `evaluation-ecrans-${nom}.png`), clip: boite});
      await page.setViewportSize(vp);
    };
    // Un geste : le bouton, la question, « oui ».
    const geste = async (bouton, question) => {
      await page.click(bouton);
      await page.waitForFunction(() => document.getElementById("boite-texte").textContent.length > 0 && document.getElementById("boite-oui").getClientRects().length > 0, null, {timeout: 10000});
      assert.match(net(await page.evaluate(() => document.getElementById("boite-texte").innerText)), question, `la question de ${bouton}`);
      await page.click("#boite-oui");
    };

    // avant : la carte ouverte, rien d'écrit, rien chez l'élève.
    await page.evaluate(() => { const c = document.getElementById("dc-eval"); c.open = true; c.dispatchEvent(new Event("toggle")); });
    await page.waitForFunction(() => Boolean(document.getElementById("dcv-ouvrir-entrainement")), null, {timeout: 20000});
    assert.equal(await page.evaluate(() => document.querySelector('#dc-eval button[data-liste="commune"]').getAttribute("aria-pressed")), "true", "« Même liste pour toute la classe » est le choix de départ");
    await page.selectOption("#dce-a", "8");
    await page.waitForTimeout(400);
    assert.match(await carte(), /Tant que tu n’ouvres pas, rien n’est enregistré/);
    // (Lot « temps et ceinture », 23/12/2026 : ce que la durée laisse pour un calcul, tout de suite quand on la change.)
    const parCalcul = async minutes => { await page.selectOption("#dcv-minutes", minutes); return net(await page.evaluate(() => document.getElementById("dcv-par-calcul").innerText)); };
    assert.match(await carte(), /Le jour de l’évaluation : 30 calculs,/);
    assert.equal(await parCalcul("15"), "soit 30 secondes par calcul");
    assert.equal(await parCalcul("0"), "", "sans limite de temps : rien à dire");
    assert.equal(await parCalcul("20"), "soit 40 secondes par calcul");
    await sansDebord("avant d'ouvrir");
    await photo("1-prof-avant");
    assert.deepEqual(envois.filter(a => /^evalcalcul\./.test(a) && a !== "evalcalcul.etat"), [], "avant d'ouvrir : aucune écriture");
    assert.equal(s.lire("SELECT count(*) AS n FROM evaluations_calcul")[0].n, 0, "rien en base");
    const noah = await ouvrirEleve(nav, origine, s, "Noah", {width: 390, height: 664});
    assert.equal((await noah.encadre()).cache, true, "Noah, avant : pas d'encadré");

    // ouvrir l'entraînement.
    await geste("#dcv-ouvrir-entrainement", /^Ouvrir l’entraînement pour la 405 \?.*Les listes sont figées maintenant\./);
    await attendreCours(/Entraînement ouvert/, "l'entraînement est ouvert");
    assert.match(await cours(), /30 calculs · la même liste de 40 étoiles pour toute la classe · 20 minutes le jour de l’évaluation/);
    assert.match(await cours(), /0 élève sur 4 s’est entraîné/);
    // (Liste commune : UNE liste, gardée avec l'évaluation, aucune liste par élève.)
    const listes = [JSON.parse(s.lire("SELECT commune FROM evaluations_calcul")[0].commune)];
    assert.equal(listes[0].length, 40, "la liste de 40 est figée sur le serveur");
    assert.equal(new Set(listes[0]).size, 40);
    assert.equal(Number(s.lire("SELECT count(*) AS n FROM evaluations_calcul_eleves")[0].n), 0, "la même pour tous : aucune liste à part");
    const parCle = new Map(ETOILES.map(x => [x.cle, x]));
    listes[0].forEach(cle => assert.ok(parCle.get(cle) && parCle.get(cle).etage <= 8, `${cle} est dans le niveau (CP → 4e)`));
    await sansDebord("entraînement ouvert");
    await photo("2-prof-entrainement-ouvert");

    // l'élève : l'encadré, la liste, une étoile fermée qui s'ouvre.
    const aLui = listes[0].filter(cle => CLASSE["Noah"].gagnees.has(cle)).length;
    const e1 = await noah.attendre(/Entraînement ouvert/, "l'encadré de l'entraînement");
    assert.ok(aLui > 0 && aLui < 40, `Noah a ${aLui} étoiles de la liste`);
    assert.ok(e1.texte.includes(`${aLui} ${aLui > 1 ? "sont" : "est"} à toi`) && e1.texte.includes(`${40 - aLui} sont encore à gagner`), `l'encadré dit ${aLui} à lui et ${40 - aLui} à gagner : « ${e1.texte} »`);
    assert.doesNotMatch(e1.texte, /\d+ (jour|janvier)|dans \d/, "aucune date");
    await noah.photo("3-eleve-encadre");
    await noah.p.evaluate(() => [...document.querySelectorAll("#carte-evaluation button")].find(b => /Ce qui peut tomber/.test(b.innerText)).click());
    await noah.pause(600);
    const liste = await noah.p.evaluate(() => [...document.querySelectorAll(".ev-etoile")].map(b => ({cle: b.dataset.cle, tenue: b.classList.contains("tenue")})));
    assert.deepEqual(liste.map(x => x.cle).sort(), listes[0].slice().sort(), "« Ce qui peut tomber » : les 40 étoiles de la liste");
    assert.equal(liste.filter(x => x.tenue).length, aLui, "celles qu'il a sont marquées");
    await noah.photo("4-eleve-ce-qui-peut-tomber");
    const fermee = liste.find(x => !x.tenue && P.etatEtoile(CLASSE["Noah"].parcours, C, parCle.get(x.cle).module, parCle.get(x.cle).niveau, {aujourdhui: AUJ, palier: 8}).etat === "fermee");
    assert.ok(fermee, "la liste a une étoile fermée sur la carte de Noah");
    await noah.p.evaluate(cle => document.querySelector(`.ev-etoile[data-cle="${cle}"]`).click(), fermee.cle);
    await noah.pause(600);
    const panneau = await noah.visible();
    assert.match(panneau, /Elle est dans ton évaluation : elle est ouverte pour toi\./, "le panneau de l'étoile fermée");
    assert.match(panneau, /Je tente/);
    assert.match(panneau, /J’apprends/);
    await noah.photo("5-eleve-etoile-ouverte");
    // (La page rechargée : l'encadré revient tout seul.)
    await noah.p.goto(origine + "/outils/calcul_mental/defi_calcul_modules.html?test");
    for (let i = 0; i < 30; i += 1) await noah.pause(100);
    await noah.attendre(/Entraînement ouvert/, "l'encadré après rechargement");

    // l'entraînement : 30 calculs, un sur cinq laissé.
    const avant = s.lire(`SELECT revision, donnees FROM progressions WHERE eleve_id = ${s.eleves["Noah"].id}`)[0];
    // (Relecture Codex, 7 : la page rechargée au 4e calcul, « Je reprends » REPREND ce passage — pas un neuf.)
    await noah.commencer();
    assert.equal(await noah.jouer(n => n % 5 !== 4, 3), 3);
    await noah.recharger();
    const e1b = await noah.attendre(/Je reprends/, "« Je reprends » après le rechargement");
    assert.match(e1b.texte, /calcul 4 sur 30/);
    await noah.commencer();
    assert.match(await noah.visible(), /Calcul 4 sur 30/, "il reprend au 4e calcul");
    assert.equal(Number(s.lire("SELECT count(*) AS n FROM evaluations_calcul_passages")[0].n), 1, "le même passage, pas un nouveau");
    const faits = 3 + await noah.jouer(n => (n + 3) % 5 !== 4);
    assert.equal(faits, 30, "30 calculs posés");
    const bilan = await noah.visible();
    assert.match(bilan, /Entraînement terminé/);
    const p1 = s.lire("SELECT id, rang, justes, repondues, total FROM evaluations_calcul_passages")[0];
    assert.equal(Number(p1.repondues), 30, "les 30 réponses sont arrivées");
    assert.ok(Number(p1.rang) >= 1, "un entraînement");
    assert.ok(Number(p1.justes) <= 24 && Number(p1.justes) >= 15, `${p1.justes} justes`);
    assert.ok(bilan.includes(`${p1.justes} / 30`), `l'écran dit le score du serveur (${p1.justes} / 30)`);
    const r1 = s.lire(`SELECT numero, cle, texte, reponse, attendu, juste FROM evaluations_calcul_reponses WHERE passage_id = ${p1.id} ORDER BY numero`);
    assert.deepEqual(r1.map(r => Number(r.numero)), Array.from({length: 30}, (_, i) => i + 1), "dans l'ordre");
    r1.forEach(r => { assert.ok(listes[0].includes(r.cle), `${r.cle} est dans la liste`); assert.ok(r.texte && r.attendu, "le calcul posé et la réponse attendue sont gardés"); });
    assert.equal(r1.filter(r => Number(r.juste)).length, Number(p1.justes));
    assert.deepEqual(noah.refus, [], "aucun envoi refusé");
    const apres = s.lire(`SELECT revision, donnees FROM progressions WHERE eleve_id = ${s.eleves["Noah"].id}`)[0];
    assert.deepEqual(JSON.parse(apres.donnees).modules, JSON.parse(avant.donnees).modules, "l'entraînement ne touche pas à ses étoiles");
    // (Lot « l'évaluation dans la séance » : l'entraînement s'est joué dans la séance du jour — ouverte, son temps compté, pas finie.)
    const seanceNoah = JSON.parse(apres.donnees).seance;
    assert.equal(seanceNoah.p[0], 1, "l'entraînement a ouvert la séance du jour");
    assert.ok(seanceNoah.j[4] >= 20 && seanceNoah.j[4] < 300, `le temps de l'entraînement compte dans la séance (${seanceNoah.j[4]} s)`);
    assert.doesNotMatch(bilan, /Séance terminée/);
    await noah.photo("6-eleve-fin-entrainement");
    await attendreCours(new RegExp(`Noah 1 entraînement ${p1.justes} sur 30 · ${p1.justes} sur 30 40 étoiles`), "l'entraînement de Noah arrive chez le professeur, avec son score");
    assert.match(await cours(), /1 élève sur 4 s’est entraîné/);
    await photo("7-prof-apres-entrainement");

    // lancer l'évaluation.
    await geste("#dcv-lancer", /^Lancer l’évaluation pour la 405 maintenant \?/);
    await attendreCours(/Évaluation lancée.*0 sur 4 a commencé/, "l'évaluation est lancée");
    await noah.p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(b => b.getClientRects().length && /La carte|Continuer/.test(b.innerText)); if (b) b.click(); });
    const e2 = await noah.attendre(/Ton professeur vient de la lancer/, "l'encadré du jour de l'évaluation");
    assert.match(e2.texte, /30 calculs · 20 minutes · un seul passage · sans aide\./);
    assert.match(e2.texte, /Je commence/);
    assert.equal(await noah.p.evaluate(() => document.getElementById("ecran-carte").classList.contains("ev-officielle")), false, "évaluation lancée, pas commencée : il garde sa carte (décision du 18/12)");
    await noah.photo("8-eleve-jour-j");
    const ines = await ouvrirEleve(nav, origine, s, "Inès", {width: 1366, height: 657});
    await ines.attendre(/Ton professeur vient de la lancer/, "l'encadré d'Inès");
    await ines.photo("9-eleve-jour-j-ordinateur");
    // (Relecture Codex, 1 : le chrono descend tout seul, sans que l'élève réponde.)
    await noah.commencer();
    assert.equal(await noah.p.evaluate(() => document.getElementById("ecran-carte").classList.contains("ev-officielle")), true, "pendant son passage, la carte est fermée pour lui");
    const t0 = await noah.chrono();
    for (let i = 0; i < 6; i += 1) await noah.pause(1000);
    const t1 = await noah.chrono();
    assert.ok(t0 <= 1200 && t0 > 1100, `le chrono part de 20 minutes (${t0} s)`);
    assert.ok(t0 - t1 >= 5 && t0 - t1 <= 8, `six secondes sans répondre : le chrono a descendu de ${t0 - t1} s`);
    // (Lot « l'évaluation dans la séance » : il prend son temps — 25 secondes par calcul, les 10 minutes de la séance passent PENDANT son passage, et il finit ses 30 calculs.)
    let posesNoah = 0;
    for (; posesNoah < 27; posesNoah += 1) { if (!await noah.repondre(posesNoah % 6 !== 5)) break; await noah.pause(25000); }
    // (Relecture Codex du lot « séance » : la page rechargée au 28e calcul, ses 10 minutes déjà passées — la séance est toujours ouverte, « Je reprends » la continue, le temps repart.)
    await noah.recharger();
    await noah.attendre(/Je reprends/, "« Je reprends » après le rechargement pendant l'évaluation");
    await noah.commencer();
    for (; posesNoah < 40; posesNoah += 1) { if (!await noah.repondre(posesNoah % 6 !== 5)) break; await noah.pause(25000); }
    for (let i = 0; i < 5; i += 1) await noah.pause(1000);
    assert.equal(posesNoah, 30, "la séance finie ne coupe pas le passage : 30 calculs posés");
    const finNoah = await noah.visible();
    assert.match(finNoah, /Évaluation terminée/);
    assert.match(finNoah, /Ton professeur a ton résultat\./, "tout est arrivé : il peut le lire");
    // (Décisions de Gwenaël du 18/12 : le score tout de suite, le corrigé après la fermeture ; sa carte est rouverte.)
    assert.doesNotMatch(finNoah, /Tes erreurs|Mes \d erreurs|Encore un|La bonne/, "pas de corrigé tant que l'évaluation n'est pas fermée");
    assert.match(finNoah, /Tu verras tes erreurs quand ton professeur aura fermé l’évaluation\./);
    assert.equal(await noah.p.evaluate(() => document.getElementById("corrections").childElementCount), 0, "aucune correction à l'écran");
    await noah.photo("8b-eleve-fin-evaluation");
    await noah.p.evaluate(() => { const b = [...document.querySelectorAll("#result button")].find(b => b.getClientRects().length && /Continuer/.test(b.innerText)); b.click(); });
    // (Lot « l'évaluation dans la séance » : ses 10 minutes sont passées — la séance est finie et comptée, « Continuer » le dit.)
    await noah.pause(400);
    const finSeance = await noah.visible();
    assert.match(finSeance, /Séance terminée/, "après le passage, la séance du jour est finie");
    const dit = /Aujourd’hui : (\d+) calculs en (\d+) minutes/.exec(finSeance);
    assert.ok(dit && Number(dit[1]) >= 60 && Number(dit[2]) >= 10 && Number(dit[2]) <= 16, `« Séance terminée » compte les calculs et le temps des deux passages (« ${dit ? dit[0] : finSeance.slice(0, 200)} »)`);
    await noah.photo("8c-eleve-seance-terminee");
    // (Codex B4 : la page relit le serveur — « Séance terminée » reste à l'écran.)
    for (let i = 0; i < 25; i += 1) await noah.pause(1000);
    assert.match(await noah.visible(), /Séance terminée/, "le bilan de l'évaluation ne revient pas par-dessus");
    const gardeNoah = JSON.parse(s.lire(`SELECT donnees FROM progressions WHERE eleve_id = ${s.eleves["Noah"].id}`)[0].donnees);
    assert.equal(gardeNoah.seance.p[0], 0, "la séance est fermée sur le serveur");
    assert.equal(gardeNoah.seances.filter(j => j === AUJ).length, 1, "une séance comptée aujourd'hui");
    assert.deepEqual(gardeNoah.modules, JSON.parse(avant.donnees).modules, "l'évaluation ne touche toujours pas à ses étoiles");
    await noah.p.evaluate(() => { const b = [...document.querySelectorAll("#result button")].find(b => b.getClientRects().length && /À demain/.test(b.innerText)); b.click(); });
    const e2b = await noah.attendre(/Ton évaluation est terminée/, "l'encadré après son passage");
    assert.match(e2b.texte, /\d+ sur 30 Ton professeur a ton résultat\. Tu verras tes erreurs quand ton professeur aura fermé l’évaluation\.$/);
    assert.equal(await noah.p.evaluate(() => document.getElementById("ecran-carte").classList.contains("ev-officielle")), false, "son passage fini : sa carte est rouverte");
    const recuNoah = await noah.p.evaluate(async code => (await (await fetch("https://suivi.mathsgo.re/api/evaluation-calcul.php", {method: "POST", headers: {"Content-Type": "text/plain;charset=UTF-8"}, body: JSON.stringify({code})})).json()), s.eleves["Noah"].code);
    assert.deepEqual(recuNoah.evaluation.erreurs.filter(x => x.passage === recuNoah.evaluation.passages.find(p => p.sorte === "officielle").id), [], "le serveur ne donne pas le corrigé de l'officielle avant la fermeture");
    // (Relecture Codex, 3 : le wifi tombe au 6e calcul, Inès continue, puis recharge la page.
    // Ses trois réponses restent dans l'onglet et partent quand elle reprend.)
    await ines.commencer();
    assert.equal(await ines.jouer(() => true, 5), 5);
    const idInes = s.eleves["Inès"].id;
    const recuesInes = () => Number(s.lire(`SELECT repondues FROM evaluations_calcul_passages WHERE rang = 0 AND eleve_id = ${idInes}`)[0].repondues);
    assert.equal(recuesInes(), 5, "cinq réponses arrivées");
    ines.reseau.coupe = true;
    assert.equal(await ines.jouer(() => true, 3), 3);
    assert.equal(recuesInes(), 5, "réseau coupé : les trois suivantes ne sont pas arrivées");
    const gardees = await ines.p.evaluate(() => Object.keys(sessionStorage).filter(c => c.startsWith("mathsgo-defi-calcul-evaluation-file")).map(c => sessionStorage.getItem(c)));
    assert.equal(gardees.length, 1, "une file, celle de ce passage");
    assert.equal(JSON.parse(gardees[0]).file.length, 3, "elles attendent dans l'onglet");
    await ines.recharger();
    ines.reseau.coupe = false;
    await ines.attendre(/Je reprends/, "« Je reprends » après la coupure et le rechargement");
    await ines.commencer();
    assert.match(await ines.visible(), /Calcul 9 sur 30/, "elle reprend au 9e calcul, pas au 6e");
    for (let i = 0; i < 40 && recuesInes() < 8; i += 1) await ines.pause(500);
    assert.equal(recuesInes(), 8, "les trois réponses gardées sont arrivées");
    assert.equal(await ines.jouer(() => true), 22);
    assert.match(await ines.visible(), /Ton professeur a ton résultat\./);
    assert.deepEqual(await ines.p.evaluate(() => Object.keys(sessionStorage).filter(c => c.startsWith("mathsgo-defi-calcul-evaluation-file")).map(c => sessionStorage.getItem(c))), [], "plus rien en attente dans l'onglet");
    const officielles = s.lire("SELECT id, eleve_id, justes, repondues FROM evaluations_calcul_passages WHERE rang = 0 ORDER BY eleve_id");
    assert.deepEqual(officielles.map(o => Number(o.eleve_id)), [s.eleves["Inès"].id, s.eleves["Noah"].id].sort((a, b) => a - b), "un passage chacun");
    officielles.forEach(o => assert.equal(Number(o.repondues), 30));
    const poses = officielles.map(o => s.lire(`SELECT cle, texte FROM evaluations_calcul_reponses WHERE passage_id = ${o.id} ORDER BY numero`));
    assert.deepEqual(poses[0].map(r => r.cle).sort(), poses[1].map(r => r.cle).sort(), "les mêmes étoiles pour les deux");
    assert.ok(poses[0].filter((r, i) => r.cle !== poses[1][i].cle).length >= 20, "dans un ordre différent pour chacun (décision du 18/12)");
    assert.ok(poses[0].filter((r, i) => r.texte !== poses[1][i].texte).length >= 15, "d'autres nombres pour chacun");
    assert.deepEqual(noah.refus.concat(ines.refus), [], "aucun envoi refusé");
    await attendreCours(/2 sur 4 ont commencé · 2 ont fini/, "les deux passages arrivent chez le professeur");
    const scoreNoah = officielles.find(o => Number(o.eleve_id) === s.eleves["Noah"].id).justes;
    assert.match(await cours(), new RegExp(`Noah 1 entraînement ${p1.justes} sur 30 · ${p1.justes} sur 30 ${scoreNoah} sur 30`));
    assert.match(await cours(), /Zoé aucun entraînement pas commencé/);
    assert.match(await cours(), /Inès aucun entraînement \d+ sur 30 /, "Inès : les 30 réponses, coupure comprise");
    await sansDebord("évaluation lancée");
    await photo("10-prof-evaluation-lancee");

    // Lot 4 : le tableau à projeter — les chiffres de la classe, AUCUN prénom
    // sans un clic ; le classement se demande et se cache.
    const tableau = async () => net(await page.evaluate(() => document.getElementById("dcv-tableau").innerText));
    const photoTableau = async nom => { if (SORTIE) await page.screenshot({path: path.join(SORTIE, `evaluation-ecrans-${nom}.png`)}); };
    await page.click("#dcv-projeter");
    await page.waitForFunction(() => document.getElementById("dcv-tableau").open, null, {timeout: 10000});
    let vu = await tableau();
    assert.match(vu, /en cours/);
    assert.match(vu, /2 sur 4 ont fini/);
    assert.match(vu, /\d+ % de réponses justes dans la classe/);
    assert.match(vu, /Les scores sur 30/);
    assert.doesNotMatch(vu, /Noah|Inès|Tom|Zoé/, "tableau projeté : aucun prénom sans un clic");
    assert.doesNotMatch(vu, /moyenne/, "pas de moyenne tant que l'évaluation n'est pas fermée");
    await photoTableau("20-tableau-pendant");
    await page.click("#dcv-tab-8");
    vu = await tableau();
    const scoreInes = officielles.find(o => Number(o.eleve_id) === s.eleves["Inès"].id).justes;
    if (scoreInes === scoreNoah) assert.match(vu, /Pas encore assez d’élèves ont fini/, "deux ex æquo sur deux : personne n'est montré");
    else {
      // Deux élèves ont fini : un seul est montré (jamais plus de la moitié, personne ne se lit « dernier »).
      assert.match(vu, new RegExp(`1er ${scoreInes > scoreNoah ? "Inès" : "Noah"} ${Math.max(scoreInes, scoreNoah)} sur 30`));
      assert.doesNotMatch(vu, new RegExp(scoreInes > scoreNoah ? "Noah" : "Inès"), "le moins bon des deux n'est pas affiché");
    }
    await photoTableau("21-tableau-classement");
    await page.click("#dcv-tab-cacher");
    assert.doesNotMatch(await tableau(), /Noah|Inès/, "« Cacher le classement » : plus un prénom");
    await page.click("#dcv-tab-quitter");
    assert.equal(await page.evaluate(() => document.getElementById("dcv-tableau").open), false);
    assert.equal(await page.evaluate(() => document.getElementById("dcv-tableau").childElementCount), 0, "tableau quitté : il est vidé");

    // fermer, le fichier, effacer.
    await geste("#dcv-fermer", /^Fermer l’évaluation maintenant \?/);
    await page.waitForFunction(() => Boolean(document.getElementById("dcv-fichier")), null, {timeout: 20000});

    // Lot 4 : les résultats du professeur — la grille élèves × étoiles, les
    // erreurs d'un élève, les groupes de besoin ; chaque étoile s'ouvre.
    await page.click("#dcv-resultats-voir");
    await page.waitForFunction(() => Boolean(document.querySelector("#dc-eval-resultats .dcv-grille")), null, {timeout: 20000});
    const grille = await page.evaluate(() => [...document.querySelectorAll("#dc-eval-resultats .dcv-grille tr")].map(tr => ({
      nom: tr.querySelector(".g-nom") ? tr.querySelector(".g-nom").innerText.trim() : "", justes: tr.querySelectorAll(".g-juste").length, faux: tr.querySelectorAll(".g-faux").length,
      texte: tr.innerText.replace(/\s+/g, " ").trim()})));
    const ligneNoah = grille.find(l => l.nom === "Noah");
    assert.equal(ligneNoah.justes + ligneNoah.faux, 30, "Noah : une case par étoile posée");
    assert.equal(ligneNoah.justes, scoreNoah, "ses ✓ sont son score");
    assert.match(ligneNoah.texte, new RegExp(`Noah jaune ${scoreNoah} sur 30 · ${Math.round(100 * scoreNoah / 30)} %`));
    assert.match(grille.find(l => l.nom === "Zoé").texte, /^Zoé — pas faite/, "rien reçu : pas de ceinture");
    // (Lot « temps et ceinture » : à côté du score, la ceinture du tableau de la classe.)
    assert.match(grille.find(l => l.nom === "Inès").texte, /^Inès violette \d+ sur 30/);
    assert.equal(await page.evaluate(() => document.querySelectorAll("#dc-eval-resultats .g-ceinture svg").length), 3, "une ceinture dessinée par élève qui a commencé");
    assert.match(grille.find(l => l.nom === "Réussite").texte, /\d+ %/);
    // (Relecture Codex : Noah change de ceinture sur son appareil, page ouverte — « Actualiser » montre la nouvelle.)
    const actualiser = async (motif, quoi) => {
      await page.evaluate(() => [...document.querySelectorAll("#dc-eval-resultats button")].find(b => b.innerText.trim() === "Actualiser").click());
      await page.waitForFunction(m => [...document.querySelectorAll("#dc-eval-resultats .dcv-grille tr")].some(tr => tr.innerText.replace(/\s+/g, " ").trim().startsWith(m)), motif, {timeout: 20000}).catch(() => assert.fail(quoi));
    };
    const idDeNoah = s.eleves["Noah"].id;
    s.lire(`CREATE TABLE garde_noah AS SELECT donnees FROM progressions WHERE eleve_id = ${idDeNoah}`);
    s.lire(`UPDATE progressions SET donnees = (SELECT donnees FROM progressions WHERE eleve_id = ${s.eleves["Inès"].id}) WHERE eleve_id = ${idDeNoah}`);
    await actualiser("Noah violette", "la ceinture du moment après « Actualiser »");
    s.lire(`UPDATE progressions SET donnees = (SELECT donnees FROM garde_noah) WHERE eleve_id = ${idDeNoah}`);
    s.lire("DROP TABLE garde_noah");
    await actualiser("Noah jaune", "sa ceinture d'avant revenue");
    const resultats = async () => net(await page.evaluate(() => document.getElementById("dc-eval-resultats").innerText));
    assert.match(await resultats(), /2 élèves sur 4 · moyenne [\d,]+ sur 30 · médiane [\d,]+ · de \d+ à \d+ · \d+ % de réponses justes parmi les réponses données/);
    assert.match(await resultats(), /Groupes de besoin/);
    const liens = await page.evaluate(() => [...document.querySelectorAll("#dc-eval-resultats .dcv-grille th a")].map(a => ({href: a.getAttribute("href"), cible: a.target, titre: a.title})));
    assert.equal(liens.length, 30, "30 colonnes, une par étoile posée");
    assert.ok(liens.every(l => /\?prof=1&module=[^&]+&niveau=\d+$/.test(l.href) && l.cible === "_blank" && l.titre.length > 10), "chaque numéro de colonne ouvre son étoile en mode professeur");
    await page.evaluate(() => [...document.querySelectorAll("#dc-eval-resultats .g-prenom")].find(b => b.innerText.trim() === "Noah").click());
    const erreursNoah = await page.evaluate(() => ({titre: document.querySelector("#dcv-erreurs b").innerText, lignes: document.querySelectorAll("#dcv-erreurs li").length, liens: document.querySelectorAll("#dcv-erreurs li a").length}));
    assert.equal(erreursNoah.lignes, 30 - scoreNoah, "un prénom ouvre ses erreurs, toutes");
    assert.equal(erreursNoah.liens, 30 - scoreNoah, "chacune avec le lien de son étoile");
    const groupes = await page.evaluate(() => [...document.querySelectorAll("#dc-eval-resultats .dcv-groupes li")].map(li => ({n: Number((li.innerText.match(/ratée par (\d+)\sélève/) || [])[1]), qui: li.querySelector(".g-qui").innerText, ouvrir: Boolean([...li.querySelectorAll("a")].find(a => /Ouvrir l’étoile/.test(a.innerText)))})));
    assert.ok(groupes.length > 0 && groupes.every(g => g.ouvrir && g.n === g.qui.split(", ").length), `groupes de besoin : les prénoms, et « Ouvrir l’étoile » (${JSON.stringify(groupes.slice(0, 4))})`);
    assert.deepEqual(groupes.map(g => g.n), groupes.map(g => g.n).slice().sort((a, b) => b - a), "les étoiles les plus ratées d'abord");
    await sansDebord("résultats");
    await photo("22-prof-resultats");
    // Le tableau, après la fermeture : la moyenne et les étoiles les plus ratées, toujours sans prénom.
    await page.click("#dcv-projeter");
    vu = await tableau();
    assert.match(vu, /terminée/);
    assert.match(vu, /[\d,]+ sur 30 : la moyenne de la classe/);
    assert.match(vu, /Les étoiles les plus ratées/);
    assert.doesNotMatch(vu, /Noah|Inès|Tom|Zoé/);
    await photoTableau("23-tableau-apres");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.getElementById("dcv-tableau").open && !document.getElementById("dcv-tableau").childElementCount, null, {timeout: 5000});
    await page.evaluate(() => [...document.querySelectorAll("#dc-eval-resultats button")].find(b => /Cacher les résultats/.test(b.innerText)).click());
    assert.equal(await page.evaluate(() => document.getElementById("dc-eval-resultats").childElementCount), 0);
    // (Relecture Codex du lot 4 : un autre onglet de la classe — plus un résultat ni un classement dans la page.)
    await page.click("#dcv-resultats-voir");
    await page.waitForFunction(() => Boolean(document.querySelector("#dc-eval-resultats .dcv-grille")), null, {timeout: 20000});
    await page.click("#dcv-projeter");
    await page.click("#dcv-tab-8");
    await page.evaluate(() => document.querySelector('[data-appli="defi-tables"]:not(#bouton-applis)').click());
    await page.waitForFunction(() => document.getElementById("dc-eval").hidden, null, {timeout: 60000});
    assert.equal(await page.evaluate(() => document.getElementById("dc-eval-resultats").childElementCount), 0, "résultats partis avec l'onglet");
    assert.equal(await page.evaluate(() => document.getElementById("dcv-tableau").open || document.getElementById("dcv-tableau").childElementCount > 0), false, "tableau fermé et vidé");
    await page.evaluate(() => document.querySelector('[data-appli="defi-calcul"]:not(#bouton-applis)').click());
    await page.waitForFunction(() => !document.getElementById("dc-eval").hidden, null, {timeout: 60000});
    await page.evaluate(() => { const c = document.getElementById("dc-eval"); c.open = true; c.dispatchEvent(new Event("toggle")); });
    await page.waitForFunction(() => Boolean(document.getElementById("dcv-fichier")), null, {timeout: 20000});
    assert.equal(await page.evaluate(() => document.getElementById("dc-eval-resultats").childElementCount), 0, "revenu : les résultats se redemandent");
    // (Deuxième relecture Codex : la vue « Élèves » aussi — l'onglet de l'appli ne change pas, la vue oui.)
    await page.click("#dcv-resultats-voir");
    await page.waitForFunction(() => Boolean(document.querySelector("#dc-eval-resultats .dcv-grille")), null, {timeout: 20000});
    await page.evaluate(() => document.getElementById("onglet-eleves").click());
    await page.waitForFunction(() => !document.getElementById("vue-eleves").hidden, null, {timeout: 20000});
    assert.equal(await page.evaluate(() => document.getElementById("dc-eval-resultats").childElementCount), 0, "résultats partis avec la vue Élèves");
    await page.evaluate(() => document.querySelector('[data-appli="defi-calcul"]:not(#bouton-applis)').click());
    await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && !document.getElementById("dc-eval").hidden, null, {timeout: 60000});
    await page.evaluate(() => { const c = document.getElementById("dc-eval"); c.open = true; c.dispatchEvent(new Event("toggle")); });
    await page.waitForFunction(() => Boolean(document.getElementById("dcv-fichier")), null, {timeout: 20000});
    const [fichier] = await Promise.all([page.waitForEvent("download", {timeout: 20000}), page.click("#dcv-fichier")]);
    const chemin = path.join(os.tmpdir(), `evaluation-ecrans-${process.pid}.csv`);
    await fichier.saveAs(chemin);
    const csv = fs.readFileSync(chemin, "utf8");
    fs.rmSync(chemin, {force: true});
    assert.match(fichier.suggestedFilename(), /^evaluation-calcul-405-.*\.csv$/);
    const lignes = csv.replace(/^\ufeff/, "").trim().split("\r\n");
    assert.equal(lignes[0], "Élève;Passage;Score;Sur;État;N°;Étoile;Nom de l’étoile;Calcul;Réponse;Attendu;Juste;Secondes");
    assert.equal(lignes.filter(l => /^Noah;Évaluation;;;;\d+;/.test(l)).length, 30, "Noah : une ligne par calcul de l'évaluation");
    assert.equal(lignes.filter(l => /^Noah;Entraînement 1;;;;\d+;/.test(l)).length, 30, "et de son entraînement");
    assert.ok(lignes.includes(`Noah;Évaluation;${scoreNoah};30;fini;;;;;;;;`), "son score");
    assert.ok(lignes.includes("Zoé;aucun passage;;;;;;;;;;;"));
    lignes.slice(1).forEach(l => l.split(";").forEach(champ => assert.doesNotMatch(champ, /^"?[=+@]|^"?-\d|^"?\d+\/\d+"?$/, `ni formule ni date : ${champ}`)));
    await photo("11-prof-fermee");
    await noah.p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(b => b.getClientRects().length && /Continuer/.test(b.innerText)); if (b) b.click(); });
    // Fermée à l'instant : pas encore de corrigé (deux minutes, le temps d'une fermeture par erreur).
    await noah.attendre(null, "fermée à l'instant : l'encadré disparaît");
    s.lire("UPDATE evaluations_calcul SET fermee_le = fermee_le - 130");
    // Fermée : le corrigé arrive. Son score, « Mes 5 erreurs », et chaque étoile ratée s'ouvre.
    const e2c = await noah.attendre(/Terminée/, "l'encadré du corrigé, après la fermeture");
    assert.match(e2c.texte, new RegExp(`Terminée ${scoreNoah} sur 30 Mes 5 erreurs( Je fais le point sur mes étoiles)?$`)); // (lot « Je fais le point » : le petit lien dessous)
    assert.equal(await noah.p.evaluate(() => document.getElementById("ecran-carte").classList.contains("ev-officielle")), false, "sa carte est ouverte");
    await noah.photo("12-eleve-apres");
    await noah.p.evaluate(() => document.querySelector("#carte-evaluation .primary").click());
    await noah.pause(500);
    const mesErreurs = await noah.visible();
    assert.match(mesErreurs, /Mes 5 erreurs/);
    assert.equal(await noah.p.evaluate(() => document.querySelectorAll("#evaluation-corps .ev-erreur").length), 5, "une ligne par calcul raté");
    assert.match(mesErreurs, /Tu n’as pas répondu · La bonne réponse : \S/, "ce qu'il a répondu, et la bonne réponse");
    await noah.photo("12b-eleve-mes-erreurs");
    await noah.p.evaluate(() => document.querySelector("#evaluation-corps .ev-erreur").click());
    await noah.pause(500);
    assert.match(await noah.visible(), /J’apprends|Je tente|Je m’entraîne/, "l'étoile ratée s'ouvre pour la retravailler");
    await noah.photo("12c-eleve-etoile-a-retravailler");
    // Zoé n'a pas passé l'évaluation : pas de corrigé pour elle.
    const recuZoe = await noah.p.evaluate(async code => (await (await fetch("https://suivi.mathsgo.re/api/evaluation-calcul.php", {method: "POST", headers: {"Content-Type": "text/plain;charset=UTF-8"}, body: JSON.stringify({code})})).json()), s.eleves["Zoé"].code);
    assert.deepEqual([recuZoe.evaluation, recuZoe.corrige], [null, null], "rien pour un élève qui ne l'a pas passée");
    await noah.recharger();
    await noah.attendre(/Terminée/, "après rechargement, le corrigé est toujours là");
    await geste("#dcv-effacer", /^Effacer « Évaluation » \?/);
    await page.waitForFunction(() => !document.getElementById("dcv-fichier"), null, {timeout: 20000});
    await noah.attendre(null, "évaluation effacée : l'encadré disparaît");
    const reste = s.lire("SELECT (SELECT count(*) FROM evaluations_calcul) a, (SELECT count(*) FROM evaluations_calcul_eleves) b, (SELECT count(*) FROM evaluations_calcul_passages) c, (SELECT count(*) FROM evaluations_calcul_reponses) d")[0];
    assert.deepEqual([reste.a, reste.b, reste.c, reste.d].map(Number), [0, 0, 0, 0], "effacée : il ne reste rien sur le serveur");

    // ----- Relecture Codex, 4 et 8 : « Liste de chacun », « Seulement ses étoiles » -----
    // Tom a 3 étoiles : 6 calculs (chaque étoile deux fois au plus), et son score se lit « sur 6 ».
    await page.waitForFunction(() => Boolean(document.getElementById("dcv-ouvrir-officielle")), null, {timeout: 20000});
    await page.click('#dc-eval .dc-paliers-choix button[data-liste="chacun"]');
    await page.click('#dc-eval .dc-paliers-choix button[data-sorte="etoiles"]');
    await page.waitForTimeout(300);
    // (Relecture Codex : Tom n'aura que 6 calculs — le temps par calcul annoncé n'est pas le sien, et c'est dit.)
    assert.match(await carte(), /Le jour de l’évaluation : 30 calculs,.*soit 40 secondes par calcul · 1 élève a moins de calculs : plus de temps par calcul/);
    await page.selectOption("#dcv-minutes", "0");
    assert.doesNotMatch(await carte(), /plus de temps par calcul/, "sans limite de temps : rien à dire");
    await page.selectOption("#dcv-minutes", "20");
    await photo("14b-prof-temps-liste-de-chacun");
    await geste("#dcv-ouvrir-officielle", /^Lancer l’évaluation pour la 405 tout de suite, sans entraînement \?.*1 élève sans étoile n’aura pas de liste\./);
    await attendreCours(/Évaluation lancée.*une liste par élève/, "la seconde évaluation est lancée");
    const idTom = s.eleves["Tom"].id;
    assert.equal(JSON.parse(s.lire(`SELECT liste FROM evaluations_calcul_eleves WHERE eleve_id = ${idTom}`)[0].liste).length, 3, "la liste de Tom : ses 3 étoiles");
    const tom = await ouvrirEleve(nav, origine, s, "Tom", {width: 360, height: 740});
    const e3 = await tom.attendre(/Ton professeur vient de la lancer/, "l'encadré de Tom");
    assert.match(e3.texte, /6 calculs · 20 minutes/, "six calculs annoncés");
    assert.equal(await tom.passer(() => true), 6, "six calculs posés");
    const finTom = await tom.visible();
    assert.match(finTom, /\d \/ 6 Évaluation terminée/, "son score sur 6");
    assert.match(finTom, /Ton professeur a ton résultat\./);
    await tom.photo("13-eleve-liste-courte");
    const pTom = s.lire(`SELECT justes, repondues, total FROM evaluations_calcul_passages WHERE eleve_id = ${idTom}`)[0];
    assert.deepEqual([Number(pTom.repondues), Number(pTom.total)], [6, 6], "le serveur attend 6 calculs, pas 30");
    await attendreCours(new RegExp(`Tom aucun entraînement ${pTom.justes} sur 6 ↺`), "chez le professeur : sur 6, fini (pas « arrêtée »)");
    // (Deuxième relecture Codex, B : une réponse reste dans l'onglet, wifi coupé, puis le temps
    // de l'évaluation finit avant le rechargement. L'encadré ne dit PAS « Ton professeur a ton résultat ».)
    await ines.recharger();
    await ines.attendre(/Ton professeur vient de la lancer/, "Inès voit la seconde évaluation");
    await ines.commencer();
    assert.equal(await ines.jouer(() => true, 2), 2);
    ines.reseau.coupe = true;
    assert.equal(await ines.jouer(() => true, 1), 1);
    s.lire(`UPDATE evaluations_calcul_passages SET debut = debut - 1260 WHERE rang = 0 AND eleve_id = ${idInes}`);
    await ines.recharger();
    ines.reseau.coupe = false;
    const e4 = await ines.attendre(/Ton évaluation est terminée/, "le temps d'Inès est fini");
    assert.match(e4.texte, /2 sur 30 Une de tes réponses n’est pas arrivée\. Préviens ton professeur\. Tu verras/, "l'encadré dit qu'une réponse manque");
    // (Troisième relecture Codex, 1 : sur un autre appareil, qui ne sait rien de la réponse restée, pas de « Ton professeur a ton résultat ».)
    const ines2 = await ouvrirEleve(nav, origine, s, "Inès", {width: 390, height: 664});
    const e5 = await ines2.attendre(/Ton évaluation est terminée/, "Inès sur un autre appareil");
    assert.match(e5.texte, /2 sur 30 Ton professeur a reçu 2 réponses sur 30\. Tu verras/);
    assert.doesNotMatch(e5.texte, /Ton professeur a ton résultat/);
    await ines2.ctx.close();
    assert.doesNotMatch(e4.texte, /Ton professeur a ton résultat/);
    await ines.photo("13b-eleve-reponse-pas-arrivee");
    // Ana arrive dans la classe après l'ouverture : pas de liste. Avec « Seulement ses étoiles », rien à lui donner — c'est dit.
    const ajoutee = await s.api({action: "eleves.ajouter", classe_id: s.classe, nombre: 1}, s.jeton);
    const idAna = ajoutee.eleves[0].id;
    await s.api({action: "eleves.nommer", eleve_id: idAna, prenom: "Ana", initiale: ""}, s.jeton);
    await attendreCours(/Ana aucun entraînement pas de liste Lui faire une liste/, "Ana apparaît, sans liste, avec son bouton");
    await page.click(`.dcv-eleve[data-eleve="${idAna}"] .c-geste button`);
    await page.waitForFunction(() => /Aucune étoile à mettre dans la liste/.test(document.getElementById("message-dc-eval").textContent), null, {timeout: 10000});
    assert.equal(Number(s.lire(`SELECT count(*) AS n FROM evaluations_calcul_eleves WHERE eleve_id = ${idAna}`)[0].n), 0);
    await photo("14-prof-liste-courte");
    await geste("#dcv-fermer", /^Fermer l’évaluation maintenant \?/);
    await page.waitForFunction(() => Boolean(document.getElementById("dcv-effacer")), null, {timeout: 20000});
    await geste("#dcv-effacer", /^Effacer « Évaluation » \?/);
    await page.waitForFunction(() => !document.getElementById("dcv-fichier") && Boolean(document.getElementById("dcv-ouvrir-entrainement")), null, {timeout: 20000});
    // Avec « Le niveau + ses étoiles en plus » : « Lui faire une liste » demande, puis la liste d'Ana est sur le serveur.
    await page.click('#dc-eval .dc-paliers-choix button[data-sorte="niveauPlus"]');
    await page.waitForTimeout(300);
    await geste("#dcv-ouvrir-entrainement", /^Ouvrir l’entraînement pour la 405 \?/);
    await attendreCours(/Entraînement ouvert.*Ana aucun entraînement pas de liste Lui faire une liste/, "la troisième évaluation : Ana n'a pas de liste");
    await geste(`.dcv-eleve[data-eleve="${idAna}"] .c-geste button`, /^Donner une liste pour Ana \?.*Sa liste est tirée maintenant, avec les choix de cette évaluation : 40 étoiles, dont 0 qu’il a déjà\./);
    await attendreCours(/Ana aucun entraînement 40 étoiles/, "Ana a sa liste");
    assert.equal(JSON.parse(s.lire(`SELECT liste FROM evaluations_calcul_eleves WHERE eleve_id = ${idAna}`)[0].liste).length, 40, "40 étoiles sur le serveur");
    await geste("#dcv-fermer", /^Fermer l’entraînement, sans évaluation \?/);
    await page.waitForFunction(() => Boolean(document.getElementById("dcv-effacer")), null, {timeout: 20000});
    assert.deepEqual(tom.erreurs, [], "Tom : aucune erreur de page");
    assert.deepEqual(tom.refus, [], "Tom : aucun envoi refusé");
    assert.deepEqual(erreurs, [], "professeur : aucune erreur de page");
    assert.deepEqual(noah.erreurs.concat(ines.erreurs), [], "élèves : aucune erreur de page");
    console.log(`Lot « évaluation personnalisée, les écrans » (${WEBKIT ? "Safari" : "Chrome"}) : toute la chaîne est verte — ouvrir, s'entraîner, reprendre, lancer, le chrono, une coupure, passer, fermer, fichier, effacer, une liste courte, un élève arrivé après.`);
  } finally {
    await nav.close();
    s.arreter();
    site.close();
  }
};
// (Lot « un seul outil » : la recette tests/defi-calcul-lot-outil-unique.cjs reprend ces outils.)
if (require.main === module) principal().catch(erreur => { console.error(erreur); process.exitCode = 1; });
else module.exports = {CLASSE, CORE, EVAL, ETOILES, SORTIE, WEBKIT, net, servirLeSite, demarrer, phpPresent, ouvrirEleve};
