// Défi calcul — lot V2 « les étoiles coupées », correctif après la relecture
// de Codex du 30/11/2026 (un point bloquant, trois « à corriger », deux
// remarques). Ce que le test garde :
//  1. (bloquant) deux onglets du même appareil pendant la bascule : l'onglet
//     de version 16 gagne une étoile pendant que celui de version 17 attend
//     le serveur — l'étoile reste (la case du moment est relue et fusionnée
//     avant d'être récrite) ;
//  2. une page qui se sait ancienne n'annonce plus « Étoile gagnée » : le
//     bilan dit « Page ancienne : recharge la page. » et rien n'est compté ;
//  3. le premier calcul d'un retour raté en version 16 se retrouve en
//     version 17 (le rang de tirage d'une étoile d'avant ne bouge plus) ;
//  4. une page aux scripts mélangés (noyau de version 16, progression de
//     version 17) annonce la version 16 et passe en lecture seule ;
//  6. « J'apprends » d'une base ouvre Défi tables sans l'adresse d'où l'on
//     vient (noopener,noreferrer — gardé dans les tests du lot V2).
// La recette tests/defi-calcul-lot-V2-ecrans.cjs joue le point 2 et le
// point 4 dans un vrai navigateur.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const PAGE = lire("../outils/calcul_mental/defi_calcul_modules.html");
const SCRIPT = [...PAGE.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join("\n");
const SOURCE_MOTEUR = lire("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const JOUR = "2026-12-01";
const CODE = "7K3M9P";
const OPTIONS = {aujourdhui: JOUR, carte: CARTE};
const copie = x => JSON.parse(JSON.stringify(x));

function corps(nom, source = SCRIPT) {
  const debut = source.indexOf(`function ${nom}(`);
  assert.ok(debut >= 0, `function ${nom}`);
  let profondeur = 0;
  for (let i = source.indexOf("{", debut); i < source.length; i += 1) {
    if (source[i] === "{") profondeur += 1;
    else if (source[i] === "}" && --profondeur === 0) return source.slice(debut, i + 1);
  }
  throw new Error(nom);
}
const avant = (texte, premier, second, quoi) => {
  const [a, b] = [texte.indexOf(premier), texte.indexOf(second)];
  assert.ok(a >= 0 && b >= 0 && a < b, quoi);
};

// Le stockage de l'appareil, partagé par les deux onglets.
function stockage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
    key: i => [...m.keys()][i] ?? null,
    get length() { return m.size; },
    _m: m
  };
}
// Ce qu'écrit une page de version 16 : le même format, les six lignes à
// leur longueur d'avant le lot V2.
function enVersion16(parcours) {
  const p = copie(parcours);
  p.version = 16;
  Object.keys(P.NEUVES_16).forEach(id => {
    const ligne = p.modules[id];
    if (!ligne) return;
    const n = P.NIVEAUX[id] - P.NEUVES_16[id].length;
    Object.keys(ligne).forEach(champ => { if (Array.isArray(ligne[champ])) ligne[champ] = ligne[champ].slice(0, n); });
  });
  return p;
}
const justes = cle => {
  const [module, niveau] = [cle.split("-")[0], Number(cle.split("-")[1])];
  return {module, niveau, reponses: Array.from({length: P.calculsDeTentative(CARTE, module, niveau)}, () => ({juste: true, ms: 1500}))};
};
const gagnee = (parcours, id, n) => {
  const e = P.etatEtoile(parcours, CARTE, id, n, {aujourdhui: JOUR});
  return Boolean(e && e.dejaGagnee);
};

