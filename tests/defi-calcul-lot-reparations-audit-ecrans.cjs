// Recette des écrans du lot « réparations de l'audit élève » de Défi calcul
// (06/12/2026, planches RA-1, RA-2 et RA-3 validées par Gwenaël). La vraie
// page, servie en local ; le serveur de suivi simulé.
//
//   node tests/defi-calcul-lot-reparations-audit-ecrans.cjs
//   SORTIE=captures/ … : les captures.
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657) :
//   bilan      Mes calculs du jour : une étoile partie (2 faux), une
//              retrouvée au 2e calcul, cinq qui tiennent — « Tes étoiles du
//              jour · 6 gardées sur 7 », « un calcul raté : revient demain »,
//              « revient dans 2 semaines » ; l'étoile partie en
//              pointillés ;
//   carte      le lendemain : la case de l'étoile partie dorée en pointillés,
//              « partie, à regagner » ; son panneau aussi ;
//   encore     « Je m'entraîne » sur une étoile gagnée : « Sans risque pour
//              ton étoile. » ; sans aide, sans « Montre-moi » ; un faux : la
//              correction, « Avec le dessin », « Pareil, sans aide » ; la
//              fin : « Entraînement fini. », « Ton étoile ne change pas. » ;
//              la boîte de l'étoile n'a pas bougé ;
//   tours      J'apprends : deux tours ratés sur un cas, le cas suivant ; le
//              cas revient à la fin, au dessin ; deux tours ratés encore :
//              J'apprends s'arrête.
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
const CARTE = CORE.carte();
let JOUR = "2026-11-09";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const AVANT = process.env.AVANT === "1";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const BLEU = "rgb(7, 85, 184)";
const FORMATS = [["telephone", 390, 844], ["ordinateur", 1366, 657]];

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
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
let echecs = 0;
async function cas(nom, f) {
  if (process.env.SEUL && !nom.includes(process.env.SEUL)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
async function ouvrir(nav, base, largeur, hauteur, {reglages = {}, parcours = null, code = true, requete = ""} = {}) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(avecCode => { try { if (!sessionStorage.getItem("__recette")) { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("__recette", "1"); } if (avecCode) sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; }, code);
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages});
    if (c.lire) return ok({ok: true, existe: true, parcours: parcours || P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE + requete);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}

const reponse = p => p.evaluate(() => { const T = window.__MATHSGO_DEFI_CALCUL_TEST__; const C = window.MATHSGO_DEFI_CALCUL_CORE; const c = T.calcul(); return c ? C.ecrireReponse(c, c.reponse) : null; });
async function repondre(p, juste) {
  const r = juste ? await reponse(p) : "9999";
  await p.keyboard.type(String(r).replace(/[\s\u00a0\u202f]/g, ""));
  await pause(p, 100);
  await p.keyboard.press("Enter");
  await pause(p, 400);
}
async function suivant(p) { await pause(p, 2500); await p.click("#validate"); await pause(p, 3000); }
// Une écriture jamais vue : son exemple résolu d'abord (lot C3), puis « À toi ».
async function passerExemple(p) {
  const vu = espaces(await p.evaluate(() => document.querySelector("#question-count").textContent)) === "Un exemple";
  if (vu) { await pause(p, 600); await p.click("#validate"); await pause(p, 1200); }
  return vu;
}
const etat = p => p.evaluate(() => ({compte: document.querySelector("#question-count").textContent, fil: document.querySelector("#seance-fil").textContent,
  skip: document.querySelector("#skip").textContent, aide: !document.querySelector("#aide").hidden, expr: document.querySelector("#expression").textContent,
  jeu: !document.querySelector("#play").hidden, bouton: document.querySelector("#validate").textContent})).then(e => Object.assign(e, {compte: espaces(e.compte), fil: espaces(e.fil), expr: espaces(e.expr)}));


// Une progression : sept étoiles du CP gagnées du premier coup le 2 novembre
// (elles reviennent toutes le 9).
function progression() {
  let p = P.creerParcours();
  for (const cle of ["A1-1", "A1-4", "A1-5", "A1-6", "A10-1", "A2-1", "A1-2"]) {
    const [m, n] = cle.split("-");
    const nb = P.compteDeTentative(P.calculsDeTentative(CARTE, m, Number(n))).calculs;
    const joue = P.appliquerTentative(p, {module: m, niveau: Number(n), reponses: Array.from({length: nb}, () => ({juste: true, ms: 2000}))}, {aujourdhui: "2026-11-02", carte: CARTE});
    // (Une étoile encore fermée sur la carte serait refusée sans bruit.)
    assert.ok(joue.reussi, `${cle} : ${joue.refuse || "pas gagnée"}`);
    p = joue.parcours;
  }
  return p;
}
const cleDuCalcul = p => p.evaluate(() => { const c = window.__MATHSGO_DEFI_CALCUL_TEST__.calcul(); return c ? `${c.module}-${c.niveau}` : null; });
async function jouerJour(p, faux) {
  const vus = {};
  for (let i = 0; i < 40; i += 1) {
    const e = await etat(p);
    if (!e.jeu) return;
    if (e.bouton !== "Valider") { await p.click("#validate"); await pause(p, 1200); continue; }
    const cle = await cleDuCalcul(p);
    vus[cle] = (vus[cle] || 0) + 1;
    await repondre(p, !(faux[cle] && vus[cle] <= faux[cle]));
    await pause(p, 1200);
    const apres = await etat(p);
    if (apres.jeu && apres.bouton !== "Valider") { await p.click("#validate"); await pause(p, 1200); }
  }
}
async function cliquer(p, re) {
  const ok = await p.evaluate(src => { const r = new RegExp(src); const b = [...document.querySelectorAll("button")].find(x => x.getClientRects().length && r.test(x.innerText.replace(/\s+/g, " ").trim())); if (b) b.click(); return Boolean(b); }, re.source);
  assert.ok(ok, `le bouton ${re}`);
  await pause(p, 1200);
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch();
  const depart = progression();
  for (const [format, largeur, hauteur] of FORMATS) {
    console.log(`${format} (${largeur} × ${hauteur})`);
    let apres = null;
    await cas(`${format} · bilan des calculs du jour`, async () => {
      JOUR = "2026-11-09";
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {parcours: depart});
      await cliquer(p, /^(Continuer|Commencer)/);
      await jouerJour(p, {"A1-4": 2, "A2-1": 1});
      const t = await texte(p, "#result");
      assert.match(t, /^Calculs du jour : faits !/);
      assert.match(t, /Tes étoiles du jour 6 gardées sur 7/);
      const lignes = await p.evaluate(() => [...document.querySelectorAll(".ck-etoile-jour")].map(l => l.innerText.replace(/\s+/g, " ").trim()));
      assert.equal(lignes.length, 6);
      assert.match(lignes[0], /^Compléter : de 73 à 80 Un calcul raté : il revient demain$/);
      assert.equal(lignes.filter(l => / Revient dans 2 semaines$/.test(l)).length, 5);
      const pointilles = await p.evaluate(() => document.querySelector(".ck-ligne-partie svg path").getAttribute("stroke-dasharray"));
      assert.equal(pointilles, "2.6 2.2", "l'étoile partie, en pointillés");
      // (25/12/2026 : le bloc de l'étoile à gagner propose celle qui est partie, elle aussi en pointillés.)
      assert.equal(await texte(p, ".ck-a-gagner-nom small"), "Une étoile à regagner");
      assert.equal(await p.evaluate(() => document.querySelector(".ck-grande-case").classList.contains("partie")), true);
      await photo(p, `${format}-1-bilan`);
      apres = await appel(p, "parcours");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · la carte le lendemain : l'étoile partie en pointillés`, async () => {
      JOUR = "2026-11-10";
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {parcours: apres});
      const c = await p.evaluate(() => { const b = document.querySelector('#carte-lignes [data-cle="A1-4"]'); const s = getComputedStyle(b);
        return {classe: b.className, label: b.getAttribute("aria-label"), bord: s.borderTopStyle, couleur: s.borderTopColor, trait: b.querySelector("path").getAttribute("stroke-dasharray"),
          autres: document.querySelectorAll(".ck-case.partie").length}; });
      assert.match(c.classe, /\bpartie\b/);
      assert.equal(c.label, "Sommes jusqu’à 7 : partie, à regagner");
      assert.equal(c.bord, "dashed");
      assert.equal(c.couleur, "rgb(185, 127, 0)");
      assert.equal(c.trait, "2.6 2.2");
      assert.equal(c.autres, 1, "une seule étoile partie");
      await photo(p, `${format}-2-carte`);
      await tient(p, largeur, hauteur, "carte");
      await p.click('#carte-lignes [data-cle="A1-4"]');
      await pause(p, 800);
      assert.equal(await p.evaluate(() => document.querySelector("#panneau-titre path").getAttribute("stroke-dasharray")), "2.6 2.2");
      await photo(p, `${format}-3-panneau`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · « Je m'entraîne » à l'envers`, async () => {
      JOUR = "2026-11-10";
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, {parcours: apres});
      const boite = (await appel(p, "parcours")).modules.A1.b[5];
      await p.click('#carte-lignes [data-cle="A1-6"]');
      await pause(p, 800);
      assert.equal(await p.locator("#panneau-corps .ck-petits button[aria-label='Je m’entraîne. Sans risque pour ton étoile.']").count(), 1);
      await photo(p, `${format}-4-panneau`);
      await cliquer(p, /^Je m’entraîne$/);
      let e = await etat(p);
      const total = Number(e.compte.split(" sur ")[1]);
      assert.equal(e.compte, `Calcul 1 sur ${total}`);
      assert.equal(e.fil, "Sans aide");
      assert.equal(e.aide, false);
      assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector("#skip")).display), "none", "ni « Montre-moi » ni « Je ne sais pas »");
      await repondre(p, false);
      assert.equal((await etat(p)).bouton, "Suivant", "la correction");
      await photo(p, `${format}-5-correction`);
      await suivant(p);
      e = await etat(p);
      assert.equal(e.fil, "Avec le schéma");
      assert.equal(e.aide, true);
      assert.equal(e.compte, `Calcul 1 sur ${total}`);
      await photo(p, `${format}-6-dessin`);
      await tient(p, largeur, hauteur, "dessin");
      await repondre(p, true);
      await pause(p, 3000);
      e = await etat(p);
      assert.equal(e.fil, "Pareil, sans aide");
      assert.equal(e.aide, false);
      await repondre(p, true);
      await pause(p, 3000);
      e = await etat(p);
      assert.equal(e.compte, `Calcul 2 sur ${total}`);
      assert.equal(e.fil, "Sans aide");
      for (let i = 2; i <= total; i += 1) { await repondre(p, true); await pause(p, 3000); }
      const t = await texte(p, "#result");
      assert.match(t, /Entraînement fini\./);
      assert.match(t, new RegExp(`${total - 1} justes du premier coup sur ${total}`));
      assert.match(t, /Ton étoile ne change pas\. Le calcul raté, tu l’as refait avec le schéma, puis seul\./);
      await photo(p, `${format}-7-fin`);
      assert.equal((await appel(p, "parcours")).modules.A1.b[5], boite, "la boîte n'a pas bougé");
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    await cas(`${format} · J'apprends : deux tours par cas, puis la fin, puis l'arrêt`, async () => {
      JOUR = "2026-11-10";
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(p, "reprendre", "A1", 4, 2));
      await pause(p, 400);
      await passerExemple(p);
      let e = await etat(p);
      assert.match(e.compte, /^Cas 1 sur \d+$/);
      const tourRate = async () => {
        assert.equal((await etat(p)).fil, "Avec le schéma");
        await repondre(p, true); await pause(p, 3000);
        assert.equal((await etat(p)).fil, "Pareil, sans aide");
        await repondre(p, false); await suivant(p);
      };
      await repondre(p, false); await suivant(p);
      await tourRate();
      await tourRate();
      e = await etat(p);
      assert.notEqual(e.compte.split(" sur ")[0], "Cas 1", "deux tours ratés : le cas suivant");
      // Les autres cas, justes du premier coup ; le cas 1 revient à la fin, au dessin.
      for (let i = 0; i < 12; i += 1) {
        e = await etat(p);
        if (e.compte.startsWith("Cas 1 ")) break;
        await passerExemple(p);
        await repondre(p, true); await pause(p, 3000);
      }
      e = await etat(p);
      assert.match(e.compte, /^Cas 1 sur/);
      assert.equal(e.fil, "Avec le schéma");
      await tourRate();
      await repondre(p, true); await pause(p, 3000);
      assert.equal((await etat(p)).fil, "Pareil, sans aide");
      await repondre(p, false); await suivant(p);
      assert.equal((await etat(p)).jeu, false, "quatre tours ratés : J'apprends s'arrête");
      assert.match(await texte(p, "#result"), /demain|la prochaine fois/);
      await photo(p, `${format}-8-arret`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  // Relecture de Codex (P1) : une étoile par cœur (des cas d'un seul
  // calcul), tout faux — les pareils se jouent, J'apprends s'arrête avant
  // 40 calculs ; après un rechargement, les tours ratés sont gardés.
  await cas("ordinateur · tout faux sur une étoile par cœur : pas de boucle, les tours gardés au rechargement", async () => {
    JOUR = "2026-11-11";
    const {ctx, p, erreurs} = await ouvrir(nav, base, 1280, 900);
    assert.ok(await appel(p, "reprendre", "M1", 11, 1));
    await pause(p, 400);
    const fils = [];
    let calculs = 0;
    for (let i = 0; i < 90; i += 1) {
      const e = await etat(p);
      if (!e.jeu) break;
      if (await passerExemple(p)) continue;
      const en = await appel(p, "entrainement");
      // (Un dessin faux se reprend sur le même calcul : on compte les réponses.)
      fils.push(`${e.fil} (${e.compte})`);
      calculs = en ? en.joues + 1 : calculs + 1;
      await repondre(p, false); await suivant(p);
    }
    assert.equal((await etat(p)).jeu, false, `J'apprends s'arrête (${calculs} calculs : ${fils.join(" / ")})`);
    // (Lot T1 : le 40e calcul raté, un fait par cœur reçoit encore son dessin.)
    assert.ok(calculs <= 41, `${calculs} calculs : ${fils.join(" / ")}`);
    // Deux tours par cas : le pareil d'un cas vient juste après le cas suivant.
    assert.ok(fils.filter(f => f.startsWith("Pareil, sans aide")).length >= 8, fils.join(" / "));
    assert.ok(fils.slice(0, 12).some(f => f.startsWith("Pareil, sans aide")), fils.join(" / "));
    // Rechargé le même jour : le cas raté deux fois deux tours ne repart pas à zéro.
    await p.reload();
    for (let i = 0; i < 30; i += 1) await pause(p, 100);
    const garde = await p.evaluate(() => localStorage.getItem("mathsgo-defi-calcul-cas") || "");
    assert.match(garde, /"tours":\{[^}]*:2/, garde);
    // Repris : les cas qui ont déjà leurs deux tours passent à la fin.
    assert.ok(await appel(p, "reprendre", "M1", 11, 1));
    await pause(p, 400);
    await passerExemple(p);
    assert.equal((await etat(p)).fil, "Essaie seul", "le premier cas repris n'a pas encore ses deux tours");
    assert.deepEqual(erreurs, []);
    await ctx.close();
  });
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} échec(s)` : "Tout est vert.");
  process.exit(echecs ? 1 : 0);
})();
