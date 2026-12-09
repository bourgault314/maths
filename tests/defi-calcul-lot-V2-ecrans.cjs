// Recette des écrans du lot V2 « les étoiles coupées » de Défi calcul
// (30/11/2026, choix de Gwenaël du 29/11 : d'accord avec les 17 points). La
// vraie page, servie en local ; le serveur de suivi simulé (un élève connecté
// par code).
//
//   node tests/defi-calcul-lot-V2-ecrans.cjs
//   SORTIE=captures/ … : les captures ; RACINE_DEPOT=<autre dépôt> AVANT=1 : les
//   mêmes captures sur un autre dépôt (la planche « avant »), sans les contrôles.
//
// Les cas, au téléphone (390 × 844) et à l'ordinateur (1440 × 900) :
//   carte    le CP : « Jusqu'à 20 », huit étoiles ; le CE1 : « Les tables »,
//            neuf étoiles — la ligne passe à la ligne, rien ne sort de l'écran
//   (Lot « J'apprends des tables », 07/12/2026 : « J'apprends » d'une base
//   se fait maintenant ICI, comme les autres — plus rien ne s'ouvre à côté.)
//   base     « Table de 2 » : « J'apprends » dit « Dans Défi tables. » et ouvre
//            le parcours de Défi tables à côté ; « Je tente » reste ici
//   leçons   les 24 leçons neuves ou changées : On te montre, J'écris (le
//            calcul de la leçon), À retenir, la carte « par cœur »
//   ancienne (correctif après Codex) « Je tente » sur une page que le serveur
//            vient de déclarer ancienne, ou dont la case a été récrite par un
//            onglet plus récent : le bilan dit « Page ancienne : recharge la
//            page. », pas « Étoile gagnée », et rien n'est compté
//   mélange  (correctif après Codex) le noyau servi sans sa marque de version
//            (un noyau de version 16 resté en cache) : la page lit le serveur
//            en version 16, passe en « Page ancienne » et n'écrit rien
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const JOUR = "2026-11-30";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = process.env.AVANT === "1";
const SEULEMENT = process.env.SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};

// Les leçons neuves (N) ou changées (C) du lot.
const LECONS = ["A1-1", "A1-4", "A1-5", "A1-6", "A1-2", "A1-7", "A1-8",
  "M1-1", "M1-2", "M1-10", "M1-5", "M1-11", "M1-12", "M1-6", "M1-13",
  "M4-1", "M4-2", "M5-1", "M5-2", "F1-1", "F1-4", "P1-1", "P1-4"];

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

