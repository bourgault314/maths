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
const TOUS = HISTOIRES.flatMap(({cle, t, h}) => h.versions.flatMap((version, v) => version.tirages.map((_, j) => ({cle, t, h, v, j, e: PB.enonce(h.n, v, j)}))));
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

// (Relecture de Codex, 26/12/2026 : deux cartes d'un même type jouées à
// l'envers en sautaient une ; dès la deuxième tentative, une histoire
// revenait. Et au bout du compteur, les mêmes huit problèmes sans fin.)
test("d'une tentative à l'autre : aucune histoire ne revient avant que toutes celles de son type soient passées", () => {
  PB.cles.forEach(cle => [1, 77, 4123456789].forEach(eleve => {
    const compteurs = PB.typesDe(cle).map(() => 0), joues = PB.typesDe(cle).map(() => []);
    CORE.poserPaquets(() => ({compteurs, eleve}));
    try {
      for (let graine = 1; graine <= 12; graine += 1) CORE.genererTentative(cle, {graine: graine * 97 + eleve % 1000}).forEach(c => {
        joues[CORE.problemeLu(c.texte).type].push(CORE.problemeLu(c.texte).n);
        const {type, compteur} = CORE.problemesAvance(c.texte);
        compteurs[type] = Math.max(compteurs[type], compteur);
      });
    } finally { CORE.poserPaquets(null); }
    joues.forEach((n, type) => {
      const k = PB.combien(cle, type);
      for (let i = 0; i + k <= n.length; i += k) assert.equal(new Set(n.slice(i, i + k)).size, k, `${cle}, type ${type}, élève ${eleve}`);
    });
  }));
});

