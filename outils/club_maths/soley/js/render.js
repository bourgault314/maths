"use strict";
/* ===== Dessin ===== */
/* Flèches d'orientation des pièces — revues le 14/08 (œil de Gwenael : « on ne
   voit que la pointe, pas le corps »). Avant, la flèche partait du centre et le
   rond ÷n en cachait tout le fût : il ne restait que 3 unités de trait visibles.
   Maintenant elle démarre JUSTE À CÔTÉ du rond (E) et va plus loin (R), avec une
   pointe plus courte : le corps de la flèche se voit enfin. */
function arrow(x1,y1,x2,y2,color,w){
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
  const T=9,DT=7;
  const hx=x2-ux*T,hy=y2-uy*T,px=-uy,py=ux;
  return `<line x1="${x1}" y1="${y1}" x2="${hx}" y2="${hy}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`+
    `<polygon points="${x2},${y2} ${hx+px*DT},${hy+py*DT} ${hx-px*DT},${hy-py*DT}" fill="${color}"/>`;
}
/* Barre-miroir à 45° (proposition de la collègue, 13/08) : la barre suit la
   diagonale entrée+sortie, le rayon s'y réfléchit net, à angle droit.
   in = direction de déplacement du rayon qui arrive, out = direction de sortie. */
function axeMiroir(inDir,outDir){
  let ux=DX[inDir]+DX[outDir], uy=DY[inDir]+DY[outDir];
  if(!ux&&!uy){ux=-DY[inDir];uy=DX[inDir];} /* rétro-réflecteur théorique : barre face au rayon */
  const n=Math.hypot(ux,uy);
  return [ux/n,uy/n];
}
/* partie : 'fond' = dos sombre seul (peint SOUS le rayon), 'face' = trait clair + reflet
   (peint SUR le rayon) ; sans partie, la barre complète (pictogramme de la boîte). */
function mirrorBar(inDir,outDir,partie){
  const c=50,L=27,[ux,uy]=axeMiroir(inDir,outDir);
  const fond=`<line x1="${c-ux*L}" y1="${c-uy*L}" x2="${c+ux*L}" y2="${c+uy*L}" stroke="#101a33" stroke-width="11" stroke-linecap="round"/>`;
  const face=`<line x1="${c-ux*L}" y1="${c-uy*L}" x2="${c+ux*L}" y2="${c+uy*L}" stroke="#cfe4ff" stroke-width="5.5" stroke-linecap="round"/>
    <line x1="${c-ux*L*0.55}" y1="${c-uy*L*0.55}" x2="${c-ux*L*0.15}" y2="${c-uy*L*0.15}" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".85"/>`;
  return `<g class="mirbar" aria-hidden="true">${partie==='fond'?fond:partie==='face'?face:fond+face}</g>`;
}
let MIRSEQ=0; /* identifiants uniques des zones d'écrêtage des miroirs */
/* pièce sans flux : silhouette + flèches indicatives */
function pieceStatic(def){
  const c=50,R=41,E=21,RD=19; /* portée, écart au rond, rayon du rond */
  let s=`<rect x="6" y="6" width="88" height="88" rx="16" class="tile"/>`;
  const ent=d=>[c-DX[d]*R,c-DY[d]*R];
  const ext=d=>[c+DX[d]*R,c+DY[d]*R];
  if(def.t==='b'){
    /* les flèches s'arrêtent à la face du miroir, elles ne la traversent pas */
    const[ix,iy]=ent(def.in),[ox,oy]=ext(def.out);
    s+=arrow(ix,iy,c-DX[def.in]*11,c-DY[def.in]*11,'#9fb7d8',7);
    s+=arrow(c+DX[def.out]*11,c+DY[def.out]*11,ox,oy,'#ffc94d99',7);
    s+=mirrorBar(def.in,def.out);
  }else if(def.t==='s2'||def.t==='s3'){
    const[ix,iy]=ent(def.in);
    s+=arrow(ix,iy,c-DX[def.in]*E,c-DY[def.in]*E,'#9fb7d8',9);
    def.outs.forEach(o=>{const[ox,oy]=ext(o);s+=arrow(c+DX[o]*E,c+DY[o]*E,ox,oy,'#ffc94d99',9);});
    s+=`<circle cx="${c}" cy="${c}" r="${RD}" fill="#101a33"/>`+
       `<text x="${c}" y="${c+7}" text-anchor="middle" font-size="21" font-weight="800" fill="#fff">÷${def.t==='s2'?2:3}</text>`;
  }else if(def.t==='x2'||def.t==='x3'){
    const[ix,iy]=ent(def.in),[ox,oy]=ext(def.out);
    s+=arrow(ix,iy,c-DX[def.in]*E,c-DY[def.in]*E,'#9fb7d8',8);
    s+=arrow(c+DX[def.out]*E,c+DY[def.out]*E,ox,oy,'#ffc94d99',12);
    s+=`<circle cx="${c}" cy="${c}" r="${RD}" fill="#101a33" stroke="#8fd0ff" stroke-width="3"/>`+
       `<text x="${c}" y="${c+7}" text-anchor="middle" font-size="20" font-weight="800" fill="#fff">×${def.t==='x2'?2:3}</text>`;
  }else{
    def.ins.forEach(i=>{const[ix,iy]=ent(i);s+=arrow(ix,iy,c-DX[i]*E,c-DY[i]*E,'#9fb7d8',9);});
    const[ox,oy]=ext(def.out);s+=arrow(c+DX[def.out]*E,c+DY[def.out]*E,ox,oy,'#ffc94d99',9);
    s+=`<circle cx="${c}" cy="${c}" r="${RD}" fill="#101a33"/>`+
       `<text x="${c}" y="${c+8}" text-anchor="middle" font-size="27" font-weight="800" fill="#fff">+</text>`;
  }
  return s;
}
/* HALO D'UN RAYON (lot « lisibilité », 17/12/2026). Avant, chaque rayon portait un
   `filter:drop-shadow(0 0 5px …)` ET l'animation continue de ses tirets : le
   navigateur recalculait le flou à chaque image, pour chaque tronçon — le premier
   poste de dépense sur un vieil Android (audit visuel). Le halo est maintenant un
   second trait, plus large, de la même couleur à 22 % d'opacité, peint SOUS le
   rayon, sans filtre ni animation. Le rayon lui-même ne change pas : même couleur
   (le dénominateur), même épaisseur (la valeur — c'est pédagogique). Classe
   `beamhalo`, jamais `beam`/`beampath` : la victoire (engine.js) et les contrôles
   cherchent les rayons par ces classes. */
function haloSVG(x1,y1,x2,y2,val){
  return `<line class="beamhalo" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${fcol(val)}" stroke-width="${fwidth(val)+10}"/>`;
}
/* pièce traversée : le rayon garde son épaisseur et sa couleur */
function pieceFlow(def,fl){
  const c=50,R=41;
  let s=`<rect x="6" y="6" width="88" height="88" rx="16" class="tile"/>`;
  const ent=d=>[c-DX[d]*R,c-DY[d]*R];
  const ext=d=>[c+DX[d]*R,c+DY[d]*R];
  if(def.t==='b'&&fl.ins.length&&fl.outs.length){
    /* réflexion NETTE : les deux segments vont jusqu'au centre, et un écrêtage le long
       de la ligne du miroir coupe tout ce qui dépasserait derrière — le rayon vient
       mourir sur la face du miroir, pleine largeur, sans zone sombre au coude.
       Peinture : dos sombre de la barre → rayon écrêté → face claire. */
    const inn=fl.ins[0],o=fl.outs[0];
    const[ix,iy]=ent(inn.dir),[ox,oy]=ext(o.dir);
    const[tx,ty]=axeMiroir(inn.dir,o.dir);
    let nx=-ty,ny=tx; /* normale orientée vers le côté d'où vient la lumière */
    if((-DX[inn.dir])*nx+(-DY[inn.dir])*ny<0){nx=-nx;ny=-ny;}
    const G=140,cid='mirclip'+(MIRSEQ++);
    const p=(x,y)=>`${x},${y}`;
    s+=`<clipPath id="${cid}"><polygon points="${p(c-tx*G,c-ty*G)} ${p(c+tx*G,c+ty*G)} ${p(c+tx*G+nx*G,c+ty*G+ny*G)} ${p(c-tx*G+nx*G,c-ty*G+ny*G)}"/></clipPath>`;
    s+=mirrorBar(inn.dir,o.dir,'fond');
    s+=`<g clip-path="url(#${cid})">`+
      haloSVG(ix,iy,c,c,inn.val)+`<line class="beampath" data-part="in" x1="${ix}" y1="${iy}" x2="${c}" y2="${c}" stroke="${fcol(inn.val)}" stroke-width="${fwidth(inn.val)}"/>`+
      haloSVG(c,c,ox,oy,o.val)+`<line class="beampath" data-part="out" x1="${c}" y1="${c}" x2="${ox}" y2="${oy}" stroke="${fcol(o.val)}" stroke-width="${fwidth(o.val)}"/>`+
      `</g>`;
    s+=mirrorBar(inn.dir,o.dir,'face');
  }else{
    fl.ins.forEach(inn=>{
      const[ix,iy]=ent(inn.dir);
      s+=haloSVG(ix,iy,c,c,inn.val)+`<line class="beampath" data-part="in" x1="${ix}" y1="${iy}" x2="${c}" y2="${c}" stroke="${fcol(inn.val)}" stroke-width="${fwidth(inn.val)}"/>`;
    });
    fl.outs.forEach(o=>{
      const[ox,oy]=ext(o.dir);
      s+=haloSVG(c,c,ox,oy,o.val)+`<line class="beampath" data-part="out" x1="${c}" y1="${c}" x2="${ox}" y2="${oy}" stroke="${fcol(o.val)}" stroke-width="${fwidth(o.val)}"/>`;
    });
  }
  /* Lentille à moitié servie : elle attend son second rayon, et sans repère on ne
     sait plus NI par où il doit arriver NI par où la somme sortira (défaut vu par
     Gwenael le 15/08 : « le plus apparaît et les deux autres flèches
     disparaissent »). On redessine donc en gris d'attente les flèches des entrées
     encore vides et celle de la sortie — exactement celles de la pièce au repos.
     Aucune autre pièce n'a ce besoin : un seul rayon leur suffit pour produire
     toutes leurs sorties, la lentille est la seule à en réclamer deux. */
  if(def.t==='m'){
    const E=21,servies=new Set(fl.ins.map(i=>i.dir));
    def.ins.forEach(i=>{if(servies.has(i))return;
      s+=arrow(c-DX[i]*R,c-DY[i]*R,c-DX[i]*E,c-DY[i]*E,'#9fb7d8',9);});
    if(!fl.outs.length){const o=def.out;
      s+=arrow(c+DX[o]*E,c+DY[o]*E,c+DX[o]*R,c+DY[o]*R,'#ffc94d99',9);}
  }
  const lab={s2:'÷2',s3:'÷3',x2:'×2',x3:'×3',m:'+',b:''}[def.t];
  if(lab)s+=`<circle cx="${c}" cy="${c}" r="21" fill="#101a33" stroke="#ffffff2c" stroke-width="2"/>`+
    `<text x="${c}" y="${c+(def.t==='m'?8:7)}" text-anchor="middle" font-size="${def.t==='m'?27:20}" font-weight="800" fill="#fff">${lab}</text>`;
  return s;
}
function fixedFrame(){
  return `<g class="fixedmark" aria-hidden="true">
    <rect x="5" y="5" width="90" height="90" rx="18" fill="none" stroke="#5a4a52" stroke-width="8"/>
    <rect x="8" y="8" width="84" height="84" rx="15" fill="none" stroke="#7a6a72" stroke-width="2.5"/>
    <circle cx="15" cy="15" r="4" fill="#c9a227" stroke="#3b2a17" stroke-width="1.5"/>
    <circle cx="85" cy="15" r="4" fill="#c9a227" stroke="#3b2a17" stroke-width="1.5"/>
    <circle cx="15" cy="85" r="4" fill="#c9a227" stroke="#3b2a17" stroke-width="1.5"/>
    <path d="M70 73v-5a8 8 0 0 1 16 0v5" fill="none" stroke="#fff3c4" stroke-width="4" stroke-linecap="round"/>
    <rect x="66" y="72" width="24" height="19" rx="4" fill="#ffc94d" stroke="#3b2a17" stroke-width="2"/>
    <circle cx="78" cy="80" r="2.5" fill="#3b2a17"/><path d="M78 82v4" stroke="#3b2a17" stroke-width="2" stroke-linecap="round"/>
  </g>`;
}
/* ===================== DÉCORS PAR MONDE (lot « décors », 17/12/2026) =====================
   Direction de Gwenael après l'audit visuel : SVG illustré et animé, pas de 3D.
   Chaque monde a son FOND (teinte sombre et désaturée du lieu : les sept couleurs
   de rayons y gardent leur contraste) et ses OBSTACLES dessinés. Les cases
   bloquantes sont exactement celles d'avant : seule la peau change, et elle doit
   se lire tout de suite « on ne passe pas » — silhouette pleine, contour sombre,
   qui occupe la case.
   Signature commune des peaux : (x, y, i, o) où `o` (facultatif) porte
   `roc` (Set des cases « x,y » bloquantes, pour les murs qui se raccordent),
   `cols`, `rows`, et `anim` (vrai si CETTE pièce de décor a le droit de bouger —
   c'est redraw() qui tient le budget). Sans `o` (icônes de l'atelier), la peau est
   dessinée seule et immobile.
   ANIMATIONS : uniquement `transform` et `opacity`, cycles de 3 s ou plus,
   décalés ; au plus 25 éléments animés sur un plateau (fond + obstacles + fruits) ;
   coupées par prefers-reduced-motion, par le réglage du jeu (clé `soley-reglages`,
   jamais dans `soley-save-v5`) et mises en pause pendant un cours ou un Coup de
   pouce (soley.css). Rien de ce qui se LIT ne bouge. */
const ANIM_PLAFOND=25;
/* Réglage « Animations » du jeu : une clé À PART, `soley-reglages`, jamais dans
   `soley-save-v5` (la progression ne mélange pas les préférences). Absent ou
   illisible : animations actives — prefers-reduced-motion les coupe de toute
   façon (soley.css). Le réglage pose la classe `sans-anim` sur <html>. */
const CLE_REGLAGES='soley-reglages';
function lireReglages(){
  try{const r=JSON.parse(localStorage.getItem(CLE_REGLAGES)||'{}');return r&&typeof r==='object'?r:{};}catch(e){return {};}
}
function animationsActives(){return lireReglages().animations!==false;}
function reglerAnimations(oui){
  const r=lireReglages();r.animations=!!oui;
  try{localStorage.setItem(CLE_REGLAGES,JSON.stringify(r));}catch(e){}
  document.documentElement.classList.toggle('sans-anim',!oui);
}
/* (garde : les tests node évaluent ce fichier sans DOM) */
if(typeof document!=='undefined'){
  document.documentElement.classList.toggle('sans-anim',!animationsActives());
  /* onglet caché : on fige le décor (et la batterie ne paie pas des images invisibles) */
  document.addEventListener('visibilitychange',()=>{
    document.documentElement.classList.toggle('onglet-cache',document.hidden);});
}
/* Une classe d'animation, avec une durée et un retard propres à la pièce : sans
   eux, tout le champ battrait en mesure (effet métronome). */
function animAttr(on,nom,k,dur){
  if(!on)return '';
  const d=(dur*(1+((k*37)%30)/100)).toFixed(2), r=(-((k*1.37)%dur)).toFixed(2);
  return ` class="anim ${nom}" style="animation-duration:${d}s;animation-delay:${r}s"`;
}
/* Pivot d'une rotation : les animations tournent autour du centre de leur boîte
   (`transform-box:fill-box`). Un carré invisible centré sur le pivot force ce
   centre là où on le veut — le pied d'une canne, le haut du stipe d'une fougère. */
const pivotSVG=(cx,cy,r)=>`<rect x="${cx-r}" y="${cy-r}" width="${2*r}" height="${2*r}" fill="none"/>`;

/* une roue dentée : l'obstacle et le fond de la vieille usine */
const engrenage=(cx,cy,r,n,c,trait,ep)=>{let d='';const R1=r,R0=r*.8;for(let k=0;k<n;k++){const a=k*2*Math.PI/n,p=2*Math.PI/n,P=(q,t)=>`${(cx+q*Math.cos(t)).toFixed(1)} ${(cy+q*Math.sin(t)).toFixed(1)}`;d+=`${k?'L':'M'}${P(R0,a)} L${P(R1,a+p*.14)} L${P(R1,a+p*.42)} L${P(R0,a+p*.56)} `;}
  return `<path d="${d}Z M${cx+r*.3} ${cy} A${r*.3} ${r*.3} 0 1 0 ${cx-r*.3} ${cy} A${r*.3} ${r*.3} 0 1 0 ${cx+r*.3} ${cy}Z" fill-rule="evenodd" fill="${c}" stroke="${trait}" stroke-width="${ep}" stroke-linejoin="round"/>`;};
/* ---------- les fonds ----------
   Toujours sombres (luminance < 20 %) et peu saturés. Ce qui bouge dans le fond
   est très léger (opacité 8 à 18 %) et lent. */
