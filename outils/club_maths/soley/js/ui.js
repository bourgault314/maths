"use strict";
/* ===== Écrans ===== */
function show(id){
  document.querySelectorAll('.screen').forEach(e=>e.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.body.classList.toggle('horsjeu',id!=='play');
  window.scrollTo(0,0);
}
let curWorld='lagon';
function fruitMini(type){
  return `<svg width="15" height="15" viewBox="14 14 72 72" style="vertical-align:-2px"><g transform="translate(50,50) scale(.85)">${(FRUITS[type]||FRUITS.letchi)(false)}</g></svg>`;
}
function renderHome(){
  const totF=LV.reduce((a,l)=>a+l.fruits.length,0);
  const gotF=LV.reduce((a,l,i)=>a+(save.fruits[lvId(i)]||0),0);
  const nd=LV.map((l,i)=>i).filter(i=>save.done[lvId(i)]).length;
  const totE=LV.reduce((a,l,i)=>a+etoiles(i),0);
  document.getElementById('hometot').innerHTML=
    `<span>✔ ${nd}/${LV.length} niveaux</span><span>${soleilIco(true,15)} ${totE}/${LV.length*3} petits soleils</span><span>${fruitMini('letchi')} ${gotF}/${totF} fruits péi</span>`;
  const icons={
    lagon:`<clipPath id="icolagon"><rect width="46" height="46" rx="7"/></clipPath><g clip-path="url(#icolagon)">
      <rect width="46" height="46" fill="#1b6ea8"/>
      <path d="M0 17 q5 -3 9 0 t9 0 t9 0 t9 0 t10 0 v4 H0Z" fill="#eef8fb"/>
      <rect y="20" width="46" height="16" fill="#5fd3c8"/>
      <rect y="35" width="46" height="11" fill="#f0dda8"/>
      <ellipse cx="12" cy="27" rx="5" ry="3.2" fill="#2b9d92"/>
      <ellipse cx="30" cy="30.5" rx="3.6" ry="2.4" fill="#2b9d92"/></g>`,
    canne:`<line x1="13" y1="43" x2="16" y2="9" stroke="#c9a83a" stroke-width="5" stroke-linecap="round"/>
      <line x1="24" y1="43" x2="24" y2="6" stroke="#7fb648" stroke-width="5" stroke-linecap="round"/>
      <line x1="35" y1="43" x2="32" y2="9" stroke="#8fbf4d" stroke-width="5" stroke-linecap="round"/>
      <path d="M16 9 Q8 4 3 8 M16 9 Q22 2 28 4 M24 6 Q30 0 37 2 M32 9 Q39 3 44 7" fill="none" stroke="#4e8a34" stroke-width="3" stroke-linecap="round"/>
      <path d="M14 33 h5 M24 29 h5 M33 31 h5 M15 21 h4 M24 17 h5 M33 19 h4" stroke="#5d4326" stroke-width="2.4"/>`,
    /* une FOUGÈRE arborescente, pas un sapin (œil de Gwenael, 16/08) : l'icône doit
       montrer ce que le monde dessine, comme celle du lagon montre ses bandes d'eau */
    foret:`<path d="M20 43 L21.4 24 L24.6 24 L26 43 Z" fill="#5a4327"/>
      <g stroke="#1e4a25" stroke-width="5.5" fill="none" stroke-linecap="round">
        <path d="M23 24 Q12 21 5 28"/><path d="M23 24 Q15 13 10 12"/>
        <path d="M23 24 Q23 13 23 6"/><path d="M23 24 Q31 13 36 12"/>
        <path d="M23 24 Q34 21 41 28"/></g>
      <g stroke="#4faf4f" stroke-width="2.8" fill="none" stroke-linecap="round">
        <path d="M23 24 Q12 21 5 28"/><path d="M23 24 Q15 13 10 12"/>
        <path d="M23 24 Q23 13 23 6"/><path d="M23 24 Q31 13 36 12"/>
        <path d="M23 24 Q34 21 41 28"/></g>`,
    volcan:`<polygon points="23,6 42,42 4,42" fill="#5a4a52"/><polygon points="23,6 30,20 16,20" fill="#ff6b3d"/>`,
    pitons:`<polygon points="12,42 20,10 28,42" fill="#7a6a72"/><polygon points="26,42 34,18 42,42" fill="#5a4a52"/>`,
    soleils:`<circle cx="16" cy="18" r="10" fill="#ffc94d"/><circle cx="34" cy="30" r="7" fill="#ffdf8e"/>`,
    marche:`<rect x="6" y="18" width="34" height="22" rx="3" fill="#f0e3cd"/><polygon points="4,20 23,6 42,20" fill="#e0324b"/>`,
    tunnels:`<path d="M4 42V25C4 12 12 4 23 4s19 8 19 21v17Z" fill="#7a6a72"/>
      <path d="M11 42V27c0-9 5-15 12-15s12 6 12 15v15Z" fill="#16223f"/>
      <path d="M9 18l4 2-3 4M34 14l-4 3 3 3" fill="none" stroke="#5a4a52" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M13 34h5v-6h6v-7h7v8h3" fill="none" stroke="#ffc94d" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    mafate:`<polygon points="8,42 16,12 24,42" fill="#5a4a52"/><polygon points="20,42 30,6 40,42" fill="#443640"/><circle cx="30" cy="10" r="4" fill="#ffc94d"/>`
  };
  const cadenas=`<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="4.5" y="11" width="15" height="10" rx="2.6" fill="currentColor"/></svg>`;
  document.getElementById('wlist').innerHTML=
    (modeClasse?'<div class="classebadge">Mode classe : tous les mondes sont ouverts.</div>':'')+
    WORLDS.map((w,wi)=>{
    const idxs=LV.map((l,i)=>i).filter(i=>LV[i].w===w.id);
    const nd2=idxs.filter(i=>save.done[lvId(i)]).length;
    const pct=Math.round(100*nd2/idxs.length);
    const ouvert=mondeDeverrouille(w.id);
    /* un monde peut avoir DEUX portes depuis le chemin de l'école : on les annonce
       toutes, séparées par « ou » — sinon l'élève qui a suivi les écoles ne
       comprendrait pas pourquoi la porte s'ouvre */
    const porte=pid=>{
      const pw=WORLDS.find(w=>w.id===pid), s=seuilDe(pid), nb=decouvertesMonde(pid).length;
      return `Réussis ${s} niveaux de « ${pw.label} » (${reussisMonde(pid)}/${s})`+
        (nb?`, dont ses ${nb} découvertes (${decouvertesReussies(pid)}/${nb})`:'');
    };
    const cond=ouvert?'':`<span class="wcond">${cadenas} ${portesDeMonde(w.id).map(porte).join(' — ou ')}</span>`;
    return `<button class="wrow ${ouvert?'':'locked'}" data-w="${w.id}" ${ouvert?'':'aria-disabled="true"'}>
      <svg class="wico" width="46" height="46" viewBox="0 0 46 46">${icons[w.id]||''}</svg>
      <span class="winfo">
        <span class="wname">${w.label}</span>
        <span class="wsub">${w.blurb}</span>${cond}
        <span class="pal">${w.pal}</span>
        <span class="wbar"><span class="wbarfill" style="width:${pct}%"></span></span>
      </span>
      <span class="wcount">${ouvert?`${nd2}/${idxs.length}`:cadenas}</span>
    </button>`;
  }).join('');
  document.querySelectorAll('.wrow').forEach(bt=>bt.addEventListener('click',()=>{
    if(bt.classList.contains('locked')){
      bt.classList.remove('shake');void bt.offsetWidth;bt.classList.add('shake');return;
    }
    openWorld(bt.dataset.w);
  }));
}
function openWorld(wid){
  if(!mondeDeverrouille(wid)){renderHome();show('home');return;}
  curWorld=wid;
  const w=WORLDS.find(x=>x.id===wid);
  document.getElementById('lvwname').textContent=`${w.label} · ${w.pal}`;
  document.getElementById('lvwblurb').textContent=w.blurb;
  document.getElementById('stlegende').innerHTML=
    `<span>${soleilRang(1,1,11)} réussi</span><span>${soleilRang(2,2,11)} tous les fruits</span><span>${soleilRang(3,3,11)} nombre de pièces minimal</span>`;
  const idxs=LV.map((l,i)=>i).filter(i=>LV[i].w===wid);
  const ftype=FRW[wid];
  /* Dès qu'un « Revoir le cours » existe dans le monde, l'espace du bouton est
     réservé sous TOUTES les cartes : toutes les cases gardent la même taille
     (retour de Gwenael, 14/08). */
  /* LOT D : `intro` compte aussi — une explication d'entrée se relit depuis la carte */
  /* LOT CUEILLETTE (18/08) : `coursFruits` aussi, mais seulement une fois MÉRITÉ
     (save.cours) — le bouton « Revoir » ne doit pas offrir un cours que les deux
     goyaviers n'ont pas encore payé. Le mode classe, lui, ouvre tout. */
  const piedCours=idxs.some(i=>(LV[i].dec||LV[i].cours||LV[i].intro
    ||(LV[i].coursFruits&&(save.cours[LV[i].coursFruits]||modeClasse)))&&(save.done[lvId(i)]||modeClasse));
  document.getElementById('lvgrid').innerHTML=idxs.map((gi,li)=>{
    const done=save.done[lvId(gi)];
    const e=etoiles(gi);
    const nf=LV[gi].fruits.length, gf=save.fruits[lvId(gi)]||0;
    const cueille=LV[gi].coursFruits&&(save.cours[LV[gi].coursFruits]||modeClasse)?LV[gi].coursFruits:null;
    const dec=LV[gi].dec, idc=dec||LV[gi].cours||LV[gi].intro||cueille;
    /* niveau-découverte : badge sur la carte, et « Revoir le cours » une fois le
       niveau réussi (le mode classe ouvre aussi les cours — chantier « Comprendre »).
       LOT B : un niveau à `cours` porte le bouton mais PAS le badge — le badge annonce
       un jalon du monde, et celui-là n'en est pas un. */
    return `<div class="lvcell">
      <button class="lvcard ${done?'done':''}" data-i="${gi}">
        ${dec?`<span class="lvdec" title="Niveau-découverte">${decouverteIco(15)}</span>`:''}
        <div class="num">${li+1}</div>
        <div class="st">${soleilRang(e)}${nf?`<span class="stf">${fruitMini(ftype)}${gf}/${nf}</span>`:''}</div>
      </button>
      ${piedCours?`<div class="lvpied">${idc&&(done||modeClasse)?`<button class="lvcours" data-cours="${idc}" type="button">Revoir le cours</button>`:''}</div>`:''}
    </div>`;
  }).join('');
  document.querySelectorAll('.lvcard').forEach(bt=>bt.addEventListener('click',()=>openLevel(+bt.dataset.i)));
  document.querySelectorAll('.lvcours').forEach(bt=>bt.addEventListener('click',
    ()=>montrerCours(bt.dataset.cours,false,LV.some(l=>l.intro===bt.dataset.cours))));
  show('lvscreen');
}
function openLevel(i){
  clearCeleb();
  cur=i;state.placed={};state.sel=null;overlayShown=false;hintShown=false;
  document.getElementById('winov').classList.remove('show');
  document.getElementById('hintov').classList.remove('show');
  document.getElementById('coursov').classList.remove('show');
  document.getElementById('hintbtn').style.display=(LV[i].hint||CALC[LV[i].name])?'':'none';
  const w=WORLDS.find(x=>x.id===LV[i].w);
  const local=LV.map((l,j)=>j).filter(j=>LV[j].w===LV[i].w).indexOf(i)+1;
  document.getElementById('play').style.setProperty('--board-ratio',`${LV[i].cols} / ${LV[i].rows}`);
  document.getElementById('pname').innerHTML=`${LV[i].name}<small>${w.label} · niveau ${local}</small>`;
  /* la consigne est la PREMIÈRE fraction que l'élève lit : même écriture étagée
     que les maisons, les rayons et les cours (14/08) */
  document.getElementById('introline').innerHTML=texteMath(LV[i].sub);
  const dl=document.getElementById('defiline');
  if(save.done[lvId(i)]){
    const par=parNiveau(i);
    dl.textContent=`Défi de maîtrise : réussis avec au plus ${par} pièce${par>1?'s':''}.`;
    dl.style.display='block';
  }else dl.style.display='none';
  majAstuceRotation();
  show('play');
  tailleBoite();  /* la boîte se mesure une fois l'écran de jeu affiché */
  redraw();
  relayout();
  /* EXPLICATION D'ENTRÉE (lot D, 16/08). Demande de Gwenael sur les portes orientées :
     « ce ne serait pas vraiment un cours, ce serait une explication au début ». Un
     point de cours s'ouvre APRÈS la victoire — trop tard pour une règle de plateau,
     que l'élève doit connaître avant de poser sa première pièce. `intro:'<id>'`
     ouvre le même panneau à l'ARRIVÉE sur le niveau, une seule fois par élève.
     Mémorisé dans `save.cours`, le même registre que les points de cours : celui qui
     l'a déjà lue ne la revoit pas, et le bouton « Revoir » du monde la retrouve. */
  const intro=LV[i].intro;
  if(intro&&COURS[intro]&&!save.cours[intro]){
    save.cours[intro]=true;persist();montrerCours(intro,false,true);
  }
}
function renderToolbox(){
  const L=LV[cur],tb=document.getElementById('toolbox');
  const usedIdx=new Set(Object.values(state.placed).map(p=>p.ti));
  tb.innerHTML=L.tools.map((d,i)=>
    `<button type="button" class="chip ${usedIdx.has(i)?'used':''} ${state.sel===i?'sel':''}" data-i="${i}" aria-pressed="${state.sel===i}">
       <svg viewBox="0 0 100 100" aria-hidden="true">${pieceStatic(d)}</svg><span>${PNAME[d.t]}</span></button>`).join('');
  tb.querySelectorAll('.chip').forEach(ch=>{
    ch.addEventListener('click',()=>{
      /* un clic qui SUIT un glissement ne doit pas re-basculer la sélection :
         la pièce vient d'être posée, le geste est fini. */
      if(apresTirage){apresTirage=false;return;}
      const i=+ch.dataset.i;
      state.sel=state.sel===i?null:i;
      renderToolbox();
    });
    ch.addEventListener('pointerdown',debutTirage);
  });
  tailleBoite();
}
/* L'astuce « Tourne ton téléphone » ne s'affiche que là où elle sert : téléphone
   en portrait (petit côté < 500 px) et grand plateau (≥ 10 colonnes, des cases
   de moins de ~38 px). La phrase sur Safari ne vaut que pour l'iPhone. Avant le
   17/12/2026 elle s'affichait aussi sur Android, sur tablette et sur ordinateur. */
function majAstuceRotation(){
  const rh=document.getElementById('rotatehint');
  const ua=navigator.userAgent;
  const iphone=/iPhone|iPod/.test(ua);
  const telephone=Math.min(window.innerWidth,window.innerHeight)<500;
  const utile=telephone&&LV[cur].cols>=10&&window.innerHeight>window.innerWidth;
  rh.textContent=iphone
    ?'Tourne ton téléphone, puis masque la barre d’outils Safari pour agrandir le plateau.'
    :'Tourne ton téléphone pour agrandir le plateau.';
  rh.style.display=utile?'block':'none';
}
/* Taille des pièces de la boîte : la plus grande qui laisse toute la boîte visible
   sans défilement (paysage : la colonne de droite ; portrait : l'écran sous le
   plateau). Entre 58 px (l'ancienne taille, plancher) et 104 px. */
function tailleBoite(){
  const tb=document.getElementById('toolbox');
  const play=document.getElementById('play');
  if(!tb||!play.classList.contains('active'))return;
  const n=tb.children.length;if(!n)return;
  const css=getComputedStyle(tb),px=v=>Number.parseFloat(v)||0;
  const gap=px(css.columnGap||css.gap)||8;
  const W=tb.clientWidth-px(css.paddingLeft)-px(css.paddingRight);
  const land=window.matchMedia('(orientation:landscape)').matches;
  let H;
  if(land){
    const pr=document.getElementById('playright');
    const prc=getComputedStyle(pr);
    let autres=0,nb=0;
    for(const el of pr.children){
      if(el===tb||el.offsetParent===null)continue;
      autres+=el.id==='status'?Math.max(36,el.offsetHeight):el.offsetHeight;nb++;
    }
    H=pr.clientHeight-px(prc.paddingTop)-px(prc.paddingBottom)-autres-nb*(px(prc.rowGap||prc.gap)||8)
      -px(css.paddingTop)-px(css.paddingBottom);
  }else{
    /* portrait : la place réellement libre sous le plateau (la ligne d'état
       garde une ligne), et jamais plus de deux rangées de grandes pièces */
    const haut=tb.getBoundingClientRect().top+window.scrollY;
    const st=document.getElementById('status');
    H=Math.min(window.innerHeight-haut-px(css.paddingTop)-px(css.paddingBottom)-Math.min(44,Math.max(22,st?st.offsetHeight:0))-16,
      2*104*1.12+gap);
  }
  /* plancher : 58 px (l'ancienne taille) tant que ça tient, jusqu'à 46 px sinon */
  let s=46;
  for(let t=104;t>=46;t-=2){
    const cols=Math.floor((W+gap)/(t+gap));if(cols<1)continue;
    const rows=Math.ceil(n/cols);
    if(rows*t*1.12+(rows-1)*gap<=H){s=t;break;}
  }
  tb.style.setProperty('--chip',s+'px');
}

/* ===== Géométrie du plateau, partagée par le clic ET le glisser ===== */
function geoPlateau(){
  const bd=document.getElementById('board'),L=LV[cur];
  const r=bd.getBoundingClientRect();
  const W=L.cols*CS,H=L.rows*CS;
  const sc=Math.min(r.width/W,r.height/H);
  /* le SVG est en letterbox dans sa boîte : on retrouve l'origine du dessin */
  return {r,sc,ox:r.left+(r.width-W*sc)/2,oy:r.top+(r.height-H*sc)/2,L};
}
function caseSous(cx,cy){
  const g=geoPlateau();
  const x=Math.floor((cx-g.ox)/(g.sc*CS)), y=Math.floor((cy-g.oy)/(g.sc*CS));
  if(x<0||y<0||x>=g.L.cols||y>=g.L.rows)return null;
  return {x,y};
}
function caseOccupee(x,y){
  const L=LV[cur];
  return L.suns.some(su=>su.x===x&&su.y===y)||L.rocks.some(r2=>r2[0]===x&&r2[1]===y)||
    L.targets.some(t=>t.x===x&&t.y===y)||L.fruits.some(f=>f[0]===x&&f[1]===y)||
    (L.gates||[]).some(g=>g.x===x&&g.y===y)||(L.fixed||[]).some(f=>f[1]===x&&f[2]===y);
}
function refuser(){
  const bb=document.getElementById('boardbox');
  bb.classList.remove('shake');void bb.offsetWidth;bb.classList.add('shake');
}
function poserPiece(x,y,ti){
  if(caseOccupee(x,y)){refuser();return false;}
  state.placed[x+','+y]={def:LV[cur].tools[ti],ti};
  state.sel=null;redraw();
  return true;
}
function boardClick(ev){
  if(celebrating)return;
  if(apresTirage){apresTirage=false;return;}
  const c=caseSous(ev.clientX,ev.clientY);
  if(!c)return;
  const k=c.x+','+c.y;
  if(state.placed[k]){delete state.placed[k];state.sel=null;overlayShown=false;redraw();return;}
  if(state.sel===null)return;
  poserPiece(c.x,c.y,state.sel);
}

/* ===== GLISSER-DÉPOSER (lot G, 16/08) =====
   Observation d'élèves rapportée par Gwenael : ses petits cousins, sur téléphone, ont
   tous eu le même réflexe — PRENDRE la pièce et la TIRER sur le plateau — alors que le
   jeu attendait deux clics. Les deux gestes coexistent maintenant, et c'est le
   MOUVEMENT qui les départage :
     · un toucher qui ne bouge pas (moins de SEUIL pixels) → rien de neuf, le `click`
       fait son travail exactement comme avant, pas une ligne de moins ;
     · un toucher qui dépasse le seuil → un glissement, et le `click` qui suivrait est
       étouffé pour que la pièce ne se déselectionne pas dans la foulée.
   Pointer Events : souris, doigt et stylet passent par le même chemin. L'étouffement
   se fait par un DRAPEAU consommé par le premier gestionnaire de clic qui le voit —
   pas par une minuterie, qui avalerait un jour un vrai clic. */
const SEUIL_TIRAGE=10;
let tirage=null, apresTirage=false;
function surlignerCase(c){
  const el=document.getElementById('cible');
  if(!el)return;
  if(!c){el.style.display='none';return;}
  const g=geoPlateau(), bb=document.getElementById('boardbox').getBoundingClientRect();
  const t=g.sc*CS;
  el.style.display='block';
  el.style.left=(g.ox-bb.left+c.x*t)+'px';
  el.style.top=(g.oy-bb.top+c.y*t)+'px';
  el.style.width=el.style.height=t+'px';
  el.classList.toggle('non',caseOccupee(c.x,c.y));
}
function finTirage(){
  if(tirage&&tirage.fantome)tirage.fantome.remove();
  surlignerCase(null);
  document.body.classList.remove('entirage');
  tirage=null;
}
function debutTirage(ev){
  if(celebrating||ev.button)return;
  apresTirage=false;                       /* jamais de drapeau qui traîne */
  tirage={i:+ev.currentTarget.dataset.i,x0:ev.clientX,y0:ev.clientY,actif:false};
}
/* DÉPLACER une pièce DÉJÀ POSÉE (17/08, demande de Gwenael). La difficulté qu'il a
   pointée : sur le plateau, le clic veut déjà dire « enlève-la ». Comment dire
   « déplace-la » sans lui prendre sa place ?
   Réponse : la MÊME règle que le lot G, et c'est ce qui rend le geste apprenable —
   le MOUVEMENT tranche. Un clic net sur une pièce posée l'enlève, exactement comme
   depuis toujours ; la TIRER la décolle et la repose ailleurs. Aucun vocabulaire
   nouveau, et le retrait n'a pas changé d'une ligne. */
function debutTiragePlateau(ev){
  if(celebrating||ev.button)return;
  const c=caseSous(ev.clientX,ev.clientY);
  if(!c)return;
  const p=state.placed[c.x+','+c.y];
  if(!p)return;                            /* case vide : il n'y a rien à prendre */
  apresTirage=false;
  tirage={i:p.ti,x0:ev.clientX,y0:ev.clientY,actif:false,depuis:c};
}
document.addEventListener('pointermove',ev=>{
  if(!tirage)return;
  if(!tirage.actif){
    if(Math.hypot(ev.clientX-tirage.x0,ev.clientY-tirage.y0)<SEUIL_TIRAGE)return;
    tirage.actif=true;
    state.sel=tirage.i;
    if(tirage.depuis){
      /* une pièce prise SUR le plateau se DÉCOLLE tout de suite : sans ça on
         traînerait un fantôme au-dessus de la pièce restée en place, et le rayon
         continuerait de la traverser */
      delete state.placed[tirage.depuis.x+','+tirage.depuis.y];
      overlayShown=false;                   /* la figure change : la victoire se réarme */
      redraw();                             /* redraw rafraîchit aussi la boîte */
    }else renderToolbox();                  /* la pièce est prise : la boîte le montre */
    const f=document.createElement('div');
    f.className='fantome';
    f.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true">${pieceStatic(LV[cur].tools[tirage.i])}</svg>`;
    document.body.appendChild(f);
    tirage.fantome=f;
    document.body.classList.add('entirage');
  }
  tirage.fantome.style.left=ev.clientX+'px';
  tirage.fantome.style.top=ev.clientY+'px';
  surlignerCase(caseSous(ev.clientX,ev.clientY));
});
document.addEventListener('pointerup',ev=>{
  if(!tirage)return;
  const actif=tirage.actif, i=tirage.i, depuis=tirage.depuis;
  finTirage();
  if(!actif)return;                        /* simple toucher : on laisse faire le clic */
  apresTirage=true;
  const c=caseSous(ev.clientX,ev.clientY);
  /* Une pièce venue du PLATEAU ne se perd jamais : tout refus la remet d'où elle
     vient. L'enlever a déjà son geste à elle — le clic —, donc un glissement raté ne
     doit surtout pas effacer le travail de l'élève. */
  const remettre=()=>{
    if(depuis)state.placed[depuis.x+','+depuis.y]={def:LV[cur].tools[i],ti:i};
    state.sel=null;redraw();
  };
  if(c&&state.placed[c.x+','+c.y]){refuser();remettre();return;}
  if(c){if(!poserPiece(c.x,c.y,i))remettre();return;}
  if(depuis){remettre();return;}            /* lâchée hors du plateau : elle rentre chez elle */
  state.sel=null;renderToolbox();           /* venue de la boîte : on la repose */
});
document.addEventListener('pointercancel',finTirage);
document.getElementById('board').addEventListener('click',boardClick);
document.getElementById('board').addEventListener('pointerdown',debutTiragePlateau);
document.getElementById('resetbtn').addEventListener('click',()=>{
  clearCeleb();state.placed={};state.sel=null;overlayShown=false;
  document.getElementById('winov').classList.remove('show');redraw();});
