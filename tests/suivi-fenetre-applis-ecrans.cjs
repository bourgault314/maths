"use strict";
// Recette d'écran (24/12/2026) : Mon espace ouvert par son icône, les applis
// dans la même fenêtre (_serveur/public/fenetre-applis.js). Les deux vraies
// adresses (suivi.mathsgo.re : PHP ; mathsgo.re : le dépôt), api/* simulée.
// Usage : [SEUL=mots] node tests/suivi-fenetre-applis-ecrans.cjs [dossier d'images]
const cp = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const {chromium} = require("playwright");
const RACINE = path.join(__dirname, ".."), PORT = 8124, ESPACE = "https://suivi.mathsgo.re/", SITE = "https://mathsgo.re";
const images = process.argv[2] || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json"};
const APPLIS = [["defi-tables", "calcul_mental/defi_tables.html"], ["coffres", "calcul_mental/coffres_magiques_solo.html"], ["flash-anzan", "calcul_mental/flash_anzan.html"],
  ["defi-calcul", "calcul_mental/defi_calcul_modules.html"], ["defi-conversions", "conversions/defi_conversions.html"], ["splat", "splat_univers.html"], ["soley", "club_maths/soley.html"]]
  .map(([cle, page]) => ({cle, nom: cle, description: "", url: `${SITE}/outils/${page}`, ancre: null, disponible: true}));
const COURS = [{id: "3e-LIT", niveau: "3e", chapitre: "Calcul littéral", titre: "Réduire, développer", domaine: "nombres", fiches: [{id: "3e-LIT-11", n: 11, h1: "Développer", type: "méthode", url: `${SITE}/cours/3e/3e-LIT-11.html#ch=3e-LIT`}]}];
const ELEVES = {ABC234: "Lina", DEF567: "Tom"};
const BILLETS = {ABC234: "a".repeat(32), DEF567: "b".repeat(32)};

