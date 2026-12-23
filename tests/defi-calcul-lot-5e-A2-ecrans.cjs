// Recette des écrans du lot 5e-A2 de Défi calcul (02/12/2026) : « Relatifs :
// + et − », la première ligne de « La 5e ». La vraie page, servie en local, un
// élève connecté par code (serveur de suivi simulé), ou un visiteur sans code.
//
//   node tests/defi-calcul-lot-5e-A2-ecrans.cjs
//   SORTIE=captures/ … : les captures.
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   carte     le réglage par défaut : six onglets, rien de la 5e ; « ?essai=1 »
//             sans code, et un élève réglé « jusqu'à la 5e » : sept onglets
//             (au téléphone, l'école puis le collège dessous), « La 5e » et
//             sa ligne de six étoiles ; le cadre ne bouge pas d'un onglet à
//             l'autre ;
//   touche    la touche « − » au milieu, au-dessus du « 2 », dans les six étoiles,
//             la virgule à droite dans « Relatifs décimaux » ; le pavé et la
//             touche « − » à la même place dans les six ; aucune touche « − »
//             dans une étoile de l'école ; « − » tapé après les chiffres se
//             met devant ; « - » au clavier ;
//   tente     « Je tente » de chaque étoile : une réponse négative juste, une
//             fausse (le signe oublié) ;
//   apprends  l'exemple de la leçon et J'écris (les deux lignes et le dessin)
//             de chaque étoile ; l'aide après une erreur.
// Le cadre tient entier à l'ordinateur ; rien ne sort sur le côté.
"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const ATTENDU = require("./outils-carte-attendue.cjs");
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const PAGE_ESSAI = "/outils/calcul_mental/defi_calcul_modules.html?test&essai=1";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = false;
const SEULEMENT = process.env.SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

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
async function ouvrir(nav, base, largeur, hauteur, {sansCode = false, page = PAGE, etage = 0} = {}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date("2026-12-02T09:00:00+04:00")});
  await p.addInitScript(sansCode => { try { localStorage.clear(); sessionStorage.clear(); if (!sansCode) sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; }, sansCode);
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: etage ? {"defi-calcul": {etage}} : {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + page);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
// (Lot 5e-A2 : « − » et « , » aussi, par leurs touches.)
const taper = async (p, t) => { for (const c of String(t).replace(/-/g, "−")) if (/[0-9,−]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 60); };
const valider = async p => { await p.click("#validate"); await pause(p, 200); };
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
// Les deux cases : leurs classes, leurs noms (lecteur d'écran), leur texte.
const cases = p => p.evaluate(() => [...document.querySelectorAll("#inline-answer-num, #inline-answer-den")].map(e => ({classe: e.className, nom: e.getAttribute("aria-label"), texte: e.textContent.trim()})));
// Une réponse en deux cases, au pavé : la première, Valider (la case vide), la seconde.
async function deuxCases(p, x, y) { await taper(p, x); await valider(p); await taper(p, y); }
// Une réponse juste, quel que soit le calcul (pour avancer dans un « Je tente »).
async function repondreJuste(p, calcul) {
  const ecrite = CORE.ecrireReponse(calcul, calcul.reponse);
  const parts = CORE.nombreDeCases ? (CORE.nombreDeCases(calcul.texte) >= 2 ? ecrite.split("/") : [ecrite]) : [ecrite];
  for (let i = 0; i < parts.length; i += 1) { await taper(p, parts[i]); await valider(p); }
  await pause(p, 1500);
}


let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
const ETOILES = [["R1", 1], ["R2", 1], ["R3", 1], ["R2", 2], ["R4", 1], ["R4", 2]];
// La place du pavé et des touches au-dessus (arrondie au pixel).
const places = p => p.evaluate(() => {
  const r = e => { if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
  const t = document.getElementById("touches");
  const signe = t.querySelector(".dc-touche-signe");
  const virgule = t.querySelector(".dc-touche-virgule");
  return {pave: r(document.querySelector("#question-card > .keypad")), deux: r(document.querySelector('#question-card > .keypad [data-key="2"]')), ligne: t.hidden ? null : r(t), signe: signe.hidden ? null : r(signe),
    virgule: t.hidden || virgule.style.visibility === "hidden" ? null : r(virgule)};
});
const reponseTapee = p => p.evaluate(() => (document.getElementById("inline-answer") || {}).textContent || "");

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot 5e-A2");
  for (const [largeur, hauteur] of [[390, 844], [1366, 657]]) {
    const f = `${largeur}x${hauteur}`;
    // (Lot « le jour validé » : la 5e est ouverte par défaut — ici, une classe réglée sur la 6e.)
    await cas(`${f} carte, classe réglée sur la 6e : six onglets, rien de la 5e`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {etage: 6});
      assert.equal(await s.p.evaluate(() => document.querySelectorAll("#carte-etages .ck-onglet").length), 6);
      assert.equal(await s.p.evaluate(() => [...document.querySelectorAll(".ck-ligne h3")].some(h => h.textContent.includes("Relatifs"))), false);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    for (const [qui, options] of [["?essai=1 sans code", {sansCode: true, page: PAGE_ESSAI}], ["élève réglé à la 5e", {etage: 7}]]) {
      await cas(`${f} carte, ${qui} : sept onglets, « La 5e » et ses six étoiles, le cadre ne bouge pas`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur, options);
        const onglets = await s.p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].map(o => o.textContent.trim()));
        assert.equal(onglets.length, options.etage || ATTENDU.OUVERTES, onglets.join(" | "));
        const tops = await s.p.evaluate(() => [...document.querySelectorAll("#carte-etages .ck-onglet")].map(o => Math.round(o.getBoundingClientRect().top)));
        // (Lot « onglet Séries », planche M-2 D : au téléphone aussi, un seul rang, qui glisse.)
        assert.equal(new Set(tops).size, 1, `une rangée : ${tops}`);
        const mesures = [];
        for (let i = 0; i < 7; i += 1) {
          await s.p.evaluate(k => document.querySelectorAll("#carte-etages .ck-onglet")[k].click(), i);
          await pause(s.p, 250);
          mesures.push(await s.p.evaluate(() => ({onglet: Math.round(document.querySelector("#carte-etages").getBoundingClientRect().top), continuer: Math.round(document.getElementById("carte-continuer").getBoundingClientRect().top),
            porteur: Math.round(document.getElementById("carte-porteur").getBoundingClientRect().top), large: document.documentElement.scrollWidth <= innerWidth})));
          if (i === 6) await photo(s.p, `${f}-carte-5e-${options.etage ? "eleve" : "essai"}`);
          if (i === 5) await photo(s.p, `${f}-carte-6e-${options.etage ? "eleve" : "essai"}`);
          await tient(s.p, largeur, hauteur, `onglet ${i + 1}`);
        }
        assert.equal(new Set(mesures.map(m => m.onglet)).size, 1, `les onglets ne bougent pas : ${JSON.stringify(mesures)}`);
        assert.equal(new Set(mesures.map(m => m.porteur)).size, 1, `la ceinture ne bouge pas : ${JSON.stringify(mesures)}`);
        if (largeur >= 1024) assert.equal(new Set(mesures.map(m => m.continuer)).size, 1, `« Continuer » ne bouge pas : ${JSON.stringify(mesures)}`);
        const ligne = await s.p.evaluate(() => { const l = [...document.querySelectorAll(".ck-ligne")].find(x => x.querySelector("h3").textContent.includes("Relatifs")); return l ? [...l.querySelectorAll(".ck-case")].map(c => c.dataset.cle) : null; });
        assert.deepEqual(ligne, ATTENDU.ligne(CORE, 7, "Relatifs"));
        const porteur = await s.p.evaluate(() => [document.querySelector("#carte-porteur .txt b").textContent, document.querySelector("#carte-porteur .txt span").textContent]);
        assert.equal(espaces(porteur[1]), ATTENDU.compte(CORE, 7)); // (lot 5e-B1 : huit de plus ; lot 5e-B2 : cinq de plus)
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
    await cas(`${f} la touche « − » : au milieu, au-dessus du « 2 », à la même place dans les six étoiles ; la virgule dans « Relatifs décimaux » ; rien à l'école`, async () => {
      const vues = [];
      for (const [id, n] of [...ETOILES, ["A1", 1], ["D5", 2]]) {
        const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
        assert.ok(await appel(s.p, "tenter", id, n), `${id}-${n}`);
        await pause(s.p, 600);
        vues.push([`${id}-${n}`, await places(s.p)]);
        if (id === "R1" || id === "R2" && n === 2 || id === "D5") await photo(s.p, `${f}-touches-${id}-${n}`);
        await tient(s.p, largeur, hauteur, `${id}-${n}`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      }
      const rel = vues.slice(0, 6);
      rel.forEach(([cle, v]) => { assert.ok(v.signe, `${cle} : la touche « − »`); assert.equal(Boolean(v.virgule), cle === "R2-2" || cle === "R4-1", `${cle} : la virgule`); });
      assert.equal(new Set(rel.map(([, v]) => JSON.stringify([v.pave[0], v.pave[2], v.pave[3], v.signe[0], v.signe[2], v.pave[1] - v.signe[1]]))).size, 1, `le pavé et la touche « − » ne bougent pas : ${JSON.stringify(rel)}`);
      const [, a] = rel[0];
      assert.ok(Math.abs((a.signe[0] + a.signe[2] / 2) - (a.deux[0] + a.deux[2] / 2)) <= 2, `la touche « − » est centrée au-dessus du « 2 » : ${JSON.stringify(a)}`);
      assert.ok(Math.abs(a.signe[2] - a.deux[2]) <= 8, `la touche « − » a la largeur d'une touche : ${JSON.stringify(a)}`);
      const [, d] = rel[3];
      assert.ok(d.virgule[0] > d.ligne[0] + d.ligne[2] / 2 - 4, "la virgule est à droite");
      // L'école : pas de « − » ; la virgule seule, sur toute la largeur.
      const [, ecole] = vues[6];
      assert.equal(ecole.signe, null, "A1-1 : pas de touche « − »");
      assert.equal(ecole.ligne, null, "A1-1 : pas de ligne de touches");
      const [, decimaux] = vues[7];
      assert.equal(decimaux.signe, null, "D5-2 : pas de touche « − »");
      assert.ok(decimaux.virgule && Math.abs(decimaux.virgule[2] - decimaux.ligne[2]) <= 1, `D5-2 : la virgule sur toute la largeur ${JSON.stringify(decimaux)}`);
    });
    await cas(`${f} « − » tapé après les chiffres se met devant ; une 2e fois, il s'en va ; « - » au clavier`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
      await appel(s.p, "tenter", "R1", 1);
      await pause(s.p, 600);
      await taper(s.p, "12");
      await s.p.click('#play [data-key="−"]'); await pause(s.p, 60);
      assert.equal(espaces(await reponseTapee(s.p)), "−12");
      await s.p.click('#play [data-key="−"]'); await pause(s.p, 60);
      assert.equal(espaces(await reponseTapee(s.p)), "12");
      await s.p.keyboard.press("-"); await pause(s.p, 60);
      assert.equal(espaces(await reponseTapee(s.p)), "−12");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    for (const [id, n] of ETOILES) {
      await cas(`${f} ${id}-${n} « Je tente » : juste, puis le signe oublié`, async () => {
        for (const mode of ["juste", "signe"]) {
          const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
          assert.ok(await appel(s.p, "tenter", id, n));
          await pause(s.p, 600);
          // Un calcul dont la réponse n'est pas 0 (le signe compte).
          let c = await appel(s.p, "calcul");
          for (let k = 0; k < 8 && (c.reponse === 0 || mode === "signe" && c.reponse > 0); k += 1) { await repondreJuste(s.p, c); c = await appel(s.p, "calcul"); }
          if (mode === "juste") await photo(s.p, `${f}-${id}-${n}-tente`);
          const r = mode === "juste" ? c.reponse : -c.reponse;
          await taper(s.p, CORE.ecrireReponse(c, r).replace(/[  ]/g, ""));
          await valider(s.p);
          // (La case passe au vert ou au rouge : on l'attend, une machine chargée est lente.)
          const voulu = mode === "juste" ? "is-correct" : "is-wrong";
          let classe = "";
          for (let k = 0; k < 20 && !classe.includes(voulu); k += 1) { await pause(s.p, 100); classe = await s.p.evaluate(() => document.getElementById("inline-answer").className); }
          await photo(s.p, `${f}-${id}-${n}-tente-${mode}`);
          await tient(s.p, largeur, hauteur, `${id}-${n} ${mode}`);
          assert.ok(classe.includes(mode === "juste" ? "is-correct" : "is-wrong"), `${c.texte} → ${r} : ${classe}`);
          assert.deepEqual(s.erreurs, []);
          await s.ctx.close();
        }
      });
      await cas(`${f} ${id}-${n} entraînement avec le dessin : le signe oublié, l'aide le dit`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
        const c = CORE.genererTentative(`${id}-${n}`, {graine: 7}).find(x => x.reponse < 0);
        assert.ok(await appel(s.p, "poser", id, n, c.texte, "image"), c.texte);
        await pause(s.p, 600);
        await photo(s.p, `${f}-${id}-${n}-aide`);
        await tient(s.p, largeur, hauteur, "l'aide");
        await taper(s.p, CORE.ecrireReponse(c, -c.reponse).replace(/[\u202f\u00a0]/g, ""));
        await valider(s.p);
        await pause(s.p, 300);
        await photo(s.p, `${f}-${id}-${n}-aide-signe`);
        // Soustraire (R3-1) : les jetons à manipuler prennent la place de la phrase.
        const dit = espaces(await s.p.evaluate(() => `${document.getElementById("answer-feedback").textContent} ${document.getElementById("aide").textContent}`));
        assert.match(dit, id === "R3" ? /pas le signe|Ajouter une paire/ : /pas le signe/);
        await tient(s.p, largeur, hauteur, "le signe oublié");
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
      await cas(`${f} ${id}-${n} J'apprends : l'exemple, puis J'écris (deux lignes et le dessin)`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
        assert.ok(await appel(s.p, "apprendre", id, n));
        await pause(s.p, 900);
        await photo(s.p, `${f}-${id}-${n}-exemple`);
        await tient(s.p, largeur, hauteur, "l'exemple");
        await s.ctx.close();
        const e = await ouvrir(nav, base, largeur, hauteur, {etage: 7});
        assert.ok(await appel(e.p, "ecrire", id, n, "lecon"));
        await pause(e.p, 700);
        await photo(e.p, `${f}-${id}-${n}-ecris-1`);
        await tient(e.p, largeur, hauteur, "J'écris, ligne 1");
        const lecon = CORE.niveauDe(`${id}-${n}`).niveau.apprends.ecris;
        for (let k = 0; k < lecon.etapes.length; k += 1) {
          await taper(e.p, CORE.ecrireReponse(lecon.etapes[k], lecon.etapes[k].reponse).replace(/[  ]/g, ""));
          await valider(e.p);
          await pause(e.p, 400);
          await photo(e.p, `${f}-${id}-${n}-ecris-${k + 2}`);
          await tient(e.p, largeur, hauteur, `J'écris, ligne ${k + 2}`);
        }
        assert.deepEqual(e.erreurs, []);
        await e.ctx.close();
      });
    }
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} cas en échec.` : "Tout est vert.");
  process.exitCode = echecs ? 1 : 0;
})();