document.getElementById('hintbtn').addEventListener('click',()=>{
  const L=LV[cur];
  let html=L.hint?`<div id="hinttext">${texteMath(L.hint)}</div>`:'';
  const lines=CALC[L.name]||[];
  if(lines.length){
    html+=`<div class="href"><svg viewBox="0 0 340 52" aria-label="Le rayon entier vaut 1">${sSun(24,31,[1,1])}${sBeam(40,31,206,31,[1,1])}${sLbl(122,14,'1',fcol([1,1]))}<text x="216" y="36" class="sref">le rayon entier</text></svg></div>`;
    lines.forEach(line=>{html+=calcLineHTML(line);});
  }
  document.getElementById('hintbody').innerHTML=html;
  document.getElementById('hintov').classList.add('show');
  const card=document.getElementById('hintcard');
  card.scrollTop=0;
  card.focus({preventScroll:true});
});
document.getElementById('hintclose').addEventListener('click',()=>{
  document.getElementById('hintov').classList.remove('show');
  document.getElementById('hintbtn').focus();
});
document.getElementById('hintov').addEventListener('click',ev=>{
  if(ev.target.id==='hintov')document.getElementById('hintclose').click();
});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&document.getElementById('hintov').classList.contains('show'))document.getElementById('hintclose').click();
});
/* Point de cours : « J'ai compris ! » ferme (et enchaîne sur la fenêtre des soleils
   après une victoire). Pas de fermeture au clic sur le fond : on ne quitte pas un
   cours par mégarde. La relecture passe par « Revoir le cours » sur la carte du
   niveau — le bouton « Revoir » du panneau a disparu avec l'animation (14/08). */
