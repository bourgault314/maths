"use strict";
/* =====================================================================
   L'atelier Solèy des ÉLÈVES — étape 1, sans serveur
   (page soley-atelier-eleve.html ; SOLEY.md §7, « L'atelier des élèves »)

   Deux usages dans la même page :
   · ATELIER : l'élève construit un niveau (plateau, soleil, maisons, décor,
     boîte), le GAGNE lui-même dans le vrai moteur, le fait juger par le
     solveur, le signe et le partage par un lien ;
   · NIVEAU PARTAGÉ : l'adresse porte #n=… — on joue le niveau d'un camarade.

   Ce fichier est additif, comme atelier.js (le concepteur du professeur) dont
   il reprend les gestes éprouvés : la place réservée à la fin de LV pour faire
   jouer un brouillon au vrai moteur (openLevel), le moteur emprunté le temps
   d'un calcul (simulerBrouillon), la fenêtre de victoire comme signal. Il ne
   charge PAS atelier.js : celui-ci est une page de conception complète liée à
   son propre écran ; ici tout est plus simple, plus gros, et suit la
   progression de l'élève.

   La sauvegarde du jeu (`soley-save-v5`) est LUE pour connaître la
   progression, JAMAIS écrite : le rideau de la page (avant les modules) fait
   échouer toute écriture de cette clé, et `persist()` retombe sur son repli
   mémoire. Les niveaux de l'élève vivent dans leur propre clé.
   ===================================================================== */
