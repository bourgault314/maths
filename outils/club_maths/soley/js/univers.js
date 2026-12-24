"use strict";
/* =====================================================================
   Solèy — LES UNIVERS INVENTÉS (24/12/2026, demande de Gwenael : « d'autres univers …
   qu'il n'y a pas à La Réunion … pas bâclé, dans le détail, comme les autres mondes »)

   Seulement dans « Crée ton niveau » : aucun niveau du jeu ne s'y passe, la carte ne les
   montre pas. Tout est dessiné ici, rien ne reprend un personnage ni un décor connu.

   Un univers = { label, noms, trait, fond, obstacle, maison, socle, fruit, rayons, parure }
     fond(W,H,anim)      le paysage : SOMBRE et peu contrasté (les rayons se lisent dessus)
     obstacle(x,y,i,o)   même signature que les peaux de render.js (PEAUX)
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
  const m=METEORES[(x*7+y*13+i)%3];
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
      ()=>ligne('M16 48 L32 40 L46 48 L66 36 L84 44 M46 48 L52 66 L42 84 M52 66 L70 74','#3a3146',7)+ligne('M16 48 L32 40 L46 48 L66 36 L84 44 M46 48 L52 66 L42 84 M52 66 L70 74','#e2b45c',3.4)+trou([32,62,7])+trou([56,22,6])][(x*7+y*13+i)%3]()}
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

return {
  espace:{label:'L’espace', noms:{rock:'Météorite',fruit:'Cristal'}, trait:'#2b3350',
    fond:fondEspace, obstacle:meteorite, maison:baseLunaire, socle:solLunaire, fruit:cristal, rayons:flammes, parure:taches}
};
})();
