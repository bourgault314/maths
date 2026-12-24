// Recette des écrans du lot « écrans de la séance » de Défi calcul
// (15/12/2026, planche E1 validée par Gwenaël). La vraie page, un élève neuf
// connecté par code (serveur simulé).
//
//   node tests/defi-calcul-lot-ecrans-de-la-seance-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-ecrans-de-la-seance-ecrans.cjs
//   Tailles : 360 × 740, 390 × 664 (téléphones), 1440 × 900 (ordinateur).
//   SORTIE=captures/ … : les captures.
//   LENT=8 (Chromium) : le processeur ralenti 8 fois, comme une machine lente.
//
//   la carte     « CP » … « 1re spé » sous les ceintures ; le but du jour sans
//                case : « Aujourd'hui : une étoile de la ligne Jusqu'à 20 » ;
//   Je tente     ni « Calcul 1 sur 6 », ni pastille, ni barre ; les ronds et
//                « 5 justes pour l'étoile » ; la flèche de retour reste ;
//   Ma carte     la table des sommes prend presque toute la largeur au
//                téléphone, l'écran tient sans défiler ;
//   la fin       des « Je tente » ratés jusqu'à ce que le temps soit passé
//                (« Continuer » au bilan) : « Séance
//                terminée » dit « Aujourd'hui : N calculs en M minutes », puis
//                « En route » (l'étoile, « pas encore (2 essais) ») ; pas de
//                ligne de but (il n'est pas fait), aucune case vide.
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
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  if (process.env.LENT && process.env.NAVIGATEUR !== "webkit") { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", {rate: +process.env.LENT}); }
  await p.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Kévin", classe: "5e B", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  // La page doit avoir fini de s'ouvrir (« Commencer » écrit) avant qu'on
  // joue : sur une machine lente, l'ouverture arriverait après.
  const prete = () => p.evaluate(() => /minutes|Commencer|Continuer|Encore/.test((document.getElementById("carte-continuer") || {}).textContent || ""));
  for (let i = 0; i < 600 && !(await prete()); i += 1) await pause(p, 100);
  assert.ok(await prete(), "la page s'est ouverte");
  // L'horloge de la page s'arrête : seules les pauses de la recette la font
  // avancer (sinon le temps réel passe pendant les clics d'une machine lente).
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1000));
  await pause(p, 100);
  return {ctx, p, erreurs};
}
const taper = async (p, t) => { for (const c of String(t)) if (/[0-9]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 60); };
const valider = async p => { await p.click("#validate"); await pause(p, 250); };
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); numero += 1; await p.screenshot({path: path.join(SORTIE, `${String(numero).padStart(2, "0")}-${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}

async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
let echecs = 0;
const visible = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return false; const st = getComputedStyle(e); return st.display !== "none" && st.visibility !== "hidden"; }, sel);
const texte = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ""; }, sel).then(espaces);
// Un geste de l'élève, une demi-minute après le précédent (le temps actif compte).
const geste = async (p, f) => { await pause(p, 30000); await f(); await pause(p, 400); };
async function cliquerTexte(p, motif) {
  const ok = await p.evaluate(src => { const re = new RegExp(src); const b = [...document.querySelectorAll("button, a[href], [role=button]")].find(b => b.getClientRects().length && !b.disabled && re.test((b.innerText || "").replace(/[\s\u00a0\u202f]+/g, " ").trim())); if (b) b.click(); return Boolean(b); }, motif.source);
  assert.ok(ok, `bouton ${motif}`);
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  for (const [largeur, hauteur, appareil] of [[360, 740, "petit-tel"], [390, 664, "tel"], [1440, 900, "ordi"]]) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    await cas("la carte : les classes sous les ceintures, le but du jour sans case", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      const classes = await p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].map(b => [b.querySelector(".ck-onglet-classe").textContent, b.querySelector(":scope > span").textContent]));
      assert.deepEqual(classes.map(c => c[0]), ["CP", "CE1", "CE2", "CM1", "CM2", "6e", "5e", "4e", "3e", "2de", "1re spé"]);
      assert.equal(classes[0][1], "0/21", "le compte reste dessous");
      assert.equal(await p.evaluate(() => document.querySelectorAll("#acc-but .ck-coche").length), 0, "pas de case");
      assert.equal(await texte(p, "#acc-but"), "Aujourd’hui : une étoile de la ligne Jusqu’à 20");
      assert.equal(await p.evaluate(() => document.querySelector("#acc-but b").textContent.replace(/\u00a0/g, " ")), "Aujourd’hui :");
      await photo(p, `carte-${appareil}`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("Je tente allégé, puis « Séance terminée » qui dit ce qui a été fait", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      await cliquerTexte(p, /^Commencer/); await pause(p, 1200);
      assert.equal(await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.genre()), "tente");
      for (const sel of ["#question-count", "#time", "#play .progress-track"]) assert.equal(await visible(p, sel), false, `${sel} caché`);
      assert.equal(await visible(p, "#game-menu"), true, "la flèche de retour reste");
      assert.match(await texte(p, "#escalier"), /5 justes pour l’étoile/);
      const haut = await p.evaluate(() => ({ronds: document.querySelector("#escalier").getBoundingClientRect().bottom, calcul: document.querySelector("#expression").getBoundingClientRect().top}));
      assert.ok(haut.calcul - haut.ronds < 60, `le calcul est sous les ronds (${Math.round(haut.calcul - haut.ronds)} px)`);
      await tient(p, largeur, hauteur, "Je tente");
      await photo(p, `tente-${appareil}`);
      // Des « Je tente » ratés (tout faux ; depuis le 23/12/2026, ils se jouent
      // jusqu'au 6e calcul), deux gestes par minute : le temps de la séance passe.
      let calculs = 0;
      for (let essai = 0; essai < 6; essai += 1) {
        for (let k = 0; k < 6; k += 1) {
          assert.equal(await visible(p, "#play"), true, `le calcul ${k + 1} sur 6 se joue`);
          await geste(p, () => p.click('#play [data-key="9"]'));
          await geste(p, () => p.click("#validate")); calculs += 1;
          if (await visible(p, "#validate") && await p.evaluate(() => document.querySelector("#validate").textContent) !== "Valider") await geste(p, () => p.click("#validate"));
        }
        await pause(p, 1500);
        assert.match(await texte(p, "#result"), /Pas encore validée\./, "le bilan d'un « Je tente » raté");
        // Le temps passé, le bilan propose « Continuer » (vers « Séance terminée »).
        const continuer = await p.evaluate(() => [...document.querySelectorAll("#result-suite button")].some(b => b.getClientRects().length && /^Continuer/.test(b.innerText.trim())));
        if (continuer) break;
        await geste(p, () => cliquerTexte(p, /^Je retente$/)); await pause(p, 1200);
      }
      const essais = calculs / 6;
      assert.ok(essais >= 2, "au moins deux essais");
      await cliquerTexte(p, /^Continuer/); await pause(p, 1200);
      const fin = await texte(p, "#result");
      assert.match(fin, /^Séance terminée/);
      const m = fin.match(/Aujourd’hui : (\d+) calculs en (\d+) minutes/);
      assert.ok(m, `le résumé : ${fin.slice(0, 120)}`);
      assert.equal(Number(m[1]), calculs, "les calculs répondus");
      assert.ok(Number(m[2]) >= 10, "au moins 10 minutes");
      assert.match(fin, new RegExp(`En route Sommes jusqu’à 5 « Je tente » : pas encore \\(${essais} essais\\)\\. Demain : J’apprends\\.`));
      assert.equal(await p.evaluate(() => document.querySelectorAll("#result-suite .ck-but, #result-suite .ck-coche:not(.ok)").length), 0, "ni but pas fait, ni case vide");
      await tient(p, largeur, hauteur, "Séance terminée");
      await photo(p, `fin-${appareil}`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("Ma carte à apprendre : la table sur presque toute la largeur", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.retenir("A1", 1, null, true)); await pause(p, 600);
      assert.match(await texte(p, "#result-retenir"), /^MA CARTE À APPRENDRE|^Ma carte à apprendre/i);
      const m = await p.evaluate(() => ({table: document.querySelector("#retenir-image .dc-coeur table").getBoundingClientRect().width, zone: document.querySelector("#retenir-image").clientWidth, defile: document.documentElement.scrollHeight > innerHeight + 1}));
      if (largeur <= 620) {
        assert.ok(m.table >= m.zone * .6, `la table grandit (${Math.round(m.table)} / ${m.zone})`);
        assert.equal(m.defile, false, "l'écran ne défile pas");
      }
      await photo(p, `ma-carte-${appareil}`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