const FONDS={
  lagon:'#0c3243', canne:'#2a2215', pitons:'#212536', foret:'#13281b', volcan:'#1f1213',
  soleils:'#1c1b38', marche:'#2f1c36', tunnels:'#131118', mafate:'#16241f', usine:'#2a1b1a'};
/* LES UNIVERS INVENTÉS (univers.js, 24/12/2026) : hors de La Réunion, seulement dans « Crée
   ton niveau ». Chacun apporte son fond, son obstacle, sa maison, son fruit et son soleil.
   (garde : les tests node évaluent ce fichier seul) */
const univers=w=>typeof UNIVERS!=='undefined'&&Object.prototype.hasOwnProperty.call(UNIVERS,w)?UNIVERS[w]:null;
const fruitDuMonde=w=>FRW[w]||(univers(w)?w:'letchi');
function fondSVG(w,W,H,anim){
  if(univers(w))return `<svg class="fond-decor" width="${W}" height="${H}" overflow="hidden">${univers(w).fond(W,H,anim)}</svg>`;
  /* le décor du fond déborde exprès (reflets, nuages qui entrent et sortent) : il
     vit dans un <svg> imbriqué, qui le coupe net au bord du plateau — sinon il
     se verrait dans les marges du plateau en paysage, et autour de celui de l'atelier */
  const fond=`<rect width="${W}" height="${H}" fill="${FONDS[w]||'#16223f'}"/>`;
  let s='';
  /* banc de nuage : posé au repos (animations coupées, il reste visible), il
     traverse tout le plateau de gauche à droite quand le décor vit */
  const nuage=(k,y,dur)=>{const T=Math.round(W*0.3*(k+1));
    return `<g transform="translate(${T},0)"><g${animAttr(anim,'a-nuage',k,dur).replace('style="',`style="--de:${-T}px;--a:${W-T+420}px;`)}>`+
    `<g fill="#ffffff" opacity=".12"><ellipse cx="-160" cy="${y}" rx="150" ry="26"/><ellipse cx="-60" cy="${y+16}" rx="110" ry="20"/><ellipse cx="-250" cy="${y+12}" rx="80" ry="15"/></g></g></g>`;};
  if(w==='lagon'){
    /* reflets du soleil sur le fond de sable : des lignes ondulées qui glissent */
    let r='';
    for(let x=-280;x<W+280;x+=140)
      r+=`<path d="M${x} -320 ${Array.from({length:Math.ceil((H+640)/160)},()=> 'q22 40 0 80 t0 80').join(' ')}"/>`;
    s+=`<g${animAttr(anim,'a-reflets',0,14)}><g fill="none" stroke="#9ff2ff" stroke-width="3" opacity=".06">${r}</g></g>`;
    if(anim)[[.82,.95],[.18,.9]].forEach(([a,b],k)=>{
      s+=`<circle${animAttr(true,'a-bulle',k,6)} cx="${a*W}" cy="${b*H}" r="${5-k}" fill="none" stroke="#bff6ff" stroke-width="2.4"/>`;});
  }else if(w==='canne'){
    /* sillons de terre labourée */
    for(let y=72;y<H;y+=100)s+=`<rect x="0" y="${y-9}" width="${W}" height="18" fill="#342a19"/><line x1="0" y1="${y+9}" x2="${W}" y2="${y+9}" stroke="#211a0f" stroke-width="3"/>`;
  }else if(w==='pitons'||w==='mafate'){
    /* au loin, la crête des remparts ; et un banc de nuage qui traverse */
    const c=w==='pitons'?'#2a2f44':'#1c2f27';
    s+=`<path d="M0 ${H} L0 ${H*0.78} L${W*0.12} ${H*0.66} L${W*0.2} ${H*0.74} L${W*0.34} ${H*0.58} L${W*0.46} ${H*0.72} L${W*0.6} ${H*0.6} L${W*0.74} ${H*0.7} L${W*0.86} ${H*0.56} L${W} ${H*0.68} L${W} ${H}Z" fill="${c}"/>`;
    s+=nuage(0,H*0.22,48)+nuage(1,H*0.62,64);
  }else if(w==='foret'){
    /* taches de lumière filtrée par la canopée */
    s+=`<g${animAttr(anim,'a-taches',0,11)}><g fill="#9be08a" opacity=".07">${[[.15,.2],[.55,.15],[.8,.55],[.35,.7],[.65,.9]].map(([a,b],k)=>`<ellipse cx="${a*W}" cy="${b*H}" rx="${70+k*9}" ry="${44+k*5}"/>`).join('')}</g></g>`;
  }else if(w==='volcan'){
    /* lueur de la coulée au bas du plateau, qui respire */
    s+=`<defs><linearGradient id="lueurvolcan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4d1f" stop-opacity="0"/><stop offset="1" stop-color="#ff4d1f" stop-opacity=".34"/></linearGradient></defs>`;
    s+=`<rect${animAttr(anim,'a-lueur',0,6)} y="${H-170}" width="${W}" height="170" fill="url(#lueurvolcan)"/>`;
  }else if(w==='soleils'){
    /* le ciel du soir : quelques étoiles fixes */
    let e='';
    for(let k=0;k<18;k++){const a=(k*0.618)%1,b=(k*0.37+0.11)%1;e+=`<circle cx="${(a*W).toFixed(0)}" cy="${(b*H).toFixed(0)}" r="${k%3?2:3}"/>`;}
    s+=`<g fill="#fff3c4" opacity=".22">${e}</g>`;
  }else if(w==='marche'){
    /* l'ombre rayée des bâches du marché forain, sur un violet du soir : le marron d'avant
       se confondait avec la terre des champs de canne (25/12/2026) */
    for(let x=0;x<W;x+=100)s+=`<rect x="${x}" y="0" width="50" height="${H}" fill="#ffd9a0" opacity=".035"/>`;
  }else if(w==='tunnels'){
    /* une galerie de lave FROIDE (Gwenael, 18/12 : ceux qu'on visite ne luisent pas) : la voûte
       ronde, ses anneaux de roche rouge brique, et les gouttes de basalte au plafond */
    let g='',st='';for(let k=0;k<Math.round(W*H/16000);k++){const a=(k*0.618)%1,b=(k*0.414+0.2)%1;g+=`<circle cx="${(a*W).toFixed(0)}" cy="${(b*H).toFixed(0)}" r="${2+k%3}"/>`;}
    for(let x=20,k=0;x<W;x+=62,k++)st+=`<path d="M${x-22} 0 L${x} ${26+((k*47)%52)} L${x+22} 0Z"/>`;
    s+=`<defs><radialGradient id="voute" cx=".5" cy="1.05" r="1"><stop offset="0" stop-color="#a5523c" stop-opacity=".5"/><stop offset=".5" stop-color="#6b3430" stop-opacity=".26"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#voute)"/>`+
      `<g fill="none" stroke="#e0a08a" stroke-opacity=".07" stroke-width="16">${[.55,.75,.95,1.15].map(r=>`<ellipse cx="${W/2}" cy="${(H*1.02).toFixed(0)}" rx="${(W*.62*r).toFixed(0)}" ry="${(H*.98*r).toFixed(0)}"/>`).join('')}</g><g fill="#3a2c33">${g}</g><g fill="#0b080b">${st}</g>`;
  }else if(w==='usine'){
    /* le mur de briques de la sucrerie, et les grandes roues qui tournent derrière */
    let br='';for(let y=0,k=0;y<H;y+=50,k++)for(let x=k%2?-50:0;x<W;x+=100)br+=`<rect x="${x+2}" y="${y+2}" width="96" height="46" rx="4" fill="${(x*3+y*7)%400<100?'#392422':'#321f1d'}"/>`;
    const roue=(cx,cy,r,n,sens,T)=>`<g opacity=".5"><g${animAttr(anim,sens>0?'a-roue':'a-roue inverse',0,T)}>${pivotSVG(cx,cy,r+2)}${engrenage(cx,cy,r,n,'#3f2c2b','#241615',5)}<circle cx="${cx}" cy="${cy}" r="${r*.55}" fill="none" stroke="#241615" stroke-width="5"/></g></g>`;
    s+=`${br}${roue(W*.17,H*.3,150,14,1,70)}${roue(W*.17+238,H*.3+118,118,11,-1,55)}${roue(W*.88,H*.8,170,16,1,80)}`;
  }
  return fond+(s?`<svg class="fond-decor" width="${W}" height="${H}" overflow="hidden">${s}</svg>`:'');
}

/* ---------- LAGON : corail branchu corne-de-cerf sur sa patate ----------
   Remplace les patates-galets (« la forme des coraux », Gwenael). Un massif de
   corail cerveau doré au pied — c'est lui qui donne l'assise pleine —, et les
   branches roses qui en partent, bouts clairs. Les branches ondulent comme dans
   le courant. */
const BRANCHES_CORAIL=[
  'M50 76 L47 56 L28 40 L22 12 M47 56 L58 34 L54 6 M58 34 L76 22 L84 6 M28 40 L8 32 M47 56 L72 52 L92 38 M22 12 L12 4 M76 22 L92 18',
  'M50 76 L53 54 L36 36 L38 6 M36 36 L16 24 L10 6 M53 54 L70 34 L68 8 M70 34 L90 24 M53 54 L26 56 L8 46 M38 6 L48 4',
  'M50 76 L50 52 L32 32 L30 6 M50 52 L68 32 L70 6 M32 32 L10 20 M68 32 L90 20 M50 52 L18 50 L8 40 M50 52 L82 50 L92 40 M50 52 L50 14'];
function corailSVG(x,y,i,o={}){
  const v=(x*7+y*13+i)%3, br=BRANCHES_CORAIL[v];
  const bouts=br.match(/L(\d+) (\d+)(?= M|$)/g).map(t=>t.slice(1).split(' '));
  return `<g transform="translate(${x*CS},${y*CS})">
    <ellipse cx="50" cy="92" rx="46" ry="8" fill="#e9d9a6" opacity=".3"/>
    <g${animAttr(o.anim,'a-ondule',i,4.6)}>${pivotSVG(50,84,80)}
      <path d="${br}" fill="none" stroke="#4e1a29" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${br}" fill="none" stroke="#ff7f73" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${br}" fill="none" stroke="#ffb3a6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".7" transform="translate(-1.5,-1.5)"/>
      <g fill="#ffe2d8">${bouts.map(([a,b])=>`<circle cx="${a}" cy="${b}" r="4.4"/>`).join('')}</g></g>
    <path d="M4 95 C0 68 24 56 50 58 C76 56 100 68 96 95 Z" fill="#d6a446" stroke="#4e3216" stroke-width="3.6" stroke-linejoin="round"/>
    <g fill="none" stroke="#8a5f22" stroke-width="3" stroke-linecap="round">
      <path d="M14 86 q6 -8 12 0 t12 0 t12 0 t12 0 t12 0 t10 0"/><path d="M20 74 q6 -7 12 0 t12 0 t12 0 t12 0 t10 0"/></g>
  </g>`;
}

/* ---------- CANNE : une touffe, pas une palissade ----------
   Ce qui dit « canne » (et pas bambou) : les tiges partent d'un MÊME pied, à
   nœuds, avec de longues feuilles-rubans qui retombent ; et, de mai à juillet,
   la FLÈCHE argentée de la floraison au-dessus du champ. La touffe ondule depuis
   le pied, le vent dans le champ. */
function canneSVG(x,y,i,o={}){
  const v=(x*5+y*11+i)%3;
  const tiges=[[[44,30,22],[49,47,12],[53,64,16],[57,76,28]],
               [[44,26,26],[48,40,14],[52,58,10],[57,74,22]],
               [[43,28,18],[48,44,16],[53,62,12],[57,76,26]]][v];
  const cols=['#c9a54a','#8cc04f','#b8a048','#a7cf5c'];
  let t='';
  tiges.forEach(([bx,tx,ty],k)=>{
    const c=cols[(k+v)%4];
    t+=`<path d="M${bx} 94 L${tx} ${ty}" stroke="#3b2a10" stroke-width="10" stroke-linecap="round"/>`+
       `<path d="M${bx} 94 L${tx} ${ty}" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`;
    for(const f of [0.28,0.52,0.74]){const xx=bx+(tx-bx)*f,yy=94+(ty-94)*f;
      t+=`<path d="M${(xx-4.5).toFixed(1)} ${yy.toFixed(1)} h9" stroke="#3b2a10" stroke-width="3" stroke-linecap="round"/>`;}
  });
  /* feuilles-rubans : elles partent du haut des tiges ET des nœuds, longues,
     inégales, et retombent — c'est le désordre qui fait la canne (un éventail
     régulier fait un palmier) */
  let f='';
  tiges.forEach(([bx,tx,ty],k)=>{
    const g=k<2?-1:1, L=1+((k+v)%3)*0.18;
    const xm=bx+(tx-bx)*0.5, ym=94+(ty-94)*0.5;
    const d=`M${tx} ${ty+4} C${tx+g*14*L} ${ty-10} ${tx+g*30*L} ${ty-2} ${tx+g*34*L} ${ty+30*L} `+
            `M${tx} ${ty+4} C${tx-g*8} ${ty-8} ${tx-g*18} ${ty-4} ${tx-g*22*L} ${ty+14} `+
            `M${xm} ${ym} C${xm+g*12} ${ym-14} ${xm+g*26} ${ym-8} ${xm+g*30} ${ym+20}`;
    f+=`<path d="${d}" fill="none" stroke="#21451a" stroke-width="6.4" stroke-linecap="round"/>`+
       `<path d="${d}" fill="none" stroke="${(k+v)%2?'#7cbf4e':'#5f9e3c'}" stroke-width="3.2" stroke-linecap="round"/>`;
  });
  /* la flèche (fleur, mai-juillet) : une hampe nue et une plume soyeuse argentée,
     un peu penchée, sur une touffe sur quatre */
  const fl=i%4===0?(()=>{const[,tx,ty]=tiges[1];
    const p=`M${tx+2} -8 C${tx+9} -2 ${tx+8} 10 ${tx+3} 22 C${tx-3} 12 ${tx-4} 0 ${tx+2} -8Z`;
    return `<path d="M${tx} ${ty} L${tx+3} 20" stroke="#3b2a10" stroke-width="4.4"/><path d="M${tx} ${ty} L${tx+3} 20" stroke="#cfc6a6" stroke-width="2.2"/>`+
      `<path d="${p}" fill="#ece4f2" stroke="#4a4058" stroke-width="2.4" stroke-linejoin="round"/>`+
      `<path d="M${tx+2} -4 L${tx+3} 18 M${tx+2} 2 l-3 5 M${tx+2} 2 l3 5 M${tx+3} 9 l-3 5 M${tx+3} 9 l3 5" fill="none" stroke="#b9aec6" stroke-width="1.6" stroke-linecap="round"/>`;})():'';
  return `<g transform="translate(${x*CS},${y*CS})">
    <ellipse cx="50" cy="94" rx="30" ry="6" fill="#120d06" opacity=".55"/>
    <g${animAttr(o.anim,'a-ondule',i,4.2)}>${pivotSVG(50,94,92)}<g${v===1?' transform="translate(100,0) scale(-1,1)"':''}>${t}${f}${fl}</g></g>
    <path d="M34 96 C38 86 62 86 66 96Z" fill="#4a3618" stroke="#21180a" stroke-width="2.4"/></g>`;
}

/* ---------- PITONS : aiguilles de roche à facettes, mousse au pied ---------- */
const AIGUILLES=[
  {c:'M8 94 L26 34 L38 56 L54 6 L70 48 L80 34 L92 94Z', o:'M54 6 L70 48 L64 94 L50 94Z M26 34 L38 56 L32 94 L24 94Z', a:'M54 6 L50 94 M26 34 L30 94'},
  {c:'M8 94 L20 50 L32 62 L46 12 L60 44 L74 20 L92 94Z', o:'M46 12 L60 44 L54 94 L44 94Z M74 20 L92 94 L78 94 L70 60Z', a:'M46 12 L44 94 M74 20 L70 60 L76 94'},
  {c:'M8 94 L30 18 L44 52 L58 26 L74 58 L92 94Z', o:'M30 18 L44 52 L40 94 L30 94Z M58 26 L74 58 L70 94 L58 94Z', a:'M30 18 L28 94 M58 26 L56 94'}];
function pitonSVG(x,y,i){
  const a=AIGUILLES[(x*7+y*13+i)%3];
  return `<g transform="translate(${x*CS},${y*CS})"><ellipse cx="50" cy="94" rx="42" ry="6" fill="#000" opacity=".35"/>
    <path d="${a.c}" fill="#7b8198" stroke="#1d1f2b" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="${a.o}" fill="#4d5266"/><path d="${a.a}" fill="none" stroke="#3b3f50" stroke-width="2.4"/>
    <path d="M8 94 C14 82 26 82 32 94Z M60 94 C66 80 82 80 90 94Z M38 94 C42 88 50 88 52 94Z" fill="#4f8a3d" stroke="#1d3a17" stroke-width="2"/>
    <path d="${a.c}" fill="none" stroke="#1d1f2b" stroke-width="3.4" stroke-linejoin="round"/></g>`;
}

/* ---------- VOLCAN : basalte à facettes, fissures de lave qui pulsent ----------
   Le monde qui supporte le plus de mouvement : la lave respire, et une braise
   s'envole d'une pierre sur trois. */
