// Solèy, étape 6 et mesures par niveau (23/12/2026) : le tour complet, sur une
// copie du VRAI serveur (PHP, SQLite jetable) et les VRAIES pages du jeu, au
// téléphone (390 × 844) :
//  1. un visiteur propose son niveau (sans nom) ; le même une 2e fois : refusé ;
//  2. une élève à code joue (pièces posées et temps rangés, figés après la
//     victoire), propose un niveau depuis l'atelier, avec un pseudo et un titre écrits par elle ;
//  3. le professeur voit les deux dans sa boîte, accepte l'un, refuse l'autre
//     (deux touchers), et lit le tableau des niveaux, sans prénom ;
//  4. le niveau accepté est sous l'eau (sous-marin) et se joue ;
//  5. serveur muet : le monde sous-marin s'ouvre, vide ; pas de bouton « Proposer ».
// Hors CI (il faut php) :  node tests/soley-niveaux-eleves-ecrans.cjs
// Captures : SORTIE=<dossier> ; CHROMIUM_EXECUTABLE_PATH pour un Chrome à soi.
"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");
const RACINE = path.join(__dirname, "..");
const SORTIE = process.env.SORTIE || "";
if (SORTIE) fs.mkdirSync(SORTIE, {recursive: true});
const SITE = "https://mathsgo.re/outils/club_maths/";
const MOTDEPASSE = "motdepasse-de-test-2026";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const portLibre = () => new Promise(r => { const t = require("node:net").createServer(); t.listen(0, "127.0.0.1", () => { const n = t.address().port; t.close(() => r(n)); }); });

async function demarrer() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-test-soley6-"));
  fs.cpSync(path.join(RACINE, "_serveur/public"), dossier, {recursive: true});
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${dossier}/test.sqlite'], 'origines' => ['https://mathsgo.re'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG', 'records_depuis' => '2026-01-01T00:00:00.000000Z'];\n`);
  const port = await portLibre();
  const php = cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], {stdio: "ignore", env: {...process.env, PHP_CLI_SERVER_WORKERS: "4"}});
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i += 1) { try { await fetch(url + "/api/eleve.php", {method: "POST", body: "{}"}); break; } catch (_) { await new Promise(r => setTimeout(r, 200)); } }
  const api = async (corps, jeton) => (await fetch(url + "/api/prof.php", {method: "POST", headers: Object.assign({"Content-Type": "application/json"}, jeton ? {Authorization: `Bearer ${jeton}`} : {}), body: JSON.stringify(corps)})).json();
  await fetch(url + "/installer.php", {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({jeton: "JETON-DE-TEST-ASSEZ-LONG", identifiant: "gwenael", motdepasse: MOTDEPASSE})});
  const {jeton} = await api({action: "connexion", identifiant: "gwenael", motdepasse: MOTDEPASSE});
  const classe = (await api({action: "classes.creer", libelle: "405", applis: ["soley"]}, jeton)).id;
  const [eleve, ami] = (await api({action: "eleves.ajouter", classe_id: classe, nombre: 2}, jeton)).eleves;
  await api({action: "eleves.nommer", eleve_id: eleve.id, prenom: "Léa", initiale: ""}, jeton);
  return {url, jeton, code: eleve.code, codeAmi: ami.code, arreter: () => php.kill()};
}

