// Recette des écrans du lot 5e-D de Défi calcul (04/12/2026, « l'audit de la
// 5e »). La vraie page, servie en local ; le serveur de suivi simulé (un
// élève connecté par code, la 5e ouverte par le professeur).
//
//   node tests/defi-calcul-lot-5e-D-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches).
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   tente     « Soustraire un relatif » : « 8 calculs · 7 justes pour gagner »
//             sous « Je tente » ; huit ronds, « 7 justes pour l'étoile »,
//             « Calcul k sur 8 » ; joué jusqu'au bout, gagné, « 8 justes sur
//             8 » ; à chaque calcul, la case seule a le bord bleu (règle 31)
//   neuves    « 5 − □ = 8 » avec son aide (« − □ = + 3 »), puis la
//             correction (« − □ = + 3, donc □ = −3 ») ; « 3 − (+8) = □ »
//   douze     « 3,6 ÷ 0,3 = □ » : la case tient 12 sans bouger
//   bord      la case seule a le bord bleu et le fond bleu clair partout : un
//             « Je tente » du CE1, J'apprends, J'écris (les lignes suivantes
//             restent grises), Mes calculs du jour ; une case à deux cases ;
//             la correction (vert, rouge) ne change pas
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const CARTE = CORE.carte();
const JOUR = "2026-12-04";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const BLEU = "rgb(7, 85, 184)";
const FOND = "rgb(242, 247, 255)";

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
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const texte = (p, s) => p.evaluate(sel => { const e = document.querySelector(sel); return e ? e.innerText : ""; }, s).then(espaces);
// Les étoiles d'avant dans la ligne, gagnées hier (« D'abord : … »).
function avantGagnees(cle) {
  const ligne = CORE.LIGNES[7].find(([, cles]) => cles.includes(cle))[1];
  let p = P.creerParcours();
  ligne.slice(0, ligne.indexOf(cle)).forEach(k => {
    const [m, n] = k.split("-");
    const reponses = Array.from({length: CORE.tailleTentative(k)}, () => ({juste: true, ms: 2000}));
    p = P.appliquerTentative(p, {module: m, niveau: +n, reponses}, {aujourdhui: "2026-12-03", carte: CARTE, palier: 7}).parcours;
  });
  return p;
}
async function ouvrir(nav, base, largeur, hauteur, parcours = null) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {"defi-calcul": {etage: 7}}});
    if (c.lire) return ok({ok: true, existe: true, parcours: parcours || P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
async function photo(p, nom) {
  if (!SORTIE) return;
  fs.mkdirSync(SORTIE, {recursive: true});
  await p.screenshot({path: path.join(SORTIE, `${nom}.png`)});
}
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
// La case où l'on tape : sa classe, son bord et son fond calculés (règle 31).
const laCase = p => p.evaluate(() => {
  const e = document.querySelector("#expression .inline-answer.est-active") || document.getElementById("inline-answer");
  if (!e) return null;
  const s = getComputedStyle(e);
  const b = e.getBoundingClientRect();
  return {id: e.id, classe: e.className, bord: s.borderTopColor, fond: s.backgroundColor, ombre: s.boxShadow, boite: [b.x, b.y, b.width, b.height].map(Math.round), texte: e.textContent.trim(), large: e.scrollWidth <= e.clientWidth + 1};
});
function bleue(k, quoi) {
  assert.ok(k, `${quoi} : une case`);
  assert.match(k.classe, /est-active/, `${quoi} : la case où l'on tape`);
  assert.equal(k.bord, BLEU, `${quoi} : le bord bleu`);
  assert.equal(k.fond, FOND, `${quoi} : le fond bleu clair`);
  assert.match(k.ombre, /inset/, `${quoi} : le bord épaissi par l'intérieur`);
}
const taper = async (p, t) => { for (const c of String(t).replace(/-/g, "−").replace(/[\s  ]/g, "")) if (/[0-9,−]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 80); };
const valider = async p => { await p.click("#validate"); await pause(p, 300); };
async function toucherEtoile(p, cle) {
  for (let n = 0; n < 10; n += 1) {
    if (await p.evaluate(c => Boolean(document.querySelector(`#carte-lignes [data-cle="${c}"]`)), cle)) break;
    const fait = await p.evaluate(n => { const b = document.querySelectorAll("#carte-etages button")[n]; if (b) b.click(); return Boolean(b); }, n);
    if (!fait) break;
    await pause(p, 300);
  }
  await p.click(`#carte-lignes [data-cle="${cle}"]`);
  await pause(p, 400);
}
const ronds = p => p.evaluate(() => {
  const l = document.querySelector("#escalier .ck-points");
  if (!l) return null;
  const r = [...l.querySelectorAll("i")].map(e => e.getBoundingClientRect());
  const mot = l.querySelector("span");
  return {nombre: r.length, mot: mot ? mot.textContent : "", lignes: new Set(r.map(b => Math.round(b.top))).size, droite: Math.max(...r.map(b => b.right)), largeur: innerWidth};
});

let echecs = 0;
async function cas(nom, f) {
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
// Un calcul d'une étoile, par son texte (dans les tirages de J'apprends).
const existe = (cle, t) => {
  for (let g = 1; g <= 400; g += 1) {
    const s = CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25});
    if ([...s, ...(s.reserve || [])].some(c => espaces(c.texte) === t)) return true;
  }
  return false;
};
// Une étoile du CP gagnée il y a huit jours : elle revient aujourd'hui dans
// Mes calculs du jour.
function avecRetour() {
  const cle = CORE.LIGNES[1][0][1][0];
  const [m, n] = cle.split("-");
  const reponses = Array.from({length: CORE.tailleTentative(cle)}, () => ({juste: true, ms: 2000}));
  return P.appliquerTentative(P.creerParcours(), {module: m, niveau: +n, reponses}, {aujourdhui: "2026-11-26", carte: CARTE}).parcours;
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot 5e-D « l'audit de la 5e »");
  assert.ok(existe("R4-2", "5 − □ = 8"), "« 5 − □ = 8 » est dans l'étoile");
  assert.ok(existe("R3-1", "3 − (+8) = □"), "« 3 − (+8) = □ » est dans l'étoile");
  assert.ok(existe("D15-2", "3,6 ÷ 0,3 = □"), "« 3,6 ÷ 0,3 = □ » est dans l'étoile");

  for (const [largeur, hauteur] of [[390, 844], [1366, 657]]) {
    const f = `${largeur}x${hauteur}`;

    await cas(`${f} « Soustraire un relatif » : 8 calculs · 7 justes, huit ronds, joué jusqu'au bout ; la case seule bleue à chaque calcul`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, avantGagnees("R3-1"));
      await toucherEtoile(s.p, "R3-1");
      const panneau = await texte(s.p, "#panneau-corps");
      assert.match(panneau, /8 calculs · 7 justes pour gagner/, panneau);
      await photo(s.p, `${f}-1-panneau`);
      await s.p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => b.textContent.trim().startsWith("Je tente")).click());
      await pause(s.p, 1500);
      for (let i = 0; i < 8; i += 1) {
        const c = await appel(s.p, "calcul");
        assert.ok(c, `calcul ${i + 1}`);
        const r = await ronds(s.p);
        assert.equal(r.nombre, 8, "huit ronds");
        assert.equal(espaces(r.mot), "7 justes pour l’étoile");
        assert.equal(r.lignes, 1, "les ronds sur une ligne");
        assert.ok(r.droite <= r.largeur, "rien ne sort à droite");
        assert.match(espaces(await s.p.evaluate(() => document.body.innerText)), new RegExp(`Calcul ${i + 1} sur 8`));
        bleue(await laCase(s.p), `${c.texte}`);
        if (i === 2) { await photo(s.p, `${f}-2-tente-calcul-3`); await tient(s.p, largeur, hauteur, "le « Je tente »"); }
        await taper(s.p, CORE.reponseEcrite(c));
        await valider(s.p);
        const k = await laCase(s.p);
        if (k && k.id === "inline-answer") assert.doesNotMatch(k.classe, /est-active/, "corrigée : plus la case où l'on tape");
        await pause(s.p, 2200);
      }
      await pause(s.p, 800);
      const fin = await texte(s.p, "#result");
      assert.match(fin, /8 justes sur 8/, fin);
      await photo(s.p, `${f}-3-tente-gagne`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });

    await cas(`${f} « 5 − □ = 8 » : l'aide « − □ = + 3 », la correction « donc □ = −3 »`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(s.p, "poser", "R4", 2, "5 − □ = 8", "image"));
      await pause(s.p, 700);
      const aide = await s.p.evaluate(() => { const a = document.getElementById("aide"); return a && !a.hidden ? a.innerHTML : ""; });
      assert.match(aide, />− □ = \+ 3</, "l'aide fait le lien");
      assert.doesNotMatch(aide, /donc/, "sans la réponse");
      bleue(await laCase(s.p), "5 − □ = 8");
      await tient(s.p, largeur, hauteur, "5 − □ = 8, l'aide");
      await photo(s.p, `${f}-4-trou-soustraction-aide`);
      await taper(s.p, "−2");
      await valider(s.p);
      await pause(s.p, 900);
      const correction = await s.p.evaluate(() => document.getElementById("aide").innerHTML);
      assert.match(correction, /− □ = \+ 3, donc □ = −3/, "la correction");
      await photo(s.p, `${f}-5-trou-soustraction-correction`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });

    await cas(`${f} « 3 − (+8) = □ » : se joue avec la touche « − »`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(s.p, "poser", "R3", 1, "3 − (+8) = □", "aucun"));
      await pause(s.p, 600);
      bleue(await laCase(s.p), "3 − (+8)");
      await photo(s.p, `${f}-6-moins-un-positif`);
      await taper(s.p, "−5");
      await valider(s.p);
      const k = await s.p.evaluate(() => document.getElementById("inline-answer").className);
      assert.match(k, /is-correct/);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });

    await cas(`${f} « 3,6 ÷ 0,3 = □ » : la case tient 12 sans bouger`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(s.p, "poser", "D15", 2, "3,6 ÷ 0,3 = □", "aucun"));
      await pause(s.p, 600);
      const avant = await laCase(s.p);
      bleue(avant, "3,6 ÷ 0,3");
      await taper(s.p, "12");
      const apres = await laCase(s.p);
      assert.equal(apres.texte, "12");
      assert.ok(apres.large, "12 tient dans la case");
      assert.deepEqual(apres.boite, avant.boite, "la case n'a pas bougé");
      await photo(s.p, `${f}-7-douze`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });

    await cas(`${f} le bord bleu partout : « Je tente » du CE1, J'apprends, J'écris, Mes calculs du jour, deux cases`, async () => {
      // « Je tente » d'une étoile du CE1.
      let s = await ouvrir(nav, base, largeur, hauteur);
      const ce1 = CORE.LIGNES[2][0][1][0].split("-");
      assert.ok(await appel(s.p, "tenter", ce1[0], +ce1[1]));
      await pause(s.p, 800);
      bleue(await laCase(s.p), `« Je tente » ${ce1.join("-")}`);
      await photo(s.p, `${f}-8-bord-ce1`);
      await s.ctx.close();
      // J'apprends (l'entraînement).
      s = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(s.p, "poser", "C2", 3, "12 + 54 ÷ 9 = □", "aucun"));
      await pause(s.p, 600);
      bleue(await laCase(s.p), "J'apprends");
      await s.ctx.close();
      // J'écris : la ligne qui se joue est bleue, les suivantes grises.
      s = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(s.p, "ecrire", "R4", 2, "lecon"));
      await pause(s.p, 800);
      bleue(await laCase(s.p), "J'écris");
      const grises = await s.p.evaluate(() => [...document.querySelectorAll("#expression .inline-answer.est-vide")].map(e => getComputedStyle(e).borderTopColor));
      assert.ok(grises.length >= 1 && grises.every(c => c === "rgb(213, 224, 232)"), `les lignes suivantes restent grises (${grises})`);
      await photo(s.p, `${f}-9-bord-jecris`);
      await s.ctx.close();
      // Mes calculs du jour.
      s = await ouvrir(nav, base, largeur, hauteur, avecRetour());
      await s.p.click("#carte-continuer");
      await pause(s.p, 2000);
      const retour = await appel(s.p, "calcul");
      assert.ok(retour, "un calcul du jour");
      bleue(await laCase(s.p), `Mes calculs du jour (${retour.texte})`);
      await photo(s.p, `${f}-10-bord-calculs-du-jour`);
      // La correction ne change pas : verte quand c'est juste.
      await taper(s.p, CORE.reponseEcrite(retour));
      await valider(s.p);
      const corrige = await s.p.evaluate(() => { const e = document.getElementById("inline-answer"); const c = getComputedStyle(e); return {classe: e.className, bord: c.borderTopColor}; });
      assert.match(corrige.classe, /is-correct/);
      assert.doesNotMatch(corrige.classe, /est-active/);
      assert.equal(corrige.bord, "rgb(20, 116, 71)", "le vert de la correction");
      await s.ctx.close();
      // Deux cases : la première bleue, l'autre grise.
      s = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(s.p, "poser", "M4", 9, "72 = □ × □", "aucun"));
      await pause(s.p, 600);
      const deux = await s.p.evaluate(() => [...document.querySelectorAll("#expression .inline-answer[data-partie]")].map(e => ({classe: e.className, bord: getComputedStyle(e).borderTopColor})));
      assert.equal(deux.length, 2);
      assert.equal(deux[0].bord, BLEU);
      assert.equal(deux[1].bord, "rgb(143, 181, 203)");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s).`); process.exit(1); }
  console.log("Tout est vert.");
})();
