// Lot « aides concrètes » de Défi calcul (23/12/2026), demandé par Gwenaël :
// « avant l'abstrait, passer par le concret » ; les jetons s'échangent, 10
// contre 1 et 1 contre 10 ; un « ? » simple, sans case.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const tirer = cle => {
  const niveau = CORE.niveauDe(cle).niveau, vus = new Map();
  for (let g = 1; g <= 10; g += 1) niveau.composer(CORE.mulberry32(g), 30, []).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
};

test("les jetons, à côté du boulier : le bon départ, le bon nombre de gestes, jamais la réponse avant la fin", () => {
  ["A4-2", "A5-1", "A6-1", "A10-2"].forEach(cle => {
    const avec = tirer(cle).map(c => [c, CORE.manipulationsDe(c).find(o => o.outil === "jetons")]).filter(([, o]) => o);
    assert.ok(avec.length > 3, `${cle} : ${avec.length}`);
    avec.forEach(([c, o]) => {
      // (321 − 9 : − 10, puis + 1, chaque pas a son sens.)
      const change = o.pas.reduce((s, p) => s + p.chiffre * 10 ** p.rang * (p.signe || o.signe), 0);
      assert.equal(o.depart + change, c.reponse, c.texte);
      assert.ok(o.colonnes.length >= 2 && !o.consigne.includes(` ${c.reponse} `), c.texte);
    });
  });
});

