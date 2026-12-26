"use strict";
function fracHTML(t){
  const m=t.match(/^(\d+)\/(\d+)$/);
  if(m)return `<span class="frac"><span class="fn">${m[1]}</span><span class="fd">${m[2]}</span></span>`;
  return `<span class="op">${t}</span>`;
}
/* Scènes en rayons : le calcul dessiné avec les pièces du jeu */
const HW=f=>Math.max(3.5,Math.min(34,20*f[0]/f[1]));
const pf=t=>{const m=t.match(/^(\d+)\/(\d+)$/);return m?[+m[1],+m[2]]:(/^\d+$/.test(t)?[+t,1]:null);};
function sBeam(x1,y1,x2,y2,f,op){
  const c=fcol(f);
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${HW(f)}" stroke-linecap="round" opacity="${op||1}" style="filter:drop-shadow(0 0 4px ${c})"/>`;
}
function sLbl(x,y,txt,col,fs){return `<text x="${x}" y="${y}" class="slbl" style="font-size:${fs||17}px" fill="${col||'#ffdf8e'}">${txt}</text>`;}
function sTile(x,y,lab){
  return `<rect x="${x-19}" y="${y-19}" width="38" height="38" rx="9" fill="#223a63" stroke="#7fb0ff55" stroke-width="2"/>`+
    `<circle cx="${x}" cy="${y}" r="14" fill="#101a33"/>`+
    `<text x="${x}" y="${y+5}" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">${lab}</text>`;
}
function sSun(x,y,v){
  let s='';
  for(let a=0;a<8;a++){const th=a*Math.PI/4;
    s+=`<line x1="${x+Math.cos(th)*13}" y1="${y+Math.sin(th)*13}" x2="${x+Math.cos(th)*18}" y2="${y+Math.sin(th)*18}" stroke="#ffc94d" stroke-width="3" stroke-linecap="round"/>`;}
  s+=`<circle cx="${x}" cy="${y}" r="11" fill="#ffc94d"/>`;
  if(v&&v[0]>1)s+=`<circle cx="${x+10}" cy="${y-10}" r="8" fill="#fff3c4" stroke="#d99a2b" stroke-width="2"/>`+
    `<text x="${x+10}" y="${y-6}" text-anchor="middle" font-size="11" font-weight="900" fill="#7a4a12">${v[0]}</text>`;
  return s;
}
function sceneMerge(a,b,res){
  const H=112, cy=40, px=176;
  let s='';
  s+=sBeam(16,cy,px-21,cy,a);
  s+=sLbl(90,cy-HW(a)/2-8,fstr(a),fcol(a));
  s+=sBeam(px,H-6,px,cy+21,b);
  s+=sLbl(px+32,H-14,fstr(b),fcol(b));
  s+=sBeam(px+21,cy,330,cy,res);
  s+=sLbl(266,cy-HW(res)/2-8,fstr(res),fcol(res));
  s+=sTile(px,cy,'+');
  return {h:H,svg:s};
}
/* Division en arbre : on voit le rayon se séparer réellement en n rayons complets,
   et si on redivise, chaque branche se sépare à son tour (2 → 4 rayons). */
function sceneDivTree(a,ns){
  const f1=fdiv(a,ns[0]);
  let H,cy,ys1;
  if(ns.length===1){
    if(ns[0]===2){H=112;cy=56;ys1=[32,80];}
    else{H=140;cy=70;ys1=[26,70,114];}
  }else{
    H=136;cy=68;
    ys1=ns[0]===2?[36,100]:[26,68,110];
  }
  let s='',x0=16;
  if(a[1]===1){s+=sSun(26,cy,a);x0=40;}
  const p1=100;
  s+=sBeam(x0,cy,p1-17,cy,a);
  s+=sLbl((x0+p1-17)/2,cy-HW(a)/2-9,fstr(a),fcol(a));
  if(ns.length===1){
    ys1.forEach(y=>{s+=sBeam(p1+15,cy,294,y,f1);});
    ys1.forEach(y=>{s+=sLbl(316,y+6,fstr(f1),fcol(f1),16);});
  }else{
    const f2=fdiv(f1,ns[1]),p2=222;
    ys1.forEach(y1=>{
      s+=sBeam(p1+15,cy,p2-17,y1,f1);
      s+=sLbl(164,y1<cy?y1-6:y1+22,fstr(f1),fcol(f1),15);
    });
    const off=ns[1]===2?[-15,15]:[-22,0,22];
    ys1.forEach(y1=>{
      off.forEach(o=>{s+=sBeam(p2+15,y1,294,y1+o,f2);});
    });
    ys1.forEach(y1=>{
      off.forEach(o=>{s+=sLbl(316,y1+o+5,fstr(f2),fcol(f2),15);});
      s+=sTile(p2,y1,'÷'+ns[1]);
    });
  }
  s+=sTile(p1,cy,'÷'+ns[0]);
  return {h:H,svg:s};
}
function sceneMul(a,n){
  const H=96,cy=48,px=150,res=fmul(a,n);
  let s='',x0=16;
  if(a[1]===1){s+=sSun(26,cy,a);x0=40;}
  s+=sBeam(x0,cy,px-19,cy,a);
  s+=sLbl((x0+px-19)/2,cy-HW(a)/2-9,fstr(a),fcol(a));
  s+=sBeam(px+19,cy,330,cy,res);
  s+=sLbl(258,cy-HW(res)/2-9,fstr(res),fcol(res));
  s+=sTile(px,cy,'×'+n);
  return {h:H,svg:s};
}
function sceneEq(a,btxt,bf,cmp){
  const H=88, y1=24, y2=62, f2=bf||a;
  let s='';
  s+=sLbl(38,y1+6,fstr(a),fcol(a));
  s+=sBeam(76,y1,324,y1,a);
  s+=sLbl(38,y2+6,btxt,fcol(f2));
  s+=sBeam(76,y2,324,y2,f2);
  s+=`<text x="12" y="${(y1+y2)/2+6}" class="slbl" fill="#ffeeda" text-anchor="start">${cmp}</text>`;
  return {h:H,svg:s};
}
function sceneFor(line){
  if(!line.includes(' = ')&&line.includes(' < ')){
    const [l,r]=line.split(' < ').map(t=>t.trim());
    return sceneEq(pf(l),r,pf(r),'<');
  }
  const parts=line.split(' = ');
  const lhs=parts[0].split(' ').filter(Boolean);
  const last=parts[parts.length-1].trim();
  const res=pf(last)||pf(lhs[0]);
  if(lhs.length===1)return sceneEq(pf(lhs[0]),last,pf(last),'=');
  if(lhs[1]==='+')return sceneMerge(pf(lhs[0]),pf(lhs[2]),res);
  const ops=[];
  for(let i=1;i<lhs.length;i+=2)ops.push({op:lhs[i],n:+lhs[i+1]});
  if(ops.every(o=>o.op==='÷'))return sceneDivTree(pf(lhs[0]),ops.map(o=>o.n));
  return sceneMul(pf(lhs[0]),ops[0].n);
}
/* Une chaîne d'égalités se coupe proprement AVANT un « = » (retour de Gwenael,
   14/08) : chaque membre est un segment insécable, jamais de saut de ligne au
   milieu d'une somme. */
function eqHTML(line){
  let h='';
  line.split(' = ').forEach((expr,k)=>{
    let seg=k?fracHTML('='):'';
    expr.split(' ').filter(Boolean).forEach(t=>{seg+=fracHTML(t);});
    h+=`<span class="heqseg">${seg}</span>`;
  });
  return h;
}
/* L'égalité « on multiplie en haut ET en bas » (Gwenael, 18/12/2026 : « on pourrait
   mettre le ×2, ×2, les multiplications ») : 1/2 = 2/4 avec une flèche ×2 qui va du
   numérateur au numérateur, et une autre du dénominateur au dénominateur.
   m = {de:'1/2', vers:'2/4', par:2}. */
function multHTML(m){
  const fl=(bas)=>`<svg class="cmultfl" viewBox="0 0 120 34" aria-hidden="true">`+
    `<path d="${bas?'M18 1Q60 27 102 1M102 1l-9 1M102 1l-2.5 8.5':'M18 29Q60 3 102 29M102 29l-9-1M102 29l-2.5-8.5'}"/>`+
    `<text x="60" y="${bas?32:11}">×${m.par}</text></svg>`;
  /* `seulHaut` (cours « loupe », 18/12) : multiplier une part par un entier ne touche
     QUE le nombre du haut. Même dessin que l'égalité ci-dessus, pour que l'élève voie
     la différence : la flèche ×2 en haut, et en bas un trait plat « ne change pas ».
     Les deux fractions ne sont pas égales : pas de « = » entre elles. */
  if(m.seulHaut){
    const plat=`<svg class="cmultfl" viewBox="0 0 120 34" aria-hidden="true">`+
      `<path class="cmultplat" d="M24 9H96"/><text x="60" y="30">ne change pas</text></svg>`;
    return `<div class="cmult cligne" role="img" aria-label="${m.de} × ${m.par} = ${m.vers} : on multiplie seulement le numérateur par ${m.par}, le dénominateur ne change pas">`+
      `${fl(false)}<div class="heq cmulteq">${fracHTML(m.de)}${fracHTML(m.vers)}</div>${plat}</div>`;
  }
  return `<div class="cmult cligne" role="img" aria-label="${m.de} = ${m.vers} : on multiplie le numérateur et le dénominateur par ${m.par}">`+
    `${fl(false)}<div class="heq cmulteq">${fracHTML(m.de)}<span class="op">=</span>${fracHTML(m.vers)}</div>${fl(true)}</div>`;
}
/* Règle R5 (14/08) : les fractions citées dans une phrase s'écrivent empilées,
   en petit, dans le texte — jamais en slash dans un cours. */
/* Typographie française : espace fine insécable autour des guillemets et avant
   les ponctuations doubles — plus de « » orphelin en début de ligne (14/08). */
function typo(t){
  return t.replace(/«\s/g,'«\u202F').replace(/\s»/g,'\u202F»')
    .replace(/\s([;:!?])/g,'\u202F$1');
}
function texteMath(t){
  return typo(t).replace(/(\d+)\/(\d+)/g,
    '<span class="frac fracin"><span class="fn">$1</span><span class="fd">$2</span></span>');
}
function calcLineHTML(line){
  const sc=sceneFor(line);
  return `<div class="hline"><svg class="hsvg" viewBox="0 0 340 ${sc.h}">${sc.svg}</svg><div class="heq">${eqHTML(line)}</div></div>`;
}

/* ===== Points de cours (chantier « Comprendre », lot 1) =====
   Scène « cascade de partage » (règle R2) : l'arbre COMPLET du partage — soleil,
   rayon entier, chaque étage de prismes, TOUS les rayons terminaux — bâti sur les
   primitives existantes (sSun/sBeam/sLbl/sTile), épaisseurs et couleurs réelles.
   L'animation est entièrement portée par des délais CSS (--win-*) : aucune
   minuterie à nettoyer, « Revoir » reconstruit simplement le panneau. */
const cFade=(t0,inner)=>`<g class="cfade" style="--win-delay:${t0}s">${inner}</g>`;
/* Scène des cours à DEUX REGISTRES synchronisés (RETOUCHE-PONT-v8, 14/08) :
   zone haute = le vécu du jeu (cascade de rayons, vraies épaisseurs et couleurs),
   zone basse = la forme de l'école (mur de bandes collées) ; la phrase-pont nomme
   la différence d'axe (rayon plus FIN / morceau plus COURT). Les deux zones
   grandissent ENSEMBLE, étape par étape, au rythme du texte — à chaque instant,
   l'image montre ce que la phrase dit. Aucun morphing, aucun fondu. */