document.getElementById('coursok').addEventListener('click',fermerCours);
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&document.getElementById('coursov').classList.contains('show'))fermerCours();
});

/* Plein écran natif quand le navigateur le permet, aide honnête dans les autres cas. */
(function(){
  const fsbtn=document.getElementById('fsbtn');
  /* Toute la PAGE passe en plein écran, pas seulement #play : le point de cours
     (#coursov) et « D'où vient Solèy ? » vivent hors de #play, et en plein écran
     d'élément ils restaient invisibles derrière — le cours s'ouvrait sans se voir
     et le plateau ne répondait plus (retour de classe, 17/12/2026). */
  const target=document.documentElement;
  const requestFS=target.requestFullscreen||target.webkitRequestFullscreen;
  const exitFS=document.exitFullscreen||document.webkitExitFullscreen;
  const standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
  const ua=navigator.userAgent;
  const safariIPhone=/iPhone|iPod/.test(ua)&&/Safari/.test(ua)&&!/(CriOS|FxiOS|EdgiOS|OPiOS)/.test(ua);
  const mobileDevice=/Android|iPhone|iPad|iPod|Mobile/.test(ua)||navigator.maxTouchPoints>1;
  const nativeFullscreen=typeof requestFS==='function'&&typeof exitFS==='function'&&
    document.fullscreenEnabled!==false&&document.webkitFullscreenEnabled!==false&&!safariIPhone;
  const portrait=window.matchMedia('(orientation:portrait)');
  if(!nativeFullscreen){
    fsbtn.textContent='↗ Agrandir';
    fsbtn.classList.add('help-only');
    fsbtn.setAttribute('aria-label','Comment agrandir le jeu');
    fsbtn.title='Comment agrandir le jeu';
    fsbtn.setAttribute('aria-haspopup','dialog');
    fsbtn.setAttribute('aria-controls','fstoast');
    fsbtn.setAttribute('aria-expanded','false');
  }else{
    fsbtn.setAttribute('aria-pressed','false');
  }
  function fullscreenElement(){return document.fullscreenElement||document.webkitFullscreenElement;}
  function setFullscreenUI(on){
    document.body.classList.toggle('immersive',on);
    fsbtn.textContent=on?'✕':'⛶';
    fsbtn.setAttribute('aria-label',on?'Quitter le plein écran':'Activer le plein écran');
    fsbtn.title=on?'Quitter le plein écran':'Plein écran';
    fsbtn.setAttribute('aria-pressed',String(on));
    relayout();
  }
  function closeHelp(restoreFocus=true){
    const toast=document.getElementById('fstoast');
    const wasOpen=toast.classList.contains('show');
    toast.classList.remove('show');
    fsbtn.setAttribute('aria-expanded','false');
    if(wasOpen){
      const focusTarget=restoreFocus&&!fsbtn.hidden?fsbtn:document.getElementById('resetbtn');
      focusTarget.focus();
    }
  }
  function syncAvailability(){
    const hide=standalone||(!nativeFullscreen&&mobileDevice&&portrait.matches);
    fsbtn.hidden=hide;
    if(hide)closeHelp(false);
  }
  function showHelp(){
    const toast=document.getElementById('fstoast');
    document.getElementById('fshelptext').innerHTML=safariIPhone
      ?'Sur iPhone, Safari ne laisse pas le jeu masquer lui-même ses barres.<br><br>Pour gagner de la hauteur maintenant : <b>menu de la page</b> → <b>…</b> → <b>Masquer la barre d’outils</b>.<br><br>Pour conserver cet affichage : <b>Partager</b> → <b>Sur l’écran d’accueil</b>.'
      :'Ce navigateur ne permet pas au jeu de commander directement le plein écran. Utilise son menu d’affichage pour masquer les barres lorsque cette option est proposée.';
    toast.classList.add('show');
    fsbtn.setAttribute('aria-expanded','true');
    document.getElementById('fsclose').focus({preventScroll:true});
  }
  fsbtn.addEventListener('click',async()=>{
    if(!nativeFullscreen){showHelp();return;}
    try{
      if(fullscreenElement())await exitFS.call(document);
      else{
        await requestFS.call(target);
      }
    }catch(e){
      showHelp();
    }
  });
  /* Hors du jeu (accueil, liste des niveaux), le plein écran garde un bouton de
     sortie : depuis que toute la page passe en plein écran (#1486), ⛶ n'existait
     que dans la barre du jeu (17/12/2026). Créé ici pour laisser soley.html intact. */
  if(nativeFullscreen){
    const quit=document.createElement('button');
    quit.type='button';quit.id='fsquit';quit.className='iconbtn';
    quit.textContent='✕';quit.title='Quitter le plein écran';
    quit.setAttribute('aria-label','Quitter le plein écran');
    quit.addEventListener('click',()=>{if(fullscreenElement())exitFS.call(document).catch(()=>{});});
    document.body.appendChild(quit);
  }
  document.body.classList.toggle('horsjeu',!document.getElementById('play').classList.contains('active'));
  ['fullscreenchange','webkitfullscreenchange'].forEach(name=>document.addEventListener(name,()=>setFullscreenUI(!!fullscreenElement())));
  ['fullscreenerror','webkitfullscreenerror'].forEach(name=>document.addEventListener(name,showHelp));
  document.getElementById('fsclose').addEventListener('click',()=>closeHelp());
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'&&document.getElementById('fstoast').classList.contains('show'))closeHelp();
  });
  if(portrait.addEventListener)portrait.addEventListener('change',syncAvailability);
  else portrait.addListener(syncAvailability);
  window.addEventListener('orientationchange',syncAvailability);
  window.addEventListener('pageshow',syncAvailability);
  syncAvailability();
})();
document.getElementById('nextbtn').addEventListener('click',()=>{
  const L=LV[cur];
  const wIdx=LV.map((l,i)=>i).filter(i=>LV[i].w===L.w);
  if(wIdx[wIdx.length-1]===cur){
    if(cur<LV.length-1&&mondeDeverrouille(LV[cur+1].w))openWorld(LV[cur+1].w);
    else if(cur<LV.length-1)openWorld(L.w); /* monde suivant verrouillé : retour à la liste, la condition y est visible */
    else{renderHome();show('home');}
  }
  else openLevel(cur+1);
});
document.getElementById('staybtn').addEventListener('click',()=>{document.getElementById('winov').classList.remove('show');});
document.getElementById('backhome').addEventListener('click',()=>{renderHome();show('home');});
document.getElementById('backlv').addEventListener('click',()=>{clearCeleb();openWorld(LV[cur].w);});
/* en paysage, la barre du haut et la consigne rejoignent la colonne de droite */
function relayout(){
  const land=window.matchMedia('(orientation:landscape)').matches;
  const play=document.getElementById('play');
  const pr=document.getElementById('playright'), pl=document.getElementById('playleft');
  const tb=document.getElementById('topbar'), il=document.getElementById('introline'),tbox=document.getElementById('toolbox');
  const dl=document.getElementById('defiline');
  if(land){
    pr.insertBefore(tb,tbox);pr.insertBefore(il,tbox);pr.insertBefore(dl,tbox);
    /* Le cadre suit exactement le ratio du niveau : aucun faux espace autour de la grille. */
    const css=getComputedStyle(play),px=v=>Number.parseFloat(v)||0;
    const availW=play.clientWidth-px(css.paddingLeft)-px(css.paddingRight);
    const availH=play.clientHeight-px(css.paddingTop)-px(css.paddingBottom);
    const gap=px(css.columnGap||css.gap);
    const ratio=LV[cur].cols/LV[cur].rows;
    /* téléphone couché (hauteur ≤ 520 px) : la colonne de droite prend un peu plus de
       largeur, sinon les pièces de la boîte restaient à 58 px pour un plateau dont les
       cases en font autant ou plus (retour de classe, 17/12/2026). */
    const phoneLand=window.innerHeight<=520;
    const sidebarMin=phoneLand?Math.min(360,Math.max(260,window.innerWidth*.37))
      :Math.min(320,Math.max(220,window.innerWidth*.30));
    const boardW=Math.max(120,Math.min(availH*ratio,availW-sidebarMin-gap));
    const boardH=boardW/ratio;
    pl.style.flexBasis=`${boardW}px`;
    pl.style.width=`${boardW}px`;
    pl.style.height=`${boardH}px`;
    pl.style.alignSelf='center';
  }else{
    ['flex-basis','width','height','align-self'].forEach(p=>pl.style.removeProperty(p));
    const bb=document.getElementById('boardbox');
    pl.insertBefore(il,bb);
    pl.insertBefore(dl,bb);
    pl.insertBefore(tb,document.getElementById('rotatehint'));
  }
  tailleBoite();
}
window.addEventListener('resize',()=>{
  relayout();
  if(document.getElementById('play').classList.contains('active'))majAstuceRotation();
});
window.addEventListener('orientationchange',relayout);
if(window.visualViewport)window.visualViewport.addEventListener('resize',relayout);
if(window.screen.orientation)window.screen.orientation.addEventListener('change',relayout);
relayout();

