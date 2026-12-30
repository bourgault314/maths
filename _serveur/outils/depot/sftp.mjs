// Les échanges chiffrés (SFTP) avec l'hébergement, par le client OpenSSH de la
// machine. Le mot de passe ne passe ni par la ligne de commande, ni par un
// fichier, ni par le journal : OpenSSH le demande à une petite commande, qui le
// lit dans l'environnement.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';

export class Sftp {
  constructor({ hote, port = 22, utilisateur, motDePasse, empreintes, racine }) {
    Object.assign(this, { hote, port, utilisateur, motDePasse, empreintes, racine });
    if (!/^[A-Za-z0-9.-]+$/.test(hote) || !/^[A-Za-z0-9_-]+$/.test(utilisateur || '')) throw new Error('hôte ou utilisateur SFTP invalide');
    if (!motDePasse) throw new Error('mot de passe SFTP absent');
    if (!/^[A-Za-z0-9._/-]+$/.test(racine)) throw new Error('dossier du serveur invalide');
    this.dossier = mkdtempSync(join(tmpdir(), 'depot-'));
    this.compteur = 0;
    this.demande = join(this.dossier, 'demande.sh');
    writeFileSync(this.demande, '#!/bin/sh\nprintf \'%s\\n\' "$DEPOT_MOT_DE_PASSE"\n', { mode: 0o700 });
  }

  fermer() { rmSync(this.dossier, { recursive: true, force: true }); }

  distant(chemin) { return `"${posix.join(this.racine, chemin)}"`; }

  local() { return join(this.dossier, `f${++this.compteur}`); }

  // Une suite de commandes, une connexion. S'arrête à la première erreur, sauf
  // pour les lignes qui commencent par « - ».
  jouer(commandes) {
    if (!commandes.length) return '';
    const r = spawnSync('sftp', [
      '-oLogLevel=ERROR', '-P', String(this.port),
      '-oBatchMode=no', '-oNumberOfPasswordPrompts=1',
      '-oPreferredAuthentications=password,keyboard-interactive', '-oPubkeyAuthentication=no',
      '-oStrictHostKeyChecking=yes', `-oUserKnownHostsFile=${this.empreintes}`, '-oGlobalKnownHostsFile=/dev/null',
      '-oConnectTimeout=30', '-oServerAliveInterval=15', '-oServerAliveCountMax=4',
      '-F', '/dev/null', '-b', '-', `${this.utilisateur}@${this.hote}`,
    ], {
      input: commandes.join('\n') + '\n',
      encoding: 'utf8',
      timeout: 5 * 60 * 1000,
      env: {
        PATH: process.env.PATH, HOME: this.dossier, DISPLAY: 'depot:0',
        SSH_ASKPASS: this.demande, SSH_ASKPASS_REQUIRE: 'force', DEPOT_MOT_DE_PASSE: this.motDePasse,
      },
    });
    if (r.error) throw new Error(`SFTP : ${r.error.message}`);
    if (r.status !== 0) {
      const dit = (r.stderr || '').trim().split('\n').slice(-3).join(' / ');
      throw new Error(`SFTP a échoué (code ${r.status}) : ${dit}`);
    }
    return r.stdout;
  }

  // Les noms présents dans des dossiers qui existent : dossier -> Set de noms.
  // Un dossier illisible est une erreur, jamais un dossier vide.
  lister(dossiers) {
    const dit = this.jouer(dossiers.map((d) => `ls -1a ${this.distant(d)}`));
    const blocs = dit.split(/^sftp> .*$/m).slice(1);
    if (blocs.length < dossiers.length) throw new Error('liste d\'un dossier illisible');
    return new Map(dossiers.map((d, i) => {
      const noms = new Set(blocs[i].split('\n').map((l) => posix.basename(l.trim())).filter(Boolean));
      if (!noms.has('..')) throw new Error(`liste du dossier « ${d} » incomplète`);
      return [d, noms];
    }));
  }

  // Un fichier qu'on n'a pas pu lire est-il vraiment absent ? On regarde les
  // noms, dossier par dossier. S'il est là, c'est une panne de lecture : arrêt.
  confirmerAbsents(chemins) {
    let encore = chemins.map((c) => ({ c, morceaux: c.split('/') }));
    for (let n = 0; encore.length; n++) {
      const parent = (e) => e.morceaux.slice(0, n).join('/') || '.';
      const listes = this.lister([...new Set(encore.map(parent))]);
      encore = encore.filter((e) => listes.get(parent(e)).has(e.morceaux[n]));
      const la = encore.find((e) => n === e.morceaux.length - 1);
      if (la) throw new Error(`${la.c} existe en ligne mais n'a pas pu être lu`);
    }
  }

  // chemin -> contenu (Buffer), ou null si le fichier n'existe pas (confirmé).
  lire(chemins) {
    const locaux = chemins.map((c) => [c, this.local()]);
    this.jouer(locaux.map(([c, l]) => `-get ${this.distant(c)} "${l}"`));
    const lus = new Map(locaux.map(([c, l]) => [c, existsSync(l) ? readFileSync(l) : null]));
    this.confirmerAbsents(chemins.filter((c) => !lus.get(c)));
    return lus;
  }

  // `fichiers` : [chemin, contenu]. Tout monte d'abord sous un nom provisoire
  // en « .tmp » (refusé par .htaccess), puis est relu ; ensuite seulement, les
  // noms changent, dans l'ordre donné : un fichier en ligne n'est jamais à
  // moitié écrit. Les fichiers à `retirer` partent juste avant le dernier
  // changement de nom, celui de VERSION : VERSION n'annonce un lot que complet.
  ecrire(fichiers, { retirer = [], avantBascule } = {}) {
    const provisoire = (c) => posix.join(posix.dirname(c), `.depot-${posix.basename(c)}.tmp`);
    const dossiers = new Set();
    for (const [c] of fichiers) {
      const morceaux = c.split('/').slice(0, -1);
      morceaux.forEach((_, i) => dossiers.add(morceaux.slice(0, i + 1).join('/')));
    }
    const monter = [...dossiers].sort().map((d) => `-mkdir ${this.distant(d)}`);
    for (const [c, contenu] of fichiers) {
      const l = this.local();
      writeFileSync(l, contenu, { mode: 0o644 });
      monter.push(`put "${l}" ${this.distant(provisoire(c))}`, `chmod 644 ${this.distant(provisoire(c))}`);
    }
    try {
      this.jouer(monter);
      const relus = this.lire(fichiers.map(([c]) => provisoire(c)));
      for (const [c, contenu] of fichiers) {
        if (!relus.get(provisoire(c))?.equals(Buffer.from(contenu))) throw new Error(`${c} est mal arrivé`);
      }
      avantBascule?.();
      const bascule = fichiers.map(([c]) => `rename ${this.distant(provisoire(c))} ${this.distant(c)}`);
      bascule.splice(-1, 0, ...retirer.map((c) => `rm ${this.distant(c)}`));
      this.jouer(bascule);
    } catch (e) {
      try { this.jouer(fichiers.map(([c]) => `-rm ${this.distant(provisoire(c))}`)); } catch { /* au mieux */ }
      throw e;
    }
  }

  retirer(chemins) { this.jouer(chemins.map((c) => `rm ${this.distant(c)}`)); }
}