function cEtiq(x,y,f,fs){
  if(f[1]===1)return sLbl(x,y,fstr(f),fcol(f),fs);
  const c=fcol(f), k=fs||15, fpx=Math.round(k*.9);
  const demi=(String(f[0]).length>1||String(f[1]).length>1)?11:7;
  const yb=(y-k*.25).toFixed(1);
  return `<g>`+
    sLbl(x,y-Math.round(k*.5),String(f[0]),c,fpx)+
    `<line x1="${x-demi}" y1="${yb}" x2="${x+demi}" y2="${yb}" stroke="#101a33" stroke-width="4.5"/>`+
    `<line x1="${x-demi+1}" y1="${yb}" x2="${x+demi-1}" y2="${yb}" stroke="${c}" stroke-width="2"/>`+
    sLbl(x,y+Math.round(k*.72),String(f[1]),c,fpx)+
  `</g>`;
}
/* `fs` (lot A, 16/08) : les murs du cours « recouper » descendent jusqu'aux
   douzièmes — douze cases de 25 px, où « 12 » écrit en 15 px touche ses voisines.
   Sans argument, la taille ne bouge pas : les cours existants sont inchangés. */
function bandeLbl(cx,y,f,fs){
  if(f[1]===1)return `<text x="${cx}" y="${y+29}" text-anchor="middle" font-size="21" font-weight="900" fill="#101a33">${f[0]}</text>`;
  const k=fs||15, b=Math.round(k*.55);
  /* une petite fraction (fs < 15, dixièmes, douzièmes) se centre en HAUTEUR dans sa
     case de 44 px (Gwenael, 18/12 : « centre-les mieux dans leur case ») ; à 15 px
     le décalage vaut 0 : les cours existants ne bougent pas */
  y+=Math.round(22.5-1.51*k);
  return `<text x="${cx}" y="${y+Math.round(k*1.27)}" text-anchor="middle" font-size="${k}" font-weight="900" fill="#101a33">${f[0]}</text>`+
    `<line x1="${cx-b}" y1="${y+Math.round(k*1.53)}" x2="${cx+b}" y2="${y+Math.round(k*1.53)}" stroke="#101a33" stroke-width="2"/>`+
    `<text x="${cx}" y="${y+Math.round(k*2.47)}" text-anchor="middle" font-size="${k}" font-weight="900" fill="#101a33">${f[1]}</text>`;
}
function sceneCours(sc,tE){
  /* v9 (RETOUCHE-ZOOM-v9) : cascade VERTICALE — soleil en haut, le rayon descend,
     et chaque rayon terminal arrive juste au-dessus de SA case de la dernière
     rangée : largeur des rayons et longueur des cases vivent sur le MÊME axe,
     le mur se lit comme un ZOOM sur les rayons. Une seule image, deux registres. */
  const X0=20, W=300, hB=44, cxS=170;
  const divs=sc.divs, deux=divs.length===2, n1=divs[0];
  const etages=[[1,1]];
  let d=1;
  sc.divs.forEach(n=>{d*=n;etages.push([1,d]);});
  const nT=d, wT=W/nT;
  const cx=i=>X0+i*wT+wT/2; /* centre de la case i de la dernière rangée */
  const yTerm=deux?190:150, murTop=yTerm+12;
  const H=murTop+etages.length*hB+8;
  const f1=fdiv([1,1],n1);
  /* Les pointillés de zoom ont été retirés le 14/08 : l'alignement de chaque rayon
     terminal au-dessus de SA case dit déjà l'agrandissement (SOLEY.md §6). */
  let g1='';
  g1+=sSun(cxS,24,[1,1]);
  g1+=sBeam(cxS,40,cxS,deux?57:63,[1,1]);
  g1+=sLbl(cxS+26,56,'1',fcol([1,1]));
  let rayons='';
  if(!deux){
    for(let i=0;i<n1;i++){
      g1+=`<g data-rayon="terminal">${sBeam(cxS,80,cx(i),yTerm,f1)}</g>`;
    }
    g1+=sTile(cxS,80,'÷'+n1);
    /* l'étiquette se pose À CÔTÉ du rayon, jamais dessus */
    for(let i=0;i<n1;i++)g1+=cEtiq(cx(i)+(cx(i)<cxS?-15:15),136,f1,15);
    rayons=cFade(tE(0),g1);
  }else{
    const n2=divs[1], f2=fdiv(f1,n2);
    const gx=[];
    for(let j=0;j<n1;j++){
      let sx=0;
      for(let i=0;i<n2;i++)sx+=cx(j*n2+i);
      gx.push(sx/n2);
    }
    gx.forEach(x=>{g1+=sBeam(cxS,74,x,128,f1);});
    g1+=sTile(cxS,74,'÷'+n1);
    gx.forEach(x=>{g1+=cEtiq(Math.round((cxS+x)/2+(x<cxS?-16:16)),98,f1,15);});
    let g2='';
    gx.forEach((x,j)=>{
      for(let i=0;i<n2;i++){
        g2+=`<g data-rayon="terminal">${sBeam(x,128,cx(j*n2+i),yTerm,f2)}</g>`;
      }
    });
    gx.forEach(x=>{g2+=sTile(x,128,'÷'+n2);});
    for(let i=0;i<nT;i++){const sx=gx[Math.floor(i/n2)];
      g2+=cEtiq(cx(i)+(cx(i)<sx?-15:15),172,f2,14);}
    rayons=cFade(tE(0),g1)+cFade(tE(1),g2);
  }
  /* le mur de bandes collées, juste sous les rayons terminaux ; chaque étage
     apparaît EN MÊME TEMPS que l'étape de la cascade qui lui correspond */
  let mur='';
  etages.forEach((f,k)=>{
    const y=murTop+k*hB, n=f[1], w=W/n, dernier=k===etages.length-1;
    let e='';
    for(let i=0;i<n;i++){
      e+=`<rect x="${(X0+i*w).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${hB}" fill="${fcol(f)}"${dernier&&f[1]>1?' data-terminal="1"':''}/>`;
    }
    for(let i=1;i<n;i++){
      e+=`<line x1="${(X0+i*w).toFixed(1)}" y1="${y}" x2="${(X0+i*w).toFixed(1)}" y2="${y+hB}" stroke="#10182e" stroke-width="1.6" stroke-dasharray="4 5" opacity=".55"/>`;
    }
    for(let i=0;i<n;i++){
      e+=bandeLbl(X0+i*w+w/2,y,f);
    }
    e+=`<rect x="${X0}" y="${y}" width="${W}" height="${hB}" fill="none" stroke="#101a33" stroke-width="2.5"/>`;
    mur+=cFade(tE(Math.max(0,k-1)),e);
  });
  return {svg:rayons+mur,h:H};
}
/* Scène « murs » (lot A, 08/2026) — le BILAN du recoupage, en bandes SEULES.
   Décision de Gwenael (16/08) : « on monte les huitièmes tout coupés, les neuvièmes
   tout coupés, les douzièmes tout coupés ». Pas de rayons ici — le rayon sert à
   jouer, la bande sert à comprendre ; et la cascade de rayons de sceneCours ne sait
   de toute façon dessiner que deux étages, jamais trois coupes.
   DEUX RÈGLES, toutes deux nées de ses relectures sur captures :
   1. dans un mur, une ligne est TOUJOURS un découpage de celle qui la surplombe —
      sinon l'œil fait naître les neuvièmes des huitièmes ;
   2. chaque mur est suivi de SES explications, jamais tous les murs puis tous les
      textes — `construireCours` alterne image et phrases (champ `etapes` du mur :
      combien d'étapes de la liste le suivent).
   `sceneMur` dessine UN mur : une liste de bandes, chacune de dénominateur n
   occupant toute la largeur, coupée en n parts égales. */
function sceneMur(bandes){
  const X0=20, W=300, hB=44;
  let y=6, svg='';
  bandes.forEach(f=>{
    const n=f[1], w=W/n;
    let e='';
    for(let i=0;i<n;i++){
      e+=`<rect class="bande" x="${(X0+i*w).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${hB}" fill="${fcol(f)}"/>`;
    }
    for(let i=1;i<n;i++){
      e+=`<line x1="${(X0+i*w).toFixed(1)}" y1="${y}" x2="${(X0+i*w).toFixed(1)}" y2="${y+hB}" stroke="#10182e" stroke-width="1.6" stroke-dasharray="4 5" opacity=".55"/>`;
    }
    /* l'étiquette rétrécit avec sa case : à douze parts, « 12 » en 15 px déborde */
    const fs=n>=10?11:(n>=8?13:15);
    for(let i=0;i<n;i++)e+=bandeLbl(X0+i*w+w/2,y,f,fs);
    e+=`<rect x="${X0}" y="${y}" width="${W}" height="${hB}" fill="none" stroke="#101a33" stroke-width="2.5"/>`;
    svg+=cFade(0,e);
    y+=hB;
  });
  return {svg:svg,h:y+6};
}
/* LA PALISSADE (lot P, 16/08) — UN SEUL DESSIN pour le jeu ET pour le cours.
   Demande de Gwenael : « autant dessiner celle du jeu, un peu plus jolie, et comme
   ça elle est mieux dessinée dans le jeu et mieux dessinée aussi dans le cours ».
   Elle vit ICI, dans engine.js, parce que render.js se charge après : le jeu peut
   l'appeler, l'inverse serait faux.

   Elle est construite comme une vraie clôture, et c'est ce qui manquait aux trois
   premiers jets (défauts trouvés par Gwenael en zoomant sur une capture) :
     · UN POTEAU à chaque angle et à chaque bout — sans lui, le bois tournait tout
       seul et le premier piquet venait s'écraser dans le coude ;
     · les piquets ENTRE les poteaux, répartis à égale distance, jamais dessus ;
     · le fil du bois suit EXACTEMENT le même chemin que la planche (même `path`,
       trait plus fin) — un premier jet le décalait vers le bas, ce qui était juste
       sur les côtés horizontaux et faux dès que le bois tournait.
   Repère : la case de 100 unités du plateau (CS), pour que le jeu l'utilise telle
   quelle. `porte` = le côté ouvert (0 N, 1 E, 2 S, 3 O). */
