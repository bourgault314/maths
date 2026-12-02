// Lot EN11 (02/12/2026) — le test académique d'automatismes de 3e (académie de La Réunion), en plus de l'outil Eduscol :
// - le sujet officiel reprend EXACTEMENT les 33 questions de Grist (énoncé montré à l'élève, quatre réponses dans l'ordre
//   A-D de Grist, bonne réponse, explication de chaque piège), relevées dans evaluations-nationales-3e-academique-grist.json ;
//   cinq explications sont tournées pour la vue prof (Q3 A, C, D et Q18 D : « l'élève … » ; Q24 A : sans « s'il ») ;
// - 2 000 jumeaux stricts : jamais le sujet officiel, 4 réponses différentes, une seule juste RECALCULÉE ici, chaque piège
//   de Grist présent et expliqué, aucun « undefined » ; Q29 : « La situation 1 » à « La situation 4 » restent rangées et la
//   bonne réponse change de place ;
// - pas de repères (pas de groupe), son groupe « Le test de l'académie » sur l'accueil, un réglage pour le masquer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
require("../outils/evaluations_nationales/en_commun.js");
require("../outils/evaluations_nationales/reglages.js");
require("../outils/evaluations_nationales/sujets/3e_academique.js");
const { hasard, construire } = globalThis.EN;
const S = globalThis.EN_SUJETS["3e-academique"];
const lire = (c) => readFileSync(new URL("../" + c, import.meta.url), "utf8");
const GRIST = JSON.parse(lire("tests/evaluations-nationales-3e-academique-grist.json")).questions;

