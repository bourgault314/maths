"use strict";
// Recette d'écran (25/12/2026) : sur une tablette couchée, tout Mon espace
// tient sans défiler ; debout, au téléphone et à la souris, rien n'a changé.
// Vraie page servie par PHP, serveur simulé (api/*). Chromium et WebKit s'il
// est là. Usage : node tests/suivi-tablette-couchee-ecrans.cjs [dossier d'images]
const cp = require("node:child_process"), path = require("node:path"), assert = require("node:assert/strict");
const {chromium, webkit} = require("playwright");
const PUBLIC = path.join(__dirname, "..", "_serveur", "public");
const PORT = 8141, images = process.argv[2] || "";
const Anzan = require(path.join(PUBLIC, "prof", "flash_anzan_parcours.js"));
const jour = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const APPLIS = [["defi-tables", "Défi tables"], ["coffres", "Coffres magiques"], ["flash-anzan", "Anzan"], ["defi-calcul", "Défi calcul"], ["defi-conversions", "Défi conversions"], ["soley", "Solèy"], ["splat", "SPLAT!"]];
const COURS = [["PYT", "Le théorème de Pythagore"], ["REL", "Les nombres relatifs, additions et soustractions"]].map(([k, nom]) => ({id: `5e-${k}`, chapitre: nom, titre: nom, niveau: "5e", domaine: "nombres",
  fiches: [{n: 1, h1: "x", type: "", url: `https://mathsgo.re/cours/5e/5e-${k}-01.html#ch=5e-${k}`}]}));

async function ouvrir(nav, {l, h, doigt = true, icone = true, direct = false, controle = false, applis = 7}) {
  let anzan = Anzan.creer();
  anzan = Anzan.fusionner(anzan, {...Anzan.creer(), seances: {1: [jour(0), "flash", "plus", 1, 1, 5, 10, 10, 10, 9, 1000, 1]}});
  const c = await nav.newContext({viewport: {width: l, height: h}, hasTouch: doigt, isMobile: doigt, deviceScaleFactor: 1.5, locale: "fr-FR"});
  if (icone && doigt) await c.addInitScript(() => Object.defineProperty(navigator, "standalone", {get: () => true}));
  const p = await c.newPage();
  p.erreurs = [];
  p.on("pageerror", e => p.erreurs.push(String(e)));
  await p.route("**/api/**", (r, q) => {
    const rendre = corps => r.fulfill({status: 200, contentType: "application/json", body: JSON.stringify(corps)});
    if (q.url().includes("eleve.php")) return rendre({ok: true, prenom: "Lina", classe: "5e B", billet: "", reglages: {}, cours: COURS, controle: controle ? {jour: jour(6), chapitres: ["5e-PYT", "5e-REL"]} : null,
      applis: [["cours", "Mes cours"], ...APPLIS.slice(0, applis)].map(([cle, nom]) => ({cle, nom, description: "", url: "https://mathsgo.re/x.html", ancre: null, disponible: true}))});
    if (q.url().includes("direct.php")) return rendre({ok: true, direct, evaluation: null, rythme: 20000});
    if (q.url().includes("parcours.php") && /flash-anzan/.test(q.postData() || "")) return rendre({ok: true, existe: true, version: 1, parcours: anzan});
    if (q.url().includes("parcours.php")) return rendre({ok: true, existe: false, version: 0, parcours: null});
    return rendre({ok: true});
  });
  await p.goto(`http://127.0.0.1:${PORT}/`);
  await p.fill("#code", "ABC234");
  await p.click("#valider");
  await p.waitForSelector("#ecran-espace:not([hidden])");
  await p.waitForTimeout(900);
  return p;
}
const mesures = p => p.evaluate(() => {
  const dehors = [...document.querySelectorAll(".bande > :not([hidden]), .semaine-jours li, .bande h2")].filter(e => {
    const b = document.querySelector(".bande").getBoundingClientRect(), r = e.getBoundingClientRect();
    return r.width && (r.left < b.left || r.right > b.right || r.top < b.top || r.bottom > b.bottom);
  }).length;
  return {page: document.documentElement.scrollHeight, largeur: document.documentElement.scrollWidth, rond: document.querySelector(".rond-porte").offsetWidth, titre: getComputedStyle(document.querySelector("#titre")).fontSize, dehors, colonne: getComputedStyle(document.querySelector(".semaine")).flexDirection};
});

async function recette(nom, nav) {
  let n = 0;
  const ok = (v, m) => { assert.ok(v, `${nom} : ${m}`); n += 1; };
  // Hauteurs d'écran moins la barre de l'heure ; « Safari » : moins ses barres.
  for (const [t, l, h] of [["iPad 10,2", 1080, 790], ["iPad 9,7", 1024, 748], ["iPad mini", 1133, 724], ["iPad Air", 1180, 800], ["iPad Pro 13", 1366, 1004], ["Safari", 1080, 716]]) {
    for (const [quoi, o] of [["jour normal", {}], ["séance en direct", {direct: true}], ["contrôle", {controle: true}], ["six portes", {applis: 5}]]) {
      const p = await ouvrir(nav, {l, h, icone: t !== "Safari", ...o});
      const m = await mesures(p);
      ok(m.page <= h && m.largeur <= l, `${t}, ${quoi} : tout tient (${JSON.stringify(m)})`);
      ok(m.dehors === 0, `${t}, ${quoi} : rien ne sort de la bande (${JSON.stringify(m)})`);
      ok(m.rond >= 110, `${t}, ${quoi} : les ronds restent grands (${m.rond})`);
      ok(!p.erreurs.length, p.erreurs.join());
      if (images) await p.screenshot({path: path.join(images, `${nom}-${t}-${quoi}.png`.replace(/[ ,é]/g, "_"))});
      await p.context().close();
    }
  }
  for (const [t, o, titre] of [["iPad debout", {l: 810, h: 1060}, "34px"], ["iPhone", {l: 393, h: 790}, "28px"], ["grand iPhone couché", {l: 956, h: 420}, "50px"], ["ordinateur", {l: 1366, h: 768, doigt: false}, "50px"]]) {
    const p = await ouvrir(nav, o);
    const m = await mesures(p);
    ok(m.titre === titre && m.colonne === "column", `${t} : comme avant (${JSON.stringify(m)})`);
    await p.context().close();
  }
  console.log(`${nom} : ${n} vérifications justes`);
}
(async () => {
  const php = cp.spawn("php", ["-S", `127.0.0.1:${PORT}`, "-t", PUBLIC], {stdio: "ignore"});
  try {
    await new Promise(r => setTimeout(r, 900));
    for (const [nom, moteur] of [["chromium", chromium], ["webkit", webkit]]) {
      if (process.env.NAVIGATEUR && process.env.NAVIGATEUR !== nom) continue;
      let nav;
      try { nav = await moteur.launch(); } catch (e) { if (nom === "webkit") { console.log("webkit : pas installé ici"); continue; } throw e; }
      try { await recette(nom, nav); } finally { await nav.close(); }
    }
  } finally { php.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
