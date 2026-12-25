// Lot « la première » de Défi calcul (16/12/2026), partie C : les lignes
// « Trigonométrie » (T1, trois étoiles), « Produit scalaire et cercles »
// (W1, trois) et « Évolutions » (P9, une étoile mélangée) de l'étage 11,
// dans les places réservées au lot A. Pas de montée de version : les places
// et les mots du journal étaient déjà là.
//  - Ce qui fait foi : DEFI-CALCUL-SECONDE-VERIFIEE-ET-PREMIERE.md (lignes 5
//    à 7) et RELECTURE-FABLE-CORRECTIONS-AVANT-CODE.md (P5, P7, P8, P11,
//    P12, P20, P21).
//  - Les valeurs remarquables (0, 1/2, √2/2, √3/2, 1) se CHOISISSENT dans
//    une rangée de cases, comme « Comparer » : la réponse est un code
//    (CORE.TRIGO_DE_CASE).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {part} = require("./morceaux.cjs").morceaux(2); // (un fichier long : en CI, ses étoiles se partagent entre 2 lancements)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[  ]/g, " ");
const SERIES = 2000;
const ETOILES = ["T1-1", "T1-2", "T1-3", "W1-1", "W1-2", "W1-3", "P9-1"];
const NOMS = ["Degrés et radians", "Cosinus et sinus : valeurs remarquables", "Cosinus et sinus sur le cercle trigonométrique", "Produit scalaire en coordonnées", "Produit scalaire : avec l’angle, les normes", "Équation d’un cercle",
  "Les quatre calculs d’évolution"];
const LONGUEURS = {"T1-1": 7, "T1-2": 6, "T1-3": 6, "W1-1": 6, "W1-2": 6, "W1-3": 6, "P9-1": 8};
// (Les deux étoiles de la rangée : la réponse est un code, pas un nombre.)
const RANGEE = ["T1-2", "T1-3"];
const SIGNEES = ["T1-3", "W1-1", "W1-2", "W1-3", "P9-1"];
const fiche = id => CORE.MODULES.find(m => m.id === id);
const cleReponse = c => JSON.stringify(c.attendus || c.reponse);
const fractionDe = c => (typeof c.ecrite === "string" && /^[−-]?\d+\/\d+$/.test(c.ecrite) && !Array.isArray(c.attendus) ? c.ecrite.replace("−", "-").split("/").map(Number) : null);
const reponsesDe = c => (Array.isArray(c.attendus) ? c.attendus : fractionDe(c) || (Array.isArray(c.reponse) ? c.reponse : [c.reponse]));
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g}));
  return DEJA.get(k);
};
function tous(cle, n = 40) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  niveau.imposes.forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}
// (Le mélange : le calcul tel que son étoile d'origine le vérifie.)
const dOrigine = c => (c.origine ? Object.assign({}, c, {module: c.origine.module, niveau: c.origine.niveau}) : c);
const nombres = texte => (espaces(texte).replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, " ").replace(/(\d) (?=\d{3}\b)/g, "$1").match(/\d+(?:,\d+)?/g) || [])
  .map(x => Number(x.replace(",", ".")));
// Règle 16, les exceptions déclarées : le centre du cercle se lit au signe
// près (Fable P7, comme « Produit nul ») ; les codes de la rangée ne sont
// pas des nombres.
const RECOPIE = {"ce-lire": [0, 1]};
// Le journal : le texte, ou serré, ou sans aucune espace (rangeeDe).
const serre = t => String(t).replace(/\((−?[\d□k]+)[  ]; (−?[\d□k]+)\)/g, "($1;$2)").replace(/, /g, ",").replace(/[  ]; /g, ";").replace(/[  ]: /g, ":");
const auJournal = t => [t, serre(t), serre(t).replace(/[   ]/g, "")].find(x => { const m = P.enMorceaux(x); return m && m.length <= 39; });

// ------------------------------------------------------------- la carte

