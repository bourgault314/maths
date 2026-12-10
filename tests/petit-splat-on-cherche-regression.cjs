/* Petit SPLAT! cycle 2, lot A (09/12/2026) : « 10 (Petits) » et le menu « On cherche », au NAVIGATEUR.
     node scripts/serve-static.mjs --port 4173 &
     MATHSGO_URL=http://127.0.0.1:4173 node tests/petit-splat-on-cherche-regression.cjs
   (ou : node scripts/verifier-navigateur.mjs --appli petit-splat)

   Les choix de Gwenaël (09/12/2026, questions à choix sur planches) :
   - « le tout » : les jetons cachés écrits dans la case grise ; « Dessiner » : les jetons à poser aussi ;
     la barre du haut du schéma ET la petite case du total sont VIDES, l'élève y écrit le total ;
   - « rien : tout se voit » : tache transparente (gris clair, comme le dévoilement), jetons cachés
     visibles, petite case du total vide aussi ; « Bravo » sans « Regarde sous la tache… » ;
   - « Schéma à tracer » + « le tout » : la tache est transparente (on voit les jetons cachés) ;
   - à 10, même tirage que les autres niveaux.
   Lot B (10/12/2026) : « rien : tout se voit » s'appelle « les trois nombres · jusqu'à 20 » et n'existe
   plus au-dessus de 20 (choix grisé, le menu repasse sur « une partie ») : au-delà, l'élève ne peut pas
   compter les jetons sous la tache transparente.
   Ce qui est contrôlé ici :
   1. le tirage ne bouge pas : pour toute graine, mêmes cartes qu'avec « une partie » (seul
      item.cherche s'ajoute) ; « une partie ou le tout » suit son hasard À PART (graine + « |cherche ») ;
   2. l'adresse : cherche= lu, écrit dans le lien 🔗 et le QR, ajouté à l'empreinte de la série ;
   3. la fiche, le corrigé, l'interactif, la projection et le jeu de l'élève (validation, erreurs,
      « Voir la réponse » à la 3e erreur, jumelle d'une carte rouge) pour « le tout » et « tout se voit » ;
   4. le menu n'apparaît qu'avec « Petit Splat classique ». */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const BASE = (process.env.MATHSGO_URL ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const PAGE = `${BASE}/outils/splat_tache_barre.html`;

async function ouvrir(nav, q, opts = {}) {
  const p = await nav.newPage({ viewport: { width: 1366, height: 768 }, ...opts });
  const erreurs = [];
  p.on("pageerror", (e) => erreurs.push(String(e)));
  await p.goto(`${PAGE}?${q}`, { waitUntil: "networkidle" });
  await p.waitForTimeout(250);
  p.erreurs = erreurs;
  return p;
}

(async () => {
  const nav = await chromium.launch();
  let n = 0;
  const ok = (m) => { n++; if (process.env.BAVARD) console.log("  ✓ " + m); };

  /* ---------- 1. le tirage ---------- */
  {
    const p = await ouvrir(nav, "support=print&problem=classic&seed=1");
    const res = await p.evaluate(() => {
      const fautes = [];
      const tirer = (t, s, ex, ch, g) => {
        document.getElementById("targetVal").value = t; document.getElementById("splatMode").value = s;
        document.getElementById("gameMode").value = ex; document.getElementById("chercheMode").value = ch;
        document.getElementById("seedInput").value = g; seedMode = "manual"; startGen();
        return JSON.parse(JSON.stringify(state));
      };
      let cartes = 0, tout = 0;
      for (const t of ["10", "20", "50", "100"]) for (const s of ["1", "2", "3", "mix4", "mix"]) for (const ex of ["find_hidden", "construct", "mix"])
        for (const g of ["1", "7", "2026", "abc"]) {
          const ref = tirer(t, s, ex, "partie", g);
          if (ref.some((c) => "cherche" in c)) fautes.push(`partie ${t}/${s}/${ex}/${g} : item.cherche posé`);
          if (t === "10" && ref.some((c) => c.total > 10 || c.hiddenPerSplat < 1)) fautes.push(`10 : carte hors bornes ${g}`);
          for (const ch of ["tout", "melange", "rien"]) {
            const st = tirer(t, s, ex, ch, g);
            const poses = st.map((c) => c.cherche);
            st.forEach((c, i) => {
              const quoi = c.cherche; delete c.cherche;
              if (JSON.stringify(c) !== JSON.stringify(ref[i])) fautes.push(`${ch} ${t}/${s}/${ex}/${g} carte ${i} : tirage changé`);
              if (ch === "tout" && quoi !== "tout") fautes.push(`tout ${g} ${i}`);
              if (ch === "rien" && +t <= 20 && quoi !== "rien") fautes.push(`rien ${g} ${i}`);
              if (ch === "rien" && +t > 20 && quoi !== undefined) fautes.push(`rien au-dessus de 20 ${t}/${g} ${i} : ${quoi}`);
              if (ch === "melange") { cartes++; if (quoi === "tout") tout++; if (quoi !== undefined && quoi !== "tout") fautes.push(`melange ${g} ${i} : ${quoi}`); }
            });
            if (ch === "melange") {
              const r = mulberry32(hashSeed(g + "|cherche"));
              poses.forEach((q, i) => { if ((r() < 0.5) !== (q === "tout")) fautes.push(`melange ${t}/${s}/${ex}/${g} : pas le hasard à part, carte ${i}`); });
            }
          }
        }
      return { fautes, cartes, tout };
    });
    assert.deepEqual(res.fautes.slice(0, 10), [], "tirage");
    assert.ok(res.tout > res.cartes * 0.35 && res.tout < res.cartes * 0.65, `mélange partie/tout équilibré (${res.tout}/${res.cartes})`);
    assert.deepEqual(p.erreurs, []);
    ok("tirage identique, hasard à part pour le mélange, cartes à 10 dans les bornes");
    await p.close();
  }

  /* ---------- 2. l'adresse ---------- */
  {
    const p = await ouvrir(nav, "support=print&problem=classic&target=10&splats=2&exercise=mix&cherche=melange&seed=55");
    const r = await p.evaluate(() => ({
      sel: document.getElementById("chercheMode").value, cible: document.getElementById("targetVal").value,
      lien: buildShareUrl(), qr: adresseEleveFiche("https://mathsgo.re"), sig: eleveSignatureSerie(),
      visible: getComputedStyle(document.getElementById("chercheControl")).display !== "none",
    }));
    assert.equal(r.sel, "melange"); assert.equal(r.cible, "10"); assert.ok(r.visible);
    assert.match(r.lien, /[?&]cherche=melange(&|$)/); assert.match(r.lien, /[?&]target=10(&|$)/);
    assert.match(r.qr, /[?&]cherche=melange(&|$)/); assert.match(r.qr, /[?&]target=10(&|$)/);
    assert.match(r.sig, /\|cherchemelange(\||$)/);
    // valeur inconnue : retour à « une partie », rien dans l'adresse
    await p.goto(`${PAGE}?support=print&problem=classic&cherche=nimporte&seed=3`, { waitUntil: "networkidle" });
    const r2 = await p.evaluate(() => ({ sel: document.getElementById("chercheMode").value, lien: buildShareUrl(), qr: adresseEleveFiche("https://mathsgo.re"), sig: eleveSignatureSerie() }));
    assert.equal(r2.sel, "partie"); assert.doesNotMatch(r2.lien + r2.qr + r2.sig, /cherche/);
    // Enquête / Système : menu caché, réglage sans effet
    for (const pb of ["relation2", "relation3", "sums3"]) {
      await p.goto(`${PAGE}?support=print&problem=${pb}&cherche=tout&seed=3`, { waitUntil: "networkidle" });
      const r3 = await p.evaluate(() => ({ cache: getComputedStyle(document.getElementById("chercheControl")).display === "none",
        mode: getChercheMode(), pose: state.some((c) => "cherche" in c), lien: buildShareUrl() }));
      assert.ok(r3.cache, pb); assert.equal(r3.mode, "partie"); assert.ok(!r3.pose); assert.doesNotMatch(r3.lien, /cherche/);
    }
    assert.deepEqual(p.erreurs, []);
    ok("adresse : lue, écrite hors défaut, empreinte de série ; menu caché hors classique");
    await p.close();
  }

  /* ---------- 3a. la fiche, le corrigé, l'interactif ---------- */
  {
    const p = await ouvrir(nav, "support=print&problem=classic&target=20&splats=mix&exercise=mix&cherche=tout&seed=8&correction=1&rv=0");
    const r = await p.evaluate(() => {
      const pages = document.querySelectorAll("#mainArea .page");
      const lire = (page) => Array.from(page.querySelectorAll(".cell")).map((cell) => ({
        badge: cell.querySelector(".total-badge").textContent.trim(),
        haut: cell.querySelector(".row-top").textContent.trim(),
        bas: Array.from(cell.querySelectorAll(".row-bottom .part-box")).map((b) => b.textContent.trim()),
        jetons: cell.querySelectorAll("svg circle").length,
      }));
      return { enonce: lire(pages[0]), corrige: lire(pages[1]), cartes: state.slice(0, 12), consigne: getInstructionHtml() };
    });
    r.cartes.forEach((c, i) => {
      const e = r.enonce[i], k = r.corrige[i];
      assert.equal(e.badge, "", `énoncé ${i} : petite case vide`);
      assert.equal(e.haut, "", `énoncé ${i} : barre du haut vide`);
      const taches = e.bas.slice(c.visible > 0 ? 1 : 0);
      assert.equal(taches.length, c.numSplats);
      taches.forEach((t) => assert.equal(t, String(c.hiddenPerSplat), `énoncé ${i} : jetons cachés écrits`));
      if (c.visible > 0) assert.equal(e.bas[0], c.mode === "construct" ? String(c.visible) : "", `énoncé ${i} : case bleue`);
      assert.equal(e.jetons, c.mode === "construct" ? 0 : c.visible, `énoncé ${i} : jetons dessinés`);
      assert.equal(k.badge, String(c.total)); assert.equal(k.haut, String(c.total));
    });
    assert.match(r.consigne, /trouve combien il y a de jetons en tout/);
    // interactif : la réponse se dévoile au clic (le total et la case bleue), les jetons cachés restent écrits
    await p.goto(`${PAGE}?support=tbi&problem=classic&target=10&splats=1&exercise=find_hidden&cherche=tout&seed=10`, { waitUntil: "networkidle" });
    const t = await p.evaluate(() => {
      const cell = document.querySelector(".cell"); const c = state[0];
      const op = (el) => getComputedStyle(el).opacity;
      const avant = { badge: op(cell.querySelector(".total-badge .hidden-val")), haut: op(cell.querySelector(".row-top .hidden-val")) };
      cell.classList.add("revealed");
      return { c, avant, badgeTxt: cell.querySelector(".total-badge").textContent.trim(), tache: cell.querySelector(".row-bottom .part-box:last-child").textContent.trim() };
    });
    assert.equal(t.avant.badge, "0"); assert.equal(t.avant.haut, "0");
    assert.equal(t.badgeTxt, String(t.c.total)); assert.equal(t.tache, String(t.c.hiddenPerSplat));
    // tout se voit : tache claire, jetons cachés dessinés, petite case vide
    await p.goto(`${PAGE}?support=print&problem=classic&target=10&splats=3&exercise=find_hidden&cherche=rien&seed=4`, { waitUntil: "networkidle" });
    const v = await p.evaluate(() => Array.from(document.querySelectorAll("#mainArea .page:first-child .cell")).map((cell, i) => ({
      claires: cell.querySelectorAll(".splat-path.tache-claire").length, op: getComputedStyle(cell.querySelector(".splat-path")).opacity,
      ronds: cell.querySelectorAll("svg circle").length, attendu: state[i].visible + state[i].hiddenPerSplat * state[i].numSplats, taches: state[i].numSplats,
      badge: cell.querySelector(".total-badge").textContent.trim() })));
    v.forEach((x, i) => { assert.equal(x.claires, x.taches, `rien ${i}`); assert.equal(x.op, "0.15"); assert.equal(x.ronds, x.attendu); assert.equal(x.badge, ""); });
    // correctif A2 (10/12) : sous une tache transparente, les jetons cachés sont RANGÉS, à la taille des autres ;
    // à 10 et à 20 avec 1 tache, aucun chevauchement (mesuré sur 40 graines)
    const rangs = await p.evaluate(() => {
      const fautes = [];
      for (const [t, s] of [["10", "1"], ["10", "2"], ["20", "1"]]) for (let g = 1; g <= 40; g++) {
        document.getElementById("targetVal").value = t; document.getElementById("splatMode").value = s;
        document.getElementById("chercheMode").value = "rien"; document.getElementById("seedInput").value = String(g); seedMode = "manual"; startGen();
        state.forEach((c, k) => {
          const d = jetonsCachesRanges(c);
          if (d.length !== c.hiddenPerSplat * c.numSplats) fautes.push(`${t}/${s}/${g}/${k} : nombre`);
          if (d.some((q) => q.r !== c.hiddenDots[0].r)) fautes.push(`${t}/${s}/${g}/${k} : taille`);
          for (let i = 0; i < d.length; i++) for (let j = i + 1; j < d.length; j++)
            if (Math.hypot(d[i].x - d[j].x, d[i].y - d[j].y) < d[i].r * 2 - 0.01) { fautes.push(`${t}/${s}/${g}/${k} : chevauchement`); return; }
        });
      }
      return fautes;
    });
    assert.deepEqual(rangs.slice(0, 5), [], "jetons rangés sous la tache transparente");
    // schéma à tracer + le tout : taches transparentes, jetons cachés visibles, « ? = total » au corrigé
    await p.goto(`${PAGE}?support=print&problem=classic&target=20&splats=mix4&exercise=find_hidden&cherche=tout&seed=12&grid=3x3&diagram=draw&reponse=1&exemple=1&donne=2&correction=1&rv=0`, { waitUntil: "networkidle" });
    const d = await p.evaluate(() => {
      const pages = document.querySelectorAll("#mainArea .page");
      return { cartes: state.slice(0, 9), dessins: Array.from(pages[0].querySelectorAll(".cell")).map((c) => ({ claires: c.querySelectorAll(".splat-path.tache-claire").length, ronds: c.querySelectorAll("svg circle").length })),
        corr: Array.from(pages[1].querySelectorAll(".reponse-corr")).map((x) => x.textContent) };
    });
    d.cartes.forEach((c, i) => assert.deepEqual(d.dessins[i], { claires: c.numSplats, ronds: c.visible + c.hiddenPerSplat * c.numSplats }, `tache transparente ${i}`));
    d.cartes.forEach((c, i) => assert.equal(d.corr[i], `? = ${c.total}`));
    // sans « le tout », la tache reste noire
    await p.goto(`${PAGE}?support=print&problem=classic&target=20&splats=mix4&exercise=find_hidden&cherche=melange&seed=12&grid=3x3&diagram=draw`, { waitUntil: "networkidle" });
    const m = await p.evaluate(() => Array.from(document.querySelectorAll("#mainArea .page:first-child .cell")).map((c, i) => [c.querySelectorAll(".splat-path.tache-claire").length > 0, state[i].cherche === "tout"]));
    m.forEach(([a, b], i) => assert.equal(a, b, `mélange, carte ${i}`));
    assert.deepEqual(p.erreurs, []);
    ok("fiche, corrigé, interactif, tout se voit, schéma à tracer");
    await p.close();
  }

  /* ---------- 3b. la projection ---------- */
  {
    const p = await ouvrir(nav, "support=projeter&problem=classic&target=10&splats=2&exercise=construct&cherche=tout&seed=3");
    const r = await p.evaluate(() => {
      const op = (s) => getComputedStyle(document.querySelector(s)).opacity;
      const avant = { badge: op(".proj-carte .total-badge .hidden-val"), haut: op(".proj-schema .row-top .hidden-val"), jetons: document.querySelector(".proj-carte .solution-dot") ? op(".proj-carte .solution-dot") : "aucun" };
      projSuivant();
      return { avant, revele: document.getElementById("projCorps").classList.contains("revele"), eq: projEquabarreDonnees(state[0]), c: state[0] };
    });
    assert.equal(r.avant.badge, "0"); assert.equal(r.avant.haut, "0"); assert.ok(r.avant.jetons === "0" || r.c.visible === 0);
    assert.ok(r.revele);
    assert.deepEqual(r.eq.top, [{ type: "x" }]); assert.equal(r.eq.x, r.c.total);
    assert.equal(r.eq.bottom.filter((b) => b.type === "number").length, r.c.numSplats + (r.c.visible > 0 ? 1 : 0));
    assert.deepEqual(p.erreurs, []);
    ok("projection et ÉquaBarre");
    await p.close();
  }

  /* ---------- 3c. le jeu de l'élève ---------- */
  async function carte(p) {
    return p.evaluate(() => ({ c: eleveItemCourant, cases: Array.from(document.querySelectorAll(".eleve-case")).map((x) => x.getAttribute("data-attendu")),
      badgeCase: !!document.querySelector(".part-splat .total-badge.eleve-case"), consigne: document.querySelector(".eleve-consigne").textContent }));
  }
  async function remplir(p, juste) {
    await p.evaluate((juste) => document.querySelectorAll(".eleve-case").forEach((c) => {
      c.querySelector("input").value = juste ? c.getAttribute("data-attendu") : String(Number(c.getAttribute("data-attendu")) + 1);
    }), juste);
  }
  {
    // je cherche le tout : petite case + barre du haut + case bleue à remplir, jetons cachés écrits
    const p = await ouvrir(nav, "support=eleve&problem=classic&target=10&splats=1&exercise=find_hidden&cherche=tout&seed=10");
    let k = await carte(p);
    assert.ok(k.badgeCase);
    assert.deepEqual(k.cases, [String(k.c.total), String(k.c.total), ...(k.c.visible > 0 ? [String(k.c.visible)] : [])]);
    assert.equal(k.consigne, "Compte les jetons et trouve combien il y en a en tout, puis Valider.");
    assert.equal(await p.locator(".row-bottom .part-box.avec-tache").first().innerText(), String(k.c.hiddenPerSplat));
    // petite case oubliée : le message d'aujourd'hui
    await remplir(p, true);
    await p.evaluate(() => { document.querySelector(".total-badge.eleve-case input").value = ""; });
    await p.click("#eleveValider");
    assert.equal(await p.locator("#eleveMsg").innerText(), "Remplis la petite case en haut à droite !");
    await remplir(p, true); await p.click("#eleveValider");
    assert.match(await p.locator("#eleveMsg").innerText(), /^Juste ! Regarde sous la tache/);
    assert.ok(await p.evaluate(() => document.querySelector(".eleve-scene .part-splat").classList.contains("devoile")));
    // carte suivante, 3 erreurs : la réponse s'écrit, la carte reviendra en jumelle (même sorte : « le tout »)
    await p.click(".eleve-suivant");
    for (let e = 0; e < 3; e++) { await remplir(p, false); await p.click("#eleveValider"); }
    assert.match(await p.locator("#eleveMsg").innerText(), /^Voilà la réponse/);
    const jum = await p.evaluate(() => { const j = eleveJumellePreparer(1); return j && j.cherche; });
    assert.equal(jum, "tout");
    assert.deepEqual(p.erreurs, []);
    await p.close();
  }
  {
    // je dessine et je trouve le tout : petite case + barre du haut à remplir, jetons à poser
    const p = await ouvrir(nav, "support=eleve&problem=classic&target=10&splats=1&exercise=construct&cherche=tout&seed=3");
    const k = await carte(p);
    assert.deepEqual(k.cases, [String(k.c.total), String(k.c.total)]);
    assert.match(k.consigne, /trouve le total, puis Valider\.$/);
    await remplir(p, true); await p.click("#eleveValider");
    if (k.c.visible > 0) {
      assert.equal(await p.locator("#eleveMsg").innerText(), "Cases justes : recompte bien tes jetons !");
      const svg = await p.$("svg.eleve-dessin"); const bb = await svg.boundingBox();
      for (let i = 0; i < k.c.visible; i++) await p.mouse.click(bb.x + bb.width / 2 - 230 + i * 45, bb.y + bb.height * 0.88);
      assert.equal(await p.evaluate(() => eleveJetonsPoses.length), k.c.visible);
      await p.click("#eleveValider");
    }
    assert.match(await p.locator("#eleveMsg").innerText(), /Regarde sous la tache/);
    assert.deepEqual(p.erreurs, []);
    await p.close();
  }
  {
    // tout se voit : petite case + 3 cases, tache claire dès le départ, Bravo seul
    const p = await ouvrir(nav, "support=eleve&problem=classic&target=10&splats=2&exercise=find_hidden&cherche=rien&seed=3");
    const k = await carte(p);
    assert.equal(k.cases[0], String(k.c.total)); assert.ok(k.badgeCase);
    assert.equal(k.consigne, "Tout se voit : compte les jetons et complète le schéma, puis Valider.");
    assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector(".eleve-scene .splat-path")).opacity), "0.15");
    await remplir(p, true); await p.click("#eleveValider");
    assert.equal(await p.locator("#eleveMsg").innerText(), "Bravo, du premier coup !");
    assert.deepEqual(p.erreurs, []);
    await p.close();
  }
  {
    // téléphone : le pavé prend la petite case aussi
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    const erreurs = []; p.on("pageerror", (e) => erreurs.push(String(e)));
    await p.goto(`${PAGE}?support=eleve&problem=classic&target=10&splats=1&exercise=find_hidden&cherche=tout&seed=10`, { waitUntil: "networkidle" });
    await p.waitForTimeout(300);
    const r = await p.evaluate(() => {
      const sc = document.querySelector(".eleve-scene").getBoundingClientRect();
      const b = document.querySelector(".total-badge.eleve-case").getBoundingClientRect();
      return { dedans: b.left >= sc.left && b.right <= sc.right && b.top >= sc.top, consigne: document.querySelector(".eleve-consigne").textContent };
    });
    assert.ok(r.dedans);
    assert.deepEqual(erreurs, []);
    await ctx.close();
  }
  ok("jeu de l'élève : le tout, je dessine et je trouve le tout, tout se voit, téléphone");

  /* ---------- lot B : « les trois nombres » seulement jusqu'à 20 ---------- */
  {
    const p = await ouvrir(nav, "support=print&problem=classic&target=50&splats=1&exercise=find_hidden&cherche=rien&seed=9");
    const r = await p.evaluate(() => {
      const o = {};
      const opt = () => document.querySelector('#chercheMode option[value="rien"]');
      o.a50 = { sel: document.getElementById("chercheMode").value, grise: opt().disabled, marque: state.some((c) => "cherche" in c),
        lien: buildShareUrl().includes("cherche="), qr: adresseEleveFiche("https://mathsgo.re").includes("cherche="), serie: eleveSignatureSerie().includes("cherche") };
      for (const t of ["10", "20"]) {
        document.getElementById("targetVal").value = t; document.getElementById("chercheMode").value = "rien"; startGen();
        o["a" + t] = { sel: document.getElementById("chercheMode").value, grise: opt().disabled, toutes: state.every((c) => c.cherche === "rien") };
      }
      document.getElementById("targetVal").value = "100"; startGen();
      o.a100 = { sel: document.getElementById("chercheMode").value, grise: opt().disabled, marque: state.some((c) => "cherche" in c) };
      o.texte = opt().textContent;
      return o;
    });
    assert.deepEqual(r, {
      a50: { sel: "partie", grise: true, marque: false, lien: false, qr: false, serie: false },
      a10: { sel: "rien", grise: false, toutes: true }, a20: { sel: "rien", grise: false, toutes: true },
      a100: { sel: "partie", grise: true, marque: false }, texte: "les trois nombres · jusqu’à 20",
    });
    assert.deepEqual(p.erreurs, []);
    await p.close();
  }

  await nav.close();
  console.log(`Petit SPLAT! « On cherche » et niveau 10 : ${n} groupes de contrôles verts`);
})().catch((e) => { console.error(e); process.exit(1); });
