"use strict";
/* =====================================================================
   L'atelier Solèy — concepteur de niveaux (lot 1)
   SPEC-ATELIER-NIVEAUX.md, à la racine du dépôt.

   Ce fichier est PUREMENT ADDITIF : il ne modifie aucun des quatre modules
   du jeu (levels/engine/render/ui). Chargé en dernier, il partage leur
   portée de script et réutilise directement leurs fonctions — c'est ce qui
   permet au mode Jouer d'être le VRAI moteur et non une imitation.

   Deux points de mécanique à garder en tête :
   · l'indice du niveau courant (`cur`) est interne aux modules ; le seul
     chemin additif pour faire jouer un brouillon est de lui réserver une
     place à la fin de `LV` et d'appeler `openLevel` dessus (voir ATIDX) ;
   · la sauvegarde du jeu est neutralisée par le rideau posé sur
     Storage.prototype dans soley-atelier.html, AVANT les scripts du jeu.
     Rien ici ne touche « soley-save-v5 ».
   ===================================================================== */
(function(){

/* ===================== Constantes ===================== */

const CLE_BROUILLONS = 'soley-atelier-v1';
const COLS_MIN = 5, COLS_MAX = 12, ROWS_MIN = 4, ROWS_MAX = 9;

/* Les 69 noms du jeu, relevés AVANT d'ajouter le brouillon à LV : ils servent
   au contrôle d'unicité (le nom est la clé de sauvegarde ET la clé de CALC). */
const NOMS_DU_JEU = LV.map(l => l.name);
const NIVEAUX_DU_JEU = LV.map((l, i) => ({ i: i, w: l.w, name: l.name }));

const DIRNOM = ['Nord', 'Est', 'Sud', 'Ouest'];
const DIRLET = ['N', 'E', 'S', 'O'];

/* Les six pièces. `t` est le type lu par le moteur ; `ctor` est le nom du
   constructeur de levels.js, le seul valable dans un bloc exporté — celui de
   la lentille s'appelle `mg`, il n'existe aucun `m()`. */
const PIECES = [
  { t: 'b',  nom: 'Miroir',     neuf: function(){ return b(1, 0); } },
  { t: 's2', nom: 'Prisme ÷2',  neuf: function(){ return s2(1, 0, 2); } },
  { t: 's3', nom: 'Prisme ÷3',  neuf: function(){ return s3(1, 0, 1, 2); } },
  { t: 'm',  nom: 'Lentille +', neuf: function(){ return mg(0, 2, 1); } },
  { t: 'x2', nom: 'Loupe ×2',   neuf: function(){ return x2(1, 0); } },
  { t: 'x3', nom: 'Loupe ×3',   neuf: function(){ return x3(1, 0); } }
];

const OBJETS = [
  { type: 'sun',    nom: 'Soleil' },
  { type: 'target', nom: 'Case créole' },
  { type: 'rock',   nom: 'Roche' },
  { type: 'fruit',  nom: 'Fruit' },
  { type: 'gate',   nom: 'Passe étroite' }
];

/* Le dégradé du soleil est défini UNE SEULE FOIS dans la page (voir le commentaire
   en tête de soley-atelier.html) : le redéfinir ici en ferait un doublon qui
   gagnerait par l'ordre du document et cesserait de peindre dès que l'écran
   Atelier passe en display:none. On ne met donc plus rien. */
const SUNGRAD = '';

/* ===================== État ===================== */

/* `sol` est TOUJOURS un tableau, jamais null : `parNiveau` (engine.js:360) lit
   `LV[i].sol.length` pendant la victoire, et un brouillon sans solution ferait
   planter la célébration du jeu. Tableau vide = pas encore de solution. */
function niveauVide(){
  return {
    w: 'lagon', name: '', sub: '', hint: '',
    cols: 9, rows: 6,
    suns: [], targets: [], rocks: [], fruits: [], gates: [], fixed: [], tools: [],
    sol: [], solMin: null, solB: null
  };
}

/* Tout geste qui change le plateau ou la boîte périme les solutions gardées :
   les indices de `sol` désignent des pièces de la boîte, et les cases changent.
   `solB` (deuxième architecture, un seul niveau du jeu l'utilise) se périme de
   la même façon : mieux vaut la perdre que la garder fausse. */
function oublierSolutions(){
  D.sol = [];
  D.solMin = null;
  D.solB = null;
}

/* Place réservée du brouillon à la fin de LV : openLevel ne contrôle aucune
   borne et ignore les verrous, donc cet emplacement est jouable en permanence. */
let D = niveauVide();
const ATIDX = LV.length;
LV.push(D);

let enMain = null;      /* objet « pris » dans la palette, en attente d'une case */
let fichePosee = null;  /* objet dont la fiche est ouverte */
let brouillonId = null;
let origineNom = null;  /* nom d'origine si le brouillon vient d'un niveau du jeu */
let minuteurDepot = 0;

const $ = function(id){ return document.getElementById(id); };

/* ===================== Petits utilitaires ===================== */

function frac(txt){
  /* pf() vient d'engine.js : « 3 » ou « 1/4 » → [n,d], sinon null. */
  const f = pf(String(txt || '').trim().replace(/\s+/g, ''));
  return (f && f[1] > 0) ? red(f) : null;
}
function fracTxt(f){ return f ? fstr(f) : ''; }
/* La lettre d'une maison suit sa place dans le niveau COMPLET : pendant qu'on en
   déplace une, les autres gardent leur lettre (contre-avis Codex, P11). */
function lettreCase(i){
  const tient = enMain && enMain.deplace && enMain.type === 'target' && Number.isInteger(enMain.index);
  const total = D.targets.length + (tient ? 1 : 0);
  if (total < 2) return '';
  return LETTRES_CASES[tient && i >= enMain.index ? i + 1 : i] || '';
}
function pluriel(n, mot, plusieurs){ return n + ' ' + mot + ((plusieurs === undefined ? n > 1 : plusieurs) ? 's' : ''); }

function echapper(t){
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ico(inner, defs){
  return '<svg viewBox="0 0 100 100" aria-hidden="true">' + (defs || '') + inner + '</svg>';
}

function iconeObjet(type){
  const ftype = fruitDuMonde(D.w);
  if (type === 'sun')    return ico(sunSVG({ x: 0, y: 0, dir: 1 }), SUNGRAD);
  if (type === 'target') return ico(targetSVG({ x: 0, y: 0, need: [1, 2] }, null, '', 0, D.w));
  if (type === 'rock')   return ico(obstacleSVG(D.w)(0, 0, 0));
  if (type === 'fruit')  return ico(fruitSVG(ftype, 0, 0, false));
  if (type === 'gate')   return ico(gateSVG({ x: 0, y: 0, max: [1, 2] }));
  return '';
}

/* ===================== Ce que l'atelier dit, et où il le dit =====================
   Tout passe par la barre collée sous les onglets. Leçon du premier essai de
   Gwenael : les refus écrits dans la zone d'export vivaient à 1700 px du haut
   de page — « Jouer » semblait ne rien faire alors qu'il refusait poliment.
   L'objet « en main » y reste affiché tant qu'on le tient : c'est lui qui
   avalait les clics et empêchait les fiches de s'ouvrir. */

let dernierMessage = null;

function peindreAlerte(){
  let h = '';
  if (enMain){
    h += enMain.deplace
      ? '<span class="ligne main">' + nomObjet(enMain.type) + ' à déplacer : touche sa nouvelle ' +
        'case. (Échap pour annuler et le remettre où il était.)</span>'
      : '<span class="ligne main">' +
        (enMain.type === 'fixed' ? 'Pièce à sceller' : nomObjet(enMain.type)) +
        ' en main : touche une case libre du plateau. ' +
        '(Échap, ou retouche la palette, pour le reposer.)</span>';
  }
  if (dernierMessage) h += dernierMessage.lignes.map(function(l){
    return '<span class="ligne ' + dernierMessage.classe + '">' + l + '</span>';
  }).join('');
  $('atalerte').innerHTML = h;
}
function alerte(lignes, classe){
  const tab = Array.isArray(lignes) ? lignes : (lignes ? [lignes] : []);
  dernierMessage = tab.length ? { lignes: tab, classe: classe || 'info' } : null;
  peindreAlerte();
}
function message(html, classe){ alerte(html, classe); }
function messages(lignes, classe){ alerte(lignes, classe); }
/* L'export parle deux fois : COURT en haut, complet près de la zone de texte.
   La barre du haut est collée sous les onglets : y écrire toute la liste des
   avertissements la faisait monter à 393 px au téléphone, par-dessus les
   commandes (revue Codex, G7, 18/12/2026). */
let resumeExport = null;
function messageExport(court, lignes, classe){
  alerte([court], classe);
  resumeExport = dernierMessage;
  $('atmsg').innerHTML = lignes.map(function(l){
    return '<span class="ligne">' + l + '</span>';
  }).join('');
}
/* L'export ne décrit plus la zone : son détail ET son résumé du haut
   (« Bloc prêt… ») s'en vont, sans toucher à un autre message. */
function oublierResumeExport(){
  $('atmsg').innerHTML = '';
  if (resumeExport && dernierMessage === resumeExport){ dernierMessage = null; peindreAlerte(); }
  resumeExport = null;
}

/* ===================== Occupation des cases ===================== */

function objetEn(x, y){
  let i;
  i = D.suns.findIndex(function(s){ return s.x === x && s.y === y; });
  if (i >= 0) return { type: 'sun', i: i };
  i = D.targets.findIndex(function(t){ return t.x === x && t.y === y; });
  if (i >= 0) return { type: 'target', i: i };
  i = D.rocks.findIndex(function(r){ return r[0] === x && r[1] === y; });
  if (i >= 0) return { type: 'rock', i: i };
  i = D.fruits.findIndex(function(f){ return f[0] === x && f[1] === y; });
  if (i >= 0) return { type: 'fruit', i: i };
  i = D.gates.findIndex(function(g){ return g.x === x && g.y === y; });
  if (i >= 0) return { type: 'gate', i: i };
  i = D.fixed.findIndex(function(f){ return f[1] === x && f[2] === y; });
  if (i >= 0) return { type: 'fixed', i: i };
  return null;
}

function poser(type, x, y){
  if (objetEn(x, y)) return false;
  if (type === 'sun')         D.suns.push({ x: x, y: y, dir: 1 });
  else if (type === 'target') D.targets.push({ x: x, y: y, need: [1, 2] });
  else if (type === 'rock')   D.rocks.push([x, y]);
  else if (type === 'fruit')  D.fruits.push([x, y]);
  else if (type === 'gate')   D.gates.push({ x: x, y: y, max: [1, 2] });
  else if (type === 'fixed')  D.fixed.push([enMain.def, x, y]);
  else return false;
  return true;
}

const TABLEAU = { sun: 'suns', target: 'targets', rock: 'rocks', fruit: 'fruits',
                  gate: 'gates', fixed: 'fixed' };

/* Retire l'objet ET le RETOURNE, avec tous ses réglages. C'est ce qui permet de
   déplacer un soleil sans perdre sa direction, ou une case sans perdre sa
   fraction et sa porte : on ne recrée rien, on repose le même objet ailleurs. */
function extraire(o){
  const tab = D[TABLEAU[o.type]];
  return tab ? tab.splice(o.i, 1)[0] : null;
}
function retirer(o){ extraire(o); }

function coordsDe(type, item){
  if (type === 'rock' || type === 'fruit') return [item[0], item[1]];
  if (type === 'fixed') return [item[1], item[2]];
  return [item.x, item.y];
}
/* `index` : la place qu'avait l'objet dans son tableau. Le remettre là, et non
   en fin de tableau, garde les lettres des maisons (A, B, C…) et l'ordre des
   soleils : un déplacement, même annulé, ne doit rien renommer (revue Codex des
   ateliers, G8, 18/12/2026). */
function reinserer(type, item, x, y, index){
  if (!item) return false;
  if (type === 'rock' || type === 'fruit'){ item[0] = x; item[1] = y; }
  else if (type === 'fixed'){ item[1] = x; item[2] = y; }
  else { item.x = x; item.y = y; }
  const tab = D[TABLEAU[type]];
  if (Number.isInteger(index) && index >= 0 && index <= tab.length) tab.splice(index, 0, item);
  else tab.push(item);
  return true;
}

const NOMOBJ = { sun: 'Soleil', target: 'Case créole', rock: 'Roche', fruit: 'Fruit',
                 gate: 'Passe étroite', fixed: 'Pièce scellée' };

/* Les objets ne s'appellent pas pareil selon la peau du monde : au lagon on pose
   des patates de corail, à la canne des touffes de cannes, à la forêt des fougères (lot « décors » : un nom par monde), et la
   case y est un kiosque. Le nom suit le dessin, sinon l'editeur ment. */
const NOMOBST = { lagon: 'Patate de corail', canne: 'Touffe de cannes', foret: 'Fougère', pitons: 'Aiguille de roche',
                  volcan: 'Basalte', soleils: 'Nuage', marche: 'Caisse du marché', tunnels: 'Roche', mafate: 'Rempart', usine: 'Tonneau' };
const NOMCASE = { foret: 'Kiosque' };
const nomObjet = function(type){
  if (type === 'rock')   return NOMOBST[D.w] || 'Roche';
  if (type === 'target') return NOMCASE[D.w] || 'Case créole';
  return NOMOBJ[type];
};

/* ===================== Dessin du plateau ===================== */

/* Le brouillon joué par le VRAI moteur, plateau nu : seuls le soleil, le décor
   et les pièces SCELLÉES agissent — les pièces de la boîte sont le travail de
   l'élève. On emprunte `cur` et `state.placed` le temps du calcul, puis on les
   rend intacts. C'est ce qui permet de voir le rayon pendant qu'on construit. */
function simulerBrouillon(){
  const memCur = cur, memPlaced = state.placed;
  LV[ATIDX] = D;
  cur = ATIDX;
  state.placed = {};
  let sim = null;
  try { sim = simulate(); } catch (e) { sim = null; }
  cur = memCur;
  state.placed = memPlaced;
  return sim;
}

function dessinerPlateau(){
  const sv = $('atplateau');
  const W = D.cols * CS, H = D.rows * CS;
  const ftype = fruitDuMonde(D.w);
  const sim = simulerBrouillon();
  sv.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  sv.style.aspectRatio = W + ' / ' + H;

  let s = SUNGRAD;
  /* fond du monde, immobile (lot « décors » : même table que le jeu) */
  s += fondSVG(D.w, W, H, false);
  for (let i = 1; i < D.cols; i++)
    s += '<line class="gridline" x1="' + (i * CS) + '" y1="0" x2="' + (i * CS) + '" y2="' + H + '"/>';
  for (let j = 1; j < D.rows; j++)
    s += '<line class="gridline" x1="0" y1="' + (j * CS) + '" x2="' + W + '" y2="' + (j * CS) + '"/>';

  /* Mêmes dessins que le jeu, dans le même ordre de peinture — y compris les
     rayons, leur épaisseur et leur couleur par dénominateur. */
  D.fruits.forEach(function(f){
    s += fruitSVG(ftype, f[0], f[1], !!(sim && sim.fruits.has(f[0] + ',' + f[1])));
  });
  /* les murs des tunnels et de Mafate regardent leurs voisins pour se raccorder */
  const voisins = { roc: new Set(D.rocks.map(function(r){ return r[0] + ',' + r[1]; })), cols: D.cols, rows: D.rows };
  D.rocks.forEach(function(r, i){ s += obstacleSVG(D.w)(r[0], r[1], i, voisins); });
  D.gates.forEach(function(g){ s += gateSVG(g); });
  if (sim) sim.segs.forEach(function(sg){
    const x1 = (sg.x1 + 0.5) * CS, y1 = (sg.y1 + 0.5) * CS;
    const x2 = (sg.x2 + 0.5) * CS, y2 = (sg.y2 + 0.5) * CS;
    if (Math.abs(x1 - x2) < 1 && Math.abs(y1 - y2) < 1) return;
    const w = fwidth(sg.val), c = fcol(sg.val);
    s += '<line class="beam" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
         '" stroke="' + c + '" stroke-width="' + w + '" style="filter:drop-shadow(0 0 5px ' + c + ')"/>';
  });
  /* La fraction d'un fruit à valeur se peint APRÈS les rayons — sinon le rayon la
     mange (render.js, 15/08). Depuis que l'atelier montre les rayons pendant qu'on
     construit, il a exactement le même besoin que le jeu. */
  D.fruits.forEach(function(f){ s += fruitValSVG(f[0], f[1], f[2]); });
  D.fixed.forEach(function(f){
    const fl = sim && sim.flows[f[1] + ',' + f[2]];
    s += '<g class="placed fixed-piece" transform="translate(' + (f[1] * CS) + ',' + (f[2] * CS) + ')">' +
         (fl ? pieceFlow(f[0], fl) : pieceStatic(f[0])) + fixedFrame() + '</g>';
  });
  if (sim) sim.segs.forEach(function(sg){
    const x1 = (sg.x1 + 0.5) * CS, y1 = (sg.y1 + 0.5) * CS;
    const x2 = (sg.x2 + 0.5) * CS, y2 = (sg.y2 + 0.5) * CS;
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 80) return;
    const k = Math.min(0.5, 60 / len);
    s += beamLblSVG(sg.id, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k - 12 - fwidth(sg.val) / 2, sg.val);
  });
  D.suns.forEach(function(su){ s += sunSVG(su, D.w); });
  D.targets.forEach(function(t, i){
    s += targetSVG(t, sim ? sim.stats.find(function(st){ return st.i === i; }) : null,
      lettreCase(i), i, D.w);
  });

  /* Tant qu'il manque un soleil ou une case, la consigne s'écrit SUR le plateau
     vide — au milieu, là où l'œil est. Sous le plateau elle vivait à 30 px du
     bord bas de l'écran : présente, et pourtant invisible (retour de Gwenael,
     15/08). La taille suit la largeur du plateau pour tenir de 5 à 12 colonnes. */
  if (!D.suns.length || !D.targets.length){
    const fs = Math.min(46, W / 18);
    s += '<g pointer-events="none" text-anchor="middle">' +
      '<text x="' + (W / 2) + '" y="' + (H / 2 - fs * 0.25) + '" font-size="' + fs +
        '" font-weight="800" fill="#8095bb">Pose un soleil et une case créole</text>' +
      '<text x="' + (W / 2) + '" y="' + (H / 2 + fs * 1.15) + '" font-size="' + (fs * 0.78) +
        '" font-weight="600" fill="#63769c">le rayon apparaîtra tout de suite</text></g>';
  }

  /* Couche de touche, dessinée en dernier pour rester au-dessus. */
  for (let y = 0; y < D.rows; y++) for (let x = 0; x < D.cols; x++){
    const o = objetEn(x, y);
    const quoi = o ? ('Régler : ' + nomObjet(o.type)) : ('Case vide, colonne ' + (x + 1) + ', rangée ' + (y + 1));
    s += '<rect class="atcase" role="button" tabindex="0" data-x="' + x + '" data-y="' + y + '" ' +
         'x="' + (x * CS) + '" y="' + (y * CS) + '" width="' + CS + '" height="' + CS + '">' +
         '<title>' + echapper(quoi) + '</title></rect>';
  }
  sv.innerHTML = s;
  majEtat(sim);
  perimerMesure();
}

/* Le diagnostic du jeu, sous le plateau, pendant la construction : ce que la
   case reçoit vraiment, et où en sont les fruits. */
function majEtat(sim){
  const e = $('atetat');
  if (!D.suns.length || !D.targets.length){
    /* La consigne est écrite sur le plateau lui-même : ne pas la redire ici. */
    e.innerHTML = '';
    return;
  }
  if (!sim){ e.innerHTML = ''; return; }
  const nf = D.fruits.length;
  const fruits = nf ? '<span class="rien"> · fruits sur le trajet : ' + sim.fruits.size + '/' + nf + '</span>' : '';
  if (sim.win){
    e.innerHTML = '<span class="ok">Toutes les cases sont servies — sans poser une seule pièce. ' +
      'Il faut un obstacle, sinon le niveau n’est pas jouable.</span>' + fruits;
    return;
  }
  const dits = sim.stats.filter(function(x){ return x.st !== 'ok'; }).map(function(x){
    const t = D.targets[x.i];
    const nm = lettreCase(x.i) ? 'Case ' + lettreCase(x.i) : 'La case';
    if (x.st === 'none') return nm + ' n’a pas encore de rayon.';
    if (x.st === 'multi') return nm + ' reçoit plusieurs rayons — un seul par case !';
    return nm + ' reçoit ' + fstr(x.got) + ' au lieu de ' + echapper(t.disp || fstr(t.need)) + '.';
  });
  e.innerHTML = '<span class="bad">' + dits.join(' ') + '</span>' + fruits;
}

/* ===================== Palette et boîte ===================== */

function dessinerPalette(){
  const sel = selecteurDe(document.activeElement);
  dessinerPaletteBrut();
  rendreFocus(sel);
}
function dessinerPaletteBrut(){
  $('atpalette').innerHTML = OBJETS.map(function(o){
    const pris = enMain && enMain.type === o.type;
    return '<button type="button" data-obj="' + o.type + '" aria-pressed="' + (pris ? 'true' : 'false') + '">' +
      iconeObjet(o.type) + '<span>' + nomObjet(o.type) + '</span></button>';
  }).join('');

  $('atajout').innerHTML = PIECES.map(function(p, i){
    return '<button type="button" data-piece="' + i + '">' +
      ico(pieceStatic(p.neuf())) + '<span>' + p.nom + '</span></button>';
  }).join('');

  const boite = $('atboite');
  boite.innerHTML = D.tools.map(function(d, i){
    return '<button type="button" class="chip" data-outil="' + i + '">' +
      '<svg viewBox="0 0 100 100" aria-hidden="true">' + pieceStatic(d) + '</svg>' +
      '<span>' + PNAME[d.t] + '</span></button>';
  }).join('');
  $('atboitevide').hidden = D.tools.length > 0;

  /* Un compte, pas un discours : le nombre de pièces, et combien servent
     vraiment dès qu'une solution est enregistrée. Que le surplus fasse le
     casse-tête, c'est le métier de Gwenael — pas une notice à lui relire. */
  const utiles = D.sol.length;
  $('atsurplus').textContent = D.tools.length
    ? (D.tools.length + ' pièce' + (D.tools.length > 1 ? 's' : '') +
       (utiles ? ' · ' + utiles + ' utile' + (utiles > 1 ? 's' : '') : ''))
    : '';

  /* Ce qu'on tient s'affiche dans la barre du haut, pas ici : c'est cet état-là
     qui avalait les clics sans que ça se voie. */
  $('atmain').textContent = '';
  peindreAlerte();
}

/* ===================== Fiche du niveau ===================== */

function dessinerFiche(){
  const sel = $('atmonde');
  if (!sel.options.length){
    sel.innerHTML = WORLDS.map(function(w){
      return '<option value="' + w.id + '">' + w.label + '</option>';
    }).join('');
  }
  sel.value = D.w;
  if ($('atnom').value !== D.name) $('atnom').value = D.name;
  if ($('atsub').value !== D.sub) $('atsub').value = D.sub;
  if ($('athint').value !== (D.hint || '')) $('athint').value = D.hint || '';

  /* Réglages pédagogiques : dans `garde` (voir normaliser), rendus par l'export. */
  const g = D.garde || {};
  $('atdefi').checked = !!g.defi;
  ['intro', 'cours', 'coursFruits'].forEach(function(k){
    const l = $('at' + k);
    if (!l.options.length) l.innerHTML = '<option value="">aucun</option>' + Object.keys(COURS).map(function(id){
      return '<option value="' + id + '">' + echapper(COURS[id].titre) + '</option>';
    }).join('');
    l.value = g[k] || '';
  });
  /* `dec` (découverte) l'emporte sur `cours` dans le moteur : le dire. */
  const dec = $('atdecdit');
  dec.hidden = !D.dec;
  dec.textContent = D.dec ? 'Niveau-découverte : son cours « ' + (COURS[D.dec] ? COURS[D.dec].titre : D.dec) +
    ' » s\u2019affiche à la victoire et passe avant les deux cours ci-dessus.' : '';

  const err = $('atnomerr');
  if (!D.name.trim()) err.textContent = '';
  else if (origineNom && D.name === origineNom)
    err.innerHTML = '<span class="atok">Retouche de « ' + echapper(origineNom) +
      ' » : le bloc remplacera l\u2019entrée existante (les sauvegardes des élèves sont conservées).</span>';
  else if (NOMS_DU_JEU.indexOf(D.name) >= 0)
    err.textContent = 'Ce nom existe déjà dans le jeu. Le nom est la clé de sauvegarde : deux niveaux ne peuvent pas le partager.';
  else err.textContent = '';

  const s = $('atsols');
  const bouts = [];
  if (D.sol.length) bouts.push('Solution de référence : ' + D.sol.length + ' pièce' + (D.sol.length > 1 ? 's' : ''));
  if (D.solMin) bouts.push('Solution minimale : ' + D.solMin.length + ' pièce' + (D.solMin.length > 1 ? 's' : ''));
  s.textContent = bouts.length ? bouts.join(' · ') : 'Aucune solution enregistrée : joue le niveau et gagne pour en garder une.';
}

function dessinerGrille(){
  $('atcolval').textContent = D.cols + ' colonnes';
  $('atrowval').textContent = D.rows + ' rangées';
  $('atcolmoins').disabled = D.cols <= COLS_MIN;
  $('atcolplus').disabled = D.cols >= COLS_MAX;
  $('atrowmoins').disabled = D.rows <= ROWS_MIN;
  $('atrowplus').disabled = D.rows >= ROWS_MAX;
  const c = $('atconseil');
  if (D.cols >= 10){
    c.hidden = false;
    c.textContent = 'À partir de 10 colonnes, le jeu conseille déjà de tourner le téléphone : ' +
      'le nombre de cases est borné par la taille de l\u2019écran.';
  } else c.hidden = true;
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
    /* « Dupliquer » ajoute une ligne : le bouton gardé peut sortir de la vue (G3) */
    if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest' });
  }
}

function tout(){
  const sel = selecteurDe(document.activeElement);
  /* Le refus de rétrécir parle du plateau d'avant : tout redessin le périme
     (il restait affiché sur un niveau vierge, D1). */
  $('atavertgrille').textContent = '';
  dessinerGrille();
  dessinerPlateau();
  dessinerPalette();
  dessinerFiche();
  enregistrerBrouillon();
  rendreFocus(sel);
}

/* ===================== Réglage de la grille ===================== */

function debordements(cols, rows, n){
  n = n || D;
  const dehors = [];
  const voir = function(x, y, nom){ if (x >= cols || y >= rows) dehors.push(nom + ' en (' + (x + 1) + ',' + (y + 1) + ')'); };
  n.suns.forEach(function(s){ voir(s.x, s.y, 'un soleil'); });
  n.targets.forEach(function(t){ voir(t.x, t.y, 'une case créole'); });
  n.rocks.forEach(function(r){ voir(r[0], r[1], 'une roche'); });
  n.fruits.forEach(function(f){ voir(f[0], f[1], 'un fruit'); });
  n.gates.forEach(function(g){ voir(g.x, g.y, 'une passe'); });
  n.fixed.forEach(function(f){ voir(f[1], f[2], 'une pièce scellée'); });
  return dehors;
}

/* Les coordonnées du bloc AVANT normalisation : « x: -0.5 » était ramené en
   silence à 0, et une solution pouvait poser une pièce hors du plateau
   (contre-avis Codex, P8). */
function coordonneesBrutes(o, cols, rows){
  const pb = [];
  const ok = function(v, max){ return v !== '' && v !== null && Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) < max; };
  const voir = function(x, y, nom){ if (!ok(x, cols) || !ok(y, rows)) pb.push(nom + ' en (' + echapper(x) + ', ' + echapper(y) + ')'); };
  const liste = function(v){ return Array.isArray(v) ? v : []; };
  liste(o.suns).forEach(function(e){ if (e && typeof e === 'object') voir(e.x, e.y, 'un soleil'); });
  liste(o.targets).forEach(function(e){ if (e && typeof e === 'object') voir(e.x, e.y, 'une case créole'); });
  liste(o.gates).forEach(function(e){ if (e && typeof e === 'object') voir(e.x, e.y, 'une passe'); });
  liste(o.rocks).forEach(function(e){ if (Array.isArray(e)) voir(e[0], e[1], 'une roche'); });
  liste(o.fruits).forEach(function(e){ if (Array.isArray(e)) voir(e[0], e[1], 'un fruit'); });
  liste(o.fixed).forEach(function(e){ if (Array.isArray(e)) voir(e[1], e[2], 'une pièce scellée'); });
  const nb = liste(o.tools).length;
  [['sol', 'la solution'], ['solMin', 'la solution minimale'], ['solB', 'la deuxième solution']].forEach(function(k){
    liste(o[k[0]]).forEach(function(e){
      if (!Array.isArray(e) || !ok(e[0], nb)) pb.push('une pièce inconnue dans ' + k[1]);
      else voir(e[1], e[2], 'une pièce de ' + k[1]);
    });
  });
  return pb;
}

