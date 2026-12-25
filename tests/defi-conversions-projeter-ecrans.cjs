// Défi conversions, « Projeter une série » (24/12/2026) : la recette au
// navigateur. Hors CI, comme tests/defi-conversions-ecrans.cjs.
//   node tests/defi-conversions-projeter-ecrans.cjs
//   DEFI_CONVERSIONS_MOTEURS=webkit node tests/defi-conversions-projeter-ecrans.cjs
//   DEFI_CONVERSIONS_CAPTURES=/dossier node …   (dépose les captures)
//
// Ce qui est joué : le bouton de la carte, les réglages (cocher, la ligne,
// une autre ceinture, les derniers réglages retrouvés), le tableau (le
// minuteur, la pause, la réponse, l'explication, les touches, les numéros), le
// corrigé et ses lignes, une autre série, quitter ; « Toutes à la fin » ;
// l'adresse ?serie= ; l'élève, qui n'a rien de tout cela. Puis TOUTES les
// étoiles, chaque sorte de question, à chaque taille : rien ne sort du
// tableau (question, réponse, explication), rien ne bouge quand la réponse
// vient, et le plus petit texte de la question reste lisible.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const PAGE = "/outils/conversions/defi_conversions.html";
const CAPTURES = process.env.DEFI_CONVERSIONS_CAPTURES || "";
const MOTEURS = (process.env.DEFI_CONVERSIONS_MOTEURS || "chromium").split(",").map(x => x.trim()).filter(Boolean);
// (Pour rejouer une partie : DEFI_CONVERSIONS_SEULEMENT="toutes les étoiles".)
const SEULEMENT = process.env.DEFI_CONVERSIONS_SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon"};
// Les vidéoprojecteurs et les ordinateurs ; une tablette ; un téléphone.
const TAILLES = [[1024, 768], [1280, 800], [1366, 768], [1920, 1080], [768, 1024], [390, 844]];

function servir() {
  const serveur = http.createServer((requete, reponse) => {
    const fichier = path.join(RACINE, decodeURIComponent(new URL(requete.url, "http://x").pathname));
    if (!fichier.startsWith(RACINE) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) { reponse.writeHead(404); reponse.end(); return; }
    reponse.writeHead(200, {"Content-Type": TYPES[path.extname(fichier)] || "application/octet-stream"});
    fs.createReadStream(fichier).pipe(reponse);
  });
  return new Promise(resolve => serveur.listen(0, "127.0.0.1", () => resolve(serveur)));
}

async function ouvrir(navigateur, base, [width, height], adresse = "?prof=1") {
  const contexte = await navigateur.newContext({viewport: {width, height}});
  const page = await contexte.newPage();
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(String(e)));
  await page.goto(`${base}${PAGE}${adresse}`);
  await page.waitForSelector("#cadre > *");
  return {page, contexte, erreurs};
}
async function capture(page, nom) {
  if (!CAPTURES) return;
  fs.mkdirSync(CAPTURES, {recursive: true});
  const t = page.viewportSize();
  await page.screenshot({path: path.join(CAPTURES, `${t.width}x${t.height}-${nom}.png`)});
}
const texte = (page, s) => page.locator(s).innerText();

