// Défi conversions, lot 1 : les écrans au navigateur, à 390 × 844, 375 × 667
// et 1440 × 900 (375 × 667 ajouté à l'audit du 12/11). Le robot de
// vérification du lot A2 (tests/defi-conversions-robot.cjs) joue en plus
// TOUS les écrans de chaque étape, à 4 tailles et dans 2 moteurs.
//
// Hors CI : « npm run verifier » la lance quand la branche touche l'appli
// (scripts/verifier-navigateur.mjs), ou à la main :
//   node tests/defi-conversions-ecrans.cjs
//   CHROMIUM_EXECUTABLE_PATH=/chemin/chrome node tests/defi-conversions-ecrans.cjs
//   DEFI_CONVERSIONS_CAPTURES=/dossier node tests/defi-conversions-ecrans.cjs   (dépose les captures)
//
// Ce qui est joué (hasard figé : Math.random = 0,5 ; la page donne au test
// la question à l'écran, MATHSGO_DEFI_CONVERSIONS_ECRAN.question(), pour y
// répondre juste ou faux). Lot 3 de la reprise (05/12/2026) : la carte à
// étoiles de Défi calcul a remplacé le parcours guidé.
//   - le premier jour : la carte d'un nouveau visiteur, le panneau d'une
//     étoile, « Je tente » raté (rien n'est corrigé pendant le test, les
//     erreurs corrigées à la fin), « J'apprends » de bout en bout (On te
//     montre, À toi, À retenir, l'étoile gagnée), « Je tente » réussi du
//     premier coup, Mon carnet, Comment ça marche ?, Effacer mon historique ;
//   - le lendemain : Mes conversions du jour (une erreur, la deuxième chance,
//     l'étoile gardée, l'étoile qui part), la fin, puis l'étoile suivante ;
//   - la ceinture jaune gagnée, « Séance terminée », la carte orange ;
//   - le mode professeur : la carte ouverte, le panneau, « Voir une série » ;
//   - le concret de On te montre : le verre doseur, la balance (10
//     tablettes), l'horloge ; et dans À toi des durées, chaque question tient
//     dans sa largeur ; les tonnes.
// À chaque écran : le cadre tient entier dans la fenêtre. Pendant une
// séance : RIEN NE BOUGE — question, zone d'aide, pavé et bouton gardent leur
// place et leur taille pendant la frappe, quand la zone d'aide se remplit ou
// se vide, quand la correction vient, et d'une question à l'autre.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const {chromium} = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const G = require(path.join(RACINE, "outils/conversions/conversions_generateurs.js"));
const P = require(path.join(RACINE, "outils/conversions/defi_conversions_parcours.js"));
const CARTE = require(path.join(RACINE, "outils/conversions/conversions_carte.js"));
const PAGE = "/outils/conversions/defi_conversions.html";
const CAPTURES = process.env.DEFI_CONVERSIONS_CAPTURES || "";
const GRAINE = 50000;
const JOUR = "2026-11-11";
const TAILLES = [{nom: "390x844", largeur: 390, hauteur: 844}, {nom: "375x667", largeur: 375, hauteur: 667}, {nom: "1440x900", largeur: 1440, hauteur: 900}]
  .filter(t => !process.env.DEFI_CONVERSIONS_TAILLES || process.env.DEFI_CONVERSIONS_TAILLES.split(",").includes(t.nom));
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon"};

function servir() {
  const serveur = http.createServer((requete, reponse) => {
    const chemin = decodeURIComponent(new URL(requete.url, "http://x").pathname);
    const fichier = path.join(RACINE, chemin);
    if (!fichier.startsWith(RACINE) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) { reponse.writeHead(404); reponse.end(); return; }
    reponse.writeHead(200, {"Content-Type": TYPES[path.extname(fichier)] || "application/octet-stream"});
    fs.createReadStream(fichier).pipe(reponse);
  });
  return new Promise(resolve => serveur.listen(0, "127.0.0.1", () => resolve(serveur)));
}

// DEFI_CONVERSIONS_POLICE="DejaVu Sans" : jouer avec une autre police, plus
// large (lot 3a : sans Inter, l'accueil dépassait chez Code). À la main
// seulement depuis le lot « police » (25/11/2026) : la page apporte Nunito
// sur tous les appareils, et la recette vérifie qu'elle s'écrit en Nunito.
const POLICE = (process.env.DEFI_CONVERSIONS_POLICE || "").replace(/[^\w \-]/g, "");
async function ouvrir(navigateur, base, taille, {prof = false, parcours = null, mouvement = false} = {}) {
  // (Sans les glissades de la carte, sauf pour les essayer : l'horloge figée les arrêterait.)
  const contexte = await navigateur.newContext({viewport: {width: taille.largeur, height: taille.hauteur}, reducedMotion: mouvement ? "no-preference" : "reduce"});
  const page = await contexte.newPage();
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(String(e)));
  page.on("console", m => { if (m.type() === "error") erreurs.push(m.text()); });
  if (!mouvement) await page.clock.setFixedTime(new Date(`${JOUR}T10:00:00`));
  await page.addInitScript(([p, police]) => {
    Math.random = () => 0.5;
    if (p && !sessionStorage.getItem("pose")) { localStorage.setItem("mathsgo-defi-conversions-parcours", p); sessionStorage.setItem("pose", "1"); }
    // Lot 3a : une autre police (les vrais appareils n'ont pas Inter).
    if (police) document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = `*{font-family:"${police}",sans-serif !important}`;
      document.head.appendChild(s);
    });
  }, [parcours ? JSON.stringify(parcours) : null, POLICE]);
  await page.goto(`${base}${PAGE}${prof ? "?prof=1" : ""}`);
  await page.waitForSelector("#cadre > *");
  if (!POLICE) {
    const police = await page.evaluate(() => ({
      declaree: getComputedStyle(document.querySelector("#cadre")).fontFamily,
      chargee: document.fonts.check("900 16px Nunito") && [...document.fonts].some(f => f.family.replace(/"/g, "") === "Nunito" && f.status === "loaded")
    }));
    if (!/^"?Nunito"?,/.test(police.declaree) || !police.chargee) erreurs.push(`La page ne s'écrit pas en Nunito (${police.declaree} ; Nunito ${police.chargee ? "chargée" : "pas chargée"})`);
  }
  return {page, contexte, erreurs};
}

async function capture(page, taille, nom) {
  if (!CAPTURES) return;
  fs.mkdirSync(CAPTURES, {recursive: true});
  await page.screenshot({path: path.join(CAPTURES, `${taille.nom}-${nom}.png`)});
}

// Le cadre tient entier : dans la fenêtre, et rien ne déborde de lui.
async function tientEntier(page, ou) {
  const m = await page.evaluate(() => {
    const c = document.getElementById("cadre");
    const r = c.getBoundingClientRect();
    return {bas: r.bottom, haut: window.innerHeight, deborde: c.scrollHeight - c.clientHeight, larg: r.right, l: window.innerWidth};
  });
  assert.ok(m.bas <= m.haut + 0.5, `${ou} : le cadre sort de la fenêtre (${m.bas} > ${m.haut})`);
  assert.ok(m.deborde <= 1, `${ou} : le contenu déborde du cadre de ${m.deborde} px`);
  assert.ok(m.larg <= m.l, `${ou} : le cadre sort en largeur`);
}

// La question tient dans sa largeur : rien ne sort du bloc « .q ».
async function questionEntiere(page, ou) {
  const sort = await page.evaluate(() => {
    const q = document.querySelector(".q");
    const r = q.getBoundingClientRect();
    return [...q.querySelectorAll("*")].filter(e => {
      const b = e.getBoundingClientRect();
      return b.width && (b.left < r.left - 0.5 || b.right > r.right + 0.5 || b.top < r.top - 0.5 || b.bottom > r.bottom + 0.5);
    }).map(e => e.textContent);
  });
  assert.deepEqual(sort, [], `${ou} : la question sort de son cadre`);
}

// Un dessin de On te montre est entier : dans sa zone, sous l'étiquette.
async function dessinEntier(page, ou) {
  const m = await page.evaluate(() => {
    const d = document.querySelector(".zone .dessin").getBoundingClientRect();
    const z = document.querySelector(".zone").getBoundingClientRect();
    const e = document.querySelector(".zone .etiq").getBoundingClientRect();
    return {haut: d.top - e.bottom, bas: z.bottom - d.bottom, g: d.left - z.left, dr: z.right - d.right};
  });
  Object.entries(m).forEach(([k, v]) => assert.ok(v >= -0.5, `${ou} : le dessin sort de sa zone (${k} ${v})`));
}

// Les places des blocs d'une séance.
async function places(page) {
  return page.evaluate(() => {
    const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); };
    // (Lot B3-1c : « Je ne sais pas » au milieu sans « Valider », à gauche
    // avec : sa place se compare entre deux questions de la même sorte.)
    const j = r("#cadre .jnsp");
    const seul = Boolean(document.querySelector("#cadre .duo-jnsp.jnsp-seul"));
    return {q: r(".q"), zone: r(".zone"), bas: r(".bas"), case: r(".case"), bouton: r("#cadre > .btn, #cadre > .duo"), jnsp: j && [seul ? "milieu" : "gauche"].concat(j)};
  });
}
function memesPlaces(a, b, ou) {
  for (const k of ["q", "zone", "bas", "bouton", "jnsp"]) {
    if (k === "jnsp" && a[k] && b[k] && a[k][0] !== b[k][0]) continue;
    assert.deepEqual(b[k], a[k], `${ou} : « ${k} » a bougé`);
  }
}

// La question à l'écran (lot 3a) : la page la donne.
async function ici(page) {
  return page.evaluate(() => window.MATHSGO_DEFI_CONVERSIONS_ECRAN.question());
}
// Lot « cohérence » (25/11) : « Un exemple », une question déjà faite avant
// une sorte que la leçon n'a pas montrée. On le passe par « À toi → ».
async function passerExemple(page) {
  let n = 0;
  for (let k = 0; k < 3; k += 1) {
    const q = await ici(page);
    if (!q || !q.exemple) break;
    assert.equal((await page.locator("#cadre .action").textContent()).trim(), "À toi →", "un exemple finit par « À toi → »");
    assert.equal(await page.locator("#cadre .zone.exemple .etiq.exemple").first().textContent(), "Un exemple");
    await page.locator("#cadre .action").click();
    n += 1;
  }
  return n;
}
// `photo` (lot C, 12/12/2026) : juste après une réponse juste, « ✓ Juste ! »
// est écrit en vert à la place de « Valider » ; la rangée ne bouge pas.
async function repondre(page, juste = true, photo = null) {
  await passerExemple(page);
  const q = await ici(page);
  assert.ok(q, "une question à l'écran");
  // Relier, ranger (lot A2 bis) : au doigt, puis Valider.
  if (q.forme === "associer" || q.forme === "ranger") {
    if (q.forme === "associer") {
      const lien = juste ? q.bonnes : [q.bonnes[1], q.bonnes[0], q.bonnes[2]];
      for (let i = 0; i < 3; i += 1) { await page.locator(".assoc .obj").nth(i).click(); await page.locator(".assoc .mes").nth(lien[i]).click(); }
    } else {
      const ordre = juste ? q.ordre : [q.ordre[1], q.ordre[0], ...q.ordre.slice(2)];
      for (const k of ordre) await page.locator(".ranger button").nth(k).click();
    }
    await page.locator("#cadre .action").click();
  } else if (q.forme === "plusieurs") {
    // Lot B2-1b : « Coche » — les bonnes cartes (faux : et une fausse).
    const cartes = juste ? q.bons : q.bons.concat([[0, 1, 2, 3].find(k => !q.bons.includes(k))]);
    for (const k of cartes) await page.locator(".coche button").nth(k).click();
    await page.locator("#cadre .action").click();
  } else if (q.choix) {
    const i = juste ? q.bon : (q.bon + 1) % q.choix.length;
    await page.locator(".choix button").nth(i).click();
  } else {
    const r = Array.isArray(q.reponse) ? q.reponse : [q.reponse];
    const valeurs = juste ? r : r.map(x => `${x}1`);
    for (let k = 0; k < valeurs.length; k += 1) {
      if (k) await page.keyboard.press("Tab");
      for (const c of String(valeurs[k]).replace(/\s/g, "")) await page.keyboard.press(c === "," ? "Comma" : c);
    }
    await page.keyboard.press("Enter");
  }
  if (photo) {
    await page.waitForTimeout(120);
    const action = page.locator("#cadre .action");
    assert.equal((await action.textContent()).trim(), juste ? "✓ Juste !" : "Valider", `${photo.ou} : « ✓ Juste ! » après une réponse juste`);
    if (juste) assert.equal(await action.evaluate(b => getComputedStyle(b).backgroundColor), "rgb(20, 116, 71)", `${photo.ou} : « Juste ! » en vert`);
    memesPlaces(photo.avant, await places(page), `${photo.ou}, « Juste ! »`);
    if (photo.nom) await capture(page, photo.taille, photo.nom);
  }
  await page.waitForTimeout(juste ? 850 : 200);
  return q;
}
// « Je ne sais pas » (lot 3a) : la correction, sans reproche.
async function jeNeSaisPas(page) {
  const q = await ici(page);
  await page.locator("#cadre .jnsp").click();
  await page.waitForTimeout(200);
  assert.equal(await page.locator("#cadre .verd.neutre").getByText("Regarde bien la correction.").count(), 1, "« Je ne sais pas » : la correction, sans reproche");
  assert.equal(await page.locator("#cadre .verd.ko").count(), 0, "« Je ne sais pas » : pas de « Ce n'est pas ça »");
  assert.equal(await page.locator("#cadre .jnsp").evaluate(b => getComputedStyle(b).visibility), "hidden", "« Je ne sais pas » se cache (sa place reste)");
  return q;
}
async function bouton(page, texte) {
  await page.locator("#cadre button, #voile button").filter({hasText: texte}).first().click();
  await page.waitForTimeout(60);
}