test("le « ? » d'un calcul écrit dans le dessin n'a pas de case autour", () => {
  const svg = AIDES.dessinerImage({outil: "partage", n: 72, d: 3, morceaux: [60, 12], masque: true});
  const points = [...svg.matchAll(/<rect ([^>]*)\/><text[^>]*>\?<\/text>/g)].filter(m => /stroke="(?!none)/.test(m[1]));
  assert.ok(/\?/.test(svg));
  assert.equal(points.length, 0, points.map(m => m[0]).join("\n"));
});

// Relecture du 24/12/2026.
const net = t => t.replace(/<[^>]*>/g, "").replace(/[\s\u00a0\u202f]/g, "");
const textes = svg => [...svg.matchAll(/<text(?:\s[^>]*)?>((?:(?!<\/text>).)*)<\/text>/g)].map(m => net(m[1])).filter(Boolean);
function etapesDe(calcul) {
  const e = CORE.dessinAEtapesDe(calcul) || CORE.pasAPasDe(calcul);
  const fin = CORE.imageDe(calcul);
  if (!e || !e.dessins || e.tape) return [];
  return e.etapes.map((etape, i) => {
    const derniere = i === e.etapes.length - 1;
    const demande = derniere ? {texte: calcul.texte, reponse: calcul.reponse, ecrite: calcul.ecrite, attendus: calcul.attendus} : etape;
    const apres = e.dessins[i + 1] || fin;
    return {demande, apres: AIDES.dessinerImage(apres),
      dessin: AIDES.dessinerImage(AIDES.dessinQuiSeRemplit(e.dessins[i], apres, demande, CORE.miroirsDEtape, e.etapes.slice(0, i).map(z => z.reponse)))};
  }).filter((_, i) => !e.etapes[i].geste && !e.etapes[i].choix);
}

test("ce que l'élève tape s'écrit à sa place : le dessin d'après montre le même nombre au même endroit", () => {
  const VIDES = /<(text|tspan)((?:\s[^>]*)?class="dc-miroir"[^>]*)>[^<]*<\/\1>/g;
  let remplis = 0;
  ["M10-1", "M10-2", "A2-3", "A2-5", "A7-2", "A9-1", "M6-1", "M13-1", "X1-3"].forEach(cle => {
    tirer(cle).slice(0, 12).forEach(calcul => etapesDe(calcul).forEach(({demande, dessin, apres}) => {
      if (!Number.isFinite(demande.reponse) || demande.reponse < 0) return;
      const ecrit = demande.reponse.toLocaleString("fr-FR", {maximumFractionDigits: 9});
      let n = 0;
      const rempli = dessin.replace(VIDES, (tout, b, a) => { n += 1; const avant = /data-avant="([^"]*)"/.exec(a); return `<${b}${a}>§${avant ? avant[1] : ""}${ecrit}</${b}>`; });
      if (!n) return;
      remplis += 1;
      const vus = textes(apres);
      textes(rempli).filter(t => t.includes("§")).forEach(t => assert.ok([t, `+${t}`, `−${t}`].some(v => vus.includes(v.replace(/§/g, ""))), `${cle} ${calcul.texte}, ${demande.texte} : ${t} absent de ${vus.join(" | ")}`));
    }));
  });
  assert.ok(remplis > 60, `${remplis} dessins remplis`);
});

test("un dessin n'écrit pas la réponse : courbe avec un écart de 1, pièces pour 1 = □/10, barre d'un produit égal à la réponse", () => {
  let ecartDeUn = 0;
  tirer("V1-1").forEach(calcul => {
    const {a, b} = calcul.px;
    if (Math.abs(b - a) !== 1) return;
    const courbe = CORE.autresFaconsDe(calcul).find(f => f.nom === "Courbe");
    if (!courbe) return;
    ecartDeUn += 1;
    const signe = `${calcul.reponse < 0 ? "−" : "+"}${Math.abs(calcul.reponse).toLocaleString("fr-FR")}`;
    assert.ok(!textes(AIDES.dessinerImage(courbe)).includes(signe), calcul.texte);
  });
  assert.ok(ecartDeUn > 0);
  ["D1-1", "D1-2"].forEach(cle => tirer(cle).filter(c => /^1\s*=/.test(c.texte)).forEach(calcul => {
    assert.ok(!CORE.autresFaconsDe(calcul).some(f => f.nom === "Pièces"), calcul.texte);
  }));
  tirer("C2-2").forEach(calcul => {
    const barre = CORE.autresFaconsDe(calcul).find(f => f.nom === "Barre");
    const etapes = barre && CORE.etapesDeFacon(calcul, barre);
    if (etapes) assert.notEqual(etapes.etapes[0].reponse, calcul.reponse, calcul.texte);
  });
});

test("les jetons : le nom de l'onglet et la phrase disent le geste montré", () => {
  tirer("A6-1").forEach(calcul => {
    if (!CORE.manipulationsDe(calcul).some(o => o.outil === "jetons")) return;
    assert.ok(!/puis j’avance|puis je recule/.test(CORE.rappelDe(calcul, "jetons")), calcul.texte);
  });
});

test("les pièces : 10c et 1c quand on compte les dixièmes et les centièmes ; 50c pour la moitié d'un euro", () => {
  let vues = 0;
  ["D1-1", "D1-2", "D5-1", "D5-2", "D11-1", "N1-1", "D8-1"].forEach(cle => tirer(cle).forEach(calcul => {
    [CORE.aideDe(calcul), ...CORE.autresFaconsDe(calcul)].filter(f => f && f.outil === "pieces").forEach(f => {
      vues += 1;
      f.groupes.forEach(g => (g.pieces || []).forEach(p => assert.ok((cle === "D8-1" ? [100, 50] : [100, 10, 1]).includes(p.v), `${calcul.texte} : ${p.v}`)));
      assert.doesNotMatch(AIDES.dessinerImage(f), />1?0?1?\s+c</);
      if (f.groupes.some(g => (g.pieces || []).some(p => p.v === 10))) assert.match(AIDES.dessinerImage(f), />10c</);
    });
  }));
  assert.ok(vues > 30);
});

test("une addition part du plus grand nombre : dessin, perles, jetons, étapes (Gwenaël, 24/12/2026)", () => {
  ["A1-1", "A1-8", "A1-9", "A4-1", "A4-2", "A4-3"].forEach(cle => {
    let vus = 0;
    tirer(cle).forEach(calcul => {
      const {n, d} = calcul.donnees;
      // (30 + 57 : les dizaines ensemble d'abord, on ne change rien.)
      if (!/^\d+ \+ \d+ = □$/.test(calcul.texte.replace(/[\u00a0\u202f]/g, " ")) || !(d > n) || n === 0 || (cle.startsWith("A4") && n % 10 === 0)) return;
      vus += 1;
      const aide = CORE.aideDe(calcul);
      if (aide.outil === "droite-sauts") {
        assert.equal(aide.depart, d, calcul.texte);
        assert.equal(aide.sauts.reduce((s, x) => s + x.val, d), calcul.reponse, calcul.texte);
      }
      CORE.manipulationsDe(calcul).forEach(o => assert.equal(o.depart, d, `${calcul.texte}, ${o.outil}`));
      const etapes = CORE.dessinAEtapesDe(calcul);
      if (etapes) assert.equal(etapes.etapes[etapes.etapes.length - 1].reponse, calcul.reponse, calcul.texte);
    });
    assert.ok(vus > 1, `${cle} : ${vus}`);
  });
});

// Trois aides au plus sur un même calcul (choix de Gwenaël, 24/12/2026).
test("les aides en double sont enlevées, jamais la seule qui dessine", () => {
  const page = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  const morceau = (debut, fin) => page.slice(page.indexOf(debut), page.indexOf(fin, page.indexOf(debut)));
  const TYPES = require("../outils/calcul_mental/defi_calcul_types.js");
  const aidesDuCalcul = new Function("CORE", "TYPES", `${morceau("function outilRendu(calcul) {", "const dessineAutrement")}
    ${morceau("function aidesDuCalcul(cle, calcul) {", "function ongletsDuType")} return aidesDuCalcul;`)(CORE, TYPES);
  const vus = {};
  for (const cle of CORE.carte().ordre) for (const calcul of [1, 2, 3].flatMap(graine => CORE.casDApprendre(cle, {graine})).flatMap(c => c.calculs)) {
    const noms = aidesDuCalcul(cle, calcul).map(a => a.nom);
    assert.ok(noms.length <= 3, `${cle} ${calcul.texte} : ${noms}`);
    (vus[cle] ||= {})[calcul.texte.replace(/\s/g, "")] = noms;
  }
  const dans = (cle, nom) => Object.entries(vus[cle]).filter(([, noms]) => noms.includes(nom));
  for (const cle of ["D1-1", "D1-2"]) {
    assert.ok(dans(cle, "Carré").length && dans(cle, "Carré").every(([texte, noms]) => /=□\/10/.test(texte) && !noms.includes("Colorier")), cle);
    assert.ok(dans(cle, "Colorier").length, cle);
  }
  assert.ok(dans("F1-2", "Carré").length && dans("F1-2", "Carré").every(([, noms]) => noms.length === 1));
  assert.ok(dans("A5-1", "Jetons").length && dans("A5-1", "Jetons").every(([, noms]) => !noms.includes("Perles")));
  assert.ok(dans("A4-2", "Jetons").some(([, noms]) => noms.includes("Perles")));
});

// Le 24/12/2026, revenir sur « Jetons » dans D4-1 à D4-3 ne faisait rien : la
// phrase des jetons ne connaissait pas les dixièmes et levait une erreur.
test("la phrase de chaque onglet, dans toutes les étoiles, sans erreur", () => {
  const phrases = {};
  for (const cle of CORE.carte().ordre) for (const calcul of [1, 2, 3].flatMap(graine => CORE.casDApprendre(cle, {graine})).flatMap(c => c.calculs)) {
    const outils = [...CORE.manipulationsDe(calcul).map(m => m.outil), CORE.outilDe(CORE.aideDe(calcul)), ...CORE.autresFaconsDe(calcul).map(CORE.outilDe), null];
    for (const outil of outils) {
      const dit = [CORE.rappelDe(calcul, outil), CORE.phraseCPDe(calcul, outil)];
      dit.filter(Boolean).forEach(phrase => assert.doesNotMatch(phrase, /undefined|NaN|\{|\}/, `${cle} ${calcul.texte} ${outil}`));
      if (outil === "jetons") phrases[calcul.texte.replace(/\s/g, "")] = dit[0];
    }
  }
  const dedans = morceau => Object.values(phrases).some(p => p && p.replace(/\s/g, " ").includes(morceau));
  assert.ok(dedans("J’échange dix centièmes contre un dixième."));
  assert.ok(dedans("J’échange dix unités contre une dizaine."));
});
