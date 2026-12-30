// Le dépôt automatique du serveur (_serveur/outils/depot/) : la liste stricte,
// les arrêts, le retour en arrière. Le vrai serveur n'est jamais appelé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { sha256, lireManifeste, cheminPermis, planifier } from '../_serveur/outils/depot/regles.mjs';

const racine = new URL('..', import.meta.url);
const lire = (c) => readFileSync(new URL(c, racine), 'utf8');

function manifeste(lot, fichiers) {
  const lignes = Object.entries(fichiers).sort(([a], [b]) => (a < b ? -1 : 1)).map(([c, t]) => `${sha256(t)}  ${c}`);
  return lireManifeste(`lot ${lot}\nfichiers ${lignes.length}\nmanifeste ${sha256(lignes.join('\n') + '\n')}\n${lignes.join('\n')}\n`);
}
const enLigne = (f) => new Map(Object.entries(f).map(([c, t]) => [c, sha256(t)]));
const A = { 'index.php': 'a', 'lib/x.php': 'x', 'suivi.css': 'c' };
const B = { 'index.php': 'b', 'lib/x.php': 'x2', 'suivi.css': 'c', 'api/n.php': 'n' };
const main = manifeste('main', A);
const pr = manifeste('pr', B);

test('le vrai VERSION se lit en entier ; tronqué ou modifié, il est refusé', () => {
  const v = lire('_serveur/public/VERSION');
  assert.ok(lireManifeste(v).fichiers.size > 100);
  assert.throws(() => lireManifeste(v.slice(0, -200)), /tronqué/);
  assert.throws(() => lireManifeste(v.replace(/\n[0-9a-f]{64} /, `\n${'0'.repeat(64)} `)), /abîmé/);
});

test('les réglages secrets et les chemins qui sortent du dossier ne passent jamais', () => {
  for (const c of ['config.php', 'config-frein.json', 'config.exemple.php', 'migrer.php', 'sauvegarde.php', 'secours.php', 'installer.php',
    '../x.php', 'lib/../config.php', '/etc/passwd', 'a b.php', 'x".php', '.user.ini', 'base.sql', '-rf', 'lib//x.php']) assert.equal(cheminPermis(c), false, c);
  for (const c of ['.htaccess', 'lib/.htaccess', 'prof/index.php', 'VERSION']) assert.equal(cheminPermis(c), true, c);
});

test('seuls les fichiers du lot partent, les bibliothèques d\'abord', () => {
  const p = planifier({ cible: pr, connus: [main, pr], enLigne: enLigne(A), versionEnLigne: main.texte });
  assert.deepEqual(p.envoyer, ['lib/x.php', 'api/n.php', 'index.php']);
  assert.deepEqual(p.retirer, []);
});

test('le retour enlève les fichiers nouveaux et remet les anciens', () => {
  const p = planifier({ cible: main, connus: [main, pr], enLigne: enLigne(B), versionEnLigne: pr.texte });
  assert.deepEqual([p.envoyer, p.retirer], [['lib/x.php', 'index.php'], ['api/n.php']]);
});

test('un dépôt interrompu se reprend', () => {
  const p = planifier({ cible: pr, connus: [main, pr], enLigne: enLigne({ ...A, 'lib/x.php': 'x2' }), versionEnLigne: main.texte });
  assert.deepEqual(p.envoyer, ['api/n.php', 'index.php']);
});

test('un autre lot en ligne, ou un fichier inconnu, arrête tout', () => {
  const autre = manifeste('soley', { ...A, 'suivi.css': 's' });
  assert.throws(() => planifier({ cible: pr, connus: [main, pr], enLigne: enLigne(A), versionEnLigne: autre.texte }), /« soley »/);
  assert.throws(() => planifier({ cible: pr, connus: [main, pr], enLigne: enLigne({ ...A, 'suivi.css': '?' }), versionEnLigne: main.texte }), /suivi\.css/);
  const { 'suivi.css': _, ...sans } = A;
  assert.throws(() => planifier({ cible: pr, connus: [main, pr], enLigne: enLigne(sans), versionEnLigne: main.texte }), /absent/);
});

