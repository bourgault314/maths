// Lot « les petits problèmes » de Défi calcul (23/12/2026) : quatorze étoiles
// du CE2 à la 3e (O3 à O9), un énoncé à lire et un calcul de tête. Demandes de
// Gwenaël : des énoncés très variés, « il ne faut pas qu'un élève puisse y
// arriver par mémoire du problème », les types un par un dans J'apprends et
// mélangés dans « Je tente ». Version 36 : la liste `v`, ce que l'élève a déjà
// vu, type par type.

import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const PB = require("../outils/calcul_mental/defi_calcul_problemes.js");
const CORE = globalThis.MATHSGO_DEFI_CALCUL_CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const PAGE = lire("outils/calcul_mental/defi_calcul_modules.html");

const HISTOIRES = PB.cles.flatMap(cle => PB.etoile(cle).types.flatMap((type, t) => type.histoires.map(h => ({cle, t, h}))));
const TOUS = HISTOIRES.flatMap(({cle, t, h}) => h.versions.flatMap((version, v) => version.tirages.map((_, j) => ({cle, t, h, v, e: PB.enonce(h.n, v, j)}))));
const rejouer = v => JSON.parse(JSON.stringify(v));

test("quatorze étoiles, trois ou quatre types, seize histoires par type au moins, deux versions chacune", () => {
  assert.deepEqual(PB.cles, ["O3-1", "O3-2", "O3-3", "O4-1", "O4-2", "O5-1", "O5-2", "O6-1", "O6-2", "O7-1", "O7-2", "O8-1", "O8-2", "O9-1"]);
  PB.cles.forEach(cle => {
    const types = PB.etoile(cle).types;
    assert.ok(types.length === 3 || types.length === 4, cle);
    types.forEach(type => assert.ok(type.histoires.length >= (types.length === 3 ? 18 : 16), `${cle}, ${type.nom}`));
    assert.equal(CORE.niveauDe(cle).niveau.palier, PB.ETAGES[cle.split("-")[0]]);
  });
  HISTOIRES.forEach(({h}) => assert.equal(h.versions.length, 2, `P${h.n}`));
  assert.equal(new Set(HISTOIRES.map(({h}) => h.n)).size, HISTOIRES.length, "un numéro, une histoire");
});

test("chaque énoncé : des nombres partout, une réponse que l'appli accepte, une correction sans nombre à rallonge", () => {
  const fautes = [];
  TOUS.forEach(({e}) => {
    const c = CORE.calculDuProbleme(e.court);
    if (/NaN|undefined|Infinity|[{}]/.test(e.texte + e.correction + e.rappel)) fautes.push(`${e.court} : ${e.texte}`);
    if (!Number.isFinite(e.resultat)) fautes.push(`${e.court} : ${e.resultat}`);
    // (« 7/12 » : une fraction s'écrit en fraction.)
    const ecrit = typeof c.ecrite === "string" && c.ecrite ? c.ecrite : CORE.ecrireReponse(c, c.reponse);
    if (!CORE.estJuste(c, CORE.lireReponseDe(c, ecrit), ecrit)) fautes.push(`${e.court} : « ${ecrit} » refusé`);
    if (/,\d{3}/.test(e.correction)) fautes.push(`${e.court} : ${e.correction}`);
  });
  assert.deepEqual(fautes, []);
  assert.equal(new Set(TOUS.map(({e}) => e.texte)).size, TOUS.length, "jamais deux fois le même texte");
});

test("chaque énoncé a son schéma, et l'aide n'est pas la correction", () => {
  HISTOIRES.forEach(({h}) => [0, 1].forEach(v => {
    const c = CORE.calculDuProbleme(`P${h.n};${v + 1};1`);
    const aide = AIDES.dessinerImage(CORE.aideDe(c));
    const image = AIDES.dessinerImage(CORE.imageDe(c));
    assert.match(aide, /^<svg/, c.texte);
    assert.doesNotMatch(aide + image, /NaN|undefined/, c.texte);
  }));
});