test("Codex 1 (bloquant) — l'onglet de version 16 gagne « Sommes jusqu'à 5 » pendant que l'onglet de version 17 attend le serveur : l'étoile reste", () => {
  for (const code of [CODE, ""]) {
    const s = stockage();
    const cle = P.cleStockage(code, s);
    // Avant : la case (et le serveur) en version 16, « Sommes jusqu'à 5 »
    // (A1-1, la clé de « Sommes jusqu'à 10 ») pas encore gagnée.
    const depart = enVersion16(P.creerParcours());
    s.setItem(cle, JSON.stringify(depart));
    // L'onglet de version 17 démarre : il lit la case, puis attend le serveur.
    const ici = P.charger(s, code);
    // Pendant l'attente, l'onglet de version 16 gagne l'étoile et range sa case.
    const gain = P.appliquerTentative(P.creerParcours(), justes("A1-1"), OPTIONS);
    assert.ok(!gain.refuse && gain.reussi, "l'étoile est gagnée dans l'onglet de version 16");
    s.setItem(cle, JSON.stringify(enVersion16(gain.parcours)));
    assert.ok(P.caseAncienne(s, code), "la case est d'une version d'avant");
    const serveur = copie(depart);

    // Avant le correctif : la fusion partait du parcours d'avant l'attente.
    const sans = P.recevoir(ici, serveur, OPTIONS);
    const s2 = stockage();
    s._m.forEach((v, k) => s2.setItem(k, v));
    P.sauver(s2, sans.parcours, code);
    assert.equal(gagnee(P.charger(s2, code), "A1", 1), false, "(le scénario de Codex : sans le correctif, l'étoile disparaît)");

    // Le correctif : la case du moment, relue et fusionnée avant tout.
    const relue = P.avecLaCaseDuMoment(s, code, ici, OPTIONS);
    assert.equal(relue.lectureSeule, false);
    const recu = P.recevoir(relue.parcours, serveur, OPTIONS);
    assert.equal(recu.lectureSeule, false);
    assert.equal(recu.apporte, true, "l'étoile part au serveur");
    assert.ok(P.sauver(s, recu.parcours, code));
    const relu = P.charger(s, code);
    assert.equal(gagnee(relu, "A1", 1), true, `l'étoile reste (${code || "sans code"})`);
    assert.equal(JSON.parse(s.getItem(cle)).version, P.VERSION, "la case est récrite dans la version du moteur (17 au lot V2, 18 au lot V3)");
    assert.equal(P.caseAncienne(s, code), false, "plus rien à fusionner ensuite");
  }
});

test("Codex 1 — la case du moment : absente, illisible, ou écrite par une page plus récente", () => {
  const s = stockage();
  const p = P.appliquerTentative(P.creerParcours(), justes("A10-1"), OPTIONS).parcours;
  assert.equal(P.avecLaCaseDuMoment(s, CODE, p, OPTIONS).parcours, p, "rien sur l'appareil : le parcours de la page");
  s.setItem(P.cleStockage(CODE, s), "{pas du json");
  assert.equal(P.avecLaCaseDuMoment(s, CODE, p, OPTIONS).parcours, p, "illisible : le parcours de la page");
  s.setItem(P.cleStockage(CODE, s), JSON.stringify({version: P.VERSION + 1, modules: {}})); // (lot V3 : 19)
  const plusRecente = P.avecLaCaseDuMoment(s, CODE, p, OPTIONS);
  assert.equal(plusRecente.lectureSeule, true, "une page plus récente a écrit la case : lecture seule");
  assert.equal(plusRecente.parcours, p);
  assert.equal(P.caseAncienne(s, CODE), false);
});

const MOTEUR_SOURCE_SAUVER_REUNI = readFileSync(new URL("../outils/calcul_mental/defi_calcul_mon_parcours.js", import.meta.url), "utf8");

