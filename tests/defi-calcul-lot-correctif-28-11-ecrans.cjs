// Recette des écrans du lot correctif du 28/11 (Défi calcul, lot 1 « l'élève »).
// La vraie page, servie en local ; le serveur de suivi simulé.
//
//   node tests/defi-calcul-lot-correctif-28-11-ecrans.cjs                 (Chromium)
//   NAVIGATEUR=webkit node tests/defi-calcul-lot-correctif-28-11-ecrans.cjs (WebKit, comme Safari)
//   SORTIE=captures/ … : les captures de chaque cas.
//
// Les cas :
//   panneau   après un « Je tente » raté : « Je tente » et « J'apprends » côte à côte,
//             « Plus facile » dessous ; la croix : padding 0, deux traits ; rien ne sort
//   bilan     « Je tente » raté : « Pas encore. », « J'apprends », « Je retente »,
//             « Plus facile », « ← La carte », pas de « Continuer »
//   prof      au téléphone, en mode professeur : les trois boutons tiennent dans l'écran
//   boulier   « Ajouter un chiffre en passant la dizaine », J'apprends : le boulier ne passe
//             jamais sur les touches, à l'arrivée du pavé et après une rotation (810 × 980,
//             1080 × 730)
//   carte     à l'ordinateur, « Continuer » et le cadre ne bougent pas d'une ceinture à l'autre
//   chargement la carte reste cachée tant qu'elle n'est pas dessinée
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const CARTE = CORE.carte();
const JOUR = "2026-11-29";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const NAVIGATEUR = process.env.NAVIGATEUR || "chromium";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};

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
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const texte = (p, s) => p.evaluate(sel => { const e = document.querySelector(sel); return e ? e.innerText : ""; }, s).then(espaces);

async function ouvrir(nav, base, {largeur = 810, hauteur = 980, parcours = null, prof = false, code = true, tactile = true}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: tactile, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(c => { try { localStorage.clear(); sessionStorage.clear(); if (c) sessionStorage.setItem("mathsgo-suivi-code", c); } catch (e) {} }, code && !prof ? "7K3M9P" : "");
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: Boolean(parcours), parcours, revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE + (prof ? "&prof=1" : ""));
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
async function photo(p, nom) {
  if (!SORTIE) return;
  fs.mkdirSync(SORTIE, {recursive: true});
  await p.screenshot({path: path.join(SORTIE, `${NAVIGATEUR}-${nom}.png`)});
}
// Rien ne sort de l'écran sur le côté.
async function rienNeSort(p, quoi) {
  const m = await p.evaluate(() => ({
    large: document.documentElement.scrollWidth <= innerWidth,
    sortent: [...document.querySelectorAll(".panel *")].filter(e => {
      if (!e.getClientRects().length || e.closest("[hidden]")) return false;
      const s = getComputedStyle(e);
      if (s.position === "fixed" || s.visibility === "hidden") return false;
      const b = e.getBoundingClientRect();
      return b.width > 0 && (b.left < -0.5 || b.right > innerWidth + 0.5);
    }).map(e => e.id || e.className || e.tagName).slice(0, 4)
  }));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  assert.deepEqual(m.sortent, [], `${quoi} : rien ne sort de l'écran`);
}
async function taper(p, juste) {
  let t = String(await p.evaluate(() => window.MATHSGO_DEFI_CALCUL_CORE.reponseEcrite(window.__MATHSGO_DEFI_CALCUL_TEST__.calcul()))).replace(/[\s  ]/g, "");
  if (!juste) t = t.replace(/\d/, d => String((Number(d) + 1) % 10));
  await p.keyboard.type(t);
  await p.evaluate(() => document.getElementById("validate").click());
  if (!juste) { await pause(p, 4500); await p.evaluate(() => document.getElementById("validate").click()); }
  await pause(p, 2200);
}
const rate = cle => {
  const [m, n] = cle.split("-");
  return P.appliquerTentative(P.creerParcours(), {module: m, niveau: +n, reponses: [{juste: false, ms: 2000}, {juste: false, ms: 2000}]}, {aujourdhui: JOUR, carte: CARTE}).parcours;
};
// Une étoile ouverte et reprise au début de J'apprends.
function repris(cle) {
  const [m, n] = cle.split("-");
  const q = P.noterLeconCommencee(P.creerParcours(), {module: m, niveau: +n}, {aujourdhui: JOUR});
  q.modules[m].ar[+n - 1] = 3;
  q.modules[m].a[+n - 1] = 1;
  q.modules[m].g[+n - 1] = 1;
  return q;
}
// Le geste des perles du calcul à l'écran.
async function glisser(p) {
  const m = await p.evaluate(() => { const c = window.__MATHSGO_DEFI_CALCUL_TEST__.calcul(); const m = window.MATHSGO_DEFI_CALCUL_CORE.manipulationDe(c); return m ? {depart: m.depart, gestes: m.gestes} : null; });
  if (!m) return false;
  const etats = Array.from({length: 10}, (_, r) => Math.max(0, Math.min(10, m.depart - r * 10)));
  for (const g of m.gestes) {
    const e = etats.findIndex(v => v > 0 && v < 10);
    const r = e >= 0 ? e : etats.findIndex(v => v === 0);
    const b = await p.evaluate(([r, i]) => { const q = document.querySelectorAll(".perles-rangee")[r].querySelectorAll(".perle")[i].getBoundingClientRect(); const c = document.querySelector(".perles-interieur").getBoundingClientRect(); return {x: q.left + q.width / 2, y: q.top + q.height / 2, g: c.left}; }, [r, etats[r] + g - 1]);
    await p.mouse.move(b.x, b.y); await p.mouse.down();
    for (let k = 1; k <= 6; k += 1) await p.mouse.move(b.x + (b.g - 20 - b.x) * k / 6, b.y);
    await p.mouse.up(); await p.waitForTimeout(300);
    etats[r] += g;
  }
  return true;
}
// Le boulier et les touches : se chevauchent-ils ?
const chevauchement = p => p.evaluate(() => {
  const vu = s => { const e = document.querySelector(s); return e && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && !e.closest("[hidden]") ? e.getBoundingClientRect() : null; };
  const a = vu(".perles-cadre"), b = vu(".keypad");
  if (!a || !b) return 0;
  return Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) * (Math.min(a.right, b.right) > Math.max(a.left, b.left) ? 1 : 0);
});