/* « D'où vient Solèy ? » : la mention complète de Refraction (décision du 14/08) */
document.getElementById('aproposbtn').addEventListener('click',()=>{
  document.getElementById('aproposov').classList.add('show');
  const c=document.getElementById('aproposcard');
  c.scrollTop=0;
  c.focus({preventScroll:true});
});
document.getElementById('aproposok').addEventListener('click',()=>{
  document.getElementById('aproposov').classList.remove('show');
  document.getElementById('aproposbtn').focus();
});
document.getElementById('aproposov').addEventListener('click',ev=>{
  if(ev.target.id==='aproposov')document.getElementById('aproposok').click();
});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&document.getElementById('aproposov').classList.contains('show'))document.getElementById('aproposok').click();
});

/* ===== API de test ===== */
window.SOLEY={
  openLevel,simulate,state,LV,
  etoiles,parNiveau,seuilMonde,mondeDeverrouille,reussisMonde,renderHome,
  portesDeMonde,seuilDe,WORLDS,
  cours:construireCours,montrerCours,fermerCours,decouvertesMonde,decouvertesReussies,
  solve(i){openLevel(i);LV[i].sol.forEach(([ti,x,y])=>{state.placed[x+','+y]={def:LV[i].tools[ti],ti};});
    const sim=simulate();redraw();return{win:sim.win,stats:sim.stats};}
};