test("« La première » : sept lignes, vingt-quatre étoiles ; les sept dernières dans leurs places ; plus aucune place réservée ; la version 28 (celle de la proportionnalité)", () => {
  assert.deepEqual(CORE.LIGNES[11].map(([nom]) => espaces(nom)), ["Suites", "Second degré", "Dérivation", "Exponentielle", "Trigonométrie", "Produit scalaire et cercles", "Évolutions"]);
  assert.deepEqual(CORE.LIGNES[11].slice(4).map(([, cles]) => [...cles]), [["T1-1", "T1-2", "T1-3"], ["W1-1", "W1-2", "W1-3"], ["P9-1"]]);
  assert.deepEqual(CORE.ORDRE.filter(c => !CORE.NEUVES_EM.includes(c) && !CORE.NEUVES_MO.includes(c) && !CORE.NEUVES_PB.includes(c)).slice(-7), ETOILES);
  ETOILES.forEach((cle, i) => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, 11, cle);
    assert.equal(espaces(CORE.nomCompetence(module.id, niveau.n)), NOMS[i], cle);
  });
  // (Les places du lot A : rien ne bouge dans la progression.)
  assert.deepEqual([P.NIVEAUX.T1, P.NIVEAUX.W1, P.NIVEAUX.P9], [3, 3, 1]);
  assert.ok(CORE.MODULES.every(m => !m.reserve || !["T1", "W1", "P9"].includes(m.id)));
  assert.equal(P.VERSION, 36);
  assert.equal(CORE.VERSION_CARTE, 36);
  // (Fable P21 : « Avec l'angle » attend « Cosinus et sinus remarquables ».)
  assert.equal(CORE.carte().dabord["W1-2"], "T1-2");
});

test("ouverte sans réglage (lot « ouvrir la première ») ; réglée à 11, « La première » a vingt-quatre étoiles", () => {
  const carte = CORE.carte();
  const sans = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-16"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const onze = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-16", palier: 11});
  const premiere = onze.etages.find(e => e.etage === 11);
  assert.equal(premiere.total, 24);
  assert.deepEqual(premiere.lignes.map(l => l.etoiles.length), [4, 5, 6, 2, 3, 3, 1]);
});

test("la page : l'adresse de cache montée ; les copies du professeur identiques", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides", "retenir"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261225-5`)));
  assert.match(page, /defi_calcul\.css\?v=20261225-9/);
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
});

// ------------------------------------------------------------- la rangée

