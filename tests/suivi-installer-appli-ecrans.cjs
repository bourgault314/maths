"use strict";
// Recette d'écran (24/12/2026) : la page Infos refaite, « Mettre maths&go sur
// ton écran d'accueil ? » et le titre de la feuille d'un jour, sans halo.
// Vraies pages servies par PHP, serveur simulé (api/*). Chromium et WebKit
// s'il est là. Usage : node tests/suivi-installer-appli-ecrans.cjs [dossier d'images]
const cp = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const {chromium, webkit} = require("playwright");
const PUBLIC = path.join(__dirname, "..", "_serveur", "public");
const PORT = 8123, URL_ = `http://127.0.0.1:${PORT}/`;
const images = process.argv[2] || "";
const UA = {
  iphone26: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
  iphone18: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1",
  ipad: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15",
  android: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
  samsung: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"
};
const jour = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const il_y_a = n => { const d = new Date(); d.setDate(d.getDate() - n); return jour(d); };
const EVALUATION = {etat: "ouverte", fini: false, close: false, commence: false};
const Anzan = require(path.join(PUBLIC, "prof", "flash_anzan_parcours.js"));

function parcours(jours) {
  let p = Anzan.creer();
  jours.forEach((j, i) => { p = Anzan.fusionner(p, {...Anzan.creer(), seances: {1: [j, "flash", "plus", 1, 1, 5, 10, 10, 10, 9, 1000 + i, i + 1]}}); });
  return p;
}
async function ouvrirPage(nav, {ua, l = 390, h = 844, tactile = true, jours = [il_y_a(1), il_y_a(0)], direct = false, evaluation = null, icone = false, avant = null}) {
  const c = await nav.newContext({viewport: {width: l, height: h}, userAgent: UA[ua], hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, locale: "fr-FR"});
  if (ua === "ipad") await c.addInitScript(() => Object.defineProperty(navigator, "maxTouchPoints", {get: () => 5}));
  if (icone) await c.addInitScript(() => Object.defineProperty(navigator, "standalone", {get: () => true}));
  const p = await c.newPage();
  p.haut = {direct, evaluation};
  p.erreurs = [];
  p.on("pageerror", e => p.erreurs.push(String(e)));
  await p.route("**/api/**", (r, q) => {
    const rendre = corps => r.fulfill({status: 200, contentType: "application/json", body: JSON.stringify(corps)});
    if (q.url().includes("eleve.php")) return rendre({ok: true, prenom: "Lina", classe: "5e B", billet: "", reglages: {},
      applis: [{cle: "flash-anzan", nom: "Anzan", description: "", url: "https://mathsgo.re/x.html", ancre: null, disponible: true},
        {cle: "defi-tables", nom: "Défi tables", description: "", url: "https://mathsgo.re/y.html", ancre: null, disponible: true}]});
    if (q.url().includes("direct.php")) return rendre({ok: true, ...p.haut, rythme: 2000});
    if (q.url().includes("parcours.php") && !/flash-anzan/.test(q.postData() || "")) return rendre({ok: true, existe: false, version: 0, parcours: null});
    if (q.url().includes("parcours.php")) return rendre({ok: true, existe: jours.length > 0, version: 1, parcours: jours.length ? parcours(jours) : null});
    return rendre({ok: true});
  });
  await p.goto(URL_ + "infos.php");
  if (avant) await p.evaluate(v => localStorage.setItem("mathsgo-suivi-installer", JSON.stringify(v)), avant);
  return p;
}
async function entrer(p) {
  await p.goto(URL_);
  await p.fill("#code", "ABC234");
  await p.click("#valider");
  await p.waitForSelector("#ecran-espace:not([hidden])");
  await p.waitForTimeout(1300);
}
const ouverte = p => p.evaluate(() => document.querySelector("#feuille-installer").open);
const garde = p => p.evaluate(() => JSON.parse(localStorage.getItem("mathsgo-suivi-installer") || "null"));
const photo = (p, nom, o = {}) => (images ? p.screenshot({path: path.join(images, nom + ".png"), ...o}) : null);

