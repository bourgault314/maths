/* Petit SPLAT! cycle 2 (11/12/2026) — fiches « case par case » (?planche=…), au navigateur :
     node scripts/serve-static.mjs --port 4173 &
     MATHSGO_URL=http://127.0.0.1:4173 node tests/petit-splat-planche-regression.cjs
   (ou : node scripts/verifier-navigateur.mjs --appli petit-splat)
   1. un code donne TOUJOURS la même carte (codes de référence épinglés : nombres, taches, marques) ;
   2. une carte = son code : la même à une autre place, dans une autre planche ; changer une carte
      ne change pas ses voisines ;
   3. la fiche imprimée, son corrigé, le jeu de l'élève, la projection, l'interactif : les cartes de
      la planche dans l'ordre, la consigne, le QR court, la ligne de la zone « Graine » ;
   4. une carte ratée revient en jumelle avec SES réglages ;
   5. changer un réglage, « Générer », le dé : retour à une fiche ordinaire ;
   6. une planche refusée (liste fermée) : la page se lit comme si « planche » n'était pas là ;
   7. une adresse sans planche : rien de la planche ne s'allume (le test d'identité prouve les cartes). */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const BASE = (process.env.MATHSGO_URL ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const PAGE = `${BASE}/outils/splat_tache_barre.html`;
const FICHE = "10ct-3a.10cp-e.10cp-1x.10ct-0.20ct-bt.20cp-4z.20cp-3l.20ct-1c";
/* code → cible / total = visibles + cachés / on cherche / exercice / taches / groupés */
const REFERENCE = {
  "10ct-3a": "10/6=4+2/tout/find_hidden/1/vrac", "10cp-e": "10/8=5+3/partie/find_hidden/1/vrac",
  "10cp-1x": "10/9=4+5/partie/find_hidden/1/vrac", "10ct-0": "10/10=2+8/tout/find_hidden/1/vrac",
  "20ct-bt": "20/13=7+6/tout/find_hidden/1/vrac", "20cp-4z": "20/16=9+7/partie/find_hidden/1/vrac",
  "20cp-3l": "20/20=8+12/partie/find_hidden/1/vrac", "20ct-1c": "20/17=6+11/tout/find_hidden/1/vrac",
  "20cp2n-3": "20/18=0+18/partie/find_hidden/2/vrac",      /* la « moitié pure » 18 = ? + ? du livret 2 */
  "20ct2g-o": "20/19=7+12/tout/find_hidden/2/groupes",     /* deux taches, jetons groupés par 5 */
};
const RELEVE = () => state.map((c) => `${c.maxTargetContext}/${c.total}=${c.visible}+${c.hidden}/${c.cherche || "partie"}/${c.mode}/${c.numSplats}/${c.groupes5 ? "groupes" : "vrac"}`);
const ENTIER = () => JSON.stringify(state);
const huit = (code, autre = "20cp-1") => [code, ...Array(7).fill(autre)].join(".");

(async () => {
  const nav = await chromium.launch();
  let n = 0;
  const ouvrir = async (q, taille = { width: 1366, height: 768 }) => {
    const p = await nav.newPage({ viewport: taille });
    const err = []; p.on("pageerror", (e) => err.push(String(e)));
    await p.goto(`${PAGE}?${q}`, { waitUntil: "networkidle" }); await p.waitForTimeout(250);
    p.erreurs = err;
    return p;
  };
  const fermer = async (p, quoi) => { assert.deepEqual(p.erreurs, [], quoi); await p.close(); };

  /* 1. les codes de référence */
  {
    const p = await ouvrir(`support=print&qr=0&planche=${FICHE}`);
    assert.deepEqual(await p.evaluate(RELEVE), FICHE.split(".").map((c) => REFERENCE[c]));
    await fermer(p, "fiche de référence"); n++;
    for (const code of ["20cp2n-3", "20ct2g-o"]) {
      const q = await ouvrir(`support=print&qr=0&planche=${huit(code)}`);
      assert.equal((await q.evaluate(RELEVE))[0], REFERENCE[code], code);
      await fermer(q, code); n++;
    }
  }

  /* 2. une carte = son code ; changer une carte ne change pas ses voisines */
  {
    const p = await ouvrir(`support=print&qr=0&planche=${FICHE}`);
    const ici = JSON.parse(await p.evaluate(ENTIER)); await fermer(p, "ici");
    const envers = FICHE.split(".").reverse().join(".");
    const q = await ouvrir(`support=print&qr=0&planche=${envers}`);
    const la = JSON.parse(await q.evaluate(ENTIER)); await fermer(q, "à l'envers");
    assert.deepEqual(la.reverse(), ici, "la même carte à une autre place");
    const r = await ouvrir(`support=print&qr=0&planche=${FICHE.replace("10cp-1x", "10cp-1y")}`);
    const retouche = JSON.parse(await r.evaluate(ENTIER)); await fermer(r, "une carte changée");
    retouche.forEach((c, i) => (i === 2 ? assert.notDeepEqual(c, ici[i]) : assert.deepEqual(c, ici[i], `carte ${i + 1}`)));
    n += 2;
  }

  /* 3. les écrans */
  {
    const p = await ouvrir(`support=print&planche=${FICHE}`);
    const r = await p.evaluate(() => ({
      cartes: document.querySelectorAll(".activity-print-page .cell").length,
      consigne: document.querySelector(".activity-instruction").innerText,
      qr: adresseEleveFiche(QR_SITE), lienQr: document.querySelector(".qr-fiche").getAttribute("href"),
      cases: (() => { const q = qrcode(0, "M"); q.addData(adresseEleveFiche(QR_SITE), "Byte"); q.make(); return q.getModuleCount(); })(),
      graine: [document.getElementById("seedInput").value, document.getElementById("seedInput").placeholder,
               document.getElementById("seedStatus").innerText, document.getElementById("seedStatus").classList.contains("planche")],
      menus: ["gridSize", "targetVal", "splatMode", "gameMode", "chercheMode", "groupesMode"].map((i) => document.getElementById(i).value),
      empreinte: eleveSignatureSerie(), crayons: document.querySelectorAll(".crayon-dessin").length,
    }));
    assert.equal(r.cartes, 8);
    assert.match(r.consigne, /complète le schéma en barres,[\s\S]*trouve ce qui manque : les jetons cachés, ou le total\./);
    assert.equal(r.qr, `https://mathsgo.re/splat/petit/?support=eleve&planche=${FICHE}`);
    assert.equal(r.lienQr, `${BASE}/splat/petit/?support=eleve&planche=${FICHE}`);
    assert.equal(r.cases, 45, "QR de 45 × 45 cases (49 × 49 pour la même fiche à graine)");
    assert.deepEqual(r.graine, ["", "fiche composée", "Fiche composée carte par carte (livret). Changer un réglage ou « Générer » : retour à une fiche ordinaire.", true]);
    assert.deepEqual(r.menus, ["2x4", "20", "1", "find_hidden", "melange", "vrac"]);
    assert.ok(r.empreinte.startsWith(`planche|${FICHE}|`), r.empreinte);
    assert.equal(r.crayons, 0);
    await fermer(p, "fiche imprimée"); n++;

    const c = await ouvrir(`support=print&correction=1&rv=0&planche=${FICHE}`);
    assert.equal(await c.evaluate(() => document.querySelectorAll(".activity-print-page").length), 2, "énoncé + corrigé");
    assert.deepEqual(await c.evaluate(RELEVE), FICHE.split(".").map((k) => REFERENCE[k]));
    await fermer(c, "corrigé"); n++;

    /* mélange compléter / dessiner : le crayon et sa ligne, comme sur une fiche ordinaire */
    const m = await ouvrir(`support=print&planche=20ct-1.20dt-2.20cp-3.20dp-4.20ct-5.20dt-6.20cp-7.20dp-8`);
    const rm = await m.evaluate(() => ({ dessin: state.filter((x) => x.mode === "construct").length, crayons: document.querySelectorAll(".crayon-dessin").length,
      ligne: !!document.querySelector(".crayon-consigne"), menus: [document.getElementById("gameMode").value, document.getElementById("chercheMode").value] }));
    assert.deepEqual(rm, { dessin: 4, crayons: 4, ligne: true, menus: ["mix", "melange"] });
    await fermer(m, "mélange"); n++;

    /* 9 et 12 cartes ; deux taches partout : la note « plusieurs taches » */
    for (const [nb, grille] of [[9, "3x3"], [12, "3x4"]]) {
      const g = await ouvrir(`support=print&planche=${Array.from({ length: nb }, (_, i) => `20cp2-${i}`).join(".")}`);
      const rg = await g.evaluate(() => ({ n: state.length, grille: document.getElementById("gridSize").value, taches: document.getElementById("splatMode").value,
        note: !!document.querySelector(".activity-instruction-note"), deux: state.every((x) => x.numSplats === 2) }));
      assert.deepEqual(rg, { n: nb, grille, taches: "2", note: true, deux: true });
      await fermer(g, `${nb} cartes`); n++;
    }

    /* jeu de l'élève (téléphone) : 8 cartes, dans l'ordre, sans panneau */
    const e = await ouvrir(`support=eleve&planche=${FICHE}`, { width: 390, height: 844 });
    const re = await e.evaluate(() => ({ serie: eleveSerie.map((x) => `${x.total}=${x.visible}+${x.hidden}`), lien: document.body.classList.contains("eleve-lien"),
      compteur: document.body.innerText.includes("Carte 1 / 8"), large: document.documentElement.scrollWidth <= window.innerWidth }));
    assert.deepEqual(re, { serie: ["6=4+2", "8=5+3", "9=4+5", "10=2+8", "13=7+6", "16=9+7", "20=8+12", "17=6+11"], lien: true, compteur: true, large: true });
    /* 4. la jumelle garde la cible et le « on cherche » de SA carte */
    const jum = await e.evaluate(() => eleveOriginaux.map((o, i) => [1, 2, 3, 4, 5, 6].map((r) => eleveJumelle(o, hashSeed("jumelle|" + i + "|" + r))).filter(Boolean)
      .map((j) => ({ ok: j.maxTargetContext === o.maxTargetContext && (j.cherche || "") === (o.cherche || "") && j.total <= o.maxTargetContext && j.total !== o.total, n: 1 }))));
    jum.forEach((l, i) => { assert.ok(l.length >= 3, `carte ${i + 1} : des jumelles`); assert.ok(l.every((j) => j.ok), `carte ${i + 1}`); });
    await fermer(e, "jeu de l'élève"); n += 2;

    for (const sup of ["projeter", "tbi"]) {
      const j = await ouvrir(`support=${sup}&planche=${FICHE}`);
      assert.deepEqual(await j.evaluate(RELEVE), FICHE.split(".").map((k) => REFERENCE[k]), sup);
      assert.equal(new URL(await j.evaluate(() => buildShareUrl())).search, `?support=${sup}&planche=${FICHE}`);
      await fermer(j, sup); n++;
    }
  }

  /* 5. on quitte la planche : un réglage, « Générer », le dé, une graine tapée */
  {
    const gestes = {
      "un menu": (p) => p.selectOption("#chercheMode", "tout"),
      "Générer": (p) => p.click(".btn-new"),
      "le dé": (p) => p.click('.seed-btn[onclick="newAutoSeed()"]'),
      "une graine": async (p) => { await p.fill("#seedInput", "2026"); await p.press("#seedInput", "Enter"); },
    };
    for (const [nom, geste] of Object.entries(gestes)) {
      const p = await ouvrir(`support=projeter&planche=${FICHE}`);
      await geste(p); await p.waitForTimeout(150);
      const r = await p.evaluate(() => ({ planche, plancheTexte, n: state.length, graine: document.getElementById("seedInput").value,
        attente: document.getElementById("seedInput").getAttribute("placeholder"), ligne: document.getElementById("seedStatus").innerText,
        bleu: document.getElementById("seedStatus").classList.contains("planche"), lien: buildShareUrl(), qr: adresseEleveFiche(QR_SITE), empreinte: eleveSignatureSerie() }));
      assert.equal(r.planche, null, nom); assert.equal(r.plancheTexte, "", nom); assert.equal(r.n, 8, nom);
      assert.match(r.graine, nom === "une graine" ? /^2026$/ : /^\d{6}$/, nom);
      assert.equal(r.attente, null, nom); assert.equal(r.bleu, false, nom);
      assert.equal(r.ligne, nom === "une graine" ? "graine fixée" : "graine automatique", nom);
      assert.ok(!r.lien.includes("planche") && r.lien.includes(`seed=${r.graine}`) && !r.qr.includes("planche") && !r.empreinte.includes("planche"), nom);
      await fermer(p, nom); n++;
    }
    /* changer de support ou cocher une option d'impression ne tire rien : la planche reste */
    const p = await ouvrir(`support=print&planche=${FICHE}`);
    await p.selectOption("#supportMode", "projeter"); await p.selectOption("#supportMode", "print"); await p.check("#espaceSchema"); await p.waitForTimeout(150);
    assert.deepEqual(await p.evaluate(RELEVE), FICHE.split(".").map((k) => REFERENCE[k]));
    assert.equal(await p.evaluate(() => adresseEleveFiche(QR_SITE)), `https://mathsgo.re/splat/petit/?support=eleve&planche=${FICHE}&espace=1`);
    await fermer(p, "support et options"); n++;
  }

  /* 6. planche refusée : la même page que sans « planche » ; 7. sans planche : rien ne s'allume */
  {
    const reglages = "support=print&qr=0&problem=classic&target=20&splats=1&exercise=mix&cherche=melange&grid=2x4&seed=26002660";
    const sans = await ouvrir(reglages);
    const attendu = await sans.evaluate(ENTIER);
    assert.deepEqual(await sans.evaluate(() => [planche, plancheTexte, plancheNeuve, document.getElementById("seedStatus").classList.contains("planche"), document.getElementById("seedInput").getAttribute("placeholder")]), [null, "", false, false, null]);
    await fermer(sans, "sans planche"); n++;
    for (const mauvaise of [FICHE.replace("20cp-4z", "25cp-4z"), FICHE + ".20cp-1.20cp-2", "20cp-1", "", FICHE.toUpperCase(), FICHE.replace("10ct-3a", "10ct-3a<img src=x onerror=alert(1)>"), "x".repeat(5000)]) {
      const p = await ouvrir(`${reglages}&planche=${encodeURIComponent(mauvaise)}`);
      assert.equal(await p.evaluate(ENTIER), attendu, JSON.stringify(mauvaise.slice(0, 60)));
      assert.equal(await p.evaluate(() => planche), null);
      assert.ok(!(await p.content()).includes("onerror=alert"), "rien de l'adresse n'est recopié dans la page");
      await fermer(p, "planche refusée"); n++;
    }
    /* une planche valide l'emporte sur la graine et les réglages de la même adresse */
    const p = await ouvrir(`${reglages}&planche=${FICHE}`);
    assert.deepEqual(await p.evaluate(RELEVE), FICHE.split(".").map((k) => REFERENCE[k]));
    await fermer(p, "planche + graine"); n++;
  }

  await nav.close();
  console.log(`petit-splat planche : ${n} contrôles au vert`);
})().catch((e) => { console.error(e); process.exit(1); });
