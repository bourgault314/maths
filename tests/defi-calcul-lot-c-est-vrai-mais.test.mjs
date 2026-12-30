// Défi calcul — lot G « C'est vrai, mais… » (14/12/2026).
//
// Planche 23, validée par Gwenaël le 14/12 (« bien sûr que je suis
// d'accord ») ; les 11 étoiles du rapport Codex 1 du 14/12 (égalités vraies
// refusées) : Quotient et reste (M11-1, M11-2, M11-3), Fraction : entier et
// reste (F5-1), décomposer, recomposer, encadrer (F5-2), Encadrer une racine
// (X3-2), Sortir un carré de la racine (X9-2), Multiplier et diviser des
// puissances (X7-3), Décomposer en facteurs premiers (M14-1), Notation
// scientifique (X6-1), Calculer en notation scientifique (X6-2).
//   - la consigne de la forme est dite AVANT, au-dessus du calcul
//     (CORE.consigneDe → la bulle « #annonce ») ; aussi pour les quatre
//     étoiles qui refusaient déjà sans compter (M4-9, F7-1, F12-2, F7-2) ;
//   - une égalité vraie hors de la forme n'est JAMAIS comptée fausse :
//     refusDesCases rend « …, c’est vrai. Mais … », lireReponseDe rend null
//     (rien ne compte), la page met la bulle et les cases en orange ;
//   - une vraie faute compte comme avant ; la bonne réponse est juste.
// Aucune donnée d'élève ne change : ni version de progression, ni
// VERSION_CARTE, ni numéro de sorte, ni mot du journal.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const lire = chemin => readFile(new URL(chemin, import.meta.url), "utf8");
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const LOT = ["M11-1", "M11-2", "M11-3", "F5-1", "F5-2", "X3-2", "X9-2", "X7-3", "M14-1", "X6-1", "X6-2"];
// (L2-3, L2-9 : lot « les cas du brevet », « Devant : le plus grand facteur. », tests dans
// defi-calcul-lot-cas-du-brevet.test.mjs.)
const DEJA = ["L2-3", "L2-9", "N2-3" /* (lot « les étoiles qui manquent » : « J’arrondis à la centaine ») */, "M4-9", "F7-1", "F12-2", "F7-2"];
// (Lot « la fraction simplifiée dès la 4e », 19/12 : douze étoiles de la 4e
// à la 1re demandent la fraction simplifiée, et E2-5, T1-1 passent au refus
// sans compter — leur consigne est dite aussi ; tests à part dans
// defi-calcul-lot-fraction-simplifiee.test.mjs.)
const SIMPLIFIEES = ["F12-1", "F13-1", "F13-3", "F15-1", "F15-2", "F15-3", "P8-1", "X8-2", "E2-1", "L3-2", "V1-1", "V1-4", "E2-5", "T1-1"];
const GRAINES = 40;
const tentatives = cle => Array.from({length: GRAINES}, (_, g) => CORE.genererTentative(cle, {graine: g + 1})).flat();
const nombre = v => CORE.formaterNombre(Math.round(v * 1e9) / 1e9);
const ecrit = liste => liste.map(nombre).join("/");
const PX = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const exposant = t => Number(Array.from(t).map(c => (c === "⁻" ? "-" : PX.indexOf(c))).join(""));

