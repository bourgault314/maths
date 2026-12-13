/* Petit SPLAT! cycle 2, lot A (09/12/2026) — « 10 (Petits) » et le menu « On cherche » : ce qui se
   vérifie sans navigateur. Le comportement (fiche, jeu, projection, tirage) est contrôlé au navigateur
   par tests/petit-splat-on-cherche-regression.cjs, et l'identité des cartes d'aujourd'hui par
   tests/petit-splat-identite-regression.cjs (node scripts/verifier-navigateur.mjs --appli petit-splat). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../outils/splat_tache_barre.html", import.meta.url), "utf8");
const bloc = (debut, fin) => { const i = html.indexOf(debut); assert.ok(i >= 0, debut); return html.slice(i, html.indexOf(fin, i)); };

test("Cible max : « 10 (Petits) » en tête, 20 reste le choix de départ", () => {
  const sel = bloc('<select id="targetVal"', "</select>");
  const options = [...sel.matchAll(/<option value="(\d+)"([^>]*)>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(options.map((o) => o[0]), ["10", "20", "30", "50", "100"]);
  assert.match(sel, /<option value="10">10 \(Petits\)<\/option>/);
  assert.match(options[1][1], /selected/);
  assert.ok(!/selected/.test(options[0][1]));
});

test("« On cherche » : quatre choix, « une partie » par défaut, juste sous « Exercice », caché hors classique", () => {
  const ex = html.indexOf('id="exerciseControl"'), ch = html.indexOf('id="chercheControl"'), graine = html.indexOf('class="section seed-section"');
  assert.ok(ex > 0 && ch > ex && ch < graine);
  const sel = bloc('<select id="chercheMode"', "</select>");
  assert.deepEqual([...sel.matchAll(/<option value="([a-z]+)"/g)].map((m) => m[1]), ["partie", "tout", "melange", "rien"]);
  assert.match(sel, /value="partie" selected/);
  for (const t of ["une partie", "le tout", "une partie ou le tout", "les trois nombres · jusqu’à 20"]) assert.ok(sel.includes(`>${t}</option>`), t);
  assert.match(html, /show\('chercheControl', isClassic\);/);
  assert.match(html, /cherche: "On cherche", cherche_partie: "une partie", cherche_tout: "le tout", cherche_melange: "une partie ou le tout", cherche_rien: "les trois nombres · jusqu’à 20"/);
  // l'Exercice ne change pas
  assert.deepEqual([...bloc('<select id="gameMode"', "</select>").matchAll(/<option value="([a-z_]+)"/g)].map((m) => m[1]), ["find_hidden", "construct", "mix"]);
});

test("l'adresse : cherche= lu, écrit seulement hors « une partie » (lien, QR, empreinte de la série)", () => {
  assert.match(html, /'splats', 'exercise', 'cherche', 'level',/);
  assert.match(html, /setSelectValue\('chercheMode', params\.get\('cherche'\)\);/);
  assert.match(html, /if \(getChercheMode\(\) !== 'partie'\) params\.set\('cherche', getChercheMode\(\)\);/);
  assert.match(html, /if \(cherche && \['tout', 'melange', 'rien'\]\.includes\(cherche\.value\)\) params\.set\('cherche', cherche\.value\);/);
  assert.match(html, /\+ \(getProblemType\(\) === 'classic' && \['tout', 'melange', 'rien'\]\.includes\(val\('chercheMode'\)\) \? '\|cherche' \+ val\('chercheMode'\) : ''\)/);
  assert.match(html, /return el && getProblemType\(\) === 'classic' && \['tout', 'melange', 'rien'\]\.includes\(el\.value\) \? el\.value : 'partie';/);
});

test("le tirage ne change pas : createItem ignore « On cherche », le mélange tire sur un hasard à part", () => {
  const ci = bloc("function createItem(mode, maxTarget, splatMode) {", "\nfunction generateHiddenDots");
  assert.doesNotMatch(ci, /cherche/);
  const ap = bloc("function appliquerOnCherche() {", "\n}\n");
  assert.match(ap, /if \(mode === 'partie'\) return;/);
  assert.match(ap, /mulberry32\(hashSeed\(activeSeed \+ '\|cherche'\)\)/);
  assert.doesNotMatch(ap, /\brand\(\)/, "jamais le hasard principal");
  const sg = bloc("function startGen() {", "\nfunction ");
  assert.ok(sg.indexOf("appliquerOnCherche();") > sg.indexOf("'|sansjetons'"), "après ?sansjetons, à la fin du tirage");
});

test("les choix de Gwenaël du 09/12 : cases vides, tache claire, pas de « ? »", () => {
  assert.match(html, /\.splat-path\.tache-claire \{ opacity: 0\.15; \}/);
  assert.doesNotMatch(html, /badge-q|badge-tout/);
  assert.match(html, /if \(\(chercheTout\(item\) \|\| toutSeVoit\(item\)\) && !isCorrectionPage\) displayBadge = isTBI \? `<span class="hidden-val">\$\{item\.total\}<\/span>` : '';/);
  assert.match(html, /const badge = estConstruct \|\| tout \|\| toutSeVoit\(item\)\n/);
  // + le corrigé imprimé (13/12/2026, choix de Gwenaël) : tache claire aussi, jetons cachés visibles
  assert.match(html, /if \(\(hideDiagram && !isTBI && chercheTout\(item\)\) \|\| \(isCorrectionPage && !isTBI\)\) \{\s*const vue = Object\.assign\(\{\}, item, \{ tacheClaire: true \}\);/);
  assert.match(html, /const claire = toutSeVoit\(item\) \|\| !!item\.tacheClaire;/);
  assert.doesNotMatch(html, /nombre-tache|nombreSurTache/);
  // correctif A2 (10/12) : jetons rangés sous la tache transparente, sans tirage, même taille
  const rg = bloc("function jetonsCachesRanges(item) {", "\n}\n");
  assert.doesNotMatch(rg, /\brand\(\)|Math\.random/);
  assert.match(html, /if \(claire && item\.hiddenPerSplat > 0\) \{\s*for \(let p of jetonsCachesRanges\(item\)\)/);
  assert.match(html, /if \(toutSeVoit\(eleveItemCourant\)\) msg\.textContent = eleveCarteFautee \? 'Juste !' : 'Bravo, du premier coup !';/);
});

test("les textes validés le 09/12 (fiche et jeu)", () => {
  for (const t of [
    "compte les jetons autour ${tacheS},",
    "complète le schéma\\u00a0: trouve combien il y a de jetons en tout.",
    "dessine les jetons autour ${tacheS},",
    "trouve ce qui manque\\u00a0: les jetons cachés, ou le total.",
    "'Compte les jetons et trouve combien il y en a en tout, puis Valider.'",
    "'Tout se voit\\u00a0: compte les jetons et complète le schéma, puis Valider.'",
    "return eleveConsigneJetons().replace('complète le schéma', 'trouve le total');",
  ]) assert.ok(html.includes(t), t);
});
