// Recette des écrans du lot V1 « le tirage » de Défi calcul (30/11/2026, choix de
// Gwenaël du 29/11 : « Je tente » jusqu'au bout, une ou deux erreurs selon la
// longueur, le compteur). La vraie page, servie en local ; le serveur de suivi
// simulé (un élève connecté par code).
//
//   node tests/defi-calcul-lot-V1-ecrans.cjs
//   SORTIE=captures/ … : les captures ; RACINE_DEPOT=<autre dépôt> AVANT=1 : les
//   mêmes captures sur un autre dépôt (main : la planche « avant »), sans les contrôles.
//
// Les cas, au téléphone (390 × 844) et à l'ordinateur (1440 × 900) :
//   panneau   « Demis et quarts, avec 3/4 » : « 10 calculs · 8 justes pour gagner » ;
//             « Ajouter un chiffre sans passage : à 3 chiffres » : « 6 calculs · 5 justes »
//   compteur  « Je tente » de 10 calculs : dix ronds et « 8 justes pour l'étoile » sur une
//             ligne, « Calcul 4 sur 10 » en haut, rien ne sort de l'écran
//   au bout   6 justes : les 6 calculs sont posés (avant : arrêt au 5e) ; 10 calculs :
//             deux faux, on continue ; au 3e faux, on s'arrête
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const CARTE = CORE.carte();
const JOUR = "2026-11-30";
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
const AVANT = process.env.AVANT === "1";
const controle = (f) => { if (!AVANT) f(); };
const lancerTente = async p => {
  await p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => b.textContent.trim().startsWith("Je tente")).click());
  await pause(p, 1500);
};
const ronds = p => p.evaluate(() => {
  const l = document.querySelector("#escalier .ck-points");
  if (!l) return null;
  const r = [...l.querySelectorAll("i")].map(e => e.getBoundingClientRect());
  const mot = l.querySelector("span");
  const m = mot ? mot.getBoundingClientRect() : null;
  const haut = Math.min(...r.map(b => b.top));
  const bas = Math.max(...r.map(b => b.bottom));
  // (Les ronds sur une ligne ; le mot à côté, ou dessous au téléphone, sur une ligne.)
  const lignes = new Set(r.map(b => Math.round(b.top))).size;
  const motSurUneLigne = !m || mot.getClientRects().length === 1;
  return {nombre: r.length, mot: mot ? mot.textContent : "", lignes, motSurUneLigne, droite: Math.max(...r.map(b => b.right), m ? m.right : 0), largeur: innerWidth, haut, bas};
});
const fini = p => p.evaluate(() => !document.getElementById("result").hidden);

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const lancer = playwright[NAVIGATEUR];
  const nav = await lancer.launch(NAVIGATEUR === "chromium" && process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log(`Recette du lot V1 « le tirage » (${NAVIGATEUR}${AVANT ? ", avant" : ""})`);

  for (const [largeur, hauteur] of [[390, 844], [1440, 900]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} panneau : le compte de l'étoile sous « Je tente »`, async () => {
      const s = await ouvrir(nav, base, {largeur, hauteur, parcours: P.creerParcours()});
      await toucherEtoile(s.p, "F2-2");
      const t = await texte(s.p, "#panneau-corps");
      controle(() => assert.match(t, /Je tente 10 calculs · 8 justes pour gagner/));
      controle(() => assert.doesNotMatch(t, /Jusqu’à/));
      await rienNeSort(s.p, "le panneau");
      await photo(s.p, `${f}-panneau-par-coeur`);
      await s.p.evaluate(() => document.getElementById("panneau-fermer").click());
      await pause(s.p, 300);
      await toucherEtoile(s.p, "A10-4");
      const t2 = await texte(s.p, "#panneau-corps");
      controle(() => assert.match(t2, /Je tente 6 calculs · 5 justes pour gagner/));
      await photo(s.p, `${f}-panneau-procedure`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });

    await cas(`${f} compteur : « Je tente » de 10 calculs — dix ronds, « 8 justes pour l'étoile », « Calcul 4 sur 10 »`, async () => {
      const s = await ouvrir(nav, base, {largeur, hauteur, parcours: P.creerParcours()});
      await toucherEtoile(s.p, "F2-2");
      await lancerTente(s.p);
      for (let i = 0; i < 3; i += 1) await taper(s.p, true);
      await photo(s.p, `${f}-compteur-par-coeur`);
      const r = await ronds(s.p);
      controle(() => assert.equal(r.nombre, 10));
      controle(() => assert.equal(r.mot.replace(/[\s\u00a0]/g, " "), "8 justes pour l’étoile"));
      controle(() => assert.equal(r.lignes, 1, "les dix ronds sur une ligne"));
      controle(() => assert.ok(r.motSurUneLigne, "« 8 justes pour l'étoile » sur une ligne"));
      controle(() => assert.ok(r.droite <= r.largeur, "rien ne sort à droite"));
      const barre = await s.p.evaluate(() => document.body.innerText);
      controle(() => assert.match(barre.replace(/\s+/g, " "), /Calcul 4 sur 10/));
      await rienNeSort(s.p, "le « Je tente »");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });

    await cas(`${f} compteur : « Je tente » de 6 calculs, après deux calculs`, async () => {
      const s = await ouvrir(nav, base, {largeur, hauteur, parcours: P.creerParcours()});
      await toucherEtoile(s.p, "A10-4");
      await lancerTente(s.p);
      for (let i = 0; i < 2; i += 1) await taper(s.p, true);
      await photo(s.p, `${f}-compteur-procedure`);
      const r = await ronds(s.p);
      controle(() => assert.equal(r.nombre, 6));
      controle(() => assert.equal(r.lignes, 1));
      await rienNeSort(s.p, "le « Je tente »");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }

  await cas("810x980 au bout : 6 justes, les 6 calculs sont posés, l'étoile est gagnée", async () => {
    const s = await ouvrir(nav, base, {parcours: P.creerParcours()});
    await toucherEtoile(s.p, "A10-4");
    await lancerTente(s.p);
    let poses = 0;
    for (let i = 0; i < 6 && !(await fini(s.p)); i += 1) { await taper(s.p, true); poses += 1; }
    await pause(s.p, 800);
    controle(() => assert.equal(poses, 6, "le 6e calcul est posé"));
    const t = await texte(s.p, "#result");
    controle(() => assert.match(t, /6 justes sur 6/));
    await photo(s.p, "810x980-au-bout-gagnee");
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
  });

  await cas("810x980 au bout : 10 calculs — deux faux, on continue ; au 3e faux, on s'arrête", async () => {
    const s = await ouvrir(nav, base, {parcours: P.creerParcours()});
    await toucherEtoile(s.p, "F2-2");
    await lancerTente(s.p);
    let poses = 0;
    for (let i = 0; i < 10 && !(await fini(s.p)); i += 1) { await taper(s.p, i < 3 ? false : true); poses += 1; }
    await pause(s.p, 800);
    controle(() => assert.equal(poses, 3, "arrêt au 3e faux"));
    const t = await texte(s.p, "#result");
    controle(() => assert.match(t, /Pas encore\./));
    await photo(s.p, "810x980-trois-faux");
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
  });

  await cas("810x980 au bout : 10 calculs — deux faux puis huit justes, l'étoile est gagnée", async () => {
    const s = await ouvrir(nav, base, {parcours: P.creerParcours()});
    await toucherEtoile(s.p, "F2-2");
    await lancerTente(s.p);
    let poses = 0;
    for (let i = 0; i < 10 && !(await fini(s.p)); i += 1) { await taper(s.p, i < 2 ? false : true); poses += 1; }
    await pause(s.p, 800);
    controle(() => assert.equal(poses, 10));
    const t = await texte(s.p, "#result");
    controle(() => assert.match(t, /8 justes sur 10/));
    await photo(s.p, "810x980-deux-faux-gagnee");
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
  });

  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} cas en échec`); process.exit(1); }
  console.log("Tout est vert.");
})();
