// Recette des écrans du lot « quatre aides guidées » de Défi calcul
// (23/12/2026) : « Mettre en facteur » (C5-1), 75 % (P2-1), les produits de
// relatifs (R5-1, R5-3, R6-1), le produit de deux décimaux (D14-2).
//
//   node tests/defi-calcul-lot-aides-guidees-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-aides-guidees-ecrans.cjs
//   SORTIE=captures/ … : les captures. TAILLES=360,390 : seulement ces largeurs.
//
// À chaque taille : les étapes jouées jusqu'à « Bravo », ce qui est tapé
// s'écrit dans le dessin, le clavier et le calcul ne bougent pas d'une étape
// à l'autre, « Valider » reste à l'écran, rien ne défile de côté. Et :
// deux fautes, puis « Je ne sais pas », une réponse fausse à la fin.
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
const toucher = async (p, t) => {
  for (const c of String(t)) await p.click(`#play [data-key="${c === "-" ? "−" : c}"], #touches [data-key="${c === "-" ? "−" : c}"]`);
  await pause(p, 60);
};
const valider = async p => { await p.click("#validate"); await pauseCourte(p); };
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); numero += 1; await p.screenshot({path: path.join(SORTIE, `${String(numero).padStart(2, "0")}-${nom}.png`)}); }
async function tient(p, quoi) {
  const large = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.equal(large, true, `${quoi} : pas de défilement de côté`);
}
const poser = (p, cle, texte) => p.evaluate(([m, n, t]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, "image"), [...cle.split("-").map((x, i) => i ? +x : x), texte]);
const bulle = p => p.evaluate(() => document.querySelector("#answer-feedback").textContent);

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
// « Valider » entier à l'écran (le dessin ne le pousse pas dehors).
const validerVisible = p => p.evaluate(() => { const r = document.getElementById("validate").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; });
const aideTexte = p => p.evaluate(() => (document.querySelector("#aide svg") || {}).textContent || "");

