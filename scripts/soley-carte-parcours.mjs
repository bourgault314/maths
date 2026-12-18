#!/usr/bin/env node
// La carte réduite et les identifiants figés de Solèy
// (outils/club_maths/soley/js/parcours.js), recalculés depuis levels.js.
//
//   node scripts/soley-carte-parcours.mjs            dit ce qui changerait (code 1 si quelque chose)
//   node scripts/soley-carte-parcours.mjs --ecrire   réécrit les deux blocs générés
//
// Règles (étape 1 du branchement au suivi, 18/12/2026) :
//  - un niveau déjà connu (même « monde:nom ») GARDE son identifiant ;
//  - un niveau neuf reçoit le numéro SUIVANT de son monde (après le plus grand
//    jamais donné, retirés compris) : jamais un numéro réutilisé ;
//  - un niveau disparu de levels.js garde sa ligne, marquée retirée ;
//  - un point de cours suit la même règle (« c01 », « c02 »…).
// Pour RENOMMER un niveau : changer d'abord son nom dans la carte de
// parcours.js, puis dans levels.js, puis relancer ce script — sinon il
// verrait un niveau retiré et un niveau neuf, et l'élève perdrait sa réussite.
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

const racine = new URL("../", import.meta.url);
const CHEMIN_MOTEUR = "outils/club_maths/soley/js/parcours.js";
const lire = (c) => fs.readFileSync(new URL(c, racine), "utf8").replace(/\r\n/g, "\n");

export function chargerNiveaux() {
  const ctx = vm.createContext({ localStorage: { getItem() { return null; }, setItem() {} } });
  vm.runInContext(lire("outils/club_maths/soley/js/levels.js") + "\n;this.__lv = LV; this.__w = WORLDS; this.__c = COURS;", ctx);
  return { LV: ctx.__lv, WORLDS: ctx.__w, COURS: ctx.__c };
}

// La ligne de carte d'un niveau de LV (sans identifiant ni « retiré »).
export function ligneDe(l) {
  return [l.w, l.name, l.fruits.length, l.sol.length, l.dec || "", l.defi ? 1 : 0];
}

export function calculer(moteur, { LV, COURS }) {
  const anciennes = moteur.CARTE_NIVEAUX.map((l) => l.slice());
  const parCle = new Map(anciennes.filter((l) => !l[7]).map((l) => [l[1] + ":" + l[2], l]));
  const plusGrand = new Map();
  anciennes.forEach((l) => {
    const code = l[0].slice(0, 2);
    plusGrand.set(code, Math.max(plusGrand.get(code) || 0, Number(l[0].slice(2))));
  });
  const codeDuMonde = new Map(moteur.MONDES.map((m) => [m.id, m.code]));
  const vus = new Set();
  const neufs = [];
  const lignes = LV.map((l) => {
    const cle = l.w + ":" + l.name;
    const ancienne = parCle.get(cle);
    let id;
    if (ancienne) id = ancienne[0];
    else {
      const code = codeDuMonde.get(l.w);
      if (!code) throw new Error(`Monde inconnu du moteur : ${l.w} (ajouter une ligne à MONDES, avec le rang suivant)`);
      const numero = (plusGrand.get(code) || 0) + 1;
      if (numero > 99) throw new Error(`Plus de numéros libres dans le monde ${l.w}`);
      plusGrand.set(code, numero);
      id = code + String(numero).padStart(2, "0");
      neufs.push(id + " " + cle);
    }
    vus.add(id);
    return [id, ...ligneDe(l), 0];
  });
  const retires = [];
  anciennes.forEach((l) => {
    if (vus.has(l[0])) return;
    if (!l[7]) retires.push(l[0] + " " + l[1] + ":" + l[2]);
    lignes.push([l[0], l[1], l[2], l[3], l[4], l[5], l[6], 1]);
  });
  // Les points de cours
  const coursAnciens = moteur.COURS.map((c) => c.slice());
  const coursParNom = new Map(coursAnciens.map((c) => [c[1], c[0]]));
  let coursMax = coursAnciens.reduce((m, c) => Math.max(m, Number(c[0].slice(1))), 0);
  const cours = coursAnciens.slice();
  Object.keys(COURS).forEach((nom) => {
    if (coursParNom.has(nom)) return;
    coursMax++;
    cours.push(["c" + String(coursMax).padStart(2, "0"), nom]);
    neufs.push(cours[cours.length - 1][0] + " cours " + nom);
  });
  return { lignes, cours, neufs, retires };
}

const texte = (v) => JSON.stringify(v);

export function blocCarte(lignes) {
  return lignes.map((l) => "    [" + l.map(texte).join(", ") + "]").join(",\n");
}

export function blocCours(cours) {
  return cours.map((c) => "    [" + c.map(texte).join(", ") + "]").join(",\n");
}

function remplacer(source, balise, contenu) {
  const motif = new RegExp(`(// <${balise}>[^\\n]*)[\\s\\S]*?(\\n[ ]*// </${balise}>)`);
  if (!motif.test(source)) throw new Error(`Balises <${balise}> introuvables dans ${CHEMIN_MOTEUR}`);
  return source.replace(motif, (_, debut, fin) => debut + (contenu ? "\n" + contenu : "") + fin);
}

export function sourceRegeneree(source, { lignes, cours }) {
  return remplacer(remplacer(source, "carte", blocCarte(lignes)), "cours", blocCours(cours));
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("soley-carte-parcours.mjs")) {
  const require = createRequire(import.meta.url);
  const chemin = new URL(CHEMIN_MOTEUR, racine).pathname;
  const moteur = require(chemin);
  const resultat = calculer(moteur, chargerNiveaux());
  const avant = lire(CHEMIN_MOTEUR);
  const apres = sourceRegeneree(avant, resultat);
  resultat.neufs.forEach((n) => console.log("nouvel identifiant : " + n));
  resultat.retires.forEach((n) => console.log("niveau retiré (ligne gardée) : " + n));
  if (apres === avant) {
    console.log("La carte de parcours.js est à jour.");
  } else if (process.argv.includes("--ecrire")) {
    fs.writeFileSync(chemin, apres);
    console.log("parcours.js réécrit.");
  } else {
    console.log("La carte de parcours.js n'est pas à jour : relancer avec --ecrire.");
    process.exitCode = 1;
  }
}
