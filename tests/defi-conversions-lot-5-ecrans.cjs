// Défi conversions, lot 5 (06/12/2026) : la recette des écrans, sur une
// copie du VRAI serveur (PHP, SQLite) et la VRAIE appli, au navigateur.
//  1. « Ma classe » (ordinateur 1366 × 657, téléphone 390 × 844) : l'onglet
//     Défi conversions — depuis le lot A du 12/12/2026, la grille élèves ×
//     étoiles à la place du tableau (le nom de chaque étoile au-dessus de
//     sa case) ; depuis le 24/12/2026, « Ma classe, semaine par semaine » à
//     la place de « Qui bloque » — et la fiche d'un élève, par période ;
//  2. Mon espace d'un élève : la porte Défi conversions, sa ceinture et sa
//     ligne ;
//  3. l'appli, ouverte depuis Mon espace (le billet) : la ligne de suivi en
//     haut de la carte, « ← Mon espace », les étoiles du serveur sur la
//     carte ; un geste part au serveur, en version 5, et se relit ; une
//     réponse fausse (« Je ne sais pas » à « Je tente ») part dans `rates`
//     (lot F du 12/12/2026).
// Aucune erreur de page, rien ne sort sur le côté.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-conversions-lot-5-ecrans.cjs
// Captures : SORTIE=<dossier> node tests/defi-conversions-lot-5-ecrans.cjs
// Il faut php dans le PATH ; CHROMIUM_EXECUTABLE_PATH pour un Chrome à soi.
// (Retouches du 08/12/2026 : tous les écrans, aussi dans Safari.)
//   LOT5_MOTEUR=webkit           (par défaut : chromium)
//   LOT5_TAILLES=toutes          (les 9 tailles du robot ; ou une liste
//                                 « 375x548,1440x900 » ; par défaut :
//                                 ordinateur 1366×657 et téléphone 390×844)
"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");
const RACINE = path.join(__dirname, "..");
const SORTIE = process.env.SORTIE || "";
if (SORTIE) fs.mkdirSync(SORTIE, {recursive: true});
const P = require(path.join(RACINE, "outils/conversions/defi_conversions_parcours.js"));
const G = require(path.join(RACINE, "outils/conversions/conversions_generateurs.js"));
const CARTE = require(path.join(RACINE, "outils/conversions/conversions_carte.js"));
const AUJ = P.jourLocal();
const jour = n => P.ajouterJours(AUJ, n);

// Des élèves fabriqués par le moteur (les gestes de l'appli).
function eleve(codes, depuis) {
  let p = P.creer();
  codes.forEach((code, i) => {
    const e = CARTE.etoile(code);
    const j = jour(depuis + Math.floor(i / 3));
    p = P.noterLecon(p, code, "finie", j);
    p = P.gagner(p, code, j, {parTente: true, faits: e.parCoeur ? G.faitsEtoile(code) : null, parJour: e.parCoeur || 0}).parcours;
  });
  // Les ceintures, comme la page les range après un gain.
  const paliers = Object.fromEntries(CARTE.PALIERS.map(x => [x.n, CARTE.etoilesDuPalier(x.n).map(e => e.code)]));
  p = P.majCeintures(p, paliers, jour(-1)).parcours;
  p = P.noterSeance(p, {id: 4242, posees: 6, justes: 5, tentes: codes.length, reussis: codes.length, lecons: codes.length, gagnees: codes.length, perdues: 0, secondes: 540}, jour(-1)).parcours;
  return P.pourServeur(p);
}
const jaune = CARTE.etoilesDuPalier(1).map(e => e.code);
const orange = CARTE.etoilesDuPalier(2).map(e => e.code);
const ETATS = {
  // (Relecture Codex de #1404 : ses gains dans une semaine révolue — sinon,
  // du vendredi au dimanche, la case dit « ↑ +1 étoile cette semaine ».)
  Rania: eleve(jaune.slice(0, 7), -14),
  "Noé": eleve(jaune.concat(orange.slice(0, 3)), -12),
  Lou: eleve(jaune.slice(0, 2), -3),
  "Inès": eleve(jaune.slice(0, 4), -20),
  // (Lot A du 12/12/2026 : un élève qui bloque — « Je tente » raté 3 fois
  // sur « Les relations des bases ».)
  Bryan: [1, 2, 3].reduce(p => P.noterTenteRate(p, "P1", jour(-1)), eleve(jaune.slice(0, 2), -3)),
  // (Correctif après Codex : un 2e élève bloqué sur la même étoile —
  // « À reprendre en classe » et « Projeter » se montrent — avec un prénom
  // long, qui ne doit pas cacher les cases au téléphone.)
  "Marie-Charlotte Eugénie": [1, 2].reduce(p => P.noterTenteRate(p, "P1", jour(-1)), eleve(jaune.slice(0, 2), -3))
};
// (Lot B du 12/12/2026, la fiche de l'élève : Bryan a aussi gagné puis
// perdu « Vers une unité plus petite » — partie une fois, elle se regagne —
// et travaille depuis six semaines : des séances avant les 14 derniers
// jours, repliées dans la fiche.)
ETATS.Bryan = (() => {
  let p = P.normaliser(ETATS.Bryan);
  p = P.noterLecon(p, "C1", "finie", jour(-30));
  p = P.gagner(p, "C1", jour(-30), {parTente: true}).parcours;
  p = P.noterRetour(p, "C1", "perdue", jour(-2), 1);
  [-40, -33, -30, -26, -19, -12, -9, -8, -5, -2].forEach((d, i) => {
    p = P.noterSeance(p, {id: 5000 + i, posees: 8, justes: 6, tentes: 1, reussis: d === -30 ? 1 : 0, lecons: 1, gagnees: d === -30 ? 1 : 0, perdues: d === -2 ? 1 : 0, secondes: 420 + 60 * i}, jour(d)).parcours;
  });
  // (Lot F du 12/12/2026 : ses réponses fausses, comme l'appli les note —
  // des décalages de virgule sur les longueurs, un « Je ne sais pas », un
  // problème sans son énoncé, une étoile à relier.)
  const fausses = [
    [-9, {code: "C1", activite: "tente", texte: "7 dm = … cm", donnee: "7 cm", attendue: "70 cm"}],
    [-5, {code: "P1", activite: "apprends", texte: "1 m = … dm", donnee: "100 dm", attendue: "10 dm"}],
    [-5, {code: "P1", activite: "apprends", texte: "1 L = … cL", jnsp: true, attendue: "100 cL"}],
    [-2, {code: "C1", activite: "retour", texte: "6 cm = … mm", donnee: "600 mm", attendue: "60 mm"}],
    [-2, {code: "C1", activite: "retour", texte: "1 L = … dL", donnee: "100 dL", attendue: "10 dL"}],
    [-1, {code: "P1", activite: "tente", texte: "1 kg = … g", donnee: "100 g", attendue: "1000 g"}],
    [-1, {code: "P1", activite: "tente", texte: "1 m = … cm", donnee: "10 cm", attendue: "100 cm"}],
    [-1, {code: "Q1", activite: "tente", texte: "Un ruban mesure 2 m. Lina en coupe 70 cm. Quelle longueur de ruban reste-t-il ?", donnee: "68 cm", attendue: "130 cm"}],
    [-1, {code: "R1", activite: "entraine", texte: "", donnee: "", attendue: ""}]
  ];
  fausses.forEach(([d, r], i) => { p = P.noterRate(p, r, jour(d), {tirage: 700 + i}); });
  return P.pourServeur(p);
})();
const SANS_RIEN = ["Camille"];