const BASALTES=[
  {c:'M10 86 L16 40 L40 16 L70 20 L90 46 L88 84 L58 94 L28 94Z', f:'M16 40 L40 16 L48 44 L30 60Z M70 20 L90 46 L64 54Z', l:'M30 60 L48 44 L64 54 L74 76 M48 44 L44 70 L54 90'},
  {c:'M12 90 L12 50 L30 24 L58 14 L84 30 L92 62 L80 92 L40 96Z', f:'M30 24 L58 14 L54 40 L34 46Z M84 30 L92 62 L70 52Z', l:'M20 62 L34 46 L54 40 L70 52 L68 80 M54 40 L50 66 L36 82'},
  {c:'M8 82 L22 34 L50 18 L78 26 L92 56 L84 88 L46 96 L18 94Z', f:'M22 34 L50 18 L52 46 L30 54Z M78 26 L92 56 L72 58Z', l:'M30 54 L52 46 L72 58 L62 82 M52 46 L48 72 M30 54 L26 76'}];
function basalteSVG(x,y,i,o={}){
  const b=BASALTES[(x*7+y*13+i)%3];
  const braise=o.anim&&i%3===0;
  return `<g transform="translate(${x*CS},${y*CS})"><ellipse cx="50" cy="92" rx="42" ry="7" fill="#ff5a1f" opacity=".2"/>
    <path d="${b.c}" fill="#2f2a2f" stroke="#0e0b0e" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="${b.f}" fill="#4a434b"/>
    <g${animAttr(o.anim,'a-lave',i,3.2)}>
      <path d="${b.l}" fill="none" stroke="#ff5f1a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${b.l}" fill="none" stroke="#ffd36a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>
    ${braise?`<circle${animAttr(true,'a-braise',i,3.8)} cx="${40+(i*7)%24}" cy="24" r="3.4" fill="#ffb347"/>`:''}</g>`;
}

/* ---------- SOLEILS : des nuages d'orage, qui cachent le soleil ----------
   Le monde « du ciel » : ce qui arrête la lumière, c'est le nuage. Gris lourd,
   base sombre — rien à voir avec les rayons colorés. Il flotte à peine. */
const NUAGES=[
  [[28,58,19],[54,44,26],[78,58,17]],
  [[26,56,17],[48,46,22],[72,50,22]],
  [[30,54,22],[58,46,24],[80,62,14]]];
function nuageSVG(x,y,i,o={}){
  const n=NUAGES[(x*7+y*13+i)%3];
  /* la silhouette du nuage dessiné : des bosses rondes sur une base plate — un
     contour sombre posé dessous (trait large), puis les aplats par-dessus, pour
     qu'il n'y ait qu'UN contour autour de l'ensemble */
  const forme=(attr,dr)=>n.map(([a,b,r])=>`<circle cx="${a}" cy="${b}" r="${r+dr}"${attr}/>`).join('')+
    `<rect x="${8-dr}" y="${56-dr}" width="${86+2*dr}" height="${26+2*dr}" rx="${13+dr}"${attr}/>`;
  const[,[bx,by,br]]=n;
  return `<g transform="translate(${x*CS},${y*CS})"><ellipse cx="50" cy="94" rx="38" ry="4.5" fill="#000" opacity=".3"/>
    <g${animAttr(o.anim,'a-flotte',i,5.4)}>
      ${forme(' fill="#24213d"',3.6)}${forme(' fill="#a6a2c6"',0)}
      <path d="M8 72 Q50 64 94 72 V74 Q94 82 82 82 H20 Q8 82 8 74Z" fill="#76729c"/>
      <path d="M${bx-br*0.62} ${by-br*0.32} A${br*0.72} ${br*0.72} 0 0 1 ${bx+br*0.2} ${by-br*0.7}" fill="none" stroke="#e4e1f4" stroke-width="5" stroke-linecap="round"/>
    </g></g>`;
}

/* ---------- MARCHÉ : le marché forain ----------
   Une caisse en bois à chaque fois (c'est elle qui bloque), et dessus : des
   fruits péi, un sac de goni (toile de jute), ou une soubik (panier tressé). */
function marcheSVG(x,y,i){
  const v=(x*7+y*13+i)%3;
  const caisse=`<rect x="12" y="52" width="76" height="42" rx="3" fill="#b07a42" stroke="#3a1d12" stroke-width="3.4"/>
    <path d="M12 66 H88 M12 80 H88" stroke="#7a4f26" stroke-width="3"/><path d="M22 54 V92 M78 54 V92" stroke="#7a4f26" stroke-width="4"/>`;
  const dessus=[
    /* fruits : mangues et letchis en tas */
    `<g stroke="#3a1d12" stroke-width="2.6"><circle cx="30" cy="46" r="10" fill="#ffc43a"/><circle cx="50" cy="42" r="11" fill="#8fc94a"/><circle cx="70" cy="46" r="10" fill="#ef5a35"/>
     <circle cx="40" cy="32" r="8" fill="#e0344a"/><circle cx="60" cy="31" r="8" fill="#e0344a"/><circle cx="50" cy="22" r="7" fill="#ffc43a"/></g>`,
    /* sac de goni, ficelé */
    `<path d="M20 54 C12 38 22 26 40 22 C36 18 34 12 38 8 L44 14 L50 6 L56 14 L62 8 C66 12 64 18 60 22 C78 26 88 38 80 54Z" fill="#c9a46a" stroke="#3a1d12" stroke-width="3.2" stroke-linejoin="round"/>
     <path d="M39 22 H61" stroke="#6b4a24" stroke-width="4" stroke-linecap="round"/><path d="M28 34 L72 34 M24 44 L76 44" stroke="#9c7a44" stroke-width="2.2" stroke-dasharray="4 3"/>
     <path d="M44 28 C46 36 46 44 42 52" fill="none" stroke="#a8864e" stroke-width="2"/>`,
    /* soubik tressée, avec des bananes */
    `<path d="M26 24 Q50 0 74 24" fill="none" stroke="#3a1d12" stroke-width="7"/><path d="M26 24 Q50 0 74 24" fill="none" stroke="#d9b26a" stroke-width="3.4"/>
     <path d="M36 26 C40 14 58 14 64 24" fill="none" stroke="#3a1d12" stroke-width="8" stroke-linecap="round"/><path d="M36 26 C40 14 58 14 64 24" fill="none" stroke="#ffd84a" stroke-width="4.4" stroke-linecap="round"/>
     <path d="M18 26 H82 L76 54 H24Z" fill="#d9b26a" stroke="#3a1d12" stroke-width="3.2" stroke-linejoin="round"/>
     <path d="M22 35 H79 M24 45 H77 M32 26 L36 54 M46 26 L48 54 M60 26 L60 54 M72 26 L68 54" stroke="#9c7434" stroke-width="2.2"/>`][v];
  return `<g transform="translate(${x*CS},${y*CS})"><ellipse cx="50" cy="95" rx="44" ry="5" fill="#000" opacity=".35"/><g transform="translate(50,95) scale(1.15) translate(-50,-95)">${caisse}${dessus}</g></g>`;
}

/* ---------- MURS QUI SE RACCORDENT (tunnels, Mafate) ----------
   À 50 % de densité, soixante galets identiques faisaient un papier peint (et
   leurs deux traits, des « visages tristes »). Chaque case bloquante regarde ses
   quatre voisines : côté voisin bloquant (ou bord du plateau), le mur va jusqu'au
   bord de la case et se soude ; côté libre, il s'arrête un peu avant, avec un coin
   arrondi si deux côtés libres se rencontrent. On lit alors des COULOIRS. */
function contourMur(x,y,o){
  const roc=o&&o.roc, bloque=(a,b)=>!roc||a<0||b<0||a>=(o.cols||1e9)||b>=(o.rows||1e9)||roc.has(a+','+b);
  const n=roc?bloque(x,y-1):false, e=roc?bloque(x+1,y):false, s=roc?bloque(x,y+1):false, w=roc?bloque(x-1,y):false;
  const m=7, l=w?0:m, r=e?100:100-m, t=n?0:m, b=s?100:100-m, R=16;
  const rNO=(!n&&!w)?R:0, rNE=(!n&&!e)?R:0, rSE=(!s&&!e)?R:0, rSO=(!s&&!w)?R:0;
  const d=`M${l+rNO} ${t} H${r-rNE} ${rNE?`Q${r} ${t} ${r} ${t+rNE}`:''} V${b-rSE} ${rSE?`Q${r} ${b} ${r-rSE} ${b}`:''} H${l+rSO} ${rSO?`Q${l} ${b} ${l} ${b-rSO}`:''} V${t+rNO} ${rNO?`Q${l} ${t} ${l+rNO} ${t}`:''}Z`;
  /* le contour sombre ne passe QUE sur les côtés libres : entre deux cases de
     mur, aucun trait — c'est ce qui les soude */
  let bord='';
  if(!n)bord+=`M${l+rNO} ${t} H${r-rNE} `;
  if(rNE)bord+=`M${r-rNE} ${t} Q${r} ${t} ${r} ${t+rNE} `;
  if(!e)bord+=`M${r} ${t+rNE} V${b-rSE} `;
  if(rSE)bord+=`M${r} ${b-rSE} Q${r} ${b} ${r-rSE} ${b} `;
  if(!s)bord+=`M${r-rSE} ${b} H${l+rSO} `;
  if(rSO)bord+=`M${l+rSO} ${b} Q${l} ${b} ${l} ${b-rSO} `;
  if(!w)bord+=`M${l} ${b-rSO} V${t+rNO} `;
  if(rNO)bord+=`M${l} ${t+rNO} Q${l} ${t} ${l+rNO} ${t} `;
  return {d,bord,n,e,s,w,l,r,t,b};
}
/* TUNNELS : des tunnels de lave — la roche de la galerie, en masse continue. */
function tunnelSVG(x,y,i,o){
  const c=contourMur(x,y,o), v=(x*7+y*13+i)%4;
  const fissures=['M24 30 L40 36 L46 52','M60 22 L66 40 L82 46','M30 64 L50 70 L58 84','M70 60 L62 76 L74 88'];
  let s=`<path d="${c.d}" fill="#3a3341"/>`;
  s+=`<path d="${fissures[v]} M${fissures[(v+2)%4].slice(1)}" fill="none" stroke="#28222e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  s+=`<g fill="#4a4252"><circle cx="${20+v*17}" cy="${18+((v*29)%60)}" r="5"/><circle cx="${80-v*13}" cy="${70-v*9}" r="4"/></g>`;
  /* lumière du haut : arête claire sur les côtés libres du haut, ombre en bas */
  if(!c.n)s+=`<path d="M${c.l+(c.w?0:14)} ${c.t+2} H${c.r-(c.e?0:14)}" stroke="#625870" stroke-width="5" stroke-linecap="round"/>`;
  if(!c.s)s+=`<path d="M${c.l+(c.w?0:14)} ${c.b-2} H${c.r-(c.e?0:14)}" stroke="#221d28" stroke-width="5" stroke-linecap="round"/>`;
  if(c.bord)s+=`<path d="${c.bord}" fill="none" stroke="#0c0a10" stroke-width="3" stroke-linecap="round"/>`;
  return `<g transform="translate(${x*CS},${y*CS})">${s}</g>`;
}
/* MAFATE : les remparts du cirque — falaise couverte de végétation, crête verte. */
function rempartSVG(x,y,i,o){
  const c=contourMur(x,y,o), v=(x*7+y*13+i)%3;
  let s=`<path d="${c.d}" fill="#4e4a3c"/>`;
  /* stries verticales de la falaise */
  const xs=[[22,46,70],[30,54,78],[18,40,64]][v];
  s+=xs.map((a,k)=>`<path d="M${a} ${c.t+10} L${a+3} ${c.b-8}" stroke="#3a3729" stroke-width="3" stroke-linecap="round"/>`).join('');
  /* végétation accrochée à la paroi */
  s+=`<g fill="#3f7a3a">${[[30,58,9],[66,44,8],[50,78,7]].map(([a,b,r],k)=>((k+v)%3)?`<circle cx="${a}" cy="${b}" r="${r}"/><circle cx="${a+7}" cy="${b+3}" r="${r-2}"/>`:'').join('')}</g>`;
  /* crête : le haut du rempart, couvert de forêt */
  if(!c.n){
    const L=c.l,R=c.r,T=c.t;
    s+=`<path d="M${L} ${T+20} ${Array.from({length:6},(_,k)=>{const xx=L+(R-L)*(k+0.5)/6;return `Q${xx} ${T-6+((k+v)%2)*4} ${(L+(R-L)*(k+1)/6).toFixed(1)} ${T+12+((k*3+v)%3)*3}`;}).join(' ')} V${T+24} H${L}Z" fill="#4f9a45" stroke="#1d3a17" stroke-width="2.4" stroke-linejoin="round"/>`;
  }
  if(!c.s)s+=`<path d="M${c.l+(c.w?0:14)} ${c.b-2} H${c.r-(c.e?0:14)}" stroke="#2a281f" stroke-width="5" stroke-linecap="round"/>`;
  if(c.bord)s+=`<path d="${c.bord}" fill="none" stroke="#14130d" stroke-width="3" stroke-linecap="round"/>`;
  return `<g transform="translate(${x*CS},${y*CS})">${s}</g>`;
}
const ROCHES=[
  `M18 78 Q8 52 26 38 Q34 16 56 22 Q82 18 84 46 Q94 66 76 78 Q50 92 18 78 Z`,
  `M14 74 Q10 44 34 34 Q44 12 66 24 Q90 28 82 54 Q88 76 62 80 Q34 90 14 74 Z`,
  `M20 80 Q6 58 22 42 Q28 20 52 20 Q78 14 82 42 Q96 60 78 76 Q52 94 20 80 Z`];
function rockSVG(x,y,i){
  const px=x*CS,py=y*CS,v=(x*7+y*13+i)%3;
  return `<g transform="translate(${px},${py})"><path d="${ROCHES[v]}" fill="#3c3a45" stroke="#262430" stroke-width="3"/>
    <path d="M32 44 L44 52 M52 40 L62 50" stroke="#57545f" stroke-width="4" stroke-linecap="round"/>
    <path d="M40 64 L52 68" stroke="#211f2a" stroke-width="4" stroke-linecap="round"/></g>`;
}
/* Fougères arborescentes — les obstacles de LA FORÊT (choix de Gwenael, 15/08 :
   « ce qui cache le soleil, ce serait des fougères »). Le fanjan des Hauts. Même
   silhouette de galet que la roche, donc la lecture du plateau ne change pas d'un
   pixel : seule la peau change — vert de sous-bois, et cinq frondes qui s'ouvrent
   en éventail depuis le pied. Même principe que corailSVG au lagon et canneSVG à
   la canne : re-peau des obstacles monde par monde (pilier Habiller). */
function fougereSVG(x,y,i,o={}){
  const px=x*CS,py=y*CS,v=(x*7+y*13+i)%3;
  const cx=50+[0,3,-3][v], cy=52;
  /* le pied et le TRONC : c'est ce qui fait la fougère ARBORESCENTE et pas un
     buisson (œil de Gwenael) — un stipe fibreux droit, marqué des cicatrices des
     frondes tombées, et la couronne posée à son sommet. */
  let bas=`<ellipse cx="${cx}" cy="94" rx="23" ry="6.5" fill="#1f3d22"/>`+
    `<path d="M${cx-7.5} 97 L${cx-5} 54 L${cx+5} 54 L${cx+7.5} 97 Z" fill="#5a4327" stroke="#2c1e0d" stroke-width="2.5" stroke-linejoin="round"/>`;
  for(let k=0;k<5;k++)
    bas+=`<path d="M${cx-4.4} ${61+k*7.2} q4.4 3.2 8.8 0" fill="none" stroke="#2c1e0d" stroke-width="1.7" opacity=".75"/>`;
  /* sept frondes en éventail : elles montent, s'ouvrent, et RETOMBENT au bout —
     d'autant plus qu'elles partent à l'horizontale. Folioles peintes sous la
     nervure pour que celle-ci reste franche. */
  const N=9,L=42;
  let fol='',nerv='';
  for(let k=0;k<N;k++){
    const a=Math.PI*(0.04+0.92*k/(N-1)),ux=Math.cos(a),uy=-Math.sin(a);
    const x2=cx+ux*L, y2=cy+uy*L+14*Math.abs(ux);
    const x1=cx+ux*L*0.45, y1=cy+uy*L*0.75;
    const B=t=>[(1-t)*(1-t)*cx+2*(1-t)*t*x1+t*t*x2,(1-t)*(1-t)*cy+2*(1-t)*t*y1+t*t*y2];
    const D=t=>[2*(1-t)*(x1-cx)+2*t*(x2-x1),2*(1-t)*(y1-cy)+2*t*(y2-y1)];
    nerv+=`<path d="M${cx} ${cy} Q${x1.toFixed(1)} ${y1.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="#2f6b34" stroke-width="3.2" stroke-linecap="round"/>`;
    for(const t of [0.26,0.44,0.6,0.75,0.88]){
      const[bx,by]=B(t),[gx,gy]=D(t),n=Math.hypot(gx,gy)||1;
      const tx=gx/n,ty=gy/n,l=7.8*(1-t)+2.4;
      /* les folioles ne sont pas perpendiculaires : elles balaient vers la POINTE,
         c'est ce qui distingue une fronde d'un peigne */
      for(const s of [1,-1]){
        const vx=-ty*s+tx*0.62, vy=tx*s+ty*0.62, m=Math.hypot(vx,vy)||1;
        fol+=`<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${(bx+vx/m*l).toFixed(1)}" y2="${(by+vy/m*l).toFixed(1)}" stroke="#4a9c46" stroke-width="2.3" stroke-linecap="round"/>`;
      }
    }
  }
  /* lot « décors » : la couronne « respire » (±1,6°) autour du haut du stipe —
     le dessin, lui, est celui du 16/08, la référence. */
  return `<g transform="translate(${px},${py})">${bas}<g${animAttr(o.anim,'a-respire',i,5.2)}>${pivotSVG(cx,cy,60)}${fol}${nerv}</g></g>`;
}
/* ---------- LA VIEILLE USINE : un tonneau de sirop, une pile de sacs de sucre, un vieil engrenage ---------- */
function usineSVG(x,y,i){
  const v=(x*7+y*13+i)%3;let s='<ellipse cx="50" cy="93" rx="40" ry="6" fill="#000" opacity=".4"/>';
  if(v===0)s+=`<path d="M24 12 H76 Q90 52 76 92 H24 Q10 52 24 12Z" fill="#a8662f" stroke="#3a1f0c" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M38 13 Q30 52 38 91 M50 13 V91 M62 13 Q70 52 62 91" fill="none" stroke="#7a4620" stroke-width="2.6"/>
    <path d="M20 26 H80 M15 52 H85 M20 78 H80" stroke="#3a1f0c" stroke-width="9"/><path d="M21 26 H79 M16 52 H84 M21 78 H79" stroke="#9aa3ad" stroke-width="4.6"/>
    <path d="M30 17 Q24 34 24 46" fill="none" stroke="#e0a468" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>`;
  else if(v===1){const sac=(X,Y,l)=>`<path d="M${X} ${Y+6} Q${X-3} ${Y+18} ${X+2} ${Y+32} Q${X+l/2} ${Y+36} ${X+l-2} ${Y+32} Q${X+l+3} ${Y+18} ${X+l} ${Y+6} Q${X+l/2} ${Y-1} ${X} ${Y+6}Z" fill="#e9d9b4" stroke="#4a371b" stroke-width="3" stroke-linejoin="round"/><path d="M${X+4} ${Y+9} Q${X+l/2} ${Y+4} ${X+l-4} ${Y+9}" fill="none" stroke="#fff7df" stroke-width="2.6" stroke-linecap="round"/><rect x="${X+l/2-9}" y="${Y+13}" width="18" height="12" rx="2" fill="#c6483a"/>`;
    s+=sac(9,58,40)+sac(51,58,40)+sac(29,30,42)+`<path d="M40 30 L36 14 Q50 22 64 14 L60 30Z" fill="#e9d9b4" stroke="#4a371b" stroke-width="3" stroke-linejoin="round"/><path d="M39 27 H61" stroke="#c6483a" stroke-width="4" stroke-linecap="round"/>`;}
  else s+=engrenage(50,50,43,10,'#8b95a1','#262b33',3.4)+`<circle cx="50" cy="50" r="24" fill="none" stroke="#6a737e" stroke-width="4"/><path d="M50 15 A35 35 0 0 0 18 40" fill="none" stroke="#cfd6dd" stroke-width="3.4" stroke-linecap="round"/><g fill="#b0672f"><circle cx="50" cy="26" r="3.4"/><circle cx="74" cy="50" r="3.4"/><circle cx="50" cy="74" r="3.4"/><circle cx="26" cy="50" r="3.4"/></g>`;
  return `<g transform="translate(${x*CS},${y*CS})">${s}</g>`;
}
/* ---------- DE LA VARIÉTÉ AU LAGON, EN FORÊT ET AU VOLCAN (25/12/2026) ----------
   Gwenael : « les arbres, ils sont tous pareils ». Trois mondes répétaient un seul obstacle.
   La sorte ne dépend que de la CASE : le même niveau se dessine toujours pareil, et poser une
   pièce ne change rien. Deux cases sur cinq gardent le dessin d'origine. Les nouveaux dessins
   ne bougent pas : aucune animation de plus (vieil iPad). */