const EXPOSANTS = { "−": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const texte = (h) => String(h ?? "")
  .replace(/<svg[\s\S]*?aria-label="([^"]*)"[\s\S]*?<\/svg>/g, "[$1]")
  .replace(/<sup>([^<]*)<\/sup>/g, (m, x) => [...x].map((ch) => EXPOSANTS[ch] || ch).join(""))
  .replace(/<span class="frac"><span>([^<]*)<\/span><span>([^<]*)<\/span><\/span>/g, "$1/$2")
  .replace(/<[^>]+>/g, "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
// Les explications tournées pour la phrase de la vue prof (« Ce choix montre souvent que l'élève … ») : le texte de Grist
// commençait par un nom (« Écriture égale… », « Signe de l'exposant inversé… », « Décalage… », « Erreur de calcul… »).
const TOURNEES = {
  "3A": "Donne une écriture égale au nombre, mais non scientifique : le coefficient 48 dépasse 10.",
  "3C": "Inverse le signe de l’exposant : le nombre est inférieur à 1, mais la puissance choisie l’agrandit.",
  "3D": "Compte un rang de trop en décalant la virgule.",
  "18D": "Additionne 45 et 65 sans la retenue (100) : une fragilité en calcul posé plutôt qu’une méconnaissance de la propriété.",
  // Grist : « comme s’il cherchait » — pas de mot genré dans ce qui parle d'un élève (règle de Gwenaël du 08/11).
  "24A": "Utilise une différence de carrés, comme pour chercher un côté de l’angle droit.",
};
const officiel = () => construire(S, hasard(1), S.officiels[0], null);

test("EN11 : 33 questions en cinq domaines (14 + 10 + 4 + 3 + 2), numéros et codes de Grist, pas de repères", () => {
  assert.equal(S.questions.length, 33);
  assert.deepEqual(S.questions.map((q) => q.num), Array.from({ length: 33 }, (_, i) => i + 1));
  const DOM = { "Nombres et calculs": "NC", "Espace et géométrie": "EG", "Données et probabilités": "DP", "Proportionnalité et fonctions": "PF", "Pensée informatique": "PI" };
  for (const g of GRIST) {
    const q = S.questions.find((x) => x.num === g.numero);
    assert.equal(q.domaine, DOM[g.domaine], `Q${g.numero}`);
    assert.equal(q.code, g.code, `Q${g.numero}`);
    assert.ok(q.competence && q.entrainement && q.entrainement.url.startsWith("/automatismes/?notions="), `Q${g.numero}`);
  }
  assert.deepEqual(Object.values(S.domaines), Object.keys(DOM));
  assert.equal(S.seuils, null);
  assert.match(S.sansReperes, /pas de groupe/);
  assert.equal(S.famille, "Test de l’académie");
  assert.equal(S.officiels.length, 1);
  assert.equal(S.officiels[0].titre, "Le test de novembre 2026");
  assert.notEqual(S.jumeaux, false, "le test a ses jumeaux");
});

test("EN11 : le sujet officiel reprend exactement Grist (énoncé montré à l'élève, réponses A-D, bonne réponse, pièges)", () => {
  const its = officiel();
  assert.equal(its.length, 33);
  for (const it of its) {
    const g = GRIST.find((x) => x.numero === it.q.num), ou = `Q${it.q.num}`;
    assert.equal(texte(it.g.enonce), g.enonce_affiche, `${ou} : énoncé`);
    assert.deepEqual(it.choix.map((c) => texte(c.html)), g.propositions, `${ou} : réponses dans l'ordre de Grist`);
    it.choix.forEach((c, k) => {
      const L = "ABCD"[k];
      assert.equal(c.juste, g.bonne_reponse === L, `${ou} ${L} : bonne réponse`);
      if (!c.juste) assert.equal(texte(c.erreur), TOURNEES[it.q.num + L] || g.erreurs[L], `${ou} ${L} : explication`);
    });
  }
  // Les huit figures sont là (Q15, Q16, Q17, Q23, Q24, Q29, Q32, Q33), et seulement elles.
  assert.deepEqual(its.filter((it) => it.g.figure).map((it) => it.q.num), [15, 16, 17, 23, 24, 29, 32, 33]);
});

// La bonne réponse recalculée depuis l'énoncé (ou les nombres de la figure, lus dans sa description).
const n = (t) => Number(String(t).replace(/−/g, "-").replace(/\s/g, "").replace(",", "."));
const fracVal = (t) => { const [a, b] = t.split("/").map(n); return a / b; };
// Q15 et Q16 : la place du point, lue sur la figure (la croix et les graduations écrites), jamais dans sa description.
function lirePoint(num, svg) {
  const textes = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2], t: m[3] }));
  const croix = [...svg.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="[^"]*" stroke-width="3"\/>/g)][0].slice(1).map(Number);
  const cx = (croix[0] + croix[2]) / 2, cy = (croix[1] + croix[3]) / 2; // le centre de la croix (deux traits épais)
  const nombres = textes.filter((t) => /^−?\d+$/.test(t.t) && t.t !== "0");
  const lin = (l, cle, pos) => { const a = l[0], b = l[l.length - 1]; return n(a.t) + ((pos - a[cle]) * (n(b.t) - n(a.t))) / (b[cle] - a[cle]); };
  const ecrire = (v) => (v < 0 ? "−" : "") + String(Math.abs(Math.round(v * 2) / 2)).replace(".", ",");
  if (num === 15) return ecrire(lin(nombres, "x", cx)); // graduations entières écrites sous la droite
  // Q16 : les abscisses écrites sous l'axe (toutes sur la même ligne), les ordonnées à gauche (écrites 5 px sous leur trait).
  const compte = new Map();
  for (const t of nombres) compte.set(t.y, (compte.get(t.y) || 0) + 1);
  const yAxe = [...compte].sort((a, b) => b[1] - a[1])[0][0];
  return `(${ecrire(lin(nombres.filter((t) => t.y === yAxe), "x", cx))} ; ${ecrire(lin(nombres.filter((t) => t.y !== yAxe), "y", cy + 5))})`;
}
function attendue(num, E, F, choix, FIG) {
  let m;
  switch (num) {
    case 1: m = E.match(/nombre (\d+,5)/); return (x) => Math.abs(fracVal(x) - n(m[1])) < 1e-9;
    case 2: m = E.match(/fraction (\d+)\/(\d+)/); return (x) => Math.abs(n(x) - n(m[1]) / n(m[2])) < 1e-9;
    case 3: m = E.match(/de (0,\d+)/); return (x) => { const [c, e] = x.split(" × 10"); const p = Number(e.replace("⁻", "-").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(d))); return n(c) >= 1 && n(c) < 10 && Math.abs(n(c) * 10 ** p - n(m[1])) < 1e-12; };
    case 4: { const v = choix.map(n); return (x) => n(x) === Math.max(...v); }
    case 5: m = E.match(/Calculer −(\d) \+ (\d) × \(−(\d)\)/); return (x) => n(x) === -m[1] + m[2] * -m[3];
    case 6: m = E.match(/Calculer (\d) \+ (\d) × 10²/); return (x) => n(x) === +m[1] + 100 * m[2];
    case 7: m = E.match(/(\d+)\/(\d+) \+ (\d+)\/(\d+)/); return (x) => Math.abs(fracVal(x) - (m[1] / m[2] + m[3] / m[4])) < 1e-9;
    case 8: m = E.match(/de (\d+)/); return (x) => n(x) === m[1] / 4;
    case 9: m = E.match(/de (\d+)²/); return (x) => n(x) === m[1] ** 2;
    case 10: m = E.match(/nombre ([\d ]+) est/); { const N = n(m[1]); return (x) => N % n(x.match(/\d+/)[0]) === 0; }
    case 11: m = E.match(/(\d+)(\w) \+ (\d+) − (\d+)\w \+ (\d+)/); return (x) => x === `${m[1] - m[4]}${m[2]} + ${+m[3] + +m[5]}`;
    case 12: m = E.match(/= −(\d+), .* \w² \+ (\d+)\w/); return (x) => n(x) === m[1] ** 2 - m[2] * m[1];
    case 13: m = E.match(/de (\d+)(\w) \+ (\d+)/); return (x) => x === `${m[1]}(${m[2]} + ${m[3] / m[1]})`;
    case 14: m = E.match(/(\d+)\w \+ (\d+) = (\d+)/); return (x) => n(x) === (m[3] - m[2]) / m[1];
    case 15: case 16: { const v = lirePoint(num, FIG); return (x) => x === v; }
    case 17: m = F.match(/angle droit codé en (\w)/); return (x) => x === `isocèle et rectangle en ${m[1]}.`;
    case 18: m = E.match(/mesurent (\d+)° et (\d+)°/); return (x) => n(x.replace("°", "")) === 180 - m[1] - m[2];
    case 19: m = E.match(/(\d+,5) h/); return (x) => n(x.replace(" min", "")) === n(m[1]) * 60;
    case 20: m = E.match(/longueur de (\d+) (c?m) et une largeur de (\d+)/); return (x) => x === `${2 * (+m[1] + +m[3])} ${m[2]}`;
    case 21: m = E.match(/base de (\d+) cm .* de (\d+) cm/); return (x) => n(x.replace(" cm²", "")) === (m[1] * m[2]) / 2;
    case 22: m = E.match(/(\d+) cm de long, (\d+) cm de large et (\d+) cm/); return (x) => n(x.replace(" cm³", "")) === m[1] * m[2] * m[3];
    case 23: {
      m = E.match(/le point (\w) en (\w), .* triangle (\w)(\w)O/);
      // Image par la translation de vecteur P→Q : on se repère sur l'hexagone (A à 60°, B à 120°… F à 0°), O au centre.
      const H = "ABCDEF", p = (L) => (L === "O" ? [0, 0] : [Math.cos(((60 + 60 * H.indexOf(L)) * Math.PI) / 180), Math.sin(((60 + 60 * H.indexOf(L)) * Math.PI) / 180)]);
      const v = [p(m[2])[0] - p(m[1])[0], p(m[2])[1] - p(m[1])[1]];
      const image = [m[3], m[4], "O"].map((L) => { const q = [p(L)[0] + v[0], p(L)[1] + v[1]]; return [..."ABCDEFO"].find((K) => Math.hypot(p(K)[0] - q[0], p(K)[1] - q[1]) < 1e-9); });
      return (x) => [...x.replace("Le triangle ", "")].sort().join("") === image.slice().sort().join("");
    }
    case 24: m = E.match(/On sait que (\w\w) = (\d) cm et (\w\w) = (\d) cm\. Quelle égalité permet de calculer (\w\w)/); return (x) => x === `${m[5]}² = ${m[2]}² + ${m[4]}²`;
    case 25: m = E.match(/contient (\d+) boules .* et (\d+) boules/); return (x) => Math.abs(fracVal(x) - m[1] / (+m[1] + +m[2])) < 1e-9;
    case 26: m = E.match(/groupe de (\d+) élèves, (\d+) /); return (x) => n(x.replace(" %", "")) === (100 * m[2]) / m[1];
    case 27: m = E.match(/: (\d+) ; (\d+) ; (\d+)\./); return (x) => n(x) === (+m[1] + +m[2] + +m[3]) / 3;
    case 28: { const v = E.match(/: ([\d ;]+)\./)[1].split(" ; ").map(Number).sort((a, b) => a - b); return (x) => n(x) === v[2]; }
    case 30: m = E.match(/Je paye (\d+) €.* j’achète (\d+) de/); { const nb = { deux: 2, trois: 3, quatre: 4 }[E.match(/J’achète (\w+)/)[1]]; return (x) => n(x.replace(" €", "")) === (m[1] / nb) * m[2]; }
    case 31: m = E.match(/coûte (\d+) €/); return (x) => n(x.replace(" €", "")) === m[1] * 0.8;
    case 32: { const N = +E.match(/nombre (\d+)/)[1], [, a, b] = F.match(/Résultat − (\d+), .* Résultat \* (\d+)/); return (x) => n(x) === (N - a) * b; }
    case 33: m = E.match(/en ([A-E])(\d)/); { const c = "ABCDE".indexOf(m[1]); return (x) => x === `=${"ABCDE"[c - 2]}${m[2]}*${"ABCDE"[c - 1]}${m[2]}`; }
    default: return null;
  }
}

