"use strict";
/* =====================================================================
   Solèy — un QR code fait maison, sans dépendance (atelier élève)

   Juste ce qu'il faut pour afficher le lien d'un niveau : mode « octets »,
   correction d'erreur L ou M, versions 1 à 40, choix du masque par la
   pénalité de la norme (ISO/IEC 18004). L'algorithme suit la description
   publique de la norme, telle que l'expose la bibliothèque libre qrcodegen
   de Project Nayuki (MIT) ; aucune ligne n'est importée.

   QR_SOLEY.matrice(texte) → tableau de lignes de booléens (true = noir)
   QR_SOLEY.svg(texte)     → chaîne SVG (avec la marge blanche de 4 modules)
   Vérifié en dehors du dépôt par un vrai lecteur (OpenCV) : voir SOLEY.md §9.
   ===================================================================== */
var QR_SOLEY = (function(){

  /* index : [niveau L=0, M=1][version] */
  var ECC_PAR_BLOC = [
    [-1, 7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
    [-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28]
  ];
  var NB_BLOCS = [
    [-1,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],
    [-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49]
  ];
  var BITS_FORMAT = [1, 0];   /* L = 01, M = 00 */

  function modulesBruts(v){
    var r = (16 * v + 128) * v + 64;
    if (v >= 2){
      var na = Math.floor(v / 7) + 2;
      r -= (25 * na - 10) * na - 55;
      if (v >= 7) r -= 36;
    }
    return r;
  }
  function motsDonnees(v, n){
    return Math.floor(modulesBruts(v) / 8) - ECC_PAR_BLOC[n][v] * NB_BLOCS[n][v];
  }

  /* ---- Reed-Solomon sur GF(256), polynôme 0x11D ---- */
  function mul(x, y){
    var z = 0;
    for (var i = 7; i >= 0; i--){
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xFF;
  }
  function diviseur(deg){
    var r = [];
    for (var i = 0; i < deg - 1; i++) r.push(0);
    r.push(1);
    var racine = 1;
    for (i = 0; i < deg; i++){
      for (var j = 0; j < r.length; j++){
        r[j] = mul(r[j], racine);
        if (j + 1 < r.length) r[j] ^= r[j + 1];
      }
      racine = mul(racine, 0x02);
    }
    return r;
  }
  function reste(donnees, div){
    var r = div.map(function(){ return 0; });
    donnees.forEach(function(b){
      var f = b ^ r.shift();
      r.push(0);
      div.forEach(function(c, i){ r[i] ^= mul(c, f); });
    });
    return r;
  }

  function positionsAlignement(v){
    if (v === 1) return [];
    var taille = v * 4 + 17;
    var na = Math.floor(v / 7) + 2;
    var pas = Math.floor((v * 8 + na * 3 + 5) / (na * 4 - 4)) * 2;
    var r = [6];
    for (var p = taille - 7; r.length < na; p -= pas) r.splice(1, 0, p);
    return r;
  }

  function fabriquer(octets, n){
    /* 1. la plus petite version qui contient le texte */
    var v, bitsUtiles;
    for (v = 1; v <= 40; v++){
      var cc = v < 10 ? 8 : 16;
      bitsUtiles = 4 + cc + octets.length * 8;
      if (bitsUtiles <= motsDonnees(v, n) * 8) break;
    }
    if (v > 40) throw new Error('Texte trop long pour un QR code.');

    /* 2. le flux de bits : mode octets, longueur, données, fin, bourrage */
    var bits = [];
    var ajouter = function(val, long){ for (var i = long - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    ajouter(4, 4);
    ajouter(octets.length, v < 10 ? 8 : 16);
    octets.forEach(function(o){ ajouter(o, 8); });
    var capa = motsDonnees(v, n) * 8;
    ajouter(0, Math.min(4, capa - bits.length));
    ajouter(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < capa; pad ^= 0xEC ^ 0x11) ajouter(pad, 8);
    var mots = [];
    for (var i = 0; i < bits.length; i += 8){
      var o = 0;
      for (var j = 0; j < 8; j++) o = (o << 1) | bits[i + j];
      mots.push(o);
    }

    /* 3. correction d'erreur par blocs, puis entrelacement */
    var nb = NB_BLOCS[n][v], lecc = ECC_PAR_BLOC[n][v];
    var brut = Math.floor(modulesBruts(v) / 8);
    var courts = nb - brut % nb, longCourt = Math.floor(brut / nb);
    var blocs = [], div = diviseur(lecc), k = 0;
    for (i = 0; i < nb; i++){
      var dat = mots.slice(k, k + longCourt - lecc + (i < courts ? 0 : 1));
      k += dat.length;
      var ecc = reste(dat, div);
      if (i < courts) dat.push(0);
      blocs.push(dat.concat(ecc));
    }
    var flux = [];
    for (i = 0; i < blocs[0].length; i++)
      for (j = 0; j < blocs.length; j++)
        if (i !== longCourt - lecc || j >= courts) flux.push(blocs[j][i]);

    /* 4. la matrice et ses motifs fixes */
    var T = v * 4 + 17;
    var M = [], F = [];
    for (i = 0; i < T; i++){ M.push(new Array(T).fill(false)); F.push(new Array(T).fill(false)); }
    var fixe = function(x, y, noir){ M[y][x] = noir; F[y][x] = true; };
    for (i = 0; i < T; i++){ fixe(6, i, i % 2 === 0); fixe(i, 6, i % 2 === 0); }
    [[3, 3], [T - 4, 3], [3, T - 4]].forEach(function(c){
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++){
        var d = Math.max(Math.abs(dx), Math.abs(dy)), x = c[0] + dx, y = c[1] + dy;
        if (x >= 0 && x < T && y >= 0 && y < T) fixe(x, y, d !== 2 && d !== 4);
      }
    });
    var al = positionsAlignement(v), na = al.length;
    for (i = 0; i < na; i++) for (j = 0; j < na; j++){
      if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
      for (var dy2 = -2; dy2 <= 2; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++)
        fixe(al[i] + dx2, al[j] + dy2, Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
    }
    var dessinerFormat = function(masque){
      var data = BITS_FORMAT[n] << 3 | masque, r = data;
      for (var a = 0; a < 10; a++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var b = (data << 10 | r) ^ 0x5412;
      var bit = function(q){ return ((b >>> q) & 1) !== 0; };
      for (a = 0; a <= 5; a++) fixe(8, a, bit(a));
      fixe(8, 7, bit(6)); fixe(8, 8, bit(7)); fixe(7, 8, bit(8));
      for (a = 9; a < 15; a++) fixe(14 - a, 8, bit(a));
      for (a = 0; a < 8; a++) fixe(T - 1 - a, 8, bit(a));
      for (a = 8; a < 15; a++) fixe(8, T - 15 + a, bit(a));
      fixe(8, T - 8, true);
    };
    dessinerFormat(0);
    if (v >= 7){
      var r2 = v;
      for (i = 0; i < 12; i++) r2 = (r2 << 1) ^ ((r2 >>> 11) * 0x1F25);
      var bv = v << 12 | r2;
      for (i = 0; i < 18; i++){
        var nv = ((bv >>> i) & 1) !== 0, a1 = T - 11 + i % 3, b1 = Math.floor(i / 3);
        fixe(a1, b1, nv); fixe(b1, a1, nv);
      }
    }

    /* 5. les données en zigzag */
    var ib = 0;
    for (var droite = T - 1; droite >= 1; droite -= 2){
      if (droite === 6) droite = 5;
      for (var vert = 0; vert < T; vert++) for (j = 0; j < 2; j++){
        var x = droite - j, monte = ((droite + 1) & 2) === 0, y = monte ? T - 1 - vert : vert;
        if (!F[y][x] && ib < flux.length * 8){
          M[y][x] = ((flux[ib >>> 3] >>> (7 - (ib & 7))) & 1) !== 0;
          ib++;
        }
      }
    }

    /* 6. le masque le moins pénalisé */
    var MASQUES = [
      function(x, y){ return (x + y) % 2 === 0; },
      function(x, y){ return y % 2 === 0; },
      function(x){ return x % 3 === 0; },
      function(x, y){ return (x + y) % 3 === 0; },
      function(x, y){ return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
      function(x, y){ return x * y % 2 + x * y % 3 === 0; },
      function(x, y){ return (x * y % 2 + x * y % 3) % 2 === 0; },
      function(x, y){ return ((x + y) % 2 + x * y % 3) % 2 === 0; }
    ];
    var appliquer = function(m){
      for (var y = 0; y < T; y++) for (var x = 0; x < T; x++)
        if (!F[y][x] && MASQUES[m](x, y)) M[y][x] = !M[y][x];
    };
    var meilleur = 0, min = Infinity;
    for (var m = 0; m < 8; m++){
      appliquer(m); dessinerFormat(m);
      var p = penalite(M, T);
      if (p < min){ min = p; meilleur = m; }
      appliquer(m);
    }
    appliquer(meilleur); dessinerFormat(meilleur);
    return M;
  }

  function penalite(M, T){
    var p = 0, x, y, noirs = 0;
    var ligne = function(get){
      var s = 0, prec = null, long = 0, motif = '';
      for (var i = 0; i < T; i++){
        var c = get(i);
        if (c === prec){ long++; if (long === 5) s += 3; else if (long > 5) s++; }
        else { prec = c; long = 1; }
        motif += c ? '1' : '0';
      }
      var bord = '0000';
      var t = bord + motif + bord, k = -1;
      while ((k = t.indexOf('1011101', k + 1)) >= 0){
        if (t.substr(k - 4, 4) === '0000' || t.substr(k + 7, 4) === '0000') s += 40;
      }
      return s;
    };
    for (y = 0; y < T; y++) p += ligne(function(i){ return M[y][i]; });
    for (x = 0; x < T; x++) p += ligne(function(i){ return M[i][x]; });
    for (y = 0; y < T - 1; y++) for (x = 0; x < T - 1; x++){
      var c = M[y][x];
      if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3;
    }
    for (y = 0; y < T; y++) for (x = 0; x < T; x++) if (M[y][x]) noirs++;
    var total = T * T;
    p += Math.floor(Math.abs(noirs * 20 - total * 10) / total) * 10;
    return p;
  }

  function matrice(texte, niveau){
    var octets = Array.from(new TextEncoder().encode(String(texte)));
    return fabriquer(octets, niveau === 'M' ? 1 : 0);
  }

  function svg(texte, niveau){
    var M = matrice(texte, niveau), T = M.length, d = '';
    for (var y = 0; y < T; y++) for (var x = 0; x < T; x++)
      if (M[y][x]) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (T + 8) + ' ' + (T + 8) +
      '" shape-rendering="crispEdges" role="img" aria-label="QR code du lien">' +
      '<rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }

  return { matrice: matrice, svg: svg };
})();