const sorteObstacle=(x,y)=>(x*3+y*5+(x*y)%4)%5;
const ROND='stroke-linejoin="round" stroke-linecap="round"';
const caseObst=(x,y,s)=>`<g transform="translate(${x*CS},${y*CS})">${s}</g>`;
/* LAGON : corail massif (Porites), violet ou jaune, et le corail branchu en turquoise */
const porites=(x,y,k)=>{const [c,h,d,t]=k?['#8f7bd0','#c3b4f2','#5f4c9e','#2b2050']:['#e2b84a','#f8df8e','#a87a24','#4e3216'];
 return caseObst(x,y,`<ellipse cx="50" cy="92" rx="47" ry="8" fill="#e9d9a6" opacity=".3"/>
 <path d="M4 93 C-2 72 8 58 20 56 C18 34 36 22 52 26 C70 18 86 34 83 52 C98 58 102 78 96 93Z" fill="${c}" stroke="${t}" stroke-width="3.6" ${ROND}/>
 <path d="M20 56 C28 52 38 56 40 66 M83 52 C74 50 64 54 62 64 M40 66 C46 60 56 60 62 64 M8 84 C20 76 32 78 40 88 M62 88 C70 76 86 76 94 84" fill="none" stroke="${d}" stroke-width="3.4" ${ROND}/>
 <path d="M29 42 C32 34 40 31 47 33 M62 33 C68 31 74 35 76 41 M13 68 C15 64 19 63 23 64" fill="none" stroke="${h}" stroke-width="4.6" ${ROND}/>
 <g fill="${h}" opacity=".85">${[[38,46],[50,44],[60,48],[48,54],[70,46],[22,72],[30,69],[50,74],[60,78],[78,66],[86,70],[72,68],[48,86],[56,88]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="2.3"/>`).join('')}</g>`)};
const TURQUOISE={'#ff7f73':'#35b3b8','#ffb3a6':'#9be8e2','#ffe2d8':'#f0fff9','#4e1a29':'#0c3a44','#d6a446':'#c98a6b','#8a5f22':'#8a4f38'};
const lagonSVG=(x,y,i,o)=>{const v=sorteObstacle(x,y);
  if(v===1||v===4)return porites(x,y,v===1);
  const c=corailSVG(x,y,i,o);return v===3?c.replace(/#[0-9a-f]{6}/g,h=>TURQUOISE[h]||h):c;};
/* FORÊT : le tamarin des Hauts, au tronc tordu et aux barbes de lichen, et le rocher moussu */
const boule=(cx,cy,r,c)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`;
const tamarin=(x,y,m)=>{const b=[[24,34,15],[42,22,17],[63,24,17],[79,36,14],[52,36,17],[33,42,12],[70,44,12]];
 return caseObst(x,y,`<ellipse cx="50" cy="94" rx="30" ry="6.500" fill="#1f3d22"/><g${m?' transform="translate(100,0) scale(-1,1)"':''}>
 <path d="M36 96 C46 84 60 78 54 64 C50 55 40 52 32 42 M54 66 C62 58 66 52 72 42 M51 58 C52 50 52 44 52 36" fill="none" stroke="#241a10" stroke-width="13" ${ROND}/>
 <path d="M36 95 C46 84 60 78 54 64 C50 55 40 52 32 42 M54 66 C62 58 66 52 72 42 M51 58 C52 50 52 44 52 36" fill="none" stroke="#9b8a72" stroke-width="7.500" ${ROND}/>
 <path d="M41 90 C49 82 58 77 53 65" fill="none" stroke="#cdbfa6" stroke-width="2.200" ${ROND}/>
 ${b.map(q=>boule(q[0],q[1],q[2]+3,'#14301a')).join('')}${b.map(q=>boule(...q,'#5f8f4a')).join('')}
 ${b.map(q=>`<path d="M${q[0]-q[2]*.6} ${q[1]-q[2]*.2} A${q[2]*.75} ${q[2]*.75} 0 0 1 ${q[0]+q[2]*.3} ${q[1]-q[2]*.65}" fill="none" stroke="#9cc275" stroke-width="3.400" ${ROND}/>`).join('')}
 <path d="M44 74 q-3 7 -1 12 M57 74 q4 5 3 11 M28 50 q-2 6 0 11 M74 50 q2 6 0 12" stroke="#b9cf9a" stroke-width="2.200" fill="none" ${ROND}/></g>`)};
const rocherMoussu=(x,y)=>{const f=(cx,cy,l,s)=>{let q='';for(const a of [-1.15,-.6,0,.6,1.15]){const ex=cx+Math.sin(a)*l,ey=cy-Math.cos(a)*l*.9+Math.abs(a)*4;q+=`<path d="M${cx} ${cy} Q${cx+Math.sin(a)*l*.5} ${cy-l*.8} ${ex} ${ey}" fill="none" stroke="#14301a" stroke-width="8.500" ${ROND}/>`}
  for(const a of [-1.15,-.6,0,.6,1.15]){const ex=cx+Math.sin(a)*l,ey=cy-Math.cos(a)*l*.9+Math.abs(a)*4;q+=`<path d="M${cx} ${cy} Q${cx+Math.sin(a)*l*.5} ${cy-l*.8} ${ex} ${ey}" fill="none" stroke="${s}" stroke-width="4.600" ${ROND}/>`}return q};
 return caseObst(x,y,`<ellipse cx="50" cy="94" rx="44" ry="6" fill="#0c1a10" opacity=".7"/>${f(34,42,30,'#5fae4d')}${f(66,46,26,'#4a9c46')}
 <path d="M7 94 C4 74 14 58 26 52 C34 40 56 38 66 46 C84 48 96 68 93 94Z" fill="#6b6f66" stroke="#1a2119" stroke-width="3.400" ${ROND}/>
 <path d="M7 80 C6 62 18 54 27 51 C36 39 56 38 66 46 C82 48 94 62 93 78 C86 72 82 80 75 73 C69 68 64 78 57 71 C50 64 45 76 37 70 C29 65 24 80 17 74 C12 72 9 76 7 80Z" fill="#6da544" stroke="#24481d" stroke-width="2.600" ${ROND}/>
 <path d="M24 60 C31 52 42 47 53 48 M68 54 C76 56 82 61 85 66" fill="none" stroke="#a6d26c" stroke-width="3.600" ${ROND}/><path d="M28 84 l9 4 M60 84 l10 -3" stroke="#454a42" stroke-width="3.400" ${ROND}/>`)};
const foretSVG=(x,y,i,o)=>{const v=sorteObstacle(x,y);
  return v===1||v===4?tamarin(x,y,v===4):v===3?rocherMoussu(x,y):fougereSVG(x,y,i,o);};
/* VOLCAN : la lave cordée, figée en plis, et un petit cône à coulée */
const cordee=(x,y,m)=>{const f=(d,w,c)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${ROND}/>`;
 const plis=['M12 62 C24 74 36 60 50 70 C62 78 76 62 89 66','M9 74 C22 86 36 72 50 82 C64 90 78 75 93 78','M18 50 C28 61 40 48 52 57 C64 65 74 51 84 54','M29 39 C37 48 46 38 55 45 C62 50 70 42 76 43'];
 return caseObst(x,y,`<ellipse cx="50" cy="93" rx="46" ry="6" fill="#ff5a1f" opacity=".2"/><g${m?' transform="translate(100,0) scale(-1,1)"':''}>
 <path d="M5 92 C2 76 8 62 16 50 C22 36 34 24 50 25 C66 22 78 34 84 50 C94 62 99 78 95 92 C70 97 30 97 5 92Z" fill="#6b5b66" stroke="#0e0b0e" stroke-width="3.400" ${ROND}/>
 ${plis.map(d=>f(d,6.5,'#2c232b')).join('')}<g transform="translate(0,-6.500)">${plis.map(d=>f(d,2.8,'#a48f9b')).join('')}</g>
 ${f('M30 93 C34 88 42 91 47 90 M62 93 C68 90 74 91 78 89',3.6,'#ff6a1f')}</g>`)};
const cone=(x,y)=>caseObst(x,y,`<ellipse cx="50" cy="93" rx="46" ry="6" fill="#ff5a1f" opacity=".2"/>
 <path d="M5 93 L20 66 L30 36 L40 24 H61 L70 38 L82 68 L95 93Z" fill="#4a2a2a" stroke="#0e0b0e" stroke-width="3.400" ${ROND}/>
 <path d="M61 24 L70 38 L82 68 L95 93 H66 L60 60Z" fill="#331c1e"/><path d="M22 70 L33 40 M14 86 L22 72" stroke="#7d4a44" stroke-width="3.600" ${ROND}/>
 <ellipse cx="50.500" cy="25" rx="11.500" ry="4.600" fill="#ffd36a" stroke="#0e0b0e" stroke-width="2.600"/>
 <path d="M47 27 C44 42 56 48 50 62 C46 72 54 80 50 92" fill="none" stroke="#ff5f1a" stroke-width="7.500" ${ROND}/><path d="M47 28 C45 42 55 48 50 62 C47 72 53 80 50 90" fill="none" stroke="#ffd36a" stroke-width="2.600" ${ROND}/>`);
const volcanSVG=(x,y,i,o)=>{const v=sorteObstacle(x,y);
  return v===1||v===4?cordee(x,y,v===4):v===3?cone(x,y):basalteSVG(x,y,i,o);};
/* UNE SEULE table de peaux d'obstacles, où le jeu ET l'atelier puisent. Sans elle
   l'éditeur dérive en silence : il a dessiné les patates de corail du lagon en
   basalte pendant tout un lot, faute d'avoir été mis à jour en même temps.
   Depuis le lot « décors » (17/12/2026), chaque monde a la sienne ; le galet de
   basalte `rockSVG` ne reste qu'en repli pour un monde inconnu. */
const PEAUX={lagon:lagonSVG, canne:canneSVG, pitons:pitonSVG, foret:foretSVG, volcan:volcanSVG,
  soleils:nuageSVG, marche:marcheSVG, tunnels:tunnelSVG, mafate:rempartSVG, usine:usineSVG};
const obstacleSVG=w=>PEAUX[w]||(univers(w)?univers(w).obstacle:rockSVG);
/* La passe étroite : deux roches, et le rayon passe ENTRE elles. Sans `sens`, elle se
   traverse de gauche à droite (roches en haut et en bas) ; `sens:'v'`, de haut en bas
   (roches à gauche et à droite). La fraction s'y écrit alors empilée : elle ne tient pas
   en largeur sur une roche debout. */
/* Redessinée le 25/12/2026 (l'ancienne se lisait comme deux étiquettes grises) : deux
   mâchoires de pierre claire, un filet doré au bord de l'ouverture. */
function gateSVG(g){
  const px=g.x*CS,py=g.y*CS,E='#26222b';
  const gap=fwidth(g.max)+18;
  const h=Math.max(12,48-gap/2);
  const machoire=`<path d="M3 1 H97 L94 ${h*.55} L84 ${h} H16 L6 ${h*.55}Z" fill="#8d8799" stroke="${E}" stroke-width="3.4" stroke-linejoin="round"/>`+
    `<path d="M8 5 H92" stroke="#b9b3c6" stroke-width="4" stroke-linecap="round"/><path d="M17 ${h-1} H83" stroke="#ffc94d" stroke-width="5" stroke-linecap="round"/>`;
  const texte=(x,y,s,txt)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" font-weight="800" fill="#fff" stroke="${E}" stroke-width="5" paint-order="stroke">${txt}</text>`;
  const ecrit=g.disp?String(g.disp).replace(/[<&]/g,''):'';
  if(g.sens==='v'){
    const cx=(h/2).toFixed(1),[n,d]=g.max,s=h>=24?23:17,l=Math.min(h/2-3,11);
    const val=ecrit?texte(cx,66,17,ecrit):d===1?texte(cx,66,s+3,n):texte(cx,56,s,n)+`<line x1="${(h/2-l).toFixed(1)}" y1="61" x2="${(h/2+l).toFixed(1)}" y2="61" stroke="#fff" stroke-width="3"/>`+texte(cx,81,s,d);
    return `<g transform="translate(${px},${py})"><g transform="translate(0,100) rotate(-90)">${machoire}</g><g transform="translate(100,0) rotate(90)">${machoire}</g>${texte(cx,35,s,'≤')}${val}</g>`;
  }
  return `<g transform="translate(${px},${py})">${machoire}<g transform="translate(100,100) rotate(180)">${machoire}</g>${texte(50,h>=24?(h/2+7).toFixed(1):(h/2+5).toFixed(1),h>=24?25:19,'≤'+(ecrit||fstr(g.max)))}</g>`;
}
/* FRUITS PÉI redessinés (lot « lisibilité », 17/12/2026, d'après la maquette
   fruits-redessines.html de l'audit visuel). Constat : à 31-41 px de case, le
   letchi se lisait « fraise », la mangue « orange », l'ananas « œuf jaune », et
   le goyavier se confondait avec le letchi. Règles communes : un CONTOUR SOMBRE
   unique (#3a1d12) qui détache le fruit de tous les fonds ; trois aplats et un
   reflet, aucun détail de moins de 3 unités ; une silhouette qu'on reconnaît en
   ombre chinoise ; le pédoncule en haut (pivot du futur balancement).
   Pas de dégradé : un `url(#…)` vivrait dans le SVG du plateau, et les petits
   fruits des compteurs (ui.js, l'atelier) sont dessinés dans d'AUTRES SVG — un
   aplat marche partout. Même repère qu'avant (centre de la case, `translate(50,50)`),
   mêmes clés de type, même signature `(hit)` : moteur, compteurs et atelier
   n'ont rien à savoir. Tout tient entre -40 et +36, pour le compteur réduit. */
