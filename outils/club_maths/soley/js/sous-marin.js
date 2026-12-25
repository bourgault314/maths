"use strict";
/* =====================================================================
   Solèy — LE MONDE SOUS-MARIN DES ÉLÈVES (23/12/2026, idée de Gwenael)

   Un seul médaillon « sous-marin » en bas de la carte, et un petit dans la bulle du
   haut : on clique, on plonge. Sous l'eau, La Réunion vue en entier, du sommet au fond
   de l'océan ; les niveaux des élèves sont des bulles. TOUJOURS ouvert, même sans
   niveau, sans code, ou serveur muet : « Crée ton niveau » est ici.

   LE RELIEF AU-DESSUS DE L'EAU EST LE VRAI (voir `RELIEF`). LA FORME SOUS LA MER AUSSI, vue du sud (hauteurs étirées), d'après :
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
  /* un battement (nageoire, queue, hélice) autour du point (x, y) du dessin */
  const bat=(nom,duree,x,y,dedans,retard=0)=>`<g class="anim ${nom}" style="animation-duration:${duree}s;animation-delay:-${retard}s;transform-origin:${x}px ${y}px">${dedans}</g>`;
  /* une traversée : il part à droite, sort de l'écran, revient dans l'autre sens. `x` : où il est quand on arrive
     (et où il reste si les animations sont coupées) ; `v` : pixels par seconde ; `sens` −1 : il commence vers la gauche ;
     `hors` : ce qu'il faut dépasser du bord pour ne plus rien voir de lui au demi-tour */
  const traverse=(d,W,x,y,e,v,hors,sens=1)=>{
    const a=-hors,b=W+hors,T=(b-a)/v/.48,u=(x-a)/(b-a),p=sens>0?.48*u:.5+.48*(1-u);
    return `<g transform="translate(0 ${n(y)})"><g class="anim sm-traverse" style="--a:${n(a)}px;--b:${n(b)}px;transform:translateX(${n(x)}px) scaleX(${sens});animation-duration:${n(T)}s;animation-delay:-${n(T*p)}s"><g transform="scale(${e})">${d}</g></g></g>`;};
  /* à tour de rôle : l'un traverse pendant que l'autre attend hors de l'écran. Dans la même eau, la baleine et la tortue ne se
     croisent donc jamais (Gwenael, 24/12/2026 : « elle rentre en percussion avec la baleine »). `T` : la durée des deux traversées ;
     `depuis` : où il en est de la sienne quand on arrive (0 à 1 ; 1 à 2 : il attend) */
  const relais=(d,W,x,y,e,T,hors,sens,depuis)=>
    `<g transform="translate(0 ${n(y)})"><g class="anim sm-relais" style="--a:${n(sens>0?-hors:W+hors)}px;--b:${n(sens>0?W+hors:-hors)}px;--s:${sens};transform:translateX(${n(x)}px) scaleX(${sens});animation-duration:${n(T)}s;animation-delay:-${n(T*depuis/2)}s"><g transform="scale(${e})">${d}</g></g></g>`;
  const pose=(d,x,y,e,miroir)=>`<g transform="translate(${n(x)} ${n(y)}) scale(${miroir?-e:e} ${e})">${d}</g>`;

  /* ---------- Les dessins ---------- */
  const coque=helice=>`<g stroke="#3a2205" stroke-width="1.6" stroke-linejoin="round"><path d="M-27 0L-38-9V11L-27 3Z" fill="#e8902a"/>${helice('<path d="M-39-7Q-44 1-39 9" fill="none" stroke="#cfd8e6" stroke-width="3" stroke-linecap="round"/>')}<path d="M-6-14V-24H8V-14Z" fill="#f2a62f"/><path d="M2-24V-32H9" fill="none" stroke-width="5"/><path d="M2-24V-32H9" fill="none" stroke="#cfd8e6" stroke-width="2.6"/><path d="M-30 1C-30-11-16-16 2-16C20-16 32-9 32 1S20 17 2 17C-16 17-30 13-30 1Z" fill="#ffc94d"/><path d="M-29 5C-24 14-12 17 2 17S30 12 31.500 4C18 10-14 11-29 5Z" fill="#e8902a" stroke="none"/><path d="M-22-6C-14-12-4-13 6-13" fill="none" stroke="#fff3c4" stroke-width="2.400" stroke-linecap="round"/>${[[-14,5],[2,5],[18,6.2]].map(([x,r])=>`<circle cx="${x}" cy="0" r="${r}" fill="#9fe6ff"/><path d="M${n(x-r*.5)} ${n(-r*.3)}q${n(r*.3)} ${n(-r*.4)} ${n(r*.7)} ${n(-r*.35)}" fill="none" stroke="#fff" stroke-width="1.300" stroke-linecap="round"/>`).join('')}</g>`,COQUE=coque(h=>h);
  const icone=`<rect width="46" height="46" fill="#bfeaf8"/><path d="M10 14.500L14 10L17 5.500L19.500 8L22 5L25 9L28 9.500L31 6.500H33L37 14.500Z" fill="#4f9a4a" stroke="#1f4a35" stroke-width=".9" stroke-linejoin="round"/><path d="M29 8.500L31 6.500H33L37 14.500H31.500Z" fill="#5a3f48"/><path d="M32 6.500L34 14" stroke="#ff7a2e" stroke-width="1.300"/><rect y="14" width="46" height="32" fill="#1a86b4"/><rect y="27" width="46" height="19" fill="#0f5a90"/><path d="M10 14H37L38.500 19L46 24V46H0V32L6 25L8.500 19Z" fill="#2c4a78" stroke="#152c54" stroke-width=".8"/><path d="M0 42Q12 38 24 42T46 41V46H0Z" fill="#101f45"/><path d="M0 14q2.900-2.600 5.750 0t5.750 0t5.750 0t5.750 0t5.750 0t5.750 0t5.750 0t5.750 0" fill="none" stroke="#fff" stroke-width="1.700"/><g transform="translate(23.500 30) scale(.44)">${COQUE}</g><g fill="none" stroke="#d9f6ff"><circle cx="7" cy="26" r="1.500"/><circle cx="9.500" cy="21" r="1"/></g>`;
  const petit=`<svg width="31" height="23" viewBox="-46 -36 82 58" aria-hidden="true">${COQUE}</svg>`;