/* Coordonnées négatives d'un bloc collé : debordements() ne regarde que le
   bord droit et le bas, ce qui suffit pour rétrécir mais pas pour importer. */
function negatifs(n){
  const dehors = [];
  const voir = function(x, y, nom){ if (x < 0 || y < 0) dehors.push(nom + ' en (' + (x + 1) + ',' + (y + 1) + ')'); };
  n.suns.forEach(function(s){ voir(s.x, s.y, 'un soleil'); });
  n.targets.forEach(function(t){ voir(t.x, t.y, 'une case créole'); });
  n.rocks.forEach(function(r){ voir(r[0], r[1], 'une roche'); });
  n.fruits.forEach(function(f){ voir(f[0], f[1], 'un fruit'); });
  n.gates.forEach(function(g){ voir(g.x, g.y, 'une passe'); });
  n.fixed.forEach(function(f){ voir(f[1], f[2], 'une pièce scellée'); });
  return dehors;
}

function changerGrille(dc, dr){
  /* l'objet tenu revient d'abord à sa case : sinon le contrôle des débordements
     l'oubliait et la grille pouvait rétrécir sous lui (contre-avis Codex, P3) */
  const dit = reposerSiTenu();
  if (dit) alerte([dit + '.'], 'info');
  const cols = Math.min(COLS_MAX, Math.max(COLS_MIN, D.cols + dc));
  const rows = Math.min(ROWS_MAX, Math.max(ROWS_MIN, D.rows + dr));
  if (cols === D.cols && rows === D.rows) return;
  const dehors = debordements(cols, rows);
  if (dehors.length){
    $('atavertgrille').textContent = 'Impossible de rétrécir : ' + dehors.join(', ') +
      (dehors.length > 1 ? ' se retrouveraient' : ' se retrouverait') + ' hors de la grille.';
    return;
  }
  $('atavertgrille').textContent = '';
  D.cols = cols; D.rows = rows;
  oublierSolutions();
  tout();
}

