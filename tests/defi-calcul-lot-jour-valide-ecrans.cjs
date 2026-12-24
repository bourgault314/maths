// Recette des écrans du lot « le jour validé » de Défi calcul (04/12/2026) :
// la vraie page de l'appli (serveur de suivi simulé), puis le vrai serveur
// PHP (la page « Ma classe » et Mon espace).
//
//   node tests/defi-calcul-lot-jour-valide-ecrans.cjs
//   SORTIE=captures/ … : les captures ; RACINE_DEPOT=<autre dépôt> AVANT=1 :
//   les mêmes écrans sur un autre dépôt (la planche « avant »), sans les
//   contrôles.
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   carte     un élève dont la classe n'a rien réglé : sept onglets, la 5e
//             au bout (avant : six) ;
//   espace    Mon espace d'une élève qui a seulement raté un « Je tente »
//             depuis la carte aujourd'hui : le jour est vert (avant : non) ;
//   reglage   « Ma classe », « Jusqu'à quelle ceinture » : la 5e cochée par
//             défaut, sans « (en préparation) » ;
//   grille    « Où en est chacun » : l'onglet de la 5e s'appelle « 5e · 28 »
//             (avant : « 7 · 28 ») ;
//   fiche     la fiche de l'élève, « Activité » : le jour d'aujourd'hui, la
//             ligne de Défi calcul avec le nom du module.
// Rien ne sort sur le côté.
"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const ATTENDU = require("./outils-carte-attendue.cjs");
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = process.env.AVANT === "1";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const FORMATS = [["telephone", 390, 844], ["ordinateur", 1366, 657]];