function palissadeSVG(porte){
  if(porte===undefined)return '';
  const BOIS='#8a6b4a', SOMBRE='#3b2a17', PIQ='#6b4d2e', CLAIR='#b08a60';
  const M=45.5, C=50, PAS=24;
  const coins=[[C-M,C-M],[C+M,C-M],[C+M,C+M],[C-M,C+M]];   /* NO NE SE SO */
  /* le parcours suit les TROIS côtés fermés d'un bout à l'autre : on part du coin
     qui suit l'ouverture et on tourne. Côté c = coins[c] → coins[c+1]. */
  const pts=[coins[(porte+1)%4],coins[(porte+2)%4],coins[(porte+3)%4],coins[porte]];
  const d='M'+pts.map(q=>q.join(' ')).join(' L');
  let s='';
  s+=`<path d="${d}" fill="none" stroke="${SOMBRE}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/>`;
  s+=`<path d="${d}" fill="none" stroke="${BOIS}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>`;
  s+=`<path d="${d}" fill="none" stroke="${CLAIR}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" opacity=".45"/>`;
  for(let k=0;k<pts.length-1;k++){
    const [x1,y1]=pts[k], [x2,y2]=pts[k+1];
    const L=Math.hypot(x2-x1,y2-y1), ux=(x2-x1)/L, uy=(y2-y1)/L;
    const n=Math.max(1,Math.round(L/PAS)-1);
    for(let i=1;i<=n;i++){
      const t=L*i/(n+1), px=x1+ux*t, py=y1+uy*t;
      s+=`<line x1="${(px-uy*6.2).toFixed(2)}" y1="${(py+ux*6.2).toFixed(2)}" x2="${(px+uy*6.2).toFixed(2)}" y2="${(py-ux*6.2).toFixed(2)}" stroke="${PIQ}" stroke-width="3.2" stroke-linecap="round"/>`;
    }
  }
  pts.forEach(([px,py])=>{
    s+=`<rect x="${px-6.6}" y="${py-6.6}" width="13.2" height="13.2" rx="3.8" fill="${BOIS}" stroke="${SOMBRE}" stroke-width="2.5"/>`+
       `<circle cx="${px}" cy="${py}" r="2.2" fill="${PIQ}"/>`;
  });
  return s;
}
/* Scène « parts » (lot E, 08/2026) — des bandes de MÊME longueur, découpées
   différemment, dont on remplit le début. C'est le support historique du projet — la
   bande de fractions — utilisé pour ce qu'il montre le mieux : la COMPARAISON DE
   LONGUEURS. Deux cours des pitons s'en servent, et ils disent l'inverse l'un de
   l'autre avec la même image :
     · l'équivalence — 1/2, 2/4 et 3/6 remplissent EXACTEMENT la même longueur ;
     · la comparaison — 1/2, 1/3 et 1/4 en remplissent de moins en moins.
   `sc.parts` = une liste de lignes {f, n} : la bande est coupée en f[1] parts, les
   n premières sont peintes, les autres restent en pâle. L'étiquette de droite dit
   la part obtenue — c'est la seule écriture de la scène, le reste se lit à l'œil. */
/* Scène « echelle » (lot 2b, spec-pedagogie-lot2 §A0) : des bandes posées bout à bout
   sur une échelle COMMUNE — la largeur utile W vaut `unites` rayons entiers — et,
   dessous, une vraie droite graduée de même origine et de même unité. C'est la seule
   scène qui sait dessiner une longueur plus grande que 1 (3/2, un soleil de 2) ou une
   graduation (0 %, 25 %…). `lignes` = [{cases:[[n,d] | {f:[n,d],txt}], pales}] ;
   les `pales` DERNIÈRES cases d'une ligne restent en pâle. */
function sceneEchelle(sc,tE){
  const E=sc.echelle, X0=20, W=300, hB=44, U=E.unites||1, px=f=>W*f[0]/f[1]/U;
  let y=6, svg='';
  E.lignes.forEach((L,k)=>{
    const cs=L.cases.map(c=>Array.isArray(c)?{f:c}:c), pales=L.pales||0;
    let x=X0, e='', peint=X0;
    cs.forEach((c,i)=>{
      const w=px(c.f), pale=i>=cs.length-pales;
      e+=`<rect class="bande" x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${hB}" fill="${fcol(c.f)}"${pale?' opacity=".2"':''}/>`;
      /* séparation : sombre entre parts peintes ; CLAIRE dès qu'elle touche une part pâle
         (contre-avis Codex 19/12 : un trait sombre sur le pâle ne se voyait pas) */
      if(i>0)e+=pale
        ?`<line x1="${x.toFixed(1)}" y1="${y+3}" x2="${x.toFixed(1)}" y2="${y+hB-3}" stroke="#e9e4ff" stroke-width="2" stroke-dasharray="5 4" opacity=".7"/>`
        :`<line x1="${x.toFixed(1)}" y1="${y}" x2="${x.toFixed(1)}" y2="${y+hB}" stroke="#10182e" stroke-width="1.6" stroke-dasharray="4 5" opacity=".55"/>`;
      if(!pale){
        if(c.txt)e+=`<text x="${(x+w/2).toFixed(1)}" y="${y+28}" text-anchor="middle" font-size="${w<40?11:14}" font-weight="900" fill="#101a33">${c.txt}</text>`;
        else e+=bandeLbl(x+w/2,y,red(c.f),w<30?11:(w<45?13:15));
        peint=x+w;
      }
      x+=w;
    });
    e+=`<rect x="${X0}" y="${y}" width="${(peint-X0).toFixed(1)}" height="${hB}" fill="none" stroke="#101a33" stroke-width="3"/>`;
    if(x>peint+0.5)e+=`<rect x="${peint.toFixed(1)}" y="${y+1}" width="${(x-peint).toFixed(1)}" height="${hB-2}" fill="none" stroke="#e9e4ff" stroke-width="1.6" opacity=".5"/>`;
    svg+=cFade(tE(Math.min(k,3)),e);
    y+=hB;
  });
  const G=E.graduation;
  if(G){
    y+=10;
    let g=`<line x1="${X0}" y1="${y}" x2="${X0+W+8}" y2="${y}" stroke="#e9e4ff" stroke-width="2.4"/>`+
      `<path d="M${X0+W+8} ${y-5} L${X0+W+16} ${y} L${X0+W+8} ${y+5} Z" fill="#e9e4ff"/>`;
    /* bornée : une graduation de plus de 48 traits n'a rien à faire dans un cours */
    const n=Math.min(48,Math.round(U*G.pas[1]/G.pas[0]));
    for(let i=0;i<=n;i++){
      const v=[i*G.pas[0],G.pas[1]], xx=X0+px(v), entier=(i*G.pas[0])%G.pas[1]===0;
      g+=`<line class="grad" data-v="${i*G.pas[0]}/${G.pas[1]}" x1="${xx.toFixed(1)}" y1="${y-(entier?9:5)}" x2="${xx.toFixed(1)}" y2="${y+(entier?9:5)}" stroke="#e9e4ff" stroke-width="${entier?2.4:1.6}"/>`;
    }
    Object.entries(G.etiquettes||{}).forEach(([k,t])=>{
      const q=k.split('/'), xx=X0+px([+q[0],+(q[1]||1)]);
      /* règle R5 : une fraction s'écrit empilée, même sous la graduation */
      const fr=/^(\d+)\/(\d+)$/.exec(t);
      if(fr){
        g+=`<g class="gradfrac"><text x="${xx.toFixed(1)}" y="${y+24}" text-anchor="middle" font-size="14" font-weight="800" fill="#e9e4ff">${fr[1]}</text>`+
          `<line x1="${(xx-7).toFixed(1)}" y1="${y+28}" x2="${(xx+7).toFixed(1)}" y2="${y+28}" stroke="#e9e4ff" stroke-width="2"/>`+
          `<text x="${xx.toFixed(1)}" y="${y+42}" text-anchor="middle" font-size="14" font-weight="800" fill="#e9e4ff">${fr[2]}</text></g>`;
        return;
      }
      /* marges aux DEUX bouts : le texte, centré sur son trait, ne sort jamais du cadre
         (largeur estimée à 9,5 unités par caractère, police 16 grasse) */
      const demi=t.length*4.75, cx=Math.min(Math.max(xx,4+demi),340-demi);
      g+=`<text x="${cx.toFixed(1)}" y="${y+28}" text-anchor="middle" font-size="16" font-weight="800" fill="#e9e4ff">${t}</text>`;
    });
    svg+=cFade(tE(3),g);
    y+=Object.values(G.etiquettes||{}).some(t=>/^\d+\/\d+$/.test(t))?48:34;
  }
  return {svg:svg,h:y+4};
}
/* Scène « droites » (23/12/2026, demande de Gwenael : « passe par deux droites graduées
   parallèles ») : les fractions en haut, les écritures à virgule en bas, même origine et
   même unité. Un pointillé vertical relie les deux écritures d'un même nombre.
   `sc.droites` = {reperes:[{f:[n,d],dec:'0,5'}]} ; en haut 0, 1 et les fractions de
   `reperes`, en bas les dixièmes. Les centièmes ne sont PAS gradués (3 px le trait sur un
   téléphone) : 0,25 se lit au milieu de 0,2 et 0,3. */
function sceneDroites(sc,tE){
  const X0=24, W=290, yF=62, yD=128, px=v=>X0+W*v, C='#e9e4ff';
  const txt=(x,y,t,fs,col)=>`<text x="${x.toFixed(1)}" y="${y}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${col}">${t}</text>`;
  const axe=y=>`<line x1="${X0}" y1="${y}" x2="${X0+W+8}" y2="${y}" stroke="${C}" stroke-width="2.4"/>`+
    `<path d="M${X0+W+8} ${y-5} L${X0+W+16} ${y} L${X0+W+8} ${y+5} Z" fill="${C}"/>`;
  const trait=(cl,n,d,y)=>{const x=px(n/d), e=n%d===0;
    return `<line class="${cl}" data-v="${n}/${d}" x1="${x.toFixed(1)}" y1="${y-(e?9:6)}" x2="${x.toFixed(1)}" y2="${y+(e?9:6)}" stroke="${C}" stroke-width="${e?2.4:1.6}"/>`;};
  const R=sc.droites.reperes;
  let liens='', haut=axe(yF), bas=axe(yD);
  [0,1].forEach(v=>{haut+=trait('gradf',v,1,yF)+txt(px(v),yF-17,String(v),17,C);});
  for(let i=0;i<=10;i++)bas+=trait('gradd',i,10,yD)+
    (R.some(r=>r.f[0]*10===i*r.f[1])?'':txt(px(i/10),yD+(i%10?24:26),i%10?'0,'+i:String(i/10),i%10?12:17,i%10?'#b9b4d6':C));
  R.forEach(r=>{
    const v=r.f[0]/r.f[1], x=px(v), col=fcol(r.f), dixieme=(r.f[0]*10)%r.f[1]===0;
    haut+=trait('gradf',r.f[0],r.f[1],yF)+txt(x,yF-34,String(r.f[0]),17,col)+
      `<line x1="${(x-8).toFixed(1)}" y1="${yF-29}" x2="${(x+8).toFixed(1)}" y2="${yF-29}" stroke="${col}" stroke-width="2.2"/>`+
      txt(x,yF-13,String(r.f[1]),17,col);
    /* entre deux dixièmes, l'écriture descend d'un rang, au bout du pointillé */
    const yT=dixieme?yD+27:yD+52, fin=dixieme?yD:yD+37;
    liens+=`<line class="lien" data-dec="${r.dec}" x1="${x.toFixed(1)}" y1="${yF}" x2="${x.toFixed(1)}" y2="${fin}" stroke="${col}" stroke-width="2.4" stroke-dasharray="5 4"/>`;
    bas+=`<circle cx="${x.toFixed(1)}" cy="${yD}" r="4.5" fill="${col}"/>`+txt(x,yT,r.dec,dixieme?16:18,col);
    haut+=`<circle cx="${x.toFixed(1)}" cy="${yF}" r="4.5" fill="${col}"/>`;
  });
  return {svg:cFade(tE(0),liens+haut+bas),h:yD+(R.some(r=>(r.f[0]*10)%r.f[1])?60:36)};
}
function sceneParts(sc,tE){
  const X0=20, W=248, hB=44, ECART=10, LBL=X0+W+18;
  let y=6, svg='';
  sc.parts.forEach((L,k)=>{
    const f=L.f, n=f[1], w=W/n, pris=L.n;
    let e='';
    for(let i=0;i<n;i++){
      const plein=i<pris;
      e+=`<rect class="bande" x="${(X0+i*w).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${hB}" fill="${fcol(f)}"${plein?'':' opacity=".2"'}/>`;
    }
    for(let i=1;i<n;i++){
      e+=`<line x1="${(X0+i*w).toFixed(1)}" y1="${y}" x2="${(X0+i*w).toFixed(1)}" y2="${y+hB}" stroke="#10182e" stroke-width="1.6" stroke-dasharray="4 5" opacity=".55"/>`;
    }
    const fs=n>=10?11:(n>=8?13:15);
    for(let i=0;i<pris;i++)e+=bandeLbl(X0+i*w+w/2,y,f,fs);
    /* le trait plein s'arrête à la longueur PRISE : c'est elle qu'on compare */
    e+=`<rect x="${X0}" y="${y}" width="${(w*pris).toFixed(1)}" height="${hB}" fill="none" stroke="#101a33" stroke-width="3"/>`;
    e+=`<rect x="${X0}" y="${y}" width="${W}" height="${hB}" fill="none" stroke="#101a33" stroke-width="1.4" opacity=".45"/>`;
    e+=cEtiq(LBL+16,y+hB/2+5,[pris,n],17);
    svg+=cFade(tE(Math.min(k,3)),e);
    y+=hB+ECART;
  });
  return {svg:svg,h:y+2};
}
/* Scène « plateau » (lot D, 08/2026) — la PREMIÈRE scène de cours qui ne parle pas de
   fractions. Une porte orientée n'est pas une part : la bande ne sait pas la dessiner,
   et le rayon non plus tout seul. Il faut montrer le PLATEAU — la case clôturée, le
   rayon qui tape un côté fermé et meurt, le rayon qui fait le tour et entre.
   `sc.plateau` = une liste de vignettes {porte, arrivee, ok} : `porte` le côté ouvert
   (0 N, 1 E, 2 S, 3 O), `arrivee` la direction de MARCHE du rayon, `ok` si elle sert.
   Le dessin reprend la palissade de render.js — bois à piquets sur les côtés fermés —
   sans dépendre de lui : un cours doit pouvoir se lire même si la peau change. */
