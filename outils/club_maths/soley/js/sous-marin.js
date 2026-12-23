"use strict";
/* =====================================================================
   Solèy — LE MONDE SOUS-MARIN DES ÉLÈVES (23/12/2026, idée de Gwenael)

   Un seul médaillon « sous-marin » en bas de la carte, et un petit dans la bulle du
   haut : on clique, on plonge. Sous l'eau, La Réunion vue en entier, du sommet au fond
   de l'océan ; les niveaux des élèves sont des bulles. TOUJOURS ouvert, même sans
   niveau, sans code, ou serveur muet : « Crée ton niveau » est ici.

   LA FORME SOUS LA MER EST LA VRAIE, vue du sud (hauteurs étirées), d'après :
   · Lénat et al., relief sous-marin de l'est de l'île (archimer.ifremer.fr/doc/00268/37930) :
     fond presque plat à plus de 4 000 m, base de 200 à 240 km, île de 50 × 70 km ;
     pente douce au rivage, très raide (jusqu'à 24°) de −100 à −500 m, 7,5° jusqu'à −1 500 m,
     puis un long talus ; à l'EST, un large plateau presque plat de −500 à −2 000 m, semé de cônes ;
   · Michon et al., JGR 2007 : volcan bouclier haut de 7 km, large de 220 à 240 km.
   Les niveaux eux-mêmes : niveaux-eleves.js, qui remplit .liste et .miens.
   ===================================================================== */
