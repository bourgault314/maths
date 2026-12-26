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

test("l'axe n'écrit pas les minutes de la réponse : le dernier bond se cherche (« 7 h 50 + 33 min »)", () => {
  // (Gwenaël, 26/12/2026 : « 8 h », puis « 23 min », et la réponse était lue.)
  let vus = 0;
  ["H1-6", "H1-9"].forEach(cle => TIRES[cle].filter(q => /^(du-minutes|du-heures|dc-ajoute)$/.test(q.forme)).forEach(q => {
    vus += 1;
    const {temps} = CORE.imageDe(q).blocs.find(b => b.temps);
    const [trou] = temps.bonds[temps.bonds.length - 1].n;
    assert.deepEqual([trou.t, trou.vu, trou.cache], ["?", String(q.reponse[1]), 1], net(q.texte));
    assert.doesNotMatch(net(CORE.niveauDe(cle).module.aide(q).consigne || ""), new RegExp(`\\bet ${q.reponse[1]} min`), net(q.texte));
  }));
  assert.ok(vus > 30, String(vus));
});

test("chaque dessin se dessine, avec et sans la réponse", () => {
  CLES.forEach(cle => TIRES[cle].forEach(q => [CORE.imageDe(q), CORE.niveauDe(cle).module.aide(q)].forEach(image => {
    const svg = AIDES.dessinerImage(image);
    assert.match(svg, /^<svg/, net(q.texte));
    assert.doesNotMatch(svg, /NaN|undefined/, net(q.texte));
  })));
});

// L'horloge, puis la droite graduée (Gwenaël, 23/12/2026 : « avant
// l'abstrait, passer par le concret », en plus des aides d'avant).
const ANIMATIONS = require("../outils/calcul_mental/defi_calcul_animations.js");
const lu = dessin => (dessin.match(/<text[^>]*>.*?<\/text>/g) || []).map(t => net(t.replace(/<[^>]+>/g, "")));
const nomDe = image => TYPES.nomDeLAide("", CORE.outilDe(image), {image});
const CONCRETES = ["H1-1", "H1-2", "H1-3", "H1-4", "H1-8"];

test("l'aide d'avant reste, l'horloge vient en plus et passe la première", () => {
  CLES.forEach(cle => TIRES[cle].forEach(q => {
    const noms = [CORE.imageDe(q), ...CORE.autresFaconsDe(q)].map(nomDe);
    assert.equal(new Set(noms).size, noms.length, `${q.texte} : ${noms}`);
    if (!CONCRETES.includes(cle)) assert.equal(noms.length, 1, q.texte);
    if (noms.includes("Horloge")) assert.equal([...noms].sort((a, b) => TYPES.rangDeLAide(a) - TYPES.rangDeLAide(b))[0], "Horloge");
  }));
  const aides = (cle, texte) => { const q = TIRES[cle].find(x => net(x.texte) === texte); return [CORE.imageDe(q), ...CORE.autresFaconsDe(q)].map(nomDe).sort().join(); };
  assert.equal(aides("H1-1", "une demi-heure = □ min"), "Droite,Horloge");
  assert.equal(aides("H1-1", "1 h = □ quarts d’heure"), "Barre,Droite,Horloge");
  assert.equal(aides("H1-1", "1 jour = □ h"), "Droite");
  assert.equal(aides("H1-2", "De 15 h 45 à 16 h 15 : □ min"), "Droite,Horloge");
  assert.equal(aides("H1-3", "2 h 20 min = □ min"), "Barre,Horloge");
  assert.equal(aides("H1-3", "3 h 20 min = □ min"), "Barre", "pas quatre horloges");
  assert.equal(aides("H1-4", "De 15 h 40 à 16 h 05 : □ min"), "Axe,Horloge");
  assert.equal(aides("H1-8", "0,25 h = □ min"), "Droites,Horloge");
});

test("l'horloge et la droite n'écrivent pas la réponse à trouver", () => {
  CONCRETES.forEach(cle => TIRES[cle].forEach(q => CORE.autresFaconsDe(q).forEach(facon => {
    const bloc = facon.blocs[0];
    const cherche = bloc.graduee || (bloc.cadran && bloc.cadran.tour.some(([, t]) => t.some(m => m.cache !== undefined)));
    const textes = lu(AIDES.dessinerImage(facon));
    if (cherche) assert.ok(textes.some(t => /[?□]/.test(t)) || bloc.graduee && !JSON.stringify(facon.blocs).includes("cache"), `${q.texte} : ${textes}`);
    if (cherche && !Array.isArray(q.reponse) && q.reponse > 12) assert.ok(!textes.includes(String(q.reponse)) && !textes.includes(`${q.reponse} min`), `${q.texte} : ${textes}`);
  })));
});