(async () => {
  if (cp.spawnSync("php", ["-v"]).status !== 0) { console.log("Solèy, niveaux des élèves : PHP absent, la recette n'est pas jouée ici."); return; }
  const s = await demarrer();
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const erreurs = [];
  // Une fenêtre : le site servi du dépôt, le suivi envoyé au serveur d'ici.
  const fenetre = async (nom, {muet = false, depart = null, donnees = null, viewport = {width: 390, height: 844}} = {}) => {
    const ctx = await nav.newContext({viewport, deviceScaleFactor: SORTIE ? 2 : 1});
    await ctx.route("https://mathsgo.re/**", async route => {
      const f = path.join(RACINE, decodeURIComponent(new URL(route.request().url()).pathname));
      if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { await route.fulfill({status: 404, body: ""}); return; }
      await route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f)});
    });
    await ctx.route("https://suivi.mathsgo.re/**", async route => {
      const q = route.request();
      if (muet) { await route.abort(); return; }
      if (q.method() === "OPTIONS") { await route.fulfill({status: 204, headers: {"access-control-allow-origin": "*", "access-control-allow-headers": "content-type"}}); return; }
      const r = await fetch(s.url + new URL(q.url()).pathname, {method: q.method(), headers: {"Content-Type": "application/json", Origin: "https://mathsgo.re"}, body: q.postData() || undefined});
      await route.fulfill({status: r.status, body: Buffer.from(await r.arrayBuffer()), headers: {"content-type": r.headers.get("content-type") || "", "access-control-allow-origin": "*"}});
    });
    if (depart) await ctx.addInitScript(depart, donnees);
    const page = await ctx.newPage();
    page.on("pageerror", e => erreurs.push(`${nom} : ${e.message}`));
    return page;
  };
  const photo = (page, nom) => SORTIE ? page.screenshot({path: path.join(SORTIE, nom + ".png")}) : null;
  const plateau = roche => ({brouillon: {v: 1, t: "La cascade endormie", a: "", d: 0, e: 1, w: "lagon", c: 7, r: 5, s: [[0, 2, 1]], m: [[3, 0, 1, 2], [3, 4, 1, 2]],
    b: ["s2102", "b10"], p: [[0, 3, 2]], k: [[4, 2], roche], i: 3}, signe: {anonyme: true, nom: 10, adj: 0, estimation: 1}, niveaux: [], v: 1});
  const proposer = async page => {
    await page.click("#eltabpartager");
    await page.waitForFunction(() => !document.getElementById("elproposer").hidden && !document.getElementById("elproposer").disabled, null, {timeout: 30000});
  };
  const visiteur = d => { if (localStorage.getItem("soley-save-v5")) return; localStorage.setItem("soley-save-v5", JSON.stringify(d.save)); localStorage.setItem("soley-mes-niveaux", JSON.stringify(d.niveaux)); };
  try {
    let page = await fenetre("mesure");
    await page.goto(SITE + "soley.html");
    const save = await page.evaluate(() => { const o = {done: {}, fruits: {}, pieces: {}, cours: {}}; idxMonde("lagon").forEach(i => { o.done[lvId(i)] = true; }); return o; });
    await page.context().close();

    // 1. Le visiteur.
    page = await fenetre("visiteur", {depart: visiteur, donnees: {save, niveaux: plateau([6, 0])}});
    await page.goto(SITE + "soley-atelier-eleve.html");
    await proposer(page);
    await photo(page, "1-visiteur");
    await page.click("#elproposer");
    await page.waitForFunction(() => /Ton niveau est envoyé/i.test(document.getElementById("elalerte").textContent), null, {timeout: 10000});
    const premier = await page.innerText("#elalerte");
    await page.waitForFunction(() => !document.getElementById("elproposer").disabled);
    await page.click("#elproposer");
    await page.waitForFunction(avant => document.getElementById("elalerte").textContent && document.getElementById("elalerte").innerText !== avant, premier, {timeout: 10000});
    await page.context().close();

    // 2. L'élève : le travail compté, puis l'atelier.
    page = await fenetre("élève", {depart: code => { if (sessionStorage.getItem("recette")) return; sessionStorage.setItem("recette", "1"); sessionStorage.setItem("mathsgo-suivi-code", code); sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now())); }, donnees: s.code});
    await page.goto(SITE + "soley.html");
    await page.waitForFunction(() => typeof SUIVI !== "undefined" && SUIVI && SUIVI.eleveConnu(), null, {timeout: 15000});
    await page.waitForTimeout(800);
    const travail = () => page.evaluate(() => { const k = Object.keys(localStorage).find(c => c.startsWith("mathsgo-soley-parcours:")); return JSON.parse(localStorage.getItem(k)).n.lg02; });
    await page.evaluate(() => openLevel(1));
    await page.waitForTimeout(1300);
    await page.evaluate(() => { const [t, x, y] = LV[1].sol[0]; poserPiece(x, y, t); });
    await page.click("#backlv");
    let n = await travail();
    assert.ok(n.e === 1 && n.t >= 1 && !n.r, `niveau quitté : une pièce, une seconde (${JSON.stringify(n)})`);
    await page.evaluate(() => { openLevel(1); LV[1].sol.forEach(([t, x, y]) => poserPiece(x, y, t)); });
    await page.waitForFunction(() => save.done[lvId(1)]);
    n = await travail();
    const cout = [n.e, n.t];
    assert.ok(n.r && n.e >= 3, `à la victoire : tout est compté (${JSON.stringify(n)})`);
    await page.evaluate(() => { openLevel(1); const [t, x, y] = LV[1].sol[0]; poserPiece(x, y, t); });
    await page.waitForTimeout(1200);
    await page.evaluate(() => show("home"));
    n = await travail();
    assert.deepEqual([n.e, n.t], cout, "rejouer ne change plus rien");
    // Le temps des fruits : un niveau gagné sans tous les fruits se compte à part.
    const lire = cle => page.evaluate(c => { const k = Object.keys(localStorage).find(x => x.startsWith("mathsgo-soley-parcours:")); return JSON.parse(localStorage.getItem(k)).n[SUIVI_ID(c)]; }, cle);
    await page.evaluate(() => { window.SUIVI_ID = c => window.MathsGoSoleyParcours.idDuNiveau(c); });
    const [sansFruit, avec] = await page.evaluate(() => {
      const i = LV.findIndex(l => l.w === "lagon" && l.fruits.length && !save.done[lvId(LV.indexOf(l))]);
      return [i, lvId(i)];
    });
    await page.evaluate(i => { openLevel(i); window.vraisFruits = LV[i].fruits; startCelebration({fruits: new Set(), segs: []}); }, sansFruit);
    await page.waitForSelector("#winov.show", {timeout: 15000});
    await page.waitForTimeout(1500);
    n = await lire(avec);
    assert.deepEqual([n.f, n.s, n.g], [0, 0, undefined], `gagné sans fruits : la suite part de zéro (${JSON.stringify(n)})`);
    await page.evaluate(() => document.getElementById("staybtn").click());
    await page.waitForTimeout(1200);
    await page.evaluate(() => { const [t, x, y] = LV[cur].sol[0]; poserPiece(x, y, t); show("home"); });
    n = await lire(avec);
    assert.ok(n.g === 1 && n.s >= 1 && n.s <= 2, `il reste sur le niveau : le temps repart, sans l'écran de victoire (${JSON.stringify(n)})`);
    await page.evaluate(i => { openLevel(i); startCelebration({fruits: new Set(LV[i].fruits.map(String)), segs: []}); clearCeleb(); openLevel(i); }, sansFruit);
    const fige = await lire(avec);
    await page.waitForTimeout(1200);
    await page.evaluate(() => show("home"));
    n = await lire(avec);
    assert.deepEqual([n.f > 0, n.g, n.s], [true, fige.g, fige.s], "tous les fruits : figé");
    await page.evaluate(() => { idxMonde("lagon").forEach(i => SUIVI.noter("victoire", lvId(i), {fruits: 0, pieces: 3})); rechargerSauvegarde(); });
    await page.waitForTimeout(1500);
    await page.click("#hometotsub");
    await page.click("#homecreer");
    await page.waitForFunction(() => document.getElementById("eltabpartager"));
    const espace = plateau([6, 4]);   // un univers inventé : le serveur l'accepte (format 3)
    espace.brouillon.w = "espace";
    await page.evaluate(d => localStorage.setItem("soley-mes-niveaux:" + JSON.parse(sessionStorage.getItem("soley-atelier-eleve")).case, JSON.stringify(d)), espace);
    await page.reload();
    await page.click("#eltabpartager");
    await page.waitForSelector("#ellibre", {state: "visible", timeout: 30000});
    assert.equal(await page.locator("#elpseudobloc").isVisible(), false, "sous un code, aucun prénom à taper");
    assert.equal(await page.locator("#eltitrelistes").isVisible(), false);
    await page.fill("#elpseudolibre", "Tikaf 974");
    await page.fill("#eltitrelibre", "Le piège <b>à rayons");
    await page.press("#eltitrelibre", "Tab");
    assert.equal(await page.inputValue("#eltitrelibre"), "Le piège bà rayons", "les signes interdits ne se tapent pas");
    await page.fill("#eltitrelibre", "Le piège à rayons");
    await page.press("#eltitrelibre", "Tab");
    await page.waitForFunction(() => !document.getElementById("elproposer").disabled);
    await photo(page, "2-eleve");
    await page.click("#elproposer");
    await page.waitForURL(/soley\.html/);
    await page.waitForFunction(() => /Le piège à rayons/.test(document.querySelector("#eaux.active .miens:not([hidden])")?.textContent || ""), null, {timeout: 15000});
    await photo(page, "2b-mes-niveaux");
    assert.equal(await page.locator("#homecoin .libre").count(), 9, "neuf places libres");

    // 3. Le professeur.
    const prof = await fenetre("prof", {viewport: {width: 1366, height: 768}, depart: j => sessionStorage.setItem("mathsgo-suivi-jeton", j), donnees: s.jeton});
    await prof.goto(s.url + "/prof/index.php");
    await prof.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 1, null, {timeout: 30000});
    await prof.evaluate(() => document.querySelector('#choix-appli [data-appli="soley"]').click());
    await prof.waitForSelector("#soley-boite .soley-niveau");
    assert.match(await prof.innerText("#soley-boite"), /De tes classes · 1[\s\S]*Le piège à rayons[\s\S]*Pseudo : Tikaf 974[\s\S]*Envoyé par Léa, 405[\s\S]*D’internet · 1 sur 50[\s\S]*anonyme/);
    assert.match(await prof.locator("#soley-boite a").first().getAttribute("href"), /^https:\/\/mathsgo\.re\/outils\/club_maths\/soley-atelier-eleve\.html#n=[\w-]+$/);
    await photo(prof, "3-boite");
    const ligne = texte => prof.locator(".soley-niveau", {hasText: texte});
    await ligne("anonyme").getByRole("button", {name: /Refuser/}).click();
    assert.equal(await prof.locator(".soley-niveau").count(), 2, "un seul toucher ne refuse pas");
    await ligne("anonyme").getByRole("button", {name: "Sûr ?"}).click();
    await prof.waitForFunction(() => document.querySelectorAll(".soley-niveau").length === 1);
    await ligne("Léa").getByRole("button", {name: /Accepter/}).click();
    await prof.waitForFunction(() => /Acceptés · 1/.test(document.getElementById("soley-boite").textContent));
    await prof.click("#soley-mesures summary");
    await prof.waitForSelector("table.soley-mesures");
    const tableau = await prof.innerText("#soley-mesures");
    assert.match(tableau, /1 élève a joué/);
    assert.doesNotMatch(tableau, /Léa/);
    await photo(prof, "4-mesures");
    await prof.click("#onglet-classe");
    assert.deepEqual(await prof.evaluate(() => [document.getElementById("soley-boite").hidden, document.getElementById("soley-boite-corps").textContent]), [true, ""], "ailleurs, plus rien");

    // 4. Sous le lagon, et il se joue.
    await page.reload();
    await page.waitForSelector("#homecoin .liste .niveau", {state: "attached", timeout: 15000});
    assert.match(await page.textContent("#homecoin .liste"), /ton niveau/, "son propre niveau n'est pas à essayer");
    await page.click("#plonger");
    await page.waitForSelector("#homecoin .liste .niveau", {timeout: 15000});
    await photo(page, "5-coin");
    await page.click("#homecoin .liste .niveau");
    await page.waitForURL(/soley-atelier-eleve\.html/);
    await page.waitForFunction(() => /Niveau de Tikaf 974/.test(document.getElementById("elbandeau").textContent));
    assert.match(await page.innerText("#pname"), /Le piège à rayons/);
    // Le lien copié, ouvert ailleurs : ni titre, ni pseudo.
    const ailleurs = await fenetre("lien copié");
    await ailleurs.goto(page.url());
    await ailleurs.waitForFunction(() => /Niveau anonyme/.test(document.getElementById("elbandeau").textContent));
    assert.doesNotMatch(await ailleurs.innerText("body"), /Tikaf|piège/);
    await ailleurs.context().close();

    // Le retour de l'atelier : sous l'eau, puis « Revenir à la surface » rend la carte.
    await page.click(".elretour:visible");
    await page.waitForSelector("#eaux.active", {timeout: 15000});
    await page.click("#remonter");
    assert.equal(await page.locator("#home.active").count(), 1);
    // Un camarade l'essaie, puis le gagne : l'auteure voit deux nombres.
    const ami = await fenetre("camarade", {depart: code => { if (sessionStorage.getItem("recette")) return; sessionStorage.setItem("recette", "1"); sessionStorage.setItem("mathsgo-suivi-code", code); sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now())); }, donnees: s.codeAmi});
    await ami.goto(SITE + "soley.html");
    await ami.waitForFunction(() => /1 niveau à essayer/.test(document.getElementById("plongermot").textContent), null, {timeout: 15000});
    // Fermé jusqu'au monde 2 (25/12/2026) : le toucher dit ce qu'il faut réussir ; le lagon réussi, il s'ouvre.
    assert.equal(await ami.locator("#hometotsub").isVisible(), false, "début du jeu : pas de sous-marin en haut");
    await ami.click("#plonger");
    assert.equal(await ami.locator("#eaux.active").count(), 0, "début du jeu : on ne plonge pas");
    assert.match(await ami.innerText("#plonger .wcond"), /Le lagon/);
    await ami.evaluate(() => { idxMonde("lagon").forEach(i => SUIVI.noter("victoire", lvId(i), {fruits: 0, pieces: 3})); rechargerSauvegarde(); });
    await ami.waitForSelector("#hometotsub", {state: "visible"});
    assert.equal(await ami.locator("#plonger .wcond").isVisible(), false);
    await ami.click("#plonger");
    const compte = () => ami.evaluate(async code => (await (await fetch("https://suivi.mathsgo.re/api/niveaux.php", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({action: "miens", code})})).json()).niveaux.map(n => [n.essais, n.reussites]), s.code);
    await ami.click("#homecoin .liste .niveau");
    await ami.waitForURL(/soley-atelier-eleve\.html/);
    await ami.waitForTimeout(700);
    assert.deepEqual(await compte(), [[1, 0]], "essayé");
    // Le réseau coupe à la victoire : elle est gardée, et redite à la prochaine entrée.
    const coupure = r => /"reussi":true/.test(r.request().postData() || "") ? r.abort() : r.fallback();
    await ami.route("https://suivi.mathsgo.re/api/niveaux.php", coupure);
    await ami.evaluate(() => LV[cur].sol.forEach(([t, x, y]) => poserPiece(x, y, t)));
    await ami.waitForSelector("#winov.show", {timeout: 15000});
    await ami.waitForTimeout(700);
    assert.deepEqual(await compte(), [[1, 0]], "coupé : pas encore dit");
    await ami.unroute("https://suivi.mathsgo.re/api/niveaux.php", coupure);
    await ami.goto(SITE + "soley.html");
    await ami.waitForFunction(() => document.querySelector("#homecoin .niveau.fait .coche"), null, {timeout: 15000});
    assert.deepEqual(await compte(), [[1, 1]], "réussi");
    assert.equal(await ami.evaluate(() => Object.keys(localStorage).filter(c => c.startsWith("soley-reussites-a-dire")).length), 0);
    if (await ami.locator("#home.active").count()) await ami.click("#plonger");
    await ami.waitForTimeout(3000);
    await photo(ami, "6-camarade");
    // Tablette laissée dix minutes, puis l'atelier rechargé : rien ne se montre, le jeu demande qui est là.
    await ami.goto(SITE + "soley-atelier-eleve.html");
    await ami.waitForFunction(() => window.ATELIER_ELEVE);
    // Un geste dans l'atelier compte comme un geste.
    const geste = () => ami.evaluate(() => Number(sessionStorage.getItem("mathsgo-suivi-dernier-geste")));
    const avant = await geste();
    await ami.keyboard.press("Shift");
    assert.ok(await geste() > avant, "le geste est noté");
    await ami.clock.install({time: Date.now() + 11 * 60000});
    await ami.reload();
    await ami.waitForURL(/soley\.html/);
    await ami.waitForFunction(() => /toujours toi/.test(document.body.innerText), null, {timeout: 10000});
    await ami.context().close();
    await page.reload();
    await page.waitForFunction(() => /On a essayé ton niveau/.test(document.getElementById("plongermot").textContent), null, {timeout: 15000});
    await page.click("#plonger");
    await page.click('[data-o="miens"]');
    assert.match(await page.innerText("#homecoin .miens"), /1 élève l’a essayé, 1 a réussi/);
    await page.waitForTimeout(1000);
    await photo(page, "7-auteure");

    // 5. Le serveur ne répond pas.
    page = await fenetre("muet", {muet: true, depart: visiteur, donnees: {save, niveaux: plateau([6, 0])}});
    await page.goto(SITE + "soley.html");
    await page.waitForTimeout(1000);
    await page.click("#hometotsub");
    assert.equal(await page.locator("#homecoin .liste .niveau").count(), 0);
    assert.equal(await page.locator("#homecoin .vide").first().isVisible(), true, "serveur muet : la page s'ouvre quand même");
    assert.equal(await page.locator("#eaux .onglets").isVisible(), false, "sans code, pas de « Mes niveaux »");
    assert.equal(await page.locator("#homecreer").isVisible(), true);
    await page.click("#remonter");
    assert.equal(await page.locator("#plonger").isVisible(), true);
    await page.goto(SITE + "soley-atelier-eleve.html");
    await page.click("#eltabpartager");
    await page.waitForFunction(() => !document.getElementById("elcreer").disabled || document.getElementById("elmanque"), null, {timeout: 30000});
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#elproposer").isVisible(), false, "serveur muet : rien à proposer");
    assert.deepEqual(erreurs, []);
    console.log("Solèy, niveaux des élèves et mesures : tout est vert.");
  } finally { await nav.close(); s.arreter(); }
})().catch(e => { console.error(e); process.exit(1); });
