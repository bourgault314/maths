/* Solèy sous un code d'élève (étape 2, 18/12/2026) : contrôle au NAVIGATEUR,
   hors CI (il lui faut playwright).
     node scripts/serve-static.mjs &            (ou tout serveur du dépôt)
     MATHSGO_URL=http://127.0.0.1:4173 node tests/soley-suivi-ecrans.cjs
   Les appels à https://suivi.mathsgo.re sont servis par un faux serveur (Léa,
   405) : la recette ne touche jamais le vrai site. Elle vérifie, dans la vraie
   page :
   1. le visiteur : aucun appel au suivi, aucune clé `mathsgo-soley-*`, pas de
      bouton « Je suis élève » (l'élève entre par son espace), la sauvegarde
      `soley-save-v5` écrite comme avant ;
   2. sous un code, la question d'import : « Non » laisse `soley-save-v5`
      intacte à l'octet et ne revient pas ; « Oui » envoie les niveaux ;
   3. sous un code, le jeu : la victoire (fruits, pièces), le point de cours,
      l'ouverture partent au serveur, `soley-save-v5` n'est ni lue ni écrite,
      `?classe` est ignoré, la ligne du suivi et la flèche « ?retour=1 » sont
      là, le pied n'y est pas ;
   4. la pastille « ● Léa » dans la barre du jeu : la barre garde son nombre
      de lignes et le plateau sa taille, en portrait et en paysage ;
   5. (relecture Codex n°1, 18/12/2026) les lectures et écritures de
      `soley-save-v5` sont COMPTÉES dans la page (Storage.prototype espionné) :
      le suivi absent sous un code (suivi.js bloqué) → carte « retour à Mon
      espace », sauvegarde ni lue ni écrite ; un lien direct ?niveau= sous un
      code s'ouvre après la lecture du serveur et l'ouverture est notée ;
      « Revoir le cours » note le cours ; un code sans instant de dernier
      geste → « C'est toujours toi ? » avant tout appel. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const P = require("../outils/club_maths/soley/js/parcours.js");

const BASE = (process.env.MATHSGO_URL ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const PAGE = `${BASE}/outils/club_maths/soley.html`;
const CODE = "ABC234";

// Le faux serveur du suivi : il garde le parcours reçu (révision + 1 à chaque écriture).
function fauxSuivi(etat) {
  etat.appels = [];
  return async (route) => {
    const req = route.request();
    let corps = {};
    try { corps = JSON.parse(req.postData() || "{}"); } catch { corps = {}; }
    etat.appels.push({ url: req.url(), corps });
    const H = { "Access-Control-Allow-Origin": "*" };
    const json = (status, d) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(d), headers: H });
    if (req.url().includes("/api/eleve.php")) {
      return json(200, { ok: true, prenom: "Léa", classe: "405", applis: ["soley"], reglages: {} });
    }
    if (req.url().includes("/api/parcours.php")) {
      if (corps.lire) {
        return json(200, etat.parcours ? { ok: true, existe: true, parcours: etat.parcours, revision: etat.revision } : { ok: true, existe: false, revision: 0 });
      }
      etat.parcours = corps.parcours;
      etat.revision = (etat.revision || 0) + 1;
      return json(200, { ok: true, revision: etat.revision });
    }
    return route.fulfill({ status: 200, contentType: "text/html", body: "<p>Mon espace</p>", headers: H });
  };
}

// Une sauvegarde d'appareil : deux niveaux du lagon réussis, un cours vu.
const SAUVEGARDE = JSON.stringify({
  done: { "lagon:Premier rayon": true, "lagon:Zigzag dans le corail": true },
  fruits: { "lagon:Premier rayon": 1 }, pieces: { "lagon:Premier rayon": 1 }, cours: { demi: true }
});

async function ouvrir(nav, { largeur = 390, hauteur = 844, code = "", geste = true, sauvegarde = null, etat = {}, suite = "", bloquer = null } = {}) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, isMobile: true, hasTouch: true });
  await ctx.route("https://suivi.mathsgo.re/**", fauxSuivi(etat));
  if (bloquer) await ctx.route(bloquer, (route) => route.abort());
  await ctx.addInitScript(([code, geste, sauvegarde]) => {
    // L'espion de soley-save-v5 : chaque lecture et écriture de la page est comptée.
    window.__journalSave = [];
    const proto = Storage.prototype, lireAvant = proto.getItem, ecrireAvant = proto.setItem;
    proto.getItem = function (k) { if (k === "soley-save-v5" && this === window.localStorage) window.__journalSave.push("lu"); return lireAvant.call(this, k); };
    proto.setItem = function (k, v) { if (k === "soley-save-v5" && this === window.localStorage) window.__journalSave.push("écrit"); return ecrireAvant.call(this, k, v); };
    if (sessionStorage.getItem("__semé")) return;
    ecrireAvant.call(sessionStorage, "__semé", "1");
    if (code) ecrireAvant.call(sessionStorage, "mathsgo-suivi-code", code);
    // Un code d'onglet vient avec l'instant du dernier geste (sinon : la garde).
    if (code && geste) ecrireAvant.call(sessionStorage, "mathsgo-suivi-dernier-geste", String(Date.now()));
    if (sauvegarde) ecrireAvant.call(localStorage, "soley-save-v5", sauvegarde);
  }, [code, geste, sauvegarde]);
  const page = await ctx.newPage();
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(String(e)));
  await page.goto(PAGE + suite, { waitUntil: "load" });
  await page.waitForFunction(() => window.SOLEY && window.SOLEY.LV);
  await page.waitForTimeout(800);
  return { ctx, page, erreurs, etat };
}
const journalSave = (page) => page.evaluate(() => window.__journalSave.slice());

const cles = (page) => page.evaluate(() => Object.keys(localStorage).sort());
const indice = (page, nom) => page.evaluate((nom) => window.SOLEY.LV.findIndex((l) => l.name === nom), nom);
const id = (page, cle) => page.evaluate((cle) => MathsGoSoleyParcours.idDuNiveau(cle), cle);

// Gagne un niveau par sa solution de référence, puis attend la fenêtre de fin
// (ou le panneau du cours, qui passe avant elle quand la victoire en apporte un).
async function gagner(page, nom, fin = "#winov.show") {
  const i = await indice(page, nom);
  const r = await page.evaluate((i) => window.SOLEY.solve(i), i);
  assert.ok(r.win, `${nom} : la solution gagne`);
  await page.waitForSelector(fin, { timeout: 18000 });
}

// Lignes de la barre du jeu (des boîtes qui se chevauchent en hauteur font une
// ligne) et taille du plateau, niveau ouvert.
const MESURER_JEU = () => {
  // Les éléments de la barre, l'enveloppe sans boîte (display:contents) remplacée par ses enfants.
  const items = [...document.getElementById("topbar").children]
    .flatMap((e) => getComputedStyle(e).display === "contents" ? [...e.children] : [e]);
  const boites = items.filter((e) => e.getClientRects().length)
    .map((e) => e.getBoundingClientRect()).sort((a, b) => a.top - b.top);
  let lignes = 0, bas = -1;
  for (const b of boites) { if (b.top >= bas - 1) { lignes++; bas = b.bottom; } else bas = Math.max(bas, b.bottom); }
  const plateau = document.getElementById("board").getBoundingClientRect();
  const d = document.documentElement;
  return { lignes, plateau: [Math.round(plateau.width), Math.round(plateau.height)],
    titre: Math.round(document.getElementById("pname").getBoundingClientRect().width),
    defile: d.scrollWidth > d.clientWidth + 1,
    pastille: (document.querySelector("#topbar .suivi-pastille") || {}).textContent || null };
};

(async () => {
  const nav = await chromium.launch();
  let controles = 0;

  // 1. Le visiteur.
  {
    const o = await ouvrir(nav, {});
    const pied = await o.page.evaluate(() => ({
      vu: document.querySelector("#home footer").getClientRects().length > 0,
      versSuivi: [...document.querySelectorAll("#home footer a")].filter((a) => /suivi\.mathsgo\.re/.test(a.href)).length,
      eleveTexte: /Je suis élève/.test(document.body.textContent),
      ligne: !document.getElementById("suivi-repere").getClientRects().length,
      fleche: !document.getElementById("lien-retour").getClientRects().length }));
    assert.deepEqual(pied, { vu: true, versSuivi: 0, eleveTexte: false, ligne: true, fleche: true },
      "visiteur : le pied d'avant, sans bouton « Je suis élève » ni lien vers le suivi");
    await gagner(o.page, "Premier rayon");
    const save = await o.page.evaluate(() => JSON.parse(localStorage.getItem("soley-save-v5") || "{}"));
    assert.equal(save.done && save.done["lagon:Premier rayon"], true, "visiteur : la victoire va dans soley-save-v5");
    assert.deepEqual((await cles(o.page)).filter((c) => /^mathsgo-(soley|suivi)-/.test(c)), [], "visiteur : aucune clé du suivi");
    assert.deepEqual(o.etat.appels, [], "visiteur : aucun appel au suivi");
    assert.deepEqual(o.erreurs, [], "visiteur : erreurs JavaScript");
    await o.ctx.close();
    controles += 6;
  }

  // 2a. La question d'import, « Non ».
  {
    const o = await ouvrir(nav, { code: CODE, sauvegarde: SAUVEGARDE });
    await o.page.waitForSelector("#suivi-import", { timeout: 8000 });
    const texte = await o.page.textContent("#suivi-import");
    assert.match(texte, /Ce téléphone a déjà 2 niveaux réussis\. Sont-ils à toi\s?\?/, "import : la question");
    assert.match(texte, /Oui, ce sont les miens/);
    await o.page.click("#suivi-import-non");
    await o.page.waitForTimeout(1500);
    assert.equal(await o.page.$("#suivi-import"), null, "import : la fenêtre se ferme");
    assert.equal(await o.page.evaluate(() => localStorage.getItem("soley-save-v5")), SAUVEGARDE, "Non : soley-save-v5 intacte à l'octet");
    assert.equal(await o.page.evaluate(() => window.SOLEY.etoiles(0)), 0, "Non : rien n'est repris");
    await o.page.reload({ waitUntil: "load" });
    await o.page.waitForTimeout(1500);
    assert.equal(await o.page.$("#suivi-import"), null, "Non : la question ne revient pas");
    assert.deepEqual(await journalSave(o.page), [], "sous un code, question déjà répondue : soley-save-v5 ni lue ni écrite");
    assert.deepEqual(o.erreurs, [], "import non : erreurs JavaScript");
    await o.ctx.close();
    controles += 6;
  }

  // 2b et 3. « Oui », puis le jeu sous le code.
  {
    const o = await ouvrir(nav, { code: CODE, sauvegarde: SAUVEGARDE, suite: "?classe" });
    await o.page.waitForSelector("#suivi-import", { timeout: 8000 });
    await o.page.click("#suivi-import-oui");
    await o.page.waitForTimeout(1500);
    const lg01 = await id(o.page, "lagon:Premier rayon");
    assert.ok(o.etat.parcours && o.etat.parcours.n[lg01] && o.etat.parcours.n[lg01].r, "Oui : le niveau réussi part au serveur");
    assert.equal(o.etat.parcours.n[lg01].p, 1, "Oui : les pièces suivent");
    assert.ok(Object.keys(o.etat.parcours.c).length === 1, "Oui : le cours vu suit");
    assert.ok(await o.page.evaluate(() => window.SOLEY.etoiles(0)) >= 1, "Oui : la carte montre le niveau réussi");

    const accueil = await o.page.evaluate(() => ({
      ligne: document.getElementById("suivi-repere").textContent.replace(/\s+/g, " ").trim(),
      fleche: document.getElementById("lien-retour").getAttribute("href"),
      flecheVue: document.getElementById("lien-retour").getClientRects().length > 0,
      pied: getComputedStyle(document.querySelector("#home > footer")).display,
      canne: window.SOLEY.mondeDeverrouille ? window.SOLEY.mondeDeverrouille("canne") : null }));
    assert.match(accueil.ligne, /Suivi · Léa · 405 · Se déconnecter/, "élève : la ligne du suivi");
    assert.equal(accueil.fleche, "https://suivi.mathsgo.re/?retour=1", "élève : la flèche de retour");
    assert.ok(accueil.flecheVue, "élève : la flèche se voit");
    assert.equal(accueil.pied, "none", "élève : pas de pied");
    assert.equal(accueil.canne, false, "élève : ?classe est ignoré, la canne reste fermée");

    // La victoire d'un niveau neuf, avec ses fruits et ses pièces.
    const nom = "Recoller les morceaux";
    const cle = await o.page.evaluate((nom) => window.SOLEY.LV.find((l) => l.name === nom).w + ":" + nom, nom);
    const ident = await id(o.page, cle);
    await gagner(o.page, nom, "#coursov.show");
    await o.page.waitForTimeout(1800);
    const n = o.etat.parcours.n[ident];
    const attendu = await o.page.evaluate((nom) => window.SOLEY.LV.find((l) => l.name === nom).sol.length, nom);
    assert.ok(n && n.r && n.o, `victoire : ${ident} réussi et ouvert au serveur`);
    assert.equal(n.f, 2, "victoire : les deux goyaviers comptés");
    assert.equal(n.p, attendu, "victoire : les pièces posées");
    assert.ok(Object.keys(o.etat.parcours.c).length === 2, "le cours « Recoller deux moitiés » vu part au serveur");
    assert.equal(await o.page.evaluate(() => localStorage.getItem("soley-save-v5")), SAUVEGARDE, "élève : soley-save-v5 jamais réécrite");
    assert.deepEqual((await journalSave(o.page)).filter((x) => x !== "lu"), [], "élève : aucune écriture de soley-save-v5 (la seule lecture : la question)");
    assert.deepEqual(o.erreurs, [], "élève : erreurs JavaScript");
    await o.ctx.close();
    controles += 16;
  }

  // 5a. Le suivi manque sous un code (suivi.js bloqué) : la carte, rien de l'appareil.
  {
    const o = await ouvrir(nav, { code: CODE, sauvegarde: SAUVEGARDE, bloquer: "**/soley/js/suivi.js*" });
    const carte = await o.page.evaluate(() => {
      const c = document.getElementById("suivi-ferme");
      const a = document.getElementById("suivi-ferme-espace");
      return c && { vue: c.getClientRects().length > 0, texte: c.textContent, lien: a && a.getAttribute("href") };
    });
    assert.ok(carte && carte.vue, "suivi absent : la carte se voit");
    assert.match(carte.texte, /Mon espace/);
    assert.equal(carte.lien, "https://suivi.mathsgo.re/", "suivi absent : le retour à Mon espace");
    assert.deepEqual(await journalSave(o.page), [], "suivi absent : soley-save-v5 ni lue ni écrite");
    assert.equal(await o.page.evaluate(() => window.SOLEY.etoiles(0)), 0, "suivi absent : pas la progression de l'appareil");
    assert.deepEqual(o.etat.appels, [], "suivi absent : aucun appel");
    await o.ctx.close();
    controles += 6;
  }

  // 5b. Un code sans instant de dernier geste : « C'est toujours toi ? » avant tout appel ; un lien
  // direct ?niveau=lagon-2 ne s'ouvre qu'après le bon code, et l'ouverture est notée.
  {
    const etat = { parcours: P.noterVictoire(P.creer(), "lg01", { fruits: 0, pieces: 1 }, "2026-12-10"), revision: 1 };
    const o = await ouvrir(nav, { code: CODE, geste: false, etat, suite: "?niveau=lagon-2" });
    assert.ok(await o.page.isVisible("#suivi-garde"), "pas d'instant valide : la garde");
    assert.deepEqual(o.etat.appels, [], "rien ne part avant le bon code");
    assert.equal(await o.page.evaluate(() => document.getElementById("play").classList.contains("active")), false,
      "le lien direct n'ouvre rien pendant la garde");
    await o.page.evaluate((code) => { const c = document.getElementById("suivi-garde-code"); c.value = code; c.dispatchEvent(new Event("input", { bubbles: true })); }, CODE);
    await o.page.click("#suivi-garde-oui");
    await o.page.waitForFunction(() => document.getElementById("play").classList.contains("active"), null, { timeout: 8000 });
    await o.page.waitForTimeout(1500);
    assert.ok(o.etat.parcours.n.lg02 && o.etat.parcours.n.lg02.o, "l'ouverture du niveau du lien est notée au serveur");
    assert.deepEqual(await journalSave(o.page), [], "garde et lien direct : soley-save-v5 ni lue ni écrite");
    assert.deepEqual(o.erreurs, [], "garde : erreurs JavaScript");
    await o.ctx.close();
    controles += 6;
  }

  // 5c. « Revoir le cours » sous un code : le cours est noté au suivi.
  {
    const etat = { parcours: P.noterVictoire(P.creer(), "lg03", { fruits: 0, pieces: 2 }, "2026-12-10"), revision: 1 };
    const o = await ouvrir(nav, { code: CODE, etat });
    await o.page.click('#wlist [data-w="lagon"]');
    await o.page.waitForSelector('.lvcours[data-cours="demi"]', { timeout: 5000 });
    await o.page.click('.lvcours[data-cours="demi"]');
    await o.page.waitForSelector("#coursov.show", { timeout: 5000 });
    await o.page.waitForTimeout(1500);
    assert.ok(o.etat.parcours.c && o.etat.parcours.c.c01, "« Revoir le cours » : le cours vu part au serveur");
    assert.deepEqual(await journalSave(o.page), [], "cours revu : soley-save-v5 ni lue ni écrite");
    assert.deepEqual(o.erreurs, [], "cours revu : erreurs JavaScript");
    await o.ctx.close();
    controles += 3;
  }

  // 4. La pastille dans la barre du jeu, en portrait et en paysage.
  for (const [largeur, hauteur] of [[390, 844], [360, 740], [844, 390]]) {
    const mesures = {};
    for (const code of ["", CODE]) {
      const o = await ouvrir(nav, { largeur, hauteur, code, etat: { parcours: null } });
      await o.page.evaluate(() => window.SOLEY.openLevel(3)); // « Le tour du lagon » : il a des fruits
      await o.page.waitForTimeout(500);
      mesures[code ? "eleve" : "visiteur"] = await o.page.evaluate(MESURER_JEU);
      await o.ctx.close();
    }
    const { visiteur, eleve } = mesures;
    assert.equal(visiteur.pastille, null, `${largeur}×${hauteur} : pas de pastille pour le visiteur`);
    assert.match(eleve.pastille || "", /Léa/, `${largeur}×${hauteur} : la pastille de l'élève`);
    assert.equal(eleve.lignes, visiteur.lignes, `${largeur}×${hauteur} : la barre garde ses lignes`);
    assert.deepEqual(eleve.plateau, visiteur.plateau, `${largeur}×${hauteur} : le plateau garde sa taille`);
    assert.ok(!eleve.defile, `${largeur}×${hauteur} : aucun défilement`);
    // Debout, avec des fruits, la pastille passe sous le compteur : le titre ne perd presque
    // rien. (Couché, elle rejoint le titre et les fruits sur la première ligne, qui a la place.)
    if (hauteur > largeur) assert.ok(eleve.titre >= visiteur.titre - 8, `${largeur}×${hauteur} : le titre garde sa largeur (${visiteur.titre} → ${eleve.titre} px)`);
    console.log(`  ${largeur}×${hauteur} : barre ${eleve.lignes} ligne(s), plateau ${eleve.plateau.join("×")}, titre ${visiteur.titre} → ${eleve.titre} px`);
    controles += 6;
  }

  await nav.close();
  console.log(`Solèy sous un code : ${controles} contrôles, visiteur inchangé, import, jeu suivi, barre du jeu.`);
})().catch((e) => { console.error(e); process.exit(1); });