// Faire glisser la poignée du haut du glisse-unité jusqu'à une unité.
async function glisserPoignee(page, cible) {
  const p = await page.locator(".gu2-poignee.dessus").boundingBox();
  const ici = await page.locator(".gu2-tete button.on").boundingBox();
  const c = await cible.boundingBox();
  const x0 = p.x + p.width / 2;
  await page.mouse.move(x0, p.y + p.height / 2);
  await page.mouse.down();
  await page.mouse.move(x0 + (c.x - ici.x), p.y + p.height / 2, {steps: 8});
  await page.mouse.up();
  await page.waitForTimeout(250);
}


// ------------------------------------------------------------------
// Lot 3 de la reprise (05/12/2026) : la carte chez l'élève.
// (Correctif après Codex du lot F : la version 4 a sa case ; les parcours
// posés au départ vont dans celle de la version 3, relue par la page.)
const CLE = P.CLE_STOCKAGE;
const E = P.E;
async function stocke(page) {
  // (Rien encore écrit par la page : la case posée au départ, celle de la
  // version 3.)
  return page.evaluate(([cle, ancienne]) => JSON.parse(localStorage.getItem(cle) || localStorage.getItem(ancienne)), [CLE, P.CLE_STOCKAGE_3]);
}
// Toucher une étoile de la carte (son panneau s'ouvre).
async function toucherEtoile(page, code) {
  const palier = CARTE.etoile(code).palier;
  await page.locator(".ce-onglet").nth(palier - 1).click();
  await page.locator(`.ce-case[data-code="${code}"]`).click();
  await page.waitForTimeout(60);
}
// « Je ne sais pas » pendant « Je tente » : pas de correction, on avance.
async function jeNeSaisPasTente(page) {
  const q = await ici(page);
  await page.locator("#cadre .jnsp").click();
  await page.waitForTimeout(950);
  return q;
}
// « Je tente » jusqu'au bout : `faux` (les places ratées), `jnsp`.
async function jouerTente(page, ou, taille, {faux = [], jnsp = [], captures = false} = {}) {
  const total = Number((await page.locator(".bseance .chip").textContent()).split("sur")[1]);
  const avant = await places(page);
  const vus = [];
  for (let k = 0; k < total; k += 1) {
    assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), `${k + 1}sur${total}`, `${ou} : question ${k + 1}`);
    memesPlaces(avant, await places(page), `${ou}, Je tente ${k + 1}`);
    await tientEntier(page, `${ou}, Je tente ${k + 1}`);
    await questionEntiere(page, `${ou}, Je tente ${k + 1}`);
    if (k === 0 && captures) await capture(page, taille, "03-je-tente");
    if (jnsp.includes(k)) vus.push(await jeNeSaisPasTente(page));
    else if (faux.includes(k)) {
      vus.push(await repondre(page, false));
      // Pas de correction pendant le test (choix de Gwenaël du 05/12).
      assert.equal(await page.locator(".zone .etiq").getByText("La bonne réponse").count(), 0, `${ou} : pas de correction pendant « Je tente »`);
      assert.equal(await page.locator(".zone .dix i.ko").count(), faux.concat(jnsp).filter(x => x <= k).length, `${ou} : la case de l'erreur`);
      if (captures) await capture(page, taille, "04-je-tente-apres-erreur");
      await page.waitForTimeout(800);
    } else vus.push(await repondre(page));
  }
  assert.equal(new Set(vus.map(q => q.cle)).size, total, `${ou} : des questions toutes différentes`);
  return vus;
}

