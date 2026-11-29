/* Les histoires de SPLAT! — les corrigés à 2 problèmes par page (lot B du 21/10/2026, décision de
   Gwenaël après l'audit du 21/10 : « 2 problèmes par page, comme H14 », dans les trois corrigés des
   trois livrets ; mesuré le 21/10 : à 4 par page, schémas et calculs entre 4 et 6 pt). Commun aux
   trois livrets, évalué dans la page de l'outil après habit.js et corrige.js (render.py).

   La carte d'un problème a toute la largeur de la page (« pile », l'une sous l'autre, comme H14) :
   le dessin a une place large et basse (≈ 182 × 90 mm). Pour l'occuper, deux outils :
   – __enquete2p : la correction imprimée de l'Enquête (drawEnqueteCorrectionImprimee de l'outil,
     mêmes blocs ①②③, même habillage), mais ① et ② (les barres) dessinés dans une largeur plus
     étroite, ③ (les calculs, « Je réponds », « Je vérifie ») à la largeur de l'outil ;
   – __colonnes : le dessin coupé en deux colonnes, entre deux étapes (au-dessus d'un titre numéroté,
     d'une étape du Système ou de « Je réponds »), la seconde colonne remontée à droite de la
     première. On garde la mise en page (une ou deux colonnes) qui écrit le plus gros.
   Rien n'est réduit ni coupé au milieu d'une étape ; l'outil n'est pas modifié. */

/* Une écriture « de calcul » (8 pt au moins ; les autres, 7 pt) : une ligne avec = ÷ ou ✓, un calcul en nombres
   seuls (« 60 ÷ 4 », « 36 − 14 − 14 »), « Je réponds », « Je vérifie », leurs phrases et leurs lignes. Un nom sous
   une accolade (« 1er + 12 », « 2 × ? ») est un nom, pas un calcul. La même règle que mesure_polices.py. */
window.__estCalcul = function(t){
  const x = t.textContent.trim();
  return /[=÷✓]/.test(x) || (/[+−×]/.test(x) && /^[\d\s+−×().,]+$/.test(x)) || /^Je (réponds|vérifie)/.test(x)
    || t.hasAttribute('data-verif') || t.hasAttribute('data-reponse') || !!t.closest('[data-reponse]');
};

/* Le dessin d'une carte à 2 par page : quelques écritures de l'outil un peu plus grosses, posées le temps du
   dessin dans ses profils d'impression — le Système, ses calculs gris (32) et ses titres d'étape (36) ;
   l'Enquête (et « Je réponds », « Je vérifie » de tous les corrigés), la phrase de « Je réponds » (46, et
   « Je vérifie » 42) et le chiffre des titres d'étape (36). L'outil range tout à ces tailles : rien ne se
   chevauche ; sur le papier, 7 et 8 pt au moins. */
window.__SYS_2P = { fsCalcul:44, fsTitre:44, hTitre:58 };
window.__ENQ_2P = { repFont:56, titreNumFont:40 };
/* Un titre d'étape trop long pour sa largeur : l'outil réduit son écriture (jusqu'à 70 %) ; à 2 par page, il
   passe plutôt sur deux lignes, à la taille des autres titres (coupé entre deux mots). */
window.__titreEtape2p = function(o){
  return function(g, x, y, numero, titre, P, largeur){
    const libre = largeur - 2 * P.titreR - 16, fs = P.titreFont;
    if(enqueteTexteLargeur(titre, fs, 800) <= libre) return o.apply(this, arguments);
    const mots = String(titre).split(' ');
    let k = mots.length - 1;
    while(k > 1 && enqueteTexteLargeur(mots.slice(0, k).join(' '), fs, 800) > libre) k--;
    const h = o.call(this, g, x, y, numero, mots.slice(0, k).join(' '), P, largeur);
    const reste = mots.slice(k).join(' ');
    let f2 = fs;
    while(f2 > fs * 0.7 && enqueteTexteLargeur(reste, f2, 800) > libre) f2 -= 2;
    const cy = y + P.titreAvant + P.titreR + Math.round(fs * 1.15);
    g.appendChild(text(x + 2 * P.titreR + 16, cy + pastilleTextDy(f2), reste, { "text-anchor":"start", "dominant-baseline":"middle", "font-size":f2, "font-weight":800, fill:"#374151" }));
    return h + Math.round(fs * 1.15);
  };
};
window.__dessin2p = function(f){
  const s1 = { ...SYS_BARRES }, s2 = { ...ENQ_PROFIL_IMPRIME }, titre = window.enqueteTitreEtape;
  Object.assign(SYS_BARRES, window.__SYS_2P); Object.assign(ENQ_PROFIL_IMPRIME, window.__ENQ_2P);
  window.enqueteTitreEtape = window.__titreEtape2p(titre);
  try{ return f(); }
  finally{ Object.assign(SYS_BARRES, s1); Object.assign(ENQ_PROFIL_IMPRIME, s2); window.enqueteTitreEtape = titre; }
};

