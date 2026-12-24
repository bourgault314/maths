// Défi calcul, évaluation : « Se déconnecter » alors que des réponses ne sont
// pas encore arrivées (24/12/2026), au navigateur, sur une copie du VRAI
// serveur (PHP, SQLite). Écran de téléphone 390 × 664.
//
// Hors CI : node tests/defi-calcul-evaluation-deconnexion-ecrans.cjs
// Captures : SORTIE=<dossier>.
//
//   rien      rien en attente : un seul geste, comme avant ;
//   revient   le réseau revient pendant l'attente : tout part, puis il est déconnecté ;
//   partage   réseau coupé, « Me déconnecter quand même » ; l'élève suivant ne voit
//             et n'envoie rien du premier ; le premier revient et reprend au bon calcul ;
//   espace    réseau coupé, il part par « Se déconnecter » de Mon espace (?sortie=1) : pareil ;
//   reprend   « La carte » puis « Je reprends » pendant l'attente : rien ne se perd ;
//   refus     le temps finit pendant l'attente : la page le dit, elle ne part pas seule ;
//   recharge  page rechargée sans réseau : la question vient quand même, puis tout part ;
//   fin       pareil sur l'écran de fin : au retour, tout part sans rien toucher.
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const playwright = require("playwright");
const {CLASSE, ETOILES, SORTIE, WEBKIT, net, servirLeSite, demarrer, phpPresent, ouvrirEleve} = require("./defi-calcul-lot-evaluation-ecrans.cjs");

