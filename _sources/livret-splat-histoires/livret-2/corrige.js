/* Les histoires de SPLAT! — le dessin du corrigé d'un problème, par l'outil lui-même (à évaluer
   dans outils/splat.html après habit.js). window.__corrige(spec) :
     spec = { famille, graine, valeurs (triées), lettre, habit, inverser }
   rend { svg, bb:[x,y,w,h], textes, reste } ou { erreur }. */
window.__corrige = function(spec){
  const NS = 'http://www.w3.org/2000/svg';
  const mkEl = (n, a = {}) => { const e = document.createElementNS(NS, n); for(const k in a) e.setAttribute(k, a[k]); return e; };
  const mkText = (x, y, t, a = {}) => { const e = mkEl('text', { x, y, ...a }); e.textContent = t; return e; };
  const rng = makeRng(String(spec.graine));
  const card = spec.famille === 'C' ? genInvestigate(rng) : spec.famille === 'N' ? genNumbered(rng) : genSystem(rng);
  const vals = (card._rel ? card._rel.hiddenValues : card.hidden).map(Number).slice().sort((a, b) => a - b);
  if(JSON.stringify(vals) !== JSON.stringify(spec.valeurs)) return { erreur:'graine ' + spec.graine + ' : ' + vals };
  const lettreMath = c => String.fromCodePoint(0x1D44E + c.toLowerCase().charCodeAt(0) - 97);
  const h = { ...spec.habit, famille:spec.famille, card };
  h.noms = Object.fromEntries(Object.entries(h.noms).map(([k, v]) => [String(k), v]));
  if(h.lettres && spec.lettre) h.lettres = Object.fromEntries(Object.entries(h.lettres).map(([k, v]) => [k, lettreMath(v)]));
  const sv = mkEl('svg', { viewBox:'0 0 1600 4000', width:'1600', height:'4000' });
  document.body.appendChild(sv);
  let carteDessin = card;
  try{
    if(spec.famille === 'C' && spec.largeur2p){
      /* (21/10/2026, lot B) 2 problèmes par page : ① et ② dans une largeur plus étroite, ③ à la largeur de
         l'outil (../deux_par_page.js) ; « Je vérifie » garde son écriture (pas de resserrement) */
      window.__habit = h;
      window.__enquete2p(sv, card, spec.largeur2p);
    }else if(spec.famille === 'C'){
      window.__habit = h;
      /* (17/10/2026) « Je vérifie » vérifie aussi chaque indice. Ses lignes en plus sont d'abord resserrées
         (__verifsSerrees, habit.js), puis reprises sur les blancs entre ①, ② et ③ (40 → 0 au plus serré) : le
         corrigé garde la hauteur — donc l'écriture — d'avant */
      window.__habit = { ...h, verifTotalSeul:true };
      const r0 = drawEnqueteCorrectionImprimee(sv, card, 40, 4000);
      while(sv.firstChild) sv.removeChild(sv.firstChild);
      window.__habit = h;
      const r1 = drawEnqueteCorrectionImprimee(sv, card, 40, 4000);
      const n = sv.querySelectorAll('#enqueteCorrectionImprimee > g').length;
      const gain = window.__verifsSerrees(sv);
      while(sv.firstChild) sv.removeChild(sv.firstChild);
      const blanc = n > 1 ? (spec.serre ? 0 : Math.max(0, 40 - (r1.hauteur - gain - r0.hauteur) / (n - 1))) : 40;   // serre : render.py, SERRE
      drawEnqueteCorrectionImprimee(sv, card, 40, 40 + r1.hauteur + (n - 1) * blanc);
      window.__verifsSerrees(sv);
    }else{
      let bas;
      if(spec.famille === 'N'){
        window.__habit = h;
        const P = ENQ_PROFIL_IMPRIME;
        const varChar = spec.lettre ? '𝑥' : '?';
        const clair = h.teinte ? h.teinte[1] : null;
        /* les paquets de jetons visibles de l'énoncé (« 62 € et 45 € ») : une case chacun, et le
           calcul qui les retire tous les deux (l'outil les réunit en une seule case) */
        const paquets = h.paquets || null;
        const oParts = window.drawBarModelPartsInGroup;
        const somme = paquets ? paquets.reduce((a, b) => a + b, 0) : 0;
        window.drawBarModelPartsInGroup = function(g, cx, top, tot, parts, api){
          if(paquets && parts.length && !parts[0].hidden && Number(parts[0].value) === somme)
            parts = paquets.map(v => ({ value:v, hidden:false })).concat(parts.slice(1));
          return oParts(g, cx, top, tot, parts, api);
        };
        const mk = {
          el: mkEl, line: a => mkEl('line', a),
          rect: a => mkEl('rect', (clair && a.fill === 'rgba(0,0,0,0.10)') ? { ...a, fill:clair } : a),
          text: (x, y, t, a = {}) => {
            if(paquets) t = String(t).replace(new RegExp('^(\\d+) − ' + somme + ' = '), (m, T) => `${T} − ${paquets.join(' − ')} = `);
            return mkText(x, y, t, a);
          }
        };
        const g = mkEl('g'); sv.appendChild(g);
        try{ drawSixCorrectionSchema(g, card, varChar, mk); } finally { window.drawBarModelPartsInGroup = oParts; }
        /* (29/11/2026, audit Codex du 29/11, décision de Gwenaël) H9.1 et H9.2 : d'abord la barre dans l'ORDRE DE
           L'ÉNONCÉ, en deux groupes (« ? + ? + 3 · ? + 2 »), puis le dessin de l'outil, titré « Je regroupe »
           (habillage.py, clé regroupe : { titre, groupes:[[…], […]], sous:[…] }) */
        if(h.regroupe){
          const R = h.regroupe, FONT = 92, HT = 95, HB = 95, GAP = 66, TF = 70;
          const b0 = g.getBBox();
          const six = mkEl('g'); while(g.firstChild) six.appendChild(g.firstChild); g.appendChild(six);
          const parts = [].concat(...R.groupes).map(v => v === '?' ? { value:spec.valeurs[0], hidden:true, text:varChar } : { value:v, hidden:false });
          const nGroupe = R.groupes.map(gr => gr.length);
          /* les largeurs des cases : celles que drawBarModelPartsInGroup calcule (proportionnelles aux valeurs, au moins
             la place du nombre), sur la largeur du schéma de l'outil (1 150) */
          const pad = 46, denom = parts.reduce((a, pp) => a + pp.value, 0);
          const larg = parts.map(pp => Math.max(1150 * pp.value / denom, minCellWidthForNumber(pp.value, FONT, pad)));
          const W = Math.max(1150, larg.reduce((a, b) => a + b, 0));
          const titre = (y, t) => g.appendChild(mkText(b0.x, y, t, { 'text-anchor':'start', 'font-size':TF, 'font-weight':900, fill:'#0f172a' }));
          let y = b0.y - (TF * 1.3 + HT + HB + 30 + TF * 1.25 + GAP + TF * 1.3);
          titre(y + TF * 0.85, R.titre);
          y += TF * 1.3;
          const api = { rect:mk.rect, line:mk.line, text:(x, yy, t, at = {}) => (spec.lettre && t === varChar)
              ? mkText(x, yy, t, { ...at, 'font-family':"SplatLettres, 'Times New Roman', Times, serif", 'font-style':'italic', 'font-weight':'normal', style:"font-family:SplatLettres, 'Times New Roman', Times, serif" })
              : mkText(x, yy, t, at),
            w:W, hTop:HT, hBottom:HB, stroke:'#000', strokeWidth:5, greyFill:'rgba(0,0,0,0.10)', ink:'#000',
            visibleTextColor:'#000', hiddenTextColor:'#000', totalTextColor:'#000', fontTop:FONT, fontBottom:FONT, minCellPad:pad };
          oParts(g, b0.x + W / 2, y, Number(card.total), parts, api);
          /* sous chaque groupe : un trait, et le nom (« lundi », « mardi ») */
          let x = b0.x, k = 0;
          const yS = y + HT + HB + 22;
          nGroupe.forEach((n, i) => {
            const x1 = x; for(let j = 0; j < n; j++){ x += larg[k]; k++; }
            if(!R.sous || !R.sous[i]) return;
            g.appendChild(mkEl('path', { d:`M ${x1 + 8} ${yS - 14} L ${x1 + 8} ${yS} L ${x - 8} ${yS} L ${x - 8} ${yS - 14}`, fill:'none', stroke:'#334155', 'stroke-width':5 }));
            g.appendChild(mkText((x1 + x) / 2, yS + TF * 1.05, R.sous[i], { 'text-anchor':'middle', 'font-size':TF, 'font-weight':700, fill:'#0f172a' }));
          });
          titre(yS + TF * 1.25 + GAP + TF * 0.85 - 10, 'Je regroupe');
        }
        /* la même taille d'écriture que les barres de l'Enquête : 53 au lieu de 92 */
        const k = P.numFont / 92, bb = g.getBBox();
        g.setAttribute('transform', `translate(${P.boxX - k * bb.x} ${40 - k * bb.y}) scale(${k})`);
        const b2 = g.getBBox();
        bas = 40 + b2.height * k;
      }else{
        /* le Système : le plan de l'outil, titres du problème, « Je vérifie » remplacé par
           « Je réponds » puis « Je vérifie » (comme les autres fiches du livret) */
        const plan = card._sys.plan.map(e => ({ ...e, barres:e.barres.map(b => ({ ...b })) }));
        const verif = plan.find(e => e.role === 'verification');
        const etapes = plan.filter(e => e.role !== 'verification').map(e => {
          const t = spec.habit.titres && spec.habit.titres[e.titre];
          return t ? { ...e, titre:t } : e;
        });
        if(spec.inverser){
          const p0 = etapes[0];
          if(p0.role !== 'plateaux' || p0.barres.length !== 2) return { erreur:'inverser : pas deux plateaux' };
          p0.barres.reverse();
          etapes.forEach(e => e.barres.forEach(b => { const m = /^(\d+) \+ (\d+)$/.exec(b.calcul || ''); if(m) b.calcul = `${m[2]} + ${m[1]}`; }));
        }
        h.verifs = verif.lignes.slice();
        /* (29/11/2026, audit Codex) « Je vérifie » dans l’ordre de l’énoncé, comme le premier schéma et le corrigé en équations */
        if(spec.inverser) h.verifs.reverse();
        carteDessin = { ...card, _sys:{ ...card._sys, plan:etapes } };
        h.card = carteDessin;
        window.__habit = h;
        const ctx = { mkEl, mkText, isPrint:true, lettres:!!spec.lettre };
        /* la légende des cases : « T : un tour de manège · B : une barbe à papa » (en lettre :
           « 𝑡 : prix d’un tour de manège… ») — les noms ne tiennent pas dans les cases */
        const leg = Object.entries(spec.habit.legende || {}).map(([nom, quoi]) => {
          if(!h.lettres || !h.lettres[nom]) throw new Error('légende : pas de lettre pour ' + nom);
          const ql = spec.habit.legendeLettre && spec.habit.legendeLettre[nom];
          return `${h.lettres[nom]} : ${spec.lettre ? (ql || 'prix d’' + quoi) : quoi}`;
        });
        if(leg.length !== card._sys.colors.length) throw new Error('légende incomplète');
        /* trois quantités : la légende sur deux lignes (une seule ligne élargirait tout le dessin) */
        const lignesLeg = leg.length > 2 ? [leg.slice(0, 2).join('   ·   '), leg.slice(2).join('   ·   ')] : [leg.join('   ·   ')];
        /* (21/10/2026, lot B) 2 problèmes par page : la carte est large et basse ; les étapes se rangent dans une
           zone de « largeur » (le flux de l'outil), comme H14-H15 du livret 3 ; zone étroite : une ligne par lettre */
        if(spec.largeur && spec.largeur < 1300) lignesLeg.splice(0, lignesLeg.length, ...leg);
        lignesLeg.forEach((t, i) => sv.appendChild(mkText(70, 78 + 50 * i, t, { "font-size":40, "font-weight":700, fill:"#374151" })));
        const zone = spec.largeur ? Object.assign({}, SYS_CORR_IMPRIME, { xMax:SYS_CORR_IMPRIME.x + spec.largeur }) : undefined;
        bas = drawSysCorrectionImprimee(sv, carteDessin, 130 + 50 * (lignesLeg.length - 1), 4000, ctx, zone);
        sv.querySelectorAll('line[stroke-dasharray]').forEach(l => l.remove());   // le pointillé sous l'énoncé
      }
      /* « Je réponds » (la phrase, encadrée) puis « Je vérifie », dessinés par l'outil (drawEnqueteCalculs) */
      const fin = mkEl('g'); sv.appendChild(fin);
      const modele = { calculs:[], reponse:[{ i:0 }], verification:null, sansIndices:false, ligne:null };
      const boxW = ENQ_PROFIL_IMPRIME.boxW;
      if(spec.largeur) ENQ_PROFIL_IMPRIME.boxW = spec.largeur;   // 2 problèmes par page : « Je réponds » à la largeur des étapes
      try{ drawEnqueteCalculs(fin, carteDessin, { isPrint:true, modele, sansTitre:true, boxY:Math.round(bas + 10) }); }
      finally{ ENQ_PROFIL_IMPRIME.boxW = boxW; }
    }
  }catch(e){ window.__habit = null; sv.remove(); return { erreur:String(e && e.message || e) }; }
  /* les mots de l'outil à remplacer dans les titres (« une barre par tache » → « une barre par place ») */
  (spec.habit.remplacer || []).forEach(([a, b]) => {
    let vu = false;
    sv.querySelectorAll('text, tspan').forEach(t => { if(t.childElementCount === 0 && t.textContent.includes(a)){ t.textContent = t.textContent.split(a).join(b); vu = true; } });
    if(!vu) throw new Error('remplacer : « ' + a + ' » introuvable');
  });
  /* (17/10/2026) le plancher d'écriture (render.py, PLANCHER) : dans quelques corrigés serrés, les plus petites
     écritures (les petits calculs du Système, les noms sous une accolade courte, le chiffre des titres)
     remontent à 4,5 pt sur le papier ; le reste du dessin ne bouge pas */
  if(spec.plancher) sv.querySelectorAll('text').forEach(t => { const f = parseFloat(t.getAttribute('font-size')); if(f < spec.plancher) t.setAttribute('font-size', String(spec.plancher)); });
  const bb = sv.getBBox();
  const textes = [...sv.querySelectorAll('text')].map(t => t.textContent).filter(t => t.trim());
  /* aucun mot de l'outil ne doit rester (les noms du problème mis à part) */
  const noms = Object.values(h.noms).concat(Object.values(h.articles || {}));
  const nettoie = t => noms.reduce((s, n) => s.split(n).join(''), t);
  const reste = textes.filter(t => (/tache|jeton|plateau|noire|verte|bleue|rouge|orange|violette/i.test(nettoie(t)) || /TOTAL/.test(t)));
  const out = { svg:sv.innerHTML, bb:[bb.x - 10, bb.y - 10, bb.width + 20, bb.height + 20], textes, reste };
  sv.remove(); window.__habit = null;
  return out;
};

