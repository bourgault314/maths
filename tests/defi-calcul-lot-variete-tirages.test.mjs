// Lot « la variété des tirages » de Défi calcul (05/12/2026, règle 39) :
// aucun calcul ne revient dans plus d'un « Je tente » sur six.
//  - Le choix d'un « Je tente » a deux étages : les RÈGLES départagent (ce
//    qui manque, la règle 32, pas presque pareils, pas la même réponse, pas
//    le même calcul à l'envers) ; les RESSEMBLANCES (un nombre ou un
//    opérande en commun, la même écriture, la même sorte, une réponse écrite
//    dans un autre calcul, le cas le plus rare d'abord) ne désignent plus le
//    gagnant : parmi les bons calculs, ceux à 250 points du plus différent
//    ont la même chance. « 1 − 1/8 » sortait dans 90 « Je tente » sur 200.
//  - Une réponse se compare à ce qui s'écrit : « 3/8 » n'est pas « 3/10 ».
//  - Un nombre qui tourne avec peu de calculs n'a que leur part (« 3 × 3/2 »).
//  - Des calculs ajoutés là où c'est naturel (choix de Gwenaël du 05/12).
//  - Les étoiles par cœur : rien ne change (leurs faits doivent tous tomber).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {part, seul} = require("./morceaux.cjs").morceaux(5); // (un fichier long : en CI, il se partage entre 5 lancements)
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const espaces = t => String(t).replace(/[  ]/g, " ");
const etoiles = type => CORE.ORDRE.filter(cle => {
  const t = CORE.niveauDe(cle);
  return t && t.module.construit && typeof t.niveau.composer === "function" && (type === "F" ? t.niveau.type === "F" : t.niveau.type !== "F");
});
const PROCEDURES = etoiles("P");
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g}));
  return DEJA.get(k);
};

