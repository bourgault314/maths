#!/usr/bin/env node
/*
 * Jouer une part des tests en CI (lot « vérifications en seize parts », 23/12/2026).
 *
 *   node scripts/jouer-tests.mjs --part 3/16 [fichiers…]    joue la part 3 sur 16 (sans fichier : tous)
 *   node scripts/jouer-tests.mjs --plan 16[fichiers…]      montre la répartition, sans rien jouer
 *   node scripts/jouer-tests.mjs --noter journal.txt…      relit les durées écrites dans les journaux
 *                                                          de la CI et met à jour tests-durees.json
 *
 * Pourquoi pas « node --test --test-shard » : il donne un fichier sur n à chaque machine sans
 * regarder les durées (une machine finissait en 11 min, une autre en 46), et ne sait pas couper
 * un fichier. Ici :
 *   - un fichier qui appelle « morceaux(n) » (tests/morceaux.cjs) devient n unités, lancées chacune
 *     avec TESTS_MORCEAU=k/n ; les autres fichiers sont une seule unité ;
 *   - les unités vont, de la plus longue à la plus courte, à la file la moins chargée, d'après les
 *     durées de scripts/tests-durees.json. Un fichier qui n'y est pas est joué comme les autres :
 *     une durée fausse déséquilibre les machines, elle ne fait JAMAIS sauter un test.
 *
 * Chaque unité est un « node --test <fichier> » ordinaire. Gardé par tests/jouer-tests.test.mjs.
 */

import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { estFichierDeTest, listerDepot, RACINE } from "./tests-cibles.mjs";

export const FILES_PAR_MACHINE = 4; // quatre processeurs : quatre unités à la fois
const DUREES = join(RACINE, "scripts/tests-durees.json");
const DUREE_INCONNUE = 5; // secondes : tests-durees.json ne garde que les unités de 10 s et plus
const A_NOTER = 10;

/* En combien de morceaux ce fichier se coupe (1 : il ne se coupe pas). */
export function nombreDeMorceaux(source) {
  const m = /\brequire\("\.\/morceaux\.cjs"\)\.morceaux\((\d+)\)/.exec(source);
  return m ? Number(m[1]) : 1;
}

/* Les unités à jouer : { fichier, morceau: "k/n" ou null, nom }. */
export function unites(fichiers, lecture = (f) => readFileSync(join(RACINE, f), "utf8")) {
  return [...new Set(fichiers)].sort().flatMap((fichier) => {
    const n = nombreDeMorceaux(lecture(fichier));
    if (n === 1) return [{ fichier, morceau: null, nom: fichier }];
    return Array.from({ length: n }, (_, i) => ({ fichier, morceau: `${i + 1}/${n}`, nom: `${fichier} ${i + 1}/${n}` }));
  });
}

/* La répartition : un tableau de n parts, chacune de la plus longue unité à la plus courte. */
export function repartir(liste, n, durees = {}) {
  const duree = (u) => (Number(durees[u.nom]) > 0 ? Number(durees[u.nom]) : DUREE_INCONNUE);
  const files = Array.from({ length: n * FILES_PAR_MACHINE }, (_, i) => ({ part: i % n, charge: 0 }));
  const parts = Array.from({ length: n }, () => []);
  const triee = [...liste].sort((a, b) => duree(b) - duree(a) || (a.nom < b.nom ? -1 : 1));
  for (const u of triee) {
    const file = files.reduce((m, f) => (f.charge < m.charge ? f : m));
    file.charge += duree(u);
    parts[file.part].push(u);
  }
  return parts;
}

export function lireDurees() {
  return existsSync(DUREES) ? JSON.parse(readFileSync(DUREES, "utf8")) : {};
}