test("la mémoire ne suffit pas : le calcul d'une version, refait sur l'autre avec les nombres à la même place, tombe à côté", () => {
  const ordre = version => [...new Set([...version.enonce.join(" ").matchAll(/\{([a-z])[^}]*\}/g)].map(m => m[1]))];
  const fautes = [];
  HISTOIRES.forEach(({h}) => [[0, 1], [1, 0]].forEach(([i, k]) => {
    const [a, b] = [h.versions[i], h.versions[k]];
    const [A, B] = [ordre(a), ordre(b)];
    // (Une réponse oui ou non se juge autrement.)
    if (a.oui !== undefined || a.ouiNon !== undefined || A.length !== B.length) return;
    const place = Object.fromEntries(A.map((l, x) => [l, B[x]]));
    const appris = a.calcul.replace(/\b[a-z]\b/g, l => place[l] || l);
    const memes = b.tirages.filter(tirage => {
      const nombres = Object.fromEntries([...b.nombres].map((l, x) => [l, tirage[x]]));
      try { return Math.abs(PB.evalue(appris, nombres) - PB.evalue(b.calcul, nombres)) < 1e-6; } catch (_) { return false; }
    });
    if (memes.length >= 2) fautes.push(`P${h.n} : ${a.calcul} et ${b.calcul}`);
  }));
  // (823 et 832 : la question d'une des versions se répond par oui ou non.)
  assert.deepEqual([...new Set(fautes.map(f => f.match(/\d+/)[0]))].filter(n => !["823", "832"].includes(n)), []);
});

test("le paquet : toutes les histoires d'un type avant d'en revoir une, puis l'autre version et d'autres nombres", () => {
  PB.cles.forEach(cle => PB.typesDe(cle).forEach((_, type) => {
    const k = PB.combien(cle, type);
    [1, 77, 4123456789].forEach(eleve => {
      const cartes = Array.from({length: 4 * k}, (_, i) => PB.carte(cle, type, i, eleve));
      const parHistoire = new Map();
      cartes.forEach((e, i) => { parHistoire.set(e.n, [...(parHistoire.get(e.n) || []), {i, e}]); });
      for (let tour = 0; tour < 4; tour += 1) assert.equal(new Set(cartes.slice(tour * k, (tour + 1) * k).map(e => e.n)).size, k, `${cle}, type ${type}, tour ${tour}`);
      parHistoire.forEach(vues => vues.slice(1).forEach(({e}, i) => {
        assert.notEqual(e.v, vues[i].e.v, `${e.court} : l'autre version`);
        assert.notEqual(e.j, vues[i].e.j, `${e.court} : d'autres nombres`);
      }));
    });
  }));
});

test("« Je tente » : huit problèmes, sept justes, tous les types, huit histoires, jamais deux fois le même type à la suite", () => {
  PB.cles.forEach(cle => {
    const T = PB.typesDe(cle).length;
    const regle = P.compteDeTentative ? CORE.regleDeTentative && CORE.regleDeTentative(cle) : null;
    if (regle) assert.deepEqual([regle.calculs, regle.justes], [8, 7], cle);
    for (let graine = 1; graine <= 40; graine += 1) {
      const serie = CORE.genererTentative(cle, {graine});
      const lus = serie.map(c => CORE.problemeLu(c.texte));
      assert.equal(serie.length, 8, cle);
      assert.equal(new Set(lus.map(e => e.n)).size, 8, `${cle} : huit histoires`);
      assert.equal(new Set(lus.map(e => e.type)).size, T, `${cle} : tous les types`);
      lus.slice(1).forEach((e, i) => assert.notEqual(e.type, lus[i].type, `${cle}, graine ${graine}`));
    }
  });
});