// Les étoiles qui restent au-dessus d'un sur six, chacune avec sa raison
// et le plus haut mesuré (200 « Je tente », graines 1 à 200) : le test
// vérifie qu'elle n'y monte pas plus.
const EXCEPTIONS = {
  "M1-9": [146, "« Moitiés en découpant : avec 50, 70, 90 » : trois calculs, par définition, deux par « Je tente » : 133 sur 200 en moyenne (lot « faisable de tête » : 143 au plus, le tirage a changé, pas la règle)"],
  "X1-3": [120, "les cubes s'arrêtent à 6³ (règle 27) : cinq « □³ » seulement (lot « les mots du programme » : 105 avant, les cubes en mots prennent des places aux autres sortes)"],
  "F3-2": [40, "lot « les mots du programme » : les tiers en mots prennent des places, les huitièmes en chiffres reviennent un peu plus (34 sur 200 au plus mesuré)"],
  "F6-1": [103, "jusqu'à 12 parts (le CE2) : quinze égalités, et les petites fractions sont presque pareilles entre elles"],
  "M4-9": [88, "seulement six nombres se décomposent de plusieurs façons dans les tables"],
  "A2-2": [87, "cinq paires de dizaines seulement (avant : « 60 + □ = 100 » dans chaque « Je tente »)"],
  "M1-4": [81, "le CP : douze nombres aux deux chiffres pairs de 42 à 88 (22 à 28 sont au CE2)"],
  "M10-3": [79, "les multiples de 4 jusqu'à 50 : huit nombres"],
  "M4-2": [78, "les grandes tables ont dix produits ; 49, 64, 81 n'ont que trois écritures au CE1, depuis que « ÷ » commence au CE2 (version 35)"],
  "M4-10": [50, "« Diviser avec les tables » : la moitié des calculs vient des tables de 6 à 9, seize divisions en tout"],
  "H1-3": [36, "« Des heures aux minutes » : onze durées entre 65 et 115 min, aux nombres ronds"],
  "M8-1": [65, "× 11 avec 3, 6, 7, 9 : les autres chiffres ont leur étoile (× 2, × 4, × 5)"],
  "A5-1": [61, "les nombres qui finissent par 1, de 11 à 81 : huit calculs"],
  "P1-2": [57, "les cinquièmes, quarts et demis dont la réponse ne se lit pas sur l'aide (règle 29) : onze calculs"],
  "M3-1": [54, "les petits produits d'un chiffre par des dizaines : six paires"],
  "D15-1": [50, "÷ 0,5 et ÷ 0,25 : quinze et treize calculs, dont les réponses se croisent"],
  "M7-1": [47, "les nombres pairs jusqu'à 50 sans dizaine : seize nombres"],
  "L1-2": [44, "(a𝑥)² : onze calculs sans carré au-delà de 12²"],
  "A2-1": [43, "un complément à 100 dans chaque « Je tente » : 91 à 99, neuf calculs"],
  "D5-1": [42, "compléter 0,1 à 0,9 jusqu'à 1 : neuf calculs"],
  "M6-2": [42, "de petits nombres × 8 : une sorte de douze nombres"],
  "M1-3": [41, "les doubles à trois chiffres choisis : vingt nombres"],
  "M6-1": [41, "× 4 jusqu'à 25 : douze nombres"],
  "A8-1": [40, "l'écart de 2 en passant la dizaine : de 21 − 19 à 91 − 89"],
  "F11-1": [39, "les dénominateurs à tour de rôle : les tiers et les demis ont peu de calculs"],
  // (Lot « plages de tête », 07/12, choix de Gwenaël : « 3/4 de » de nouveau
  // jusqu'à 15 ; les pourcentages de 4e resserrés — moins de calculs, ils
  // reviennent plus souvent.)
  "F4-2": [80, "3/4 d'un nombre jusqu'à 15 seulement (lot « plages de tête ») : sept calculs en centièmes"],
  "P3-1": [66, "la virgule seulement avec 5 % et 15 %, sur des nombres jusqu'à 150 : douze calculs"],
  "P4-2": [66, "le taux en deux morceaux, 15 % seulement, jusqu'à 200 : neuf calculs"],
  "P4-3": [50, "la virgule seulement avec 5 % : douze calculs"],
  "F10-1": [38, "les fractions unitaires : dix-huit calculs dans la sorte"],
  "M10-2": [38, "les nombres qui se coupent par 4 : treize nombres"],
  "M9-2": [37, "les nombres exacts du programme (13 à 19, 22 à 25, 32 à 35)"],
  "P2-2": [37, "1 % d'un nombre rond : seize calculs"],
  "M13-3": [34, "÷ 4 et ÷ 8 d'un nombre rond : vingt-cinq calculs"],
  // (Lot 4e-B1, 05/12 : les puissances.)
  "X4-1": [110, "10ⁿ en nombre : de 10² à 10⁶ seulement (1 000 000 est la plus grande réponse qui tient dans la case), deux par « Je tente »"],
  // (Lot « plages de tête », 07/12 : seulement la liste des puissances de
  // tête — 2 jusqu'à 2¹⁰, 3⁴, les cubes de 4 à 6, les carrés jusqu'à 12 ;
  // 3⁵, 4⁴, 5⁴ une fois au plus. Choix de Gwenaël : les puissances de 2
  // reviennent dans un « Je tente » sur deux.)
  "X2-1": [100, "seulement les puissances de la liste de tête : dix calculs à faire, les puissances de 2 surtout, deux ou trois par « Je tente »"],
  "X2-2": [55, "les carrés et les cubes de négatifs de la liste de tête : les cubes de 7, 8, 9 retirés"],
  // (Lot 3e-A, 08/12 : la 3e.)
  "X5-1": [108, "les puissances de 10 négatives de tête : 10⁻¹ à 10⁻⁶ seulement (quatre et cinq calculs par sorte), chaque sorte deux fois par « Je tente »"],
  "M14-1": [42, "seulement les nombres jusqu'à 300 qui se cassent de tête en premiers (2, 3, 5, 7, 11, 13) : vingt-cinq à quarante par sorte"],
  "X7-3": [35, "« a³ ÷ b³ = □³ » : le quotient a ÷ b doit tomber juste, a jusqu'à 14 et l'exposant jusqu'à 5 — vingt-huit calculs"],
  // (Lot 3e-B, 09/12 : la fin de la 3e — des sortes petites par nature, notées dans la notice.)
  "E1-5": [65, "« 𝑥² = a » : les carrés parfaits de 9 à 144 seulement (plus de 𝑥² = 4, correctifs relecture 3e-B), neuf calculs dans la sorte, chaque sorte deux fois par « Je tente »"],
  "E1-6": [45, "« 𝑥(𝑥 ± a) = 0 » : a de 1 à 9, quatorze calculs dans la sorte, deux par « Je tente »"],
  "L1-4": [62, "« le signe devant le carré » et « 𝑥² ± 𝑥 » : 𝑥 de −6 à 6, des sortes de neuf à quinze calculs"],
  "L2-8": [55, "« factoriser a² − b² » avec a = 1 : les carrés jusqu'à 81, sept calculs dans le modèle"],
  "L2-10": [72, "« 𝑥ᵐ ÷ 𝑥ⁿ » sans nombre devant : les exposants de 1 à 7 de LE-HASARD, dix calculs dans la sorte"],
  // (Lot « la seconde » : une étoile de faits.)
  "X9-1": [40, "« Multiplier des racines » : (a√b)² de tête, a de 2 à 5 et a²b jusqu'à 150 — peu de « 4 ou 5 devant » (lot « la seconde »)"],
  "X9-2": [60, "« Sortir un carré de la racine » : un grand carré seulement 16, 25, 36, 49 ou 100, avec 2, 3 ou 5 sous la racine, 200 au plus — douze calculs (lot « racines de tête », 16/12, planche validée par Gwenaël)"],
  "X8-2": [40, "« Les règles ensemble » : (1/q)⁻ⁿ de tête, q de 2 à 9 — peu de réponses entières (lot « la seconde »)"],
  "E2-5": [45, "« 𝑥² = a, la réponse en racine » : « 𝑥² = a » seul n'a que 22 nombres jusqu'à 100 (jamais un carré parfait, c'est la 3e ; jamais un a sans carré, √7 seul), deux par « Je tente » (lot « la seconde complète »)"],
  "P6-2": [200, "« Revenir au départ » : six paires seulement où le retour tombe juste (+25 % et −20 %, +100 % et −50 %…), six par « Je tente », chacune dans un seul sens ; « Hausse de 25 % » et « Hausse de 300 % » sont à la leçon, donc « Baisse de 20 % » et « Baisse de 75 % » viennent à chaque fois (lot « la seconde complète », Fable S7 : la paire 60 % / 37,5 % retirée)"],
  // (Lot « les manques du collège » : une sorte petite par nature, notée dans la notice.)
  "M15-1": [80, "« Le plus petit multiple commun » avec 10 : 10 et 3, 4, 6, 8, 12 ou 15 seulement (le résultat jusqu'à 60, dix multiples au plus par ligne), douze calculs dans la sorte"],
  // (Lot « la première », C : les valeurs remarquables sont peu nombreuses par nature — mêmes plafonds que le test du lot C.)
  "T1-1": [60, "« Degrés et radians » : les angles du cercle des valeurs remarquables (15°, 75°… en douzièmes), une vingtaine par sorte"],
  "T1-2": [130, "« Cosinus et sinus remarquables » : cos et sin de 0, π/6, π/4, π/3, π/2, une vingtaine de calculs en tout"],
  "T1-3": [100, "« Sur tout le cercle » : les angles du cercle trigonométrique, cos(π), sin(π)… reviennent souvent"],
  // (Lot « les étoiles qui manquent » : une étoile de sens, peu de calculs par nature.)
  "L5-1": [90, "« 𝑥 + 𝑥 ou 𝑥 × 𝑥 » : 𝑥 × 𝑥, 𝑎 × 𝑎, 𝑦 × 𝑦, 𝑛 × 𝑛 et rien d'autre dans leur sorte ; c'est l'idée de l'étoile, la lettre change"],
  "W1-2": [60, "« Avec l'angle » : les angles remarquables et des normes jusqu'à 12, ‖u⃗‖ = ‖v⃗‖ revient"]
};

