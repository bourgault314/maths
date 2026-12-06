import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

/* « Projeter » du monde 1 de SPLAT! (Petit SPLAT!, 06/12/2026). Une collègue de cycle 2 donnait la
   fiche aux élèves et voulait projeter les cartes une à une : le monde 1 n'avait pas de « Projeter »,
   seulement « Jeu de l'élève », qui reprend la série en cours (impossible de revenir à la carte 1).
   Décision de Gwenaël : « Projeter » comme au monde 2 — une carte en grand, ⏮ ⏭ ◀ ▶, les points
   du haut cliquables, un clic dévoile la réponse, plein écran, rien d'enregistré, les cartes de la
   fiche dans le même ordre. Le parcours élève ne change pas (ni « suivant » ni points cliquables :
   les élèves du QR « je rejoue en ligne » y arrivent). Et ⏮ ⏭ sont dessinés : le caractère de la
   police plaçait la pointe des triangles à côté du milieu de la barre. */

const lire = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const univers = lire("outils/splat_univers.html");
const petit = lire("outils/splat_tache_barre.html");

test("carte des mondes : chaque étape du monde 1 se projette, avec les cartes de sa fiche", () => {
  const m1 = univers.slice(univers.indexOf('{cls:"m1",idp:"e0"'), univers.indexOf('{cls:"m2",idp:"e1"'));
  const etapes = [...m1.matchAll(/jp:PS\+"\?([^"]+)",\n\s+j:PS\+"\?([^"]+)",\n\s+f:PS\+"\?([^"]+)"/g)];
  assert.equal(etapes.length, 6, "six étapes, chacune avec jp, j et f");
  for (const [, jp, j, f] of etapes) {
    // la projection : la fiche, support=projeter, rien d'autre (ni parcours, ni impression)
    assert.equal(jp, f.replace("support=print", "support=projeter"));
    assert.doesNotMatch(jp, /parcours=|eleve/);
    // le jeu de l'élève ne change pas : mêmes cartes, avec son parcours
    assert.equal(j.replace(/&parcours=m1e\d$/, ""), f.replace("support=print", "support=eleve"));
  }
  // les graines des six fiches du livret Petit SPLAT!
  assert.deepEqual(etapes.map((e) => e[1].match(/seed=(\d+)/)[1]), ["201490", "203592", "211295", "347458", "305618", "458563"]);
});