// Les tailles (celles du robot de l'appli) et le moteur.
const MOTEUR = process.env.LOT5_MOTEUR === "webkit" ? "webkit" : "chromium";
const NEUF_TAILLES = ["375x667", "390x844", "1440x900", "1920x1080", "375x548", "393x660", "430x740", "360x640", "412x780"];
const FORMATS = (() => {
  const t = (process.env.LOT5_TAILLES || "").trim();
  if (!t) return [["ordinateur", {width: 1366, height: 657}], ["telephone", {width: 390, height: 844}]];
  return (t === "toutes" ? NEUF_TAILLES : t.split(",").map(x => x.trim()).filter(Boolean))
    .map(x => { const [w, h] = x.split("x").map(Number); return [x, {width: w, height: h}]; });
})();

function phpPresent() {
  try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; }
}
const portLibre = () => new Promise(r => { const t = require("node:net").createServer(); t.listen(0, "127.0.0.1", () => { const n = t.address().port; t.close(() => r(n)); }); });

async function demarrer() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-conv-"));
  fs.cpSync(path.join(RACINE, "_serveur/public"), dossier, {recursive: true});
  const base = path.join(dossier, "test.sqlite");
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${base}'], 'origines' => ['https://mathsgo.re'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG', 'records_depuis' => '2026-01-01T00:00:00.000000Z'];\n`);
  const port = await portLibre();
  const php = cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], {stdio: "ignore"});
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i += 1) { try { await fetch(url + "/api/eleve.php", {method: "POST", body: "{}"}); break; } catch (_) { await new Promise(r => setTimeout(r, 200)); } }
  const api = async (corps, jeton) => (await (await fetch(url + "/api/prof.php", {method: "POST", headers: Object.assign({"Content-Type": "application/json"}, jeton ? {Authorization: `Bearer ${jeton}`} : {}), body: JSON.stringify(corps)})).json());
  await fetch(url + "/installer.php", {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({jeton: "JETON-DE-TEST-ASSEZ-LONG", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})});
  const connexion = async () => (await api({action: "connexion", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})).jeton;
  const jeton = await connexion();
  const classe = (await api({action: "classes.creer", libelle: "405", applis: ["defi-calcul", "defi-conversions"]}, jeton)).id;
  const prenoms = [...Object.keys(ETATS), ...SANS_RIEN];
  const ajoutes = (await api({action: "eleves.ajouter", classe_id: classe, nombre: prenoms.length}, jeton)).eleves.sort((a, b) => a.id - b.id);
  for (let i = 0; i < prenoms.length; i += 1) await api({action: "eleves.nommer", eleve_id: ajoutes[i].id, prenom: prenoms[i], initiale: ""}, jeton);
  // Les parcours, écrits par l'API élève (comme l'appli), en version 5.
  for (let i = 0; i < Object.keys(ETATS).length; i += 1) {
    const r = await (await fetch(url + "/api/parcours.php", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({code: ajoutes[i].code, appli: "defi-conversions", parcours: ETATS[prenoms[i]], base_revision: 0})})).json();
    assert.ok(r.ok, `parcours de ${prenoms[i]} : ${JSON.stringify(r)}`);
  }
  const codes = Object.fromEntries(prenoms.map((p, i) => [p, ajoutes[i].code]));
  return {url, connexion, codes, arreter: () => php.kill()};
}