function scenePlateau(sc,tE){
  const H=124, CX=170, CY=62, K=0.96;          /* K : la case de 100 unités du jeu */
  const dx=[0,1,0,-1], dy=[-1,0,1,0], BORD=52*K;
  let svg='', y0=6;
  sc.plateau.forEach((v,k)=>{
    const cy=y0+CY;
    /* la case et sa palissade sont dessinées DANS LE REPÈRE DU JEU, avec la même
       fonction que le plateau : ce que l'élève voit ici, il le retrouve là-bas */
    let g=`<g transform="translate(${(CX-50*K).toFixed(2)} ${(cy-50*K).toFixed(2)}) scale(${K})">`+
      `<rect x="12" y="12" width="76" height="76" rx="9" fill="#ffe6c2" stroke="#101a33" stroke-width="3"/>`+
      palissadeSVG(v.porte)+`</g>`;
    /* le rayon vient de loin dans sa direction de marche, et s'arrête au bois */
    const d=v.arrivee, sx=CX-dx[d]*150, sy=cy-dy[d]*150;
    const bord=v.ok?0:BORD, ex=CX-dx[d]*bord, ey=cy-dy[d]*bord;
    const sux=Math.max(26,Math.min(314,CX-dx[d]*140)), suy=Math.max(26,Math.min(H-20,cy-dy[d]*46));
    g+=`<g transform="translate(${sux} ${suy}) scale(1.35) translate(${-sux} ${-suy})">${sSun(sux,suy,[1,1])}</g>`;
    g+=sBeam(sx+dx[d]*22,sy+dy[d]*22,ex,ey,[1,1]);
    if(v.ok){
      g+=`<circle cx="${CX}" cy="${cy}" r="${(56*K).toFixed(1)}" fill="none" stroke="#5be08a" stroke-width="4"/>`;
      g+=`<text x="${CX}" y="${cy+9}" text-anchor="middle" font-size="28" font-weight="900" fill="#1c7a45">✓</text>`;
    }else{
      g+=`<text x="${ex-dx[d]*18}" y="${ey-dy[d]*18+9}" text-anchor="middle" font-size="28" font-weight="900" fill="#e05a4a">✗</text>`;
    }
    svg+=cFade(tE(Math.min(k,3)),g);
    y0+=H;
  });
  return {svg:svg,h:y0+4};
}
/* Scène « addition » (lot forêt, 08/2026) — le pendant de sceneCours pour les deux
   cours de la lentille. Même contrat de deux registres : en haut le vécu du jeu
   (deux rayons entrent dans la lentille, un seul en sort), en bas la forme de
   l'école (les parts mises bout à bout sur la bande). La lecture MONTE des morceaux
   vers leur somme, là où la cascade de partage DESCENDAIT de l'entier vers les
   morceaux — c'est l'opération inverse, elle ne peut pas se lire dans le même sens.
   `sc.somme` = [f1,f2]. Les lignes du bas se déduisent : les deux parts telles
   quelles ; puis la MÊME longueur recoupée au dénominateur commun — dessinée
   seulement si elle diffère, c'est elle qui montre que 1/2 s'écrit 2/4 ; puis
   l'entier en repère, la part qui manque laissée en pâle. */
function sceneSomme(sc,tE){
  const X0=20, W=300, hB=40, ECART=9, yLens=76;
  const f1=sc.somme[0], f2=sc.somme[1], S=fadd(f1,f2);
  const ppcm=(a,b)=>a*b/gcd(a,b);
  const d=ppcm(ppcm(f1[1],f2[1]),S[1]);
  const part=[1,d], nS=S[0]*d/S[1];
  /* --- registre du haut : la lentille du jeu, deux entrées, une sortie --- */
  let g='';
  g+=sBeam(150,18,150,yLens-19,f1);
  g+=sBeam(150,134,150,yLens+19,f2);
  g+=sBeam(150+19,yLens,300,yLens,S);
  g+=sTile(150,yLens,'+');
  g+=cEtiq(178,42,f1,15);
  g+=cEtiq(178,118,f2,15);
  /* l'étiquette de la somme se pose franchement AU-DESSUS de son rayon : le rayon
     de sortie est le plus épais des trois, à −14 il mangeait le dénominateur */
  g+=cEtiq(250,yLens-32,S,15);
  const rayons=cFade(tE(0),g);
  /* --- registre du bas : les bandes --- */
  /* DEUX lignes au plus (retour de Gwenael, 15/08 : « tu n'as pas besoin de remettre
     encore une bande en dessous »). La première porte les deux parts, suivies de ce
     qui MANQUE pour faire l'entier, en pâle : le repère est là sans coûter une ligne.
     La seconde ne se dessine que si la mise au même dénominateur change quelque
     chose — pour 1/3 + 1/3 elle serait la copie de la première, on ne l'écrit pas. */
  const reste=Array.from({length:d-nS},()=>part);
  const lignes=[{cells:[f1,f2,...reste],pale:d-nS}];
  const memeTaille=f1[1]===d&&f2[1]===d;
  if(!memeTaille)lignes.push({cells:Array.from({length:nS},()=>part),pale:0});
  /* LOT CUEILLETTE (18/08, retour de Gwenael sur capture) : quand le cours le
     demande (`unite:true`), la bande de L'ENTIER se pose AU-DESSUS des parts —
     la grammaire des murs (le dessous se lit par rapport au dessus) : on VOIT que
     les deux moitiés refont exactement l'unité. Opt-in : `somme` et `denominateur`
     gardent leurs deux lignes au plus (règle du 15/08), rien ne bouge chez eux. */
  if(sc.unite)lignes.unshift({cells:[[1,1]],pale:0});
  const murTop=158;
  let mur='';
  lignes.forEach((L,k)=>{
    const y=murTop+k*(hB+ECART);
    let x=X0, e='';
    L.cells.forEach((f,i)=>{
      const w=W*f[0]/f[1], vide=i>=L.cells.length-L.pale;
      e+=`<rect class="bande" x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${hB}" `+
         `fill="${fcol(f)}"${vide?' opacity=".22"':''}/>`;
      if(i)e+=`<line x1="${x.toFixed(1)}" y1="${y}" x2="${x.toFixed(1)}" y2="${y+hB}" `+
             `stroke="#10182e" stroke-width="1.6" stroke-dasharray="4 5" opacity=".55"/>`;
      if(!vide)e+=bandeLbl(x+w/2,y,f);
      x+=w;
    });
    /* le cadre s'arrête à la longueur RÉELLE de la ligne : c'est la comparaison
       des longueurs qui démontre, elle doit se voir sans compter les cases */
    e+=`<rect x="${X0}" y="${y}" width="${(x-X0).toFixed(1)}" height="${hB}" fill="none" `+
       `stroke="#101a33" stroke-width="2.5"/>`;
    mur+=cFade(tE(Math.min(k,2)),e);
  });
  return {svg:rayons+mur,h:murTop+lignes.length*(hB+ECART)+4};
}
let coursId=null, coursApresVictoire=false, coursRetour=null;
/* cours à montrer ENSUITE : à l'arrivée sur un niveau (explication d'entrée, puis
   rattrapage des cours manqués), ou relus d'une carte. {id, relu} : un cours d'arrivée
   déjà vu entre-temps est sauté, et n'est noté vu qu'à l'affichage de son panneau. */
let coursSuite=[];
/* Relecture Codex n°4 (R5, 19/12/2026) : rien ne s'enchaîne derrière une carte qui BLOQUE le jeu
   (Solèy fermé, code détaché…) ni pendant « Chargement… » : le cours suivant n'est ni montré ni
   noté vu (jeuBloque, ui.js). La file reste : l'élève la retrouvera en rouvrant le niveau. */
