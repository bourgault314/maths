// Recette des écrans du lot G « C'est vrai, mais… » de Défi calcul
// (14/12/2026, planche 23 validée par Gwenaël). La vraie page, servie en
// local, un élève connecté par code (serveur de suivi simulé).
//
//   node tests/defi-calcul-lot-c-est-vrai-mais-ecrans.cjs
//   SORTIE=captures/ … : les captures ; SEULEMENT=X9-2 : une étoile.
//
// Au téléphone (390 × 844 et 360 × 740) et à l'ordinateur (1440 × 900),
// pour chacune des 11 étoiles du lot, au « Je tente » :
//   avant      la consigne de la forme est écrite au-dessus du calcul
//              (« Le reste doit être plus petit que 3. ») ;
//   vrai       une égalité vraie hors de la forme (11 = 2 × 3 + 5) : la bulle
//              orange « …, c’est vrai. Mais … », les cases en orange, rien
//              ne compte, le même calcul attend ;
//   faute      puis une vraie faute : elle compte, comme d'habitude.
// Et en J'apprends « Avec le dessin » (Quotient et reste, Racines : sortir
// un carré) : le dessin reste, la consigne est dite, le refus pareil.
// Le cadre tient entier à l'ordinateur ; rien ne sort sur le côté.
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
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ttf": "font/ttf", ".webp": "image/webp", ".json": "application/json"};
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
const appel = (p, n, ...a) => p.evaluate(([n, a]) => window.__MATHSGO_DEFI_CALCUL_TEST__[n](...a), [n, a]);
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: SORTIE ? 2 : 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date("2026-12-14T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Inès", classe: "4e B", applis: [], reglages: {"defi-calcul": {etage: 10}}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
// Les touches du pavé : chiffres, virgule, signe.
const taper = async (p, t) => {
  for (const c of String(t).replace(/-/g, "−").replace(/[\s  ]/g, "")) if (/[0-9,−]/.test(c)) await p.click(`#play [data-key="${c}"]`);
  await pause(p, 80);
};
const valider = async p => { await p.click("#validate"); await pause(p, 250); };
// Une réponse case par case : la case, Valider (on passe à la case vide), la suivante…
async function repondre(p, cases) { for (const c of cases) { await taper(p, c); await valider(p); } }
const nombre = v => CORE.formaterNombre(Math.round(v * 1e9) / 1e9);
// Les cases de la bonne réponse.
const bonnes = c => (Array.isArray(c.attendus) ? c.attendus.map(nombre) : [String(CORE.ecrireReponse(c, c.reponse))]);
const plusPetitPremier = n => { for (let d = 2; d <= n; d += 1) if (n % d === 0) return d; return n; };
// Une égalité vraie qui n'a pas la forme demandée (null : pas pour ce calcul,
// ou qui ne se tape pas : une case prend au plus chiffresFraction chiffres ;
// √150 = 5√6 n'a que « 1√150 », 150 ne rentre pas dans une case de 2 chiffres).
function vraieAutre(c) {
  const v = vraieAutreBrute(c);
  const max = CORE.chiffresFraction(`${c.module}-${c.niveau}`);
  return v && (v.length < 2 || v.every(x => String(x).replace(/\D/g, "").length <= max)) ? v : null;
}
function vraieAutreBrute(c) {
  const a = c.attendus;
  switch (c.module) {
    case "M11": return a[0] >= 1 ? [a[0] - 1, a[1] + c.donnees.d].map(nombre) : null;
    case "F5": {
      if (c.forme === "encadrer") return a[0] >= 1 ? [a[0] - 1, a[1]].map(nombre) : [a[0], a[1] + 1].map(nombre);
      const d = Number(c.texte.match(/\/(\d+) =/)[1]);
      return a && a[0] >= 1 ? [a[0] - 1, a[1] + d].map(nombre) : null;
    }
    case "X3": return a[0] >= 1 ? [a[0] - 1, a[1]].map(nombre) : [a[0], a[1] + 1].map(nombre);
    case "X9": { if (!a) return null; const q = plusPetitPremier(a[0]); return a[0] >= 2 ? [a[0] / q, a[1] * q * q].map(nombre) : null; }
    case "X7": return c.forme === "q-meme" && /□[²⁴⁶⁸]$/.test(c.texte) ? [nombre(-c.reponse)] : null;
    case "M14": {
      if (!a) return null;
      if (c.forme === "dp-manque") return a[0] * a[1] < 100 ? ["1", nombre(a[0] * a[1])] : null;
      const modele = c.cases.modele.split(" × ");
      const iExp = modele.indexOf("2^□");
      const iFac = modele.indexOf("□");
      if (iExp < 0 || iFac < 0 || a[iExp] < 1) return null;
      const v = a.slice(); v[iExp] -= 1; v[iFac] *= 2;
      return v.map(nombre);
    }
    case "X6": return a ? [nombre(a[0] * 10), nombre(a[1] - 1)] : null;
    default: return null;
  }
}
// Une vraie faute : la première case de travers.
function fausse(c) {
  if (!Array.isArray(c.attendus)) return [nombre(c.reponse + 1)];
  const v = c.attendus.slice(); v[0] = v[0] + 1;
  return v.map(nombre);
}
const bulle = p => p.evaluate(() => { const b = document.getElementById("answer-feedback"); return {texte: b.textContent, classe: b.className, couleur: getComputedStyle(b).color, fond: getComputedStyle(b).backgroundColor}; });
// (Lot « la fraction simplifiée dès la 4e », 19/12 : la consigne de la forme
// s'écrit à la place du « Bravo » (bulle « is-consigne ») ; les autres
// annonces restent au-dessus du calcul.)
const annonce = p => p.evaluate(() => { const a = document.getElementById("annonce"); const b = document.getElementById("answer-feedback"); const r = a.getBoundingClientRect(); const rb = b.getBoundingClientRect(); const consigne = b.classList.contains("is-consigne") ? b.textContent : ""; const haut = a.hidden ? "" : a.textContent; return {vu: (!a.hidden && r.height > 0) || (Boolean(consigne) && rb.height > 0), texte: [haut, consigne].filter(Boolean).join("\n"), haut: r.bottom}; });
const lesCases = p => p.evaluate(() => [...document.querySelectorAll("#inline-answer, [id^='inline-answer-']")].map(e => ({classe: e.className, texte: e.textContent.trim(), bord: getComputedStyle(e).borderTopColor})));
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom,
    calcul: (() => { const e = document.getElementById("expression"); if (!e) return true; const r = e.getBoundingClientRect(); const b = e.parentElement.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1; })()}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  assert.equal(m.calcul, true, `${quoi} : le calcul tient dans son cadre`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}