(function(){

/* L'élève à code (étape 6, 23/12/2026), tel que le jeu l'a posé dans l'onglet : SES mondes
   réussis ouvrent l'atelier, et ses niveaux ont leur case à eux sur l'appareil. */
const ELEVE = NiveauxEleves.eleve();
/* Rechargé après dix minutes sans geste : rien de l'élève n'est lu ni montré, le jeu demande
   d'abord « C'est toujours toi ? ». */
if (ELEVE && NiveauxEleves.absent()){ document.documentElement.hidden = true; location.replace('soley.html'); return; }
const CLE = 'soley-mes-niveaux' + (ELEVE ? ':' + ELEVE.case : '');
const PN = PartageNiveau, B = PN.BORNES;
const $ = function(id){ return document.getElementById(id); };
const MAX_MES_NIVEAUX = 30;
const BUDGET = 150000, DELAI = 12000;

/* ===================== Progression (lecture seule) =====================
   Calculée AVANT de réserver la place du brouillon dans LV : celle-ci porte
   un monde, et compterait sinon dans les seuils (idxMonde lit tout LV). */
const passe = function(wid){ return ELEVE ? ELEVE.mondes.indexOf(wid) >= 0 : modeClasse || monteeFaite(wid); };
const OUVERT = passe('lagon');
const P = {
  passe: passe('pitons'), lentille: passe('foret'), loupes: passe('volcan'),
  canne: passe('canne'), soleils: passe('soleils'), marche: passe('marche')
};
const ETAT_LAGON = { reussis: reussisMonde('lagon'), seuil: seuilDe('lagon'),
  dec: decouvertesReussies('lagon'), decTot: decouvertesMonde('lagon').length };

/* Ce que la palette offre. Le lagon réussi ouvre l'atelier avec ce que le
   lagon enseigne : miroir, prismes ÷2 et ÷3, demis, tiers, quarts, sixièmes,
   huitièmes. Le reste arrive avec le monde qui l'enseigne (audit §5.6). */
const FRACTIONS = [[1,2],[1,3],[2,3],[1,4],[3,4],[1,6],[5,6],[1,8],[1,1]]
  .concat(P.canne ? [[1,9],[1,12]] : [])
  .concat(P.lentille ? [[3,8],[5,8],[7,8],[5,12],[7,12]] : [])
  .concat(P.loupes ? [[3,2],[2,1],[4,3]] : []);
/* Fruits marqués (23/12/2026, demande de Gwenael) : cueillis seulement par un
   rayon de leur valeur. Ils s'ouvrent avec le monde qui les montre — la canne —
   ou la forêt, pour l'élève qui a sauté la canne. `null` = fruit simple. */
const VALEURS_FRUIT = [null].concat(P.canne || P.lentille ? FRACTIONS : []);
/* Les palissades (23/12/2026) : une maison fermée sur trois côtés. Même ouverture
   que les fruits marqués. `null` = maison ouverte partout. */
const COTES = P.canne || P.lentille ? [[null, 'partout'], [0, '↑ haut'], [1, '→ droite'], [2, '↓ bas'], [3, '← gauche']] : [];
const VALEURS_SOLEIL = [[1,1]].concat(P.soleils ? [[2,1],[1,2],[1,3]] : []);
/* Les autres fractions (5/4, 2/9…) se choisissent dans deux listes, avec les sommes. */
const AUTRE = P.lentille;
const FORMES = {
  b:  [b(1,0), b(1,2)],
  s2: [s2(1,0,2), s2(1,1,0), s2(1,1,2)],
  s3: [s3(1,0,1,2), s3(1,0,2,3)],   /* la seconde renvoie un rayon d'où il vient */
  m:  [mg(0,2,1), mg(1,0,1), mg(1,2,1)],
  x2: [x2(1,1), x2(1,0), x2(1,2)],
  x3: [x3(1,1), x3(1,0), x3(1,2)]
};
const PIECES = ['b','s2','s3'].concat(P.lentille ? ['m'] : []).concat(P.loupes ? ['x2','x3'] : []);
/* CHEMIN : le décor de la vieille usine n'est pas proposé, le serveur ne le connaît pas encore (25/12/2026) */
const MONDES_OUVERTS = CHEMIN.filter(function(w){ return ELEVE ? !portesDeMonde(w.id).length || portesDeMonde(w.id).some(passe) : mondeDeverrouille(w.id); }).map(function(w){ return w.id; });
/* les univers inventés (univers.js) n'enseignent rien : ouverts dès que l'atelier l'est */
const UNIVERS_OUVERTS = Object.keys(UNIVERS);
const PROCHAIN = !P.passe ? 'réussis les pitons : la passe étroite'
  : !P.lentille ? 'réussis la forêt : la lentille +'
  : !P.loupes ? 'réussis le volcan : les loupes ×2 et ×3'
  : !P.soleils ? 'réussis les soleils : des soleils qui valent 2 ou 1/2' : '';

/* ===================== État ===================== */
function niveauVide(){
  return { w: 'lagon', name: '§ mon niveau', sub: '', hint: '', cols: 7, rows: 6,
    suns: [], targets: [], rocks: [], fruits: [], gates: [], fixed: [], tools: [], sol: [] };
}
let D = niveauVide();
const SLOT = LV.length;
LV.push(D);
let outil = 'sun', fraction = [1,2], valeurSoleil = [1,1], valeurFruit = null, porte = null, sensPasse = 'h', sens = null;
let ecriture = 0;             /* 0 : fraction, 1 : « 0,5 », 2 : « 50 % » (maison, passe) */
let autre = false;            /* les deux listes d'une fraction rare sont ouvertes */
let piece = null;             /* la pièce à sceller que l'on tient (outil « fixe ») */
let sceller = null;           /* elle vient de la boîte : { i, avant } ; elle en sort à la pose */
let famille = 'b';            /* la pièce dont tous les sens sont montrés dans le volet Pièces */
let volet = 'decor';          /* l'onglet d'outils ouvert : 'decor' | 'boite' | 'plateau' */
let choisi = null;            /* la case de l'objet dont la fiche est ouverte, [x, y] */
let main = null;              /* ce qu'on tenait avant d'ouvrir la fiche : rendu à la fermeture */
let meta = { titre: '', auteur: '', estimation: null, anonyme: Boolean(ELEVE), nom: null, adj: null, dessin: 0,
  pseudo: '', libre: '' };   /* l'élève à code : son pseudo et son titre, écrits par lui, lus par son prof */
/* ce que l'on écrit dans un lien ou un brouillon : titre CHOISI, prénom ou rien */
function metaLien(difficulte, estimation){
  return { titre: ELEVE ? titreAuto() : meta.titre, auteur: meta.anonyme ? '' : meta.auteur, dessin: meta.dessin,
    difficulte: difficulte, estimation: estimation };
}
/* Sous un code, le lien ne dit ni le pseudo ni le titre écrits par l'élève (le prof ne les a
   pas lus) : il porte un titre tout fait, d'après le décor. */
function titreAuto(){
  return PN.titreDe({ canne: 3, pitons: 2, foret: 12, volcan: 1, soleils: 5, marche: 6, tunnels: 14, mafate: 7,
    espace: 3, pyramides: 3, retro: 3, dinosaures: 12, dragons: 14, chats: 5, banquise: 8, pirates: 9 }[D.w] || 0, 4);
}
/* Les petits dessins du titre : douze images du jeu (niveaux-eleves.js les partage avec l'accueil). */
function dessinIco(i){ return NiveauxEleves.dessin(i); }
/* « de Léa » ou « d’un auteur anonyme » (jamais « de un ») */
function deAuteur(auteur){ return auteur ? 'de ' + auteur : 'd\u2019un auteur anonyme'; }
/* le nom à donner à chaque dessin (lecteur d'écran) */
const NOMS_DESSINS = ['Soleil', 'Case du lagon', 'Case rose de Cilaos', 'Letchis', 'Goyaves', 'Mangue', 'Ananas',
  'Corail', 'Cannes', 'Arbre de la forêt', 'Pitons', 'Nuage'];
let mesure = null, mesureCle = null, travail = null;
let peutProposer = null, envoiEnCours = false;   /* étape 6 : proposer son niveau */
let mode = 'atelier';         /* 'atelier' | 'partage' */
let partage = null;           /* le niveau partagé décodé */

/* ===================== Petits utilitaires ===================== */
function echapper(t){
  return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function fracHtml(f){
  return f[1] === 1 ? '<span class="elfr">' + f[0] + '</span>'
    : '<span class="elfr"><b>' + f[0] + '</b><i>' + f[1] + '</i></span>';
}
const ico = function(inner){ return '<svg viewBox="0 0 100 100" aria-hidden="true">' + inner + '</svg>'; };
function alerte(lignes, classe){
  const tab = Array.isArray(lignes) ? lignes : (lignes ? [lignes] : []);
  $('elalerte').innerHTML = tab.map(function(l){
    return '<span class="ligne ' + (classe || 'info') + '">' + l + '</span>';
  }).join('');
  /* un message touché depuis le BAS de la page s'affichait 800 px plus haut, hors
     de l'écran : le bouton semblait ne rien faire (revue Codex 18/12, G5) */
  if (tab.length) montrer($('elalerte'));
}
function montrer(el){
  if (!el || !el.getBoundingClientRect) return;
  const r = el.getBoundingClientRect(), h = window.innerHeight || document.documentElement.clientHeight;
  if (r.top < 0 || r.bottom > h){
    try { el.scrollIntoView({ block: 'center' }); } catch (e) { el.scrollIntoView(); }
  }
}

/* Le vrai moteur sur le niveau n, plateau garni de `placements` — `cur` et
   `state.placed` rendus intacts ensuite (geste repris d'atelier.js). */
function simuler(n, placements){
  const memCur = cur, memPlaced = state.placed;
  LV[SLOT] = n; cur = SLOT; state.placed = {};
  (placements || []).forEach(function(p){ state.placed[p[1] + ',' + p[2]] = { def: n.tools[p[0]], ti: p[0] }; });
  let sim = null;
  try { sim = simulate(); } catch (e) { sim = null; }
  cur = memCur; state.placed = memPlaced; LV[SLOT] = D;
  return sim;
}

/* ===================== Occupation ===================== */
function objetEn(x, y){
  let i;
  if ((i = D.suns.findIndex(function(s){ return s.x === x && s.y === y; })) >= 0) return { type: 'sun', i: i };
  if ((i = D.targets.findIndex(function(t){ return t.x === x && t.y === y; })) >= 0) return { type: 'target', i: i };
  if ((i = D.rocks.findIndex(function(r){ return r[0] === x && r[1] === y; })) >= 0) return { type: 'rock', i: i };
  if ((i = D.fruits.findIndex(function(f){ return f[0] === x && f[1] === y; })) >= 0) return { type: 'fruit', i: i };
  if ((i = D.gates.findIndex(function(g){ return g.x === x && g.y === y; })) >= 0) return { type: 'gate', i: i };
  if ((i = D.fixed.findIndex(function(f){ return f[1] === x && f[2] === y; })) >= 0) return { type: 'fixe', i: i };
  return null;
}
const TAB = { sun: 'suns', target: 'targets', rock: 'rocks', fruit: 'fruits', gate: 'gates', fixe: 'fixed' };
const NOMS = { sun: 'Soleil', target: 'Maison', fruit: 'Fruit', gate: 'Passe', gomme: 'Gomme', fixe: 'Pièce scellée' };
const NOMOBST = { lagon: 'Corail', canne: 'Cannes', foret: 'Fougère' };
const nomObjet = function(t){ const u = univers(D.w); if (u && u.noms[t]) return u.noms[t]; return t === 'rock' ? (NOMOBST[D.w] || 'Roche') : NOMS[t]; };

const feminin = function(){ const u = univers(D.w); return Boolean(u && u.noms.f); };   /* « une perle » */

/* ===================== Annuler, refaire (23/12/2026) =====================
   `fige` est le dernier état enregistré, victoire comprise : annuler une retouche
   malheureuse rend aussi la victoire qu'elle avait effacée. L'historique vit le temps
   de la page. */
const PAS_MAX = 80;
let avantPas = [], apresPas = [], fige = null;
function photo(){ return { cle: cleNiveau(), niveau: JSON.stringify(D) }; }
function oublierPas(){ avantPas = []; apresPas = []; fige = photo(); }
function revenir(de, vers){
  if (glisse || !de.length) return;
  vers.push(photo());
  D = JSON.parse(de.pop().niveau); LV[SLOT] = D;
  if (D.sol.length){ const s = simuler(D, D.sol); if (!s || !s.win) D.sol = []; }
  mesure = null; mesureCle = null;
  fermerFiche(); lacherPiece();
  oublierLien();
  alerte([]);
  enregistrer();
  dessinerTout();
}
function annuler(){ revenir(avantPas, apresPas); }
function refaire(){ revenir(apresPas, avantPas); }

/* « 50 % » de quoi ? Dans le jeu, 100 % est le soleil tout entier (Le grand marché) : l'atelier,
   qui n'a pas de phrase pour le dire, n'écrit en % que si tous les soleils valent 1. */
const soleilsEntiers = function(){ return D.suns.every(function(s){ return !s.val; }); };
/* Tout changement du plateau ou de la boîte efface la victoire : la solution
   gardée ne prouve plus rien. */
function change(){
  if (!soleilsEntiers()) D.targets.concat(D.gates).forEach(function(t){ if (t.disp && t.disp.indexOf('%') > 0) delete t.disp; });
  if (!fige || fige.cle !== cleNiveau()){
    if (fige){ avantPas.push(fige); if (avantPas.length > PAS_MAX) avantPas.shift(); apresPas = []; }
    D.sol = [];
    mesure = null; mesureCle = null;
    oublierLien();
  }
  alerte([]);   /* une alerte d'avant (« aucune pièce »…) ne vaut plus (revue Codex, D4) */
  enregistrer();
  dessinerTout();
}
/* Le lien affiché doit TOUJOURS être celui du niveau affiché : toute retouche
   (plateau, boîte, solution, avis, prénom, titre) l'efface avec son QR code ; il
   faut le recréer (revue Codex 18/12, B2 : l'ancien avis, l'ancien plateau
   partaient encore). */
let genLien = 0;   /* change à chaque lien affiché ou effacé : une réponse de copie
                       arrivée après coup ne ressuscite jamais un ancien partage (A5) */
function oublierLien(){
  genLien++;
  $('ellien').hidden = true;
  $('elurl').value = '';
  $('elqr').innerHTML = '';
  $('elqrbtn').hidden = false;
  direLien([]);
}
/* Les messages du lien vivent DANS le bloc du lien, juste au-dessus du champ :
   écrits en haut de page, ils étaient remontés hors de l'écran par le défilement
   qui amène le lien (contre-avis Codex 18/12, A3/A6). */
function direLien(lignes, classe){
  const z = $('elliendit');
  z.innerHTML = lignes.map(function(l){ return '<span class="ligne ' + (classe || 'info') + '">' + l + '</span>'; }).join('');
  z.hidden = !lignes.length;
}
function afficherLien(url){
  genLien++;
  $('ellien').hidden = false;
  $('elurl').value = url;
  $('elqr').innerHTML = '';
  $('elqrbtn').hidden = false;
  direLien([]);
}

function sensSoleil(x, y){
  if (x === 0) return 1;
  if (x === D.cols - 1) return 3;
  if (y === 0) return 2;
  if (y === D.rows - 1) return 0;
  return 1;
}

function memeValeur(a, c){ return a && c ? feq(a, c) : !a && !c; }
/* L'objet que l'on tient, posé en (x, y) avec ses réglages. */
function objetTenu(x, y){
  if (outil === 'sun'){
    const s = { x: x, y: y, dir: sens === null ? sensSoleil(x, y) : sens };
    if (!memeValeur(valeurSoleil, [1,1])) s.val = valeurSoleil.slice();
    return s;
  }
  if (outil === 'target'){
    const t = { x: x, y: y, need: fraction.slice() };
    if (porte !== null) t.porte = porte;
    if (ecriture && PN.aDecimale(fraction)) t.disp = PN.ecrire(fraction, ecriture);
    return t;
  }
  if (outil === 'gate'){
    /* « h » est le sens par défaut, il ne s'écrit pas */
    const g = { x: x, y: y, max: fraction.slice() };
    if (sensPasse === 'v') g.sens = 'v';
    if (ecriture && PN.aDecimale(fraction)) g.disp = PN.ecrire(fraction, ecriture);
    return g;
  }
  if (outil === 'fixe') return [JSON.parse(JSON.stringify(piece)), x, y];
  return outil === 'fruit' && valeurFruit ? [x, y, valeurFruit.slice()] : [x, y];
}
const PLEIN = {
  sun: [B.soleils, 'Trois soleils au plus.'], target: [B.maisons, 'Six maisons au plus.'],
  fruit: [B.fruits, 'Six fruits au plus.'], gate: [B.passes, 'Six passes au plus.'], rock: [Infinity, ''],
  fixe: [B.scellees, 'Quatre pièces scellées au plus.']
};
function poser(x, y){
  if (objetEn(x, y)) return;
  const l = D[TAB[outil]], plein = PLEIN[outil];
  if (l.length >= plein[0]) return alerte([plein[1]], 'elerr');
  l.push(objetTenu(x, y));
  if (sceller){ D.tools.splice(sceller.i, 1); lacherPiece(); }
  change();
}
/* La pièce prise dans la boîte pour être scellée : posée, ou reposée, on rend l'outil d'avant. */
function lacherPiece(){
  if (sceller) reprendre(sceller.avant);
  sceller = null;
}

/* ===================== La fiche d'un objet posé =====================
   Toucher un objet ouvre ses réglages, qui sont CEUX de l'outil : on « prend en main »
   ses valeurs, et chaque réglage touché réécrit l'objet. Fermer rend l'outil d'avant ;
   « Copier » le garde, prêt à être posé ailleurs. */
function reglages(){ return { outil: outil, fraction: fraction, soleil: valeurSoleil, fruit: valeurFruit, porte: porte, passe: sensPasse, sens: sens, ecriture: ecriture, piece: piece }; }
function reprendre(r){ outil = r.outil; fraction = r.fraction; valeurSoleil = r.soleil; valeurFruit = r.fruit; porte = r.porte; sensPasse = r.passe; sens = r.sens; ecriture = r.ecriture; piece = r.piece; autre = false; }
function ouvrirFiche(x, y){
  const o = objetEn(x, y), e = D[TAB[o.type]][o.i];
  fermerFiche(); lacherPiece();
  main = reglages();
  autre = false;
  choisi = [x, y];
  volet = 'decor';
  outil = o.type;
  if (o.type === 'sun'){ sens = e.dir; valeurSoleil = e.val ? e.val.slice() : [1,1]; }
  else if (o.type === 'target'){ fraction = e.need.slice(); ecriture = PN.ecritureDe(e.need, e.disp); porte = e.porte === undefined ? null : e.porte; }
  else if (o.type === 'gate'){ fraction = e.max.slice(); ecriture = PN.ecritureDe(e.max, e.disp); sensPasse = e.sens || 'h'; }
  else if (o.type === 'fruit') valeurFruit = e[2] ? e[2].slice() : null;
  else if (o.type === 'fixe') piece = e[0];
}
function fermerFiche(garder){
  if (!choisi) return;
  if (!garder) reprendre(main);
  choisi = null; main = null;
}
function supprimer(x, y){
  const o = objetEn(x, y);
  if (!o) return;
  fermerFiche();
  D[TAB[o.type]].splice(o.i, 1);
  change();
}
/* un réglage touché : l'objet de la fiche le prend tout de suite */
function regler(){
  if (!choisi) return dessinerPalette();
  const o = objetEn(choisi[0], choisi[1]);
  D[TAB[o.type]][o.i] = objetTenu(choisi[0], choisi[1]);
  change();
}

function toucherCase(x, y){
  const o = objetEn(x, y);
  if (o && outil === 'gomme') return supprimer(x, y);
  if (o){
    /* retoucher l'objet dont la fiche est ouverte la referme */
    if (choisi && choisi[0] === x && choisi[1] === y) fermerFiche(); else ouvrirFiche(x, y);
    alerte([]);
    return dessinerTout();
  }
  /* fiche ouverte : toucher ailleurs la ferme, sans rien poser par surprise */
  if (choisi){ fermerFiche(); return dessinerTout(); }
  if (outil !== 'gomme') poser(x, y);
}

/* ===================== Glisser (23/12/2026, demande de Gwenael) =====================
   Même règle que dans le jeu (ui.js) : c'est le MOUVEMENT qui tranche. Un toucher qui ne
   bouge pas règle ; un toucher qui dépasse le seuil déplace. Un objet venu du plateau ne
   se perd jamais : lâché dehors ou sur une case prise, il rentre chez lui. On peut aussi
   tirer un objet depuis la palette. Pendant le geste, l'objet est vraiment dans la case
   visée : les rayons suivent. Seul le dessin est refait, jamais les cases : retirer la case
   d'où part le doigt couperait le geste. */
const SEUIL = 10;
let glisse = null, apresGlisse = false;
function caseSousDoigt(cx, cy){
  const r = $('elplateau').getBoundingClientRect();
  const x = Math.floor((cx - r.left) / r.width * D.cols), y = Math.floor((cy - r.top) / r.height * D.rows);
  return x < 0 || y < 0 || x >= D.cols || y >= D.rows ? null : [x, y];
}
function mettre(o, x, y){
  const e = D[TAB[o.type]][o.i];
  if (o.type === 'fixe'){ e[1] = x; e[2] = y; } else if (Array.isArray(e)){ e[0] = x; e[1] = y; } else { e.x = x; e.y = y; }
}
function debutGlisse(ev, quoi){
  if (glisse) return;                       /* un second doigt ne prend rien */
  apresGlisse = false;
  if (ev.button) return;
  glisse = Object.assign({ id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, actif: false, cible: null, refus: null }, quoi);
}
function leverObjet(){
  const g = glisse;
  g.actif = true;
  if (g.neuf){ fermerFiche(); lacherPiece(); outil = g.neuf; dessinerPalette(); }
  else {
    const vu = choisi && choisi[0] === g.depuis[0] && choisi[1] === g.depuis[1];
    if (!vu) fermerFiche();
    g.objet = objetEn(g.depuis[0], g.depuis[1]);
  }
  if (g.neuf){
    g.fantome = document.createElement('div');
    g.fantome.className = 'fantome elfantome';
    g.fantome.innerHTML = icone(g.neuf);
    document.body.appendChild(g.fantome);
  }
  document.body.classList.add('entirage');
}
function suivreGlisse(ev){
  const g = glisse;
  if (!g || ev.pointerId !== g.id) return;
  if (!g.actif){
    if (Math.hypot(ev.clientX - g.x0, ev.clientY - g.y0) < SEUIL) return;
    leverObjet();
  }
  if (g.fantome){ g.fantome.style.left = ev.clientX + 'px'; g.fantome.style.top = ev.clientY + 'px'; }
  const c = caseSousDoigt(ev.clientX, ev.clientY), cle = String(c);
  if (cle === g.cle) return;
  g.cle = cle;
  if (g.neuf) retirerEssai(g); else mettre(g.objet, g.depuis[0], g.depuis[1]);
  const libre = c && (!objetEn(c[0], c[1]) || (g.depuis && c[0] === g.depuis[0] && c[1] === g.depuis[1]));
  g.cible = libre ? c : null;
  g.refus = c && !libre ? c : null;
  /* un seul objet, à sa taille, dans la case visée : une copie volante le montrait en double et
     cachait le plateau (24/12/2026, remarque de Gwenael) ; le cadre suffit à dire où il va */
  if (g.neuf && g.cible) essayer(g, c); else if (g.cible) mettre(g.objet, c[0], c[1]);
  if (g.fantome) g.fantome.hidden = Boolean(g.essai);
  redessiner();
}
/* L'objet tiré de la palette entre pour de vrai dans la case visée, le temps du geste. */
function essayer(g, c){
  const l = D[TAB[g.neuf]];
  if (l.length >= PLEIN[g.neuf][0]) return;
  g.essai = objetTenu(c[0], c[1]);
  l.push(g.essai);
}
function retirerEssai(g){
  const l = D[TAB[g.neuf]], i = l.indexOf(g.essai);
  if (i >= 0) l.splice(i, 1);
  g.essai = null;
}
function finGlisse(ev, abandon){
  const g = glisse;
  if (!g || (ev && ev.pointerId !== undefined && ev.pointerId !== g.id)) return;
  glisse = null;
  if (!g.actif) return;                     /* simple toucher : le clic fait son travail */
  apresGlisse = !abandon;
  if (g.neuf){ g.fantome.remove(); retirerEssai(g); }
  document.body.classList.remove('entirage');
  const c = abandon ? null : g.cible;
  if (g.neuf){ if (c) poser(c[0], c[1]); else dessinerTout(); return; }
  const v = c || g.depuis;
  mettre(g.objet, v[0], v[1]);
  if (choisi) choisi = [v[0], v[1]];
  change();
}
/* ===================== Pièces de la boîte ===================== */
function tourner(d){
  const r = function(v){ return (v + 1) % 4; };
  const n = JSON.parse(JSON.stringify(d));
  if (n.ins) n.ins = n.ins.map(r);
  if (n.outs) n.outs = n.outs.map(r);
  if (n['in'] !== undefined) n['in'] = r(n['in']);
  if (n.out !== undefined) n.out = r(n.out);
  return n;
}
function formeEtTour(d){
  const fs = FORMES[d.t];
  for (let f = 0; f < fs.length; f++){
    let c = fs[f];
    for (let r = 0; r < 4; r++){
      if (JSON.stringify(c) === JSON.stringify(d)) return { f: f, r: r };
      c = tourner(c);
    }
  }
  return { f: 0, r: 0 };
}
/* Tous les sens d'une pièce, montrés d'un coup (24/12/2026, demande de Gwenael) : 8 miroirs,
   8 prismes ÷3, 12 des autres ; ceux où le rayon arrive du même côté se suivent. */
const SENS = {};
PIECES.forEach(function(t){
  SENS[t] = [0, 1, 2, 3].reduce(function(l, r){
    return l.concat(FORMES[t].map(function(d){ for (let k = 0; k < r; k++) d = tourner(d); return d; }));
  }, []);
});
function direSens(d){   /* pour un lecteur d'écran */
  const mot = function(l){ return l.map(function(k){ return ['le haut', 'la droite', 'le bas', 'la gauche'][k]; }).join(' et '); };
  return PNAME[d.t] + ' : arrive vers ' + mot(d.ins || [d['in']]) + ', repart vers ' + mot(d.outs || [d.out]);
}
function changerForme(d){
  const ft = formeEtTour(d), fs = FORMES[d.t];
  let c = fs[(ft.f + 1) % fs.length];
  for (let r = 0; r < ft.r; r++) c = tourner(c);
  return c;
}

/* ===================== Dessin ===================== */
function contour(c, classe){
  return '<rect class="' + classe + '" x="' + (c[0] * CS + 3) + '" y="' + (c[1] * CS + 3) + '" width="' + (CS - 6) + '" height="' + (CS - 6) + '" rx="12"/>';
}
function dessinPlateau(sim){
  const W = D.cols * CS, H = D.rows * CS;
  /* le paysage du monde, comme quand on joue (Gwenael, 25/12/2026) ; immobile pendant qu'on construit */
  /* l'écran de jeu, caché, dessine le même fond : la lueur du volcan prend ici un nom à elle */
  let s = fondSVG(D.w, W, H, false).replace(/lueurvolcan/g, 'lueurvolcan-el');
  for (let i = 1; i < D.cols; i++) s += '<line class="gridline" x1="' + (i * CS) + '" y1="0" x2="' + (i * CS) + '" y2="' + H + '"/>';
  for (let j = 1; j < D.rows; j++) s += '<line class="gridline" x1="0" y1="' + (j * CS) + '" x2="' + W + '" y2="' + (j * CS) + '"/>';
  const ftype = fruitDuMonde(D.w);
  D.fruits.forEach(function(f){ s += fruitSVG(ftype, f[0], f[1], !!(sim && sim.fruits.has(f[0] + ',' + f[1]))); });
  /* les murs se soudent dès la construction, comme dans le jeu */
  const voisins = { roc: new Set(D.rocks.map(function(r){ return r[0] + ',' + r[1]; })), cols: D.cols, rows: D.rows };
  D.rocks.forEach(function(r, i){ s += obstacleSVG(D.w)(r[0], r[1], i, voisins); });
  D.gates.forEach(function(g){ s += gateSVG(g); });
  if (sim) sim.segs.forEach(function(sg){
    const x1 = (sg.x1 + .5) * CS, y1 = (sg.y1 + .5) * CS, x2 = (sg.x2 + .5) * CS, y2 = (sg.y2 + .5) * CS;
    if (Math.abs(x1 - x2) < 1 && Math.abs(y1 - y2) < 1) return;
    const c = fcol(sg.val);
    s += '<line class="beam" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c +
      '" stroke-width="' + fwidth(sg.val) + '" style="filter:drop-shadow(0 0 5px ' + c + ')"/>';
  });
  /* la valeur d'un fruit marqué se peint APRÈS les rayons, comme dans le jeu */
  D.fruits.forEach(function(f){ s += fruitValSVG(f[0], f[1], f[2]); });
  D.fixed.forEach(function(f){
    const fl = sim && sim.flows[f[1] + ',' + f[2]];
    s += '<g transform="translate(' + f[1] * CS + ',' + f[2] * CS + ')">' + (fl ? pieceFlow(f[0], fl) : pieceStatic(f[0])) + fixedFrame() + '</g>';
  });
  D.suns.forEach(function(su){ s += sunSVG(su, D.w); });
  D.targets.forEach(function(t, i){
    s += targetSVG(t, sim ? sim.stats.find(function(st){ return st.i === i; }) : null,
      D.targets.length > 1 ? LETTRES_CASES[i] : '', i, D.w);
  });
  if (choisi && !(glisse && glisse.actif)) s += contour(choisi, 'elchoisi');
  if (glisse && glisse.cible) s += contour(glisse.cible, 'elcible');
  if (glisse && glisse.refus) s += contour(glisse.refus, 'elcible non');
  return s;
}
/* Le plateau et la barre restent à l'écran quand on descend dans les outils, sauf si le
   plateau est si haut qu'il ne laisserait plus de place. */
function coller(){
  const c = document.querySelector('.elcolplateau'), h = c.offsetHeight, haut = window.innerHeight;
  const colle = h > 0 && 60 + h + 56 + 150 <= haut;
  $('elconstruire').classList.toggle('colle', colle);
  $('elconstruire').style.setProperty('--el-sous', (60 + h) + 'px');
}
/* pendant un glissement : le dessin seulement, les cases restent en place */
function redessiner(){ $('eldessin').innerHTML = dessinPlateau(simuler(D, [])); }
function dessinerPlateau(){
  const sv = $('elplateau');
  const W = D.cols * CS, H = D.rows * CS;
  const sim = simuler(D, []);
  sv.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  sv.style.aspectRatio = W + ' / ' + H;
  let s = '<g id="eldessin">' + dessinPlateau(sim) + '</g>';
  for (let y = 0; y < D.rows; y++) for (let x = 0; x < D.cols; x++){
    const o = objetEn(x, y);
    s += '<rect class="elcase' + (o ? ' prise' : '') + '" role="button" tabindex="0" data-x="' + x + '" data-y="' + y + '" x="' + (x * CS) +
      '" y="' + (y * CS) + '" width="' + CS + '" height="' + CS + '"><title>' +
      (o ? nomObjet(o.type) : 'Case vide') + '</title></rect>';
  }
  sv.innerHTML = s;

  /* Ce que les maisons reçoivent, plateau nu : l'image que verra le joueur. */
  const e = $('eletat');
  /* l'aide se lit SOUS le plateau : dessus, elle passait sur le soleil et son rayon */
  if (!D.suns.length || !D.targets.length){
    e.innerHTML = '<span class="aposer">' + (D.suns.length ? 'Pose une maison : choisis-la' : 'Pose un soleil : choisis-le') + ' dans Décor</span>';
    return;
  }
  if (!sim){ e.innerHTML = ''; return; }
  if (sim.win){
    e.innerHTML = '<span class="bad">Les maisons sont déjà servies sans aucune pièce : barre le chemin du rayon.</span>';
    return;
  }
  const noms = LETTRES_CASES;
  e.innerHTML = '<span class="doux">Sans pièce : ' + sim.stats.map(function(x){
    const nm = D.targets.length > 1 ? 'maison ' + noms[x.i] : 'la maison';
    if (x.st === 'none') return nm + ' dans le noir';
    if (x.st === 'multi') return nm + ' reçoit plusieurs rayons';
    if (x.st === 'ok') return nm + ' déjà servie';
    return nm + ' reçoit ' + fstr(x.got);
  }).join(' · ') + '</span>';
}

function dessinerPalette(){
  const sel = selecteurDe(document.activeElement);
  dessinerPaletteBrut();
  rendreFocus(sel);
}
const dispTenu = function(){ return ecriture && PN.aDecimale(fraction) ? PN.ecrire(fraction, ecriture) : undefined; };
/* l'objet qu'on poserait avec l'outil t, en petit */
function icone(t){
  if (t === 'sun') return ico(sunSVG({ x: 0, y: 0, dir: sens === null ? 1 : sens, val: valeurSoleil }, D.w));
  if (t === 'target') return ico(targetSVG({ x: 0, y: 0, need: fraction, disp: dispTenu(), porte: porte === null ? undefined : porte }, null, '', 0, D.w));
  if (t === 'rock') return ico(obstacleSVG(D.w)(0, 0, 0));
  if (t === 'fruit') return ico(fruitSVG(fruitDuMonde(D.w), 0, 0, false) + fruitValSVG(0, 0, valeurFruit));
  if (t === 'fixe') return ico(pieceStatic(piece) + fixedFrame());
  if (t === 'gate') return ico(gateSVG({ x: 0, y: 0, max: fraction, disp: dispTenu(), sens: sensPasse }));
  return ico('<g fill="none" stroke="#ffb3a8" stroke-width="8" stroke-linecap="round"><path d="M30 30 L70 70 M70 30 L30 70"/></g>');
}
/* une rangée de boutons : [valeur écrite dans data-…, contenu, choisi ?] */
function choix(cle, l, classe){
  return '<div class="elchoix' + (classe ? ' ' + classe : '') + '">' + l.map(function(c){
    return '<button type="button" data-' + cle + '="' + c[0] + '" aria-pressed="' + Boolean(c[2]) + '"' + (c[3] ? ' aria-label="' + c[3] + '"' : '') + '>' + c[1] + '</button>';
  }).join('') + '</div>';
}
/* les valeurs offertes, plus celle de l'objet s'il en porte une autre (niveau reçu) */
function valeurs(cle, l, v){
  const hors = !l.some(function(f){ return memeValeur(f, v); }), listes = AUTRE && (hors || autre);
  const boutons = (hors && !AUTRE ? l.concat([v]) : l).map(function(f){
    return [f ? f[0] + '/' + f[1] : '', f ? fracHtml(f) : 'simple', !listes && memeValeur(f, v)]; });
  let h = choix(cle, boutons).slice(0, -6) + (AUTRE ? '<button type="button" class="elautre" data-autre="1" aria-pressed="' + listes + '">Autre…</button>' : '') + '</div>';
  if (listes){
    const f = v || [1, 2], liste = function(id, max, x, nom){
      let o = '';
      for (let i = 1; i <= max; i++) o += '<option' + (i === x ? ' selected' : '') + '>' + i + '</option>';
      return '<select id="' + id + '" data-cle="' + cle + '" aria-label="' + nom + '">' + o + '</select>';
    };
    h += '<div class="elautrefrac">' + liste('elnum', Math.min(B.num, f[1] * PLAFOND), f[0], 'Le nombre du haut') + '<i></i>' + liste('elden', B.den, f[1], 'Le nombre du bas') + '</div>';
  }
  return h;
}
/* au-dessus de 1 : seulement avec les loupes, comme dans la liste des fractions */
const PLAFOND = P.loupes ? 3 : 1;
/* Comment la valeur s'écrit : 1/2, 2/4, 3/6 (après les pitons), 0,5 et 50 % (après le marché). */
function ecrituresHtml(quoi){
  const r = red(fraction), l = [];
  const ajoute = function(f){
    if (f[1] <= B.den && f[0] <= B.num && !l.some(function(c){ return c[0] === f[0] + '/' + f[1]; }))
      l.push([f[0] + '/' + f[1], fracHtml(f), !dispTenu() && f[0] === fraction[0] && f[1] === fraction[1]]);
  };
  ajoute(r);
  if (P.passe && r[1] > 1) [2, 3].forEach(function(k){ ajoute([r[0] * k, r[1] * k]); });
  ajoute(fraction);
  if ((P.marche || dispTenu()) && PN.aDecimale(r)) (soleilsEntiers() ? [1, 2] : [1]).forEach(function(e){
    const t = PN.ecrire(r, e);
    if (t !== String(r[0]) || r[1] > 1) l.push([e, t, dispTenu() === t]);
  });
  return l.length > 1 ? titreReglage(quoi) + choix('ecrit', l) : '';
}
/* flèches dessinées : ↻ ⇄ ↔ ↕ deviennent minces, ou des emojis, sur iPhone */
const FLECHES = { tourner: 'M20 5v5h-5 M19.4 10a8 8 0 1 0 .3 5', forme: 'M4 8h15l-4-4 M20 16H5l4 4', h: 'M3 12h18 M7 8l-4 4 4 4 M17 8l4 4-4 4', v: 'M12 3v18 M8 7l4-4 4 4 M8 17l4 4 4-4' };
const fleche = function(nom){ return '<svg class="elfl" viewBox="0 0 24 24" aria-hidden="true"><path d="' + FLECHES[nom] + '"/></svg>'; };
const titreReglage = function(t){ return '<p class="elaide">' + t + '</p>'; };
function reglagesHtml(){
  if (outil === 'target') return titreReglage('La part que la maison demande :') + valeurs('frac', FRACTIONS, fraction) + ecrituresHtml('Écrit sur la maison :') +
    (COTES.length ? titreReglage('Le rayon peut entrer par :') + choix('porte', COTES.map(function(c){
      return [c[0] === null ? '' : c[0], c[1], c[0] === porte]; }), 'cotes') : '');
  if (outil === 'gate') return titreReglage('La passe laisse passer les rayons jusqu’à :') + valeurs('frac', FRACTIONS, fraction) + ecrituresHtml('Écrit sur la passe :') +
    titreReglage('Le rayon la traverse :') + choix('sens', [['h', fleche('h') + 'de gauche à droite', sensPasse === 'h'], ['v', fleche('v') + 'de haut en bas', sensPasse === 'v']], 'cotes');
  if (outil === 'fixe') return (choisi ? '' : titreReglage('<b>Touche une case vide</b> pour sceller cette pièce : le joueur ne pourra pas la bouger.')) +
    choix('piece', [['tourner', fleche('tourner') + 'Tourner']].concat(FORMES[piece.t].length > 1 ? [['forme', fleche('forme') + 'Changer la forme']] : []), 'cotes');
  if (outil === 'sun') return (choisi ? titreReglage('Son rayon part vers :') + choix('dir', [['0', '↑', sens === 0, 'le haut'],
      ['1', '→', sens === 1, 'la droite'], ['2', '↓', sens === 2, 'le bas'], ['3', '←', sens === 3, 'la gauche']], 'cotes') : '') +
    (VALEURS_SOLEIL.length > 1 || !memeValeur(valeurSoleil, [1,1]) ? titreReglage('Son rayon vaut :') + valeurs('soleil', VALEURS_SOLEIL, valeurSoleil) : '');
  if (outil === 'fruit' && (VALEURS_FRUIT.length > 1 || valeurFruit)) return titreReglage(nomObjet('fruit') + ' simple : tout rayon ' + (feminin() ? 'la' : 'le') + ' cueille. ' + nomObjet('fruit') + ' marqué' + (feminin() ? 'e' : '') + ' : seulement un rayon de cette valeur.') +
    valeurs('fruit', VALEURS_FRUIT, valeurFruit);
  return '';
}
function dessinerPaletteBrut(){
  const obj = ['sun', 'target', 'rock', 'fruit'].concat(P.passe ? ['gate'] : []).concat(['gomme']);
  $('elpalette').hidden = Boolean(choisi);
  $('elfiche').hidden = !choisi;
  $('elpalette').innerHTML = obj.map(function(t){
    return '<button type="button" data-outil="' + t + '" aria-pressed="' + (outil === t) + '">' + icone(t) +
      '<span' + (nomObjet(t).length > 7 ? ' class="long"' : '') + '>' + nomObjet(t) + '</span></button>';
  }).join('');
  if (choisi){
    const o = objetEn(choisi[0], choisi[1]);
    $('elfiche').innerHTML = icone(outil) + '<b>' + nomObjet(o.type) + (o.type === 'target' && D.targets.length > 1 ? ' ' + LETTRES_CASES[o.i] : '') + '</b>' +
      '<button type="button" class="elbtn mini" data-fiche="copier">Copier</button>' +
      '<button type="button" class="elbtn mini danger" data-fiche="supprimer">Supprimer</button>' +
      '<button type="button" class="elbtn mini" data-fiche="fermer" aria-label="Fermer les réglages">✓</button>';
    $('elreglage').innerHTML = reglagesHtml() || titreReglage('Glisse-le pour le déplacer.');
    return;
  }
  $('elreglage').innerHTML = (outil === 'fixe' ? '' : outil === 'gomme' ? titreReglage('Touche un objet du plateau pour l’enlever.')
    : titreReglage('<b>Touche une case vide</b> pour poser. Ensuite, <b>glisse</b> l’objet pour le déplacer, <b>touche-le</b> pour le régler.')) + reglagesHtml();
}

function dessinerBoite(){
  $('elboiteaide').textContent = D.tools.length >= B.pieces ? B.pieces + ' pièces au plus.' : 'Ajoute les pièces que le joueur pourra poser :';
  $('elajout').innerHTML = PIECES.map(function(t){
    return '<button type="button" data-famille="' + t + '" aria-pressed="' + (t === famille) + '">' +
      ico(pieceStatic(FORMES[t][0])) + '<span>' + PNAME[t] + '</span></button>';
  }).join('');
  $('elsens').className = SENS[famille].length > 8 ? 'six' : '';
  $('elsens').innerHTML = SENS[famille].map(function(d, i){
    return '<button type="button" data-piece="' + i + '"' + (D.tools.length >= B.pieces ? ' disabled' : '') + ' aria-label="' + direSens(d) + '">' + ico(pieceStatic(d)) + '</button>';
  }).join('');
  $('elboite').innerHTML = D.tools.length ? D.tools.map(function(d, i){
    return '<div class="elpiece"><svg viewBox="0 0 100 100" aria-hidden="true">' + pieceStatic(d) + '</svg>' +
      '<span>' + PNAME[d.t] + '</span><div class="elpiecebtn">' +
      (P.marche ? '<button type="button" data-sceller="' + i + '" aria-label="Sceller sur le plateau" title="Sceller sur le plateau">🔒</button>' : '') +
      '<button type="button" data-retirer="' + i + '" aria-label="Retirer la pièce">✕</button></div></div>';
  }).join('') : '<p class="elaide">Aucune pièce.</p>';
  $('elprochain').textContent = PROCHAIN ? 'Bientôt : ' + PROCHAIN + '.' : '';
}

function dessinerReglages(){
  $('elcolval').textContent = D.cols + ' colonnes';
  $('elrowval').textContent = D.rows + ' rangées';
  $('elcolmoins').disabled = D.cols <= B.colsMin; $('elcolplus').disabled = D.cols >= B.colsMax;
  $('elrowmoins').disabled = D.rows <= B.rowsMin; $('elrowplus').disabled = D.rows >= B.rowsMax;
  $('elmondes').innerHTML = MONDES_OUVERTS.map(function(w){
    const W = WORLDS.find(function(x){ return x.id === w; });
    return '<button type="button" data-monde="' + w + '" aria-pressed="' + (D.w === w) + '">' + W.label + '</button>';
  }).join('');
  $('elunivers').innerHTML = UNIVERS_OUVERTS.map(function(w){
    return '<button type="button" data-monde="' + w + '" aria-pressed="' + (D.w === w) + '">' + UNIVERS[w].label + '</button>';
  }).join('');
  $('elannuler').disabled = !avantPas.length;
  $('elrefaire').disabled = !apresPas.length;
}
function dessinerVolets(){
  ['decor', 'boite', 'plateau'].forEach(function(v){
    $('elvolet' + v).setAttribute('aria-pressed', String(v === volet));
    $('elpan' + v).hidden = v !== volet;
  });
  $('elvoletboite').textContent = 'Pièces (' + D.tools.length + ')';
}

/* Le focus survit aux redessins (revue Codex des ateliers, G13) : un plateau ou
   une boîte réécrits par innerHTML renvoyaient le focus au <body>, et l'on
   perdait sa place au clavier. On retient l'élément par son id ou ses data-*,
   puis on rend le focus à son remplaçant. */
function selecteurDe(a){
  if (!a || a === document.body || !a.getAttribute) return null;
  if (a.id) return '#' + CSS.escape(a.id);
  const d = Array.prototype.filter.call(a.attributes, function(x){ return /^data-/.test(x.name); })
    .map(function(x){ return '[' + x.name + '="' + CSS.escape(x.value) + '"]'; }).join('');
  return d ? a.tagName.toLowerCase() + d : null;
}
function rendreFocus(sel){
  if (!sel) return;
  const a = document.activeElement;
  if (a && a !== document.body && a.isConnected) return;
  const e = document.querySelector(sel);
  if (e && e.focus){
    e.focus({ preventScroll: true });
    if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest' });
  }
}

function dessinerTout(){
  const sel = selecteurDe(document.activeElement);
  dessinerPlateau(); dessinerPalette(); dessinerBoite(); dessinerReglages(); dessinerVolets(); dessinerEtapes();
  coller();
  rendreFocus(sel);
}

function etape(nom, numero, mot, faite){
  const b = $('eltab' + nom);
  b.textContent = faite ? '✓ ' + mot : numero + ' · ' + mot;
  if (faite) b.setAttribute('aria-label', mot + ', étape faite'); else b.removeAttribute('aria-label');
}
function dessinerEtapes(){
  const gagne = D.sol.length > 0, construit = jouable().length === 0;
  /* une étape FAITE porte une coche à la place de son numéro. (Avant : l'étape
     suivante s'entourait de vert, et personne ne savait pourquoi — 23/12/2026) */
  etape('construire', '1', 'Construire', construit);
  etape('jouer', '2', 'Gagner', gagne);
  $('eltabpartager').classList.toggle('pret', gagne);
  $('eltabjouer').classList.toggle('pret', construit);
}

/* ===================== Mémoire locale : soley-mes-niveaux =====================
   Une clé À PART, jamais soley-save-v5. Relue comme une donnée externe : chaque
   niveau gardé repasse par la validation stricte du lien, le brouillon aussi
   (en mode souple : un brouillon peut être incomplet). */
function lireMemoire(){
  let m = null;
  try { m = JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { m = null; }
  const out = { brouillon: null, niveaux: [] };
  if (!m || typeof m !== 'object') return out;
  if (m.brouillon && typeof m.brouillon === 'object'){
    const v = PN.valider(m.brouillon, true);
    if (v.ok) out.brouillon = v;
  }
  if (Array.isArray(m.niveaux)) m.niveaux.slice(0, MAX_MES_NIVEAUX).forEach(function(e){
    if (!e || typeof e.code !== 'string') return;
    const v = PN.decoder(e.code, true);
    if (v.ok) out.niveaux.push({ code: e.code, titre: v.titre, auteur: v.auteur, difficulte: v.difficulte, dessin: v.dessin,
      ancien: v.ancien });
  });
  /* la signature en cours de choix (anonymat, lieu, adjectif, avis), que le
     format du lien ne sait pas dire : relue avec ses bornes (contre-avis Codex, G3) */
  const g = m.signe;
  if (g && typeof g === 'object'){
    const borne = function(x, n){ return Number.isInteger(x) && x >= 0 && x < n ? x : null; };
    out.signe = { anonyme: g.anonyme === true, nom: borne(g.nom, PN.NOMS_TITRE.length),
      adj: borne(g.adj, PN.ADJ_TITRE.length), estimation: borne(g.estimation, 4),
      pseudo: PN.filtrerTexte(g.pseudo, B.pseudo), libre: PN.filtrerTexte(g.libre, B.titre) };
  }
  return out;
}
function ecrireMemoire(m){
  if (ELEVE){ const e = NiveauxEleves.eleve(); if (!e || e.case !== ELEVE.case) return false; }
  try {
    localStorage.setItem(CLE, JSON.stringify({ v: 1, brouillon: m.brouillon,
      signe: { anonyme: meta.anonyme, nom: meta.nom, adj: meta.adj, estimation: meta.estimation, pseudo: meta.pseudo, libre: meta.libre },
      niveaux: m.niveaux.slice(0, MAX_MES_NIVEAUX).map(function(e){ return { code: e.code }; }) }));
    return true;
  } catch (e) { /* mémoire pleine ou refusée : l'atelier continue sans */ return false; }
}
function enregistrer(){
  fige = photo();
  const m = lireMemoire();
  m.brouillon = PN.versObjet(D, metaLien(0, 0));
  ecrireMemoire(m);
}
function niveauxGardes(){ return lireMemoire().niveaux; }

/* ===================== Jouer son niveau =====================
   Le vrai moteur, sur la place réservée. Gagner, c'est prouver que le niveau
   est possible : la pose gagnante devient la solution du lien. */
function jouable(){
  const pb = [];
  if (!D.suns.length) pb.push('Il faut au moins un soleil.');
  if (!D.targets.length) pb.push('Il faut au moins une maison.');
  if (!D.tools.length) pb.push('Aucune pièce : ajoute-en au moins une.');
  if (!pb.length){
    const sim = simuler(D, []);
    if (sim && sim.win) pb.push('Ton niveau est gagné sans poser aucune pièce : mets un obstacle sur le chemin du rayon.');
  }
  return pb;
}
function onglet(nom){
  ['construire', 'jouer', 'partager'].forEach(function(n){
    $('eltab' + n).setAttribute('aria-pressed', String(n === nom));
  });
}
/* Une victoire constatée par le moteur est gardée tout de suite, même si l'élève
   quitte « Gagner » avant la fenêtre « Lévé ! » (revue Codex 18/12, B1 : toucher
   « Partager » pendant l'animation faisait oublier la victoire). */
function garderVictoire(){
  if (mode !== 'atelier' || !document.body.classList.contains('el-jouer') || cur !== SLOT) return;
  const pl = placements();
  if (!pl.length) return;
  const sim = simuler(D, pl);
  if (!sim || !sim.win) return;
  if (JSON.stringify(D.sol) === JSON.stringify(pl)) return;
  D.sol = pl;
  mesure = null; mesureCle = null;
  oublierLien();
  enregistrer();
}
/* La victoire est gardée AU MOMENT où le moteur la constate (début de la
   célébration), pas seulement quand on quitte « Gagner » : recharger la page ou
   retoucher « Gagner » pendant l'animation la faisait encore perdre (contre-avis
   Codex 18/12, A2). startCelebration est une fonction globale d'engine.js. */
const celebrerMoteur = startCelebration;
startCelebration = function(){
  garderVictoire();
  return celebrerMoteur.apply(this, arguments);
};
function allerConstruire(){
  garderVictoire();
  clearCeleb();
  $('winov').classList.remove('show');
  document.body.classList.remove('el-jouer');
  show('elconstruire'); onglet('construire');
  dessinerTout();
}
function allerJouer(){
  finGlisse(null, true); fermerFiche(); lacherPiece();
  const pb = jouable();
  if (pb.length){ alerte(pb, 'elerr'); return false; }
  alerte([]);
  LV[SLOT] = D;
  document.body.classList.add('el-jouer');
  openLevel(SLOT);
  $('pname').innerHTML = '';
  $('pname').append(meta.titre || 'Mon niveau');
  $('introline').textContent = 'Gagne ton propre niveau : c’est la preuve qu’il est possible !';
  onglet('jouer');
  return true;
}
function placements(){
  return Object.keys(state.placed).map(function(k){
    const p = k.split(','); return [state.placed[k].ti, +p[0], +p[1]];
  }).sort(function(a, c){ return a[0] - c[0]; });
}
/* La victoire du jeu ouvre #winov : c'est notre signal, sans toucher au moteur. */
new MutationObserver(function(){
  if (!$('winov').classList.contains('show')) return;
  if (mode === 'partage') return finPartage();
  if (!document.body.classList.contains('el-jouer')) return;
  D.sol = placements();
  mesure = null; mesureCle = null;
  oublierLien();
  enregistrer();
  dessinerEtapes();
  $('elwintexte').textContent = 'Ton niveau est possible : tu l’as gagné avec ' + D.sol.length +
    ' pièce' + (D.sol.length > 1 ? 's' : '') + '. Cette solution est gardée.';
  $('elwinbtns').innerHTML =
    '<button type="button" class="elbtn primaire" id="elwinpartager">Vérifier et partager</button>' +
    '<button type="button" class="elbtn" id="elwinrejouer">Essayer une autre solution</button>' +
    '<button type="button" class="elbtn" id="elwinmodifier">Modifier le niveau</button>';
}).observe($('winov'), { attributes: true, attributeFilter: ['class'] });

function rejouer(){
  clearCeleb();
  $('winov').classList.remove('show');
  state.placed = {}; state.sel = null; overlayShown = false;
  redraw();
}
$('elwinbtns').addEventListener('click', function(ev){
  const id = ev.target.closest('button') && ev.target.closest('button').id;
  if (id === 'elwinpartager'){ $('winov').classList.remove('show'); allerPartager(); }
  else if (id === 'elwinrejouer') rejouer();
  else if (id === 'elwinmodifier') allerConstruire();
  else if (id === 'elwinmien') quitterPartage();
  else if (id === 'elwinjeu') location.href = 'soley.html' + (modeClasse ? '?classe' : '');
});

/* ===================== Vérifier, signer, partager ===================== */
function allerPartager(){
  finGlisse(null, true); fermerFiche(); lacherPiece();
  garderVictoire();
  clearCeleb();
  $('winov').classList.remove('show');
  document.body.classList.remove('el-jouer');
  show('elpartager'); onglet('partager');
  alerte([]);
  dessinerPartager();
  if (D.sol.length && !PN.digne(D, simuler).length) lancerSolveur();
}

function cleNiveau(){ return JSON.stringify([D.w, D.cols, D.rows, D.suns, D.targets, D.rocks, D.fruits, D.gates, D.fixed, D.tools]); }

function lancerSolveur(){
  const cle = cleNiveau();
  if (mesureCle === cle && (mesure || travail)) return;
  if (travail){ try { travail.terminate(); } catch (e) {} travail = null; }
  mesure = null; mesureCle = cle;
  const niveau = JSON.parse(JSON.stringify(D));
  const fin = function(m){ travail = null; if (mesureCle === cle){ mesure = m; dessinerPartager(); } };
  const progres = function(n){
    const p = $('elprogres'); if (p) p.value = Math.min(1, n / BUDGET);
  };
  let w = null;
  try { w = new Worker('soley/js/solveur-worker.js'); } catch (e) { w = null; }
  if (w){
    travail = w;
    w.onmessage = function(ev){
      if (ev.data.type === 'progres') progres(ev.data.n);
      else if (ev.data.type === 'fin'){ w.terminate(); fin(ev.data.mesure); }
      else { w.terminate(); travail = null; solveurIci(niveau, fin); }
    };
    w.onerror = function(){ w.terminate(); travail = null; solveurIci(niveau, fin); };
    w.postMessage({ niveau: niveau, budget: BUDGET, delai: DELAI });
  } else solveurIci(niveau, fin);
  dessinerPartager();
}
/* Repli sans Worker : le solveur dans la page, budget réduit, et le moteur
   rendu tel qu'on l'a trouvé (il déplace cur et state.placed). */
function solveurIci(niveau, fin){
  travail = { terminate: function(){} };
  setTimeout(function(){
    const memCur = cur, memPlaced = state.placed;
    let m = null;
    try { m = SOLVEUR_ELEVE.mesurer(niveau, { budget: 30000, delai: 4000 }); }
    catch (e) { m = null; }
    cur = memCur; state.placed = memPlaced;
    fin(m || { R: null, debord: true, difficulte: SOLVEUR_ELEVE.classer({ R: null }), conseils: [] });
  }, 30);
}

function dessinerPartager(){
  const z = $('elverif');
  if (!D.sol.length){
    z.innerHTML = '<p class="elaide">Pour partager ton niveau, tu dois d’abord le <b>gagner toi-même</b> ' +
      '(étape « 2 · Gagner ») : c’est la preuve qu’il est possible.</p>' +
      '<button type="button" class="elbtn primaire" id="elverifjouer">Jouer mon niveau</button>';
    $('elsigne').hidden = true;
    dessinerMesNiveaux();
    return;
  }
  const pb = PN.digne(D, simuler);
  if (pb.length){
    z.innerHTML = '<p class="elerr">Ce niveau ne peut pas être partagé :</p><ul class="elliste">' +
      pb.map(function(l){ return '<li>' + l + '</li>'; }).join('') + '</ul>';
    $('elsigne').hidden = true;
    dessinerMesNiveaux();
    return;
  }
  if (!mesure){
    z.innerHTML = '<p class="elaide">Le solveur essaie ton niveau comme un joueur qui tâtonne…</p>' +
      '<progress id="elprogres" max="1" value="0"></progress>';
  } else {
    const d = mesure.difficulte;
    z.innerHTML = '<p class="elverdict">Le solveur le trouve <b class="elcran c' + d.cran + '">' + d.mot + '</b>' +
      (d.plancher && d.cran < 3 ? ' <small>(estimation incomplète)</small>' : '') + '</p>' +
      '<p class="elaide">Comme « ' + echapper(d.comme) + ' » dans le jeu.</p>' +
      (mesure.conseils.length ? '<ul class="elliste">' + mesure.conseils.map(function(c){ return '<li>' + c + '</li>'; }).join('') + '</ul>' : '');
  }
  $('elsigne').hidden = false;
  $('elestim').innerHTML = PN.DIFFICULTES.map(function(m, i){
    return '<button type="button" data-estim="' + i + '" class="c' + i + '" aria-pressed="' + (meta.estimation === i) + '">' + m + '</button>';
  }).join('');
  /* le champ qu'on est en train de taper n'est jamais réécrit sous les doigts */
  /* anonyme : le prénom n'est plus affiché (poste partagé, écran projeté — G4) ;
     il revient si l'élève quitte l'anonymat pendant la séance */
  const montre = meta.anonyme ? '' : meta.auteur;
  if (document.activeElement !== $('elpseudo') && $('elpseudo').value !== montre) $('elpseudo').value = montre;
  $('elpseudo').disabled = meta.anonyme;
  $('elanonyme').setAttribute('aria-pressed', String(meta.anonyme));
  dessinerTitre();
  const manque = [];
  if (!mesure) manque.push('le verdict du solveur');
  if (meta.estimation === null) manque.push('ton avis sur la difficulté');
  if (!meta.anonyme && !PN.prenomValide(meta.auteur)) manque.push('ton prénom, en un mot (ou « Rester anonyme »)');
  if (!ELEVE && !PN.titreValide(meta.titre)) manque.push('un titre (un lieu et comment il est)');
  $('elcreer').disabled = manque.length > 0;
  /* proposer : l'élève signe d'un pseudo et donne son titre ; le visiteur reste anonyme */
  const signe = ELEVE ? PN.texteValide(meta.pseudo.trim(), B.pseudo) && PN.texteValide(meta.libre.trim(), B.titre) : PN.titreValide(meta.titre);
  if (ELEVE){
    [['elpseudolibre', 'pseudo'], ['eltitrelibre', 'libre']].forEach(function(c){
      if (document.activeElement !== $(c[0]) && $(c[0]).value !== meta[c[1]]) $(c[0]).value = meta[c[1]];
    });
    if (peutProposer && !signe) manque.push('ton pseudo et un titre, pour l’envoyer à ton prof');
  }
  /* le serveur d'avant n'accepte que l'ancien format : on le dit, au lieu d'un refus */
  const tropGrand = peutProposer && !NiveauxEleves.accepteGrand() && !PN.ancienFormat(PN.versObjet(D, metaLien(0, 0)));
  const tropLoin = peutProposer && !NiveauxEleves.accepteUnivers() && PN.UNIVERS_LIEN.indexOf(D.w) >= 0;
  $('elproposeraide').textContent = tropLoin ? AIDE_LOIN : tropGrand ? AIDE_GRAND : AIDE_PROPOSER;
  $('elproposer').disabled = tropGrand || tropLoin || envoiEnCours || !mesure || meta.estimation === null || !signe;
  if (peutProposer === null){
    peutProposer = false;
    NiveauxEleves.peutProposer().then(function(oui){ peutProposer = oui; $('elproposer').hidden = $('elproposeraide').hidden = !oui; $('ellibre').hidden = !oui || !ELEVE; if (oui && ELEVE) dessinerPartagerSansChamps(); });
  }
  $('elmanque').textContent = manque.length ? 'Il manque : ' + manque.join(', ') + '.' : '';
  dessinerMesNiveaux();
}

/* Le titre se compose : un lieu, comment il est (accordé), un petit dessin. */
function dessinerTitre(){
  const nom = $('elnom'), adj = $('eladj');
  if (!nom.options.length){
    nom.innerHTML = '<option value="">Un lieu…</option>' + PN.NOMS_TITRE.map(function(n, i){
      return '<option value="' + i + '">' + echapper(n[0]) + '</option>';
    }).join('');
  }
  const f = meta.nom !== null && PN.NOMS_TITRE[meta.nom][1] === 'f';
  adj.innerHTML = '<option value="">Comment ' + (f ? 'est-elle' : 'est-il') + ' ?</option>' + PN.ADJ_TITRE.map(function(a, i){
    return '<option value="' + i + '">' + echapper(a[f ? 1 : 0]) + '</option>';
  }).join('');
  nom.value = meta.nom === null ? '' : String(meta.nom);
  adj.value = meta.adj === null ? '' : String(meta.adj);
  /* la grille est construite UNE fois ; ensuite seul son état change : la
     reconstruire faisait perdre le focus au clavier (contre-avis Codex, G6) */
  if (!$('eldessins').children.length) $('eldessins').innerHTML = NOMS_DESSINS.map(function(d, i){
    return '<button type="button" data-dessin="' + i + '" aria-label="' + NOMS_DESSINS[i] + '">' + dessinIco(i) + '</button>';
  }).join('');
  Array.prototype.forEach.call($('eldessins').children, function(b, i){ b.setAttribute('aria-pressed', String(meta.dessin === i)); });
  const titre = ELEVE ? meta.libre.trim() : PN.titreValide(meta.titre) ? meta.titre : '';
  $('elapercu').innerHTML = titre
    ? '<span class="elapercuico">' + dessinIco(meta.dessin) + '</span><span><b>' + echapper(titre) + '</b><small>' +
      (ELEVE ? echapper(meta.pseudo.trim() ? 'de ' + meta.pseudo.trim() : '') : echapper(deAuteur(meta.anonyme || !PN.prenomValide(meta.auteur) ? '' : meta.auteur))) + '</small></span>'
    : '';
}
function choisirTitre(){
  meta.nom = $('elnom').value === '' ? null : +$('elnom').value;
  meta.adj = $('eladj').value === '' ? null : +$('eladj').value;
  meta.titre = meta.nom !== null && meta.adj !== null ? PN.titreDe(meta.nom, meta.adj) : '';
  oublierLien();
  dessinerPartager();
  enregistrer();
}

/* Étape 6 : proposer son niveau. L'élève à code : à son professeur, par le jeu (lui seul
   sait qui joue). Le visiteur : à maths&go, sans prénom. Rien n'est visible avant un oui. */
const AIDE_PROPOSER = ELEVE ? 'Ton prof lit ton pseudo et ton titre, et il y joue. S’il accepte, les autres y joueront aussi. Le lien pour un camarade part sans ton pseudo ni ton titre.'
  : 'Un prof de maths&go y joue. S’il l’accepte, tout le monde pourra y jouer. Ton prénom n’est pas envoyé.';
const AIDE_GRAND = 'Ce niveau ne peut pas encore être envoyé : il est trop grand, ou il a une écriture ou une pièce nouvelle. Partage-le avec un lien.';
const AIDE_LOIN = 'Un niveau de cet univers ne peut pas encore être envoyé. Partage-le avec un lien.';
$('elproposer').textContent = ELEVE ? 'Proposer à mon prof' : 'Proposer à maths&go';
$('elproposeraide').textContent = AIDE_PROPOSER;
$('elpseudobloc').hidden = $('elanonyme').hidden = $('eltitrelistes').hidden = Boolean(ELEVE);
function proposer(){
  const objet = PN.versObjet(D, metaLien(mesure.difficulte.cran, meta.estimation));
  objet.a = '';
  if (!PN.valider(objet).ok) return;
  enregistrer();
  if (ELEVE){
    if (!NiveauxEleves.confier(objet, ELEVE.case, meta.libre.trim(), meta.pseudo.trim())) alerte(['Reviens à Solèy par ton espace, puis réessaie.'], 'elerr');
    return;
  }
  const bouton = $('elproposer');
  envoiEnCours = bouton.disabled = true; bouton.textContent = 'Ton niveau part…';
  NiveauxEleves.envoyerSansCode(objet).then(function(r){
    envoiEnCours = false; bouton.textContent = 'Proposer à maths&go';
    dessinerPartager();
    alerte([r.ok ? 'Merci ! Ton niveau est envoyé. S’il est accepté, il apparaîtra chez les élèves, sous l’eau.' : echapper(r.texte)], r.ok ? 'ok' : 'elerr');
  });
}

function adresse(code){ return location.origin + location.pathname + '#n=' + code; }

function creerLien(){
  let code;
  try {
    code = PN.encoder(D, metaLien(mesure.difficulte.cran, meta.estimation));
  } catch (e) { alerte([echapper(e.message)], 'elerr'); return; }
  afficherLien(adresse(code));
  const m = lireMemoire();
  const nouveau = !m.niveaux.some(function(e){ return e.code === code; });
  /* la liste est pleine : le plus ancien part, et on le DIT (revue Codex, G10) */
  const parti = nouveau && m.niveaux.length >= MAX_MES_NIVEAUX ? m.niveaux[m.niveaux.length - 1] : null;
  m.niveaux = [{ code: code }].concat(m.niveaux.filter(function(e){ return e.code !== code; }));
  m.brouillon = PN.versObjet(D, metaLien(0, 0));
  const garde = ecrireMemoire(m);
  dessinerMesNiveaux();
  const msg = ['Ton lien est prêt : copie-le et envoie-le à tes camarades.'];
  /* le retrait n'est annoncé que s'il a vraiment eu lieu (A4) */
  if (garde && parti) msg.push('Ta liste avait déjà ' + MAX_MES_NIVEAUX + ' niveaux : « ' + echapper(parti.titre) +
    ' », le plus ancien, est retiré de cet appareil. Son lien marche toujours.');
  if (!garde) msg.push('Cet appareil n’a pas pu garder ce niveau dans « Mes niveaux » (ta liste n’a pas changé) : copie bien ton lien.');
  alerte([]);
  direLien(msg, garde ? 'ok' : 'elerr');
  /* le lien, ses messages et le bouton Copier : un seul défilement (G6, A3) */
  montrer($('ellien'));
}

function copier(texte, bouton){
  const g = genLien;
  const aJour = function(){ return g === genLien && $('elurl').value === texte && !!texte; };
  /* le libellé d'origine est lu UNE fois : deux copies rapprochées laissaient
     le bouton sur « Copié ! » */
  if (!bouton.dataset.libelle) bouton.dataset.libelle = bouton.textContent;
  const fini = function(){
    bouton.textContent = 'Copié !';
    clearTimeout(bouton._minuteur);
    bouton._minuteur = setTimeout(function(){ bouton.textContent = bouton.dataset.libelle; }, 1600);
  };
  /* copie refusée : le lien reste visible et sélectionné, avec le geste à faire
     écrit juste au-dessus (revue Codex 18/12, G11 ; contre-avis A6). Une réponse
     qui arrive après une retouche ne concerne plus le lien affiché : ignorée (A5). */
  const rate = function(){
    if (!aJour()) return;
    $('ellien').hidden = false;
    direLien(['Copie automatique impossible : maintiens le doigt sur le lien, puis choisis « Copier ».'], 'info');
    montrer($('ellien'));
    try { $('elurl').focus({ preventScroll: true }); $('elurl').select(); } catch (e) {}
  };
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(texte).then(function(){ if (aJour()) fini(); }, rate);
  } else {
    $('elurl').select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    if (ok) fini(); else rate();
  }
}

function dessinerMesNiveaux(){
  const l = niveauxGardes();
  $('elmes').innerHTML = l.length ? l.map(function(e, i){
    /* un niveau gardé par l'ANCIENNE version (titre libre) : son plateau reste,
       mais il faut le « Modifier » pour lui choisir un titre et refaire son lien
       (son ancien lien n'est plus accepté) — contre-avis Codex, B2 */
    const titre = e.ancien ? 'Ancien niveau : choisis-lui un titre' : e.titre;
    return '<li><span class="elmesico">' + dessinIco(e.dessin) + '</span><span class="nom">' + echapper(titre) + '<small>' +
      (e.ancien ? 'touche « Modifier », puis refais son lien' : echapper(deAuteur(e.auteur)) + ' · ' + PN.DIFFICULTES[e.difficulte]) +
      '</small></span>' +
      '<button type="button" class="elbtn mini" data-mjouer="' + e.code + '">Jouer</button>' +
      '<button type="button" class="elbtn mini" data-mmodifier="' + e.code + '">Modifier</button>' +
      (e.ancien ? '' : '<button type="button" class="elbtn mini" data-mcopier="' + e.code + '">Lien</button>') +
      '<button type="button" class="elbtn mini danger" data-mretirer="' + e.code + '" aria-label="Retirer « ' + echapper(titre) + ' » de mes niveaux">✕</button></li>';
  }).join('') : '<li class="elaide">Aucun niveau partagé pour l’instant.</li>';
  $('elmescompte').textContent = l.length + '/' + MAX_MES_NIVEAUX;
}

/* ===================== Le niveau d'un camarade (#n=…) ===================== */
function ouvrirPartage(code){
  const r = code === null ? { ok: false, raison: LIEN_ABIME } : PN.decoder(code);
  if (r.ok) PN.redresserPasses(r.niveau, simuler);
  let pb = r.ok ? PN.digne(r.niveau, simuler) : [r.raison];
  /* PN.digne parle à l'AUTEUR (« rejoue ton niveau ») ; ici c'est un camarade
     qui reçoit le lien : on lui dit les faits, le conseil vient dessous (C3) */
  if (r.ok && pb.length) pb = ['Ce niveau ne peut pas se jouer : ' + (
    /solution enregistrée/.test(pb[0]) ? 'la solution enregistrée par son auteur ne permet pas de le gagner.'
    : /sans poser aucune pièce/.test(pb[0]) ? 'il est déjà gagné sans poser aucune pièce.'
    : /Aucune maison/.test(pb[0]) ? 'aucune maison ne demande de fraction.'
    : pb[0])];
  mode = 'partage';
  document.body.classList.add('el-partage');
  document.body.classList.remove('el-jouer');
  /* le bandeau ne garde jamais l'auteur du lien PRÉCÉDENT (revue Codex, G2) */
  $('elqui').textContent = ''; $('elcranpartage').textContent = ''; $('elcranpartage').className = 'elcran'; $('elavis').textContent = '';
  $('elbandeau').style.display = pb.length ? 'none' : '';
  $('elpartagemien').hidden = !OUVERT;
  if (pb.length){
    partage = null;
    $('elerreurtexte').textContent = pb[0];
    /* un conseil qui dépend de l'erreur : le destinataire ne peut pas réparer le
       niveau d'un camarade, seulement demander un nouveau lien */
    $('elerreurconseil').textContent = !r.ok && /abîmé|coupé|ne contient pas/.test(r.raison)
      ? 'Demande à ton camarade de te renvoyer le lien en entier.'
      : !r.ok && /autre version/.test(r.raison)
        ? 'Demande à ton camarade de recréer son lien dans l’atelier d’aujourd’hui.'
        : 'Demande à ton camarade de vérifier son niveau, puis de le partager à nouveau.';
    $('elerreurmien').hidden = !OUVERT;
    show('elerreur');
    return;
  }
  /* chaque niveau reçu a son propre nom interne : deux niveaux du même décor ne
     partagent plus leurs victoires ni leur défi de maîtrise (revue Codex, G4) */
  r.niveau.name = '§ niveau d’élève ' + empreinte(code);
  /* venu de la liste des élèves : le titre et le pseudo acceptés par le prof */
  const noms = NiveauxEleves.nomsDuNiveau(code);
  if (noms){ r.titre = noms.titre; r.auteur = noms.auteur; r.noms = noms; if (ELEVE) NiveauxEleves.noterJoue(noms, false, ELEVE.case); }
  partage = r;
  $('elqui').textContent = r.auteur ? 'Niveau de ' + r.auteur : 'Niveau anonyme';
  $('elcranpartage').textContent = PN.DIFFICULTES[r.difficulte];
  $('elcranpartage').className = 'elcran c' + r.difficulte;
  $('elavis').textContent = 'son avis : ' + PN.DIFFICULTES[r.estimation];
  LV[SLOT] = r.niveau;
  openLevel(SLOT);
  /* le titre ET son dessin : deux niveaux au même titre se distinguent (G5) */
  $('pname').innerHTML = '<span class="elpnameico" aria-hidden="true">' + dessinIco(r.dessin) + '</span>';
  $('pname').append(r.titre);
  $('introline').textContent = (r.auteur ? 'Un niveau inventé par ' + r.auteur + '.' : 'Un niveau anonyme.') +
    ' Sers chaque maison avec la bonne part !';
}
const LIEN_ABIME = 'Ce lien est abîmé : il a peut-être été coupé ou modifié en le copiant.';
function empreinte(t){
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
function finPartage(){
  if (ELEVE && partage.noms) NiveauxEleves.noterJoue(partage.noms, true, ELEVE.case);
  else if (!ELEVE && partage.noms && NiveauxEleves.marquer) NiveauxEleves.marquer(partage.noms.code);   /* visiteur : une coche sur l'appareil */
  $('elwintexte').textContent = partage.auteur ? 'Tu as résolu le niveau de ' + partage.auteur + ' !' : 'Tu as résolu « ' + partage.titre + ' » !';
  $('elwinbtns').innerHTML =
    '<button type="button" class="elbtn" id="elwinrejouer">Rejouer</button>' +
    (OUVERT ? '<button type="button" class="elbtn primaire" id="elwinmien">Créer mon niveau</button>' : '') +
    '<button type="button" class="elbtn" id="elwinjeu">Retour au jeu Solèy</button>';
}
function quitterPartage(){
  history.replaceState(null, '', location.pathname + location.search);
  demarrer();
}

/* ===================== Branchements ===================== */
$('eltabconstruire').addEventListener('click', allerConstruire);
$('eltabjouer').addEventListener('click', function(){ if (!allerJouer()) allerConstruire(); });
$('eltabpartager').addEventListener('click', allerPartager);
$('elplateau').addEventListener('click', function(ev){
  if (apresGlisse){ apresGlisse = false; return; }
  const c = ev.target.closest && ev.target.closest('.elcase');
  if (c) toucherCase(+c.dataset.x, +c.dataset.y);
});
$('elplateau').addEventListener('pointerdown', function(ev){
  const c = ev.target.closest && ev.target.closest('.elcase.prise');
  if (c) debutGlisse(ev, { depuis: [+c.dataset.x, +c.dataset.y] }); else apresGlisse = false;
});
$('elpalette').addEventListener('pointerdown', function(ev){
  const bt = ev.target.closest('button[data-outil]');
  if (bt && bt.dataset.outil !== 'gomme') debutGlisse(ev, { neuf: bt.dataset.outil }); else apresGlisse = false;
});
document.addEventListener('pointermove', suivreGlisse);
document.addEventListener('pointerup', function(ev){ finGlisse(ev, false); });
/* geste repris par le système (appel, notification) : l'objet rentre chez lui */
document.addEventListener('pointercancel', function(ev){ finGlisse(ev, true); });
window.addEventListener('blur', function(){ finGlisse(null, true); });
/* un doigt posé sur un objet le déplace : la page ne défile pas sous lui */
document.addEventListener('touchmove', function(ev){ if (glisse && ev.cancelable) ev.preventDefault(); }, { passive: false });
window.addEventListener('resize', coller);
$('elannuler').addEventListener('click', annuler);
$('elrefaire').addEventListener('click', refaire);
document.addEventListener('keydown', function(ev){
  if (mode !== 'atelier' || !$('elconstruire').classList.contains('active')) return;
  if (ev.key === 'Escape'){
    if (glisse) finGlisse(null, true); else if (choisi){ fermerFiche(); dessinerTout(); }
  } else if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && /^[zy]$/i.test(ev.key)){
    ev.preventDefault();
    if (ev.key.toLowerCase() === 'y' || ev.shiftKey) refaire(); else annuler();
  }
});
$('elvolets').addEventListener('click', function(ev){
  const bt = ev.target.closest('button[data-volet]');
  if (!bt) return;
  volet = bt.dataset.volet;
  if (choisi || sceller){ fermerFiche(); lacherPiece(); dessinerTout(); } else dessinerVolets();
});
$('elfiche').addEventListener('click', function(ev){
  const bt = ev.target.closest('button[data-fiche]');
  if (!bt || !choisi) return;
  if (bt.dataset.fiche === 'supprimer') return supprimer(choisi[0], choisi[1]);
  fermerFiche(bt.dataset.fiche === 'copier');
  dessinerTout();
  if (bt.dataset.fiche === 'copier') $('elreglage').insertAdjacentHTML('afterbegin', '<p class="elcopie">Copie prête : touche une case vide pour la poser.</p>');
});
$('elplateau').addEventListener('keydown', function(ev){
  const c = ev.target.closest && ev.target.closest('.elcase');
  if (!c) return;
  const x = +c.dataset.x, y = +c.dataset.y;
  if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); return toucherCase(x, y); }
  /* au clavier, les flèches déplacent l'objet dont la fiche est ouverte */
  const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(ev.key);
  if (d < 0 || !choisi || glisse || choisi[0] !== x || choisi[1] !== y) return;
  ev.preventDefault();
  const nx = x + DX[d], ny = y + DY[d];
  if (nx < 0 || ny < 0 || nx >= D.cols || ny >= D.rows || objetEn(nx, ny)) return;
  mettre(objetEn(x, y), nx, ny);
  choisi = [nx, ny];
  change();
  document.querySelector('#elplateau .elcase[data-x="' + nx + '"][data-y="' + ny + '"]').focus({ preventScroll: true });
});
$('elpalette').addEventListener('click', function(ev){
  if (apresGlisse){ apresGlisse = false; return; }
  const bt = ev.target.closest('button[data-outil]');
  if (!bt) return;
  lacherPiece(); autre = false;
  sens = null;   /* un soleil neuf regarde vers l'intérieur du plateau */
  outil = bt.dataset.outil; alerte([]); dessinerPalette();
});
$('elreglage').addEventListener('click', function(ev){
  const bt = ev.target.closest('button');
  if (!bt) return;
  const d = bt.dataset, f = function(t){ return t ? t.split('/').map(Number) : null; };
  if (d.sens !== undefined) sensPasse = d.sens;
  else if (d.porte !== undefined) porte = d.porte === '' ? null : +d.porte;
  else if (d.dir !== undefined) sens = +d.dir;
  else if (d.frac !== undefined) fraction = f(d.frac);
  else if (d.ecrit !== undefined){
    ecriture = d.ecrit.indexOf('/') < 0 ? +d.ecrit : 0;
    fraction = ecriture ? red(fraction) : f(d.ecrit);
    return regler();
  }
  else if (d.piece !== undefined) piece = d.piece === 'forme' ? changerForme(piece) : tourner(piece);
  else if (d.autre !== undefined){ autre = true; dessinerPalette(); $('elnum').focus(); return; }
  else if (d.soleil !== undefined) valeurSoleil = f(d.soleil);
  else if (d.fruit !== undefined) valeurFruit = f(d.fruit);
  else return;
  autre = false;
  regler();
});
$('elreglage').addEventListener('change', function(ev){
  const cle = ev.target.dataset && ev.target.dataset.cle;
  if (!cle) return;
  const d = +$('elden').value, v = [Math.min(+$('elnum').value, d * PLAFOND), d];
  if (cle === 'frac') fraction = v; else if (cle === 'soleil') valeurSoleil = v; else valeurFruit = v;
  autre = true;
  regler();
});
$('elajout').addEventListener('click', function(ev){
  const bt = ev.target.closest('button[data-famille]');
  if (bt){ famille = bt.dataset.famille; dessinerTout(); }
});
$('elsens').addEventListener('click', function(ev){
  const bt = ev.target.closest('button[data-piece]');
  if (!bt || D.tools.length >= B.pieces) return;
  D.tools.push(JSON.parse(JSON.stringify(SENS[famille][+bt.dataset.piece])));
  change();
});
$('elboite').addEventListener('click', function(ev){
  const bt = ev.target.closest('button');
  if (!bt) return;
  if (bt.dataset.sceller !== undefined){
    const i = +bt.dataset.sceller;
    fermerFiche(); lacherPiece();
    sceller = { i: i, avant: reglages() };
    outil = 'fixe'; piece = JSON.parse(JSON.stringify(D.tools[i])); volet = 'decor';
    return dessinerTout();
  }
  else if (bt.dataset.retirer !== undefined) D.tools.splice(+bt.dataset.retirer, 1);
  else return;
  change();
});
function taille(dc, dr){
  const c = Math.min(B.colsMax, Math.max(B.colsMin, D.cols + dc)), r = Math.min(B.rowsMax, Math.max(B.rowsMin, D.rows + dr));
  const dehors = function(x, y){ return x >= c || y >= r; };
  const tout = D.suns.map(function(s){ return [s.x, s.y]; }).concat(D.targets.map(function(t){ return [t.x, t.y]; }),
    D.rocks, D.fruits, D.gates.map(function(g){ return [g.x, g.y]; }), D.fixed.map(function(f){ return [f[1], f[2]]; }));
  if (tout.some(function(p){ return dehors(p[0], p[1]); })){
    alerte(['Impossible de rétrécir : un objet sortirait du plateau. Enlève-le d’abord.'], 'elerr');
    return;
  }
  D.cols = c; D.rows = r; alerte([]); change();
}
$('elcolmoins').addEventListener('click', function(){ taille(-1, 0); });
$('elcolplus').addEventListener('click', function(){ taille(1, 0); });
$('elrowmoins').addEventListener('click', function(){ taille(0, -1); });
$('elrowplus').addEventListener('click', function(){ taille(0, 1); });
/* Tout le décor glisse d'une case, s'il reste de la place de ce côté. */
$('eldecaler').addEventListener('click', function(ev){
  const bt = ev.target.closest('button[data-vers]');
  if (!bt) return;
  const dx = DX[bt.dataset.vers], dy = DY[bt.dataset.vers], l = [];
  for (let y = 0; y < D.rows; y++) for (let x = 0; x < D.cols; x++){ const o = objetEn(x, y); if (o) l.push([o, x + dx, y + dy]); }
  if (l.some(function(c){ return c[1] < 0 || c[2] < 0 || c[1] >= D.cols || c[2] >= D.rows; }))
    return alerte(['Impossible de décaler : un objet sortirait du plateau.'], 'elerr');
  fermerFiche();
  l.forEach(function(c){ mettre(c[0], c[1], c[2]); });
  change();
});
$('elmondesbloc').addEventListener('click', function(ev){
  const bt = ev.target.closest('button[data-monde]');
  if (bt){ D.w = bt.dataset.monde; change(); }
});
$('elnouveau').addEventListener('click', function(){
  if (!confirm('Effacer le plateau et repartir d’un niveau vide ?')) return;
  fermerFiche(); D = niveauVide(); LV[SLOT] = D; meta.estimation = null; change();
});
$('eljouer').addEventListener('click', allerJouer);
$('elverif').addEventListener('click', function(ev){ if (ev.target.id === 'elverifjouer') allerJouer(); });
$('elestim').addEventListener('click', function(ev){
  const bt = ev.target.closest('button[data-estim]');
  if (bt){ meta.estimation = +bt.dataset.estim; oublierLien(); dessinerPartager(); }
});
/* Le prénom et le titre sont filtrés PENDANT la frappe (on garde l'espace de
   fin, sinon on ne pourrait pas taper le mot suivant), et pour de bon à la fin. */
function saisie(champ, max, cle){
  const el = $(champ);
  el.addEventListener('input', function(){
    const propre = PN.filtrerPrenom(el.value);
    if (propre !== el.value) el.value = propre;
    meta[cle] = propre;
    oublierLien();
    dessinerPartagerSansChamps();
  });
  el.addEventListener('blur', function(){
    meta[cle] = meta[cle].replace(/-$/, '');   /* « Jean- » laissé en route */
    el.value = meta[cle]; dessinerPartager(); enregistrer();
  });
}
function dessinerPartagerSansChamps(){
  const a = document.activeElement;
  dessinerPartager();
  if (a && a.focus) a.focus();
}
saisie('elpseudo', B.pseudo, 'auteur');
[['elpseudolibre', 'pseudo', B.pseudo], ['eltitrelibre', 'libre', B.titre]].forEach(function(c){
  const el = $(c[0]);
  el.addEventListener('input', function(){
    const propre = PN.filtrerTexte(el.value, c[2]);
    if (propre !== el.value) el.value = propre;
    meta[c[1]] = propre;
    dessinerPartagerSansChamps();
  });
  el.addEventListener('blur', function(){ meta[c[1]] = el.value = meta[c[1]].trim(); dessinerPartager(); enregistrer(); });
});
$('elnom').addEventListener('change', choisirTitre);
$('eladj').addEventListener('change', choisirTitre);
$('eldessins').addEventListener('click', function(ev){
  const bt = ev.target.closest('button[data-dessin]');
  if (!bt) return;
  meta.dessin = +bt.dataset.dessin;
  oublierLien(); dessinerPartagerSansChamps(); enregistrer();
});
$('elanonyme').addEventListener('click', function(){
  meta.anonyme = !meta.anonyme;
  oublierLien(); dessinerPartager(); enregistrer();
});
$('elcreer').addEventListener('click', creerLien);
$('elproposer').addEventListener('click', proposer);
$('elcopier').addEventListener('click', function(){ copier($('elurl').value, $('elcopier')); });
$('elessayer').addEventListener('click', function(){
  let code = null;
  try { code = PN.lireFragment(new URL($('elurl').value).hash); } catch (e) { code = null; }
  if (code) location.hash = 'n=' + code;
});
$('elqrbtn').addEventListener('click', function(){
  try { $('elqr').innerHTML = QR_SOLEY.svg($('elurl').value); $('elqrbtn').hidden = true; }
  catch (e) { $('elqr').textContent = 'Lien trop long pour un QR code.'; }
});
$('elmes').addEventListener('click', function(ev){
  const bt = ev.target.closest('button');
  if (!bt) return;
  /* chaque ligne porte le CODE de son niveau, pas sa place dans la liste : un
     autre onglet a pu retirer un niveau entre-temps (revue Codex, G12) */
  const l = niveauxGardes();
  const cleDe = ['mjouer', 'mmodifier', 'mcopier', 'mretirer'].find(function(k){ return bt.dataset[k] !== undefined; });
  if (!cleDe) return;
  const entree = l.find(function(e){ return e.code === bt.dataset[cleDe]; });
  if (!entree){
    dessinerMesNiveaux();
    alerte(['Ce niveau a déjà été retiré de cet appareil (sans doute dans un autre onglet).'], 'info');
    return;
  }
  if (bt.dataset.mjouer !== undefined) location.hash = 'n=' + entree.code;
  else if (bt.dataset.mcopier !== undefined){
    afficherLien(adresse(entree.code));
    montrer($('ellien'));
    copier($('elurl').value, bt);
  } else if (bt.dataset.mmodifier !== undefined){
    const r = PN.decoder(entree.code, true);
    if (!r.ok) return;
    D = PN.redresserPasses(r.niveau, simuler); D.name = '§ mon niveau'; LV[SLOT] = D;
    const parts = PN.partiesDuTitre(r.titre);
    Object.assign(meta, { titre: r.titre, auteur: r.auteur, estimation: r.estimation, anonyme: Boolean(ELEVE) || (!r.auteur && !r.ancien),
      dessin: r.dessin || 0, nom: parts ? parts[0] : null, adj: parts ? parts[1] : null });
    mesure = null; mesureCle = null;
    fermerFiche(); oublierPas();   /* on n'annule pas jusque dans un AUTRE niveau */
    /* le lien et le QR affichés étaient ceux du niveau d'avant : « Essayer » ou
       un camarade aurait reçu l'ancien niveau sous le nouveau titre (A1) */
    oublierLien();
    enregistrer();
    allerConstruire();
  } else if (bt.dataset.mretirer !== undefined){
    if (!confirm('Retirer « ' + entree.titre + ' » de tes niveaux sur cet appareil ? Le lien déjà envoyé marchera toujours.')) return;
    const m = lireMemoire();
    m.niveaux = m.niveaux.filter(function(e){ return e.code !== entree.code; });
    m.brouillon = PN.versObjet(D, metaLien(0, 0));
    if (!ecrireMemoire(m)) alerte(['Cet appareil n’a pas pu retirer ce niveau : réessaie plus tard.'], 'elerr');
    dessinerMesNiveaux();
  }
});
$('elpartagemien').addEventListener('click', quitterPartage);
$('elerreurmien').addEventListener('click', quitterPartage);
window.addEventListener('hashchange', demarrer);
/* TABLETTE PARTAGÉE (relecture GPT du 23/12) : l'atelier garde l'élève de son ouverture.
   Revenu du cache du navigateur (flèche retour), il se recharge — un autre a pu se connecter.
   Après dix minutes sans geste sous un code, retour au jeu : sa garde demande « C'est toujours toi ? ». */
window.addEventListener('pageshow', function(ev){ if (ev.persisted) location.reload(); });
if (ELEVE){
  const garder = function(ev){
    const e = NiveauxEleves.eleve();
    if (NiveauxEleves.absent() || !e || e.case !== ELEVE.case){
      if (ev){ ev.stopPropagation(); ev.preventDefault(); }
      location.replace('soley.html');
      return;
    }
    if (ev) NiveauxEleves.noterGeste();
  };
  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function(t){ document.addEventListener(t, garder, { capture: true, passive: false }); });
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) garder(null); });
}

