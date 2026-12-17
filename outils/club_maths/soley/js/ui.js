"use strict";
/* ===== Écrans ===== */
function show(id){
  document.querySelectorAll('.screen').forEach(e=>e.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.body.classList.toggle('horsjeu',id!=='play');
  window.scrollTo(0,0);
  /* retour sur la carte : elle se recadre, sans mouvement, sur le monde qu'on quitte */
  if(id==='home')cadrerCarte(false,curWorld);
}
let curWorld='lagon';
function fruitMini(type){
  return `<svg width="15" height="15" viewBox="14 14 72 72" style="vertical-align:-2px"><g transform="translate(50,50) scale(.85)">${(FRUITS[type]||FRUITS.letchi)(false)}</g></svg>`;
}
/* ===== CARTE DES MONDES : « la montée » (lot carte, 17/12/2026) =====
   Direction de Gwenael : une présentation des mondes « plus moderne », façon jeu
   mobile — SVG illustré et animé, pas de 3D. La progression devient un voyage : on
   part du lagon de l'Ouest (en bas), on monte à travers les champs de canne, les
   pitons, la forêt des Hauts, on passe la Fournaise au-dessus de la mer de nuages,
   et on finit dans le cirque de Mafate (en haut), où l'on n'entre qu'à pied.
   Construction : une COLONNE (400 unités de large, CARTE.H de haut) dont le décor est
   un SVG cinq fois plus large que la colonne, centré — sur un téléphone on n'en voit
   que le milieu ; sur un grand écran le paysage continue sur les côtés. Les mondes
   sont de VRAIS boutons HTML posés par-dessus (focus clavier, aria-label, 44 px et
   plus), et gardent les crochets historiques `.wrow`, `.locked`, `.wcond` que la
   batterie lit (T5, T8, T9, T13). Animations : `transform`/`opacity` seulement, sous
   la classe `.anim` du lot décors (coupée par « Animations : non », par
   prefers-reduced-motion et onglet caché). */
const CARTE={L:400,H:2080,bas:1890,pas:215};
const yMonde=i=>CARTE.bas-i*CARTE.pas;
const xMonde=i=>i%2?288:112;
/* Icônes des médaillons (46 × 46), posées sur un disque teinté par monde (soley.css,
   `--teinte`). Le lagon n'est plus une vignette carrée : toutes les icônes ont la
   même grammaire — une silhouette lisible, contour sombre commun. */
const ICONES_MONDES={
  lagon:`<path d="M2 27 q5 -4 10 0 t10 0 t10 0 t10 0 t10 0 V46 H2Z" fill="#1b8fb0"/>
    <path d="M2 27 q5 -4 10 0 t10 0 t10 0 t10 0 t10 0" fill="none" stroke="#eefcff" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M17 38 C16 31 18 27 16 22 M17 32 C21 29 23 26 23 21 M17 30 C13 28 11 25 11 21" fill="none" stroke="#3a1d12" stroke-width="6" stroke-linecap="round"/>
    <path d="M17 38 C16 31 18 27 16 22 M17 32 C21 29 23 26 23 21 M17 30 C13 28 11 25 11 21" fill="none" stroke="#ff7b6b" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M27 14 q4 -6 8 0 q4 -6 8 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
    <circle cx="33" cy="36" r="2.4" fill="#ffd36a"/>`,
  canne:`<line x1="13" y1="43" x2="16" y2="9" stroke="#c9a83a" stroke-width="5" stroke-linecap="round"/>
      <line x1="24" y1="43" x2="24" y2="6" stroke="#7fb648" stroke-width="5" stroke-linecap="round"/>
      <line x1="35" y1="43" x2="32" y2="9" stroke="#8fbf4d" stroke-width="5" stroke-linecap="round"/>
      <path d="M16 9 Q8 4 3 8 M16 9 Q22 2 28 4 M24 6 Q30 0 37 2 M32 9 Q39 3 44 7" fill="none" stroke="#4e8a34" stroke-width="3" stroke-linecap="round"/>
      <path d="M14 33 h5 M24 29 h5 M33 31 h5 M15 21 h4 M24 17 h5 M33 19 h4" stroke="#5d4326" stroke-width="2.4"/>`,
  pitons:`<path d="M3 42 L17 9 L24 24 L31 14 L44 42Z" fill="#59618a" stroke="#2a2440" stroke-width="2" stroke-linejoin="round"/>
    <path d="M17 9 L24 24 L19 42 L3 42Z" fill="#717aa6"/>
    <path d="M17 9 L21.5 19 L18 17 L15 20 L13.2 18Z" fill="#f3f1ff"/>
    <path d="M31 14 L34.5 21.5 L31.5 20 L29 22 L28.3 20.6Z" fill="#f3f1ff"/>`,
  /* une FOUGÈRE arborescente, pas un sapin (œil de Gwenael, 16/08) : l'icône doit
     montrer ce que le monde dessine */
  foret:`<path d="M20 43 L21.4 24 L24.6 24 L26 43 Z" fill="#5a4327"/>
      <g stroke="#1e4a25" stroke-width="5.5" fill="none" stroke-linecap="round">
        <path d="M23 24 Q12 21 5 28"/><path d="M23 24 Q15 13 10 12"/>
        <path d="M23 24 Q23 13 23 6"/><path d="M23 24 Q31 13 36 12"/>
        <path d="M23 24 Q34 21 41 28"/></g>
      <g stroke="#4faf4f" stroke-width="2.8" fill="none" stroke-linecap="round">
        <path d="M23 24 Q12 21 5 28"/><path d="M23 24 Q15 13 10 12"/>
        <path d="M23 24 Q23 13 23 6"/><path d="M23 24 Q31 13 36 12"/>
        <path d="M23 24 Q34 21 41 28"/></g>`,
  volcan:`<path d="M15 9 q-4 -4 1 -7 q5 -2 6 3" fill="#d9cfd6" opacity=".9"/>
    <polygon points="17,14 29,14 43,42 3,42" fill="#4a3236" stroke="#2a1a1c" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="17,14 29,14 23,42 3,42" fill="#5e4246"/>
    <path d="M17 14 L29 14 L27 18 L19 18Z" fill="#ff7a2a"/>
    <path d="M24 18 C22 25 28 30 25 42" fill="none" stroke="#ff6a1f" stroke-width="3" stroke-linecap="round"/>`,
  soleils:`<g stroke="#ff9d3c" stroke-width="2.6" stroke-linecap="round"><line x1="17" y1="2" x2="17" y2="6"/><line x1="3" y1="17" x2="7" y2="17"/><line x1="6.5" y1="6.5" x2="9.3" y2="9.3"/><line x1="27.5" y1="6.5" x2="24.7" y2="9.3"/><line x1="6.5" y1="27.5" x2="9.3" y2="24.7"/></g>
    <circle cx="17" cy="17" r="9" fill="#ffc94d" stroke="#c9771f" stroke-width="1.8"/>
    <circle cx="32" cy="31" r="7" fill="#fff3c4" stroke="#ff9d3c" stroke-width="2.2"/>
    <path d="M20 42 q2 -6 8 -4 q3 -5 9 -2 q6 -1 6 6Z" fill="#f4ecff" stroke="#8a86b8" stroke-width="1.6" stroke-linejoin="round"/>`,
  marche:`<rect x="7" y="20" width="32" height="20" rx="2" fill="#f0e3cd" stroke="#3a1d12" stroke-width="1.8"/>
    <path d="M4 20 L9 8 H37 L42 20Z" fill="#e0324b" stroke="#3a1d12" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M13.5 8 L11.5 20 M23 8 V20 M32.5 8 L34.5 20" stroke="#fff3c4" stroke-width="3.6"/>
    <path d="M4 20 q3.2 4 6.4 0 q3.2 4 6.4 0 q3.2 4 6.4 0 q3.2 4 6.4 0 q3.2 4 6.4 0" fill="#e0324b" stroke="#3a1d12" stroke-width="1.4"/>
    <circle cx="15" cy="33" r="3.6" fill="#ffb02e"/><circle cx="23" cy="33" r="3.6" fill="#d8434f"/><circle cx="31" cy="33" r="3.6" fill="#8fbf4d"/>`,
  tunnels:`<path d="M4 42V25C4 12 12 4 23 4s19 8 19 21v17Z" fill="#7a6a72"/>
      <path d="M11 42V27c0-9 5-15 12-15s12 6 12 15v15Z" fill="#16223f"/>
      <path d="M9 18l4 2-3 4M34 14l-4 3 3 3" fill="none" stroke="#5a4a52" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M13 34h5v-6h6v-7h7v8h3" fill="none" stroke="#ffc94d" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  /* les remparts du cirque, un îlet (la case et son toit rouge) et le sentier */
  mafate:`<path d="M1 40 L6 14 L11 22 L16 6 L22 20 L28 9 L34 22 L39 12 L45 40Z" fill="#3d4470" stroke="#241d3a" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M1 44 C8 30 20 28 26 33 C32 28 40 30 45 44Z" fill="#3f8a55"/>
    <rect x="19" y="31" width="9" height="7" fill="#f0e3cd" stroke="#3a1d12" stroke-width="1.2"/>
    <path d="M17.5 31.5 L23.5 26.5 L29.5 31.5Z" fill="#d8434f" stroke="#3a1d12" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M10 44 C14 41 16 40 20 38" fill="none" stroke="#e9d39a" stroke-width="1.8" stroke-dasharray="2 2.4"/>`
};
/* teinte du disque de chaque médaillon (claire, pour que l'icône ressorte) */
const TEINTES={lagon:'#bff3ef',canne:'#e3f1bf',pitons:'#dfe3f7',foret:'#cdebc6',volcan:'#ffd9c2',
  soleils:'#fff1c9',marche:'#ffe3d6',tunnels:'#e4dcef',mafate:'#d6efdc'};

/* --------- le paysage (statique : calculé une fois) --------- */
let decorMonteeCache='';
function decorMontee(){
  if(decorMonteeCache)return decorMonteeCache;
  let gr=7;const rnd=()=>(gr=(gr*16807)%2147483647)/2147483647;
  const X0=-800,X1=1200,W=X1-X0;
  /* une ligne de crête : points tous les `pas` unités, hauteur entre y-a et y+a */
  const crete=(y,a,pas,pointu)=>{
    let d=`M${X0} ${y}`;
    for(let x=X0;x<=X1;x+=pas){
      const h=y-a*rnd();
      d+=pointu?` L${x+pas/2} ${h.toFixed(0)} L${x+pas} ${(y-a*.25*rnd()).toFixed(0)}`
        :` Q${x+pas/2} ${h.toFixed(0)} ${x+pas} ${y}`;
    }
    return d;
  };
  const bande=(y,a,pas,pointu,bas,fill,extra='')=>
    `<path d="${crete(y,a,pas,pointu)} L${X1} ${bas} L${X0} ${bas}Z" fill="${fill}"${extra}/>`;
  /* animation d'ambiance : la classe `.anim` du lot décors, durée et retard propres */
  const an=(nom,dur,ret=0)=>` class="anim ${nom}" style="animation-duration:${dur}s;animation-delay:-${ret}s"`;
  let s=`<defs>
    <linearGradient id="mt-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1440"/><stop offset=".55" stop-color="#3b2865"/><stop offset="1" stop-color="#7a4672"/></linearGradient>
    <linearGradient id="mt-nuages" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9dc"/><stop offset=".5" stop-color="#f4c3b6"/><stop offset="1" stop-color="#b98aa5"/></linearGradient>
    <radialGradient id="mt-astre" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6d0"/><stop offset=".55" stop-color="#ffd36a"/><stop offset="1" stop-color="#ff9d3c"/></radialGradient>
    <radialGradient id="mt-aura" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd36a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd36a" stop-opacity="0"/></radialGradient>
    <linearGradient id="mt-lagon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fe6d6"/><stop offset=".6" stop-color="#3cc0c8"/><stop offset="1" stop-color="#2aa3bd"/></linearGradient>
    <linearGradient id="mt-ocean" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#136a9a"/><stop offset="1" stop-color="#0a3558"/></linearGradient>
    <linearGradient id="mt-cascade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff6ff" stop-opacity=".9"/><stop offset="1" stop-color="#9fd8ec" stop-opacity=".5"/></linearGradient>
  </defs>`;
  /* ===== MAFATE (en haut) : ciel de l'aube, remparts du cirque, îlets ===== */
  s+=`<rect x="${X0}" y="0" width="${W}" height="760" fill="url(#mt-ciel)"/>`;
  for(let k=0;k<70;k++){
    const x=X0+rnd()*W,y=8+rnd()*120,r=(.8+rnd()*1.4).toFixed(1);
    s+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}" fill="#fff6dc" opacity="${(.35+rnd()*.5).toFixed(2)}"${k%12===0&&x>0&&x<400?an('mt-scintille',3+k%4,k%3):''}/>`;
  }
  s+=bande(170,110,46,true,420,'#363d68');                      /* remparts lointains */
  s+=bande(205,70,34,true,420,'#2f4b5c');
  s+=`<g${an('mt-derive',38,9)}><ellipse cx="120" cy="190" rx="150" ry="16" fill="#fff" opacity=".16"/><ellipse cx="330" cy="200" rx="90" ry="10" fill="#fff" opacity=".12"/></g>`;
  s+=bande(262,30,60,false,440,'#2f6a4c');                      /* pentes vertes du cirque */
  s+=bande(290,18,80,false,440,'#357a52');
  /* îlets : petites cases créoles accrochées aux pentes */
  for(const [x,y] of [[30,262],[236,286],[352,272],[-140,268],[560,276],[700,262],[-330,282],[860,286]]){
    s+=`<rect x="${x}" y="${y}" width="15" height="10" fill="#f0e3cd" stroke="#3a1d12" stroke-width="1.2"/><path d="M${x-2} ${y+.5} L${x+7.5} ${y-7} L${x+17} ${y+.5}Z" fill="#d8434f" stroke="#3a1d12" stroke-width="1.2" stroke-linejoin="round"/>`;
  }
  /* ===== LES TUNNELS : champ de lave sombre, cordes de lave, bouches des tunnels ===== */
  s+=bande(330,26,70,false,560,'#2b2430');
  for(let k=0;k<26;k++){
    const x=X0+rnd()*W,y=350+rnd()*190;
    s+=`<path d="M${x.toFixed(0)} ${y.toFixed(0)} q12 -7 24 0 q12 7 24 0" fill="none" stroke="#3d3446" stroke-width="3" stroke-linecap="round"/>`;
  }
  s+=`<path d="M-60 520 C20 500 40 470 110 480 S210 450 260 470" fill="none" stroke="#ff6a1f" stroke-width="2.4" stroke-linecap="round" opacity=".8"${an('a-lueur',4.2,1)}/>
    <path d="M300 520 C330 500 360 505 420 485 S520 470 600 490" fill="none" stroke="#ff6a1f" stroke-width="2.4" stroke-linecap="round" opacity=".8"${an('a-lueur',5.1,2.5)}/>`;
  for(const [x,y,r] of [[40,470,26],[338,476,22],[-180,460,30],[600,470,28],[-420,480,24],[860,466,26]]){
    s+=`<path d="M${x-r} ${y} a${r} ${r*1.1} 0 0 1 ${2*r} 0Z" fill="#0c0910" stroke="#544860" stroke-width="5"/><path d="M${x-r*.45} ${y} a${r*.45} ${r*.5} 0 0 1 ${r*.9} 0Z" fill="#ff8a3d" opacity=".25"/>`;
  }
  /* ===== LE MARCHÉ : une place des Hauts, étals à bâches rayées, fanions ===== */
  s+=bande(548,22,90,false,800,'#46583a');
  s+=`<path d="M${X0} 640 C-200 620 200 610 600 630 S1000 650 ${X1} 640 L${X1} 800 L${X0} 800Z" fill="#8b7558"/>`;
  for(const [x,y] of [[-60,552],[392,560],[-250,560],[620,548],[-500,556],[900,552]]){
    s+=`<rect x="${x}" y="${y}" width="34" height="22" fill="#f0e3cd" stroke="#3a1d12" stroke-width="1.4"/><path d="M${x-4} ${y+1} L${x+17} ${y-14} L${x+38} ${y+1}Z" fill="#c9423e" stroke="#3a1d12" stroke-width="1.4" stroke-linejoin="round"/><rect x="${x+13}" y="${y+9}" width="8" height="13" fill="#5a3a2a"/>`;
  }
  const couleursBache=['#e0324b','#2f7fd0','#ffb02e','#39a85a'];
  const etal=(x,y,k)=>{
    const c=couleursBache[k%4];
    let r=`<g><rect x="${x+3}" y="${y}" width="4" height="34" fill="#5a3a2a"/><rect x="${x+57}" y="${y}" width="4" height="34" fill="#5a3a2a"/>
      <rect x="${x}" y="${y+18}" width="64" height="14" rx="2" fill="#7a4a2a" stroke="#3a1d12" stroke-width="1.4"/>`;
    for(let f=0;f<6;f++)r+=`<circle cx="${x+8+f*9.5}" cy="${y+17}" r="4.2" fill="${['#ffb02e','#d8434f','#8fbf4d','#ffd36a','#c0392b','#f28b3c'][(f+k)%6]}"/>`;
    r+=`<path d="M${x-4} ${y} L${x+4} ${y-16} H${x+60} L${x+68} ${y}Z" fill="#fff3e2" stroke="#3a1d12" stroke-width="1.4" stroke-linejoin="round"/>`;
    for(let b=0;b<4;b++)r+=`<path d="M${x+6+b*16} ${y-16} L${x+b*18} ${y} H${x+9+b*18} L${x+14+b*16} ${y-16}Z" fill="${c}"/>`;
    return r+'</g>';
  };
  [[-10,662],[100,676],[214,664],[322,678],[-150,668],[450,664],[-300,676],[580,672],[-450,664],[720,676],[860,664]]
    .forEach(([x,y],k)=>{s+=etal(x,y,k);});
  /* guirlande de fanions au-dessus de la place */
  let fanions=`<path d="M-120 590 Q 200 626 520 590" fill="none" stroke="#3a1d12" stroke-width="1.4"/>`;
  for(let k=0;k<16;k++){const t=k/15,x=-120+640*t,y=590+72*t*(1-t);
    fanions+=`<path d="M${(x-6).toFixed(0)} ${y.toFixed(0)} h12 l-6 11Z" fill="${couleursBache[k%4]}"/>`;}
  s+=`<g${an('mt-fanions',4.6,0)}>${fanions}</g>`;
  /* ===== LES SOLEILS : la mer de nuages au lever du jour, le grand soleil ===== */
  let rayons='';
  for(let a=0;a<16;a++){const th=a*Math.PI/8;
    rayons+=`<line x1="${(Math.cos(th)*64).toFixed(1)}" y1="${(Math.sin(th)*64).toFixed(1)}" x2="${(Math.cos(th)*(a%2?84:96)).toFixed(1)}" y2="${(Math.sin(th)*(a%2?84:96)).toFixed(1)}"/>`;}
  s+=`<g transform="translate(176 792)"><circle r="150" fill="url(#mt-aura)"/>
    <g stroke="#ffd36a" stroke-width="7" stroke-linecap="round" opacity=".85"><g${an('mt-tourne',60,0)}>${rayons}</g></g>
    <circle r="54" fill="url(#mt-astre)" stroke="#e8902c" stroke-width="3"/></g>`;
  let nuages=`M${X0} 980 L${X0} 800`;
  for(let x=X0;x<X1;x+=56){const h=(14+rnd()*26).toFixed(0);nuages+=` a28 ${h} 0 0 1 56 0`;}
  s+=`<path d="${nuages} L${X1} 1100L${X0} 1100Z" fill="url(#mt-nuages)"/>`;
  let nuages2=`M${X0} 990 L${X0} 860`;
  for(let x=X0;x<X1;x+=78){const h=(16+rnd()*22).toFixed(0);nuages2+=` a39 ${h} 0 0 1 78 0`;}
  s+=`<path d="${nuages2} L${X1} 1100L${X0} 1100Z" fill="#f7d8cf" opacity=".9"/>`;
  s+=`<g${an('mt-derive',46,20)}><ellipse cx="300" cy="842" rx="110" ry="12" fill="#fff" opacity=".45"/></g>`;
  /* ===== LE VOLCAN : le Piton de la Fournaise sort des nuages, coulée et fumerolle ===== */
  s+=`<path d="M-140 1180 L92 948 L132 948 L380 1180Z" fill="#4a3236"/>
    <path d="M-140 1180 L92 948 L104 948 L60 1180Z" fill="#5e4246"/>
    <path d="M92 948 L132 948 L124 958 L100 958Z" fill="#ff7a2a"${an('a-lueur',3.6,0)}/>
    <path d="M118 958 C128 990 150 1000 160 1040 S196 1100 214 1180" fill="none" stroke="#ff6a1f" stroke-width="6" stroke-linecap="round"${an('a-lueur',4.4,1.3)}/>
    <path d="M118 958 C128 990 150 1000 160 1040 S196 1100 214 1180" fill="none" stroke="#ffd36a" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
  s+=`<g opacity=".8"><circle cx="112" cy="930" r="15" fill="#d9cfd6"${an('mt-fumee',6,0)}/><circle cx="108" cy="930" r="12" fill="#e8e0e6"${an('mt-fumee',6,3)}/></g>`;
  s+=bande(1040,26,90,false,1200,'#3b2a2e');
  s+=bande(1086,20,120,false,1200,'#33262a');
  /* ===== LA FORÊT : forêt des Hauts, tamarins et fougères arborescentes, cascade ===== */
  let houppiers='';
  for(let x=X0;x<X1;x+=34){const y=1150+rnd()*24,r=24+rnd()*18;
    houppiers+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}"/>`;}
  s+=`<g fill="#1b4427">${houppiers}</g><rect x="${X0}" y="1166" width="${W}" height="360" fill="#1b4427"/>`;
  let houppiers2='';
  for(let x=X0+17;x<X1;x+=46){const y=1196+rnd()*30,r=20+rnd()*14;
    houppiers2+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}"/>`;}
  s+=`<g fill="#25562f">${houppiers2}</g>`;
  const fougere=(x,y,e)=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="M-2 0 L-1 -40 L1 -40 L2 0Z" fill="#5a4327"/>
    <g stroke="#4faf4f" stroke-width="3" fill="none" stroke-linecap="round"><path d="M0 -40 Q-14 -44 -24 -34"/><path d="M0 -40 Q-10 -54 -18 -56"/><path d="M0 -40 Q0 -54 0 -62"/><path d="M0 -40 Q10 -54 18 -56"/><path d="M0 -40 Q14 -44 24 -34"/></g></g>`;
  for(const [x,y,e] of [[30,1320,1],[180,1352,.8],[346,1330,.9],[-120,1316,1.1],[520,1326,1],[-300,1340,.9],[700,1330,1.1],[-520,1322,1]])s+=fougere(x,y,e);
  s+=`<rect x="364" y="1176" width="16" height="150" rx="6" fill="url(#mt-cascade)"/>
    <path d="M368 1184 V1318 M375 1190 V1320" stroke="#fff" stroke-width="2" stroke-dasharray="10 14" opacity=".7"${an('a-lueur',3.2,0)}/>
    <ellipse cx="372" cy="1330" rx="24" ry="6" fill="#bfe9f5" opacity=".7"/>`;
  /* ===== LES PITONS : le massif du Piton des Neiges vu depuis Cilaos ===== */
  /* Retour de Gwenael (17/12/2026) : « à La Réunion il n'y a pas de neige au-dessus ».
     D'après les photos : une longue muraille déchiquetée, bleu-gris dans le lointain,
     sillonnée de ravines ; devant, des pitons arrondis couverts de végétation et des
     nuages accrochés aux pentes. Bruit déterministe (sinus) pour ne pas déranger le
     tirage `rnd` des autres décors. */
  const bruit=x=>Math.sin(x*.031)*.5+Math.sin(x*.083+1.7)*.3+Math.sin(x*.21+.4)*.2;
  const muraille=(base,haut,amp,pas,fill,dec)=>{
    let d=`M${X0} ${base}`;
    for(let x=X0;x<=X1;x+=pas){
      const sommet=Math.exp(-(((x-240)/260)**2))*amp*.9;   /* le Piton des Neiges, au milieu */
      const y=haut-sommet-bruit(x+dec)*amp*.45-((x/pas)%2?amp*.12:0);
      d+=` L${x} ${y.toFixed(0)}`;
    }
    return `<path d="${d} L${X1} ${base} Z" fill="${fill}"/>`;
  };
  s+=muraille(1510,1440,100,22,'#6b789c',0);
  s+=muraille(1510,1468,60,16,'#55618a',300);
  /* ravines : traits sombres qui descendent des crêtes */
  let ravines='';
  for(let x=-560;x<1000;x+=46){const y0=1418-Math.exp(-(((x-240)/260)**2))*90-bruit(x)*30;
    ravines+=`<path d="M${x} ${y0.toFixed(0)} q${(bruit(x*3)*10).toFixed(0)} 40 ${(bruit(x*5)*14).toFixed(0)} 96" />`;}
  s+=`<g fill="none" stroke="#3f4a70" stroke-width="2.4" stroke-linecap="round" opacity=".55">${ravines}</g>`;
  /* pitons verts arrondis, au premier plan */
  const pitonVert=(x,y,l,h)=>`<path d="M${x-l} ${y} C${x-l*.55} ${y-h*.15} ${x-l*.35} ${y-h} ${x} ${y-h} C${x+l*.35} ${y-h} ${x+l*.55} ${y-h*.15} ${x+l} ${y}Z" fill="#3f7a4a"/>`+
    `<path d="M${x} ${y-h} C${x+l*.35} ${y-h} ${x+l*.55} ${y-h*.15} ${x+l} ${y} L${x+l*.1} ${y} C${x+l*.2} ${y-h*.4} ${x+l*.1} ${y-h*.8} ${x} ${y-h}Z" fill="#336a3f"/>`;
  s+=pitonVert(40,1500,120,86)+pitonVert(340,1504,100,64)+pitonVert(-260,1500,130,80)+pitonVert(620,1504,120,70)+pitonVert(860,1500,110,84)+pitonVert(-520,1504,120,66);
  /* nuages accrochés aux pentes */
  s+=`<g${an('mt-derive',50,12)}><ellipse cx="60" cy="1410" rx="110" ry="12" fill="#fff" opacity=".5"/><ellipse cx="380" cy="1426" rx="80" ry="10" fill="#fff" opacity=".45"/></g>`;
  s+=`<g${an('mt-derive',42,5)}><ellipse cx="200" cy="1424" rx="140" ry="13" fill="#fff" opacity=".22"/></g>`;
  s+=bande(1492,18,100,false,1640,'#3c5a48');
  /* ===== LES CHAMPS DE CANNE : des CARREAUX de canne, chemins de cannes ===== */
  /* Retour de Gwenael (17/12/2026) : « généralement c'est des champs de cannes, fais des
     carreaux ». Vue des pentes de l'Est : un damier de parcelles en perspective, chacune
     d'un vert à elle (canne jeune, canne haute, une coupée, une en fleur avec ses flèches
     argentées), séparées par des chemins de terre ; le vent fait onduler les feuilles. */
  s+=`<rect x="${X0}" y="1540" width="${W}" height="280" fill="#7a5a3a"/>`;
  const verts=['#6f9a2c','#86ac3a','#5f8a26','#9bb84a','#77a034','#c9b26a'];
  let carreaux='',sillons='';
  for(let r=0;r<5;r++){
    const y0=1548+r*52, h=46, dx=-r*18;
    for(let c=-9;c<12;c++){
      const x=c*96+dx+(r%2)*40, k=Math.abs((c*7+r*3)%6);
      const sk=14;   /* parcelles en parallélogramme : la pente */
      carreaux+=`<path d="M${x} ${y0} L${x+88} ${y0-sk*.3} L${x+88-sk} ${y0+h-sk*.3} L${x-sk} ${y0+h}Z" fill="${verts[k]}"/>`;
      for(let l=1;l<5;l++){const yy=y0+l*h/5;sillons+=`<line x1="${x-sk*l/5+2}" y1="${yy.toFixed(0)}" x2="${x+86-sk*l/5}" y2="${(yy-sk*.3).toFixed(0)}"/>`;}
    }
  }
  s+=carreaux+`<g stroke="#3f6420" stroke-width="1.6" opacity=".45">${sillons}</g>`;
  s+=`<path d="M${X0} 1790 C-300 1760 0 1700 140 1640 S330 1560 ${X1} 1560" fill="none" stroke="#a8754a" stroke-width="10" opacity=".9"/>`;
  /* cannes au premier plan : tiges, feuilles longues qui ondulent au vent, une flèche */
  const touffe=(x,y,k)=>`<g class="anim a-vent mt-pied" style="animation-duration:${(3.2+(k%4)*.6).toFixed(1)}s;animation-delay:-${(k*.7).toFixed(1)}s"><g stroke-linecap="round" fill="none"><path d="M${x} ${y} l-3 -38 M${x+6} ${y} l1 -44 M${x+12} ${y} l4 -36" stroke="#c9a83a" stroke-width="3.4"/><path d="M${x-3} ${y-38} q-14 -2 -20 10 M${x+7} ${y-44} q12 -8 22 -1 M${x+16} ${y-36} q12 2 14 12 M${x+7} ${y-44} q-10 -10 -20 -7 M${x+7} ${y-44} q2 -10 -2 -16" stroke="#4e8a34" stroke-width="2.6"/>${k%3===0?`<path d="M${x+5} ${y-58} q3 -10 8 -14" stroke="#e8e2f0" stroke-width="3"/>`:''}</g></g>`;
  [[16,1640],[352,1744],[170,1772],[-80,1660],[480,1700],[-260,1720],[640,1650],[-420,1690],[820,1720],[262,1690],[-560,1740],[96,1716]]
    .forEach(([x,y],k)=>{s+=touffe(x,y,k);});
  /* ===== LE LAGON (en bas) : plage et filaos, lagon turquoise, récif, océan ===== */
  s+=bande(1804,10,120,false,2080,'#ead39a');
  /* filao (Casuarina) : grand arbre fin des plages de l'Ouest. Retour de Gwenael
     (17/12/2026) : « les feuilles touchent le sable, c'est pas bon ». D'après les photos :
     un TRONC haut et nu, légèrement penché par le vent, une couronne clairsemée en
     haut faite de touffes d'aiguilles gris-vert qui retombent — jamais jusqu'au sol. */
  const filao=(x,y,e,k)=>{
    const pen=(k%2?3:-3);
    let t=`<g transform="translate(${x} ${y}) scale(${e})"><path d="M-2.2 0 C-1.6 -30 ${pen-1} -70 ${pen-.6} -106 L${pen+.6} -106 C${pen+1} -70 1.6 -30 2.2 0Z" fill="#6b4a2c"/>`;
    t+=`<path d="M${pen*.6} -52 l-12 -8 M${pen*.8} -66 l13 -7" stroke="#6b4a2c" stroke-width="1.8" stroke-linecap="round"/>`;
    /* étages d'aiguilles gris-vert, en cône irrégulier, petites franges qui retombent */
    for(const [tx,ty,l,c] of [[pen+1,-108,7,'#6f9a7c'],[pen-3,-98,12,'#5f8a6a'],[pen+5,-88,15,'#6b9676'],[pen-4,-77,17,'#557f61'],[pen+6,-66,15,'#5f8a6a'],[pen-2,-56,11,'#4f7a5c']]){
      let r='';for(let i=-4;i<=4;i++)r+=`M${(tx+i*l/4.5).toFixed(1)} ${ty} q${(i*.6).toFixed(1)} 4 ${(i*.8).toFixed(1)} ${7-Math.abs(i)*.6}`;
      t+=`<ellipse cx="${tx}" cy="${ty}" rx="${l}" ry="${(l*.22+1.5).toFixed(1)}" fill="${c}"/>`;
      t+=`<path d="${r}" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`;
    }
    return t+'</g>';
  };
  [[-40,1822,1],[232,1826,.9],[300,1820,1.05],[-200,1824,1],[470,1826,1],[-380,1822,.9],[640,1820,1.1],[-560,1826,1],[820,1824,.95]].forEach(([x,y,e],k)=>{s+=filao(x,y,e,k);});
  s+=`<path d="M${X0} 1846 C-400 1832 0 1858 200 1842 S700 1832 ${X1} 1846 L${X1} 2080 L${X0} 2080Z" fill="url(#mt-lagon)"/>`;
  for(const [x,y,r,c] of [[40,1934,9,'#ff8a7a'],[320,1920,7,'#e86b8a'],[250,1956,11,'#ff8a7a'],[180,1904,6,'#f6a07a'],[-120,1930,10,'#e86b8a'],[520,1940,9,'#ff8a7a'],[-330,1910,8,'#f6a07a'],[700,1920,10,'#e86b8a']])
    s+=`<ellipse cx="${x}" cy="${y}" rx="${r*1.4}" ry="${r*.8}" fill="${c}" opacity=".9" stroke="#c4506a" stroke-width="1.5"/><circle cx="${x-r*.4}" cy="${y-r*.2}" r="${r*.3}" fill="#ffd0c4"/>`;
  s+=`<path d="M${X0} 1995 C-300 1985 0 2000 200 1990 S800 1985 ${X1} 1995 L${X1} 2080 L${X0} 2080Z" fill="url(#mt-ocean)"/>`;
  let vague='';for(let x=X0-60;x<X1+60;x+=40)vague+=` q10 -7 20 0 t20 0`;
  s+=`<g${an('mt-vague',6.5,0)}><path d="M${X0-60} 1994${vague}" fill="none" stroke="#f2ffff" stroke-width="5" stroke-linecap="round" opacity=".9"/></g>`;
  s+=`<g${an('mt-vague',8,3)}><path d="M${X0-60} 1862${vague}" fill="none" stroke="#f2ffff" stroke-width="3" stroke-linecap="round" opacity=".55"/></g>`;
  s+=`<g${an('mt-vague',9,5)}><path d="M${X0-60} 2040${vague}" fill="none" stroke="#bfe4ff" stroke-width="3" stroke-linecap="round" opacity=".35"/></g>`;
  decorMonteeCache=s;
  return s;
}
/* le sentier : une Catmull-Rom qui passe par chaque médaillon, coupée en morceaux
   (un par étape) pour peindre en or la partie déjà parcourue */
function morceauxSentier(){
  const P=[[250,2050]];
  WORLDS.forEach((w,i)=>P.push([xMonde(i),yMonde(i)]));
  P.push([230,40]);
  const m=[];
  for(let k=0;k<P.length-1;k++){
    const p0=P[Math.max(0,k-1)],p1=P[k],p2=P[k+1],p3=P[Math.min(P.length-1,k+2)];
    const c1=[p1[0]+(p2[0]-p0[0])/5,p1[1]+(p2[1]-p0[1])/5], c2=[p2[0]-(p3[0]-p1[0])/5,p2[1]-(p3[1]-p1[1])/5];
    m.push(`M${p1[0]} ${p1[1]} C${c1[0].toFixed(0)} ${c1[1].toFixed(0)} ${c2[0].toFixed(0)} ${c2[1].toFixed(0)} ${p2[0]} ${p2[1]}`);
  }
  return m;   /* m[0] : la mer → le lagon ; m[i] : le monde i-1 → le monde i ; dernier : au-delà de Mafate */
}
/* Le monde EN COURS : le dernier monde que la progression a ouvert (le mode classe ne
   compte pas : il ouvre tout sans rien changer au voyage de l'élève). */
function mondeEnCours(){
  let k=0;
  WORLDS.forEach((w,i)=>{const p=portesDeMonde(w.id);if(i===0||p.some(monteeFaite))k=i;});
  return k;
}
function renderHome(){
  const totF=LV.reduce((a,l)=>a+l.fruits.length,0);
  const gotF=LV.reduce((a,l,i)=>a+(save.fruits[lvId(i)]||0),0);
  const nd=LV.map((l,i)=>i).filter(i=>save.done[lvId(i)]).length;
  const totE=LV.reduce((a,l,i)=>a+etoiles(i),0);
  document.getElementById('hometot').innerHTML=
    `<span>✔ ${nd}/${LV.length} niveaux</span><span>${soleilIco(true,15)} ${totE}/${LV.length*3} petits soleils</span><span>${fruitMini('letchi')} ${gotF}/${totF} fruits péi</span>`;
  const icons=ICONES_MONDES;
  const cadenas=`<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="4.5" y="11" width="15" height="10" rx="2.6" fill="currentColor"/></svg>`;
  const enCours=mondeEnCours();
  const ouverts=WORLDS.map(w=>mondeDeverrouille(w.id));
  const premierFerme=ouverts.indexOf(false);
  const pc=v=>(100*v).toFixed(3)+'%';
  /* sentier : or jusqu'au monde en cours, pointillé pâle au-delà */
  const m=morceauxSentier();
  const fait=m.slice(0,enCours+1).join(' '), reste=m.slice(enCours+1).join(' ');
  let sentier=`<path d="${m.join(' ')}" fill="none" stroke="#2a1a1466" stroke-width="22" stroke-linecap="round"/>
    <path d="${m.join(' ')}" fill="none" stroke="#e2c98f" stroke-width="12" stroke-linecap="round" opacity=".5"/>
    <path d="${reste}" fill="none" stroke="#fff6e0" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="1 13" opacity=".85"/>
    <path d="${fait}" fill="none" stroke="#ffc94d" stroke-width="18" stroke-linecap="round" opacity=".3"${' class="anim mt-halo" style="animation-duration:3.4s"'}/>
    <path d="${fait}" fill="none" stroke="#ffc94d" stroke-width="8" stroke-linecap="round"/>
    <path d="${fait}" fill="none" stroke="#fff3c4" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 15"/>`;
  /* brume sur les mondes fermés : du haut de la carte jusque sous le premier fermé */
  let brume='';
  if(premierFerme>0&&!modeClasse){
    const yb=yMonde(premierFerme)+CARTE.pas*.62;
    brume=`<defs><linearGradient id="mt-brume" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${yb}">
      <stop offset="0" stop-color="#b4bcd8" stop-opacity=".5"/><stop offset="${(1-300/yb).toFixed(3)}" stop-color="#b4bcd8" stop-opacity=".36"/><stop offset="1" stop-color="#b4bcd8" stop-opacity="0"/></linearGradient></defs>
      <rect x="-800" y="0" width="2000" height="${yb}" fill="url(#mt-brume)"/>
      <g class="anim mt-derive" style="animation-duration:34s"><ellipse cx="140" cy="${yb-150}" rx="190" ry="22" fill="#e6eaf6" opacity=".3"/></g>
      <g class="anim mt-derive" style="animation-duration:44s;animation-delay:-18s"><ellipse cx="300" cy="${yb-330}" rx="170" ry="18" fill="#e6eaf6" opacity=".26"/></g>`;
  }
  const etapes=WORLDS.map((w,wi)=>{
    const idxs=LV.map((l,i)=>i).filter(i=>LV[i].w===w.id);
    const nd2=idxs.filter(i=>save.done[lvId(i)]).length;
    const e2=idxs.reduce((a,i)=>a+etoiles(i),0);
    const ouvert=ouverts[wi];
    /* un monde peut avoir DEUX portes depuis le chemin de l'école : on les annonce
       toutes, séparées par « ou » — sinon l'élève qui a suivi les écoles ne
       comprendrait pas pourquoi la porte s'ouvre */
    const porte=pid=>{
      const pw=WORLDS.find(w=>w.id===pid), s=seuilDe(pid), nb=decouvertesMonde(pid).length;
      return `Réussis ${s} niveaux de « ${pw.label} » (${reussisMonde(pid)}/${s})`+
        (nb?`, dont ses ${nb} découvertes (${decouvertesReussies(pid)}/${nb})`:'');
    };
    const condTexte=ouvert?'':portesDeMonde(w.id).map(porte).join(' — ou ');
    /* anneau de progression autour du médaillon (fraction des niveaux réussis) */
    const R=41, C=2*Math.PI*R, f=idxs.length?nd2/idxs.length:0;
    const anneau=`<svg class="manneau" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="${R}" fill="none" stroke="#00000055" stroke-width="5"/>${ouvert&&f>0?`<circle cx="46" cy="46" r="${R}" fill="none" stroke="#ffc94d" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C*f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 46 46)"/>`:''}</svg>`;
    const cote=wi%2?'cote-d':'cote-g';
    const etat=[cote,ouvert?'ouvert':'ferme',wi===enCours?'encours':'',nd2===idxs.length?'fini':''].join(' ');
    const label=ouvert
      ?`${w.label}, ${w.pal} : ${nd2} niveau${nd2>1?'x':''} réussi${nd2>1?'s':''} sur ${idxs.length}, ${e2} petit${e2>1?'s':''} soleil${e2>1?'s':''} sur ${idxs.length*3}`
      :`${w.label}, fermé. ${condTexte}`;
    return `<div class="etape ${etat}" style="top:${pc(yMonde(wi)/CARTE.H)};--x:${pc(xMonde(wi)/CARTE.L)}">
      <button type="button" class="wrow ${ouvert?'':'locked'}" data-w="${w.id}" ${ouvert?'':'aria-disabled="true"'} aria-label="${label.replace(/"/g,'&quot;')}">
        <span class="medaille" style="--teinte:${TEINTES[w.id]||'#fff3c4'}">${anneau}<span class="mdisque"><svg class="wico" width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">${icons[w.id]||''}</svg></span>${ouvert?'':`<span class="mcadenas">${cadenas}</span>`}</span>
        <span class="plaque">
          <span class="wname">${w.label}</span>
          ${ouvert
            ?`<span class="wmeta"><span class="wcount">✔ ${nd2}/${idxs.length}</span><span class="wsol">${soleilIco(true,13)} ${e2}/${idxs.length*3}</span><span class="pal">${w.pal}</span></span>`
            :`<span class="wcond">${cadenas} <span>${condTexte}</span></span>`}
        </span>
      </button>
    </div>`;
  }).join('');
  const joueur=`<div class="joueur" style="top:${pc(yMonde(enCours)/CARTE.H)};left:${pc(xMonde(enCours)/CARTE.L)}" aria-hidden="true"><svg class="anim mt-saut" width="42" height="42" viewBox="0 0 100 100"><g stroke="#ffc94d" stroke-width="8" stroke-linecap="round"><line x1="50" y1="4" x2="50" y2="17"/><line x1="4" y1="52" x2="17" y2="52"/><line x1="83" y1="52" x2="96" y2="52"/><line x1="18" y1="20" x2="27" y2="29"/><line x1="82" y1="20" x2="73" y2="29"/></g><circle cx="50" cy="54" r="28" fill="#ffc94d" stroke="#c9771f" stroke-width="3.5"/><circle cx="41" cy="50" r="4.2" fill="#7a4a12"/><circle cx="59" cy="50" r="4.2" fill="#7a4a12"/><path d="M40 62 Q50 71 60 62" fill="none" stroke="#7a4a12" stroke-width="4.5" stroke-linecap="round"/></svg></div>`;
  document.getElementById('wlist').innerHTML=
    (modeClasse?'<div class="classebadge">Mode classe : tous les mondes sont ouverts.</div>':'')+
    `<div class="montee" style="--carte-h:${CARTE.H}">
      <svg class="mdecor" viewBox="-800 0 2000 ${CARTE.H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${decorMontee()}${sentier}${brume}</svg>
      ${etapes}${joueur}
    </div>`;
  document.querySelectorAll('.wrow').forEach(bt=>bt.addEventListener('click',()=>{
    if(bt.classList.contains('locked')){
      bt.classList.remove('shake');void bt.offsetWidth;bt.classList.add('shake');return;
    }
    entreeMonde(bt);
    openWorld(bt.dataset.w);
  }));
}
/* Le médaillon touché « grossit » jusqu'à couvrir l'écran pendant que la liste des
   niveaux apparaît (≈ 0,4 s, transform/opacity). L'écran change TOUT DE SUITE,
   l'effet n'est qu'un voile par-dessus : rien n'attend la fin de l'animation. */
