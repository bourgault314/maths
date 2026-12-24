// Recette des écrans du lot 4e-A1 de Défi calcul (04/12/2026, nuit) : « La
// 4e » cachée, et la ligne « Relatifs : × et ÷ ». La vraie page, servie en
// local ; le serveur de suivi simulé ; puis le vrai serveur PHP (la page
// « Ma classe »).
//
//   node tests/defi-calcul-lot-4e-A1-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches) ; RACINE_DEPOT=<autre
//   dépôt> AVANT=1 : les mêmes écrans sur un autre dépôt, sans les contrôles
//   (la planche « avant »).
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   carte     une classe sans réglage : sept ceintures, pas de 4e ; un élève
//             réglé « jusqu'à la 4e » : huit (au téléphone, cinq puis trois,
//             centrées), « La 4e · 0 étoile sur 5 », la ligne « Relatifs :
//             × et ÷ » ; les onglets ne bougent pas d'un étage à l'autre ;
//             le mode professeur, sans code : la 4e ;
//   tente     un « Je tente » de chaque étoile, joué jusqu'au bout : « 8
//             calculs · 7 justes » (« 6 · 5 » pour « Plusieurs facteurs »),
//             la touche « − », la case bleue, gagné ;
//   aides     chaque aide pendant le calcul (jamais la réponse), puis la
//             correction ; le signe oublié et sa bulle ;
//   lecon     « On te montre » de « Multiplier deux relatifs » : les paquets
//             de jetons ;
//   prof      « Jusqu'à quelle ceinture » : « Ceinture marron · 4e (en
//             préparation) », la 5e cochée par défaut ; « Où en est
//             chacun » avec un élève réglé à 8 : l'onglet « 4e · 5 ».
// Rien ne sort sur le côté ; à l'ordinateur, le cadre tient entier.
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
const CARTE = CORE.carte();
const JOUR = "2026-12-05";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = process.env.AVANT === "1";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const BLEU = "rgb(7, 85, 184)";
const FORMATS = [["telephone", 390, 844], ["ordinateur", 1366, 657]];
const ETOILES = ["R5-1", "R5-2", "R5-3", "R6-1", "R6-2"];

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
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const texte = (p, s) => p.evaluate(sel => { const e = document.querySelector(sel); return e ? e.innerText : ""; }, s).then(espaces);
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
let echecs = 0;
async function cas(nom, f) {
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
// Les étoiles d'avant dans la ligne, gagnées hier.
function avantGagnees(cle) {
  const ligne = (CORE.LIGNES[8] || [[null, []]]).find(([, cles]) => cles.includes(cle));
  let p = P.creerParcours();
  if (!ligne) return p;
  ligne[1].slice(0, ligne[1].indexOf(cle)).forEach(k => {
    const [m, n] = k.split("-");
    const reponses = Array.from({length: CORE.tailleTentative(k)}, () => ({juste: true, ms: 2000}));
    p = P.appliquerTentative(p, {module: m, niveau: +n, reponses}, {aujourdhui: "2026-12-04", carte: CARTE, palier: 8}).parcours;
  });
  return p;
}
async function ouvrir(nav, base, largeur, hauteur, {reglages = {}, parcours = null, code = true, requete = ""} = {}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(avecCode => { try { localStorage.clear(); sessionStorage.clear(); if (avecCode) sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; }, code);
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages});
    if (c.lire) return ok({ok: true, existe: true, parcours: parcours || P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE + requete);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
const HUIT = {"defi-calcul": {etage: 8}};
const onglets = p => p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].map(o => { const b = o.getBoundingClientRect(); return {t: o.textContent.trim(), x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), d: Math.round(b.right)}; }));
const taper = async (p, t) => { for (const c of String(t).replace(/-/g, "−").replace(/[\s  ]/g, "")) if (/[0-9,−]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 80); };
const valider = async p => { await p.click("#validate"); await pause(p, 300); };
async function toucherEtoile(p, cle) {
  for (let n = 0; n < 10; n += 1) {
    if (await p.evaluate(c => Boolean(document.querySelector(`#carte-lignes [data-cle="${c}"]`)), cle)) break;
    const fait = await p.evaluate(n => { const b = document.querySelectorAll("#carte-etages button")[n]; if (b) b.click(); return Boolean(b); }, n);
    if (!fait) break;
    await pause(p, 300);
  }
  await p.click(`#carte-lignes [data-cle="${cle}"]`);
  await pause(p, 400);
}
const laCase = p => p.evaluate(() => {
  const e = document.querySelector("#expression .inline-answer.est-active") || document.getElementById("inline-answer");
  if (!e) return null;
  const s = getComputedStyle(e);
  return {classe: e.className, bord: s.borderTopColor};
});
// Un calcul d'une étoile, par son forme (dans les tirages de J'apprends).
function trouver(cle, test) {
  for (let g = 1; g <= 200; g += 1) {
    const s = CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25});
    const c = [...s, ...(s.reserve || [])].find(test);
    if (c) return c;
  }
  return null;
}
// Les aides à montrer : [étoile, nom, choix du calcul].
const AIDES_VUES = [
  ["R5-1", "paquets", c => c.forme === "m-neg-droite" && Math.abs(c.donnees.facteurs[0]) <= 5],
  ["R5-1", "deux-negatifs", c => c.forme === "m-deux-neg"],
  ["R5-1", "decimal", c => c.forme === "m-decimal" && !Number.isInteger(c.reponse)],
  ["R5-2", "quotient", c => c.forme === "m-quot-neg" && c.donnees.diviseur < 0],
  ["R5-2", "facteur-manquant", c => c.forme === "m-manque-pos"],
  ["R5-3", "trois-facteurs", c => c.forme === "m-trois-impair"],
  ["R5-3", "quatre-facteurs", c => c.forme === "m-quatre"],
  ["R5-3", "cinq-facteurs", c => c.forme === "m-cinq" && c.donnees.facteurs.filter(x => x < 0).length >= 3],
  // (Lot « compléter le cycle 4 » : « Les quatre opérations », une aide par opération.)
  ["R6-1", "somme", c => c.forme === "o4-plus" && c.donnees.cas === "signes contraires"],
  ["R6-1", "difference", c => c.forme === "o4-moins" && c.donnees.cas === "moins un négatif"],
  ["R6-1", "produit", c => c.forme === "o4-fois" && c.donnees.cas === "signes contraires"],
  ["R6-1", "quotient", c => c.forme === "o4-div" && c.donnees.cas === "deux négatifs"],
  ["R6-2", "enchainer", c => c.forme === "e-prod-d"]
];

