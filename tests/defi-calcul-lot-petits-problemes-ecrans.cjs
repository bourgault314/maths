// Défi calcul, étoiles « Problèmes » : un élève CONNECTÉ, sur une copie du VRAI
// serveur (PHP, SQLite), puis son professeur (24/12/2026).
//
// Hors CI : node tests/defi-calcul-lot-petits-problemes-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit.
//
//   panneau   l'exemple d'une étoile ne se coupe ni à un trait d'union, ni entre
//             un nombre (ou la case) et le mot qui suit, du petit téléphone à l'ordinateur ;
//   gagner    huit problèmes justes à « Je tente » : l'étoile est sur la carte ET sur le serveur ;
//   demain    le jour du retour, sur un autre appareil : un problème de l'étoile revient,
//             jamais un énoncé déjà vu, et la réponse juste est notée ;
//   rater     un autre élève se trompe partout : pas d'étoile, ses erreurs sont gardées ;
//   prof      « Ma classe » : l'étoile gagnée, et les erreurs en toutes lettres.
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const playwright = require("playwright");
const {CORE, SORTIE, WEBKIT, net, servirLeSite, demarrer, phpPresent, ouvrirEleve} = require("./defi-calcul-lot-evaluation-ecrans.cjs");

const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");

const NOM = "Problèmes : tout mélangé";

// Les mots coupés dans la boîte : un mot (traits d'union compris) sur deux lignes.
const motsCoupes = page => page.evaluate(() => {
  const boite = document.querySelector("#panneau-corps .ck-exemple");
  const coupes = [];
  const noeuds = document.createTreeWalker(boite, NodeFilter.SHOW_TEXT);
  while (noeuds.nextNode()) {
    const n = noeuds.currentNode;
    for (const m of n.data.matchAll(/[^ \n]+/g)) {
      const r = document.createRange();
      r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
      if (new Set([...r.getClientRects()].filter(x => x.width > 1).map(x => Math.round(x.top))).size > 1) coupes.push(m[0]);
    }
  }
  return coupes;
});

const ouvrirPanneau = async (e, etage, nom) => {
  await e.p.evaluate(t => [...document.querySelectorAll("#carte-etages button")].find(b => b.textContent.replace(/\s+/g, " ").trim().startsWith(t)).click(), etage);
  await e.pause(600);
  await e.p.evaluate(t => [...document.querySelectorAll("#carte-lignes button")].find(b => (b.getAttribute("aria-label") || "").replace(/[\u00a0\u202f]/g, " ").startsWith(t)).click(), nom);
  await e.pause(400);
};
// Le début de chaque énoncé, sans fraction (elle se lit sur deux étages).
const chezElle = textes => textes.map(t => net(t).split(/[.?]/)[0]).filter(t => !/\d\/\d/.test(t));
const choisir = async (e, texte) => {
  await e.p.evaluate(t => [...document.querySelectorAll("#carte-panneau button")].find(b => b.textContent.replace(/[\u00a0\u202f]/g, " ").trim().startsWith(t)).click(), texte);
  await e.pause(900);
};

