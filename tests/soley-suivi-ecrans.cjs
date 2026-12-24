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
   4. le point vert de l'écran de jeu : sur TOUS les niveaux la barre et le
      plateau gardent la taille du visiteur ; au toucher, le prénom entier ;
      réseau coupé, la phrase « Pas envoyé » tient sans être coupée ;
   5. (relecture Codex n°1, 18/12/2026) les lectures et écritures de
      `soley-save-v5` sont COMPTÉES dans la page (Storage.prototype espionné) :
      le suivi absent sous un code (suivi.js bloqué) → carte « retour à Mon
      espace », sauvegarde ni lue ni écrite ; un lien direct ?niveau= sous un
      code s'ouvre après la lecture du serveur et l'ouverture est notée ;
      « Revoir le cours » note le cours ; un code sans instant de dernier
      geste → « C'est toujours toi ? » avant tout appel ;
   6. (relecture Codex n°2, 18/12/2026) le faux serveur ÉCHANGE de vrais
      billets (une fois chacun), dit Solèy FERMÉ (billet 403 « ferme », tuile
      fermée de l'identité, écriture 403) et refuse une écriture qui n'est pas
      sur la dernière révision (409, comme api/parcours.php) : l'entrée par
      billet (« Chargement… » pendant l'échange, puis la carte), le billet
      déjà servi (carte qui BLOQUE « Ce lien a expiré »), Solèy fermé (au
      billet et sous un code), un autre appareil qui écrit pendant le jeu
      (409 → fusion → renvoi, rien de perdu).
   7. (relecture Codex n°4, 19/12/2026) openWorld derrière la carte qui bloque ;
      un cours affiché quand Solèy se ferme : Échap n'enchaîne aucun cours
      derrière la carte, openWorld/openLevel n'ouvrent rien.
   Port : prendre un port libre (ex. --port 4211), jamais celui d'un autre. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const P = require("../outils/club_maths/soley/js/parcours.js");

const BASE = (process.env.MATHSGO_URL ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const PAGE = `${BASE}/outils/club_maths/soley.html`;
const CODE = "ABC234";

// Le faux serveur du suivi : il garde le parcours reçu (révision + 1 à chaque écriture).
// Relecture Codex n°2 (18/12/2026) : comme les vrais api/eleve.php et api/parcours.php,
//   - un billet (etat.billets : billet → code, ou "ferme") s'échange UNE fois : 200
//     {type:"entree"}, 403 {motif:"ferme"} si Solèy est fermé, 404 sinon (etat.delaiBillet :
//     la réponse tarde) ;
//   - etat.ferme (la phrase) : la tuile Solèy de l'identité est fermée, l'écriture 403 ;
//   - une écriture dont base_revision n'est pas la révision du serveur : 409 avec l'état
//     du serveur (etat.conflits les compte).
function fauxSuivi(etat) {
  etat.appels = [];
  etat.conflits = 0;
  return async (route) => {
    const req = route.request();
    let corps = {};
    try { corps = JSON.parse(req.postData() || "{}"); } catch { corps = {}; }
    etat.appels.push({ url: req.url(), corps });
    const H = { "Access-Control-Allow-Origin": "*" };
    const json = (status, d) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(d), headers: H });
    if (req.url().includes("/api/eleve.php")) {
      if (corps.billet !== undefined) {
        if (etat.delaiBillet) await new Promise((r) => setTimeout(r, etat.delaiBillet));
        const quoi = (etat.billets || {})[corps.billet];
        if (etat.billets) delete etat.billets[corps.billet]; // un billet ne sert qu'une fois
        if (quoi === "ferme") return json(403, { ok: false, motif: "ferme", erreur: "Solèy s’ouvre après ta séance de Défi calcul." });
        if (!quoi) return json(404, { ok: false, erreur: "Ce lien a expiré." });
        return json(200, { ok: true, type: "entree", code: quoi, prenom: "Léa", classe: "405", reglages: {} });
      }
      const tuile = etat.ferme ? { cle: "soley", ferme: etat.ferme } : { cle: "soley" };
      return json(200, { ok: true, prenom: etat.prenom || "Léa", classe: etat.classe || "405", applis: [tuile], reglages: {} });
    }
    if (req.url().includes("/api/parcours.php")) {
      if (corps.lire) {
        return json(200, etat.parcours ? { ok: true, existe: true, parcours: etat.parcours, revision: etat.revision } : { ok: true, existe: false, revision: 0 });
      }
      if (etat.ferme) return json(403, { ok: false, motif: "ferme", erreur: etat.ferme });
      if (corps.base_revision !== (etat.revision || 0)) {
        etat.conflits += 1;
        return json(409, { ok: false, conflit: true, erreur: "La progression a changé entre-temps.", parcours: etat.parcours || null, revision: etat.revision || 0 });
      }
      etat.parcours = corps.parcours;
      etat.revision = (etat.revision || 0) + 1;
      return json(200, { ok: true, revision: etat.revision });
    }
    return route.fulfill({ status: 200, contentType: "text/html", body: "<p>Mon espace</p>", headers: H });
  };
}

// Des billets au VRAI format (lib/billets.php : bin2hex(random_bytes(16)),
// 32 chiffres hexadécimaux) — relecture Codex n°3, C9.
const BILLET_LEA = "3f9c0a1b2c3d4e5f60718293a4b5c6d7";
const BILLET_FERME = "a0b1c2d3e4f5061728394a5b6c7d8e9f";

// Une sauvegarde d'appareil : deux niveaux du lagon réussis, un cours vu.
const SAUVEGARDE = JSON.stringify({
  done: { "lagon:Premier rayon": true, "lagon:Zigzag dans le corail": true },
  fruits: { "lagon:Premier rayon": 1 }, pieces: { "lagon:Premier rayon": 1 }, cours: { demi: true }
});

async function ouvrir(nav, { largeur = 390, hauteur = 844, code = "", geste = true, sauvegarde = null, etat = {}, suite = "", bloquer = null, attendre = 800 } = {}) {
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
  await page.waitForTimeout(attendre);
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

  // 4. Le point vert de l'écran de jeu (24/12/2026) : tous les niveaux, debout et couché.
  const TOUS = () => window.SOLEY.LV.map((l, i) => {
    window.SOLEY.openLevel(i); window.SOLEY.fermerCours();
    const b = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return [r.width, r.height].map(Math.round).join("×"); };
    const mot = document.querySelector(".suivi-pastille .mot"), nomEl = document.getElementById("pname");
    return { nom: l.name, taille: `barre ${b("topbar")} plateau ${b("board")} boîte ${b("toolbox")}`,
      // la phrase est entière, ou absente (passée à la ligne cachée) : jamais coupée
      phrase: mot ? (() => { const m = mot.getBoundingClientRect(), p = mot.querySelector(".base").getBoundingClientRect();
        return p.top >= m.bottom - 2 ? "absente" : p.right <= m.right + 0.5 ? "entière" : "coupée"; })() : "",
      titreCoupe: nomEl.scrollWidth > nomEl.clientWidth || nomEl.scrollHeight > nomEl.clientHeight + 1, defile: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  const controlerPoint = async ([largeur, hauteur]) => {
    const ou = `${largeur}×${hauteur}`;
    const v = await ouvrir(nav, { largeur, hauteur, etat: { parcours: null } });
    assert.equal(await v.page.locator(".suivi-pastille").count(), 0, `${ou} : rien pour le visiteur`);
    const visiteur = await v.page.evaluate(TOUS);
    await v.ctx.close();
    const o = await ouvrir(nav, { largeur, hauteur, code: CODE, etat: { parcours: null } });
    const titresCoupes = [];
    const comparer = (mesures, quand) => mesures.forEach((m, i) => {
      assert.equal(m.taille, visiteur[i].taille, `${ou}, ${m.nom}, ${quand} : barre, plateau et boîte gardent leur taille`);
      assert.notEqual(m.phrase, "coupée", `${ou}, ${m.nom}, ${quand} : la phrase n'est pas coupée`);
      if (largeur > 360 || (largeur === 360 && quand === "réseau coupé")) assert.notEqual(m.phrase, "absente", `${ou}, ${m.nom}, ${quand} : la phrase se lit`);
      if (quand === "suivi") assert.equal(m.titreCoupe, visiteur[i].titreCoupe, `${ou}, ${m.nom} : le titre n'est pas coupé par le point`);
      else if (m.titreCoupe && !visiteur[i].titreCoupe) titresCoupes.push(m.nom);
      assert.equal(m.defile, visiteur[i].defile, `${ou}, ${m.nom}, ${quand} : pas de défilement en plus`);
    });
    comparer(await o.page.evaluate(TOUS), "suivi");
    const point = o.page.locator("#topbar .suivi-pastille");
    assert.equal(await point.innerText(), "", `${ou} : un simple point`);
    await point.tap();
    assert.match(await o.page.innerText(".suivi-bulle"), /^Léa · 405 · ton travail s’enregistre$/, `${ou} : le prénom entier au toucher`);
    const place = await o.page.evaluate(() => { const r = document.querySelector(".suivi-bulle").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0; });
    assert.ok(place, `${ou} : la bulle est dans l'écran`);
    await o.page.keyboard.press("Escape");
    assert.equal(await o.page.locator(".suivi-bulle").count(), 0, `${ou} : Échap ferme la bulle`);
    await o.ctx.unroute("https://suivi.mathsgo.re/**");
    await o.ctx.route("https://suivi.mathsgo.re/**", (route) => route.abort());
    await o.page.reload({ waitUntil: "load" });
    await o.page.waitForFunction(() => window.SOLEY && window.SOLEY.LV && !document.documentElement.classList.contains("suivi-attente"));
    await o.page.evaluate(() => window.SOLEY.openLevel(0));
    await o.page.waitForSelector(".suivi-titre.alerte", { timeout: 15000 });
    assert.match(await point.innerText(), /^Pas envoyé/, `${ou} : réseau coupé, la phrase`);
    comparer(await o.page.evaluate(TOUS), "réseau coupé");
    // les autres phrases, posées à la main : elles tiennent aussi
    for (const phrase of ["Pas gardé", "Envoi raté", "Code refusé"]) {
      await o.page.evaluate((p) => { document.querySelector(".suivi-pastille .base").textContent = p; }, phrase);
      comparer(await o.page.evaluate(TOUS), phrase);
    }
    assert.deepEqual(o.erreurs, [], `${ou} : erreurs JavaScript`);
    await o.ctx.close();
    console.log(`  ${ou} : ${visiteur.length} niveaux, tailles identiques avec le point et avec la phrase ; titres raccourcis pendant une panne : ${[...new Set(titresCoupes)].join(", ") || "aucun"}`);
    controles += 10;
  };
  await Promise.all([[402, 700], [320, 568], [874, 402]].map(controlerPoint));
  await Promise.all([[360, 640], [667, 375], [1024, 768], [1366, 768]].map(controlerPoint));

  // 4 bis. La bulle de la carte (24/12/2026) : sur téléphone, pas de « Suivi » ; la classe entière ou
  // absente ; un long prénom entier ; la coche dessinée (le caractère ✔ sort en emoji sombre sur iPhone).
  for (const [largeur, prenom, classe, attendu] of [[402, "Léa", "405", true], [402, "Maximilien-Alexandre", "6e A", false],
    [320, "Jean-Christophe", "6e Bourbon", false], [1024, "Jean-Christophe", "6e Bourbon", true]]) {
    const o = await ouvrir(nav, { largeur, hauteur: 700, code: CODE, etat: { parcours: null, prenom, classe } });
    const m = await o.page.evaluate(() => {
      const l = document.getElementById("suivi-repere"), t = l.querySelector(".repere-texte"), vu = (s) => { const e = l.querySelector(s); return Boolean(e) && e.offsetWidth > 1; };
      return { mot: vu(".repere-mot"), classe: vu(".repere-classe"), coupe: t.scrollWidth > t.clientWidth, ligne: l.offsetHeight,
        coches: document.querySelectorAll("#hometot .coche, #wlist .wcount .coche").length, emoji: document.getElementById("home").textContent.includes("✔") };
    });
    assert.deepEqual([m.mot, m.classe, m.coupe, m.emoji], [largeur > 620, attendu, false, false], `${largeur} px, ${prenom} · ${classe} : ${JSON.stringify(m)}`);
    assert.ok(m.ligne < 30 && m.coches >= 2, `${largeur} px : une seule ligne, coches dessinées`);
    await o.ctx.close();
    controles += 2;
  }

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
    // la seule lecture permise : la liste publique des niveaux d'élèves (sous-marin, 23/12/2026), sans rien sur le visiteur
    assert.deepEqual(o.etat.appels.filter((a) => !(/\/api\/niveaux\.php$/.test(a.url) && JSON.stringify(a.corps) === '{"action":"liste"}')), [], "visiteur : aucun appel au suivi");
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

  // 6a. L'entrée par un VRAI billet : « Chargement… » tant que l'échange tarde, puis la carte ;
  // le code est dans l'onglet, l'adresse nettoyée, la victoire part au serveur.
  const etatDuBillet = { billets: { [BILLET_LEA]: CODE }, delaiBillet: 1500, parcours: null };
  {
    const etat = etatDuBillet;
    const o = await ouvrir(nav, { etat, suite: `#b=${BILLET_LEA}`, attendre: 100 });
    const pendant = await o.page.evaluate(() => ({
      attente: document.documentElement.classList.contains("suivi-attente"),
      carte: getComputedStyle(document.getElementById("wlist")).visibility,
      chargement: getComputedStyle(document.getElementById("wlist"), "::before").content,
      // La carte est haute (elle défile depuis le lagon) : le mot est fixé dans l'écran.
      place: getComputedStyle(document.getElementById("wlist"), "::before").position }));
    assert.deepEqual(pendant, { attente: true, carte: "hidden", chargement: '"Chargement…"', place: "fixed" }, "billet en cours : la carte attend, « Chargement… » dans l'écran");
    await o.page.waitForFunction(() => !document.documentElement.classList.contains("suivi-attente"), null, { timeout: 8000 });
    const apres = await o.page.evaluate(() => ({
      code: sessionStorage.getItem("mathsgo-suivi-code"),
      adresse: location.hash,
      marque: sessionStorage.getItem("mathsgo-soley-entree"),
      ligne: document.getElementById("suivi-repere").textContent.replace(/\s+/g, " ").trim(),
      carte: getComputedStyle(document.getElementById("wlist")).visibility,
      bloque: !!document.getElementById("suivi-ferme") }));
    assert.equal(apres.code, CODE, "billet échangé : le code est dans l'onglet");
    assert.equal(apres.adresse, "", "billet échangé : l'adresse est nettoyée");
    assert.equal(apres.marque, null, "billet échangé : la marque d'entrée part");
    assert.match(apres.ligne, /Suivi · Léa · 405/, "billet échangé : la ligne du suivi");
    assert.equal(apres.carte, "visible", "billet échangé : la carte se montre");
    assert.equal(apres.bloque, false, "billet échangé : aucune carte qui bloque");
    await gagner(o.page, "Premier rayon");
    await o.page.waitForTimeout(1500);
    const lg01 = await id(o.page, "lagon:Premier rayon");
    assert.ok(o.etat.parcours && o.etat.parcours.n[lg01] && o.etat.parcours.n[lg01].r, "billet : la victoire part au serveur");
    assert.deepEqual((await journalSave(o.page)).filter((x) => x !== "lu"), [], "billet : aucune écriture de soley-save-v5 (la seule lecture : la question de l'import, serveur vide)");
    assert.deepEqual(o.erreurs, [], "billet : erreurs JavaScript");
    await o.ctx.close();
    controles += 11;
  }

  // 6b. Le MÊME billet une seconde fois, sur le MÊME faux serveur qui l'a
  // consommé en 6a (déjà servi : 404) : la carte qui BLOQUE, « ← Mon espace ».
  // Relecture Codex n°3, C9 : rien derrière la carte n'est atteignable au
  // clavier (Tab), et SOLEY.openLevel / openWorld n'ouvrent rien.
  {
    const etat = etatDuBillet;
    assert.deepEqual(Object.keys(etat.billets), [], "6a a consommé le billet");
    delete etat.delaiBillet;
    const o = await ouvrir(nav, { etat, sauvegarde: SAUVEGARDE, suite: `#b=${BILLET_LEA}` });
    await o.page.waitForSelector("#suivi-ferme", { timeout: 8000 });
    const carte = await o.page.evaluate(() => {
      const c = document.getElementById("suivi-ferme");
      const r = c.getBoundingClientRect();
      const dessus = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      return { motif: c.getAttribute("data-motif"), texte: c.textContent.replace(/\s+/g, " "),
        couvre: r.width >= innerWidth - 1 && r.height >= innerHeight - 1 && c.contains(dessus),
        lien: document.getElementById("suivi-ferme-espace").getAttribute("href"),
        marque: sessionStorage.getItem("mathsgo-soley-entree") };
    });
    assert.equal(carte.motif, "expire", "billet déjà servi : refusé");
    assert.match(carte.texte, /Ce lien a expiré\./, "billet déjà servi : la phrase");
    assert.match(carte.texte, /← Mon espace/, "billet déjà servi : le seul lien");
    assert.ok(carte.couvre, "billet déjà servi : la carte couvre tout le jeu (on ne joue pas)");
    assert.ok(/^https:\/\/suivi\.mathsgo\.re\//.test(carte.lien), "billet déjà servi : le lien va à Mon espace");
    assert.equal(carte.marque, "1", "billet déjà servi : la marque reste (un rechargement redit le refus)");
    assert.ok(o.etat.appels.some((a) => a.corps.billet === BILLET_LEA), "billet déjà servi : c'est bien le même billet qui est rejoué");
    // Au clavier : vingt Tab, le focus ne quitte jamais la carte.
    const focus = [];
    for (let i = 0; i < 20; i += 1) {
      await o.page.keyboard.press("Tab");
      focus.push(await o.page.evaluate(() => {
        const a = document.activeElement;
        return !a || a === document.body || a === document.documentElement || document.getElementById("suivi-ferme").contains(a);
      }));
    }
    assert.ok(focus.every(Boolean), "billet déjà servi : au clavier, rien derrière la carte n'est atteignable");
    const derriere = await o.page.evaluate(() => {
      const autres = [...document.body.children].filter((e) => e.id !== "suivi-ferme" && e.tagName !== "SCRIPT");
      const actif = () => (document.querySelector(".screen.active") || {}).id || "";
      const avant = actif();
      window.SOLEY.openLevel(0);
      const apresNiveau = actif();
      // (Relecture Codex n°4, T4 : openWorld aussi, la fonction d'ui.js elle-même.)
      openWorld("lagon");
      const apresMonde = actif();
      return { inertes: autres.every((e) => e.inert && e.getAttribute("aria-hidden") === "true"), avant, apresNiveau, apresMonde };
    });
    assert.ok(derriere.inertes, "billet déjà servi : tout le reste de la page est inerte et caché aux lecteurs d'écran");
    assert.equal(derriere.apresNiveau, derriere.avant, "billet déjà servi : SOLEY.openLevel n'ouvre rien sous la carte");
    assert.equal(derriere.apresMonde, derriere.avant, "billet déjà servi : openWorld n'ouvre rien sous la carte");
    assert.deepEqual(await journalSave(o.page), [], "billet refusé : soley-save-v5 ni lue ni écrite");
    assert.equal(await o.page.evaluate(() => window.SOLEY.etoiles(0)), 0, "billet refusé : pas la progression de l'appareil");
    assert.deepEqual(o.erreurs, [], "billet refusé : erreurs JavaScript");
    await o.ctx.close();
    controles += 14;
  }

  // 6c. Solèy FERMÉ : au billet (403 « ferme »), puis sous un code (tuile fermée, écriture refusée).
  {
    const etat = { billets: { [BILLET_FERME]: "ferme" }, parcours: null };
    const o = await ouvrir(nav, { etat, suite: `#b=${BILLET_FERME}` });
    await o.page.waitForSelector("#suivi-ferme", { timeout: 8000 });
    const texte = await o.page.evaluate(() => [document.getElementById("suivi-ferme").getAttribute("data-motif"), document.getElementById("suivi-ferme").textContent.replace(/\s+/g, " ")]);
    assert.equal(texte[0], "ferme", "billet fermé : la carte « fermé »");
    assert.match(texte[1], /Solèy est fermé pour l’instant\./);
    assert.match(texte[1], /Solèy s’ouvre après ta séance de Défi calcul\./, "billet fermé : la phrase du serveur");
    assert.deepEqual(o.erreurs, [], "billet fermé : erreurs JavaScript");
    await o.ctx.close();
    controles += 4;
  }
  {
    const etat = { ferme: "Solèy est fermé pour l’instant.", parcours: P.noterVictoire(P.creer(), "lg01", { fruits: 0, pieces: 1 }, "2026-12-10"), revision: 4 };
    const o = await ouvrir(nav, { code: CODE, etat });
    await o.page.waitForSelector("#suivi-ferme", { timeout: 8000 });
    const vu = await o.page.evaluate(() => ({ motif: document.getElementById("suivi-ferme").getAttribute("data-motif"),
      texte: document.getElementById("suivi-ferme").textContent.replace(/\s+/g, " ") }));
    assert.equal(vu.motif, "ferme", "tuile fermée : la carte « fermé »");
    assert.match(vu.texte, /Ton professeur l’ouvrira quand ce sera le moment\./, "tuile fermée : la phrase (le serveur redit le titre)");
    assert.equal(o.etat.appels.filter((a) => /parcours\.php/.test(a.url) && !a.corps.lire).length, 0, "tuile fermée : aucune écriture");
    assert.deepEqual(o.erreurs, [], "tuile fermée : erreurs JavaScript");
    await o.ctx.close();
    controles += 4;
  }

  // 6d. Un AUTRE appareil écrit pendant le jeu : 409, fusion, renvoi — les deux niveaux restent.
  {
    const lg01 = P.noterVictoire(P.creer(), "lg01", { fruits: 0, pieces: 1 }, "2026-12-10");
    const etat = { parcours: lg01, revision: 1 };
    const o = await ouvrir(nav, { code: CODE, etat });
    // L'autre appareil : lg03 réussi, révision 2 (cette page a lu la révision 1).
    o.etat.parcours = P.noterVictoire(lg01, "lg03", { fruits: 0, pieces: 2 }, "2026-12-11");
    o.etat.revision = 2;
    const nom = "Zigzag dans le corail";
    const ident = await id(o.page, await o.page.evaluate((nom) => window.SOLEY.LV.find((l) => l.name === nom).w + ":" + nom, nom));
    await gagner(o.page, nom);
    await o.page.waitForTimeout(2500);
    assert.ok(o.etat.conflits >= 1, "autre appareil : le serveur a répondu 409");
    assert.equal(o.etat.revision, 3, "autre appareil : après la fusion, le renvoi passe (révision 3)");
    assert.ok(o.etat.parcours.n.lg03 && o.etat.parcours.n.lg03.r, "autre appareil : son niveau reste");
    assert.ok(o.etat.parcours.n[ident] && o.etat.parcours.n[ident].r, "autre appareil : la victoire de cette page reste");
    assert.ok(o.etat.parcours.n.lg01 && o.etat.parcours.n.lg01.r, "autre appareil : l'ancien niveau reste");
    assert.notEqual(ident, "lg03", "le niveau gagné ici n'est pas celui de l'autre appareil");
    assert.deepEqual(o.erreurs, [], "409 : erreurs JavaScript");
    await o.ctx.close();
    controles += 7;
  }

  // 6e. (Relecture Codex n°4, R5 et T4, 19/12/2026) Un cours de rattrapage est affiché (?niveau=pitons-6 :
  // le neuvième, puis le douzième), et le serveur FERME Solèy pendant ce temps (retour du réseau) : la
  // carte « fermé » couvre le jeu, le focus est sur « ← Mon espace ». Échap n'enchaîne PAS le cours
  // suivant derrière la carte (ni montré, ni noté vu) ; openWorld et openLevel n'ouvrent rien.
  {
    const etat = { parcours: null };
    const o = await ouvrir(nav, { code: CODE, etat, suite: "?niveau=pitons-6", largeur: 1200, hauteur: 800 });
    await o.page.waitForSelector("#coursov.show", { timeout: 8000 });
    assert.equal(await o.page.evaluate(() => coursId), "neuvieme", "fermé en cours : le neuvième est affiché");
    etat.ferme = "Solèy est fermé pour l’instant.";
    await o.page.evaluate(() => window.dispatchEvent(new Event("online")));
    await o.page.waitForSelector("#suivi-ferme", { timeout: 8000 });
    assert.equal(await o.page.evaluate(() => document.activeElement && document.activeElement.id), "suivi-ferme-espace", "fermé en cours : le focus est sur le lien");
    await o.page.keyboard.press("Escape");
    await o.page.keyboard.press("Escape");
    await o.page.waitForTimeout(300);
    const apres = await o.page.evaluate(() => ({ c08: Boolean(SUIVI.client.parcours.c.c08), cours: coursId,
      ecran: document.querySelector(".screen.active").id }));
    assert.equal(apres.c08, false, "fermé en cours : Échap ne note pas le douzième");
    assert.notEqual(apres.cours, "douzieme", "fermé en cours : le douzième n'est pas montré derrière la carte");
    const ouvre = await o.page.evaluate(() => {
      const actif = () => document.querySelector(".screen.active").id;
      const avant = actif();
      openWorld("lagon");
      const apresMonde = actif();
      openLevel(0);
      return { avant, apresMonde, apresNiveau: actif(), lg01: Boolean(SUIVI.client.parcours.n.lg01) };
    });
    assert.equal(ouvre.apresMonde, ouvre.avant, "fermé en cours : openWorld n'ouvre rien");
    assert.equal(ouvre.apresNiveau, ouvre.avant, "fermé en cours : openLevel n'ouvre rien");
    assert.equal(ouvre.lg01, false, "fermé en cours : aucune ouverture notée");
    assert.deepEqual(o.erreurs, [], "fermé en cours : erreurs JavaScript");
    await o.ctx.close();
    controles += 8;
  }

  await nav.close();
  console.log(`Solèy sous un code : ${controles} contrôles, visiteur inchangé, import, jeu suivi, barre du jeu, billet, fermé, 409, Échap derrière la carte.`);
})().catch((e) => { console.error(e); process.exit(1); });
