"use strict";
// Recette d'écran (25/12/2026) : sur tablette, la carte du code monte
// au-dessus du clavier ; au téléphone et au clavier d'ordinateur, rien ne
// bouge. Vraies pages servies par PHP. Un navigateur piloté n'ouvre pas de
// clavier : sa place est simulée (visualViewport), aux hauteurs de l'iPad.
// Usage : node tests/code-en-cases-clavier-ecrans.cjs [dossier d'images]
const cp = require("node:child_process"), path = require("node:path"), assert = require("node:assert/strict");
const {chromium, webkit} = require("playwright");
const RACINE = path.join(__dirname, "..");
const ESPACE = "http://127.0.0.1:8131/", SITE = "http://127.0.0.1:8132/";
const images = process.argv[2] || "";
// Nom, largeur, hauteur, hauteur du clavier avec sa barre.
const TABLETTES = [["ipad-couche", 1080, 810, 398], ["ipad-debout", 810, 1080, 313], ["ipad-ancien-couche", 1024, 768, 398], ["ipad-mini-couche", 1133, 744, 380], ["ipad-pro-couche", 1366, 1024, 420]];

function fauxClavier() {
  const faux = new EventTarget();
  faux.offsetTop = 0; faux.clavier = 0;
  Object.defineProperty(faux, "height", {get: () => window.innerHeight - faux.clavier});
  Object.defineProperty(window, "visualViewport", {value: faux, configurable: true});
  window.poserClavier = h => {
    faux.clavier = h;
    faux.dispatchEvent(new Event("resize"));
    let dessin = document.getElementById("faux-clavier");
    if (!dessin) { dessin = document.createElement("div"); dessin.id = "faux-clavier"; document.documentElement.appendChild(dessin); }
    dessin.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${h}px;background:#cfd3da;z-index:9999;pointer-events:none`;
  };
}
async function ouvrir(nav, l, h, adresse, tactile = true) {
  const c = await nav.newContext({viewport: {width: l, height: h}, screen: {width: l, height: h}, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, locale: "fr-FR"});
  await c.addInitScript(fauxClavier);
  // WebKit sous Linux ne se dit pas « au doigt » : on le lui fait dire.
  if (tactile) await c.addInitScript(() => { const vrai = window.matchMedia.bind(window); window.matchMedia = q => (/pointer: coarse/.test(q) ? {matches: true, addEventListener() {}, addListener() {}} : vrai(q)); });
  const p = await c.newPage();
  p.erreurs = [];
  p.on("pageerror", e => p.erreurs.push(String(e)));
  await p.route("**/api/**", r => r.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({ok: false})}));
  await p.goto(adresse);
  return p;
}
const place = (p, s) => p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return {haut: r.top, bas: r.bottom}; }, s);

async function recette(nom, nav) {
  let n = 0;
  const ok = (v, m) => { assert.ok(v, `${nom} : ${m}`); n += 1; };
  for (const [t, l, h, clavier] of TABLETTES) {
    let p = await ouvrir(nav, l, h, ESPACE);
    const avant = await place(p, "#ecran-code .carte");
    await p.tap("#code");
    await p.evaluate(k => window.poserClavier(k), clavier);
    let cadre = await place(p, "#ecran-code .carte");
    ok(cadre.bas <= h - clavier && cadre.haut >= 0, `${t} : la carte entière reste au-dessus du clavier (${JSON.stringify(cadre)}, libre ${h - clavier})`);
    if (images) await p.screenshot({path: path.join(images, `${nom}-${t}.png`)});
    await p.evaluate(() => { const e = document.querySelector("#erreur"); e.textContent = "Ce code n’est pas reconnu. Regarde bien ta bandelette."; e.hidden = false; });
    await p.waitForTimeout(150);
    cadre = await place(p, "#ecran-code .carte");
    ok(cadre.haut >= 0 && (await place(p, "#cases")).bas <= h - clavier && (await place(p, "#valider")).bas <= h - clavier, `${t} : avec un message, les cases et Entrer restent visibles`);
    await p.evaluate(() => { document.querySelector("#erreur").hidden = true; document.querySelector("#code").blur(); window.poserClavier(0); });
    await p.waitForTimeout(600);
    ok(Math.abs((await place(p, "#ecran-code .carte")).haut - avant.haut) < 1, `${t} : le clavier se ferme, tout reprend sa place`);
    // « C'est toujours toi ? », dans Mon espace.
    await p.evaluate(() => { document.querySelector("#garde").hidden = false; });
    await p.tap("#garde-code");
    await p.evaluate(k => window.poserClavier(k), clavier);
    cadre = await place(p, "#garde-form");
    ok(cadre.bas <= h - clavier && cadre.haut >= 0, `${t} : « C'est toujours toi ? » aussi`);
    if (images) await p.screenshot({path: path.join(images, `${nom}-${t}-garde.png`)});
    ok(!p.erreurs.length, p.erreurs.join());
    await p.context().close();
    // La même, dans une appli ouverte par l'icône : dans un cadre, où le navigateur ne dit rien du clavier.
    p = await ouvrir(nav, l, h, SITE + "404-inconnue");
    await p.setContent(`<style>body{margin:0}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style><iframe src="${SITE}outils/calcul_mental/defi_calcul_modules.html"></iframe>`);
    const f = p.frames()[1] || await p.waitForEvent("frameattached");
    await f.waitForLoadState("load");
    await f.evaluate(() => { document.querySelector("#suivi-garde").hidden = false; window.MathsGoCodeEnCases.monter(document.querySelector("#suivi-garde-code")); });
    await f.evaluate(() => { const c = document.querySelector("#suivi-garde-code"); HTMLInputElement.prototype.focus.call(c); });
    cadre = await f.evaluate(() => { const r = document.querySelector("#suivi-garde-form").getBoundingClientRect(); return {haut: r.top, bas: r.bottom}; });
    ok(cadre.bas <= h - clavier && cadre.haut >= 0, `${t}, appli par l'icône : la question reste au-dessus du clavier (${JSON.stringify(cadre)}, libre ${h - clavier})`);
    await p.context().close();
  }
  // Téléphone, et ordinateur : rien ne bouge.
  for (const [t, l, h, clavier, tactile] of [["iphone", 393, 740, 336, true], ["iphone-couche", 852, 393, 200, true], ["ordinateur", 1366, 768, 0, false]]) {
    const p = await ouvrir(nav, l, h, ESPACE, tactile);
    const avant = await place(p, "#ecran-code .carte");
    await p.evaluate(() => HTMLInputElement.prototype.focus.call(document.querySelector("#code"), {preventScroll: true}));
    await p.evaluate(k => window.poserClavier(k), clavier);
    ok(await p.evaluate(() => !document.querySelector("#ecran-code").style.transform) && (await place(p, "#ecran-code .carte")).haut === avant.haut, `${t} : rien ne bouge`);
    await p.context().close();
  }
  console.log(`${nom} : ${n} vérifications justes`);
}
(async () => {
  const serveurs = [["8131", path.join(RACINE, "_serveur", "public")], ["8132", RACINE]].map(([port, dossier]) => cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], {stdio: "ignore"}));
  try {
    await new Promise(r => setTimeout(r, 900));
    for (const [nom, moteur] of [["chromium", chromium], ["webkit", webkit]]) {
      let nav;
      try { nav = await moteur.launch(); } catch (e) { if (nom === "webkit") { console.log("webkit : pas installé ici"); continue; } throw e; }
      try { await recette(nom, nav); } finally { await nav.close(); }
    }
  } finally { serveurs.forEach(s => s.kill()); }
})().catch(e => { console.error(e); process.exit(1); });
