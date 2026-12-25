"use strict";
/* =====================================================================
   Solèy — le niveau d'un élève qui VOYAGE DANS UN LIEN (atelier élève, étape 1)

   Fichier PUR : ni DOM, ni stockage, ni moteur. Il sait trois choses :
   · filtrer le prénom que l'élève tape, composer le titre (deux listes) ;
   · ranger un niveau dans un lien (#n=…, JSON compact en base64url, format v1)
     et l'en ressortir ;
   · VALIDER STRICTEMENT ce qu'on ressort. Un lien est une donnée externe : il
     a pu être tapé, tronqué ou trafiqué. Même règle que pour la sauvegarde
     relue (tests/donnees-recues.test.mjs) : rien n'entre dans la page sans
     être passé par les bornes, les types et les tailles ci-dessous. Une clé
     inattendue fait refuser le lien entier — on ne « répare » pas.

   Chargé par soley-atelier-eleve.html (script classique, portée partagée),
   et par les tests node dans un vm (tests/soley-atelier-eleve.test.mjs).

   FORMAT v1 (clés d'une lettre, toutes obligatoires sauf k, f, g) :
     v  version du format (1)
     t  titre : un lieu + un adjectif des listes ci-dessous (jamais de texte libre)
     a  auteur : un prénom (un mot, ou deux reliés par un tiret, 1-20) ou "" (anonyme)
     i  dessin du titre (0-11, facultatif)
     d  difficulté du solveur (0-3)   e  estimation de l'élève (0-3)
     w  monde (décor)                 c,r colonnes (5-10), rangées (4-9)
     s  soleils  [[x,y,dir]] ou [[x,y,dir,n,d]]   (1-3)
     m  maisons  [[x,y,n,d]] ou [[x,y,n,d,porte]]  (1-6 ; porte = seul côté ouvert, 0 N 1 E 2 S 3 O)
     k  roches   [[x,y]]      f fruits [[x,y]] ou [[x,y,n,d]] (0-6)   g passes [[x,y,n,d]] ou [[x,y,n,d,1]] (0-6 ; 1 = traversée de haut en bas)
     x  pièces scellées [[code,x,y]]  (0-4, facultatif)
     u  écritures [[x,y,1]] « 0,5 » ou [[x,y,2]] « 50 % », sur une maison ou une passe
        (facultatif). 2/4 n'en a pas besoin : la fraction voyage telle qu'on l'écrit.
     b  la boîte : codes de pièce "b10", "s2102", "m021"…   (1-14)
     p  la solution de l'auteur [[indexBoîte,x,y]]          (1-14)

   ÉLARGI le 23/12/2026 (demande de Gwenael : pouvoir refaire les niveaux du jeu) : avant,
   9 × 8, 2 soleils, 8 pièces, dénominateurs ≤ 12, ni `x` ni `u`. ancienFormat() dit si un
   niveau tenait dans ces bornes : un serveur pas encore mis à jour n'accepte que ceux-là.
   ===================================================================== */