/* L'exemple résolu (couverture et page 2) : la carte SPLAT! cachée sous l'histoire, telle que
   l'outil la dessine (SES couleurs : c'est la carte que l'histoire cache), puis les schémas
   successifs du pas à pas de la projection (lot G3), HABILLÉS (les noms de l'histoire, la teinte
   du livret), au profil d'impression — comme la page 2 des livrets de l'Enquête. */
window.__exemple = function(spec){
  const NS = 'http://www.w3.org/2000/svg';
  /* la carte de la page (adresse avec &seed=) : celle que l'outil a posée sur le plateau (places
     des taches comprises) ; elle doit être la carte tirée par la graine */
  const card = cards[0];
  const tiree = genInvestigate(makeRng(String(spec.graine)));
  const vals = card._rel.hiddenValues.map(Number).slice().sort((a, b) => a - b);
  if(JSON.stringify(vals) !== JSON.stringify(spec.valeurs) || JSON.stringify(card._rel.hiddenValues) !== JSON.stringify(tiree._rel.hiddenValues))
    return { erreur:'graine ' + spec.graine + ' : ' + vals };
  const mk = () => { const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 1600 2200');
    sv.setAttribute('width', '1600'); sv.setAttribute('height', '2200'); document.body.appendChild(sv); return sv; };
  const cs = getComputedStyle(document.body), inconnues = new Set();
  const resout = s => s.replace(/var\((--[\w-]+)\)/g, (m, n) => { const v = cs.getPropertyValue(n).trim(); if(!v) inconnues.add(n); return v || m; });
  window.__habit = null;
  const sc = mk(); renderCardIntoSvg(sc, card, 'statement', { plateauEntier:true });
  const fond = sc.querySelector('rect'); if(fond && fond.getAttribute('width') === '1600') fond.remove();
  const carte = resout(sc.innerHTML); sc.remove();
  const indices = card._inv.indices.slice();
  const h = { ...spec.habit, famille:'C', card };
  h.noms = Object.fromEntries(Object.entries(h.noms).map(([k, v]) => [String(k), v]));
  window.__habit = h;
  let out;
  try{
    const modele = enqueteBarresModele(card);
    const prof = { isPrint:true, modele, sansTitre:true };
    const plan = enqueteG3Etapes(card);
    if(!plan || plan.etapes[plan.etapes.length - 1].type !== 'fin') return { erreur:"l'exemple n'a pas de pas à pas" };
    const pas = plan.etapes.filter(e => e.type !== 'vide' && e.type !== 'fin');
    const trouve = pas.filter(e => e.type === 'barresValeurs' && e.egal !== false);
    const liste = pas.filter(e => !trouve.includes(e) || e === trouve[trouve.length - 1]);
    const etapes = liste.map(e => {
      let et = e, titre = e.type === 'barres' ? 'Schéma de comparaison' : e.titre;
      if(trouve.includes(e) && trouve.length > 1){ et = { ...e, noirDes:0 }; titre = 'Je trouve les autres'; }
      const sv = mk(); const g = document.createElementNS(NS, 'g'); sv.appendChild(g);
      enqueteG3Dessiner(g, card, et, plan.modele, prof);
      const b = g.querySelector('#btnEquabarSolve'); if(b) b.remove();
      const bb = g.getBBox();
      const textes = [...g.querySelectorAll('text')].map(t => t.textContent).filter(t => t.trim());
      const r = { svg:resout(sv.innerHTML), h:Math.ceil(bb.y + bb.height - 612) + 8, titre, type:e.type, textes }; sv.remove(); return r;
    });
    const segs = window.__habitSegmentsReponse();
    out = { carte, indices, total:card.total, etapes, reponse:segs, verification:modele.verification };
  }finally{ window.__habit = null; }
  if(inconnues.size) return { erreur:'variables de couleur inconnues : ' + [...inconnues].join(', ') };
  const noms = Object.values(h.noms).concat(Object.values(h.articles || {}));
  const nettoie = t => noms.reduce((s, n) => s.split(n).join(''), t);
  const reste = out.etapes.flatMap(e => e.textes.concat([e.titre])).filter(t => /tache|jeton|plateau|noire|verte|bleue|rouge|orange|violette/i.test(nettoie(t)) || /TOTAL/.test(t));
  if(reste.length) return { erreur:'mots de l’outil restés : ' + reste.join(' | ') };
  return out;
};