test("la rangée : cinq cases dans le premier quart, neuf sur tout le cercle ; seul un code de la rangée est juste ; il se lit « √3/2 »", () => {
  assert.deepEqual([...CORE.TRIGO_DE_CASE].slice(0, 6), ["", "0", "1/2", "√2/2", "√3/2", "1"]);
  assert.equal(CORE.trigoLu(4), "√3/2");
  assert.equal(CORE.trigoLu(-2), "−1/2");
  assert.equal(CORE.trigoLu("−3"), "−√2/2");
  assert.equal(CORE.trigoLu(7), "2𝑥"); // (lot « les étoiles qui manquent » : à partir de 6, 𝑥, 2𝑥, 𝑥²… de « 𝑥 + 𝑥 ou 𝑥 × 𝑥 »)
  assert.equal(CORE.trigoLu(99), "");
  assert.equal(CORE.caseTrigo("cos(π/3) = □", 0), true);
  assert.equal(CORE.caseTrigo("cos(π/3) = ?", 0), true);
  assert.equal(CORE.caseTrigo("‖u⃗‖ = 4, ‖v⃗‖ = 5, (u⃗, v⃗) = π/3 : u⃗ · v⃗ = □", 0), false);
  tous("T1-2").forEach(c => assert.deepEqual([...c.choix], [1, 2, 3, 4, 5], c.texte));
  tous("T1-3").forEach(c => assert.deepEqual([...c.choix], [-5, -4, -3, -2, 1, 2, 3, 4, 5], c.texte));
  ["T1-1", "W1-1", "W1-2", "W1-3", "P9-1"].forEach(cle => tous(cle, 4).forEach(c => assert.equal(c.choix, undefined, c.texte)));
  const c = tous("T1-2").find(x => espaces(x.texte) === "cos(π/3) = □");
  assert.equal(c.reponse, 2);
  assert.equal(CORE.estJuste(c, 2), true);
  assert.equal(CORE.estJuste(c, 7), false);
  assert.equal(CORE.reponseLisible(c, "2"), "1/2");
  assert.equal(CORE.ecritureDeCase(c.texte, 0, "4"), "√3/2");
  assert.equal(CORE.lectureDeCase(c.texte, 0, ""), "?");
  // (J'écris : la dernière ligne se choisit dans la rangée ; « Sur tout le
  // cercle », la ligne du premier quart aussi ; « Avec l'angle », la ligne
  // du cosinus.)
  RANGEE.forEach(cle => {
    const e = CORE.niveauDe(cle).niveau.apprends.ecris;
    assert.ok(Array.isArray(e.etapes[e.etapes.length - 1].choix), `${cle} : la dernière ligne`);
    assert.ok(Array.isArray(CORE.niveauDe(cle).niveau.apprends.represente.choix), `${cle} : « On te montre »`);
  });
  assert.ok(Array.isArray(CORE.niveauDe("T1-3").niveau.apprends.ecris.etapes[0].choix));
  const angle = CORE.ecrisDuCalcul("W1-2", tous("W1-2").find(x => x.forme === "sa-angle"));
  assert.ok(Array.isArray(angle.etapes[0].choix) && !angle.etapes[angle.etapes.length - 1].choix, "W1-2 : le cosinus se choisit, le produit se tape");
});

// ------------------------------------------------------------- les écritures

test("les textes : le 𝑥 rond, la flèche des vecteurs, pas de « ^chiffre » ; le journal : 39 morceaux au plus (au besoin, sans espaces)", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    assert.doesNotMatch(c.texte, /\^\d/, c.texte);
    assert.doesNotMatch(c.texte, /[a-df-wyz]\d|\dx\b|(^|[^A-Za-zé])x(?![a-z])/, `${c.texte} : le 𝑥 rond`);
    assert.doesNotMatch(c.texte, /(^|[^A-Za-zé])y(?![a-z])/, `${c.texte} : le 𝑦 rond`);
    if (/[uv]\(/.test(c.texte)) assert.fail(`${c.texte} : un vecteur sans flèche`);
    assert.ok(auJournal(c.texte), `${c.texte} : trop long pour le journal`);
  }));
});

// ------------------------------------------------------------- le hasard

const PAUVRES = {"T1-1": {"dr-petit": 12, "dr-grand": 17, "dr-un": 6}, "T1-2": {"cs-cos": 4, "cs-sin": 4, "cs-deg": 10}, "T1-3": {"tc-quart": 6, "tc-neg": 14, "tc-bas": 14},
  "W1-2": {"sa-dev": 25}, "P9-1": {"ev-depart": 25, "ev-deux": 25}};
