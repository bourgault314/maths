import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

// Relecture de Codex du 23/12/2026 (le travail des élèves dans le nouveau
// « J'apprends ») : un test par défaut trouvé dans le moteur. Ceux de la page
// (dernière réponse, déconnexion, livre) se jouent dans le navigateur :
// tests/defi-calcul-lot-correctif-codex-2312-ecrans.cjs.
const require = createRequire(import.meta.url);
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const C = require("../outils/calcul_mental/defi_calcul_core.js");
const page = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
const CARTE = C.carte();
const [J0, J1] = ["2026-12-23", "2026-12-24"];
const deCle = cle => { const [module, n] = cle.split("-"); return {module, niveau: Number(n)}; };
const JUSTES = Array.from({length: 12}, () => ({juste: true, ms: 2000}));
const marquer = (p, cle, marques, aujourdhui = J0) => P.appliquerMarques(p, {...deCle(cle), marques}, {aujourdhui}).parcours;
const lues = (p, cle) => P.marquesDe(p, deCle(cle).module, deCle(cle).niveau);
const tenter = (p, cle, aujourdhui = J0) => P.appliquerTentative(p, {...deCle(cle), reponses: JUSTES}, {aujourdhui, carte: CARTE}).parcours;

const sansMarques = p => { const q = JSON.parse(JSON.stringify(P.normaliserParcours(p, {aujourdhui: J0}))); Object.values(q.modules).forEach(ligne => { delete ligne.m; }); return q; };
const dus = (p, aujourdhui) => JSON.parse(JSON.stringify(P.tirerCalculsDuJour(p, CARTE, {aujourdhui})));

test("A1 — l'étoile gagnée ne revient pas plus tôt à cause de ses marques, sur toutes les étoiles", () => {
  // (Toutes gagnées dans l'ordre de la carte ; chacune seule, comparée avec et
  // sans ses marques.)
  let vues = 0;
  let p = P.creerParcours();
  for (const cle of CARTE.ordre) {
    const avant = p;
    p = tenter(p, cle);
    const {module, niveau} = deCle(cle);
    if (!p.modules[module] || !p.modules[module].b[niveau - 1]) { p = avant; continue; }
    vues += 1;
    const marque = marquer(p, cle, {1: "ok", 2: "ok"});
    assert.deepEqual(sansMarques(marque), sansMarques(p), `${cle} : seules les marques changent`);
    for (const jour of [J1, P.ajouterJours(J0, 7)]) assert.deepEqual(dus(marque, jour), dus(p, jour), `${cle} : les calculs du ${jour}`);
    p = marque;
  }
  assert.equal(vues, CARTE.ordre.length, "toutes les étoiles sont essayées");
});

test("A2 — un ✓ d'un côté, l'étoile gagnée de l'autre : les deux restent, même face à une page de version 33", () => {
  const cle = CARTE.ordre[0];
  const coche = marquer(P.creerParcours(), cle, {1: "ok"});
  const gagnee = JSON.parse(JSON.stringify(tenter(P.creerParcours(), cle)));
  const de33 = JSON.parse(JSON.stringify(gagnee));
  de33.version = 33;
  Object.values(de33.modules).forEach(ligne => { delete ligne.m; });
  for (const autre of [gagnee, P.normaliserParcours(de33, {aujourdhui: J0})]) for (const [a, b] of [[coche, autre], [autre, coche]]) {
    const reuni = P.fusionner(a, b, {aujourdhui: J0, carte: CARTE});
    assert.equal(lues(reuni, cle)[0], "ok");
    assert.ok(reuni.modules[deCle(cle).module].b[0] > 0, "l'étoile est tenue");
  }
});

