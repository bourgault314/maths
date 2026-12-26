"use strict";
/* ===== Écrans ===== */
/* LE ZOOM DE LA PAGE (25/12/2026, photos de l'iPad de Gwenael). Debout puis couché, l'iPad
   garde la largeur de page qu'il montrait (768 px étalés sur 1024) : tout est agrandi de 4/3,
   le plateau sort à gauche, la boîte à droite, et les doigts posés sur le plateau n'y peuvent
   rien. La page revient donc à sa taille quand l'écran tourne, et quand on entre dans un niveau
   après avoir regardé la carte de près. Agrandir avec deux doigts reste permis partout (règle du
   site : on ne bloque pas le zoom) : la limite n'est posée qu'un instant.
   Ouverte par l'icône de Mon espace, la page est dans un cadre : c'est la page qui l'entoure
   qui zoome, elle fait de même (fenetre-applis.js, serveur de suivi). */
const pageATaille=(()=>{
  const meta=document.querySelector('meta[name="viewport"]'),LIBRE=meta?meta.content:'';
  let minuteur=0;
  const remettre=()=>{
    if(!meta)return;
    meta.content=LIBRE+', maximum-scale=1';
    clearTimeout(minuteur);minuteur=setTimeout(()=>{meta.content=LIBRE;},700);
  };
  window.addEventListener('orientationchange',remettre);
  return ()=>{
    remettre();
    if(window.parent!==window)try{window.parent.postMessage({type:'mathsgo-fenetre-taille'},'https://suivi.mathsgo.re');}catch(e){}
  };
})();
function show(id){
  if(id==='play')pageATaille();
  else if(tirage)finTirage();   /* une pièce tenue pendant qu'on quitte le niveau ne suit pas sur la carte (un élève, 26/12/2026) */
  document.querySelectorAll('.screen').forEach(e=>e.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  /* la barre du navigateur prend la couleur de l'eau, puis retrouve la sienne */
  const barre=document.querySelector('meta[name="theme-color"]');if(barre)barre.content=id==='eaux'?'#0b132c':'#241b4d';
  document.body.classList.toggle('horsjeu',id!=='play');
  if(id!=='play')rangerTravail(true);   /* il quitte le niveau : le travail fait est noté */
  window.scrollTo(0,0);
  /* retour sur la carte : elle se recadre, sans mouvement, sur le monde qu'on quitte */
  if(id==='home')cadrerCarte(false,curWorld);
}
let curWorld='lagon';
/* sauvegarde changée dans un autre onglet (engine.js) : carte ou liste à jour, sans
   sauter en haut ni perdre le focus du clavier */
function majApresAutreOnglet(){
  const ecran=['home','lvscreen'].map(i=>document.getElementById(i)).find(e=>e.classList.contains('active'));
  if(!ecran)return;
  /* le focus revient sur LE MÊME bouton (repéré par ses données, pas par sa place :
     un bouton « cours » qui apparaît décalerait tout) */
  const signe=b=>b.tagName+'|'+(Object.keys(b.dataset).length?JSON.stringify(b.dataset):(b.getAttribute('aria-label')||b.textContent.trim()));
  const a=document.activeElement,cle=a&&ecran.contains(a)?signe(a):null;
  const y=window.scrollY,t=ecran.scrollTop;
  if(ecran.id==='home')renderHome();else openWorld(curWorld);
  window.scrollTo(0,y);ecran.scrollTop=t;
  if(cle){const b=[...ecran.querySelectorAll('button,a[href]')].find(x=>signe(x)===cle);if(b)b.focus({preventScroll:true});}
}
/* la coche des compteurs, DESSINÉE dans la couleur du texte : le caractère ✔ sort sur iPhone en
   emoji gris foncé, invisible sur la nuit (Gwenael, 24/12/2026) */
function cocheIco(t){
  return `<svg class="coche" width="${t}" height="${t}" viewBox="0 0 20 20" aria-hidden="true" style="vertical-align:-2px"><path d="M3.5 11 8 15.5 16.5 5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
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
/* CIEL : hauteur de ciel au-dessus des remparts de Mafate, pour les constellations */
const CIEL=160;
const CARTE={L:400,H:2080+CIEL,bas:1890+CIEL,pas:215};
const yMonde=i=>CARTE.bas-i*CARTE.pas;
const xMonde=i=>i%2?288:112;
/* les mondes à côté du chemin : un petit point, posé près de leur dessin */
const A_COTE={usine:{x:150,y:1573+CIEL}};
const placeMonde=(w,i)=>w.aCote?A_COTE[w.id]:{x:xMonde(i),y:yMonde(i)};
/* Icônes des médaillons (46 × 46), posées sur un disque teinté par monde (soley.css,
   `--teinte`). Le lagon n'est plus une vignette carrée : toutes les icônes ont la
   même grammaire — une silhouette lisible, contour sombre commun. */
const ICONES_MONDES={
  lagon:`<g transform="rotate(38 23 23)">
    <g fill="#6fbf73" stroke="#1d4a3a" stroke-width="1.8" stroke-linejoin="round">
    <path d="M14.5 15.5C9 10.5 3.5 11 .8 16.4C.2 18 1.4 18.8 2.8 18.2C7 16.6 10 18.4 12.6 21.6Z"/>
    <path d="M31.5 15.5C37 10.5 42.5 11 45.2 16.4C45.8 18 44.6 18.8 43.2 18.2C39 16.6 36 18.4 33.4 21.6Z"/>
    <path d="M15 32.6C11.4 34 9.4 37 9.8 40.4C10.2 41.8 11.6 41.8 12.6 40.8C14.4 38.8 16.4 37.4 19 36.6Z"/>
    <path d="M31 32.6C34.6 34 36.6 37 36.2 40.4C35.8 41.8 34.4 41.8 33.4 40.8C31.6 38.8 29.6 37.4 27 36.6Z"/>
    <path d="M23 1.6C26.6 1.6 28.4 4.4 27.8 7.6L26.4 13H19.6L18.2 7.6C17.6 4.4 19.4 1.6 23 1.6Z"/>
    <path d="M21.4 38.4L23 42.6L24.6 38.4Z"/></g>
    <circle cx="20.6" cy="5.8" r="1.1" fill="#12302a"/>
    <circle cx="25.4" cy="5.8" r="1.1" fill="#12302a"/>
    <path d="M23 10.6C31 10.6 34.6 17 34.4 24.4C34.2 32 29.4 38.6 23 38.6C16.6 38.6 11.8 32 11.6 24.4C11.4 17 15 10.6 23 10.6Z" fill="#c98a3c" stroke="#4a2a14" stroke-width="2"/>
    <path d="M23 15.4L28.4 19V26.4L23 30.4L17.6 26.4V19Z" fill="#eebb62" stroke="#7a4a1e" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M23 15.4V11.4M28.4 19L32.6 16.4M28.4 26.4L33 29.4M23 30.4V37.6M17.6 26.4L13 29.4M17.6 19L13.4 16.4" fill="none" stroke="#7a4a1e" stroke-width="1.4" stroke-linecap="round"/></g>`,
  canne:`<line x1="13" y1="43" x2="16" y2="9" stroke="#c9a83a" stroke-width="5" stroke-linecap="round"/>
      <line x1="24" y1="43" x2="24" y2="6" stroke="#7fb648" stroke-width="5" stroke-linecap="round"/>
      <line x1="35" y1="43" x2="32" y2="9" stroke="#8fbf4d" stroke-width="5" stroke-linecap="round"/>
      <path d="M16 9 Q8 4 3 8 M16 9 Q22 2 28 4 M24 6 Q30 0 37 2 M32 9 Q39 3 44 7" fill="none" stroke="#4e8a34" stroke-width="3" stroke-linecap="round"/>
      <path d="M14 33 h5 M24 29 h5 M33 31 h5 M15 21 h4 M24 17 h5 M33 19 h4" stroke="#5d4326" stroke-width="2.4"/>`,
  /* un massif au sommet presque plat (pas de neige : Gwenael, 17/12/2026), un nuage accroché
     à mi-pente, un piton vert devant */
  pitons:`<path d="M2 42L9 24L14 20L19 10L27 8L31 13L35 12L40 26L44 42Z" fill="#59618a" stroke="#2a2440" stroke-width="2" stroke-linejoin="round"/>
    <path d="M19 10L27 8L24 21L22 42H2L9 24L14 20Z" fill="#7c85b3"/>
    <path d="M24 21l3 8M31 13l-1 12M14 20l2 9" fill="none" stroke="#2a2440" stroke-width="1.2" stroke-linecap="round" opacity=".45"/>
    <path d="M5 31q-3-1-1.6-3.6q1-2.6 4-1.8q1.6-3.4 5.2-2.2q3.6-.6 3.8 2.8q3 .8 1.4 4.8Z" fill="#fff" stroke="#8a86b8" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M22 43Q27 27 32 23Q35 21 37.5 25Q42 33 45 43Z" fill="#3f8a55" stroke="#1e4a2c" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M23.4 42Q28 28 32.4 24.2Q33.6 23.4 34.6 23.6Q31.6 31 31 42Z" fill="#6fb46a"/>`,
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
  /* l'icône garde le volcan « classique » qui coule du sommet (Gwenael, 18/12 : c'est l'image
     que tout le monde reconnaît ; la carte, elle, montre l'éruption de flanc de la Fournaise) */
  volcan:`<path d="M15 9 q-4 -4 1 -7 q5 -2 6 3" fill="#d9cfd6" opacity=".9"/>
    <polygon points="17,14 29,14 43,42 3,42" fill="#4a3236" stroke="#2a1a1c" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="17,14 29,14 23,42 3,42" fill="#5e4246"/>
    <path d="M17 14 L29 14 L27 18 L19 18Z" fill="#ff7a2a"/>
    <path d="M24 18 C22 25 28 30 25 42" fill="none" stroke="#ff6a1f" stroke-width="3" stroke-linecap="round"/>`,
  /* Gwenael (23/12/2026) : l'ancienne icône (deux ronds côte à côte) était « vraiment moche ».
     Un seul objet net, comme sur la carte : le grand soleil qui se lève sur la mer de nuages */
  soleils:`<g stroke="#ff9d3c" stroke-width="2.8" stroke-linecap="round"><line x1="8.5" y1="24.0" x2="3.5" y2="24.0"/><line x1="9.6" y1="18.5" x2="6.6" y2="17.2"/><line x1="12.7" y1="13.7" x2="9.2" y2="10.2"/><line x1="17.5" y1="10.6" x2="16.2" y2="7.6"/><line x1="23.0" y1="9.5" x2="23.0" y2="4.5"/><line x1="28.5" y1="10.6" x2="29.8" y2="7.6"/><line x1="33.3" y1="13.7" x2="36.8" y2="10.2"/><line x1="36.4" y1="18.5" x2="39.4" y2="17.2"/><line x1="37.5" y1="24.0" x2="42.5" y2="24.0"/></g>
    <circle cx="23" cy="24" r="11.5" fill="#ffc94d" stroke="#e8902c" stroke-width="1.8"/>
    <circle cx="19.5" cy="20" r="4.2" fill="#ffe7a0"/>
    <path d="M8 41A5 5 0 0 1 7.5 31A6.5 6.5 0 0 1 17 27.5A8 8 0 0 1 31 28A6 6 0 0 1 38.5 32A4.6 4.6 0 0 1 38 41Z" fill="#f6d6de" stroke="#a8708a" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M11 37.5Q13 33.5 17.5 34M24 33Q27.5 30.5 31 33" fill="none" stroke="#fff3f6" stroke-width="1.6" stroke-linecap="round"/>`,
  marche:`<rect x="7" y="20" width="32" height="20" rx="2" fill="#f0e3cd" stroke="#3a1d12" stroke-width="1.8"/>
    <path d="M4 20 L9 8 H37 L42 20Z" fill="#e0324b" stroke="#3a1d12" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M13.5 8 L11.5 20 M23 8 V20 M32.5 8 L34.5 20" stroke="#fff3c4" stroke-width="3.6"/>
    <path d="M4 20 q3.2 4 6.4 0 q3.2 4 6.4 0 q3.2 4 6.4 0 q3.2 4 6.4 0 q3.2 4 6.4 0" fill="#e0324b" stroke="#3a1d12" stroke-width="1.4"/>
    <circle cx="15" cy="33" r="3.6" fill="#ffb02e"/><circle cx="23" cy="33" r="3.6" fill="#d8434f"/><circle cx="31" cy="33" r="3.6" fill="#8fbf4d"/>`,
  /* une grotte NATURELLE (pas une arche construite : Gwenael, 17/12/2026) : la roche, la
     bouche irrégulière, les stalactites de lave ; au fond, la lampe d'un spéléo
     (plus de lave qui luit : les tunnels qu'on visite sont froids, Gwenael 18/12) */
  tunnels:`<path d="M3 43C2 28 6 15 14 9.5C20 5 31 5.6 36.5 11C42 16.4 44 30 43 43Z" fill="#6f6170" stroke="#2b2230" stroke-width="2" stroke-linejoin="round"/>
      <path d="M14 9.5C20 5 31 5.6 36.5 11C30 8.6 22 9.6 16 14C10.4 18.6 8 28 7.4 36C4.4 27 7 14.4 14 9.5Z" fill="#9a8c9b"/>
      <path d="M10.5 43C9.6 31 13.6 20.6 22 18.4C31 16.4 36.6 26.6 35.4 43Z" fill="#1a1220"/>
      <path d="M14.6 43q2.4-6.4 8-6q6.4-.6 8.6 6Z" fill="#4a3f4c"/>
      <path d="M21.4 33.6L33 29.4V38Z" fill="#fff1c9" opacity=".4"/><circle cx="20.6" cy="33.8" r="1.9" fill="#ffd23c"/>
      <path d="M14.6 25.6l1.7 6.6l1.7-7.4ZM20.6 19.6l1.9 9l1.9-9.4ZM27.6 20.6l1.6 6.4l1.6-5Z" fill="#6f6170"/>
      <path d="M40 43q-.6-5-4-6M40 43q1-6 4-7M40 43q-2.6-2.6-5.4-2" fill="none" stroke="#4faf4f" stroke-width="2" stroke-linecap="round"/>`,
  /* Mafate : une case créole (toit rouge, lambrequins, volets bleus) sur son îlet, entre
     deux remparts du cirque ; on n'y arrive qu'à pied, par le sentier. L'ancienne icône
     (des pics noirs, une case minuscule) ne se comprenait pas (Gwenael, 17/12/2026). */
  mafate:`<path d="M1 41V10L6 4.6L10 12L13 10L18.6 27L22 41Z" fill="#4b5a86" stroke="#241d3a" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M45 41V12L40 6L36 13.6L33 12L27.6 27L24.6 41Z" fill="#3b466e" stroke="#241d3a" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M1 41V10L6 4.6L8 22L6 41Z" fill="#6b7aa8"/>
    <path d="M1 45.4C6 35 16 32 23 34C30 32 40 35 45 45.4Z" fill="#4f9a5a" stroke="#245a34" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M5 45.4C9 42.4 14 41.4 19.6 40.4" fill="none" stroke="#f6e7b4" stroke-width="2" stroke-dasharray="2.2 2.2" stroke-linecap="round"/>
    <rect x="14.6" y="27.6" width="17" height="11.4" fill="#fbf1dc" stroke="#3a1d12" stroke-width="1.4"/>
    <path d="M11.6 28.2L23.1 18.6L34.6 28.2Z" fill="#d8434f" stroke="#3a1d12" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M14.6 29.2l1.4 1.8l1.4-1.8l1.4 1.8l1.4-1.8l1.4 1.8l1.4-1.8l1.4 1.8l1.4-1.8l1.4 1.8l1.4-1.8l1.4 1.8l1.6-1.8" fill="none" stroke="#3a1d12" stroke-width=".8" stroke-linejoin="round"/>
    <rect x="21.2" y="32.4" width="3.8" height="6.6" fill="#2f7fd0" stroke="#3a1d12" stroke-width=".9"/>
    <rect x="16.4" y="32.6" width="3" height="3.4" fill="#2f7fd0" stroke="#3a1d12" stroke-width=".8"/><rect x="26.8" y="32.6" width="3" height="3.4" fill="#2f7fd0" stroke="#3a1d12" stroke-width=".8"/>`,
  /* la vieille usine : la grande cheminée de briques, la halle au toit de tôle, une fenêtre allumée */
  usine:`<path d="M31 41L32.4 6H38.6L40 41Z" fill="#c26a50" stroke="#4a1f17" stroke-width="1.8" stroke-linejoin="round"/><path d="M36 41L36.4 6H38.6L40 41Z" fill="#96483a"/>
    <path d="M32 14H39M31.8 21H39.2M31.6 28H39.6" stroke="#4a1f17" stroke-width="1" opacity=".55"/><rect x="30.8" y="3.4" width="9.4" height="3.6" rx="1" fill="#e3d3b8" stroke="#4a1f17" stroke-width="1.5"/>
    <rect x="5" y="24" width="28" height="18" fill="#ecdcb8" stroke="#4a1f17" stroke-width="1.8"/><path d="M2.6 25L9 14.6H29L35.4 25Z" fill="#a9553a" stroke="#4a1f17" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 15.4L8.6 24.4M17 15.4L15.4 24.4M22 15.4L22.8 24.4M26.6 15.4L30 24.4" stroke="#6f3222" stroke-width="1.1"/>
    <path d="M8.6 38V32.4Q11 28.6 13.4 32.4V38ZM24.6 38V32.4Q27 28.6 29.4 32.4V38Z" fill="#ffd23c" stroke="#4a1f17" stroke-width="1.3"/><path d="M15.8 42V33.4Q19 28.4 22.2 33.4V42Z" fill="#4a2c22" stroke="#4a1f17" stroke-width="1.3"/>`
};
/* teinte du disque de chaque médaillon (claire, pour que l'icône ressorte) */
const TEINTES={lagon:'#bff3ef',canne:'#e3f1bf',pitons:'#dfe3f7',foret:'#cdebc6',volcan:'#ffd9c2',
  soleils:'#fff1c9',marche:'#ffe3d6',tunnels:'#e4dcef',mafate:'#d6efdc',usine:'#f3d3c2'};

/* --------- le paysage (statique : calculé une fois) --------- */
/* Lot « carte péi » (17/12/2026, retours de Gwenael sur la carte) : chaque monde est une
   ZONE (`<g class="zone" data-z="…">`) qui s'éveille quand l'élève y est arrivé et qu'elle
   est à l'écran (voir `eveillerZones`). Les dessins partent de photos de l'île : champs de
   cannes en carreaux pleins de cannes debout, filaos de la plage de l'Hermitage, massif vu
   de Cilaos (pas de neige), cascade qui tombe d'un rempart, coulée de la Fournaise, tunnel
   de lave NATUREL en coupe, et de vraies constellations du ciel austral, calculées à partir
   des coordonnées des étoiles. Les coordonnées sont celles du décor d'origine (Mafate à
   y = 170) ; tout est décalé de CIEL vers le bas par un seul `translate`. */
let decorMonteeCache='';
function decorMontee(){
  if(decorMonteeCache)return decorMonteeCache;
  const X0=-800,X1=1200,W=X1-X0,D=Math.PI/180;
  /* un tirage par zone, graine figée : retoucher un monde ne déplace plus les autres
     (les graines de Mafate, du marché et des soleils redonnent le dessin d'origine) */
  const tirage=g=>()=>(g=(g*16807)%2147483647)/2147483647;
  const n=v=>+v.toFixed(1);
  /* une ligne de crête : points tous les `pas` unités, hauteur entre y-a et y+a */
  const crete=(rnd,y,a,pas,pointu)=>{
    let d=`M${X0} ${y}`;
    for(let x=X0;x<=X1;x+=pas){
      const h=y-a*rnd();
      d+=pointu?` L${x+pas/2} ${h.toFixed(0)} L${x+pas} ${(y-a*.25*rnd()).toFixed(0)}`
        :` Q${x+pas/2} ${h.toFixed(0)} ${x+pas} ${y}`;
    }
    return d;
  };
  const bande=(rnd,y,a,pas,pointu,bas,fill,extra='')=>
    `<path d="${crete(rnd,y,a,pas,pointu)} L${X1} ${bas} L${X0} ${bas}Z" fill="${fill}"${extra}/>`;
  /* animation d'ambiance : la classe `.anim` du lot décors, durée et retard propres */
  const an=(nom,dur,ret=0,extra='',cl='')=>` class="anim ${nom}${cl}" style="animation-duration:${dur}s;animation-delay:-${ret}s${extra}"`;
  /* une animation dans les ailes du décor (hors de la colonne du téléphone, x de -80 à 480) :
     sur un téléphone en portrait on ne la voit pas, elle reste au repos (`.aile`, voir le CSS) */
  const aile=(x0,x1=x0)=>(x1<-80||x0>480)?' aile':'';
  /* un ÉVÉNEMENT : une petite scène qui ne se joue que lorsque le tirage au sort la choisit
     (`HASARD`, plus bas), une seule à la fois par monde. d = sa durée en secondes, dt = sa durée
     sur téléphone (les véhicules n'y traversent que la largeur de l'écran) ; ' cache' = invisible
     quand elle ne joue pas ; ' large' = hors de la vue d'un téléphone, donc pas tirée. Une même scène peut tenir en plusieurs groupes du même nom. */
  const evt=(nom,d,contenu,cl='',dt=0)=>`<g class="evt${cl}" data-e="${nom}" data-d="${d}"${dt?` data-dt="${dt}" style="--dt:${dt}s"`:''}>${contenu}</g>`;
  /* des gens qui marchent (Gwenael, 23/12/2026 : du monde au marché, des touristes aux tunnels). Un
     groupe = une seule animation de trajet (`nom`) ; chacun a ses jambes (`jambes`). L = [x, taille, habit, peau, genre] ; genre :
     r robe, c casque et lampe, b ballon, s sac en vacoa. m = -1 : ils vont vers la gauche. */
  /* la lumière d'une lampe (Gwenael, 23/12 : « il faut qu'elle parte de leur lumière ») : un halo à
     la lampe, un faisceau qui en sort, s'élargit et s'éteint en douceur, une tache sur la paroi */
  /* (Gwenael, 23/12/2026, 19 h 50 : « les lumières, c'est trop fort, remets celles d'avant ») : deux nappes
     pâles et plates, comme avant, mais qui partent bien de la lampe */
  /* Deux lampes (Gwenael, 23/12 à 16:55Z) : en surface, l'ancienne, pâle et plate (`faisceauDoux`) ; sous terre,
     la nouvelle, qui éclaire vraiment dans le noir (`faisceau`, dégradés mt-lampe et mt-tache) */
  const faisceau=(x,y,e=1,a=5)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${e})"><ellipse cx="29" rx="9" ry="11" fill="url(#mt-tache)"/><path d="M0-.8L31-10Q37 0 31 10L0 .8Z" fill="url(#mt-lampe)"/><path d="M0-.5L24-4.6Q28 0 24 4.6L0 .5Z" fill="url(#mt-lampe)"/><circle r="4.6" fill="url(#mt-tache)"/></g>`;
  const faisceauDoux=(x,y,e=1,a=5)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${e})" fill="#fff1c9"><path d="M0-.4L27-7.6V8.4L0 .4Z" opacity=".17"/><path d="M0-.4L20-4V4.6L0 .4Z" opacity=".17"/></g>`;
  /* LES JAMBES DE TOUS CEUX QUI MARCHENT (Gwenael, 23/12/2026 : « les marcheurs du volcan, les jambes s'effacent
     aussi ») : deux jambes toujours dessinées, qui se balancent depuis la hanche, l'une à l'inverse de l'autre.
     p = la durée d'un cycle (deux pas), r = le décalage. `halte` = [trajet, durée, retard] quand le trajet a des
     arrêts : les jambes se posent alors, droites (mouvements mt-va-… et mt-la-…, soley.css, bloc « haltes »). */
  const jambes=(col,w,p,r=0,cl='',halte=null)=>{
    const j=d=>`<path d="M0-5.600V-.2"${an('mt-pas',p,n(r+d),'',cl)}/>`,trait=`stroke="${col}" stroke-width="${w}" stroke-linecap="round"`;
    return halte?`<g ${trait}><g${an('mt-va-'+halte[0],halte[1],halte[2]||0,'',cl)}>${j(0)}${j(p/2)}</g><path d="M-1-5V0M1.100-5V0" opacity="0"${an('mt-la-'+halte[0],halte[1],halte[2]||0,'',cl)}/></g>`:`<g ${trait}>${j(0)}${j(p/2)}</g>`;
  };
  /* les bras (Gwenael, 24/12/2026 : « il manque des bras ») : a = la demi-largeur des épaules, p = la peau ; celui de droite
     tient l'anse du sac quand il y en a un. Les cheveux : un chignon avec une robe, courts sinon. */
  const SAC='<path d="M3.2-7.2h3.8l-.5 3.800h-2.800Z" fill="#cfae6c" stroke="#8a6a3a" stroke-width=".5"/><path d="M3.400-6.300h3.400M3.500-5.400h3.200M3.600-4.400h2.900M4.300-7.100l.2 3.600M5.200-7.100v3.600M6.100-7.100l-.2 3.600" stroke="#9a783c" stroke-width=".2"/>';
  const bras=(a,p,sac)=>`<path d="M${n(-a)}-11.4L${n(-a-1.8)}-8.8L${n(-a-1.4)}-6.200M${n(a)}-11.4L${sac?'4.800-9.400L5.100-7.400':`${n(a+1.8)}-8.8L${n(a+1.4)}-6.200`}" fill="none" stroke="${p}" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round"/>`;
  const cheveux=(chignon,p)=>{const c=p==='#f2c9a0'?'#7a4a22':'#2a1a16';return `<path d="M-2.5-15a2.500 2.500 0 0 1 5 0Q0-16.400-2.500-15Z" fill="${c}"/>`+(chignon?`<circle cx="-1.700" cy="-17.300" r="1.100" fill="${c}"/>`:'');};
  /* LES ÉCRITURES QU'ON DÉCOUVRE EN ZOOMANT (Gwenael, 24/12/2026 : « des écritures qu'on voit pas, et quand on zoome on finit
     par les voir, des trucs cohérents, qui existent vraiment sur l'île ») : un petit panneau de bois ; seul le texte est `dt`. */
  const ecrit=(x,y,t,h,c='#fff8e6',plus='')=>`<text class="dt" x="${x}" y="${y}" text-anchor="middle" font-size="${h}" font-weight="800" fill="${c}" ${plus}>${t}</text>`;
  const panneau=(x,y,L,e=1,fond='#7a5232',encre='#fff3d6')=>{const w=n(Math.max(...L.map(t=>t.length))*.76+1.4),h=n(L.length*1.500+.7);
    return `<g transform="translate(${x} ${y}) scale(${e})"><path d="M${n(-w*.32)} 0V${n(-h-2)}M${n(w*.32)} 0V${n(-h-2)}" stroke="#4a3020" stroke-width=".5"/><rect x="${n(-w/2)}" y="${n(-h-2.200)}" width="${w}" height="${h}" rx=".3" fill="${fond}" stroke="#3a2416" stroke-width=".25"/>${L.map((t,i)=>ecrit(0,n(-h-2.200+1.550+i*1.500),t,1.150,encre)).join('')}</g>`;};
  /* GWENAEL, caché une fois dans chaque monde (sa demande du 24/12/2026) : le crâne rasé et la grosse barbe noire, un peu grise
     sous la lèvre ; pas de visage, comme tout le monde. Dessiné pour une tête de 2,4 de rayon ; casque = la barbe seule. */
  const PEAU_G='#dfa67c';
  const barbe=`<path d="M-2.350 .7Q-2.650 3.700 0 4Q2.650 3.700 2.350 .7Q2 1.800 1.150 1.450Q0 1.050-1.150 1.450Q-2 1.800-2.350 .7Z" fill="#1d1614"/><path class="dt" d="M-.35 2.500L-.25 3M.05 2.500V3.100M.4 2.500L.3 2.950" stroke="#8d857d" stroke-width=".16" stroke-linecap="round"/>`;
  const crane=(x,y,e=1,r=0)=>`<g data-lui="" transform="translate(${x} ${y}) rotate(${r}) scale(${e})"><circle cx="-2.450" cy=".1" r=".55" fill="${PEAU_G}"/><circle cx="2.450" cy=".1" r=".55" fill="${PEAU_G}"/><circle r="2.400" fill="${PEAU_G}"/><path d="M-1.300-1.500Q-.6-2 .2-1.900" fill="none" stroke="#fff" stroke-width=".4" stroke-linecap="round" opacity=".55"/>${barbe}</g>`;
  const marcheurs=(L,x,y,nom,dur,ret,m=1,cl='')=>{
    let pas='',corps='',lum='';const pres=!/^mt-coulee/.test(nom);   /* leur tissu, vu en zoomant (jamais le 974 : retourné, il se lirait à l'envers) */
    const col=L[0][4]==='c'?'#8593c9':'#2f2a3a';
    for(const [dx,e,c,p,g='',lui] of L){
      pas+=`<g transform="translate(${dx} 0) scale(${e})">${jambes(col,1.7,e<.7?1:1.4,n(Math.abs(dx)*.13%1),cl)}</g>`;
      if(g==='c')lum+=(nom==='mt-coulee-h'?faisceauDoux:faisceau)(n(dx+2.7*e),n(-15.6*e),.9*e);   /* derrière les corps */
      corps+=`<g transform="translate(${dx} 0) scale(${e})">`+
        (g==='b'?`<path d="M3-9Q5-16 4.4-20" fill="none" stroke="#fff" stroke-width=".6"/><ellipse cx="4.4" cy="-23.4" rx="3" ry="3.6" fill="#ff4d5e"/>`:'')+
        (g==='c'?`<rect x="-5.2" y="-12" width="3.6" height="5.8" rx="1.3" fill="#4b5a8c" stroke="#26305a" stroke-width=".5"/>`:'')+
        (g==='r'?`<path d="M-1.6-12.6H1.6L3.8-4H-3.8Z" fill="${c}" stroke="#3a1d12" stroke-width=".5" stroke-linejoin="round"/>`:`<rect x="-2.6" y="-12.6" width="5.2" height="8.2" rx="1.8" fill="${c}" stroke="#3a1d12" stroke-width=".5"/>`)+
        (pres?`<use href="#mt-${g==='r'?'robe'+Math.abs(dx+c.charCodeAt(2)+c.charCodeAt(3))%6:'chemise'+Math.abs(dx+c.charCodeAt(2)+c.charCodeAt(3))%7}"/>`:'')+
        (g==='s'?SAC:'')+(g==='b'?`<path d="M-2.500-11.400L-4.300-8.800L-3.900-6.200M2.500-11.400L4.200-9.800L3.200-8.600" fill="none" stroke="${p}" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round"/>`:bras(g==='r'?1.600:2.500,p,g==='s'))+`<circle cy="-15" r="2.4" fill="${p}"/>${g==='c'?'':cheveux(g==='r',p)}`+(g==='c'?`<path d="M-2.8-15.4a2.8 2.8 0 0 1 5.6 0Z" fill="#ffd23c"/><circle cx="2.7" cy="-15.6" r=".8" fill="#fff"/>`:'')+(lui?`<g data-lui="" transform="translate(0 -15)">${barbe}</g>`:'')+'</g>';}
    if(nom==='mt-coulee-h')lum=L.map(([dx,e])=>`<ellipse cx="${dx}" cy=".7" rx="${n(5*e)}" ry="1.100" fill="#0b090d" opacity=".55"/>`).join('')+lum;   /* leur ombre sur la lave */
    return `<g transform="translate(${x} ${y})"><g${an(nom,dur,ret,'',cl)}><g transform="scale(${m} 1)">${lum}${pas}${corps}</g></g></g>`;
  };
  /* un groupe qui change de place à chaque cycle de `dur` secondes : P = [dx,dy, dx,dy, dx,dy] */
  const ailleurs=(P,dur,ret,x)=>`<g${an('mt-ailleurs',dur*4,ret,P.map((v,i)=>`;--${'abc'[i>>1]}${'xy'[i%2]}:${v}px`).join(''),aile(x-20,x+20))}>`;
  const zone=(id,contenu)=>`<g class="zone" data-z="${id}">${contenu}</g>`;
  /* le « cachalot », le camion de la coupe, tourné vers la droite ; charge = les cannes dans sa cage */
  const CANNES='<path d="M-17-4v-13q1-4 5-4.4q9-1.2 18 0q5 .6 6 4.4v13Z" fill="#9c7a40"/><path d="M-16-18.6q14-1.6 27 0M-17-15h29M-17-11h29M-17-7h29" fill="none" stroke="#c9a85e" stroke-width="1.3"/><path d="M-12-21.2l-2-2.4M-4-21.8l.4-2.8M5-21.4l2.4-2.2" stroke="#5f9a38" stroke-width="1.3" stroke-linecap="round"/>';
  const cachalot=charge=>`<path d="M-17-17.6H12V-4H-17Z" fill="#6d6a66" opacity=".55"/>${charge}
      <path d="M-17-17.6h29M-17-3.6h29M-14-17.6v14M-6-17.6v14M2-17.6v14M10-17.6v14" fill="none" stroke="#3b3f44" stroke-width="1.2"/>
      <path d="M13-12h6l3.6 4.4v4.2h-9.6Z" fill="#d8434f" stroke="#3a1d12" stroke-width=".8" stroke-linejoin="round"/><path d="M15-10.6h3.6l2.2 2.8h-5.8Z" fill="#cfe9f5"/>
      <path d="M-18-4h41v2.4h-41Z" fill="#33302d"/><g class="dt"><path d="M14.300-11.400V-4.200M14.300-6.900h5.400M19.600-7.500V-4.200" fill="none" stroke="#3a1d12" stroke-width=".25"/><path d="M15.200-6.200h1.400" stroke="#3a1d12" stroke-width=".4"/><path d="M21.400-6.600h1v1.200h-1Z" fill="#ffd97a" stroke="#3a1d12" stroke-width=".2"/><path d="M-16-2.900h6v1h-6Z" fill="#e0324b"/><path d="M-14.500-2.900h1.500v1h-1.500ZM-11.500-2.900h1.500v1h-1.500Z" fill="#fff"/></g>
      <g fill="#222"><circle cx="-11" cy="-1" r="2.8"/><circle cx="-4.6" cy="-1" r="2.8"/><circle cx="17" cy="-1" r="2.8"/></g><g fill="#9a9a9a"><circle cx="-11" cy="-1" r="1"/><circle cx="-4.6" cy="-1" r="1"/><circle cx="17" cy="-1" r="1"/></g>`;
  /* les deux carreaux de canne du film de la coupe (rangée de devant), de part et d'autre du chemin de terre */
  const COUPES={a:{x:127.5,f:''},b:{x:29,f:''}}, LC=84;
  /* le paille-en-queue (Phaethon lepturus), tourné vers la droite : tout blanc, le masque noir
     de l'œil, le bec orangé, la barre noire des ailes et ses deux longs brins de queue. Ses
     ailes BATTENT (Gwenael, 18/12/2026) : trois coups d'aile, puis il plane, comme le vrai.
     (Dessiné en clair, pas par <use> : une animation dans un <use> n'est pas sûre partout.) */
  const oiseauPaille=(dur,ret)=>`<path d="M-3 .5q-10 1.6-21 .4M-3 1.2q-9 2.8-19 3.8" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>`+
    `<g${an('mt-bat',dur,ret)}><path d="M-1 0C-4-6-9-9-15-7C-10-6-6-3-2 1.4ZM1.6 0C3-7 7-11 13-11C10-8 7-4 4 1.4Z" fill="#fff" stroke="#9db4c6" stroke-width=".5" stroke-linejoin="round"/>`+
    `<path d="M-6.4-4.6q-3.4-2-7.4-2.2M7-6.4q2.6-2.8 5.4-3.8" fill="none" stroke="#1d1d24" stroke-width="1" stroke-linecap="round"/></g>`+
    `<ellipse cx="1.4" cy=".8" rx="4.2" ry="2" fill="#fff" stroke="#9db4c6" stroke-width=".4"/><circle cx="5" cy=".2" r="1.8" fill="#fff"/><path d="M3.9-.4l2.4.5" stroke="#1d1d24" stroke-width=".9" stroke-linecap="round"/><path d="M6.4 0l3.4.6l-3.4.8Z" fill="#f39c2c"/>`;
  /* mélange de deux couleurs #rrggbb (t = part de la seconde) : la brume des lointains */
  const mel=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  /* où passe le sentier à la hauteur y (repère du décor) : la même Catmull-Rom que
     `morceauxSentier`, pour ouvrir un chemin de cannes ou un tunnel exactement dessous */
  const PS=[[250,CARTE.H+30-CIEL]].concat(CHEMIN.map((w,i)=>[xMonde(i),yMonde(i)-CIEL]));
  const sentier=y=>{
    let k=1;while(k<PS.length-1&&PS[k+1][1]>y)k++;
    if(y>PS[1][1])k=0;
    const p0=PS[Math.max(0,k-1)],p1=PS[k],p2=PS[k+1],p3=PS[Math.min(PS.length-1,k+2)];
    const c1=[p1[0]+(p2[0]-p0[0])/5,p1[1]+(p2[1]-p0[1])/5], c2=[p2[0]-(p3[0]-p1[0])/5,p2[1]-(p3[1]-p1[1])/5];
    const B=(t,i)=>{const u=1-t;return u*u*u*p1[i]+3*u*u*t*c1[i]+3*u*t*t*c2[i]+t*t*t*p2[i];};
    let a=0,b=1;
    for(let i=0;i<24;i++){const m=(a+b)/2;if(B(m,1)>y)a=m;else b=m;}
    return B((a+b)/2,0);
  };
  /* une courbe lisse (Catmull-Rom) passant par des points [x, y, …] : `m` points par tronçon,
     chaque valeur étant interpolée (x, y et, par exemple, une demi-largeur) */
  const lisse=(P,m=8)=>{
    const R=[];
    for(let i=0;i<P.length-1;i++){
      const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
      for(let j=0;j<m;j++){const t=j/m,t2=t*t,t3=t2*t;
        R.push(p1.map((_,k)=>.5*(2*p1[k]+(p2[k]-p0[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(3*p1[k]-p0[k]-3*p2[k]+p3[k])*t3)));}
    }
    R.push(P[P.length-1].slice());
    return R;
  };
  /* un ruban le long d'une courbe lisse : la 3e valeur de chaque point est sa demi-largeur
     (×k), `dx,dy` le décale : une rivière, une coulée, une galerie */
  const ruban=(C,k=1,dx=0,dy=0)=>{
    let g='',d='';
    C.forEach((p,i)=>{
      const a=C[Math.max(0,i-1)],b=C[Math.min(C.length-1,i+1)];
      const ux=b[0]-a[0],uy=b[1]-a[1],l=Math.hypot(ux,uy)||1,nx=-uy/l*p[2]*k,ny=ux/l*p[2]*k;
      g+=`${i?'L':'M'}${n(p[0]+nx+dx)} ${n(p[1]+ny+dy)}`;d=`L${n(p[0]-nx+dx)} ${n(p[1]-ny+dy)}`+d;
    });
    return g+d+'Z';
  };
  const defs=`<defs>
    <linearGradient id="mt-ciel" gradientUnits="userSpaceOnUse" x1="0" y1="${-CIEL}" x2="0" y2="760"><stop offset="0" stop-color="#241b4d"/><stop offset=".09" stop-color="#1b1440"/><stop offset="${n(CIEL/(760+CIEL))}" stop-color="#1b1440"/><stop offset="${n((CIEL+418)/(760+CIEL))}" stop-color="#3b2865"/><stop offset="1" stop-color="#7a4672"/></linearGradient>
    <linearGradient id="mt-nuages" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9dc"/><stop offset=".5" stop-color="#f4c3b6"/><stop offset="1" stop-color="#b98aa5"/></linearGradient>
    <radialGradient id="mt-astre" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6d0"/><stop offset=".55" stop-color="#ffd36a"/><stop offset="1" stop-color="#ff9d3c"/></radialGradient>
    <radialGradient id="mt-aura" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd36a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd36a" stop-opacity="0"/></radialGradient>
    <linearGradient id="mt-lagon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fe6d6"/><stop offset=".6" stop-color="#3cc0c8"/><stop offset="1" stop-color="#2aa3bd"/></linearGradient>
    <linearGradient id="mt-ocean" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#136a9a"/><stop offset="1" stop-color="#0a3558"/></linearGradient>
    <linearGradient id="mt-cascade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff6ff" stop-opacity=".9"/><stop offset="1" stop-color="#9fd8ec" stop-opacity=".5"/></linearGradient>
    <radialGradient id="mt-vap" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".55" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    @@DEFS@@
  </defs>`;
  let plusDefs='';
  /* LES ARBRES DE L'ÎLE (Gwenael, 25/12/2026 : « les arbres, ils sont tous pareils », « qu'est-ce qu'il y a de spécifique de La
     Réunion ? »). Chacun est dessiné une fois, pied en (0,0), et reposé par <use> : le vacoa et ses racines en échasses, le letchi
     et le manguier chargés (c'est décembre), le latanier, le badamier en étages, le cocotier, le bananier, le papayer. */
  const ombre=(rx,x=0)=>`<ellipse cx="${x}" cy=".4" rx="${rx}" ry="${n(rx*.15)}" fill="#3b2c14" opacity=".22"/>`;
  {const T='stroke-linecap="round" stroke-linejoin="round"',
    /* une touffe de vacoa : de longues lames raides en éventail, celles du bas retombent */
    touffe=(x,y,r,e=1)=>{let a='',b='';for(let k=0;k<13;k++){const t=(-205+k*19.200+r)*D,l=(k%2?10.500:8.800)*e,dx=Math.cos(t)*l,dy=Math.sin(t)*l,q=`M${x} ${y}Q${n(x+dx*.6)} ${n(y+dy*.75-1.200)} ${n(x+dx)} ${n(y+dy+Math.abs(dx)*.28)}`;if(k%3===1)b+=q;else a+=q;}
      return `<path d="${a}" fill="none" stroke="#2f7040" stroke-width="${n(1.700*e)}" ${T}/><path d="${b}" fill="none" stroke="#84b95a" stroke-width="${n(1.300*e)}" ${T}/>`;};
    plusDefs+=`<g id="mt-vacoa">${ombre(12)}<path d="M-.8-13L-7.500 0M-.6-12L-5 .5M-.3-11L-2.300 .8M.2-11L.8 .8M.5-12L3.600 .6M.8-13L6.600 0" fill="none" stroke="#a88a62" stroke-width="1.200" ${T}/><path d="M0-10V-21M0-20Q-3-24-8-26M0-20Q4-23 9-24.500M0-21Q.5-27 1.500-32M-4-24Q-6-29-7-33" fill="none" stroke="#8d7455" stroke-width="2.300" ${T}/><path d="M-.9-13h1.800M-.9-15.500h1.800M-.9-18h1.800" stroke="#6b5539" stroke-width=".5"/>`+
      touffe(-9,-26,-14)+touffe(10,-25,14)+touffe(-7,-34,-6)+touffe(1.500,-33.500,4,1.100)+`<g fill="#7f9a3c" stroke="#4f6424" stroke-width=".4"><circle cx="-5.500" cy="-23.500" r="2.100"/><circle cx="7" cy="-21.800" r="2.200"/></g><path class="dt" d="M-6.700-24.200h2.400M-7-23.200h3M-6.500-22.200h2M5.700-22.600h2.600M5.300-21.600h3.300M5.900-20.600h2.200" stroke="#c4d67a" stroke-width=".35" stroke-dasharray=".4 .4"/></g>`;
    const boule=(L,c)=>L.map(([x,y,r,k=.8])=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${n(r*k)}" fill="${c}"/>`).join('');
    const tas=(L,c,w)=>`<path d="${L.map(([x,y])=>`M${x} ${y}h.01`).join('')}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    /* le letchi : bas, rond, presque jusqu'au sol, des grappes rouges partout */
    plusDefs+=`<g id="mt-letchi">${ombre(14)}<path d="M-1.600 0L-.8-8M1.600 0L1-8M0-6L-6-12M0-6L6-12" stroke="#5a4030" stroke-width="2.200" ${T}/>`+boule([[-8,-12,8],[8,-12,8],[0,-10,9,.7],[-5,-18,8.500],[6,-18,8]],'#2c6434')+boule([[-6,-19,6,.6],[4,-20.500,6.500,.6],[9,-14,4.500,.6],[-10,-13.500,4.500,.6]],'#4b8a3e')+
      tas([[-11,-10],[-9.800,-8.800],[-8.800,-10],[-3,-11],[-1.800,-9.800],[-.8,-11],[7,-9.500],[8.200,-8.300],[9.200,-9.600],[-7,-16.500],[-5.800,-15.300],[3,-16],[4.200,-14.800],[5.200,-16],[10.500,-14]],'#c22c3a',2)+tas([[-11.200,-10.300],[-3.200,-11.300],[6.800,-9.800],[-7.200,-16.800],[2.800,-16.300]],'#f07a80',.7)+`</g>`;
    /* le manguier : grand dôme sombre, les mangues pendent au bout de leur tige */
    plusDefs+=`<g id="mt-manguier">${ombre(15)}<path d="M0 0V-12M0-9L-6-16M0-10L6-17" stroke="#58402d" stroke-width="3" ${T}/>`+boule([[-9,-17,9],[9,-17,9],[0,-15,9,.7],[-5,-25,9],[6,-25,9],[0,-30,7]],'#2a5b30')+boule([[-7,-27,6,.55],[4,-31,6,.55],[10,-20,5.500,.5],[-11,-19.500,5.500,.5],[1,-21,6,.45]],'#3f7d3c')+
      `<path d="M-11-13v3M-5-12v4M2-11v3.500M8-13v4M12.500-14v2.500" stroke="#7d8f3a" stroke-width=".6"/>`+tas([[-11,-9.200],[-5,-7.200],[2,-6.700],[12.500,-10.700]],'#f2a52e',2.500)+tas([[8,-8.200]],'#e0603a',2.500)+`</g>`;
    /* le latanier : un tronc droit, des éventails gris-vert */
    /* le goyavier (petits fruits rouges des Hauts), les bambous, les arums, les longoses, les ambavilles du volcan, le cairn, la vigne de Cilaos */
    plusDefs+=`<g id="mt-goyavier">${ombre(11)}<path d="M-1 0L-4-9M0 0V-10M1 0L5-9" fill="none" stroke="#8a6a4a" stroke-width="1.300" ${T}/>`+boule([[-6,-10,6],[6,-10,6],[0,-14,7],[0,-8,7,.6]],'#3c7a3a')+boule([[-6,-12,4.500,.55],[3,-16,5,.55],[7,-11,3.500,.6]],'#66a84a')+tas([[-9,-9],[-4,-7.500],[1,-10.500],[5,-7.500],[9,-10],[-2,-14.500],[5,-14]],'#d3283c',2)+tas([[-9.300,-9.400],[.7,-10.900],[4.700,-14.400]],'#ff9aa0',.7)+`</g>`+
      `<g id="mt-bambous">${[[-7,-7,30,'#8fb34a'],[-4,-3,36,'#a9c65a'],[-1,-1,40,'#7fa540'],[2,3,38,'#a9c65a'],[5,8,31,'#8fb34a']].map(([x,d,h,c])=>`<path d="M${x*.5} 0Q${x*.6} ${-h*.6} ${x+d} ${-h}" fill="none" stroke="${c}" stroke-width="1.700" stroke-linecap="round"/><path d="M${x*.5} 0Q${x*.6} ${-h*.6} ${x+d} ${-h}" fill="none" stroke="#4d6b26" stroke-width="1.700" stroke-dasharray=".5 4.500"/>`).join('')}<path d="M-13-28l-7 1 6-4zM-11-31l-6-3 7 0zM-7-33l-5-5 7 2zM-3-39l-6-2 7-1zM1-39l5-4-3 6zM5-39l7-1-6 4zM10-35l7 0-6 3zM13-30l7 3-8 0zM12-24l6 5-7-2zM-9-22l-6 4 4-6zM4-28l5 3-6 0z" fill="#5f9a3c"/></g>`+
      `<g id="mt-arums"><path d="M-5 0Q-10-3-11-7Q-6-7-3.500-1ZM4 0Q9-3 11-8Q5-7 2.500-1ZM-1 0Q-3-6-1-10Q2-6 1 0Z" fill="#3f8f45"/>${[[-5,-10],[1,-13],[6,-9.500]].map(([x,y])=>`<path d="M${x*.4} 0Q${x*.8} ${y*.5} ${x} ${y}" fill="none" stroke="#5fa84f" stroke-width=".9"/><path d="M${x} ${y+1}Q${x-3} ${y-2} ${x-1.600} ${y-4}Q${x+1} ${y-4} ${x+3} ${y-6}Q${x+2.600} ${y-1} ${x} ${y+1}Z" fill="#fffdf2" stroke="#b9b49a" stroke-width=".35"/><path d="M${x} ${y-.6}l.5-2.600" stroke="#f2b92a" stroke-width=".9" stroke-linecap="round"/>`).join('')}</g>`+
      `<g id="mt-longoses"><path d="M-4 0Q-5-8-8-13M0 0Q0-9 0-16M4 0Q5-8 8-13" fill="none" stroke="#4f8f3c" stroke-width="1.200"/><path d="M-4.500-4l-7-2 7 0zM-5.500-8l-7-1 7-1zM-.2-5l-6-3 6 1zM.2-7l6-3-6 1zM0-11l-5-3 5 1zM4.500-4l7-2-7 0zM5.500-8l7-1-7-1z" fill="#6db04a"/>${[[-8,-14],[0,-17.500],[8,-14]].map(([x,y])=>tas([[x-1.600,y+1],[x+1.600,y+1],[x,y-1],[x-1.200,y-2.600],[x+1.200,y-2.600],[x,y-4.200]],'#ffe38a',2)+tas([[x,y],[x,y-2]],'#f08a2c',.8)).join('')}</g>`+
      `<g id="mt-ambaville">${boule([[-5,-3,5],[4,-3.500,6],[0,-6,5]],'#5c7a4c')}${boule([[-5,-5,3,.6],[4,-6.500,4,.6]],'#8aa56a')}${tas([[-8,-4],[-4,-7],[0,-10],[3,-8.500],[7,-7],[8.500,-3.500],[-1,-5],[4,-4]],'#f4d23c',1.600)}</g>`+
      `<g id="mt-cairn"><path d="M-5 0Q-5-3 0-3T5 0ZM-3.800-3Q-3.600-5.400 .4-5.400T3.800-3ZM-2.600-5.300Q-2-7.400 .3-7.400T2.800-5.300ZM-1.500-7.300Q-1-9 .4-9T1.800-7.300Z" fill="#6a5a66" stroke="#2a2028" stroke-width=".5" stroke-linejoin="round"/></g>`+
      `<g id="mt-vigne"><path d="M-14 0V-9M-5 0V-9M5 0V-9M14 0V-9" stroke="#7a5636" stroke-width="1"/><path d="M-16-9H16" stroke="#7a5636" stroke-width="1"/>${boule([[-12,-10,4.500,.6],[-5,-10.500,5,.6],[3,-10,5,.6],[11,-10.500,5,.6]],'#5f9a3f')}${tas([[-10,-7],[-9,-7.800],[-11,-7.800],[-10,-5.800],[0,-7],[1,-7.800],[-1,-7.800],[0,-5.800],[9,-7],[10,-7.800],[8,-7.800],[9,-5.800]],'#5b2f7c',1.500)}</g>`;
    let ev='';for(const [x,y,r,a] of [[-8,-27,6.500,-150],[8,-27,6.500,-30],[-6,-35,6.500,-120],[6,-35,6.500,-60],[0,-31,7,-90]]){let d=`M${x*.3} -26L${x} ${y}`,f='';for(let k=0;k<9;k++){const t=(a-72+k*18)*D;f+=`${k?'L':'M'}${n(x+Math.cos(t)*r)} ${n(y+Math.sin(t)*r)}`+(k<8?`L${n(x+Math.cos(t+9*D)*r*.78)} ${n(y+Math.sin(t+9*D)*r*.78)}`:'');}
      let ra='';for(let k=1;k<8;k+=2){const t=(a-72+k*18)*D;ra+=`M${x} ${y}L${n(x+Math.cos(t)*r*.85)} ${n(y+Math.sin(t)*r*.85)}`;}ev+=`<path d="${d}" stroke="#b5803f" stroke-width=".9"/><path d="${f}L${x} ${y}Z" fill="#5f9a72"/><path d="${ra}" stroke="#a9d0a0" stroke-width=".6"/>`;}
    plusDefs+=`<g id="mt-latanier">${ombre(8)}<path d="M-1.700 0L-1-26H1L1.700 0Z" fill="#8a7862"/><path d="M-1.500-4h3M-1.400-8h2.800M-1.300-12h2.600M-1.200-16h2.400M-1.100-20h2.200" stroke="#665541" stroke-width=".5"/>${ev}</g>`;
    /* le badamier : des étages bien plats, quelques feuilles rouges */
    plusDefs+=`<g id="mt-badamier">${ombre(14)}<path d="M0 0Q.8-14 0-30M0-11L-11-15M0-12L12-16M0-20L-8-24M0-21L9-25" fill="none" stroke="#6b5644" stroke-width="2.200" ${T}/>`+boule([[-9,-17,9,.32],[9,-18,10,.3],[-6,-25,8.500,.32],[7,-26.500,8.500,.32],[0,-32.500,7.500,.4]],'#3f7f3e')+boule([[-10,-18.500,6.500,.26],[9,-19.500,7,.25],[-7,-26.500,5.500,.28],[6.500,-28,5.500,.28],[-.500,-34,5,.32]],'#74b04e')+tas([[-14,-16.500],[-3,-24.500],[13,-17.500],[4,-31.500],[10,-26]],'#d8472f',1.700)+`</g>`;
    plusDefs+=`<g id="mt-cocotier">${ombre(8)}<path d="M-1.500 0Q-1-12 3-25" fill="none" stroke="#6b5038" stroke-width="2.400" ${T}/><path d="M-1.500 0Q-1-12 3-25" fill="none" stroke="#4a3524" stroke-width="2.200" stroke-dasharray=".4 2.200"/><use href="#mt-palmes1" transform="translate(3 -26) scale(.62)"/></g>`+
      `<g id="mt-bananiers">${[[-5,.8,-7],[4,1,5],[0,.7,0]].map(([x,e,r])=>`<g transform="translate(${x} 0) rotate(${r}) scale(${e})"><path d="M-1.300 0L-.7-13H.9L1.500 0Z" fill="#7d8a45"/><path d="M0-12Q-7-19-13-12Q-7-14 0-10ZM0-12Q7-20 13-13Q7-15 0-10ZM0-12Q-6-24-10-22Q-5-19 0-10ZM0-12Q5-25 10-23Q5-19 0-10Z" fill="#4f9a3c"/><path d="M0-11Q-1-22 1-27Q4-20 1-11Z" fill="#86c455"/><path d="M-.500-12Q-7-17-11.500-13M.500-12Q7-18 11.500-14" fill="none" stroke="#b7e07a" stroke-width=".5"/></g>`).join('')}<path d="M4.500-12q3 1 2.600 4.500" fill="none" stroke="#7d8a45" stroke-width=".8"/><path d="M5.800-10.500h2.600M5.600-9h3M5.900-7.500h2.400" stroke="#e6c83a" stroke-width="1.200" stroke-linecap="round"/><path d="M7.100-6.500l.8 2-1.500.2Z" fill="#8a2a4a"/></g>`+
      `<g id="mt-papayer"><path d="M-.9 0L-.5-17H.7L1.100 0Z" fill="#a79a80"/><path d="M0-17L-7-19M0-17L7-19M0-17L-5-23M0-17L5-23M0-17V-25" stroke="#9cb86a" stroke-width=".6"/>`+boule([[-8,-18.600,3.200,.6],[8,-18.600,3.200,.6],[-5.500,-23.500,3,.65],[5.500,-23.500,3,.65],[0,-26,3,.7]],'#4f9a45')+tas([[-1.500,-15.200],[1.600,-15.200],[0,-13.200]],'#e9a03a',2.300)+`</g>`+
      /* le bougainvillier déborde, rose vif ; la treille de chouchous, fruits vert pâle qui pendent */
      `<g id="mt-bougainvillier">${boule([[-5,-4,5.500],[4,-4.500,6],[0,-8,5]],'#3f7d3a')}${tas([[-8,-5],[-6,-7],[-3.500,-9.500],[0,-11],[3,-10],[6,-8],[8.500,-5.500],[-4.500,-3.500],[1,-6],[5,-3.500],[-1.500,-5]],'#dd2f8c',3)}${tas([[-6.500,-7.600],[-.4,-11.600],[5.600,-8.600],[.6,-6.500]],'#ff8ac4',1.200)}</g>`+
      `<g id="mt-treille"><path d="M-8 0V-6.500M0 0V-6.500M8 0V-6.500" stroke="#7a5638" stroke-width=".9"/><path d="M-10-6.500Q-9-9.500-6-8.500Q-4-10.500-1-8.800Q2-10.500 5-8.700Q8.500-10 10-6.500Q8-5 5-5.600Q2-4.600 0-5.500Q-3-4.500-5-5.500Q-8-4.800-10-6.500Z" fill="#5fa648" stroke="#3a6a2c" stroke-width=".4"/>${tas([[-6,-4],[-2.500,-3.800],[2.600,-4],[6.200,-3.700]],'#c4e08a',1.500)}</g>`;
  }
  const plante=(id,x,y,e=1,m=1)=>`<use href="#mt-${id}" transform="translate(${n(x)} ${n(y)}) scale(${n(e*m)} ${n(e)})"/>`;
  /* ===== LE CIEL : de vraies constellations du ciel de La Réunion ===== */
  /* Gwenael (17/12/2026) : « tu peux essayer de faire des constellations qui existent,
     comme le Scorpion ». Chaque figure est calculée à partir des coordonnées des étoiles
     (ascension droite en heures, déclinaison en degrés, magnitude) par une projection
     stéréographique autour du pôle Sud : l'est est à gauche, comme quand on regarde vers
     le sud. La taille du point suit l'éclat de l'étoile ; Antarès et Bételgeuse sont
     orangées, comme dans le ciel. La bande claire est la Voie lactée, qui traverse
     vraiment le Scorpion et passe tout près du Triangle austral. */
  /* les étoiles qui scintillent sont rangées en trois groupes (trois rythmes) dessinés
     d'un coup après les figures : trois calques animés au lieu d'une trentaine */
  const TW=['','',''];let FIL='';
  const scintille=()=>TW.map((t,i)=>t?`<g${an('mt-scintille',[3.6,4.6,5.6][i],[0,1.7,3.4][i])}>${t}</g>`:'').join('');
  /* La voûte (Gwenael, 23/12/2026 : « une vraie voie lactée qui se déroule, de vraies étoiles ») :
     tout le ciel est placé autour du pôle Sud céleste (AP), comme on le voit de La Réunion en
     regardant vers le sud, et il tourne d'un bloc dans le vrai sens (les astres montent à gauche
     et se couchent à droite). `voute` : ascension droite (h) et déclinaison (°) → point du dessin,
     à l'heure sidérale HS (le Scorpion est alors haut dans le ciel). */
  const AP=[200,96],HS=15.4,BORD=1020;
  const voute=(ra,de)=>{const h=(HS-ra)*15*D,r=Math.min(BORD,355*Math.tan((90+de)*D/2));return [r*Math.sin(h),-r*Math.cos(h)];};
  /* le ciel du grand écran : la Voie lactée déroulée à plat (coordonnées galactiques), 7,5 unités par degré ; les mêmes nombres que
     generer-ciel-large.js, qui fabrique `CIEL_AUSTRAL.large` */
  const TOUR=2700,deroule=(ra,de)=>{const a=(ra*15-192.85948)*D,d=de*D,p=27.12825*D,b=Math.asin(Math.sin(d)*Math.sin(p)+Math.cos(d)*Math.cos(p)*Math.cos(a)),
    l=122.93192-Math.atan2(Math.cos(d)*Math.sin(a),Math.sin(d)*Math.cos(p)-Math.cos(d)*Math.sin(p)*Math.cos(a))/D;return [-(((l-285)%360+540)%360-180)*7.5,-b/D*7.5];};
  let place=voute;                                   /* où `figure` pose ses étoiles : la voûte (téléphone) ou le ciel déroulé (grand écran) */
  const NOMS=[];
  const figure=(et,liens,nom,lx,ly)=>{
    const p=et.map(e=>[...place(e[0],e[1]),Math.min(3,Math.max(1,2.9-.55*e[2])),e[3]||'#fff6dc']);
    let d='';
    for(const [a,b] of liens){                       /* un trait ne touche pas ses étoiles */
      const dx=p[b][0]-p[a][0], dy=p[b][1]-p[a][1], l=Math.hypot(dx,dy), ua=(p[a][2]+2.4)/l, ub=(p[b][2]+2.4)/l;
      if(ua+ub<1)d+=`M${n(p[a][0]+dx*ua)} ${n(p[a][1]+dy*ua)}L${n(p[b][0]-dx*ub)} ${n(p[b][1]-dy*ub)}`;
    }
    let t=`<path d="${d}" fill="none" stroke="#c9ceff" stroke-width=".9" stroke-linecap="round" opacity=".5"/>`;
    p.forEach(([x,y,r,c],i)=>{
      const m=et[i][2];
      if(m<1.9)TW[i%3]+=`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r*3.4)}" fill="url(#mt-lueur-${c===ORANGE?'o':c===BLEU?'b':'c'})"/>`;
      if(m<2)t+=`<path d="M${n(x)} ${n(y-r*2.6)}Q${n(x+r*.35)} ${n(y-r*.35)} ${n(x+r*2.6)} ${n(y)}Q${n(x+r*.35)} ${n(y+r*.35)} ${n(x)} ${n(y+r*2.6)}Q${n(x-r*.35)} ${n(y+r*.35)} ${n(x-r*2.6)} ${n(y)}Q${n(x-r*.35)} ${n(y-r*.35)} ${n(x)} ${n(y-r*2.6)}Z" fill="${c}"/>`;     /* une étoile dessinée, à quatre branches */
      t+=`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}"/>`;
    });
    if(nom){const m=[0,1].map(k=>p.reduce((q,e)=>q+e[k],0)/p.length);NOMS.push([m[0]+lx,m[1]+ly,nom]);}
    return t;
  };
  const ORANGE='#ffb48a',BLEU='#dfe9ff';
  plusDefs+=[['o',ORANGE],['b',BLEU],['c','#fff6dc']].map(([k,c])=>`<radialGradient id="mt-lueur-${k}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset=".35" stop-color="${c}" stop-opacity=".28"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('');
  const SCORPION=[[16.0906,-19.805,2.6],[16.0056,-22.622,2.3],[15.9809,-26.114,2.9],[16.3531,-25.593,2.9],[16.4901,-26.432,1.1,ORANGE],
    [16.5981,-28.216,2.8],[16.8361,-34.293,2.3],[16.8645,-38.047,3],[16.9097,-42.361,3.6],[17.2026,-43.239,3.3],[17.622,-42.998,1.9],
    [17.7931,-40.127,3],[17.7081,-39.03,2.4],[17.5601,-37.104,1.6],[17.5127,-37.296,2.7]];
  /* le Triangle austral (Gwenael, 18/12/2026 : pas de croix sur la carte, même dans le ciel,
     à cause de sa connotation religieuse) : trois étoiles presque aussi brillantes les unes que
     les autres, Atria (orangée), β et γ — un vrai triangle dans le ciel, pour un jeu de maths. */
  const TRIANGLE=[[16.8111,-69.028,1.88,ORANGE],[15.9191,-63.431,2.85],[15.3152,-68.679,2.87]];
  const ORION=[[5.9195,7.407,.5,ORANGE],[5.2423,-8.202,.1,BLEU],[5.4189,6.35,1.6],[5.7959,-9.67,2.1],[5.5334,-.299,2.2],[5.6036,-1.202,1.7],
    [5.6793,-1.943,1.8],[5.5856,9.934,3.3],[6.7525,-16.716,-1.5,BLEU],[6.3783,-17.956,2],[7.1399,-26.393,1.8],[6.9771,-28.972,1.5],[7.4016,-29.303,2.5]];
  const SAGITTAIRE=[[18.4029,-34.385,1.9],[18.3499,-29.828,2.7],[18.4662,-25.422,2.8],[18.9211,-26.297,2.1],[19.0435,-29.88,2.6],
    [18.7609,-26.991,3.2],[19.1157,-27.67,3.3],[18.0968,-30.424,3]];
  const CENTAURE=[[14.66,-60.834,-.1,'#ffeec2'],[14.0637,-60.373,.6,BLEU],[13.6648,-53.466,2.3],[13.9257,-47.288,2.55],[14.5918,-42.158,2.35],
    [14.1114,-36.37,2.06,ORANGE],[13.825,-41.688,3.4],[13.3433,-36.712,2.75],[12.6919,-48.96,2.2],[12.1393,-50.722,2.6]];
  const CARENE=[[6.3992,-52.696,-.7],[8.3752,-59.51,1.9,ORANGE],[9.2848,-59.275,2.2],[10.7159,-64.394,2.7],[10.2289,-70.038,3.3],[9.22,-69.717,1.7]];
  const GRUE=[[21.8988,-37.365,3],[22.4878,-43.495,4],[22.7111,-46.885,2.1,ORANGE],[22.8092,-51.317,3.5],[23.0147,-52.754,4.1],[22.1372,-46.961,1.7,BLEU]];
  const dessinCiel=()=>{
    const rnd=tirage(431);
    let c='';
    /* la vraie Voie lactée et 1 300 vraies étoiles (catalogues : voir ciel-austral.js), chaque
       niveau en un seul tracé : des aplats, aucun flou ; les étoiles sont des traits de longueur 0 */
    const Z=typeof CIEL_AUSTRAL==='undefined'?{voie:'',etoiles:[]}:CIEL_AUSTRAL;
    /* la Voie lactée, version « lumineuse et colorée » choisie par Gwenael (23/12) : lueurs + poussière d'étoiles */
    plusDefs+=[['a','#6a4fd0',.34],['b','#c65fe0',.32],['c','#ff9ec4',.4],['d','#ffe3c4',.36]].map(([i,t,o])=>`<radialGradient id="mt-voie-${i}"><stop offset="0" stop-color="${t}" stop-opacity="${o}"/><stop offset=".5" stop-color="${t}" stop-opacity="${o*.45}"/><stop offset="1" stop-color="${t}" stop-opacity="0"/></radialGradient>`).join('');
    c+=Z.voie;
    Z.etoiles.forEach((d,k)=>{c+=`<path d="${d}" fill="none" stroke="#fff6dc" stroke-width="${[1.3,1.9,2.6,3.4,4.4][k]}" stroke-linecap="round" opacity="${[.5,.65,.8,.92,1][k]}"/>`;});
    for(let k=0;k<54;k++){const r=30+Math.sqrt(rnd())*440,a=rnd()*6.283;TW[k%3]+=`<circle cx="${n(r*Math.cos(a))}" cy="${n(r*Math.sin(a))}" r="${n(.9+rnd()*.8)}" fill="#fff6dc"/>`;}
    c+=figure(SCORPION,[[0,1],[1,2],[1,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14]],'LE SCORPION',-34,18);
    c+=figure(TRIANGLE,[[0,1],[1,2],[2,0]],'LE TRIANGLE AUSTRAL',2,24);
    /* à la place des quatre étoiles voisines du Centaure, rien (Gwenael, 18/12 : pas de croix, même au ciel) */
    c+=figure(CENTAURE,[[0,2],[1,2],[2,3],[3,6],[6,4],[6,5],[6,7],[2,8],[8,9]],'LE CENTAURE',52,-34);
    c+=figure(CARENE,[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]],'LA CARÈNE',10,-17);
    c+=figure(GRUE,[[0,1],[1,2],[2,3],[3,4],[1,5]],'LA GRUE',0,-34);
    c+=figure(ORION,[[0,2],[0,6],[2,4],[4,5],[5,6],[4,1],[6,3],[1,3],[7,0],[7,2],[8,9],[8,10],[10,11],[10,12]],'ORION',20,-60);
    c+=figure(SAGITTAIRE,[[1,0],[0,4],[4,5],[5,1],[1,2],[2,5],[5,3],[3,6],[6,4],[7,1],[7,0]],'LE SAGITTAIRE',0,36);
    c+=figure([[1.6286,-57.237,.5,BLEU]],[],'ACHERNAR',0,24)+figure([[20.4275,-56.735,1.9,BLEU],[22.9608,-29.622,1.2]],[],'',0,0);
    /* un tour en 10 minutes (Gwenael : « plus doucement ») ; le vrai ciel met 24 h ; les noms tournent à l'envers pour rester droits */
    const T=600;
    c+=scintille()+NOMS.map(([x,y,t])=>`<g transform="translate(${n(x)} ${n(y)})"><g${an('mt-tourne',T,0,';animation-direction:reverse;animation-timing-function:linear')}><text text-anchor="middle" font-size="8" font-weight="800" letter-spacing="1.5" fill="#c9ceff" opacity=".85">${t}</text></g></g>`).join('');
    /* LE GRAND ÉCRAN (Gwenael, 24/12/2026 : « est-ce que les étoiles pouvaient pas être sur tout l'écran ? ») : autour du pôle, tout
       se tassait au milieu. Ici la Voie lactée traverse l'écran d'un bord à l'autre, comme dans le vrai ciel, avec les constellations qui
       la bordent vraiment ; elle glisse très lentement, sans fin (le ruban est posé deux fois, à un tour d'écart, plus large que l'écran).
       Pas de Cygne ni d'Aigle : ils dessinent des croix. */
    const T2=1500,PENTE=-5,Z2=Z.large||{voie:'',etoiles:[]};
    place=deroule;TW.fill('');NOMS.length=0;
    let r=Z2.voie;
    Z2.etoiles.forEach((d,k)=>{r+=`<path d="${d}" fill="none" stroke="#fff6dc" stroke-width="${[1.2,1.7,2.3,3,3.8][k]}" stroke-linecap="round" opacity="${[.55,.7,.82,.92,1][k]}"/>`;});
    r+=figure(SCORPION,[[0,1],[1,2],[1,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14]],'LE SCORPION',62,-8)+
      figure(TRIANGLE,[[0,1],[1,2],[2,0]],'LE TRIANGLE AUSTRAL',4,-30)+
      figure(CENTAURE,[[0,2],[1,2],[2,3],[3,6],[6,4],[6,5],[6,7],[2,8],[8,9]],'LE CENTAURE',100,24)+
      figure(CARENE,[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]],'LA CARÈNE',10,-62)+
      figure(ORION,[[0,2],[0,6],[2,4],[4,5],[5,6],[4,1],[6,3],[1,3],[7,0],[7,2],[8,9],[8,10],[10,11],[10,12]],'ORION',0,-60)+
      figure(SAGITTAIRE,[[1,0],[0,4],[4,5],[5,1],[1,2],[2,5],[5,3],[3,6],[6,4],[7,1],[7,0]],'LE SAGITTAIRE',-74,14)+
      figure([[7.5766,31.888,1.6],[7.7553,28.026,1.15,ORANGE],[7.335,21.982,3.5],[6.6285,16.399,1.9],[6.7322,25.131,3],[6.3827,22.514,2.9]],[[0,1],[1,2],[2,3],[0,4],[4,5]],'LES GÉMEAUX',0,0)+
      figure([[4.5987,16.509,.87,ORANGE],[4.4769,19.18,3.5],[4.3299,15.628,3.6],[5.4382,28.607,1.65],[5.6274,21.143,3]],[[0,2],[2,1],[1,3],[0,4]],'LE TAUREAU',4,-20)+
      figure([[5.2782,45.998,.08],[5.9921,44.947,1.9],[5.9954,37.213,2.6],[5.4382,28.607,1.65],[4.9499,33.166,2.7],[5.033,43.823,3]],[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]],'LE COCHER',0,0)+
      figure([[3.4054,49.861,1.8,BLEU],[3.0799,53.506,2.9],[3.7154,47.788,3],[3.9642,40.01,2.9],[3.9022,31.884,2.85],[3.1361,40.956,2.1],[2.845,55.896,3.8]],[[6,1],[1,0],[0,2],[2,3],[3,4],[0,5]],'PERSÉE',44,6)+
      figure([[.153,59.15,2.28],[.6751,56.537,2.24,ORANGE],[.9451,60.717,2.47],[1.4303,60.235,2.68],[1.9066,63.67,3.38]],[[0,1],[1,2],[2,3],[3,4]],'CASSIOPÉE',0,52)+
      figure([[20.6606,15.912,3.8],[20.6258,14.595,3.6],[20.7776,16.124,3.9],[20.724,15.074,4],[20.5535,11.303,4]],[[0,1],[0,2],[2,3],[3,1],[1,4]],'LE DAUPHIN',0,34)+
      figure([[18.6156,38.784,.03,BLEU],[18.746,37.605,4],[18.8347,33.363,3.5],[18.9824,32.69,3.25],[18.9084,36.899,4]],[[0,1],[1,2],[2,3],[3,4],[4,1]],'LA LYRE',0,44);
    /* les lueurs des étoiles vives ne clignotent pas : une opacité animée DANS un groupe qui bouge coûtait un tiers de la fluidité.
       Le scintillement vient de petites étoiles posées à part, immobiles, en un seul groupe qui change par paliers (soley.css) */
    r+=TW.join('');TW.fill('');
    let fixes='';
    {const q=tirage(97);for(let k=0;k<48;k++)fixes+=`<circle cx="${n(X0+q()*W)}" cy="${n(q()*560-420)}" r="${n(1+q()*.9)}" fill="#fff6dc"/>`;}
    fixes=`<g${an('mt-scintille',5,0)}>${fixes}</g>`;
    r+=NOMS.map(([x,y,t])=>`<text transform="translate(${n(x)} ${n(y)}) rotate(${-PENTE})" text-anchor="middle" font-size="8" font-weight="800" letter-spacing="1.5" fill="#c9ceff" opacity=".85">${t}</text>`).join('');
    place=voute;
    /* sur grand écran, le ciel monte jusqu'en haut de la page, derrière le soleil et le titre (Gwenael, 24/12/2026 : « ça fait une
       grande bande violette là-haut ») : HAUT unités de plus, qui débordent du dessin (soley.css, `#wlist`) */
    const HAUT=440,vue=(d,h=0)=>`<svg x="${X0}" y="${-CIEL-h}" width="${W}" height="${CIEL+200+h}" viewBox="${X0} ${-CIEL-h} ${W} ${CIEL+200+h}" overflow="hidden">${d}</svg>`;
    let s=`<rect x="${X0}" y="${-CIEL}" width="${W}" height="${760+CIEL}" fill="url(#mt-ciel)"/>`+
      `<g class="petit-ecran">${vue(`<g transform="translate(${AP})"><g${an('mt-voute',T,0)}>${c}</g></g>`)}</g>`+
      `<g class="grand-ecran">${vue(`<g transform="translate(200 -62) rotate(${PENTE})"><g${an('mt-ruban',T2,0)}><g transform="translate(250)"><g id="mt-ciel-large">${r}</g><use href="#mt-ciel-large" x="${-TOUR}"/></g></g></g>${fixes}`,HAUT)}</g>`;
    /* une étoile filante passe de temps en temps */
    FIL=`<g${an('mt-filante',13,4)}><path d="M236 -128l30 -12" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".9"/><circle cx="236" cy="-128" r="1.7" fill="#fff"/></g>`;
    FIL+=`<g${an('mt-filante',19,11,'',aile(-500,-440))}><path d="M-500 -96l30 -12" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".9"/><circle cx="-500" cy="-96" r="1.7" fill="#fff"/></g>`;
    FIL+=`<g${an('mt-filante',23,2,'',aile(800,860))}><path d="M800 -110l30 -12" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".9"/><circle cx="800" cy="-110" r="1.7" fill="#fff"/></g>`;
    return s;
  };
  /* ===== MAFATE (en haut) : ciel de l'aube, remparts du cirque, îlets ===== */
  const dessinMafate=()=>{
    const rnd=tirage(7);
    for(let k=0;k<280;k++)rnd();        /* (les anciennes étoiles du bas du ciel : le tirage des pentes en dépend) */
    /* Les remparts (refaits le 18/12/2026, relevé de la carte : les pointes en triangle
       faisaient « les Alpes »). D'après les photos prises du Maïdo : de hautes MURAILLES presque
       verticales, à la crête longue et presque plate, CONTINUE (Gwenael : « on ne voit pas derrière les
       remparts »), rayées de ravines ;
       au pied, dans le cirque, des arêtes plus aiguës (les crêtes intérieures). */
    const q=tirage(3109);
    let crete=`M${X0} 150`,ravs='';
    for(let x=X0;x<X1;){
      const l=110+q()*170,y0=118+q()*26,y1=y0+(q()-.5)*16;
      crete+=`L${n(x+6)} ${n(y0)}L${n(x+l-14)} ${n(y1)}L${n(x+l-5)} ${n(y1+2+q()*4)}`;
      for(let r=x+10;r<x+l-14;r+=9+q()*16)ravs+=`M${n(r)} ${n(y0+(y1-y0)*(r-x)/l+3)}q${n(q()*4-2)} ${n(30+q()*30)} ${n(q()*6-3)} ${n(70+q()*70)}`;
      x+=l;}
    let s=`<path d="${crete}L${X1} 150L${X1} 420L${X0} 420Z" fill="#3a4470"/>`+
      `<path d="${ravs}" fill="none" stroke="#262c50" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`+
      `<path d="${crete}" fill="none" stroke="#7d86b8" stroke-width="1.2" stroke-linejoin="round" opacity=".55"/>`;
    /* le pied des remparts : des pentes boisées arrondies, OPAQUES (Gwenael : « on voit derrière
       tes remparts, ils sont transparents » : les pointes bleutées et le voile de brume posés
       devant la muraille faisaient croire qu'on voyait à travers) */
    s+=bande(rnd,232,14,70,false,420,'#2c5646');
    /* (Gwenael, 23/12/2026 au soir : « Mafate, c'est pas tout plat », « un îlet au bord de la montagne », celui
       où on arrive de Cilaos : Marla) : des crêtes intérieures raides, un pan au soleil et un pan à l'ombre,
       et des îlets qui sont de VRAIS replats, à des hauteurs différentes, coupés net au bord des ravines
       (d'après le carnet de Mafate du Parc national : remparts, crêtes abruptes, vallées encaissées). */
    const crete2=(x,y,w,m=1)=>{const h=286-y;return `<g transform="translate(${x} 286) scale(${m} 1)"><path d="M${n(-w)} 0L${n(-w*.62)} ${n(-h*.42)}L${n(-w*.4)} ${n(-h*.5)}L${n(-w*.16)} ${n(-h*.92)}L0 ${-h}L${n(w*.14)} ${n(-h*.8)}L${n(w*.36)} ${n(-h*.58)}L${n(w*.52)} ${n(-h*.3)}L${n(w)} 0Z" fill="#3b7657"/>`+
      `<path d="M0 ${-h}L${n(w*.14)} ${n(-h*.8)}L${n(w*.36)} ${n(-h*.58)}L${n(w*.52)} ${n(-h*.3)}L${n(w)} 0H${n(w*.1)}L${n(-w*.04)} ${n(-h*.36)}L${n(w*.06)} ${n(-h*.6)}Z" fill="#265041"/><path d="M${n(-w*.16)} ${n(-h*.92)}L${n(-w*.24)} ${n(-h*.5)}L${n(-w*.2)} 0M${n(-w*.4)} ${n(-h*.5)}L${n(-w*.48)} 0M${n(w*.3)} ${n(-h*.6)}L${n(w*.34)} 0" fill="none" stroke="#1f4537" stroke-width="1.3" stroke-linejoin="round" opacity=".55"/>`+
      `<path d="M${n(-w*.62)} ${n(-h*.42)}L${n(-w*.4)} ${n(-h*.5)}L${n(-w*.16)} ${n(-h*.92)}L0 ${-h}" fill="none" stroke="#7fb488" stroke-width="1" stroke-linejoin="round" opacity=".7"/></g>`;};
    for(const [x,y,w,m] of [[-740,214,62,1],[-600,222,48,-1],[-425,206,66,1],[-232,216,54,-1],[-40,221,46,1],[276,210,58,-1],[440,216,50,1],[632,204,64,-1],[792,218,52,1],[960,208,60,-1],[1120,218,56,1]])s+=crete2(x,y,w,m);
    s+=bande(rnd,262,30,60,false,440,'#2f6a4c');                      /* pentes vertes du cirque */
    /* les coureurs du Grand Raid (la Diagonale des Fous traverse Mafate de nuit), leurs frontales en file sur la pente du fond */
    /* le sentier des coureurs, à flanc de montagne */
    s+='<path d="M-800 255Q-560 255-260 249.500T130 253.500T510 249.500T1000 255L1200 253" fill="none" stroke="#c9b184" stroke-width="1.300" stroke-linecap="round" stroke-dasharray="3 1.600" opacity=".5"/>';
    s+=evt('raid',44,`<g transform="translate(-560 251)"><g${an('mt-raid',44,0)}>${[[0,'#e0324b','#c98d5e'],[-13,'#ffd23a','#8a5a3a'],[-22,'#5ab4e0','#5e3a24'],[-41,'#8fd35e','#e9b58c']].map(([x,c,p],i)=>`<g transform="translate(${x} 0) scale(.5)"><path d="M3.500-15.500L27-19Q31-12 27-6Z" fill="#fff3b0" opacity=".34"/>${jambes('#2a2a3c',1.700,.8,i*.2)}<path d="M-2.400-12.400Q.6-13.600 3.200-12L1.800-5H-2Z" fill="${c}" stroke="#1b1020" stroke-width=".4"/><rect x="-4.400" y="-12" width="2.600" height="4.600" rx="1" fill="#3a3f58"/><path d="M2.400-11L4.600-8.600L7-9.600M-1.600-11L-4.400-8.400L-3-6.600" fill="none" stroke="${p}" stroke-width="1.200" stroke-linecap="round" stroke-linejoin="round"/><circle cx="1.400" cy="-15.200" r="2.400" fill="${p}"/><path d="M-1.100-15.900h5" stroke="#23262c" stroke-width="1"/><circle cx="4" cy="-15.900" r="1.200" fill="#fffbe0"/></g>`).join('')}</g></g>`,' cache');
    s+='@@ILETS@@';
    s+=bande(rnd,290,18,80,false,440,'#357a52');
    /* Les îlets (Gwenael, 23/12/2026 : « les maisons de Mafate, elles sont moches ») : des cases en
       TÔLE, vues de face, petit toit à deux pentes en tôle ondulée, volets de bois peints, cuisine en
       appentis, sur un replat défriché, avec le jardin créole (bananiers, chouchous, linge qui sèche).
       La porte de la première case reste au même endroit : les grimpeurs l'ouvrent (plus bas). */
    const N='#3a1d12';
    const caseTole=(x,y,mur,toit,vol,porte,e=1,m=1)=>{
      let on='',ot='';for(let k=1.6;k<18;k+=1.5)on+=`M${n(k)} .6V10`;for(let k=0;k<=9;k++)ot+=`M${n(2.4+k*1.5)}-6.4L${n(-.6+k*2.15)} .3`;
      return `<g transform="translate(${x} ${y}) scale(${e*m} ${e})">`+
        `<path d="M18 3.4H26V10H18Z" fill="${mur}" stroke="${N}" stroke-width=".8"/><path d="M20 3.6V10M22 3.8V10M24 4V10" stroke="${N}" stroke-width=".35" opacity=".35"/><path d="M17.6 1.6L27.4 3.6V4.6L17.6 3.4Z" fill="#a9a6ad" stroke="${N}" stroke-width=".7" stroke-linejoin="round"/>`+
        `<path d="M0 0H18.4V10H0Z" fill="${mur}" stroke="${N}" stroke-width=".9"/><path d="${on}" stroke="${N}" stroke-width=".35" opacity=".28"/><path d="M0 .4H18.4V2H0Z" fill="${N}" opacity=".22"/>`+
        `<path d="M-1.8 .7L1.7-6.9H16.7L20.2 .7Z" fill="${toit}" stroke="${N}" stroke-width=".9" stroke-linejoin="round"/><path d="${ot}" stroke="${N}" stroke-width=".4" opacity=".4"/><path d="M1.9-6.7H16.5" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".45"/>`+
        `<rect x="5" y="1.6" width="5.4" height="8.2" fill="${porte}" stroke="${N}" stroke-width=".8"/>`+
        `<rect x="13" y="3" width="2.6" height="3.4" fill="#33424f"/><path d="M11.6 2.8h1.5v3.8h-1.5ZM15.5 2.8h1.5v3.8h-1.5Z" fill="${vol}" stroke="${N}" stroke-width=".35"/><rect x="1.4" y="3" width="2.4" height="3.6" fill="${vol}" stroke="${N}" stroke-width=".4"/><path d="M3.6 10.6h8" stroke="#b9a48a" stroke-width="1.2" stroke-linecap="round"/><g class="dt"><path d="M6 2.400h3.400v2.800H6ZM6 6h3.400v3H6Z" fill="none" stroke="#2b1a1a" stroke-width=".22" opacity=".6"/><path d="M9.500 6h.01" stroke="#ffd97a" stroke-width=".55" stroke-linecap="round"/><path d="M13 3h2.600v.9q-.65 .5-1.300 0q-.65 .5-1.300 0Z" fill="#fff" opacity=".9"/><path d="M14.300 3.900V6.400M11.800 3.700h1.100M11.800 4.700h1.100M11.800 5.700h1.100M15.700 3.700h1.100M15.700 4.700h1.100M15.700 5.700h1.100" stroke="#2b1a1a" stroke-width=".18"/><path d="M-.5-.3h.01M2.500-.3h.01M5.500-.3h.01M8.500-.3h.01M11.500-.3h.01M14.500-.3h.01M17.500-.3h.01M2.200-5.200h.01M5.200-5.200h.01M8.200-5.200h.01M11.200-5.200h.01M14.200-5.200h.01" stroke="#2b1a1a" stroke-width=".4" stroke-linecap="round" opacity=".7"/><path d="M1.500 9.500v-1.200h2.200v1.200Z" fill="#b5562c" stroke="#3a1d12" stroke-width=".2"/><path d="M2 8.300q-.6-1.200-1.200-1M2.600 8.300v-1.500M3.200 8.300q.6-1.200 1.200-1" fill="none" stroke="#4f9a3c" stroke-width=".35" stroke-linecap="round"/></g></g>`;};
    /* un bananier : faux tronc, longues feuilles arquées et déchirées, un régime */
    const bananier=(x,y,e)=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="M-.9 0Q-.4-5-.3-9H.7Q.6-5 1 0Z" fill="#7d8a45"/>`+
      [[-62,9],[-28,10],[8,10.5],[38,10],[70,8.6]].map(([a,l],i)=>`<path transform="translate(.2 -8.6) rotate(${a})" d="M0 0Q-3.2 ${-l*.5} 0 ${-l}Q2.6 ${-l*.5} 0 0Z" fill="${i%2?'#5fae4a':'#7cc25a'}" stroke="#2c5a30" stroke-width=".35"/>`).join('')+`<path d="M.8-7.6q1.6 .6 1.4 3" fill="none" stroke="#5a6b30" stroke-width=".5"/><ellipse cx="2.2" cy="-4" rx="1" ry="1.5" fill="#d9c13a"/><g class="dt"><path d="M1.500-4.700q.700 .4 1.400 0M1.300-4q.9 .4 1.800 0M1.500-3.300q.7 .4 1.400 0" fill="none" stroke="#8a7418" stroke-width=".2"/><path d="M2.200-2.500v.8" stroke="#5a6b30" stroke-width=".25"/><ellipse cx="2.200" cy="-1.300" rx=".4" ry=".7" fill="#7a2f4a"/></g></g>`;
    const linge=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M0 0V-7M15 0V-7M0-6.6Q7.5-5.2 15-6.6" fill="none" stroke="#5a4230" stroke-width=".6"/><path d="M2-6.2h2.6v3.6H2Z" fill="#ff8a5c"/><path d="M5.6-5.9h3.2v2.6H5.6Z" fill="#fff"/><path d="M9.8-6h2.8v4H9.8Z" fill="#5ab4e0"/><g class="dt"><path d="M2-3.200h2.600M2-3.700h2.600M5.600-4.900h3.200M5.600-4.400h3.200" stroke="#fff" stroke-width=".25"/><path d="M5.600-4.900h3.200M5.600-4.300h3.200" stroke="#e0324b" stroke-width=".25"/><path d="M10.500-5h.01M11.700-4.600h.01M10.900-3.600h.01M11.900-2.900h.01" stroke="#fff" stroke-width=".45" stroke-linecap="round"/><path d="M2.400-6.500v.7M4.200-6.500v.7M6-6.200v.7M8.400-6.200v.7M10.200-6.300v.7M12.200-6.300v.7" stroke="#c9a060" stroke-width=".35"/></g></g>`;
    const potager=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M0 0L2-4.4H15L18 0Z" fill="#8a6242"/><path d="M1.6-.8h14.6M2.6-2.4h13M3-3.8h11.4" stroke="#8fd35e" stroke-width="1.1" stroke-dasharray="1.2 1.1" stroke-linecap="round"/><g class="dt"><path d="M17 .2v-2.600" stroke="#4a3020" stroke-width=".3"/><path d="M14.800-3.600h4.400v1.300h-4.400Z" fill="#fff6df" stroke="#8a6a3a" stroke-width=".15"/>${ecrit(17,-2.600,'BRÈDES',.95,'#2f6a38')}</g></g>`;
    const COUL=[['#a8d5d8','#d8434f','#f2c14e','#2f7fd0'],['#f2d59a','#b5573a','#39855a','#39855a'],['#e9b7a4','#5a8fae','#fff1d8','#c9423e'],['#cfe0a8','#c9423e','#2f7fd0','#7a4ab8'],['#e4e0d6','#a65a3c','#c9423e','#2f7fd0']];
    /* --- chaque îlet a son visage (Gwenael : « c'est trop semblable ») --- */
    const P2=p=>`${n(p[0])} ${n(p[1])}`;
    /* le replat : la falaise qui tombe dans la ravine, ses pans et ses coulures, puis l'herbe rase au bord */
    const replat=(x,y,w,g,fond=5.8)=>{const q=tirage(g),a=x-w/2,b=x+w/2,H=[],B=[],K=Math.round(w/8);
      for(let k=0;k<=K;k++){const t=k/K,u=a+w*t+(k&&k<K?(q()-.5)*9:0);H.push([u,y+(k&&k<K?2.6+q()*2.6:0)]);B.push([x+(u-x)*1.34+(q()-.5)*3,y+46]);}
      let clair='',ombre='',noir='',plis='',mousse='';
      for(let k=0;k<K;k++){const h=.34+q()*.3,m=[H[k][0]+(B[k][0]-H[k][0])*h+(q()-.5)*3,y+46*h],m2=[H[k+1][0]+(B[k+1][0]-H[k+1][0])*h+(q()-.5)*3,y+46*h],
          d=`M${P2(H[k])}L${P2(H[k+1])}L${P2(m2)}L${P2(B[k+1])}L${P2(B[k])}L${P2(m)}Z`,t=k/K+(q()-.5)*.3;
        if(k%2)noir+=d;else if(t<.55)clair+=d;else ombre+=d;
        plis+=`M${P2(H[k])}L${P2(m)}L${P2(B[k])}`;
        if(q()<.6){const r=2.4+q()*2.4,mx=m[0]+3,my=m[1]+q()*8-4;mousse+=`M${n(mx-r)} ${n(my)}a${n(r)} ${n(r*.6)} 0 0 1 ${n(2*r)} 0q${n(-r)} ${n(r*.8)} ${n(-2*r)} 0Z`;}}
      /* le pied se perd dans la forêt de la ravine */
      let foret='';for(let u=x-w*.72;u<x+w*.72;u+=9+q()*7){const r=7+q()*5;foret+=`<ellipse cx="${n(u)}" cy="${n(y+45+q()*4)}" rx="${n(r)}" ry="${n(r*.62)}"/>`;}
      return `<path d="${clair}" fill="#5d7b57"/><path d="${ombre}" fill="#486751"/><path d="${noir}" fill="#3d5b48"/><path d="${plis}" fill="none" stroke="#28402f" stroke-width=".8" stroke-linejoin="round" opacity=".5"/><path d="${mousse}" fill="#3f8a52"/><g fill="#2f6a4c">${foret}</g>`+
        `<path d="M${n(a-1)} ${n(y+.6)}Q${n(a+w*.1)} ${n(y-fond+.4)} ${n(x)} ${n(y-fond)}Q${n(b-w*.1)} ${n(y-fond+.6)} ${n(b+1)} ${n(y+.6)}${H.slice().reverse().map(p=>`L${n(p[0])} ${n(p[1]+.6)}`).join('')}Z" fill="#8fbb60"/><path d="M${H.map(p=>`${n(p[0])} ${n(p[1]+.4)}`).join('L')}" fill="none" stroke="#c4dd8a" stroke-width="1" stroke-linejoin="round"/>`;};
    const pres=(x,y,rx)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${n(rx*.13)}" fill="#86b35a"/>`;
    /* un filao des Hauts (à Marla et à Roche Plate), en fuseau léger */
    const filaoH=(x,y,e)=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="M0 0V-8" stroke="#6b5a48" stroke-width="1.2"/><path d="M0-25Q5.600-15 4.400-5Q0-3-4.400-5Q-5.600-15 0-25Z" fill="#3f6b52"/><path d="M-.6-23Q-4-14-3-6M1.200-19l1.800 4M.8-13l2.200 4M-2-12l-1.200 4" fill="none" stroke="#7fa885" stroke-width=".8" stroke-linecap="round"/></g>`;
    const vache=(x,y,m=1,c='#8a5432',broute='')=>`<g transform="translate(${x} ${y}) scale(${n(.8*m)} .8)"><path d="M-3.400-2V0M-1.800-2V0M2-2V0M3.600-2V0" stroke="#4a2c1a" stroke-width=".9"/><path d="M-4.400-5.200Q0-6.200 4.200-5.200L4.600-2.200Q0-1.200-4.200-2Z" fill="${c}" stroke="${N}" stroke-width=".4"/><g${broute}><path d="M4-5.600L6.600-4.600L7.400-2.600L5.600-2.200L4-3.600Z" fill="${c}" stroke="${N}" stroke-width=".4"/><path d="M5-5.600L4.600-7M6-5.400L6.800-6.600" stroke="#efe6da" stroke-width=".6"/></g><path d="M-4.400-5L-5.400-2" stroke="${N}" stroke-width=".5"/></g>`;
    const cabri=(x,y,m=1,c='#f4efe4')=>`<g transform="translate(${x} ${y}) scale(${n(.62*m)} .62)"><path d="M-2.600-2V0M2.400-2V0M-1.200-2V0M1.200-2V0" stroke="${N}" stroke-width=".7"/><path d="M-3.400-4.600H2.600L3.200-1.800H-3Z" fill="${c}" stroke="${N}" stroke-width=".4"/><path d="M2.400-4.800L4.200-7.400L6.400-5.800L4.200-4Z" fill="${c}" stroke="${N}" stroke-width=".4"/><path d="M4.200-7.400L3-9.200" stroke="${N}" stroke-width=".6"/></g>`;
    const cloture=(x0,x1,y)=>{let d='';for(let x=x0;x<=x1;x+=5)d+=`M${x} ${y}v-3.600`;return `<path d="${d}M${x0} ${y-2.600}H${x1}M${x0} ${y-1.200}H${x1}" stroke="#7a5638" stroke-width=".7" stroke-linecap="round"/>`;};
    const solaire=(x,y)=>`<path d="M${x} ${y}l2-4.400h7l2 4.400Z" fill="#27407a" stroke="#cfd6e6" stroke-width=".5"/><path d="M${x+4} ${y}l.8-4.400M${x+7.600} ${y}l-.8-4.400M${x+1} ${y-2.200}h9" stroke="#8fa6da" stroke-width=".4"/>`;
    const tente=(x,y,c)=>`<path d="M${x-5} ${y}L${x} ${y-6}L${x+5} ${y}Z" fill="${c}" stroke="${N}" stroke-width=".5"/><path d="M${x} ${y-6}L${x-1.600} ${y}H${x+1.600}Z" fill="#2b2230"/>`;
    const mais=(x0,x1,y)=>{let d='',e='';for(let x=x0;x<=x1;x+=2.600){d+=`M${n(x)} ${y}v-5M${n(x)} ${y-2}l-1.300-1.600M${n(x)} ${y-3}l1.300-1.600`;e+=`M${n(x)} ${y-5.200}v-.6`;}return `<path d="${d}" stroke="#5f9e44" stroke-width=".8" stroke-linecap="round"/><path d="${e}" stroke="#e6c24a" stroke-width=".9" stroke-linecap="round"/>`;};
    /* un gîte : long bâtiment en tôle, varangue devant, table des randonneurs */
    const gite=(x,y,mur,toit,e=.72)=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="M0-10H36V0H0Z" fill="${mur}" stroke="${N}" stroke-width=".9"/><path d="M4-7.400h5V0H4ZM27-7.400h5V0H27Z" fill="#7a4a2c" stroke="${N}" stroke-width=".6"/><path d="M12.500-7h4v3.600h-4ZM20-7h4v3.600h-4Z" fill="#33424f" stroke="#fff" stroke-width=".6"/><path d="M-3-9.400L2-17H34L39-9.400Z" fill="${toit}" stroke="${N}" stroke-width=".9" stroke-linejoin="round"/><path d="M6-16.800L4-9.600M12-16.800L11-9.600M18-16.800V-9.600M24-16.800L25-9.600M30-16.800L32-9.600" stroke="${N}" stroke-width=".4" opacity=".45"/><path d="M-2-9.200V0M11-9.200V0M25-9.200V0M38-9.200V0" stroke="#efe6da" stroke-width="1"/></g>`;
    let hauts='';
    /* MARLA (352) : un grand replat au bord du vide, au pied des crêtes ; cases dispersées, filaos, vaches. L'herbe va
       jusque derrière les cases du fond (Gwenael, 24/12/2026 : « on a l'impression qu'elle vole au-dessus de la vache ») */
    hauts+=replat(352,262,100,5,13)+filaoH(306,259,.8)+filaoH(313,258,.62)+filaoH(392,259,.86)+filaoH(399,260,.6)+
      `<g transform="translate(366 248.500) scale(.6)">${caseTole(0,0,...COUL[1])}</g><g transform="translate(320 247.500) scale(.66)">${caseTole(0,0,...COUL[2])}</g><g transform="translate(345 252.400) scale(.8)">${caseTole(0,0,...COUL[0])}</g>`+
      cloture(368,398,263)+vache(376,262.400)+vache(388,261.600,-1,'#e9dfd0')+vache(330,263.600,1,'#5a3a28',an('mt-broute',26,8))+panneau(341,264.600,['MARLA'],.7);
    /* LA NOUVELLE (-150) : l'école et son drapeau, la cour, les panneaux solaires */
    hauts+=replat(-150,250,96,8)+`<g transform="translate(-172 249)"><path d="M0-9H30V0H0Z" fill="#f6dc8c" stroke="${N}" stroke-width=".8"/><path d="M-2-8.600L2-14H28L32-8.600Z" fill="#c9423e" stroke="${N}" stroke-width=".8" stroke-linejoin="round"/><path d="M3-6.400h4v3.200H3ZM10-6.400h4v3.200h-4ZM23-6.400h4v3.200h-4Z" fill="#9fd3ea" stroke="${N}" stroke-width=".5"/><path d="M17-6.400h4V0h-4Z" fill="#2f7fd0" stroke="${N}" stroke-width=".5"/>${ecrit(15,-7,'ÉCOLE',1.500,'#3a1d12')}</g>`+
      `<path d="M-136 251V233" stroke="#efe6da" stroke-width=".9"/><path d="M-135.600 233.400h2.600v4.600h-2.600Z" fill="#2f5fd0"/><path d="M-133 233.400h2.600v4.600h-2.600Z" fill="#fff"/><path d="M-130.400 233.400h2.600v4.600h-2.600Z" fill="#e0324b"/>`+
      solaire(-128,251)+solaire(-116,250.600)+`<g transform="translate(-194 243) scale(.6)">${caseTole(0,0,...COUL[4])}</g>`+[[-150,251.600,'#ff5a4d'],[-144,250.800,'#2f7fd0'],[-140,251.800,'#ffd23a']].map(([x,y,k])=>`<path d="M${x} ${y}v-3" stroke="${k}" stroke-width="1.700" stroke-linecap="round"/><circle cx="${x}" cy="${y-4.600}" r="1" fill="#8a5a3a"/>`).join('');
    /* un gîte et les tentes des randonneurs (560) */
    hauts+=replat(560,254,92,12)+gite(526,254,'#e8e0cf','#3f8a6a')+tente(566,256,'#ff8a2a')+tente(577,255,'#2fb3b0')+tente(589,255.600,'#ec5f9e')+bananier(521,254,.6);
    /* un îlet minuscule, tout seul sur son piton (704) */
    hauts+=replat(704,240,44,19)+`<g transform="translate(694 230) scale(.72)">${caseTole(0,0,...COUL[3])}</g>`+bananier(688,240,.66)+filaoH(722,239,.6);
    /* les champs en terrasses et les cabris (-334) */
    hauts+=replat(-334,256,98,27)+`<path d="M-351 255H-317M-353 258.800H-323" stroke="#9a7a4c" stroke-width="1.600"/>`+mais(-350,-318,255)+mais(-352,-324,259)+cabri(-306,257)+cabri(-298,259,-1,'#5a4636')+cabri(-292,256.400,1,'#cdb79a')+`<g transform="translate(-378 246) scale(.72)">${caseTole(0,0,...COUL[1])}</g>`;
    /* un hameau sous les filaos (-530) et le plateau de la citerne (1010) */
    hauts+=replat(-530,246,70,33)+filaoH(-556,244,.9)+filaoH(-548,243,.7)+filaoH(-503,244,.8)+`<g transform="translate(-540 236) scale(.7)">${caseTole(0,0,...COUL[2])}</g>`+
      replat(1010,252,84,41)+`<path d="M976 252v-6h10v6Z" fill="#8fa0ae" stroke="${N}" stroke-width=".6"/><ellipse cx="981" cy="246" rx="5" ry="1.300" fill="#c9d6de" stroke="${N}" stroke-width=".5"/>`+gite(996,252,'#a8d5d8','#b5573a',.6)+bananier(1026,252,.7)+bananier(1034,253,.56)+bananier(1042,252,.66);
    /* PLUS DE VARIÉTÉ (Gwenael, 25/12/2026 : « Mafate, c'est un peu tout semblable », et il aime les petites cases : elles ne bougent pas) :
       une passerelle au-dessus de la ravine, des treilles de chouchous, des papayers, des bouquets d'arbres et un sentier dans les pentes */
    let bois='';{const q=tirage(1207),F=['#2a5c43','#357050','#24543c'];
      for(const [x,y,k] of [[8,252,4],[118,250,5],[206,258,4],[-252,262,5],[-64,254,6],[-430,256,5],[-640,252,6],[470,256,5],[640,258,5],[770,252,6],[920,256,4],[1090,250,6]])
        for(let i=0;i<k;i++){const a=x+i*6.500+q()*3,h=8+q()*9,w=3.500+q()*2.500;bois+=i%3===1?`<path d="M${n(a)} ${y+2}L${n(a-w*.7)} ${n(y-h*.2)}L${n(a)} ${n(y-h*1.250)}L${n(a+w*.7)} ${n(y-h*.2)}Z" fill="${F[1]}"/>`:`<ellipse cx="${n(a)}" cy="${n(y-h*.45)}" rx="${n(w)}" ry="${n(h*.55)}" fill="${F[i%3]}"/>`;}}
    const lacet=(x,y,m=1)=>`<path transform="translate(${x} ${y}) scale(${m} 1)" d="M0 22Q14 18 22 14T4 8T20 2T10-5" fill="none" stroke="#c9b184" stroke-width="1.300" stroke-linecap="round" stroke-dasharray="3 1.600" opacity=".7"/>`;
    /* la passerelle de câbles et de planches, entre l'îlet aux cabris et La Nouvelle */
    const passerelle=(x0,y0,x1,y1)=>{let v='';const N2=12,cy=(y0+y1)/2+13;const B=(t,h)=>[x0+(x1-x0)*t,(1-t)*(1-t)*y0+2*t*(1-t)*cy+t*t*y1-h];for(let k=1;k<N2;k++){const a=B(k/N2,0),b=B(k/N2,4.600);v+=`M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`;}
      const m=(x0+x1)/2;return `<path d="M${x0} ${y0+1}V${y0-7}M${x1} ${y1+1}V${y1-7}" stroke="#6b4a2e" stroke-width="1.500"/><path d="M${x0} ${y0-6}Q${m} ${n(cy-5)} ${x1} ${y1-6}${v}" fill="none" stroke="#d9d2c2" stroke-width=".5"/><path d="M${x0} ${y0}Q${m} ${n(cy)} ${x1} ${y1}" fill="none" stroke="#a9794a" stroke-width="1.700"/>`;};
    hauts=bois+lacet(-60,256)+lacet(462,256,-1)+hauts+passerelle(-286,258,-197,252)+plante('treille',312,265.500,.62)+plante('papayer',-117,251,.6)+plante('papayer',603,254,.62)+plante('treille',-384,257.500,.7)+plante('letchi',-512,247,.55)+plante('manguier',1000,252.500,.5);
    s=s.replace('@@ILETS@@',()=>hauts);
    /* en bas, trois îlets de fond de vallée. Le premier (30) : la porte de la case reste à sa place, les grimpeurs l'ouvrent */
    s+=pres(54,272.500,42)+`<ellipse cx="48" cy="273.400" rx="24" ry="2.600" fill="#c9a877" opacity=".75"/>`+bananier(24,272,.95)+bananier(63,269,.8)+caseTole(67,260.600,...COUL[2],.8)+caseTole(30,262,...COUL[0])+potager(58,276);
    /* la case aux poules (170) */
    s+=pres(178,287,38)+`<ellipse cx="180" cy="288.600" rx="26" ry="2.600" fill="#c9a877" opacity=".75"/>`+caseTole(166,276.400,...COUL[3])+cloture(196,214,285)+linge(146,290)+bananier(152,285,.8);
    /* l'aire de l'hélicoptère et ses colis (860) */
    s+=pres(858,294,44)+`<ellipse cx="846" cy="294" rx="19" ry="3.600" fill="#cfc6b4" stroke="#fff" stroke-width=".9"/><path d="M841 292.400v3.200M851 292.400v3.200M841 294h10" stroke="#e0324b" stroke-width="1.200"/><path d="M872 293h6v-5h-6ZM879 294h7v-6h-7ZM874 288h5v-4h-5Z" fill="#d9b27a" stroke="${N}" stroke-width=".6"/>`+caseTole(888,281,...COUL[4],.8);
    s+=plante('treille',204,289.500,.8)+plante('papayer',85,271.500,.66)+plante('letchi',163,277.500,.5)+plante('manguier',824,293,.55);
    s+=panneau(100,281.500,['‹ ROCHE PLATE','MARLA ›'],.9)+panneau(85,274.500,['GÎTE'],.8);
    /* à trouver : le facteur de Mafate, qui fait sa tournée à pied, la sacoche jaune en travers */
    s+=`<path d="M88 281Q104 291 122 288.600T143 287.500" fill="none" stroke="#c9a877" stroke-width="1.800" stroke-linecap="round" opacity=".6"/><g transform="translate(115 288.800) scale(.62)"><path d="M-1-5L-3 0M1-5L3-.4" stroke="#2f2a3a" stroke-width="1.700" stroke-linecap="round"/><rect x="-2.600" y="-12.600" width="5.200" height="8.200" rx="1.800" fill="#2f5fa8" stroke="${N}" stroke-width=".5"/><path d="M-2.400-12L3-6.400" stroke="#ffd23a" stroke-width=".9"/><rect x="1.600" y="-8" width="5" height="4.200" rx=".8" fill="#ffd23a" stroke="${N}" stroke-width=".5"/>${ecrit(4.100,-5.400,'LA POSTE',.95,'#1c3f94')}<circle cy="-15" r="2.400" fill="#8a5a3a"/><path d="M-2.700-15.400a2.700 2.700 0 0 1 5.400 0H4.400" fill="#2f5fa8" stroke="#2f5fa8" stroke-width=".5"/></g>`;
    /* rare et drôle : la poule s'est sauvée, il lui court après, elle l'embrouille */
    s+=evt('poule',24,`<g${an('mt-poule',24,0)} opacity="0"><g${an('mt-poule-r',24,0)}><g${an('mt-trotte',.5,0)}><path d="M-.6 0V-1.400M.8 0V-1.400" stroke="#e0a021" stroke-width=".5"/><path d="M-3.600-4.800Q-2.600-2.600 0-3.200Q1.600-3.600 2-5.600L3.200-5L2.600-2.400Q1-.8-1-1.200Q-3.200-1.600-3.600-4.800Z" fill="#c8643a" stroke="${N}" stroke-width=".35"/><path d="M1.900-5.800q.2-1.200 1-.6q.6-.6.6.6Z" fill="#e0324b"/><path d="M3.200-5.200l1 .4-1 .3Z" fill="#ffc94d"/></g></g></g>`+
      `<g${an('mt-fermier',24,0)} opacity="0"><g${an('mt-fermier-r',24,0)}><g transform="scale(.52)">${jambes('#2f2a3a',1.7,1,0,'',['fermier',24])}<path d="M-2.600-12.600L3.400-12.200L2-4.600H-2.200Z" fill="#ffd23a" stroke="${N}" stroke-width=".5"/><path d="M2-11.400L7-9.400M1-11L6.600-7.400" stroke="#8a5a3a" stroke-width="1.200" stroke-linecap="round"/><circle cx="1" cy="-15" r="2.400" fill="#8a5a3a"/><path d="M-3.600-15.800h8.800l-1.900-1q-2.500-3.200-5 0Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/></g></g></g>`,' cache');
    /* clin d'œil (18/12/2026, relevé) : l'hélicoptère qui ravitaille les îlets (il n'y a pas
       de route à Mafate) passe de temps en temps, son filet de marchandises sous lui */
    s+=evt('helico',90,`<g transform="translate(${X0-60} 234)"><g class="anim mt-roule" style="animation-duration:90s;animation-delay:0s">
      <path d="M-11-14h22" stroke="#2b2230" stroke-width="1.4" stroke-linecap="round"/><path d="M0-14v-2" stroke="#2b2230" stroke-width="1.4"/>
      <path d="M-15-8h9" stroke="#e8e0d4" stroke-width="1.8" stroke-linecap="round"/><path d="M-16.4-10.4v4" stroke="#2b2230" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M-7-8q0-6 8-6q7 0 8 6q0 3-4 3h-9q-3 0-3-3Z" fill="#d8434f" stroke="#2b2230" stroke-width=".9"/><path d="M2-12.6q4 0 5.4 3.6h-5.4Z" fill="#cfe9f5"/>
      <path d="M-6-3.6h13M-4-5v1.4M5-5v1.4" fill="none" stroke="#2b2230" stroke-width="1"/>
      <path d="M0-3.6v7" stroke="#2b2230" stroke-width=".8"/><path d="M-3.4 3.4h6.8l-1 4.4h-4.8Z" fill="#8a6a44" stroke="#4a3624" stroke-width=".6"/></g></g>`,'',24);
    /* clin d'œil (Gwenael, 23/12/2026) : deux grimpeurs. Ils arrivent des tunnels de lave, entrent
       dans la case de gauche, en ressortent, vont au pied du rempart et le montent en relais (l'un
       grimpe, la corde se tend, l'autre le rejoint, puis passe devant) ; en haut, ils sautent de joie.
       Tout le trajet est dans soley.css (`mt-cordee`, `mt-corde`). Animations coupées, ils restent
       encordés au milieu de la paroi (les `transform` posés ici). Un personnage = un corps, des
       membres par pose (debout, assure, grimpe, joie) ; à chaque pas il se retourne (scaleX). */
    const grimpeur=(k,x,y,haut,bas,casque,peau,pose,lui='')=>{
      const tronc=`<path d="M-1.8-4.2Q0-5 1.8-4.2L1.5.3H-1.5Z" fill="${haut}" stroke="none"/><path d="M-1.6-.2H1.6" stroke="#1d1a2c" stroke-width=".7"/>`;   /* il assure de dos : le tronc cache ses mains */
      const p=(nom,jambes,bras,dos='')=>`<g class="anim mt-prise" style="animation-name:mt-${nom}${k}"${nom===pose?'':' opacity="0"'}><path d="${jambes}" stroke="${bas}" stroke-width="1.6"/><path d="${bras}" stroke="${peau}" stroke-width="1.1"/>${dos}</g>`;
      const P=[p('debout','M-.9 0L-1.2 4.4M.9 0L1.9 2L1.3 3.6','M-1.6-3.6L-2.8-.4M1.6-3.6L2.8-.6'),
        p('assure','M-.9 0L-3 1.4L-2.4 4.2M.9 0L3 1.4L2.4 4.2','M-1.6-3.6L-3.1-1.8L-.5-.7M1.6-3.6L3.2-1.6L1.2.7',tronc),
        p('grimpe','M-.9 0L-1.6 4.6M.9 0L3 .8L2.3 3','M-1.5-3.6L-3-5.4L-2.6-8.4M1.5-3.6L3.4-3.6L3.8-5.8'),
        p('joie','M-.9 0L-2.2 4.4M.9 0L2.2 4.4','M-1.5-3.7L-3.6-8.4M1.5-3.7L3.6-8.4')];
      return `<g class="anim mt-cordee" style="animation-name:mt-vient${k},mt-monte${k}" transform="translate(${x} ${y})"><path class="anim mt-prise" style="animation-name:mt-longe${k}"${pose==='assure'?'':' opacity="0"'} d="M0-.2L2.6-9.4M2.1-9.6h1" stroke="#e6e9f5" stroke-width=".7"/><g class="anim mt-cordee pas" style="animation-name:mt-pas${k},mt-geste${k}">`+
        `${tronc}${P.join('')}`+
        `<circle cy="-5.7" r="1.5" fill="${peau}" stroke="none"/><path d="M-1.8-5.9a1.8 1.8 0 0 1 3.6 0Z" fill="${casque}" stroke="none"/>${lui?`<g class="anim mt-prise" style="animation-name:mt-debout${k}"${pose==='debout'?'':' opacity="0"'}>${lui}</g>`:''}</g></g>`;};   /* sur la paroi ils sont de dos : `lui` (sa barbe) ne se voit que debout, en bas (Gwenael, 24/12/2026) */
    /* la porte de leur case (Gwenael, 23/12 : « on a l'impression qu'ils traversent la maison ») : une
       embrasure sombre et un battant qui s'ouvre ; ils sont plus petits sur le seuil, à sa hauteur */
    /* monde fermé : ils sont chez eux, on devine deux têtes casquées à la fenêtre (Gwenael, 24/12/2026 : « tant que c'est pas activé,
       laisse-les dans une maison ») ; `dehors` = sorti seulement quand le monde est ouvert, `chez-soi` = l'inverse */
    s+=`<g class="chez-soi"><rect x="43" y="265" width="2.6" height="3.4" fill="#ffe08a"/><path d="M43.050 268.400V267.500Q43.700 266.900 44.250 267.500V268.400ZM44.350 268.400V267.200Q45 266.600 45.550 267.200V268.400Z" fill="#5a4630"/><circle cx="43.700" cy="266.700" r=".5" fill="#e9b58c"/><circle cx="44.950" cy="266.400" r=".5" fill="#a8703f"/><path d="M43.100 266.600a.6.6 0 0 1 1.200 0Z" fill="#fff"/><path d="M44.350 266.300a.6.6 0 0 1 1.200 0Z" fill="#ff5a4d"/><rect x="43" y="265" width="2.6" height="3.4" fill="none" stroke="#3a1d12" stroke-width=".35"/></g>`;
    s+=evt('grimpeurs',64.9,`<rect x="35" y="263.6" width="5.4" height="8.2" fill="#24161a"/><rect class="anim mt-cordee mt-porte" style="animation-name:mt-porte1,mt-porte2" x="35" y="263.6" width="5.4" height="8.2" fill="#2f7fd0"/><path d="M35 271.8V263.6H40.4V271.8" fill="none" stroke="#3a1d12" stroke-width=".8"/>`)+
      evt('grimpeurs',64.9,`<path class="anim mt-corde" transform="translate(28 182) skewX(16) scale(.6 -21)" d="M0 0Q2 .5 0 1" fill="none" stroke="#ffd36a" stroke-width="1.3" vector-effect="non-scaling-stroke"/>`+
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${grimpeur(1,28,182,'#ff8a3c','#cfd6ee','#fff',PEAU_G,'grimpe',`<g data-lui="" stroke="none" transform="translate(0 -5.700) scale(.66)">${barbe}</g>`)}${grimpeur(2,22,161,'#37c7c0','#f0e3cd','#ff5a4d','#a8703f','assure')}</g>`,' cache dehors');
    return s;
  };
  /* ===== LES TUNNELS DE LAVE : sous la terre, des galeries NATURELLES creusées par la lave ===== */
  /* Gwenael (17/12/2026) : « on comprend pas trop… un tunnel de lave, c'est un truc naturel,
     c'est pas construit par l'homme ». Les anciennes bouches en demi-cercle faisaient tunnel
     routier. Maintenant la montagne est vue EN COUPE : les couches de basalte, et dedans les
     galeries que la lave a laissées en se vidant — parois lisses, stalactites de lave,
     banquettes, puits de lumière là où le toit s'est effondré (les fougères et les racines y
     descendent). Le sentier passe DANS la grande galerie et ressort par un puits. Plus bas,
     une galerie où la lave s'est figée (les tunnels sont froids). Des spéléologues donnent l'échelle. */
  const dessinTunnels=()=>{
    const rnd=tirage(624043495);
    const P=p=>`${n(p[0])} ${n(p[1])}`;
    const ys=x=>336+8*Math.sin(x*.011+.6)+5*Math.sin(x*.037+2);      /* la surface du sol */
    /* --- la roche en coupe : des coulées empilées (strates), des bulles, des fentes --- */
    {const q=tirage(311);let bulles='',fentes='';
      for(let i=0;i<22;i++)bulles+=`<ellipse cx="${n(6+q()*250)}" cy="${n(4+q()*112)}" rx="${n(.9+q()*1.6)}" ry="${n(.7+q())}"/>`;
      for(let i=0;i<5;i++){const x=14+q()*230,y=[16,48,80,2,60][i];fentes+=`M${n(x)} ${y}q${n(3+q()*4)} ${n(6+q()*5)} ${n(q()*5)} ${n(12+q()*9)}l${n(4+q()*4)} ${n(5+q()*5)}`;}
      plusDefs+=`<pattern id="mt-basalte" patternUnits="userSpaceOnUse" width="263" height="120"><rect width="263" height="120" fill="#3a3040"/><path d="M0 44q33-5 66 0t66 0t66 0t65 0V78q-32 5-65 0t-66 0t-66 0t-66 0Z" fill="#30273a"/><path d="M0 104q33-4 66 0t66 0t66 0t65 0V120H0ZM0 0H263V14q-32 5-65 0t-66 0t-66 0t-66 0Z" fill="#342b3c"/>`+
        `<path d="M0 14q33 5 66 0t66 0t66 0t65 0M0 44q33-5 66 0t66 0t66 0t65 0M0 78q33 5 66 0t66 0t66 0t65 0M0 104q33-4 66 0t66 0t66 0t65 0" fill="none" stroke="#4d4156" stroke-width="1.2"/><path d="${fentes}" fill="none" stroke="#241c2b" stroke-width="1"/><g fill="#231b29">${bulles}</g></pattern>`+
        ``+
        `<linearGradient id="mt-puits" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c9" stop-opacity=".6"/><stop offset="1" stop-color="#fff1c9" stop-opacity="0"/></linearGradient>`;}
    let sol=`M${X0} ${n(ys(X0))}`;for(let x=X0+25;x<=X1;x+=25)sol+=`L${x} ${n(ys(x))}`;
    let s=`<path d="${sol}L${X1} 604L${X0} 604Z" fill="url(#mt-basalte)"/><path d="${sol}" fill="none" stroke="#2a2030" stroke-width="5" stroke-linejoin="round"/><path d="${sol}" fill="none" stroke="#4a4250" stroke-width="1.6" stroke-linejoin="round" transform="translate(0 -2.4)"/>`;
    /* (18/12/2026, relevé de la carte : « les galeries sont sous la prairie de Mafate », c'était
       faux) les vrais tunnels de lave se visitent à la Fournaise, dans les coulées récentes
       (celle de 2004) : au-dessus des galeries, une coulée de lave refroidie, noire et luisante,
       en lobes, sa surface plissée en cordes (pahoehoe), quelques fougères pionnières ; deux
       spéléos, casque et lampe frontale, entrent par le puits. */
    {const q=tirage(2004);let haut=`M${X0} ${n(ys(X0)-24)}`, cordes='', reflets='', fougeres='';
      for(let x=X0;x<X1;){const l=40+q()*46, d=26+q()*12;
        haut+=`Q${n(x+l*.5)} ${n(ys(x+l*.5)-d-14)} ${n(x+l)} ${n(ys(x+l)-24)}`;
        /* les plis de la lave cordée : des arcs parallèles, longs, emboîtés */
        for(let k=0;k<2;k++){const cx=x+l*(.32+k*.36), cy=ys(cx)-8-d*(k?.32:.62), w=8+q()*6;
          for(let j=0;j<3;j++)cordes+=`M${n(cx-w+j*1.2)} ${n(cy-2+j*3.4)}q${n(w-j*1.2)} 5 ${n(2*(w-j*1.2))} 0`;}
        if(q()<.5)reflets+=`M${n(x+l*.3)} ${n(ys(x+l*.4)-d)}q${n(l*.18)} -3 ${n(l*.36)} 0`;
        if(q()<.22){const fx=x+l*.6, fy=ys(fx)-10;fougeres+=`M${n(fx)} ${n(fy)}q-3-4-7-3M${n(fx)} ${n(fy)}q0-5 3-7M${n(fx)} ${n(fy)}q4-3 7-1`;}
        x+=l;}
      let bas='';for(let x=X1;x>=X0;x-=25)bas+=`L${x} ${n(ys(x)+3)}`;
      const forme=`${haut}L${X1} ${n(ys(X1)+3)}${bas}Z`;
      plusDefs+=`<clipPath id="mt-coulee"><path d="${forme}"/></clipPath>`;
      s+=`<path d="${forme}" fill="#26222a" stroke="#141016" stroke-width="2" stroke-linejoin="round"/>`+
        `<g clip-path="url(#mt-coulee)"><path d="${cordes}" fill="none" stroke="#45404c" stroke-width="1.6" stroke-linecap="round"/><path d="${reflets}" fill="none" stroke="#8f8aa6" stroke-width="1.4" stroke-linecap="round" opacity=".6"/></g>`+
        `<path d="${fougeres}" fill="none" stroke="#62ad55" stroke-width="1.3" stroke-linecap="round"/>`;}
    s+=panneau(243,n(ys(243)-6),['TUNNEL DE LAVE','COULÉE 2004'],1);
    /* --- une galerie le long d'une ligne de points [x, y, hauteur du plafond, profondeur du sol] --- */
    const galerie=(L,m=4)=>{
      const C=lisse(L,m), haut=[], bas=[];let px=0,py=-1;
      C.forEach((p,i)=>{const a=C[Math.max(0,i-1)],b=C[Math.min(C.length-1,i+1)];let ux=b[0]-a[0],uy=b[1]-a[1];const l=Math.hypot(ux,uy)||1;
        /* le plafond est du côté « haut » ; quand la galerie se redresse en puits, il reste du même côté */
        let nx=uy/l,ny=-ux/l;if(nx*px+ny*py<0){nx=-nx;ny=-ny;}px=nx;py=ny;
        const w=1+.1*Math.sin(i*.83+L.length)+.09*Math.sin(i*.37+1);
        haut.push([p[0]+nx*p[2]*w,p[1]+ny*p[2]*w]);bas.push([p[0]-nx*p[3],p[1]-ny*p[3]]);});
      const tour=`M${haut.map(P).join('L')}L${bas.slice().reverse().map(P).join('L')}Z`;
      /* de petites dents de lave au plafond (des gouttes figées, pas des stalactites de calcaire) */
      let stal='';
      haut.forEach((p,i)=>{if(i<2||i>haut.length-3)return;const h=1.6+rnd()*3.6;
        if(p[1]>338&&Math.abs(p[0]-sentier(p[1]))<(m===3?9:21))return;       /* rien ne pend au milieu d'un carrefour */
        const u=haut[i-1],v=haut[i+1];if(Math.abs(v[1]-u[1])>Math.abs(v[0]-u[0])*1.1)return;   /* ni sur une paroi debout */
        stal+=`M${n(p[0]-1.7)} ${n(p[1]-1)}L${n(p[0]+rnd()-.5)} ${n(p[1]+h)}L${n(p[0]+1.7)} ${n(p[1]-1)}Z`;});
      
      /* le plancher : une rivière de lave figée, plate, plissée en cordes, entre deux petites banquettes */
      const B=bas.map((p,i)=>[p[0]+(C[i][0]-p[0])*.42,p[1]+(C[i][1]-p[1])*.42]);let cordes='';
      B.forEach((p,i)=>{if(i<2||i>B.length-3||i%2)return;const b=bas[i],k=i%4?.3:.62;cordes+=`M${n(p[0]+(b[0]-p[0])*k-3.4)} ${n(p[1]+(b[1]-p[1])*k)}q3.4 2.6 6.8-.6`;});
      return {C,haut,bas,tour,bord:`<path d="${tour}" fill="#1b0f12" stroke="#7b5048" stroke-width="5" stroke-linejoin="round"/>`,
        dessin:`<path d="${tour}" fill="#1b0f12"/><path d="M${B.map(P).join('L')}L${bas.slice().reverse().map(P).join('L')}Z" fill="#3b2a30"/><path d="M${B.map(P).join('L')}" fill="none" stroke="#5a4046" stroke-width="1.300" stroke-linejoin="round"/><path d="${cordes}" fill="none" stroke="#67505a" stroke-width="1" stroke-linecap="round"/><path d="${stal}" fill="#7b5048"/>`};
    };
    const eboulis=(x,y,e)=>`<path d="M${x-12*e} ${y}l${3*e}${-5*e}l${5*e}${-1*e}l${3*e}${-5*e}l${6*e} ${1*e}l${3*e} ${5*e}l${5*e} ${1*e}l${2*e} ${4*e}Z" fill="#4a3c4a"/><path d="M${x-9*e} ${y-5*e}l${5*e}${-1*e}l${3*e}${-5*e}l${-4*e} ${3*e}Z" fill="#7a687a"/>`;
    /* un puits de lumière : le toit de la galerie s'est effondré (une brèche irrégulière, pas
       une cheminée) ; le jour tombe sur l'éboulis, les racines et les fougères descendent */
    let A='',visite='';                        /* les animations, dessinées après tout le reste */
    const puits=(g,x,l)=>{const y0=ys(x);let k=0;g.haut.forEach((p,i)=>{if(Math.abs(p[0]-x)<Math.abs(g.haut[k][0]-x))k=i;});
      const yt=g.haut[k][1]+3, yb=g.bas[k][1], h=yt-y0;
      return `<path d="M${n(x-l)} ${n(y0-1)}L${n(x-l*1.25)} ${n(y0+h*.4)}L${n(x-l*.95)} ${n(y0+h*.7)}L${n(x-l*1.5)} ${n(yt)}H${n(x+l*1.6)}L${n(x+l*1.05)} ${n(y0+h*.66)}L${n(x+l*1.3)} ${n(y0+h*.3)}L${n(x+l)} ${n(y0-1)}Z" fill="#1b0f12" stroke="#7b5048" stroke-width="3" stroke-linejoin="round"/>`+
        ((A+=`<path d="M${n(x-l+2)} ${n(y0)}L${n(x-l*.9)} ${n(y0+(yb-y0)*.55)}L${n(x-l*1.500)} ${n(yb)}H${n(x+l*1.600)}L${n(x+l*.9)} ${n(y0+(yb-y0)*.55)}L${n(x+l-2)} ${n(y0)}Z" fill="url(#mt-puits)" opacity=".3"${an('mt-halo',5,n(rnd()*3),'',aile(x-l*2.3,x+l*2.4))}/>`),'')+
        `<path d="M${n(x-l*.5)} ${n(y0+2)}q-2 12 1 ${n(h*.8)}M${n(x+l*.3)} ${n(y0+2)}q3 14-1 ${n(h)}M${n(x)} ${n(y0+2)}q1 8 0 ${n(h*.6)}" fill="none" stroke="#6b5a48" stroke-width="1" stroke-linecap="round"/>`+
        `<path d="M${n(x-l-3)} ${n(y0-2)}q-4-6-8-4M${n(x-l-3)} ${n(y0-2)}q0-8-3-10M${n(x+l+3)} ${n(y0-2)}q4-6 8-4M${n(x+l+3)} ${n(y0-2)}q1-8 4-9M${n(x-l+3)} ${n(y0+1)}q2 6 5 7M${n(x+l-3)} ${n(y0+1)}q-2 7-6 8" fill="none" stroke="#62ad55" stroke-width="1.3" stroke-linecap="round"/>`+
        eboulis(x,n(yb-1),1.15);};
    /* un spéléologue : casque jaune, lampe frontale (son faisceau balaie doucement) */
/* (Gwenael, 23/12/2026 : « plus jolis », au niveau des grimpeurs) de profil : combinaison à bande
       claire, bottes, sac sur le dos, casque à lampe ; il tend un bras, ou s'éclaire à la main (k=1) */
    const speleo=(x,y,m=1,k=0)=>{(rnd(),'');const c=k?'#f2a01e':'#e0483e',o=k?'#c97a10':'#b5322b',p=k?'#a8703f':'#f0bf94';
      return `<g transform="translate(${x} ${y}) scale(${m} 1)">${faisceau(2.8,-13.7)}`+
        `<rect x="-5" y="-10.4" width="3.6" height="5.6" rx="1.3" fill="#3f8f86" stroke="#22524d" stroke-width=".5"/>`+
        `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-.7-5L-1.7-2.6L-2.2-1.2" stroke="${o}" stroke-width="2"/><path d="M.7-5L1.8-2.8L1.6-1.2" stroke="${c}" stroke-width="2"/><path d="M-2.4-.7H-1.2M1.5-.7H2.8" stroke="#2b2230" stroke-width="1.6"/></g>`+
        `<path d="M-2-10.4Q0-11.4 2-10.4L1.8-4.4H-1.9Z" fill="${c}"/><path d="M-1.9-7.4H1.9" stroke="#fff3c4" stroke-width=".8"/><path d="M-1.9-5H1.9" stroke="#2b2230" stroke-width=".8"/>`+
        (k?`<path d="M.4-9.6L2.6-7.6L4.6-8.6" fill="none" stroke="${o}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="4.4" y="-9.8" width="2.2" height="1.5" rx=".5" fill="#2b2230"/>${faisceau(6.6,-9,.6,16)}`
          :`<path d="M.4-9.6L3-9L5.4-10.6" fill="none" stroke="${o}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="5.7" cy="-10.8" r=".7" fill="${p}"/>`)+
        `<circle cx=".3" cy="-12.6" r="1.9" fill="${p}"/><circle cx="1.3" cy="-12.5" r=".3" fill="#2b2230"/><path d="M-2-12.9a2.3 2.3 0 0 1 4.6-.2L3-12.8Z" fill="#ffd23c" stroke="#a87a12" stroke-width=".4" stroke-linejoin="round"/><circle cx="2.7" cy="-13.7" r=".8" fill="#fff"/></g>`;};
    /* --- LES GALERIES (refaites le 23/12/2026 au soir ; Gwenael : « des chemins réalistes, l'air des vrais tunnels de lave
       de La Réunion ; je suis pas sûr que ça descende comme ça à pic ») ---
       Les vrais, sous la coulée de 2004 : à 2 ou 3 m sous la surface, plus de 2 km de long pour environ 300 m de
       dénivelé (à peine 8° de pente), on y marche debout presque partout, avec des passages bas ; plancher de lave cordée,
       parois rouge brique (« le salon rouge »), gouttes figées au plafond, petites ouvertures là où le toit est tombé
       (speleo-reunion.com, fournaise.info). Donc : de longues galeries en pente DOUCE, toutes vers la mer (à gauche),
       sur deux niveaux, reliées par de courts ressauts (une cascade de lave figée). */
    const G=[[[-352,535,1.5,1.5],[-335,531,6,5],[-300,524,12,8],[-250,517,14,8],[-200,512,9,7],[-150,498,18,8],[-90,494,15,8],[-40,490,11,7],[10,478,19,8],[60,475,17,8],[110,470,10,7],[150,458,17,8],[200,455,13,8],[262,450,18,8],[285,445,18,8],[330,433,20,8],[390,427,16,8],[440,424,10,7],[500,411,19,8],[580,404,17,8],[640,400,9,7],[690,393,20,8],[730,390,29,8],[768,388,31,8],[806,386,26,8],[838,384,11,7],[900,381,15,8],[980,379,17,8],[1040,371,9,7],[1120,368,12,8],[1200,366,13,8]],
      [[84,529,1.5,1.5],[100,525,7,5],[128,520,13,8],[172,512,18,8],[235,500,15,8],[275,497,10,7],[330,482,19,8],[400,476,16,8],[450,472,9,7],[500,460,17,8],[570,455,12,8],[615,452,7,5],[640,449,1.5,1.5]],
      [[-800,459,15,8],[-760,456,10,7],[-700,441,14,8],[-620,435,18,8],[-550,430,9,7],[-500,415,15,8],[-420,410,17,8],[-350,406,9,7],[-300,394,15,8],[-240,391,20,8],[-180,380,14,8],[-130,377,8,7],[-105,374,1.5,1.5]],
      [[690,524,1.5,1.5],[715,521,8,7],[770,512,14,8],[840,508,17,8],[900,497,9,7],[970,491,16,8],[1050,486,14,8],[1100,470,10,7],[1200,464,16,8]]].map(L=>galerie(L));
    /* le toit s'est effondré : on entre par là ; le sentier descend de niveau en niveau par les ressauts */
    const ressaut=(a,b)=>{const L=[];for(let y=a;y<=b;y+=(b-a)/5)L.push([sentier(y),y,13,11]);return galerie(L,3);};
    const g=galerie([[273,331,15,14],[277,346,14,14],[284,366,16,14],[287,390,18,14],[280,418,18,14],[266,448,16,12]],3), G1=ressaut(446,512), G2=ressaut(514,584);
    /* les bords d'abord, puis les creux : les galeries débouchent les unes dans les autres */
    s+=puits(G[2],-240,12)+[...G,g,G1,G2].map(q=>q.bord).join('')+[g,G1,G2,...G].map(q=>q.dessin).join('')+
      /* la cascade de lave figée des ressauts */
      `<path d="${[452,464,476,488,500,526,538,550].map(y=>`M${n(sentier(y)-13)} ${y+1}q9 9 22 4`).join('')}" fill="none" stroke="#5a4046" stroke-width="1.300" stroke-linecap="round"/>`+
      eboulis(-240,397,1)+speleo(-630,441.500,1);
    /* À DROITE, une grande salle aux parois rouge brique (« le salon rouge » des tunnels de 2004), au lieu d'un second puits pareil
       à celui de gauche (Gwenael, 24/12/2026 : « tu as fait deux endroits pareils ») : un guide y a posé sa lanterne, on s'assoit pour écouter */
    plusDefs+=`<clipPath id="mt-salon"><path d="${G[0].tour}"/></clipPath><radialGradient id="mt-rouge"><stop offset="0" stop-color="#ffb35a" stop-opacity=".95"/><stop offset=".3" stop-color="#d8593a" stop-opacity=".8"/><stop offset=".7" stop-color="#9c3426" stop-opacity=".5"/><stop offset="1" stop-color="#7a2a20" stop-opacity="0"/></radialGradient>`;
    s+=`<g clip-path="url(#mt-salon)"><ellipse cx="768" cy="384" rx="78" ry="42" fill="url(#mt-rouge)"/><path d="M716 379q14-4 26 0M722 371q12-3 20 0M788 372q12-3 22 1M792 380q12-3 24 0M752 362q14-3 30 0" fill="none" stroke="#5e1f18" stroke-width="1.200" stroke-linecap="round" opacity=".6"/></g>`+
      `<g transform="translate(768 392)" stroke-linejoin="round"><path d="M-1.800 0V-4.400H1.800V0Z" fill="#ffe9a0" stroke="#2b2230" stroke-width=".7"/><path d="M-1.600-4.600Q0-8 1.600-4.600" fill="none" stroke="#2b2230" stroke-width=".6"/><circle cy="-2.200" r="6" fill="url(#mt-tache)"${an('mt-halo',4,0,'',' aile')}/></g>`+
      [[752,391.500,'#4fb4e8','#8a5a3a',1],[741,392,'#8fd35e','#e9b58c',1],[785,390.500,'#ff8a2a','#c98d5e',-1]].map(([x,y,c,p,m],i)=>`<g transform="translate(${x} ${y}) scale(${m} 1)" stroke-linecap="round" stroke-linejoin="round">`+(i===2?`<path d="M-1-5V0M1.100-5V0" stroke="#8593c9" stroke-width="1.700"/><rect x="-2.600" y="-12.600" width="5.200" height="8.200" rx="1.800" fill="${c}" stroke="#26305a" stroke-width=".5"/><path d="M-2-11.400L-3.800-7M2-11.400L3.800-7" stroke="${p}" stroke-width="1.200"/><circle cy="-15" r="2.400" fill="${p}"/><path d="M-2.800-15.400a2.800 2.800 0 0 1 5.600 0Z" fill="#fff"/>`:
        `<path d="M-.6-1L3.600-3.600L5.600 0" fill="none" stroke="#8593c9" stroke-width="1.700"/><path d="M-1.400-6.600L-1-1.600" stroke="${c}" stroke-width="3.600"/><path d="M-1-6L2.600-3.400" stroke="${p}" stroke-width="1.100"/><circle cx="-1.200" cy="-9.800" r="2.200" fill="${p}"/><path d="M-3.800-10.100a2.600 2.600 0 0 1 5.200 0Z" fill="#ffd23c"/>`)+'</g>').join('');
    /* l'éboulis du puits, des blocs tombés, des gouttes, et deux petites chauves-souris */
    s+='@@VISITE@@'+
      `<g transform="rotate(-14 300 448.500)">${eboulis(300,448.500,.7)}</g><g transform="rotate(-11 196 516.500)">${eboulis(196,516.500,.6)}</g>`+
      `<ellipse cx="273" cy="${n(ys(273))}" rx="17" ry="4.6" fill="#150e14" stroke="#5c4a5a" stroke-width="2.4"/>`+eboulis(252,332,.7)+eboulis(296,333,.6)+
      `<path d="M256 330q-4-6-9-4M256 330q0-8-3-10M292 331q4-6 9-4M292 331q1-8 4-9" fill="none" stroke="#62ad55" stroke-width="1.3" stroke-linecap="round"/>`;
    for(const [i,dur,ret] of [[14,3.4,0],[34,4,1.7]]){const p=G[0].haut[i];A+=`<circle cx="${n(p[0])}" cy="${n(p[1]+8)}" r="1" fill="#bfe6f5"${an('mt-goutte',dur,ret)}/>`;}
    const cs=(x,y,dur,ret)=>`<path d="M${x-5} ${y-1}q2.5-3 5 .4q2.5-3.4 5-.4q-2.6-.4-3.4 1.6l-1.6-.8l-1.6.8q-.8-2-3.4-1.6Z" fill="#0c080c"${an('mt-volette',dur,ret)}/>`;
    A+=cs(352,430,9,0);
    /* les visiteurs, casque et lampe (Gwenael, 23/12 : « il en faut, mais pas autant de personnes en même temps ») : UN
       seul groupe de deux à la fois sous terre, sur 120 s. Deux spéléos traversent la coulée de gauche à droite et
       descendent par l'ouverture ; pendant ce temps, deux autres remontent la galerie du bas ; puis ce sont les deux
       premiers qu'on retrouve dans la galerie du haut. */
    visite=marcheurs([[0,.95,'#e0483e',PEAU_G,'c',1],[-17,.92,'#f2a01e','#a8703f','c']],0,0,'mt-coulee-h',120,0);visite=`<g class="dehors">${visite}</g>`;
    plusDefs+=`<radialGradient id="mt-lampe" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="35"><stop offset="0" stop-color="#fffbe6" stop-opacity=".85"/><stop offset=".3" stop-color="#fff1c0" stop-opacity=".42"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient><radialGradient id="mt-tache"><stop offset="0" stop-color="#fff6d2" stop-opacity=".6"/><stop offset="1" stop-color="#fff1c0" stop-opacity="0"/></radialGradient>`;
    A+='<g class="dehors">'+marcheurs([[0,.86,'#e0483e',PEAU_G,'c',1],[-13,.84,'#f2a01e','#a8703f','c']],0,0,'mt-visite3',120,0,-1)+marcheurs([[0,.88,'#4fb4e8','#a8703f','c'],[-12,.8,'#ec5f9e','#f2c9a0','c']],0,0,'mt-visite4',120,0)+'</g>';
    /* rare et drôle : un visiteur avance tout seul ; une nuée de chauves-souris sort du puits, il repart en courant */
    const petite=(x,y,r)=>`<path d="M${x-5} ${y-1}q2.500-3 5 .4q2.500-3.400 5-.4q-2.600-.4-3.400 1.600l-1.600-.8l-1.600.8q-.8-2-3.400-1.600Z" fill="#6f5f78"${an('mt-trotte',.7,r)}/>`;
    A+=evt('frousse',24,`<g${an('mt-frousse',24,0)} opacity="0"><g${an('mt-frousse-r',24,0)}><g transform="scale(.9)">${faisceau(2.7,-15.6,.8)}${jambes('#8593c9',1.6,1,0,'',['frousse',24])}<rect x="-2.600" y="-12.600" width="5.200" height="8.200" rx="1.800" fill="#8fd35e" stroke="#26305a" stroke-width=".5"/><path d="M-2-11.600L-3.400-7M2-11.600L3.400-7" stroke="#e9b58c" stroke-width="1.200" stroke-linecap="round"${an('mt-bras-non',24,0)}/><path d="M-2-12L-5.400-18M2-12L5.400-18" stroke="#e9b58c" stroke-width="1.300" stroke-linecap="round" opacity="0"${an('mt-bras-oui',24,0)}/><circle cy="-15" r="2.400" fill="#e9b58c"/><circle cx="1.200" cy="-14.700" r=".4" fill="#2b2230"/><path d="M-2.800-15.400a2.800 2.800 0 0 1 5.600 0Z" fill="#ffd23c"/><circle cx="2.700" cy="-15.600" r=".8" fill="#fff"/></g></g></g>`+
      `<g${an('mt-nuee',24,0)} opacity="0">${petite(0,0,0)}${petite(12,-7,.2)}${petite(15,5,.45)}${petite(27,-3,.1)}${petite(-9,-9,.35)}${petite(34,7,.55)}</g>`,' cache');
    s+=`<path d="M53 447Q50 431 64 430Q79 431 76 445Q64 452 53 447Z" fill="#1b0f12" stroke="#7b5048" stroke-width="3" stroke-linejoin="round"/>`;
    /* à trouver : une chauve-souris qui dort la tête en bas, enroulée dans ses ailes, avec un bonnet de nuit */
    s+=`<g transform="translate(64 432) rotate(180) scale(.45)"><path d="M-1.500-3.500V-.4M1.500-3.500V-.4M-2.300-.2h1.600M.7-.2h1.600" stroke="#d9a58a" stroke-width=".8" stroke-linecap="round"/><ellipse cy="-7.200" rx="3.700" ry="4.600" fill="#b98363" stroke="#2a1712" stroke-width=".6"/><ellipse cy="-7.600" rx="2" ry="3" fill="#dcb091"/><path d="M-1-10.600Q-6.400-11.600-6-6.500Q-5.600-3.400-3-2.200Q-3.400-4-1.600-4.600Q-2-6 -.7-6.800Q-1.600-8.800-1-10.600Z" fill="#8c6a9c" stroke="#2a1730" stroke-width=".6" stroke-linejoin="round"/><path d="M1-10.600Q6.400-11.600 6-6.500Q5.600-3.400 3-2.200Q3.400-4 1.600-4.600Q2-6 .7-6.800Q1.600-8.800 1-10.600Z" fill="#8c6a9c" stroke="#2a1730" stroke-width=".6" stroke-linejoin="round"/><path d="M-4.800-10L-3.200-3.600M4.800-10L3.200-3.600M-3-10.400L-2-5.600M3-10.400L2-5.600" stroke="#5a3f6a" stroke-width=".5"/><path d="M-3-14.500L-5.600-18.400L-1.400-16.600ZM3-14.500L5.600-18.400L1.400-16.600Z" fill="#e79c8c" stroke="#2a1712" stroke-width=".6" stroke-linejoin="round"/><circle cy="-13.200" r="3.700" fill="#c98f6c" stroke="#2a1712" stroke-width=".6"/><ellipse cy="-12" rx="1.900" ry="1.300" fill="#eac3a6"/><path d="M-.6-12.700h1.200L0-12Z" fill="#5a2f2a"/><path d="M-2.500-13.700q.8.900 1.600 0M.9-13.700q.8.900 1.600 0M-.8-11.500q.8.700 1.600 0" fill="none" stroke="#2a1712" stroke-width=".5" stroke-linecap="round"/><path d="M-3.400-15.200Q0-17 3.400-15.200Q3-19.400-1.600-21.200Q-2.400-18.600-3.400-15.200Z" fill="#e8483e" stroke="#4a1210" stroke-width=".6" stroke-linejoin="round"/><path d="M-3.500-15Q0-16.900 3.500-15" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/><circle cx="-1.700" cy="-21.300" r="1.200" fill="#fff"/></g>`;
    /* à chercher : trois nids de salanganes collés au plafond, une petite tête qui dépasse ; un casque oublié sur un rocher */
    s+=`<g transform="translate(361.500 412.400)">${[[0,0],[6,-.6],[12.500,-1]].map(([x,y],i)=>`<path d="M${x-2.400} ${y}H${x+2.400}Q${x+2} ${y+2.600} ${x} ${y+2.600}T${x-2.400} ${y}Z" fill="#b59a78" stroke="#5a4636" stroke-width=".35"/>`+(i===1?`<circle cx="${x}" cy="${y-.4}" r="1" fill="#5a5f74"/><path d="M${x+.8} ${y-.3}l1.100 .2-1.100 .3Z" fill="#e2b04a"/>`:'')).join('')}</g>`+
      `<g transform="translate(301 440.500)"><path d="M-3.200 0Q-3-4.200 .2-4.200T3.400 0Z" fill="#e8462f" stroke="#3a1210" stroke-width=".45"/><path d="M-4 0H4" stroke="#8a1f16" stroke-width=".9" stroke-linecap="round"/><circle cx="2.200" cy="-2.300" r=".9" fill="#fff3b0" stroke="#3a1210" stroke-width=".3"/></g>`;
    return s.replace('@@VISITE@@',()=>visite)+A;
  };
  /* ===== LE MARCHÉ : le marché forain du front de mer, façon Saint-Pierre ===== */
  /* Gwenael (18/12/2026) : « le marché forain, tu pourrais essayer de ressembler à celui de
     Saint-Pierre ». Celui du samedi matin, sur le front de mer (d'après les photos) : des
     rangées de barnums et de parasols de TOUTES les couleurs (rouge, bleu, orange, rose,
     jaune, quelques blancs festonnés), des étals de fruits (ananas, mangues, letchis), de
     l'artisanat (sacs et chapeaux en vacoa, confitures), les cocotiers de la promenade, la
     plage de galets noirs, puis la mer. */
  const dessinMarche=()=>{
    const rnd=tirage(584580278);
    /* `dt` = affiché seulement de près (voir vuDePres) : de loin, rien ne change et la carte reste fluide.
       LES DÉTAILS QU'ON NE VOIT QU'EN ZOOMANT (Gwenael, 24/12/2026 : « des petits trucs travaillés sur chaque personnage…
       un peu comme si on se rapprochait d'un vrai monde », sans rien changer de loin) : visages, savates, tissus,
       écailles des ananas, prix des étals. Dessinés une fois, reposés par <use> (pas de visage : « tous le même sourire, ça fait bizarre ») ; jamais de tirage (les places ne bougent pas).
       Les prix sont ceux des marchés forains de décembre 2025 (relevé de la DAAF du 19/12/2025). */
    const FLEUR=(x,y,e=1)=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="M0-.75V.75M-.72-.24L.72.24M-.45.62L.45-.62" stroke-width=".5"/></g>`;
    plusDefs+=`<g id="mt-savates" class="dt"><path d="M-3 .75h2.200M.8 .75h2.200" stroke="#2b2230" stroke-width=".45" stroke-linecap="round"/><path d="M-2.500 .5L-1.900-.3L-1.300 .5M1.300 .5L1.900-.3L2.500 .5" fill="none" stroke="#8fd3e8" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round"/></g>`+
      [`<path d="M-1-12.300L0-11L1-12.300M0-11V-5" /><path d="M.700-9.800h1.300v1.300h-1.300Z"/>`,
       `<path d="M-2.400-10.600h4.800M-2.400-9h4.800M-2.400-7.400h4.800M-2.400-5.800h4.800" stroke="#fff" opacity=".8"/><path d="M-.900-12.300Q0-11.300 .900-12.300"/>`,
       `<g stroke="#fff" opacity=".9">${FLEUR(-1.400,-9.600)}${FLEUR(1.200,-8)}${FLEUR(-.8,-6.200)}</g><path d="M-1-12.300L0-11.200L1-12.300"/>`,
       `<path d="M-1.100-12.300L0-10.200L1.100-12.300M-2-6.400h1.500v-1.500M2-6.400H.5v-1.500"/>`,
       `<path d="M-2.600-10.300h5.200M-2.600-8.500h5.200M-2.600-6.700h5.200M-1.500-12.300V-4.800M0-12.500V-4.800M1.500-12.300V-4.800" stroke="#fff" stroke-width=".3" opacity=".75"/><path d="M-2.600-9.900h5.200M-2.600-8.100h5.200M-2.600-6.300h5.200M-1.100-12.400V-4.800M.400-12.400V-4.800M1.900-12.100V-4.800" opacity=".55"/>`,
       `<g stroke="#fff" stroke-width=".7" opacity=".85"><path d="M-1.700-10.300h.01M0-10.300h.01M1.700-10.300h.01M-.850-9h.01M.850-9h.01M-1.700-7.700h.01M0-7.700h.01M1.700-7.700h.01M-.850-6.400h.01M.850-6.400h.01"/></g><path d="M-.900-12.300Q0-11.300 .900-12.300"/>`,
       `<path d="M-2.600-9.600L0-7.600L2.600-9.600M-2.600-8.400L0-6.400L2.600-8.400" stroke="#fff" stroke-width=".5"/><path d="M-1-12.300L0-11.200L1-12.300"/>`,
       `<path d="M-.900-12.300Q0-11.300 .900-12.300"/><path d="M-1.900-10h3.800v2.600h-3.800Z" fill="#fff" stroke="none"/><text y="-7.900" text-anchor="middle" font-size="1.900" font-weight="900" fill="#c8242f" stroke="none">974</text>`]
        .map((d,i)=>`<g id="mt-chemise${i}" class="dt" fill="none" stroke="#2b1a1a" stroke-width=".22" stroke-linecap="round">${d}</g>`).join('')+
      [`<g stroke="#fff" opacity=".9">${FLEUR(-1.500,-7)}${FLEUR(1.400,-6)}${FLEUR(0,-9.200,.8)}${FLEUR(-.2,-5.200,.8)}</g><path d="M-2-9.900h4"/>`,
       `<path d="M-3.300-5.200h6.600M-3.100-5.900h6.200" stroke="#fff"/><path d="M-2.100-9.700h4.200" stroke-width=".4"/>`,
       `<path d="M-.7-4.500L-.4-9.600M1.600-4.500L.8-9.600M-2.500-4.500L-1.300-9.600M-1.900-9.800h3.800"/><path d="M-.8-12.400Q0-11.500 .8-12.400"/>`,
       `<path d="M-1.300-9h.01M.300-9.100h.01M-1.700-7.600h.01M0-7.700h.01M1.600-7.500h.01M-2.300-6h.01M-.700-6.100h.01M1-6h.01M2.500-5.900h.01" stroke="#fff" stroke-width=".7" opacity=".9"/><path d="M-1.500-10.300h3"/>`,
       `<path d="M-3.700-4.900l.8-1 .8 1 .8-1 .8 1 .8-1 .8 1 .8-1 .8 1 .8-1" stroke="#fff" stroke-width=".35"/><path d="M-1.700-9.700L1.900-8.700M-1.900-8.900L2.200-7.700"/>`,
       `<path d="M-2.500-7.600h5M-3-6h6M-1.900-9.200h3.800M-1-10.400L-1.900-4.500M0-10.400V-4.500M1-10.400L1.900-4.500" stroke="#fff" stroke-width=".28" opacity=".8"/><path d="M-1.700-10.300h3.400" stroke-width=".4"/>`]
        .map((d,i)=>`<g id="mt-robe${i}" class="dt" fill="none" stroke="#2b1a1a" stroke-width=".22" stroke-linecap="round">${d}</g>`).join('')+
      `<pattern id="mt-moellons" width="17" height="8" patternUnits="userSpaceOnUse" x="0" y="648"><path d="M0 2.600Q8 2.200 17 2.600M0 5.300Q9 5.700 17 5.300M4 0V2.500M11.500 0L12 2.400M8 2.400L7.600 5.500M15.500 2.500L15 5.400M2.500 5.300V8M10.500 5.500L11 8" fill="none" stroke="#57504c" stroke-width=".28"/></pattern>`;
    /* au loin, la côte verte ; devant, la mer (la baie), ses reflets, l'écume sur la plage */
    let s=bande(rnd,548,22,90,false,800,'#46583a');
    plusDefs+=`<linearGradient id="mt-baie" gradientUnits="userSpaceOnUse" x1="0" y1="594" x2="0" y2="646"><stop offset="0" stop-color="#7cc3df"/><stop offset=".4" stop-color="#3d9cc6"/><stop offset="1" stop-color="#2d84b0"/></linearGradient>`;
    s+=`<rect x="${X0}" y="594" width="${W}" height="60" fill="url(#mt-baie)"/><path d="M${X0} 594H${X1}" stroke="#d9f1fa" stroke-width="1.2" opacity=".7"/>`;
    let reflets='';
    for(let k=0;k<70;k++){const x=X0+rnd()*W,y=600+rnd()*36;reflets+=`M${n(x)} ${n(y)}h${n(4+rnd()*9)}`;}
    s+=`<g${an('mt-vague',7,0)}><path d="${reflets}" stroke="#eafaff" stroke-width="1.2" stroke-linecap="round" opacity=".6"/></g>`;
    /* Gwenael (23/12/2026) : « dans la mer derrière, une baleine qui saute, une queue de baleine ».
       De juin à octobre, les baleines à bosse viennent mettre bas au large de La Réunion : on voit
       souvent leur queue sortir de l'eau avant de plonger (dessous blanc taché de noir, bord festonné).
       La queue monte, reste un moment, replonge ; l'eau s'égoutte du bord (`mt-egoutte`), écume plate au pied. */
    plusDefs+=`<clipPath id="mt-surface"><rect x="${X0}" y="560" width="${W}" height="66"/></clipPath><clipPath id="mt-aile"><rect x="-20" y="-30" width="40" height="20.4"/></clipPath>`;
    /* (Gwenael, 23/12 : « pas toujours au même endroit ») `ailleurs` : quatre places, une par plongeon ;
       le saut se fait quand la queue est sous l'eau (même durée, même retard que `mt-queue`) */
    const queue=(x,y,dur,ret,P)=>ailleurs(P,dur,ret,x)+`<g clip-path="url(#mt-surface)"><g transform="translate(${x} ${y})"><g${an('mt-queue',dur,ret,'',aile(x-20,x+20))}>`+
      `<path d="M2.4 4C2.2 -2 1.6 -5.6 1.3 -8.6C5 -9.6 10 -11.6 14.2 -17.6Q12.9 -18.4 11.6 -17.2Q10.3 -17.9 9 -16.6Q7.7 -17.2 6.4 -15.8Q5.1 -16.4 3.8 -15Q2.5 -15.6 1.2 -14.2L0 -13L-1.2 -14.2Q-2.5 -15.6 -3.8 -15Q-5.1 -16.4 -6.4 -15.8Q-7.7 -17.2 -9 -16.6Q-10.3 -17.9 -11.6 -17.2Q-12.9 -18.4 -14.2 -17.6C-10 -11.6 -5 -9.6 -1.3 -8.6C-1.6 -5.6 -2.2 -2 -2.4 4Z" fill="#2c3846" stroke="#1d2631" stroke-width=".5" stroke-linejoin="round"/>`+
      `<g clip-path="url(#mt-aile)"><path d="M2.4 4C2.2 -2 1.6 -5.6 1.3 -8.6C5 -9.6 10 -11.6 14.2 -17.6Q12.9 -18.4 11.6 -17.2Q10.3 -17.9 9 -16.6Q7.7 -17.2 6.4 -15.8Q5.1 -16.4 3.8 -15Q2.5 -15.6 1.2 -14.2L0 -13L-1.2 -14.2Q-2.5 -15.6 -3.8 -15Q-5.1 -16.4 -6.4 -15.8Q-7.7 -17.2 -9 -16.6Q-10.3 -17.9 -11.6 -17.2Q-12.9 -18.4 -14.2 -17.6C-10 -11.6 -5 -9.6 -1.3 -8.6C-1.6 -5.6 -2.2 -2 -2.4 4Z" fill="#e9eef2" transform="translate(0 -13.6) scale(.8) translate(0 13.6)"/></g>`+
      `<g fill="#2c3846"><circle cx="-6" cy="-13.6" r=".8"/><circle cx="-9.6" cy="-15.2" r=".5"/><circle cx="5.2" cy="-13.4" r=".6"/><circle cx="9.8" cy="-14.8" r=".9"/><ellipse cx="2.4" cy="-12" rx="1.2" ry=".5"/></g>`+
      `<g fill="#f4fbff"><circle cx="13.4" cy="-16.6" r=".75"${an('mt-egoutte',3,ret+0,'',aile(x-20,x+20))}/><circle cx="-13.4" cy="-16.6" r=".75"${an('mt-egoutte',3,ret+1.4,'',aile(x-20,x+20))}/><circle cx="8.2" cy="-15.6" r=".75"${an('mt-egoutte',3,ret+0.7,'',aile(x-20,x+20))}/><circle cx="-7.8" cy="-15.4" r=".75"${an('mt-egoutte',3,ret+2.2,'',aile(x-20,x+20))}/><circle cx="3" cy="-14.4" r=".75"${an('mt-egoutte',3,ret+1.9,'',aile(x-20,x+20))}/><circle cx="-2.8" cy="-14.2" r=".75"${an('mt-egoutte',3,ret+0.3,'',aile(x-20,x+20))}/></g>`+
      `</g><g${an('mt-gerbe',dur,ret,'',aile(x-20,x+20))}><ellipse cx="0" cy="0" rx="10" ry="1.9" fill="#f4fbff" opacity=".8"/><ellipse cx="0" cy="-.2" rx="5" ry=".9" fill="#d6eef8"/></g></g></g></g>`;
    s+=evt('baleine',20,queue(364,626,20,0,[-342,9,14,11,-311,1]),' cache')+evt('baleine-g',20,queue(-520,622,20,0,[190,-4,-120,2,300,-7]),' cache large')+evt('baleine-d',20,queue(700,624,20,0,[160,-6,-170,0,330,-3]),' cache large');
    /* le kitesurf (il a sa place dans le film du marché, plus bas) : la voile en arc, haut sur l'eau */
    s+=`<g transform="translate(0 630)"><g class="anim mt-scene" style="animation-name:mt-kite2" opacity="0"><path d="M2-7L-19-37M2-7L-7-42" stroke="#e8f3f8" stroke-width=".35" opacity=".8"/><path d="M-23-33Q-22-45-4-44Q-14-42-17.600-35.600Q-20.400-35.400-23-33Z" fill="#ff5a3d" stroke="#8a2a1e" stroke-width=".6" stroke-linejoin="round"/><path d="M-20.600-38.600L-16.400-37.200M-15-42.600L-12.600-40" stroke="#ffd23a" stroke-width="1.600"/>`+
      `<path d="M-8 1.400Q0 3 9-.6" fill="none" stroke="#ffd23a" stroke-width="1.500" stroke-linecap="round"/><path d="M-3 .8L.4-3L5.400 0" fill="none" stroke="#1f2a44" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M.6-3L4.400-8" stroke="#1f2a44" stroke-width="2.200" stroke-linecap="round"/><path d="M4-7.600L1-7" stroke="#c98d5e" stroke-width="1.100" stroke-linecap="round"/><circle cx="5.600" cy="-10" r="1.700" fill="#c98d5e"/><path d="M9 .6q5-1.600 9 1.200M10 2q5 0 7 1.600" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round"/></g></g>`;
    let ecume=`M${X0} 644`;for(let x=X0;x<X1;x+=16)ecume+=`q8 -4 16 0`;
    s+=`<path d="${ecume}V652H${X0}Z" fill="#f4fbff" opacity=".9"/><path d="M${X0} 648H${X1}V656H${X0}Z" fill="#35302f"/><g class="dt"><rect x="${X0}" y="648" width="${W}" height="8" fill="url(#mt-moellons)"/></g>`;
    const MUR=347.600;                           /* la place de la petite peinture, entre deux cocotiers */
    /* la promenade du front de mer, en dalles claires, jusqu'aux nuages des soleils */
    s+=`<path d="M${X0} 656H${X1}V800H${X0}Z" fill="#d8c6a2"/><path d="M${X0} 656H${X1}V660H${X0}Z" fill="#a8956f"/>`;
    let dalles='';for(let y=672;y<800;y+=22)dalles+=`M${X0} ${y}H${X1}`;
    s+=`<path d="${dalles}" stroke="#c4b08a" stroke-width="1"/>`;
    /* les cocotiers de la promenade (deux d'entre eux se balancent au vent) */
    plusDefs+=`<g id="mt-palmes"><path d="M0 0C-8-4-16-2-22 6C-15 0-8-.4 0 2ZM0 0C8-4 16-2 22 6C15 0 8-.4 0 2ZM0 0C-5-8-12-12-19-11C-12-8-6-5 0 1ZM0 0C5-8 12-12 19-11C12-8 6-5 0 1ZM0 0C-1-7 1-13 5-17C3-11 2-6 1 1Z" fill="#2f7a3a"/><path d="M0 0C-7-3-14-1-19 5M0 0C7-3 14-1 19 5M0 0C-4-7-10-10-16-10M0 0C4-7 10-10 16-10" fill="none" stroke="#6cbf55" stroke-width=".9" stroke-linecap="round"/><circle cx="-1.6" cy="2.6" r="2" fill="#7a5a2a"/><circle cx="1.8" cy="2.8" r="2" fill="#6a4a22"/></g>`+
      /* deux autres têtes (Gwenael, 24/12/2026 : « les palmiers, tu peux faire un effort ») : un vieux cocotier touffu aux palmes
         tombantes et aux cocos verts, un jeune sans noix à la tête relevée */
      `<g id="mt-palmes1"><path d="M0 0C-5 1-9 5-10 13C-6 8-3 5 0 2ZM0 0C5 1 9 5 10 13C6 8 3 5 0 2Z" fill="#25683a"/><path d="M0 0C-9-6-18-3-24 7C-16 1-8 .6 0 2ZM0 0C9-6 18-3 24 7C16 1 8 .6 0 2ZM0 0C-6-10-14-13-20-9C-12-8-6-4 0 1ZM0 0C6-10 14-13 20-9C12-8 6-4 0 1ZM0 0C-3-8-6-13-10-16C-3-15 0-8 1 1ZM0 0C2-8 5-13 11-15C5-10 3-5 1 1Z" fill="#348243"/><path d="M0 0C-8-4.600-15-2-21 5M0 0C8-4.600 15-2 21 5M0 0C-5-8-12-10.600-17-9M0 0C5-8 12-10.600 17-9M-.500 .500C-4 2-7 5-9 10M.500 .500C4 2 7 5 9 10" fill="none" stroke="#76c65c" stroke-width=".8" stroke-linecap="round"/><g fill="#8aa83a" stroke="#4f6a22" stroke-width=".4"><circle cx="-2.600" cy="2.800" r="1.900"/><circle cx="2.600" cy="2.800" r="1.900"/><circle cy="3.900" r="2"/></g></g>`+
      `<g id="mt-palmes2"><path d="M0 1C-6-5-13-7-19-3C-12-3-6-1 0 2ZM0 1C6-5 13-7 19-3C12-3 6-1 0 2ZM0 1C-3-8-8-14-14-15C-9-10-5-5 0 2ZM0 1C3-8 8-14 14-15C9-10 5-5 0 2ZM0 1C-2-8-2-15 1-20C2-14 2-7 1 2Z" fill="#418f45"/><path d="M0 1C-5-4-11-5-16-3.600M0 1C5-4 11-5 16-3.600M0 1C-3-6-7-11-11-13M0 1C3-6 7-11 11-13M.300 1V-15" fill="none" stroke="#97d873" stroke-width=".8" stroke-linecap="round"/></g>`;
    let coco='',bouge=0,nc=0;const tete=tirage(3307);
    for(let x=X0+20;x<X1;x+=58+rnd()*30){
      if(x>60&&x<170)continue;                         /* (pas derrière le médaillon du monde) */
      const h=40+rnd()*16,pen=(rnd()-.5)*14,top=[n(x+pen),n(652-h)];
      coco+=`<path d="M${n(x)} 654Q${n(x+pen*.2)} ${n(652-h*.5)} ${top[0]} ${top[1]}" fill="none" stroke="#5b4330" stroke-width="3.4" stroke-linecap="round"/>`;
      coco+=`<path d="M${n(x)} 654Q${n(x+pen*.2)} ${n(652-h*.5)} ${top[0]} ${top[1]}" fill="none" stroke="#3f2d1e" stroke-width="3" stroke-dasharray=".3 2.300" opacity=".7" class="dt"/><path d="M${n(x-1.700)} 652Q${n(x-1.800)} 655 ${n(x-2.900)} 656.400H${n(x+2.900)}Q${n(x+1.800)} 655 ${n(x+1.700)} 652Z" fill="#5b4330"/>`;
      const v=[0,1,2,1,0,2,0,1][nc++%8],ec=.86+tete()*.3,p=`<use href="#mt-palmes${v||''}" transform="translate(${top[0]} ${top[1]}) rotate(${n((tete()-.5)*16)}) scale(${n(ec*(tete()<.5?-1:1))} ${n(ec)})"/>`;
      coco+=(bouge++%4===1)?`<g${an('mt-tangue',4.4+rnd()*1.6,rnd()*3,'',aile(x-22,x+22))}>${p}</g>`:p;
    }
    s+=coco;
    /* ---- les étals ---- */
    /* ce que vend chaque étal : dessiné une fois (posé sur la table, centre à 0), reposé par <use> */
    plusDefs+=`<g id="mt-v0"><ellipse cy="-4" rx="3.4" ry="4.6" fill="#e9a72a" stroke="#8a5a1a" stroke-width=".6"/><path d="M-2.4-6l4.8 3.6M2.4-6l-4.8 3.6" stroke="#9a6a1a" stroke-width=".5"/><path d="M0-8.4l-3-5l2.2 1.8l.8-3.6l.8 3.6l2.2-1.8Z" fill="#3f8a3a"/><g class="dt"><path d="M-3.100-4.200L.6-.200M-1.200-7.800L3.200-3.200M3.100-4.200L-.6-.200M1.200-7.800L-3.200-3.200" stroke="#9a6a1a" stroke-width=".25"/><path d="M0-8.600V-12M-.4-8.600L-2-11.600M.4-8.600L2-11.600" stroke="#7fc05a" stroke-width=".25"/><g transform="translate(0 4.300)"><path d="M-2.900 0h5.800v2.600h-5.800Z" fill="#fff6df" stroke="#8a6a3a" stroke-width=".2"/><text text-anchor="middle" y="1.080" font-size=".95" font-weight="700" fill="#3a1d12">ANANAS</text><text text-anchor="middle" y="2.180" font-size="1" font-weight="900" fill="#a3262a">2 €</text></g></g></g>`+
      `<g id="mt-v1"><ellipse cx="-3" cy="-2.6" rx="3.4" ry="2.6" fill="#f08a2c"/><ellipse cx="3" cy="-2.6" rx="3.4" ry="2.6" fill="#e2563a"/><ellipse cy="-5.4" rx="3.2" ry="2.4" fill="#f4b23a"/><g class="dt"><path d="M-5.300-3.400Q-4.400-4.600-3.300-4.600M.8-3.200Q1.200-4 2-4.400M-2-6.200Q-1.200-7.200 0-7.200" fill="none" stroke="#fff" stroke-width=".35" stroke-linecap="round" opacity=".6"/><path d="M.6-7.700L1-8.400M5.900-3.800L6.500-4.300M-6-3.600L-6.700-4" stroke="#5a4020" stroke-width=".4" stroke-linecap="round"/><path d="M4-1.600h.1M4.700-2.300h.1M3.300-1h.1M-2.600-1.300h.1M-3.500-1.800h.1M1.300-4.600h.1" stroke="#9a3a1a" stroke-width=".3" stroke-linecap="round"/><g transform="translate(0 4.300)"><path d="M-2.900 0h5.800v2.600h-5.800Z" fill="#fff6df" stroke="#8a6a3a" stroke-width=".2"/><text text-anchor="middle" y="1.080" font-size=".95" font-weight="700" fill="#3a1d12">MANGUES</text><text text-anchor="middle" y="2.180" font-size="1" font-weight="900" fill="#a3262a">6,50 €/kg</text></g></g></g>`+
      `<g id="mt-v2" fill="#c8323e">${[[-4,-2],[-1,-2.4],[2,-2],[5,-2.2],[-2.6,-4.6],[.6,-4.8],[3.6,-4.4],[-1,-7],[2,-6.8]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="1.7"/>`).join('')}<g class="dt"><path d="M-1.400-8.200Q-.6-9.400 .4-9.600M1.900-8.200Q1.200-9.200 .4-9.600L.8-10.300" fill="none" stroke="#6a4a22" stroke-width=".35" stroke-linecap="round"/><path d="M.6-9.700Q2.400-11.200 3.800-9.900Q2.200-9 .6-9.700Z" fill="#4f9a3c"/><g fill="none" stroke="#8e1f2a" stroke-width=".28" stroke-linecap="round">${[[-4,-2],[-1,-2.4],[2,-2],[5,-2.2],[-2.6,-4.6],[.6,-4.8],[3.6,-4.4],[-1,-7],[2,-6.8]].map(([a,b])=>`<path d="M${n(a-.8)} ${n(b+.3)}h.01M${n(a+.1)} ${n(b+.9)}h.01M${n(a+.9)} ${n(b+.2)}h.01M${n(a+.1)} ${n(b-.2)}h.01"/><path d="M${n(a-1)} ${n(b-.8)}Q${n(a-.4)} ${n(b-1.300)} ${n(a+.2)} ${n(b-1.200)}" stroke="#f08a90"/>`).join('')}</g><g transform="translate(0 4.300)"><path d="M-2.900 0h5.800v2.600h-5.800Z" fill="#fff6df" stroke="#8a6a3a" stroke-width=".2"/><text text-anchor="middle" y="1.080" font-size=".95" font-weight="700" fill="#3a1d12">LETCHIS</text><text text-anchor="middle" y="2.180" font-size="1" font-weight="900" fill="#a3262a">2,50 €/kg</text></g></g></g>`+
      `<g id="mt-v3"><ellipse cy="-1.4" rx="7" ry="2" fill="#d9b874" stroke="#8a6a3a" stroke-width=".6"/><path d="M-3.6-1.8q0-5.4 3.6-5.4q3.6 0 3.6 5.4Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".6"/><path d="M-3.6-3h7.2" stroke="#b8423a" stroke-width="1"/><g class="dt"><path d="M-3.300-4.200Q0-3.700 3.300-4.200M-2.700-5.600Q0-5.100 2.700-5.600M-1.400-6.900L-1.700-3.600M0-7.100V-3.600M1.400-6.900L1.700-3.600M-6.200-1.500Q0 1.200 6.200-1.500M-5-.7L-4.200-1.900M-2.600-.1L-2.300-1.700M0 .1V-1.600M2.600-.1L2.300-1.700M5-.7L4.200-1.900" fill="none" stroke="#a5813f" stroke-width=".25"/></g></g>`+
      `<g id="mt-v4"><path d="M-4.6 0l-1-8h11.2l-1 8Z" fill="#cfae6c" stroke="#8a6a3a" stroke-width=".6"/><path d="M-5-5.4h10" stroke="#e0324b" stroke-width="1.3"/><path d="M-5.2-3.2h10.4" stroke="#2f7fd0" stroke-width="1.1"/><path d="M-2.6-8q2.6-4 5.2 0" fill="none" stroke="#8a6a3a" stroke-width=".9"/><g class="dt"><path d="M-4.200-8L-3.800 0M-2.500-8L-2.200 0M-.8-8L-.7 0M.8-8L.7 0M2.500-8L2.200 0M4.200-8L3.800 0M-5.400-6.900h10.800M-4.900-1.600h9.800" stroke="#9a783c" stroke-width=".25"/><g transform="translate(0 4.300)"><path d="M-2.900 0h5.800v2.600h-5.800Z" fill="#fff6df" stroke="#8a6a3a" stroke-width=".2"/><text text-anchor="middle" y="1.080" font-size=".95" font-weight="700" fill="#3a1d12">VACOA</text><text text-anchor="middle" y="2.180" font-size="1" font-weight="900" fill="#a3262a">fait main</text></g></g></g>`+
      `<g id="mt-v5">${[-5,0,5].map((d,i)=>`<rect x="${d-2}" y="-6" width="4" height="6" rx=".8" fill="${['#c0392b','#e9a72a','#8a3a6a'][i]}"/><path d="M${d-2.8}-6h5.6l-.6-1.8h-4.4Z" fill="${['#f2e6c8','#d8434f','#f2e6c8'][i]}"/><g class="dt"><path d="M${d-1.700}-4.300h3.400v2.500h-3.400Z" fill="#fff6df" opacity=".85"/><text x="${d}" y="-2.800" text-anchor="middle" font-size=".68" font-weight="700" fill="#3a1d12">${['goyavier','papaye','jamblon'][i]}</text><path d="M${d-1.500}-5.300V-4.700" stroke="#fff" stroke-width=".35" stroke-linecap="round" opacity=".7"/><path d="M${d-2.300}-6.700h4.600" stroke="#8a6a3a" stroke-width=".22"/></g>`).join('')}</g>`+
      `<g id="mt-v6"><path d="M-8-.6h16l-1.4 1h-13.2Z" fill="#fff" stroke="#6b6b70" stroke-width=".4"/><path d="M-7-1l2.6-4.4L-1.8-1ZM-2-1L.6-5.4L3.2-1ZM2.6-1l2.4-4.2L7.4-1ZM-4.4-5L-1.8-9L.8-5Z" fill="#dc9a3e" stroke="#8a5a1a" stroke-width=".5" stroke-linejoin="round"/><g class="dt"><path d="M-5.900-1.300L-4-4.200M-.9-1.300L.9-4.200M3.700-1.300L5.300-4M-3.300-5.300L-1.500-8.200" stroke="#f4c878" stroke-width=".35" stroke-linecap="round"/><path d="M-4.700-2.200h.1M-3.800-1.700h.1M.4-2.300h.1M1.200-1.800h.1M5.200-2.200h.1M6-1.700h.1M-2.300-6.500h.1M-1.500-5.900h.1" stroke="#8a4a12" stroke-width=".35" stroke-linecap="round"/><g transform="translate(0 4.300)"><path d="M-3.700 0h7.400v2.600h-7.400Z" fill="#fff6df" stroke="#8a6a3a" stroke-width=".2"/><text text-anchor="middle" y="1.080" font-size=".95" font-weight="700" fill="#3a1d12">SAMOUSSAS</text><text text-anchor="middle" y="2.180" font-size="1" font-weight="900" fill="#a3262a">bien chauds</text></g></g></g>`+
      `<g id="mt-v7">${[[-5,'#e0a021'],[0,'#b8392a'],[5,'#6f8f3a']].map(([d,c])=>`<path d="M${d-2.4}-2.4Q${d}-7.4 ${d+2.4}-2.4Z" fill="${c}"/><path d="M${d-2.8}-2.6h5.6l-.8 2.6h-4Z" fill="#c9a877" stroke="#7a5a34" stroke-width=".4"/><path class="dt" d="M${n(d-2.500)}-1.800h5M${n(d-2.300)}-.9h4.600" stroke="#9a783c" stroke-width=".22"/><path d="M${n(d-.8)}-4h.01M${n(d+.6)}-3.400h.01M${n(d+.1)}-4.400h.01M${n(d-1.300)}-3h.01M${n(d+1.300)}-3h.01" class="dt" stroke="#fff" stroke-width=".28" stroke-linecap="round" opacity=".55"/>`).join('')}<g class="dt" transform="translate(0 4.300)"><path d="M-7.500 0h15v1.700h-15Z" fill="#fff6df" stroke="#8a6a3a" stroke-width=".2"/><text y="1.180" font-size=".95" font-weight="700" fill="#3a1d12" text-anchor="middle"><tspan x="-5">curcuma</tspan><tspan x="0">piment</tspan><tspan x="5">massalé</tspan></text></g></g>`+
      `<g id="mt-v8"><path d="M-6-14H-1V-1H-6Z" fill="#ff7ab0"/><path d="M-5-11q2-2 3 0M-5-6q2-2 3 0" stroke="#fff" stroke-width="1" fill="none"/><path d="M0-14H5V-2H0Z" fill="#2fb3b0"/><path d="M1-10h3M1-6h3" stroke="#ffd23a" stroke-width="1.2"/><path d="M-7-14H6" stroke="#5a4230" stroke-width=".8"/><g class="dt"><path d="M-5.700-1V-.3M-4.900-1V-.3M-4.100-1V-.3M-3.300-1V-.3M-2.500-1V-.3M-1.700-1V-.3" stroke="#ff7ab0" stroke-width=".3"/><path d="M.5-2V-1.300M1.300-2V-1.300M2.100-2V-1.300M2.900-2V-1.300M3.700-2V-1.300M4.500-2V-1.300" stroke="#2fb3b0" stroke-width=".3"/><path d="M-5.700-2h4.400M-5.700-13h4.400M.3-3h4.400M.3-13h4.400" stroke="#fff" stroke-width=".25" opacity=".7"/><g fill="none" stroke="#fff" opacity=".8">${FLEUR(-3.500,-8.300,.9)}${FLEUR(-3.500,-3.600,.9)}${FLEUR(2.500,-8,.9)}${FLEUR(2.500,-4.200,.9)}</g><path d="M-5.300-14.300v.9M-1.700-14.300v.9M.7-14.300v.9M4.300-14.300v.9" stroke="#c9a060" stroke-width=".5"/></g></g>`;
    /* (samoussas 6, épices 7, paréos pendus 8 ; ananas 0, mangues 1, letchis 2, chapeau 3, sac en vacoa 4, confitures 5) */
    const VENTE=[[0,1,2],[2,0,1],[3,4,3],[1,2,0],[5,'miel','gateaux'],[6,7,'bouchons'],[8,3,4]];
    /* À GAUCHE ET À DROITE DU TÉLÉPHONE, CHAQUE ÉTAL EST UNIQUE (Gwenael, 24/12/2026 : « réfléchir à des fruits de La Réunion, des
       trucs de La Réunion, pour être original ; il faut pas qu'il y ait des choses de Matrix ») : produits de l'île, fruits de l'été
       austral. Un dessin par produit, jamais deux étals avec le même assortiment, ni deux toits voisins pareils. */
    const etiq=(a,b='',l=3.400)=>`<g class="dt" transform="translate(0 4.300)"><path d="M${-l} 0h${2*l}v${b?2.600:1.500}h${-2*l}Z" fill="#fff6df" stroke="#8a6a3a" stroke-width=".2"/><text text-anchor="middle" y="1.080" font-size=".95" font-weight="700" fill="#3a1d12">${a}</text>${b?`<text text-anchor="middle" y="2.180" font-size=".9" font-weight="800" fill="#a3262a">${b}</text>`:''}</g>`;
    const rond=(L,r,c,c2)=>L.map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="${r}" fill="${i%2?c2:c}"/>`).join('');
    const panier='<path d="M-6.500-3H6.500L5.400 0H-5.400Z" fill="#cfae6c" stroke="#8a6a3a" stroke-width=".5"/>';
    const PLUS={
      bananes:`<path d="M0-10.200V-7.400" stroke="#6a5a2a" stroke-width="1.100" stroke-linecap="round"/>${['#8a6a12 2.900','#ffd23a 2.100'].map(t=>`<path d="${[-1.600,-.8,0,.8,1.600].map(u=>`M${n(u*.5)}-7.600q${n(u*2.600)} 2.600 ${n(u*2.200)} 6.400`).join('')}" fill="none" stroke="${t.split(' ')[0]}" stroke-width="${t.split(' ')[1]}" stroke-linecap="round"/>`).join('')}${etiq('BANANES')}`,
      papayes:`${[[-4,-2.600,-20],[1,-2.600,8],[5,-2.400,24],[-1.500,-6,0]].map(([x,y,r])=>`<ellipse transform="translate(${x} ${y}) rotate(${r})" rx="2.200" ry="3.200" fill="#f0a030" stroke="#8a7a2a" stroke-width=".4"/>`).join('')}<path d="M-4.600-5.400h.6M.6-5.600h.6" stroke="#5f8a3a" stroke-width=".9"/>${etiq('PAPAYES')}`,
      pitayas:`${[[-4,-2.400],[.6,-2.400],[5,-2.400],[-1.800,-6],[2.800,-6]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="2.200" ry="2.400" fill="#e0337a"/><path d="M${x-1.600} ${y-1.200}l-1.200-1.200M${x+1.600} ${y-1.200}l1.200-1.200M${x} ${y-2.200}v-1.400" stroke="#7fc25a" stroke-width=".7" stroke-linecap="round"/>`).join('')}${etiq('PITAYAS')}`,
      combavas:`${panier}${rond([[-4,-4],[-1.300,-4.200],[1.400,-4],[4.100,-4.200],[-2.600,-6.300],[.1,-6.500],[2.800,-6.300]],1.600,'#5f9a3a','#7ab54a')}${etiq('COMBAVAS','',4)}`,
      piments:`${panier}${[-4.600,-2.700,-.8,1.100,3,4.800].map((x,i)=>`<path d="M${x}-3q-.6-3 1-5q1 2.400 0 5Z" fill="${i%2?'#e0242f':'#4f9a3c'}"/>`).join('')}${etiq('PIMENTS')}`,
      vanille:`<path d="M-6-.8H6V.2H-6Z" fill="#8a6a3a"/>${[-4.600,0,4.600].map(x=>`<path d="M${x-1}-.8q-.6-5 .2-8.600M${x}-.8q0-5 .2-9.200M${x+1}-.8q.4-5 0-8.600" fill="none" stroke="#3a221a" stroke-width=".8" stroke-linecap="round"/><path d="M${x-1.400}-4.600h3" stroke="#e8d8a8" stroke-width=".8"/>`).join('')}${etiq('VANILLE BOURBON','',5.200)}`,
      anthuriums:`<path d="M-5.500 0L-6.400-4.600H6.400L5.500 0Z" fill="#5a6a78" stroke="#2b3038" stroke-width=".4"/>${[[-4.600,-9,'#e0242f'],[-1.600,-11,'#ff7ab0'],[1.600,-9.400,'#e0242f'],[4.600,-11,'#fff']].map(([x,y,c])=>`<path d="M${x} ${y}L${n(x*.7)}-4.600" stroke="#4f8a3c" stroke-width=".6"/><path d="M${x} ${y+1.600}q-3-2.400-1.400-3.600q1-.6 1.400.6q.4-1.200 1.400-.6q1.600 1.200-1.400 3.600Z" fill="${c}" stroke="#7a1a2a" stroke-width=".25"/><path d="M${x} ${y+.4}l1-2.200" stroke="#ffd23a" stroke-width=".6" stroke-linecap="round"/>`).join('')}${etiq('ANTHURIUMS','',4.300)}`,
      gateaux:`<path d="M-7-.4H7V.4H-7Z" fill="#fff" stroke="#6b6b70" stroke-width=".3"/><path d="M-6-.6v-3.600h5v3.600Z" fill="#8a5426" stroke="#4a2a14" stroke-width=".4"/><path d="M-6-4.200h5l1-1h-5Z" fill="#b57a3a"/><path d="M1-.6v-3h5v3Z" fill="#f4ead2" stroke="#b09a6a" stroke-width=".4"/><path d="M1.400-2.600h4.200" stroke="#ff8ab4" stroke-width=".9"/>${etiq('GÂTEAU PATATE','bonbons coco',4.700)}`,
      cocos:`${[[-4.400,-2.800],[4.400,-2.800],[0,-2.600],[-2.200,-7],[2.400,-7]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="2.700" ry="2.600" fill="#6fae4a" stroke="#3a6a2a" stroke-width=".4"/>`).join('')}<path d="M2.400-9.400L4-13" stroke="#e0324b" stroke-width=".7" stroke-linecap="round"/><path d="M.8-8.700Q2.400-10 4-8.700Z" fill="#fff"/>${etiq('COCO FRAIS','',4)}`,
      miel:`${[-4.600,0,4.600].map((d,i)=>`<path d="M${d-1.900}-6h3.800V0h-3.800Z" fill="${['#e9a72a','#c9801a','#f4c75a'][i]}" stroke="#7a4a12" stroke-width=".3"/><path d="M${d-2.200}-7.200h4.400V-6h-4.400Z" fill="#f2e6c8" stroke="#8a6a3a" stroke-width=".3"/><path class="dt" d="M${d-1.500}-4.400h3v2.200h-3Z" fill="#fff6df"/>`).join('')}${etiq('MIEL','letchi, baies roses',5)}`,
      pasteques:`<ellipse cx="-3.400" cy="-3" rx="4" ry="3.200" fill="#2f7a3a" stroke="#1f4a24" stroke-width=".4"/><path d="M-5.400-5.600q-1 2.600 0 5.200M-3.400-6.200v6.400M-1.400-5.600q1 2.600 0 5.200" fill="none" stroke="#7fc25a" stroke-width=".6"/><path d="M1.400-.4A4 4 0 0 1 7.400-5.200Z" fill="#ff4d5e" stroke="#2f7a3a" stroke-width=".8"/><path d="M3.600-3h.01M5-3.800h.01M4-1.800h.01" stroke="#2b1a1a" stroke-width=".6" stroke-linecap="round"/>${etiq('PASTÈQUES','',4)}`,
      bredes:`${[-4.600,0,4.600].map((x,i)=>`<path d="M${x} 0L${x-2.600}-6.400q1.400-2 2.600-.4q1.200-1.800 2.600.4Z" fill="${['#4f9a3c','#7ab54a','#3f8a4a'][i]}" stroke="#24502a" stroke-width=".35" stroke-linejoin="round"/><path d="M${x-1}-1.800h2" stroke="#e8d8a8" stroke-width=".8"/>`).join('')}${etiq('BRÈDES','',3.200)}`,
      bouchons:`<path d="M-6-3.400H6V0H-6Z" fill="#d9b874" stroke="#8a6a3a" stroke-width=".5"/><path d="M-6-1.700H6" stroke="#8a6a3a" stroke-width=".35"/>${[-4,-1.400,1.200,3.800].map(x=>`<path d="M${x-1.200}-3.400q0-2.600 1.200-2.600t1.200 2.600Z" fill="#fbeed2" stroke="#b99a5a" stroke-width=".3"/><circle cx="${x}" cy="-5.700" r=".4" fill="#e0862a"/>`).join('')}${etiq('BOUCHONS','',3.800)}`,
      kayambs:`<path d="M-7-7H1V-1.400H-7Z" fill="#e2c078" stroke="#6a4a22" stroke-width=".5"/><path d="M-5.400-7V-1.400M-3.800-7V-1.400M-2.200-7V-1.400M-.6-7V-1.400" stroke="#a8803e" stroke-width=".4"/><path d="M2.400 0V-6.600H7V0Z" fill="#a8632e" stroke="#3a1d12" stroke-width=".5"/><ellipse cx="4.700" cy="-6.600" rx="2.300" ry=".8" fill="#f0e3cd" stroke="#3a1d12" stroke-width=".4"/>${etiq('KAYAMBS','',3.600)}`,
      huiles:`${[[-4.600,'#7a4ab8'],[-1.600,'#4f9a3c'],[1.600,'#e9a72a'],[4.600,'#ec5f9e']].map(([d,c])=>`<path d="M${d-1.100}-4.800h2.200V0h-2.200Z" fill="${c}" stroke="#2b1a1a" stroke-width=".3"/><path d="M${d-.5}-6.400h1v1.600h-1Z" fill="#2b2230"/>`).join('')}${etiq('HUILE DE GÉRANIUM','',5.600)}`,
      grenadelles:`${panier}${rond([[-4,-4],[-1.300,-4.200],[1.400,-4],[4.100,-4.200],[-2.600,-6.300],[.1,-6.500],[2.800,-6.300]],1.600,'#e9962a','#f4b23a')}${etiq('GRENADELLES','',4.400)}`,
      avocats:`${[[-4,-2.600,-14],[0,-2.600,6],[4,-2.600,18],[-2,-6.200,-6],[2.200,-6.200,10]].map(([x,y,r])=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M0-3.400Q1.200-2 2 .4Q2 2.600 0 2.600Q-2 2.600-2 .4Q-1.200-2 0-3.400Z" fill="#4f7a34" stroke="#2a4a1c" stroke-width=".35"/>`).join('')}${etiq('AVOCATS','',3.500)}`,
      cafe:`<path d="M-6 0L-6.600-6.600Q-4-8-1.400-6.600L-2 0Z" fill="#c9a877" stroke="#7a5a34" stroke-width=".4"/><path d="M1.400 0L.8-6.600Q3.400-8 6-6.600L5.400 0Z" fill="#c9a877" stroke="#7a5a34" stroke-width=".4"/><path d="M-6-6.600Q-4-8.400-2-6.600ZM1.400-6.600Q3.400-8.400 5.400-6.600Z" fill="#4a2a1a"/>${etiq('CAFÉ BOURBON','pointu',4.700)}`,
    };
    for(const k in PLUS)plusDefs+=`<g id="mt-w-${k}">${PLUS[k]}</g>`;
    /* Sur grand écran, chaque étal prend les trois produits vendus le plus loin de lui : jamais deux étals pareils, et le même
       fruit ne revient qu'à l'autre bout du marché. Sur téléphone, sept étals choisis un à un. */
    const PRODUITS=['pitayas','vanille','pasteques',4,'anthuriums',7,'miel','combavas','cocos','bananes',5,'cafe','piments',8,'papayes','kayambs','huiles','grenadelles',0,'gateaux','avocats',3,'bredes','bouchons',1,6,2];
    const ICI=[1,2,0,5,'miel','gateaux',6,7,'bouchons',8,3,4,'vanille','cafe','huiles','pitayas','papayes','bananes'],vendus=PRODUITS.map(p=>ICI.includes(p)?[165]:[]);
    const choisir=x=>{const L=PRODUITS.map((p,i)=>[p,i,Math.min(900,...vendus[i].map(v=>Math.abs(v-x)))]).sort((a,b)=>b[2]-a[2]||a[1]-b[1]).slice(0,3);L.forEach(l=>vendus[l[1]].push(+x));
      const H=['cocos','pasteques','anthuriums',2,'papayes'];return L.map(l=>l[0]).sort((a,b)=>H.includes(b)-H.includes(a));};
    let cote=0;const poses=[],pres=(t,x)=>Math.min(1200,...poses.filter(p=>p[1]===t).map(p=>Math.abs(p[0]-x)));   /* le toit le plus loin de son semblable */
    /* un barnum : toit en pointe, BLANC le plus souvent, lambrequin festonné, pieds sombres */
    const TOITS=['#ffffff','#2f7fd0','#ff8a2a','#e0324b','#ec5f9e','#ffd23a','#39a85a','#2fb3b0','#7a4ab8'],RAYES=[['#ffffff','#e0324b'],['#ffd23a','#2f7fd0'],['#ffffff','#39a85a'],['#ff8a2a','#ffffff'],['#7a4ab8','#ffffff'],['#2fb3b0','#ffd23a'],['#ec5f9e','#ffffff'],['#39a85a','#ffd23a'],['#2f7fd0','#ffffff'],['#e0324b','#ffd23a']], NAPPES=['#f0e3cd','#c9423e','#2f7fd0','#39a85a'];
    TOITS.forEach((c,i)=>{plusDefs+=`<g id="mt-toit${i}"><path d="M2 0V34M58 0V34" stroke="#4d525c" stroke-width="1.8"/><path d="M-4 0L30-14L64 0Z" fill="${c}" stroke="#3a1d12" stroke-width="1.2" stroke-linejoin="round"/><path d="M30-14L64 0H30Z" fill="${i?'#00000033':'#d9dbe0'}"/><g class="dt"><path d="M30-14L13 0M30-14L47 0" stroke="#2b1a1a" stroke-width=".25" opacity=".4"/></g>`+
      `<path d="M-4 0h68v3.4${'q-3.4 3-6.8 0'.repeat(10)}Z" fill="${c}" stroke="#3a1d12" stroke-width="1" stroke-linejoin="round"/><g class="dt"><path d="M-3 2.600H63" stroke="#fff" stroke-width=".25" stroke-dasharray=".9 .7" opacity=".75"/></g></g>`;});
    RAYES.forEach(([a,b],i)=>{plusDefs+=`<g id="mt-toit${9+i}"><path d="M2 0V34M58 0V34" stroke="#4d525c" stroke-width="1.8"/><path d="M-4 0L30-14L64 0Z" fill="${a}" stroke="#3a1d12" stroke-width="1.2" stroke-linejoin="round"/><path d="M30-14L6 0H16ZM30-14L25 0H35ZM30-14L44 0H54Z" fill="${b}"/><path d="M30-14L64 0H30Z" fill="#00000022"/><path d="M-4 0h68v3.4${'q-3.4 3-6.8 0'.repeat(10)}Z" fill="${b}" stroke="#3a1d12" stroke-width="1" stroke-linejoin="round"/></g>`;});
    NAPPES.forEach((c,i)=>{plusDefs+=`<g id="mt-table${i}"><rect x="-1" y="19" width="62" height="13" rx="1.5" fill="${c}" stroke="#3a1d12" stroke-width="1"/><path d="M-1 22h62" stroke="#ffffff" stroke-width="1" opacity=".5"/><g class="dt"><path d="M2.500 23.500V31M21 24.500L20.600 31M39 24.500L39.400 31M57.500 23.500V31" stroke="#2b1a1a" stroke-width=".3" opacity=".3"/><path d="M0 30.300H60" stroke="${i?'#fff':'#a8703a'}" stroke-width=".25" stroke-dasharray="1 .8" opacity=".7"/><g fill="none" stroke="${i?'#fff':'#c9423e'}" opacity=".45">${[4,13,22,31,40,49,57].map((x,j)=>FLEUR(x,j%2?28.800:28.200,.8)).join('')}</g></g></g>`;});
    /* le vendeur ou la vendeuse, debout derrière sa table */
    const vendeur=k=>{const x=[21,39,30][k%3],c=['#ffd23a','#ffffff','#5ab4e0','#ff8a5c','#8fd08a'][k%5],p=['#8a5a3a','#5e3a24','#c98d5e','#e0aa7a'][k%4];
      return `<path d="M${x-3.4} 21Q${x-3.6} 10.4 ${x} 10.2Q${x+3.6} 10.4 ${x+3.4} 21Z" fill="${c}" stroke="#3a1d12" stroke-width=".5"/><path d="M${x-2.7} 13L${x-5} 16.500L${x-4.200} 19M${x+2.7} 13L${x+5} 16.500L${x+4.200} 19" fill="none" stroke="${p}" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x-1.300} 10.500L${x-2.200} 14V20.500M${x+1.300} 10.500L${x+2.200} 14V20.500M${x-2.200} 14h4.400M${x-1} 16h2v1.600h-2Z" fill="none" stroke="#2b1a1a" stroke-width=".25" stroke-linejoin="round" opacity=".7" class="dt"/><circle cx="${x}" cy="7.6" r="2.5" fill="${p}"/>`+(k%2?`<path d="M${x-4.4} 7h8.8l-1.9-1q-2.5-3.2-5 0Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/>`:`<path d="M${x-2.5} 7.4a2.5 2.5 0 0 1 5 0Z" fill="#2a1a16"/>`);};
    /* CHAQUE ÉTAL A SON ENSEIGNE ET SES AFFAIRES (Gwenael, 25/12/2026 : « il y a plein de choses que tu peux détailler, des affiches, tu peux écrire
       des trucs dessus, un truc très réel »). D'après les photos des marchés de Saint-Pierre : prix écrits au feutre sur un carton,
       paniers brodés pendus au toit, bassines, balance à crochet, caisses en plastique, régimes de bananes. */
    const ENSEIGNES={0:'FRUITS PÉI',1:'MANGUES JOSÉ',2:'LETCHIS PÉI',3:'CHAPEAUX · VACOA',5:'CONFITURES',6:'SAMOUSSAS',8:'PARÉOS',7:'ÉPICES',4:'PANIERS TRESSÉS',vanille:'VANILLE · CAFÉ',pitayas:'LE JARDIN PÉI',pasteques:'BIEN FRAIS !',miel:'MIEL DES HAUTS',combavas:'COMBAVAS',cocos:'COCO GLACÉ',bananes:'TI BANANES',cafe:'CAFÉ BOURBON',piments:'PIMENT KI PIK',papayes:'FRUITS DU SUD',kayambs:'MUSIQUE PÉI',huiles:'HUILES DES HAUTS',grenadelles:'GRENADELLES',gateaux:'GÂTEAUX MAISON',avocats:'AVOCATS MÛRS',bredes:'BRÈDES DU JOUR',bouchons:'BOUCHONS',anthuriums:'FLEURS DE L’ÎLE'};
    const CARTON={2:['LETCHIS','2,50 €'],0:['ANANAS','2 €'],1:['MANGUES','6,50 €'],5:['3 POTS','10 €'],6:['LES 10','5 €'],3:['CHAPEAU','12 €'],8:['PARÉO','8 €'],7:['ÉPICES','2 €'],4:['PANIER','15 €'],vanille:['3 GOUSSES','5 €'],pitayas:['PITAYAS','4 €'],pasteques:['LE KILO','2 €'],cocos:['COCO','3 €'],piments:['LE TAS','1 €'],bananes:['LE KILO','2 €'],anthuriums:['BOUQUET','10 €'],miel:['LE POT','9 €']};
    const PLANCHES=[['#fff3d6','#a3262a'],['#1f6f8f','#fff8e6'],['#ffd23a','#5a2a12'],['#7a3b1e','#ffe9b8'],['#2f6f3a','#fff8e6']];
    /* ce qui pend au toit, d'un côté ou de l'autre */
    const PENDUS=[
      /* paniers brodés */ `<path d="M0 0V3M5 0V4" stroke="#4d525c" stroke-width=".4"/><path d="M-2.200 4.600q2.200-3.400 4.400 0M2.800 5.600q2.200-3.400 4.400 0" fill="none" stroke="#7a4a2a" stroke-width=".6"/><path d="M-2.800 4.600H2.800L2.200 10H-2.200Z" fill="#ec5f9e" stroke="#3a1d12" stroke-width=".4"/><path d="M2.200 5.600H7.800L7.200 11H2.800Z" fill="#ff8a2a" stroke="#3a1d12" stroke-width=".4"/><path d="M-1 7.200h.01M1 7.200h.01M0 6.200h.01M0 8.200h.01" stroke="#ffd23a" stroke-width="1" stroke-linecap="round"/><path d="M4 8.200h.01M6 8.200h.01M5 7.200h.01M5 9.200h.01" stroke="#fff" stroke-width="1" stroke-linecap="round"/>`,
      /* balance à crochet */ `<path d="M2 0V2.500M2 7V8.500M-1.500 8.500L2 7.600L5.500 8.500" fill="none" stroke="#4d525c" stroke-width=".5"/><circle cx="2" cy="4.700" r="2.500" fill="#fff" stroke="#4d525c" stroke-width=".7"/><path d="M2 4.700L3.300 3.500" stroke="#e0324b" stroke-width=".5"/><path d="M-2 8.500H6Q5.600 11.500 2 11.500T-2 8.500Z" fill="#c9ced6" stroke="#4d525c" stroke-width=".5"/><path d="M-.5 8.500q1-1.600 2 0q1-1.800 2.200 0" fill="#e2563a"/>`,
      /* régime de bananes */ `<path d="M2 0V3" stroke="#6a5a2a" stroke-width=".9"/><path d="M-.5 4.500h5M-1 6.700h6M-.5 8.900h5M.5 10.900h3" stroke="#ffd23a" stroke-width="2.100" stroke-linecap="round"/><path d="M0 5.500h4M-.4 7.700h5M.2 9.800h4" stroke="#b8901a" stroke-width=".4"/>`,
      /* tresses d'ail et piments */ `<path d="M0 0V10M4 0V9" stroke="#8a7a4a" stroke-width=".5"/><path d="M0 3h.01M-.8 5h.01M.8 6.200h.01M-.6 8h.01M.4 9.800h.01" stroke="#f4ead2" stroke-width="2.200" stroke-linecap="round"/><path d="M4 2.600l1 2M4 4l-1 2M4 5.600l1 2M4 7l-1 2M4 8.400l.6 2" stroke="#e0242f" stroke-width="1" stroke-linecap="round"/>`,
      /* chapeaux de paille */ `<path d="M2 0V3" stroke="#4d525c" stroke-width=".4"/><ellipse cx="2" cy="5" rx="4.400" ry="2" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/><path d="M-.3 4.800Q0 2.200 2 2.200T4.300 4.800Z" fill="#f0dca6" stroke="#8a6a3a" stroke-width=".4"/><ellipse cx="2.600" cy="9.600" rx="4" ry="1.800" fill="#d9b874" stroke="#8a6a3a" stroke-width=".4"/><path d="M.6 9.400Q.8 7 2.600 7T4.600 9.400Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/>`,
      /* fanions */ `<path d="M-3 1Q2 4 8 1" fill="none" stroke="#4d525c" stroke-width=".35"/><path d="M-2.500 1.300l1.900 .7-1.200 2.400ZM.3 2.200h2l-1 2.500ZM3.300 2.100l2-.5-.3 2.600Z" fill="#e0324b"/><path d="M5.700 1.500l1.800-.6.3 2.500Z" fill="#ffd23a"/>`];
    /* au pied de l'étal : caisse de fruits, bassine de piments, sacs de riz, glacière, pastèques */
    const PIEDS=[
      `<path d="M0-6.500H11V0H0Z" fill="#2f7fd0" stroke="#173a63" stroke-width=".5"/><path d="M1.500-4.600h8M1.500-2.300h8" stroke="#173a63" stroke-width=".9" stroke-dasharray="1.400 .8"/><path d="M1-6.500q1.200-2 2.400 0q1.200-2.200 2.400 0q1.200-2 2.400 0q1-1.600 1.800 0Z" fill="#f08a2c"/>`,
      `<path d="M0-3.500H12L10 0H2Z" fill="#b9c0c8" stroke="#5a626c" stroke-width=".5"/><path d="M1-3.500Q6-7.500 11-3.500Z" fill="#c8242f"/><path d="M3-4.300h.01M5.500-5h.01M8-4.400h.01M6.500-4h.01" stroke="#6fae3a" stroke-width="1.200" stroke-linecap="round"/>`,
      `<path d="M0 0Q-1-6 .6-8H6Q7.400-6 6.600 0Z" fill="#efe6d2" stroke="#8a7a5a" stroke-width=".5"/><path d="M6.600 0Q6-4.500 7-6.500H11.400Q12.600-4 12 0Z" fill="#e2d3b0" stroke="#8a7a5a" stroke-width=".5"/><text x="3.400" y="-3.200" text-anchor="middle" font-size="2.300" font-weight="900" fill="#c8242f">RIZ</text>`,
      `<ellipse cx="3" cy="-2.400" rx="3.400" ry="2.500" fill="#2f7a3a" stroke="#1f4a24" stroke-width=".4"/><ellipse cx="9" cy="-2.400" rx="3.400" ry="2.500" fill="#3f8a44" stroke="#1f4a24" stroke-width=".4"/><ellipse cx="6" cy="-6" rx="3.300" ry="2.400" fill="#2f7a3a" stroke="#1f4a24" stroke-width=".4"/><path d="M2-4.600q-.8 2.200 0 4.400M4-4.600q.8 2.200 0 4.400M8-4.600q-.8 2.200 0 4.400M10-4.600q.8 2.200 0 4.400M5-8.200q-.8 2.200 0 4.400M7-8.200q.8 2.200 0 4.400" fill="none" stroke="#8fd06a" stroke-width=".5"/>`,
      `<path d="M0-6H11V0H0Z" fill="#e0324b" stroke="#5a1420" stroke-width=".5"/><path d="M-.5-8H11.500V-6H-.5Z" fill="#fff" stroke="#5a1420" stroke-width=".5"/><path d="M3-8q2.500-2.600 5 0" fill="none" stroke="#5a5a62" stroke-width=".7"/><text x="5.500" y="-1.800" text-anchor="middle" font-size="2.600" font-weight="900" fill="#fff">FRAIS</text>`];
    PENDUS.forEach((d,i)=>{plusDefs+=`<g id="mt-pendu${i}">${d}</g>`;});PIEDS.forEach((d,i)=>{plusDefs+=`<g id="mt-pied${i}">${d}</g>`;});
    /* une enseigne ne sert qu'une fois : le premier produit de l'étal encore libre, sinon le nom de la famille qui le tient */
    const PRISES=new Set(),FAMILLES=['CHEZ TANTINE','LE PANIER CRÉOLE','CHEZ TONTON RENÉ','SAVEURS LONTAN','LA TI BOUTIK','CHEZ MARIE-ANGE'];
    let numero=0;
    const affaires=L=>{const i=numero++,t=L.map(p=>ENSEIGNES[p]).find(e=>e&&!PRISES.has(e))||FAMILLES.find(e=>!PRISES.has(e))||'FRUITS PÉI',[f,c]=PLANCHES[i%5],w=n(Math.min(56,t.length*2.950+4)),k=CARTON[L[i%3]]||CARTON[L[0]];
      PRISES.add(t);
      return `<rect x="${n(30-w/2)}" y="26" width="${w}" height="5.400" rx=".9" fill="${f}" stroke="#3a1d12" stroke-width=".5"/><text x="30" y="30.250" text-anchor="middle" font-size="4.100" font-weight="900" letter-spacing=".15" fill="${c}">${t}</text>`+
        `<use href="#mt-pendu${i%6}" x="${i%2?51:4}" y="4"/>`+(i%3===2?'':`<use href="#mt-pied${i*3%5}" x="${i%2?-15:62}" y="34.500"/>`)+
        (k&&i%4!==3?`<g transform="translate(${i%2?66:-6} 34) rotate(${i%2?3:-3})"><path d="M0 1V-9" stroke="#7a4a2a" stroke-width=".9"/><path d="M-6-15.500H6V-7H-6Z" fill="#c9a06a" stroke="#6b4a26" stroke-width=".5"/><text y="-12.300" text-anchor="middle" font-size="${k[0].length>7?1.850:2.200}" font-weight="800" fill="#2b1a1a">${k[0]}</text><text y="-8.300" text-anchor="middle" font-size="3.700" font-weight="900" fill="#a3161c">${k[1]}</text></g>`:'');};
    const barnum=(x,y,k,e=1)=>{
      const c=x<-70||x>400?cote++:-1,L=c<0?(y>690?{6:['vanille','cafe','huiles'],7:['pitayas','papayes','bananes']}[k]:0)||VENTE[k%VENTE.length]:choisir(x+30*e),t=c<0?[3,1,0,2,4,5,1,3,6,2][k%10]:[9,7,2,6,11,13,8,16,5,10,3,14,0,17,12,4,18,1,15].map((_,i,l)=>l[(i+c*5)%19]).sort((a,b)=>pres(b,x)-pres(a,x))[0],v=c<0?k:[4,1,7,10,13,16,19][c%7]*1+(c>>1)*3;
      poses.push([+x,t]);
      return `<g transform="translate(${x} ${y})${e===1?'':` scale(${e})`}"><use href="#mt-toit${t}"/>${vendeur(v)}<use href="#mt-table${v%4}"/>`+
      L.map((v,i)=>`<use href="#mt-${typeof v==='number'?'v':'w-'}${v}" x="${12+i*18}" y="19"/>`).join('')+affaires(L)+'</g>';};
    /* un grand parasol rond, à pans de deux couleurs, et sa petite table */
    [['#e0324b','#ff8a2a'],['#2f7fd0','#ffd23a'],['#ec5f9e','#ffffff'],['#39a85a','#ffffff','w-cocos','w-pasteques'],['#ffd23a','#e0324b','w-anthuriums','w-grenadelles'],['#2fb3b0','#ffffff','w-bananes','w-avocats'],['#7a4ab8','#ffd23a','v2','w-pitayas'],['#ff8a2a','#fff3d6','w-bredes','w-piments']].forEach(([a,b,g1,g2],i)=>{
      let r=`<g id="mt-parasol${i}"><path d="M0-22V30" stroke="#4d525c" stroke-width="1.6"/><rect x="-14" y="18" width="28" height="10" rx="1.5" fill="#7a4a2a" stroke="#3a1d12" stroke-width="1"/><use href="#mt-${g1||'v'+(i%2?2:0)}" x="-6" y="18"/><use href="#mt-${g2||'v1'}" x="6" y="18"/>`;
      r+=`<path d="M-26-10Q0-34 26-10Z" fill="${a}" stroke="#3a1d12" stroke-width="1.1" stroke-linejoin="round"/>`;
      for(const [p,q2] of [[-15.6,-5.2],[5.2,15.6]])r+=`<path d="M0-22L${p}-10H${q2}Z" fill="${b}"/>`;
      plusDefs+=r+`<path d="M-26-10Q0-34 26-10" fill="none" stroke="#3a1d12" stroke-width="1.1"/><path d="M-26-10${'q2.6 3 5.2 0'.repeat(10)}" fill="${a}" stroke="#3a1d12" stroke-width="1"/><path d="M0-22Q-17-19-20.800-10M0-22Q-9-18-10.400-10M0-22V-10M0-22Q9-18 10.400-10M0-22Q17-19 20.800-10" fill="none" stroke="#2b1a1a" stroke-width=".25" opacity=".4" class="dt"/><circle cy="-22.600" r=".9" fill="#4d525c"/></g>`;});
    let ombrelle=0;
    const parasol=(x,y,k)=>`<use href="#mt-parasol${x<-70||x>400?3+ombrelle++%5:k%3}" x="${x}" y="${y}"/>`;
    /* rang du fond (plus petit), puis rang de devant, parasols entre les barnums */
    /* Gwenael (23/12/2026) : le marché était « trop semblable » (des étals tous pareils, en rangs
       au cordeau). Comme sur le front de mer de Saint-Pierre le samedi : des barnums de tailles
       différentes, un peu de travers, des barnums doubles, un camion-bar, et du monde entre les étals. */
    const q=tirage(2312);
    let fond='',devant='',gens='';const toits=[];      /* l'emprise des étals du fond */
    const caches=[];                          /* l'emprise des étals de devant */
    for(let x=-764,k=3;x<1120;x+=112,k++){const bx=x+(q()-.5)*30,by=662+(q()-.5)*6,e=.66+q()*.14;toits.push([bx-4*e,bx+64*e]);fond+=barnum(n(bx),n(by),k,n(e));}
    /* les passants : tête, corps (robe ou chemise), sac en vacoa parfois ; tons de peau variés */
    const PEAUX=['#f2c9a0','#c98d5e','#8a5a3a','#e0aa7a','#5e3a24'],HABITS=['#e0324b','#2f7fd0','#ffd23a','#39a85a','#ec5f9e','#ffffff','#ff8a2a','#7a4ab8'];
    /* la taille de quelqu'un selon l'endroit où il a les pieds : petit au fond (656), grand devant (756) */
    const prof=y=>.46+(y-656)*.0062, foule=[];
    /* (Gwenael, 25/12/2026 : « dans les tenues ») rayures, ceinture, tablier, et sur la tête : paille, casquette, foulard ; choisis par la
       place de chacun (h), sans tirage au sort : personne ne bouge */
    const tenue=(h,robe,c)=>{const u=c==='#ffffff'?'#e0324b':'#fff';return robe?['<path d="M-3.300-6.200H3.300" stroke="'+u+'" stroke-width="1.100"/>','<path d="M-1.900-9.600H1.900" stroke="#3a1d12" stroke-width=".8"/>','<path d="M-1.600-9.500H1.600L2.400-5H-2.400Z" fill="#fff" opacity=".9"/>',''][h%4]:
      ['<path d="M-2.700-10.600H2.700M-2.700-8.400H2.700M-2.700-6.300H2.700" stroke="'+u+'" stroke-width=".8"/>','','<path d="M-2.600-5H2.600V-1.800H.4V-4H-.4V-1.800H-2.600Z" fill="#c9b184"/>','<path d="M-2.700-9.200H2.700" stroke="'+u+'" stroke-width="1.700"/>','<path d="M-1.700-10.300h.01M1.500-9.400h.01M-.8-7.800h.01M1.700-6.600h.01M-1.900-6h.01" stroke="'+u+'" stroke-width="1.200" stroke-linecap="round"/>'][h%5];};
    const coiffe=(h,robe)=>[`<path d="M-4.600-15.700H4.600L2.500-16.600Q0-19.900-2.500-16.600Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/><path d="M-2.400-16.500H2.400" stroke="${robe?'#ec5f9e':'#3a2a24'}" stroke-width=".7"/>`,'',robe?'<path d="M-2.600-14.700Q-2.800-17.900 0-17.900T2.600-14.700Q0-16.400-2.600-14.700Z" fill="#ffd23a" stroke="#8a5a1a" stroke-width=".3"/>':'<path d="M-2.500-15.400Q-2.500-17.900 0-17.900T2.500-15.400H4.600" fill="#e0324b" stroke="#7a1420" stroke-width=".4" stroke-linejoin="round"/>','',''][h%5];
    const passant=(x,y,e)=>{const c=HABITS[Math.floor(q()*HABITS.length)],robe=q()<.5,sac=q()<.4,p=PEAUX[Math.floor(q()*PEAUX.length)],a=robe?1.600:2.500,h=Math.abs(Math.round(x*7+y*3));   /* h : le tissu, sans tirage */
      return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(e)})"><path d="M-1.8 0V-5M1.8 0V-5" stroke="#3a2a24" stroke-width="1.7" stroke-linecap="round"/>`+
        (robe?`<path d="M-1.6-12.6H1.6L4-4.2H-4Z" fill="${c}" stroke="#3a1d12" stroke-width=".5" stroke-linejoin="round"/>`
             :`<rect x="-2.8" y="-12.6" width="5.6" height="8" rx="1.8" fill="${c}" stroke="#3a1d12" stroke-width=".5"/>`)+
        `<use href="#mt-${robe?'robe'+h%6:'chemise'+h%8}"/><path d="M-2.700 .5a.8.700 0 0 1 1.600 0ZM1.100 .5a.8.700 0 0 1 1.600 0Z" class="dt" fill="${p}"/><use href="#mt-savates"/>`+
        tenue(h,robe,c)+(sac?SAC:'')+bras(a,p,sac)+`<circle cy="-15" r="2.4" fill="${p}"/>`+cheveux(robe,p)+coiffe(h,robe)+'</g>';};
    /* le camion-bar, blanc, son auvent rayé et son comptoir ouvert, à la place d'un étal */
    const camion=(x,y)=>`<g transform="translate(${x} ${y})"><rect x="0" y="4" width="54" height="24" rx="3" fill="#f4f1ea" stroke="#3a1d12" stroke-width="1.1"/>`+
      `<path d="M54 10h9q4 0 5 5l1 13H54Z" fill="#f4f1ea" stroke="#3a1d12" stroke-width="1.1" stroke-linejoin="round"/><path d="M56 12h7l2 6h-9Z" fill="#9fd3ea"/><g class="dt"><path d="M57.200 16.600L60 12.800M59 17L62 12.900" stroke="#fff" stroke-width=".4" opacity=".7"/><path d="M55.400 11.200V26M65.800 18.600L66.200 26" stroke="#8a7a6a" stroke-width=".25"/><path d="M56.800 19.600h2.200" stroke="#4d525c" stroke-width=".5" stroke-linecap="round"/><path d="M66.900 20.500h1.300l.2 2.400h-1.500Z" fill="#ffd97a" stroke="#8a6a3a" stroke-width=".25"/>`+
      `<rect x="46" y="8" width="6.600" height="9.400" rx=".4" fill="#fffaf0" stroke="#8a6a3a" stroke-width=".25"/><g font-size="1" font-weight="700" fill="#3a1d12"><text x="46.600" y="9.900" fill="#a3262a" font-weight="900">AU CHOIX</text><text x="46.600" y="11.600">sucre</text><text x="46.600" y="13.100">coco</text><text x="46.600" y="14.600">goyavier</text><text x="46.600" y="16.100">chocolat</text></g></g>`+
      `<rect x="6" y="10" width="38" height="11" fill="#3a2a24"/><g class="dt"><path d="M27 15h15" stroke="#6a5040" stroke-width=".4"/><path d="M29 14.800v-1.700M31.500 14.800v-1.500M34 14.800v-1.800M36.500 14.800v-1.500M39 14.800v-1.700" stroke="#7a5a48" stroke-width="1.100"/></g>`+
      /* (Gwenael, 23/12) le crêpier : de temps en temps, il fait sauter une crêpe */
      `<path d="M14 21Q14 15.6 17.4 15.4Q20.8 15.6 20.8 21Z" fill="#fff" stroke="#3a1d12" stroke-width=".4"/>${crane(17.400,14,.86)}<path d="M20 17.4L25 18.8M14.900 17.400L12.800 19.600" stroke="${PEAU_G}" stroke-width="1.2" stroke-linecap="round"/><path d="M24.6 19.6h9.4" stroke="#8b8f96" stroke-width="1.6" stroke-linecap="round"/><g class="anim mt-scene" style="animation-name:mt-crepe"><ellipse cx="29.6" cy="18.2" rx="4" ry=".9" fill="#f0c26a" stroke="#a8702a" stroke-width=".4"/></g>`+
      `<path d="M6 8.4h38v4H6Z" fill="#ffd23a"/><text x="25" y="11.8" text-anchor="middle" font-size="3.6" font-weight="900" letter-spacing=".9" fill="#a3262a">CRÊPES</text>`+
      `<path d="M0 4L4-4H46L50 4Z" fill="#e0324b"/><path d="M10-4h4.600L12.800 4H7.200ZM19-4h4.300L22.800 4H18ZM27.700-4H32L33 4H28.200ZM36.400-4H41L43.800 4H38.200Z" fill="#fff"/><path d="M0 4L4-4H46L50 4Z" fill="none" stroke="#3a1d12" stroke-width="1" stroke-linejoin="round"/>`+
      `<rect x="4" y="20" width="42" height="3" fill="#cfae6c"/><circle cx="14" cy="29" r="4" fill="#211a1a"/><circle cx="14" cy="29" r="1.6" fill="#bbb"/><circle cx="58" cy="29" r="4" fill="#211a1a"/><circle cx="58" cy="29" r="1.6" fill="#bbb"/><g class="dt"><g class="dt">${[14,58].map(x=>`<path d="M${x-.8} 28.200h.01M${x+.8} 28.200h.01M${x-.8} 29.800h.01M${x+.8} 29.800h.01M${x} 29h.01" stroke="#55585e" stroke-width=".45" stroke-linecap="round"/><circle cx="${x}" cy="29" r="3.200" fill="none" stroke="#4a4444" stroke-width=".3"/>`).join('')}</g></g></g>`;
    for(let x=-716,k=0;x<1120;x+=136,k++){
      const y=n((k%2?706:698)+(q()-.5)*8),dx=n(x+(q()-.5)*24);
      caches.push(k===8?[318,388]:k%3===2?[dx,dx+60]:k%5===4?[dx-52,dx+64]:[dx-36,dx+36]);
      if(k===8)devant+=camion(318,y);
      else if(k%3===2)devant+=parasol(dx+30,y+10,k);
      else if(k%5===4)devant+=barnum(dx-20,y,k,.86)+barnum(dx+32,y,k+3,.86);   /* un barnum double */
      else devant+=barnum(dx,y,k,n(.9+q()*.16));
      /* deux ou trois passants devant chaque étal, hors du sentier et du médaillon */
      for(let m=0,nb=2+Math.floor(q()*2);m<nb;m++){const px=x+q()*120;if(px>40&&px<300)continue;const py=742+q()*9;foule.push([py,passant(px,py,prof(py)*(.96+q()*.08))]);}
    }
    /* (Gwenael, 23/12 : « un peu plus de monde au marché, un peu d'animation ») des clients devant le
       rang du fond, d'autres devant ; trois groupes se promènent ; deux musiciens de maloya, l'un
       secoue son kayamb, l'autre joue du roulèr, assis dessus */
    let clients='';
    for(let x=-770;x<1160;x+=34+q()*46){const py=690+q()*7,p=passant(x,py,prof(py)*(.96+q()*.08));
      if((x<104||x>216)&&!caches.some(([a,b])=>x>a-6&&x<b+6))clients+=p;}   /* jamais à demi caché derrière un toit */
    for(const x of [58,192]){const py=741+q()*7;foule.push([py,passant(x,py,prof(py))]);}
    gens+=foule.sort((a,b)=>a[0]-b[0]).map(f=>f[1]).join('');          /* le plus proche passe devant */
    const maloya=(x,y,cl='')=>`<g transform="translate(${x} ${y})"><path d="M-7-.6Q-8.6-4-7-7.4H5Q6.6-4 5-.6Z" fill="#a8632e" stroke="#3a1d12" stroke-width=".8" stroke-linejoin="round"/><path d="M-6.6-6.6Q-8-4-6.6-1.4" fill="none" stroke="#f0e3cd" stroke-width="1.6"/>`+
      `<path d="M-2.6-7.4V-14.6Q0-16 2.6-14.6V-7.4Z" fill="#ffffff" stroke="#3a1d12" stroke-width=".5"/><path d="M-1.6-7.2L-3.6-.4M1.8-7.2L3.4-.4" stroke="#c9423e" stroke-width="2" stroke-linecap="round"/><path d="M-2-13L-5.4-8M2-13L-3-7.6" stroke="#5e3a24" stroke-width="1.3" stroke-linecap="round"/><circle cy="-17.4" r="2.4" fill="#5e3a24"/><g class="dt"><path d="M-4.600-7V-1M-2.600-7.200V-.8M4.800-7Q6-4 4.800-1" fill="none" stroke="#7a4218" stroke-width=".3"/><path d="M-6.300-6.200h.01M-6.900-4.800h.01M-7-3.300h.01M-6.400-1.900h.01" stroke="#6a4a22" stroke-width=".5" stroke-linecap="round"/><path d="M-1-14.900L0-13.400L1-14.900M0-13.400V-8" fill="none" stroke="#8a7a6a" stroke-width=".22"/><path d="M-4.300 .3h1.500M2.700 .3h1.500" stroke="#5e3a24" stroke-width=".9" stroke-linecap="round"/></g><path d="M-3.8-18.2h7.6l-1.6-.8q-2.2-2.8-4.4 0Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/>`+
      `<g transform="translate(17 0)"><path d="M-1.6 0V-5M1.6 0V-5" stroke="#f0e3cd" stroke-width="1.8" stroke-linecap="round"/><path d="M-1.8-13H1.8L3.8-3.6H-3.8Z" fill="#e0324b" stroke="#3a1d12" stroke-width=".5" stroke-linejoin="round"/><path d="M-3.6-4.6H3.6" stroke="#ffd23a" stroke-width="1"/><path d="M-2.800 .5a1 .8 0 0 1 2 0ZM.8 .5a1 .8 0 0 1 2 0Z" fill="#8a5a3a"/><circle cy="-15.4" r="2.4" fill="#8a5a3a"/><path d="M-2.4-15.6a2.4 2.4 0 0 1 4.8 0Z" fill="#2a1a16"/>`+
      `<g${an('mt-kayamb',3.2,0,'',cl)}><path d="M-1.600-12.400L-4.800-11.600L-5.400-9.400M1.600-12.400L4.800-11.600L5.400-9.400" fill="none" stroke="#8a5a3a" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round"/><rect x="-5.6" y="-11.4" width="11.2" height="4.4" rx=".6" fill="#e2c078" stroke="#6a4a22" stroke-width=".7"/><path d="M-3.6-11V-7.4M-1.2-11V-7.4M1.2-11V-7.4M3.6-11V-7.4" stroke="#a8803e" stroke-width=".7"/><g class="dt"><path d="M-4.800-11V-7.400M-2.400-11V-7.400M0-11V-7.400M2.400-11V-7.400M4.800-11V-7.400" stroke="#b89048" stroke-width=".25"/><path d="M-5.200-10.300H5.200M-5.200-8.100H5.200" stroke="#6a4a22" stroke-width=".25"/></g><path d="M-5.4-9.4h.1M5.4-9.4h.1" stroke="#8a5a3a" stroke-width="2" stroke-linecap="round"/></g></g></g>`;
    gens+=maloya(158,746);                       /* un seul groupe de maloya : à gauche une tresseuse de vacoa, à droite un accordéoniste */
    gens+=`<g transform="translate(-140 747)" stroke-linejoin="round"><path d="M-20 1.500L-16-1.500H22L18 1.500Z" fill="#b8423a" stroke="#3a1d12" stroke-width=".5"/><path d="M-17 .8H17" stroke="#ffd23a" stroke-width=".6" stroke-dasharray="2 1.400"/><path d="M9.400 .4l-1-7h9.200l-1 7Z" fill="#cfae6c" stroke="#8a6a3a" stroke-width=".5"/><path d="M8.800-4.200h8.400" stroke="#e0324b" stroke-width="1"/><path d="M10.600-6.600q2.400-4 4.800 0" fill="none" stroke="#8a6a3a" stroke-width=".7"/><path d="M-17 .2Q-12-1.800-7 .2Q-12 1.800-17 .2ZM-14.400-.6Q-14-3.600-12-3.600T-9.600-.6Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".5"/><path class="dt" d="M10-1.800h6.200M9.700-3h6.800M11 .2l-.6-6.600M13 .2v-6.800M15 .2l.6-6.600" stroke="#9a783c" stroke-width=".25"/><path d="M-3.400 0V-3.600H3V0" fill="none" stroke="#7a4a2a" stroke-width="1.300"/><path d="M0-4L5-3.600L5.600 0" fill="none" stroke="#2fb3b0" stroke-width="3" stroke-linecap="round"/><path d="M-2.600-3.600Q-3-10.800 0-11Q3-10.800 2.600-3.600Z" fill="#fff" stroke="#3a1d12" stroke-width=".5"/><circle cy="-13.400" r="2.400" fill="#8a5a3a"/><path d="M-4.600-14h9.200l-2-1q-2.600-3.200-5.200 0Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/><path d="M3.600-6.400h5l-.7 3.200h-3.600Z" fill="#cfae6c" stroke="#8a6a3a" stroke-width=".5"/><path d="M4-6.400L2.800-9.600M6-6.400L6.400-10M8-6.400L9.800-9" stroke="#cfae6c" stroke-width=".5" stroke-linecap="round"/><g${an('mt-tresse',3.600,0,'',' aile')}><path d="M2-9.400L5.400-7.200" stroke="#8a5a3a" stroke-width="1.200" stroke-linecap="round"/></g><path d="M-2-9.200L1-6.600L4-6" fill="none" stroke="#8a5a3a" stroke-width="1.200" stroke-linecap="round"/></g>`;
    gens+=`<g transform="translate(500 747)" stroke-linecap="round" stroke-linejoin="round"><path d="M-1.600-5V0M1.600-5V0" stroke="#2f2a3a" stroke-width="1.800"/><rect x="-2.900" y="-12.800" width="5.800" height="8.400" rx="1.800" fill="#ff8a2a" stroke="#3a1d12" stroke-width=".5"/><circle cy="-15.200" r="2.400" fill="#c98d5e"/><path d="M-4.200-15.800h8.400l-1.800-.9q-2.400-3-4.800 0Z" fill="#fff" stroke="#8a6a3a" stroke-width=".4"/><path d="M-3.400-11.200h2.200v5h-2.200Z" fill="#c2262e" stroke="#3a1d12" stroke-width=".5"/><g transform="translate(-1.200 -8.700)"><g${an('mt-soufflet',2.800,0,'',' aile')}><path d="M0-2.400L1.200-2L2.400-2.400L3.600-2L4.800-2.400V2.400L3.600 2L2.400 2.400L1.200 2L0 2.400Z" fill="#f4ead2" stroke="#3a1d12" stroke-width=".4"/><path d="M4.800-2.500H7V2.500H4.800Z" fill="#c2262e" stroke="#3a1d12" stroke-width=".5"/></g></g><path d="M-2.400-11.400L-4-8.600M2.500-11.400L4.600-9" stroke="#c98d5e" stroke-width="1.200"/><path d="M7.600 0Q12-1.800 16.400 0Q12 1.800 7.600 0Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/><ellipse cx="12" cy="-.2" rx="2.200" ry=".8" fill="#6a4a22"/><path d="M11.400-.3h.01M12.600-.1h.01" stroke="#ffd23a" stroke-width=".7"/></g>`;
    /* LE PETIT FILM DU MARCHÉ (Gwenael, 23/12/2026 : « des vraies animations qui durent 2 minutes, puis ça
       revient au début… des gens qui viennent danser, des crêpes, des vendeurs de glace »). Les scènes se
       suivent sans se chevaucher : le glacier et son triporteur (0-58 s), les danseurs de maloya (52-99 s),
       un kitesurf dans la baie (92-116 s) ; mouvements : soley.css, bloc « films ». */
    const sc=(nom,cl='')=>`class="anim mt-scene${cl}" style="animation-name:mt-${nom}"`;
    const roue=(x,r)=>`<circle cx="${x}" cy="${-r}" r="${r}" fill="none" stroke="#2b2230" stroke-width="1.1"/><path d="M${x-r} ${-r}h${2*r}M${x} ${-2*r}v${2*r}" stroke="#8b8f96" stroke-width=".5"/>`;
    gens+=`<g transform="translate(0 751)"><g ${sc('glacier')} opacity="0">${roue(-13,4)}${roue(12,4)}<path d="M-13-4L-9-8.600L-4.400-3.400H-13M-9-8.600L3-7M-4.400-3.400L3-7" fill="none" stroke="#2f7fd0" stroke-width="1.1" stroke-linejoin="round"/><path d="M-9-8.400V-10.600" stroke="#4d525c" stroke-width=".9"/><path d="M-12.200-11.300H-6.600Q-7-9.900-9-9.900T-12.200-11.300Z" fill="#3a2a24"/><path d="M1.400-13.600L-1.400-14.900" stroke="#4d525c" stroke-width="1" stroke-linecap="round"/>`+
      `<path d="M-9-11.4L-5.400-8L-4.8-3.400" fill="none" stroke="#3d4a63" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M-6-2.400h3.400" stroke="#3a2a24" stroke-width="1.300" stroke-linecap="round"/><path d="M-12-20Q-9-21.4-6.4-20L-7-11H-11.4Z" fill="#fff" stroke="#3a1d12" stroke-width=".5"/><path d="M-7-18L-1-14.6" stroke="#8a5a3a" stroke-width="1.3" stroke-linecap="round"/><circle cx="-9" cy="-22.6" r="2.4" fill="#8a5a3a"/><path d="M-11.6-23.2h6.4l-1-1.6h-4.4Z" fill="#fff" stroke="#7a7a80" stroke-width=".4"/>`+
      `<path d="M10-15V-33" stroke="#4d525c" stroke-width="1.1"/><path d="M-3-31Q10-43 23-31Q19.600-29 16.500-31Q13.200-29 10-31Q6.800-29 3.500-31Q.4-29-3-31Z" fill="#ff7ab0" stroke="#3a1d12" stroke-width=".7" stroke-linejoin="round"/><path d="M3.500-31Q5-38 10-37.600Q15-38 16.500-31Q13.200-29 10-31Q6.800-29 3.500-31Z" fill="#fff"/>`+
      `<rect x="1" y="-15.600" width="20" height="11" rx="1.600" fill="#fff7ea" stroke="#3a1d12" stroke-width=".8"/><path d="M1-6.600h20" stroke="#5ab4e0" stroke-width="2"/><text x="11" y="-9.800" text-anchor="middle" font-size="3.400" font-weight="900" letter-spacing=".3" fill="#c2306a">GLACES</text><path d="M5-15.600l1.400 -1.8 1.400 1.8ZM14-15.600l1.400-1.800 1.400 1.800Z" fill="#dc9a3e"/><circle cx="6.400" cy="-18.200" r="1.500" fill="#ff8ab4"/><circle cx="15.400" cy="-18.200" r="1.500" fill="#8fd08a"/></g></g>`;
    gens+=[['#39a85a','#c98d5e'],['#ff8a2a','#5e3a24']].map(([c,p],i)=>`<g transform="translate(0 ${751-i})"><g ${sc('gamin'+i)} opacity="0"><g ${sc('gamin'+i+'r')}><g transform="scale(.7)">${jambes('#2f2a3a',1.7,1.1,i*.3,'',['gamin'+i,120])}<rect x="-2.600" y="-12.600" width="5.200" height="8.200" rx="1.800" fill="${c}" stroke="#3a1d12" stroke-width=".5"/><use href="#mt-chemise${(c.charCodeAt(2)+c.charCodeAt(3))%7}"/><circle cy="-15" r="2.700" fill="${p}"/><path d="M-2.700-15.400a2.700 2.700 0 0 1 5.400 0Z" fill="#2a1a16"/><path d="M1.800-9.600L5.400-11.400M-2.500-11L-4.200-8.600L-3.800-6.200" fill="none" stroke="${p}" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round"/><g ${sc('cornet'+i)} opacity="0"><path d="M4.200-13L6-8.600L7.600-13Z" fill="#dc9a3e"/><circle cx="5.900" cy="-14.400" r="2" fill="${i?'#ff8ab4':'#fff3c8'}" stroke="#a8702a" stroke-width=".3"/></g></g></g></g></g>`).join('');
    /* les danseurs de maloya : grandes jupes tenues à deux mains, qui tournent ; un danseur en chemise claire */
    gens+=[['#e0324b','#ffd23a','#8a5a3a'],['#2f7fd0','#ffffff','#5e3a24'],['#ff8a2a','#ffffff','#c98d5e']].map(([c,b,p],i)=>`<g transform="translate(0 ${750+i%2*1.6})"><g ${sc('danseur'+i)} opacity="0">`+(i===1?
        `<path d="M-1.200-6L-3.400 0M1.200-6L3 0" stroke="#f0e3cd" stroke-width="2.200" stroke-linecap="round"${an('mt-danse',3.2,.8)}/><path d="M-2.800-13.400H2.800L2.400-5.400H-2.400Z" fill="${b}" stroke="#3a1d12" stroke-width=".5"/><path d="M-2.400-12.600L-5.200-10.200L-4.400-7.200M2.400-12.600L5.400-10.600L4.200-7.400" fill="none" stroke-linejoin="round" stroke="${p}" stroke-width="1.300" stroke-linecap="round"/><path d="M-2.400-6.200h4.800" stroke="#e0324b" stroke-width="1.200"/>`:
        `<path d="M-1.600 0V-3M1.600 0V-3" stroke="${p}" stroke-width="1.300" stroke-linecap="round"/><g${an('mt-danse',3.2,i*.8)}><path d="M-1.800-8.600H1.800Q3-4 7.600-2.600Q4-.4 0-1.200Q-4-.4-7.600-2.600Q-3-4-1.800-8.600Z" fill="${c}" stroke="#3a1d12" stroke-width=".5" stroke-linejoin="round"/><path d="M-6.200-2.800Q0-.6 6.200-2.800" fill="none" stroke="${b}" stroke-width=".9"/><path d="M-2.400-5.400h.1M1.800-4.600h.1M-.2-3.400h.1" stroke="#fff" stroke-width="1.200" stroke-linecap="round"/></g><path d="M-2-13.400H2L1.800-8.200H-1.800Z" fill="#fff" stroke="#3a1d12" stroke-width=".5"/><path d="M-1.900-12.800L-4.800-8.600L-5-5M1.900-12.800L4.800-8.600L5-5" fill="none" stroke="${p}" stroke-width="1.200" stroke-linecap="round" stroke-linejoin="round"/>`)+
        `<circle cy="-15.800" r="2.400" fill="${p}"/>`+(i===1?`<path d="M-4-16.600h8l-1.700-.9q-2.300-2.800-4.600 0Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/>`:`<path d="M-2.500-16a2.500 2.500 0 0 1 5 0Z" fill="${c}"/>`)+`</g></g>`).join('');
    /* les gens du marché sont les habitants du décor : toujours là (Gwenael : « tu allais enlever les
       gens ? »). Seul le second groupe de promeneurs passe de temps en temps. */
    const promeneurs=marcheurs([[0,1,'#2f7fd0','#8a5a3a','s'],[-11,.98,'#ffd23a','#c98d5e','r'],[-20,.62,'#ffffff','#8a5a3a','b']],-70,749,'mt-promene',44,0)+
      marcheurs([[0,1,'#ff8a2a','#f2c9a0','s'],[-11,1,'#7a4ab8','#c98d5e','r']],-560,748,'mt-promene',44,20,1,' aile')+
      evt('promenade2',52,marcheurs([[0,1.04,'#ec5f9e','#5e3a24','r'],[-12,1.06,'#39a85a','#e0aa7a']],470,747,'mt-promene2',52,0,-1)+
      marcheurs([[0,1,'#e0324b','#c98d5e','r'],[-11,.62,'#2f7fd0','#c98d5e','b']],1010,748,'mt-promene2',52,0,-1,' aile'),' cache');
    /* (Gwenael, 23/12/2026 au soir : « le marché, tu peux faire un peu plus animé ») d'après les marchés de Saint-Pierre
       et de Saint-Paul : du monde dans l'allée entre les deux rangs, des samoussas qui fument, un vendeur de ballons */
    const allee=marcheurs([[0,.74,'#39a85a','#c98d5e','s'],[-9,.46,'#ff8a2a','#c98d5e']],-60,699,'mt-allee',58,8)+marcheurs([[0,.74,'#e0324b','#5e3a24','r'],[-9,.75,'#ffffff','#8a5a3a','s']],470,701,'mt-allee2',66,30,-1);
    let fumets='';for(const [x,y,r] of [[250,672,0],[262,671,1.7],[327,706,.8]])fumets+=`<circle cx="${x}" cy="${y}" r="3" fill="#fff" opacity="0"${an('mt-fumet',3.4,r)}/>`;
    const ballons=`<g transform="translate(16 748)"><path d="M-1.800 0V-5M1.800 0V-5" stroke="#2f2a3a" stroke-width="1.700" stroke-linecap="round"/><rect x="-2.800" y="-12.600" width="5.600" height="8" rx="1.800" fill="#fff" stroke="#3a1d12" stroke-width=".5"/><path d="M2.400-11.600L4.600-9.600L5-12.400M-2.500-11.400L-4.300-8.800L-3.900-6.200" fill="none" stroke="#8a5a3a" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round"/><use href="#mt-chemise0"/><path d="M-2.700 .5a.8.700 0 0 1 1.600 0ZM1.100 .5a.8.700 0 0 1 1.600 0Z" class="dt" fill="#8a5a3a"/><use href="#mt-savates"/><circle cy="-15" r="2.400" fill="#8a5a3a"/><path d="M-4.400-15.600h8.800l-1.900-1q-2.500-3.200-5 0Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/><g transform="translate(5 -12.400)"><g${an('mt-ballons',5.4,0)}><path d="M0 0L-5-15M0 0L0-18M0 0L5-15M0 0L-1.500-11M0 0L8-10" stroke="#fff" stroke-width=".4"/><g stroke="#3a1d12" stroke-width=".4"><ellipse cx="-5" cy="-18" rx="3" ry="3.600" fill="#ff4d5e"/><ellipse cx="8.400" cy="-13" rx="3" ry="3.600" fill="#8fd35e"/><ellipse cx="5" cy="-18.600" rx="3" ry="3.600" fill="#ffd23a"/><ellipse cx="0" cy="-22" rx="3" ry="3.600" fill="#2fb3e0"/><ellipse cx="-1" cy="-14.400" rx="3" ry="3.600" fill="#ec5f9e"/></g><g class="dt"><path d="M-6.700-18.500Q-6.500-20-5.500-20.500M6.700-13.500Q6.900-15 7.900-15.500M3.300-19.100Q3.500-20.600 4.500-21.100M-1.700-22.500Q-1.500-24-.5-24.500M-2.700-14.900Q-2.500-16.400-1.500-16.900" fill="none" stroke="#fff" stroke-width=".5" stroke-linecap="round" opacity=".75"/></g></g></g></g>`;
    /* (Gwenael : « fais attention à la profondeur », « dans le fond, t'as pas grand monde ») au fond, le long des cocotiers :
       des promeneurs, des enfants, à l'échelle du lointain (`prof`) */
    /* à trouver, en zoomant : une petite peinture sur le mur du front de mer (Gwenael, 24/12/2026, qui a demandé et reçu l'accord de
       l'artiste pour les personnages : « une scène comique… il fait un rectangle et il peint par-dessus »). La scène est à nous :
       deux compères font griller leurs saucisses sur le soleil, qui n'est pas content. Dessin en 160 × 74. */
    const fresque=`<g transform="translate(${MUR-8} 648.300) scale(.1)"><path d="M0 .8L160 0L159.400 74H.6Z" fill="#f6ecd2"/><g stroke="#1a1420" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"><g fill="#ff8a1f" stroke-width="1.500"><path transform="translate(80 66) rotate(-76)" d="M-3-29.500L0-39L3-29.500Z"/><path transform="translate(80 66) rotate(-50)" d="M-3-29.500L0-39L3-29.500Z"/><path transform="translate(80 66) rotate(50)" d="M-3-29.500L0-39L3-29.500Z"/><path transform="translate(80 66) rotate(76)" d="M-3-29.500L0-39L3-29.500Z"/></g><path d="M53.500 72.500A26.500 26.500 0 1 1 106.500 72.500Z" fill="#ffd21f"/><circle cx="71" cy="55" r="5.600" fill="#fff"/><circle cx="87" cy="55" r="5.600" fill="#fff"/><circle cx="72" cy="51.800" r="1.700" fill="#1a1420"/><circle cx="88" cy="51.800" r="1.700" fill="#1a1420"/><path d="M64.500 46.500L74 49M95.500 46.500L84.500 49" stroke-width="2.200"/><path d="M71 67.500Q73.500 64 76 67T81 67T86 67T90 66.500" fill="none"/><path d="M33 34L50.500 34.600L51 40.600L33 42Z" fill="#e0972a"/><path d="M37 47L104 17" stroke-width="3.400"/><path d="M37 47L104 17" stroke="#c98d4a" stroke-width="1.200"/><g fill="#c8372d"><rect x="-8" y="-4.200" width="16" height="8.400" rx="4.200" transform="translate(62 35.800) rotate(66)"/><rect x="-8" y="-4.200" width="16" height="8.400" rx="4.200" transform="translate(77 29) rotate(66)"/><rect x="-8" y="-4.200" width="16" height="8.400" rx="4.200" transform="translate(92 22.300) rotate(66)"/></g><path d="M60 32l3.500-1.500M61.500 37l3.500-1.500M75 25.500l3.500-1.500M76.500 30.500l3.500-1.500M90 19l3.500-1.500M91.500 24l3.500-1.500" stroke-width="1.200"/><g fill="#fff" stroke-width="1.500"><path transform="translate(70 10.5) scale(0.8)" d="M-6 3a3.500 3.500 0 0 1-1-6.500a4 4 0 0 1 6-3a4.200 4.200 0 0 1 7 2a3.600 3.600 0 0 1 1 7a4 4 0 0 1-6 1.500a4 4 0 0 1-7-1Z"/><path transform="translate(85 7) scale(0.55)" d="M-6 3a3.500 3.500 0 0 1-1-6.500a4 4 0 0 1 6-3a4.200 4.200 0 0 1 7 2a3.600 3.600 0 0 1 1 7a4 4 0 0 1-6 1.500a4 4 0 0 1-7-1Z"/></g><g fill="#e0972a" stroke-width="1.800"><path d="M19.500 32C14 36.500 10.200 43.500 10.200 50.500C10.200 58 13.200 63 14 70.800L20.300 71.500C20.800 67.500 22.500 64 24.700 61.500C26.200 64.500 27.200 68 27.500 71.500L33.900 70.800C34.300 64 38.600 58.500 38.600 50.500C38.600 48.500 38.400 46.500 37.800 44.500L31 32Z"/><path d="M28 38L45 39L44.400 45.600Q37 46 30 48.500"/><path d="M24.700 61.500Q25 57 29 54.800" fill="none"/><ellipse cx="25" cy="21.5" rx="11.800" ry="14.200" transform="rotate(10 25 21.5)"/></g><g fill="#e0972a" stroke-width="1.800"><path d="M127 30C121 34.500 118.200 41 119.500 47C118.200 51.500 115 55 111 58.300L115.200 64.300C121 63.800 126.500 62 131.200 59.300C135.500 62.300 140 64.800 145 66.300L149.200 60.500C145.800 57 144.300 52 144.200 47.500C145.200 41 142 34.500 136.500 30Z"/><path d="M125.500 44Q117 42 108.800 37L111.500 30.600Q118 33 127 32"/><path d="M138.500 33.500Q145 30 148.300 23L154.300 26.800Q151 38 141.500 43.500"/><path d="M131.200 59.300Q131.300 55.500 135 53.300" fill="none"/><ellipse cx="131.5" cy="19.5" rx="11.800" ry="14.200" transform="rotate(-8 131.5 19.5)"/></g><ellipse cx="110" cy="31.500" rx="3" ry="10" transform="rotate(72 110 31.500)" fill="#fff"/><path d="M151.300 29.500L154 15M150.500 7.500L150.300 12Q150.500 15 154 15.300Q157.500 15.200 158 12.500L158.200 8M154.200 15V7.500" fill="none" stroke-width="1.800"/><g stroke-width="1.600" fill="none"><path d="M126 72.300h7M138 72.300h9M153.500 47l2.500-2.500M156.500 50l2-1M5.500 17.500l3.500 1.200M5 23h3.500M118.500 12l-3-2.500M145 11.500l2-3.500"/></g></g><path d="M61 56.500Q65 62 61.500 64.500Q57.500 63.500 61 56.500Z" fill="#7fd4f5" stroke="#1a1420" stroke-width="1.200"/><path d="M76 43q-2.500-2 0-4M87.500 43q-2.500-2.500 0-4.500t0-4M98 45q-2.500-2.500 0-4.500t0-4" fill="none" stroke="#f0641e" stroke-width="2" stroke-linecap="round"/></g>`;
    let loin=fresque,dame=false;{const q3=tirage(5117);for(let x=-780;x<1180;x+=17+q3()*30){const y=657.500+q3()*5,p=passant(x,y,prof(y)),p2=q3()<.35?passant(x+5,y+.6,prof(y)*(q3()<.5?.62:1)):'';if(x<MUR&&x>MUR-17&&!dame){dame=true;   /* (Gwenael, 24/12/2026 : « elle marche ou elle reste immobile ? ») elle se promène tranquillement, passe devant la peinture sans s'y arrêter : c'est un détail à trouver, rien ne doit le montrer */
        loin+=`<g${an('mt-dame',60,0)}>${p.replace(/<path d="M-1\.8 0V-5M1\.8[^>]*>/,jambes('#3a2a24',1.7,1.2,0,'',['dame',60])).replace(/<path d="M-2.700 .5a[^>]*><use href="#mt-savates".>/,'')}</g>`;continue;}
      const libre=x=>(x<MUR-10||x>MUR+10)&&!toits.some(([a,b])=>x>a-1.500&&x<b+1.500);
      if(libre(x))loin+=p;if(libre(x+5))loin+=p2;}}
    loin+=marcheurs([[0,.5,'#e0324b','#8a5a3a','r'],[-6,.5,'#2f7fd0','#c98d5e','s'],[-12,.3,'#ffd23a','#c98d5e','b']],-60,664.500,'mt-loin',90,34)+marcheurs([[0,.51,'#ffffff','#e9b58c'],[-7,.5,'#39a85a','#5e3a24','r']],470,666,'mt-loin2',104,60,-1);
    /* rares et drôles : le vent emporte un chapeau, son propriétaire court après ; un chien file avec un chapelet de saucisses */
    const coursier=(c,p)=>`${jambes('#2f2a3a',1.7,.7,0,'',['coureur',26])}<path d="M-2.400-12.600H3L2.200-4.600H-2.400Z" fill="${c}" stroke="#3a1d12" stroke-width=".5"/><path d="M2-11.600L3.600-8.600L6-9.400M1-11L-1.600-8.800L-3.600-9.600" fill="none" stroke-linejoin="round" stroke="${p}" stroke-width="1.200" stroke-linecap="round"/><circle cx=".6" cy="-15" r="2.400" fill="${p}"/><path d="M-1.900-15.200a2.500 2.500 0 0 1 5 0Z" fill="#2a1a16"/>`;
    const drole=evt('chapeau',26,`<g transform="translate(0 752)"><g${an('mt-coureur',26,0)} opacity="0">${coursier('#5ab4e0','#e9b58c')}</g><g${an('mt-chapeau',26,0)} opacity="0"><path d="M-5 .6Q0-1 5 .6L2.400-.2Q2-3.600 0-3.600T-2.400-.2Z" fill="#fff3c8" stroke="#8a6a3a" stroke-width=".5" stroke-linejoin="round"/><path d="M-2.400-.6h4.800" stroke="#e0324b" stroke-width=".8"/></g></g>`,' cache')+
      evt('chien',18,`<g transform="translate(0 752)"><g${an('mt-chien',18,0)} opacity="0"><g${an('mt-trotte',.5,0)}><path d="M-4.600-2.600L-6.400 0M-3.600-2.600L-2.400 0M2.600-2.600L1.400 0M3.400-2.600L5 0" stroke="#7a4a2a" stroke-width="1.100" stroke-linecap="round"/><path d="M-5-5.600Q0-6.400 4-5.800L4.200-2.600Q0-2-4.800-2.400Z" fill="#b8783e" stroke="#3a1d12" stroke-width=".4"/><path d="M-5-5.400Q-8-7-8-9.400" fill="none" stroke="#b8783e" stroke-width="1.300" stroke-linecap="round"/><path d="M3.400-6L5-9L8-7.600L9.400-6.200L6.800-5L4.400-4.400Z" fill="#b8783e" stroke="#3a1d12" stroke-width=".4"/><path d="M5-9L3.600-6.200L5.400-7Z" fill="#7a4a2a"/><circle cx="6.600" cy="-7.200" r=".4" fill="#2b2230"/><path d="M8.600-5.600Q9.600-2.400 6.600-1.600M6.400-1.600Q3-1 1.600-1.400M8.800-5.600Q11.400-3 13-3.200" fill="none" stroke="#c23a2a" stroke-width="1.500" stroke-linecap="round" stroke-dasharray="2.600 1.600"/></g></g><g${an('mt-saucissier',18,0)} opacity="0">${coursier('#ffffff','#8a5a3a')}<path d="M-2-9.800H2.800L2-4H-2Z" fill="#e0324b"/></g></g>`,' cache');
    /* à trouver : un chat qui dort au pied de l'étal, à droite du chemin (Gwenael, 24/12/2026 : il était derrière le chemin) */
    /* à chercher : une souris qui passe derrière le dos du chat ; sur la plage, un crabe et une savate perdue (voir le lagon) */
    const souris='<g transform="translate(301 744)"><path d="M-3-.6q-2.500 .6-3.600-.8" fill="none" stroke="#c98d8d" stroke-width=".4" stroke-linecap="round"/><path d="M-3 0Q-3.200-2.600-.6-2.600Q1.400-2.400 2.800-.6Q2.600 0 1.800 0Z" fill="#8a8590" stroke="#3a3540" stroke-width=".35"/><circle cx=".4" cy="-2.600" r=".9" fill="#d8a8ac" stroke="#3a3540" stroke-width=".3"/><circle cx="1.600" cy="-1.200" r=".25" fill="#1b1512"/></g>';
    const chat=souris+`<g transform="translate(284 744)"><path d="M-4 0Q-4.600-3.400 0-3.600Q4.400-3.400 4 0Z" fill="#e08a3c" stroke="#3a1d12" stroke-width=".4"/><circle cx="-3.400" cy="-1.600" r="1.700" fill="#e08a3c" stroke="#3a1d12" stroke-width=".4"/><path d="M-4.800-2.800l.2-1.600 1 .9M-2.800-3.300l.9-1.100.3 1.500" fill="#e08a3c" stroke="#3a1d12" stroke-width=".4"/><path d="M4 0Q5.400-1.800 3-1.800M-1.500-3.300l.5 1.500M.5-3.500l.4 1.600" fill="none" stroke="#a85a1e" stroke-width=".6"/><g class="dt"><path d="M-4.400-1.900q.3.300.600 0M-3.100-1.900q.3.300.600 0M-3.700-1.300l.250.200.250-.200M-3.450-1.100v.2" fill="none" stroke="#3a1d12" stroke-width=".16" stroke-linecap="round"/><path d="M-4.200-1.200l-1.500-.2M-4.200-.9l-1.400.2M-2.700-1.200l1.400-.2M-2.700-.9l1.300.2" stroke="#fff6df" stroke-width=".12"/></g></g>`;
    /* le mur du front de mer : la fresque bleue du marché (comme la vraie, à Saint-Pierre) et des affiches collées */
    const affiche=(x,L,f,c,w,h=6.400)=>`<g transform="translate(${x} 648.700)"><path d="M${-w/2} 0H${w/2}V${h}H${-w/2}Z" fill="${f}" stroke="#1b1512" stroke-width=".25"/>${L.map((t,i)=>`<text y="${n((i+.82)*h/L.length)}" text-anchor="middle" font-size="${n(Math.min(h/L.length*.86,w*1.180/t.length))}" font-weight="900" fill="${i?c[1]||c[0]:c[0]}">${t}</text>`).join('')}</g>`;
    const murs=affiche(232,['KABAR','MALOYA'],'#ffd23a',['#8a1f1f','#1b1512'],13)+affiche(288,['MARCHÉ FORAIN','TOUS LES SAMEDIS'],'#1f7fb8',['#fff','#ffe07a'],27)+affiche(324,['BAL','20 DÉSANM'],'#e0324b',['#fff','#ffe07a'],13)+affiche(188,['GRAND RAID','EN OCTOBRE'],'#2f6f3a',['#fff','#ffe07a'],15)+
      affiche(-108,['FRUITS ET FLEURS','DE LA RÉUNION'],'#2f8f5b',['#fff','#ffe07a'],30)+affiche(-300,['MOUVMAN','DANSÉ'],'#7a4ab8',['#fff','#ffd23a'],14)+affiche(-468,['ÉCOLE','DE SURF'],'#2fb3b0',['#fff'],14)+affiche(470,['FÊTE DU','LETCHI'],'#c22c3a',['#fff','#ffd9a0'],14)+affiche(622,['SÉGA','MALOYA'],'#ff8a2a',['#3a1d12'],14)+affiche(788,['PÉTANQUE','DIMANCHE'],'#fff3d6',['#1f6f8f','#a3262a'],16);
    s+=murs+loin+fond+clients+allee+devant+chat+gens+ballons+promeneurs+fumets+drole;
    return s;
  };
  /* ===== LES SOLEILS : la mer de nuages au lever du jour, le grand soleil ===== */
  const dessinSoleils=()=>{
    const rnd=tirage(1324464639);
    let rayons='';
    for(let a=0;a<16;a++){const th=a*Math.PI/8;
      rayons+=`<line x1="${(Math.cos(th)*64).toFixed(1)}" y1="${(Math.sin(th)*64).toFixed(1)}" x2="${(Math.cos(th)*(a%2?76:84)).toFixed(1)}" y2="${(Math.sin(th)*(a%2?76:84)).toFixed(1)}"/>`;}
    /* (18/12/2026, relevé de la carte) le lever du soleil au Maïdo : il sort de la mer de nuages
       dans son propre ciel d'aube (son halo débordait sur les étals du marché), et au loin le
       sommet du Piton des Neiges dépasse des nuages, une seule fois, à droite (contre-avis Codex :
       le soleil n'est plus rogné en haut, il est plus petit et sort des nuages). */
    plusDefs+=`<linearGradient id="mt-aube" gradientUnits="userSpaceOnUse" x1="0" y1="744" x2="0" y2="830"><stop offset="0" stop-color="#f6b9a6"/><stop offset=".5" stop-color="#ffd0a8"/><stop offset="1" stop-color="#ffe3c4"/></linearGradient>`+
      `<clipPath id="mt-ciel-aube"><rect x="${X0}" y="746" width="${W}" height="200"/></clipPath>`;
    let ciel=`M${X0} 756`;   /* sous les pieds des gens du marché */
    for(let x=X0;x<X1;x+=40)ciel+=`q20 -7 40 0`;
    let pre=`<path d="${ciel}L${X1} 900L${X0} 900Z" fill="url(#mt-aube)" data-ciel=""/>`+
      /* le Piton des Neiges au loin : un long sommet presque plat, une épaule à gauche */
      [[0,1]].map(([dx,e])=>`<g transform="translate(${560+dx} 830) scale(${e})"><path d="M-170 0L-130-34L-104-48L-80-54L-58-58L-40-55L-26-46L-4-36L36-20L80 0Z" fill="#a98aa6"/><path d="M-80-54L-58-58L-40-55L-26-46L-44-42L-62-46Z" fill="#c9a8bc"/></g>`).join('');
    let s=pre+`<g clip-path="url(#mt-ciel-aube)"><g transform="translate(176 808) scale(.7)"><circle r="82" fill="url(#mt-aura)"/>
      <g stroke="#ffd36a" stroke-width="7" stroke-linecap="round" opacity=".85"><g${an('mt-tourne',60,0)}>${rayons}</g></g>
      <circle r="54" fill="url(#mt-astre)" stroke="#e8902c" stroke-width="3"/></g></g>`;
    let nuages=`M${X0} 980 L${X0} 800`;
    for(let x=X0;x<X1;x+=56){const h=(Math.abs(x+28-176)<90?6+rnd()*6:14+rnd()*26).toFixed(0);nuages+=` a28 ${h} 0 0 1 56 0`;}
    s+=`<path d="${nuages} L${X1} 1100L${X0} 1100Z" fill="url(#mt-nuages)" data-ciel=""/>`;
    let nuages2=`M${X0} 990 L${X0} 860`;
    for(let x=X0;x<X1;x+=78){const h=(16+rnd()*22).toFixed(0);nuages2+=` a39 ${h} 0 0 1 78 0`;}
    s+=`<path d="${nuages2} L${X1} 1100L${X0} 1100Z" fill="#f7d8cf" opacity=".9" data-ciel=""/>`;
/* de temps en temps : un ULM (l'autogire des tours de l'île) passe au-dessus de la mer de nuages.
       (Gwenael : le paille-en-queue, « on l'a déjà fait ») */
    /* à trouver : un nuage en forme de tortue, qui passe de temps en temps */
    s+=evt('nuage-tortue',48,`<g transform="translate(-60 776)"><g${an('mt-passe',48,0)}><g transform="scale(.62)" opacity=".85"><path d="M-17 4Q-18-4-11-7Q-7-13 0-12.400Q8-13 11-7Q15-5 15.600-1Q17-5.600 21.400-5.400Q25.600-4.600 25-.8Q23.600 2.600 18 2.600L15 4Q14 7.600 10 7.400Q7 7 7 4.600H-6Q-7 7.600-10.600 7.200Q-13.600 6.600-13.600 4.400Q-19 7-21.600 4.400Q-19 4.800-17 4Z" fill="#fff6f1"/><path d="M-11-2.400Q-6-6 0-5.600Q6-6 10.600-2.600M-4-10.800L-5-5.600M5-11L5.400-5.400" fill="none" stroke="#efc3bb" stroke-width="1.200" stroke-linecap="round"/><circle cx="21.600" cy="-2.400" r=".7" fill="#c98d84"/></g></g></g>`,' cache');
    /* DES NUAGES QU'ON DEVINE (Gwenael, 25/12/2026 : « dans les nuages, les formes bougent de temps en temps », puis, sur la première
       version, trop dessinée : « des nuages qui ressemblent un peu… on peut deviner »). Ni œil, ni bouche, ni contour : un tas de bourres floues qui
       s'étire lentement vers une baleine, un margouillat ou un paille-en-queue, puis se ramasse (60 s). Une bourre = [x, y, rayon] ;
       elles bougent par paquets de trois (peu d'animations), et le hasard est fixe (`tirage`). */
    plusDefs+=`<radialGradient id="mt-bourre"><stop offset="0" stop-color="#fffaf6"/><stop offset=".5" stop-color="#fffaf6" stop-opacity=".9"/><stop offset="1" stop-color="#fffaf6" stop-opacity="0"/></radialGradient>`+
      `<radialGradient id="mt-ombree"><stop offset="0" stop-color="#eec1b8" stop-opacity=".7"/><stop offset=".6" stop-color="#eec1b8" stop-opacity=".45"/><stop offset="1" stop-color="#eec1b8" stop-opacity="0"/></radialGradient>`;
    const DEVINE={
      baleine:[[-46,11,3.2],[-36,4,8],[-29,-2,11],[-17,-6,13],[-24,7,10],[-10,7,11],[-4,-9,13],[9,-5,12],[4,7,9],[21,0,10],[17,10,5],[31,2,8],[40,-1,5.5],[46,-7,5],[42,-14,3.6],[37,-17,2.6],[53,-12,4],[60,-14,2.8]],
      margouillat:[[44,-5,4],[37,-9,7],[29,-6,7],[20,-3,9],[23,7,4.5],[29,11,3.2],[9,0,9.5],[12,-10,4],[17,-14,2.8],[-3,1,9],[-10,10,4.5],[-17,13,3],[-14,-2,8],[-15,-11,4],[-24,-5,6.5],[-32,-10,5],[-37,-16,3.8],[-37,-23,2.8]],
      oiseau:[[17,-3,5],[10,-1,7.5],[1,2,8.5],[-3,-6,8],[-9,-13,7.5],[6,-9,6.5],[13,-16,5.5],[21,-20,4.2],[29,-20,2.9],[-17,-18,6],[-26,-20,4.5],[-34,-19,3.2],[-8,4,6],[-18,8,4.2],[-28,11,3.2],[-38,13,2.5],[-48,16,1.9]]};
    const nuageDevine=(nom,x,y)=>{const q=tirage(311),B=DEVINE[nom],P=[];for(let i=0;i<B.length;i+=3)P.push(B.slice(i,i+3));
      const e=(a,b,r,k,f,o)=>`<ellipse cx="${n(a)}" cy="${n(b)}" rx="${n(r*k*(r<4?1.7:1.1))}" ry="${n(r*k*(r<4?.8:1))}" fill="url(#mt-${f})"${o?` opacity="${o}"`:''}/>`;
      let ombres='',blancs='';for(const p of P){const L=[...p];for(const [a,b,r] of p)if(r>=4){const t=-2.9+q()*2.7;L.push([a+Math.cos(t)*r*.85,b+Math.sin(t)*r*.75,r*(.35+q()*.3)]);}
        const mx=p.reduce((t,v)=>t+v[0],0)/p.length,my=p.reduce((t,v)=>t+v[1],0)/p.length;
        const va=an('mt-nd',60,0,`;--dx:${n(-mx*.45)}px;--dy:${n(-my*.7)}px;transform-origin:${n(mx)}px ${n(my)}px`);
        ombres+=`<g${va}>${L.map(([a,b,r])=>e(a+.5,b+r*.28,r,1.25,'ombree',r<4?.5:0)).join('')}</g>`;
        blancs+=`<g${va}>${L.map(([a,b,r])=>e(a,b,r,1.25,'bourre',r<4?.6:0)).join('')}${L.filter(v=>v[2]>7).map(([a,b,r])=>e(a+r*.2,b+r*.75,r*.8,1,'ombree',.4)+e(a-r*.15,b-r*.1,r*.75,1,'bourre',.8)).join('')}</g>`;}
      return `<g transform="translate(${x} ${y})"><g${an('mt-nd-va',60,0)} opacity="0">${ombres}${blancs}</g></g>`;};
    for(const k in DEVINE)s+=evt('nuage-'+k,60,nuageDevine(k,112,876),' cache');
    s+=evt('ulm',30,`<g transform="translate(-60 806)"><g${an('mt-passe',30,0)}><g transform="scale(1.15)"><path d="M-11 0L-3-.6M-13-4L-11 1.600L-9 1.200L-10.400-4Z" fill="#e0324b" stroke="#3a1d12" stroke-width=".7" stroke-linejoin="round"/><path d="M-2.600-3L-1.600-13" stroke="#4d525c" stroke-width="1"/><path d="M-2.600-1Q-2.800-9.600 2.200-9.800Q8.200-9.400 9.200 .6Z" fill="#dff1f8"/><path d="M-.4 0Q-.6-4.200 1.800-4.200Q4.200-4.200 4 0Z" fill="#2f7fd0" stroke="#3a1d12" stroke-width=".4"/><path d="M6.800-.4L6.400-2.800" stroke="#4d525c" stroke-width=".6" stroke-linecap="round"/><path d="M3.200-3.400L4.400-1.900L6.300-2.600" fill="none" stroke="${PEAU_G}" stroke-width=".95" stroke-linecap="round" stroke-linejoin="round"/>${crane(1.900,-6.200,.72)}<path d="M-2.600-1Q-2.800-9.600 2.200-9.800Q8.200-9.400 9.200 .6Z" fill="#9fd3ea" opacity=".12"/><path d="M5.600-8.200Q7.400-6 8-2.800M4.600-7.600Q5.800-6.200 6.200-4.400" fill="none" stroke="#fff" stroke-width=".55" stroke-linecap="round" opacity=".85"/><path d="M-2.600-1Q-2.800-9.600 2.200-9.800Q8.200-9.400 9.200 .6" fill="none" stroke="#3a1d12" stroke-width=".7" stroke-linejoin="round"/><path d="M-4 3Q-5.600-1.600-2.600-1.700L9-.6Q9.800 .6 9.200 1.600Q8 3.600 4 3.600Z" fill="#ffd23a" stroke="#3a1d12" stroke-width=".7" stroke-linejoin="round"/>${ecrit(2.200,2.200,'974 YZ',1.500,'#3a1d12')}<ellipse cx="-1.600" cy="-13.200" rx="15" ry="1.100" fill="#7a8290" opacity=".5"/><path d="M-16-13.800L13-12.600" stroke="#4d525c" stroke-width=".8" stroke-linecap="round"/><ellipse cx="-5.600" cy="-.2" rx=".8" ry="4" fill="#7a8290" opacity=".6"/><path d="M-2 3.600L-3 5.800M4 3.600L5 5.800" stroke="#3a1d12" stroke-width=".8"/><circle cx="-3.200" cy="6.400" r="1.200" fill="#222"/><circle cx="5.200" cy="6.400" r="1.200" fill="#222"/></g></g></g>`,' cache');
    s+=`<g${an('mt-derive',46,20)}><path d="M192 850Q190 842 204 842Q208 833 224 836Q236 826 254 832Q270 822 290 829Q308 821 324 830Q342 825 354 834Q372 830 380 840Q408 838 410 850Q300 855 192 850Z" fill="#fff" opacity=".45"/></g>`;
    return s;
  };
  /* ===== LE VOLCAN : le Piton de la Fournaise, en éruption au crépuscule ===== */
  /* Gwenael (17/12/2026) : « le volcan, il pourrait couler aussi. Les roches… revoir ».
     D'après les photos des éruptions de la Fournaise : un grand bouclier sombre aux pentes
     rayées de vieilles coulées, un cratère rougeoyant d'où jaillit une fontaine, une rivière
     de lave qui dévale le flanc entre deux levées de croûte noire, se divise, s'étale au
     pied et fume en arrivant dans la végétation. Devant : le champ de lave (laves cordées,
     blocs de basalte, fissures encore rouges), des cônes de scories rouges (comme le
     Formica Leo) et les premières fougères qui repoussent sur la roche. */
  const dessinVolcan=()=>{
    const rnd=tirage(1405408323);
    plusDefs+=`<radialGradient id="mt-magma" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c8"/><stop offset=".5" stop-color="#ffc24a"/><stop offset="1" stop-color="#ff6a1f"/></radialGradient>`+
      `<radialGradient id="mt-rougeoie" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff7a2a" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a2a" stop-opacity="0"/></radialGradient>`+
      `<linearGradient id="mt-lave" gradientUnits="userSpaceOnUse" x1="0" y1="948" x2="0" y2="1116"><stop offset="0" stop-color="#fff3b0"/><stop offset=".18" stop-color="#ffb02e"/><stop offset=".6" stop-color="#ff6a1f"/><stop offset="1" stop-color="#d9412a"/></linearGradient>`+
      `<linearGradient id="mt-cone" gradientUnits="userSpaceOnUse" x1="0" y1="940" x2="0" y2="1120"><stop offset="0" stop-color="#5a3d44"/><stop offset="1" stop-color="#3a2a30"/></linearGradient>`+
      `<radialGradient id="mt-volute" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#5d4854" stop-opacity=".95"/><stop offset=".6" stop-color="#6f5a66" stop-opacity=".7"/><stop offset="1" stop-color="#8a7480" stop-opacity="0"/></radialGradient>`+
      `<g id="mt-bloc2"><path d="M-10 0L-8-7L-2-12L7-10L11-4L10 0Z" fill="#40313a"/><path d="M-8-7L-2-12L7-10L2-6Z" fill="#786470"/><path d="M7-10L11-4L10 0H3L2-6Z" fill="#211820"/><g class="dt" stroke-linecap="round"><path d="M-6-5h.01M-3-3h.01M-5-1.500h.01M0-2h.01M5-4h.01M8-2.500h.01M-1-8h.01" stroke="#9fb34a" stroke-width=".5"/><path d="M-4-5.500h.01M-1.500-4.500h.01M-7-2h.01M4-1.500h.01M7-6h.01M2-8.500h.01" stroke="#191218" stroke-width=".6"/></g></g>`+
      `<g id="mt-bloc"><path d="M-7 0L-6-6L-1-9L5-7L8 0Z" fill="#3a2c32"/><path d="M-6-6L-1-9L5-7L1-4Z" fill="#6b5560"/><path d="M5-7L8 0H2L1-4Z" fill="#231a1e"/><g class="dt" stroke-linecap="round"><path d="M-4.500-4h.01M-2-2h.01M-5-1.200h.01M4-3h.01M6-1h.01M-1-6.500h.01" stroke="#9fb34a" stroke-width=".45"/><path d="M-3-3.200h.01M-.5-1h.01M4.500-4.800h.01M-3-5.700h.01" stroke="#191218" stroke-width=".5"/></g></g>`+
      `<g id="mt-formica"><path d="M-30 0Q-12-22-6-26Q0-29 6-26Q14-20 32 0Q34 2 30 2.600Q26 5 21 3Q15 6 9 3.600Q2 6.400-5 3.400Q-12 6-18 3.200Q-25 4.600-28 2.400Q-33 2-30 0Z" fill="#a8432c"/><path d="M-30 0Q-12-22-6-26Q-2-28 0-28Q-8-16-12 0Z" fill="#d0643e"/><ellipse cx="0" cy="-26.4" rx="6" ry="1.7" fill="#5a2018"/><path d="M6-20q6 8 12 18M-2-22q-2 10-3 20M-14-12q2 6 1 12" fill="none" stroke="#7a2e20" stroke-width="1.1" opacity=".6"/></g>`+
      `<g id="mt-scorie"><path d="M-30 0Q-12-22-6-26Q0-29 6-26Q14-20 32 0Q34 2 30 2.600Q26 5 21 3Q15 6 9 3.600Q2 6.400-5 3.400Q-12 6-18 3.200Q-25 4.600-28 2.400Q-33 2-30 0Z" fill="#5e332b"/><path d="M-30 0Q-12-22-6-26Q-2-28 0-28Q-8-16-12 0Z" fill="#80483a"/><ellipse cx="0" cy="-26.4" rx="6" ry="1.7" fill="#2a1518"/><path d="M6-20q6 8 12 18M-2-22q-2 10-3 20" fill="none" stroke="#3e211d" stroke-width="1" opacity=".5"/></g>`;
    /* --- derrière : la mer de nuages moutonne (trois rangs de plus), et sur les côtés le
       rempart de l'Enclos, la grande muraille qui entoure le volcan --- */
    const moutons=(y,pas,fill,g)=>{const q=tirage(g);let d=`M${X0} ${y}`;for(let x=X0;x<X1;x+=pas)d+=`a${pas/2} ${n(7+q()*13)} 0 0 1 ${pas} 0`;return `<path d="${d}L${X1} 1110L${X0} 1110Z" fill="${fill}" data-ciel=""/>`;};
    let s=moutons(912,92,'#f9ddd3',11)+moutons(962,68,'#f3cfc7',12)+moutons(1014,104,'#eec4c0',13)+
      `<path d="M${X0} 1100L${X0} 982L-700 976L-610 982L-520 974L-470 980L-400 976L-330 980L-200 974L-80 972L20 968L52 972L66 990L80 1030L96 1100Z" fill="#59424e"/><path d="M${X0} 982L-700 976L-610 982L-520 974L-470 980L-400 976L-330 980L-200 974L-80 972L20 968L52 972" fill="none" stroke="#c99a8e" stroke-width="1.3" stroke-linecap="round"/><path d="M-760 986v40M-690 982v46M-600 988v40M-530 980v48M-450 984v44M-380 982v46M-300 984v40M-210 980v42M-120 978v40M-30 976v38M52 990q3 14 9 30" stroke="#3f2d38" stroke-width="2" opacity=".5"/>`+
      /* clin d'œil (18/12/2026, relevé) : le Pas de Bellecombe, le belvédère au bord du rempart de
         l'Enclos, et ses promeneurs tout petits qui regardent le volcan */
      
/* (Gwenael, 23/12/2026 : « les touristes du Pas de Bellecombe, tu peux les faire bouger ») : l'une
         a son appareil photo au cou, un enfant sautille, un visiteur va et vient le long de la barrière. TOUS LES BRAS VERS LE BAS (Gwenael,
         24/12/2026 : tendus vers le volcan, ils faisaient penser à un salut nazi) : jamais de bras tendu en l'air sur la carte */
      `<g${an('mt-belv1',110,0)}>`+[[13,'#e0483e','#f2c9a0','photo'],[18.500,'#ffffff','#8a5a3a',''],[24,'#ffd23a','#c98d5e','enfant'],[28.500,'#2f7fd0',PEAU_G,'flane']].map(([x,c,p,g])=>`<g transform="translate(${x} 968.4) scale(${g==='enfant'?.42:.62})"><g${g==='flane'?an('mt-flane',16,3):g==='enfant'?an('mt-saute',14,0):''}>${jambes('#2f2a3a',1.7,1.4,x*.1%1,'',g==='flane'?['flane',16,3]:['belv1',110])}<rect x="-2.600" y="-12.600" width="5.200" height="8.200" rx="1.800" fill="${c}" stroke="#3a1d12" stroke-width=".5"/><use href="#mt-chemise${(c.charCodeAt(2)+c.charCodeAt(3))%7}"/>${g==='flane'?crane(0,-15):`<circle cy="-15" r="2.400" fill="${p}"/><path d="M-2.500-15.400a2.500 2.500 0 0 1 5 0Z" fill="#2a1a16"/>`}${bras(2.500,p)}${g==='photo'?`<path d="M-1.600-12.400L0-9.400L1.600-12.400" fill="none" stroke="#22262c" stroke-width=".4"/><rect x="-1.500" y="-9.800" width="3" height="2.100" rx=".4" fill="#22262c"/><circle cy="-8.700" r=".6" fill="#9fb4c0"/>`:''}</g></g>`).join('')+'</g>'+
      /* (Gwenael, 23/12 : « il faut que tu mettes une barrière, devant eux ») la plateforme en bois et son
         garde-corps, dessinés DEVANT les visiteurs : poteaux, main courante, deux lisses */
      `<path d="M5 968.2H42V971H5Z" fill="#b98a5c" stroke="#3a1d12" stroke-width=".5"/><path d="M12 968.4v2.4M19 968.4v2.4M26 968.4v2.4M33 968.4v2.4" stroke="#7a5638" stroke-width=".4"/><path d="M9 971l-1 4M23 971v4M38 971l1 4" stroke="#7a5638" stroke-width="1.300"/><path class="dt" d="M10.500 968.600H36.500V970.700H10.500Z" fill="#c9a070"/>${ecrit(23.500,970.300,'PAS DE BELLECOMBE',1.900,'#3a1d12','letter-spacing=".25"')}`+
      `<path d="M6 965.600H41M6 967.200H41" stroke="#8a5f3a" stroke-width=".7"/><path d="M6.500 968.600V963.200M15 968.600V963.200M23.500 968.600V963.200M32 968.600V963.200M40.500 968.600V963.200" stroke="#6b452a" stroke-width="1.200"/><path d="M5.400 963.200H41.600" stroke="#d9a873" stroke-width="1.300" stroke-linecap="round"/>`+
      `<path d="M${X1} 1100L${X1} 978L1120 972L1010 980L960 974L890 982L820 978L760 990L700 1006L650 1030L610 1100Z" fill="#59424e"/><path d="M${X1} 978L1120 972L1010 980L960 974L890 982L820 978L760 990L700 1006L650 1030" fill="none" stroke="#c99a8e" stroke-width="1.3" stroke-linejoin="round"/><path d="M1160 982v44M1080 978v46M970 980v44M920 980v46M850 982v44M780 988v40M720 1002v34" stroke="#3f2d38" stroke-width="2" opacity=".5"/>`+
      '';
    /* --- Le sommet (refait le 18/12/2026, relevé de la carte) : la Fournaise n'est pas un cône
       pointu qui crache par le haut. C'est un BOUCLIER large et bombé ; au sommet, le grand
       cratère Dolomieu, sombre, qui fume à peine. Les éruptions s'ouvrent presque toujours sur
       le FLANC : une fissure, une rangée de petites fontaines et leurs cônes de projections,
       un panache de gaz blanc, et la coulée qui descend (d'après les photos de l'OVPF). --- */
    plusDefs+=`<radialGradient id="mt-gaz" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f4eef0" stop-opacity=".85"/><stop offset=".6" stop-color="#e4d8de" stop-opacity=".55"/><stop offset="1" stop-color="#e4d8de" stop-opacity="0"/></radialGradient>`;
    let A='';                                  /* les animations, dessinées après tout le reste */
    /* un parapente : voile rouge à caissons, le pilote dessous. Gwenael : « plus bas, plutôt au-dessus
       du volcan », sans toucher les promeneurs du belvédère (il passe 20 unités plus haut) ; il finit
       derrière le flanc droit, dessiné juste après lui */
    s+=evt('parapente',52,`<g transform="translate(-20 928)"><g${an('mt-parapente',52,0)}><g transform="scale(1.45)">`+
      `<path d="M-6.6 .6L-.6 9.4M0-1.6V9.4M6.6 .6L.6 9.4" stroke="#5a3a4a" stroke-width=".45" opacity=".8"/>`+
      `<path d="M-9.6 1.4Q-9.4-3.6 0-4Q9.4-3.6 9.6 1.4Q6-1 0-1.4Q-6-1-9.6 1.4Z" fill="#e8473b" stroke="#9a2a24" stroke-width=".5"/>`+
      `<path d="M-5.2-3.1L-5.4-.5M0-4V-1.4M5.2-3.1L5.4-.5" stroke="#ffd36a" stroke-width="1.6"/>`+
      `<ellipse cx="0" cy="10.4" rx="1.3" ry="1.7" fill="#2b3a67"/><circle cx="0" cy="8.6" r=".9" fill="#ffc94d"/></g></g></g>`,' cache');
    /* --- le bouclier : flanc gauche éclairé, flanc droit à l'ombre --- */
    s+=`<path d="M-360 1200C-60 1120 170 1010 254 978A46 8 0 0 0 346 978C430 1010 660 1120 960 1200Z" fill="url(#mt-cone)"/>`+
      `<path d="M-360 1200C-60 1120 170 1010 254 978A46 8 0 0 0 272 984.4C250 1030 200 1110 130 1200Z" fill="#7a5150" opacity=".5"/>`+
      `<path d="M346 978C430 1010 660 1120 960 1200H600C500 1110 400 1030 330 985.6A46 8 0 0 0 346 978Z" fill="#241820" opacity=".5"/>`;
    /* les vieilles coulées (des langues plus sombres ou plus claires) et les ravines du flanc */
    s+=`<g transform="translate(0 32)"><path d="M276 955C250 1000 196 1080 150 1150L186 1150C222 1080 262 1004 284 956Z" fill="#3a272e" opacity=".45"/><path d="M296 956C290 1010 268 1080 250 1150L292 1150C298 1080 304 1010 306 956Z" fill="#2e1f26" opacity=".5"/><path d="M270 952C210 1000 110 1080 20 1150L70 1150C140 1086 220 1010 276 955Z" fill="#8a5c58" opacity=".28"/></g>`;
    let rav=['',''];
    for(let k=0;k<20;k++){const x0=258+k*4.3+rnd()*2, y0=978+8*Math.sqrt(Math.max(0,1-((x0-300)/46)**2))+2, x1=300+(x0-300)*(6+rnd()*4)+rnd()*30-15;
      rav[k%2]+=`M${n(x0)} ${n(y0)}Q${n(x0+(x1-x0)*.36)} ${n(y0+(1150-y0)*.56)} ${n(x1)} 1150`;}
    s+=`<path d="${rav[0]}" fill="none" stroke="#1f141a" stroke-width="1" opacity=".38"/><path d="${rav[1]}" fill="none" stroke="#9a6f6a" stroke-width=".8" opacity=".3"/>`;
    /* le Dolomieu : un grand cratère d'effondrement, fond plat, parois à pic, un filet de gaz */
    s+=`<ellipse cx="300" cy="978" rx="46" ry="8" fill="#1f1519"/><ellipse cx="302" cy="980" rx="36" ry="4.6" fill="#33252a"/>`+
      `<path d="M254.600 977.600A46 8 0 0 1 345.400 977.600" fill="none" stroke="#3a2a30" stroke-width="2.4" stroke-linecap="round"/><path d="M254 978A46 8 0 0 0 346 978" fill="none" stroke="#a07a70" stroke-width="1.2" opacity=".8"/>`;
    for(const [x,r,ret] of [[292,8,0],[306,7,3.6]])A+=`<circle cx="${x}" cy="974" r="${r}" fill="url(#mt-gaz)" opacity=".7"${an('mt-fumee',7.2,ret)}/>`;
    /* --- la fissure du flanc : une déchirure rouge, trois cônes de projections, trois fontaines --- */
    s+=`<g${an('mt-rougeur',240,12)}><ellipse cx="344" cy="1010" rx="34" ry="14" fill="url(#mt-rougeoie)" opacity=".9"/></g>`+
      `<path d="M326 999L333 1003.4L338 1005L344 1009L349 1011.4L356 1016" fill="none" stroke="#1d1317" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`+
      `<path d="M326 999L333 1003.4L338 1005L344 1009L349 1011.4L356 1016" fill="none" stroke="#ff8a2a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"${an('mt-rougeur',240,12)}/>`;
    /* le « rideau de feu » : la lave jaillit tout le long de la fissure, en gerbes inégales */
    const rideau=(k,e)=>{let d='M327 1000.4';
      for(const [x,y,h] of [[332,1003.2,7],[338,1005.4,10],[344,1009,13],[350,1012.2,8],[355,1015.2,4]])
        d+=`C${x-3.4} ${n(y-h*e*.7)} ${x-1.4} ${n(y-h*e)} ${x} ${n(y-h*e)}C${x+1.4} ${n(y-h*e)} ${x+3.4} ${n(y-h*e*.7)} ${x+2.4} ${n(y+1)}`;
      return d+'L357 1016.4L326 1000Z';};
    /* L'ÉRUPTION PAR ÉPISODES (Gwenael, 23/12/2026 : « elle commence doucement, puis elle augmente, puis ça coule
       jusqu'en bas, puis ça reprend », puis « ça va doucement, une coulée ») : un cycle de 4 minutes. La fissure
       rougit, les fontaines montent, la coulée descend (voir plus bas), la fontaine s'arrête, tout noircit. */
    let jets=`<g${an('mt-jaillit',3,0)}><path d="${rideau(0,1)}" fill="url(#mt-magma)"/><path d="${rideau(1,.55)}" fill="#fff6c8"/></g>`;
    /* deux petits cônes de projections, sombres, la bouche rougeoyante */
    let cones='';
    for(const [x,y] of [[331,1004.4],[352,1015.4]])cones+=`<path d="M${x-6.500} ${n(y+1)}Q${x-2} ${n(y-3)} ${x+1.600} ${n(y-1.600)}Q${x+6} ${n(y+2)} ${x+7.500} ${n(y+6)}Q${x+3} ${n(y+5.600)} ${x} ${n(y+3.800)}Q${x-3} ${n(y+3)} ${x-6.500} ${n(y+1)}Z" fill="#3a2226"/><ellipse cx="${x}" cy="${y}" rx="1.8" ry=".8" fill="#ff9d3c"/>`;
    /* le panache de gaz blanc qui monte de la fissure et part avec le vent */
    for(const [x,y,r,dur,ret] of [[343,996,10,7.4,0],[336,998,8,7.4,2.5],[350,1000,9,7.4,4.9]])
      A+=`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#mt-gaz)"${an('mt-fumee',dur,ret)}/>`;
    /* les bombes de la fontaine du milieu (elles n'existent qu'en mouvement) et quelques étincelles */
    for(const [dx,r,dur,ret] of [[-6,1.6,3,0],[5,1.8,3.4,.5],[8,1.4,3.6,1.6],[-9,1.3,3.8,2.2],[3,1.2,2.6,1.1],[-3,1.3,2.8,1.9]])
      jets+=`<circle cx="343" cy="996" r="${r}" fill="${r>1.5?'#ffd36a':'#ff9d3c'}"${an('mt-jet',dur,ret,`;--dx:${dx}px`)}/>`;
    jets+=`<g${an('a-braise',4.2,0)}>${[[338,994],[348,990],[343,997]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".9" fill="#ffe08a"/>`).join('')}</g>`;
    A+=`<g transform="translate(343 1010)"><g${an('mt-eruption',240,12)}><g transform="translate(-343 -1010)">${jets}</g></g></g>`+cones;
    /* --- le champ de lave au pied du cône : deux plans --- */
    const y1=x=>1066+6*Math.sin(x*.013+1)+4*Math.sin(x*.041), y2=x=>1094+5*Math.sin(x*.017+2)+3*Math.sin(x*.05+.5);
    const coteau=(f,fill,lis)=>{let d=`M${X0} ${n(f(X0))}`;for(let x=X0+25;x<=X1;x+=25)d+=`L${x} ${n(f(x))}`;return `<path d="${d}L${X1} 1170L${X0} 1170Z" fill="${fill}"/><path d="${d}" fill="none" stroke="${lis}" stroke-width="1.3" stroke-linejoin="round" opacity=".7"/>`;};
    /* des nuées roses accrochées au pied du cône, sur les côtés : il sort de la mer de nuages */
    const nuee=(x,y,e,dur,ret)=>`<g data-ciel=""><g transform="translate(${x} ${y}) scale(${e})"><path d="M-90 14a26 15 0 0 1 40-13a34 22 0 0 1 62-6a30 18 0 0 1 52 6a22 12 0 0 1 26 13v16H-90Z" fill="#fbe6de"/><path d="M-84 14a40 9 0 0 1 80-2a50 10 0 0 1 92 2v16H-84Z" fill="#e7b9b8" opacity=".7"/></g></g>`;
    s+=nuee(-380,1052,1.5,58,10)+nuee(640,1048,1.6,64,33)+nuee(-640,1060,1.2,70,50)+nuee(930,1058,1.3,61,5);
    s+=coteau(y1,'#33252b','#5c454d')+coteau(y2,'#2a1f24','#4b3940');
    /* --- la coulée (refaite le 18/12/2026 : Gwenael la voulait « plus réussie » ; l'ancienne
       faisait une boucle, comme un lasso). D'après les photos des éruptions de la Fournaise :
       un chenal part de la fissure du flanc entre deux levées noires, s'élargit en descendant, puis
       s'étale en éventail sur le champ de lave, front festonné de lobes. Plus la lave descend, plus elle
       se couvre de plaques de croûte noire ; le front est un bourrelet sombre, rouge
       dessous, qui fume en touchant les fougères. --- */
    const co=lisse([[350,1015,1.6],[353,1026,2.4],[351,1038,3.2],[349,1050,4.2],[354,1068,6]],4);
    /* l'éventail du bas : la lave s'étale, le front fait des lobes (le chenal y débouche) */
    const front='M314 1096q-5 8 3 11q6 6 14 1q8 7 16 1q8 6 17 0q9 5 15-2q10 0 10-9';
    const nappe=`M347.4 1064C344 1076 322 1080 ${front.slice(1)}C398 1086 366 1080 360.6 1064Z`;
    const toute=ruban(co)+nappe;
    /* LA PHYSIQUE D'UNE COULÉE (Gwenael, 23/12/2026 : « ça coule doucement, refais un peu la physique »). D'après l'OVPF et
       l'observatoire d'Hawaï : le front n'est pas un liquide qui file, il avance PAR À-COUPS. Un lobe rouge sort de sous la
       croûte, gonfle, ralentit, se couvre d'une peau noire qui se fend ; puis un autre perce plus bas. Dans la pente,
       les lobes se suivent vite ; sur le plat, le front ralentit (le temps croît plus vite que la distance) et la lave
       s'étale sur les côtés. Derrière, un chenal reste ouvert entre ses levées, des plaques de croûte y dérivent.
       Quand la source s'arrête, tout noircit : la coulée froide est dessinée dessous, avec les mêmes lobes.
       `naît` = seconde de naissance dans le cycle de 240 s ; un lobe = `mt-lobe` (il gonfle) + `mt-peau` (la croûte). */
    const LOBES=[];
    {const q=tirage(4406);
      /* l'éventail : des centres espacés, du plus proche au plus loin de la bouche du chenal (354, 1064) */
      const C=[];for(let e=0;e<900&&C.length<19;e++){const x=314+q()*84,y=1068+q()*37,u=(x-356)/46,v=(y-1086)/22;
        if(u*u+v*v<1&&C.every(c=>Math.hypot((c[0]-x)/1.75,c[1]-y)>6.8))C.push([x,y]);}
      C.forEach(([x,y])=>{const d=Math.hypot((x-354)*.72,y-1064);LOBES.push([x,y-4.6,10.5+q()*3.5+d*.05,8.6+q()*2.4,41+76*(d/45)**1.7+q()*5]);});}
    const formeLobe=(q,rx,ry,e=1)=>{const N=9,pts=[];for(let k=0;k<N;k++){const a=k/N*2*Math.PI,rr=e*(.9+q()*.2);pts.push([Math.cos(a)*rx*rr,ry*.55+Math.sin(a)*ry*.62*rr]);}
      let d='';for(let k=0;k<N;k++){const A=pts[k],B=pts[(k+1)%N],m=[(A[0]+B[0])/2,(A[1]+B[1])/2];d+=k?`Q${n(A[0])} ${n(A[1])} ${n(m[0])} ${n(m[1])}`:`M${n(m[0])} ${n(m[1])}`;}
      const m=[(pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2];return d+`Q${n(pts[0][0])} ${n(pts[0][1])} ${n(m[0])} ${n(m[1])}Z`;};
    /* la peau : le lobe presque entier, noir ; il reste un liseré rouge au pied et une fente ou deux */
    const fentes2=(q,rx,ry)=>{let d='';for(const u of q()<.5?[-.3,.34]:[.04]){const x=u*rx+(q()-.5)*2;let y=ry*.08;d+=`M${n(x)} ${n(y)}`;for(let k=0;k<3;k++)d+=`l${n((q()-.5)*4+u*2)} ${n(ry*.26)}`;}
      d+=`M${n(-rx*(.45+q()*.2))} ${n(ry*(.5+q()*.2))}q${n(rx*.4)} ${n((q()-.3)*3)} ${n(rx*(.8+q()*.2))} ${n((q()-.5)*2)}`;return d;};
    plusDefs+=`<radialGradient id="mt-lobe-c" cx=".5" cy=".3" r=".75"><stop offset="0" stop-color="#ffd35c"/><stop offset=".45" stop-color="#ff8f2a"/><stop offset="1" stop-color="#e8421a"/></radialGradient>`;
    /* la coulée froide, toujours là ; puis les lobes vifs. Ceux du bas d'abord : chaque nouveau lobe sort de SOUS le précédent */
    let froids='',vifs='',rides0='';for(let y=1022;y<1064;y+=5){const c=co.reduce((a,b)=>Math.abs(b[1]-y)<Math.abs(a[1]-y)?b:a);rides0+=`M${n(c[0]-c[2]*.7)} ${y}q${n(c[2]*.7)} 2.600 ${n(c[2]*1.4)} 0`;}const q2=tirage(93);
    LOBES.sort((a,b)=>b[4]-a[4]).forEach(([x,y,rx,ry,naît])=>{const g0=tirage(Math.round(naît*31)),f=formeLobe(g0,rx,ry),pe=formeLobe(tirage(Math.round(naît*31)),rx*.94,ry*.86),fe=fentes2(g0,rx,ry),t=`translate(${n(x)} ${n(y)})`,vieux=Math.max(.45,1-(naît-16)/160);
      froids+=`<g transform="${t}"><path d="${f}" fill="#2a1e23" stroke="#1a1114" stroke-width=".9"/><path d="M${n(-rx*.6)} ${n(ry*.2)}Q0 ${n(-ry*.16)} ${n(rx*.55)} ${n(ry*.16)}M${n(-rx*.4)} ${n(ry*.42)}q${n(rx*.4)} ${n(-ry*.14)} ${n(rx*.75)} 0M${n(-rx*.2)} ${n(ry*.64)}q${n(rx*.25)} ${n(-ry*.1)} ${n(rx*.5)} 0" fill="none" stroke="#4d3d46" stroke-width=".8" stroke-linecap="round"/></g>`;
      vifs+=`<g transform="${t}"><g${an('mt-lobe',240,n((252-naît)%240))}><path d="${f}" fill="url(#mt-lobe-c)" stroke="#3a1512" stroke-width=".6"/><g opacity="${n(vieux)}"${an('mt-peau',240,n((252-naît)%240))}><path d="${pe}" fill="#2b1a1b"/><path d="${fe}" fill="none" stroke="#ff7a2a" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/></g></g></g>`;});
    /* dans la pente, une langue rouge s'allonge depuis la bouche, par à-coups */
    vifs+=`<g transform="translate(350 1015)"><g${an('mt-langue',240,12)}><path d="${ruban(co,1.05)}" transform="translate(-350 -1015)" fill="#ff7f27" stroke="#b5321a" stroke-width=".8"/><path d="M-2.300 52Q-1.400 59.500 4 60Q9.600 59.500 10.400 52Z" fill="#ff7f27"/></g></g>`;
    s+=`<path d="${ruban(co,1.5)}" fill="#1d1317"/><path d="${ruban(co)}" fill="#2b1f24"/><path d="${rides0}" fill="none" stroke="#4d3d46" stroke-width=".9" stroke-linecap="round"/>${froids}`;
    s+=`<g${an('mt-lueur-c',240,12)}><ellipse cx="356" cy="1088" rx="74" ry="28" fill="url(#mt-rougeoie)" opacity=".5"/></g>`+vifs;
    /* le chenal ouvert entre ses levées : la lave y file au milieu, des plaques de croûte dérivent */
    plusDefs+=`<clipPath id="mt-chenal"><path d="${ruban(co,.8)}"/><circle cx="354.200" cy="1068" r="4.900"/></clipPath><radialGradient id="mt-pouls"><stop offset="0" stop-color="#fff3b0" stop-opacity=".9"/><stop offset=".5" stop-color="#ffc24a" stop-opacity=".5"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>`;
    /* le rouge et le jaune glissent d'un pas par cycle dans le lit, plus vite au milieu (des langues en V) : la coulée garde sa
       forme, on la voit pourtant filer (Gwenael, 24/12/2026 : « c'est immobile, mais ça bouge ») */
    const langues=(y0,e)=>{let d='';for(let y=998+y0;y<1078;y+=16)d+=`M340 ${y-7}Q349 ${y-3} 352 ${y+6}Q355 ${y-3} 366 ${y-7}V${n(y-7+e)}Q356 ${n(y-3+e)} 352 ${n(y+6+e*1.5)}Q348 ${n(y-3+e)} 340 ${n(y-7+e)}Z`;return d;};
    const file=`<g${an('mt-glisse',6,0,';--dx:0px;--dy:16px;animation-timing-function:linear')}><path d="${langues(0,5)}" fill="#e2350f" opacity=".45"/><path d="${langues(8,3.5)}" fill="#ffe98a" opacity=".55"/></g>`;
    A+=`<g${an('mt-chenal-v',240,12)}><path d="M349 1066Q349.500 1072.500 354 1073Q358.600 1072.500 359.200 1066Z" fill="#e8501c"/><path d="${ruban(co,.8)}" fill="url(#mt-lave)"/><path d="${ruban(co.filter((_,i)=>i%2==0),.3)}" fill="#ffe08a" opacity=".4"/>`+
      `<g clip-path="url(#mt-chenal)">${file}${[0,4.5].map(t=>`<ellipse cx="350" cy="1014" rx="4" ry="7" fill="url(#mt-pouls)"${an('mt-pulse',9,t,';--dx:4px;--dy:54px')}/>`).join('')}${[[-1.6,1],[1.8,5.6],[.2,10]].map(([dx,t])=>`<path d="M${n(348.6+dx)} 1014l1.800-1l1.700 .6l.6 1.500l-1.500 1.100l-2.200-.5Z" fill="#4a1f16"${an('mt-pulse',14,t,';--dx:3px;--dy:52px')}/>`).join('')}</g></g>`;
    /* --- sur le champ de lave : cordes, blocs, cônes de scories, fougères --- */
    const libre=(x,y)=>Math.abs(x-sentier(y))>24&&!(x>306&&x<414&&y>1052);
    /* jamais deux blocs l'un dans l'autre */
    const poses=[[236,1090],[252,1094],[390,1100],[96,1096],[12,1090],[276,1118]],seul=(x,y)=>{if(poses.some(p=>Math.abs(p[0]-x)<17&&Math.abs(p[1]-y)<13))return false;poses.push([x,y]);return true;};
    let cordes='',blocs='',fou='';
    for(let k=0;k<46;k++){const x=X0+rnd()*W, f=k%2?y2:y1, y=f(x)+7+rnd()*(k%2?26:16);
      if(libre(x,y)){const w=n(5+rnd()*3),h=n(2.4+rnd()*1.6),m=2+(k%3);
        cordes+=`M${n(x)} ${n(y)}`+`q${w/2} ${h} ${w} 0`.repeat(m)+`M${n(x+w*.5)} ${n(y+3.6)}`+`q${w/2} ${h} ${w} 0`.repeat(m-1)+(k%2?`M${n(x-w*.5)} ${n(y-3.6)}`+`q${w/2} ${h} ${w} 0`.repeat(m):'');}}
    for(let k=0;k<34;k++){const x=X0+rnd()*W, f=k%3?y2:y1, y=f(x)+5+rnd()*(k%3?30:14), e=.6+rnd()*.9;
      if(!libre(x,y))continue;const g=rnd()<.5?-e:e;if(seul(x,y))blocs+=`<use href="#mt-bloc${k%3==1?2:''}" transform="translate(${n(x)} ${n(y)}) scale(${n(g)} ${n(e)})"/>`;}
    s+=`<path d="${cordes}" fill="none" stroke="#4a3a42" stroke-width="1.5" stroke-linecap="round"/>`+blocs+
      '';
    s+=`<use href="#mt-bloc2" transform="translate(236 1090) scale(1.2)"/><use href="#mt-bloc" transform="translate(252 1094) scale(.8)"/><use href="#mt-bloc2" transform="translate(390 1100) scale(-1.1 1.1)"/><use href="#mt-bloc" transform="translate(96 1096) scale(1.1)"/><use href="#mt-bloc2" transform="translate(12 1090) scale(-.9 .9)"/><use href="#mt-bloc" transform="translate(276 1118) scale(-.9 .9)"/>`;
    s+=`<use href="#mt-formica" transform="translate(60 1110) scale(1.15 .5)"/><use href="#mt-scorie" transform="translate(-430 1098) scale(1.5)"/><use href="#mt-scorie" transform="translate(700 1102) scale(-1.9 .8)"/><use href="#mt-scorie" transform="translate(738 1106) scale(-.9 .7)"/><use href="#mt-scorie" transform="translate(-170 1116) scale(.7)"/><use href="#mt-scorie" transform="translate(1040 1104) scale(1.1)"/>`;
    for(const [x,y] of [[18,1122],[98,1114],[214,1100],[252,1122],[390,1112],[-90,1118],[-300,1100],[520,1120],[700,1112],[-600,1116],[930,1118]])
      fou+=`M${x} ${y}q-3-5-7-3.6M${x} ${y}q-2-7-5-8M${x} ${y}q0-8 .6-10M${x} ${y}q2-7 5-8M${x} ${y}q3-5 7-3.6`;
    s+=`<path d="${fou}" fill="none" stroke="#62ad55" stroke-width="1.1" stroke-linecap="round"/>`;
    /* (Gwenael, 23/12/2026) le sentier de l'Enclos, balisé de points blancs peints sur la lave comme le vrai,
       et de temps en temps trois randonneurs qui viennent du Pas de Bellecombe et montent sur le Formica Leo */
    s+=`<path d="M96 1084Q84 1086 76 1092M52 1103Q30 1112-10 1113M-20 1113Q-60 1112-90 1106" fill="none" stroke="#efe6da" stroke-width="1.300" stroke-linecap="round" stroke-dasharray=".1 6" opacity=".8"/>`+panneau(20,1107.500,['FORMICA LEO ›'],1);
    A+=`<g class="dehors"><g${an('mt-rando',80,12)}>`+[[0,'#ff8a2a','#e9b58c'],[7,'#2fb3b0','#8a5a3a'],[14,'#e0324b','#c98d5e']].map(([dx,c,p],i)=>`<g transform="translate(${dx} ${n(-dx*.12)}) scale(-.56 .56)">${jambes('#b9b2c9',1.6,1.6,i*.5,'',['rando',80,12])}<rect x="-6" y="-13" width="4" height="7" rx="1.400" fill="#5a4a8c" stroke="#1d1317" stroke-width=".5"/><rect x="-2.600" y="-12.600" width="5.200" height="8.200" rx="1.800" fill="${c}" stroke="#1d1317" stroke-width=".5"/><use href="#mt-chemise${(c.charCodeAt(2)+c.charCodeAt(3))%7}"/><circle cy="-15" r="2.400" fill="${p}"/><path d="M-3-15.600h6.600l-1.200-1q-2-2.600-4.400 0Z" fill="#efe6da"/><path d="M2-10.600L5-8M5.600-10.400L4.200 0" stroke="#cfc6d8" stroke-width=".9" stroke-linecap="round"/></g>`).join('')+'</g></g>';
    /* deux autres montent jusqu'au bord du cratère, regardent la lave, et redescendent (Gwenael, 23/12 au soir :
       « les gens, là-haut sur le volcan, ils bougent ? ») : même durée que l'éruption */
    A+=`<g class="dehors"><g${an('mt-gravit',110,0)}><g${an('mt-gravit-r',110,0)}>`+[[0,'#ff5a4d','#c98d5e'],[-6.500,'#ffd23a','#8a5a3a']].map(([dx,c,p],i)=>`<g transform="translate(${dx} ${n(-dx*.4)}) scale(.46)">${jambes('#b9b2c9',1.7,1.6,i*.5,'',['gravit',110])}<rect x="-6" y="-13" width="4" height="7" rx="1.400" fill="#2fb3b0" stroke="#1d1317" stroke-width=".5"/><rect x="-2.600" y="-12.600" width="5.200" height="8.200" rx="1.800" fill="${c}" stroke="#1d1317" stroke-width=".5"/><use href="#mt-chemise${(c.charCodeAt(2)+c.charCodeAt(3))%7}"/><circle cy="-15" r="2.400" fill="${p}"/><path d="M-3-15.600h6.600l-1.200-1q-2-2.600-4.400 0Z" fill="#efe6da"/></g>`).join('')+'</g></g></g>';
    /* la vapeur, là où la coulée touche la végétation */
    /* à trouver : un astronaute minuscule qui a planté son drapeau : tout en haut, à droite de la coulée, il se croit sur Mars ;
       le drapeau est celui de La Réunion : le volcan rouge, le ciel bleu, cinq rayons de soleil (Gwenael, 24/12/2026 : « tout discret, posé sur le volcan, là-haut », puis un peu plus gros)
       (la marmite est partie au pique-nique de la forêt : Gwenael, 23/12/2026) */
    s+=`<g transform="translate(363 988.500) scale(.42)" stroke="#1d1317" stroke-width=".6" stroke-linejoin="round" stroke-linecap="round"><path d="M8.600 .4V-20" stroke="#cfc6d8" stroke-width="1.100"/><g stroke="none"><path d="M8.800-19.800H22.800V-10.400H8.800Z" fill="#1c3f94"/><path d="M15.800-15.100L8.800-16.800V-14.400ZM15.800-15.100L10-19.800H12.600ZM15.800-15.100L14.900-19.800H16.700ZM15.800-15.100L19-19.800H21.600ZM15.800-15.100L22.800-16.800V-14.400Z" fill="#ffd23a"/><path d="M8.800-10.400L15.800-15.100L22.800-10.400Z" fill="#e0242f"/></g><path d="M8.800-19.800H22.800V-10.400H8.800Z" fill="none"/><rect x="-5.400" y="-12.400" width="4" height="7.600" rx="1.200" fill="#b9bfca"/><path d="M-2.600-5.400H-.2L-.4 0H-3.600Q-3.600-1-2.600-1.200ZM.2-5.400H2.600L2.800-1.200Q3.800-1 3.800 0H.4Z" fill="#eef1f6"/><path d="M-3-12Q0-13.200 3-12L3.200-5Q0-4-3.200-5Z" fill="#fff"/><path d="M2.400-11L5.400-9L8.400-9.400" fill="none" stroke="#1d1317" stroke-width="2.900"/><path d="M2.400-11L5.400-9L8.400-9.400" fill="none" stroke="#fff" stroke-width="1.900"/><rect x="-1.400" y="-9.600" width="2.800" height="1.800" rx=".4" fill="#e0483e" stroke-width=".3"/><circle cy="-15.800" r="4" fill="#fff"/><path d="M-1.800-17.600Q1-18.800 3.200-17Q3.800-15.400 3-14Q.8-13-1.600-14Q-2.600-15.800-1.800-17.600Z" fill="#2b4a78"/><path d="M-.6-17Q.8-17.700 2-17.100" fill="none" stroke="#bfe4ff" stroke-width=".7"/></g>`;
    for(const [x,y,r,ret] of [[324,1110,7,0],[358,1114,8,2.1],[392,1106,6.4,4.2]])A+=`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#mt-vap)"${an('mt-fumee',6.4,ret)}/>`;
    /* ce qui pousse le premier sur la lave, et un cairn pour retrouver le sentier */
    for(const [id,x,y,e,m] of [['ambaville',236,1113,.8,1],['ambaville',50,1120,.65,-1],['cairn',134,1113,.9,1],['ambaville',-150,1112,.9,1],['ambaville',-420,1106,.75,-1],['cairn',-300,1110,1,1],['ambaville',560,1112,.8,-1],['ambaville',800,1108,.95,1],['cairn',690,1108,.9,-1],['ambaville',1010,1113,.7,1]])s+=plante(id,x,y,e,m);
    return s+A;
  };
  /* ===== LA FORÊT : forêt des Hauts, tamarins et fanjans, la rivière et sa cascade ===== */
  /* Gwenael (17/12/2026) : « la cascade pourrait couler… on ne sait pas trop d'où elle
     sort ». Maintenant on le voit : une rivière serpente dans la forêt, arrive au bord du
     rempart et tombe en deux sauts dans la brume du cirque ; plus bas elle repart par la
     gorge (dessinée avec les pitons). D'après les photos de Bélouve, du Trou de Fer et de
     Salazie : un rempart presque vertical, vert sombre, plissé de ravines et de filets d'eau. */
  const dessinForet=()=>{
    const rnd=tirage(1184448007);
    /* --- les arbres : tamarins des Hauts (tronc tordu, feuillage clair en plateaux) et
       fanjans (fougères arborescentes). Dessinés une fois, reposés partout par <use>. --- */
    const fronde=(tx,ty,ep)=>{const cx=tx*.45,cy=Math.min(ty,0)-8-Math.abs(tx)*.14;return `M0 0Q${n(cx)} ${n(cy)} ${tx} ${ty}Q${n(cx*.8)} ${n(cy+ep)} 0 0Z`;};
    plusDefs+=`<g id="mt-tam1"><path d="M-1.5 0C-3-7 2-11 0-18C-1.5-23-6-25-10-29M0-18C3-23 8-25 13-28M-.6-11C4-14 9-14 14-15M-1-14C-4-16-6-18-9-19" fill="none" stroke="#4b3a30" stroke-width="2.6" stroke-linecap="round"/><g fill="#4f7a45"><ellipse cx="-11" cy="-32" rx="12" ry="4.4"/><ellipse cx="1" cy="-38" rx="10" ry="4"/><ellipse cx="13" cy="-31" rx="11" ry="4.2"/><ellipse cx="14" cy="-17" rx="8" ry="3.2"/><ellipse cx="-10" cy="-21" rx="6" ry="2.6"/></g><g fill="#86ad63"><ellipse cx="-12" cy="-33.6" rx="8.6" ry="2.5"/><ellipse cx="0" cy="-39.6" rx="7" ry="2.2"/><ellipse cx="12" cy="-32.6" rx="8" ry="2.4"/><ellipse cx="13.4" cy="-18.2" rx="5.6" ry="1.8"/><ellipse cx="-10.6" cy="-22" rx="4.2" ry="1.4"/></g></g>`+
      `<g id="mt-tam2"><path d="M0 0C2-5-2-10-6-16C-9-20-13-22-16-25M-3-9C2-13 6-18 8-26M3-19C7-20 11-20 15-22" fill="none" stroke="#4b3a30" stroke-width="2.6" stroke-linecap="round"/><g fill="#4f7a45"><ellipse cx="-16" cy="-28" rx="11" ry="4"/><ellipse cx="-3" cy="-33" rx="9" ry="3.6"/><ellipse cx="9" cy="-29" rx="10" ry="4"/><ellipse cx="17" cy="-23" rx="7" ry="2.8"/></g><g fill="#86ad63"><ellipse cx="-17" cy="-29.6" rx="7.8" ry="2.2"/><ellipse cx="-4" cy="-34.4" rx="6.2" ry="2"/><ellipse cx="8" cy="-30.6" rx="7" ry="2.2"/><ellipse cx="16.4" cy="-24" rx="4.8" ry="1.5"/></g></g>`+
      `<g id="mt-fjt"><path d="M-2.2 0C-1.8-12-1.3-24-1.1-35H1.1C1.3-24 1.8-12 2.2 0Z" fill="#4a3620"/><path d="M-1.6-5l3-1.6M-1.5-11l2.8-1.6M-1.4-17l2.6-1.6M-1.3-23l2.4-1.6M-1.2-29l2.2-1.6" stroke="#2c1f12" stroke-width=".9"/></g>`+
      `<g id="mt-fjc"><path d="${[[-25,-4],[-14,-21],[14,-21],[25,-4],[0,-26]].map(t=>fronde(t[0],t[1],6)).join('')}" fill="#2c7036"/><path d="${[[-23,8],[-21,-13],[-7,-24],[7,-24],[21,-13],[23,8]].map(t=>fronde(t[0],t[1],5)).join('')}" fill="#57b455"/><path d="M0 0Q-9-12-21-13M0 0Q-3-16-7-24M0 0Q3-16 7-24M0 0Q9-12 21-13" fill="none" stroke="#9be08a" stroke-width=".8"/><path d="M0 0q-1.4-5 .6-8q2.6-1.6 2.6 1q0 1.8-1.8 1.2" fill="none" stroke="#8a6a3a" stroke-width="1.1" stroke-linecap="round"/></g>`;
    /* --- la canopée : deux frises de houppiers (pas 131 et 97 : la répétition ne se voit pas),
       posées en cinq rangs de plus en plus grands ; un voile de brume après chaque rang
       éloigne ceux du fond ; des tamarins et des fanjans dépassent çà et là, au hasard. --- */
    const houppiers=(id,larg,graine)=>{
      const q=tirage(graine);let a='',b='',c='';
      for(let x=0;x<larg;){
        const r=13+q()*11, y=37+q()*9, ou=[0];
        if(x-r*1.5<0)ou.push(larg);if(x+r*1.5>larg)ou.push(-larg);
        for(const dx of ou){const X=x+dx;
          a+=`<circle cx="${n(X)}" cy="${n(y)}" r="${n(r)}"/><circle cx="${n(X-r*.78)}" cy="${n(y+r*.34)}" r="${n(r*.62)}"/><circle cx="${n(X+r*.8)}" cy="${n(y+r*.42)}" r="${n(r*.56)}"/>`;
          b+=`<ellipse cx="${n(X-r*.2)}" cy="${n(y-r*.42)}" rx="${n(r*.62)}" ry="${n(r*.36)}"/><ellipse cx="${n(X-r*.98)}" cy="${n(y+r*.06)}" rx="${n(r*.34)}" ry="${n(r*.2)}"/>`;
          c+=`M${n(X-r*.5)} ${n(y+r*.66)}q${n(r*.55)} ${n(r*.3)} ${n(r*1.15)} 0`;}
        x+=r*(1.5+q()*.7);
      }
      plusDefs+=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${larg}" height="90"><g fill="#1c5230">${a}<rect y="48" width="${larg}" height="42"/></g><g fill="#4c9a48" opacity=".5">${b}</g><path d="${c}" fill="none" stroke="#113a20" stroke-width="1.6" stroke-linecap="round" opacity=".45"/></pattern>`;
    };
    houppiers('mt-canopee1',131,21);
    houppiers('mt-canopee2',97,43);
    plusDefs+=`<linearGradient id="mt-brume-f" gradientUnits="userSpaceOnUse" x1="0" y1="1124" x2="0" y2="1160"><stop offset="0" stop-color="#cfe8dc" stop-opacity="0"/><stop offset="1" stop-color="#cfe8dc"/></linearGradient>`+
      `<linearGradient id="mt-riv" gradientUnits="userSpaceOnUse" x1="0" y1="1120" x2="0" y2="1296"><stop offset="0" stop-color="#9fcdd2"/><stop offset="1" stop-color="#4fb0d2"/></linearGradient>`+
      `<linearGradient id="mt-rivc" gradientUnits="userSpaceOnUse" x1="0" y1="1120" x2="0" y2="1296"><stop offset="0" stop-color="#c3e2e2"/><stop offset="1" stop-color="#93d8ee"/></linearGradient>`+
      `<linearGradient id="mt-berge" gradientUnits="userSpaceOnUse" x1="0" y1="1120" x2="0" y2="1296"><stop offset="0" stop-color="#3f7257"/><stop offset="1" stop-color="#11351e"/></linearGradient>`+
      `<linearGradient id="mt-buis" gradientUnits="userSpaceOnUse" x1="0" y1="1120" x2="0" y2="1296"><stop offset="0" stop-color="#4a8364"/><stop offset="1" stop-color="#1c5230"/></linearGradient>`;
    const semis=tirage(733);
    const rang=(id,x,y,e)=>{
      let r='';
      for(let X=X0+semis()*90;X<X1;X+=(70+semis()*170)*e){
        const k=n(e*(.56+semis()*.2)), Y=n(y+e*41), m=semis()<.5?-1:1;
        r+=semis()<.5?`<use href="#mt-tam${semis()<.5?1:2}" transform="translate(${n(X)} ${Y}) scale(${n(k*m)} ${k})"/>`
          :`<g transform="translate(${n(X)} ${Y}) scale(${k})"><path d="M0 0V-14" stroke="#4a3620" stroke-width="2.6"/><use href="#mt-fjc" y="-14"/></g>`;
      }
      return r+`<g transform="translate(${x} ${y}) scale(${e})"><rect x="${n((X0-x)/e)}" width="${n(W/e)}" height="90" fill="url(#${id})"/></g>`;
    };
    const voile=`<rect x="${X0}" y="1124" width="${W}" height="192" fill="url(#mt-brume-f)" opacity=".1"/>`;
    let s=rang('mt-canopee2',37,1114,.8)+voile+rang('mt-canopee1',58,1146,.94)+voile+rang('mt-canopee2',11,1186,1.06)+voile;
    /* --- la rivière : elle sort de sous les arbres, s'élargit en venant vers nous, serpente
       jusqu'au bord du rempart. Berge sombre, eau, fil clair, reflets qui miroitent. --- */
    const fil=lisse([[110,1140,1],[82,1144,1.3],[50,1150,1.6],[26,1159,2.1],[36,1172,2.7],[58,1185,3.2],[52,1202,3.8],[34,1218,4.4],[24,1238,5],[36,1258,5.6],[47,1276,6.2],[50,1296,6.8]],4);
    const eau=(C,b=1)=>(b?`<path d="${ruban(C,1.5)}" fill="url(#mt-berge)"/>`:'')+`<path d="${ruban(C)}" fill="url(#mt-riv)"/><path d="${ruban(C.filter((_,i)=>i%2==0||i==C.length-1),.5,-.6,-.4)}" fill="url(#mt-rivc)"/>`;
    const courant=(C,larg,pas,dur)=>`<path d="M${C.map(p=>`${n(p[0])} ${n(p[1])}`).join('L')}" fill="none" stroke="#fff" stroke-width="${larg}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="5 ${pas-5}" opacity=".75"${an('mt-file',dur,0,`;--pas:-${pas}px`)}/>`;
    let reflets=['',''];
    fil.forEach((p,i)=>{if(i<3||i%2)return;const b=fil[Math.min(fil.length-1,i+1)],ux=b[0]-p[0],uy=b[1]-p[1],l=Math.hypot(ux,uy)||1,k=(i/2%2?-.35:.3)*p[2];
      reflets[i/2%2]+=`M${n(p[0]-uy/l*k)} ${n(p[1]+ux/l*k)}l${n(ux/l*p[2]*.9)} ${n(uy/l*p[2]*.9)}`;});
    const miroite=`<path d="${reflets[0]}${reflets[1]}" fill="none" stroke="#f1fdff" stroke-width="1.3" stroke-linecap="round"${an('a-lueur',3.8,0)}/>`;
    let A='';                                  /* les animations, dessinées après tout le reste */
    /* des buissons sur les berges (la rivière passe DANS la forêt), et celui d'où elle sort */
    let buis='',buisC='';
    for(const [i,c,g] of [[0,0,2.2],[3,1,1],[7,-1,.9],[11,1,1],[14,-1,.8],[19,1,.9],[24,-1,.8],[30,1,.8],[35,-1,.7],[39,1,.8]]){
      const p=fil[i],b=fil[Math.min(fil.length-1,i+1)],ux=b[0]-p[0],uy=b[1]-p[1],l=Math.hypot(ux,uy)||1,r=(2.4+p[2]*1.1)*g,d=c*(p[2]*1.25+r*.6);
      const x=p[0]-uy/l*d,y=p[1]+ux/l*d-(c?r*.25:0);
      buis+=`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/><circle cx="${n(x+r*.8)}" cy="${n(y+r*.3)}" r="${n(r*.66)}"/>`;
      buisC+=`<ellipse cx="${n(x-r*.2)}" cy="${n(y-r*.4)}" rx="${n(r*.6)}" ry="${n(r*.34)}"/>`;}
    s+=eau(fil)+courant(fil,1.5,15,1.7)+miroite+`<g fill="url(#mt-buis)">${buis}</g><g fill="#7fc070" opacity=".4">${buisC}</g>`;
    /* --- le rempart : la grande paroi qui tombe sous la forêt, en BASALTE NOIR (Gwenael,
       18/12/2026 : « toute la paroi basalte »), plissée de ravines ; la verdure s'accroche
       aux corniches par touffes, sans recouvrir la roche --- */
    const bord=x=>1294+5*Math.sin(x*.021)+3*Math.sin(x*.057+1);
    let f=`M${X0} 1440L${X0} ${n(bord(X0))}`;
    for(let x=X0+20;x<=X1;x+=20)f+=`L${x} ${n(bord(x))}`;
    f+=`L${X1} 1440Z`;
    {const q=tirage(977);let ravines='',plis='',touffes='';
      /* des contreforts clairs (triangles étroits qui s'évasent vers le bas), des ravines sombres entre eux */
      for(let x=8;x<318;){const w=10+q()*16,y=q()*56,h=150-y;
        plis+=`M${n(x+w*.4)} ${n(y)}q${n(-w*.5)} ${n(h*.5)} ${n(-w*.4)} ${n(h)}h${n(w)}q${n(-w*.2)} ${n(-h*.5)} ${n(-w*.6)} ${n(-h)}Z`;
        ravines+=`M${n(x+w+2)} ${n(q()*24)}q${n(q()*4-2)} ${n(60)} ${n(q()*5-2.5)} ${n(90+q()*50)}`;
        x+=w+6+q()*12;}
      for(let i=0;i<22;i++){const x=12+q()*306,y=6+q()*q()*118,r=3.6+q()*4.4;touffes+=`M${n(x-r)} ${n(y)}a${n(r)} ${n(r*.55)} 0 0 1 ${n(2*r)} 0q${n(-r)} ${n(r*.6)} ${n(-2*r)} 0Z`;}
      plusDefs+=`<linearGradient id="mt-rempart" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="150"><stop offset="0" stop-color="#36302f"/><stop offset=".55" stop-color="#262223"/><stop offset="1" stop-color="#2c3036"/></linearGradient>`+
        `<pattern id="mt-falaise" patternUnits="userSpaceOnUse" y="-14" width="331" height="164" patternTransform="translate(0 1290)"><rect y="-14" width="331" height="164" fill="url(#mt-rempart)"/><path d="${plis}" fill="#4a4446" opacity=".42"/><path d="${ravines}" fill="none" stroke="#0e0c0e" stroke-width="2.2" stroke-linecap="round" opacity=".7"/><path d="${touffes}" fill="#3f8a4a" opacity=".85"/></pattern>`;}
    s+=rang('mt-canopee1',22,1228,1.16)+`<path d="${f}" fill="url(#mt-falaise)"/>`;
    /* la fin de la rivière, par-dessus le dernier rang d'arbres, et ses galets */
    A+=`<path d="M27 1240l1.6 4.6M33 1255l3 4.4M43 1270l2.2 5M48 1281l.7 4" fill="none" stroke="#f1fdff" stroke-width="1.3" stroke-linecap="round"${an('a-lueur',3.8,1)}/>`;
    s+=eau(fil.slice(-13))+courant(fil.slice(-13),1.7,15,1.3)+
      `<path d="M39 1262q3.4-3.4 7 0q-3.4 2.4-7 0ZM51 1280q3-2.6 5 .4q-3 1.6-5-.4ZM30 1244q2.4-2 4.4.2q-2.4 1.4-4.4-.2Z" fill="#3a4a4c"/><path d="M38.8 1263.6q3.6 1.6 7.4-.2M50.8 1281.2q2.6 1.2 5.4-.2" fill="none" stroke="#f1fdff" stroke-width=".9" stroke-linecap="round"/>`;
    let filets='';
    for(const x of [-690,-470,-300,-150,338,520,700,880,1060])filets+=`M${x} ${n(bord(x)+11)}q${n(rnd()*4-2)} 36 ${n(rnd()*6-3)} ${n(62+rnd()*40)}`;
    /* (ces filets clairs, fins et verticaux, faisaient « pluie » devant les pitons : on ne les
       dessine plus ; le tirage reste fait pour ne pas déplacer le reste de la forêt) */
    /* le bord du plateau : la végétation déborde et retombe sur la falaise */
    let frange=`M${X0} ${n(bord(X0)-6)}`, retombe='';
    for(let x=X0;x<X1;x+=13){frange+=`q6.5 ${n(7+rnd()*6)} 13 ${n(bord(x+13)-bord(x))}`;if(rnd()<.45)retombe+=`M${n(x+rnd()*13)} ${n(bord(x)-5)}q${n(rnd()*3-1.5)} 4 ${n(rnd()*4-2)} ${n(6+rnd()*7)}`;}
    s+=`<path d="${frange}L${X1} 1284L${X0} 1284Z" fill="#215a33"/><path d="${retombe}" fill="none" stroke="#3f8a4a" stroke-width="1.7" stroke-linecap="round"/>`;
    /* --- la cascade : la roche mouillée, deux sauts, la vasque du milieu, l'eau qui file, l'embrun --- */
    /* (18/12/2026, relevé de la carte) comme au Trou de Fer : plusieurs FILETS d'eau séparés qui
       tombent sur la paroi noire, et un bassin vert-bleu au pied (au lieu d'un seul large rideau) */
    /* (Gwenael, 24/12/2026 : « j'aimerais qu'elle soit longue, pas en quatre morceaux, une seule cascade ») une seule nappe */
    const FILETS=[[50,50.6,17,25]];
    const filet=([t,b,w0,w1])=>`M${n(t-w0/2)} 1291Q${n((t+b)/2-w0/2-1.4)} 1350 ${n(b-w1/2)} 1398H${n(b+w1/2)}Q${n((t+b)/2+w0/2-1.4)} 1350 ${n(t+w0/2)} 1291Z`;
    const EAU=FILETS.map(filet).join('');
    plusDefs+=`<clipPath id="mt-chute"><path d="${EAU}"/></clipPath>`;
    /* Gwenael (18/12/2026) : « les cascades, à La Réunion, elles tombent sur des parois qui
       sont NOIRES », pas sur du vert. D'après les photos (cascade Niagara à Sainte-Suzanne,
       Grand Galet, Trou de Fer, bassin des Aigrettes) : l'eau a creusé dans le rempart une niche
       de basalte noir, en orgues (des colonnes à pans, coupées de joints), luisante d'eau près
       de la chute ; la végétation reste au bord, s'accroche aux corniches et retombe du haut. */
    {const q=tirage(5309);
      const gauche=[[-18,1290],[-24,1312],[-15,1334],[-27,1358],[-19,1384],[-31,1418]],
        droite=[[117,1290],[117,1322],[121.500,1322],[121.500,1352],[126,1352],[126,1384],[131,1384],[131,1418]];
      let niche=`M${gauche[0][0]} ${n(bord(gauche[0][0])-2)}`;
      for(let x=gauche[0][0]+8;x<=droite[0][0];x+=8)niche+=`L${x} ${n(bord(x)-2)}`;
      niche+=droite.map(([x,y])=>`L${x} ${y}`).join('')+gauche.slice().reverse().map(([x,y])=>`L${x} ${y}`).join('')+'Z';
      plusDefs+=`<linearGradient id="mt-basalte-niche" gradientUnits="userSpaceOnUse" x1="0" y1="1290" x2="0" y2="1418"><stop offset="0" stop-color="#322d2c"/><stop offset=".6" stop-color="#221e1e"/><stop offset="1" stop-color="#25303a"/></linearGradient>`+
        `<clipPath id="mt-niche"><path d="${niche}"/></clipPath>`;
      /* les orgues : des colonnes de largeur inégale, pan éclairé à gauche, pan d'ombre à droite */
      let clairs='',ombres='',joints='';
      for(let x=-34;x<136;){const w=5+q()*5,h0=1286+q()*10;
        clairs+=`M${n(x)} ${n(h0)}h${n(w*.42)}l${n(q()*1.4-.7)} ${n(1420-h0)}h${n(-w*.42)}Z`;
        ombres+=`M${n(x+w*.72)} ${n(h0)}h${n(w*.28)}v${n(1420-h0)}h${n(-w*.28)}Z`;
        for(let y=h0+8+q()*14;y<1416;y+=14+q()*26)if(q()<.6)joints+=`M${n(x+.8)} ${n(y)}l${n(w*.5)} ${n(q()*3-.6)}l${n(w*.4-1.4)} ${n(q()*2-1.6)}`;
        x+=w;}
      s+=`<path d="${niche}" fill="url(#mt-basalte-niche)"/><g clip-path="url(#mt-niche)"><path d="${clairs}" fill="#3a3a44" opacity=".32"/><path d="${ombres}" fill="#0e0e12" opacity=".4"/>`+
        `<path d="${joints}" fill="none" stroke="#0b0b0f" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`+
        /* la roche mouillée luit près de l'eau (des reflets bleutés, larges et doux) */
        `<path d="M35 1292h5L36 1406h-9ZM60 1292h5L73 1406h-9Z" fill="#7d9bb0" opacity=".16"/></g>`;
      /* la verdure qui s'accroche : touffes sur les corniches des bords, mousses en haut */
      let touffes='';
      for(const [x,y,r] of [[-18,1312,5],[-10,1334,4],[-22,1358,5.5],[-14,1384,4.4],[120,1314,5],[110,1336,4],[124,1360,5.4],[115,1386,4.6],[8,1300,3.4],[92,1302,3.6],[2,1350,3],[98,1352,3.2]])
        touffes+=`M${x-r} ${y}a${r} ${n(r*.62)} 0 0 1 ${2*r} 0q${-r} ${n(r*.7)} ${-2*r} 0Z`;
      s+=`<path d="${touffes}" fill="#3f8a4a"/>`;
      /* la forêt du plateau déborde sur le haut de la niche, sans cacher le départ de l'eau */
      let deb='';
      for(const [a,b] of [[-20,30],[70,120]])for(let x=a;x<b;x+=7){const y=bord(x)-3,h=5+q()*9;
        deb+=`M${n(x)} ${n(y)}q1 ${n(h)} 3.6 ${n(h+1)}q2.4-1 3.4-${n(h+1)}Z`;}
      s+=`<path d="${deb}" fill="#2a6a3a"/>`;}
    /* un petit arc-en-ciel dans l'embrun : il sort de derrière l'eau et se perd dans la brume */
    {const RAIES=[['#ff6b6b',52],['#ffb347',50.5],['#fff275',49],['#7bd88f',47.5],['#6ec3f4',46],['#a78bfa',44.5]];
      plusDefs+=RAIES.map(([c],i)=>`<linearGradient id="mt-arc${i}" gradientUnits="userSpaceOnUse" x1="67" y1="1368" x2="98" y2="1400"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".3" stop-color="${c}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('');
      A+=`<g fill="none" stroke-width="1.6" opacity=".55"${an('a-lueur',7,2)}>${RAIES.map(([,r],i)=>`<path d="M${n(50+r*.33)} ${n(1416-r*.944)}A${r} ${r} 0 0 1 ${n(50+r*.94)} ${n(1416-r*.34)}" stroke="url(#mt-arc${i})"/>`).join('')}</g>`;}
    s+=`<path d="${EAU}" fill="#b5e0f2"/>`+FILETS.map(([t,b,w0,w1])=>`<path d="M${n(t-w0/2)} 1291Q${n((t+b)/2-w0/2-1.4)} 1350 ${n(b-w1/2)} 1398h${n(w1*.3)}Q${n((t+b)/2-w0*.2-1.4)} 1350 ${n(t-w0*.2)} 1291Z" fill="#8fcbe6"/>`).join('');
    /* (Gwenael, 23/12/2026 : « on n'a plus l'impression qu'elle coule ») deux nappes qui tombent à des vitesses
       différentes dans la forme des filets : des paquets d'eau blanche, larges, et des creux bleus ; le dessin
       se répète tous les 48 et tous les 40, donc la boucle ne se voit pas */
    let creux='',paquets='';{const q=tirage(904);
      for(const [t,b,w0,w1] of FILETS){const x=(t+b)/2,w=(w0+w1)/2;
        for(const u of [-.36,-.17,.04,.22,.4]){const d=u*w,o=q()*40,l=n(16+q()*12);for(let y=1291-40;y<1404;y+=40)creux+=`<path d="M${n(x+d)} ${n(y+o-40)}q${n(u*2)} 9 ${n(u*3)} ${l}" stroke-width="${n(1.300+q()*.9)}"/>`;}
        for(const u of [-.44,-.27,-.07,.13,.31,.46]){const d=u*w,o=q()*48,l=13+q()*12,e=3+q()*2.600;for(let y=1291-48;y<1404;y+=48)paquets+=`<path d="M${n(x+d)} ${n(y+o-48)}q${n(e)} ${n(l*.7)} 0 ${n(l)}q${n(-e)} ${n(-l*.3)} 0 ${n(-l)}Z"/>`;}}}
    A+=`<g clip-path="url(#mt-chute)"><g fill="none" stroke="#5fb4d8" stroke-linecap="round"${an('mt-coule',.95,0,';--pas:40px')}>${creux}</g><g fill="#fff"${an('mt-coule',.72,0,';--pas:48px')}>${paquets}</g></g>`;
    /* le basculement (Gwenael, 24/12/2026 : « le passage de l'horizontale à la verticale ») : la rivière s'élargit, s'arrondit
       au bord et devient la chute, d'une seule nappe ; les mêmes filets d'eau courent de l'une à l'autre */
    plusDefs+=`<linearGradient id="mt-bascule" gradientUnits="userSpaceOnUse" x1="0" y1="1260" x2="0" y2="1318"><stop offset="0" stop-color="#6cc0dc" stop-opacity="0"/><stop offset=".2" stop-color="#6cc0dc"/><stop offset=".45" stop-color="#83cde6"/><stop offset=".66" stop-color="#b5e0f2"/><stop offset="1" stop-color="#b5e0f2" stop-opacity="0"/></linearGradient>`;
    {const bord1='M34.400 1264.800C38.600 1273 41 1281 41.400 1296',nappe1=`${bord1}L41.400 1318H58.700L58.600 1296C58 1280 52.500 1270 43.500 1257.500Z`;
      const fil1=u=>`M${n(38+u*11)} ${n(1261-u*7)}C${n(44+u*14)} ${n(1271-u*3)} ${n(50+u*16.500)} 1281 ${n(50+u*16.500)} 1298L${n(50+u*17)} 1326`;
      A+=`<path d="${nappe1}" fill="url(#mt-bascule)"/><g fill="none" stroke-linecap="round"><path d="${fil1(-.36)}${fil1(.06)}${fil1(.36)}" stroke="#5fb4d8" stroke-width="1.300" stroke-dasharray="12 8" opacity=".75"${an('mt-file',1.050,0,';--pas:-20px')}/><path d="${fil1(-.2)}${fil1(.22)}" stroke="#fff" stroke-width="1.900" stroke-dasharray="9 11"${an('mt-file',.95,0,';--pas:-20px')}/><path d="${fil1(-.07)}" stroke="#fff" stroke-width="1.500" stroke-dasharray="6 14"${an('mt-file',.95,.4,';--pas:-20px')}/><path d="M42.600 1291.500Q49 1287.500 57.200 1290.500" stroke="#fff" stroke-width="1.600" opacity=".32"/></g>`;}
    /* les éclaboussures au pied, et le bouillon blanc qui respire */
    A+=[[30,1398,-7,0],[42,1397,-4,.35],[46,1398,5,.8],[56,1397,-5,.55],[60,1398,6,.15],[71,1398,8,.7]].map(([x,y,dx,r])=>`<circle cx="${x}" cy="${y}" r="1.3" fill="#fff"${an('mt-eclat',1.1,r,`;--dx:${dx}px`)}/>`).join('')+
      `<g fill="#fff">${FILETS.map(([t,b,w0,w1],i)=>`<ellipse cx="${b}" cy="1398" rx="${n(w1*.8+1.6)}" ry="2.1"${an('mt-bout',1.3,i*.35)}/>`).join('')}</g>`;
    s+=
      /* deux rochers mouillés serrent l'eau au bord du vide */
      `<path d="M29 1295Q29 1287 35 1286Q41 1285.500 42.600 1290L43 1296Z" fill="#2f2b2c"/><path d="M31 1289.500Q33 1286.800 38 1287" fill="none" stroke="#6b7a80" stroke-width="1.100" stroke-linecap="round"/><path d="M57 1296L57.400 1289.500Q60 1284.500 65.500 1286.500Q70.500 1288.500 70 1295Z" fill="#2f2b2c"/><path d="M60.500 1288Q63 1286.200 66 1287.600" fill="none" stroke="#6b7a80" stroke-width="1.100" stroke-linecap="round"/>`+FILETS.map(([t,b,w0,w1])=>`<ellipse cx="${b}" cy="1398.6" rx="${n(w1*.9+2)}" ry="1.8" fill="#f4fcff"/>`).join('')+
      `<path d="M22 1342q3-5 7-2q-1 4-7 2ZM72 1340q5-3 7 1q-3 3-7-1ZM28 1312q2-4 5-2q-1 3-5 2Z" fill="#4f9c58"/>`;
    s+=`<ellipse cx="50" cy="1404" rx="40" ry="13" fill="url(#mt-vap)"/>`;
    const bouf=L=>L.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#mt-vap)"/>`).join('');
    A+=`<g${an('mt-embrun',5.4,0)}>${bouf([[38,1401,8],[60,1402,9],[50,1397,7]])}</g><g${an('mt-embrun',4.8,1.6)}>${bouf([[26,1402,5],[74,1402,4.4]])}</g>`;
    /* --- au bord du rempart : tamarins et fanjans semés au hasard, de tailles variées
       (rien devant la cascade ni sous le sentier ; plus petits sous la plaque du monde) --- */
    const q=tirage(4409);let arbres='',bouge=0;
    for(let x=X0+14;x<X1;x+=22+q()*46){
      const e=.74+q()*.4, y=n(bord(x)-3+q()*3), m=q()<.5?-1:1, t=q();
      if((x>-24&&x<98)||(x>222&&x<306))continue;
      const k=n(e*(x>60&&x<250?.62:1));
      if(t<.46)arbres+=`<use href="#mt-tam${t<.25?1:2}" transform="translate(${n(x)} ${y}) scale(${n(k*m)} ${k})"/>`;
      else{const ar=q()<.5?[n(4+q()*3),n(q()*4)]:null, t=`<g transform="translate(${n(x)} ${y}) scale(${n(k*.92)})">`;
        if(ar&&bouge++%2===0){arbres+=t+'<use href="#mt-fjt"/></g>';A+=t+`<g transform="translate(0 -35)"><g${an('a-ondule',ar[0],ar[1],'',aile(x-30,x+30))}><use href="#mt-fjc"/></g></g></g>`;}
        else arbres+=t+'<use href="#mt-fjt"/><g transform="translate(0 -35)"><use href="#mt-fjc"/></g></g>';}
      arbres+=`<path d="M${n(x-7*k)} ${n(+y+3)}q${n(1.600*k)}-6 ${n(4.600*k)}-5q${n(1.600*k)}-3 ${n(4*k)}-.4q${n(3.600*k)}-1 ${n(5.400*k)} 5.400q${n(-7*k)} 2.600 ${n(-14*k)} 0Z" fill="#2a6a3a"/>`;   /* le pied dans la verdure */
    }
    s+=arbres;
    /* la brume qui traîne dans la forêt, et un papangue (le busard de l'île) qui plane en rond */
    A+=`<g${an('mt-derive',44,6)}><ellipse cx="300" cy="1196" rx="130" ry="13" fill="url(#mt-vap)" opacity=".3"/></g><g${an('mt-derive',52,30)}><ellipse cx="40" cy="1262" rx="100" ry="10" fill="url(#mt-vap)" opacity=".26"/></g>`;
    /* rare : une volée d'oiseaux s'envole des arbres */
    /* LA FORÊT DES HAUTS (Gwenael, 23/12/2026 : « regarde des forêts de La Réunion typiques », « tamarins »,
       « l'oiseau bizarre, tu le refais mieux »). D'après Bélouve et la fiche des oiseaux de l'ONF : de grands
       tamarins au tronc clair, couché puis redressé, couvert de mousse et de lichen barbu, avec leurs fleurs
       jaune pâle de décembre ; des fanjans ; un tec-tec, un oiseau la vierge et une ronde d'oiseaux blancs. */
    plusDefs+=`<g id="mt-tamg"><path d="M-3 0Q-5-5-1-9Q7-15 17-17Q10-22 9-30Q8-35 4-39L6-40Q11-36 12.500-30Q14-22 22-20Q30-22 34-31L36-30.500Q33-19 25-15Q12-12 5-6Q3-3 4 0Z" fill="#a5927c" stroke="#4b3a30" stroke-width=".9" stroke-linejoin="round"/><path d="M12.500-29Q17-34 22-36M10-26Q4-29-1-28M24-19Q32-19 38-22" fill="none" stroke="#8a7763" stroke-width="2" stroke-linecap="round"/>`+
      `<path d="M-1-8.600Q7-15 17-17Q22-19 25-19" fill="none" stroke="#6fa04a" stroke-width="2.200" stroke-linecap="round"/><path d="M9.400-28Q9.600-22 14-18.600" fill="none" stroke="#7fb255" stroke-width="1.200" stroke-linecap="round"/><path d="M8-12q.6 3-.4 5M13-14.500q.8 3-.2 5.600M19-15.600q1 3 0 5M28-17.400q.8 3 0 4.600M2-28q.6 2.600-.4 4.600M32-20q.6 2 0 4" fill="none" stroke="#c9d8a8" stroke-width="1.200" stroke-linecap="round"/>`+
      `<g fill="#3f7360"><ellipse cx="3" cy="-41" rx="12" ry="4.600"/><ellipse cx="22" cy="-38" rx="11" ry="4.400"/><ellipse cx="37" cy="-33" rx="11" ry="4.400"/><ellipse cx="-4" cy="-30" rx="8" ry="3.200"/><ellipse cx="41" cy="-23" rx="7.600" ry="3"/><ellipse cx="13" cy="-46" rx="9" ry="3.600"/></g><g fill="#7fae8a"><ellipse cx="1" cy="-42.600" rx="8.600" ry="2.400"/><ellipse cx="20" cy="-39.600" rx="7.800" ry="2.300"/><ellipse cx="35" cy="-34.600" rx="7.800" ry="2.300"/><ellipse cx="-5" cy="-31" rx="5.400" ry="1.600"/><ellipse cx="40" cy="-24" rx="5" ry="1.500"/><ellipse cx="12" cy="-47.200" rx="6" ry="1.800"/></g>`+
      `<path d="M-4-42h.1M4-44h.1M16-40h.1M24-41h.1M32-35h.1M40-34h.1M10-48h.1M-7-31h.1M43-24h.1M28-37h.1" stroke="#f6e58a" stroke-width="1.900" stroke-linecap="round"/><path d="M-13 3a6 5 0 0 1 9-4a7 6 0 0 1 12 0a6 5 0 0 1 9 4q-3 3-7 1.200q-4 2.600-8 .6q-4 2.200-8 .2q-4 1.400-7-2Z" fill="#2c6b3a"/><path d="M-10 .6a5 3 0 0 1 7-1.600M1-2a5 3 0 0 1 7 1.400" fill="none" stroke="#5aa552" stroke-width="1.600" stroke-linecap="round"/></g>`;
    const fanjan=(x,y,e,a,cl)=>`<g transform="translate(${x} ${y}) scale(${e})"><use href="#mt-fjt"/><path d="M-11 3a5 5 0 0 1 8-4a6 5 0 0 1 9 1a5 4 0 0 1 6 3q-3 2.600-6 1.200q-4 2.200-8 .4q-5 1.600-9-1.600Z" fill="#2c6b3a"/><g transform="translate(0 -35)"><g${an('a-ondule',5.5,a,'',cl)}><use href="#mt-fjc"/></g></g></g>`;
    const T=(x,y,e,m)=>`<use href="#mt-tamg" transform="translate(${x} ${y}) scale(${n(e*m)} ${e})"/>`;
    s+=T(112,1212,.8,1)+T(338,1288,1.15,1)+T(-170,1290,1.1,1)+T(-640,1290,1.2,1)+T(500,1240,1,-1)+T(850,1250,1,1)+T(1080,1290,1.1,-1);
    A+=fanjan(92,1236,.72,0,'')+fanjan(322,1236,.8,2,'')+fanjan(-90,1238,.9,1,' aile')+fanjan(560,1292,1,3,' aile')+fanjan(634,1290,1.250,1.500,' aile')+fanjan(655,1293,.86,2.600,' aile');
    /* le tec-tec, tout rond, perché en haut du tamarin, qui hoche la queue ; l'oiseau la vierge, tête bleue et dos roux, sur le fanjan */
    /* (Gwenael, 23/12/2026 : « il est posé ; à un moment donné il s'envole de l'autre côté ») : perché 14 s, il file
       par petits bonds jusqu'au tamarin de gauche, y reste, puis revient */
    A+=`<g${an('mt-tectec',56,0)}><g${an('mt-tectec-r',56,0)}><g transform="scale(.95)"><g${an('mt-hoche',7,0)}><path d="M-3.200-3L-8-1.600L-7.400-3.800Z" fill="#1f1b1d"/></g><path d="M-4-3.600Q-3-7.800.8-7.600Q4-7 3.600-3.400Q2.600-.6-.6-.6Q-3.400-1-4-3.600Z" fill="#fff"/><path d="M-4.200-3.400Q-3.600-7.600-.4-7.800Q-1-4.600-4.200-3.400Z" fill="#1f1b1d"/><path d="M1-4.600Q3.800-5.400 3.400-2.800Q1.800-1.600.4-2.800Z" fill="#f08a3c"/><circle cx="1.800" cy="-8.400" r="2.300" fill="#1f1b1d"/><path d="M.6-9.400L3.600-9.200" stroke="#fff" stroke-width=".6"/><path d="M3.900-8.600L5.800-8.200L3.900-7.800Z" fill="#1f1b1d"/><circle cx="2.600" cy="-8.600" r=".35" fill="#fff"/><g${an('mt-tectec-b',56,0)}><path d="M-.6-.8V1M.8-.8V1" stroke="#1f1b1d" stroke-width=".5"/></g><g${an('mt-tectec-v',56,0)}><g${an('mt-bat',.9,0)}><path d="M-1.600-5.600C-4-10-8.600-12.400-13-11.600C-9.400-9.400-6-6.600-2.600-3.400Z" fill="#1f1b1d" stroke="#000" stroke-width=".3"/><path d="M-5.600-8.400L-8-9.600" stroke="#fff" stroke-width="1.300" stroke-linecap="round"/><path d="M1-5.800C2.600-11 6-14 10.400-14.400C8-11 5.600-7.400 2.600-4Z" fill="#2e282b" stroke="#000" stroke-width=".3"/></g></g></g></g></g>`+
      `<g transform="translate(103 1210) scale(-.9 .9)"><path d="M-3-3L-10.500-.8L-10-3.200Z" fill="#a8542a"/><path d="M-4-3.400Q-3-7 .8-7Q3.800-6.600 3.400-3.400Q2.400-.8-.6-.8Q-3.400-1-4-3.400Z" fill="#aeb6c2"/><path d="M-5-2.800Q-3.600-7.400.4-7.200Q-.4-3.800-5-2.800Z" fill="#b5612f"/><path d="M-.6-7.600Q-.8-10.600 1.800-11Q-1.600-12.400-2-10Q-1.800-8.600-.6-7.600Z" fill="#26456e"/><circle cx="1.700" cy="-8.300" r="2.200" fill="#2f5488"/><path d="M3.700-8.600L6-8L3.700-7.600Z" fill="#37b6c8"/><circle cx="2.400" cy="-8.600" r=".7" fill="#37b6c8"/><circle cx="2.400" cy="-8.600" r=".35" fill="#101820"/></g>`;
    /* rare : la ronde des oiseaux blancs, petits, gris-brun au croupion blanc, qui passent d'arbre en arbre */
    A+=evt('envol',12,`<g transform="translate(58 1196)"><g${an('mt-envol',12,0)}>${[[0,0,1,0],[-9,5,.85,.7],[-12,-5,.8,1.5],[-20,1,.9,2.1],[-24,9,.75,1.1]].map(([x,y,e,r])=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="M-2.600.4L-5.800.2L-5.600 1.600Z" fill="#6d6258"/><g${an('mt-bat',3,r)}><path d="M-.8 0Q-3-4.400-6.600-4.200Q-4-2-1.600 1ZM.6 0Q2.600-4.800 6-5Q4-2 1.600 1Z" fill="#8f8377" stroke="#4f463e" stroke-width=".4"/></g><ellipse cy=".7" rx="3" ry="1.700" fill="#b3a798" stroke="#4f463e" stroke-width=".3"/><path d="M-3-.1Q-1.800-.9-1 0L-1.600 1.800L-3 1.400Z" fill="#fff"/><circle cx="2.900" cy="0" r="1.300" fill="#a09385"/><path d="M4-.1L5.500.3L4 .6Z" fill="#4f463e"/></g>`).join('')}</g></g>`,' cache');
    /* LE PAPANGUE (refait le 23/12/2026, Gwenael : « pas du tout réussi, on le refait », « faut le faire voler, mais propre »).
       Le busard de Maillard mâle, d'après oiseaux.net et la plaquette de la DEAL : tête et dos noirs, dessous blanc, ailes
       longues et étroites, blanches dessous, le bout noir avec ses « doigts », barre noire au bord, longue queue grise,
       croupion blanc. Vu de trois quarts, comme on le voit chasser : il rase la cime des arbres, quatre coups d'aile
       lents, puis une longue glissade, les ailes relevées en V. Chaque aile tourne autour de son épaule. */
    {const aileP=`<path d="M5-1.600C3.600-6.600 0-11-4.600-13.800C-10-17-17-19.600-25.600-21L-21.800-18.200L-26-17.800L-20.800-15.600L-24.400-14.600L-18.600-13.200L-21-11.600C-15-9.600-9.600-5.600-4.600 1.400Z" fill="#fdfcf8" stroke="#2b2523" stroke-width=".7" stroke-linejoin="round"/>`+
        `<path d="M-11.600-17.400C-16-19.200-20.600-20.400-25.600-21L-21.800-18.200L-26-17.800L-20.800-15.600L-24.400-14.600L-18.600-13.200L-21-11.600L-15.400-9.400C-15-12.400-13.800-15-11.600-17.400Z" fill="#231f1f"/><path d="M-15.400-9.400C-11.400-7.200-8-3.600-4.600 1.400L-3.400.6C-6.600-4.400-10.400-8.200-15-10.800Z" fill="#4a4648"/><path d="M-9.400-10.600L-7.400-7.800M-6.400-8.400L-4.600-5.400M-3.400-6.400L-1.800-3.200" stroke="#c9ccd2" stroke-width=".7" stroke-linecap="round"/>`,
      aileL=`<path d="M4.600-2C5.600-7 8.400-11.600 12.400-14.600C16.600-17.800 21.600-20 27.600-21.200L24.400-18.600L28-17.800L23.200-16L26-14.400L21-13.600L22.400-11.800C16.400-10 10.600-6 6.400.6Z" fill="#e4e7ec" stroke="#2b2523" stroke-width=".7" stroke-linejoin="round"/><path d="M17.400-17.800C20.400-19.400 23.800-20.500 27.600-21.200L24.400-18.600L28-17.800L23.200-16L26-14.400L21-13.600L22.400-11.800L17.600-10C17.400-12.800 17.200-15.400 17.400-17.800Z" fill="#231f1f"/>`;
      A+=`<g${an('mt-chasse',46,8)}><g${an('mt-chasse-r',46,8)}><g${an('mt-plane',11.5,8)}><g transform="scale(.92)"><g${an('mt-aile-l',11.5,8)} >${aileL}</g>`+
        `<path d="M-7.400-1.600L-24-1.200Q-25.600 1-24 3.200L-7 2.600Z" fill="#c3c9d2" stroke="#2b2523" stroke-width=".6" stroke-linejoin="round"/><path d="M-12-1.200L-11.600 2.600M-16-1.200L-15.800 2.900M-20-1.200L-20 3" stroke="#878d98" stroke-width=".7"/>`+
        `<path d="M-9-1.800Q-3-4.600 4-3.800Q8.800-3.200 9.600-.8Q8.600 2.400 3 3.400Q-4 4-9 2.200Z" fill="#fdfcf8" stroke="#2b2523" stroke-width=".7" stroke-linejoin="round"/><path d="M-6.200-2.900Q-1-4.700 4-3.900L6-2.600Q0-3-6.200-1.700Z" fill="#231f1f"/>`+
        `<path d="M4.400-3.800Q7-6 10-5Q12.400-4 12.800-2Q11.400.6 8.400 1.200Q6 .6 4.400-3.800Z" fill="#231f1f"/><path d="M6.600.6l.8 1.600M4.800-.4l.6 1.800M8.400 1l.4 1.300" stroke="#231f1f" stroke-width=".7" stroke-linecap="round"/><path d="M12.300-3.400Q14.600-3 14.600-.9Q13.400-1.600 12.500-1.500Z" fill="#33383f"/><path d="M12-3.600L13.200-3.200L12.900-1.700L12.100-1.700Z" fill="#f2c23a"/><circle cx="10.600" cy="-3.200" r=".7" fill="#ffd75a"/><circle cx="10.700" cy="-3.200" r=".3" fill="#111"/>`+
        `<path d="M-3 3.300l-3 1M-1.600 3.500l-3 1.200" stroke="#f2c23a" stroke-width=".8" stroke-linecap="round"/><g${an('mt-aile-p',11.5,8)}>${aileP}</g></g></g></g></g>`;}
    /* à trouver : un gecko vert des Hauts, de profil sur sa branche, la queue en crosse (Gwenael, 23/12/2026 : « pas plus gros, plus joli » ;
       24/12 : « il est aussi gros que l'oiseau, fais-le plus petit » : deux fois moins long que l'oiseau la vierge) */
    s+=`<g transform="translate(130.400 1196.800) rotate(-15) scale(.24)" stroke-linecap="round" stroke-linejoin="round"><path d="M-7-4.200C-14-1.800-21-1.600-23.400-6.200C-25-10.400-20.400-13-18.400-10.200C-17.200-8-19.600-6.600-20.600-8" fill="none" stroke="#0f3a1c" stroke-width="4.400"/><path d="M6-4L4.600-1.200L1.800-.6M-7-4L-4.800-1.600L-8-.6" fill="none" stroke="#0f3a1c" stroke-width="3.600"/><path d="M6-4L4.600-1.200L1.800-.6M-7-4L-4.800-1.600L-8-.6" fill="none" stroke="#43b03a" stroke-width="2.200"/><path d="M-11-3.600Q-7-9.400 0-9.600Q6-9.600 9-11.600Q12-15.400 17-14.600Q22.400-13.400 24.400-9.400Q24.600-6.200 18-5.600Q12-5.200 8.600-3.400Q0-.8-11-3.600Z" fill="#6ddc46" stroke="#0f3a1c" stroke-width="1.300"/><path d="M-8-3.500Q0-1.500 8-4Q12-6 18-6.200Q22.600-6.600 23.800-8.400Q19-7 13.600-7.400Q5-4-8-3.500Z" fill="#d9f7a0"/><path d="M-7-4.200C-14-1.800-21-1.600-23.400-6.200C-25-10.400-20.400-13-18.400-10.200C-17.200-8-19.600-6.600-20.600-8" fill="none" stroke="#2fc4b4" stroke-width="2.800"/><path d="M-12-4.400Q-9-5.800-6.600-6.600L-6-4Q-9-3.400-12-3Z" fill="#6ddc46"/><path d="M9.600-4.600L12.400-2.600L15.400-1M-4-4.400L-1.400-6L.2-2.800L-2-1" fill="none" stroke="#0f3a1c" stroke-width="3.800"/><path d="M9.600-4.600L12.400-2.600L15.400-1M-4-4.400L-1.400-6L.2-2.800L-2-1" fill="none" stroke="#6ddc46" stroke-width="2.400"/><g fill="#d9f7a0" stroke="#0f3a1c" stroke-width=".5"><circle cx="17.200" cy="-1.800" r="1.200"/><circle cx="17.400" cy=".4" r="1.200"/><circle cx="15.400" cy="1.200" r="1.200"/><circle cx="-3.800" cy="-1" r="1.100"/><circle cx="-2.800" cy=".8" r="1.200"/><circle cx="-.6" cy="1" r="1.100"/></g><g fill="#e2303a"><ellipse cx="-5.600" cy="-6.900" rx="1.100" ry=".8"/><ellipse cx="-2" cy="-8" rx="1.300" ry=".8"/><ellipse cx="2" cy="-7.900" rx="1.300" ry=".8"/><ellipse cx="5.800" cy="-8.300" rx="1.200" ry=".8"/><circle cx="3.800" cy="-6" r=".7"/><circle cx="9.400" cy="-9.400" r=".9"/></g><circle cx="17" cy="-11" r="3" fill="#ffe27a" stroke="#0f3a1c" stroke-width=".8"/><circle cx="17.400" cy="-10.900" r="1.900" fill="#141018"/><circle cx="18.100" cy="-11.700" r=".75" fill="#fff"/><path d="M17.600-7.300Q21-6.600 23.400-8.600" fill="none" stroke="#0f3a1c" stroke-width=".9"/></g>`;
    /* LE PIQUE-NIQUE CRÉOLE du dimanche (Gwenael, 23/12/2026) : le kiosque en bois à six pans, toit de bardeaux à deux étages, table et
       bancs ; à côté, le foyer en pierre de lave, sa grille et ses deux marmites en alu (photos : cartedelareunion.fr, « Le pique-nique créole »). 24/12 : « il est au milieu de tout, mets-le plus à droite » : dans la
       clairière de l'autre côté du chemin, loin du gecko et des oiseaux */
    {
      const N='#2a1a12',gens=(x,y,e,c,p,plus='')=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="M-1.100-5V0M1.100-5V0" stroke="#2f2a3a" stroke-width="1.700" stroke-linecap="round"/><rect x="-2.600" y="-12.600" width="5.200" height="8.200" rx="1.800" fill="${c}" stroke="${N}" stroke-width=".5"/><use href="#mt-chemise${(c.charCodeAt(2)+c.charCodeAt(3))%7}"/><circle cy="-15" r="2.500" fill="${p}"/>${plus}</g>`,
        assis=(x,c,p,h)=>`${h?`<circle cx="${x}" cy="-15.400" r="2" fill="${p}"/><path d="M${n(x-2)}-15.600a2 2 0 0 1 4 0Z" fill="${h}"/>`:''}<rect x="${n(x-2.200)}" y="-13.400" width="4.400" height="6.600" rx="1.600" fill="${c}" stroke="${N}" stroke-width=".4"/><path d="M${n(x-2)}-12L${n(x-3)}-9.600L${n(x-.9)}-9.200M${n(x+2)}-12L${n(x+3)}-9.600L${n(x+.9)}-9.200" fill="none" stroke="${p}" stroke-width="1.050" stroke-linecap="round" stroke-linejoin="round"/>${h?'':crane(x,-14.700,.8)}`,
        marmite=(x,e,t='')=>`<g transform="translate(${x} -9.600) scale(${e})"><path d="M-3.600-4H3.600L3.200-.6Q0 .4-3.200-.6Z" fill="#c9ced6" stroke="${N}" stroke-width=".6"/><path d="M-3-3.200L-2.700-1" stroke="#fff" stroke-width=".8" stroke-linecap="round"/><path d="M-4.300-4H4.300" stroke="#eef1f5" stroke-width="1.200" stroke-linecap="round"/><path d="M-3.400-4.500Q0-6.400 3.400-4.500Z" fill="#aab1bc" stroke="${N}" stroke-width=".5"/><circle cy="-5.900" r=".7" fill="${N}"/>${t?ecrit(.2,-1.500,t,1.150,'#3a1d12'):''}</g>`;
      const ICI='<g transform="translate(150 -19)">';
      s+=ICI+`<g transform="translate(194 1204) scale(.72)" stroke-linejoin="round"><path d="M-44 1Q-40-5-22-5.600Q4-7.600 24-4.600Q32-2 27 2.600Q8 7-16 5.600Q-40 5.600-44 1Z" fill="#8a5a3c"/><path d="M-38 2Q-20-1-4 3M4 4Q14 2 24 1.600" fill="none" stroke="#6d432b" stroke-width=".9" stroke-linecap="round"/>`+
        /* le kiosque : dalle, poteaux du fond, la table et ceux qui mangent, garde-corps, poteaux de devant, toit */
        `<path d="M-15-1.600L-9-4.400H15L21-1.600L16 2H-10Z" fill="#b08a62" stroke="${N}" stroke-width=".6"/><path d="M-7-4.400V-20M13-4.400V-20" stroke="#5a3822" stroke-width="1.700"/>`+
        assis(-1.500,'#ff8a2a','#8a5a3a','#2a1a16')+assis(8,'#2fb3b0',PEAU_G,'')+
        `<path d="M-5.400-8.800H11.600" stroke="${N}" stroke-width="2.600" stroke-linecap="round"/><path d="M-5.400-8.800H11.600" stroke="#c08a54" stroke-width="1.500" stroke-linecap="round"/><path d="M-1.400-8V-2.600M7.600-8V-2.600" stroke="#7a4f2e" stroke-width="1.300"/><path d="M-4-4.600H10.400" stroke="#9a6a3e" stroke-width="1.500" stroke-linecap="round"/><path d="M1.600-10.200h3.200" stroke="#fff" stroke-width="1.100" stroke-linecap="round"/><path d="M2-10.900h2.400" stroke="#ffc23a" stroke-width=".9" stroke-linecap="round"/>`+
        `<path d="M-10 1.400V-20M16 1.400V-20M-15-1.600V-19.600M21-1.600V-19.600" stroke="${N}" stroke-width="2.900"/><path d="M-10 1.400V-20M16 1.400V-20M-15-1.600V-19.600M21-1.600V-19.600" stroke="#8a5a34" stroke-width="1.800"/><path d="M-14.600-7.600L-10.400-5.600M-14.600-2.400L-10.400-5.400M20.600-7.600L16.400-5.600M20.600-2.400L16.400-5.400" stroke="#8a5a34" stroke-width="1"/><g class="dt"><path d="M-10.200-18v5M-9.700-11v6M15.800-17v6M16.300-9v5M-14.900-17v4M21-15v6" stroke="#5a3822" stroke-width=".25"/><path d="M-4.500-9h15M-3.500-8.500h12" stroke="#8a5a34" stroke-width=".18"/><path d="M-6-1h22M-8 .5h24" stroke="#7a5a3c" stroke-width=".25"/></g>`+
        `<path d="M-19-18.600L-6.400-28H12.400L25-18.600L16.600-16.600H-10.600Z" fill="#9a948c" stroke="${N}" stroke-width=".8"/><path d="M-10.600-16.600L-3-28H9L16.600-16.600Z" fill="#b8b1a6"/><path d="M-12.400-19.600H18.400M-10.400-22.200H16.400M-8-25H14" stroke="#7d766d" stroke-width=".6"/><path d="M-6.400-17V-19.400M0-17V-19.400M6-17V-19.400M12-17V-19.400M-3-19.800V-22M3-19.800V-22M9-19.800V-22M0-22.400V-24.800M6-22.400V-24.800" stroke="#7d766d" stroke-width=".5"/>`+
        `<path d="M-6-27.400L3-34L12-27.400Q3-25.800-6-27.400Z" fill="#a8a196" stroke="${N}" stroke-width=".8"/><path d="M-1.600-27L3-33.400L7.600-27Z" fill="#c6bfb3"/><path d="M-3-28.600H9M-.4-30.600H6.400" stroke="#7d766d" stroke-width=".5"/></g>`+
        /* le foyer en pierre de lave et la cuisinière */
        `<g transform="translate(170.500 1204.600) scale(.72)" stroke-linejoin="round"><path d="M-9.500 1V-10.500L-6.500-12.500H8L10.500-10V1Z" fill="#4c4650" stroke="${N}" stroke-width=".7"/><path d="M-6-3V-9.500H7.500V-3Z" fill="#1c141a"/><path d="M-5-3Q-4-6.600-2.800-4.600Q-1.600-8.600 0-5Q1.400-8 2.600-4.800Q4.400-7.600 6.400-3Z" fill="#ff7a1e"/><path d="M-3.400-3Q-2.400-5 -1.400-3.600Q0-6 1.200-3.600Q2.800-5.400 4.400-3Z" fill="#ffd84a"${an('mt-scintille',1.700,0)}/><path d="M-6.600-2.600L6.800-3.400M-5-3.600L5.600-2.200" stroke="#7a4a2a" stroke-width="1.200" stroke-linecap="round"/><path d="M-8-9.500H9" stroke="#8d8791" stroke-width=".9"/><path d="M-9.300-2.200H10.300M-5-2V.8M1-2V.8M6-2V.8" fill="none" stroke="#2f2a34" stroke-width=".7"/>`+
        marmite(-3.400,.95,'RIZ')+marmite(4.800,.8,'ROUGAIL')+`</g>`+
        gens(158.500,1205.400,.66,'#e0324b','#c98d5e',`<path d="M-2.700-15.400a2.700 2.700 0 0 1 5.400 0Z" fill="#2a1a16"/><circle cx="-2.600" cy="-16.200" r="1.300" fill="#2a1a16"/><path d="M1.600-11L6-9.600L9.600-13.400" fill="none" stroke="#c98d5e" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.600-13.400L12.600-15.600" stroke="#d9a35e" stroke-width=".9" stroke-linecap="round"/><path d="M-1.600-10H1.800L2.200-4.600H-1.600Z" fill="#fff3d8"/>`)+`</g>`;
      /* grand écran : à gauche, un autre abri, différent (Gwenael, 24/12/2026 : « tu pourrais mettre un autre kiosque sur la gauche ») :
         un toit de tôle rouge à deux pans, une partie de dominos, une glacière, un hamac entre deux troncs */
      s+=`<g transform="translate(-352 1204) scale(.8)" stroke-linejoin="round" stroke-linecap="round"><path d="M-46 1Q-38-5-20-5.600Q8-7.400 28-4.600Q42-2 38 2.800Q10 7-16 5.800Q-42 5.800-46 1Z" fill="#7a6a44"/><path d="M-34 2.600Q-14 0 4 3.200M10 3.600Q22 2 30 2" fill="none" stroke="#5f5234" stroke-width=".9"/>`+
        `<path d="M-14-3V-19M20-3V-19" stroke="#5a3822" stroke-width="1.700"/>`+
        [[-4,'#ffd23a','#8a5a3a'],[4,'#e0324b','#c98d5e'],[12,'#ffffff','#5e3a24']].map(([x,c,p],i)=>`<rect x="${x-2.300}" y="-12.800" width="4.600" height="6.600" rx="1.600" fill="${c}" stroke="${N}" stroke-width=".4"/><circle cx="${x}" cy="-14.900" r="2.100" fill="${p}"/>`+(i===1?`<path d="M${x-4}-15.400h8l-1.800-.9q-2.200-2.900-4.400 0Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/>`:`<path d="M${x-2.100}-15.100a2.100 2.100 0 0 1 4.200 0Z" fill="#2a1a16"/>`)).join('')+
        `<path d="M-8-8H16" stroke="${N}" stroke-width="2.700"/><path d="M-8-8H16" stroke="#b07a48" stroke-width="1.600"/><path d="M-4-7V-1.600M12-7V-1.600" stroke="#7a4f2e" stroke-width="1.400"/><path d="M0-9.200h1.600M2.200-9.200h1.600M4.400-9.200v-.9M5.400-9.200h1.600" stroke="#fff" stroke-width=".8" stroke-linecap="butt"/>`+
        `<path d="M-17 2V-19M23 2V-19" stroke="${N}" stroke-width="2.900"/><path d="M-17 2V-19M23 2V-19" stroke="#9a6a3e" stroke-width="1.800"/><path d="M-23-18.400L-16-27.600H22L29-18.400Z" fill="#c9423e" stroke="${N}" stroke-width=".9"/><path d="M-19-18.800L-12.600-27.200M-13-18.800L-7.600-27.200M-7-18.800L-3-27.200M-1-18.800L1.600-27.200M5-18.800V-27.200M11-18.800L8.600-27.200M17-18.800L13.600-27.200M23-18.800L18.400-27.200" stroke="#7a1f1e" stroke-width=".45" opacity=".6"/><path d="M-15.600-27.400H21.600" stroke="#f0b0a4" stroke-width=".9"/>`+
        `<path d="M27.500 1v-4.600h7.600V1Z" fill="#2f7fd0" stroke="${N}" stroke-width=".5"/><path d="M27-5h8.600v1.500H27Z" fill="#fff" stroke="${N}" stroke-width=".5"/>`+
        `<path d="M-50 3Q-49-10-51-22M-27 2.600Q-28-8-26-21" fill="none" stroke="#6a5240" stroke-width="2.600"/><path d="M-51-27a9 5 0 1 0 .1 0ZM-26-26a9 5 0 1 0 .1 0Z" fill="#4f7a45"/><path d="M-50-11Q-38-1-27.500-11Q-38-5-50-11Z" fill="#ff8a5c" stroke="${N}" stroke-width=".5"/><path d="M-44-7.600Q-38-5.400-33-7.800" stroke="#fff" stroke-width=".7" fill="none"/><circle cx="-32.600" cy="-9.300" r="1.900" fill="#8a5a3a"/><path d="M-34.400-9.700a1.900 1.900 0 0 1 3.600-.5Z" fill="#2a1a16"/></g>`;
      s+=panneau(371,1187.500,['‹ BÉLOUVE','TROU DE FER ›'],.9);
      /* les plantes des Hauts : goyaviers, bambous, arums au bord de l'eau, longoses */
      for(const [id,x,y,e,m] of [['goyavier',205,1209,.72,1],['goyavier',384,1168,.5,-1],['bambous',244,1243,.62,1],['arums',72,1183,.62,1],['arums',57,1217,.8,-1],['longoses',168,1212,.62,1],
        ['goyavier',-120,1206,.8,-1],['bambous',-300,1240,.8,-1],['longoses',-205,1210,.75,1],['arums',-420,1212,.9,1],['goyavier',-560,1200,.7,1],['bambous',-690,1238,.7,1],
        ['longoses',436,1216,.8,-1],['bambous',586,1240,.75,1],['goyavier',740,1204,.85,1],['arums',908,1218,.9,-1],['longoses',960,1206,.7,1],['goyavier',1080,1212,.75,-1]])s+=plante(id,x,y,e,m);
      for(const [x,ret] of [[168,0],[174,2]])A+=ICI+`<circle cx="${x}" cy="1192" r="2.200" fill="#fff" opacity="0"${an('mt-fumet',4.2,ret)}/></g>`;
    }
    return s+A;
  };
  /* ===== LES PITONS : le cirque de Cilaos, au pied du Piton des Neiges ===== */
  /* Gwenael (17/12/2026) : « à La Réunion il n'y a pas de neige », « une chaîne de montagnes
     qu'on verrait depuis Cilaos », puis « tes montagnes, elles sont pas jolies ». D'après
     les photos prises de Cilaos : des remparts PLISSÉS par les ravines (une arête claire,
     un pan à l'ombre, comme un rideau), un massif énorme au sommet presque plat, les trois
     dents des Salazes, des pitons verts très raides, la forêt sur les pentes et le village
     sur son plateau, avec ses petites cases. Lumière du matin, venue de gauche ;
     le haut du grand massif prend le soleil (ocre rose, pas de neige). Des nuages
     s'accrochent à mi-pente et dérivent ; des pailles-en-queue tournent devant la paroi. */
  /* LE VRAI RELIEF DU CIRQUE DE CILAOS, vu du village (Gwenael, 23/12/2026 : « ça fait pas très La Réunion au niveau des
     reliefs, regarde une carte des reliefs de Cilaos »). Calculé à partir des altitudes (Terrain Tiles, 19 m par point)
     par soley-audit/retouches/carte-suite/relief-cilaos/ : ne pas retoucher à la main. De gauche à droite : la sortie du
     cirque, le Grand Bénare, le col du Taïbit, les Salazes et le Gros Morne, le Piton des Neiges, puis le rempart de
     Kerveguen. Cinq plans du plus loin au plus près : [silhouette, pans à l'ombre, pans au soleil]. */
  const CIRQUE={b:[["M312 1342l2 0 4 1 8 4 12 2 10 4 6 0 6 1 2 1 7 1 5 3 14 4 6 1 7 3 7 1 8 3 8-1 7 2 11 0 8 1 11-2 33 14 12 1 16 5 10-1 8 2 3 0 7 1 22 1 12 0 4-1 6 3 4 0 12 3 9 1 25 0 8-1 5 1 7-1 12 1 6-1 5 0 5-2 18 1 22-14 6 0 10 1 11-2 12 1 5-4 5-1 5 1 8-2 4 1 6-1 14 6 4 3 4 5 5 2 10 2 5 2 8 0 6 3 7 2 3 3 4 0 8 1 4-2 3 0 11 3 8-1 4 0 8 2 7 4 9 1 4 3 8 0 9 5 6 1 6 4 3 4 13 4 8 1 7 5 4 2 6 4 18 4 3 0 5 3 4 0 8 0 11 3 5 1 14-2 6 2 34-1 8 3 13-1 3 0 6 4 15 16 3 0 6-2 6 2 2 0 4-3 4-1 5 1 3 2 4 0 0 51-2000 0 0-88 4 2 7 4 12 3 9 1 5 3 3 0 8 0 12 3 4 1 14-2 6 2 34-1 4 1 5 2 13-1 6 2 5 4 10 11 3 3 3 0 5-2 6 2 2 0 8-4 4 0 4 3 6 1 6 7 3 4 6 6 1-1 4-4 2-1 2 1 4 6 1-4 3-3 4-1 1-7 5-6 6 3 4-3 3 0 5 4 2 5 5 5 4 1 6-2 5 1 2-1 8-1 4-1 6-4 4-1 6 0 4 3 5 1 5-2 4-5 7-4 7-1 12-3 8-4 5-4 5-1 6-4 4 0 4-3 7-2 9-1 9-5 5-1 8-5 4 0 18-3 6 0 6-2 8 0 12-2 4-1 4 0 16-6 12-1 5-3 9 1 8 2 8-2 10 0 11-2 6 1 3-1 10 1 4 1 10-1 9-7 7-2 6 1 7-2 13 0 9-2 5-3 18-6 14-5 11-2 3-3 2-2 4-1 4 1 3-3 3-1 7 1 4 3 2 4 3 2 5 8 4 14 3 3 2 2 10 2 3 5 3 2 14-2 8 3 19 0 9-4 4 0 4 1 4 3 9 2 15-2 8 1 8-4 10-1 8-3 8 2 3 0 2-2 3-4 4-4 5-4 15-5 8-6 5 0 3-5 8-7 2-5 6-5 5 1 7 3 3-1 4-5 9 1 6 2 10 1 5 5 5-1 9-5 2-2 3 0 6 0 6 3 4-3 5-1 17-15 6-4 4-4 10-6 4-2 4 0 10-4 4 1z","M-180 1418l4 0 1 2-2 13-2 3-5-5-1-1 1-10 2 0zM-218 1424l8 0 2 3-1 6-5 3-1 2 2 2-3 2-2-1-4-3-4 1-1-7 1-7zM-193 1424l1 0-2 3 0 1 3 4-1 4 1 2-1 2-2-3-4-4 0-2 3-5zM-286 1430l2-1 2 1 3 4 1 8 0 4-4 2-4 0-3 2-4-1-3 3-2 1-1-2 1-5 2-1 3 0 3-4 2-5-1-3zM-295 1430l1 0 1 5-1 7-2 1-4-3-2 6-4 3-2 1 1-6 7-4 2-6zM-318 1437l2 0 2 0 2 6-1 2-2 1-1 4-2 1-1-1-1-3-3 0 0-3-2-4 1-3 2 0 2 2zM-257 1438l5 5 3-2 1 7 0 1-4-3-3 0-1-1-3-5zM-274 1442l1 0 1 2 0 5 3 3 3 1 5 6-1 2-2 1-3-5-3-2-3-1-2 0 1-5-1-3zM-329 1443l1 1 0 2 1 5-3 4-2-6zM-359 1446l1 0 3 3 1 3 0 4-4 3-4-3-1-4 1-2zM-377 1450l3 0 4 2 3 0 2 8-3 0-2 2-6-2-1-2-2-6zM-346 1450l2 2 0 4 7 6 0 8 2 10-14-10 1-6-3-11 0-1zM-301 1452l1 0-1 4 1 2 4-4 4 1 1 1-5 6-6 1-2 1 2-2zM-288 1454l2 0 3 4 1 0-2 2-2 0-4-4zM-316 1456l2 0 3 7 3 1 1 2 2 1 1 3 2 0 0 1-2 2-1 1-7-3-2 4-3 3 1 2-4 2-2 1-9 0 0-4 4 3 9-4 2-7-2-1-2 3-4 1-1 1-3-3-2 2-3-2 0-3 2-6 1 0-1 1 3 4 2-4 4-2zM-405 1457l6 1 6 2-5 7-1 0-3-4-5 0-1 1-1 2 3 2-3 5-2 5-4 4-4 0-4-3-3 1-2-3-2 0-2 2 1 3-4 8-3 3-4-2-1-2 3 0 0-1 1-5 3-6 8-11 2 0 3 2 5-4 4 0 2-3 5-2zM-439 1472l1 0-1 2-3 2-4 4-2 0 3-4zM-558 1478l2 2 1 2 0 10-1 4-5-3-1-4 1-7zM-547 1484l1-1 2 1 1 6 4 6 2 8 1 10 0 2-2-1-4 1-4 2-4-2 0-25zM-473 1490l1 0 2 0 1 8 3-1 6 1 2 2-4 4-6 4-4-2 0-3-3-5-1 1-2 5-4 2-4 5-1 5 1 1 2 0 4-6 4 3-4 6-2 4-6 5-1 0 1-9-2-2-2-10-2 1 1 3-1 1-1-1-1-3-2 3-4 1-3 3-3 0 0-2 3-6 7-2 2-6 1-1 2 0 5 3 1-5-3-3 0-1 2-1 3-2 1 1 4 0 4 2zM-505 1494l4 0 1 1 1 1-1 3-3 1-3 4-4 1-1-3 0-2zM-522 1517l2 0 2 3 4 0 0 2-3 6-2-2-3 0-4-1-3-4 1-1z","M-132 1404l1 0-13 9-11 4-3 4-1 0-1-3-2 0-3 6 1 4-8 8-3 6-3 3-1-1-1 1-6-2 8-4 5-8 3-1 2-3 1-3-1-1-3 0-1 1-1-1 4-5 1-3-2-1-3 2-2-1 0-1 5-1 14 0 6-2 3 0 5-3 8-2zM-182 1414l6 1-5 2-2-1-3 3-4 0-6 5-3 4-2 3 1 4-2-1-4 1-3 3 0-2 2-2 1-3 4-1 1-4-1-3 4 0 9-7zM-278 1424l8 0 2 0 2 1 6 1 5-1-3 2-4-1-2 1-3-2-2 1-1-1-6-1-2 1-4 3-4-1-4 2-4-2 5-1 6 1 2-1zM-296 1428l1 0-5 4-3-1-4 2-2 0-1 3-1 1-3-2-4 0-2 2-3-2-5 1-4 4-4-1-4 3 0 2 4 6 4 6 2 1 4 0 4 1-2 2-4 0-6-2-4-7-7-7-3 0-3 1-1 3-6-4-5 1-2 1 0 2-3 0-2 2-5-3-11 2-2 1 0 2 3 4 0 2-1 0-4-2-6 0-9-1-4 3-6 3-6 1-3 3-5-2 1-1 4 0 6-4 4 0 4-3 2 0 5-2 9-1 9-5 5-1 8-5 4 0 18-3 6 0 5-2 9 0 2-1 10-1 3-1 7-1zM-236 1428l1 0 0 6-1 3 0 3 0 2 2 4-1 4 3 2 0 1 2-1-1-3 1-2 4 3 4-2 2 1 3-4 2-1-2 4-9 10-4 0-4-3-5 0 1-3-1 0-1 0-1 2-3-1-4 1 0-2 3-4 1-3 3-3 0-4zM-269 1432l1 0 0 3 1 3-1 4 1 4-1 1-2-5zM-266 1438l2 0 2 0 4 9-6-2 0-3zM-230 1439l2 0 2 2 4 1 2 3-2 0-3-2-3 0-3-3zM-285 1450l5 0 1 4-1 0-6-2-4 1-2-1 4-1zM-444 1471l3 0-6 3-4 6 1 2 3 1-1 5 2 2 0 2-6 2-3 3-1-1-8-2-1-1 1-2 5-1 0-4-1-2-6-1-2 1 0 3-5 0-5 3-4-2-2-1-6-3-6-1 4-1 5-1 1 1 4 3 6 1 1-1 3-1 4-5 7-4 7-1 8-2zM-612 1475l6 1 2 2 6 1 7 7 2 4 6 6 1 0 2 2 4 2 1 0 0-2-1-4-2-3 3-1 4 7 1 0 3 1-3 4 0 3 4 2 3 1 2 8-5 1-7 4-6-1-2-2-5-10-4-3-4-1-2-2-5-11-3-3-3-4-6-5-5-1zM1187 1475l5 0 4 3 4 0 0 16-2-3-2-2-5-7-5-3-5-1zM-556 1476l6 3 4-3 3 0 5 4 2 4 6 6 3 2 5-3 4 0 2 2 1-2 8-1-3 3-6 0-1 3 5 2 1 1-3 2-6 0-2 1-1 2 0 2 3 6 0 1-3 1-4 0-3-3-2 10-2-1-3-22-5-8-3-9-1-1-2 2-4 2-5-5zM-563 1494l4 3 0 1-1 2-7-2 2-2zM-501 1514l4 1 2 5 5 2-1 5-1 2-24 0 2-3 2-2 2-3 8-3zM-502 1518l-2 2-3 0-2 4 3 1 7-1 0-2 0-2z"],["M312 1342l2 0 4 1 8 4 12 2 10 4 6 0 6 1 2 1 7 1 5 3 14 4 6 1 7 3 7 1 8 3 8-1 7 2 11 0 8 1 11-2 33 14 12 1 16 5 10-1 8 2 3 0 7 1 22 1 12 0 4-1 6 3 4 0 12 3 9 1 25 0 8-1 5 1 7-1 12 1 6-1 5 0 5-2 18 1 22-14 6 0 10 1 11-2 12 1 5-4 5-1 5 1 8-2 4 1 6-1 14 6 4 3 4 5 5 2 10 2 5 2 8 0 6 3 7 2 3 3 4 0 8 1 4-2 3 0 11 3 8-1 4 0 8 2 7 4 9 1 4 3 8 0 9 5 6 1 6 4 3 4 13 4 8 1 7 5 4 2 6 4 18 4 3 0 5 3 4 0 8 0 11 3 5 1 14-2 6 2 33-1 5 1 4 2 12-1 4 0 4 2 4 4 10 11 3 3 3 0 6-2 6 2 8 0 6 4 8 10 0 36-1687 0 5-5 2-4 5-6 14-10 5-5 4-1 6-3 8-2 3-3 3-6 2-3 8 0 4 1 3 0 4-4 5-10 2-1 6 0 6-7 4 0 10 3 6 0 2-1 2-2 4 0 2-1 4 0 3 1 1 2 5 8 10 7 5 4 4 2 8 0 4-2 7-6 2-1 2 0 3-1 6-7 2 0 6-5 6-1 10-6 6 2 5 6 4 2 5-4 6-6 3-1 1 0 4 2 6 0 4 3 4 0 8-9 5-7 7-7 2-1 3 1 7 5 5 1 6 4 5 0 2-3 7-9 5-5 2-4 8-7 10-4 16-10 3 0 15-6 11-2 3-3 2-2 4-1 4 1 3-3 3-1 7 1 4 3 2 4 3 2 4 6 6 17 4 4 10 2 3 5 3 2 14-2 8 3 19 0 9-4 4 0 4 1 4 3 8 2 16-2 8 1 8-4 10-1 8-3 8 2 4 0 7-10 6-4 15-5 8-6 5 0 3-5 8-7 2-5 6-5 5 1 7 3 3-1 4-5 9 1 6 2 10 1 5 5 5-1 9-5 2-2 3 0 6 0 6 3 4-3 5-1 17-15 6-4 4-4 10-6 4-2 4 0 10-4 4 1zM-800 1442l4 1 7 4 12 3 9 1 5 3 3 0 8 0 12 3 4 1 14-2 6 2 33-1 5 1 4 2 12-1 4 0 4 2 5 4 10 11 3 3 3 0 5-2 6 2 8 0 3 1 4 3 3 6 3 2 5 11 2 2 4 1 3 2 6 11 2 2 3 1 3 0 7-4 8-2 2-2 10 4 4-1 4 0 2 2 4 0 6 7 4 1 3 0 2 3-283 0z","M-79 1387l6 0 5 5-6 1-4-1-2-2zM-91 1392l4 0 1 2 0 2-2 1-2-1-2-2zM163 1392l1 1 1 1 1 8 3 4 2 6-4 3-1-7-2 4-1-1 0-6-1-5zM-67 1395l2 0 5 7 3 8 2 8 3 3-4 5 3 1 6-3 1 1 2 3 3 0 1-1 2 1-2 2-1 4-3 1-4 5-2 4-2 2-5-1-3 3-6-2-4 0-5-6-3-2-1-5 2-7-3-5-2 1-4 9-4 4-10-11-5-10-3-4 1 0 3 1 3 3 1-6 9-7 3-1 4 2 6-3 3 3 3 0 2-1-1-3 3-1zM156 1399l1 1 2 10 0 2-3 0-2-3-1 3-1-2 0-2 2-2zM-105 1400l1 0 0 1-4 6-2 1-2-1 0-1 4-5zM-151 1418l1 1 1 5-3 4 0 4 4-4-1-4 2-3 1-1 3 0 0 3-2 4-1 4-4 4-4 1-1 2-3 2-2 6-4 4-4 6-1 2-7 5 5-13 2-4 5-5 2-5 5-3-1-1-5 0 1-4 2-3 4-1 2-5zM-203 1434l3 2 6 3 1 3 1 1 3-1 2 1 2 3-1 7-2 3-4 0 2 4-3 4-9 3-6-1-2-2-2 0-6 3 0-3 3-2 0-4 4-2-4-2-1-3 4-7 5-4zM-275 1454l2 0 6 3 4 5-3 4 0 1 5 5-1 2-2 4-9 5-18 1-6 4-6 0-1 2 2 2 0 2-8 6-4 0-7 3-5 1-2 1-4-3-7-3 0 3-3 1-12-1-11-13 0 3 1 5-4-3-4 0-4 2 1 3 5 3 1 5-3 1-3 2-5 2-4 4-2 0 0-3-12-1-1 1 0 3-2 1-7-6-2 0-3 2-2-1-6-5-3 2-6-2-5 0-12 7-3 10-2 2-3 2-1 1-31 0 5-5 2-4 4-6 9-7 5-3 6-5 4-1 7-4 7-1 3-3 5-9 9 0 2 1 4 0 4-4 2-5 3-5 8-1 6-7 5 0 6 2 8 1 1 1 4-4 4 0 2-1 6 2 3 1 4 9 10 6 5 4 4 2 8 0 4-2 7-6 2-1 3 0 2-1 4-6 5-1 5-5 4-1 2 0 2-2zM-384 1465l-2 3 3 4 5 2 0-5-3-1-2-3zM-332 1489l-1 1 3 2 1 3 4 3 5 1 2-4 7-1-5-3-8-1-6-1zM-249 1457l3 0 4 3 4 1 2-2 2 0 1 1-1 4 0 1 6 1 3-2 1 2-4 3-3 5 0 6-2 3-9 0-4 7-7 2-5 6-6-1-2-3 0-6 2-2 2-6 10-14-2-2zM-214 1468l2-1 4 3-3 6-7 3-3 0 0-1 1-2 8-6 0-1-2-1zM-226 1494l8 0-3 2-1 4-5 1-3 1-2 0-3 1-2 0-1-1 6-6zM-436 1511l4 0 4 5-3 2-5 0-2-3zM-376 1514l2 0 0 3-9 2 2-4z","M177 1380l1 0 0 6 1 4-1 3-2 1-2-2 0-6-3-1zM158 1382l1 0-2 6 1 5-5-2-3 1-2 6-2 0-4 4-2 1 1-5 7-6 2-1 1-5zM193 1390l1 0 1 1-1 2-2 2-2 3-1-2 0-2zM-96 1398l1 0-2 4-5 4-1 0 1-4zM134 1404l0 3-4 4-2 0-2-1-4 3-2 0-2 5-9 6-5 5-6 3-1-4 3-2 1-4 5-4 8-5 15-6zM967 1426l1 1 4 4 4 1 9 3 2 0 6 1 7 5 4 2 6 4 3 0 14 4 4 0 5 3 12 0 3 1 3 0 5 2 5 1 4-1 11-1 4 2 21 0 1 9 3 6 2-1 3-3 1-3-1-5-3 0-3-3 11-1 4 1 4 2 2 0-1 4 1 6-1 4 5 13-4 10-2-3-4-12-3-2-3 0-2 1-4-6 0 1 4 17 3 0 1 0 3 3 3 5 3 1 2 4-5-1-6-3-4-1-1-5-5-4 0 8-6 0-7-2-10-2-3-2-5 0-7-3-2-2 2-2 0-4-4-9-1 6 2 8-3-4-4-2-2-3-3-3-7-3-4 0-4 2-11-3-5 1-6-3-4-3-6 0-5 5-5 3-9-11-8-11-5-11-4-5-2-5zM1061 1463l-1 7-2 0-1 2 1 3 2-1 2 3 1 2 1-3-1-4 0-6zM1088 1458l-3 14 3 6 2 2 0-4 1-8zM1096 1460l0 2 0 4-1 6-2 6 0 5-1 3-1 5 1 1 4 2 0-1 1-7 2-8 1 1 2 8 4 1 0-2-2-12-6-6 0-6zM68 1430l1 0-3 7 5 0-1 2-4 2-4 1 4-4-5 0-3 4 0 1 2 1 0 1-5 2-7 1 3-2 3-5 5-5-1-2 4-1zM-800 1442l4 1 7 4 3 0 14 4 4 0 4 3 12 0 4 1 2 0 6 2 4 1 4-1 12-1 4 2 2 0 0 14 4 9 1-1 0-4 1-7-3-5-1-6 17 0 0 10 1 2 2 1 6-4 0-6 3-1-2-2 7 0 4 2 3 0-2 3 1 7-1 4 5 13 0 2-2 3-2 4-2-2-4-12-6-3-2 3-2-4-1 1 1 3 2 2 1 8 1 2 2-1 1 1 10 12-4-1-7-3-4-1-1-4-4-4-1 7-6 0-6-2-23-6-5-3 2-2 1-5-1-4-3-3-1 5 1 8-3-4-3-1-5-7-8-4-8 3-10-3-6 1-6-3-3-3-7 0-4 5-4 2zM-738 1463l-2 7-2 0 0 3 1 2 2-1 1 3 2 1 0-2-1-4 0-6zM-704 1460l0 2 1 4-1 2 0 4-2 6 0 5-2 3 0 6 2 1 2-2 1-5 1-3 2-6 1 1 3 10 2 0 0-2-1-11-7-8 1-5-1-2zM-693 1458l3-1 4 1 0 2-2 2-2-1-4-3zM-662 1459l4 0 6 3 16 17 5 0 3 0 0-2 3 0 3 2 5 0 2 3-4 4 1 15-5-7-4-10-3-2 3 14 4 4 4 9 4 5-3-1-3 0-5 2-3-1-2-2-1-6-5-10-1-1-2 3 0-1-3-8 1-3-1-4 2-3-5-4-2 0 0 1 1 4-1 2-2 1-3-1-3-4 1-2 1-8zM1137 1459l5 0 5 3 8 7 5 7 4 3 8 0-1-2 3 0 4 2 5 0 1 3-4 4 1 11-1 1-4-4-4-9-2-2 3 13 4 4 3 9 4 5-2-1-4 0-4 2-4-1-1-2-7-16-1-1-1 2-2-2-1-6 1-3-1-4 1-2-4-5-2-1-1 2 1 5-3 2-2-1-3-4 2-10-4-4-3-2zM-611 1480l4 4 3 4 3 3 5 11-1 2-3 0-1-6-1-2-1 3 1 5-1 0-2-11-5-7-1-4zM1188 1480l5 4 3 5 3 3 1 8-2-6-2 1-2-1-2-6-4-5zM-666 1490l2 1 3 7 3 1 0 2-3 1-4-4-2-4zM1134 1492l1 1 3 5 3 0 2 2-1 2-4 1-4-5-1-3z"],["M312 1342l2 0 4 1 8 4 12 2 10 4 6 0 6 1 2 1 7 1 5 3 14 4 6 1 7 3 7 1 8 3 8-1 7 2 11 0 8 1 11-2 33 14 12 1 16 5 10-1 8 2 3 0 7 1 22 1 12 0 4-1 6 3 4 0 12 3 9 1 25 0 8-1 5 1 7-1 12 1 6-1 5 0 5-2 18 1 22-14 6 0 10 1 11-2 12 1 5-4 5-1 5 1 8-2 4 1 6-1 14 6 4 3 4 5 5 2 10 2 5 2 8 0 6 3 7 2 3 3 4 0 8 1 4-2 3 0 11 3 8-1 4 0 8 2 7 4 9 1 4 3 8 0 9 5 6 1 5 5 4 9 4 5 5 11 8 11 9 11 5-3 5-5 2 0 4 0 7 5 3 1 5 0 10 2 6-2 3 0 8 3 5 7 3 2 5 5 3 2 30 8 7 0 9 2 6 3 4 1 8-2 10-4 4 2 10 9 7 4 6 0 6-2 6 1 3-3 3 0 5-5 4-2 0 25-1600 0 6-3 2-3 6-2 20-6 13-6 17 1 14-4 6 1 5-1 13 1 6 2 6 0 8-3 9 0 8-2 15 1 8-1 6-2 2 0 4-2 5 0 14-15 11-8 7-1 7-8 12-9 7-4 11-9 7-1 7-4 8-9 4-2 8-17 2-2 4-2 3 0 2 2 7 14 10 10 8 5 7 0 5 5 9 8 19 0 9-9 7-4 8-5 4 0 4 0 4 2 6 1 2 2 5 7 3 2 6 0 4-1 6 0 6 2 8-1 15-2 11-6 6-4 3-2 18-1 5-1 6-4 4-5 10-7 10 4 2 0 4-3 2-1 11 3 5 3 7-5 11-5 10-1 5-2 5-5 11-5 6-6 1-3 5-5 8-4 2-2 3 0 4 0 6 3 4 1 10-7 7-8 7-5 6-4 4-4 10-6 4-2 4 0 10-4 4 1zM-792 1467l5 0 2 0 7 5 2 1 6 0 10 2 8-2 8 3 5 7 3 2 5 5 3 2 30 8 8 0 8 2 7 3 4 1 9-2 8-4 5 2 9 9 8 4 6 0 6-2 6 1 3-3 3 0 2-4 3-2 4-1 7 0 5 4 6 10 3 2 5 1 7-4 8-2 2-2 10 4 4-1 4 0 2 2 4 0 6 7 4 1 3 0 2 3-283 0 0-55 4-2z","M318 1344l5 1 1 1 0 3 5 3 1 3-1 5 1 3 2-1 2-4 1 1 1 5 2 1 2 5 2 2 3 9 3 0 2 2-1 5 2 3 0 6-1 3-4 4-5 0-5 1-5-2-1-7 1-13-1-2-3 2-2 3 1 2 2 7-1 3-10 1-1-3 0-8 3-8-1-7-1-3-3 4-2-1-2 7-4 0-2 21-2 0-4-2-2 0-3 1-2-1-1-1 1-4 2-4-3-8-2 8-10-4-7 7-1 0-2-1-2-6-1-10 3 0 3 4 3-2 2-7 3-7 2-6 4-3 3 1 6-3 2 0 2-3 4-1 4 1 3-2 3-1 4 3zM336 1375l-1 8 1 5 2 2 3-7-3-3zM296 1373l-1 3 1 9 1 3 3 3 0-7-2-8zM254 1391l2 0 0 3-1 6-1 6-2-1-8-9 3 0 5 1 1-5zM355 1392l1 0 2 2 1 7-1 2-3-1-2 1-1-3zM-113 1410l4-1 2 3 7 12 10 12 2 0 6 4 7 0 5 6 5 3 4 4 19-1 3 1 3-1 2-1 2-5 2-3 5-3 4-1 4-3 7-1 4 2 3 0 4 2 7 9 4 1-2 3-8 8-1 4 1 4-6 8 1 4-2 4 1 1 2 0 10-14 2-7 2 0 2 2-3 6 2 4-1 6-4 6 0 2-4 6 0 2 4-1 2 1 4-2 2-2 1-5 3-5 1-16-1-5 2-5 0-6 1-4 5 1 3 3 9 1 4 2 6-2 4 2 12-7 3 0 0 2-1 2-3 1-2 3-1 2 2 2-2 2-5 4-5 2-4 2-1 0 1-2 5-6 3-2 0-2-2 0-4 1-6-1-2 3-5 1-6 10 2 2 2 1 6-1 1 1-6 4-4 5-5 4-13 14-8 5 2-5-1-1-2 0-5 3-1 2 2 4 0 2-7 4-7 7-5 0-4-2-5-2-6-3-7-7-6-2-8-1-14-7-5 0-4-2-2 3-7 0-6-4-6 0-7 4-3 0-4-3-6-4 0-1 0-2-2 0-4-3-5-1-5 1-1 3-3 1-3-5 5-12 4-3-2-3-8 15-8 7-8 14-6 7-2 5-3 2-1 2 2 2-3 7-141 0 0-3-5 3-83 0 4-2 4-4 6-2 5-2 3 0 2-2 10-2 12-6 7 3 7 0 8 3 6-2 0-3 2-1 6-1 2-1 6-1 6 3 1 5 1 1 3-1 0-2 1-1 1 1-1 1 8 1 1-1 0-3 10-4 3 0 2 1 10-2 7-1 8 1 12-1 5 2 2-4 4-2 2 0 2 3 3-3-1-2 6-6 2-1 2 2 1-1 0-4 1-2 2 0 4-1 2-2 2-3 2-3 7 0 13-14 7-5 9-4 2-4 6-4 7-1 6-3 9-11 4-1 1-4 7-13zM-101 1468l-7 7-4 3 4-2 6 0 2-8zM-104 1482l-7 7 0 1 4 0 3-3 2-4 0-1zM-54 1477l-5 3 0 2 1 1 1 0 4-3 0-2zM118 1418l6 2 4 2 0 1-2 1-6-1-2-3 0-2zM136 1418l11 2 5 4-7 4-7-3-2 0-1 1 3 6-8 3-11 1 3-4 6-3 0-4 4-1 0-4zM-602 1504l3 4 0 4-9-1 2-3zM1198 1504l2 1 0 7-8-1 2-5zM-150 1508l1-1 0 1-2 2-3 7-6 11-2 1-5 0-1-7 4-3 4-4zM-556 1514l3 0 2 2 4 2 3 1 4 7 2-5 4-1 5 5 2 4-25 0-5-2-1 1-9 1-5-9 6-3 8-2z","M267 1362l1 2-1 4-3 2-2 0-4 2-2 6-2-1-2 2-3-1 9-10zM404 1370l2 0 0 1 1 7 1 1 2-2 1 5 2-3-3-3 4-6 2 1 3-1 1 3 2-3 2 0 1 2 3 0 9 0 1 4-2 16-1 2-3 2-1 4-2 3-3-1-2 2-1-4 1-6-4-15 0 3 1 6-1 15-1 1-1 0-1-10-2-5-1 15-2 0-2-2-1-2 2-6-2-11-1 2-1 7-1 2-1-4-1-15zM458 1372l1 0 0 7 1 0 3-2 1 3 0 11-2 3-4-2-1-2-2-17zM449 1374l2 0 0 10 0 7-1 2-2-1-2 2-1-3 1-3 0-2 2 1 1-5-1-2-2 2-2-2-2 1 0-5 0-2 4 0 2 3zM805 1379l10 4-1 1-4 4-4 0 0-1zM783 1380l2 0 1 7 1 9-2 3-1-3 1-6-3-6zM223 1380l1 0 1 4-1 6-6 5-7 7 1-9 1 0 2 2 1-1 0-10 4-1 0 2zM761 1383l1 0 1 1 1 0 3 0 0 8-1 1-2-1 0-4-2 0 0 3-2-4-4 1 0-2 3 0zM441 1384l1-1 1 2 1 11 0 2 2-1 0 3 0 1-4 4-5-4 2-3-1-6 0-5 2-3zM468 1384l1 1 1 7 0 3-2 4-1-6zM735 1384l3 0 2 2 1 3 1 4-2 3-4 1-2-2-1 2-2 11 2 9-2 3-3 1-2 4 0 3 2 4 0 5-6 9-2 4-1 8 1 6-1 4-2 1-5-1-4 1-8-1-2 1-4-3-2 0-8-2 0-2 6-2 2-5 2 2 4-9-2-6 0-5 4-4 2 1 1 0 3-12 1-5 3-4 2 3 1-9 3-5 1-4 1-1 2 1 2-1 2 1 6-12 2-1 2 2zM492 1384l5 2-1 16 1 2 2 2-1 4-3-2-1-10-2 1 0-1-1-10zM819 1385l3 2 6 7 2 0 3 2 2-1 4 1 2 7 2-6 1 0 2 15 0 3 2 1 4-1 1-1 0-6-3 0-2-6 0-2 2-2 3 3 3-1-1 6 1 2 2 0 1-6 4 0 3 2 2 1 3 2 3-1 7 2 6 7 1-1 3-8 8 2 1 6-1 6 3 9-2 7-2 0 0 3 3 2 1-2 2 5 2 0 1-2 0-9 1-1 6 6 0 8 2 4 2 3 2 0 2-4 4 6 0 3-2 2-2-3-2 0-2 5-1 8 3 4-6-1-6-5-2-10-1 0-1 2-2 3-3-5-9-8-4-8-3-3-5 1-8 6-10 14-2 0 0 2-4 7-1-1-3-4-1 5-7 1-4-6-5-14-5-4-3-2 0-5-1-2-4-4-2 1-1-1-1-5 1-8-4-4-1 0-4-9 0-2 2-5-1-6 1-3 1-1 5 1 2-2zM858 1422l-5 7 5 3 4 0 1-4 0-3-1-2-2 2zM892 1420l-4 4-1 4 1 3 3-3 3 2 3-2-1-6-2-2zM507 1388l2 0 3 4 2-2 3 2 3 8 0 9 1 4 1-6-2-9 0-4 1-2 3 0 1 4 2 21 3-14-1-9 1-2 2-1 1-1 3 3 4-1 2 4 3-2 2 6 2-6 3 0 2 1 2-1 1 0 3 3 1-3 12 0 1 3 2-2 2 0 6-1 0 10 1 0 3-7 2 7 0 4 1-2 0-2 1-8 5 0 3 4 2-2 1 0 1 8 0 13-2 10 1 3 1-3 2-27 1-2 1 0 2-1 10 1 2 1 2 1 3-2 8 0 1 2 2-2 4 0 2 1 3-1 2 0 1 1 2-2 8 2 1-1 2 2 2-2 3 0 8 1 1-1 3 2 3-2 3 0 2-1 2 2 2-3 2 0 1 1 1-1 2 2 2-2 2-1 2 1 0 2-2 8-2-1-2-6-2 5-2-3-2 1-2-2-3 10-3 1-1-1-1 2-1 4 1 6-2 13-2 3-3-2-3 7-2 0-1 2 2 2 1-2 4-1 1 1-1 15-2 1-6 1-4 0-2 1-3-2-3-11 0-1 2-2 0-3-1-1-3-2-4-9-4-4-2 0 0 2 2 8-5 1-3-3-3-1-1-1 2-2 6-2 0-2 0-3-6 2-6 6-3-1-3 3-2 1-3 4-1-1-2-2-4 3 0 3 3 3-1 5 0 2 4-2 2-4 2 0 2-3 3 2 3-3 2 0 1-5 1 0 1 0 2 5 5 1 3 1 1 2 2 8-1 5 5 6-2 4-2 1-2-1-1-3-3 2-6-5-4 1-4 3-5 0-6-2-13 1-2-3 2-6 0-2-1-1-2 4 0 4-3 3-6-1-4-3-2 3-2 0-5-2-1-3-2 0-11 2-5-2-3-3-1 3-2 0-1-2 2-3 0-3 8 0-1-2-3-6-4 2-3 1-2 0-1 2 2 3-1 3-2 1-1-2 1-6-2-3-2 0-1 3 1 6-2 0-5-4-2-5-8-2-3-5-2-10 0-9-1-1-1 6 0 12-3-2-1-2 2-5 0-2-2-2-2 3-2-1-1-7-3-5 0-9-1-6-1-10zM588 1421l-2 5 2 6 2-6 3-2-1-2zM636 1404l-1 9-2 5 1 3 3 0 1-3 2 1 2-3-1-3-2-1-1-1-1-6zM627 1458l-5 1-2 3 0 1 2 1 5-3 1-3zM457 1396l5 2 0 13-2 3-2-4-2-2 1-10zM452 1398l2 0 1 8-1 3-2-1-1-2 0-6zM401 1408l13 0 2 2-6 6-8 4-2 0-2-2-2 3-7 1-1-4 1-4 5-6 2 1 2 4 1-4zM915 1408l3 1 2 0 6 3 2 1 2 2 1 6 2 5 1 6 2 9-1 11-1 3-2-1-4-8 2-6-2-11-2 0 0 1 0 7-4 4-2-2-2-5-3-3-1-4 0-3 3 0 1 1 1-1-2-6 0-5zM384 1409l2 1 0 4-1 9-1 1-3-2-1-2 2-9zM954 1421l3 1 2 5 1 0 2-4 6 5 4 9 4 5 5 11 9 13 1 10-1 3-4 0-8-5-4 2-2 2-11 0-2-6 1-4 2 1 2 0 3 1 1-11-2-12-5-7-1 2-2-2-1-10-3-7zM456 1427l6 0 1 1 1 4 0 7-4-5-3-3-1-3zM949 1446l1 0 2 1 2 4-2 5-2 1-2-1 0-2 0-6zM924 1470l5 7 0 2-8-3z"],["M225 1390l5 0 8 5 6 1 7 8 7 3 8 1 8-2 6 3 8-2 5 1 5-1 4 1 6 0 16 5 11 0 6 3 7 5 6 3 6 4 8 3 6 0 13-8 6 0 9-3 8-4 9-7 7 1 7 3 17 19 4 3 6 6 4 3 12 0 3 2 6 4 3 1 12 1 22 12 34 1 14 4 17 2 9 0 5-2 15-1 15 4 13 0 10 2 3 0 7-2 16 0 10 3 13 0 7 2 24 0 10 2 6 0 3-2 12-11 6-3 9-10 4-1 8 0 6-2 6 0 4-2 8 0 8-4 4 2 5 4 6 16 2 2 2 2 11-2 6-10 8-10 8-7 6-2 4 3 4 8 8 8 4 6 4 3 6 5 16 7 7 0 9 2 4 0 10-2 8-1 10 0 6 3 6 1 3 0 5-6 7-4 6-5 5 0 7 5 3 1 5 0 10 2 6-2 3 0 7 3 6 7 3 2 5 5 3 2 30 8 7 0 9 2 6 3 4 1 8-2 8-4 2 0 14 11 6 4 7 0 5-2 3 3 3 6 4 4 3 2 7 0 2 0 0 1-1361 0 6-6 7-11 7-18 5-2 2-4 4-2 6 1 11 10 5 3 3 0 8-4 5 0 7 4 3 0 7-2 7 1 14 7 8 1 6 2 7 7 6 3 9 4 5 0 7-7 6-4 9-7 5-4 12-12 6-4 4-6 6-4 5-5 10-4 5-4 12-6 12-3 8-1 6-3 4-4 15-8 11-2 12-5 9-5 8-7 11-5 16-2 24-7 7-8zM-792 1467l5 0 2 0 7 5 2 1 6 0 10 2 8-2 8 3 5 7 3 2 5 5 3 2 30 8 8 0 8 2 7 3 4 1 9-2 7-4 1 0 5 3 9 8 7 4 7 0 5-2 3 3 5 8 4 4 8 0 5 1 8-4 4 0 9 4-225 0 0-55 4-2z","M225 1390l6 0 7 5 6 1 8 9 3 2 6 1 3 8 2 2 10 0 3 1 1 3-2 10-1 1-7 0-12 5-5 4-5 0-2 2 1 8-7 0-11 3-11 7-4 0-6 1-10 0-5 3-4-2-7-5-12-14 11 0 3-1 2-3 0-6 3-6 1-11 4-7 6-5 4-1 4-1 2-1 4 1 4 0 4-2 2-2 0-6zM434 1415l13 14 12 12 1 9-2 2-4 2-4-2-2-2-6-15-4-6-4-10zM341 1416l7 5 6 3 4 3-6 3-6-2-5-4-1-4zM167 1416l2 0 1 1 2 1 0 2-11 12-4 8-7 0-4-1-4-1 1-5 1-3 13-5 6-7zM302 1421l4 0 2 7-2 7-3 2-3-1 0-4 0-8zM120 1438l7 0 2 2 0 3-3 5-2 3-8 4-10 2-6 5-4 5-25 15-9 3-4 0-3-1-6 4-3 1-3 0-2 2-1-1 0-2 3-1 3-7 6-2 6-4 4-1 13-13 7 0 4-7 6 0 3 4 3 2 7-3 3-3 6-10zM874 1442l-4 11-4 9-6 4-4 1 4-9 7-9zM777 1457l-1 15-4 1-3-1-3-4-4 3-1 0 5-5 4-3zM802 1463l2 0 2 0 0 5-2 6-2 2-2 0-2-2-1-4 2-4zM-792 1467l6 0 10 6 6-1 10 3 8-3 0 1 3 7 7 4 1 3 3 9-1 1-17 2-5 1-3 2-1 6 2 14-5 7-16 0 0-9-1-8 0-10-3-8-6-5-4-8-2-2 0-5 4-2zM1008 1467l5 0 11 6 5-1 11 3 4-2 4 0 2 6 7 5 2 3 2 9-1 1-18 2-4 1-3 3-1 5 2 14-4 7-16 0 0-10-2-8 1-7-3-10-6-5-4-9-2-2-2 0-4 2-2 1 4-5 7-4zM-132 1486l8 1 12 10 4 3 3 0 7-4 6 0 6 4 7 0 1 1 2-3 8 1 14 7 8 1 4 2 12 9 12 5 4 1-2 5-51 0-9-5-3-1-7 0-8 1-5 3-5-3-3 0-5 2-3 3-45 0 5-6 7-11 7-18 5-2 2-5zM863 1492l5 0 4 2-1 4-3 4-6 0-4-2-2-2 0-3zM-712 1500l2-1 5 3 7 8 8 1 3 2 5 5 5 11-17 0-3-6-6-6-5-6-6-5 0-3zM1088 1500l2-1 5 3 7 8 4 1 4 0 3 2 4 5 6 11-17 0-1-3-3-4-4-3-6-8-6-5 0-3zM-738 1508l6 1 4 3 2 4 0 2-5 2-1 4-2 1-2 0-2-1-2-8 0-6zM1061 1508l3 0 4 1 4 3 2 4-1 2-5 2-1 4-1 1-2 0-2-2-3-5 0-4 1-4z","M419 1409l11 3 0 8 3 10-1 13-1 1-2-3-2-6-3-1-3 1-4 11-5 6-41-4-1-6 1-10 6-3 9-6 8 0 8-3 8-4zM186 1410l2 0-1 4-1 7-6 16-2 0-4-2-6-2 0-1 0-2 10-11 6-4 1-4zM332 1414l3 0 1 2 1 16-1 2-6 4-4-2-4-8 1-2 4-3 3-9zM880 1440l3-1 3 3 4 8 9 8 3 6 4 4 6 4 8 3 6 3 0 3-3 0-7-3-6 2-3 0-2-1-3-3-2 0-12 5-10 6-6 1-8 0-8 3-12 1-10 6-3-2 1-4-1-4 1-10 0-2-2-2-2-1-4-1-7 4-4-2-3-4-1-10-3-3-12 4-4 6-2-2 1-13 3 1 6-3 6 0 4-2 8 0 8-4 9 6 5 14 4 6 10-1 3 2 4 0 10-4 2-1 3-12 5-9zM464 1444l12 0 3 2 6 4 3 1 12 1 7 4 1 4 0 2 0 1-3 0-7-1-4-1 1 13-7-2 0-3-4-4-8-3-3-2-6-8zM536 1464l8 0 2 2 1-1 9 1 5 6-1 1-4 2 0 1 3 1 5-1 3 2 3 0 4-2 6 1 5-2 3 0 4-3 4-1 4-2 10 0 5-1 3 5 11 1 9 2 9 5 3 5 3 0 6 0 2 2-11 4-8 7-2-3-2 0-11 14-9 2-1 3-6 0-5-3-5-1-6-4-5-1-12 1-5-1-7-7-20-9 0-1 6-2 4 0 3-2 1-3-8-5-4-4-5-1-5-1-2-3zM684 1474l5 1 13 0 2 3 4-1 4 2 2-1 4-1 4 3 10 4 3 0 5 2-2 2-3 0-9-1-8 0-14-3-2 0-2-2-4 1-3 1-2 2-7 1-2-5zM530 1478l8 3 0 2 0 3-16-2 3-4zM977 1478l7 4-1 6 2 4 4 4 3 0 2 3 6 5 2 1 3-1 3-3 2 2 1 4-2 8 2 8 0 6-50 0-1-1-2-1-3 2-8-5 0-6-4-8 0-2 4-3 7 2 4-1 2-1-4-7-8-3-1-3 5-3 2-7 4-1 2 1 0 2-2 6 1 3 9 4 10 1 1-1-5-3-2-4 1-2 3-5zM998 1482l2 0 1 2 3 7 2 5 0 2-2 0-4-1-4 1-4-3 0-9zM929 1492l6 1 2 5-1 4-4 2-2 3 1 3 3 6 1 3-14-1-25 0 0-3 9-3 3-4 1-4 0-4-5-1-3 4-3 0-2-3 2-2 2-2 4 1 2-2 4-1 9 3 4 0 3-1zM741 1492l10 2 7 2 3 1 3 5 2 2-6 2-6 0-21-10 4-3zM775 1500l7 0 10 4 4 0 4 2-12 0-7-2-4-2-5 0zM-793 1503l2 0 2 2-1 10 2 7 0 7-12 0 0-23zM-679 1503l4 2 1 1 1 3 2 2 5 0 5 2 2 4-1 9-6 1-6 2-6-18zM1121 1504l3 1 2 1 1 4 1 1 6 0 5 3 1 3 0 9-6 1-6 2-4-8zM8 1506l-1 5 1 2 1 1 7-1 4-3 4 0 3-2 1 2-1 4-8 5-10 10-22 0 1-7 6-6 6-3zM1043 1516l2 0 7 5 4 5 0 3-7 0-1-5-4-1-1-3-1-2zM-756 1517l2 0 2 1 6 4 1 4 1 3-8 0 0-3-4-6z"],["M140 1439l6 0 6 1 6 0 4 0 4 2 4 3 12 14 7 5 7 3 15-5 7 0 11-7 6-2 39-4 6 0 8 2 15 2 20 0 20-2 17-3 10 0 27 3 25 2 13 3 11 5 20 8 18 2 26 7 12 6 18 3 26 12 7 7 6 1 11-1 5 1 7 4 4 1 6 3 12 0 4-2 6-6 5-6 6-6 5-3 6-3 10-2 9-1 15 1 16 4 22 3 8 3 18 9 6 0 12-4 5 0 9 4 7 1 7 0 14-3 12 3 10 4 8 2 8 1 15-1 19 5 34 0 15 1 4 1 5 4 8 3 2 2-945 0 13-12 3-3 12-6 9-2 2-2 9-11 5-5 6-3 9-1 4-2 11-9 13-7 9-10 11-6 10-9zM-87 1523l7 0 3 0 5 2 5 4-48 0 3-3 6-2 2 0 5 2 5-2z","M154 1440l8 0 4 3 16 16 7 5 7 4 6-2 5 4 11 8 1 4-1 8-4 14-2 12 0 4 2 9-55 0 5-10-1-9 0-2 7-10 3-10 0-5-2-3-2 0-3 1-8 5-10 12-10 5-9 7-3 1-6-2-4 0-12 10-2 1-2-1-2-15 1-4 3-3 3 0 3 0 4 3 2 0 10-9 9-13 6-7 5-9 9-8 1-5 0-9zM273 1450l7-1 8 2 11 1 4 8 11 8 3 3 0 2-2 2-21 4-4 2-2 1 0 3 2 2 13 3 3 3 0 2-1 3-5 4-5 1-7-2-10-8-19-11-6-6-1-4 5-10zM421 1453l14 3 11 5 7 3-1 3 1 3 3 5 4 5 11 7 12 11 5 1 12 1 8 4 13 13 2 4-1 3-6 5-3 0-10-5-8-2-2 2 1 5-19 0-2-5-5-6-17-14-4-4 0-1 1-1 11-4 1-1 0-1-13-11-6-7-4-9-2-2-4-1-9 3-2 0-2-3 0-2zM384 1475l6 0 10 5-7 3-3 2-1 3 1 4-1 1-5 0-4-2-6-5-2-3 0-2 1-1 6-4zM71 1484l5 0 1 4 0 4-3 6-2 2-3 0-2-1-1-3 1-10zM568 1502l5 4 5 1 5 0 1 3 2 1 5 0 2-2 1-2 1 0 6 4 5 1 5 3 6 0 7 0 2-1 3 4 5 2 17 1 11 3 11 3 10 2-112 0-2-3-3-2-14-2-5-2 0-2 2-1 15 2 5-2 4-2 2-2 0-1-5-6zM45 1506l1 0 0 5-6 18-19 0 3-13 13-8zM805 1510l3 0 0 3-4 11 0 5-48 0 11-3 15 2 4-1 8-4zM856 1514l12-1 5 2-8 14-22 0 2-5 6-10zM882 1517l4 1 17 0-1 4-1 7-19 0zM910 1518l11 0 14 2 6 6 1 3-29 0 0-7zM423 1522l5 0 5 2 4 2 2 3-25 0 0-2 2-2zM-87 1523l10 0 10 6-48 0 3-3 5-2 3 0 5 3 5-3z","M135 1441l8 4 1 2-1 2-7 7-9 12-4 3-8 3-7 8-10 8-6 10-2 13-2 4-6 5-6 3-8 2-4-1-1-4 1-4 17-19 4-7 5-12 8-6 2-3 1-3 3-2 8-8 13-8zM359 1448l6 0 3 4 11 5 5 5-2 2-9 0-5 1-9 7-3 4 2 7 6 7 2 4-1 7 3 8-1 11 4 9-36 0 2-8-1-4-6-10-9-2-3-2-3-5-1-12 2-2 14-4 3-2-6-12-2-13 19-2zM231 1454l2 0 1 4 1 2 9 2 2 1 1 3-1 8 2 5 14 13 5 12 9 6 2 2-1 2-3 2-20 9-2 2-1 2-31 0-4-10 0-4 2-6 7-15 0-16-2-4-11-6-3-5 9-1 6-5zM479 1472l10 1 5 1 6 1 10 3 12 6 16 3 6 7 5 4 1 2-4 1-12-3-18 0-27-6-10-8-5-5-1-2 1-2zM686 1487l4 0 16 4 22 3 8 3 18 9 6 0 10-4 5 0 11 4 12 1-2 5-4 6-4 3-4 1-15-4-16 4-32 2-15-4-10 2-6 0-17-2-12-3-4-2-1-3 0-4 4-8 5-5 7-4zM656 1490l2 0-2 4-10 11-4 3-2-1-2-3 1-2 9-9zM818 1506l8 1 10 4 8 2-5 16-29 0 0-7z"]],cretes:"M-18 1529l12-13 6-3 9-8 5-3 13-14 5-4 4-5 6-3 6-6 9-4 5-4 6-3 16-5 10-2 6-3 4-4 12-5 3-3 12-2 5-3 6-2 8-4M150 1388l2-3 6-3 12 4 3-2 4-4 10 0 5 2 6 0 4 2 5 4 5-1 13-7 7 0 6 4 4-4 5 0 17-16 6-4 4-4 10-6 4-2 4 0 10-4 4 1 6-3 8 2 6 4 12 2 5 2 7 2 5-1 5 1 2 2 7 0 5 4 9 2 5 2 6 0 7 3 7 1 8 3 9-1 5 2 12 0 8 2 4-1 6-2 16 6 6 4 12 5 12 0 16 5 11-1 6 2 5 0 5 2 21 0 15 0 3-1 2 1 4 2 4 0 11 3 9 1 27 0 7-1 4 1 9 0 11 1 5-1 7 0 4-2 19 0 21-14 6 0 7 2 5 0 8-3 14 1 4-4 4 0 6 0 4 0 3-2 3 0 2 1 6-1 14 6 4 3 4 5 5 2 11 2 4 2 2 0 6 0 6 4 7 2 3 2 4 0 8 2 4-2 4-1 10 3 4 0 4-1 4 0 6 3 2 0 7 3 9 1 4 3 8 1 9 4 3 0 3 2 2 2 3 1 4 5 4 0 9 4 2-1 6 1 7 6 4 1 6 5 3 0 14 4 4 0 5 2 12 0 3 2 3 0 5 2 5 0 4-1 11-1 4 2 35 0 4 0 4 2 14-1 6 3 4 3 4 4 3 4 7 7 2 0 5-3 3 1 4 2 2 0 8-5 4 1 4 2 4 0M-561 1484l3-6 2-2 5 4 5-4 3 0 5 4 2 5 6 5 3 2 5-3 4 1 2 1 1-1 9-2 4-1 6-4 8-1 2 0 4 4 6 0 1-1 3-1 4-5 7-4 7-1 8-2 2-1 2 0 4-3 4 0 2-4 4-2 4 0 6-4 4 0 4-2 2 0 5-2 9-2 9-4 5-2 8-4 4 0 18-4 6 0 5-2 9 0 2-1 10-1 3-1 5 0 16-6 13-1 3-2 8 0 2 0 2 1 6 1 8-2 10 0 11-2 7 1 2-1 11 1 2 1 11 0 9-8 7-2 6 1 6-1 14-1 6-1 3 0 5-4 8-2 6-3 4-1 2-1 8-2 4-2 11-1 5-6 2 0 2 0 4 0 2-2 4-2 7 1 3 3 3 4 7 8 3 8M-55 1418l4 4 11 4 6 6 6 0 4-2 5 0 4 2 3 1 20 0 8-3 5 0 3 0 3 2 6 2 3 1 11-1 4 0 9 0 8-4 10 0 7-4 9 2 4 0 4-6 9-8 9-4 6-1 8-5 5 0 3-6 8-8M390 1406l7-1 12 1 9 0 6 2M-400 1529l4-1 7-8 3-2M-385 1517l7-6 13 1 11-3 25-1 7-2 6 1 4-1 7 0 7 1 6 2 7 0 6-3 11 0 6-2 18 1 8-1 2 2 4 0M-230 1502l7-2 1 0 1 2 7-6M-214 1492l8-8 2 0 6-6 4-1 5 0 8-9 4-3 7-6 6-3 12-10 7-1 6-3 9-10 4-2 4-8 6-11 6-3 4 0 1 0M20 1511l26-16 10-4 10-6 14-7 24-17 18-11 11-9 5-3 7 0 6 2 11 0 4 3 4 2 12 15 7 4 11 7M222 1459l4-3 8-3 10-1 14-4 25-2 21-6 13 0 19 2 16 0 24 7 10 1 7 1 27 1 12 2 14 8 20 7 18 2 10 3 6 2 10 2 12 6 20 4 24 11 7 7 5 2 12-2 5 1 6 4 5 1 5 3 6 1 19-2 8 0 10 1 16 5 2 2 14 0 34 3 5 0 7-1 18 0 23-2 10 2 7 3 16-1 10 3M832 1473l4 0 10-3 8-1 6-11 10-12 8-6 5 0 3 2 4 8 8 8 4 6 4 4 6 4 8 3 8 5 8 0 7 2 7 0 7-3 9-1 10 0 6 4 6 0 2 0 6-6 7-4 5-4 5-1 11 7 5-2 11 3 4-2 4 0 7 3 5 7 4 1 6 8 7 2 5 0 3 2 10 2 7 2 8 0 10 2 4 4 6 0 8-2 6-4 2 0 9 6 5 6 5 2 1 1 8 0 4-2 7 1 3-2 3 0 4-6 5-2M-800 1442l4 1 7 5 3 0 14 4 4 0 4 2 12 0 12 4 4 0 4-1 12-1 4 2 34 0 4 0 4 2 6 0 6-1 4 1 8 5 14 15 3 0 5-3 3 1 3 2 2 0 8-5 6 1 2 2 5 0 3 4 7 8 6 6 5-6 3 0 5 8 2-5 2-3 4 0 0-2M-104 1470l7-9 5-3 3 0 2-1 3 1 5-2 9-3 30 0M-800 1474l4-2 4-5 7 1 3 2 6 4 6-2 10 3 8-3 8 4 4 6 4 2 7 8 7 2 4 0 4 2 10 2 6 2 8 0 10 2 5 4 5 0 8-2 7-4 1 0 10 7 4 5 4 1 3 2 7 0 5-2 7 1 3-2 3 0 2-4 3-3 3-1 9 0 5 4 5 10 2 2 3 1 3 0 7-4 8-1 1-2 3 0 8 4 4-2 4 0 2 2 4 0 6 7 4 1 3 0 1 2M586 1475l14-5 10 0 4-2 3 0 6 2 4 0 3 2 15 0 9 2 2 0M684 1475l16 1M660 1478l14 1 8 1 8 4 15 0 29 6 4 0 14 2 16 2 8 1M930 1484l12 2 14 6M-135 1490l1-3 2-1 6 0 4 2M686 1487l4 0 14 4M-242 1496l6-3 10-2M706 1492l20 2 6 2M416 1496l29 0 11 2 17 6M877 1516l9 2 35 0 15 2 3 0 5 4 4 2 6 3M-114 1529l2-3 5-2 3 0 5 3 5-3 8-1 9 1 9 5M240 1529l3-2 7-3 8-1M-612 1529l6-1 11 1 7-3 4 0 10 3M-672 1529l9-2 6 0 9 2M-92 1529l4-2 7 0 5 2M1128 1529l8-2 6 0 10 2M-564 1529l12 0M-34 1529l12 0",ravines:"M-378 1448q-1 7-3 14M-371 1447q0 6-0 11M-366 1447q0 6 0 12M-358 1444q1 5 1 10M-348 1446q-2 7 1 14M-340 1444q0 8 2 15M-332 1438q1 10 3 20M-326 1438q2 11 1 22M-318 1441q0 8 3 16M-309 1437q2 6 3 12M-298 1436q1 9 1 18M-294 1430q-1 15 0 30M-281 1430q-2 8-0 16M-276 1431q1 15 3 30M-271 1428q-2 17-2 34M-266 1432q-2 12-3 24M-258 1430q1 8 1 16M-254 1426q2 16 3 31M-248 1430q1 12 0 24M-241 1431q-0 8 3 16M-234 1431q1 10 3 21M-224 1430q0 13-1 26M-219 1429q-1 10 1 20M-210 1430q-0 4 1 9M-200 1427q-2 10-4 19M-192 1420q0 15 3 30M-182 1422q2 11-1 22M-170 1419q1 8-1 16M-152 1416q2 11-0 22M-144 1412q-1 15 2 30M-132 1406q1 8 1 17M-126 1409q1 9 2 18M-62 1405q2 20 0 39M-50 1427q2 8 0 16M15 1432q0 7 0 14M20 1431q1 8-2 16M70 1436q0 5 2 10M77 1434q1 6 3 11M82 1430q2 5 3 10M117 1414q2 6 5 12M128 1416q-1 5-2 10M133 1410q1 8 2 16M138 1406q-0 8-1 16M146 1402q-0 10 2 20M164 1390q2 8-0 16M177 1383q2 13 2 26M184 1384q1 6-1 12M192 1385q-1 6-3 12M198 1384q1 9 1 18M260 1375q-2 12-5 24M266 1368q-1 11-4 22M274 1360q2 20 1 40M282 1355q1 16-1 32M291 1353q1 17-1 34M296 1350q-2 16-1 32M303 1352q0 15-1 30M310 1352q1 24 3 48M335 1352q-0 6-1 11M345 1356q2 12 4 25M356 1358q2 18 0 35M364 1360q1 20-1 40M370 1362q-1 21-3 42M378 1368q0 19 1 38M382 1368q-1 15-1 30M393 1372q2 16-0 33M398 1374q1 13-0 26M408 1370q1 12 2 24M418 1376q1 13 3 26M428 1376q2 12 5 23M432 1380q-0 13 2 26M437 1380q2 11 2 22M448 1380q-2 12-1 25M456 1376q2 20 4 40M466 1382q-0 13 3 26M490 1386q-0 11 1 22M495 1392q2 18 0 35M500 1390q2 14-0 27M509 1394q-1 16-0 32M520 1392q-1 20-1 39M527 1397q1 17 3 34M532 1396q-1 15-2 30M538 1394q-1 20 0 40M548 1399q-2 15-4 30M552 1398q-2 10-3 20M564 1398q1 10 1 21M572 1396q0 12 2 24M581 1398q2 9 3 18M587 1400q-2 13-2 26M594 1401q2 10 3 20M600 1404q-1 16-1 32M607 1400q-2 10-3 21M616 1402q-2 8-3 16M626 1407q-2 14 0 28M634 1405q0 6-0 11M646 1404q1 10-0 20M656 1406q2 8 3 16M662 1405q0 8 2 16M674 1402q1 12 2 24M686 1404q-0 10-3 21M698 1406q-2 8 1 15M704 1402q0 14 1 28M712 1404q2 9 1 18M724 1391q-1 17-1 34M736 1386q-2 12 0 23M742 1393q2 19-0 38M748 1392q-2 17-2 34M754 1388q2 11 2 22M759 1391q0 10-2 20M770 1390q0 10-3 19M775 1386q1 18 2 35M780 1382q0 14-2 29M786 1382q2 22 3 43M794 1385q0 18-2 37M802 1386q2 18 2 36M808 1382q-0 13-3 26M816 1392q-1 14 1 27M824 1397q-2 14-4 28M829 1398q1 10 2 19M842 1399q1 8 3 16M852 1400q1 8 3 16M858 1404q-0 14 2 28M870 1414q2 9 5 18M878 1410q0 10 2 19M886 1414q1 10-1 20M896 1411q-1 12 2 24M908 1410q-0 8-1 15M913 1412q1 14 1 28M924 1415q2 10 4 20M930 1416q2 11 3 22M940 1422q-2 6-3 12M948 1424q2 8 1 15M955 1426q-0 8-1 16M960 1429q-1 8-2 16M964 1428q0 9-1 18M978 1436q-0 4 0 9",bancs:"M381 1362l35 9 8 0 26 3 11-2 33 14 12 1 16 4 10 0 8 2 32 2 12 0 4-1 6 3 25 4 33-1 24 1 11-1 5-2 18 1 22-14 16 1 12-3 11 1 10-4 5 0 8-2 10 1 14 6 12 10 24 5 12 4 4 3 12 1 6-2 12 3 12-1 15 6 9 2 4 2 9 1 3 3-20-1-6-3-11-1-16 0-17-3-25-7-15-1-14-6-9-2-12 0-73 10-21-1-31 5-20 2-20-2-7 1-42-3-45 3-23 0-27-2-12-4-14-2-39 0-11 1-26-1-28 2-28-3-10-3-27-3-15-5-15 1-24-3-9 1-12-4-6 2-14 12-18 5-5 3-15 2-11 5-11 8-25-1-22 2 2-4 9-7 14-6 9-5 4 0 3-6 8-6 2-6 6-4 2 0M-75 1387l2 0 3 3 10 12 5 18 4 3 10 3 5 7-18 0-21-5-15 0-18-5-8 0-6 1-4 6-12 8-15 3-17 1-10 4-32-1-8 4-16-2-10 2-24-3-59 3-27-2-22 0 2-2 4-3 28-4 6-1 28-4 16-5 13-1 4-3 17 2 38-4 14 2 10 0 10-8 40-4 6-4 18-6M210 1387l16-6 7 0 5 3 4-3 6-1 16-16 21-14 17-5 3 0M312 1342l6 1 8 5 21 5 12 1 29 10 6 0 22 7 8 0 26 3 10-2 35 15-17-1-7-4-7 0-25 1-36 4-41 0-12-1-10-6-16-5-40-9-2 1-4-2-8 1-12 5 16-14 11-7 17-5 4 0 6-3M177 1380l9 0 12 3 9 5 5 0-11 12-19 10-6 0-14-4-21-3 1-4 8-7 3-6 6-4 11 4 4-2 3-4M-80 1387l6 0 4 4 10 11 2 12-9-4-5 0-10-3-3 1-13-3-8 3-4 0-4 2-8 9-4 2-12 4-23 0-7 4-8 1-24-1-7 5-13 1-14-2-7 1-34-3-30 1 11-4 13-1 5-3 16 3 38-4 14 2 10-1 10-7 41-5 5-4 32-10 12-2 3-5 5-1 4 1 6-4M313 1342l13 6 16 4 8 2 4 0 15 3 18 7 8 2 4 2-7 1-52-4-6-2-22-12-8-2-8-1 6-2 4 0 7-4M177 1380l9 1 12 2 8 5 5 0-7 7-6 0-24-1-12-4-10 0 0-4 6-4 12 4 4-2 3-4M-81 1388l8 0 3 3 1 3-11 1-14-3 4-2 4 1 5-3M-100 1396l-2 4-4 4-6 0-14 4-16 2 1-1 31-11 10-2"};
  const dessinPitons=()=>{
    const rnd=tirage(271);
    const P=p=>`${n(p[0])} ${n(p[1])}`;
    /* un relief plissé : S = sa ligne de crête ; de chaque point une arête descend en zigzag
       jusqu'au pied (yb). Le pan entre deux arêtes est clair si la crête y monte (il regarde
       la lumière), sombre si elle descend. C = [clair, moyen, ombre, trait, liseré]. */
    const E=p=>`${Math.round(p[0])} ${Math.round(p[1])}`;
    const plisse=(S,yb,C,o={})=>{
      const cx=o.cx??(S[0][0]+S[S.length-1][0])/2, ev=o.ev??.12, am=o.am??9;
      const A=S.map(([x,y])=>{const h=Math.max(0,yb-y), xb=x+(x-cx)*ev;
        return [[x,y],[x+(xb-x)*.5+(rnd()-.5)*Math.min(am,h*.16),y+h*(.4+rnd()*.2)],[xb,yb]];});
      const T=['','',''];let fil='';
      for(let i=0;i<S.length-1;i++){
        const p=(S[i+1][1]-S[i][1])/Math.max(1,S[i+1][0]-S[i][0]);
        T[p<-.3?0:p>.3?2:1]+=`M${A[i].map(E).join('L')}L${A[i+1].slice().reverse().map(E).join('L')}Z`;
        if(i&&o.fil)fil+=`M${A[i].map(E).join('L')}`;
      }
      const tour=`M${S.map(E).join('L')}`;
      return `<path d="${tour}L${E(A[S.length-1][2])}L${E(A[0][2])}Z" fill="${C[1]}"/><path d="${T[0]}" fill="${C[0]}"/>`+
        (o.cime?`<path d="${tour}L${E(A[S.length-1][2])}L${E(A[0][2])}Z" fill="url(#${o.cime})"/>`:'')+
        `<path d="${T[2]}" fill="${C[2]}"/>`+
        (fil?`<path d="${fil}" fill="none" stroke="${C[3]}" stroke-width=".8" opacity=".3"/>`:'')+
        `<path d="${tour}" fill="none" stroke="${C[4]}" stroke-width="1.2" stroke-linejoin="round" opacity=".75"/>`;
    };
    /* une crête plus déchiquetée : des points en plus sur les longs tronçons */
    const rugueux=(K,am=5)=>{const R=[K[0]];
      for(let i=1;i<K.length;i++){const a=K[i-1],b=K[i],l=b[0]-a[0];
        if(l>26){const m=Math.round(l/17);for(let j=1;j<m;j++){const t=j/m;R.push([a[0]+l*t+(rnd()-.5)*4,a[1]+(b[1]-a[1])*t+(rnd()-.5)*am]);}}
        R.push(b);}
      return R;};
    /* un nuage : quelques bosses sur un ventre plat, un peu d'ombre lilas dessous */
    const nuage=(x,y,l,dur,ret)=>{
      let b='';for(const [dx,dy,rx,ry] of [[-.3,-.1,.3,.5],[0,-.42,.34,.72],[.28,-.16,.3,.52],[-.05,.08,.52,.3]])b+=`<ellipse cx="${n(x+dx*l)}" cy="${n(y+dy*l*.28)}" rx="${n(rx*l)}" ry="${n(ry*l*.28)}"/>`;
      return `<g${an('mt-derive',dur,ret,'',aile(x-l*.6-60,x+l*.6+60))}><ellipse cx="${n(x+l*.04)}" cy="${n(y+l*.085)}" rx="${n(l*.5)}" ry="${n(l*.07)}" fill="#9aa0c8" opacity=".5"/><g fill="#fff" opacity=".92">${b}</g></g>`;
    };
    /* --- la brume du cirque, puis la muraille pâle des remparts lointains (la gorge de la rivière s'ouvre sous la cascade) --- */
    plusDefs+=`<linearGradient id="mt-brume-p" gradientUnits="userSpaceOnUse" x1="0" y1="1356" x2="0" y2="1440"><stop offset="0" stop-color="#e9ecfb" stop-opacity="0"/><stop offset=".55" stop-color="#e9ecfb" stop-opacity=".85"/><stop offset="1" stop-color="#cfd5ee"/></linearGradient>`+
      `<linearGradient id="mt-cime" gradientUnits="userSpaceOnUse" x1="0" y1="1340" x2="0" y2="1376"><stop offset="0" stop-color="#ffd9b0"/><stop offset=".45" stop-color="#f6bfa4" stop-opacity=".75"/><stop offset="1" stop-color="#e7a7b0" stop-opacity="0"/></linearGradient>`;
    let A='';                                  /* les animations, dessinées après tout le reste */
    let s=`<rect x="${X0}" y="1356" width="${W}" height="200" fill="url(#mt-brume-p)"/>`;
    /* le bassin vert-bleu au pied de la cascade de la forêt (relevé de la carte, 18/12) : dessiné
       ici, PAR-DESSUS la brume du cirque, sinon elle l'effaçait (contre-avis Codex) */
    s+=`<g opacity=".7"><ellipse cx="50" cy="1401" rx="34" ry="5" fill="#2f8c8a"/><ellipse cx="46" cy="1401.8" rx="20" ry="2.4" fill="#4fb3ac" opacity=".7"/></g>`;
    /* tout au fond, derrière le col du Taïbit : le rempart de Mafate, pâle ; la cascade tombe devant */
    {const S=[[X0,1404]];let y=1404;
      for(let x=X0;x<X1;){x+=26+rnd()*44;y=Math.max(1390,Math.min(1410,y+(rnd()-.5)*26));const g=Math.abs(x-48);S.push([Math.min(x,X1),g<92?1414+3*Math.sin(x*.09):y]);}
      s+=plisse(S,1500,['#c3d0e2','#b4c4d9','#a6b8d0','#8ea3bf','#e6eef8'],{ev:0,am:5});}
    /* --- le relief : cinq plans, du bleu lointain des remparts au vert des îlets --- */
    const TEINTES=[['#93a7bf','#7b90ad','#b3c3d3'],['#7291a3','#58788e','#8facb3'],['#5f8987','#466d72','#7da593'],['#4c8069','#3a6856','#669b75'],['#447a56','#386b49','#568f5a']];
    CIRQUE.b.forEach(([sil,ombre,clair],i)=>{const [m,o,c]=TEINTES[i];
      /* les Trois Salazes, trois dents de roche plantées DERRIÈRE la crête, qui cache leur pied (trop fines pour les altitudes) */
      if(i===1)s+=[[86,1430],[95.500,1428],[106,1418]].map(([x,y],k)=>`<g transform="translate(${x} ${y}) scale(${[.9,1.050,.95][k]})"><path d="M-4.600 14L-2.600-9L-1.200-13.500L.2-15.600L1.300-12L2.600-9.500L5.400 14Z" fill="#7291a3"/><path d="M.2-15.600L1.300-12L2.600-9.500L5.400 14H.6L1-4L-.4-9Z" fill="#58788e"/><path d="M-3.400 0L-2.600-9L-1.200-13.500L.2-15.600L1.300-12L2.600-9.500L3.800 0" fill="none" stroke="#c5d6dc" stroke-width=".6" stroke-linejoin="round"/></g>`).join('');
      s+=`<path d="${sil}" fill="${m}"/><path d="${ombre}" fill="${o}"/><path d="${clair}" fill="${c}"/>`;
      if(i===2)s+=`<path d="${sil}" fill="url(#mt-cime)"/><path d="${CIRQUE.ravines}" fill="none" stroke="#2f5058" stroke-width="1.5" stroke-linecap="round" opacity=".3"/><path d="${CIRQUE.bancs}" fill="none" stroke="#2f5058" stroke-width=".9" opacity=".25"/>`;
      if(i===2)s+=`<ellipse cx="560" cy="1462" rx="420" ry="12" fill="url(#mt-vap)" opacity=".5"/><ellipse cx="-160" cy="1452" rx="300" ry="13" fill="url(#mt-vap)" opacity=".55"/>`;});
    s+=`<path d="${CIRQUE.cretes}" fill="none" stroke="#e4eeea" stroke-width="1" stroke-linejoin="round" opacity=".5"/>`;
    A+=nuage(-560,1392,120,52,8)+nuage(960,1398,110,47,21);
    A+=nuage(410,1408,92,44,12);
    A+=nuage(30,1426,74,56,30);
    /* des pailles-en-queue tournent devant la paroi */
    const paille=(x,y,e,dur,ret)=>`<g${an('mt-orbe',dur,ret)}><g transform="translate(${x} ${y}) scale(${e})">${oiseauPaille(3.4,ret%3.4)}</g></g>`;
    const oiseaux=paille(290,1388,.95,17,0)+paille(354,1398,.75,23,9);
    /* --- les pentes : des collines boisées (sapins créoles — les cryptomérias de Cilaos — sur
       les crêtes), des pitons verts très raides, puis les bosquets du premier plan --- */
    plusDefs+=`<path id="mt-sapins" d="M-14 0l3-9l3 9ZM-8 1l3.6-13l3.6 13ZM-1 0l3-10l3 10ZM5 1l3.4-12l3.4 12ZM11 0l2.6-8l2.6 8Z"/>`+
      `<g id="mt-bosquet"><path d="M-9 0a5 5 0 1 1 7-4.4a6 6 0 1 1 9 1.4a4.4 4.4 0 1 1 2 3Z" fill="#2c6338"/><path d="M-8-4a3 2 0 1 1 4-1ZM1-9a4 2.6 0 1 1 5-1Z" fill="#4c9150" opacity=".8"/></g>`+
      `<g id="mt-piton1"><path d="M-37 0C-31-22-23-50-13-68C-9-76-3-81 3-80C9-79 12-72 16-62C24-42 32-20 39 0Z" fill="#427f4d"/><path d="M3-80C9-79 12-72 16-62C24-42 32-20 39 0H12C9-26 11-52 3-80Z" fill="#2e6542"/><path d="M-37 0C-31-22-23-50-13-68C-9-76-3-81 3-80C-6-73-12-59-18-40C-22-26-25-12-26 0Z" fill="#5a9c59"/><path d="M-5-62q-3 18-2 36M-15-42q-2 14-2 28M9-58q4 20 2 42M22-36q3 14 2 26M-1-74q1 8 0 14" fill="none" stroke="#214f33" stroke-width="1.2" stroke-linecap="round" opacity=".45"/></g>`+
      `<g id="mt-piton2"><path d="M-42 0C-36-16-31-34-21-48C-15-58-7-62 0-70C4-75 10-74 13-68C17-58 16-50 22-40C30-26 37-12 45 0Z" fill="#427f4d"/><path d="M6-73C10-74 12-70 13-68C17-58 16-50 22-40C30-26 37-12 45 0H15C11-22 14-48 6-73Z" fill="#2e6542"/><path d="M-42 0C-36-16-31-34-21-48C-15-58-7-62 0-70C2-72.4 4-73.6 6-73C-2-64-10-52-16-38C-22-24-28-10-29 0Z" fill="#5a9c59"/><path d="M-8-52q-3 16-3 30M2-62q2 18 0 40M-22-34q-2 12-2 22M24-30q2 12 1 20" fill="none" stroke="#214f33" stroke-width="1.2" stroke-linecap="round" opacity=".45"/></g>`;
    const yc=(x,y,a,l)=>y-a*(.5+.5*Math.sin(x/l+1.3))-a*.3*Math.sin(x/(l*.37)+.4);
    const colline=(y,a,l,fill)=>{let d=`M${X0} ${n(yc(X0,y,a,l))}`;for(let x=X0+25;x<=X1;x+=25)d+=`L${x} ${n(yc(x,y,a,l))}`;return `<path d="${d}L${X1} 1562L${X0} 1562Z" fill="${fill}" stroke="${fill}" stroke-width="2" stroke-linejoin="round"/>`;};
    /* les cryptomérias de Cilaos, par bouquets sur les premières pentes */
    let sap='';
    for(let x=X0+20;x<X1;x+=22+rnd()*64)sap+=`<use href="#mt-sapins" transform="translate(${n(x)} ${n(1522-rnd()*13)}) scale(${n(.5+rnd()*.35)})"/>`;
    s+=`<rect x="${X0}" y="1522" width="${W}" height="30" fill="#3f7650"/><g fill="#2d5f46">${sap}</g>`;
    const piton=(k,x,yb,e,m=1)=>`<use href="#mt-piton${k}" transform="translate(${x} ${yb}) scale(${n(e*m)} ${e})"/>`;
    /* La Chapelle (Gwenael, 18/12/2026 : « à Cilaos, ça s'appelle La Chapelle, c'est très connu ») : la gorge du Bras Rouge,
       deux immenses parois qui se touchent presque, une fente de lumière en haut, la rivière en bas.
       Refaite le 23/12/2026 (Gwenael : « une montagne verte qui est coupée, c'est brutal, dans le coin où il y a la
       cathédrale ») : c'était un rectangle posé devant un piton vert. C'est maintenant un éperon plissé comme le massif,
       qui descend des Salazes et s'enfonce dans la forêt des deux côtés ; plus aucun piton derrière. */
    s+=`<g transform="translate(76 306.800) scale(.8)">`+plisse(rugueux([[262,1522],[290,1506],[312,1490],[330,1470],[343,1460],[352,1448],[361,1451],[368,1441],[376,1443],[383,1443],[391,1437],[399,1446],[412,1444],[428,1460],[452,1466],[476,1486],[508,1500],[548,1522]],3),1545,['#5f9763','#4a7f5a','#3a6b4c','#2c5a40','#b7d3bd'],{am:5});
    /* la roche à nu, de chaque côté de la fente */
    s+=`<path d="M376 1443L368 1441L361 1451L356 1462L359 1476L352 1492L355 1508L348 1534H374L376.500 1480Z" fill="#7d958f"/><path d="M383 1443L391 1437L399 1446L402 1462L397 1478L405 1494L401 1510L410 1534H388L385 1480Z" fill="#5a746f"/><path d="M361 1451L368 1441L370 1470L364 1500L362 1534H348L355 1508L352 1492L359 1476L356 1462Z" fill="#94aba4"/>`;
    {const c0=`M376.400 1442.400Q379 1444 383.800 1442.200L382.600 1460L384.600 1478L388.500 1506L390 1534H371L373.500 1506L376.500 1480L375.600 1460Z`;
      s+=`<path d="${c0}" fill="#1c1a2c"/><path d="M371 1534L373.500 1506L376.500 1480L375.600 1460L376.400 1442.400L371 1447L368 1480L362 1534Z" fill="#8fa6a0" opacity=".8"/><path d="M378.600 1443.400h2.600l-.5 22l.5 14h-1.700l.3-14Z" fill="#fff6dc" opacity=".92"/>`+
        `<path d="M379.500 1489Q379 1500 378 1508Q376 1518 372 1534H387Q382 1520 381.600 1508Q381.500 1498 380.700 1489Z" fill="#bfe6f4"/>`;
      let plis='',clairs='';const qp=tirage(88);
      for(let k=0;k<8;k++){const u=k<4?355+k*4.6:389+(k-4)*4,h=1452+qp()*12,l=(1526-h)*(.45+qp()*.4),d=(u-380)*.12,t=`M${n(u)} ${n(h)}q${n(d*.4+qp()*3-1.5)} ${n(l*.5)} ${n(d)} ${n(l)}`;if(k%3===1)clairs+=t;else plis+=t;}
      s+=`<path d="${plis}" fill="none" stroke="#2c4a45" stroke-width="1.6" stroke-linecap="round" opacity=".5"/><path d="${clairs}" fill="none" stroke="#c3d6cc" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>`;
      let verts='';const q=tirage(61);
      for(const [x,y,r] of [[354,1451,4.400],[367,1444,3.800],[391,1441,3.800],[400,1448,4],[358,1478,3],[362,1464,2.400],[354,1500,3.400],[398,1480,3],[403,1500,3.200],[394,1464,2.200],[366,1490,2.200]])verts+=`M${x-r} ${y+1}a${r} ${n(r*.72)} 0 0 1 ${2*r} 0q${-r} ${n(r*(.4+q()*.4))} ${-2*r} 0Z`;
      s+=`<path d="${verts}" fill="#3f7f55"/>`;
      let pied='';for(let x=296;x<492;x+=11+q()*6){const d=Math.abs(x-390)/96;pied+=`<use href="#mt-sapins" transform="translate(${n(x)} ${n(1531-d*16+q()*3)}) scale(${n(.6+q()*.35)})"/>`;}
      s+=`<g fill="#2f5f50">${pied}</g><ellipse cx="392" cy="1524" rx="104" ry="8" fill="url(#mt-vap)" opacity=".5"/></g>`;}
    s+=colline(1530,13,37,'#3f7650');
    /* la rivière qui descend de la cascade, par la gorge */
    {const r=lisse([[50,1407,1.6],[44,1424,1.8],[53,1440,2],[41,1457,2.2],[31,1474,2.4],[13,1492,2.7],[-9,1512,3],[-38,1536,3.4],[-64,1558,3.8]],3);
      s+=`<path d="${ruban(r,1.7)}" fill="#7f95b9" opacity=".6"/><path d="${ruban(r)}" fill="#9fd6ec"/><path d="M${r.map(P).join('L')}" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 10"${an('mt-file',1.5,0,';--pas:-16px')}/>`;
      /* des rochers font la rive du bassin ; la rivière sort entre les deux du milieu */
      s+=`<path d="M46 1404.500Q50 1406 54 1404.500L53 1410H47Z" fill="#9fd6ec"/><path d="M13 1402.6q0.4-3.6 3.2-4.0q3.6-.2 4.8 4.0Z" fill="#4c5a62"/><path d="M14.6 1400.2q1.6-1.4 3.6-0.6" fill="none" stroke="#a9bcc4" stroke-width=".7" stroke-linecap="round"/><path d="M19 1405.2q0.5-4.5 4.0-5.0q4.5-.2 6.0 5.0Z" fill="#3f4b52"/><path d="M21.0 1402.2q2.0-1.8 4.5-0.8" fill="none" stroke="#a9bcc4" stroke-width=".7" stroke-linecap="round"/><path d="M28.6 1407q0.4-4.0 3.5-4.4q4.0-.2 5.3 4.4Z" fill="#55656d"/><path d="M30.4 1404.4q1.8-1.5 4.0-0.7" fill="none" stroke="#a9bcc4" stroke-width=".7" stroke-linecap="round"/><path d="M37.6 1408q0.3-3.1 2.7-3.4q3.1-.2 4.1 3.4Z" fill="#46545b"/><path d="M39.0 1406.0q1.4-1.2 3.1-0.5" fill="none" stroke="#a9bcc4" stroke-width=".7" stroke-linecap="round"/><path d="M56.4 1408q0.4-3.2 2.9-3.6q3.2-.2 4.3 3.6Z" fill="#46545b"/><path d="M57.8 1405.8q1.4-1.3 3.2-0.5" fill="none" stroke="#a9bcc4" stroke-width=".7" stroke-linecap="round"/><path d="M62.2 1407q0.5-4.3 3.8-4.8q4.3-.2 5.8 4.8Z" fill="#55656d"/><path d="M64.1 1404.1q1.9-1.7 4.3-0.7" fill="none" stroke="#a9bcc4" stroke-width=".7" stroke-linecap="round"/><path d="M71.4 1405.2q0.5-4.1 3.7-4.6q4.1-.2 5.5 4.6Z" fill="#3f4b52"/><path d="M73.2 1402.4q1.8-1.6 4.1-0.7" fill="none" stroke="#a9bcc4" stroke-width=".7" stroke-linecap="round"/><path d="M79.60000000000001 1402.6q0.4-3.4 3.0-3.8q3.4-.2 4.6 3.8Z" fill="#4c5a62"/><path d="M81.1 1400.3q1.5-1.3 3.4-0.6" fill="none" stroke="#a9bcc4" stroke-width=".7" stroke-linecap="round"/>`;
      A=`<path d="${r.filter((p,i)=>i%3==1&&p[1]<1532).map(p=>`M${P(p)}l-1.6 2.6`).join('')}" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round"${an('a-lueur',3.6,1)}/>`+A;}
    /* le village de Cilaos sur son plateau : les cases, les arbres, les carreaux de lentilles */
    s+=`<path d="M196 1536Q218 1513 268 1511H340Q380 1513 398 1536Q352 1541.500 297 1540.500T196 1536Z" fill="#5b9c58"/><path d="M196 1536Q218 1513 268 1511H340Q380 1513 398 1536" fill="none" stroke="#8cc36f" stroke-width="1.4" opacity=".7"/>`;
    /* Gwenael (23/12/2026) : à Cilaos, des cases plus créoles (celles de Mafate restent en tôle,
       toutes simples). Façade de couleur, toit à quatre pans et ses lambrequins blancs, porte au
       milieu entre deux fenêtres à volets, soubassement de pierre ; la rose rappelle la Villa Soledad.
       (x, y = pied de la façade ; c = toit, m = mur, v = volets.) Plus la case est loin (haut), plus
       elle est petite. */
    const caze=(x,y,c,m='#f0e3cd',v='#2f7fd0')=>`<g transform="translate(${x} ${y}) scale(${n(.5+(y-1512)*.014)})"><rect x="-8.6" y="-9" width="17.2" height="9" fill="${m}" stroke="#3a1d12" stroke-width=".8"/><path d="M-8.6-.6H8.6" stroke="#8a7b6b" stroke-width="1.2"/>`+
      `<rect x="-1.4" y="-6" width="2.8" height="6" fill="${v}" stroke="#3a1d12" stroke-width=".4"/><path d="M-5.9-5.6h2v3h-2ZM3.9-5.6h2v3h-2Z" fill="#33424f"/>`+
      evt('fenetres',16,`<path d="M-5.9-5.6h2v3h-2ZM3.9-5.6h2v3h-2Z" fill="#ffe27a"${an('mt-allume',16-Math.abs(x)%5,0)}/>`,' cache')+
      `<path d="M-6.6-5.8v3.4M-3.2-5.8v3.4M3.2-5.8v3.4M6.6-5.8v3.4" stroke="${v}" stroke-width="1.2"/>`+
      `<path d="M-10.4-8.4L-6.2-14.4H6.2L10.4-8.4Z" fill="${c}" stroke="#3a1d12" stroke-width=".8" stroke-linejoin="round"/><path d="M6.2-14.4L10.4-8.4H4.6L3-14.4Z" fill="#000" opacity=".16"/><path d="M-6.4-14.4H6.4" stroke="#fff" stroke-width=".5" opacity=".6"/><g class="dt"><path d="M-7.700-12.200H7.700M-9-10.200H9M-4-14.300L-6.500-8.500M-1.300-14.300L-2.200-8.500M1.300-14.300L2.200-8.500M4-14.300L6.500-8.500" stroke="#2b1a1a" stroke-width=".18" opacity=".5"/><path d="M.8-3h.01" stroke="#ffd97a" stroke-width=".5" stroke-linecap="round"/><path d="M-1-5.500h2v1.600h-2ZM-5.900-4.100h2M-4.900-5.600v3M3.900-4.100h2M4.900-5.600v3" fill="none" stroke="#fff" stroke-width=".2" opacity=".8"/></g>`+
      `<path d="M-10-8.2H10${'q-1 2-2 0'.repeat(10)}Z" fill="#fff" stroke="#3a1d12" stroke-width=".3"/></g>`;
    const boule=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#2f6a38"/><circle cx="${x-r*.3}" cy="${y-r*.3}" r="${n(r*.5)}" fill="#45884a"/>`;
    /* les carreaux de lentilles, la culture de Cilaos (Gwenael, 23/12/2026) : des touffes basses en rangs,
       qui filent vers le fond ; a, b = coins du fond, c, d = coins de devant */
    /* (Gwenael, 23/12/2026 au soir : « ce serait bien qu'ils varient, les champs de lentilles ») : chaque carreau en est à un
       autre moment de l'année, et ils changent lentement (2 minutes) : jeune et vert, mûr et doré, puis moissonné, les
       bottes en tas qui sèchent. `ret` = où il en est au départ. */
    const lentilles=(a,b,c,d,rangs,ret)=>{
      const pt=(u,v)=>[a[0]+(b[0]-a[0])*u+((d[0]-a[0])*(1-u)+(c[0]-b[0])*u)*v,a[1]+(b[1]-a[1])*u+((d[1]-a[1])*(1-u)+(c[1]-b[1])*u)*v];
      let r=`<path d="M${a}L${b}L${c}L${d}Z" fill="#a98a5c" stroke="#7d6a45" stroke-width=".5" stroke-linejoin="round"/>`;
      const semis=(f,g)=>{let t='';for(let i=0;i<8;i++){const v=((i+.6)/8)**1.35,w=.9+v*.9;let o='',h='';
        for(let k=0;k<rangs;k++){const [x,y]=pt((k+.5)/rangs,v);o+=`M${n(x)} ${n(y)}h.01`;h+=`M${n(x-w*.2)} ${n(y-w*.3)}h.01`;}
        t+=`<path d="${o}" stroke="${f}" stroke-width="${n(w*1.5)}" stroke-linecap="round"/><path d="${h}" stroke="${g}" stroke-width="${n(w*.8)}" stroke-linecap="round"/>`;}return t;};
      let bottes='';for(const [u,v] of [[.16,.3],[.5,.24],[.82,.34],[.3,.72],[.68,.78]]){const [x,y]=pt(u,v),w=1.500+v*1.200;bottes+=`<path d="M${n(x-w)} ${n(y+w*.5)}Q${n(x-w*.7)} ${n(y-w)} ${n(x)} ${n(y-w*1.200)}Q${n(x+w*.7)} ${n(y-w)} ${n(x+w)} ${n(y+w*.5)}Z" fill="#d9b25a" stroke="#8a6a2a" stroke-width=".4"/>`;}
      return r+`<g${an('mt-lent-c',120,ret)}${ret===80?'':' opacity="0"'}>${bottes}</g><g${an('mt-lent-b',120,ret)}${ret===45?'':' opacity="0"'}>${semis('#b8923a','#e6cc6a')}</g><g${an('mt-lent-a',120,ret)}${ret===5?'':' opacity="0"'}>${semis('#4f8a3a','#9ccb5a')}</g>`;};
    s+=lentilles([331,1518.5],[355.5,1518],[362,1523.6],[332,1524.4],10,5)+lentilles([332.2,1526],[363.6,1525.200],[371,1531.200],[333,1532.400],10,45)+lentilles([283,1529],[309,1529],[316,1537],[279,1537],10,80);
    /* à trouver, en zoomant beaucoup : un grimpeur chauve et barbu, sa corde en bandoulière, qui dit bonjour au pied des pitons
       (Gwenael, 23/12/2026 ; à la place du solitaire) */
    s+=boule(214,1532.400,3)+`<g transform="translate(205 1534) scale(.2)" stroke-linecap="round" stroke-linejoin="round"><path d="M-1.300-6V-.6M1.300-6V-.6" stroke="#35507a" stroke-width="2.100"/><path d="M-2 0h1.400M1 0h1.400" stroke="#2a1a16" stroke-width="1.200"/><path d="M-2.600-11.800L-4.600-7.600" stroke="${PEAU_G}" stroke-width="1.400"/><path d="M2.600-11.800L4.600-7.600" stroke="${PEAU_G}" stroke-width="1.400"/><path d="M-2.900-12.200Q0-13.400 2.900-12.200L2.500-5.400H-2.500Z" fill="#ff8a2a" stroke="#3a1d12" stroke-width=".5"/><path d="M-2.600-12Q1.600-9.400 2.400-6" fill="none" stroke="#2fd0c0" stroke-width="1.200"/>${crane(0,-15.900,1.300)}</g>`+boule(197,1534,2.600);
    /* Gwenael (18/12) : pas d'édifice religieux sur la carte : le village
       n'a que ses petites cases, de part et d'autre de la rue. */
    let pied='';for(const [x,y,l] of [[212,1548.500,3.200],[219,1549.600,3.800],[227,1549.200,2.800]])pied+=boule(x,y,l);   /* là où la route sort du dessin */
    s+=boule(243,1513.6,3.8)+boule(334,1511.6,4.4)+boule(379,1521,5.4);
    /* clin d'œil (18/12/2026, relevé) : la route de Cilaos, celle « aux 400 virages », qui monte
       au village en lacets serrés, et le car qui la grimpe. Le Car Jaune ne dessert pas Cilaos ; idée de Gwenael (18/12/2026) :
       un « car courant d'air », l'ancien car réunionnais d'après
       les photos d'époque : caisse rouge, flancs ouverts, toit crème et sa galerie, capot devant */
    /* Gwenael (23/12/2026) : « la route un peu plus dans la perspective » : large et ample en bas, étroite
       et serrée en haut, elle finit en rue du village. LACETS = son axe ; la largeur suit la hauteur
       (`large`), et le ruban est écrasé dans la profondeur (.5). Le chemin du car (`mt-lacets`) est
       calculé sur le même axe : ne pas changer l'un sans l'autre. */
    {const LACETS=[[212,1547],[222,1544.4],[238,1541.8],[254,1539.6],[261,1537.2],[255,1534.9],[240,1533.4],[226,1531.8],[220.5,1529.7],[225,1527.7],[238,1526.4],[248,1525],[251.5,1523.2],[248,1521.7],[240,1520.7],[234.5,1519.4],[236,1517.9],[244,1516.9],[258,1516],[276,1515.3],[296,1514.9],[309,1514.8],[317,1513.6]];
      const large=y=>2.2+(y-1515)*.2,axe=[];
      for(let i=0;i<LACETS.length-1;i++)for(let k=0;k<6;k++){const t=k/6,P=j=>LACETS[Math.max(0,Math.min(LACETS.length-1,i+j))],
        c=q=>.5*(2*P(0)[q]+(P(1)[q]-P(-1)[q])*t+(2*P(-1)[q]-5*P(0)[q]+4*P(1)[q]-P(2)[q])*t*t+(3*P(0)[q]-P(-1)[q]-3*P(1)[q]+P(2)[q])*t*t*t);axe.push([c(0),c(1)]);}
      const ruban2=(plus,dy)=>{const g=[],d=[];axe.forEach(([x,y],i)=>{const a=axe[Math.max(0,i-1)],b=axe[Math.min(axe.length-1,i+1)],tx=b[0]-a[0],ty=(b[1]-a[1])*2,l=Math.hypot(tx,ty)||1,w=large(y)/2+plus;
        g.push(`${n(x-ty/l*w)} ${n(y+tx/l*w*.5+dy)}`);d.unshift(`${n(x+ty/l*w)} ${n(y-tx/l*w*.5+dy)}`);});return `M${g.join('L')}L${d.join('L')}Z`;};
      s+=`<path d="${ruban2(.9,.9)}" fill="#3f7a44"/><path d="${ruban2(.6,0)}" fill="#6a5a48" stroke="#6a5a48" stroke-width=".3" stroke-linejoin="round"/><path d="${ruban2(0,0)}" fill="#d9cfb8"/>`+
        /* Gwenael : « une petite voiture qui monte », virages en épingle arrondis ; le car part du bas,
           rapetisse en s'éloignant et suit le chemin `mt-lacets` (soley.css) ; animations coupées, il attend dans un lacet */
        evt('car',30,`<g transform="translate(0 1500)"><g${an('mt-lacets',30,0)}><g transform="translate(0 -1.4)">`+
        `<path d="M-4.6-5h8M-4.2-5v1.2M3-5v1.2" fill="none" stroke="#5a4636" stroke-width=".45"/><rect x="-4.6" y="-3.7" width="8.6" height=".9" rx=".3" fill="#f3ead6" stroke="#3a1d12" stroke-width=".4"/><rect x="-4.3" y="-2.8" width="7.9" height="1.5" fill="#2e2320"/><circle cx="-2.4" cy="-2" r=".45" fill="#f2c9a0"/><circle cx="-.4" cy="-2" r=".45" fill="#8a5a3a"/><circle cx="1.6" cy="-2" r=".45" fill="#f2c9a0"/><path d="M-4.4-1.4H3.8V.4H-4.4Z" fill="#d23a2e" stroke="#3a1d12" stroke-width=".4" stroke-linejoin="round"/><path d="M3.8-1.4H5.4Q6-1.4 6-.8V.4H3.8Z" fill="#d23a2e" stroke="#3a1d12" stroke-width=".4" stroke-linejoin="round"/>${ecrit(-.4,-.15,"COURANT D'AIR",.85,'#fff3d6')}<circle cx="-2.6" cy=".6" r=".95" fill="#211a1a"/><circle cx="-2.6" cy=".6" r=".4" fill="#f3ead6"/><circle cx="4.1" cy=".6" r=".95" fill="#211a1a"/><circle cx="4.1" cy=".6" r=".4" fill="#f3ead6"/></g></g></g>`,' cache');}
    s+=`<g transform="translate(299 1534.600) scale(.36)" stroke-linecap="round" stroke-linejoin="round"><path d="M-1.300-6V-.300M1.300-6V-.300" stroke="#3a3f5c" stroke-width="2.200"/><g${an('mt-ramasse',34,12)}><path d="M-2.600-6V-11.500Q-2.600-13 0-13Q2.600-13 2.600-11.500V-6Z" fill="#c8322f" stroke="#3a1d12" stroke-width=".6"/><path d="M1.800-11.500L4.800-7.600" stroke="#8a5432" stroke-width="1.700"/><circle cy="-15.200" r="2.500" fill="#8a5432"/><path d="M-4.600-16H4.600Q2.800-16.800 2.200-19H-2.200Q-2.800-16.800-4.600-16Z" fill="#e8c878" stroke="#3a1d12" stroke-width=".5"/></g></g>`;
    s+=panneau(270.500,1537.500,['CILAOS'],1,'#f6f3ea','#1d1a2c')+panneau(326.500,1537,['LENTILLES'],.75)+panneau(315.500,1526.500,['BRODERIE'],.6);
    /* les cases, du fond vers l'avant, après la route : celles du fond la bordent */
    s+=caze(258,1513.6,'#c9423e','#ffd98a','#39855a')+caze(276,1512.6,'#8b4a3a','#f5a6b4','#7d8791')+caze(295,1512.4,'#c9423e','#fff3d6','#c9423e')+caze(317,1513,'#5f7f9c','#ffffff')+
      boule(289,1523,3)+boule(322,1523.4,3.8)+caze(273,1526.6,'#c9423e','#bfe3ee')+caze(306,1525.8,'#4d8a5a','#e4efc4','#2f6a4a');
    s+=plante('vigne',345,1513,.42);
    /* le premier plan : une dernière colline et ses bosquets */
    let bos='';
    for(let x=X0+30;x<X1;x+=34+rnd()*80){if(x>96&&x<326)continue;bos+=`<use href="#mt-bosquet" transform="translate(${n(x)} ${n(yc(x,1548,9,43)+2)}) scale(${n((rnd()<.5?-1:1)*(.8+rnd()*.5))} ${n(.8+rnd()*.5)})"/>`;}
    s+=colline(1548,9,43,'#3c7446')+bos+pied;
    return s+A+oiseaux;
  };
  /* ===== LES CHAMPS DE CANNE : des carreaux pleins de cannes debout ===== */
  /* Gwenael (17/12/2026) : « quand tu as un champ de canne, c'est plein de cannes debout ».
     D'après les photos (Salazie, la côte Est) : un carreau est un BLOC de cannes — devant,
     le mur des tiges serrées avec leur paille sèche ; dessus, le tapis des feuilles. Cinq
     rangées de carreaux montent la pente, de plus en plus petites et pâles. Chaque carreau
     a son âge : canne haute, canne en fleur (les flèches mauves), jeune canne en lignes,
     carreau coupé avec ses tas de cannes ; entre eux, les chemins de terre rouge. Le
     sentier passe par un chemin de cannes. Le vent couche les feuilles des deux rangées
     de devant. Les murs et les tapis sont des motifs (`<pattern>`) : le dessin reste léger. */
  const dessinCanne=()=>{
    const rnd=tirage(977);
    const BRUME='#b9d2c0', TERRE='#9d6442';
    /* b : pied du mur ; h : hauteur du mur ; c : profondeur du tapis de feuilles */
    const rangs=[{b:1576,h:15,c:8},{b:1608,h:20,c:9},{b:1648,h:26,c:10},{b:1698,h:34,c:12},{b:1764,h:39,c:13}];
    plusDefs+=`<linearGradient id="mt-voile" gradientUnits="userSpaceOnUse" x1="0" y1="1542" x2="0" y2="1560"><stop offset="0" stop-color="${BRUME}" stop-opacity="0"/><stop offset="1" stop-color="${BRUME}"/></linearGradient>`;
    const HAUT=1550, voile=[.171,.136,.11,.09,0];
    /* --- les motifs, dessinés à l'échelle de la rangée de devant (mur de 46) --- */
    const mur=(id,sombre,moyen,t1,t2)=>`<pattern id="${id}" patternUnits="userSpaceOnUse" x="0" y="-52" width="44" height="52"><g transform="translate(0 52)">
      <path d="M0 0V-45l2.7-5 2.8 5 2.7-3.5 2.8 3.5 2.7-6.5 2.8 6.5 2.7-4 2.8 4 2.7-5.5 2.8 5.5 2.7-3 2.8 3 2.7-6.5 2.8 6.5 2.7-4.5 2.8 4.5V0Z" fill="${sombre}"/>
      <path d="M5-31l-3.2-9M5-31l3.6-8M16-34l-3-7M16-34l3.6-8M27.5-30l-3.4-9M27.5-30l3.2-8M38-33l-3-8M38-33l3.8-7" fill="none" stroke="${moyen}" stroke-width="2" stroke-linecap="round"/>
      <path d="M0 0V-27l5 2 6-3 5 3 6-2 6 3 5-3 6 2 5-2V0Z" fill="#4c4a1c"/>
      <path d="M3 0l.6-31M14.4 0l-.8-27M25 0l.5-34M36.4 0l-.4-29" stroke="${t1}" stroke-width="3" stroke-linecap="round"/>
      <path d="M8.6 0l-.7-28M19.8 0l.9-33M41 0l.4-31" stroke="${t2}" stroke-width="3" stroke-linecap="round"/><path d="M30.6 0l-.5-26" stroke="#a8705a" stroke-width="3" stroke-linecap="round"/>
      <path d="M3 0l.6-31M14.4 0l-.8-27M25 0l.5-34M36.4 0l-.4-29M8.6 0l-.7-28M19.8 0l.9-33M30.6 0l-.5-26M41 0l.4-31" stroke="#6a5320" stroke-width="3" stroke-dasharray="1 7.4" opacity=".8"/>
      <path d="M3.4-19l-2.6 6.5M14-12l3 6.5M25.4-23l2.8 6.5M36.2-16l-3 6.5M20-21l-2.6 6M30.4-9l2.6 6M8.4-8l-2.4 5.5" stroke="#e7daa6" stroke-width="1.1" stroke-linecap="round" opacity=".9"/>
      <rect y="-4" width="44" height="4" fill="#14240f" opacity=".24"/></g></pattern>`;
    const toit=(id,fond,clair,sombre,plus='')=>`<pattern id="${id}" patternUnits="userSpaceOnUse" width="22" height="12">
      <rect width="22" height="12" fill="${fond}"/>
      <path d="M0 9.6h6M11 12h6M6 4h5M16.5 6h5" stroke="${sombre}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
      <path d="M3 8.5l-2.6-3.6M3 8.5l.5-5.2M3 8.5l3.6-3.6M14 11l-2.6-3.6M14 11l.5-5.2M14 11l3.6-3.6M8.6 3.4l-2.2-2.6M8.6 3.4l2.6-2.8M19.4 5.2l-2.6-3.2M19.4 5.2l2-3.6" fill="none" stroke="${clair}" stroke-width="1.3" stroke-linecap="round"/>${plus}</pattern>`;
    plusDefs+=mur('mt-mur-h','#366f2d','#5b9a38','#c9ae48','#a9b64c')+mur('mt-mur-v','#44822f','#6faa3d','#d6c056','#bcc658')+
      toit('mt-toit-h','#5b9a38','#9acb52','#366f2d')+toit('mt-toit-v','#6faa3d','#b4dc62','#44822f')+
      toit('mt-toit-f','#5b9a38','#9acb52','#366f2d','<g fill="#e6d6f0"><ellipse cx="6.4" cy="3" rx="1.3" ry="1.9"/><ellipse cx="17.4" cy="7.4" rx="1.3" ry="1.9"/><ellipse cx="12.3" cy="1.4" rx="1" ry="1.4"/></g>')+
      `<pattern id="mt-jeune" patternUnits="userSpaceOnUse" width="18" height="10"><rect width="18" height="10" fill="#8fc64d"/><path d="M0 9.3h18" stroke="${TERRE}" stroke-width="1.5" opacity=".55"/>
        <path d="M4 8.4l-2.8-4M4 8.4l.3-5.4M4 8.4l3.2-4M13 8.4l-2.8-4M13 8.4l.3-5.4M13 8.4l3.2-4" fill="none" stroke="#4f9434" stroke-width="1.5" stroke-linecap="round"/><path d="M4 8.4l-1.2-4.6M13 8.4l1.6-4.8" fill="none" stroke="#c9ea78" stroke-width="1.1" stroke-linecap="round"/></pattern>
      <pattern id="mt-chaume" patternUnits="userSpaceOnUse" width="30" height="12"><rect width="30" height="12" fill="#b9a26a"/>
        <path d="M1 3.6l5-1.4M9 1.6l4.6 1.8M17 3l5.4-1M24 1.4l4.4 1.6M3 9.4l4.6 1.2M12 8.4l5-1.4M20 10l4.8-1.6M26 7.6l3.6 1.6" stroke="#dcc792" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M5 6.4l-1.8-2.2M5 6.4l.4-2.8M5 6.4l2-2.2" fill="none" stroke="#5f9a38" stroke-width="1.1" stroke-linecap="round"/><path d="M12.5 6.6h1.6M20 6.6h1.6M27.5 6.6h1.6" stroke="#6a4c2a" stroke-width="1.6" stroke-linecap="round"/></pattern>
      <pattern id="mt-herbe" patternUnits="userSpaceOnUse" width="20" height="12"><rect width="20" height="12" fill="#86ad4e"/>
        <path d="M4 10l-1.6-4M4 10l1-4.6M14 5l-1.6-4M14 5l1.2-4.2M9.6 8l-1.2-3M17 11.4l1-3.6" fill="none" stroke="#5f8f3a" stroke-width="1.2" stroke-linecap="round"/><path d="M9 11.4l.9-3.6M18.4 7l-1-3.4M1.4 4.6l.8-3" fill="none" stroke="#b3d670" stroke-width="1.1" stroke-linecap="round"/></pattern>`;
    /* un jeu de motifs par rangée : même dessin, réduit, calé sur le pied du mur */
    rangs.forEach((rg,r)=>{for(const g of ['mur-h','mur-v','toit-h','toit-v','toit-f','jeune','chaume','herbe'])
      plusDefs+=`<pattern id="mt-${g}${r}" href="#mt-${g}" patternTransform="translate(0 ${rg.b}) scale(${n(rg.h/46)})"/>`;});
    /* --- les grappes de feuilles de la frange (cinq cannes), posées devant les murs --- */
    const grappe=(id,graine,fleur)=>{
      const q=tirage(graine);let A='',B='',F='',T='';
      for(let k=0;k<5;k++){
        const x=n(3.5+k*7+(q()-.5)*3), L=16+q()*7, v=1+q()*2;      /* v : le vent couche un peu tout vers la droite */
        A+=`M${x} 0q${n(-L*.35+v)} ${n(-L)} ${n(-L+v)} ${n(-L*.25)}M${x} 0q${n(L*.4+v)} ${n(-L*.95)} ${n(L*1.05+v)} ${n(-L*.2)}`;
        B+=`M${x} 0q${n(-L*.15+v)} ${n(-L*.8)} ${n(-L*.55+v)} ${n(-L*.75)}M${x} 0q${n(L*.08+v)} ${n(-L*.6)} ${n(v)} ${n(-L*1.2)}M${x} 0q${n(L*.25+v)} ${n(-L*.85)} ${n(L*.65+v)} ${n(-L*.6)}`;
        /* la flèche : une tige de paille (pas un trait gris, qui faisait de la pluie, 18/12) et le plumet */
        if(fleur&&k%2===0){const hf=18+q()*6, pf=2+q()*3;
          T+=`M${x} ${n(-L*.5)}l${n(pf)} ${n(-hf)}`;
          F+=`M${n(+x+pf)} ${n(-L*.5-hf)}q-3-6 .8-13q3.2 6.2-.8 13`;}
      }
      return `<g id="${id}"><path d="${A}" fill="none" stroke="#5b9a38" stroke-width="2" stroke-linecap="round"/><path d="${B}" fill="none" stroke="#a4d257" stroke-width="1.6" stroke-linecap="round"/>`+
        (F?`<path d="${T}" stroke="#b8b06a" stroke-width="1.3" stroke-linecap="round"/><path d="${F}" fill="#f1e7f7" stroke="#d3c0e2" stroke-width=".8" stroke-linejoin="round"/>`:'')+'</g>';
    };
    plusDefs+=grappe('mt-cn0',11)+grappe('mt-cn1',29)+grappe('mt-cn2',47)+grappe('mt-cn3',83)+grappe('mt-cf0',61,true)+grappe('mt-cf1',97,true);
    /* un flamboyant en fleur (décembre !) : tronc court, grand parasol rouge */
    const flamboyant=(x,y,e)=>{
      let t=`<ellipse cx="${n(x)}" cy="${n(y-18*e)}" rx="${n(22*e)}" ry="${n(4.600*e)}" fill="#3f7a2c"/>`;
      t+=`<path d="M${n(x-1.6*e)} ${y}L${n(x-e)} ${n(y-9*e)}L${n(x-9*e)} ${n(y-17*e)}M${n(x+1.2*e)} ${y}L${n(x+e)} ${n(y-10*e)}L${n(x+10*e)} ${n(y-17*e)}M${n(x)} ${n(y-8*e)}L${n(x)} ${n(y-19*e)}" fill="none" stroke="#4f3524" stroke-width="${n(2.6*e)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      for(const [dx,dy,rx,ry,c] of [[-13,-21,11,6.5,'#c9301c'],[12,-21,12,6.5,'#c9301c'],[0,-24,14,7.5,'#e04422'],[-7,-25,8,5,'#f0602c'],[8,-26,7,4.5,'#f0602c'],[-1,-28,6,3.5,'#ff8a3d']])
        t+=`<ellipse cx="${n(x+dx*e)}" cy="${n(y+dy*e)}" rx="${n(rx*e)}" ry="${n(ry*e)}" fill="${c}"/>`;
      t+=`<g class="dt" transform="translate(${n(x)} ${n(y)}) scale(${n(e)})" stroke-linecap="round"><path d="M-20-20h.01M-16-23h.01M-12-19h.01M-9-24h.01M-5-28h.01M-3-23h.01M1-20h.01M3-29h.01M7-24h.01M11-27h.01M14-21h.01M18-23h.01M20-19h.01" stroke="#ffd9a0" stroke-width=".9"/><path d="M-18-21l1.200 .5M-13-25l1.200 .3M-7-21l1.200 .4M0-26l1.200 .3M5-21l1.200 .4M9-28l1.200 .3M16-19l1.200 .4" stroke="#8f1c10" stroke-width=".6"/><path d="M-6-16q-.600 3 .300 5M5-16q.600 2.600-.200 4.600" fill="none" stroke="#5a3a1e" stroke-width=".8"/></g>`;
      return t;
    };
    /* un arbre rond (manguier, pied de letchi) */
    const arbre=(x,y,e)=>`<path d="M${n(x)} ${y}v${n(-9*e)}" stroke="#4f3524" stroke-width="${n(2.6*e)}" stroke-linecap="round"/><ellipse cx="${n(x)}" cy="${n(y-15*e)}" rx="${n(12*e)}" ry="${n(10*e)}" fill="#2f6a34"/><ellipse cx="${n(x-3*e)}" cy="${n(y-18*e)}" rx="${n(7*e)}" ry="${n(5.5*e)}" fill="#43873f"/>`;
    /* LA VIEILLE USINE (Gwenael, 25/12/2026), à côté du chemin : la halle de pierre au toit de tôle rouillée, le moulin
       au grand pignon, la cheminée de briques, la roue du moulin couchée contre le mur. Ses fenêtres (`usine-feux`)
       ne s'allument que lorsque l'élève a remis la machine en marche. x, y : le coin bas gauche. */
    const vieilleUsine=(x,y)=>{
      const T='#4a2a1c', q=tirage(71);
      const arc=(a,b,l,h)=>`M${a} ${b}v${n(-h+l*.5)}q${n(l/2)} ${n(-l*.75)} ${l} 0v${n(h-l*.5)}Z`;
      const FEN=[40,50,60,70,80].map(a=>arc(a,-7.500,5,12)).join('')+arc(10,-21,5,8);
      let s=`<g transform="translate(${x} ${y})" stroke-linejoin="round"><path d="M-22 3.500V-28Q30-37 128-30V3.500Z" fill="#a8764c"/><path d="M-22 3.500V-6Q50-11 128-5V3.500Z" fill="#bd8c5e"/><path d="M-10-3h9M20 1.500h12M58-1h10M112 .5h9M84 2h8M-16 1h6" stroke="#8f6040" stroke-width="1" stroke-linecap="round"/>`;
      /* la cheminée : socle, fût qui s'affine, couronne ; des herbes ont poussé en haut */
      s+=`<path d="M98.500-12L100.600-82H107.400L109.500-12Z" fill="#c26a50" stroke="${T}" stroke-width="1"/><path d="M104.600-12L105-82H107.400L109.500-12Z" fill="#94493a"/>`;
      let j='';for(let k=0;k<13;k++){const yy=-16-k*5, w=5.300-k*.15;j+=`M${n(104-w)} ${yy}h${n(2*w)}`;for(let i=0;i<3;i++)j+=`M${n(104-w+2+i*3+(k%2)*1.500)} ${yy}v-5`;}
      s+=`<path d="${j}" stroke="${T}" stroke-width=".45" opacity=".5"/><path d="M99.200-34h9.600M99.900-58h8.200" stroke="#3f3a3a" stroke-width="1.300"/><path d="M99-82h10v-3h-1.200v-2.600h-7.600v2.600h-1.200Z" fill="#e0cfb2" stroke="${T}" stroke-width=".9"/><path d="M101.500-87.500q-1-3-3-3.500M102.500-87.500q0-3.500 1-5M104-87.500q1.500-3 3.500-3" fill="none" stroke="#5f9a38" stroke-width="1" stroke-linecap="round"/>`+
        `<path d="M95.500 0V-13H112.500V0Z" fill="#d9c7a4" stroke="${T}" stroke-width="1"/><path d="${arc(101,0,6,9)}" fill="#3a2620" stroke="${T}" stroke-width=".7"/>`;
      /* la halle : long mur de pierre chaulée, toit de tôle à lanterneau, quelques tôles manquent */
      s+=`<rect x="27" y="-25" width="68" height="25" fill="#e6d6b4" stroke="${T}" stroke-width="1"/>`;
      let p='';for(let k=0;k<26;k++)p+=`M${n(29+q()*62)} ${n(-3-q()*20)}h${n(1.500+q()*2)}`;
      s+=`<path d="${p}" stroke="#b9a27c" stroke-width="1" stroke-linecap="round"/><path d="M27 0V-3.500H95V0Z" fill="#b7a183"/>`+
        `<path d="M23-25L31-42H91L99-25Z" fill="#a9553a" stroke="${T}" stroke-width="1"/><path d="M31-42H61L56-25H23Z" fill="#bd6846"/>`;
      let t='';for(let k=1;k<15;k++){const u=k/15;t+=`M${n(31+60*u)} -42L${n(23+76*u)} -25`;}
      s+=`<path d="${t}" stroke="#7a3a26" stroke-width=".7"/><path d="M28.500-36.500h65M25.500-30.500h71" stroke="#7a3a26" stroke-width=".5" opacity=".7"/>`+
        `<path d="M70.500-36.500L71.300-30.500H77L75.600-36.500Z" fill="#33211c"/><path d="M71.500-34h4.500" stroke="#8a6a48" stroke-width=".8"/><path d="M40-36.500L38.200-30.500H43.400L44.800-36.500Z" fill="#8f9aa3" stroke="#5c666e" stroke-width=".5"/>`+
        `<rect x="46" y="-46.500" width="30" height="5.500" fill="#5a3a2c" stroke="${T}" stroke-width=".8"/><path d="M49-46v4.500M53-46v4.500M57-46v4.500M61-46v4.500M65-46v4.500M69-46v4.500M73-46v4.500" stroke="#c9a985" stroke-width=".8"/><path d="M43.500-46L48-51H74L78.500-46Z" fill="#bd6846" stroke="${T}" stroke-width=".9"/>`;
      /* le moulin : le pignon, sa grande porte et son œil-de-bœuf */
      s+=`<path d="M1 0V-27L14.500-44L28 -27V0Z" fill="#efe1c2" stroke="${T}" stroke-width="1"/><path d="M-2.500-25L14.500-47L31.500-25" fill="none" stroke="${T}" stroke-width="4.200" stroke-linecap="round"/><path d="M-2.500-25L14.500-47L31.500-25" fill="none" stroke="#bd6846" stroke-width="2.600" stroke-linecap="round"/><path d="M1 0V-3.500H28V0Z" fill="#b7a183"/>`+
        `<circle cx="14.500" cy="-34" r="3" fill="#3a2620" stroke="${T}" stroke-width=".8"/><path d="${arc(7.500,0,14,17)}" fill="#3a2620" stroke="${T}" stroke-width=".9"/><path d="M8 0V-11.500L12.500-9.500V0Z" fill="#6f7f4a" stroke="${T}" stroke-width=".7"/>`+
        `<path d="${FEN}" fill="#3a2620" stroke="${T}" stroke-width=".8"/>`.replace(arc(10,-21,5,8),'');
      s+=`<g class="usine-feux"><circle cx="14.500" cy="-34" r="2.600" fill="#ffd23c"/><path d="M12.500 0V-15.500Q14.500-17 16.500-15.500Q20.500-14 21 -10V0Z" fill="#ffc94d"/><path d="${[40,50,60,70,80].map(a=>arc(a+.5,-8,4,11)).join('')}" fill="#ffd95a"/></g>`+
        `<path d="M42.500-7.500v-11.500M52.500-7.500v-11.500M62.500-7.500v-11.500M72.500-7.500v-11.500M82.500-7.500v-11.500M40-13h5M50-13h5M60-13h5M70-13h5M80-13h5" stroke="${T}" stroke-width=".6"/>`;
      /* le lierre, et la roue dentée du vieux moulin posée contre le mur */
      s+=`<path d="M94.500-2q-3-7-.5-13t-3-11" fill="none" stroke="#4d8a3a" stroke-width="2.600" stroke-linecap="round"/><path d="M92-6h.01M95-9h.01M91.500-14h.01M95-17h.01M90-21h.01M93.500-24h.01M88.500-26h.01" stroke="#7fb648" stroke-width="2.600" stroke-linecap="round"/>`;
      let d='';for(let k=0;k<10;k++){const a=k*Math.PI/5;d+=`M${n(33.500+5.500*Math.cos(a))} ${n(-6+5.500*Math.sin(a))}L${n(33.500+7.300*Math.cos(a))} ${n(-6+7.300*Math.sin(a))}`;}
      s+=`<path d="${d}" stroke="#3c434b" stroke-width="2"/><circle cx="33.500" cy="-6" r="5" fill="none" stroke="#3c434b" stroke-width="2.600"/><path d="M29-6h9M33.500-10.500v9" stroke="#3c434b" stroke-width="1.300"/><circle cx="33.500" cy="-6" r="1.500" fill="#8b95a1"/>`;
      return s+'</g>';
    };
    /* le sol : un talus d'herbe sous les pitons, puis la terre rouge des chemins */
    let s=bande(tirage(53),HAUT,7,64,false,1580,'#6f9c4c')+`<rect x="${X0}" y="${HAUT}" width="${W}" height="${1770-HAUT}" fill="${TERRE}"/>`;
    const deco={0:[['letchi',-610,.5],['a',-52,.42],['manguier',-40,.46],['a',-27,.4],['f',-232,.5],['letchi',96,.5],['cocotier',548,.52],['manguier',930,.46]],
      1:[['letchi',374,.66],['manguier',-470,.56],['latanier',-338,.7],['f',-306,.6],['cocotier',704,.74],['f',1040,.6]],
      2:[['f',338,.72],['letchi',-150,.8],['f',612,.76],['manguier',860,.66],['f',-690,.74]],
      3:[['manguier',470,.8],['bananiers',-300,1],['f',-520,.92],['f',820,.9]]};
    rangs.forEach((rg,r)=>{
      const e=rg.h/46, yb=rg.b, yh=r?rangs[r-1].b:HAUT;
      /* le chemin de cannes du sentier : une allée d'herbe, la terre battue au milieu */
      const xs=[0,.25,.5,.75,1].map(t=>sentier(yb+(yh-yb)*t)), lt=12+7*e, m=lt+3+4*e;
      const g=Math.min(...xs)-m, d=Math.max(...xs)+m;
      s+=`<rect x="${n(g)}" y="${yh-2}" width="${n(d-g)}" height="${yb-yh+4}" fill="url(#mt-herbe${r})"/>`+
        `<path d="M${xs.map((x,i)=>`${n(x-lt)} ${n(yb+2+(yh-yb-4)*i/4)}`).join('L')}L${xs.map((x,i)=>`${n(x+lt)} ${n(yb+2+(yh-yb-4)*i/4)}`).reverse().join('L')}Z" fill="#b98a5c"/>`;
      /* les arbres plantés sur le chemin, derrière cette rangée (25/12/2026 : le flamboyant ne pousse plus derrière la vieille usine,
         et la cheminée de pierre du fond, qui faisait une deuxième usine, est partie) */
      for(const [q,x,ee] of (deco[r]||[]))s+=q==='f'?flamboyant(x,yb-rg.h-rg.c+2,ee):q==='a'?arbre(x,yb-rg.h-rg.c+2,ee):plante(q,x,yb-rg.h-rg.c+2,ee);
      /* Gwenael marche au loin, tout petit, entre deux rangées */
      if(r===2)s+=`<g transform="translate(390 ${yh+3})"><g${an('mt-lui-va',96,20)}><g${an('mt-lui-tourne',96,20)}><g transform="scale(.36)">${jambes('#3d4a63',1.800,1.500)}<rect x="-2.700" y="-12.600" width="5.400" height="8.200" rx="1.800" fill="#ff8a2a" stroke="#3a1d12" stroke-width=".5"/>${bras(2.500,PEAU_G)}${crane(0,-15,1.050)}</g></g></g></g>`;
      /* les carreaux, à gauche et à droite de l'allée. Tous les carreaux d'un même genre
         tiennent dans UN tracé par rangée (tapis, mur, ombre) : peu d'éléments, peu d'octets */
      const P=[], larg=()=>(70+rnd()*120)*(.62+.55*e), trou=()=>(5+8*e)*(.7+rnd()*.6);
      for(let x=d;x<X1;){const w=larg();P.push([x,Math.min(X1+10,x+w)]);x+=w+trou();}
      for(let x=g;x>X0;){const w=larg();P.unshift([Math.max(X0-10,x-w),x]);x-=w+trou();}
      const ig=P.findIndex(p=>p[0]>=d-.01)-1;       /* le carreau juste à gauche de l'allée */
      const T={h:'',v:'',f:''}, M={h:'',v:''}, S={jeune:'',chaume:''}, {h,c}=rg, hm=n(h*52/46);
      let prec='', ombre='', tas1='', tas2='';
      /* la frange de la rangée en trois groupes : des bandes de 60 de large, chacune un tiers
         de cycle en retard sur sa voisine de gauche : une risée traverse le champ */
      const FR=['','',''], e3=n(e);
      P.forEach(([xa,xb],i)=>{
        let genre;
        if(r===4&&i===ig)genre='haute';else if(r===4&&i===ig+1)genre='fleur';
        else do{const t=rnd();genre=t<.36?'haute':t<.62?'verte':t<.78?'fleur':t<.91?'jeune':'coupee';}while(genre===prec);
        prec=genre;
        const x=Math.round(xa), w=Math.round(xb-xa);
        if(genre==='jeune'||genre==='coupee'){
          S[genre==='jeune'?'jeune':'chaume']+=`M${x} ${yb}h${w}v${-h-c}h${-w}Z`;
          if(genre==='coupee'){            /* les tas de cannes coupées, en attente du chargement */
            const nt=Math.max(1,Math.round(w/(50*e+40)));
            for(let k=0;k<nt;k++){
              const tx=x+w*(k+.3+rnd()*.4)/nt, ty=yb-(h+c)*(.2+rnd()*.5), l=9+12*e;
              for(let j=0;j<4;j++){const q=`M${n(tx-l/2+j*e)} ${n(ty-j*(1+1.5*e))}h${n(l-j*2*e)}`;if(j%2)tas1+=q;else tas2+=q;}
            }
          }
          return;
        }
        const v=genre==='verte'?'v':'h';
        T[genre==='fleur'?'f':v]+=`M${x} ${yb-h+2}h${w}v${-c-2}h${-w}Z`;
        M[v]+=`M${x} ${yb}h${w}v-${hm}h${-w}Z`;
        ombre+=`M${x+w} ${yb}v${-h}h${n(-2.6*e)}v${h}Z`;
        if(r>=3){                          /* la frange : des grappes de cinq cannes, en deux groupes que le vent couche à contretemps */
          const m=Math.max(1,Math.round(w/(35*e))), pas=w/m/e;
          for(let k=0;k<m;k++){const xa=x+k*pas*e3, q=Object.values(COUPES).find(o=>r===4&&xa>o.x-9&&xa<o.x+LC-6);
            const u=`<use href="#mt-c${genre==='fleur'?'f'+(k%2):'n'+Math.floor(rnd()*4)}" x="${n(xa/e3)}" y="${n((rnd()-.5)*3)}"/>`;
            if(q)q.f+=u;else FR[((Math.floor((xa+2000)/60))%3+3)%3]+=u;}
          for(let j=0;j<Math.min(2,m);j++){rnd();rnd();}     /* (même suite de tirages qu'avant : le dessin ne bouge pas) */
        }
      });
      for(const k of ['h','v','f'])if(T[k])s+=`<path d="${T[k]}" fill="url(#mt-toit-${k}${r})"/>`;
      for(const k of ['jeune','chaume'])if(S[k])s+=`<path d="${S[k]}" fill="url(#mt-${k}${r})"/>`;
      for(const k of ['h','v'])if(M[k])s+=`<path d="${M[k]}" fill="url(#mt-mur-${k}${r})"/>`;
      s+=`<path d="${ombre}" fill="#14240f" opacity=".3"/>`;
      if(tas1)s+=`<path d="${tas1}" stroke="#b8923e" stroke-width="${n(1+1.5*e)}" stroke-linecap="round"/><path d="${tas2}" stroke="#8e6f4a" stroke-width="${n(1+1.5*e)}" stroke-linecap="round"/>`;
      if(r>=3)s+=`<g transform="translate(0 ${n(yb-h+3*e)}) scale(${e3})">`+FR.map((f,i)=>f?`<g${an('mt-vent',5.2,n([3.4667,1.7333,0][i]))}>${f}</g>`:'').join('')+
        (r===4?Object.entries(COUPES).map(([k,o],i)=>evt('coupe-'+k,100,`<g${an('mt-vent',5.2,[1.7333,3.4667][i])}>${o.f}</g>`,' inverse')).join(''):'')+'</g>';
      if(r===2)s+=vieilleUsine(4,yb-3);
      /* la brume des lointains : un voile de plus sur tout ce qui est derrière */
      if(voile[r])s+=`<rect x="${X0}" y="${HAUT-8}" width="${W}" height="${yb+3-HAUT+8}" fill="url(#mt-voile)" opacity="${voile[r]}"/>`;
    });
    /* clin d'œil (18/12/2026, relevé de la carte) : un endormi (le caméléon de La Réunion)
       agrippé à une canne de la rangée de devant, la queue enroulée. Tout petit, à chercher. */
    s+=`<g transform="translate(352 1738) rotate(-14)"><path d="M-5 1.4q-4 .4-4.4 3.4q-.2 2.6 2.2 2.4q1.8-.2 1.2-1.8" fill="none" stroke="#3f9a3a" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M-5.6 0q1-3.6 5.6-3.6q4.4 0 6.2 2.4l-1.4 1.6q-3.4 1.4-10.4.6Z" fill="#5cbf42"/>${evt('endormi',14,`<path d="M-5.6 0q1-3.6 5.6-3.6q4.4 0 6.2 2.4l-1.4 1.6q-3.4 1.4-10.4.6Z" fill="#f08a3c"${an('mt-allume',14,0)}/>`,' cache')}<path d="M-3-2.6l1 2M0-3.4l1 2.4M3-3l.8 2.2" stroke="#e6c23a" stroke-width=".7"/>
      <circle cx="3.8" cy="-1.4" r="1" fill="#f4f0c8"/><circle cx="4" cy="-1.4" r=".45" fill="#222"/><path d="M-3 .6l-1 2.4M2 .8l1 2.2" stroke="#3f9a3a" stroke-width="1.1" stroke-linecap="round"/></g>`;
    return s;
  };
  /* ===== LE LAGON (en bas) : l'arrière-plage et ses filaos, le sable, le lagon, le récif, l'océan ===== */
  /* Gwenael (17/12/2026) : « les feuilles touchent le sable », puis « ils sont tellement
     grands qu'on a l'impression qu'ils sont dans les champs de canne ». D'après les photos
     de la plage de l'Hermitage : le filao a un tronc gris, tordu, souvent fourchu, aux
     racines déchaussées ; son feuillage n'est PAS un cône : ce sont des plumeaux sombres
     qui retombent en franges, bien au-dessus du sable. Gwenael (18/12) : pas d'arbres
     sur le sable ; ils restent en bord de plage, dans le bois de l'arrière-plage ; sur le lagon une barque, un
     paille-en-queue qui passe, et au large la queue d'une baleine. */
  const dessinLagon=()=>{
    const rnd=tirage(613);
    /* le bois de filaos de l'arrière-plage : deux frises de petits arbres, de pas différents
       (53 et 71) pour que la répétition ne se voie pas */
    const frise=(id,larg,graine,masse,sombre,clair,tr)=>{
      const q=tirage(graine);let m='',a='',b='',t='';
      for(let x=6+q()*4;x<larg-6;x+=10+q()*7){
        const h=18+q()*10, px=(q()-.5)*4;
        t+=`M${n(x)} 33q${n(px*.3)} ${n(-h*.4)} ${n(px)} ${n(-h*.9)}`;
        m+=`<ellipse cx="${n(x+px)}" cy="${n(33-h*.62)}" rx="${n(6.4+q()*2)}" ry="${n(h*.38)}"/>`;
        for(let j=0;j<11;j++){      /* brins courts en éventail (jamais des traits qui tombent : ça faisait de la pluie) */
          const xx=x+px+(q()-.5)*12, yy=33-h*(.48+q()*.52), L=2.6+q()*2.6, sx=(xx>x+px?1:-1)*(1.6+q()*1.4), d=`M${n(xx)} ${n(yy)}q${n(sx)} ${n(L*.1)} ${n(sx*1.4)} ${n(L)}`;
          if(j%2)b+=d;else a+=d;}
      }
      plusDefs+=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${larg}" height="36"><g id="${id}-g"><path d="${t}" fill="none" stroke="${tr}" stroke-width="1.5" stroke-linecap="round"/><g fill="${masse}" opacity=".92">${m}</g>
        <path d="${a}" fill="none" stroke="${sombre}" stroke-width="1.4" stroke-linecap="round"/><path d="${b}" fill="none" stroke="${clair}" stroke-width="1.1" stroke-linecap="round"/></g><use href="#${id}-g" x="${larg}"/><use href="#${id}-g" x="${-larg}"/></pattern>`;   /* un arbre à cheval sur le bord du motif n'est plus tranché */
    };
    frise('mt-bois1',71,3,'#86ab78','#6f9866','#a9c78f','#a99a84');
    frise('mt-bois2',53,9,'#5f8f5c','#4d7d4f','#8db979','#94826c');
    /* --- l'arrière-plage : le chemin côtier, la pelouse, le bois de filaos --- */
    let s=`<rect x="${X0}" y="1762" width="${W}" height="12" fill="#b98a5c"/><rect x="${X0}" y="1769" width="${W}" height="36" fill="url(#mt-herbe)"/>`;
    /* clin d'œil (18/12/2026, relevé) : le « cachalot », le camion de la coupe, passe de temps
       en temps sur le chemin, la cage pleine de cannes. Gwenael (23/12) : les cannes paraissaient
       immenses à côté : camion ×1,6, rangée de devant un peu moins haute (3 à 4 m l'un et l'autre) */
    /* LE FILM DE LA COUPE (Gwenael, 23/12/2026 : « ils coupent tout le champ, ils remplissent le camion, le
       camion part, c'est des champs différents à chaque fois, qui grandissent et qui sont coupés »).
       100 s, deux carreaux de la rangée de devant, l'un ou l'autre au hasard. Deux coupeurs au sabre à
       canne avancent dans le carreau, les cannes tombent par sixièmes et restent en tas ; ils portent les
       tas à l'épaule jusqu'au cachalot, qui repart plein ; puis la canne repousse. Mouvements : soley.css,
       bloc « films ». Tout est dessiné ici, devant le champ ; la vraie frange (`inverse`) se cache pendant ce temps. */
    const film=nom=>`class="anim mt-film" style="animation-name:mt-${nom}"`;
    const coupeur=(k,chemise,peau)=>`<g ${film('coupeur'+k)} opacity="0"><g ${film('coupeur'+k+'r')}><g transform="scale(.86)" stroke-linecap="round" stroke-linejoin="round">`+
      /* debout, il marche : chaque jambe se balance depuis la hanche (Gwenael, 23/12 : « leurs jambes s'effacent, s'affichent » ;
         elles clignotaient ensemble) */
      `<g ${film('marche'+k)}><g fill="none" stroke="#3d4a63" stroke-width="2.2"><path d="M0-7V-.6"${an('mt-pas',1.5,0)}/><path d="M0-7V-.6"${an('mt-pas',1.5,.75)}/></g>`+
        `<path d="M-2.6-14.4Q0-15.6 2.6-14.4L2.2-6.4H-2.2Z" fill="${chemise}" stroke="#3a1d12" stroke-width=".6"/><path d="M1.2-13L2.8-9L4-7.6" fill="none" stroke="${chemise}" stroke-width="1.8"/><circle cx="4.2" cy="-7.2" r=".9" fill="${peau}"/>`+
        `<circle cy="-17" r="2.2" fill="${peau}"/><path d="M-4.4-17.8Q0-19 4.4-17.8L2-18.6Q1.8-21 0-21T-2-18.6Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".5"/></g>`+
      /* penché, il coupe au ras du sol */
      `<g ${film('taille'+k)} opacity="0"><path d="M-3-7.4L-4.2-3.6L-3.6-.6M-2.4-7.4L.4-4L-.2-.6" fill="none" stroke="#3d4a63" stroke-width="2.2"/><path d="M-4.6-8.6Q-3-12.6 3-13.6L4.4-10.4Q.6-8.8-1.6-6Z" fill="${chemise}" stroke="#3a1d12" stroke-width=".6"/>`+
        `<circle cx="5.6" cy="-13.6" r="2.2" fill="${peau}"/><path d="M1.8-15.4Q6-16.4 9.6-13L7.6-15.2Q8.2-17.6 6-18T3.4-16Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".5"/>`+
        `<path d="M3.4-11.4L7.6-7.6" fill="none" stroke="${chemise}" stroke-width="1.8"/><g transform="translate(3.6 -11)"><g${an('mt-sabre',3.4,k)}><path d="M0 0L3.6 4.2" fill="none" stroke="${chemise}" stroke-width="1.8"/><path d="M3.6 4.2L5 5.6" stroke="#5a3a22" stroke-width="1.2"/><path d="M5 5L10.6 8.8Q9.6 10.6 8.2 10.4L4.4 6.4Z" fill="#dfe6ea" stroke="#6b747c" stroke-width=".4"/></g></g></g>`+
      /* le fagot à l'épaule */
      `<g ${film('fagot'+k)} opacity="0"><path d="M-13-13.6L12-17M-13-15.2L12-18.6M-12-16.6L11-19.8" stroke="#c9a85e" stroke-width="1.5"/><path d="M-12.4-14.4L11.4-17.8" stroke="#8e6f4a" stroke-width=".7"/><path d="M12-17l4 .8M12-18.6l4.4-1M11-19.8l3.4-2.4" stroke="#6faa3d" stroke-width="1.2"/><path d="M1.2-13L4.4-14.4L4-16.8" fill="none" stroke="${chemise}" stroke-width="1.7"/></g>`+
      `</g></g></g>`;
    const filmCoupe=(k,m)=>{
      const o=COUPES[k], L=LC/6, y0=1764, e=39/46;let c=`<rect x="${o.x-1}" y="1710" width="${LC+2}" height="54" fill="url(#mt-chaume4)"/>`, tas='';
      for(let q=0;q<6;q++){
        const i=m>0?q:5-q, x=n(o.x+i*L), U=`<use href="#mt-cn${q%4}" transform="translate(${n((o.x+i*L)/e-2)} 0) scale(.62 1)"/>`;
        c+=`<g class="anim mt-carre" style="animation-name:mt-canne${q}"><path d="M${x} ${y0-37}h${n(L)}v-15h${n(-L)}Z" fill="url(#mt-toit-h4)"/><path d="M${x} ${y0}h${n(L)}v-44h${n(-L)}Z" fill="url(#mt-mur-h4)"/><g transform="translate(0 ${n(y0-39+3*e)}) scale(${n(e)})">${U}</g></g>`;
        const t=n(o.x+(i+.5)*L);
        tas+=`<g ${film('tas'+q)} opacity="0"><path d="M${t-9} ${y0-1}h17M${t-7} ${y0-4}h14" stroke="#c9a04a" stroke-width="2.2" stroke-linecap="round"/><path d="M${t-8} ${y0-2.6}h16M${t-5} ${y0-5.4}h10" stroke="#8e6f4a" stroke-width="1.5" stroke-linecap="round"/><path d="M${n(+t+8)} ${y0-1}l4-1.6M${n(+t+7)} ${y0-4}l3.6-2" stroke="#6faa3d" stroke-width="1.4" stroke-linecap="round"/></g>`;
      }
      const pile=[0,1,2,3].map(i=>`<g ${film('charge'+i)} opacity="0">${i<3?`<path d="M-16.4 ${-4-4.4*i}h27.6v-4.4h-27.6Z" fill="#9c7a40"/><path d="M-16.4 ${-6.2-4.4*i}h27.6M-16 ${-8-4.4*i}h27" stroke="#c9a85e" stroke-width="1.2"/>`:CANNES}</g>`).join('');
      return evt('coupe-'+k,100,c+tas+`<g transform="translate(${m>0?o.x:n(o.x+LC)} 1767) scale(${m} 1)"><g transform="translate(-56 0)"><g ${film('camion')}><g transform="scale(1.6)">${cachalot(pile)}</g></g></g>`+
        `<g transform="translate(0 2)">${coupeur(1,'#5ab4e0','#8a5a3a')}</g><g transform="translate(0 3.4)">${coupeur(2,'#ff8a5c','#5e3a24')}</g></g>`,' film');
    };
    s+=filmCoupe('a',1)+filmCoupe('b',-1);
    /* le Car Jaune, le vrai car de l'île (jaune, vitres noires), passe de temps en temps sur la route du littoral */
    s+=evt('car',40,`<g transform="translate(${X0-60} 1768)"><g${an('mt-roule',40,0)}><path d="M-31 0V-20Q-31-23-28-23H27Q31-23 32-18L34-7V0Z" fill="#ffc81e" stroke="#3a1d12" stroke-width=".9" stroke-linejoin="round"/><path d="M-29-20.500H27Q29.500-20.500 30.500-17L32-10H-29Z" fill="#23262c"/><path d="M-19-20.500V-10M-8-20.500V-10M3-20.500V-10M14-20.500V-10M24.500-20.500V-10" stroke="#4a4f58" stroke-width=".8"/><path d="M-27-19l6 0M-6-19h5M16-19h5" stroke="#6b7480" stroke-width="1"/>${[-14,-3,8,19].map((x,i)=>`<circle cx="${x}" cy="-13.600" r="1.900" fill="${['#c98d5e','#8a5a3a','#e9b58c','#5e3a24'][i]}"/><path d="M${x-2.600}-10q.4-2 2.600-2t2.600 2Z" fill="${['#ff5a4d','#5ab4e0','#fff','#8fd35e'][i]}"/>`).join('')}<text x="-4" y="-3.600" text-anchor="middle" font-size="5.600" font-weight="900" letter-spacing=".3" fill="#23262c">car jaune</text><path d="M31.500-6h2.400v2.600h-2Z" fill="#fff6c8"/>${[-19,20].map(x=>`<circle cx="${x}" r="4.200" fill="#211a1a"/><circle cx="${x}" r="1.700" fill="#bbb"/>`).join('')}</g></g>`,' cache',14);
    s+=`<g transform="translate(0 1761)"><rect x="${X0}" width="${W}" height="36" fill="url(#mt-bois1)"/></g><g transform="translate(26 1766)"><rect x="${X0}" width="${W}" height="36" fill="url(#mt-bois2)"/></g>`;
    /* --- le sable --- */
    s+=bande(rnd,1802,5,96,false,2080,'#f1dfa8');
    const rivage=`M${X0} 1846 C-400 1832 0 1858 200 1842 S700 1832 ${X1} 1846`;
    s+=`<path d="${rivage}" fill="none" stroke="#e2cc93" stroke-width="16"/>`;
    let grains='';
    for(let k=0;k<80;k++)grains+=`M${(X0+rnd()*W).toFixed(0)} ${(1808+rnd()*26).toFixed(0)}h0`;
    s+=`<path d="${grains}" stroke="#fff8e2" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>`;
    /* patate à Durand : la liane des plages, feuilles rondes et fleurs mauves */
    plusDefs+=`<g id="mt-liane"><path d="M0 0q5-3 10-.4q5 2.6 10-.2q4-2 8 .4" fill="none" stroke="#5f9a48" stroke-width="1.3" stroke-linecap="round"/>
      <g fill="#6fae52"><ellipse cx="4" cy="-2.4" rx="2.4" ry="1.7"/><ellipse cx="12" cy="1.6" rx="2.4" ry="1.7"/><ellipse cx="19" cy="-2" rx="2.4" ry="1.7"/><ellipse cx="26" cy="1.6" rx="2.2" ry="1.6"/></g>
      <circle cx="8.6" cy="-1.4" r="1.9" fill="#c07ad6"/><circle cx="8.6" cy="-1.4" r=".7" fill="#f6dcff"/><circle cx="22.6" cy=".6" r="1.9" fill="#c07ad6"/><circle cx="22.6" cy=".6" r=".7" fill="#f6dcff"/></g>`;
    for(const [x,y,m] of [[76,1812,1],[214,1816,-1],[356,1810,1],[-96,1822,1],[-420,1816,1],[-610,1828,-1],[520,1824,1],[880,1830,1],[1060,1818,-1]])
      s+=`<use href="#mt-liane" transform="translate(${x} ${y}) scale(${m} 1)"/>`;
    /* Gwenael (18/12) : « sur les plages, il n'y a pas d'arbres sur le sable ; ils sont au
       bord, à la liaison entre les champs de canne et la plage ». Les filaos de la plage sont
       donc partis : il ne reste que le bois de filaos de l'arrière-plage, et le sable est libre. */
    /* LA PLAGE HABITÉE (Gwenael, 23/12/2026 : « quelques baigneurs, un parasol, plusieurs un petit peu
       distants », « des gens qui bronzent », « quelques filaos ») : comme à l'Hermitage, les filaos restent
       à la lisière du sable (ses règles du 18/12), plus grands et reconnaissables : tronc gris penché et
       fourchu, racines déchaussées, rameaux en longues aiguilles fines qui retombent. */
    const filao=(x,y,e,m,graine)=>{
      const q=tirage(graine);let A='',B='';
      const B0=[[2,-24],[7,-30],[11,-37],[-3,-33],[-8,-39],[1,-43],[-14,-34],[17,-32],[6,-46],[-5,-47]].filter((_,i)=>graine===5||i!==graine%10&&i!==graine%7).map(([a,b])=>[a+(q()-.5)*5,b+(q()-.5)*5]);   /* chacun sa silhouette */
      for(const [bx,by] of B0)for(let k=0;k<11;k++){const u=(q()-.5)*2, L=5+q()*6;const d=`M${n(bx+u*2)} ${n(by-q()*2)}q${n(u*5)} -1.5 ${n(u*7)} ${n(L)}`;if(k%3)A+=d;else B+=d;}
      return `<g transform="translate(${x} ${y}) scale(${n(e*m)} ${e})"><ellipse cx="3" cy=".6" rx="15" ry="2" fill="#b99c62" opacity=".5"/><path d="M-5 .6Q-1-1.4-.6-5M0 1Q.6-2 .4-6M6 .8Q2-1 1-5" fill="none" stroke="#7d7266" stroke-width="1.5" stroke-linecap="round"/>`+
        `<path d="M0-3Q3-14 1-22Q0-32-8-39M1.6-20Q5-30 11-37M-1-28Q3-36 4-46M4-27Q12-28 17-32M-3-33Q-9-32-14-34" fill="none" stroke="#8a7f73" stroke-width="2.4" stroke-linecap="round"/><path d="M-1-3Q2-14 0-21" fill="none" stroke="#a79c8f" stroke-width=".9"/>`+
        `<g fill="none" stroke-linecap="round"><path d="${A}" stroke="#4d7a52" stroke-width="1.1"/><path d="${B}" stroke="#86ab6c" stroke-width=".9"/></g></g>`;};
    for(const [x,y,e,m,g] of [[22,1808,1.05,1,5],[372,1808,1.14,-1,23],[-150,1807,1.1,1,31],[-620,1807,.9,1,52],[720,1808,1.16,1,72]])s+=filao(x,y,e,m,g);
    /* entre les filaos, les autres arbres du bord de mer (25/12/2026) : vacoas, cocotiers, badamiers, bougainvilliers */
    for(const [id,x,y,e,m] of [['vacoa',266,1807,1.12,1],['bougainvillier',214,1806,.9,1],['badamier',-60,1806,1.05,1],['cocotier',-232,1807,1.35,-1],['vacoa',-385,1808,1.2,-1],['bougainvillier',-470,1807,1,1],['cocotier',-545,1806,1.2,1],['badamier',-720,1807,1.1,-1],
      ['cocotier',470,1806,1.4,1],['vacoa',548,1807,1,-1],['bougainvillier',640,1807,1,-1],['badamier',820,1807,1.15,1],['cocotier',962,1807,1.3,-1],['vacoa',1050,1807,1.1,1]])s+=plante(id,x,y,e,m);
    /* à trouver de tout près : le gecko vert de Manapany, qui ne vit que sur les vacoas du sud de l'île */
    s+=`<g transform="translate(265.300 1790.500) rotate(-78) scale(.2)"><path d="M-7 0Q-12 2-15-1M-3-1.500L-5-4M-3 1.500L-5 4M3-1.500L5-4M3 1.500L5 4" fill="none" stroke="#2fae55" stroke-width="1.300" stroke-linecap="round"/><ellipse rx="7" ry="2.200" fill="#3fd06a"/><ellipse cx="8" rx="3" ry="2" fill="#3fd06a"/><path d="M-4-.5h.01M-1 .5h.01M2-.4h.01M5 .5h.01" stroke="#e0324b" stroke-width="1.300" stroke-linecap="round"/><circle cx="9" cy="-1" r=".6" fill="#123"/></g>`;
    /* LES PARASOLS (Gwenael, 25/12/2026 : « ils sont tous pareils ») : chacun sa toile (f) : quartiers, bandes, uni à franges, paille, pois,
       tranche de pastèque, trois couleurs, vagues ; et chacun sa façon de pencher */
    const TOILE={
      quartiers:(a,b)=>`<path d="M-5.6 3Q-5.4-4 0-6.4Q-1.4-2 0 3Q-2.8 1.4-5.6 3ZM5.6 3Q5.4-4 0-6.4Q8.6-5.6 11 3Q8.2 1.4 5.6 3Z" fill="${b}"/>`,
      bandes:(a,b)=>`<path d="M-9.900 .2Q0-2.600 9.900 .2L8.800-2Q0-4.600-8.800-2ZM-6.800-4.200Q0-6.200 6.800-4.200Q4-6.300 0-6.400Q-4-6.300-6.800-4.200Z" fill="${b}"/>`,
      franges:(a,b)=>`<path d="M-11 3Q-8.200 1.400-5.600 3Q-2.800 1.400 0 3Q2.800 1.400 5.600 3Q8.200 1.400 11 3" fill="none" stroke="${b}" stroke-width="1.100"/><path d="M-10.500 3v1.500M-8.400 2.400v1.600M-6.300 2.800v1.500M-4.200 2.400v1.600M-2.100 2.400v1.600M0 3v1.500M2.100 2.400v1.600M4.200 2.400v1.600M6.300 2.800v1.500M8.400 2.400v1.600M10.500 3v1.500" stroke="${b}" stroke-width=".7"/>`,
      paille:()=>`<path d="M-11.500 3.600L-10-.6M-8.500 4L-7.500-2M-5.500 3.800L-4.800-3.500M-2.500 4L-2-4.500M.5 3.800V-5M3.500 4L2.800-4.500M6.500 3.800L5.500-3M9.500 4L8.300-1.500M11.500 3.600L10.200-.4M-9.600-.4Q0-3 9.600-.4" fill="none" stroke="#a5813f" stroke-width=".7" stroke-linecap="round"/><path d="M-10 1.500Q0-1.200 10 1.500" fill="none" stroke="#f0dca6" stroke-width=".6"/>`,
      pois:(a,b)=>`<path d="M-7.500 .3h.01M-3.600-1h.01M.4 .4h.01M4.200-1h.01M7.900 .2h.01M-5.400-3.300h.01M-1-4h.01M3.600-3.900h.01" stroke="${b}" stroke-width="1.700" stroke-linecap="round"/>`,
      pasteque:()=>`<path d="M-11 3Q-9-6 0-6.400Q9-6 11 3L9.700 2.200Q7.600-4.600 0-4.900Q-7.600-4.600-9.700 2.200Z" fill="#2f8a45"/><path d="M-9.700 2.200Q-7.600-4.600 0-4.900Q7.600-4.600 9.700 2.200L9 1.900Q7-3.900 0-4.200Q-7-3.900-9 1.900Z" fill="#f4ffe0"/><path d="M-5-.6v.8M-1.700-2v.8M2-1.800v.8M5.300-.4v.8M0 .6v.8" stroke="#2b1a1a" stroke-width=".8" stroke-linecap="round"/>`,
      trois:(a,b)=>`<path d="M-11 3Q-9-6 0-6.400Q-5.400-4-5.600 3Q-8.200 1.400-11 3Z" fill="${b}"/><path d="M11 3Q9-6 0-6.400Q5.400-4 5.600 3Q8.200 1.400 11 3Z" fill="#2f9fd0"/>`,
      vagues:(a,b)=>`<path d="M-9.800 .6q1.700-1.800 3.300 0t3.300 0t3.300 0t3.300 0t3.300 0t3 0M-7.800-2.600q1.600-1.600 3.100 0t3.100 0t3.100 0t3.100 0t3.100 0" fill="none" stroke="${b}" stroke-width="1"/>`};
    const parasol=(x,y,a,b,f='quartiers',r=6)=>`<ellipse cx="${x+(r<0?-5:5)}" cy="${y+.6}" rx="11" ry="2" fill="#b99c62" opacity=".55"/><path d="M${x} ${y}L${n(x+r*.27)} ${y-17}" stroke="#8a6a3a" stroke-width="1" stroke-linecap="round"/><g transform="translate(${n(x+r*.27)} ${y-17}) rotate(${r})"><path d="M-11 3Q-9-6 0-6.4Q9-6 11 3Q8.2 1.4 5.6 3Q2.8 1.4 0 3Q-2.8 1.4-5.6 3Q-8.2 1.4-11 3Z" fill="${a}"/>${TOILE[f](a,b)}<path d="M-11 3Q-9-6 0-6.4Q9-6 11 3Q8.2 1.4 5.6 3Q2.8 1.4 0 3Q-2.8 1.4-5.6 3Q-8.2 1.4-11 3Z" fill="none" stroke="#3a1d12" stroke-width=".6" stroke-linejoin="round"/><circle cy="-6.8" r=".8" fill="#3a1d12"/><path class="dt" d="M-8.300-1Q-4.500-5 0-6.400Q4.500-5 8.300-1" fill="none" stroke="#3a1d12" stroke-width=".18" opacity=".45"/></g>`;
    /* allongé sur sa serviette (vu de côté), assis face à la mer, l'enfant et son château de sable */
    const bronze=(x,y,serv,mail,peau,m=1,lui=0)=>`<g transform="translate(${x} ${y}) scale(${m} 1)"><path d="M-9 1.6L-7-1H10L8 1.6Z" fill="${serv}" stroke="#3a1d12" stroke-width=".4"/><path class="dt" d="M-8.300 1.300L-6.700-.7M-7.500 1.300L-5.900-.7M7.200 1.300L8.800-.7M6.400 1.300L8-.7M-9.200 1.700l-.500 .5M-8.200 1.700l-.5 .5M7.600 1.700l-.5 .5" stroke="#fff" stroke-width=".35" opacity=".85"/><path d="M-3.6-1.4H7.6M4-1.6L6-3.6L8-1.2" fill="none" stroke="${peau}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>${lui?`<path d="M-3-1L-.8-.3L1.600-.6" fill="none" stroke="#c98a60" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/><path d="M-3.400-1.500H.6" stroke="${peau}" stroke-width="2.200" stroke-linecap="round"/><path d="M1-1.500H4" stroke="${mail}" stroke-width="2.200" stroke-linecap="round"/>${crane(-6.200,-2,.74,-90)}`:`<path d="M-3.4-1.5H1.6" stroke="${mail}" stroke-width="2.2" stroke-linecap="round"/><circle cx="-6.2" cy="-2" r="1.7" fill="${peau}"/><path d="M-7.8-2.3a1.7 1.7 0 0 1 2.6-1.3Z" fill="#2b2230"/>`}</g>`;
    const assis=(x,y,mail,peau,m=1)=>`<g transform="translate(${x} ${y}) scale(${m} 1)" stroke-linecap="round" stroke-linejoin="round"><path d="M-.6-1L3.4-3.4L5.4 .2" fill="none" stroke="${peau}" stroke-width="1.5"/><path d="M-1.4-6L-1-1.4" stroke="${mail}" stroke-width="3"/><path d="M-1.2-5.8L-3.6-.4" stroke="${peau}" stroke-width="1.1"/><circle cx="-1.2" cy="-9" r="1.8" fill="${peau}"/><path d="M-4-9.4Q-1.2-10.4 2-9.2L-.2-9.8Q-.2-11.4-1.4-11.4T-2.8-9.9Z" fill="#fff" stroke="#8a6a3a" stroke-width=".3"/></g>`;
    const chateau=(x,y)=>`<path d="M${x-6} ${y}l1-4h2v-1.6h1.6v1.6h2.4v-1.6h1.6v1.6h2l1 4Z" fill="#dcc283" stroke="#a88a4e" stroke-width=".5" stroke-linejoin="round"/><path class="dt" d="M${x-5} ${y-1.200}h11M${x-4.600} ${y-2.600}h10M${x-3} ${y-2.600}v1.400M${x} ${y-2.600}v1.400M${x+3} ${y-2.600}v1.400M${x-1.400} ${y-1.200}v1.200M${x+1.800} ${y-1.200}v1.200M${x-.300} ${y-4}h1" stroke="#a88a4e" stroke-width=".22"/><path d="M${x+.2} ${y-5.4}v-3.4l2.6 1-2.6 1" fill="#ff5a4d" stroke="#5a4230" stroke-width=".4"/>`;
    const enfant=(x,y,c,p)=>`<g transform="translate(${x} ${y})" stroke-linecap="round"><path d="M-1.4 0L1.8-1.4L-.2-2" fill="none" stroke="${p}" stroke-width="1.2"/><path d="M-.8-2.2L-.2-4.8" stroke="${c}" stroke-width="2.4"/><path d="M0-4.4L-3.4-2.4" stroke="${p}" stroke-width=".9"/><circle cy="-6.6" r="1.5" fill="${p}"/><path d="M-1.5-7a1.5 1.5 0 0 1 3 0Z" fill="#ffd23a"/></g>`;
    /* la ligne du rivage : une serviette reste toujours au sec, au-dessus de l'eau */
    const eauY=x=>{const [a,b]=x<200?[[X0,1846,-400,1832,0,1858,200,1842],0]:[[200,1842,400,1826,700,1832,X1,1846],0];let lo=0,hi=1,B=(t,i)=>(1-t)**3*a[i]+3*(1-t)**2*t*a[i+2]+3*(1-t)*t*t*a[i+4]+t**3*a[i+6];
      for(let k=0;k<24;k++){const t=(lo+hi)/2;if(B(t,0)<x)lo=t;else hi=t;}return B(lo,1);};
    /* SOUS LES FILAOS (Gwenael, 25/12/2026 : « pique-nique sous les filaos, joueurs de dominos ») : le dimanche en famille, au bord de la plage :
       le foyer de pierres, les marmites sur le feu de bois, une nappe, une table de dominos ; sur grand écran, une partie de pétanque */
    const marmite=(x,y,e=1)=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="M-4.400-4.600H4.400Q4.600 0 2.600 0H-2.600Q-4.600 0-4.400-4.600Z" fill="#565b63" stroke="#23262c" stroke-width=".5"/><path d="M-5.600-4h1.300M4.300-4h1.300" stroke="#23262c" stroke-width="1" stroke-linecap="round"/><path d="M-4.800-4.700Q0-7.400 4.800-4.700Z" fill="#a9b0b8" stroke="#23262c" stroke-width=".5"/><circle cy="-6.400" r=".7" fill="#23262c"/></g>`;
    const convive=(x,y,c,p,m=1,chapeau=0)=>`<g transform="translate(${x} ${y}) scale(${m} 1)" stroke-linecap="round" stroke-linejoin="round"><path d="M-2.400 0V-3.200H1.600V0" fill="none" stroke="#7a4a2a" stroke-width=".9"/><path d="M0-3.800H3.400V0" fill="none" stroke="#3d4a63" stroke-width="1.500"/><path d="M-1.800-9.600Q0-10.600 1.500-9.600L1.300-3.400H-1.600Z" fill="${c}" stroke="#3a1d12" stroke-width=".4"/><path d="M.6-8.600L3-6.800L5-7.200" fill="none" stroke="${p}" stroke-width="1"/><circle cy="-12" r="1.900" fill="${p}"/>`+(chapeau?`<path d="M-3.600-12.500H3.600L1.900-13.400Q0-15.800-1.900-13.400Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".35"/>`:`<path d="M-1.900-12.200a1.900 1.900 0 0 1 3.800 0Z" fill="#2a1a16"/>`)+`</g>`;
    const dominos=(x,y)=>convive(x-8.500,y,'#ff5a4d','#8a5a3a',1,1)+convive(x+8.500,y,'#ffffff','#5e3a24',-1)+`<path d="M${x-3.600} ${y+.6}V${y-5.500}M${x+3.600} ${y+.6}V${y-5.500}" stroke="#6b4a2e" stroke-width=".9"/><path d="M${x-5.200} ${y-6.800}H${x+5.200}V${y-5.400}H${x-5.200}Z" fill="#c98d4a" stroke="#3a1d12" stroke-width=".4"/><path d="M${x-3.600} ${y-7.200}h2M${x-1.200} ${y-7.200}h2M${x+1.200} ${y-7.200}h2" stroke="#fff" stroke-width=".9"/><path class="dt" d="M${x-3.200} ${y-7.200}h.01M${x-2} ${y-7.200}h.01M${x-.8} ${y-7.200}h.01M${x+.4} ${y-7.200}h.01M${x+1.600} ${y-7.200}h.01M${x+2.800} ${y-7.200}h.01" stroke="#111" stroke-width=".4" stroke-linecap="round"/>`;
    const foyer=(x,y)=>`<path d="M${x-10} ${y}V${y-5}H${x-6.500}V${y-2}H${x+6.500}V${y-5}H${x+10}V${y}Z" fill="#5b5654" stroke="#2b2726" stroke-width=".5" stroke-linejoin="round"/><path d="M${x-9} ${y-2.500}h1.500M${x+7.500} ${y-3}h1.500M${x-8} ${y-4}h1.200" stroke="#8b8580" stroke-width=".7"/><path d="M${x-5} ${y-1.200}L${x+4} ${y-2.600}M${x-4} ${y-2.600}L${x+5} ${y-1}" stroke="#7a4a2a" stroke-width="1.200" stroke-linecap="round"/><path d="M${x-4} ${y-2.300}Q${x-3.600} ${y-4.600} ${x-2.400} ${y-3}Q${x-1} ${y-5.800} ${x+.3} ${y-3}Q${x+2} ${y-5.400} ${x+3} ${y-2.300}Z" fill="#ff8a2a"/><path d="M${x-7.500} ${y-5.400}H${x+7.500}" stroke="#2b2726" stroke-width=".8"/>`+marmite(x-3.600,y-5.600,.78)+marmite(x+3.800,y-5.600,.66);
    const cuisinier=(x,y,c,p,m=1)=>`<g transform="translate(${x} ${y}) scale(${n(.8*m)} .8)" stroke-linecap="round"><path d="M-1.300-5.600V0M1.300-5.600V0" stroke="#3d4a63" stroke-width="1.700"/><path d="M-2.400-12.600H2.400L2.200-5H-2.200Z" fill="${c}" stroke="#3a1d12" stroke-width=".5"/><path d="M-1.300-10.500H1.300V-5H-1.300Z" fill="#fff"/><path d="M2-11.400L5.400-9.200L8.400-9.800" fill="none" stroke="${p}" stroke-width="1.200" stroke-linejoin="round"/><path d="M8-10.600L9.600-6.600" stroke="#a8763c" stroke-width=".8"/><circle cy="-15" r="2.300" fill="${p}"/><path d="M-4.200-15.600h8.400l-1.900-1q-2.300-3-4.600 0Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".4"/></g>`;
    const nappe=(x,y)=>`<path d="M${x-9} ${y+1.500}L${x-6.500} ${y-1.500}H${x+9}L${x+6.500} ${y+1.500}Z" fill="#fff" stroke="#3a1d12" stroke-width=".4"/><path d="M${x-7.800} ${y}H${x+7.800}M${x-3.500} ${y-1.500}l-2.400 3M${x+1.500} ${y-1.500}l-2.400 3M${x+6} ${y-1.500}l-2.400 3" stroke="#e0324b" stroke-width=".6"/><path d="M${x-3} ${y-.2}v-2.600h1.800v2.600Z" fill="#6fae4a" stroke="#2b4a1c" stroke-width=".3"/><path d="M${x+.5} ${y}q2-2.600 4 0Z" fill="#f4ead2" stroke="#8a6a3a" stroke-width=".3"/>`;
    s+=nappe(97,1809)+foyer(74,1806.500)+cuisinier(62.500,1807,'#39a85a','#c98d5e')+dominos(297,1807);
    s+=[['#ffffff','#8a5a3a',-318,1],['#ffd23a','#e9b58c',-309,1],['#5ab4e0','#5e3a24',-276,-1]].map(([c,p,x,m],i)=>`<g transform="translate(${x} 1812) scale(${n(.8*m)} .8)" stroke-linecap="round"><path d="M-1.300-5.600V0M1.300-5.600V0" stroke="#3d4a63" stroke-width="1.700"/><path d="M-2.400-12.600H2.400L2.200-5H-2.200Z" fill="${c}" stroke="#3a1d12" stroke-width=".5"/><path d="M-2.300-11.400L-3.600-7M2.300-11.400L${i===1?'4.800-8.600L5.400-6.400':'3.600-7'}" fill="none" stroke="${p}" stroke-width="1.200"/><circle cy="-15" r="2.300" fill="${p}"/><path d="M-2.400-15.300a2.400 2.400 0 0 1 4.800 0H4" fill="${['#e0324b','#fff','#2f5fa8'][i]}" stroke="${['#e0324b','#fff','#2f5fa8'][i]}" stroke-width=".5"/></g>`).join('')+
      `<g fill="#a9b0b8" stroke="#3b4048" stroke-width=".3"><circle cx="-293" cy="1812.500" r="1.100"/><circle cx="-288.500" cy="1813.600" r="1.100"/><circle cx="-296" cy="1814" r="1.100"/><circle cx="-285" cy="1812" r="1.100"/></g><circle cx="-290.800" cy="1812.200" r=".6" fill="#ff8a2a"/>`;
    /* un cerf-volant au-dessus du bois (grand écran) */
    s+=`<g transform="translate(652 1748)"><path d="M0 8Q-4 40 5 74" fill="none" stroke="#fff" stroke-width=".4" opacity=".7"/><path d="M0-9L7 0L0 10L-7 0Z" fill="#ff5a4d" stroke="#3a1d12" stroke-width=".6" stroke-linejoin="round"/><path d="M0-9L7 0H-7Z" fill="#ffd23a"/><path d="M0-9V10M-7 0H7" stroke="#3a1d12" stroke-width=".5"/><path d="M0 10q4 3 1 6t2 6" fill="none" stroke="#3a1d12" stroke-width=".5"/><path d="M1 13l3 1.500v-3ZM3 18l-3 1.500v-3Z" fill="#2f9fd0"/></g>`+enfant(658,1824,'#2f7fd0','#5e3a24');
    /* À GAUCHE ET À DROITE DU TÉLÉPHONE (Gwenael, 24/12/2026 : « il faut pas qu'il y ait des choses de Matrix, deux trucs pareils ») :
       sur grand écran chaque parasol a son propre petit monde. Les trois du milieu, ceux du téléphone, ne bougent pas. */
    const glaciere=(x,y,c)=>`<path d="M${x-3.400} ${y}v-4h6.800v4Z" fill="${c}" stroke="#3a1d12" stroke-width=".4"/><path d="M${x-3.800} ${y-5.200}h7.600v1.400h-7.600Z" fill="#fff" stroke="#3a1d12" stroke-width=".4"/><path d="M${x-2} ${y-5.200}q2-2.200 4 0" fill="none" stroke="#5a5a62" stroke-width=".5"/>`;
    const bouee=(x,y,c)=>`<ellipse cx="${x}" cy="${y-1}" rx="4.600" ry="1.700" fill="none" stroke="#3a1d12" stroke-width="2.300"/><ellipse cx="${x}" cy="${y-1}" rx="4.600" ry="1.700" fill="none" stroke="${c}" stroke-width="1.600"/><path d="M${x-4.600} ${y-1.200}v.5M${x+4.600} ${y-1.200}v.5M${x} ${y-2.800}v.4M${x} ${y+.4}v.5" stroke="#fff" stroke-width="1.400"/>`;
    /* la planche est PLANTÉE dans le sable, loin du parasol (Gwenael, 24/12/2026 : « on a l'impression qu'elle tient sur le parasol ») :
       son ombre au sol, le pied enfoui sous un petit tas de sable, et elle penche du côté opposé (m : -1 à gauche, 1 à droite) */
    const planche=(x,y,c,m)=>`<ellipse cx="${x+4}" cy="${y+.500}" rx="6.500" ry="1.300" fill="#b99c62" opacity=".55"/><g transform="translate(${x} ${y}) rotate(${7*m})"><path d="M-2.200 0Q-3-9 0-17Q3-9 2.200 0Z" fill="${c}" stroke="#3a1d12" stroke-width=".5"/><path d="M0-.4V-16" stroke="#fff" stroke-width=".6"/></g><path d="M${x-5} ${y+1.200}Q${x-3} ${y-1.800} ${x} ${y-1.700}Q${x+3} ${y-1.800} ${x+5} ${y+1.200}Q${x} ${y+2} ${x-5} ${y+1.200}Z" fill="#e6cf96" stroke="#b99c62" stroke-width=".4"/>`;
    const debout=(x,y,mail,p,m=1,robe=0)=>`<g transform="translate(${x} ${y}) scale(${n(.8*m)} .8)" stroke-linecap="round"><path d="M-1.100-5.600V0M1.100-5.600V0" stroke="${p}" stroke-width="1.500"/><path d="M-2.200-12.200H2.200L${robe?'3.400-4.200H-3.400':'1.900-7H-1.900'}Z" fill="${robe?mail:p}"/>${robe?'':`<path d="M-2-7.600H2V-4.800H-2Z" fill="${mail}"/>`}<path d="M-2-11.600L-3.600-7M2-11.600L4.600-9" stroke="${p}" stroke-width="1.100"/><circle cy="-14.400" r="2.200" fill="${p}"/><path d="M-2.300-14.600a2.300 2.300 0 0 1 4.600 0Z" fill="#2a1a16"/>${robe?'<circle cx="-1.900" cy="-15.600" r="1.100" fill="#2a1a16"/>':''}</g>`;
    /* LA BOUÉE VERTE (Gwenael, 25/12/2026 : « le faire prendre sa bouée, rentrer dedans et aller dans l'eau, pas tout le temps ; puis il se
       balade ») : au repos l'enfant est assis à côté ; pendant la scène (64 s) il la ramasse, la passe à la taille, court à l'eau, fait
       son tour en battant des pieds, et revient s'asseoir. */
    const boueeVerte=(x,y,c,p,cl,ou)=>{const V='#7ed957',A=(m,o)=>`${an(m,64,0,'',cl)}${o?' opacity="0"':''}`,tour=h=>`<path d="M-4.600 0A4.600 1.700 0 0 ${h?1:0} 4.600 0" fill="none" stroke="#2a4a1c" stroke-width="2.300"/><path d="M-4.600 0A4.600 1.700 0 0 ${h?1:0} 4.600 0" fill="none" stroke="${V}" stroke-width="1.600"/>`;
      return `<g class="${ou}"><g class="evt inverse" data-e="bouee">${enfant(x,y,c,p)}${bouee(x+9,y,V)}</g>`+evt('bouee',64,`<g transform="translate(${x} ${y})"><g${A('mt-be-sol')} transform="translate(9 0)">${bouee(0,0,V)}</g><g${A('mt-be')}><g${A('mt-be-jambes')}><g transform="scale(.62)">${jambes(p,1.800,.9,0,cl)}</g></g><g${A('mt-be-eau',1)}><ellipse cy="-1.600" rx="7" ry="1.700" fill="#f4ffff" opacity=".7"/><g transform="translate(-4 -1.600)"><g${an('mt-battement',.7,0,'',cl)}><path d="M0 0L-4 .6" stroke="${p}" stroke-width="1.200" stroke-linecap="round"/></g></g></g>`+
        `<g${A('mt-be-ronde',1)} transform="translate(0 -3.400)">${tour(1)}</g><path d="M-1.300-7.400H1.300L1.100-3H-1.100Z" fill="${c}" stroke="#3a1d12" stroke-width=".3"/><path d="M-1.200-6.800L-3.400-4.600M1.200-6.800L3.400-4.600" stroke="${p}" stroke-width=".9" stroke-linecap="round"/><circle cy="-9" r="1.600" fill="${p}"/><path d="M-1.600-9.300a1.600 1.600 0 0 1 3.200 0Z" fill="#ffd23a"/><g${A('mt-be-ronde',1)} transform="translate(0 -3.400)">${tour(0)}</g></g></g>`,' cache')+'</g>';};
    const COINS=[
      (x,y)=>assis(x-9,y+2,'#7a4ab8','#5e3a24')+assis(x+9,y+2.400,'#39a85a','#c98d5e',-1)+glaciere(x+18,y+2.600,'#2f7fd0'),
      (x,y)=>bronze(x+14,y+2.600,'#ec5f9e','#ffd23a','#8a5a3a')+planche(x-22,y+2,'#2fb3b0',-1),
      (x,y)=>enfant(x-9,y+3,'#ff5a4d','#c98d5e')+enfant(x-22,y+3.200,'#2f7fd0','#5e3a24')+`<path d="M${x-4} ${y+3}q2-3 4 0q2.400-4 5 0Z" fill="#dcc283" stroke="#a88a4e" stroke-width=".4"/><path d="M${x-15} ${y+3}l-.8-3h4l-.8 3Z" fill="#e0324b" stroke="#3a1d12" stroke-width=".35"/><path d="M${x-15.600} ${y-.2}q1.800-2.400 3.600 0" fill="none" stroke="#3a1d12" stroke-width=".35"/>`,
      (x,y)=>bouee(x+13,y+3,'#ff5a8c')+debout(x-10,y+2.600,'#ff8a2a','#e9b58c',1,1),
      (x,y)=>bronze(x-15,y+2.400,'#8fd35e','#e0324b','#c98d5e',-1)+assis(x+9,y+2,'#ffd23a','#8a5a3a',-1)+glaciere(x+18,y+2.400,'#e0324b'),
      (x,y)=>debout(x+10,y+2.400,'#2f5fa8','#5e3a24',-1)+planche(x+21,y+2.200,'#ffb84a',1)+planche(x+31,y+2.400,'#ec5f9e',1),
      (x,y)=>bronze(x-16,y+2.400,'#5ab4e0','#7a4ab8','#e9b58c',-1)+boueeVerte(x+12,y+3,'#ffd23a','#e9b58c',' aile','grand-ecran'),
      (x,y)=>assis(x-10,y+2.200,'#e0324b','#e9b58c')+`<path d="M${x+6} ${y+3}L${x+8} ${y+.4}H${x+22}L${x+20} ${y+3}Z" fill="#fff" stroke="#3a1d12" stroke-width=".4"/><path d="M${x+7} ${y+1.700}h14M${x+11} ${y+.4}l-1.600 2.600M${x+16} ${y+.4}l-1.600 2.600" stroke="#e0324b" stroke-width=".7"/><path d="M${x+11} ${y+1}l.6-3h3l.6 3Z" fill="#c9ced6" stroke="#3a1d12" stroke-width=".35"/><path d="M${x+17} ${y+1.400}q1.600-2.400 3.200 0Z" fill="#dc9a3e" stroke="#8a5a1a" stroke-width=".3"/>`,
      (x,y)=>debout(x-11,y+2.600,'#39a85a','#8a5a3a')+debout(x-17,y+2.800,'#5ab4e0','#c98d5e',1,1),
      (x,y)=>bronze(x+13,y+2.600,'#ff8a5c','#2fb3b0','#5e3a24')+bouee(x-13,y+3,'#5ab4e0')];
    for(const [x,y,a,b,k] of [[60,1834,'#ff5a4d','#fff7ea',0],[236,1828,'#2f9fd0','#fff7ea',1],[326,1826,'#e0b864','#ff7a3c',2]]){
      s+=parasol(x,y,a,b,['quartiers','bandes','paille'][k],[6,-7,4][k])+(x===60?bronze(x+9,y+2.600,'#5ab4e0','#2f5fa8',PEAU_G,1,1)+assis(x-13,y+2,'#2f7fd0','#8a5a3a'):k===1?bronze(x-15,y+2.4,'#ffd23a','#7a4ab8','#5e3a24',-1)+bronze(x+15,y+3.4,'#ff8a5c','#2f5fa8','#e9b58c'):assis(x+9,y+2.4,'#ff5a4d','#e9b58c',-1)+chateau(x+22,y+4)+enfant(x+30,y+4.4,'#39a85a','#8a5a3a'));}
    [[-40,1832,'#39a85a','#fff7ea'],[-140,1829,'#7a5ac8','#ffd23a'],[-262,1834,'#ff7ab0','#fff7ea'],[-392,1827,'#2f9fd0','#ffd23a'],[-535,1834,'#ff8a2a','#39a85a'],[-700,1832,'#ff4d5e','#ffc531'],[446,1834,'#7a5ac8','#fff7ea'],[575,1832,'#2fb3b0','#ff5a4d'],[742,1826,'#39a85a','#ffd23a'],[915,1832,'#ec5f9e','#2f9fd0']].forEach(([x,y,a,b],k)=>{
      const v=n(Math.min(y,Math.min(eauY(x-20),eauY(x+24))-5));s+=parasol(x,v,a,b,['pois','vagues','franges','bandes','trois','pasteque','franges','quartiers','pois','bandes'][k],[-5,7,-8,5,-6,4,8,-4,6,-7][k])+COINS[k](x,v);});
    /* --- le lagon : eau turquoise, fonds sombres, patates de corail, reflets --- */
    s+=`<path d="${rivage} L${X1} 2080 L${X0} 2080Z" fill="url(#mt-lagon)"/>`;
    let fonds='';
    for(let k=0;k<26;k++){const x=X0+rnd()*W,y=1880+rnd()*96;fonds+=`<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(18+rnd()*30).toFixed(0)}" ry="${(4+rnd()*6).toFixed(0)}"/>`;}
    s+=`<g fill="#1f8fa8" opacity=".22">${fonds}</g>`;
    /* (18/12/2026, relevé) des patates de corail plus vraies : un fond sombre et des coraux
       branchus beige-rose, comme dans le lagon de l'Hermitage, au lieu de ronds roses */
    /* (24/12/2026, relecture) trois coraux différents : l'ancien, cinq branches à bouts blancs, ressemblait à une main */
    plusDefs+=`<g id="mt-corail0"><ellipse cx="0" cy="1" rx="14" ry="6" fill="#1d7f93" opacity=".35"/><path d="M-11 2.500Q-12-3-7-4Q-5-8.500 0-7.500Q5-9 7-4.500Q12-3.500 11 2.500Q0 5.500-11 2.500Z" fill="currentColor"/><path d="M-11 2.500Q0 5.500 11 2.500Q11.300 .8 10.600-.8Q0 3-10.700-.6Q-11.300 .8-11 2.500Z" fill="#7a3f4a" opacity=".28"/><path d="M-8.500-1.600q2-2 3.600-.4t3.600-.6 3.600 .4 3.600-.6 2.600 .6M-5.500-4.600q1.600-1.400 3 0t3-.2 3 .2 2.600 .2M-6.500 1.300q2-1 3.400 .2t3.600 .2 3.400-.2 3-.4" fill="none" stroke="#fff1e6" stroke-width=".8" stroke-linecap="round" opacity=".7"/></g>`+
      `<g id="mt-corail1"><ellipse cx="0" cy="1" rx="14" ry="6" fill="#1d7f93" opacity=".35"/><path d="M-3 3Q-2-1-4-3H4Q2-1 3 3Z" fill="#8a5a4a"/><ellipse cx="0" cy="-3.600" rx="12" ry="3.200" fill="currentColor"/><path d="M-12-3.600A12 3.200 0 0 0 12-3.600Q12-2 9.500-1Q0 1.600-9.500-1Q-12-2-12-3.600Z" fill="#7a3f4a" opacity=".32"/><path d="M-9-4h.01M-6.400-5h.01M-5.500-3h.01M-3-4.200h.01M-1-5.600h.01M.5-3h.01M3-4.600h.01M5.500-3.200h.01M7-5h.01M9.400-3.900h.01" stroke="#fff1e6" stroke-width="1.100" stroke-linecap="round" opacity=".8"/></g>`+
      `<g id="mt-corail2"><ellipse cx="0" cy="1" rx="14" ry="6" fill="#1d7f93" opacity=".35"/><path d="M0 3.500V0M0 1L-5-2.500M0 .5L5-3M0 0V-6M-2.500-.8L-3-6.500M2.500-1.200L3-7M-5-2.500L-9.500-3M-5-2.500L-6.800-6.600M5-3L9.500-3.200M5-3L7-7M0-4L-1.400-8.400M0-4L1.600-8.600M-3-4L-4.600-8M-9.500-3L-11-5M9.500-3.200L11-5.400" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/><path class="dt" d="M0 .5V-5.600M-2.600-1.200L-3-6M2.600-1.600L3-6.500M-5.300-3.200L-6.700-6.200M5.300-3.600L6.900-6.600" stroke="#fff1e6" stroke-width=".35" stroke-linecap="round" opacity=".6"/></g>`;
    /* (Gwenael, 25/12/2026 : « quand le bateau passe derrière le corail, c'est bizarre, la perspective ») Les coraux sont SOUS l'eau : leurs
       couleurs prennent celle du lagon et l'eau passe dessus ; et aucun n'est posé à la hauteur d'une coque : chaque bateau (lignes de
       flottaison 1909, 1926, 1952, paddle 1977) passe franchement devant ceux du fond, et au-dessus de ceux du premier plan. */
    [[40,1945,9,'#e8a08c'],[320,1920,7,'#d98c94'],[250,1964,11,'#e8a08c'],[180,1903,6,'#ecc29a'],[-120,1946,10,'#d98c94'],[520,1945,9,'#e8a08c'],[-330,1902,8,'#ecc29a'],[700,1920,10,'#d98c94'],
      [-520,1946,10,'#e8a08c'],[-700,1920,8,'#d98c94'],[900,1964,10,'#ecc29a'],[1080,1920,9,'#e8a08c'],[388,1966,8,'#ecc29a'],[-40,1966,7,'#d98c94']].forEach(([x,y,r,c],i)=>{
      s+=`<g transform="translate(${x} ${y}) scale(${n(r/9*(i%2?-1:1))} ${n(r/9)})" color="${mel(c,'#d06fa0',.3)}"><use href="#mt-corail${[0,1,2,0,1,0,2,1,1,2,0,1,2,1][i]}"/><ellipse cy="-2.500" rx="15" ry="8" fill="#38bccb" opacity=".26"/><path d="M-13-1q3.200-2 6.500 0t6.500 0M1-5.500q2.600-1.600 5.200 0t5.200 0" fill="none" stroke="#e9ffff" stroke-width=".8" stroke-linecap="round" opacity=".6"/></g>`;});
    {const R=['','',''];
      [[352,1890],[60,1962],[300,1940],[-180,1900],[-400,1950],[560,1896],[800,1960],[-640,1890],[1000,1902]].forEach(([x,y],i)=>{R[i%3]+=`M${x} ${y}q4-2.6 8 0M${x+12} ${y+5}q3-2 6 0`;});
      s+=R.map((d,i)=>`<path d="${d}" fill="none" stroke="#f4ffff" stroke-width="1.6" stroke-linecap="round"${an('mt-scintille',[3.2,3.9,4.6][i],[0,1.3,2.6][i])}/>`).join('');}
    let vague='';for(let x=X0-60;x<X1+60;x+=40)vague+='q10-7 20 0t20 0';
    plusDefs+=`<path id="mt-houle" d="M${X0-60} 0${vague}" fill="none" stroke-linecap="round"/>`;
    s+=`<g${an('mt-vague',8,3)}><use href="#mt-houle" y="1862" stroke="#f2ffff" stroke-width="3" opacity=".55"/></g>`;   /* derrière les nageurs */
    /* les baigneurs, près du bord : la tête et les épaules sortent de l'eau, ils bougent avec elle ; un
       nageur au tuba, et une bouée d'enfant */
    /* (Gwenael, 25/12/2026 : « les personnes qui nagent pourraient battre des pieds ») deux jambes à contretemps et un peu d'écume */
    const pieds=(x,y,p,cl='')=>`<g transform="translate(${x} ${y})"><path d="M-7 .8q1.200-2.600 2.400-.4q1-2 2.200.2" fill="none" stroke="#f4ffff" stroke-width="1" stroke-linecap="round"/>${[0,.35].map(r=>`<g${an('mt-battement',.7,r,'',cl)}><path d="M0 0L-4.600 .3" stroke="${p}" stroke-width="1.300" stroke-linecap="round"/></g>`).join('')}</g>`;
    const baigneur=(x,y,p,mail,k)=>`<g><ellipse cy="1.2" rx="6.4" ry="1.5" fill="#f4ffff" opacity=".55"/><g>`+
      (k%3===2?`${pieds(-6.600,.3,p,x)}<path d="M-7 .4Q-2-1.8 3.4 .2" fill="none" stroke="${mail}" stroke-width="2" stroke-linecap="round"/><circle cx="4.6" cy="-.4" r="1.8" fill="${p}"/><path d="M5.8 .2h1.4M3.6-1.6L2.8-4.6" stroke="#ff8a2a" stroke-width=".9" stroke-linecap="round"/>`:
      `<path d="M-3 .8Q-2.6-2.4 0-2.6Q2.6-2.4 3 .8Z" fill="${k%3?mail:p}"/><path d="M-2.4-1.4L-5.6 ${k%3?-4.6:.2}M2.4-1.4L5.6 .2" stroke="${p}" stroke-width="1.2" stroke-linecap="round"/><circle cy="-4.6" r="1.9" fill="${p}"/><path d="M-1.9-4.9a1.9 1.9 0 0 1 3.8 0Z" fill="#2b2230"/>`+(k%3===1?`<ellipse cy=".4" rx="4.6" ry="1.7" fill="none" stroke="#ff5a8c" stroke-width="1.6"/>`:''))+'</g></g>';
    /* (Gwenael, 24/12/2026 : « qu'ils repartent sur la plage, qu'ils s'allongent un bon moment, puis qui reviennent se baigner »)
       chacun a sa serviette : 40 s dans l'eau, il nage jusqu'au bord, marche, s'allonge 30 s, puis y retourne ; jamais tous en même temps.
       [x, y dans l'eau, x, y de la serviette] */
    let bains='',serviettes='';
    [[40,1864,22,1837],[205,1857,196,1835],[381,1861,376,1838],[-60,1864,-80,1838],[-230,1868,-246,1838],[-480,1864,-470,1838],[470,1866,490,1835],[640,1864,632,1834],[840,1868,836,1834],[1030,1864,1040,1835]].forEach(([x,y,u,v0],k)=>{
      const v=n(Math.min(v0,eauY(u)-4.500));
      const p=['#c98d5e','#8a5a3a','#e9b58c','#5e3a24'][k%4],mail=['#ff5a4d','#2f7fd0','#7a4ab8'][k%3],serv=['#ffd23a','#5ab4e0','#ff8a5c'][k%3],cl=aile(x-20,x+20),ret=[0,37,64][k%3]+(k>2?k*5%23:0),t=(m,extra='')=>an(m,100,ret,extra,cl);
      serviettes+=`<path transform="translate(${u} ${v})" d="M-9 1.600L-7-1H10L8 1.600Z" fill="${serv}" stroke="#3a1d12" stroke-width=".4"/><path class="dt" transform="translate(${u} ${v})" d="M-5.200 1.500L-3.200-.900M-3.800 1.500L-1.800-.900M4.200 1.500L6.200-.900M5.600 1.500L7.600-.900" stroke="#fff" stroke-width=".5" opacity=".85"/>`;
      bains+=`<g transform="translate(${x} ${y})"><g${t('mt-bain',`;--tx:${u-x}px;--ty:${v-y}px`)}><g${t('mt-bain-eau')}><g${an('mt-houle',4.4+k%3*.6,k,'',cl)}>${baigneur(cl,0,p,mail,k)}</g></g>`+
        `<g opacity="0"${t('mt-bain-pas')}><g transform="scale(.8)"><g stroke="${p}" stroke-width="1.500" stroke-linecap="round" transform="translate(0 -.6)"><path d="M0-5.600V-.2"${an('mt-pas',1.4,0,'',cl)}/><path d="M0-5.600V-.2"${an('mt-pas',1.4,.7,'',cl)}/></g><path d="M-2.200-12.200H2.200L1.900-7H-1.900Z" fill="${k%3===1?mail:p}"/><path d="M-2-7.600H2V-4.800H-2Z" fill="${mail}"/><path d="M-2-11.600L-3.600-7M2-11.600L3.600-7.200" stroke="${p}" stroke-width="1.100" stroke-linecap="round"/><circle cy="-14.400" r="2.200" fill="${p}"/><path d="M-2.300-14.600a2.300 2.300 0 0 1 4.600 0Z" fill="#2a1a16"/></g></g>`+
        `<g opacity="0"${t('mt-bain-couche')}><path d="M-3.600-1.400H7.600M4-1.600L6-3.600L8-1.200" fill="none" stroke="${p}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/><path d="M-3.400-1.500H1.600" stroke="${mail}" stroke-width="2.200" stroke-linecap="round"/><circle cx="-6.200" cy="-2" r="1.700" fill="${p}"/><path d="M-7.800-2.300a1.700 1.700 0 0 1 2.600-1.300Z" fill="#2b2230"/></g></g></g>`;});
    /* (Gwenael, 23/12/2026 : « des petites histoires, des gens qui nagent ») un nageur fait des longueurs, en crawl */
    for(const [x,cl,ret,pn='#c98d5e',mn='#e0324b',bn='#ffd23a',dn=52] of [[232,'',4],[-420,' aile',20,'#8a5a3a','#39a85a','#ffffff',64],[560,' aile',33,'#e9b58c','#2f5fa8','#ff5a8c',47]])s+=`<g transform="translate(${x} 1859)"><g${an('mt-nage',dn,ret,'',cl)}><g${an('mt-nage-r',dn,ret,'',cl)}><path d="M-13 1.4q-4-1.400-8 .4M-12 2.800q-5 0-8 1.400" fill="none" stroke="#f4ffff" stroke-width="1.100" stroke-linecap="round"/><g transform="translate(1 -.6)"><g${an('mt-crawl',2.2,0,'',cl)}><path d="M0 0L5.600-1.200" stroke="${pn}" stroke-width="1.500" stroke-linecap="round"/></g></g>${pieds(-9.600,.7,pn,cl)}<path d="M-10 .8Q-4-1.400 2 0" fill="none" stroke="${pn}" stroke-width="2.200" stroke-linecap="round"/><path d="M-6.400-.2L-3.600-.5" stroke="${mn}" stroke-width="2.400" stroke-linecap="round"/><circle cx="4" cy="-.9" r="1.900" fill="${pn}"/><path d="M2.200-1.300a1.900 1.900 0 0 1 3.700-.2Z" fill="${bn}"/></g></g></g>`;
    s+=boueeVerte(288,n(eauY(288)-5),'#2fb3b0','#8a5a3a','','petit-ecran');
    s+=serviettes+bains+panneau(112,1826,['RÉSERVE MARINE','NE MARCHEZ PAS','SUR LE CORAIL'],1,'#2f6f9f','#ffffff');
    /* LES PETITES HISTOIRES DE LA PLAGE (Gwenael, 23/12/2026 : « ils installent leurs serviettes », « du paddle »).
       1. Un couple descend du bois de filaos, déroule sa serviette ; l'un bronze, l'autre court se baigner, puis ils
       rangent tout et repartent (70 s). */
    const baigneur2=(c,p,h,cl)=>`${jambes(p,1.5,1.4,0,cl,[h?'pb':'pa',70])}<path d="M-2.200-12.200H2.200L1.900-7H-1.900Z" fill="${h?p:c}"/><path d="M-2-7.600H2V-4.800H-2Z" fill="${c}"/><path d="M-2-11.600L-3.600-7M2-11.600L3.600-7.200" stroke="${p}" stroke-width="1.100" stroke-linecap="round"/><circle cy="-14.400" r="2.200" fill="${p}"/><path d="M-2.300-14.600a2.300 2.300 0 0 1 4.600 0Z" fill="#2a1a16"/>`;
    const plage=(x,y,serv,ca,cb,pa,pb,cl)=>{const A=(m,o=0)=>`${an(m,70,0,'',cl)}${o?'':' opacity="0"'}`;
      return `<g transform="translate(${x} ${y})"><g transform="translate(-10 0)"><g${A('mt-serv')}><path d="M0 1.800L2-1.200H20L18 1.800Z" fill="${serv}" stroke="#3a1d12" stroke-width=".4"/><path d="M4.400 1.800l2-3M14 1.800l2-3" stroke="#fff" stroke-width="1"/></g></g>`+
        `<g${A('mt-allonge')}><path d="M-4-1.200H6.600M3-1.400L5-3.600L7.200-1" fill="none" stroke="${pa}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/><path d="M-3.600-1.400H1.200" stroke="${ca}" stroke-width="2.200" stroke-linecap="round"/><circle cx="-6.400" cy="-1.900" r="1.700" fill="${pa}"/><path d="M-8-2.200a1.700 1.700 0 0 1 2.600-1.300Z" fill="#2a1a16"/></g>`+
        `<g${A('mt-pa')}><g transform="scale(.82)">${baigneur2(ca,pa,0,cl)}<path d="M3.400-8.400L8-9.400" stroke="${serv}" stroke-width="2.800" stroke-linecap="round"${an('mt-roul',70,0,'',cl)}/></g></g><g${A('mt-pb')}><g transform="scale(.86)">${baigneur2(cb,pb,1,cl)}</g></g></g>`;};
    const plongeon=(x,y,p,cl)=>{const A=m=>`${an(m,70,0,'',cl)} opacity="0"`;return `<g transform="translate(${x+24} ${y+24})"><g${A('mt-plouf')}><path d="M-6 1Q-5-5-2.600-1.600Q0-8 2.600-1.600Q5-5 6 1Z" fill="#fff"/></g><g${A('mt-tete')}><ellipse cy="1" rx="5.400" ry="1.300" fill="#f4ffff" opacity=".7"/><path d="M-2.600.8Q-2.200-1.800 0-2Q2.200-1.800 2.600.8Z" fill="${p}"/><circle cy="-3.800" r="1.900" fill="${p}"/><path d="M-1.900-4a1.900 1.900 0 0 1 3.800 0Z" fill="#2a1a16"/></g></g>`;};
    s+=evt('serviette',70,plage(272,1832,'#ff8a5c','#2fb3b0','#e0324b','#c98d5e','#8a5a3a','')+plongeon(272,1832,'#8a5a3a',''),' cache');
    /* grand écran seulement : à droite, une partie de raquettes ; elle a son heure à elle */
    s+=evt('raquettes',36,`<g transform="translate(655 ${n(eauY(655)-5)})"><g${an('mt-arrive',36,0,'',' aile')} opacity="0">${debout(-17,0,'#ffd23a','#8a5a3a')}${debout(17,.4,'#e0324b','#e9b58c',-1,1)}${[[-12.600,1],[12.600,-1]].map(([x,m])=>`<g transform="translate(${x} -8.600) scale(${m} 1)"><g${an('mt-raquette',2.400,m>0?0:1.200,'',' aile')}><path d="M0 0L1.800-1.200" stroke="#7a4a2a" stroke-width=".8" stroke-linecap="round"/><ellipse cx="3.200" cy="-2.200" rx="1.700" ry="1.500" fill="#c98d4a" stroke="#3a1d12" stroke-width=".35"/></g></g>`).join('')}<g transform="translate(-9 -11)"><g${an('mt-balle-x',2.400,0,'',' aile')}><circle r=".9" fill="#fff" stroke="#8a6a3a" stroke-width=".25"${an('mt-balle-y',1.200,0,'',' aile')}/></g></g></g></g>`,' cache large');
    /* 2. Le paddle : bien droit, puis il vacille, tombe à l'eau, remonte et repart l'air de rien (64 s) */
    const paddle=(x,c,p,cl)=>{const A=(m,o=1)=>`${an(m,64,0,'',cl)}${o?'':' opacity="0"'}`;
      return `<g transform="translate(${x} 1975)"><g${A('mt-paddle',0)}><ellipse cx="0" cy="2.600" rx="17" ry="1.800" fill="#0f6f8c" opacity=".35"/><g${an('mt-tangue',3.8,0,'',cl)}><path d="M-15-.4Q0 2.800 14-.6Q17-1.400 17.600-2.400Q12-2-15-1.800Q-16.600-1.200-15-.4Z" fill="#fff" stroke="#3a1d12" stroke-width=".6" stroke-linejoin="round"/><path d="M-13-.6Q0 1.400 14-1.200" fill="none" stroke="${c}" stroke-width="1"/></g>`+
        `<g transform="translate(0 -1.600)"><g${A('mt-pagaieur')}><path d="M-1-6L-2.600-3.200L-2.200 0M1-6L2.800-3.200L2 0" fill="none" stroke="${p}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/><path d="M-2.200-7.200H2.400V-4H-2.200Z" fill="${c}"/><path d="M-2-12.800H2.200L2.200-7H-2Z" fill="${p}"/><circle cx=".4" cy="-15" r="2.200" fill="${p}"/><path d="M-1.900-15.200a2.300 2.300 0 0 1 4.600 0Z" fill="#2a1a16"/><g transform="translate(1 -11)"><g${an('mt-rame',2.6,0,'',cl)}><path d="M2.400-6L4.600 11.600" stroke="#7a5a2a" stroke-width=".9" stroke-linecap="round"/><path d="M4.300 9.600Q2.600 13 4.900 15.600Q7 12.600 5.200 9.400Z" fill="#ffd23a" stroke="#3a1d12" stroke-width=".4"/><path d="M0 0L2.600-4.600M0 .6L3.400 1.400" stroke="${p}" stroke-width="1.200" stroke-linecap="round"/></g></g></g></g>`+
        `<g transform="translate(17 1)"><g${A('mt-gerbeau',0)}><path d="M-10 1.400Q-9-6-5-2Q-3-13 0-4Q3-14 5-2Q9-7 10 1.400Z" fill="#fff" stroke="#bfe6f4" stroke-width=".5"/></g><g${A('mt-surnage',0)}><ellipse cy="1.200" rx="6" ry="1.500" fill="#f4ffff" opacity=".8"/><path d="M-2.200-1.200L-5-5.400M2.200-1.200L5-5" stroke="${p}" stroke-width="1.200" stroke-linecap="round"/><circle cy="-2.600" r="2.100" fill="${p}"/><path d="M-2.200-2.800a2.200 2.200 0 0 1 4.400 0Z" fill="#2a1a16"/></g></g>`+
        `<g${A('mt-regrimpe',0)}><path d="M-5-3L-1.400-2.600L2-5.600L4.600-2.600" fill="none" stroke="${p}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/><path d="M-2.400-3.400L1-6" stroke="${c}" stroke-width="2.600" stroke-linecap="round"/><circle cx="5" cy="-6.200" r="2.100" fill="${p}"/><path d="M2.900-6.500a2.200 2.200 0 0 1 4.200-.5Z" fill="#2a1a16"/></g></g></g>`;};
    const surLeau=evt('paddle',64,paddle(0,'#ff5a4d','#8a5a3a',''),' cache');
    /* 3. La famille de tangues (les hérissons de l'île) traverse le chemin à la file ; le dernier traîne, puis court */
    const tangue=(x,e,r)=>`<g transform="translate(${x} 0) scale(${e})"><g${an('mt-trotte',.7,r)}><path d="M-3 0V-1.400M2.400 0V-1.400" stroke="#4a3624" stroke-width="1"/><path d="M-6-1Q-6-6.400 0-6.600Q5-6.400 7-3.200L9.600-1.600Q7-.6 5-.8Z" fill="#8a6a44" stroke="#3a2818" stroke-width=".5" stroke-linejoin="round"/><path d="M-5-2.400l-1.600-1.400M-4-4l-1.400-2M-2-5.400l-1-2.200M.4-5.800l-.6-2.200M2.800-5.200l0-2.200M-2.400-3l-1.200-1.600M.4-3.400l-.8-1.800M3-3l-.4-1.800" stroke="#f0dfb8" stroke-width=".7" stroke-linecap="round"/><circle cx="6.200" cy="-2.900" r=".5" fill="#111"/><circle cx="9.500" cy="-1.700" r=".6" fill="#2b1a14"/></g></g>`;
    const tangues=evt('tangues',34,`<g transform="translate(0 1771)"><g${an('mt-tangues',34,0)} opacity="0">${tangue(0,.95,0)}${[-13,-21,-29,-37].map((x,i)=>tangue(x,.46,i*.17)).join('')}<g transform="translate(-46 0)"><g${an('mt-dernier',34,0)}>${tangue(0,.44,.3)}</g></g></g></g>`,' cache');
    /* à trouver : une bouteille à la mer (24/12/2026, Gwenael : « plus petite, coincée dans des coraux, qu'on la voie vraiment en zoomant ») */
    s+=`<g transform="translate(252.500 1958.500) rotate(-52) scale(.27)"><path d="M-9-2.600Q-9.600-3-10 0Q-9.600 3-9 2.600H2Q4.600 2.400 6 1.100H9.400V-1.100H6Q4.600-2.400 2-2.600Z" fill="#7fd0a4" stroke="#2b6a50" stroke-width=".7" stroke-linejoin="round" opacity=".95"/><path d="M-7-.9H1V1.100H-7Z" fill="#fff7ea" stroke="#c9a877" stroke-width=".4"/><path d="M-2.500-.9v2" stroke="#e0324b" stroke-width=".8"/><rect x="9.200" y="-1.500" width="2.600" height="3" rx=".5" fill="#b98a5c" stroke="#6b452a" stroke-width=".4"/></g>`;
    /* LES BARQUES (Gwenael, 23/12/2026 : « est-ce que les pêcheurs pourraient avancer, remonter un poisson
       quelque part, disparaître à gauche et réapparaître à droite ? »). Une file de barques espacées de
       707, tirées ensemble : en 80 s elles avancent d'un cran, donc la boucle ne se voit pas. À mi-chemin
       elles s'arrêtent : il lance, ça mord, la canne plie, il la relève, le poisson pend au bout du fil,
       gigote, et descend dans la barque (mouvements : soley.css, bloc « films »). */
    const peche=(nom,x)=>`class="anim mt-peche${aile(x-20,x+20)}" style="animation-name:mt-${nom}"`;
    const barque=(x,y,e,c,ch,X=x-318)=>{return `<g transform="translate(${x} ${y}) scale(${-e} ${e})"><ellipse cx="1" cy="6.4" rx="18" ry="2.2" fill="#0f6f8c" opacity=".35"/><path ${peche('sillage',X)} d="M-20 5.4q-7-1.8-13 .6M-19 7.4q-9 .2-16 2.6" fill="none" stroke="#f4ffff" stroke-width="1.3" stroke-linecap="round" opacity="0"/><g${an('mt-tangue',5.2,1,'',aile(X-17,X+17))}>
      <path d="M-17.6-7.4h3.4v4h-2v7h-1.6v-7h-1.4Z" fill="#4a4f58" stroke="#23262c" stroke-width=".5"/>
      <path d="M-4.4-2.6Q-4.6-9.6-1.4-10Q1.8-9.6 1.6-2.6Z" fill="${ch}" stroke="#3a1d12" stroke-width=".7"/>
      <g transform="translate(4.6 -7.4)"><g ${peche('canneapeche',X)}><path d="M-1.4 .8L6-4Q10-6.6 13.4-8.6" fill="none" stroke="#7a5a2a" stroke-width=".9" stroke-linecap="round"/><g transform="translate(13.4 -8.6)"><g ${peche('filapeche',X)}>
        <path ${peche('fil',X)} d="M0 0V21" stroke="#f4ffff" stroke-width=".6"/><circle ${peche('bouchon',X)} cy="20.4" r="1.2" fill="#ff5a3d" opacity="0"/>
        <g ${peche('prisepeche',X)} opacity="0"><path d="M0 0Q-2.7 2.4-1.7 6L-3 9.4H3L1.7 6Q2.7 2.4 0 0Z" fill="#ff8a4a" stroke="#8a3a1e" stroke-width=".5" stroke-linejoin="round"/><path d="M-1.9 3.6h3.8" stroke="#ffd0a8" stroke-width=".7"/><circle cx="-.7" cy="1.9" r=".5" fill="#2b2230"/></g>
      </g></g></g></g><path d="M-.6-8.2L2.4-6L4.8-7.4" fill="none" stroke="#8a5a3a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="-1.2" cy="-12" r="2.3" fill="#8a5a3a"/><path d="M-5.4-12.6Q-1.2-14 3-12.6L.8-13.6Q.6-16.4-1.2-16.4T-3.2-13.6Z" fill="#e6c886" stroke="#8a6a3a" stroke-width=".6" stroke-linejoin="round"/>
      <path d="M-16-3q3 9 9 9h15q6 0 9-9Z" fill="#fff7ea" stroke="#3a1d12" stroke-width="1.2" stroke-linejoin="round"/><path d="M-15-1.2h31.6" stroke="${c}" stroke-width="2.4"/><path d="M-12.4 2.6h26" stroke="#2f7fd0" stroke-width="1.5"/>${ecrit(-2,5.300,'TI ZOURIT',2.300,'#3a1d12','transform="scale(-1 1)"')}
      </g></g>`;};
    /* sur téléphone, une file de barques dont on ne voit jamais qu'une ; sur grand écran on en verrait deux pareilles
       (Gwenael, 24/12/2026) : une seule barque y traverse tout, trois arrêts, et deux autres bateaux font leur route */
    s+=`<g class="petit-ecran" transform="translate(0 1946)"><g class="anim mt-peche" style="animation-name:mt-barques">${[-816,-109,598,1305,2012].map(x=>barque(x,0,1.05,'#d8434f','#ffd23a')).join('')}</g></g>`;
    s+=`<g class="grand-ecran"><g transform="translate(${X0-60} 1906)"><g${an('mt-kayak',210,70)}><g${an('mt-tangue',4.600,0)}><path d="M-17-.8Q0 4 17-.8Q10 3.200 0 3.200T-17-.8Z" fill="#0f6f8c" opacity=".35"/><path d="M-18-1.600Q0 .6 18-1.600Q12 3 0 3T-18-1.600Z" fill="#ffb84a" stroke="#3a1d12" stroke-width=".7" stroke-linejoin="round"/>${[[-6,'#2fb3b0','#8a5a3a'],[6,'#ec5f9e','#e9b58c']].map(([x,c,p])=>`<g transform="translate(${x} -.4)"><path d="M-1.800 0L-1.500-6H1.500L1.800 0Z" fill="${c}" stroke="#3a1d12" stroke-width=".4"/><circle cy="-8.200" r="2" fill="${p}"/><path d="M-2.100-8.400a2.100 2.100 0 0 1 4.200 0Z" fill="#2a1a16"/><g transform="translate(0 -4.400)"><g${an('mt-pagaie',2.200,0)}><path d="M-9 3.400L9-3.400" stroke="#5a4230" stroke-width=".7"/><path d="M-9 3.400l-2.600 1.800M9-3.400l2.600-1.800" stroke="#e0324b" stroke-width="1.700" stroke-linecap="round"/></g></g><path d="M-1.400-5L-3-3.400M1.400-5L3-5.400" stroke="${p}" stroke-width="1" stroke-linecap="round"/></g>`).join('')}</g></g></g>`+
      `<g transform="translate(${X1+60} 1922)"><g${an('mt-voilier',260,150)}><g${an('mt-tangue',5.800,2)}><ellipse cy="4" rx="15" ry="1.800" fill="#0f6f8c" opacity=".35"/><path d="M1-1V-31" stroke="#5a4230" stroke-width="1"/><path d="M0-30Q-13-16-14-3H0Z" fill="#fff" stroke="#3a1d12" stroke-width=".6" stroke-linejoin="round"/><path d="M-6.300-21.500Q-10-15.500-12-11H0V-21.500Z" fill="#ff5a4d"/><path d="M2.400-27Q10-15 11-3.600H2.400Z" fill="#ffd23a" stroke="#3a1d12" stroke-width=".6" stroke-linejoin="round"/><path d="M-15-2.400H14Q11 3.600 7 3.600H-10Q-14 2.600-15-2.400Z" fill="#2f5fa8" stroke="#3a1d12" stroke-width=".8" stroke-linejoin="round"/><path d="M-14.400-.6H13" stroke="#fff" stroke-width=".7"/><circle cx="6" cy="-7" r="1.900" fill="#c98d5e"/><path d="M4.200-2.400L4.600-5.200H7.400L7.800-2.400Z" fill="#39a85a"/><path d="M4-7.200a2 2 0 0 1 4 0Z" fill="#fff"/></g></g></g>`+
      `<g transform="translate(${X1+60} 1946)"><g class="anim mt-peche" style="animation-name:mt-barque-seule;animation-duration:240s;animation-delay:-80s">${barque(0,0,1.05,'#d8434f','#ffd23a',0)}</g></g></g>`;
    s+=`<g transform="translate(177 1827) scale(.72)"><path d="M-3.600-1.200L-5.400-3M3.600-1.200L5.400-3M-3-.4L-5 .8M3-.4L5 .8M-2 .4L-3.200 1.800M2 .4L3.200 1.800" stroke="#b8432c" stroke-width=".6" stroke-linecap="round"/><ellipse cy="-.8" rx="3.300" ry="2" fill="#e2603c" stroke="#7a2416" stroke-width=".4"/><path d="M-5.200-3.200q-1.600-1.600 .2-2.400l.3 1.200 1-.8q.6 1.800-1.500 2ZM5.200-3.200q1.600-1.600-.2-2.400l-.3 1.200-1-.8q-.6 1.800 1.500 2Z" fill="#e2603c" stroke="#7a2416" stroke-width=".3"/><path d="M-1-2.600V-3.600M1-2.600V-3.600" stroke="#7a2416" stroke-width=".35"/><circle cx="-1" cy="-3.800" r=".45" fill="#1b1512"/><circle cx="1" cy="-3.800" r=".45" fill="#1b1512"/></g>`+
      `<g transform="translate(86 1828) rotate(24) scale(.8)"><path d="M-3.600 0Q-3.600-1.500-1.800-1.300T2.400-1.500Q4.200-1.200 4.200 0T2.400 1.500Q.6 1.100-1.800 1.300T-3.600 0Z" fill="#2f8fd0" stroke="#173a63" stroke-width=".4"/><path d="M2.600 0L.2-1.200M2.600 0L.2 1.200" stroke="#ffd23a" stroke-width=".6" stroke-linecap="round"/></g>`;
    s+=surLeau;
    /* --- le récif et l'océan --- */
    /* le bleu du large suit l'écume et bouge avec elle */
    s+=`<rect x="${X0}" y="2002" width="${W}" height="78" fill="url(#mt-ocean)"/><g${an('mt-vague',6.5,0)}><path d="M${X0-60} 1994${vague}V2004H${X0-60}Z" fill="#12659c"/><use href="#mt-houle" y="1994" stroke="#f2ffff" stroke-width="5" opacity=".9"/></g>`;
    s+=`<g${an('mt-vague',9,5)}><use href="#mt-houle" y="2040" stroke="#bfe4ff" stroke-width="3" opacity=".35"/></g>`;
    /* LES PLONGEURS (Gwenael, 25/12/2026 : « un qui plonge avec des bouteilles… un bateau qui arrive… ils plongent, ils remontent, ils
       repartent ») : au large, derrière le récif (dans le lagon, il n'y a pas assez de fond). 84 s : le semi-rigide arrive de la droite, les
       deux plongeurs basculent en arrière, on les devine sous l'eau avec leurs bulles, ils remontent à bord et le bateau repart à gauche.
       Le pavillon blanc et bleu (« j'ai des plongeurs dans l'eau ») est le vrai. */
    const P84=(m,o)=>`${an(m,84,0)}${o?' opacity="0"':''}`;
    const assisBord=(x,k)=>`<g transform="translate(${x} -5.500)"><g${P84('mt-pl-bord'+k)}><path d="M-.6 1.500L-3.200 1.200L-3.600 4" fill="none" stroke="#1d2430" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/><rect x="1.300" y="-4.600" width="2.300" height="6" rx="1" fill="#ffd23a" stroke="#3a1d12" stroke-width=".4"/><path d="M-1.600-4.800Q0-6 1.500-4.800L1.300 2H-1.200Z" fill="${k?'#2a5a8c':'#1d2430'}" stroke="#0b0f16" stroke-width=".4"/><path d="M-1-4L-3.200-1.200" stroke="#1d2430" stroke-width="1.200" stroke-linecap="round"/><circle cy="-7.400" r="1.900" fill="${k?'#c98d5e':'#8a5a3a'}"/><path d="M-1.900-7.700a1.900 1.900 0 0 1 3.800 0Z" fill="#1d2430"/><rect x="-2.200" y="-8.300" width="2" height="1.300" rx=".4" fill="#9fe3f2" stroke="#1d2430" stroke-width=".35"/></g></g>`;
    const sousLeau=(k)=>`<g${P84('mt-pl-fond'+k,1)}><g opacity=".9" transform="rotate(${k?8:-6}) scale(${k?-1:1} 1)"><g transform="translate(5 .2)"><g${an('mt-palme',1.600,0)}><path d="M0 0L5 .6L9.500-1.200L9 2.200L5 1.200" fill="none" stroke="#3d7fae" stroke-width="1.300" stroke-linejoin="round" stroke-linecap="round"/></g></g><path d="M-3.500-.6Q1-1.800 5.500 .3" fill="none" stroke="#5a9cc6" stroke-width="2.600" stroke-linecap="round"/><path d="M-2.500-2.900H3" stroke="#d9c65a" stroke-width="1.900" stroke-linecap="round"/><path d="M-3 .4L-6 2.200" stroke="#5a9cc6" stroke-width="1.100" stroke-linecap="round"/><circle cx="-5.600" cy="-1" r="1.700" fill="#6fb0d6"/><path d="M-7.300-1.600h1.600" stroke="#c9f2fb" stroke-width="1"/></g><g fill="none" stroke="#d9f6ff" stroke-width=".55">${[0,1,2].map(i=>`<circle cx="${(k?6:-6)+i*1.200-1}" cy="-3" r="${.8+i*.3}"${an('mt-bulle',2.700,i*.9)}/>`).join('')}</g></g>`;
    s+=evt('plongee',84,`<g transform="translate(338 2046)">${sousLeau(0)}${sousLeau(1)}</g><g transform="translate(338 2022)"><g${P84('mt-pl-bateau',1)}><g${an('mt-tangue',4.800,0)}><ellipse cx="1" cy="4.600" rx="25" ry="2" fill="#07263f" opacity=".35"/>`+
      `<path d="M2-3V-17M18-3V-17" stroke="#c9d0d8" stroke-width=".8"/><path d="M-1-16.500Q10-20.500 21-16.500L20.500-15H-.5Z" fill="#2f5fa8" stroke="#1d2430" stroke-width=".5"/><path d="M18-17V-27" stroke="#5a5a62" stroke-width=".7"/><path d="M18.300-26.800H22.200V-21H18.300Z" fill="#fff" stroke="#1d2430" stroke-width=".3"/><path d="M22.200-26.800H28L25.600-23.900L28-21H22.200Z" fill="#2457b8" stroke="#1d2430" stroke-width=".3"/>`+
      `<path d="M6.500-2V-8.500H11.500L13-2Z" fill="#e8ecf0" stroke="#1d2430" stroke-width=".5"/><path d="M12.500-3Q12-9.500 14.500-9.800Q17-9.500 16.500-3Z" fill="#ff7a3c" stroke="#3a1d12" stroke-width=".4"/><path d="M13.500-8.400L10.500-7.600" stroke="#8a5a3a" stroke-width="1.100" stroke-linecap="round"/><circle cx="14.500" cy="-11.800" r="1.900" fill="#8a5a3a"/><path d="M12.300-12.200h4.400l-.6-1.600h-3.200Z" fill="#fff" stroke="#7a7a80" stroke-width=".3"/>`+
      assisBord(-9,0)+assisBord(0,1)+`<path d="M23-6h3.600v6.500h-1.400v3h-1.600v-3H23Z" fill="#2b3038"/><path d="M-26-3.600Q-23 3.600-17 3.800H22Q25 3 24.500-1.600Q24-3.400 21-3.400H-19Q-23-5-26-3.600Z" fill="#39424e" stroke="#14181f" stroke-width=".7" stroke-linejoin="round"/><path d="M-22-.6Q-20 .6-17 .6H23.500" fill="none" stroke="#f2f4f6" stroke-width="1.100"/>${ecrit(3,3,'PLONGÉE PÉI',2,'#fff')}<path d="M-26 4.400q-5-1-9 1M24 4.600q7-1.600 14 .8" fill="none" stroke="#f4ffff" stroke-width="1.100" stroke-linecap="round"/></g></g>`+
      `<g fill="#fff">${[[-9,0],[0,1]].map(([x,k])=>`<g transform="translate(${x} 6)"><path d="M-7 1.400Q-6-6-3-2Q0-11 3-2Q6-6 7 1.400Z"${P84('mt-pl-plouf'+k,1)}/></g>`).join('')}</g>`+
      /* ils remontent : deux têtes à la surface, près du bord */
      `<g${P84('mt-pl-tetes',1)}>${[[-13,'#8a5a3a'],[-4,'#c98d5e']].map(([x,p])=>`<g transform="translate(${x} 6.500)"><ellipse cy="1" rx="5" ry="1.300" fill="#f4ffff" opacity=".7"/><path d="M-2.400.8Q-2-1.600 0-1.800Q2-1.600 2.400.8Z" fill="#1d2430"/><circle cy="-3.600" r="1.900" fill="${p}"/><path d="M-1.900-3.900a1.900 1.900 0 0 1 3.800 0Z" fill="#1d2430"/><rect x="-1.500" y="-4.400" width="3" height="1.200" rx=".4" fill="#9fe3f2" stroke="#1d2430" stroke-width=".3"/></g>`).join('')}</g></g>`,' cache');
    /* la queue d'une baleine à bosse, qui sort de l'eau puis replonge (l'hiver austral) */
    plusDefs+=`<g id="mt-queue"><path d="M-2.4 3L-2-7C-8-9-15-12-20-18C-13-18.6-6-17-1.6-14.6L0-12.6L1.6-14.6C6-17 13-18.6 20-18C15-12 8-9 2-7L2.4 3Z" fill="#1b3a57" stroke="#0c2238" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M-16.4-16.6q5 .6 8.6 3M16.4-16.6q-5 .6-8.6 3" fill="none" stroke="#dfeaf2" stroke-width="1.5" stroke-linecap="round"/></g>`;
    /* (la mer coupe la queue : un petit <svg> rectangulaire, qui coupe sans calque de masque) */
    const baleine=(x,y,e,ret,P)=>ailleurs(P,18,ret,x)+`<g transform="translate(${x} ${y}) scale(${e})"><svg x="-26" y="-36" width="52" height="36.6" overflow="hidden"><g transform="translate(26 36)"><g${an('mt-plonge',18,ret,'',aile(x-26,x+26))}><use href="#mt-queue"/></g></g></svg>
      <path d="M-11 1.6q5.5-4 11-1q5.5-3 11 1" fill="none" stroke="#f2ffff" stroke-width="2.2" stroke-linecap="round" opacity=".85"${an('mt-ecume',18,ret,'',aile(x-26,x+26))}/></g></g>`;
    s+=evt('baleine',18,baleine(336,2052,1,0,[-276,8,34,10,-206,2]),' cache')+evt('baleine-g',18,baleine(-520,2056,.9,0,[200,2,-140,-4,310,6]),' cache large')+evt('baleine-d',18,baleine(930,2054,.9,0,[-210,4,120,-2,-330,6]),' cache large');
    /* clin d'œil (18/12/2026) : une tortue verte nage sous l'eau du lagon, comme celles que
       soigne Kélonia à Saint-Leu ; vue de dessus, à demi effacée par l'eau */
    /* (Gwenael, 23/12 : trop grosse à côté de la barque) un mètre de long, elle passe plus près du bord */
    /* (contre-avis Codex) elle traverse tout le lagon tête en avant, au lieu d'aller et venir à reculons */
    s+=`<g transform="translate(${X0-40} 1926)"><g class="anim mt-traverse" style="animation-duration:150s;animation-delay:-58s"><g transform="rotate(-4) scale(.46)" opacity=".8">`+
      `<path d="M-9-5q-6-4-9-1q3 3 9 4ZM-9 5q-6 4-9 1q3-3 9-4ZM7-6q4-6 9-6q-1 5-6 8ZM7 6q4 6 9 6q-1-5-6-8Z" fill="#3f7a5a"/>`+
      `<ellipse cx="13" cy="0" rx="3.6" ry="2.8" fill="#4f8a62"/><ellipse rx="11" ry="8" fill="#6a5a34"/>`+
      `<path d="M-6-4l4 2l4-2l4 2M-6 4l4-2l4 2l4-2M-2-2v4M2-2v4" fill="none" stroke="#3a3018" stroke-width=".8"/></g></g></g>`;
    /* un paille-en-queue traverse le ciel du lagon */
    const paille=(y,dur,ret)=>`<g transform="translate(${X0-40} ${y})"><g class="anim mt-traverse" style="animation-duration:${dur}s;animation-delay:-${ret}s"><g transform="scale(.85)">${oiseauPaille(3.2,ret%3.2)}</g></g></g>`;
    s+=tangues+paille(1880,46,6)+paille(1790,61,34);
    return s;
  };
  const corps=zone('mafate',`<g data-ciel>${dessinCiel()+FIL}</g>`+dessinMafate())+zone('tunnels',dessinTunnels())+zone('marche',dessinMarche())+
    zone('soleils',dessinSoleils())+zone('volcan',dessinVolcan())+zone('foret',dessinForet())+
    zone('pitons',dessinPitons())+zone('canne',dessinCanne())+zone('lagon',dessinLagon());
  decorMonteeCache=defs.replace('@@DEFS@@',plusDefs)+`<g transform="translate(0 ${CIEL})">${corps}</g>`;
  return decorMonteeCache;
}
/* le sentier : une Catmull-Rom qui passe par chaque médaillon, coupée en morceaux
   (un par étape) pour peindre en or la partie déjà parcourue */
function morceauxSentier(){
  const P=[[250,CARTE.H+30]];   /* il descend jusqu'au médaillon sous-marin, posé juste sous la carte */
  CHEMIN.forEach((w,i)=>P.push([xMonde(i),yMonde(i)]));   /* le sentier s'arrête à Mafate : au-dessus, il n'y a plus que le ciel */
  const m=[];
  for(let k=0;k<P.length-1;k++){
    const p0=P[Math.max(0,k-1)],p1=P[k],p2=P[k+1],p3=P[Math.min(P.length-1,k+2)];
    const c1=[p1[0]+(p2[0]-p0[0])/5,p1[1]+(p2[1]-p0[1])/5], c2=[p2[0]-(p3[0]-p1[0])/5,p2[1]-(p3[1]-p1[1])/5];
    m.push(`M${p1[0]} ${p1[1]} C${c1[0].toFixed(0)} ${c1[1].toFixed(0)} ${c2[0].toFixed(0)} ${c2[1].toFixed(0)} ${p2[0]} ${p2[1]}`);
  }
  return m;   /* m[0] : la mer → le lagon ; m[i] : le monde i-1 → le monde i */
}
/* Le monde EN COURS : le dernier monde que la progression a ouvert (le mode classe ne
   compte pas : il ouvre tout sans rien changer au voyage de l'élève). */
function mondeEnCours(){
  let k=0;
  CHEMIN.forEach((w,i)=>{const p=portesDeMonde(w.id);if(i===0||p.some(monteeFaite))k=i;});
  return k;
}
/* Le paysage s'anime monde par monde (idée de Gwenael, 17/12/2026) : la zone d'un monde
   s'éveille quand l'élève y est ARRIVÉ (monde ouvert) — au bout du jeu, toute la carte
   bouge — et seulement tant qu'elle est À L'ÉCRAN (hors de vue, ses animations sont en
   pause : un téléphone ne repeint que ce qu'il montre). « Animations : non » coupe tout.
   Le paysage est lourd (des milliers de traits) : le navigateur ne l'analyse qu'UNE fois,
   puis on repose le même nœud à chaque retour sur la carte. */
let decorNoeud=null, veilleurZones=null, carteDue=false;
/* LES DÉTAILS DE PRÈS (Gwenael, 24/12/2026 : « un peu comme si on se rapprochait d'un vrai monde ») : tout ce qui porte la
   classe `dt` n'est dessiné que si l'on zoome (deux doigts ; Ctrl et + sur ordinateur). La variable --dt passe aussi dans les
   dessins reposés par <use>, là où une règle « .pres .dt » ne passerait pas. */
function vuDePres(){
  const v=window.visualViewport,z=v?v.scale:1;
  document.documentElement.classList.toggle('de-pres',z>=1.35||(matchMedia('(pointer:fine)').matches&&window.devicePixelRatio>=1.4));
}
vuDePres();addEventListener('resize',vuDePres);
if(window.visualViewport)visualViewport.addEventListener('resize',vuDePres);
/* le paysage se prépare pendant que le serveur répond */
function preparerDecor(){
  if(decorNoeud||!carteDue)return;
  const d=document.createElement('div');d.innerHTML=`<svg><g class="decor">${decorMontee()}</g></svg>`;
  decorNoeud=d.querySelector('.decor');
}
/* l'élève est connu (ou une carte bloque) : la carte des mondes, tout de suite au bon endroit */
function carteLibre(){
  if(carteDue){renderHome();cadrerCarte(false);}
  leverOuverture();
}
/* L'OUVERTURE (Gwenael, 23/12/2026 : « ça commence par sous l'eau, ça remonte, ça fait un écran bizarre pendant que ça
   charge ; tu mets le soleil ? ») : #ouverture couvre la page dès le premier affichage ; il ne se lève qu'une fois la
   carte dessinée ET placée. Filet sans JavaScript : soley.css le retire seul au bout de 25 s. */
function leverOuverture(){
  const v=document.getElementById('ouverture');
  if(!v||v.dataset.part||document.documentElement.classList.contains('suivi-attente'))return;
  v.dataset.part='1';
  let fait=false;
  const lever=()=>{if(fait)return;fait=true;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{v.classList.add('fini');setTimeout(()=>v.remove(),320);}));};
  if(document.readyState==='complete')lever();
  else{window.addEventListener('load',lever,{once:true});setTimeout(lever,1200);}
}
/* ===== LE HASARD DES DÉCORS (Gwenael, 23/12/2026 : « pas tout en même temps, des fois ça se
   déclenche ») : dans chaque monde visible, un tirage au sort lance UNE scène (`.evt`, voir `evt`
   dans decorMontee) à la fois, puis laisse un vrai moment de calme, de durée irrégulière (6 à 24 s, raccourci
   le 23/12 au soir : Gwenael ne voyait pas les scènes ; « pas les uns à la suite des autres »). Une seule scène à la fois sur tout l'écran. Jamais deux fois de suite
   la même s'il y en a d'autres. Rien ne tourne hors de l'écran, monde fermé ou onglet caché. */
const HASARD={etats:{},calme:0,
  /* secondes de repos d'une scène avant de pouvoir revenir (les autres : aucun) */
  repos:{grimpeurs:[45,110],parapente:[25,60],envol:[15,40],'coupe-a':[20,60],'coupe-b':[20,60],fenetres:[20,50],
    /* les scènes drôles restent des surprises */
    'nuage-tortue':[70,150],'nuage-baleine':[90,180],'nuage-margouillat':[90,180],'nuage-oiseau':[90,180],raid:[60,130],plongee:[50,120],bouee:[50,110],car:[40,90],poule:[60,140],frousse:[60,140],chapeau:[60,140],chien:[60,140],tangues:[50,120],paddle:[30,80],serviette:[20,60]},
  permis(){return typeof matchMedia==='function'&&!document.hidden&&animationsActives()&&!matchMedia('(prefers-reduced-motion:reduce)').matches;},
  entre([a,b]){return (a+Math.random()*(b-a))*1000;},
  demarrer(id,zone){
    this.arreter(id);
    if(zone.classList.contains('endormi'))return;
    const scenes={};
    zone.querySelectorAll('.evt').forEach(g=>{if(!g.classList.contains('inverse'))(scenes[g.dataset.e]=scenes[g.dataset.e]||[]).push(g);});
    /* ce qu'une scène cache pendant qu'elle se joue peut être dessiné dans le monde voisin */
    zone.parentNode.querySelectorAll('.evt.inverse').forEach(g=>{if(scenes[g.dataset.e])scenes[g.dataset.e].push(g);});
    if(!Object.keys(scenes).length)return;
    const e=this.etats[id]=Object.assign({pretes:{},vues:{}},this.etats[id],{scenes,joue:null,vu:false});
    e.minuterie=setTimeout(()=>this.tirer(id),this.entre([1,5]));
  },
  tirer(id){
    const e=this.etats[id];if(!e||!e.scenes)return;
    const plus=t=>{e.minuterie=setTimeout(()=>this.tirer(id),t);};
    if(!this.permis())return plus(4000);
    /* une seule scène sur tout l'écran, puis du calme partout ; un monde qui vient d'apparaître
       n'attend que la fin de la scène en cours */
    if(Object.values(this.etats).some(x=>x.joue)||(e.vu&&Date.now()<this.calme))return plus(this.entre([2,7]));
    e.vu=true;
    const tel=matchMedia('(max-width:640px)').matches,t=Date.now();
    let noms=Object.keys(e.scenes).filter(n=>!(e.pretes[n]>t)&&!(tel&&e.scenes[n][0].classList.contains('large')));
    if(noms.length>1)noms=noms.filter(n=>n!==e.derniere);
    if(!noms.length)return plus(this.entre([4,9]));
    const nom=noms[Math.floor(Math.random()*noms.length)],G=e.scenes[nom],suite=!!e.vues[nom];
    let d=+(tel&&G[0].dataset.dt||G[0].dataset.d);
    if(nom==='grimpeurs'&&suite)d=48;          /* ils n'arrivent des tunnels que la première fois */
    G.forEach(g=>{g.classList.toggle('suite',suite);g.classList.add('joue');
      /* la baleine : une de ses quatre places, au hasard (`mt-ailleurs` dure quatre plongeons) */
      g.querySelectorAll('.mt-ailleurs').forEach(q=>{q.style.animationDelay=-d*Math.floor(Math.random()*4)+'s';});});
    e.joue=nom;e.derniere=nom;e.vues[nom]=1;
    e.minuterie=setTimeout(()=>{this.finir(e);this.calme=Date.now()+this.entre([5,14]);plus(this.entre([6,24]));},d*1000-40);
  },
  finir(e){
    if(!e.joue)return;
    e.scenes[e.joue].forEach(g=>g.classList.remove('joue'));
    if(this.repos[e.joue])e.pretes[e.joue]=Date.now()+this.entre(this.repos[e.joue]);
    e.joue=null;
  },
  arreter(id){const e=this.etats[id];if(!e)return;clearTimeout(e.minuterie);if(e.scenes)this.finir(e);}
};
/* LES MONDES FERMÉS EN GRIS (Gwenael, 24/12/2026) : seul le décor du monde perd ses couleurs, sans voile ni filtre par-dessus
   (le voile du 17/12 ternissait jusqu'au ciel ; un filtre serait recalculé à chaque image). On change une fois les couleurs
   écrites dans le dessin, et on les rend quand le monde s'ouvre. Le ciel (`data-ciel`) garde les siennes, l'aube et la mer de nuages des Soleils aussi. */
const GRIS={zones:{},
  ton(c){
    const m=/^#([0-9a-f]{3}|[0-9a-f]{6})([0-9a-f]{2})?$/i.exec(c);if(!m)return c;
    const h=m[1].length===3?m[1].replace(/./g,'$&$&'):m[1],[a,b,d]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)),l=.3*a+.59*b+.11*d;
    return '#'+[a,b,d].map((v,i)=>Math.round(l+(v-l)*.1+[-3,0,6][i]).toString(16)).map(v=>v.length>2?(v[0]==='-'?'00':'ff'):v.padStart(2,'0')).join('')+(m[2]||'');
  },
  /* un dégradé, un motif ou une forme partagés : la copie grise, faite une seule fois */
  copie(id){
    const g=id+'-gris';if(this.faites.has(id))return g;
    const o=this.racine.querySelector('#'+CSS.escape(id));if(!o)return id;
    this.faites.add(id);
    const c=o.cloneNode(true);c.id=g;this.relever(c).forEach(([e,a,,v])=>e.setAttribute(a,v));o.after(c);
    return g;
  },
  /* tout ce qui porte une couleur dans ce dessin : [élément, attribut, couleur, gris] */
  relever(z){
    const R=[],voir=e=>{
      for(const a of ['fill','stroke','stop-color','href']){
        const c=e.getAttribute(a);if(!c||c==='none')continue;
        const u=a==='href'?/^#(.+)$/.exec(c):/^url\(#(.+)\)$/.exec(c);
        const v=u?(a==='href'?'#'+this.copie(u[1]):`url(#${this.copie(u[1])})`):a==='href'?c:this.ton(c);
        if(v!==c)R.push([e,a,c,v]);
      }};
    voir(z);
    z.querySelectorAll('*').forEach(e=>{if(!e.closest('[data-ciel]'))voir(e);});
    return R;
  },
  mettre(z,oui){
    const id=z.dataset.z;if(!!z.dataset.gris===oui)return;
    if(!this.racine){this.racine=z.closest('.decor');this.faites=new Set();}
    (this.zones[id]=this.zones[id]||this.relever(z)).forEach(([e,a,c,g])=>e.setAttribute(a,oui?g:c));
    if(oui)z.dataset.gris='1';else delete z.dataset.gris;
  }};
function eveillerZones(ouverts){
  const place=document.querySelector('#wlist .mdecor .decor');
  if(!place)return;
  if(decorNoeud)place.replaceWith(decorNoeud);else decorNoeud=place;
  const zones={};
  decorNoeud.querySelectorAll('.zone').forEach(z=>{zones[z.dataset.z]=z;});
  WORLDS.forEach((w,i)=>{if(zones[w.id]){zones[w.id].classList.toggle('endormi',!ouverts[i]);GRIS.mettre(zones[w.id],!ouverts[i]);}});
  decorNoeud.classList.toggle('usine-allumee',monteeFaite('usine'));   /* la machine remarche : les fenêtres s'allument */
  if(veilleurZones)veilleurZones.disconnect();
  Object.keys(HASARD.etats).forEach(id=>HASARD.arreter(id));
  if(!('IntersectionObserver' in window)){Object.values(zones).forEach(z=>z.classList.remove('hors-vue'));return;}
  Object.values(zones).forEach(z=>z.classList.add('hors-vue'));
  veilleurZones=new IntersectionObserver(vues=>vues.forEach(v=>{
    const z=zones[v.target.dataset.z];
    if(!z)return;
    const vue=v.isIntersecting,change=z.classList.contains('hors-vue')===vue;
    z.classList.toggle('hors-vue',!vue);
    if(change){if(vue)HASARD.demarrer(v.target.dataset.z,z);else HASARD.arreter(v.target.dataset.z);}
  }),{rootMargin:'40px 0px'});
  document.querySelectorAll('#wlist .vigie').forEach(v=>veilleurZones.observe(v));
}
/* LES NIVEAUX DES ÉLÈVES ATTENDENT LE MONDE 2 (Gwenael, 25/12/2026 : une nouvelle joueuse « se demandait s'il
   fallait qu'elle clique sur le niveau des élèves »). Tant que le lagon n'est pas réussi, le sous-marin du bas est
   fermé comme un monde, celui du haut n'est pas là, et l'or du sentier part du lagon. */
/* un monde peut avoir DEUX portes depuis le chemin de l'école : on les annonce
   toutes, séparées par « ou » — sinon l'élève qui a suivi les écoles ne
   comprendrait pas pourquoi la porte s'ouvre */
const conditionDe=wid=>portesDeMonde(wid).map(pid=>{
  const pw=WORLDS.find(w=>w.id===pid), s=seuilDe(pid), nb=decouvertesMonde(pid).length;
  return `Réussis ${s} niveaux de « ${pw.label} » (${reussisMonde(pid)}/${s})`+
    (nb?`, dont ses ${nb} découvertes (${decouvertesReussies(pid)}/${nb})`:'');
}).join(' — ou ');
const eauxOuvertes=()=>mondeDeverrouille('canne');
/* un monde fermé ne montre que son nom ; ce qu'il faut réussir s'ouvre quand on le touche, un seul à la fois, et se referme
   au toucher suivant (Gwenael, 24/12/2026 : « c'est trop lourd, ça cache tout le décor ») */
function montrerCondition(bt){
  document.querySelectorAll('.wrow.locked,#plonger.locked').forEach(b=>{
    const oui=b===bt&&!b.classList.contains('montre');b.classList.toggle('montre',oui);b.setAttribute('aria-expanded',String(oui));});
  if(!bt)return;
  /* #plonger est centré par un transform : c'est son médaillon qui tremble */
  const t=bt.id==='plonger'?bt.querySelector('.medaille'):bt;
  t.classList.remove('shake');void t.offsetWidth;if(bt.classList.contains('montre'))t.classList.add('shake');
}
/* il est déjà entré dans un monde depuis qu'il a ouvert le jeu (main-guide.js : mainDeLaCarte) */
let mondeVisite=false;
function renderHome(){
  const totF=LV.reduce((a,l)=>a+l.fruits.length,0);
  const gotF=LV.reduce((a,l,i)=>a+(save.fruits[lvId(i)]||0),0);
  const nd=LV.map((l,i)=>i).filter(i=>save.done[lvId(i)]).length;
  const totE=LV.reduce((a,l,i)=>a+etoiles(i),0);
  /* L'atelier des élèves s'ouvre quand le lagon est réussi (même seuil que le
     monde 2), ou en mode classe (décision de Gwenael, 18/12/2026). */
  const creer=document.getElementById('homecreer');
  const mondesReussis=()=>WORLDS.map(w=>w.id).filter(monteeFaite);
  if(creer){creer.hidden=!(modeClasse||monteeFaite('lagon'));creer.href='soley-atelier-eleve.html'+(modeClasse?'?classe':'');
    const tard=document.getElementById('creerplustard');if(tard)tard.hidden=!creer.hidden;}
  if(typeof NiveauxEleves==='object')NiveauxEleves.maj(SUIVI,mondesReussis());
  document.getElementById('hometot').innerHTML=
    `<span><b class="nb">${cocheIco(15)} ${nd}/${LV.length}</b> <i class="mot mot-n">niveaux</i></span><span><b class="nb">${soleilIco(true,15)} ${totE}/${LV.length*3}</b> <i class="mot">petits soleils</i></span><span><b class="nb">${fruitMini('letchi')} ${gotF}/${totF}</b> <i class="mot">fruits péi</i></span>`+
    /* Gwenael (23/12/2026) : de n'importe où sur la carte, droit au monde sous-marin */
    /* (les ateliers chargent ui.js sans le monde sous-marin) */
    (typeof SousMarin==='object'?`<button id="hometotsub" type="button" aria-label="Les niveaux des élèves, sous l’eau" title="Les niveaux des élèves"${eauxOuvertes()?'':' hidden'}>${SousMarin.petit}</button>`+
    /* sans code, la flèche ramène aux jeux du site ; sous un code, celle de Mon espace prend sa place (soley.css) */
    `<a id="retour-site" href="/outils/index.html?domain=jeux-recherches&amp;notion=strategie" aria-label="Retour aux jeux de maths&amp;go" title="Retour aux jeux"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M19 12H5M11 18l-6-6 6-6"/></svg></a>`:'');
  if(SUIVI)SUIVI.majAccueil(); /* l'élève à code : sa ligne de suivi et la flèche reviennent dans la pastille */
  /* sous un code, tant que le serveur n'a pas dit où en est l'élève, la carte serait dessinée pour rien :
     jusqu'à trois fois, 0,4 s chaque fois sur un petit téléphone (23/12/2026). `carteLibre` la dessine. */
  if(document.documentElement.classList.contains('suivi-attente')){carteDue=true;return;}
  carteDue=false;
  const icons=ICONES_MONDES;
  const cadenas=`<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="4.5" y="11" width="15" height="10" rx="2.6" fill="currentColor"/></svg>`;
  const enCours=mondeEnCours();
  const ouverts=WORLDS.map(w=>mondeDeverrouille(w.id));
  const pc=v=>(100*v).toFixed(3)+'%';
  /* sentier : or jusqu'au monde en cours, pointillé pâle au-delà */
  const m=morceauxSentier();
  const fait=m.slice(eauxOuvertes()?0:1,enCours+1).join(' '), reste=[...(eauxOuvertes()?[]:[m[0]]),...m.slice(enCours+1)].join(' ');
  let sentier=`<path d="${m.join(' ')}" fill="none" stroke="#2a1a1466" stroke-width="22" stroke-linecap="round"/>
    <path d="${m.join(' ')}" fill="none" stroke="#e2c98f" stroke-width="12" stroke-linecap="round" opacity=".5"/>
    <path d="${reste}" fill="none" stroke="#fff6e0" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="1 13" opacity=".85"/>
    <path d="${fait}" fill="none" stroke="#ffc94d" stroke-width="18" stroke-linecap="round" opacity=".3"${' class="anim mt-halo" style="animation-duration:3.4s"'}/>
    <path d="${fait}" fill="none" stroke="#ffc94d" stroke-width="8" stroke-linecap="round"/>
    <path d="${fait}" fill="none" stroke="#fff3c4" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 15"/>`;
  /* Gwenael (23/12/2026) : plus de voile gris sur les mondes fermés (« même le ciel est dans le
     brouillard ») : le médaillon gris, le cadenas et la condition suffisent. */
  const etapes=WORLDS.map((w,wi)=>{
    const idxs=LV.map((l,i)=>i).filter(i=>LV[i].w===w.id);
    const nd2=idxs.filter(i=>save.done[lvId(i)]).length;
    const e2=idxs.reduce((a,i)=>a+etoiles(i),0);
    const ouvert=ouverts[wi];
    const condTexte=ouvert?'':conditionDe(w.id);
    /* anneau de progression autour du médaillon (fraction des niveaux réussis) */
    const R=41, C=2*Math.PI*R, f=idxs.length?nd2/idxs.length:0;
    /* monde ouvert : ce qui reste à réussir est gris CLAIR, cerné de brun (Gwenael, 24/12/2026 : l'ancien doré foncé passait pour une ombre) */
    const cercle=(t,l,plus='')=>`<circle cx="46" cy="46" r="${R}" fill="none" stroke="${t}" stroke-width="${l}"${plus}/>`;
    const anneau=`<svg class="manneau" viewBox="0 0 92 92" aria-hidden="true">${ouvert?cercle('#7a4a1a',7)+cercle('#e3e6ec',5):cercle('#00000055',5)}${ouvert&&f>0?cercle('#ffb61f',5,`${f<1?' stroke-linecap="round"':''} stroke-dasharray="${(C*f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 46 46)"`):''}</svg>`;
    const cote=w.aCote?'a-cote':wi%2?'cote-d':'cote-g', lieu=placeMonde(w,wi);
    const etat=[cote,w.id==='volcan'?'sous':'',ouvert?'ouvert':'ferme',wi===enCours?'encours':'',nd2===idxs.length?'fini':''].join(' ');
    const label=ouvert
      ?`${w.label}, ${w.pal} : ${nd2} niveau${nd2>1?'x':''} réussi${nd2>1?'s':''} sur ${idxs.length}, ${e2} petit${e2>1?'s':''} soleil${e2>1?'s':''} sur ${idxs.length*3}`
      :`${w.label}, fermé. ${condTexte}`;
    return `<div class="etape ${etat}" style="top:${pc(lieu.y/CARTE.H)};--x:${pc(lieu.x/CARTE.L)}">
      <button type="button" class="wrow ${ouvert?'':'locked'}" data-w="${w.id}" ${ouvert?'':'aria-expanded="false"'} aria-label="${label.replace(/"/g,'&quot;')}">
        <span class="medaille" style="--teinte:${TEINTES[w.id]||'#fff3c4'}">${anneau}<span class="mdisque"><svg class="wico" width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">${icons[w.id]||''}</svg></span>${ouvert?'':`<span class="mcadenas">${cadenas}</span>`}</span>
        <span class="plaque">
          <span class="wname">${w.label}</span>
          ${ouvert
            ?`<span class="wmeta"><span class="wcount">${cocheIco(13)} ${nd2}/${idxs.length}</span><span class="wsol">${soleilIco(true,13)} ${e2}/${idxs.length*3}</span><span class="pal">${w.pal}</span></span>`
            :`<span class="wcond">${cadenas} <span>${condTexte.replace(' — ou ',' <span class="ou">ou</span> ')}</span></span>`}
        </span>
      </button>
    </div>`;
  }).join('');
  /* une vigie invisible par monde, haute comme sa zone du paysage : c'est elle que l'on
     guette pour savoir si la zone est à l'écran (voir `eveillerZones`) */
  const vigies=CHEMIN.map((w,wi)=>{
    const haut=wi===CHEMIN.length-1?0:yMonde(wi)-140, bas=wi===0?CARTE.H:yMonde(wi)+140;
    return `<i class="vigie" data-z="${w.id}" style="top:${pc(haut/CARTE.H)};height:${pc((bas-haut)/CARTE.H)}"></i>`;
  }).join('');
  const joueur=`<div class="joueur" style="top:${pc(yMonde(enCours)/CARTE.H)};left:${pc(xMonde(enCours)/CARTE.L)}" aria-hidden="true"><svg class="anim mt-saut" width="42" height="42" viewBox="0 0 100 100"><g stroke="#ffc94d" stroke-width="8" stroke-linecap="round"><line x1="50" y1="4" x2="50" y2="17"/><line x1="4" y1="52" x2="17" y2="52"/><line x1="83" y1="52" x2="96" y2="52"/><line x1="18" y1="20" x2="27" y2="29"/><line x1="82" y1="20" x2="73" y2="29"/><line x1="50" y1="91" x2="50" y2="104"/><line x1="18" y1="86" x2="27" y2="77"/><line x1="82" y1="86" x2="73" y2="77"/></g><circle cx="50" cy="54" r="28" fill="#ffc94d" stroke="#c9771f" stroke-width="3.5"/><circle cx="41" cy="50" r="4.2" fill="#7a4a12"/><circle cx="59" cy="50" r="4.2" fill="#7a4a12"/><path d="M40 62 Q50 71 60 62" fill="none" stroke="#7a4a12" stroke-width="4.5" stroke-linecap="round"/></svg></div>`;
  document.getElementById('wlist').innerHTML=
    (modeClasse?'<div class="classebadge">Mode classe : tous les mondes sont ouverts.</div>':'')+
    `<div class="montee" style="--carte-h:${CARTE.H}">
      <svg class="mdecor" viewBox="-800 0 2000 ${CARTE.H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><g class="decor">${decorNoeud?'':decorMontee()}</g>${sentier}</svg>
      ${etapes}${vigies}${joueur}
    </div>`;
  eveillerZones(ouverts);
  if(typeof mainDeLaCarte==='function')mainDeLaCarte();   /* absente des ateliers */
  if(typeof SousMarin==='object')SousMarin.fermer(eauxOuvertes()?'':conditionDe('canne'),cadenas);
  document.getElementById('wlist').onclick=ev=>{if(!ev.target.closest('.wrow'))montrerCondition(null);};
  document.querySelectorAll('.wrow').forEach(bt=>bt.addEventListener('click',()=>{
    if(bt.classList.contains('locked')){montrerCondition(bt);return;}
    mondeVisite=true;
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
/* Relecture Codex n°3 (A15, 18/12/2026) : rien ne s'ouvre tant qu'une carte BLOQUE le jeu (#suivi-ferme :
   entrée refusée, code détaché, Solèy fermé, suivi manquant) ou que la page attend l'élève
   (« Chargement… », html.suivi-attente). Le visiteur n'a jamais ni l'une ni l'autre. */
/* Relecture Codex n°5 (point 1) : et pendant « C'est toujours toi ? » (#suivi-garde visible) — Échap
   dans le champ du code passait au cours suivant, noté vu sans avoir été lu. */
function jeuBloque(){
  const garde=document.getElementById('suivi-garde');
  return Boolean(document.getElementById('suivi-ferme'))||document.documentElement.classList.contains('suivi-attente')
    ||Boolean(garde&&!garde.hidden);
}
/* Le niveau apporte-t-il un cours, vu ou pas ? */
const apporteCours=i=>[LV[i].dec,LV[i].cours,LV[i].intro,LV[i].coursFruits,...(LV[i].coursSiAbsent||[])].some(id=>id&&COURS[id]);
function openWorld(wid){
  if(jeuBloque())return;
  if(!mondeDeverrouille(wid)){renderHome();show('home');return;}
  curWorld=wid;
  const w=WORLDS.find(x=>x.id===wid);
  document.getElementById('lvwname').textContent=`${w.label} · ${w.pal}`;
  document.getElementById('lvwblurb').textContent=w.blurb;
  /* les soleils s'expliquent à la victoire (nomsSoleils) : ici, seulement les livres des cours */
  const legende=document.getElementById('stlegende'),livres=idxMonde(wid).some(apporteCours);
  legende.innerHTML=livres?`<span>${coursIco(false,20)} cours à découvrir <i></i>${coursIco(true,20)} à relire</span>`:'';
  legende.style.display=livres?'':'none';
  const idxs=LV.map((l,i)=>i).filter(i=>LV[i].w===wid);
  const ftype=FRW[wid];
  /* Dès qu'un « Revoir le cours » existe dans le monde, l'espace du bouton est
     réservé sous TOUTES les cartes : toutes les cases gardent la même taille
     (retour de Gwenael, 14/08). */
  /* LOT D : `intro` compte aussi — une explication d'entrée se relit depuis la carte */
  /* LOT CUEILLETTE (18/08) : `coursFruits` aussi, mais seulement une fois MÉRITÉ
     (save.cours) — le bouton « Revoir » ne doit pas offrir un cours que les deux
     goyaviers n'ont pas encore payé. Le mode classe, lui, ouvre tout.
     MÉRITÉ = vu, OU niveau réussi avec tous ses fruits (audit Codex G11, 18/12) : un
     élève qui quitte la cinématique, ou recharge la page, garde son bouton « Revoir ». */
  const cueilli=i=>LV[i].coursFruits&&(save.cours[LV[i].coursFruits]||modeClasse
    ||(save.done[lvId(i)]&&LV[i].fruits.length&&(save.fruits[lvId(i)]||0)>=LV[i].fruits.length));
  /* RATTRAPAGE (18/12/2026) : les cours de `coursSiAbsent` DÉJÀ VUS se relisent aussi
     depuis la carte du niveau qui les a montrés — tous, l'un après l'autre, et sans
     attendre la réussite (on les a lus à l'arrivée) : l'élève qui a contourné la canne
     n'a pas d'autre carte où les retrouver. Le mode classe ouvre tout. */
  const coursRattrapes=i=>(LV[i].coursSiAbsent||[]).filter(id=>COURS[id]&&(save.cours[id]||modeClasse));
  /* la liste des cours que le bouton « Revoir » d'une carte rejoue, dans l'ordre */
  const coursDeCarte=i=>{
    const idc=LV[i].dec||LV[i].cours||LV[i].intro||(cueilli(i)?LV[i].coursFruits:null);
    /* une explication d'entrée est lue dès l'arrivée : elle se relit sans attendre la réussite */
    const l=idc&&(save.done[lvId(i)]||modeClasse||(idc===LV[i].intro&&save.cours[idc]))?[idc]:[];
    coursRattrapes(i).forEach(id=>{if(!l.includes(id))l.push(id);});
    return l;
  };
  /* les niveaux défis ferment la grille, sous leur propre titre ; les autres gardent
     leur numéro dans l'ordre du monde */
  const ordinaires=idxs.filter(i=>!LV[i].defi), defis=idxs.filter(i=>LV[i].defi);
  /* PAR OÙ COMMENCER (Gwenael, 25/12/2026 : une nouvelle joueuse, entrée dans le lagon, « savait pas sur quoi cliquer ») :
     le premier niveau pas encore réussi est allumé, comme le monde en cours sur la carte. Tant qu'aucun niveau du jeu
     n'est réussi, la petite main du niveau 1 le montre aussi. */
  const ici=modeClasse?undefined:ordinaires.find(i=>!save.done[lvId(i)]);
  const main=ici!==undefined&&!LV.some((l,i)=>save.done[lvId(i)])&&typeof mainGuideSVG==='function';
  const carte=(gi,li)=>{
    const done=save.done[lvId(gi)];
    const e=etoiles(gi);
    const nf=LV[gi].fruits.length, gf=save.fruits[lvId(gi)]||0;
    const lc=coursDeCarte(gi);
    /* LE LIVRE (24/12/2026) : tout niveau qui apporte un cours le montre dès le départ,
       vide ; il devient plein, et se touche, quand le cours peut se relire. Vide, il
       laisse passer le toucher : c'est la carte qui s'ouvre. */
    return `<div class="lvcell">
      <button class="lvcard ${done?'done':''}${gi===ici?'ici':''}" data-i="${gi}">
        ${apporteCours(gi)&&!lc.length?`<span class="lvlivre" role="img" aria-label="Cours à découvrir">${coursIco(false)}</span>`:''}
        ${LV[gi].defi||MARQUES_DEFI.has(lvId(gi))?'<span class="lvdefi">Défi</span>':''}
        <div class="num">${numeroDansMonde(gi)}</div>
        <div class="lvinfo"><div class="lvnom">${LV[gi].name.replace(/ ([?!])/g,'\u00a0$1')}</div>
        <div class="st">${soleilRang(e,3,17)}${nf?`<span class="stf">${fruitMini(ftype)}${gf}/${nf}</span>`:''}</div></div>
      </button>
      ${main&&gi===ici?`<div class="lvmain" aria-hidden="true">${mainGuideSVG()}</div>`:''}
      ${lc.length?`<div class="lvpied"><button class="lvcours" data-cours="${lc.join(' ')}" data-niveau="${gi}" type="button" aria-label="Revoir le cours du niveau ${numeroDansMonde(gi)}, ${LV[gi].name}" title="Revoir le cours">${coursIco(true)}</button></div>`:''}
    </div>`;
  };
  document.getElementById('lvgrid').innerHTML=ordinaires.map(carte).join('');
  let bloc=document.getElementById('lvdefis');
  if(!bloc){bloc=document.createElement('div');bloc.id='lvdefis';document.getElementById('lvgrid').after(bloc);}
  bloc.innerHTML=defis.length?`<div class="lvdefititre">Défis</div>
    <div class="lvgrille">${defis.map(carte).join('')}</div>`:'';
  document.querySelectorAll('.lvcard').forEach(bt=>bt.addEventListener('click',()=>openLevel(+bt.dataset.i)));
  document.querySelectorAll('.lvcours').forEach(bt=>bt.addEventListener('click',
    ()=>{const [c,...suite]=bt.dataset.cours.split(' ');
      /* lu par « Revoir » = vu : il ne se remontrera pas tout seul à la victoire suivante ; sous
         un code, il est noté au suivi (voirCours, relecture Codex n°1, point 12) */
      voirCours(c);
      montrerCours(c,false,LV.some(l=>l.intro===c));
      coursSuite=suite.map(id=>({id,relu:true}));}));
  show('lvscreen');
}
/* L'ÉTIQUETTE « DÉFI » DU LAGON ET DE LA CANNE (23/12/2026, Gwenael : « mets les défis
   partout »). Ces deux mondes sont gelés : l'étiquette prévient que le niveau est dur, et
   ne change RIEN d'autre — ni l'ordre, ni l'indice, ni le seuil (ce serait `defi:true`). */
const MARQUES_DEFI=new Set(["lagon:Le tiers de la moitié","canne:La croisée des rayons",
  "canne:Le tour du champ","canne:La chambre close","canne:Les deux chemins du sixième"]);
/* LE TRAVAIL SUR UN NIVEAU (23/12/2026, demande de Gwenael : savoir si les niveaux sont trop
   durs ou mal placés) : les pièces posées et le temps de JEU, page visible. Deux gestes
   séparés de plus de 2 minutes ne comptent que 2 minutes : une tablette oubliée sur la table
   ne joue pas. Sans code d'élève, suiviNoter ne note rien ; rien n'est affiché à l'élève.
   Un niveau réussi se compte encore tant qu'il lui manque des fruits (24/12/2026) : parcours.js
   range cette suite à part. `attend` : l'écran de victoire est ouvert, le temps repart à
   « Rester » ou à la pièce suivante. */
const PAUSE_MAX=120;
let travail={i:null,essais:0,ms:0,vu:0};
function compterTemps(){
  if(travail.i===null||travail.attend)return;
  const t=performance.now();
  if(travail.vu&&!document.hidden)travail.ms+=Math.min(PAUSE_MAX*1000,t-travail.vu);
  travail.vu=t;
}
function compterEssai(){if(travail.i!==null){repartir();travail.essais++;}}
function repartir(){if(travail.attend){travail.attend=false;travail.vu=performance.now();}}
function resteDesFruits(i){return !save.done[lvId(i)]||(save.fruits[lvId(i)]||0)<LV[i].fruits.length;}
function attendreLaSuite(i){   /* il vient de gagner */
  travail={i:resteDesFruits(i)?i:null,essais:0,ms:0,vu:0,attend:true};
}
function rangerTravail(fini){
  if(travail.i===null)return;
  compterTemps();
  const secondes=Math.floor(travail.ms/1000);
  if(travail.essais||secondes)suiviNoter('travail',lvId(travail.i),{essais:travail.essais,secondes});
  travail.essais=0;travail.ms-=secondes*1000;
  if(fini)travail.i=null;
}
function commencerTravail(i){
  rangerTravail(true);
  travail={i:resteDesFruits(i)?i:null,essais:0,ms:0,vu:performance.now()};
}
['pointerdown','keydown'].forEach(e=>document.addEventListener(e,compterTemps,true));
/* en capture : le travail est noté AVANT que le suivi n'envoie en quittant la page */
window.addEventListener('pagehide',()=>rangerTravail(false),true);
document.addEventListener('visibilitychange',()=>{
  if(travail.i===null||travail.attend)return;
  if(document.hidden){   /* la page vient d'être cachée : ce qui précède était du jeu */
    travail.ms+=travail.vu?Math.min(PAUSE_MAX*1000,performance.now()-travail.vu):0;
    travail.vu=0;rangerTravail(false);travail.vu=0;
  }else travail.vu=performance.now();
},true);
function openLevel(i){
  if(jeuBloque())return;
  clearCeleb();
  if(tirage)finTirage();   /* un glisser en cours ne survit pas au changement de niveau (contre-avis Codex) */
  VIRGULE=!!LV[i].virgule;cur=i;state.placed={};state.sel=null;overlayShown=false;hintShown=false;signesVus=null;
  suiviNoter('ouverture',lvId(i));
  commencerTravail(i);
  document.getElementById('boardbox').classList.remove('shake');   /* niveau quitté en pleine secousse */
  document.getElementById('winov').classList.remove('show');
  document.getElementById('hintov').classList.remove('show');
  document.getElementById('coursov').classList.remove('show');
  /* un défi se joue sans aide (décision du 14/08) */
  document.getElementById('hintbtn').style.display=(!LV[i].defi&&(LV[i].hint||CALC[LV[i].name]))?'':'none';
  const w=WORLDS.find(x=>x.id===LV[i].w)||univers(LV[i].w);
  const local=numeroDansMonde(i);
  document.getElementById('play').style.setProperty('--board-ratio',`${LV[i].cols} / ${LV[i].rows}`);
  document.getElementById('pname').innerHTML=`${LV[i].name}<small>${w.label} · niveau ${local}</small>`;
  /* la consigne est la PREMIÈRE fraction que l'élève lit : même écriture étagée
     que les maisons, les rayons et les cours (14/08) */
  document.getElementById('introline').innerHTML=texteMath(LV[i].sub);
  /* aucune phrase sur les soleils pendant le jeu : le compteur de fruits suffit */
  document.getElementById('defiline').style.display='none';
  majAstuceRotation();
  show('play');
  redraw();
  relayout();
  /* la boîte se mesure UNE fois l'écran de ce niveau entièrement posé (plateau, état,
     astuce) : une mesure prise plus tôt voyait encore l'état du niveau précédent
     (contre-avis Codex 18/12 : Mafate 3 à 54 px après Mafate 2, 72 px par lien direct) */
  boiteFigee=null;tailleBoite();
  /* EXPLICATION D'ENTRÉE (lot D, 16/08). Demande de Gwenael sur les portes orientées :
     « ce ne serait pas vraiment un cours, ce serait une explication au début ». Un
     point de cours s'ouvre APRÈS la victoire — trop tard pour une règle de plateau,
     que l'élève doit connaître avant de poser sa première pièce. `intro:'<id>'`
     ouvre le même panneau à l'ARRIVÉE sur le niveau, une seule fois par élève.
     Mémorisé dans `save.cours`, le même registre que les points de cours : celui qui
     l'a déjà lue ne la revoit pas, et le bouton « Revoir » du monde la retrouve. */
  /* RATTRAPAGE (socle pédagogique, 18/12/2026) : `coursSiAbsent:['neuvieme',…]` sur un
     niveau qui SE SERT d'une part enseignée dans un monde que le chemin de l'école
     contourne (la canne). Même panneau et même registre que `intro` : à l'arrivée,
     seulement les cours jamais vus, l'un après l'autre (file de montrerCours). */
  /* Chaque cours n'est noté vu qu'au moment où SON panneau s'affiche (contre-avis
     Codex, 18/12) : une page rechargée au milieu de la file ne perd pas le suivant. */
  coursSuite=[LV[i].intro,...(LV[i].coursSiAbsent||[])]
    .filter((id,k,t)=>id&&COURS[id]&&t.indexOf(id)===k).map(id=>({id,relu:false}));
  coursSuivant();  /* la petite main du niveau 1 (main-guide.js) : elle se lance, ou s'en va */
  if(typeof lancerMainGuide==='function')lancerMainGuide(i);
}
function renderToolbox(){
  const L=LV[cur],tb=document.getElementById('toolbox');
  const usedIdx=new Set(Object.values(state.placed).map(p=>p.ti));
  tb.innerHTML=L.tools.map((d,i)=>
    `<button type="button" class="chip ${usedIdx.has(i)?'used':''} ${state.sel===i?'sel':''}" data-i="${i}" aria-pressed="${state.sel===i}"${usedIdx.has(i)?' disabled':''}>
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
  const paysage=window.innerWidth>window.innerHeight;
  /* Une fois que l'élève a tourné son téléphone pendant une partie, ou fermé
     l'astuce d'un toucher sur ✕, elle ne revient plus (Gwenael, 18/12/2026 : « ça
     reste toujours affiché, il faudrait pouvoir le cacher »). */
  if(telephone&&paysage)astuceVue();
  const utile=telephone&&LV[cur].cols>=10&&!paysage&&!astuceDejaVue();
  if(!rh.querySelector('button')){
    rh.innerHTML='<span></span><button type="button" aria-label="Fermer l’astuce">✕</button>';
    rh.querySelector('button').addEventListener('click',()=>{
      astuceVue();majAstuceRotation();tailleBoite();
      /* le focus ne retombe pas sur la page : il va à la première pièce libre */
      const p=document.querySelector('#toolbox .chip:not([disabled])');if(p)p.focus();
    });
  }
  rh.querySelector('span').textContent=iphone
    ?'Tourne ton téléphone, puis masque la barre d’outils Safari pour agrandir le plateau.'
    :'Tourne ton téléphone pour agrandir le plateau.';
  rh.style.display=utile?'block':'none';
}
const CLE_ASTUCE='soley-astuce-rotation';
let astuceMem=false;
function astuceDejaVue(){
  if(astuceMem)return true;
  try{return localStorage.getItem(CLE_ASTUCE)==='vu';}catch(e){return false;}
}
function astuceVue(){
  astuceMem=true;
  try{localStorage.setItem(CLE_ASTUCE,'vu');}catch(e){}
}
/* Taille des pièces de la boîte : la plus grande qui laisse toute la boîte visible
   sans défilement (paysage : la colonne de droite ; portrait : l'écran sous le
   plateau). Entre 58 px (l'ancienne taille, plancher) et 104 px. */
/* place réservée sous la boîte pour la ligne d'état (une ligne et demie de 13 px × 1,5,
   marges comprises). La boîte étant figée, un message plus long ne la fait plus
   rétrécir : au pire, l'écran défile de quelques pixels. */
const RESERVE_ETAT=36;
let boiteFigee=null;
function tailleBoite(){
  const tb=document.getElementById('toolbox');
  const play=document.getElementById('play');
  if(!tb||!play.classList.contains('active'))return;
  const n=tb.children.length;if(!n)return;
  const mesurer=()=>{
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
        autres+=el.id==='status'?Math.max(RESERVE_ETAT,el.offsetHeight):el.offsetHeight;nb++;
      }
      H=pr.clientHeight-px(prc.paddingTop)-px(prc.paddingBottom)-autres-nb*(px(prc.rowGap||prc.gap)||8)
        -px(css.paddingTop)-px(css.paddingBottom);
    }else{
      /* portrait : la place réellement libre sous le plateau, moins la VRAIE hauteur
         de la ligne d'état (une ligne par case), et jusqu'à TROIS rangées de grandes
         pièces (18/12/2026, Gwenael : « avant, les boutons étaient beaucoup plus gros ;
         l'écran de jeu, le plus grand, le plus agréable possible »). En portrait le
         plateau est limité par la largeur : des pièces plus petites ne l'agrandiraient
         pas, elles laissaient seulement du vide en bas de l'écran. */
      const haut=tb.getBoundingClientRect().top+window.scrollY;
      const st=document.getElementById('status');
      H=Math.min(window.innerHeight-haut-px(css.paddingTop)-px(css.paddingBottom)-Math.max(RESERVE_ETAT,st?st.offsetHeight:0)-16,
        3*116*1.12+2*gap);
    }
    /* plancher : 58 px (l'ancienne taille) tant que ça tient, jusqu'à 46 px sinon */
    /* juste milieu en portrait (Gwenael, 18/12/2026 : « c'est bien que les boutons soient
       gros, on comprend ce qu'il y a dedans… mais il faut un juste milieu ») : 80 px au
       plus, quatre pièces par rangée sur un iPhone, au lieu de trois pièces de 104 px. */
    const tmax=land?104:window.innerWidth>=700?116:80;   /* tablette debout : la place est là */
    for(let t=tmax;t>=46;t-=2){
      /* -1 : à largeur pile égale, l'arrondi des pixels renvoyait la dernière pièce à la ligne */
      const cols=Math.floor((W-1+gap)/(t+gap));if(cols<1)continue;
      const rows=Math.ceil(n/cols);
      if(!land&&rows>3)continue;   /* portrait : trois rangées au plus (contre-avis Codex, 18/12) */
      if(rows*t*1.12+(rows-1)*gap<=H)return t;
    }
    return 0;   /* même à 46 px, tout ne tient pas */
  };
  /* La boîte garde sa taille pendant toute la partie (revue Codex 18/12 : sur Mafate 5
     les boutons passaient de 46 à 70 px au fil des poses, quand la ligne d'état
     changeait de hauteur, et la 6e pièce sautait d'un bout à l'autre de la boîte).
     La taille est FIGÉE à l'ouverture du niveau (openLevel), avec une place réservée
     de deux lignes pour l'état ; elle n'est recalculée que si l'écran change : taille,
     plein écran, astuce de rotation affichée ou fermée. */
  const rh=document.getElementById('rotatehint');
  const cle=[cur,n,window.innerWidth+'x'+window.innerHeight,tb.clientWidth,
    document.body.classList.contains('immersive'),rh&&rh.style.display].join('|');
  if(!boiteFigee||boiteFigee.cle!==cle){
    /* niveau chargé (25/12/2026) : si même les plus petites pièces ne tiennent pas (téléphone),
       ou seulement petites (tablette), l'écran se resserre autour d'elles (`serre`, soley.css) et on mesure de nouveau */
    play.classList.remove('serre');
    let s=mesurer(),serre=false;
    if(Math.min(window.innerWidth,window.innerHeight)<500?!s:s<62){
      serre=true;play.classList.add('serre');s=mesurer();
    }
    boiteFigee={cle,s:s||46,serre};
  }
  play.classList.toggle('serre',boiteFigee.serre);
  tb.style.setProperty('--chip',boiteFigee.s+'px');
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
/* La secousse finie, la classe s'en va : sinon le navigateur la rejouait à chaque fois que
   l'écran de jeu réapparaissait, et le plateau tremblait à l'ouverture de tous les niveaux
   suivants (Gwenael, 24/12/2026). Les confettis passent aussi par ici : seul le cadre compte. */
document.getElementById('boardbox').addEventListener('animationend',ev=>{
  if(ev.target===ev.currentTarget)ev.currentTarget.classList.remove('shake');
});
function poserPiece(x,y,ti){
  if(caseOccupee(x,y)){refuser();return false;}
  /* une pièce ne se pose qu'une fois (audit Codex G12 : au clavier, Tab puis Entrée
     sur une pièce grisée la reposait une deuxième fois) */
  if(Object.values(state.placed).some(p=>p.ti===ti)){state.sel=null;redraw();return false;}
  state.placed[x+','+y]={def:LV[cur].tools[ti],ti};
  compterEssai();
  state.sel=null;redraw();
  return true;
}
function boardClick(ev){
  if(celebrating)return;
  if(apresTirage){apresTirage=false;return;}
  const c=caseSous(ev.clientX,ev.clientY);
  if(!c)return;
  const k=c.x+','+c.y;
  if(state.placed[k]){delete state.placed[k];pieceEnlevee=true;state.sel=null;overlayShown=false;redraw();return;}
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
/* `var` : lu aussi par render.js (pas de victoire pendant un glisser), sans zone morte */
var tirage=null; let apresTirage=false;
/* il a déjà enlevé une pièce depuis qu'il a ouvert le jeu : la petite main n'a plus à le lui montrer (main-guide.js) */
let pieceEnlevee=false;
/* RAMENER UNE PIÈCE DANS LA BOÎTE L'ENLÈVE (Gwenael, 25/12/2026 : une nouvelle joueuse, « pour enlever, elle a pris et
   elle a essayé de la replacer dans le plateau du bas »). Toute la colonne de la boîte compte, message compris : un
   enfant ne vise pas. Partout ailleurs hors du plateau, la pièce rentre chez elle, comme avant. */
function surLaBoite(x,y){
  const r=document.getElementById('playright').getBoundingClientRect();
  return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
}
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
  document.getElementById('toolbox').classList.remove('recoit');
  document.body.classList.remove('entirage');
  tirage=null;
}
/* geste abandonné : une pièce prise SUR le plateau revient à sa place, jamais perdue (audit Codex G13) */
function abandonnerTirage(){
  const t=tirage;
  finTirage();
  if(t&&t.actif&&t.depuis){
    state.placed[t.depuis.x+','+t.depuis.y]={def:LV[cur].tools[t.i],ti:t.i};
    state.sel=null;redraw();
  }else if(t&&t.actif){state.sel=null;renderToolbox();}
}
/* UNE SEULE PIÈCE À LA FOIS (bug trouvé par un élève, 26/12/2026) : une deuxième pièce prise pendant qu'on en
   tenait une écrasait `tirage`, et l'image de la première restait à l'écran pour toujours, de niveau en niveau.
   Un second doigt ne prend donc rien. Un doigt PRINCIPAL qui se pose prouve que l'ancien geste est fini, même
   si le navigateur n'en a jamais annoncé la fin : on le range, puis on commence le nouveau. */
function dejaUnePiece(ev){
  if(!tirage)return false;
  if(!ev.isPrimary)return true;
  abandonnerTirage();
  return false;
}
function debutTirage(ev){
  if(celebrating||ev.button)return;
  const i=+ev.currentTarget.dataset.i;
  if(dejaUnePiece(ev))return;
  apresTirage=false;                       /* jamais de drapeau qui traîne */
  tirage={id:ev.pointerId,i,x0:ev.clientX,y0:ev.clientY,actif:false};
}
/* DÉPLACER une pièce DÉJÀ POSÉE (17/08, demande de Gwenael). La difficulté qu'il a
   pointée : sur le plateau, le clic veut déjà dire « enlève-la ». Comment dire
   « déplace-la » sans lui prendre sa place ?
   Réponse : la MÊME règle que le lot G, et c'est ce qui rend le geste apprenable —
   le MOUVEMENT tranche. Un clic net sur une pièce posée l'enlève, exactement comme
   depuis toujours ; la TIRER la décolle et la repose ailleurs. Aucun vocabulaire
   nouveau, et le retrait n'a pas changé d'une ligne. */
function debutTiragePlateau(ev){
  if(celebrating||ev.button||dejaUnePiece(ev))return;
  const c=caseSous(ev.clientX,ev.clientY);
  if(!c)return;
  const p=state.placed[c.x+','+c.y];
  if(!p)return;                            /* case vide : il n'y a rien à prendre */
  apresTirage=false;
  tirage={id:ev.pointerId,i:p.ti,x0:ev.clientX,y0:ev.clientY,actif:false,depuis:c};
}
document.addEventListener('pointermove',ev=>{
  if(!tirage||ev.pointerId!==tirage.id)return;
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
  const vise=caseSous(ev.clientX,ev.clientY);
  surlignerCase(vise);
  document.getElementById('toolbox').classList.toggle('recoit',Boolean(tirage.depuis&&!vise&&surLaBoite(ev.clientX,ev.clientY)));
});
document.addEventListener('pointerup',ev=>{
  if(!tirage||ev.pointerId!==tirage.id)return;
  const actif=tirage.actif, i=tirage.i, depuis=tirage.depuis;
  finTirage();
  if(!actif)return;                        /* simple toucher : on laisse faire le clic */
  apresTirage=true;
  const c=caseSous(ev.clientX,ev.clientY);
  /* Une pièce venue du PLATEAU ne se perd jamais : tout refus la remet d'où elle
     vient. Pour l'enlever : la toucher, ou la ramener dans la boîte. Un glissement
     raté ne doit surtout pas effacer le travail de l'élève. */
  const remettre=()=>{
    if(depuis)state.placed[depuis.x+','+depuis.y]={def:LV[cur].tools[i],ti:i};
    state.sel=null;redraw();
  };
  if(c&&state.placed[c.x+','+c.y]){refuser();remettre();return;}
  if(c){if(!poserPiece(c.x,c.y,i))remettre();return;}
  /* ramenée dans la boîte : enlevée (elle a quitté le plateau dès qu'elle a été prise) */
  if(depuis&&surLaBoite(ev.clientX,ev.clientY)){pieceEnlevee=true;state.sel=null;redraw();return;}
  if(depuis){remettre();return;}            /* lâchée ailleurs hors du plateau : elle rentre chez elle */
  state.sel=null;renderToolbox();           /* venue de la boîte : on la repose */
});
/* geste interrompu par le système (appel, notification, défilement) */
document.addEventListener('pointercancel',ev=>{if(tirage&&ev.pointerId===tirage.id)abandonnerTirage();});
document.getElementById('board').addEventListener('click',boardClick);
document.getElementById('board').addEventListener('pointerdown',debutTiragePlateau);
document.getElementById('resetbtn').addEventListener('click',()=>{
  if(tirage)finTirage();
  clearCeleb();state.placed={};state.sel=null;overlayShown=false;
  document.getElementById('winov').classList.remove('show');redraw();});
document.getElementById('hintbtn').addEventListener('click',()=>{
  const L=LV[cur];
  suiviNoter('pouce',lvId(cur));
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
/* Relecture Codex n°4 (R5, 19/12/2026) : AUCUN raccourci global du jeu n'agit derrière une carte qui
   bloque (#suivi-ferme) ni pendant « Chargement… » — Échap fermait le cours affiché et enchaînait le
   suivant, noté vu, derrière la carte « Solèy est fermé ». Le même garde dans chaque écouteur. */
document.addEventListener('keydown',ev=>{
  if(jeuBloque())return;
  if(ev.key==='Escape'&&document.getElementById('hintov').classList.contains('show'))document.getElementById('hintclose').click();
});
/* Point de cours : « J'ai compris ! » ferme (et enchaîne sur la fenêtre des soleils
   après une victoire). Pas de fermeture au clic sur le fond : on ne quitte pas un
   cours par mégarde. La relecture passe par « Revoir le cours » sur la carte du
   niveau — le bouton « Revoir » du panneau a disparu avec l'animation (14/08). */
document.getElementById('coursok').addEventListener('click',fermerCours);
document.addEventListener('keydown',ev=>{
  if(jeuBloque())return;   /* (R5, relecture Codex n°4) */
  /* `repeat` : une touche Échap maintenue ne fait pas défiler toute la file de cours */
  if(ev.key==='Escape'&&!ev.repeat&&document.getElementById('coursov').classList.contains('show'))fermerCours();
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
    if(jeuBloque())return;   /* (R5, relecture Codex n°4) */
    if(ev.key==='Escape'&&document.getElementById('fstoast').classList.contains('show'))closeHelp();
  });
  if(portrait.addEventListener)portrait.addEventListener('change',syncAvailability);
  else portrait.addListener(syncAvailability);
  window.addEventListener('orientationchange',syncAvailability);
  window.addEventListener('pageshow',syncAvailability);
  syncAvailability();
})();
document.getElementById('nextbtn').addEventListener('click',()=>{
  const L=LV[cur],suiv=niveauSuivant(cur);
  if(suiv===null){
    const wSuiv=mondeSuivant(L.w);
    if(wSuiv&&mondeDeverrouille(wSuiv.id))openWorld(wSuiv.id);
    else if(wSuiv)openWorld(L.w); /* monde suivant verrouillé : retour à la liste, la condition y est visible */
    else{renderHome();show('home');}
  }
  else openLevel(suiv);
});
document.getElementById('defibtn')?.addEventListener('click',()=>{const d=defisAProposer(cur);if(d.length)openLevel(d[0]);});
document.getElementById('staybtn').addEventListener('click',()=>{document.getElementById('winov').classList.remove('show');repartir();});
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
  if(jeuBloque())return;   /* (R5, relecture Codex n°4) */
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

/* ===== Liens du professeur (17/12/2026) =====
   Pour envoyer un élève directement là où il bloque, sans rien déverrouiller d'autre :
     soley.html?niveau=foret-3   → le 3e niveau de la forêt (numéro de sa carte)
     soley.html?notion=equivalence → le niveau qui enseigne ce cours (dec, cours ou
                                     intro), sinon le point de cours seul
   Le monde reste fermé sur la carte : le lien ouvre CE niveau, comme openLevel le
   fait pour la batterie. Le retour ← mène à la liste de son monde s'il est ouvert,
   sinon à la carte (on ne montre pas la liste d'un monde fermé). Rien n'est écrit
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
/* Sous une entrée d'élève (relecture Codex n°1, point 6), le lien n'ouvre rien avant que l'élève
   soit CONNU : billet échangé, « C'est toujours toi ? » passée, serveur lu (SUIVI.apresEntree) —
   l'ouverture et le cours sont alors notés à son nom. Entrée refusée, code détaché, Solèy fermé ou
   suivi manquant : rien ne s'ouvre. Le visiteur : tout de suite, comme avant. */
(function(){
  if(!document.getElementById('lvgrid'))return;
  const cible=niveauDuLien();
  if(!cible)return;
  const ouvrir=()=>{
    if(jeuBloque())return;
    if(cible.i!==undefined){curWorld=LV[cible.i].w;openLevel(cible.i);}
    else montrerCours(cible.cours,false);
  };
  if(SUIVI&&SUIVI.eleve())SUIVI.apresEntree(ouvrir);
  else if(!suiviManquant)ouvrir();
})();

/* Les niveaux des élèves, sous le lagon (étape 6) : sous un code, après le lien d'entrée ci-dessus. */
if(typeof NiveauxEleves==='object'&&!suiviManquant)
  NiveauxEleves.lancer({suivi:SUIVI,mondes:()=>WORLDS.map(w=>w.id).filter(monteeFaite)});

/* Le suivi manque sous une entrée d'élève (relecture Codex n°1, point 1) : la carte de Solèy fermé
   (#suivi-ferme, soley.css), sa phrase à elle, et un seul geste : revenir à Mon espace (adresse nue :
   aucun code actif ici). Elle ne se ferme pas ; rien n'est lu ni écrit sur l'appareil. */
function montrerSuiviManquant(){
  if(document.getElementById('suivi-ferme'))return;
  document.documentElement.classList.remove('suivi-attente');
  document.documentElement.classList.add('suivi-eleve');
  carteLibre();
  const voile=document.createElement('div');
  voile.id='suivi-ferme';
  voile.setAttribute('role','alertdialog');
  voile.setAttribute('aria-modal','true');
  voile.setAttribute('aria-labelledby','suivi-ferme-titre');
  voile.setAttribute('aria-describedby','suivi-ferme-texte');
  const carte=document.createElement('div');carte.className='carte';
  const soleil=document.createElement('p');soleil.className='soleil';soleil.setAttribute('aria-hidden','true');soleil.textContent='\u2600';
  const titre=document.createElement('p');titre.className='titre';titre.id='suivi-ferme-titre';
  titre.textContent='Solèy ne s’est pas bien chargé.';
  const texte=document.createElement('p');texte.className='question';texte.id='suivi-ferme-texte';
  texte.textContent='Ton travail ne peut pas être enregistré. Reviens à ton espace, puis rouvre Solèy.';
  const retour=document.createElement('a');retour.className='oui';retour.id='suivi-ferme-espace';
  retour.href='https://suivi.mathsgo.re/';retour.textContent='\u2190 Mon espace';
  carte.append(soleil,titre,texte,retour);voile.append(carte);document.body.appendChild(voile);
  /* (Relecture Codex n°3, A15 : le jeu derrière la carte est inerte, au doigt comme au clavier.) */
  Array.prototype.forEach.call(document.body.children,n=>{if(n!==voile){n.setAttribute('inert','');n.setAttribute('aria-hidden','true');}});
  try{retour.focus({preventScroll:true});}catch(e){}
}

/* ===== Le suivi de classe (étape 2, 18/12/2026) =====
   L'élève venu de son espace : le client du suivi part une fois la carte dessinée (échange du
   billet, lecture du serveur, garde « C'est toujours toi ? »). Sans code, rien ne part. */
if(SUIVI)SUIVI.lancer();
else if(suiviManquant)montrerSuiviManquant();
leverOuverture();
if(carteDue){
  setTimeout(preparerDecor,0);
  /* réseau très lent : l'élève peut repartir vers son espace sans attendre */
  setTimeout(()=>{const b=document.querySelector('#ouverture button'),f=document.getElementById('lien-retour');
    if(b&&f&&!f.hidden){b.hidden=false;b.addEventListener('click',()=>f.click());}},6000);
}