// Le site, servi d'ici (l'appli) ; « suivi.mathsgo.re » détourné vers la copie du serveur.
function serveurSite() {
  const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json"};
  return http.createServer((req, res) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!f.startsWith(RACINE)) { res.writeHead(403); res.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"}); res.end(d); });
  });
}
async function detourner(page, url, journal) {
  await page.route("https://suivi.mathsgo.re/**", async route => {
    const req = route.request();
    const cible = req.url().replace("https://suivi.mathsgo.re", url);
    const corps = req.postData() || undefined;
    if (corps && /parcours\.php/.test(cible)) journal.push(JSON.parse(corps));
    const r = await fetch(cible, {method: req.method(), headers: {"Content-Type": "application/json"}, body: req.method() === "POST" ? corps : undefined});
    const texte = await r.text();
    await route.fulfill({status: r.status, contentType: "application/json", body: texte, headers: {"Access-Control-Allow-Origin": "*"}});
  });
}

(async () => {
  if (!phpPresent()) { console.log("Défi conversions, lot 5 : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const s = await demarrer();
  const site = serveurSite();
  await new Promise(ok => site.listen(0, "127.0.0.1", ok));
  const SITE = `http://127.0.0.1:${site.address().port}`;
  const nav = MOTEUR === "webkit" ? await playwright.webkit.launch()
    : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const mesures = {};
  try {
    for (const [format, vp] of FORMATS) {
      const m = mesures[format] = {erreurs: []};
      // 1. Ma classe.
      const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
      await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
      const page = await ctx.newPage();
      page.on("pageerror", e => m.erreurs.push("prof : " + String(e)));
      await page.goto(s.url + "/prof/index.php");
      await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 5, null, {timeout: 30000});
      await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-conversions"]').click());
      await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && !document.getElementById("cv-grille-carte").hidden
        && document.querySelectorAll("#cv-grille tbody tr").length >= 5, null, {timeout: 30000});
      await page.waitForTimeout(600);
      m.largeur = await page.evaluate(() => document.documentElement.scrollWidth);
      m.tableau = await page.evaluate(() => document.getElementById("cv-grille").innerText);
      m.tableauCache = await page.evaluate(() => document.getElementById("enveloppe-tableau").hidden);
      m.bloque = await page.evaluate(() => document.getElementById("cv-haut").innerText.replace(/\u00a0/g, " "));
      // Le nom de chaque étoile, tourné, centré au-dessus de SA case (remarque de Gwenaël du 12/12).
      m.alignement = await page.evaluate(() => {
        const noms = [...document.querySelectorAll("#cv-grille .cv-nom-tourne")].map(n => { const r = n.getBoundingClientRect(); return r.left + r.width / 2; });
        const cases = [...document.querySelector("#cv-grille tbody tr").querySelectorAll(".cv-case")].map(c => { const r = c.getBoundingClientRect(); return r.left + r.width / 2; });
        return {noms: noms.length, cases: cases.length, ecart: Math.max(...noms.map((x, i) => Math.abs(x - cases[i])))};
      });
      // La période : un bouton change la liste ET « À reprendre en classe ».
      const periode = mots => page.evaluate(x => [...document.querySelectorAll("#cv-semaines-corps .dcf-per button")].find(b => b.textContent === x).click(), mots);
      await periode("Toute l’année");
      m.annee = await page.evaluate(() => ({texte: document.getElementById("cv-haut").innerText.replace(/\u00a0/g, " "), colonnes: document.querySelectorAll("#cv-semaines-corps thead .dcs-bande span").length, largeur: document.documentElement.scrollWidth}));
      await periode("4 semaines");
      m.classe = await page.evaluate(() => document.getElementById("resume-classe").innerText);
      m.reprendre = await page.evaluate(() => {
        const zone = document.getElementById("cv-reprendre-corps");
        const lien = zone.querySelector("a.cv-projeter");
        return {texte: zone.innerText, href: lien ? lien.getAttribute("href") : ""};
      });
      // Le prénom long : la colonne collée laisse de la place aux cases.
      m.colonneNom = await page.evaluate(() => {
        const th = [...document.querySelectorAll("#cv-grille tbody .dc-g-nom")].find(x => /Marie-Charlotte/.test(x.textContent));
        // (Recette WebKit du 12/12 : la cellule était bornée, mais le bouton du
        // prénom restait sur une ligne et débordait sur les cases — mesurer le
        // TEXTE, pas la cellule.)
        const droite = n => { const r = document.createRange(); r.selectNodeContents(n); return Math.max(...[...r.getClientRects()].map(x => x.right)); };
        const li = [...document.querySelectorAll("#cv-semaines-corps tbody tr")].find(x => /Marie-Charlotte/.test(x.textContent));
        return {nom: th.getBoundingClientRect().width, zone: document.getElementById("cv-grille").getBoundingClientRect().width,
          texte: droite(th), premiereCase: th.parentElement.querySelector(".cv-case").getBoundingClientRect().left,
          texteBloque: droite(li.querySelector(".dcs-nom")), suiteBloque: innerWidth < 640 ? li.querySelector(".dcs-e").getBoundingClientRect().left : li.querySelector(".dcs-sems").getBoundingClientRect().left};
      });
      if (SORTIE) await page.screenshot({path: path.join(SORTIE, `${format}-ma-classe.png`), fullPage: true});
      // La bulle des prénoms (« 2 élèves ») part quand la période change, même
      // depuis la fiche ouverte par un de ses prénoms (relecture Codex du 24/12).
      m.bulle = await page.evaluate(() => {
        const pop = document.getElementById("pop-eleves");
        const nombre = document.querySelector("#cv-reprendre-corps .bouton-nombre");
        nombre.click();
        const avant = pop.textContent;
        pop.querySelector(".lc-lien").click();
        return {avant, ouverte: !pop.hidden};
      });
      await page.waitForTimeout(800);
      await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi conversions"); t && t.click(); });
      await page.waitForTimeout(400);
      await page.evaluate(() => [...document.querySelectorAll("#fe-contenu .dcf-per button")].find(b => b.textContent === "Cette semaine").click());
      m.bulle.apres = await page.evaluate(() => { const pop = document.getElementById("pop-eleves"); return {cachee: pop.hidden, texte: pop.textContent}; });
      await page.evaluate(() => [...document.querySelectorAll("#fe-contenu .dcf-per button")].find(b => b.textContent === "4 semaines").click());
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      await page.evaluate(() => [...document.querySelectorAll("#cv-grille .lc-lien")].find(x => x.textContent === "Noé").click());
      await page.waitForTimeout(800);
      await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi conversions"); t && t.click(); });
      await page.waitForTimeout(600);
      m.fiche = await page.evaluate(() => document.getElementById("fe-contenu").innerText);
      if (SORTIE) await page.screenshot({path: path.join(SORTIE, `${format}-fiche-Noe.png`)});
      // Lot B : la fiche de Bryan, qui bloque (le même onglet, l'élève d'à côté).
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      await page.evaluate(() => [...document.querySelectorAll("#cv-grille .lc-lien")].find(x => x.textContent === "Bryan").click());
      await page.waitForTimeout(800);
      await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi conversions"); t && t.click(); });
      await page.waitForTimeout(600);
      m.ficheBryan = await page.evaluate(() => document.getElementById("fe-contenu").innerText.replace(/\u00a0/g, " "));
      m.ficheBryanLarge = await page.evaluate(() => { const z = document.getElementById("fe-contenu"); return z.scrollWidth - z.clientWidth; });
      m.ficheProjeter = await page.evaluate(() => [...document.querySelectorAll("#fe-contenu .dcf-carte a.cv-projeter")].map(a => a.getAttribute("href")));
      m.ficheBryanAvant = await page.evaluate(() => { const d = document.querySelector("#fe-contenu .cv-fe-avant"); return d ? d.open : null; });
      // « Toute l'année » dans la fiche : la liste de la classe, dessous, suit.
      await page.evaluate(() => [...document.querySelectorAll("#fe-contenu .dcf-per button")].find(b => b.textContent === "Toute l’année").click());
      m.ficheAnnee = await page.evaluate(() => ({texte: document.querySelector("#fe-contenu .dcf-bref").innerText, semaines: document.querySelectorAll("#fe-contenu details.dcf-sem").length,
        dessous: document.querySelector("#cv-semaines-corps .dcf-bref").innerText}));
      await page.evaluate(() => [...document.querySelectorAll("#fe-contenu .dcf-per button")].find(b => b.textContent === "4 semaines").click());
      await page.evaluate(() => { document.querySelector("#fe-contenu .cv-fe-avant").open = true; });
      // Lot F : « Ses erreurs », et chaque ligne d'erreur tient dans la fiche.
      m.ficheErreurs = await page.evaluate(() => { const b = document.querySelector("#fe-contenu .cv-fe-erreurs"); return b ? b.innerText.replace(/\u00a0|\u202f/g, " ") : ""; });
      m.ficheErreursLarge = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll("#fe-contenu .cv-fe-erreurs li, #fe-contenu .dcf-carte li")].map(x => x.scrollWidth - x.clientWidth)));
      if (SORTIE) {
        await page.screenshot({path: path.join(SORTIE, `${format}-fiche-Bryan.png`)});
        // La fiche entière, sur une seule image (pour la relire).
        await page.evaluate(() => {
          for (let n = document.getElementById("fe-contenu"); n && n !== document.body; n = n.parentElement) {
            n.style.maxHeight = "none"; n.style.height = "auto"; n.style.overflow = "visible";
          }
          const f = document.getElementById("fenetre-eleve"); f.style.position = "absolute"; f.style.top = "0"; f.style.transform = "none";
        });
        const haut = await page.evaluate(() => document.getElementById("fenetre-eleve").scrollHeight);
        await page.setViewportSize({width: vp.width, height: haut + 60});
        await page.waitForTimeout(300);
        await page.locator("#fenetre-eleve").screenshot({path: path.join(SORTIE, `${format}-fiche-Bryan-entiere.png`)}).catch(e => console.error("capture entière :", String(e)));
      }
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      // Bloquant de Codex : en passant à « La classe », plus aucun prénom
      // dans la grille ni dans « Qui bloque ».
      await page.evaluate(() => document.getElementById("onglet-classe").click());
      await page.waitForFunction(() => !document.getElementById("vue-classe").hidden, null, {timeout: 30000});
      await page.waitForTimeout(800);
      m.apresClasse = await page.evaluate(() => ["cv-grille", "cv-haut"].map(id => document.getElementById(id).textContent).join(" "));
      await ctx.close();

      // 2. Mon espace de Rania.
      const ctx2 = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
      // (Un geste récent : sinon Mon espace demande « C'est toujours toi ? ».)
      await ctx2.addInitScript(c => { sessionStorage.setItem("mathsgo-suivi-code", c); sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now())); }, s.codes.Rania);
      const espace = await ctx2.newPage();
      espace.on("pageerror", e => m.erreurs.push("espace : " + String(e)));
      await espace.goto(s.url + "/");
      try {
        await espace.waitForFunction(() => { const p = document.querySelector('.porte[data-cle="defi-conversions"]'); return p && p.querySelector(":is(.ceinture-conv, .ceinture-3d)"); }, null, {timeout: 30000});
      } catch (e) {
        console.error("Mon espace :", m.erreurs, await espace.evaluate(() => document.body.innerText.slice(0, 1500)));
        throw e;
      }
      await espace.waitForTimeout(500);
      m.porte = await espace.evaluate(() => document.querySelector('.porte[data-cle="defi-conversions"]').innerText);
      m.largeurEspace = await espace.evaluate(() => document.documentElement.scrollWidth);
      if (SORTIE) await espace.screenshot({path: path.join(SORTIE, `${format}-mon-espace.png`), fullPage: true});
      await ctx2.close();

      // 2 bis. Mon espace de Camille (élève neuf) : la case n'est pas vide, elle montre la ceinture blanche du départ.
      const ctx2b = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
      await ctx2b.addInitScript(c => { sessionStorage.setItem("mathsgo-suivi-code", c); sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now())); }, s.codes.Camille);
      const neuf = await ctx2b.newPage();
      neuf.on("pageerror", e => m.erreurs.push("espace neuf : " + String(e)));
      await neuf.goto(s.url + "/");
      await neuf.waitForSelector('.porte[data-cle="defi-conversions"]', {timeout: 30000});
      // (Relecture Codex de #1404 : on attend la ceinture, pas un délai fixe.)
      await neuf.waitForFunction(() => document.querySelectorAll('.porte[data-cle="defi-conversions"] :is(.ceinture-conv, .ceinture-3d)').length === 1, null, {timeout: 30000}).catch(() => {});
      m.porteNeuf = await neuf.evaluate(() => { const p = document.querySelector('.porte[data-cle="defi-conversions"]'); return {texte: p.innerText, ceintures: p.querySelectorAll(":is(.ceinture-conv, .ceinture-3d)").length}; });
      if (SORTIE) await neuf.screenshot({path: path.join(SORTIE, `${format}-mon-espace-neuf.png`), fullPage: true});
      await ctx2b.close();

      // 2 ter. Même élève, mais la lecture du parcours tombe en panne (500) :
      // pas de ceinture, qui dirait « rien gagné » (relecture Codex de #1404).
      const ctx2c = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
      await ctx2c.addInitScript(c => { sessionStorage.setItem("mathsgo-suivi-code", c); sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now())); }, s.codes.Camille);
      const panne = await ctx2c.newPage();
      panne.on("pageerror", e => m.erreurs.push("espace en panne : " + String(e)));
      await panne.route("**/api/parcours.php", route => route.fulfill({status: 500, contentType: "application/json", body: "{\"ok\":false}"}));
      await panne.goto(s.url + "/");
      await panne.waitForSelector('.porte[data-cle="defi-conversions"]', {timeout: 30000});
      await panne.waitForTimeout(2500);
      m.portePanne = await panne.evaluate(() => { const p = document.querySelector('.porte[data-cle="defi-conversions"]'); return {texte: p.innerText, ceintures: p.querySelectorAll(":is(.ceinture-conv, .ceinture-3d)").length}; });
      await ctx2c.close();

      // 3. L'appli, par le billet de Mon espace.
      const ctx3 = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
      const appli = await ctx3.newPage();
      appli.on("pageerror", e => m.erreurs.push("appli : " + String(e)));
      const envois = [];
      await detourner(appli, s.url, envois);
      const billet = (await (await fetch(s.url + "/api/eleve.php", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({code: s.codes.Lou, billet: true})})).json()).billet;
      await appli.goto(`${SITE}/outils/conversions/defi_conversions.html#b=${encodeURIComponent(billet)}`);
      await appli.waitForFunction(() => { const r = document.getElementById("suivi-repere"); return r && !r.hidden && /Lou/.test(r.textContent); }, null, {timeout: 30000});
      await appli.waitForTimeout(800);
      m.repere = await appli.evaluate(() => document.getElementById("suivi-repere").innerText);
      m.retour = await appli.evaluate(() => { const r = document.getElementById("retour-site"); return [r.getAttribute("href"), r.textContent.trim()]; });
      m.tete = await appli.evaluate(() => { const t = document.querySelector(".cadre > .ec-tete"), a = t.querySelector("a.rond"); return {texte: t.querySelector(".ec-titre").innerText, href: a.getAttribute("href"), nom: a.getAttribute("aria-label"), repere: t.contains(document.getElementById("suivi-repere")), haut: document.getElementById("cadre").getBoundingClientRect().top / (parseFloat(getComputedStyle(document.documentElement).fontSize) / 16)}; });
      m.logo = await appli.evaluate(() => { const a = document.querySelector(".hautv > a"); return a ? a.offsetParent !== null : false; });
      m.adresse = appli.url();
      m.gagnees = await appli.evaluate(() => document.querySelectorAll(".ce-case.gagnee").length);
      m.largeurAppli = await appli.evaluate(() => document.documentElement.scrollWidth);
      m.cles = await appli.evaluate(() => Object.keys(localStorage).join(" "));
      m.codeLou = s.codes.Lou;
      if (SORTIE) await appli.screenshot({path: path.join(SORTIE, `${format}-appli.png`)});
      // Un geste : la leçon d'une étoile à gagner, finie (« J'apprends ») — elle part au serveur.
      await appli.click(".ce-case.aGagner");
      await appli.waitForTimeout(300);
      await appli.getByRole("button", {name: "J'apprends"}).click();
      await appli.waitForTimeout(2500);
      // Lot F : une réponse fausse — « Je ne sais pas » à « Je tente » — part
      // au serveur dans `rates`.
      await appli.reload();
      await appli.waitForFunction(() => { const r = document.getElementById("suivi-repere"); return r && !r.hidden && /Lou/.test(r.textContent); }, null, {timeout: 30000});
      await appli.waitForTimeout(800);
      await appli.click(".ce-case.aGagner");
      await appli.waitForTimeout(300);
      await appli.getByRole("button", {name: "Je tente"}).click();
      await appli.waitForTimeout(600);
      m.ratesAvant = Math.max(0, ...envois.filter(c => !c.lire && c.parcours && c.parcours.rates).map(c => Object.keys(c.parcours.rates).length));
      await appli.getByRole("button", {name: "Je ne sais pas"}).click();
      await appli.waitForTimeout(2500);
      m.envois = envois.map(c => (c.lire ? {lire: true, version: c.version} : {base_revision: c.base_revision, version: c.parcours && c.parcours.version,
        rates: c.parcours && c.parcours.rates ? Object.keys(c.parcours.rates).length : 0}));
      await ctx3.close();
    }
  } finally {
    await nav.close();
    s.arreter();
    site.close();
  }
  if (process.env.LOT5_FICHE) console.log(mesures.ordinateur && mesures.ordinateur.ficheBryan);
  if (SORTIE) fs.writeFileSync(path.join(SORTIE, "mesures.json"), JSON.stringify(mesures, null, 2));
  for (const [format, m] of Object.entries(mesures)) {
    const vu = Object.fromEntries(FORMATS.map(([f, v]) => [f, v.width]))[format];
    assert.deepEqual(m.erreurs, [], `${format} : aucune erreur de page`);
    assert.equal(m.largeur, vu, `${format} : Ma classe, rien ne sort sur le côté`);
    assert.equal(m.largeurEspace, vu, `${format} : Mon espace, rien ne sort sur le côté`);
    assert.equal(m.largeurAppli, vu, `${format} : l'appli, rien ne sort sur le côté`);
    assert.equal(m.tableauCache, true, `${format} : la grille remplace le tableau`);
    assert.match(m.tableau, /Noé\s+10 sur 10/, `${format} : Noé, toute la ceinture jaune`);
    assert.match(m.tableau, /Rania\s+7 sur 10/, `${format} : Rania, 7 étoiles de la jaune`);
    assert.match(m.tableau, /Camille\s+rien reçu/, `${format} : Camille, rien reçu`);
    assert.match(m.tableau, /L’ont gagnée/, `${format} : le total par étoile`);
    assert.match(m.bloque, /Ma classe, semaine par semaine[\s\S]*Sur les 4 dernières semaines : 6 élèves sur 7 ont travaillé[\s\S]*Bryan[\s\S]*Bloque : Les relations des bases\s+« Je tente » raté 3 fois/, `${format} : Bryan bloque`);
    assert.equal((m.bloque.match(/Bloque :/g) || []).length, 2, `${format} : deux élèves bloquent, pas les autres`);
    assert.match(m.bloque, /Camille[\s\S]*Pas encore commencé/, `${format} : Camille, pas encore commencé`);
    assert.match(m.reprendre.texte, /Les erreurs qui reviennent · sur les 4 dernières semaines[\s\S]*Les étoiles où plusieurs élèves bloquent/, `${format} : À reprendre, ses deux parties`);
    assert.ok(m.bulle.avant.length > 3, `${format} : la bulle montre des prénoms`);
    assert.deepEqual(m.bulle.apres, {cachee: true, texte: ""}, `${format} : la période change, la bulle des prénoms part`);
    assert.match(m.annee.texte, /Depuis le début : [\s\S]*Les erreurs qui reviennent · depuis le début/, `${format} : la période change toute la page`);
    assert.ok(m.annee.colonnes > 4, `${format} : toute l'année, plus de semaines (${m.annee.colonnes})`);
    assert.equal(m.annee.largeur, vu, `${format} : toute l'année, rien ne sort sur le côté`);
    assert.match(m.ficheAnnee.texte, /^Depuis le début/, `${format} : la fiche suit la période`);
    assert.match(m.ficheAnnee.dessous, /^Depuis le début/, `${format} : la liste dessous aussi`);
    assert.ok(m.ficheAnnee.semaines >= 6, `${format} : les semaines de l'année (${m.ficheAnnee.semaines})`);
    assert.match(m.tableau, /Bryan\s+!?\s*2 sur 10/, `${format} : la ligne de Bryan`);
    assert.match(m.reprendre.texte, /Les relations des bases[\s\S]*2 élèves[\s\S]*Projeter/, `${format} : À reprendre en classe, 2 élèves et Projeter`);
    assert.match(m.reprendre.href, /defi_conversions\.html\?prof=1&etoile=P1$/, `${format} : Projeter ouvre l'étoile en mode professeur`);
    assert.ok(m.colonneNom.nom <= m.colonneNom.zone / 2, `${format} : un prénom long ne cache pas les cases (${JSON.stringify(m.colonneNom)})`);
    assert.ok(m.colonneNom.texte <= m.colonneNom.premiereCase, `${format} : le prénom long reste avant la première case (${JSON.stringify(m.colonneNom)})`);
    assert.ok(m.colonneNom.texteBloque <= m.colonneNom.suiteBloque, `${format} : la liste, le prénom long ne passe pas sous la suite (${JSON.stringify(m.colonneNom)})`);
    assert.doesNotMatch(m.apresClasse, /Bryan|Noé|Rania|Marie/, `${format} : aucun prénom de la grille en quittant l'onglet`);
    assert.ok(m.alignement.noms === 10 && m.alignement.cases === 10 && m.alignement.ecart < 0.5, `${format} : chaque nom au-dessus de sa case (${JSON.stringify(m.alignement)})`);
    assert.doesNotMatch(m.tableau, /\b[A-Z][0-9]{1,2}b?\b/, `${format} : aucun code d'étoile`);
    assert.match(m.fiche, /Ses étoiles[\s\S]*Ceinture jaune[\s\S]*10 sur 10 · gagnée/, `${format} : la fiche de Noé`);
    assert.doesNotMatch(m.fiche, /Où ça bloque/, `${format} : Noé ne bloque pas`);
    assert.match(m.ficheBryan, /Ceinture\s+jaune\s+2 sur 10[\s\S]*Bloque sur\s+1 étoile/, `${format} : Bryan, les chiffres`);
    assert.match(m.ficheBryan, /Où ça bloque[\s\S]*Les relations des bases[\s\S]*« Je tente » raté 3 fois[\s\S]*À faire : Reprendre les relations avec le matériel/, `${format} : Bryan, où il bloque et quoi faire`);
    assert.match(m.ficheBryan, /Vers une unité plus petite[\s\S]*puis partie au retour/, `${format} : Bryan, l'étoile partie`);
    assert.match(m.ficheBryan, /Sa façon de travailler[\s\S]*Par séance[\s\S]*« Je tente »[\s\S]*Réponses fausses/, `${format} : Bryan, sa façon de travailler`);
    assert.match(m.ficheBryan, /Ses étoiles[\s\S]*Les relations des bases\s+« Je tente » raté 3 fois/, `${format} : Bryan, ses étoiles par leur nom`);
    assert.match(m.ficheBryan, /Son année[\s\S]*Ses semaines[\s\S]*cette semaine/, `${format} : Bryan, son année et ses semaines`);
    assert.ok(m.ficheProjeter.length === 2 && /\?prof=1&etoile=P1$/.test(m.ficheProjeter[0]) && /etoile=C1$/.test(m.ficheProjeter[1]), `${format} : « Projeter » sur chaque carte (${m.ficheProjeter})`);
    assert.equal(m.ficheBryanAvant, false, `${format} : toutes ses erreurs sont repliées`);
    assert.ok(m.ficheBryanLarge <= 0, `${format} : rien ne sort de la fiche sur le côté (${m.ficheBryanLarge})`);
    assert.match(m.ficheBryan, /Où ça bloque[\s\S]*Les relations des bases[\s\S]*Ses erreurs sur cette étoile[\s\S]*1 m = … cm a répondu 10 cm\s; bonne réponse 100 cm/, `${format} : Bryan, les erreurs de l'étoile qui bloque`);
    assert.match(m.ficheErreurs, /Ce qui revient dans ses erreurs\s*· 9 réponses fausses depuis le/, `${format} : Bryan, ce qui revient`);
    assert.match(m.ficheErreurs, /Surtout : les longueurs : 5 sur 8, puis les contenances \(2\)\./, `${format} : Bryan, surtout les longueurs`);
    assert.match(m.ficheErreurs, /Décalage de virgule : 6 réponses sur 7 valent la bonne/, `${format} : Bryan, les décalages de virgule`);
    assert.match(m.ficheErreurs, /Étoiles : Les relations des bases \(4\)\s; Vers une unité plus petite \(3\)/, `${format} : Bryan, les étoiles`);
    assert.match(m.ficheErreurs, /une question de l’étoile · a répondu 68 cm\s; bonne réponse 130 cm/, `${format} : Bryan, le problème sans son énoncé`);
    assert.match(m.ficheErreurs, /« Je ne sais pas »\s; bonne réponse 100 cL/, `${format} : Bryan, « Je ne sais pas »`);
    assert.match(m.ficheErreurs, /une question à relier, ranger ou cocher · réponse fausse/, `${format} : Bryan, une question à relier`);
    assert.match(m.ficheErreurs, /1 kg = … g a répondu 100 g\s; bonne réponse 1 000 g/, `${format} : les milliers groupés`);
    assert.ok(m.ficheErreursLarge <= 0, `${format} : chaque erreur tient dans la fiche (${m.ficheErreursLarge})`);
    assert.doesNotMatch(m.ficheBryan, /\b[A-Z][0-9]{1,2}b?\b/, `${format} : aucun code d'étoile dans la fiche`);
    // (Menu du 23/12/2026 : la plus haute ceinture gagnée ; Rania n'en a pas encore.)
    assert.match(m.porte, /Défi conversions[\s\S]*Ceinture\s*Blanche/, `${format} : la porte de Mon espace`);
    assert.match(m.porteNeuf.texte, /Blanche/, `${format} : élève neuf, la ceinture du départ`);
    assert.equal(m.porteNeuf.ceintures, 1, `${format} : élève neuf, sa ceinture dessinée`);
    assert.doesNotMatch(m.portePanne.texte, /Blanche/, `${format} : lecture en panne, rien d'inventé`);
    assert.equal(m.portePanne.ceintures, 0, `${format} : lecture en panne, pas de ceinture`);
    assert.match(m.repere, /Lou/, `${format} : la ligne de suivi dit le prénom`);
    assert.match(m.retour[1], /Mon espace$/, `${format} : la flèche dit « Mon espace »`);
    assert.equal(m.retour[0], "https://suivi.mathsgo.re/?retour=1", `${format} : elle mène à Mon espace (?retour=1 sous un code)`);
    assert.match(m.tete.texte, /mesures\s+défi conversions/i, `${format} : le titre dans le cadre`);
    assert.deepEqual([m.tete.href, m.tete.nom, m.tete.repere], ["https://suivi.mathsgo.re/?retour=1", "Retour à Mon espace", true], `${format} : la flèche et la ligne de suivi dans le cadre`);
    // (Compté pour des lettres de 16 px : la page grandit sur les grands écrans.)
    assert.ok(m.tete.haut <= 12, `${format} : le cadre en haut de l'écran (${m.tete.haut})`);
    assert.equal(m.logo, false, `${format} : le logo du site est caché`);
    assert.doesNotMatch(m.adresse, /#b=/, `${format} : le billet a quitté l'adresse`);
    assert.equal(m.gagnees, 2, `${format} : les 2 étoiles de Lou, lues au serveur`);
    assert.ok(!m.cles.includes(m.codeLou), `${format} : aucune clé ne dit le code`);
    assert.ok(m.envois.some(e => e.lire && e.version === 5), `${format} : la lecture dit la version 5`);
    assert.ok(m.envois.some(e => e.version === 5 && Number.isInteger(e.base_revision)), `${format} : le geste est parti, en version 5 (${JSON.stringify(m.envois)})`);
    // Lou garde ses erreurs d'une taille d'écran à l'autre : l'envoi en
    // porte une de plus que la lecture d'avant.
    assert.ok(m.envois.some(e => e.version === 5 && e.rates === m.ratesAvant + 1), `${format} : « Je ne sais pas » est parti dans les réponses fausses (avant ${m.ratesAvant} ; ${JSON.stringify(m.envois)})`);
  }
  console.log(`Défi conversions, lot 5 : recette des écrans réussie (${MOTEUR}, ${FORMATS.map(f => f[0]).join(", ")}).`);
})().catch(e => { console.error(e); process.exit(1); });