test("2 000 « Je tente » par étoile : chaque sorte deux fois, chaque modèle, rien de pareil", () => {
  const lignes = [];
  part(ETOILES).forEach(cle => {
    const sortes = CORE.sortesTentative(cle);
    const cible = CORE.cibleTentative(cle).axes;
    const parModele = new Map();
    const parSorte = new Map();
    let rareVu = 0;
    for (let g = 1; g <= SERIES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, LONGUEURS[cle], `${cle} #${g}`);
      sortes.forEach(s => {
        const n = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).length;
        if (s.rare) { assert.ok(n <= 1, `${cle} #${g} : « ${s.nom} » ${n} fois`); rareVu += n; } else assert.equal(n, 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
      });
      const axes = new Set(t.flatMap(c => CORE.axesTentative(cle, c)));
      cible.forEach(a => assert.ok(axes.has(a), `${cle} #${g} : ${a}`));
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : deux fois le même calcul`);
      // (Règle 3 ; la rangée n'a que cinq ou neuf valeurs : des faits.)
      if (!RANGEE.includes(cle)) {
        assert.equal(new Set(t.map(cleReponse)).size, t.length, `${cle} #${g} : deux fois la même réponse (règle 3)`);
        assert.ok(t.filter(c => c.reponse === 1 || c.reponse === -1).length <= 1, `${cle} #${g} : deux 1`);
        t.forEach(c => { if (!Array.isArray(c.attendus)) assert.notEqual(c.reponse, 0, `${cle} : ${c.texte}`); });
      }
      t.forEach(c => {
        const sorte = sortes.find(s => s.n === CORE.sorteDeTentative(cle, c));
        const k = `${sorte.nom}|${(c.donnees && c.donnees.modele) || "—"}`;
        if (!parModele.has(k)) parModele.set(k, {fois: 0, series: new Set(), exemples: []});
        const m = parModele.get(k);
        m.fois += 1;
        m.series.add(g);
        if (m.exemples.length < 3 && !m.exemples.includes(espaces(c.texte))) m.exemples.push(espaces(c.texte));
        if (!parSorte.has(c.forme)) parSorte.set(c.forme, new Set());
        parSorte.get(c.forme).add(c.texte);
      });
    }
    if (sortes.some(s => s.rare)) assert.ok(rareVu > SERIES / 2, `${cle} : le rare sort (${rareVu})`);
    parModele.forEach((m, k) => assert.ok(m.series.size >= SERIES * 0.05, `${cle} « ${k} » : ${m.series.size} séries`));
    parSorte.forEach((textes, forme) => {
      const pauvre = (PAUVRES[cle] || {})[forme];
      assert.ok(textes.size >= (pauvre || 30), `${cle} ${forme} : ${textes.size} calculs`);
    });
    lignes.push(`\n${cle} (${NOMS[ETOILES.indexOf(cle)]}) — ${SERIES} « Je tente »`);
    [...parModele].sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([k, m]) => {
      const [sorte, modele] = k.split("|");
      lignes.push(`| ${sorte} | ${modele} | ${m.fois} | ${m.exemples.join(" · ")} |`);
    });
  });
  if (process.env.TABLEAU) console.log(lignes.join("\n"));
});