/* ① et ② dans une largeur « largeur » (unités de l'outil), ③ à la largeur de l'outil : la suite de
   drawEnqueteCorrectionImprimee (mêmes blocs, même pas, même écart maximal entre les blocs). */
window.__enquete2p = function(sv, card, largeur){
  const modele = enqueteBarresModele(card);
  if(!modele) throw new Error('enquête : pas de modèle');
  const o = { isPrint:true, modele };
  const P = ENQ_PROFIL_IMPRIME, boxW = P.boxW, pas = P.pas;
  const NS = 'http://www.w3.org/2000/svg';
  const couche = document.createElementNS(NS, 'g'); couche.setAttribute('id', 'enqueteCorrectionImprimee');
  sv.appendChild(couche);
  const blocs = [];
  const poser = (dessine, w) => {
    const layer = document.createElementNS(NS, 'g'); couche.appendChild(layer);
    if(w) P.boxW = w;
    try{ blocs.push({ layer, h:Number(dessine(layer)) || 0 }); } finally { P.boxW = boxW; }
  };
  poser(layer => drawEnqueteBarres(layer, card, o), largeur);
  if(modele.ligne) poser(layer => drawEnqueteLigne(layer, card, o), largeur);
  /* ③ : la largeur de sa plus longue ligne de calcul (l'outil réduirait l'écriture d'une ligne trop
     longue), jamais plus que celle de l'outil ; « Je réponds » et « Je vérifie » passent à la ligne */
  const lignes = (modele.calculs || []).filter(Boolean).map(l => enqueteTexteLargeur(enqueteLigneCalcul(l), P.calcFont, 700));
  const l3 = Math.min(boxW, Math.max(largeur, 1000, Math.ceil(Math.max(0, ...lignes)) + 24));
  poser(layer => drawEnqueteCalculs(layer, card, { ...o, reponse:true }), l3);
  let y = 40;
  blocs.forEach(b => { b.layer.setAttribute('transform', `translate(0 ${Math.round(y - 620)})`); y += b.h + pas + ENQ_ECART_MAX * 0.4; });
  return y;
};

/* Les feuilles du dessin et leur boîte dans le repère du dessin (transformations comprises). */
window.__feuilles = function(sv){
  const pt = sv.createSVGPoint();
  const boite = (el) => {
    let b; try{ b = el.getBBox(); }catch(e){ return null; }
    if(!b || (b.width === 0 && b.height === 0)) return null;
    const m = el.getCTM(), r = sv.getCTM().inverse().multiply(m);
    const xs = [], ys = [];
    [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].forEach(([x, y]) => {
      pt.x = x; pt.y = y; const q = pt.matrixTransform(r); xs.push(q.x); ys.push(q.y);
    });
    return { x:Math.min(...xs), y:Math.min(...ys), r:Math.max(...xs), b:Math.max(...ys) };
  };
  return [...sv.querySelectorAll('text, rect, line, path, circle, ellipse, polygon, polyline, use, image')]
    .filter(el => !el.closest('defs, clipPath, marker, pattern, mask, symbol') && !(el.parentNode && el.parentNode.closest && el.parentNode.closest('text')))
    .map(el => ({ el, b:boite(el) })).filter(f => f.b);
};

/* Les coupes possibles : au-dessus d'un titre numéroté (le rond de enqueteTitreEtape), d'une étape du
   Système (g.sysEtape, « Je vérifie » compris) et de « Je réponds ». */
