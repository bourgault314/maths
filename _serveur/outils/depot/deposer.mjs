// Dépôt automatique du serveur de suivi, lancé par .github/workflows/deposer-serveur.yml.
//
//   node _serveur/outils/depot/deposer.mjs preparer   (sans mot de passe)
//   node _serveur/outils/depot/deposer.mjs executer   (après l'accord de Gwenaël)
//
// ACTION : lire (compare, n'écrit rien) | essai (un petit fichier, puis l'enlève)
//        | deposer (le lot de la pull request) | revenir (remet la version de main)
//
// Le programme vient toujours de main. La pull request n'est lue que comme des
// données (git show) : rien de ce qu'elle contient n'est exécuté ici.

import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sha256, lireManifeste, cheminsALire, planifier, A_LA_MAIN } from './regles.mjs';
import { Sftp } from './sftp.mjs';

const PUBLIC = '_serveur/public';
const COCHES = ['verifications', 'serveur (SQLite)', 'serveur (MySQL)'];
const env = process.env;
const git = (...a) => execFileSync('git', a, { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
const texte = (...a) => git(...a).toString('utf8').trim();
const contenu = (sha, chemin) => git('show', `${sha}:${PUBLIC}/${chemin}`);

function dire(ligne = '') {
  console.log(ligne);
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, ligne + '\n');
}

// Le manifeste d'un commit, comparé aux vrais fichiers de ce commit.
export function manifesteDe(sha) {
  const m = lireManifeste(contenu(sha, 'VERSION').toString('utf8'));
  const reguliers = new Set();
  for (const l of git('ls-tree', '-r', '-z', sha, `${PUBLIC}/`).toString('utf8').split('\0').filter(Boolean)) {
    const [infos, chemin] = l.split('\t');
    if (/^100(644|755) blob /.test(infos)) reguliers.add(chemin.slice(PUBLIC.length + 1));
  }
  for (const c of m.fichiers.keys()) if (!reguliers.has(c)) throw new Error(`${c} est au manifeste mais pas dans le commit ${sha.slice(0, 8)}`);
  return { ...m, sha };
}

export function verifierContenus(m, chemins) {
  return chemins.map((c) => {
    const b = contenu(m.sha, c);
    if (sha256(b) !== m.fichiers.get(c)) throw new Error(`${c} ne correspond pas au manifeste de son commit`);
    return [c, b];
  });
}

async function github(chemin) {
  const r = await fetch(`https://api.github.com/repos/${env.GITHUB_REPOSITORY}/${chemin}`, {
    headers: { authorization: `Bearer ${env.GH_TOKEN}`, accept: 'application/vnd.github+json' },
  });
  if (!r.ok) throw new Error(`GitHub a répondu ${r.status} pour ${chemin}`);
  return r.json();
}

// Rend { main, tete, connus } après tous les contrôles qui ne demandent pas le serveur.
async function controler(action, numero) {
  git('fetch', '-q', 'origin', '+refs/heads/main:refs/depot/main');
  const main = manifesteDe(texte('rev-parse', 'refs/depot/main'));
  if (action === 'lire' || action === 'essai') return { main, connus: [main], cible: main };

  if (!/^[1-9]\d{0,6}$/.test(numero || '')) throw new Error('il faut le numéro de la pull request');
  const pr = await github(`pulls/${numero}`);
  if (pr.state !== 'open') throw new Error(`la pull request ${numero} n'est pas ouverte`);
  if (pr.base.ref !== 'main' || pr.head.repo?.full_name !== env.GITHUB_REPOSITORY) throw new Error('la pull request doit venir de ce dépôt et viser main');
  git('fetch', '-q', 'origin', `+refs/pull/${numero}/head:refs/depot/pr`);
  const sha = texte('rev-parse', 'refs/depot/pr');
  if (sha !== pr.head.sha) throw new Error('la pull request vient de changer : relance');
  const base = texte('merge-base', main.sha, sha);
  const arbre = (s) => texte('rev-parse', `${s}:${PUBLIC}`);
  const tete = manifesteDe(sha);

  // Les états du serveur que cette pull request a connus (un lot redéposé après correction).
  const connus = [main, tete];
  for (const s of texte('rev-list', `${base}..${sha}`, '--', `${PUBLIC}/VERSION`).split('\n').filter(Boolean)) {
    try { const m = manifesteDe(s); if (!connus.some((k) => k.texte === m.texte)) connus.push(m); } catch { /* état intermédiaire incomplet : jamais accepté en ligne */ }
  }
  if (action === 'revenir') return { main, tete, connus, cible: main };

  if (arbre(base) !== arbre(main.sha)) throw new Error('le serveur a changé dans main depuis cette branche : il faut d\'abord la recaler');
  const gestes = texte('diff', '--name-only', base, sha, '--', ...A_LA_MAIN.map((f) => `${PUBLIC}/${f}`));
  if (gestes) throw new Error(`ce lot demande un geste à la main (${gestes.replaceAll('\n', ', ')}) : dépôt habituel`);
  if (tete.texte === main.texte) throw new Error('cette pull request ne change rien au serveur');
  for (const nom of COCHES) {
    const { check_runs: passages } = await github(`commits/${sha}/check-runs?per_page=100&filter=latest&check_name=${encodeURIComponent(nom)}`);
    const siens = passages.filter((p) => p.name === nom && p.app?.slug === 'github-actions');
    if (!siens.length || siens.some((p) => p.conclusion !== 'success')) throw new Error(`la coche « ${nom} » n'est pas verte`);
  }
  return { main, tete, connus, cible: tete };
}

// Le site répond-il comme il faut ? Rend la liste des défauts.
export async function verifierSite(adresse) {
  const attendus = [['/', 200], ['/prof/', 200], ['/infos.php', 200], ['/config.php', 403], ['/VERSION', 403]];
  const defauts = [];
  for (const [chemin, code] of attendus) {
    let vu = 'aucune réponse';
    for (let essai = 0; essai < 3; essai++) {
      if (essai) await new Promise((f) => setTimeout(f, Number(env.DEPOT_ATTENTE ?? 4000)));
      try {
        const r = await fetch(adresse + chemin, { redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { 'cache-control': 'no-cache' } });
        const page = await r.text();
        vu = r.status === 200 && /(Fatal|Parse) error/.test(page) ? 'une erreur PHP' : r.status;
      } catch { vu = 'aucune réponse'; }
      if (vu === code) break;
    }
    if (vu !== code) defauts.push(`${chemin} : ${vu} au lieu de ${code}`);
  }
  return defauts;
}

function lireServeur(sftp, manifestes) {
  const contenus = sftp.lire(['VERSION', ...cheminsALire(manifestes)]);
  const version = contenus.get('VERSION');
  if (!version) throw new Error('VERSION introuvable en ligne : mauvais dossier ? Rien n\'a été touché.');
  const enLigne = new Map([...contenus].map(([c, b]) => [c, b && sha256(b)]));
  return { contenus, enLigne, versionEnLigne: version.toString('utf8') };
}

export async function appliquer(sftp, { cible, connus }, adresse, { ecrire = true } = {}) {
  const avant = await verifierSite(adresse);
  const lu = lireServeur(sftp, [...connus, cible]);
  const plan = planifier({ cible, connus, ...lu });
  if (!ecrire || (!plan.envoyer.length && !plan.retirer.length && !plan.version)) return { plan, avant, fait: false };
  if (avant.length) throw new Error(`le site ne répond déjà pas bien (${avant.join(' ; ')}). Rien n'a été touché.`);

  const fichiers = [...verifierContenus(cible, plan.envoyer), ['VERSION', Buffer.from(cible.texte)]];
  const touches = [...fichiers.map(([c]) => c), ...plan.retirer];
  let entame = false;
  try {
    sftp.ecrire(fichiers, () => { entame = true; });
    if (plan.retirer.length) sftp.retirer(plan.retirer);
    const apres = lireServeur(sftp, [...connus, cible]);
    const reste = planifier({ cible, connus, ...apres });
    if (reste.envoyer.length || reste.retirer.length || reste.version) throw new Error('après l\'envoi, le serveur n\'a pas les bons fichiers');
    const defauts = await verifierSite(adresse);
    if (defauts.length) throw new Error(`après l'envoi, le site répond mal (${defauts.join(' ; ')})`);
  } catch (e) {
    if (!entame) throw new Error(`${e.message}. Aucun fichier en ligne n'a changé.`);
    try {
      const anciens = touches.filter((c) => lu.contenus.get(c)).map((c) => [c, lu.contenus.get(c)]);
      sftp.ecrire(anciens);
      const nouveaux = touches.filter((c) => !lu.contenus.get(c));
      const encore = sftp.lire(nouveaux);
      const aRetirer = nouveaux.filter((c) => encore.get(c));
      if (aRetirer.length) sftp.retirer(aRetirer);
      const remis = lireServeur(sftp, [...connus, cible]);
      if (touches.some((c) => (remis.enLigne.get(c) ?? null) !== (lu.enLigne.get(c) ?? null))) throw new Error('les anciens fichiers ne sont pas tous revenus');
    } catch (e2) {
      throw new Error(`${e.message}. ATTENTION, le retour en arrière a échoué aussi (${e2.message}) : relance avec « revenir », ou redépose les fichiers de main à la main.`);
    }
    throw new Error(`${e.message}. Les anciens fichiers ont été remis.`);
  }
  return { plan, avant, fait: true };
}

export async function essayer(sftp, adresse) {
  const nom = 'essai-depot.txt';
  const mot = Buffer.from(`Essai du dépôt automatique, ${new Date().toISOString()}\n`);
  if (sftp.lire([nom]).get(nom)) throw new Error(`${nom} existe déjà en ligne : rien n'a été touché`);
  sftp.ecrire([[nom, 'premier contenu\n']]);
  let vu;
  try {
    // Une deuxième fois, par-dessus : c'est ce que fait un vrai dépôt.
    sftp.ecrire([[nom, mot]]);
    vu = await (await fetch(`${adresse}/${nom}`, { signal: AbortSignal.timeout(20000) })).text();
  } finally { sftp.retirer([nom]); }
  if (vu !== mot.toString()) throw new Error('le petit fichier est arrivé, mais le site ne le montre pas');
  if (sftp.lire([nom]).get(nom)) throw new Error('le petit fichier n\'a pas pu être enlevé');
}

async function principal(etape) {
  const action = env.ACTION;
  if (!['lire', 'essai', 'deposer', 'revenir'].includes(action)) throw new Error('action inconnue');
  const etat = await controler(action, env.NUMERO);
  const signe = `${action}:${etat.main.sha}:${etat.tete?.sha ?? '-'}`;

  if (etape === 'preparer') {
    dire(`## ${{ lire: 'Lire le serveur (rien n\'est écrit)', essai: 'Essai avec un petit fichier, enlevé ensuite', deposer: `Déposer la pull request ${env.NUMERO}`, revenir: 'Remettre la version de main' }[action]}`);
    if (action === 'deposer' || action === 'revenir') {
      const autre = action === 'deposer' ? etat.main : etat.tete;
      const change = cheminsALire([etat.cible, autre]).filter((c) => etat.cible.fichiers.get(c) !== autre.fichiers.get(c));
      dire(`Lot « ${etat.cible.lot} », ${change.length} fichier(s) et VERSION :`);
      for (const c of change) dire(`- ${c}${etat.cible.fichiers.has(c) ? (autre.fichiers.has(c) ? '' : ' (nouveau)') : ' (enlevé)'}`);
    }
    dire('\nRien ne part avant l\'accord de Gwenaël.');
    if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `signe=${signe}\n`);
    return;
  }

  if (signe !== env.SIGNE) throw new Error('main ou la pull request a changé depuis la demande d\'accord : relance. Rien n\'a été touché.');
  const sftp = new Sftp({
    hote: env.DEPOT_HOTE, utilisateur: env.DEPOT_UTILISATEUR, motDePasse: env.DEPOT_SECRET,
    racine: env.DEPOT_RACINE, empreintes: fileURLToPath(new URL('./serveur-connu.txt', import.meta.url)),
  });
  try {
    if (action === 'essai') {
      await appliquer(sftp, etat, env.DEPOT_SITE, { ecrire: false });
      await essayer(sftp, env.DEPOT_SITE);
      dire('Essai réussi : le petit fichier est arrivé, le site l\'a montré, puis il a été enlevé.');
      return;
    }
    const { plan, avant, fait } = await appliquer(sftp, etat, env.DEPOT_SITE, { ecrire: action !== 'lire' });
    if (action === 'lire' && avant.length) throw new Error(`le site répond mal : ${avant.join(' ; ')}`);
    dire(fait
      ? `Fait : ${plan.envoyer.length} fichier(s) envoyé(s), ${plan.retirer.length} enlevé(s), serveur relu et site vérifié. Lot en ligne : « ${etat.cible.lot} ».`
      : `Le serveur porte exactement « ${etat.cible.lot} » (${etat.cible.fichiers.size} fichiers). Rien n'a été écrit.`);
  } finally { sftp.fermer(); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  principal(process.argv[2]).catch((e) => { dire(`\n**Arrêt :** ${e.message}`); process.exit(1); });
}