function jouerUne(unite) {
  return new Promise((fini) => {
    const debut = Date.now();
    const env = { ...process.env };
    delete env.TESTS_MORCEAU;
    delete env.NODE_TEST_CONTEXT; // lancé depuis un test, « node --test » ne jouerait rien
    if (unite.morceau) env.TESTS_MORCEAU = unite.morceau;
    const enfant = spawn(process.execPath, ["--test", "--test-reporter=tap", unite.fichier], { cwd: RACINE, env });
    const sorties = [];
    enfant.stdout.on("data", (d) => sorties.push(d));
    enfant.stderr.on("data", (d) => sorties.push(d));
    const rendre = (code) => {
      const texte = Buffer.concat(sorties).toString("utf8");
      const compte = (mot) => Number(new RegExp(`^# ${mot} (\\d+)$`, "m").exec(texte)?.[1] ?? NaN);
      const r = { unite, texte, secondes: (Date.now() - debut) / 1000, tests: compte("tests"), sautes: compte("skipped") };
      // Vert seulement si node le dit ET s'il a vraiment joué quelque chose.
      r.vert = code === 0 && r.tests >= 1 && compte("fail") === 0 && compte("cancelled") === 0;
      fini(r);
    };
    enfant.on("error", (e) => { sorties.push(Buffer.from(String(e))); rendre(1); });
    enfant.on("close", rendre);
  });
}

/* Joue des unités, quatre à la fois ; rend le code de sortie. */
export async function jouer(aJouer, ecrire = (t) => process.stdout.write(`${t}\n`)) {
  const attente = [...aJouer];
  const faits = [];
  const montrer = (r) => {
    ecrire(`::group::${r.vert ? "✓" : "✗ ROUGE"} ${r.unite.nom} — ${r.tests} tests, ${r.secondes.toFixed(1)} s`);
    ecrire(r.texte);
    ecrire("::endgroup::");
  };
  await Promise.all(Array.from({ length: FILES_PAR_MACHINE }, async () => {
    while (attente.length) {
      const r = await jouerUne(attente.shift());
      faits.push(r);
      montrer(r);
    }
  }));
  for (const r of [...faits].sort((a, b) => b.secondes - a.secondes)) ecrire(`DUREE ${r.secondes.toFixed(1)} ${r.unite.nom}`);
  const rouges = faits.filter((r) => !r.vert);
  // Les rouges une seconde fois, tout en bas du journal, là où on regarde d'abord.
  for (const r of rouges) ecrire(`\n✗ ROUGE : ${r.unite.nom}\n${r.texte}`);
  const total = (cle) => faits.reduce((s, r) => s + (r[cle] || 0), 0);
  ecrire(`${faits.length} unités jouées sur ${aJouer.length}, ${total("tests")} tests, ${total("sautes")} sautés, ${rouges.length} unités rouges`);
  return rouges.length === 0 && faits.length === aJouer.length ? 0 : 1;
}

function noter(journaux) {
  const durees = {};
  for (const journal of journaux) {
    for (const [, s, nom] of readFileSync(journal, "utf8").matchAll(/(?:^|Z )DUREE ([\d.]+) (\S+(?: \d+\/\d+)?)\r?$/gm)) {
      if (Number(s) >= A_NOTER) durees[nom] = Math.max(durees[nom] || 0, Math.round(Number(s)));
    }
  }
  if (!Object.keys(durees).length) throw new Error("aucune ligne « DUREE » dans ces journaux");
  const rangees = Object.fromEntries(Object.entries(durees).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)));
  writeFileSync(DUREES, `${JSON.stringify(rangees, null, 2)}\n`);
  console.log(`${Object.keys(rangees).length} durées notées`);
}

async function principal([mode, valeur, ...reste]) {
  if (mode === "--noter") return noter([valeur, ...reste]);
  const fichiers = reste.length ? reste : listerDepot().filter(estFichierDeTest);
  if (mode === "--plan" && Number(valeur) >= 1) {
    const durees = lireDurees();
    repartir(unites(fichiers), Number(valeur), durees).forEach((part, i) => {
      const charge = part.reduce((s, u) => s + (durees[u.nom] || DUREE_INCONNUE), 0);
      console.log(`part ${i + 1} : ${part.length} unités, ${(charge / 60).toFixed(1)} min de calcul\n${part.map((u) => `  ${u.nom}`).join("\n")}`);
    });
    return;
  }
  const m = mode === "--part" && /^(\d+)\/(\d+)$/.exec(valeur || "");
  if (!m || Number(m[1]) < 1 || Number(m[1]) > Number(m[2])) throw new Error("usage : --part k/n [fichiers…] | --plan n [fichiers…] | --noter journal…");
  const part = repartir(unites(fichiers), Number(m[2]), lireDurees())[Number(m[1]) - 1];
  console.log(`part ${valeur} : ${part.length} unités\n${part.map((u) => `  ${u.nom}`).join("\n")}`);
  process.exitCode = await jouer(part);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await principal(process.argv.slice(2));