var PartageNiveau = (function(){

  var VERSION = 1;
  var MONDES = ['lagon', 'canne', 'pitons', 'foret', 'volcan', 'soleils', 'marche', 'tunnels', 'mafate'];
  /* Les univers inventés du 24/12/2026 (univers.js) : mêmes identifiants. */
  var UNIVERS_LIEN = ['espace', 'pyramides', 'dinosaures', 'banquise', 'pirates', 'retro', 'dragons', 'chats'];
  var BORNES = {
    colsMin: 5, colsMax: 10, rowsMin: 4, rowsMax: 9,
    soleils: 3, maisons: 6, fruits: 6, passes: 6, pieces: 14, scellees: 4,
    num: 48, den: 24,
    pseudo: 20, titre: 30,
    lien: 3000            /* longueur maximale du fragment, avant décodage */
  };
  var CLES = ['v', 't', 'a', 'd', 'e', 'w', 'c', 'r', 's', 'm', 'k', 'f', 'g', 'b', 'p', 'i', 'x', 'u'];
  var CLES_FACULTATIVES = ['k', 'f', 'g', 'i', 'x', 'u'];

  /* ---------- Le titre : choisi, jamais tapé (décision de Gwenael, 18/12/2026) ----------
     « On ne va pas mettre un fil de gros mots » : le titre se compose d'un NOM
     réunionnais et d'un ADJECTIF accordé, pris dans deux listes, plus un petit
     dessin du jeu. 20 × 20 × 12 = 4 800 combinaisons, toutes sans danger. Un
     lien reçu dont le titre n'est pas une de ces combinaisons est refusé. */
  var NOMS_TITRE = [
    ['Le lagon', 'm'], ['Le volcan', 'm'], ['Le piton', 'm'], ['Le sentier', 'm'], ['Le rempart', 'm'],
    ['Le jardin', 'm'], ['Le marché', 'm'], ['Le cirque', 'm'], ['Le bassin', 'm'], ['Le récif', 'm'],
    ['La cascade', 'f'], ['La ravine', 'f'], ['La forêt', 'f'], ['La plage', 'f'], ['La grotte', 'f'],
    ['La case', 'f'], ['La rivière', 'f'], ['La coulée', 'f'], ['La passe', 'f'], ['La varangue', 'f']
  ];
  var ADJ_TITRE = [
    ['endormi', 'endormie'], ['farceur', 'farceuse'], ['secret', 'secrète'], ['doré', 'dorée'],
    ['magique', 'magique'], ['perdu', 'perdue'], ['géant', 'géante'], ['tranquille', 'tranquille'],
    ['brûlant', 'brûlante'], ['fleuri', 'fleurie'], ['mystérieux', 'mystérieuse'], ['coquin', 'coquine'],
    ['lumineux', 'lumineuse'], ['sauvage', 'sauvage'], ['joyeux', 'joyeuse'], ['enchanté', 'enchantée'],
    ['rusé', 'rusée'], ['timide', 'timide'], ['bavard', 'bavarde'], ['gourmand', 'gourmande']
  ];
  var NB_DESSINS = 12;
  function titreDe(nom, adj){
    var n = NOMS_TITRE[nom], a = ADJ_TITRE[adj];
    return n && a ? n[0] + ' ' + a[n[1] === 'f' ? 1 : 0] : '';
  }
  var TITRES = {};
  for (var tn = 0; tn < NOMS_TITRE.length; tn++)
    for (var ta = 0; ta < ADJ_TITRE.length; ta++) TITRES[titreDe(tn, ta)] = [tn, ta];
  function titreValide(t){ return typeof t === 'string' && Object.prototype.hasOwnProperty.call(TITRES, t); }
  function partiesDuTitre(t){ return titreValide(t) ? TITRES[t].slice() : null; }

  /* ---------- L'auteur : un prénom, ou personne ----------
     Un prénom = UN mot en lettres latines (accents compris), ou deux reliés par
     un tiret (Jean-Pierre). Pas d'espace : « Léa Dupont » ne passe plus (contre-
     avis Codex, B1) ; pas de chiffre ; pas d'alphabet sosie (а cyrillique) ni de
     lettre invisible (U+3164) (G1). Vide = « anonyme ».
     Limite assumée : aucune règle ne distingue un prénom d'un nom de famille
     tapé seul ; l'atelier demande « ton prénom » et propose l'anonymat. */
  var LETTRE = 'A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF\u0152\u0153';
  var PRENOM = new RegExp('^[' + LETTRE + ']+(?:-[' + LETTRE + ']+)?$');
  var HORS_PRENOM = new RegExp('[^' + LETTRE + '-]', 'g');
  /* pendant la frappe : on garde un tiret de fin (pour taper la suite) */
  function filtrerPrenom(txt){
    var t = String(txt == null ? '' : txt).normalize('NFC').replace(HORS_PRENOM, '')
      .replace(/-+/g, '-').replace(/^-/, '');
    var k = t.indexOf('-');
    if (k >= 0) t = t.slice(0, k + 1) + t.slice(k + 1).replace(/-/g, '');
    return t.slice(0, BORNES.pseudo);
  }
  function prenomValide(a){
    return typeof a === 'string' && a.length >= 1 && a.length <= BORNES.pseudo && PRENOM.test(a);
  }
  /* ---------- Le pseudo et le titre LIBRES d'un élève à code (Gwenael, 23/12/2026) ----------
     Son professeur les lit avant tout le monde : du texte libre est donc permis, court, en
     lettres latines, chiffres et ponctuation simple. Ils voyagent À CÔTÉ du niveau, vers le
     serveur seulement ; un lien (#n=…) n'en porte jamais. Même règle : lib/soley_niveaux.php. */
  var TEXTE = new RegExp('^[' + LETTRE + '0-9 \'\u2019!?,.-]+$'), HORS_TEXTE = new RegExp('[^' + LETTRE + '0-9 \'\u2019!?,.-]', 'g');
  function filtrerTexte(txt, max){
    return String(txt == null ? '' : txt).normalize('NFC').replace(HORS_TEXTE, '').replace(/ +/g, ' ').replace(/^ /, '').slice(0, max);
  }
  function texteValide(t, max){
    return typeof t === 'string' && t.length >= 2 && t.length <= max && TEXTE.test(t) && t.trim() === t && t.indexOf('  ') < 0 &&
      new RegExp('[' + LETTRE + ']').test(t);
  }
  var DIFFICULTES = ['Facile', 'Moyen', 'Dur', 'Redoutable'];

  /* ---------- Pièces : objet du moteur <-> code court ---------- */
  var TYPES = { b: 2, s2: 3, s3: 4, m: 3, x2: 2, x3: 2 };
  function codePiece(d){
    if (!d || typeof d !== 'object') return null;
    if (d.t === 'b' || d.t === 'x2' || d.t === 'x3') return d.t + d['in'] + d.out;
    if (d.t === 's2' || d.t === 's3') return d.t + d['in'] + d.outs.join('');
    if (d.t === 'm') return 'm' + d.ins.join('') + d.out;
    return null;
  }
  var retour = function(x){ return (x + 2) % 4; };
  /* Une pièce n'est valable que si elle a un sens dans le moteur : un miroir
     tourne d'un quart de tour, une loupe ou une lentille ne renvoie pas le rayon
     d'où il vient, deux sorties ou deux entrées ne se confondent pas. Une pièce absurde est un lien trafiqué. */
  function pieceDeCode(code){
    if (typeof code !== 'string') return null;
    var m = /^(b|s2|s3|m|x2|x3)([0-3]+)$/.exec(code);
    if (!m || m[2].length !== TYPES[m[1]]) return null;
    var t = m[1], n = m[2].split('').map(Number);
    var distincts = function(a){ return new Set(a).size === a.length; };
    if (t === 'b'){
      if (n[1] !== (n[0] + 1) % 4 && n[1] !== (n[0] + 3) % 4) return null;
      return { t: 'b', 'in': n[0], out: n[1] };
    }
    if (t === 'x2' || t === 'x3'){
      if (n[1] === retour(n[0])) return null;
      return { t: t, 'in': n[0], out: n[1] };
    }
    if (t === 's2' || t === 's3'){
      var outs = n.slice(1);
      /* une sortie vers l'arrière est permise : le jeu en a (prismes-pièges) */
      if (!distincts(outs)) return null;
      return { t: t, 'in': n[0], outs: outs };
    }
    /* lentille : deux entrées différentes, une sortie qui ne repart vers aucune */
    var ins = [n[0], n[1]];
    if (ins[0] === ins[1] || n[2] === retour(ins[0]) || n[2] === retour(ins[1])) return null;
    return { t: 'm', ins: ins, out: n[2] };
  }

  /* ---------- base64url <-> texte UTF-8 ---------- */
  function versB64url(txt){
    var oct = new TextEncoder().encode(txt), bin = '';
    for (var i = 0; i < oct.length; i++) bin += String.fromCharCode(oct[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function depuisB64url(b){
    if (typeof b !== 'string' || !/^[A-Za-z0-9_-]+$/.test(b)) throw new Error('caractères');
    var s = b.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), oct = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) oct[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: true }).decode(oct);
  }

  /* ---------- Petits contrôles de type ---------- */
  var entier = function(v, min, max){ return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max; };
  var tableau = function(v, min, max){ return Array.isArray(v) && v.length >= min && v.length <= max; };
  /* une fraction : numérateur 1-48, dénominateur 1-24, valeur au plus 3 */
  var fractionOk = function(n, d){ return entier(n, 1, BORNES.num) && entier(d, 1, BORNES.den) && n <= 3 * d; };

  /* ---------- Les écritures : 1 = « 0,5 », 2 = « 50 % » ----------
     Jamais de texte libre : l'écriture se calcule. Trois chiffres après la virgule au plus
     (0,125 ; 12,5 %) ; 1/3 n'a pas d'écriture décimale exacte. */
  function aDecimale(f){ return f[0] * 1000 % f[1] === 0; }
  function ecrire(f, e){
    var m = f[0] * 1000 / f[1];
    return e === 2 ? String(m / 10).replace('.', ',') + ' %' : String(m / 1000).replace('.', ',');
  }
  function ecritureDe(f, disp){
    return !disp || !aDecimale(f) ? 0 : disp === ecrire(f, 1) ? 1 : disp === ecrire(f, 2) ? 2 : 0;
  }

  function refus(raison){ return { ok: false, raison: raison }; }

  /* ---------- Validation STRICTE d'un objet décodé ----------
     Rend { ok:true, niveau } (niveau au format du moteur, objets neufs) ou
     { ok:false, raison } en mots simples. */
  function valider(o, souple, migrer){
    /* souple : le BROUILLON relu de l'appareil — mêmes contrôles de type et de
       bornes, mais il peut être incomplet (pas encore de soleil, de titre…).
       migrer : un niveau GARDÉ sur l'appareil par l'ancienne version (titre ou
       pseudo libres) — on garde le plateau, on oublie le texte libre, et l'on
       demande à l'élève de choisir un titre (contre-avis Codex, B2). Un lien
       REÇU n'est jamais migré : hors listes, il est refusé entier. */
    var mini = souple ? 0 : 1;
    if (!o || typeof o !== 'object' || Array.isArray(o)) return refus('Ce lien ne contient pas de niveau.');
    /* la version d'abord : un lien d'une autre version n'a pas les mêmes champs, et
       « incomplet » n'aurait rien dit d'utile (revue Codex 18/12, G1) */
    if ('v' in o && o.v !== VERSION) return refus('Ce lien vient d’une autre version de l’atelier.');
    var cles = Object.keys(o);
    for (var i = 0; i < cles.length; i++)
      if (CLES.indexOf(cles[i]) < 0) return refus('Ce lien contient une donnée inconnue.');
    for (i = 0; i < CLES.length; i++)
      if (CLES_FACULTATIVES.indexOf(CLES[i]) < 0 && !(CLES[i] in o)) return refus('Ce lien est incomplet.');
    if (o.v !== VERSION) return refus('Ce lien vient d’une autre version de l’atelier.');
    var ancien = false;
    if (typeof o.t !== 'string') return refus('Le titre du niveau n’est pas valable.');
    var titre = o.t;
    if (titre ? !titreValide(titre) : !souple){
      if (!(souple || migrer)) return refus('Le titre du niveau n’est pas valable.');
      titre = ''; ancien = true;
    }
    if (typeof o.a !== 'string') return refus('Le prénom de l’auteur n’est pas valable.');
    var auteur = o.a;
    if (auteur && !prenomValide(auteur)){
      if (!(souple || migrer)) return refus('Le prénom de l’auteur n’est pas valable.');
      auteur = ''; ancien = true;
    }
    if (o.i !== undefined && !entier(o.i, 0, NB_DESSINS - 1)) return refus('Le dessin du niveau n’est pas valable.');
    if (!entier(o.d, 0, 3) || !entier(o.e, 0, 3)) return refus('La difficulté n’est pas valable.');
    if (MONDES.concat(UNIVERS_LIEN).indexOf(o.w) < 0) return refus('Le décor du niveau est inconnu.');
    if (!entier(o.c, BORNES.colsMin, BORNES.colsMax) || !entier(o.r, BORNES.rowsMin, BORNES.rowsMax))
      return refus('La taille du plateau n’est pas valable.');
    var C = o.c, R = o.r;
    var fx = o.x === undefined ? [] : o.x, u = o.u === undefined ? [] : o.u;
    var k = o.k === undefined ? [] : o.k, f = o.f === undefined ? [] : o.f, g = o.g === undefined ? [] : o.g;
    /* Dire QUEL objet est hors des bornes : « trop (ou pas assez) d'objets »
       ne permettait ni à l'élève ni au professeur de savoir quoi corriger
       (revue Codex des ateliers, 18/12/2026). */
    var compte = function(t, min, max, nom){
      if (tableau(t, min, max)) return null;
      return 'Le nombre de ' + nom + ' n’est pas valable : il en faut ' +
        (min > 0 ? 'de ' + min + ' à ' + max : 'au plus ' + max) + '.';
    };
    var pb = compte(o.s, mini, BORNES.soleils, 'soleils') || compte(o.m, mini, BORNES.maisons, 'maisons') ||
      compte(k, 0, C * R, 'roches') || compte(f, 0, BORNES.fruits, 'fruits') ||
      compte(g, 0, BORNES.passes, 'passes étroites') || compte(fx, 0, BORNES.scellees, 'pièces scellées') ||
      compte(u, 0, BORNES.maisons + BORNES.passes, 'écritures') || compte(o.b, mini, BORNES.pieces, 'pièces') ||
      compte(o.p, mini, BORNES.pieces, 'pièces de la solution');
    if (pb) return refus(pb);

    var occupe = new Set();
    var poser = function(e, long){
      if (!Array.isArray(e) || long.indexOf(e.length) < 0) return false;
      if (!entier(e[0], 0, C - 1) || !entier(e[1], 0, R - 1)) return false;
      var cle = e[0] + ',' + e[1];
      if (occupe.has(cle)) return false;
      occupe.add(cle);
      return true;
    };
    var suns = [], targets = [], rocks = [], fruits = [], gates = [], tools = [], sol = [], fixed = [];
    for (i = 0; i < o.s.length; i++){
      var s = o.s[i];
      if (!poser(s, [3, 5]) || !entier(s[2], 0, 3)) return refus('Un soleil n’est pas valable.');
      var sun = { x: s[0], y: s[1], dir: s[2] };
      if (s.length === 5){
        if (!fractionOk(s[3], s[4])) return refus('Un soleil n’est pas valable.');
        sun.val = [s[3], s[4]];
      }
      suns.push(sun);
    }
    for (i = 0; i < o.m.length; i++){
      var t = o.m[i];
      if (!poser(t, [4, 5]) || !fractionOk(t[2], t[3])) return refus('Une maison n’est pas valable.');
      if (t.length === 5 && !entier(t[4], 0, 3)) return refus('Une maison n’est pas valable.');
      var maison = { x: t[0], y: t[1], need: [t[2], t[3]] };
      if (t.length === 5) maison.porte = t[4];
      targets.push(maison);
    }
    for (i = 0; i < k.length; i++){
      if (!poser(k[i], [2])) return refus('Une roche n’est pas valable.');
      rocks.push([k[i][0], k[i][1]]);
    }
    for (i = 0; i < f.length; i++){
      if (!poser(f[i], [2, 4])) return refus('Un fruit n’est pas valable.');
      /* fruit marqué : cueilli par un rayon de cette valeur exacte */
      if (f[i].length === 4 && !fractionOk(f[i][2], f[i][3])) return refus('Un fruit n’est pas valable.');
      fruits.push(f[i].length === 4 ? [f[i][0], f[i][1], [f[i][2], f[i][3]]] : [f[i][0], f[i][1]]);
    }
    for (i = 0; i < g.length; i++){
      var p = g[i];
      if (!poser(p, [4, 5]) || !fractionOk(p[2], p[3]) || (p.length === 5 && p[4] !== 1)) return refus('Une passe n’est pas valable.');
      var passe = { x: p[0], y: p[1], max: [p[2], p[3]] };
      if (p.length === 5) passe.sens = 'v';
      gates.push(passe);
    }
    for (i = 0; i < fx.length; i++){
      var e = fx[i], scellee = Array.isArray(e) && e.length === 3 ? pieceDeCode(e[0]) : null;
      if (!scellee || !poser([e[1], e[2]], [2])) return refus('Une pièce scellée n’est pas valable.');
      fixed.push([scellee, e[1], e[2]]);
    }
    for (i = 0; i < u.length; i++){
      var w = u[i];
      if (!Array.isArray(w) || w.length !== 3 || !entier(w[2], 1, 2)) return refus('Une écriture n’est pas valable.');
      var porteur = targets.concat(gates).filter(function(t){ return t.x === w[0] && t.y === w[1]; })[0];
      var part = porteur && (porteur.need || porteur.max);
      if (!porteur || porteur.disp || !aDecimale(part)) return refus('Une écriture n’est pas valable.');
      porteur.disp = ecrire(part, w[2]);
    }
    for (i = 0; i < o.b.length; i++){
      var d = pieceDeCode(o.b[i]);
      if (!d) return refus('Une pièce n’est pas valable.');
      tools.push(d);
    }
    if (o.p.length > tools.length) return refus('La solution n’est pas valable.');
    var prises = new Set();
    for (i = 0; i < o.p.length; i++){
      var q = o.p[i];
      if (!Array.isArray(q) || q.length !== 3 || !entier(q[0], 0, tools.length - 1) || prises.has(q[0]))
        return refus('La solution n’est pas valable.');
      prises.add(q[0]);
      if (!poser([q[1], q[2]], [2])) return refus('La solution n’est pas valable.');
      sol.push([q[0], q[1], q[2]]);
    }
    return {
      ok: true,
      niveau: {
        w: o.w, name: '§ niveau d’élève', sub: '', hint: '',
        cols: C, rows: R, suns: suns, targets: targets, rocks: rocks, fruits: fruits,
        gates: gates, fixed: fixed, tools: tools, sol: sol
      },
      titre: titre, auteur: auteur, difficulte: o.d, estimation: o.e, dessin: o.i === undefined ? 0 : o.i,
      ancien: ancien
    };
  }

  /* ---------- Encoder ----------
     `n` : niveau au format du moteur (celui que l'atelier fabrique) ;
     `meta` : { titre, auteur, difficulte, estimation }. On repasse par valider() :
     ce qu'on écrit doit être exactement ce qu'on accepterait de relire. */
  function versObjet(n, meta){
    var o = {
      v: VERSION, t: titreValide(meta.titre) ? meta.titre : '', a: prenomValide(meta.auteur) ? meta.auteur : '',
      d: meta.difficulte, e: meta.estimation, w: n.w, c: n.cols, r: n.rows,
      s: n.suns.map(function(s){
        return s.val && !(s.val[0] === 1 && s.val[1] === 1) ? [s.x, s.y, s.dir, s.val[0], s.val[1]] : [s.x, s.y, s.dir];
      }),
      m: n.targets.map(function(t){ return t.porte === undefined ? [t.x, t.y, t.need[0], t.need[1]] : [t.x, t.y, t.need[0], t.need[1], t.porte]; }),
      b: n.tools.map(codePiece),
      p: n.sol.map(function(q){ return [q[0], q[1], q[2]]; })
    };
    if (meta.dessin) o.i = meta.dessin;
    if (n.rocks.length) o.k = n.rocks.map(function(r){ return [r[0], r[1]]; });
    if (n.fruits.length) o.f = n.fruits.map(function(f){ return f[2] ? [f[0], f[1], f[2][0], f[2][1]] : [f[0], f[1]]; });
    if (n.gates && n.gates.length) o.g = n.gates.map(function(x){ return x.sens === 'v' ? [x.x, x.y, x.max[0], x.max[1], 1] : [x.x, x.y, x.max[0], x.max[1]]; });
    if (n.fixed && n.fixed.length) o.x = n.fixed.map(function(x){ return [codePiece(x[0]), x[1], x[2]]; });
    var u = [];
    n.targets.concat(n.gates || []).forEach(function(t){
      var e = ecritureDe(t.need || t.max, t.disp);
      if (e) u.push([t.x, t.y, e]);
    });
    if (u.length) o.u = u;
    return o;
  }
  /* Ce niveau tenait-il dans le format d'avant le 23/12/2026 au soir ? */
  function ancienFormat(o){
    var petite = function(n, d){ return n === undefined || (n <= 36 && d <= 12); };
    return o.c <= 9 && o.r <= 8 && o.s.length <= 2 && o.b.length <= 8 && !o.x && !o.u &&
      o.s.every(function(s){ return petite(s[3], s[4]); }) &&
      o.m.concat(o.f || [], o.g || []).every(function(t){ return petite(t[2], t[3]); });
  }
  function encoder(n, meta){
    var o = versObjet(n, meta);
    var v = valider(o);
    if (!v.ok) throw new Error(v.raison);
    var code = versB64url(JSON.stringify(o));
    if (code.length > BORNES.lien) throw new Error('Le niveau est trop grand pour tenir dans un lien.');
    return code;
  }

  /* ---------- Décoder : du fragment de l'adresse au niveau validé ---------- */
  function lireFragment(hash){
    var h = String(hash || '');
    if (h.charAt(0) === '#') h = h.slice(1);
    var m = /^n=([A-Za-z0-9_-]*)$/.exec(h);
    return m ? m[1] : null;
  }
  function decoder(code, migrer){
    if (typeof code !== 'string' || !code) return refus('Ce lien ne contient pas de niveau.');
    if (code.length > BORNES.lien) return refus('Ce lien est trop long pour être un niveau.');
    var o;
    try { o = JSON.parse(depuisB64url(code)); }
    catch (e) { return refus('Ce lien est abîmé : il a peut-être été coupé en le copiant.'); }
    return valider(o, false, !!migrer);
  }

  /* ---------- Les niveaux d'avant le sens des passes (23/12/2026) ----------
     Un rayon traversait alors une passe dans tous les sens. Si la solution enregistrée
     ne gagne plus, on cherche quelles passes tourner pour qu'elle gagne (6 passes au
     plus, donc 64 essais au plus), en en tournant le moins possible. Rien trouvé : le
     niveau reste tel quel, et digne() dira qu'il ne se gagne plus. */
  function redresserPasses(n, simuler){
    var g = n.gates || [], gagne = function(){ var s = simuler(n, n.sol); return !!(s && s.win); };
    if (!g.length || !n.sol.length || g.some(function(x){ return x.sens; }) || gagne()) return n;
    var essais = [];
    for (var m = 1; m < 1 << g.length; m++) essais.push(m);
    var compte = function(m){ var c = 0; for (; m; m >>= 1) c += m & 1; return c; };
    essais.sort(function(a, b){ return compte(a) - compte(b) || a - b; });
    var tourner = function(m){ g.forEach(function(x, i){ if (m >> i & 1) x.sens = 'v'; else delete x.sens; }); };
    for (var e = 0; e < essais.length; e++){ tourner(essais[e]); if (gagne()) return n; }
    tourner(0);
    return n;
  }

  /* ---------- Le niveau est-il digne d'être partagé ? ----------
     `simuler(niveau, placements)` est fourni par l'appelant (le vrai moteur dans
     la page, un vm dans les tests) et rend le résultat de simulate().
     Refusé : un niveau GAGNÉ PLATEAU VIDE (le jeu le célébrerait à l'ouverture),
     un niveau dont aucune maison ne demande de fraction (ce n'est plus Solèy), et
     un niveau dont la solution de l'auteur ne gagne pas. */
  function digne(n, simuler){
    var pb = [];
    if (!n.targets.some(function(t){ return t.need[0] % t.need[1] !== 0; }))
      pb.push('Aucune maison ne demande de fraction : donne au moins à une maison une part comme 1/2 ou 2/3.');
    var vide = simuler(n, []);
    if (vide && vide.win)
      pb.push('Ton niveau est gagné sans poser aucune pièce : mets un obstacle sur le chemin du rayon.');
    else {
      var gagne = simuler(n, n.sol);
      if (!gagne || !gagne.win) pb.push('La solution enregistrée ne gagne pas : rejoue ton niveau jusqu’à « Lévé ! ».');
    }
    return pb;
  }

  return {
    VERSION: VERSION, MONDES: MONDES, UNIVERS_LIEN: UNIVERS_LIEN, BORNES: BORNES, DIFFICULTES: DIFFICULTES,
    filtrerPrenom: filtrerPrenom, filtrerTexte: filtrerTexte, texteValide: texteValide, prenomValide: prenomValide,
    NOMS_TITRE: NOMS_TITRE, ADJ_TITRE: ADJ_TITRE, NB_DESSINS: NB_DESSINS,
    titreDe: titreDe, titreValide: titreValide, partiesDuTitre: partiesDuTitre,
    codePiece: codePiece, pieceDeCode: pieceDeCode,
    versB64url: versB64url, depuisB64url: depuisB64url,
    aDecimale: aDecimale, ecrire: ecrire, ecritureDe: ecritureDe, ancienFormat: ancienFormat,
    versObjet: versObjet, valider: valider, encoder: encoder,
    lireFragment: lireFragment, decoder: decoder, redresserPasses: redresserPasses, digne: digne
  };
})();
