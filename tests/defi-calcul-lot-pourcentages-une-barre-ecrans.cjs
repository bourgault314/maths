// Recette des écrans du lot E « les pourcentages en une barre » (14/12/2026 ;
// planches 9 et 21 de la relecture de l'audit GPT, validées par Gwenaël).
// La vraie page, servie en local ; le serveur de suivi simulé.
//
//   node tests/defi-calcul-lot-pourcentages-une-barre-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-pourcentages-une-barre-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches).
//   LENT=8 (Chromium) : le processeur ralenti 8 fois, comme une machine lente.
//
// À toutes les tailles (360 × 740 à 1440 × 900), « Avec le
// dessin » de « Composer un pourcentage », « Le pourcentage cherché »,
// « Augmenter », « Diminuer », joué question par question :
//   - en bas, UNE seule question, en gros (« 10 % de 30 = 30 ÷ 10 = □ ») ;
//     au-dessus, le calcul de départ en petit gris quand la question n'est
//     pas lui, son « ? » écrit à la fin ;
//   - dans la barre, un seul « ? », celui de la question : ce qui est tapé
//     s'y écrit pendant la frappe ; juste, il passe au vert et la question
//     suivante arrive ;
//   - la touche « , » quand une question a une réponse à virgule.
// Puis « On te montre » de « Le pourcentage cherché » et la correction
// d'un « Sans aide » faux deux fois (la barre entière).
// Rien ne sort sur le côté ; à l'ordinateur, le cadre tient entier.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const JOUR = "2026-12-14";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
// (Toutes les tailles : petit téléphone, téléphone bas et haut, tablette, deux ordinateurs.)
const FORMATS = [["petit-tel", 360, 740], ["tel-bas", 390, 664], ["telephone", 390, 844], ["tablette", 810, 980], ["ordinateur", 1366, 657], ["grand-ordi", 1440, 900]];
const HUIT = {"defi-calcul": {etage: 8}};
// [étoile, nom, texte du calcul] : une sorte de chaque, les demi-cases comprises.
const CALCULS = [
  ["P3-1", "dizaines", "90 % de 30 = □"],
  ["P3-1", "demi-case", "15 % de 30 = □"],
  ["P3-2", "trois-cases", "18 = □ % de 60"],
  ["P3-2", "case-et-demie", "9 = □ % de 60"],
  ["P4-2", "trente", "20 augmenté de 30 % = □"],
  ["P4-2", "quart", "60 augmenté de 25 % = □"],
  ["P4-3", "quarante", "50 diminué de 40 % = □"],
  ["P4-3", "cinq", "70 diminué de 5 % = □"]
];

