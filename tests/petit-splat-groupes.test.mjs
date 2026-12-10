/* Petit SPLAT! cycle 2, lot B (10/12/2026) — « Jetons : en vrac / groupés par 5 / mélange » et le
   dévoilement rangé : ce qui se vérifie sans navigateur. Le comportement (tirage, dessin des groupes,
   bande, dévoilement, adresse) est contrôlé au navigateur par tests/petit-splat-groupes-regression.cjs,
   et l'identité des cartes d'aujourd'hui par tests/petit-splat-identite-regression.cjs
   (node scripts/verifier-navigateur.mjs --appli petit-splat). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../outils/splat_tache_barre.html", import.meta.url), "utf8");
const bloc = (debut, fin) => { const i = html.indexOf(debut); assert.ok(i >= 0, debut); return html.slice(i, html.indexOf(fin, i)); };

test("« Jetons » : trois choix, « en vrac » par défaut, juste sous « On cherche », caché hors classique", () => {
  const ch = html.indexOf('id="chercheControl"'), gr = html.indexOf('id="groupesControl"'), graine = html.indexOf('class="section seed-section"');
  assert.ok(ch > 0 && gr > ch && gr < graine);
  const sel = bloc('<select id="groupesMode"', "</select>");
  assert.deepEqual([...sel.matchAll(/<option value="([a-z0-9]+)"/g)].map((m) => m[1]), ["vrac", "5", "melange"]);
  assert.match(sel, /value="vrac" selected/);
  for (const t of ["en vrac", "groupés par 5", "mélange"]) assert.ok(sel.includes(`>${t}</option>`), t);
  assert.match(html, /show\('groupesControl', isClassic\);/);
  assert.match(html, /groupes: "Jetons", groupes_vrac: "en vrac", groupes_5: "groupés par 5", groupes_melange: "mélange"/);
});

test("le tirage n'est pas touché : marque posée après coup, mélange sur un hasard À PART", () => {
  const f = bloc("function appliquerGroupes()", "\n}\n");
  assert.match(f, /mulberry32\(hashSeed\(activeSeed \+ '\|groupes'\)\)/);
  assert.ok(!/\brand\(\)/.test(f), "appliquerGroupes ne doit pas prendre dans le tirage principal");
  /* un tirage par carte, quelle qu'elle soit, AVANT de regarder la carte */
  assert.match(f, /const groupe = mode === 'melange' \? r\(\) < 0\.5 : true;\n\s+if \(groupe && c\.mode === 'find_hidden' && c\.visible > 0\) c\.groupes5 = true;/);
  assert.match(html, /appliquerOnCherche\(\);\n  appliquerGroupes\(\);/);
  /* aucun hasard dans la table de dessin des groupes */
  const dessin = bloc("function placerGroupesPar5(", "\nconst jetonsGroupesMemo");
  assert.ok(!/rand\(\)|Math\.random/.test(dessin));
});

test("l'adresse : groupes= lu (sans entrer dans la liste d'avant), écrit seulement hors « en vrac » (lien, QR, empreinte)", () => {
  assert.match(html, /setSelectValue\('groupesMode', params\.get\('groupes'\)\);/);
  assert.match(html, /if \(getGroupesMode\(\) !== 'vrac'\) params\.set\('groupes', getGroupesMode\(\)\);/);
  assert.match(html, /if \(groupes && \['5', 'melange'\]\.includes\(groupes\.value\)\) params\.set\('groupes', groupes\.value\);/);
  assert.match(html, /\['5', 'melange'\]\.includes\(val\('groupesMode'\)\) \? '\|groupes' \+ val\('groupesMode'\) : ''/);
});

test("dessin : jetons visibles groupés sur une carte marquée, dévoilement rangé (classique seulement)", () => {
  assert.match(html, /for\(let p of jetonsVisiblesDessin\(item\)\) \{/);
  assert.match(html, /for\(let p of jetonsCachesDevoiles\(item\)\) \{/);
  assert.match(bloc("function jetonsCachesDevoiles(", "\n}\n"), /if \(item\.kind \|\| !item\.hiddenDots/);
  /* la bande pose elle-même ses groupes : la vue ne les regroupe pas une seconde fois */
  assert.match(html, /hiddenDots: d\.hiddenDots, groupes5: false \};/);
});