/* Les deux problèmes du dos (« Le défi ! », avant / après) : ils n'ont pas de carte SPLAT!. Leurs
   schémas sont faits des briques de l'outil — les barres de drawBarModelPartsInGroup (celles du
   corrigé du monde 2), les titres numérotés de l'Enquête (enqueteTitreEtape), « Je réponds » et
   « Je vérifie » de drawEnqueteCalculs — à la même taille que les autres corrigés du livret.
   spec = { etapes:[{ titre, barres:[{ total, totalTexte, parts:[{ v, t, cache }], calcul, sous:[…] }] }],
            habit:{ noms, reponse, verifs }, teinte } */
window.__defi = function(spec){
  const NS = 'http://www.w3.org/2000/svg';
  const mkEl = (n, a = {}) => { const e = document.createElementNS(NS, n); for(const k in a) e.setAttribute(k, a[k]); return e; };
  const mkText = (x, y, t, a = {}) => { const e = mkEl('text', { x, y, ...a }); e.textContent = t; return e; };
  const P = enqueteProfil({ isPrint:true });
  const k = P.numFont / 92;                       // l'échelle du schéma du monde 2 (voir __corrige)
  const HT = Math.round(95 * k), HB = Math.round(95 * k), PAD = Math.round(46 * k), F = P.numFont;
  const clair = spec.teinte[1];
  const sv = mkEl('svg', { viewBox:'0 0 1600 4000', width:'1600', height:'4000' });
  document.body.appendChild(sv);
  const x0 = P.boxX, W = 820;
  const echelle = Math.max(...spec.etapes.flatMap(e => e.barres.map(b => b.parts.reduce((s, p) => s + p.v, 0))));
  let y = 40;
  try{
    spec.etapes.forEach((e, i) => {
      y += enqueteTitreEtape(sv, x0, y, i + 1, e.titre, P, P.boxW) + 6;
      e.barres.forEach(b => {
        const somme = b.parts.reduce((s, p) => s + p.v, 0);
        const w = Math.round(W * somme / echelle);
        const api = { rect:a => mkEl('rect', a.fill === 'rgba(0,0,0,0.10)' ? { ...a, fill:clair } : a), line:a => mkEl('line', a), text:mkText,
          w, hTop:HT, hBottom:HB, stroke:"#000", strokeWidth:5 * k * 1.6, greyFill:"rgba(0,0,0,0.10)", ink:"#000",
          visibleTextColor:"#000", hiddenTextColor:"#000", totalTextColor:"#000", fontTop:F, fontBottom:F, minCellPad:PAD };
        if(b.totalTexte != null) api.totalTextOverride = b.totalTexte;
        const parts = b.parts.map(p => ({ value:p.v, hidden:!!p.cache, text:p.t != null ? p.t : undefined }));
        drawBarModelPartsInGroup(sv, x0 + w / 2, y, somme, parts, api);
        /* le calcul à droite de la barre, au milieu de sa hauteur ; les noms sous les cases */
        sv.appendChild(mkText(x0 + w + 40, y + (HT + HB) / 2 + Math.round(F * 0.36), b.calcul, { "text-anchor":"start", "font-size":String(F), "font-weight":700, fill:"#111827" }));
        if(b.sous && b.sous.length){
          let xx = x0;
          b.parts.forEach((p, j) => {
            const wj = w * p.v / somme;
            sv.appendChild(mkText(xx + wj / 2, y + HT + HB + 40, b.sous[j] || '', { "text-anchor":"middle", "font-size":String(P.sousFont), "font-weight":700, fill:"#374151" }));
            xx += wj;
          });
          y += 54;
        }
        y += HT + HB + 30;
      });
      y += 16;
    });
    const fauxCarte = { family:'X', total:0, visible:[], hidden:[] };
    window.__habit = { ...spec.habit, famille:'X', card:fauxCarte, noms:Object.fromEntries(Object.entries(spec.habit.noms).map(([a, b]) => [String(a), b])) };
    const fin = mkEl('g'); sv.appendChild(fin);
    drawEnqueteCalculs(fin, fauxCarte, { isPrint:true, modele:{ calculs:[], reponse:[{ i:0 }], verification:null, sansIndices:false, ligne:null }, sansTitre:true, boxY:y });
  }catch(e){ window.__habit = null; sv.remove(); return { erreur:String(e && e.message || e) }; }
  window.__habit = null;
  const bb = sv.getBBox();
  const textes = [...sv.querySelectorAll('text')].map(t => t.textContent).filter(t => t.trim());
  const out = { svg:sv.innerHTML, bb:[bb.x - 10, bb.y - 10, bb.width + 20, bb.height + 20], textes };
  sv.remove();
  return out;
};