test("Petit SPLAT! : un support « Projeter » à côté des trois autres", () => {
  assert.match(petit, /<option value="print" selected>📄 Fiche \(Impression PDF\)<\/option>\s*<option value="tbi">💻 Interactif : clic pour révéler<\/option>\s*<option value="projeter">📽️ Projeter : une carte à la fois<\/option>\s*<option value="eleve">🎮 Parcours élève : je réponds<\/option>/);
  assert.match(petit, /isProjeter = supportChoice === 'projeter';/);
  assert.match(petit, /if \(isTBI \|\| isEleve \|\| isProjeter\) \{\s*printSection\.style\.display = 'none';/);
  assert.match(petit, /if \(isEleve\) \{ renderEleve\(main\); return; \}\s*if \(isProjeter\) \{ renderProjeter\(main\); return; \}/);
  // nouvelles cartes : la projection repart de la carte 1
  assert.match(petit, /projIdx = 0; projRevele = false;/);
});

test("« Projeter » n'enregistre rien et ne touche pas au parcours élève", () => {
  const bloc = petit.slice(petit.indexOf("/* ===== « Projeter » : une carte à la fois, pour la classe"), petit.indexOf("window.onload = () => {"));
  assert.ok(bloc.length > 3000, "bloc trouvé");
  assert.doesNotMatch(bloc, /localStorage|sessionStorage|eleveSauver|eleveSuivi\(|eleveEnregistrer|enregistrerSerie|parcoursId/);
  // le bouton plein du monde 2 et ses mots
  for (const id of ["projCartePrec", "projCarteSuiv", "projPrec", "projSuiv", "projPleinEcran", "projPoints"]) assert.ok(bloc.includes(`id="${id}"`), id);
  assert.match(bloc, /title="Carte précédente" aria-label="Carte précédente"/);
  assert.match(bloc, /title="Étape précédente \/ carte précédente"/);
  // ▶ : la réponse d'abord, puis la carte suivante ; ◀ : l'inverse
  assert.match(bloc, /if \(!projRevele\) \{ projRevele = true; projMajBarre\(\); return; \}\s*if \(projIdx < state\.length - 1\) projAller\(projIdx \+ 1\);/);
  assert.match(bloc, /if \(projRevele\) \{ projRevele = false; projMajBarre\(\); return; \}\s*if \(projIdx > 0\) \{ projIdx--; projRevele = true; projAfficher\(\); \}/);
  // les cartes sont celles de la fiche (state), dessinées par le même générateur
  assert.match(bloc, /const item = state\[projIdx\];/);
  assert.match(bloc, /getSplatSvg\(item, true, estConstruct, true\)/);
  // le clavier ne vole pas les touches des réglages
  assert.match(bloc, /if \(tag === 'input' \|\| tag === 'select' \|\| tag === 'textarea'/);
  // le parcours élève n'a toujours ni bouton suivant libre ni points cliquables
  const eleve = petit.slice(petit.indexOf("function elevePastillesHtml"), petit.indexOf("/* ===== Pavé de chiffres"));
  assert.match(eleve, /out \+= `<i class="\$\{cls\}"><\/i>`;/);
  assert.doesNotMatch(eleve, /<button/);
});

test("le CSS de « Projeter » ne vise que la projection, et reste avant le bloc tactile", () => {
  const debut = petit.indexOf("/* ===== « Projeter » : une carte à la fois (06/12/2026) =====");
  const fin = petit.indexOf("/* ===== Appareil tactile : le pavé de chiffres de la page");
  assert.ok(debut > 0 && fin > debut);
  const css = petit.slice(debut, fin).replace(/\/\*[\s\S]*?\*\//g, "").replace(/@(?:supports|media)[^{]*\{/g, "");
  const selecteurs = [...css.matchAll(/([^{};@]+)\{/g)].map((m) => m[1].trim()).filter((s) => s && !s.startsWith("@") && !/^\(/.test(s));
  assert.ok(selecteurs.length > 30, `${selecteurs.length} règles`);
  for (const s of selecteurs) {
    for (const part of s.split(",")) assert.match(part.trim(), /^(body\.projeter-mode|\.proj-)/, `règle hors projection : ${s}`);
  }
});

test("⏮ ⏭ dessinés : la pointe des triangles au milieu de la barre, dans les trois outils", () => {
  const PREC = '<svg class="icoSaut" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="2.6" height="14" rx=".6"/><path d="M13 5v14l-7-7z"/><path d="M21 5v14l-7-7z"/></svg>';
  const SUIV = '<svg class="icoSaut" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5v14l7-7z"/><path d="M11 5v14l7-7z"/><rect x="18.4" y="5" width="2.6" height="14" rx=".6"/></svg>';
  // barre de y=5 à y=19 : milieu 12 ; chaque triangle va de y=5 à y=19 et sa pointe est à y=5+7=12
  for (const f of ["outils/splat.html", "outils/splat_equations.html", "outils/splat_tache_barre.html"]) {
    const s = lire(f);
    assert.ok(s.includes(`aria-label="Carte précédente"${f.endsWith("equations.html") ? ' style="display:none"' : ""}>${PREC}</button>`), `${f} : ⏮`);
    assert.ok(s.includes(`aria-label="Carte suivante"${f.endsWith("equations.html") ? ' style="display:none"' : ""}>${SUIV}</button>`), `${f} : ⏭`);
    assert.doesNotMatch(s, />⏮<\/button>|>⏭<\/button>/, `${f} : plus de caractère ⏮ ⏭ dans un bouton`);
    assert.match(s, /\.icoSaut ?\{[^}]*fill: ?currentColor/);
  }
});
