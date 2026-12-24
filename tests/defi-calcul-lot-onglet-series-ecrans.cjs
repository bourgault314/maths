// Défi calcul, lot « onglet Séries » (23/12/2026 ; planches M-2 D, M-3, S-1,
// S-2 et S-3, validées par Gwenaël les 20 et 23/12) : TOUTE la chaîne au
// navigateur, sur une copie du VRAI serveur (PHP, SQLite) et la VRAIE page.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-onglet-series-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit.
//
// Ce que la recette regarde (aucune erreur de page, rien ne sort sur le côté) :
//   visiteur   « ⭐ Mon parcours | 📝 Séries » à la place du logo ; « Commencer »
//              seul ; au téléphone, les ceintures sur UN rang, celle qu'on regarde
//              au milieu ; « Séries » : Je fais le point ouvert, puis « Pour la
//              classe » (Une étoile au tableau, Projeter une série) ;
//   projeter   « Cocher tout le CE1 », une ligne, « Tout décocher » ; 10 calculs,
//              sans minuteur, réponse après chaque calcul : le tableau, la
//              réponse, le corrigé (10 lignes), « Quitter » ; rechargée, la
//              dernière série est retrouvée ;
//   éteint     (réglage de la classe fermé, le défaut) l'élève à code n'a pas
//              d'onglets, l'encadré du travail du professeur est sur la carte ;
//   allumé     les onglets à la place du titre, la pastille « 1 » sur « Séries »,
//              plus d'encadré sur la carte ; dans « Séries », le travail du
//              professeur d'abord, puis Je fais le point ; jamais « Pour la classe ».
"use strict";
const assert = require("node:assert/strict");
const path = require("path");
const playwright = require("playwright");
const R = path.join(__dirname, "defi-calcul-lot-evaluation-ecrans.cjs");
const {CLASSE, CORE, SORTIE, WEBKIT, servirLeSite, demarrer, phpPresent, ouvrirEleve} = require(R);
const P = require(path.join(__dirname, "../outils/calcul_mental/defi_calcul_mon_parcours.js"));

const telephone = {width: 390, height: 844};
const ordinateur = {width: 1366, height: 657};
const net = t => String(t || "").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim();

// Un visiteur sans code : 34 étoiles gagnées en 6e et 5e, rangées dans l'appareil.
function visiteur() {
  const carte = CORE.carte();
  let p = P.creerParcours();
  let jour = "2026-11-20", n = 0;
  for (const etage of [6, 7]) for (const m of carte.modules) m.paliers.forEach((x, i) => {
    if (x !== etage || n >= 34) return;
    const r = P.appliquerTentative(p, {module: m.id, niveau: i + 1, reponses: Array.from({length: 12}, () => ({juste: true, ms: 2000}))}, {aujourdhui: jour, carte, palier: 10});
    if (r && r.reussi) { p = r.parcours; n += 1; if (n % 4 === 0) jour = P.ajouterJours(jour, 1); }
  });
  return p;
}

async function ouvrirVisiteur(nav, site, parcours, vp) {
  const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2, hasTouch: vp.width <= 620, isMobile: !WEBKIT && vp.width <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.addInitScript(([cle, v]) => { try { if (!localStorage.getItem(cle)) localStorage.setItem(cle, v); } catch (e) {} window.open = () => null; }, [P.CLE_STOCKAGE, JSON.stringify(parcours)]);
  await p.route("https://suivi.mathsgo.re/**", r => r.abort().catch(() => {}));
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(String(e)));
  const charger = async () => { await p.goto(site + "/outils/calcul_mental/defi_calcul_modules.html"); await p.waitForFunction(() => !document.getElementById("ecran-carte").classList.contains("en-attente"), null, {timeout: 60000}); await p.waitForTimeout(400); };
  await charger();
  return {p, ctx, erreurs, charger};
}

const vu = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; }, sel);
const texte = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ""; }, sel).then(net);
const sansDebord = async (p, vp, quoi) => assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), vp.width, `${quoi} : rien ne sort sur le côté`);
const photo = async (p, nom) => { if (SORTIE) await p.screenshot({path: path.join(SORTIE, `series-${nom}.png`)}); };