function coursSuivant(){
  if(typeof jeuBloque==='function'&&jeuBloque())return false;
  while(coursSuite.length){
    const {id,relu}=coursSuite.shift();
    if(!COURS[id]||(!relu&&save.cours[id]))continue;
    voirCours(id);   /* vu, et noté au suivi sous un code (relecture Codex n°1, point 12) */
    /* relu d'une carte : « Point de cours », sauf une explication d'entrée */
    montrerCours(id,false,!relu||LV.some(l=>l.intro===id));
    return true;
  }
  return false;
}
function construireCours(id){
  const c=COURS[id];
  if(!c)return '';
  const tE=()=>0; /* v10 : le cours s'affiche d'un coup — un cours de cahier ne se déroule pas au chronomètre */
  /* aucun `--win-delay` n'est posé : tout apparaît ensemble, y compris la carte de savoir */
  /* deux familles de scènes : les partages descendent (cascade de prismes), les
     additions montent (deux rayons dans la lentille) — l'aiguillage se fait sur
     le champ présent dans `scene`, jamais sur le nom du cours */
  const somme=!!c.scene.somme, murs=!!c.scene.murs, plateau=!!c.scene.plateau, parts=!!c.scene.parts, echelle=!!c.scene.echelle;
  /* déroulé d'une étape : l'explication courte, puis l'écriture étagée (règle R5) */
  const etapeHTML=(e)=>(e.t?`<p class="cligne">${texteMath(e.t)}</p>`:'')+
    (e.eq?`<div class="heq ceq cligne">${eqHTML(e.eq)}</div>`:'')+
    (e.mult?multHTML(e.mult):'');
  const svgHTML=(sc,alt)=>`<div class="cscene"><svg class="hsvg" viewBox="0 0 340 ${sc.h}" role="img" aria-label="${alt}">${sc.svg}</svg></div>`;
  let h='';
  if(c.scene.images){
    /* plusieurs images de familles différentes (cours `decimales`, 23/12/2026) : chacune
       suivie de SES phrases, comme les murs */
    let i=0;
    c.scene.images.forEach((m)=>{
      h+=svgHTML(m.droites?sceneDroites(m,tE):m.parts?sceneParts(m,tE):sceneEchelle(m,tE),m.alt);
      for(let n=0;n<m.etapes&&i<c.etapes.length;n++,i++)h+=etapeHTML(c.etapes[i]);
    });
    while(i<c.etapes.length)h+=etapeHTML(c.etapes[i++]);
  }else if(murs){
    /* ALTERNANCE image / explication (demande de Gwenael, 16/08) : un mur, puis
       SES phrases, puis le mur suivant. Tout empiler d'un côté oblige l'élève à
       remonter chercher de quelle image parle le texte qu'il lit. */
    let i=0;
    c.scene.murs.forEach((m)=>{
      h+=svgHTML(sceneMur(m.bandes),m.alt||'Des bandes de fractions découpées');
      for(let n=0;n<m.etapes&&i<c.etapes.length;n++,i++)h+=etapeHTML(c.etapes[i]);
    });
    while(i<c.etapes.length)h+=etapeHTML(c.etapes[i++]);
  }else if(echelle){
    h+=svgHTML(sceneEchelle(c.scene,tE),c.scene.alt||'Des bandes posées bout à bout sur une droite graduée');
    c.etapes.forEach((e)=>{h+=etapeHTML(e);});
  }else if(parts){
    /* même alternance qu'ailleurs : une image, SES phrases, l'image suivante si le
       cours en a plusieurs — ici une seule suffit, les trois bandes se comparent */
    h+=svgHTML(sceneParts(c.scene,tE),c.scene.alt||'Des bandes de fractions de même longueur, découpées différemment');
    c.etapes.forEach((e)=>{h+=etapeHTML(e);});
  }else if(plateau){
    /* même alternance que les murs : une vignette, SA phrase, la vignette suivante */
    let i=0;
    c.scene.plateau.forEach((v,k)=>{
      h+=svgHTML(scenePlateau({plateau:[v]},tE),v.alt||'Une case créole et son rayon');
      for(let n=0;n<(v.etapes||1)&&i<c.etapes.length;n++,i++)h+=etapeHTML(c.etapes[i]);
    });
    while(i<c.etapes.length)h+=etapeHTML(c.etapes[i++]);
  }else{
    const sc=somme?sceneSomme(c.scene,tE):sceneCours(c.scene,tE);
    const alt=c.scene.alt||(somme
      ?"Deux rayons entrent dans la lentille et un seul en sort ; dessous, les mêmes parts mises bout à bout sur la bande"
      :"La cascade de rayons du jeu et, juste dessous, son zoom : le mur de bandes");
    /* v9.1 : la scène seule porte le lien entre les deux registres — pas de
       phrase-pont (décision de Gwenael sur rendu) */
    h+=svgHTML(sc,alt);
    c.etapes.forEach((e)=>{h+=etapeHTML(e);});
  }
  if(c.predire){
    /* règle R3 : la question s'affiche SANS sa réponse — la réponse n'entre dans
       la page qu'au toucher de « À ton avis… » (brancherPredire). */
    /* Sans `reponse`, la question reste ouverte : c'est le niveau suivant qui répond
       (règle : on révèle un NOM, jamais une stratégie que le niveau suivant demande). */
    h+=`<div class="cpredire cligne"><p>${texteMath(c.predire.question)}</p>`+
      (c.predire.reponse?`<button type="button" id="cpredirebtn">À ton avis…</button>`:'')+
      `</div>`;
  }
  /* règle R4 : la phrase-carte est une vraie petite carte — la trace écrite */
  h+=`<div class="csavoir cligne"><div class="csavoirtitre">Carte de savoir</div><p>${texteMath(c.carte.t)}</p>${c.carte.eq?`<div class="heq ceq">${eqHTML(c.carte.eq)}</div>`:''}</div>`;
  return h;
}
/* La flèche n'apparaît que s'il y a vraiment du contenu sous le bord, et
   s'efface dès qu'on est arrivé en bas. Les boutons, eux, sont toujours là. */
function brancherFleche(card){
  const test=()=>{
    const deborde=card.scrollHeight>card.clientHeight+8;
    card.classList.toggle('deborde',deborde);
    card.classList.toggle('enbas',card.scrollTop+card.clientHeight>=card.scrollHeight-24);
  };
  if(!card.dataset.flechebranchee){
    document.getElementById('coursfleche').addEventListener('click',()=>{
      card.scrollBy({top:card.clientHeight*.8,behavior:'smooth'});
    });
    card.addEventListener('scroll',test);
    addEventListener('resize',test);
    card.dataset.flechebranchee='1';
  }
  requestAnimationFrame(test);requestAnimationFrame(()=>requestAnimationFrame(test));
}
function brancherPredire(id){
  const bt=document.getElementById('cpredirebtn');
  if(!bt)return;
  bt.addEventListener('click',()=>{
    const p=document.createElement('p');
    p.className='creponse';
    const pr=COURS[id].predire;
    /* règle R5 : l'égalité de la réponse passe par eqHTML (jetons insécables), jamais dans la phrase */
    p.innerHTML=texteMath(pr.reponse)+(pr.eq?`<span class="heq ceq">${eqHTML(pr.eq)}</span>`:'');
    /* la réponse prend le focus du bouton qui disparaît : un lecteur d'écran la lit */
    p.tabIndex=-1;
    bt.replaceWith(p);
    p.focus({preventScroll:true});
  },{once:true});
}
function montrerCours(id,apresVictoire,avantDeJouer){
  if(!COURS[id])return;
  coursId=id;
  /* LOT D : une explication d'entrée n'est pas un point de cours — le bandeau le dit.
     « Ce ne serait pas vraiment un cours, ce serait une explication au début »
     (Gwenael, 16/08). Le panneau, lui, est le même : une seule mécanique à tenir. */
  document.getElementById('courssur').textContent=avantDeJouer?'Avant de jouer':'Point de cours';
  coursApresVictoire=!!apresVictoire;
  coursRetour=apresVictoire?null:document.activeElement;
  document.getElementById('courstitre').textContent=COURS[id].titre;
  document.getElementById('coursbody').innerHTML=construireCours(id);
  brancherPredire(id);
  document.getElementById('coursov').classList.add('show');
  const card=document.getElementById('courscard');
  card.scrollTop=0;
  brancherFleche(card);
  card.focus({preventScroll:true});
}
function fermerCours(){
  document.getElementById('coursov').classList.remove('show');
  document.getElementById('coursbody').innerHTML='';
  if(coursApresVictoire){
    coursApresVictoire=false;
    document.getElementById('winov').classList.add('show');
    boutonVictoire().focus({preventScroll:true});
  }else{
    /* le cours suivant de la file garde le même retour de focus */
    const r=coursRetour;
    if(coursSuivant()){coursRetour=r;return;}
    /* retour du focus : le bouton d'origine s'il est encore à l'écran, sinon (cours
       d'arrivée ouvert depuis la grille, désormais cachée) le retour du plateau */
    const cible=r&&r.focus&&r.offsetParent!==null?r:document.getElementById('backlv');
    if(cible&&cible.offsetParent!==null)cible.focus({preventScroll:true});
  }
  coursRetour=null;
}

/* ===== Sauvegarde ===== */
let memStore={done:{},fruits:{},pieces:{}};
const lvId=i=>LV[i].w+':'+LV[i].name; /* clé stable : survit à l'ajout de niveaux */
/* DEUX ONGLETS (audit Codex 18/12, B02, puis contre-avis Codex sur la PR 1525).
   Chaque onglet réécrivait toute la sauvegarde et effaçait les victoires de l'autre.
   1) Toute sauvegarde lue (au chargement, avant d'écrire, venue d'un autre onglet)
      passe par propreSauvegarde : types et bornes vérifiés, rien d'inventé.
   2) persist() relit et FUSIONNE avant d'écrire : victoires et cours vus gardés, le
      plus de fruits, le moins de pièces.
   3) Deux écritures peuvent quand même se croiser (lire-fusionner-écrire n'est pas
      atomique entre onglets) : chaque onglet qui reçoit l'écriture d'un autre fusionne
      en mémoire, puis RÉÉCRIT si l'appareil a perdu quelque chose qu'il connaît. Les
      onglets convergent vers l'union, et la boucle s'arrête dès que rien ne manque.
   4) Sauvegarde effacée ailleurs (« supprimer les données du site ») : l'onglet
      oublie aussi, sinon sa prochaine victoire ressusciterait tout ; un événement ne
      répare jamais une sauvegarde absente. LIMITE ASSUMÉE (3e contre-avis Codex) : le
      jeu n'a aucun bouton d'effacement ; un onglet qui gagne dans l'instant où l'on
      efface ailleurs, ou un onglet resté sur l'ancienne version pendant une mise en
      ligne, peut réécrire l'ancienne progression. Pour recommencer à zéro : effacer
      les données du site, onglets de Solèy fermés. (Une « génération » d'effacement a
      été essayée puis retirée : elle perdait des victoires d'onglets ouverts après.)
   5) Un score sans victoire (fruits, pièces orphelins) est écarté ; un compte de
      fruits supérieur au nombre actuel de fruits du niveau (niveau refondu, fruits
      retirés) est RAMENÉ à ce nombre, jamais effacé : aucun soleil n'est perdu. Même
      règle que le module du parcours élève (« plus que tous les fruits » = tous). */
const CLE_SAVE='soley-save-v5';
const objetSimple=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const compteLu=(v,min,max)=>{
  if(typeof v==='string'&&/^\s*\d+(\.\d+)?\s*$/.test(v))v=Number(v);
  if(typeof v!=='number'||!Number.isFinite(v))return null;
  v=Math.floor(v);return v>=min&&v<=max?v:null;
};
let indexParId=null;   /* id de sauvegarde -> niveau, pour borner les fruits */
const niveauDeId=id=>{
  if(typeof LV==='undefined')return null;
  if(!indexParId){indexParId=new Map();LV.forEach((l,i)=>indexParId.set(l.w+':'+l.name,i));}
  return indexParId.has(id)?LV[indexParId.get(id)]:null;
};
/* NIVEAU RENOMMÉ (étape 2 du suivi, 18/12/2026) : une clé « monde:ancien nom » que le module du
   parcours élève connaît (ANCIENS_NOMS, rempli par scripts/soley-carte-parcours.mjs --renommer)
   est relue sous le nom actuel : la victoire n'est pas perdue. Sans le module (ateliers, Worker),
   la clé reste telle quelle. Deux clés qui tombent sur le même niveau se fusionnent (réussi si
   l'une l'est, le plus de fruits, le moins de pièces). Un score ne compte que si SA clé est réussie
   (relecture Codex n°1, point 19) : les fruits d'un « ancien nom » jamais réussi ne rejoignent pas la
   réussite du nom actuel (de faux petits soleils). */
