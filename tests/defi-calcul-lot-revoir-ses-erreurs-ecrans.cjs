// Recette du lot « revoir ses erreurs après Je tente » (maquette validée par
// Gwenaël le 23/12/2026) : « Mes N erreurs » sous l'étoile, « Voir » ouvre le
// calcul corrigé, sa réponse barrée, le schéma rempli et la phrase ; « Erreur
// suivante », puis « Je retente » / « J'apprends » ou « Continuer » ;
// « ← Mon résultat » rend le bilan. La vraie page, un élève connecté par code
// (serveur simulé), téléphone debout, téléphone couché, ordinateur.
//
//   node tests/defi-calcul-lot-revoir-ses-erreurs-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-revoir-ses-erreurs-ecrans.cjs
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
async function ouvrir(nav, base, largeur, hauteur, mouvement = "reduce") {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur < 900, isMobile: largeur < 900 && process.env.NAVIGATEUR !== "webkit", timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: mouvement});
  const p = await ctx.newPage();
  if (process.env.LENT && process.env.NAVIGATEUR !== "webkit") { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", {rate: +process.env.LENT}); }
  await p.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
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
// Joue tout « Je tente » : « fautes » donne, par rang, une réponse fausse
// (texte) ou null (« Je ne sais pas ») ; le reste est juste.
// « arret » : une fois les fautes faites, « J'arrête » (« Je tente » va jusqu'au bout, 23/12/2026).
async function tenter(p, module, niveau, fautes, arret = false) {
  assert.equal(await p.evaluate(([m, n]) => window.__MATHSGO_DEFI_CALCUL_TEST__.tenter(m, n), [module, niveau]), true);
  await pause(p, 800);
  const rates = [];
  for (let k = 0; k < 14 && await jeu(p); k += 1) {
    if (arret && k === Object.keys(fautes).length) { await p.click("#game-menu"); break; }
    const c = await p.evaluate(() => { const x = window.__MATHSGO_DEFI_CALCUL_TEST__.calcul(); return {texte: x.texte, reponse: x.reponse}; });
    if (k in fautes) {
      rates.push(c);
      if (fautes[k] === null) await p.evaluate(() => document.getElementById("skip").click());
      else { await p.keyboard.type(fautes[k]); await p.keyboard.press("Enter"); }
    } else { await p.keyboard.type(String(c.reponse)); await p.keyboard.press("Enter"); }
    await pause(p, 3800);
  }
  await pause(p, 1500);
  return rates;
}
const boutons = p => p.evaluate(() => [...document.querySelectorAll("#result-suite button:not(.erreur-ligne)")].filter(b => b.getClientRects().length).map(b => b.textContent.trim()));
const appuyer = async (p, texte) => { await p.locator("#result-suite button", {hasText: texte}).first().click(); await pause(p, 200); };
const ecran = p => p.evaluate(() => {
  const r = document.querySelector(".erreur-revue"), t = s => { const e = r.querySelector(s); return e ? e.textContent : ""; };
  const boite = s => { const e = r.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return {g: b.left, d: b.right, h: b.top, b: b.bottom}; };
  return {titre: t(".eyebrow"), calcul: t(".correction-expression"), donnee: t(".given-answer"), phrase: t(".erreur-phrase"), dessin: boite(".dc-aide svg"), boiteCalcul: boite(".correction-expression"), focus: document.activeElement && document.activeElement.className};
});
// Rien à faire défiler : ni à droite, ni vers le bas.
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
    const cas = async (nom, f) => {
      const titre = `${appareil} ${largeur}x${hauteur} : ${nom}`;
      if (SEULEMENT && !titre.includes(SEULEMENT)) return;
      const s = await ouvrir(nav, base, largeur, hauteur);
      try { await f(s.p); assert.deepEqual(s.erreurs, []); console.log(`  ✓ ${titre}`); }
      catch (e) { echecs += 1; console.log(`  ✗ ${titre}\n      ${e.message}`); }
      await s.ctx.close();
    };
    await cas("étoile manquée (CP) — la liste, « Voir », le schéma sans phrase, « Je retente » et « J'apprends »", async p => {
      const rates = await tenter(p, "A1", 6, {0: "99", 1: null});
      assert.equal(espaces(await p.textContent(".erreurs-tentative h2")), "Mes 2 erreurs");
      assert.equal(await p.locator(".erreur-ligne").count(), 2);
      assert.equal(await p.locator("#corrections > *").count(), 0, "une seule liste");
      assert.deepEqual((await boutons(p)).slice(0, 2), ["J’apprends", "Je retente"]);
      const ordre = await p.evaluate(() => { const y = s => document.querySelector(s).getBoundingClientRect(); const b = [...document.querySelectorAll("#result-suite button")].find(x => x.textContent.trim() === "J’apprends").getBoundingClientRect(); return {liste: y(".erreurs-tentative").bottom, boutons: b.top}; });
      assert.ok(ordre.liste <= ordre.boutons, "la liste est au-dessus des boutons");
      await photo(p, `${appareil}-1-liste`);
      await p.click(".erreur-ligne"); await pause(p, 200);
      let e = await ecran(p);
      assert.equal(espaces(e.titre), "Erreur 1 sur 2");
      assert.match(e.donnee, /99/);
      assert.ok(e.calcul.includes(String(rates[0].reponse)), "la bonne réponse dans le calcul");
      assert.ok(e.dessin, "le schéma");
      assert.equal(e.phrase, "", "au CP, pas de phrase");
      assert.equal(e.focus, "eyebrow", "le lecteur d'écran lit le titre");
      if (appareil === "couche") assert.ok(e.dessin.g >= e.boiteCalcul.d, "téléphone couché : le schéma à droite du calcul");
      else assert.ok(e.dessin.h >= e.boiteCalcul.b, "le schéma sous le calcul");
      assert.deepEqual(await boutons(p), ["Erreur suivante", "← Mon résultat"]);
      await tient(p, "la 1re erreur");
      await photo(p, `${appareil}-2-erreur`);
      await appuyer(p, "Erreur suivante");
      e = await ecran(p);
      assert.equal(espaces(e.titre), "Erreur 2 sur 2");
      assert.deepEqual(await boutons(p), ["Je retente", "J’apprends", "← Mon résultat"]);
      await tient(p, "la 2e erreur");
      await appuyer(p, "← Mon résultat");
      assert.equal(await p.locator(".erreur-ligne").count(), 2, "le bilan revient");
      assert.equal(await p.locator(".erreur-revue").count(), 0);
      assert.equal(await p.evaluate(() => document.activeElement.className), "erreur-ligne", "le focus revient sur la ligne");
      await p.locator(".erreur-ligne").nth(1).click(); await pause(p, 200);
      await appuyer(p, "Je retente"); await pause(p, 800);
      assert.ok(await jeu(p), "« Je retente » relance l'étoile");
      assert.equal(await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.genre()), "tente");
    });
    await cas("« J'apprends » depuis la dernière erreur ouvre la leçon", async p => {
      await tenter(p, "A1", 6, {0: null, 1: null});
      await p.locator(".erreur-ligne").nth(1).click(); await pause(p, 200);
      await appuyer(p, "J’apprends"); await pause(p, 1200);
      assert.equal(await p.locator(".erreur-revue:visible").count(), 0);
      assert.match(await p.evaluate(() => document.body.innerText), /On te montre/);
    });
    await cas("étoile gagnée avec une erreur — « Mon erreur », puis « Continuer »", async p => {
      await tenter(p, "M4", 3, {0: "99"});
      assert.equal(await p.locator(".erreur-ligne").count(), 1);
      await photo(p, `${appareil}-3-gagnee`);
      await p.click(".erreur-ligne"); await pause(p, 200);
      assert.equal(espaces((await ecran(p)).titre), "Mon erreur");
      const b = await boutons(p);
      assert.equal(b[0], "Continuer");
      assert.ok(!b.includes("Je retente"));
      await tient(p, "l'erreur d'une étoile gagnée");
    });
    await cas("aucune erreur — pas de liste", async p => {
      await tenter(p, "A1", 6, {});
      assert.equal(await p.locator(".erreurs-tentative, .erreur-ligne").count(), 0);
    });
    await cas("grand schéma (fractions) et réponse à choisir (sans schéma) — la phrase, tout à l'écran", async p => {
      await tenter(p, "F10", 2, {0: null, 1: null}, true);
      await p.click(".erreur-ligne"); await pause(p, 200);
      assert.ok((await ecran(p)).dessin);
      await tient(p, "le grand schéma");
      await photo(p, `${appareil}-4-grand-schema`);
      await tenter(p, "N1", 1, {0: null, 1: null}, true);
      await p.click(".erreur-ligne"); await pause(p, 200);
      const e = await ecran(p);
      assert.equal(e.dessin, null);
      assert.match(e.phrase, /^[A-ZÀ-Ý0-9]/, "une phrase, avec sa majuscule");
      await tient(p, "la réponse à choisir");
      await photo(p, `${appareil}-5-a-choisir`);
    });
  };
  await Promise.all([["debout", 390, 664], ["couche", 844, 390], ["ordinateur", 1366, 768]].map(jouer));
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
