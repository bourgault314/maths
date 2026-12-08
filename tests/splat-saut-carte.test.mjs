import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

/* « Carte 3 / 12 » cliquable (08/12/2026). Les douze ronds du « Projeter » de Petit SPLAT! étaient
   bleus et ronds comme les jetons qu'on compte : décision de Gwenaël, on les enlève. Pour garder le
   saut direct à une carte, un clic sur le compteur ouvre la liste des cartes du navigateur — dans
   Petit SPLAT! et dans les deux outils qui montrent la même barre (SPLAT!, SPLAT! — Équations ;
   ÉquaScribe l'a dans son code mais ne la montre jamais, on n'y touche pas). La liste est posée par-dessus le compteur : le texte du compteur, les boutons et le
   code qui les fait marcher ne changent pas ; choisir une carte fait ce que fait ⏭ (réponse cachée). */

const lire = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("Petit SPLAT! : plus aucun rond dans la barre, le compteur ouvre la liste", () => {
  const s = lire("outils/splat_tache_barre.html");
  assert.doesNotMatch(s, /proj-point|projPoints/);
  assert.match(s, /<span class="proj-saut"><span class="proj-compteur" id="projCompteur"><\/span><svg class="sautFleche"/);
  assert.match(s, /<select class="proj-saut-liste" id="projSaut" aria-label="Aller à la carte"[^>]*disabled><\/select><\/span>/);
  // choisir une carte = ⏮ ⏭ (projAller : réponse cachée), et la liste rend la main
  assert.match(s, /saut\.onchange = \(\) => \{ const i = Number\(saut\.value\); saut\.blur\(\); if \(i !== projIdx\) projAller\(i\); \};/);
  // ← → sur la liste fermée : la projection avance, la carte choisie ne change pas
  assert.match(s, /ev\.preventDefault\(\); saut\.blur\(\);\s*if \(ev\.key === 'ArrowLeft'\) projPrecedent\(\); else projSuivant\(\);/);
  assert.match(s, /projSautMaj\(classique\);/);
  // invisible par-dessus, rien quand il n'y a qu'une carte
  assert.match(s, /\.proj-saut-liste \{ position: absolute; inset: 0;[^}]*opacity: 0;/);
  assert.match(s, /\.proj-saut-liste:disabled \{ display: none; \}/);
});

for (const f of ["outils/splat.html", "outils/splat_equations.html"]) {
  test(`${f} : la liste sur le compteur, sans toucher au compteur`, () => {
    const s = lire(f);
    assert.match(s, /<span class="counterSaut"><div class="counter" id="counter">0 carte<\/div><svg class="sautFleche"[^]*?<select class="carteSaut" id="carteSaut" aria-label="Aller à la carte" title="Aller à une carte" disabled><\/select><\/span>/);
    // une seule ligne ajoutée à updateUI, juste après le texte du compteur
    const ui = s.slice(s.indexOf("function updateUI(){"), s.indexOf("function updateUI(){") + 900);
    assert.match(ui, /"0 carte";\n  carteSautMaj\(\);\n/);
    // choisir une carte = ⏭ : idx, réponse cachée, updateUI
    assert.match(s, /if\(Number\.isInteger\(i\) && i >= 0 && i < cards\.length && i !== idx\)\{ idx = i; revealState = 0; updateUI\(\); \}\s*carteSautEl\.blur\(\);/);
    assert.match(s, /\.carteSaut\{position:absolute;inset:0;[^}]*opacity:0;/);
    assert.match(s, /\.carteSaut:disabled\{display:none\}/);
    assert.match(s, /var carteSautEl = document\.getElementById\("carteSaut"\);/);
  });
}

test("SPLAT! : le jeu de l'élève ne peut pas sauter de carte", () => {
  const s = lire("outils/splat.html");
  assert.match(s, /body\.eleve-mode #stageNav\{display:none\}/);
  assert.match(s, /const i = Number\(carteSautEl\.value\);\n    if\(eleveActif\)\{ carteSautEl\.blur\(\); return; \}/);
});
