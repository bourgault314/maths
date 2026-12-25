// Défi calcul : la dernière réponse, donnée pendant qu'un envoi est déjà en
// route, puis l'appli cachée, fermée ou quittée (25/12/2026). Au navigateur,
// sur une copie du VRAI serveur (PHP, SQLite). Écran de téléphone 390 × 664.
//
// Hors CI : node tests/defi-calcul-derniere-reponse-ecrans.cjs
// Un seul cas : CAS=<nom>. Safari : NAVIGATEUR=webkit.
//
//   cachee       l'appli passe derrière une autre : la réponse part toute seule ;
//   fermee       l'appli est fermée pour de bon : la réponse est gardée ici, elle part au retour ;
//   deconnexion  « Se déconnecter » : la réponse part avant la sortie ;
//   ailleurs     pareil, un autre appareil a écrit entre-temps : rien ne s'écrase ;
//   grosse       pareil, le navigateur refuse l'envoi de fermeture (progression trop grosse) ;
//   partage      sans réseau, puis un autre élève sur le même appareil : rien ne part à son
//                nom ni pour le premier ; le premier revient, sa réponse part ;
//   muet         le serveur ne répond plus : la sortie n'attend pas plus de deux secondes.
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const playwright = require("playwright");
const {CLASSE, WEBKIT, servirLeSite, demarrer, phpPresent, ouvrirEleve} = require("./defi-calcul-lot-evaluation-ecrans.cjs");
const P = require(path.join(__dirname, "../outils/calcul_mental/defi_calcul_mon_parcours.js"));

