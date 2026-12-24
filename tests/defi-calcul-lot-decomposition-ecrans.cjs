// Recette des écrans du lot « décomposition en deux cases » de Défi calcul
// (02/12/2026). La vraie page, servie en local, un élève connecté par code
// (serveur de suivi simulé) ; puis la vraie page « Ma classe » sur une copie
// du vrai serveur (PHP, SQLite), si PHP est là.
//
//   node tests/defi-calcul-lot-decomposition-ecrans.cjs
//   SORTIE=captures/ … : les captures ; RACINE_DEPOT=<autre dépôt> AVANT=1 : les
//   mêmes écrans sur un autre dépôt (la planche « avant »), sans les contrôles.
//
// Au téléphone (390 × 844) et à l'ordinateur (1440 × 900) :
//   tente      « Je tente » de « Fraction : entier et reste », de « décomposer,
//              recomposer, encadrer » (jusqu'à la sorte « entier ») et de
//              « Quotient et reste : paquets de 2 à 5 » : deux cases au pavé,
//              « Valider » descend dans la case vide ; juste (deux cases
//              vertes), faux sur une case (une verte, une rouge en tirets),
//              faux sur les deux ; un reste de 0 se tape et compte faux ;
//   bilan      « Mes erreurs » : la bonne valeur de la case fausse soulignée,
//              la réponse donnée écrite à la française (jamais « 7/3 ») ;
//   apprends   J'apprends avec le dessin : le multiple, l'entier (le
//              quotient), puis la ligne du calcul, l'entier déjà écrit ; faux
//              sur le reste : la case fausse en tirets, « L’entier est juste » ;
//              sans aide, faux sur l'entier : « Le reste est juste » ;
//   clavier    (ordinateur) ← et → passent d'une case à l'autre, Tab aussi ;
//   prof       la fiche d'un élève : ses calculs ratés « a répondu 7 + 3/7 »
//              (fractions à la française), « Ses erreurs les plus fréquentes »
//              et leurs exemples à la française, « 3 et 3 » pour un encadrement.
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
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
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
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date("2026-12-02T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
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
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-decomposition-"));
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
// Une classe de deux élèves : Inès s'est trompée sur les étoiles du lot (ses
// calculs ratés, ses causes d'erreur) ; Tom n'a rien fait.
function fabriquerClasse() {
  const jour = P.jourLocal();
  const C = CORE.carte();
  let p = P.creerParcours();
  const trouver = (cle, texte) => {
    for (let g = 1; g < 50; g += 1) { const c = CORE.niveauDe(cle).niveau.composer(CORE.mulberry32(g), 400, []).find(x => espaces(x.texte) === texte); if (c) return c; }
    throw new Error(`${cle} : ${texte}`);
  };
  const rates = [["F5-1", "17/5 = □ + □/5", "3/1"], ["F5-2", "51/7 = □ + □/7", "7/3"], ["M11-1", "31 = □ × 4 + □", "7/0"], ["F5-2", "□ < 30/9 < □", "3/3"]];
  rates.forEach(([cle, texte, ecrit], i) => {
    const c = trouver(cle, texte);
    p = P.noterRate(p, {module: c.module, niveau: c.niveau, texte: c.texte, ecrit, attendue: CORE.ecrireReponse(c, c.reponse), activite: P.ACTIVITES.tente}, {aujourdhui: jour, minute: 600 + i});
  });
  const reponses = Array.from({length: 6}, (_, i) => ({juste: i > 1, ms: 2500}));
  p = P.appliquerTentative(p, {module: "M11", niveau: 1, reponses, causes: {3: 2}}, {aujourdhui: jour, carte: C}).parcours;
  // (Les étoiles de fractions ne s'ouvrent pas d'un élève neuf : leur ligne
  // est celle de « Quotient et reste », avec ses causes à elle.)
  p.modules.F5 = Object.assign(JSON.parse(JSON.stringify(p.modules.M11)), {c: {1: 3, 5: 2}});
  return {"Inès": p, "Tom": P.creerParcours()};
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log(`Recette du lot « décomposition en deux cases »${AVANT ? " (avant)" : ""}`);
  for (const [largeur, hauteur] of [[390, 844], [1440, 900]]) {
    const f = `${largeur}x${hauteur}`;
    for (const [cle, id, n, forme] of [["F5-1", "F5", 1, null], ["F5-2", "F5", 2, "entier"], ["M11-1", "M11", 1, null]]) {
      await cas(`${f} ${cle} « Je tente » : juste, faux sur une case, faux sur les deux, puis le bilan`, async () => {
        for (const mode of ["juste", "une", "deux"]) {
          const s = await ouvrir(nav, base, largeur, hauteur);
          assert.ok(await appel(s.p, "tenter", id, n));
          await pause(s.p, 600);
          let c = await appel(s.p, "calcul");
          for (let i = 0; i < 6 && forme && c && c.forme !== forme; i += 1) { await repondreJuste(s.p, c); c = await appel(s.p, "calcul"); }
          if (mode === "juste") await photo(s.p, `${f}-${cle}-tente-vide`);
          if (AVANT) {
            await taper(s.p, mode === "juste" ? CORE.ecrireReponse(c, c.reponse) : "9");
            await valider(s.p);
          } else {
            const [x, y] = c.attendus;
            const noms = (await cases(s.p)).map(k => k.nom);
            assert.match(noms[0], cle.startsWith("M11") ? /^Le quotient/ : /^L’entier/);
            assert.match(noms[1], /^Le reste/);
            const avant = (await appel(s.p, "tentative")).reponses.length;
            await taper(s.p, mode === "deux" ? x + 1 : x);
            await valider(s.p);
            // (« Valider » avec une case vide : on passe à la case vide, rien ne compte.)
            const apres = await cases(s.p);
            assert.ok(apres[1].classe.includes("est-active"), "Valider descend dans la case vide");
            assert.equal((await appel(s.p, "tentative")).reponses.length, avant, "rien ne compte encore");
            // (Un reste de 0 se tape : il compte faux, sans « Le dénominateur ne peut pas être 0 ».)
            await taper(s.p, mode === "juste" ? y : y === 0 ? 1 : 0);
            if (mode === "juste") await photo(s.p, `${f}-${cle}-tente-tape`);
            await valider(s.p);
            assert.doesNotMatch(await s.p.evaluate(() => document.getElementById("answer-feedback").textContent), /dénominateur/);
          }
          await pause(s.p, 300);
          await photo(s.p, `${f}-${cle}-tente-${mode}`);
          await tient(s.p, largeur, hauteur, `${cle} ${mode}`);
          if (!AVANT) {
            const k = await cases(s.p);
            const attendu = mode === "juste" ? ["is-correct", "is-correct"] : mode === "une" ? ["is-correct", "is-wrong"] : ["is-wrong", "is-wrong"];
            k.forEach((x, i) => assert.ok(x.classe.includes(attendu[i]), `${cle} ${mode} : case ${i + 1} ${x.classe}`));
            assert.equal((await appel(s.p, "tentative")).reponses.slice(-1)[0], mode === "juste");
          }
          if (mode === "deux") {
            await pause(s.p, 1500);
            for (let i = 0; i < 8; i += 1) {
              const suite = await appel(s.p, "calcul");
              if (!suite || !(await appel(s.p, "tentative"))) break;
              await repondreJuste(s.p, suite);
            }
            for (let i = 0; i < 10; i += 1) await pause(s.p, 200);
            await photo(s.p, `${f}-${cle}-bilan`);
            if (!AVANT) {
              const bilan = await s.p.evaluate(() => ({
                fausses: document.querySelectorAll(".erreurs-tentative .expected-answer.est-fausse").length,
                donnee: document.querySelector(".erreurs-tentative .given-answer").textContent,
                fraction: Boolean(document.querySelector(".erreurs-tentative .given-answer .dc-frac")),
                lu: document.querySelector(".erreurs-tentative .given-answer").getAttribute("aria-label")
              }));
              assert.equal(bilan.fausses, 2, "les deux cases fausses soulignées");
              assert.equal(bilan.fraction, cle.startsWith("F5"), "la réponse donnée : une fraction à la française");
              assert.ok(!/\d\/\d/.test(espaces(bilan.donnee).replace(/ sur /g, "")) || !cle.startsWith("F5"), bilan.donnee);
              assert.match(bilan.lu, cle.startsWith("M11") ? /^Ta réponse : \d+ × \d \+ \d+$/ : /^Ta réponse : \d+ \+ \d+\/\d$/);
            }
          }
          assert.deepEqual(s.erreurs, []);
          await s.ctx.close();
        }
      });
    }

    for (const [cle, id, n, texte] of [["F5-1", "F5", 1, "17/5 = □ + □/5"], ["F5-2", "F5", 2, "51/7 = □ + □/7"], ["M11-1", "M11", 1, "31 = □ × 4 + □"]]) {
      if (AVANT) break;
      await cas(`${f} ${cle} J'apprends : le multiple, l'entier, la ligne préremplie ; faux sur le reste, puis sans aide`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur);
        assert.ok(await appel(s.p, "poser", id, n, texte, "image"));
        await pause(s.p, 600);
        const c = await appel(s.p, "calcul");
        const [x, y] = c.attendus;
        const d = c.donnees.d;
        await photo(s.p, `${f}-${cle}-etapes-1`);
        assert.match(espaces(await s.p.evaluate(() => document.querySelector(".dc-phrase").textContent)), new RegExp(`^Dans la table de ${d}, juste avant ${cle.startsWith("M11") ? c.donnees.n : c.donnees.a} :`));
        await tient(s.p, largeur, hauteur, `${cle} étape 1`);
        await taper(s.p, x * d); await valider(s.p); await pause(s.p, 300);
        await photo(s.p, `${f}-${cle}-etapes-2`);
        await taper(s.p, x); await valider(s.p); await pause(s.p, 300);
        await photo(s.p, `${f}-${cle}-etapes-3`);
        let k = await cases(s.p);
        assert.equal(k[0].texte, String(x), "l'entier (le quotient) trouvé est déjà écrit");
        assert.ok(k[1].classe.includes("est-active"), "on tape le reste");
        await taper(s.p, y + 1); await valider(s.p); await pause(s.p, 400);
        await photo(s.p, `${f}-${cle}-etapes-faux`);
        await tient(s.p, largeur, hauteur, `${cle} étapes faux`);
        k = await s.p.evaluate(() => [...document.querySelectorAll(".dc-lignes .lg > span:last-child b.inline-answer")].map(e => e.className));
        assert.ok(k.length === 2 && !k[0].includes("est-fausse") && k[1].includes("est-fausse"), k.join(" | "));
        const bulle = espaces(await s.p.evaluate(() => document.getElementById("answer-feedback").textContent));
        assert.match(bulle, cle.startsWith("M11") ? /^Le quotient est juste|on peut encore faire un paquet|encore un paquet/ : /^L’entier est juste/);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
        // Sans aide : les deux cases d'un coup, faux sur l'entier.
        const t = await ouvrir(nav, base, largeur, hauteur);
        assert.ok(await appel(t.p, "poser", id, n, texte, "aucun"));
        await pause(t.p, 600);
        // M11 : un paquet de trop avec le bon reste (x + 1) est une erreur
        // connue (« Vérifie : 8 × 4 + 3 = 35, pas 31. ») qui garde son
        // message ; deux paquets de trop donnent le message case par case.
        await deuxCases(t.p, cle.startsWith("M11") ? x + 2 : x + 1, y); await valider(t.p); await pause(t.p, 400);
        await photo(t.p, `${f}-${cle}-sansaide-faux`);
        const kk = await cases(t.p);
        assert.ok(kk[0].classe.includes("est-fausse") && !kk[1].classe.includes("est-fausse"), kk.map(z => z.classe).join(" | "));
        assert.equal(kk[0].texte, String(x), "la bonne valeur réécrite");
        assert.match(espaces(await t.p.evaluate(() => document.getElementById("answer-feedback").textContent)), /^Le reste est juste\./);
        await tient(t.p, largeur, hauteur, `${cle} sans aide`);
        assert.deepEqual(t.erreurs, []);
        await t.ctx.close();
      });
    }

    if (largeur >= 1024 && !AVANT) await cas(`${f} clavier : ← → et Tab passent d'une case à l'autre`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(s.p, "poser", "M11", 1, "31 = □ × 4 + □", "aucun"));
      await pause(s.p, 400);
      const active = async () => (await cases(s.p)).findIndex(k => k.classe.includes("est-active"));
      assert.equal(await active(), 0);
      await s.p.keyboard.press("ArrowRight"); await pause(s.p, 50);
      assert.equal(await active(), 1);
      await s.p.keyboard.press("ArrowLeft"); await pause(s.p, 50);
      assert.equal(await active(), 0);
      await s.p.keyboard.press("Tab"); await pause(s.p, 50);
      assert.equal(await active(), 1);
      await s.p.keyboard.press("7"); await s.p.keyboard.press("Shift+Tab"); await s.p.keyboard.press("7"); await pause(s.p, 50);
      assert.deepEqual((await cases(s.p)).map(k => k.texte), ["7", "7"]);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }

  // La page « Ma classe » : la fiche d'Inès.
  if (phpPresent()) {
    const etats = fabriquerClasse();
    const s = await demarrerServeur(etats);
    for (const [format, vp] of [["ordinateur", {width: 1366, height: 657}], ["telephone", {width: 390, height: 844}]]) {
      await cas(`${format} prof : la fiche d'Inès — calculs ratés et exemples d'erreur à la française, « 3 et 3 »`, async () => {
        const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
        await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
        const page = await ctx.newPage();
        const erreurs = [];
        page.on("pageerror", e => erreurs.push(String(e)));
        await page.goto(s.url + "/prof/index.php");
        await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 2, null, {timeout: 30000});
        await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
        await page.waitForTimeout(1200);
        await page.evaluate(p => [...document.querySelectorAll("#tableau button.lien-eleve")].find(x => x.textContent === p).click(), "Inès");
        await page.waitForTimeout(800);
        await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi calcul"); t && t.click(); });
        await page.waitForTimeout(500);
        // (Lot « la fiche d'un élève », 15/12/2026 : ses calculs ratés sont sous leur jour, dans « Ses semaines ».)
        for (let tour = 0; tour < 3; tour++) { await page.evaluate(() => document.querySelectorAll("#fe-contenu details").forEach(d => { d.open = true; })); await page.waitForTimeout(250); }
        await page.evaluate(() => { const h = [...document.querySelectorAll("#fe-contenu h3")].find(x => /Ses semaines/.test(x.textContent)); (h || document.getElementById("fe-contenu")).scrollIntoView({block: "start"}); });
        await page.waitForTimeout(300);
        if (SORTIE) await page.screenshot({path: path.join(SORTIE, `prof-${format}-fiche-rates.png`)});
        await page.evaluate(() => { const h = document.querySelector("#fe-contenu .dcf-revient"); (h || document.getElementById("fe-contenu")).scrollIntoView({block: "start"}); });
        await page.waitForTimeout(300);
        if (SORTIE) await page.screenshot({path: path.join(SORTIE, `prof-${format}-fiche-erreurs.png`)});
        if (!AVANT) {
          const lu = await page.evaluate(() => ({
            // (Lot « les étoiles se touchent », 16/12/2026 : « Toutes ses erreurs » les redit avec leur jour, « 16/12 » —
            // la barre oblique d'une date ; on lit ici celles des semaines.)
            rates: [...document.querySelectorAll("#fe-contenu :not(.dcf-toutes) > .dc-rates li")].map(li => li.textContent),
            fracsRates: document.querySelectorAll("#fe-contenu .dc-rates .dc-rate-faux .dc-frac, #fe-contenu .dc-rates .dc-rate-bon .dc-frac").length,
            causes: [...document.querySelectorAll("#fe-contenu .dcf-revient li")].map(li => li.textContent),
            fracsCauses: 0
          }));
          const tout = lu.rates.join(" | ");
          assert.match(tout, /a répondu 7 × 4 \+ 0/, tout);
          assert.match(tout, /a répondu 3 et 3/, tout);
          assert.ok(lu.fracsRates >= 4, `les réponses en fraction à la française (${lu.fracsRates})`);
          // (Plus de barre oblique : « 51/7 » s'écrit « 51 » sur « 7 ».)
          assert.ok(!/\d\/\d/.test(tout), tout);
          const causes = lu.causes.join(" | ");
          // « Ce qui revient dans ses erreurs » : le nom de l'erreur et son compte, plus d'exemple refait.
          assert.ok(lu.causes.length >= 1, causes);
          assert.ok(!/\d\/\d/.test(causes), causes);
          assert.match(causes, /\d\sfois · dans « /, causes);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, "rien ne sort sur le côté");
        }
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
    s.arreter();
  } else console.log("  (PHP absent : la page « Ma classe » n'est pas jouée ici.)");

  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