function mouvementPermis(){
  return animationsActives()&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function entreeMonde(bt){
  if(!mouvementPermis())return;
  const md=bt.querySelector('.medaille');if(!md)return;
  const r=md.getBoundingClientRect();
  const v=document.createElement('div');
  v.className='voile-monde';v.setAttribute('aria-hidden','true');
  v.style.left=(r.left+r.width/2)+'px';v.style.top=(r.top+r.height/2)+'px';
  v.style.setProperty('--teinte',md.style.getPropertyValue('--teinte')||'#fff3c4');
  v.addEventListener('animationend',()=>v.remove());
  setTimeout(()=>v.remove(),900);                 /* filet : jamais de voile qui traîne */
  document.body.appendChild(v);
  const lv=document.getElementById('lvscreen');
  lv.classList.remove('entree');void lv.offsetWidth;lv.classList.add('entree');
}
/* Cadrer la carte sur le monde en cours : à l'ouverture, un court glissé (le dernier
   écran du trajet) ; au retour d'un monde, sans mouvement, sur le monde quitté. */
function cadrerCarte(glisse,wid){
  const home=document.getElementById('home');
  if(!home.classList.contains('active'))return;
  const i=wid?WORLDS.findIndex(w=>w.id===wid):mondeEnCours();
  const bt=document.querySelectorAll('#wlist .etape')[i<0?0:i];
  if(!bt)return;
  const r=bt.getBoundingClientRect();
  const cible=Math.max(0,window.scrollY+r.top+r.height/2-window.innerHeight*.56);
  if(glisse&&mouvementPermis()){
    const depart=Math.max(0,cible-Math.min(window.innerHeight*.8,520));
    window.scrollTo(0,depart);
    requestAnimationFrame(()=>window.scrollTo({top:cible,behavior:'smooth'}));
  }else window.scrollTo(0,cible);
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
  /* les niveaux défis ferment la grille, sous leur propre titre ; les autres gardent
     leur numéro dans l'ordre du monde */
  const ordinaires=idxs.filter(i=>!LV[i].defi), defis=idxs.filter(i=>LV[i].defi);
  const carte=(gi,li)=>{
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
        ${LV[gi].defi?'<span class="lvdefi">Défi</span>':''}
        <div class="num">${li+1}</div>
        <div class="st">${soleilRang(e)}${nf?`<span class="stf">${fruitMini(ftype)}${gf}/${nf}</span>`:''}</div>
      </button>
      ${piedCours?`<div class="lvpied">${idc&&(done||modeClasse)?`<button class="lvcours" data-cours="${idc}" type="button">Revoir le cours</button>`:''}</div>`:''}
    </div>`;
  };
  document.getElementById('lvgrid').innerHTML=ordinaires.map(carte).join('');
  let bloc=document.getElementById('lvdefis');
  if(!bloc){bloc=document.createElement('div');bloc.id='lvdefis';document.getElementById('lvgrid').after(bloc);}
  bloc.innerHTML=defis.length?`<div class="lvdefititre">Défis</div>
    <div class="lvgrille">${defis.map(carte).join('')}</div>`:'';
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
  /* un défi se joue sans aide (décision du 14/08) */
  document.getElementById('hintbtn').style.display=(!LV[i].defi&&(LV[i].hint||CALC[LV[i].name]))?'':'none';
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
    /* Le plateau d'abord (Gwenael, 17/12/2026 : « tu n'as pas réduit le plateau ? »).
       Une première version élargissait la colonne de droite sur téléphone couché pour
       grossir les pièces ; elle rognait le plateau de 6 à 10 %. Retirée : la colonne
       garde sa largeur d'origine, les pièces s'adaptent à la place qui reste. */
    const sidebarMin=Math.min(320,Math.max(220,window.innerWidth*.30));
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

/* Réglage « Animations » (lot décors, 17/12/2026) : à côté de « D'où vient
   Solèy ? », pour le professeur qui vidéoprojette ou l'élève que ça distrait.
   Clé à part `soley-reglages` (render.js) ; la page de l'atelier n'a pas ce
   bouton, d'où le garde. */
const animBtn=document.getElementById('animbtn');
if(animBtn){
  const majAnimBtn=()=>{const oui=animationsActives();
    animBtn.textContent='Animations : '+(oui?'oui':'non');animBtn.setAttribute('aria-pressed',String(oui));};
  animBtn.addEventListener('click',()=>{reglerAnimations(!animationsActives());majAnimBtn();});
  majAnimBtn();
}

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
/* Première ouverture : la carte s'ouvre DIRECTEMENT sur le monde en cours, sans
   glissade visible (Gwenael, 17/12/2026 : « ça commence au début, puis ça va direct
   au bout, c'est bizarre »). On cadre tout de suite, avant le premier affichage, puis
   on recadre au chargement complet si les polices ont décalé la page — sans animation. */
if('scrollRestoration' in history)history.scrollRestoration='manual';
cadrerCarte(false);
if(document.readyState!=='complete')window.addEventListener('load',()=>cadrerCarte(false),{once:true});