test("version 35 → 36 : le parcours d'un élève est relu sans rien perdre", () => {
  // Une progression écrite par le moteur de la version 35 (la référence du lot
  // « mots et opérations », tous les modules, toutes les listes).
  const ancien = JSON.parse(lire("_serveur/tests/parcours-version-35-defi-calcul.json"));
  assert.equal(ancien.version, 35);
  const lu = rejouer(P.normaliserParcours(rejouer(ancien)));
  assert.equal(lu.version, 36);
  Object.keys(ancien.modules).forEach(id => assert.deepEqual(lu.modules[id], ancien.modules[id], `${id} : boîtes, dates, compteurs, marques`));
  assert.deepEqual(Object.keys(lu.modules).filter(id => !(id in ancien.modules)), [], "aucune étoile neuve inventée");
  ["epoque", "seances", "journal", "jours", "ceintures", "paliers", "rates", "gestes", "carnet", "points"].forEach(champ => assert.deepEqual(lu[champ], ancien[champ], champ));
  // Le remplissage d'une ceinture ne recule jamais.
  ancien.quarts.forEach((q, i) => assert.ok(lu.quarts[i] >= q, `ceinture ${i + 1}`));
  // Relu une deuxième fois, rien ne bouge.
  assert.deepEqual(rejouer(P.normaliserParcours(rejouer(lu))), lu);
  // Et par la réception du serveur.
  const recu = P.recevoir(P.creerParcours(), rejouer(ancien), {aujourdhui: "2026-12-23"});
  Object.keys(ancien.modules).forEach(id => assert.deepEqual(rejouer(recu.parcours.modules[id]), ancien.modules[id], `${id}, reçu du serveur`));
});

test("version 35 → 36 : une ceinture gagnée reste gagnée, une ceinture qui se remplissait ne recule pas", () => {
  Object.entries(P.ETAGES_35).forEach(([etage, cles]) => {
    const k = Number(etage) - 1;
    const ancien = {version: 35, modules: {}, ceintures: []};
    const tenir = n => { cles.slice(0, n).forEach(cle => {
      const [id, numero] = cle.split("-");
      const taille = P.NIVEAUX_35[id];
      const m = ancien.modules[id] = ancien.modules[id] || {vu: "2026-12-01", b: Array(taille).fill(0), e: Array(taille).fill(null), a: Array(taille).fill(0)};
      m.b[Number(numero) - 1] = 3;
      m.e[Number(numero) - 1] = "2026-12-30";
    }); };
    // Exactement la moitié, puis les trois quarts des étoiles de la version 35.
    [[.5, 2], [.75, 3]].forEach(([part, quart]) => {
      ancien.modules = {};
      tenir(Math.ceil(cles.length * part));
      assert.ok(P.normaliserParcours(rejouer(ancien)).quarts[k] >= quart, `étage ${etage}, ${part}`);
    });
    const gagnee = Object.assign(rejouer(ancien), {ceintures: Array.from({length: 11}, (_, i) => (i === k ? "2026-12-01" : null))});
    assert.equal(P.normaliserParcours(gagnee).ceintures[k], "2026-12-01");
  });
});

test("ce que l'élève a déjà vu : quatre compteurs par étoile, réunis entre deux appareils", () => {
  const neuf = P.creerParcours();
  const suite = (p, cartes) => P.appliquerPaquet(p, {module: "O3", niveau: 1, cartes}).parcours;
  const a = suite(neuf, [{type: 0, compteur: 7}, {type: 2, compteur: 33}]);
  const b = suite(neuf, [{type: 0, compteur: 9}, {type: 3, compteur: 1023}]);
  assert.deepEqual([...P.paquetDe(rejouer(P.fusionner(a, b)), "O3", 1)], [9, 0, 33, 1023]);
  assert.deepEqual([...P.paquetDe(rejouer(P.fusionner(b, a)), "O3", 1)], [9, 0, 33, 1023]);
  assert.deepEqual([...P.paquetDe(P.normaliserParcours(rejouer(a)), "O3", 1)], [7, 0, 33, 0]);
  // Une étoile qui n'est pas un problème n'a pas de liste `v`.
  Object.entries(rejouer(P.normaliserParcours(a)).modules).forEach(([id, m]) => assert.equal("v" in m, P.PAQUETS.modules.includes(id), id));
  P.PAQUETS.modules.forEach(id => assert.match(lire("_serveur/public/lib/applis.php"), new RegExp(`\\|${id}[|)]`), `${id} : connu du serveur`));
});