const texteDe = (p, q) => p.evaluate(s => (document.querySelector(s) || {}).innerText || (document.querySelector(s) || {}).textContent || "", q).then(espaces);
const haut = (p, q) => p.evaluate(s => Math.round(document.querySelector(s).getBoundingClientRect().top), q);
const CAS = [
  // [étoile, calcul, facteurs négatifs à toucher, réponses, ce que le dessin écrit pendant la frappe, le calcul à la fin]
  ["C5-1", "8 × 3 + 2 × 3 = □", 0, ["10", "30"], ["10 × 3", "10 × 3 = 30"], /8 × 3 \+ 2 × 3 = 10 × 3 = 30/],
  ["C5-1", "27 × 8 + 3 × 8 = □", 0, ["30", "240"], ["30 × 8", "30 × 8 = 240"], /27 × 8 \+ 3 × 8 = 30 × 8 = 240/],
  ["C5-1", "9 × 52 − 9 × 2 = □", 0, ["50", "450"], ["9 × 50", "9 × 50 = 450"], /9 × 52 − 9 × 2 = 9 × 50 = 450/],
  ["P2-1", "75 % de 8 = □", 0, ["2", "6"], ["2", "6"], /25 % de 8 = 8 ÷ 4 = 2 75 % de 8 = 3 × 2 = 6/],
  ["R5-3", "7 × (−2) × 4 = □", 1, ["1", "56"], ["", "= −(7 × 2 × 4) = −56"], /= − ?56/],
  ["R5-3", "7 × (−2) × (−3) = □", 2, ["2", "42"], ["", "= 7 × 2 × 3 = 42"], /= 42/],
  ["R5-3", "(−3) × (−2) × (−1) × (−6) × (−2) = □", 5, ["5", "72"], ["", "= −(3 × 2 × 1 × 6 × 2) = −72"], /= − ?72/],
  ["R5-1", "(−1,5) × 9 = □", 1, ["1", "13,5"], ["", "= −(1,5 × 9) = −13,5"], /= − ?13,5/],
  ["R6-1", "−7 × (−3) = □", 2, ["2", "21"], ["", "= 7 × 3 = 21"], /= 21/],
  ["R6-1", "18 ÷ (−9) = □", 1, ["1", "2"], ["", "= −(18 ÷ 9) = −2"], /= − ?2/],
  ["R5-2", "−4,5 ÷ (−5) = □", 2, ["2", "0,9"], ["", "= 4,5 ÷ 5 = 0,9"], /= 0,9/],
  ["R5-2", "□ × (−5) = 15", 1, ["1", "3"], ["", "−3×−5=15"], /− ?3 × \(−5\) = 15/],
  ["R5-2", "6 × □ = −18", 1, ["1", "3"], ["", "6×−3=−18"], /6 × \(− ?3 ?\) = −18/],
  ["D14-2", "0,3 × 0,2 = □", 0, ["6", "0,06"], ["6", "0,06"], /0,3 × 0,2 = 0,06/]
];
async function toucherNegatifs(p) {
  let faits = 0;
  for (;;) {
    const id = await p.evaluate(() => { const e = [...document.querySelectorAll("#aide [data-geste]")].find(x => !x.querySelector("rect[stroke='#c62828']")); return e && e.getAttribute("data-geste"); });
    if (!id) return faits;
    await p.click(`#aide [data-geste="${id}"]`);
    faits += 1;
    await pause(p, 150);
  }
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [360, 740, "petit-tel"], [390, 664, "tel"], [820, 1180, "tablette"], [1366, 657, "portable"], [1440, 900, "ordi"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    const jouer = (nom, cle, texte, f) => cas(nom, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      try {
        assert.equal(await poser(p, cle, texte), true, `${texte} posé`);
        await pause(p, 300);
        await f(p);
        assert.deepEqual(erreurs, []);
      } finally { await ctx.close(); }
    });
    const regarder = async (p, quoi) => {
      await tient(p, quoi);
      if (largeur >= 360) assert.equal(await validerVisible(p), true, `${quoi} : « Valider » à l'écran`);
      const deborde = await p.evaluate(() => { const b = document.querySelector("#expression").getBoundingClientRect(); return [...document.querySelectorAll("#expression *")].filter(e => e.getClientRects().length).some(e => { const r = e.getBoundingClientRect(); return r.left < b.left - 1 || r.right > b.right + 1 || r.bottom > b.bottom + 2; }); });
      assert.equal(deborde, false, `${quoi} : le calcul tient dans son cadre`);
    };
    for (const [cle, texte, negatifs, reponses, dessins, fin] of CAS) {
      await jouer(`${cle} : ${texte}`, cle, texte, async p => {
        await photo(p, `${cle}-${appareil}-debut`);
        const mot = /÷|□ ×|× □/.test(texte) ? "nombres" : "facteurs";
        if (negatifs) {
          assert.equal(await texteDe(p, "#aide > p.consigne"), `Touche les ${mot} négatifs.`);
          const faux = await p.$("#aide [data-geste-faux]");
          if (faux) { await faux.click(); await pause(p, 100); assert.equal(await p.$$eval("#aide rect[stroke='#c62828']", x => x.length), 0, "un facteur positif ne se colorie pas"); }
          assert.equal(await toucherNegatifs(p), negatifs, "le nombre de touchers");
          assert.ok(!/[①②③④⑤]/.test(await aideTexte(p)), "pas de numéro avant le compte");
          await pause(p, 1000);
          assert.equal(await texteDe(p, "#aide > p.consigne"), `Combien de ${mot} négatifs ?`);
          assert.ok(!/[①②③④⑤]/.test(await aideTexte(p)), "pas de numéro pendant le compte");
        }
        const clavier = await haut(p, '#play [data-key="1"]');
        const calcul = await haut(p, "#expression");
        for (const [k, r] of reponses.entries()) {
          await regarder(p, `étape ${k + 1}`);
          if (largeur >= 360) assert.ok(Math.abs(await haut(p, '#play [data-key="1"]') - clavier) <= 1, "le clavier ne bouge pas");
          if (largeur >= 360 && cle !== "D14-2") assert.ok(Math.abs(await haut(p, "#expression") - calcul) <= 1, "le calcul ne bouge pas");
          await toucher(p, r);
          const dit = espaces(await aideTexte(p));
          if (dessins[k]) assert.ok(dit.includes(dessins[k]), `« ${dessins[k]} » dans le dessin : ${dit}`);
          if (cle === "P2-1" && k === 0) assert.equal(await p.$$eval("#aide .dc-miroir", x => x.filter(e => e.textContent === "2").length), 4, "2 dans les quatre parts");
          await regarder(p, `${r} tapé`);
          await photo(p, `${cle}-${appareil}-tape-${k + 1}`);
          await valider(p);
          await pause(p, 200);
        }
        assert.match(await bulle(p), /Bravo/);
        assert.match(await texteDe(p, "#expression"), fin);
        await photo(p, `${cle}-${appareil}-fin`);
      });
    }
    if (![390, 1366].includes(largeur)) continue;
    await jouer("C5-1 : deux fautes, l'étape est donnée ; une faute à la fin, la correction", "C5-1", "8 × 3 + 2 × 3 = □", async p => {
      for (const r of ["7", "8"]) { await toucher(p, r); await valider(p); }
      await pause(p, 200);
      assert.equal(await p.$$eval("#expression .is-corrected", x => x.map(e => e.textContent).join()), "10");
      await toucher(p, "31"); await valider(p); await pause(p, 200);
      assert.match(await texteDe(p, "#expression"), /= 10 × 3 = 30/);
      assert.ok(espaces(await aideTexte(p)).includes("10 × 3 = 30"));
      await photo(p, `C5-1-${appareil}-correction`);
    });
    await jouer("P2-1 : « Je ne sais pas » donne l'étape, puis la correction", "P2-1", "75 % de 8 = □", async p => {
      await p.click("#skip"); await pause(p, 300);
      assert.match(await texteDe(p, "#expression"), /25 % de 8 = 8 ÷ 4 = 2 75 % de 8 = 3 × 2 =/);
      await p.click("#skip"); await pause(p, 300);
      assert.match(await texteDe(p, "#expression"), /3 × 2 = 6/);
    });
    await jouer("R5-3 : « Je ne sais pas » à chaque étape ; la réponse avec un seul « − »", "R5-3", "7 × (−2) × 4 = □", async p => {
      await p.click("#skip"); await pause(p, 300);
      assert.equal(await texteDe(p, "#aide > p.consigne"), `Combien de facteurs négatifs ?`);
      await p.click("#skip"); await pause(p, 300);
      assert.equal(await texteDe(p, "#aide > p.consigne"), "1, c’est impair : le produit est négatif.");
      await toucher(p, "12"); await valider(p); await pause(p, 200);
      assert.match(await texteDe(p, "#expression"), /= − ?56$/);
      assert.match(await bulle(p), /−56|facteur/);
      await photo(p, `R5-3-${appareil}-correction`);
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