const CONTOUR='#3a1d12';
/* LETCHI DE LA RÉUNION (d'après les photos de l'office de tourisme, 17/12/2026) :
   une boule ronde rose-rouge couverte de petites bosses RONDES serrées (un grain
   fin, pas de pics), contour à peine bosselé, longues feuilles pointues vernies. */
function letchiRond(r,sombre){
  const f=v=>v.toFixed(1);
  const n=24;let d='';
  for(let k=0;k<n;k++){const a=2*Math.PI*k/n,b=a+Math.PI/n,a2=a+2*Math.PI/n;
    if(!k)d+=`M${f(Math.cos(a)*r)} ${f(Math.sin(a)*r)}`;
    d+=` Q${f(Math.cos(b)*(r+1.6))} ${f(Math.sin(b)*(r+1.6))} ${f(Math.cos(a2)*r)} ${f(Math.sin(a2)*r)}`;}
  d+='Z';
  /* petites bosses : réseau hexagonal, un seul chemin */
  const pas=r/3.6, rb=pas*0.42;let bos='';
  for(let j=-4;j<=4;j++)for(let i=-5;i<=5;i++){
    const h=Math.sin(i*12.9898+j*78.233)*43758.5453, q=h-Math.floor(h);
    const x=(i+(j%2?0.5:0))*pas+(q-.5)*pas*.25, y=j*pas*0.87+(((q*7)%1)-.5)*pas*.25;
    if(Math.hypot(x,y)>r-rb-0.8)continue;
    const rr=rb*(0.8+q*0.4);bos+=`M${f(x-rr)} ${f(y)} a${f(rr)} ${f(rr)} 0 1 0 ${f(2*rr)} 0 a${f(rr)} ${f(rr)} 0 1 0 ${f(-2*rr)} 0`;}
  const base=sombre?'#b02443':'#c92e4e', bosse=sombre?'#dd4a68':'#f0607c';
  return `<path d="${d}" fill="${base}" stroke="${CONTOUR}" stroke-width="2.6" stroke-linejoin="round"/>`+
    `<path d="${bos}" fill="${bosse}"/>`+
    `<path d="M${f(r*.05)} ${f(r*.95)} C${f(r*.7)} ${f(r*.75)} ${f(r*.98)} ${f(r*.2)} ${f(r*.9)} ${f(-r*.25)} C${f(r*.75)} ${f(r*.35)} ${f(r*.4)} ${f(r*.7)} ${f(-r*.25)} ${f(r*.88)}Z" fill="#7a0f24" opacity=".45"/>`+
    `<path d="M${f(-r*.62)} ${f(-r*.15)} Q${f(-r*.55)} ${f(-r*.62)} ${f(-r*.12)} ${f(-r*.72)}" fill="none" stroke="#ffd6dc" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>`;
}
/* une foliole de letchi : longue, étroite, pointue, vernie, nervure claire ; les
   fruits pendent au bout de fines tiges orangées ramifiées (photo de Saint-Benoît) */
function feuilleLetchi(x,y,ang,l,w,coul){
  const f=v=>v.toFixed(1);
  return `<g transform="translate(${x},${y}) rotate(${ang})"><path d="M0 0 C${f(l*.3)} ${f(-w)} ${f(l*.7)} ${f(-w*.8)} ${l} 0 C${f(l*.7)} ${f(w*.8)} ${f(l*.3)} ${f(w)} 0 0Z" fill="${coul}" stroke="${CONTOUR}" stroke-width="2" stroke-linejoin="round"/>`+
    `<path d="M1 0 L${f(l-3)} 0" stroke="#d4f0a8" stroke-width="1.3" stroke-linecap="round" opacity=".8"/></g>`;
}
/* une goyave : boule lisse et brillante, le CALICE séché en rosette brune au bout */
function goyave(cx,cy,r,coul){
  const k=r/15;
  return `<g transform="translate(${cx},${cy}) scale(${k})">`+
    `<path d="M0 -15 C11 -15 16 -7 16 2 C16 12 9 18 0 18 C-9 18 -16 12 -16 2 C-16 -7 -11 -15 0 -15Z" fill="${coul}" stroke="${CONTOUR}" stroke-width="${(3/k).toFixed(1)}"/>`+
    `<path d="M5 14 C11 11 14 5 14 -1 C10 6 6 10 -2 13Z" fill="#5a0a22" opacity=".5"/>`+
    `<g transform="translate(0,13)"><path d="M0 -5 C2.5 -5 3 -3 5 -2.5 C6.5 -0.5 5 1.5 4 3 C3 5 1 5 0 4.5 C-1 5 -3 5 -4 3 C-5 1.5 -6.5 -0.5 -5 -2.5 C-3 -3 -2.5 -5 0 -5Z" fill="#5a3a1e" stroke="${CONTOUR}" stroke-width="1.6" stroke-linejoin="round"/><circle r="1.8" fill="#2a1a0c"/></g>`+
    `<ellipse cx="-6" cy="-6" rx="3.6" ry="5.4" transform="rotate(25 -6 -6)" fill="#fff" opacity=".85"/></g>`;
}
/* écailles de l'ananas : deux familles de diagonales, coupées au bord du fruit
   (calcul fait une fois ici, sans clipPath — même raison que pour les dégradés) */
const ECAILLES_ANANAS=(()=>{
  const cy=8,rx=13.5,ry=17.5;let s='';
  for(const sens of [1,-1])for(const c of [-26,-14,-2,10,22]){
    /* droite y = sens*0.8*x + c, coupée par l'ellipse x²/rx² + (y-cy)²/ry² = 1 */
    const m=sens*0.8,k=c-cy,A=1/(rx*rx)+m*m/(ry*ry),B=2*m*k/(ry*ry),C=k*k/(ry*ry)-1,D=B*B-4*A*C;
    if(D<=0)continue;
    const x1=(-B-Math.sqrt(D))/(2*A),x2=(-B+Math.sqrt(D))/(2*A);
    s+=`<line x1="${x1.toFixed(1)}" y1="${(m*x1+c).toFixed(1)}" x2="${x2.toFixed(1)}" y2="${(m*x2+c).toFixed(1)}"/>`;
  }
  return `<g stroke="#a5561c" stroke-width="2.4" stroke-linecap="round">${s}</g>`;
})();
const cueilli=r=>`<circle r="${r}" fill="none" stroke="#ffc94d" stroke-width="4" opacity=".85"/>`;
const FRUITS={
 /* LETCHI (17/12/2026, retour de Gwenael : « chez nous il n'a pas de petits pics »,
    puis « que des letchis fermés »). Deux letchis péi l'un derrière l'autre, d'après
    les photos de La Réunion : ronds, rose-rouge, grain fin de petites bosses rondes,
    longues feuilles pointues. */
 letchi:hit=>`${hit?cueilli(38):''}<g transform="translate(0,6)">
   ${feuilleLetchi(-4,-30,-160,30,8,'#5aa83a')}
   ${feuilleLetchi(-4,-30,-135,22,7,'#7cc04a')}
   ${feuilleLetchi(4,-32,-20,30,8,'#4f9a35')}
   <path d="M4 -40 Q2 -32 -1 -26 M-1 -26 Q6 -20 10 -14 M-1 -26 Q-5 -16 -6 -6" fill="none" stroke="${CONTOUR}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
   <path d="M4 -40 Q2 -32 -1 -26 M-1 -26 Q6 -20 10 -14 M-1 -26 Q-5 -16 -6 -6" fill="none" stroke="#b5703a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
   <g transform="translate(11,-3) scale(1,1.07)">${letchiRond(13.5,true)}</g>
   <g transform="translate(-6,10) scale(1,1.07)">${letchiRond(16.5,false)}</g></g>`,
 /* MANGUE JOSÉ : la forme de HARICOT penché, verte en haut, jaune, rouge en bas —
    c'est tout ce qui la sépare d'une orange. Pas de feuille dressée. Les taches de
    couleur sont posées DANS la silhouette, puis le contour repasse par-dessus. */
 mangue:hit=>`
    ${hit?cueilli(36):''}
    <path d="M2 -24 Q4 -30 9 -31" fill="none" stroke="${CONTOUR}" stroke-width="5" stroke-linecap="round"/>
    <path d="M2 -24 Q4 -30 9 -31" fill="none" stroke="#7a5230" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M2 -24 C-16 -26 -26 -8 -22 8 C-18 24 -2 30 10 24 C22 18 22 6 14 -2 C8 -8 14 -20 2 -24Z" fill="#ffc43a"/>
    <path d="M2 -22 C-12 -24 -20 -12 -20 -4 C-12 -6 -4 -12 4 -20Z" fill="#8fc94a"/>
    <path d="M-12 18 C-4 26 6 26 12 22 C18 17 20 10 18 4 C12 12 2 18 -12 18Z" fill="#ef5a35"/>
    <path d="M2 -24 C-16 -26 -26 -8 -22 8 C-18 24 -2 30 10 24 C22 18 22 6 14 -2 C8 -8 14 -20 2 -24Z" fill="none" stroke="${CONTOUR}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-14 -4 C-14 -12 -9 -16 -4 -17" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" opacity=".9"/>`,
 /* GOYAVIER — le fruit de LA FORÊT (choix de Gwenael, 16/08). Revu le 17/12/2026 :
    deux petites goyaves lisses et brillantes, le CALICE séché en rosette brune posée
    à plat au bout (plus de couronne à pointes), feuilles opposées épaisses. */
 goyavier:hit=>`
    ${hit?cueilli(36):''}
    <path d="M0 -34 L0 -22 M0 -24 L-10 -14 M0 -24 L9 -10" fill="none" stroke="${CONTOUR}" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M0 -34 L0 -22 M0 -24 L-10 -14 M0 -24 L9 -10" fill="none" stroke="#8a6238" stroke-width="2" stroke-linecap="round"/>
    <path d="M-1 -30 C-8 -40 -24 -40 -30 -32 C-22 -25 -8 -25 -1 -30Z M1 -30 C8 -40 24 -40 30 -32 C22 -25 8 -25 1 -30Z" fill="#2f7d3a" stroke="${CONTOUR}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M-26 -32 Q-14 -33 -3 -30 M26 -32 Q14 -33 3 -30" fill="none" stroke="#8fd08a" stroke-width="1.4" stroke-linecap="round"/>
    ${goyave(11,0,12,'#8e1b3f')}
    ${goyave(-8,4,15,'#b0213e')}`,
 /* ANANAS VICTORIA : petit fruit trapu, COURONNE large et verte presque aussi haute
    que le corps, écailles en traits épais. */
 ananas:hit=>`
    ${hit?cueilli(38):''}
    <g stroke="#1f4d22" stroke-width="1.6" stroke-linejoin="round">
      <path d="M-2 -10 C-14 -18 -22 -24 -24 -30 C-14 -26 -6 -20 0 -12Z" fill="#3f9a45"/>
      <path d="M2 -10 C14 -18 22 -24 24 -30 C14 -26 6 -20 0 -12Z" fill="#3f9a45"/>
      <path d="M-3 -10 C-10 -21 -12 -30 -10 -37 C-4 -30 -1 -21 1 -12Z" fill="#5fbf55"/>
      <path d="M3 -10 C10 -21 12 -30 10 -37 C4 -30 1 -21 -1 -12Z" fill="#5fbf55"/>
      <path d="M-3 -10 C-3 -23 0 -33 0 -40 C3 -33 3 -23 3 -10Z" fill="#7ad36a"/>
    </g>
    <ellipse cx="0" cy="8" rx="15" ry="19" fill="#f5b93e"/>
    <ellipse cx="3" cy="14" rx="10" ry="11" fill="#d98a2b" opacity=".45"/>
    ${ECAILLES_ANANAS}
    <ellipse cx="0" cy="8" rx="15" ry="19" fill="none" stroke="${CONTOUR}" stroke-width="3"/>
    <path d="M-9 -2 Q-9 -8 -4 -10" fill="none" stroke="#fff6c8" stroke-width="2.6" stroke-linecap="round"/>`
};
function fruitSVG(type,x,y,hit,k){
  /* Lot « décors » : sur le plateau du jeu (et lui seul : `k` = rang du fruit),
     le fruit se balance de ±4° depuis sa queue. Il vit dans la couche jeu, refaite
     à chaque coup : le retard négatif calé sur l'horloge reprend le balancement là
     où il en était, au lieu de le relancer à zéro à chaque pièce posée. */
  if(k===undefined)return `<g transform="translate(${x*CS+50},${y*CS+50})">${(FRUITS[type]||(univers(type)||{}).fruit||FRUITS.letchi)(hit)}</g>`;
  const dur=3.6+(k%3)*0.4, r=-(((performance.now()/1000)+k*1.3)%dur);
  return `<g transform="translate(${x*CS+50},${y*CS+50})"><g class="anim a-fruit" style="animation-duration:${dur}s;animation-delay:${r.toFixed(2)}s">${pivotSVG(0,-34,72)}${(FRUITS[type]||(univers(type)||{}).fruit||FRUITS.letchi)(hit)}</g></g>`;
}
/* Badge du fruit à valeur (monde de la canne) : la fraction étagée qui dit quel
   rayon le cueille — seul un rayon de CETTE valeur le prend (même patron que le
   badge du soleil). Il se peint APRÈS les rayons, dans sa propre passe de redraw :
   un rayon qui traverse la case recouvre tout ce qui a été posé avant lui, et il
   mangeait le dénominateur (le douzième des « Deux chemins du sixième », seul fruit
   à valeur du jeu posé sur un rayon). Le CORPS du fruit, lui, reste sous le rayon
   comme les 135 fruits sans badge : la lumière passe dessus, c'est ainsi qu'on la
   voit le cueillir. */
function fruitValSVG(x,y,val){
  if(!val)return '';
  /* Agrandi au lot « lisibilité » (17/12/2026) avec les fruits : pastille de 19 → 23,
     chiffres de 15 → 19 (17 pour un nombre à deux chiffres, qui doit tenir dans le
     rond). Toujours peint DEVANT les rayons (contrôle T11). */
  const fs=(String(val[0]).length>1||String(val[1]).length>1)?17:19;
  return `<g class="fruitval" transform="translate(${x*CS+50},${y*CS+50})"><g transform="translate(25,-25)">`+
    `<circle r="23" fill="#fff3c4" stroke="#d99a2b" stroke-width="3.4"/>`+
    `<text y="-4" text-anchor="middle" font-size="${fs}" font-weight="900" fill="#7a4a12">${val[0]}</text>`+
    `<line x1="-10" y1="1.5" x2="10" y2="1.5" stroke="#7a4a12" stroke-width="2.8" stroke-linecap="round"/>`+
    `<text y="18.5" text-anchor="middle" font-size="${fs}" font-weight="900" fill="#7a4a12">${val[1]}</text></g></g>`;
}
/* Petit soleil de score (« étoile » du jeu) : disque doré à rayons, comme les soleils du plateau. */
function soleilIco(plein,taille=13){
  let rayons='';
  for(let a=0;a<8;a++){const th=a*Math.PI/4;
    rayons+=`<line x1="${12+Math.cos(th)*8.4}" y1="${12+Math.sin(th)*8.4}" x2="${12+Math.cos(th)*11}" y2="${12+Math.sin(th)*11}"/>`;}
  return plein
    ?`<svg class="sunico plein" width="${taille}" height="${taille}" viewBox="0 0 24 24" aria-hidden="true"><g stroke="#ffc94d" stroke-width="2.4" stroke-linecap="round">${rayons}</g><circle cx="12" cy="12" r="5.8" fill="#ffc94d"/></svg>`
    :`<svg class="sunico vide" width="${taille}" height="${taille}" viewBox="0 0 24 24" aria-hidden="true"><g stroke="#ffffff59" stroke-width="2" stroke-linecap="round">${rayons}</g><circle cx="12" cy="12" r="5.8" fill="none" stroke="#ffffff59" stroke-width="2"/></svg>`;
}
function soleilRang(pleins,total=3,taille=13){
  let s='';
  for(let i=0;i<total;i++)s+=soleilIco(i<pleins,taille);
  return s;
}
/* LE LIVRE DES COURS (24/12/2026, Gwenael : « on dirait un dossier, pas un livre » ; « le
   livre était vide et après le livre est plein … c'est bizarre que dans tous les autres
   niveaux il n'y ait pas ça »). Un seul dessin, dans tous les mondes, sur tout niveau qui
   apporte un cours : pages vides et pâles tant que le cours n'est pas gagné, livre en
   or, le même or que les petits soleils, dès qu'on peut le relire (un premier livre bleu et
   blanc « n'allait pas avec le thème »). Il remplace le badge « découverte » et l'ancien logo rond. */
