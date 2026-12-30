// Lot 5e-D de Défi calcul (04/12/2026) : « l'audit de la 5e ».
//  - Règle 32 (choix de Gwenaël du 04/12) : dans « La 5e », CHAQUE SORTE
//    tombe au moins deux fois dans un « Je tente » ; une sorte rare, une
//    fois. Un élève qui rate toute une sorte (non rare) ne gagne jamais
//    l'étoile. La longueur : 2 × les sortes + les rares, 6 au moins, 9 au
//    plus. Les ceintures d'avant ne changent pas.
//  - Les retouches décidées : « 5 − □ = 8 » dans « Le nombre manquant »
//    (et son aide : « − □ = + 3, donc □ = −3 ») ; « 3 − (+8) » dans
//    « Soustraire un relatif », −7 − (+7) devenu rare ; un quotient de 11 à
//    20 dans « Diviser par un décimal » ; « Dizaines × décimal » en 2-2-2 ;
//    « Équations » : la solution en fraction deux fois.
//  - Le rapport de Codex : des décimaux relatifs dans « Plusieurs
//    relatifs » ; le correcteur de fractions en exact ; les exemples de
//    « On te montre » moyens ; les quatre places de la division dans
//    « Parenthèses et produit » ; la variété (signes contraires dans les
//    deux ordres, 8 − (+3), quotients à gauche d'une différence, × 0,25
//    avec un décimal, plus de décimaux et de pourcentages).
//  - Le calcul littéral : la règle 32 (« Réduire » 7, « Développer » 7,
//    « Factoriser » 6), un décimal rare, une constante qui devient
//    négative, la parenthèse dans les deux ordres, le facteur à droite avec
//    un moins.
//  - La case où l'on tape a le même bord bleu partout (idée d'un élève).
//  - Le vérificateur indépendant : toutes les réponses de la 5e recalculées
//    en rationnels exacts.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {part} = require("./morceaux.cjs").morceaux(2); // (un fichier long : en CI, il se partage entre 2 lancements)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");
const AVANT = require("./defi-calcul-lot-5e-D-avant.json");
// (Lot « la variété des tirages », 05/12/2026 : les empreintes refaites —
// le choix d'un « Je tente » ne laisse plus les petites ressemblances
// désigner toujours le même calcul ; 136 étoiles tirent d'autres calculs,
// les longueurs ne changent pas, les étoiles par cœur non plus.)

const TIRAGES = 600;
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
// (Les « Je tente » tirés une fois, partagés par les tests.)
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g * 13 + 1, essai: g % 4, base: g * 31 + 7}));
  return DEJA.get(k);
};
const espaces = t => String(t).replace(/[  ]/g, " ");
const CINQUIEME = CORE.LIGNES[7].flatMap(([, cles]) => cles);
// Les longueurs voulues (tableau de la partie 1 de l'audit, plus le calcul
// littéral) ; les deux étoiles de carrés par cœur gardent un calcul par fait.
const LONGUEURS = {
  "R1-1": 7, "R2-1": 7, "R3-1": 8, "R2-2": 6, "R4-1": 6, "R4-2": 8,
  "C2-1": 8, "C2-2": 8, "C2-3": 8, "C2-4": 7, "C5-1": 8,
  "X1-3": 9, "M4-9": 7,
  "E4-1": 8, "E4-2": 8, // (lot « les étoiles qui manquent »)
  "D11-2": 6, "D13-1": 8, "D15-1": 6, "D15-2": 6, "D14-2": 8, // (lot « compléter le cycle 4 »)
  "F10-2": 8, "P1-2": 8, "P2-2": 7,
  "L1-1": 8, "L1-2": 6, "E1-1": 8,
  "L2-1": 7, "L2-2": 7, "L2-3": 8
};
const RARES = {"C2-4": ["une opération de plus"] /* (lot « les cas du brevet ») */, "X1-3": ["un carré, puis deux opérations"], "R1-1": ["l’opposé"], "R2-1": ["deux opposés"], "R4-1": ["deux opposés à repérer"], "M4-9": ["avec 10"], "P2-2": ["10 % ou 50 %"], "L2-1": ["un décimal"], "L2-2": ["le 1 caché : k(𝑥 ± b)"]};
// Un calcul d'une écriture, pris dans les tirages du niveau.
function tous(cle, n = 30) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}