test('verifier.php, retiré du serveur, ne gêne pas et n\'est pas envoyé', () => {
  const m = manifeste('m', { ...A, 'verifier.php': 'v' });
  const p = planifier({ cible: m, connus: [m], enLigne: enLigne(A), versionEnLigne: m.texte });
  assert.deepEqual([p.envoyer, p.retirer, p.version], [[], [], false]);
});

test('si le site répond mal après l\'envoi, les anciens fichiers reviennent', async () => {
  process.env.DEPOT_ATTENTE = '1';
  const { appliquer } = await import('../_serveur/outils/depot/deposer.mjs');
  const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: racine }).toString().trim();
  const vrai = { ...lireManifeste(execFileSync('git', ['show', `${sha}:_serveur/public/VERSION`], { cwd: racine }).toString()), sha };
  // L'ancien état : le même, avec un index.php différent.
  const copie = mkdtempSync(join(tmpdir(), 'depot-test-'));
  execFileSync('tar', ['-x', '-C', copie], { input: execFileSync('git', ['archive', sha, '_serveur/public'], { cwd: racine, maxBuffer: 1 << 28 }) });
  const disque = new Map();
  for (const c of [...vrai.fichiers.keys()].filter((x) => x !== 'verifier.php')) disque.set(c, readFileSync(join(copie, '_serveur/public', c)));
  rmSync(copie, { recursive: true });
  disque.set('index.php', Buffer.from('ancien'));
  const lignes = [...vrai.fichiers].map(([c, h]) => `${c === 'index.php' ? sha256('ancien') : h}  ${c}`);
  const ancien = lireManifeste(`lot ancien\nfichiers ${lignes.length}\nmanifeste ${sha256(lignes.join('\n') + '\n')}\n${lignes.join('\n')}\n`);
  disque.set('VERSION', Buffer.from(ancien.texte));
  const sftp = {
    lire: (l) => new Map(l.map((c) => [c, disque.get(c) ?? null])),
    ecrire(f, { retirer = [], avantBascule } = {}) { avantBascule?.(); for (const c of retirer) disque.delete(c); for (const [c, b] of f) disque.set(c, Buffer.from(b)); },
    retirer(l) { for (const c of l) disque.delete(c); },
  };
  let casse = true;
  const site = createServer((q, r) => {
    const interdit = ['/config.php', '/VERSION'].includes(q.url);
    r.statusCode = interdit ? 403 : casse && disque.get('index.php').toString() !== 'ancien' ? 500 : 200;
    r.end('ok');
  });
  await new Promise((f) => site.listen(0, '127.0.0.1', f));
  const adresse = `http://127.0.0.1:${site.address().port}`;
  const ou = process.cwd();
  process.chdir(new URL('.', racine).pathname);
  try {
    await assert.rejects(appliquer(sftp, { cible: vrai, connus: [ancien, vrai] }, adresse), /anciens fichiers ont été remis/);
    assert.equal(disque.get('index.php').toString(), 'ancien');
    assert.equal(disque.get('VERSION').toString(), ancien.texte);
    // Le site est en panne et les fichiers sont les bons : jamais « Fait ».
    disque.set('index.php', Buffer.from('autre'));
    const autre = { ...vrai, texte: vrai.texte, fichiers: new Map(vrai.fichiers).set('index.php', sha256('autre')) };
    disque.set('VERSION', Buffer.from(vrai.texte));
    await assert.rejects(appliquer(sftp, { cible: autre, connus: [autre] }, adresse), /répond mal/);
    // « revenir » répare un site en panne ; « deposer » refuse d'y toucher.
    await assert.rejects(appliquer(sftp, { cible: ancien, connus: [ancien, autre] }, adresse), /Rien n'a été touché/);
    casse = false;
    disque.set('index.php', Buffer.from('ancien'));
    disque.set('VERSION', Buffer.from(ancien.texte));
    const r = await appliquer(sftp, { cible: vrai, connus: [ancien, vrai] }, adresse);
    assert.deepEqual([r.fait, r.plan.envoyer], [true, ['index.php']]);
    assert.equal(disque.get('VERSION').toString(), vrai.texte);
  } finally { process.chdir(ou); site.close(); }
});