test("au bout du compteur, les problèmes changent encore d'une tentative à l'autre", () => {
  PB.cles.forEach(cle => {
    CORE.poserPaquets(() => ({compteurs: PB.typesDe(cle).map(() => PB.COMPTEUR_MAX), eleve: 77}));
    try {
      const vus = new Set(Array.from({length: 6}, (_, i) => CORE.genererTentative(cle, {graine: i + 1}).map(c => CORE.problemeLu(c.texte).n)).flat());
      assert.ok(vus.size > 16, `${cle} : ${vus.size} histoires en six tentatives`);
    } finally { CORE.poserPaquets(null); }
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
    const bleues = bas.filter(f => f.fond !== "orange" && !["tirets", "hache"].includes(f.fond)).map(f => f.r[2]);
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
    for (const m of e.correction.matchAll(new RegExp(`(?:^|puis )${N} ([+−×÷]) ${N} = ${N}(?=,\\s|\\.$|\\.\\s|\\s[^\\dh])`, "g"))) {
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

// Gwenaël (24/12, 11 h) : « il faudra vérifier partout s'il n'y a pas des
// erreurs mathématiques ». Deux trous dans les contrôles d'avant : une égalité
// suivie d'une espace insécable (« 4 − 3 = 5 km ») n'était pas lue ; et un
// partage du mauvais total (45 au lieu de 15) ne contient que des égalités
// justes. Ici, le schéma est résolu une DEUXIÈME fois, par des relations
// écrites à part (sans PB.resoudre), et tout nombre dessiné doit en venir.
function calculer(texte, lettres) {
  const jetons = String(texte).replace(/\s/g, "").match(/\d+(?:\.\d+)?|[a-zA-Z]|[-+*/~%^()]/g) || [];
  let i = 0;
  const atome = () => {
    const t = jetons[i]; i += 1;
    if (t === "-") return -atome();
    if (t === "(") { const v = somme(); i += 1; return v; }
    if (/^\d/.test(t)) return Number(t);
    assert.ok(t in lettres, `lettre ${t} dans ${texte}`);
    return lettres[t];
  };
  const FAIRE = {"*": (a, b) => a * b, "/": (a, b) => a / b, "~": (a, b) => Math.floor(a / b + 1e-9), "%": (a, b) => a - b * Math.floor(a / b + 1e-9), "^": (a, b) => Math.ceil(a / b - 1e-9), "+": (a, b) => a + b, "-": (a, b) => a - b};
  const suite = (signes, dessous) => () => { let v = dessous(); while (signes.includes(jetons[i])) { const op = jetons[i]; i += 1; v = FAIRE[op](v, dessous()); } return v; };
  const produit = suite(["*", "/", "~", "%", "^"], atome);
  const somme = suite(["+", "-"], produit);
  return somme();
}
// Les cases d'un schéma et les relations entre elles.
function relations(aide) {
  const cases = {}, liens = [];
  const c = (nom, ecrit) => { if (ecrit !== undefined && ecrit !== null) cases[nom] = String(ecrit); return nom; };
  const lien = (noms, f) => liens.push({noms, f});
  const total = (noms, tout) => lien([...noms, tout], (...v) => v.slice(0, -1).reduce((a, b) => a + b, 0) - v[v.length - 1]);
  let cherche = null;
  if (aide.t === "parties") total(aide.parties.map((x, i) => c(`p${i}`, x)), c("tout", aide.tout));
  else if (["comparer", "fois", "fraction", "pourcent", "paquets", "grille"].includes(aide.t)) {
    Object.keys(aide).filter(k => !["t", "noms", "boucle", "double"].includes(k)).forEach(k => c(k, aide[k]));
    if (aide.t === "comparer") lien(["petit", "ecart", "grand"], (p, e, g) => p + e - g);
    if (aide.t === "fois") { lien(["petit", "k", "grand"], (p, k, g) => p * k - g); lien(["petit", "ecart", "grand"], (p, e, g) => p + e - g); lien(["petit", "k", "ecart"], (p, k, e) => p * (k - 1) - e); lien(["petit", "k", "tout"], (p, k, t) => p * (k + 1) - t); }
    if (["comparer", "fois"].includes(aide.t)) lien(["petit", "grand", "tout"], (p, g, t) => p + g - t);
    if (aide.t === "comparer") lien(["petit", "ecart", "tout"], (p, e, t) => 2 * p + e - t);
    if (aide.t === "fraction") { lien(["une", "sur", "tout"], (u, n, t) => u * n - t); lien(["une", "prises", "prise"], (u, k, p) => u * k - p); lien(["prise", "autre", "tout"], (p, a, t) => p + a - t); lien(["une", "sur", "prises", "autre"], (u, n, k, a) => u * (n - k) - a); }
    if (aide.t === "pourcent") { lien(["tout", "p", "prise"], (t, p, x) => t * p / 100 - x); lien(["prise", "autre", "tout"], (p, a, t) => p + a - t); lien(["tout", "p", "autre"], (t, p, a) => t * (100 - p) / 100 - a); }
    if (aide.t === "grille") lien(["lignes", "colonnes", "total"], (l, k, t) => l * k - t);
    if (aide.t === "paquets") { lien(["tout", "de", "pleins"], (t, n, x) => Math.floor(t / n) - x); lien(["tout", "de", "paquets"], (t, n, x) => Math.ceil(t / n) - x); lien(["tout", "de", "reste"], (t, n, x) => t % n - x); lien(["tout", "de", "manque"], (t, n, x) => (n - t % n) % n - x); lien(["tout", "parts", "part"], (t, n, x) => Math.floor(t / n) - x); lien(["tout", "parts", "reste"], (t, n, x) => t % n - x); }
  } else if (aide.t === "arbre") { const b = aide.branches.map((x, i) => c(`b${i}`, x)); lien([...b, c("total", aide.total)], (...v) => v.slice(0, -1).reduce((a, x) => a * x, 1) - v[v.length - 1]); }
  else if (aide.t === "parts") {
    c("k", aide.k); c("tout", aide.tout); c("reste", aide.reste === undefined ? "0" : aide.reste);
    const m = /^(.+)\+\?$/.exec(aide.part || "");
    if (m) { c("base", m[1]); c("plus", "?"); lien(["k", "base", "plus", "reste", "tout"], (k, b, p, r, t) => k * (b + p) + r - t); }
    else { c("part", aide.part); lien(["k", "part", "reste", "tout"], (k, p, r, t) => k * p + r - t); }
  } else if (["droite", "fleches"].includes(aide.t)) aide.suite.forEach((x, i) => {
    if (i % 2 === 0) { c(`e${i}`, x); return; }
    c(`s${i}`, x.slice(1));
    lien([`e${i - 1}`, `s${i}`, `e${i + 1}`], {"+": (a, s, b) => a + s - b, "-": (a, s, b) => a - s - b, "*": (a, s, b) => a * s - b, "/": (a, s, b) => a - b * s}[x[0].replace("−", "-")]);
  });
  else if (aide.t === "egalite") { c("k", "?"); aide.pas.forEach((x, i) => { c(`pas${i}`, x); c(`d${i}`, aide.debuts[i] || "0"); }); lien(["k", "pas0", "d0", "pas1", "d1"], (k, p, d, q, e) => k * p + d - k * q - e); }
  else if (aide.t === "tableau") {
    aide.colonnes.forEach((col, i) => col.forEach((x, j) => c(`c${i}${j}`, x)));
    const n = aide.colonnes.length;
    for (let i = 0; i < n; i += 1) for (let j = i + 1; j < n; j += 1) lien([`c${i}0`, `c${j}1`, `c${j}0`, `c${i}1`], (a, b, x, y) => a * b - x * y);
  } else if (aide.t === "barres") {
    c("part", aide.part);
    aide.barres.forEach((b, i) => { c(`n${i}`, b.parts); c(`plus${i}`, b.plus === undefined ? "0" : b.plus); c(`moins${i}`, b.moins === undefined ? "0" : b.moins); c(`l${i}`, b.vaut === undefined ? "_" : b.vaut); lien([`l${i}`, `n${i}`, "part", `plus${i}`, `moins${i}`], (l, n, p, a, m) => n * p + a - m - l); });
    const tous = aide.barres.flatMap((b, i) => [`n${i}`, `plus${i}`, `moins${i}`]);
    if (aide.tout !== undefined) { c("tout", aide.tout); lien([...tous, "part", "tout"], (...v) => { const [p, t] = v.slice(-2); let s = 0; for (let i = 0; i < v.length - 2; i += 3) s += v[i] * p + v[i + 1] - v[i + 2]; return s - t; }); }
    if (aide.egales) lien([...tous, "part"], (...v) => { const p = v[v.length - 1]; return v[0] * p + v[1] - v[2] - v[3] * p - v[4] + v[5]; });
    if (aide.cherche) cherche = `l${aide.barres.findIndex(b => b.nom === aide.cherche)}`;
  }
  return {cases, liens, cherche: cherche || Object.keys(cases).find(k => cases[k] === "?")};
}
function resoudreAPart(aide, lettres) {
  const {cases, liens, cherche} = relations(aide);
  const ecritA = Object.values(cases).some(x => /A/.test(x));
  const v = {};
  Object.entries(cases).forEach(([k, x]) => { if (x === "?" || (x === "_" && (ecritA || lettres.A === undefined || (aide.t === "barres" && k !== "part") || (aide.t === "barres" && aide.cherche)))) return; v[k] = calculer(x === "_" ? "A" : x, lettres); });
  // Une seule inconnue dans une relation : elle s'en déduit (tout est droit,
  // sauf les paquets, dont l'inconnue est seule à la fin).
  for (let tour = 0; tour < 12; tour += 1) liens.forEach(({noms, f}) => {
    const trous = noms.filter(n => !(n in v));
    if (trous.length !== 1 || noms.some(n => !(n in cases) && !["une", "grand", "petit", "prise", "autre", "tout"].includes(n))) return;
    const [f0, f1] = [0, 1].map(x => f(...noms.map(n => (n === trous[0] ? x : v[n]))));
    if (Math.abs(f1 - f0) > 1e-12 && Number.isFinite(f0) && Number.isFinite(f1)) v[trous[0]] = -f0 / (f1 - f0);
  });
  liens.forEach(({noms, f}) => { if (noms.every(n => n in v)) assert.ok(Math.abs(f(...noms.map(n => v[n]))) < 1e-6, `${JSON.stringify(aide)} : ${noms} = ${noms.map(n => v[n])}`); });
  return {v, trouve: v[cherche]};
}
const SOLUTIONS = TOUS.filter(({h, v}) => ![].concat(h.versions[v].aide).some(a => a.t === "dit")).map(t => {
  const version = t.h.versions[t.v], aides = [].concat(version.aide);
  const lettres = Object.fromEntries(version.nombres.split("").map((l, i) => [l, version.tirages[t.e.j][i]]));
  const solutions = [];
  aides.forEach((aide, i) => { const s = resoudreAPart(aide, lettres); solutions.push(s); if (!i && aides.length > 1) lettres.A = s.trouve; });
  return {...t, version, aides, lettres, solutions};
});

test("chaque schéma, résolu une seconde fois par un autre chemin, donne la réponse du problème", () => {
  assert.ok(SOLUTIONS.length > 8700, String(SOLUTIONS.length));
  SOLUTIONS.forEach(({e, version, lettres, solutions}) => {
    const calcul = version.calcul.replace(/sup|ent/g, "");
    if (/^[\w+\-*/().~%^]+$/.test(calcul)) assert.ok(Math.abs(calculer(calcul, lettres) - e.resultat) < 1e-6, `${e.court} : ${version.calcul}`);
    const {trouve} = solutions[solutions.length - 1];
    assert.ok(Math.abs(trouve - e.resultat) < 1e-6, `${e.court} : le schéma trouve ${trouve}, la réponse est ${e.resultat}`);
  });
});

test("un partage dessiné : le total, le nombre de parts et ce qu'on retire viennent de l'histoire", () => {
  const nombre = t => Number(t.replace(/[^\d,−]/g, "").replace("−", "-").replace(",", "."));
  let vus = 0;
  SOLUTIONS.filter(({e}) => e.schemas.some(s => s.regroupe)).forEach(({e, aides, lettres, solutions}) => {
    const aide = aides[aides.length - 1], {v} = solutions[solutions.length - 1];
    const val = x => (x === undefined ? 0 : calculer(x, lettres));
    const tout = val(aide.tout);
    // Les barres de l'histoire : parts, en plus, en moins.
    const barres = aide.t === "barres" ? aide.barres.map(b => [val(b.parts), val(b.plus), val(b.moins)])
      : aide.t === "fois" ? [[1, 0, 0], [val(aide.k), 0, 0]] : [[1, 0, 0], aide.grand === "?" ? [1, 0, val(aide.ecart)] : [1, val(aide.ecart), 0]];
    const [n, plus, moins] = [0, 1, 2].map(i => barres.reduce((s, b) => s + b[i], 0));
    const part = (tout - plus + moins) / n;
    const etape = debut => e.film.find(({phrase}) => phrase.startsWith(debut));
    const lus = ({schemas}) => schemas[schemas.length - 1].formes.flatMap(f => f.m || []).map(m => m.t || "").filter(t => /\d/.test(t) && !/^[^\d]*[:=]/.test(t)).map(nombre);
    assert.match(etape("Je regroupe tout").phrase, new RegExp(`^Je regroupe tout : ${n} parts`), e.court);
    assert.ok(lus(etape("Je regroupe tout")).some(x => Math.abs(x - tout) < 1e-6), `${e.court} : le total ${tout}`);
    const partage = etape("Je partage en");
    const m = /en (\d+) : ([\d\s,]+) ÷ (\d+) = ([\d\s,]+)\./.exec(partage.phrase);
    assert.deepEqual([m[1], m[2], m[3], m[4]].map(nombre).map(x => x.toFixed(4)), [n, tout - plus + moins, n, part].map(x => x.toFixed(4)), `${e.court} : ${partage.phrase}`);
    const hachures = partage.schemas[partage.schemas.length - 1].formes.filter(f => f.r && f.fond === "hache");
    assert.equal(hachures.length > 0, plus > 0, `${e.court} : ce qu'on retire`);
    // « Je vérifie » : les barres de l'histoire, et le total de l'histoire.
    const longueurs = barres.map(([k, a, b]) => k * part + a - b);
    const fin = /Je vérifie : (.+) = ([\d\s,]+)\.$/.exec(e.film[e.film.length - 1].phrase);
    const trie = l => l.map(x => x.toFixed(4)).sort();
    assert.deepEqual(trie(fin[1].split(" + ").map(nombre)), trie(longueurs), e.court);
    assert.ok(Math.abs(nombre(fin[2]) - tout) < 1e-6, `${e.court} : ${fin[0]}`);
    vus += 1;
  });
  assert.ok(vus > 500, String(vus));
});

test("tout nombre dessiné, à chaque étape, vient de l'histoire ou du schéma résolu à part", () => {
  let lus = 0, sauts = 0;
  SOLUTIONS.forEach(({e, version, aides, lettres, solutions}) => {
    const permis = [0, 1, 100, e.resultat, ...Object.values(lettres), ...solutions.flatMap(s => Object.values(s.v))];
    const dans = x => permis.some(y => Math.abs(y - x) < 5e-3);
    // Les nombres écrits dans une phrase, heures comprises (9 h 05 = 545).
    const nombres = t => {
      const net = t.replace(/[\s\u00a0\u202f]/g, " ").replace(/−/g, "-");
      if (/\d h/.test(net)) return [...net.matchAll(/(\d+) h(?: (\d+))?/g)].map(m => 60 * m[1] + Number(m[2] || 0));
      if (/\d min \d/.test(net)) return [...net.matchAll(/(\d+) min (\d+)/g)].map(m => 60 * m[1] + Number(m[2]));
      return [...net.matchAll(/\d+(?: \d{3})*(?:,\d+)?(?:\/\d+)?/g)].map(m => { const [a, b] = m[0].replace(/ /g, "").replace(",", ".").split("/").map(Number); return b ? a / b : a; });
    };
    nombres(version.enonce.join(" ").replace(/\{\w\}/g, "")).forEach(x => permis.push(x));
    nombres(e.correction).forEach(x => permis.push(x));
    (JSON.stringify(aides).match(/\d+/g) || []).map(Number).forEach(x => permis.push(x, 1 / x));
    // « a sur b » ; le tout sans son reste ; toutes les parts ensemble.
    // (« les deux tiers », 2/3 : des chiffres de l'aide seulement.)
    const chiffres = (JSON.stringify(aides).match(/\d+/g) || []).map(Number).filter(x => x > 1 && x < 13);
    chiffres.forEach(x => chiffres.forEach(y => permis.push(x / y)));
    Object.values(lettres).forEach(x => Object.values(lettres).forEach(y => permis.push(x / y)));
    solutions.forEach(({v}, i) => { if (aides[i].t === "parts") permis.push(v.tout - v.reste); if (aides[i].t === "barres") permis.push(aides[i].barres.reduce((n, _, k) => n + v[`n${k}`], 0)); });
    const noms = aides.flatMap(a => [...(a.noms || []), ...(a.barres || []).map(b => b.nom)]).join(" ").split(/\s/);
    const secondes = /\bs\b|seconde/.test(version.unite) || /\d min \d/.test(e.correction);
    // Les bonds d'une droite et les flèches d'un tableau sont ajoutés par la
    // correction : d'un repère au suivant, le compte doit y être.
    const lu = f => [].concat(f.m).map(m => m.vu || m.t || "").join("");
    const suivre = formes => {
      const textes = formes.filter(f => f.m && f.t && /\d/.test(lu(f)));
      const pres = (x, liste) => liste.slice().sort((g, d) => Math.abs(g.t[0] - x) - Math.abs(d.t[0] - x))[0];
      formes.filter(f => f.p).forEach(({p: [de, a, , haut]}) => {
        const milieu = (de + a) / 2;
        const signe = pres(milieu, textes.filter(f => /^[+−×÷]\s/.test(lu(f)) && Math.abs(f.t[0] - milieu) < 12 && Math.abs(f.t[1] - haut) < 22));
        if (!signe || !/^[+−×÷]\s?\d/.test(lu(signe))) return;
        const op = lu(signe)[0], [k] = nombres(lu(signe));
        const rangs = Object.groupBy(textes.filter(f => /^−?\d/.test(lu(f))), f => f.t[1]);
        Object.values(rangs).forEach(rang => {
          const [g, d] = [de, a].map(x => pres(x, rang));
          if (g === d || Math.abs(g.t[0] - de) > 14 || Math.abs(d.t[0] - a) > 14) return;
          const [x, y] = [g, d].map(f => nombres(lu(f))[0] * (/^−/.test(lu(f)) ? -1 : 1));
          const attendu = {"+": x + k, "−": x - k, "×": x * k, "÷": x / k}[op];
          assert.ok([0, 1440].some(jour => Math.abs(attendu - y - jour) < 5e-3) || Math.abs(attendu + 1440 - y) < 5e-3, `${e.court} : ${lu(g)} ${lu(signe)} → ${lu(d)}`);
          sauts += 1;
          permis.push(x, y, k);
        });
      });
    };
    if (e.film) e.film.slice().reverse().forEach(({schemas}) => schemas.forEach(s => suivre(s.formes)));
    (e.film || [{schemas: e.schemas}]).forEach(({schemas}, i) => schemas.forEach(s => s.formes.filter(f => f.m).forEach(f => {
      const texte = lu(f);
      if (texte.split(/\s/).every(m => noms.includes(m))) return;
      nombres(texte).forEach(x => { lus += 1; assert.ok(dans(x) || dans(-x) || (secondes && dans(x * 60)) || dans(x / 60) || dans(x + 1440), `${e.court}, étape ${i + 1}, « ${texte} » : ${x} (${aides.map(a => a.t)})`); });
    })));
  });
  assert.ok(lus > 50000 && sauts > 1000, `${lus} nombres, ${sauts} bonds et flèches`);
});

// ------------------------------------------------------------------------
// LA RELECTURE DES ÉTAPES (24/12/2026) : un contrôle par sorte d'erreur.
const net = t => t.replace(/\s/g, " ");
const ecrits = schema => schema.formes.filter(f => f.m).map(f => net(f.m.map(m => m.vu || m.t || "").join("")));
const etapesDe = e => e.film || [{schemas: e.schemas, phrase: e.correction}];
const valeurEcrite = t => Number(t.replace(/ /g, "").replace(",", "."));

test("« % » ne suit qu'un pourcentage : celui de l'énoncé, ce qui manque pour 100, ou la réponse", () => {
  let vus = 0;
  TOUS.forEach(({h, v, e}) => {
    const {unite} = h.versions[v];
    const enonce = net(e.phrases.join(" "));
    const donnes = [...enonce.matchAll(/(\d+(?:,\d+)?) %/g)].map(m => valeurEcrite(m[1]));
    const permis = new Set([100, ...(unite === "%" ? [e.resultat] : []), ...donnes, ...donnes.flatMap(p => [100 - p, 100 + p]), 100 - donnes.reduce((a, b) => a + b, 0)]);
    etapesDe(e).forEach(({phrase, schemas}) => [net(phrase), ...schemas.flatMap(ecrits)].forEach(t => {
      for (const [, x] of t.matchAll(/(\d+(?: \d{3})*(?:,\d+)?) %/g)) { vus += 1; assert.ok([...permis].some(p => Math.abs(p - valeurEcrite(x)) < 1e-6), `${e.court} : ${t}`); }
    }));
  });
  assert.ok(vus > 1000, String(vus));
});

test("la lettre n'est pas déjà prise par l'énoncé, sauf celle de l'équation", () => {
  TOUS.forEach(({h, v, e}) => {
    if (h.versions[v].equation) return;
    const [lettre] = JSON.stringify(e.schemas).match(/𝑥|𝑦|𝑎|𝑛/u) || [];
    if (lettre) assert.ok(!e.phrases.join(" ").includes(lettre), `${e.court} : ${lettre}`);
  });
});

test("les noms d'un schéma ne citent que des nombres du tirage (ou « 1re, 2e »)", () => {
  TOUS.forEach(({h, v, e}) => [].concat(h.versions[v].aide).forEach(aide => {
    const enonce = net(e.phrases.join(" ")).match(/\d+/g) || [];
    const noms = [...(aide.noms || []), ...(aide.barres || []).map(b => b.nom)].map(String);
    const nombres = noms.map(t => (t.match(/\d+/g) || []).map(Number)).filter(l => l.length);
    const rangs = nombres.every((l, i) => l.length === 1 && l[0] === i + 1);
    if (!rangs) nombres.flat().forEach(x => assert.ok(enonce.includes(String(x)), `${e.court} : ${noms}`));
  }));
});

test("l'inconnue reste écrite jusqu'à l'avant-dernière étape, puis disparaît", () => {
  FILMS.forEach(({e}) => e.film.forEach(({schemas, phrase}, i) => {
    const la = morceaux(schemas).some(m => m.bleu && /\?|𝑥|𝑦|𝑎|𝑛/u.test(m.t));
    assert.equal(la, i < e.film.length - 1, `${e.court}, étape ${i + 1} : ${phrase}`);
  }));
});

test("les étapes à l'échelle : rien ne se recouvre, rien ne sort, deux morceaux égaux ont la même longueur", () => {
  let paires = 0;
  TOUS.forEach(({h, v, e}) => etapesDe(e).forEach(({schemas}, i) => schemas.forEach(schema => {
    const types = [].concat(h.versions[v].aide).map(a => a.t);
    const cadres = schema.formes.filter(f => f.r);
    cadres.forEach(({r: [x, , w]}) => assert.ok(x > -.5 && x + w < 360.5 && w > 4, `${e.court}, étape ${i + 1}, ${types}`));
    // (Ce qui manque, en pointillés, et ce qu'on retire, hachuré, se posent
    // exprès sur la barre.)
    const pleins = cadres.filter(f => !["tirets", "hache"].includes(f.fond)).map(f => f.r);
    pleins.forEach((a, k) => pleins.slice(k + 1).forEach(b => {
      const large = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);
      const haut = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
      assert.ok(large < 1.5 || haut < 1.5, `${e.court}, étape ${i + 1}, ${types} : ${large.toFixed()} × ${haut.toFixed()}`);
    }));
    schema.longs.forEach((a, k) => schema.longs.slice(k + 1).forEach(b => {
      paires += 1;
      if (Math.abs(a.v - b.v) < 1e-9) assert.ok(Math.abs(a.w - b.w) <= .6, `${e.court}, étape ${i + 1} : deux longueurs pour ${a.v}`);
      else assert.ok((a.v - b.v) * (a.w - b.w) >= 0 || Math.abs(a.w - b.w) <= .6, `${e.court}, étape ${i + 1} : ${a.v} et ${b.v}`);
    }));
    // Ce qu'on retire des deux côtés : le même texte, la même longueur.
    if (types[0] === "egalite") {
      const longueurs = {};
      cadres.filter(f => f.fond === "hache").forEach(({r: [x, y, w, z]}) => {
        const dedans = schema.formes.find(f => f.t && f.t[0] > x && f.t[0] < x + w && f.t[1] > y && f.t[1] < y + z);
        const texte = ecrits({formes: [dedans]})[0];
        if (longueurs[texte] !== undefined) assert.ok(Math.abs(longueurs[texte] - w) < .6, `${e.court}, étape ${i + 1} : « ${texte} »`);
        longueurs[texte] = w;
      });
    }
  })));
  assert.ok(paires > 50000, String(paires));
});

test("une fraction du tout : la barre entière, c'est le tout", () => {
  let vus = 0;
  TOUS.forEach(({h, v, e}) => {
    const [aide] = [].concat(h.versions[v].aide);
    if (aide.t !== "parties" || h.versions[v].unite !== "fraction") return;
    etapesDe(e).forEach(({schemas: [schema]}) => {
      const barre = schema.formes.filter(f => f.r).reduce((n, f) => n + f.r[2], 0);
      schema.longs.filter(z => z.v <= 1).forEach(z => { vus += 1; assert.ok(Math.abs(z.w / barre - z.v / Math.max(1, ...schema.longs.map(l => l.v))) < .01, `${e.court} : ${z.v} sur ${(z.w / barre).toFixed(3)}`); });
    });
  });
  assert.ok(vus > 300, String(vus));
});

test("un arbre : toutes les branches sont dessinées, et leur produit fait la réponse", () => {
  let vus = 0;
  SOLUTIONS.forEach(({e, aides}) => aides.forEach((aide, k) => {
    if (aide.t !== "arbre") return;
    etapesDe(e).forEach(({schemas}) => {
      const rangs = Object.values(Object.groupBy(schemas[k].formes.filter(f => f.r), f => f.r[1])).map(l => l.length);
      const ligne = ecrits(schemas[k]).pop();
      const branches = ligne.split(" = ")[0].split(" × ");
      assert.equal(rangs.length, branches.length, e.court);
      branches.forEach((b, i) => { if (/^\d+$/.test(b)) assert.equal(rangs[i], Number(b), `${e.court} : ${ligne}`); });
      vus += 1;
    });
  }));
  assert.ok(vus > 50, String(vus));
});

test("un petit calcul écrit dans le schéma est fait dans les étapes, avant d'être remplacé", () => {
  let vus = 0;
  SOLUTIONS.forEach(({e, version, aides, lettres}) => {
    if (version.unite === "fraction") return;
    const phrases = net(etapesDe(e).map(x => x.phrase).join(" "));
    const calculs = aides.flatMap(({noms, barres, ...a}) => JSON.stringify([a, (barres || []).map(({nom, ...b}) => b)]).match(/"[^"]*"/g))
      .map(x => x.slice(1, -1).replace(/^[-+*/](?=[(\w])/, "")).filter(x => /[a-z\d)][-+*/][a-z\d(]/.test(x) && !/[a-z]{2}|A|1440/.test(x));
    calculs.forEach(c => {
      const x = PB.evalue(c, lettres);
      // (Une fraction du tout s'écrit 1/2 ; un partage compte ses parts.)
      if (Math.abs(x) < 1 || e.schemas.some(s => s.regroupe)) return;
      vus += 1;
      assert.ok([x, -x].map(PB.ecrire).concat(PB.ecrireHeure(x)).map(net).some(t => phrases.includes(`= ${t}`) || phrases.includes(`soit ${t}`)), `${e.court} : ${c} = ${x} (${phrases})`);
    });
  });
  assert.ok(vus > 1000, String(vus));
});

// Chaque texte tient dans sa case, à chaque étape : « 15 h 05 − 13 h 20 »
// débordait de la sienne, « 19 h 50 » touchait « 20 h 05 » sur la droite.
// (7 : la largeur est estimée large, et une case garde de 4 à 8 de marge ;
// vérifié avec la vraie police, dans le navigateur.)
test("aucun texte ne déborde de sa case, à aucune étape", () => {
  let vus = 0;
  TOUS.forEach(({e}) => etapesDe(e).forEach(({schemas}, i) => schemas.forEach(schema => {
    vus += 1;
    schema.serres.forEach(({t, trop}) => assert.ok(trop <= 7, `${e.court}, étape ${i + 1} : « ${t} » dépasse de ${trop}`));
  })));
  assert.ok(vus > 20000);
});

// « Après une baisse de 25 %, une tente coûte 90 € » : « 100 ÷ 5 = 20, puis
// 20 × 6 = 120 » tombait juste sans jamais partir des 90 €. Chaque nombre de
// l'énoncé dont le calcul a besoin se retrouve dans les étapes. (À part : un
// pourcentage, dit par sa fraction, voir plus bas ; un ratio, compté en parts
// sur le schéma ; les heures et les durées, écrites autrement ; 1.)
test("les étapes partent des nombres de l'histoire, à chaque tirage", () => {
  const nombresDe = t => new Set((t.replace(/[\u00a0\u202f\s](?=\d{3}(?!\d))/g, "").match(/\d+(?:,\d+)?/g) || []).map(x => Number(x.replace(",", "."))));
  let vus = 0;
  TOUS.forEach(({h, v, j, e}) => {
    const version = h.versions[v];
    const phrases = (e.film || []).map(f => f.phrase).join(" ");
    if (!phrases || /regroupe tout/.test(phrases)) return;
    const dits = nombresDe(phrases);
    const texte = version.enonce.join(" ");
    const minutes = version.unite === "h" || version.unite === "heure" || version.unite === "s";
    [...version.nombres].forEach((lettre, k) => {
      const x = version.tirages[j][k];
      if (x === 1 || !new RegExp(lettre).test(version.calcul) || new RegExp(`\\{${lettre}(:|\\}[\\s\\u00a0]*%)`).test(texte) || (minutes && x >= 60)) return;
      vus += 1;
      assert.ok(dits.has(Math.abs(x)), `${e.court} : ${x} n'est dans aucune étape (${phrases})`);
    });
  });
  assert.ok(vus > 8000, String(vus));
});

test("un pourcentage connu, le tout cherché : les étapes disent la fraction et partent de la quantité", () => {
  let vus = 0;
  TOUS.forEach(({h, v, e}) => {
    const aide = h.versions[v].aide;
    if (Array.isArray(aide) || aide.t !== "pourcent" || (aide.tout !== undefined && aide.tout !== "?") || h.versions[v].direct || aide.p === "?") return;
    vus += 1;
    assert.match(e.rappel, /%, c’est \d+\/\d+ du tout\./, `${e.court} : ${e.rappel}`);
    assert.doesNotMatch(e.correction, /^100 ÷/, `${e.court} : ${e.correction}`);
  });
  assert.ok(vus >= 60, String(vus));
});