async function scenario(navigateur, base, taille) {
  const ou = taille.join("x");
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille);
  await page.clock.install();
  await capture(page, "0-carte");
  // De la carte aux réglages : le logo, « Conversions », le cadre et les
  // ceintures gardent leur place et leur taille (à un pixel près).
  const reperes = () => page.evaluate(() => [".hautv img", ".hautv > :last-child", "#cadre", ...[1, 2, 3, 4, 5, 6].map(n => `.ce-onglet:nth-child(${n})`)].map(s => {
    const b = document.querySelector(s).getBoundingClientRect();
    return s === "#cadre" ? [b.x, b.y, b.width] : [b.x, b.y, b.width, b.height];
  }));
  const memes = (a, b) => a.every((l, i) => l.every((v, k) => Math.abs(v - b[i][k]) <= 1.5));
  const surLaCarte = await reperes();
  await page.click("#carte-projeter");
  const auxReglages = await reperes();
  assert.ok(memes(surLaCarte, auxReglages), `${ou} : les boutons bougent en entrant (${JSON.stringify([surLaCarte, auxReglages])})`);
  await page.click(".pj-r-tete .rond");
  assert.ok(memes(surLaCarte, await reperes()), `${ou} : les boutons bougent en sortant`);
  await page.click("#carte-projeter");
  // À l'ordinateur, chaque ceinture tient sans défiler.
  if (taille[0] >= 1280) for (let n = 1; n <= 6; n += 1) {
    await page.click(`[data-pj="palier${n}"]`);
    const reste = await page.evaluate(() => { const c = document.querySelector(".pj-r-corps"); return c.scrollHeight - c.clientHeight; });
    assert.ok(reste <= 1, `${ou} : la ceinture ${n} défile de ${reste} px`);
  }
  await page.click('[data-pj="palier1"]');
  assert.ok(await page.locator("#pj-lancer").isDisabled(), `${ou} : sans étoile, on ne projette pas`);
  // Une étoile, une ligne entière, une autre ceinture.
  await page.click('[data-code="C1"]');
  assert.equal(await page.getAttribute('[data-code="C1"]', "aria-pressed"), "true");
  await page.click('[data-pj="palier2"]');
  assert.equal(await page.getAttribute('[data-pj="palier2"]', "aria-current"), "true");
  for (const c of ["R3", "C3", "C7", "Q2"]) await page.click(`[data-code="${c}"]`);
  assert.match(await texte(page, ".pj-r-dit"), /^5\sétoiles/);
  await page.click('[data-pj="lignerelations"], .pj-r-ligne:nth-child(2) h3 button');
  assert.match(await texte(page, ".pj-r-dit"), /^8\sétoiles/);
  await page.click(".pj-r-ligne:nth-child(2) h3 button");
  assert.match(await texte(page, ".pj-r-dit"), /^5\sétoiles/);
  await page.click('[data-pj="combien5"]');
  await page.click('[data-pj="secondes30"]');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.pj), "secondes30", `${ou} : le clavier reste sur le bouton touché`);
  const cadre = await page.evaluate(() => { const c = document.getElementById("cadre"); const r = c.getBoundingClientRect(); return [r.bottom - innerHeight, c.scrollWidth - c.clientWidth, c.scrollHeight - c.clientHeight]; });
  assert.ok(cadre.every(x => x <= 1), `${ou} : les réglages sortent du cadre (${cadre})`);
  await capture(page, "1-reglages");

  // Le tableau, avec le minuteur.
  await page.click("#pj-lancer");
  const titre = () => page.locator(".pj-haut b").innerText();
  assert.match(await titre(), /^Question\s1\ssur\s5$/);
  await page.clock.runFor(10200);
  assert.match(await texte(page, "#pj-dit"), /^20\ssecondes$/);
  await capture(page, "2-question");
  await page.keyboard.press("p");
  await page.clock.runFor(60000);
  assert.match(await texte(page, "#pj-dit"), /^En pause\s·\s20\ssecondes$/, `${ou} : la pause arrête le temps`);
  await page.click("#pj-pause");
  await page.clock.runFor(20400);
  assert.equal(await texte(page, "#pj-dit"), "La réponse", `${ou} : le temps fini montre la réponse`);
  await capture(page, "3-reponse");
  await page.keyboard.press("e");
  assert.equal(await page.locator(".pj-moitie.droite").count(), 1);
  await page.clock.runFor(6000);
  await capture(page, "4-explication");
  await page.click("#pj-explication");
  assert.equal(await page.locator(".pj-moitie").count(), 0);
  await page.keyboard.press("ArrowRight");
  assert.match(await titre(), /^Question\s2\s/);
  assert.equal(await page.locator("#pj-explication").count(), 0, `${ou} : pas d'explication avant la réponse`);
  await page.keyboard.press("Space");
  assert.equal(await texte(page, "#pj-dit"), "La réponse");
  await page.keyboard.press("ArrowLeft");
  assert.match(await titre(), /^Question\s1\s/);
  assert.equal(await texte(page, "#pj-dit"), "La réponse", `${ou} : une réponse déjà montrée le reste`);
  await page.click(".pj-numeros button:nth-child(5)");
  await page.click("#pj-reponse");
  await page.click("#pj-suivante");
  assert.equal(await titre(), "Le corrigé");
  assert.equal(await page.locator("#pj-corrige li").count(), 5);
  await capture(page, "5-corrige");
  await page.click("#pj-corrige li:nth-child(3) button");
  assert.match(await titre(), /^Question\s3\s/);
  assert.equal(await page.locator(".pj-moitie.droite").count(), 1, `${ou} : la ligne touchée ouvre l'explication`);
  assert.equal(await page.locator("#pj-pause, .pj-temps").count(), 0, `${ou} : après le corrigé, plus de minuteur`);
  await page.click("#pj-corrige-retour");
  assert.equal(await titre(), "Le corrigé");
  const avant = await texte(page, "#pj-corrige");
  await page.click("#pj-autre");
  assert.match(await titre(), /^Question\s1\s/);
  await page.click(".pj-numeros button:nth-child(5)");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  assert.notEqual(await texte(page, "#pj-corrige"), avant, `${ou} : une autre série`);
  await page.click("#pj-quitter");
  assert.equal(await page.evaluate(() => document.getElementById("pj-tableau").open), false);
  await page.clock.runFor(60000);
  // Les derniers réglages, retrouvés ; rien d'autre dans la mémoire.
  assert.match(await texte(page, ".pj-r-dit"), /^5\sétoiles/);
  await page.reload();
  await page.waitForSelector("#carte-projeter");
  await page.click("#carte-projeter");
  assert.match(await texte(page, ".pj-r-dit"), /^5\sétoiles/, `${ou} : les réglages reviennent`);
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), ["mathsgo-defi-conversions-projeter"]);
  // « Toutes à la fin » : pas de bouton Réponse ; le temps passe à la suite.
  await page.click('[data-pj="quandfin"]');
  await page.click("#pj-lancer");
  assert.equal(await page.locator("#pj-reponse").count(), 0);
  for (let i = 0; i < 5; i += 1) await page.clock.runFor(30400);
  assert.equal(await titre(), "Le corrigé", `${ou} : à la fin du temps, le corrigé`);
  await page.click("#pj-quitter");
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
}

