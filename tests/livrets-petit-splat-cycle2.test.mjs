/* Livrets « Petit SPLAT! · Cycle 2 » (livret 1 et livret 2, 11/12/2026) — sans navigateur.
   Fiches composées carte par carte (?planche=…) : les codes publiés sont FIGÉS pour toujours.
   Les six autres livrets : prouvés identiques au pixel par Cowork le 11/12 (24 PDF, 144 pages). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const existe = (f) => existsSync(new URL(`../${f}`, import.meta.url));
const render = lire("_sources/livret-petit-splat/render.py");
const page = lire("outils/livrets_splat.html");
const PLANCHES = {
  "livret 1, fiche 4": "10ct-3k.10cp-1x.10cp-2.10ct-33.20cp-1q.20ct-87.20ct-2b.20cp-fi",
  "livret 2, fiche 1": "20crg-w.20crg-7t.20crg-9r.20crg-28.20crg-9j.20crg-2o.20crg-1w.20crg-1d",
  "livret 2, fiche 2": "20ctg-78.20ctg-l6.20cpg-2.20cpg-2q.20cpg-22.20ctg-6z.20cpg-2z.20ctg-4l",
  "livret 2, fiche 3": "20dt-5l.20dp-1c9.20dt-1j.20dp-102.20dp-2o.20dt-g6.20dp-bc.20dt-5b",
  "livret 2, fiche 4": "20ct2n-0.20cp2n-3.20ct2n-4.20cp2n-0.20ct2g-22.20ct2g-dc.20ct2g-15.20ct2g-o",
  "livret 2, fiche 5": "20cp2g-19.20ct2g-70.20cp2g-3r.20cp2g-2x.20ct2g-4g.20cp2g-r.20ct2g-i.20cp2g-1v",
  "livret 2, fiche 6": "20cpg-4p.20ct-31.20dt-g3.20cp2g-j.20ct-1u.20dp-7y.20ct2-3e.20cp2g-1t",
};
const GRAINES_L1 = ["2104998", "2204637", "2301184", "2501788", "26002660"];

test("cycle 2 : les planches publiées sont figées dans render.py et dans la page des livrets", () => {
  for (const [nom, pl] of Object.entries(PLANCHES)) {
    assert.ok(render.includes(`planche="${pl}"`), `render.py : ${nom}`);
    assert.ok(page.includes(`planche=${pl}`), `page des livrets (projeter) : ${nom}`);
  }
  for (const g of GRAINES_L1) assert.ok(render.includes(`graine="${g}"`), `graine ${g}`);
});

test("cycle 2 : la bande « espace sous le schéma » aux fiches 4, 5 et 6 du livret 2 (plusieurs taches)", () => {
  const debut = render.indexOf("FICHES_CYCLE2_L2 = [");
  const l2 = render.slice(debut, render.indexOf("\n]\n", debut));
  assert.equal((l2.match(/espace=True/g) || []).length, 3);
  for (const n of [4, 5, 6]) assert.match(l2, new RegExp(`dict\\(n=${n}, [^\\n]*espace=True`));
  for (const n of [4, 5, 6]) assert.ok(page.includes(`planche=${PLANCHES[`livret 2, fiche ${n}`]}&amp;espace=1`), `projeter fiche ${n}`);
  for (const n of [1, 2, 3]) assert.ok(!page.includes(`planche=${PLANCHES[`livret 2, fiche ${n}`]}&amp;espace=1`), `pas de bande fiche ${n}`);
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