test('seule la marque posée par GitHub pour cette pull request compte', async () => {
  const { estMarque } = await import('../_serveur/outils/depot/deposer.mjs');
  const m = { context: 'serveur-ovh/depot', description: 'Pull request 12 : dépôt commencé', creator: { login: 'github-actions[bot]' } };
  assert.equal(estMarque(m, '12'), true);
  assert.equal(estMarque(m, '1'), false);
  assert.equal(estMarque({ ...m, description: 'Pull request 12 : en ligne' }, '12'), true);
  assert.equal(estMarque({ ...m, creator: { login: 'quelqu-un' } }, '12'), false);
});

test('le mot de passe n\'est donné qu\'au travail qui attend l\'accord, et le programme vient de main', () => {
  const w = lire('.github/workflows/deposer-serveur.yml');
  const [avant, apres] = w.split('\n  executer:');
  assert.ok(!avant.includes('secrets.'));
  assert.match(apres, /environment: serveur-ovh/);
  assert.equal(w.match(/ref: main,/g).length, 2);
  assert.equal(w.match(/github\.ref == 'refs\/heads\/main'/g).length, 2);
  assert.match(w, /cancel-in-progress: false/);
  assert.match(w, /on:\n  workflow_dispatch:/);
  assert.ok(!/pull_request|push:|schedule/.test(w.split('\non:')[1].split('\npermissions')[0]));
});

test('la marque se cherche sur tous les commits de la branche, et « success » vient après le dépôt', async () => {
  const code = lire('_serveur/outils/depot/deposer.mjs');
  assert.match(code, /rev-list', `\$\{base\}\.\.\$\{sha\}`\)/); // tous les commits, pas seulement ceux qui touchent VERSION
  const pose = [...code.matchAll(/marquer\(etat\.tete\.sha, env\.NUMERO, '(\w+)'/g)].map((x) => x[1]);
  assert.deepEqual(pose, ['pending', 'failure', 'success', 'failure']);
});

test('l\'essai n\'annonce pas un succès si le site tombe pendant ce temps', async () => {
  process.env.DEPOT_ATTENTE = '1';
  const { essayer } = await import('../_serveur/outils/depot/deposer.mjs');
  const disque = new Map();
  let panne = false;
  let coupures = 2;
  const sftp = {
    lire: (l) => new Map(l.map((c) => [c, disque.get(c) ?? null])),
    ecrire(f) { for (const [c, b] of f) disque.set(c, Buffer.from(b)); },
    retirer(l) { for (const c of l) disque.delete(c); },
  };
  const site = createServer((q, r) => {
    if (q.url === '/essai-depot.txt' && coupures-- > 0) return q.socket.destroy(); // vu le 30/12 : une connexion qui ne passe pas
    const f = disque.get(q.url.slice(1));
    r.statusCode = f ? 200 : ['/config.php', '/VERSION'].includes(q.url) ? 403 : panne ? 500 : 200;
    r.end(f || 'ok');
  });
  await new Promise((f) => site.listen(0, '127.0.0.1', f));
  const adresse = `http://127.0.0.1:${site.address().port}`;
  try {
    await essayer(sftp, adresse);
    assert.equal(disque.size, 0);
    panne = true;
    await assert.rejects(essayer(sftp, adresse), /répond mal/);
    assert.equal(disque.size, 0);
    coupures = 9;
    await assert.rejects(essayer(sftp, adresse), /pas de réponse de 127\.0\.0\.1/);
    assert.equal(disque.size, 0);
  } finally { site.close(); }
});