var SousMarin=(function(){
  let graine=5;
  const R=()=>(graine=(graine*16807)%2147483647)/2147483647, n=x=>+x.toFixed(1);
  /* un mouvement : « Animations : non », mouvement réduit et onglet caché l'arrêtent (classe `anim`) */
  const vie=(nom,duree,retard,dedans)=>`<g class="anim ${nom}" style="animation-duration:${duree}s;animation-delay:-${retard}s">${dedans}</g>`;
  const pose=(d,x,y,e,miroir)=>`<g transform="translate(${n(x)} ${n(y)}) scale(${miroir?-e:e} ${e})">${d}</g>`;

  /* ---------- Les dessins ---------- */
  const COQUE=`<g stroke="#3a2205" stroke-width="1.6" stroke-linejoin="round"><path d="M-27 0L-38-9V11L-27 3Z" fill="#e8902a"/><path d="M-39-7Q-44 1-39 9" fill="none" stroke="#cfd8e6" stroke-width="3" stroke-linecap="round"/><path d="M-6-14V-24H8V-14Z" fill="#f2a62f"/><path d="M2-24V-32H9" fill="none" stroke-width="5"/><path d="M2-24V-32H9" fill="none" stroke="#cfd8e6" stroke-width="2.6"/><path d="M-30 1C-30-11-16-16 2-16C20-16 32-9 32 1S20 17 2 17C-16 17-30 13-30 1Z" fill="#ffc94d"/><path d="M-29 5C-24 14-12 17 2 17S30 12 31.500 4C18 10-14 11-29 5Z" fill="#e8902a" stroke="none"/><path d="M-22-6C-14-12-4-13 6-13" fill="none" stroke="#fff3c4" stroke-width="2.400" stroke-linecap="round"/>${[[-14,5],[2,5],[18,6.2]].map(([x,r])=>`<circle cx="${x}" cy="0" r="${r}" fill="#9fe6ff"/><path d="M${n(x-r*.5)} ${n(-r*.3)}q${n(r*.3)} ${n(-r*.4)} ${n(r*.7)} ${n(-r*.35)}" fill="none" stroke="#fff" stroke-width="1.300" stroke-linecap="round"/>`).join('')}</g>`;
  const icone=`<rect width="46" height="46" fill="#bfeaf8"/><path d="M10 14.500L14 10L17 5.500L19.500 8L22 5L25 9L28 9.500L31 6.500H33L37 14.500Z" fill="#4f9a4a" stroke="#1f4a35" stroke-width=".9" stroke-linejoin="round"/><path d="M29 8.500L31 6.500H33L37 14.500H31.500Z" fill="#5a3f48"/><path d="M32 6.500L34 14" stroke="#ff7a2e" stroke-width="1.300"/><rect y="14" width="46" height="32" fill="#1a86b4"/><rect y="27" width="46" height="19" fill="#0f5a90"/><path d="M10 14H37L38.500 19L46 24V46H0V32L6 25L8.500 19Z" fill="#2c4a78" stroke="#152c54" stroke-width=".8"/><path d="M0 42Q12 38 24 42T46 41V46H0Z" fill="#101f45"/><path d="M0 14q2.900-2.600 5.750 0t5.750 0t5.750 0t5.750 0t5.750 0t5.750 0t5.750 0t5.750 0" fill="none" stroke="#fff" stroke-width="1.700"/><g transform="translate(23.500 30) scale(.44)">${COQUE}</g><g fill="none" stroke="#d9f6ff"><circle cx="7" cy="26" r="1.500"/><circle cx="9.500" cy="21" r="1"/></g>`;
  const petit=`<svg width="31" height="23" viewBox="-46 -36 82 58" aria-hidden="true">${COQUE}</svg>`;
  const tortue=`<g stroke="#12303a"><path d="M9-3C16-14 24-16 28-13C24-8 18-3 12 1Z" fill="#6fa36a"/><path d="M-10 3C-16 8-20 9-22 7C-20 3-15 0-11 0Z" fill="#6fa36a"/><path d="M15-1C20-5 27-5 28-1S21 5 15 4Z" fill="#83b87b"/><path d="M-15 2C-13-9 10-12 17 1C9 8-9 8-15 2Z" fill="#8a6a3c"/><path d="M-8-3L-3-6L3-6L7-2L2 2L-5 2Z" fill="#b08b52" stroke="#6b4f2a"/><path d="M6 5C6 12 2 17-2 17C-3 12 0 7 3 4Z" fill="#6fa36a"/></g><circle cx="24" cy="-1.500" r="1.100" fill="#12303a"/>`;
  /* baleine à bosse : longues nageoires blanches, ventre plissé */
  const baleine=`<path d="M62 2C56-13 30-20 4-17C-20-14-38-6-54-7C-60-14-70-18-78-15C-74-10-71-6-66-4C-72-1-76 4-77 9C-68 9-60 4-54 0C-36 8-14 17 14 17C40 17 60 12 62 2Z" fill="#1d3e63" stroke="#0a2038" stroke-width="1.400" stroke-linejoin="round"/><path d="M62 3C58 13 40 17 14 17C-2 17-16 14-29 10C-8 9 34 12 62 3Z" fill="#dbe8f2"/><path d="M56 8C40 14 14 14-8 12M50 11.500C36 16 16 16 2 15" fill="none" stroke="#9db4c9"/><path d="M22 9C16 20 4 32-8 37C-8 27 2 14 12 8Z" fill="#e8f1f8" stroke="#0a2038" stroke-width="1.200"/><path d="M-14-14L-20-20L-22-12Z" fill="#1d3e63"/><circle cx="43" cy="2" r="1.700" fill="#0a2038"/><path d="M61 1C54 5 48 6 42 6" fill="none" stroke="#0a2038"/>`;
  const marteau=`<path d="M34-7L39-7L40 8L35 8L33 4C16 8-4 7-22 3L-36 10L-31 1L-40-10L-22-3C-10-7 0-8 6-8L6-19L16-8C24-7 30-6 33-3Z" fill="#5f7f9e" stroke="#122b45" stroke-width="1.200" stroke-linejoin="round"/><path d="M33 4C16 8-4 7-22 3C-4 3 16 3 33 1Z" fill="#c5d6e4"/><path d="M12 5L4 15L2 6Z" fill="#5f7f9e" stroke="#122b45"/><circle cx="37.500" cy="-6" r="1" fill="#122b45"/>`;
  const BRAS='M-9 4C-16 8-20 14-16 18M-5 7C-8 14-12 19-7 22M0 8C-1 15 3 18 0 23M5 7C8 14 13 17 9 22M9 4C16 7 21 12 17 18';
  const poulpe=`<path d="${BRAS}" fill="none" stroke="#5c1f35" stroke-width="5.600" stroke-linecap="round"/><path d="${BRAS}" fill="none" stroke="#d9607c" stroke-width="3.600" stroke-linecap="round"/><path d="M-10 5C-14-6-9-19 0-19S14-6 10 5C5 9-5 9-10 5Z" fill="#e8738c" stroke="#5c1f35" stroke-width="1.200"/><circle cx="-4" cy="0" r="2.600" fill="#fff"/><circle cx="4" cy="0" r="2.600" fill="#fff"/><circle cx="-3.500" cy=".5" r="1.200" fill="#2b0f1a"/><circle cx="4.500" cy=".5" r="1.200" fill="#2b0f1a"/>`;
  /* baudroie des abysses : son leurre éclaire */
  const baudroie=vie('sm-leurre',7,0,`<circle cx="25" cy="-13" r="17" fill="url(#sm-lueur)"/>`)+`<path d="M4-11C8-24 20-24 25-14" fill="none" stroke="#8a6478" stroke-width="1.700"/><circle cx="25" cy="-13" r="2.700" fill="#eaffd0"/><path d="M-14 0L-25-8L-23 8Z" fill="#54344a" stroke="#1c0d18"/><path d="M20-3C14-13-6-14-15 0C-8 13 10 14 19 7L10 2Z" fill="#6b4560" stroke="#1c0d18" stroke-width="1.200" stroke-linejoin="round"/><path d="M19-3L16 1L14-2L12 1.500M18 7L15 4L13 6.500" fill="none" stroke="#fff" stroke-width="1.300" stroke-linejoin="round"/><circle cx="7" cy="-5" r="2" fill="#fff"/><circle cx="7.600" cy="-5" r="1" fill="#1c0d18"/>`;
  const meduse=`<path d="M-10 0C-10-14 10-14 10 0Q5 3 0 0T-10 0Z" fill="#d9b8ff" opacity=".75"/><path d="M-6 2q-2 6 0 11t-1 9M0 2q2 6 0 12t1 9M6 2q2 6 0 11t1 8" fill="none" stroke="#d9b8ff" stroke-width="1.300" opacity=".6"/>`;
  const banc=(c,k)=>{let s='';for(let i=0;i<k;i++)s+=`<path d="M${n((R()-.5)*62)} ${n((R()-.5)*26)}q5-4 10 0q-5 4-10 0l-4-3v6z"/>`;return `<g fill="${c}">${s}</g>`;};
  /* le paille-en-queue, l'oiseau du littoral réunionnais */
  const oiseau=`<path d="M-7 1C-14 0-22-1-30 1C-22 2-14 3-7 3Z" fill="#fff"/><path d="M-8 2C-4-2 6-3 11 0L15 1L11 2.500C5 5-4 5-8 2Z" fill="#fff" stroke="#8fa3b8" stroke-width=".6"/><path d="M11 0L15.500 1.200L11 2.200Z" fill="#f2b53c"/><path d="M4-1C0-10-6-14-13-15C-9-9-6-4-3 0Z" fill="#fff" stroke="#8fa3b8" stroke-width=".6"/><circle cx="9" cy=".4" r=".7" fill="#1b2740"/>`;

  /* ---------- L'île, vue du sud : à gauche Grand Bénare et Piton des Neiges,
     au milieu la plaine des Cafres, à droite la Fournaise ---------- */
  function ile(cx,mer,il,h){
    const p=([x,y])=>n(cx+x*il)+' '+n(mer-y*h), L=a=>'M'+a.map(p).join('L')+'Z', e=Math.max(.62,il/190);
    const maison=(x,y,toit,k=1)=>`<g transform="translate(${p([x,y])}) scale(${n(e*k*10)/10})"><path d="M-4 0V-4.500H4V0Z" fill="#fffaf0" stroke="#4a3a34" stroke-width=".6"/><path d="M-5.200-4.200L-3-8H3L5.200-4.200Z" fill="${toit}" stroke="#4a3a34" stroke-width=".6"/><path d="M-1 0V-3H1V0Z" fill="#3d7f9c"/></g>`;
    const T=['#d8503c','#3f86b8','#e08a3a','#4f9a6a'];
    let s=vie('sm-fumee',9,0,`<g fill="#f3f0f5" opacity=".9">${[[0,7,6],[5,17,9],[13,30,12]].map(([x,y,r])=>`<circle cx="${n(cx+.6*il+x*e)}" cy="${n(mer-.87*h-y*e)}" r="${n(r*e)}"/>`).join('')}</g>`);
    s+=`<path d="${L([[-1,-.03],[-.98,.03],[-.88,.12],[-.72,.36],[-.55,.68],[-.42,.93],[-.36,.91],[-.31,.7],[-.24,.68],[-.2,.88],[-.13,1],[-.07,.94],[0,.73],[.1,.6],[.22,.53],[.34,.56],[.42,.69],[.48,.67],[.54,.84],[.6,.87],[.66,.85],[.73,.62],[.85,.33],[.94,.1],[1,-.03]])}" fill="#4f8f4c" stroke="#1f4a35" stroke-width="1.400" stroke-linejoin="round"/>`;
    /* les hauts en roche, et le cirque de Cilaos creusé entre ses remparts */
    s+=`<path d="${L([[-.55,.68],[-.42,.93],[-.36,.91],[-.31,.7],[-.36,.6],[-.42,.72],[-.47,.6]])}" fill="#77718c"/><path d="${L([[-.24,.68],[-.2,.88],[-.13,1],[-.07,.94],[0,.73],[-.05,.68],[-.1,.78],[-.15,.66],[-.19,.72]])}" fill="#77718c"/>`;
    s+=`<path d="${L([[-.36,.62],[-.31,.7],[-.24,.68],[-.17,.6],[-.2,.36],[-.25,.2],[-.31,.34]])}" fill="#2f5d4a"/><path d="${L([[-.31,.5],[-.27,.58],[-.22,.5],[-.24,.33],[-.27,.27]])}" fill="#66a857"/>`;
    /* les pentes cultivées */
    s+=`<path d="${L([[-.98,.03],[-.88,.12],[-.72,.33],[-.6,.42],[-.47,.24],[-.35,.3],[-.25,.15],[-.1,.3],[.05,.36],[.2,.3],[.36,.34],[.5,.2],[.6,0],[-1,0]])}" fill="#72b758"/><path d="${L([[-.74,.18],[-.66,.27],[-.56,.25],[-.62,.15]])}M${[[.04,.2],[.12,.27],[.24,.25],[.18,.17]].map(p).join('L')}Z" fill="#a4cf62"/>`;
    /* la Fournaise : l'Enclos noir, les Grandes Pentes, la coulée jusqu'à la mer */
    s+=`<path d="${L([[.46,.6],[.48,.67],[.54,.84],[.6,.87],[.66,.85],[.73,.62],[.85,.33],[.94,.1],[.98,0],[.76,0],[.7,.26],[.58,.5]])}" fill="#4b3a46"/>`;
    s+=`<path d="M${p([.62,.86])}Q${p([.69,.7])} ${p([.71,.52])}T${p([.8,.24])}T${p([.86,0])}" fill="none" stroke="url(#sm-lave)" stroke-width="${n(5*e)}" stroke-linecap="round"/>`;
    /* la plage de l'Ouest, la route du bord de mer, celle qui monte à la plaine des Cafres */
    s+=`<path d="${L([[-1,-.02],[-.97,.03],[-.6,.03],[-.56,-.02]])}" fill="#f3dfa6"/>`;
    const lacets='M'+[[-.02,.07],[.1,.12],[0,.17],[.13,.23],[.05,.29],[.18,.36],[.12,.42],[.22,.5]].map(p).join('L');
    const cote='M'+[[-.9,.065],[-.5,.075],[.2,.065],[.76,.06]].map(p).join('L');
    s+=`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${lacets}" stroke="#5b5f6b" stroke-width="${n(3.2*e)}"/><path d="${lacets}" stroke="#d9d4c6" stroke-width="${n(1.8*e)}"/><path d="${cote}" stroke="#4a4e5a" stroke-width="${n(4.4*e)}"/><path d="${cote}" stroke="#ffe9a8" stroke-width="${n(.9*e)}" stroke-dasharray="${n(3*e)} ${n(4*e)}"/></g>`;
    s+=`<g transform="translate(${p([-.86,.066])})"><g class="anim sm-voiture" style="--route:${n(1.5*il)}px;animation-duration:46s;animation-delay:-6s"><g transform="scale(${n(e)})"><path d="M-6 1V-2L-3-5H3L5-2L7-1.500V1Z" fill="#e2503f" stroke="#3a1518" stroke-width=".7"/><path d="M-3-2.200V-4H0V-2.200ZM1-2.200V-4H2.600L4-2.200Z" fill="#cdefff"/><circle cx="-3.500" cy="1.200" r="1.400" fill="#222"/><circle cx="4" cy="1.200" r="1.400" fill="#222"/></g></g></g>`;
    [[-.8,.1],[-.71,.1],[-.62,.1],[-.66,.17],[-.45,.1],[-.36,.1],[-.4,.16],[-.2,.1],[.22,.1],[.31,.1],[.26,.16],[.46,.1],[.55,.09]].forEach(([x,y],i)=>{s+=maison(x,y,T[i%4]);});
    [[-.27,.38],[-.25,.45],[.17,.49],[.28,.5]].forEach(([x,y],i)=>{s+=maison(x,y,T[(i+1)%4],.7);});   /* Cilaos, la plaine des Cafres */
    return s;
  }

  /* ---------- Toute la scène, W × H en pixels ---------- */
  /* demi-largeur de l'édifice (km) selon la profondeur (m) : ouest, puis est et son plateau */
  const OUEST=[[0,30],[100,30.8],[500,32.2],[1000,36],[1500,40],[2000,47],[2500,56],[3000,69],[3500,87],[4100,114]];
  const EST=[[0,30],[100,30.8],[500,32.6],[850,41],[1200,50],[1600,58],[2000,63],[2400,68],[3000,78],[3500,92],[4100,116]];
  const large=(T,m)=>{let i=1;while(i<T.length-1&&T[i][0]<m)i++;const [a,b]=[T[i-1],T[i]];return a[1]+(b[1]-a[1])*(m-a[0])/(b[0]-a[0]);};
  function mesures(){
    const W=document.documentElement.clientWidth,tel=W<700,bas=window.innerHeight<520;
    return {W,tel,mer:tel?186:bas?168:236,h:tel?100:bas?92:158,il:tel?Math.min(104,W*.27):bas?130:192};
  }
  function scene(W,H,M){
    graine=5;
    const {tel,mer,h,il}=M,cx=W/2,fond=H-(tel?120:100),pr=fond-mer,km=il/30,y=m=>mer+pr*m/4100;
    const marge=(W-(tel?W:840))/2,place=marge>150;      /* y a-t-il de la place à côté des bulles ? */
    const bord=(T,s)=>{const a=[];for(let m=0;m<=4100;m+=m<600?100:250)a.push([cx+s*(large(T,m)*km+(m>600&&m<3900?(R()-.5)*km*2.4:0)),y(m)]);a.push([cx+s*large(T,4100)*km,fond+30]);return a;};
    const O=bord(OUEST,-1),E=bord(EST,1),L=a=>a.map(q=>n(q[0])+' '+n(q[1])).join('L');
    const corps='M'+L(O)+'L'+L(E.slice().reverse())+'Z';
    let s=`<defs><linearGradient id="sm-ciel" x2="0" y2="1"><stop offset="0" stop-color="#5fc3ee"/><stop offset="1" stop-color="#d9f3fb"/></linearGradient>
    <linearGradient id="sm-eau" x2="0" y2="1"><stop offset="0" stop-color="#2cb5c4"/><stop offset=".12" stop-color="#1687b0"/><stop offset=".38" stop-color="#0f5289"/><stop offset=".7" stop-color="#0c2f61"/><stop offset="1" stop-color="#091a3d"/></linearGradient>
    <linearGradient id="sm-roc" gradientUnits="userSpaceOnUse" x1="0" y1="${mer}" x2="0" y2="${fond}"><stop offset="0" stop-color="#4a8f90"/><stop offset=".13" stop-color="#2f6080"/><stop offset=".5" stop-color="#25406b"/><stop offset="1" stop-color="#1a2448"/></linearGradient>
    <linearGradient id="sm-ombre" gradientUnits="userSpaceOnUse" x1="${n(cx-60*km)}" x2="${n(cx+60*km)}"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#030a20" stop-opacity=".3"/></linearGradient>
    <linearGradient id="sm-rai" x2="0" y2="1"><stop offset="0" stop-color="#e8fff8" stop-opacity=".3"/><stop offset="1" stop-color="#e8fff8" stop-opacity="0"/></linearGradient>
    <linearGradient id="sm-phare" gradientUnits="userSpaceOnUse" x1="30" x2="150"><stop offset="0" stop-color="#fff3b8" stop-opacity=".6"/><stop offset="1" stop-color="#fff3b8" stop-opacity="0"/></linearGradient>
    <linearGradient id="sm-lave" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${n(mer-h)}" y2="${mer}"><stop offset="0" stop-color="#ffd95c"/><stop offset="1" stop-color="#ff5a1f"/></linearGradient>
    <radialGradient id="sm-lueur"><stop offset="0" stop-color="#d9ff9e" stop-opacity=".75"/><stop offset="1" stop-color="#d9ff9e" stop-opacity="0"/></radialGradient><radialGradient id="sm-braise"><stop offset="0" stop-color="#ff7a2e" stop-opacity=".55"/><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"/></radialGradient></defs>
    <rect width="${W}" height="${mer+6}" fill="url(#sm-ciel)"/>`;
    (tel?[[W*.13,mer-70,.66],[W*.87,mer-104,.72]]:[[W*.15,mer-96,1.2],[W*.8,mer-128,1.4],[W*.93,mer-60,.8]]).forEach(([x,yy,e],i)=>{
      s+=pose(vie('sm-nuage',46+i*9,i*13,`<path d="M-34 8C-40 0-28-8-20-5C-16-16 4-17 8-7C18-13 32-6 28 3C34 4 34 8 30 8Z" fill="#fff" opacity=".88"/>`),x,yy,e);});
    s+=`<g class="anim sm-oiseau" style="--large:${W+120}px;animation-duration:58s;animation-delay:-4s">${pose(oiseau,-50,mer-(tel?88:150),tel?.7:1)}</g>`;
    s+=`<rect y="${mer}" width="${W}" height="${H-mer}" fill="url(#sm-eau)"/>`+ile(cx,mer,il,h);
    for(let i=0,k=tel?5:11;i<k;i++){const x=W*(i+.4)/k,w=tel?20:44,d=(cx-x)*.12;s+=`<path d="M${n(x)} ${mer}h${w}L${n(x+w*1.9-d)} ${n(mer+Math.min(pr*.5,520))}h${-w*1.8}Z" fill="url(#sm-rai)" opacity="${i%2?.6:.9}"/>`;}
    s+=`<path d="${corps}" fill="url(#sm-roc)" stroke="#0b1c3b" stroke-width="1.500" stroke-linejoin="round"/><path d="${corps}" fill="url(#sm-ombre)"/>`;
    /* les ravines sous-marines : elles suivent la pente */
    for(let i=0,k=tel?10:18;i<k;i++){
      const u=(i+.5)/k*2-1,T=u<0?OUEST:EST,a=300+R()*700,z=2300+R()*1600;let d='';
      for(let j=0;j<=7;j++){const m=a+(z-a)*j/7;d+=(j?'L':'M')+n(cx+u*large(T,m)*km*.94+(R()-.5)*7)+' '+n(y(m));}
      s+=`<path d="${d}" fill="none" stroke="${i%3?'#0c1f42':'#6b93b8'}" stroke-width="${tel?1.6:2.4}" stroke-linejoin="round" opacity="${i%3?.36:.22}"/>`;
    }
    /* les petits cônes du plateau de l'est ; au pied de l'île, les blocs des grands effondrements */
    [[1000,.93,9],[1420,.95,12],[1850,.96,8]].forEach(([m,u,r])=>{const x=cx+large(EST,m)*km*u,q=r*(tel?.8:1.5);if(x<W+10)s+=`<path d="M${n(x-q*1.5)} ${n(y(m)+3)}Q${n(x-q*.5)} ${n(y(m)-q)} ${n(x)} ${n(y(m)-q*1.1)}T${n(x+q*1.5)} ${n(y(m)+5)}Z" fill="#355c83" stroke="#12284c"/>`;});
    for(let i=0;i<(tel?8:20);i++){const c=R()<.5?-1:1,x=cx+c*(48+R()*62)*km,r=4+R()*(tel?5:9);if(x>0&&x<W)s+=`<path transform="translate(${n(x)} ${n(fond+4-R()*8)})" d="M${n(-r*1.4)} 3L${n(-r*.7)} ${n(-r*.8)}L${n(r*.3)} ${n(-r)}L${n(r*1.3)} 3Z" fill="#2b3f6b" stroke="#0e1c3c"/>`;}
    /* la coulée entre dans la mer : laves en coussins sur la pente raide de l'est */
    let px=cx+.88*il,py=mer+4;
    s+=vie('sm-braises',8,0,`<circle cx="${n(px+4)}" cy="${n(mer+22)}" r="${tel?32:64}" fill="url(#sm-braise)"/>`);
    for(let i=0,k=tel?11:14;i<k;i++){const r=(tel?4.4:7.6)*(1-.03*i);s+=`<ellipse cx="${n(px)}" cy="${n(py)}" rx="${n(r*1.25)}" ry="${n(r)}" fill="${i<3?'#ff7a2e':i<6?'#c4452a':'#5b3040'}" stroke="#2a1420"/>`;px+=(tel?1.2:2.4)+(R()-.5)*4;py+=r*1.5;}
    /* le récif de corail, à l'ouest seulement */
    for(let i=0;i<(tel?6:11);i++)s+=`<path transform="translate(${n(cx-il*(.97-i*(tel?.085:.05)))} ${n(mer+(tel?13:20)+R()*(tel?9:18))}) scale(${tel?.72:1.15})" d="M0 0V-7M0-3L-5-8M0-3L5-9M-5-8V-11M5-9L7-12" fill="none" stroke="${['#ff8f7a','#ffb3c6','#ffd27a'][i%3]}" stroke-width="2.600" stroke-linecap="round"/>`;
    /* la surface, qui glisse d'une vague */
    const pas=tel?20:26;let v=`M${-2*pas} ${mer}`;for(let x=-2*pas;x<W+pas;x+=pas)v+=`q${pas/4}-5 ${pas/2} 0t${pas/2} 0`;
    s+=`<g class="anim sm-vague" style="--pas:${pas}px;animation-duration:7s"><path d="${v}" fill="none" stroke="#fff" stroke-width="${tel?3:4}" stroke-linecap="round" opacity=".95"/></g>`;
    s+=vie('sm-fumee',11,4,`<path d="M${n(cx+.88*il-14)} ${mer-3}q3-9 10-6q6-9 13-1q9-2 8 7z" fill="#fff" opacity=".9"/>`);   /* la vapeur */
    s+=`<path d="M-5 ${fond+4}Q${n(W*.2)} ${fond-10} ${n(W*.42)} ${fond+2}T${n(W*.8)} ${fond}T${W+5} ${fond-4}V${H}H-5Z" fill="#101a3a"/><path d="M-5 ${fond+26}Q${n(W*.25)} ${fond+8} ${n(W*.5)} ${fond+24}T${W+5} ${fond+18}V${H}H-5Z" fill="#0b132c"/>`;
    for(let i=0;i<(tel?26:70);i++)s+=`<circle cx="${n(R()*W)}" cy="${n(mer+pr*(.45+R()*.5))}" r="${n(.6+R())}" fill="#bfe9ff" opacity="${n(.2+R()*.4)}"/>`;
    if(place)s+=`<g font-size="13" font-weight="700" fill="#cfe6f7" text-anchor="end">${[1000,2000,3000,4000].map(m=>`<path d="M${W-12} ${n(y(m))}h12" stroke="#cfe6f7" stroke-width="1.500"/><text x="${W-17}" y="${n(y(m)+4.500)}">−${m/1000} 000 m</text>`).join('')}</g>`;
    /* les animaux, à leur profondeur : le requin-marteau descend vers 1 000 m, pas plus bas */
    const nage=(d,duree,retard,x,yy,e,m)=>pose(vie('sm-nage',duree,retard,d),x,yy,e,m),flotte=(d,duree,retard,x,yy,e)=>pose(vie('sm-flotte',duree,retard,d),x,yy,e);
    if(place){
      const g=marge*.5,d=W-marge*.5;
      s+=nage(baleine,38,5,g+30,mer+92,1.2)+nage(baleine,38,9,g-46,mer+146,.56)+nage(tortue,30,12,d+10,mer+pr*.09,1.2,1)+nage(banc('#ffd45e',16),24,3,d-34,mer+pr*.17,1)+nage(banc('#ff9d6e',12),27,14,g-20,mer+pr*.4,1)+nage(marteau,34,20,d+6,mer+pr*.27,1.2,1)+flotte(meduse,11,2,g-70,mer+pr*.62,1.5)+flotte(meduse,13,7,g-16,mer+pr*.72,1);
    }else s+=nage(baleine,38,5,tel?52:90,mer+34,tel?.5:.8)+nage(tortue,30,12,W-(tel?46:90),mer+30,tel?.72:1,1)+flotte(meduse,11,2,14,mer+pr*.5,.8);
    s+=pose(poulpe,W-(place?marge*.7:38),fond+4,place?1.4:.95)+flotte(baudroie,15,3,place?marge*.5:tel?44:80,fond-30,place?1.4:.9);
    const sx=place?W*.24:tel?W*.47:W*.3,sy=fond-(tel?42:26),e=tel?1.05:1.25;
    s+=`<g class="sm-plongeur">${pose(vie('sm-flotte',9,0,`<path d="M31 1L150-30L150 46Z" fill="url(#sm-phare)"/>${COQUE}`)+vie('sm-bulles',8,0,`<g fill="none" stroke="#d9f6ff" stroke-width="1.300"><circle cx="-44" cy="-8" r="2.600"/><circle cx="-50" cy="-19" r="1.800"/><circle cx="-43" cy="-29" r="2.200"/></g>`),sx,sy,e)}</g>`;
    return {svg:s,depart:[cx-sx,mer-sy]};
  }

  /* ---------- L'écran ---------- */
  const id=x=>document.getElementById(x);
  let onglet='liste',avecMiens=false,depart=null,taille='';
  function dessinerFond(){
    const eaux=id('eaux');if(!eaux||!eaux.classList.contains('active'))return;
    const M=mesures();eaux.style.setProperty('--mer',M.mer+'px');
    const H=Math.round(eaux.offsetHeight),cle=M.W+'x'+H+'x'+M.mer;if(cle===taille)return;taille=cle;
    const f=eaux.querySelector('.fond'),d=scene(M.W,H,M);
    f.setAttribute('viewBox',`0 0 ${M.W} ${H}`);f.setAttribute('width',M.W);f.setAttribute('height',H);f.innerHTML=d.svg;depart=d.depart;
  }
  function choisir(o){
    onglet=o==='miens'&&avecMiens?'miens':'liste';
    const eaux=id('eaux');if(!eaux)return;
    eaux.querySelectorAll('.onglets button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.o===onglet)));
    eaux.querySelector('.onglets').hidden=!avecMiens;eaux.querySelector('.titre-seul').hidden=avecMiens;
    eaux.querySelector('.liste').hidden=onglet!=='liste';eaux.querySelector('.miens').hidden=onglet!=='miens';
    dessinerFond();
  }
  function ouvrir(o,bouton){
    if(jeuBloque())return false;
    if(bouton){entreeMonde(bouton);const v=document.querySelector('.voile-monde');if(v)v.classList.add('eau');}
    show('eaux');taille='';choisir(o||'liste');
    /* la plongée : le sous-marin part de la surface et rejoint le fond */
    const p=id('eaux').querySelector('.sm-plongeur');
    if(p&&p.animate&&mouvementPermis())p.animate([{transform:`translate(${n(depart[0])}px,${n(depart[1])}px)`},{transform:'none'}],{duration:2600,easing:'cubic-bezier(.35,.05,.3,1)'});
    return true;
  }
  function remonter(){
    renderHome();show('home');
    const b=id('plonger');if(b){b.scrollIntoView({block:'center'});b.focus({preventScroll:true});}
  }
  /* `combien` : niveaux acceptés ; `miens` : un élève à code a son onglet */
  function maj(combien,miens){
    avecMiens=miens;
    const m=id('plongermot');if(m)m.textContent=combien?combien+(combien>1?' niveaux à essayer':' niveau à essayer'):'Plonge et invente le tien';
    choisir(onglet);
  }
  function preparer(){
    const b=id('plonger'),eaux=id('eaux');if(!b||!eaux)return;
    b.querySelector('.wico').innerHTML=icone;
    b.addEventListener('click',()=>ouvrir('liste',b));
    id('hometot').addEventListener('click',ev=>{const s=ev.target.closest('#hometotsub');if(s)ouvrir('liste');});
    id('remonter').addEventListener('click',remonter);
    eaux.querySelectorAll('.onglets button').forEach(o=>o.addEventListener('click',()=>choisir(o.dataset.o)));
    if(typeof ResizeObserver==='function')new ResizeObserver(dessinerFond).observe(eaux);
    window.addEventListener('resize',dessinerFond);
    choisir('liste');
  }
  preparer();
  return {petit,ouvrir,maj};
})();