async function adresses(navigateur, base) {
  let x = await ouvrir(navigateur, base, [1280, 800], "?prof=1&serie=C3,zz,D2&etoile=R1");
  assert.match(await texte(x.page, ".pj-r-dit"), /^2\sétoiles/);
  assert.deepEqual(x.erreurs, []);
  await x.contexte.close();
  x = await ouvrir(navigateur, base, [1280, 800], "?prof=1&serie=zz");
  assert.equal(await x.page.locator(".pj-reglages").count(), 0, "aucun code connu : la carte");
  // Les six ceintures : toutes les étoiles de la carte sont à cocher.
  await x.page.click("#carte-projeter");
  const vues = [];
  for (let n = 1; n <= 6; n += 1) {
    await x.page.click(`[data-pj="palier${n}"]`);
    vues.push(...await x.page.$$eval("[data-code]", l => l.map(e => e.dataset.code)));
  }
  assert.deepEqual(vues.sort(), await x.page.evaluate(() => window.MATHSGO_CONVERSIONS_CARTE.ETOILES.map(e => e.code).sort()));
  await x.contexte.close();
  x = await ouvrir(navigateur, base, [1280, 800], "?serie=C3");
  assert.equal(await x.page.locator("#carte-projeter, .pj-reglages").count(), 0, "l'élève n'a pas « Projeter »");
  assert.equal(await x.page.evaluate(() => typeof window.MATHSGO_DEFI_CONVERSIONS_PROJETER), "undefined");
  await x.contexte.close();
}

