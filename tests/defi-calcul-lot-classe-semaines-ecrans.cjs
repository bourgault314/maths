// Défi calcul, lot « la classe, semaine par semaine » (vue prof, 15/12/2026) :
// la VRAIE page « Ma classe », au navigateur, sur une copie du VRAI serveur
// (PHP, SQLite), avec quatre élèves fabriqués par le VRAI moteur, à
// l'ordinateur (1366 × 657) et au téléphone (390 × 844). L'horloge de la page
// est arrêtée au lundi 25/01/2027.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-classe-semaines-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit ; machine lente : LENT=8.
//
// Ce que la recette regarde, à chaque format (aucune erreur de page, rien ne
// sort sur le côté) :
//   la carte  en haut de l'onglet, 4 semaines d'abord : la phrase, une ligne
//             par élève dans l'ordre (Dylan bloque, Théo et Zoé n'ont rien
//             fait, Léa va bien), ses cases, ses étoiles ;
//   période   « Toute l'année » : 9 colonnes, la phrase ; « Cette semaine »,
//             un lundi : « La semaine commence » ; « Depuis le… » ;
//   la fiche  un prénom l'ouvre, avec la MÊME période ; la changer dans la
//             fiche change aussi la liste ;
//   parties   « À aider » et « Qui s'entraîne » ne sont plus là.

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
  if (!phpPresent()) { console.log("Lot « la classe, semaine par semaine » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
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
    const capture = async (n, options = {}) => { if (SORTIE) await page.screenshot(Object.assign({path: path.join(SORTIE, `classe-${format}-${n}.png`)}, options)); };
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

    const carte = () => page.evaluate(() => ({
      cache: document.getElementById("dc-semaines").hidden,
      phrase: document.querySelector("#dc-semaines .dcf-bref").innerText.replace(/\u00a0|\u202f/g, " "),
      choisi: document.querySelector('#dc-semaines .dcf-per button[aria-pressed="true"]').textContent,
      colonnes: [...document.querySelectorAll("#dc-semaines table.dcs thead .dcs-bande span")].map(x => x.textContent),
      lignes: [...document.querySelectorAll("#dc-semaines table.dcs tbody tr")].map(tr => ({
        nom: tr.querySelector(".dcs-nom").innerText.trim(), cases: [...tr.querySelectorAll(".dcs-bande i")].map(i => i.textContent || "·").join(""),
        etoiles: tr.querySelector(".dcs-e").innerText.replace(/\s+/g, " ").trim(), voir: tr.querySelector(".dcs-v").innerText.trim(), sorte: tr.querySelector(".dcs-v").className.replace("dcs-v ", "")}))
    }));
    const periodeClasse = async mots => {
      await page.evaluate(m => [...document.querySelectorAll("#dc-semaines .dcf-per button")].find(b => b.textContent === m).click(), mots);
      await page.waitForTimeout(300 * attente);
    };

    // 1. La carte, 4 semaines d'abord, tout en haut de l'onglet.
    let c = await carte();
    assert.equal(c.cache, false, `${format} : la carte est montrée`);
    assert.equal(c.choisi, "4 semaines");
    assert.equal(c.phrase, "Sur les 4 dernières semaines : 2 élèves sur 4 ont travaillé, 4 étoiles gagnées en tout. 2 élèves sans aucun travail : Théo, Zoé.", `${format} : la phrase`);
    assert.deepEqual(c.colonnes, ["04/01", "11/01", "18/01", "25/01"], `${format} : une colonne par semaine`);
    assert.deepEqual(c.lignes, [
      {nom: "Dylan", cases: "·12·", etoiles: "2 +1", voir: `Bloque : ${nom(E3)}`, sorte: "bloque"},
      {nom: "Zoé", cases: "····", etoiles: "—", voir: "Pas encore commencé", sorte: "rien"},
      {nom: "Théo", cases: "····", etoiles: "1 +0", voir: "Rien depuis lun. 07/12", sorte: "rien"},
      {nom: "Léa", cases: "111·", etoiles: "3 +3", voir: "tout va bien", sorte: "bien"}
    ], `${format} : les lignes, ceux qui ont besoin du professeur d'abord`);
    const ordre = await page.evaluate(() => ["dc-semaines", "objectif", "dc-ouest", "enveloppe-tableau"].map(id => { const e = document.getElementById(id); return e && !e.hidden ? e.getBoundingClientRect().top + scrollY : -1; }).filter(y => y >= 0));
    assert.ok(ordre.every((y, i) => i === 0 || y > ordre[i - 1]), `${format} : la carte est au-dessus du reste (${ordre})`);
    assert.deepEqual(await page.evaluate(() => ["dc-aider", "dc-qui"].map(id => Boolean(document.getElementById(id)))), [false, false], `${format} : « À aider » et « Qui s'entraîne » sont parties`);
    await sansDebord("la carte");
    await page.evaluate(() => { document.getElementById("dc-semaines").scrollIntoView({block: "start"}); scrollBy(0, -80); });
    await page.waitForTimeout(200);
    await capture("4-semaines");

    // (Lot « les étoiles se touchent », 16/12/2026 : le nom de l'étoile qui bloque est un lien — il ouvre
    // cette étoile dans Défi calcul, en mode professeur, dans un nouvel onglet ; la fiche aussi.)
    const liens = await page.evaluate(() => [...document.querySelectorAll("#dc-semaines .dcs-v a.dc-etoile-lien")].map(a => [a.textContent, a.getAttribute("href"), a.target]));
    assert.deepEqual(liens, [[nom(E3), `https://mathsgo.re/outils/calcul_mental/defi_calcul_modules.html?prof=1&module=${E3.module}&niveau=${E3.niveau}`, "_blank"]], `${format} : « Bloque : … », le nom en lien`);
    await ouvrirFiche("Dylan");
    const dansLaFiche = await page.evaluate(() => ({
      etoiles: document.querySelectorAll("#fe-contenu .cv-fe-nom a.dc-etoile-lien").length, noms: document.querySelectorAll("#fe-contenu .cv-fe-nom").length,
      semaines: document.querySelectorAll("#fe-contenu .dcf-sem summary a.dc-etoile-lien").length, ouvertes: document.querySelectorAll("#fe-contenu details.dcf-sem[open]").length}));
    assert.ok(dansLaFiche.noms > 20 && dansLaFiche.etoiles === dansLaFiche.noms, `${format} : « Ses étoiles », chaque nom est un lien (${JSON.stringify(dansLaFiche)})`);
    assert.ok(dansLaFiche.semaines >= 2, `${format} : « Ses semaines », les noms en liens (${dansLaFiche.semaines})`);
    // « Toutes ses erreurs » : repliée, ses 4 calculs ratés à la suite, le plus récent d'abord, l'étoile en lien.
    const toutes = await page.evaluate(() => {
      const d = document.querySelector("#fe-contenu details.dcf-toutes");
      if (!d) return null;
      const avant = d.open;
      d.open = true;
      return {avant, titre: d.querySelector("summary").innerText.replace(/\u00a0|\u202f/g, " "), lignes: d.querySelectorAll(".dc-rates > li").length,
        liens: [...d.querySelectorAll(".dc-rates > li small a.dc-etoile-lien")].map(a => a.textContent), jours: [...d.querySelectorAll(".dc-rates > li small")].map(x => x.innerText.replace(/\u00a0|\u202f/g, " ").split(" · ").pop())};
    });
    assert.ok(toutes, `${format} : « Toutes ses erreurs » est dans la fiche`);
    assert.equal(toutes.avant, false, `${format} : repliée d'abord`);
    assert.equal(toutes.titre, "Toutes ses erreurs · 4 calculs ratés gardés, du plus récent au plus ancien");
    assert.deepEqual(toutes.liens, [nom(E3), nom(E3), nom(E3), nom(E3)], `${format} : le nom de l'étoile, en lien, sous chaque erreur`);
    assert.deepEqual(toutes.jours, ["ven. 22/01", "ven. 22/01", "jeu. 21/01", "jeu. 21/01"], `${format} : du plus récent au plus ancien`);
    await sansDebord("la fiche, les noms en liens");
    if (SORTIE) await page.screenshot({path: path.join(SORTIE, `classe-${format}-fiche-liens.png`)});
    await fermerFiche();

    // 2. Les périodes.
    await periodeClasse("Toute l’année");
    c = await carte();
    assert.equal(c.phrase, "Depuis le début : 3 élèves sur 4 ont travaillé, 6 étoiles gagnées en tout. 1 élève sans aucun travail : Zoé.", `${format} : toute l'année`);
    assert.equal(c.colonnes.length, 9, `${format} : 9 semaines (${c.colonnes})`);
    assert.deepEqual(c.lignes.map(l => [l.nom, l.cases, l.etoiles, l.voir]), [
      ["Dylan", "1·····12·", "2", `Bloque : ${nom(E3)}`], ["Zoé", "·········", "—", "Pas encore commencé"],
      ["Théo", "·1·······", "1", "Rien depuis lun. 07/12"], ["Léa", "·····111·", "3", "tout va bien"]], `${format} : toute l'année, les lignes`);
    await sansDebord("toute l'année");
    await capture("toute-l-annee");
    await periodeClasse("Cette semaine");
    c = await carte();
    assert.equal(c.phrase, "Cette semaine : personne n’a encore travaillé. La semaine commence.", `${format} : un lundi`);
    assert.deepEqual(c.lignes.map(l => [l.nom, l.voir]), [["Dylan", `Bloque : ${nom(E3)}`], ["Zoé", "Pas encore commencé"], ["Théo", "Rien depuis lun. 07/12"], ["Léa", "tout va bien"]], `${format} : le lundi, Léa n'est pas en retard ; Théo, sans rien depuis décembre, reste signalé`);
    await periodeClasse("Depuis le…");
    await page.locator('#dc-semaines .dcf-per input[type="date"]').fill("2027-01-18");
    await page.evaluate(() => document.querySelector('#dc-semaines .dcf-per input[type="date"]').dispatchEvent(new Event("change", {bubbles: true})));
    await page.waitForTimeout(300 * attente);
    c = await carte();
    assert.match(c.phrase, /^Depuis le lun\. 18\/01 : 2 élèves sur 4 ont travaillé, 1 étoile gagnée en tout\./, `${format} : depuis une date`);
    assert.deepEqual(c.colonnes, ["18/01", "25/01"]);
    await sansDebord("depuis une date");

    // 3. Un prénom ouvre la fiche, avec la même période ; la changer dans la fiche change la liste.
    await page.evaluate(() => [...document.querySelectorAll("#dc-semaines .dcs-nom .lc-lien, #dc-semaines .dcs-nom button, #dc-semaines .dcs-nom a")].find(x => x.textContent.trim() === "Léa").click());
    await page.waitForTimeout(800 * attente);
    await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi calcul"); t && t.click(); });
    await page.waitForTimeout(500 * attente);
    assert.match(await page.evaluate(() => document.querySelector("#fe-contenu .dcf-bref").innerText.replace(/\u00a0|\u202f/g, " ")), /^Depuis le lun\. 18\/01 : 1 jour de travail/, `${format} : la fiche de Léa, la même période`);
    await page.evaluate(() => [...document.querySelectorAll("#fe-contenu .dcf-per button")].find(b => b.textContent === "4 semaines").click());
    await page.waitForTimeout(300 * attente);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300 * attente);
    c = await carte();
    assert.equal(c.choisi, "4 semaines", `${format} : la liste a suivi la fiche`);
    assert.deepEqual(c.colonnes, ["04/01", "11/01", "18/01", "25/01"]);
    assert.deepEqual(erreurs, [], `${format} : aucune erreur de page`);
    await ctx.close();
    console.log(`${format} : la classe, semaine par semaine, est conforme.`);
  }
  await nav.close();
  s.arreter();
  console.log(`Lot « la classe, semaine par semaine » : recette des écrans réussie${WEBKIT ? " (Safari)" : ""}${LENT ? ` (processeur ralenti ${LENT} fois)` : ""}.`);
})().catch(e => { console.error(e); process.exit(1); });