/* ===================== Démarrage ===================== */
if (modeClasse) document.querySelectorAll('.elretour').forEach(function(a){ a.href = 'soley.html?classe'; });
function demarrer(){
  clearCeleb();
  $('winov').classList.remove('show');
  alerte([]);
  const code = PN.lireFragment(location.hash);
  if (code !== null) return ouvrirPartage(code);
  /* une adresse qui VEUT être un niveau partagé (#n…, #niveau=…) mais n'est pas
     lisible : on le dit, au lieu d'ouvrir l'atelier comme si de rien n'était
     (revue Codex 18/12, G1) */
  if (/^#(n|niveau)([=&:]|%3d|$)/i.test(location.hash) || /^#n[A-Za-z0-9_-]{8,}$/.test(location.hash))
    return ouvrirPartage(null);
  mode = 'atelier'; partage = null;
  document.body.classList.remove('el-partage');
  $('elbandeau').style.display = '';
  LV[SLOT] = D;
  if (!OUVERT){
    $('elfermetexte').textContent = 'Lagon : ' + ETAT_LAGON.reussis + ' niveau' + (ETAT_LAGON.reussis > 1 ? 'x' : '') +
      ' réussi' + (ETAT_LAGON.reussis > 1 ? 's' : '') + ' sur les ' + ETAT_LAGON.seuil + ' qu’il faut, dont ' +
      ETAT_LAGON.dec + ' découverte' + (ETAT_LAGON.dec > 1 ? 's' : '') + ' sur ' + ETAT_LAGON.decTot + '.';
    document.body.classList.add('el-ferme');
    show('elferme');
    return;
  }
  document.body.classList.remove('el-ferme');
  allerConstruire();
}

const memoire = lireMemoire();
if (memoire.brouillon){
  const v = memoire.brouillon;
  D = v.niveau; D.name = '§ mon niveau'; LV[SLOT] = D;
  meta.titre = v.titre; meta.auteur = v.auteur; meta.dessin = v.dessin || 0;
  const parts = PN.partiesDuTitre(v.titre);
  if (parts){ meta.nom = parts[0]; meta.adj = parts[1]; }
  const g = memoire.signe;
  if (g){
    meta.anonyme = Boolean(ELEVE) || (g.anonyme && !v.auteur);
    if (!parts){ meta.nom = g.nom; meta.adj = g.adj; }   /* un lieu choisi seul n'est pas perdu */
    meta.estimation = g.estimation;
    meta.pseudo = g.pseudo; meta.libre = g.libre;
  }
  /* une solution relue ne vaut que si elle gagne encore pour de vrai */
  PN.redresserPasses(D, simuler);
  if (D.sol.length){ const s = simuler(D, D.sol); if (!s || !s.win) D.sol = []; }
}
oublierPas();
demarrer();

/* ===================== API de test ===================== */
window.ATELIER_ELEVE = {
  SLOT: SLOT, OUVERT: OUVERT, PIECES: PIECES, SENS: SENS, FRACTIONS: FRACTIONS, passe: P,
  niveau: function(){ return D; },
  charger: function(n){ fermerFiche(); lacherPiece(); D = n; D.name = '§ mon niveau'; LV[SLOT] = D; change(); },
  toucher: toucherCase,
  outil: function(t){ fermerFiche(); lacherPiece(); outil = t; dessinerPalette(); },
  fraction: function(f){ fraction = f; },
  jouer: allerJouer, partager: allerPartager, construire: allerConstruire,
  mesure: function(){ return mesure; },
  meta: meta
};

})();
