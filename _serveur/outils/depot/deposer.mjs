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
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import { fileURLToPath } from 'node:url';
import { sha256, lireManifeste, cheminsALire, planifier, A_LA_MAIN } from './regles.mjs';
import { Sftp } from './sftp.mjs';

const PUBLIC = '_serveur/public';
const COCHES = ['verifications', 'serveur (SQLite)', 'serveur (MySQL)'];
const env = process.env;
// Retiré tout de suite de l'environnement : aucun programme lancé d'ici (git) ne le reçoit.
const motDePasse = env.DEPOT_SECRET;
delete env.DEPOT_SECRET;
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

// Les machines de GitHub sont loin d'OVH : Node ne laisse que 250 ms à une
// connexion pour s'établir, et il en faut déjà 160. On lui laisse 5 s.
setDefaultAutoSelectFamilyAttemptTimeout(5000);

// Une page web, demandée jusqu'à trois fois si la connexion ne passe pas (une
// réponse, même mauvaise, est rendue telle quelle). Rend { status, ok, corps }.
async function demander(url, options = {}) {
  for (let essai = 1; ; essai++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000), ...options });
      return { status: r.status, ok: r.ok, corps: await r.text() };
    } catch (e) {
      if (essai === 3) throw new Error(`pas de réponse de ${new URL(url).host} (${e.cause?.code || e.cause?.message || e.message})`);
      await new Promise((f) => setTimeout(f, Number(env.DEPOT_ATTENTE ?? 4000)));
    }
  }
}

async function github(chemin, envoi) {
  const r = await demander(`https://api.github.com/repos/${env.GITHUB_REPOSITORY}/${chemin}`, {
    ...(envoi && { method: 'POST', body: JSON.stringify(envoi) }),
    headers: { authorization: `Bearer ${env.GH_TOKEN}`, accept: 'application/vnd.github+json' },
  });
  if (!r.ok) throw new Error(`GitHub a répondu ${r.status} pour ${chemin}`);
  return JSON.parse(r.corps);
}

// La marque posée sur le commit déposé : « pending » avant le premier envoi,
// puis « success » ou « failure ». Quel que soit son état, elle dit que ce lot
// a pu se trouver en ligne à cause de cette pull request.
const CONTEXTE = 'serveur-ovh/depot';
const phrase = (numero, dit) => `Pull request ${numero} : ${dit}`;
const marquer = (sha, numero, state, dit) => github(`statuses/${sha}`, { state, context: CONTEXTE, description: phrase(numero, dit) });
export const estMarque = (m, numero) => m.context === CONTEXTE && String(m.description).startsWith(phrase(numero, ''))
  && m.creator?.login === 'github-actions[bot]';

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

  // Ce qu'on a le droit de trouver en ligne : main, cette version, et celles que
  // CETTE pull request a déjà déposées (un lot redéposé après correction). Avoir
  // un commit dans son historique ne suffit pas : il peut venir de la branche
  // d'une autre appli.
  const connus = [main, tete];
  for (const s of texte('rev-list', `${base}..${sha}`).split('\n').filter(Boolean)) {
    const marques = await github(`commits/${s}/statuses?per_page=100`);
    if (!marques.some((m) => estMarque(m, numero))) continue;
    const m = manifesteDe(s);
    if (!connus.some((k) => k.texte === m.texte)) connus.push(m);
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

// `ecrire: false` compare seulement. `siteEnPanne: true` (revenir) accepte de
// travailler sur un site qui répond déjà mal : c'est justement pour le réparer.
export async function appliquer(sftp, { cible, connus }, adresse, { ecrire = true, siteEnPanne = false, avantBascule } = {}) {
  const avant = await verifierSite(adresse);
  const lu = lireServeur(sftp, [...connus, cible]);
  const plan = planifier({ cible, connus, ...lu });
  const rien = !ecrire || (!plan.envoyer.length && !plan.retirer.length && !plan.version);
  if (avant.length && (rien || !siteEnPanne)) throw new Error(`le site répond mal (${avant.join(' ; ')}). Rien n'a été touché.`);
  if (rien) return { plan, fait: false };

  const fichiers = [...verifierContenus(cible, plan.envoyer), ['VERSION', Buffer.from(cible.texte)]];
  const touches = [...fichiers.map(([c]) => c), ...plan.retirer];
  await avantBascule?.();
  let entame = false;
  try {
    sftp.ecrire(fichiers, { retirer: plan.retirer, avantBascule: () => { entame = true; } });
    const reste = planifier({ cible, connus, ...lireServeur(sftp, [...connus, cible]) });
    if (reste.envoyer.length || reste.retirer.length || reste.version) throw new Error('après l\'envoi, le serveur n\'a pas les bons fichiers');
    const defauts = await verifierSite(adresse);
    if (defauts.length) {
      const e = new Error(`après l'envoi, le site répond mal (${defauts.join(' ; ')})`);
      // Le site était déjà en panne : remettre les fichiers d'avant n'aiderait pas.
      if (avant.length) e.garder = true;
      throw e;
    }
  } catch (e) {
    if (!entame) throw new Error(`${e.message}. Aucun fichier en ligne n'a changé.`);
    if (e.garder) throw new Error(`${e.message}. Les fichiers de main sont bien en ligne : la panne vient d'ailleurs.`);
    let echec;
    for (let essai = 0; essai < 3; essai++) {
      if (essai) await new Promise((f) => setTimeout(f, 5 * Number(env.DEPOT_ATTENTE ?? 4000)));
      try { remettre(sftp, touches, lu.contenus); echec = null; break; } catch (e2) { echec = e2; }
    }
    if (echec) throw new Error(`${e.message}. ATTENTION, le retour en arrière a échoué aussi (${echec.message}) : relance avec « revenir », ou redépose les fichiers de main à la main.`);
    throw new Error(`${e.message}. Les anciens fichiers ont été remis.`);
  }
  return { plan, fait: true };
}

// Remet chaque fichier touché dans l'état lu avant le dépôt, VERSION en dernier.
function remettre(sftp, touches, contenus) {
  const nouveaux = touches.filter((c) => !contenus.get(c));
  const la = sftp.lire(nouveaux);
  const anciens = touches.filter((c) => contenus.get(c) && c !== 'VERSION').map((c) => [c, contenus.get(c)]);
  sftp.ecrire([...anciens, ['VERSION', contenus.get('VERSION')]], { retirer: nouveaux.filter((c) => la.get(c)) });
  const remis = sftp.lire(touches);
  for (const c of touches) {
    const [a, b] = [contenus.get(c), remis.get(c)];
    if (a ? !b?.equals(a) : b) throw new Error(`${c} n'est pas revenu`);
  }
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
    vu = (await demander(`${adresse}/${nom}`)).corps;
  } finally { sftp.retirer([nom]); }
  if (vu !== mot.toString()) throw new Error('le petit fichier est arrivé, mais le site ne le montre pas');
  if (sftp.lire([nom]).get(nom)) throw new Error('le petit fichier n\'a pas pu être enlevé');
  const defauts = await verifierSite(adresse);
  if (defauts.length) throw new Error(`après l'essai, le site répond mal (${defauts.join(' ; ')})`);
}

