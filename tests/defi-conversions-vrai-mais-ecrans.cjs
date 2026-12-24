// Défi conversions — « C'est vrai, mais… » à l'écran (24/12/2026, relecture
// Codex du lot « contenu et prix ») : pendant le message, « Je ne sais pas »
// reste visible à sa place et marche ; rien ne bouge ; le message tient.
//   NODE_PATH=<node_modules avec playwright> node tests/defi-conversions-vrai-mais-ecrans.cjs
//   DEFI_CONVERSIONS_MOTEURS=webkit (par défaut : chromium)
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.join(__dirname, "..");
const C = require("../outils/conversions/conversions_carte.js");
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp"};
const TAILLES = [[320, 568], [360, 640], [375, 667], [390, 664], [1440, 900]];
const MOTEURS = (process.env.DEFI_CONVERSIONS_MOTEURS || "chromium").split(",");

function servir() {
  const serveur = http.createServer((req, res) => {
    const f = path.join(RACINE, decodeURIComponent(req.url.split("?")[0]));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => serveur.listen(0, "127.0.0.1", () => r(serveur)));
}

async function jouer(navigateur, base, moteur, [largeur, hauteur]) {
  const ou = `${moteur} ${largeur}x${hauteur}`;
  const page = await navigateur.newPage({viewport: {width: largeur, height: hauteur}});
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(e.message));
  // « 137 min = … h … min » à toutes les questions de la leçon de D1.
  await page.addInitScript(() => {
    let G;
    Object.defineProperty(window, "MATHSGO_CONVERSIONS", {configurable: true, get() { return G; }, set(v) {
      G = Object.assign({}, v, {lecon: (code, options) => {
        const l = v.lecon(code, options);
        let t = null;
        for (let g = 1; g < 400 && !t; g += 1) t = v.tente(code, {graine: g}).find(q => q.forme === "deux-cases" && /h…min$/.test(q.texte.replace(/\s/g, "")) && Number(q.reponse[0]) >= 2 && v.vraiMais(q, [String(Number(q.reponse[0]) - 1), String(Number(q.reponse[1]) + 60)]));
        return Object.assign({}, l, {questions: l.questions.map(x => Object.assign({}, t, {sorteLecon: x.sorteLecon}))});
      }});
    }});
  });
  await page.goto(`${base}/outils/conversions/defi_conversions.html?prof=1`);
  await page.waitForSelector("#cadre > *");
  const palier = [1, 2, 3, 4, 5, 6].find(n => C.lignesDuPalier(n).some(l => l.etoiles.some(e => e.code === "D1")));
  await page.locator(".ce-onglet").nth(palier - 1).click();
  await page.locator('.ce-case[data-code="D1"]').click();
  await page.locator("#voile .btn").filter({hasText: "J'apprends"}).first().click();
  const jnsp = page.locator("#cadre .jnsp");
  for (let i = 0; i < 30 && !(await jnsp.isVisible().catch(() => false)); i += 1) {
    const suite = page.locator("button:visible").filter({hasText: /^(Passer|Suivant|À toi →)/});
    if (await suite.count()) await suite.first().click();
    await page.waitForTimeout(300);
  }
  const mesures = () => page.evaluate(() => [".duo-jnsp", ".jnsp", ".action", ".q"].map(s => { const r = document.querySelector(`#cadre ${s}`).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); }));
  const saisir = async () => {
    const q = await page.evaluate(() => window.MATHSGO_DEFI_CONVERSIONS_ECRAN.question().reponse);
    const tape = [String(Number(q[0]) - 1), String(Number(q[1]) + 60)];
    for (let c = 0; c < 2; c += 1) {
      await page.locator("#cadre .q .case").nth(c).click();
      for (const d of tape[c]) await page.locator(".pave4 button").filter({hasText: new RegExp(`^${d}$`)}).first().click();
    }
  };
  await saisir();
  const avant = await mesures();
  await page.locator("#cadre .action").click();
  const action = page.locator("#cadre .action");
  assert.match((await action.textContent()).replace(/\s/g, " "), /^C.est vrai, mais il faut moins de 60 min\.$/, ou);
  assert.deepEqual(await mesures(), avant, `${ou} : rien ne bouge`);
  assert.equal(await jnsp.isVisible(), true, `${ou} : « Je ne sais pas » reste visible`);
  assert.equal(await action.evaluate(e => { const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(); const b = e.getBoundingClientRect(); return t.top >= b.top - 0.5 && t.bottom <= b.bottom + 0.5 && t.left >= b.left - 0.5 && t.right <= b.right + 0.5; }), true, `${ou} : le message tient dans sa case`);
  if (process.env.DEFI_CONVERSIONS_CAPTURES) await page.screenshot({path: path.join(process.env.DEFI_CONVERSIONS_CAPTURES, `vrai-mais-${moteur}-${largeur}x${hauteur}.png`)});
  // Une touche : « Valider » revient.
  await page.locator(".pave4 button").filter({hasText: /^7$/}).first().click();
  assert.equal((await action.textContent()).trim(), "Valider", `${ou} : la touche suivante rend « Valider »`);
  // De nouveau, puis « Je ne sais pas » : la correction, tout de suite.
  await page.locator(".pave4 button").filter({hasText: /^⌫$/}).first().click();
  await saisirSeconde(page);
  await action.click();
  assert.match(await action.textContent(), /vrai, mais/, ou);
  await jnsp.click();
  await page.waitForTimeout(400);
  assert.equal(await page.locator("#cadre .action.vrai-mais").count(), 0, `${ou} : le message est parti`);
  assert.equal(await page.locator("#cadre .jnsp").isVisible().catch(() => false), false, `${ou} : « Je ne sais pas » a répondu`);
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await page.close();
  console.log(`✓ ${ou}`);
}
async function saisirSeconde(page) {
  const q = await page.evaluate(() => window.MATHSGO_DEFI_CONVERSIONS_ECRAN.question().reponse);
  await page.locator("#cadre .q .case").nth(1).click();
  for (let i = 0; i < 3; i += 1) await page.locator(".pave4 button").filter({hasText: /^⌫$/}).first().click();
  for (const d of String(Number(q[1]) + 60)) await page.locator(".pave4 button").filter({hasText: new RegExp(`^${d}$`)}).first().click();
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  try {
    for (const moteur of MOTEURS) {
      const navigateur = await playwright[moteur].launch();
      try { await Promise.all(TAILLES.map(t => jouer(navigateur, base, moteur, t))); } finally { await navigateur.close(); }
    }
    console.log("« C'est vrai, mais… » : écrans verts.");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    serveur.close();
  }
})();
