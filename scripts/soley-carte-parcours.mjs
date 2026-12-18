#!/usr/bin/env node
// La carte réduite et les identifiants figés de Solèy
// (outils/club_maths/soley/js/parcours.js), recalculés depuis levels.js.
//
//   node scripts/soley-carte-parcours.mjs            dit ce qui changerait (code 1 si quelque chose)
//   node scripts/soley-carte-parcours.mjs --ecrire   réécrit les trois blocs générés
//   node scripts/soley-carte-parcours.mjs --renommer lg01 "Nouveau nom" --ecrire
//                                                    après avoir renommé le niveau dans levels.js
//
// Règles (étape 1 du branchement au suivi, 18/12/2026) :
//  - un niveau déjà connu (même « monde:nom ») GARDE son identifiant ;
//  - un niveau neuf reçoit le numéro SUIVANT de son monde (après le plus grand
//    jamais donné, retirés compris) : jamais un numéro réutilisé ;
//  - un niveau disparu de levels.js garde sa ligne, marquée retirée ;
//  - un point de cours suit la même règle (« c01 », « c02 »…).
//  - un nom déjà porté (par un niveau retiré, ou un ancien nom) ne resert
//    JAMAIS à un niveau neuf : une vieille sauvegarde lui donnerait la
//    réussite d'un autre. Le script refuse.
// Pour RENOMMER un niveau : le renommer dans levels.js, puis lancer ce script
// avec `--renommer <identifiant> "<nouveau nom>"` : la carte prend le nouveau
// nom et l'ancien entre dans ANCIENS_NOMS (une sauvegarde de l'appareil
// d'avant le renommage le retrouve). Sans `--renommer`, le script verrait un
// niveau retiré et un niveau neuf, et l'élève perdrait sa réussite.
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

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

export function calculer(moteur, { LV, COURS }, options = {}) {
  const anciennes = moteur.CARTE_NIVEAUX.map((l) => l.slice());
  const anciensNoms = (moteur.ANCIENS_NOMS || []).map((a) => a.slice());
  // Toutes les clés qui ont déjà servi, et à quel identifiant.
  const servies = new Map();
  const servir = (cle, id) => {
    if (servies.has(cle) && servies.get(cle) !== id) {
      throw new Error(`La clé « ${cle} » a servi à ${servies.get(cle)} et à ${id} : une vieille sauvegarde donnerait la réussite de l'un à l'autre`);
    }
    servies.set(cle, id);
  };
  anciennes.forEach((l) => servir(l[1] + ":" + l[2], l[0]));
  anciensNoms.forEach((a) => servir(a[1], a[0]));
  if (options.renommer) {
    const [id, nom] = options.renommer;
    const ligne = anciennes.find((l) => l[0] === id && !l[7]);
    if (!ligne) throw new Error(`--renommer : ${id} n'est pas un niveau en service`);
    const ancienne = ligne[1] + ":" + ligne[2];
    const nouvelle = ligne[1] + ":" + nom;
    if (!nom || nom === ligne[2]) throw new Error(`--renommer : il faut un nouveau nom pour ${id}`);
    // Le renommage d'abord dans levels.js, et exactement celui-là : une faute de
    // frappe ferait un niveau « retiré » et un niveau « neuf ».
    const porteurs = LV.filter((l) => l.w + ":" + l.name === nouvelle).length;
    if (porteurs !== 1) throw new Error(`--renommer : levels.js doit avoir exactement un niveau « ${nouvelle} » (il en a ${porteurs}) — renommer d'abord dans levels.js, et vérifier l'orthographe`);
    if (LV.some((l) => l.w + ":" + l.name === ancienne)) throw new Error(`--renommer : levels.js a encore « ${ancienne} »`);
    if (servies.has(nouvelle)) throw new Error(`--renommer : le nom « ${nouvelle} » a déjà servi (à ${servies.get(nouvelle)}) — en choisir un autre`);
    anciensNoms.push([id, ancienne]);
    ligne[2] = nom;
    servir(nouvelle, id);
  }
  // Les noms qui ne resserviront jamais à un niveau neuf : tout ce qui a servi.
  const pris = servies;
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
      if (pris.has(cle)) throw new Error(`Le nom « ${cle} » a déjà servi (niveau retiré ou renommé) : en choisir un autre, sinon une vieille sauvegarde donnerait à ce niveau la réussite d'un autre`);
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
  // Un renommage se fait SEUL dans son monde : avec un niveau neuf à côté, une
  // faute (« Rayon 2 » pour « Rayon 1 ») donnerait la réussite au mauvais niveau.
  if (options.renommer) {
    const monde = (anciennes.find((l) => l[0] === options.renommer[0]) || [])[1];
    const voisins = neufs.filter((n) => n.split(" ")[1].startsWith(monde + ":"));
    if (voisins.length) throw new Error(`--renommer : un renommage se fait seul dans son monde — niveau neuf en même temps : ${voisins.join(", ")}. Renommer d'abord, ajouter ensuite.`);
  }
  anciensNoms.sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1));
  return { lignes, cours, anciens: anciensNoms, neufs, retires };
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

export function sourceRegeneree(source, { lignes, cours, anciens }) {
  return remplacer(remplacer(remplacer(source, "carte", blocCarte(lignes)), "cours", blocCours(cours)), "anciens", blocCours(anciens || []));
}

// Lancé en ligne de commande (pas importé par le test) ? argv[1] peut ne pas
// être un fichier (« - » d'un import par l'entrée standard) : alors, non.
function lanceDirectement() {
  try {
    return Boolean(process.argv[1]) && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (lanceDirectement()) {
  const require = createRequire(import.meta.url);
  // fileURLToPath, pas .pathname : sous Windows, « /C:/Users/… » et les espaces encodés ne se résolvent pas.
  const chemin = fileURLToPath(new URL(CHEMIN_MOTEUR, racine));
  const moteur = require(chemin);
  const r = process.argv.indexOf("--renommer");
  const options = r >= 0 ? { renommer: [process.argv[r + 1], process.argv[r + 2]] } : {};
  const resultat = calculer(moteur, chargerNiveaux(), options);
  const avant = lire(CHEMIN_MOTEUR);
  const apres = sourceRegeneree(avant, resultat);
  resultat.neufs.forEach((n) => console.log("nouvel identifiant : " + n));
  resultat.retires.forEach((n) => console.log("niveau retiré (ligne gardée) : " + n));
  if (resultat.neufs.length && resultat.retires.length && !options.renommer) {
    console.log("Un niveau renommé ? Alors : --renommer <identifiant> \"<nouveau nom>\" (sinon l'élève perd sa réussite).");
  }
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
