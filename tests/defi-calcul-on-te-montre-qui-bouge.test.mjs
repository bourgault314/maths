import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";
import {enX} from "./aide-defi-calcul-en-x.mjs";

// Défi calcul, « On te montre » qui bouge (23/12/2026) : les étapes des
// tuiles (réduire, développer, factoriser) et la page qui les joue.

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const exiger = createRequire(import.meta.url);
const module = nom => exiger(join(racine, "outils/calcul_mental", nom));
const CORE = enX(module("defi_calcul_core.js")); // (les tirages écrits en 𝑥)
const AIDES = module("defi_calcul_aides.js");
const TYPES = module("defi_calcul_types.js");
const ANIMATIONS = module("defi_calcul_animations.js");
const page = readFileSync(join(racine, "outils/calcul_mental/defi_calcul_modules.html"), "utf8");

const CLES = ["L2-1", "L2-2", "L2-3", "L2-5", "L2-6"];
const nettoyer = t => String(t).replace(/\s/g, "");
const pieces = svg => [...svg.matchAll(/data-piece="([^"]+)"/g)].map(m => m[1]);
const tuiles = svg => [...svg.matchAll(/<g data-piece="[^"]+"[^>]*>.*?<text[^>]*>([^<]+)<\/text><\/g>/g)].map(m => m[1]);
const ecrire = ligne => ligne.map(m => (typeof m === "string" ? m : m.v)).join("");

// Les calculs de J'apprends qui se dessinent en tuiles.
function calculs(cle, graines = 60) {
  const vus = new Map();
  for (let graine = 1; graine <= graines; graine += 1) {
    for (const cas of CORE.casDApprendre(cle, {graine})) {
      for (const calcul of cas.calculs) {
        if (vus.has(calcul.texte)) continue;
        const image = CORE.autresFaconsDe(calcul).map(f => CORE.imageDeFacon(calcul, f)).find(f => ANIMATIONS.etapesDe(f));
        vus.set(calcul.texte, image ? {calcul, image, etapes: ANIMATIONS.etapesDe(image)} : null);
      }
    }
  }
  return [...vus.values()].filter(Boolean);
}
const TOUS = new Map(CLES.map(cle => [cle, calculs(cle)]));

test("chaque étoile des tuiles a des calculs animés, deux ou trois étapes, toutes les cases à la fin", () => {
  for (const [cle, liste] of TOUS) {
    assert.ok(liste.length > 20, `${cle} : ${liste.length}`);
    for (const {calcul, etapes} of liste) {
      assert.ok(etapes.length >= 2 && etapes.length <= 3, calcul.texte);
      assert.equal(etapes.at(-1).vus, [].concat(calcul.reponse).length, calcul.texte);
      assert.equal(etapes[0].vus, 0, `${calcul.texte} : la réponse n'est pas écrite d'avance`);
      etapes.forEach((e, i) => {
        assert.ok(!i || e.vus >= etapes[i - 1].vus, calcul.texte);
        assert.match(e.phrase, /^[^.]+\.( [^.]+\.)*$/, e.phrase);
        assert.ok(e.phrase.length <= 90, e.phrase);
      });
    }
  }
});

test("la dernière étape est le dessin fini de l'appli, et aucune tuile ne se perd en route", () => {
  for (const liste of TOUS.values()) {
    for (const {calcul, image, etapes} of liste) {
      const dessins = etapes.map(e => AIDES.dessinerImage(e.image));
      const fin = dessins.at(-1);
      assert.equal(fin, AIDES.dessinerImage(Object.assign({}, image, {sansLigne: true})), calcul.texte);
      const noms = pieces(fin);
      assert.equal(new Set(noms).size, noms.length, `${calcul.texte} : un nom par tuile`);
      dessins.forEach(svg => pieces(svg).forEach(nom => assert.ok(noms.includes(nom), `${calcul.texte} : ${nom}`)));
      assert.doesNotMatch(dessins.join("") + etapes.map(e => e.phrase).join(""), /NaN|undefined|null/, calcul.texte);
    }
  }
});

test("réduire : les mêmes tuiles à chaque étape, et leur compte est la réponse", () => {
  for (const cle of ["L2-1", "L2-6"]) {
    for (const {calcul, image, etapes} of TOUS.get(cle)) {
      const comptes = etapes.map(e => {
        const t = tuiles(AIDES.dessinerImage(e.image));
        const n = v => t.filter(x => x === v).length;
        return [n("𝑥") - n("−𝑥"), n("1") - n("−1"), t.length].join();
      });
      assert.equal(new Set(comptes).size, 1, calcul.texte);
      const [xs, uns] = comptes[0].split(",").map(Number);
      const reponse = [].concat(calcul.reponse);
      assert.equal(xs, reponse[0], calcul.texte);
      if (reponse.length > 1) assert.equal(Math.abs(uns), Math.abs(reponse[1]), calcul.texte);
      // La phrase de la fin dit le résultat écrit en haut.
      const resultat = nettoyer(ecrire(image.ligne).split("=").pop()).replace(/^(−?)1𝑥/, "$1𝑥");
      assert.ok(nettoyer(etapes.at(-1).phrase).endsWith(`${resultat}.`), `${calcul.texte} : ${etapes.at(-1).phrase}`);
    }
  }
});

test("développer avec un − : d'abord sans le −, puis toutes les tuiles se retournent", () => {
  const liste = TOUS.get("L2-5").filter(({image}) => image.k < 0);
  assert.ok(liste.length > 10);
  const oppose = t => (t.startsWith("−") ? t.slice(1) : `−${t}`);
  for (const {calcul, etapes} of liste) {
    const [avant, apres] = [1, 2].map(i => {
      const svg = AIDES.dessinerImage(etapes[i].image);
      return new Map(pieces(svg).map((nom, j) => [nom, tuiles(svg)[j]]));
    });
    for (const [nom, t] of apres) assert.equal(avant.get(nom), /^h/.test(nom) ? t : oppose(t), `${calcul.texte} : ${nom}`);
  }
});

test("5(4 − 3𝑥) : les nombres d'abord, comme dans le calcul", () => {
  const {image, etapes} = TOUS.get("L2-5").find(({image: i}) => i.xNeg);
  const milieu = tuiles(AIDES.dessinerImage(etapes[1].image));
  assert.equal(milieu.filter(t => t === "−𝑥").length, image.a, "le bord du haut seulement");
  assert.equal(milieu.filter(t => t === "1").length, image.k + image.b + image.k * image.b);
  assert.match(etapes[1].phrase, /^Je remplis avec les nombres/);
});

test("factoriser : le même nombre de tuiles en tas et rangées", () => {
  for (const {calcul, image, etapes} of TOUS.get("L2-3")) {
    const tas = tuiles(AIDES.dessinerImage(etapes[0].image));
    assert.equal(tas.filter(t => t === "𝑥").length, image.k * image.a, calcul.texte);
    assert.equal(tas.length, image.k * (image.a + Math.abs(image.b)), calcul.texte);
  }
});

test("un dessin sans étapes reste fixe", () => {
  assert.equal(ANIMATIONS.etapesDe(null), null);
  assert.equal(ANIMATIONS.etapesDe({outil: "barres"}), null);
  assert.equal(ANIMATIONS.etapesDe({outil: "litteral", sorte: "tableau"}), null);
});

test("chaque type de ces étoiles montre un exemple qui se dessine en tuiles", () => {
  for (const cle of CLES) {
    for (const type of TYPES.typesDe(cle).filter(t => t.exemple)) {
      assert.ok(TOUS.get(cle).some(({calcul}) => nettoyer(calcul.texte) === nettoyer(type.exemple)), `${cle} ${type.exemple}`);
    }
  }
});

// Lot « les étoiles qui manquent » : 𝑥 + 𝑥 ou 𝑥 × 𝑥 (L5-1), réduire avec
// des 𝑥² (L5-2), factoriser avec 𝑥 (L5-3) — les tuiles d'une pile.
test("les tuiles dans une pile : deux ou trois étapes, aucune tuile perdue, la bonne réponse dite, la lettre du calcul", () => {
  const AVEC_LETTRES = module("defi_calcul_core.js");
  for (const cle of ["L5-1", "L5-2", "L5-3"]) {
    let combien = 0;
    for (let graine = 1; graine <= 40; graine += 1) for (const calcul of AVEC_LETTRES.genererTentative(cle, {graine})) {
      const image = AVEC_LETTRES.autresFaconsDe(calcul).map(f => AVEC_LETTRES.imageDeFacon(calcul, f)).concat(AVEC_LETTRES.imageDe(calcul))
        // (25/12 : toutes les piles ont leurs étapes, ligne par ligne ; ici,
        // celles des tuiles, qui ont leurs phrases.)
        .find(f => f && (f.blocs || []).some(b => b.tuiles || b.aire) && (ANIMATIONS.etapesDe(f) || []).some(e => e.phrase));
      if (!image) continue;
      combien += 1;
      const etapes = ANIMATIONS.etapesDe(image);
      const dessins = etapes.map(e => AIDES.dessinerImage(e.image));
      assert.ok(etapes.length >= 2 && etapes.length <= 3, calcul.texte);
      assert.equal(etapes[0].vus, 0, calcul.texte);
      assert.equal(etapes.at(-1).vus, [].concat(calcul.reponse).length, calcul.texte);
      etapes.forEach(e => assert.match(e.phrase, /^[^.]+\.( [^.]+\.)*$/, e.phrase));
      const noms = pieces(dessins.at(-1));
      assert.equal(new Set(noms).size, noms.length, calcul.texte);
      dessins.forEach(svg => pieces(svg).forEach(nom => assert.ok(noms.includes(nom), `${calcul.texte} : ${nom}`)));
      if (cle !== "L5-3") {
        // Réduire : les mêmes tuiles à chaque étape, et la réponse dite à la fin.
        if (!/×|carré/.test(calcul.texte)) assert.equal(new Set(dessins.map(svg => pieces(svg).length)).size, 1, calcul.texte);
        const resultat = nettoyer(AVEC_LETTRES.reponseLisible(calcul, AVEC_LETTRES.reponseEcrite(calcul)));
        assert.ok(nettoyer(etapes.at(-1).phrase).includes(resultat), `${calcul.texte} : ${etapes.at(-1).phrase}`);
      }
      const lettres = new Set(calcul.texte.match(/[𝑥𝑎𝑦𝑛]/gu));
      (dessins.join("") + etapes.map(e => e.phrase).join("")).match(/[𝑥𝑎𝑦𝑛]/gu).forEach(l => assert.ok(lettres.has(l), `${calcul.texte} : ${l}`));
      assert.doesNotMatch(dessins.join("") + etapes.map(e => e.phrase).join(""), /NaN|undefined|null/, calcul.texte);
    }
    assert.ok(combien > 100, `${cle} : ${combien}`);
  }
});

test("la page charge le fichier avec la même version que les autres, et garde le boulier", () => {
  const version = nom => (page.match(new RegExp(`${nom}\\.js\\?v=([\\w-]+)`)) || [])[1];
  assert.ok(version("defi_calcul_animations"));
  assert.equal(version("defi_calcul_animations"), version("defi_calcul_types"));
  assert.match(page, /ANIMATIONS && !perles/);
});

// Les jetons : chaque étape rejouée avec de vrais jetons, pour tous les
// entiers de −12 à 12.
const jetonsDe = svg => {
  const pieces2 = [...svg.matchAll(/<g data-piece="[^"]+"><circle[^>]*?( opacity="[^"]+")?\/><text[^>]*>([+−])<\/text><\/g>/g)];
  const v = signe => pieces2.filter(m => m[2] === signe && !m[1]).length;
  return {valeur: v("+") - v("−"), plus: v("+"), moins: v("−"), barres: pieces2.filter(m => m[1]).length};
};
test("les jetons : la valeur du dessin est juste à chaque étape", () => {
  for (let a = -12; a <= 12; a += 1) {
    for (let b = -12; b <= 12; b += 1) {
      if (!a || !b) continue;
      const plus = ANIMATIONS.etapesDe({outil: "jetons-relatifs", a, b, reste: a + b});
      const vues = plus.map(e => jetonsDe(AIDES.dessinerImage(e.image)));
      assert.equal(vues[0].valeur, a, `${a} + ${b}`);
      vues.slice(1).forEach(v => assert.equal(v.valeur, a + b, `${a} + ${b}`));
      const dispo = a * b > 0 ? Math.min(Math.abs(a), Math.abs(b)) : 0;
      const paires = Math.abs(b) - dispo;
      const moins = ANIMATIONS.etapesDe({outil: "jetons-relatifs", soustraire: true, depart: a, retire: b, paires, reste: a - b});
      const etats = moins.map(e => jetonsDe(AIDES.dessinerImage(e.image)));
      assert.equal(moins.length, paires ? 5 : 4);
      etats.slice(0, -2).forEach(v => assert.equal(v.valeur, a, `${a} − ${b} : rien ne change avant de retirer`));
      etats.slice(-2).forEach(v => { assert.equal(v.valeur, a - b, `${a} − ${b}`); assert.equal(v.barres, Math.abs(b)); });
      for (const e of [...plus, ...moins]) assert.doesNotMatch(e.phrase, /NaN|undefined|\b[01] jetons|\b1 paires/, e.phrase);
      assert.match(moins.at(-1).phrase, a === b ? /^Il ne reste rien\./ : new RegExp(`^Il reste ${Math.abs(a - b)} jetons? ${a > b ? "\\+" : "−"}\\.`));
    }
  }
});

test("les jetons : le dessin fini est celui d'aujourd'hui", () => {
  const nu = svg => svg.replace(/<\/?g[^>]*>/g, "");
  for (const image of [{a: 5, b: -8, reste: -3}, {a: -7, b: -3, reste: -10}, {soustraire: true, depart: -4, retire: -7, paires: 3, reste: 3}, {soustraire: true, depart: 9, retire: 3, paires: 0, reste: 6}]) {
    const complet = Object.assign({outil: "jetons-relatifs"}, image);
    assert.equal(nu(AIDES.dessinerImage(ANIMATIONS.etapesDe(complet).at(-1).image)), nu(AIDES.dessinerImage(complet)));
  }
});