test("« On te montre » : l'aiguille tourne, le tour se déroule, la réponse arrive à la fin", () => {
  let vus = 0;
  CONCRETES.forEach(cle => TIRES[cle].forEach(q => CORE.autresFaconsDe(q).forEach(facon => {
    const etapes = ANIMATIONS.etapesDe(CORE.imageDeFacon(q, facon));
    assert.ok(etapes && etapes.length >= 3, q.texte);
    etapes.forEach((e, i) => {
      assert.match(e.phrase, /^[A-ZÀ-Ý0-9].*\.$/u, e.phrase);
      const dessin = AIDES.dessinerImage(e.image);
      assert.ok(!/NaN|undefined/.test(dessin), `${q.texte}, étape ${i}`);
      assert.equal(e.vus > 0, i === etapes.length - 1, `${q.texte} : la réponse seulement à la dernière étape`);
    });
    // La dernière phrase dit la réponse.
    const fin = net(etapes[etapes.length - 1].phrase);
    const attendus = [].concat(q.reponse).filter(r => r > 12);
    if (cle !== "H1-8" && !/quarts|demi-heures/.test(q.texte)) attendus.forEach(r => assert.ok(fin.includes(String(r)), `${q.texte} : ${fin}`));
    vus += 1;
  })));
  assert.ok(vus > 200, String(vus));
});

test("le tour déroulé reste dans le cadre, à tout moment", () => {
  const q = TIRES["H1-4"].find(x => net(x.texte) === "De 15 h 40 à 16 h 05 : □ min");
  const film = ANIMATIONS.etapesDe(CORE.autresFaconsDe(q)[0]);
  for (let u = 0; u <= 1.0001; u += 0.05) {
    const cadran = Object.assign({}, film[1].image.blocs[0].cadran, {u: Math.min(1, u)});
    const dessin = AIDES.dessinerImage(Object.assign({}, film[1].image, {blocs: [{cadran}]}));
    const [, , W, H] = /viewBox="([^"]+)"/.exec(dessin)[1].split(" ").map(Number);
    [...dessin.matchAll(/[ML] (-?[\d.]+) (-?[\d.]+)/g)].forEach(([, x, y]) => assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, `u = ${u} : ${x} ; ${y}`));
  }
});

// (Relecture de Codex du 23/12 : 30 min et 5 min avaient la même longueur.)
test("l'axe du temps : le bond le plus long est la durée la plus longue ; coupé à partir de 2 h", () => {
  const minutes = t => { const m = /^(\d+) (min|h)$/.exec(net(t)); return Number(m[1]) * (m[2] === "h" ? 60 : 1); };
  let vus = 0;
  Object.keys(ETOILES).forEach(cle => {
    for (let graine = 1; graine <= 80; graine += 1) CORE.genererTentative(cle, {graine}).forEach(c => (c.px.image.blocs || []).filter(b => b.temps && b.temps.bonds.length > 1).forEach(({temps}) => {
      vus += 1;
      const bonds = temps.bonds.map(b => ({m: minutes(b.n.map(x => x.vu ?? x.t).join("")), l: b.l, coupe: Boolean(b.coupe)}));
      if (bonds.some(b => b.m === 720)) return;
      bonds.forEach(a => bonds.forEach(b => {
        if (a.m === b.m) assert.equal(a.l, b.l, `${cle} ${net(c.texte)}`);
        if (a.m > b.m) assert.ok(a.l > b.l + 1, `${cle} ${net(c.texte)} : ${a.m} min, ${a.l} ; ${b.m} min, ${b.l}`);
      }));
      bonds.forEach(b => assert.equal(b.coupe, b.m > 60, `${cle} ${net(c.texte)} : l'axe coupé`));
    }));
  });
  assert.ok(vus > 300);
});

// (Contrôle du 23/12 : le « ? » de l'horloge restait « ? » pendant la frappe.)
test("horloge et droite : jamais plus d'un « ? », et il recopie ce que l'élève tape", () => {
  let vus = 0;
  Object.keys(ETOILES).forEach(cle => {
    for (let graine = 1; graine <= 60; graine += 1) CORE.genererTentative(cle, {graine}).forEach(c => CORE.autresFaconsDe(c).forEach(facon => {
      const svg = AIDES.dessinerImage(facon);
      const points = (svg.match(/>\?</g) || []).length;
      if (!points) return;
      vus += 1;
      assert.equal(points, 1, `${cle} ${net(c.texte)}`);
      assert.match(svg, /class="dc-miroir"[^>]*data-case="seul"/, `${cle} ${net(c.texte)}`);
    }));
  });
  assert.ok(vus > 100);
});

// Un élève ne doit jamais voir son travail refusé parce qu'il est trop lourd :
// le plus gros parcours possible (chaque champ à sa plus grande largeur) garde
// 10 000 octets et 400 clés de libres. Rouge ici : relever le plafond de
// lib/applis.php AVANT d'ajouter des étoiles, et le déposer avant la page.
test("la place sur le serveur : le plus gros parcours possible garde une marge", async () => {
  const {majorantParChamp} = await import("../scripts/generer-parcours-reference-defi-calcul.mjs");
  const catalogue = readFileSync(new URL("../_serveur/public/lib/applis.php", import.meta.url), "utf8");
  const plafond = nom => Math.max(...[...catalogue.matchAll(new RegExp(`'${nom}' => (\\d+),`, "g"))].map(m => Number(m[1])));
  const {cles, octets} = P.mesurer(majorantParChamp());
  assert.ok(octets <= plafond("octets_max") - 10000, `${octets} octets pour ${plafond("octets_max")}`);
  assert.ok(cles <= plafond("cles_max") - 400, `${cles} clés pour ${plafond("cles_max")}`);
});