async function principal(etape) {
  const action = env.ACTION;
  if (!['lire', 'essai', 'deposer', 'revenir'].includes(action)) throw new Error('action inconnue');
  const etat = await controler(action, env.NUMERO);
  const signe = `${action}:${etat.main.sha}:${etat.tete?.sha ?? '-'}`;

  if (etape === 'preparer') {
    dire(`## ${{ lire: 'Lire le serveur (rien n\'est écrit)', essai: 'Essai avec un petit fichier, enlevé ensuite', deposer: `Déposer la pull request ${env.NUMERO}`, revenir: 'Remettre la version de main' }[action]}`);
    if (action === 'deposer' || action === 'revenir') {
      const autres = etat.connus.filter((m) => m !== etat.cible);
      const change = cheminsALire(etat.connus).filter((c) => autres.some((m) => m.fichiers.get(c) !== etat.cible.fichiers.get(c)));
      dire(`Lot « ${etat.cible.lot} », ${change.length} fichier(s) et VERSION :`);
      for (const c of change) dire(`- ${c}${etat.cible.fichiers.has(c) ? (autres.every((m) => m.fichiers.has(c)) ? '' : ' (nouveau)') : ' (enlevé)'}`);
    }
    dire('\nRien ne part avant l\'accord de Gwenaël.');
    if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `signe=${signe}\n`);
    return;
  }

  if (signe !== env.SIGNE) throw new Error('main ou la pull request a changé depuis la demande d\'accord : relance. Rien n\'a été touché.');
  const sftp = new Sftp({
    hote: env.DEPOT_HOTE, utilisateur: env.DEPOT_UTILISATEUR, motDePasse,
    racine: env.DEPOT_RACINE, empreintes: fileURLToPath(new URL('./serveur-connu.txt', import.meta.url)),
  });
  try {
    if (action === 'essai') {
      await appliquer(sftp, etat, env.DEPOT_SITE, { ecrire: false });
      await essayer(sftp, env.DEPOT_SITE);
      dire('Essai réussi : le petit fichier est arrivé, le site l\'a montré, puis il a été enlevé.');
      return;
    }
    let marque = false;
    let resultat;
    try {
      resultat = await appliquer(sftp, etat, env.DEPOT_SITE, {
        ecrire: action !== 'lire',
        siteEnPanne: action === 'revenir',
        avantBascule: action === 'deposer'
          ? async () => { await marquer(etat.tete.sha, env.NUMERO, 'pending', 'dépôt commencé'); marque = true; }
          : undefined,
      });
    } catch (e) {
      if (marque) await marquer(etat.tete.sha, env.NUMERO, 'failure', 'dépôt raté, voir le journal').catch(() => dire('(La marque « raté » n\'a pas pu être posée sur le commit.)'));
      throw e;
    }
    const { plan, fait } = resultat;
    if (action === 'deposer') await marquer(etat.tete.sha, env.NUMERO, 'success', 'en ligne').catch(() => dire('(Le dépôt est fait, mais sa marque n\'a pas pu être posée sur le commit.)'));
    if (action === 'revenir') await marquer(etat.tete.sha, env.NUMERO, 'failure', 'retiré, main est en ligne').catch(() => dire('(Le dépôt est fait, mais sa marque n\'a pas pu être posée sur le commit.)'));
    dire(fait
      ? `Fait : ${plan.envoyer.length} fichier(s) envoyé(s), ${plan.retirer.length} enlevé(s), serveur relu et site vérifié. Lot en ligne : « ${etat.cible.lot} ».`
      : `Le serveur porte exactement « ${etat.cible.lot} » (${etat.cible.fichiers.size} fichiers). Rien n'a été écrit.`);
  } finally { sftp.fermer(); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  principal(process.argv[2]).catch((e) => { dire(`\n**Arrêt :** ${e.message}`); process.exit(1); });
}
