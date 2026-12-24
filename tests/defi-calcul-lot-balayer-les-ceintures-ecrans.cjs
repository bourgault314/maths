// Défi calcul, lot « balayer les ceintures » (23/12/2026, demande de Gwenaël) :
// sur la carte, un doigt qui balaie de côté passe à la ceinture voisine ; le
// compte de chaque ligne (« 2 sur 10 ») ne se voit plus, il reste lu.
//   node tests/defi-calcul-lot-balayer-les-ceintures-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit (gestes simulés :
// seul Chrome sait jouer un vrai doigt).
"use strict";
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const playwright = require("playwright");
const RACINE = path.join(__dirname, "..");
const WEBKIT = process.env.NAVIGATEUR === "webkit";
const SORTIE = process.env.SORTIE || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png"};
const servir = () => new Promise(ok => {
  const s = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(q.url.split("?")[0]));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  }).listen(0, "127.0.0.1", () => ok(s));
});

(async () => {
  const site = await servir();
  const nav = await playwright[WEBKIT ? "webkit" : "chromium"].launch();
  try {
    const url = `http://127.0.0.1:${site.address().port}/outils/calcul_mental/defi_calcul_modules.html`;
    const ouvrir = async (vp, suite = "") => {
      const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: !WEBKIT && vp.width < 621, locale: "fr-FR"});
      const p = await ctx.newPage();
      p.erreurs = [];
      p.on("pageerror", e => p.erreurs.push(String(e)));
      await p.route(/^https:/, r => r.abort().catch(() => {}));
      await p.goto(url + suite);
      await p.waitForFunction(() => !document.getElementById("ecran-carte").classList.contains("en-attente"), null, {timeout: 60000});
      const cdp = WEBKIT ? null : await ctx.newCDPSession(p);
      // Un doigt de (x, y) à (x + dx, y + dy), en 10 pas.
      p.glisser = async (x, y, dx, dy, pause = 12) => {
        if (cdp) {
          await cdp.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [{x, y}]});
          for (let i = 1; i <= 10; i += 1) { await cdp.send("Input.dispatchTouchEvent", {type: "touchMove", touchPoints: [{x: x + dx * i / 10, y: y + dy * i / 10}]}); await p.waitForTimeout(pause); }
          await cdp.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
        } else await p.evaluate(async ([x, y, dx, dy, duree]) => {
          const cible = document.elementFromPoint(x, y);
          const jouer = (type, touches, changedTouches) => cible.dispatchEvent(Object.assign(new Event(type, {bubbles: true}), {touches, changedTouches}));
          const fin = {clientX: x + dx, clientY: y + dy};
          jouer("touchstart", [{clientX: x, clientY: y}], []);
          await new Promise(ok => setTimeout(ok, duree));
          jouer("touchend", [], [fin]);
        }, [x, y, dx, dy, pause * 10]);
        await p.waitForTimeout(250);
      };
      p.ici = () => p.evaluate(() => document.querySelector(".ck-onglet.ici .ck-onglet-classe").textContent);
      return p;
    };
    const p = await ouvrir({width: 390, height: 844});
    const milieu = 430;
    assert.equal(await p.ici(), "CP");
    // Première ceinture : rien avant elle.
    await p.glisser(120, milieu, 200, 5); assert.equal(await p.ici(), "CP", "rien avant la première");
    // Vers la gauche : la suivante ; vers la droite : retour.
    await p.glisser(300, milieu, -200, 8); assert.equal(await p.ici(), "CE1", "vers la gauche");
    await p.glisser(300, milieu, -120, 30); assert.equal(await p.ici(), "CE2", "en biais léger");
    await p.glisser(100, milieu, 200, 0); assert.equal(await p.ici(), "CE1", "vers la droite");
    assert.equal(await p.evaluate(() => document.getElementById("carte-panneau").hidden), true, "aucune étoile ouverte par un balayage");
    // Ce qui ne compte pas.
    await p.glisser(12, milieu, 220, 0); assert.equal(await p.ici(), "CE1", "parti du bord gauche");
    await p.glisser(380, milieu, -220, 0); assert.equal(await p.ici(), "CE1", "parti du bord droit");
    await p.glisser(200, milieu, -30, 0); assert.equal(await p.ici(), "CE1", "trop court");
    await p.glisser(250, 600, -90, -200); assert.equal(await p.ici(), "CE1", "un défilement un peu de travers");
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.glisser(300, milieu, -200, 0, 110); assert.equal(await p.ici(), "CE1", "trop lent");
    if (!WEBKIT) {
      const avant = await p.evaluate(() => document.getElementById("carte-etages").scrollLeft);
      const y = await p.evaluate(() => { const r = document.getElementById("carte-etages").getBoundingClientRect(); return r.top + r.height / 2; });
      await p.glisser(300, y, -150, 0); assert.equal(await p.ici(), "CE1", "le rang des ceintures glisse seul");
      assert.ok(await p.evaluate(() => document.getElementById("carte-etages").scrollLeft) > avant, "le rang des ceintures glisse encore");
    }
    // Toucher une étoile l'ouvre toujours ; panneau ouvert, on ne balaie plus.
    await p.locator(".ck-case").first().tap();
    await p.waitForFunction(() => !document.getElementById("carte-panneau").hidden);
    await p.glisser(300, 200, -200, 0); assert.equal(await p.ici(), "CE1", "panneau ouvert");
    await p.locator("#panneau-fermer").tap();
    // Synchro : le rang des ceintures glisse d'un cran, dans l'ordre, sans saut,
    // en même temps que la carte arrive.
    const images = await p.evaluate(async () => {
      const place = nom => [...document.querySelectorAll(".ck-onglet")].find(o => o.querySelector("b").textContent === nom).getBoundingClientRect().left;
      const toucher = nom => [...document.querySelectorAll(".ck-onglet")].find(o => o.querySelector("b").textContent === nom).click();
      toucher("CM2");
      await new Promise(ok => setTimeout(ok, 400));
      const x = [place("6e")], opacites = [];
      toucher("6e");
      const animations = document.getElementById("carte-etages").getAnimations({subtree: true}).concat(document.getElementById("carte-lignes").getAnimations());
      animations.forEach(a => a.pause());
      for (let t = 0; t <= 250; t += 50) { animations.forEach(a => { a.currentTime = t; }); x.push(place("6e")); opacites.push(Number(getComputedStyle(document.getElementById("carte-lignes")).opacity)); }
      animations.forEach(a => a.finish());
      x.push(place("6e"));
      return {x, opacites, large: document.documentElement.scrollWidth, retour: toucher("CE1")};
    });
    assert.ok(Math.abs(images.x[1] - images.x[0]) < 1.5, `départ sans saut : ${images.x}`);
    images.x.slice(2).forEach((x, i) => assert.ok(x <= images.x[i + 1] + .5, `toujours dans le même sens : ${images.x}`));
    assert.ok(images.x[0] - images.x.at(-1) > 60, "un cran");
    assert.ok(images.opacites[0] < .05 && images.opacites.at(-1) > .9, "la carte arrive pendant ce temps");
    await p.waitForTimeout(350);
    assert.equal(await p.ici(), "CE1");
    // La carte défilée : la nouvelle ceinture se lit depuis le haut.
    await p.evaluate(() => window.scrollTo(0, 9999));
    await p.glisser(300, 300, -200, 0);
    assert.equal(await p.ici(), "CE2"); assert.equal(await p.evaluate(() => window.scrollY), 0, "retour en haut");
    // Jusqu’à la dernière, et pas plus loin ; rien ne sort sur le côté.
    const n = await p.evaluate(() => document.querySelectorAll(".ck-onglet").length);
    for (let i = 0; i < n + 1; i += 1) await p.glisser(300, milieu, -200, 0);
    assert.equal(await p.evaluate(() => [...document.querySelectorAll(".ck-onglet")].pop().classList.contains("ici")), true, "la dernière");
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
    // L'onglet « Séries » : la carte n'y est pas, on ne balaie pas.
    const derniere = await p.ici();
    await p.locator("#dc-onglets button, #dc-onglets a").last().tap();
    await p.glisser(100, milieu, 200, 0); assert.equal(await p.ici(), derniere, "onglet Séries");
    // Le compte des lignes : caché, encore lu ; celui de la ceinture se voit.
    await p.locator("#dc-onglets button, #dc-onglets a").first().tap();
    const comptes = await p.evaluate(() => [...document.querySelectorAll(".ck-ligne h3 small")].map(e => [e.textContent, e.getBoundingClientRect().width]));
    assert.ok(comptes.length && comptes.every(([t, l]) => /\d+\s+sur\s+\d+/.test(t) && l <= 1), "comptes cachés");
    assert.match(await p.evaluate(() => document.getElementById("carte-porteur").innerText), /sur\s+\d+/);
    assert.deepEqual(p.erreurs, []);
    // Les onglets vont jusqu'à « Plein écran » (ou au bord, s'il n'y est pas).
    for (const [w, h] of [[320, 568], [390, 844], [600, 900], [820, 1180], [1366, 657]]) {
      const o = await ouvrir({width: w, height: h});
      const m = await o.evaluate(() => {
        const bord = id => document.querySelector(id).getBoundingClientRect();
        const plein = bord(".fullscreen-toggle"), barre = bord(".topbar"), onglets = bord("#dc-onglets");
        return {vide: (plein.width ? plein.left : barre.right) - onglets.right, large: document.documentElement.scrollWidth};
      });
      assert.ok(m.vide >= 0 && m.vide <= 16, `${w} px : ${m.vide} px de vide après les onglets`);
      assert.equal(m.large, w);
      assert.ok(await o.evaluate(() => [...document.querySelectorAll("#dc-onglets button")].every(b => b.scrollWidth <= b.clientWidth + 1)), `${w} px : chaque nom tient dans son onglet`);
      if (SORTIE) await o.screenshot({path: path.join(SORTIE, `onglets-${w}.png`)});
      await o.context().close();
    }
    // Tablette, et mode professeur.
    for (const suite of ["", "?prof=1"]) {
      const t = await ouvrir({width: 820, height: 1180}, suite);
      const avant = await t.ici();
      await t.glisser(600, 700, -300, 10); assert.notEqual(await t.ici(), avant, `tablette ${suite}`);
      if (SORTIE) await t.screenshot({path: path.join(SORTIE, `tablette${suite ? "-prof" : ""}.png`)});
      assert.deepEqual(t.erreurs, []);
    }
    console.log("Lot « balayer les ceintures » : tout est juste.");
  } finally { await nav.close(); site.close(); }
})().catch(e => { console.error(e); process.exit(1); });
