// Défi calcul, lot « balayer les ceintures » (23/12/2026, demande de Gwenaël) :
// sur la carte, un doigt qui balaie de côté passe à la ceinture voisine ; la
// page suit le doigt, la voisine entre à côté, le rang des ceintures ne change
// qu'une fois arrivé (24/12/2026) ; le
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
      // `tenir` : le doigt reste posé (p.lever pour le lâcher).
      p.glisser = async (x, y, dx, dy, pause = 12, tenir = false) => {
        const toucher = (type, points) => cdp ? cdp.send("Input.dispatchTouchEvent", {type, touchPoints: points})
          : p.evaluate(([type, points]) => {
            if (type === "touchStart") window.cibleDuDoigt = document.elementFromPoint(points[0].x, points[0].y);
            window.cibleDuDoigt.dispatchEvent(Object.assign(new Event(type.toLowerCase(), {bubbles: true, cancelable: true}), {touches: points.map(d => ({clientX: d.x, clientY: d.y}))}));
          }, [type, points]);
        p.lever = async () => { await toucher("touchEnd", []); await p.waitForTimeout(600); };
        await toucher("touchStart", [{x, y}]);
        for (let i = 1; i <= 10; i += 1) { await toucher("touchMove", [{x: x + dx * i / 10, y: y + dy * i / 10}]); await p.waitForTimeout(pause); }
        if (!tenir) await p.lever();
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
    await p.glisser(250, milieu, -60, 0, 45); assert.equal(await p.ici(), "CE1", "trop court");
    await p.glisser(250, 600, -90, -200); assert.equal(await p.ici(), "CE1", "un défilement un peu de travers");
    await p.evaluate(() => window.scrollTo(0, 0));
    // La page suit le doigt : l'ancienne et la voisine, bord à bord ; un doigt qui revient annule.
    const places = () => p.evaluate(() => {
      const x = e => e.getBoundingClientRect().left, cote = [...document.querySelectorAll(".ck-a-cote.ck-lignes")].filter(e => e.style.visibility !== "hidden");
      return {page: x(document.getElementById("carte-lignes")), cote: cote.map(x), titre: cote.map(e => e.querySelector("h3").textContent), cadre: document.querySelector(".panel").clientWidth,
        rang: document.getElementById("carte-etages").scrollLeft, large: document.documentElement.scrollWidth, haut: window.scrollY};
    });
    const repos = await places();
    assert.equal(repos.cote.length, 0);
    await p.glisser(300, milieu, -150, 0, 30, true);
    const tenu = await places();
    assert.ok(repos.page - tenu.page > 120 && repos.page - tenu.page <= 150, `la page suit le doigt : ${tenu.page}`);
    assert.equal(tenu.cote.length, 1);
    assert.ok(Math.abs(tenu.cote[0] - tenu.page - tenu.cadre) < 1, "la voisine est collée derrière");
    assert.equal(await p.ici(), "CE1", "rien ne change avant le lâcher");
    assert.equal(tenu.large, 390, "rien ne sort sur le côté");
    if (SORTIE) await p.screenshot({path: path.join(SORTIE, "doigt-au-milieu.png")});
    await p.lever(); assert.equal(await p.ici(), "CE2", "la voisine finit sa course");
    const fini = await places();
    assert.ok(Math.abs(fini.page - repos.page) < .5 && !fini.cote.length, "la page est à sa place, seule");
    await p.glisser(100, milieu, 60, 0, 45); assert.equal(await p.ici(), "CE2", "trop court : elle revient");
    assert.ok(Math.abs((await places()).page - repos.page) < .5);
    await p.glisser(100, milieu, 200, 0, 60); assert.equal(await p.ici(), "CE1", "lentement aussi");
    // Deux gestes coup sur coup : deux ceintures.
    await p.glisser(300, milieu, -200, 0, 8, true); const lever = p.lever(); await p.waitForTimeout(60);
    await p.glisser(300, milieu, -200, 0, 8); await lever; assert.equal(await p.ici(), "CM1", "coup sur coup");
    const rang0 = (await places()).rang;
    await p.glisser(300, milieu, -200, 0, 30, true); const rang1 = (await places()).rang;
    await p.lever(); const rang2 = (await places()).rang;
    assert.ok(rang1 === rang0 && rang2 > rang0 + 10, `le rang des ceintures ne glisse qu'une fois arrivé : ${rang0} ${rang1} ${rang2}`);
    await p.glisser(100, milieu, 200, 0);
    await p.glisser(100, milieu, 200, 0); await p.glisser(100, milieu, 200, 0); assert.equal(await p.ici(), "CE1");
    if (!WEBKIT) {
      // De haut en bas : la page défile, rien ne bouge de côté.
      await p.glisser(200, 650, 10, -200, 12, true);
      const m = await places(); assert.ok(m.haut > 60 && m.page === repos.page && !m.cote.length, "le défilement reste au navigateur"); await p.lever();
      // Défilée, puis balayée : la voisine s'arrête là où on la voyait.
      const y0 = await p.evaluate(() => window.scrollY);
      await p.glisser(100, milieu, 200, 0, 12, true);
      const avant = await p.evaluate(() => document.querySelector(".ck-a-cote.ck-lignes").getBoundingClientRect().top);
      await p.lever(); assert.equal(await p.ici(), "CP");
      const apres = await p.evaluate(() => [document.getElementById("carte-lignes").getBoundingClientRect().top, window.scrollY]);
      assert.ok(Math.abs(apres[0] - avant) < 1.5 && apres[1] <= y0, `pas de saut : ${avant} ${apres}`);
      await p.evaluate(() => window.scrollTo(0, 0)); await p.glisser(300, milieu, -200, 0);
    }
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
      const lignes = document.getElementById("carte-lignes"), x = [place("6e")], pages = [];
      toucher("6e");
      const animations = document.querySelector(".panel").getAnimations({subtree: true});
      const fins = animations.map(a => a.onfinish);
      animations.forEach(a => { a.pause(); });
      for (let t = 0; t <= 250; t += 50) { animations.forEach(a => { a.currentTime = t; }); x.push(place("6e")); pages.push([lignes.getBoundingClientRect().left, document.querySelector(".ck-a-cote.ck-lignes").getBoundingClientRect().left]); }
      animations.forEach((a, i) => { a.onfinish = fins[i]; a.finish(); });
      await new Promise(ok => setTimeout(ok, 100));
      x.push(place("6e"));
      return {x, pages, cadre: document.querySelector(".panel").clientWidth, reste: document.querySelectorAll(".ck-a-cote").length, retour: toucher("CE1")};
    });
    assert.ok(Math.abs(images.x[1] - images.x[0]) < 1.5, `départ sans saut : ${images.x}`);
    images.x.slice(2).forEach((x, i) => assert.ok(x <= images.x[i + 1] + .5, `toujours dans le même sens : ${images.x}`));
    assert.ok(images.x[0] - images.x.at(-1) > 60, "un cran");
    images.pages.forEach(([neuve, ancienne]) => assert.ok(Math.abs(neuve - ancienne - images.cadre) < 1, `bord à bord : ${images.pages}`));
    assert.equal(images.reste, 0);
    await p.waitForTimeout(350);
    assert.equal(await p.ici(), "CE1");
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
    // À l'ordinateur : les flèches du clavier, et la souris bouton tenu.
    const o = await ouvrir({width: 1366, height: 657});
    const classe = async () => { await o.waitForTimeout(500); return o.ici(); };
    await o.keyboard.press("ArrowRight"); assert.equal(await classe(), "CE1");
    await o.keyboard.press("ArrowLeft"); assert.equal(await classe(), "CP");
    await o.keyboard.press("ArrowLeft"); assert.equal(await classe(), "CP", "rien avant la première");
    const etoile = await o.locator(".ck-case").nth(8).boundingBox();
    await o.mouse.move(etoile.x + 20, etoile.y + 20); await o.mouse.down();
    await o.mouse.move(etoile.x - 280, etoile.y + 25, {steps: 12});
    if (SORTIE) await o.screenshot({path: path.join(SORTIE, "souris-au-milieu.png")});
    await o.mouse.up(); assert.equal(await classe(), "CE1", "à la souris");
    assert.equal(await o.evaluate(() => document.getElementById("carte-panneau").hidden), true, "glisser depuis une étoile ne l'ouvre pas");
    await o.locator(".ck-case").first().click();
    assert.equal(await o.evaluate(() => document.getElementById("carte-panneau").hidden), false, "un clic l'ouvre");
    await o.keyboard.press("ArrowRight"); assert.equal(await classe(), "CE1", "panneau ouvert");
    assert.deepEqual(o.erreurs, []);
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