test("aucun calcul ne revient dans plus d'un « Je tente » sur six (200 tirages, chaque étoile de procédure), sauf les exceptions nommées", () => {
  assert.ok(PROCEDURES.length >= 160, `${PROCEDURES.length} étoiles`);
  const trop = [];
  part(PROCEDURES).forEach(cle => {
    const vus = new Map();
    for (let g = 1; g <= 200; g += 1) tenter(cle, g).forEach(c => vus.set(c.texte, (vus.get(c.texte) || 0) + 1));
    const [texte, n] = [...vus].sort((x, y) => y[1] - x[1])[0];
    const plafond = EXCEPTIONS[cle] ? EXCEPTIONS[cle][0] : 33;
    if (n > plafond) trop.push(`${cle} « ${espaces(texte)} » : ${n} sur 200 (plafond ${plafond})`);
  });
  assert.deepEqual(trop, []);
  Object.entries(EXCEPTIONS).forEach(([cle, [n, raison]]) => {
    assert.ok(PROCEDURES.includes(cle), cle);
    assert.ok(n > 33 && raison.length > 20, cle);
  });
});

test("les étoiles « le tirage en favorise quelques-uns » du relevé du 05/12 : sous un sur six", seul(1, () => {
  // (Le relevé du matin : celles dont la sorte avait plus de 20 calculs.)
  ["F8-2", "P1-1", "F8-1", "L2-1", "F9-1", "F9-3", "A1-3", "L1-1", "R4-2", "M11-1", "F6-4", "M9-1"].forEach(cle => {
    const vus = new Map();
    for (let g = 1; g <= 200; g += 1) tenter(cle, g).forEach(c => vus.set(c.texte, (vus.get(c.texte) || 0) + 1));
    const n = Math.max(...vus.values());
    assert.ok(n <= 33, `${cle} : ${n} sur 200`);
  });
}));