test("chaque calcul : juste (vérificateur indépendant), rien qui se lit dans l'énoncé, l'erreur typique donne une autre réponse", () => {
  let n = 0;
  ETOILES.forEach(cle => {
    tous(cle, 40).forEach(c => {
      const v = verifier(dOrigine(c));
      assert.ok(v.ok, `${cle} : ${c.texte} → ${cleReponse(c)} (${v.detail})`);
      n += 1;
      if (!RANGEE.includes(cle)) {
        const ecrits = nombres(c.texte);
        reponsesDe(c).forEach((r, i) => {
          if ((RECOPIE[c.forme] || []).includes(i)) return;
          assert.ok(!ecrits.some(x => CORE.memeNombre(x, Math.abs(r))), `${cle} : ${c.texte} → ${r} se lit dans l'énoncé`);
        });
      }
      // (Le mélange : les données de l'étoile d'origine, vérifiées par ses tests.)
      if (!c.origine) Object.entries(c.donnees || {}).forEach(([k, x]) => {
        if (["modele", "rare"].includes(k)) return;
        if (typeof x === "number" && x !== -999 && x !== -1 && !Array.isArray(c.attendus)) assert.ok(!CORE.memeNombre(x, c.reponse), `${cle} : ${c.texte}, ${k} = la réponse`);
        if (Array.isArray(x) && Array.isArray(c.attendus) && x.length === c.attendus.length) assert.ok(!x.every((y, i) => CORE.memeNombre(y, c.attendus[i])), `${cle} : ${c.texte}, ${k} = la réponse`);
      });
    });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(dOrigine(c)).ok, c.texte));
  });
  assert.ok(n > 1500, `${n} calculs`);
  const v = (module, texte, r) => verifier(Array.isArray(r) ? {module, texte, reponse: r, attendus: r} : {module, texte, reponse: r}).ok;
  assert.equal(v("T1", "135° = □π/□", [3, 4]), true);
  assert.equal(v("T1", "135° = □π/□", [135, 180]), false);
  assert.equal(v("T1", "5π/6 = □°", 150), true);
  assert.equal(v("T1", "5π/6 = □°", 120), false);
  assert.equal(v("T1", "cos(π/3) = □", 2), true);
  assert.equal(v("T1", "cos(π/3) = □", 4), false);
  assert.equal(v("T1", "cos(2π/3) = □", -2), true);
  assert.equal(v("T1", "cos(2π/3) = □", 2), false);
  assert.equal(v("T1", "sin(−π/2) = □", -5), true);
  assert.equal(v("W1", "u⃗(2 ; −3) · v⃗(4 ; 1) = □", 5), true);
  assert.equal(v("W1", "u⃗(2 ; −3) · v⃗(4 ; 1) = □", -10), false);
  assert.equal(v("W1", "u⃗(3 ; −4) : ‖u⃗‖² = □", 25), true);
  assert.equal(v("W1", "u⃗(3 ; k) · v⃗(2 ; −6) = 0 : k = □", 1), true);
  assert.equal(v("W1", "u⃗(3 ; k) · v⃗(2 ; −6) = 0 : k = □", -1), false);
  assert.equal(v("W1", "‖u⃗‖ = 4, ‖v⃗‖ = 5, (u⃗, v⃗) = π/3 : u⃗ · v⃗ = □", 10), true);
  assert.equal(v("W1", "‖u⃗‖ = 4, ‖v⃗‖ = 5, (u⃗, v⃗) = π/3 : u⃗ · v⃗ = □", 20), false);
  assert.equal(v("W1", "‖u⃗‖ = ‖v⃗‖ = 4, (u⃗, v⃗) = 2π/3 : u⃗ · v⃗ = □", -8), true);
  assert.equal(v("W1", "‖u⃗‖ = 2, ‖v⃗‖ = 3, u⃗ · v⃗ = 1 : ‖u⃗ + v⃗‖² = □", 15), true);
  assert.equal(v("W1", "‖u⃗‖ = 2, ‖v⃗‖ = 3, u⃗ · v⃗ = 1 : ‖u⃗ + v⃗‖² = □", 14), false);
  assert.equal(v("W1", "‖u⃗‖ = 5, ‖v⃗‖ = 3 : (u⃗ + v⃗) · (u⃗ − v⃗) = □", 16), true);
  assert.equal(v("W1", "(𝑥 − 2)² + (𝑦 + 3)² = 16 : centre (□ ; □), rayon □", [2, -3, 4]), true);
  assert.equal(v("W1", "(𝑥 − 2)² + (𝑦 + 3)² = 16 : centre (□ ; □), rayon □", [-2, 3, 4]), false);
  assert.equal(v("W1", "(𝑥 − 2)² + (𝑦 + 3)² = 16 : centre (□ ; □), rayon □", [2, -3, 16]), false);
  assert.equal(v("W1", "centre (1 ; 2), passe par A(4 ; 6) : r² = □", 25), true);
  assert.equal(v("W1", "𝑥² + 𝑦² − 6𝑥 + 4𝑦 = 12 : centre (□ ; □)", [3, -2]), true);
  assert.equal(v("W1", "𝑥² + 𝑦² − 6𝑥 + 4𝑦 = 12 : centre (□ ; □)", [-6, 4]), false);
});

test("la couverture : les signes dans chaque « Je tente » ; la touche « − » là où il en faut", () => {
  for (let g = 1; g <= 200; g += 1) {
    ["T1-3", "W1-1"].forEach(cle => {
      const r = tenter(cle, g).flatMap(reponsesDe);
      assert.ok(r.filter(x => x < 0).length >= 2 && r.filter(x => x > 0).length >= 2, `${cle} #${g}`);
    });
  }
  ETOILES.forEach(cle => tous(cle, 4).forEach(c => assert.equal(CORE.signeDuTexte(c.module, c.texte, c.niveau), SIGNEES.includes(cle), `${cle} : ${c.texte}`)));
});