// ------------------------------------------------- le serveur PHP
function phpPresent() { try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; } }
async function demarrerServeur() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-4e-A1-"));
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
  await api({action: "eleves.ajouter", classe_id: classe, nombre: 2}, jeton);
  const ids = ((await api({action: "tableau", classe_id: classe, appli: "defi-calcul"}, jeton)).eleves || []).map(e => e.id).sort((a, b) => a - b);
  await api({action: "eleves.nommer", eleve_id: ids[0], prenom: "Essai", initiale: ""}, jeton);
  await api({action: "eleves.nommer", eleve_id: ids[1], prenom: "Noé", initiale: ""}, jeton);
  // Le compte d'essai, réglé « jusqu'à la 4e » (refusé avant le lot).
  const regle = await api({action: "eleves.reglages", eleve_id: ids[0], avant: {}, reglages: {"defi-calcul": {etage: 8}}, etages: 8}, jeton);
  // (Une étoile gagnée chacun : la grille « Où en est chacun » se montre.)
  const jour = P.jourLocal();
  const un = P.appliquerTentative(P.creerParcours(), {module: "A1", niveau: 1, reponses: Array.from({length: CORE.tailleTentative("A1-1")}, () => ({juste: true, ms: 1500}))}, {aujourdhui: jour, carte: CARTE}).parcours;
  const sql = ids.map(id => `INSERT INTO progressions (eleve_id, appli, donnees, maj_le, revision, donnees_avant) VALUES (${id}, 'defi-calcul', '${JSON.stringify(un).replace(/'/g, "''")}', '${jour}T08:00:00.000000Z', 1, NULL);`).join("\n");
  fs.writeFileSync(path.join(dossier, "seed.sql"), sql);
  cp.execFileSync("php", ["-r", `$p=new PDO("sqlite:${base}"); $p->exec(file_get_contents($argv[1]));`, path.join(dossier, "seed.sql")]);
  return {url, connexion, regle, arreter: () => php.kill()};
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
  console.log(`Recette du lot 4e-A1 « la 4e cachée, les relatifs × et ÷ »${AVANT ? " (avant)" : ""}`);
  for (const [format, largeur, hauteur] of FORMATS) {
    await cas(`${format} carte : une classe sans réglage — les ceintures ouvertes, la 4e aussi`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur);
      await photo(s.p, `${format}-1-carte-sans-reglage`);
      const o = await onglets(s.p);
      assert.equal(o.length, ATTENDU.OUVERTES, o.map(x => x.t).join(" | ")); // (lot « ouvrir la 4e »)
      await large(s.p);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    await cas(`${format} carte : un élève réglé « jusqu'à la 4e » — huit ceintures, « La 4e »`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT});
      await photo(s.p, `${format}-2-carte-reglee-8`);
      const o = await onglets(s.p);
      if (!AVANT) {
        assert.equal(o.length, 8, o.map(x => x.t).join(" | "));
        if (largeur < 700) {
          // (Lot « onglet Séries », planche M-2 D : un seul rang, qui glisse.)
          assert.equal(new Set(o.map(x => x.y)).size, 1, `un rang : ${JSON.stringify(o)}`);
        }
      }
      await s.p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].pop().click());
      await pause(s.p, 400);
      await photo(s.p, `${format}-3-carte-4e`);
      if (!AVANT) {
        const apres = await onglets(s.p);
        // (Le rang glisse vers la ceinture ouverte : leur place dans le rang, pas dans l’écran.)
        const place = l => l.map(x => [Math.round(x.x - l[0].x), x.y, x.w]);
        assert.deepEqual(place(apres), place(o), "les onglets ne bougent pas");
        const porteur = espaces(await s.p.evaluate(() => document.querySelector("#carte-porteur .txt").textContent));
        assert.match(porteur, /Ceinture marron/);
        assert.ok(porteur.includes(ATTENDU.compte(CORE, 8)), porteur); // (lot 4e-B2 : onze de plus) // (lot 4e-A2 : sept étoiles de plus ; lot 4e-B1 : huit de plus)
        const lignes = await texte(s.p, "#carte-lignes");
        assert.match(lignes, /Relatifs : × et ÷/, lignes);
        assert.equal(await s.p.evaluate(() => document.querySelectorAll("#carte-lignes [data-cle]").length), ATTENDU.etoiles(CORE, 8)); // (lot « compléter le cycle 4 » : deux de plus) // (lot 4e-B2 : onze de plus) // (lot 4e-A2 : la ligne des fractions ; lot 4e-B1 : les puissances et les racines)
      }
      await large(s.p);
      await tient(s.p, largeur, hauteur, "la carte de la 4e");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    await cas(`${format} mode professeur, sans code : la 4e`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {code: false, requete: "&prof=1"});
      await s.p.evaluate(() => { const o = [...document.querySelectorAll("#carte-etages .ck-onglet")].pop(); if (o) o.click(); });
      await pause(s.p, 400);
      await photo(s.p, `${format}-4-carte-prof`);
      const o = await onglets(s.p);
      if (!AVANT) assert.equal(o.length, ATTENDU.toutes(CORE), o.map(x => x.t).join(" | "));
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    if (AVANT) continue;
    for (const cle of ETOILES) {
      await cas(`${format} « Je tente » de ${cle} : joué jusqu'au bout, la touche « − », la case bleue, gagné`, async () => {
        const n = CORE.tailleTentative(cle);
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT, parcours: avantGagnees(cle)});
        await toucherEtoile(s.p, cle);
        const panneau = await texte(s.p, "#panneau-corps");
        assert.match(panneau, new RegExp(`${n} calculs · ${n - 1} justes pour gagner`), panneau);
        await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => b.textContent.trim().startsWith("Je tente")).click());
        await pause(s.p, 1500);
        for (let i = 0; i < n; i += 1) {
          const c = await appel(s.p, "calcul");
          assert.ok(c, `calcul ${i + 1}`);
          const k = await laCase(s.p);
          assert.match(k.classe, /est-active/);
          assert.equal(k.bord, BLEU, "la case bleue");
          assert.equal(await s.p.evaluate(() => Boolean(document.querySelector('#play [data-key="−"]')) && getComputedStyle(document.querySelector('#play [data-key="−"]')).visibility !== "hidden"), true, "la touche « − »");
          if (i === 2) { await photo(s.p, `${format}-5-tente-${cle}`); await tient(s.p, largeur, hauteur, `« Je tente » de ${cle}`); }
          await taper(s.p, CORE.reponseEcrite(c));
          await valider(s.p);
          await pause(s.p, 2200);
        }
        await pause(s.p, 800);
        const fin = await texte(s.p, "#result");
        // (Lot 4e-A2 : la ceinture marron a douze étoiles — la dernière des relatifs ne la gagne plus.)
        assert.match(fin, new RegExp(`${n} justes sur ${n}`), fin);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
    for (const [cle, nom, choix] of AIDES_VUES) {
      await cas(`${format} l'aide de ${cle} (${nom}) : sans la réponse ; la correction ; le signe oublié`, async () => {
        const c = trouver(cle, choix);
        assert.ok(c, `${cle} ${nom} : un calcul`);
        const [m, n] = cle.split("-");
        const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT});
        assert.ok(await appel(s.p, "poser", m, +n, c.texte, "image"), c.texte);
        await pause(s.p, 700);
        const aide = await s.p.evaluate(() => { const a = document.getElementById("aide"); return a && !a.hidden ? a.innerText + " " + a.innerHTML : ""; });
        assert.ok(aide.includes("<svg"), `${c.texte} : l'aide est là`);
        const r = espaces(CORE.formaterNombre(c.reponse));
        assert.ok(!new RegExp(`[>:=] ?${r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}<`).test(espaces(aide)), `${c.texte} : ${r} dans l'aide`);
        await tient(s.p, largeur, hauteur, `${c.texte}, l'aide`);
        await photo(s.p, `${format}-6-aide-${cle}-${nom}`);
        // Le signe oublié (une réponse fausse), puis la bonne.
        // (Lot « aides guidées », 23/12 : le produit se joue en étapes — toucher
        // les négatifs, les compter, puis le nombre après le signe déjà écrit.
        // Le signe ne peut plus s'oublier : on tape un mauvais compte.)
        // (Le facteur manquant et le quotient aussi, 24/12 : les nombres négatifs
        // du dessin se touchent tous, dans un sens ou dans l'autre.)
        const sens = () => s.p.evaluate(() => /Touche les nombres négatifs/.test(document.getElementById("aide").innerText));
        if (!c.donnees.facteurs && await sens()) {
          for (let k = 0; k < 4 && await sens(); k += 1) {
            const reste = await s.p.evaluate(() => { const g = [...document.querySelectorAll("#aide [data-geste]")].find(x => /−/.test(x.textContent) && !x.querySelector("rect[stroke='#c62828']")); if (g) g.dispatchEvent(new MouseEvent("click", {bubbles: true})); return Boolean(g); });
            await pause(s.p, reste ? 1300 : 300);
          }
          assert.equal(await sens(), false, "les nombres négatifs touchés, l'aide avance");
          const compte = await s.p.evaluate(() => /Combien de nombres négatifs/.test(document.getElementById("aide").innerText));
          assert.equal(await s.p.evaluate(() => document.querySelector('#play [data-key="−"]').hidden), true, "la touche « − » n'y est pas : le signe s'écrit tout seul");
          await taper(s.p, compte ? "3" : CORE.formaterNombre(Math.abs(c.reponse) + 1));
        } else if (CORE.dessinAEtapesDe(c) && c.donnees.facteurs) {
          const negatifs = c.donnees.facteurs.filter(x => x < 0).length;
          for (let k = 0; k < negatifs; k += 1) {
            await s.p.evaluate(() => { const g = [...document.querySelectorAll("#aide [data-geste]")].find(x => !x.querySelector("rect[stroke='#c62828']")); g.dispatchEvent(new MouseEvent("click", {bubbles: true})); });
            await pause(s.p, 150);
          }
          await pause(s.p, 1000);
          assert.match(espaces(await s.p.evaluate(() => document.getElementById("aide").innerText)), /Combien de facteurs négatifs/);
          await taper(s.p, String(negatifs + 1));
        } else await taper(s.p, CORE.formaterNombre(-c.reponse));
        await valider(s.p);
        await pause(s.p, 400);
        await photo(s.p, `${format}-7-signe-${cle}-${nom}`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
    await cas(`${format} « On te montre » de « Multiplier deux relatifs » : 3 paquets de 5 jetons −`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {reglages: HUIT});
      await toucherEtoile(s.p, "R5-1");
      await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => /J’apprends|J'apprends/.test(b.textContent)).click());
      await pause(s.p, 1500);
      for (let k = 0; k < 4 && !(await s.p.evaluate(() => /paquets de 5 jetons/.test(document.body.innerText))); k += 1) {
        await s.p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => x.offsetParent && /^(On y va|Commencer|Suivant|Continuer)/.test(x.textContent.trim())); if (b) b.click(); });
        await pause(s.p, 900);
      }
      await photo(s.p, `${format}-8-lecon-R5-1`);
      assert.match(espaces(await s.p.evaluate(() => document.body.innerText)), /3 × \(−5\)/);
      await tient(s.p, largeur, hauteur, "la leçon");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }
  if (phpPresent()) {
    const s = await demarrerServeur();
    if (!AVANT) assert.equal(s.regle.ok, true, `le réglage 8 est accepté : ${JSON.stringify(s.regle)}`);
    for (const [format, largeur, hauteur] of FORMATS) {
      await cas(`${format} prof : « Jusqu'à quelle ceinture » — la 4e en préparation, la 5e par défaut (lot « ouvrir la 4e » : la 4e, le défaut)`, async () => {
        const {ctx, page, erreurs} = await pageProf(nav, s, largeur, hauteur);
        await page.evaluate(() => document.getElementById("regler-appli").click());
        await page.waitForTimeout(600);
        await page.evaluate(() => document.getElementById("regler-defi-calcul-palier").scrollIntoView({block: "start"}));
        await page.waitForTimeout(200);
        await photo(page, `prof-${format}-reglage`);
        const reglage = espaces(await page.evaluate(() => document.getElementById("regler-corps").innerText));
        if (!AVANT) {
          assert.match(reglage, /Ceinture marron · 4e/, reglage);
          assert.doesNotMatch(reglage, /en préparation/, reglage); // (lot « ouvrir la 4e »)
          const coche = await page.evaluate(() => { const i = [...document.querySelectorAll('input[name="regler-defi-calcul-palier"]')].find(x => x.checked); return i && i.value; });
          assert.equal(coche, String(ATTENDU.OUVERTES), "le défaut : la dernière ceinture ouverte");
        }
        await large(page);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
      await cas(`${format} prof : « Où en est chacun » — l'onglet « 4e · 33 » (un élève réglé à 8)`, async () => {
        const {ctx, page, erreurs} = await pageProf(nav, s, largeur, hauteur);
        await page.evaluate(() => { const d = document.getElementById("dc-ouest"); d.open = true; d.scrollIntoView({block: "start"}); });
        await page.waitForTimeout(400);
        const tabs = await page.evaluate(() => [...document.querySelectorAll("#dc-ouest-paliers button")].map(b => b.textContent.trim()));
        await page.evaluate(() => { const b = [...document.querySelectorAll("#dc-ouest-paliers button")].pop(); if (b) b.click(); });
        await page.waitForTimeout(400);
        await page.evaluate(() => document.getElementById("dc-ouest").scrollIntoView({block: "start"}));
        await photo(page, `prof-${format}-grille`);
        if (!AVANT) assert.ok(tabs.includes(`4e · ${ATTENDU.etoiles(CORE, 8)}`), tabs.join(" | "));
        await large(page);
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
async function large(p) { assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "rien ne sort sur le côté"); }
