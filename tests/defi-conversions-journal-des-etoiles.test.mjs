// Défi conversions, version 5 (24/12/2026) : le journal des étoiles
// (`gestes`, ce qui est arrivé à chaque étoile jour par jour) et le carnet
// de l'année (`carnet`, les jours de travail). Le format et la fusion sont
// ceux de Défi calcul ; la page du professeur les lit par P.gestes,
// P.journalDepuis et P.carnet.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const charger = createRequire(import.meta.url);
const P = charger("../outils/conversions/defi_conversions_parcours.js");
const CALCUL = charger("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const J = "2026-12-24";
const jour = n => P.ajouterJours(J, n);
const T = P.GESTES;
const gagner = (p, code, quand = J) => P.gagner(p, code, quand, {parTente: true}).parcours;
const lus = p => P.gestes(p).map(g => `${g.jour} ${g.etoile} ${g.quoi}`);
const json = JSON.stringify;
const base = plus => Object.assign({version: 5, epoque: 0, etoiles: {}, faits: {}, ceintures: [null, null, null, null, null, null], seances: {}, rates: {}, gestes: [], carnet: [], types: []}, plus);
// Le numéro du 24/12/2026 (0 : le 01/01/2026).
const N = 357;

test("chaque geste est noté une fois, à son jour, avec son étoile", () => {
  let p = P.noterTenteRate(P.creer(), "R2", J);
  p = P.noterLecon(p, "R2", "commencee", J);
  p = P.noterLecon(p, "R2", "arretee", J);
  p = P.noterLecon(p, "R2", "finie", J);
  p = gagner(p, "R2");
  assert.deepEqual(lus(p), [`${J} R2 tenteRate`, `${J} R2 arrete`, `${J} R2 gagneeTente`], "ouvrir et finir la leçon ne se notent pas");
  p = P.noterRetour(p, "R2", "juste", jour(1));
  assert.equal(P.gestes(p).length, 3, "un retour réussi ne se note pas");
  p = P.noterRetour(p, "R2", "attend", jour(2), 1);
  assert.equal(P.gestes(p).length, 3, "la 2e question attend : rien n'est décidé");
  p = P.noterRetour(p, "R2", "retrouve", jour(2), 1);
  p = P.noterRetour(p, "R2", "attend", jour(3), 1);
  p = P.noterRetour(p, "R2", "perdue", jour(3), 1);
  p = gagner(p, "R2", jour(3));
  assert.deepEqual(lus(p).slice(0, 3), [`${jour(3)} R2 partie`, `${jour(3)} R2 regagnee`, `${jour(2)} R2 rateRetour`], "du plus récent au plus ancien ; la perte avant le regain");
  assert.equal(P.gagner(P.creer(), "R2", J).parcours.gestes[1] % 8, T.gagneeApprends, "gagnée sans « Je tente » : son code à elle");
});

test("ce qui ne change pas l'étoile ne note rien ; deux « Je tente » ratés le même jour restent deux", () => {
  let p = gagner(P.creer(), "R2");
  const avant = json(p.gestes);
  p = P.noterTenteRate(p, "R2", J);
  p = P.noterLecon(p, "R2", "arretee", J);
  p = gagner(p, "R2");
  p = P.noterRetour(p, "C1", "perdue", J);
  p = P.noterRetour(p, "R2", "autre chose", J);
  assert.equal(json(p.gestes), avant);
  const q = P.noterTenteRate(P.noterTenteRate(P.creer(), "C1", J), "C1", J);
  assert.deepEqual(lus(q), [`${J} C1 tenteRate`, `${J} C1 tenteRate`]);
});

test("une étoile par cœur : plusieurs faits ratés le même jour, une seule fois « ratée au retour »", () => {
  const faits = ["r:c1", "r:c2", "r:c3"];
  let p = P.gagner(P.creer(), "R1", J, {parTente: true, faits}).parcours;
  p = P.noterFait(p, "R1", "r:c1", true, jour(1));
  assert.equal(P.gestes(p).length, 1, "un fait juste ne se note pas");
  p = P.noterFait(p, "R1", "r:c2", false, jour(1));
  p = P.noterFait(p, "R1", "r:c3", false, jour(1));
  p = P.noterFait(p, "R1", "r:c2", false, jour(2));
  assert.deepEqual(lus(p), [`${jour(2)} R1 rateRetour`, `${jour(1)} R1 rateRetour`, `${J} R1 gagneeTente`]);
});

test("le format est celui de Défi calcul : mêmes codes, même place des jours, mêmes marques, même journal après fusion", () => {
  const p = gagner(P.creer(), "Q9f");
  assert.deepEqual(p.gestes, [900000 + N, 64 * 8 + 5]);
  for (const cle of ["garder", "jour", "coupe", "base", "tenteRate", "arrete", "rateRetour", "partie", "gagneeTente", "gagneeApprends", "regagnee"]) assert.equal(T[cle], CALCUL.GESTES[cle], cle);
  assert.equal(P.SEUILS.carnet.garder, CALCUL.SEUILS.carnet.garder);
  // Les mêmes nombres (une étoile que les deux applis connaissent), le même
  // résultat dans les deux moteurs.
  const a = [900010, 9, 9, 13, 900012, 12];
  const b = [900010, 9, 14, 900011, 15];
  assert.deepEqual(P.fusionner(base({gestes: a}), base({gestes: b})).gestes, CALCUL.fusionnerGestes(a, b));
});

test("deux appareils : rien de perdu, rien de doublé, les deux sens ; trois copies : tous les ordres", () => {
  const depart = gagner(P.noterTenteRate(P.creer(), "R2", J), "R2");
  const a = gagner(depart, "C1", jour(1));
  const b = P.noterTenteRate(P.noterRetour(depart, "R2", "retrouve", jour(1), 1), "C1", jour(1));
  const f = P.fusionner(a, b);
  assert.equal(json(f), json(P.fusionner(b, a)));
  assert.equal(json(P.fusionner(f, depart)), json(f), "une vieille copie n'ajoute rien");
  assert.equal(json(P.fusionner(f, f)), json(f), "la même copie reçue deux fois non plus");
  assert.deepEqual(lus(f), [`${jour(1)} C1 tenteRate`, `${jour(1)} R2 rateRetour`, `${jour(1)} C1 gagneeTente`, `${J} R2 tenteRate`, `${J} R2 gagneeTente`]);
});

// Un petit hasard refait à l'identique.
function hasard(graine) {
  let x = graine;
  return n => { x = (x * 1103515245 + 12345) % 2147483648; return Math.floor(x / 65536) % n; };
}
test("au hasard, journaux pleins compris : la réunion de trois copies ne dépend ni de l'ordre ni du regroupement", () => {
  for (let graine = 1; graine <= 40; graine += 1) {
    const h = hasard(graine);
    const copie = () => {
      const g = [];
      const debut = h(40);
      for (let d = 0; d < 260; d += 1) {
        if (h(5) === 0) continue;
        g.push(T.jour + debut + d);
        for (let k = h(graine % 2 ? 4 : 18); k >= 0; k -= 1) g.push((1 + h(64)) * 8 + 1 + h(7));
      }
      return base({gestes: g});
    };
    const [a, b, c] = [copie(), copie(), copie()];
    const F = P.fusionner;
    const attendu = json(F(F(a, b), c));
    for (const autre of [F(a, F(b, c)), F(F(c, a), b), F(b, F(a, c)), F(F(b, a), F(c, a))]) assert.equal(json(autre), attendu, `graine ${graine}`);
    assert.ok(JSON.parse(attendu).gestes.length <= T.garder);
    assert.equal(json(P.normaliser(JSON.parse(attendu))), attendu, "relire ne change rien");
  }
});

test("le journal plein : les jours les plus anciens partent entiers et ne reviennent pas ; journalDepuis le dit", () => {
  assert.equal(P.journalDepuis(P.creer()), null, "vide : on ne sait rien");
  const g = [];
  for (let d = 0; d < 300; d += 1) g.push(T.jour + d, ...Array.from({length: 9}, (_, k) => (k + 1) * 8 + 1));
  const plein = P.normaliser(base({gestes: g}));
  assert.ok(plein.gestes.length <= T.garder && plein.gestes[0] >= T.coupe && plein.gestes[0] < T.jour, "la marque en tête");
  const premier = P.gestes(plein).at(-1).jour;
  assert.equal(P.journalDepuis(plein), premier);
  assert.equal(P.gestes(plein).filter(x => x.jour === premier).length, 9, "le premier jour gardé est entier");
  const vieille = base({gestes: g.slice(0, 500)});
  assert.equal(json(P.fusionner(plein, vieille).gestes), json(plein.gestes), "une vieille copie ne ramène pas un jour parti");
  assert.equal(P.journalDepuis(gagner(P.creer(), "R2")), J);
  // Une horloge revenue avant la marque : l'étoile est notée, pas le journal.
  const p = gagner(plein, "R2", "2026-01-02");
  assert.ok(P.estTenue(p, "R2"));
  assert.equal(json(p.gestes), json(plein.gestes));
});

test("une donnée abîmée est écartée seule ; un jour illisible ne glisse pas sur le jour d'avant", () => {
  const p = P.normaliser(base({gestes: [21, "x", null, T.jour + 5, 21, 0, 8, 65 * 8 + 1, 1.5, -3, T.coupe + 9, 907811, 17, T.jour + 7, 22]}));
  assert.deepEqual(p.gestes, [T.jour + 5, 21, T.jour + 7, 22]);
  for (const faux of [null, "x", {}, 3]) assert.deepEqual(P.normaliser(base({gestes: faux, carnet: faux})).gestes, []);
  for (const horloge of ["2025-12-31", "2099-01-01", "pas un jour", "2026-02-30"]) {
    const q = P.noterTenteRate(P.creer(), "R2", horloge);
    assert.deepEqual(q.gestes, [], horloge);
  }
});

const SEANCE = (quand, id, plus = {}) => Object.assign({id, posees: 10, justes: 8, secondes: 600}, plus, {quand});
const noter = (p, s) => P.noterSeance(p, s, s.quand).parcours;

test("le carnet : la somme des séances d'un jour ; il se recopie sans jamais compter deux fois", () => {
  let p = noter(P.creer(), SEANCE(J, 1));
  p = noter(p, SEANCE(J, 2, {posees: 4, justes: 4, secondes: 290}));
  p = noter(p, SEANCE(jour(1), 3, {posees: 0, justes: 0, tentes: 1, secondes: 20}));
  p = noter(p, SEANCE(jour(2), 4, {posees: 0, justes: 0, secondes: 30}));
  assert.deepEqual(P.carnet(p), [{jour: J, minutes: 15, posees: 14, justes: 12}, {jour: jour(1), minutes: 1, posees: 0, justes: 0}], "une page ouverte sans rien faire n'est pas un jour de travail");
  assert.equal(json(P.normaliser(P.normaliser(p))), json(p));
  // La même séance qui avance (même identifiant).
  p = noter(p, SEANCE(J, 2, {posees: 6, justes: 5, secondes: 600}));
  assert.deepEqual(P.carnet(p)[0], {jour: J, minutes: 20, posees: 16, justes: 13});
});

test("le carnet : un jour reste quand ses séances sortent des 150 ; 300 jours au plus", () => {
  let p = P.creer();
  for (let i = 0; i < 320; i += 1) p = noter(p, SEANCE(P.ajouterJours("2026-01-05", i), i + 1));
  assert.equal(P.listes(p).length, 150);
  const c = P.carnet(p);
  assert.equal(c.length, 300);
  assert.deepEqual([c[0].jour, c.at(-1).jour], [P.ajouterJours("2026-01-05", 20), P.ajouterJours("2026-01-05", 319)]);
  assert.ok(c.every(x => x.minutes === 10 && x.posees === 10));
});

test("le carnet : deux appareils le même jour se réunissent dans les deux sens ; une rangée abîmée part seule", () => {
  const a = noter(P.creer(), SEANCE(J, 1));
  const b = noter(P.creer(), SEANCE(J, 2, {posees: 5, justes: 5, secondes: 300}));
  const f = P.fusionner(a, b);
  assert.equal(json(f), json(P.fusionner(b, a)));
  assert.deepEqual(P.carnet(f), [{jour: J, minutes: 15, posees: 15, justes: 13}], "les séances réunies, la somme");
  const p = P.normaliser(base({carnet: [335, 10, 5, 4, 336, -2, 5, 4, 337, -1, 5, 9, 338, 1, 2]}));
  assert.deepEqual(p.carnet, [335, 10, 5, 4, 337, -1, 5, 5], "ni la rangée abîmée, ni la rangée coupée ; jamais plus de justes que de posées");
  assert.equal(P.carnet(p)[1].minutes, null, "minutes pas connues");
});

test("une version 3 ou 4 se relit sans rien perdre : journal vide, carnet rempli par les séances", () => {
  let p = noter(gagner(P.noterTenteRate(P.creer(), "R2", J), "R2"), SEANCE(J, 1));
  p = P.noterRate(p, {code: "C3", activite: "tente", texte: "4,7 L = … cL", donnee: "47 cL", attendue: "470 cL"}, J, {tirage: 7});
  for (const version of [3, 4]) {
    const v = JSON.parse(json(p));
    v.version = version;
    delete v.gestes;
    delete v.carnet;
    if (version === 3) delete v.rates;
    const lu = P.normaliser(v);
    assert.equal(lu.version, 5);
    assert.deepEqual([lu.etoiles, lu.seances, lu.ceintures], [p.etoiles, p.seances, p.ceintures]);
    assert.equal(Object.keys(lu.rates).length, version === 3 ? 0 : 1);
    assert.deepEqual(P.gestes(lu), [], "rien n'est deviné");
    assert.deepEqual(P.carnet(lu), P.carnet(p));
    const f = P.fusionner(v, p);
    assert.equal(json(f), json(P.fusionner(p, v)));
    assert.deepEqual(f.gestes, p.gestes, "une copie d'avant n'efface pas le journal");
  }
  // Une version 4 qui porterait un journal ne vient pas du moteur.
  assert.deepEqual(P.normaliser(base({version: 4, gestes: [T.jour, 21]})).gestes, []);
});

function memoire() {
  const m = new Map();
  return {getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, _m: m};
}
const v4 = plus => { const p = JSON.parse(json(base(plus))); p.version = 4; delete p.gestes; delete p.carnet; delete p.types; return json(p); };

test("l'appareil : la case de la version 4 est relue, vidée, mise de côté ; un onglet de version 4 resté ouvert ne perd rien", () => {
  for (const code of ["", "ABCDEF"]) {
    const st = memoire();
    P.selAppareil(st);
    const cle4 = P.cleStockage(code, st, "mathsgo-defi-conversions-parcours-4");
    const cle5 = P.cleStockage(code, st);
    assert.ok(cle5.startsWith("mathsgo-defi-conversions-parcours-5"));
    const R2 = gagner(P.creer(), "R2").etoiles;
    st.setItem(cle4, v4({epoque: 1, etoiles: R2}));
    let p = P.charger(st, code);
    assert.ok(P.estTenue(p, "R2") && p.epoque === 1);
    assert.ok(!st.getItem(cle5), "lire n'écrit rien");
    p = gagner(p, "C1");
    assert.ok(P.sauver(st, p, code));
    assert.deepEqual(JSON.parse(st.getItem(cle4)), JSON.parse(v4({epoque: 1})), "vide, à la bonne époque");
    assert.ok(st.getItem(cle4 + ":v4"));
    // L'onglet de version 4, toujours ouvert, range une étoile de plus.
    st.setItem(cle4, v4({epoque: 1, etoiles: Object.assign({}, R2, gagner(P.creer(), "D1").etoiles)}));
    assert.ok(P.sauver(st, p, code), "l'onglet de version 5 range encore, sans l'effacer");
    const relu = P.charger(st, code);
    assert.deepEqual(P.tenues(relu).sort(), ["C1", "D1", "R2"]);
    assert.deepEqual(lus(relu), [`${J} C1 gagneeTente`], "le journal ne dit que ce qui a été noté");
    // Un effacement fait par l'onglet de version 4 gagne.
    st.setItem(cle4, v4({epoque: 2}));
    assert.equal(P.sauver(st, p, code), false);
    assert.equal(P.tenues(P.charger(st, code)).length, 0);
  }
});

// Les étoiles gardées, montrées ou non.
const gardees = p => Object.keys(P.normaliser(p).etoiles);

test("la 64e étoile, réservée : gardée et réunie sans être montrée, pour s'ajouter plus tard sans rien perdre", () => {
  assert.deepEqual([P.CODES.length, P.CODES_GARDES.length, P.CODES_GARDES[63]], [63, 64, "Q9f"]);
  // Un parcours fait plus tard par une page qui montre Q9f…
  let plusTard = P.noterTenteRate(gagner(P.creer(), "R2"), "Q9f", J);
  plusTard = P.noterRate(plusTard, {code: "Q9f", activite: "tente", donnee: "12", attendue: "15"}, J);
  plusTard = P.noterTypes(gagner(plusTard, "Q9f", jour(1)), "Q9f", {1: "ok", 2: "revoir"});
  const recu = json(plusTard);
  // … relu, réuni avec du travail d'ici, et renvoyé par la page d'aujourd'hui.
  assert.equal(json(P.normaliser(JSON.parse(recu))), recu);
  const ici = gagner(P.creer(), "C1", jour(1));
  for (const f of [P.fusionner(plusTard, ici), P.fusionner(ici, plusTard)]) {
    const envoi = P.pourServeur(f);
    assert.deepEqual(gardees(envoi).sort(), ["C1", "Q9f", "R2"]);
    assert.deepEqual(envoi.etoiles.Q9f, plusTard.etoiles.Q9f);
    assert.equal(envoi.types[63], plusTard.types[63]);
    assert.equal(envoi.gestes.filter(g => Math.floor(g / 8) === 64).length, 2);
    assert.equal(Object.values(envoi.rates).filter(r => r[P.RATES.etoile] === 64).length, 1);
  }
  // Rien ne la montre : ni les retours, ni le professeur, ni les comptes.
  const tard = jour(30);
  assert.deepEqual(P.retoursDus(plusTard, tard), ["R2"]);
  assert.deepEqual(P.tenues(plusTard), ["R2"]);
  const r = P.resumeProf(plusTard, {aujourdhui: tard});
  assert.deepEqual([r.total, r.tenues, r.enRetard, r.rates.length, r.gestes.length], [63, 1, 1, 0, 1]);
  assert.ok(!json(r).includes("Q9f"));
  assert.ok(!("Q9f" in P.etoilesDe(plusTard)));
  assert.equal(P.resumeSuivi(plusTard, {aujourdhui: jour(1)}).feliciter.find(x => x.type === "etoiles").etoiles, 1);
});

test("une page d'avant la 64e étoile (Codex, lot 1) : elle ne peut plus effacer Q9f ni ses réponses fausses", () => {
  // Sur l'appareil : la page à 63 étoiles écrit dans SA case (version 4) un
  // parcours sans Q9f ; la page de version 5 garde le sien et réunit les deux.
  const st = memoire();
  let p = gagner(P.creer(), "Q9f");
  p = P.noterTypes(p, "Q9f", {1: "ok"});
  p = P.noterRate(p, {code: "Q9f", activite: "tente", donnee: "12", attendue: "15"}, J);
  P.sauver(st, p);
  st.setItem("mathsgo-defi-conversions-parcours-4", v4({etoiles: gagner(P.creer(), "R2").etoiles}));
  const relu = P.charger(st);
  assert.deepEqual(gardees(relu).sort(), ["Q9f", "R2"], "l'étoile de l'ancienne page s'ajoute, Q9f reste");
  assert.deepEqual(P.marquesDe(relu, "Q9f"), ["ok", null, null, null]);
  assert.deepEqual(Object.values(relu.rates).map(r => r[P.RATES.etoile]), [64], "sa réponse fausse, de rang 64, aussi");
  assert.ok(P.sauver(st, relu));
  assert.deepEqual(gardees(P.charger(st)).sort(), ["Q9f", "R2"]);
  // Le serveur, lui, refuse la version 4 (version_min, _serveur/tests/lancer.php).
  assert.match(lire("../_serveur/public/lib/applis.php"), /'version_min' => 5,/);
});

test("ouvrir l'appli range tout de suite ce qui vient des cases d'avant (relecture Codex du 24/12)", () => {
  const cle4 = "mathsgo-defi-conversions-parcours-4";
  const enV4 = p => v4({etoiles: p.etoiles, rates: p.rates});
  // Une page à 64 étoiles a rangé Q9f et son erreur en version 4 ; la page de
  // version 5 s'ouvre ; AVANT tout geste, un onglet à 63 étoiles récrit la
  // case de la version 4 sans Q9f.
  const st = memoire();
  st.setItem(cle4, enV4(P.noterRate(gagner(P.creer(), "Q9f"), {code: "Q9f", activite: "tente", donnee: "12", attendue: "15"}, J)));
  assert.deepEqual(gardees(P.ouvrir(st)), ["Q9f"]);
  st.setItem(cle4, enV4(gagner(P.creer(), "C1")));
  const relu = P.ouvrir(st);
  assert.deepEqual(gardees(relu).sort(), ["C1", "Q9f"]);
  assert.equal(Object.keys(relu.rates).length, 1, "l'erreur de rang 64 aussi");
  // Un onglet de version 4 efface l'historique : à l'ouverture suivante, il ne
  // reste rien de l'ancien contenu, dans aucune case ni copie.
  st.setItem(cle4, v4({epoque: 3}));
  const vide = P.ouvrir(st);
  assert.deepEqual([vide.epoque, gardees(vide)], [3, []]);
  assert.ok([...st._m.entries()].every(([k, v]) => !/parcours/.test(k) || (!v.includes("Q9f") && !v.includes("C1"))), "rien ne reste sur l'appareil");
  // Rien d'ancien : ouvrir n'écrit pas.
  const neuf = memoire();
  P.ouvrir(neuf);
  P.ouvrir(neuf, "ABCDEF");
  assert.equal(neuf._m.size, 0);
  // Le client de la page fait pareil, sous un code.
  P.selAppareil(neuf);
  neuf.setItem(P.cleStockage("ABCDEF", neuf, cle4), enV4(gagner(P.creer(), "Q9f")));
  const session = memoire();
  session.setItem("mathsgo-suivi-code", "ABCDEF");
  P.creerClient({stockage: () => neuf, stockageSession: () => session, fetch: () => Promise.reject(new Error("hors ligne")), horloge: {now: () => Date.now()}});
  assert.deepEqual(gardees(JSON.parse(neuf.getItem(P.cleStockage("ABCDEF", neuf)))), ["Q9f"]);
});

test("2e relecture Codex : une écriture refusée ne fait pas perdre le travail d'un onglet plus ancien ; une case illisible ne cache pas les autres", async () => {
  const cle4 = "mathsgo-defi-conversions-parcours-4";
  const enV4 = p => v4({etoiles: p.etoiles, rates: p.rates});
  const st = memoire();
  P.selAppareil(st);
  const case4 = P.cleStockage("ABCDEF", st, cle4);
  st.setItem(case4, enV4(gagner(P.creer(), "R2")));
  let plein = false;
  const quota = Object.assign({}, st, {getItem: k => st.getItem(k), removeItem: k => st.removeItem(k), setItem: (k, v) => {
    if (plein) throw new Error("QuotaExceededError");
    st.setItem(k, v);
  }});
  const session = memoire();
  session.setItem("mathsgo-suivi-code", "ABCDEF");
  const c = P.creerClient({stockage: () => quota, stockageSession: () => session, fetch: () => Promise.reject(new Error("hors ligne")), horloge: {now: () => Date.now()}});
  // L'onglet de version 4 gagne C1 ; l'appareil est plein, puis se libère.
  st.setItem(case4, enV4(gagner(gagner(P.creer(), "R2"), "C1")));
  plein = true;
  c.sauverParcours(gagner(c.parcours, "D1"));
  plein = false;
  c.sauverParcours(gagner(c.parcours, "D2"));
  assert.deepEqual(gardees(P.charger(st, "ABCDEF")).sort(), ["C1", "D1", "D2", "R2"], "C1 est toujours là");
  // Une case de version 5 abîmée.
  for (const code of ["", "ABCDEF"]) {
    st.setItem(P.cleStockage(code, st), "{");
    st.setItem(P.cleStockage(code, st, cle4), enV4(gagner(P.creer(), "C1")));
    assert.deepEqual(gardees(P.ouvrir(st, code)), ["C1"]);
    assert.deepEqual(gardees(JSON.parse(st.getItem(P.cleStockage(code, st)))), ["C1"], "et la case est réparée");
  }
});

test("3e relecture Codex : un historique effacé ne revient pas d'une case d'avant jamais relue ; une case abîmée est réparée même sans rien à reprendre", () => {
  const cle4 = "mathsgo-defi-conversions-parcours-4";
  for (const code of ["", "ABCDEF"]) {
    const st = memoire();
    P.selAppareil(st);
    const [case5, case4] = [P.cleStockage(code, st), P.cleStockage(code, st, cle4)];
    const page = P.ouvrir(st, code);
    // L'onglet de version 4 range R2 ; la page, elle, reçoit une restauration.
    const vieux = gagner(P.creer(), "R2");
    st.setItem(case4, v4({etoiles: vieux.etoiles, rates: vieux.rates}));
    page.epoque = 1;
    assert.ok(P.sauver(st, page, code));
    st.setItem(case5, "{");
    const relu = P.ouvrir(st, code);
    assert.deepEqual(gardees(relu), [], "R2 ne revient pas");
    assert.equal(relu.epoque, 1);
    assert.equal(JSON.parse(st.getItem(case5)).epoque, 1, "la case est réparée");
    assert.ok(![...Array(st.length).keys()].map(i => st.getItem(st.key(i))).some(v => v === v4({etoiles: vieux.etoiles, rates: vieux.rates})), "ni case ni copie de l'ancien");
  }
});

test("effacer et purger : le journal, le carnet et les trois cases partent", () => {
  const st = memoire();
  st.setItem("mathsgo-defi-conversions-parcours-4", v4({etoiles: gagner(P.creer(), "R2").etoiles}));
  st.setItem("mathsgo-defi-conversions-parcours", json({version: 3, epoque: 0, etoiles: gagner(P.creer(), "C1").etoiles, faits: {}, ceintures: [null, null, null, null, null, null], seances: {}}));
  const p = noter(gagner(P.charger(st), "D1"), SEANCE(J, 1));
  assert.deepEqual(P.tenues(p).sort(), ["C1", "D1", "R2"], "les trois cases réunies");
  P.sauver(st, p);
  const vide = P.effacer(st);
  assert.deepEqual([vide.gestes, vide.carnet, vide.epoque], [[], [], 1]);
  assert.equal(json(P.charger(st)), json(vide));
  assert.equal([...st._m.keys()].filter(k => /:v\d$/.test(k)).length, 0, "plus aucune copie");
  assert.ok([...st._m.values()].every(v => JSON.parse(v).epoque === 1), "chaque case à la nouvelle époque");
  // Sous un code : 90 jours sans l'ouvrir, tout quitte l'appareil.
  const vieux = Date.now() - 100 * 86400000;
  P.selAppareil(st);
  st.setItem(P.cleStockage("ABCDEF", st, "mathsgo-defi-conversions-parcours-4"), v4({etoiles: gagner(P.creer(), "R2").etoiles}));
  P.sauver(st, P.charger(st, "ABCDEF"), "ABCDEF");
  P.sauverSync(st, "ABCDEF", {revision: 1, dirty: false, maj: vieux});
  assert.equal(P.purger(st, {maintenant: Date.now()}), 1);
  assert.equal([...st._m.keys()].filter(k => /parcours(-\d)?:/.test(k)).length, 0);
});

test("à la fermeture : si le navigateur refuse l'envoi (un gros paquet), l'envoi ordinaire part", async () => {
  for (const accepte of [true, false]) {
    const st = memoire();
    const onglet = new Map([["mathsgo-suivi-code", "ABCDEF"]]);
    const session = {getItem: k => onglet.get(k) ?? null, setItem: (k, v) => onglet.set(k, String(v)), removeItem: k => onglet.delete(k)};
    const envois = [];
    let ferme = 0;
    const ecouteurs = {};
    const fenetre = {localStorage: st, sessionStorage: session, addEventListener: (t, f) => { ecouteurs[t] = f; }, setTimeout, clearTimeout, setInterval: () => 0, location: {hash: ""}};
    const fetch = (url, o) => {
      const corps = JSON.parse(o.body);
      if (/parcours\.php$/.test(url) && !corps.lire) envois.push(corps);
      const d = /eleve\.php$/.test(url) ? {ok: true, prenom: "A", classe: "B"} : {ok: true, existe: false, revision: 0, version_min: 5};
      return Promise.resolve({status: 200, json: () => Promise.resolve(d), headers: {get: () => null}});
    };
    const c = P.creerClient({fenetre, document: null, navigator: {sendBeacon: () => { ferme += 1; return accepte; }}, stockage: () => st, stockageSession: () => session, fetch, horloge: {now: () => Date.now()}});
    c.demarrer();
    await new Promise(r => setTimeout(r, 20));
    c.sauverParcours(gagner(P.creer(), "R2"));
    ecouteurs.pagehide();
    await new Promise(r => setTimeout(r, 20));
    assert.equal(ferme, 1);
    assert.equal(envois.length, accepte ? 0 : 1);
    if (!accepte) assert.deepEqual(P.gestes(envois[0].parcours).map(g => g.quoi), ["gagneeTente"], "le journal part avec le parcours");
  }
});

test("le professeur : resumeProf rend le journal, son premier jour et le carnet", () => {
  const p = noter(gagner(P.creer(), "R2"), SEANCE(J, 1));
  const r = P.resumeProf(p, {aujourdhui: J});
  assert.deepEqual(r.gestes, [{jour: J, etoile: "R2", quoi: "gagneeTente"}]);
  assert.equal(r.journalDepuis, J);
  assert.deepEqual(r.carnet, P.carnet(p));
});

test("le serveur : les trois listes déclarées, le plafond, le pire cas, la page « Ce qui est enregistré »", () => {
  const applis = lire("../_serveur/public/lib/applis.php");
  const bloc = applis.slice(applis.indexOf("    'defi-conversions' => ["), applis.indexOf("    'splat' => ["));
  assert.match(bloc, /'octets_max' => 60000,/);
  assert.match(bloc, /'listes' => \['gestes' => \['entier', 0, 999999, 907811\], 'carnet' => \['entier', -2, 9999\],\s+'types' => \['entier', 0, 999999999999999\]\],/);
  assert.match(bloc, new RegExp(`'longueurs' => \\['gestes' => ${T.garder}, 'carnet' => ${4 * P.SEUILS.carnet.garder}, 'types' => ${P.CODES_GARDES.length}\\],`));
  const pire = JSON.parse(lire("../_serveur/tests/parcours-pire-defi-conversions.json"));
  assert.equal(pire.gestes.length, T.garder - 1);
  assert.equal(pire.types.length, P.CODES_GARDES.length);
  assert.equal(pire.carnet.length, 4 * P.SEUILS.carnet.garder);
  const m = P.mesurer(pire);
  assert.ok(m.octets > 50000 && m.octets < 52000 && m.cles < 2000, `${m.octets} octets, ${m.cles} clés`);
  assert.equal(json(P.normaliser(pire)), json(pire), "le moteur l'aurait écrit tel quel");
  assert.match(lire("../_serveur/public/infos.php"), /Pour Défi calcul et Défi conversions, on garde aussi le journal des étoiles/);
  assert.equal(lire("../_serveur/public/prof/defi_conversions_parcours.js"), lire("../outils/conversions/defi_conversions_parcours.js"), "le moteur copié octet pour octet");
});