test("Codex 1 — la page relit la case du moment : au retour du serveur au démarrage, après un 409, et avant de récrire une case d'une version d'avant", () => {
  const demarrer = corps("demarrerSuivi");
  avant(demarrer, "PARCOURS.avecLaCaseDuMoment(storage(), code, parcours, optionsFusion())", "PARCOURS.recevoir(relue.parcours, reponse.donnees.parcours, optionsFusion())", "au démarrage : la case du moment, puis la ligne du serveur");
  assert.match(demarrer, /if \(refusee \|\| \(relue && relue\.lectureSeule\) \|\| \(recu && recu\.lectureSeule\)\)/);
  const envoi = corps("traiterReponseEnvoi");
  avant(envoi, "PARCOURS.avecLaCaseDuMoment(storage(), codeSuivi, parcours, optionsFusion())", "PARCOURS.recevoir(relue.parcours, donnees.parcours, optionsFusion())", "après un 409 : la case du moment, puis la ligne du serveur");
  // Plus aucune fusion qui parte du seul parcours en mémoire.
  // (Lot « la dernière réponse », 25/12/2026 : la troisième, en se déconnectant, n'écrit jamais la case.)
  assert.equal((SCRIPT.match(/PARCOURS\.recevoir\(/g) || []).length, 3);
  const depart = SCRIPT.slice(SCRIPT.indexOf("function finirLesEnvois("), SCRIPT.indexOf("const GARDE_INACTIVITE_MS"));
  assert.match(depart, /PARCOURS\.recevoir\(/);
  assert.doesNotMatch(depart, /storage\(\)|sauverCase|sauverSync/);
  assert.doesNotMatch(SCRIPT, /PARCOURS\.recevoir\(parcours,/);
  const sauver = corps("sauverCase");
  // (Lot « journal des étoiles », relecture de Codex du 14/12, point 3 : la case du moment est réunie EN ENTIER à chaque
  // rangement — d'une version d'avant ou de celle-ci —, par le moteur : sauverReuni = avecLaCaseDuMoment, puis sauver.)
  assert.match(sauver, /const reuni = PARCOURS\.sauverReuni\(storage\(\), parcours, codeSuivi, optionsFusion\(\), memoireCase\);\n\s*if \(reuni\) \{[^}]*marquerSeriePerimee\(reuni\);\s*parcours = reuni;\s*\}/, "la fusion d'abord, puis l'écriture (2e relecture : avec la mémoire de la page)");
  assert.match(MOTEUR_SOURCE_SAUVER_REUNI, /const relue = avecLaCaseDuMoment\(stockage, code, parcours, options\);[\s\S]*if \(!sauver\(stockage, relue\.parcours, code\)\) return null;/);
  assert.equal((SCRIPT.match(/PARCOURS\.sauver(Reuni)?\(/g) || []).length, 1, "une seule écriture de la case : sauverCase");
});

test("Codex 2 — une page qui se sait ancienne ne compte plus de gain : le bilan dit « Page ancienne : recharge la page. »", () => {
  const fin = corps("finish");
  avant(fin, "pagePlusAncienne()", "rangerTentative(serie);", "la page vérifie qu'elle n'est pas ancienne AVANT de compter « Je tente »");
  avant(corps("rangerTentative"), "pagePlusAncienne()", "compterTentative(", "de même quand elle compte dès la dernière réponse");
  avant(fin, "renderBilanPageAncienne(serie);", "PARCOURS.appliquerSerie(", "… et J'apprends");
  assert.match(fin, /if \(!MODE_PROF && \(serie\.genre === "tente" \|\| serie\.genre === "apprends"\) && pagePlusAncienne\(\)\) \{\s*renderBilanPageAncienne\(serie\);\s*return;\s*\}/);
  const bilan = corps("renderBilanPageAncienne");
  assert.match(bilan, /titre: "Page ancienne : recharge la page\."/, "le message qui existe déjà, aucun texte neuf");
  assert.doesNotMatch(bilan, /Étoile gagnée|sauverParcours|PARCOURS\./, "rien n'est compté ni écrit");
  // La page « se sait ancienne » : le refus du serveur, ou la case relue.
  assert.match(corps("pagePlusAncienne"), /if \(pageAncienne\) return true;/);
  assert.match(corps("verifierPageAncienne"), /PARCOURS\.versionEnAvance\(storage\(\), codeSuivi\)/);
});

test("Codex 3 — le premier calcul d'un retour raté en version 16 se retrouve en version 17 (le rang des étoiles d'avant ne bouge plus)", () => {
  // Le calcul de la page (lancerCalculsDuJour, premierCalcul).
  const premier = (cle, jour, code, sorte) => {
    const [id, n] = [cle.split("-")[0], Number(cle.split("-")[1])];
    const rang = P.rangDe(id, n);
    const tour = Math.round(Date.parse(`${jour}T12:00:00Z`) / 86400000);
    return CORE.genererUn(cle, (CORE.graineDe(`${jour}:${code}`) + rang * 977) >>> 0, {tour: tour + rang, sorte});
  };
  assert.match(SCRIPT, /const rang = PARCOURS\.rangDe\(tire\.module, tire\.niveau\);/, "la page tire bien avec rangDe");
  // Les 140 étoiles d'avant qui n'ont pas changé : le calcul que posait la
  // version 16 (le jour, le code, la sorte gardée dans `x`).
  const {premiers} = JSON.parse(lire("./defi-calcul-lot-V2-correctif-premiers-v16.json"));
  assert.equal(premiers.length, 280);
  // (Lot V2b : les 19 étoiles dont le vivier a changé posent un autre
  // premier calcul — un retour d'avant la mise à jour retombe sur un calcul
  // neuf de la même étoile.)
  const CHANGEES_V2B = new Set(["A5-1", "A5-5", "F8-1", "F8-2", "F2-1", "F2-2", "F3-1", "F3-2", "F3-3", "F5-1", "F5-2",
    "M8-3", "M10-1", "M10-2", "M11-1", "M11-2", "D10-2", "F11-3", "D16-1"]);
  // (Lot « la variété des tirages », 05/12 : quatre viviers ont des calculs
  // de plus — l'écart jusqu'à 89, × 19 et × 98 jusqu'à 35, ÷ 8 jusqu'à 980 ;
  // un retour d'avant retombe sur un autre calcul de la même étoile.)
  const CHANGEES_VARIETE = new Set(["A8-1", "M9-1", "M9-2", "M13-3"]);
  // (Lot « aides de la recherche », V8, 19/12 : A3-2 n'a plus la sorte
  // « je casse une centaine » — un retour d'avant retombe sur un autre
  // calcul de la même étoile.)
  const CHANGEES_RECHERCHE = new Set(["A3-2"]);
  // (Lot « les mots du programme », 20/12 : six étoiles ont des jumeaux en
  // mots — « Le quart de 344 = □ », « 3 au cube = □ »… — un retour d'avant
  // retombe sur un autre calcul de la même étoile.)
  const CHANGEES_MOTS = new Set(["M13-1", "X1-3", "X3-1", "L1-4", "E1-4"]);
  // (Lot « les étoiles qui manquent », 23/12 : A1-3 a « 13 − □ = 7 », A11-2
  // « 17 − 2 » : de même.)
  const CHANGEES_MANQUES = new Set(["A1-3", "A11-2"]);
  // (Lot « faisable de tête », 23/12 : des nombres plus petits — un retour d'avant
  // retombe sur un autre calcul de la même étoile.)
  const CHANGEES_DE_TETE = new Set(["M1-9", "A3-2", "M13-2", "C4-2", "M8-3", "M12-3", "M11-3", "D7-3", "M9-1"]);
  // (Version 35, 23/12 : M4-1 et M4-2 sans « ÷ », passé au CE2 ; M2-2, ÷ 10 seulement.)
  const CHANGEES_V35 = new Set(["M2-2", "M4-1", "M4-2"]);
  premiers.filter(([cle]) => !CHANGEES_DE_TETE.has(cle) && !CHANGEES_V35.has(cle)).filter(([cle]) => !CHANGEES_V2B.has(cle) && !CHANGEES_VARIETE.has(cle) && !CHANGEES_RECHERCHE.has(cle) && !CHANGEES_MOTS.has(cle) && !CHANGEES_MANQUES.has(cle)).forEach(([cle, jour, code, sorte, texte]) => {
    const c = premier(cle, jour, code, sorte);
    assert.equal(c && c.texte, texte, `${cle}, ${jour}, « ${code} » : le même premier calcul qu'en version 16`);
  });
  // Le scénario de Codex : « 76 + 5 = □ » raté le 30/11 sans code, en
  // version 16 ; rechargé en version 17, le premier calcul est retrouvé et
  // le 2e calcul n'est jamais le même.
  const [, jour, code, sorte, texte] = premiers.find(([cle, j, c]) => cle === "A10-2" && j === "2026-11-30" && c === "");
  assert.equal(texte, "76 + 5 = □");
  const retrouve = premier("A10-2", jour, code, sorte);
  assert.equal(retrouve.texte, "76 + 5 = □");
  for (let graine = 1; graine <= 60; graine += 1) {
    const second = CORE.genererUn("A10-2", graine, {autreQue: retrouve, memeSorte: true});
    assert.notEqual(second.texte, "76 + 5 = □", `graine ${graine} : le 2e calcul répète le premier`);
  }
});

test("Codex 3 — les rangs : ceux de la version 16 pour les 229 places d'avant, 229 à 246 pour les 18 neuves (dans l'ordre de NEUVES_V2)", () => {
  const neuves = [...CORE.NEUVES_V2];
  assert.deepEqual(Object.keys(P.NEUVES_16).flatMap(id => P.NEUVES_16[id].map(i => `${id}-${i + 1}`)), neuves, "NEUVES_16 suit l'ordre de NEUVES_V2");
  neuves.forEach((cle, i) => assert.equal(P.rangDe(cle.split("-")[0], Number(cle.split("-")[1])), 229 + i, cle));
  // Les places d'avant : module après module, aux longueurs de la version 16.
  // (Lot 5e-A : les longueurs de la version 18, figées — NIVEAUX_18 ; elles
  // ne suivent plus la carte.)
  let rang = 0;
  Object.keys(P.NIVEAUX_18).forEach(id => {
    const avantV2 = P.NIVEAUX_18[id] - (P.NEUVES_16[id] ? P.NEUVES_16[id].length : 0);
    for (let n = 1; n <= avantV2; n += 1) { assert.equal(P.rangDe(id, n), rang, `${id}-${n}`); rang += 1; }
  });
  assert.equal(rang, 229);
  assert.equal(P.rangDe("A10", 2), 4, "« Ajouter un chiffre en passant la dizaine » : le rang 4, comme en version 16");
  // Chaque rang une fois, et competenceDeRang le retrouve.
  const vus = new Set();
  P.CODES.forEach(id => {
    for (let n = 1; n <= P.NIVEAUX[id]; n += 1) {
      const r = P.rangDe(id, n);
      assert.ok(!vus.has(r), `${id}-${n} : rang ${r} en double`);
      vus.add(r);
      assert.deepEqual(P.competenceDeRang(r), {module: id, niveau: n});
    }
  });
  // (Lot 5e-A : 247 places en version 18 ; les places réservées disparues
  // gardent leur rang, qui ne rend plus rien ; les neuves viennent après.)
  assert.equal(vus.size, Object.values(P.NIVEAUX).reduce((s, n) => s + n, 0));
  // (Lot CP « Jusqu'à 20 » : les places de la version 20 après celles de la version 19.)
  assert.ok(P.rangDe("A1", 9) > P.rangDe("M14", 1) && P.rangDe("P6", 4) > P.rangDe("A1", 9));
  assert.equal(P.competenceDeRang(Math.max(...vus) + 1), null);
});

// Le moteur chargé comme dans la page, après un noyau (ou sans).
function moteurAvec(noyau) {
  const contexte = {crypto: globalThis.crypto, TextEncoder, console};
  contexte.globalThis = contexte;
  if (noyau) contexte.MATHSGO_DEFI_CALCUL_CORE = noyau;
  vm.createContext(contexte);
  vm.runInContext(SOURCE_MOTEUR, contexte);
  return contexte.MATHSGO_DEFI_CALCUL_MON_PARCOURS;
}

test("Codex 4 — scripts mélangés : un noyau de version 16 (sans VERSION_CARTE) avec la progression de version 17 — la page annonce 16, et rien ne s'écrit", () => {
  assert.equal(CORE.VERSION_CARTE, 36, "le noyau dit sa version de carte (17 au lot V2, 18 au lot V3 « les calculs ratés »)");
  assert.equal(CORE.VERSION_CARTE, P.VERSION, "la même que la progression");
  const sansMarque = Object.freeze(Object.fromEntries(Object.entries(CORE).filter(([k]) => k !== "VERSION_CARTE")));
  const melange = moteurAvec(sansMarque);
  assert.equal(melange.VERSION, 16, "la version annoncée au serveur : la plus petite des deux");
  assert.equal(melange.versionAnnoncee(), 16);
  for (const code of [CODE, ""]) {
    const s = stockage();
    assert.equal(melange.versionEnAvance(s, code), true, "la page de version 16 appelle versionEnAvance à son démarrage : lecture seule");
    const p = melange.appliquerTentative(melange.creerParcours(), justes("A10-1"), OPTIONS).parcours;
    assert.equal(melange.sauver(s, p, code), false, "rien ne s'écrit sur l'appareil");
    assert.equal(s.getItem(melange.cleStockage(code, s)), null);
    assert.equal(melange.avecLaCaseDuMoment(s, code, p, OPTIONS).lectureSeule, true);
  }
  // Un noyau qui dirait 16 : pareil. Le bon noyau, ou pas de noyau : 21 (lot « correctifs de la relecture 3e-B » ; 20 au lot CP « Jusqu’à 20 » ; 19 au lot 5e-A).
  assert.equal(moteurAvec(Object.assign({}, sansMarque, {VERSION_CARTE: 16})).VERSION, 16);
  const juste = moteurAvec(CORE);
  assert.equal(juste.VERSION, 36);
  const s = stockage();
  assert.equal(juste.versionEnAvance(s, CODE), false);
  assert.equal(juste.sauver(s, juste.creerParcours(), CODE), true);
  assert.equal(moteurAvec(null).VERSION, 36, "sans noyau chargé (Node, une page qui ne s'en sert pas) : rien à comparer");
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */;
  // La page lit au serveur avec la version annoncée ; le serveur refuse 16
  // (« version_min » 18 depuis le lot V3) : « Page ancienne : recharge la page. ».
  // (Lot V3 : un noyau resté en cache qui dirait 17, avec la progression de
  // version 18, annonce 17 — refusé pareil.)
  assert.equal(moteurAvec(Object.assign({}, sansMarque, {VERSION_CARTE: 17})).VERSION, 17);
  assert.match(corps("lireParcoursDuServeur"), /version: PARCOURS\.VERSION/);
  assert.match(lire("../_serveur/public/lib/applis.php"), /'version_min' => 29/);
  // Le texte du moteur garde « const VERSION = 21; » (le serveur le lit).
  assert.match(SOURCE_MOTEUR, /\n  const VERSION = 36;\n/);
});
