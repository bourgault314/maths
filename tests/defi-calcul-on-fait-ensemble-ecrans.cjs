// « On fait ensemble », le seul bouton d'aide de « J'apprends » : ce que la
// relecture de Codex du 26/12/2026 a trouvé, rejoué dans la vraie page.
// 1. Le calcul montré ne revient pas juste après, dans la bande des tables.
// 2. Une étape jugée, ou l'onglet touché, remet à zéro le « deux de suite ».
// 3. Entrée sur le bouton ouvre l'aide, sans valider la réponse commencée.
// 4. Le livre ouvert pendant l'animation ramène à la série, points gardés.
// 5. La phrase de l'animation parle du calcul montré, pas de l'exemple.
//   node tests/defi-calcul-on-fait-ensemble-ecrans.cjs
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const {chromium} = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.join(__dirname, "..");
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html";
const SORTES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const AVANT = "      function commencerType(";
const source = fs.readFileSync(path.join(RACINE, PAGE), "utf8");
if (!source.includes(AVANT)) throw new Error("commencerType introuvable");
const servie = source.replace(AVANT, () => `      window.__commencer = (id, n, rang) => commencerType(id, n, TYPES.typesDe(cleDe(id, n))[rang], {seul: true});
      window.__serie = () => state.serie;
      window.__repondre = texte => { state.answer = texte; next(false); };
      window.__juste = () => window.__repondre(CORE.reponseEcrite(state.serie.questions[state.serie.index].calcul));
      window.__etape = () => { const q = state.serie.questions[state.serie.index]; return q.dessinEtapes && q.etape < q.dessinEtapes.etapes.length - 1 ? String(q.dessinEtapes.etapes[q.etape].reponse) : null; };
      // Un calcul du type, choisi : à la place de celui qui est posé.
      window.__poser = motif => {
        const serie = state.serie, calcul = Object.values(serie.reserve).flat().find(c => new RegExp(motif, "u").test(c.texte));
        if (calcul) { serie.questions[serie.index] = questionDOnglet(serie, calcul, {casCle: serie.questions[serie.index].casCle}); renderQuestion(); }
        return Boolean(calcul);
      };
${AVANT}`);