test("règle 32 : la longueur de chaque « Je tente » de la 5e, les sortes rares marquées", () => {
  // (Lot CE1-6e : la règle 32 vaut aussi du CE1 à la 6e — ici, la 5e.)
  assert.deepEqual(Object.keys(LONGUEURS).sort(), Object.keys(CORE.REGLE_32).filter(cle => CINQUIEME.includes(cle) && !/^(?:N1|N2|P7|M15|O[1-9])-|^F11-4$/.test(cle) /* (lot « les manques du collège » : ses étoiles, dans son test) */).sort(), "toutes les étoiles de procédure de la 5e");
  CINQUIEME.filter(cle => !/^(?:N1|N2|P7|M15|O[1-9])-|^F11-4$/.test(cle)).forEach(cle => {
    if (CORE.niveauDe(cle).niveau.type === "F") { assert.equal(CORE.REGLE_32[cle], undefined, `${cle} : par cœur, un calcul par fait`); return; }
    assert.equal(CORE.tailleTentative(cle), LONGUEURS[cle], `${cle} : ${LONGUEURS[cle]} calculs`);
    const rares = CORE.sortesTentative(cle).filter(g => g.rare).map(g => g.nom);
    assert.deepEqual(rares, RARES[cle] || [], `${cle} : les sortes rares`);
  });
  // (Une erreur permise jusqu'à 9 calculs.)
  Object.values(LONGUEURS).forEach(n => assert.equal(CORE.fauxPermisTentative(n), 1));
  // (La carte donne la longueur à la page, au serveur, à la page du professeur.)
  const carte = CORE.carte();
  Object.entries(LONGUEURS).forEach(([cle, n]) => {
    const [id, niveau] = cle.split("-");
    assert.equal(carte.modules.find(m => m.id === id).tentes[Number(niveau) - 1], n, `${cle} : la carte`);
  });
});

test("règle 32 : chaque sorte deux fois, une sorte rare une fois — sur 600 « Je tente » par étoile, la longueur juste à chaque fois", () => {
  part(Object.keys(LONGUEURS)).forEach(cle => {
    const sortes = CORE.sortesTentative(cle);
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, LONGUEURS[cle], `${cle} #${g} : ${t.length} calculs`);
      sortes.forEach(s => {
        const n = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).length;
        if (s.rare) assert.equal(n, 1, `${cle} #${g} : la sorte rare « ${s.nom} » une fois (${n})`);
        else assert.ok(n >= 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
      });
    }
  });
});

test("règle 32 : un élève qui rate toute une sorte (non rare) ne gagne jamais l'étoile (0 % sur 600 « Je tente »)", () => {
  // (La mesure de l'audit, `t8.cjs` : la sorte ratée en entier, tout le
  // reste juste.)
  part(Object.keys(LONGUEURS)).forEach(cle => {
    const permis = CORE.fauxPermisTentative(CORE.tailleTentative(cle));
    CORE.sortesTentative(cle).filter(s => !s.rare).forEach(s => {
      let gagne = 0;
      for (let g = 1; g <= TIRAGES; g += 1) if (tenter(cle, g).filter(c => CORE.sorteDeTentative(cle, c) === s.n).length <= permis) gagne += 1;
      assert.equal(gagne, 0, `${cle} : sans « ${s.nom} », gagnée ${gagne} fois sur ${TIRAGES}`);
    });
  });
});

