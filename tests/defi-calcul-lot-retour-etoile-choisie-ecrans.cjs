// Recette des écrans du lot « revenir à l'étoile choisie » de Défi calcul
// (16/12/2026, constat de Gwenaël, planche validée le 16/12 : « oui, tu codes
// comme ça »). La vraie page, Kévin connecté par code (serveur simulé), le
// mardi 15 décembre, des calculs du jour à faire d'abord (le parcours de la
// recette « l'étoile qui a tenu »).
//
//   node tests/defi-calcul-lot-retour-etoile-choisie-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-retour-etoile-choisie-ecrans.cjs
//   LENT=8 (Chromium) : le processeur ralenti 8 fois, comme une machine lente.
//   Tailles : 360 × 740, 390 × 664 (téléphones), 1440 × 900 (ordinateur).
//   SORTIE=captures/ … : les captures.
//
//   le panneau   une étoile à gagner touchée : « Avant : tes calculs du
//                jour, … Ensuite, tu reviens ici. », « Commencer » ;
//   le bilan     « Continuer — Tu voulais : <l'étoile> » (le bouton
//                principal) ; il rouvre la carte, le panneau de CETTE étoile,
//                « Tes calculs du jour sont faits. Tu avais choisi cette
//                étoile : c'est parti ? », Je tente et J'apprends ; rien ne
//                se lance ;
//   la carte     « ← Revenir à la carte » : la carte, panneau fermé, et
//                l'étoile oubliée (le « Continuer » de la carte n'en parle pas) ;
//   la pause     à la moitié de la séance, « Continuer mon parcours — Tu
//                voulais : … » rouvre aussi son panneau.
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
    if (c.lire) return ok({ok: true, existe: true, parcours: PARCOURS_DE_KEVIN, revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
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


// Le parcours de Kévin, fabriqué avec le vrai moteur.
const PALIER = P.SEUILS.seance.paliers;
let PARCOURS_DE_KEVIN = P.creerParcours();
function gagner(jour, combien) {
  const sauf = [];
  PARCOURS_DE_KEVIN = P.ouvrirSeance(PARCOURS_DE_KEVIN, CARTE, {aujourdhui: jour, palier: PALIER, alea: .5});
  for (let k = 0; k < combien; k += 1) {
    const s = P.continuer(PARCOURS_DE_KEVIN, CARTE, {aujourdhui: jour, palier: PALIER, sansPaquet: true, sauf});
    if (s.type !== "etoile") break;
    sauf.push(`${s.module}-${s.niveau}`);
    const reponses = Array.from({length: CORE.tailleTentative(`${s.module}-${s.niveau}`)}, () => ({juste: true, ms: 2000}));
    const x = P.appliquerTentative(PARCOURS_DE_KEVIN, {module: s.module, niveau: s.niveau, reponses}, {aujourdhui: jour, carte: CARTE, palier: PALIER});
    assert.ok(!x.refuse, x.refuse);
    PARCOURS_DE_KEVIN = x.parcours;
  }
  return sauf;
}
const TENUES = gagner("2026-12-01", 3);
PARCOURS_DE_KEVIN = P.ouvrirSeance(PARCOURS_DE_KEVIN, CARTE, {aujourdhui: "2026-12-08", palier: PALIER, alea: .5});
for (const cle of TENUES) {
  const [module, niveau] = cle.split("-");
  const x = P.appliquerRetour(PARCOURS_DE_KEVIN, {module, niveau: Number(niveau), juste: true, ms: 2000, type: "P", sorte: 1}, {aujourdhui: "2026-12-08", carte: CARTE});
  assert.ok(!x.refuse && x.mouvement.tenu === 7, `${cle} a tenu une semaine`);
  PARCOURS_DE_KEVIN = x.parcours;
}
const DUES = gagner("2026-12-08", 8);
assert.equal(DUES.length, 8);

async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
let echecs = 0;
const texte = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ""; }, sel).then(espaces);
async function cliquerTexte(p, motif) {
  const ok = await p.evaluate(src => { const re = new RegExp(src); const b = [...document.querySelectorAll("button, a[href], [role=button]")].find(b => b.getClientRects().length && !b.disabled && re.test((b.innerText || "").replace(/[\s\u00a0\u202f]+/g, " ").trim())); if (b) b.click(); return Boolean(b); }, motif.source);
  assert.ok(ok, `bouton ${motif}`);
}
// Répondre juste au calcul à l'écran, après `attente` ms (un geste au début
// pour que le temps actif compte).
async function repondre(p, attente) {
  const r = await p.evaluate(() => { const T = window.__MATHSGO_DEFI_CALCUL_TEST__; const c = T.calcul(); return c ? window.MATHSGO_DEFI_CALCUL_CORE.ecrireReponse(c, c.reponse) : null; });
  assert.ok(r !== null, "un calcul à l'écran");
  await p.keyboard.press("Shift");
  await pause(p, attente);
  await p.keyboard.type(String(r).replace(/[\s\u00a0\u202f]/g, ""));
  await p.keyboard.press("Enter");
  await pause(p, 2500);
}
const enJeu = p => p.evaluate(() => { const e = document.getElementById("play"); return Boolean(e && e.getClientRects().length); });


