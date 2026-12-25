"use strict";
/* ===== LA PETITE MAIN DU PREMIER NIVEAU (socle pédagogique, 18/12/2026) =====
   Demande de Gwenael : au niveau 1 du lagon, une petite main animée PREND la pièce
   dans la boîte et la GLISSE jusqu'à la bonne case. Elle recommence tant que l'élève
   n'a rien posé, puis disparaît.
   - Le geste montré est le GLISSER (lot G) : c'est celui que les enfants tentent
     d'eux-mêmes, et celui que la consigne du niveau nomme en premier (« Tire le
     miroir… »). La case visée est celle de la solution de référence (`sol`).
   - La main ne touche à rien : `pointer-events:none`, aucune pièce posée pour de vrai,
     aucune écriture dans la sauvegarde. Elle se tait dès qu'un doigt touche l'écran
     (l'élève essaie : on ne lui coupe pas la route) et reprend après une courte pause
     tant qu'aucune pièce n'est posée.
   - Seulement tant que le niveau n'est pas réussi : qui l'a déjà gagné sait le geste.
   - « Animations : non » ou prefers-reduced-motion : la main ne voyage pas, elle reste
     immobile, posée sur la case, avec la pièce en transparence — l'indice sans le
     mouvement.
   - Transform/opacity seulement (SOLEY.md §6). Positions recalculées à chaque tour :
     un téléphone qu'on tourne ne laisse pas la main glisser vers une case périmée. */
/* ENLEVER UNE PIÈCE (25/12/2026, Gwenael : « dès le premier monde, on montre le geste comme on a montré le geste
   déplacé »). Aux deux premiers niveaux du lagon, une pièce posée ailleurs que dans la solution, et plus aucun
   geste pendant `attente` : la main la prend et la ramène dans la boîte. JAMAIS une pièce bien placée : on ne lui
   ferait pas défaire ce qui est juste. Dès qu'il a enlevé une pièce une fois (`pieceEnlevee`, ui.js), c'est fini.
   Au niveau 1, la boîte à nouveau pleine, la main remontre où poser le miroir. */