test("A2 — l'étoile perdue efface ses marques, et aucune vieille copie ne les ramène", () => {
  const cle = CARTE.ordre[0];
  const {module, niveau} = deCle(cle);
  const tenue = marquer(tenter(P.creerParcours(), cle), cle, {1: "ok", 2: "ok"});
  const jour = tenue.modules[module].e[0];
  let p = tenue;
  for (const [k, aujourdhui] of [[0, jour], [1, P.ajouterJours(jour, 1)]]) {
    p = P.appliquerRetour(p, {module, niveau, juste: false, ms: 3000, type: "P", cause: 0, deuxieme: k === 1}, {aujourdhui, carte: CARTE}).parcours;
  }
  assert.equal(p.modules[module].pe[0], 1, "perdue");
  assert.deepEqual(lues(p, cle), [null, null, null, null]);
  assert.deepEqual(lues(P.fusionner(p, tenue, {aujourdhui: jour}), cle), [null, null, null, null]);
  assert.deepEqual(lues(P.fusionner(tenue, p, {aujourdhui: jour}), cle), [null, null, null, null]);
  const refait = marquer(p, cle, {2: "ok"});
  assert.deepEqual(lues(P.fusionner(tenue, refait, {aujourdhui: jour}), cle), [null, "ok", null, null], "les nouvelles marques valent");
});

test("A2 — l'étoile perdue sur une page de version 33 restée ouverte : sa coche ne vaut plus ; simplement gagnée là-bas, elle reste", () => {
  const cle = CARTE.ordre[0];
  const {module, niveau} = deCle(cle);
  const gagnee = tenter(P.creerParcours(), cle);
  const cochee = marquer(gagnee, cle, {1: "ok"});
  const de33 = p => { const q = JSON.parse(JSON.stringify(p)); q.version = 33; Object.values(q.modules).forEach(ligne => { delete ligne.m; }); return q; };
  const jour = gagnee.modules[module].e[0];
  let p = gagnee;
  for (const [k, aujourdhui] of [[0, jour], [1, P.ajouterJours(jour, 1)]]) p = P.appliquerRetour(p, {module, niveau, juste: false, ms: 3000, type: "P", cause: 0, deuxieme: k === 1}, {aujourdhui, carte: CARTE}).parcours;
  const [perdue33, gagnee33] = [p, gagnee].map(q => P.normaliserParcours(de33(q), {aujourdhui: jour}));
  const f = (a, b) => P.fusionner(a, b, {aujourdhui: jour});
  for (const reuni of [f(cochee, perdue33), f(perdue33, cochee), f(f(cochee, perdue33), perdue33)]) assert.deepEqual(lues(reuni, cle), [null, null, null, null]);
  for (const reuni of [f(cochee, gagnee33), f(gagnee33, cochee)]) assert.equal(lues(reuni, cle)[0], "ok");
  // Refait ensuite : la case de la vieille page, relue, n'y touche plus.
  assert.equal(lues(f(marquer(f(cochee, perdue33), cle, {1: "ok"}), perdue33), cle)[0], "ok");
});

test("A3 — après des centaines de changements, une erreur reste une erreur après la réunion avec la copie d'avant", () => {
  const cle = CARTE.ordre[0];
  let p = P.creerParcours();
  for (let i = 0; i < 600; i += 1) {
    const avant = p;
    const marque = i % 2 ? "revoir" : "ok";
    p = marquer(p, cle, {1: marque, ...(i === 5 ? {3: "revoir"} : {})});
    for (const [a, b] of [[p, avant], [avant, p]]) assert.equal(lues(P.fusionner(a, b, {aujourdhui: J0}), cle)[0], marque, `au ${i}e changement`);
    assert.equal(lues(p, cle)[2], i >= 5 ? "revoir" : null, "le type d'à côté garde sa marque");
  }
});

test("N2 — un type souvent changé ici, un autre réussi là-bas : les deux restent", () => {
  const cle = "A1-3";
  let p = P.creerParcours();
  for (let i = 0; i < 61; i += 1) p = marquer(p, cle, {1: i % 2 ? "revoir" : "ok"});
  const [ici, la] = [marquer(p, cle, {1: "revoir"}), marquer(p, cle, {2: "ok"})];
  for (const [a, b] of [[ici, la], [la, ici]]) assert.deepEqual(lues(P.fusionner(a, b, {aujourdhui: J0}), cle), ["revoir", "ok", null, null]);
});