// Toutes les écritures vraies d'un calcul, dans ce que les cases peuvent
// recevoir (le vérificateur : il ne passe pas par le code de l'appli).
function vraies(c) {
  const t = espaces(c.texte);
  const a = c.attendus;
  const out = [];
  let m;
  if ((m = t.match(/^(\d+) = □ × (\d+) \+ □$/))) {
    const [n, d] = [Number(m[1]), Number(m[2])];
    for (let q = 0; q * d <= n; q += 1) out.push([q, n - q * d]);
  } else if ((m = t.match(/^(\d+)\/(\d+) = □ \+ □\/\2$/))) {
    const [n, d] = [Number(m[1]), Number(m[2])];
    for (let e = 0; e * d <= n; e += 1) out.push([e, n - e * d]);
  } else if ((m = t.match(/^□ < (\d+)\/(\d+) < □$/))) {
    const x = Number(m[1]) / Number(m[2]);
    for (let b = 0; b < x; b += 1) for (let h = Math.ceil(x); h <= Math.ceil(x) + 4; h += 1) if (h > x) out.push([b, h]);
  } else if ((m = t.match(/^□ < √(\d+) < □$/))) {
    const n = Number(m[1]);
    for (let b = 0; b * b < n; b += 1) for (let h = b + 1; h <= 20; h += 1) if (h * h > n) out.push([b, h]);
  } else if (/□√□$/.test(t)) {
    const N = a[0] * a[0] * a[1];
    for (let k = 1; k * k <= N; k += 1) if (N % (k * k) === 0) out.push([k, N / (k * k)]);
  } else if ((m = t.match(/= □([²⁴⁶⁸])$/))) {
    out.push([c.reponse], [-c.reponse]);
  } else if (c.module === "M14" && Array.isArray(a)) {
    const n = Number(t.split(" = ")[0].replace(/\s/g, ""));
    const parts = c.cases.modele.split(" × ");
    const valeurs = parts.map(p => (/\^□$/.test(p) ? Array.from({length: 10}, (_, i) => i) : p === "□" ? Array.from({length: n}, (_, i) => i + 1) : null)).filter(Boolean);
    const vaut = v => { let i = 0; return parts.reduce((x, p) => {
      if (/\^□$/.test(p)) return x * Number(p.split("^")[0]) ** v[i++];
      if (p === "□") return x * v[i++];
      const mm = p.match(/^(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]*)$/);
      return x * Number(mm[1]) ** (mm[2] ? exposant(mm[2]) : 1);
    }, 1); };
    const essai = (pref) => { if (pref.length === valeurs.length) { if (vaut(pref) === n) out.push(pref.slice()); return; } for (const v of valeurs[pref.length]) essai([...pref, v]); };
    if (valeurs.length <= 2) essai([]);
  } else if (c.module === "X6" && Array.isArray(a)) {
    for (let k = -3; k <= 3; k += 1) out.push([a[0] * 10 ** k, a[1] - k]);
  }
  return out;
}

test("la consigne est dite avant : les 11 étoiles du lot, les 4 qui refusaient déjà et celles du lot « fraction simplifiée », et elles seules", () => {
  const avec = new Set();
  CORE.ORDRE.filter(cle => CORE.niveauDe(cle)).forEach(cle => {
    for (let g = 1; g <= 12; g += 1) (CORE.genererTentative(cle, {graine: g}) || []).forEach(c => { if (CORE.consigneDe(c)) avec.add(cle); });
  });
  assert.deepEqual([...avec].sort(), [...LOT, ...DEJA, ...SIMPLIFIEES].sort());
  // Chaque calcul du lot où une égalité vraie peut sortir de la forme a sa consigne.
  LOT.forEach(cle => tentatives(cle).forEach(c => {
    if (vraies(c).length > 1) assert.ok(CORE.consigneDe(c), `${cle} ${c.texte} : une consigne`);
  }));
  const une = (cle, f) => tentatives(cle).find(f);
  const reste = une("M11-1", c => c.forme === "reste");
  assert.equal(CORE.consigneDe(reste), `Le reste doit être plus petit que ${reste.texte.match(/× (\d+)/)[1]}.`);
  assert.equal(CORE.consigneDe(une("F5-1", () => true)), "La fraction doit être plus petite que 1.");
  assert.equal(CORE.consigneDe(une("X3-2", () => true)), "Deux entiers qui se suivent.");
  assert.equal(CORE.consigneDe(une("X9-2", c => c.forme === "sc-grand")), "Sous la racine, le plus petit nombre possible.");
  assert.equal(CORE.consigneDe(une("X9-2", c => c.forme === "sc-envers")), "", "3√5 = √□ : une seule réponse, rien à dire");
  assert.equal(CORE.consigneDe(une("X6-1", c => c.forme === "s-petit")), "Devant × 10 : de 1 à 9 avant la virgule.");
  assert.equal(CORE.consigneDe(une("X6-1", c => c.forme === "s-ecrire")), "", "6,3 × 10⁻⁵ = □ : un nombre, rien à dire");
  assert.equal(CORE.consigneDe(une("M14-1", c => c.forme === "dp-manque")), "Les facteurs à trouver sont des nombres premiers.");
  assert.equal(CORE.consigneDe(une("M14-1", c => c.forme === "dp-deux")), "", "seulement des exposants : rien à dire");
});