async function ouvrirPage(nav, {icone = true, panne = false, ecran = null} = {}) {
  const c = await nav.newContext({viewport: ecran ? {width: ecran.width, height: ecran.height - 62} : {width: 393, height: 793}, ...(ecran ? {screen: ecran} : {}), hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block"});
  if (icone) await c.addInitScript(() => Object.defineProperty(navigator, "standalone", {get: () => true}));
  const appels = [], reseau = {mode: ""}; // "coupé" : tout échoue ; "lent" : Mon espace ne répond pas ; "sortie" : ?sortie=1 ne répond pas
  let billet = "";
  await c.route("**/*", async route => {
    const q = route.request(), u = new URL(q.url());
    if (reseau.mode === "coupé") return route.abort();
    if (reseau.mode === "lent" && u.hostname === "suivi.mathsgo.re" && q.isNavigationRequest()) return;
    if (u.searchParams.get("sortie") === "1") { appels.push(["sortie", {}]); if (reseau.mode === "sortie") return; }
    if (u.hostname === "suivi.mathsgo.re" && u.pathname.startsWith("/api/")) {
      let corps = {};
      try { corps = JSON.parse(q.postData() || "{}"); } catch (_) {}
      appels.push([u.pathname, corps]);
      const rendre = o => route.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": SITE}, body: JSON.stringify(o)});
      if (u.pathname.includes("eleve.php")) {
        const code = corps.code || Object.keys(BILLETS).find(k => BILLETS[k] === corps.billet);
        if (corps.appli && reseau.retenir) { await reseau.retenir; return route.fulfill({status: 503, contentType: "application/json", body: "{}"}); }
        if (corps.code) billet = reseau.mode === "sans-billet" ? "" : BILLETS[corps.code];
        return rendre({ok: true, type: corps.code ? "espace" : "entree", code, prenom: ELEVES[code] || "?", classe: "5e B", reglages: {}, billet, applis: APPLIS.concat({cle: "cours", nom: "Mes cours", description: "", url: `${SITE}/cours/`, ancre: null, disponible: true}), cours: COURS});
      }
      if (u.pathname.includes("direct.php")) return rendre({ok: true, direct: Boolean(reseau.direct), evaluation: null, rythme: reseau.rythme || 60000});
      return rendre({ok: true, existe: false, version: 0, parcours: null, reglages: {}, prenom: ELEVES[corps.code] || "", classe: "5e B"});
    }
    if (u.hostname === "suivi.mathsgo.re") {
      const r = await fetch(`http://127.0.0.1:${PORT}${u.pathname}${u.search}`);
      const h = Object.fromEntries(r.headers);
      delete h["content-encoding"]; delete h["content-length"]; delete h["transfer-encoding"];
      return route.fulfill({status: r.status, headers: h, body: Buffer.from(await r.arrayBuffer())});
    }
    if (u.hostname !== "mathsgo.re" || panne) return route.abort();
    const f = path.join(RACINE, u.pathname === "/" ? "index.html" : decodeURIComponent(u.pathname));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({status: 404, body: ""});
    return route.fulfill({status: 200, headers: {"access-control-allow-origin": "*"}, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f)});
  });
  const p = await c.newPage();
  p.erreurs = [];
  p.appels = appels;
  p.reseau = reseau;
  p.on("pageerror", e => p.erreurs.push(String(e)));
  await p.goto(ESPACE);
  await p.evaluate(() => localStorage.setItem("mathsgo-suivi-installer", JSON.stringify({reponse: "non", jour: "2026-12-01"})));
  return p;
}
async function entrer(p, code = "ABC234") {
  await p.fill("#code", code);
  await p.click("#valider");
  await p.waitForSelector(".porte[data-cle='soley']");
}
const appliDe = async p => (await (await p.waitForSelector(".fenetre-appli.prete iframe", {timeout: 25000})).contentFrame());
const codeDe = cadre => cadre.evaluate(() => sessionStorage.getItem("mathsgo-suivi-code"));

(async () => {
  if (images) fs.mkdirSync(images, {recursive: true});
  const php = cp.spawn("php", ["-S", `127.0.0.1:${PORT}`, "-t", path.join(RACINE, "_serveur", "public")], {stdio: "ignore", env: {...process.env, PHP_CLI_SERVER_WORKERS: "6"}});
  let n = 0, faute = null, nav = null;
  const ok = (v, m) => { assert.ok(v, m); n += 1; };
  try {
    await new Promise(r => setTimeout(r, 700));
    nav = await chromium.launch();
    const cas = [];
    const HAUTS = {"defi-calcul": "rgb(255, 244, 208)", "defi-tables": "rgb(211, 228, 255)", "flash-anzan": "rgb(255, 224, 222)", coffres: "rgb(228, 218, 255)", "defi-conversions": "rgb(255, 255, 255)"};
    // Chaque appli : s'ouvre au nom de l'élève, la flèche la referme, l'accueil est relu.
    for (const appli of APPLIS) cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(`.porte[data-cle='${appli.cle}']`);
      const cadre = await appliDe(p);
      ok(p.url() === ESPACE && cadre.url().startsWith(appli.url), `${appli.cle} : dans la même fenêtre`);
      const fleche = cadre.locator('a[href*="suivi.mathsgo.re/?retour=1"]:visible').first();
      await fleche.waitFor({timeout: 25000});
      await cadre.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code") === "ABC234", null, {timeout: 20000});
      ok(await cadre.evaluate(h => innerWidth === 393 && innerHeight === h, appli.cle === "defi-calcul" ? 771 : 793), `${appli.cle} : tout l’écran`);
      if (images) { await p.waitForTimeout(600); await p.screenshot({path: path.join(images, `fenetre-${appli.cle}.png`)}); }
      // L'heure du téléphone prend la couleur de la boîte : la même que le haut de l'appli ; Solèy, le violet de son ciel.
      const fond = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const [boite, haut] = [await p.evaluate(() => getComputedStyle(document.querySelector(".fenetre-appli")).backgroundColor), await cadre.evaluate(() => {
        // (L'écran d'accueil teinté pose --haut-menu ; les autres applis, le fond de leur page.)
        const teinte = getComputedStyle(document.documentElement).getPropertyValue("--haut-menu").trim();
        return teinte ? `rgb(${[1, 3, 5].map(i => parseInt(teinte.slice(i, i + 2), 16)).join(", ")})` : getComputedStyle(document.body).backgroundColor;
      })];
      ok((HAUTS[appli.cle] || boite) === boite, `${appli.cle} : la couleur de son icône (${boite})`);
      ok(appli.cle === "soley" ? boite === "rgb(36, 27, 77)" : boite === haut, `${appli.cle} : d'un seul tenant avec l'heure (${boite}, ${haut})`);
      const couleurDite = () => p.evaluate(() => (document.querySelector('meta[name="theme-color"]') || {}).content || "");
      ok(await couleurDite() === (appli.cle === "soley" ? "rgb(36, 27, 77)" : ""), `${appli.cle} : la couleur dite au téléphone`);
      ok(await fond() === boite, `${appli.cle} : le fond de la page dessous, pareil`);
      if (appli.cle === "coffres") {
        const bas = await cadre.evaluate(() => { const b = [...document.querySelectorAll("#chemin .chemin-actions button")].filter(e => e.offsetParent).pop().getBoundingClientRect(); return {reste: innerHeight - b.bottom, defile: document.documentElement.scrollHeight - innerHeight}; });
        ok(bas.reste >= 0 && bas.reste < 60 && bas.defile <= 0, `coffres : l'accueil remplit l'écran (${JSON.stringify(bas)})`);
      }
      const avant = p.appels.length;
      await fleche.click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      ok(await p.isVisible("#ecran-espace") && !(await p.isVisible("#garde")), `${appli.cle} : l'accueil revient, sans code redemandé`);
      ok(await fond() === "rgb(211, 234, 255)", `${appli.cle} : l'accueil reprend sa couleur derrière l'heure`);
      ok(await couleurDite() === "", `${appli.cle} : refermée, plus de couleur dite`);
      await p.waitForTimeout(800);
      ok(p.appels.slice(avant).some(([a]) => a.includes("eleve.php")), `${appli.cle} : l'accueil est relu`);
      ok(!p.erreurs.length, `${appli.cle} : ${p.erreurs.join()}`);
      await p.context().close();
    });
    // Le trait du bas de l'iPhone (Gwenaël, 25/12/2026) : l'appli s'arrête 22 px plus haut, le bouton n'est plus coupé.
    // Sur un écran moins allongé (iPhone à bouton rond), rien ne change.
    for (const [nom, ecran, reste] of [["iPhone récent", {width: 402, height: 874}, 22], ["iPhone à bouton rond", {width: 375, height: 667}, 0]]) cas.push(async () => {
      const p = await ouvrirPage(nav, {ecran});
      await entrer(p);
      await p.click(".porte[data-cle='defi-calcul']");
      const cadre = await appliDe(p);
      ok(await cadre.evaluate(() => innerHeight) === ecran.height - 62 - reste, `${nom} : ${reste} px laissés au trait du bas`);
      await cadre.click(".ck-case:visible");
      await cadre.click("button:visible >> text=J’apprends");
      const bouton = cadre.locator("#jap .jap-bas .primary");
      await bouton.waitFor({timeout: 20000});
      const place = await bouton.evaluate(b => { const o = Number((getComputedStyle(b).boxShadow.match(/0px (\d+)px/) || [])[1]) || 0; return document.querySelector("#jap").getBoundingClientRect().bottom - b.getBoundingClientRect().bottom - o; });
      ok(place >= 0, `${nom} : l'ombre du bouton n'est pas coupée (${place})`);
      if (images) await p.screenshot({path: path.join(images, `trait-du-bas-${ecran.width}.png`)});
      await p.context().close();
    });
    // La couleur du haut : sur l'accueil de l'appli seulement ; un écran de travail est blanc, l'heure aussi ; de retour, elle revient.
    for (const [cle, partir, revenir] of [
      ["defi-calcul", ["button:visible >> text=Commencer"], "#game-menu"],
      ["defi-tables", ["button:visible >> text=Non, je commence", "button:visible >> text=conseillée", "button:visible >> text=Ma séance du jour"], ""],
      ["flash-anzan", ["#partir"], "#retour"],
      ["coffres", ["button:visible >> text=Gagner le coffre"], ".retour-cadre:visible"]
    ]) cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(`.porte[data-cle='${cle}']`);
      const cadre = await appliDe(p);
      const heure = () => p.evaluate(() => getComputedStyle(document.querySelector(".fenetre-appli")).backgroundColor);
      const devient = (couleur, quoi) => p.waitForFunction(c => { const b = document.querySelector(".fenetre-appli"); return getComputedStyle(b).backgroundColor === c && getComputedStyle(document.body).backgroundColor === c; }, couleur, {timeout: 20000})
        .then(() => ok(true, quoi), async () => ok(false, `${cle} : ${quoi} (${await heure()})`));
      await devient(HAUTS[cle], "l'accueil de l'appli a sa couleur");
      ok(await p.evaluate(() => /linear-gradient/.test(getComputedStyle(document.querySelector(".fenetre-appli")).backgroundImage)), `${cle} : le bas de l'écran reste blanc`);
      // Lisible : les petits textes du haut, sur la couleur.
      const petits = await cadre.evaluate(() => {
        const L = a => { const f = a.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
        const t = getComputedStyle(document.documentElement).getPropertyValue("--haut-menu").trim(), h = L([1, 3, 5].map(i => parseInt(t.slice(i, i + 2), 16)));
        return [...document.querySelectorAll(".suivi-repere, .suivi-repere .sortie, .eyebrow")].filter(e => e.offsetParent && e.getBoundingClientRect().top < 100).map(e => (h + .05) / (L(getComputedStyle(e).color.match(/[0-9]+/g).slice(0, 3).map(Number)) + .05));
      });
      ok(petits.length >= 2 && Math.min(...petits) >= 4.5, `${cle} : petits textes lisibles sur la couleur (${petits})`);
      if (cle === "flash-anzan") {
        // Ce qui n'est pas une couleur est ignoré.
        await cadre.evaluate(() => window.parent.postMessage({type: "mathsgo-fenetre-couleur", couleur: "url(x)"}, "*"));
        await devient("rgb(255, 255, 255)", "une fausse couleur : blanc");
      }
      for (const b of partir) await cadre.locator(b).first().click();
      await devient("rgb(255, 255, 255)", "un écran de travail est blanc jusqu'en haut");
      ok(await cadre.evaluate(() => getComputedStyle(document.body, "::before").position !== "fixed"), `${cle} : plus de couleur dans la page non plus`);
      if (images) await p.screenshot({path: path.join(images, `travail-${cle}.png`)});
      if (revenir) {
        await cadre.locator(revenir).first().click();
        const oui = cadre.locator("button:visible", {hasText: /^(Oui|Arrêter|J.arrête)/}).first();
        await p.waitForTimeout(500);
        if (!(await cadre.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--haut-menu").trim())) && await oui.count()) await oui.click();
        await devient(HAUTS[cle], "de retour à l'accueil de l'appli, la couleur revient");
      }
      ok(!p.erreurs.length, `${cle} : ${p.erreurs.join()}`);
      await p.context().close();
    });
    // Défi calcul : le haut suit la ceinture montrée, et l'heure avec lui ; les petits textes se lisent sur chacune.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(".porte[data-cle='defi-calcul']");
      const cadre = await appliDe(p), onglets = cadre.locator(".ck-etages .ck-onglet"), vues = [];
      await onglets.first().waitFor({timeout: 25000});
      for (let k = 0; k < await onglets.count(); k += 1) {
        await onglets.nth(k).click();
        await p.waitForTimeout(350);
        const heure = await p.evaluate(() => getComputedStyle(document.querySelector(".fenetre-appli")).backgroundColor);
        const lu = await cadre.evaluate(() => {
          const L = a => { const f = a.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
          const t = getComputedStyle(document.documentElement).getPropertyValue("--haut-menu").trim(), rvb = [1, 3, 5].map(i => parseInt(t.slice(i, i + 2), 16));
          return {haut: `rgb(${rvb.join(", ")})`, lisible: Math.min(...[...document.querySelectorAll(".suivi-repere, .ec-titre .eyebrow")].map(e => (L(rvb) + .05) / (L(getComputedStyle(e).color.match(/[0-9]+/g).slice(0, 3).map(Number)) + .05)))};
        });
        ok(heure === lu.haut && lu.lisible >= 4.5, `ceinture ${k + 1} : ${heure}, ${JSON.stringify(lu)}`);
        vues.push(heure);
      }
      ok(new Set(vues).size === Math.min(9, vues.length), `une couleur par ceinture, les noires ensemble (${vues})`);
      await p.context().close();
    });
    // La page du code : le bleu de l'accueil, jusqu'en haut.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      const c = await p.evaluate(() => { const s = getComputedStyle(document.body); return [s.backgroundColor, s.backgroundImage.includes("rgb(211, 234, 255)"), document.querySelector(".logo-accueil").getBoundingClientRect().width, document.documentElement.scrollHeight - innerHeight]; });
      ok(c[0] === "rgb(211, 234, 255)" && c[1] && c[2] === 216 && c[3] <= 1, `page du code : bleue, logo plus grand, tient sur l'écran (${c})`);
      await p.context().close();
    });
    // Un seul écran d'attente, aux couleurs de l'appli ouverte (24/12/2026) ; plus de bande bleue ; le titre sous le flou de l'iPhone.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      const accueil = await p.evaluate(() => ({titre: document.querySelector("#ecran-espace h1").getBoundingClientRect().top, bande: document.querySelector(".haut-net"), defile: document.documentElement.scrollHeight - innerHeight}));
      ok(accueil.titre >= 28 && !accueil.bande, "accueil : pas de bande, le titre plus bas");
      ok(accueil.defile <= 1, `accueil : tient toujours sur un écran (${accueil.defile})`);
      ok(await p.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY) === "none", "accueil : ne bouge pas sous le doigt quand tout tient");
      await p.route("**/outils/**/*.html", async route => { await new Promise(r => setTimeout(r, 900)); return route.fallback(); });
      for (const [cle, image] of [["defi-calcul", true], ["soley", false], ["coffres", true], ["flash-anzan", false]]) {
        await p.click(`.porte[data-cle='${cle}']`);
        await p.waitForTimeout(500);
        const vu = await p.evaluate(() => ({cle: document.querySelector(".fenetre-appli").dataset.cle, bouton: getComputedStyle(document.querySelector(".fenetre-appli .fenetre-attente button")).display, image: (document.querySelector(".fenetre-appli img") || {src: ""}).src}));
        ok(vu.cle === cle && vu.bouton === "none", `${cle} : pas de bouton pendant l’attente ${JSON.stringify(vu)}`);
        ok(image ? vu.image.includes(`/${cle}.webp`) : vu.image === "", `${cle} : son image, jamais le M`);
        const cadre = await appliDe(p);
        await cadre.waitForLoadState("load");
        await p.goBack();
        await p.waitForSelector(".fenetre-appli", {state: "detached"});
      }
      await p.route("**/outils/calcul_mental/coffres*", () => {});
      await p.click(".porte[data-cle='coffres']");
      await p.click(".fenetre-appli .fenetre-attente button", {timeout: 9000});
      ok(!(await p.$(".fenetre-appli:not([hidden])")), "attente trop longue : « ← Mon espace » apparaît et ramène");
      await p.context().close();
    });
    // Relecture Codex (24/12/2026) : l'appli s'est montrée mais un de ses scripts traîne ; après 6 s, « ← Mon espace » se touche, au-dessus d'elle.
    for (const [cle, script] of [["defi-calcul", "**/defi_calcul_core.js*"], ["soley", "**/soley/js/main-guide.js*"]]) cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.route(script, () => {});
      await p.click(`.porte[data-cle='${cle}']`);
      await p.click(".fenetre-appli .fenetre-attente button", {timeout: 12000});
      ok(!(await p.$(".fenetre-appli:not([hidden])")), `${cle} : un script qui traîne n'enferme pas l'élève`);
      ok(await p.locator("#ecran-espace").isVisible(), `${cle} : Mon espace est rendu`);
      await p.unroute(script);
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      await p.click(`.porte[data-cle='${cle}']`);
      await (await appliDe(p)).waitForLoadState("load");
      await p.waitForTimeout(6600);
      ok(await p.evaluate(() => { const b = document.querySelector(".fenetre-appli .fenetre-attente button"), r = b.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !== b; }), `${cle} : appli arrivée, le bouton ne la couvre pas`);
      await p.context().close();
    });
    // Un script qui ÉCHOUE : la page finit de se charger quand même. Le bouton reste, au-dessus de l'appli ; et rien si tout revient.
    for (const [cle, script] of [["defi-tables", "**/defi_tables_mon_parcours.js*"], ["soley", "**/soley/js/ui.js*"], ["splat", "**/splat-parcours.js*"]]) cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.route(script, route => route.abort());
      await p.click(`.porte[data-cle='${cle}']`);
      await (await appliDe(p)).waitForLoadState("load");
      await p.click(".fenetre-appli .fenetre-attente button", {timeout: 12000});
      ok(!(await p.$(".fenetre-appli:not([hidden])")) && await p.locator("#ecran-espace").isVisible(), `${cle} : un script en échec n'enferme pas l'élève`);
      await p.unroute(script);
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      await p.click(`.porte[data-cle='${cle}']`);
      await (await appliDe(p)).waitForLoadState("load");
      await p.waitForTimeout(6600);
      ok(await p.evaluate(() => document.querySelector(".fenetre-appli").classList.contains("finie")), `${cle} : tout arrivé, le bouton s'en va`);
      await p.context().close();
    });
    // Page restée ouverte dans le téléphone : après une heure, elle se recharge au retour, l'élève toujours là ; pas avant, pas sous une appli, pas sans réseau.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      const revenir = async (heures, dernier) => {
        await p.evaluate(([h, dernier]) => {
          window.__avant = true;
          const vrai = window.__vrai || (window.__vrai = Date.now.bind(Date));
          Date.now = () => vrai() + h * 3600000;
          sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now()));
          for (const etat of ["hidden", "visible"]) { Object.defineProperty(document, "visibilityState", {configurable: true, get: () => etat}); document.dispatchEvent(new Event("visibilitychange")); }
          // (Rechargée, la page retrouve la vraie heure.)
          if (dernier) sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(vrai()));
        }, [heures, dernier]);
        await p.waitForTimeout(1500);
        return p.evaluate(() => !window.__avant);
      };
      ok(!(await revenir(.5)), "une demi-heure : la page reste");
      await p.click(".porte[data-cle='flash-anzan']");
      await (await appliDe(p)).waitForLoadState("load");
      ok(!(await revenir(2)) && await p.isVisible(".fenetre-appli"), "sous une appli : rien ne se recharge");
      await p.goBack();
      await p.waitForSelector("iframe", {state: "detached"});
      const coupe = route => (route.request().method() === "HEAD" ? route.abort() : route.fallback());
      await p.route("**/*", coupe);
      ok(!(await revenir(2)), "sans réseau : la page reste");
      await p.unroute("**/*", coupe);
      // Une appli qui finit de se fermer (deux secondes).
      await p.click(".porte[data-cle='flash-anzan']");
      await (await appliDe(p)).waitForLoadState("load");
      await p.goBack();
      ok(!(await revenir(2)), "une appli finit de se fermer : la page reste");
      await p.waitForSelector("iframe", {state: "detached"});
      // Une porte touchée, son billet pas encore là.
      let attente = 3000;
      await p.route("**/api/eleve.php*", async route => { const ms = attente; attente = 0; await new Promise(r => setTimeout(r, ms)); return route.fallback(); });
      await p.click(".porte[data-cle='flash-anzan']");
      ok(!(await revenir(2)), "une porte touchée : la page reste");
      await (await appliDe(p)).waitForLoadState("load");
      ok(true, "une porte touchée : l'appli s'ouvre");
      await p.goBack();
      await p.waitForSelector("iframe", {state: "detached"});
      ok(await revenir(2, true), "deux heures : la page se recharge");
      await p.waitForSelector("#applis li a");
      ok(await p.evaluate(() => sessionStorage.getItem("mathsgo-suivi-code")) === "ABC234", "rechargée : l'élève est toujours là");
      // Une déconnexion que mathsgo.re n'a pas reçue (huit secondes sans réponse) : elle reste à refaire.
      await p.route("**/*sortie=1*", () => {});
      await p.click("#changer");
      await p.waitForTimeout(8600);
      ok(!(await p.$("iframe")) && !(await revenir(2)), "une déconnexion à refaire : la page reste");
      await p.context().close();
    });
    // Trois touchers rapides, Anzan, Coffres, Anzan : Anzan s'ouvre.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.waitForTimeout(500);
      await p.route("**/api/eleve.php*", async route => { await new Promise(r => setTimeout(r, 1200)); return route.fallback(); });
      for (const cle of ["flash-anzan", "coffres", "flash-anzan"]) await p.click(`.porte[data-cle='${cle}']`);
      await (await appliDe(p)).waitForLoadState("load");
      ok(await p.evaluate(() => document.querySelector(".fenetre-appli").dataset.cle) === "flash-anzan", "trois touchers : la dernière porte touchée s'ouvre");
      await p.context().close();
    });
    // Deux portes touchées vite, la première réponse arrive en dernier : seule la dernière touchée s'ouvre.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.waitForTimeout(500);
      let demandes = 0;
      await p.route("**/api/eleve.php*", async route => { demandes += 1; if (demandes === 1) await new Promise(r => setTimeout(r, 3500)); return route.fallback(); });
      await p.click(".porte[data-cle='flash-anzan']");
      await p.click(".porte[data-cle='coffres']");
      await (await appliDe(p)).waitForLoadState("load");
      ok(await p.evaluate(() => document.querySelector(".fenetre-appli").dataset.cle) === "coffres", "deux portes : la dernière touchée s'ouvre");
      await p.goBack();
      await p.waitForTimeout(4000);
      ok(!(await p.$(".fenetre-appli")), "deux portes : l'autre ne s'ouvre pas toute seule après");
      await p.context().close();
    });
    // « Se déconnecter » pendant l'envoi de la dernière réponse, puis « précédent » aussitôt : l'espace de l'élève ne revient pas.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(".porte[data-cle='defi-tables']");
      const cadre = await appliDe(p);
      await cadre.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code") === "ABC234", null, {timeout: 20000});
      await cadre.evaluate(() => {
        addEventListener("click", () => { sessionStorage.removeItem("mathsgo-suivi-code"); window.mathsgoDepartEnCours = true; }, {once: true});
        document.body.click();
      });
      await p.waitForTimeout(300);
      ok(await p.$(".fenetre-appli.prete"), "départ en cours : le cadre reste, l'envoi se finit");
      await p.goBack();
      await p.waitForSelector("#ecran-code:visible");
      ok(!(await p.locator("#ecran-espace").isVisible()) && await p.evaluate(() => !sessionStorage.getItem("mathsgo-suivi-code")), "déconnexion puis « précédent » : l'écran du code, plus d'élève");
      await p.context().close();
    });
    // Défi calcul et Défi tables par l'icône : la feuille va jusqu'en bas, rien ne touche l'en-tête, « Commencer » reste au-dessus de la barre de geste.
    for (const cle of ["defi-calcul", "defi-tables"]) cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(`.porte[data-cle='${cle}']`);
      const cadre = await appliDe(p);
      await cadre.waitForSelector(cle === "defi-calcul" ? ".ck-etages .ck-onglet" : ".haut-teinte", {timeout: 25000});
      await p.waitForTimeout(800);
      const m = await cadre.evaluate(() => {
        const feuille = document.querySelector(".panel"), r = feuille.getBoundingClientRect(), trait = r.top + parseFloat(getComputedStyle(feuille).getPropertyValue("--haut-teinte"));
        const hauts = [...feuille.querySelectorAll("*")].filter(e => parseFloat(getComputedStyle(e).borderTopWidth) >= 1).map(e => e.getBoundingClientRect()).filter(q => q.width > 40 && q.top > trait - 6).map(q => q.top), bas = document.querySelector(".ck-bas .ck-principal, .ck-bas button:last-of-type");
        return {bas: r.bottom, h: innerHeight, air: Math.min(...hauts) - trait, sous: bas ? innerHeight - bas.getBoundingClientRect().bottom : null};
      });
      ok(m.bas >= m.h - 1, `${cle} : la feuille va jusqu'en bas (${JSON.stringify(m)})`);
      ok(m.air >= 8, `${cle} : rien ne touche le trait de l'en-tête (${JSON.stringify(m)})`);
      ok(m.sous === null || m.sous >= 26, `${cle} : « Commencer » au-dessus de la barre de geste (${JSON.stringify(m)})`);
      await p.context().close();
    });
    // Plus de dix minutes dans l'appli : la flèche ne redemande pas le code. Le geste « précédent » referme aussi.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(".porte[data-cle='flash-anzan']");
      const cadre = await appliDe(p);
      await p.evaluate(() => sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now() - 11 * 60000)));
      await cadre.locator('a[href*="?retour=1"]:visible').first().click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      await p.waitForTimeout(500);
      ok(!(await p.isVisible("#garde")), "onze minutes de travail : pas de code au retour");
      await p.click(".porte[data-cle='flash-anzan']");
      await appliDe(p);
      await p.evaluate(() => history.back());
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      ok(await p.isVisible("#ecran-espace"), "le geste « précédent » rend l'accueil");
      await p.context().close();
    });
    // Se déconnecter DANS l'appli, puis un autre élève.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(".porte[data-cle='defi-calcul']");
      let cadre = await appliDe(p);
      await cadre.locator("text=Se déconnecter").first().click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      ok(await p.isVisible("#ecran-code") && await p.evaluate(() => !sessionStorage.getItem("mathsgo-suivi-code")), "déconnecté depuis l'appli : l'écran du code, vide");
      await entrer(p, "DEF567");
      await p.click(".porte[data-cle='defi-calcul']");
      cadre = await appliDe(p);
      await cadre.locator("text=Tom").first().waitFor({timeout: 25000});
      ok(await codeDe(cadre) === "DEF567" && !(await cadre.content()).includes("Lina"), "l'élève suivant : son code, son prénom, rien d'avant");
      await p.context().close();
    });
    // Se déconnecter DEPUIS L'ACCUEIL, et le suivant entre aussitôt.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(".porte[data-cle='flash-anzan']");
      let cadre = await appliDe(p);
      await cadre.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code") === "ABC234", null, {timeout: 20000});
      await cadre.evaluate(() => sessionStorage.setItem("trace-du-precedent", "1"));
      await cadre.locator('a[href*="?retour=1"]:visible').first().click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      await p.click("#changer");
      ok(p.url() === ESPACE && await p.isVisible("#ecran-code"), "déconnecté depuis l'accueil, sans quitter la fenêtre");
      await entrer(p, "DEF567");
      await p.click(".porte[data-cle='flash-anzan']");
      cadre = await appliDe(p);
      await cadre.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code") === "DEF567", null, {timeout: 20000});
      ok(await cadre.evaluate(() => sessionStorage.getItem("trace-du-precedent")) === null, "la mémoire de l'appli a été vidée avant l'élève suivant");
      await p.context().close();
    });
    // Une fiche de cours : son retour rend le chapitre.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click("#cours-lien");
      await p.click(".cours-chap");
      await p.click(".som-carte");
      const cadre = await appliDe(p);
      await cadre.locator("a:visible", {hasText: "Mes cours"}).first().click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      ok(await p.isVisible(".som-carte") && p.url().endsWith("#cours=3e-LIT"), "la fiche rend son chapitre");
      await p.context().close();
    });
    // L'appli ne vient pas : jamais coincé.
    cas.push(async () => {
      const p = await ouvrirPage(nav, {panne: true});
      await entrer(p);
      await p.click(".porte[data-cle='splat']");
      await p.waitForSelector(".fenetre-appli");
      await p.waitForFunction(() => /ne s’ouvre pas/.test(document.querySelector(".fenetre-attente p").textContent));
      if (images) await p.screenshot({path: path.join(images, "fenetre-panne.png")});
      await p.click(".fenetre-attente button", {timeout: 3000});
      ok(await p.isVisible("#ecran-espace"), "l'appli ne charge pas : le bouton rend l'accueil");
      await p.context().close();
    });
    // Relecture de Codex, D1 : déconnexion coupée en route, puis « précédent ».
    for (const appli of APPLIS) for (const mode of ["lent", "coupé"]) cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(`.porte[data-cle='${appli.cle}']`);
      const cadre = await appliDe(p);
      await cadre.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code") === "ABC234", null, {timeout: 20000});
      const bouton = cadre.locator("button:visible, a:visible", {hasText: "Se déconnecter"}).first();
      if (!(await bouton.waitFor({timeout: 4000}).then(() => true, () => false))) await cadre.locator("[data-soley-suivi], .suivi-repere, #suivi-repere").first().click();
      p.reseau.mode = mode;
      await bouton.click();
      await p.waitForTimeout(700);
      await p.evaluate(() => history.back());
      await p.waitForTimeout(700);
      ok(await p.isVisible("#ecran-code") && !(await p.locator(".fenetre-appli").count()) && await p.evaluate(() => !sessionStorage.getItem("mathsgo-suivi-code") && !/Lina/.test(document.body.innerText)), `D1, ${appli.cle}, réseau ${mode} : déconnectée tout de suite, elle ne revient pas`);
      await p.context().close();
    });
    // D2 : dix minutes sur l'écran d'attente.
    cas.push(async () => {
      const p = await ouvrirPage(nav, {panne: true});
      await entrer(p);
      await p.click(".porte[data-cle='splat']");
      await p.waitForSelector(".fenetre-appli");
      await p.waitForFunction(() => /ne s’ouvre pas/.test(document.querySelector(".fenetre-attente p").textContent));
      await p.evaluate(() => sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now() - 11 * 60000)));
      await p.click(".fenetre-attente button", {timeout: 3000});
      await p.waitForSelector(".fenetre-appli", {state: "detached", timeout: 3000});
      ok(await p.isVisible("#garde") && await p.evaluate(() => document.querySelector("main").inert), "D2 : le bouton referme, la question est devant, l'accueil inactif dessous");
      await p.fill("#garde-code", "ABC234");
      await p.click("#garde-oui");
      await p.waitForSelector("#garde", {state: "hidden"});
      ok(await p.isVisible("#ecran-espace"), "D2 : le bon code rend l'accueil");
      await p.context().close();
    });
    // D3 : la flèche pendant une coupure, dans chaque appli.
    for (const appli of APPLIS) cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(`.porte[data-cle='${appli.cle}']`);
      const cadre = await appliDe(p);
      const fleche = cadre.locator('a[href*="suivi.mathsgo.re/?retour=1"]:visible').first();
      await fleche.waitFor({timeout: 25000});
      p.reseau.mode = "coupé";
      await fleche.click();
      await p.waitForSelector(".fenetre-appli", {state: "detached", timeout: 3000});
      ok(await p.isVisible("#ecran-espace") && await p.isVisible(".porte[data-cle='soley']"), `D3, ${appli.cle} : réseau coupé, la flèche rend l'accueil`);
      await p.context().close();
    });
    // D3 : une fiche de cours ne prévient pas ; la page d'erreur laisse voir le bouton.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click("#cours-lien");
      await p.click(".cours-chap");
      await p.click(".som-carte");
      const cadre = await appliDe(p);
      await p.waitForTimeout(800);
      p.reseau.mode = "coupé";
      await cadre.locator("a:visible", {hasText: "Mes cours"}).first().click();
      await p.waitForFunction(() => /ne s’ouvre pas/.test(document.querySelector(".fenetre-attente p").textContent), null, {timeout: 5000});
      await p.click(".fenetre-attente button", {timeout: 3000});
      ok(await p.isVisible(".som-carte"), "D3, fiche de cours : le bouton rend le chapitre");
      await p.context().close();
    });
    // D4 : l'élève suivant n'arrive pas sur le chapitre du précédent.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click("#cours-lien");
      await p.click(".cours-chap");
      await p.waitForSelector(".som-carte");
      await p.evaluate(() => sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now() - 11 * 60000)));
      await p.mouse.click(5, 300);
      await p.click("#garde-non");
      await entrer(p, "DEF567");
      ok(p.url() === ESPACE && !(await p.isVisible(".som-carte")), "D4 : l'élève suivant arrive sur son accueil");
      await p.context().close();
    });
    // D5 : le passage par le site sans réponse est refait avant l'appli suivante.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(".porte[data-cle='flash-anzan']");
      let cadre = await appliDe(p);
      await cadre.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code") === "ABC234", null, {timeout: 20000});
      await cadre.evaluate(() => sessionStorage.setItem("trace-du-precedent", "1"));
      await cadre.locator('a[href*="?retour=1"]:visible').first().click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      p.reseau.mode = "sortie";
      await p.click("#changer");
      await p.waitForTimeout(8600);
      p.reseau.mode = "";
      await entrer(p, "DEF567");
      await p.click(".porte[data-cle='flash-anzan']");
      cadre = await appliDe(p);
      await cadre.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code") === "DEF567", null, {timeout: 20000});
      ok(await cadre.evaluate(() => sessionStorage.getItem("trace-du-precedent")) === null && p.appels.filter(([a]) => a === "sortie").length === 2, "D5 : la mémoire est vidée au deuxième essai");
      await p.context().close();
    });
    // D6 : « précédent » referme aussi après un rechargement.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(".porte[data-cle='flash-anzan']");
      let cadre = await appliDe(p);
      await cadre.locator('a[href*="?retour=1"]:visible').first().click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      await p.reload();
      await p.click(".porte[data-cle='flash-anzan']");
      await appliDe(p);
      await p.evaluate(() => history.back());
      await p.waitForSelector(".fenetre-appli", {state: "detached", timeout: 3000});
      ok(await p.isVisible("#ecran-espace"), "D6 : un seul « précédent » suffit");
      await p.context().close();
    });
    // Le serveur ne donne aucun billet : l'appli s'ouvrirait avec le code gardé d'avant.
    for (const icone of [true, false]) cas.push(async () => {
      const p = await ouvrirPage(nav, {icone});
      p.reseau.mode = "sans-billet";
      await entrer(p);
      const porte = p.locator(".porte[data-cle='flash-anzan']"), message = p.locator("#feuille-panne");
      ok(await porte.getAttribute("href") === "#", "sans billet : la porte ne porte pas d'adresse");
      for (const fois of [1, 2]) {
        await porte.click();
        await message.waitFor({state: "visible"});
        ok(p.url() === ESPACE && !(await p.locator("iframe").count()), `sans billet, fois ${fois} : on reste sur l'accueil`);
        if (images && fois === 1) { await p.waitForTimeout(400); await p.screenshot({path: path.join(images, `sans-billet-${icone ? "icone" : "navigateur"}.png`)}); }
        await p.click("#feuille-panne-fermer");
        await message.waitFor({state: "hidden"});
      }
      // Partir sans fermer le message : il ne reste pas sur l'écran du code.
      await porte.click();
      await message.waitFor({state: "visible"});
      await p.evaluate(() => document.querySelector("#changer").click());
      await p.waitForSelector("#ecran-code:not([hidden])");
      ok(!(await message.isVisible()), "sans billet : le message part avec l'élève");
      ok(!p.erreurs.length, `sans billet : ${p.erreurs.join()}`);
      await entrer(p, "DEF567");
      p.reseau.mode = "";
      await p.click(".porte[data-cle='flash-anzan']");
      if (icone) ok(await codeDe(await appliDe(p)) === "DEF567", "le billet revenu : au nom de l'élève présent");
      else { await p.waitForURL(/flash_anzan/); await p.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code") === "DEF567"); ok(true, "le billet revenu"); }
      await p.context().close();
    });
    // Une porte en route, ou le message ouvert, puis « Mes cours » : rien d'invisible ne bloque l'écran.
    for (const icone of [true, false]) cas.push(async () => {
      const p = await ouvrirPage(nav, {icone});
      p.reseau.mode = "sans-billet";
      await entrer(p);
      let lacher;
      p.reseau.retenir = new Promise(r => { lacher = r; });
      const bloque = () => p.evaluate(() => Boolean(document.querySelector("dialog[open]")));
      const reponse = p.waitForResponse(r => r.url().includes("eleve.php") && r.status() === 503);
      await p.click(".porte[data-cle='defi-tables']");
      await p.click("#cours-lien");
      await p.waitForSelector("#ecran-cours:not([hidden])");
      lacher();
      await reponse;
      await p.waitForTimeout(300);
      ok(!(await bloque()), "vers les cours, porte en route : pas de message caché");
      await p.click("#cours-corps a >> nth=0", {timeout: 3000});
      ok(/#cours=/.test(p.url()), "vers les cours : la page se touche");
      await p.evaluate(() => { location.hash = ""; });
      await p.waitForSelector("#ecran-espace:not([hidden])");
      await p.click(".porte[data-cle='defi-tables']");
      await p.waitForSelector("#feuille-panne[open]");
      await p.goBack();
      await p.waitForSelector("#ecran-cours:not([hidden])");
      ok(!(await bloque()), "message ouvert, puis « précédent » : fermé");
      await p.context().close();
    });
    // Après « C'est toujours toi ? » : la séance en direct qui commence est annoncée.
    cas.push(async () => {
      const p = await ouvrirPage(nav, {icone: false});
      p.reseau.rythme = 2000;
      await entrer(p);
      await p.evaluate(() => sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now() - 11 * 60000)));
      await p.click("#titre");
      await p.waitForSelector("#garde:not([hidden])");
      const lues = () => p.appels.filter(([a]) => a.includes("direct.php")).length;
      await p.waitForTimeout(500);
      const pendant = lues();
      await p.waitForTimeout(5000);
      ok(lues() === pendant, "la question posée : plus aucune lecture");
      await p.fill("#garde-code", "ABC234");
      await p.evaluate(() => document.querySelector("#garde-form").requestSubmit());
      await p.waitForSelector("#garde", {state: "hidden"});
      await p.waitForTimeout(1000);
      const apres = lues();
      await p.waitForTimeout(8500);
      const n8 = lues() - apres;
      ok(n8 >= 1 && n8 <= 5, `le bon code : la lecture reprend, une seule à la fois (${n8} en 8 s)`);
      p.reseau.direct = true;
      await p.waitForSelector("#direct-lien:not([hidden])", {timeout: 12000});
      ok(true, "la séance en direct s'annonce");
      await p.context().close();
    });
    // L'écran du code, au téléphone : rien de dessiné sous l'heure, l'iPhone le flouterait.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      const vu = await p.evaluate(() => {
        const barre = getComputedStyle(document.querySelector(".barre"));
        return {barre: barre.display === "none" || (barre.backgroundImage === "none" && barre.backgroundColor === "rgba(0, 0, 0, 0)"),
          logo: document.querySelector(".logo-accueil").getBoundingClientRect().top, defile: document.documentElement.scrollHeight - innerHeight};
      });
      ok(vu.barre && vu.logo >= 40 && vu.defile <= 0, `l'écran du code : rien sous l'heure (${JSON.stringify(vu)})`);
      await p.context().close();
    });
    // L'écran qui tourne, ou un niveau de Solèy qui s'ouvre : la page revient à sa taille, puis le zoom est de nouveau libre.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      const lire = () => p.evaluate(() => document.querySelector('meta[name="viewport"]').content);
      const libre = await lire();
      await entrer(p);
      await p.click(".porte[data-cle='soley']");
      const cadre = await appliDe(p);
      await cadre.waitForFunction(() => typeof openLevel === "function" && document.getElementById("ouverture").classList.contains("fini"), null, {timeout: 25000});
      for (const [nom, geste] of [["un niveau s'ouvre", () => cadre.evaluate(() => openLevel(0))], ["l'écran tourne", () => p.evaluate(() => { window.dispatchEvent(new Event("orientationchange")); })]]) {
        await geste();
        await p.waitForFunction(() => /maximum-scale=1/.test(document.querySelector('meta[name="viewport"]').content), null, {timeout: 600, polling: 20});
        await p.waitForTimeout(1000);
        ok(await lire() === libre, `${nom} : à sa taille, puis le zoom est libre`);
      }
      await p.context().close();
    });
    // Dans un navigateur ordinaire : rien ne change.
    cas.push(async () => {
      const p = await ouvrirPage(nav, {icone: false});
      await entrer(p);
      await p.click(".porte[data-cle='flash-anzan']");
      await p.waitForURL(/flash_anzan/);
      ok(true, "dans le navigateur, l'appli s'ouvre comme avant");
      await p.locator('a[href*="?retour=1"]:visible').first().click();
      await p.waitForSelector("#ecran-espace:not([hidden])");
      ok(p.url() === ESPACE, "et rend Mon espace comme avant");
      await p.context().close();
    });
    const rates = [];
    const file = cas.slice();
    // SEUL="D3" : seulement les cas qui contiennent ces mots.
    if (process.env.SEUL) file.splice(0, file.length, ...cas.filter(c => new RegExp(process.env.SEUL).test(String(c))));
    await Promise.all([0, 1, 2, 3].map(async () => { while (file.length) { const f = file.shift(); try { await f(); } catch (e) { rates.push(e); } } }));
    if (rates.length) { rates.slice(1).forEach(e => console.error(String(e.message).slice(0, 220))); throw rates[0]; }
    console.log(`chromium : ${n} vérifications justes`);
  } catch (e) { faute = e; } finally { if (nav) await nav.close(); php.kill(); }
  if (faute) { console.error(faute); process.exit(1); }
})();