test("de tête : des nombres petits (les évolutions : ceux de leurs étoiles d'origine)", () => {
  ETOILES.filter(cle => cle !== "P9-1").forEach(cle => tous(cle).forEach(c => reponsesDe(c).forEach(r => assert.ok(Math.abs(r) <= 80 || (cle === "T1-1" && r < 360), `${c.texte} → ${r}`))));
});

test("la variété : le calcul le plus fréquent, et deux « Je tente » de suite", () => {
  // (La rangée : dix et quatorze faits, ils reviennent — comme les tables.)
  // (2π/3 : les normes égales, cinq calculs, un par « Je tente ».)
  const plafonds = {"T1-1": 60, "T1-2": 130, "T1-3": 100, "W1-2": 60};
  const suites = {"T1-1": 0.35, "T1-2": 1, "T1-3": 1};
  ETOILES.forEach(cle => {
    const vus = new Map();
    let partages = 0;
    for (let g = 1; g <= 200; g += 1) {
      const t = tenter(cle, g);
      t.forEach(c => vus.set(c.texte, (vus.get(c.texte) || 0) + 1));
      if (g > 1) {
        const avant = new Set(tenter(cle, g - 1).map(c => c.texte));
        if (t.filter(c => avant.has(c.texte)).length > 1) partages += 1;
      }
    }
    const [texte, n] = [...vus].sort((x, y) => y[1] - x[1])[0];
    assert.ok(n <= (plafonds[cle] || 33), `${cle} : « ${espaces(texte)} » dans ${n} « Je tente » sur 200`);
    assert.ok(partages <= 199 * (suites[cle] || 0.06), `${cle} : ${partages} paires de suite`);
  });
});

test("le mélange : deux calculs de chaque, chacun avec l'aide, la phrase, les erreurs et le J'écris de son étoile d'origine ; d'autres nombres qu'elle", () => {
  const ORIGINES = {"ev-finale": ["P4-2", "P4-3"], "ev-depart": ["P6-3"], "ev-taux": ["P4-4"], "ev-deux": ["P6-1"]};
  const leurs = new Set(Object.values(ORIGINES).flat().flatMap(cle => tous(cle, 30).map(c => espaces(c.texte))));
  tous("P9-1").forEach(c => {
    assert.ok(c.origine, c.texte);
    assert.ok(ORIGINES[c.forme].includes(`${c.origine.module}-${c.origine.niveau}`), `${c.texte} : ${c.forme}`);
    assert.ok(!leurs.has(espaces(c.texte)), `${c.texte} : un calcul de l'étoile d'origine`);
    assert.match(c.cle, /^P9-1-P\d\d-/, c.cle);
    const o = dOrigine(c);
    assert.equal(fiche("P9").phrase(c), fiche(o.module).phrase(Object.assign({}, o, {origine: undefined, cle: c.origine.cle, forme: c.origine.forme})), c.texte);
  });
  // (Une erreur de l'étoile d'origine est reconnue, sous un numéro de P9.)
  const finale = tous("P9-1").find(c => c.forme === "ev-finale" && c.donnees.part);
  const e = fiche("P9").erreurs.find(x => x.test(finale, finale.donnees.part));
  assert.ok(e, `${finale.texte} : « la part » reconnue`);
  const codes = fiche("P9").erreurs.map(x => x.c);
  assert.equal(new Set(codes).size, codes.length);
  for (let g = 1; g <= 50; g += 1) assert.ok(CORE.ecrisDuCalcul("P9-1", tenter("P9-1", g)[0]), `P9-1 #${g} : J'écris`);
});

// ------------------------------------------------------------- les aides