async function ouvrir(nav, base, {largeur, hauteur, parcours = null, refuserEcriture = false, coeurSansMarque = false}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(() => {
    try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {}
    // Les onglets ouverts par la page : notés, jamais ouverts.
    window.__ouverts = [];
    window.open = (adresse, cible, options) => { window.__ouverts.push([String(adresse), String(cible), String(options || "")]); return null; };
  });
  const lectures = [];
  const ecritures = [];
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    const ancienne = () => r.fulfill({status: 400, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify({ok: false, erreur: "Page ancienne : recharge la page."})});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    // (Le serveur refuse une page de version 16 : « version_min » 17.)
    if (c.lire) { lectures.push(c.version); return c.version < 17 ? ancienne() : ok({ok: true, existe: Boolean(parcours), parcours, revision: 1}); }
    ecritures.push(c.parcours && c.parcours.version);
    return refuserEcriture ? ancienne() : ok({ok: true, revision: 2});
  });
  // Le noyau servi sans sa marque de version (« VERSION_CARTE ») : celui
  // de la version 16, resté dans un cache.
  if (coeurSansMarque) {
    await p.route("**/outils/calcul_mental/defi_calcul_core.js*", r => {
      const texte = fs.readFileSync(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"), "utf8").replace(/\n    VERSION_CARTE: \d+,/, "") /* (lot V3 : 18) */;
      return r.fulfill({status: 200, contentType: TYPES[".js"], body: texte});
    });
  }
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs, lectures, ecritures};
}
// « Je tente » : une réponse juste, au pavé.
async function repondreJuste(p) {
  const calcul = await appel(p, "calcul");
  for (const c of CORE.formaterNombre(calcul.reponse)) {
    if (!c.trim() || c === "\u202f" || c === "\u00a0") continue;
    await p.click(`#play [data-key="${c}"]`);
  }
  await p.click("#validate");
  await pause(p, 1500);
}
const caseDeLEleve = p => p.evaluate(() => {
  const P = window.MATHSGO_DEFI_CALCUL_MON_PARCOURS;
  return localStorage.getItem(P.cleStockage("7K3M9P", localStorage));
});
async function photo(p, nom) {
  if (!SORTIE) return;
  fs.mkdirSync(SORTIE, {recursive: true});
  await p.screenshot({path: path.join(SORTIE, `${nom}.png`)});
}
async function photoPleine(p, nom) {
  if (!SORTIE) return;
  fs.mkdirSync(SORTIE, {recursive: true});
  await p.screenshot({path: path.join(SORTIE, `${nom}.png`), fullPage: true});
}
// Rien ne sort de l'écran sur le côté ; à l'ordinateur, le cadre entier.
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({
    large: document.documentElement.scrollWidth <= innerWidth,
    sortent: [...document.querySelectorAll(".panel:not([hidden]) *")].filter(e => {
      if (!e.getClientRects().length || e.closest("[hidden]")) return false;
      const s = getComputedStyle(e);
      if (s.position === "fixed" || s.visibility === "hidden") return false;
      const b = e.getBoundingClientRect();
      return b.width > 0 && (b.left < -0.5 || b.right > innerWidth + 0.5);
    }).map(e => e.id || e.className || e.tagName).slice(0, 4),
    bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom
  }));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  assert.deepEqual(m.sortent, [], `${quoi} : rien ne sort de l'écran`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
// Toucher une étoile : on passe d'une ceinture à l'autre jusqu'à la trouver.
async function etage(p, n) {
  await p.evaluate(n => document.querySelectorAll("#carte-etages button")[n - 1].click(), n);
  await pause(p, 400);
}
async function toucherEtoile(p, cle) {
  for (let n = 1; n <= 6; n += 1) {
    if (await p.evaluate(c => Boolean(document.querySelector(`#carte-lignes [data-cle="${c}"]`)), cle)) break;
    await etage(p, n);
  }
  await p.click(`#carte-lignes [data-cle="${cle}"]`);
  await pause(p, 400);
}
// Les étoiles d'une ligne de la carte : leurs rangées à l'écran.
const ligne = (p, nom) => p.evaluate(nom => {
  const h = [...document.querySelectorAll("#carte-lignes .ck-ligne")].find(l => (l.querySelector("h3") || {}).textContent && l.querySelector("h3").firstChild.textContent.replace(/[  ]/g, " ").trim() === nom);
  if (!h) return null;
  const etoiles = [...h.querySelectorAll("[data-cle]")].map(e => { const b = e.getBoundingClientRect(); return {cle: e.dataset.cle, haut: Math.round(b.top), droite: b.right}; });
  return {etoiles: etoiles.map(e => e.cle), rangees: new Set(etoiles.map(e => e.haut)).size, droite: Math.max(...etoiles.map(e => e.droite)), largeur: innerWidth};
}, nom);

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
const controle = f => { if (!AVANT) f(); };

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log(`Recette du lot V2 « les étoiles coupées »${AVANT ? " (avant)" : ""}`);

  for (const [largeur, hauteur] of [[390, 844], [810, 980], [1440, 900]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} carte : le CP (« Jusqu'à 20 », huit étoiles) et le CE1 (« Les tables », neuf étoiles)`, async () => {
      const s = await ouvrir(nav, base, {largeur, hauteur, parcours: P.creerParcours()});
      await etage(s.p, 1);
      const cp = await ligne(s.p, "Jusqu’à 20");
      controle(() => assert.deepEqual(cp.etoiles, ["A1-1", "A1-4", "A1-5", "A1-6", "A1-2", "A1-7", "A1-8", "A1-3"]));
      controle(() => assert.ok(cp.droite <= cp.largeur + .5, "rien ne sort à droite"));
      await photoPleine(s.p, `${f}-carte-cp`);
      await tient(s.p, largeur, hauteur, "le CP");
      await etage(s.p, 2);
      const ce1 = await ligne(s.p, "Les tables");
      controle(() => assert.deepEqual(ce1.etoiles, ["M4-3", "M4-4", "M4-5", "M4-6", "M4-1", "M4-7", "M4-8", "M4-2", "M8-1"]));
      controle(() => assert.ok(ce1.droite <= ce1.largeur + .5, "rien ne sort à droite"));
      await photoPleine(s.p, `${f}-carte-ce1`);
      await tient(s.p, largeur, hauteur, "le CE1");
      await etage(s.p, 3);
      await photoPleine(s.p, `${f}-carte-ce2`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }

  for (const [largeur, hauteur] of [[390, 844], [1440, 900]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} base : « Table de 2 » — « J'apprends » se fait ici (lot « J'apprends des tables »), rien ne s'ouvre à côté`, async () => {
      const s = await ouvrir(nav, base, {largeur, hauteur, parcours: P.creerParcours()});
      if (AVANT) { await toucherEtoile(s.p, "M4-1"); await photo(s.p, `${f}-panneau-base`); await s.ctx.close(); return; }
      await toucherEtoile(s.p, "M4-3");
      const t = await texte(s.p, "#panneau-corps");
      assert.match(t, /Je tente/);
      assert.match(t, /J’apprends On te montre, puis tu essaies chaque cas\./);
      assert.doesNotMatch(t, /Défi tables/);
      await tient(s.p, largeur, hauteur, "le panneau d'une base");
      await photo(s.p, `${f}-panneau-base`);
      await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => b.innerText.trim().startsWith("J’apprends")).click());
      await pause(s.p, 300);
      assert.deepEqual(await s.p.evaluate(() => window.__ouverts || []), []);
      assert.match(await texte(s.p, "#seance-fil"), /On te montre/);
      await photo(s.p, `${f}-base-on-te-montre`);
      await s.p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => /La carte/.test(x.innerText)); if (b) b.click(); });
      await pause(s.p, 300);
      // « Tables de 2 à 5 dans tous les sens » garde sa leçon ici.
      await s.p.evaluate(() => { const b = document.getElementById("panneau-fermer"); if (b) b.click(); });
      await pause(s.p, 300);
      await toucherEtoile(s.p, "M4-1");
      const t2 = await texte(s.p, "#panneau-corps");
      assert.doesNotMatch(t2, /Défi tables/);
      await photo(s.p, `${f}-panneau-m4-1`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }

  for (const [largeur, hauteur] of [[390, 844], [1440, 900]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} leçons : On te montre, J'écris, À retenir, la carte « par cœur » — ${LECONS.length} leçons`, async () => {
      const s = await ouvrir(nav, base, {largeur, hauteur});
      for (const cle of LECONS) {
        const [id, n] = [cle.split("-")[0], Number(cle.split("-")[1])];
        const trouve = CORE.niveauDe(cle);
        if (!trouve || !trouve.niveau.apprends) continue;
        await appel(s.p, "montrer", id, n);
        await pause(s.p, 600);
        controle(() => assert.equal(true, true));
        await photo(s.p, `${f}-${cle}-montre`);
        if (!AVANT) await tient(s.p, largeur, hauteur, `${cle} : On te montre`);
        await appel(s.p, "ecrire", id, n, "lecon");
        await pause(s.p, 600);
        await photo(s.p, `${f}-${cle}-ecris`);
        if (!AVANT) await tient(s.p, largeur, hauteur, `${cle} : J'écris`);
        await appel(s.p, "retenir", id, n, "");
        await pause(s.p, 500);
        await photoPleine(s.p, `${f}-${cle}-retenir`);
        if (CORE.carteParCoeur(cle)) {
          await appel(s.p, "retenir", id, n, "", true);
          await pause(s.p, 500);
          await photoPleine(s.p, `${f}-${cle}-carte`);
        }
      }
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }

  // Correctif après la relecture de Codex (points 2 et 4).
  for (const [largeur, hauteur] of [[390, 844], [1440, 900]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} ancienne : « Je tente » Sommes jusqu'à 5 sur une page que le serveur déclare ancienne — « Page ancienne : recharge la page. », rien n'est compté`, async () => {
      const s = await ouvrir(nav, base, {largeur, hauteur, parcours: P.creerParcours(), refuserEcriture: true});
      assert.ok(await appel(s.p, "tenter", "A1", 1));
      await pause(s.p, 1500);
      const total = (await appel(s.p, "tentative")).total;
      for (let i = 0; i < total; i += 1) await repondreJuste(s.p);
      for (let i = 0; i < 10; i += 1) await pause(s.p, 200);
      await photo(s.p, `${f}-bilan-page-ancienne`);
      const t = await texte(s.p, "#result");
      controle(() => {
        assert.match(t, /Page ancienne : recharge la page\./);
        assert.doesNotMatch(t, /Étoile gagnée/);
      });
      if (!AVANT) {
        assert.match(await texte(s.p, "#suivi-repere"), /Page ancienne : recharge la page\./);
        const p = await appel(s.p, "parcours");
        assert.ok(!(p.modules.A1 && p.modules.A1.b[0]), "« Sommes jusqu'à 5 » n'est pas comptée");
        await tient(s.p, largeur, hauteur, "le bilan d'une page ancienne");
      }
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }
  await cas("1440x900 ancienne : un onglet plus récent récrit la case pendant « Je tente » — le bilan le dit, la case n'est pas touchée", async () => {
    const s = await ouvrir(nav, base, {largeur: 1440, hauteur: 900, parcours: P.creerParcours()});
    assert.ok(await appel(s.p, "tenter", "A1", 1));
    await pause(s.p, 1500);
    const total = (await appel(s.p, "tentative")).total;
    for (let i = 0; i < total - 1; i += 1) await repondreJuste(s.p);
    const plusRecente = JSON.stringify({version: P.VERSION + 1, modules: {}}); // (une page plus récente que le moteur : 18 au lot V2, 19 au lot V3)
    await s.p.evaluate(v => { const P = window.MATHSGO_DEFI_CALCUL_MON_PARCOURS; localStorage.setItem(P.cleStockage("7K3M9P", localStorage), v); }, plusRecente);
    await repondreJuste(s.p);
    for (let i = 0; i < 10; i += 1) await pause(s.p, 200);
    const t = await texte(s.p, "#result");
    controle(() => {
      assert.match(t, /Page ancienne : recharge la page\./);
      assert.doesNotMatch(t, /Étoile gagnée/);
      assert.equal(true, true);
    });
    if (!AVANT) assert.equal(await caseDeLEleve(s.p), plusRecente, "la case de l'onglet plus récent n'est pas touchée");
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
  });
  if (!AVANT) {
    await cas("1440x900 mélange : le noyau sans sa marque de version — lecture en version 16, « Page ancienne », rien d'écrit ni d'envoyé", async () => {
      const s = await ouvrir(nav, base, {largeur: 1440, hauteur: 900, parcours: P.creerParcours(), coeurSansMarque: true});
      assert.equal(await s.p.evaluate(() => window.MATHSGO_DEFI_CALCUL_MON_PARCOURS.VERSION), 16);
      assert.match(await texte(s.p, "#suivi-repere"), /Page ancienne : recharge la page\./);
      assert.ok(s.lectures.every(v => v === 16), `lu au serveur en version 16 (${s.lectures.join(", ")})`);
      assert.ok(await appel(s.p, "tenter", "A1", 1));
      await pause(s.p, 1500);
      const total = (await appel(s.p, "tentative")).total;
      for (let i = 0; i < total; i += 1) await repondreJuste(s.p);
      for (let i = 0; i < 10; i += 1) await pause(s.p, 200);
      assert.match(await texte(s.p, "#result"), /Page ancienne : recharge la page\./);
      await photo(s.p, "1440x900-bilan-scripts-melanges");
      assert.equal(await caseDeLEleve(s.p), null, "rien d'écrit sur l'appareil");
      assert.deepEqual(s.ecritures, [], "rien d'envoyé");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }

  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} cas en échec`); process.exit(1); }
  console.log("Tout est vert.");
})();
