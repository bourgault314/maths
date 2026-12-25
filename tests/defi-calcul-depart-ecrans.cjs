"use strict";
// Défi calcul (25/12/2026, relecture de Codex) : « Se déconnecter » pendant
// l'envoi de la dernière réponse. La page reste deux secondes au plus pour le
// finir, et Mon espace (autre adresse, autre mémoire) garde le code jusqu'à
// son départ. Quoi que fasse l'élève suivant pendant ces deux secondes, l'espace
// du précédent ne se rouvre pas. Les deux vraies adresses (suivi.mathsgo.re :
// PHP ; mathsgo.re : le dépôt), api/* simulée ; dans le navigateur et par l'icône.
//
// Hors CI : node tests/defi-calcul-depart-ecrans.cjs
// Un seul cas : CAS=<nom>. Safari : NAVIGATEUR=webkit. Défi tables : APPLI=defi-tables.
//
//   precedent    « précédent » pendant l'attente ;
//   aussitot     pareil, à l'instant même de la déconnexion ;
//   deux-fois    « précédent » deux fois de suite ;
//   en-jeu       pareil, déconnecté depuis un calcul (l'historique a une entrée de plus) ;
//   recharger    la page rechargée pendant l'attente ;
//   lien         la flèche du haut, qui mène au catalogue une fois déconnecté ;
//   patient      il ne touche à rien : Mon espace, écran du code, et « précédent » ensuite ne rend rien ;
//   icone        par l'icône : « précédent » après un toucher ;
//   minuteur     par l'icône : la déconnexion vient de la fin d'attente d'une évaluation ;
//   liste        Mon espace choisi dans la liste du bouton « précédent » (appui long ; pas réglé dans Safari) ;
//   icone-recharger  par l'icône : toute la fenêtre rechargée pendant l'attente ;
//   prof         le jeton du professeur, dans le même onglet, reste ;
//   navigateur-minuteur  pareil, dans le navigateur.
const cp = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const playwright = require("playwright");
const RACINE = path.join(__dirname, ".."), PORT = Number(process.env.PORT) || 8127, ESPACE = "https://suivi.mathsgo.re/", SITE = "https://mathsgo.re";
const WEBKIT = process.env.NAVIGATEUR === "webkit";
const APPLI = process.env.APPLI || "defi-calcul";
const PAGE = {"defi-calcul": "defi_calcul_modules.html", "defi-tables": "defi_tables.html"}[APPLI];
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json"};
const CODE = "ABC234", BILLET = "a".repeat(32);
const FILE_EVALUATION = "mathsgo-defi-calcul-evaluation-file:77";