function coursIco(plein=true,taille=28){
  const g='M16 6C12.8 3.4 7.6 2.7 3.4 3.6V19.6C7.6 18.7 12.8 19.4 16 22Z',
    d='M16 6C19.200 3.4 24.400 2.7 28.600 3.6V19.6C24.400 18.7 19.200 19.4 16 22Z';
  const cadre=`<svg class="coursico ${plein?'plein':'vide'}" width="${taille}" height="${(taille*.8125).toFixed(1)}" viewBox="0 0 32 26" aria-hidden="true">`;
  if(!plein)return cadre+`<path d="${g}${d}" fill="#ffc94d12" stroke="#ffe4c9a6" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
  return cadre+`<path d="M3.400 22.600C7.600 21.700 12.800 22.400 16 25C19.200 22.400 24.400 21.700 28.600 22.600" fill="none" stroke="#ffc94d" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${g}" fill="#ffc94d"/><path d="${d}" fill="#ffb347"/><path d="${g}${d}" fill="none" stroke="#ffc94d" stroke-width="1.200" stroke-linejoin="round"/>
    <path d="M16 6V22" stroke="#4a2358" stroke-width="1.500"/><path d="M6.800 8.500Q10 8.100 12.800 9.400M6.800 12Q10 11.600 12.800 12.900M6.800 15.500Q10 15.100 12.800 16.400M25.200 8.500Q22 8.100 19.200 9.400M25.200 12Q22 11.600 19.200 12.900M25.200 15.500Q22 15.100 19.200 16.400" fill="none" stroke="#4a2358" stroke-width="1.500" stroke-linecap="round"/></svg>`;
}
/* Espacement revu le 14/08 (œil de Gwenael) : la barre touchait le dénominateur —
   numérateur remonté, barre remontée et affinée, dénominateur descendu, sans
   toucher à la taille des chiffres (déjà petits sur téléphone).
   Écriture étagée sur le plateau (décision de Gwenael, 14/08, sur maquette) :
   les fractions des maisons et des rayons se dessinent numérateur / barre /
   dénominateur ; les autres écritures (1, 2, 0,5, 25 %…) restent telles quelles. */
/* MAISON ENTIÈRE, MUR AGRANDI (17/12/2026, choix de Gwenael entre quatre dessins).
   Le lot « lisibilité » avait agrandi la fraction en faisant de toute la façade une
   plaque sous un toit réduit à un bandeau : « on voit plus le toit, on voit plus que
   c'est une case créole ». On revient à la maison d'avant, ENTIÈRE (toit en pointe,
   lambrequins, murs), un peu plus grande dans sa case, sans porte ni fenêtre : tout
   le mur porte la fraction. Chiffres : 27 unités (19 avant, 1,4 fois plus hauts),
   24 pour deux chiffres. Le kiosque de la forêt suit le même patron. */
const largeurEm=txt=>[...txt].reduce((n,ch)=>n+(/\d/.test(ch)?.66:ch==='%'?.95:ch===','?.32:.22),0);
function beamLblSVG(id,x,y,val){
  if(val[1]===1||VIRGULE)return `<text class="beamlbl" data-seg="${id}" x="${x}" y="${y}" fill="${fcol(val)}">${fstr(val)}</text>`;
  const c=fcol(val), demi=(String(val[0]).length>1||String(val[1]).length>1)?18:13;
  /* Espacement de la fraction (15/08, œil de Gwenael — même défaut que sur les
     maisons le 14/08) : le dénominateur montait à 3 unités sous la barre quand le
     numérateur en avait 5,5 au-dessus, et le halo sombre de la barre (6 d'épaisseur)
     mangeait ce qui restait. Le dénominateur descend de 10 à 12,5 : les deux jours
     de part et d'autre de la barre s'équilibrent, taille des chiffres inchangée. */
  return `<g class="beamlbl" data-seg="${id}" fill="${c}">`+
    `<text x="${x}" y="${y-15}" style="font-size:23px">${val[0]}</text>`+
    `<line x1="${x-demi}" y1="${y-9.5}" x2="${x+demi}" y2="${y-9.5}" stroke="#101a33" stroke-width="6"/>`+
    `<line x1="${x-demi+1}" y1="${y-9.5}" x2="${x+demi-1}" y2="${y-9.5}" stroke="${c}" stroke-width="2.8"/>`+
    `<text x="${x}" y="${y+12.5}" style="font-size:23px">${val[1]}</text></g>`;
}
/* Porte orientée : la case est CLÔTURÉE sur trois côtés (palissade bois, lisible :
   « on ne rentre pas par là ») et ouverte sur le côté `porte` (0 nord, 1 est,
   2 sud, 3 ouest). Les côtés clos bloquent comme une roche (engine.js, simulate).
   La flèche d'entrée dorée a été RETIRÉE le 15/08 (décision de Gwenael) : trois
   côtés fermés disent déjà par où l'on entre, et la flèche chargeait la case sans
   rien apprendre. On ne dessine donc que la clôture.
   Sortie en fonction le 16/08 : la clôture est du LANGAGE, pas de la décoration —
   elle doit être identique au pixel quelle que soit la peau du monde. */
function porteSVG(t){
  if(t.porte===undefined)return '';
  /* LOT P (16/08) : le dessin vit dans engine.js (`palissadeSVG`), et le point de
     cours des portes s'en sert aussi. Un seul dessin, deux endroits — demande de
     Gwenael après avoir zoomé sur une capture et vu que l'ancienne clôture, trois
     barres qui débordaient et se recouvraient, était mal dessinée dans les angles. */
  return `<g class="tporte">`+palissadeSVG(t.porte)+`</g>`;
}
/* CASES PAR MONDE (18/12/2026, demande de Gwenael : « il faudra vraiment varier les
   maisons », d'après de vraies photos de La Réunion). La forêt garde son kiosque, les
   pitons (le cirque de Cilaos) la maison rose « Villa Soledad ». Toutes les cases ont
   le MÊME cadre : mur 8–92 × 47–93, et la fraction sur la même PLAQUE CLAIRE et unie
   (règle de lisibilité du 18/12) ; seuls le toit, les couleurs et les ouvertures sur
   les côtés changent. Une écriture large (0,25, 50 %…) efface portes et fenêtres. */
function caseMonde(monde,lit,ouvre){
  const cl=(a,b)=>lit?b:a;
  /* morceaux communs */
  const planches=(c,op)=>{let q='';for(let y=52;y<=90;y+=5)q+=`<line x1="9" y1="${y}" x2="91" y2="${y}" stroke="${c}" stroke-opacity="${op}" stroke-width="1"/>`;return q;};
  const vitre=(x,y,w,h,cadre,c=2,l=2)=>{let q=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="#eef2f4" stroke="${cadre}" stroke-width="1.8"/><rect x="${x+1.5}" y="${y+1.5}" width="${w-3}" height="${h-3}" fill="#5f7480"/>`;
    for(let i=1;i<c;i++)q+=`<line x1="${x+w*i/c}" y1="${y+1}" x2="${x+w*i/c}" y2="${y+h-1}" stroke="#eef2f4" stroke-width="1.2"/>`;
    for(let j=1;j<l;j++)q+=`<line x1="${x+1}" y1="${y+h*j/l}" x2="${x+w-1}" y2="${y+h*j/l}" stroke="#eef2f4" stroke-width="1.2"/>`;return q;};
  /* volets ouverts de part et d'autre d'une fenêtre ; z = planches en Z (Sud sauvage) */
  const volets=(x,y,w,h,c,trait,z)=>`<rect x="${x-5.5}" y="${y}" width="5" height="${h}" fill="${c}" stroke="${trait}" stroke-width="1.2"/><rect x="${x+w+0.5}" y="${y}" width="5" height="${h}" fill="${c}" stroke="${trait}" stroke-width="1.2"/>`+
    (z?`<path d="M${x-5.5} ${y+h-2} L${x-0.5} ${y+2} M${x+w+0.5} ${y+h-2} L${x+w+5.5} ${y+2}" fill="none" stroke="${trait}" stroke-width="1.2"/>`:'');
  const porte=(x,y,w,h,c,trait)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${c}" stroke="${trait}" stroke-width="1.8"/><line x1="${x+w/2}" y1="${y+1}" x2="${x+w/2}" y2="${y+h-1}" stroke="${trait}" stroke-width="1.1"/><circle cx="${x+w/2-2}" cy="${y+h*0.55}" r="1" fill="${trait}"/>`;
  const plaque=(trait)=>ouvre?`<rect class="plaque" x="28.5" y="47.5" width="43" height="49" rx="3.5" fill="${cl('#fff7ea','#fffdf6')}" stroke="${trait}" stroke-width="1.8"/>`
    :`<rect class="plaque" x="12" y="50" width="76" height="42" rx="3.5" fill="${cl('#fff7ea','#fffdf6')}" stroke="${trait}" stroke-width="1.8"/>`;
  const sol=c=>`<rect x="5" y="93" width="90" height="4" rx="1" fill="${c}"/>`;
  /* lambrequins : festons sous l'avant-toit */
  const lambrequins=(x1,x2,y,c,trait)=>{let q='';for(let x=x1;x<x2-0.1;x+=6)q+=`<path d="M${x} ${y} h6 v2.4 q-1.5 3 -3 3 q-1.5 0 -3 -3 Z" fill="${c}" stroke="${trait}" stroke-width=".8"/>`;return q;};
  let s='';
  if(monde==='lagon'){
    /* case du bord de mer (Saint-Leu, Saint-Gilles) : murs blancs, toit de tôle rouge à
       quatre pans, lambrequins blancs, porte et volets bleu lagon */
    const T='#5b6b78', M=cl('#f4f1e8','#ffffff'), toit=cl('#c9473d','#e0675c');
    s=`<polygon points="4,40 24,13 76,13 96,40" fill="${toit}" stroke="#7a2a24" stroke-width="2.4" stroke-linejoin="round"/>`+
      `<line x1="24" y1="13" x2="76" y2="13" stroke="#7a2a24" stroke-width="3" stroke-linecap="round"/>`+
      `<path d="M14 40 L28 21 M86 40 L72 21" stroke="#7a2a24" stroke-opacity=".35" stroke-width="1.4"/>`+
      `<rect x="8" y="40" width="84" height="53" fill="${M}" stroke="${T}" stroke-width="2.4"/>`+planches(T,.18)+
      lambrequins(6,94,40,'#ffffff',T)+
      (ouvre?porte(12,58,14,35,'#2f9fc0','#1d5f74')+vitre(76,58,10,16,'#1d5f74')+volets(76,58,10,16,'#2f9fc0','#1d5f74'):'')+
      sol('#c9b08a')+plaque(T);
  }else if(monde==='canne'){
    /* petite case des champs : murs jaunes, bandeau vert à losanges, toit à quatre pans
       gris foncé, volets verts (photos de cases jaune et vert, Hell-Bourg/Saint-André) */
    const T='#6b5a1e', M=cl('#f3d23c','#ffe36a'), V='#2e9a4a';
    s=`<polygon points="5,37 26,11 74,11 95,37" fill="${cl('#4f5357','#6a6f74')}" stroke="#2c2f33" stroke-width="2.4" stroke-linejoin="round"/>`+
      `<line x1="26" y1="11" x2="74" y2="11" stroke="#2c2f33" stroke-width="3" stroke-linecap="round"/>`+
      `<rect x="8" y="37" width="84" height="56" fill="${M}" stroke="${T}" stroke-width="2.4"/>`+
      `<rect x="8" y="37" width="84" height="10" fill="${V}" stroke="${T}" stroke-width="1.6"/>`;
    for(let x=16;x<=84;x+=17)s+=`<path d="M${x} 38.6 l6 3.4 l-6 3.4 l-6 -3.4 Z" fill="none" stroke="#f3d23c" stroke-width="1.3"/>`;
    s+=(ouvre?`<rect x="11" y="56" width="15" height="37" fill="${V}" stroke="#1f5f30" stroke-width="1.8"/><path d="M13 60 h11 M13 66 h11 M13 72 h11" stroke="#1f5f30" stroke-width="1"/>`+
      vitre(76,56,11,17,'#1f5f30')+volets(76,56,11,17,V,'#1f5f30'):'')+
      sol('#8d7a52')+plaque(T);
  }else if(monde==='volcan'){
    /* case des Hauts (Plaine des Cafres) : bois peint bleu nuit et blanc, toit de tôle
       rouge à deux pans, cheminée de tôle — il fait frais là-haut */
    const T='#1d2a3a', M=cl('#2f4a6b','#40618a');
    s=`<rect x="22" y="10" width="7" height="22" fill="#8c949b" stroke="#3a4148" stroke-width="1.6"/><rect x="20.5" y="8" width="10" height="3.5" rx="1" fill="#6f777e" stroke="#3a4148" stroke-width="1.2"/>`+
      `<circle cx="18" cy="5" r="3" fill="#dfe3e6" opacity=".55"/><circle cx="13.5" cy="2" r="2.3" fill="#dfe3e6" opacity=".4"/>`+
      `<polygon points="3,42 50,14 97,42" fill="${cl('#b8362f','#d24e46')}" stroke="#6b1d19" stroke-width="2.4" stroke-linejoin="round"/>`+
      `<path d="M27 28 L32 42 M50 14 L50 42 M73 28 L68 42" stroke="#6b1d19" stroke-opacity=".3" stroke-width="1.3"/>`+
      `<rect x="8" y="42" width="84" height="51" fill="${M}" stroke="${T}" stroke-width="2.4"/>`;
    for(let x=14;x<=86;x+=6)s+=`<line x1="${x}" y1="43" x2="${x}" y2="92" stroke="${T}" stroke-opacity=".35" stroke-width="1"/>`;
    s+=`<rect x="8" y="42" width="84" height="3" fill="#f2f2ee"/>`+
      (ouvre?porte(12,57,14,36,'#f2f2ee','#8a939b')+vitre(75,57,12,15,'#f2f2ee'):'')+
      sol('#5b4a3a')+plaque(T);
  }else if(monde==='soleils'){
    /* villa de Saint-Denis (rue de Paris) : blanche, toit gris à quatre pans, varangue à
       colonnes fines, barreau de fer forgé devant */
    const T='#6e7781', M=cl('#f6f4ee','#ffffff');
    s=`<polygon points="6,34 28,10 72,10 94,34" fill="${cl('#7d8790','#97a1aa')}" stroke="#3f464d" stroke-width="2.4" stroke-linejoin="round"/>`+
      `<line x1="28" y1="10" x2="72" y2="10" stroke="#3f464d" stroke-width="3" stroke-linecap="round"/>`+
      `<rect x="44" y="18" width="12" height="10" rx="5" fill="${M}" stroke="#3f464d" stroke-width="1.6"/><rect x="47" y="21" width="6" height="6" fill="#5b7381"/>`+
      `<rect x="4" y="34" width="92" height="7" rx="1.5" fill="${M}" stroke="${T}" stroke-width="2"/>`+
      `<rect x="8" y="41" width="84" height="52" fill="${M}" stroke="${T}" stroke-width="2.4"/>`;
    s+=`<rect x="8" y="41" width="84" height="5" fill="#000" opacity=".13"/>`;
    for(const x of [10,24,76,90])s+=`<rect x="${x-1.8}" y="41" width="3.6" height="52" fill="#ffffff" stroke="${T}" stroke-width="1.2"/>`;
    s+=(ouvre?vitre(14,58,7,22,'#7f9fb5',1,3)+vitre(79,58,7,22,'#7f9fb5',1,3):'')+
      `<rect x="5" y="87" width="90" height="6" fill="none"/>`;
    for(let x=8;x<=92;x+=4)if(x<28||x>72||!ouvre)s+=`<line x1="${x}" y1="86" x2="${x}" y2="93" stroke="#2d3238" stroke-width="1.2"/>`;
    s+=`<line x1="6" y1="86" x2="${ouvre?28:94}" y2="86" stroke="#2d3238" stroke-width="1.6"/>`+(ouvre?`<line x1="72" y1="86" x2="94" y2="86" stroke="#2d3238" stroke-width="1.6"/>`:'')+
      sol('#a5a29b')+plaque(T);
  }else if(monde==='marche'){
    /* boutik sinwa (boutique chinoise) : façade turquoise, toit de tôle rouge, enseigne,
       grands battants de bois ouverts, cageot de fruits devant */
    const T='#1d5a5c', M=cl('#33b3a8','#52d0c4');
    s=`<polygon points="4,30 18,13 82,13 96,30" fill="${cl('#b44a3c','#cf6252')}" stroke="#5e2018" stroke-width="2.4" stroke-linejoin="round"/>`+
      `<rect x="8" y="30" width="84" height="63" fill="${M}" stroke="${T}" stroke-width="2.4"/>`+
      `<rect x="20" y="33" width="60" height="10" rx="1.5" fill="#fff1c4" stroke="#8a2d22" stroke-width="1.6"/>`+
      `<path d="M27 38 h10 M41 38 h18 M63 38 h10" stroke="#c0392b" stroke-width="2.2" stroke-linecap="round"/>`+
      `<polygon points="5,44 95,44 92,50 8,50" fill="${cl('#d9d4c8','#eeeae0')}" stroke="#5e5a52" stroke-width="1.4"/><path d="M20 44 l-1 6 M35 44 l-.5 6 M50 44 v6 M65 44 l.5 6 M80 44 l1 6" stroke="#8c877d" stroke-width="1"/>`+
      (ouvre?`<rect x="10" y="49" width="17" height="44" fill="#3b2a1e"/><rect x="73" y="49" width="17" height="44" fill="#3b2a1e"/>`+
        `<rect x="10" y="49" width="7" height="44" fill="#a0703f" stroke="#5a3a1e" stroke-width="1.2"/><rect x="83" y="49" width="7" height="44" fill="#a0703f" stroke="#5a3a1e" stroke-width="1.2"/>`+
        `<rect x="14" y="83" width="12" height="9" fill="#c79a5b" stroke="#6b4a26" stroke-width="1.2"/><circle cx="17" cy="82" r="2.4" fill="#f39c12"/><circle cx="22" cy="81.5" r="2.4" fill="#e74c3c"/><circle cx="19.5" cy="79" r="2.2" fill="#f1c40f"/>`
        :'')+
      sol('#7d6f63')+plaque(T);
  }else if(monde==='tunnels'){
    /* case du Sud sauvage (Saint-Philippe, Sainte-Rose) : tôle crème, toit de tôle bleu
       ciel à quatre pans, volets rouges à planches en Z */
    const T='#7a6a4a', M=cl('#f1e6c4','#fff3d6');
    s=`<polygon points="4,40 26,12 74,12 96,40" fill="${cl('#7cc3e3','#9fd8f0')}" stroke="#2c5a70" stroke-width="2.4" stroke-linejoin="round"/>`;
    for(let x=10;x<=90;x+=6)s+=`<line x1="${x}" y1="39" x2="${50+(x-50)*0.6}" y2="13" stroke="#2c5a70" stroke-opacity=".25" stroke-width="1"/>`;
    s+=`<line x1="26" y1="12" x2="74" y2="12" stroke="#2c5a70" stroke-width="3" stroke-linecap="round"/>`+
      `<rect x="8" y="40" width="84" height="53" fill="${M}" stroke="${T}" stroke-width="2.4"/>`;
    for(let x=12;x<=88;x+=4)s+=`<line x1="${x}" y1="41" x2="${x}" y2="92" stroke="${T}" stroke-opacity=".2" stroke-width="1"/>`;
    s+=(ouvre?`<rect x="12" y="57" width="14" height="36" fill="#c7372f" stroke="#7a1d18" stroke-width="1.8"/><path d="M12 61 H26 M12 88 H26 M13 88 L25 61" fill="none" stroke="#7a1d18" stroke-width="1.4"/>`+
      vitre(76,57,10,16,'#7a1d18')+volets(76,57,10,16,'#c7372f','#7a1d18',true):'')+
      sol('#2e2a2c')+plaque(T);
  }else if(monde==='mafate'){
    /* case d'îlet de Mafate : petite case de tôle verte, toit rouge à deux pans
       (comme les cases de la carte). Pas de panneau solaire : règle de SOLEY.md. */
    const T='#1e4a2e', M=cl('#58b06a','#74c985');
    s=`<polygon points="3,40 50,12 97,40" fill="${cl('#d8434f','#e8636d')}" stroke="#7a1e25" stroke-width="2.4" stroke-linejoin="round"/>`+
      `<path d="M50 12 L50 40" stroke="#7a1e25" stroke-opacity=".3" stroke-width="1.3"/>`+
      `<rect x="8" y="40" width="84" height="53" fill="${M}" stroke="${T}" stroke-width="2.4"/>`+planches(T,.25)+
      (ouvre?porte(12,58,14,35,'#fff6dc','#7a6a4a')+vitre(75,58,12,15,'#fff6dc'):'')+
      sol('#6b5a45')+plaque(T);
  }else if(monde==='usine'){
    /* atelier de briques, toit en dents de scie, cheminée */
    const T='#4a1f17',M=cl('#cc6a53','#cf6b52');
    s=`<rect x="76" y="3" width="12" height="36" fill="${cl('#b8604a','#b0563f')}" stroke="${T}" stroke-width="2"/><rect x="73.500" y="2" width="17" height="5" rx="1.500" fill="#d8c9b4" stroke="${T}" stroke-width="1.600"/>`+
      `<path d="M5 41 V20 L31 41 V20 L57 41 V20 L83 41 H95 V44 H5Z" fill="${cl('#98a3ae','#87929d')}" stroke="#23272c" stroke-width="2.400" stroke-linejoin="round"/><path d="M8 27 V39 M34 27 V39 M60 27 V39" stroke="${cl('#8fa7b5','#ffe9a3')}" stroke-width="3.600" stroke-linecap="round"/>`+
      `<rect x="8" y="42" width="84" height="51" fill="${M}" stroke="${T}" stroke-width="2.400"/>`;
    for(let y=48,k=0;y<92;y+=6,k++){s+=`<line x1="9" y1="${y}" x2="91" y2="${y}" stroke="${T}" stroke-opacity=".35" stroke-width="1"/>`;for(let x=k%2?14:20;x<91;x+=12)s+=`<line x1="${x}" y1="${y-6}" x2="${x}" y2="${y}" stroke="${T}" stroke-opacity=".28" stroke-width="1"/>`;}
    if(ouvre)s+=[12,75].map(x=>`<path d="M${x} 92 V64 Q${x+6.500} 54 ${x+13} 64 V92Z" fill="${cl('#2b2320','#ffd774')}" stroke="${T}" stroke-width="1.800"/><path d="M${x+6.500} 59 V92 M${x} 72 H${x+13} M${x} 82 H${x+13}" stroke="${T}" stroke-width="1.300"/>`).join('');
    s+=`<rect x="5" y="93" width="90" height="4" rx="1" fill="#6f5a48"/>`+plaque(T);
  }else if(univers(monde)){
    s=univers(monde).maison(lit,ouvre)+plaque(univers(monde).trait);
  }else return '';
  return `<g class="casemonde cm-${monde}">${s}</g>`;
}
/* lettres des cases : A à F dans le jeu (six maisons au plus), mais l'atelier du
   professeur en accepte davantage ; au-delà de F, la 7e affichait « undefined »
   (audit Codex 18/12) */
