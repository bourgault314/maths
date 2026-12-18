// Le moteur du parcours élève de Solèy (outils/club_maths/soley/js/parcours.js),
// étape 1 du branchement au serveur de suivi (18/12/2026) : identifiants figés,
// carte réduite, format, fusion, pont avec la sauvegarde du jeu, résumés.
// Aucune page ne le charge encore : ce test est sa seule garde.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { calculer, chargerNiveaux, sourceRegeneree } from "../scripts/soley-carte-parcours.mjs";

const require = createRequire(import.meta.url);
const racine = new URL("../", import.meta.url);
const CHEMIN = "outils/club_maths/soley/js/parcours.js";
const lire = (c) => fs.readFileSync(new URL(c, racine), "utf8").replace(/\r\n/g, "\n");
const M = require("../" + CHEMIN);
const { LV, WORLDS, COURS } = chargerNiveaux();
const lvId = (l) => l.w + ":" + l.name;

// Un hasard rejouable (graine fixe) pour les parcours tirés.
function hasard(graine) {
  let s = graine >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const JOURS = ["2026-11-02", "2026-11-30", "2026-12-01", "2026-12-15", "2026-12-17", "2026-12-18"];
function parcoursAuHasard(alea, options = {}) {
  let p = M.creer();
  const pris = (liste) => liste[Math.floor(alea() * liste.length)];
  const gestes = 5 + Math.floor(alea() * 40);
  for (let k = 0; k < gestes; k++) {
    const ligne = pris(M.CARTE_NIVEAUX);
    const jour = pris(JOURS);
    const quoi = alea();
    if (quoi < 0.45) p = M.noterOuverture(p, ligne[0], jour);
    else if (quoi < 0.8) p = M.noterVictoire(p, ligne[0], { fruits: Math.floor(alea() * 4), pieces: 1 + Math.floor(alea() * 9) }, jour);
    else if (quoi < 0.9) p = M.noterCoupDePouce(p, ligne[0], jour);
    else p = M.noterCours(p, pris(M.COURS)[1], jour);
  }
  if (options.epoque) p.epoque = options.epoque;
  return p;
}

// ------------------------------------------------------------ Identifiants et carte
test("la carte réduite est à jour avec levels.js (sinon : node scripts/soley-carte-parcours.mjs --ecrire)", () => {
  const resultat = calculer(M, { LV, WORLDS, COURS });
  assert.deepEqual(resultat.neufs, [], "niveaux ou cours sans identifiant");
  assert.deepEqual(resultat.retires, [], "niveaux disparus de levels.js");
  const source = lire(CHEMIN);
  assert.equal(sourceRegeneree(source, resultat), source);
});

test("chaque niveau de LV a un identifiant unique, bien formé, du bon monde, et l'aller-retour tient", () => {
  const ids = new Set();
  for (const l of LV) {
    const id = M.idDuNiveau(lvId(l));
    assert.ok(id, `pas d'identifiant pour ${lvId(l)}`);
    assert.ok(!ids.has(id), `identifiant en double : ${id}`);
    ids.add(id);
    assert.match(id, /^[a-z]{2}[0-9]{2}$/);
    assert.equal(M.MONDES.find((m) => m.code === id.slice(0, 2)).id, l.w);
    assert.equal(M.cleJeuDe(id), lvId(l));
    assert.equal(M.idDeCodeDernier(M.codeDernier(id)), id);
  }
  assert.equal(ids.size, LV.length);
  assert.equal(new Set(M.CARTE_NIVEAUX.map((l) => l[0])).size, M.CARTE_NIVEAUX.length, "un identifiant n'est jamais réutilisé");
});

test("la carte dit ce que dit LV : fruits, par, découverte, défi", () => {
  for (const l of LV) {
    const ligne = M.CARTE_NIVEAUX.find((c) => c[0] === M.idDuNiveau(lvId(l)));
    assert.deepEqual(ligne.slice(1), [l.w, l.name, l.fruits.length, l.sol.length, l.dec || "", l.defi ? 1 : 0, 0]);
  }
});

test("les mondes du moteur sont ceux de WORLDS, dans le même ordre, et les codes sont distincts", () => {
  const mondes = JSON.parse(JSON.stringify(WORLDS)); // LV et WORLDS viennent d'un autre contexte vm
  assert.deepEqual(M.MONDES.map((m) => m.id), mondes.map((w) => w.id));
  assert.deepEqual(M.MONDES.map((m) => m.nom), mondes.map((w) => w.label));
  assert.deepEqual(M.MONDES.map((m) => m.rang), mondes.map((_, i) => i + 1));
  assert.equal(new Set(M.MONDES.map((m) => m.code)).size, M.MONDES.length);
});

test("les points de cours ont tous un identifiant, et rien qu'un", () => {
  assert.deepEqual(M.COURS.map((c) => c[1]).sort(), Object.keys(COURS).sort());
  assert.equal(new Set(M.COURS.map((c) => c[0])).size, M.COURS.length);
  M.COURS.forEach((c) => assert.match(c[0], /^c[0-9]{2}$/));
});

test("le script donne le numéro SUIVANT à un niveau neuf et garde la ligne d'un niveau retiré", () => {
  const lv = LV.filter((l) => lvId(l) !== "lagon:Premier rayon").concat([{ w: "lagon", name: "Un niveau neuf", fruits: [[1, 1]], sol: [[0, 1, 1], [1, 2, 2]] }]);
  const r = calculer(M, { LV: lv, WORLDS, COURS: Object.assign({ neuf: {} }, COURS) });
  assert.deepEqual(r.neufs, ["lg12 lagon:Un niveau neuf", "c15 cours neuf"]);
  assert.deepEqual(r.retires, ["lg01 lagon:Premier rayon"]);
  assert.deepEqual(r.lignes.find((l) => l[0] === "lg01"), ["lg01", "lagon", "Premier rayon", 0, 1, "", 0, 1]);
  assert.deepEqual(r.lignes.find((l) => l[0] === "lg12"), ["lg12", "lagon", "Un niveau neuf", 1, 2, "", 0, 0]);
  // Relancé sur sa propre sortie, le retiré ne revient pas, et le neuf ne reprend pas lg01.
  const ctx = { CARTE_NIVEAUX: r.lignes, COURS: r.cours, MONDES: M.MONDES };
  const r2 = calculer(ctx, { LV: lv, WORLDS, COURS: Object.assign({ neuf: {} }, COURS) });
  assert.deepEqual(r2.neufs, []);
  assert.deepEqual(r2.retires, []);
});

// ------------------------------------------------------------ Format et lecture stricte
test("une donnée abîmée est nettoyée champ par champ, jamais devinée", () => {
  const p = M.normaliser({
    version: 7, epoque: -3, inconnu: "texte",
    n: {
      lg01: { r: "2026-02-31", f: "3", p: 0, o: "hier", d: "2026-12-18", e: 1.5, i: "oui", x: 1 },
      lg02: { r: "2026-12-17", f: 2, p: 4, e: 120 },
      "lagon:Premier rayon": { r: "2026-12-17" },
      zz01: { r: "2026-12-17" },
      tu99: { r: "2026-12-17", f: 1 },
      lg03: "réussi",
      lg04: {}
    },
    c: { c01: "2026-12-15", c02: true, demi: "2026-12-15", c99: "2026-12-16" },
    jours: ["2026-12-18", "pas une date", "2026-12-17", "2026-12-17"],
    journal: { victoires: [2, 5, "x", 1], nouveaux: [1] },
    dernier: 1234, ordre: 5
  });
  assert.deepEqual(p, {
    version: 1, epoque: 0,
    n: {
      lg01: { o: "2026-12-18", d: "2026-12-18" },
      lg02: { r: "2026-12-17", f: 2, p: 4, o: "2026-12-17", d: "2026-12-17" },
      // Un identifiant bien formé mais inconnu de cette version est GARDÉ
      // (un niveau ajouté depuis, vu par une page plus ancienne).
      tu99: { r: "2026-12-17", f: 1, o: "2026-12-17", d: "2026-12-17" }
    },
    c: { c01: "2026-12-15", c99: "2026-12-16" },
    jours: ["2026-12-17", "2026-12-18"],
    journal: { victoires: [1, 2], nouveaux: [0, 1] }
  });
  assert.deepEqual(M.normaliser(null), M.creer());
  assert.deepEqual(M.normaliser([1, 2]), M.creer());
  assert.deepEqual(M.normaliser("{}"), M.creer());
});

test("aucun texte ne sort du moteur vers le serveur : que des nombres, des booléens et des dates", () => {
  const alea = hasard(7);
  for (let k = 0; k < 50; k++) {
    const p = M.pourServeur(parcoursAuHasard(alea));
    const visiter = (v, chemin) => {
      if (Array.isArray(v)) return v.forEach((x, i) => visiter(x, chemin + "." + i));
      if (v && typeof v === "object") {
        return Object.keys(v).forEach((cle) => {
          assert.ok(M.CLES_SERVEUR.includes(cle) || M.motifsPhp().some((m) => new RegExp(m.slice(1, -1)).test(cle)), `clé ${chemin}.${cle}`);
          visiter(v[cle], chemin + "." + cle);
        });
      }
      if (typeof v === "string") assert.match(v, /^\d{4}-\d{2}-\d{2}$/, `texte en ${chemin}`);
      else assert.ok(typeof v === "number" || typeof v === "boolean", `valeur en ${chemin}`);
    };
    visiter(p, "");
  }
});

test("le pire parcours tient sous les plafonds du serveur (2 000 clés, 40 000 octets)", () => {
  let p = M.creer();
  for (let j = 0; j < 70; j++) {
    const jour = new Date(Date.UTC(2026, 8, 1 + j)).toISOString().slice(0, 10);
    M.CARTE_NIVEAUX.forEach((l) => { p = M.noterOuverture(p, l[0], jour); });
  }
  // Tous les niveaux ouverts des dizaines de jours, puis réussis, Coup de pouce partout,
  // tous les cours, et des niveaux à venir (identifiants libres jusqu'à 99 par monde).
  M.CARTE_NIVEAUX.forEach((l) => {
    p = M.noterCoupDePouce(p, l[0], "2026-11-09");
    p = M.noterVictoire(p, l[0], { fruits: 20, pieces: 99 }, "2026-11-09");
  });
  M.COURS.forEach((c) => { p = M.noterCours(p, c[0], "2026-11-09"); });
  const mesure = M.mesurer(p);
  assert.ok(p.jours.length === M.JOURNAL_JOURS, "60 jours gardés, pas plus");
  assert.ok(mesure.cles < 2000 && mesure.octets < 40000, JSON.stringify(mesure));
  // Marge pour les niveaux à venir : 22 niveaux par monde (198, contre 73 aujourd'hui), tous
  // pleins, tiennent encore sous les plafonds par défaut — rien à déclarer au serveur.
  const plein = M.normaliser(p);
  M.MONDES.forEach((m) => { for (let k = 1; k <= 22; k++) plein.n[m.code + String(k).padStart(2, "0")] = { r: "2026-11-09", f: 20, p: 99, o: "2026-09-01", d: "2026-11-09", e: 99, i: true }; });
  const max = M.mesurer(plein);
  assert.ok(max.cles < 2000 && max.octets < 40000, JSON.stringify(max));
});

// ------------------------------------------------------------ Fusion
test("fusion : commutative, associative, idempotente, sur des parcours tirés au hasard", () => {
  const alea = hasard(42);
  for (let k = 0; k < 200; k++) {
    const a = parcoursAuHasard(alea), b = parcoursAuHasard(alea), c = parcoursAuHasard(alea);
    const ab = M.fusionner(a, b);
    assert.deepEqual(ab, M.fusionner(b, a), "commutative");
    assert.deepEqual(M.fusionner(ab, c), M.fusionner(a, M.fusionner(b, c)), "associative");
    assert.deepEqual(M.fusionner(ab, ab), ab, "idempotente");
    assert.deepEqual(M.fusionner(ab, a), ab, "rien de neuf à recevoir d'une copie déjà connue");
    assert.ok(M.egaux(M.fusionner(a, M.creer()), a), "un parcours vide n'apporte rien");
  }
});

test("fusion niveau par niveau : r et o les plus anciens, d le plus récent, f max, p min, e max, i OU", () => {
  const a = { n: { fo03: { r: "2026-12-17", f: 1, p: 6, o: "2026-12-10", d: "2026-12-17", e: 2 } }, dernier: 403 };
  const b = { n: { fo03: { r: "2026-12-15", f: 0, p: 4, o: "2026-12-12", d: "2026-12-18", e: 3, i: true } } };
  assert.deepEqual(M.fusionner(a, b).n.fo03, { r: "2026-12-15", f: 1, p: 4, o: "2026-12-10", d: "2026-12-18", e: 3, i: true });
});

test("fusion : une époque plus haute (restauration du professeur) l'emporte en bloc", () => {
  const vieux = parcoursAuHasard(hasard(1));
  const restaure = M.normaliser(Object.assign(parcoursAuHasard(hasard(2)), { epoque: 1 }));
  assert.deepEqual(M.fusionner(vieux, restaure), restaure);
  assert.deepEqual(M.fusionner(restaure, vieux), restaure);
});

test("fusion : `dernier` suit le passage le plus récent, dans les deux sens", () => {
  let tel = M.noterOuverture(M.creer(), "lg04", "2026-12-15");
  let tablette = M.noterOuverture(M.creer(), "pi02", "2026-12-17");
  assert.equal(M.fusionner(tel, tablette).dernier, M.codeDernier("pi02"));
  assert.equal(M.fusionner(tablette, tel).dernier, M.codeDernier("pi02"));
  // L'élève reprend sur le téléphone, après la mise en commun : c'est ce niveau-là, même
  // s'il a un plus petit code et le même jour.
  tel = M.noterOuverture(M.fusionner(tel, tablette), "lg05", "2026-12-17");
  assert.equal(M.fusionner(tel, tablette).dernier, M.codeDernier("lg05"));
  assert.equal(M.fusionner(tablette, tel).dernier, M.codeDernier("lg05"));
  // Deux appareils hors ligne au même ordre : un choix fixe (le plus grand code), le même dans les deux sens.
  const x = M.noterOuverture(M.creer(), "lg02", "2026-12-17"), y = M.noterOuverture(M.creer(), "mf01", "2026-12-16");
  assert.equal(M.fusionner(x, y).dernier, M.codeDernier("mf01"));
  assert.equal(M.fusionner(y, x).dernier, M.codeDernier("mf01"));
});

test("le journal garde les 60 derniers jours, après la fusion", () => {
  let a = M.creer(), b = M.creer();
  for (let j = 0; j < 50; j++) a = M.noterOuverture(a, "lg01", new Date(Date.UTC(2026, 8, 1 + 2 * j)).toISOString().slice(0, 10));
  for (let j = 0; j < 50; j++) b = M.noterVictoire(b, "lg02", { fruits: 1, pieces: 3 }, new Date(Date.UTC(2026, 8, 2 + 2 * j)).toISOString().slice(0, 10));
  const p = M.fusionner(a, b);
  assert.equal(p.jours.length, 60);
  assert.deepEqual(p.jours, p.jours.slice().sort());
  assert.equal(p.jours[59], "2026-12-09");
  assert.equal(p.journal.victoires.length, 60);
  assert.equal(p.journal.nouveaux.reduce((s, x) => s + x, 0), p.jours.includes("2026-09-02") ? 1 : 0);
});

// ------------------------------------------------------------ Ce que le jeu note
test("un niveau joué trois jours sans réussite compte 3 jours d'essai ; la réussite arrête le compte", () => {
  let p = M.creer();
  p = M.noterOuverture(p, "fo03", "2026-12-15");
  p = M.noterOuverture(p, "fo03", "2026-12-15");
  p = M.noterOuverture(p, "fo03", "2026-12-16");
  p = M.noterOuverture(p, "fo03", "2026-12-17");
  assert.equal(p.n.fo03.e, 3);
  p = M.noterVictoire(p, "fo03", { fruits: 1, pieces: 7 }, "2026-12-17");
  p = M.noterOuverture(p, "fo03", "2026-12-18");
  assert.deepEqual(p.n.fo03, { r: "2026-12-17", f: 1, p: 7, o: "2026-12-15", d: "2026-12-18", e: 3 });
  assert.deepEqual(p.journal, { victoires: [0, 0, 1, 0], nouveaux: [0, 0, 1, 0] });
  // Un meilleur score se garde, un moins bon ne fait rien reculer.
  p = M.noterVictoire(p, "fo03", { fruits: 0, pieces: 9 }, "2026-12-18");
  p = M.noterVictoire(p, "fo03", { fruits: 2, pieces: 5 }, "2026-12-18");
  assert.deepEqual([p.n.fo03.r, p.n.fo03.f, p.n.fo03.p], ["2026-12-17", 2, 5]);
  assert.deepEqual(p.journal, { victoires: [0, 0, 1, 2], nouveaux: [0, 0, 1, 0] });
  assert.equal(p.dernier, 403);
});

test("Coup de pouce et cours : notés une fois, jour le plus ancien", () => {
  let p = M.noterCoupDePouce(M.creer(), "lg04", "2026-12-18");
  assert.deepEqual(p.n.lg04, { o: "2026-12-18", d: "2026-12-18", i: true });
  p = M.noterCours(p, "demi", "2026-12-18");
  p = M.noterCours(p, "c01", "2026-12-17");
  p = M.noterCours(p, "inconnu", "2026-12-17");
  assert.deepEqual(p.c, { c01: "2026-12-17" });
  // Un geste sans jour valide ou sur un niveau mal formé ne fait rien.
  assert.deepEqual(M.noterOuverture(p, "lagon:Premier rayon", "2026-12-18"), p);
  assert.deepEqual(M.noterOuverture(p, "lg01", "18/12/2026"), p);
});

// ------------------------------------------------------------ Le pont avec le jeu
function contexteJeu(save) {
  const ctx = vm.createContext({
    localStorage: { getItem: (k) => (k === "soley-save-v5" ? JSON.stringify(save) : null), setItem() {} }
  });
  for (const f of ["levels.js", "engine.js"]) vm.runInContext(lire("outils/club_maths/soley/js/" + f), ctx);
  return ctx;
}

test("sauvegarde du jeu → parcours → sauvegarde : rien ne se perd", () => {
  const save = { done: {}, fruits: {}, pieces: {}, cours: { demi: true, tiers: true } };
  LV.forEach((l, i) => {
    if (i % 3) return;
    save.done[lvId(l)] = true;
    save.fruits[lvId(l)] = l.fruits.length;
    save.pieces[lvId(l)] = l.sol.length + (i % 2);
  });
  const p = M.depuisSauvegarde(save, "2026-12-18");
  assert.deepEqual(M.versSauvegarde(p), save);
  assert.equal(p.journal.nouveaux[0], Object.keys(save.done).length);
  // Une sauvegarde bricolée (comptes en texte, niveau inconnu) n'entre pas telle quelle.
  const sale = M.depuisSauvegarde({ done: { "lagon:Premier rayon": true, "lagon:Inventé": true, "lagon:Moitié-moitié": "oui" }, fruits: { "lagon:Premier rayon": "<b>" } }, "2026-12-18");
  assert.deepEqual(sale.n, { lg01: { r: "2026-12-18", o: "2026-12-18", d: "2026-12-18" } });
});

test("les petits soleils du moteur sont ceux du jeu (etoiles(i) d'engine.js), niveau par niveau", () => {
  const alea = hasard(99);
  for (let k = 0; k < 8; k++) {
    const p = parcoursAuHasard(alea);
    const ctx = contexteJeu(M.versSauvegarde(p));
    LV.forEach((l, i) => {
      assert.equal(M.soleils(p, M.idDuNiveau(lvId(l))), vm.runInContext(`etoiles(${i})`, ctx), lvId(l));
    });
  }
});

// ------------------------------------------------------------ Résumés
test("« Bloque sur » : le niveau non réussi le plus récent, joué deux jours ou avec le Coup de pouce", () => {
  let p = M.creer();
  assert.equal(M.bloqueSur(p), null);
  p = M.noterOuverture(p, "lg04", "2026-12-15");
  assert.equal(M.bloqueSur(p), null, "un seul jour : pas encore bloqué");
  p = M.noterOuverture(p, "lg04", "2026-12-16");
  assert.equal(M.bloqueSur(p).id, "lg04");
  assert.equal(M.bloqueSur(p).jours, 2);
  p = M.noterCoupDePouce(M.noterOuverture(p, "pi03", "2026-12-17"), "pi03", "2026-12-17");
  const b = M.bloqueSur(p);
  assert.deepEqual([b.id, b.nom, b.nomMonde, b.place, b.coupDePouce], ["pi03", M.CARTE_NIVEAUX.find((l) => l[0] === "pi03")[2], "Les pitons", 3, true]);
  p = M.noterVictoire(p, "pi03", { fruits: 0, pieces: 5 }, "2026-12-18");
  assert.equal(M.bloqueSur(p).id, "lg04");
});

test("résumés : rien tant qu'aucune réussite, puis « N niveaux réussis sur M » comptés sur les mondes ouverts", () => {
  let p = M.noterOuverture(M.creer(), "lg01", "2026-12-18");
  assert.deepEqual(M.resumeTuile(p), { vide: true, lignes: [] });
  p = M.noterVictoire(p, "lg01", { fruits: 0, pieces: 1 }, "2026-12-18");
  p = M.noterVictoire(p, "cn01", { fruits: 1, pieces: 5 }, "2026-12-18");
  const toutes = M.resumeTuile(p);
  assert.equal(toutes.total, 73);
  assert.deepEqual(toutes.lignes, ["2 niveaux réussis sur 73", "6 ☀"]);
  assert.equal(toutes.reprendre.id, "cn01");
  const lagon = M.resumeTuile(p, { mondes: ["lagon"] });
  assert.deepEqual(lagon.lignes, ["1 niveau réussi sur 11", "3 ☀"]);
  const prof = M.resumeProf(p, { mondes: ["lagon", "canne"] });
  assert.equal(prof.reussis, 2);
  assert.equal(prof.mondes.length, 2);
  assert.equal(prof.mondes[0].niveaux.length, 11);
  assert.equal(prof.dernierReussi.id, "cn01");
  assert.equal(prof.derniereActivite, "2026-12-18");
});

// ------------------------------------------------------------ Le motif du serveur
test("les motifs PHP acceptent tous les identifiants et refusent le reste (preg_match du vrai PHP si présent)", (t) => {
  const motifs = M.motifsPhp();
  const bons = M.CARTE_NIVEAUX.map((l) => l[0]).concat(M.COURS.map((c) => c[0]));
  const mauvais = ["lagon:Premier rayon", "lg1", "lg001", "LG01", "zz01", "c1", "c001", "demi", "lg01 ", "n", "r"];
  const accepte = (cle) => motifs.some((m) => new RegExp(m.slice(1, -1)).test(cle));
  bons.forEach((cle) => assert.ok(accepte(cle), cle));
  mauvais.forEach((cle) => assert.ok(!accepte(cle), cle));
  let php = null;
  try { php = execFileSync("php", ["-r", "echo 1;"], { encoding: "utf8" }); } catch { php = null; }
  if (php !== "1") return t.skip("PHP absent");
  const code = `$m=json_decode($argv[1]);$b=json_decode($argv[2]);$x=json_decode($argv[3]);
    foreach($b as $c){$ok=false;foreach($m as $r)if(preg_match($r,$c)===1)$ok=true;if(!$ok){echo "refuse $c";exit(1);}}
    foreach($x as $c){foreach($m as $r)if(preg_match($r,$c)===1){echo "accepte $c";exit(1);}}
    echo "ok";`;
  assert.equal(execFileSync("php", ["-r", code, JSON.stringify(motifs), JSON.stringify(bons), JSON.stringify(mauvais)], { encoding: "utf8" }), "ok");
});

test("aucune page ne charge encore le moteur (étape 1 : invisible)", () => {
  for (const page of ["outils/club_maths/soley.html", "outils/club_maths/soley-atelier.html", "outils/club_maths/soley-atelier-eleve.html"]) {
    assert.ok(!lire(page).includes("parcours.js"), page);
  }
});