test("les marques : la réunion ne dépend ni de l'ordre ni des répétitions", () => {
  const cle = CARTE.ordre[0];
  const m = p => p.modules[deCle(cle).module].m[0];
  let graine = 7;
  const tirer = n => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine % n; };
  const copies = Array.from({length: 24}, () => {
    let p = P.creerParcours();
    for (let i = tirer(40); i > 0; i -= 1) p = marquer(p, cle, {[1 + tirer(4)]: tirer(2) ? "ok" : "revoir"});
    if (tirer(2)) p = tenter(p, cle);
    if (!p.modules[deCle(cle).module]) p = marquer(p, cle, {1: "ok"});
    if (!tirer(3)) p.modules[deCle(cle).module].m[0] = P.MARQUES.base ** 4 * (1 + tirer(3)) + tirer(1000);
    return p;
  });
  const f = (a, b) => P.fusionner(a, b, {aujourdhui: J0});
  for (let i = 0; i < 60; i += 1) {
    const [a, b, c] = [copies[tirer(24)], copies[tirer(24)], copies[tirer(24)]];
    assert.equal(m(f(a, b)), m(f(b, a)));
    assert.equal(m(f(f(a, b), c)), m(f(a, f(b, c))));
    assert.equal(m(f(f(a, b), b)), m(f(a, b)));
  }
});

test("A5 — les types réussis sur deux appareils : la leçon est faite, l'étoile vient de J'apprends", () => {
  const cle = "A1-3";
  const {module, niveau} = deCle(cle);
  let base = P.creerParcours();
  for (const k of CARTE.ordre) { if (k === cle) break; base = tenter(base, k); }
  base = P.noterLeconCommencee(base, {module, niveau}, {aujourdhui: J0});
  const reuni = P.fusionner(marquer(base, cle, {1: "appris"}), marquer(base, cle, {2: "appris"}), {aujourdhui: J0});
  assert.deepEqual(lues(reuni, cle).slice(0, 2), ["ok", "ok"]);
  const {parcours, change} = P.noterLeconFaite(reuni, {module, niveau, types: 2}, {aujourdhui: J0});
  assert.equal(change, true);
  assert.equal(P.noterLeconFaite(parcours, {module, niveau, types: 2}, {aujourdhui: J0}).change, false, "une seule fois");
  const geste = p => tenter(p, cle).gestes.at(-1);
  assert.notDeepEqual(geste(parcours), geste(reuni), "le professeur voit « gagnée après J'apprends »");
  const faite = P.appliquerSerie(base, {module, niveau, genre: "apprends", types: "faits", reponses: [{juste: true, outil: "aucun"}], causes: {}}, {aujourdhui: J0, carte: CARTE});
  assert.deepEqual(geste(parcours), geste(faite.parcours));
  // N3 — un ✓ gagné par « Je tente » ne fait pas la leçon ; le dernier raté reste.
  const rate = P.appliquerTentative(base, {module, niveau, reponses: JUSTES.map(() => ({juste: false, ms: 2000}))}, {aujourdhui: J0, carte: CARTE}).parcours;
  for (const marques of [{1: "ok", 2: "ok"}, {1: "appris", 2: "ok"}, {1: "appris", 2: "revoir"}]) {
    const tentee = P.noterLeconFaite(marquer(rate, cle, marques), {module, niveau, types: 2}, {aujourdhui: J0});
    assert.equal(tentee.change, false);
    assert.equal(tentee.parcours.modules[module].r[niveau - 1], 1);
  }
  // Jamais ouverte, ou déjà gagnée : rien.
  assert.equal(P.noterLeconFaite(P.creerParcours(), {module, niveau, types: 2}, {aujourdhui: J0}).change, false);
  assert.equal(P.noterLeconFaite(tenter(base, cle), {module, niveau, types: 2}, {aujourdhui: J0}).change, false);
});

test("N3 — un type réussi seulement à « Je tente » : le raté est repris, la leçon n'est pas dite faite, quel que soit l'ordre de la réunion", () => {
  const cle = CARTE.ordre[0];
  const etoile = deCle(cle);
  const reponses = [{juste: true, outil: "aucun"}];
  const serie = (p, types) => P.appliquerSerie(p, {...etoile, genre: "apprends", types, reponses}, {aujourdhui: J0, carte: CARTE}).parcours;
  const rate = P.appliquerTentative(P.creerParcours(), {...etoile, reponses: JUSTES.map((r, i) => ({...r, juste: i > 3}))}, {aujourdhui: J0, carte: CARTE}).parcours;
  const ligne = p => p.modules[etoile.module], k = etoile.niveau - 1;
  assert.equal(ligne(rate).r[k], 1);
  const melange = serie(marquer(rate, cle, {1: "ok", 2: "appris"}), "encore");
  assert.equal(P.typesAppris(melange, {...etoile, types: 2}), false);
  assert.equal(P.noterLeconFaite(melange, {...etoile, types: 2}, {aujourdhui: J0}).change, false);
  const revus = serie(melange, "revus");
  assert.equal(ligne(revus).r[k], 0, "« Continuer » propose « Je tente »");
  const gagne = p => tenter(p, cle).gestes.at(-1);
  assert.equal(gagne(revus) % 100, gagne(melange) % 100, "le journal du professeur : le même gain");
  // Appris pour de bon : la leçon est faite, et le gain le dit.
  const appris = marquer(melange, cle, {1: "appris"});
  assert.equal(P.typesAppris(appris, {...etoile, types: 2}), true);
  assert.notDeepEqual(gagne(serie(appris, "faits")), gagne(revus));
  assert.match(page, /typesAppris\(cle\) \? "faits" : tous \? "revus" : "encore"/);
});