async function scenarioPremierJour(navigateur, base, taille) {
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille);
  const ou = `${taille.nom} premier jour`;
  await tientEntier(page, `${ou}, la carte`);
  assert.equal(await page.locator("footer, .site-footer").count(), 0, "pas de pied de page");
  assert.equal(await page.locator(".ce-onglet").count(), 6, "les six ceintures");
  assert.equal(await page.locator(".ce-porteur").getByText("Ceinture jaune").count(), 1);
  assert.equal(await page.locator(".ce-case").count(), 10, "les 10 étoiles de la ceinture jaune");
  assert.equal(await page.locator(".ce-case.aGagner").count(), 5, "la première étoile de chaque ligne est ouverte");
  assert.equal(await page.locator(".ce-case.fermee").count(), 5);
  assert.equal(await page.locator(".ce-case.suivante").getAttribute("data-code"), "R1");
  assert.equal(await page.getByText("Tu connais déjà").count(), 0, "plus de « Tu connais déjà ? »");
  assert.equal(await page.getByText("Mes conversions du jour").count(), 0, "rien ne revient le premier jour");
  await capture(page, taille, "01-carte");
  // Une étoile fermée : son panneau dit laquelle gagner d'abord.
  await page.locator('.ce-case[data-code="R2"]').click();
  assert.equal(await page.locator("#voile .ce-phrase").getByText("D'abord").count(), 1);
  assert.equal(await page.locator("#voile").getByText("Je tente").count(), 0, "une étoile fermée ne se tente pas");
  await page.locator(".ce-fermer").click();
  // Le panneau de la première étoile : Je tente, J'apprends.
  await toucherEtoile(page, "R1");
  assert.equal(await page.locator("#voile .ce-choix .btn").count(), 2);
  assert.equal(await page.locator("#voile").getByText("10 questions · 9 justes pour gagner").count(), 1);
  await capture(page, taille, "02-panneau");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#voile").isHidden(), true, "Échap ferme le panneau");
  // « Commencer » : l'étoile proposée, par « Je tente ».
  await bouton(page, "Commencer");
  assert.equal(await page.locator(".bseance").getByText("Je tente").count(), 1);
  await jouerTente(page, ou, taille, {faux: [3], jnsp: [5], captures: true});
  assert.equal(await page.getByText("Pas encore.").count(), 1);
  assert.equal(await page.getByText("8 justes sur 10 · il en faut 9").count(), 1);
  assert.equal(await page.locator(".corr .err").count(), 2, "les deux erreurs corrigées à la fin");
  assert.equal(await page.locator(".corr").getByText("Tu ne savais pas.").count(), 1);
  await tientEntier(page, `${ou}, pas encore`);
  await capture(page, taille, "05-pas-encore");
  let s = await stocke(page);
  assert.equal(s.version, 5);
  assert.equal(Object.keys(s.rates).length, 2, "lot F : la réponse fausse et « Je ne sais pas » sont gardées");
  assert.equal(s.etoiles.R1[E.boite], 0);
  assert.equal(s.etoiles.R1[E.tentes], 1, "le « Je tente » raté est compté");
  // J'apprends : On te montre (un temps par repère), la liste, À toi.
  await bouton(page, "J'apprends");
  // La liste (25/12/2026) : la leçon, les paires, « Relie », les questions.
  // « Mes premiers repères » a en plus la chasse dans la cour en 3D et les
  // cartes de tête ; sans 3D sur l'appareil, les deux chasses ne se proposent pas.
  const en3D = await page.evaluate(() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl") || c.getContext("experimental-webgl")); } catch (e) { return false; } });
  assert.deepEqual(await page.locator(".type").evaluateAll(l => l.map(b => b.dataset.ligne)),
    ["lecon", "chasse0", "cartes0", "chasse1", "cartes1", "paires", "relie", "questions"].filter(l => en3D || !l.startsWith("chasse")), `${ou} : la liste de la première étoile`);
  await tientEntier(page, `${ou}, la liste`);
  await bouton(page, "Commencer");
  const nTemps = await page.evaluate(() => window.MATHSGO_CONVERSIONS_CARTE.etape("R1").apprends.length);
  for (let i = 0; i < nTemps; i += 1) {
    await tientEntier(page, `${ou}, on te montre ${i + 1}`);
    if (i === 0) await capture(page, taille, "06-on-te-montre");
    await bouton(page, "Suivant");
    await page.waitForTimeout(i ? 50 : 3500);
    if (await page.locator(".bseance .chip").count() && (await page.locator(".bseance .chip").textContent()).replace(/\s/g, "") === `${i + 1}/${nTemps}`) await bouton(page, "Suivant");
  }
  assert.equal(await page.locator(".liste-avant .carte-rep").count(), 11, "la liste des onze repères avant À toi (le petit gobelet, 07/12/2026)");
  await tientEntier(page, `${ou}, la liste à recopier`);
  await bouton(page, "La liste");
  assert.equal(await page.locator('.type.ok').count(), 1, `${ou} : la leçon vue a sa coche`);
  assert.equal(await page.locator('.type.ok[data-ligne="lecon"]').count(), 1);
  // Le jeu de paires (08/12/2026) : deux parties (les longueurs ; les
  // masses et les contenances), dans la liste. Passé, il n'a pas sa coche.
  await choisirType(page, "paires");
  assert.equal(await page.locator(".paires .pcarte").count(), 10, "5 paires de longueurs");
  await tientEntier(page, `${ou}, les paires 1`);
  await capture(page, taille, "06b-paires");
  await bouton(page, "Partie suivante");
  assert.equal(await page.locator(".paires .pcarte").count(), 12, "6 paires de masses et de contenances");
  await tientEntier(page, `${ou}, les paires 2`);
  await bouton(page, "Passer");
  assert.equal(await page.locator('.type.ok[data-ligne="paires"]').count(), 0, `${ou} : les paires passées n'ont pas de coche`);
  await choisirType(page, "questions");
  const avant = await places(page);
  await tientEntier(page, `${ou}, à toi`);
  await capture(page, taille, "07-a-toi-outil");
  await repondre(page, false);
  // (24/12/2026 : la seconde chance, puis la correction.)
  if (await page.locator(".zone .etiq.pas-encore").count()) {
    memesPlaces(avant, await places(page), `${ou}, « Pas encore »`);
    await repondre(page, false);
  }
  memesPlaces(avant, await places(page), `${ou}, après une erreur`);
  await capture(page, taille, "08-a-toi-erreur");
  // Lot C (12/12/2026) : après une erreur, UN seul cadre, vert (la bonne
  // réponse) ; la réponse de l'élève reste dans la question, barrée.
  const apresErreur = await page.evaluate(() => ({
    cadres: [...document.querySelectorAll("#cadre .zone")].filter(z => parseFloat(getComputedStyle(z).borderTopWidth) > 0 && getComputedStyle(z).borderTopStyle !== "none").map(z => z.className),
    vert: getComputedStyle(document.querySelector("#cadre .zone.ko")).borderTopColor,
    barree: [...document.querySelectorAll(".q .case.rouge")].every(c => getComputedStyle(c).textDecorationLine.includes("line-through"))
  }));
  assert.deepEqual(apresErreur.cadres, ["zone ko"], `${ou} : un seul cadre après une erreur`);
  assert.equal(apresErreur.vert, "rgb(169, 220, 192)", `${ou} : le cadre de la bonne réponse est vert`);
  assert.ok(apresErreur.barree, `${ou} : la réponse de l'élève reste, barrée`);
  await bouton(page, "Suivant");
  await jeNeSaisPas(page);
  memesPlaces(avant, await places(page), `${ou}, après « Je ne sais pas »`);
  await bouton(page, "Suivant");
  let i = 2;
  while (await page.locator(".retenir, .cahier").count() === 0 && i < 25) {
    memesPlaces(avant, await places(page), `${ou}, question ${i + 1}`);
    await repondre(page, true, i === 2 ? {ou, avant, taille, nom: "08b-a-toi-juste"} : null);
    i += 1;
  }
  assert.ok(await page.locator(".retenir, .cahier").count(), "À retenir après « À toi »");
  await tientEntier(page, `${ou}, à retenir`);
  await capture(page, taille, "09-a-retenir");
  // La leçon finie ne donne plus l'étoile (06/12/2026) : elle mène à
  // « Je tente », qui la donne, en boîte 2 : elle revient demain.
  s = await stocke(page);
  assert.equal(s.etoiles.R1[E.boite], 0, "la leçon ne donne pas l'étoile");
  assert.equal(s.etoiles.R1[E.lecon], 2, "la leçon est finie");
  await bouton(page, "Je tente");
  await jouerTente(page, `${ou} R1`, taille);
  s = await stocke(page);
  assert.equal(s.etoiles.R1[E.boite], 2, "« Je tente » donne l'étoile, en boîte 2");
  assert.equal(s.etoiles.R1[E.echeance], P.ajouterJours(JOUR, 1));
  assert.equal(s.etoiles.R1[E.gagnee], JOUR);
  assert.deepEqual(P.gestes(s).filter(g => g.etoile === "R1").map(g => [g.jour, g.quoi]).sort(), [[JOUR, "gagneeTente"], [JOUR, "tenteRate"]], "le journal des étoiles : le « Je tente » raté, puis l'étoile gagnée");
  assert.equal(await page.getByText("Étoile gagnée").count(), 1);
  assert.equal(await page.getByText("Elle revient demain").count(), 1);
  await tientEntier(page, `${ou}, étoile gagnée`);
  await capture(page, taille, "10-etoile-gagnee");
  // « Étoile suivante » : R2, tout en choix, aucune erreur permise ; du
  // premier coup : boîte 2 comme les autres (choix de Gwenaël, 05/12), elle
  // revient demain.
  await bouton(page, "Étoile suivante");
  assert.equal(await page.locator(".bseance small").getByText("Quelle unité choisir").count(), 1);
  assert.equal(await page.getByText("8 justes sur 8 et l'étoile est à toi").count(), 1);
  await jouerTente(page, `${ou} R2`, taille);
  assert.equal(await page.getByText("Étoile gagnée").count(), 1);
  assert.equal(await page.getByText("Du premier coup").count(), 1);
  assert.equal(await page.getByText("Elle revient demain").count(), 1);
  await tientEntier(page, `${ou}, du premier coup`);
  await capture(page, taille, "11-du-premier-coup");
  s = await stocke(page);
  assert.equal(s.etoiles.R2[E.boite], 2);
  assert.equal(s.etoiles.R2[E.echeance], P.ajouterJours(JOUR, 1));
  const se = Object.values(s.seances);
  assert.equal(se.length, 1, "une séance");
  assert.deepEqual([se[0][P.I.tentes], se[0][P.I.reussis], se[0][P.I.lecons], se[0][P.I.gagnees]], [3, 2, 1, 2], "séance : 3 « Je tente », 2 réussis, 1 leçon, 2 étoiles");
  // La carte : deux étoiles, la suivante proposée ; rien à revoir aujourd'hui.
  await bouton(page, "La carte");
  await page.reload();
  await page.waitForSelector("#cadre > *");
  assert.equal(await page.locator(".ce-case.gagnee").count(), 2);
  assert.equal(await page.locator(".ce-porteur").getByText("2 étoiles sur 10").count(), 1);
  assert.equal(await page.locator(".ce-continuer").getByText("Continuer").count(), 1);
  assert.equal(await page.locator(".ce-case.suivante").getAttribute("data-code"), "P1");
  await tientEntier(page, `${ou}, la carte après`);
  await capture(page, taille, "12-carte-deux-etoiles");
  // Une étoile gagnée : son panneau, « J'apprends ».
  await toucherEtoile(page, "R1");
  assert.equal(await page.locator("#voile").getByText("Elle revient demain").count(), 1);
  assert.equal(await page.locator("#voile").getByText("J'apprends", {exact: true}).count(), 1);
  assert.equal(await page.locator("#voile").getByText("Je tente").count(), 0);
  await capture(page, taille, "13-panneau-gagnee");
  await page.locator(".ce-fermer").click();
  // Mon carnet : les repères de l'étoile gagnée.
  await bouton(page, "Mon carnet");
  assert.equal(await page.locator(".carnet .carte-rep").count(), 11);
  await tientEntier(page, `${ou}, carnet`);
  await capture(page, taille, "14-carnet");
  await page.locator(".tete-ecran .rond").click();
  // Mes boîtes : les deux étoiles gagnées sont dans la boîte 2 ; toucher une
  // étoile ouvre son panneau sur la carte.
  await bouton(page, "Mes boîtes");
  assert.equal(await page.locator(".bo-rang").count(), 7);
  assert.equal(await page.locator('.bo-rang[data-boite="2"] .bo-etoile').count(), 2);
  assert.equal(await page.locator(".bo-etoile").count(), 2);
  await tientEntier(page, `${ou}, mes boîtes`);
  await capture(page, taille, "14b-mes-boites");
  await page.locator('.bo-etoile[data-code="R1"]').click();
  assert.equal(await page.locator("#voile").getByText("J'apprends", {exact: true}).count(), 1);
  await page.locator(".ce-fermer").click();
  await page.locator(".ce-aide").click();
  assert.equal(await page.getByText("Une carte d'étoiles").count(), 1);
  await tientEntier(page, `${ou}, comment ça marche`);
  await capture(page, taille, "15-comment-ca-marche");
  await page.locator(".tete-ecran .rond").click();
  // « Effacer mon historique », par-dessus l'écran.
  await bouton(page, "Effacer mon historique");
  await capture(page, taille, "16-effacer");
  await bouton(page, "Non, je garde tout");
  assert.equal((await stocke(page)).etoiles.R1[E.boite], 2);
  await bouton(page, "Effacer mon historique");
  await bouton(page, "Oui, tout effacer");
  assert.equal(await page.locator(".ce-case.gagnee").count(), 0);
  assert.deepEqual(erreurs, []);
  await contexte.close();
}

// Le lendemain : « Mes conversions du jour ». Trois étoiles reviennent.
// R1 : juste (elle monte). R2 (tout en choix, deux questions) : la 2e
// fausse, la deuxième chance juste (rien ne bouge, elle revient demain).
// P1 : fausse deux fois (elle part).
async function scenarioLendemain(navigateur, base, taille) {
  const hier = P.ajouterJours(JOUR, -1);
  let p = P.creer();
  // (C1, R2, D1 : trois étoiles qui ne sont pas « par cœur » — une étoile
  // par cœur qui revient pose une question par fait, scénario à part. C1
  // est due depuis plus longtemps : elle passe la première.)
  p = P.gagner(p, "C1", P.ajouterJours(hier, -1), {parTente: true}).parcours;
  ["R2", "D1"].forEach(c => { p = P.gagner(p, c, hier, {parTente: true}).parcours; });
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
  const ou = `${taille.nom} lendemain`;
  await tientEntier(page, `${ou}, la carte`);
  assert.equal((await page.locator(".ce-continuer small").textContent()).replace(/\s/g, " "), "D'abord : 3 étoiles à revoir");
  // La carte marque les étoiles qui reviennent aujourd'hui (06/12/2026).
  assert.deepEqual(await page.locator(".ce-case.revient").evaluateAll(l => l.map(b => b.dataset.code).sort()), ["C1", "D1", "R2"], `${ou} : les trois étoiles qui reviennent sont marquées`);
  assert.equal((await page.locator(".ce-legende").textContent()).replace(/\s/g, " ").trim(), "3 étoiles reviennent aujourd'hui");
  assert.equal(await page.locator(".ce-onglet.revient").count(), 1, `${ou} : un point sur l'onglet de la ceinture`);
  await capture(page, taille, "20-carte-conversions-du-jour");
  await bouton(page, "Continuer");
  assert.equal(await page.locator(".bseance").getByText(/conversions du jour/i).count(), 1);
  const avant = await places(page);
  await tientEntier(page, `${ou}, retour 1`);
  await capture(page, taille, "21-conversions-du-jour");
  // C1 : ses deux sortes, justes.
  await repondre(page, true, {ou, avant, taille, nom: "21b-conversions-du-jour-juste"});
  assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), "1sur3", "la même étoile continue");
  await repondre(page);
  await page.waitForTimeout(900);
  let s = await stocke(page);
  assert.equal(s.etoiles.C1[E.boite], 3, "un retour juste : une boîte de plus");
  assert.equal(s.etoiles.C1[E.echeance], P.ajouterJours(JOUR, 3));
  // R2 (une question de chacune de ses sortes) : la 1re juste, la 2e fausse
  // → correction, deuxième chance juste, puis les autres sortes passent encore.
  memesPlaces(avant, await places(page), `${ou}, retour 2`);
  assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), "2sur3");
  await repondre(page);
  assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), "2sur3", "la même étoile continue : toutes ses sortes");
  const ratee = await repondre(page, false);
  memesPlaces(avant, await places(page), `${ou}, la correction`);
  assert.equal(await page.locator(".zone .etiq").getByText("La bonne réponse").count(), 1, "la correction tout de suite");
  await tientEntier(page, `${ou}, la correction`);
  await capture(page, taille, "22-conversions-du-jour-erreur");
  s = await stocke(page);
  assert.equal(s.etoiles.R2[E.boite], 2);
  await bouton(page, "Réessayer");
  assert.equal(await page.locator(".zone").getByText("Deuxième chance").count(), 1);
  memesPlaces(avant, await places(page), `${ou}, la deuxième chance`);
  await capture(page, taille, "23-deuxieme-chance");
  const seconde = await ici(page);
  assert.notEqual(seconde.cle, ratee.cle, "une autre question");
  await repondre(page);
  await page.waitForTimeout(1100);
  assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), "2sur3", "après la deuxième chance, la sorte suivante");
  for (let i = 2; i < CARTE.etoile("R2").sortes.length; i += 1) { await repondre(page); await page.waitForTimeout(1100); }
  await page.waitForTimeout(500);
  s = await stocke(page);
  assert.equal(s.etoiles.R2[E.boite], 2, "un accident : rien ne bouge");
  assert.equal(s.etoiles.R2[E.attente], 0);
  assert.equal(s.etoiles.R2[E.echeance], P.ajouterJours(JOUR, 1), "elle revient demain");
  // D1 : fausse deux fois.
  assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), "3sur3");
  await repondre(page, false);
  await bouton(page, "Réessayer");
  await jeNeSaisPas(page);
  memesPlaces(avant, await places(page), `${ou}, l'étoile part`);
  assert.equal(await page.getByText("L'étoile part").count(), 1);
  await capture(page, taille, "24-etoile-partie");
  s = await stocke(page);
  assert.equal(s.etoiles.D1[E.boite], 0, "deux fois fausse : l'étoile part");
  assert.equal(s.etoiles.D1[E.perdue], 1);
  assert.equal(s.etoiles.D1[E.gagnee], hier, "elle a été gagnée une fois");
  await bouton(page, "Suivant");
  assert.equal(await page.getByText("2 étoiles gardées sur 3").count(), 1);
  await tientEntier(page, `${ou}, la fin`);
  await capture(page, taille, "25-conversions-du-jour-fin");
  const se = Object.values(s.seances);
  assert.deepEqual([se[0][P.I.posees], se[0][P.I.justes], se[0][P.I.perdues]], [3, 1, 1], "séance : 3 étoiles revues, 1 juste du premier coup, 1 partie");
  // La carte : l'étoile partie est à regagner ; le paquet est fait.
  await bouton(page, "La carte");
  assert.equal(await page.locator('.ce-case[data-code="D1"].aGagner').count(), 1);
  assert.equal(await page.locator(".ce-continuer small").getByText("Ensuite").count(), 1, "le paquet du jour est fait");
  assert.deepEqual(await page.locator(".ce-case.revient").evaluateAll(l => l.map(b => b.dataset.code)), [], `${ou} : plus aucune marque, le paquet est fait`);
  await capture(page, taille, "26-carte-apres");
  await toucherEtoile(page, "D1");
  assert.equal(await page.locator("#voile").getByText("Cette étoile est partie").count(), 1);
  await capture(page, taille, "27-panneau-partie");
  assert.deepEqual(erreurs, []);
  await contexte.close();
}

