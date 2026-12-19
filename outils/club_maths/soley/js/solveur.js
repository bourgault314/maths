"use strict";
/* =====================================================================
   Solèy — le solveur de difficulté, côté navigateur (atelier élève)

   PORTAGE de l'espace ÉCLAIRÉ de tests/soley/solveur-etalon.mjs (§5.13 de
   SOLEY.md) : même parcours, mêmes graines, mêmes grandeurs — la batterie
   node (tests/soley-atelier-eleve.test.mjs) vérifie qu'il rend EXACTEMENT les
   chiffres de l'étalon sur des niveaux du jeu. Aucune physique réécrite : il
   appelle simulate() du vrai moteur, d'où ses dépendances à la portée
   partagée de levels.js + engine.js (LV, cur, state, simulate).

   Il MODIFIE `cur` et `state.placed` pendant qu'il tourne : dans la page, il
   tourne donc dans un Worker (solveur-worker.js), qui a ses propres copies du
   moteur. Le repli sans Worker (atelier-eleve.js) remet tout en place.

   Deux ajouts à l'étalon, pour un téléphone :
   · un DÉLAI en plus du budget de nœuds (le premier atteint arrête tout, et
     le résultat le dit : R est alors un plancher, comme dans l'étalon) ;
   · un rappel de progression tous les 2 000 nœuds.

   L'échelle en mots d'élève suit le rapport d'audit pédagogique (§5.6) :
   Facile R < 100 · Moyen < 1 000 · Dur < 10 000 · Redoutable au-delà.
   ===================================================================== */
