// Recette des écrans du lot « petits défauts d'écran » (vérif de nuit du
// 17/12/2026) et des racines d'un seul tenant (planche R1 validée par
// Gwenaël le 19/12/2026). La vraie page, un élève connecté par code.
//
//   node tests/defi-calcul-lot-petits-defauts-ecran-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-petits-defauts-ecran-ecrans.cjs
//   SORTIE=captures/ … : les captures. SEULEMENT=racine : un seul cas.
//
// Ce qui est vérifié : « = □ » ne reste jamais seul sur sa ligne (Q1-1,
// V1-1, 360 px) ; la case d'une étape de P3-2 ne rapetisse pas pendant la
// frappe ; une racine est d'un seul tenant (pas de « √ » de police dans le
// calcul ni dans le dessin ; X9-2 sans dessin : sa 1re étape n'a pas de racine) ; « 4√𝑥 » : le 𝑥 sur la ligne du 4 ; « (√a)² »
// ne se coupe pas en fin de ligne ; tablette debout, le glisse-nombres de
// « On te montre » se pose sous le calcul ; l'accueil sans code n'est plus
// réduit par la place gardée sous « Effacer mon historique » (planche A1).
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const SEULEMENT = process.env.SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

function servir() {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}
const pause = async (p, ms) => { await p.clock.runFor(ms); await p.waitForTimeout(30); };
async function ouvrir(nav, base, largeur, hauteur, {sansCode = null} = {}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  if (process.env.LENT && process.env.NAVIGATEUR !== "webkit") { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", {rate: +process.env.LENT}); }
  await p.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
  await p.addInitScript(sansCode => { try { if (sansCode) { if (!localStorage.getItem("mathsgo-defi-calcul-parcours")) localStorage.setItem("mathsgo-defi-calcul-parcours", sansCode); } else { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } } catch (e) {} window.open = () => null; }, sansCode);
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  // La page doit avoir fini de s'ouvrir (« Commencer » écrit) avant qu'on
  // pose un calcul : sur une machine lente, sinon, l'ouverture arrive après
  // et remplace le calcul posé par un autre.
  const prete = () => p.evaluate(() => /minutes|Continuer|Encore/.test((document.getElementById("carte-continuer") || {}).textContent || ""));
  for (let i = 0; i < 600 && !(await prete()); i += 1) await pause(p, 100);
  assert.ok(await prete(), "la page s'est ouverte");
  // L'horloge de la page s'arrête : seules les pauses de la recette la font
  // avancer. (Sinon, sur une machine lente, le temps réel passe pendant les
  // clics : après « Bravo », le calcul suivant arrive avant qu'on lise la bulle.)
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1000));
  await pause(p, 100);
  return {ctx, p, erreurs};
}
const pauseCourte = p => pause(p, 250);
const toucher = async (p, t) => {
  for (const c of String(t)) await p.click(`#play [data-key="${c === "-" ? "−" : c}"], #touches [data-key="${c === "-" ? "−" : c}"]`);
  await pause(p, 60);
};
const valider = async p => { await p.click("#validate"); await pauseCourte(p); };
// Une réponse écrite (« 8/3 », « 7√6 », « 5,5 ») : chaque morceau, puis Valider.
async function repondre(p, ecrite) { for (const morceau of String(ecrite).split(/[\/√]/)) { await toucher(p, morceau); await valider(p); } }
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); numero += 1; await p.screenshot({path: path.join(SORTIE, `${String(numero).padStart(2, "0")}-${nom}.png`)}); }
async function tient(p, quoi) {
  const large = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.equal(large, true, `${quoi} : pas de défilement de côté`);
}
const poser = (p, cle, texte, outil = "aucun") => p.evaluate(([m, n, t, o]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, o), [...cle.split("-").map((x, i) => i ? +x : x), texte, outil]);
let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
// Les lignes du calcul, telles qu'elles s'affichent (un rectangle par mot).
const lignesDuCalcul = p => p.evaluate(() => {
  const lignes = [];
  const w = document.createTreeWalker(document.querySelector("#expression"), NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 1 && !n.classList.contains("inline-answer")) continue;
    if (n.nodeType === 3 && (!n.textContent.trim() || n.parentElement.closest(".sr-only, .inline-answer"))) continue;
    const rects = n.nodeType === 3 ? (() => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()]; })() : [n.getBoundingClientRect()];
    const t = n.nodeType === 3 ? n.textContent.trim() : "□";
    for (const r of rects) {
      if (!r.width) continue;
      const milieu = r.top + r.height / 2;
      let l = lignes.find(x => Math.abs(x.y - milieu) < 14);
      if (!l) lignes.push(l = {y: milieu, t: []});
      l.t.push(t);
    }
  }
  return lignes.sort((a, b) => a.y - b.y).map(l => l.t.join(" ").replace(/\s+/g, " ").trim());
});
// Les « √ » de police encore visibles (hors lecteur d'écran et hors signe dessiné).
const racinesDePolice = p => p.evaluate(() => {
  const out = [];
  const w = document.createTreeWalker(document.querySelector("#play"), NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!n.textContent.includes("√")) continue;
    const e = n.parentElement;
    if (!e || e.closest(".sr-only, [hidden], .dc-rac-sig-t")) continue;
    if (!e.getClientRects().length) continue;
    out.push(n.textContent.trim());
  }
  return out;
});

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();

  console.log("téléphone (360 × 740)");
  for (const [cle, texte] of [["Q1-1", "𝑥² + 4𝑥 + 2 : Δ = □"], ["V1-1", "f(𝑥) = 𝑥² ; taux de variation entre −3 et −1 = □"]]) {
    await cas(`${cle} « ${texte} » : « = □ » jamais seul sur sa ligne`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, 360, 740);
      assert.equal(await poser(p, cle, texte), true, "posé");
      await pause(p, 400);
      const lignes = await lignesDuCalcul(p);
      await photo(p, `360-${cle}`);
      assert.ok(!lignes.some(l => /^=\s*□$/.test(l)), `lignes : ${JSON.stringify(lignes)}`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await cas("P3-2 « 300 = □ % de 2 000 » : la case de l'étape (200) garde sa largeur pendant la frappe", async () => {
    // (Relecture Codex du 19/12 : un calcul dont l'étape attend trois
    // chiffres, et la vraie classe de la case active, « est-active ».)
    const {ctx, p, erreurs} = await ouvrir(nav, base, 390, 664);
    assert.equal(await poser(p, "P3-2", "300 = □ % de 2 000", "image"), true, "posé");
    await pause(p, 400);
    const e = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.etapesDessin());
    assert.equal(String(e && e.reponses && e.reponses[0]), "200", "l'étape attend 200");
    const largeur = () => p.evaluate(() => { const c = document.querySelector("#play .inline-answer.est-active"); return c ? Math.round(c.getBoundingClientRect().width * 10) / 10 : 0; });
    const vues = [await largeur()];
    for (const k of "200") { await p.click(`#play [data-key="${k}"]`); await pause(p, 120); vues.push(await largeur()); }
    assert.ok(vues[0] > 0, "la case active est trouvée");
    assert.ok(vues.every(v => v === vues[0]), `largeurs : ${vues.join(" → ")}`);
    assert.deepEqual(erreurs, []);
    await ctx.close();
  });

  for (const [largeur, hauteur, appareil] of [[360, 740, "petit-tel"], [390, 664, "tel"], [768, 1024, "tablette"]]) {
    console.log(`${appareil} (${largeur} × ${hauteur}) : racines`);
    for (const [cle, texte] of [["X3", "√81 = □"], ["X9-1", "√12 × √3 = □"], ["X9-2", "√48 = □√□"], ["V1-2", "(4√𝑥)′ = □/√𝑥"], ["V1-4", "f(𝑥) = 4√𝑥 ; f ′(9) = □/□"]].map(([c, t]) => [c.includes("-") ? c : "X3-1", t])) {
      await cas(`racine ${cle} « ${texte} » : d'un seul tenant, calcul et dessin`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        assert.equal(await poser(p, cle, texte, cle === "X9-2" ? "aucun" : "image"), true, "posé");
        await pause(p, 600);
        await photo(p, `${appareil}-${cle}`);
        assert.deepEqual(await racinesDePolice(p), [], "aucun « √ » de police");
        assert.ok(await p.evaluate(() => document.querySelectorAll("#play .dc-rac, #play path.dc-rac-trait").length > 0), "le signe est dessiné");
        if (/4√𝑥/.test(texte)) {
          // Le 𝑥 sous la racine est posé sur la ligne du 4 (à 2 px près).
          const ecart = await p.evaluate(() => {
            const rac = document.querySelector("#expression .dc-rac");
            const sous = rac.querySelector(".dc-rac-sous");
            const r = document.createRange();
            const avant = rac.closest(".dc-soude") ? rac.closest(".dc-soude").firstChild : rac.previousSibling;
            r.selectNodeContents(avant);
            const a = [...r.getClientRects()].pop();
            r.selectNodeContents(sous);
            const b = [...r.getClientRects()].pop();
            return Math.abs(a.bottom - b.bottom);
          });
          assert.ok(ecart <= 3, `le 𝑥 sous la racine est à ${ecart} px de la ligne du 4`);
        }
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
  }

  await cas("tablette debout : le glisse-nombres de « On te montre » se pose sous le calcul", async () => {
    const {ctx, p, erreurs} = await ouvrir(nav, base, 768, 1024);
    assert.equal(await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.montrer("M3", 1)), true, "On te montre lancé");
    await pause(p, 3000);
    const m = await p.evaluate(() => { const e = document.querySelector("#expression").getBoundingClientRect(); const g = document.querySelector(".place-value-grid").getBoundingClientRect(); return {ecart: Math.round(g.top - e.bottom), haut: Math.round(g.height)}; });
    await photo(p, "tablette-M3-1-montre");
    assert.ok(m.ecart < 160, `entre le calcul et le tableau : ${m.ecart} px`);
    assert.ok(m.haut >= 200, `hauteur du tableau : ${m.haut} px`);
    assert.deepEqual(erreurs, []);
    await ctx.close();
  });

  // Planche A1 (choix de Gwenaël du 19/12) : plus de place gardée sous
  // « Effacer mon historique » ; la question s'ouvre par-dessus le bas.
  const avecHistorique = JSON.stringify(P.appliquerTentative(P.creerParcours(), {module: "A1", niveau: 1, reponses: Array.from({length: 12}, () => ({juste: true, ms: 1500}))}, {carte: CORE.carte(), seance: false, source: 7}).parcours);
  for (const [largeur, hauteur, appareil, minimum] of [[1366, 768, "ordinateur", .8], [768, 1024, "tablette", 1], [390, 664, "tel", 1]]) {
    await cas(`${appareil} : l'accueil sans code n'est pas réduit par la question « Effacer » ; elle s'ouvre et se referme`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {sansCode: avecHistorique});
      assert.ok(await p.isVisible("#acc-effacer"), "« Effacer mon historique » est proposé");
      const echelle = await p.evaluate(() => Number(getComputedStyle(document.documentElement).getPropertyValue("--echelle")) || 1);
      assert.ok(echelle >= minimum, `échelle de l'accueil : ${echelle}`);
      const pied = await p.evaluate(() => Math.round(document.getElementById("acc-pied").getBoundingClientRect().height));
      assert.ok(pied <= 60, `hauteur du bas de l'accueil : ${pied} px`);
      await photo(p, `${appareil}-accueil`);
      await p.click("#acc-effacer");
      await pause(p, 200);
      assert.ok(await p.isVisible("#acc-confirm-oui"), "la question est ouverte");
      const dessus = await p.evaluate(() => { const r = document.getElementById("acc-confirm-non").getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return Boolean(e && e.closest("#acc-confirm")); });
      assert.ok(dessus, "« Garder » se touche (rien par-dessus)");
      await photo(p, `${appareil}-accueil-question`);
      await p.click("#acc-confirm-non");
      await pause(p, 200);
      assert.equal(await p.isVisible("#acc-confirm-oui"), false, "« Garder » referme la question");
      assert.ok(await p.isVisible("#acc-effacer"), "le lien revient");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }

  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
