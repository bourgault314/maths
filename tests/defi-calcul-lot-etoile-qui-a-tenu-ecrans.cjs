// Recette des écrans du lot « l'étoile qui a tenu » de Défi calcul
// (15/12/2026, planches T-1 et T-2 validées par Gwenaël ; la coche verte
// remplacée par la planche T-3, puis le 24/12 par la case qui se remplit ;
// « proposer les deux, l'élève choisit »). La vraie page, Kévin connecté par
// code (serveur simulé), le mardi 15 décembre : 3 étoiles gagnées du premier
// coup le 1er décembre et retrouvées le 8 (boîte 5 : elles ont tenu une
// semaine), 8 gagnées du premier coup le 8 (boîte 4 : elles reviennent
// aujourd'hui, à 7 jours).
//
//   node tests/defi-calcul-lot-etoile-qui-a-tenu-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-etoile-qui-a-tenu-ecrans.cjs
//   Tailles : 360 × 740, 390 × 664 (téléphones), 1440 × 900 (ordinateur).
//   SORTIE=captures/ … : les captures.
//
//   la carte     les 3 étoiles qui ont tenu ont le fond, et seulement elles ;
//                le panneau : « Elle a tenu : tu l'as retrouvée une
//                semaine après. » au-dessus de la date du retour ;
//   le bilan     les calculs du jour joués vite et justes : « 8 ont tenu une
//                semaine ou plus ! », « a tenu 1 semaine / revient dans
//                2 semaines », l’étoile dans sa case ; « Séance terminée »
//                comptera 8 étoiles qui ont tenu ;
//   la pause     joués lentement (un geste par minute) : à la moitié de la
//                séance, entre deux étoiles, « La moitié de ta séance est
//                passée. », « Finir mes calculs du jour » (N restent) ou
//                « Continuer mon parcours » ; « Finir » reprend les calculs qui restaient,
//                jusqu'à « Tes calculs du jour sont faits. ».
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

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  for (const [largeur, hauteur, appareil] of [[360, 740, "petit-tel"], [390, 664, "tel"], [1440, 900, "ordi"]]) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    await cas("la carte : le fond des étoiles qui ont tenu, et la phrase du panneau", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      const cases = await p.evaluate(() => [...document.querySelectorAll("#carte-lignes .ck-case[data-cle]")].map(c => ({cle: c.dataset.cle, coche: c.classList.contains("a-tenu"), fond: getComputedStyle(c).backgroundColor, mois: c.classList.contains("mois"), revient: Boolean(c.querySelector(".ck-revient")), aria: c.getAttribute("aria-label")})));
      assert.deepEqual(cases.filter(c => c.coche).map(c => c.cle).sort(), TENUES.slice().sort(), "les 3 qui ont tenu ont le fond, seulement");
      for (const c of cases.filter(c => c.coche)) { assert.match(c.aria, /: gagnée, a tenu une semaine(, dans tes calculs du jour)?$/); assert.equal(c.mois, false, "une semaine : pas encore la bordure"); assert.equal(c.fond, "rgb(255, 237, 176)"); }
      for (const c of cases.filter(c => DUES.includes(c.cle))) assert.equal(c.revient && !c.coche, true, `${c.cle} revient aujourd'hui, sans le fond`);
      // (La flèche : toute étoile qui a au moins un calcul aujourd'hui — les
      // 8 qui reviennent, et les 3 qui ont tenu, pour leurs autres calculs.)
      assert.deepEqual(cases.filter(c => c.revient).map(c => c.cle).sort(), DUES.concat(TENUES).filter(cle => cases.some(c => c.cle === cle)).sort(), "une flèche sur chaque étoile des calculs du jour");
      assert.match(await texte(p, "#carte-reviennent"), /^\d+ calculs du jour, sur 11 étoiles$/);
      await photo(p, `carte-${appareil}`);
      await p.click(`.ck-case[data-cle="${TENUES[0]}"]`); await pause(p, 600);
      const panneau = await texte(p, "#carte-panneau");
      assert.equal(await p.evaluate(() => Boolean(document.querySelector("#panneau-titre > .ck-petite-case.a-tenu:not(.mois) svg.ck-etoile"))), true, "l'étoile du panneau, dans sa case");
      assert.match(panneau, /Elle a tenu : tu l’as retrouvée une semaine après\. Elle revient mardi 22 décembre, dans tes calculs du jour\./);
      await photo(p, `panneau-${appareil}`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("le bilan : « 8 ont tenu une semaine ou plus ! » et « a tenu 1 semaine »", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.match(await texte(p, "#carte-jour, #carte-continuer, body"), /Avant : tes calculs du jour, \d minutes? environ\./);
      await cliquerTexte(p, /^Commencer/); await pause(p, 1200);
      for (let n = 0; n < 60 && await enJeu(p); n += 1) await repondre(p, 1500);
      const bilan = await texte(p, "#result");
      // (Lot « après les calculs du jour », 20/12/2026 : il reste du temps —
      // « Calculs du jour : faits ! », les minutes, puis, depuis le
      // 25/12, le bloc de l'étoile à gagner, avant la liste.)
      assert.match(bilan, /^Calculs du jour : faits ! \d+ justes sur \d+ Il te reste \d+ minutes? (Ta prochaine étoile|Une étoile à regagner|L’étoile que tu as choisie) \S.* Gagner cette étoile Tes étoiles du jour /);
      const premier = await p.evaluate(() => { const b = document.querySelector("#result-suite > .ck-a-gagner:first-child > button"); return b ? {t: b.innerText.replace(/\s+/g, " ").trim(), primaire: b.classList.contains("primary")} : null; });
      assert.ok(premier && /^Gagner cette étoile$/.test(premier.t) && premier.primaire, `« Gagner cette étoile » en premier (${premier && premier.t})`);
      // (Les 3 étoiles qui ont tenu le 8 reviennent aussi, par leurs autres
      // sortes : elles « tiennent », sans « a tenu » — leur retour n'était pas dû.)
      assert.match(bilan, /Tes étoiles du jour (\d+) gardées sur \1 8 ont tenu une semaine ou plus !/);
      const lignes = await p.evaluate(() => [...document.querySelectorAll(".ck-etoile-jour")].map(l => ({coche: Boolean(l.querySelector("span.tenu")), petite: l.firstElementChild.className, quand: l.querySelector(":scope > span:last-child").innerText.replace(/\s+/g, " ").trim()})));
      const tenues = lignes.filter(l => l.coche);
      // (Les 3 du 8 décembre gardent, au bilan, la case qu'elles ont sur la carte.)
      for (const l of lignes) assert.equal(l.petite, "ck-petite-case a-tenu", l.quand);
      assert.equal(tenues.length, 8);
      for (const l of tenues) assert.equal(l.quand.replace(/\u00a0/g, " "), "A tenu 1 semaine, revient dans 2 semaines");
      for (const l of lignes.filter(l => !l.coche)) assert.match(l.quand.replace(/\u00a0/g, " "), /^Revient dans 1 semaine$/);
      const fin = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.finDeSeance());
      assert.deepEqual([fin.retrouves.total, fin.retrouves.tenues], [8, 8], "« Séance terminée » comptera 8 étoiles qui ont tenu");
      await photo(p, `bilan-${appareil}`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("la pause à la moitié de la séance : « Finir mes calculs du jour » ou « Continuer »", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      await cliquerTexte(p, /^Commencer/); await pause(p, 1200);
      let joues = 0;
      for (; joues < 60 && await enJeu(p); joues += 1) await repondre(p, 55000);
      const pause1 = await texte(p, "#result");
      assert.match(pause1, /^La moitié de ta séance est passée\. (\d+) justes? sur \1 Il reste (\d+) calculs? du jour\. Tu choisis : les finir maintenant, ou continuer ton parcours\. Sinon, ils reviendront demain\./);
      assert.ok(joues >= 4 && joues <= 7, `vers 5 minutes (${joues} calculs d'environ une minute)`);
      const reste = Number(pause1.match(/Il reste (\d+) calcul/)[1]);
      const avant = Number(pause1.match(/(\d+) gardées? sur/)[1]);
      const boutons = await p.evaluate(() => [...document.querySelectorAll("#result-suite button")].filter(b => b.getClientRects().length).map(b => b.innerText.replace(/\s+/g, " ").trim()));
      assert.equal(boutons[0], `Finir mes calculs du jour ${reste} restent`);
      assert.match(boutons[1], /^Continuer mon parcours (Ensuite|D’abord) : ./);
      assert.equal(boutons[2], "← Revenir à la carte");
      const classes = await p.evaluate(() => [...document.querySelectorAll("#result-suite button")].filter(b => b.getClientRects().length).map(b => b.className));
      assert.match(classes[0], /\bprimary\b/, "« Finir mes calculs du jour » est le bouton principal");
      assert.doesNotMatch(classes[1], /\bprimary\b/, "« Continuer mon parcours » reste discret");
      await photo(p, `pause-${appareil}`);
      await cliquerTexte(p, /^Finir mes calculs du jour/); await pause(p, 1200);
      let encore = 0;
      for (; encore < 60 && await enJeu(p); encore += 1) await repondre(p, 1500);
      assert.equal(encore, reste, "les calculs qui restaient, tous");
      const bilan = await texte(p, "#result");
      assert.match(bilan, /^(Tes calculs du jour sont faits\.|Calculs du jour : faits !)/, "pas de 2e pause");
      // (Répondus en une minute, les faits par cœur sont « justes, mais
      // lents » : ils reviennent demain, sans « a tenu ».)
      const apres = Number(bilan.match(/(\d+) gardées? sur/)[1]);
      assert.ok(apres > avant, `le bilan garde les étoiles de la première partie (${avant} → ${apres})`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("la pause : « Continuer mon parcours » mène à une étoile, pas aux calculs du jour", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      await cliquerTexte(p, /^Commencer/); await pause(p, 1200);
      for (let joues = 0; joues < 60 && await enJeu(p); joues += 1) await repondre(p, 55000);
      assert.match(await texte(p, "#result"), /^La moitié de ta séance est passée\./);
      const vers = await p.evaluate(() => document.querySelector(".ck-continuer-parcours small").innerText.replace(/\s+/g, " ").replace(/^(Ensuite|D’abord) : /, "").trim());
      await cliquerTexte(p, /^Continuer mon parcours/); await pause(p, 1200);
      const ecran = (await texte(p, "body")).slice(0, 400);
      assert.doesNotMatch(ecran, /Mes calculs du jour/, "pas les calculs du jour");
      assert.match(ecran, /^(Je tente|J’apprends)\b/, `l’étoile annoncée (${vers}) : ${ecran.slice(0, 120)}`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
