// Recette des écrans du lot 5e-A de Défi calcul (02/12/2026) : la vraie page,
// servie en local, un élève connecté par code (serveur de suivi simulé), ou un
// visiteur sans code.
//
//   node tests/defi-calcul-lot-5e-A-ecrans.cjs
//   SORTIE=captures/ … : les captures ; RACINE_DEPOT=<autre dépôt> AVANT=1 : les
//   mêmes écrans sur un autre dépôt (la planche « avant »), sans les contrôles.
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   carte     six onglets sur une rangée, comme avant (le réglage par défaut :
//             rien de la 5e) ; sous le nom de la ceinture, la classe et le
//             compte (« La 6e · 0 étoile sur 24 »), sur une ligne ; M11-3 au
//             bout de « Je multiplie, je divise » ; « ?essai=1 » sans code :
//             toujours six étages tant que la 5e n'a pas d'étoile ;
//   tente     « Je tente » de « Quotient et reste : diviseur à deux chiffres » :
//             deux cases (« Le quotient », « Le reste »), juste, faux sur une ;
//   apprends  J'apprends avec le dessin : le multiple, le quotient, le reste ;
//             l'échelle des multiples sous la barre quand les parts sont
//             comptées ;
//   exemple   l'écran « Un exemple » de la leçon (17, 34, 51, 68, 85) ;
//   prof      (PHP) « Ma classe », « Jusqu'à quelle ceinture » : la 6e par
//             défaut, « Ceinture violette · 5e (en préparation) » en plus.
// Le cadre tient entier à l'ordinateur ; rien ne sort sur le côté.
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
const PAGE_ESSAI = "/outils/calcul_mental/defi_calcul_modules.html?test&essai=1";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = process.env.AVANT === "1";
const SEULEMENT = process.env.SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

function servir() {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}
const pause = async (p, ms) => { await p.clock.runFor(ms); await p.waitForTimeout(30); };
const appel = (p, n, ...a) => p.evaluate(([n, a]) => window.__MATHSGO_DEFI_CALCUL_TEST__[n](...a), [n, a]);
async function ouvrir(nav, base, largeur, hauteur, {sansCode = false, page = PAGE, etage = 0} = {}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date("2026-12-02T09:00:00+04:00")});
  await p.addInitScript(sansCode => { try { localStorage.clear(); sessionStorage.clear(); if (!sansCode) sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; }, sansCode);
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: etage ? {"defi-calcul": {etage}} : {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + page);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
const taper = async (p, t) => { for (const c of String(t)) if (/[0-9]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 60); };
const valider = async p => { await p.click("#validate"); await pause(p, 200); };
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
// Les deux cases : leurs classes, leurs noms (lecteur d'écran), leur texte.
const cases = p => p.evaluate(() => [...document.querySelectorAll("#inline-answer-num, #inline-answer-den")].map(e => ({classe: e.className, nom: e.getAttribute("aria-label"), texte: e.textContent.trim()})));
// Une réponse en deux cases, au pavé : la première, Valider (la case vide), la seconde.
async function deuxCases(p, x, y) { await taper(p, x); await valider(p); await taper(p, y); }
// Une réponse juste, quel que soit le calcul (pour avancer dans un « Je tente »).
async function repondreJuste(p, calcul) {
  const ecrite = CORE.ecrireReponse(calcul, calcul.reponse);
  const parts = CORE.nombreDeCases ? (CORE.nombreDeCases(calcul.texte) >= 2 ? ecrite.split("/") : [ecrite]) : [ecrite];
  for (let i = 0; i < parts.length; i += 1) { await taper(p, parts[i]); await valider(p); }
  await pause(p, 1500);
}

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}


