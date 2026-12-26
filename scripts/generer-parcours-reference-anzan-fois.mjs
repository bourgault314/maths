// Le parcours de référence d'Anzan × ÷ : un parcours complet, construit PAR LE
// MOTEUR (outils/calcul_mental/anzan_fois_parcours.js), tel qu'il l'envoie au
// serveur. Il doit ressortir identique du filtre du serveur (test PHP
// « anzan-fois-suivi », _serveur/tests/lancer.php). Le « pire » remplit les
// 500 séances. Usage : node scripts/generer-parcours-reference-anzan-fois.mjs
import {createRequire} from "node:module";
import {writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const require = createRequire(import.meta.url);
const P = require("../outils/calcul_mental/anzan_fois_parcours.js");

export function parcoursComplet() {
  let id = 100001;
  let p = P.creer();
  p.epoque = 2;
  p = P.sauverReglages(p, {operation: "divise", fois: {a: 3, b: 2, calculs: 20, limite: 15}, divise: {a: 2, b: 1, calculs: 10, limite: 0}});
  const jouer = (jour, seance) => { p = P.noterSeance(p, {id: id++, ...seance}, jour); };
  const libre = (operation, a, b, calculs, limite, faits, score) => ({mode: "libre", operation, reglages: {a, b, calculs, limite}, faits, score});
  const etape = (mode, numero, faits, score) => ({mode, operation: P.etape(numero).operation, etape: numero, faits, score});
  jouer("2026-12-27", libre("fois", 2, 1, 10, 0, 10, 8));
  jouer("2026-12-27", libre("divise", 2, 1, 5, 10, 3, 2));
  [110, 120, 130, 210].forEach(n => jouer("2026-12-28", etape("grade", n, 10, 9)));
  jouer("2026-12-29", etape("entrainement", 220, 5, 4));
  jouer("2026-12-29", etape("grade", 220, 10, 7));
  jouer("2026-12-30", etape("grade", 2410, 10, 10));
  jouer("2026-12-30", etape("grade", 1420, 41, 22));
  return P.pourServeur(p);
}
export function pireParcours() {
  const p = P.creer();
  p.epoque = 1000000;
  p.reglages = {operation: "divise", fois: {a: 4, b: 4, calculs: 20, limite: 60}, divise: {a: 4, b: 4, calculs: 20, limite: 60}, rang: 1000000};
  p.fois = 2320;
  p.divise = 4620;
  for (let i = 1; i <= P.SEANCES_MAX; i += 1) p.seances[i] = ["2026-12-26", "entrainement", "divise", 0, 0, 4620, 5, 5, 5, 999000 + i, 999000 + i];
  return P.pourServeur(p);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL("../_serveur/tests/parcours-reference-anzan-fois.json", import.meta.url), `${JSON.stringify(parcoursComplet(), null, 2)}\n`);
  console.log(`Écrit. Le pire : ${JSON.stringify(pireParcours()).length} octets.`);
}