test("la page : résultat et marques en une seule sauvegarde, sans le script des types non plus", () => {
  const corps = nom => { const i = page.indexOf(`function ${nom}(`); return page.slice(i, page.indexOf("\n      }\n", i)); };
  assert.equal((corps("enregistrerType").match(/sauverParcours\(\)/g) || []).length, 1);
  assert.equal((corps("rangerTentative").match(/sauverParcours\(\)/g) || []).length, 1);
  assert.doesNotMatch(corps("poserMarques"), /sauverParcours\(\)/);
  assert.match(corps("noterTypesDeTentative"), /if \(serie\.perimee \|\| !TYPES\) return;/);
  assert.match(corps("quitterSuivi"), /arreterActivite\(\);\s+state\.serie = null;/);
  assert.doesNotMatch(corps("marquerSeriePerimee"), /state\.running/);
});

test("perdue cinq fois de suite : à chaque fois ses marques s'effacent, la copie d'avant n'en ramène aucune", () => {
  const cle = CARTE.ordre[0];
  const {module, niveau} = deCle(cle);
  let p = P.creerParcours(), jour = J0;
  for (let fois = 1; fois <= 5; fois += 1) {
    const avant = p = marquer(tenter(p, cle, jour), cle, {1: "ok"}, jour);
    jour = p.modules[module].e[0];
    for (const deuxieme of [false, true]) {
      p = P.appliquerRetour(p, {module, niveau, juste: false, ms: 3000, type: "P", cause: 0, deuxieme}, {aujourdhui: jour, carte: CARTE}).parcours;
      jour = P.ajouterJours(jour, 1);
    }
    assert.equal(p.modules[module].b[0], 0, `perdue (${fois})`);
    for (const reuni of [p, P.fusionner(p, avant, {aujourdhui: jour}), P.fusionner(avant, p, {aujourdhui: jour})]) assert.deepEqual(lues(reuni, cle), [null, null, null, null], `${fois}e perte`);
  }
});