const LETTRES_CASES='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/* LA CASE DIT SI LE RAYON EST BON (23/12/2026, demande de Gwenael : « je sais pas comment
   on peut faire qu'on voit mieux qu'un rayon est refusé », sans que ce soit trop accentué).
   Son choix, après deux essais : la case est un peu SOMBRE tant qu'elle n'a pas SON rayon et
   S'ÉCLAIRCIT quand elle l'a, « et c'est tout » (ni halo, ni pastille ✓ ✕ : « c'est pas
   joli »). Derrière elle, un cercle ROUGE qui reste tant que le mauvais rayon est là, ou un
   cercle VERT qui clignote doucement tant que la case est servie (24/12/2026 : il
   s'effaçait, « c'est peut-être pas assez visible »). Au mauvais rayon, la maison fait non une fois. Pour un élève
   daltonien : claire, cercle qui clignote = servie ; sombre et cerclée = refusée ; sombre sans cercle = rien reçu. */
const versHex=n=>Math.round(n).toString(16).padStart(2,'0');
function eteindre(svg){
  return svg.replace(/<[^>]+>/g,b=>{
    const k=/class="(plaque|murclair)"/.test(b)?.14:.36;   /* la fraction garde un fond clair */
    return b.replace(/#([0-9a-f]{6})/gi,(_,h)=>'#'+[0x16,0x1a,0x30].map((n,i)=>
      versHex(parseInt(h.slice(2*i,2*i+2),16)*(1-k)+n*k)).join(''));
  });
}
/* Le « non » ne paraît que si la réponse d'une case CHANGE ; le cercle vert reste. Le plateau
   se redessine à chaque geste : leur âge est repris (retard négatif), ils ne recommencent
   pas. Les cercles verts battent ensemble, depuis la dernière case servie. Jamais à la victoire : la cérémonie se raconte par les seules maisons qui s'éclairent. */