const textesDe = svg => (svg.match(/>([^<>]+)</g) || []).map(t => espaces(t.slice(1, -1)).trim()).filter(Boolean);
test("les aides : ce qui est cherché en « ? », la correction écrit tout, une fraction se dessine à la française", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const f = fiche(c.module);
    const aide = f.aide(c);
    assert.ok(aide, `${c.texte} : une aide`);
    const svg = AIDES.dessinerImage(aide);
    assert.ok(svg.startsWith("<svg"), c.texte);
    assert.ok(textesDe(svg).some(t => /[?□]/.test(t)), `${c.texte} : ce qui est cherché`);
    if (cle !== "P9-1") assert.ok(!/\d\s*\/\s*\d/.test(textesDe(svg).join(" ").replace(/1\/2/g, "")), `${c.texte} : une barre oblique dans le dessin (${textesDe(svg).join(" | ")})`);
    assert.match(svg, /aria-label="[^"]{10,}"/, `${c.texte} : se lit au lecteur d'écran`);
    const fin = AIDES.dessinerImage(f.image(c));
    assert.ok(!/\?/.test(textesDe(fin).filter(t => !/[A-Za-zé]{3,}/.test(t)).join(" ")), `${c.texte} : la correction écrit tout (${textesDe(fin).join(" | ")})`);
    assert.ok(f.phrase(c).length > 20, `${c.texte} : la phrase`);
  }));
  // (Le cercle : des croix, jamais des ronds ; la valeur jamais écrite.)
  const c = tous("T1-2").find(x => espaces(x.texte) === "cos(π/3) = □");
  const svg = AIDES.dessinerImage(fiche("T1").aide(c));
  assert.match(svg, /<circle [^>]*r="92"/);
  assert.equal((svg.match(/<circle /g) || []).length, 1, "un seul rond : le cercle");
  assert.match(svg, /stroke-dasharray/, "l'ombre en pointillé");
});

const sansExposants = svg => svg.replace(/<tspan dy="-[^"]*"[^>]*>[^<]*<\/tspan>/g, "");
test("règle 40 : l'aide ne donne pas la réponse", () => {
  ETOILES.forEach(cle => tous(cle, 10).forEach(c => {
    const vus = textesDe(sansExposants(AIDES.dessinerImage(fiche(c.module).aide(c))));
    const tout = ` ${vus.join(" | ")} `;
    if (RANGEE.includes(cle)) {
      // (La valeur : jamais écrite — sauf « 1 » et « −1 », les bouts des axes.)
      const lu = espaces(CORE.trigoLu(c.reponse));
      if (Math.abs(c.reponse) !== 5) assert.ok(!tout.includes(` ${lu} `) && !tout.includes(`= ${lu}`), `${cle} : ${c.texte} → ${lu} dans l'aide (${vus.join(" | ")})`);
      return;
    }
    reponsesDe(c).forEach(r => {
      if (nombres(c.texte).some(x => CORE.memeNombre(x, Math.abs(r)))) return;
      if (fractionDe(c)) return;
      const ecrit = espaces(CORE.formaterNombre(r)).replace("-", "−");
      assert.ok(!vus.includes(ecrit) && !new RegExp(`= ${ecrit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |\\||$)`).test(tout),
        `${cle} : ${c.texte} → ${ecrit} dans l'aide (${vus.join(" | ")})`);
    });
  }));
});

// ------------------------------------------------------------- J'apprends

const MONTRES = {"T1-1": "135° = 3π/□", "T1-2": "cos(π/3) = □", "T1-3": "cos(2π/3) = □", "W1-1": "u⃗(2 ; −3) · v⃗(4 ; 1) = □",
  "W1-2": "‖u⃗‖ = 4, ‖v⃗‖ = 5, (u⃗, v⃗) = π/3 : u⃗ · v⃗ = □", "W1-3": "(𝑥 − 2)² + (𝑦 + 3)² = 16 : centre (2 ; −3), rayon □", "P9-1": "130 augmenté de 20 % = □"};