window.__coupes = function(sv, feuilles){
  const P = ENQ_PROFIL_IMPRIME, ys = [];
  feuilles.forEach(f => {
    const el = f.el;
    if(el.tagName === 'circle' && Math.abs(parseFloat(el.getAttribute('r')) - P.titreR) < 0.5 && el.getAttribute('stroke') === '#374151') ys.push(f.b.y - P.titreAvant / 2);
    else if(el.tagName === 'text' && el.textContent.trim() === 'Je réponds') ys.push(f.b.y - 6);
  });
  const pt = sv.createSVGPoint();
  sv.querySelectorAll('g.sysEtape').forEach(g => {
    const b = g.getBBox(), r = sv.getCTM().inverse().multiply(g.getCTM());
    pt.x = b.x; pt.y = b.y; ys.push(pt.matrixTransform(r).y - 6);
  });
  return [...new Set(ys.map(y => Math.round(y)))].sort((a, b) => a - b);
};

/* Deux colonnes (ou une) : o = { W, H } la place du dessin (mm), smax l'échelle la plus grande
   (mm par unité : un dessin court ne grossit pas sans fin), ecart entre les colonnes (unités).
   Rend { svg, bb, colonnes, echelle, coupe }. */
window.__colonnes = function(r, o){
  const NS = 'http://www.w3.org/2000/svg';
  const sv = document.createElementNS(NS, 'svg');
  sv.setAttribute('width', '6000'); sv.setAttribute('height', '9000');
  sv.style.position = 'absolute'; sv.style.left = '0'; sv.style.top = '0';
  sv.innerHTML = r.svg;
  document.body.appendChild(sv);
  try{
    const feuilles = window.__feuilles(sv);
    if(!feuilles.length) throw new Error('colonnes : dessin vide');
    const ecart = o.ecart || 90, M = 10;
    const echelle = (w, h) => Math.min(o.smax || Infinity, o.W / (w + 2 * M), o.H / (h + 2 * M));
    /* une écriture qui sera remontée au plancher (7 pt, 8 pt pour un calcul : __plancher) grandit dans le
       sens de son ancrage : sa boîte grandie compte dans la largeur des colonnes, pour qu'elle ne morde pas
       sur la colonne voisine */
    const seuils = o.seuils || { general:7, calcul:8 };
    const estCalcul = window.__estCalcul;
    feuilles.forEach(f => {
      if(f.el.tagName !== 'text' || !f.el.textContent.trim()) return;
      const m = sv.getCTM().inverse().multiply(f.el.getCTM());
      f.fu = parseFloat(f.el.getAttribute('font-size') || getComputedStyle(f.el).fontSize) * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
      f.seuil = estCalcul(f.el) ? seuils.calcul : seuils.general;
      f.ancre = getComputedStyle(f.el).textAnchor || 'start';
    });
    /* le cadre de « Je réponds » s'élargit avec sa phrase (__plancher) : il grandit comme elle */
    feuilles.forEach(f => {
      if(f.el.tagName === 'rect' && f.el.getAttribute('data-cadre') === 'reponse')
        f.phrase = feuilles.filter(t => t.el.tagName === 'text' && t.el.hasAttribute('data-reponse') && t.el.parentNode === f.el.parentNode);
    });
    const grandie = (f, e) => {
      if(f.phrase && e) return { ...f.b, r:f.b.r + Math.max(0, ...f.phrase.map(t => grandie(t, e).r - t.b.r)) };
      if(!f.fu || !e) return f.b;
      const g = f.seuil / (f.fu * e / 0.3528);
      if(!(g > 1)) return f.b;
      const w = f.b.r - f.b.x, dw = w * (g - 1);
      return f.ancre === 'middle' ? { ...f.b, x:f.b.x - dw / 2, r:f.b.r + dw / 2 } : f.ancre === 'end' ? { ...f.b, x:f.b.x - dw } : { ...f.b, r:f.b.r + dw };
    };
    const unionE = (fs, e) => fs.reduce((a, f) => { const b = grandie(f, e); return { x:Math.min(a.x, b.x), y:Math.min(a.y, b.y), r:Math.max(a.r, b.r), b:Math.max(a.b, b.b) }; }, { x:Infinity, y:Infinity, r:-Infinity, b:-Infinity });
    /* les écritures qui, une fois remontées, se toucheraient (moins de 0,5 pt entre elles, sur une même
       ligne : la règle de __plancher) — une mise en page qui en a est écartée s'il en existe une sans */
    const chocs = (boites, e) => {
      const g = 0.5 * 0.3528 / e, ts = boites.filter(([f]) => f.fu);
      let n = 0;
      for(let i = 0; i < ts.length; i++) for(let j = i + 1; j < ts.length; j++){
        const a = ts[i][1], b = ts[j][1], ha = 0.15 * (a.b - a.y), hb = 0.15 * (b.b - b.y);
        if(a.x < b.r + g && b.x < a.r + g && a.y + ha < b.b - hb && b.y + hb < a.b - ha) n++;
      }
      return n;
    };
    const essai = (c1, c2) => {
      let e = null, res = null;
      for(let k = 0; k < 3; k++){
        const b1 = unionE(c1, e);
        if(!c2){ res = { e:echelle(b1.r - b1.x, b1.b - b1.y) }; e = res.e; continue; }
        const b2 = unionE(c2, e);
        res = { e:echelle((b1.r - b1.x) + ecart + (b2.r - b2.x), Math.max(b1.b - b1.y, b2.b - b2.y)), dx:b1.r + ecart - b2.x, dy:b1.y - b2.y };
        e = res.e;
      }
      const dep = b => ({ x:b.x + res.dx, r:b.r + res.dx, y:b.y + res.dy, b:b.b + res.dy });
      res.chocs = chocs(c1.map(f => [f, grandie(f, e)]).concat(c2 ? c2.map(f => [f, dep(grandie(f, e))]) : []), e);
      return res;
    };
    const r1 = essai(feuilles, null);
    let best = { colonnes:1, echelle:r1.e, chocs:r1.chocs, coupe:null };
    window.__coupes(sv, feuilles).forEach(c => {
      const c1 = feuilles.filter(f => (f.b.y + f.b.b) / 2 < c), c2 = feuilles.filter(f => (f.b.y + f.b.b) / 2 >= c);
      if(!c1.length || !c2.length) return;
      const r = essai(c1, c2);
      if(r.chocs < best.chocs || (r.chocs === best.chocs && r.e > best.echelle * 1.02)) best = { colonnes:2, echelle:r.e, chocs:r.chocs, coupe:c, dx:r.dx, dy:r.dy, c2 };
    });
    if(best.colonnes === 2){
      best.c2.forEach(f => {
        const m = sv.getCTM().inverse().multiply(f.el.parentNode.getCTM()).inverse();
        const lx = m.a * best.dx + m.c * best.dy, ly = m.b * best.dx + m.d * best.dy;
        const t = f.el.getAttribute('transform');
        f.el.setAttribute('transform', `translate(${lx.toFixed(2)} ${ly.toFixed(2)})${t ? ' ' + t : ''}`);
      });
    }
    /* la boîte finale compte la place des écritures qui seront remontées au plancher (sinon, coupées au bord) */
    const apres = window.__feuilles(sv);
    apres.forEach(f => { const g = feuilles.find(x => x.el === f.el); if(g){ f.fu = g.fu; f.seuil = g.seuil; f.ancre = g.ancre; } });
    const fin = unionE(apres, best.echelle * 0.9);   // (l'échelle réelle de la carte peut être un peu plus petite : de la marge)
    const out = { svg:sv.innerHTML, bb:[fin.x - M, fin.y - M, fin.r - fin.x + 2 * M, fin.b - fin.y + 2 * M], colonnes:best.colonnes, echelle:best.echelle, chocs:best.chocs, coupe:best.coupe };
    return out;
  }finally{ sv.remove(); }
};