function servir() {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }
async function large(p, quoi) { assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${quoi} : rien ne sort sur le côté`); }

let echecs = 0;
async function cas(nom, f) {
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}

// ------------------------------------------------- la carte de l'élève
async function ouvrirCarte(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date("2026-12-04T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    // La classe n'a rien réglé : « reglages » vide.
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) { await p.clock.runFor(100); await p.waitForTimeout(30); }
  return {ctx, p, erreurs};
}

// ------------------------------------------------- le serveur PHP
function phpPresent() { try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; } }
async function demarrerServeur(etats) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-jour-valide-"));
  fs.cpSync(path.join(RACINE, "_serveur/public"), dossier, {recursive: true});
  const base = path.join(dossier, "test.sqlite").replace(/\\/g, "/");
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${base}'], 'origines' => ['https://mathsgo.re'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG', 'records_depuis' => '2026-01-01T00:00:00.000000Z'];\n`);
  const port = await new Promise(resolve => { const t = require("node:net").createServer(); t.listen(0, "127.0.0.1", () => { const n = t.address().port; t.close(() => resolve(n)); }); });
  const php = cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], {stdio: "ignore"});
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i += 1) { try { await fetch(url + "/api/eleve.php", {method: "POST", body: "{}"}); break; } catch (_) { await new Promise(r => setTimeout(r, 200)); } }
  const api = async (corps, jeton) => (await (await fetch(url + "/api/prof.php", {method: "POST", headers: Object.assign({"Content-Type": "application/json"}, jeton ? {Authorization: `Bearer ${jeton}`} : {}), body: JSON.stringify(corps)})).json());
  await fetch(url + "/installer.php", {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({jeton: "JETON-DE-TEST-ASSEZ-LONG", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})});
  const connexion = async () => (await api({action: "connexion", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})).jeton;
  const jeton = await connexion();
  const classe = (await api({action: "classes.creer", libelle: "405", applis: ["defi-calcul"]}, jeton)).id;
  const prenoms = Object.keys(etats);
  const ajoutes = (await api({action: "eleves.ajouter", classe_id: classe, nombre: prenoms.length}, jeton)).eleves || [];
  const ids = ((await api({action: "tableau", classe_id: classe, appli: "defi-calcul"}, jeton)).eleves || []).map(e => e.id).sort((a, b) => a - b);
  const codes = {};
  for (let i = 0; i < prenoms.length; i += 1) {
    await api({action: "eleves.nommer", eleve_id: ids[i], prenom: prenoms[i], initiale: ""}, jeton);
    const a = ajoutes.find(e => e.id === ids[i]);
    codes[prenoms[i]] = a && a.code;
  }
  const jour = P.jourLocal();
  const sql = prenoms.map((pr, i) => `INSERT INTO progressions (eleve_id, appli, donnees, maj_le, revision, donnees_avant) VALUES (${ids[i]}, 'defi-calcul', '${JSON.stringify(etats[pr]).replace(/'/g, "''")}', '${jour}T08:00:00.000000Z', 1, NULL);`).join("\n");
  fs.writeFileSync(path.join(dossier, "seed.sql"), sql);
  cp.execFileSync("php", ["-r", `$p=new PDO("sqlite:${base}"); $p->exec(file_get_contents($argv[1]));`, path.join(dossier, "seed.sql")]);
  return {url, connexion, codes, arreter: () => php.kill()};
}
async function pageProf(nav, s, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2});
  await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
  const page = await ctx.newPage();
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(String(e)));
  await page.goto(s.url + "/prof/index.php");
  await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 1, null, {timeout: 30000});
  await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
  await page.waitForTimeout(1500);
  return {ctx, page, erreurs};
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log(`Recette du lot « le jour validé »${AVANT ? " (avant)" : ""}`);
  for (const [format, largeur, hauteur] of FORMATS) {
    await cas(`${format} carte : une classe sans réglage voit la 5e (lot « ouvrir la 4e » : et la 4e)`, async () => {
      const s = await ouvrirCarte(nav, base, largeur, hauteur);
      await photo(s.p, `${format}-carte`);
      const onglets = await s.p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].map(o => o.textContent.trim()));
      if (!AVANT) assert.equal(onglets.length, ATTENDU.OUVERTES, onglets.join(" | ")); // (lot « ouvrir la 4e » : huit)
      await s.p.evaluate(() => { const o = [...document.querySelectorAll("#carte-etages .ck-onglet")].pop(); o.click(); });
      await s.p.clock.runFor(300); await s.p.waitForTimeout(50);
      await photo(s.p, `${format}-carte-dernier-onglet`);
      if (!AVANT) {
        const porteur = espaces(await s.p.evaluate(() => document.querySelector("#carte-porteur .txt").textContent));
        assert.ok(porteur.includes(ATTENDU.compte(CORE, ATTENDU.OUVERTES)), porteur); // (lot « ouvrir la 4e » : la dernière, la 4e)
      }
      await large(s.p, "la carte");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }
  if (phpPresent()) {
    // Inès : un « Je tente » raté depuis la carte, aujourd'hui, sans séance. Noé : rien.
    const aujourdhui = P.jourLocal();
    const carte = CORE.carte();
    const ines = P.appliquerTentative(P.creerParcours(), {module: "A1", niveau: 1, reponses: [{juste: false, ms: 1500}, {juste: false, ms: 1500}], causes: {}}, {aujourdhui, carte}).parcours;
    const s = await demarrerServeur({"Inès": ines, "Noé": P.creerParcours()});
    const nomA1 = CORE.moduleDe("A1").nom;
    for (const [format, largeur, hauteur] of FORMATS) {
      await cas(`${format} prof : « Jusqu'à quelle ceinture » — la 4e par défaut (lot « ouvrir la 4e »)`, async () => {
        const {ctx, page, erreurs} = await pageProf(nav, s, largeur, hauteur);
        await page.evaluate(() => document.getElementById("regler-appli").click());
        await page.waitForTimeout(600);
        await page.evaluate(() => document.getElementById("regler-defi-calcul-palier").scrollIntoView({block: "start"}));
        await page.waitForTimeout(200);
        await photo(page, `prof-${format}-reglage`);
        const reglage = espaces(await page.evaluate(() => document.getElementById("regler-corps").innerText));
        if (!AVANT) {
          // (Lot 4e-A1 : seule la 4e est « en préparation ».)
          assert.doesNotMatch(reglage, /5e \(en préparation\)/);
          const coche = await page.evaluate(() => { const i = [...document.querySelectorAll('input[name="regler-defi-calcul-palier"]')].find(x => x.checked); return i && i.value; });
          assert.equal(coche, String(ATTENDU.OUVERTES), "le défaut : la dernière ceinture ouverte");
        }
        await large(page, "le réglage");
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
      await cas(`${format} prof : « Où en est chacun » — l'onglet de la 5e dit « 5e »`, async () => {
        const {ctx, page, erreurs} = await pageProf(nav, s, largeur, hauteur);
        await page.evaluate(() => { const d = document.getElementById("dc-ouest"); d.open = true; d.scrollIntoView({block: "start"}); });
        await page.waitForTimeout(400);
        const onglets = await page.evaluate(() => [...document.querySelectorAll("#dc-ouest-paliers button")].map(b => b.textContent.trim()));
        await page.evaluate(() => { const b = [...document.querySelectorAll("#dc-ouest-paliers button")].pop(); if (b) b.click(); });
        await page.waitForTimeout(400);
        await page.evaluate(() => document.getElementById("dc-ouest").scrollIntoView({block: "start"}));
        await photo(page, `prof-${format}-grille`);
        if (!AVANT) {
          // (Lot « ouvrir la 4e » : la 4e est la dernière ; la 5e dit toujours « 5e ».)
          assert.ok(onglets.includes(`5e · ${ATTENDU.etoiles(CORE, 7)}`), onglets.join(" | "));
          assert.ok(onglets.includes(`4e · ${ATTENDU.etoiles(CORE, 8)}`), onglets.join(" | "));
          assert.ok(onglets.every(t => !/^\d+ ·/.test(t)), onglets.join(" | "));
        }
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
      await cas(`${format} prof : la fiche d'Inès — aujourd'hui, Défi calcul, ${nomA1}`, async () => {
        const {ctx, page, erreurs} = await pageProf(nav, s, largeur, hauteur);
        await page.evaluate(() => { const b = [...document.querySelectorAll("button.lc-lien")].find(x => x.textContent.includes("Inès")); b.click(); });
        await page.waitForTimeout(1200);
        // « Défi calcul » : le jour sans séance finie n'invente pas de séance.
        const fiche = espaces(await page.evaluate(() => document.getElementById("fenetre-eleve").innerText));
        if (!AVANT) assert.doesNotMatch(fiche, /[1-9]\d* séances? finies?/, fiche);
        await photo(page, `prof-${format}-fiche-defi-calcul`);
        // « Vue d'ensemble » : « Activité », le jour par jour.
        await page.evaluate(() => { const b = [...document.querySelectorAll("#fenetre-eleve button, #fenetre-eleve [role=tab]")].find(x => /Vue d.ensemble/.test(x.textContent)); if (b) b.click(); });
        await page.waitForTimeout(800);
        const texte = espaces(await page.evaluate(() => document.getElementById("fenetre-eleve").innerText));
        await page.evaluate(() => { const h = [...document.querySelectorAll("#fenetre-eleve h3")].find(x => x.textContent.trim() === "Activité"); if (h) h.scrollIntoView({block: "start"}); });
        await page.waitForTimeout(200);
        await photo(page, `prof-${format}-fiche`);
        if (!AVANT) {
          assert.doesNotMatch(texte, /Aucun jour de travail pour l’instant/, texte.slice(0, 600));
          assert.ok(texte.includes(nomA1), `la ligne dit le module : ${texte.slice(0, 600)}`);
        }
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
      await cas(`${format} Mon espace d'Inès : aujourd'hui est vert`, async () => {
        const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: largeur <= 620, isMobile: largeur <= 620});
        await ctx.addInitScript(code => { sessionStorage.setItem("mathsgo-suivi-code", code); }, s.codes["Inès"]);
        const page = await ctx.newPage();
        const erreurs = [];
        page.on("pageerror", e => erreurs.push(String(e)));
        await page.goto(s.url + "/");
        await page.waitForTimeout(1500);
        // « C'est toujours toi ? » : le code se retape.
        if (await page.evaluate(() => /toujours toi/i.test(document.body.innerText))) {
          await page.keyboard.type(s.codes["Inès"]);
          await page.waitForTimeout(300);
          await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => x.textContent.trim() === "Entrer" && x.offsetParent); if (b) b.click(); });
        }
        await page.waitForTimeout(3000);
        await page.evaluate(() => { const x = document.getElementById("semaine"); if (x && !x.hidden) x.scrollIntoView({block: "center"}); });
        await page.waitForTimeout(300);
        await photo(page, `espace-${format}`);
        const faits = await page.evaluate(() => document.querySelectorAll("#semaine-jours .fait").length);
        if (!AVANT) assert.ok(faits >= 1, `un jour vert (${faits})`);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
    s.arreter();
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec.` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
