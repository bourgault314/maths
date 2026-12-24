// Défi calcul, lot V3 « les calculs ratés » (30/11/2026) : la VRAIE page
// « Ma classe », au navigateur, sur une copie du VRAI serveur (PHP, SQLite),
// avec une classe de 12 élèves fabriquée par le VRAI moteur (une semaine de
// « Je tente » et de Mes calculs du jour, des calculs ratés tirés par le
// noyau), à l'ordinateur (1366 × 657) et au téléphone (390 × 844).
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-V3-ecrans.cjs
// Captures : SORTIE=<dossier> node tests/defi-calcul-lot-V3-ecrans.cjs
// « Avant » (pour les planches) : AVANT=<copie du dépôt d'avant le lot>
// sert la page de cette copie, avec la même classe en version 17 (sans ses
// calculs ratés) ; les vérifications du lot ne sont alors pas faites.
// Il faut php dans le PATH ; CHROMIUM_EXECUTABLE_PATH pour un Chrome à soi.
//
// Les écrans NEUFS du lot, chacun : aucune erreur de page, rien ne sort sur
// le côté ;
//   onglet   « Les calculs ratés » : entre « Où en est chacun » et « Qui
//            s'entraîne » ; six étoiles, celle où le plus d'élèves se
//            trompent d'abord ; « Voir les N autres étoiles » ; toucher un
//            prénom ouvre sa fiche ;
//   fiche    la fenêtre de l'élève, onglet Défi calcul : « Ses derniers
//            calculs ratés », jour par jour, 10 puis « Voir les N autres » ;
//            le dernier raté sous une étoile « À surveiller » ;
//   feuille  la fiche imprimée : « Ses derniers calculs ratés », tous.
// Correctif après Codex (30/11) :
//   G2       Malo n'a QUE des calculs ratés (un « Je tente » abandonné après
//            un premier faux) : sa fiche les montre (plus « Rien reçu pour
//            l'instant »), « Imprimer sa fiche » est là, sa feuille aussi, et
//            on l'ouvre en touchant son prénom sur la carte ;
//   G5       un calcul raté daté de demain (l'horloge d'un appareil en
//            avance) n'entre pas dans la carte de la classe.

"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.join(__dirname, "..");
const AVANT = process.env.AVANT || "";
const SERVEUR = path.join(AVANT || RACINE, "_serveur/public");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const C = CORE.carte();
const SORTIE = process.env.SORTIE || "";
const PREFIXE = AVANT ? "avant" : "apres";

// La semaine qui finit aujourd'hui (le serveur de test lit la vraie date).
const AUJ = P.jourLocal();

// ----- la classe fabriquée : 12 élèves, six jours, des étoiles du CE1 et du CE2
function fabriquerClasse() {
  let graine = 11;
  const alea = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
  const PRENOMS = ["Anaïs", "Brice", "Chloé", "Dylan", "Emma", "Farid", "Gaël", "Hina", "Ilan", "Jade", "Kenzo", "Léa"];
  const REUSSITE = [.95, .8, .7, .9, .6, .85, .75, .65, .9, .8, .55, .7];
  // Des étoiles où l'on se trompe (des compléments, des tables, des doubles, des fractions).
  const ETOILES = ["A2-3", "A3-2", "M4-6", "M4-7", "M1-3", "A5-2", "F8-1", "D1-1", "M2-1", "A6-1"].filter(cle => CORE.ORDRE.includes(cle));
  const faux = calcul => {
    const r = calcul.reponse;
    const choix = [r + 1, r - 1, r + 10, r * 10, r - 10].filter(v => v >= 0 && v !== r);
    return CORE.ecrireReponse(calcul, choix[Math.floor(alea() * choix.length)]);
  };
  const sortie = {};
  PRENOMS.forEach((prenom, n) => {
    let p = P.creerParcours();
    for (let d = -6; d <= 0; d += 1) {
      const J = P.ajouterJours(AUJ, d);
      if (alea() < .25) continue;
      for (let k = 0; k < 2; k += 1) {
        const cle = ETOILES[Math.floor(alea() * ETOILES.length)];
        const [module, niveau] = [cle.split("-")[0], Number(cle.split("-")[1])];
        const calculs = CORE.genererTentative(cle, {graine: Math.floor(alea() * 1e9)});
        const reponses = calculs.map(calcul => {
          const juste = alea() < REUSSITE[n];
          if (!juste) {
            const passe = alea() < .12;
            p = P.noterRate(p, {module, niveau, texte: calcul.texte, ecrit: passe ? "" : faux(calcul),
              attendue: CORE.ecrireReponse(calcul, calcul.reponse), activite: alea() < .7 ? P.ACTIVITES.tente : P.ACTIVITES.retour}, {aujourdhui: J});
          }
          return {juste, ms: 2500};
        });
        p = P.appliquerTentative(p, {module, niveau, reponses}, {aujourdhui: J, carte: C}).parcours;
      }
    }
    sortie[prenom] = p;
  });
  // G5 : un calcul raté daté de DEMAIN chez Anaïs (horloge en avance).
  sortie["Anaïs"] = P.noterRate(sortie["Anaïs"], {module: "A2", niveau: 3, texte: "77 + □ = 99", ecrit: "21", attendue: "22", activite: P.ACTIVITES.tente},
    {aujourdhui: P.ajouterJours(AUJ, 1), minute: 600});
  // G2 : Malo n'a que des calculs ratés (rien d'autre n'a été enregistré).
  let malo = P.creerParcours();
  malo = P.noterRate(malo, {module: "A2", niveau: 3, texte: "38 + □ = 100", ecrit: "", attendue: "62", activite: P.ACTIVITES.tente}, {aujourdhui: AUJ, minute: 1438});
  malo = P.noterRate(malo, {module: "A2", niveau: 3, texte: "45 + □ = 100", ecrit: "65", attendue: "55", activite: P.ACTIVITES.tente}, {aujourdhui: AUJ, minute: 1439});
  sortie["Malo"] = malo;
  return sortie;
}

