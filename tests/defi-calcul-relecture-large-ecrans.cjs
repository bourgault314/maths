// La grande relecture de Codex (26/12/2026), rejouée dans la vraie page.
// Kévin, un élève fictif, sur un serveur simulé.
// 1. Le bilan après la pause compte aussi la première partie : ses réponses,
//    ses erreurs et l'étoile perdue.
// 2. « Séance terminée » compte une étoile une seule fois : sa dernière réponse.
// 3. Aucune VALEUR gardée sur l'appareil ne contient un code d'élève ; ce que
//    les pages d'avant avaient écrit passe sous l'empreinte, sans se perdre.
// 4. Au clavier, Entrée sur le livre ou la flèche atteints avec Tab les ouvre.
// 5. « Revoir les étapes » ouvert pendant un calcul ramène à ce calcul.
//   node tests/defi-calcul-relecture-large-ecrans.cjs
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const {chromium} = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.join(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const CARTE = CORE.carte();
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html";
const SORTES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const [CODE, AUTRE] = ["7K3M9P", "4XW8HT"];
const AVANT = "      function commencerType(";
const source = fs.readFileSync(path.join(RACINE, PAGE), "utf8");
if (!source.includes(AVANT)) throw new Error("commencerType introuvable");
const servie = source.replace(AVANT, () => `      window.__commencer = (id, n, rang) => commencerType(id, n, TYPES.typesDe(cleDe(id, n))[rang], {seul: true});
      window.__serie = () => state.serie;
      window.__retrouves = () => state.seance && state.seance.retrouves;
${AVANT}`);

// Huit étoiles gagnées le 8 décembre : elles reviennent le 15.
const PALIER = P.SEUILS.seance.paliers;
function parcoursDeKevin(combien) {
  let parcours = P.ouvrirSeance(P.creerParcours(), CARTE, {aujourdhui: "2026-12-08", palier: PALIER, alea: .5});
  const sauf = [];
  for (let k = 0; k < combien; k += 1) {
    const s = P.continuer(parcours, CARTE, {aujourdhui: "2026-12-08", palier: PALIER, sansPaquet: true, sauf});
    sauf.push(`${s.module}-${s.niveau}`);
    const reponses = Array.from({length: CORE.tailleTentative(`${s.module}-${s.niveau}`)}, () => ({juste: true, ms: 2000}));
    parcours = P.appliquerTentative(parcours, {module: s.module, niveau: s.niveau, reponses}, {aujourdhui: "2026-12-08", carte: CARTE, palier: PALIER}).parcours;
  }
  return parcours;
}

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
  let echecs = 0;
  const attendre = async (page, ms) => { await page.clock.runFor(ms); await page.waitForTimeout(20); };
  const ouvrir = async (parcours, {options = "?test", appareil = {}, aDesRetours = true} = {}) => {
    const contexte = await navigateur.newContext({viewport: {width: 390, height: 664}, hasTouch: true, isMobile: true, locale: "fr-FR", timezoneId: "Indian/Reunion", reducedMotion: "reduce"});
    const page = await contexte.newPage();
    await page.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
    await page.addInitScript(([code, garde]) => {
      sessionStorage.setItem("mathsgo-suivi-code", code);
      if (!localStorage.length) Object.entries(garde).forEach(([cle, valeur]) => localStorage.setItem(cle, JSON.stringify(valeur)));
    }, [CODE, appareil]);
    await page.route("https://suivi.mathsgo.re/**", async route => {
      const corps = JSON.parse(route.request().postData() || "{}");
      const rendre = donnees => route.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(donnees)});
      if (route.request().url().endsWith("/api/eleve.php")) return rendre({ok: true, prenom: "Kévin", classe: "5e B", applis: [], reglages: {}});
      return rendre(corps.lire ? {ok: true, existe: true, parcours, revision: 1} : {ok: true, revision: 2});
    });
    page.on("pageerror", erreur => { echecs += 1; console.log(`  ✗ erreur de page : ${erreur.message}`); });
    await page.goto(`http://127.0.0.1:${serveur.address().port}${PAGE}${options}`);
    // (La page a relu le parcours sur le serveur : ses calculs du jour sont dits.)
    const prete = () => page.evaluate(retours => (retours ? /calculs? du jour/.test(document.querySelector("#carte-reviennent").textContent) : typeof window.__serie === "function"), aDesRetours);
    for (let i = 0; i < 30 || (i < 400 && !await prete()); i += 1) await attendre(page, 100);
    assert.ok(await prete(), "la page ne s'est pas ouverte");
    return page;
  };
  const essai = async (nom, faire) => {
    if (process.env.SEULEMENT && !nom.includes(process.env.SEULEMENT)) return;
    try { await faire(); console.log(`  ✓ ${nom}`); } catch (erreur) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(erreur.message).split("\n").slice(0, 8).join("\n      ")}`); }
  };
  const texte = (page, ou) => page.evaluate(s => (document.querySelector(s) || {innerText: ""}).innerText.replace(/\s+/g, " ").trim(), ou);
  const cliquer = async (page, motif) => {
    assert.ok(await page.evaluate(m => { const b = [...document.querySelectorAll("button")].find(x => x.getClientRects().length && !x.disabled && new RegExp(m).test(x.innerText.replace(/\s+/g, " ").trim())); if (b) b.click(); return Boolean(b); }, motif), `bouton ${motif}`);
    await attendre(page, 1200);
  };
  const enJeu = page => page.evaluate(() => Boolean(document.querySelector("#play").getClientRects().length));
  const aValider = page => page.evaluate(() => { const b = document.querySelector("#validate"); return Boolean(b.getClientRects().length) && getComputedStyle(b).visibility === "visible"; });
  const question = page => page.evaluate(() => { const s = window.__serie(), q = s.questions[s.index]; return {cle: q.cle || `${q.calcul.module}-${q.calcul.niveau}`, texte: q.calcul.texte}; });
  const repondre = async (page, juste, ms) => {
    const bonne = await page.evaluate(() => { const c = window.__MATHSGO_DEFI_CALCUL_TEST__.calcul(); return window.MATHSGO_DEFI_CALCUL_CORE.ecrireReponse(c, c.reponse); });
    const net = String(bonne).replace(/[\s\u00a0\u202f]/g, "");
    await page.keyboard.press("Shift");
    await attendre(page, ms);
    await page.keyboard.type(juste ? net : net === "9" ? "8" : "9");
    await page.keyboard.press("Enter");
    await attendre(page, 2500);
    if (!juste && await enJeu(page)) { await page.evaluate(() => { const b = document.querySelector("#validate"); if (/Continuer|Suivant/.test(b.textContent)) b.click(); }); await attendre(page, 800); }
  };
  // Le code, nulle part dans ce que l'appareil garde (les noms et les valeurs).
  const codesGardes = page => page.evaluate(codes => Object.entries(Object.assign({}, localStorage)).filter(([cle, valeur]) => codes.some(code => (cle + valeur).includes(code))).map(([cle]) => cle), [CODE, AUTRE]);

  await essai("la pause : le bilan garde les réponses, les erreurs et l'étoile perdue d'avant", async () => {
    const page = await ouvrir(parcoursDeKevin(8));
    await cliquer(page, "^Commencer");
    const ratee = (await question(page)).cle;
    let joues = 0;
    for (; joues < 60 && await enJeu(page); joues += 1) await repondre(page, (await question(page)).cle !== ratee, 40000);
    const pause = await texte(page, "#result");
    assert.match(pause, /^La moitié de ta séance est passée\./);
    const [, justes, total] = pause.match(/(\d+) justes? sur (\d+)/).map(Number);
    assert.ok(total > justes, "des erreurs avant la pause");
    assert.match(pause, /[ée]toile est partie|À regagner|regagner/i, pause);
    await cliquer(page, "^Finir mes calculs du jour");
    let encore = 0;
    for (; encore < 60 && await enJeu(page); encore += 1) await repondre(page, true, 1500);
    const bilan = await texte(page, "#result");
    const [, justesFin, totalFin] = bilan.match(/(\d+) justes? sur (\d+)/).map(Number);
    assert.deepEqual([justesFin, totalFin], [justes + encore, total + encore], bilan.slice(0, 200));
    assert.equal(await page.evaluate(() => window.__serie().perdues.length), 1);
    assert.deepEqual(await codesGardes(page), []);
    await page.context().close();
  });
  await essai("une étoile à revoir : juste, puis fausse deux fois, elle n'a pas tenu", async () => {
    const page = await ouvrir(parcoursDeKevin(3));
    await cliquer(page, "^Commencer");
    const vues = {};
    for (let i = 0; i < 40 && await enJeu(page); i += 1) {
      const {cle} = await question(page);
      vues[cle] = (vues[cle] || 0) + 1;
      await repondre(page, vues[cle] === 1, 1500);
    }
    const perdues = await page.evaluate(() => window.__serie().perdues.length);
    const r = await page.evaluate(() => window.__retrouves());
    assert.ok(perdues > 0, `aucune étoile perdue : ${JSON.stringify(vues)}`);
    assert.ok(r.total <= Object.keys(vues).length, `${r.total} étoiles comptées sur ${Object.keys(vues).length}`);
    assert.ok(r.justes <= r.total && (r.tenues || 0) <= Object.keys(vues).length - perdues, JSON.stringify({r, perdues, vues}));
    await page.context().close();
  });
  await essai("un code écrit en clair par une page d'avant passe sous l'empreinte, sans rien perdre", async () => {
    const appareil = {
      "mathsgo-defi-calcul-vues": {[CODE]: {"M10-3": {t: [["a"]], r: []}}, [AUTRE]: {"M10-2": {t: [["b"]], r: []}}},
      "mathsgo-defi-calcul-tentative": {[AUTRE]: {"O3-1": {jour: "2026-12-14"}}},
      "mathsgo-defi-calcul-premiers": {[CODE]: {essai: 1}},
      "mathsgo-defi-calcul-cas": {[CODE]: {essai: 2}},
      "mathsgo-defi-calcul-lecon": {[AUTRE]: {essai: 3}}
    };
    const page = await ouvrir(parcoursDeKevin(1), {appareil});
    assert.deepEqual(await codesGardes(page), []);
    const apres = await page.evaluate(cles => cles.map(cle => JSON.parse(localStorage.getItem(cle))), Object.keys(appareil));
    Object.values(appareil).forEach((avant, i) => {
      assert.deepEqual(Object.values(apres[i]).map(x => JSON.stringify(x)).sort(), Object.values(avant).map(x => JSON.stringify(x)).sort());
      Object.keys(apres[i]).forEach(cle => assert.match(cle, /^[0-9a-f]{16}$/));
    });
    // Rouverte : une empreinte déjà rangée ne bouge plus (celle-ci, débarrassée
    // des signes interdits dans un code, ressemblait à un code).
    await page.evaluate(() => localStorage.setItem("mathsgo-defi-calcul-cas", JSON.stringify(Object.assign(JSON.parse(localStorage.getItem("mathsgo-defi-calcul-cas")), {a877e5ad31688336: {essai: 4}}))));
    const range = () => page.evaluate(cles => cles.map(cle => localStorage.getItem(cle)), Object.keys(appareil));
    const avant = await range();
    await page.reload();
    for (let i = 0; i < 40; i += 1) await attendre(page, 100);
    assert.deepEqual(await range(), avant);
    await page.context().close();
  });
  await essai("Entrée sur le livre puis sur la flèche, atteints avec Tab : ils s'ouvrent, rien n'est validé", async () => {
    const page = await ouvrir(P.creerParcours(), {options: "?test&essai-types=1", aDesRetours: false});
    for (const cible of ["bouton-lecon", "game-menu"]) {
      await page.evaluate(() => window.__commencer("A3", 1, 0));
      await attendre(page, 700);
      await page.keyboard.press("9");
      await page.keyboard.press("9");
      for (let i = 0; i < 40 && await page.evaluate(() => document.activeElement && document.activeElement.id) !== cible; i += 1) await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => document.activeElement.id), cible);
      await page.keyboard.press("Enter");
      await attendre(page, 500);
      assert.equal(await page.evaluate(() => { const s = window.__serie(); return s ? s.reponses.length : 0; }), 0, `${cible} : la réponse a été validée`);
      if (cible === "bouton-lecon") assert.ok(await page.evaluate(() => Boolean(document.querySelector("#jap .jap-cours"))), "le cours ne s'ouvre pas");
      else assert.equal(await aValider(page), false, "la flèche ne fait rien");
    }
    // (Un chiffre tapé ensuite : Entrée valide de nouveau.)
    await page.evaluate(() => window.__commencer("A3", 1, 0));
    await attendre(page, 700);
    await page.keyboard.press("Tab");
    await page.keyboard.press("9");
    await page.keyboard.press("9");
    await page.keyboard.press("9");
    await page.keyboard.press("Enter");
    await attendre(page, 300);
    assert.equal(await page.evaluate(() => window.__serie().reponses.length), 1);
    await page.context().close();
  });
  await essai("« Revoir les étapes » pendant un calcul : le cours, puis la série, points gardés", async () => {
    const page = await ouvrir(P.creerParcours(), {options: "?test&essai-types=1", aDesRetours: false});
    await page.evaluate(() => window.__commencer("D6", 1, 0));
    await attendre(page, 700);
    await page.evaluate(() => { window.__avant = window.__serie(); document.querySelector("#bouton-lecon").click(); });
    await attendre(page, 500);
    await cliquer(page, "^Revoir les étapes");
    await page.evaluate(() => document.querySelector("#game-menu").click());
    await attendre(page, 600);
    assert.ok(await page.evaluate(() => Boolean(document.querySelector("#jap .jap-cours"))), "la flèche ramène au cours");
    await page.evaluate(() => document.querySelector("#game-menu").click());
    await attendre(page, 600);
    assert.ok(await aValider(page), "le calcul revient");
    assert.ok(await page.evaluate(() => window.__serie() === window.__avant), "la même série");
    await page.context().close();
  });

  await navigateur.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(erreur => { console.error(erreur); process.exit(1); });