// La ceinture jaune : la dernière étoile gagnée. Puis « Séance terminée »
// après 10 minutes de travail (une fois).
async function scenarioCeinture(navigateur, base, taille) {
  const hier = P.ajouterJours(JOUR, -1);
  const codes = CARTE.etoilesDuPalier(1).map(e => e.code);
  const derniere = codes[codes.length - 1];
  let p = P.creer();
  // (Gagnées avant-hier, revenues justes hier : boîte 3, rien ne revient aujourd'hui.)
  codes.slice(0, -1).forEach(c => { p = P.noterRetour(P.gagner(p, c, P.ajouterJours(hier, -1), {parTente: true}).parcours, c, "juste", hier); });
  p = P.noterSeance(p, {id: 7, jour: JOUR, posees: 0, justes: 0, tentes: 3, reussis: 3, lecons: 0, gagnees: 3, perdues: 0, secondes: 620}, JOUR).parcours;
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
  const ou = `${taille.nom} ceinture`;
  assert.equal(await page.locator(".ce-porteur").getByText("9 étoiles sur 10").count(), 1);
  assert.equal(await page.locator(".ce-case.suivante").getAttribute("data-code"), derniere);
  assert.equal((await page.locator(".ce-continuer").textContent()).includes("10 minutes"), false, "après 10 minutes : « Continuer » tout court");
  await bouton(page, "Continuer");
  await jouerTente(page, ou, taille);
  assert.equal(await page.getByText("Étoile gagnée").count(), 1);
  await bouton(page, "Continuer");
  assert.equal(await page.getByText("Nouvelle ceinture").count(), 1);
  assert.equal(await page.locator(".titre-fin").getByText("Ceinture jaune").count(), 1);
  await tientEntier(page, `${ou}, ceinture gagnée`);
  await capture(page, taille, "30-ceinture-gagnee");
  const s = await stocke(page);
  assert.equal(s.ceintures[0], JOUR);
  await bouton(page, "Continuer");
  // 10 minutes de travail aujourd'hui : « Séance terminée », une fois.
  assert.equal(await page.getByText("Séance terminée").count(), 1);
  await tientEntier(page, `${ou}, séance terminée`);
  await capture(page, taille, "31-seance-terminee");
  await bouton(page, "La carte");
  assert.equal(await page.locator(".ce-onglet").first().getByText("gagnée").count(), 1);
  assert.equal(await page.locator(".ce-porteur").getByText("Ceinture orange").count(), 1, "la carte passe à la ceinture suivante");
  await tientEntier(page, `${ou}, la carte orange`);
  await capture(page, taille, "32-carte-ceinture-orange");
  assert.deepEqual(erreurs, []);
  await contexte.close();
}

// Le mode professeur : la même carte, tout ouvert, rien n'est enregistré.
// Lot « l'aide par sorte » (05/12/2026, choix de Gwenaël : « l'outil une fois
// par sorte »). Dans « À toi », la première question de chaque sorte vient
// avec son outil, puis toutes les sortes passent sans aide ; une erreur
// ramène l'image sur la même sorte. Une étoile coupée a sa leçon à elle.
// Le carnet a une page « Mes conversions ».
// « On te montre » : chaque temps (le premier appui joue le geste), jusqu'à
// la liste.
async function passerOnTeMontre(page) {
  await choisirType(page, "lecon");
  for (let k = 0; k < 12 && !(await ici(page)) && !(await page.locator(".types").count()); k += 1) {
    await page.locator("#cadre .action").click();
    await page.waitForTimeout(k ? 400 : 3500);
  }
}
async function phaseAToi(page) {
  return page.evaluate(() => { const z = document.querySelector("#cadre .zone"); return z.classList.contains("outil") ? "outil" : z.classList.contains("image") ? "image" : "aucun"; });
}
// Un type choisi dans la liste (24/12/2026), jusqu'à la liste ou « À retenir ».
const finDuType = page => page.locator(".types, .retenir").count();
async function choisirType(page, n) {
  await page.locator(`.type[data-ligne="${n}"]`).click();
  await page.waitForTimeout(60);
}
// Le retour complet (choix de Gwenaël du 05/12 au soir) : une étoile qui
// revient après une semaine ou plus pose une question de CHAQUE sorte.
async function scenarioRetourComplet(navigateur, base, taille) {
  let p = P.creer();
  ["C2", "D1"].forEach(c => {
    p = P.gagner(p, c, P.ajouterJours(JOUR, -20), {parTente: false}).parcours;
    p = P.noterRetour(p, c, "juste", P.ajouterJours(JOUR, -19));
    p = P.noterRetour(p, c, "juste", P.ajouterJours(JOUR, -16));
  });
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
  const ou = `${taille.nom} retour complet`;
  assert.equal((await stocke(page)).etoiles.C2[E.boite], 4);
  await bouton(page, "Continuer");
  // « Vers une unité plus grande » : trois sortes, trois questions.
  const sortes = [];
  sortes.push((await ici(page)).sorteEtoile);
  await repondre(page);
  assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), "1sur2", `${ou} : la même étoile continue`);
  // La 2e : fausse, puis la deuxième chance juste ; la 3e sorte passe encore.
  sortes.push((await ici(page)).sorteEtoile);
  await repondre(page, false);
  await tientEntier(page, `${ou}, la correction`);
  await bouton(page, "Réessayer");
  await repondre(page);
  await page.waitForTimeout(1100);
  assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), "1sur2", `${ou} : après la deuxième chance, la troisième sorte`);
  sortes.push((await ici(page)).sorteEtoile);
  await tientEntier(page, `${ou}, la troisième question`);
  await repondre(page);
  await page.waitForTimeout(1600);
  assert.equal(new Set(sortes).size, 3, `${ou} : trois sortes différentes (${sortes})`);
  let s = await stocke(page);
  assert.equal(s.etoiles.C2[E.boite], 4, `${ou} : une deuxième chance, l'étoile reste dans sa boîte`);
  assert.equal(s.etoiles.C2[E.echeance], P.ajouterJours(JOUR, 1), `${ou} : elle revient demain`);
  // « Heures et minutes » : une question par sorte, tout juste, une boîte de plus.
  assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), "2sur2");
  const d1 = CARTE.etoile("D1");
  for (let i = 0; i < d1.sortes.length + d1.rares.length; i += 1) await repondre(page);
  await page.waitForTimeout(900);
  s = await stocke(page);
  assert.equal(s.etoiles.D1[E.boite], 5, `${ou} : tout juste, une boîte de plus`);
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
}

// Le mode d'essai (`?essai=1`, 06/12/2026) : un parcours d'essai dans la
// mémoire de l'onglet, « Jour suivant » ; le vrai parcours n'est ni lu ni
// écrit.
async function scenarioEssai(navigateur, base, taille) {
  const vrai = P.gagner(P.creer(), "C1", P.ajouterJours(JOUR, -1), {parTente: true}).parcours;
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: vrai});
  const ou = `${taille.nom} essai`;
  // (La page ordinaire, ouverte d'abord, a rangé la case d'avant dans celle
  // d'aujourd'hui : le mode essai ne doit plus y toucher.)
  const rangee = await page.evaluate(cle => localStorage.getItem(cle), CLE);
  assert.ok(rangee, `${ou} : l'ouverture range ce qui vient de la case d'avant`);
  await page.goto(`${base}${PAGE}?essai=1`);
  await page.waitForSelector(".bessai");
  assert.equal(await page.locator(".ce-case.gagnee").count(), 0, `${ou} : le vrai parcours n'est pas lu`);
  assert.equal((await page.locator(".bessai").textContent()).includes("jour 1"), true);
  for (const code of ["R1", "R2"]) {
    await toucherEtoile(page, code);
    await page.locator("#voile").getByText("gagner cette étoile sans jouer").click();
    await page.waitForTimeout(80);
  }
  assert.equal(await page.locator(".ce-case.gagnee").count(), 2);
  assert.equal(await page.locator(".ce-case.revient").count(), 0, `${ou} : rien ne revient le jour même`);
  await tientEntier(page, `${ou}, la carte`);
  await page.locator(".bessai").getByText("Jour suivant").click();
  await page.waitForFunction(() => document.querySelector(".bessai") && document.querySelector(".bessai").textContent.includes("jour 2"));
  assert.equal(await page.locator(".ce-case.revient").count(), 2, `${ou} : le lendemain, les deux étoiles reviennent`);
  await tientEntier(page, `${ou}, le lendemain`);
  await capture(page, taille, "75-mode-essai-lendemain");
  await bouton(page, "Continuer");
  // Les onze repères d'abord (leurs noms et la règle le jour d'après), puis les deux questions de R2.
  assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), "1sur12");
  assert.deepEqual(await stocke(page), JSON.parse(JSON.stringify(P.normaliser(vrai))), `${ou} : le vrai parcours n'est pas touché`);
  assert.equal(await page.evaluate(cle => localStorage.getItem(cle), CLE), rangee, `${ou} : le mode essai n'écrit aucune case`);
  await page.goto(`${base}${PAGE}?essai=1`);
  await page.waitForSelector(".bessai");
  await page.locator(".bessai").getByText("Recommencer").click();
  await page.waitForFunction(() => document.querySelector(".bessai") && document.querySelector(".bessai").textContent.includes("jour 1"));
  assert.equal(await page.locator(".ce-case.gagnee").count(), 0, `${ou} : « Recommencer » efface le parcours d'essai`);
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
}