// « Avant » : la même classe, telle qu'une page de version 17 l'aurait gardée.
const enVersion17 = p => { const copie = JSON.parse(JSON.stringify(p)); copie.version = 17; delete copie.rates; return copie; };

async function demarrer(etats) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-v3-"));
  fs.cpSync(SERVEUR, dossier, {recursive: true});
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
  const maj = `${AUJ}T08:00:00.000000Z`;
  const sql = prenoms.map((p, i) => `INSERT INTO progressions (eleve_id, appli, donnees, maj_le, revision, donnees_avant) VALUES (${ids[i]}, 'defi-calcul', '${JSON.stringify(AVANT ? enVersion17(etats[p]) : etats[p]).replace(/'/g, "''")}', '${maj}', 1, NULL);`).join("\n");
  fs.writeFileSync(path.join(dossier, "seed.sql"), sql);
  cp.execFileSync("php", ["-r", `$p=new PDO("sqlite:${base}"); $p->exec(file_get_contents($argv[1]));`, path.join(dossier, "seed.sql")]);
  return {url, connexion, arreter: () => php.kill()};
}

function phpPresent() {
  try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; }
}

(async () => {
  if (!phpPresent()) { console.log("Lot V3 : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const etats = fabriquerClasse();
  const tous = Object.values(etats).flatMap(p => P.ratesDe(p.rates));
  assert.ok(tous.length > 40, `des calculs ratés dans la classe (${tous.length})`);
  const s = await demarrer(etats);
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const capture = async (page, nom, options = {}) => { if (SORTIE) await page.screenshot(Object.assign({path: path.join(SORTIE, `V3-${PREFIXE}-${nom}.png`)}, options)); };
  for (const [format, vp] of [["ordinateur", {width: 1366, height: 657}], ["telephone", {width: 390, height: 844}]]) {
    const ouvrir = async () => {
      const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
      await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
      const page = await ctx.newPage();
      const erreurs = [];
      page.on("pageerror", e => erreurs.push(String(e)));
      await page.goto(s.url + "/prof/index.php");
      await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 13, null, {timeout: 30000});
      await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
      await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && document.querySelectorAll("#tableau tbody tr").length >= 13
        && !document.getElementById("dc-ouest").hidden, null, {timeout: 30000});
      await page.waitForTimeout(800);
      return {ctx, page, erreurs};
    };
    const sansDebord = async (page, quoi) => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, `${format}, ${quoi} : rien ne sort sur le côté`);

    // 1. L'onglet : la carte « Les calculs ratés », entre « Où en est chacun » et « Qui s'entraîne ».
    let {ctx, page, erreurs} = await ouvrir();
    await page.evaluate(() => document.getElementById("dc-ouest").scrollIntoView({block: "start"}));
    await page.waitForTimeout(300);
    if (!AVANT) {
      const lu = await page.evaluate(() => {
        const r = id => { const e = document.getElementById(id); const b = e.getBoundingClientRect(); return {y: b.top + scrollY, h: b.height, cache: e.hidden}; };
        return {ouest: r("dc-ouest"), rates: r("dc-rates"), qui: r("enveloppe-tableau"), texte: document.getElementById("dc-rates").innerText,
          etoiles: document.querySelectorAll("#dc-rates-corps .dc-rates-classe > li").length,
          html: /<script|onerror/i.test(document.getElementById("dc-rates-corps").innerHTML)};
      });
      assert.equal(lu.rates.cache, false, "la carte est montrée");
      assert.ok(lu.rates.y > lu.ouest.y + lu.ouest.h - 1 && lu.qui.y > lu.rates.y + lu.rates.h - 1, "entre Où en est chacun et le tableau");
      assert.equal(lu.etoiles, 6, "six étoiles d'abord");
      assert.match(lu.texte, /^Les calculs ratés[\s\S]*les 7 derniers jours[\s\S]*\d+\scalculs? ratés? · \d+\sélèves?[\s\S]*a répondu[\s\S]*bonne réponse[\s\S]*Voir les \d+\sautres étoiles/);
      assert.equal(lu.html, false);
      // G5 : le calcul raté de demain n'est pas dans la carte.
      assert.ok(!lu.texte.includes("77 + ? = 99"), "un jour à venir n'entre pas dans la carte");
      await sansDebord(page, "l'onglet");
    }
    // La capture : la carte (avant le lot : l'endroit où elle viendra, au-dessus de « Qui s'entraîne »).
    await page.evaluate(() => { const c = document.getElementById("dc-rates"); (c && !c.hidden ? c : document.getElementById("enveloppe-tableau")).scrollIntoView({block: "start"}); scrollBy(0, -90); });
    await page.waitForTimeout(300);
    await capture(page, `${format}-onglet`);
    if (!AVANT) {
      // « Voir les autres étoiles », puis un prénom touché : sa fiche.
      await page.evaluate(() => [...document.querySelectorAll("#dc-rates-corps button")].find(b => /^Voir les/.test(b.textContent)).click());
      await page.waitForTimeout(300);
      assert.ok(await page.evaluate(() => document.querySelectorAll("#dc-rates-corps .dc-rates-classe > li").length) > 6, "toutes les étoiles");
      await page.evaluate(() => document.querySelector("#dc-rates-corps .lc-lien").click());
      await page.waitForTimeout(600);
      assert.equal(await page.evaluate(() => !document.getElementById("fenetre-eleve").hidden || document.getElementById("fenetre-eleve").open === true), true, "toucher un prénom : sa fiche");
    }
    assert.deepEqual(erreurs, [], `${format} : l'onglet, aucune erreur`);
    await ctx.close();

    // 2. La fiche de Kenzo (beaucoup de calculs ratés), onglet Défi calcul, et sa feuille imprimée.
    ({ctx, page, erreurs} = await ouvrir());
    await page.evaluate(p => [...document.querySelectorAll("#tableau button.lien-eleve")].find(x => x.textContent === p).click(), "Kenzo");
    await page.waitForTimeout(800);
    await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi calcul"); t && t.click(); });
    await page.waitForTimeout(500);
    if (!AVANT) {
      // Lot « la fiche d'un élève » (15/12/2026) : ses calculs ratés sont rangés sous leur jour, dans « Ses semaines ».
      const fiche = await page.evaluate(() => document.getElementById("fe-contenu").innerText);
      assert.match(fiche, /Sur les 4 dernières semaines : [\s\S]*Pas encore réussies[\s\S]*Son année[\s\S]*Ses semaines[\s\S]*Ses étoiles/);
      await sansDebord(page, "la fiche");
      for (let tour = 0; tour < 3; tour++) { await page.evaluate(() => document.querySelectorAll("#fe-contenu details").forEach(d => { d.open = true; })); await page.waitForTimeout(250); }
      const ouverte = await page.evaluate(() => document.getElementById("fe-contenu").innerText);
      assert.match(ouverte, /Ses \d+\serreurs ce jour-là[\s\S]*a répondu[\s\S]*bonne réponse/);
      const lignes = await page.evaluate(() => [...document.querySelectorAll("#fe-contenu .dc-rates li")].length);
      assert.ok(lignes > 10, `tous ses calculs ratés, jour par jour (${lignes})`);
      await sansDebord(page, "la fiche, semaines ouvertes");
    }
    await page.evaluate(() => { const b = [...document.querySelectorAll("#fe-contenu h3")].find(h => /Ses semaines/.test(h.textContent)); b && b.scrollIntoView({block: "start"}); });
    await page.waitForTimeout(300);
    await capture(page, `${format}-fiche`);
    await page.evaluate(() => document.getElementById("dc-imprimer").click());
    await page.waitForTimeout(300);
    await page.emulateMedia({media: "print"});
    if (!AVANT) assert.match(await page.evaluate(() => document.getElementById("fd-corps").innerText), /Ses étoiles[\s\S]*Ses derniers calculs ratés[\s\S]*a répondu/);
    await capture(page, `${format}-feuille`, {fullPage: true});
    assert.deepEqual(erreurs, [], `${format} : la fiche, aucune erreur`);
    await ctx.close();

    // 3. G2 : Malo, qui n'a que des calculs ratés — sa fiche, sa feuille, et son prénom sur la carte.
    ({ctx, page, erreurs} = await ouvrir());
    await page.evaluate(p => [...document.querySelectorAll("#tableau button.lien-eleve")].find(x => x.textContent === p).click(), "Malo");
    await page.waitForTimeout(800);
    await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi calcul"); t && t.click(); });
    await page.waitForTimeout(500);
    for (let tour = 0; tour < 3; tour++) { await page.evaluate(() => document.querySelectorAll("#fe-contenu details").forEach(d => { d.open = true; })); await page.waitForTimeout(250); }
    const ficheMalo = await page.evaluate(() => document.getElementById("fe-contenu").innerText);
    if (!AVANT) {
      assert.ok(!/Rien reçu pour l’instant/.test(ficheMalo), "plus « Rien reçu » : ses calculs ratés sont là");
      assert.match(ficheMalo, /Ses 2\serreurs ce jour-là[\s\S]*45 \+ \? = 100[\s\S]*a répondu[\s\S]*65[\s\S]*38 \+ \? = 100[\s\S]*« Je ne sais pas »/);
      assert.equal(await page.evaluate(() => document.getElementById("dc-imprimer").hidden), false, "« Imprimer sa fiche » est là");
      await sansDebord(page, "la fiche de Malo");
    }
    await page.evaluate(() => { const h = [...document.querySelectorAll("#fe-contenu h3")].find(x => /Ses semaines/.test(x.textContent)); (h || document.getElementById("fe-contenu")).scrollIntoView({block: "start"}); });
    await page.waitForTimeout(300);
    await capture(page, `${format}-fiche-malo`);
    if (!AVANT) {
      await page.evaluate(() => document.getElementById("dc-imprimer").click());
      await page.waitForTimeout(300);
      await page.emulateMedia({media: "print"});
      assert.match(await page.evaluate(() => document.getElementById("fd-corps").innerText), /Ses derniers calculs ratés[\s\S]*45 \+ \? = 100/);
      await page.emulateMedia({media: "screen"});
    }
    assert.deepEqual(erreurs, [], `${format} : la fiche de Malo, aucune erreur`);
    await ctx.close();
    if (!AVANT) {
      ({ctx, page, erreurs} = await ouvrir());
      // Son prénom sur la carte de la classe (toutes les étoiles montrées) ouvre la même fiche.
      await page.evaluate(() => { const b = [...document.querySelectorAll("#dc-rates-corps button")].find(x => /^Voir les/.test(x.textContent)); b && b.click(); });
      await page.waitForTimeout(300);
      const trouve = await page.evaluate(() => { const l = [...document.querySelectorAll("#dc-rates-corps .lc-lien")].find(x => x.textContent.trim() === "Malo"); if (l) l.click(); return Boolean(l); });
      // (Ses deux calculs ratés sont les derniers du jour — 23 h 58 et 23 h 59 — : en tête de leur étoile.)
      assert.equal(trouve, true, "Malo est sur la carte");
      await page.waitForTimeout(600);
      for (let tour = 0; tour < 3; tour++) { await page.evaluate(() => document.querySelectorAll("#fe-contenu details").forEach(d => { d.open = true; })); await page.waitForTimeout(250); }
      assert.match(await page.evaluate(() => document.getElementById("fe-contenu").innerText), /45 \+ \? = 100/, "depuis la carte : sa fiche");
      assert.deepEqual(erreurs, [], `${format} : la carte vers Malo, aucune erreur`);
      await ctx.close();
    }
    console.log(`${format} : ${AVANT ? "captures d'avant faites" : "les écrans neufs du lot V3 sont conformes"}.`);
  }
  await nav.close();
  s.arreter();
  console.log(AVANT ? "Lot V3 : captures d'avant." : "Lot V3 : recette des écrans réussie.");
})().catch(e => { console.error(e); process.exit(1); });
