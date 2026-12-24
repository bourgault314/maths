"use strict";
/* =====================================================================
   Solèy — LES UNIVERS INVENTÉS (24/12/2026, demande de Gwenael : « d'autres univers …
   qu'il n'y a pas à La Réunion … pas bâclé, dans le détail, comme les autres mondes »)

   Seulement dans « Crée ton niveau » : aucun niveau du jeu ne s'y passe, la carte ne les
   montre pas. Tout est dessiné ici, rien ne reprend un personnage ni un décor connu.

   Un univers = { label, noms, trait, fond, obstacle, maison, socle, fruit, rayons, parure }
     fond(W,H,anim)      le paysage : SOMBRE et peu contrasté (les rayons se lisent dessus)
     obstacle(x,y,i,o)   même signature que les peaux de render.js (PEAUX) ; la variante suit le
                         RANG `i` et non la case : un chat déplacé reste le même chat
     maison(lit,ouvre)   cadre commun des cases : mur 8–92 × 47–93 ; la plaque de la fraction
                         (28.5–71.5) est posée par render.js ; `ouvre` faux = la plaque prend
                         tout le mur, ni porte ni fenêtre
     socle               ce sur quoi la maison est posée
     fruit(hit)          tout tient entre -40 et +36 autour du centre
     rayons(r)           ce qui entoure le soleil (rayon r) ; parure(r) : par-dessus le disque
   Règles communes (render.js) : animations en `transform` et `opacity` seulement, cycles de
   3 s ou plus ; aucun dégradé ni identifiant (ces dessins vivent dans plusieurs SVG à la fois).
   Chargé AVANT render.js, dont il n'utilise les outils (CS, animAttr, pivotSVG…) qu'en dessinant.
   ===================================================================== */
