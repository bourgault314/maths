// Recette des écrans du lot « la fraction simplifiée dès la 4e » de Défi
// calcul (19/12/2026, choix de Gwenaël « Oui, dès la 4e »). La vraie page,
// servie en local, un élève connecté par code (serveur de suivi simulé).
//
//   node tests/defi-calcul-lot-fraction-simplifiee-ecrans.cjs
//   Safari : NAVIGATEUR=webkit … ; processeur ralenti : LENT=8 … (Chrome).
//   SORTIE=captures/ … : les captures ; SEULEMENT=F15-3 : un cas.
//
// Au téléphone (390 × 844 et 360 × 740) et à l'ordinateur (1440 × 900), au
// « Je tente » :
//   F15-3, F12-1, E2-1, V1-4 : la consigne « La fraction la plus simple
//     possible. » se voit avant ; une fraction égale mais simplifiable →
//     bulle orange « C'est juste, mais simplifie : … », cases orange, rien ne
//     compte, le même calcul attend ; puis la bonne fraction compte juste ;
//   F15-3 : « 4/−21 » → orange « le signe − s'écrit devant » ;
//   E2-5 (« 𝑥 = −1√27 ou … ») et T1-1 (« 10π/12 ») : orange, rien ne compte ;
//   F10-2 (5e, avant la 4e) : une fraction égale reste juste, comme avant.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const SEULEMENT = process.env.SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ttf": "font/ttf", ".webp": "image/webp", ".json": "application/json"};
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
const appel = (p, n, ...a) => p.evaluate(([n, a]) => window.__MATHSGO_DEFI_CALCUL_TEST__[n](...a), [n, a]);
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: SORTIE ? 2 : 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  if (process.env.LENT && process.env.NAVIGATEUR !== "webkit") { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", {rate: +process.env.LENT}); }
  await p.clock.install({time: new Date("2026-12-19T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Inès", classe: "3e B", applis: [], reglages: {"defi-calcul": {etage: 11}}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
// Les touches du pavé : chiffres, virgule, signe.
const taper = async (p, t) => {
  for (const c of String(t).replace(/-/g, "−").replace(/[\s  ]/g, "")) if (/[0-9,−]/.test(c)) await p.click(`#play [data-key="${c}"]`);
  await pause(p, 80);
};
const valider = async p => { await p.click("#validate"); await pause(p, 250); };
// Une réponse case par case : la case, Valider (on passe à la case vide), la suivante…
async function repondre(p, cases) { for (const c of cases) { await taper(p, c); await valider(p); } }
const bulle = p => p.evaluate(() => { const b = document.getElementById("answer-feedback"); return {texte: b.textContent, classe: b.className, couleur: getComputedStyle(b).color, fond: getComputedStyle(b).backgroundColor}; });
// (Lot « la fraction simplifiée dès la 4e », 19/12 : la consigne de la forme
// s'écrit à la place du « Bravo » (bulle « is-consigne ») ; les autres
// annonces restent au-dessus du calcul.)
const annonce = p => p.evaluate(() => { const a = document.getElementById("annonce"); const b = document.getElementById("answer-feedback"); const r = a.getBoundingClientRect(); const rb = b.getBoundingClientRect(); const consigne = b.classList.contains("is-consigne") ? b.textContent : ""; const haut = a.hidden ? "" : a.textContent; return {vu: (!a.hidden && r.height > 0) || (Boolean(consigne) && rb.height > 0), texte: [haut, consigne].filter(Boolean).join("\n"), haut: r.bottom}; });
const lesCases = p => p.evaluate(() => [...document.querySelectorAll("#inline-answer, [id^='inline-answer-']")].map(e => ({classe: e.className, texte: e.textContent.trim(), bord: getComputedStyle(e).borderTopColor})));
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom,
    calcul: (() => { const e = document.getElementById("expression"); if (!e) return true; const r = e.getBoundingClientRect(); const b = e.parentElement.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1; })()}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  assert.equal(m.calcul, true, `${quoi} : le calcul tient dans son cadre`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
const aFraction = c => c && !Array.isArray(c.attendus) && typeof c.ecrite === "string" && /^[−-]?\d+\/\d+$/.test(c.ecrite) && String(c.texte).includes("□/□");
const morceaux = c => { const [, s, a, b] = c.ecrite.match(/^([−-]?)(\d+)\/(\d+)$/); return {s: s ? "−" : "", a: Number(a), b: Number(b)}; };
function nonSimplifiee(c) {
  const {s, a, b} = morceaux(c);
  const max = CORE.chiffresFraction(`${c.module}-${c.niveau}`);
  for (let k = 2; k <= 9; k += 1) if (String(k * b).length <= max && String(k * a).length <= max) return [`${s}${k * a}`, String(k * b)];
  return null;
}
const bonnes = c => (Array.isArray(c.attendus) ? c.attendus.map(v => CORE.formaterNombre(v)) : (aFraction(c) ? c.ecrite.split("/") : [String(CORE.ecrireReponse(c, c.reponse))]));

// Le « Je tente » d'une étoile : on répond juste jusqu'au premier calcul
// que `choisir` garde ; `essai(c)` donne ce que l'élève tape ; `attendu` :
// « orange » ou « juste ».
async function jeTente(nav, base, largeur, hauteur, cle, choisir, essai, attendu, nom) {
  const [id, n] = [cle.split("-")[0], Number(cle.split("-")[1])];
  const f = `${largeur}x${hauteur}`;
  for (let tour = 0; tour < 8; tour += 1) {
    const s = await ouvrir(nav, base, largeur, hauteur);
    assert.ok(await appel(s.p, "tenter", id, n), cle);
    await pause(s.p, 600);
    let c = await appel(s.p, "calcul");
    for (let i = 0; i < 11 && c && !choisir(c); i += 1) {
      await repondre(s.p, bonnes(c));
      await pause(s.p, 1600);
      c = await appel(s.p, "calcul");
    }
    if (!c || !choisir(c)) { await s.ctx.close(); continue; }
    const consigne = CORE.consigneDe(c);
    if (attendu === "orange") {
      assert.ok(consigne, `${cle} ${c.texte} : une consigne`);
      const a = await annonce(s.p);
      assert.ok(a.vu && a.texte.includes(consigne), `${cle} : « ${a.texte} »`);
    }
    await photo(s.p, `${f}-${nom}-1-avant`);
    const avant = (await appel(s.p, "tentative")).reponses.length;
    const tape = essai(c);
    await repondre(s.p, tape);
    await pause(s.p, 200);
    const b = await bulle(s.p);
    if (attendu === "orange") {
      const message = CORE.refusDesCases(c, tape.join("/"));
      assert.ok(/^C’est juste, mais |c’est vrai\. Mais /.test(espaces(message)), `${cle} : ${message}`);
      assert.equal(espaces(b.texte), espaces(message), `${cle} ${c.texte} ${tape.join("/")}`);
      assert.match(b.classe, /is-vrai-mais/);
      assert.equal(b.couleur, "rgb(122, 65, 0)", `${cle} : la bulle orange (${b.couleur})`);
      const k = await lesCases(s.p);
      assert.ok(k.length && k.every(x => /is-vrai-mais/.test(x.classe) && !/is-invalid|is-wrong/.test(x.classe)), `${cle} : cases ${JSON.stringify(k)}`);
      assert.equal((await appel(s.p, "tentative")).reponses.length, avant, `${cle} : rien ne compte`);
      assert.equal((await appel(s.p, "calcul")).texte, c.texte, `${cle} : le même calcul attend`);
      await photo(s.p, `${f}-${nom}-2-orange`);
      await tient(s.p, largeur, hauteur, `${cle} orange`);
      // Puis la bonne réponse : elle compte juste.
      await repondre(s.p, bonnes(c));
      await pause(s.p, 200);
      const t = (await appel(s.p, "tentative")).reponses;
      assert.equal(t.length, avant + 1, `${cle} : la bonne réponse compte`);
      assert.equal(t[t.length - 1], true);
      await photo(s.p, `${f}-${nom}-3-juste`);
    } else {
      const t = (await appel(s.p, "tentative")).reponses;
      assert.equal(t.length, avant + 1, `${cle} : compte`);
      assert.equal(t[t.length - 1], true, `${cle} : juste, comme avant (${c.texte} ← ${tape.join("/")} : « ${espaces(b.texte)} »)`);
      assert.match(b.classe, /is-correct/);
      await photo(s.p, `${f}-${nom}-2-juste`);
    }
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
    return;
  }
  throw new Error(`${cle} : aucun calcul qui convient en 8 « Je tente »`);
}

// Relecture Codex du 19/12 : le J'écris de la leçon dit la consigne dès le
// début, et sa dernière ligne refuse la fraction non simplifiée sans compter.
async function ecrisLecon(nav, base, largeur, hauteur) {
  const s = await ouvrir(nav, base, largeur, hauteur);
  assert.ok(await appel(s.p, "ecrire", "F15", 3, "lecon"));
  await pause(s.p, 800);
  const a = await annonce(s.p);
  assert.ok(a.vu && a.texte.includes("La fraction la plus simple possible."), `consigne au début de J'écris : « ${a.texte} »`);
  await photo(s.p, `${largeur}x${hauteur}-ecris-lecon-1-consigne`);
  await repondre(s.p, ["3"]);
  await pause(s.p, 1200);
  await repondre(s.p, ["2"]);
  await pause(s.p, 1200);
  await repondre(s.p, ["6", "4"]);
  const b = await bulle(s.p);
  assert.match(espaces(b.texte), /^C’est juste, mais simplifie/, `J'écris dernière ligne : « ${b.texte} »`);
  assert.match(b.classe, /is-vrai-mais/);
  await photo(s.p, `${largeur}x${hauteur}-ecris-lecon-2-orange`);
  await tient(s.p, largeur, hauteur, "J'écris orange");
  assert.deepEqual(s.erreurs, []);
  await s.ctx.close();
}
// F15-2 « Avec le dessin » : le dénominateur 18 écrit par le dessin ne se
// prolonge plus (« 170/180 » impossible) ; F15-1 : l'étape du milieu refuse
// « −1/−6 » sans compter.
async function dessinF152(nav, base, largeur, hauteur) {
  const s = await ouvrir(nav, base, largeur, hauteur);
  assert.ok(await appel(s.p, "dessinEtapes", "F15", 2, 0, 3));
  await pause(s.p, 800);
  const c = await appel(s.p, "calcul");
  assert.equal(c.texte, "1/6 + 7/9 = □/□");
  for (const r of ["18", "3", "14"]) { await repondre(s.p, [r]); await pause(s.p, 1200); }
  // Le 18 donné par le dessin ne se prolonge pas (avant : « 170/180 »,
  // l'élève restait bloqué).
  await taper(s.p, "17");
  // L'élève passe à la case du bas (le 18 donné, touche Tab) et tape encore.
  await s.p.keyboard.press("Tab");
  await pause(s.p, 100);
  await taper(s.p, "0");
  const k = await lesCases(s.p);
  assert.ok(k.some(x => x.texte === "18") && !k.some(x => /180/.test(x.texte)), `le 18 donné reste 18 : ${JSON.stringify(k.map(x => x.texte))}`);
  const vu = await s.p.evaluate(() => [...document.querySelectorAll("#aide .dc-case-frac")].map(e => e.textContent.trim()));
  assert.ok(!vu.includes("18") || vu.includes("17"), `le dessin montre ${JSON.stringify(vu)}`);
  await photo(s.p, `${largeur}x${hauteur}-dessin-F15-2`);
  // (Le 0 est allé dans le numérateur : on l'efface, puis on valide 17/18.)
  if (k[0] && k[0].texte === "170") { await s.p.click('#play [data-key="backspace"]'); await pause(s.p, 100); }
  await valider(s.p);
  const t = await bulle(s.p);
  assert.match(t.classe, /is-correct/, `17/18 passe : « ${t.texte} »`);
  assert.deepEqual(s.erreurs, []);
  await s.ctx.close();
}
async function dessinF151(nav, base, largeur, hauteur) {
  const s = await ouvrir(nav, base, largeur, hauteur);
  for (let g = 1; g <= 30; g += 1) {
    assert.ok(await appel(s.p, "dessinEtapes", "F15", 1, 0, g));
    await pause(s.p, 600);
    const c = await appel(s.p, "calcul");
    const d = CORE.dessinAEtapesDe(c);
    const m = d && d.etapes[0];
    if (!m || !String(m.texte).includes("□/□") || !(m.reponse > 0)) continue;
    let pq = null;
    for (let q = 1; q <= 30 && !pq; q += 1) { const n = Math.round(m.reponse * q); if (Math.abs(n / q - m.reponse) < 1e-9) pq = [n, q]; }
    if (!pq) continue;
    await repondre(s.p, [`−${pq[0]}`, `−${pq[1]}`]);
    const b = await bulle(s.p);
    assert.match(espaces(b.texte), /deux signes −/, `${c.texte} étape : « ${b.texte} »`);
    assert.match(b.classe, /is-vrai-mais/);
    await photo(s.p, `${largeur}x${hauteur}-dessin-F15-1-signes`);
    await repondre(s.p, [String(pq[0]), String(pq[1])]);
    await pause(s.p, 200);
    assert.doesNotMatch((await bulle(s.p)).classe, /is-vrai-mais|is-wrong/, "la fraction de l'étape passe");
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
    return;
  }
  throw new Error("F15-1 : aucun dessin avec une fraction au milieu");
}

const simplifiable = c => aFraction(c) && Boolean(nonSimplifiee(c));
const CAS = [
  ["F15-3", "F15-3-simplifie", simplifiable, nonSimplifiee, "orange"],
  ["F15-3", "F15-3-signe", c => aFraction(c) && c.ecrite.startsWith("−"), c => { const {a, b} = morceaux(c); return [String(a), `−${b}`]; }, "orange"],
  ["F12-1", "F12-1-simplifie", simplifiable, nonSimplifiee, "orange"],
  ["E2-1", "E2-1-simplifie", simplifiable, nonSimplifiee, "orange"],
  ["V1-4", "V1-4-simplifie", simplifiable, nonSimplifiee, "orange"],
  ["E2-5", "E2-5-racine", c => Array.isArray(c.attendus) && c.attendus[0] * c.attendus[0] * c.attendus[1] < 100, c => { const n = c.attendus[0] * c.attendus[0] * c.attendus[1]; return ["−1", String(n), "1", String(n)]; }, "orange"],
  ["T1-1", "T1-1-radians", c => Array.isArray(c.attendus) && c.attendus[1] <= 12 && c.attendus[0] <= 12, c => [String(2 * c.attendus[0]), String(2 * c.attendus[1])], "orange"],
  ["F10-2", "F10-2-avant-la-4e", simplifiable, nonSimplifiee, "juste"]
];

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch()
    : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot « la fraction simplifiée dès la 4e »");
  for (const [largeur, hauteur] of [[390, 844], [360, 740], [1440, 900]]) {
    for (const [cle, nom, choisir, essai, attendu] of CAS) {
      await cas(`${largeur}x${hauteur} ${nom} : ${attendu === "orange" ? "refusé sans compter, puis la bonne réponse compte" : "juste, comme avant"}`,
        () => jeTente(nav, base, largeur, hauteur, cle, choisir, essai, attendu, nom));
    }
    await cas(`${largeur}x${hauteur} J'écris de la leçon F15-3 : consigne au début, dernière ligne en orange`, () => ecrisLecon(nav, base, largeur, hauteur));
    await cas(`${largeur}x${hauteur} dessin F15-2 : le dénominateur donné ne se prolonge pas`, () => dessinF152(nav, base, largeur, hauteur));
    await cas(`${largeur}x${hauteur} dessin F15-1 : l'étape du milieu refuse les deux signes − sans compter`, () => dessinF151(nav, base, largeur, hauteur));
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} échec(s)` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