// (Lot CE1-6e : les empreintes des 38 étoiles qu’il change ont été reprises ;
// les autres sont celles d'avant le lot 5e-D. Lot « réparations de l'audit
// élève » : « Sommes jusqu'à 5 » sans « + 0 », 6 calculs, reprise. Lot CP
// « Jusqu'à 20 » : « Doubles et presque-doubles » sans 7 + 4 ni 7 + 5, 8
// calculs, reprise. Lot CE1 « deux cases » : « Fractions : même
// dénominateur » s'écrit « □/□ » — les « Je tente » se choisissent sur le
// texte et la réponse (n/d) : empreinte reprise ; mêmes calculs possibles,
// même longueur, la variété vérifiée par le test du lot « variété ».)
// (Lot « les mots du programme », 20/12 : F3-1, F3-2 et M13-1 ont des
// jumeaux en mots, « Le quart de … », « Le tiers de … » : empreintes
// reprises, mêmes longueurs.)
// (Lot « les étoiles qui manquent », 23/12 : A1-3, « 13 − □ = 7 », 8 calculs ; A11-2,
// « 17 − 2 » : empreintes reprises.)
// (Lot « faisable de tête », 23/12 : neuf étoiles ont de plus petits nombres —
// A3-2, M1-9, M8-3, M9-1, M11-3, M12-3, M13-2, C4-2, D7-3 — : empreintes
// reprises ; M1-9 passe de 8 à 6 calculs, D7-3 de 8 à 7.)
// (24/12 : « Sommes jusqu'à 7 », « jusqu'à 9 », avec les sommes, 7 et 9 calculs : reprises.)
// (Version 35, 23/12 : M4-1 et M4-2 sans « ÷ », passé au CE2 ; M2-2, ÷ 10 seulement : empreintes reprises.)
test("les ceintures d'avant la 5e ne changent pas : mêmes longueurs, mêmes « Je tente »", () => {
  assert.equal(Object.keys(AVANT).length, 170);
  Object.entries(AVANT).forEach(([cle, avant]) => {
    assert.equal(CORE.tailleTentative(cle), avant.taille, `${cle} : la longueur`);
    const h = createHash("sha1");
    for (let g = 1; g <= 12; g += 1) h.update(CORE.genererTentative(cle, {graine: g, essai: g % 3, base: g * 7}).map(c => c.texte).join("|") + "\n");
    assert.equal(h.digest("hex").slice(0, 16), avant.empreinte, `${cle} : les mêmes calculs`);
  });
});

test("les numéros des sortes de la 5e ne changent pas : les écritures neuves prennent les leurs après", () => {
  const avant = {
    "R3-1": ["0|r-moins-neg", "1|r-neg-moins-neg", "2|r-neg-moins-pos", "3|r-res-neg"],
    "R4-2": ["0|r-trou-plus", "1|r-trou-moins", "2|r-trou-negatif", "3|r-trou-plus-neg"],
    "C2-4": ["0|fois-par-somme", "0|par-somme-fois", "1|fois-par-diff", "1|par-diff-fois", "2|div-par-diff", "2|par-somme-div"],
    "L2-2": ["0|d-un-droite", "0|d-un-moins", "0|d-un-plus", "1|d-droite", "1|d-plus", "2|d-moins"]
  };
  Object.entries(avant).forEach(([cle, liste]) => {
    const maintenant = CORE.sortesNumerotees(cle).map(p => `${p.sorte}|${p.forme}`);
    assert.deepEqual(maintenant.slice(0, liste.length), liste, `${cle} : les numéros d'avant`);
  });
  assert.ok(CORE.sortesNumerotees("R4-2").some(p => p.forme === "r-trou-retire"));
  assert.ok(CORE.sortesNumerotees("R3-1").some(p => p.forme === "r-pos-moins-pos"));
});

test("« Relatifs : égalités à trou » : « 5 − □ = 8 » dans « un trou dans une soustraction », les deux écritures dans chaque « Je tente »", () => {
  assert.equal(CORE.sortesDe("R4-2")[1].nom, "un trou dans une soustraction");
  const retire = tous("R4-2").filter(c => c.forme === "r-trou-retire");
  assert.ok(retire.length >= 30, `${retire.length} calculs`);
  retire.forEach(c => {
    assert.match(espaces(c.texte), /^−?\d+ − □ = −?\d+$/, c.texte);
    assert.ok(c.reponse < 0 && c.reponse <= -2, `${c.texte} : une réponse négative`);
    assert.ok(verifier(c).ok, c.texte);
  });
  for (let g = 1; g <= 200; g += 1) {
    const t = tenter("R4-2", g);
    assert.equal(t.filter(c => c.forme === "r-trou-retire").length, 1, `#${g}`);
    assert.equal(t.filter(c => c.forme === "r-trou-moins").length, 1, `#${g}`);
  }
});

