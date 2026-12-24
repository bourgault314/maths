// Recette du lot « Je tente jusqu'au bout » (validé par Gwenaël le 23/12/2026) :
// tous les calculs se jouent, même quand l'étoile est manquée ; « J'arrête »
// montre la correction de ce qui est fait ; le logo s'en va pendant les
// calculs, « J'arrête » se lit partout. La vraie page, élève connecté par code
// (serveur simulé) et visiteur.
//
//   node tests/defi-calcul-lot-je-tente-jusqu-au-bout-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-je-tente-jusqu-au-bout-ecrans.cjs
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const SEULEMENT = process.env.SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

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
async function ouvrir(nav, base, largeur, hauteur, code = true, mouvement = "reduce") {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur < 900, isMobile: largeur < 900 && process.env.NAVIGATEUR !== "webkit", timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: mouvement});
  const p = await ctx.newPage();
  if (process.env.LENT && process.env.NAVIGATEUR !== "webkit") { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", {rate: +process.env.LENT}); }
  await p.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
  await p.addInitScript(avec => { try { localStorage.clear(); sessionStorage.clear(); if (avec) sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; }, code);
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
  // La page doit avoir fini de s'ouvrir (« Commencer » écrit) avant qu'on
  // pose un calcul : sur une machine lente, sinon, l'ouverture arrive après
  // et remplace le calcul posé par un autre.
  const prete = () => p.evaluate(() => /minutes|Continuer|Encore/.test((document.getElementById("carte-continuer") || {}).textContent || ""));
  for (let i = 0; i < 600 && !(await prete()); i += 1) await pause(p, 100);
  assert.ok(await prete(), "la page s'est ouverte");
  // L'horloge de la page s'arrête : seules les pauses de la recette la font
  // avancer. (Sinon, sur une machine lente, le temps réel passe pendant les
  // clics : après « Bravo », le calcul suivant arrive avant qu'on lise la bulle.)
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1000));
  await pause(p, 100);
  return {ctx, p, erreurs};
}
const pauseCourte = p => pause(p, 250);
const jeu = p => p.evaluate(() => { const e = document.getElementById("play"); return Boolean(e && e.getClientRects().length); });
// Répond aux calculs de « Je tente » : `justes`, un oui ou non par calcul.
async function lancer(p, module, niveau) {
  assert.equal(await p.evaluate(([m, n]) => window.__MATHSGO_DEFI_CALCUL_TEST__.tenter(m, n), [module, niveau]), true);
  await pause(p, 800);
}
async function repondre(p, justes) {
  for (const juste of justes) {
    assert.ok(await jeu(p), "un calcul est à l'écran");
    const c = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.calcul().reponse);
    await p.keyboard.type(juste ? String(c).replace("-", "−") : "99"); await p.keyboard.press("Enter");
    await pause(p, 3800);
  }
}
const progression = async p => P.gestesDe((await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.parcours())).gestes).filter(x => x.quoi === "tenteRate").length;
const lire = (p, s) => p.evaluate(x => { const e = document.querySelector(x); return e ? e.innerText : ""; }, s);
const boutons = p => p.evaluate(() => [...document.querySelectorAll("#result-suite button:not(.erreur-ligne)")].filter(b => b.getClientRects().length).map(b => b.textContent.trim()));
async function tient(p, quoi) {
  const d = await p.evaluate(() => { const e = document.documentElement; return {x: e.scrollWidth - e.clientWidth, y: e.scrollHeight - e.clientHeight}; });
  assert.ok(d.x <= 0 && d.y <= 0, `${quoi} : dépasse de ${d.x} px à droite, ${d.y} px en bas`);
}
const photo = async (p, nom) => { if (SORTIE) { fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); } };

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright[process.env.NAVIGATEUR === "webkit" ? "webkit" : "chromium"].launch();
  let echecs = 0;
  const jouer = async ([appareil, largeur, hauteur]) => {
    const cas = async (nom, f, code = true) => {
      const titre = `${appareil} ${largeur}x${hauteur} : ${nom}`;
      if (SEULEMENT && !titre.includes(SEULEMENT)) return;
      const s = await ouvrir(nav, base, largeur, hauteur, code);
      try { await f(s.p); assert.deepEqual(s.erreurs, []); console.log(`  ✓ ${titre}`); }
      catch (e) { echecs += 1; console.log(`  ✗ ${titre}\n      ${e.message}`); }
      await s.ctx.close();
    };
    await cas("manquée dès le 2e calcul, elle se joue jusqu'au 6e ; la note, les erreurs", async p => {
      await lancer(p, "A10", 3);
      assert.ok(await p.evaluate(() => { const e = document.querySelector("#game-menu .game-menu-label"); return e.textContent === "J’arrête" && e.getClientRects().length > 0; }), "« J'arrête » se lit");
      await repondre(p, [false, false]);
      assert.ok(await jeu(p), "le 3e calcul arrive");
      await photo(p, `${appareil}-1-deux-erreurs`);
      await tient(p, "le jeu");
      await repondre(p, [true, true, true, true]);
      assert.equal(await jeu(p), false);
      assert.match(espaces(await lire(p, "#result-suite")), /^4 justes sur 6 Pas encore validée\. /);
      assert.equal(await p.locator(".erreur-ligne").count(), 2);
      assert.deepEqual((await boutons(p)).slice(0, 2), ["J’apprends", "Je retente"]);
      assert.equal(await progression(p), 1, "ratée, une seule fois");
      if (appareil !== "couche") await tient(p, "la note");
      await photo(p, `${appareil}-2-note`);
    });
    await cas("« J'arrête » avant d'avoir manqué l'étoile : la correction, ni gagnée ni ratée", async p => {
      await lancer(p, "A10", 3);
      await repondre(p, [true, false, true]);
      await p.keyboard.type("5");
      await p.click("#game-menu"); await pause(p, 400);
      assert.match(espaces(await lire(p, "#result-suite")), /^2 justes sur 3 Arrêt après 3 calculs sur 6\. /, "le calcul en cours ne compte pas");
      assert.equal(await p.locator(".erreur-ligne").count(), 1);
      assert.equal(await progression(p), 0, "pas ratée");
      if (appareil !== "couche") await tient(p, "la note de l'arrêt");
      await photo(p, `${appareil}-3-arret`);
      await p.click(".erreur-ligne"); await pause(p, 200);
      assert.equal(await p.locator(".erreur-revue").count(), 1, "l'erreur s'ouvre");
    });
    await cas("« J'arrête » alors qu'elle est manquée : ratée ; sans réponse : la carte", async p => {
      await lancer(p, "A10", 3);
      await repondre(p, [false, false, true]);
      await p.click("#game-menu"); await pause(p, 400);
      assert.match(espaces(await lire(p, "#result-suite")), /^1 juste sur 3 Arrêt après 3 calculs sur 6\. /);
      assert.equal(await progression(p), 1);
      await lancer(p, "A10", 3);
      await p.click("#game-menu"); await pause(p, 400);
      assert.equal(await p.evaluate(() => Boolean(document.getElementById("ecran-carte").getClientRects().length)), true, "la carte");
      assert.equal(await progression(p), 1);
    });
    await cas("quittée par le retour du navigateur, déjà manquée : ratée comme avant", async p => {
      await lancer(p, "A10", 3);
      await repondre(p, [false, false]);
      await p.goBack().catch(() => {}); await pause(p, 600);
      assert.equal(await jeu(p), false);
      assert.equal(await progression(p), 1);
    });
    await cas("cinq erreurs : « J'apprends » se voit sans faire défiler", async p => {
      await lancer(p, "A10", 3);
      await repondre(p, [false, false, false, false, false, true]);
      assert.equal(await p.locator(".erreur-ligne").count(), 5);
      await photo(p, `${appareil}-4-cinq-erreurs`);
      const bas = await p.evaluate(() => [...document.querySelectorAll("#result-suite button")].find(b => b.textContent === "J’apprends").getBoundingClientRect().bottom);
      if (appareil !== "couche") assert.ok(bas <= hauteur, `« J'apprends » finit à ${bas} px sur ${hauteur}`);
    }, false);
    await cas("visiteur : pas de logo pendant les calculs, il revient sur la carte", async p => {
      const logo = () => p.evaluate(() => { const e = document.querySelector(".topbar > .brand"); return Boolean(e.getClientRects().length) && getComputedStyle(e).visibility === "visible"; });
      await lancer(p, "A10", 3);
      assert.equal(await logo(), false, "« Je tente »");
      await tient(p, "le jeu du visiteur");
      await photo(p, `${appareil}-5-visiteur`);
      await p.click("#game-menu"); await pause(p, 400);
      assert.equal(await p.evaluate(() => document.querySelector("#game-menu .game-menu-label").textContent), "J’arrête");
      await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.montrer("A10", 3)); await pause(p, 800);
      assert.equal(await p.evaluate(() => document.querySelector("#game-menu .game-menu-label").textContent), "La carte", "dans J'apprends, « La carte »");
      assert.equal(await logo(), false, "J'apprends");
    }, false);
  };
  await Promise.all([["debout", 390, 664], ["petit", 360, 640], ["couche", 844, 390], ["tablette", 768, 1024], ["ordinateur", 1366, 768]].map(jouer));
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
