// La relecture de la version 35 (nuit du 23 au 24/12/2026) : un test par
// défaut corrigé.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const C = require("../outils/calcul_mental/defi_calcul_core.js");
globalThis.MATHSGO_DEFI_CALCUL_CORE = C;
const A = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const net = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const tirer = (cle, graines = 40, total = 40) => {
  const vus = new Map();
  for (let g = 1; g <= graines; g += 1) C.genererSerie(cle, {graine: g, ordonne: false, total}).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
};

test("L5-3 : le tableau garde le « − » devant ce que l'élève tape", () => {
  const calculs = tirer("L5-3").filter(c => /− □\)$/.test(c.texte));
  assert.ok(calculs.length > 20);
  calculs.forEach(c => assert.match(A.dessinerImage(C.avecMiroirs(c, C.aideDe(c))), /class="dc-miroir" data-case="seul" data-vide="[?□]" data-avant="−"/, c.texte));
  tirer("L5-3").filter(c => /\+ □\)$/.test(c.texte)).forEach(c => assert.doesNotMatch(A.dessinerImage(C.avecMiroirs(c, C.aideDe(c))), /data-avant/, c.texte));
});

test("L5-3 : « il reste 1 » ne se dit que si la case attend 1", () => {
  tirer("L5-3").forEach(c => {
    const cause = C.diagnostiquer(c, 0, "0");
    assert.equal(Boolean(cause && cause.c === 4), c.reponse === 1 && c.forme === "fx-seul", c.texte);
  });
});

test("deux cases opposées ne s'échangent pas dans le dessin : (−7 ; 7), 2 × 10⁻²", () => {
  ["X6-2", "L2-7", "G1-1", "V2-1"].forEach(cle => tirer(cle).filter(c => Array.isArray(c.attendus) && c.attendus.length === 2 && c.attendus[0] === -c.attendus[1]).forEach(c => {
    (C.avecMiroirs(c, C.aideDe(c)).miroirsDe || []).forEach(m => assert.equal(m.valeur, c.attendus[m.case], c.texte));
    const [un, deux] = (C.avecMiroirs(c, C.aideDe(c)).miroirsDe || []).slice().sort((a, b) => a.cache - b.cache);
    if (un && deux) assert.ok(un.case < deux.case, c.texte);
  }));
});

test("N1-3 : l'ancien type 4 revient sur le même numérateur, les trois autres ne bougent pas", () => {
  for (let empreinte = 1; empreinte <= 60; empreinte += 1) {
    const forme = sorte => C.calculDeRetour("N1-3", {jour: "2026-12-24", empreinte, compteur: 9, sorte}).forme;
    assert.equal(forme(4), "cf-num");
    assert.deepEqual([forme(1), forme(2), forme(3)], ["cf-meme", "cf-egales", "cf-multiple"]);
  }
});

test("L5-1 : la correction écrit le calcul avec 𝑦 = 5", () => {
  let vus = 0;
  tirer("L5-1").forEach(c => c.choix.forEach(code => {
    const cause = C.diagnostiquer(c, code, String(code));
    if (!cause) return;
    vus += 1;
    assert.doesNotMatch(cause.texte, /undefined|null|NaN/, c.texte);
  }));
  assert.ok(vus > 30);
});

test("H1-6 : le rappel dit combien d'heures j'enlève", () => {
  const recule = tirer("H1-6").filter(c => /− \d h/.test(net(c.texte)));
  assert.ok(recule.some(c => /− 2 h/.test(net(c.texte))) && recule.some(c => /− 1 h/.test(net(c.texte))));
  recule.forEach(c => assert.match(C.rappelDe(c), /− 2 h/.test(net(c.texte)) ? /^J’enlève les deux heures,/ : /^J’enlève l’heure,/, c.texte));
});

test("N1-1, N1-7 : les deux chiffres demandés ne sont pas écrits dans le tableau", () => {
  ["N1-1", "N1-7"].forEach(cle => tirer(cle).filter(c => c.px.etapes.length).forEach(c => {
    const cachees = c.px.image.blocs[0].grille.cases.flat().filter(m => m.cache !== undefined);
    assert.deepEqual(cachees.map(m => [m.cache, Number(m.vu)]), c.px.etapes.map(([, v], i) => [i, v]), c.texte);
  }));
});