/* ===================== La feuille de réglage ===================== */

let retourFocus = null;   /* ce qui avait le focus avant la fiche (case, pièce…) */
function ouvrirFiche(titre, corps, pied){
  /* Une fiche déjà ouverte qu'on redessine (changer une direction) garde le
     focus sur le bouton touché ; une nouvelle fiche le prend sur sa carte. */
  const dejaOuverte = $('atfiche').classList.contains('show');
  const sel = selecteurDe(document.activeElement);
  if (!dejaOuverte) retourFocus = sel;
  $('atfichetitre').textContent = titre;
  $('atfichecorps').innerHTML = corps;
  $('atfichepied').innerHTML = pied;
  $('atfiche').classList.add('show');
  arriereInerte(true);
  if (dejaOuverte && sel){
    rendreFocus(sel);
    /* le bouton touché a disparu (brouillon supprimé…) : le focus reste DANS
       la fiche, sur sa carte, au lieu de tomber sur la page (G2) */
    if (!$('atfiche').contains(document.activeElement)) $('atfichecarte').focus({ preventScroll: true });
    return;
  }
  $('atfichecarte').scrollTop = 0;
  $('atfichecarte').focus({ preventScroll: true });
}
/* Fenêtre modale : tant que la fiche est ouverte, le reste de la page est
   inerte (ni Tab, ni clic, ni lecteur d'écran n'y vont) — contre-avis Codex, G2. */
function arriereInerte(oui){
  Array.prototype.forEach.call(document.body.children, function(e){
    /* l'alerte du haut reste lue (ses messages concernent la fiche) */
    if (e === $('atfiche') || e === $('atalerte') || e.tagName === 'SCRIPT') return;
    if (oui) e.setAttribute('inert', ''); else e.removeAttribute('inert');
  });
}
function fermerFiche(){
  $('atfiche').classList.remove('show');
  arriereInerte(false);
  flechesOuvertes = false;
  fichePosee = null;
  /* le focus revient d'où l'on venait, sinon il tombait sur le <body> (G13) */
  const sel = retourFocus;
  retourFocus = null;
  if (sel && (!document.activeElement || document.activeElement === document.body ||
      $('atfiche').contains(document.activeElement))){
    const e = document.querySelector(sel);
    if (e && e.focus){
      e.focus({ preventScroll: true });
      /* l'arrière-plan a pu défiler sous la fiche : on ramène la case en vue */
      if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest' });
    }
  }
  instantane = null;
}

/* Fermer la fiche (Fermer, Échap, toucher le fond) : une fraction restée
   invalide n'a rien changé au niveau (P7). */
function fermerFicheSansErreur(){
  if (retablirSiIncomplet()){
    fermerFiche();
    tout();
    /* L'état rendu est écrit TOUT DE SUITE : un rechargement dans le quart de
       seconde ne doit pas retrouver la valeur de passage (P7 résiduel). */
    perimerExport();
    deposerMaintenant();
    alerte(['Fraction invalide : la valeur d\u2019avant est remise.'], 'info');
    return;
  }
  fermerFiche();
}
/* Tab reste dans la fiche tant qu'elle est ouverte (fenêtre modale). */
document.addEventListener('keydown', function(ev){
  if (ev.key !== 'Tab' || !$('atfiche').classList.contains('show')) return;
  /* le focus est hors de la fiche (tombé sur la page) : on le ramène dedans */
  if (!$('atfiche').contains(document.activeElement)){
    ev.preventDefault();
    $('atfichecarte').focus({ preventScroll: true });
    return;
  }
  const f = Array.prototype.filter.call($('atfichecarte').querySelectorAll('button, input, select, textarea, [tabindex="0"]'),
    function(e){ return !e.disabled && e.offsetParent !== null; });
  if (!f.length) return;
  const premier = f[0], dernier = f[f.length - 1], a = document.activeElement;
  if (ev.shiftKey && (a === premier || a === $('atfichecarte'))){ ev.preventDefault(); dernier.focus(); }
  else if (!ev.shiftKey && a === dernier){ ev.preventDefault(); premier.focus(); }
});

function boutonsDir(name, actuelle, avecAucune){
  let h = '<div class="atdirs">';
  if (avecAucune)
    h += '<button type="button" data-' + name + '="-1" aria-pressed="' + (actuelle === undefined || actuelle === null ? 'true' : 'false') + '">aucune</button>';
  for (let d = 0; d < 4; d++)
    h += '<button type="button" data-' + name + '="' + d + '" aria-pressed="' + (actuelle === d ? 'true' : 'false') + '">' +
      DIRLET[d] + '</button>';
  return h + '</div>';
}

function champ(label, id, valeur, aide){
  return '<label class="atchamp"><span>' + label + '</span>' +
    '<input id="' + id + '" type="text" autocomplete="off" value="' + echapper(valeur) + '"' +
    ' aria-describedby="' + id + 'err"></label>' +
    '<div class="aterrchamp" id="' + id + 'err" role="status" hidden></div>' +
    (aide ? '<div class="atok" style="margin:-4px 0 8px">' + aide + '</div>' : '');
}
/* Une fraction mal tapée (« 1/0 », « 1/ », « a ») ne change rien au niveau, mais
   le champ doit le DIRE : sans ça, le plateau gardait l'ancienne valeur en
   silence pendant que le champ montrait autre chose (revue Codex, G9). */
function signalerChamp(input, faux, garde){
  const err = $(input.id + 'err');
  const etaitFaux = input.getAttribute('aria-invalid') === 'true';
  input.setAttribute('aria-invalid', faux ? 'true' : 'false');
  /* Le champ devient invalide : le brouillon revient à l'objet d'avant
     (niveauAEnregistrer), même si une valeur de passage était déjà écrite. */
  if (faux && !etaitFaux) enregistrerBrouillon();
  if (!err) return;
  err.hidden = !faux;
  err.textContent = faux
    ? '« ' + input.value.trim() + ' » n\u2019est pas une fraction : écris par exemple 2, 1/2 ou 3/4.' +
      (garde ? ' Le niveau garde ' + garde + '.' : '')
    : '';
}

/* L'objet tel qu'il était à l'ouverture de sa fiche, solutions comprises. Les
   champs s'appliquent pendant la frappe : taper « 1/0 » passe par « 1 », qui est
   valable. Si l'on ferme la fiche sur une fraction invalide, on rend l'objet
   d'avant au lieu de garder la valeur de passage (contre-avis Codex, P7). */