test("l'aide de « 5 − □ = 8 » (planche du 04/12) : le saut + 3, « − □ = + 3 » pendant le calcul, « donc □ = −3 » à la correction", () => {
  const c = tous("R4-2").find(x => espaces(x.texte) === "5 − □ = 8");
  assert.ok(c);
  const R4 = CORE.MODULES.find(m => m.id === "R4");
  const aide = AIDES.droiteRelatifs(R4.aide(c));
  assert.match(aide, />− □ = \+ 3</);
  assert.doesNotMatch(aide, /−3|donc/, "l'aide ne donne pas la réponse");
  const fin = AIDES.droiteRelatifs(R4.image(c));
  assert.match(fin, />− □ = \+ 3, donc □ = −3</);
  assert.doesNotMatch(fin, /en tout/);
  assert.equal(R4.phrase(c), "Regarde : de 5 à 8, j’avance de 3. Soustraire □, c’est avancer de 3 : □ = −3. 5 − (−3) = 8.");
  // (Les autres trous gardent leur dessin.)
  const plus = tous("R4-2").find(x => x.forme === "r-trou-plus");
  assert.match(AIDES.droiteRelatifs(R4.image(plus)), /en tout/);
});

test("« Soustraire un relatif » : « 3 − (+8) » dans « moins un positif » ; −7 − (+7) rare ; les jetons, 14 colonnes au plus", () => {
  assert.equal(CORE.sortesDe("R3-1")[2].nom, "moins un positif");
  const l = tous("R3-1");
  const pos = l.filter(c => c.forme === "r-pos-moins-pos");
  assert.ok(pos.some(c => c.reponse < 0) && pos.some(c => c.reponse > 0), "3 − (+8) et 8 − (+3)");
  assert.ok(pos.filter(c => c.reponse < 0).length > pos.filter(c => c.reponse > 0).length, "le résultat négatif d'abord");
  l.filter(c => c.forme === "r-neg-moins-pos").forEach(c => {
    const [a, b] = c.donnees.termes.map(t => Math.abs(t.v));
    assert.equal(Boolean(c.donnees.rare), a === b, `${c.texte} : rare quand on retire le même nombre`);
  });
  const R3 = CORE.MODULES.find(m => m.id === "R3");
  l.forEach(c => { const j = R3.image(c); assert.ok(Math.abs(j.depart) + j.paires <= 14, c.texte); });
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter("R3-1", g);
    assert.ok(t.filter(c => c.donnees.rare).length <= 1, `#${g} : un double au plus`);
    assert.equal(t.filter(c => c.forme === "r-pos-moins-pos").length, 1, `#${g}`);
  }
});

test("« Diviser par un décimal » : un quotient de 11 à 20 par « Je tente », jamais pile 10, en dixièmes ou en centièmes", () => {
  const grands = tous("D15-2").filter(c => c.reponse > 10);
  assert.ok(grands.some(c => c.forme === "dixiemes") && grands.some(c => c.forme === "centiemes"));
  grands.forEach(c => assert.ok(c.reponse >= 11 && c.reponse <= 20 && Number.isInteger(c.reponse), c.texte));
  assert.ok(!tous("D15-2").some(c => c.reponse === 10));
  assert.ok(grands.some(c => espaces(c.texte) === "2,4 ÷ 0,2 = □" || espaces(c.texte) === "0,48 ÷ 0,04 = □") || grands.length > 10);
  for (let g = 1; g <= TIRAGES; g += 1) assert.equal(tenter("D15-2", g).filter(c => c.reponse > 10).length, 1, `#${g}`);
  // (L'aide compte en dixièmes : 24 sauts.)
  const D15 = CORE.MODULES.find(m => m.id === "D15");
  grands.forEach(c => {
    const image = D15.image(c);
    assert.equal(image.outil, "sauts-comptes");
    assert.equal(image.n, c.reponse, `${c.texte} : ${image.n} sauts`);
  });
});

test("« Multiplier 20, 300… par un décimal » en 2-2-2", () => {
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter("D11-2", g);
    CORE.sortesTentative("D11-2").forEach(s => assert.equal(t.filter(c => CORE.sorteDeTentative("D11-2", c) === s.n).length, 2, `#${g} ${s.nom}`));
  }
});