(async () => {
  const serveur = http.createServer((demande, reponse) => {
    const chemin = decodeURIComponent(new URL(demande.url, "http://x").pathname);
    const fichier = path.join(RACINE, chemin);
    if (!fichier.startsWith(RACINE) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) { reponse.writeHead(404); reponse.end(); return; }
    reponse.writeHead(200, {"content-type": SORTES[path.extname(fichier)] || "application/octet-stream"});
    reponse.end(chemin === PAGE ? servie : fs.readFileSync(fichier));
  });
  await new Promise(ok => serveur.listen(0, "127.0.0.1", ok));
  const navigateur = await chromium.launch();
  const page = await (await navigateur.newContext({viewport: {width: 390, height: 664}, hasTouch: true, isMobile: true, locale: "fr-FR"})).newPage();
  await page.route("https://**", route => route.abort());
  await page.clock.install();
  let echecs = 0;
  page.on("pageerror", erreur => { echecs += 1; console.log(`  ✗ erreur de page : ${erreur.message}`); });
  await page.goto(`http://127.0.0.1:${serveur.address().port}${PAGE}?test&essai-types=1`);
  await page.clock.runFor(1500);

  const attendre = ms => page.clock.runFor(ms);
  const ouvrir = async (id, n, rang = 0) => { await page.evaluate(a => window.__commencer(...a), [id, n, rang]); await attendre(700); };
  const lire = () => page.evaluate(() => { const s = window.__serie(); if (!s) return null; const q = s.questions[s.index]; return {texte: q.calcul.texte, ici: s.points.ici, aides: s.points.aides, places: s.points.places.join(), faux: s.points.faux, reponses: s.reponses.length}; });
  const onglet = async rang => { await page.evaluate(r => { const b = [...document.querySelectorAll("#jap-tete button")].filter(x => x.offsetParent); b[r < 0 ? b.length + r : r].click(); }, rang); await attendre(450); };
  const montrer = async () => { await page.evaluate(() => document.querySelector("#ensemble").click()); await attendre(400); };
  const revenir = async () => { await page.evaluate(() => document.querySelector("#game-menu").click()); await attendre(400); };
  const ensemble = async () => { await montrer(); await revenir(); };
  const essai = async (nom, faire) => {
    try { await faire(); console.log(`  ✓ ${nom}`); } catch (erreur) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(erreur.message).split("\n").slice(0, 6).join("\n      ")}`); }
  };

  await essai("tables : le calcul montré ne revient pas dans la bande", async () => {
    for (const n of [5, 6, 7]) for (let fois = 0; fois < 25; fois += 1) {
      await ouvrir("M4", n);
      await ensemble();
      const avant = await lire();
      await ensemble();
      const apres = await lire();
      assert.notEqual(apres.texte, avant.texte, `M4-${n}`);
    }
  });
  await essai("une étape jugée entre deux « On fait ensemble » : il garde son aide", async () => {
    let vus = 0;
    for (let fois = 0; fois < 12; fois += 1) {
      await ouvrir("A3", 1);
      await onglet(-2);
      await ensemble();
      const avant = await lire(), etape = await page.evaluate(() => window.__etape());
      if (avant.ici === 0 || etape === null) continue;
      vus += 1;
      await page.evaluate(t => window.__repondre(t), etape);
      await attendre(300);
      await ensemble();
      assert.equal((await lire()).ici, avant.ici);
    }
    assert.ok(vus > 0, "aucun calcul à étapes tiré");
  });
  await essai("l'onglet déjà ouvert, touché entre deux « On fait ensemble » : il y reste", async () => {
    await ouvrir("A3", 1);
    await onglet(-1);
    await ensemble();
    await onglet(-1);
    await ensemble();
    const e = await lire();
    assert.equal(e.ici, e.aides);
    await ensemble();
    assert.notEqual((await lire()).ici, e.aides, "sans rien entre les deux, l'aide d'avant");
  });
  await essai("Entrée sur le bouton : l'aide s'ouvre, la réponse commencée n'est pas validée", async () => {
    await ouvrir("A3", 1);
    await onglet(-1);
    await page.keyboard.press("9");
    await page.keyboard.press("9");
    const avant = await lire();
    await page.focus("#ensemble");
    await page.keyboard.press("Enter");
    await attendre(400);
    assert.ok(await page.evaluate(() => Boolean(document.querySelector("#jap .jap-exemple"))), "l'aide ne s'ouvre pas");
    await revenir();
    const apres = await lire();
    assert.deepEqual([apres.faux, apres.reponses, apres.places], [avant.faux, avant.reponses, avant.places]);
    // (Entrée ailleurs valide toujours.)
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press("9");
    await page.keyboard.press("9");
    await page.keyboard.press("9");
    await page.keyboard.press("Enter");
    await attendre(300);
    assert.equal((await lire()).reponses, avant.reponses + 1);
  });
  await essai("le livre pendant l'animation : retour à la série, le point gardé", async () => {
    await ouvrir("A3", 1);
    await onglet(-1);
    await page.evaluate(() => window.__juste());
    await attendre(3000);
    if ((await lire()).places.endsWith("0")) { await page.evaluate(() => document.querySelector("#validate").click()); await attendre(1500); }
    const avant = await lire();
    assert.ok(avant.places.endsWith("1"), avant.places);
    await montrer();
    await page.evaluate(() => document.querySelector("#bouton-lecon").click());
    await attendre(400);
    assert.ok(await page.evaluate(() => Boolean(document.querySelector("#jap .jap-cours"))), "le cours ne s'ouvre pas");
    await revenir();
    const apres = await lire();
    assert.ok(apres, "la série est perdue");
    assert.equal(apres.places, avant.places);
    assert.notEqual(apres.texte, avant.texte);
  });
  // Toutes les phrases de l'animation, étape par étape.
  const phrases = async () => {
    const lues = new Set();
    for (let i = 0; i < 8; i += 1) {
      (await page.evaluate(() => [...document.querySelectorAll("#jap .jap-exemple p, #jap .jap-exemple .dc-legende, #jap .jap-phrases, #jap .jap-exemple")].map(e => e.innerText.replace(/\s+/g, " ").trim()))).forEach(t => lues.add(t));
      const suite = await page.evaluate(() => { const b = [...document.querySelectorAll("#jap .jap-bas button")].find(x => x.textContent.trim() === "Suivant" && getComputedStyle(x).visibility === "visible"); if (b) { b.click(); return true; }
        const brille = [...document.querySelectorAll("#jap .dc-montre, #jap [data-touche]")].find(e => e.getClientRects().length && getComputedStyle(e).visibility === "visible"); if (brille) brille.dispatchEvent(new MouseEvent("click", {bubbles: true})); return Boolean(brille); });
      await attendre(2500);
      if (!suite) break;
    }
    return [...lues].join(" ");
  };
  const NOMS = {3: "tiers", 4: "quarts", 5: "cinquièmes", 6: "sixièmes", 8: "huitièmes", 9: "neuvièmes", 10: "dixièmes", 12: "douzièmes"};
  const CAS = [
    ["fractions de même numérateur (N1-6) : les parts de ce calcul", "N1", 6, 0, ".", (t, dit) => {
      const [grand, petit] = t.match(/\/\d+/g).map(d => Number(d.slice(1))).sort((a, b) => a - b);
      assert.ok(dit.includes(`les ${NOMS[grand]} sont plus grands que les ${NOMS[petit]}`), `${t} : ${dit}`);
    }],
    ["un carré, puis × et + (X1-3) : l'addition est une addition", "X1", 3, 2, " [+] ", (t, dit) => { assert.match(dit, /puis l’addition/, t); assert.doesNotMatch(dit, /soustraction/, t); }],
    ["des 𝑥 avec une virgule (L2-1) : le nombre n'est pas coupé", "L2", 1, 0, "\\d,\\d", (t, dit) => { assert.doesNotMatch(dit, /\d\. ?\d/, t); assert.match(dit, /\d,\d/, t); }]
  ];
  for (const [nom, id, n, rang, garder, juger] of CAS) await essai(nom, async () => {
    let vus = 0;
    for (let i = 0; i < 40 && vus < 3; i += 1) {
      await ouvrir(id, n, rang);
      if (!await page.evaluate(m => window.__poser(m), garder)) continue;
      const {texte} = await lire();
      vus += 1;
      await montrer();
      juger(texte, await phrases());
    }
    assert.ok(vus > 0, "aucun calcul de ce genre tiré");
  });

  await navigateur.close();
  serveur.close();
  console.log(`${echecs} échec(s)`);
  process.exitCode = echecs ? 1 : 0;
})();