let instantane = null;
function ficheObjet(o){
  if (!instantane || !$('atfiche').classList.contains('show') || instantane.type !== o.type || instantane.i !== o.i){
    const tab = D[TABLEAU[o.type]];
    instantane = tab && tab[o.i] ? { type: o.type, i: o.i, obj: JSON.parse(JSON.stringify(tab[o.i])),
      sol: D.sol, solMin: D.solMin, solB: D.solB } : null;
  }
  fichePosee = o;
  /* « Déplacer » est ici, à côté de « Retirer » : c'est dans cette fiche qu'on
     est déjà quand on veut bouger l'objet, et le geste réutilise la main que
     l'on connaît — on prend, on touche la case d'arrivée, Échap annule. */
  const pied = '<button type="button" class="atbtn" id="atfichedeplacer">Déplacer</button>' +
               '<button type="button" class="atbtn danger" id="atficheretirer">Retirer</button>' +
               '<button type="button" class="atbtn" id="atfichefermer">Fermer</button>';

  if (o.type === 'sun'){
    const s = D.suns[o.i];
    ouvrirFiche('Soleil',
      '<div class="atapercu">' + ico(sunSVG({ x: 0, y: 0, dir: s.dir, val: s.val }), SUNGRAD) + '</div>' +
      '<label class="atchamp"><span>Direction du rayon</span></label>' + boutonsDir('sdir', s.dir, false) +
      '<div style="height:10px"></div>' +
      champ('Valeur du rayon (1 par défaut ; « 2 » ou « 1/2 » aussi)', 'atsunval', fracTxt(s.val) || '1'),
      pied);
  } else if (o.type === 'target'){
    const t = D.targets[o.i];
    ouvrirFiche(nomObjet('target'),
      '<div class="atapercu">' + ico(targetSVG({ x: 0, y: 0, need: t.need, disp: t.disp, porte: t.porte }, null, '', 0, D.w)) + '</div>' +
      champ('Fraction attendue', 'attneed', fracTxt(t.need)) +
      '<label class="atchamp"><span>Porte orientée : le rayon ne peut entrer que par ce côté</span></label>' +
      boutonsDir('tporte', t.porte, true) +
      '<div style="height:10px"></div>' +
      champ('Écriture affichée (facultatif : « 0,5 », « 25 % », « 2/4 »)', 'attdisp', t.disp || ''),
      pied);
  } else if (o.type === 'rock'){
    ouvrirFiche(nomObjet('rock'),
      '<div class="atapercu">' + ico(obstacleSVG(D.w)(0, 0, 0)) + '</div>' +
      '<p class="atok">Aucun réglage : le décor prend la peau du monde choisi — patate de '
      + 'corail au lagon, carreau de cannes aux champs de canne, fougère arborescente à '
      + 'la forêt, '
      + 'roche de basalte ailleurs — exactement comme dans le jeu.</p>',
      pied);
  } else if (o.type === 'fruit'){
    const f = D.fruits[o.i];
    ouvrirFiche('Fruit',
      '<div class="atapercu">' + ico(fruitSVG(fruitDuMonde(D.w), 0, 0, false) + fruitValSVG(0, 0, f[2])) + '</div>' +
      champ('Valeur du fruit (vide = fruit simple ; « 1/4 » = fruit marqué)', 'atfval', f[2] ? fracTxt(f[2]) : '',
        'Un fruit marqué n\u2019est ramassé que par un rayon de cette valeur exacte.'),
      pied);
  } else if (o.type === 'gate'){
    const g = D.gates[o.i];
    ouvrirFiche('Passe étroite',
      '<div class="atapercu">' + ico(gateSVG({ x: 0, y: 0, max: g.max, disp: g.disp, sens: g.sens })) + '</div>' +
      champ('Fraction maximale qui passe', 'atgmax', fracTxt(g.max),
        'Un rayon passe si sa valeur est inférieure ou égale à celle-ci.') +
      '<p class="atok">Le rayon la traverse\u00a0:</p><div class="atdirs">' +
      [['h', '↔ de gauche à droite'], ['v', '↕ de haut en bas']].map(function(c){
        return '<button type="button" data-gsens="' + c[0] + '" aria-pressed="' + (c[0] === (g.sens === 'v' ? 'v' : 'h')) + '">' + c[1] + '</button>';
      }).join('') + '</div>',
      pied);
  } else if (o.type === 'fixed'){
    const d = D.fixed[o.i][0];
    ouvrirFiche('Pièce scellée : ' + PNAME[d.t],
      '<div class="atapercu">' + ico(pieceStatic(d) + fixedFrame()) + '</div>' +
      fichePieceCorps(d) +
      '<p class="atok">Scellée sur le plateau : l\u2019élève ne peut ni la déplacer ni la reprendre.</p>',
      '<button type="button" class="atbtn" id="atficheboite">Remettre dans la boîte</button>' + pied);
  }
}

/* Le dépliant « flèches une à une » reste ouvert quand la fiche se redessine
   (changer une flèche) : il se refermait et le focus tombait sur la page (G2). */
let flechesOuvertes = false;
$('atfiche').addEventListener('toggle', function(ev){
  if (ev.target && ev.target.id === 'atfleches') flechesOuvertes = ev.target.open;
}, true);
function fichePieceCorps(d){
  let h = '<div class="atrang" style="margin-bottom:10px">' +
    '<button type="button" class="atbtn" id="atpiecetourne">Tourner d\u2019un quart de tour</button></div>' +
    '<details id="atfleches"' + (flechesOuvertes ? ' open' : '') +
    '><summary style="color:#9fb7d8;cursor:pointer;padding:8px 0">Choisir les flèches une à une</summary>';
  if (d.t === 'm'){
    h += '<label class="atchamp"><span>Première entrée</span></label>' + boutonsDir('pin0', d.ins[0], false);
    h += '<div style="height:8px"></div><label class="atchamp"><span>Deuxième entrée</span></label>' + boutonsDir('pin1', d.ins[1], false);
    h += '<div style="height:8px"></div><label class="atchamp"><span>Sortie</span></label>' + boutonsDir('pout', d.out, false);
  } else if (d.t === 's2' || d.t === 's3'){
    h += '<label class="atchamp"><span>Entrée</span></label>' + boutonsDir('pin', d.in, false);
    d.outs.forEach(function(o, k){
      h += '<div style="height:8px"></div><label class="atchamp"><span>Sortie ' + (k + 1) + '</span></label>' +
        boutonsDir('pouts' + k, o, false);
    });
  } else {
    h += '<label class="atchamp"><span>Entrée</span></label>' + boutonsDir('pin', d.in, false);
    h += '<div style="height:8px"></div><label class="atchamp"><span>Sortie</span></label>' + boutonsDir('pout', d.out, false);
  }
  return h + '</details>';
}

function tournerPiece(d){
  const r = function(v){ return (v + 1) % 4; };
  if (d.ins) d.ins = d.ins.map(r);
  if (d.outs) d.outs = d.outs.map(r);
  if (d.in !== undefined) d.in = r(d.in);
  if (d.out !== undefined) d.out = r(d.out);
}

function fichePiece(i){
  const d = D.tools[i];
  fichePosee = { type: 'outil', i: i };
  ouvrirFiche('Pièce de la boîte : ' + PNAME[d.t],
    '<div class="atapercu">' + ico(pieceStatic(d)) + '</div>' + fichePieceCorps(d),
    '<button type="button" class="atbtn" id="atfichesceller">Sceller sur le plateau</button>' +
    '<button type="button" class="atbtn danger" id="atficheretirer">Retirer de la boîte</button>' +
    '<button type="button" class="atbtn" id="atfichefermer">Fermer</button>');
}

/* Pièce dont la fiche est ouverte, quelle que soit sa provenance. */
function pieceCourante(){
  if (!fichePosee) return null;
  if (fichePosee.type === 'outil') return D.tools[fichePosee.i];
  if (fichePosee.type === 'fixed') return D.fixed[fichePosee.i][0];
  return null;
}

function rouvrirFiche(){
  if (!fichePosee) return;
  const o = fichePosee;
  if (o.type === 'outil') fichePiece(o.i); else ficheObjet(o);
}

/* ===================== Brouillons ===================== */

/* Audit « données reçues » (15/10/2026) : le dépôt relu de l'appareil n'est pas un
   objet de confiance. Un brouillon n'est gardé que si son identifiant a la forme
   que nouvelId() fabrique (il s'écrit dans les attributs data-br de la liste) ;
   le nom, la date et le niveau restent ce qu'ils sont, et la liste les échappe. */
function idBrouillonValide(id){
  return typeof id === 'string' && /^br[0-9a-z]{1,24}$/.test(id);
}
function lireDepot(){
  try {
    const brut = localStorage.getItem(CLE_BROUILLONS);
    const d = brut ? JSON.parse(brut) : null;
    if (d && Array.isArray(d.liste)){
      d.liste = d.liste.filter(function(e){ return e && typeof e === 'object' && idBrouillonValide(e.id); });
      return d;
    }
  } catch (e) {}
  return { v: 1, courant: null, liste: [] };
}
function ecrireDepot(d){
  try { localStorage.setItem(CLE_BROUILLONS, JSON.stringify(d)); } catch (e) {}
}
function nouvelId(){
  return 'br' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
}
/* Le niveau tel qu'il serait si l'on reposait ce qu'on tient : c'est LUI qu'on
   enregistre. Avant, l'enregistrement était seulement suspendu pendant un
   déplacement : une pièce à sceller, un enregistrement déjà programmé ou une
   retouche faite en tenant l'objet le faisaient disparaître au rechargement
   (contre-avis Codex 18/12, P1, P2, P6). */
function niveauComplet(){
  const n = JSON.parse(JSON.stringify(D));
  if (!tenuHorsDuNiveau()) return n;
  const item = JSON.parse(JSON.stringify(enMain.deplace ? enMain.item : enMain.def));
  if (enMain.deplace){
    const x = enMain.depuis[0], y = enMain.depuis[1], t = enMain.type;
    if (t === 'rock' || t === 'fruit'){ item[0] = x; item[1] = y; }
    else if (t === 'fixed'){ item[1] = x; item[2] = y; }
    else { item.x = x; item.y = y; }
  }
  const tab = enMain.deplace ? n[TABLEAU[enMain.type]] : n.tools;
  const k = enMain.index;
  if (Number.isInteger(k) && k >= 0 && k <= tab.length) tab.splice(k, 0, item); else tab.push(item);
  return n;
}
/* Ce qu'on écrit dans le brouillon : le niveau complet, mais tant qu'un champ
   de la fiche ouverte est une fraction invalide, l'objet d'AVANT (celui de
   l'ouverture de la fiche, solutions comprises). Sans ça, recharger la page
   pendant la frappe de « 1/0 » gardait la valeur de passage « 1 » et perdait les
   solutions (contre-avis Codex, P7 résiduel). */
/* Une fraction de la fiche ouverte n'est pas (ou plus) une valeur sûre :
   invalide (« 1/0 »), ou vidée après une valeur de passage (contre-avis Codex). */
const CHAMPS_FRACTION = ['atsunval', 'attneed', 'atgmax'];
function ficheIncomplete(){
  if (!$('atfiche').classList.contains('show')) return false;
  if ($('atfiche').querySelector('input[aria-invalid="true"]')) return true;
  return CHAMPS_FRACTION.some(function(id){ const e = $(id); return e && $('atfiche').contains(e) && e.value.trim() === ''; });
}
/* Rend à l'objet de la fiche sa valeur d'ouverture (solutions comprises) si
   une fraction n'est pas sûre. Rend true si quelque chose a été rétabli. */