/* Le plancher d'écriture, posé dans la page du livret juste avant l'impression (render.py) : sur le
   papier, aucune écriture d'un dessin sous « general » points, et les calculs, « Je réponds » et
   « Je vérifie » (et leurs lignes) jamais sous « calcul » points (lot B, 21/10/2026 : 7 et 8 pt).
   La taille sur le papier se lit sur la page rendue (le dessin à son échelle). Une écriture trop
   petite remonte au plancher, avec une marge (+ 0,06 pt : le PDF arrondit) ; le cadre de « Je réponds »
   s'élargit avec sa phrase. Puis le contrôle de TOUT le dessin (correctif du 21/10 après l'audit Codex,
   D6, D7, D9) : deux écritures ne se touchent pas (au moins 0,5 pt entre elles, sur une même ligne) ;
   une écriture remontée ne mord sur rien de neuf ; rien ne sort du cadre du dessin. Rend la liste des
   écritures remontées et celle des fautes : render.py s'arrête s'il y a une faute. */
window.__plancher = function(racines, seuils){
  const PT = 0.75;   // px CSS → pt
  const MARGE = 0.06, ECART = 0.5 / PT;   // pt de marge ; 0,5 pt entre deux écritures, en px
  const estCalcul = window.__estCalcul;
  /* la boîte d'une écriture : sans le blanc de sa ligne (15 % en haut et en bas de la boîte de la police) —
     deux lignes l'une sous l'autre ne « se touchent » pas parce que leurs boîtes se frôlent */
  const ecran = el => {
    const r = el.getBoundingClientRect();
    if(el.tagName !== 'text') return { x:r.left, y:r.top, r:r.right, b:r.bottom };
    const h = r.bottom - r.top;
    return { x:r.left, y:r.top + 0.15 * h, r:r.right, b:r.bottom - 0.15 * h };
  };
  const touche = (a, b) => a.x < b.r - 0.6 && b.x < a.r - 0.6 && a.y < b.b - 0.6 && b.y < a.b - 0.6;
  const tropPres = (a, b) => a.x < b.r + ECART && b.x < a.r + ECART && a.y < b.b && b.y < a.b;   // deux écritures
  /* une écriture cachée : recouverte par une forme pleine et opaque dessinée après elle (le nombre sous une tache) ;
     on teste le centre et quatre points de sa boîte dans la forme elle-même (isPointInFill), pas dans sa boîte */
  const cachee = (t, sv) => {
    const b = ecran(t), pts = [[(b.x + b.r) / 2, (b.y + b.b) / 2], [b.x + 1, b.y + 1], [b.r - 1, b.y + 1], [b.x + 1, b.b - 1], [b.r - 1, b.b - 1]];
    return [...sv.querySelectorAll('path, rect, circle, ellipse, polygon')].some(el => {
      if(el.closest('defs, clipPath, marker, pattern, mask, symbol')) return false;
      if(!(t.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
      const cs = getComputedStyle(el);
      if(cs.fill === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.99 || +cs.fillOpacity < 0.99) return false;
      const m = el.getScreenCTM(); if(!m || !el.isPointInFill) return false;
      const inv = m.inverse();
      return pts.every(([x, y]) => el.isPointInFill(new DOMPoint(x, y).matrixTransform(inv)));
    });
  };
  /* la même écriture dessinée deux fois au même endroit (le contour blanc d'un nom, puis le nom) */
  const doublee = (ta, a, tb, b) => ta.textContent.trim() === tb.textContent.trim()
    && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.r - b.r) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.b - b.b) < 0.5;
  const dedans = (a, b) => (a.x + a.r) / 2 > b.x && (a.x + a.r) / 2 < b.r && (a.y + a.b) / 2 > b.y && (a.y + a.b) / 2 < b.b;
  const nom = el => (el.tagName === 'text' ? '« ' + el.textContent.trim().slice(0, 24) + ' »' : el.tagName);
  const montees = [], fautes = [];
  racines.forEach(sv => {
    const feuilles = [...sv.querySelectorAll('text, rect, line, path, circle, ellipse, polygon, polyline, use')]
      .filter(el => !el.closest('defs, clipPath, marker, pattern, mask, symbol'));
    const textes = [...sv.querySelectorAll('text')].filter(t => t.textContent.trim());
    const avant = new Map(feuilles.map(el => [el, ecran(el)]));
    const ici = [];
    textes.forEach(t => {
      const f = parseFloat(t.getAttribute('font-size') || getComputedStyle(t).fontSize);
      const m = t.getScreenCTM(); if(!m || !Number.isFinite(f)) return;
      const k = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
      const pt = f * k * PT, seuil = estCalcul(t) ? seuils.calcul : seuils.general;
      if(pt >= seuil + MARGE / 2) return;
      const f2 = f * (seuil + MARGE) / pt;
      t.setAttribute('font-size', f2.toFixed(3));
      t.querySelectorAll('tspan[font-size]').forEach(s => s.setAttribute('font-size', f2.toFixed(3)));
      ici.push({ t, avant:+pt.toFixed(2), apres:+(seuil + MARGE).toFixed(2) });
    });
    /* le cadre de « Je réponds » suit sa phrase */
    sv.querySelectorAll('rect[data-cadre="reponse"]').forEach(rc => {
      const g = rc.parentNode, phr = [...g.querySelectorAll('text[data-reponse]')];
      if(!phr.length) return;
      const droite = Math.max(...phr.map(t => { const b = t.getBBox(); return b.x + b.width; }));
      const x = parseFloat(rc.getAttribute('x')), w = parseFloat(rc.getAttribute('width'));
      if(droite + 12 > x + w) rc.setAttribute('width', (droite + 12 - x).toFixed(1));
      const bas = Math.max(...phr.map(t => { const b = t.getBBox(); return b.y + b.height; }));
      const y = parseFloat(rc.getAttribute('y')), h = parseFloat(rc.getAttribute('height'));
      if(bas + 4 > y + h) rc.setAttribute('height', (bas + 4 - y).toFixed(1));
    });
    /* une écriture remontée ne mord sur rien de neuf */
    ici.forEach(o => {
      const b = ecran(o.t);
      o.touche = feuilles.filter(el => el !== o.t && !o.t.contains(el) && el.tagName !== 'text').filter(el => {
        const a = avant.get(el), n = ecran(el);
        if(!touche(b, n) || touche(avant.get(o.t), a)) return false;
        if(el.tagName === 'rect' && dedans(b, n)) return false;   // une case, un cadre : l'écriture est dedans
        return true;
      }).map(nom);
      o.touche.forEach(x => fautes.push(`« ${o.t.textContent.trim().slice(0, 30)} » (${o.avant} → ${o.apres} pt) touche ${x}`));
      montees.push({ texte:o.t.textContent.trim().slice(0, 40), avant:o.avant, apres:o.apres });
    });
    /* tout le dessin : deux écritures jamais collées (dès que l'une a été remontée, ou qu'elles ne se
       touchaient pas avant) et jamais l'une sur l'autre (même si l'outil les dessinait ainsi : correctif du
       21/10 après la 2e vérification Codex, D9) ;
       rien hors du cadre */
    const remontees = new Set(ici.map(o => o.t));
    const bt = textes.map(t => [t, ecran(t)]);
    for(let i = 0; i < bt.length; i++) for(let j = i + 1; j < bt.length; j++){
      if(bt[i][0].contains(bt[j][0]) || bt[j][0].contains(bt[i][0])) continue;
      if(!tropPres(bt[i][1], bt[j][1])) continue;
      /* ce que l'outil dessine serré exprès reste : deux écritures qui se frôlent, une écriture cachée sous une forme
         opaque (le nombre sous la tache, sous le nom de la tache), la même écriture doublée de son contour ;
         tout autre chevauchement est une faute (correctif du 21/10 après la 3e vérification Codex, D9) */
      if(!remontees.has(bt[i][0]) && !remontees.has(bt[j][0]) && tropPres(avant.get(bt[i][0]), avant.get(bt[j][0]))
         && (!touche(bt[i][1], bt[j][1]) || doublee(bt[i][0], bt[i][1], bt[j][0], bt[j][1])
             || cachee(bt[i][0], sv) || cachee(bt[j][0], sv))) continue;
      fautes.push(`${nom(bt[i][0])} et ${nom(bt[j][0])} se touchent`);
    }
    const cadre = sv.getBoundingClientRect();
    /* (les écritures et les cadres de « Je réponds » : la carte de la couverture est volontairement rognée) */
    textes.concat([...sv.querySelectorAll('rect[data-cadre]')]).forEach(el => {
      const b = el.getBoundingClientRect();
      if(b.width === 0 && b.height === 0) return;
      if(b.left < cadre.left - 0.5 || b.right > cadre.right + 0.5 || b.top < cadre.top - 0.5 || b.bottom > cadre.bottom + 0.5)
        fautes.push(`${nom(el)} sort du cadre du dessin`);
    });
  });
  return { montees, fautes };
};

/* La plus petite écriture d'un dessin sur la page rendue, en points (transformations comprises), et la
   plus petite écriture de calcul (render.py, JS_VERIFIE ; mêmes règles que __plancher). */
window.__mesure = function(sv){
  const estCalcul = window.__estCalcul;
  let min = [Infinity, ''], minCalc = [Infinity, ''];
  [...sv.querySelectorAll('text')].filter(t => t.textContent.trim()).forEach(t => {
    const f = parseFloat(t.getAttribute('font-size') || getComputedStyle(t).fontSize), m = t.getScreenCTM();
    if(!m || !Number.isFinite(f)) return;
    const pt = f * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) * 0.75;
    if(pt < min[0]) min = [pt, t.textContent.trim()];
    if(estCalcul(t) && pt < minCalc[0]) minCalc = [pt, t.textContent.trim()];
  });
  return { min:[+min[0].toFixed(3), min[1]], minCalc:[+minCalc[0].toFixed(3), minCalc[1]] };
};