/* Le corrigé « en équations » (08/10/2026, demande de Gwenaël, planche d'abord) : sans schéma.
   ① Je choisis l'inconnue (𝑥 : … ; et chaque autre quantité écrite avec 𝑥, lue dans le modèle de
   la correction de l'outil) ; ② J'écris l'équation ; ③ Je résous — les calculs du corrigé en
   lettre de l'outil (modèle de l'Enquête ; au Système, ceux du plan en lettres sysPlanS3) ;
   puis « Je réponds » et « Je vérifie », comme les autres corrigés. Page chargée en unknown=letter. */
window.__equation = function(spec){
  const NS = 'http://www.w3.org/2000/svg';
  const mkEl = (n, a = {}) => { const e = document.createElementNS(NS, n); for(const k in a) e.setAttribute(k, a[k]); return e; };
  const mkText = (x, y, t, a = {}) => { const e = mkEl('text', { x, y, ...a }); e.textContent = t; return e; };
  let card;
  if(spec.famille === 'X'){
    card = { family:'X', total:0, visible:[], hidden:[] };     // les défis du dos : pas de carte
  }else{
    const rng = makeRng(String(spec.graine));
    card = spec.famille === 'C' ? genInvestigate(rng) : spec.famille === 'N' ? genNumbered(rng) : genSystem(rng);
    const vals = (card._rel ? card._rel.hiddenValues : card.hidden).map(Number).slice().sort((a, b) => a - b);
    if(JSON.stringify(vals) !== JSON.stringify(spec.valeurs)) return { erreur:'graine ' + spec.graine + ' : ' + vals };
  }
  const lettreMath = c => String.fromCodePoint(0x1D44E + c.toLowerCase().charCodeAt(0) - 97);
  const h = { ...spec.habit, famille:spec.famille, card };
  h.noms = Object.fromEntries(Object.entries(h.noms).map(([k, v]) => [String(k), v]));
  if(h.lettres) h.lettres = Object.fromEntries(Object.entries(h.lettres).map(([k, v]) => [k, lettreMath(v)]));
  const X = '𝑥', N = v => formatRelationNumber(v);
  const P = enqueteProfil({ isPrint:true });
  const sv = mkEl('svg', { viewBox:'0 0 1600 4000', width:'1600', height:'4000' });
  document.body.appendChild(sv);
  let carteDessin = card;
  const blocs = [];      // [titre, lignes]
  let systemeOutil = null;          // Système : les morceaux du corrigé en équations de l'outil
  const blocsControle = [];         // d'autres lignes à contrôler
  let nControles = 0;
  const env = {};        // la valeur de chaque lettre, pour contrôler les équations écrites
  try{
    window.__habit = h;
    if(spec.famille === 'C'){
      const m = enqueteBarresModele(card);
      env[X] = Number(card._rel.hiddenValues[m.unit]);
      const mot = i => investigateColorWord(investigateColorInfo(card, i));
      const art = nom => { const a = (h.articles && h.articles[nom]) || nom; return a.charAt(0).toUpperCase() + a.slice(1); };
      /* chaque quantité, écrite avec 𝑥 : les cases de sa barre (une tache = 𝑥, un nombre = lui-même) ;
         une barre « complétée » (cases + ajout = k taches de la référence : je complète, indice
         composé « de moins que le triple ») s'écrit k × 𝑥 − ajout (livret 2, 15/10/2026) */
      let K = 0, A = 0, B = 0;
      const expr = r => {
        const aj = r.cells.filter(c => c.kind === 'ajout').reduce((s, c) => s + Number(c.v), 0);
        const cells = (aj > 0 || r.equiv) ? r.equiv : r.cells;
        const t = cells.filter(c => c.kind === 'tache');
        if(t.some(c => c.de !== m.unit)) throw new Error('équation : une barre ne s\'écrit pas avec la référence');
        const nb = cells.filter(c => c.kind === 'nombre').map(c => Number(c.v));
        const base = [t.length === 1 ? X : `${t.length} × ${X}`].concat(nb.map(N)).join(' + ');
        return { texte: aj > 0 ? `${base} − ${N(aj)}` : base, k:t.length, nb:nb.reduce((s, v) => s + v, 0), aj };
      };
      const vus = new Map();
      m.rows.forEach(r => { const nom = mot(r.i); if(!vus.has(nom)) vus.set(nom, { e:expr(r), n:0, ref:r.i === m.unit || mot(r.i) === mot(m.unit) }); vus.get(nom).n++; });
      vus.forEach(q => { K += q.n * q.e.k; A += q.n * q.e.aj; B += q.n * q.e.nb; });
      if(!h.inconnue) throw new Error('équation : pas de description de 𝑥');
      const choix = [`${X} : ${h.inconnue}`];
      vus.forEach((q, nom) => { if(!q.ref) choix.push(`${art(nom)} : ${q.e.texte}`); });
      blocs.push(['Je choisis l’inconnue', choix]);
      let eq, resous;
      const vis = card.visible.map(Number), V = vis.reduce((a, b) => a + b, 0);
      const lignes = m.calculs.filter(Boolean);
      if(m.mode === 'sansTotal'){
        const g = m.rows[1], k = g.cells.length;
        const rE = card._rel.relations.find(r => r.op === 'ADD' || r.op === 'SUB');
        eq = [`${k} × ${X} = ${X} + ${N(rE.k)}`];
        resous = lignes.map(l => enqueteLigneCalcul(l));
      }else{
        const termes = [...vus.values()].map(q => q.n === 1 ? q.e.texte : (q.e.texte === X ? `${q.n} × ${X}` : `${q.n} × (${q.e.texte})`));
        eq = [`${termes.concat(vis.map(N)).join(' + ')} = ${N(card.total)}`];
        const T = Number(card.total), Kx = `${K} × ${X}`;
        if(A > 0){
          /* « 4 × 𝑥 − 4 = 92 », « 4 × 𝑥 = 92 + 4 = 96 », puis la suite du corrigé de l'outil (à partir de « 𝑥 = 96 ÷ 4 ») */
          const i = lignes.findIndex(l => l.g === Kx);
          if(i < 0) throw new Error('équation : pas de ligne « ' + Kx + ' » dans le corrigé');
          const gauche = Kx + (B ? ` + ${N(B)}` : '');
          resous = [`${gauche} − ${N(A)} = ${N(T)}`, `${gauche} = ${N(T)} + ${N(A)} = ${N(T + A)}`].concat(lignes.slice(i + 1).map(l => enqueteLigneCalcul(l)));
          if(B) resous.splice(2, 0, `${Kx} = ${N(T + A)} − ${N(B)} = ${N(T + A - B)}`);
        }else if(V > 0){
          /* une quantité déjà connue : « 2 × 𝑥 + 2 = 20 − 4 = 16 », puis la suite */
          const l0 = lignes[0];
          resous = [`${l0.g} = ${N(T)} − ${vis.map(N).join(' − ')} = ${l0.d}`].concat(lignes.slice(1).map(l => enqueteLigneCalcul(l)));
        }else{
          resous = lignes.map(l => enqueteLigneCalcul(l));
        }
      }
      blocs.push(['J’écris l’équation', eq]);
      blocs.push(['Je résous', resous]);
    }else if(spec.famille === 'D'){
      const sit = card._sys, C = sit.colors;
      const L = k => investigateColorInitial(investigateColorByKey(k));
      C.forEach(k => { env[L(k)] = Number(sit.values[k]); });
      const leg = Object.entries(spec.habit.legende).map(([nom, quoi]) => `${h.lettres[nom]} : ${(spec.habit.legendeLettre && spec.habit.legendeLettre[nom]) ? 'la ' + spec.habit.legendeLettre[nom] : 'le prix d’' + quoi + ', en €'}`);
      blocs.push(['Je choisis les inconnues', leg]);
      /* ② et ③ (15/10/2026, choix de Gwenaël sur planche : « le mélange ») : les étapes du corrigé
         en équations de l'outil (lot M4-8, sysEquationsMorceaux) — le système avec l'accolade, puis
         les étapes aux titres du corrigé en schéma (« Je remplace le petit achat par son prix »,
         « Je retire »…) — sur le plan habillé (titres, ordre de l'énoncé) ; ① et la fin restent
         ceux du livret (la légende des lettres, « Je réponds », « Je vérifie »). */
      const plan = sit.plan.map(e => ({ ...e, barres:e.barres.map(b => ({ ...b })) }));
      const etapes = plan.filter(e => e.role !== 'verification').map(e => {
        const t = spec.habit.titres && spec.habit.titres[e.titre];
        return t ? { ...e, titre:t } : e;
      });
      if(spec.inverser){
        const p0 = etapes[0];
        if(p0.role !== 'plateaux' || p0.barres.length !== 2) throw new Error('inverser : pas deux plateaux');
        p0.barres.reverse();
        etapes.forEach(e => e.barres.forEach(b => { const m = /^(\d+) \+ (\d+)$/.exec(b.calcul || ''); if(m) b.calcul = `${m[2]} + ${m[1]}`; }));
      }
      carteDessin = { ...card, _sys:{ ...sit, plan:etapes } };
      h.card = carteDessin; window.__habit = h;
      const morceaux = sysEquationsMorceaux(etapes);
      if(!morceaux.length || morceaux[0].lignes.length < 2 || !morceaux[0].accolades.length) throw new Error('équation : le système de l’outil n’a pas au moins deux lignes');
      systemeOutil = morceaux;
      blocsControle.push(...morceaux.map(m => m.lignes));
      h.verifs = sit.plan.find(e => e.role === 'verification').lignes.slice();
      if(spec.inverser) h.verifs.reverse();
    }else if(spec.famille === 'N'){
      /* le tout et ses parties : les paquets de l'énoncé, puis les taches (k × 𝑥) */
      const vis = h.paquets || card.visible.map(Number), V = vis.reduce((a, b) => a + b, 0);
      const k = card.hidden.length, T = card.total, x = card.hidden[0];
      env[X] = Number(x);
      if(!h.inconnue) throw new Error('équation : pas de description de 𝑥');
      blocs.push(['Je choisis l’inconnue', [`${X} : ${h.inconnue}`]]);
      const kx = k === 1 ? X : `${k} × ${X}`;
      /* l'ordre de l'énoncé : « 5 minutes d'échauffement, puis 6 matchs » → 5 + 6 × 𝑥 (visiblesAvant) */
      blocs.push(['J’écris l’équation', h.equation ? h.equation.slice() : [k === 1 || h.visiblesAvant ? `${vis.join(' + ')} + ${kx} = ${T}` : `${kx} + ${vis.join(' + ')} = ${T}`]]);
      /* (06/12/2026, relecture) quand l'équation vient d'être regroupée (« 3 × 𝑥 + 5 = 23 », H9.1-H9.2),
         on retire ce 5 d'un coup : « 23 − 5 », pas « 23 − 3 − 2 » (clé moinsRegroupe de habillage.py) */
      const moins = h.moinsRegroupe ? String(V) : vis.join(' − ');
      const res = k === 1 ? [`${X} = ${T} − ${moins} = ${T - V}`]
        : [`${kx} = ${T} − ${moins} = ${T - V}`, `${X} = ${T - V} ÷ ${k} = ${x}`];
      blocs.push(['Je résous', res]);
    }else if(spec.famille === 'X'){
      spec.blocs.forEach(b => blocs.push(b));
      env[X] = Number(spec.x);
    }else{
      throw new Error('équation : famille ' + spec.famille + ' pas encore faite');
    }
    /* contrôle : chaque ligne écrite en nombres et en lettres (« 2 × 𝑥 = 47 − 5 = 42 ») doit être
       vraie avec les valeurs de la carte ; les phrases (« Les filles ont donc marqué … ») sont sautées */
    blocs.map(b => b[1]).concat(blocsControle).forEach(lignes => lignes.forEach(t => {
      let s = t.replace(/^[^=]*? : /, '');
      if(!s.includes('=') || /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(s)) return;
      Object.keys(env).forEach(l => { if(!Number.isFinite(env[l])) throw new Error('équation : pas de valeur pour ' + l); s = s.split(l).join('(' + env[l] + ')'); });
      s = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.');
      if(!/^[0-9+\-*\/(). =]+$/.test(s)) throw new Error('équation : ligne illisible « ' + t + ' »');
      const v = s.split('=').map(e => Function('return (' + e + ')')());
      if(v.some(a => Math.abs(a - v[0]) > 1e-9)) throw new Error('équation fausse : « ' + t + ' »');
      nControles++;
    }));
    /* les blocs : un titre numéroté (celui des corrigés), puis les lignes, au corps des calculs */
    let y = 40;
    blocs.forEach(([titre, lignes], i) => {
      const g = mkEl('g'); sv.appendChild(g);
      y += enqueteTitreEtape(g, P.boxX, y, i + 1, titre, P, P.boxW);
      const modele = { calculs:lignes.map(t => ({ g:'', d:'', phrase:t })), reponse:[], verification:null, sansIndices:true, ligne:null };
      y += drawEnqueteCalculs(g, carteDessin, { isPrint:true, modele, sansTitre:true, reponse:false, boxY:y }) + 18;
    });
    if(systemeOutil){
      /* les lignes au corps des calculs du livret (56), les titres de l'outil en brun (0,8 du corps),
         l'accolade dessinée comme celle de l'outil (drawSysCorrectionEquations) */
      /* trois inconnues (livret 2, H10) : les lignes resserrées, sinon le corrigé d'un quart de page tombe sous 4 pt */
      const E = (card._sys && card._sys.colors.length > 2) ? Object.assign({}, SYS_EQ, { pas:1.12, hTitre:1.15, ecartEtape:0.25 }) : SYS_EQ;
      const fs = P.calcFont, ft = Math.round(fs * E.titre), x0 = P.boxX;
      const ligne = (g, x, yy, t) => g.appendChild(mkText(x, yy + fs * 0.85, t, { 'text-anchor':'start', 'font-size':fs, 'font-weight':E.poidsEq, fill:E.encre }));
      const accolade = (g, yh, yb) => {
        const d = 0.3 * fs, xb = x0 + E.retrait + 0.3 * fs, ym = (yh + yb) / 2;
        g.appendChild(mkEl('path', { d:`M ${xb + d} ${yh} Q ${xb} ${yh} ${xb} ${yh + d} L ${xb} ${ym - d} Q ${xb} ${ym} ${xb - d * 0.8} ${ym} Q ${xb} ${ym} ${xb} ${ym + d} L ${xb} ${yb - d} Q ${xb} ${yb} ${xb + d} ${yb}`,
          fill:'none', stroke:E.encre, 'stroke-width':Math.max(3, fs * 0.08), 'stroke-linecap':'round', 'stroke-linejoin':'round' }));
      };
      const morceau = (g, m, avecTitre) => {
        if(avecTitre){ g.appendChild(mkText(x0, y + ft * 0.95, m.titre, { 'text-anchor':'start', 'font-size':ft, 'font-weight':E.poidsTitre, fill:E.couleurTitre })); y += ft * E.hTitre; }
        const y0 = y, acc = m.accolades || [];
        m.lignes.forEach((l, k) => { ligne(g, x0 + E.retrait + (acc.some(([a, z]) => k >= a && k <= z) ? E.accolade * fs : 0), y, l); y += fs * E.pas; });
        acc.forEach(([a, z]) => accolade(g, y0 + a * fs * E.pas, y0 + z * fs * E.pas + 1.15 * fs));
        y += fs * E.ecartEtape;
      };
      const g2 = mkEl('g'); sv.appendChild(g2);
      y += enqueteTitreEtape(g2, P.boxX, y, blocs.length + 1, 'J’écris le système', P, P.boxW);
      morceau(g2, systemeOutil[0], false);
      const g3 = mkEl('g'); sv.appendChild(g3);
      y += enqueteTitreEtape(g3, P.boxX, y, blocs.length + 2, 'Je résous', P, P.boxW);
      systemeOutil.slice(1).forEach(m => morceau(g3, m, true));
      y += 18 - fs * E.ecartEtape;
    }
    const fin = mkEl('g'); sv.appendChild(fin);
    drawEnqueteCalculs(fin, carteDessin, { isPrint:true, modele:{ calculs:[], reponse:[{ i:0 }], verification:spec.famille === 'C' ? enqueteBarresModele(card).verification : null,
      sansIndices:false, filtreIndices:null, ligne:null }, sansTitre:true, boxY:y });   /* « Je vérifie » : le total ET chaque indice (17/10/2026) */
  }catch(e){ window.__habit = null; sv.remove(); return { erreur:String(e && e.message || e) }; }
  window.__habit = null;
  /* (17/10/2026) le plancher d'écriture (render.py, PLANCHER) : dans quelques corrigés serrés, les plus petites
     écritures (les petits calculs du Système, les noms sous une accolade courte, le chiffre des titres)
     remontent à 4,5 pt sur le papier ; le reste du dessin ne bouge pas */
  if(spec.plancher) sv.querySelectorAll('text').forEach(t => { const f = parseFloat(t.getAttribute('font-size')); if(f < spec.plancher) t.setAttribute('font-size', String(spec.plancher)); });
  const bb = sv.getBBox();
  const textes = [...sv.querySelectorAll('text')].map(t => t.textContent).filter(t => t.trim());
  const noms = Object.values(h.noms).concat(Object.values(h.articles || {}));
  const nettoie = t => noms.reduce((s, n) => s.split(n).join(''), t);
  const reste = textes.filter(t => /tache|jeton|plateau|noire|verte|bleue|rouge|orange|violette/i.test(nettoie(t)) || /TOTAL/.test(t));
  const out = { svg:sv.innerHTML, bb:[bb.x - 10, bb.y - 10, bb.width + 20, bb.height + 20], textes, reste, blocs, controles:nControles };
  sv.remove();
  return out;
};