function retablirSiIncomplet(){
  const ins = instantane, o = fichePosee;
  if (!ficheIncomplete() || !ins || !o || ins.type !== o.type || ins.i !== o.i || !D[TABLEAU[o.type]][o.i]) return false;
  D[TABLEAU[o.type]][o.i] = JSON.parse(JSON.stringify(ins.obj));
  D.sol = ins.sol; D.solMin = ins.solMin; D.solB = ins.solB;
  return true;
}
function niveauAEnregistrer(){
  const n = niveauComplet();
  const ins = instantane, o = fichePosee;
  if (!ins || !o || tenuHorsDuNiveau() || !ficheIncomplete()) return n;
  const tab = n[TABLEAU[o.type]];
  if (ins.type !== o.type || ins.i !== o.i || !tab || !tab[o.i]) return n;
  tab[o.i] = JSON.parse(JSON.stringify(ins.obj));
  n.sol = JSON.parse(JSON.stringify(ins.sol));
  n.solMin = ins.solMin === undefined ? undefined : JSON.parse(JSON.stringify(ins.solMin));
  n.solB = ins.solB === undefined ? undefined : JSON.parse(JSON.stringify(ins.solB));
  if (n.solMin === undefined) delete n.solMin;
  if (n.solB === undefined) delete n.solB;
  return n;
}
let depotEnAttente = false;
function deposerMaintenant(){
  clearTimeout(minuteurDepot);
  depotEnAttente = false;
  const d = lireDepot();
  if (!brouillonId) brouillonId = nouvelId();
  const entree = {
    id: brouillonId,
    nom: D.name || 'Sans nom',
    maj: new Date().toISOString(),
    origine: origineNom,
    niveau: niveauAEnregistrer()
  };
  const k = d.liste.findIndex(function(e){ return e.id === brouillonId; });
  if (k >= 0) d.liste[k] = entree; else d.liste.push(entree);
  d.courant = brouillonId;
  ecrireDepot(d);
}
function enregistrerBrouillon(){
  perimerExport();
  clearTimeout(minuteurDepot);
  depotEnAttente = true;
  minuteurDepot = setTimeout(deposerMaintenant, 250);
}
/* Quitter ou recharger la page dans le quart de seconde qui suit une retouche :
   on écrit tout de suite ce qui attendait. */
window.addEventListener('pagehide', function(){ if (depotEnAttente) deposerMaintenant(); });
document.addEventListener('visibilitychange', function(){
  if (document.visibilityState === 'hidden' && depotEnAttente) deposerMaintenant();
});
function chargerBrouillon(e){
  finirDepot();
  D = normaliser(e.niveau);
  LV[ATIDX] = D;
  brouillonId = e.id;
  origineNom = e.origine || null;
  enMain = null;
  tout();
}
function listeBrouillons(){
  const d = lireDepot();
  if (!d.liste.length){
    ouvrirFiche('Mes brouillons', '<p class="atok">Aucun brouillon pour l\u2019instant. ' +
      'Tout ce que tu poses ici est enregistré automatiquement sur cet appareil.</p>',
      '<button type="button" class="atbtn" id="atfichefermer">Fermer</button>');
    return;
  }
  const html = '<ul class="atliste">' + d.liste.map(function(e){
    const n = e.niveau || {};
    const quand = echapper(String(e.maj || '').slice(0, 10));
    return '<li><button type="button" class="nom" data-br="' + e.id + '">' +
      echapper(e.nom) + '<small>' + echapper(n.cols || '?') + '×' + echapper(n.rows || '?') + ' · ' + quand +
      (e.id === brouillonId ? ' · en cours' : '') + '</small></button>' +
      '<button type="button" class="atbtn mini" data-brdup="' + e.id + '">Dupliquer</button>' +
      '<button type="button" class="atbtn mini danger" data-brdel="' + e.id + '">Supprimer</button></li>';
  }).join('') + '</ul>';
  ouvrirFiche('Mes brouillons', html, '<button type="button" class="atbtn" id="atfichefermer">Fermer</button>');
}

/* ===================== Charger un niveau du jeu ===================== */

function listeNiveauxDuJeu(){
  let html = '<ul class="atliste">';
  WORLDS.forEach(function(w){
    const lot = NIVEAUX_DU_JEU.filter(function(n){ return n.w === w.id; });
    if (!lot.length) return;
    html += '<li style="border:none;padding-top:10px"><b style="color:#ffc94d">' + w.label + '</b></li>';
    lot.forEach(function(n){
      html += '<li><button type="button" class="nom" data-jeu="' + n.i + '">' + echapper(n.name) + '</button></li>';
    });
  });
  html += '</ul>';
  ouvrirFiche('Charger un niveau du jeu (' + NIVEAUX_DU_JEU.length + ')', html,
    '<button type="button" class="atbtn" id="atfichefermer">Fermer</button>');
}

function chargerNiveauDuJeu(i){
  finirDepot();
  D = normaliser(JSON.parse(JSON.stringify(LV[i])));
  LV[ATIDX] = D;
  origineNom = LV[i].name;
  brouillonId = null;
  enMain = null;
  fermerFiche();
  tout();
  message('« ' + echapper(D.name) + ' » chargé. À l\u2019export, l\u2019atelier signalera qu\u2019il s\u2019agit d\u2019une retouche.', 'ok');
}

/* Un niveau relu (brouillon de l'appareil, texte collé) n'est pas un objet de
   confiance (audit « données reçues », 15/10/2026) : chaque champ reprend son
   type — entiers, fractions [n, d], textes — avant d'entrer dans le dessin du
   plateau et les messages, qui les écrivent en HTML. */
function entierOu(v, defaut){ return Number.isInteger(v) ? v : (Number.isInteger(Number(v)) ? Number(v) : defaut); }
function texteOu(v, defaut){ return typeof v === 'string' ? v : (v == null ? defaut : String(v)); }
function fracOu(f, defaut){
  return Array.isArray(f) && Number.isInteger(entierOu(f[0], null)) && Number.isInteger(entierOu(f[1], null)) && entierOu(f[1], 0) > 0
    ? [entierOu(f[0], 0), entierOu(f[1], 1)] : defaut;
}
function liste(v){ return Array.isArray(v) ? v : []; }
function normaliser(n){
  n = n && typeof n === 'object' ? n : {};
  const v = niveauVide();
  v.w = WORLDS.some(function(w){ return w.id === n.w; }) ? n.w : 'lagon';
  v.name = texteOu(n.name, '');
  v.sub = texteOu(n.sub, '');
  v.hint = texteOu(n.hint, '');
  v.cols = Math.min(COLS_MAX, Math.max(COLS_MIN, entierOu(n.cols, 9)));
  v.rows = Math.min(ROWS_MAX, Math.max(ROWS_MIN, entierOu(n.rows, 6)));
  v.suns = liste(n.suns).filter(function(s){ return s && typeof s === 'object'; }).map(function(s){
    const o = { x: entierOu(s.x, 0), y: entierOu(s.y, 0), dir: entierOu(s.dir, 0) };
    const val = fracOu(s.val, null);
    if (val) o.val = val;
    return o;
  });
  v.targets = liste(n.targets).filter(function(t){ return t && typeof t === 'object'; }).map(function(t){
    const o = { x: entierOu(t.x, 0), y: entierOu(t.y, 0), need: fracOu(t.need, [1, 1]) };
    if (t.disp) o.disp = texteOu(t.disp, '');
    if (t.porte !== undefined) o.porte = entierOu(t.porte, 0);
    return o;
  });
  v.rocks = liste(n.rocks).filter(Array.isArray).map(function(r){ return [entierOu(r[0], 0), entierOu(r[1], 0)]; });
  v.fruits = liste(n.fruits).filter(Array.isArray).map(function(f){
    return f.length > 2 ? [entierOu(f[0], 0), entierOu(f[1], 0), fracOu(f[2], [1, 1])] : [entierOu(f[0], 0), entierOu(f[1], 0)];
  });
  v.gates = liste(n.gates).filter(function(g){ return g && typeof g === 'object'; }).map(function(g){
    const o = { x: entierOu(g.x, 0), y: entierOu(g.y, 0), max: fracOu(g.max, [1, 1]) };
    if (g.disp) o.disp = texteOu(g.disp, '');
    if (g.sens === 'v') o.sens = 'v';
    return o;
  });
  v.fixed = liste(n.fixed).filter(function(f){ return Array.isArray(f) && f[0] && typeof f[0] === 'object'; })
    .map(function(f){ return [f[0], entierOu(f[1], 0), entierOu(f[2], 0)]; });
  v.tools = liste(n.tools).filter(function(d){ return d && typeof d === 'object'; });
  v.sol = liste(n.sol);
  v.solMin = Array.isArray(n.solMin) ? n.solMin : null;
  v.solB = Array.isArray(n.solB) ? n.solB : null;
  if (typeof n.dec === 'string' && /^[a-z0-9_-]{1,40}$/i.test(n.dec)) v.dec = n.dec;
  /* Les réglages pédagogiques d'un niveau du jeu (intro, cours, coursSiAbsent,
     coursFruits, defi) étaient perdus en le retouchant : 15 niveaux sur 73
     (contre-avis Codex, P9). Ils voyagent à part, dans `garde`, que le moteur ne
     lit pas : l'atelier joue le niveau nu, et l'export les rend tels quels. */
  const src = n.garde && typeof n.garde === 'object' ? n.garde : n;
  const mot = function(x){ return typeof x === 'string' && /^[a-z0-9_-]{1,40}$/i.test(x); };
  const garde = {};
  if (mot(src.intro)) garde.intro = src.intro;
  if (mot(src.cours)) garde.cours = src.cours;
  if (Array.isArray(src.coursSiAbsent) && src.coursSiAbsent.length && src.coursSiAbsent.every(mot))
    garde.coursSiAbsent = src.coursSiAbsent.slice();
  if (mot(src.coursFruits)) garde.coursFruits = src.coursFruits;
  if (src.defi === true) garde.defi = true;
  if (src.virgule === true) garde.virgule = true;
  if (Object.keys(garde).length) v.garde = garde;
  return v;
}

/* ===================== Mode Jouer ===================== */

/* Le niveau est-il déjà gagné plateau vide ? Question moins théorique qu'elle en
   a l'air : si oui, `redraw()` lance la célébration dès l'ouverture, et
   `boardClick` refuse alors tout clic (`if(celebrating)return;`) — l'élève se
   retrouve devant un niveau qu'il ne peut pas jouer. On simule dans le vrai
   moteur, sur un plateau vide, en remettant ensuite l'état comme on l'a trouvé. */
function gagneSansPiece(){
  const sim = simulerBrouillon();
  return !!(sim && sim.win);
}

function obstaclesAuJeu(){
  const pb = [];
  if (!D.suns.length) pb.push('Il faut au moins un soleil.');
  if (!D.targets.length) pb.push('Il faut au moins une case créole.');
  if (!D.tools.length) pb.push(D.fixed.length
    ? 'La boîte est vide : les pièces scellées ne se déplacent pas, l\u2019élève n\u2019aurait rien à poser. Ajoute au moins une pièce dans la boîte.'
    : 'La boîte est vide : ajoute au moins une pièce.');
  if (!pb.length && gagneSansPiece())
    pb.push('Ce niveau est déjà gagné sans poser aucune pièce : le rayon arrive tel quel dans la case. ' +
      'Le jeu lancerait la célébration à l’ouverture et le plateau ne répondrait plus. ' +
      'Mets un obstacle sur le trajet direct, ou demande une autre fraction.');
  return pb;
}

/* ===================== Mesurer la difficulté (23/12/2026) =====================
   Le solveur de l'atelier des élèves, avec le même budget : un même niveau reçoit
   le même verdict des deux côtés. Il tourne dans un Worker (sa propre copie du
   moteur) ; sans Worker, dans la page, en rendant `cur` et `state.placed`. */