// Lot « réglage des retours » (06/12/2026, après l'étude sur élèves simulés) :
// quand des étoiles attendent encore après le paquet du jour, « Continuer »
// laisse apprendre UNE étoile neuve, puis ramène aux retours. La carte reste
// libre : toucher une étoile marche toujours.
async function scenarioNeuveParJour(navigateur, base, taille) {
  const hier = P.ajouterJours(JOUR, -1);
  let p = P.creer();
  ["C1", "R2"].forEach(c => { p = P.gagner(p, c, hier, {parTente: true}).parcours; });
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
  const ou = `${taille.nom} une neuve par jour`;
  const petit = async () => (await page.locator(".ce-continuer small").textContent()).replace(/\s/g, " ");
  assert.equal(await petit(), "D'abord : 2 étoiles à revoir", `${ou} : les retours d'abord`);
  // Le paquet du jour est fait, il reste des étoiles à revoir : une étoile neuve.
  await page.evaluate(jour => sessionStorage.setItem("mathsgo-defi-conversions-paquet", jour), JOUR);
  await page.reload();
  await page.waitForSelector("#cadre > *");
  assert.ok((await petit()).startsWith("Ensuite"), `${ou} : le paquet fait, une étoile neuve (${await petit()})`);
  assert.equal(await page.locator(".ce-jour").count(), 1, `${ou} : « Mes conversions du jour » reste proposé`);
  await tientEntier(page, `${ou}, la carte après le paquet`);
  await bouton(page, "Continuer");
  await page.waitForSelector(".bseance");
  assert.equal(await page.locator(".bseance").getByText(/conversions du jour/i).count(), 0, `${ou} : une étoile neuve, pas les retours`);
  // Revenu sur la carte : les retours qui attendent passent de nouveau d'abord.
  await page.reload();
  await page.waitForSelector("#cadre > *");
  assert.equal(await petit(), "D'abord : 2 étoiles à revoir", `${ou} : après une étoile neuve, les retours d'abord`);
  await bouton(page, "Continuer");
  assert.equal(await page.locator(".bseance").getByText(/conversions du jour/i).count(), 1);
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
}

// Une étoile par cœur qui revient (choix de Gwenaël du 06/12/2026) : une
// boîte par fait. Les dix relations des bases reviennent le lendemain, une
// question chacune ; un fait su monte d'une boîte, un fait raté retombe en
// boîte 1 et revient demain ; l'étoile reste.
async function scenarioParCoeur(navigateur, base, taille) {
  let p = P.creer();
  const hier = P.ajouterJours(JOUR, -1);
  p = P.gagner(p, "P1", hier, {parTente: true, faits: G.faitsEtoile("P1"), parJour: 10}).parcours;
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
  const ou = `${taille.nom} par cœur`;
  assert.equal(await page.locator('.ce-case[data-code="P1"].revient').count(), 1, `${ou} : l'étoile qui revient est marquée`);
  await capture(page, taille, "70-carte-ce-qui-revient");
  await bouton(page, "Continuer");
  const faits = new Set();
  let rate = null;
  for (let n = 0; n < 10; n += 1) {
    assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), `${n + 1}sur10`, `${ou} : question ${n + 1}`);
    const q = await ici(page);
    assert.ok(q.fait, `${ou} : la question ${n + 1} est celle d'un fait`);
    faits.add(q.fait);
    await tientEntier(page, `${ou}, question ${n + 1}`);
    if (n === 0) await capture(page, taille, "71-par-coeur-premiere-question");
    if (n === 3) {
      rate = q.fait;
      await repondre(page, false);
      assert.equal(await page.getByText("Tu la reverras demain").count() + await page.getByText("Tu as choisi").count(), 1, `${ou} : le fait raté`);
      await tientEntier(page, `${ou}, le fait raté`);
      await capture(page, taille, "72-par-coeur-fait-rate");
      await bouton(page, "Suivant");
    } else {
      await repondre(page);
      await page.waitForTimeout(750);
    }
  }
  assert.deepEqual([...faits].sort(), G.faitsEtoile("P1").slice().sort(), `${ou} : les dix relations des bases sont passées`);
  const s = await stocke(page);
  Object.keys(s.faits.P1).forEach(f => assert.deepEqual(s.faits.P1[f].slice(0, 2), f === rate ? [1, P.ajouterJours(JOUR, 1)] : [3, P.ajouterJours(JOUR, 3)], `${ou} : ${f}`));
  assert.deepEqual([s.etoiles.P1[E.boite], s.etoiles.P1[E.echeance]], [1, P.ajouterJours(JOUR, 1)], `${ou} : l'étoile reste, elle revient demain pour son fait raté`);
  assert.equal(await page.getByText("9 sur 10, le reste revient demain").count(), 1, `${ou} : la fin le dit`);
  await tientEntier(page, `${ou}, la fin`);
  await capture(page, taille, "73-par-coeur-fin");
  await bouton(page, "La carte");
  await page.locator("#carte-boites").click();
  assert.equal(await page.locator('.bo-rang[data-boite="1"] .bo-etoile').count(), 1, `${ou} : le fait raté en boîte 1`);
  assert.equal(await page.locator('.bo-rang[data-boite="3"]').getByText("9 à savoir").count(), 1, `${ou} : les neuf autres en boîte 3`);
  await tientEntier(page, `${ou}, mes boîtes`);
  await capture(page, taille, "74-par-coeur-mes-boites");
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
}
async function scenarioAideParSorte(navigateur, base, taille) {
  let {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {prof: true});
  const ou = `${taille.nom} aide par sorte`;
  // « Une mesure, plusieurs écritures » : trois types. Chaque type commence
  // par son aide, puis continue sans.
  await toucherEtoile(page, "C5");
  await bouton(page, "J'apprends");
  await passerOnTeMontre(page);
  assert.equal(await page.locator(".type").count(), 4, `${ou} : la leçon et les trois types de l'étoile`);
  await tientEntier(page, `${ou}, la liste des types`);
  await capture(page, taille, "60-liste-des-types");
  for (const n of [1, 2, 3]) {
    await choisirType(page, n);
    const phases = [];
    for (let i = 0; i < 12 && !(await finDuType(page)); i += 1) {
      await passerExemple(page);
      phases.push(await phaseAToi(page));
      await tientEntier(page, `${ou}, type ${n}, question ${i + 1}`);
      if (i === 1 && n === 1) await capture(page, taille, "61-a-toi-sans-aide");
      await repondre(page, true);
    }
    assert.equal(phases[0], "outil", `${ou}, type ${n} : l'aide d'abord (${phases.join(" ")})`);
    assert.ok(phases.length >= 3 && phases.slice(1).every(x => x === "aucun"), `${ou}, type ${n} : puis au moins deux sans aide (${phases.join(" ")})`);
    if (n < 3) assert.equal(await page.locator(".type.ok").count(), n + 1, `${ou} : la leçon et ${n} type(s) réussi(s)`);
  }
  assert.equal(await page.locator(".retenir").count(), 1, `${ou} : tous les types réussis, « À retenir »`);
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
  // Une erreur sans aide : une aide revient, sur le même type.
  ({page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {prof: true}));
  await toucherEtoile(page, "C1");
  await bouton(page, "J'apprends");
  await passerOnTeMontre(page);
  await choisirType(page, 1);
  await passerExemple(page);
  await repondre(page, true);
  await passerExemple(page);
  assert.equal(await phaseAToi(page), "aucun");
  const ratee = await repondre(page, false);
  if (await page.locator(".zone .etiq.pas-encore").count()) await repondre(page, false);
  await bouton(page, "Suivant");
  await passerExemple(page);
  assert.notEqual(await phaseAToi(page), "aucun", `${ou} : après une erreur, une aide revient`);
  assert.equal((await ici(page)).sorte, ratee.sorte, `${ou} : l'aide revient sur la même sorte`);
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
  ({page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {prof: true}));
  // Une étoile coupée : « Masses volumiques, prix, pouces » ne montre plus
  // les vitesses et les débits ; chaque sorte a son exemple déjà fait.
  await toucherEtoile(page, "Q9b");
  await bouton(page, "J'apprends");
  await page.waitForTimeout(100);
  assert.equal(await page.locator(".type").count(), 3, `${ou} : l'étoile coupée ouvre ses trois types`);
  await choisirType(page, 1);
  const premier = await ici(page);
  assert.ok(premier && premier.exemple, `${ou} : la leçon de l'étoile coupée commence par un exemple de l'étoile`);
  assert.equal(await page.locator(".bseance .chip").getByText("1 / 3").count(), 0, `${ou} : plus de « On te montre » de l'autre moitié`);
  await tientEntier(page, `${ou}, l'exemple de l'étoile coupée`);
  await capture(page, taille, "62-etoile-coupee-un-exemple");
  let exemples = 0;
  for (const n of [1, 2, 3]) {
    if (n > 1) await choisirType(page, n);
    for (let i = 0; i < 12 && !(await finDuType(page)); i += 1) { exemples += await passerExemple(page); await repondre(page, true); }
  }
  assert.equal(exemples, 3, `${ou} : un exemple pour chacune des trois sortes`);
  assert.equal(await page.locator(".retenir").getByText("pouce", {exact: false}).count(), 1, `${ou} : « À retenir » parle de l'étoile`);
  await tientEntier(page, `${ou}, à retenir de l'étoile coupée`);
  await capture(page, taille, "63-etoile-coupee-a-retenir");
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
  // Le carnet : « Mes repères » et « Mes conversions ».
  let p = P.creer();
  ["R1", "P1", "D1", "D2", "E1"].forEach(c => { p = P.noterRetour(P.gagner(p, c, P.ajouterJours(JOUR, -2), {parTente: true}).parcours, c, "juste", P.ajouterJours(JOUR, -1)); });
  const eleve = await ouvrir(navigateur, base, taille, {parcours: p});
  await bouton(eleve.page, "Mon carnet");
  assert.equal(await eleve.page.locator(".carnet .carte-rep").count(), 11, `${ou} : le carnet garde ses repères`);
  await eleve.page.locator(".carnet-onglets button").nth(1).click();
  await eleve.page.waitForTimeout(60);
  const lignes = (await eleve.page.locator(".carnet-conv .relations span").allTextContents()).map(t => t.replace(/\s/g, " "));
  assert.equal(lignes.length, 14, `${ou} : 10 relations des bases, 3 durées, la monnaie (${lignes.join(" ; ")})`);
  ["1 m = 100 cm", "1 kg = 1 000 g", "1 h = 60 min", "un quart d'heure = 15 min", "1 € = 100 c"].forEach(t => assert.ok(lignes.includes(t), `${ou} : « ${t} » dans le carnet`));
  await tientEntier(eleve.page, `${ou}, mes conversions`);
  await capture(eleve.page, taille, "64-carnet-mes-conversions");
  await eleve.page.locator(".carnet-onglets button").nth(0).click();
  assert.equal(await eleve.page.locator(".carnet .carte-rep").count(), 11);
  assert.deepEqual(eleve.erreurs, [], `${ou} : aucune erreur de page`);
  await eleve.contexte.close();
}
// Les trois étoiles de 3e (06/12/2026), « Problèmes de brevet » : « Je
// tente » en entier, puis « J'apprends » (un exemple déjà fait par sorte,
// l'outil, « À retenir »), chaque écran tient au téléphone.
async function scenarioBrevet(navigateur, base, taille) {
  for (const [code, mot] of [["Q9c", "km/h"], ["Q9d", "1 000 cm³"], ["Q9e", "100 km"]]) {
    const ou = `${taille.nom} brevet ${code}`;
    let {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {prof: true});
    await toucherEtoile(page, code);
    assert.equal(await page.locator("#voile").getByText("Problèmes de brevet", {exact: false}).count() > 0, true, `${ou} : le nom de l'étoile`);
    await tientEntier(page, `${ou}, le panneau`);
    if (code === "Q9c") await capture(page, taille, "70-brevet-panneau");
    await bouton(page, "Je tente");
    const vus = await jouerTente(page, ou, taille);
    assert.equal(vus.length, CARTE.etoile(code).questions, `${ou} : toutes les questions de « Je tente »`);
    assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
    await contexte.close();
    ({page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {prof: true}));
    await toucherEtoile(page, code);
    await bouton(page, "J'apprends");
    await page.waitForTimeout(100);
    const combien = await page.locator(".type").count();
    assert.ok(combien >= 3, `${ou} : la liste des types`);
    await tientEntier(page, `${ou}, la liste des types`);
    await choisirType(page, 1);
    const premier = await ici(page);
    assert.ok(premier && premier.exemple, `${ou} : la leçon commence par un exemple déjà fait`);
    await tientEntier(page, `${ou}, l'exemple`);
    await capture(page, taille, `71-brevet-${code}-exemple`);
    let exemples = 0;
    for (let n = 1; n <= combien; n += 1) {
      if (n > 1) await choisirType(page, n);
      for (let i = 0; i < 12 && !(await finDuType(page)); i += 1) {
        exemples += await passerExemple(page);
        await tientEntier(page, `${ou}, type ${n}, à toi ${i + 1}`);
        if (n === 1 && i === 0) await capture(page, taille, `72-brevet-${code}-a-toi`);
        await repondre(page, true);
      }
    }
    assert.equal(exemples, 4, `${ou} : un exemple pour chacune des quatre sortes`);
    assert.equal(await page.locator(".retenir").getByText(mot, {exact: false}).count() > 0, true, `${ou} : « À retenir » parle de l'étoile`);
    await tientEntier(page, `${ou}, à retenir`);
    await capture(page, taille, `73-brevet-${code}-a-retenir`);
    assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
    await contexte.close();
  }
}
async function scenarioProf(navigateur, base, taille) {
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {prof: true});
  const ou = `${taille.nom} prof`;
  assert.equal(await page.getByText("Mode professeur").count(), 1);
  assert.equal(await page.locator(".ce-case.fermee").count(), 0, "toutes les étoiles sont ouvertes");
  await tientEntier(page, `${ou}, la carte`);
  await capture(page, taille, "40-prof-carte");
  for (let n = 0; n < 6; n += 1) {
    await page.locator(".ce-onglet").nth(n).click();
    assert.equal(await page.locator(".ce-case").count(), CARTE.etoilesDuPalier(n + 1).length, `ceinture ${n + 1}`);
    await tientEntier(page, `${ou}, ceinture ${n + 1}`);
    if (n === 1) await capture(page, taille, "41-prof-carte-orange");
  }
  await toucherEtoile(page, "C9b");
  assert.equal(await page.locator("#voile").getByText("Voir une série et ses réponses").count(), 1);
  await capture(page, taille, "42-prof-panneau");
  await page.locator("#voile").getByText("Voir une série et ses réponses").click();
  assert.equal(await page.locator("table.serie tr").count(), CARTE.etoile("C9b").questions);
  await tientEntier(page, `${ou}, voir une série`);
  await capture(page, taille, "43-voir-une-serie");
  await page.locator(".onglets button").nth(1).click();
  assert.ok(await page.locator("table.serie tr").count() >= 10, "la série d'« À toi »");
  await page.locator(".onglets button").nth(2).click();
  assert.ok(await page.locator("table.serie tr").count() >= 4, "les retours");
  await page.locator(".tete-ecran .rond").click();
  // Une étoile gagnée devant la classe : rien n'est enregistré.
  await toucherEtoile(page, "R2");
  await page.locator("#voile").getByText("Je tente").click();
  await jouerTente(page, ou, taille);
  assert.equal(await page.getByText("Étoile gagnée").count(), 1);
  assert.equal(await page.getByText("rien n'est enregistré").count(), 1);
  await bouton(page, "La carte");
  assert.equal(await page.locator(".ce-case.gagnee").count(), 0);
  assert.equal(await page.evaluate(cle => localStorage.getItem(cle), CLE), null, "rien n'est enregistré");
  assert.deepEqual(erreurs, []);
  await contexte.close();
}