test("« Équations » : la solution en fraction deux fois (choix de Gwenaël du 04/12) — exception nommée à la règle 16", () => {
  // (17/7 se lit dans 7𝑥 = 17 : savoir quel nombre va en haut, c'est le
  // savoir testé — l'erreur 7/17 est nommée.)
  for (let g = 1; g <= TIRAGES; g += 1) assert.equal(tenter("E1-1", g).filter(c => c.forme === "e-frac").length, 2, `#${g}`);
  const frac = tous("E1-1").filter(c => c.forme === "e-frac");
  frac.forEach(c => {
    const [n, d] = c.ecrite.split("/").map(Number);
    assert.ok(espaces(c.texte).includes(`${d}𝑥 = ${n}`) || espaces(c.texte).includes(`${n} = ${d}𝑥`), `${c.texte} : la réponse se lit — exception voulue`);
  });
});

test("« Ajouter, soustraire plusieurs relatifs » : des décimaux relatifs enchaînés, un au moins par « Je tente » ; la touche « , » pour toute l'étoile", () => {
  assert.equal(CORE.niveauDe("R4-1").niveau.virgule, true);
  const dec = tous("R4-1").filter(c => c.forme === "r-trois-dec");
  assert.ok(dec.length >= 40);
  assert.ok(dec.some(c => !espaces(c.texte).startsWith("−")) && dec.some(c => espaces(c.texte).startsWith("−")));
  dec.forEach(c => assert.ok(!Number.isInteger(c.reponse) && Math.abs(c.reponse) <= 6, c.texte));
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter("R4-1", g);
    assert.ok(t.some(c => c.forme === "r-trois-dec"), `#${g}`);
    assert.equal(t.filter(c => c.forme === "r-paire-opposes").length, 1, `#${g} : la paire d'opposés une fois`);
  }
});

test("le correcteur de fractions compare en exact : une fraction égale est juste, une voisine est fausse", () => {
  const c = tous("F10-2").find(x => x.ecrite === "13/24");
  assert.ok(c);
  assert.ok(CORE.estJuste(c, CORE.lireReponse("13/24"), "13/24"));
  assert.ok(CORE.estJuste(c, CORE.lireReponse("26/48"), "26/48"));
  assert.ok(!CORE.estJuste(c, CORE.lireReponse("14/24"), "14/24"));
  // (Une voisine qui tombe à moins de 10⁻⁹ — impossible avec de petits
  // nombres, mais la comparaison ne dépend plus d'un écart.)
  const fictif = {texte: "□/□", reponse: 1 / 3, ecrite: "1/3"};
  assert.ok(!CORE.estJuste(fictif, 333333333 / 1000000000, "333333333/1000000000"));
  assert.ok(CORE.estJuste(fictif, 1 / 3, "3/9"));
});

test("« On te montre » : un calcul moyen de sa sorte ; « Fractions + et − : dénominateurs plus grands » : 5/6 + 3/8, les multiples font trouver 24", () => {
  const montre = cle => CORE.niveauDe(cle).niveau.apprends.calculs.montre;
  // (« On te montre » garde une case : le jumeau, les multiples font trouver 24.)
  assert.equal(espaces(montre("F10-2").texte), "5/6 + 3/8 = □/24");
  assert.match(CORE.niveauDe("F10-2").niveau.apprends.represente.consigne, /24 est le premier nombre des deux lignes/);
  assert.equal(espaces(montre("C2-1").texte), "25 − 6 + 5 = □");
  assert.equal(espaces(montre("C2-3").texte), "12 + 54 ÷ 9 = □");
  ["F10-2", "C2-1", "C2-3"].forEach(cle => {
    const r = CORE.rangDansEcriture(montre(cle), cle);
    assert.ok(r >= 0.3 && r <= 0.7, `${cle} : rang ${r}`);
  });
  // (Les exemples ne reviennent pas dans le « Je tente ».)
  ["F10-2", "C2-1", "C2-3"].forEach(cle => {
    const t = espaces(montre(cle).texte);
    for (let g = 1; g <= 200; g += 1) assert.ok(!tenter(cle, g).some(c => espaces(c.texte) === t), `${cle} #${g}`);
  });
});