const MESURE_BUDGET = 150000, MESURE_DELAI = 12000;
let mesureCle = null, mesureTravail = null;
function cleMesure(){
  return JSON.stringify([D.cols, D.rows, D.suns, D.targets, D.rocks, D.fruits, D.gates, D.fixed, D.tools]);
}
/* Le verdict ne décrit que le niveau mesuré : au moindre changement il s'en va. */
function perimerMesure(){
  if (mesureCle === null || mesureCle === cleMesure()) return;
  if (mesureTravail) mesureTravail.terminate();
  mesureTravail = null; mesureCle = null;
  $('atmesure').innerHTML = '';
}
function mesurerNiveau(){
  reposerSiTenu();
  if (mesureTravail) return;
  const pb = obstaclesAuJeu();
  if (pb.length){ messages(pb, 'aterr'); return; }
  const cle = mesureCle = cleMesure();
  const niveau = JSON.parse(JSON.stringify(D));
  $('atmesure').innerHTML = '<p>Le mesureur essaie ton niveau…</p><progress max="1" value="0"></progress>';
  const fin = function(m){
    if (mesureCle !== cle) return;
    mesureTravail = null;
    $('atmesure').innerHTML = m ? verdictMesure(m) : '<p>La mesure n’a pas marché. Touche « Mesurer » pour réessayer.</p>';
  };
  const ici = function(){
    if (mesureCle !== cle) return;
    const attente = setTimeout(function(){
      const memCur = cur, memPlaced = state.placed;
      let m = null;
      try { m = SOLVEUR_ELEVE.mesurer(niveau, { budget: 30000, delai: 4000 }); } catch (e) { m = null; }
      cur = memCur; state.placed = memPlaced;
      fin(m);
    }, 30);
    mesureTravail = { terminate: function(){ clearTimeout(attente); } };
  };
  let w = null;
  try { w = new Worker('soley/js/solveur-worker.js'); } catch (e) { w = null; }
  if (!w) return ici();
  mesureTravail = w;
  w.onmessage = function(ev){
    if (ev.data.type === 'progres'){
      const p = $('atmesure').querySelector('progress');
      if (p && mesureCle === cle) p.value = Math.min(1, ev.data.n / MESURE_BUDGET);
    } else {
      w.terminate();
      if (ev.data.type === 'fin') fin(ev.data.mesure); else ici();
    }
  };
  w.onerror = function(){ w.terminate(); ici(); };
  w.postMessage({ niveau: niveau, budget: MESURE_BUDGET, delai: MESURE_DELAI });
}
function verdictMesure(m){
  const d = m.difficulte;
  if (!m.G) return m.debord
    ? '<p><b class="cran c3">Redoutable</b> ou impossible</p><p>Le mesureur s’est arrêté après ' + nombre(m.E) +
      ' essais sans trouver de solution. Gagne-le toi-même pour être sûr qu’il est possible.</p>'
    : '<p><b>Aucune solution trouvée</b></p><p>Le mesureur a fait le tour des ' + nombre(m.E) +
      ' poses utiles : ce niveau semble impossible.</p>';
  const notes = m.conseils.slice();
  if (D.fruits.length && !m.Gtout)
    notes.push(m.debord ? 'Aucune solution trouvée ne ramasse tous les fruits.' : 'Aucune solution ne ramasse tous les fruits : le 2e soleil est impossible.');
  return '<p><b class="cran c' + d.cran + '">' + d.mot + '</b> comme « ' + echapper(d.comme) + ' »</p>' +
    '<p>En posant les pièces au hasard, il faut environ ' + pluriel(nombre(Math.max(1, Math.round(m.Rth))), 'essai', m.Rth >= 1.5) + '. ' +
    (m.debord ? 'La plus courte solution trouvée prend ' : 'Il faut au moins ') + pluriel(m.prof, 'pièce') + '.</p>' +
    (m.debord ? '<p>Mesure arrêtée avant la fin : c’est une estimation.</p>' : '') +
    (notes.length ? '<ul>' + notes.map(function(c){ return '<li>' + c + '</li>'; }).join('') + '</ul>' : '');
}
function nombre(n){ return n.toLocaleString('fr-FR'); }

function ongletActif(nom){
  $('atongatelier').setAttribute('aria-pressed', String(nom === 'atelier'));
  $('atongjouer').setAttribute('aria-pressed', String(nom === 'jouer'));
}

function allerJouer(){
  reposerSiTenu();
  const pb = obstaclesAuJeu();
  if (pb.length){ messages(pb, 'aterr'); ongletActif('atelier'); return false; }
  message('');
  LV[ATIDX] = D;
  document.body.classList.add('at-jouer');
  openLevel(ATIDX);
  ongletActif('jouer');
  return true;
}

function allerAtelier(){
  clearCeleb();
  $('winov').classList.remove('show');
  document.body.classList.remove('at-jouer');
  show('atelier');
  ongletActif('atelier');
  tout();
}

function placementsCourants(){
  return Object.keys(state.placed).map(function(k){
    const p = k.split(',');
    return [state.placed[k].ti, +p[0], +p[1]];
  }).sort(function(a, c){ return a[0] - c[0] || a[1] - c[1] || a[2] - c[2]; });
}

function majBandeau(){
  const sim = simulate();
  const pl = placementsCourants();
  const totF = D.fruits.length, prisF = sim.fruits.size;
  const tousLesFruits = prisF === totF;
  $('atwinbilan').innerHTML =
    '<b>' + pl.length + ' pièce' + (pl.length > 1 ? 's' : '') + ' posée' + (pl.length > 1 ? 's' : '') + '</b>' +
    (totF ? ' · fruits ramassés <b>' + prisF + '/' + totF + '</b>' : ' · aucun fruit dans ce niveau');
  $('atwinnote').textContent = 'La taille de la solution de référence devient le par du défi de maîtrise : ' +
    'trois petits soleils = réussir avec au plus ' + pl.length + ' pièce' + (pl.length > 1 ? 's' : '') + '.';
  const bs = $('atwinsol');
  bs.disabled = !tousLesFruits;
  bs.textContent = tousLesFruits
    ? 'Garder comme solution de référence'
    : 'Solution de référence : il manque des fruits (' + prisF + '/' + totF + ')';
  $('atwinsolmin').disabled = false;
}

/* ===================== Export ===================== */

function ctorPiece(d){
  if (d.t === 'b')  return 'b(' + d.in + ',' + d.out + ')';
  if (d.t === 's2') return 's2(' + d.in + ',' + d.outs.join(',') + ')';
  if (d.t === 's3') return 's3(' + d.in + ',' + d.outs.join(',') + ')';
  if (d.t === 'm')  return 'mg(' + d.ins.join(',') + ',' + d.out + ')';
  if (d.t === 'x2') return 'x2(' + d.in + ',' + d.out + ')';
  if (d.t === 'x3') return 'x3(' + d.in + ',' + d.out + ')';
  return '';
}
/* JSON.stringify protège TOUT ce qui casserait la chaîne (guillemet, barre
   oblique inverse, retour à la ligne d'une consigne sur deux lignes,
   tabulation…) et donne une chaîne JavaScript valide (B5, 18/12/2026). */
function txtStr(s){ return JSON.stringify(String(s)); }
function txtFrac(f){ return '[' + f[0] + ',' + f[1] + ']'; }
function txtSol(sol){
  return '[' + sol.map(function(e){ return '[' + e[0] + ',' + e[1] + ',' + e[2] + ']'; }).join(',') + ']';
}

function blocExport(){
  const L = [];
  const g = D.garde || {};
  L.push(' {w:\'' + D.w + '\',name:' + txtStr(D.name) + (D.dec ? ',dec:\'' + D.dec + '\'' : '') +
    (g.intro ? ',intro:\'' + g.intro + '\'' : '') + (g.cours ? ',cours:\'' + g.cours + '\'' : '') +
    (g.coursSiAbsent ? ',coursSiAbsent:[' + g.coursSiAbsent.map(function(c){ return '\'' + c + '\''; }).join(',') + ']' : '') +
    (g.coursFruits ? ',coursFruits:\'' + g.coursFruits + '\'' : '') + (g.defi ? ',defi:true' : '') +
    (g.virgule ? ',virgule:true' : '') + ',');
  L.push('  sub:' + txtStr(D.sub) + ',');
  if (D.hint && D.hint.trim()) L.push('  hint:' + txtStr(D.hint) + ',');
  L.push('  cols:' + D.cols + ',rows:' + D.rows + ',suns:[' + D.suns.map(function(s){
    return '{x:' + s.x + ',y:' + s.y + ',dir:' + s.dir + (s.val ? ',val:' + txtFrac(s.val) : '') + '}';
  }).join(',') + '],');
  L.push('  targets:[' + D.targets.map(function(t){
    return '{x:' + t.x + ',y:' + t.y + ',need:' + txtFrac(t.need) +
      (t.disp ? ',disp:' + txtStr(t.disp) : '') +
      (t.porte !== undefined ? ',porte:' + t.porte : '') + '}';
  }).join(',') + '],');
  if (D.fixed.length) L.push('  fixed:[' + D.fixed.map(function(f){
    return '[' + ctorPiece(f[0]) + ',' + f[1] + ',' + f[2] + ']';
  }).join(',') + '],');
  L.push('  rocks:[' + D.rocks.map(function(r){ return '[' + r[0] + ',' + r[1] + ']'; }).join(',') + '],');
  L.push('  fruits:[' + D.fruits.map(function(f){
    return '[' + f[0] + ',' + f[1] + (f[2] ? ',' + txtFrac(f[2]) : '') + ']';
  }).join(',') + '],');
  if (D.gates.length) L.push('  gates:[' + D.gates.map(function(g){
    return '{x:' + g.x + ',y:' + g.y + ',max:' + txtFrac(g.max) + (g.disp ? ',disp:' + txtStr(g.disp) : '') + (g.sens === 'v' ? ",sens:'v'" : '') + '}';
  }).join(',') + '],');
  L.push('  tools:[' + D.tools.map(ctorPiece).join(',') + '],');
  /* sol, puis solMin, puis solB (deuxième architecture) — même disposition que
     les entrées du dépôt : sol et solMin sur la même ligne, solB sur la sienne. */
  let fin = '  sol:' + txtSol(D.sol);
  if (D.solMin) fin += ',solMin:' + txtSol(D.solMin);
  if (D.solB) fin += ',\n  solB:' + txtSol(D.solB);
  L.push(fin + '},');
  return L.join('\n');
}

function avertissements(){
  const a = [];
  if (D.name && NOMS_DU_JEU.indexOf(D.name) >= 0 && D.name !== origineNom)
    a.push('Le nom « ' + echapper(D.name) + ' » est déjà pris par un niveau du jeu.');
  if (origineNom && D.name === origineNom)
    a.push('Retouche : ce bloc remplacera l\u2019entrée « ' + echapper(origineNom) + ' » de levels.js.');
  if (D.fruits.length && !D.solMin)
    a.push('Pas de solution minimale alors qu\u2019il y a des fruits : c\u2019est elle qui prouve que le fruit est hors du chemin gagnant.');
  if (D.sol.length && D.tools.length <= D.sol.length)
    a.push('La boîte n\u2019a aucun surplus (' + pluriel(D.tools.length, 'pièce') + ' pour ' + pluriel(D.sol.length, 'utile') + ') : le tri fait partie du casse-tête.');
  if (!D.rocks.length && !D.gates.length && !D.fixed.length)
    a.push('Aucun obstacle : le chemin risque d\u2019être direct.');
  if (gagneSansPiece())
    a.push('Ce niveau se gagne SANS poser aucune pièce : le rayon arrive tel quel dans la case.');
  if (!D.sub.trim()) a.push('La consigne est vide.');
  return a;
}

/* Le dernier bloc produit par « Exporter ». Il n'est bon à copier que tant
   qu'il décrit encore le brouillon : après un refus ou un changement du
   niveau, l'ancien bloc restait dans la zone et « Copier » le copiait (B4). */
let dernierExport = '';
let blocSorti = '';   /* le dernier bloc sorti par « Exporter », même après un collage */
/* Le bloc affiché est-il l'export du niveau TEL QU'IL EST ? « Copier » ne copie
   que celui-là : un ancien bloc, même retouché à la main (une ligne ajoutée),
   n'est plus copiable par ce bouton (contre-avis Codex, P4). */
function exportAJour(){
  return !!D.sol.length && $('attexte').value === blocExport();
}
/* Dès que le niveau change, le bloc sorti par « Exporter » est effacé avec son
   détail, même retouché à la main (une ligne ajoutée) : on ne peut plus copier
   à la main un ancien export (contre-avis Codex, P4/G5 résiduel). Un bloc
   COLLÉ dans la zone pour l'importer n'est jamais effacé : coller ou déposer
   du texte fait de la zone une zone d'import (dernierExport vidé). */
function perimerExport(){
  if (!dernierExport) return;
  if (!exportAJour()){
    $('attexte').value = '';
    oublierResumeExport();
    dernierExport = ''; blocSorti = '';
  }
}
/* Un export refusé vide la zone : on a demandé une sortie, l'ancienne (même
   retouchée à la main) ne doit pas passer pour la nouvelle (P4). */
function effacerExportPerime(){
  $('attexte').value = '';
  oublierResumeExport();
  dernierExport = ''; blocSorti = '';
}

function exporter(){
  reposerSiTenu();
  if (!D.sol.length){
    effacerExportPerime();
    message('Export refusé : il manque la solution de référence. Passe en « Jouer », gagne le niveau ' +
      'en ramassant tous les fruits, puis touche « Garder comme solution de référence ».', 'aterr');
    return null;
  }
  const bloc = blocExport();
  $('attexte').value = bloc;
  dernierExport = bloc; blocSorti = bloc;
  const av = avertissements();
  if (av.length) messageExport('Bloc prêt · ' + pluriel(av.length, 'point') + ' à vérifier, plus bas',
    ['Bloc produit. À vérifier :'].concat(av.map(function(x){ return '— ' + x; })), 'info');
  else messageExport('Bloc produit, prêt à coller dans levels.js.',
    ['Bloc produit, aucun avertissement. Il est prêt à coller dans levels.js.'], 'ok');
  return bloc;
}

