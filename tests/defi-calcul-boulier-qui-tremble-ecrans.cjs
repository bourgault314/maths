// Recette du correctif « le boulier qui tremble » de Défi calcul (17/12/2026).
// Sur les ordinateurs de la classe (Chrome, écran de 1080 lignes), le
// rekenrek de l'entraînement de J'apprends (« Avec les perles ») tremblait :
// le geste fait (ou sans geste, « double de 20 »), le pavé affiché, il passait
// par trois tailles à chaque image, sans fin — perles « fantômes », texte en
// double sur la photo. Cause : sa scène suit le boulier ; sous 120 px, il
// reprenait sa taille de secours (45 % de la fenêtre), grandissait, la scène
// ne lui laissait pas la place, il rapetissait sous 120 px, et ainsi de suite.
// Ici : le boulier ne bouge plus pendant 60 images, aux tailles où il
// tremblait (relevé du 17/12 sur 260 tailles), élève connecté ou non.
//
// Lot « boulier trop petit » (17/12, planche B1 validée) : sur un écran
// d'ordinateur de plus de 900 px de haut, le geste fait, le pavé arrive et la
// carte s'allonge : les perles gardent au moins 20 px (8 px avant), le
// boulier ne passe pas sur le pavé, « Valider » reste dans l'écran.
//
//   node tests/defi-calcul-boulier-qui-tremble-ecrans.cjs
//   NAVIGATEUR=webkit pour Safari.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const CODE = "7K3M9P";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
// Les tailles où il tremblait avant le correctif (Chromium, relevé du 17/12).
const TAILLES = [[1920, 980], [1920, 1000], [1366, 1000], [1024, 940], [800, 860], [800, 940], [1920, 940], [1366, 657]];
// [étoile, calcul posé] : le boulier sans geste (fini dès le départ), puis
// celui du calcul de la photo (81 − 19, geste à faire).
const CALCULS = [["M1-10", "double de 20 = □"], ["A6-2", "81 − 19 = □"]];

function servir() {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}
let echecs = 0;
async function cas(nom, f) {
  if (process.env.SEUL && !nom.includes(process.env.SEUL)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}

async function ouvrir(nav, base, largeur, hauteur, connecte) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, timezoneId: "Indian/Reunion", locale: "fr-FR"});
  const p = await ctx.newPage();
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.route("https://**", r => r.abort());
  if (connecte) {
    await p.addInitScript(code => { sessionStorage.setItem("mathsgo-suivi-code", code); sessionStorage.setItem("mathsgo-suivi-geste", String(Date.now())); }, CODE);
    await p.route("https://suivi.mathsgo.re/**", route => {
      const corps = JSON.parse(route.request().postData() || "{}");
      const rendre = d => route.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
      if (route.request().url().endsWith("/api/eleve.php")) return rendre({ok: true, prenom: "Erwan", classe: "405", applis: [], reglages: {}});
      return rendre(corps.lire ? {ok: true, existe: false} : {ok: true, revision: 2});
    });
  }
  await p.goto(base + PAGE, {waitUntil: "load"});
  await p.waitForTimeout(500);
  return {p, ctx, erreurs};
}

// 60 images de suite : la place du boulier, la taille d'une perle, le haut
// de « Valider ».
const releve = p => p.evaluate(() => new Promise(ok => {
  const vus = new Set();
  let k = 0;
  const image = () => {
    const scene = document.querySelector(".perles-scene");
    const perle = document.querySelector(".perle");
    const valider = document.getElementById("validate");
    vus.add(JSON.stringify([scene ? scene.clientHeight : -1, perle ? perle.style.width : "", valider ? Math.round(valider.getBoundingClientRect().top) : -1]));
    if (++k < 60) requestAnimationFrame(image); else ok([...vus]);
  };
  requestAnimationFrame(image);
}));