// Des milliers de suites d'actions tirées au hasard, sur deux appareils à jour
// et une page de version 33 restée ouverte sur le premier. À côté, les mêmes
// actions SANS les marques (le témoin), et l'histoire de chaque marque.
test("au hasard, deux appareils et une page d'avant : aucune étoile perdue à tort, aucune coche perdue ni inventée, les dates de retour justes", () => {
  const TOURS = Number(process.env.SUITES || 400);
  const CLES = [["A1-1", 1], ["A1-2", 2], ["A1-3", 2]];
  const copie = x => JSON.parse(JSON.stringify(x));
  // (`vu`, le jour où le module a été joué, suit aussi les marques : à part.)
  const etoilesDe = p => {
    const q = sansMarques(p);
    Object.entries(q.modules).forEach(([id, ligne]) => {
      delete ligne.vu;
      if (!Object.values(ligne).some(liste => Object.values(liste).some(Boolean))) delete q.modules[id];
    });
    return q;
  };
  const vides = {gagnees: 0, perdues: 0, lecons: 0, zeros: 0, marques: 0, vieilles: 0};
  for (let graine = 1; graine <= TOURS; graine += 1) {
    let g = graine * 2654435761 % 4294967296;
    const tirer = n => { g = (Math.imul(g ^ (g >>> 15), 2246822519) + 0x6D2B79F5) >>> 0; return ((g ^ (g >>> 13)) >>> 0) % n; };
    let jour = J0;
    const neuf = epoque => { const p = P.creerParcours(); p.epoque = epoque; return p; };
    // Une copie : le vrai parcours, le témoin, et ce qu'elle sait (évènements).
    const nouvelle = epoque => ({vrai: neuf(epoque), temoin: neuf(epoque), sait: new Set()});
    const appareils = [nouvelle(0), nouvelle(0)];
    let serveur = nouvelle(0), vieille = null, suite = [];
    const noter = (c, e) => { e.passe = new Set(c.sait); c.sait.add(e); };
    const reunir = (a, b) => {
      const [ea, eb] = [a.vrai.epoque, b.vrai.epoque];
      const f = (x, y) => P.fusionner(x, y, {aujourdhui: jour, carte: CARTE});
      return {vrai: f(a.vrai, b.vrai), temoin: f(a.temoin, b.temoin), sait: ea === eb ? new Set([...a.sait, ...b.sait]) : new Set((ea > eb ? a : b).sait)};
    };
    const jouer = (c, f) => { c.vrai = f(c.vrai); c.temoin = f(c.temoin); };
    const poser = (c, cle, marques) => {
      const [module, n] = [deCle(cle).module, deCle(cle).niveau];
      for (const [t, marque] of Object.entries(marques)) {
        const suivi = P.appliquerMarques(c.vrai, {module, niveau: n, marques: {[t]: marque}}, {aujourdhui: jour});
        if (suivi.change) { c.vrai = suivi.parcours; noter(c, {cle, t: Number(t), marque}); vides.marques += 1; }
      }
      c.temoin = P.normaliserParcours(c.temoin, {aujourdhui: jour});
    };
    const verifier = (c, quoi) => {
      const ou = `suite ${graine} : ${suite.join(", ")} (${quoi})`;
      assert.deepEqual(etoilesDe(c.vrai), etoilesDe(c.temoin), "les étoiles et les dates comme sans marques, " + ou);
      for (const [cle] of CLES) {
        const lu = lues(c.vrai, cle);
        const pertes = [...c.sait].filter(e => e.cle === cle && e.perdue);
        for (let t = 1; t <= 4; t += 1) {
          const siennes = [...c.sait].filter(e => e.cle === cle && e.t === t);
          const defait = e => siennes.some(f => f.passe.has(e)) || pertes.some(f => f.passe.has(e));
          const derniers = siennes.filter(e => !defait(e));
          if (lu[t - 1]) assert.ok(derniers.some(e => (e.marque === "revoir") === (lu[t - 1] === "revoir")), `coche inventée ${cle} type ${t}, ${ou}`);
          const sures = derniers.filter(e => pertes.every(f => e.passe.has(f)));
          if (sures.length) assert.ok(lu[t - 1], `coche perdue ${cle} type ${t}, ${ou}`);
          if (sures.length && derniers.every(e => e.marque !== "revoir")) assert.equal(lu[t - 1], "ok", `coche perdue ${cle} type ${t}, ${ou}`);
        }
      }
    };
    for (let k = 0; k < 40; k += 1) {
      const i = tirer(2), c = appareils[i];
      const [cle, types] = CLES[tirer(CLES.length)];
      const etoile = deCle(cle);
      const options = {aujourdhui: jour, carte: CARTE};
      const tentative = justes => (p => P.appliquerTentative(p, Object.assign({}, etoile, {reponses: JUSTES.map((r, x) => ({juste: x < justes, ms: 2000}))}), options).parcours);
      const perdre = d => {
        const avant = d.vrai.modules[etoile.module];
        if (!avant || !avant.b[etoile.niveau - 1]) return;
        const pe = avant.pe[etoile.niveau - 1];
        if (avant.e[etoile.niveau - 1] > jour) jour = avant.e[etoile.niveau - 1];
        for (const deuxieme of [false, true]) {
          jouer(d, p => P.appliquerRetour(p, Object.assign({}, etoile, {juste: false, ms: 3000, type: "P", cause: 0, deuxieme}), {aujourdhui: jour, carte: CARTE}).parcours);
          if (!deuxieme) jour = P.ajouterJours(jour, 1);
        }
        const apres = d.vrai.modules[etoile.module];
        if (!apres.b[etoile.niveau - 1] && (apres.pe[etoile.niveau - 1] > pe || pe === 3)) { noter(d, {cle, perdue: true}); vides.perdues += 1; }
      };
      const action = tirer(13);
      if (action < 2) { suite.push(`${i} gagne ${cle}`); jouer(c, tentative(12)); poser(c, cle, Object.fromEntries(Array.from({length: types}, (_, t) => [t + 1, "ok"]))); vides.gagnees += 1; }
      else if (action === 2) { suite.push(`${i} rate ${cle}`); jouer(c, tentative(4)); poser(c, cle, {1: "ok", [types]: "revoir"}); }
      else if (action === 3) { suite.push(`${i} arrête ${cle}`); poser(c, cle, {[1 + tirer(types)]: "ok"}); }
      else if (action === 4) { suite.push(`${i} ouvre ${cle} et quitte`); jouer(c, p => P.noterLeconCommencee(p, etoile, {aujourdhui: jour})); }
      else if (action < 7) {
        const t = 1 + tirer(types), marque = tirer(4) ? "appris" : "revoir";
        suite.push(`${i} finit ${cle} type ${t} ${marque}`);
        jouer(c, p => P.noterLeconCommencee(p, etoile, {aujourdhui: jour}));
        poser(c, cle, {[t]: marque});
      } else if (action === 7) {
        suite.push(`${i} rouvre la liste ${cle}`);
        const fait = P.noterLeconFaite(c.vrai, Object.assign({types}, etoile), {aujourdhui: jour});
        if (fait.change) {
          vides.lecons += 1;
          for (let t = 1; t <= types; t += 1) assert.ok([...c.sait].some(e => e.cle === cle && e.t === t && e.marque === "appris"), `leçon inventée, ${suite.join(", ")}`);
          const sosie = copie(c.temoin);
          sosie.modules[etoile.module].m = copie(c.vrai.modules[etoile.module].m);
          c.temoin = P.noterLeconFaite(sosie, Object.assign({types}, etoile), {aujourdhui: jour}).parcours;
          c.vrai = fait.parcours;
        }
      } else if (action === 8) { suite.push(`${i} perd ${cle}`); perdre(c); }
      else if (action === 9 && !tirer(6)) { suite.push("remise à zéro"); serveur = nouvelle(serveur.vrai.epoque + 1); vides.zeros += 1; }
      else if (action === 10 && !vieille && !tirer(3)) {
        // La page de version 33, ouverte sur l'appareil 0 : elle ignore les marques.
        suite.push("page 33 ouverte");
        const vue = copie(appareils[0].temoin);
        vue.version = 33;
        Object.values(vue.modules).forEach(ligne => { delete ligne.m; });
        const d = {vrai: P.normaliserParcours(vue, {aujourdhui: jour}), temoin: P.normaliserParcours(vue, {aujourdhui: jour}), sait: new Set(appareils[0].sait)};
        if (tirer(2)) perdre(d); else jouer(d, tentative(12));
        vieille = {};
        // (Elle n'écrit que des étoiles : relue sans marques, par la case de l'appareil.)
        const relue = copie(d.vrai);
        relue.version = 33;
        Object.values(relue.modules).forEach(ligne => { delete ligne.m; });
        d.vrai = P.normaliserParcours(relue, {aujourdhui: jour});
        appareils[0] = reunir(appareils[0], d);
        vides.vieilles += 1;
        verifier(appareils[0], "page 33 relue");
      } else { suite.push(`${i} se connecte`); serveur = reunir(serveur, c); appareils[i] = reunir(c, serveur); verifier(serveur, "serveur"); }
      if (!tirer(4)) jour = P.ajouterJours(jour, 1);
      verifier(appareils[i], "appareil " + i);
    }
    // À la fin, tout le monde se retrouve : les deux copies disent pareil.
    for (const i of [0, 1, 0]) { serveur = reunir(serveur, appareils[i]); appareils[i] = reunir(appareils[i], serveur); }
    assert.deepEqual(appareils[0].vrai.modules, appareils[1].vrai.modules, `suite ${graine}`);
    verifier(appareils[1], "fin");
  }
  for (const [quoi, combien] of Object.entries(vides)) assert.ok(combien > TOURS / 20, `${quoi} : ${combien} fois seulement`);
  if (process.env.SUITES) console.log(vides);
});
