// Recette des écrans du lot V2b « Je tente et écritures » de Défi calcul
// (30/11/2026, les 7 réponses de Gwenaël du 30/11 à 21 h 30). La vraie page,
// servie en local ; le serveur de suivi simulé (un élève connecté par code).
//
//   node tests/defi-calcul-lot-V2b-ecrans.cjs
//   SORTIE=captures/ … : les captures ; RACINE_DEPOT=<autre dépôt> AVANT=1 : les
//   mêmes captures sur un autre dépôt (la planche « avant »), sans les contrôles.
//
// Les cas, au téléphone (390 × 844) et à l'ordinateur (1440 × 900) :
//   encadrement  (retouche B) « Je tente » de « Fraction et entiers » jusqu'au
//                calcul « □ < 30/9 < □ » : deux cases au pavé, « Valider »
//                descend dans la case d'après ; juste, puis faux — la
//                correction du bilan dit « 3 et 4 », jamais « 3/4 »
//   carte        (retouche C) la carte d'un élève neuf s'ouvre sur la première
//                ceinture pas complète ; une étoile du CM1 touchée, « Je tente »,
//                « La carte » : la carte revient sur le CM1
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const JOUR = "2026-11-30";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = process.env.AVANT === "1";
const SEULEMENT = process.env.SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};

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
const appel = (p, n, ...a) => p.evaluate(([n, a]) => window.__MATHSGO_DEFI_CALCUL_TEST__[n](...a), [n, a]);
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const texte = (p, s) => p.evaluate(sel => { const e = document.querySelector(sel); return e ? e.innerText : ""; }, s).then(espaces);

async function ouvrir(nav, base, {largeur, hauteur, parcours = null}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(() => {
    try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {}
    window.open = () => null;
  });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: Boolean(parcours), parcours, revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
async function taper(p, chiffres) {
  for (const c of String(chiffres)) await p.click(`#play [data-key="${c}"]`);
  await pause(p, 60);
}
async function valider(p) { await p.click("#validate"); await pause(p, 200); }
// Une réponse juste (un nombre, ou deux cases), au pavé.
async function repondreJuste(p, calcul) {
  const ecrite = CORE.ecrireReponse(calcul, calcul.reponse);
  const parts = /\//.test(ecrite) && /□/.test(calcul.texte.replace(/^[^□]*□/, "")) ? ecrite.split("/") : [ecrite];
  for (let i = 0; i < parts.length; i += 1) {
    for (const c of parts[i]) {
      if (!c.trim() || c === " " || c === " ") continue;
      await p.click(`#play [data-key="${c}"]`);
    }
    await valider(p);
  }
  await pause(p, 1500);
}
async function photo(p, nom) {
  if (!SORTIE) return;
  fs.mkdirSync(SORTIE, {recursive: true});
  await p.screenshot({path: path.join(SORTIE, `${nom}.png`)});
}
// Rien ne sort de l'écran sur le côté ; à l'ordinateur, le cadre entier.
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({
    large: document.documentElement.scrollWidth <= innerWidth,
    bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom
  }));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
