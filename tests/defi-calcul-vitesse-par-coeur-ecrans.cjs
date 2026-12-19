// Recette du lot 14, « la vitesse du par cœur » (demande O5 de Gwenaël,
// planche V-1 validée le 19/12/2026) : la VRAIE page « Ma classe », au
// navigateur, sur une copie du VRAI serveur (PHP, SQLite), avec des élèves
// fabriqués par le VRAI moteur, à l'ordinateur (1366 × 657) et au téléphone
// (390 × 844). L'horloge de la page est arrêtée au lundi 25/01/2027.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-vitesse-par-coeur-ecrans.cjs
// Captures : SORTIE=<dossier> node tests/defi-calcul-vitesse-par-coeur-ecrans.cjs
// Safari : NAVIGATEUR=webkit node tests/defi-calcul-vitesse-par-coeur-ecrans.cjs
// Il faut php dans le PATH.
//
// Ce que la recette regarde, à chaque format (aucune erreur de page, rien ne
// sort sur le côté) :
//   Inès  13 étoiles par cœur gagnées à « Je tente », chacune à sa vitesse :
//         le bloc « Son par cœur » est sous les quatre chiffres, une ligne par
//         étoile, la plus lente d'abord (« 6,8 s », « lent »), puis « moyen »,
//         puis « rapide » ; chaque nom ouvre l'étoile en mode professeur ;
//         la ligne « Le plus lent : … » ;
//   Léa   seulement une étoile qui n'est pas « par cœur » : pas de bloc ;
//   Dylan rien reçu : pas de bloc.
"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.join(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const C = CORE.carte();
const SORTIE = process.env.SORTIE || "";
const WEBKIT = process.env.NAVIGATEUR === "webkit";
const AUJ = "2027-01-25";
const il_y_a = n => P.ajouterJours(AUJ, -n);

// Le serveur de la recette de la fiche d'un élève, repris tel quel.
const source = fs.readFileSync(path.join(RACINE, "tests/defi-calcul-lot-fiche-eleve-ecrans.cjs"), "utf8");
const demarrer = new Function("require", "fs", "path", "os", "cp", "assert", "RACINE", "AUJ",
  source.slice(source.indexOf("async function demarrer(etats)"), source.indexOf("function phpPresent()")) + "\nreturn demarrer;")(require, fs, path, os, cp, assert, RACINE, AUJ);

function journee(p, J, faire) {
  p = P.ouvrirSeance(p, C, {aujourdhui: J, alea: .5});
  p = faire(p);
  p = P.noterTemps(p, 420);
  if (P.seanceOuverte(p, J)) p = P.fermerSeance(p, C, {aujourdhui: J, force: true}).parcours;
  return p;
}
function tente(p, cle, J, ms) {
  const [module, n] = cle.split("-");
  const reponses = Array(CORE.tailleTentative(cle)).fill(null).map(() => ({juste: true, ms}));
  const x = P.appliquerTentative(p, {module, niveau: Number(n), reponses}, {aujourdhui: J, carte: C, seance: true, palier: 3, ouvertes: new Set([cle])});
  assert.ok(!x.refuse, `${cle} : Je tente accepté (${x.refuse})`);
  return x.parcours;
}
// [étoile, millisecondes de chaque réponse] : du plus rapide au plus lent,
// dans l'ordre de la carte.
const INES = [["A1-1", 1600], ["A1-4", 1900], ["A1-5", 4100], ["A1-6", 2200], ["A1-2", 2800],
  ["M1-1", 1800], ["M1-2", 3400], ["M4-3", 3900], ["M4-4", 4600], ["M4-5", 2300], ["M4-6", 2000], ["M4-7", 6800], ["M4-8", 1700]];
function fabriquerClasse() {
  let ines = P.creerParcours();
  INES.forEach(([cle, ms], i) => { ines = journee(ines, il_y_a(40 - 2 * i), p => tente(p, cle, il_y_a(40 - 2 * i), ms)); });
  assert.equal(P.vitessesDe(ines.vitesses).length, 13, "Inès : 13 vitesses notées");
  // Léa : une étoile qui n'est pas « par cœur » (type P) — rien de noté.
  const pas = "A2-1";
  assert.equal(C.modules.find(m => m.id === "A2").types[0], "P", "A2-1 n'est pas « par cœur »");
  let lea = P.creerParcours();
  lea = journee(lea, il_y_a(3), p => tente(p, pas, il_y_a(3), 2000));
  assert.equal(P.vitessesDe(lea.vitesses).length, 0, "Léa : rien de noté");
  return {"Inès": ines, "Léa": lea, Dylan: null};
}

function phpPresent() {
  try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; }
}

