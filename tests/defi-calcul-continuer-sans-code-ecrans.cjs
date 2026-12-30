// Recette des écrans du lot « Continuer sans code » de Défi calcul
// (30/12/2026 ; règle décidée par Gwenaël le 19/12/2026). La vraie page, un
// visiteur sans code, au téléphone (390 × 780).
//
//   node tests/defi-calcul-continuer-sans-code-ecrans.cjs
//   Safari : NAVIGATEUR=webkit ; captures : SORTIE=<dossier>
//
//   neuf        le CP, comme avant ;
//   gagner      une étoile de 4e gagnée en vrai à « Je tente » : la carte et
//               le bouton restent en 4e, même après avoir rechargé la page ;
//   même jour   puis une étoile de CE2 gagnée le même jour : le CE2 ;
//   rater       une étoile de 5e ratée ne change pas de ceinture ;
//   détour      l'étoile « plus facile » gagnée après un raté : il revient ;
//   ancien      des étoiles d'avant le lot (sans la note) : la plus récente ;
//   finie       la ceinture finie : la plus petite étoile qui reste (CP) ;
//   effacer     « Effacer mon historique » : le CP, plus de note ;
//   avec code   l'élève à code part toujours du CP, et rien n'est noté.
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
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const NOTE = "mathsgo-defi-calcul-derniere-etoile-v1";
const JOUR = "2026-12-30";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const etagesDe = new Map(CARTE.modules.flatMap(m => m.paliers.map((e, i) => [`${m.id}-${i + 1}`, e])));
const dEtage = n => CARTE.ordre.filter(c => etagesDe.get(c) === n);