const principal = async () => {
  if (!phpPresent()) { console.log("Problèmes, élève connecté : PHP absent sur ce poste — la recette n'est pas jouée ici."); return; }
  const site = await servirLeSite();
  const origine = `http://127.0.0.1:${site.address().port}`;
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const s = await demarrer({"Lila": P.creerParcours(), "Noah": P.creerParcours()}, origine);
  const garde = prenom => { const l = s.lire(`SELECT donnees FROM progressions WHERE eleve_id = ${s.eleves[prenom].id} AND appli = 'defi-calcul'`); return l.length ? JSON.parse(l[0].donnees) : null; };
  const tel = {width: 390, height: 664};
  try {
    const lila = await ouvrirEleve(nav, origine, s, "Lila", tel);
    await ouvrirPanneau(lila, "3e", NOM);
    await lila.photo("problemes-1-panneau");
    for (const l of [320, 340, 360, 375, 390, 414, 430, 768, 1280]) {
      await lila.p.setViewportSize({width: l, height: 700});
      await lila.pause(100);
      assert.deepEqual(await motsCoupes(lila.p), [], `panneau à ${l} : aucun mot coupé`);
      assert.equal(await lila.p.evaluate(() => { const b = document.querySelector(".ck-exemple"); return b.scrollWidth <= b.clientWidth; }), true, `panneau à ${l} : rien ne sort`);
    }
    await lila.p.setViewportSize(tel);
    console.log("  ✓ panneau : aucun mot coupé, de 320 à 1280");

    await choisir(lila, "Je tente");
    const vus = [];
    for (let i = 0; i < 12; i += 1) { const c = await lila.repondre(true); if (!c) break; vus.push(c.texte); }
    assert.equal(vus.length, 8, "huit problèmes");
    assert.equal(new Set(vus).size, 8, "huit énoncés différents");
    for (let i = 0; i < 5; i += 1) await lila.pause(1000);
    await lila.photo("problemes-2-gagnee");
    const apres = garde("Lila");
    assert.equal(apres.modules.O9.g[0] > 0, true, "l'étoile est gagnée sur le serveur");
    assert.match(await lila.visible(), /Étoile gagnée.*8 justes sur 8.*Elle reviendra/i);
    console.log("  ✓ gagner : 8 problèmes, l'étoile est sur le serveur");

    // Le lendemain, puis le jour du retour, page rouverte.
    const aller = async jour => { await lila.p.clock.setSystemTime(new Date(`${jour}T10:00:00+04:00`)); await lila.recharger(); };
    await aller(P.ajouterJours("2027-01-25", 1));
    const lendemain = await lila.visible();
    assert.match(lendemain, /3e 1\/25/, "le lendemain : l'étoile est toujours là");
    assert.doesNotMatch(lendemain, /calculs? du jour/, "le lendemain : rien ne revient encore");
    const retour = apres.modules.O9.e[0];
    await aller(retour);
    assert.match(await lila.visible(), /4 calculs du jour, sur 1 étoile/, "le jour du retour");
    await lila.photo("problemes-3-retour");
    await lila.p.evaluate(() => document.getElementById("carte-continuer").click());
    await lila.pause(1500);
    await lila.photo("problemes-4-calcul-du-jour");
    const revenus = [];
    for (let i = 0; i < 4; i += 1) {
      const c = await lila.repondre(true);
      assert.ok(c && CORE.problemeLu(c.texte), `calcul du jour ${i + 1} : un problème (« ${c && c.texte} »)`);
      revenus.push(c.texte);
    }
    assert.equal(new Set(revenus).size, 4);
    revenus.forEach(t => assert.ok(!vus.includes(t), `jamais un énoncé déjà vu : ${t}`));
    for (let i = 0; i < 5; i += 1) await lila.pause(1000);
    await lila.photo("problemes-5-fin-du-jour");
    const suite = garde("Lila").modules.O9;
    assert.ok(suite.e[0] > retour && suite.b[0] > apres.modules.O9.b[0], `réussi : elle revient plus tard (${suite.e[0]})`);
    console.log(`  ✓ demain : rien le lendemain, 4 problèmes neufs le ${retour}, puis le ${suite.e[0]}`);

    // Noah se trompe : pas d'étoile, ses erreurs gardées.
    const noah = await ouvrirEleve(nav, origine, s, "Noah", tel);
    await ouvrirPanneau(noah, "3e", NOM);
    await choisir(noah, "Je tente");
    const rates = [];
    for (let i = 0; i < 40; i += 1) {
      const c = await noah.repondre(false);
      if (!c) break;
      if (!rates.includes(c.texte)) rates.push(c.texte);
      if (i === 0) await noah.photo("problemes-6-erreur");
      // (Les étapes de la correction : on les passe.)
      for (let k = 0; k < 12 && await noah.p.evaluate(() => /Suivant/.test(document.getElementById("validate").textContent)); k += 1) { await noah.p.evaluate(() => document.getElementById("validate").click()); await noah.pause(6000); }
    }
    for (let i = 0; i < 5; i += 1) await noah.pause(1000);
    await noah.photo("problemes-7-rate");
    const chezNoah = garde("Noah");
    assert.equal(rates.length, 8, "huit problèmes ratés");
    assert.equal(chezNoah.modules.O9.g[0] === 4 || chezNoah.modules.O9.b[0] > 0, false, "pas d'étoile");
    const bilan = (await noah.visible()).replace(/\u2060/g, "");
    assert.match(bilan, /0 juste sur 8.*Mes 8 erreurs/);
    assert.doesNotMatch(bilan, /P\d{3,};/, "les erreurs en toutes lettres");
    console.log("  ✓ rater : pas d'étoile, 8 erreurs gardées et relisibles");

    // Le professeur.
    for (const vp of [{width: 1366, height: 657}, tel]) {
      const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
      await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
      const page = await ctx.newPage();
      await page.clock.setFixedTime(new Date(`${vp === tel ? retour : "2027-01-25"}T06:00:00Z`));
      const erreurs = [];
      page.on("pageerror", e => erreurs.push(String(e)));
      await page.goto(s.url + "/prof/index.php");
      await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 2, null, {timeout: 60000});
      await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
      await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && document.querySelectorAll("#tableau tbody tr").length >= 2, null, {timeout: 60000});
      await page.waitForTimeout(800);
      for (const prenom of ["Lila", "Noah"]) {
        await page.evaluate(p => [...document.querySelectorAll("#tableau button.lien-eleve")].find(x => x.textContent === p).click(), prenom);
        await page.waitForTimeout(900);
        await page.evaluate(() => { const t = [...document.querySelectorAll("#fe-onglets button")].find(x => x.textContent.trim() === "Défi calcul"); if (t) t.click(); });
        await page.waitForTimeout(600);
        // (Tous les volets ouverts : ses semaines, ses erreurs, ses étoiles.)
        for (let k = 0; k < 3; k += 1) { await page.evaluate(() => document.querySelectorAll("#fe-contenu details:not([open])").forEach(d => { d.open = true; })); await page.waitForTimeout(150); }
        const fiche = net(await page.evaluate(() => document.getElementById("fe-contenu").innerText)).replace(/\u2060/g, "");
        if (prenom === "Lila") assert.match(fiche, /1 étoile gagnée.*Problèmes : tout mélangé/);
        else {
          assert.match(fiche, /aucune étoile gagnée.*Problèmes : tout mélangé.*8 calculs ratés gardés/);
          chezElle(rates).forEach(t => assert.ok(fiche.includes(t), `professeur : l'énoncé en entier (« ${t} »)`));
        }
        assert.doesNotMatch(fiche, /P\d{3,};|undefined|NaN/, `professeur, ${prenom} : pas de code brut`);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, `professeur, ${prenom} : rien ne sort`);
        if (SORTIE) await page.locator("#fe-contenu").screenshot({path: path.join(SORTIE, `problemes-prof-${vp.width}-${prenom}.png`)});
        await page.keyboard.press("Escape");
        await page.waitForTimeout(300);
      }
      assert.deepEqual(erreurs, []);
    }
    console.log("  ✓ prof : l'étoile de Lila, les huit énoncés ratés de Noah, à l'ordinateur et au téléphone");
    assert.deepEqual([...lila.erreurs, ...noah.erreurs], [], "aucune erreur de page");
  } finally { s.arreter(); await nav.close(); site.close(); }
};
principal().catch(e => { console.error(e); process.exit(1); });