// Une étoile à gagner de l'étage affiché, touchée sur la carte.
async function toucherUneEtoile(p) {
  const choisie = await p.evaluate(() => {
    const c = [...document.querySelectorAll("#carte-lignes .ck-case[data-cle]")].find(c => / : à gagner$/.test(c.getAttribute("aria-label") || ""));
    return c ? {cle: c.dataset.cle, nom: c.getAttribute("aria-label").replace(/ : à gagner$/, "").replace(/\s+/g, " ")} : null;
  });
  assert.ok(choisie, "une étoile à gagner sur la carte");
  await p.click(`.ck-case[data-cle="${choisie.cle}"]`); await pause(p, 600);
  return choisie;
}
const panneauOuvert = p => p.evaluate(() => !document.getElementById("carte-panneau").hidden);
const boutonsDuBilan = p => p.evaluate(() => [...document.querySelectorAll("#result-suite button")].filter(b => b.getClientRects().length).map(b => ({t: b.innerText.replace(/\s+/g, " ").trim(), primaire: b.classList.contains("primary")})));
async function verifierPanneauRouvert(p, choisie, quoi) {
  assert.equal(await enJeu(p), false, `${quoi} : rien ne se lance`);
  assert.equal(await panneauOuvert(p), true, `${quoi} : le panneau est ouvert`);
  assert.equal(await texte(p, "#panneau-titre"), choisie.nom, `${quoi} : le panneau de l'étoile choisie`);
  const panneau = await texte(p, "#carte-panneau");
  assert.match(panneau, /Tes calculs du jour sont faits\. Tu avais choisi cette étoile : c’est parti \?/, `${quoi} : la phrase`);
  const boutons = await p.evaluate(() => [...document.querySelectorAll("#carte-panneau button")].filter(b => b.getClientRects().length).map(b => b.innerText.replace(/\s+/g, " ").trim()));
  assert.ok(boutons.some(t => /^Je tente\b/.test(t)) && boutons.some(t => /^J’apprends\b/.test(t)), `${quoi} : Je tente et J'apprends (${boutons.join(" | ")})`);
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  for (const [largeur, hauteur, appareil] of [[360, 740, "petit-tel"], [390, 664, "tel"], [1440, 900, "ordi"]]) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    await cas("le panneau dit qu'on reviendra ; le bilan y ramène, panneau ouvert, sans lancer l'étoile", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      const choisie = await toucherUneEtoile(p);
      assert.match(await texte(p, "#carte-panneau"), /Avant : tes calculs du jour, \d+ minutes? environ\. Ensuite, tu reviens ici\./);
      await photo(p, `panneau-${appareil}`);
      await p.click("#carte-panneau button.primary"); await pause(p, 1200);
      assert.equal(await enJeu(p), true, "les calculs du jour d'abord");
      for (let n = 0; n < 60 && await enJeu(p); n += 1) await repondre(p, 1500);
      // (Lot « après les calculs du jour », 20/12/2026 : il reste du temps —
      // le bloc de l'étoile choisie (25/12/2026), puis « Gagner cette étoile ».)
      assert.match(await texte(p, "#result"), /^Calculs du jour : faits ! .* Il te reste \d+ minutes? L’étoile que tu as choisie /);
      const boutons = await boutonsDuBilan(p);
      const continuer = boutons.find(b => /^Gagner cette étoile$/.test(b.t));
      assert.ok(continuer, `un « Gagner cette étoile » (${boutons.map(b => b.t).join(" | ")})`);
      assert.equal(await texte(p, ".ck-a-gagner-nom b"), choisie.nom, "le nom de l'étoile choisie");
      assert.equal(continuer.primaire, true, "le bouton principal");
      assert.ok(boutons.some(b => b.t === "← Revenir à la carte"), "« ← Revenir à la carte » reste");
      await tient(p, largeur, hauteur, "le bilan");
      await photo(p, `bilan-${appareil}`);
      await cliquerTexte(p, /^Gagner cette étoile$/); await pause(p, 800);
      await verifierPanneauRouvert(p, choisie, "Gagner cette étoile");
      await photo(p, `panneau-rouvert-${appareil}`);
      // Fermé puis rouvert à la main : un panneau ordinaire, sans la phrase.
      await p.click("#panneau-fermer"); await pause(p, 400);
      await p.click(`.ck-case[data-cle="${choisie.cle}"]`); await pause(p, 600);
      assert.doesNotMatch(await texte(p, "#carte-panneau"), /Tu avais choisi cette étoile/);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("« ← Revenir à la carte » : la carte, panneau fermé, et l'étoile oubliée", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      const choisie = await toucherUneEtoile(p);
      await p.click("#carte-panneau button.primary"); await pause(p, 1200);
      for (let n = 0; n < 60 && await enJeu(p); n += 1) await repondre(p, 1500);
      await cliquerTexte(p, /^← Revenir à la carte$/); await pause(p, 800);
      assert.equal(await enJeu(p), false);
      assert.equal(await panneauOuvert(p), false, "panneau fermé");
      assert.doesNotMatch(await texte(p, "body"), /Tu voulais|que tu as choisie/, "l'étoile est oubliée");
      // Elle se rouvre comme toute étoile, sans la phrase.
      await p.click(`.ck-case[data-cle="${choisie.cle}"]`); await pause(p, 600);
      assert.doesNotMatch(await texte(p, "#carte-panneau"), /Tu avais choisi cette étoile/);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("la pause à la moitié de la séance : « Continuer mon parcours — Tu voulais : … »", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      const choisie = await toucherUneEtoile(p);
      await p.click("#carte-panneau button.primary"); await pause(p, 1200);
      for (let joues = 0; joues < 60 && await enJeu(p); joues += 1) await repondre(p, 55000);
      assert.match(await texte(p, "#result"), /^La moitié de ta séance est passée\./);
      const boutons = await boutonsDuBilan(p);
      assert.match(boutons[0].t, /^Finir mes calculs du jour \d+ restent?$/);
      assert.equal(boutons[0].primaire, true, "« Finir mes calculs du jour » reste le bouton principal");
      assert.equal(boutons[1].t, `Continuer mon parcours Tu voulais : ${choisie.nom}`);
      assert.equal(boutons[1].primaire, false);
      assert.equal(boutons[2].t, "← Revenir à la carte");
      await photo(p, `pause-${appareil}`);
      await cliquerTexte(p, /^Continuer mon parcours Tu voulais/); await pause(p, 800);
      await verifierPanneauRouvert(p, choisie, "Continuer mon parcours");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("« Finir mes calculs du jour » après la pause : le bilan y ramène toujours", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      const choisie = await toucherUneEtoile(p);
      await p.click("#carte-panneau button.primary"); await pause(p, 1200);
      for (let joues = 0; joues < 60 && await enJeu(p); joues += 1) await repondre(p, 55000);
      await cliquerTexte(p, /^Finir mes calculs du jour/); await pause(p, 1200);
      for (let n = 0; n < 60 && await enJeu(p); n += 1) await repondre(p, 1500);
      const bilan = await texte(p, "#result");
      assert.match(bilan, /^(Tes calculs du jour sont faits\.|Calculs du jour : faits !)/);
      const boutons = await boutonsDuBilan(p);
      const voulue = boutons.find(b => /^Gagner cette étoile$/.test(b.t));
      // (La séance peut être finie : alors « Continuer » mène à « Séance
      // terminée », comme avant, et l'étoile attend demain.)
      if (voulue) {
        assert.equal(await texte(p, ".ck-a-gagner-nom b"), choisie.nom);
        await cliquerTexte(p, /^Gagner cette étoile$/); await pause(p, 800);
        await verifierPanneauRouvert(p, choisie, "après Finir");
      } else assert.ok(boutons.some(b => b.t === "Continuer"), `la séance finie : « Continuer » (${boutons.map(b => b.t).join(" | ")})`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