const cleActuelle=id=>{
  if(niveauDeId(id)||typeof MathsGoSoleyParcours!=='object'||!MathsGoSoleyParcours)return id;
  const P=MathsGoSoleyParcours,ident=P.idDuNiveau(id),cle=ident&&P.cleJeuDe(ident);
  return cle||id;
};
function propreSauvegarde(brut){
  const src=objetSimple(brut)?brut:{};
  const out={};
  /* champs inconnus (version future) : gardés tels quels, jamais lus par le jeu */
  for(const k of Object.keys(src))if(!['done','fruits','pieces','cours'].includes(k))out[k]=src[k];
  for(const k of ['done','cours']){
    out[k]={};
    if(objetSimple(src[k]))for(const id of Object.keys(src[k]))if(src[k][id]===true)out[k][k==='done'?cleActuelle(id):id]=true;
  }
  out.fruits={};   /* scores gardés seulement pour un niveau réussi */
  if(objetSimple(src.fruits))for(const id of Object.keys(src.fruits)){
    const ic=cleActuelle(id);if(!out.done[ic]||!objetSimple(src.done)||src.done[id]!==true)continue;
    const L=niveauDeId(ic);
    let n=compteLu(src.fruits[id],0,1e6);
    if(n===null)continue;
    if(L)n=Math.min(n,L.fruits.length);
    out.fruits[ic]=Math.max(out.fruits[ic]||0,n);
  }
  out.pieces={};   /* tout niveau demande au moins une pièce */
  if(objetSimple(src.pieces))for(const id of Object.keys(src.pieces)){
    const ic=cleActuelle(id);if(!out.done[ic]||!objetSimple(src.done)||src.done[id]!==true)continue;
    /* le moins de pièces AVEC tous les fruits (25/12/2026) : un compte gardé sans eux ne vaut rien */
    const L=niveauDeId(ic),nf=objetSimple(src.fruits)?compteLu(src.fruits[id],0,1e6):null;
    if(L&&(nf||0)<L.fruits.length)continue;
    const n=compteLu(src.pieces[id],1,999);if(n!==null)out.pieces[ic]=Math.min(out.pieces[ic]??Infinity,n);
  }
  return out;
}
/* fusion de deux sauvegardes PROPRES : dst reçoit ce que src a de plus */
function fusionnerSauvegarde(dst,src){
  for(const k of ['done','cours'])for(const id of Object.keys(src[k]))dst[k][id]=true;
  for(const id of Object.keys(src.fruits))dst.fruits[id]=Math.max(dst.fruits[id]||0,src.fruits[id]);
  for(const id of Object.keys(src.pieces))dst.pieces[id]=Math.min(dst.pieces[id]??Infinity,src.pieces[id]);
  for(const k of Object.keys(src))if(!(k in dst))dst[k]=src[k];
  return dst;
}
/* l'appareil a-t-il perdu quelque chose que cette sauvegarde connaît ? */
function manqueSurDisque(mem,disque){
  for(const k of ['done','cours'])for(const id of Object.keys(mem[k]))if(!disque[k][id])return true;
  for(const id of Object.keys(mem.fruits))if(mem.fruits[id]>(disque.fruits[id]||0))return true;
  for(const id of Object.keys(mem.pieces))if(mem.pieces[id]<(disque.pieces[id]??Infinity))return true;
  return false;
}
function lireDisque(){
  try{const raw=localStorage.getItem(CLE_SAVE);return raw?propreSauvegarde(JSON.parse(raw)):null;}catch(e){return null;}
}
/* LE SUIVI DE CLASSE (étape 2, 18/12/2026 — SOLEY.md §7). soley.html charge soley/js/suivi.js
   AVANT ce fichier ; les ateliers et le Worker du solveur ne le chargent jamais : SUIVI vaut null
   et rien ne change. Sans code dans l'onglet non plus : « soley-save-v5 » reste la mémoire, avec
   tout ce qui précède (deux onglets, fusion). Sous un code (l'élève venu de son espace), la
   sauvegarde est celle de L'ÉLÈVE, tirée de son parcours (loadSave), et persist() n'écrit rien
   sur l'appareil : le jeu NOTE les événements (suiviNoter : ouverture d'un niveau, victoire, Coup
   de pouce, point de cours) dans sa case, qui part au serveur. soley-save-v5 n'est ni lue ni
   écrite, et ses changements venus d'un autre onglet sont ignorés. */
const SUIVI=typeof MathsGoSoleySuivi==='object'&&MathsGoSoleySuivi&&typeof document!=='undefined'
  ?MathsGoSoleySuivi.creer({surParcours:()=>rechargerSauvegarde(),surLibre:()=>{if(typeof carteLibre==='function')carteLibre();},nettoyer:propreSauvegarde}):null;
/* LE SUIVI MANQUE (relecture Codex n°1, point 1, 18/12/2026). Sur la page du jeu (elle seule a
   #suivi-repere ; les ateliers et le Worker non), une ENTRÉE D'ÉLÈVE se reconnaît sans suivi.js :
   le billet ou la marque d'une entrée commencée (soley/js/entree.js), le code de l'onglet, la classe
   suivi-eleve du <html>, ou un #b= encore dans l'adresse. Si le client du suivi n'a pas pu se créer
   (suivi.js ou parcours.js absent), le jeu ne lit NI n'écrit soley-save-v5 (peut-être la
   progression d'un autre élève) : sauvegarde vide en mémoire, et ui.js pose la carte « retour à
   Mon espace » (montrerSuiviManquant). Le visiteur sans suivi chargé : rien ne change. */