async function recette(nom, nav) {
  let n = 0;
  const ok = (v, m) => { assert.ok(v, `${nom} : ${m}`); n += 1; };
  const cas = [];
  const jouer = f => cas.push(f);
  // La première fois : Plus tard / Oui ; puis plus rien ; deux semaines après : Non / Oui ; puis plus jamais.
  jouer(async () => {
    const p = await ouvrirPage(nav, {ua: "iphone"});
    await entrer(p);
    ok(await ouverte(p), "la question se montre au deuxième jour");
    ok(await p.textContent("#installer-non") === "Plus tard", "la première fois : Plus tard");
    ok(await p.evaluate(() => getComputedStyle(document.activeElement).boxShadow === "none"), "pas de halo sur son titre");
    await photo(p, `${nom}-question`);
    await p.click("#installer-non");
    ok(!(await ouverte(p)), "Plus tard la ferme");
    ok((await garde(p)).reponse === "plus-tard", "Plus tard est gardé");
    await p.evaluate(() => sessionStorage.clear());
    await entrer(p);
    ok(!(await ouverte(p)), "elle ne revient pas tout de suite");
    await p.evaluate(j => { localStorage.setItem("mathsgo-suivi-installer", JSON.stringify({reponse: "plus-tard", jour: j})); sessionStorage.clear(); }, il_y_a(14));
    await entrer(p);
    ok(await ouverte(p) && await p.textContent("#installer-non") === "Non", "deux semaines après : Non");
    await p.click("#installer-non");
    await p.evaluate(() => { const v = JSON.parse(localStorage.getItem("mathsgo-suivi-installer")); v.jour = "2026-01-05"; localStorage.setItem("mathsgo-suivi-installer", JSON.stringify(v)); sessionStorage.clear(); });
    await entrer(p);
    ok(!(await ouverte(p)), "Non est définitif");
    ok((await p.context().cookies()).length === 0, "aucun cookie");
    // La feuille d'un jour : le titre a le focus, sans cadre.
    await p.click("#semaine-jours [data-jour]");
    ok(await p.evaluate(() => { const s = getComputedStyle(document.activeElement); return document.activeElement.id === "feuille-titre" && s.boxShadow === "none" && s.outlineStyle === "none"; }), "pas de cadre autour de la date");
    await p.waitForTimeout(400);
    await photo(p, `${nom}-jour`);
    ok(!p.erreurs.length, p.erreurs.join());
    await p.context().close();
  });
  // Oui : les gestes de l'appareil.
  for (const [ua, appareil, l, h] of [["iphone", "iphone-27"], ["iphone26", "iphone-26"], ["iphone18", "iphone"], ["android", "android"], ["samsung", "samsung"], ["ipad", "haut-26", 820, 1180]]) jouer(async () => {
    const p = await ouvrirPage(nav, {ua, l, h});
    await entrer(p);
    ok(await ouverte(p), `${ua} : la question`);
    if (ua === "ipad") await photo(p, `${nom}-question-tablette`);
    await p.click("#installer-oui");
    ok(await p.evaluate(a => [...document.querySelectorAll("#installer-gestes ol")].filter(o => o.offsetHeight).map(o => o.dataset.appareil).join() === a, appareil), `${ua} : ses gestes seulement`);
    ok(await p.evaluate(() => { const f = document.querySelector("#feuille-installer"), r = f.getBoundingClientRect(); return [...f.querySelectorAll("#installer-gestes ol:not([hidden]) li > *")].every(e => { const x = e.getBoundingClientRect(); return x.width > 0 && x.right <= r.right; }); }), `${ua} : chaque bouton se voit, aucun ne dépasse`);
    await photo(p, `${nom}-gestes-${ua}`);
    await p.click("#installer-fait");
    ok(!(await ouverte(p)) && (await garde(p)).reponse === "oui", `${ua} : C'est fait`);
    await p.context().close();
  });
  // Les gestes vus sans « C'est fait » (25/12/2026) : ils reviennent un autre jour, pas le jour même.
  for (const sortie of ["Plus tard", "le voile", "page quittée"]) jouer(async () => {
    const p = await ouvrirPage(nav, {ua: "iphone"});
    await entrer(p);
    await p.click("#installer-oui");
    if (sortie === "Plus tard") await p.click("#installer-apres");
    if (sortie === "le voile") await p.mouse.click(195, 20);
    ok((await garde(p)).reponse === "gestes", `gestes, ${sortie} : pas « oui »`);
    await p.evaluate(() => sessionStorage.clear());
    await entrer(p);
    ok(!(await ouverte(p)), `gestes, ${sortie} : pas deux fois le même jour`);
    await p.evaluate(j => { localStorage.setItem("mathsgo-suivi-installer", JSON.stringify({reponse: "gestes", jour: j})); sessionStorage.clear(); }, il_y_a(1));
    await entrer(p);
    ok(await ouverte(p) && await p.isVisible("#installer-gestes"), `gestes, ${sortie} : ils reviennent le lendemain, sans repasser par la question`);
    await p.mouse.click(195, 20);
    ok((await garde(p)).reponse === "gestes", `gestes, ${sortie} : fermés encore, ils reviendront encore`);
    await p.evaluate(j => { localStorage.setItem("mathsgo-suivi-installer", JSON.stringify({reponse: "gestes", jour: j})); sessionStorage.clear(); }, il_y_a(1));
    await entrer(p);
    await p.click("#installer-fait");
    ok((await garde(p)).reponse === "oui", `gestes, ${sortie} : « C'est fait » arrête tout`);
    await p.context().close();
  });
  // Android, quand le téléphone propose : « Oui » lui passe la main, sans gestes.
  for (const [choix, reponse] of [["accepted", "oui"], ["dismissed", "plus-tard"]]) jouer(async () => {
    const p = await ouvrirPage(nav, {ua: "android"});
    await entrer(p);
    await p.evaluate(c => { const e = new Event("beforeinstallprompt", {cancelable: true}); e.prompt = async () => { window.demandes = (window.demandes || 0) + 1; }; e.userChoice = Promise.resolve({outcome: c}); window.dispatchEvent(e); }, choix);
    await p.click("#installer-oui");
    await p.waitForTimeout(200);
    ok(await p.evaluate(() => window.demandes) === 1 && !(await ouverte(p)) && (await garde(p)).reponse === reponse, `Android en une touche, ${choix} : ${reponse}`);
    await p.context().close();
  });
  // Android, gestes en cours et téléphone qui propose : la question, « Plus tard » les garde en cours.
  jouer(async () => {
    const p = await ouvrirPage(nav, {ua: "android"});
    await p.evaluate(j => { localStorage.setItem("mathsgo-suivi-installer", JSON.stringify({reponse: "gestes", jour: j})); }, il_y_a(1));
    await p.addInitScript(() => window.addEventListener("load", () => { const e = new Event("beforeinstallprompt", {cancelable: true}); e.prompt = async () => {}; e.userChoice = Promise.resolve({outcome: "dismissed"}); window.dispatchEvent(e); }));
    await entrer(p);
    ok(await p.isVisible("#installer-question") && (await p.textContent("#installer-non")) === "Plus tard", "Android, gestes en cours : la question, avec « Plus tard »");
    await p.click("#installer-non");
    ok((await garde(p)).reponse === "gestes", "Android, gestes en cours : ils reviendront");
    await p.context().close();
  });
  // Les gestes revenus tout seuls s'effacent aussi quand une séance commence.
  jouer(async () => {
    const p = await ouvrirPage(nav, {ua: "iphone"});
    await p.evaluate(j => localStorage.setItem("mathsgo-suivi-installer", JSON.stringify({reponse: "gestes", jour: j})), il_y_a(1));
    await entrer(p);
    ok(await p.isVisible("#installer-gestes"), "gestes revenus : là avant la séance");
    p.haut = {direct: true, evaluation: null};
    await p.waitForFunction(() => !document.querySelector("#feuille-installer").open, null, {timeout: 8000});
    ok(await p.isVisible("#direct-lien"), "gestes revenus : la séance commence, ils s'effacent");
    await p.context().close();
  });
  // La question est là, une séance ou une évaluation commence : elle s'efface.
  for (const [quoi, haut] of [["séance", {direct: true, evaluation: null}], ["évaluation", {direct: false, evaluation: EVALUATION}]]) jouer(async () => {
    const p = await ouvrirPage(nav, {ua: "iphone"});
    await entrer(p);
    ok(await ouverte(p), `${quoi} : la question d'abord`);
    p.haut = haut;
    await p.waitForFunction(() => !document.querySelector("#feuille-installer").open, null, {timeout: 8000});
    ok(await p.isVisible(haut.direct ? "#direct-lien" : "#evaluation-lien"), `${quoi} : elle commence, la question s'efface`);
    await p.context().close();
  });
  // Jamais : premier jour, ordinateur, par l'icône, séance en direct, évaluation.
  for (const [quoi, o] of [["premier jour", {ua: "iphone", jours: [il_y_a(0)]}], ["jamais travaillé", {ua: "iphone", jours: []}], ["ordinateur", {ua: "mac", tactile: false, l: 1280, h: 800}], ["séance en direct", {ua: "iphone", direct: true}],
    ["évaluation", {ua: "iphone", evaluation: EVALUATION}], ["par l'icône", {ua: "iphone", icone: true}], ["par l'icône, Android", {ua: "android", icone: true}]]) jouer(async () => {
    const p = await ouvrirPage(nav, o);
    await entrer(p);
    ok(!(await ouverte(p)) && (await garde(p)) === null, `${quoi} : pas de question`);
    ok(!p.erreurs.length, p.erreurs.join());
    await p.context().close();
  });
  // La page Infos : la place, « Installer », le retour.
  for (const [quoi, ua, l, h] of [["telephone", "iphone", 390, 844], ["petit", "iphone", 320, 568], ["tablette", "ipad", 820, 1180]]) jouer(async () => {
    const p = await ouvrirPage(nav, {ua, l, h, avant: {reponse: "non", jour: "2026-12-01"}});
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Infos ${quoi} : rien ne dépasse`);
    await photo(p, `${nom}-infos-${quoi}`);
    await p.click("#parents summary");
    ok(await p.evaluate(() => document.querySelector("#parents").open && document.documentElement.scrollWidth <= innerWidth), `Infos ${quoi} : le détail s'ouvre`);
    await photo(p, `${nom}-infos-${quoi}-detail`, {fullPage: true});
    await p.click(".installer a");
    await p.waitForSelector("#feuille-installer[open]");
    ok(await p.isVisible("#installer-gestes") && !p.url().includes("#"), `Infos ${quoi} : Installer montre les gestes, adresse propre`);
    await p.context().close();
  });
  jouer(async () => {
    const p = await ouvrirPage(nav, {ua: "mac", tactile: false, l: 1280, h: 800});
    ok(!(await p.isVisible(".installer")), "Infos, ordinateur : pas d'installation");
    await photo(p, `${nom}-infos-ordinateur`);
    await p.context().close();
  });
  await Promise.all(cas.map(f => f()));
  console.log(`${nom} : ${n} vérifications justes`);
}
(async () => {
  if (images) fs.mkdirSync(images, {recursive: true});
  const php = cp.spawn("php", ["-S", `127.0.0.1:${PORT}`, "-t", PUBLIC], {stdio: "ignore", env: {...process.env, PHP_CLI_SERVER_WORKERS: "6"}});
  let faute = null;
  try {
    await new Promise(r => setTimeout(r, 700));
    for (const [nom, moteur] of [["chromium", chromium], ["webkit", webkit]]) {
      let nav = null;
      try { nav = await moteur.launch(); } catch (e) { console.log(`${nom} : absent, pas joué`); continue; }
      try { await recette(nom, nav); } finally { await nav.close(); }
    }
  } catch (e) { faute = e; } finally { php.kill(); }
  if (faute) { console.error(faute); process.exit(1); }
})();