/* tortue verte, vue de trois quarts au-dessus (d'après une photo du lagon, cartedelareunion.fr) : quatre nageoires, deux longues
     et fines devant, qui rament, deux courtes et rondes derrière, qui dirigent ; carapace brun-orange en écailles */
  const ec=(d)=>`<path d="${d}" fill="none" stroke="#dfe8b4" stroke-width=".9" stroke-linecap="round" opacity=".75"/>`;
  const tortue=`<g stroke="#12303a" stroke-width="1" stroke-linejoin="round">`+
    bat('sm-rame2',5,9,-6,`<path d="M6-6C5-12 0-18-7-21C-9-22-10-20-8.500-18.500C-4-14 0-9 11-5Z" fill="#5f9562"/>${ec('M5-9L1-13M-1-15L-4-17.500')}`)+
    bat('sm-godille2',5,-12,-4,`<path d="M-10-5C-14-10-19-12-22-10.500C-23-8-19-4-13-2Z" fill="#5f9562"/>`)+
    bat('sm-rame',5,9,6,`<path d="M5 6C5 14-1 21-9 25C-11.500 26-12 23.500-10.500 22C-5 16-2 11 1 6Z" fill="#74aa70"/><path d="M5 6C5 14-1 21-9 25C-11.500 26-12 23.500-10.500 22C-5 16-2 11 1 6L11 4Z" fill="#74aa70"/>${ec('M5 9.500L1 9M2.500 14L-1.500 12.500M-2 18.500L-5 16.500')}`)+
    bat('sm-godille',5,-12,4,`<path d="M-10 6C-14 12-19 15-23 13.500C-24.500 10.500-20 5-13 2Z" fill="#74aa70"/>${ec('M-14 8.500L-17 6.500M-18 11.500L-20.500 9.500')}`)+
    `<path d="M12-3.500C17-6 25-5.500 27.500-1.500C28.500 1 27 3.500 23 4.200C19 5 15 5 12 4Z" fill="#83b87b"/>${ec('M17-3.500L19 0L17 3M22-4L22.500-1')}
    <path d="M-18 0C-17-8-6-11 5-9.500C12-8.500 16-4 16 0S12 8.500 5 9.500C-6 11-17 8-18 0Z" fill="#9a5a2c"/>
    <g fill="#c97a35" stroke="#efc98a" stroke-width=".8"><path d="M9-3.500L13 0L9 3.500H3L.500 0L3-3.500Z"/><path d="M3-3.500L.500 0L3 3.500H-3.500L-6 0L-3.500-3.500Z"/><path d="M-3.500-3.500L-6 0L-3.500 3.500H-10L-13 0L-10-3.500Z"/><path d="M3-3.500H9L11-6L5.500-8.200L0-8L-.500-3.500Z"/><path d="M-.500-3.500L0-8L-8-7.300L-10-3.500Z"/><path d="M3 3.500H9L11 6L5.500 8.200L0 8L-.500 3.500Z"/><path d="M-.500 3.500L0 8L-8 7.300L-10 3.500Z"/></g></g><circle cx="23.500" cy="1.200" r="1.300" fill="#12303a"/><circle cx="23.900" cy=".8" r=".4" fill="#fff"/>`;
  /* baleine à bosse : longues nageoires blanches, ventre plissé */
  const baleine=`${bat('sm-queue',6.4,-50,-3,'<path d="M-46-7.500C-58-10-68-18-78-15C-74-10-71-6-66-4C-72-1-76 4-77 9C-68 9-58 5-46 3Z" fill="#1d3e63" stroke="#0a2038" stroke-width="1.400" stroke-linejoin="round"/>')}<path d="M62 2C56-13 30-20 4-17C-20-14-34-7.500-50-7.200Q-52-2-50 1.500C-36 8-14 17 14 17C40 17 60 12 62 2Z" fill="#1d3e63" stroke="#0a2038" stroke-width="1.400" stroke-linejoin="round"/><path d="M62 3C58 13 40 17 14 17C-2 17-16 14-29 10C-8 9 34 12 62 3Z" fill="#dbe8f2"/><path d="M56 8C40 14 14 14-8 12M50 11.500C36 16 16 16 2 15" fill="none" stroke="#9db4c9"/>${bat('sm-aileron',6.4,17,8,'<path d="M22 9C16 20 4 32-8 37C-8 27 2 14 12 8Z" fill="#e8f1f8" stroke="#0a2038" stroke-width="1.200"/>')}<path d="M-14-14L-20-20L-22-12Z" fill="#1d3e63"/><circle cx="43" cy="2" r="1.700" fill="#0a2038"/><path d="M61 1C54 5 48 6 42 6" fill="none" stroke="#0a2038"/>`;
  const marteau=`${bat('sm-fouet',2.6,-20,0,'<path d="M-18 3.500L-36 10L-31 1L-40-10L-18-3.500Z" fill="#5f7f9e" stroke="#122b45" stroke-width="1.200" stroke-linejoin="round"/>')}<path d="M34-7L39-7L40 8L35 8L33 4C16 8-4 7-22 3V-3C-10-7 0-8 6-8L6-19L16-8C24-7 30-6 33-3Z" fill="#5f7f9e" stroke="#122b45" stroke-width="1.200" stroke-linejoin="round"/><path d="M33 4C16 8-4 7-22 3C-4 3 16 3 33 1Z" fill="#c5d6e4"/><path d="M12 5L4 15L2 6Z" fill="#5f7f9e" stroke="#122b45"/><circle cx="37.500" cy="-6" r="1" fill="#122b45"/>`;
  const BRAS='M-9 4C-16 8-20 14-16 18M-5 7C-8 14-12 19-7 22M0 8C-1 15 3 18 0 23M5 7C8 14 13 17 9 22M9 4C16 7 21 12 17 18';
  const poulpe=`${bat('sm-bras',5,0,4,`<path d="${BRAS}" fill="none" stroke="#5c1f35" stroke-width="5.600" stroke-linecap="round"/><path d="${BRAS}" fill="none" stroke="#d9607c" stroke-width="3.600" stroke-linecap="round"/>`)}<path d="M-10 5C-14-6-9-19 0-19S14-6 10 5C5 9-5 9-10 5Z" fill="#e8738c" stroke="#5c1f35" stroke-width="1.200"/><circle cx="-4" cy="0" r="2.600" fill="#fff"/><circle cx="4" cy="0" r="2.600" fill="#fff"/><circle cx="-3.500" cy=".5" r="1.200" fill="#2b0f1a"/><circle cx="4.500" cy=".5" r="1.200" fill="#2b0f1a"/>`;
  /* baudroie des abysses : son leurre éclaire */
  const baudroie=vie('sm-leurre',7,0,`<circle cx="25" cy="-13" r="17" fill="url(#sm-lueur)"/>`)+`<path d="M4-11C8-24 20-24 25-14" fill="none" stroke="#8a6478" stroke-width="1.700"/><circle cx="25" cy="-13" r="2.700" fill="#eaffd0"/>${bat('sm-fouet',1.8,-13,0,'<path d="M-12 0L-25-8L-23 8Z" fill="#54344a" stroke="#1c0d18"/>')}<path d="M20-3C14-13-6-14-15 0C-8 13 10 14 19 7L10 2Z" fill="#6b4560" stroke="#1c0d18" stroke-width="1.200" stroke-linejoin="round"/><path d="M19-3L16 1L14-2L12 1.500M18 7L15 4L13 6.500" fill="none" stroke="#fff" stroke-width="1.300" stroke-linejoin="round"/><circle cx="7" cy="-5" r="2" fill="#fff"/><circle cx="7.600" cy="-5" r="1" fill="#1c0d18"/>`;
  const meduse=`${bat('sm-pulse',4.2,0,0,'<path d="M-10 0C-10-14 10-14 10 0Q5 3 0 0T-10 0Z" fill="#d9b8ff" opacity=".75"/><path d="M-6 2q-2 6 0 11t-1 9M0 2q2 6 0 12t1 9M6 2q2 6 0 11t1 8" fill="none" stroke="#d9b8ff" stroke-width="1.300" opacity=".6"/>')}`;
  const banc=(c,k)=>{let s='';for(let i=0;i<k;i++)s+=`<path d="M${n((R()-.5)*62)} ${n((R()-.5)*26)}q5-4 10 0q-5 4-10 0l-4-3v6z"/>`;return `<g fill="${c}">${s}</g>`;};
  /* le paille-en-queue, l'oiseau du littoral réunionnais */
  const oiseau=`<path d="M-7 1C-14 0-22-1-30 1C-22 2-14 3-7 3Z" fill="#fff"/><path d="M-8 2C-4-2 6-3 11 0L15 1L11 2.500C5 5-4 5-8 2Z" fill="#fff" stroke="#8fa3b8" stroke-width=".6"/><path d="M11 0L15.500 1.200L11 2.200Z" fill="#f2b53c"/><path d="M4-1C0-10-6-14-13-15C-9-9-6-4-3 0Z" fill="#fff" stroke="#8fa3b8" stroke-width=".6"/><circle cx="9" cy=".4" r=".7" fill="#1b2740"/>`;

  /* ---------- L'île, vue du sud : LE VRAI RELIEF ----------
     Tracé par un programme depuis les altitudes satellite (NASA SRTM, tuiles « Terrain Tiles » d'AWS), jamais au
     jugé : Grand Bénare, l'entaille de Cilaos avec Mafate derrière, Piton des Neiges, Roche Écrite, Rivière des
     Remparts, Fournaise. x de −1000 à 1000 (ouest → est), y de −1000 (sommet) à 0 (mer) ; les lieux
     (villes, routes, coulée) sont placés par leurs coordonnées. */
  const RELIEF={ile:'M-149-1000l9 0 11 17 7 15 15 48 12 25 12 17 13 2 9 13 40 20 38 26 12 2 10-9 8-1 34 33 5-8 11-35 13-32 5-6 6 2 27 24 48 63 7 0 16 26 13-8 22 22 38 26 8 9 7-2 19-17 8 1 17-12 14-2 16-16 22-12 13 6 18-2 26 5 16 24 14 14 13-2 31 11 14 0 19-7 11-19 7-4 34 23 13 24 18 46 28 30 38 21 33 36 108 156 27 55 19 59 25 66 35 67 35 149-3 9-5 0-1981 0-5 0-1-5 0-9 20-84 21-19 12-19 9 0 11-14 13-7 18-18 57-75 32-62 3-34 15-41 3-13 13-22 39-24 34-13 8-8 35-52 46-61 32-34 41-59 79-105 29-27 10-4 19-34 59-56 6 1 17 45 8 9 22-16 53-54 19-45 10-11 9-16 7-1 7 12 6 2 12-9 7 0z',
    haut:'M-148-1000l6-1 11 13 9 20 14 45 13 29 14 18 12 0 7 14 41 18 51 37 12-18 10 2 29 34 31-82 10 0 27 25 47 64 7-2 17 29 12-11 24 25 36 22 6 12 9-3 19-18 8 2 16-13 22-5 9-14 8 0 12-11 13 7 47 2 15 25 13 13 17-2 27 12 17 0 17-7 12-23 6-2 33 22 16 29 16 44 28 30 30 14 22 20 20 23 46 71-10 30-12-7-3 3-6 44-5-11-7-38-12-37-11-12-7 5 4 21 16 38 25 78 1 20-4 9 3 5 5-3 4 10-5 16 3 27-19 10-17-4-8-22-7-8-7-16-12 9-7-5-4-11-13-7-16 9-5-10-3-20-9-8-18 19-17-18-11 12-9-5-12 7-4-16-9-15-2-22-3-7-5 5-7 25-8-10-4 3-3 27-3 9-3-13 2-25-6-36-5 11-6 59-3 4-14-18-9-29-10 8-9-10-14 7-7-10-13-8-14-26-21 62-10 21-7 48-8 29-5 4-8-46 3-113-4-11-8 10-7-1-2-33-14 14-15 48 1 18-8 7-3-2-3-14-5-1-1-15 13-68-10 4-11 17-8 29 1 27-6 73-4-11-5-46-17-10-12 21-3-1-2-21-6-18-1-41-15-14-4-25-4 2-3 15-14 5-12-11-15-2-9 6-1-19-5-8-23 9-13-22 7-18-7-22-4 15 2 22-13-6-9-18-11-7-7 5-6 27-7 8-7 4-13-5-2-7 3-7 17-10 7-15 1-36 5-18-7-7-11 20-7-22-4 2-8 25-3 38 1 23-5 6-12-13-4-29-1-24-9-3-6 13-1-27-2-5-3 3-7 40 8 23 4 46-1 9-6-1-2 5 0 34-33 62-7 22-18 23-4-11 0-37 5-29 6-11 5-24 6-3 3-8 2-13-2-12-5-3-6 20-6-32-3-6-9 49-3 4-15-29-4-20-3-1 1 82-16-41-4-29-12-18-4 11-7 95-10 53-4-28 4-41 1-52-3-36-4-14 2-48-5-13-6 19-6 0-6-15-2-29-14 41-5-3-4-21-21 58 4 36-6 16 0 30 7 53 6 11 1 11-2 9-5-5-4 5-4 20-5 6-13-29 6-11-1-57-6-30-5-2-6-31-9-18-6 6 1 18 16 46-3 16-7 9-7 43-4-9-2-18 2-18 6-14-2-34-6 1-5 28-4 4-8-40-7-9-3-18-9 22 1 28-3 11-7 4-8-20-5 1-24 67-6-6-4-25-2-46 2-19-16 43-5-8-6 4-6-18-6 80-5 2-7 18-23-12-6-23-5-8-11 2-3 25-5 4-3-8 0-18 4-14-11-25-5-2-12 10-15-16-2 6 1 23-4 4-10-14-7-2-9-28-6-1-11-19 2-11 8-7 0-20-5-4-7 13-4 0-6-25 4-28 8-14 1-13 121-166 13-14 6 0 10-14 12-4 16-32 21-16 41-43 8 12 18 47 13-6 56-60 9-4 20-51 8-4 11-21 6 0 7 14 6 2 12-11 7 2zM-195-539l15 6 3 6-1 95-7 15-4-9-3-51-3-12-2 7 1 34-3 20-4-2-3-18 0-38 7-41zM251-395l5 2 2 16-1 66-1 5-8-9-6 19-4-24 2-8 7-4-2-36 3-21z',
    roche:'M-148-1000l6-1 11 14 9 19 13 45 23 43 17 5 29 39 30 25 22 31 6 21 1 25-8 52-3 56-5 1-3-11-5-64-8-19-18 68-5 49-8 0-7-16-11-50-3 21-12-11-10 3 4-86-2-12-3 0-13 27-8-34-7-9-17 4-12 34-18 15-17 42-3-19 0-66-3-10-8-8-16 59-8 39-4-5-15-55-27 46-4 36-16-49-2 15 4 48-3 10-6-10-10-43-4-5-17 39-5 26-33 19-11 13-8-1-10-15-8 10-3-20-9-11-12 33-14 74-8-33 3-59-14-7-10-13-18 0-10-14 18-107 31-36 28-19 16-32 21-16 41-43 28 60 7 82 5 13 11 13 11-5 19 1 12-18 2-11 4-41 1-102 10-16 14-37 8-5 11-20 6 0 7 13 6 3 12-12 7 3zM115-873l16 9 18 18 26 35 3 9-8 0-12-23-10-8-17 14-9-21-10-5-2-19zM-266-834l5 0 3 8 4 28-2 8-4-1-7-16-9 12 2-22zM401-768l13 6 47 3 15 25 13 13 17-2 27 11 17 0 17-6 12-23 6-3 33 23 15 28 17 45 25 25 8 66-8 21 12 21 3 17-3 3-10-7-6 6-16 0-18-5-11 6-10-11-11 20-14 1-7-7-20-41-20 13-10-19-6-2-7 6-5 15-12 73-2-21 7-57 0-16-18-13-4-35-12-11-14 13-6-29-9-5-13 87-3 3-10-20-5 1-24 74-12-81 2-25-3-36-18 32-11 31-4-2 9-88-2-17-13 11-20 60-13-5-11 40-14 8-14 37-10-9-6 25-5-7-6-53 9-40 1-37 9-18 28-39 35-36 12 0 16-14 15 0 16-18 8 0z',
    lave:'M401-768l13 7 43-1 9 7 10 21 13 13 28 0 16 9 34-7 12-22 10 0 33 25 28 68 28 30 37 18 35 39 11 27-1 18 2 21 6 3 3-14 3 1-3 23 14 47 4 26 22 45 11 35 18 3 1 10-6 16 2 16 13 14 11-3 1 18 18 30 11 36 14 12 12 34 4 29 18 46 2 32 11 26 11-7 1 15-133 0 1-18-7-12-1-11 7-32-13-2-4-9 2-7 8-7 2-9-11-17-4-19-10-8 0-27-6-23-4-6-7 5-3-3-4-13 0-23-10-9-6-26-19-15-2-30-22-32-5-26-11-8-8-37-27-33-3-23-5-10-15 11-10-5-36 1-24 9-11-7-11 2-42-9-13-11-32 2-2-37-8-21-21-20 0-12 7-20 2-26-18-17-5-43-10-23-7-34-7-12z',
    clair:'M-149-998l-3 50-20 125-9 32-5 66-9 50-18 51 7-87 7-30 6-67 2-9 8-2 5-9 10-61 1-54-8-21 9-16 10-2zM-228-925l-2 89-13 70-5 8-5-1 9-27-6-21-1-52-3-12-13 35 4 84-22 9-9-6-4-17 6-18 8-50-3-5-5 2-9 24-4-32 30-28-1 16 2 1 5-14-2-10 38-34zM-109-884l10 25-8 80-3 13-3 2-14-13 9-38zM-368-870l-30 79 3 25 12 18-2 21 6-11 3 11-4 32-13 36-11 54-11 134-4-3-1-19 3-43-7 14 0-5 5-64 9-58 9-24 7-36-7-19-8 14-7 40-9 8-10 35-25 42-8 49-17 38-1 22 3 16-8 8-7 17 3 53-4 11-1-19-7 8 0 11 5 7 0 13-8 38-14 7-3-4 11-43 2-36-5-6-10 19-10 37-13 20-8 25-11 9 25-75 5-34-2-20 10-3 7 5 6-14 0-13-6 5-3-5 0-43 8-32 18-43 14-55-8 5-7 31-13 16-3 16-6 12 0 20-5 23-23 19-11 29-7 36 13 9 0 15-9 39-19 46-1-11 7-19 6-31 2-46-11 1-6 10-5 37-7 9-20 57-6 57-10 30-6 45-10 22-2 32 6 5-16 61-18 2-12-16-3-18 8-36-1-8-24 55-9-1-5-15-11 16-3-6-12 3-6-41-13 4-8 8-6-3 0-34-20 36-2-10 5-27-2-8-25 44-14-10-2-10 1-34-6-9-5 11 3 18-3 23-18 27-11 1-11 27-32-1-14-4-4-8-9 7-6-3 6-11 10 6 9-18 18-1 16-16 16-7 5-12 5-35-1-5-10 1 3-7 18-27 4 0 0 9 13-7 18-36 9 8 16-42 17-14 18-41 14-14-2-13 4-16-2-7 8-15 3-1 1 12 11 10 11-13 4-11-1-16-5-6-10 4 2-7 27-25 12-5 21-45 7-3 15-33 46-62 32-32 41-61 79-105 26-24 10-3 21-36 9-3zM-738-342l-12 19-30 80-12 50-1 27 9-11 19-69 28-68 4-20zM-83-825l11 7 6 18-9 18-8 51-5 16zM-129-768l1-2 2 18-4 41-8 50-4 11-2-18zM121-766l4 7 1 20-3 16-4 3-5-5-2-11zM578-739l1 23-10 46-16 11-10 0-1-11 16-25zM42-730l5 8 2 36-5 56-1 35 14-78 15-14-3 37 2 23-9 27-6 36-12 5-2-24-6 31-6 6-3-9 0-15 8-64zM358-730l10 0 6 14-27 96 4-89 2-14zM442-707l6 2-3 16 20 19 5 24 11 1 13 20 6 30-11 39-22 6-2-9 3-55-1-7-2 1-14 84-8 28 4-87-10-44-1-29 5-21-2-11zM213-705l3-2 5 8-1 20-9 6-4 20-5 5-5-22zM381-705l12 3 6 13-12 37-9 52-3 39 1 79-8 14-5-19-4-3-13 31-1 12 3 18 11 7-2 23-8-2-4-19-12 3-8 10-1-13 9-45 13-28 14-46 14-66 6-70-2-23zM-12-700l4 7-4 73-9 45-2-11zM239-668l5 13 9 5-6 18-1 26-19 40-13 16 3 7 12-6 6 19-1 28 7 20-10 23-9 68-8 2-10 12 1-21-5 0-11 34-22 37-14 16-11 35-9 8-5-9 4-18-1-16 6-8 21-11 2-20 14-48-4-17-15 10-5-13-9 11 7 12 2 20 3 7-20 39-6 2 0-25-9-12 14-25 0-10-22 33 3 34-13 43-19 12-11 23-4-1-3-9 0-12 10-7 6-15 9-40-13 13-14 41-16 2-8 13-3-1 6-16-6-14 2-11 15-30 5-25 22-52 6-57 0-23 28-29 5 7 5 39 17-13 3 3-3 14-13 11-7 25-22 33-4 24-6 16 2 2 21-36 6-18 17-24 8-26 23-44 0-20 4-18 16-16 2 4-3 23 10 1 8-24 12-11 15-30 7-31-2-14zM-194-630l1 10-3 22-14 41 1 9 7 9-3 26-3-9-6 6-10 43 2 21 11-20 3 61 5 14 6 4-11 29-3 105 13 48-8 28-14-37-6-44 0-21 11-31 2-61-1-28-10-46-7 1-3-9 6-27 3-28-1-11-7-18 13-42 2 28 6-7zM-4-605l8 7 3 57 12 18-9 25-10 7-7-10-2-24 1-61zM-169-586l3 4 0 66-6 78-2-12-1-57-4-34zM-381-557l4 2 0 19-8 43-4 47-4 10-2-25zM-144-550l3 7 2 29 6 21 1 23-14 99-6 14-3 52-7 35 0 29-8 8-6-10 4-41-2-11-6-10-1-13 4-16 3 34 3 3 14-39 13-121 1-32-4-27zM530-511l5 52-12 91-2-37 5-90zM439-489l3 2-1 12-11 42-11 8 5-44zM-349-477l3 4 2 18-6 55 5 18 0 12-4 2-7-9-21 29 3-29 9-25zM563-457l3 4 3 48 4 19-4 56 1 30 12 59-4 40-6 15-5-5-3-32-15-43-11-48 4-28 11-39zM-121-439l2 5 1 20-4 25 2 55-3 13-5-13-2-25 6-32zM412-405l3 0-1 14-4 21-3 36-9 27-2 57 6 68 1 57-5 41 8 2 6 18-2 19-7 4-5-9-7-64-11-38-8-39-2-27 22-91 7-51zM311-377l14 10 8 49 6 4-1 32 3 41-2 15-9 21 6 50-13 46-2 29-8 15-2-8 8-29-5-34 10-106 9-63 0-7-11 30-15 66-4-17-3-56-4-11 8-59zM-269-375l2-2 3 7-1 43-9 47-1 23-12 34-1-27 10-50zM-454-361l3 6-2 21-10 53-7 13-1-21 7-56zM-360-359l4 4 1 35-5 52-15-43 8-38zM484-343l3 4-1 19-16 53-7 9-2-12 2-19zM267-336l7 7 2 13-5 80-4 6-4-4-2-25 4-27zM-98-295l3 2-5 18-9 12-12 2 4-23zM-584-264l5 2 1 12-11 50-7 15-11 9-5 25-10 15-3 20 5 0 14-20 4 4-2 12-12 21-18 44-11 8 1-16 10-32-5 6-1-6 5-8 2 6 3-35 19-48 2-31 9-26zM-510-245l0 50-8 34 0-59zM-561-243l2 7-10 43-7 19-7 5 4-36zM73-227l5 15 7-4-2 41-3 8-11 8-7-50zM-483-223l2 0-1 30 4-5 0 7-12 39-6 0-1-10zM34-184l3-1 2 8-4 17-15 25-11 1 10-34z',
    ombre1:'M-144-1000l9 7 13 25 13 45 14 30 14 18 12 0 7 14 10 2 4 11 11 15 8 5 5-15 3 0 32 25 10 2 11 19 15-28 34 36-6 23-11-1-11-8-5 9 2 7 15 7 10-11 9-1 12-36 4-4 3 18-2 25-11 27 0 7 6 10 29 22-15 15 3 16-5 9-4 1-9-11-12 6-3-9-1-36-13 0-9-6-9-37-6-1-20 16-4 12-3 56 3 28 7 25 0 66-3 9-4 2-10-14-1-54-8-12-4-13-1-76-6-27-7-5-8 155 10 30 10 68-4 6-6-1 1-21-5-2-1 11 3 16-2 14-23 41-12 41-24 33-14 31-18 17-8-4 14-59 2-39-8-16-4-34-9-29-10-98-6-34-6-18 18 17 12-3 10 8 3-14 5 1 8 36 5 46 1 68 4 15 5 1 5-18 0-35 8 25 4-6 1-19-21-100-7-8-6-21 7-34 7-66 10-44 8-11 1-9-9-27-30-54-30-71-4-3 3 76-4 79-14 46 2 27-1 15-7 4-8 29-9 14-9 36-1 41-2 6-3-2-3-32 2-84 38-252zM-119-589l-2 23 7 84 11 62 3 47 5 8 5-15 5-59-12-45-5-60-10-34zM-64-609l7 70 9 30 8 11 3-22-7-44-12-37zM-209-966l11 5 5 25-1 77-9 118-6 25-12 111-16 57 8 37-10 41 7 39 7 3 5 21 1 71-2 7-7 6-4 23 8 70-2 12-9-23-13-18 4-32-1-18-9-25-3-27-10-37 0-26 10 2 5-28-4-27-1-30-9 25-5 31-8 6 0 113-7 55-9 16-1-57-7-39-4-59 3-11 9-2 6-16 8-7-3-46-2-4-6 5-6 31-3 3-4-26 1-52-18-34-1-11 3-28 11 16 5 38 4-6 5-66-8-120 17 19 12-7 17 6 11-10 0 35 4 12 10-24 2-22-5-32 9-64 2-86zM-284-539l-2 7 2 27 14 18-1-27zM-336-902l25 59 9 68-2 17-5-4-3 4 0 94-12 41-11-13-11-37-22-40-8-42-12-15-4-16 8-16 5-25 17-32 16-26 10-2zM-331-873l-2 39 5 40 3-54-2-17zM127-864l22 18 47 64 7-2 11 23 8 6-10 41-25 53-16-1-6-15-16-12 0-7 10 5 6-6 7-78-14-50-15-16-9 5zM413-764l44 3 9 6 10 21 13 14 28 0 14 6 6 9-31 30-6 23-3 0-8-14-4-18 4-35-13-10-11-1-10 13-28-1-17 11-14-7 0-9 10-17zM235-761l21 20 25 16-3 5-4 25-13-7-8 27-13-3-10 20-5 2-4-8 5-29 14-43zM-121-718l3 9 0 27-3 23-5 9-2-18zM620-716l13 23 17 45 28 30 37 18 35 39 80 120 15 16-2 9 8 32 8 12 1-12-10-32 6 7 28 59 22 66 0 4-6-3-5 6 3 22 11 20 5-31 12 36 27 61 10 10 4 29 10 33-6 0-11 20-44-41-20 12-2 6 2 30 5 29-2 29-7-1-2 11-9 0-1-14-12-19-8 6-60-45-3-8 0-36-5-14-8 9-4 40-9-17-8 3-3-28 5-16 0-37-4-3-11 4-8-57-18-27-3 0-5 35-6-12-6-37-3-41 9-34-1-55-26-40-3-30-8-3-8 13-29-23-12 18-6-13-2 32-13 0-5 11-9-11-8-19-3-57 4-28 15-5 9 4 11 41 8-26-1-11-9-16 9-21-3-16-5-6-5 2-4 17-5-8 6-13-2-37 4-52 2-8zM719-546l-3 12 2 23 12 30 22 39-2-26-7-32-11-28zM779-440l-3 24 2 32 6 20 9 9 2-18-2-41-8-19zM816-368l-2 11 1 37 7 12 4-10 2-27-4-16zM335-714l10 5-2 29-39 191-13 20-6 21 4 41-8 50 0 23-2 3-8-17-4-45-19-34-2-53-7-25 1-25-4-25 13-44 2-33 8-16 32-40 11-9 16-3zM416-689l5 1 5 20 12 61 2 46-5 54-15 25-9 59-18 71-4 41-12 54-8 16-3 14 3 41 19 77 4 59-1 10-4 5-4-6-5-41-7-23-3-59-25-116 1-40-7-16-3-16 5-11 8 6 4 39 7 24 8-120 5-29 10-32-3-84 11-77 5-21 17-15zM369-668l2-1 2 8-1 34-15 82-13 45-15 30-11 54-1 21-13 11-2-11-5 2-2-7 3-39 24-82 32-94 8-17zM-377-650l5 4 6 37-1 13-4 7-6-6-3-14zM-423-623l3 0 1 5-11 100 8 48 0 61-2 23 15 54 2 34 18 39-1 16-5-11-7 6-5-7-5-38-18-25-4-55-9-22-16-5-5-39 1-20 7-36 13-32 0-46 7-27zM-158-584l3 4 4 39 0 107-9 98-9 19-4-15 1-82 5-25 5-61zM-345-559l5 4 7 25-2 30-4 4-13-23-9 68-9 41-7 9-4-22 0-68 9-20 4 20 5-9 1-14-4-22 3-17 4-1 5 12 5-14zM-193-536l8 4 4 14 5 88-5 25 1 48-5 48 6 29-13 25-3 30-5-7-8-36 4-96 11-18 1-26-2-12-6 7-4-7-3-60 2-12 5-1 7 54 2-38-6-43zM510-516l4 2 2 21 0 116-3 15-5-5-9-22-4-50 2-41zM-130-443l2 7 1 29-6 55 2 27 9 32-8 43-23 23-1-9 10-30-6-25 1-22 1-4 6 16 6-13-6-61zM-392-402l4 3-2 19-3 12-6 3-3-10 0-18 2-6zM250-386l3-2 4 6 4 34 1 60-6 23-2 20-6 11 9 28-21-26-7-32-12-27 2-4 9 14 4 0 2-44 8-19zM-486-380l3 0 0 19-6 54 3 4 10-9-2 46-25 107-6 9 1-33 12-56 1-52-6 1-7 14-12 49-2 57-8 40 4 16-6 10-6-41 2-44 3-13-2-23 1-36 5-19 22-18zM-336-377l5 4 3 37-2 34-5 16-4-12-2-27zM533-368l1 11-2 58-7-10-3-25 1-8 7-6zM282-318l7 11 14 89 12 32-4 52 4 36-11 34-4 5-5-5-6-34-7-9-2-11 2-19 10-1 5-17-12-45 3-36-7-66zM677-295l4 0 2 15-1 23-4 12-6-28zM-351-293l3 0 2 22 1 30-2 8-6-12 0-37zM542-264l9 16 8 32-5 36-1 44 10 29 14 18 3 14-1 43-15 17-7-8 2-32-7-47-7-13-10 6-5-11 6-30 1-77zM-433-245l5-2 4 6 9 48-17-30-3-13zM-222-207l6 7 6 27-17 30-3 26-12 8 3-25-1-18 6-14 2-19 6-8zM-192-207l3 1 6 36-6 17-9 5-1-27zM416-170l2 2-3 25 0 29-8 10 0-53zM615-141l4-1 3 8 0 68 7 27-2 11-13-13-17-32 0-13 12-12 1-32zM208-77l18-1 2 19-4 6-15-4-3-11zM172-59l4 0 10 20 1 9-2 8-7 3-17-4 9-20z',
    ombre2:'M-208-957l4-2 4 6 2 39-1 78-6 91-6 25-5 54-8 25-1 41-14 52 7 37-9 43 8 50 3 4 4-5 3 12-1 57-8 4-3 30 5 66-1 6-14-17 4-48-9-25-12-59 9-18 5-44 0-11-5-14 2-40-2-6-4 1-5 24-3 3-17-66-13-97-4-71 2-5 6 10 8 63 8 46 5 10 3 0 1-8-11-66-4-43 1-7 9-2 10 11 0 12-4 27 5 26 3-1 1-26 5 5 9 30 7 0 6-9 3-18 1-75-5-32 6-57 2-77 2-13zM-143-948l3 7 5 68-1 66-6 25-18 18-4-13 1-39 12-102zM-330-891l17 43 7 70-11-24-6-59zM-346-877l5-1 3 10 7 116 11 47 0 28-7 36-6-7-9-27-24-41-14-64 2-42 11-14zM-60-845l30 25 10-12 6 0 13 18-10 19-24-10-23-25zM203-780l16 28-9 36-7 10-3-5-6-59 1-7zM-10-773l10 6 14 28-1 80 10 64 0 50-3 7-10-10-2-57-7-11-4-14 0-72-13-55 1-8zM-46-768l5-1 5 10 8 57 1 79-2 32-3 9-15-15-7-30-1-39 5-18-2-66zM433-759l25 7 6-5 10 20-10 1-10 12-15 4-14-6-10 8-11-2 10-30zM-175-748l5 9 2 44-8 40-5 12-3-12 0-34zM501-718l12 1 8 15-27 36-5-13-1-16 4-17zM237-707l11 1 4 17-13 8-9 18-4 2-2-7 4-20zM625-707l8 14 17 45 17 29 7-1 10 16 5 60-41-40-19-77-6 13-4-1-4-44zM330-705l11 3-1 25-20 102-9 27-10 50-14 30-4 18 2 45-7 67-5-14-3-43-15-21-4-14-3-50-6-25 0-25-4-25 12-38 3-37 7-13 29-37 16-11 15-2zM417-677l4-1 3 12 13 80-2 54-5 23-4-11-4-41-6-94zM399-650l7 5 4 27 0 173-8 50-11 34-4 47-11 53-5 7-5-12-3-41 4-91 6-38 10-23-2-100 11-75zM-433-595l5-2 2 8-6 73 7 52-9 28-1 34-18-3-4-8-3-30 8-45 10-25 0-48zM-132-593l5 11 6 43 1 57-4-20zM351-586l3 2 1 11-3 37-8 27-9 13-3-13 2-18 9-41zM-30-568l9 15 7 37-1 7-7 2-3 7 0 43-20 36-13 41-25 35-10 26-15 17-7 0 2-17 11-34 9-4 4-7 9-75 6-7 7-19 6-3 9-32 12 14 4-2 2-28-5-43zM705-555l7 44 52 106-7-27-2-32 3-13 6 7 5 22 1 46 4 20 6 21 12 18 4 0 2-9-1-73-9-30 7 1 6-7 4-21 25 41 11 43 3 28-17-1-14-17-3 11 4 97-6 12-1 11 27 68-3 6-12-3 3 29-6 2-5-7-5-15 1-12-5-10-27-16-16-30-8-31-16-22-4-41-13-52 0-23-9-22 0-21-10-34 1-16-6-29 6-3zM-298-534l4 2 5 21-11 28-2-17zM-191-527l5 7 4 17 4 71-6 25 2 52-8 57 5 13-13 21 0 23-6-20 1-71 1-32 9-9 3-20 2-57-5-70zM-156-500l2 84-8 77-5 13-4-13 1-72zM507-493l4 2 1 16 1 89-2 12-9-19-4-37 1-38zM319-491l4 11-1 37-8 29 0 16-6 7-2-20-8 2 0-16zM250-373l3 0 4 16 3 62-12 41-9-23-3-30 2-16 8-11zM872-373l15 30 13 41-12-5-5 19-11-11-4 8-17-29-2-12 1-11 21-14zM-425-364l4 5 9 27 0 24-5-2-6-13zM348-307l17 59 0 48-6-11-3-37-10-32zM-133-302l3 1 2 12-2 30-15 18 5-20-2-25zM289-277l14 67 8 26-2 48 4 36-12 32-5-9-3-30 0-18 7-27-12-48 2-34zM-520-273l5 1 0 11-7 27-3 54-4 17-2-87 3-15zM544-250l6 6 6 28-11 80-4-7-2-48 1-36zM375-139l10 25 2 51-12-48zM865-102l7 5 10 23 9 10 4 12-2 9-4-1-14-26z'};
  const TEINTES_ILE=[['ile','#5aa54f',1],['haut','#3c7f4a',1],['roche','#8b8198',1],['lave','#54434f',1],['clair','#fff7b0',.26],['ombre1','#123a4a',.3],['ombre2','#1b1a3e',.42]];
  function ile(cx,mer,il,h){
    const p=([x,y])=>n(cx+x*il)+' '+n(mer-y*h), e=Math.max(.6,il/200), ligne=a=>'M'+lisser(a).map(p).join('L');
    const maison=([x,y],toit,k=1)=>`<g transform="translate(${p([x,y])}) scale(${n(e*k*10)/10})"><path d="M-4 0V-4.500H4V0Z" fill="#fffaf0" stroke="#4a3a34" stroke-width=".6"/><path d="M-5.200-4.200L-3-8H3L5.200-4.200Z" fill="${toit}" stroke="#4a3a34" stroke-width=".6"/><path d="M-1 0V-3H1V0Z" fill="#3d7f9c"/></g>`;
    const T=['#d8503c','#3f86b8','#e08a3a','#4f9a6a'];
    let s=vie('sm-fumee',9,0,`<g fill="#f3f0f5" opacity=".9">${[[0,5,5],[5,14,8],[13,26,11]].map(([x,y,r])=>`<circle cx="${n(cx+.61*il+x*e)}" cy="${n(mer-.74*h-y*e)}" r="${n(r*e)}"/>`).join('')}</g>`);
    s+=`<g transform="translate(${n(cx)} ${n(mer+1)}) scale(${il/1000} ${h/1000})"><path d="${RELIEF.ile}" fill="none" stroke="#1f4a35" stroke-width="2.600" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${TEINTES_ILE.map(([k,c,o])=>`<path d="${RELIEF[k]}" fill="${c}"${o<1?` opacity="${o}"`:''} fill-rule="evenodd"/>`).join('')}</g>`;
    /* la coulée : du Dolomieu à la mer par les Grandes Pentes. Elle ne change pas de forme ; dedans, des bandes claires et rouges
       descendent d'un pas par cycle : on la sent couler (Gwenael, 24/12/2026 : « c'est immobile, mais ça bouge ») */
    const axe=lisser([[.62,.7],[.7,.55],[.751,.395],[.82,.25],[.863,.144],[.88,0]]).map(([x,y])=>[cx+x*il,mer-y*h]),G=[],D=[];
    axe.forEach((q,i)=>{const a=axe[Math.max(0,i-1)],b=axe[Math.min(axe.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),w=(1.7+1.5*i/axe.length)*e;
      G.push([q[0]-(b[1]-a[1])/l*w,q[1]+(b[0]-a[0])/l*w]);D.unshift([q[0]+(b[1]-a[1])/l*w,q[1]-(b[0]-a[0])/l*w]);});
    const lit='M'+G.concat(D).map(q=>n(q[0])+' '+n(q[1])).join('L')+'Z',pasL=20*e,x0=cx+.6*il,x1=cx+.92*il;let clair='',rouge='';
    for(let y=mer-.72*h-pasL;y<mer+2;y+=pasL){clair+=`M${n(x0)} ${n(y)}L${n(x1)} ${n(y+4*e)}v${n(6*e)}L${n(x0)} ${n(y+4*e)}Z`;rouge+=`M${n(x0)} ${n(y+9*e)}L${n(x1)} ${n(y+13*e)}v${n(6*e)}L${n(x0)} ${n(y+17*e)}Z`;}
    s+=`<clipPath id="sm-lit"><path d="${lit}"/></clipPath><path d="${lit}" fill="url(#sm-lave)" stroke="#7a1f14" stroke-width="${n(1.4*e)}" stroke-linejoin="round"/><g clip-path="url(#sm-lit)"><g class="anim sm-coule" style="--pas:${n(pasL)}px;animation-duration:5s"><path d="${clair}" fill="#ffe98a" opacity=".7"/><path d="${rouge}" fill="#d92f14" opacity=".6"/></g></g>`;
    /* la plage de l'Ouest ; la route du littoral ; celle du Tampon qui monte à la Plaine des Cafres */
    s+=`<path d="M${[[-.99,-.02],[-.97,.03],[-.56,.025],[-.52,-.02]].map(p).join('L')}Z" fill="#f3dfa6"/>`;
    const plaine=ligne([[-.154,.06],[-.06,.13],[-.1,.18],[-.029,.24],[.05,.3],[.02,.36],[.1,.42],[.07,.47],[.148,.54]]),cote=ligne([[-.93,.06],[-.6,.07],[-.372,.066],[-.154,.055],[.286,.05],[.767,.055]]);
    s+=`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${plaine}" stroke="#4d5560" stroke-width="${n(2.8*e)}"/><path d="${plaine}" stroke="#e4dfd0" stroke-width="${n(1.5*e)}"/><path d="${cote}" stroke="#4a4e5a" stroke-width="${n(4*e)}"/><path d="${cote}" stroke="#ffe9a8" stroke-width="${n(.8*e)}" stroke-dasharray="${n(3*e)} ${n(4*e)}"/></g>`;
    s+=`<g transform="translate(${p([-.86,.062])})"><g class="anim sm-voiture" style="--route:${n(1.5*il)}px;animation-duration:46s;animation-delay:-6s"><g transform="scale(${n(e*.9)})"><path d="M-6 1V-2L-3-5H3L5-2L7-1.500V1Z" fill="#e2503f" stroke="#3a1518" stroke-width=".7"/><path d="M-3-2.200V-4H0V-2.200ZM1-2.200V-4H2.600L4-2.200Z" fill="#cdefff"/><circle cx="-3.500" cy="1.200" r="1.400" fill="#222"/><circle cx="4" cy="1.200" r="1.400" fill="#222"/></g></g></g>`;
    /* Saint-Leu, L'Étang-Salé, Saint-Louis, Saint-Pierre, Saint-Joseph, Saint-Philippe ; puis Le Tampon, la Plaine des Cafres et Cilaos */
    [[-.76,.12],[-.7,.1],[-.53,.1],[-.4,.1],[-.33,.11],[-.23,.09],[-.17,.1],[-.11,.09],[.25,.09],[.32,.09],[.7,.09],[-.02,.27],[-.08,.24]].forEach((q,i)=>{s+=maison(q,T[i%4],.86);});
    [[.12,.55],[.18,.55],[-.2,.5],[-.165,.52]].forEach((q,i)=>{s+=maison(q,T[(i+1)%4],.62);});
    return s;
  }
  /* une ligne qui tourne en douceur par les points donnés */
  function lisser(P){
    const R=[];
    P.slice(0,-1).forEach((b,i)=>{const a=P[i-1]||b,c=P[i+1],d=P[i+2]||c;
      for(let k=0;k<5;k++){const t=k/5;R.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)));}});
    R.push(P[P.length-1]);return R;
  }

  /* ---------- Toute la scène, W × H en pixels ---------- */
  /* demi-largeur de l'édifice (km) selon la profondeur (m) : ouest, puis est et son plateau */
  const OUEST=[[0,30],[100,30.8],[500,32.2],[1000,36],[1500,40],[2000,47],[2500,56],[3000,69],[3500,87],[4100,114]];
  const EST=[[0,30],[100,30.8],[500,32.6],[850,41],[1200,50],[1600,58],[2000,63],[2400,68],[3000,78],[3500,92],[4100,116]];
  const large=(T,m)=>{let i=1;while(i<T.length-1&&T[i][0]<m)i++;const [a,b]=[T[i-1],T[i]];return a[1]+(b[1]-a[1])*(m-a[0])/(b[0]-a[0]);};
  function mesures(){
    const W=document.documentElement.clientWidth,tel=W<700,bas=window.innerHeight<520;
    return {W,tel,mer:tel?166:bas?176:244,h:tel?W*.18:bas?90:146,il:tel?W*.225:bas?130:192};
  }
  function scene(W,H,M){
    graine=5;
    const {tel,mer,h,il}=M,cx=W/2,fond=H-(tel?120:100),
      /* sur téléphone, tout le volcan tient dans la largeur : un vrai cône, pas une colonne ; la plaine
         abyssale s'étend de son pied jusqu'à nous */
      pr=tel?Math.min(fond-mer,W*.86):fond-mer,pied=mer+pr,km=il/30,y=m=>mer+pr*m/4100;
    const marge=(W-(tel?W:840))/2,place=marge>150;      /* y a-t-il de la place à côté des bulles ? */
    const bord=(T,s)=>{const a=[];for(let m=0;m<=4100;m+=m<600?100:250)a.push([cx+s*(large(T,m)*km+(m>600&&m<3900?(R()-.5)*km*2.4:0)),y(m)]);a.push([cx+s*large(T,4100)*km,pied+30]);return a;};
    const O=bord(OUEST,-1),E=bord(EST,1),L=a=>a.map(q=>n(q[0])+' '+n(q[1])).join('L');
    const corps='M'+L(O)+'L'+L(E.slice().reverse())+'Z';
    let s=`<defs><linearGradient id="sm-ciel" x2="0" y2="1"><stop offset="0" stop-color="#5fc3ee"/><stop offset="1" stop-color="#d9f3fb"/></linearGradient>
    <linearGradient id="sm-eau" x2="0" y2="1"><stop offset="0" stop-color="#2cb5c4"/><stop offset=".12" stop-color="#1687b0"/><stop offset=".38" stop-color="#0f5289"/><stop offset=".7" stop-color="#0c2f61"/><stop offset="1" stop-color="#091a3d"/></linearGradient>
    <linearGradient id="sm-roc" gradientUnits="userSpaceOnUse" x1="0" y1="${mer}" x2="0" y2="${n(pied)}"><stop offset="0" stop-color="#4a8f90"/><stop offset=".13" stop-color="#2f6080"/><stop offset=".5" stop-color="#25406b"/><stop offset="1" stop-color="#1a2448"/></linearGradient>
    <linearGradient id="sm-plaine" x2="0" y2="1"><stop offset="0" stop-color="#1c2c58"/><stop offset=".5" stop-color="#13214a"/><stop offset="1" stop-color="#0d1738"/></linearGradient>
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
    if(pied<fond-40)s+=`<path d="M-5 ${n(pied-4)}Q${n(W*.25)} ${n(pied-12)} ${n(W*.5)} ${n(pied-2)}T${W+5} ${n(pied-8)}V${H}H-5Z" fill="url(#sm-plaine)"/>`;
    /* les ravines sous-marines : elles suivent la pente */
    for(let i=0,k=tel?10:18;i<k;i++){
      const u=(i+.5)/k*2-1,T=u<0?OUEST:EST,a=300+R()*700,z=2300+R()*1600;let d='';
      for(let j=0;j<=7;j++){const m=a+(z-a)*j/7;d+=(j?'L':'M')+n(cx+u*large(T,m)*km*.94+(R()-.5)*7)+' '+n(y(m));}
      s+=`<path d="${d}" fill="none" stroke="${i%3?'#0c1f42':'#6b93b8'}" stroke-width="${tel?1.6:2.4}" stroke-linejoin="round" opacity="${i%3?.36:.22}"/>`;
    }
    /* les petits cônes du plateau de l'est ; au pied de l'île, les blocs des grands effondrements */
    [[1000,.93,9],[1420,.95,12],[1850,.96,8]].forEach(([m,u,r])=>{const x=cx+large(EST,m)*km*u,q=r*(tel?.8:1.5);if(x<W+10)s+=`<path d="M${n(x-q*1.5)} ${n(y(m)+3)}Q${n(x-q*.5)} ${n(y(m)-q)} ${n(x)} ${n(y(m)-q*1.1)}T${n(x+q*1.5)} ${n(y(m)+5)}Z" fill="#355c83" stroke="#12284c"/>`;});
    for(let i=0;i<(tel?8:20);i++){const c=R()<.5?-1:1,x=cx+c*(48+R()*62)*km,r=4+R()*(tel?5:9);if(x>0&&x<W)s+=`<path transform="translate(${n(x)} ${n(pied+4-R()*8)})" d="M${n(-r*1.4)} 3L${n(-r*.7)} ${n(-r*.8)}L${n(r*.3)} ${n(-r)}L${n(r*1.3)} 3Z" fill="#2b3f6b" stroke="#0e1c3c"/>`;}
    /* la coulée entre dans la mer : laves en coussins sur la pente raide de l'est */
    let px=cx+.88*il,py=mer+4;
    s+=vie('sm-braises',8,0,`<circle cx="${n(px+4)}" cy="${n(mer+22)}" r="${tel?32:64}" fill="url(#sm-braise)"/>`);
    for(let i=0,k=tel?11:14;i<k;i++){const r=(tel?4.4:7.6)*(1-.03*i);s+=`<ellipse cx="${n(px)}" cy="${n(py)}" rx="${n(r*1.25)}" ry="${n(r)}" fill="${i<3?'#ff7a2e':i<6?'#c4452a':'#5b3040'}" stroke="#2a1420"/>`+(i<6?vie("sm-braises",6,n(6-i*.9),`<ellipse cx="${n(px)}" cy="${n(py-r*.1)}" rx="${n(r*.8)}" ry="${n(r*.55)}" fill="${i<3?'#ffd95c':'#ff7a2e'}" opacity="${n(.75-i*.09)}"/>`):'');px+=(tel?1.2:2.4)+(R()-.5)*4;py+=r*1.5;}
    /* le récif de corail, à l'ouest seulement */
    for(let i=0;i<(tel?6:11);i++)s+=`<path transform="translate(${n(cx-il*(.97-i*(tel?.085:.05)))} ${n(mer+(tel?13:20)+R()*(tel?9:18))}) scale(${tel?.72:1.15})" d="M0 0V-7M0-3L-5-8M0-3L5-9M-5-8V-11M5-9L7-12" fill="none" stroke="${['#ff8f7a','#ffb3c6','#ffd27a'][i%3]}" stroke-width="2.600" stroke-linecap="round"/>`;
    /* la surface, qui glisse d'une vague */
    const pas=tel?20:26;let v=`M${-2*pas} ${mer}`;for(let x=-2*pas;x<W+pas;x+=pas)v+=`q${pas/4}-5 ${pas/2} 0t${pas/2} 0`;
    s+=`<g class="anim sm-vague" style="--pas:${pas}px;animation-duration:7s"><path d="${v}" fill="none" stroke="#fff" stroke-width="${tel?3:4}" stroke-linecap="round" opacity=".95"/></g>`;
    s+=vie('sm-fumee',11,4,`<path d="M${n(cx+.88*il-14)} ${mer-3}q3-9 10-6q6-9 13-1q9-2 8 7z" fill="#fff" opacity=".9"/>`);   /* la vapeur */
    s+=`<path d="M-5 ${fond+4}Q${n(W*.2)} ${fond-10} ${n(W*.42)} ${fond+2}T${n(W*.8)} ${fond}T${W+5} ${fond-4}V${H}H-5Z" fill="#101a3a"/><path d="M-5 ${fond+26}Q${n(W*.25)} ${fond+8} ${n(W*.5)} ${fond+24}T${W+5} ${fond+18}V${H}H-5Z" fill="#0b132c"/>`;
    for(let i=0;i<(tel?26:70);i++)s+=`<circle cx="${n(R()*W)}" cy="${n(mer+(fond-mer)*(.45+R()*.5))}" r="${n(.6+R())}" fill="#bfe9ff" opacity="${n(.2+R()*.4)}"/>`;
    /* pas de chiffres (3 071 m, −4 000 m) : l'île et la mer n'ont pas la même échelle à l'écran, il faut de la place pour
       les bulles des niveaux (Gwenael, 23/12/2026 : « ton dessin n'est pas du tout à l'échelle ») */
    /* les animaux, à leur profondeur : le requin-marteau descend vers 1 000 m, pas plus bas */
    const nage=(d,duree,retard,x,yy,e,m)=>pose(vie('sm-nage',duree,retard,d),x,yy,e,m);
    const bouge=(d,duree,retard)=>vie('sm-flotte',duree,retard,d);
    /* la baleine et son petit, la tortue, les bancs, le requin : ils traversent l'écran, chacun à son allure */
    const famille=bouge(baleine,13,3)+(tel?'':`<g transform="translate(-86 46) scale(.46)">${bouge(baleine,9,5)}</g>`);
    s+=traverse(nage(banc('#ffd45e',tel?9:16),24,3,0,0,1),W,W*(tel?.3:.78),mer+pr*(tel?.3:.17),tel?.62:1,tel?15:22,50,-1);
    if(place)s+=traverse(nage(banc('#ff9d6e',12),27,14,0,0,1),W,W*.1,mer+pr*.4,1,18,60)+traverse(bouge(marteau,11,4),W,W*.9,mer+pr*.27,1.2,24,70,-1);
    const tour=tel?90:2*(W+300)/18;
    s+=relais(famille,W,W*(tel?.16:.12),mer+(tel?34:92),tel?.56:place?1.2:.8,tour,tel?60:place?220:150,1,.5);
    s+=relais(bouge(tortue,8,2),W,W*(tel?.88:.9),mer+(tel?42:Math.max(64,pr*.09)),tel?.95:1.35,tour,50,-1,1.5);
    /* de temps en temps, un petit chapelet de bulles monte du fond */
    (tel?[[.1,.62,31,4],[.93,.86,43,20],[.62,.93,37,30]]:[[.07,.8,31,4],[.36,.97,47,22],[.66,.95,41,33],[.94,.7,37,14]]).forEach(([u,v,d,q])=>{
      s+=`<g transform="translate(${n(W*u)} ${n(mer+(fond-mer)*v)})">${[[0,2.600],[4,1.700],[-3,2.100],[2,1.300]].map(([x,k],i)=>vie('sm-montee',d,q-i*.9,`<circle cx="${x}" r="${tel?k:k*1.3}" fill="#d9f6ff22" stroke="#d9f6ff" stroke-width="1"/>`)).join('')}</g>`;});
    const g=marge*.5;
    s+=place?pose(vie('sm-derive',34,6,meduse),g-70,mer+pr*.62,1.5)+pose(vie('sm-derive',41,20,meduse),g-16,mer+pr*.72,1):pose(vie('sm-derive',34,6,meduse),16,mer+pr*.62,.9);
    s+=pose(poulpe,W-(place?marge*.7:38),fond+4,place?1.4:.95)+traverse(`<g data-q="baudroie">${bouge(baudroie,9,3)}</g>`,W,place?marge*.5:tel?44:80,fond-(place?38:18),place?1.3:.85,tel?8:12,60);
    /* trois étages au fond, qui ne se recouvrent jamais (Gwenael, 23/12/2026 : « il passe sur le trésor ») : le sous-marin,
       puis la baudroie qui traverse, puis le coffre posé sur le sable */
    /* à trouver : le trésor de La Buse, le pirate de l'île (pendu à Saint-Paul en 1730), et son message secret */
    s+=pose(`<g data-q="coffre"><path d="M-15-9Q-16-20-4-21L10-19Q17-17 15-8Z" fill="#6e4426" stroke="#170d12" stroke-width="1.300"/><path d="M-13-8L13-7L12-3H-12Z" fill="#2a1712"/><path d="M-12-5Q-8-11-4-7Q0-12 4-7Q9-10 12-4V0H-12Z" fill="#ffc93f" stroke="#8a5a12" stroke-width=".8"/><path d="M5-5L9-15L15-13L11-3Z" fill="#f3e3b8" stroke="#6b5530" stroke-width=".8"/><path d="M9.500-12.500l3.600 1.200M8.700-10l3.600 1.200M7.900-7.500l3.600 1.200" stroke="#6b5530" stroke-width=".8"/><path d="M-15-4H15L13 9H-13Z" fill="#8a5730" stroke="#170d12" stroke-width="1.300" stroke-linejoin="round"/><path d="M-10-4L-9 9M10-4L9 9M-11-20L-10-9M8-19L9-8" stroke="#d9a441" stroke-width="2"/><rect x="-3" y="-5" width="6" height="6" rx="1" fill="#d9a441" stroke="#4a3010" stroke-width=".8"/><path d="M-22 10Q-14 3-5 7T10 6T23 10Z" fill="#101a3a"/><circle cx="-18" cy="7" r="1.800" fill="#ffc93f"/></g>`+vie('sm-leurre',7,2,'<path d="M-6-15l1.200 3.300 3.300 1.200-3.300 1.200L-6-6l-1.200-3.300-3.300-1.200 3.300-1.200Z" fill="#fff6c9"/>'),place?marge*.72:tel?27:40,fond+(place?14:22),place?.9:.7);
    const sx=place?W*.24:tel?W*.47:W*.3,sy=fond-(tel?63:place?98:67),e=tel?1.05:1.25;
    s+=`<g class="sm-plongeur">${pose(vie('sm-flotte',9,0,`<path d="M31 1L150-30L150 46Z" fill="url(#sm-phare)"/>${coque(h=>bat('sm-helice',.7,-41,1,h))}`)+vie('sm-bulles',8,0,`<g fill="none" stroke="#d9f6ff" stroke-width="1.300"><circle cx="-44" cy="-8" r="2.600"/><circle cx="-50" cy="-19" r="1.800"/><circle cx="-43" cy="-29" r="2.200"/></g>`),sx,sy,e)}</g>`;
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
    if(eaux.classList.contains('active'))NiveauxEleves.vue(onglet,false);
  }
  /* `retour` : on revient de l'atelier, le sous-marin est déjà en bas, il ne replonge pas */
  /* appelé aussi au retour de l'atelier, même si le médaillon est fermé : l'élève en revient, il y était */
  function ouvrir(o,bouton,retour){
    if(jeuBloque())return false;
    if(id('home').classList.contains('active'))try{sessionStorage.setItem(CLE_Y,String(Math.round(Math.max(window.scrollY,id('home').scrollTop))));}catch(e){}
    venuDe=bouton?'plonger':'hometotsub';
    if(bouton){entreeMonde(bouton);const v=document.querySelector('.voile-monde');if(v)v.classList.add('eau');}
    show('eaux');taille='';choisir(o||'liste');
    /* la plongée : le sous-marin part de la surface et rejoint le fond */
    const p=id('eaux').querySelector('.sm-plongeur');
    if(!retour&&p&&p.animate&&mouvementPermis())p.animate([{transform:`translate(${n(depart[0])}px,${n(depart[1])}px)`},{transform:'none'}],{duration:2600,easing:'cubic-bezier(.35,.05,.3,1)'});
    NiveauxEleves.vue(onglet,true);
    return true;
  }
  /* à la surface, la carte est exactement où on l'avait laissée (l'onglet s'en souvient même
     après une partie dans l'atelier) */
  const CLE_Y='soley-carte-y';
  let venuDe='plonger';
  function remonter(){
    renderHome();show('home');
    let y=NaN;try{y=parseFloat(sessionStorage.getItem(CLE_Y));}catch(e){}
    const b=id(venuDe)||id('plonger');
    if(y>=0){window.scrollTo(0,y);id('home').scrollTop=y;}else if(b)b.scrollIntoView({block:'center'});
    if(b)b.focus({preventScroll:true});
  }
  /* `combien` : niveaux qui lui restent à essayer ; `miens` : un élève à code a son onglet ; `nouveaux` : essais de ses niveaux qu'il n'a pas vus */
  function maj(combien,miens,nouveaux){
    avecMiens=miens;
    const o=id('eaux')&&id('eaux').querySelector('[data-o="miens"]');if(o){o.classList.toggle('neuf',nouveaux>0);}
    const m=id('plongermot');if(m)m.textContent=nouveaux?'On a essayé ton niveau !':combien?combien+(combien>1?' niveaux à essayer':' niveau à essayer'):'Plonge et invente le tien';
    choisir(onglet);
  }
  /* `cond` : ce qu'il faut réussir avant de plonger ('' : c'est ouvert) ; le médaillon prend alors l'habit d'un monde fermé */
  function fermer(cond,cadenas){
    const b=id('plonger');if(!b)return;
    b.classList.toggle('locked',Boolean(cond));b.classList.remove('montre');
    b.querySelector('.mcadenas').innerHTML=cond?cadenas:'';b.querySelector('.wcond').textContent=cond;
    if(cond){b.setAttribute('aria-expanded','false');b.setAttribute('aria-label',`Les niveaux des élèves, fermé. ${cond}`);}
    else{b.removeAttribute('aria-expanded');b.removeAttribute('aria-label');}
  }
  function preparer(){
    const b=id('plonger'),eaux=id('eaux');if(!b||!eaux)return;
    b.querySelector('.wico').innerHTML=icone;
    b.addEventListener('click',()=>{if(b.classList.contains('locked'))montrerCondition(b);else ouvrir('liste',b);});
    id('hometot').addEventListener('click',ev=>{const s=ev.target.closest('#hometotsub');if(s)ouvrir('liste');});
    id('remonter').addEventListener('click',remonter);
    eaux.querySelectorAll('.onglets button').forEach(o=>o.addEventListener('click',()=>choisir(o.dataset.o)));
    if(typeof ResizeObserver==='function')new ResizeObserver(dessinerFond).observe(eaux);
    window.addEventListener('resize',dessinerFond);
    choisir('liste');
  }
  preparer();
  return {petit,ouvrir,maj,fermer};
})();