async function scenarioConcret(navigateur, base, taille) {
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {prof: true});
  const ou = `${taille.nom} concret`;
  // (Lot 3 de la reprise : l'étoile sur la carte, puis son panneau.)
  const choisir = async code => { await toucherEtoile(page, code); };
  const caseRemplie = async attendu => {
    const t = await page.locator(".q .case").first().textContent();
    assert.equal(t.replace(/\s/g, ""), attendu, `${ou} : la case de On te montre`);
  };
  // Les relations des bases : la règle, le verre doseur, la balance.
  await choisir("P1");
  await page.locator("#voile").getByText("J'apprends").click();
  await choisirType(page, "lecon");
  // Lot A2 ter : « Suivant » sans avoir touché le mètre joue le geste (le
  // mètre s'ouvre tout seul, la case se remplit) ; le second appui passe au
  // temps suivant.
  await page.getByText("Suivant").click();
  await page.waitForTimeout(1200);
  await caseRemplie("100");
  assert.equal(await page.locator(".dessin.verre").count(), 0, "on reste sur le mètre");
  // Lot « cohérence » (25/11) : un temps par relation (11 temps). Les
  // longueurs (temps 1 à 6 : le mètre, le décimètre… s'ouvrent), la balance
  // (temps 7), la tonne (8), le verre doseur (9 et 10), l'autre sens (11).
  const tempsSuivant = async () => { await page.getByText("Suivant").click(); await page.waitForTimeout(150); };
  const chip = async () => (await page.locator(".chip").textContent()).replace(/\s/g, "");
  await tempsSuivant();
  for (const [n, attendu] of [[2, "10"], [3, "10"], [4, "10"], [5, "1000"], [6, "1000"]]) {
    assert.equal(await chip(), `${n}/11`, `${ou} : le temps ${n}`);
    await page.locator(".zone .metre").click();
    await page.waitForTimeout(900);
    await caseRemplie(attendu);
    await tientEntier(page, `${ou}, relation ${n}`);
    await tempsSuivant();
  }
  assert.equal(await chip(), "7/11");
  for (let k = 0; k < 9; k += 1) await page.locator(".dessin.balance").click();
  assert.equal((await page.locator(".q .case").first().textContent()).trim(), "", `${ou} : 9 tablettes, pas encore`);
  await page.locator(".dessin.balance").click();
  await caseRemplie("1000");
  await dessinEntier(page, `${ou}, balance`);
  await tientEntier(page, `${ou}, balance`);
  await capture(page, taille, "51-balance");
  await tempsSuivant();
  assert.equal(await chip(), "8/11");
  await page.locator(".zone .metre").click();
  await page.waitForTimeout(900);
  await caseRemplie("1000");
  await tempsSuivant();
  assert.equal(await page.locator(".dessin.verre").count(), 1, "le verre doseur");
  await tientEntier(page, `${ou}, verre doseur`);
  await page.locator(".dessin.verre").click();
  await caseRemplie("100");
  await dessinEntier(page, `${ou}, verre doseur`);
  await tientEntier(page, `${ou}, verre doseur gradué`);
  await capture(page, taille, "50-verre-doseur");
  await tempsSuivant();
  // (Repères et relations, 07/12/2026 : 1 L = 10 dL, la brique et ses 10
  // petits gobelets, à la place du verre doseur en décilitres.)
  await page.locator(".zone .metre").click();
  await page.waitForTimeout(900);
  await caseRemplie("10");
  await tientEntier(page, `${ou}, la brique et les gobelets`);
  await tempsSuivant();
  assert.equal(await chip(), "11/11");
  await page.locator(".zone .metre").click();
  await page.waitForTimeout(900);
  await caseRemplie("1");
  await tientEntier(page, `${ou}, l'autre sens`);
  await capture(page, taille, "52-autre-sens");
  for (let k = 0; k < 2; k += 1) await page.locator(".bseance .rond").click();
  // Heures et minutes : l'horloge, 4 quarts d'heure.
  await choisir("D1");
  await page.locator("#voile").getByText("J'apprends").click();
  await choisirType(page, "lecon");
  for (let k = 0; k < 3; k += 1) await page.locator(".dessin.horloge").click();
  assert.equal((await page.locator(".q .case").first().textContent()).trim(), "", `${ou} : 3 quarts d'heure, pas encore`);
  await page.locator(".dessin.horloge").click();
  await caseRemplie("60");
  await dessinEntier(page, `${ou}, horloge`);
  await tientEntier(page, `${ou}, horloge`);
  await capture(page, taille, "53-horloge");
  await page.getByText("Suivant").click();
  await page.getByText("Suivant").click();
  await questionEntiere(page, `${ou}, 1 h 10 min`);
  // À toi des durées : chaque question tient dans sa largeur, rien ne bouge.
  for (const [nom, code] of [["Heures et minutes", "D1"], ["La demi-heure, le quart d'heure", "D2"]]) {
    // (Depuis un type, la flèche ramène à la liste, puis à la carte.)
    for (let k = 0; k < 2 && await page.locator(".bseance .rond").count(); k += 1) await page.locator(".bseance .rond").click();
    await choisir(code);
    await page.locator("#voile").getByText("Aller à").click();
    let type = 1;
    await choisirType(page, type);
    let avant = await places(page);
    for (let i = 0; i < 6; i += 1) {
      if (await page.locator(".types").count()) {
        type += 1;
        await choisirType(page, type);
        avant = await places(page);
      }
      // (Lot « cohérence » : l'exemple tient entier, rien ne bouge autour.)
      if ((await ici(page)).exemple) {
        await page.waitForTimeout(600);
        await tientEntier(page, `${ou}, ${code} un exemple`);
        memesPlaces({q: avant.q, zone: avant.zone}, (({q, zone}) => ({q, zone}))(await places(page)), `${ou}, ${code} un exemple`);
        await capture(page, taille, `54-${code}-un-exemple`);
        await passerExemple(page);
      }
      await questionEntiere(page, `${ou}, ${code} question ${i + 1}`);
      memesPlaces(avant, await places(page), `${ou}, ${code} question ${i + 1}`);
      await tientEntier(page, `${ou}, ${code} question ${i + 1}`);
      if (i === 0) await capture(page, taille, `54-${code}-a-toi`);
      await repondre(page);
    }
  }
  assert.deepEqual(erreurs, []);
  await contexte.close();
}