test("règle 32 toujours tenue : chaque sorte deux fois, les rares une fois ; tous les cas tombent (200 « Je tente »)", () => {
  part(PROCEDURES).forEach(cle => {
    const cible = CORE.cibleTentative(cle);
    const sortes = CORE.REGLE_32[cle] ? CORE.sortesTentative(cle) : null;
    for (let g = 1; g <= 200; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, CORE.tailleTentative(cle), `${cle} #${g} : la longueur`);
      if (sortes) sortes.forEach(s => {
        const n = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).length;
        if (s.rare) assert.equal(n, 1, `${cle} #${g} : « ${s.nom} »`);
        else assert.ok(n >= 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
      });
      // (Lot « le hasard des tirages » : les cas comptés par « Je tente » — un
      // quotient décimal de R5-2 compte aussi pour son cas de signes.)
      const vus = new Set(t.flatMap(c => CORE.axesDuJeTente(cle, c)));
      if (g <= 50) cible.axes.forEach(a => assert.ok(vus.has(a), `${cle} #${g} : ${a}`));
    }
  });
});

test("les étoiles par cœur : les mêmes « Je tente » qu'avant le lot", () => {
  const AVANT = {"A1-1":"8c9d2ed1e0edcbdd","A1-4":"51bc6206cbd6edd6","A1-5":"ec0631ee06b17bfd","A1-6":"4bc49ebca9c3d024","A1-2":"339ed21fc07c788d","A1-7":"a002b659bbd5dc2f","A1-8":"451b1bf097bcc8d8","M1-1":"77822e0e4faa5861","M1-2":"bbfdadf0f0540aa3","M1-10":"2904176cbebad577","M4-3":"bbc2ec9b23ab1603","M4-4":"00956595c19c20a8","M4-5":"b6d4b81d205723d9","M4-6":"26d238668d2129f5","M4-7":"4d12128d587d1607","M4-8":"66600f2ad591c796","M1-7":"84f69a59a95510f7","M1-8":"ea3097acbfc7d615","M1-5":"5acd6977522f0217","M1-11":"9cb5cb5aa97125aa","M1-12":"d3d4cc83d163b617","M5-1":"a6a9564c5a8bd020","M5-2":"746e5dcc5b2a9c2d","M1-6":"bff03ab2eee7b3f9","M1-13":"8b973e3b29203809","F2-1":"111bbe43b88458f1","F1-1":"6c33cc6551b606a0","F1-4":"aa3d3a5b49ffec8d","F2-2":"cf9ed95e45c91df1","D8-1":"8f8fd6e3f8820052","F1-2":"cfff1fb506e036df","F1-3":"e2fbc7c8632eeb79","D10-2":"92a0e95635f809fa","P1-4":"ea66190e9ef5ab9a","X1-1":"c80b6d7b2f50b8e9","X1-2":"e2f8f411cc7779df",
    // (Lot « carrés en mots », 20/12 : « 7 au carré = □ » et « Le carré de… » avec majuscule dans X1-1 et X1-2.)
    // (Lot 4e-B1 : « Racines des carrés parfaits », une étoile par cœur neuve.
    // Lot « réparations de l'audit élève » : A1-1 sans « + 0 », reprise.)
    // (Lot « les mots du programme », 20/12 : « La racine carrée de 49 = □ » dans X3-1, reprise.)
    "X3-1":"e6026da106718ac5",
    // (Lot CP « Jusqu'à 20 » : « Passer 10 avec 7 et 6 », neuve ; « Doubles et presque-doubles » sans 7 + 4 ni 7 + 5.)
    "A1-9":"f94d43c33a7c9a1c",
    // (Lot « les étoiles qui manquent » : « Doubles et moitiés à savoir », neuve.)
    "M1-14":"bf0403152dcfdc15",
    // (24/12/2026 : A1-4 et A1-5, « Sommes jusqu'à 7 », « jusqu'à 9 », avec les sommes, reprises.)
    // (Lot « heures et durées » : deux étoiles par cœur, neuves.)
    "H1-1":"2fbf42a6717cce30", "H1-8":"38bb23f599856fc0"};
  const coeur = etoiles("F");
  assert.equal(coeur.length, Object.keys(AVANT).length);
  coeur.forEach(cle => {
    const h = createHash("sha256");
    for (let g = 1; g <= 40; g += 1) h.update(CORE.genererTentative(cle, {graine: g, essai: g % 3, base: g * 7}).map(c => c.texte).join("|") + "\n");
    assert.equal(h.digest("hex").slice(0, 16), AVANT[cle], cle);
  });
});