const principal = async () => {
  if (!phpPresent()) { console.log("Dernière réponse : PHP absent sur ce poste — la recette n'est pas jouée ici."); return; }
  const site = await servirLeSite();
  const origine = `http://127.0.0.1:${site.address().port}`;
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const echecs = [];
  const jouerCas = async (nom, scenario) => {
    if (process.env.CAS && !process.env.CAS.split(",").includes(nom)) return;
    const s = await demarrer({"Inès": CLASSE["Inès"].parcours, "Noah": CLASSE["Noah"].parcours}, origine);
    let ctx = null;
    try {
      const e = await ouvrirEleve(nav, origine, s, "Inès", {width: 390, height: 664});
      ctx = e.ctx;
      const o = {s, e, p: e.p, envois: [], retenir: false, muet: false, retenues: []};
      // Les envois de progression : notés, et leur RÉPONSE retenue au besoin
      // (le serveur a déjà écrit : c'est le réseau lent du téléphone).
      o.brancher = async p => {
        // (La page repart vers l'espace élève en se déconnectant : ici, elle reste.)
        await p.route(u => u.hostname === "suivi.mathsgo.re" && !u.pathname.startsWith("/api/"), r => { o.sortie = true; return r.fulfill({status: 204, body: ""}); });
        await p.route("https://suivi.mathsgo.re/api/parcours.php", async r => {
          const brut = r.request().postData();
          const corps = JSON.parse(brut);
          if (corps.lire || e.reseau.coupe) { await r.fallback(); return; }
          const retenue = o.retenir;
          o.retenir = false;
          const reponse = await fetch(s.url + "/api/parcours.php", {method: "POST", headers: {"Content-Type": "text/plain;charset=UTF-8", Origin: origine}, body: brut});
          const texte = await reponse.text();
          o.envois.push({code: corps.code, base: corps.base_revision, statut: reponse.status});
          if (o.muet) return;
          if (retenue) await new Promise(ok => o.retenues.push(ok));
          await r.fulfill({status: reponse.status, headers: {"Content-Type": "application/json", "Access-Control-Allow-Origin": origine}, body: texte}).catch(() => {});
        });
      };
      await o.brancher(o.p);
      // (Le WebKit d'essai ne laisse pas lire le contenu d'un envoi de fermeture : ici, un envoi ordinaire à la place.)
      if (WEBKIT) {
        const relais = () => { navigator.sendBeacon = (adresse, corps) => { corps.text().then(body => fetch(adresse, {method: "POST", headers: {"Content-Type": "text/plain;charset=UTF-8"}, body})).catch(() => {}); return true; }; };
        await o.p.addInitScript(relais);
        await o.p.evaluate(relais);
      }
      o.lacher = async () => { o.retenues.splice(0).forEach(ok => ok()); await o.p.waitForTimeout(150); };
      o.attendre = async secondes => { for (let i = 0; i < secondes * 2; i += 1) { await e.pause(500); await o.p.waitForTimeout(60); } };
      o.ici = () => o.p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.parcours());
      o.enBase = prenom => { const l = s.lire(`SELECT donnees, revision FROM progressions WHERE appli = 'defi-calcul' AND eleve_id = ${s.eleves[prenom].id}`)[0]; return {parcours: JSON.parse(l.donnees), revision: Number(l.revision)}; };
      // Vrai si le serveur a tout ce que `parcours` contient.
      o.arrive = (prenom, parcours) => !P.recevoir(parcours, o.enBase(prenom).parcours, {aujourdhui: "2027-01-25"}).apporte;
      o.code = () => o.p.evaluate(() => sessionStorage.getItem("mathsgo-suivi-code") || "");
      o.sortir = () => o.p.evaluate(() => document.querySelector("#suivi-repere .sortie").click());
      o.voir = etat => o.p.evaluate(etat => {
        Object.defineProperty(document, "visibilityState", {configurable: true, get: () => etat});
        document.dispatchEvent(new Event("visibilitychange"));
      }, etat);
      o.commencer = async () => {
        await o.p.evaluate(() => [...document.querySelectorAll("button")].find(b => b.getClientRects().length && /^(Commencer|Continuer|Je commence)/.test(b.innerText.trim())).click());
        await o.attendre(1);
      };
      // Une réponse part et sa confirmation traîne ; l'élève répond encore.
      o.reponsePendantLEnvoi = async () => {
        await o.commencer();
        assert.ok(await e.repondre(true), "un calcul du jour est posé");
        await o.attendre(2);
        const avant = o.envois.length;
        o.retenir = true;
        assert.ok(await e.repondre(true));
        for (let i = 0; i < 20 && !o.retenues.length; i += 1) await o.attendre(.5);
        assert.equal(o.retenues.length, 1, "un envoi est en route");
        assert.equal(o.envois.length, avant + 1);
        // (Répondue à l'instant : son envoi groupé, 0,7 seconde après, n'est pas encore parti.)
        const calcul = await o.p.evaluate(() => { const c = window.__MATHSGO_DEFI_CALCUL_TEST__.calcul(); return {ecrit: window.MATHSGO_DEFI_CALCUL_CORE.ecrireReponse(c, c.reponse), rang: [...document.querySelectorAll(".dc-choix-case")].filter(b => b.getClientRects().length).length ? c.reponse : -1}; });
        assert.equal(calcul.rang, -1, "un calcul à taper");
        await o.p.keyboard.type(String(calcul.ecrit).replace(/[\s\u00a0\u202f]/g, "").replace(/−/g, "-"));
        await e.pause(100);
        await o.p.keyboard.press("Enter");
        await e.pause(100);
        const ici = await o.ici();
        assert.equal(o.arrive("Inès", ici), false, "la dernière réponse n'est pas encore au serveur");
        return ici;
      };
      // Un élève entre dans CET onglet, comme par Mon espace.
      o.entrer = async prenom => {
        await o.p.addInitScript(({code, marque}) => { try { if (!sessionStorage.getItem(marque)) { sessionStorage.setItem(marque, "1"); sessionStorage.setItem("mathsgo-suivi-code", code); } } catch (_) {} }, {code: s.eleves[prenom].code, marque: `essai-${Math.random()}`});
        await e.recharger();
        await o.attendre(3);
      };
      await scenario(o);
      assert.deepEqual(e.erreurs, [], `${nom} : aucune erreur de page`);
      console.log(`${nom} : bon`);
    } catch (erreur) {
      echecs.push(nom);
      console.log(`${nom} : RATÉ — ${erreur.message.split("\n").slice(0, 6).join(" / ")}`);
    } finally { if (ctx) await ctx.close(); s.arreter(); }
  };
  try {
    await jouerCas("cachee", async o => {
      const ici = await o.reponsePendantLEnvoi();
      await o.voir("hidden");
      await o.attendre(1);
      await o.lacher();
      await o.attendre(1);
      assert.ok(o.arrive("Inès", ici), "l'appli cachée, la dernière réponse est partie");
      // Revenu au premier plan, plus rien n'attend : rien ne repart en boucle.
      await o.voir("visible");
      await o.attendre(3);
      const {revision} = o.enBase("Inès");
      await o.attendre(5);
      assert.equal(o.enBase("Inès").revision, revision, "rien ne repart pour rien");
    });

    await jouerCas("fermee", async o => {
      const ici = await o.reponsePendantLEnvoi();
      // La page meurt : ni réponse lue, ni envoi de fermeture arrivé.
      o.e.reseau.coupe = true;
      await o.p.evaluate(() => { navigator.sendBeacon = () => true; });
      await o.p.goto("about:blank");
      await o.lacher();
      assert.equal(o.arrive("Inès", ici), false);
      o.e.reseau.coupe = false;
      await o.entrer("Inès");
      assert.ok(o.arrive("Inès", ici), "au retour, la réponse gardée est partie");
    });

    await jouerCas("deconnexion", async o => {
      const ici = await o.reponsePendantLEnvoi();
      await o.sortir();
      assert.equal(await o.code(), "", "déconnecté tout de suite à l'écran");
      await o.lacher();
      await o.attendre(1);
      assert.ok(o.arrive("Inès", ici), "la dernière réponse est arrivée");
      assert.equal(o.sortie, true, "puis il est revenu à Mon espace");
    });

    await jouerCas("ailleurs", async o => {
      const ici = await o.reponsePendantLEnvoi();
      // Un autre appareil d'Inès gagne une étoile pendant l'envoi.
      const {parcours, revision} = o.enBase("Inès");
      const ailleurs = P.noterRate(parcours, {module: "A1", niveau: 1, texte: "3 + 4 = □", ecrit: "8", attendue: "7", activite: 4}, {aujourdhui: "2027-01-25", minute: 5});
      const r = await fetch(o.s.url + "/api/parcours.php", {method: "POST", body: JSON.stringify({code: o.s.eleves["Inès"].code, appli: "defi-calcul", parcours: ailleurs, base_revision: revision})});
      assert.equal(r.status, 200);
      await o.sortir();
      await o.lacher();
      await o.attendre(1.5);
      assert.ok(o.arrive("Inès", ici), "la dernière réponse est arrivée");
      assert.ok(o.arrive("Inès", ailleurs), "le travail de l'autre appareil est toujours là");
      assert.equal(o.sortie, true);
    });

    await jouerCas("grosse", async o => {
      await o.commencer();
      await o.e.repondre(true);
      await o.attendre(2);
      await o.p.evaluate(() => { navigator.sendBeacon = () => false; });
      o.e.reseau.coupe = true;
      await o.e.repondre(true);
      const ici = await o.ici();
      assert.equal(o.arrive("Inès", ici), false);
      o.e.reseau.coupe = false;
      o.sortie = false;
      o.retenir = true;
      await o.sortir();
      for (let i = 0; i < 20 && !o.retenues.length; i += 1) await o.p.waitForTimeout(50);
      const partiAvant = o.sortie;
      await o.lacher();
      await o.attendre(1);
      assert.ok(o.arrive("Inès", ici), "la dernière réponse est arrivée");
      assert.equal(partiAvant, false, "la page a attendu que l'envoi arrive avant de partir");
      assert.equal(o.sortie, true);
    });

    await jouerCas("partage", async o => {
      await o.commencer();
      await o.e.repondre(true);
      await o.attendre(2);
      o.e.reseau.coupe = true;
      await o.e.repondre(true);
      const ici = await o.ici();
      await o.sortir();
      // (Tout de suite : ensuite, le WebKit d'essai rejoue le script d'entrée de la recette dans la page.)
      assert.equal(await o.code(), "");
      await o.attendre(3);
      const noahAvant = o.enBase("Noah");
      const inesAvant = o.enBase("Inès");
      o.e.reseau.coupe = false;
      const debut = o.envois.length;
      await o.entrer("Noah");
      assert.ok(o.envois.slice(debut).every(x => x.code === o.s.eleves["Noah"].code), "rien ne part avec le code d'Inès");
      assert.deepEqual(o.enBase("Inès"), inesAvant);
      assert.deepEqual(o.enBase("Noah").parcours.modules, noahAvant.parcours.modules, "les étoiles de Noah n'ont pas bougé");
      await o.commencer();
      await o.e.repondre(true);
      await o.attendre(2);
      assert.ok(o.enBase("Noah").revision > noahAvant.revision, "Noah travaille pour lui");
      assert.equal(P.recevoir(ici, o.enBase("Noah").parcours, {aujourdhui: "2027-01-25"}).apporte, true, "Noah n'a pas reçu le travail d'Inès");
      assert.deepEqual(o.enBase("Inès"), inesAvant);
      await o.sortir();
      await o.attendre(1);
      await o.entrer("Inès");
      assert.ok(o.arrive("Inès", ici), "Inès revenue, sa réponse est partie");
    });

    await jouerCas("muet", async o => {
      const ici = await o.reponsePendantLEnvoi();
      o.muet = true;
      await o.sortir();
      await o.e.pause(1500);
      assert.ok(!o.sortie, "la page attend encore la fin de l'envoi");
      await o.e.pause(700);
      // (Le temps réel que le navigateur demande la page : un peu plus de 100 ms dans le WebKit d'essai.)
      for (let i = 0; i < 20 && !o.sortie; i += 1) await o.p.waitForTimeout(50);
      assert.equal(o.sortie, true, "deux secondes au plus");
      o.muet = false;
      await o.lacher();
      await o.entrer("Inès");
      assert.ok(o.arrive("Inès", ici), "gardée ici, elle part au retour");
    });
  } finally { await nav.close(); site.close(); }
  if (echecs.length) { console.log(`Ratés : ${echecs.join(", ")}`); process.exit(1); }
  console.log("Dernière réponse : tout est juste.");
};
principal().catch(erreur => { console.error(erreur); process.exit(1); });
