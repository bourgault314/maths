/* « Projeter une fiche » sous les livrets SPLAT! (12/12/2026, choix de Gwenaël) : sous chacun des 28 livrets
   projetables (les deux Petit SPLAT! cycle 2 et les quatre du Monde 2 compris, tests/livrets-petit-splat-cycle2.test.mjs), un volet à part
   « 📽️ Projeter une fiche », au même niveau que le PDF, le livret à plier et le corrigé (pas dans le corrigé :
   tout le monde ne l'ouvre pas, et la projection montre l'énoncé puis la correction). Un bouton par fiche, qui
   ouvre au tableau LES CARTES DE LA FEUILLE : mêmes réglages, même graine, même suite de séries.

   - Monde 1 (6 livrets, splat_tache_barre) : les réglages de render.py, comme le QR, avec support=projeter ;
   - Mondes 3 et 4 (7 livrets, splat.html) : la cible du QR de la fiche (page courte, EXÉCUTÉE), sans ce qui
     est propre au jeu de l'élève (eleve=1, parcours=) ;
   - Mondes 5 et 6 (9 livrets, splat_equations.html) : le lien « Projeter » de la carte des mondes (eq5Adresse,
     EXÉCUTÉE) dans la vue du livret ; pour les défis, les séries de render.py.

   - Monde 2 (4 livrets, splat.html, 13/12/2026) : une fiche = 2 ou 3 séries ; le bouton = la cible du QR
     (page courte, EXÉCUTÉE) sans eleve=1 ni parcours=, avec sa suite= ; splat.html enchaîne désormais les
     séries aussi en projection (pas à l'impression : render.py les met lui-même bout à bout). Livrets
     « avec une lettre » : unknown=letter dans chaque série, comme render.py pour la feuille.

   Hors de ce lot : les Histoires (des énoncés écrits, aucune carte). Elles n'ont pas de volet « Projeter ».
   Les liens ne portent jamais parcours= : projeter n'allume aucune étoile. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const page = lire("outils/livrets_splat.html");
const univers = lire("outils/splat_univers.html");
const deHtml = (s) => s.replaceAll("&amp;", "&").replaceAll("&quot;", '"');
const REGLAGES = (q) => Object.fromEntries([...new URLSearchParams(q)].sort());

// ------------------------------------------------ la page : un livret = son article, retrouvé par son PDF
const ARTICLES = [...page.matchAll(/<article class="liv">[\s\S]*?<\/article>/g)].map((m) => m[0]);
function article(pdf) {
  const a = ARTICLES.filter((x) => x.includes(`<a class="couv-lien" href="/outils/${pdf}.pdf"`));
  assert.equal(a.length, 1, `article du livret ${pdf}`);
  return a[0];
}
function projeter(pdf) {
  const a = article(pdf);
  const volets = a.match(/<details class="prof projeter">[\s\S]*?<\/details>/g) || [];
  assert.equal(volets.length, 1, `${pdf} : un volet « Projeter une fiche »`);
  assert.ok(volets[0].includes("<summary>📽️ Projeter une fiche</summary>"), `${pdf} : son titre`);
  const lignes = volets[0].match(/<div class="prof-ligne projeter">[\s\S]*?<\/div>/g) || [];
  assert.equal(lignes.length, 1, `${pdf} : une rangée de boutons`);
  assert.equal((a.match(/prof-ligne projeter/g) || []).length, 1, `${pdf} : les boutons ne sont qu'à un endroit`);
  // un volet à part, juste après celui du corrigé (au même niveau, plus dedans)
  const corrige = a.indexOf('<details class="prof">');
  assert.ok(corrige > 0, `${pdf} : le volet du corrigé`);
  const finCorrige = a.indexOf("</details>", corrige) + "</details>".length;
  assert.match(a.slice(finCorrige, a.indexOf(volets[0])), /^\s*<!--[^]*?-->\s*$/, `${pdf} : juste après le corrigé`);
  assert.ok(!a.slice(corrige, finCorrige).includes("Projeter"), `${pdf} : plus rien dans le corrigé`);
  return [...lignes[0].matchAll(/<a class="lien-prof num" href="([^"]+)" target="_blank" rel="noopener" title="([^"]+)">([^<]+)<\/a>/g)]
    .map((m) => ({ href: deHtml(m[1]), titre: m[2], lab: m[3] }));
}

// ------------------------------------------------ la carte des mondes, exécutée
const a0 = univers.indexOf("const PS="), a1 = univers.indexOf("const PROF =");
assert.ok(a0 > 0 && a1 > a0, "bloc de la carte des mondes");
const ctx = vm.createContext({ encodeURIComponent, decodeURIComponent, escape, unescape, atob, btoa });
vm.runInContext(univers.slice(a0, a1) + ";globalThis.X={MONDES,eq5Adresse};", ctx, { filename: "splat_univers.html" });
const { MONDES, eq5Adresse } = ctx.X;
const etapes = (idp) => MONDES.find((m) => m.idp === idp).etapes;

// ------------------------------------------------ une page courte des QR, exécutée
function cibleQR(chemin, f) {
  const h = lire(chemin);
  const js = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n");
  let dest = null;
  const loc = { search: "?f=" + f, origin: "https://mathsgo.re", replace: (u) => { dest = u; } };
  vm.runInContext(js, vm.createContext({ window: { location: loc }, location: loc, URL, URLSearchParams, encodeURIComponent, decodeURIComponent }));
  assert.ok(dest, `${chemin}?f=${f} : une cible`);
  return new URL(dest);
}

// ------------------------------------------------ Monde 1 : les réglages de render.py
const R1 = lire("_sources/livret-petit-splat/render.py");
const FICHES_M1 = [...R1.matchAll(/dict\(n=(\d), t="([^"]+)",\s+splats="(\w+)",\s+ex="(\w+)"(, espace=True)?\)/g)]
  .map((m) => ({ n: m[1], t: m[2], splats: m[3], ex: m[4], espace: !!m[5] }));
const FICHES_DESSIN = [...R1.matchAll(/dict\(n=(\d), t="([^"]+)",\s+splats="(\w+)",\s+\*\*_F(?:, sansjetons=(\d))?/g)]
  .map((m) => ({ n: m[1], t: m[2], splats: m[3], ex: "find_hidden", espace: true, grid: "3x3", sansjetons: m[4] }));
assert.match(R1, /_F = dict\(ex="find_hidden", espace=True, dessin=True, grid="3x3"\)/, "réglages communs des fiches « je fais le schéma »");
function graines(sortie) {
  const m = R1.match(new RegExp(`sortie="${sortie}",[^\\n]*\\n(?:[^\\n]*\\n)*?\\s*graines=\\{([^}]+)\\}`));
  assert.ok(m, `graines de ${sortie}`);
  return Object.fromEntries([...m[1].matchAll(/(\d):"(\d+)"/g)].map((x) => [x[1], x[2]]));
}
const M1 = [
  ["livret_petit_splat", 20, FICHES_M1], ["livret_petit_splat_avance", 50, FICHES_M1], ["livret_petit_splat_expert", 100, FICHES_M1],
  ["livret_petit_splat_dessin", 30, FICHES_DESSIN], ["livret_petit_splat_dessin_avance", 50, FICHES_DESSIN],
  ["livret_petit_splat_dessin_expert", 100, FICHES_DESSIN],
];

test("Monde 1 : six livrets, six fiches chacun, les cartes de la feuille", () => {
  assert.equal(FICHES_M1.length, 6); assert.equal(FICHES_DESSIN.length, 6);
  for (const [nom, cible] of [["normal", 20], ["avance", 50], ["expert", 100]])
    assert.match(R1, new RegExp(`"${nom}": dict\\(\\s*target=${cible},`), `cible du niveau ${nom}`);
  assert.match(R1, /NIVEAUX\["dessin"\] = dict\(NIVEAUX\["normal"\], \*\*_DESSIN, target=30,/);
  for (const [pdf, cible, fiches] of M1) {
    const g = graines(pdf), L = projeter(pdf);
    assert.deepEqual(L.map((x) => x.lab), ["1", "2", "3", "4", "5", "6"], pdf);
    L.forEach((x, i) => {
      const f = fiches[i];
      assert.equal(x.titre, `Projeter la fiche ${f.n} — ${f.t}`);
      const attendu = `/splat/petit/?support=projeter&problem=classic&target=${cible}&splats=${f.splats}&exercise=${f.ex}&seed=${g[f.n]}`
        + (f.grid ? `&grid=${f.grid}` : "") + (f.espace ? "&espace=1" : "") + (f.sansjetons ? `&sansjetons=${f.sansjetons}` : "");
      assert.equal(x.href, attendu, `${pdf}, fiche ${f.n}`);
    });
  }
  // le livret Monde 1 a les graines des étapes 1 à 6 de la carte des mondes (son « Projeter » ouvre les mêmes cartes)
  etapes("e0").forEach((e, i) => {
    const carte = REGLAGES(e.jp.split("?")[1]), livret = REGLAGES(projeter("livret_petit_splat")[i].href.split("?")[1]);
    for (const [k, v] of Object.entries(carte)) assert.equal(livret[k], v, `Monde 1, fiche ${i + 1}, ${k}`);
  });
});

// ------------------------------------------------ Mondes 3 et 4 : la cible du QR, sans le jeu de l'élève
const M34 = [
  ["livret_splat_enquete_additif", "splat/enquete/livret/index.html", ["10", "11", "12", "13", "14"]],
  ["livret_splat_enquete_multiplicatif", "splat/enquete/livret/index.html", ["15", "16", "17", "18", "19"]],
  ["livret_splat_enquete_rebondit", "splat/enquete/livret/index.html", ["20", "21", "22", "23", "24"]],
  ["livret_splat_enquete_tour2_dessins", "splat/enquete/livret/index.html", ["11d", "12d", "13d", "16d", "17d"]],
  ["livret_splat_enquete_tour2_systeme", "splat/enquete/livret/index.html", ["18d", "20d", "22d", "19d", "24d"]],
  ["livret_splat_systeme", "splat/systeme/livret/index.html", ["25", "26", "27", "28"]],
  ["livret_splat_systeme_tour2", "splat/systeme/livret/index.html", ["25d", "26d", "27d", "28d"]],
];
test("Mondes 3 et 4 : chaque bouton ouvre les cartes du QR de la fiche, en projection", () => {
  for (const [pdf, courte, codes] of M34) {
    const L = projeter(pdf);
    assert.deepEqual(L.map((x) => x.lab), codes, pdf);
    L.forEach((x, i) => {
      assert.ok(x.titre.startsWith(`Projeter la fiche ${codes[i]} — `), `${pdf} : titre ${x.titre}`);
      const qr = cibleQR(courte, codes[i]);
      assert.equal(qr.pathname, "/splat/classique/", `${pdf} ${codes[i]} : l'outil du QR`);
      assert.equal(qr.searchParams.get("eleve"), "1");
      qr.searchParams.delete("eleve"); qr.searchParams.delete("parcours");
      assert.ok(x.href.startsWith("/splat/classique/?"), `${pdf} ${codes[i]}`);
      assert.deepEqual(REGLAGES(x.href.split("?")[1]), REGLAGES(qr.search), `${pdf}, fiche ${codes[i]} : mêmes réglages que le QR`);
    });
  }
  // ce sont aussi les liens « Projeter » de la carte des mondes
  const m3 = etapes("enq"), m4 = etapes("sys");
  const parCode = Object.fromEntries([...m3, ...m4].map((e) => [String(e.n), e.jp]));
  for (const [pdf, , codes] of M34.filter(([, , c]) => !c[0].endsWith("d")))
    projeter(pdf).forEach((x, i) => assert.equal(x.href, parCode[codes[i]], `carte des mondes, fiche ${codes[i]}`));
});

// ------------------------------------------------ Monde 2 : la cible du QR (avec sa suite), sans le jeu de l'élève
const M2 = [
  ["livret_splat_classique", ["7", "8", "9"], false],
  ["livret_splat_classique_defi", ["7d", "8d", "9d"], false],
  ["livret_splat_classique_lettre", ["7", "8", "9"], true],
  ["livret_splat_classique_defi_lettre", ["7d", "8d", "9d"], true],
];
const enLettre = (q) => q.replaceAll("unknown=question", "unknown=letter");
test("Monde 2 : chaque bouton ouvre les 2 ou 3 séries de la fiche (suite=), comme le QR, en projection", () => {
  // la feuille « avec une lettre » : les mêmes séries, unknown=letter (render.py)
  assert.match(lire("_sources/livret-splat-classique/render.py"),
    /if lettre:\n\s+parties = \[q\.replace\("unknown=question", "unknown=letter"\) for q in parties\]/);
  for (const [pdf, codes, lettre] of M2) {
    const L = projeter(pdf);
    assert.deepEqual(L.map((x) => x.lab), ["7", "8", "9"], pdf);
    L.forEach((x, i) => {
      assert.ok(x.titre.startsWith(`Projeter la fiche ${x.lab} — `), `${pdf} : titre ${x.titre}`);
      const qr = cibleQR("splat/classique/livret/index.html", codes[i]);
      assert.equal(qr.pathname, "/splat/classique/", `${pdf} ${codes[i]} : l'outil du QR`);
      assert.equal(qr.searchParams.get("eleve"), "1");
      qr.searchParams.delete("eleve"); qr.searchParams.delete("parcours");
      const attendu = REGLAGES(qr.search);
      if (lettre) { attendu.unknown = "letter"; attendu.suite = enLettre(attendu.suite); }
      assert.ok(x.href.startsWith("/splat/classique/?"), `${pdf} ${codes[i]}`);
      const vu = REGLAGES(x.href.split("?")[1]);
      assert.deepEqual(vu, attendu, `${pdf}, fiche ${codes[i]} : mêmes séries que le QR`);
      assert.ok(vu.suite.split(";").length >= 1 && !vu.suite.includes("eleve") && !vu.suite.includes("parcours"), `${pdf} ${codes[i]} : suite`);
      assert.equal(vu.unknown, lettre ? "letter" : "question", `${pdf} ${codes[i]}`);
    });
  }
});

test("splat.html : la suite des séries aussi en projection, pas à l'impression ; l'élève comme avant", () => {
  const outil = lire("outils/splat.html");
  assert.match(outil, /\n  eleveSuite = \[\];\n(?:  \/\*[^]*?\*\/\n)?  if\(params\.has\("suite"\) && \(eleveActif \|\| !params\.has\("print"\)\)\)\{\n    eleveSuite = /);
  assert.match(outil, /\nif\(eleveSuite\.length\) genererSerieComposee\(\);\nelse generate\(\);/);
  // au tableau, les réglages affichés = ceux de la première série (ceux de l'adresse)
  assert.match(outil, /  cards = toutes;\n(?:  \/\*[^]*?\*\/\n)?  if\(!eleveActif\) appliquerConfiguration\(new URLSearchParams\(principale\)\);\n  idx = 0;/);
});

// ------------------------------------------------ Mondes 5 et 6 : la carte des mondes, puis les défis de render.py
test("Mondes 5 et 6 : les livrets de base et l'échauffement = le « Projeter » de la carte des mondes, dans la vue du livret", () => {
  const m5 = etapes("e2"), m6 = etapes("e3");
  for (const [pdf, vue] of [["livret_splat_equations_schema", "schema"], ["livret_splat_equations_equation", "equation"]]) {
    const L = projeter(pdf);
    assert.deepEqual(L.map((x) => x.lab), ["35", "36", "37"], pdf);
    L.forEach((x, i) => assert.equal(x.href, eq5Adresse(m5[i], vue), `${pdf}, fiche ${35 + i}`));
  }
  for (const [pdf, codes] of [["livret_splat_relatifs_echauffement", ["É1", "É2", "É3"]],
    ["livret_splat_relatifs_1", ["38", "39", "40"]], ["livret_splat_relatifs_2", ["41", "42", "43"]]]) {
    const L = projeter(pdf);
    assert.deepEqual(L.map((x) => x.lab), codes, pdf);
    L.forEach((x, i) => {
      const e = m6.find((et) => String(et.n) === codes[i]);
      assert.ok(e, `étape ${codes[i]} de la carte des mondes`);
      assert.equal(x.href, e.jp, `${pdf}, fiche ${codes[i]}`);
    });
  }
});

const RQ = lire("_sources/livret-splat-equations/render.py"), RR = lire("_sources/livret-splat-relatifs/render.py");
function blocDefi(src) { const i = src.indexOf("FICHES_DEFI = ["); return src.slice(i, src.indexOf("\n]", i)); }
function suiteEq(parties, vue) {
  const v = "&view=" + vue;
  return "/splat/equations/?" + parties[0] + v + (parties.length > 1 ? "&suite=" + parties.slice(1).map((p) => encodeURIComponent(p + v)).join(";") : "");
}
test("Mondes 5 et 6 : les défis = les séries de render.py, enchaînées comme sur la feuille", () => {
  assert.ok(RQ.includes(`return (f"mode=EQSTEP&form={form}&tasksMax={taches_max}&visibleMin=2&visibleMax=3"\n            f"&totalMin=50&totalMax=100&cards=4&seed={graine}&unknown=letter")`), "série d'un défi du monde 5");
  assert.ok(RR.includes(`return (f"mode=EQPMSTEP&form={form}&opposites={opposes}&tasksMax={taches_max}&visibleMin=2&visibleMax=3"\n            f"&beadMax=60&totalMin=-99&totalMax=99&cards=2&seed={graine}&unknown=letter")`), "série d'un défi du monde 6");
  const d5 = [...blocDefi(RQ).matchAll(/defi\("(\w+)", (\d+), (\d+)\)/g)]
    .map((m) => `mode=EQSTEP&form=${m[1]}&tasksMax=${m[2]}&visibleMin=2&visibleMax=3&totalMin=50&totalMax=100&cards=4&seed=${m[3]}&unknown=letter`);
  const d6 = [...blocDefi(RR).matchAll(/defi\("(\w+)", "(\w+)", (\d+), (\d+)\)/g)]
    .map((m) => `mode=EQPMSTEP&form=${m[1]}&opposites=${m[2]}&tasksMax=${m[3]}&visibleMin=2&visibleMax=3&beadMax=60&totalMin=-99&totalMax=99&cards=2&seed=${m[4]}&unknown=letter`);
  assert.equal(d5.length, 9); assert.equal(d6.length, 36);
  for (const [pdf, vue] of [["livret_splat_equations_schema_defi", "schema"], ["livret_splat_equations_equation_defi", "equation"]]) {
    const L = projeter(pdf);
    assert.deepEqual(L.map((x) => x.lab), ["35", "36", "37"], pdf);
    L.forEach((x, i) => assert.equal(x.href, suiteEq(d5.slice(3 * i, 3 * i + 3), vue), `${pdf}, fiche ${35 + i}`));
  }
  for (const [pdf, debut] of [["livret_splat_relatifs_defi_1", 0], ["livret_splat_relatifs_defi_2", 3]]) {
    const L = projeter(pdf);
    assert.deepEqual(L.map((x) => x.lab), [0, 1, 2].map((k) => String(38 + debut + k)), pdf);
    // la lettre sur les taches (taches=lettre) est un réglage du papier : l'écran ne la lit pas
    L.forEach((x, i) => assert.equal(x.href, suiteEq(d6.slice(6 * (debut + i), 6 * (debut + i) + 6), "equation"), `${pdf}, fiche ${38 + debut + i}`));
  }
});

// ------------------------------------------------ la page entière
test("la page : 28 volets « Projeter », 120 boutons, aucun aux Histoires, aucun parcours", () => {
  const tous = [...page.matchAll(/<a class="lien-prof num" href="([^"]+)"/g)].map((m) => deHtml(m[1]));
  assert.equal(tous.length, 12 + 96 + 12, "12 (cycle 2) + 96 + 12 (Monde 2)");
  assert.equal((page.match(/<div class="prof-ligne projeter">/g) || []).length, 2 + 22 + 4);
  assert.equal((page.match(/<details class="prof projeter">/g) || []).length, 2 + 22 + 4, "un volet à part par livret");
  // au téléphone (13/12/2026) : six numéros = deux rangées de trois ; les trois séries du monde 1 l'une sous l'autre
  const tel = page.slice(page.indexOf("@media (max-width:460px){"), page.indexOf("@media (max-width:380px){"));
  assert.match(tel, /\.liv \.prof-ligne\.projeter:has\(> \.lien-prof\.num:nth-child\(6\)\)\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/);
  assert.match(tel, /html\.js \.series-choix:has\(> button:nth-child\(3\)\)\{display:grid;grid-template-columns:1fr;gap:8px\}/);
  // le cycle 2 aussi : son volet à part (plus de ligne dans le corrigé)
  for (const pdf of ["livret_petit_splat_cycle2", "livret_petit_splat_cycle2_livret2"]) assert.equal(projeter(pdf).length, 6, pdf);
  for (const h of tous) {
    assert.doesNotMatch(h, /[?&](parcours|eleve|jouer|print|imprimer)=/, h);
    assert.match(h, /^\/splat\/(petit|classique|equations)\/\?/, h);
  }
  for (const pdf of ["livret_splat_histoires_1", "livret_splat_histoires_2", "livret_splat_histoires_3"])
    assert.ok(!article(pdf).includes("projeter"), `${pdf} : pas de volet « Projeter » (hors de ce lot)`);
});
