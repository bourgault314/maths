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
  for (const id of ["projCartePrec", "projCarteSuiv", "projPrec", "projSuiv", "projPleinEcran", "projSaut"]) assert.ok(bloc.includes(`id="${id}"`), id);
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
  const css = petit.slice(debut, fin).replace(/\/\*[\s\S]*?\*\//g, "").replace(/@(?:supports|media|container)[^{]*\{/g, "");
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

/* « Résoudre » dans « Projeter » (07/12/2026). Demande de Gwenaël : comme au monde 2, ouvrir la
   carte dans ÉquaBarre. Mais l'inconnue n'est pas toujours la tache : dans « Dessiner les jetons »,
   un tirage sur deux donne le nombre de la tache et fait chercher les jetons visibles. Choix de
   Gwenaël : visible tout le temps. Sa place : d'abord dans la barre du haut (07/12) ; depuis le lot A-bis
   de Petit SPLAT! cycle 2 (10/12/2026), à GAUCHE DU SCHÉMA EN BARRES, centré entre ses deux lignes — en
   haut, il tombait juste au-dessus de la petite case du total. Cadre étroit : sous le schéma, centré. */
function fonctionsResoudre() {
  const debut = petit.indexOf("const PROJ_EQUABARRE_URL");
  const fin = petit.indexOf("function projResoudre()");
  assert.ok(debut > 0 && fin > debut, "fonctions de « Résoudre » trouvées");
  return new Function(`${petit.slice(debut, fin)}; return { projEquabarreDonnees, projEquabarreAdresse };`)();
}

test("« Résoudre » : à gauche du schéma en barres (lot A-bis), plus dans la barre du haut", () => {
  const barre = petit.slice(petit.indexOf("function renderProjeter"), petit.indexOf("function projAfficher"));
  assert.doesNotMatch(barre, /projResoudre"/, "plus de « Résoudre » dans la barre du haut (au-dessus du total)");
  assert.match(barre, /`<div class="proj-groupe">` \+\s*`<button type="button" class="proj-btn" id="projPrec"/);
  // dessiné avec la carte, dans la ligne du schéma, AVANT le schéma (à sa gauche, et dans l'ordre du clavier)
  const carte = petit.slice(petit.indexOf("function projCarteHtml"), petit.indexOf("function projSautMaj"));
  assert.match(carte, /`<div class="proj-ligne-schema">` \+\s*`<button type="button" class="proj-btn proj-resoudre" id="projResoudre"[^>]*>Résoudre<\/button>` \+\s*`<div class="diagram-container proj-schema">/);
  // un clic dessus ouvre ÉquaBarre et ne dévoile rien ; pas de condition sur projRevele : visible avant comme après
  assert.match(barre, /if \(ev\.target\.closest\('#projResoudre'\)\) \{ projResoudre\(\); return; \}\s*if \(ev\.target\.closest\('\.proj-carte, \.proj-schema'\)\) projBasculer\(\);/);
  assert.match(petit, /window\.open\(projEquabarreAdresse\(item\), '_blank', 'noopener'\)/);
  // cadre large : trois colonnes, le schéma au milieu, le bouton contre lui à gauche, centré sur ses deux lignes
  const css = petit.slice(petit.indexOf("/* ===== « Projeter » : une carte à la fois (06/12/2026) ====="), petit.indexOf("/* ===== Appareil tactile"));
  assert.match(css, /\.proj-ligne-schema \{[^}]*display: grid;[^}]*align-items: center;/);
  assert.match(css, /@container \(min-aspect-ratio: 5\/4\) and \(min-width: 600px\) \{\s*\.proj-ligne-schema \{ grid-template-columns: minmax\(0, 1fr\) auto minmax\(0, 1fr\); \}\s*\.proj-ligne-schema \.proj-schema \{ grid-column: 2; \}\s*\.proj-ligne-schema \.proj-resoudre \{ grid-column: 1; grid-row: 1; justify-self: end;/);
  // la place du bouton est gardée des deux côtés (la carte reste centrée) ; cadre étroit : sous le schéma
  assert.match(css, /--h: min\(64cqh, 64cqw, \(100cqw - 2 \* var\(--proj-place-cote\)\) \/ 1\.5\)/);
  assert.match(css, /--h: min\(64cqh, 64cqw, \(100cqh - var\(--proj-place-bas\)\) \/ 1\.5\)/);
});

test("« Résoudre » : l'inconnue est ce que l'on cherche (la tache, ou les jetons à dessiner)", () => {
  const { projEquabarreDonnees, projEquabarreAdresse } = fonctionsResoudre();
  // Compléter le schéma : 18 = 14 + tache (la carte de la capture de Gwenaël)
  const a = projEquabarreDonnees({ mode: "find_hidden", clueGiven: "visible", total: 18, visible: 14, hiddenPerSplat: 4, numSplats: 1 });
  assert.deepEqual(a.top, [{ type: "number", value: 18 }]);
  assert.deepEqual(a.bottom, [{ type: "number", value: 14 }, { type: "x" }]);
  assert.equal(a.unknownDisplay, "splat");
  assert.equal(a.x, 4);
  // le tirage « clueGiven » ne compte pas dans « Compléter le schéma »
  assert.deepEqual(projEquabarreDonnees({ mode: "find_hidden", clueGiven: "hidden", total: 18, visible: 14, hiddenPerSplat: 4, numSplats: 1 }).bottom, a.bottom);
  // trois taches, jetons visibles donnés : une case tache par tache
  const b = projEquabarreDonnees({ mode: "construct", clueGiven: "visible", total: 17, visible: 5, hiddenPerSplat: 4, numSplats: 3 });
  assert.deepEqual(b.bottom, [{ type: "number", value: 5 }, { type: "x" }, { type: "x" }, { type: "x" }]);
  assert.equal(b.unknownDisplay, "splat");
  assert.equal(b.x, 4);
  // Dessiner les jetons, tache donnée : on cherche les jetons visibles → « ? » à gauche, la tache écrite
  const c = projEquabarreDonnees({ mode: "construct", clueGiven: "hidden", total: 17, visible: 5, hiddenPerSplat: 4, numSplats: 3 });
  assert.deepEqual(c.bottom, [{ type: "x" }, { type: "number", value: 4 }, { type: "number", value: 4 }, { type: "number", value: 4 }]);
  assert.equal(c.unknownDisplay, "question");
  assert.equal(c.x, 5);
  // tache donnée, aucun jeton visible : la seule barre qui ait une inconnue (celle de la tache)
  const d = projEquabarreDonnees({ mode: "construct", clueGiven: "hidden", total: 8, visible: 0, hiddenPerSplat: 4, numSplats: 2 });
  assert.deepEqual(d.bottom, [{ type: "x" }, { type: "x" }]);
  assert.equal(d.x, 4);
  // toujours la convention d'ÉquaBarre import (bas = haut) et une adresse que la page sait lire
  for (const p of [a, b, c, d]) assert.equal(p.lhsSide, "bottom");
  const adresse = projEquabarreAdresse({ mode: "construct", clueGiven: "hidden", total: 17, visible: 5, hiddenPerSplat: 4, numSplats: 3 });
  assert.match(adresse, /^\.\/equabarre\.html#data=[A-Za-z0-9_-]+$/);
  const lu = JSON.parse(Buffer.from(adresse.split("#data=")[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
  assert.deepEqual(lu, c);
});