async function etage(p, n) {
  await p.evaluate(n => document.querySelectorAll("#carte-etages button")[n - 1].click(), n);
  await pause(p, 400);
}
const ongletIci = p => p.evaluate(() => [...document.querySelectorAll("#carte-etages button")].findIndex(b => b.classList.contains("ici")) + 1);

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
const controle = f => { if (!AVANT) f(); };

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log(`Recette du lot V2b « Je tente et écritures »${AVANT ? " (avant)" : ""}`);

  for (const [largeur, hauteur] of [[390, 844], [1440, 900]]) {
    const f = `${largeur}x${hauteur}`;
    await cas(`${f} encadrement : « □ < 30/9 < □ » — deux cases au pavé, juste puis faux, la correction dit « 3 et 4 »`, async () => {
      for (const juste of [true, false]) {
        const s = await ouvrir(nav, base, {largeur, hauteur, parcours: P.creerParcours()});
        assert.ok(await appel(s.p, "tenter", "F5", 2));
        await pause(s.p, 600);
        // Jusqu'au calcul à encadrer (un par « Je tente » au moins).
        let calcul = await appel(s.p, "calcul");
        for (let i = 0; i < 8 && calcul && calcul.forme !== "encadrer"; i += 1) {
          await repondreJuste(s.p, calcul);
          calcul = await appel(s.p, "calcul");
        }
        assert.ok(calcul && calcul.forme === "encadrer", "le calcul à encadrer vient");
        const nom = `${f}-encadrement-${juste ? "juste" : "faux"}`;
        if (juste) await photo(s.p, `${f}-encadrement-vide`);
        controle(() => assert.match(calcul.texte, /^□ < \d+\/\d+ < □$/));
        const [bas, haut] = CORE.ecrireReponse(calcul, calcul.reponse).split("/");
        if (AVANT) {
          await taper(s.p, juste ? CORE.ecrireReponse(calcul, calcul.reponse) : "9");
          if (juste) await photo(s.p, `${f}-encadrement-tape`);
          await valider(s.p);
        } else {
          const etiquettes = await s.p.evaluate(() => [...document.querySelectorAll("#inline-answer-num, #inline-answer-den")].map(e => e.getAttribute("aria-label")));
          assert.ok(/^Entier d’avant/.test(etiquettes[0]) && /^Entier d’après/.test(etiquettes[1]), etiquettes.join(" | "));
          await taper(s.p, juste ? bas : String(Number(bas) + 1));
          await valider(s.p);
          await taper(s.p, juste ? haut : String(Number(haut) + 1));
          if (juste) await photo(s.p, `${f}-encadrement-tape`);
          await valider(s.p);
        }
        await pause(s.p, 300);
        await photo(s.p, nom);
        await tient(s.p, largeur, hauteur, nom);
        if (!juste) {
          // La correction du bilan : « 3 et 4 », jamais « 3/4 ».
          await pause(s.p, 1500);
          for (let i = 0; i < 8; i += 1) {
            const suite = await appel(s.p, "calcul");
            if (!suite || !(await appel(s.p, "tentative"))) break;
            await repondreJuste(s.p, suite);
          }
          for (let i = 0; i < 10; i += 1) await pause(s.p, 200);
          await photo(s.p, `${f}-encadrement-bilan`);
          const correction = await texte(s.p, ".erreurs-tentative");
          controle(() => {
            // (La bonne réponse dans le calcul, « 2 < 14/5 < 3 » ; l'erreur barrée, « 3 et 4 ».)
            const [x, y] = [Number(bas) + 1, Number(haut) + 1];
            assert.ok(correction.startsWith(`Mon erreur ${bas} <`) && correction.endsWith(`< ${haut} ${x} et ${y}`), `la correction : ${correction}`);
            assert.ok(!correction.includes(`${x}/${y}`), "jamais « 3/4 »");
          });
        }
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      }
    });

    await cas(`${f} carte : une étoile du CM1, « Je tente », « La carte » — la carte revient sur le CM1`, async () => {
      const s = await ouvrir(nav, base, {largeur, hauteur, parcours: P.creerParcours()});
      const premiere = await ongletIci(s.p);
      await etage(s.p, 4);
      const cle = await s.p.evaluate(() => document.querySelector("#carte-lignes [data-cle]").dataset.cle);
      await s.p.click(`#carte-lignes [data-cle="${cle}"]`);
      await pause(s.p, 400);
      const [id, n] = cle.split("-");
      assert.ok(await appel(s.p, "tenter", id, Number(n)));
      await pause(s.p, 600);
      await s.p.click("#game-menu");
      for (let i = 0; i < 6; i += 1) await pause(s.p, 100);
      await photo(s.p, `${f}-carte-retour`);
      const ici = await ongletIci(s.p);
      controle(() => {
        assert.equal(premiere, 1, "un élève neuf : la carte s'ouvre sur le CP");
        assert.equal(ici, 4, `retour de ${cle} : le CM1 (onglet ${ici})`);
      });
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }

  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