test("J'apprends : « On te montre » à une case (règle 34), un dessin par étape, un bilan court ; les exemples ne reviennent pas", () => {
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.equal(espaces(a.represente.texte), MONTRES[cle], cle);
    assert.ok(espaces(a.represente.consigne).length > 20, `${cle} : la phrase de « On te montre »`);
    assert.equal(CORE.nombreDeCases(a.represente.texte), 1, `${cle} : une case`);
    assert.equal(a.ecris.dessins.length, a.ecris.etapes.length + 1, `${cle} : un dessin par étape, puis le dessin fini`);
    assert.ok(a.bilan.length < 330, `${cle} : un bilan court (${a.bilan.length})`);
    assert.notEqual(espaces(a.calculs.ecris.texte), espaces(a.calculs.montre.texte), `${cle} : J'écris refait « On te montre »`);
    const textes = [a.calculs.montre, a.calculs.ecris].map(c => espaces(c.texte));
    // (La rangée : dix et quatorze faits — les exemples reviennent, comme les tables.)
    if (!RANGEE.includes(cle)) for (let g = 1; g <= 200; g += 1) assert.ok(!tenter(cle, g).some(c => textes.includes(espaces(c.texte))), `${cle} #${g}`);
    const e = CORE.ecrisTire(cle, {graine: 5});
    assert.ok(e, `${cle} : J'écris tiré`);
  });
});

test("J'écris de chaque calcul : une case par ligne, les réponses trouvées", () => {
  let n = 0;
  ETOILES.forEach(cle => tous(cle, 20).forEach(c => {
    const e = CORE.ecrisDuCalcul(cle, c);
    assert.ok(e, `${cle} : ${c.texte} sans J'écris`);
    e.etapes.forEach(s => {
      assert.equal(CORE.nombreDeCases(s.texte), 1, `${cle} J'écris : ${espaces(s.texte)}`);
      n += 1;
    });
  }));
  assert.ok(n > 500, `${n} lignes`);
});

test("les clés des calculs : stables ; une clé, un calcul", () => {
  ETOILES.forEach(cle => {
    const vus = new Map();
    tous(cle).forEach(c => {
      assert.match(c.cle, new RegExp(`^${cle}-[\\w-]+$`), c.cle);
      if (vus.has(c.cle)) assert.equal(vus.get(c.cle), c.texte, c.cle);
      vus.set(c.cle, c.texte);
    });
  });
});

test("plusieurs cases : la réponse écrite, relue juste ; dans les calculs ratés, le texte (au besoin sans espaces) et la réponse relus comme à l'écran", () => {
  ETOILES.forEach(cle => {
    for (let graine = 1; graine <= 60; graine += 1) {
      const serie = CORE.genererSerie(cle, {graine});
      assert.equal(new Set(serie.map(c => c.cle)).size, serie.length, `${cle} graine ${graine} : aucune répétition`);
      [...serie, ...CORE.genererTentative(cle, {graine})].forEach(c => {
        if (!CORE.enPlusieursCases(c)) return;
        const ecrite = CORE.reponseEcrite(c);
        assert.equal(ecrite.split("/").length, c.attendus.length, `${c.texte} : ${ecrite}`);
        assert.ok(CORE.estJuste(c, CORE.lireReponseDe(c, ecrite), ecrite), `${c.texte} : ${ecrite}`);
      });
    }
  });
  ETOILES.forEach(cle => {
    for (let g = 1; g <= 6; g += 1) {
      CORE.genererTentative(cle, {graine: g * 7919}).forEach(c => {
        const p = P.noterRate(P.creerParcours(), {module: c.module, niveau: c.niveau, texte: c.texte, ecrit: "7", attendue: CORE.ecrireReponse(c, c.reponse), activite: 1},
          {aujourdhui: "2026-12-16", minute: 600});
        const [lu] = P.ratesDe(p.rates);
        assert.ok(lu, `${c.texte} : pas gardé`);
        assert.equal(espaces(lu.texte), espaces(auJournal(c.texte)), `${c.texte} : relu « ${lu.texte} »`);
        assert.equal(lu.attendue, CORE.reponseLisible(c, CORE.ecrireReponse(c, c.reponse)), c.texte);
      });
    }
  });
});