async function glisser(page, rangee, index, pousser) {
  const g = await page.evaluate(([r, i]) => {
    const perle = document.querySelectorAll(".perles-rangee")[r].querySelectorAll(".perle")[i].getBoundingClientRect();
    const cadre = document.querySelector(".perles-interieur").getBoundingClientRect();
    return {x: perle.left + perle.width / 2, y: perle.top + perle.height / 2, gauche: cadre.left, droite: cadre.right};
  }, [rangee, index]);
  await page.mouse.move(g.x, g.y);
  await page.mouse.down();
  const cible = pousser ? g.gauche - 20 : g.droite + 20;
  for (let pas = 1; pas <= 6; pas += 1) await page.mouse.move(g.x + (cible - g.x) * pas / 6, g.y);
  await page.mouse.up();
  await page.waitForTimeout(400);
}
// La taille d'une perle, le boulier sur le pavé, « Valider » dans l'écran.
const mesure = p => p.evaluate(() => {
  const perle = document.querySelector(".perle");
  const cadre = document.querySelector(".perles-cadre").getBoundingClientRect();
  const pave = document.querySelector("#play .keypad").getBoundingClientRect();
  const valider = document.getElementById("validate").getBoundingClientRect();
  return {perle: parseFloat(perle.style.width), surLePave: cadre.bottom - pave.top, valider: valider.bottom, ecran: innerHeight};
});

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const moteur = process.env.NAVIGATEUR === "webkit" ? playwright.webkit : playwright.chromium;
  const nav = await moteur.launch(process.env.NAVIGATEUR === "webkit" ? {} : {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  console.log(`Recette du correctif « le boulier qui tremble » (${process.env.NAVIGATEUR || "chromium"})`);
  for (const connecte of [false, true]) {
    for (const [largeur, hauteur] of TAILLES) {
      for (const [etoile, texte] of CALCULS) {
        await cas(`${largeur} × ${hauteur}${connecte ? ", élève connecté" : ""} : « ${texte} », le boulier ne bouge plus`, async () => {
          const s = await ouvrir(nav, base, largeur, hauteur, connecte);
          try {
            const [id, n] = etoile.split("-");
            const pose = await s.p.evaluate(([id, n, t]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(id, n, t, "manip"), [id, Number(n), texte]);
            assert.ok(pose, `le calcul « ${texte} » est posé`);
            await s.p.waitForTimeout(800);
            assert.ok(await s.p.evaluate(() => Boolean(document.querySelector("#aide .perles-scene"))), "le boulier est là");
            const vus = await releve(s.p);
            assert.equal(vus.length, 1, `le boulier change de taille d'une image à l'autre : ${vus.join(" | ")}`);
            assert.deepEqual(s.erreurs, []);
          } finally {
            await s.ctx.close();
          }
        });
      }
    }
  }
  // [largeur, hauteur, perle minimale] : au-dessus de 900 px de haut, la
  // carte s'allonge ; à 1366 × 657, rien ne change (14 px, la taille au doigt).
  for (const [largeur, hauteur, mini] of [[1920, 1000, 20], [1366, 1000, 20], [1280, 1024, 20], [1366, 657, 14]]) {
    await cas(`${largeur} × ${hauteur}, élève connecté : « 81 − 19 », le geste fait, le boulier reste lisible (perles d'au moins ${mini} px)`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, true);
      try {
        assert.ok(await s.p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.poser("A6", 2, "81 − 19 = □", "manip")), "le calcul est posé");
        await s.p.waitForTimeout(800);
        await glisser(s.p, 7, 0, false);
        await glisser(s.p, 6, 0, false);
        await glisser(s.p, 8, 1, true);
        await s.p.waitForTimeout(800);
        const etat = await s.p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.perles());
        assert.deepEqual([etat.fini, etat.total], [true, 62], "le geste est fait : 62 perles");
        const m = await mesure(s.p);
        assert.ok(m.perle >= mini, `perles de ${m.perle} px (au moins ${mini})`);
        assert.ok(m.surLePave <= 1, `le boulier passe sur le pavé de ${m.surLePave} px`);
        assert.ok(m.valider <= m.ecran, `« Valider » sous le bas de l'écran (${m.valider} > ${m.ecran})`);
        assert.equal((await releve(s.p)).length, 1, "le boulier ne bouge plus");
        assert.deepEqual(s.erreurs, []);
      } finally {
        await s.ctx.close();
      }
    });
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} échec(s)` : "Tout est bon.");
  process.exitCode = echecs ? 1 : 0;
})();
