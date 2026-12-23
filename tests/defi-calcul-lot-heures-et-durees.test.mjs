// Lot « les heures et les durées » de Défi calcul (23/12/2026, étude et
// maquettes validées par Gwenaël le 23/12) : le module H1, neuf étoiles du CE1
// à la 6e.
//  - Un calcul s'écrit dans le journal des élèves par le numéro de son
//    écriture et ses nombres (« H6;532;697 ») : un numéro ne change jamais de
//    sens (la table figée à côté de ce fichier).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const TYPES = require("../outils/calcul_mental/defi_calcul_types.js");
const RETENIR = require("../outils/calcul_mental/defi_calcul_retenir.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const FIGEES = JSON.parse(readFileSync(new URL("./defi-calcul-lot-heures-et-durees-ecritures.json", import.meta.url), "utf8"));

const net = t => String(t).replace(/[\s\u00a0\u202f]+/g, " ").trim();
// Clé : nom, ceinture, calculs de « Je tente », nombre de types.
const ETOILES = {
  "H1-1": ["Heures et minutes à savoir", 2, 9, 1], "H1-2": ["Quarts d’heure et demi-heures", 2, 8, 4],
  "H1-3": ["Des heures aux minutes", 3, 6, 2], "H1-4": ["Durées autour de l’heure pile", 3, 6, 3],
  "H1-5": ["Durée entre deux heures", 4, 6, 2], "H1-6": ["Trouver l’heure", 4, 6, 3],
  "H1-7": ["Minutes et secondes", 5, 7, 3], "H1-8": ["Durées à savoir", 6, 12, 1], "H1-9": ["Calculer avec des durées", 6, 8, 4]
};
const CLES = Object.keys(ETOILES);
const TIRES = Object.fromEntries(CLES.map(cle => {
  const vus = new Map();
  for (let g = 1; g <= 60; g += 1) {
    CORE.casDApprendre(cle, {graine: g}).forEach(c => c.calculs.forEach(q => vus.set(q.texte, q)));
    CORE.genererTentative(cle, {graine: g * 7919}).forEach(q => vus.set(q.texte, q));
  }
  return [cle, [...vus.values()]];
}));

// La réponse, recalculée à partir du texte seul (sans le moteur).
const DITS = {"un quart d’heure": 15, "une demi-heure": 30, "trois quarts d’heure": 45};
const instant = t => { if (t === "midi") return 720; if (t === "minuit") return 1440; const m = /^(\d+) h(?: (\d\d))?$/.exec(t); return m && 60 * Number(m[1]) + Number(m[2] || 0); };
function duree(t) {
  if (DITS[t]) return DITS[t];
  const m = /^(?:(\d+(?:,\d+)?) h)?(?: ?(\d+) min)?$/.exec(t);
  return m && t ? Math.round(60 * Number((m[1] || "0").replace(",", ".")) + Number(m[2] || 0)) : null;
}
const secondes = t => { const m = /^(?:(\d+) min)?(?: ?(\d+) s)?$/.exec(t); return 60 * Number(m[1] || 0) + Number(m[2] || 0); };
function resoudre(texte) {
  const t = net(texte);
  let m;
  if ((m = /^De (.+) à (.+) : □(?: h □)? (min|h)$/.exec(t))) {
    const d = instant(m[2]) - instant(m[1]);
    return m[3] === "h" ? d / 60 : t.includes("□ h □") ? [Math.floor(d / 60), d % 60] : d;
  }
  if ((m = /^(.+) = □ j □ h$/.exec(t))) { const h = parseInt(m[1], 10); return [Math.floor(h / 24), h % 24]; }
  if ((m = /^(.+) = □ (?:min □ )?s$/.exec(t))) {
    const s = DITS[m[1]] ? DITS[m[1]] * 60 : m[1] === "1 h" ? 3600 : m[1].split(" + ").reduce((n, x) => n + (DITS[x] ? DITS[x] * 60 : /h/.test(x) ? duree(x) * 60 : secondes(x)), 0);
    return t.includes("min □ s") ? [Math.floor(s / 60), s % 60] : s;
  }
  if ((m = /^(\d+ h(?: \d\d)?) ([+−]) (.+) = □ h □$/.exec(t))) {
    const r = instant(m[1]) + (m[2] === "+" ? 1 : -1) * duree(m[3]);
    return [Math.floor(r / 60), r % 60];
  }
  if ((m = /^(\d+) × (.+) = □ h □ min$/.exec(t))) { const r = Number(m[1]) * duree(m[2]); return [Math.floor(r / 60), r % 60]; }
  if ((m = /^(.+) = □ h □ min$/.exec(t))) { const r = duree(m[1]); return [Math.floor(r / 60), r % 60]; }
  if ((m = /^(.+) = □ min$/.exec(t))) return m[1].split(/ (?=[+−] )/).reduce((n, x) => { const s = /^([+−]) /.exec(x); return n + (s && s[1] === "−" ? -1 : 1) * duree(x.replace(/^[+−] /, "")); }, 0);
  return null;
}

test("neuf étoiles, à leur ceinture, dans la ligne « Heures et durées », chacune avec sa carte et ses types", () => {
  const lignes = CORE.carte().lignes.filter(l => l.nom === "Heures et durées");
  assert.deepEqual(lignes.map(l => [l.etage, l.cles.slice()]), [[2, ["H1-1", "H1-2"]], [3, ["H1-3", "H1-4"]], [4, ["H1-5", "H1-6"]], [5, ["H1-7"]], [6, ["H1-8", "H1-9"]]]);
  CLES.forEach(cle => {
    assert.equal(CORE.niveauDe(cle).niveau.nom, ETOILES[cle][0]);
    assert.ok(RETENIR.carte(cle), `${cle} : sa carte « À retenir »`);
    const types = TYPES.typesDe(cle);
    assert.equal(types.length, ETOILES[cle][3], cle);
    CORE.casDApprendre(cle, {graine: 3}).forEach(c => assert.equal(types.filter(t => TYPES.estDuType(t, c.axes)).length, 1, `${cle} : ${c.axes.join(", ")}`));
  });
});

test("chaque réponse est juste, recalculée à partir du texte seul", () => {
  CLES.filter(cle => !["H1-1", "H1-8"].includes(cle)).forEach(cle => TIRES[cle].forEach(q => {
    const r = resoudre(q.texte);
    assert.notEqual(r, null, `${cle} : ${net(q.texte)} n'est pas relu`);
    assert.deepEqual([q.reponse].flat(), [r].flat(), net(q.texte));
    // Une heure du jour, des minutes toujours sous 60.
    if (Array.isArray(r)) assert.ok(r[0] >= 0 && r[1] >= 0 && r[1] < 60, net(q.texte));
    if (/□ h □$/.test(net(q.texte))) assert.ok(r[0] <= 23, net(q.texte));
  }));
});

test("le par cœur : les valeurs à savoir", () => {
  const valeurs = cle => Object.fromEntries(TIRES[cle].map(q => [net(q.texte).replace(/^Dans (.*) :/, "$1 =").replace("= □", "="), q.reponse]));
  assert.deepEqual(valeurs("H1-1"), FIGEES.savoir["H1-1"]);
  assert.deepEqual(valeurs("H1-8"), FIGEES.savoir["H1-8"]);
});

test("« Je tente » : le même nombre de calculs à chaque fois, jamais deux fois le même", () => {
  CLES.forEach(cle => {
    for (let g = 1; g <= 40; g += 1) {
      const serie = CORE.genererTentative(cle, {graine: g * 104729});
      assert.equal(serie.length, ETOILES[cle][2], `${cle}, graine ${g}`);
      assert.equal(new Set(serie.map(q => q.texte)).size, serie.length, `${cle}, graine ${g}`);
    }
  });
});

test("l'erreur « 1 h = 100 min » et les minutes laissées à 60 ou plus : jamais justes, reconnues", () => {
  let vues = 0;
  CLES.forEach(cle => TIRES[cle].forEach(q => ["cent", "brut"].forEach((quoi, i) => {
    const faux = q.donnees && q.donnees[quoi];
    // (« De 8 h 30 à 8 h 45 » : dans la même heure, compter 100 ne change rien.)
    if (faux === null || faux === undefined || /-meme$/.test(q.forme)) return;
    vues += 1;
    assert.notDeepEqual([faux].flat(), [q.reponse].flat(), net(q.texte));
    const erreur = CORE.niveauDe(cle).module.erreurs[i];
    assert.ok(erreur.test(q, faux), `${net(q.texte)} : ${faux}`);
    assert.doesNotMatch(String(erreur.retour(q, faux)), /undefined|NaN/);
  })));
  assert.ok(vues > 300, String(vues));
});

test("une heure se lit avec deux chiffres aux minutes ; « 5 » et « 05 » sont justes", () => {
  const q = TIRES["H1-6"].find(c => c.reponse[1] < 10);
  assert.match(net(CORE.reponseLisible(q, CORE.reponseEcrite(q))), /^\d+ h 0\d$/);
  const [h, m] = q.reponse;
  [`${h}/${m}`, `${h}/0${m}`].forEach(ecrit => assert.ok(CORE.casesJustes(q, ecrit).every(Boolean), ecrit));
});

test("le journal des calculs ratés : chaque calcul se relit, et les numéros d'écriture sont figés", () => {
  CLES.forEach(cle => TIRES[cle].forEach(q => {
    const p = P.noterRate(P.creerParcours(), {module: "H1", niveau: Number(cle.split("-")[1]), texte: q.texte, ecrit: q.cases ? "3/7" : "12", attendue: CORE.reponseEcrite(q), activite: 1}, {aujourdhui: "2026-12-23", minute: 600});
    const [r] = P.ratesDe(p.rates);
    assert.equal(net(r.texte), net(q.texte));
    assert.equal(net(r.attendue), net(CORE.reponseLisible(q, CORE.reponseEcrite(q))));
  }));
  Object.entries(FIGEES.ecritures).forEach(([court, texte]) => assert.equal(net(CORE.dureeEntiere(court)), texte, court));
  assert.deepEqual([...new Set(Object.keys(FIGEES.ecritures).map(k => Number(k.slice(1).split(";")[0])))].sort((a, b) => a - b), Array.from({length: 17}, (_, i) => i + 1));
  ["H0;1", "H18;1;2", "H6", "Hx", ""].forEach(k => assert.equal(CORE.dureeEntiere(k), null, k));
});

test("chaque dessin se dessine, avec et sans la réponse", () => {
  CLES.forEach(cle => TIRES[cle].forEach(q => [CORE.imageDe(q), CORE.niveauDe(cle).module.aide(q)].forEach(image => {
    const svg = AIDES.dessinerImage(image);
    assert.match(svg, /^<svg/, net(q.texte));
    assert.doesNotMatch(svg, /NaN|undefined/, net(q.texte));
  })));
});
