// Lot « toutes les ceintures » (30/12/2026, planche validée par Gwenaël) : dans
// « Où en est chacun », la première vue montre une barre par ceinture.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../_serveur/public/prof/index.php", import.meta.url), "utf8");
function fonction(nom) {
  const debut = page.indexOf(`  function ${nom}(`);
  assert.ok(debut > 0, `la page définit ${nom}()`);
  return page.slice(debut, page.indexOf("\n  }\n", debut) + 4);
}

// Un petit document : assez pour poser un tableau.
function noeud(balise, classe = "", texte) {
  const n = {balise, className: classe, enfants: [], attributs: {}, style: {}, gestes: {},
    append(...x) { n.enfants.push(...x); }, setAttribute(k, v) { n.attributs[k] = v; }, addEventListener(k, f) { n.gestes[k] = f; }};
  if (texte !== undefined) n.enfants.push({texte: String(texte)});
  return n;
}
const texteDe = n => (n.texte !== undefined ? n.texte : n.enfants.map(texteDe).join(""));
const tous = (n, balise) => (n.enfants || []).flatMap(e => [...(e.balise === balise ? [e] : []), ...tous(e, balise)]);

const cases = (module, combien) => Array.from({length: combien}, (_, i) => ({cle: `${module}-${i + 1}`}));
const PLAN = [{etage: 1, total: 3, lignes: [{cases: cases("A1", 2)}, {cases: cases("M1", 1)}]}, {etage: 2, total: 4, lignes: [{cases: cases("A2", 4)}]}];

function dresser(eleves) {
  const ouvertes = [];
  const f = new Function("document", "el", "CLASSES_ETAGES", "lienFiche", "gagneeGrille", "etoileDe", "nomAffiche", "nomPalierCalcul",
    `${fonction("tableDesCeintures")}\nreturn tableDesCeintures;`)(
    {createElement: b => noeud(b), createTextNode: t => ({texte: t})}, noeud, {1: "CP", 2: "CE1"}, e => noeud("a", "", e.nom),
    etat => etat === "tenu" || etat === "gagnee" || etat === "rate", (lu, cle) => ({etat: (lu && lu.etats[cle]) || "vide"}), e => e.nom, n => `palier ${n}`);
  return {table: f(PLAN, eleves, e => ouvertes.push(e)), ouvertes};
}

test("une barre par ceinture : ses étoiles gagnées, verte et ✓ quand elle est finie, le total à droite", () => {
  const lea = {nom: "Léa", lu: {commence: true, etats: {"A1-1": "gagnee", "A1-2": "tenu", "M1-1": "rate", "A2-1": "gagnee", "A2-2": "perdue", "A2-3": "essai"}}};
  const {table, ouvertes} = dresser([lea, {nom: "Yanis", lu: null}]);
  const [tete, l1, l2] = tous(table, "tr");
  assert.deepEqual(tous(tete, "th").map(texteDe), ["Élève", "CP", "CE1", "Étoiles"]);
  assert.deepEqual(tous(l1, "td").map(texteDe), ["Léa", "✓", "1 sur 4", "4"], "perdue et essayée ne comptent pas");
  assert.deepEqual(tous(l1, "button").map(b => b.className), ["dc-barre finie", "dc-barre"]);
  assert.deepEqual(tous(l1, "u").map(u => u.style.width), ["100%", "25%"]);
  assert.equal(tous(l1, "button")[1].attributs["aria-label"], "Léa · palier 2 : 1 sur 4");
  assert.deepEqual(tous(l2, "td").map(texteDe), ["Yanis", "\u00a0", "\u00a0", "—"], "pas commencé : barres vides");
  tous(l1, "button")[1].gestes.click();
  assert.deepEqual(ouvertes, [2], "toucher une barre ouvre sa ceinture");
});

test("« Toutes les ceintures » est la première vue ; les ceintures gardent leur grille", () => {
  assert.match(page, /let etageGrille = 0;/);
  const f = fonction("dessinerOuEnEst");
  assert.ok(f.indexOf('"Toutes les ceintures"') < f.indexOf("plan.forEach(e =>"), "le premier bouton");
  assert.match(f, /if \(!etageGrille\) \{\s*\$\("dc-grille"\)\.replaceChildren\(tableDesCeintures\(plan, eleves2, choisir\)\);/);
  assert.match(f, /"Gagnée par"/);
  assert.doesNotMatch(fonction("tableDesCeintures"), /innerHTML/);
});