const principal = async () => {
  if (!phpPresent()) { console.log("Lot « onglet Séries » : PHP absent sur ce poste — la recette n'est pas jouée ici."); return; }
  const site = await servirLeSite();
  const origine = `http://127.0.0.1:${site.address().port}`;
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const parcours = visiteur();
  let s = null;
  try {
    // ----- Le visiteur sans code -----
    for (const vp of [telephone, ordinateur]) {
      const nom = vp === telephone ? "visiteur (téléphone)" : "visiteur (ordinateur)";
      const v = await ouvrirVisiteur(nav, origine, parcours, vp);
      const p = v.p;
      assert.equal(await vu(p, "#dc-onglets"), true, `${nom} : les onglets`);
      assert.equal(await texte(p, "#dc-onglets"), "⭐ Mon parcours 📝 Séries", `${nom} : les deux onglets`);
      assert.equal(await vu(p, ".topbar .brand"), false, `${nom} : plus de logo, les onglets à sa place`);
      assert.equal(await vu(p, "#lien-retour"), true, `${nom} : la flèche de retour reste`);
      assert.equal(await p.evaluate(() => document.getElementById("onglet-parcours").getAttribute("aria-pressed")), "true");
      assert.equal(await vu(p, "#carte-continuer"), true, `${nom} : « Commencer »`);
      assert.equal(await p.evaluate(() => document.getElementById("carte-point")), null, `${nom} : plus de bouton « Je fais le point » sur la carte`);
      assert.equal(await vu(p, "#acc-prof"), false, `${nom} : « Mode professeur » n'est plus en bas de la carte`);
      if (vp === telephone) {
        const rang = await p.evaluate(() => {
          const e = document.getElementById("carte-etages");
          const b = [...e.children].map(x => x.getBoundingClientRect());
          const ici = e.querySelector(".ck-onglet.ici").getBoundingClientRect(), r = e.getBoundingClientRect();
          return {hauts: new Set(b.map(x => Math.round(x.top))).size, glisse: e.scrollWidth > e.clientWidth, milieu: Math.abs((ici.left + ici.right) / 2 - (r.left + r.right) / 2)};
        });
        assert.equal(rang.hauts, 1, `${nom} : les ceintures sur un seul rang`);
        assert.ok(rang.glisse, `${nom} : le rang glisse`);
        // (La ceinture regardée au milieu, sauf au bord du rang.)
        await p.locator("#carte-etages .ck-onglet", {hasText: "5e"}).first().click();
        await p.waitForTimeout(300);
        const m = await p.evaluate(() => { const e = document.getElementById("carte-etages"); const ici = e.querySelector(".ck-onglet.ici").getBoundingClientRect(), r = e.getBoundingClientRect(); return Math.abs((ici.left + ici.right) / 2 - (r.left + r.right) / 2); });
        assert.ok(m < 4, `${nom} : la ceinture touchée (5e) au milieu du rang (${m} px)`);
      }
      await sansDebord(p, vp, `${nom}, la carte`);
      await photo(p, `1-visiteur-carte-${vp.width}`);
      await p.click("#onglet-series");
      await p.waitForTimeout(400);
      assert.equal(await p.evaluate(() => document.getElementById("onglet-series").getAttribute("aria-pressed")), "true");
      assert.equal(await vu(p, "#carte-lignes"), false, `${nom}, Séries : la carte s'efface`);
      assert.equal(await vu(p, "#carte-continuer"), false, `${nom}, Séries : pas de « Commencer »`);
      assert.match(await texte(p, "#series-point"), /^📝 Je fais le point Sur quoi \? ◉ Toutes mes étoiles 34 étoiles gagnées choisi .* Combien de calculs \? 10 20 30 Sans aide\. À la fin : ton score et tes erreurs\. Tes étoiles restent à toi\. Je commence · 20 calculs$/, `${nom}, Séries : Je fais le point, ouvert`);
      assert.equal(await texte(p, "#series-classe"), "🧑‍🏫 Pour la classe Une étoile au tableau Toutes les étoiles, avec leurs aides › Projeter une série Les calculs défilent, réponses sur le cahier ›");
      assert.equal(await p.evaluate(() => document.getElementById("acc-prof").getAttribute("href")), "?prof=1");
      await sansDebord(p, vp, `${nom}, Séries`);
      await photo(p, `2-visiteur-series-${vp.width}`);
      if (vp === ordinateur) {
        // « Projeter une série » (planche S-2).
        await p.click("#series-projeter");
        await p.waitForTimeout(300);
        assert.equal(await vu(p, "#series-point"), false, "Projeter : Je fais le point s'efface");
        assert.equal(await vu(p, "#series-classe"), false, "Projeter : « Pour la classe » aussi");
        assert.equal(await p.evaluate(() => document.getElementById("pj-lancer").disabled), true, "rien de coché : on ne projette pas");
        assert.equal(await texte(p, "#pj-cochees"), "Aucune étoile cochée.");
        await p.selectOption("#pj-etage", "2");
        await p.waitForTimeout(200);
        assert.equal(await texte(p, "#pj-toute"), "Cocher tout le CE1");
        await p.click("#pj-toute");
        await p.waitForTimeout(200);
        const ce1 = await p.evaluate(() => document.querySelectorAll(".pj-ligne button[data-cle]").length);
        assert.equal(await p.evaluate(() => document.querySelectorAll('.pj-ligne button[data-cle][aria-pressed="true"]').length), ce1, "tout le CE1 coché d'un geste");
        assert.equal(await texte(p, "#pj-cochees"), `${ce1} étoiles cochées · Tout décocher`);
        assert.equal(await texte(p, "#pj-toute"), "Décocher tout le CE1");
        await p.click("#pj-vider");
        await p.waitForTimeout(200);
        assert.equal(await texte(p, "#pj-cochees"), "Aucune étoile cochée.");
        // Une ligne entière (« toute la ligne »), puis la 6e : les cochées restent.
        await p.click(".pj-ligne .pj-tout >> nth=0");
        await p.waitForTimeout(200);
        const ligne = await p.evaluate(() => document.querySelector(".pj-ligne").querySelectorAll("button[data-cle]").length);
        await p.selectOption("#pj-etage", "6");
        await p.waitForTimeout(200);
        await p.click(".pj-ligne button[data-cle] >> nth=0");
        await p.waitForTimeout(200);
        assert.equal(await texte(p, "#pj-cochees"), `${ligne + 1} étoiles cochées (dont ${ligne} dans une autre ceinture) · Tout décocher`);
        await p.click('#pj-calculs button[data-valeur="10"]');
        await p.waitForTimeout(150);
        assert.equal(await texte(p, "#pj-lancer"), "Projeter au tableau · 10 calculs");
        await sansDebord(p, vp, "Projeter, le choix");
        await photo(p, "3-projeter-choix");
        await p.click("#pj-lancer");
        await p.waitForTimeout(500);
        assert.equal(await p.evaluate(() => document.getElementById("dcp-tableau").open), true, "le tableau s'ouvre");
        // Le vrai plein écran (relecture Codex du 23/12 : la norme refuse le <dialog>, d'où le bloc #dcp-plein).
        if (!WEBKIT) assert.equal(await p.evaluate(() => document.fullscreenElement && document.fullscreenElement.id), "dcp-plein", "le tableau passe en plein écran");
        assert.match(await texte(p, ".dcp-haut"), /Calcul 1 sur 10 Quitter le tableau$/);
        assert.equal(await p.evaluate(() => document.querySelectorAll(".dcp-numeros button").length), 10);
        assert.equal(await vu(p, "#dcp-reponse"), true, "« Réponse » (après chaque calcul)");
        await photo(p, "4-projeter-calcul");
        await p.keyboard.press("Space");
        await p.waitForTimeout(200);
        assert.equal(await texte(p, "#dcp-dit"), "La réponse");
        assert.equal(await p.evaluate(() => /^\?prof=1&module=.+&niveau=\d+$/.test(document.getElementById("dcp-aide").getAttribute("href"))), true, "« Voir l'aide de l'étoile » ouvre le mode professeur");
        // Après un clic sur « Suivant », le clavier marche encore (relecture Codex 2).
        await p.click("#dcp-suivant");
        await p.waitForTimeout(150);
        await p.keyboard.press("ArrowRight");
        await p.waitForTimeout(150);
        assert.equal(await texte(p, "#dcp-dit"), "La réponse", "→ après « Suivant » montre la réponse");
        for (let i = 0; i < 25 && await vu(p, "#dcp-suivant"); i += 1) { await p.click("#dcp-suivant"); await p.waitForTimeout(60); }
        assert.equal(await p.evaluate(() => document.querySelectorAll("#dcp-corrige li").length), 10, "le corrigé : 10 lignes");
        assert.equal(await p.evaluate(() => [...document.querySelectorAll("#dcp-corrige li")].every(li => li.querySelector(".dcp-rep, .dcp-rep-ligne"))), true, "chaque ligne a sa réponse");
        await photo(p, "5-projeter-corrige");
        await p.click("#dcp-quitter");
        await p.waitForTimeout(300);
        assert.equal(await p.evaluate(() => document.getElementById("dcp-tableau").open), false, "« Quitter le tableau »");
        if (!WEBKIT) assert.equal(await p.evaluate(() => Boolean(document.fullscreenElement)), false, "et sort du plein écran");
        // Rechargée : la dernière série est retrouvée sur cet ordinateur.
        await v.charger();
        await p.click("#onglet-series");
        await p.waitForTimeout(300);
        await p.click("#series-projeter");
        await p.waitForTimeout(300);
        assert.equal(await texte(p, "#pj-cochees"), `${ligne + 1} étoiles cochées (dont ${ligne} dans une autre ceinture) · Tout décocher`, "rechargée : la dernière série revient");
        assert.equal(await p.evaluate(() => document.querySelector("#pj-calculs .on").dataset.valeur), "10");
        await p.click("#pj-retour");
        await p.waitForTimeout(300);
        assert.equal(await vu(p, "#series-point"), true, "« ← Séries » revient");
      }
      await p.click("#onglet-parcours");
      await p.waitForTimeout(300);
      assert.equal(await vu(p, "#carte-lignes"), true, `${nom} : « Mon parcours » ramène la carte`);
      assert.deepEqual(v.erreurs, [], `${nom} : aucune erreur de page`);
      await v.ctx.close();
    }

    // ----- L'élève à code (Noah, 60 étoiles), un travail du professeur -----
    s = await demarrer(Object.fromEntries(Object.entries(CLASSE).map(([n, e]) => [n, e.parcours])), origine);
    {
      const ctx = await nav.newContext({viewport: {width: 1366, height: 800}});
      await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); }, await s.connexion());
      const page = await ctx.newPage();
      await page.goto(s.url + "/prof/index.php");
      await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 2, null, {timeout: 60000});
      await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
      await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && !document.getElementById("dc-eval").hidden, null, {timeout: 60000});
      await page.waitForTimeout(800);
      await page.evaluate(() => { const c = document.getElementById("dc-eval"); c.open = true; c.dispatchEvent(new Event("toggle")); });
      await page.waitForFunction(() => Boolean(document.getElementById("dcv-ouvrir-entrainement")), null, {timeout: 20000});
      await page.click('#dc-eval .dc-paliers-choix button[data-liste="choix"]');
      await page.waitForFunction(() => Boolean(document.getElementById("dcx-etage")), null, {timeout: 10000});
      const ligne = CORE.carte().lignes.find(l => l.etage === 6 && l.cles.length >= 2);
      await page.selectOption("#dcx-etage", "6");
      await page.click(`.dcx-ligne button[data-cle="${ligne.cles[0]}"]`);
      await page.click(`.dcx-ligne button[data-cle="${ligne.cles[1]}"]`);
      await page.click("#dcv-ouvrir-entrainement");
      await page.waitForFunction(() => document.getElementById("boite-oui").getClientRects().length > 0, null, {timeout: 10000});
      await page.click("#boite-oui");
      await page.waitForTimeout(2500);
      await ctx.close();
    }
    const attendreEncadre = async (el, quoi) => { for (let i = 0; i < 40; i += 1) { if (await el.p.evaluate(() => /Ton professeur te demande/.test(document.getElementById("carte-evaluation").innerText))) return; await el.p.clock.runFor(500); await el.p.waitForTimeout(40); } assert.fail(quoi); };
    for (const vp of [telephone, ordinateur]) {
      const nom = `Noah (${vp === telephone ? "téléphone" : "ordinateur"})`;
      // Éteint (le défaut) : comme avant.
      await s.api({action: "classes.modifier", classe_id: s.classe, reglages: {"defi-calcul": {point: 0}}}, await s.connexion());
      let el = await ouvrirEleve(nav, origine, s, "Noah", vp);
      await attendreEncadre(el, `${nom}, éteint : l'encadré du professeur`);
      assert.equal(await vu(el.p, "#dc-onglets"), false, `${nom}, éteint : pas d'onglets`);
      assert.equal(await vu(el.p, ".ec-titre"), true, `${nom}, éteint : le titre « Défi calcul »`);
      assert.equal(await vu(el.p, "#carte-evaluation"), true, `${nom}, éteint : l'encadré sur la carte`);
      assert.equal(await vu(el.p, "#carte-lignes"), true);
      await sansDebord(el.p, vp, `${nom}, éteint`);
      await photo(el.p, `6-eteint-${vp.width}`);
      await el.ctx.close();
      // Allumé : les onglets, la pastille, le travail dans « Séries ».
      await s.api({action: "classes.modifier", classe_id: s.classe, reglages: {"defi-calcul": {point: 1}}}, await s.connexion());
      el = await ouvrirEleve(nav, origine, s, "Noah", vp);
      await attendreEncadre(el, `${nom}, allumé : le travail du professeur`);
      for (let i = 0; i < 20 && !await vu(el.p, "#dc-onglets"); i += 1) { await el.p.clock.runFor(500); await el.p.waitForTimeout(40); }
      assert.equal(await vu(el.p, "#dc-onglets"), true, `${nom}, allumé : les onglets`);
      assert.equal(await vu(el.p, ".ec-titre"), false, `${nom}, allumé : les onglets à la place du titre`);
      assert.equal(await texte(el.p, "#onglet-pastille"), "1", `${nom}, allumé : la pastille « 1 »`);
      assert.equal(await vu(el.p, "#onglet-pastille"), true);
      assert.equal(await vu(el.p, "#carte-evaluation"), false, `${nom}, allumé : plus d'encadré sur la carte`);
      assert.equal(await vu(el.p, "#carte-lignes"), true);
      await sansDebord(el.p, vp, `${nom}, allumé`);
      await photo(el.p, `7-allume-carte-${vp.width}`);
      await el.p.click("#onglet-series");
      await el.p.waitForTimeout(400);
      assert.equal(await vu(el.p, "#carte-evaluation"), true, `${nom}, Séries : le travail du professeur`);
      const ordre = await el.p.evaluate(() => document.getElementById("carte-evaluation").getBoundingClientRect().bottom <= document.getElementById("series-point").getBoundingClientRect().top);
      assert.ok(ordre, `${nom}, Séries : le travail du professeur d'abord, puis Je fais le point`);
      assert.match(await texte(el.p, "#series-point"), /^📝 Je fais le point Sur quoi \?/);
      assert.equal(await vu(el.p, "#series-classe"), false, `${nom} : jamais « Pour la classe »`);
      assert.equal(await vu(el.p, "#acc-prof"), false, `${nom} : jamais « Mode professeur »`);
      await sansDebord(el.p, vp, `${nom}, Séries`);
      await photo(el.p, `8-allume-series-${vp.width}`);
      assert.deepEqual(el.erreurs, [], `${nom} : aucune erreur de page`);
      await el.ctx.close();
    }
    console.log(`Lot « onglet Séries » : recette réussie${WEBKIT ? " (Safari)" : ""}.`);
  } finally {
    await nav.close();
    if (s) s.arreter();
    site.close();
  }
};
principal().catch(e => { console.error(e); process.exit(1); });