test("EN11 : 2 000 jumeaux stricts — jamais l'officiel, 4 réponses différentes, une seule juste (recalculée), les pièges de Grist", () => {
  const off = new Map(officiel().map((it) => [it.q.num, it]));
  const sig = (it) => it.g.enonce + (it.g.figure || "") + it.choix.map((c) => c.html).sort().join("|");
  const premierMot = (x) => texte(x.erreur).split(" ")[0];
  const places29 = [0, 0, 0, 0];
  for (let graine = 2; graine <= 2001; graine++) {
    for (const it of construire(S, hasard(graine), null, null)) {
      const num = it.q.num, ou = `Q${num} graine ${graine}`, o = off.get(num);
      const tx = it.choix.map((c) => texte(c.html));
      assert.equal(new Set(tx).size, 4, `${ou} : ${tx.join(" | ")}`);
      assert.equal(it.choix.filter((c) => c.juste).length, 1, ou);
      assert.notEqual(sig(it), sig(o), `${ou} : c'est le sujet officiel`);
      const tout = [it.g.enonce, it.g.figure || "", ...it.choix.flatMap((c) => [c.html, c.erreur])].join(" ");
      assert.ok(!/undefined|NaN|null|Infinity/.test(tout), `${ou} : ${texte(tout)}`);
      for (const c of it.choix) if (!c.juste) assert.ok(texte(c.erreur).length > 10, `${ou} : piège sans explication`);
      // Correctif EN11 (vérification Codex du 02/12) : quand les réponses sont des nombres ou des fractions, quatre VALEURS
      // différentes (Q7 donnait 3/12 et 2/8, deux pièges qui valent 1/4).
      const valeurs = tx.map((t) => (/^−?\d+(,\d+)?$/.test(t) ? n(t) : /^\d+\/\d+$/.test(t) ? fracVal(t) : null));
      if (valeurs.every((v) => v !== null)) assert.equal(new Set(valeurs.map((v) => v.toFixed(9))).size, 4, `${ou} : deux réponses de même valeur — ${tx.join(" | ")}`);
      // Les pièges de Grist sont tous là (même famille : le premier mot de l'explication).
      const familles = new Set(it.choix.filter((c) => !c.juste).map(premierMot));
      for (const f of new Set(o.choix.filter((c) => !c.juste).map(premierMot))) assert.ok(familles.has(f), `${ou} : le piège « ${f} … » manque`);
      // La bonne réponse, recalculée.
      const ok = attendue(num, texte(it.g.enonce), texte(it.g.figure || ""), tx, it.g.figure || "");
      if (ok) {
        const justes = tx.filter(ok);
        assert.deepEqual(justes, [texte(it.choix.find((c) => c.juste).html)], `${ou} : ${texte(it.g.enonce)} → ${tx.join(" | ")}`);
      }
      if (num === 29) {
        assert.deepEqual(tx, ["La situation 1", "La situation 2", "La situation 3", "La situation 4"], ou);
        places29[it.choix.findIndex((c) => c.juste)]++;
      }
    }
  }
  // Q29 : la bonne situation n'est plus toujours la 1.
  for (const p of places29) assert.ok(p > 300, places29.join(" / "));
  // Le recalcul retrouve aussi les bonnes réponses du sujet officiel.
  for (const it of officiel()) {
    const ok = attendue(it.q.num, texte(it.g.enonce), texte(it.g.figure || ""), it.choix.map((c) => texte(c.html)), it.g.figure || "");
    if (ok) assert.deepEqual(it.choix.map((c) => texte(c.html)).filter(ok), [texte(it.choix.find((c) => c.juste).html)], `officiel Q${it.q.num}`);
  }
});