(async () => {
  if (!phpPresent()) { console.log("Lot 14 « la vitesse du par cœur » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const s = await demarrer(fabriquerClasse());
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  try {
    for (const [format, vp] of [["ordinateur", {width: 1366, height: 657}], ["telephone", {width: 390, height: 844}]]) {
      const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
      await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
      const page = await ctx.newPage();
      await page.clock.setFixedTime(new Date(`${AUJ}T04:00:00Z`));
      const erreurs = [];
      page.on("pageerror", e => erreurs.push(String(e)));
      await page.goto(s.url + "/prof/index.php");
      await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 3, null, {timeout: 60000});
      await page.evaluate(() => document.querySelector('[data-appli="defi-calcul"]').click());
      await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && document.querySelectorAll("#tableau tbody tr").length >= 3, null, {timeout: 60000});
      await page.waitForTimeout(800);
      const ouvrirFiche = async prenom => {
        await page.evaluate(p => [...document.querySelectorAll("#tableau button.lien-eleve")].find(x => x.textContent === p).click(), prenom);
        await page.waitForTimeout(800);
        await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi calcul"); t && t.click(); });
        await page.waitForFunction(() => document.querySelector("#fe-contenu .dcf-fiche"), null, {timeout: 30000});
        await page.waitForTimeout(300);
      };
      const fermerFiche = async () => { await page.keyboard.press("Escape"); await page.waitForTimeout(300); };
      const sansDebord = async quoi => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, `${format}, ${quoi} : rien ne sort sur le côté`);

      // Inès : le bloc, sous les chiffres.
      await ouvrirFiche("Inès");
      const lu = await page.evaluate(() => {
        const net = t => t.replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim();
        const bloc = document.querySelector("#fe-contenu .dcf-vitesse");
        if (!bloc) return null;
        const chiffres = document.querySelector("#fe-contenu .fiche-chiffres");
        let apres = chiffres.nextElementSibling;
        while (apres && apres.classList.contains("dc-alerte-ligne")) apres = apres.nextElementSibling;
        return {
          titre: net(bloc.querySelector("h3").textContent),
          bref: net(bloc.querySelector(".dcf-regle").textContent),
          sousLesChiffres: apres === bloc,
          lignes: [...bloc.querySelectorAll(".dcf-vite li")].map(li => ({
            sorte: li.className, nom: net(li.querySelector("a").textContent), href: li.querySelector("a").getAttribute("href") || "",
            s: net(li.querySelector(".dcf-vite-s").textContent), mot: net(li.querySelector(".dcf-vite-mot").textContent),
            petit: net(li.querySelector("small").textContent)}))
        };
      });
      assert.ok(lu, `${format} : Inès a le bloc « Son par cœur »`);
      assert.match(lu.titre, /^Son par cœur · le temps moyen d’une réponse juste \(ses 10 dernières\)/);
      assert.ok(lu.sousLesChiffres, `${format} : le bloc est juste sous les chiffres`);
      assert.equal(lu.lignes.length, 13, `${format} : une ligne par étoile`);
      const attendu = [...INES].sort((a, b) => b[1] - a[1]);
      lu.lignes.forEach((l, i) => {
        const [cle, ms] = attendu[i];
        const [module, n] = cle.split("-");
        const secondes = `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
        assert.equal(l.s, secondes, `${format}, ${cle} : ${secondes}`);
        assert.equal(l.mot, ms > 5000 ? "lent" : ms > 3000 ? "moyen" : "rapide", `${format}, ${cle} : le mot`);
        assert.equal(l.sorte, ms > 5000 ? "lent" : ms > 3000 ? "moyen" : "vite");
        assert.ok(l.href.includes(`module=${module}`) && l.href.includes(`niveau=${n}`) && l.href.includes("prof=1"), `${format}, ${cle} : le nom ouvre l'étoile en mode prof (${l.href})`);
        assert.match(l.petit, new RegExp(` · ${Math.min(CORE.tailleTentative(cle), 10)} réponses$`), `${format}, ${cle} : le nombre de réponses`);
      });
      assert.match(lu.bref, new RegExp(`^Le plus lent : ${lu.lignes[0].nom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}, 6,8 s\\.`));
      await sansDebord("Inès");
      if (SORTIE) {
        fs.mkdirSync(SORTIE, {recursive: true});
        await page.evaluate(() => { const z = document.querySelector("#fe-contenu .dcf-vitesse"); z.scrollIntoView({block: "start"}); let c = z.parentElement; while (c && c.scrollHeight <= c.clientHeight) c = c.parentElement; if (c) c.scrollTop -= 70; });
        await page.waitForTimeout(300);
        await page.screenshot({path: path.join(SORTIE, `par-coeur-${format}${WEBKIT ? "-safari" : ""}.png`)});
      }
      await fermerFiche();

      // Léa et Dylan : pas de bloc.
      for (const prenom of ["Léa", "Dylan"]) {
        await ouvrirFiche(prenom);
        assert.equal(await page.evaluate(() => !!document.querySelector("#fe-contenu .dcf-vitesse")), false, `${format}, ${prenom} : pas de bloc`);
        await fermerFiche();
      }
      assert.deepEqual(erreurs, [], `${format} : aucune erreur de page`);
      await ctx.close();
      console.log(`  ok  ${format}${WEBKIT ? " (Safari)" : ""} : Son par cœur`);
    }
  } finally {
    await nav.close();
    s.arreter();
  }
  console.log("Lot 14 « la vitesse du par cœur » : recette verte.");
})().catch(e => { console.error(e); process.exit(1); });