test("les calculs ajoutés passent toutes les règles : justes (vérificateur indépendant), rien qui se recopie, pas de 69", () => {
  const ajoutes = {
    // (Lot « plages de tête », 07/12, choix de Gwenaël : « 3/4 de 17 » à
    // « 3/4 de 29 » sont retirés — pas de tête en CM2.)
    "L1-2": c => /6𝑥²|: 2𝑥²|𝑥 = 7 |\(5𝑥\)²/.test(espaces(c.texte)),
    "D15-1": c => /^(9|5,5|7,5|8,5) ÷ 0,5 |^(5|6|4,5|1,25|2,25) ÷ 0,25 /.test(espaces(c.texte)),
    "M10-2": c => /(^|× )(200|280|320|360|1 600)( ×| =)/.test(espaces(c.texte)),
    "P2-2": c => /^1 % de (1 000|1 100|1 800|2 500) /.test(espaces(c.texte)),
    "A8-1": c => / 89 = /.test(espaces(c.texte)),
    "M9-1": c => /\b3[2-5] × 19|19 × 3[2-5]\b/.test(espaces(c.texte)),
    "M9-2": c => /\b3[2-5] × 98|98 × 3[2-5]\b/.test(espaces(c.texte)),
    "M13-3": c => /^(820|860|900|940|980) ÷ 8 /.test(espaces(c.texte))
  };
  Object.entries(ajoutes).forEach(([cle, est]) => {
    const niveau = CORE.niveauDe(cle).niveau;
    const vus = new Map();
    for (let k = 1; k <= 60; k += 1) {
      let a = k * 7919;
      const rng = () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
      niveau.composer(rng, 40, []).forEach(c => vus.set(c.texte, c));
    }
    const neufs = [...vus.values()].filter(est);
    assert.ok(neufs.length >= 2, `${cle} : ${neufs.length} calculs neufs`);
    neufs.forEach(c => {
      const v = verifier(c);
      assert.ok(v.ok, `${cle} : ${c.texte} → ${c.reponse} (${v.detail})`);
      assert.ok(!espaces(c.texte).includes("69") && !String(c.reponse).includes("69"), `${cle} : 69 dans ${c.texte}`);
      const nombres = (espaces(c.texte).replace(/(\d) (\d{3})/g, "$1$2").match(/\d+(,\d+)?/g) || []).map(n => Number(n.replace(",", ".")));
      if (typeof c.reponse === "number") assert.ok(!nombres.includes(c.reponse), `${cle} : la réponse se recopie dans ${c.texte}`);
    });
  });
});