test("les phrases d'aide ne donnent pas la réponse : N1-6, N1-8, H1-1, H1-9", () => {
  ["N1-6", "N1-8", "H1-1", "H1-9"].forEach(cle => tirer(cle).forEach(c => {
    const phrase = net(C.rappelDe(c) || "").replace(/1\/2/g, "").replace(/\d+,\d+/g, "");
    const cherches = cle.startsWith("N") ? c.px.etapes.map(e => e[1]) : c.forme === "dc-virgule" ? [c.reponse[1]] : c.module === "H1" && c.niveau === 1 && /quarts|demi-heures/.test(c.texte) ? [c.reponse] : [];
    const nombres = (phrase.match(/\d+/g) || []).map(Number);
    cherches.forEach(v => { if (v !== 1) assert.ok(!nombres.includes(v), `${c.texte} : ${phrase}`); });
  }));
});

test("H1-9 : « 7,25 h » — le dessin n'écrit pas les heures entières avant l'élève", () => {
  tirer("H1-9").filter(c => c.forme === "dc-virgule").forEach(c => {
    const dessin = A.dessinerImage(C.avecMiroirs(c, C.aideDe(c))).replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(net(dessin), new RegExp(`(^|\\s)${c.reponse[0]} h`), c.texte);
  });
});

test("O2-1 : jamais plus de parts dessinées qu'il n'y en a", () => {
  let vus = 0;
  ["O2-1", "O2-2", "O2-3"].forEach(cle => tirer(cle, 80).filter(c => c.px.op === "÷" && /range|remplir|combien de/i.test(c.texte)).forEach(c => {
    const image = c.px.image.blocs[0].schema;
    if (!/On cherche combien/.test(image.lu)) return;
    vus += 1;
    const parts = image.formes.filter(x => x.r);
    assert.ok(parts.length <= c.px.resultat, c.texte);
    assert.equal(image.formes.filter(x => x.m && x.m.some(m => m.t === "…")).length, 1, c.texte);
  }));
  assert.ok(vus > 5);
});

test("L2-9 : chaque énoncé et chaque réponse se relisent en entier chez le professeur", () => {
  const espace = t => net(t).replace(/[𝑎𝑦𝑛]/gu, "𝑥");
  tirer("L2-9").forEach(c => {
    const ecrit = c.cases ? c.attendus.join("/").replace(/-/g, "−") : String(c.reponse).replace("-", "−");
    const [rate] = P.ratesDe(P.noterRate(P.creerParcours(), {module: "L2", niveau: 9, texte: c.texte, ecrit, attendue: ecrit, activite: 1}, {aujourdhui: "2026-12-24", minute: 600}).rates);
    assert.equal(espace(rate.texte), espace(c.texte));
    if (/^\(/.test(c.texte)) assert.match(net(rate.attendue), /^\(.+\)\(\d*. [+−] \d+\)$/u, c.texte);
  });
});

test("H1-8 : 365 jours pour une année non bissextile", () => {
  const annees = tirer("H1-8").filter(c => /année/.test(c.texte));
  assert.deepEqual([...new Set(annees.map(c => `${/non bissextile/.test(c.texte)} ${c.reponse}`))].sort(), ["false 366", "true 365"]);
  assert.ok(annees.every(c => /bissextile/.test(c.texte)));
});

test("« 1 h 70 min » reste faux, et l'élève sait pourquoi", () => {
  const cas = [["H1-3", "130 min", [1, 70], "70 min dépasse une heure. 60 min, c’est 1 h. J’écris 2 h 10 min."], ["H1-7", "130 s", [1, 70], "70 s dépasse une minute. 60 s, c’est 1 min. J’écris 2 min 10 s."],
    ["H1-9", "50 h", [1, 26], "26 h dépasse un jour. 24 h, c’est 1 j. J’écris 2 j 2 h."]];
  cas.forEach(([cle, debut, reponse, texte]) => {
    const c = tirer(cle, 200, 12).find(x => net(x.texte).startsWith(`${debut} =`));
    assert.equal(C.estJuste(c, reponse, reponse.join("/")), false);
    assert.equal(net(C.diagnostiquer(c, reponse, reponse.join("/")).texte), texte);
    assert.equal(net(C.motConfondu(c, C.lireReponseDe(c, reponse.join("/")))), texte.split(". ")[0] + ".");
    assert.equal(C.motConfondu(c, c.reponse), "");
  });
});

test("les tuiles à toucher portent la lettre du calcul (𝑎, 𝑦, 𝑛)", () => {
  const page = fs.readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  const tuiles = fs.readFileSync(new URL("../outils/calcul_mental/defi_calcul_tuiles.js", import.meta.url), "utf8");
  assert.match(page, /TUILES\.monter\(\{lieu, termes: etape\.geste\.tuiles, lettre: question\.calcul\.lettre,/);
  assert.match(tuiles, /X = lettre \|\| "𝑥";/u);
  assert.ok(tirer("L2-6").some(c => c.lettre && c.lettre !== "𝑥"));
});
