// Assemble les étoiles « Problèmes » de Défi calcul : un fichier JSON par
// étoile (etoile-1.json, etoile-7.json…) → outils/calcul_mental/
// defi_calcul_enonces.js, le seul fichier d'énoncés que lisent la page et le
// tableau du professeur.
//   node scripts/integrer-problemes.mjs dossier/etoile-1.json dossier/etoile-7.json
// Une étoile donnée remplace la même étoile déjà dans le fichier ; les autres
// restent. Rien n'est écrit si un énoncé est mal formé.
import {readFileSync, writeFileSync, existsSync} from "node:fs";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import path from "node:path";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SORTIE = path.join(RACINE, "outils/calcul_mental/defi_calcul_enonces.js");
const require = createRequire(import.meta.url);

const etoiles = new Map(existsSync(SORTIE) ? require(SORTIE).ETOILES.map(e => [e.etoile, e]) : []);
for (const fichier of process.argv.slice(2)) {
  const e = JSON.parse(readFileSync(fichier, "utf8"));
  if (!Number.isInteger(e.etoile) || !Array.isArray(e.types)) throw new Error(`${fichier} : pas une étoile`);
  const numeros = new Set();
  e.types.forEach((t, k) => {
    if (t.histoires.length < 16) throw new Error(`${fichier}, type ${k + 1} : ${t.histoires.length} histoires, il en faut 16 au moins`);
    t.histoires.forEach((h, i) => {
      // (Au-delà de la 16e, les histoires ajoutées suivent toutes les autres.)
      const place = i < 16 ? h.n === e.etoile * 100 + 16 * k + i + 1 : h.n > e.etoile * 100 + 16 * e.types.length && h.n < e.etoile * 100 + 100;
      if (!place || numeros.has(h.n)) throw new Error(`${fichier} : l'histoire ${h.n} n'est pas à sa place`);
      numeros.add(h.n);
      if (h.versions.length !== 2 || h.versions.some(v => v.tirages.length !== 5)) throw new Error(`${fichier}, histoire ${h.n} : deux versions, cinq jeux de nombres`);
    });
  });
  etoiles.set(e.etoile, e);
}
const liste = [...etoiles.values()].sort((a, b) => a.etoile - b.etoile);
// Une histoire par ligne : une correction se lit dans le « diff ».
const corps = liste.map(e => `{etoile: ${e.etoile}, classe: ${JSON.stringify(e.classe)}, nom: ${JSON.stringify(e.nom)}, types: [\n${
  e.types.map(t => `{nom: ${JSON.stringify(t.nom)}, histoires: [\n${t.histoires.map(h => JSON.stringify(h)).join(",\n")}\n]}`).join(",\n")}\n]}`).join(",\n");
writeFileSync(SORTIE, `// Défi calcul — les énoncés des petits problèmes (étoiles « Problèmes »).
// FICHIER FABRIQUÉ par scripts/integrer-problemes.mjs : ne pas le corriger à
// la main. Le format est décrit dans defi_calcul_problemes.js.
// Une fois en ligne, une histoire garde son numéro, ses deux versions et la
// place de ses jeux de nombres (le carnet des erreurs garde « P101;1;3 »).
(function initEnonces(root, api) {
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHSGO_DEFI_CALCUL_ENONCES = api;
})(typeof globalThis !== "undefined" ? globalThis : this, {ETOILES: [
${corps}
]});
`);
console.log(`${liste.length} étoiles, ${liste.reduce((n, e) => n + 2 * e.types.flatMap(t => t.histoires).length, 0)} énoncés → ${path.relative(RACINE, SORTIE)}`);
