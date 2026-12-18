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
     tant qu'aucune pièce n'est posée. La première pièce posée la renvoie pour de bon
     jusqu'à la prochaine ouverture du niveau.
   - Seulement tant que le niveau n'est pas réussi : qui l'a déjà gagné sait le geste.
   - « Animations : non » ou prefers-reduced-motion : la main ne voyage pas, elle reste
     immobile, posée sur la case, avec la pièce en transparence — l'indice sans le
     mouvement.
   - Transform/opacity seulement (SOLEY.md §6). Positions recalculées à chaque tour :
     un téléphone qu'on tourne ne laisse pas la main glisser vers une case périmée. */
const MAIN_GUIDE={niveau:0,cycle:3400,pause:900,reprise:1600};
let mainG=null;
function mainGuideSVG(){
  /* LA MAIN DES TUTORIELS (18/12/2026, Gwenael : « tu regardes ce qui est fait en
     ligne et tu copies ») : le pictogramme de main qui montre du doigt, tel que les
     jeux sur téléphone l'utilisent — Material Symbols « pan_tool_alt », de Google,
     licence Apache 2.0 (github.com/google/material-design-icons). Blanche, cernée
     de sombre pour se lire sur le lagon comme sur la boîte. Le bout de l'index est en
     (340,-880) dans la boîte 0 -960 960 960 (voir .mg-main dans soley.css). */
  return `<svg viewBox="0 -960 960 960" aria-hidden="true"><path fill="#fff" stroke="#1d2340"
    stroke-width="34" stroke-linejoin="round" paint-order="stroke" d="M398-120q-27 0-51.5-11.5T305-164L46-483l26-25q19-19 45-22t47 12l116 81v-403q0-17 11.5-28.5T320-880q17 0 28.5 11.5T360-840v320h80v-160q0-17 11.5-28.5T480-720q17 0 28.5 11.5T520-680v160h80v-120q0-17 11.5-28.5T640-680q17 0 28.5 11.5T680-640v120h80v-40q0-17 11.5-28.5T800-600q17 0 28.5 11.5T840-560v280q0 66-47 113t-113 47H398Z"/></svg>`;
}
function mainGuideActif(){
  return typeof cur!=='undefined'&&cur===MAIN_GUIDE.niveau&&
    document.getElementById('play').classList.contains('active')&&
    !Object.keys(state.placed).length&&!celebrating;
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
  window.removeEventListener('resize',mainG.resize);
  mainG=null;
}
/* où partir et où arriver, en pixels de la fenêtre (la main est en position:fixed) */
function mainGuidePoints(){
  const L=LV[MAIN_GUIDE.niveau],[ti,x,y]=L.sol[0];
  const chip=document.querySelector(`#toolbox .chip[data-i="${ti}"]`);
  if(!chip)return null;
  const cr=chip.getBoundingClientRect(), g=geoPlateau(), t=g.sc*CS;
  if(!cr.width||!t)return null;
  return {ti,t,a:{x:cr.left+cr.width/2,y:cr.top+cr.height*.42},
              b:{x:g.ox+(x+.5)*t,y:g.oy+(y+.5)*t}};
}
function tourMainGuide(){
  if(!mainG)return;
  if(!mainGuideActif()){
    /* une pièce posée : la main a fini son travail. Autre écran : elle s'en va aussi. */
    arreterMainGuide();return;
  }
  const P=mainGuidePoints();
  if(!P){mainG.t=setTimeout(tourMainGuide,400);return;}
  const {main,piece,case:cs}=mainG;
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
  if(i!==MAIN_GUIDE.niveau||save.done[lvId(i)]||typeof document.body.animate!=='function')return;
  const el=document.createElement('div');
  el.className='mainguide';el.setAttribute('aria-hidden','true');
  el.innerHTML=`<div class="mg-case"></div><div class="mg-piece"><svg viewBox="0 0 100 100">${
    pieceStatic(LV[i].tools[LV[i].sol[0][0]])}</svg></div><div class="mg-main">${mainGuideSVG()}</div>`;
  document.body.appendChild(el);
  mainG={el,main:el.querySelector('.mg-main'),piece:el.querySelector('.mg-piece'),case:el.querySelector('.mg-case')};
  /* un doigt sur l'écran : la main s'efface tout de suite et laisse faire l'élève */
  mainG.touche=()=>{
    if(!mainG)return;
    clearTimeout(mainG.t);
    (mainG.anims||[]).forEach(a=>a.cancel());mainG.anims=[];
    mainG.el.style.display='none';
    mainG.t=setTimeout(tourMainGuide,MAIN_GUIDE.reprise);
  };
  mainG.resize=()=>{if(mainG&&mainG.el.style.display!=='none'){clearTimeout(mainG.t);mainG.t=setTimeout(tourMainGuide,250);}};
  document.addEventListener('pointerdown',mainG.touche,true);
  window.addEventListener('resize',mainG.resize);
  /* le temps que le plateau prenne sa taille (relayout, boîte mesurée) */
  mainG.t=setTimeout(tourMainGuide,700);
}