const ETOILES = ["M11-1", "M11-2", "M11-3", "F5-1", "F5-2", "X3-2", "X9-2", "X7-3", "M14-1", "X6-1", "X6-2"];

// Le « Je tente » d'une étoile : on répond juste jusqu'au premier calcul qui
// a une égalité vraie hors de la forme ; puis le refus, puis une vraie faute.
async function jeTente(nav, base, largeur, hauteur, cle) {
  const [id, n] = [cle.split("-")[0], Number(cle.split("-")[1])];
  const f = `${largeur}x${hauteur}`;
  for (let essai = 0; essai < 6; essai += 1) {
    const s = await ouvrir(nav, base, largeur, hauteur);
    assert.ok(await appel(s.p, "tenter", id, n), cle);
    await pause(s.p, 600);
    let c = await appel(s.p, "calcul");
    for (let i = 0; i < 9 && c && !vraieAutre(c); i += 1) {
      // (Un calcul sans refus possible : sa consigne, s'il en a une, est dite aussi.)
      const consigne = CORE.consigneDe(c);
      if (consigne) assert.ok((await annonce(s.p)).texte.includes(consigne), `${cle} ${c.texte} : la consigne`);
      await repondre(s.p, bonnes(c));
      await pause(s.p, 1600);
      c = await appel(s.p, "calcul");
    }
    if (!c || !vraieAutre(c)) { await s.ctx.close(); continue; }
    const consigne = CORE.consigneDe(c);
    assert.ok(consigne, `${cle} ${c.texte} : une consigne`);
    const a = await annonce(s.p);
    assert.ok(a.vu, `${cle} : la bulle de consigne se voit`);
    assert.ok(a.texte.includes(consigne), `${cle} : « ${a.texte} »`);
    await photo(s.p, `${f}-${cle}-1-consigne`);
    const avant = (await appel(s.p, "tentative")).reponses.length;
    const vraie = vraieAutre(c);
    await repondre(s.p, vraie);
    await pause(s.p, 200);
    const b = await bulle(s.p);
    const message = CORE.refusDesCases(c, vraie.join("/"));
    assert.ok(/c’est (vrai|le calcul de départ)\. Mais /.test(espaces(message)), `${cle} : ${message}`);
    assert.equal(espaces(b.texte), espaces(message), `${cle} ${c.texte} ${vraie.join("/")}`);
    assert.match(b.classe, /is-vrai-mais/);
    assert.doesNotMatch(b.classe, /is-wrong/);
    assert.equal(b.couleur, "rgb(122, 65, 0)", `${cle} : la bulle orange, pas rouge (${b.couleur})`);
    const k = await lesCases(s.p);
    assert.ok(k.length && k.every(x => /is-vrai-mais/.test(x.classe) && !/is-invalid|is-wrong/.test(x.classe)), `${cle} : cases ${JSON.stringify(k)}`);
    assert.ok(k.every(x => x.bord === "rgb(217, 130, 43)"), `${cle} : toutes les cases au cadre orange ${JSON.stringify(k.map(x => x.bord))}`);
    assert.equal((await appel(s.p, "tentative")).reponses.length, avant, `${cle} : rien ne compte`);
    assert.equal((await appel(s.p, "calcul")).texte, c.texte, `${cle} : le même calcul attend`);
    // (La bulle orange a pris la place de la consigne ; elle revient à la
    // prochaine touche.)
    await photo(s.p, `${f}-${cle}-2-vrai-mais`);
    await tient(s.p, largeur, hauteur, `${cle} c'est vrai, mais`);
    // Puis une vraie faute : elle compte. (La première touche efface ce qui
    // était tapé : on retape depuis la première case.)
    await repondre(s.p, fausse(c));
    await pause(s.p, 200);
    const t = (await appel(s.p, "tentative")).reponses;
    assert.equal(t.length, avant + 1, `${cle} : la faute compte`);
    assert.equal(t[t.length - 1], false);
    assert.match((await bulle(s.p)).classe, /is-wrong/);
    await photo(s.p, `${f}-${cle}-3-faute`);
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
    return;
  }
  throw new Error(`${cle} : aucun calcul à refus en 6 « Je tente »`);
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot G « C'est vrai, mais… »");
  for (const [largeur, hauteur] of [[390, 844], [360, 740], [1440, 900]]) {
    const f = `${largeur}x${hauteur}`;
    for (const cle of ETOILES) await cas(`${f} ${cle} « Je tente » : la consigne avant, « c’est vrai, mais » sans compter, puis une faute qui compte`, () => jeTente(nav, base, largeur, hauteur, cle));
    // J'apprends « Avec le dessin » : rien n'est enlevé.
    for (const [cle, choisir] of [["M11-1", c => c.forme === "reste" && c.attendus[0] >= 2], ["X9-2", c => c.forme === "sc-grand" && c.attendus[0] % 2 === 0]]) {
      await cas(`${f} ${cle} « Avec le schéma » : le dessin reste, la consigne est dite, le refus pareil`, async () => {
        const [id, n] = [cle.split("-")[0], Number(cle.split("-")[1])];
        let c = null;
        for (let g = 1; g < 200 && !c; g += 1) { const s = CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25}); c = [...s, ...(s.reserve || [])].find(choisir) || null; }
        assert.ok(c, cle);
        const s = await ouvrir(nav, base, largeur, hauteur);
        assert.ok(await appel(s.p, "poser", id, n, c.texte, "image"), c.texte);
        await pause(s.p, 700);
        const dessin = () => s.p.evaluate(() => { const a = document.getElementById("aide"); return Boolean(a && !a.hidden && a.querySelector("svg")); });
        assert.ok(await dessin(), `${cle} : le dessin est là`);
        assert.ok((await annonce(s.p)).texte.includes(CORE.consigneDe(c)), `${cle} : la consigne`);
        await photo(s.p, `${f}-${cle}-dessin-1`);
        // (Le dessin à étapes de « Quotient et reste » : le multiple, puis le
        // quotient, qui s'écrit tout seul dans la dernière ligne ; il ne
        // reste que le reste à taper — une égalité vraie hors de la forme
        // n'y peut pas arriver. On vérifie que rien n'a changé : le dessin se
        // construit, la consigne reste.)
        const etapes = await appel(s.p, "etapesDessin");
        if (etapes) {
          for (let i = etapes.etape; i < etapes.reponses.length; i += 1) {
            const r = etapes.reponses[i].split("/").pop();
            await taper(s.p, r);
            await valider(s.p);
            if (i === etapes.reponses.length - 1) break;
            await pause(s.p, 900);
            assert.ok((await annonce(s.p)).texte.includes(CORE.consigneDe(c)), `${cle} : la consigne reste à l'étape ${i + 2}`);
          }
          const b = await bulle(s.p);
          assert.match(b.classe, /is-correct/, `${cle} : ${b.texte}`);
          assert.ok(await dessin(), `${cle} : le dessin reste`);
        } else {
          const vraie = vraieAutre(c);
          await repondre(s.p, vraie);
          await pause(s.p, 200);
          const b = await bulle(s.p);
          assert.match(b.classe, /is-vrai-mais/, `${cle} : ${b.texte}`);
          assert.equal(espaces(b.texte), espaces(CORE.refusDesCases(c, vraie.join("/"))));
          assert.ok(await dessin(), `${cle} : le dessin reste`);
          assert.equal((await appel(s.p, "calcul")).texte, c.texte, `${cle} : le même calcul attend`);
        }
        await photo(s.p, `${f}-${cle}-dessin-2`);
        await tient(s.p, largeur, hauteur, `${cle} avec le dessin`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} échec(s)` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