const entreeEleve=(()=>{
  try{
    if(typeof document==='undefined'||typeof document.getElementById!=='function'||!document.getElementById('suivi-repere'))return false;
    const e=typeof window!=='undefined'?window.MATHSGO_ENTREE:null;
    if(e&&(e.billet||e.present))return true;
    const h=document.documentElement;
    if(h&&h.classList&&typeof h.classList.contains==='function'&&h.classList.contains('suivi-eleve'))return true;
    try{if(sessionStorage.getItem('mathsgo-suivi-code')||sessionStorage.getItem('mathsgo-soley-entree'))return true;}catch(err){}
    return /(^#|&)b(=|&|$)/.test(String(location.hash||''));
  }catch(err){return false;}
})();
const suiviManquant=entreeEleve&&!SUIVI;
const sousCode=()=>suiviManquant||Boolean(SUIVI&&SUIVI.eleve());
function suiviNoter(type,cle,extra){if(SUIVI)SUIVI.noter(type,cle,extra);}
function loadSave(){
  if(suiviManquant)return {done:{},fruits:{},pieces:{},cours:{}};
  if(sousCode())return SUIVI.sauvegarde();
  return lireDisque()||memStore;
}
function persist(){
  if(sousCode())return;
  const d=lireDisque();if(d)fusionnerSauvegarde(save,d);
  try{localStorage.setItem(CLE_SAVE,JSON.stringify(save));}catch(e){memStore=save;}
}
let save=loadSave();
save=propreSauvegarde(save);   /* aussi le repli mémoire, et toute sauvegarde ancienne */
/* UN POINT DE COURS VU (relecture Codex n°1, point 12) : UNE fonction, utilisée partout — fin de
   niveau, explication d'entrée, « Revoir le cours ». Elle marque save.cours (persist : comme avant
   pour le visiteur) et le note au suivi sous un code (sans effet si la case l'a déjà). Vrai si le
   cours était nouveau pour cette sauvegarde. */
function voirCours(id){
  if(!id||!COURS[id])return false;
  const neuf=!save.cours[id];
  if(neuf){save.cours[id]=true;persist();}
  suiviNoter('cours',id);
  return neuf;
}
/* La case de l'élève a changé (billet échangé, fusion avec le serveur, import, déconnexion) :
   le jeu relit sa sauvegarde et redessine l'accueil ou la liste des niveaux s'ils sont à l'écran
   (jamais le plateau : le niveau en cours continue). */
function rechargerSauvegarde(){
  save=propreSauvegarde(loadSave());
  if(typeof renderHome!=='function')return;
  const ecran=document.querySelector('.screen.active');
  if(!ecran||ecran.id==='home'){renderHome();cadrerCarte(false);}
  else if(ecran.id==='lvscreen')openWorld(curWorld);
}
/* Audit « données reçues » (15/10/2026) : la sauvegarde relue de l'appareil n'est pas un objet de
   confiance. Les comptes (fruits, pièces) redeviennent des nombres avant d'entrer dans la page :
   un texte à leur place s'écrivait tel quel dans le HTML de l'accueil (gotF, gf). Depuis le
   18/12, c'est propreSauvegarde qui s'en charge (types, bornes, tableaux refusés). */
if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('storage',ev=>{
  /* l'atelier du professeur ne doit jamais voir la vraie progression */
  if(window.ATELIER_RIDEAU)return;
  /* l'élève à code ne vit pas dans soley-save-v5 (étape 2 du suivi) */
  if(sousCode())return;
  if(typeof localStorage==='undefined'||(ev.storageArea&&ev.storageArea!==localStorage))return;
  if(ev.key===null||(ev.key===CLE_SAVE&&ev.newValue===null)){
    /* sauvegarde effacée ailleurs : on oublie aussi */
    save.done={};save.fruits={};save.pieces={};save.cours={};
  }else if(ev.key===CLE_SAVE){
    /* on ne traite que l'événement qui décrit l'appareil TEL QU'IL EST : un événement
       périmé (l'appareil a changé depuis, effacement compris) est ignoré, le suivant
       arrive (4e contre-avis Codex, B2.5) ; et jamais de réparation d'une clé absente */
    let raw;try{raw=localStorage.getItem(CLE_SAVE);}catch(e){return;}
    if(raw===null||raw!==ev.newValue)return;
    let recu;try{recu=propreSauvegarde(JSON.parse(raw));}catch(e){return;}
    fusionnerSauvegarde(save,recu);
    if(manqueSurDisque(save,recu)){       /* écritures croisées : on répare… */
      let encore;try{encore=localStorage.getItem(CLE_SAVE);}catch(e){return;}
      if(encore===raw)persist();          /* …si l'appareil n'a pas bougé entre-temps */
    }
  }else return;
  if(typeof majApresAutreOnglet==='function')majApresAutreOnglet();
});

/* ===== Progression : mondes verrouillés, étoiles, mode classe =====
   1 petit soleil = niveau réussi · 2 = + tous les fruits · 3 = tous les fruits ET au plus
   autant de pièces que la solution de référence, DANS LA MÊME PARTIE (Gwenael, 25/12/2026 :
   « on garde le minimum avec fruit »). save.pieces ne retient donc que les parties où tous
   les fruits sont pris ; le 3e soleil peut toujours se gagner plus tard, en rejouant.
   Un monde s'ouvre quand on a réussi ⌈5/8 des niveaux du monde précédent⌉
   (jamais 100 %) ET ses niveaux-découverte (champ dec — chantier « Comprendre »,
   lot 1) : ils comptent aussi dans le seuil, et ils sont conçus triviaux.
   Mode classe : soley.html?classe — tout est ouvert ; une victoire jouée en classe
   s'enregistre sur l'appareil comme ailleurs (constat Codex 18/12, à trancher).
   Ignoré sous un code (étape 2 du suivi) : l'élève suit son vrai parcours. */
const modeClasse=(()=>{if(sousCode())return false;
  try{return typeof location!=='undefined'&&new URLSearchParams(location.search).has('classe');}catch(e){return false;}})();
const idxMonde=wid=>LV.map((l,i)=>i).filter(i=>LV[i].w===wid);
/* NIVEAUX DÉFIS (17/12/2026, décision de Gwenael après l'audit) : un niveau `defi`
   reste dans son monde et garde sa clé de sauvegarde, mais il SORT du seuil de
   déblocage — un défi ne bloque jamais (décision du 14/08). Mesuré au solveur :
   la forêt exigeait au moins un niveau à R ≥ 17 354 pour ouvrir le volcan, sept
   fois le plafond « personne n'est bloqué » (2 383). Les défis se jouent sans aide. */
const idxSeuil=wid=>idxMonde(wid).filter(i=>!LV[i].defi);
/* ORDRE D'UN MONDE tel que l'élève le voit (audit Codex 18/12, G07-G08) : les niveaux
   ordinaires, puis les défis facultatifs. Le numéro affiché (liste, titre, lien
   ?niveau=monde-n) et le « Niveau suivant » suivent tous cet ordre. */
const ordreMonde=wid=>[...idxSeuil(wid),...idxMonde(wid).filter(i=>LV[i].defi)];
const numeroDansMonde=i=>ordreMonde(LV[i].w).indexOf(i)+1;
/* le niveau d'après dans le même monde ; après le dernier ordinaire on ne glisse pas
   vers les défis (facultatifs) : null = fin du monde */
function niveauSuivant(i){
  const o=ordreMonde(LV[i].w),k=o.indexOf(i);
  if(k<0||k+1>=o.length)return null;
  if(!LV[i].defi&&LV[o[k+1]].defi)return null;
  return o[k+1];
}
/* LES DÉFIS À LA FIN D'UN MONDE (26/12/2026, essai de la nièce de Gwenael : le lagon fini, seul
   « Monde suivant » s'affichait et elle ne savait pas qu'il y avait des défis). Après le dernier
   niveau ordinaire, la fenêtre des soleils propose AUSSI les défis pas encore réussis ; ils
   restent facultatifs. Liste vide partout ailleurs, et quand tous les défis sont réussis. */
const defisAProposer=i=>LV[i].defi||niveauSuivant(i)!==null?[]
  :idxMonde(LV[i].w).filter(j=>LV[j].defi&&!save.done[lvId(j)]);
/* le bouton doré de la fenêtre des soleils : les défis quand ils sont proposés, sinon la suite */
const boutonVictoire=()=>{const d=document.getElementById('defibtn');
  return d&&!d.hidden?d:document.getElementById('nextbtn');};
const reussisMonde=wid=>idxSeuil(wid).filter(i=>save.done[lvId(i)]).length;
const parNiveau=i=>LV[i].sol.length;
const seuilMonde=wi=>wi<=0?0:Math.ceil(5*idxSeuil(WORLDS[wi].aCote||WORLDS[wi-1].id).length/8);
const decouvertesMonde=wid=>idxMonde(wid).filter(i=>LV[i].dec);
const decouvertesReussies=wid=>decouvertesMonde(wid).filter(i=>save.done[lvId(i)]).length;
/* LE CHEMIN DE L'ÉCOLE (08/2026, règle de Gwenael) : réussir un monde-école ouvre
   le champ difficile qui suit ET l'école suivante — pour qu'un élève puisse suivre
   le fil de l'apprentissage sans jamais être obligé de se battre. Un monde a donc
   une ou DEUX portes : son prédécesseur immédiat, et — si celui-ci est un champ —
   la dernière école avant lui. Franchir l'une des deux suffit.
   Ce n'est pas un déblocage de secours. ATTENTION : la mesure du 15/08 (« aucun
   verrou n'oblige à battre un niveau au-delà de 2 383 essais ») était FAUSSE pour
   la forêt (remesuré le 17/12/2026 : ≥ 17 354) ; ce sont les niveaux `defi`,
   sortis du seuil, qui la rendent vraie. Depuis le 18/12, le test permanent
   tests/soley-verrous.test.mjs la recalcule à chaque changement (R figés dans
   tests/soley/difficulte-r.json) ; il tolère un niveau sans certificat, « Défi du
   volcan » (mesure incomplète), en attente de sa retouche au lot 2c.
   C'est un confort de parcours. */
const seuilDe=wid=>Math.ceil(5*idxSeuil(wid).length/8);
const monteeFaite=wid=>reussisMonde(wid)>=seuilDe(wid)
  &&decouvertesReussies(wid)>=decouvertesMonde(wid).length;
function portesDeMonde(wid){
  const cote=WORLDS.find(w=>w.id===wid&&w.aCote);
  if(cote)return [cote.aCote];
  const wi=CHEMIN.findIndex(w=>w.id===wid);
  if(wi<=0)return [];
  const p=[CHEMIN[wi-1].id];
  /* seconde porte SEULEMENT si le prédécesseur immédiat est un champ : sinon les
     deux chemins seraient le même, et la carte annoncerait deux fois la condition */
  if(!CHEMIN[wi-1].ecole)for(let k=wi-2;k>=0;k--)if(CHEMIN[k].ecole){p.push(CHEMIN[k].id);break;}
  return p;
}
/* le monde qui suit sur le sentier (rien après Mafate, ni après un monde à côté du chemin) */
const mondeSuivant=wid=>{const k=CHEMIN.findIndex(w=>w.id===wid);return k<0?undefined:CHEMIN[k+1];};
function mondeDeverrouille(wid){
  if(modeClasse)return true;
  const p=portesDeMonde(wid);
  return p.length===0||p.some(monteeFaite);
}
function etoiles(i){
  const k=lvId(i);
  if(!save.done[k])return 0;
  if(LV[i].fruits.length&&(save.fruits[k]||0)<LV[i].fruits.length)return 1;
  return (save.pieces[k]||Infinity)<=parNiveau(i)?3:2;
}
/* CE QUE DIT CHAQUE PETIT SOLEIL, écrit dessous à la victoire et nulle part ailleurs (Gwenael,
   25/12/2026 : « le minimum de pièces, c'est quand on a utilisé le minimum de pièces ; c'est pas
   clair »). Le mot « minimum » et les phrases « 2e / 3e soleil » ont disparu : on nomme ce qui est
   demandé. Le nombre du 3e = la solution de référence, qui ramasse TOUS les fruits (test T3). */
function nomsSoleils(i){
  const par=parNiveau(i),nf=LV[i].fruits.length;
  const fruits=nf>1?'Tous les fruits':'Le fruit',en=`en\u00a0${par}\u00a0pièce${par>1?'s':''}`;
  return nf?['Fini',fruits,`${fruits} ${en}`]:['Fini','Pas de fruit',`Fini ${en}`];
}

/* ===== État ===== */
const CS=100;
let cur=0, overlayShown=false, celebrating=false, hintShown=false;
const state={placed:{},sel:null};
let celebTimers=[];

/* ===== Simulation ===== */
function simulate(){
  const L=LV[cur];
  const out={segs:[],fruits:new Set(),tHits:L.targets.map(()=>[]),win:false,stats:[],flows:{}};
  const emitted=new Set(); const merges={}; let guard=0;
  const q=L.suns.map(s=>({x:s.x,y:s.y,dir:s.dir,val:s.val||[1,1],fromPiece:false,parents:[],viaPiece:null,viaType:null}));
  const isSun=(x,y)=>L.suns.some(s=>s.x===x&&s.y===y);
  const flow=(k)=>out.flows[k]=out.flows[k]||{ins:[],outs:[]};
  while(q.length&&guard++<500){
    const bm=q.shift();
    const key=[bm.x,bm.y,bm.dir,bm.val[0],bm.val[1]].join(',');
    if(emitted.has(key))continue; emitted.add(key);
    const segId=out.segs.length;
    const sx=bm.fromPiece?bm.x+DX[bm.dir]*EDGE:bm.x;
    const sy=bm.fromPiece?bm.y+DY[bm.dir]*EDGE:bm.y;
    let cx=bm.x,cy=bm.y,ex,ey,targetIndex=-1;
    for(;;){
      const nx=cx+DX[bm.dir],ny=cy+DY[bm.dir];
      if(nx<0||ny<0||nx>=L.cols||ny>=L.rows){ex=cx+DX[bm.dir]*0.62;ey=cy+DY[bm.dir]*0.62;break;}
      if(L.rocks.some(r=>r[0]===nx&&r[1]===ny)||isSun(nx,ny)){
        ex=cx+DX[bm.dir]*0.5;ey=cy+DY[bm.dir]*0.5;break;}
      const gt=(L.gates||[]).find(g=>g.x===nx&&g.y===ny);
      if(gt){
        /* une passe a un SENS (retour de Gwenael, 23/12/2026) : ses deux roches barrent
           le rayon qui arrive de travers, quelle que soit sa valeur */
        if((bm.dir%2===0)===(gt.sens==='v')&&fle(bm.val,gt.max)){cx=nx;cy=ny;continue;}
        ex=cx+DX[bm.dir]*0.5;ey=cy+DY[bm.dir]*0.5;break;
      }
      const ti=L.targets.findIndex(t=>t.x===nx&&t.y===ny);
      if(ti>=0){
        /* porte orientée (monde de la canne) : la case n'accepte le rayon que
           par le côté `porte` (0 N, 1 E, 2 S, 3 O) ; sinon elle bloque comme
           une roche — même règle que les vaisseaux de l'original. */
        const tp=L.targets[ti].porte;
        if(tp!==undefined&&((bm.dir+2)%4)!==tp){ex=cx+DX[bm.dir]*0.5;ey=cy+DY[bm.dir]*0.5;break;}
        out.tHits[ti].push(bm.val);targetIndex=ti;ex=nx;ey=ny;break;}
      const fx=(L.fixed||[]).find(f=>f[1]===nx&&f[2]===ny);
      const pc=state.placed[nx+','+ny];
      if(pc||fx){
        const d=pc?pc.def:fx[0], pk=nx+','+ny;let acc=false;
        const emit=(dir,val,parents=[segId])=>{
          q.push({x:nx,y:ny,dir,val,fromPiece:true,parents,viaPiece:pk,viaType:d.t});
          flow(pk).outs.push({dir,val});
        };
        if(d.t==='b'&&d.in===bm.dir){acc=true;emit(d.out,bm.val);}
        else if(d.t==='s2'&&d.in===bm.dir){acc=true;d.outs.forEach(o=>emit(o,fdiv(bm.val,2)));}
        else if(d.t==='s3'&&d.in===bm.dir){acc=true;d.outs.forEach(o=>emit(o,fdiv(bm.val,3)));}
        else if(d.t==='x2'&&d.in===bm.dir){acc=true;emit(d.out,fmul(bm.val,2));}
        else if(d.t==='x3'&&d.in===bm.dir){acc=true;emit(d.out,fmul(bm.val,3));}
        else if(d.t==='m'&&d.ins.includes(bm.dir)){
          acc=true;merges[pk]=merges[pk]||{};
          if(!(bm.dir in merges[pk]))merges[pk][bm.dir]={val:bm.val,segId};
          if((d.ins[0] in merges[pk])&&(d.ins[1] in merges[pk])&&!merges[pk].fired){
            merges[pk].fired=true;
            emit(
              d.out,
              fadd(merges[pk][d.ins[0]].val,merges[pk][d.ins[1]].val),
              d.ins.map(dir=>merges[pk][dir].segId)
            );
          }
        }
        if(acc){flow(pk).ins.push({dir:bm.dir,val:bm.val});ex=nx-DX[bm.dir]*EDGE;ey=ny-DY[bm.dir]*EDGE;}
        else{ex=cx+DX[bm.dir]*0.5;ey=cy+DY[bm.dir]*0.5;}
        break;
      }
      /* fruit à valeur (monde de la canne) : [x,y,[n,d]] ne se ramasse que
         traversé par un rayon valant exactement n/d ; [x,y] reste inchangé. */
      if(L.fruits.some(f=>f[0]===nx&&f[1]===ny&&(!f[2]||feq(bm.val,f[2]))))out.fruits.add(nx+','+ny);
      cx=nx;cy=ny;
    }
    out.segs.push({
      id:segId,x1:sx,y1:sy,x2:ex,y2:ey,val:bm.val,
      parents:bm.parents||[],viaPiece:bm.viaPiece||null,viaType:bm.viaType||null,targetIndex
    });
  }
  let ok=true;
  L.targets.forEach((t,i)=>{
    const h=out.tHits[i];
    if(h.length===0){ok=false;out.stats.push({i,st:'none'});}
    else if(h.length>1){ok=false;out.stats.push({i,st:'multi'});}
    else if(feq(h[0],t.need)){out.stats.push({i,st:'ok'});}
    else{ok=false;out.stats.push({i,st:'wrong',got:h[0]});}
  });
  out.win=ok;
  return out;
}

/* ===== Victoire ===== */
function clearCeleb(){
  celebTimers.forEach(clearTimeout);celebTimers=[];
  celebrating=false;
  document.getElementById('splash').classList.remove('show');
  document.querySelectorAll('.cf').forEach(e=>e.remove());
}
function startCelebration(sim){
  celebrating=true;overlayShown=true;
  const nbPieces=Object.keys(state.placed).length; /* figé maintenant : l'état ne bouge plus pendant la célébration */
  /* La victoire s'enregistre DÈS qu'elle est constatée, pas à la fin de la cinématique
     (17/12/2026) : un élève qui touchait ← pendant les 4 à 6 s de l'animation perdait
     son niveau, ses fruits et ses pièces (clearCeleb annule les minuteurs). Le point
     de cours, lui, se décide toujours à la fin. */
  save.done[lvId(cur)]=true;
  save.fruits[lvId(cur)]=Math.max(save.fruits[lvId(cur)]||0,sim.fruits.size);
  if(sim.fruits.size>=LV[cur].fruits.length)
    save.pieces[lvId(cur)]=Math.min(save.pieces[lvId(cur)]||Infinity,nbPieces);
  if(typeof rangerTravail==='function')rangerTravail(true);   /* ce que la réussite a coûté, avant de la noter */
  persist();
  suiviNoter('victoire',lvId(cur),{fruits:sim.fruits.size,pieces:nbPieces});
  if(typeof attendreLaSuite==='function')attendreLaSuite(cur);   /* s'il reste, le temps des fruits se compte */
  const bd=document.getElementById('board');
  const pause=.4,drawStart=.1,SPEED=620;
  const NODE={b:.16,s2:.22,s3:.25,x2:.20,x3:.22,m:.26};
  const plan=[];

  /* Chaque tronçon attend réellement ses parents. Un miroir attend son entrée,
     un séparateur lance ses branches ensemble et une addition attend ses deux rayons. */
  sim.segs.forEach(sg=>{
    const ln=bd.querySelector(`.beam[data-seg="${sg.id}"]`);
    if(!ln)return;
    const x1=+ln.getAttribute('x1'),y1=+ln.getAttribute('y1'),x2=+ln.getAttribute('x2'),y2=+ln.getAttribute('y2');
    const len=Math.hypot(x2-x1,y2-y1);
    const arrival=sg.parents.length?Math.max(...sg.parents.map(id=>plan[id]?.end||drawStart)):drawStart;
    const nodeTime=sg.viaType?(NODE[sg.viaType]||.18):0;
    const start=arrival+nodeTime;
    const dur=Math.max(.18,Math.min(1.05,len/SPEED));
    plan[sg.id]={sg,ln,len,arrival,nodeTime,start,dur,end:start+dur};
  });

  /* Toutes les cases sont éteintes dès le début de la cérémonie ; chacune s'allume quand
     SON rayon arrive (Gwenael, 23/12/2026). */
  bd.querySelectorAll('[data-target]').forEach(t=>t.classList.remove('tlit'));

  /* D’abord, la solution complète s’immobilise : c’est le petit temps de respiration
     demandé avant que la lumière ne reparte des soleils. */
  plan.forEach(({ln})=>{
    ln.style.strokeDasharray='none';
    ln.style.strokeDashoffset='0';
    ln.style.animation='none';
  });
  const paths=[...bd.querySelectorAll('.beampath')];
  paths.forEach(p=>{p.style.animation='none';p.style.opacity='.94';});
  const labels=[...bd.querySelectorAll('.beamlbl')];
  labels.forEach(label=>{label.style.animation='none';label.style.opacity='1';});

  celebTimers.push(setTimeout(()=>{
    plan.forEach(({sg,ln,len,start,dur})=>{
      ln.style.setProperty('--win-length',`${len}px`);
      ln.style.setProperty('--win-duration',`${dur}s`);
      ln.style.setProperty('--win-delay',`${start}s`);
      ln.style.removeProperty('stroke-dasharray');
      ln.style.removeProperty('stroke-dashoffset');
      ln.style.removeProperty('animation');
      ln.classList.add('win-draw');

      const label=bd.querySelector(`.beamlbl[data-seg="${sg.id}"]`);
      if(label){
        label.style.setProperty('--win-label-delay',`${start+dur*.55}s`);
        label.style.removeProperty('animation');
        label.style.removeProperty('opacity');
        label.classList.add('win-label');
      }
    });

    const pieces=new Map();
    plan.forEach(p=>{
      if(p.sg.viaPiece&&!pieces.has(p.sg.viaPiece)){
        pieces.set(p.sg.viaPiece,{start:p.arrival,dur:p.nodeTime});
      }
    });
    pieces.forEach(({start,dur},cell)=>{
      bd.querySelectorAll(`.placed[data-cell="${cell}"] .beampath`).forEach(path=>{
        const part=path.dataset.part;
        const delay=part==='out'?start+dur*.42:start;
        const pathDur=part==='in'?dur*.52:(part==='out'?dur*.58:dur);
        const len=Math.max(1,path.getTotalLength());
        path.style.setProperty('--win-length',`${len}px`);
        path.style.setProperty('--win-duration',`${Math.max(.08,pathDur)}s`);
        path.style.setProperty('--win-delay',`${delay}s`);
        path.style.removeProperty('animation');
        path.style.removeProperty('opacity');
        path.classList.add('win-draw');
      });
    });

    plan.filter(p=>p.sg.targetIndex>=0).forEach(p=>{
      celebTimers.push(setTimeout(()=>{
        bd.querySelector(`[data-target="${p.sg.targetIndex}"]`)?.classList.add('tlit');
      },p.end*1000));
    });
  },pause*1000));

  const lastArrival=Math.max(drawStart,...plan.filter(Boolean).map(p=>p.end));
  const T=(pause+lastArrival+.3)*1000;
  celebTimers.push(setTimeout(()=>{
    document.getElementById('splash').classList.add('show');
    confetti();
  },T));
  celebTimers.push(setTimeout(()=>{
    const L=LV[cur];
    /* Point de cours (chantier « Comprendre ») : à la PREMIÈRE victoire d'une
       découverte, le panneau s'insère entre « Lévé ! » et la fenêtre des soleils.
       Au rejeu il ne se réaffiche pas — bouton « Revoir le cours » sur sa carte. */
    /* DEUX MÉTIERS SÉPARÉS (lot B, 16/08). `dec` jalonne un monde ET enseigne ;
       `cours` enseigne SEULEMENT. `decouvertesMonde` ne regarde que `dec`, si bien
       qu'un niveau à `cours` ne peut verrouiller aucun monde — demande de Gwenael :
       « des cours qui expliquent ce qu'ils viennent faire, pas obligatoires pour
       passer à la suite ». C'est ce qui permet d'enseigner dans un CHAMP. */
    /* QUATRIÈME MÉTIER : le cours À LA CUEILLETTE (lot cueillette, 18/08).
       `coursFruits` ne s'affiche qu'après une victoire qui ramasse TOUS les fruits :
       l'élève vient de faire le geste (sa première addition, sur « Recoller les
       morceaux ») sans qu'on le lui impose — le cours le nomme à ce moment-là.
       Décision de Gwenael : « on n'est plus obligé de forcer, on affiche le cours
       quand il obtient les deux fruits ». Même registre save.cours : une seule fois,
       et le bouton « Revoir » de la carte le retrouve ensuite. */
    const idCours=L.dec||L.cours
      ||((L.coursFruits&&L.fruits.length&&sim.fruits.size>=L.fruits.length)?L.coursFruits:null);
    /* Relecture Codex n°5 (point 2) : Solèy fermé (403) ou code détaché PENDANT l'animation —
       la carte bloque le jeu : le cours de victoire n'est ni montré ni noté vu derrière elle. */
    const bloque=typeof jeuBloque==='function'&&jeuBloque();
    const coursANouveau=!bloque&&!!(idCours&&COURS[idCours]&&!save.cours[idCours]);
    if(coursANouveau)voirCours(idCours);
    const isLastOfWorld=niveauSuivant(cur)===null;
    const wSuiv=mondeSuivant(L.w);
    document.getElementById('splash').classList.remove('show');
    const e=etoiles(cur);
    document.getElementById('winstars').innerHTML=nomsSoleils(cur).map((nom,k)=>
      `<span role="img" class="${k<e?'gagne':''}" aria-label="${nom} : ${k<e?'soleil gagné':'pas encore'}">${soleilIco(k<e,28)}<b>${nom}</b></span>`).join('');
    /* « Lévé ! » et les trois soleils nommés disent tout, sauf qu'il reste des défis */
    const defis=defisAProposer(cur),dbt=document.getElementById('defibtn');   /* pas de bouton dans les ateliers */
    if(dbt){
      dbt.hidden=!defis.length;
      dbt.textContent=defis.length>1?'Essayer les défis':'Essayer le défi';
    }
    document.getElementById('winmsg').textContent=
      dbt&&defis.length?`Il reste ${defis.length} défi${defis.length>1?'s':''} dans ce monde.`:'';
    const nextLocked=isLastOfWorld&&wSuiv&&!mondeDeverrouille(wSuiv.id);
    const ici=mondeDeverrouille(L.w);   /* arrivé par un lien dans un monde fermé : c'est la carte qui suit */
    /* « Tu as fini Solèy » seulement quand TOUT est réussi (audit Codex D08 : en mode
       classe, gagner le dernier niveau l'annonçait avec 1/73 sur la carte) */
    const toutFini=LV.every((l,j)=>save.done[lvId(j)]);
    document.getElementById('nextbtn').textContent=
      isLastOfWorld?(wSuiv?(nextLocked?(ici?'Retour aux niveaux':'Retour à la carte'):'Monde suivant'):(toutFini?'Tu as fini Solèy ! Retour':'Retour à la carte')):'Niveau suivant';
    if(coursANouveau)montrerCours(idCours,true);
    else document.getElementById('winov').classList.add('show');
    celebrating=false;
  },T+2100));
}
function confetti(){
  const box=document.getElementById('boardbox');
  const colors=['#ffc94d','#ff6b57','#39d98a','#8fd0ff','#fff3c4','#e0324b'];
  for(let i=0;i<70;i++){
    const d=document.createElement('div');
    d.className='cf';
    d.style.left=(Math.random()*100)+'%';
    d.style.top='-20px';
    d.style.background=colors[i%colors.length];
    d.style.animationDuration=(1.3+Math.random()*1.3)+'s';
    d.style.animationDelay=(Math.random()*0.5)+'s';
    d.style.transform=`rotate(${Math.random()*360}deg)`;
    box.appendChild(d);
    setTimeout(()=>d.remove(),3500);
  }
}

