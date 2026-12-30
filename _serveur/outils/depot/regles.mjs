// Les règles du dépôt automatique du serveur de suivi : ce qui part, ce qui ne
// part jamais, et quand on s'arrête. Aucune connexion ici : tout se teste sans
// serveur (tests/depot-serveur.test.mjs). Le mode d'emploi est dans
// _serveur/EXPLOITATION.md, « Déposer sans FTP ».

import { createHash } from 'node:crypto';

export const sha256 = (contenu) => createHash('sha256').update(contenu).digest('hex');

// Jamais envoyés, jamais effacés, jamais lus, même si un manifeste les nommait.
const INTERDITS = [
  /^config/i, /(^|\/)\.user\.ini$/i, /(^|\/)\.ovhconfig$/i, /(^|\/)\.env/i,
  /^(installer|migrer|secours|sauvegarde)\.php$/i, /\.(sql|csv|zip|bak|log)$/i,
];
// Au manifeste, mais retiré du serveur entre deux usages (EXPLOITATION.md).
const LAISSES = new Set(['verifier.php']);

// Un lot qui touche l'un de ces fichiers demande un geste à la main (base de
// données, réglages secrets) : le dépôt automatique le refuse.
export const A_LA_MAIN = ['migrer.php', 'config.exemple.php'];

export function cheminPermis(chemin) {
  return /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(chemin)
    && !chemin.split('/').some((m) => m === '.' || m === '..')
    && !chemin.startsWith('-')
    && !INTERDITS.some((r) => r.test(chemin));
}

// Lit un fichier VERSION et refuse tout ce qui n'est pas entier et cohérent.
export function lireManifeste(texte) {
  const lot = /^lot (.+)$/m.exec(texte)?.[1]?.trim();
  const nombre = Number(/^fichiers (\d+)$/m.exec(texte)?.[1]);
  const empreinte = /^manifeste ([0-9a-f]{64})$/m.exec(texte)?.[1];
  const lignes = texte.split('\n').filter((l) => /^[0-9a-f]{64} {2}\S/.test(l));
  if (!lot || !empreinte || !nombre) throw new Error('VERSION illisible');
  if (lignes.length !== nombre) throw new Error(`VERSION tronqué : ${lignes.length} lignes sur ${nombre}`);
  if (sha256(lignes.join('\n') + '\n') !== empreinte) throw new Error('VERSION abîmé : son empreinte ne correspond pas');
  const fichiers = new Map();
  for (const ligne of lignes) {
    const chemin = ligne.slice(66);
    if (!cheminPermis(chemin)) throw new Error(`chemin refusé dans VERSION : ${chemin}`);
    if (fichiers.has(chemin)) throw new Error(`chemin en double dans VERSION : ${chemin}`);
    fichiers.set(chemin, ligne.slice(0, 64));
  }
  return { lot, empreinte, fichiers, texte };
}

// Tous les chemins à lire en ligne : ceux de tous les manifestes connus.
export function cheminsALire(manifestes) {
  return [...new Set(manifestes.flatMap((m) => [...m.fichiers.keys()]))]
    .filter((c) => !LAISSES.has(c)).sort();
}

// `cible` : le manifeste voulu. `connus` : les manifestes qu'on a le droit de
// trouver en ligne (main, et les états de la pull request). `enLigne` : chemin
// -> empreinte lue, ou null si absent. `versionEnLigne` : le texte de VERSION.
export function planifier({ cible, connus, enLigne, versionEnLigne }) {
  const depart = connus.find((m) => m.texte === versionEnLigne);
  if (!depart) {
    const lot = /^lot (.+)$/m.exec(versionEnLigne || '')?.[1]?.trim() || 'inconnu';
    throw new Error(`le serveur porte un autre lot (« ${lot} »), déposé mais pas encore dans main. Rien n'a été touché.`);
  }
  const envoyer = [];
  const retirer = [];
  const ecarts = [];
  for (const chemin of cheminsALire([...connus, cible])) {
    const lu = enLigne.get(chemin) ?? null;
    const permis = new Set([...connus, cible].map((m) => m.fichiers.get(chemin) ?? null));
    if (!permis.has(lu)) { ecarts.push(`${chemin} (${lu ? 'différent' : 'absent'})`); continue; }
    const voulu = cible.fichiers.get(chemin) ?? null;
    if (lu === voulu) continue;
    (voulu ? envoyer : retirer).push(chemin);
  }
  if (ecarts.length) {
    throw new Error(`en ligne, ${ecarts.length} fichier(s) ne correspondent à aucune version connue : ${ecarts.join(', ')}. Rien n'a été touché.`);
  }
  envoyer.sort((a, b) => rang(a) - rang(b) || (a < b ? -1 : 1));
  return { depart, envoyer, retirer, version: versionEnLigne !== cible.texte };
}

// Les bibliothèques d'abord, puis les API, puis les pages ; VERSION à la fin.
const rang = (c) => (c.startsWith('lib/') ? 0 : c.startsWith('api/') ? 1 : /\.php$|\.htaccess$/.test(c) ? 3 : 2);