renderHome();

/* ===== Liens du professeur (17/12/2026) =====
   Pour envoyer un élève directement là où il bloque, sans rien déverrouiller d'autre :
     soley.html?niveau=foret-3   → le 3e niveau de la forêt (numéro de sa carte)
     soley.html?notion=equivalence → le niveau qui enseigne ce cours (dec, cours ou
                                     intro), sinon le point de cours seul
   Le monde reste fermé sur la carte : le lien ouvre CE niveau, comme openLevel le
   fait pour la batterie. Le retour ← mène à la liste de son monde. Rien n'est écrit
   dans la sauvegarde avant que l'élève ne gagne. */
function niveauDuLien(){
  let q;try{q=new URLSearchParams(location.search);}catch(e){return null;}
  const nv=q.get('niveau');
  if(nv){
    const m=nv.match(/^([a-z]+)-(\d+)$/);
    if(m){
      const idxs=LV.map((l,i)=>i).filter(i=>LV[i].w===m[1]&&!LV[i].defi);
      const defis=LV.map((l,i)=>i).filter(i=>LV[i].w===m[1]&&LV[i].defi);
      const n=+m[2];
      if(n>=1&&n<=idxs.length)return {i:idxs[n-1]};
      if(n>idxs.length&&n<=idxs.length+defis.length)return {i:defis[n-idxs.length-1]};
    }
    return null;
  }
  const no=q.get('notion');
  if(no&&COURS[no]){
    const i=LV.findIndex(l=>l.dec===no||l.cours===no||l.intro===no||l.coursFruits===no);
    return i>=0?{i}:{cours:no};
  }
  return null;
}
(function(){
  if(!document.getElementById('lvgrid'))return;
  const cible=niveauDuLien();
  if(!cible)return;
  if(cible.i!==undefined){curWorld=LV[cible.i].w;openLevel(cible.i);}
  else montrerCours(cible.cours,false);
})();
