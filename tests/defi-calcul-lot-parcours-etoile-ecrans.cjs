// Recette des écrans du lot « parcours d'une étoile » de Défi calcul
// (05/12/2026, planches PE-1 et PE-2 validées par Gwenaël). La vraie page,
// servie en local ; le serveur de suivi simulé.
//
//   node tests/defi-calcul-lot-parcours-etoile-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches).
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   cas        J'apprends repris après la leçon : « Cas 1 sur N », « Essaie
//              seul », « Montre-moi » à la place de « Je ne sais pas » ; un
//              faux : la correction, « Avec le dessin », « Pareil, sans
//              aide » ; « Montre-moi » : le dessin sur le même calcul ;
//   fin        « ✓ Tu as vu tous les cas. », À retenir, « À toi de jouer ! »,
//              « Je tente » (en premier) et « Je m'entraîne encore » ; pas
//              d'étoile gagnée ; « Je tente » s'ouvre ;
//   panneau    l'étoile prête : « Tu as vu tous les cas. L'étoile se gagne
//              à « Je tente ». » ;
//   retour     le premier retour d'une étoile gagnée hier : 3 calculs ; un
//              faux, elle reste et revient demain ;
//   aides      les aides des décimaux : la règle et le contrôle à l'écran.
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
const CARTE = CORE.carte();
const JOUR = "2026-12-05";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = process.env.AVANT === "1";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const BLEU = "rgb(7, 85, 184)";
const FORMATS = [["telephone", 390, 844], ["ordinateur", 1366, 657]];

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
  if (process.env.SEUL && !nom.includes(process.env.SEUL)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
async function ouvrir(nav, base, largeur, hauteur, {reglages = {}, parcours = null, code = true, requete = ""} = {}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(avecCode => { try { if (!sessionStorage.getItem("__recette")) { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("__recette", "1"); } if (avecCode) sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; }, code);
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

const reponse = p => p.evaluate(() => { const T = window.__MATHSGO_DEFI_CALCUL_TEST__; const C = window.MATHSGO_DEFI_CALCUL_CORE; const c = T.calcul(); return c ? C.ecrireReponse(c, c.reponse) : null; });
async function repondre(p, juste) {
  const r = juste ? await reponse(p) : "9999";
  await p.keyboard.type(String(r).replace(/[\s\u00a0\u202f]/g, ""));
  await pause(p, 100);
  await p.keyboard.press("Enter");
  await pause(p, 400);
}
async function suivant(p) { await pause(p, 2500); await p.click("#validate"); await pause(p, 3000); }
// Une écriture jamais vue : son exemple résolu d'abord (lot C3), puis « À toi ».
async function passerExemple(p) {
  const vu = espaces(await p.evaluate(() => document.querySelector("#question-count").textContent)) === "Un exemple";
  if (vu) { await pause(p, 600); await p.click("#validate"); await pause(p, 1200); }
  return vu;
}
const etat = p => p.evaluate(() => ({compte: document.querySelector("#question-count").textContent, fil: document.querySelector("#seance-fil").textContent,
  skip: document.querySelector("#skip").textContent, aide: !document.querySelector("#aide").hidden, expr: document.querySelector("#expression").textContent,
  jeu: !document.querySelector("#play").hidden, bouton: document.querySelector("#validate").textContent})).then(e => Object.assign(e, {compte: espaces(e.compte), fil: espaces(e.fil), expr: espaces(e.expr)}));

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch();
  for (const [format, largeur, hauteur] of FORMATS) {
    console.log(`${format} (${largeur} × ${hauteur})`);
    await cas(`${format} · cas et fin de J'apprends`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(p, "reprendre", "M2", 2, 1));
      await pause(p, 400);
      // (Le premier cas, « □ × 100 = 3 700 », est une écriture que la leçon
      // ne montre pas : son exemple résolu passe d'abord.)
      if (await passerExemple(p)) await photo(p, `${format}-0-exemple-passe`);
      let e = await etat(p);
      assert.match(e.compte, /^Cas 1 sur [2-9]$/);
      assert.equal(e.fil, "Essaie seul");
      assert.equal(e.skip, "Montre-moi");
      assert.equal(e.aide, false, "l'essai : sans dessin");
      await photo(p, `${format}-1-essai`);
      await tient(p, largeur, hauteur, "essai");
      const total = Number(e.compte.split(" sur ")[1]);
      await repondre(p, false);
      assert.equal((await etat(p)).bouton, "Suivant", "un faux : la correction");
      await photo(p, `${format}-2-faux`);
      await suivant(p);
      e = await etat(p);
      assert.equal(e.fil, "Avec le dessin");
      assert.equal(e.aide, true);
      assert.equal(e.skip, "Je ne sais pas");
      await photo(p, `${format}-3-dessin`);
      await tient(p, largeur, hauteur, "dessin");
      await repondre(p, true);
      await pause(p, 3000);
      e = await etat(p);
      assert.equal(e.fil, "Pareil, sans aide");
      assert.equal(e.aide, false);
      await repondre(p, true);
      await pause(p, 3000);
      await passerExemple(p);
      e = await etat(p);
      assert.equal(e.compte, `Cas 2 sur ${total}`);
      // « Montre-moi » : le dessin, sur le même calcul.
      const avant = e.expr;
      await p.click("#skip");
      await pause(p, 400);
      e = await etat(p);
      assert.equal(e.fil, "Avec le dessin");
      assert.equal(e.aide, true);
      assert.equal(e.expr.replace(/\s/g, ""), avant.replace(/\s/g, ""), "le même calcul");
      await photo(p, `${format}-4-montre-moi`);
      await repondre(p, true);
      await pause(p, 3000);
      for (let n = 0; n < 40 && (await etat(p)).jeu; n += 1) {
        if ((await etat(p)).bouton === "Suivant") { await suivant(p); continue; }
        if (await passerExemple(p)) continue;
        await repondre(p, true);
        await pause(p, 3000);
      }
      const fin = await texte(p, "#result");
      assert.match(fin, /✓ Tu as vu tous les cas\./);
      assert.match(fin, /À RETENIR|À retenir/);
      assert.match(fin, /À toi de jouer ! L’étoile se gagne à « Je tente »\./);
      const boutons = await p.evaluate(() => [...document.querySelectorAll("#result-suite button")].map(b => b.textContent.trim()));
      assert.deepEqual(boutons.slice(0, 2), ["Je tente", "Je m’entraîne encore"]);
      assert.doesNotMatch(fin, /Réussi|Étoile gagnée/);
      const l = (await appel(p, "parcours")).modules.M2;
      assert.equal(l.b[1], 0, "pas d'étoile");
      await photo(p, `${format}-5-fin`);
      await tient(p, largeur, hauteur, "fin");
      await p.click("#result-suite button");
      await pause(p, 600);
      assert.equal(await appel(p, "genre"), "tente");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · le panneau de l'étoile prête`, async () => {
      let parcours = P.noterLeconCommencee(P.creerParcours(), {module: "A1", niveau: 1}, {aujourdhui: "2026-12-04"});
      parcours = P.appliquerSerie(parcours, {module: "A1", niveau: 1, genre: "apprends", causes: {}, cas: 1,
        reponses: [{juste: true, outil: "aucun", cas: 0, role: "essai"}]}, {aujourdhui: "2026-12-04", carte: CARTE}).parcours;
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {parcours});
      await p.click(`#carte-lignes [data-cle="A1-1"]`);
      await pause(p, 400);
      assert.match(await texte(p, "#carte-panneau"), /Tu as vu tous les cas\. L’étoile se gagne à « Je tente »\./);
      assert.match(await texte(p, "#carte-panneau"), /On te montre, puis tu essaies chaque cas\./);
      await photo(p, `${format}-6-panneau`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · le premier retour : 3 calculs, un faux permis`, async () => {
      let parcours = P.noterLeconCommencee(P.creerParcours(), {module: "A1", niveau: 1}, {aujourdhui: "2026-12-04"});
      parcours = P.appliquerTentative(parcours, {module: "A1", niveau: 1, reponses: Array.from({length: 12}, () => ({juste: true, ms: 2000}))}, {aujourdhui: "2026-12-04", carte: CARTE}).parcours;
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {parcours});
      await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(b => b.offsetParent && /^Commencer/.test(b.textContent.trim())); b.click(); });
      for (let i = 0; i < 10; i += 1) await pause(p, 200);
      assert.equal(await appel(p, "genre"), "jour");
      assert.equal((await etat(p)).compte, "1 / 3");
      await photo(p, `${format}-7-retour`);
      await repondre(p, false);
      await suivant(p);
      assert.equal((await etat(p)).compte, "2 / 3");
      await repondre(p, true);
      await pause(p, 3000);
      await repondre(p, true);
      await pause(p, 3000);
      assert.match(await texte(p, "#result"), /2 justes sur 3/);
      const l = (await appel(p, "parcours")).modules.A1;
      assert.equal(l.b[0], P.SEUILS.revision.entree, "un faux : elle reste");
      assert.equal(l.e[0], "2026-12-06", "elle revient demain");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    // Relecture de Codex (5b) : un cas d'un seul calcul (un fait par cœur)
    // ne repose pas son « pareil » juste après le dessin.
    await cas(`${format} · un fait par cœur : le « pareil » après le cas suivant`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(p, "reprendre", "A1", 7, 1));
      await pause(p, 400);
      await passerExemple(p);
      const premier = await etat(p);
      await p.click("#skip");
      await pause(p, 400);
      assert.equal((await etat(p)).fil, "Avec le dessin");
      await repondre(p, true);
      await pause(p, 3000);
      await passerExemple(p);
      const apres = await etat(p);
      assert.notEqual(apres.expr.replace(/\s/g, ""), premier.expr.replace(/\s/g, ""), "pas le même calcul juste après");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    // Relecture de Codex (3a) : la page rechargée après un faux reprend au
    // 2e calcul, et le faux compte encore.
    await cas(`${format} · le premier retour rechargé après un faux`, async () => {
      let parcours = P.noterLeconCommencee(P.creerParcours(), {module: "A1", niveau: 1}, {aujourdhui: "2026-12-04"});
      parcours = P.appliquerTentative(parcours, {module: "A1", niveau: 1, reponses: Array.from({length: 12}, () => ({juste: true, ms: 2000}))}, {aujourdhui: "2026-12-04", carte: CARTE}).parcours;
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {parcours});
      const commencer = async () => {
        // (Rechargée, la séance est ouverte : « Continuer » sur la carte.)
        await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(b => b.offsetParent && /^Commencer/.test(b.textContent.trim())) || document.querySelector("#carte-continuer"); b.click(); });
        for (let i = 0; i < 10; i += 1) await pause(p, 200);
      };
      await commencer();
      await repondre(p, false);
      await suivant(p);
      const deuxieme = (await etat(p)).expr;
      await p.reload();
      for (let i = 0; i < 30; i += 1) await pause(p, 100);
      await commencer();
      assert.equal(await appel(p, "genre"), "jour");
      assert.equal((await etat(p)).expr, deuxieme, "on reprend au 2e calcul");
      for (let k = 0; k < 2; k += 1) { await repondre(p, true); await pause(p, 3000); }
      const l = (await appel(p, "parcours")).modules.A1;
      assert.equal(l.b[0], P.SEUILS.revision.entree, "le faux d'avant le rechargement compte : elle reste");
      assert.equal(l.e[0], "2026-12-06", "elle revient demain");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    // 2e relecture de Codex (point 4) : J'apprends arrêté aux cas, rouvert
    // (la page rechargée, le lendemain) : les cas déjà vus ne reviennent pas.
    await cas(`${format} · J'apprends repris : les cas vus ne reviennent pas`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(p, "reprendre", "A1", 7, 1));
      await pause(p, 400);
      await passerExemple(p);
      const avant = await appel(p, "casDeLaSerie");
      assert.ok(avant.length >= 2);
      await repondre(p, true);
      await pause(p, 3000);
      const garde = await p.evaluate(() => JSON.parse(localStorage.getItem("mathsgo-defi-calcul-cas") || "{}"));
      const vus = ((garde["7K3M9P"] || {})["A1-7"] || {}).vus || [];
      assert.deepEqual(vus, [avant[0]], "le cas vu est gardé sur l'appareil");
      await p.reload();
      for (let i = 0; i < 30; i += 1) await pause(p, 100);
      assert.ok(await appel(p, "reprendre", "A1", 7, 1));
      await pause(p, 400);
      const apres = await appel(p, "casDeLaSerie");
      assert.ok(!apres.includes(avant[0]), `le cas vu ne revient pas : ${apres.join(" / ")}`);
      assert.match((await etat(p)).compte, new RegExp(`sur ${apres.length}$`));
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · les aides des décimaux`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      for (const [nom, m, n, t, attendu] of [["div-demi", "D15", 1, "4,5 ÷ 0,5 = □", /÷ 0,5, c’est × 2.*plus grand/],
        ["div-dixieme", "D15", 1, "1,9 ÷ 0,1 = □", /plus grand/], ["dizaines", "D11", 2, "0,02 × 400 = □", /800 centièmes = 800 ÷ 100 = \?.*plus petit que 400/],
        ["decimaux", "D12", 1, "1,6 × 0,2 = □", /dixièmes × dixièmes = centièmes.*32 centièmes = \?.*entre 1 × 0,2 = 0,2 et 2 × 0,2 = 0,4/],
        ["carre", "D12", 1, "0,6 × 0,7 = □", /dixièmes × dixièmes = centièmes.*42 centièmes = \?.*plus petit que chacun des deux nombres/]]) {
        assert.ok(await appel(p, "poser", m, n, t, "image"), t);
        await pause(p, 800);
        const lu = await p.evaluate(() => { const s = document.querySelector("#aide > svg"); return s ? s.getAttribute("aria-label") : ""; });
        assert.match(espaces(lu), attendu, `${t} : ${lu}`);
        const taille = await p.evaluate(() => { const b = document.querySelector("#aide > svg").getBoundingClientRect(); return {h: b.height, w: b.width}; });
        assert.ok(taille.h >= 120, `${t} : le dessin se lit (${Math.round(taille.h)} px de haut)`);
        await photo(p, `${format}-8-aide-${nom}`);
        await tient(p, largeur, hauteur, t);
      }
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} écran(s) à revoir` : "tout est bon");
  process.exitCode = echecs ? 1 : 0;
})();
