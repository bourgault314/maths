/* Livrets « Petit SPLAT! · Cycle 2 » (livret 1 et livret 2, 11/12/2026) — sans navigateur.
   Fiches composées carte par carte (?planche=…) : les codes publiés sont FIGÉS pour toujours.
   12/12/2026 : 9 cartes par fiche. Les six autres livrets : prouvés identiques au pixel par Cowork
   le 11/12 puis le 12/12 (24 PDF, 144 pages). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const existe = (f) => existsSync(new URL(`../${f}`, import.meta.url));
const render = lire("_sources/livret-petit-splat/render.py");
const page = lire("outils/livrets_splat.html");
// 12/12/2026 : 9 cartes par fiche (3 rangées de 3) — liste validée par Gwenaël (9-cartes\cartes-9-cartes.txt)
const PLANCHES = {
  "livret 1, fiche 2": "10ct-1p.10ct-b.10ct-2n.10ct-31.10ct-v.10ct-3.10ct-1s.10ct-w.10ct-19",
  "livret 1, fiche 3": "10cp-2t.10cp-6.10cp-p.10cp-0.10cp-z.10cp-1t.10cp-2j.10cp-1.10cp-6v",
  "livret 1, fiche 4": "10ct-3k.10cp-1x.10ct-33.20cp-1q.20ct-87.20cp-2v.20cp-fi.20ct-2b.20ct-7y",
  "livret 1, fiche 5": "20dt-82.20dt-h.20dp-8n.20dp-9y.20dp-iv.20dt-y.20dt-5s.20dp-9.20dp-b1",
  "livret 1, fiche 6": "20dp-73.20cp-10.20dt-q.20ct-3.20cp-4c.20dp-xb.20dt-z.20ct-sb.20cp-15",
  "livret 2, fiche 1": "20crg-w.20crg-7t.20crg-9r.20crg-28.20crg-9j.20crg-2o.20crg-1w.20crg-1d.20crg-4b",
  "livret 2, fiche 2": "20ctg-1g.20ctg-78.20ctg-l6.20cpg-2.20cpg-2q.20cpg-22.20ctg-6z.20cpg-2z.20ctg-4l",
  "livret 2, fiche 3": "20dt-5l.20dp-1c9.20dt-1j.20dp-102.20dp-2o.20dt-g6.20dp-bc.20dt-5b.20dp-hi",
  "livret 2, fiche 4": "20ct2n-0.20cp2n-3.20ct2n-4.20cp2n-0.20ct2n-3.20cp2n-4.20ct2g-22.20ct2g-15.20ct2g-o",
  "livret 2, fiche 5": "20cp2g-19.20ct2g-70.20cp2g-3r.20cp2g-2x.20ct2g-4g.20cp2g-r.20ct2g-i.20cp2g-1v.20cp2g-6",
  "livret 2, fiche 6": "20cpg-4p.20ct-31.20dt-g3.20cp2g-j.20ct-1u.20dp-7y.20ct2-3e.20cp2g-1t.20cp2n-b",
};
const FICHE1 = "problem=classic&target=10&splats=1&exercise=find_hidden&seed=2104998&grid=3x3&cherche=rien";

test("cycle 2 : 9 cartes par fiche — les planches figées dans render.py et dans la page des livrets", () => {
  for (const [nom, pl] of Object.entries(PLANCHES)) {
    assert.equal(pl.split(".").length, 9, `${nom} : 9 cartes`);
    assert.ok(render.includes(`planche="${pl}"`), `render.py : ${nom}`);
    assert.ok(page.includes(`planche=${pl}"`), `page des livrets (projeter) : ${nom}`);
  }
  // fiche 1 du livret 1 : sa graine, en 3 x 3 (les 8 premières cartes ne bougent pas, la 9e est celle de la graine)
  assert.match(render, /dict\(n=1, t="Tout se voit",\s+target=10, splats="1", ex="find_hidden", cherche="rien",\s+grid="3x3", graine="2104998"\),/);
  assert.ok(page.includes(`?support=projeter&amp;${FICHE1.replaceAll("&", "&amp;")}"`), "projeter fiche 1 du livret 1");
  // plus aucune grille de 8 dans les deux livrets ni dans leurs liens
  const c2 = render.slice(render.indexOf("FICHES_CYCLE2 = ["), render.indexOf("def lien_jeu("));
  assert.doesNotMatch(c2, /grid="2x4"/);
  // l'outil lit toujours les planches de 8 cartes : les QR des livrets déjà imprimés restent valables
  assert.match(lire("outils/splat_tache_barre.html"), /const PLANCHE_GRILLES = \{ 8: '2x4', 9: '3x3', 12: '3x4' \};/);
});

test("cycle 2 : la bande « espace sous le schéma » aux fiches 4, 5 et 6 du livret 2, sur la FEUILLE seulement", () => {
  const debut = render.indexOf("FICHES_CYCLE2_L2 = [");
  const l2 = render.slice(debut, render.indexOf("\n]\n", debut));
  assert.equal((l2.match(/espace=True/g) || []).length, 3);
  for (const n of [4, 5, 6]) assert.match(l2, new RegExp(`dict\\(n=${n}, [^\\n]*espace=True`));
  // la feuille porte espace=1, le QR et le lien « Projeter » non (contenu(niv, f, jeu=True)) : à 9 cartes, la
  // feuille garde le dessin d'origine, et espace=1 ferait refaire le dessin à l'écran de l'élève
  assert.match(render, /return f"&planche=\{f\['planche'\]\}" \+ \("&espace=1" if f\.get\("espace"\) and not jeu else ""\)/);
  assert.match(render, /\+ contenu\(niv, f, jeu=True\)\n\s*# le livret cycle 2 n'a pas de monde/, "le QR");
  assert.match(render, /return "\/splat\/petit\/\?support=projeter" \+ contenu\(niv, f, jeu=True\)/, "le lien « Projeter »");
  const c2 = page.slice(page.indexOf('<div class="serie" data-serie="cycle2">'), page.indexOf('<p class="aparte">', page.indexOf('data-serie="cycle2">')));
  assert.doesNotMatch(c2, /espace=1/, "aucun lien « Projeter » du cycle 2 ne porte espace=1");
});

test("cycle 2 : les 8 PDF, les vignettes et la 3e série « Cycle 2 » du monde 1", () => {
  for (const s of ["livret_petit_splat_cycle2", "livret_petit_splat_cycle2_livret2"])
    for (const suf of ["", "_a_plier", "_correction", "_correction_a_plier"]) {
      assert.ok(existe(`outils/${s}${suf}.pdf`), `${s}${suf}.pdf`);
      assert.ok(page.includes(`href="/outils/${s}${suf}.pdf"`), `lien ${s}${suf}.pdf`);
    }
  for (const img of ["livret-petit-splat-cycle2", "livret-petit-splat-cycle2-livret2"])
    for (const e of ["png", "webp"]) assert.ok(existe(`assets/img/thumbnails/splat/${img}.${e}`), `${img}.${e}`);
  assert.match(page, /<button type="button" data-serie="schema" aria-pressed="false">Je fais le schéma en barres<\/button>\s*<button type="button" data-serie="cycle2" aria-pressed="false">Cycle 2<\/button>/);
  const c2 = page.slice(page.indexOf('<div class="serie" data-serie="cycle2">'), page.indexOf('<p class="aparte">', page.indexOf('data-serie="cycle2">')));
  assert.equal((c2.match(/<article class="liv">/g) || []).length, 2);
  assert.equal((c2.match(/class="lien-prof num" href="\/splat\/petit\/\?support=projeter/g) || []).length, 12);
  // pas de parcours dans les livrets cycle 2 (ils n'ont pas de monde sur la carte des mondes)
  assert.ok(!/support=projeter[^"]*parcours=/.test(c2));
});

test("cycle 2 : les QR des deux livrets existent (22 images)", () => {
  for (const d of ["cycle2", "cycle2-livret2"])
    for (const f of ["fiche1", "fiche2", "fiche3", "fiche4", "fiche5", "fiche6", "niveau-1", "niveau-2", "niveau-3", "niveau-4", "univers"])
      assert.ok(existe(`_sources/livret-petit-splat/qr/${d}/${f}.png`), `${d}/${f}.png`);
});