// Lot 3b-3 bis (rapport de Codex, F01) : la correction anime le glisse-unité
// de colonne en colonne jusqu'à l'unité de la réponse ; entre t et kg, deux
// colonnes sans nom. Avant, l'animation s'y arrêtait : le glisse-unité restait
// sur t et la ligne de réponse cachée (13 façons de demander, P1, C1, C2).
async function scenarioTonnes(navigateur, base, taille) {
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille);
  for (const [valeur, de, vers] of [["1", "t", "kg"], ["3", "t", "kg"], ["1000", "kg", "t"], ["3740", "kg", "t"], ["1", "kg", "g"]]) {
    const arrive = await page.evaluate(([v, d, a]) => new Promise(fin => {
      const zone = document.createElement("div");
      document.getElementById("cadre").appendChild(zone);
      const ok = window.MATHSGO_DEFI_CONVERSIONS_AIDES.correctionGlisse(zone, {glisse: {valeur: v, de: d, vers: a, grandeur: "masse"}}, {ensuite: () => { zone.remove(); fin(true); }});
      if (!ok) fin(false);
      setTimeout(() => fin(false), 4000);
    }), [valeur, de, vers]);
    assert.equal(arrive, true, `${taille.nom}, le glisse-unité de ${valeur} ${de} n'arrive pas à ${vers}`);
  }
  assert.deepEqual(erreurs, []);
  await contexte.close();
}
// « Je m'entraîne » sur une étoile gagnée (07/12/2026, comme Défi calcul) :
// le panneau propose « Je m'entraîne » et « J'apprends » ; une série
// au hasard, sans aide ; après une erreur, la correction puis une pareille ;
// à la fin « Ton étoile ne change pas », et rien n'a bougé dans le parcours.
async function scenarioEntraine(navigateur, base, taille) {
  const vrai = P.gagner(P.creer(), "R1", P.ajouterJours(JOUR, -1), {parTente: true, faits: G.faitsEtoile("R1"), parJour: CARTE.etoile("R1").parCoeur}).parcours;
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: vrai});
  const ou = `${taille.nom} je m'entraîne`;
  await toucherEtoile(page, "R1");
  const boutons = (await page.locator("#voile .btn").allTextContents()).map(t => t.trim());
  assert.deepEqual(boutons, ["Je m'entraîne", "J'apprends"], `${ou} : les deux choix d'une étoile gagnée`);
  await tientEntier(page, `${ou}, le panneau`);
  await capture(page, taille, "80-etoile-gagnee-panneau");
  const avant = JSON.stringify(await stocke(page));
  await bouton(page, "Je m'entraîne");
  const total = Number((await page.locator(".bseance .chip").textContent()).split("sur")[1]);
  assert.equal(total, CARTE.etoile("R1").questions, `${ou} : les questions d'un « Je tente »`);
  // La première fausse : la correction tout de suite, puis une pareille.
  const q1 = await repondre(page, false);
  assert.equal(await page.locator(".zone .etiq").getByText("La bonne réponse").count() > 0 || await page.locator("#cadre .verd.ko").count() > 0, true, `${ou} : la correction après l'erreur`);
  await tientEntier(page, `${ou}, la correction`);
  await capture(page, taille, "81-je-m-entraine-correction");
  await page.locator("#cadre .action").click();
  await page.waitForTimeout(80);
  assert.equal((await page.locator(".bseance .chip").textContent()).trim(), "Une pareille", `${ou} : une pareille après l'erreur`);
  const q2 = await ici(page);
  assert.equal(q2.sorteEtoile, q1.sorteEtoile, `${ou} : la pareille est de la même sorte`);
  assert.notEqual(q2.cle, q1.cle, `${ou} : la pareille est une autre question`);
  await tientEntier(page, `${ou}, la pareille`);
  await capture(page, taille, "82-je-m-entraine-pareille");
  await repondre(page);
  for (let k = 1; k < total; k += 1) {
    assert.equal((await page.locator(".bseance .chip").textContent()).replace(/\s/g, ""), `${k + 1}sur${total}`, `${ou} : question ${k + 1}`);
    await tientEntier(page, `${ou}, question ${k + 1}`);
    await repondre(page);
  }
  await page.waitForSelector("#cadre .titre-fin");
  assert.equal((await page.locator("#cadre .titre-fin").textContent()).startsWith("Entraînement fini."), true);
  assert.equal(await page.locator("#cadre .verd.neutre").getByText("Ton étoile ne change pas.").count(), 1);
  await tientEntier(page, `${ou}, la fin`);
  await capture(page, taille, "83-je-m-entraine-fin");
  const apres = await stocke(page);
  const sansTemps = x => { const c = JSON.parse(typeof x === "string" ? x : JSON.stringify(x)); delete c.seances; delete c.temps; return JSON.stringify([c.etoiles, c.faits, c.ceintures, c.gestes]); };
  assert.equal(sansTemps(apres), sansTemps(avant), `${ou} : rien ne bouge dans les étoiles`);
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
}

// Le contour de l'étoile choisie se voit en entier, sur chaque étoile des six
// ceintures : .ce-lignes rogne ce qui dépasse d'elle (25/12/2026).
async function scenarioContour(navigateur, base, taille) {
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille);
  await page.waitForSelector(".ce-case");
  for (let ceinture = 0; ceinture < 6; ceinture += 1) {
    await page.locator(".ce-onglet").nth(ceinture).click();
    await page.waitForTimeout(300);
    const defauts = await page.evaluate(() => {
      const lignes = document.querySelector(".ce-lignes"), cases = [...lignes.querySelectorAll(".ce-case")], r = [];
      const avant = cases.filter(c => c.classList.contains("suivante"));
      for (const c of cases) {
        c.classList.add("suivante");
        const contour = Math.max(...[...getComputedStyle(c).boxShadow.matchAll(/0px 0px 0px ([\d.]+)px/g)].map(m => Number(m[1])));
        if (!avant.includes(c)) c.classList.remove("suivante");
        lignes.scrollTop = c === cases[cases.length - 1] ? lignes.scrollHeight : 0;
        const b = c.getBoundingClientRect(), l = lignes.getBoundingClientRect();
        if (!(contour > 0)) r.push("pas de contour");
        if (b.left - contour < l.left || b.right + contour > l.left + lignes.clientWidth) r.push(`${c.getAttribute("aria-label")} : coupé sur le côté`);
        if (c === cases[0] && b.top - contour < l.top) r.push("première ligne coupée");
        if (c === cases[cases.length - 1] && b.bottom + contour > l.bottom) r.push("dernière ligne coupée");
        for (const v of cases) {
          const z = v.getBoundingClientRect();
          if (v !== c && Math.max(z.left - b.right, b.left - z.right, z.top - b.bottom, b.top - z.bottom) < contour + 1) r.push(`${c.getAttribute("aria-label")} : touche sa voisine`);
        }
      }
      lignes.scrollTop = 0;
      return r;
    });
    assert.deepEqual(defauts, [], `${taille.nom} contour de l'étoile choisie, ceinture ${ceinture + 1}`);
  }
  assert.deepEqual(erreurs, [], `${taille.nom} contour : erreurs de la page`);
  await contexte.close();
}

// Le haut et la carte (24/12/2026, comme Défi calcul) : la même case pour
// toute étoile gagnée (27/12/2026), « Ton étoile tient ! » au panneau, la classe sous les ceintures, plus de
// compte par ligne ; balayer d'une ceinture à l'autre ; le voile sur tout.
async function scenarioCarteBalayee(navigateur, base, taille) {
  const ou = `${taille.nom} la carte`;
  const auj = P.jourLocal();
  // Une étoile montée jusqu'à la boîte `but`, par de vrais retours justes.
  const monter = (p, code, but) => {
    let j = P.ajouterJours(auj, -200);
    let q = P.gagner(p, code, j, {parTente: true}).parcours;
    while (P.etoileDe(q, code)[P.E.boite] < but) { j = P.etoileDe(q, code)[P.E.echeance]; q = P.noterRetour(q, code, "juste", j); }
    return q;
  };
  const jaunes = CARTE.etoilesDuPalier(1).filter(e => !e.parCoeur).map(e => e.code).slice(0, 4);
  const p = jaunes.reduce((q, code, i) => monter(q, code, 4 + i), P.creer());
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p, mouvement: true});
  await page.waitForTimeout(100);
  await page.locator(".ce-onglet").first().click();
  await page.waitForTimeout(450);
  const fond = code => page.locator(`.ce-case[data-code="${code}"]`).evaluate(e => getComputedStyle(e).backgroundColor);
  assert.deepEqual([await fond(jaunes[0]), await fond(jaunes[1]), await fond(jaunes[2]), await fond(jaunes[3])],
    Array(4).fill("rgb(255, 223, 133)"), `${ou} : la même case pour toute étoile gagnée`);
  assert.deepEqual(await page.locator(".ce-onglet .classe").allTextContents(), ["CE1-2", "CM1", "CM2", "6e", "5e", "4e-3e"], `${ou} : la classe sous chaque ceinture`);
  assert.equal(await page.locator(".ce-ligne small").count(), 0, `${ou} : plus de compte par ligne`);
  await tientEntier(page, ou);
  for (const [i, tient] of [[0, false], [1, true], [2, true], [3, true]]) {
    await page.locator(`.ce-case[data-code="${jaunes[i]}"]`).click();
    const tenu = await page.locator("#voile .tenu").allTextContents();
    assert.deepEqual(tenu, tient ? ["Ton étoile tient\u00a0!"] : [], `${ou} : « Ton étoile tient ! » en boîte ${4 + i}`);
    const v = await page.locator("#voile").boundingBox();
    assert.deepEqual([v.x, v.y, v.width, v.height], [0, 0, taille.largeur, taille.hauteur], `${ou} : le voile couvre toute la page`);
    if (i === 3) await capture(page, taille, "90-etoile-tenue");
    await page.locator(".ce-fermer").click();
  }
  const ceinture = async () => (await page.locator(".ce-onglet.ici .classe").textContent());
  const z = await page.locator(".ce-lignes").boundingBox();
  const pousser = async (de, a) => {
    await page.mouse.move(z.x + z.width * de, z.y + 24);
    await page.mouse.down();
    await page.mouse.move(z.x + z.width * a, z.y + 26, {steps: 8});
    await page.mouse.up();
    await page.waitForTimeout(450);
    assert.equal(await page.locator(".ce-acote").count(), 0, `${ou} : la glissade est finie`);
    await tientEntier(page, `${ou}, balayée`);
  };
  await pousser(.8, .2);
  assert.equal(await ceinture(), "CM1", `${ou} : poussée à gauche, la ceinture suivante`);
  await pousser(.2, .8);
  assert.equal(await ceinture(), "CE1-2", `${ou} : poussée à droite, celle d'avant`);
  await pousser(.02, .8);
  assert.equal(await ceinture(), "CE1-2", `${ou} : la première résiste`);
  assert.equal(await page.locator("#voile").isVisible(), false, `${ou} : balayer n'ouvre pas l'étoile`);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(450);
  assert.equal(await ceinture(), "CM1", `${ou} : la flèche du clavier`);
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
}

// « J'arrête » pendant « Je tente » (24/12/2026, comme Défi calcul).
async function scenarioJArrete(navigateur, base, taille) {
  const ou = `${taille.nom} j'arrête`;
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille);
  const code = CARTE.ETOILES.find(e => e.palier === 1 && e.fauxPermis === 1 && !e.parCoeur).code;
  const premiere = await page.locator(".ce-case.aGagner").evaluateAll(l => l.map(e => e.dataset.code));
  assert.ok(premiere.includes(code), `${ou} : ${code} est à gagner`);
  const tenter = async () => { await toucherEtoile(page, code); await bouton(page, "Je tente"); };
  const rates = async () => { const p = await stocke(page); return P.etoileDe(P.normaliser(typeof p === "string" ? JSON.parse(p) : p), code)[P.E.tentes]; };
  const arreter = () => page.locator(".bseance .jarrete").click();
  const {questions: total, fauxPermis} = CARTE.etoile(code);
  // Aucune réponse : la carte.
  await tenter();
  assert.equal(await page.locator(".bseance .rond").count(), 0, `${ou} : plus de flèche`);
  await capture(page, taille, "91-je-tente");
  await arreter();
  assert.equal(await page.locator(".ce-lignes").count(), 1, `${ou} : sans réponse, la carte`);
  // Une juste, une fausse : la correction, rien n'est compté.
  await tenter();
  await repondre(page);
  await repondre(page, false);
  await arreter();
  await page.waitForTimeout(900);
  assert.match(await page.locator(".titre-fin").innerText(), new RegExp(`Tu t'arrêtes là\\.\\s+1\\sjuste sur\\s2 · ${total - 2}\\squestions pas faites`), `${ou} : ce qu'il a fait`);
  assert.equal(await page.locator(".corr.erreurs > *").count(), 1, `${ou} : son erreur corrigée`);
  assert.ok(!(await rates()), `${ou} : pas compté comme raté`);
  await tientEntier(page, ou);
  await capture(page, taille, "92-j-arrete");
  // Trop d'erreurs pour gagner : un « Je tente » raté.
  await bouton(page, "Je retente");
  for (let k = 0; k <= fauxPermis; k += 1) { await repondre(page, false); await page.waitForTimeout(900); }
  await arreter();
  assert.equal(await rates(), 1, `${ou} : trop d'erreurs, compté comme raté`);
  // Assez de justes : l'étoile est à lui.
  await bouton(page, "Je retente");
  for (let k = 0; k < total - fauxPermis; k += 1) await repondre(page);
  await arreter();
  assert.equal(await page.locator(".titre-fin").getByText("Étoile gagnée").count(), 1, `${ou} : assez de justes, l'étoile gagnée`);
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
}