// Toutes les étoiles : deux questions de chaque sorte.
async function toutesLesEtoiles(navigateur, base, taille) {
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille);
  const mesures = await page.evaluate(() => {
    const J = window.MATHSGO_DEFI_CONVERSIONS_PROJETER;
    const G = window.MATHSGO_CONVERSIONS;
    const sort = boite => {
      const a = document.querySelector(boite).getBoundingClientRect();
      const n = [...document.querySelectorAll(`${boite} .pj-bloc *`)].find(e => {
        if (e.closest("svg") && e.tagName !== "svg") return false;
        if (e.closest(".anim, [aria-hidden=true]")) return false;
        const b = e.getBoundingClientRect();
        return b.width && b.height && (b.left < a.left - 2 || b.right > a.right + 2 || b.top < a.top - 2 || b.bottom > a.bottom + 2);
      });
      if (n) return `${n.tagName}.${n.getAttribute("class") || ""}`;
      const c = [...document.querySelectorAll(`${boite} .pj-choix > div`)].find(e => e.scrollWidth > e.clientWidth + 2);
      return c ? `carte « ${c.textContent} »` : "";
    };
    const place = () => [...document.querySelectorAll(".pj-scene .case, .pj-scene .pj-choix > div")].map(e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round).join(); }).join("|");
    const petit = () => {
      let m = 1e9;
      const w = document.createTreeWalker(document.querySelector(".pj-scene"), NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const e = w.currentNode.parentElement;
        if (!w.currentNode.data.trim()) continue;
        const svg = e.closest("svg");
        const bloc = e.closest(".pj-bloc");
        const taille = parseFloat(getComputedStyle(e).fontSize);
        const vb = svg && svg.viewBox.baseVal;
        const r = svg && svg.getBoundingClientRect();
        const k = vb && vb.width ? Math.min(r.width / vb.width, r.height / vb.height) : bloc.getBoundingClientRect().width / bloc.offsetWidth;
        m = Math.min(m, taille * k);
      }
      return 100 * m / innerHeight;
    };
    const defauts = [];
    let n = 0;
    let mini = [1e9, ""];
    window.MATHSGO_CONVERSIONS_CARTE.ETOILES.forEach(({code}) => {
      const vus = new Map();
      for (let g = 1; g < 40; g += 1) G.tente(code, {graine: g}).filter(q => q.forme !== "associer").forEach(q => {
        const s = [q.forme, q.sorteEtoile, Object.keys(q.morceaux).join()].join("|");
        const l = vus.get(s) || [];
        if (l.length < 2) l.push(q);
        vus.set(s, l);
      });
      [...vus.values()].flat().forEach(q => {
        n += 1;
        const noter = (quand, d) => { if (d) defauts.push(`${code}, ${quand} : ${d} (${q.texte.slice(0, 70)})`); };
        J.essai([q]);
        noter("question", sort(".pj-scene"));
        const t = petit();
        if (t < mini[0]) mini = [t, `${code} ${q.texte.slice(0, 50)}`];
        const avant = place();
        document.getElementById("pj-reponse").click();
        noter("réponse", sort(".pj-scene"));
        if (place() !== avant) defauts.push(`${code} : la question bouge quand la réponse vient (${q.texte.slice(0, 70)})`);
        document.getElementById("pj-explication").click();
        noter("explication, à gauche", sort(".pj-moitie:not(.droite)"));
        noter("explication", sort(".pj-moitie.droite"));
      });
    });
    return {n, defauts, mini};
  });
  assert.deepEqual(mesures.defauts.slice(0, 12), [], `${taille.join("x")} : ${mesures.defauts.length} défauts sur ${mesures.n} questions`);
  // (Sur un écran de projection : 1/30 de la hauteur au moins.)
  if (taille[0] >= 1024) assert.ok(mesures.mini[0] >= 3.3, `${taille.join("x")} : texte trop petit, ${mesures.mini[0].toFixed(2)} % de la hauteur (${mesures.mini[1]})`);
  assert.deepEqual(erreurs, []);
  await contexte.close();
  return mesures;
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  let echecs = 0;
  for (const moteur of MOTEURS) {
    const options = moteur === "chromium" && process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {};
    const navigateur = await playwright[moteur].launch(options);
    const jouer = async (nom, f) => { if (SEULEMENT && !nom.includes(SEULEMENT)) return; try { const m = await f(); console.log(`✓ ${moteur} ${nom}${m ? ` · ${m.n} questions, plus petit texte ${m.mini[0].toFixed(1)} % (${m.mini[1]})` : ""}`); } catch (e) { echecs += 1; console.error(`✗ ${moteur} ${nom}\n${e.message}`); } };
    await jouer("adresses", () => adresses(navigateur, base));
    // Trois tailles à la fois.
    for (let i = 0; i < TAILLES.length; i += 3) await Promise.all(TAILLES.slice(i, i + 3).map(async t => {
      await jouer(`${t.join("x")} parcours`, () => scenario(navigateur, base, t));
      await jouer(`${t.join("x")} toutes les étoiles`, () => toutesLesEtoiles(navigateur, base, t));
    }));
    await navigateur.close();
  }
  serveur.close();
  if (echecs) process.exitCode = 1; else console.log("Projeter une série : écrans verts.");
})();