function importer(){
  finirDepot();
  const t = $('attexte').value.trim();
  if (!t){ message('Colle d\u2019abord un bloc dans la zone de texte.', 'aterr'); return false; }
  let src = t;
  if (src.charAt(src.length - 1) === ',') src = src.slice(0, -1);
  let obj;
  try {
    /* Le bloc est du code de niveau écrit avec les constructeurs de levels.js :
       on le relit avec ces constructeurs-là, et rien d'autre dans la portée. */
    const f = new Function('b', 's2', 's3', 'mg', 'x2', 'x3', '"use strict";return (' + src + ');');
    obj = f(b, s2, s3, mg, x2, x3);
  } catch (e){
    message('Ce bloc n\u2019est pas lisible : ' + echapper(e.message), 'aterr');
    return false;
  }
  if (!obj || typeof obj !== 'object' || !obj.cols || !obj.rows || !Array.isArray(obj.targets)){
    message('Ce bloc ne ressemble pas à un niveau (il faut au moins cols, rows et targets).', 'aterr');
    return false;
  }
  /* Un plateau hors des bornes de l'atelier n'est pas ramené en silence :
     15×3 devenait 12×4 avec la maison hors du plateau (revue Codex). On
     refuse en disant pourquoi, et le brouillon en cours reste intact. */
  const c = Number(obj.cols), r = Number(obj.rows);
  if (!Number.isInteger(c) || !Number.isInteger(r) || c < COLS_MIN || c > COLS_MAX || r < ROWS_MIN || r > ROWS_MAX){
    message('Import refusé : le plateau fait ' + echapper(obj.cols) + '×' + echapper(obj.rows) + ', l\u2019atelier va de ' +
      COLS_MIN + ' à ' + COLS_MAX + ' colonnes et de ' + ROWS_MIN + ' à ' + ROWS_MAX + ' rangées.', 'aterr');
    return false;
  }
  const brut = coordonneesBrutes(obj, c, r);
  if (brut.length){
    message('Import refusé : ' + brut.slice(0, 3).join(', ') + (brut.length > 3 ? '…' : '') +
      ' (il faut des numéros de case entiers, dans le plateau).', 'aterr');
    return false;
  }
  const lu = normaliser(obj);
  const dehors = debordements(lu.cols, lu.rows, lu).concat(negatifs(lu));
  if (dehors.length){
    message('Import refusé : ' + dehors.join(', ') + (dehors.length > 1 ? ' sont' : ' est') + ' hors du plateau.', 'aterr');
    return false;
  }
  D = lu;
  LV[ATIDX] = D;
  origineNom = NOMS_DU_JEU.indexOf(D.name) >= 0 ? D.name : null;
  brouillonId = null;
  enMain = null;
  tout();
  message('Bloc importé : « ' + echapper(D.name || 'sans nom') + ' ».', 'ok');
  return true;
}

/* ===================== Écouteurs ===================== */

$('atongatelier').addEventListener('click', allerAtelier);
$('atongjouer').addEventListener('click', allerJouer);

/* ===================== Plein écran (ordinateur) =====================
   On demande le plein écran sur la PAGE entière, pas sur le plateau : les
   onglets, la palette et la boîte doivent rester à portée. Le jeu écoute déjà
   `fullscreenchange` de son côté et pose `body.immersive` — c'est sans effet
   gênant ici (la classe ne fait que masquer le défilement) et ça lui laisse
   ajuster son propre écran. Le bouton n'est visible que sur ordinateur. */
const btnPlein = $('atplein');
const demanderPlein = document.documentElement.requestFullscreen ||
  document.documentElement.webkitRequestFullscreen;
const quitterPlein = document.exitFullscreen || document.webkitExitFullscreen;
const enPlein = function(){
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
};
function majPlein(){
  const on = enPlein();
  btnPlein.setAttribute('aria-pressed', String(on));
  btnPlein.title = on ? 'Quitter le plein écran' : 'Plein écran';
  btnPlein.setAttribute('aria-label', btnPlein.title);
  btnPlein.firstElementChild.textContent = on ? '✕' : '⛶';
}
btnPlein.addEventListener('click', function(){
  if (typeof demanderPlein !== 'function' || typeof quitterPlein !== 'function'){
    alerte(['Ce navigateur ne laisse pas la page commander le plein écran. ' +
      'Sa touche F11 fait la même chose.'], 'info');
    return;
  }
  const p = enPlein() ? quitterPlein.call(document) : demanderPlein.call(document.documentElement);
  if (p && p.catch) p.catch(function(){
    alerte(['Le plein écran a été refusé par le navigateur. Essaie sa touche F11.'], 'info');
  });
});
['fullscreenchange', 'webkitfullscreenchange'].forEach(function(n){
  document.addEventListener(n, function(){
    majPlein();
    /* Le plateau se redessine à sa nouvelle taille (la consigne du plateau vide
       est dimensionnée en fonction de la largeur). */
    if ($('atelier').classList.contains('active')) dessinerPlateau();
  });
});
majPlein();

$('atcolmoins').addEventListener('click', function(){ changerGrille(-1, 0); });
$('atcolplus').addEventListener('click', function(){ changerGrille(1, 0); });
$('atrowmoins').addEventListener('click', function(){ changerGrille(0, -1); });
$('atrowplus').addEventListener('click', function(){ changerGrille(0, 1); });

$('atplateau').addEventListener('click', function(ev){
  const c = ev.target.closest ? ev.target.closest('.atcase') : null;
  if (!c) return;
  toucherCase(+c.dataset.x, +c.dataset.y);
});
$('atplateau').addEventListener('keydown', function(ev){
  const c = ev.target.closest ? ev.target.closest('.atcase') : null;
  if (!c || (ev.key !== 'Enter' && ev.key !== ' ')) return;
  ev.preventDefault();
  toucherCase(+c.dataset.x, +c.dataset.y);
});

/* Reposer ce qu'on tient. Une pièce à sceller retourne dans la boîte : elle en
   avait été retirée au moment du « sceller ». */
const REPOSE = {
  sun: 'Le soleil est reposé', target: 'La case créole est reposée',
  rock: 'La roche est reposée', fruit: 'Le fruit est reposé',
  gate: 'La passe étroite est reposée', fixed: 'La pièce est remise dans la boîte'
};
function reposerEnMain(){
  if (!enMain) return null;
  /* Un déplacement annulé remet l'objet EXACTEMENT d'où il vient, réglages
     compris : on n'a jamais perdu l'objet, on le tenait. */
  if (enMain.deplace){
    reinserer(enMain.type, enMain.item, enMain.depuis[0], enMain.depuis[1], enMain.index);
    enMain = null;
    return 'Déplacement annulé, l\u2019objet est revenu à sa place';
  }
  const dit = REPOSE[enMain.type];
  if (enMain.type === 'fixed'){
    const k = enMain.index;
    if (Number.isInteger(k) && k >= 0 && k <= D.tools.length) D.tools.splice(k, 0, enMain.def);
    else D.tools.push(enMain.def);
  }
  enMain = null;
  return dit;
}

/* Ce qu'on tient et qui n'existe plus ailleurs : un objet en cours de
   déplacement (sorti de son tableau) ou une pièce à sceller (sortie de la
   boîte). Le lâcher sans le reposer le ferait disparaître du brouillon. */
function tenuHorsDuNiveau(){
  return !!(enMain && (enMain.deplace || enMain.type === 'fixed'));
}
/* Avant tout geste qui lit le niveau entier (jouer, exporter, régler une pièce
   de la boîte) : ce qu'on tenait retourne à sa place. Rend la phrase à dire,
   ou null si on ne tenait rien de tel. */
function reposerSiTenu(){
  if (!tenuHorsDuNiveau()) return null;
  const dit = reposerEnMain();
  tout();
  return dit;
}

function toucherCase(x, y){
  const o = objetEn(x, y);
  if (enMain){
    if (o){
      /* Toucher un objet en tenant quelque chose ne doit JAMAIS être un refus
         muet : on repose ce qu'on tenait et on ouvre la fiche de ce qui est là.
         C'est ce refus silencieux qui donnait l'impression que rien n'était
         réglable (premier essai de Gwenael, 15/08). */
      const dit = reposerEnMain();
      tout();
      alerte([dit + ' : cette case était déjà occupée. Voici son réglage.'], 'info');
      /* On redemande qui occupe la case : reposer un objet peut décaler les
         indices du tableau où il revient. */
      const ici = objetEn(x, y);
      if (ici) ficheObjet(ici);
      return;
    }
    if (enMain.deplace){
      reinserer(enMain.type, enMain.item, x, y, enMain.index);
    } else if (enMain.type === 'fixed'){
      D.fixed.push([enMain.def, x, y]);
      const k = D.tools.indexOf(enMain.def);
      if (k >= 0) D.tools.splice(k, 1);
    } else poser(enMain.type, x, y);
    enMain = null;
    oublierSolutions();
    alerte([]);
    tout();
    return;
  }
  if (o) ficheObjet(o);
  else alerte(['Case vide. Touche d’abord un objet dans la palette, puis une case.'], 'info');
}

$('atpalette').addEventListener('click', function(ev){
  const bt = ev.target.closest('button[data-obj]');
  if (!bt) return;
  const type = bt.dataset.obj;
  /* B3 (revue Codex, 18/12/2026) : prendre un autre objet pendant un
     « Déplacer » écrasait l'objet tenu, qui disparaissait du brouillon. On le
     repose d'abord là d'où il vient, puis on prend ce qu'on a touché. */
  if (tenuHorsDuNiveau()){
    const memeType = enMain.type === type;
    const dit = reposerEnMain();
    if (!memeType) enMain = { type: type };
    tout();
    alerte([dit + '.'], 'info');
    return;
  }
  enMain = (enMain && enMain.type === type) ? null : { type: type };
  dessinerPalette();
});

$('atajout').addEventListener('click', function(ev){
  const bt = ev.target.closest('button[data-piece]');
  if (!bt) return;
  D.tools.push(PIECES[+bt.dataset.piece].neuf());
  oublierSolutions();
  tout();
});

$('atboite').addEventListener('click', function(ev){
  const bt = ev.target.closest('button[data-outil]');
  if (!bt) return;
  /* Les indices de la boîte bougent quand on y remet une pièce à sceller :
     on repose d'abord, puis on ouvre la pièce touchée, retrouvée par objet. */
  const voulu = D.tools[+bt.dataset.outil];
  const dit = reposerSiTenu();
  if (dit) alerte([dit + '.'], 'info');
  const i = D.tools.indexOf(voulu);
  if (i >= 0) fichePiece(i);
});

$('atmonde').addEventListener('change', function(){ D.w = $('atmonde').value; tout(); });
$('atnom').addEventListener('input', function(){ D.name = $('atnom').value; dessinerFiche(); enregistrerBrouillon(); });
$('atsub').addEventListener('input', function(){ D.sub = $('atsub').value; enregistrerBrouillon(); });
$('athint').addEventListener('input', function(){ D.hint = $('athint').value; enregistrerBrouillon(); });

/* Les réglages pour le jeu ne changent ni le plateau ni la boîte : les
   solutions gardées restent bonnes. */
function reglerGarde(cle, valeur){
  const g = D.garde || {};
  if (valeur) g[cle] = valeur; else delete g[cle];
  if (Object.keys(g).length) D.garde = g; else delete D.garde;
  enregistrerBrouillon();
}
$('atdefi').addEventListener('change', function(){ reglerGarde('defi', $('atdefi').checked); });
['intro', 'cours', 'coursFruits'].forEach(function(k){
  $('at' + k).addEventListener('change', function(){ reglerGarde(k, $('at' + k).value); });
});

$('atmesurer').addEventListener('click', mesurerNiveau);
$('atbrouillons').addEventListener('click', listeBrouillons);
$('atcharger').addEventListener('click', listeNiveauxDuJeu);
/* Changer de niveau : la dernière retouche de l'ancien est écrite d'abord. */
function finirDepot(){ if (depotEnAttente) deposerMaintenant(); }
$('atnouveau').addEventListener('click', function(){
  finirDepot();
  D = niveauVide();
  LV[ATIDX] = D;
  brouillonId = null; origineNom = null; enMain = null;
  $('attexte').value = '';
  $('atmsg').innerHTML = '';
  dernierExport = ''; blocSorti = '';
  message('Nouveau niveau vierge.', 'ok');
  tout();
});

