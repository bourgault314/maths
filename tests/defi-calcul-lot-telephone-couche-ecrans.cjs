// Recette des écrans du téléphone COUCHÉ (planche validée par Gwenaël le
// 23/12/2026) : le calcul et son dessin à gauche, les touches et « Valider » à
// droite, tout dans la hauteur de l'écran. La vraie page, un élève connecté.
//
//   node tests/defi-calcul-lot-telephone-couche-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-telephone-couche-ecrans.cjs
//   SORTIE=captures/ … : les captures. TOUT=1 : toutes les étoiles à chaque taille.
//
// Avant ce lot, « Valider » était 240 px sous le bas de l'écran.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json"};
const COUCHES = [[568, 320], [667, 375], [740, 360], [844, 390], [932, 430]];
const CLES = CORE.carte().lignes.flatMap(ligne => ligne.cles);

function servir() {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}

async function ouvrir(nav, base, width, height, doigt = true) {
  const ctx = await nav.newContext({viewport: {width, height}, hasTouch: doigt, isMobile: doigt, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.addInitScript(() => { try { sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) { /* sans mémoire */ } window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  await p.goto(`${base}/outils/calcul_mental/defi_calcul_modules.html?test`);
  await p.waitForFunction(() => /minutes|Continuer|Encore/.test((document.getElementById("carte-continuer") || {}).textContent || ""), null, {timeout: 60000});
  return {ctx, p, erreurs};
}

const separer = cle => { const i = cle.lastIndexOf("-"); return [cle.slice(0, i), Number(cle.slice(i + 1))]; };
const texteDe = cle => CORE.genererSerie(cle, {graine: 5, genre: "entraine", total: 2, ordonne: false})[0].texte;
const poser = (p, cle, outil) => p.evaluate(async ([m, n, t, o]) => {
  const pose = window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, o);
  await new Promise(ok => setTimeout(ok, 60));
  return pose;
}, [...separer(cle), texteDe(cle), outil]);

// Ce qui ne va pas à l'écran (rien : tout tient).
const defauts = p => p.evaluate(() => {
  const rendu = [];
  const vu = s => {
    const e = document.querySelector(s);
    const r = e && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" ? e.getBoundingClientRect() : null;
    return r && r.height ? r : null;
  };
  const [pave, valider, aide, calcul, bulle] = ["#question-card > .keypad", "#validate", "#aide", "#expression", "#answer-feedback"].map(vu);
  const sur = document.querySelector("#question-card").classList.contains("correction-sur-pave");
  if (valider && (valider.bottom > innerHeight || valider.left < innerWidth / 3)) rendu.push(`Valider en bas à ${Math.round(valider.bottom)}, à gauche à ${Math.round(valider.left)}`);
  if (pave && valider && pave.bottom > valider.top + 1) rendu.push("les touches passent sur Valider");
  for (const s of ["#touches", "#touches-sens"]) { const t = vu(s); if (t && pave && t.bottom > pave.top + 1) rendu.push(`${s} sous les touches`); }
  if (pave) {
    const touche = document.querySelector("#question-card > .keypad > button").getBoundingClientRect();
    if (touche.height < 30) rendu.push(`touches de ${Math.round(touche.height)} px`);
    if (calcul && calcul.right > pave.left) rendu.push("le calcul passe sous les touches");
  }
  const a = document.querySelector("#aide");
  if (aide && (a.scrollHeight > a.clientHeight + 5 || aide.bottom > innerHeight + 1)) rendu.push(`aide coupée de ${Math.max(a.scrollHeight - a.clientHeight, Math.round(aide.bottom - innerHeight))} px`);
  if (bulle && bulle.bottom > innerHeight) rendu.push("la bulle sort de l'écran");
  if (bulle && sur && pave && bulle.left < pave.left) rendu.push("la correction n'est pas sur les touches");
  if (document.documentElement.scrollWidth > innerWidth) rendu.push("défilement de côté");
  if (document.documentElement.scrollHeight > innerHeight + 1) rendu.push("défilement vers le bas");
  return rendu;
});

let echecs = 0;
async function cas(nom, f) {
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").slice(0, 14).join("\n      ")}`); }
}
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }

(async () => {
  const webkit = process.env.NAVIGATEUR === "webkit";
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = webkit ? await playwright.webkit.launch() : await playwright.chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, args: ["--no-sandbox"]});

  // Une étoile sur dix à chaque taille (pas les mêmes) : sans aide, avec le
  // dessin, puis la correction après « Je ne sais pas ».
  await Promise.all(COUCHES.map(([l, h], rang) => cas(`${l} × ${h} : le calcul, son dessin, les touches et Valider tiennent`, async () => {
    const {ctx, p, erreurs} = await ouvrir(nav, base, l, h);
    const mauvais = [];
    for (const cle of CLES.filter((_, i) => process.env.TOUT || i % 10 === rang)) {
      for (const outil of ["aucun", "image"]) {
        assert.equal(await poser(p, cle, outil), true, cle);
        for (const d of await defauts(p)) mauvais.push(`${cle} (${outil}) : ${d}`);
      }
      await p.evaluate(async () => { document.getElementById("skip").click(); await new Promise(ok => setTimeout(ok, 150)); });
      for (const d of await defauts(p)) mauvais.push(`${cle} (correction) : ${d}`);
    }
    await photo(p, `${l}x${h}`);
    assert.deepEqual(mauvais, []);
    assert.deepEqual(erreurs, []);
    await ctx.close();
  })));

  await cas("667 × 375 : le boulier de « On te montre » est entier, à droite du calcul, et se manipule", async () => {
    const {ctx, p, erreurs} = await ouvrir(nav, base, 667, 375);
    await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.montrer("A3", 1));
    await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const c = document.querySelector(".perles-cadre").getBoundingClientRect(), x = document.querySelector("#expression").getBoundingClientRect(); return {bas: c.bottom - innerHeight, gauche: c.left - x.right, perle: document.querySelector(".perle").getBoundingClientRect().height}; });
    assert.ok(r.bas <= 0 && r.gauche >= 0 && r.perle >= 15, JSON.stringify(r));
    await photo(p, "boulier");
    // Le geste : 46 + 30, dix perles d'un coup, trois fois.
    const avant = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.perles());
    for (let fois = 0; fois < 6 && !(await p.evaluate(() => (window.__MATHSGO_DEFI_CALCUL_TEST__.perles() || {fini: true}).fini)); fois += 1) {
      // La première rangée encore toute à droite, poussée par sa première perle.
      const b = await p.evaluate(() => {
        const cadre = document.querySelector(".perles-interieur").getBoundingClientRect();
        const rangee = [...document.querySelectorAll(".perles-rangee")].find(x => x.querySelector(".perle").getBoundingClientRect().left > cadre.left + cadre.width * .3);
        const q = rangee.querySelectorAll(".perle")[9].getBoundingClientRect();
        return {x: q.left + q.width / 2, y: q.top + q.height / 2, g: cadre.left + 10};
      });
      await p.mouse.move(b.x, b.y);
      await p.mouse.down();
      for (let k = 1; k <= 6; k += 1) await p.mouse.move(b.x + (b.g - b.x) * k / 6, b.y);
      await p.mouse.up();
      await p.waitForTimeout(350);
    }
    const apres = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.perles());
    assert.ok(!apres || apres.total > avant.total, `le boulier suit le doigt : ${JSON.stringify([avant, apres])}`);
    await p.waitForTimeout(400);
    await photo(p, "boulier-fini");
    assert.deepEqual(await defauts(p).then(d => d.filter(x => !/Valider en bas/.test(x))), []);
    assert.deepEqual(erreurs, []);
    await ctx.close();
  });

  await cas("667 × 375 : le glisse-nombres, puis les touches quand le geste est fait", async () => {
    const {ctx, p, erreurs} = await ouvrir(nav, base, 667, 375);
    await poser(p, "D2-1", "glisse");
    await p.waitForTimeout(200);
    assert.deepEqual(await defauts(p), []);
    await photo(p, "glisse");
    const b = await p.evaluate(() => {
      const barre = document.querySelector("#aide .place-value-drag-bar").getBoundingClientRect();
      return {x: innerWidth * .72, y: barre.top + barre.height / 2, pas: document.querySelector("#aide .place-value-tool").getBoundingClientRect().width / 7};
    });
    await p.mouse.move(b.x, b.y);
    await p.mouse.down();
    for (let k = 1; k <= 8; k += 1) await p.mouse.move(b.x - b.pas * k / 8, b.y);
    await p.mouse.up();
    await p.waitForTimeout(900);
    assert.equal((await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.glisse())).fini, true, "le geste est fait");
    await photo(p, "glisse-fini");
    assert.equal(await p.locator("#question-card > .keypad").isVisible(), true, "les touches arrivent");
    assert.deepEqual(await defauts(p), []);
    assert.deepEqual(erreurs, []);
    await ctx.close();
  });

  // Rien ne change ailleurs : les touches restent sous le calcul.
  for (const [nom, l, h, doigt] of [["téléphone debout", 375, 667, true], ["tablette couchée", 1024, 768, true], ["tablette debout", 768, 1024, true], ["ordinateur, fenêtre basse", 1100, 480, false]]) {
    await cas(`${nom} (${l} × ${h}) : les touches restent sous le calcul`, async () => {
      const {ctx, p} = await ouvrir(nav, base, l, h, doigt);
      await poser(p, "M4-3", "aucun");
      const r = await p.evaluate(() => { const k = document.querySelector("#question-card > .keypad"); return {position: getComputedStyle(k).position, dessous: k.getBoundingClientRect().top >= document.querySelector("#expression").getBoundingClientRect().bottom}; });
      assert.deepEqual(r, {position: "relative", dessous: true});
      await ctx.close();
    });
  }

  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log(`Téléphone couché : tout tient (${webkit ? "Safari" : "Chrome"}).`);
})().catch(e => { console.error(e); process.exit(1); });