// ------------------------------------------------- la page « Ma classe »
function phpPresent() { try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; } }
async function demarrerServeur(etats) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-5e-A-"));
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
  await api({action: "eleves.ajouter", classe_id: classe, nombre: prenoms.length}, jeton);
  const ids = ((await api({action: "tableau", classe_id: classe, appli: "defi-calcul"}, jeton)).eleves || []).map(e => e.id).sort((a, b) => a - b);
  for (let i = 0; i < prenoms.length; i += 1) await api({action: "eleves.nommer", eleve_id: ids[i], prenom: prenoms[i], initiale: ""}, jeton);
  const jour = P.jourLocal();
  const sql = prenoms.map((pr, i) => `INSERT INTO progressions (eleve_id, appli, donnees, maj_le, revision, donnees_avant) VALUES (${ids[i]}, 'defi-calcul', '${JSON.stringify(etats[pr]).replace(/'/g, "''")}', '${jour}T08:00:00.000000Z', 1, NULL);`).join("\n");
  fs.writeFileSync(path.join(dossier, "seed.sql"), sql);
  cp.execFileSync("php", ["-r", `$p=new PDO("sqlite:${base}"); $p->exec(file_get_contents($argv[1]));`, path.join(dossier, "seed.sql")]);
  return {url, connexion, arreter: () => php.kill()};
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log(`Recette du lot 5e-A${AVANT ? " (avant)" : ""}`);
  for (const [largeur, hauteur] of [[390, 844], [1366, 657]]) {
    const f = `${largeur}x${hauteur}`;
    // (Lot « le jour validé » : la 5e est ouverte par défaut — ici, une classe réglée sur la 6e.)
    await cas(`${f} carte : six onglets, la classe sous la ceinture, M11-3 au bout de sa ligne`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {etage: 6});
      await photo(s.p, `${f}-carte-cp`);
      const onglets = await s.p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].length);
      assert.equal(onglets, 6);
      await s.p.evaluate(() => document.querySelectorAll("#carte-etages .ck-onglet")[5].click());
      await pause(s.p, 300);
      await photo(s.p, `${f}-carte-6e`);
      await tient(s.p, largeur, hauteur, "la carte, la 6e");
      if (!AVANT) {
        assert.equal(await s.p.evaluate(() => document.getElementById("carte-etages").classList.contains("deux-rangs")), false, "une rangée");
        const porteur = await s.p.evaluate(() => { const b = document.querySelector("#carte-porteur .txt b"); const sp = document.querySelector("#carte-porteur .txt span");
          return {nom: b.textContent, compte: sp.textContent, hb: b.getBoundingClientRect().height, hs: sp.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(sp).lineHeight) || 0}; });
        assert.equal(porteur.nom, "Ceinture bleue");
        assert.equal(espaces(porteur.compte), ATTENDU.compte(CORE, 6));
        assert.ok(porteur.hs < 26, `le compte tient sur une ligne (${porteur.hs} px)`);
        const derniere = await s.p.evaluate(() => { const l = [...document.querySelectorAll(".ck-ligne")].find(x => x.querySelector("h3 span").textContent.includes("Je multiplie, je divise")); return [...l.querySelectorAll(".ck-case")].map(c => c.dataset.cle); });
        assert.deepEqual(derniere, ATTENDU.ligne(CORE, 6, "Je multiplie, je divise"));
        // Tous les onglets : le compte sur une ligne, le cadre ne bouge pas.
        const hauteurs = [];
        for (let i = 0; i < 6; i += 1) {
          await s.p.evaluate(k => document.querySelectorAll("#carte-etages .ck-onglet")[k].click(), i);
          await pause(s.p, 200);
          hauteurs.push(await s.p.evaluate(() => [Math.round(document.querySelector("#carte-porteur .txt span").getBoundingClientRect().height), Math.round(document.getElementById("carte-continuer").getBoundingClientRect().top)]));
        }
        assert.equal(new Set(hauteurs.map(h => h[0])).size, 1, `le compte, même hauteur partout : ${hauteurs}`);
        if (largeur >= 1024) assert.equal(new Set(hauteurs.map(h => h[1])).size, 1, `« Continuer » ne bouge pas : ${hauteurs}`);
      }
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    // (Lot 5e-A2 : la 5e a ses six relatifs — sept étages avec « ?essai=1 ».)
    await cas(`${f} carte, visiteur sans code avec « ?essai=1 » : les ceintures ouvertes, la 5e a ses relatifs`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {sansCode: true, page: PAGE_ESSAI});
      assert.equal(await s.p.evaluate(() => document.querySelectorAll("#carte-etages .ck-onglet").length), AVANT ? 6 : ATTENDU.OUVERTES);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    await cas(`${f} M11-3 « Je tente » : deux cases, juste puis faux sur une case`, async () => {
      for (const mode of ["juste", "une"]) {
        const s = await ouvrir(nav, base, largeur, hauteur);
        assert.ok(await appel(s.p, "tenter", "M11", 3));
        await pause(s.p, 600);
        const c = await appel(s.p, "calcul");
        assert.match(espaces(c.texte), /^\d+ = □ × \d+ \+ □$/);
        if (mode === "juste") await photo(s.p, `${f}-M11-3-tente-vide`);
        const [x, y] = c.attendus;
        if (!AVANT) {
          const noms = (await cases(s.p)).map(k => k.nom);
          assert.match(noms[0], /^Le quotient/);
          assert.match(noms[1], /^Le reste/);
        }
        await taper(s.p, x); await valider(s.p);
        await taper(s.p, mode === "juste" ? y : (y + 1) % c.donnees.d); await valider(s.p);
        await pause(s.p, 300);
        await photo(s.p, `${f}-M11-3-tente-${mode}`);
        await tient(s.p, largeur, hauteur, `M11-3 ${mode}`);
        const k = await cases(s.p);
        const attendu = mode === "juste" ? ["is-correct", "is-correct"] : ["is-correct", "is-wrong"];
        k.forEach((z, i) => assert.ok(z.classe.includes(attendu[i]), `case ${i + 1} : ${z.classe}`));
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      }
    });
    await cas(`${f} M11-3 J'apprends avec le dessin : le multiple, le quotient, le reste ; pas d'échelle sous la barre`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur);
      // (Lot « faisable de tête », 24/12 : plus de table de 13 ; 12, 15, 20…)
      assert.ok(await appel(s.p, "poser", "M11", 3, "82 = □ × 12 + □", "image"));
      await pause(s.p, 600);
      const c = await appel(s.p, "calcul");
      assert.deepEqual(c.attendus, [6, 10]);
      await photo(s.p, `${f}-M11-3-etapes-1`);
      assert.match(espaces(await s.p.evaluate(() => document.querySelector(".dc-phrase").textContent)), /^Dans la table de 12, juste avant 82 :/);
      await tient(s.p, largeur, hauteur, "étape 1");
      await taper(s.p, 72); await valider(s.p); await pause(s.p, 300);
      await taper(s.p, 6); await valider(s.p); await pause(s.p, 300);
      await photo(s.p, `${f}-M11-3-etapes-3`);
      const textes = await s.p.evaluate(() => [...document.querySelectorAll("svg.dc-paquets text")].map(t => t.textContent.trim()));
      // (Correctif 5e-A, choix de Gwenaël : plus d'échelle des multiples sous la barre.)
      if (!AVANT) ["24", "36", "48", "60"].forEach(m => assert.ok(!textes.includes(m), `${m} n'est plus sous la barre : ${textes.join(" ")}`));
      await tient(s.p, largeur, hauteur, "étape 3");
      await taper(s.p, 10); await valider(s.p); await pause(s.p, 600);
      await photo(s.p, `${f}-M11-3-etapes-fin`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    await cas(`${f} M11-3 « Un exemple » : la leçon, 17, 34, 51, 68, 85`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(s.p, "apprendre", "M11", 3));
      await pause(s.p, 900);
      await photo(s.p, `${f}-M11-3-exemple`);
      await tient(s.p, largeur, hauteur, "l'exemple");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }
  // La page « Ma classe » (vrai serveur PHP) : « Jusqu'à quelle ceinture » gagne la 5e, en préparation ; le défaut reste la 6e.
  if (phpPresent()) {
    const s = await demarrerServeur({"Inès": P.creerParcours()});
    for (const [format, vp] of [["telephone", {width: 390, height: 844}], ["ordinateur", {width: 1366, height: 657}]]) {
      // (Lot « le jour validé » : la 5e est le défaut, plus « en préparation ».)
      await cas(`${format} prof : « Jusqu'à quelle ceinture » — la 5e par défaut`, async () => {
        const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
        await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
        const page = await ctx.newPage();
        const erreurs = [];
        page.on("pageerror", e => erreurs.push(String(e)));
        await page.goto(s.url + "/prof/index.php");
        await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 1, null, {timeout: 30000});
        await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
        await page.waitForTimeout(1200);
        await page.evaluate(() => document.getElementById("regler-appli").click());
        await page.waitForTimeout(600);
        await page.evaluate(() => document.getElementById("regler-defi-calcul-palier").scrollIntoView({block: "start"}));
        await page.waitForTimeout(200);
        if (SORTIE) { fs.mkdirSync(SORTIE, {recursive: true}); await page.screenshot({path: path.join(SORTIE, `prof-${format}-reglage.png`)}); }
        const reglage = espaces(await page.evaluate(() => document.getElementById("regler-corps").innerText));
        if (!AVANT) {
          // (Lot 4e-A1 : la 4e, en préparation, après la 5e.)
          assert.match(reglage, /Ceinture bleue · 6e Ceinture violette · 5e Ceinture marron · 4e .*Tout est ouvert jusqu’à cette ceinture\./, reglage.slice(0, 400));
          const coche = await page.evaluate(() => { const i = [...document.querySelectorAll('input[name="regler-defi-calcul-palier"]')].find(x => x.checked); return i && i.value; });
          assert.equal(coche, String(ATTENDU.OUVERTES), "le défaut : la dernière ceinture ouverte");
          const xs = await page.evaluate(() => [...document.querySelectorAll('input[name="regler-defi-calcul-palier"]')].map(i => Math.round(i.getBoundingClientRect().left)));
          assert.equal(new Set(xs).size, 1, "les ceintures l'une sous l'autre");
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, "rien ne sort sur le côté");
        }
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