$('atexporter').addEventListener('click', exporter);
/* Coller ou déposer un bloc ENTIER (zone vide, ou tout son texte sélectionné) :
   la zone sert à IMPORTER, elle n'est plus un export. Coller un morceau dans
   l'export, c'est le retoucher : il reste un export, effacé au prochain
   changement du niveau (contre-avis Codex). */
function remplaceTout(z){ return z.value === '' || (z.selectionStart === 0 && z.selectionEnd === z.value.length); }
['paste', 'drop'].forEach(function(t){
  $('attexte').addEventListener(t, function(){
    const z = $('attexte');
    if (t === 'drop' ? z.value === '' : remplaceTout(z)){ dernierExport = ''; oublierResumeExport(); }
  });
});
$('attexte').addEventListener('input', function(){
  const v = $('attexte').value;
  /* Ctrl+Z après un collage : l'ancien export revient, il redevient périssable */
  if (!dernierExport && blocSorti && v === blocSorti) dernierExport = blocSorti;
  /* Retoucher l'export à la main : son résumé (« Bloc prêt… ») ne le décrit plus. */
  if (dernierExport && v !== dernierExport) oublierResumeExport();
});
$('atimporter').addEventListener('click', importer);
$('atcopier').addEventListener('click', function(){
  const z = $('attexte');
  if (!z.value){ message('Rien à copier : touche d\u2019abord « Exporter le niveau ».', 'aterr'); return; }
  if (!exportAJour()){
    message('Ce bloc n\u2019est pas l\u2019export du niveau tel qu\u2019il est (le niveau ou le texte a changé) : touche à nouveau « Exporter le niveau ».', 'aterr');
    return;
  }
  z.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) {}
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(z.value);
  message(ok ? 'Bloc copié.' : 'Sélectionné : fais « copier » pour le mettre dans le presse-papier.', 'ok');
});

/* --- la feuille de réglage : un seul écouteur pour tout son contenu --- */
$('atfiche').addEventListener('click', function(ev){
  if (ev.target.id === 'atfiche'){ fermerFicheSansErreur(); return; }
  const bt = ev.target.closest('button');
  if (!bt) return;

  if (bt.id === 'atfichefermer'){ fermerFicheSansErreur(); return; }

  if (bt.id === 'atfichedeplacer'){
    if (!fichePosee || fichePosee.type === 'outil') return;
    /* on déplace l'objet tel qu'il était, jamais sa valeur de passage : sinon
       Déplacer puis Échap gardait « 1 » au lieu de 1/2 et perdait les
       solutions (contre-avis Codex) */
    if (retablirSiIncomplet()) alerte(['Fraction invalide : la valeur d\u2019avant est remise.'], 'info');
    const type = fichePosee.type;
    const index = fichePosee.i;
    const item = extraire(fichePosee);
    if (!item) return;
    enMain = { type: type, deplace: true, item: item, depuis: coordsDe(type, item), index: index };
    /* les solutions ne se périment qu'à la POSE (toucherCase) : annuler le
       déplacement les garde (contre-avis Codex, P5) */
    fermerFiche();
    tout();
    return;
  }
  if (bt.id === 'atficheretirer'){
    if (fichePosee && fichePosee.type === 'outil') D.tools.splice(fichePosee.i, 1);
    else if (fichePosee) retirer(fichePosee);
    oublierSolutions();
    fermerFiche(); tout(); return;
  }
  if (bt.id === 'atfichesceller'){
    const d = D.tools[fichePosee.i];
    D.tools.splice(fichePosee.i, 1);
    enMain = { type: 'fixed', def: d, index: fichePosee.i };
    fermerFiche(); tout();
    message('Touche une case libre pour sceller la pièce sur le plateau.', 'ok');
    return;
  }
  if (bt.id === 'atficheboite'){
    const f = D.fixed[fichePosee.i];
    D.tools.push(f[0]);
    D.fixed.splice(fichePosee.i, 1);
    oublierSolutions();
    fermerFiche(); tout(); return;
  }
  if (bt.id === 'atpiecetourne'){
    const d = pieceCourante();
    if (d){ tournerPiece(d); oublierSolutions(); rouvrirFiche(); dessinerPlateau(); dessinerPalette(); enregistrerBrouillon(); }
    return;
  }

  /* Brouillons */
  if (bt.dataset.br){
    const e = lireDepot().liste.find(function(x){ return x.id === bt.dataset.br; });
    if (e){ chargerBrouillon(e); fermerFiche(); message('Brouillon « ' + echapper(e.nom) + ' » repris.', 'ok'); }
    return;
  }
  if (bt.dataset.brdup){
    const d = lireDepot();
    const e = d.liste.find(function(x){ return x.id === bt.dataset.brdup; });
    if (e){
      const copie = JSON.parse(JSON.stringify(e));
      copie.id = nouvelId();
      copie.nom = e.nom + ' (copie)';
      copie.niveau.name = '';
      d.liste.push(copie); ecrireDepot(d); listeBrouillons();
    }
    return;
  }
  if (bt.dataset.brdel){
    const d = lireDepot();
    d.liste = d.liste.filter(function(x){ return x.id !== bt.dataset.brdel; });
    if (brouillonId === bt.dataset.brdel){
      /* l'enregistrement en attente ne doit pas le faire revenir (Codex) */
      clearTimeout(minuteurDepot); depotEnAttente = false;
      brouillonId = null;
    }
    ecrireDepot(d); listeBrouillons();
    return;
  }
  if (bt.dataset.jeu !== undefined && bt.dataset.jeu !== ''){ chargerNiveauDuJeu(+bt.dataset.jeu); return; }

  /* Directions : soleil, porte, flèches des pièces */
  const d = pieceCourante();
  const maj = function(){ oublierSolutions(); rouvrirFiche(); dessinerPlateau(); dessinerPalette(); enregistrerBrouillon(); };
  if (bt.dataset.sdir !== undefined){ D.suns[fichePosee.i].dir = +bt.dataset.sdir; maj(); return; }
  if (bt.dataset.gsens !== undefined){
    if (bt.dataset.gsens === 'v') D.gates[fichePosee.i].sens = 'v'; else delete D.gates[fichePosee.i].sens;
    maj(); return;
  }
  if (bt.dataset.tporte !== undefined){
    const t = D.targets[fichePosee.i];
    const v = +bt.dataset.tporte;
    if (v < 0) delete t.porte; else t.porte = v;
    maj(); return;
  }
  if (d && bt.dataset.pin !== undefined){ d.in = +bt.dataset.pin; maj(); return; }
  if (d && bt.dataset.pout !== undefined){ d.out = +bt.dataset.pout; maj(); return; }
  if (d && bt.dataset.pin0 !== undefined){ d.ins[0] = +bt.dataset.pin0; maj(); return; }
  if (d && bt.dataset.pin1 !== undefined){ d.ins[1] = +bt.dataset.pin1; maj(); return; }
  if (d && d.outs) for (let k = 0; k < d.outs.length; k++){
    if (bt.dataset['pouts' + k] !== undefined){ d.outs[k] = +bt.dataset['pouts' + k]; maj(); return; }
  }
});

/* --- les champs texte de la feuille de réglage --- */
$('atfiche').addEventListener('input', function(ev){
  const id = ev.target.id;
  if (!fichePosee) return;
  const v = ev.target.value;
  /* Champ vide pendant la frappe : on attend, sans crier (sauf le fruit, où
     vide veut dire « fruit simple »). Valeur nulle : refusée comme le reste,
     un rayon de 0 ou une maison qui attend 0 n'a pas de sens au jeu. */
  const lue = frac(v);
  const f = lue && lue[0] > 0 ? lue : null;
  const attente = v.trim() === '';
  if (id === 'atsunval'){
    const s = D.suns[fichePosee.i];
    signalerChamp(ev.target, !f && !attente, fracTxt(s.val) || '1');
    if (!f) return;
    if (f[0] === 1 && f[1] === 1) delete s.val; else s.val = f;
  } else if (id === 'attneed'){
    signalerChamp(ev.target, !f && !attente, fracTxt(D.targets[fichePosee.i].need));
    if (!f) return;
    D.targets[fichePosee.i].need = f;
  } else if (id === 'attdisp'){
    const t = D.targets[fichePosee.i];
    if (v.trim()) t.disp = v.trim(); else delete t.disp;
  } else if (id === 'atfval'){
    const fr = D.fruits[fichePosee.i];
    signalerChamp(ev.target, !f && !attente, fr[2] ? fracTxt(fr[2]) : 'un fruit simple');
    if (attente) fr.length = 2;
    else if (f) fr[2] = f;
    else return;
  } else if (id === 'atgmax'){
    signalerChamp(ev.target, !f && !attente, fracTxt(D.gates[fichePosee.i].max));
    if (!f) return;
    D.gates[fichePosee.i].max = f;
    /* une écriture (« 0,3 ») ne vaut que pour la fraction qu'elle écrivait */
    delete D.gates[fichePosee.i].disp;
  } else return;
  oublierSolutions();
  dessinerPlateau(); enregistrerBrouillon();
});

document.addEventListener('keydown', function(ev){
  if (ev.key !== 'Escape') return;
  if ($('atfiche').classList.contains('show')){ fermerFicheSansErreur(); return; }
  if (enMain){
    const dit = reposerEnMain();
    tout();
    alerte([dit + '.'], 'info');
  }
});

/* --- le bandeau de victoire --- */
$('atwinsol').addEventListener('click', function(){
  D.sol = placementsCourants();
  dessinerFiche();
  enregistrerBrouillon();
  $('atwinsol').textContent = 'Solution de référence gardée (' + pluriel(D.sol.length, 'pièce') + ')';
  $('atwinsol').disabled = true;
});
$('atwinsolmin').addEventListener('click', function(){
  D.solMin = placementsCourants();
  dessinerFiche();
  enregistrerBrouillon();
  $('atwinsolmin').textContent = 'Solution minimale gardée (' + pluriel(D.solMin.length, 'pièce') + ')';
  $('atwinsolmin').disabled = true;
});
/* Le geste du concepteur : on vient de gagner d'une façon, on veut en essayer
   une autre (typiquement pour trouver la solution minimale). Même effet que le
   bouton « Recommencer » du jeu, mais accessible depuis le bandeau. */
$('atwinrejouer').addEventListener('click', function(){
  clearCeleb();
  $('winov').classList.remove('show');
  state.placed = {};
  state.sel = null;
  overlayShown = false;
  redraw();
});
$('atwinretour').addEventListener('click', allerAtelier);

/* La victoire du jeu ouvre #winov : c'est notre signal, sans toucher au moteur. */
new MutationObserver(function(){
  if (!document.body.classList.contains('at-jouer')) return;
  if ($('winov').classList.contains('show')) majBandeau();
}).observe($('winov'), { attributes: true, attributeFilter: ['class'] });

/* ===================== Démarrage ===================== */

const depot = lireDepot();
const repris = depot.courant && depot.liste.find(function(e){ return e.id === depot.courant; });
if (repris) { D = normaliser(repris.niveau); LV[ATIDX] = D; brouillonId = repris.id; origineNom = repris.origine || null; }

show('atelier');
ongletActif('atelier');
tout();

/* Rouvrir sur le dernier brouillon est voulu (rien ne se perd), mais il faut le
   DIRE : sinon on croit repartir d'une grille vierge et on construit par-dessus
   son travail de la veille. */
if (repris){
  alerte(['Brouillon repris : « ' + echapper(repris.nom || 'sans nom') +
    ' ». Touche « Nouveau niveau » pour repartir d’une grille vide.'], 'info');
}

/* ===================== API de test ===================== */
window.ATELIER = {
  ATIDX: ATIDX,
  niveau: function(){ return D; },
  charger: function(n){ D = normaliser(n); LV[ATIDX] = D; brouillonId = null; origineNom = null; enMain = null; tout(); },
  chargerDuJeu: chargerNiveauDuJeu,
  origine: function(){ return origineNom; },
  poser: function(type, x, y){ const r = poser(type, x, y); tout(); return r; },
  ajouterPiece: function(t){
    const p = PIECES.find(function(q){ return q.t === t; });
    if (!p) return false;
    D.tools.push(p.neuf()); tout(); return true;
  },
  objetEn: objetEn,
  ficheObjet: ficheObjet,
  fichePiece: fichePiece,
  jouer: allerJouer,
  atelier: allerAtelier,
  exporter: exporter,
  importer: importer,
  bloc: function(){ return $('attexte').value; },
  placements: placementsCourants,
  avertissements: avertissements,
  debordements: debordements
};

})();