const UNIVERS=(()=>{
/* suite de nombres entre 0 et 1, toujours la même pour un même décor */
const sema=n=>{let t=n*7919+17;return ()=>{t=(t*16807)%2147483647;return t/2147483647;};};
const place=(x,y,s)=>`<g transform="translate(${x*CS},${y*CS})">${s}</g>`;
const ligne=(d,c,l,plus='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round"${plus}/>`;
const forme=(d,c,trait,l=3)=>`<path d="${d}" fill="${c}"${trait?` stroke="${trait}" stroke-width="${l}" stroke-linejoin="round"`:''}/>`;
/* traverse tout le paysage, lentement ; posé au repos à `part` (0 à 1) de la largeur */
const traverse=(W,part,k,dur,anim,s)=>{const T=Math.round(W*part);
  return `<g transform="translate(${T},0)"><g${animAttr(anim,'a-nuage',k,dur).replace('style="',`style="--de:${-T-120}px;--a:${W-T+120}px;`)}>${s}</g></g>`;};
/* couronne de `n` pointes autour du soleil ; `creux` de 0 à 1 */
const couronne=(n,r0,r1,tour=0)=>{let d='';for(let k=0;k<2*n;k++){const a=(k+tour)*Math.PI/n,r=k%2?r0:r1;d+=(k?'L':'M')+(Math.cos(a)*r).toFixed(1)+' '+(Math.sin(a)*r).toFixed(1);}return d+'Z';};

/* ===================== L'ESPACE ===================== */
const METEORES=[
  {c:'M12 40 L26 16 L50 9 L76 17 L91 40 L88 66 L70 88 L42 92 L17 78 L7 58Z', o:'M91 40 L88 66 L70 88 L42 92 L17 78 L30 74 L56 72 L74 54 L78 34Z', l:'M12 40 L26 16 L50 9 L44 22 L28 32Z', t:[[36,46,11],[62,34,7],[58,66,8],[26,64,5]]},
  {c:'M8 52 L18 26 L42 12 L64 14 L88 32 L93 58 L80 82 L54 90 L30 86 L12 72Z', o:'M93 58 L80 82 L54 90 L30 86 L12 72 L34 72 L60 66 L76 46 L88 32Z', l:'M18 26 L42 12 L64 14 L52 24 L30 34Z', t:[[58,40,12],[34,54,8],[70,66,6],[48,74,5]]},
  {c:'M14 32 L36 12 L62 8 L86 26 L90 50 L84 76 L60 92 L34 88 L10 68 L6 46Z', o:'M90 50 L84 76 L60 92 L34 88 L10 68 L32 70 L56 64 L72 44 L86 26Z', l:'M14 32 L36 12 L62 8 L54 20 L32 30Z', t:[[42,38,9],[30,58,7],[66,56,11],[58,24,5]]}];
function meteorite(x,y,i,o={}){
  const m=METEORES[i%3];
  /* un cratère : le trou, son ombre en haut, sa lèvre éclairée en bas */
  const trou=([a,b,r])=>`<ellipse cx="${a}" cy="${b}" rx="${r}" ry="${(r*.8).toFixed(1)}" fill="#4d4459"/>`+
    ligne(`M${a-r} ${b} A${r} ${(r*.8).toFixed(1)} 0 0 0 ${a+r} ${b}`,'#b7abc4',2.6)+
    `<ellipse cx="${a}" cy="${(b-r*.18).toFixed(1)}" rx="${(r*.6).toFixed(1)}" ry="${(r*.36).toFixed(1)}" fill="#372f43"/>`;
  return place(x,y,`<g${animAttr(o.anim,'a-flotte',i,6.4)}>
    ${forme(m.c,'#81768f','#15111f',4)}${forme(m.o,'#5d5269')}${forme(m.l,'#a99dba')}
    ${[()=>m.t.map(trou).join(''),
      /* celle-ci garde de la glace dans ses creux */
      ()=>forme('M26 62 L40 50 L58 56 L72 46 L80 58 L64 74 L44 70 L34 78Z','#8fd3ea','#2c4560',2.4)+forme('M40 50 L58 56 L50 64Z','#dff6ff')+forme('M72 46 L80 58 L66 60Z','#c4ecfa')+trou(m.t[1])+trou([42,30,7]),
      /* et celle-là des veines de métal */
      ()=>ligne('M16 48 L32 40 L46 48 L66 36 L84 44 M46 48 L52 66 L42 84 M52 66 L70 74','#3a3146',7)+ligne('M16 48 L32 40 L46 48 L66 36 L84 44 M46 48 L52 66 L42 84 M52 66 L70 74','#e2b45c',3.4)+trou([32,62,7])+trou([56,22,6])][i%3]()}
    <path d="${m.c}" fill="none" stroke="#15111f" stroke-width="4" stroke-linejoin="round"/>
    <g fill="#81768f" stroke="#15111f" stroke-width="2"><circle cx="${i%2?95:6}" cy="${18+i%3*4}" r="4"/><circle cx="${i%2?5:95}" cy="86" r="3"/></g></g>`);
}
function fondEspace(W,H,anim){
  const h=sema(5), n=Math.round(W*H/5200);
  let petites='',grosses='';
  for(let k=0;k<n;k++){const a=h()*W,b=h()*H;petites+=`<circle cx="${a.toFixed(0)}" cy="${b.toFixed(0)}" r="${(1+h()*1.3).toFixed(1)}"/>`;}
  /* la Voie lactée : une traînée de poussière d'étoiles, en biais */
  for(let k=0;k<n;k++){const t=h(),e=(h()+h()-1)*H*.17;
    grosses+=`<circle cx="${(t*W).toFixed(0)}" cy="${(H*.86-t*H*.66+e).toFixed(0)}" r="${(.8+h()*1.2).toFixed(1)}"/>`;}
  const scint=(x,y,r,k)=>`<g${animAttr(anim,'a-lueur',k,4)}><path transform="translate(${x.toFixed(0)},${y.toFixed(0)})" d="M0 ${-r} Q1.500 -1.500 ${r} 0 Q1.500 1.500 0 ${r} Q-1.500 1.500 ${-r} 0 Q-1.500 -1.500 0 ${-r}Z" fill="#fff3c4" opacity=".62"/></g>`;
  const R=Math.min(W,H)*.2, px=W*.17, py=H*.76;
  const anneau=(haut)=>`<path d="M${-R*1.75} 0 A${R*1.75} ${R*.42} 0 0 ${haut?1:0} ${R*1.75} 0" fill="none" stroke="#7a6a9e" stroke-width="${R*.13}"/><path d="M${-R*1.45} 0 A${R*1.45} ${R*.33} 0 0 ${haut?1:0} ${R*1.45} 0" fill="none" stroke="#4e4576" stroke-width="${R*.1}"/>`;
  return `<rect width="${W}" height="${H}" fill="#0b0d22"/>
    <g transform="rotate(${(-Math.atan2(H*.66,W)*57.3).toFixed(1)} ${W/2} ${H*.53})">
      <ellipse cx="${W*.5}" cy="${H*.53}" rx="${W*.72}" ry="${H*.23}" fill="#5a3f9e" opacity=".13"/>
      <ellipse cx="${W*.46}" cy="${H*.53}" rx="${W*.56}" ry="${H*.14}" fill="#8a58b8" opacity=".12"/>
      <ellipse cx="${W*.6}" cy="${H*.51}" rx="${W*.3}" ry="${H*.08}" fill="#4fb0c8" opacity=".07"/></g>
    <g fill="#cfd8ff" opacity=".34">${petites}</g><g fill="#e9dcff" opacity=".3">${grosses}</g>
    <g transform="translate(${px.toFixed(0)},${py.toFixed(0)}) rotate(-16)" opacity=".62">${anneau(true)}
      <circle r="${R}" fill="#3a3168"/><path d="M${-R*.97} ${-R*.22} Q0 ${R*.06} ${R*.97} ${-R*.22} L${R} ${R*.02} Q0 ${R*.3} ${-R} ${R*.02}Z" fill="#4a3f80"/>
      <path d="M${-R*.88} ${R*.46} Q0 ${R*.72} ${R*.88} ${R*.46} L${R*.8} ${R*.6} Q0 ${R*.86} ${-R*.8} ${R*.6}Z" fill="#4a3f80"/>
      <path d="M${-R*.8} ${-R*.6} Q0 ${-R*.36} ${R*.8} ${-R*.6} L${R*.72} ${-R*.69} Q0 ${-R*.47} ${-R*.72} ${-R*.69}Z" fill="#453a78"/>
      <path d="M0 ${-R} A${R} ${R} 0 0 1 0 ${R} C${R*.95} ${R*.6} ${R*.95} ${-R*.6} 0 ${-R}Z" fill="#1d1840" opacity=".6" transform="rotate(24)"/>${anneau(false)}</g>
    <g transform="translate(${(W*.8).toFixed(0)},${(H*.36).toFixed(0)})" opacity=".6"><circle r="27" fill="#28568a"/>
      <path d="M-18 -16 Q-6 -24 4 -18 Q8 -10 -2 -6 Q-8 4 -16 0 Q-24 -8 -18 -16Z M6 2 Q18 -4 22 6 Q18 18 8 20 Q2 12 6 2Z" fill="#3f7d5a"/>
      <path d="M-24 8 Q-10 4 0 10 M4 -14 Q14 -18 22 -10" fill="none" stroke="#b9d3ea" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      <circle r="31" fill="none" stroke="#6fa8dc" stroke-width="3" opacity=".3"/></g>
    ${scint(W*.36,H*.15,11,0)}${scint(W*.93,H*.8,10,1)}${scint(W*.5,H*.72,8,2)}
    ${traverse(W,.63,1,46,anim,`<g transform="translate(0,${(H*.9).toFixed(0)}) rotate(72)" opacity=".75">
      <path d="M-5 17 L0 38 L5 17Z" fill="#ff9d3c" opacity=".75"/><path d="M-2.500 17 L0 28 L2.500 17Z" fill="#fff3c4"/>
      <path d="M-7 6 L-16 20 L-6 16Z M7 6 L16 20 L6 16Z" fill="#a83c4c"/><path d="M0 -26 C10 -14 10 4 7 17 H-7 C-10 4 -10 -14 0 -26Z" fill="#aab4cc"/>
      <path d="M0 -26 C5 -20 7.500 -15 8.300 -10 H-8.300 C-7.500 -15 -5 -20 0 -26Z" fill="#a83c4c"/><circle cy="-1" r="4.200" fill="#26426a" stroke="#6d7892" stroke-width="2"/></g>`)}`;
}
/* la base : un sas, une fenêtre ronde, et la serre sous sa coupole (on y fait pousser à manger) */
function baseLunaire(lit,ouvre){
  const cl=(a,b)=>lit?b:a, T='#2b3350';
  const verre=cl('#5f9dc0','#b4ecff'), feuille=cl('#3f8f4a','#57c25c');
  let s=`<path d="M10 42 L6 22" stroke="${T}" stroke-width="3" stroke-linecap="round"/><path d="M-1 22 A9 9 0 0 1 14 14Z" fill="#dfe5f2" stroke="${T}" stroke-width="2" stroke-linejoin="round"/><circle cx="4" cy="13" r="2.600" fill="${cl('#a8323c','#ff5a5a')}"/>`+
    /* la coupole et sa serre */
    `<path d="M18 43 A32 31 0 0 1 82 43Z" fill="${verre}" stroke="${T}" stroke-width="2.600"/>`+
    `<path d="M24 42 Q26 34 32 35 Q38 30 42 36 L42 42Z M58 42 Q59 34 65 34 Q72 31 76 42Z" fill="${feuille}"/>`+
    `<path d="M50 42 V29" stroke="#7a5230" stroke-width="3"/><circle cx="50" cy="26" r="7.500" fill="${feuille}"/><circle cx="45" cy="30" r="5" fill="${feuille}"/><circle cx="55" cy="30" r="5" fill="${feuille}"/>`+
    `<g fill="#ff7a5c"><circle cx="47" cy="28" r="1.800"/><circle cx="54" cy="25" r="1.800"/><circle cx="66" cy="38" r="1.800"/><circle cx="32" cy="39" r="1.800"/></g>`+
    `<path d="M50 12 V20 M50 12 C36 17 30 30 30 43 M50 12 C64 17 70 30 70 43 M22 29 Q50 21 78 29" fill="none" stroke="#f4fbff" stroke-width="1.700" opacity=".8"/>`+
    `<path d="M27 27 Q32 19 40 16" fill="none" stroke="#fff" stroke-width="3.200" stroke-linecap="round" opacity=".85"/>`+
    /* le corps de la base */
    `<rect x="6" y="46" width="88" height="47" rx="9" fill="${cl('#d3d9e8','#f7f9ff')}" stroke="${T}" stroke-width="2.600"/>`+
    `<path d="M7 84 H93 V85 Q93 93 85 93 H15 Q7 93 7 85Z" fill="${cl('#a7b0c6','#c8d0e4')}"/>`+
    `<rect x="11" y="41" width="78" height="7.500" rx="3" fill="${cl('#e07a34','#ff9348')}" stroke="${T}" stroke-width="2.200"/>`+
    [18,30,42,58,70,82].map(x=>`<circle cx="${x}" cy="44.700" r="1.300" fill="${T}"/>`).join('');
  if(ouvre)s+=`<rect x="10.500" y="56" width="15.500" height="37" rx="7.500" fill="#5b6685" stroke="${T}" stroke-width="2.200"/><rect x="13" y="59" width="10.500" height="34" rx="5" fill="${cl('#8b97b6','#aab6d4')}"/><path d="M18.200 72 V93" stroke="${T}" stroke-width="1.300"/><circle cx="18.200" cy="66" r="3.600" fill="${cl('#26426a','#ffe27a')}" stroke="${T}" stroke-width="1.500"/><circle cx="21.500" cy="80" r="1.200" fill="${cl('#a8323c','#3ddc84')}"/>`+
    `<circle cx="82" cy="63" r="8" fill="#5b6685" stroke="${T}" stroke-width="2.200"/><circle cx="82" cy="63" r="5" fill="${cl('#26426a','#ffe27a')}"/><path d="M79 61.500 Q80 59.500 82.500 59.500" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" opacity=".8"/>`+
    `<path d="M76.500 77 H88 M76.500 80.500 H88 M76.500 84 H88" stroke="#7c87a5" stroke-width="1.800" stroke-linecap="round"/>`;
  else s+=`<path d="M7 60 H12 M7 78 H12 M88 60 H93 M88 78 H93" stroke="#7c87a5" stroke-width="2"/>`;
  return s;
}
const solLunaire=`<path d="M-2 95 C2 86 20 84 50 84 C80 84 98 86 102 95 C94 102 74 103 50 103 C26 103 6 102 -2 95Z" fill="#8d88a3" stroke="#2a2640" stroke-width="2.600" stroke-linejoin="round"/>
  <path d="M0 96.500 C10 101.500 30 102 50 102 C70 102 90 101.500 100 96.500 C84 99 66 99 50 99 C34 99 16 99 0 96.500Z" fill="#625d7a"/>
  <g fill="#6d6885"><ellipse cx="14" cy="98" rx="6" ry="1.900"/><ellipse cx="60" cy="99" rx="5" ry="1.600"/><ellipse cx="88" cy="97.500" rx="4.500" ry="1.500"/></g>`;
const cristal=hit=>{
  /* trois aiguilles de cristal, chacune à trois facettes, sur leur bout de roche */
  const aiguille=(x,y,rot,l,w)=>`<g transform="translate(${x},${y}) rotate(${rot})">
    <path d="M0 ${-l} L${w} ${-l*.7} L${w*.8} 0 H${-w*.8} L${-w} ${-l*.7}Z" fill="#e23fae"/>
    <path d="M0 ${-l} L${-w} ${-l*.7} L${-w*.8} 0 H${-w*.25} L${-w*.3} ${-l*.66}Z" fill="#ffb4ea"/>
    <path d="M0 ${-l} L${w} ${-l*.7} L${w*.8} 0 H${w*.35} L${w*.4} ${-l*.66}Z" fill="#a01f7e"/>
    <path d="M0 ${-l} L${w} ${-l*.7} L${w*.8} 0 H${-w*.8} L${-w} ${-l*.7}Z" fill="none" stroke="#3a0f38" stroke-width="2.800" stroke-linejoin="round"/></g>`;
  return `${hit?cueilli(38):''}${aiguille(-8,22,-32,34,7)}${aiguille(9,22,30,38,7.5)}${aiguille(0,24,-2,60,10)}
    <path d="M-23 29 C-22 19 -13 17 -5 19 C2 15 14 16 19 21 C25 23 25 28 23 30 C10 34 -14 34 -23 29Z" fill="#6d6380" stroke="#221a30" stroke-width="2.800" stroke-linejoin="round"/>
    ${ligne('M-15 24 Q-9 21 -4 23 M8 21 Q13 20 17 24','#a99dba',2.4)}
    <path d="M22 -26 Q23.200 -21.200 28 -20 Q23.200 -18.800 22 -14 Q20.800 -18.800 16 -20 Q20.800 -21.200 22 -26Z" fill="#fff"/>`;
};
/* une étoile en feu : des langues de flamme inégales, pas des rayons */
function flammes(r){
  const langues=(n,r0,r1,tour,creux)=>{let d='';
    for(let k=0;k<n;k++){const a=2*Math.PI*(k+tour)/n,b=2*Math.PI*(k+tour+1)/n,m=(a+b)/2+.16,R=k%2?r1:r1-creux,f=(t,q)=>(Math.cos(t)*q).toFixed(1)+' '+(Math.sin(t)*q).toFixed(1);
      d+=(k?'':'M'+f(a,r0))+` Q${f(m-.2,r0+3)} ${f(m,R)} Q${f(m+.02,r0+4)} ${f(b,r0)}`;}
    return d+'Z';};
  return `<circle r="${r+14}" fill="#ff8a2a" opacity=".16"/><path d="${langues(12,r+1,r+18,0,5)}" fill="#ff7a2a"/><path d="${langues(12,r,r+11,.5,3)}" fill="#ffc94d"/>`;
}
const taches=r=>`<g fill="#ff8a2a" opacity=".5"><ellipse cx="${(r*.52).toFixed(1)}" cy="${(-r*.55).toFixed(1)}" rx="${(r*.16).toFixed(1)}" ry="${(r*.1).toFixed(1)}"/><ellipse cx="${(-r*.62).toFixed(1)}" cy="${(r*.42).toFixed(1)}" rx="${(r*.12).toFixed(1)}" ry="${(r*.08).toFixed(1)}"/></g>`;

/* un œil tout rond et doux : iris, pupille, reflet */
const oeil=(x,y,r,iris,fente)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${iris}" stroke="#1c1424" stroke-width="${(r*.34).toFixed(1)}"/><ellipse cx="${x}" cy="${y}" rx="${(r*(fente?.38:.62)).toFixed(1)}" ry="${(r*.7).toFixed(1)}" fill="#1c1424"/><circle cx="${(x-r*.28).toFixed(1)}" cy="${(y-r*.34).toFixed(1)}" r="${(r*.3).toFixed(1)}" fill="#fff"/>`;
/* rayons ordinaires du soleil du jeu, quand l'univers ne change que sa parure */
const rayonsDroits=(r,n=8,c='#ffc94d',l=6,tour=0)=>{let s='';for(let a=0;a<n;a++){const t=(a+tour)*2*Math.PI/n;s+=`<line x1="${(Math.cos(t)*(r+3)).toFixed(1)}" y1="${(Math.sin(t)*(r+3)).toFixed(1)}" x2="${(Math.cos(t)*(r+15)).toFixed(1)}" y2="${(Math.sin(t)*(r+15)).toFixed(1)}" stroke="${c}" stroke-width="${l}" stroke-linecap="round"/>`;}return s;};

/* ===================== LES DRAGONS =====================
   Une élève en dessine de toutes sortes : six dragons, trois silhouettes, tous gentils.
   Feu et glace, roulés en boule ; forêt et nuit, assis ailes ouvertes ; eau et or, longs
   serpents à moustaches. */
const DRAGONS=[
  {pose:'boule', c:'#e2553f', f:'#a5302c', v:'#ffd08a', a:'#ff9a4a', t:'#3d0f16', type:'feu'},
  {pose:'assis', c:'#5fae4e', f:'#3b7a3a', v:'#e4f0a8', a:'#a6d85c', t:'#15301c', type:'foret'},
  {pose:'long',  c:'#2fb0b8', f:'#1d7d8c', v:'#c8f5ea', a:'#ff9f7a', t:'#0b3440', type:'eau'},
  {pose:'boule', c:'#9fd2ee', f:'#6a9fc8', v:'#f2fbff', a:'#d8f1ff', t:'#234564', type:'glace'},
  {pose:'assis', c:'#8a63cf', f:'#5d3f9e', v:'#e6d3ff', a:'#ffcf5a', t:'#24123f', type:'nuit'},
  {pose:'long',  c:'#eab53c', f:'#bb7d22', v:'#fff2c2', a:'#e2553f', t:'#4a2a0c', type:'or'}];
function dragonBoule(d,k,anim){
  const dort=d.type==='glace';
  let epines='';
  [[50,47,-14],[62,45,-2],[74,48,14],[84,56,30],[91,67,50]].forEach(([x,y,a])=>{epines+=`<path transform="translate(${x},${y}) rotate(${a})" d="${d.type==='glace'?'M-5 4 L-2 -11 L1 -7 L4 -14 L7 4Z':'M-6 4 Q-1 -4 0 -12 Q5 -4 7 4Z'}" fill="${d.a}" stroke="${d.t}" stroke-width="2.4" stroke-linejoin="round"/>`;});
  const bout=d.type==='feu'
    ?`<path d="M14 92 C4 92 -1 82 5 74 C6 79 9 80 10 76 C10 71 14 68 18 67 C16 74 23 77 21 86Z" fill="#ff9a4a" stroke="${d.t}" stroke-width="2.4" stroke-linejoin="round"/><path d="M13 89 C8 88 7 83 9 80 C11 83 14 81 14 77 C17 81 18 86 13 89Z" fill="#fff0a8"/>`
    :`<path d="M18 91 L2 88 L9 82 L3 73 L13 76 L16 66 L23 82Z" fill="#e8f8ff" stroke="${d.t}" stroke-width="2.4" stroke-linejoin="round"/>`;
  return `<ellipse cx="52" cy="95" rx="44" ry="5" fill="#000" opacity=".35"/>${epines}
    ${forme('M12 82 C10 58 34 45 58 47 C84 49 96 64 95 82 C94 94 72 96 52 96 C28 96 14 94 12 82Z',d.c,d.t,3.4)}
    ${forme('M95 82 C94 94 72 96 52 96 C40 96 28 95.500 21 93 C50 92 78 90 92 66 C94.500 71 95.500 77 95 82Z',d.f)}
    <g${animAttr(anim,'a-respire',k,4.8)}>${pivotSVG(66,68,30)}${forme('M56 72 C52 46 62 24 84 13 C82 22 86 28 95 31 C87 36 86 42 90 50 C81 49 77 54 78 63 C70 60 62 64 56 72Z',d.f,d.t,3)}
      ${forme('M60 66 C58 46 68 28 81 19 C81 25 84 30 89 32 C82 37 81 42 83 47 C76 48 73 53 73 58 C68 58 63 61 60 66Z',d.a)}
      ${ligne('M57 71 C58 48 66 30 83 15 M57 71 C64 54 76 40 92 32 M57 71 C66 60 76 54 88 50',d.t,2.4)}</g>
    <g fill="${d.f}">${[[50,60,4],[44,70,3],[84,74,4],[74,82,3.4]].map(([a,b,r])=>`<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>
    ${ligne('M90 80 C80 95 46 95 17 88',d.t,17)}${ligne('M90 80 C80 95 46 95 17 88',d.c,11)}${ligne('M84 89 C70 95 44 94 20 89',d.f,3)}
    ${bout}
    ${forme('M42 40 C46 28 54 23 63 22 C60 29 56 38 50 46Z','#f4e6c8',d.t,2.6)}${forme('M27 38 C25 27 29 19 36 14 C38 22 38 32 37 40Z','#f4e6c8',d.t,2.6)}
    ${forme('M12 62 C8 52 18 37 34 36 C50 36 57 48 54 62 C51 74 38 77 28 76 C16 76 6 74 6 67 C6 64 9 62 12 62Z',d.c,d.t,3.2)}
    ${forme('M12 62 C22 63 30 66 34 74 C30 76.500 14 76 9 72 C5 69 7 63 12 62Z',d.v)}
    <circle cx="13" cy="66" r="1.700" fill="${d.t}"/><path d="M14 71.500 Q24 74 32 68" fill="none" stroke="${d.t}" stroke-width="2.200" stroke-linecap="round"/>
    ${dort?`<path d="M25 55 Q31 60 37 54" fill="none" stroke="${d.t}" stroke-width="3" stroke-linecap="round"/>`:oeil(30,53,6.4,'#ffe27a')}
    <ellipse cx="42" cy="64" rx="4" ry="2.600" fill="#ff8f8f" opacity=".7"/>`;
}
function dragonAssis(d,k,anim){
  const aile=`<path d="M38 60 C28 44 16 34 3 34 C7 41 6 47 2 53 C9 53 13 57 13 64 C20 60 26 63 29 71 L40 74Z" fill="${d.f}" stroke="${d.t}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M36 62 C28 49 20 42 10 38 C12 44 11 49 9 52 C15 53 18 57 19 61 C25 59 29 62 32 68Z" fill="${d.a}"/>${ligne('M38 62 C26 48 16 40 4 35 M38 64 C28 56 16 53 4 53 M38 68 C30 62 22 62 14 63',d.t,2.2)}`;
  const tete=d.type==='foret'
    /* des bois de jeune cerf et deux feuilles pour oreilles */
    ?`${ligne('M40 20 C38 12 33 9 30 3 M37 12 L30 12 M60 20 C62 12 67 9 70 3 M63 12 L70 12',d.t,6.4)}${ligne('M40 20 C38 12 33 9 30 3 M37 12 L30 12 M60 20 C62 12 67 9 70 3 M63 12 L70 12','#c39a63',3)}
      ${forme('M30 32 C20 30 13 22 11 15 C21 14 30 20 33 27Z',d.a,d.t,2.4)}${forme('M70 32 C80 30 87 22 89 15 C79 14 70 20 67 27Z',d.a,d.t,2.4)}${ligne('M15 18 L30 29 M85 18 L70 29',d.f,1.8)}`
    /* des cornes en croissant, une étoile au front */
    :`${forme('M34 24 C24 18 22 8 27 1 C29 10 35 14 42 17Z','#f4e6c8',d.t,2.6)}${forme('M66 24 C76 18 78 8 73 1 C71 10 65 14 58 17Z','#f4e6c8',d.t,2.6)}
      ${forme('M30 36 C20 38 13 34 9 28 C17 24 26 25 32 29Z',d.a,d.t,2.4)}${forme('M70 36 C80 38 87 34 91 28 C83 24 74 25 68 29Z',d.a,d.t,2.4)}`;
  return `<ellipse cx="50" cy="95" rx="40" ry="5" fill="#000" opacity=".35"/>
    ${ligne('M64 88 C82 92 92 84 88 74',d.t,14)}${ligne('M64 88 C82 92 92 84 88 74',d.c,8.4)}
    ${d.type==='foret'?forme('M88 78 C80 72 80 62 89 55 C98 62 98 72 88 78Z',d.a,d.t,2.4)+ligne('M88.500 75 V62',d.f,1.8):forme('M88 58 L91 66 L99 67 L93 72 L95 80 L88 76 L81 80 L83 72 L77 67 L85 66Z',d.a,d.t,2.2)}
    <g${animAttr(anim,'a-respire',k,4.4)}>${aile}<g transform="translate(100,0) scale(-1,1)">${aile}</g></g>
    ${forme('M50 48 C68 48 76 66 76 80 C76 92 66 95 50 95 C34 95 24 92 24 80 C24 66 32 48 50 48Z',d.c,d.t,3.4)}
    ${forme('M50 54 C61 54 65 68 65 79 C65 89 60 92 50 92 C40 92 35 89 35 79 C35 68 39 54 50 54Z',d.v)}
    ${ligne('M38 68 Q50 72 62 68 M36 76 Q50 80 64 76 M37 84 Q50 88 63 84',d.f,2,' opacity=".55"')}
    ${forme('M23 94 C20 85 28 82 35 85 C41 88 40 95 36 95.500 H26 Q23.500 95.500 23 94Z',d.c,d.t,2.8)}${forme('M77 94 C80 85 72 82 65 85 C59 88 60 95 64 95.500 H74 Q76.500 95.500 77 94Z',d.c,d.t,2.8)}
    <path d="M27 95 v-3 M31.500 95 v-3 M68.500 95 v-3 M73 95 v-3" stroke="${d.t}" stroke-width="2"/>
    ${ligne('M31 65 Q32 75 40 75 M69 65 Q68 75 60 75',d.t,9)}${ligne('M31 65 Q32 75 40 75 M69 65 Q68 75 60 75',d.c,4.6)}
    ${tete}
    ${forme('M50 15 C68 15 76 26 75 37 C74 50 62 55 50 55 C38 55 26 50 25 37 C24 26 32 15 50 15Z',d.c,d.t,3.2)}
    ${forme('M50 38 C62 38 67 42 66 46 C65 52 58 54 50 54 C42 54 35 52 34 46 C33 42 38 38 50 38Z',d.v)}
    ${d.type==='nuit'?`<path d="M50 18 L51.800 22.500 L56 24 L51.800 25.500 L50 30 L48.200 25.500 L44 24 L48.200 22.500Z" fill="${d.a}"/>`:`<path d="M46 16 L50 24 L54 16 M44 24 L50 30 L56 24" fill="none" stroke="${d.f}" stroke-width="2.400" stroke-linejoin="round"/>`}
    ${oeil(38,33,6.6,d.type==='nuit'?'#ffe27a':'#ffd36a')}${oeil(62,33,6.6,d.type==='nuit'?'#ffe27a':'#ffd36a')}
    <circle cx="46" cy="42" r="1.500" fill="${d.t}"/><circle cx="54" cy="42" r="1.500" fill="${d.t}"/>
    <path d="M42 47 Q50 52.500 58 47" fill="none" stroke="${d.t}" stroke-width="2.200" stroke-linecap="round"/><path d="M44.500 48.800 l1.600 3 l1.900 -2" fill="#fff" stroke="${d.t}" stroke-width=".8"/>
    <ellipse cx="30.500" cy="42" rx="3.400" ry="2.200" fill="#ff8f8f" opacity=".75"/><ellipse cx="69.500" cy="42" rx="3.400" ry="2.200" fill="#ff8f8f" opacity=".75"/>`;
}
function dragonLong(d,k,anim){
  const corps='M10 76 C20 100 88 100 88 79 C88 62 24 76 22 57 C21 45 36 41 52 40';
  const ailettes=[[86,68,60],[74,68,8],[58,67,2],[42,66,12],[24,48,-52]].map(([x,y,a])=>`<path transform="translate(${x},${y}) rotate(${a})" d="M-8 4 C-6 -4 0 -10 6 -11 C4 -6 5 0 8 4Z" fill="${d.a}" stroke="${d.t}" stroke-width="2.200" stroke-linejoin="round"/>`).join('');
  const queue=d.type==='eau'
    ?`<path d="M11 82 C2 78 -1 68 3 58 C7 64 10 64 13 59 C19 65 20 75 11 82Z" fill="${d.a}" stroke="${d.t}" stroke-width="2.400" stroke-linejoin="round"/><path d="M10 78 L6 66 M11 78 L13 66" stroke="${d.t}" stroke-width="1.600"/>`
    :`<path d="M12 82 C2 80 0 70 4 62 C6 66 9 64 8 58 C15 60 20 70 14 82Z" fill="${d.a}" stroke="${d.t}" stroke-width="2.400" stroke-linejoin="round"/>`;
  const criniere=d.type==='eau'
    ?`${forme('M44 34 C32 32 28 22 31 12 C37 16 41 14 44 20Z',d.a,d.t,2.4)}${forme('M80 34 C92 32 96 22 93 12 C87 16 83 14 80 20Z',d.a,d.t,2.4)}${ligne('M34 17 L43 29 M90 17 L81 29',d.t,1.6)}${forme('M52 14 C54 6 60 2 66 2 C64 7 68 11 72 14Z',d.a,d.t,2.4)}`
    :`${forme('M46 44 C36 46 30 40 31 34 C35 35 36 33 33 27 C38 27 40 24 39 18 C46 18 50 24 50 30Z',d.a,d.t,2.4)}${forme('M78 44 C88 46 94 40 93 34 C89 35 88 33 91 27 C86 27 84 24 85 18 C78 18 74 24 74 30Z',d.a,d.t,2.4)}
      ${ligne('M54 16 C52 9 48 7 47 1 M52 9 L45 9 M70 16 C72 9 76 7 77 1 M72 9 L79 9',d.t,6)}${ligne('M54 16 C52 9 48 7 47 1 M52 9 L45 9 M70 16 C72 9 76 7 77 1 M72 9 L79 9','#fff2c2',2.8)}`;
  return `<ellipse cx="50" cy="96" rx="42" ry="4.500" fill="#000" opacity=".35"/>${ailettes}
    ${ligne(corps,d.t,21)}${ligne(corps,d.c,14.6)}${ligne('M12 82 C26 101 86 99 85 81 C80 72 30 78 24 62',d.v,4.4)}${ligne('M12 82 C26 101 86 99 85 81 C80 72 30 78 24 62',d.f,4.4,' stroke-dasharray="1.500 6.500" stroke-linecap="butt"')}
    ${queue}
    <g${animAttr(anim,'a-flotte',k,4.6)}>${criniere}
    ${forme('M62 12 C78 12 85 22 84 32 C83 45 74 50 62 50 C50 50 41 45 40 32 C39 22 46 12 62 12Z',d.c,d.t,3.2)}
    ${forme('M62 33 C74 33 79 37 78 41 C76 48 70 49.500 62 49.500 C54 49.500 48 48 46 41 C45 37 50 33 62 33Z',d.v)}
    ${oeil(51,28,6.2,d.type==='eau'?'#b9f06a':'#ff9d5a')}${oeil(73,28,6.2,d.type==='eau'?'#b9f06a':'#ff9d5a')}
    <circle cx="58.500" cy="37" r="1.500" fill="${d.t}"/><circle cx="65.500" cy="37" r="1.500" fill="${d.t}"/><path d="M53.500 42 Q62 48 70.500 42" fill="none" stroke="${d.t}" stroke-width="2.200" stroke-linecap="round"/>
    ${ligne('M47 39 C38 38 34 46 26 42 M77 39 C86 38 88 47 96 43',d.t,3.6)}${ligne('M47 39 C38 38 34 46 26 42 M77 39 C86 38 88 47 96 43',d.a,1.6)}
    <ellipse cx="45.500" cy="36" rx="3" ry="2" fill="#ff8f8f" opacity=".75"/><ellipse cx="78.500" cy="36" rx="3" ry="2" fill="#ff8f8f" opacity=".75"/></g>`;
}
const dragonSVG=(x,y,i,o={})=>{const d=DRAGONS[i%6];
  return place(x,y,({boule:dragonBoule,assis:dragonAssis,long:dragonLong})[d.pose](d,i,o.anim));};
/* silhouette d'un dragon en vol, au loin */
const dragonVol=(c)=>`<path d="M-46 6 C-34 10 -24 6 -16 0 C-22 -16 -18 -34 -2 -44 C-2 -34 6 -32 12 -34 C10 -24 16 -20 22 -20 C18 -12 18 -6 20 -2 C30 -4 38 -10 44 -14 C48 -18 56 -16 64 -10 C58 -8 54 -5 50 -4 C42 6 28 14 12 14 C-6 16 -28 20 -46 6Z M-46 6 L-58 0 L-54 12Z M8 12 C2 24 -10 30 -20 28 C-12 22 -10 16 -10 12Z" fill="${c}"/>`;
function fondDragons(W,H,anim){
  const h=sema(9);let etoiles='';
  for(let k=0;k<Math.round(W*H/16000);k++)etoiles+=`<circle cx="${(h()*W).toFixed(0)}" cy="${(h()*H*.55).toFixed(0)}" r="${(1.2+h()*1.4).toFixed(1)}"/>`;
  const L=Math.min(W,H)*.21;
  const sapins=(y,t,c,g)=>{let s='';const r=sema(g);for(let x=-10;x<W+20;x+=t*.62){const u=t*(.7+r()*.6);for(let e=0;e<3;e++)s+=`M${(x-u*(.16+e*.08)).toFixed(0)} ${(y-u*(.56-e*.28)).toFixed(0)} L${x.toFixed(0)} ${(y-u*(1-e*.26)).toFixed(0)} L${(x+u*(.16+e*.08)).toFixed(0)} ${(y-u*(.56-e*.28)).toFixed(0)}Z`;}return `<path d="${s}" fill="${c}"/><rect y="${(y-t*.03).toFixed(0)}" width="${W}" height="${H}" fill="${c}"/>`;};
  /* le vieux château, tout là-bas sur son piton */
  const cx=W*.74, cy=H*.66;
  return `<rect width="${W}" height="${H}" fill="#0f2230"/><rect y="${H*.42}" width="${W}" height="${H*.58}" fill="#1a3340" opacity=".5"/>
    <g fill="#e6f3ff" opacity=".35">${etoiles}</g>
    <circle cx="${W*.3}" cy="${H*.27}" r="${L*1.28}" fill="#dff0e6" opacity=".05"/><circle cx="${W*.3}" cy="${H*.27}" r="${L}" fill="#dff0e6" opacity=".1"/>
    <g fill="#0f2230" opacity=".25"><circle cx="${W*.3-L*.35}" cy="${H*.27-L*.2}" r="${L*.2}"/><circle cx="${W*.3+L*.3}" cy="${H*.27+L*.35}" r="${L*.26}"/><circle cx="${W*.3+L*.3}" cy="${H*.27-L*.45}" r="${L*.12}"/></g>
    <path d="M0 ${H*.7} L${W*.1} ${H*.5} L${W*.18} ${H*.6} L${W*.3} ${H*.42} L${W*.42} ${H*.64} L${W*.54} ${H*.52} L${W*.64} ${H*.68} L${W*.7} ${H*.58} L${W*.8} ${H*.57} L${W*.88} ${H*.66} L${W} ${H*.48} V${H} H0Z" fill="#1b3a48"/>
    <path d="M${W*.3} ${H*.42} L${W*.42} ${H*.64} L${W*.33} ${H*.6}Z M${W*.1} ${H*.5} L${W*.18} ${H*.6} L${W*.12} ${H*.62}Z M${W*.54} ${H*.52} L${W*.64} ${H*.68} L${W*.56} ${H*.64}Z" fill="#234a58"/>
    <g transform="translate(${cx.toFixed(0)},${(H*.585).toFixed(0)})" fill="#2f5866"><path d="M-34 6 V-24 H-22 V-14 H-16 V-40 H-4 V-20 H6 V-54 H20 V-22 H28 V-12 H40 V6Z M-36 -24 L-28 -44 L-20 -24Z M-18 -40 L-10 -62 L-2 -40Z M4 -54 L13 -80 L22 -54Z M26 -12 L34 -30 L42 -12Z"/>
      <g fill="#ffd36a" opacity=".55"><rect x="-12" y="-34" width="4" height="7" rx="2"/><rect x="11" y="-46" width="4" height="7" rx="2"/><rect x="-30" y="-16" width="4" height="6" rx="2"/><rect x="32" y="-6" width="4" height="6" rx="2"/></g></g>
    ${sapins(H*.84,H*.1,'#122a30',3)}${sapins(H*.95,H*.12,'#0c1f26',8)}
    ${traverse(W,.52,0,44,anim,`<g transform="translate(0,${(H*.2).toFixed(0)})">${dragonVol('#2c5a68')}</g>`)}
    ${traverse(W,.86,1,58,anim,`<g transform="translate(0,${(H*.36).toFixed(0)}) scale(.5)">${dragonVol('#2c5a68')}</g>`)}`;
}
/* le donjon : deux tours, des créneaux, et un bébé dragon qui dort sur le mur… ou qui se réveille */
function donjon(lit,ouvre){
  const cl=(a,b)=>lit?b:a, T='#3a3350', P=cl('#a9a3b8','#d3cde0'), P2=cl('#8b849d','#b5aec6'), toit=cl('#7a3f9a','#a35cc8');
  const V=cl('#3f9a58','#5fc873'), v2=cl('#2c7040','#3f9a58');
  const tour=(x)=>`<path d="M${x-3} 31 L${x+11} 4 L${x+25} 31Z" fill="${toit}" stroke="${T}" stroke-width="2.600" stroke-linejoin="round"/><path d="M${x+11} 6 L${x+15} 30 M${x+11} 6 L${x+6} 30" stroke="${T}" stroke-opacity=".35" stroke-width="1.500"/>
    <rect x="${x}" y="31" width="22" height="62" fill="${P}" stroke="${T}" stroke-width="2.600"/><rect x="${x+15}" y="32" width="6" height="60" fill="${P2}"/>
    <path d="M${x+7} 50 v-5 a4 4 0 0 1 8 0 v5Z" fill="${cl('#352c4e','#ffe27a')}" stroke="${T}" stroke-width="1.600"/>
    <path d="M${x+2} 58 h6 M${x+3} 82 h5 M${x+12} 89 h6 M${x+3} 38 h3" stroke="${T}" stroke-opacity=".45" stroke-width="1.800" stroke-linecap="round"/>`;
  const fanion=(x,s)=>`<path d="M${x} 5 V-6" stroke="${T}" stroke-width="2"/><path d="M${x} -6 L${x+s*11} -3 L${x} 1Z" fill="${cl('#c78a2c','#ffc94d')}" stroke="${T}" stroke-width="1.300" stroke-linejoin="round"/>`;
  return `<path d="M39 47 C38 38 40 34 43 32 M61 47 C62 38 60 34 57 32" stroke="none" fill="none"/>
    ${forme('M41 28 C36 22 36 15 39 11 C42 16 46 19 48 21Z M59 28 C64 22 64 15 61 11 C58 16 54 19 52 21Z','#f4e6c8','#15301c',2)}
    ${forme('M50 17 C62 17 67 25 66 33 C65 42 58 46 50 46 C42 46 35 42 34 33 C33 25 38 17 50 17Z',V,'#15301c',2.6)}<ellipse cx="50" cy="38" rx="10" ry="6" fill="${cl('#c9d98f','#eef6b8')}"/>
    ${lit?oeil(43.500,29.500,4,'#ffe27a')+oeil(56.500,29.500,4,'#ffe27a')+`<path d="M45 38 Q50 42.500 55 38" fill="none" stroke="#15301c" stroke-width="1.900" stroke-linecap="round"/>`
      :`<path d="M40.500 30 q3 3 6 0 M53.500 30 q3 3 6 0 M47 39.500 q3 1.500 6 0" fill="none" stroke="#15301c" stroke-width="2" stroke-linecap="round"/>`}
    <circle cx="48" cy="35.500" r="1" fill="#15301c"/><circle cx="52" cy="35.500" r="1" fill="#15301c"/><path d="M50 17 L47.500 21 H52.500Z" fill="${v2}"/>
    <path d="M22 93 V44 H29 V49 H36 V44 H43 V49 H57 V44 H64 V49 H71 V44 H78 V93Z" fill="${P}" stroke="${T}" stroke-width="2.600" stroke-linejoin="round"/>
    ${tour(5)}${tour(73)}${fanion(16,1)}${fanion(84,-1)}
    ${forme('M36.500 49 C36 43 41 42 42.500 46 V50Z M63.500 49 C64 43 59 42 57.500 46 V50Z',V,'#15301c',1.8)}
    ${ouvre?`<path d="M9 93 V72 a7 7 0 0 1 14 0 V93Z" fill="${cl('#5a3a22','#8a5a34')}" stroke="${T}" stroke-width="2"/><path d="M13.500 67 V93 M18.500 67 V93" stroke="${T}" stroke-width="1.200"/><path d="M9.500 74 H22.500 M9.500 85 H22.500" stroke="${T}" stroke-width="2"/>
      <path d="M78 60 H90 V74 Q84 80 78 74Z" fill="${cl('#a5302c','#e2553f')}" stroke="${T}" stroke-width="1.800" stroke-linejoin="round"/><path d="M84 62 C88 66 87 72 84 74 C81 72 80 66 84 62Z" fill="#ffc94d"/>`:''}
    <path d="M22 93 c2 -7 5 -7 6 -3 c2 -5 6 -4 5 3Z M74 93 c0 -6 4 -7 5 -3 c2 -4 5 -3 5 3Z" fill="${v2}"/>`;
}
const solHerbe=(c,t,b)=>`<path d="M-2 95 C2 88 20 86 50 86 C80 86 98 88 102 95 C94 102 74 103 50 103 C26 103 6 102 -2 95Z" fill="${c}" stroke="${t}" stroke-width="2.600" stroke-linejoin="round"/><path d="M4 95 q2 -5 4 0 q2 -5 4 0 M88 95 q2 -5 4 0 q2 -5 4 0" fill="none" stroke="${b}" stroke-width="1.800" stroke-linecap="round"/>`;
/* LE FRUIT DU DRAGON : la pitaya, qui pousse aussi à La Réunion. Entière derrière, coupée devant. */
const pitaya=hit=>{
  const ecaille=(x,y,a,l)=>`<path transform="translate(${x},${y}) rotate(${a})" d="M-4 2 C-4 ${-l*.5} -1 ${-l*.8} 1 ${-l} C4 ${-l*.6} 4 ${-l*.3} 4 2Z" fill="#7cc04a" stroke="#1f4d22" stroke-width="1.800" stroke-linejoin="round"/>`;
  let graines='';const h=sema(3);for(let k=0;k<26;k++){const a=h()*6.283,r=Math.sqrt(h())*.86;graines+=`<circle cx="${(10+Math.cos(a)*r*12.5).toFixed(1)}" cy="${(12+Math.sin(a)*r*14.5).toFixed(1)}" r="1.150"/>`;}
  return `${hit?cueilli(39):''}${ecaille(-14,-24,-24,14)}${ecaille(-6,-28,0,13)}${ecaille(2,-25,24,14)}
    <path d="M-7 -28 C8 -28 14 -14 14 0 C14 16 5 27 -7 27 C-20 27 -28 15 -28 0 C-28 -14 -20 -28 -7 -28Z" fill="#e8347e" stroke="${CONTOUR}" stroke-width="3"/>
    <path d="M-24 8 C-22 18 -15 24 -7 24.500 C-14 18 -20 12 -24 8Z" fill="#a81a56"/>
    ${ecaille(-21,-6,-38,13)}${ecaille(-12,-10,-14,13)}${ecaille(-20,12,-46,12)}${ecaille(-10,8,-18,12)}
    <path d="M-23 -10 Q-20 -19 -13 -22" fill="none" stroke="#ffc1da" stroke-width="2.800" stroke-linecap="round"/>
    <ellipse cx="10" cy="12" rx="18.500" ry="20.500" fill="#e8347e" stroke="${CONTOUR}" stroke-width="3"/><ellipse cx="10" cy="12" rx="14.500" ry="16.500" fill="#fffaf6"/><g fill="#2a1a2c">${graines}</g>`;
};
/* un soleil à petites cornes, dans sa roue de feu */
function roueDeFeu(r){
  let s='';
  for(let k=0;k<9;k++)s+=`<g transform="rotate(${k*40+12})"><path d="M${r-3} -8 C${r+8} -9 ${r+13} -3 ${r+17} 8 C${r+9} 5 ${r+5} 8 ${r-3} 8Z" fill="#ff7a2a"/><path d="M${r-3} -4 C${r+5} -5 ${r+8} -1 ${r+10} 4 C${r+5} 3 ${r+3} 5 ${r-3} 5Z" fill="#ffd94d"/></g>`;
  const corne=`<path d="M${-r*.72} ${-r*.62} C${-r*1.02} ${-r*1.05} ${-r*.9} ${-r*1.42} ${-r*.56} ${-r*1.62} C${-r*.6} ${-r*1.28} ${-r*.42} ${-r*1.08} ${-r*.22} ${-r*.9}Z" fill="#fff2d0" stroke="#7a4a12" stroke-width="2.400" stroke-linejoin="round"/>`;
  return s+corne+`<g transform="scale(-1,1)">${corne}</g>`;
}
const petitsCrocs=r=>`<path d="M${-r*.2} ${r*.39} l${r*.06} ${r*.17} l${r*.09} ${-r*.12}Z M${r*.2} ${r*.39} l${-r*.06} ${r*.17} l${-r*.09} ${-r*.12}Z" fill="#fff" stroke="#7a4a12" stroke-width="1"/>`;

/* ===================== LE MONDE DES CHATS =====================
   Six chats qui bouchent le passage, comme les vrais : assis bien droits, cachés dans un
   carton, ou roulés en boule sur un coussin. */
const CHATS=[
  {pose:'assis',  c:'#f0994a', r:'#c9682a', v:'#fff1dc', y:'#a8e06a', t:'#47210f', robe:'tigre'},
  {pose:'carton', c:'#f3ead9', r:'#7a5b48', v:'#fffaf0', y:'#7cc8ff', t:'#3b2a24', robe:'siamois'},
  {pose:'boule',  c:'#8f98a8', r:'#626b7d', v:'#e6eaf2', y:'#ffd36a', t:'#232836', robe:'tigre', k:'#d9576f'},
  {pose:'assis',  c:'#4a4560', r:'#37324a', v:'#5b5576', y:'#ffe04a', t:'#120e1c', robe:'noir'},
  {pose:'carton', c:'#a3abb9', r:'#6c7486', v:'#f2f4f8', y:'#a8e06a', t:'#262b38', robe:'tigre'},
  {pose:'boule',  c:'#fff6ea', r:'#ef9a4c', v:'#ffffff', y:'#7cc8ff', t:'#3f2a22', robe:'calico', k:'#3fa7a0'}];
/* la tête, vue de face, centrée en 0,0 (24 de demi-largeur) */
function teteChat(d,humeur){
  const oreille=`<path d="M-22 -4 C-25 -16 -23 -26 -19 -30 C-12 -28 -6 -22 -3 -17Z" fill="${d.robe==='siamois'?d.r:d.c}" stroke="${d.t}" stroke-width="3" stroke-linejoin="round"/><path d="M-18 -12 C-20 -18 -19 -22 -17.500 -24 C-14 -22 -11 -19 -9 -16Z" fill="#ff9fb0"/>`;
  const robes={
    tigre:ligne('M0 -18 V-10 M-6 -17 L-4.500 -11 M6 -17 L4.500 -11 M-23 2 L-17 3 M-22 8 L-16.500 7.500 M23 2 L17 3 M22 8 L16.500 7.500',d.r,2.8),
    siamois:`<path d="M0 -7 C10 -7 14 2 13 9 C11 16 5 18 0 18 C-5 18 -11 16 -13 9 C-14 2 -10 -7 0 -7Z" fill="${d.r}" opacity=".85"/>`,
    noir:'',
    calico:`<path d="M-24 -2 C-23 -14 -12 -20 -2 -19 C-2 -10 -10 -2 -23 3Z" fill="${d.r}"/><path d="M12 -17 C20 -13 24 -6 24 2 C18 2 12 -6 12 -17Z" fill="#6b4a3a"/>`};
  const yeux=humeur==='dort'
    ?ligne('M-15 2 Q-10 6.500 -5 2 M5 2 Q10 6.500 15 2',d.t,2.8)
    :oeil(-10,0,6,d.y,true)+oeil(10,0,6,d.y,true);
  return `${oreille}<g transform="scale(-1,1)">${oreille}</g>
    <path d="M0 -20 C15 -20 25 -11 25 2 C25 15 14 20 0 20 C-14 20 -25 15 -25 2 C-25 -11 -15 -20 0 -20Z" fill="${d.c}" stroke="${d.t}" stroke-width="3.200"/>
    ${robes[d.robe]}${d.robe==='siamois'?'':`<path d="M0 6 C8 6 12 10 11 14 C9 19 4 19 0 19 C-4 19 -9 19 -11 14 C-12 10 -8 6 0 6Z" fill="${d.v}"/>`}
    ${yeux}<path d="M-3 7.500 H3 L0 10.800Z" fill="#ff8fa3" stroke="${d.t}" stroke-width="1.200" stroke-linejoin="round"/>
    ${ligne('M0 11 Q-1 15 -5.500 14.500 M0 11 Q1 15 5.500 14.500',d.robe==='siamois'?'#2a1c18':d.t,1.9)}
    ${ligne('M-15 10 L-30 7 M-15 13 L-29 15 M15 10 L30 7 M15 13 L29 15',d.robe==='noir'?'#a49cc0':d.t,1.4)}`;
}
function chatAssis(d,k,anim){
  const queue='M68 90 C92 94 98 78 88 68 C82 61 86 54 92 56';
  return `<ellipse cx="50" cy="95" rx="38" ry="5" fill="#000" opacity=".35"/>
    <g${animAttr(anim,'a-ondule',k,4.2)}>${pivotSVG(68,90,40)}${ligne(queue,d.t,13)}${ligne(queue,d.c,7.4)}${d.robe==='tigre'?ligne('M93 80 L88 78 M91 70 L85 72 M86 90 L83 85',d.r,2.8):''}</g>
    ${forme('M50 46 C64 46 74 66 75 82 C75 92 68 95 50 95 C32 95 25 92 25 82 C26 66 36 46 50 46Z',d.c,d.t,3.4)}
    ${d.robe==='tigre'?ligne('M28 72 L36 74 M26.500 81 L34 81 M72 72 L64 74 M73.500 81 L66 81',d.r,3):''}
    ${forme('M50 52 C58 54 60 64 59 74 C58 80 54 82 50 82 C46 82 42 80 41 74 C40 64 42 54 50 52Z',d.v)}
    ${forme('M39 70 C38 80 37 88 36 91 C35 96 48 96 48 91 V76 M61 70 C62 80 63 88 64 91 C65 96 52 96 52 91 V76',d.c,d.t,2.6)}
    <path d="M40 91 v3.500 M44 91 v3.500 M56 91 v3.500 M60 91 v3.500" stroke="${d.t}" stroke-width="1.700" stroke-linecap="round"/>
    <g transform="translate(50,35)">${teteChat(d)}</g>
    <path d="M33 53 Q50 63 67 53" fill="none" stroke="${d.t}" stroke-width="7" stroke-linecap="round"/><path d="M33 53 Q50 63 67 53" fill="none" stroke="${d.robe==='noir'?'#e2553f':'#3fa7c9'}" stroke-width="3.600" stroke-linecap="round"/>
    <circle cx="50" cy="62" r="4.600" fill="#ffc94d" stroke="${d.t}" stroke-width="1.800"/><path d="M50 62 v3 M46.500 61 h7" stroke="${d.t}" stroke-width="1.300"/>`;
}
function chatCarton(d,k,anim){
  const T='#4a2d14';
  return `<ellipse cx="50" cy="96" rx="44" ry="4.500" fill="#000" opacity=".35"/>
    <path d="M12 54 L30 44 H70 L88 54 L84 62 H16Z" fill="#6e4a26" stroke="${T}" stroke-width="3" stroke-linejoin="round"/>
    <g${animAttr(anim,'a-flotte',k,4.8)}><g transform="translate(50,37)">${teteChat(d)}</g></g>
    <path d="M12 54 H88 V93 Q88 95.500 85 95.500 H15 Q12 95.500 12 93Z" fill="#cf9b5e" stroke="${T}" stroke-width="3.200" stroke-linejoin="round"/>
    <path d="M12 54 L1 66 L6 72 L16 60Z M88 54 L99 66 L94 72 L84 60Z" fill="#e0b57c" stroke="${T}" stroke-width="2.800" stroke-linejoin="round"/>
    <path d="M44 55 H56 V69 L53 66.500 L50 69 L47 66.500 L44 69Z" fill="#ecd3a4"/><path d="M14 90 H86" stroke="#a87440" stroke-width="3"/>
    <g fill="#8a5a2c"><ellipse cx="72" cy="83" rx="5" ry="4"/><circle cx="65.500" cy="78" r="2.100"/><circle cx="70" cy="75.500" r="2.100"/><circle cx="75" cy="75.500" r="2.100"/><circle cx="79" cy="78.500" r="2.100"/></g>
    <path d="M22 84 V74 M19 77 L22 73.500 L25 77 M31 84 V74 M28 77 L31 73.500 L34 77" fill="none" stroke="#8a5a2c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    ${[31,69].map(x=>`<path d="M${x-8} 60 C${x-9} 50 ${x-4} 47 ${x} 47 C${x+4} 47 ${x+9} 50 ${x+8} 60 C${x+5} 64 ${x-5} 64 ${x-8} 60Z" fill="${d.robe==='siamois'?d.r:d.c}" stroke="${d.t}" stroke-width="2.600"/><path d="M${x-3} 57 v5 M${x+3} 57 v5" stroke="${d.t}" stroke-width="1.700" stroke-linecap="round"/>`).join('')}`;
}
function chatBoule(d,k,anim){
  return `<ellipse cx="50" cy="96" rx="45" ry="4.500" fill="#000" opacity=".35"/>
    ${forme('M4 86 C0 78 6 73 16 74 H84 C94 73 100 78 96 86 C94 95 86 97 50 97 C14 97 6 95 4 86Z',d.k,d.t,3)}${ligne('M10 88 C24 93 76 93 90 88','#ffffff',2.2,' opacity=".45" stroke-dasharray="5 5"')}
    <g${animAttr(anim,'a-flotte',k,5.6)}>
    ${forme('M10 72 C8 46 30 30 54 30 C80 30 94 48 93 68 C92 82 76 87 52 87 C28 87 11 86 10 72Z',d.c,d.t,3.4)}
    ${d.robe==='calico'?forme('M52 31.500 C72 31 86 42 90 56 C76 60 58 52 52 31.500Z',d.r)+forme('M66 84.500 C70 74 82 70 91 73 C87 81 78 84 66 84.500Z','#6b4a3a'):ligne('M50 32 L49 43 M62 32.500 L60 43 M73 37 L69 46 M83 45 L76 52 M89 56 L81 60',d.r,4)}
    ${ligne('M88 74 C80 92 46 90 34 82',d.t,16)}${ligne('M88 74 C80 92 46 90 34 82',d.robe==='calico'?d.r:d.c,10)}${d.robe==='tigre'?ligne('M76 80 L79 87 M64 82.500 L65 90 M52 82.500 L51 89.500',d.r,3):''}${ligne('M38 84 L34 82',d.v,9)}
    <g transform="translate(34,60) rotate(-6)">${teteChat(d,'dort')}</g></g>`;
}
const chatSVG=(x,y,i,o={})=>{const d=CHATS[i%6];
  return place(x,y,({assis:chatAssis,carton:chatCarton,boule:chatBoule})[d.pose](d,i,o.anim));};
/* un chat qui se promène, en ombre */
const ombreChat=c=>`<path d="M-30 0 L-28 -16 C-34 -22 -42 -20 -46 -32 C-48 -40 -42 -44 -39 -40 C-38 -32 -32 -28 -24 -27 C-10 -30 4 -30 14 -28 L18 -40 L16 -52 L23 -46 H29 L36 -52 L35 -40 C35 -34 31 -31 27 -29 C26 -22 24 -18 22 -15 L24 0 H18 L15 -13 C8 -12 0 -12 -8 -13 L-6 0 H-12 L-16 -13 L-20 -11 L-23 0Z" fill="${c}"/>`;
function fondChats(W,H,anim){
  const h=sema(21), L=Math.min(W,H)*.19, lx=W*.72, ly=H*.27;let etoiles='',toits='',fen='';
  for(let k=0;k<Math.round(W*H/18000);k++)etoiles+=`<circle cx="${(h()*W).toFixed(0)}" cy="${(h()*H*.6).toFixed(0)}" r="${(1.200+h()*1.300).toFixed(1)}"/>`;
  /* les toits de la ville, avec leurs cheminées et leurs fenêtres allumées */
  const rang=(y,l,c,c2,g)=>{const r=sema(g);let t='',f='',ch='';
    for(let x=-l*.3;x<W+l;x+=l*1.02){const b=y+(r()-.5)*H*.07, u=l*(.42+r()*.16);
      t+=`<path d="M${(x-4).toFixed(0)} ${b.toFixed(0)} L${(x+l*.5).toFixed(0)} ${(b-u).toFixed(0)} L${(x+l+4).toFixed(0)} ${b.toFixed(0)} H${(x+l).toFixed(0)} V${H} H${x.toFixed(0)} V${b.toFixed(0)}Z" fill="${c}"/><path d="M${(x-4).toFixed(0)} ${b.toFixed(0)} L${(x+l*.5).toFixed(0)} ${(b-u).toFixed(0)} L${(x+l+4).toFixed(0)} ${b.toFixed(0)}Z" fill="${c2}"/>`;
      ch+=`<path d="M${(x+l*.68).toFixed(0)} ${(b-u*.35).toFixed(0)} V${(b-u*1.05).toFixed(0)} h${(l*.12).toFixed(0)} V${(b-u*.1).toFixed(0)}Z" fill="${c}"/>`;
      if(r()>.35)f+=`<rect x="${(x+l*.4).toFixed(0)}" y="${(b+l*.12).toFixed(0)}" width="${(l*.18).toFixed(0)}" height="${(l*.22).toFixed(0)}" rx="3"/>`;}
    return ch+t+`<g fill="#ffd27a" opacity=".32">${f}</g>`;};
  /* la patte du ciel : cinq étoiles plus grosses font une constellation */
  const patte=(x,y,k)=>`<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) scale(${k})" fill="#ffe9c4" opacity=".3"><path d="M0 4 C10 4 16 14 14 21 C11 28 5 24 0 24 C-5 24 -11 28 -14 21 C-16 14 -10 4 0 4Z"/><ellipse cx="-17" cy="0" rx="5.500" ry="8" transform="rotate(-24 -17 0)"/><ellipse cx="-6" cy="-9" rx="5.500" ry="8.500"/><ellipse cx="6" cy="-9" rx="5.500" ry="8.500"/><ellipse cx="17" cy="0" rx="5.500" ry="8" transform="rotate(24 17 0)"/></g>`;
  /* un nuage en forme de poisson, évidemment */
  const poisson=`<g fill="#ffdcea" opacity=".13"><path d="M-60 0 C-40 -26 6 -28 34 -4 L62 -22 C58 -8 58 8 62 22 L34 4 C6 28 -40 26 -60 0Z"/></g><circle cx="-36" cy="-4" r="4" fill="#2a1830" opacity=".5"/>`;
  return `<rect width="${W}" height="${H}" fill="#291730"/><rect y="${H*.45}" width="${W}" height="${H*.55}" fill="#3d2036" opacity=".55"/>
    <g fill="#ffe9c4" opacity=".4">${etoiles}</g>
    <circle cx="${lx}" cy="${ly}" r="${L*1.2}" fill="#ffe2b0" opacity=".05"/>
    <path d="M${lx-L*.82} ${ly-L*.5} L${lx-L*.72} ${ly-L*1.26} L${lx-L*.12} ${ly-L*.95}Z M${lx+L*.82} ${ly-L*.5} L${lx+L*.72} ${ly-L*1.26} L${lx+L*.12} ${ly-L*.95}Z" fill="#5a3f56"/><circle cx="${lx}" cy="${ly}" r="${L}" fill="#5a3f56"/>
    <g fill="#4a3248"><circle cx="${lx-L*.4}" cy="${ly+L*.35}" r="${L*.17}"/><circle cx="${lx+L*.45}" cy="${ly-L*.2}" r="${L*.22}"/><circle cx="${lx+L*.15}" cy="${ly+L*.6}" r="${L*.1}"/></g>
    ${patte(W*.2,H*.2,1.2)}
    ${traverse(W,.3,2,64,anim,`<g transform="translate(0,${(H*.42).toFixed(0)})">${poisson}</g>`)}
    ${rang(H*.76,W*.2,'#38203a','#432743',4)}
    ${traverse(W,.44,0,52,anim,`<g transform="translate(0,${(H*.905).toFixed(0)})">${ombreChat('#160b1a')}</g>`)}
    ${rang(H*1.02,W*.27,'#231228','#2e1833',11)}`;
}
/* la maison qui est un chat : deux oreilles sur le toit ; elle dort, puis ouvre les yeux */
function maisonChat(lit,ouvre){
  const cl=(a,b)=>lit?b:a, T='#4a2338', M=cl('#f1c4cf','#ffe3e8'), R=cl('#d9576f','#f2778c');
  const or=`<path d="M8 34 C6 20 10 6 15 2 C24 5 33 12 37 19Z" fill="${R}" stroke="${T}" stroke-width="2.600" stroke-linejoin="round"/><path d="M14 24 C13 17 15 11 17 9 C22 11 26 15 29 18Z" fill="${cl('#f3a9b7','#ffd0d8')}"/>`;
  return `${or}<g transform="translate(100,0) scale(-1,1)">${or}</g>
    <path d="M3 45 C5 24 24 13 50 13 C76 13 95 24 97 45Z" fill="${R}" stroke="${T}" stroke-width="2.600" stroke-linejoin="round"/>
    <path d="M44 14 V21 M50 13.500 V22 M56 14 V21" stroke="${T}" stroke-opacity=".55" stroke-width="2.400" stroke-linecap="round"/>
    ${lit?`<ellipse cx="33" cy="31" rx="6.200" ry="7" fill="#fff7c9" stroke="${T}" stroke-width="2.200"/><ellipse cx="67" cy="31" rx="6.200" ry="7" fill="#fff7c9" stroke="${T}" stroke-width="2.200"/><ellipse cx="33" cy="31" rx="2.200" ry="5" fill="${T}"/><ellipse cx="67" cy="31" rx="2.200" ry="5" fill="${T}"/>`
      :`<path d="M26 31 Q33 37 40 31 M60 31 Q67 37 74 31" fill="none" stroke="${T}" stroke-width="2.800" stroke-linecap="round"/>`}
    <path d="M46.500 35 H53.500 L50 39Z" fill="#ffb3c0" stroke="${T}" stroke-width="1.600" stroke-linejoin="round"/><path d="M50 39 Q49 42.500 44.500 42 M50 39 Q51 42.500 55.500 42" fill="none" stroke="${T}" stroke-width="1.800" stroke-linecap="round"/>
    <path d="M28 38 L15 36 M28 41 L16 42 M72 38 L85 36 M72 41 L84 42" stroke="${cl('#ffe3e8','#ffffff')}" stroke-width="1.500" stroke-linecap="round"/>
    <rect x="8" y="45" width="84" height="48" fill="${M}" stroke="${T}" stroke-width="2.600"/><rect x="5" y="43.500" width="90" height="4" rx="2" fill="${cl('#a83c55','#c95468')}" stroke="${T}" stroke-width="1.400"/>
    ${ouvre?`<path d="M10.500 93 V72 a8 8 0 0 1 16 0 V93Z" fill="${cl('#7a4a8a','#9a63ad')}" stroke="${T}" stroke-width="2"/><path d="M14.500 93 V85 a4 4 0 0 1 8 0 V93Z" fill="#2a1626" stroke="${T}" stroke-width="1.200"/><g fill="#ffd9e2"><ellipse cx="18.500" cy="75.500" rx="2.500" ry="2"/><circle cx="15.200" cy="72.800" r="1.100"/><circle cx="17.500" cy="71" r="1.100"/><circle cx="20" cy="71" r="1.100"/><circle cx="22" cy="72.800" r="1.100"/></g>
      <rect x="74" y="56" width="15" height="17" rx="1.500" fill="${cl('#4a5a7a','#ffe27a')}" stroke="#fff7f0" stroke-width="2.400"/><rect x="73" y="55" width="17" height="19" rx="2" fill="none" stroke="${T}" stroke-width="1.400"/><path d="M77 73 C77 68 78.500 66 79.500 65.500 L79 60.500 L81.500 62.500 H83.500 L86 60.500 L85.500 65.500 C87 67 87.500 70 87.500 73Z" fill="#2a1626"/>
      <rect x="72" y="75" width="19" height="5" rx="1" fill="#a86a3c" stroke="${T}" stroke-width="1.400"/><path d="M75 75 q0 -3 2 -3 M81 75 q0 -3 0 -3 M88 75 q0 -3 -2 -3" fill="none" stroke="#3f8f4a" stroke-width="1.800"/>`
      :`<path d="M9 60 H12 M9 78 H12 M88 60 H91 M88 78 H91" stroke="${T}" stroke-opacity=".4" stroke-width="2"/>`}
    <path d="M91 92 C101 92 102 80 96 78" fill="none" stroke="${T}" stroke-width="6.600" stroke-linecap="round"/><path d="M91 92 C101 92 102 80 96 78" fill="none" stroke="${R}" stroke-width="3" stroke-linecap="round"/>`;
}
const pelote=hit=>`${hit?cueilli(38):''}
    <path d="M12 22 C22 32 32 24 36 32" fill="none" stroke="${CONTOUR}" stroke-width="6.400" stroke-linecap="round"/><path d="M12 22 C22 32 32 24 36 32" fill="none" stroke="#35b5c4" stroke-width="3.200" stroke-linecap="round"/>
    <circle r="25" fill="#35b5c4" stroke="${CONTOUR}" stroke-width="3.200"/><path d="M18 15 A23.500 23.500 0 0 1 -18 15 C-8 20 8 20 18 15Z" fill="#1d7d8c" opacity=".6"/>
    ${ligne('M-23 -6 C-10 -14 10 -14 23 -5 M-24 2 C-10 -6 10 -6 24 3 M-22 10 C-10 2 10 2 21 12','#1b7484',2.6)}
    ${ligne('M-15 -19 C-4 -10 2 8 -2 24.500 M-7 -23.500 C4 -12 10 6 7 23.500','#1b7484',2.6)}
    ${ligne('M-18 -11 C-14 -18 -8 -21 -2 -21.500','#c8f5ea',3.2)}
    <path d="M3 -23 L24 -36 M10 -20 L31 -28" stroke="${CONTOUR}" stroke-width="5" stroke-linecap="round"/><path d="M3 -23 L24 -36 M10 -20 L31 -28" stroke="#ffd98a" stroke-width="2.200" stroke-linecap="round"/><circle cx="25" cy="-36" r="3" fill="#e2553f" stroke="${CONTOUR}" stroke-width="1.600"/><circle cx="32" cy="-28" r="3" fill="#e2553f" stroke="${CONTOUR}" stroke-width="1.600"/>`;
/* le soleil a des oreilles et des moustaches */
const soleilChat=r=>{const or=`<path d="M${-r*.94} ${-r*.38} L${-r*.86} ${-r*1.5} L${-r*.16} ${-r*.98}Z" fill="#ffb03c" stroke="#d9822b" stroke-width="2.600" stroke-linejoin="round"/><path d="M${-r*.76} ${-r*.8} L${-r*.74} ${-r*1.22} L${-r*.44} ${-r}Z" fill="#ff9fb0"/>`;
  return rayonsDroits(r,12,'#ffc94d',r>30?6:4.5,.5)+or+`<g transform="scale(-1,1)">${or}</g>`;};
const moustaches=r=>`<path d="M${-r*.13} ${r*.08} H${r*.13} L0 ${r*.24}Z" fill="#ff7a8a" stroke="#7a4a12" stroke-width="1"/>`+ligne(`M${-r*.5} ${r*.18} L${-r*.95} ${r*.06} M${-r*.5} ${r*.32} L${-r*.92} ${r*.38} M${r*.5} ${r*.18} L${r*.95} ${r*.06} M${r*.5} ${r*.32} L${r*.92} ${r*.38}`,'#7a4a12',1.7);

/* ===================== LES PYRAMIDES =====================
   Des blocs de grès gravés qui se soudent en couloirs ; un bloc tout seul devient une
   statue, un obélisque ou une jarre. Les signes gravés sont des dessins à nous, ni des
   mots ni des symboles religieux. */
const GRAVURES=[
  /* un ibis */ 'M36 66 H62 M46 66 V54 M53 66 V54 M38 50 C40 40 56 38 64 46 C58 56 44 58 38 50Z M40 48 C34 42 40 34 35 30 C31 28 27 32 25 38',
  /* de l'eau */ 'M26 38 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 M26 50 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 M26 62 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6',
  /* une barque */ 'M24 48 C34 62 66 62 76 48 M34 55 V40 H52 V56 M60 56 L68 30 M24 48 L20 42 M76 48 L80 42',
  /* un chat assis */ 'M42 66 V50 C42 44 46 42 47 38 L46 29 L51 33 H55 L60 29 V38 C60 44 64 52 64 66Z M64 64 C72 64 72 54 68 52',
  /* un palmier */ 'M50 68 C48 56 49 48 51 42 M51 42 C44 32 34 34 30 42 M51 42 C46 30 38 26 32 28 M51 42 C58 32 68 34 72 42 M51 42 C56 30 64 26 70 28 M51 42 V28',
  /* un serpent */ 'M24 62 C32 50 38 66 46 56 C54 46 58 64 66 54 C72 46 66 38 70 32 M70 32 L77 30'];
function blocGrave(x,y,i,o){
  const c=contourMur(x,y,o), g=GRAVURES[i%6];
  const joint=i%2?`M${c.l} 78 H${c.r} M32 78 V${c.b} M70 78 V${c.b}`:`M${c.l} 78 H${c.r} M50 78 V${c.b} M20 78 V${c.b} M80 78 V${c.b}`;
  return `${forme(c.d,'#b08a50')}<path d="${joint} M${c.l} 21 H${c.r} ${i%2?'M44 '+c.t+' V21':'M64 '+c.t+' V21 M26 '+c.t+' V21'}" stroke="#7c5c30" stroke-width="2.600"/>
    ${c.n?'':ligne(`M${c.l+(c.w?0:14)} ${c.t+3} H${c.r-(c.e?0:14)}`,'#e0bd7e',4.6)}${c.s?'':ligne(`M${c.l+(c.w?0:14)} ${c.b-3} H${c.r-(c.e?0:14)}`,'#7c5c30',5)}
    <path d="${g}" transform="translate(1.200,1.600)" fill="none" stroke="#dcb878" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/><path d="${g}" fill="none" stroke="#6b4a24" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>
    ${c.bord?`<path d="${c.bord}" fill="none" stroke="#2e1d0c" stroke-width="3.400" stroke-linecap="round"/>`:''}`;
}
const STATUES=[
  /* l'obélisque à pointe d'or */
  ()=>`${forme('M20 95 V84 H80 V95Z','#8d6a3a','#2e1d0c',3.2)}${forme('M33 84 L38 22 L50 5 L62 22 L67 84Z','#c49b5c','#2e1d0c',3.4)}${forme('M53 22 H62 L67 84 H54Z','#93703e')}${forme('M38 22 L50 5 L62 22Z','#ffd04a','#2e1d0c',2.8)}${forme('M50 5 L62 22 H52Z','#d99a2b')}
    ${ligne('M44 32 H56 M43 38 l3.500 -3 l3.500 3 l3.500 -3 l3.500 3 M46 48 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M43 60 H57 M50 60 V68 M42 74 l4 -3 l4 3 l4 -3 l4 3','#6b4a24',2.6)}<path d="M33 84 L38 22 L50 5 L62 22 L67 84Z" fill="none" stroke="#2e1d0c" stroke-width="3.400" stroke-linejoin="round"/>`,
  /* la grande jarre peinte */
  ()=>`${forme('M34 95 C16 82 12 56 28 40 C34 34 37 30 36 22 H64 C63 30 66 34 72 40 C88 56 84 82 66 95Z','#c9774a','#3a1a0c',3.4)}${forme('M60 23 H64 C63 30 66 34 72 40 C88 56 84 82 66 95 H54 C72 80 74 56 62 42 C57 36 58 30 60 23Z','#9a5230')}
    ${forme('M32 12 H68 C71 12 71 23 68 23 H32 C29 23 29 12 32 12Z','#e09a5e','#3a1a0c',3)}${ligne('M30 30 C16 28 14 44 23 48 M70 30 C84 28 86 44 77 48','#3a1a0c',8)}${ligne('M30 30 C16 28 14 44 23 48 M70 30 C84 28 86 44 77 48','#c9774a',3.4)}
    ${forme('M19 58 C32 62 68 62 81 58 C82 64 82 70 80 75 C66 79 34 79 20 75 C18 70 18 64 19 58Z','#f0d9a8','#3a1a0c',2)}${ligne('M22 71 l6 -7 l6 8 l6 -8 l6 8 l6 -8 l6 8 l6 -8 l6 8 l6 -8 l4 6','#2f7f97',3.2)}${ligne('M32 47 Q50 52 68 47','#f0d9a8',2.6)}`,
  /* le chat de pierre, couché sur son socle */
  ()=>`${forme('M6 95 V83 H94 V95Z','#8d6a3a','#2e1d0c',3.2)}${ligne('M14 89 h8 m6 0 h8 m6 0 h8 m6 0 h8 m6 0 h8','#5f4522',2.4)}
    ${forme('M14 83 C12 70 20 60 34 58 L62 52 C76 52 90 62 90 83Z','#c49b5c','#2e1d0c',3.4)}${forme('M90 83 C90 70 84 60 74 55 C76 64 76 74 72 83Z','#93703e')}${ligne('M70 82 C66 72 72 64 80 66','#6b4a24',2.6)}
    ${forme('M4 83 C4 77 9 75 14 75 H42 V83Z','#c49b5c','#2e1d0c',3)}
    ${forme('M18 34 L17 10 L30 20 H42 L55 10 L54 34 C54 50 46 60 36 60 C26 60 18 50 18 34Z','#d0a868','#2e1d0c',3.4)}
    ${forme('M12 60 C12 44 16 34 20 30 L24 60Z M60 60 C60 44 56 34 52 30 L48 60Z','#2f7f97','#2e1d0c',2.4)}${ligne('M15 50 L22 47 M14 56 L23 54 M57 50 L50 47 M58 56 L49 54','#ffd04a',2.4)}
    ${ligne('M25 36 Q29 32 33 36 M39 36 Q43 32 47 36','#2e1d0c',2.8)}${ligne('M23 38 L19 39 M49 38 L53 39','#2e1d0c',2)}${forme('M33 43 H39 L36 46.500Z','#6b4a24')}${ligne('M36 46.500 V49 M31 50 Q36 53 41 50','#2e1d0c',2)}`];
const pyramideSVG=(x,y,i,o={})=>{
  const roc=o.roc, seul=roc&&![[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>roc.has((x+a)+','+(y+b)));
  return place(x,y,seul?`<ellipse cx="50" cy="95" rx="44" ry="5" fill="#000" opacity=".35"/>${STATUES[i%3]()}`:blocGrave(x,y,i,o));};
function fondPyramides(W,H,anim){
  const h=sema(33);let e='';for(let k=0;k<Math.round(W*H/9000);k++)e+=`<circle cx="${(h()*W).toFixed(0)}" cy="${(h()*H*.58).toFixed(0)}" r="${(1+h()*1.500).toFixed(1)}"/>`;
  /* une pyramide : la face éclairée, la face à l'ombre, et ses assises */
  const pyr=(cx,base,l,ht)=>{let a='';for(let k=1;k<9;k++){const t=k/9,y=base-ht*(1-t);a+=`M${(cx-l*t).toFixed(0)} ${y.toFixed(0)} L${(cx+l*.28*t).toFixed(0)} ${(y+ht*.012*k).toFixed(0)} `;}
    return `<path d="M${cx} ${base-ht} L${cx-l} ${base} H${cx+l}Z" fill="#33281f"/><path d="M${cx} ${base-ht} L${cx-l} ${base} L${cx+l*.28} ${base+ht*.1}Z" fill="#54412c"/><path d="${a}" stroke="#46351f" stroke-width="2.500" fill="none"/><path d="M${cx} ${base-ht} L${cx-l*.1} ${base-ht*.9} L${cx+l*.028} ${base-ht*.89}Z" fill="#8a6c3a"/>`;};
  const s=H*.72;
  const chameau=`<path d="M-20 0 L-18 -18 C-26 -20 -28 -28 -22 -34 C-17 -40 -12 -34 -8 -32 C-5 -42 2 -46 8 -34 C14 -30 20 -32 24 -40 C26 -48 26 -52 30 -54 C36 -56 42 -52 43 -48 L36 -46 C32 -40 32 -28 22 -20 L22 0 H18 L16 -17 C8 -14 -4 -15 -12 -17 L-15 0Z" fill="#1c1410"/><path d="M-4 -40 L8 -36 L6 -24 L-6 -26Z" fill="#7a3a30"/>`;
  return `<rect width="${W}" height="${H}" fill="#191b33"/><rect y="${H*.42}" width="${W}" height="${H*.32}" fill="#3a2a3a" opacity=".5"/>
    <g fill="#ffe9c4" opacity=".42">${e}</g>
    <path d="M${W*.86} ${H*.1} a${H*.05} ${H*.05} 0 1 0 ${H*.05} ${H*.066} a${H*.04} ${H*.04} 0 1 1 ${-H*.05} ${-H*.066}Z" fill="#fff0c4" opacity=".38"/>
    ${pyr(W*.88,s,W*.16,H*.24)}${pyr(W*.31,s+H*.02,W*.33,H*.5)}${pyr(W*.68,s+H*.03,W*.21,H*.33)}
    <path d="M0 ${s} Q${W*.25} ${s-H*.04} ${W*.5} ${s+H*.02} T${W} ${s} V${H} H0Z" fill="#40301e"/>
    ${traverse(W,.56,0,70,anim,`<g transform="translate(0,${(H*.83).toFixed(0)}) scale(.8)">${chameau}<g transform="translate(-78,2)">${chameau}</g><g transform="translate(-150,3) scale(.72)">${chameau}</g><path d="M-26 -30 Q-32 -34 -48 -44" stroke="#1c1410" stroke-width="2" fill="none"/></g>`)}
    <path d="M0 ${H*.86} Q${W*.3} ${H*.78} ${W*.62} ${H*.87} T${W} ${H*.84} V${H} H0Z" fill="#33261a"/>
    <path d="M${W*.05} ${H*.93} q${W*.05} -8 ${W*.1} 0 t${W*.1} 0 M${W*.55} ${H*.94} q${W*.05} -8 ${W*.1} 0 t${W*.1} 0 M${W*.3} ${H*.97} q${W*.04} -6 ${W*.08} 0" fill="none" stroke="#4a3822" stroke-width="3" stroke-linecap="round"/>`;
}
/* le sphinx : une statue endormie, que la lumière réveille */
function sphinx(lit,ouvre){
  const cl=(a,b)=>lit?b:a, T='#3a2410', S=cl('#c49b5c','#ecc886'), S2=cl('#9a7540','#c79f5e'), B=cl('#2c6f88','#3f9fc0'), O=cl('#d99a2b','#ffd04a');
  const coiffe=`<path d="M50 3 C70 3 79 14 80 28 L88 52 H70 L64 34Z" fill="${O}" stroke="${T}" stroke-width="2.600" stroke-linejoin="round"/><path d="M71 10 L64 19 M77.500 19 L66 26 M80.500 29 L67 34 M83 37 L69.500 41 M86 45.500 L71 48.500" stroke="${B}" stroke-width="4"/>`;
  return `<path d="M10 93 V64 C10 52 20 46 34 46 H66 C80 46 90 52 90 64 V93Z" fill="${S2}" stroke="${T}" stroke-width="2.600"/>
    ${coiffe}<g transform="translate(100,0) scale(-1,1)">${coiffe}</g>
    <path d="M33 17 C33 9 42 6 50 6 C58 6 67 9 67 17 C68 32 62 46 50 46 C38 46 32 32 33 17Z" fill="${S}" stroke="${T}" stroke-width="2.400"/>
    <path d="M32 15 Q50 8 68 15 L67 20 Q50 13 33 20Z" fill="${B}" stroke="${T}" stroke-width="1.600"/><path d="M47 11 C46 5 48 1 50 -1 C52 1 54 5 53 11Z" fill="${O}" stroke="${T}" stroke-width="1.600"/>
    ${lit?`<path d="M36 26 Q41.500 20.500 47 26 Q41.500 30.500 36 26Z M53 26 Q58.500 20.500 64 26 Q58.500 30.500 53 26Z" fill="#fff" stroke="${T}" stroke-width="1.800"/><circle cx="41.700" cy="25.700" r="2.300" fill="${T}"/><circle cx="58.300" cy="25.700" r="2.300" fill="${T}"/>`:`<path d="M36.500 26.500 Q41.500 30.500 47 26.500 M53 26.500 Q58.500 30.500 63.500 26.500" fill="none" stroke="${T}" stroke-width="2.200" stroke-linecap="round"/>`}
    <path d="M36 27 L32.500 29 M64 27 L67.500 29 M37 21 Q42 18.500 47 21 M53 21 Q58 18.500 63 21" stroke="${T}" stroke-width="1.700" fill="none" stroke-linecap="round"/><path d="M50 27 L48 34 H52" fill="none" stroke="${S2}" stroke-width="1.800" stroke-linejoin="round"/><path d="M44 38.500 Q50 ${lit?43:41} 56 38.500" fill="none" stroke="${T}" stroke-width="2" stroke-linecap="round"/>
    ${ouvre?[6,72.500].map(x=>`<path d="M${x} 93 V70 a8 8 0 0 1 8 -8 h5 a8 8 0 0 1 8 8 V93Z" fill="${S}" stroke="${T}" stroke-width="2.400"/><path d="M${x+1.200} 73 H${x+20}" stroke="${B}" stroke-width="4"/><path d="M${x+1.200} 78 H${x+20}" stroke="${O}" stroke-width="3"/><path d="M${x+7} 85 V93 M${x+14} 85 V93" stroke="${T}" stroke-width="1.900" stroke-linecap="round"/>`).join(''):`<path d="M10 72 h3 M10 80 h3 M87 72 h3 M87 80 h3" stroke="${T}" stroke-width="2"/>`}`;
}
const scarabee=hit=>`${hit?cueilli(39):''}
    ${ligne('M-17 -8 L-27 -16 L-30 -10 M-19 5 L-31 4 L-33 11 M-16 17 L-26 25 L-24 32 M17 -8 L27 -16 L30 -10 M19 5 L31 4 L33 11 M16 17 L26 25 L24 32',CONTOUR,6)}${ligne('M-17 -8 L-27 -16 L-30 -10 M-19 5 L-31 4 L-33 11 M-16 17 L-26 25 L-24 32 M17 -8 L27 -16 L30 -10 M19 5 L31 4 L33 11 M16 17 L26 25 L24 32','#d99a2b',2.6)}
    <path d="M-7 -29 L-12 -36 M7 -29 L12 -36" stroke="${CONTOUR}" stroke-width="3.400" stroke-linecap="round"/><path d="M-11 -22 C-11 -32 11 -32 11 -22Z" fill="#ffc93c" stroke="${CONTOUR}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-17 -10 C-18 -22 -10 -25 0 -25 C10 -25 18 -22 17 -10Z" fill="#2f9fc0" stroke="${CONTOUR}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-17 -10 H17 C24 6 18 30 0 32 C-18 30 -24 6 -17 -10Z" fill="#ffc93c" stroke="${CONTOUR}" stroke-width="3.200" stroke-linejoin="round"/>
    <path d="M2 -8 H16 C22 6 16 27 2 30Z" fill="#e09a24"/><path d="M0 -10 V31" stroke="${CONTOUR}" stroke-width="2.600"/>
    ${ligne('M-14 0 Q-7 4 -3 1 M-15 9 Q-8 13 -3 10 M-12 18 Q-7 21 -3 19 M14 0 Q7 4 3 1 M15 9 Q8 13 3 10 M12 18 Q7 21 3 19','#b8741a',2.2)}${ligne('M-12 -5 Q-16 2 -14 8','#fff6c8',3)}<path d="M-10 -19 Q-3 -22 3 -21" fill="none" stroke="#c8f0ff" stroke-width="2.600" stroke-linecap="round"/>`;
/* un soleil d'orfèvre : pointes d'or et perles bleues ; du khôl autour des yeux */
function soleilOr(r){let p='';for(let k=0;k<12;k++){const a=(k+.5)*Math.PI/6;p+=`<circle cx="${(Math.cos(a)*(r+12)).toFixed(1)}" cy="${(Math.sin(a)*(r+12)).toFixed(1)}" r="${r>30?3.400:2.600}" fill="#3fb0d4"/>`;}
  return `<path d="${couronne(12,r+1,r+17)}" fill="#ffc93c"/><path d="${couronne(12,r-1,r+9)}" fill="#ff9d3c"/>${p}`;}
const khol=r=>ligne(`M${-r*.44} ${-r*.13} L${-r*.72} ${r*.02} M${r*.44} ${-r*.13} L${r*.72} ${r*.02} M${-r*.5} ${-r*.42} Q${-r*.3} ${-r*.56} ${-r*.12} ${-r*.4} M${r*.5} ${-r*.42} Q${r*.3} ${-r*.56} ${r*.12} ${-r*.4}`,'#7a4a12',2);

/* ===================== LES DINOSAURES ===================== */
const jambe=(x,l,h,c,t)=>`<path d="M${x} ${94-h} V91 Q${x} 95 ${x+4} 95 H${x+l-2} Q${x+l+1} 95 ${x+l} 91 V${94-h}" fill="${c}" stroke="${t}" stroke-width="2.800" stroke-linejoin="round"/><path d="M${x+3} 95 v-3 M${x+l*.5} 95 v-3 M${x+l-2.500} 95 v-3" stroke="${t}" stroke-width="1.700"/>`;
const DINOS=[
  /* tricératops */
  {t:'#4a2410',s:(a,k)=>{const T='#4a2410',C='#e58a45',V='#ffd9a0',F='#b9602a';return `
    ${jambe(30,13,20,F,T)}${jambe(72,13,20,F,T)}${forme('M32 58 C44 40 76 38 88 58 C93 64 98 66 99 74 C94 76 90 74 88 72 C88 86 78 88 60 88 C40 88 28 78 32 58Z',C,T,3.4)}${jambe(42,14,18,C,T)}${jambe(62,14,18,C,T)}
    <g fill="${F}"><circle cx="62" cy="54" r="4.500"/><circle cx="74" cy="58" r="3.500"/><circle cx="68" cy="66" r="3"/></g>
    ${forme('M50 24 C60 28 62 44 58 58 C54 70 44 74 36 72 L22 40 C26 28 38 20 50 24Z','#f2b066',T,3.2)}<g fill="#e2553f"><circle cx="49" cy="33" r="3.400"/><circle cx="53.500" cy="43" r="3.400"/><circle cx="53" cy="54" r="3.400"/><circle cx="47" cy="63.500" r="3.200"/></g>
    ${forme('M29 38 C22 30 18 22 19 12 C28 18 36 26 38 36Z','#fff6e0',T,2.8)}${forme('M42 38 C38 28 38 20 42 11 C48 20 50 30 49 39Z','#fff6e0',T,2.8)}
    ${forme('M24 42 C32 34 48 38 50 50 C52 64 42 72 28 72 C16 72 4 70 4 62 C4 56 12 54 16 50 C18 47 20 45 24 42Z',C,T,3.2)}${forme('M4 63 C12 64 24 62 32 71 C20 73 4 71 4 63Z',V)}${forme('M8 56 C5 50 6 45 9 42 C13 46 15 50 15 52Z','#fff6e0',T,2.4)}
    ${oeil(32,52,5.6,'#a8e06a')}<circle cx="11" cy="60" r="1.400" fill="${T}"/>${ligne('M10 66.500 Q20 69 28 64.500',T,2.2)}<ellipse cx="40" cy="61" rx="3.600" ry="2.400" fill="#ff7a6a" opacity=".7"/>`;}},
  /* stégosaure */
  {s:(a,k)=>{const T='#17322a',C='#63b38a',V='#dcf2c8',F='#3f8566';const pl=[[32,42,-30,.7],[42,33,-16,.95],[55,29,-2,1.15],[68,33,14,1],[79,43,30,.72]].map(([x,y,r,e])=>`<path transform="translate(${x},${y}) rotate(${r}) scale(${e})" d="M-8 6 L-10 -10 L0 -24 L10 -10 L8 6Z" fill="#f08a5a" stroke="${T}" stroke-width="2.800" stroke-linejoin="round"/><path transform="translate(${x},${y}) rotate(${r}) scale(${e})" d="M0 -17 V0 M-4 -8 V1 M4 -8 V1" stroke="#c75c34" stroke-width="2" stroke-linecap="round"/>`).join('');
    return `<path d="M92 60 L99 50 M95 66 L100 60" stroke="${T}" stroke-width="7" stroke-linecap="round"/><path d="M92 60 L99 50 M95 66 L100 60" stroke="#fff6e0" stroke-width="3" stroke-linecap="round"/>${pl}
    ${jambe(26,12,20,F,T)}${jambe(68,13,22,F,T)}${forme('M20 62 C26 42 44 33 58 33 C76 34 82 50 88 58 C91 62 95 63 97 67 C92 74 86 74 82 72 C80 84 70 86 54 86 C38 86 24 82 20 72Z',C,T,3.4)}${forme('M28 79 C40 88 70 88 81 73 C80 84 70 86 54 86 C42 86 34 84 28 79Z',V)}${jambe(37,13,18,C,T)}${jambe(58,14,18,C,T)}
    ${ligne('M44 50 q4 4 8 0 M58 48 q4 4 8 0 M52 60 q4 4 8 0 M68 60 q4 4 8 0',F,2.6)}
    ${forme('M28 58 C22 50 8 52 4 62 C2 70 6 78 14 78 C22 79 30 78 32 70Z',C,T,3.2)}${oeil(18,63,5.2,'#ffd36a')}<circle cx="6.500" cy="66" r="1.300" fill="${T}"/>${ligne('M7 72 Q13 75 19 71.500',T,2.2)}<ellipse cx="25" cy="70" rx="3" ry="2" fill="#ff8f8f" opacity=".75"/>`;}},
  /* un jeune tyrannosaure, tout content */
  {s:(a,k)=>{const T='#2a1a44',C='#8f7fd6',V='#e8defc',F='#6656ab';return `
    ${forme('M58 70 C72 72 86 66 98 50 C99 68 88 88 64 90Z',C,T,3.2)}${ligne('M84 66 L89 73 M76 71 L80 79 M92 60 L96 66',F,3)}
    ${forme('M34 48 C50 46 72 56 74 74 C75 88 62 91 50 91 C36 91 30 82 30 70Z',C,T,3.4)}${forme('M32 58 C40 60 48 68 47 82 C46 88 42 90 39 88 C32 84 30 76 30 68Z',V)}
    ${forme('M34 94 C32 86 38 82 46 84 V76 C56 72 64 80 60 88 C60 94 58 95 54 95 H37 Q34.500 95.500 34 94Z',C,T,2.8)}${forme('M58 95 C56 88 60 85 66 86 C74 86 76 95 72 95Z',F,T,2.6)}
    <g${animAttr(a,'a-respire',k,4.2)}>${pivotSVG(46,50,46)}${forme('M22 10 C38 2 64 6 66 26 C67 42 60 50 46 51 H22 C10 51 5 44 6 36 C7 30 12 28 14 24 C15 18 17 13 22 10Z',C,T,3.4)}${forme('M8 41 C20 40 34 42 44 38 C42 47 36 51 28 51 H20 C12 51 8 47 8 41Z',V)}
    ${ligne('M10 39.500 C22 40 36 42 47 33',T,2.4)}<path d="M14 40 l2 4 l2.500 -4 M23 40.500 l2 4 l2.500 -4 M32 40 l2 3.600 l2.500 -4.400" fill="#fff" stroke="${T}" stroke-width="1.200" stroke-linejoin="round"/>${oeil(33,24,6.8,'#ffe27a')}<circle cx="12" cy="31" r="1.500" fill="${T}"/><ellipse cx="50" cy="38" rx="4" ry="2.600" fill="#ff8f8f" opacity=".75"/>${ligne('M50 10 L54 16 M57 14 L60 20 M61 22 L62 28',F,3.2)}</g>
    ${ligne('M36 58 Q28 58 26 65 M44 62 Q38 64 37 70',T,8)}${ligne('M36 58 Q28 58 26 65 M44 62 Q38 64 37 70',C,3.8)}`;}},
  /* diplodocus */
  {s:(a,k)=>{const T='#12304a',C='#6fb4d8',V='#dff2fb',F='#4a87b0';return `
    ${forme('M74 60 C86 60 92 68 99 80 C88 82 80 80 72 78Z',C,T,3.2)}${jambe(34,12,20,F,T)}${jambe(70,12,20,F,T)}
    ${forme('M30 34 C24 48 28 54 40 52 C58 44 82 50 84 68 C85 82 74 86 60 86 C42 86 30 80 24 66 C16 52 16 36 18 24 L32 22Z',C,T,3.4)}${forme('M28 72 C40 86 72 88 82 74 C80 84 72 86 60 86 C46 86 34 82 28 72Z',V)}${jambe(43,13,17,C,T)}${jambe(60,13,17,C,T)}
    <g${animAttr(a,'a-respire',k,4.8)}>${pivotSVG(26,36,40)}${forme('M22 8 C34 4 42 12 41 22 C40 32 32 36 22 35 C10 36 2 32 3 25 C4 19 10 20 14 16 C16 12 18 9 22 8Z',C,T,3.2)}${forme('M4 27 C12 28 20 28 26 33 C16 37 4 35 4 27Z',V)}${oeil(26,18,5.6,'#ffd36a')}<circle cx="7.500" cy="23.500" r="1.300" fill="${T}"/>${ligne('M8 30 Q16 33 24 28',T,2.2)}<ellipse cx="34" cy="26" rx="3.200" ry="2.200" fill="#ff8f8f" opacity=".75"/></g>
    <g fill="${F}"><circle cx="54" cy="58" r="4"/><circle cx="66" cy="56" r="3"/><circle cx="74" cy="64" r="3.600"/><circle cx="25" cy="50" r="2.600"/></g>
    ${forme('M52 48 C50 42 55 40 58 43 C61 40 66 42 64 48 L58 52Z','#ff7a8a',T,1.6)}`;}},
  /* ankylosaure : une cuirasse et une massue */
  {s:(a,k)=>{const T='#3a2a10',C='#b7a04a',V='#f3e6b0',F='#87722c';return `
    ${ligne('M80 72 C88 74 92 66 92 58',T,10)}${ligne('M80 72 C88 74 92 66 92 58',C,4.6)}${forme('M84 50 C82 42 88 38 92 41 C98 38 102 44 98 50 C100 57 94 61 90 58 C85 60 82 55 84 50Z',F,T,2.8)}
    ${jambe(26,13,16,F,T)}${jambe(68,13,16,F,T)}${forme('M16 72 C16 46 34 36 52 36 C72 36 86 48 86 72 C86 84 74 87 52 87 C30 87 16 84 16 72Z',C,T,3.4)}
    ${forme('M17 66 C20 46 36 36 52 36 C70 36 84 46 86 66 C66 72 36 72 17 66Z',F,T,2.8)}
    ${[[30,50],[44,43],[58,43],[72,49],[24,62],[38,57],[52,56],[66,57],[79,61]].map(([x,y])=>`<path d="M${x-5} ${y+4} L${x} ${y-6} L${x+5} ${y+4} Q${x} ${y+7} ${x-5} ${y+4}Z" fill="${V}" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`).join('')}
    ${jambe(38,14,13,C,T)}${jambe(56,14,13,C,T)}
    ${forme('M26 58 C18 54 6 60 4 68 C2 76 8 82 18 82 C28 82 34 78 34 70Z',C,T,3.2)}${forme('M20 58 L16 48 L27 55Z',V,T,2.2)}${oeil(18,67,5,'#a8e06a')}<circle cx="6.500" cy="71" r="1.200" fill="${T}"/>${ligne('M7 76 Q14 79 21 75',T,2.2)}<ellipse cx="27" cy="74" rx="3" ry="2" fill="#ff7a6a" opacity=".7"/>`;}},
  /* parasaurolophus, avec sa crête-trompette */
  {s:(a,k)=>{const T='#451a35',C='#e07f9f',V='#ffe3e0',F='#b04f74';return `
    ${forme('M66 62 C80 60 90 54 99 42 C101 58 92 76 70 82Z',C,T,3.2)}${forme('M46 95 C44 86 52 84 56 86 L58 74 H72 C74 84 70 88 68 91 Q68 95 64 95Z',F,T,2.8)}
    ${forme('M28 40 C44 38 72 50 74 68 C75 82 64 86 52 86 C36 86 28 74 26 58Z',C,T,3.4)}${forme('M27 54 C36 58 44 68 44 82 C36 80 28 70 27 54Z',V)}${ligne('M52 52 L48 60 M61 56 L56 65 M69 63 L63 71',F,3.4)}
    ${forme('M36 95 C34 88 40 85 45 86 V76 C54 72 62 78 59 88 Q60 95 55 95Z',C,T,2.8)}
    <g${animAttr(a,'a-respire',k,4.5)}>${pivotSVG(32,40,44)}${forme('M34 14 C46 6 58 4 72 10 C76 13 74 17 70 17 C60 17 50 22 42 30Z',F,T,3)}${ligne('M48 14 C56 11 62 11 68 13','#ffd98a',3)}
    ${forme('M22 14 C34 8 46 14 46 26 C46 38 38 44 28 44 C22 42 18 40 12 40 C4 40 1 34 4 30 C8 26 13 26 16 22 C17 18 19 16 22 14Z',C,T,3.2)}${forme('M4 34 C12 35 20 34 28 42 C20 43 18 40 12 40 C7 40 4 38 4 34Z',V)}${oeil(29,24,5.8,'#7cd8ff')}<circle cx="8" cy="31.500" r="1.300" fill="${T}"/>${ligne('M9 37 Q17 38 23 35',T,2.2)}<ellipse cx="37" cy="33" rx="3.200" ry="2.200" fill="#fff" opacity=".5"/></g>
    ${ligne('M34 58 Q26 60 26 67 M42 62 Q36 66 36 72',T,7.6)}${ligne('M34 58 Q26 60 26 67 M42 62 Q36 66 36 72',C,3.4)}`;}}];
const dinoSVG=(x,y,i,o={})=>place(x,y,`<ellipse cx="50" cy="95.500" rx="43" ry="4.500" fill="#000" opacity=".35"/>${DINOS[i%6].s(o.anim,i)}`);
function fondDinos(W,H,anim){
  const fougere=(x,y,l,c,s)=>{let d='';for(let k=0;k<7;k++){const a=Math.PI*(.12+.76*k/6),ux=Math.cos(a)*l,uy=-Math.sin(a)*l;
      const x1=ux*.5,y1=uy*.9,x2=ux,y2=uy*.72;d+=`M0 0 Q${x1.toFixed(0)} ${y1.toFixed(0)} ${x2.toFixed(0)} ${y2.toFixed(0)} Q${(x1*.8+8*Math.sign(ux||1)).toFixed(0)} ${(y1*.62).toFixed(0)} 0 0Z `;}
    return `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)})"><g${animAttr(anim&&s!==undefined,'a-respire',s||0,6)}>${pivotSVG(0,0,l)}<path d="${d}" fill="${c}"/></g></g>`;};
  const vx=W*.7, vb=H*.66;
  const longcou=`<path d="M-64 4 C-50 -8 -44 -26 -20 -30 C2 -34 18 -32 26 -46 C32 -62 32 -84 46 -92 C54 -96 64 -92 68 -86 C66 -82 56 -82 52 -78 C46 -66 48 -44 38 -30 C36 -24 34 -20 32 -16 L34 14 H24 L20 -8 C10 -4 -4 -4 -12 -8 L-14 14 H-24 L-26 -10 C-38 -2 -50 6 -64 4Z" fill="#3f4426"/>`;
  const ptero=`<path d="M0 0 C-10 -14 -30 -22 -52 -16 C-38 -12 -34 -6 -30 2 C-22 -2 -14 2 -8 8 L-2 16 L4 8 C10 0 20 -4 28 -2 C32 -10 38 -14 50 -16 C30 -24 14 -14 8 -2 L18 -10 L10 -4Z" fill="#4e4a2c"/>`;
  return `<rect width="${W}" height="${H}" fill="#2a2618"/><rect y="0" width="${W}" height="${H*.4}" fill="#3a2a1c" opacity=".55"/>
    <circle cx="${W*.2}" cy="${H*.32}" r="${H*.13}" fill="#e8a04a" opacity=".12"/><circle cx="${W*.2}" cy="${H*.32}" r="${H*.18}" fill="#e8a04a" opacity=".06"/>
    <g fill="#8a7a5a" opacity=".18"><g${animAttr(anim,'a-taches',1,16)}><ellipse cx="${vx+6}" cy="${H*.2}" rx="34" ry="16"/><ellipse cx="${vx+34}" cy="${H*.14}" rx="42" ry="19"/><ellipse cx="${vx+78}" cy="${H*.09}" rx="54" ry="20"/></g></g>
    <path d="M${vx-W*.3} ${vb} C${vx-W*.14} ${vb-H*.1} ${vx-W*.08} ${vb-H*.34} ${vx-W*.045} ${H*.27} L${vx-W*.02} ${H*.285} L${vx+W*.01} ${H*.27} L${vx+W*.045} ${H*.28} C${vx+W*.09} ${vb-H*.32} ${vx+W*.16} ${vb-H*.1} ${vx+W*.34} ${vb}Z" fill="#453524"/>
    <path d="M${vx-W*.02} ${H*.285} L${vx-W*.03} ${H*.36} L${vx-W*.01} ${H*.42} L${vx-W*.035} ${H*.5} M${vx+W*.012} ${H*.275} L${vx+W*.03} ${H*.38} L${vx+W*.015} ${H*.44}" fill="none" stroke="#c75a2c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/>
    <path d="M0 ${H*.62} Q${W*.2} ${H*.52} ${W*.42} ${H*.64} T${W} ${H*.6} V${H} H0Z" fill="#33361f"/>
    ${traverse(W,.4,0,80,anim,`<g transform="translate(0,${(H*.74).toFixed(0)})">${longcou}<g transform="translate(-120,4) scale(.55)">${longcou}</g></g>`)}
    <path d="M0 ${H*.78} Q${W*.3} ${H*.7} ${W*.6} ${H*.79} T${W} ${H*.76} V${H} H0Z" fill="#262b18"/>
    ${traverse(W,.62,2,38,anim,`<g transform="translate(0,${(H*.17).toFixed(0)})">${ptero}</g>`)}
    ${fougere(W*.04,H*.99,H*.24,'#3a4424',0)}${fougere(W*.97,H*1.01,H*.27,'#3a4424',1)}${fougere(W*.56,H*1.03,H*.17,'#343d20')}`;
}
/* le nid : l'œuf dort ; au bon rayon il se fend et le petit sort la tête, un bout de coquille pour chapeau */
function nid(lit,ouvre){
  const cl=(a,b)=>lit?b:a, T='#4a3018', Q=cl('#e9dcbc','#fff6dc');
  const taches=`<g fill="${cl('#9fb98a','#a9d48a')}"><ellipse cx="17" cy="58" rx="5" ry="6.500"/><ellipse cx="84" cy="64" rx="5" ry="7"/><ellipse cx="22" cy="75" rx="3.500" ry="4.500"/><ellipse cx="79" cy="49" rx="3" ry="4"/>${lit?'':'<ellipse cx="40" cy="20" rx="6" ry="5"/><ellipse cx="62" cy="33" rx="5" ry="6"/><ellipse cx="33" cy="38" rx="4" ry="5"/><ellipse cx="59" cy="13" rx="3.500" ry="3"/>'}</g>`;
  const petit=`${ligne('M34 28 Q28 24 27 18 M66 28 Q72 24 73 18','#23492f',0)}<path d="M50 9 C66 9 73 20 72 31 C71 43 62 48 50 48 C38 48 29 43 28 31 C27 20 34 9 50 9Z" fill="#7cc97a" stroke="#1d4028" stroke-width="2.600"/><path d="M50 33 C60 33 65 36 64 40 C62 46 57 48 50 48 C43 48 38 46 36 40 C35 36 40 33 50 33Z" fill="#e4f6c4"/>
      ${oeil(40.500,28,5,'#ffe27a')}${oeil(59.500,28,5,'#ffe27a')}<circle cx="47.500" cy="36.500" r="1.100" fill="#1d4028"/><circle cx="52.500" cy="36.500" r="1.100" fill="#1d4028"/><path d="M44 40.500 Q50 45 56 40.500" fill="none" stroke="#1d4028" stroke-width="2" stroke-linecap="round"/><ellipse cx="33.500" cy="36" rx="3" ry="2" fill="#ff8f8f" opacity=".8"/><ellipse cx="66.500" cy="36" rx="3" ry="2" fill="#ff8f8f" opacity=".8"/>
      <path d="M33 17 C35 5 43 -2 51 -2 C60 -2 67 6 68 17 L62 13 L57 19 L51 13 L45 19 L39 13Z" fill="${Q}" stroke="${T}" stroke-width="2.400" stroke-linejoin="round"/><ellipse cx="50" cy="5" rx="4" ry="3" fill="#a9d48a"/>`;
  const branches=(a,b,c)=>`<path d="${a}" stroke="${T}" stroke-width="7.500" stroke-linecap="round" fill="none"/><path d="${a}" stroke="${b}" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  return `${lit?petit:''}
    <path d="${lit?'M8 62 C8 54 10 48 13 42 L22 48 L30 40 L39 48 L48 40 L57 48 L66 40 L76 48 L87 42 C90 48 92 54 92 62 C92 84 74 95 50 95 C26 95 8 84 8 62Z':'M50 3 C72 3 92 34 92 62 C92 84 74 95 50 95 C26 95 8 84 8 62 C8 34 28 3 50 3Z'}" fill="${Q}" stroke="${T}" stroke-width="2.800" stroke-linejoin="round"/>
    ${taches}${lit?'':`<path d="M28 27 C32 18 38 12 45 10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`}
    ${branches('M3 80 L26 88 M97 80 L74 88',cl('#8a5f32','#b07c44'))}${branches('M1 88 L30 95 M99 88 L70 95 M12 78 L18 96 M88 78 L82 96',cl('#a8743c','#cf9650'))}${branches('M6 95 L34 90 M94 95 L66 90',cl('#8a5f32','#b07c44'))}
    ${ouvre?`<path d="M4 82 C-2 78 -2 72 1 69 C6 72 8 77 7 82Z M96 82 C102 78 102 72 99 69 C94 72 92 77 93 82Z" fill="${cl('#4f8a45','#6fb85c')}" stroke="#1d3a17" stroke-width="1.800" stroke-linejoin="round"/>`:''}`;
}
const ammonite=hit=>{let c='';for(let k=0;k<15;k++){const a=-.5+k*.36,R=25-k*.55,r=R-9;c+=`M${(Math.cos(a)*r).toFixed(1)} ${(Math.sin(a)*r).toFixed(1)} L${(Math.cos(a+.14)*R).toFixed(1)} ${(Math.sin(a+.14)*R).toFixed(1)} `;}
  let sp='';for(let k=0;k<=70;k++){const a=-.6+k*.235,R=26*Math.exp(-k*.0245);sp+=(k?'L':'M')+(Math.cos(a)*R).toFixed(1)+' '+(Math.sin(a)*R).toFixed(1);}
  return `${hit?cueilli(38):''}<path d="M20 -16 C32 -14 36 -2 33 8 C28 6 24 4 21 4Z" fill="#c98a4a" stroke="${CONTOUR}" stroke-width="3" stroke-linejoin="round"/>
    <circle r="27" fill="#e9b565" stroke="${CONTOUR}" stroke-width="3.200"/><path d="M19 17 A25.500 25.500 0 0 1 -19 17 C-8 24 8 24 19 17Z" fill="#b8772f" opacity=".7"/><path d="${c}" stroke="#b8772f" stroke-width="3" stroke-linecap="round"/><path d="${sp}" fill="none" stroke="${CONTOUR}" stroke-width="2.600" stroke-linecap="round"/>
    <path d="M-19 -12 Q-14 -20 -5 -22.500" fill="none" stroke="#fff3cf" stroke-width="3.200" stroke-linecap="round"/>`;};
/* des plaques de stégosaure à la place des rayons */
function plaques(r){let s='';for(let k=0;k<10;k++){const g=k%2;s+=`<path transform="rotate(${k*36+18})" d="M${r-3} -7 L${r+7} -${g?8:7} L${r+(g?17:13)} 0 L${r+7} ${g?8:7} L${r-3} 7Z" fill="${g?'#ff8a3c':'#ffc94d'}" stroke="#c7651f" stroke-width="1.800" stroke-linejoin="round"/>`;}return s;}
const ecailles=r=>`<g fill="#ff8a2a" opacity=".45"><circle cx="${r*.1}" cy="${-r*.68}" r="${r*.1}"/><circle cx="${r*.38}" cy="${-r*.58}" r="${r*.08}"/><circle cx="${-r*.18}" cy="${-r*.56}" r="${r*.07}"/><circle cx="${-r*.66}" cy="${r*.34}" r="${r*.08}"/></g>`;

return {
  espace:{label:'L’espace', noms:{rock:'Météorite',fruit:'Cristal'}, trait:'#2b3350',
    fond:fondEspace, obstacle:meteorite, maison:baseLunaire, socle:solLunaire, fruit:cristal, rayons:flammes, parure:taches},
  dragons:{label:'Les dragons', noms:{rock:'Dragon',fruit:'Pitaya',f:true}, trait:'#3a3350',
    fond:fondDragons, obstacle:dragonSVG, maison:donjon, socle:solHerbe('#3f6b45','#12301f','#7fb56a'), fruit:pitaya, rayons:roueDeFeu, parure:petitsCrocs},
  chats:{label:'Les chats', noms:{rock:'Chat',fruit:'Pelote',f:true}, trait:'#4a2338',
    fond:fondChats, obstacle:chatSVG, maison:maisonChat, socle:solHerbe('#6b4a63','#2a1626','#a87f9c'), fruit:pelote, rayons:soleilChat, parure:moustaches},
  pyramides:{label:'Les pyramides', noms:{rock:'Pierre',fruit:'Scarabée'}, trait:'#3a2410',
    fond:fondPyramides, obstacle:pyramideSVG, maison:sphinx, socle:solHerbe('#8a6a3c','#33200e','#c9a262'), fruit:scarabee, rayons:soleilOr, parure:khol},
  dinosaures:{label:'Les dinosaures', noms:{rock:'Dino',fruit:'Ammonite',f:true}, trait:'#4a3018',
    fond:fondDinos, obstacle:dinoSVG, maison:nid, socle:solHerbe('#4f5a2c','#1e2410','#8fa352'), fruit:ammonite, rayons:plaques, parure:ecailles}
};
})();