const PLANCHE_27 = [
  ["P4-1", "baisse", "Baisse de 60 % : × □"],
  ["P4-1", "hausse", "Hausse de 15 % : × □"],
  ["P4-1", "lire-baisse", "× 0,92 : baisse de □ %"],
  ["P4-1", "lire-hausse", "× 1,3 : hausse de □ %"],
  ["P5-1", "deux-parts", "20 partagé en 3 : 2 → □ et □"],
  ["P5-1", "trois-parts", "60 partagé en 2 : 3 : 5 → □, □ et □"],
  ["P5-1", "une-part", "En 7 : 9, la 1re part vaut 14. La 2e vaut □."],
  ["P8-1", "ecart", "En 4 : 7, la 2e part a 9 de plus. La 1re vaut □."]
];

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
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
let echecs = 0;
async function cas(nom, f) {
  if (process.env.SEUL && !nom.includes(process.env.SEUL)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.stack || e).split("\n").slice(0, 6).join("\n      ")}`); }
}
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 2, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  if (process.env.LENT && process.env.NAVIGATEUR !== "webkit") { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", {rate: +process.env.LENT}); }
  await p.clock.install({time: new Date(`${JOUR}T09:00:00+04:00`)});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: HUIT});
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
const taper = async (p, t) => { for (const c of String(t).replace(/-/g, "−").replace(/[\s  ]/g, "")) if (/[0-9,−]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 80); };
const valider = async p => { await p.click("#validate"); await pause(p, 300); };
const virguleVue = p => p.evaluate(() => { const t = document.querySelector('#play [data-key=","]'); return Boolean(t) && !t.closest("[hidden]") && getComputedStyle(t).visibility !== "hidden" && getComputedStyle(t).display !== "none"; });
// Ce que dit le bas : les lignes de questions, la question, le rappel du calcul.
const bas = p => p.evaluate(() => {
  const e = document.getElementById("expression");
  const rappel = e.querySelector(".dc-une-calcul");
  const lignes = e.querySelectorAll(".lg > span.ici, .lg > span.faite, .lg > span.apres, .lg > span.revelee");
  return {une: e.classList.contains("dc-une"), lignes: lignes.length, rappel: rappel ? rappel.innerText : null, tout: e.innerText};
});
// Le dessin : les « ? », ce que recopie le miroir.
const dessin = p => p.evaluate(() => {
  const svg = document.querySelector("#aide > svg");
  if (!svg) return null;
  const textes = [...svg.querySelectorAll("text")].map(t => t.textContent);
  const miroirs = [...svg.querySelectorAll(".dc-miroir")].map(t => t.textContent);
  return {une: svg.classList.contains("dc-gabarit-une"), points: textes.filter(t => t.trim() === "?").length, miroirs, textes};
});

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot E « les pourcentages en une barre »");
  for (const [format, largeur, hauteur] of FORMATS) {
    for (const [cle, nom, calcul] of CALCULS) {
      await cas(`${format} « Avec le schéma » de ${cle} (${nom}, ${calcul}) : une question à la fois, la réponse se range dans la barre`, async () => {
        const [m, n] = cle.split("-");
        const s = await ouvrir(nav, base, largeur, hauteur);
        assert.ok(await appel(s.p, "poser", m, +n, calcul, "image"), calcul);
        await pause(s.p, 700);
        const c = await appel(s.p, "calcul");
        const etapes = CORE.dessinAEtapesDe(c).etapes;
        assert.ok(etapes.length >= 2, `${calcul} : au moins deux questions`);
        for (let i = 0; i < etapes.length; i += 1) {
          const e = etapes[i];
          const b = await bas(s.p);
          assert.equal(b.une, true, "une question à la fois");
          assert.equal(b.lignes, 1, `${calcul}, question ${i + 1} : une seule ligne en bas (${b.tout})`);
          assert.ok(espaces(b.tout).includes(espaces(e.texte).replace(" □", "").split(" = ")[0]), `${b.tout} / ${e.texte}`);
          if (i === 0) assert.match(espaces(b.tout), /÷ 10 =/, "le « ÷ 10 » est dit");
          const rappelAttendu = espaces(e.texte) !== espaces(c.texte);
          assert.equal(b.rappel !== null, rappelAttendu, `${calcul}, question ${i + 1} : le calcul de départ en petit (${b.rappel})`);
          if (rappelAttendu) assert.match(espaces(b.rappel), /\?/, `${b.rappel} : son « ? »`);
          const d = await dessin(s.p);
          assert.equal(d.une, true, "la barre unique");
          assert.equal(d.points, 1, `${calcul}, question ${i + 1} : un seul « ? » dans la barre (${d.textes.join(" | ")})`);
          assert.equal(d.miroirs.length, 1, "un miroir");
          const ecrite = CORE.reponseEcrite(e);
          if (/,/.test(ecrite)) assert.equal(await virguleVue(s.p), true, `${ecrite} : la touche « , »`);
          await photo(s.p, `${format}-${cle}-${nom}-${i + 1}a-question`);
          await taper(s.p, ecrite);
          const apres = await dessin(s.p);
          assert.equal(espaces(apres.miroirs[0]), espaces(ecrite), `${calcul}, question ${i + 1} : ce qui est tapé s'écrit dans la barre`);
          await photo(s.p, `${format}-${cle}-${nom}-${i + 1}b-tape`);
          await tient(s.p, largeur, hauteur, `${calcul}, question ${i + 1}`);
          await valider(s.p);
          await pause(s.p, 300);
        }
        const fin = await bas(s.p);
        if (fin.rappel !== null) assert.ok(espaces(fin.rappel).endsWith(`= ${espaces(CORE.reponseEcrite(c))}`), `le calcul de départ complété : ${fin.rappel}`);
        const d = await dessin(s.p);
        assert.equal(d.points, 0, "à la fin, plus de « ? »");
        await photo(s.p, `${format}-${cle}-${nom}-9-fini`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
    // Planche 27 : le coefficient, partager selon un ratio, ratios : l'écart.
    for (const [cle, nom, calcul] of PLANCHE_27) {
      await cas(`${format} « Avec le schéma » de ${cle} (${nom}, ${calcul}) : une question à la fois, jamais deux « ? » de valeurs différentes`, async () => {
        const [m, n] = cle.split("-");
        const s = await ouvrir(nav, base, largeur, hauteur);
        assert.ok(await appel(s.p, "poser", m, +n, calcul, "image"), calcul);
        await pause(s.p, 700);
        const c = await appel(s.p, "calcul");
        const etapes = CORE.dessinAEtapesDe(c).etapes;
        assert.equal(etapes.length, 2, calcul);
        const ratio = cle !== "P4-1";
        for (let i = 0; i < 2; i += 1) {
          const e = etapes[i];
          const b = await bas(s.p);
          assert.equal(b.une, true, "une question à la fois");
          assert.ok(espaces(b.tout).includes(espaces(e.texte).replace(/ □.*$/, "").split(" = ")[0].split(" → ")[0]), `${b.tout} / ${e.texte}`);
          const d = await dessin(s.p);
          const q = d.textes.join(" ").split("?").length - 1;
          if (ratio) assert.equal(q, 0, `${calcul}, question ${i + 1} : aucun « ? » (${d.textes.join(" | ")})`);
          else if (i === 0) assert.ok(q >= 1 && q === d.miroirs.length, `${calcul} : les « ? » recopient la case (${d.textes.join(" | ")})`);
          else assert.equal(q, 1, `${calcul}, question 2 : un seul « ? » (${d.textes.join(" | ")})`);
          await photo(s.p, `${format}-${cle}-${nom}-${i + 1}a-question`);
          const cases = Array.isArray(e.attendus) && e.cases ? e.attendus : null;
          if (cases) {
            for (let j = 0; j < cases.length; j += 1) {
              await s.p.locator("#expression .inline-answer").nth(j).click();
              await pause(s.p, 80);
              await taper(s.p, CORE.formaterNombre(cases[j]));
            }
          } else {
            const ecrite = CORE.reponseEcrite(e);
            if (/,/.test(ecrite)) assert.equal(await virguleVue(s.p), true, `${ecrite} : la touche « , »`);
            await taper(s.p, ecrite);
            if (!ratio && i === 0) assert.ok((await dessin(s.p)).miroirs.every(t => espaces(t) === espaces(ecrite)), "ce qui est tapé s'écrit sur la barre");
          }
          await photo(s.p, `${format}-${cle}-${nom}-${i + 1}b-tape`);
          await tient(s.p, largeur, hauteur, `${calcul}, question ${i + 1}`);
          await valider(s.p);
          await pause(s.p, 300);
          if (i === 0 && ratio) {
            const u = String(c.module === "P8" ? c.px.m : c.px.u);
            const apres = await dessin(s.p);
            assert.ok(apres.textes.filter(t => t.trim() === u).length >= 2, `${calcul} : ${u} rangé dans les cases (${apres.textes.join(" | ")})`);
          }
        }
        assert.match(await texte(s.p, "#answer-feedback"), /Bravo|Juste|Oui/i, "le calcul est juste");
        const d = await dessin(s.p);
        assert.equal(d.textes.join(" ").split("?").length - 1, 0, "à la fin, plus de « ? »");
        await photo(s.p, `${format}-${cle}-${nom}-9-fini`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
    await cas(`${format} « Avec le schéma » de « Retrouver le taux d'évolution » : un seul « ? », le taux`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(s.p, "poser", "P4", 4, "De 140 à 168, c’est une hausse de □ %.", "image"));
      await pause(s.p, 700);
      const d = await dessin(s.p);
      assert.equal(d.textes.join(" ").split("?").length - 1, 1, d.textes.join(" | "));
      await photo(s.p, `${format}-P4-4-taux`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    await cas(`${format} « On te montre » de « Trouver le pourcentage » : la barre et ses questions`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(s.p, "montrer", "P3", 2));
      await pause(s.p, 900);
      const d = await dessin(s.p);
      assert.ok(d && d.une, "la barre unique");
      assert.ok(d.points <= 1, "un seul « ? »");
      await photo(s.p, `${format}-lecon-P3-2`);
      await tient(s.p, largeur, hauteur, "On te montre");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    await cas(`${format} « Sans aide » faux deux fois : la correction montre la barre entière, sans « ? »`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur);
      assert.ok(await appel(s.p, "poser", "P4", 2, "20 augmenté de 30 % = □", "aucun"));
      await pause(s.p, 700);
      // (Faux, puis encore faux si la page le demande : la correction vient.)
      for (let k = 0; k < 2; k += 1) {
        if (await s.p.evaluate(() => document.querySelector('#play [data-key="7"]').disabled)) break;
        await taper(s.p, "7"); await valider(s.p); await pause(s.p, 600);
      }
      const d = await dessin(s.p);
      assert.ok(d && d.une, "la barre unique");
      assert.equal(d.points, 0, "la correction écrit tout");
      assert.equal(d.miroirs.length, 0);
      await photo(s.p, `${format}-correction-P4-2`);
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} écran(s) en échec` : "Tout est juste.");
  process.exit(echecs ? 1 : 0);
})();
