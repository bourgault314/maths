// Défi calcul, lot « les étoiles qui manquent » (23/12/2026) : seize étoiles
// neuves et sept complétées, demandées par les programmes ; et la lettre qui
// change, un calcul sur quatre, en 4e, 3e et 2de. Validé par Gwenaël sur planches.
import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";

const exiger = createRequire(import.meta.url);
const CORE = exiger("../outils/calcul_mental/defi_calcul_core.js");
const MP = exiger("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const TYPES = exiger("../outils/calcul_mental/defi_calcul_types.js");
const {CARTES} = exiger("../outils/calcul_mental/defi_calcul_retenir.js");

const NEUVES = {
  "N1-5": 2, "M1-14": 2, "M2-3": 2, "A5-6": 2, "N1-6": 3, "N1-7": 4, "N2-3": 4, "M15-2": 5,
  "N1-8": 6, "N2-4": 6, "E4-1": 7, "E4-2": 7, "L5-1": 8, "L5-2": 8, "L5-3": 8, "E4-3": 9
};
const COMPLETEES = ["A1-3", "A11-2", "N1-3", "X1-3", "L2-5", "X2-1", "E2-3"];
const plat = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const sansEspace = t => plat(t).replace(/ /g, "");
const series = (cle, n = 40) => Array.from({length: n}, (_, k) => CORE.genererTentative(cle, {graine: 13 * k + 1, essai: 1 + k % 3}));
const tires = cle => [...new Map(series(cle).flat().map(c => [c.texte, c])).values()];
// Ce que la page envoie à la correction : la valeur, et ce qui est tapé.
const juste = c => CORE.estJuste(c, c.reponse, String(CORE.ecrireReponse(c) || ""));
const nombre = t => Number(t.replace(",", "."));

test("les seize étoiles neuves sont à leur place, et tirent des séries entières", () => {
  for (const [cle, palier] of Object.entries(NEUVES)) {
    assert.equal(CORE.niveauDe(cle).niveau.palier, palier, cle);
    assert.ok(TYPES.typesDe(cle).length >= 1 && TYPES.typesDe(cle).length <= 4, `${cle} : un à quatre types`);
    assert.ok(palier < 7 || CARTES[cle], `${cle} : son cours`);
    for (const serie of series(cle, 12)) {
      assert.ok(serie.length >= 6 && serie.length <= 9, `${cle} : ${serie.length} calculs`);
      assert.equal(new Set(serie.map(c => c.texte)).size, serie.length, `${cle} : jamais deux fois le même`);
      assert.ok(new Set(serie.map(c => String(c.reponse))).size > 1, `${cle} : pas toujours la même réponse`);
      serie.forEach(c => assert.ok(juste(c), `${cle} ${c.texte} : sa réponse est acceptée`));
    }
  }
  assert.equal(CORE.niveauDe("N2-1").niveau.palier, 4, "« Le nombre entier le plus proche » passe au CM1");
  assert.equal(CORE.niveauDe("M15-1").niveau.palier, 5, "« Le plus petit multiple commun » passe au CM2");
});

test("chaque calcul des étoiles neuves et complétées a un type, jusqu'au bout", () => {
  for (const cle of [...Object.keys(NEUVES), ...COMPLETEES])
    for (const c of tires(cle)) assert.ok(TYPES.typeDuCalcul(cle, CORE.axesDuJeTente(cle, c)), `${cle} ${c.texte}`);
});

test("les comparaisons, recalculées à part", () => {
  const valeur = t => { const [a, b] = t.split("/"); return b ? nombre(a) / nombre(b) : nombre(a); };
  for (const cle of ["N1-5", "N1-6", "N1-7", "N1-8"]) {
    const vus = new Set();
    for (const c of tires(cle)) {
      const [g, d] = sansEspace(c.texte).split("□").map(valeur);
      const signe = Math.abs(g - d) < 1e-9 ? "=" : g < d ? "<" : ">";
      vus.add(signe);
      assert.equal({1: "<", 5: "=", 3: ">"}[c.reponse], signe, `${cle} ${c.texte}`);
    }
    assert.ok(vus.has("<") && vus.has(">"), `${cle} : les deux sens`);
  }
});

test("doubles et moitiés, × 10, + 19 et + 29, plus grand diviseur : recalculés à part", () => {
  const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
  for (const c of tires("M1-14")) {
    const t = plat(c.texte), n = Number(sansEspace(t).match(/\d+/g)[0]);
    assert.equal(c.reponse, /^double/.test(t) ? 2 * n : /^moitié/.test(t) ? n / 2 : n * 25, t);
  }
  for (const cle of ["M2-3", "A5-6"]) for (const c of tires(cle)) {
    const [a, b] = sansEspace(c.texte).match(/\d+/g).map(Number);
    assert.equal(c.reponse, cle === "M2-3" ? a * b : a + b, c.texte);
    assert.ok(a < 100, c.texte);
  }
  for (const c of tires("M15-2")) {
    const [a, b] = sansEspace(c.texte).match(/\d+/g).map(Number);
    assert.equal(c.reponse, pgcd(a, b), c.texte);
    assert.ok(c.reponse > 1, `${c.texte} : jamais 1`);
  }
});

test("A1-3 : « 13 − □ = 7 » passe la dizaine ; A11-2 : « 17 − 2 » ne la passe pas", () => {
  const retire = tires("A1-3").filter(c => /^\d+−□=\d+$/.test(sansEspace(c.texte)));
  assert.ok(retire.length > 5);
  retire.forEach(c => { const [a, r] = sansEspace(c.texte).match(/\d+/g).map(Number); assert.equal(c.reponse, a - r); assert.ok(a > 10 && a <= 20 && r < 10, c.texte); });
  const recule = tires("A11-2").map(c => sansEspace(c.texte).match(/\d+/g).map(Number)).filter(([a]) => a % 10);
  assert.ok(recule.length > 5);
  recule.forEach(([a, b]) => assert.ok(b <= 2 && a % 10 >= b, `${a} − ${b}`));
});

test("E4-3 : diviser par un nombre négatif change le sens, vérifié avec des valeurs", () => {
  for (const c of tires("E4-3")) {
    const t = sansEspace(CORE.avecLeX(c).texte).split(";")[0];
    const m = t.match(/^([−\d,]*)𝑥([<>⩽⩾])([−\d,]+)$/);
    assert.ok(m, c.texte);
    const lire = s => (s === "" ? 1 : s === "−" ? -1 : nombre(s.replace("−", "-")));
    const [a, b] = [lire(m[1]), lire(m[3])];
    const vrai = x => ({"<": a * x < b, ">": a * x > b, "⩽": a * x <= b, "⩾": a * x >= b})[m[2]];
    const borne = b / a;
    assert.ok(Number.isInteger(borne), `${c.texte} : une borne entière`);
    const sens = vrai(borne + 1) ? ">" : "<";
    assert.notEqual(vrai(borne + 1), vrai(borne - 1));
    const attendu = vrai(borne) ? {"<": "⩽", ">": "⩾"}[sens] : sens;
    const solution = sansEspace(JSON.stringify([c.reponse, CORE.reponseEcrite ? CORE.reponseEcrite(c) : "", CORE.phraseDe(c)]));
    assert.ok(solution.includes(attendu), `${c.texte} : ${attendu} dans ${solution}`);
  }
});

test("la lettre change dans un calcul sur quatre environ, et partout dans ce calcul", () => {
  const etoiles = ["L1-3", "E1-2", "E1-3", "L2-6", "L2-4", "L2-5", "L5-2", "L5-3", "E1-4", "E3-1", "E4-3", "E2-1", "E2-5", "L3-1", "L3-2"];
  let tous = 0, lettres = 0;
  const vues = new Set();
  for (const cle of etoiles) for (const c of series(cle, 15).flat()) {
    tous += 1;
    if (!c.lettre) continue;
    lettres += 1;
    vues.add(c.lettre);
    assert.ok(!c.texte.includes("𝑥"), `${cle} ${c.texte}`);
    for (const f of ["aideDe", "rappelDe", "phraseDe", "dessinAEtapesDe"]) {
      const sortie = JSON.stringify(CORE[f](c), (k, v) => (["cle", "forme", "modele"].includes(k) ? undefined : v)) || "";
      assert.ok(!sortie.includes("𝑥"), `${cle} ${c.texte} : ${f} garde 𝑥`);
    }
    const x = CORE.avecLeX(c);
    assert.ok(x.texte.includes("𝑥") && !x.texte.includes(c.lettre), `${c.texte} → ${x.texte}`);
    assert.ok(juste(c), c.texte);
  }
  assert.ok(lettres / tous > .15 && lettres / tous < .35, `${lettres} sur ${tous}`);
  assert.deepEqual([...vues].sort(), ["𝑎", "𝑛", "𝑦"].sort());
  // Les fonctions gardent 𝑥, la 5e aussi.
  for (const cle of ["L1-4", "E4-1", "E4-2"]) for (const c of tires(cle)) if (c.texte.includes("f(") || cle !== "L1-4") assert.ok(!c.lettre, c.texte);
});

test("les étoiles déjà gagnées restent gagnées quand le parcours reçoit les nouvelles places", () => {
  for (const version of [33, 34, 35]) {
  const vieux = {version, modules: {N2: {b: [7, 7], e: ["2026-11-20", "2026-11-20"], a: [1, 1]}, M15: {b: [7], e: ["2026-11-20"], a: [1]}, A5: {b: [7, 7, 0, 0, 0], e: ["2026-11-20", "2026-11-20", null, null, null], a: [1, 1, 0, 0, 0]}}};
  const lu = MP.normaliserParcours(vieux, {aujourdhui: "2026-12-24"});
  assert.equal(lu.version, 36);
  assert.deepEqual([lu.modules.N2.b.slice(0, 2), lu.modules.N2.e.slice(0, 2)], [[7, 7], ["2026-11-20", "2026-11-20"]]);
  assert.deepEqual([lu.modules.M15.b[0], lu.modules.M15.e[0]], [7, "2026-11-20"]);
  assert.deepEqual([lu.modules.A5.b.slice(0, 5), lu.modules.A5.b[5], lu.modules.A5.e[5]], [[7, 7, 0, 0, 0], 0, null], "la neuve est vide");
  }
});

test("le carnet redonne le calcul (un calcul lettré trop long y revient en 𝑥)", () => {
  for (const cle of [...Object.keys(NEUVES), "L2-5", "E1-2", "L5-2"]) for (const c of tires(cle)) {
    const [module, n] = cle.split("-");
    const ecrit = CORE.ecrireReponse(c);
    const p = MP.noterRate(MP.creerParcours(), {module, niveau: Number(n), texte: c.texte, ecrit, attendue: ecrit, activite: 1}, {aujourdhui: "2026-12-23", minute: 5});
    const [rate] = MP.ratesDe(p.rates);
    assert.ok(rate && rate.texte, `${cle} ${c.texte} : gardé`);
    assert.equal(sansEspace(rate.texte.replace(/[𝑎𝑦𝑛]/gu, "𝑥")), sansEspace(c.texte.replace(/[𝑎𝑦𝑛]/gu, "𝑥")), cle);
  }
});

test("« 𝑥 + 𝑥 = □ » se choisit (𝑥, 2𝑥, 𝑥²…) ; « 1 + 2 = □ » reste un nombre, à l'écran et dans les erreurs gardées", () => {
  assert.ok(CORE.caseTrigo("𝑥 + 𝑥 = □", 0) && CORE.caseTrigo("1 × 𝑎 = □", 0));
  const lu = (module, texte) => {
    const p = MP.noterRate(MP.creerParcours(), {module, niveau: 1, texte, ecrit: "7", attendue: "7", activite: 1}, {aujourdhui: "2026-12-23", minute: 5});
    return MP.ratesDe(p.rates)[0].donnee;
  };
  assert.equal(lu("L5", "𝑥 + 𝑥 = □"), "2𝑥");
  for (const [module, texte] of [["A1", "3 + 4 = □"], ["M4", "7 × 1 = □"], ["A1", "9 − 2 = □"]]) {
    assert.equal(CORE.caseTrigo(texte, 0), false, texte);
    assert.equal(lu(module, texte), "7", texte);
  }
});

test("le serveur garde les étoiles neuves, leurs marques et leurs erreurs (modules E4 et L5 compris)", () => {
  const J = "2026-12-23";
  let p = MP.creerParcours();
  const carte = CORE.carte();
  for (const cle of Object.keys(NEUVES)) {
    const [module, n] = cle.split("-");
    const r = MP.appliquerTentative(p, {module, niveau: Number(n), reponses: Array.from({length: CORE.tailleTentative(cle)}, () => ({juste: true, ms: 1500}))}, {aujourdhui: J, carte, ouvertes: Object.keys(NEUVES)});
    assert.equal(r.refuse, undefined, `${cle} : ${r.refuse}`);
    p = r.parcours;
  }
  for (const cle of Object.keys(NEUVES)) {
    const [module, n] = cle.split("-");
    const [c] = CORE.genererTentative(cle, {graine: 5});
    p = MP.noterRate(p, {module, niveau: Number(n), texte: c.texte, ecrit: "9", attendue: CORE.ecrireReponse(c), activite: 1}, {aujourdhui: J, minute: 5});
  }
  const script = `require ${JSON.stringify(fileURLToPath(new URL("../_serveur/public/lib/progression.php", import.meta.url)))}; echo json_encode(filtrer_progression('defi-calcul', json_decode(stream_get_contents(STDIN), false)), JSON_UNESCAPED_UNICODE);`;
  const php = spawnSync("php", ["-r", script], {input: JSON.stringify(p), encoding: "utf8"});
  assert.equal(php.status, 0, php.stderr);
  const {prenom, ...envoye} = JSON.parse(JSON.stringify(p));
  const {prenom: _, ...garde} = JSON.parse(php.stdout);
  assert.deepEqual(MP.normaliserParcours(garde, {aujourdhui: J}), MP.normaliserParcours(envoye, {aujourdhui: J}));
  for (const cle of Object.keys(NEUVES)) { const [m, n] = cle.split("-"); assert.ok(garde.modules[m].b[n - 1] > 0, cle); }
});

test("« J'écris » : les étapes et la consigne ont la lettre du calcul, jamais 𝑥 à la place de 𝑎", () => {
  let vus = 0;
  for (const cle of ["E1-2", "L2-5", "L5-1", "L5-2", "L5-3", "E1-6", "L3-3"]) for (let g = 1; g <= 40; g += 1) {
    const {calcul, ecris} = CORE.ecrisTire(cle, {graine: g});
    const lettre = (calcul.texte.match(/[𝑎𝑦𝑛]/u) || [""])[0];
    if (!lettre) continue;
    vus += 1;
    const dit = [ecris.consigne || "", ...ecris.etapes.map(e => e.texte)].join(" ");
    assert.ok(!dit.includes("𝑥"), `${calcul.texte} : ${dit}`);
  }
  assert.ok(vus > 20, `${vus} calculs avec une autre lettre`);
  const tire = CORE.ecrisTire("L5-1", {graine: 2, exclure: ["𝑎 × 𝑎 = □", "𝑦 × 𝑦 = □"]});
  assert.equal(tire.calcul.texte, "𝑛 × 𝑛 = □");
});