const MAIN_GUIDE={niveau:0,enlever:[0,1],attente:4000,cycle:3400,pause:900,reprise:1600};
let mainG=null;
function mainGuideSVG(){
  /* LA MAIN DES TUTORIELS (18/12/2026). Gwenael : « tu regardes ce qui est fait en
     ligne et tu copies », puis « demande à Codex de te la faire » : dessinée par Codex
     (GPT) sur son ordinateur, d'après les mains des tutoriels de jeux sur téléphone —
     vue de dos, index tendu, trois doigts repliés SERRÉS, pouce contre la paume.
     Retouche (Gwenael) : les doigts repliés un peu plus gros, le premier plus long.
     Le bout de l'index (bord du contour) est en (34,4) dans la boîte 100×100 (voir
     .mg-main dans soley.css). */
  return `<svg viewBox="0 0 100 100" aria-hidden="true" fill="#ffffff" stroke="#1d2340" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M35 96C35 88 34 85 28 79C22 73 19 67 18 61C17 56 13 51 17 47C20 44 24.5 46 27 50C26.7 43 26 36 26.4 30Q27 22 27 14C27 9 29.8 5.5 34 5.5C38.5 5.5 40.8 9 41 14L41.9 28C42.4 31.333 41.997 34.667 41.965 38C44 29.4 55.2 29.4 57.8 39.5C62 35.6 70.9 38.5 72.5 45C78.8 41.9 85.1 46 85.6 54.5C86.1 65 82.4 70.3 79.26 76.76C78.56 78.2 77.8 79.6 77 81C74 86 74 90 74 96Z"/>
    <path fill="none" stroke-width="2.1" d="M26 48.6C31 54 29 59 33 63M42.5 37Q41 40.5 42 51.5M57.3 38.5Q59.3 43.5 57.8 52.5M72.2 44Q73.5 49.5 72 55.5"/>
    <path fill="none" stroke-width="1.4" d="M30 16C30 11 30.5 10 34 10S38 11 38 16Q38 18.5 34 18.5T30 16ZM31 30Q34 28.5 37 30M46.4 56.5Q49.4 54.5 52.4 56M62.2 57.5Q65.2 56 67.2 57.5M75.8 60.5Q77.8 59.5 79.8 60.5"/>
  </svg>`;
}
/* la pièce à enlever : la première posée qui n'est pas dans la solution de référence */
function mainGuideMalPosee(){
  const p=Object.entries(state.placed).map(([k,v])=>({ti:v.ti,x:+k.split(',')[0],y:+k.split(',')[1]}));
  return p.find(q=>!LV[cur].sol.some(([ti,x,y])=>x===q.x&&y===q.y&&
    JSON.stringify(LV[cur].tools[ti])===JSON.stringify(LV[cur].tools[q.ti])));
}
/* le geste à montrer maintenant : 'poser', 'enlever', 'rien' (on attend), ou null (plus rien à montrer ici) */
function mainGuideGeste(){
  if(!mainG||cur!==mainG.niveau||celebrating||save.done[lvId(cur)]||
    !document.getElementById('play').classList.contains('active'))return null;
  if(tirage||document.querySelector('#hintov.show,#coursov.show'))return 'rien';
  if(!Object.keys(state.placed).length)return cur===MAIN_GUIDE.niveau?'poser':pieceEnlevee?null:'rien';
  if(pieceEnlevee)return cur===MAIN_GUIDE.niveau?'rien':null;
  return mainGuideMalPosee()&&performance.now()-mainG.dernier>MAIN_GUIDE.attente?'enlever':'rien';
}
function mainGuideBouge(){
  return animationsActives()&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function arreterMainGuide(){
  if(!mainG)return;
  clearTimeout(mainG.t);
  (mainG.anims||[]).forEach(a=>a.cancel());
  mainG.el.remove();
  document.removeEventListener('pointerdown',mainG.touche,true);
  document.removeEventListener('pointerup',mainG.leve,true);
  window.removeEventListener('resize',mainG.resize);
  mainG=null;
}
/* où partir et où arriver, en pixels de la fenêtre (la main est en position:fixed) */
function mainGuidePoints(enlever){
  const L=LV[cur],q=enlever?mainGuideMalPosee():null,[ti,x,y]=q?[q.ti,q.x,q.y]:L.sol[0];
  const chip=document.querySelector(`#toolbox .chip[data-i="${ti}"]`);
  if(!chip)return null;
  const cr=chip.getBoundingClientRect(), g=geoPlateau(), t=g.sc*CS;
  if(!cr.width||!t)return null;
  const boite={x:cr.left+cr.width/2,y:cr.top+cr.height*.42},plateau={x:g.ox+(x+.5)*t,y:g.oy+(y+.5)*t};
  /* `t` : la case où la pièce arrive, entourée de pointillés */
  return enlever?{ti,t:cr.width,a:plateau,b:boite}:{ti,t,a:boite,b:plateau};
}
function tourMainGuide(){
  if(!mainG)return;
  const geste=mainGuideGeste();
  if(!geste){arreterMainGuide();return;}   /* gagné, geste connu, ou autre écran : elle s'en va */
  if(geste==='rien'){
    (mainG.anims||[]).forEach(a=>a.cancel());mainG.anims=[];mainG.el.style.display='none';
    mainG.t=setTimeout(tourMainGuide,400);return;
  }
  const P=mainGuidePoints(geste==='enlever');
  if(!P){mainG.t=setTimeout(tourMainGuide,400);return;}
  const {main,piece,case:cs}=mainG;
  if(mainG.ti!==P.ti){mainG.ti=P.ti;piece.innerHTML=`<svg viewBox="0 0 100 100">${pieceStatic(LV[cur].tools[P.ti])}</svg>`;}
  const pz=Math.round(Math.max(40,Math.min(P.t*.9,80)));
  piece.style.width=piece.style.height=pz+'px';
  cs.style.width=cs.style.height=Math.round(P.t)+'px';
  const at=p=>`translate(${p.x}px,${p.y}px)`;
  const caseAt=`translate(${P.b.x-P.t/2}px,${P.b.y-P.t/2}px)`;
  /* la pièce est un peu au-dessus et à gauche du doigt, comme tenue */
  const pieceAt=p=>`translate(${p.x-pz*.62}px,${p.y-pz*.72}px)`;
  mainG.el.style.display='block';
  (mainG.anims||[]).forEach(a=>a.cancel());
  if(!mainGuideBouge()){
    /* sans mouvement : tout est posé à l'arrivée, rien ne bouge */
    main.style.transform=at(P.b);main.style.opacity='1';
    piece.style.transform=`translate(${P.b.x-pz/2}px,${P.b.y-pz/2}px)`;piece.style.opacity='.55';
    cs.style.transform=caseAt;cs.style.opacity='1';
    mainG.anims=[];
    mainG.t=setTimeout(tourMainGuide,800);   /* on surveille seulement la première pièce */
    return;
  }
  const D=MAIN_GUIDE.cycle, ease='cubic-bezier(.45,.05,.35,1)';
  const opt={duration:D,fill:'both',easing:'linear'};
  /* 0 → 12 % : la main arrive sur la pièce et appuie ; 12 → 22 % : elle la prend ;
     22 → 62 % : elle glisse ; 62 → 72 % : elle lâche ; 72 → 100 % : elle s'efface. */
  mainG.anims=[
    main.animate([
      {offset:0,transform:at({x:P.a.x+18,y:P.a.y+26})+' scale(1)',opacity:0},
      {offset:.1,transform:at(P.a)+' scale(1)',opacity:1},
      {offset:.16,transform:at(P.a)+' scale(.86)',opacity:1},
      {offset:.22,transform:at(P.a)+' scale(.86)',opacity:1,easing:ease},
      {offset:.62,transform:at(P.b)+' scale(.86)',opacity:1},
      {offset:.7,transform:at(P.b)+' scale(1)',opacity:1},
      {offset:.86,transform:at({x:P.b.x+14,y:P.b.y+20})+' scale(1)',opacity:0},
      {offset:1,transform:at({x:P.b.x+14,y:P.b.y+20})+' scale(1)',opacity:0}],opt),
    piece.animate([
      {offset:0,transform:pieceAt(P.a),opacity:0},
      {offset:.16,transform:pieceAt(P.a),opacity:0},
      {offset:.22,transform:pieceAt(P.a),opacity:.92,easing:ease},
      {offset:.62,transform:pieceAt(P.b),opacity:.92},
      {offset:.7,transform:`translate(${P.b.x-pz/2}px,${P.b.y-pz/2}px)`,opacity:.92},
      {offset:.88,transform:`translate(${P.b.x-pz/2}px,${P.b.y-pz/2}px)`,opacity:0},
      {offset:1,transform:`translate(${P.b.x-pz/2}px,${P.b.y-pz/2}px)`,opacity:0}],opt),
    cs.animate([
      {offset:0,transform:caseAt,opacity:0},
      {offset:.4,transform:caseAt,opacity:0},
      {offset:.55,transform:caseAt,opacity:1},
      {offset:.8,transform:caseAt,opacity:1},
      {offset:.92,transform:caseAt,opacity:0},
      {offset:1,transform:caseAt,opacity:0}],opt)];
  mainG.t=setTimeout(tourMainGuide,D+MAIN_GUIDE.pause);
}
function lancerMainGuide(i){
  arreterMainGuide();
  if(!(i===MAIN_GUIDE.niveau||MAIN_GUIDE.enlever.includes(i)&&!pieceEnlevee)||save.done[lvId(i)]||typeof document.body.animate!=='function')return;
  const el=document.createElement('div');
  el.className='mainguide';el.setAttribute('aria-hidden','true');
  el.style.display='none';
  el.innerHTML=`<div class="mg-case"></div><div class="mg-piece"></div><div class="mg-main">${mainGuideSVG()}</div>`;
  document.body.appendChild(el);
  mainG={el,niveau:i,dernier:performance.now(),main:el.querySelector('.mg-main'),piece:el.querySelector('.mg-piece'),case:el.querySelector('.mg-case')};
  /* un doigt sur l'écran : la main s'efface tout de suite et laisse faire l'élève */
  mainG.touche=()=>{
    if(!mainG)return;
    mainG.dernier=performance.now();
    clearTimeout(mainG.t);
    (mainG.anims||[]).forEach(a=>a.cancel());mainG.anims=[];
    mainG.el.style.display='none';
    mainG.t=setTimeout(tourMainGuide,MAIN_GUIDE.reprise);
  };
  mainG.resize=()=>{if(mainG&&mainG.el.style.display!=='none'){clearTimeout(mainG.t);mainG.t=setTimeout(tourMainGuide,250);}};
  mainG.leve=()=>{if(mainG)mainG.dernier=performance.now();};
  document.addEventListener('pointerdown',mainG.touche,true);
  document.addEventListener('pointerup',mainG.leve,true);
  window.addEventListener('resize',mainG.resize);
  /* le temps que le plateau prenne sa taille (relayout, boîte mesurée) */
  mainG.t=setTimeout(tourMainGuide,700);
}
/* LA MAIN DE LA CARTE (25/12/2026, essai du père de Gwenael : « première fois qu'il arrive sur l'écran, il faut lui
   montrer le petit doigt et cliquer sur le premier monde »). Aucun niveau du jeu réussi et aucun monde encore ouvert :
   la main touche le médaillon du lagon. Elle est posée SUR la carte et la suit quand on la fait défiler ; elle ne gêne
   aucun toucher et part dès qu'il entre dans un monde. ui.js l'appelle à chaque dessin de la carte ; le premier dessin
   a lieu avant ce fichier, d'où l'appel ci-dessous. */
function mainDeLaCarte(){
  document.querySelectorAll('.cartemain').forEach(e=>e.remove());
  const m=document.querySelector('.wrow[data-w="lagon"] .medaille');
  if(!m||modeClasse||mondeVisite||LV.some((l,i)=>save.done[lvId(i)]))return;
  const d=document.createElement('span');
  d.className='cartemain';d.setAttribute('aria-hidden','true');d.innerHTML=mainGuideSVG();
  m.appendChild(d);
}
mainDeLaCarte();
