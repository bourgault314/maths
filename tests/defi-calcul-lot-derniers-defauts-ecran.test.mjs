// Lot « derniers défauts d'écran » (23/12/2026) :
//  - la phrase de méthode de F9-1 et F9-2 (« 9/10, c'est 1,8 demi. ») : la
//    bonne fraction, en parts entières, sur toute l'étoile ; et aucune
//    phrase de méthode de Défi calcul ne compte des parts à virgule ;
//  - la consigne du haut garde sa place quand elle disparaît (D11, D12) ;
//  - le tableau de « Développer » : un seul « ? », le « − » déjà écrit ;
//  - C5-1 : « 4 × 28 » nomme le rectangle entier, pas ce qui reste.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const {RAPPELS_METHODE} = require("../outils/calcul_mental/defi_calcul_rappels.js");

const PARTS = {demi: 2, demis: 2, tiers: 3, quart: 4, quarts: 4, cinquième: 5, cinquièmes: 5, sixième: 6, sixièmes: 6, septième: 7, septièmes: 7,
  huitième: 8, huitièmes: 8, neuvième: 9, neuvièmes: 9, dixième: 10, dixièmes: 10, douzième: 12, douzièmes: 12, quatorzième: 14, quatorzièmes: 14, quinzième: 15, quinzièmes: 15,
  seizième: 16, seizièmes: 16, "dix-huitième": 18, "dix-huitièmes": 18, vingtième: 20, vingtièmes: 20, "vingt-et-unièmes": 21, "vingt-quatrièmes": 24, centième: 100, centièmes: 100};
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const tirage = (cle, graines) => {
  const vus = new Map();
  for (let g = 1; g <= graines; g += 1) CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25}).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
};
// La phrase d'un calcul, avec l'outil de son dessin et sans.
const phrases = (cle, c) => {
  const etapes = CORE.dessinAEtapesDe(c);
  const aide = etapes ? etapes.dessins[0] : CORE.aideDe(c);
  return [...new Set([RAPPELS_METHODE[cle](c, aide && aide.outil), RAPPELS_METHODE[cle](c)])].filter(Boolean).map(espaces);
};

test("F9-1 et F9-2 : toute l'étoile, « a/b, c'est n parts » est juste, entier, et change la fraction", () => {
  for (const cle of ["F9-1", "F9-2"]) {
    const calculs = tirage(cle, 60);
    assert.ok(calculs.length > 40, `${cle} : ${calculs.length} calculs tirés`);
    let lues = 0;
    for (const c of calculs) {
      const fractions = [...espaces(c.texte).matchAll(/(\d+)\/(\d+)/g)].map(m => `${m[1]}/${m[2]}`);
      for (const p of phrases(cle, c)) {
        assert.doesNotMatch(p, /\d,\d/, `${cle} ${c.texte} : ${p}`);
        for (const [, a, b, n, mot] of p.matchAll(/(\d+)\/(\d+), c’est (\d+) ([a-zèéê-]+)/g)) {
          assert.ok(PARTS[mot], `${cle} ${c.texte} : « ${mot} » dans « ${p} »`);
          assert.equal(Number(a) * PARTS[mot], Number(n) * Number(b), `${cle} ${c.texte} : ${p}`);
          assert.notEqual(PARTS[mot], Number(b), `${cle} ${c.texte} : la phrase ne dit rien, ${p}`);
          assert.ok(fractions.includes(`${a}/${b}`), `${cle} ${c.texte} : ${p}`);
          lues += 1;
        }
      }
    }
    assert.ok(lues > 40, `${cle} : ${lues} phrases avec leurs nombres`);
  }
});

test("toutes les étoiles : aucune phrase de méthode ne compte des parts à virgule ni n'écrit un nombre absurde", () => {
  const fautes = [];
  for (const cle of CORE.carte().ordre) {
    if (!RAPPELS_METHODE[cle]) continue;
    for (const c of tirage(cle, 3)) for (const p of phrases(cle, c)) {
      if (/\d,\d+ (demis?|tiers|quarts?|[a-zèéê]+ièmes?)\b/.test(p) || /\d,\d{4,}|NaN|undefined|Infinity/.test(p)) fautes.push(`${cle} ${c.texte} : ${p}`);
    }
  }
  assert.deepEqual(fautes, []);
});

// (Les cases sous le calcul arrivent après ; la page donne à toutes les
// étapes la place de la plus haute, sans rien décaler — recette du navigateur.)
test("D11 et D12 : la consigne du haut partie, le calcul du dessin ne remonte pas", () => {
  let vus = 0;
  for (const cle of ["D11-1", "D11-2", "D12-1"]) for (const c of tirage(cle, 4)) {
    const e = CORE.dessinAEtapesDe(c);
    if (!e || !e.dessins.some(d => d.placeConsigne && d.placeConsigne.length)) continue;
    const hauteur = d => Math.min(...[...espaces(AIDES.dessinerImage(d)).matchAll(/<text\b([^>]*)>([^<]*)</g)].filter(m => m[2] === "=").map(m => +/ y="([\d.]+)"/.exec(m[1])[1]));
    const hauteurs = e.etapes.map((_, k) => hauteur(e.dessins[k])).filter(Number.isFinite);
    assert.ok(hauteurs.length > 1 && Math.max(...hauteurs) - Math.min(...hauteurs) < 1, `${cle} ${c.texte} : ${hauteurs}`);
    vus += 1;
  }
  assert.ok(vus > 10, `${vus} calculs`);
});

test("L2-2, L2-3, L2-5 : le tableau suit la case où l'on tape ; le « − » du calcul est dans la case", () => {
  let moins = 0;
  for (const cle of ["L2-2", "L2-3", "L2-5"]) for (const c of tirage(cle, 4)) {
    const svg = AIDES.dessinerImage(CORE.avecMiroirs(c, CORE.aideDe(c)));
    assert.match(svg, /data-point-en-cours=""/, `${cle} ${c.texte}`);
    const avant = /data-avant="−"/.test(svg);
    // « = □𝑥 − □ » : le « − » écrit devant la case ; « = □𝑥 □ » : l'élève le tape.
    assert.equal(avant, /− □/.test(espaces(c.texte)), `${cle} ${c.texte}`);
    if (avant) moins += 1;
  }
  assert.ok(moins > 10);
});

test("C5-1 : le produit retiré est dans sa bande, le produit de départ sur l'accolade du rectangle entier", () => {
  let vus = 0;
  for (const c of tirage("C5-1", 8)) {
    const e = CORE.dessinAEtapesDe(c);
    if (!e || !e.dessins[0].diff) continue;
    const [entier, retire] = e.dessins[0].textes.map(espaces);
    for (const d of [...e.dessins, e.revele]) {
      const textes = [...espaces(AIDES.dessinerImage(d)).matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)</g)].map(m => ({x: +m[1], y: +m[2], t: m[3]}));
      const a = textes.filter(t => t.t === entier), b = textes.filter(t => t.t === retire);
      assert.equal(a.length, 1, `${c.texte} : ${entier}`);
      assert.equal(b.length, 1, `${c.texte} : ${retire}`);
      assert.ok(a[0].y < b[0].y - 20, `${c.texte} : ${entier} au-dessus du rectangle`);
    }
    vus += 1;
  }
  assert.ok(vus > 3, `${vus} soustractions`);
});