test("une égalité vraie hors de la forme n'est jamais comptée fausse ; la bonne est juste ; une faute compte", () => {
  let refus = 0;
  LOT.forEach(cle => {
    const vus = new Set();
    tentatives(cle).forEach(c => {
      if (vus.has(c.texte)) return;
      vus.add(c.texte);
      const bonne = Array.isArray(c.attendus) ? ecrit(c.attendus) : nombre(c.reponse);
      assert.equal(CORE.refusDesCases(c, bonne), "", `${cle} ${c.texte} ${bonne}`);
      assert.ok(CORE.estJuste(c, CORE.lireReponseDe(c, bonne), bonne), `${cle} ${c.texte} : la bonne est juste`);
      vraies(c).forEach(v => {
        const e = ecrit(v);
        // (Une case garde ce que le pavé laisse taper : pas plus de chiffres
        // que la bonne réponse n'en a, à deux près.)
        if (e.replace(/[^0-9]/g, "").length > bonne.replace(/[^0-9]/g, "").length + 3) return;
        const lu = CORE.lireReponseDe(c, e);
        if (lu !== null && CORE.estJuste(c, lu, e)) return; // une autre forme juste (l'ordre libre)
        const message = espaces(CORE.refusDesCases(c, e));
        assert.match(message, /c’est (vrai|le calcul de départ)\. Mais /, `${cle} ${c.texte} ${e} : refusée sans compter`);
        assert.equal(lu, null, `${cle} ${c.texte} ${e} : rien ne compte`);
        assert.doesNotMatch(message, /undefined|NaN|\^|-\d/, message);
        refus += 1;
      });
      // Une vraie faute : la première case de travers (ou la seule).
      const faux = Array.isArray(c.attendus) ? ecrit([c.attendus[0] + 1, ...c.attendus.slice(1)]) : nombre(c.reponse + 1);
      if (!vraies(c).some(v => ecrit(v) === faux)) {
        assert.equal(CORE.refusDesCases(c, faux), "", `${cle} ${c.texte} ${faux} : une faute n'est pas un refus`);
        const lu = CORE.lireReponseDe(c, faux);
        assert.notEqual(lu, null);
        assert.equal(CORE.estJuste(c, lu, faux), false, `${cle} ${c.texte} ${faux} : compte faux`);
      }
    });
  });
  assert.ok(refus > 500, `${refus} égalités vraies refusées sans compter`);
});

