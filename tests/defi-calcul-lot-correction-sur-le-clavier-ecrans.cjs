// Recette des écrans du lot « correction sur le clavier » (planches B6 et
// B5b, validées par Gwenaël le 19/12/2026). La vraie page, un élève
// connecté par code.
//
//   node tests/defi-calcul-lot-correction-sur-le-clavier-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-correction-sur-le-clavier-ecrans.cjs
//   SORTIE=captures/ … : les captures. SEULEMENT=… : un seul cas.
//
// Ce qui est vérifié : au téléphone, une correction qui mordrait sur le
// clavier se pose dessus (le clavier pâlit), sans cacher le calcul ; quand
// elle tient dans sa place (390 × 844), rien ne change ; à l'ordinateur,
// « Nouveau : … » s'écrit en petit dans la place du « Bravo » (plus de
// bulle orange), reste pendant la frappe, et la correction le remplace ;
// au téléphone, plus de bulle du tout ; A3-2 et A3-3 : la consigne
// « 607, c'est 60 dizaines et 7 unités. J'enlève 4 dizaines. » en vert dans
// le schéma.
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
const nouveaute = (p, cle, quoi) => p.evaluate(([m, n, q]) => window.__MATHSGO_DEFI_CALCUL_TEST__.nouveaute(m, n, q, "aucun"), [...cle.split("-").map((x, i) => i ? +x : x), quoi]);
const etat = p => p.evaluate(() => {
  const r = e => { const b = e.getBoundingClientRect(); return {haut: Math.round(b.top), bas: Math.round(b.bottom), gauche: Math.round(b.left), droite: Math.round(b.right)}; };
  const bulle = document.getElementById("answer-feedback");
  const pave = document.querySelector("#question-card > .keypad");
  return {
    sur: document.getElementById("question-card").classList.contains("correction-sur-pave"),
    annonce: document.getElementById("annonce").hidden ? "" : document.getElementById("annonce").textContent,
    texte: bulle.textContent, classe: bulle.className,
    bulle: r(bulle), pave: r(pave), calcul: r(document.getElementById("expression")),
    opacite: Number(getComputedStyle(pave).opacity),
    police: parseFloat(getComputedStyle(bulle).fontSize)
  };
});

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright[process.env.NAVIGATEUR === "webkit" ? "webkit" : "chromium"].launch();

  // Planche B6 : 320 × 568 (jusqu'à 24 px sur le clavier et 16 px sur le
  // calcul avant le lot), 360 × 640, 390 × 664.
  for (const [largeur, hauteur] of [[320, 568], [360, 640], [390, 664]]) {
    for (const [cle, texte] of [["F9-2", "3/10 + 6/5 = □/10"], ["D1-1", "3 + 4/10 = □"]]) {
      await cas(`téléphone ${largeur} × ${hauteur}, ${cle} : la correction se pose sur le clavier pâli`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        assert.ok(await poser(p, cle, texte, "image"), "calcul posé");
        await pause(p, 600);
                await toucher(p, "1");
        await valider(p);
        await pause(p, 200);
        const m = await etat(p);
        await photo(p, `tel-${largeur}x${hauteur}-${cle}-correction`);
        assert.match(espaces(m.texte), /Bonne réponse/, "la correction est écrite");
        assert.ok(m.sur, "la correction est posée sur le clavier");
        assert.ok(m.opacite < .3, `le clavier pâlit : ${m.opacite}`);
        assert.ok(m.bulle.haut >= m.pave.haut && m.bulle.bas <= m.pave.bas, `la correction est dans le clavier : ${JSON.stringify(m.bulle)} / ${JSON.stringify(m.pave)}`);
        assert.ok(m.bulle.haut >= m.calcul.bas, "le calcul n'est pas caché");
        assert.ok(m.bulle.gauche >= m.pave.gauche && m.bulle.droite <= m.pave.droite, "la correction ne dépasse pas sur les côtés");
        // Rien ne change de place : sans la correction posée, le calcul et le
        // clavier sont au même endroit.
        await p.evaluate(() => document.getElementById("question-card").classList.remove("correction-sur-pave"));
        const sans = await etat(p);
        assert.deepEqual([sans.calcul, sans.pave], [m.calcul, m.pave], "rien ne bouge");
        await p.evaluate(() => document.getElementById("question-card").classList.add("correction-sur-pave"));
        await tient(p, "correction");
        const dessus = await p.evaluate(() => { const r = document.getElementById("validate").getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return Boolean(e && e.closest("#validate")); });
        assert.ok(dessus, "« Suivant » se touche");
        // (« Suivant » attend que la correction ait pu être lue.)
        await pause(p, 3000);
        await valider(p);
        await pause(p, 300);
        const apres = await etat(p);
        assert.equal(apres.sur, false, "le calcul suivant : le clavier revient");
        assert.ok(apres.opacite > .9, "le clavier n'est plus pâle");
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
  }

  await cas("téléphone 390 × 844 : la correction tient dans sa place, rien ne change", async () => {
    const {ctx, p, erreurs} = await ouvrir(nav, base, 390, 844);
    assert.ok(await poser(p, "F9-2", "3/10 + 6/5 = □/10", "image"), "calcul posé");
    await pause(p, 600);
    await toucher(p, "1");
    await valider(p);
    await pause(p, 200);
    const m = await etat(p);
    await photo(p, "tel-390x844-F9-2-correction");
    assert.match(espaces(m.texte), /Bonne réponse/);
    assert.equal(m.sur, false, "pas posée sur le clavier");
    assert.ok(m.bulle.bas <= m.pave.haut, "la correction est au-dessus du clavier");
    assert.ok(m.opacite > .9, "le clavier garde sa couleur");
    assert.deepEqual(erreurs, []);
    await ctx.close();
  });

  // Planche B5b : à l'ordinateur, l'annonce dans la place du « Bravo ».
  for (const [largeur, hauteur] of [[1366, 657], [1280, 800]]) {
    await cas(`ordinateur ${largeur} × ${hauteur} : « Nouveau : … » en petit dans la place du « Bravo »`, async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await nouveaute(p, "F9-2", "trop de parts"), "l'écriture nouvelle est posée");
      await pause(p, 600);
      const m = await etat(p);
      await photo(p, `ordi-${largeur}x${hauteur}-F9-2-annonce`);
      assert.equal(m.annonce, "", "plus de bulle orange au-dessus du calcul");
      assert.match(espaces(m.texte), /^Nouveau : trop de parts/, "l'annonce est dans la place du Bravo");
      assert.match(m.classe, /dc-annonce-petite/);
      assert.ok(m.bulle.haut >= m.calcul.bas, "sous le calcul");
      const ex = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.exempleAffiche());
      assert.match(espaces(ex.annonce), /^Nouveau : trop de parts/, "le crochet de test lit l'annonce");
      await toucher(p, "1");
      const t = await etat(p);
      assert.match(espaces(t.texte), /^Nouveau : trop de parts/, "l'annonce reste pendant la frappe");
      await valider(p);
      await pause(p, 200);
      const f = await etat(p);
      await photo(p, `ordi-${largeur}x${hauteur}-F9-2-correction`);
      assert.match(f.classe, /is-wrong/, `la correction remplace l’annonce : ${f.texte}`);
      assert.doesNotMatch(f.texte, /Nouveau/);
      assert.equal(f.sur, false, "à l'ordinateur, le clavier ne pâlit pas");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }

  // Choix de Gwenaël du 19/12 (après la planche B9) : au téléphone, plus
  // de bulle « Nouveau : … » ; A3-2 et A3-3 : la consigne en vert dans le
  // schéma, sur tous les écrans.
  await cas("téléphone 390 × 664 : plus de bulle « Nouveau : … »", async () => {
    const {ctx, p, erreurs} = await ouvrir(nav, base, 390, 664);
    assert.ok(await nouveaute(p, "F9-2", "trop de parts"), "l'écriture nouvelle est posée");
    await pause(p, 600);
    const m = await etat(p);
    await photo(p, "tel-390x664-F9-2-annonce");
    assert.equal(m.annonce, "", "pas de bulle au-dessus du calcul");
    assert.equal(m.texte, "", "rien dans la place du Bravo");
    assert.deepEqual(erreurs, []);
    await ctx.close();
  });
  for (const [largeur, hauteur] of [[390, 664], [320, 568], [1366, 657]]) {
    for (const cle of ["A3-2", "A3-3"]) {
      await cas(`${largeur} × ${hauteur}, ${cle} : « …, c'est … J'enlève … » en vert dans le schéma`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        assert.ok(await nouveaute(p, cle, "enlève"), "le calcul est posé");
        await pause(p, 600);
        const m = await etat(p);
        const c = await p.evaluate(() => { const e = document.querySelector("#aide > p.consigne:first-child"); const s = document.querySelector("#aide > svg"); return e ? {texte: e.textContent, couleur: getComputedStyle(e).color, dessus: e.getBoundingClientRect().bottom <= s.getBoundingClientRect().top + 1} : null; });
        await photo(p, `${largeur}x${hauteur}-${cle}-consigne`);
        assert.ok(c, "la consigne est en haut du schéma");
        assert.match(espaces(c.texte), /^[\d ]+, c’est .* J’enlève \d+ (dizaines?|centaines?)\.$/, c.texte);
        assert.ok(c.dessus, "au-dessus du dessin");
        assert.equal(m.annonce, "", "plus de bulle");
        assert.equal(m.texte, "", "rien dans la place du Bravo");
        await tient(p, cle);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
  }

  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