async function ouvrirPage(nav, icone) {
  const c = await nav.newContext({viewport: {width: 393, height: 793}, hasTouch: true, isMobile: !WEBKIT, locale: "fr-FR", serviceWorkers: "block"});
  if (icone) await c.addInitScript(() => Object.defineProperty(navigator, "standalone", {get: () => true}));
  // Le serveur : une progression et sa révision. `retenir` : il a écrit, mais sa réponse traîne.
  const s = {parcours: null, revision: 0, retenir: false, retenues: []};
  await c.route("**/*", async route => {
    const q = route.request(), u = new URL(q.url());
    if (u.hostname === "suivi.mathsgo.re" && u.pathname.startsWith("/api/")) {
      let corps = {};
      try { corps = JSON.parse(q.postData() || "{}"); } catch (_) {}
      const rendre = (o, status = 200) => route.fulfill({status, contentType: "application/json", headers: {"access-control-allow-origin": SITE}, body: JSON.stringify(o)}).catch(() => {});
      if (u.pathname.includes("eleve.php")) return rendre({ok: true, type: corps.code ? "espace" : "entree", code: CODE, prenom: "Lina", classe: "5e B", reglages: {}, billet: BILLET, cours: [],
        applis: [{cle: APPLI, nom: APPLI, description: "", url: `${SITE}/outils/calcul_mental/${PAGE}`, ancre: null, disponible: true}]});
      // (L'évaluation n'est pas encore lue : une réponse gardée dans l'onglet compte comme en attente.)
      if (u.pathname.includes("evaluation-calcul.php")) return route.abort().catch(() => {});
      if (u.pathname.includes("direct.php")) return rendre({ok: true, direct: false, evaluation: null, rythme: 60000});
      if (u.pathname.includes("parcours.php") && corps.parcours) {
        if (corps.base_revision !== s.revision) return rendre({ok: false, parcours: s.parcours, revision: s.revision}, 409);
        s.parcours = corps.parcours;
        s.revision += 1;
        const o = {ok: true, revision: s.revision};
        if (s.retenir) { s.retenir = false; await new Promise(ok => s.retenues.push(ok)); }
        return rendre(o);
      }
      return rendre({ok: true, existe: Boolean(s.parcours), version: 0, revision: s.revision, parcours: s.parcours, reglages: {}, prenom: "Lina", classe: "5e B"});
    }
    if (u.hostname === "suivi.mathsgo.re") {
      const r = await fetch(`http://127.0.0.1:${PORT}${u.pathname}${u.search}`);
      const h = Object.fromEntries(r.headers);
      delete h["content-encoding"]; delete h["content-length"]; delete h["transfer-encoding"];
      return route.fulfill({status: r.status, headers: h, body: Buffer.from(await r.arrayBuffer())}).catch(() => {});
    }
    if (u.hostname !== "mathsgo.re") return route.abort();
    const f = path.join(RACINE, u.pathname === "/" ? "index.html" : decodeURIComponent(u.pathname));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({status: 404, body: ""}).catch(() => {});
    return route.fulfill({status: 200, headers: {"access-control-allow-origin": "*"}, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f)}).catch(() => {});
  });
  const p = await c.newPage();
  p.erreurs = [];
  p.on("pageerror", e => p.erreurs.push(String(e)));
  p.serveur = s;
  await p.goto(ESPACE);
  await p.evaluate(() => localStorage.setItem("mathsgo-suivi-installer", JSON.stringify({reponse: "non", jour: "2026-12-01"})));
  return p;
}

// L'élève entre, ouvre l'appli, répond deux fois : la réponse du serveur à la
// première traîne, la seconde attend.
async function repondre(p, icone, {enJeu = false} = {}) {
  await p.fill("#code", CODE);
  await p.click("#valider");
  await p.click(`.porte[data-cle='${APPLI}']`);
  let ici = p;
  if (icone) ici = await (await p.waitForSelector(".fenetre-appli.prete iframe", {timeout: 25000})).contentFrame();
  else await p.waitForURL(/^https:\/\/mathsgo\.re\//);
  await ici.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code"), null, {timeout: 25000});
  await p.waitForTimeout(1500);
  const toucher = async motif => ici.evaluate(m => { const b = [...document.querySelectorAll("button")].find(x => x.getClientRects().length && new RegExp(m).test(x.innerText.trim())); if (b) b.click(); return Boolean(b); }, motif);
  for (const motif of APPLI === "defi-calcul" ? ["^Commencer"] : ["^Non, je commence", "conseillée", "^Je passe le test", "^C.est parti"]) { await toucher(motif); await p.waitForTimeout(700); }
  const passer = async () => {
    await ici.waitForFunction(() => { const b = document.getElementById("skip"); return b && b.getClientRects().length && !b.disabled; }, null, {timeout: 15000});
    // (Défi tables : « Passer » ne note rien, une réponse juste oui.)
    if (APPLI === "defi-tables") {
      await ici.evaluate(() => {
        // (La case à trouver n'a pas de chiffre : « 3 × ? = 6 ».)
        // (« 2 × 4 = ? », « 2 × ? = 8 », et aussi « 8 = 2 × ? » : la case à trouver n'a pas de chiffre.)
        const ecrit = document.getElementById("question-card").innerText.split(/\n\s*1\n\s*2\n/)[0].replace(/[^\d×÷=]/g, "");
        const [gauche, droite] = ecrit.split("="), calcul = /[×÷]/.test(gauche) ? gauche : droite, c = calcul === gauche ? droite : gauche;
        const signe = calcul.includes("×") ? "×" : "÷", [a, b] = calcul.split(signe);
        const juste = signe === "×" ? (!a ? c / b : !b ? c / a : a * b) : (!a ? c * b : !b ? a / c : a / b);
        String(juste).split("").forEach(x => [...document.querySelectorAll("button")].find(y => y.getClientRects().length && y.innerText.trim() === x).click());
        document.getElementById("validate").click();
      });
      return;
    }
    await ici.evaluate(() => document.getElementById("skip").click());
  };
  p.serveur.retenir = true;
  await passer();
  for (let i = 0; i < 100 && !p.serveur.retenues.length; i += 1) {
    await p.waitForTimeout(100);
    if (i % 20 === 19) await ici.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => x.getClientRects().length && /^(Continuer|Suivant|Calcul suivant|J’ai compris|OK)/.test(x.innerText.trim())); if (b) b.click(); });
  }
  assert.equal(p.serveur.retenues.length, 1, "un envoi est en route");
  await ici.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => x.getClientRects().length && /^(Continuer|Suivant|Calcul suivant|J’ai compris|OK)/.test(x.innerText.trim())); if (b) b.click(); });
  await p.waitForTimeout(400);
  await passer();
  await p.waitForTimeout(100);
  if (!enJeu) {
    await ici.evaluate(() => (document.getElementById("game-menu") || document.getElementById("quit")).click());
    await p.waitForTimeout(300);
    await toucher("^(Oui|Arrêter|J.arrête|Quitter)");
    await p.waitForTimeout(300);
  }
  return ici;
}
const sortir = ici => ici.evaluate(() => document.querySelector("#suivi-repere .sortie").click());
const reculer = p => p.evaluate(() => { window.history.back(); }).catch(() => {});