test("les messages, mot pour mot (planche 23)", () => {
  const trouve = (cle, f) => { for (let g = 1; g < 400; g += 1) { const c = CORE.genererSerie(cle, {graine: g, total: 60}).find(f); if (c) return c; } return null; };
  const m11 = trouve("M11-1", c => c.texte === "11 = □ × 3 + □");
  assert.ok(m11);
  assert.equal(espaces(CORE.consigneDe(m11)), "Le reste doit être plus petit que 3.");
  assert.equal(espaces(CORE.refusDesCases(m11, "2/5")), "2 × 3 + 5 = 11, c’est vrai. Mais 5 est plus grand que 3 : on peut encore faire un paquet.");
  assert.equal(espaces(CORE.refusDesCases(m11, "2/3")), "", "2 × 3 + 3 = 9 : faux, ça compte");
  const x9 = trouve("X9-2", c => c.texte === "√32 = □√□");
  assert.ok(x9);
  assert.equal(espaces(CORE.refusDesCases(x9, "2/8")), "2√8 = √32, c’est vrai. Mais 8 contient encore un carré : 8 = 4 × 2.");
  const x6 = trouve("X6-1", c => c.texte === "0,024 = □ × 10^□") || trouve("X6-1", c => c.forme === "s-petit");
  const [a, e] = x6.attendus;
  assert.match(espaces(CORE.refusDesCases(x6, ecrit([a * 10, e - 1]))), /^[\d,]+ × 10⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+ = [\d,]+, c’est vrai\. Mais devant × 10, il faut un seul chiffre avant la virgule\.$/);
  assert.match(espaces(CORE.refusDesCases(x6, ecrit([a / 10, e + 1]))), /Mais devant × 10, le chiffre avant la virgule ne peut pas être 0\.$/);
  const enc = trouve("X3-2", c => c.texte === "□ < √13 < □");
  assert.equal(espaces(CORE.refusDesCases(enc, "3/5")), "3 < √13 < 5, c’est vrai. Mais 3 et 5 ne se suivent pas.");
  const f5 = trouve("F5-1", c => c.texte === "19/7 = □ + □/7");
  if (f5) assert.equal(espaces(CORE.refusDesCases(f5, "1/12")), "1 + 12/7 = 19/7, c’est vrai. Mais 12/7 est plus grand que 1 : on peut encore faire une unité.");
  const m14 = trouve("M14-1", c => c.texte === "30 = 2 × □ × □");
  assert.equal(espaces(CORE.refusDesCases(m14, "1/15")), "30 = 2 × 1 × 15, c’est vrai. Mais 1 n’est pas un nombre premier.");
  const x7 = trouve("X7-3", c => c.forme === "q-meme" && /□⁴$/.test(c.texte));
  assert.equal(espaces(CORE.refusDesCases(x7, `−${c(x7)}`)), `(−${c(x7)})⁴ = ${c(x7)}⁴, c’est vrai. Mais dans la case, on écrit le nombre positif.`);
  function c(x) { return nombre(x.reponse); }
  // (Les refus d'avant ne changent pas de texte.)
  const m4 = trouve("M4-9", x => x.donnees.n === 24);
  assert.equal(espaces(CORE.refusDesCases(m4, "1/24")), "1 × 24 = 24, c’est vrai. Ici, deux nombres des tables, de 2 à 10.");
});

test("les autres étoiles : rien ne change (pas de consigne, pas de refus sur la bonne réponse ni sur une faute)", () => {
  const autres = CORE.ORDRE.filter(cle => CORE.niveauDe(cle) && !LOT.includes(cle) && !DEJA.includes(cle) && !SIMPLIFIEES.includes(cle));
  autres.forEach(cle => {
    for (let g = 1; g <= 6; g += 1) (CORE.genererTentative(cle, {graine: g}) || []).forEach(c => {
      assert.equal(CORE.consigneDe(c), "", `${cle} ${c.texte}`);
      if (Array.isArray(c.attendus)) assert.equal(CORE.vraiMais(c, ecrit(c.attendus)), "", `${cle} ${c.texte}`);
      else if (typeof c.reponse === "number") assert.equal(CORE.vraiMais(c, nombre(c.reponse)), "", `${cle} ${c.texte}`);
    });
  });
});

test("la page : la consigne dans « #annonce », la bulle et les cases en orange, la prochaine touche efface ; cache et VERSION", async () => {
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  const css = await lire("../outils/calcul_mental/defi_calcul.css");
  assert.match(page, /function direLaConsigne\(calcul\) \{\n\s+const consigne = CORE\.consigneDe \? CORE\.consigneDe\(calcul\) : "";/);
  // (Lot « la fraction simplifiée dès la 4e » : la consigne à la place du « Bravo ».)
  assert.match(page, /bulle\.className = "dc-bulle is-consigne";/);
  assert.match(css, /\.dc-bulle\.is-consigne \{/);
  assert.match(page, /direLaConsigne\(question\.calcul\);/);
  assert.match(page, /\$\("answer-feedback"\)\.className = "dc-bulle is-vrai-mais";/);
  assert.match(page, /laCase\.classList\.add\("is-vrai-mais"\)/);
  assert.match(page, /classList\.remove\("is-invalid", "is-vrai-mais"\)/);
  assert.match(css, /\.dc-bulle\.is-vrai-mais \{ color: #7a4100; background: #fff1d6; \}/);
  assert.match(css, /\.inline-answer\.is-vrai-mais\.est-active \{/);
  assert.match(css, /\.dc-annonce-forme \{ white-space: pre-line;/);
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  // (La copie du noyau pour la page du professeur est la même ; le
  // manifeste du serveur porte le lot.)
  assert.equal(await lire("../_serveur/public/prof/defi_calcul_core.js"), await lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.match(await lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$/m);
});