// Le même bouton pendant les conversions du jour et « Je m'entraîne » : le
// bilan de ce qui est fait ; les conversions du jour reprennent où elles
// en étaient (« 2 sur 3 » après « 1 sur 3 »).
async function scenarioJArreteAilleurs(navigateur, base, taille) {
  const ou = `${taille.nom} j'arrête, le jour`;
  const codes = CARTE.etoilesDuPalier(1).filter(e => !e.parCoeur).map(e => e.code).slice(0, 3);
  const p = codes.reduce((q, c) => P.gagner(q, c, P.ajouterJours(JOUR, -1), {parTente: true}).parcours, P.creer());
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
  const chip = async () => (await page.locator(".bseance .chip").textContent()).replace(/\s/g, "");
  const arreter = () => page.locator(".bseance .jarrete").click();
  await page.locator("#carte-continuer").click();
  await page.waitForTimeout(60);
  const total = Number((await chip()).split("sur")[1]);
  assert.equal(total, 3, `${ou} : trois étoiles reviennent`);
  await arreter();
  assert.equal(await page.locator(".ce-lignes").count(), 1, `${ou} : sans réponse, la carte`);
  await page.locator("#carte-continuer").click();
  await page.waitForTimeout(60);
  for (let k = 0; k < 6 && (await chip()) === "1sur3"; k += 1) await repondre(page);
  assert.equal(await chip(), "2sur3", ou);
  await arreter();
  assert.match(await page.locator(".titre-fin").innerText(), /Tu t'arrêtes là\.\s+1\sétoile gardée sur\s1 · 2\squestions pas faites/, `${ou} : le bilan`);
  await tientEntier(page, ou);
  await capture(page, taille, "93-j-arrete-le-jour");
  await bouton(page, "Je reprends");
  assert.equal(await chip(), "2sur3", `${ou} : reprend où il en était`);
  // L'appli fermée au milieu, rouverte le même jour (un nouvel onglet) : le
  // compteur continue aussi. Un autre parcours sur l'appareil : non.
  const rouvrir = async parcoursDUnAutre => {
    const p2 = await contexte.newPage();
    p2.on("pageerror", e => erreurs.push(String(e)));
    await p2.clock.setFixedTime(new Date(`${JOUR}T11:00:00`));
    if (parcoursDUnAutre) await p2.addInitScript(([cle, v]) => localStorage.setItem(cle, v), [CLE, JSON.stringify(parcoursDUnAutre)]);
    await p2.goto(`${base}${PAGE}`);
    await p2.locator("#carte-continuer").click();
    await p2.waitForTimeout(60);
    const texte = (await p2.locator(".bseance .chip").textContent()).replace(/\s/g, "");
    await p2.close();
    return texte;
  };
  const sien = await stocke(page);
  assert.equal(await rouvrir(null), "2sur3", `${ou} : l'appli rouverte, le compteur continue`);
  assert.equal(await rouvrir(p), "1sur3", `${ou} : un autre élève sur l'appareil commence à 1`);
  await page.evaluate(([cle, v]) => localStorage.setItem(cle, JSON.stringify(v)), [CLE, sien]);
  for (let k = 0; k < 12 && !(await page.locator(".titre-fin").count()); k += 1) await repondre(page);
  assert.equal(await page.getByText("3 étoiles gardées sur 3").count(), 1, `${ou} : le bilan de tout le paquet`);
  await bouton(page, "La carte");
  const parti = await page.getByText("Séance terminée").count();
  assert.equal(parti, 0);
  await toucherEtoile(page, codes[0]);
  await bouton(page, "Je m'entraîne");
  await repondre(page);
  await arreter();
  assert.match(await page.locator(".titre-fin").innerText(), /Tu t'arrêtes là\.\s+1\sjuste du premier coup sur\s1 · \d+\squestions pas faites/, `${ou} : l'entraînement arrêté`);
  assert.equal(await page.getByText("Ton étoile ne change pas.").count(), 1);
  await bouton(page, "Je reprends");
  assert.match(await chip(), /^2sur/, `${ou} : l'entraînement reprend à la question 2`);
  await page.reload();
  await page.waitForSelector(".ce-case");
  await toucherEtoile(page, codes[0]);
  await bouton(page, "Je m'entraîne");
  assert.match(await chip(), /^2sur/, `${ou} : l'entraînement reprend aussi la page rechargée`);
  await repondre(page, false);
  await arreter();
  assert.equal(await page.locator(".corr.erreurs > *").count(), 1, `${ou} : l'erreur est là`);
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
}

// La reprise, deux défauts relus par Codex (24/12/2026) : une étoile à
// plusieurs questions (C2) reprend à la question où il en était, deuxième
// chance comprise ; deux élèves sur la même tablette gardent chacun la leur.
async function scenarioRepriseATablette(navigateur, base, taille) {
  const ou = `${taille.nom} reprise`;
  const gagnees = codes => codes.reduce((q, c, i) => P.gagner(q, c, P.ajouterJours(JOUR, i ? -1 : -2), {parTente: true}).parcours, P.creer());
  const contexte = await navigateur.newContext({viewport: {width: taille.largeur, height: taille.hauteur}, reducedMotion: "reduce"});
  const erreurs = [];
  // L'appli fermée puis rouverte : un nouvel onglet, le parcours de l'élève.
  const rouvrir = async (parcours, hasard) => {
    const page = await contexte.newPage();
    page.on("pageerror", e => erreurs.push(String(e)));
    await page.clock.setFixedTime(new Date(`${JOUR}T10:00:00`));
    await page.addInitScript(([cle, v, h]) => { Math.random = () => h; if (v) localStorage.setItem(cle, v); }, [CLE, JSON.stringify(parcours), hasard]);
    await page.goto(`${base}${PAGE}`);
    await page.locator("#carte-continuer").click();
    await page.waitForTimeout(60);
    return page;
  };
  const chip = async page => (await page.locator(".bseance .chip").textContent()).replace(/\s/g, "");
  const texte = async page => JSON.stringify(await ici(page));
  const fermer = async page => { const p = await stocke(page); await page.close(); return p; };
  let page = await rouvrir(gagnees(["C2", "C1", "E1"]), 0.5);
  assert.equal((await ici(page)).code, CARTE.etoile("C2").etape, ou);
  const premiere = await texte(page);
  await repondre(page);
  const deuxieme = await texte(page);
  assert.notEqual(deuxieme, premiere, `${ou} : C2 a plusieurs questions`);
  let lea = await fermer(page);
  page = await rouvrir(lea, 0.6);
  assert.equal(await texte(page), deuxieme, `${ou} : C2 reprend à sa deuxième question`);
  // Une erreur : la deuxième chance attend, l'appli fermée aussi.
  await repondre(page, false);
  lea = await fermer(page);
  page = await rouvrir(lea, 0.7);
  assert.equal(await page.getByText("Deuxième chance").count(), 1, `${ou} : la deuxième chance attend`);
  assert.notEqual(await texte(page), premiere, `${ou} : pas la première question`);
  for (let k = 0; k < 6 && (await chip(page)) === "1sur3"; k += 1) { await repondre(page); await page.waitForTimeout(60); }
  assert.equal(await chip(page), "2sur3", ou);
  lea = await fermer(page);
  // Tom, sur la même tablette : il commence à 1, avance, et n'efface rien.
  page = await rouvrir(gagnees(["C1", "E1", "D1"]), 0.2);
  assert.equal(await chip(page), "1sur3", `${ou} : Tom ne reprend pas la séance de Léa`);
  for (let k = 0; k < 9 && (await chip(page)) !== "3sur3"; k += 1) { await repondre(page); await page.waitForTimeout(60); }
  const tom = await fermer(page);
  page = await rouvrir(lea, 0.8);
  assert.equal(await chip(page), "2sur3", `${ou} : Léa retrouve la sienne`);
  await fermer(page);
  page = await rouvrir(tom, 0.9);
  assert.equal(await chip(page), "3sur3", `${ou} : et Tom la sienne`);
  for (let k = 0; k < 6 && !(await page.locator(".titre-fin").count()); k += 1) { await repondre(page); await page.waitForTimeout(60); }
  // (Tom a fini : la sienne s'en va, celle de Léa reste.)
  const restent = await page.evaluate(() => JSON.parse(localStorage.getItem("mathsgo-defi-conversions-reprise-jour")).liste.length);
  assert.equal(restent, 1, `${ou} : il reste celle de Léa`);
  assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
  await contexte.close();
}

// Le bilan des conversions du jour parle comme Défi calcul (27/12/2026) :
// « N étoiles tiennent ! », les justes du premier coup ; une étoile juste à
// la deuxième chance est gardée sans « tenir » ; aucune : le titre d'avant.
async function scenarioBilan(navigateur, base, taille) {
  for (const [nom, codes, rates, titre, compte] of [
    ["trois", ["C1", "E1", "D1"], [], "3 étoiles tiennent !", "3 étoiles gardées sur 3"],
    ["une", ["C1"], [], "Ton étoile tient !", "1 étoile gardée sur 1"],
    ["une-perdue", ["C1", "E1", "D1"], ["perdue"], "2 étoiles tiennent !", "2 étoiles gardées sur 3"],
    ["deuxieme-chance", ["C1", "E1", "D1"], ["chance"], "2 étoiles tiennent !", "3 étoiles gardées sur 3"],
    ["aucune", ["C1"], ["perdue"], "Mes conversions du jour", "0 étoile gardée sur 1"]
  ]) {
    const ou = `${taille.nom} bilan, ${nom}`;
    const p = codes.reduce((q, c, i) => P.gagner(q, c, P.ajouterJours(JOUR, i ? -1 : -2), {parTente: true}).parcours, P.creer());
    const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
    await page.locator("#carte-continuer").click();
    await page.waitForTimeout(60);
    for (const sorte of rates) {
      await repondre(page, false);
      await bouton(page, "Réessayer");
      if (sorte === "perdue") { await jeNeSaisPas(page); await bouton(page, "Suivant"); } else await repondre(page);
      await page.waitForTimeout(1100);
    }
    for (let k = 0; k < 15 && !(await page.locator(".titre-fin").count()); k += 1) { await repondre(page); await page.waitForTimeout(100); }
    await capture(page, taille, `95-bilan-${nom}`);
    const lu = (await page.locator(".titre-fin").innerText()).replace(/[\u00a0\u202f]/g, " ").split(/\n+/);
    assert.deepEqual(lu, [titre, compte], ou);
    await tientEntier(page, ou);
    assert.deepEqual(erreurs, [], `${ou} : aucune erreur de page`);
    await contexte.close();
  }
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const navigateur = await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  let echec = null;
  try {
    for (const taille of TAILLES) {
      await scenarioPremierJour(navigateur, base, taille);
      await scenarioLendemain(navigateur, base, taille);
      await scenarioCeinture(navigateur, base, taille);
      await scenarioProf(navigateur, base, taille);
      await scenarioConcret(navigateur, base, taille);
      await scenarioTonnes(navigateur, base, taille);
      await scenarioAideParSorte(navigateur, base, taille);
      await scenarioRetourComplet(navigateur, base, taille);
      await scenarioParCoeur(navigateur, base, taille);
      await scenarioEssai(navigateur, base, taille);
      await scenarioEntraine(navigateur, base, taille);
      await scenarioNeuveParJour(navigateur, base, taille);
      await scenarioBrevet(navigateur, base, taille);
      await scenarioContour(navigateur, base, taille);
      await scenarioCarteBalayee(navigateur, base, taille);
      await scenarioJArrete(navigateur, base, taille);
      await scenarioJArreteAilleurs(navigateur, base, taille);
      await scenarioRepriseATablette(navigateur, base, taille);
      await scenarioBilan(navigateur, base, taille);
      console.log(`✓ ${taille.nom}`);
    }
  } catch (e) {
    echec = e;
  } finally {
    await navigateur.close();
    serveur.close();
  }
  if (echec) { console.error(echec); process.exitCode = 1; } else console.log("Défi conversions : écrans verts.");
})();
