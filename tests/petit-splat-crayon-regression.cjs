/* Petit SPLAT! cycle 2, lot C (11/12/2026) — le CRAYON des cartes à dessiner dans un mélange imprimé
   (choix de Gwenaël sur planche : crayon en haut à gauche + ligne « ✏ : dessine les jetons. » dans la
   consigne). Au navigateur :
     node scripts/serve-static.mjs --port 4173 &
     MATHSGO_URL=http://127.0.0.1:4173 node tests/petit-splat-crayon-regression.cjs
   (ou : node scripts/verifier-navigateur.mjs --appli petit-splat)
   1. fiche 6 du livret cycle 2 (graine 26002660) : un crayon sur chaque carte à dessiner, aucun ailleurs,
      sur l'énoncé ET le corrigé, et la ligne de consigne ;
   2. les fiches d'avant (Mélange sans « On cherche ») n'ont ni crayon ni ligne — les livrets existants
      ne changent pas ; « Dessiner » seul non plus (pas de mélange, pas besoin de repère) ;
   3. pas de crayon dans l'interactif, la projection ni le jeu de l'élève. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const BASE = (process.env.MATHSGO_URL ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const PAGE = `${BASE}/outils/splat_tache_barre.html`;
const MESURE = () => ({
  crayons: document.querySelectorAll(".crayon-dessin").length,
  ligne: !!document.querySelector(".crayon-consigne"),
  dessin: state.filter((c) => c.mode === "construct").length,
  surDessin: [...document.querySelectorAll(".activity-print-page")].every((pg) =>
    [...pg.querySelectorAll(".cell")].every((cell, i) => !!cell.querySelector(".crayon-dessin") === (state[i].mode === "construct"))),
});
(async () => {
  const nav = await chromium.launch();
  let n = 0;
  const voir = async (q) => {
    const p = await nav.newPage({ viewport: { width: 1366, height: 768 } });
    const err = []; p.on("pageerror", (e) => err.push(String(e)));
    await p.goto(`${PAGE}?${q}`, { waitUntil: "networkidle" }); await p.waitForTimeout(250);
    const r = await p.evaluate(MESURE); await p.close();
    assert.deepEqual(err, [], q); return r;
  };
  const f6 = "support=print&problem=classic&target=20&splats=1&exercise=mix&cherche=melange&grid=2x4&seed=26002660";
  for (const c of ["", "&correction=1&rv=0"]) {
    const r = await voir(f6 + c);
    assert.ok(r.dessin === 4 && r.surDessin && r.ligne, JSON.stringify(r));
    assert.equal(r.crayons, c ? 8 : 4, "un crayon par carte à dessiner, sur chaque page");
    n++;
  }
  for (const q of ["support=print&problem=classic&target=20&splats=1&exercise=mix&seed=2026",
                   "support=print&problem=classic&target=20&splats=mix&exercise=mix&seed=33&correction=1",
                   "support=print&problem=classic&target=20&splats=1&exercise=construct&cherche=melange&seed=7",
                   "support=tbi&problem=classic&target=20&splats=1&exercise=mix&cherche=melange&seed=26002660",
                   "support=projeter&problem=classic&target=20&splats=1&exercise=mix&cherche=melange&seed=26002660",
                   "support=eleve&problem=classic&target=20&splats=1&exercise=mix&cherche=melange&seed=26002660"]) {
    const r = await voir(q);
    assert.ok(r.crayons === 0 && (!r.ligne || !q.includes("print")), `${q} : ${JSON.stringify(r)}`);
    n++;
  }
  await nav.close();
  console.log(`petit-splat crayon : ${n} contrôles au vert`);
})().catch((e) => { console.error(e); process.exit(1); });