// À la fin : l'écran du code, rien de l'élève, ni ici ni dans l'appli.
async function espaceFerme(p, quoi) {
  await p.waitForTimeout(3500);
  p.serveur.retenues.splice(0).forEach(ok => ok());
  if (!p.url().startsWith(ESPACE)) await p.goto(ESPACE);
  await p.waitForTimeout(700);
  assert.equal(await p.evaluate(() => sessionStorage.getItem("mathsgo-suivi-code")), null, `${quoi} : Mon espace garde le code de l'élève`);
  assert.ok(await p.isVisible("#ecran-code") && !(await p.isVisible("#ecran-espace")), `${quoi} : l'écran du code`);
  assert.equal(await p.$(".fenetre-appli:not([hidden])"), null);
}

(async () => {
  if (cp.spawnSync("php", ["-v"]).status !== 0) { console.log("Déconnexion pendant l'envoi : PHP absent sur ce poste — la recette n'est pas jouée ici."); return; }
  const php = cp.spawn("php", ["-S", `127.0.0.1:${PORT}`, "-t", path.join(RACINE, "_serveur", "public")], {stdio: "ignore", env: {...process.env, PHP_CLI_SERVER_WORKERS: "6"}});
  const rates = [];
  let nav = null;
  try {
    await new Promise(r => setTimeout(r, 700));
    nav = await playwright[WEBKIT ? "webkit" : "chromium"].launch();
    const cas = async (nom, {icone = false, enJeu = false, prof = false}, suite) => {
      if (process.env.CAS && !process.env.CAS.split(",").includes(nom)) return;
      const p = await ouvrirPage(nav, icone);
      try {
        if (prof) await p.evaluate(() => sessionStorage.setItem("mathsgo-suivi-jeton", "x"));
        const ici = await repondre(p, icone, {enJeu});
        await suite(p, ici);
        await espaceFerme(p, nom);
        assert.equal(p.erreurs.join(" | "), "");
        console.log(`${nom} : bon`);
      } catch (e) {
        rates.push(nom);
        console.log(`${nom} : RATÉ — ${e.message.split("\n")[0]}`);
      }
      await p.context().close();
    };
    const attendAuDepart = async (p, ici) => { await p.waitForTimeout(150); assert.equal(await ici.evaluate(() => window.mathsgoDepartEnCours), true, "la page finit son envoi"); };
    // La fin d'attente d'une évaluation : la réponse gardée arrive, la page part toute seule.
    const parMinuteur = async (p, ici) => {
      await ici.evaluate(([cle, code]) => sessionStorage.setItem(cle, JSON.stringify({code, passage: 77, file: [{numero: 1}]})), [FILE_EVALUATION, CODE]);
      await sortir(ici);
      await ici.waitForSelector("#sortie-attente:visible");
      await ici.evaluate(cle => sessionStorage.removeItem(cle), FILE_EVALUATION);
      await ici.waitForFunction(() => window.mathsgoDepartEnCours, null, {timeout: 5000, polling: 20});
      await p.waitForTimeout(150);
    };
    await cas("precedent", {}, async (p, ici) => { await sortir(ici); await attendAuDepart(p, ici); await reculer(p); });
    await cas("aussitot", {}, (p, ici) => ici.evaluate(() => { document.querySelector("#suivi-repere .sortie").click(); window.history.back(); }));
    await cas("deux-fois", {}, async (p, ici) => { await sortir(ici); await attendAuDepart(p, ici); await reculer(p); await p.waitForTimeout(30); await reculer(p); });
    await cas("en-jeu", {enJeu: true}, async (p, ici) => { await sortir(ici); await attendAuDepart(p, ici); await reculer(p); });
    await cas("recharger", {}, async (p, ici) => { await sortir(ici); await attendAuDepart(p, ici); await p.reload({waitUntil: "commit"}).catch(() => {}); });
    await cas("lien", {}, async (p, ici) => { await sortir(ici); await attendAuDepart(p, ici); await ici.evaluate(() => document.getElementById("lien-retour").click()); });
    // (Le temps d'un appui long. Deux étapes en arrière : l'appli, puis Mon espace.)
    const parLaListe = async (p, ici) => { await sortir(ici); await p.waitForTimeout(600); await ici.evaluate(() => window.history.go(-2)).catch(() => {}); };
    // (Safari range à part la mémoire d'un cadre venu d'une autre adresse : oublier.php n'y peut rien,
    // et l'espace se rouvre encore par la liste. Chrome, Edge et Android : réglé.)
    if (!WEBKIT) await cas("liste", {}, parLaListe);
    await cas("icone-recharger", {icone: true}, async (p, ici) => { await sortir(ici); await attendAuDepart(p, ici); await p.reload().catch(() => {});
      // (Safari : la page qui meurt sous le rechargement perd ses scripts et le dit. La neuve, elle, est surveillée.)
      p.erreurs = p.erreurs.filter(e => !/MathsGoCodeEnCases/.test(e)); });
    if (!WEBKIT) await cas("prof", {prof: true}, async (p, ici) => { await parLaListe(p, ici); await p.waitForTimeout(2500); assert.equal(await p.evaluate(() => sessionStorage.getItem("mathsgo-suivi-jeton")), "x"); });
    await cas("patient", {}, async (p, ici) => { await sortir(ici); await p.waitForURL(ESPACE, {timeout: 6000}); await p.waitForTimeout(500); await reculer(p); });
    await cas("icone", {icone: true}, async (p, ici) => { await sortir(ici); await attendAuDepart(p, ici); await reculer(p); });
    if (APPLI === "defi-calcul") {
      await cas("minuteur", {icone: true}, async (p, ici) => { await parMinuteur(p, ici); await reculer(p); });
      await cas("navigateur-minuteur", {}, async (p, ici) => { await parMinuteur(p, ici); await reculer(p); });
    }
  } finally { if (nav) await nav.close(); php.kill(); }
  if (rates.length) { console.log(`Ratés : ${rates.join(", ")}`); process.exit(1); }
  console.log("Déconnexion pendant l'envoi : l'espace de l'élève ne se rouvre jamais.");
})().catch(e => { console.error(e); process.exit(1); });
