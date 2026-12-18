// Lot « gestes et questions » + « une aide par étoile » (17/12/2026).
//  1) Planches 4 et 5 de la comparaison avec l'appli de GPT, validées par
//     Gwenaël : d'abord un GESTE, puis la phrase-question.
//     - 3 − (−4) (R3-1, jetons) : « Ajouter une paire » (bouton), toucher les
//       jetons qu'on retire, écrire « 3 − (−4) = 3 + □ » (son ajout), puis
//       le résultat ;
//     - 1/2 + 1/3 (F10-1, mur des fractions) : toucher les sixièmes qui
//       couvrent un demi, « Combien de sixièmes valent un demi ? », pareil
//       pour le tiers, puis la somme.
//  2) Planche A3 (D15-1) : ÷ 0,1, ÷ 0,5, ÷ 0,25 « Avec le dessin » = tous
//     les sauts de 0 au nombre, à compter (plus de tableau ; Gwenaël revient
//     sur PE-2) ; au-delà de 20 sauts, une arche par unité.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const graine = g => Math.imul(g, 2654435761) >>> 0;
const compte = (svg, motif) => (svg.match(motif) || []).length;

function calculsDe(cle, tours = 20) {
  const vus = new Map();
  for (let g = 1; g <= tours; g += 1) {
    const serie = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25});
    [...serie, ...(serie.reserve || [])].forEach(c => vus.set(c.texte, c));
  }
  return [...vus.values()];
}
const enImage = d => AIDES.dessinerImage(d);

test("3 − (−4) : paires (si besoin), jetons touchés, la ligne « 3 + □ », le résultat", () => {
  const vus = calculsDe("R3-1").map(c => [c, CORE.dessinAEtapesDe(c)]).filter(([, e]) => e && e.gestes);
  assert.ok(vus.length >= 5, `${vus.length} soustractions à gestes`);
  for (const [c, e] of vus) {
    const image = CORE.imageDe(c);
    const {depart, retire, paires} = e.revele;
    const etapes = e.etapes;
    const k = paires > 0 ? 1 : 0;
    assert.equal(etapes.length, 3 + k, c.texte);
    assert.ok(etapes.every(x => x.question), `${c.texte} : une phrase à chaque étape`);
    if (k) {
      assert.equal(etapes[0].geste.total, paires);
      assert.match(enImage(etapes[0].geste.image), /Ajouter une paire/);
    }
    const retirer = etapes[k];
    assert.equal(retirer.geste.total, Math.abs(retire), c.texte);
    assert.ok(compte(enImage(retirer.geste.image), /data-geste="/g) >= Math.abs(retire), c.texte);
    const ligne = etapes[k + 1];
    assert.equal(ligne.reponse, -retire);
    assert.equal(depart + ligne.reponse, c.reponse, c.texte);
    if (retire > 0) assert.match(ligne.texte, /\+ \(□\)$/, `${ligne.texte} : le négatif entre parenthèses`);
    assert.equal(etapes[k + 2].reponse, c.reponse);
    assert.equal(e.dessins.length, etapes.length + 1);
    assert.ok(image);
  }
});

test("1/2 + 1/3 : toucher les sixièmes, puis « Combien de sixièmes valent un demi ? »", () => {
  const vus = calculsDe("F10-1").map(c => [c, CORE.dessinAEtapesDe(c)]).filter(([, e]) => e && e.gestes);
  assert.ok(vus.length >= 3, `${vus.length} murs à gestes`);
  for (const [c, e] of vus) {
    const [g0, l0, g1, l1, somme] = e.etapes;
    assert.equal(e.etapes.length, 5, c.texte);
    assert.match(g0.question, /^Touche les \S+ qui couvrent /);
    assert.match(l0.question, /^Combien de \S+ valent /);
    assert.equal(g0.geste.total, l0.reponse);
    assert.equal(g1.geste.total, l1.reponse);
    assert.match(somme.question, /en tout|reste-t-il/);
    const svg = enImage(g0.geste.image);
    assert.equal(compte(svg, /data-geste="/g), l0.reponse, c.texte);
    assert.ok(compte(svg, /data-geste-faux="/g) > 0, c.texte);
    const touche = enImage(Object.assign({}, g0.geste.image, {touches: ["c0"]}));
    assert.equal(compte(touche, /data-geste-fait="c0"/g), 1);
    assert.equal(compte(touche, /data-geste="/g), l0.reponse - 1);
  }
  const demi = vus.find(([c]) => c.texte.startsWith("1/2 + 1/3"));
  if (demi) {
    assert.equal(demi[1].etapes[0].question, "Touche les sixièmes qui couvrent un demi.");
    assert.equal(demi[1].etapes[1].question.replace(/[\u202f\u00a0]/g, " "), "Combien de sixièmes valent un demi ?");
  }
});

test("÷ 0,1 : tous les sauts de 0 au nombre, une arche par unité au-delà de 20", () => {
  const vus = calculsDe("D15-1");
  assert.ok(vus.length > 10);
  for (const c of vus) {
    const aide = CORE.aideDe(c);
    assert.equal(aide.outil, "avec-lignes", c.texte);
    assert.equal(aide.image.outil, "sauts-comptes", c.texte);
    assert.equal(aide.image.fin, c.donnees.x, c.texte);
    assert.equal(aide.image.n, c.donnees.q, c.texte);
    assert.equal(aide.image.parUnite, c.donnees.q > 20, c.texte);
    if (c.donnees.x !== 1) assert.ok(aide.apres.some(a => /sauts dans 1, donc dans/.test(a.texte)), c.texte);
    assert.ok(enImage(aide.image).startsWith("<svg"), c.texte);
  }
});

test("la page branche les gestes ; la copie du prof est identique", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  for (const mot of ["function brancherGestes", "function majGesteQuestion", "data-geste-faux", "dc-geste-attend"]) assert.ok(page.includes(mot), mot);
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
});