// Toucher une étoile : on passe d'une ceinture à l'autre jusqu'à la trouver.
async function toucherEtoile(p, cle) {
  for (let n = 0; n < 6; n += 1) {
    if (await p.evaluate(c => Boolean(document.querySelector(`#carte-lignes [data-cle="${c}"]`)), cle)) break;
    await p.evaluate(n => document.querySelectorAll("#carte-etages button")[n].click(), n);
    await pause(p, 300);
  }
  await p.click(`#carte-lignes [data-cle="${cle}"]`);
  await pause(p, 400);
}

let echecs = 0;
async function cas(nom, f) {
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const lancer = playwright[NAVIGATEUR];
  const nav = await lancer.launch(NAVIGATEUR === "chromium" && process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log(`Recette du lot correctif 28-11 (${NAVIGATEUR})`);

  for (const [largeur, hauteur] of [[810, 980], [1080, 730], [390, 844]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} panneau : après un « Je tente » raté, les deux boutons, « Plus facile » dessous, la croix`, async () => {
      const s = await ouvrir(nav, base, {largeur, hauteur, parcours: rate("A10-4")});
      await toucherEtoile(s.p, "A10-4");
      const rangees = await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps .ck-grands, #panneau-corps .ck-choix")].map(c => [...c.querySelectorAll("button")].map(b => (b.querySelector("b") || b).textContent.replace(/\s+/g, " ").trim())));
      assert.deepEqual(rangees, [["Je tente", "J’apprends"], ["Revoir"]]);
      assert.match(await texte(s.p, "#panneau-corps"), /Je tente 6 calculs · 5 justes pour gagner/); // (lot V1 : jusqu’au bout)
      assert.doesNotMatch(await texte(s.p, "#panneau-corps"), /déjà tenté|retenter demain|ensemble/);
      const croix = await s.p.evaluate(() => { const b = document.getElementById("panneau-fermer"); const c = getComputedStyle(b); return {texte: b.textContent, padding: c.paddingLeft + c.paddingTop, avant: getComputedStyle(b, "::before").transform !== "none", apres: getComputedStyle(b, "::after").transform !== "none"}; });
      assert.deepEqual(croix, {texte: "", padding: "0px0px", avant: true, apres: true}, "la croix : deux traits dessinés, sans marge");
      await rienNeSort(s.p, "le panneau");
      await photo(s.p, `${f}-panneau`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }

  await cas("810x980 bilan : « Je tente » raté — « Pas encore. », J'apprends, Je retente, Plus facile, ← La carte", async () => {
    const s = await ouvrir(nav, base, {parcours: P.creerParcours()});
    await toucherEtoile(s.p, "A10-4");
    await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => /^Je tente/.test(b.textContent.trim())).click());
    await pause(s.p, 1500);
    for (let i = 0; i < 12 && !(await s.p.evaluate(() => !document.getElementById("result").hidden)); i += 1) await taper(s.p, i >= 2 ? false : true);
    await pause(s.p, 800);
    assert.match(await texte(s.p, "#result"), /Pas encore validée\./);
    const boutons = await s.p.evaluate(() => [...document.querySelectorAll("#result-suite button")].map(b => b.textContent.replace(/\s+/g, " ").trim()));
    assert.deepEqual(boutons.slice(0, 2), ["J’apprends", "Je retente"]);
    assert.ok(boutons.some(b => /^Revoir/.test(b)), `Revoir : ${JSON.stringify(boutons)}`);
    assert.ok(boutons.some(b => /La carte/.test(b)), "← La carte");
    assert.ok(!boutons.some(b => /^Continuer/.test(b)), "pas de « Continuer »");
    await rienNeSort(s.p, "le bilan");
    await photo(s.p, "810x980-bilan-rate");
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
  });

  await cas("390x844 prof : les trois boutons du panneau tiennent dans l'écran", async () => {
    const s = await ouvrir(nav, base, {largeur: 390, hauteur: 844, prof: true});
    await toucherEtoile(s.p, "A2-1");
    assert.equal(await s.p.evaluate(() => document.querySelectorAll("#panneau-corps .ck-grands button, #panneau-corps .ck-petits button[aria-label^='Je m’entraîne']").length), 3);
    await rienNeSort(s.p, "le panneau du professeur");
    await photo(s.p, "390x844-prof");
    await s.ctx.close();
  });

  await cas("boulier : « Ajouter 2, 3… 9 en passant la dizaine », jamais sur les touches (810 × 980, 1080 × 730, rotation)", async () => {
    const s = await ouvrir(nav, base, {parcours: repris("A10-2")});
    await appel(s.p, "reprendre", "A10", 2, 0);
    await pause(s.p, 800);
    for (let i = 0; i < 12 && !(await appel(s.p, "perles")); i += 1) await taper(s.p, true);
    assert.ok(await appel(s.p, "perles"), "le boulier est à l'écran");
    for (const [w, h] of [[1080, 730], [810, 980]]) { await s.p.setViewportSize({width: w, height: h}); await pause(s.p, 400); assert.equal(await chevauchement(s.p), 0, `${w} × ${h}, avant le geste`); }
    await glisser(s.p);
    await pause(s.p, 800);
    for (const [w, h] of [[810, 980], [1080, 730], [810, 980], [1080, 730]]) {
      await s.p.setViewportSize({width: w, height: h});
      await pause(s.p, 400); await s.p.waitForTimeout(200); await pause(s.p, 300);
      assert.equal(await chevauchement(s.p), 0, `${w} × ${h}, le pavé à l'écran : le boulier ne passe pas sur les touches`);
      const touches = await s.p.evaluate(() => [...document.querySelectorAll(".keypad button")].filter(b => b.getClientRects().length).every(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 0.5; }));
      assert.equal(touches, true, `${w} × ${h} : toutes les touches visibles`);
      await photo(s.p, `boulier-${w}x${h}`);
    }
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
  });

  for (const [largeur, hauteur] of [[1280, 720], [1366, 768], [1440, 900], [1920, 1080]]) {
    await cas(`${largeur}x${hauteur} carte : « Continuer » et le cadre ne bougent pas d'une ceinture à l'autre`, async () => {
      const s = await ouvrir(nav, base, {largeur, hauteur, code: false, tactile: false});
      const releves = [];
      for (const n of [1, 5, 6, 3, 5]) {
        await s.p.evaluate(n => document.querySelectorAll("#carte-etages button")[n - 1].click(), n);
        await pause(s.p, 300);
        releves.push(await s.p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); const c = r(".panel"), b = r("#carte-continuer"); return [c.left, c.width, c.height, b.top, b.left].map(x => Math.round(x)).join(","); }));
      }
      assert.equal(new Set(releves).size, 1, `rien ne bouge (${releves.join(" / ")})`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }

  await cas("chargement : la carte reste cachée tant qu'elle n'est pas dessinée, puis « Commencer · 10 minutes »", async () => {
    const ctx = await nav.newContext({viewport: {width: 1280, height: 720}});
    const p = await ctx.newPage();
    // Les scripts arrivent en retard : la page est déjà peinte, la carte pas encore dessinée.
    await p.route(/defi_calcul_core\.js/, async r => { await new Promise(ok => setTimeout(ok, 800)); await r.continue(); });
    await p.goto(base + PAGE.replace("?test", ""), {waitUntil: "commit"});
    await p.waitForSelector("#ecran-carte", {state: "attached"});
    await p.waitForTimeout(200);
    const avant = await p.evaluate(() => ({classe: document.getElementById("ecran-carte").classList.contains("en-attente"), bouton: getComputedStyle(document.getElementById("carte-continuer")).visibility}));
    assert.deepEqual(avant, {classe: true, bouton: "hidden"}, "avant le dessin : rien à l'écran, pas de « Commencer » seul");
    await p.waitForFunction(() => !document.getElementById("ecran-carte").classList.contains("en-attente"), null, {timeout: 15000});
    assert.match(espaces(await p.evaluate(() => document.getElementById("carte-continuer").innerText)), /^Commencer · 10 minutes/);
    await ctx.close();
  });

  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec` : "tout est conforme");
  process.exit(echecs ? 1 : 0);
})();