test("le carnet d'erreurs : un problème raté garde son énoncé, la réponse donnée et la bonne", () => {
  TOUS.filter((_, i) => i % 7 === 0).forEach(({cle, e}) => {
    const c = CORE.calculDuProbleme(e.court);
    const [module, niveau] = cle.split("-");
    const juste = CORE.ecrireReponse(c, c.reponse);
    const p = P.noterRate(P.creerParcours(), {module, niveau: Number(niveau), texte: c.texte, ecrit: juste, attendue: juste, activite: P.ACTIVITES.tente}, {aujourdhui: "2026-12-23", minute: 600});
    const [ligne] = P.ratesDe(p.rates);
    assert.equal(ligne.texte, c.texte);
    assert.ok(ligne.attendue, e.court);
    assert.equal(ligne.donnee.replace(/\s/g, ""), ligne.attendue.replace(/\s/g, ""), e.court);
  });
});

test("le serveur et le professeur : les mêmes fichiers, chargés avant le noyau", () => {
  ["enonces", "problemes", "core", "mon_parcours"].forEach(nom => assert.equal(lire(`_serveur/public/prof/defi_calcul_${nom}.js`), lire(`outils/calcul_mental/defi_calcul_${nom}.js`), nom));
  const ordre = [...PAGE.matchAll(/<script src="\.?\/?defi_calcul_(enonces|problemes|core)\.js/g)].map(m => m[1]);
  assert.deepEqual(ordre, ["enonces", "problemes", "core"]);
  const prof = lire("_serveur/public/prof/index.php");
  assert.ok(prof.indexOf("charger(MOTEUR_CALCUL_ENONCES") < prof.indexOf("charger(MOTEUR_CALCUL_PROBLEMES") && prof.indexOf("charger(MOTEUR_CALCUL_PROBLEMES") < prof.indexOf("charger(MOTEUR_CALCUL_CORE"));
  assert.match(lire("_serveur/public/index.php"), /dabord: \[\s*\{url: "prof\/defi_calcul_enonces/);
  assert.match(lire("_serveur/public/lib/applis.php"), /'version_max' => 36,/);
});

test("sans les problèmes (un fichier oublié au dépôt), le noyau marche encore", () => {
  assert.match(lire("outils/calcul_mental/defi_calcul_core.js"), /MATHSGO_DEFI_CALCUL_PROBLEMES\) \|\| \{cles: Object\.freeze\(\[\]\)/);
});

// Un élève ne doit jamais voir son travail refusé parce qu'il est trop lourd :
// le plus gros parcours possible (chaque champ à sa plus grande largeur) garde
// 10 000 octets et 400 clés de libres. Rouge ici : relever le plafond de
// lib/applis.php AVANT d'ajouter des étoiles, et le déposer avant la page.
test("la place sur le serveur : le plus gros parcours possible garde une marge", async () => {
  const {majorantParChamp} = await import("../scripts/generer-parcours-reference-defi-calcul.mjs");
  const catalogue = lire("_serveur/public/lib/applis.php");
  const plafond = nom => Math.max(...[...catalogue.matchAll(new RegExp(`'${nom}' => (\\d+),`, "g"))].map(m => Number(m[1])));
  const {cles, octets} = P.mesurer(majorantParChamp());
  assert.ok(octets <= plafond("octets_max") - 10000, `${octets} octets pour ${plafond("octets_max")}`);
  assert.ok(cles <= plafond("cles_max") - 400, `${cles} clés pour ${plafond("cles_max")}`);
});

// Règle de Gwenaël (23/12) : dans un schéma, une seule valeur cherchée, et elle
// se remplit pendant que l'élève tape. (24/12, comme dans Splat : dans un
// partage, chaque part pareille porte le même « ? » ; dans le schéma regroupé
// aussi.)
test("le « ? » du schéma : une seule valeur par énoncé, et elle écrit ce que l'élève tape", () => {
  PB.cles.forEach(cle => PB.etoile(cle).types.forEach(t => t.histoires.forEach(h => h.versions.forEach((version, v) => version.tirages.forEach((_, j) => {
    const e = PB.enonce(h.n, v, j);
    const partage = e.schemas.find(s => s.regroupe);
    [e.schemas, ...(partage ? [e.schemas.map(s => s.regroupe || s)] : [])].forEach(schemas => {
      const cherches = schemas.flatMap(s => s.formes).flatMap(f => f.m || []).filter(m => m.cache === 0);
      // (Une question qui met sur la voie, sans nombre : pas de « ? » à remplir.)
      if ([].concat(version.aide).some(a => a.t === "dit")) { assert.equal(cherches.length, 0, e.court); return; }
      // (Des parts pareilles portent chacune le même « ? ».)
      assert.equal(new Set(cherches.map(m => m.vu.replace(/[^\d,−h/]/g, ""))).size, 1, `${e.court} : ${cherches.map(m => m.vu)}`);
      cherches.forEach(({frappe, avant = "", vu}) => {
        if (e.oui !== null) { assert.equal(frappe, undefined, e.court); return; }
        if (e.cases || e.unite === "fraction") {
          const net = x => x.replace(/[\s+]/g, "");
          assert.ok(e.cases ? frappe.length === 2 : frappe === "fraction", e.court);
          assert.equal(net(vu), net(e.lue), e.court);
          return;
        }
        // Le nombre du schéma est la réponse, avec ce qui l'entoure.
        const nombre = vu.slice(avant.length, vu.length - frappe[0].length).replace(/\s/g, "").replace("−", "-").replace(",", ".");
        assert.ok(Math.abs(Number(nombre) - e.resultat) < 1e-9, `${e.court} : « ${vu} » pour ${e.resultat}`);
      });
    });
  })))));
});

// Gwenaël (24/12) : « il faut me faire le schéma regroupé aussi, regarde Splat ».
test("un partage inégal a son schéma regroupé : le total en haut, toutes les parts dessous, rien ne dépasse", () => {
  let partages = 0;
  TOUS.forEach(({h, v, e}) => {
    const aides = [].concat(h.versions[v].aide), aide = aides[aides.length - 1];
    const schema = e.schemas.find(s => s.regroupe);
    const inegal = (["comparer", "fois"].includes(aide.t) && aide.k !== "?" && (aide.grand === "?" || aide.petit === "?")) || (aide.t === "barres" && !aide.egales);
    assert.equal(Boolean(schema), inegal && aide.tout !== undefined && aide.tout !== "?", e.court);
    if (!schema) return;
    partages += 1;
    const {formes} = schema.regroupe;
    const cases = formes.filter(f => f.r);
    cases.forEach(f => assert.ok(f.r[0] >= -.5 && f.r[0] + f.r[2] <= 360.5 && f.r[2] > 0, e.court));
    // Le haut et le bas ont la même longueur ; les parts sont toutes pareilles.
    const [haut, bas] = [...new Set(cases.map(f => f.r[1]))].sort((a, b) => a - b).map(y => cases.filter(f => f.r[1] === y));
    const bout = liste => Math.max(...liste.map(f => f.r[0] + f.r[2]));
    assert.ok(Math.abs(bout(haut) - bout(bas)) < .5, `${e.court} : ${bout(haut)} en haut, ${bout(bas)} en bas`);
    const bleues = bas.filter(f => f.fond !== "orange" && f.fond !== "tirets").map(f => f.r[2]);
    assert.equal(bleues.length, schema.parts, e.court);
    assert.ok(Math.max(...bleues) - Math.min(...bleues) < .5, e.court);
  });
  assert.ok(partages > 500, `${partages} partages`);
});

// Relecture de Codex (23/12) : un schéma n'est pas toujours à l'échelle, mais
// un petit nombre n'y est jamais plus long qu'un grand (4 kg plus longs que
// 41 kg, 80 % sur 40 % de la barre).
test("les longueurs des schémas : un petit nombre n'est jamais plus long qu'un grand", () => {
  let mesurees = 0;
  TOUS.forEach(({t, h, v, e}) => e.schemas.forEach((schema, k) => {
    const aide = [].concat(h.versions[v].aide)[k];
    schema.formes.forEach(f => (f.r || f.t || []).forEach(x => assert.ok(Number.isFinite(x), e.court)));
    schema.longs.forEach(a => schema.longs.forEach(b => {
      if (a.v < b.v - 1e-9) assert.ok(a.w <= b.w + .6, `${e.court}, ${aide.t} : ${a.v} (${a.w.toFixed()}) et ${b.v} (${b.w.toFixed()})`);
      else if (Math.abs(a.v - b.v) < 1e-9) assert.ok(Math.abs(a.w - b.w) <= .6, `${e.court}, ${aide.t} : deux longueurs pour ${a.v}`);
      mesurees += 1;
    }));
    // Tout ce qui se mesure est mesuré.
    if (["parties", "comparer", "fois", "fraction", "pourcent", "barres"].includes(aide.t) || (aide.t === "parts" && !aide.boucle)) assert.ok(schema.longs.length > 0, `${e.court}, ${aide.t}`);
    // Un pourcentage prend sa vraie part de la barre.
    if (aide.t === "pourcent") {
      const [prise, autre] = schema.formes.filter(f => f.r).map(f => f.r[2]);
      const p = PB.resoudre(aide, Object.assign({}, Object.fromEntries(h.versions[v].nombres.split("").map((l, i) => [l, h.versions[v].tirages[e.j][i]])), {A: k ? PB.trouve(h.versions[v].aide[0], PB.resoudre(h.versions[v].aide[0], Object.fromEntries(h.versions[v].nombres.split("").map((l, i) => [l, h.versions[v].tirages[e.j][i]])))) : undefined})).k;
      if (Number.isFinite(p) && p >= 5 && p <= 95) assert.ok(Math.abs(prise / (prise + autre) - p / 100) < .02, `${e.court} : ${p} % sur ${(100 * prise / (prise + autre)).toFixed()} % de la barre`);
    }
  }));
  assert.ok(mesurees > 20000);
});

test("les corrections : chaque égalité est juste, les pourcentages aussi", () => {
  const nombre = s => Number(s.replace(/[\s()]/g, "").replace("−", "-").replace(",", "."));
  const N = "(\\(?−?\\d[\\d\\s]*(?:,\\d+)?\\)?)";
  TOUS.forEach(({e}) => {
    // « 16 × 5 = 80 % » est faux : un « % » ne suit qu'une fraction sur 100 ou « soit ».
    assert.doesNotMatch(e.correction, /[+−×÷][^=]*= [\d,\s]+%/, `${e.court} : ${e.correction}`);
    for (const m of e.correction.matchAll(new RegExp(`(\\d+)/(\\d+) = (\\d+)/100 = (\\d+)\\s%`, "g"))) {
      assert.equal(Number(m[1]) * 100, Number(m[3]) * Number(m[2]), e.correction);
      assert.equal(m[3], m[4], e.correction);
    }
    for (const m of e.correction.matchAll(new RegExp(`(?:^|puis )${N} ([+−×÷]) ${N} = ${N}(?=,\\s|\\.$|\\. | [^\\dh])`, "g"))) {
      const [a, b, r] = [nombre(m[1]), nombre(m[3]), nombre(m[4])];
      assert.ok(Math.abs({"+": a + b, "−": a - b, "×": a * b, "÷": a / b}[m[2]] - r) < 1e-6 || /\d h|min| s\b/.test(e.correction), `${e.court} : ${m[0]}`);
    }
  });
});

test("« On te montre » : l'exemple se résout comme le premier problème de la leçon, quand le type en a un", () => {
  const ops = e => (PB.etoile(e.cle).types[e.type].histoires.find(h => h.n === e.n).versions[e.v].calcul.match(/[-+*/%]|sup|ent/g) || []).slice().sort().join("");
  PB.cles.forEach(cle => PB.typesDe(cle).forEach((_, type) => {
    for (let eleve = 1; eleve <= 12; eleve += 1) for (let c = 0; c < 16; c += 1) {
      const [suite, montre] = [PB.carte(cle, type, c, eleve), PB.exemple(cle, type, c, eleve)];
      const H = PB.combien(cle, type);
      const possible = Array.from({length: H - 3}, (__, i) => PB.carte(cle, type, c - 1 - i, eleve)).some(e => ops(e) === ops(suite));
      if (possible) assert.equal(ops(montre), ops(suite), `${cle}, type ${type + 1}`);
      for (let i = 0; i < 3; i += 1) assert.notEqual(PB.carte(cle, type, c + i, eleve).n, montre.n, "pas l'histoire qui vient");
    }
  }));
});

test("au tableau, chez l'élève comme dans « Ma classe » : une phrase par ligne, l'énoncé tient à l'écran", () => {
  [PAGE, lire("_serveur/public/prof/index.php")].forEach(page => {
    assert.match(page, /"dcp-phrase dcp-fin"/);
    assert.match(page, /function ajusterCalculProjete\(\)/);
    assert.ok((page.match(/ajusterCalculProjete\(\)/g) || []).length >= 4, "au dessin, à l'ouverture, quand la fenêtre change");
  });
});

test("une durée de moins d'une heure se tape en minutes seules, jamais « 0 h »", () => {
  let vues = 0;
  TOUS.forEach(({e}) => {
    if (e.cases && e.unite !== "heure") assert.ok(e.cases[0] > 0, e.court);
    if (!e.cases && e.unite === "min" && /Combien de temps/.test(e.phrases.join(" "))) { vues += 1; assert.equal(CORE.ecrireReponse(CORE.calculDuProbleme(e.court), e.resultat), String(e.resultat)); }
  });
  assert.ok(vues >= 20, String(vues));
});

// Gwenaël (24/12) : dans « On te montre » et quand l'élève s'est trompé, les
// étapes une par une, comme dans les Enquêtes de Splat ; jamais pendant qu'il
// cherche.
const morceaux = schemas => schemas.flatMap(s => s.formes).flatMap(f => f.m || []);
const FILMS = TOUS.filter(({e}) => e.film);

test("la correction se déroule : les étapes, et la réponse à la dernière seulement", () => {
  assert.ok(FILMS.length > 5500, String(FILMS.length));
  TOUS.forEach(({h, v, e}) => {
    const {image} = CORE.calculDuProbleme(e.court).px;
    assert.equal(Boolean(image.film), Boolean(e.film), e.court);
    if (e.schemas.some(s => s.regroupe) || [].concat(h.versions[v].aide).some(a => a.t === "egalite")) assert.ok(e.film, `${e.court} : un partage sans ses étapes`);
    if (!e.film) return;
    assert.equal(image.film.length, e.film.length, e.court);
    assert.ok(e.film.length >= 2 && e.film.length <= 8, `${e.court} : ${e.film.length} étapes`);
    assert.deepEqual(image.film.map(etape => etape.vus > 0), e.film.map((_, i) => i === e.film.length - 1), e.court);
    const net = t => t.replace(/\s/g, " ");
    if (e.oui === null) assert.ok(net(e.film[e.film.length - 1].phrase).includes(net(e.lue)), `${e.court} : ${e.film[e.film.length - 1].phrase}`);
    e.film.forEach(({phrase, schemas}, i) => {
      assert.ok(phrase.length <= 150, `${e.court} : ${phrase}`);
      assert.doesNotMatch(phrase + JSON.stringify(schemas), /NaN|undefined|"t":"!/, e.court);
      if (i < e.film.length - 1) assert.doesNotMatch(phrase, /Je réponds/, e.court);
    });
    // Rien ne saute : la même hauteur à toutes les étapes.
    const hauteurs = e.film.map(({schemas}) => schemas.reduce((n, s) => n + s.h, 0));
    assert.ok(Math.max(...hauteurs) - Math.min(...hauteurs) < .5, e.court);
  });
});

test("les phrases des étapes : chaque égalité est juste", () => {
  let egalites = 0;
  const nombre = s => Number(s.replace(/[\s()]/g, "").replace("−", "-").replace(",", "."));
  FILMS.forEach(({e}) => e.film.forEach(({phrase}) => {
    if (/\d\s(?:h|min|s)(?![a-zà-ÿ])|\d\/\d/.test(phrase)) return;
    for (const m of phrase.matchAll(/((?:\(?−?\d[\d\s]*(?:,\d+)?\)?\s[+−×÷]\s)+\(?−?\d[\d\s]*(?:,\d+)?\)?) = (−?\d[\d\s]*(?:,\d+)?)/g)) {
      const bouts = m[1].split(/\s([+−×÷])\s/).map((x, i) => (i % 2 ? x : nombre(x)));
      // (Les × et les ÷ d'abord.)
      for (let i = 1; i < bouts.length;) if ("×÷".includes(bouts[i])) bouts.splice(i - 1, 3, bouts[i] === "×" ? bouts[i - 1] * bouts[i + 1] : bouts[i - 1] / bouts[i + 1]); else i += 2;
      const total = bouts.reduce((s, x, i) => (i % 2 || !i ? s : bouts[i - 1] === "+" ? s + x : s - x), bouts[0]);
      assert.ok(Math.abs(total - nombre(m[2])) < 1e-6, `${e.court} : ${m[0]}`);
      egalites += 1;
    }
  }));
  assert.ok(egalites > 10000, String(egalites));
});

// Gwenaël (24/12, 10 h) : « laisse les points d'interrogation dans les cases
// bleues en bas » ; du CE2 au CM2 le « ? », à partir de la 6e une lettre.
test("un partage : les cases du bas gardent l'inconnue jusqu'à la réponse", () => {
  let vus = 0;
  FILMS.filter(({e}) => e.schemas.some(s => s.regroupe)).forEach(({e}) => {
    const partage = e.film.findIndex(({phrase}) => /^Je partage en \d+ : /.test(phrase));
    assert.equal(partage, e.film.length - 2, `${e.court} : partager, puis répondre`);
    const [schema] = e.film[partage].schemas;
    const rangs = [...new Set(schema.formes.filter(f => f.r).map(f => f.r[1]))].sort((a, b) => a - b);
    const dans = y => schema.formes.filter(f => f.t && f.t[1] > y && f.t[1] < y + 44).flatMap(f => f.m).filter(m => m.t);
    assert.ok(dans(rangs[0]).some(m => m.vert), `${e.court} : le nombre trouvé, en haut`);
    const bas = dans(rangs[1]);
    // (Le nombre qu'on vient de retirer reste écrit, hachuré.)
    const parts = bas.filter(m => m.bleu && /^(\?|𝑥|𝑦|𝑎|𝑛)$/u.test(m.t));
    assert.equal(parts.length, e.schemas.find(s => s.regroupe).parts, `${e.court} : ${bas.map(m => m.t)}`);
    assert.ok(!bas.some(m => m.vert), e.court);
    vus += 1;
  });
  assert.ok(vus > 500, String(vus));
});

test("l'inconnue : « ? » du CE2 au CM2, une lettre expliquée à partir de la 6e", () => {
  const LETTRE = /𝑥|𝑦|𝑎|𝑛/u;
  const lettres = new Set();
  TOUS.forEach(({cle, h, v, e}) => {
    const textes = morceaux(e.schemas).map(m => m.t);
    if (/^O[345]/.test(cle)) { assert.ok(!textes.some(t => LETTRE.test(t)), e.court); return; }
    if ([].concat(h.versions[v].aide).some(a => a.t === "dit")) return;
    const [lettre] = textes.join(" ").match(LETTRE) || [];
    assert.ok(lettre, `${e.court} : pas de lettre`);
    lettres.add(lettre);
    assert.equal(new Set(textes.join(" ").match(new RegExp(LETTRE, "gu"))).size, 1, `${e.court} : une seule lettre`);
    assert.match(textes.join(" ").replace(/\s/g, " "), /: (ce que je cherche|une part)/, `${e.court} : la lettre s'explique`);
  });
  assert.equal(lettres.size, 4, "elle change d'un problème à l'autre");
});

test("la page déroule la correction, « Suivant » après « Suivant »", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /if \(etapesDeCorrection\(image\)\) deroulerCorrection\(/);
  assert.match(page, /if \(state\.correctionEnEtapes\) \{ state\.correctionEnEtapes\(\); return; \}/);
});