test("« Les parenthèses d’abord » : les quatre combinaisons avec la division tournent dans « avec une division » ; « (13 − 5) ÷ 4 », « 54 ÷ (2 + 4) »", () => {
  // (La parenthèse au dividende et au diviseur : les deux écritures, à
  // chaque fois ; la somme et la différence y tournent.)
  const vues = new Set();
  const combinaison = c => `${/^\(/.test(espaces(c.texte)) ? "dividende" : "diviseur"} ${/\(\d+ \+/.test(espaces(c.texte)) ? "somme" : "différence"}`;
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter("C2-4", g);
    const div = t.filter(c => /÷/.test(c.texte));
    assert.equal(div.length, 2, `#${g}`);
    assert.deepEqual(div.map(c => c.forme).sort(), ["div-par-diff", "par-somme-div"], `#${g}`);
    div.forEach(c => vues.add(combinaison(c)));
  }
  assert.deepEqual([...vues].sort(), ["dividende différence", "dividende somme", "diviseur différence", "diviseur somme"]);
  const l = tous("C2-4", 200);
  assert.ok(l.some(c => espaces(c.texte) === "(13 − 5) ÷ 4 = □"));
  assert.ok(l.some(c => espaces(c.texte) === "54 ÷ (2 + 4) = □"));
  // (« 36 ÷ (5 + 4) », l'exemple de Codex, recopie sa réponse : règle 16.)
  assert.ok(!l.some(c => espaces(c.texte) === "36 ÷ (5 + 4) = □"));
});

test("la variété (Codex) : signes contraires dans les deux ordres ; quotients à gauche d'une différence ; × 0,25 avec un décimal des deux côtés ; plus de décimaux et de pourcentages", () => {
  const r21 = tous("R2-1");
  assert.ok(r21.some(c => /^−\d \+ \(\+\d\)/.test(espaces(c.texte))), "−5 + (+8)");
  const q = tous("C2-3").filter(c => c.forme === "q-diff-g");
  assert.ok(new Set(q.map(c => c.reponse)).size >= 10, "des réponses variées");
  assert.ok(q.some(c => espaces(c.texte) === "72 ÷ 8 − 6 = □") || q.some(c => c.donnees && /÷/.test(c.texte) && Number(espaces(c.texte).split(" ")[0]) > 60));
  const d13 = tous("D13-1");
  assert.ok(d13.some(c => c.forme === "fois-quart" && !Number.isInteger(c.donnees.x)), "7,2 × 0,25");
  assert.ok(d13.some(c => c.forme === "quart-gauche" && !Number.isInteger(c.donnees.x)), "0,25 × 4,8");
  const p12 = tous("P1-2");
  assert.ok(p12.filter(c => c.forme === "pc-decimal").length >= 20 && p12.filter(c => c.forme === "pc-pourcent").length >= 25);
  assert.ok(p12.some(c => espaces(c.texte) === "1,5 = □/4") && p12.some(c => espaces(c.texte) === "150 % = □/4"));
});

test("le calcul littéral : « Réduire » 7 (un décimal rare, la touche « , »), « Développer » 7 (le facteur à droite est une sorte), « Factoriser » 6", () => {
  assert.equal(CORE.niveauDe("L2-1").niveau.virgule, true);
  const r = tous("L2-1");
  const dec = r.filter(c => c.l2.dec);
  assert.deepEqual([...new Set(dec.map(c => c.forme))].sort(), ["r-moins", "r-plus"]);
  assert.ok(dec.length >= 10 && dec.some(c => /,/.test(c.texte)));
  // (Une constante qui devient négative, dans les deux familles.)
  ["r-deux", "r-deux-d"].forEach(forme => {
    const neg = r.filter(c => c.forme === forme && c.l2.n < 0);
    assert.ok(neg.length >= 5, `${forme} : ${neg.length}`);
    neg.forEach(c => {
      assert.match(espaces(c.texte), /= □𝑥 − □$/, c.texte);
      assert.ok(c.attendus[1] > 0, c.texte);
    });
  });
  const d = tous("L2-2");
  assert.ok(d.some(c => c.forme === "d-plus" && c.l2.ordre && /^\d\(\d \+ \d𝑥\)/.test(espaces(c.texte))), "k(b + a𝑥)");
  assert.ok(d.some(c => c.forme === "d-droite" && c.l2.moins && /^\(\d𝑥 − \d\) × \d/.test(espaces(c.texte))), "(a𝑥 − b) × k");
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t1 = tenter("L2-1", g);
    assert.equal(t1.filter(c => c.l2.dec).length, 1, `L2-1 #${g}`);
    assert.ok(t1.some(c => c.forme === "r-plus" && !c.l2.dec) && t1.some(c => c.forme === "r-moins" && !c.l2.dec), `L2-1 #${g} : a𝑥 + b𝑥 et a𝑥 − b𝑥 avec des entiers`);
    const t2 = tenter("L2-2", g);
    assert.equal(t2.filter(c => c.forme.startsWith("d-un")).length, 1, `L2-2 #${g} : le 1 caché une fois`);
    assert.equal(t2.filter(c => c.forme === "d-droite").length, 2, `L2-2 #${g} : le facteur à droite deux fois`);
  }
  // (Les phrases, J'écris : « 3 − 8 = −? ».)
  const neg = r.find(c => c.forme === "r-deux" && c.l2.n < 0);
  const L2 = CORE.MODULES.find(m => m.id === "L2");
  assert.match(espaces(L2.phrase(neg)), new RegExp(`= ${neg.l2.ax}𝑥 − ${-neg.l2.n}\\.$`));
  assert.match(espaces(L2.phrase(neg)), / = −\d+ ?;|= −\d+\./);
});

