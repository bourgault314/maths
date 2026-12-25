"use strict";
// Recette d'écran (26/12/2026) : l'effet quand on appuie sur une porte de Mon
// espace. Vraie page servie par PHP, serveur simulé. La tache de SPLAT! s'écrase,
// rebondit et lance des gouttes ; les autres icônes s'enfoncent. Rien ne reste
// après, la page ne s'élargit pas, l'ouverture n'attend pas l'effet, et rien ne
// bouge quand l'appareil demande de réduire les animations.
// Usage : node tests/suivi-effet-portes-ecrans.cjs [dossier d'images]
const cp = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const {chromium} = require("playwright");
const PUBLIC = path.join(__dirname, "..", "_serveur", "public");
const PORT = 8131, URL_ = `http://127.0.0.1:${PORT}/`;
const images = process.argv[2] || "";
const CLES = ["defi-tables", "coffres", "flash-anzan", "defi-calcul", "defi-conversions", "soley", "mon-boulier", "splat"];

async function ouvrir(nav, {l, h, calme = false}) {
  const c = await nav.newContext({viewport: {width: l, height: h}, deviceScaleFactor: 2, hasTouch: l < 1000, isMobile: l < 1000, locale: "fr-FR", reducedMotion: calme ? "reduce" : "no-preference"});
  const p = await c.newPage();
  p.erreurs = [];
  p.on("pageerror", e => p.erreurs.push(String(e)));
  p.on("console", m => { if (/Content Security|Refused/.test(m.text())) p.erreurs.push(m.text()); });
  await p.route(/^https:/, r => r.fulfill({status: 200, contentType: "text/html", body: "<p>appli"}));
  await p.route("**/api/**", async (r, q) => {
    const rendre = corps => r.fulfill({status: 200, contentType: "application/json", body: JSON.stringify(corps)}).catch(() => {});
    if (q.url().includes("eleve.php")) return rendre({ok: true, prenom: "Lina", classe: "5e B", billet: "b".repeat(32), reglages: {},
      applis: CLES.map(cle => ({cle, nom: cle, description: "", url: `https://mathsgo.re/outils/${cle}.html`, ancre: null, disponible: true, ...(cle === "soley" ? {ferme: "Fermé."} : {})}))});
    if (q.url().includes("direct.php")) return rendre({ok: true, direct: false, evaluation: null, rythme: 60000});
    return rendre({ok: true, existe: false, parcours: null});
  });
  await p.goto(URL_);
  await p.fill("#code", "ABC234");
  await p.waitForTimeout(300);
  if (await p.locator("#ecran-espace").isHidden()) await p.click("#valider");
  await p.waitForSelector('#applis a[data-cle="splat"]');
  await p.waitForTimeout(700);
  // L'appli ne s'ouvre pas pendant qu'on regarde l'effet.
  await p.evaluate(() => { window.retenir = e => { if (e.target.closest(".porte")) { e.preventDefault(); } }; document.addEventListener("click", window.retenir, true); });
  return p;
}
const milieu = async (p, cle) => { await p.locator(`.porte[data-cle="${cle}"]`).scrollIntoViewIfNeeded(); const r = await p.locator(`.porte[data-cle="${cle}"] .rond-porte`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const etat = p => p.evaluate(() => ({
  joue: document.querySelectorAll(".splat-joue").length, gouttes: document.querySelectorAll(".splat-goutte").length,
  mouvements: [...document.querySelectorAll(".rond-porte")].flatMap(r => r.getAnimations({subtree: true})).length,
  large: document.documentElement.scrollWidth - innerWidth}));
const pointeur = (p, cle, type) => p.locator(`.porte[data-cle="${cle}"]`).evaluate((porte, type) => {
  const r = porte.querySelector(".rond-porte").getBoundingClientRect();
  porte.dispatchEvent(new PointerEvent(type, {bubbles: true, button: 0, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, pointerType: "touch"}));
}, type);

(async () => {
  const php = cp.spawn("php", ["-S", `127.0.0.1:${PORT}`, "-t", PUBLIC], {stdio: "ignore"});
  let nav;
  try {
    for (let i = 0; i < 50; i += 1) { try { await fetch(URL_); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    nav = await chromium.launch();
    await Promise.all([[390, 844], [820, 1180], [1280, 800]].map(async ([l, h]) => {
      const p = await ouvrir(nav, {l, h});
      const base = (await etat(p)).large;
      // SPLAT!, un doigt posé puis levé.
      await pointeur(p, "splat", "pointerdown");
      let e = await etat(p);
      assert.equal(e.joue, 1, `${l} : la tache joue dès le toucher`);
      await p.waitForTimeout(60);
      await pointeur(p, "splat", "pointerup");
      e = await etat(p);
      assert.equal(e.gouttes, 9, `${l} : neuf gouttes`);
      assert.ok(e.large <= base, `${l} : la page ne s'élargit pas`);
      if (images) await p.screenshot({path: path.join(images, `effet-${l}.png`)});
      await p.waitForTimeout(1100);
      assert.deepEqual(await etat(p), {joue: 0, gouttes: 0, mouvements: 0, large: base}, `${l} : tout est rangé`);
      // Un défilement qui commence sur la tache : pas de gouttes.
      await pointeur(p, "splat", "pointerdown");
      await pointeur(p, "splat", "pointercancel");
      await p.waitForTimeout(150);
      assert.equal((await etat(p)).gouttes, 0, `${l} : défiler ne lance pas de gouttes`);
      // Des appuis en rafale.
      for (let i = 0; i < 6; i += 1) { await pointeur(p, "splat", "pointerdown"); await pointeur(p, "splat", "pointerup"); await pointeur(p, "coffres", "pointerdown"); await pointeur(p, "coffres", "pointerup"); }
      assert.ok((await etat(p)).mouvements > 0, `${l} : les autres icônes s'enfoncent`);
      await p.waitForTimeout(1300);
      assert.deepEqual(await etat(p), {joue: 0, gouttes: 0, mouvements: 0, large: base}, `${l} : tout est rangé après la rafale`);
      // Solèy fermé ne bouge pas.
      await pointeur(p, "soley", "pointerdown");
      assert.equal((await etat(p)).mouvements, 0, `${l} : une porte fermée ne bouge pas`);
      // Un vrai appui : l'appli s'ouvre pendant l'effet, sans l'attendre.
      await p.evaluate(() => document.removeEventListener("click", window.retenir, true));
      const [x, y] = await milieu(p, "splat");
      if (l < 1000) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y);
      const t = Date.now();
      await Promise.race([p.waitForSelector(".fenetre-appli", {state: "attached", timeout: 5000}), p.waitForURL(/mathsgo\.re/, {timeout: 5000})]);
      console.log(`${l} px : appli ouverte ${Date.now() - t} ms après l'appui`);
      assert.deepEqual(p.erreurs, []);
      await p.context().close();
    }));
    const p = await ouvrir(nav, {l: 820, h: 1180, calme: true});
    await pointeur(p, "splat", "pointerdown"); await pointeur(p, "coffres", "pointerdown");
    const e = await etat(p);
    assert.deepEqual([e.joue, e.gouttes, e.mouvements], [0, 0, 0], "animations réduites : rien ne bouge");
    await pointeur(p, "splat", "pointerup"); await pointeur(p, "coffres", "pointerup");
    assert.deepEqual(p.erreurs, []);
    console.log("Effet des portes : tout est bon.");
  } finally { if (nav) await nav.close(); php.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
