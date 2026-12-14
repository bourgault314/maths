// Recette des écrans du lot A « la distributivité, question en bas » de Défi
// calcul (14/12/2026 ; planche 19, ligne 1, validée par Gwenaël). La vraie
// page, servie en local, un élève connecté par code (serveur simulé).
//
//   node tests/defi-calcul-lot-A-distributivite-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-A-distributivite-ecrans.cjs
//   Tailles : 360 × 740, 390 × 664, 390 × 844 (téléphones), 1440 × 900 (ordinateur).
//   SORTIE=captures/ … : les captures (la planche « après »).
//
// Au téléphone (390 × 664) et à l'ordinateur (1440 × 900), « Avec le dessin » :
//   pas-a-pas  Un chiffre × deux chiffres (M8-2), × 11, × 12, × 21, × 31
//              (M8-3), Un chiffre × 11 à 19 (M8-1), Quotient à deux chiffres
//              (M12-2) : une seule question en bas, celle de l'étape ; la
//              même écriture dans le dessin, en bleu ; les chiffres tapés
//              s'écrivent dans la case du dessin ; juste, la case passe au
//              vert et la question suivante arrive ; à la fin, tout est vert.
//              Jamais de « ? » dans le dessin, jamais de lignes sous lui ;
//   deux-fautes  deux fautes à la première question : la réponse s'écrit
//              dans le dessin sans vert, la question suivante arrive ;
//   direct     le résultat tapé dès la première question : juste ;
//   je-ne-sais-pas  à la première question : seulement cette étape est
//              donnée, sans vert (lot « Je ne sais pas, l'étape seule »).
// Le cadre tient entier à l'ordinateur ; rien ne sort sur le côté.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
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
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date("2026-12-14T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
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
  return {ctx, p, erreurs};
}
const taper = async (p, t) => { for (const c of String(t)) if (/[0-9]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 60); };
const valider = async p => { await p.click("#validate"); await pause(p, 250); };
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); numero += 1; await p.screenshot({path: path.join(SORTIE, `${String(numero).padStart(2, "0")}-${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
// Ce que montre l'écran : la question du bas, le dessin (ses textes), la case qui recopie.
const ecran = p => p.evaluate(() => {
  const svg = document.querySelector("#aide > svg");
  const textes = svg ? [...svg.querySelectorAll("text")].map(t => ({texte: t.textContent, classe: t.getAttribute("class") || "", fill: t.getAttribute("fill") || "", gras: t.getAttribute("font-weight") || ""})) : [];
  const miroir = svg ? svg.querySelector(".dc-miroir") : null;
  return {
    question: document.querySelector("#expression").textContent,
    lignes: document.querySelectorAll("#expression .lg").length,
    ecrit: document.querySelector("#question-card").classList.contains("ecrit"),
    textes,
    miroir: miroir ? miroir.textContent : null,
    bulle: document.querySelector("#answer-feedback").textContent
  };
});
const sansCase = t => espaces(t).replace(/ = □$/, "");

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  for (const [largeur, hauteur, appareil] of [[360, 740, "petit-tel"], [390, 664, "tel"], [390, 844, "tel-haut"], [1440, 900, "ordi"]]) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    const etoiles = [["M8", 2, 0], ["M8", 3, 2], ["M8", 3, 3], ["M8", 1, 0], ["M12", 2, 0]];
    for (const [id, n, rang] of etoiles) {
      await cas(`pas-a-pas ${id}-${n} (${rang})`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        const r = await p.evaluate(a => window.__MATHSGO_DEFI_CALCUL_TEST__.dessinEtapes(...a), [id, n, rang, 7]);
        assert.ok(r && r.etapes.length === 3, `${id}-${n} : trois questions`);
        await pause(p, 200);
        for (let k = 0; k < 3; k += 1) {
          const e = r.etapes[k];
          let vu = await ecran(p);
          assert.equal(vu.lignes, 0, "pas de lignes sous le dessin");
          assert.equal(vu.ecrit, false);
          assert.equal(espaces(vu.question).replace(/\s*$/, ""), sansCase(e.texte) + " =", `question ${k + 1} : « ${e.texte} »`);
          assert.ok(!vu.textes.some(t => t.texte.includes("?")), `question ${k + 1} : aucun « ? » dans le dessin`);
          assert.ok(vu.textes.some(t => espaces(t.texte).startsWith(sansCase(e.texte)) && t.fill === "#0755b8"), `question ${k + 1} : « ${sansCase(e.texte)} » en bleu dans le dessin`);
          assert.equal(vu.miroir, "", "la case du dessin, vide");
          if (k === 0) await photo(p, `${id}-${n}-${appareil}-depart`);
          // Les chiffres s'écrivent dans le dessin pendant la frappe.
          const reponse = String(e.reponse);
          await taper(p, reponse.slice(0, -1) || reponse);
          vu = await ecran(p);
          assert.equal(vu.miroir, reponse.slice(0, -1) || reponse, "la frappe recopiée dans le dessin");
          if (reponse.length > 1) {
            if (k === 0) await photo(p, `${id}-${n}-${appareil}-frappe`);
            await taper(p, reponse.slice(-1));
          }
          await valider(p);
          await tient(p, largeur, hauteur, `${id}-${n} question ${k + 1}`);
        }
        const fin = await ecran(p);
        assert.ok(!fin.textes.some(t => t.classe.includes("dc-miroir")), "à la fin, plus de case à remplir");
        assert.ok(fin.textes.some(t => espaces(t.texte) === espaces(String(r.reponse).replace(/\B(?=(\d{3})+(?!\d))/g, " ")) && t.fill === "#147447"), "le résultat en vert dans le dessin");
        assert.match(fin.bulle, /Bravo|Juste|juste/);
        await photo(p, `${id}-${n}-${appareil}-fin`);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
    await cas("deux-fautes à la première question", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      const r = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.dessinEtapes("M8", 2, 0, 7));
      await pause(p, 200);
      await taper(p, "5"); await valider(p);
      let vu = await ecran(p);
      assert.equal(espaces(vu.question).replace(/\s*$/, ""), sansCase(r.etapes[0].texte) + " = 5", "faux une fois : on reste");
      await photo(p, `deux-fautes-${appareil}-1`);
      await taper(p, "5"); await valider(p);
      vu = await ecran(p);
      assert.equal(espaces(vu.question).replace(/\s*$/, ""), sansCase(r.etapes[1].texte) + " =", "deux fois : la question suivante");
      const donnee = vu.textes.find(t => espaces(t.texte) === String(r.etapes[0].reponse));
      assert.ok(donnee && donnee.fill !== "#147447", "la réponse donnée, écrite sans vert");
      await photo(p, `deux-fautes-${appareil}-2`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas("direct : le résultat tapé dès la première question", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      const r = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.dessinEtapes("M8", 2, 0, 7));
      await pause(p, 200);
      await taper(p, r.reponse); await valider(p);
      const vu = await ecran(p);
      assert.match(vu.bulle, /Bravo|Juste|juste/);
      assert.ok(!vu.textes.some(t => t.texte.includes("?")));
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    // (Lot « Je ne sais pas, l'étape seule », 14/12 : à la première
    // question, seulement l'étape bloquée est donnée.)
    await cas("je-ne-sais-pas à la première question : l'étape seule", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      const r = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.dessinEtapes("M8", 2, 0, 7));
      await pause(p, 200);
      await p.click("#skip"); await pause(p, 400);
      const vu = await ecran(p);
      assert.equal(espaces(vu.question).replace(/\s*$/, ""), sansCase(r.etapes[1].texte) + " =", "la question suivante");
      const donnee = vu.textes.find(t => espaces(t.texte) === String(r.etapes[0].reponse));
      assert.ok(donnee && donnee.fill !== "#147447", "l'étape donnée, sans vert");
      assert.ok(!vu.textes.some(t => t.texte.includes("?")));
      await photo(p, `je-ne-sais-pas-${appareil}`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
