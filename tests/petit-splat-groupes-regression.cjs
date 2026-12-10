/* Petit SPLAT! cycle 2, lot B (10/12/2026) : « Jetons : en vrac / groupés par 5 / mélange » et le
   dévoilement rangé, au NAVIGATEUR (la place des jetons passe par le canvas et la forme des taches).
     node scripts/serve-static.mjs --port 4173 &
     MATHSGO_URL=http://127.0.0.1:4173 node tests/petit-splat-groupes-regression.cjs
   (ou : node scripts/verifier-navigateur.mjs --appli petit-splat)

   Les choix de Gwenaël (10/12/2026, sur planches) :
   - un seul modèle, le 5 du dé ; le reste en dé lui aussi (19 = 5 + 5 + 5 + 4) ; de 1 à 6 taches ;
   - les jetons cachés ne sont PAS groupés ; une carte « Dessiner » n'est jamais groupée ;
   - le dévoilement (tache éclaircie : jeu, interactif, projection) montre les jetons cachés RANGÉS ;
   - « en vrac » par défaut : rien ne change (le test d'identité le prouve).
   Ce qui est contrôlé ici :
   1. le tirage ne bouge pas : pour toute graine, les cartes groupées sont celles d'« en vrac » (seule
      la marque groupes5 s'ajoute) ; « mélange » suit son hasard À PART (graine + « |groupes ») ;
   2. le dessin : sur chaque carte groupée, autant de jetons que tirés, en groupes de 5 du dé (motif
      exact), sans chevauchement, hors des taches (marge du générateur), hors du cadre du total, dans
      la carte ; aucune carte n'est restée en vrac faute de place ; idem dans la bande « espace=1 » ;
      ce que la page dessine est bien ce dessin (fiche, interactif, projection, jeu) ;
   3. le dévoilement : jetons cachés rangés en classique, inchangés en Enquête/Système ;
   4. l'adresse : groupes= lu, écrit dans le lien 🔗 et le QR, ajouté à l'empreinte de la série ;
   5. le menu n'apparaît qu'avec « Petit Splat classique ». */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const BASE = (process.env.MATHSGO_URL ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const PAGE = `${BASE}/outils/splat_tache_barre.html`;

async function ouvrir(nav, q) {
  const p = await nav.newPage({ viewport: { width: 1366, height: 768 } });
  const erreurs = [];
  p.on("pageerror", (e) => erreurs.push(String(e)));
  await p.goto(`${PAGE}?${q}`, { waitUntil: "networkidle" });
  await p.waitForTimeout(250);
  p.erreurs = erreurs;
  return p;
}

/* contrôle d'un dessin groupé, exécuté dans la page */
const CONTROLE = `(function (item, arr, vue) {
  const fautes = [];
  const r = vue.r, L = vue.L, v = item.visible;
  if (arr.length !== v) return ['nombre de jetons ' + arr.length + ' au lieu de ' + v];
  if (arr === item.dots.arr) return ['restée en vrac faute de place'];
  const tailles = groupesTailles(v);
  let k = 0, a = null, centres = [];
  for (const n of tailles) {
    const g = arr.slice(k, k + n); k += n;
    /* le motif du dé, à une des tailles prévues */
    const fa = [1.75, 1.65, 1.55, 1.5].find((f) => { const m = groupesMotif(n, r * f);
      return m.every(([ox, oy], i) => Math.abs(g[i].x - g[0].x - (ox - m[0][0])) < 0.05 && Math.abs(g[i].y - g[0].y - (oy - m[0][1])) < 0.05); });
    if (!fa) fautes.push('groupe de ' + n + ' : pas en dé');
    else if (n > 1) { if (a === null) a = fa; else if (a !== fa) fautes.push('groupes de tailles différentes'); }
    const c0 = groupesMotif(n, r * (fa || 1.75))[0];
    centres.push([g[0].x - c0[0], g[0].y - c0[1]]);
  }
  for (let i = 0; i < centres.length; i++) for (let j = i + 1; j < centres.length; j++)
    if (Math.max(Math.abs(centres[i][0] - centres[j][0]), Math.abs(centres[i][1] - centres[j][1])) < 2 * (r * (a || 1.75) + r) - 0.05) fautes.push('deux groupes collés');
  for (let i = 0; i < arr.length; i++) {
    const p = arr[i];
    if (p.x < r || p.x > L - r || p.y < r || p.y > 200 - r) fautes.push('jeton hors de la carte');
    if (vue.cadre(p.x, p.y, r)) fautes.push('jeton dans le cadre du total');
    for (const s of vue.splats) if (bandeDistanceTache(s, s.pathIndex !== undefined ? s.pathIndex : item.splatShape, p.x, p.y) < r + 6 - 0.05) { fautes.push('jeton sur une tache'); break; }
    for (let j = i + 1; j < arr.length; j++) if (Math.hypot(p.x - arr[j].x, p.y - arr[j].y) < 2 * r) fautes.push('jetons qui se chevauchent');
  }
  return fautes;
})`;

(async () => {
  const nav = await chromium.launch();
  let n = 0;
  const ok = (m) => { n++; if (process.env.BAVARD) console.log("  ✓ " + m); };

  /* ---------- 1. le tirage, 2. le dessin ---------- */
  {
    const p = await ouvrir(nav, "support=print&problem=classic&seed=1");
    const res = await p.evaluate((CONTROLE) => {
      const controle = eval(CONTROLE);
      const fautes = [];
      const tirer = (t, s, ex, gr, g) => {
        document.getElementById("targetVal").value = t; document.getElementById("splatMode").value = s;
        document.getElementById("gameMode").value = ex; document.getElementById("groupesMode").value = gr;
        document.getElementById("seedInput").value = g; seedMode = "manual"; startGen();
        return state;
      };
      const sans = (st) => JSON.stringify(st.map((c) => { const d = Object.assign({}, c); delete d.groupes5; return d; }));
      let groupees = 0, melange = 0;
      for (const t of ["10", "20", "30", "50", "100"]) for (const s of ["1", "2", "3", "mix4", "mix"]) for (const ex of ["find_hidden", "construct", "mix"])
        for (const g of ["1", "7", "33", "2026", "abc"]) {
          const ref = JSON.parse(JSON.stringify(tirer(t, s, ex, "vrac", g)));
          if (ref.some((c) => "groupes5" in c)) fautes.push(`vrac ${t}/${s}/${ex}/${g} : marque posée`);
          const refTexte = JSON.stringify(ref);
          const st5 = tirer(t, s, ex, "5", g);
          if (sans(st5) !== refTexte) fautes.push(`groupés ${t}/${s}/${ex}/${g} : le tirage a bougé`);
          st5.forEach((c, i) => {
            const attendu = c.mode === "find_hidden" && c.visible > 0;
            if (!!c.groupes5 !== attendu) fautes.push(`groupés ${t}/${s}/${ex}/${g} carte ${i} : marque ${c.groupes5}`);
            if (!c.groupes5) return;
            groupees++;
            const vue = { L: 300, splats: c.splats, r: c.dots.r, ancres: c.dots.arr, cadre: (x, y, r) => x > 220 - r && y < 80 + r };
            for (const f of controle(c, jetonsGroupesPar5(c), vue)) fautes.push(`groupés ${t}/${s}/${ex}/${g} carte ${i} : ${f}`);
          });
          const stm = tirer(t, s, ex, "melange", g);
          if (sans(stm) !== refTexte) fautes.push(`mélange ${t}/${s}/${ex}/${g} : le tirage a bougé`);
          const r = mulberry32(hashSeed(g + "|groupes"));
          stm.forEach((c, i) => {
            const attendu = r() < 0.5 && c.mode === "find_hidden" && c.visible > 0;
            if (!!c.groupes5 !== attendu) fautes.push(`mélange ${t}/${s}/${ex}/${g} carte ${i} : marque ${c.groupes5}`);
            if (c.groupes5) melange++;
          });
        }
      return { fautes: fautes.slice(0, 20), nb: fautes.length, groupees, melange };
    }, CONTROLE);
    assert.deepEqual(res.fautes, [], `${res.nb} faute(s)`);
    assert.ok(res.groupees > 1500 && res.melange > 300, JSON.stringify(res));
    ok(`tirage identique et dessin juste sur ${res.groupees} cartes groupées (${res.melange} au mélange)`);
    assert.deepEqual(p.erreurs, []);
    await p.close();
  }

  /* ---------- 2 bis. ce que la page dessine, dans les quatre usages ---------- */
  for (const sup of ["print", "tbi", "projeter", "eleve"]) {
    const p = await ouvrir(nav, `support=${sup}&problem=classic&target=20&splats=mix&exercise=find_hidden&seed=33&groupes=5&correction=1`);
    const res = await p.evaluate((sup) => {
      const cercles = (svg) => [...svg.querySelectorAll("circle")].map((c) => c.getAttribute("cx") + "," + c.getAttribute("cy"));
      let k = -1; state.forEach((c, i) => { if (c.groupes5 && (k < 0 || c.visible > state[k].visible)) k = i; });
      if (sup === "eleve") { eleveIdx = k; renderPages(); }
      if (sup === "projeter") projAller(k);
      const item = sup === "eleve" ? eleveSerie[eleveIdx] : state[k];
      const svg = sup === "eleve" ? document.querySelector(".eleve-scene .part-splat svg")
        : sup === "projeter" ? document.querySelector(".proj-carte svg") : document.querySelectorAll(".cell svg")[k];
      const dessines = new Set(cercles(svg));
      const voulus = jetonsGroupesPar5(item).map((q) => q.x + "," + q.y);
      return { groupe: !!item.groupes5, manque: voulus.filter((x) => !dessines.has(x)).length, nb: voulus.length };
    }, sup);
    assert.ok(res.groupe && res.nb > 0 && res.manque === 0, `${sup} : ${JSON.stringify(res)}`);
    assert.deepEqual(p.erreurs, []);
    ok(`${sup} : les ${res.nb} jetons sont dessinés groupés`);
    await p.close();
  }

  /* ---------- 2 ter. la bande « espace=1 » (fiche 12 et 8 cases, jeu) ---------- */
  for (const q of ["support=print&grid=3x4", "support=print&grid=2x4", "support=eleve&grid=3x4"]) {
    const p = await ouvrir(nav, `${q}&problem=classic&target=20&splats=mix&exercise=find_hidden&seed=1&espace=1`);
    const res = await p.evaluate(({ CONTROLE, q }) => {
      const controle = eval(CONTROLE);
      const fautes = [];
      let vues = 0, vrac = 0;
      for (const g of ["1", "7", "33", "2026", "abc", "splat"]) for (const t of ["10", "20", "50", "100"]) {
        document.getElementById("targetVal").value = t; document.getElementById("groupesMode").value = "5";
        document.getElementById("seedInput").value = g; seedMode = "manual"; startGen();
        const L = q.includes("eleve") ? BANDE_VUE_L["3x4"] : BANDE_VUE_L[document.getElementById("gridSize").value];
        state.forEach((c, i) => {
          if (!c.groupes5) return;
          const d = tableDeDessinBande(c, L);
          vues++;
          /* pas la place dans la bande (1 à 2 % des cartes à 12 cases) : dessin en vrac habituel */
          if (!d.groupes5) { vrac++; return; }
          const vue = { L, splats: d.splats, r: d.dots.r, ancres: [], cadre: (x, y, r) => x > L - BANDE_CADRE - r && y < BANDE_CADRE + r };
          for (const f of controle(c, d.dots.arr, vue)) fautes.push(`${q} ${t}/${g} carte ${i} : ${f}`);
        });
      }
      /* et la page dessine bien la bande groupée */
      const item = q.includes("eleve") ? eleveSerie[eleveIdx] : state[0];
      const svg = document.querySelector(q.includes("eleve") ? ".eleve-scene .part-splat svg" : ".cell svg");
      const dessines = new Set([...svg.querySelectorAll("circle")].map((c) => c.getAttribute("cx") + "," + c.getAttribute("cy")));
      const manque = item.groupes5 && item.dessinBande && item.dessinBande.groupes5 ? item.dessinBande.dots.arr.filter((p) => !dessines.has(p.x + "," + p.y)).length : -1;
      return { fautes: fautes.slice(0, 20), nb: fautes.length, vues, vrac, manque };
    }, { CONTROLE, q });
    assert.deepEqual(res.fautes, [], `${q} : ${res.nb} faute(s)`);
    assert.ok(res.vues > 100 && res.vrac <= res.vues * 0.03 && res.manque === 0, `${q} : ${JSON.stringify(res)}`);
    assert.deepEqual(p.erreurs, []);
    ok(`bande ${q} : ${res.vues - res.vrac} cartes groupées justes, ${res.vrac} restées en vrac faute de place`);
    await p.close();
  }

  /* ---------- 3. le dévoilement ---------- */
  {
    const p = await ouvrir(nav, "support=eleve&problem=classic&target=20&splats=1&exercise=find_hidden&seed=201490");
    const res = await p.evaluate(() => {
      const fautes = [];
      const cercles = (svg) => [...svg.querySelectorAll("circle")].map((c) => c.getAttribute("cx") + "," + c.getAttribute("cy"));
      for (const sup of ["eleve", "tbi", "projeter"]) for (const s of ["1", "3", "mix"]) for (const gr of ["vrac", "5"]) {
        document.getElementById("supportMode").value = sup; document.getElementById("splatMode").value = s;
        document.getElementById("groupesMode").value = gr; document.getElementById("seedInput").value = "201490";
        seedMode = "manual"; eleveIdx = 0; eleveSerie = []; projIdx = 0; toggleMode(); startGen();
        const item = sup === "eleve" ? eleveSerie[eleveIdx] : state[0];
        const svg = sup === "eleve" ? document.querySelector(".eleve-scene .part-splat svg")
          : sup === "projeter" ? document.querySelector(".proj-carte svg") : document.querySelector(".cell svg");
        const d = new Set(cercles(svg));
        const ranges = jetonsCachesRanges(item);
        if (ranges.length !== item.hiddenPerSplat * item.numSplats) fautes.push(`${sup}/${s} : ${ranges.length} rangés`);
        if (!ranges.every((q) => d.has(q.x + "," + q.y))) fautes.push(`${sup}/${s}/${gr} : jetons cachés pas rangés`);
        if (item.hiddenDots.some((q) => d.has(q.x + "," + q.y) && !ranges.some((z) => z.x === q.x && z.y === q.y))) fautes.push(`${sup}/${s}/${gr} : jeton caché à sa place tirée`);
      }
      /* Enquête et Système : leurs jetons cachés gardent leur place */
      for (const pb of ["relation2", "sums3"]) {
        document.getElementById("supportMode").value = "tbi"; document.getElementById("problemType").value = pb;
        updateProblemTypeUI(); toggleMode(); startGen();
        const d = new Set(cercles(document.querySelector(".cell svg")));
        if (!state[0].hiddenDots.every((q) => d.has(q.x + "," + q.y))) fautes.push(`${pb} : jetons cachés déplacés`);
      }
      return fautes;
    });
    assert.deepEqual(res, []);
    assert.deepEqual(p.erreurs, []);
    ok("dévoilement : jetons cachés rangés (jeu, interactif, projection), Enquête/Système inchangés");
    await p.close();
  }

  /* ---------- 4. l'adresse, 5. le menu ---------- */
  {
    const p = await ouvrir(nav, "support=print&problem=classic&target=20&splats=1&exercise=find_hidden&seed=42&groupes=melange");
    const res = await p.evaluate(() => {
      const r = {};
      r.lu = document.getElementById("groupesMode").value;
      r.lien = new URL(buildShareUrl()).searchParams.get("groupes");
      r.qr = new URL(adresseEleveFiche("https://mathsgo.re")).searchParams.get("groupes");
      r.serie = eleveSignatureSerie();
      document.getElementById("groupesMode").value = "vrac"; startGen();
      r.lienVrac = buildShareUrl().includes("groupes"); r.qrVrac = adresseEleveFiche("https://mathsgo.re").includes("groupes");
      r.serieVrac = eleveSignatureSerie();
      r.visibleClassique = getComputedStyle(document.getElementById("groupesControl")).display !== "none";
      document.getElementById("problemType").value = "relation2"; updateProblemTypeUI();
      r.visibleEnquete = getComputedStyle(document.getElementById("groupesControl")).display !== "none";
      document.getElementById("groupesMode").value = "5"; startGen();
      r.enqueteMarquee = state.some((c) => c.groupes5); r.enqueteLien = buildShareUrl().includes("groupes");
      return r;
    });
    assert.deepEqual(res, {
      lu: "melange", lien: "melange", qr: "melange", serie: "42|classic|20|1|find_hidden|3x4|groupesmelange",
      lienVrac: false, qrVrac: false, serieVrac: "42|classic|20|1|find_hidden|3x4",
      visibleClassique: true, visibleEnquete: false, enqueteMarquee: false, enqueteLien: false,
    });
    assert.deepEqual(p.erreurs, []);
    ok("adresse, empreinte et menu");
    await p.close();
  }

  await nav.close();
  console.log(`petit-splat groupés par 5 : ${n} contrôles au vert`);
})().catch((e) => { console.error(e); process.exit(1); });
