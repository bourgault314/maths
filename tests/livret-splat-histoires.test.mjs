/* Les histoires de SPLAT! sur la page des livrets — lot « en essai » (15/10/2026), ouvertes à tous le 29/11/2026.
   Décisions de Gwenaël (15/10/2026) : une 7e entrée pleine largeur SOUS les six mondes de
   outils/livrets_splat.html (pas un 7e onglet dans la grille des mondes), une tache « ? » sans
   numéro de monde, « Les histoires de SPLAT! — les mêmes problèmes, en histoires » ; trois livrets
   (parties 1 à 3, fiches H1 à H15), trois corrigés chacun ; le catalogue ne change pas. Avant
   l'essai en classe : en ligne mais CACHÉE au public, visible avec la clé ?essai=1.
   On relit la page, on EXÉCUTE son script (avec et sans la clé), on relit les PDF, la miniature
   et les sources. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync, existsSync } from "node:fs";
import { inflateSync } from "node:zlib";
import vm from "node:vm";

/* ══ OUVERTES À TOUS le 17/10/2026 (lot A), remises « en préparation » du 21/10 au 29/11/2026, OUVERTES À TOUS
   le 29/11/2026 (lot de publication, après l'audit Codex du 29/11) : la carte #onglet-h et le panneau #histoires
   n'ont plus ni data-grise, ni aria-disabled, ni tabindex, ni data-prepa ; le script n'a plus de cas « histoires »
   pour la clé ?essai=1 (elle ne règle que les mondes). ══ */

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const taille = (p) => statSync(new URL(`../${p}`, import.meta.url)).size;
const existe = (p) => existsSync(new URL(`../${p}`, import.meta.url));
const page = lire("outils/livrets_splat.html");

/* pagesEleve : le livret de l'élève (sa mise en page ne change pas) ; pagesCorrige : chaque corrigé (29/11/2026 :
   2 problèmes par page, chaque fiche sur deux pages, des pages blanches avant le dos), 16 pages en A4 comme à plier,
   soit 4 feuilles A3. Un PDF « à plier » a une face A3 pour deux pages A4. */
const LIVRETS = [
  { n: 1, fiches: "fiches H1 à H5", pagesEleve: 8, pagesCorrige: 16, emoji: "📕" },
  { n: 2, fiches: "fiches H6 à H10", pagesEleve: 8, pagesCorrige: 16, emoji: "📗" },
  { n: 3, fiches: "fiches H11 à H15", pagesEleve: 12, pagesCorrige: 16, emoji: "📘" },
];
// les 8 fichiers de chaque livret, dans l'ordre de la page
const SUFFIXES = ["", "_a_plier", "_correction", "_correction_a_plier", "_correction_lettre",
  "_correction_lettre_a_plier", "_correction_equations", "_correction_equations_a_plier"];

const ONGLET = '<a href="#histoires" data-m="h" id="onglet-h" role="tab" aria-controls="histoires" aria-selected="false">'
  + '<span class="num" aria-hidden="true"><svg viewBox="2 5 106 105"><use href="#forme-tache"/></svg><b>?</b></span>'
  + '<span class="txt"><span class="etiq">Les histoires de SPLAT!</span><span class="fiches">les mêmes problèmes, en histoires</span></span></a>';
const PANNEAU = '<section class="panneau" data-m="h" id="histoires" role="tabpanel" aria-labelledby="onglet-h" hidden>';

function panneauHistoires() {
  const i = page.indexOf(PANNEAU);
  assert.ok(i > 0, "le panneau des histoires");
  return page.slice(i, page.indexOf("</section>", i));
}