function servir() {
  const s = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => s.listen(0, "127.0.0.1", () => ok(s)));
}
const essai = (p, cle, juste, jour) => {
  const [module, n] = cle.split("-");
  const x = P.appliquerTentative(p, {module, niveau: Number(n), reponses: Array.from({length: CORE.tailleTentative(cle)}, () => ({juste, ms: 2000}))}, {aujourdhui: jour, carte: CARTE, ouvertes: [cle]});
  assert.ok(!x.refuse, `${cle} : ${x.refuse}`);
  return x.parcours;
};
function rangement(parcours) {
  const m = new Map();
  P.sauver({getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size; }}, parcours, "");
  return Object.fromEntries(m);
}
const pause = async (p, ms) => { await p.clock.runFor(ms); await p.waitForTimeout(30); };
async function charger(p, adresse) {
  await p.goto(adresse);
  for (let i = 0; i < 25; i += 1) await pause(p, 100);
}
async function ouvrir(nav, base, {parcours = null, code = ""} = {}) {
  const ctx = await nav.newContext({viewport: {width: 390, height: 780}, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  // Une seule fois : la page rechargée garde ce qu'elle a écrit.
  await p.addInitScript(({entrees, code}) => {
    if (sessionStorage.getItem("recette-posee")) return;
    sessionStorage.setItem("recette-posee", "1");
    for (const [k, v] of Object.entries(entrees)) localStorage.setItem(k, v);
    if (code) sessionStorage.setItem("mathsgo-suivi-code", code);
  }, {entrees: parcours && !code ? rangement(parcours) : {}, code});
  await p.route("https://suivi.mathsgo.re/**", r => {
    if (!code) return r.abort();
    const c = JSON.parse(r.request().postData() || "{}");
    const o = r.request().url().endsWith("/api/eleve.php") ? {ok: true, prenom: "Kévin", classe: "5e B", applis: [], reglages: {}}
      : c.lire ? {ok: true, existe: true, parcours, revision: 1, reglages: {}} : {ok: true, revision: 2};
    return r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(o)});
  });
  const adresse = `${base}/outils/calcul_mental/defi_calcul_modules.html?test`;
  await charger(p, adresse);
  return {p, erreurs, recharger: () => charger(p, adresse), fermer: () => ctx.close()};
}
// La ceinture montrée, et celle de l'étoile annoncée (entourée sur la carte).
const etat = p => p.evaluate(() => ({
  ceinture: document.querySelector("#ecran-carte").innerText.match(/(?:Le|La) (\S+) · \d+ étoile/)?.[1],
  bouton: [...document.querySelectorAll("#ecran-carte button")].filter(b => b.getClientRects().length).map(b => b.innerText.replace(/\s+/g, " ").trim()).find(t => /^(Commencer|Continuer)/.test(t)) || ""
}));
const note = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), NOTE);
async function cliquer(p, motif) {
  const ok = await p.evaluate(src => { const b = [...document.querySelectorAll("button")].find(b => b.getClientRects().length && !b.disabled && new RegExp(src).test(b.innerText.replace(/\s+/g, " ").trim())); if (b) b.click(); return Boolean(b); }, motif.source);
  assert.ok(ok, `bouton ${motif}`);
  await pause(p, 700);
}
const enJeu = p => p.evaluate(() => Boolean(document.getElementById("play")?.getClientRects().length));
// « Je tente » joué pour de vrai, tout juste ou tout faux, puis la carte.
async function tenter(p, ceinture, cle, juste) {
  await cliquer(p, new RegExp(`^${ceinture} \\d+/\\d+$`));
  await p.click(`.ck-case[data-cle="${cle}"]`); await pause(p, 700);
  await cliquer(p, /^Je tente/);
  for (let i = 0; i < 14 && await enJeu(p); i += 1) {
    const r = await p.evaluate(() => { const c = window.__MATHSGO_DEFI_CALCUL_TEST__.calcul(); return c ? window.MATHSGO_DEFI_CALCUL_CORE.ecrireReponse(c, c.reponse) : null; });
    if (r === null) break;
    if (juste) { await p.keyboard.type(String(r).replace(/\s/g, "").replace(/−/g, "-")); await p.keyboard.press("Enter"); await pause(p, 2500); }
    else { await cliquer(p, /^Je ne sais pas/); await pause(p, 2500); }
  }
  await pause(p, 1500);
}
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${String(++numero).padStart(2, "0")}-${nom}.png`)}); }

const CAS = {
  async "neuf : le CP"(o) { const {p} = await o(); assert.equal((await etat(p)).ceinture, "CP"); assert.equal(await note(p), null); },
  async "gagner en 4e : il y reste, page rechargée comprise ; puis au CE2 le même jour"(o) {
    const {p, recharger} = await o();
    const quatrieme = await premiere(p, "4e");
    await tenter(p, "4e", quatrieme, true);
    assert.deepEqual(await note(p), {cle: quatrieme, jour: JOUR});
    await recharger();
    const e = await etat(p);
    assert.equal(e.ceinture, "4e");
    await photo(p, "apres-4e");
    await cliquer(p, /^(Commencer|Continuer)/);
    const joue = await p.evaluate(() => { const c = window.__MATHSGO_DEFI_CALCUL_TEST__.calcul(); return c && `${c.module}-${c.niveau}`; });
    assert.equal(etagesDe.get(joue), 8, `le gros bouton lance ${joue}`);
    await photo(p, "calcul-de-4e");
    await recharger();
    const ce2 = await premiere(p, "CE2");
    await tenter(p, "CE2", ce2, true);
    await recharger();
    assert.equal((await etat(p)).ceinture, "CE2");
  },
  async "rater en 5e : la ceinture ne change pas"(o) {
    const {p, recharger} = await o({parcours: essai(P.creerParcours(), dEtage(4)[0], true, "2026-12-29")});
    assert.equal((await etat(p)).ceinture, "CM1");
    await tenter(p, "5e", await premiere(p, "5e"), false);
    await recharger();
    assert.equal((await etat(p)).ceinture, "CM1");
  },
  async "détour par une étoile plus facile : il revient dans sa ceinture"(o) {
    // Une ceinture où l'étoile annoncée, ratée, renvoie plus bas.
    let trouve = null;
    for (let etage = 3; etage <= 10 && !trouve; etage += 1) for (const cle of dEtage(etage)) {
      const p0 = essai(P.creerParcours(), cle, true, "2026-12-29");
      const voulue = P.continuer(p0, CARTE, {aujourdhui: JOUR, depart: etage, sansPaquet: true});
      if (voulue.type !== "etoile" || voulue.etage !== etage) continue;
      const p1 = essai(p0, `${voulue.module}-${voulue.niveau}`, false, "2026-12-29");
      const facile = P.continuer(p1, CARTE, {aujourdhui: JOUR, depart: etage, sansPaquet: true});
      if (facile.raison === "plusFacile" && facile.etage < etage) { trouve = {etage, parcours: p1, facile}; break; }
    }
    assert.ok(trouve, "un détour existe");
    const {p, recharger} = await o({parcours: trouve.parcours});
    const avant = await etat(p);
    // (La note d'avant : l'étoile de sa ceinture, comme après l'avoir gagnée.)
    const gagnee = CARTE.ordre.find(c => { const [m, n] = c.split("-"); return trouve.parcours.modules[m]?.d[n - 1]; });
    await p.evaluate(([k, v]) => localStorage.setItem(k, v), [NOTE, JSON.stringify({cle: gagnee, jour: "2026-12-29"})]);
    const cle = `${trouve.facile.module}-${trouve.facile.niveau}`;
    await tenter(p, NOMS[trouve.facile.etage], cle, true);
    assert.deepEqual(await note(p), {cle: gagnee, jour: JOUR});
    await recharger();
    assert.equal((await etat(p)).ceinture, avant.ceinture);
  },
  async "étoiles d'avant le lot : la plus récente ; le même jour, la plus haute"(o) {
    let q = essai(P.creerParcours(), dEtage(8)[0], true, "2026-12-10");
    q = essai(q, dEtage(5)[0], true, "2026-12-20");
    q = essai(q, dEtage(6)[0], true, "2026-12-20");
    const {p} = await o({parcours: q});
    assert.equal((await etat(p)).ceinture, "6e");
  },
  async "ceinture finie : la plus petite étoile qui reste"(o) {
    const q = dEtage(8).reduce((x, cle) => essai(x, cle, true, "2026-12-29"), P.creerParcours());
    const {p} = await o({parcours: q});
    assert.equal((await etat(p)).ceinture, "CP");
  },
  async "effacer mon historique : le CP, plus de note"(o) {
    const cle = dEtage(8)[0];
    const {p} = await o({parcours: essai(P.creerParcours(), cle, true, JOUR)});
    await p.evaluate(([k, v]) => localStorage.setItem(k, v), [NOTE, JSON.stringify({cle, jour: JOUR})]);
    assert.equal((await etat(p)).ceinture, "4e");
    await cliquer(p, /^Effacer mon historique/);
    await cliquer(p, /^(Oui|Effacer|Tout effacer)(?! mon historique)/);
    assert.equal(await note(p), null);
    assert.equal((await etat(p)).ceinture, "CP");
  },
  async "élève à code : le CP, rien n'est noté"(o) {
    const {p, recharger} = await o({parcours: essai(P.creerParcours(), dEtage(8)[0], true, "2026-12-29"), code: "7K3M9P"});
    assert.equal((await etat(p)).ceinture, "CP");
    await tenter(p, "5e", await premiere(p, "5e"), true);
    assert.equal(await note(p), null);
    await recharger();
    assert.equal((await etat(p)).ceinture, "CP");
  }
};
const NOMS = ["", "CP", "CE1", "CE2", "CM1", "CM2", "6e", "5e", "4e", "3e", "2de", "1re spé"];
async function premiere(p, ceinture) {
  await cliquer(p, new RegExp(`^${ceinture} \\d+/\\d+$`));
  const cle = await p.evaluate(() => [...document.querySelectorAll("#carte-lignes .ck-case[data-cle]")].find(c => / : à gagner$/.test(c.getAttribute("aria-label") || ""))?.dataset.cle);
  assert.ok(cle, `une étoile à gagner en ${ceinture}`);
  return cle;
}

(async () => {
  const s = await servir();
  const webkit = process.env.NAVIGATEUR === "webkit";
  const nav = await (webkit ? playwright.webkit : playwright.chromium).launch(webkit ? {} : {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  const base = `http://127.0.0.1:${s.address().port}`;
  let echecs = 0;
  for (const [nom, f] of Object.entries(CAS)) {
    const ouverts = [];
    try {
      await f(async o => { const x = await ouvrir(nav, base, o); ouverts.push(x); return x; });
      ouverts.forEach(x => assert.deepEqual(x.erreurs, []));
      console.log(`  ✓ ${nom}`);
    } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").slice(0, 8).join("\n      ")}`); if (ouverts[0]) await photo(ouverts[0].p, "echec"); }
    for (const x of ouverts) await x.fermer();
  }
  await nav.close(); s.close();
  console.log(echecs ? `${echecs} échec(s).` : "Tout est juste.");
  process.exitCode = echecs ? 1 : 0;
})();