var SOLVEUR_ELEVE = (function(){

  var CRANS = [
    { mot: 'Facile',     max: 100,      comme: 'Les quatre quarts' },
    { mot: 'Moyen',      max: 1000,     comme: 'Zigzag dans le corail' },
    { mot: 'Dur',        max: 10000,    comme: 'Trois quarts' },
    { mot: 'Redoutable', max: Infinity, comme: 'Le grand réseau' }
  ];

  function rng(g){ var s=g>>>0; return function(){ s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296; }; }

  function casesLibres(L){
    var occ=new Set();
    L.suns.forEach(function(s){occ.add(s.x+","+s.y);});
    L.rocks.forEach(function(r){occ.add(r[0]+","+r[1]);});
    L.targets.forEach(function(t){occ.add(t.x+","+t.y);});
    L.fruits.forEach(function(f){occ.add(f[0]+","+f[1]);});
    (L.gates||[]).forEach(function(g){occ.add(g.x+","+g.y);});
    (L.fixed||[]).forEach(function(f){occ.add(f[1]+","+f[2]);});
    var out=[];
    for(var y=0;y<L.rows;y++) for(var x=0;x<L.cols;x++){ var k=x+","+y; if(!occ.has(k)) out.push(k); }
    return out;
  }

  function boite(L){
    var cles=[],defs=[],cnt=[],idx=[];
    L.tools.forEach(function(d,i){
      var k=JSON.stringify(d), j=cles.indexOf(k);
      if(j<0){ cles.push(k); defs.push(d); cnt.push(0); idx.push([]); j=cles.length-1; }
      cnt[j]++; idx[j].push(i);
    });
    return {defs:defs,cnt:cnt,idx:idx};
  }

  function accepte(d,dirs){ return d.t==='m' ? d.ins.some(function(x){return dirs.has(x);}) : dirs.has(d.in); }

  function casesEclairees(sim, libreSet, placees){
    var m=new Map();
    for(var i=0;i<sim.segs.length;i++){
      var s=sim.segs[i], dx=Math.sign(s.x2-s.x1), dy=Math.sign(s.y2-s.y1);
      if(!dx&&!dy) continue;
      var dir = dy<0?0:(dx>0?1:(dy>0?2:3)), fixe,a,b;
      if(dx){ fixe=Math.round(s.y1); a=Math.min(s.x1,s.x2); b=Math.max(s.x1,s.x2); }
      else  { fixe=Math.round(s.x1); a=Math.min(s.y1,s.y2); b=Math.max(s.y1,s.y2); }
      for(var t=Math.ceil(a-1e-9); t<=Math.floor(b+1e-9); t++){
        var k = dx ? (t+","+fixe) : (fixe+","+t);
        if(!libreSet.has(k)||placees.has(k)) continue;
        var st=m.get(k); if(!st){st=new Set();m.set(k,st);} st.add(dir);
      }
    }
    return m;
  }

  /* Contre-avis Codex (19/12) : (1) la fin d'un segment qui retombe, par arrondi, sur
     la pièce ELLE-MÊME ne prouve rien (un miroir se « retrouvait » et passait pour
     vivant) ; (2) enchaîner sur une pièce SCELLÉE est un vrai coup (elle était
     ignorée, et des victoires réelles étaient écartées). */
  function vivant(sim, ck, def, placees, fixes){
    if(def.t==='m') return true;
    var p=ck.split(","), px=+p[0], py=+p[1];
    for(var i=0;i<sim.segs.length;i++){
      var s=sim.segs[i];
      if(Math.round(s.x1)!==px||Math.round(s.y1)!==py) continue;
      if(s.targetIndex>=0) return true;
      if(Math.abs(s.x2-s.x1)+Math.abs(s.y2-s.y1)>=0.4) return true;
      /* (3, Codex 2e passe) la pièce au bout du rayon doit l'ACCEPTER dans ce sens :
         une pièce mal tournée n'enchaîne rien */
      var fin=Math.round(s.x2)+","+Math.round(s.y2), fl=sim.flows&&sim.flows[fin];
      var dxs=Math.sign(s.x2-s.x1), dys=Math.sign(s.y2-s.y1), dirS=dys<0?0:(dxs>0?1:(dys>0?2:3));
      if(fin!==ck&&(placees.has(fin)||(fixes&&fixes.has(fin)))
         &&fl&&fl.ins.some(function(e){return e.dir===dirS;})) return true;
    }
    return false;
  }

  function rangMoyen(drapeaux,seuil,tirages,graine){
    var E=drapeaux.length, ok=new Uint8Array(E), G=0;
    for(var i=0;i<E;i++) if(drapeaux[i]>=seuil){ ok[i]=1; G++; }
    if(!G) return null;
    var alea=rng(graine), somme=0;
    for(var t=0;t<tirages;t++){
      var ech=new Map(), rang=0;
      for(var p=0;p<E;p++){
        var r=p+Math.floor(alea()*(E-p));
        var vp=ech.has(p)?ech.get(p):p, vr=ech.has(r)?ech.get(r):r;
        ech.set(p,vr); ech.set(r,vp);
        rang++;
        if(ok[vr]) break;
      }
      somme+=rang;
    }
    return somme/tirages;
  }

  /* L'espace éclairé du niveau LV[i] — même code que l'étalon, sans la
     cartographie, avec délai et progression. */
  function espaceEclaire(i, opts){
    opts=opts||{};
    var budget=opts.budget||400000, delai=opts.delai||Infinity, progres=opts.progres||null;
    var debut=Date.now();
    cur=i;
    var L=LV[i];
    var libre=casesLibres(L), libreSet=new Set(libre);
    var fixes=new Set((L.fixed||[]).map(function(f){return f[1]+","+f[2];}));
    var iCase={}; libre.forEach(function(c,n){ iCase[c]=n; });
    var B=boite(L), restant=B.cnt.slice(), K=L.tools.length;
    var vus=new Set(), drapeaux=[], codes=[], placees=new Set();
    var profMin=Infinity, profTout=Infinity, debord=false, temps=false, dernier=0;

    state.placed={};
    function rec(depth, ckN, defN){
      if(drapeaux.length>=budget){ debord=true; return; }
      if(drapeaux.length-dernier>=2000){
        dernier=drapeaux.length;
        if(Date.now()-debut>delai){ debord=true; temps=true; return; }
        if(progres) progres(drapeaux.length, budget);
      }
      var sim=simulate();
      if(ckN&&/* une pose GAGNANTE n'est jamais écartée (Codex B1 : un rayon en trop dans une roche peut gagner) */ !sim.win&&!vivant(sim,ckN,defN,placees,fixes)) return;
      var d=0;
      if(sim.win){
        var tout = sim.fruits.size>=L.fruits.length;
        d = tout?2:1;
        if(depth<profMin) profMin=depth;
        if(tout&&depth<profTout) profTout=depth;
      }
      drapeaux.push(d);
      if(depth>=K) return;
      var lit=casesEclairees(sim,libreSet,placees);
      var cles=Array.from(lit.keys()).sort();
      for(var ci=0;ci<cles.length;ci++){
        var ck=cles[ci], dirs=lit.get(ck);
        for(var j=0;j<B.defs.length;j++){
          if(!restant[j]||!accepte(B.defs[j],dirs)) continue;
          var code=iCase[ck]*16+j, pos=0;
          while(pos<codes.length&&codes[pos]<code) pos++;
          codes.splice(pos,0,code);
          var nk=codes.join(",");
          if(vus.has(nk)){ codes.splice(pos,1); continue; }
          vus.add(nk);
          state.placed[ck]={def:B.defs[j],ti:B.idx[j][B.cnt[j]-restant[j]]};
          placees.add(ck); restant[j]--;
          rec(depth+1, ck, B.defs[j]);
          restant[j]++; placees.delete(ck); delete state.placed[ck]; codes.splice(pos,1);
          if(debord) return;
        }
      }
    }
    rec(0,null,null);
    state.placed={};

    var E=drapeaux.length,G=0,Gt=0;
    for(var z=0;z<E;z++){ if(drapeaux[z]>=1)G++; if(drapeaux[z]===2)Gt++; }
    var Rth=(E+1)/(G+1);
    return {
      E:E, G:G, Gtout:Gt, debord:debord, temps:temps,
      prof: profMin===Infinity?null:profMin,
      profTout: profTout===Infinity?null:profTout,
      R:rangMoyen(drapeaux,1,200,12345), Rtout:rangMoyen(drapeaux,2,200,999331),
      Rth:Rth,
      lambda: profMin===Infinity?null:Math.pow(Rth,1/Math.max(1,profMin)),
      ms: Date.now()-debut
    };
  }

  /* Le cran de difficulté. Sans victoire trouvée dans le budget (le solveur
     n'a pas trouvé ce que l'auteur a trouvé), le niveau est au moins
     Redoutable — R plancher, jamais plus bas. */
  function classer(m){
    if(!m) return null;
    if(m.R===null) return { cran:3, mot:CRANS[3].mot, comme:CRANS[3].comme, plancher:true };
    /* Rth (rang espéré exact) : la même grandeur que le verrou du jeu (contre-avis Codex 19/12) */
    var r=(m.Rth!=null)?m.Rth:m.R;
    for(var c=0;c<CRANS.length;c++) if(r<CRANS[c].max)
      return { cran:c, mot:CRANS[c].mot, comme:CRANS[c].comme, plancher:!!m.debord };
    return { cran:3, mot:CRANS[3].mot, comme:CRANS[3].comme, plancher:!!m.debord };
  }

  /* Les conseils du concepteur, en mots d'élève (audit §5.6). Ce ne sont pas
     des refus : l'élève reste libre de publier un niveau facile. */
  function conseils(m, niveau){
    var out=[];
    if(!m) return out;
    if(m.prof!==null && m.prof<=1) out.push('Ton niveau se gagne avec une seule pièce : ajoute un obstacle pour le corser.');
    else if(m.lambda!==null && m.lambda<3 && m.prof>=2) out.push('Tout est dicté : à chaque pièce, il n’y a presque qu’un seul endroit possible. Ouvre un second chemin !');
    if(niveau && niveau.fruits.length && m.G>0 && m.Gtout===m.G) out.push('Tes fruits se ramassent tout seuls : place-les là où il faut faire un détour.');
    return out;
  }

  /* Mesure complète d'un niveau au format du moteur : il prend une place à la
     fin de LV le temps du calcul, puis la rend. */
  function mesurer(niveau, opts){
    var i=LV.length;
    LV.push(niveau);
    var m;
    try { m=espaceEclaire(i, opts); }
    finally { LV.splice(i,1); }
    m.difficulte=classer(m);
    m.conseils=conseils(m, niveau);
    return m;
  }

  return { CRANS:CRANS, espaceEclaire:espaceEclaire, mesurer:mesurer, classer:classer, conseils:conseils };
})();