const principal = async () => {
  if (!phpPresent()) { console.log("Évaluation, déconnexion : PHP absent sur ce poste — la recette n'est pas jouée ici."); return; }
  const site = await servirLeSite();
  const origine = `http://127.0.0.1:${site.address().port}`;
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const cles = ETOILES.filter(x => x.etage <= 5).slice(0, 30).map(x => x.cle);
  const jouerCas = async (nom, scenario) => {
    if (process.env.CAS && !process.env.CAS.split(",").includes(nom)) return;
    const s = await demarrer({"Inès": CLASSE["Inès"].parcours, "Noah": CLASSE["Noah"].parcours}, origine);
    let ctx = null;
    try {
      const jeton = await s.connexion();
      const ouverte = await s.api({action: "evalcalcul.ouvrir", classe_id: s.classe, nom: "Essai", commune: cles,
        reglage: {sorte: "niveau", taille: 40, de: 1, a: 5, calculs: 30, minutes: 20, liste: "commune", priorite: "melange"}}, jeton);
      assert.ok(ouverte.ok, "évaluation ouverte");
      assert.ok((await s.api({action: "evalcalcul.lancer", classe_id: s.classe, evaluation_id: ouverte.evaluation.id}, jeton)).ok, "évaluation lancée");
      const e = await ouvrirEleve(nav, origine, s, "Inès", {width: 390, height: 664});
      ctx = e.ctx;
      const p = e.p;
      // (La page repart vers l'espace élève en se déconnectant : ici, elle reste.)
      await p.route(u => u.hostname === "suivi.mathsgo.re" && !u.pathname.startsWith("/api/"), r => r.fulfill({status: 204, body: ""}));
      const o = {
        s, e, p,
        passage: prenom => s.lire(`SELECT repondues, justes, fin FROM evaluations_calcul_passages WHERE rang = 0 AND eleve_id = ${s.eleves[prenom].id}`).map(x => ({repondues: Number(x.repondues), justes: Number(x.justes), clos: Boolean(x.fin)}))[0] || null,
        files: () => p.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith("mathsgo-defi-calcul-evaluation-file")).map(k => sessionStorage.getItem(k))),
        boite: async () => net(await p.evaluate(() => { const b = document.getElementById("sortie-attente"); return b.hidden ? "" : b.innerText; })),
        code: () => p.evaluate(() => sessionStorage.getItem("mathsgo-suivi-code") || ""),
        toucher: quoi => p.evaluate(q => document.querySelector(q).click(), quoi),
        attendre: async s2 => { for (let i = 0; i < s2 * 2; i += 1) { await e.pause(500); await p.waitForTimeout(60); } },
        photo: async n => { if (SORTIE) await p.screenshot({path: path.join(SORTIE, `evaluation-deconnexion-${n}.png`)}); },
        // Un élève entre dans CET onglet, comme par Mon espace.
        entrer: async prenom => {
          await p.addInitScript(({code, marque}) => { try { if (!sessionStorage.getItem(marque)) { sessionStorage.setItem(marque, "1"); sessionStorage.setItem("mathsgo-suivi-code", code); } } catch (_) {} }, {code: s.eleves[prenom].code, marque: `essai-${Math.random()}`});
          await e.recharger();
          await o.attendre(3);
        }
      };
      await e.attendre(/vient de la lancer/, "l'évaluation est lancée");
      await e.commencer();
      await scenario(o);
      assert.deepEqual(e.erreurs, [], `${nom} : aucune erreur de page`);
      console.log(`${nom} : bon`);
    } finally { if (ctx) await ctx.close(); s.arreter(); }
  };
  try {
    // (CAS=<nom> : un seul cas.)
    await jouerCas("rien", async o => {
      await o.e.jouer(() => true, 3);
      await o.toucher("#suivi-repere .sortie");
      await o.attendre(1);
      assert.equal(await o.boite(), "");
      assert.equal(await o.code(), "", "déconnecté tout de suite");
      assert.deepEqual(await o.files(), []);
    });

    await jouerCas("revient", async o => {
      await o.e.jouer(() => true, 3);
      o.e.reseau.coupe = true;
      await o.e.jouer(() => true, 2);
      await o.toucher("#suivi-repere .sortie");
      await o.attendre(1);
      assert.match(await o.boite(), /^Attends un instant 2 réponses de ton évaluation partent encore… Je reste$/);
      // « Je reste » : la question s'en va, il est toujours là.
      await o.toucher("#sortie-attente-rester");
      assert.equal(await o.boite(), "");
      assert.notEqual(await o.code(), "");
      await o.toucher("#suivi-repere .sortie");
      o.e.reseau.coupe = false;
      await o.attendre(6);
      assert.equal(await o.code(), "", "tout est arrivé : déconnecté sans rien toucher");
      assert.deepEqual(o.passage("Inès"), {repondues: 5, justes: 5, clos: false});
      assert.deepEqual(await o.files(), []);
    });

    await jouerCas("partage", async o => {
      await o.e.jouer(() => true, 3);
      o.e.reseau.coupe = true;
      await o.e.jouer(() => true, 2);
      await o.toucher("#suivi-repere .sortie");
      await o.attendre(10);
      assert.match(await o.boite(), /^2 réponses ne sont pas parties .*préviens-le avant de partir\. Je reste Me déconnecter quand même$/);
      assert.equal(await o.p.evaluate(() => document.documentElement.scrollWidth), 390, "rien ne sort sur le côté");
      await o.photo("message");
      // Le clavier ne répond pas au calcul derrière la question.
      await o.p.keyboard.type("1");
      await o.p.keyboard.press("Tab");
      const avant = await o.files();
      assert.equal(JSON.parse(avant[0]).file.length, 2);
      await o.toucher("#sortie-attente-partir");
      await o.attendre(1);
      assert.equal(await o.code(), "");
      const gardee = await o.files();
      assert.equal(gardee.length, 1);
      assert.ok(!gardee[0].includes(o.s.eleves["Inès"].code), "le code n'est plus là");
      // Noah prend l'appareil : son évaluation à lui, rien de celle d'Inès.
      o.e.reseau.coupe = false;
      await o.entrer("Noah");
      assert.match((await o.e.encadre()).texte, /vient de la lancer.*Je commence/);
      assert.doesNotMatch(await o.e.visible(), /Inès|ne sont pas arrivées/);
      await o.e.commencer();
      assert.match(await o.e.visible(), /Calcul 1 sur 30/);
      await o.e.jouer(() => true, 2);
      assert.deepEqual(o.passage("Noah"), {repondues: 2, justes: 2, clos: false});
      assert.deepEqual(o.passage("Inès"), {repondues: 3, justes: 3, clos: false}, "rien n'est parti pour Inès");
      await o.photo("eleve-suivant");
      await o.toucher("#suivi-repere .sortie");
      await o.attendre(1);
      assert.deepEqual(await o.files(), gardee, "la file d'Inès n'a pas bougé");
      // Inès revient : elle reprend au bon calcul, et ses deux réponses arrivent.
      await o.entrer("Inès");
      await o.e.commencer();
      await o.attendre(3);
      assert.match(await o.e.visible(), /Calcul 6 sur 30/);
      assert.deepEqual(o.passage("Inès"), {repondues: 5, justes: 5, clos: false});
      assert.deepEqual(await o.files(), []);
    });

    await jouerCas("espace", async o => {
      await o.e.jouer(() => true, 3);
      o.e.reseau.coupe = true;
      await o.e.jouer(() => true, 2);
      const parMonEspace = async () => { await o.p.goto(`${origine}/index.html?sortie=1`).catch(() => {}); await o.p.waitForTimeout(500); };
      await parMonEspace();
      assert.equal(await o.code(), "");
      const gardee = await o.files();
      assert.equal(gardee.length, 1);
      assert.ok(!gardee[0].includes(o.s.eleves["Inès"].code), "le code n'est plus là");
      assert.deepEqual(await o.p.evaluate(() => Object.keys(sessionStorage).filter(k => !k.startsWith("mathsgo-defi-calcul-evaluation-file") && !k.startsWith("essai-"))), [], "tout le reste est parti");
      o.e.reseau.coupe = false;
      await o.entrer("Noah");
      assert.doesNotMatch(await o.e.visible(), /Inès|ne sont pas arrivées/);
      await o.e.commencer();
      assert.match(await o.e.visible(), /Calcul 1 sur 30/);
      await o.e.jouer(() => true, 1);
      assert.deepEqual(o.passage("Inès"), {repondues: 3, justes: 3, clos: false}, "rien n'est parti pour Inès");
      await o.attendre(2);
      await parMonEspace();
      assert.deepEqual(await o.files(), gardee);
      await o.entrer("Inès");
      await o.e.commencer();
      await o.attendre(3);
      assert.match(await o.e.visible(), /Calcul 6 sur 30/);
      assert.deepEqual(o.passage("Inès"), {repondues: 5, justes: 5, clos: false});
    });

    await jouerCas("reprend", async o => {
      await o.e.jouer(() => true, 3);
      o.e.reseau.coupe = true;
      await o.e.jouer(() => true, 2);
      await o.toucher("#game-menu");
      await o.attendre(1);
      o.e.reseau.coupe = false;
      await o.e.commencer();
      await o.attendre(1);
      o.e.reseau.coupe = true;
      const deja = o.passage("Inès").repondues;
      await o.e.jouer(() => true, 2);
      await o.toucher("#suivi-repere .sortie");
      await o.attendre(1);
      assert.match(await o.boite(), /^Attends un instant/);
      assert.equal(JSON.parse((await o.files())[0]).file.length, 7 - deja);
      o.e.reseau.coupe = false;
      await o.attendre(8);
      assert.equal(await o.code(), "");
      assert.deepEqual(o.passage("Inès"), {repondues: 7, justes: 7, clos: false});
    });

    await jouerCas("refus", async o => {
      await o.e.jouer(() => true, 3);
      o.e.reseau.coupe = true;
      await o.e.jouer(() => true, 2);
      o.s.lire(`UPDATE evaluations_calcul_passages SET debut = debut - 1260 WHERE rang = 0 AND eleve_id = ${o.s.eleves["Inès"].id}`);
      await o.toucher("#suivi-repere .sortie");
      await o.attendre(1);
      o.e.reseau.coupe = false;
      await o.attendre(6);
      assert.equal(await o.boite(), "2 réponses ne sont pas arrivées C’est trop tard pour les envoyer. Préviens ton professeur avant de partir. Je reste Me déconnecter");
      assert.notEqual(await o.code(), "", "elle ne part pas seule");
      await o.photo("refus");
      await o.toucher("#sortie-attente-partir");
      await o.attendre(1);
      assert.equal(await o.code(), "");
    });

    await jouerCas("recharge", async o => {
      await o.e.jouer(() => true, 3);
      o.e.reseau.coupe = true;
      await o.e.jouer(() => true, 2);
      await o.e.recharger();
      await o.toucher("#suivi-repere .sortie");
      await o.attendre(1);
      assert.match(await o.boite(), /^Attends un instant 2 réponses partent encore…/);
      await o.attendre(9);
      assert.match(await o.boite(), /^2 réponses ne sont pas parties/);
      o.e.reseau.coupe = false;
      await o.attendre(8);
      assert.equal(await o.code(), "", "le réseau revenu, tout part sans rien toucher");
      assert.deepEqual(o.passage("Inès"), {repondues: 5, justes: 5, clos: false});
      assert.deepEqual(await o.files(), []);
    });

    await jouerCas("fin", async o => {
      await o.e.jouer(() => true, 28);
      o.e.reseau.coupe = true;
      await o.e.jouer(() => true, 2);
      assert.match(await o.e.visible(), /Évaluation terminée Tes dernières réponses partent…/);
      await o.toucher("#suivi-repere .sortie");
      await o.attendre(10);
      assert.match(await o.boite(), /^2 réponses ne sont pas parties/);
      await o.photo("ecran-de-fin");
      await o.toucher("#sortie-attente-partir");
      await o.attendre(1);
      o.e.reseau.coupe = false;
      await o.entrer("Inès");
      await o.attendre(3);
      assert.deepEqual(o.passage("Inès"), {repondues: 30, justes: 30, clos: true}, "tout est parti sans rien toucher");
      assert.match((await o.e.encadre()).texte, /30 sur 30 Ton professeur a ton résultat/);
      assert.deepEqual(await o.files(), []);
    });
  } finally { await nav.close(); site.close(); }
};

if (require.main === module) principal().catch(erreur => { console.error(erreur); process.exitCode = 1; });