test("EN11 : chaque jumeau varie vraiment (nombres, noms, présentation)", () => {
  const vues = new Map();
  for (let graine = 2; graine <= 1001; graine++)
    for (const it of construire(S, hasard(graine), null, null)) {
      if (!vues.has(it.q.num)) vues.set(it.q.num, new Set());
      vues.get(it.q.num).add(it.g.enonce + (it.g.figure || "") + it.choix.map((c) => c.html).sort().join()); // l'ordre des réponses ne compte pas
    }
  // Les moins variées sont celles où le piège bloque (CONCEPTION-jumeaux-EN11.md) : Q2 et Q19 (4), Q9 (5), Q1 et Q8 (7).
  // Q7 : 7 additions (correctif du 02/12 : les quatre réponses de valeurs différentes).
  const MINI = { 1: 7, 2: 4, 8: 7, 9: 5, 19: 4, 7: 7, 23: 11 };
  for (const [num, v] of vues) assert.ok(v.size >= (MINI[num] || 12), `Q${num} : ${v.size} jumeaux différents`);
});

test("EN11 : la vue prof — aucun mot genré, et une figure ne donne jamais la réponse dans sa description", () => {
  for (let graine = 1; graine <= 400; graine++)
    for (const it of construire(S, hasard(graine), graine === 1 ? S.officiels[0] : null, null)) {
      // « s’il s’agissait » (Q31) est un « il » impersonnel : il ne parle pas de l'élève.
      for (const c of it.choix) if (!c.juste) assert.ok(!/(^|[\s’'(])(il|elle|ils|elles)(?=[\s,.])(?! s’agi)|avec lui|pour lui/i.test(c.erreur), `Q${it.q.num} : ${c.erreur}`);
      if (it.g.figure) {
        const label = it.g.figure.match(/aria-label="([^"]*)"/)[1];
        const bonne = texte(it.choix.find((c) => c.juste).html);
        // Q15 et Q16 : la description dit où est le point (sur une graduation, à un nœud), jamais son abscisse ni ses
        // coordonnées. Les autres figures décrivent ce qu'elles montrent (codage, longueurs, script, tableau), comme l'image.
        if (it.q.num === 15 || it.q.num === 16) assert.ok(!label.includes(bonne) && !/abscisse|coordonnées/.test(label), `Q${it.q.num} : « ${label} » donne « ${bonne} »`);
      }
    }
});

test("EN11 : la page charge le sujet ; l'accueil a son groupe « Le test de l'académie » en tête de l'onglet 3e ; un réglage pour le masquer", () => {
  const html = lire("outils/evaluations_nationales/evaluation.html"), js = lire("outils/evaluations_nationales/evaluation.js");
  const accueil = lire("outils/evaluations_nationales/index.html"), accueilJs = lire("outils/evaluations_nationales/accueil.js");
  assert.match(html, /<script src="\.\/reglages\.js\?v=\d{8}-\d+"><\/script>/);
  assert.match(html, /<script src="\.\/sujets\/3e_academique\.js\?v=\d{8}-\d+"><\/script>/);
  assert.match(accueil, /<script src="\.\/reglages\.js\?v=\d{8}-\d+"><\/script>\n  <script src="\.\/accueil\.js/);
  const liste3e = accueil.slice(accueil.indexOf('<div id="liste-3e"'));
  assert.ok(liste3e.indexOf("Le test de l’académie") < liste3e.indexOf("Pour se positionner"), "en tête de l'onglet 3e");
  assert.ok(liste3e.indexOf('data-sujet="3e-academique"') < liste3e.indexOf("Pour se positionner"));
  // Le réglage : vide aujourd'hui (tout en ligne, choix du 30/11) ; lu par les deux pages.
  assert.deepEqual(globalThis.EN_REGLAGES.masques, []);
  assert.match(js, /const sujet = masques\.includes\(params\.get\("sujet"\)\) \? null : window\.EN_SUJETS\[params\.get\("sujet"\)\];/);
  assert.match(accueilJs, /carte\.hidden = masques\.includes\(carte\.dataset\.sujet\);/);
  // La source : sans lien ni licence (la restitution Grist demande une clé) ; pas de groupe au bilan, pas d'« Indication ».
  assert.match(js, /\$\("#source"\)\.innerHTML = sujet\.sourceHtml \? colle\(sujet\.sourceHtml\)/);
  assert.match(js, /!seuils \? sujet\.sansReperes \|\|/);
  assert.doesNotMatch(S.sourceHtml, /grist|chef_|Etalab/i);
});