test("le vérificateur indépendant : toutes les réponses de la 5e (« Je tente », J'apprends, retours) recalculées en rationnels exacts", () => {
  let n = 0;
  const faux = [];
  // (« Mots et problèmes » : vérifiées dans leur lot, tests/defi-calcul-lot-mots-et-operations.test.mjs.)
  CINQUIEME.filter(cle => !/^O[1-9]-/.test(cle)).forEach(cle => {
    for (let g = 1; g <= 60; g += 1) {
      const liste = [...tenter(cle, g), ...CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25})];
      for (let j = 0; j < 6; j += 1) { const u = CORE.genererUn(cle, g * 31 + j, {tour: j}); if (u) liste.push(u); }
      liste.forEach(c => {
        n += 1;
        let r;
        try { r = verifier(c); } catch (e) { r = {ok: false, detail: e.message}; }
        if (!r.ok && faux.length < 10) faux.push(`${cle} ${c.texte} : ${r.detail}`);
      });
    }
  });
  assert.ok(n > 50000, `${n} calculs`);
  assert.deepEqual(faux, []);
  // (Le vérificateur sait dire faux.)
  assert.equal(verifier({texte: "3(2𝑥 − 5) = □𝑥 − □", attendus: [6, 14]}).ok, false);
  assert.equal(verifier({texte: "5 − □ = 8", reponse: 3}).ok, false);
  assert.equal(verifier({texte: "7𝑥 = 19 ; 𝑥 = □/□", reponse: 7 / 19, ecrite: "7/19"}).ok, false);
});

test("la case où l'on tape : le même bord bleu partout, aussi quand elle est seule", () => {
  const css = lire("outils/calcul_mental/defi_calcul.css");
  assert.match(css, /\n\.inline-answer\.est-active \{ border-color: var\(--blue\); background: #f2f7ff;/);
  assert.doesNotMatch(css, /\.inline-answer\[data-partie\]\.est-active/);
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /const active = !status && !state\.waitingForContinue;\n\s+slot\.className = `inline-answer\$\{status \? ` \$\{status\}` : ""\}\$\{active \? " est-active" : ""\}`;/);
  // (Les cases grises de J'écris et la correction ne changent pas.)
  assert.match(css, /span\.apres \.inline-answer\.est-vide \{ border-color: #d5e0e8;/);
});

test("la page et le serveur : les copies prof/ identiques, l'annonce lit la longueur de la carte", () => {
  assert.equal(lire("_serveur/public/prof/defi_calcul_core.js"), lire("outils/calcul_mental/defi_calcul_core.js"));
  assert.equal(lire("_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("outils/calcul_mental/defi_calcul_mon_parcours.js"));
  // (Le compte d'un « Je tente » de 8 : 7 justes pour gagner ; de 7 : 6.)
  const carte = CORE.carte();
  assert.equal(P.calculsDeTentative(carte, "R3", 1), 8);
  assert.deepEqual(P.compteDeTentative(P.calculsDeTentative(carte, "R3", 1)), {calculs: 8, fauxPermis: 1, justes: 7});
  assert.deepEqual(P.compteDeTentative(P.calculsDeTentative(carte, "L2", 1)), {calculs: 7, fauxPermis: 1, justes: 6});
});