const SIGNE_MS=2200;               /* temps pendant lequel le « non » peut être repris */
let signesVus=null;                /* remis à null par openLevel */
function signesCases(sim){
  const avant=signesVus, t=Date.now();
  signesVus=sim.stats.map((st,i)=>{
    const cle=st.st+(st.got?st.got.join('/'):''), v=avant&&avant[i];
    return v&&v.cle===cle?v:{cle,t};
  });
  const servie=Math.max(...sim.stats.map((st,i)=>st.st==='ok'?signesVus[i].t:0));
  return sim.stats.map((st,i)=>{
    const ok=st.st==='ok', age=Math.max(0,t-(ok?servie:signesVus[i].t));
    return sim.win||st.st==='none'||(!ok&&age>=SIGNE_MS)?null:{ok,age};
  });
}
function targetSVG(t,stat,label='',index='',monde='',signe=null){
  const px=t.x*CS,py=t.y*CS;
  const lit=!!stat&&stat.st==='ok';
  const txt=t.disp||fstr(t.need);
  const badge=label?`<circle cx="80" cy="20" r="17" fill="#101a33" stroke="#ffc94d" stroke-width="3"/><text x="80" y="28.5" text-anchor="middle" font-size="24" font-weight="900" fill="#fff3c4">${label}</text>`:'';
  /* Une écriture large (0,25 ; 0,5 ; 25 %…) prend toute la largeur du mur : la case
     garde alors sa façade sans porte ni fenêtre, pour que rien ne passe sous les chiffres.
     Une case à entrée orientée (palissade) n'a pas non plus de porte de façade : la seule
     entrée qui se lit est le côté ouvert de la palissade (contre-avis du 18/12). */
  const lib=txt.replace(/ /g,'\u202f'), ouvre=t.porte===undefined&&(/^\d+\/\d+$/.test(txt)||Math.min(34,64/largeurEm(lib))*largeurEm(lib)<=44);
  /* le dessin de la case, dans ses couleurs du jour (lit=false) ou éclaircies (lit=true) */
  const dessin=lit=>{
  let habit;
  if(monde==='foret'){
    const mur=`<rect class="murclair" x="14" y="46" width="72" height="50" rx="5" fill="${lit?'#fff4dd':'#f0e3cd'}" stroke="#8a6b4a" stroke-width="3"/>`;
    const bois=lit?'#a3703f':'#7a5230', toit=lit?'#8a5f39':'#6b4a2c';
    let bard='';
    for(let k=1;k<=3;k++){const yy=18+k*7.5, dx=(yy-12)*0.9;
      bard+=`<line x1="${28-dx}" y1="${yy}" x2="${72+dx}" y2="${yy}" stroke="#4a3220" stroke-width="1.6" opacity=".55"/>`;}
    habit=`<rect x="10" y="42" width="8" height="54" rx="2" fill="${bois}" stroke="#3b2a17" stroke-width="2"/>`+
      `<rect x="82" y="42" width="8" height="54" rx="2" fill="${bois}" stroke="#3b2a17" stroke-width="2"/>`+mur+
      `<polygon points="4,44 28,10 72,10 96,44" fill="${toit}" stroke="#3b2a17" stroke-width="3" stroke-linejoin="round"/>`+
      bard+`<line x1="28" y1="10" x2="72" y2="10" stroke="#4a3220" stroke-width="3" stroke-linecap="round"/>`;
  }else if(!(habit=caseMonde(monde,lit,ouvre))){
    /* CASE ROSE « VILLA SOLEDAD » (18/12/2026, choix de Gwenael). L'ancienne case au toit
       en pointe sur un mur étroit « faisait phallique » ; Gwenael a choisi de s'inspirer
       de la maison rose bien connue du centre de Cilaos (photo envoyée par lui) : façade
       rose en planches, haut plat à corniche foncée, frise ajourée, porte double et
       fenêtre grises à petits carreaux, perron de pierre. Plus de pointe en haut.
       Le centre du mur reste vide : la fraction s'y écrit comme avant (mêmes tailles). */
    const R=lit?'#ffd3df':'#f3a9bd', R2=lit?'#ffc0d0':'#e894ab', T='#9c5068', G='#7d8a94';
    const carreaux=(x,y,w,h,c,l)=>{
      let q=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="#eef2f4" stroke="${G}" stroke-width="2"/><rect x="${x+1.6}" y="${y+1.6}" width="${w-3.2}" height="${h-3.2}" fill="#5f7480"/>`;
      for(let i=1;i<c;i++)q+=`<line x1="${x+w*i/c}" y1="${y+1}" x2="${x+w*i/c}" y2="${y+h-1}" stroke="#eef2f4" stroke-width="1.3"/>`;
      for(let j=1;j<l;j++)q+=`<line x1="${x+1}" y1="${y+h*j/l}" x2="${x+w-1}" y2="${y+h*j/l}" stroke="#eef2f4" stroke-width="1.3"/>`;
      return q;};
    let frise=`<rect x="6" y="38.5" width="88" height="8.5" fill="${R2}" stroke="${T}" stroke-width="1.4"/>`;
    for(let x=10;x<=90;x+=8)frise+=`<path d="M${x} 39.6 l3.2 3.2 l-3.2 3.2 l-3.2 -3.2 Z" fill="none" stroke="${T}" stroke-width="1.1"/><circle cx="${x}" cy="42.8" r="0.9" fill="${T}"/>`;
    let planches='';for(let y=52;y<=90;y+=5)planches+=`<line x1="10" y1="${y}" x2="90" y2="${y}" stroke="${T}" stroke-opacity=".22" stroke-width="1"/>`;
    habit=`<g class="caserose">`+
      `<path d="M18 22 Q18 15 26 15 H74 Q82 15 82 22 Z" fill="${R}" stroke="${T}" stroke-width="2.2"/>`+
      `<rect x="7" y="21" width="86" height="14" rx="3" fill="${R}" stroke="${T}" stroke-width="2.4"/>`+
      `<rect x="45" y="25" width="10" height="4" rx="1" fill="#e9eef2" stroke="${T}" stroke-width="1"/>`+
      `<rect x="3" y="34" width="94" height="4.5" rx="1.6" fill="#7d3b4c"/>`+
      `<rect x="8" y="47" width="84" height="46" fill="${R}" stroke="${T}" stroke-width="2.6"/>`+planches+frise+
      /* porte double : carreaux en haut, panneaux en bas */
      (ouvre?`<rect x="12" y="56" width="16" height="37" rx="1" fill="#dfe5e9" stroke="${G}" stroke-width="2"/>`+carreaux(13.6,57.6,12.8,15,2,3)+
      `<line x1="20" y1="57" x2="20" y2="92" stroke="${G}" stroke-width="1.2"/><rect x="14.4" y="76" width="4.2" height="14" fill="none" stroke="#9aa6ae" stroke-width="1"/><rect x="21.4" y="76" width="4.2" height="14" fill="none" stroke="#9aa6ae" stroke-width="1"/>`+
      carreaux(72,55,16,22,2,3):'')+
      /* perron de pierre et une touffe du jardin créole */
      (ouvre?`<rect x="9" y="93" width="22" height="3.2" fill="#a9a39c" stroke="#6f6760" stroke-width="1.2"/><rect x="6" y="96" width="28" height="3" fill="#bdb7af" stroke="#6f6760" stroke-width="1.2"/><rect x="34" y="93" width="58" height="4" fill="#9a948d"/>`:`<rect x="6" y="93" width="88" height="4" fill="#9a948d"/>`)+
      (ouvre?`<path d="M88 95 q-6 -6 -10 -5 M88 95 q-2 -8 2 -11 M88 95 q5 -5 9 -4" stroke="#3f8f4a" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="90" cy="84" r="1.6" fill="#f2c94c"/>`:'')+
      /* PLAQUE CLAIRE sous la fraction (18/12/2026, Gwenael : « on voit mal la fraction
         écrite dessus … on voyait mieux avant ») : brun sur crème, comme l'ancienne case,
         et les planches roses ne passent plus derrière les chiffres. */
      (ouvre?`<rect class="plaque" x="28.5" y="47.5" width="43" height="49" rx="3.5" fill="${lit?'#fffdf6':'#fff7ea'}" stroke="${T}" stroke-width="1.8"/>`
            :`<rect class="plaque" x="12" y="50" width="76" height="42" rx="3.5" fill="${lit?'#fffdf6':'#fff7ea'}" stroke="${T}" stroke-width="1.8"/>`)+
      `</g>`;
  }
  return habit;};
  /* SOMBRE OU CLAIRE (23/12/2026, demande de Gwenael ; voir signesCases). Sans `stat`
     (icônes des ateliers), la case garde ses couleurs ordinaires. Une case servie porte
     ses DEUX dessins : la victoire (engine.js) l'éteint puis la rallume en ne touchant
     qu'à la classe `tlit`, c'est la feuille de style qui montre l'un ou l'autre. */
  const refus=!!stat&&(stat.st==='wrong'||stat.st==='multi');
  const habit=!stat?dessin(false):
    `<g class="nuit">${eteindre(dessin(false))}</g>`+(lit?`<g class="jour">${dessin(true)}</g>`:'');
  const retard=signe?` style="animation-delay:-${signe.age}ms"`:'', bouge=refus&&signe;
  const cercle=refus?`<circle class="cercle-non" cx="50" cy="54" r="53" fill="#ff3b2b" fill-opacity=".45" stroke="#ff4a38" stroke-width="7"/>`
    :signe?`<circle class="cercle-ok"${retard} cx="50" cy="54" r="53" fill="#39d98a" fill-opacity=".45" stroke="#39d98a" stroke-width="7"/>`:'';
  /* Lagon : la case pose sur un petit banc de sable entouré d'écume, pas sur l'eau
     (retour de Gwenael, 17/12/2026 : « les maisons sur l'eau, ça fait bizarre »). */
  const sable=monde==='lagon'?`<path d="M-3 98 C-3 74 20 66 50 66 C80 66 103 74 103 98 C90 103 70 104 50 104 C30 104 10 103 -3 98Z" fill="#d8f6f1" opacity=".5"/>`+
    `<path d="M1 96 C2 77 22 70 50 70 C78 70 98 77 99 96 C88 100 70 101 50 101 C30 101 12 100 1 96Z" fill="#f2d99a" stroke="#c49a55" stroke-width="2.4" stroke-linejoin="round"/>`+
    `<path d="M4 90 q3 -2 6 0 M90 88 q3 -2 6 0 M6 81 q2 -1.5 4 0" fill="none" stroke="#c9a15c" stroke-width="1.6" stroke-linecap="round"/>`:univers(monde)?univers(monde).socle:'';
  const m=txt.match(/^(\d+)\/(\d+)$/); let corps;
  if(m){const large=m[1].length>1||m[2].length>1, fs=large?24:27, demi=large?19:13;
    corps=`<g class="tneed"><text x="50" y="${large?69:70}" font-size="${fs}">${m[1]}</text>`+
      `<line x1="${50-demi}" y1="74.5" x2="${50+demi}" y2="74.5" stroke="#3b2a17" stroke-width="3" stroke-linecap="round"/>`+
      `<text x="50" y="${large?94:95}" font-size="${fs}">${m[2]}</text></g>`;}
  else{const aff=lib.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); const fs=Math.round(Math.min(34,64/largeurEm(lib))*10)/10;
    corps=`<text class="tneed" x="50" y="${(71+fs*0.36).toFixed(1)}" font-size="${fs}">${aff}</text>`;}
  return `<g transform="translate(${px},${py})" class="${lit?'tlit':''}" data-target="${index}">
    ${cercle}${sable}${porteSVG(t)}<g class="maison${bouge?' non':''}"${bouge?retard:''}>${habit}${corps}</g>${badge}
  </g>`;
}
/* LA VALEUR D'UN SOLEIL NE S'ÉCRIT QU'UNE FOIS (25/12/2026, Gwenael : « ce que j'aime pas,
   c'est la bille qui est dessus … on avait toujours écrit sur les rayons »). Dans le jeu, le
   nombre est sur le rayon, comme pour 1. La bille (`bille`) reste dans les deux ateliers, où
   l'on choisit la valeur, et dans le jeu si aucun rayon ne sort du soleil. */
const valeurSoleilR=v=>v[0]/v[1]>1?33:(v[0]/v[1]<1?21:27);
/* pièce collée au soleil : le nombre, un peu réduit, tient entre le disque et la pièce */
function valeurCollee(sg,sun){
  const d=(valeurSoleilR(sg.val)+59)/2+1, k=VIRGULE?.78:.9;
  return `<g transform="translate(${sun.x*CS+50+DX[sun.dir]*d},${sun.y*CS+50+DY[sun.dir]*d}) scale(${k})">${beamLblSVG(sg.id,0,9,sg.val)}</g>`;
}
function sunSVG(sun,monde='',bille=true){
  const px=sun.x*CS+50,py=sun.y*CS+50;
  const v=sun.val||[1,1];
  const big=v[0]/v[1]>1, small=v[0]/v[1]<1;
  const r=valeurSoleilR(v), r1=r+3, r2=r+15;
  let rays='';
  for(let a=0;a<8;a++){const th=a*Math.PI/4;
    rays+=`<line x1="${Math.cos(th)*r1}" y1="${Math.sin(th)*r1}" x2="${Math.cos(th)*r2}" y2="${Math.sin(th)*r2}" stroke="#ffc94d" stroke-width="${big?8:(small?5:6)}" stroke-linecap="round"/>`;}
  if(univers(monde))rays=univers(monde).rayons(r);
  const badge=bille&&(v[0]!==1||v[1]!==1)?
    (VIRGULE&&v[1]!==1
      ?`<g transform="translate(${r*0.85+6},${-r*0.85-6})"><circle r="23" fill="#fff3c4" stroke="#d99a2b" stroke-width="3.4"/>
     <text y="7.5" text-anchor="middle" font-size="22" font-weight="900" fill="#7a4a12">${fdec(v)}</text></g>`
      :v[1]===1
      ?`<g transform="translate(${r*0.85+4},${-r*0.85-2})"><circle r="20" fill="#fff3c4" stroke="#d99a2b" stroke-width="3"/>
     <text y="9.5" text-anchor="middle" font-size="27" font-weight="900" fill="#7a4a12">${v[0]}</text></g>`
      :`<g transform="translate(${r*0.85+6},${-r*0.85-6})"><circle r="23" fill="#fff3c4" stroke="#d99a2b" stroke-width="3.4"/>`+
     `<text y="-4" text-anchor="middle" font-size="19" font-weight="900" fill="#7a4a12">${v[0]}</text>`+
     `<line x1="-10" y1="1.5" x2="10" y2="1.5" stroke="#7a4a12" stroke-width="2.8" stroke-linecap="round"/>`+
     `<text y="18.5" text-anchor="middle" font-size="19" font-weight="900" fill="#7a4a12">${v[1]}</text></g>`):'';
  /* un disque jaune uni SOUS le dégradé : si le navigateur ne trouve pas #sungrad (identifiant
     en double, écran caché), le soleil reste jaune au lieu d'être vide (Gwenael, 23/12/2026) */
  return `<g transform="translate(${px},${py})">${rays}<circle r="${r}" fill="#ffc94d"/><circle r="${r}" fill="url(#sungrad)"/>
    <circle cx="${-r*0.3}" cy="${-r*0.15}" r="3.2" fill="#7a4a12"/><circle cx="${r*0.3}" cy="${-r*0.15}" r="3.2" fill="#7a4a12"/>
    <path d="M ${-r*0.33} ${r*0.3} Q 0 ${r*0.6} ${r*0.33} ${r*0.3}" fill="none" stroke="#7a4a12" stroke-width="3.5" stroke-linecap="round"/>
    ${univers(monde)&&univers(monde).parure?univers(monde).parure(r):''}${badge}</g>`;
}

function redraw(){
  const L=LV[cur],sim=simulate();
  const W=L.cols*CS,H=L.rows*CS;
  const bd=document.getElementById('board');
  bd.setAttribute('viewBox',`0 0 ${W} ${H}`);
  bd.style.aspectRatio=`${W} / ${H}`;
  /* DEUX COUCHES (lot « lisibilité », 17/12/2026 — prérequis des animations
     d'ambiance du lot suivant, qui ne sont PAS dans ce lot). Avant, chaque coup
     réécrivait TOUT le plateau (`innerHTML`), ce qui relance toute animation CSS
     à zéro : une canne qui ondule « sauterait » à chaque pièce posée.
     - Couche DÉCOR : `<g class="couche-decor">`, premier enfant du plateau —
       dégradés, fond, grille, obstacles, passes. Rien de ce qui la compose ne
       dépend d'un coup : elle n'est redessinée que si le plateau change (autre
       niveau, ou l'atelier qui déplace une roche), d'où la clé `cleDecor`.
     - Couche JEU : tout ce qui SUIT la couche décor — fruits (leur anneau de
       cueillette change), rayons, pièces, étiquettes, soleils, cases. Elle reste
       À PLAT, en enfants directs du plateau, et pas dans un groupe : le contrôle
       T11 lit l'ordre de peinture parmi les enfants directs (`g.fruitval` après
       le dernier `line.beam`), et la victoire (engine.js) cherche les rayons
       dans tout le plateau. Les fruits passent ainsi APRÈS les obstacles au lieu
       d'avant : ils ne partagent jamais une case, rien ne change à l'œil. */
  const cleDecor=JSON.stringify([L.w,L.cols,L.rows,L.rocks,L.gates||[]]);
  let decor=bd.querySelector(':scope > g.couche-decor');
  if(!decor||decor.__cle!==cleDecor){
    let d=`<defs><radialGradient id="sungrad" cx="50%" cy="42%">
      <stop offset="0%" stop-color="#fff3c4"/><stop offset="55%" stop-color="#ffc94d"/><stop offset="100%" stop-color="#ff9d3c"/>
    </radialGradient></defs>`;
    /* Lot « décors » : fond du monde, puis obstacles du monde. Budget : au plus
       ANIM_PLAFOND éléments animés en tout (fond + obstacles + fruits), et au plus
       un obstacle sur deux — les autres restent immobiles. Les tunnels n'animent
       aucun mur (la maçonnerie reste fixe, audit). */
    const fond=fondSVG(L.w,W,H,true);
    d+=fond;
    for(let i=1;i<L.cols;i++)d+=`<line class="gridline" x1="${i*CS}" y1="0" x2="${i*CS}" y2="${H}"/>`;
    for(let j=1;j<L.rows;j++)d+=`<line class="gridline" x1="0" y1="${j*CS}" x2="${W}" y2="${j*CS}"/>`;
    const obst=obstacleSVG(L.w), compte=t=>(t.match(/class="anim /g)||[]).length;
    let budget=ANIM_PLAFOND-compte(fond)-L.fruits.length;
    const o={roc:new Set(L.rocks.map(r=>r[0]+','+r[1])),cols:L.cols,rows:L.rows,anim:false};
    L.rocks.forEach((r,i)=>{
      let t='';
      if(i%2===0&&budget>0){t=obst(r[0],r[1],i,{...o,anim:true});
        if(compte(t)>budget)t='';else budget-=compte(t);}
      d+=t||obst(r[0],r[1],i,o);
    });
    (L.gates||[]).forEach(g=>{d+=gateSVG(g);});
    bd.innerHTML=`<g class="couche-decor">${d}</g>`;
    decor=bd.firstElementChild;
    decor.__cle=cleDecor;
  }else{
    while(decor.nextSibling)decor.nextSibling.remove();
  }
  let s='';
  const ftype=fruitDuMonde(L.w);
  L.fruits.forEach((f,k)=>{s+=fruitSVG(ftype,f[0],f[1],sim.fruits.has(f[0]+','+f[1]),k);});
  sim.segs.forEach(sg=>{
    const x1=(sg.x1+0.5)*CS,y1=(sg.y1+0.5)*CS,x2=(sg.x2+0.5)*CS,y2=(sg.y2+0.5)*CS;
    if(Math.abs(x1-x2)<1&&Math.abs(y1-y2)<1)return;
    const w=fwidth(sg.val),c=fcol(sg.val);
    s+=haloSVG(x1,y1,x2,y2,sg.val)+
      `<line class="beam" data-seg="${sg.id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`;
  });
  /* Les badges des fruits à valeur passent DEVANT les rayons (voir fruitValSVG) ;
     une pièce posée sur la case les recouvre toujours, elle occupe la case. */
  L.fruits.forEach(f=>{s+=fruitValSVG(f[0],f[1],f[2]);});
  (L.fixed||[]).forEach(([def,x,y])=>{
    const k=x+','+y,fl=sim.flows[k];
    s+=`<g class="placed fixed-piece" data-cell="${k}" transform="translate(${x*CS},${y*CS})"><title>Pièce scellée : elle ne peut pas être déplacée</title>${fl?pieceFlow(def,fl):pieceStatic(def)}${fixedFrame()}</g>`;
  });
  Object.entries(state.placed).forEach(([k,pc])=>{
    const[x,y]=k.split(',').map(Number);
    const fl=sim.flows[k];
    s+=`<g class="placed" data-cell="${k}" transform="translate(${x*CS},${y*CS})">${fl?pieceFlow(pc.def,fl):pieceStatic(pc.def)}</g>`;
  });
  sim.segs.forEach(sg=>{
    const x1=(sg.x1+0.5)*CS,y1=(sg.y1+0.5)*CS,x2=(sg.x2+0.5)*CS,y2=(sg.y2+0.5)*CS;
    const len=Math.hypot(x2-x1,y2-y1); if(len<80)return;
    /* L'étiquette est CENTRÉE SUR SON RAYON, quelle que soit l'orientation —
       comme dans l'original, et comme elle l'était déjà chez nous sur les rayons
       verticaux (verdict de Gwenael, 15/08 : « c'est toujours centré, je pense
       qu'il va falloir qu'on fasse ça »). Le liseré sombre du chiffre (.beamlbl,
       paint-order:stroke) la détache du rayon : c'est lui qui rend la chose
       lisible, pas la place. Le décalage vers le haut d'avant faisait DEUX règles
       selon l'orientation, et sur un rayon qui descend d'un soleil il ramenait
       l'étiquette EN ARRIÈRE, sous le disque peint après elle — le « 1 » avalé.
       DECALE : de combien descendre l'ancre pour que le dessin soit centré (le
       chiffre seul monte au-dessus de sa ligne de base, la fraction s'étage). */
    const DECALE=9;
    const pose=(d)=>{const t=Math.min(d,len-20)/len;
      return [x1+(x2-x1)*t,y1+(y2-y1)*t+DECALE];};
    const avale=(px,py)=>L.suns.some(su=>Math.hypot(px-(su.x*CS+50),py-(su.y*CS+50))<52);
    let[lx,ly]=pose(Math.min(60,len/2));
    for(let d=90;d<=len-20&&avale(lx,ly);d+=30)[lx,ly]=pose(d);
    s+=beamLblSVG(sg.id,lx,ly,sg.val);
  });
  let collees='';
  L.suns.forEach(sun=>{
    const v=sun.val||[1,1], sg=sim.segs.find(g=>g.x1===sun.x&&g.y1===sun.y&&!g.parents.length);
    const long=sg?CS*Math.hypot(sg.x2-sg.x1,sg.y2-sg.y1):0;
    s+=sunSVG(sun,L.w,long<40);
    if(!feq(v,[1,1])&&long>=40&&long<80)collees+=valeurCollee(sg,sun);
  });
  s+=collees;
  const signes=signesCases(sim);
  L.targets.forEach((t,i)=>{s+=targetSVG(t,sim.stats[i],L.targets.length>1?LETTRES_CASES[i]:'',i,L.w,signes[i]);});
  bd.insertAdjacentHTML('beforeend',s);

  /* HUD */
  const fc=document.getElementById('fruitctr');
  if(L.fruits.length){
    fc.style.display='flex';
    fc.innerHTML=`<svg width="22" height="22" viewBox="14 14 72 72"><g transform="translate(50,50) scale(.9)">${(FRUITS[ftype]||(univers(ftype)||{}).fruit||FRUITS.letchi)(false)}</g></svg> ${sim.fruits.size}/${L.fruits.length}`;
  } else fc.style.display='none';

  const st=document.getElementById('status');
  if(sim.win){st.innerHTML=`<span class="ok">${L.targets.length>1?'Toutes les cases sont bien servies !':'La case est bien servie !'}</span>`;}
  else{
    const names=LETTRES_CASES;
    /* Les cases encore sans rayon tiennent sur UNE ligne (revue Codex 18/12 : quatre
       lignes « Case X n'a pas encore de rayon » mangeaient la place des pièces). */
    const sans=sim.stats.filter(x=>x.st==='none');
    let groupe='';
    if(sans.length>1){
      const val=x=>{const t=L.targets[x.i];return t.disp||fstr(t.need);};
      const memes=sans.every(x=>val(x)===val(sans[0]));
      const noms=sans.map(x=>names[x.i]+(memes?'':` (${val(x)})`));
      const liste=memes?noms.slice(0,-1).join(', ')+' et '+noms[noms.length-1]:noms.join(', ');
      groupe=`<span class="bad">Sans rayon : ${liste}${memes?` (${val(sans[0])})`:''}.</span>`;
    }
    st.innerHTML=(groupe?[groupe]:[]).concat(sim.stats.filter(x=>x.st!=='ok'&&!(groupe&&x.st==='none')).map(x=>{
      const t=L.targets[x.i],nm=L.targets.length>1?`Case ${names[x.i]} (${t.disp||fstr(t.need)})`:'La case';
      if(x.st==='none')return `<span class="bad">${nm} n'a pas encore de rayon.</span>`;
      if(x.st==='multi')return `<span class="bad">${nm} reçoit plusieurs rayons — un seul rayon par case !</span>`;
      return `<span class="bad">${nm} reçoit ${fstr(x.got)} au lieu de ${t.disp||fstr(t.need)}.</span>`;
    })).join('<br>');
  }

  renderToolbox();

  /* On rejoue la victoire quand le joueur fait MIEUX sans quitter le niveau.
     Défaut trouvé par Gwenael le 15/08 : on gagne sans le fruit, on reste sur le
     niveau, on pose les pièces qui le cueillent — et rien n'était recompté, parce
     que `overlayShown` ne retombait qu'en RETIRANT une pièce (ui.js), jamais en
     en ajoutant une. Sa règle : « s'il gagne un petit soleil en plus, ça relance
     tout depuis le début et ça refait Lévé ! ». On ne réarme donc que sur un
     PROGRÈS réel — plus de fruits, ou moins de pièces avec tous les fruits — et jamais sur une pose
     quelconque, sinon la moindre pièce reposée rejouerait la célébration. */
  const mieuxQuAvant=()=>{
    const k=lvId(cur);
    return sim.fruits.size>(save.fruits[k]||0)||
           sim.fruits.size>=LV[cur].fruits.length&&
           Object.keys(state.placed).length<(save.pieces[k]??Infinity);
  };
  /* jamais de victoire pendant qu'une pièce est soulevée : le geste n'est pas fini
     (contre-avis Codex 18/12 ; elle se constate au lâcher ou à l'annulation) */
  const enTirage=typeof tirage!=='undefined'&&tirage&&tirage.actif;
  if(sim.win&&!celebrating&&!enTirage&&(!overlayShown||mieuxQuAvant())){startCelebration(sim);}
  return sim;
}