test("la carte des histoires : sous les six mondes, sur toute la largeur, une tache « ? »", () => {
  const nav = page.slice(page.indexOf('<nav class="onglets"'), page.indexOf("</nav>"));
  // data-n reste le nombre de MONDES : la grille garde ses deux lignes de 3
  assert.match(nav, /^<nav class="onglets" id="onglets" data-n="6" role="tablist"/);
  const cartes = nav.split("<a ").slice(1);
  assert.equal(cartes.length, 7);
  cartes.slice(0, 6).forEach((c, i) => assert.ok(c.startsWith(`href="#monde-${i + 1}" data-m="${i + 1}"`), `monde ${i + 1}`));
  assert.ok(nav.trimEnd().endsWith(ONGLET), "la carte des histoires, la dernière, sous les mondes");
  // toute la largeur, sous les mondes ; le vert des livrets ; le texte foncé reste lisible en noir et blanc
  assert.match(page, /\.onglets a\[data-m="h"\]\{grid-column:1\/-1;justify-content:center;padding-left:14px;padding-right:14px\}/);
  assert.match(page, /\[data-m="h"\]\{--c:#15803d;--c-plein:#15803d;--c-fonce:#14532d;/);
  // le panneau, à la suite des six mondes, avant la note « Pour imprimer »
  assert.ok(page.indexOf(PANNEAU) > page.indexOf('<section class="panneau" data-m="6"'));
  assert.ok(page.indexOf(PANNEAU) < page.indexOf('<section class="note"'));
  assert.match(panneauHistoires(), /<h2 class="monde-nom">Les histoires de SPLAT!<\/h2>/);
  // le catalogue garde une seule ressource pour la page (pas de ressource « histoires » à part) ; depuis l'ouverture
  // (29/11/2026), sa description, qui donne la métadescription de la page, nomme les histoires
  const cat = lire("assets/js/catalogue-refonte-data.js");
  assert.doesNotMatch(cat, /"path": "[^"]*histoires/i);
  assert.match(cat, /"description": "Les livrets des six mondes SPLAT! et les histoires de SPLAT!, avec leurs PDF à imprimer et leurs corrigés\."/);
  assert.doesNotMatch(lire("sitemap.xml"), /histoires/);
});

test("les trois livrets : 8 PDF chacun (le livret, à plier, trois corrigés et leurs à plier), les pages, la miniature", () => {
  const p = panneauHistoires();
  const liens = [...p.matchAll(/<a class="(?:couv-lien|lien(?: a3)?|lien-prof)" href="\/outils\/([\w]+\.pdf)" target="_blank" rel="noopener"/g)].map((m) => m[1]);
  const attendus = LIVRETS.flatMap(({ n }) => [`livret_splat_histoires_${n}.pdf`, ...SUFFIXES.map((s) => `livret_splat_histoires_${n}${s}.pdf`)]);
  assert.deepEqual(liens, attendus, "dans l'ordre : la couverture, puis les 8 fichiers, livret par livret");
  for (const { n, fiches, pagesEleve, pagesCorrige, emoji } of LIVRETS) {
    assert.ok(p.includes(`<div class="titre"><h3>Partie ${n}</h3><span class="plage">${fiches}</span></div>`), `partie ${n}`);
    assert.ok(p.includes(`>${emoji} PDF · ${pagesEleve} pages</a>`), `partie ${n} : ${pagesEleve} pages`);
    for (const s of SUFFIXES) {
      const f = `outils/livret_splat_histoires_${n}${s}.pdf`;
      assert.ok(existe(f), f);
      const pp = s.startsWith("_correction") ? pagesCorrige : pagesEleve;
      assert.equal(pp % 4, 0, `${f} : un livret à plier compte un multiple de 4 pages`);
      assert.equal(nombreDePages(f), s.endsWith("_a_plier") ? pp / 2 : pp, `${f} : pages`);
      assert.ok(taille(f) < 3_000_000, `${f} reste léger`);
      // ce que la page annonce : le nombre de pages des corrigés, et leurs 4 feuilles A3
      if (s.startsWith("_correction")) {
        const lien = p.match(new RegExp(`<a class="lien-prof" href="/${f}" [^>]*title="([^"]*)"`));
        assert.ok(lien, `${f} : le lien`);
        assert.ok(s.endsWith("_a_plier") ? lien[1].endsWith(`, à plier (${pagesCorrige / 4} feuilles A3)`) : lien[1].endsWith(`(PDF, ${pagesCorrige} pages)`), `${f} : ${lien[1]}`);
      }
    }
    const png = `assets/img/thumbnails/splat/livret-splat-histoires-${n}.png`;
    assert.ok(p.includes(`<img class="couv" src="/${png}?v=`), `partie ${n} : la miniature`);
    const im = readFileSync(new URL(`../${png}`, import.meta.url));
    assert.deepEqual([im.readUInt32BE(16), im.readUInt32BE(20)], [993, 1404], `${png} : page 1 à 120 dpi`);
    assert.ok(taille(png.replace(".png", ".webp")) < taille(png), `${png} : la webp est plus légère`);
  }
  // les trois corrigés, nommés pareil dans les trois livrets
  assert.equal((p.match(/<summary>✅ Les 3 corrigés<\/summary>/g) || []).length, 3, "un bouton court : une ligne, même sur trois colonnes");
  assert.equal((p.match(/<span class="nom">Schéma <small>avec «&nbsp;\?&nbsp;»<\/small><\/span>/g) || []).length, 3);
  assert.equal((p.match(/<span class="nom">Schéma <small>avec une lettre<\/small><\/span>/g) || []).length, 3);
  assert.equal((p.match(/<span class="nom">En équations<\/span>/g) || []).length, 3);
});

test("les sources : les trois livrets dans _sources/livret-splat-histoires/, et publier.py donne les noms du site", () => {
  const SRC = "_sources/livret-splat-histoires/";
  for (const n of [1, 2, 3]) {
    for (const f of ["README.md", "render.py", "problemes.py", "graines.py", "habillage.py", "corrige.js", "habit.js", "commun.css"]) {
      assert.ok(existe(`${SRC}livret-${n}/${f}`), `${SRC}livret-${n}/${f}`);
    }
  }
  assert.ok(existe(`${SRC}livret-3/balance.js`));
  // lot B (21/10/2026) : les corrigés à 2 problèmes par page, commun aux trois livrets
  for (const f of ["deux_par_page.js", "deux_par_page.py"]) assert.ok(existe(`${SRC}${f}`), `${SRC}${f}`);
  for (const n of [1, 2, 3]) assert.match(lire(`${SRC}livret-${n}/render.py`), /import deux_par_page as D2P/);
  assert.match(lire(`${SRC}README.md`), /Les Histoires sont ouvertes depuis la septième entrée de la page des livrets SPLAT!, sous les six mondes\./);
  assert.match(lire(`${SRC}README.md`), /\*\*Ouvertes à tous le 29\/11\/2026\*\*/);
  // publier.py : les 8 suffixes de render.py → les 8 noms de la page
  const publier = lire(`${SRC}publier.py`);
  const noms = [...publier.matchAll(/^ {4}"(-[\w-]*|)": "(_[\w]*|)",$/gm)].map((m) => m[2]);
  assert.deepEqual(noms, SUFFIXES);
  assert.match(publier, /f"livret_splat_histoires_\{n\}\{publie\}\.pdf"/);
  assert.match(publier, /f"livret-splat-histoires-\{n\}"/);
});

/* ---------- le script de la page, exécuté ---------- */
function element(attrs, extra = {}) {
  const el = {
    attrs: { ...attrs }, hidden: !!extra.hidden, ecoutes: {},
    dataset: { m: attrs["data-m"] },
    classList: { contains: (c) => (el.attrs.class || "").split(" ").includes(c) },
    setAttribute(k, v) { el.attrs[k] = String(v); },
    removeAttribute(k) { delete el.attrs[k]; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    addEventListener(t, f) { el.ecoutes[t] = f; },
    focus() {},
  };
  return el;
}
function jouerLaPage({ cle, hash = "" }) {
  const debut = page.indexOf("(function(){\n  /* Mondes « en préparation » (26/09/2026)");
  assert.ok(debut > 0, "le script des onglets");
  const code = page.slice(debut, page.indexOf("})();", debut) + 5);
  const onglets = [1, 2, 3, 4, 5, 6].map((n) => element({ "data-m": String(n), id: `onglet-${n}` }))
    .concat(element({ "data-m": "h", id: "onglet-h" }));
  const panneaux = [1, 2, 3, 4, 5, 6].map((n) => element({ "data-m": String(n), id: `monde-${n}`, class: "panneau" }, { hidden: n !== 1 }))
    .concat(element({ "data-m": "h", id: "histoires", class: "panneau" }, { hidden: true }));
  const barre = element({ id: "onglets", "data-n": "6" });
  const phrase = { hidden: true, textContent: "" };
  const sansPrepa = (els) => els.filter((e) => !("data-prepa" in e.attrs));
  const document = {
    getElementById: (id) => (id === "onglets" ? barre : id === "prepaPhrase" ? phrase : null),
    querySelectorAll(sel) {
      if (sel === "#onglets a[data-m], .panneau[data-m]") return [...onglets, ...panneaux];
      if (sel === "#onglets a:not([data-prepa]):not([data-grise])") return sansPrepa(onglets);
      if (sel === ".panneau") return panneaux;
      throw new Error(`sélecteur inattendu : ${sel}`);
    },
  };
  const location = { hash };
  const history = { replaceState: (a, b, adresse) => { location.hash = adresse; } };
  const window = { MathsGoSplatEtapes: { cle, mondeCache: () => false }, addEventListener() {} };
  vm.runInNewContext(code, { window, document, location, history, Array, String, parseInt, isNaN });
  return { onglets, panneaux, barre, location, visibles: sansPrepa(onglets).map((e) => e.dataset.m) };
}

test("ouvertes à tous : la carte et le panneau, sans clé, avec ou sans JavaScript", () => {
  // sans JavaScript : ni data-grise, ni aria-disabled, ni tabindex, ni data-prepa, ni « en préparation »
  assert.ok(page.includes(ONGLET), "l'onglet des histoires");
  assert.ok(page.includes(PANNEAU), "le panneau des histoires");
  assert.doesNotMatch(page, /<a [^>]*data-grise|class="bientot"|🚧 en préparation/);
  const onglet = page.slice(page.indexOf('id="onglet-h"') - 60, page.indexOf("</a>", page.indexOf('id="onglet-h"')));
  assert.doesNotMatch(onglet, /aria-disabled|tabindex|data-prepa/);
  // le script n'a plus de cas « histoires » pour la clé ?essai=1
  assert.doesNotMatch(page, /#onglet-h\[data-prepa\]|#histoires\[data-prepa\]/);
  for (const cle of [false, "1", true]) {
    // l'adresse #histoires ouvre le panneau, sans clé comme avec
    let r = jouerLaPage({ cle, hash: "#histoires" });
    assert.deepEqual(r.visibles, ["1", "2", "3", "4", "5", "6", "h"], `clé ${cle}`);
    assert.equal(r.barre.attrs["data-n"], "6", "data-n compte les mondes seulement : deux lignes de 3, puis les histoires");
    assert.equal(r.panneaux[6].hidden, false);
    assert.ok(r.panneaux.slice(0, 6).every((p) => p.hidden), "les mondes se ferment");
    assert.equal(r.onglets[6].attrs["aria-selected"], "true");
    // sans adresse : le monde 1 ouvert, les histoires fermées
    r = jouerLaPage({ cle });
    assert.equal(r.panneaux[0].hidden, false);
    assert.equal(r.panneaux[6].hidden, true);
    // un clic sur un monde, puis sur la carte des histoires
    r.onglets[2].ecoutes.click({ preventDefault() {} });
    assert.equal(r.location.hash, "#monde-3");
    r.onglets[6].ecoutes.click({ preventDefault() {} });
    assert.equal(r.location.hash, "#histoires");
    assert.equal(r.panneaux[6].hidden, false);
    assert.equal(r.panneaux[2].hidden, true);
    // les flèches du clavier : monde 6 → histoires → monde 1
    r.onglets[5].ecoutes.keydown({ key: "ArrowRight", preventDefault() {} });
    assert.equal(r.location.hash, "#histoires");
    r.onglets[6].ecoutes.keydown({ key: "ArrowRight", preventDefault() {} });
    assert.equal(r.location.hash, "#monde-1");
  }
});

test("la note d'impression et la description de la page parlent des histoires", () => {
  assert.ok(page.includes("<p><strong>📚 Les histoires de SPLAT!</strong>&nbsp;: les corrigés reprennent les mêmes problèmes avec deux problèmes par page. Imprimez-les en A4 à 100&nbsp;%, ou en A3 à 100&nbsp;% pour les plier.</p>"));
  assert.match(page, /<meta name="description" content="Les livrets des six mondes SPLAT! et les histoires de SPLAT!, avec leurs PDF à imprimer et leurs corrigés\.">/);
});

/* ---------- les pages d'un PDF ---------- */
function flux(p) {
  const b = readFileSync(new URL(`../${p}`, import.meta.url));
  const out = [b.toString("latin1")];
  let i = 0;
  while ((i = b.indexOf("stream", i)) >= 0) {
    let s = i + 6;
    if (b[s] === 13) s++;
    if (b[s] === 10) s++;
    const e = b.indexOf("endstream", s);
    if (e < 0) break;
    try { out.push(inflateSync(b.subarray(s, e)).toString("latin1")); } catch { /* flux non compressé */ }
    i = e + 9;
  }
  return out;
}
function nombreDePages(p) {
  return (flux(p).join("\n").match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
}

/* ══ Coups de pouce (12/12/2026) : un PDF par partie, la carte SPLAT! cachée sous chaque problème ; le lien est SOUS
   les corrigés de sa partie. Les 8 PDF de chaque livret et leurs liens ne changent pas (test plus haut). ══ */
test("les coups de pouce : un PDF de 6 pages par partie, sous les corrigés", () => {
  const p = panneauHistoires();
  const liens = [...p.matchAll(/<a class="lien-pouce" href="\/outils\/([\w]+\.pdf)" target="_blank" rel="noopener" title="([^"]*)">([^<]*)<\/a>/g)];
  assert.deepEqual(liens.map((m) => m[1]), [1, 2, 3].map((n) => `livret_splat_histoires_${n}_coups_de_pouce.pdf`));
  const PLAGES = { 1: "fiches H1 à H5", 2: "fiches H6 à H10", 3: "fiches H11 à H15" };
  liens.forEach((m, i) => {
    const n = i + 1, f = `outils/${m[1]}`;
    assert.ok(existe(f), f);
    assert.equal(nombreDePages(f), 6, `${f} : la couverture et cinq fiches`);
    assert.ok(taille(f) < 3_000_000, `${f} reste léger`);
    assert.equal(m[3], "💡 Coups de pouce · 6 pages");
    assert.ok(m[2].includes(`partie ${n}`) && m[2].includes(PLAGES[n]) && m[2].endsWith("(PDF, 6 pages)"), m[2]);
    // sous les corrigés de SA partie : après le </details> qui suit le dernier corrigé de la partie
    const corrige = p.indexOf(`livret_splat_histoires_${n}_correction_equations_a_plier.pdf`);
    const fin = p.indexOf("</details>", corrige);
    assert.ok(corrige > 0 && fin > corrige && p.indexOf(m[0]) > fin && p.indexOf(m[0]) < p.indexOf("</article>", fin), `partie ${n}`);
  });
  assert.match(page, /\.liv \.lien-pouce\{[^}]*min-height:44px/);
  assert.match(page, /<p><strong>💡 Coups de pouce<\/strong>&nbsp;: pour les histoires de SPLAT!/);
  for (const f of ["README.md", "tirer.py", "render.py"]) assert.ok(existe(`_sources/livret-splat-histoires/coups-de-pouce/${f}`), f);
});
