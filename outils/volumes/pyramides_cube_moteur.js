/* Trois pyramides, un cube — le moteur (sans affichage, testé par node --test).
   Les trois pyramides ont exactement la même forme : sommet en (0,0,0), base sur la face x = C
   d'un cube d'arête C. Tournée deux fois de 120° autour de la grande diagonale, elle remplit le cube.
   Une pose = { p: position du sommet, q: quaternion [x,y,z,w] }. */
(function(racine){
"use strict";
const C = 6;
const SOMMETS = [[0,0,0],[C,0,0],[C,C,0],[C,C,C],[C,0,C]];
const FACES = [[1,2,3],[1,3,4],[0,2,1],[0,3,2],[0,4,3],[0,1,4]];
const CENTRE = [0.75*C, 0.375*C, 0.375*C], MILIEU = [C/2,C/2,C/2];

const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const vect=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norme=a=>Math.hypot(a[0],a[1],a[2]);
function qmul(a,b){return [
  a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
  a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
  a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];}
const qnorm=q=>{const n=Math.hypot(...q)||1;return q.map(x=>x/n);};
function qaxe(axe,angle){const n=norme(axe),s=Math.sin(angle/2)/n;return [axe[0]*s,axe[1]*s,axe[2]*s,Math.cos(angle/2)];}
function tourne(q,v){const u=[q[0],q[1],q[2]],t=mul(vect(u,v),2);return add(add(v,mul(t,q[3])),vect(u,t));}
const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3])));

const TIERS=[qaxe([1,1,1],2*Math.PI/3),qaxe([1,1,1],-2*Math.PI/3)];
const point=(o,l)=>add(tourne(o.q,l),o.p);
const centre=o=>point(o,CENTRE), milieu=o=>point(o,MILIEU);
const copie=o=>({p:o.p.slice(),q:o.q.slice()});

/* Le cube terminé, centré en (0,0,0), les trois pointes tournées vers l'observateur de départ. */
function cube(){const q=qaxe([1,0,0],Math.PI);return [q,qmul(q,TIERS[0]),qmul(q,TIERS[1])].map(r=>({p:[-C/2,C/2,C/2],q:r}));}
function ecarter(poses,k){const m=milieu(poses[0]);return poses.map(o=>({p:add(o.p,mul(sub(centre(o),m),k)),q:o.q.slice()}));}
function melanger(directions,hasard){
  const liste=directions.map(d=>{const q=qnorm([0,0,0,0].map(()=>hasard()-0.5));return {p:sub(d,tourne(q,CENTRE)),q};});
  return liste;}

/* Les places libres que les autres pyramides offrent à la pyramide i. */
function places(poses,i){const l=[];
  poses.forEach((a,j)=>{if(j===i)return;for(const t of TIERS){const c={p:a.p.slice(),q:qmul(a.q,t)};
    if(!poses.some((b,k)=>k!==i&&(norme(sub(centre(b),centre(c)))<0.5||chevauchement(b,c)))&&!l.some(d=>norme(sub(centre(d),centre(c)))<0.5))l.push(c);}});
  return l;}
const colles=(a,b)=>norme(sub(a.p,b.p))<0.02&&TIERS.some(t=>angle(qmul(a.q,t),b.q)<0.02);
function groupe(poses,i){const g=[i];for(const a of g)poses.forEach((b,k)=>{if(!g.includes(k)&&colles(poses[a],b))g.push(k);});return g;}

/* Deux pyramides pleines se chevauchent-elles ? (axes séparateurs)
   Rend le plus petit déplacement de a qui les sépare, ou null. */
const NORMALES=[[1,0,0],[0,1,0],[0,0,1],[1,-1,0],[1,0,-1]];
const ARETES=[[0,1,0],[0,0,1],[1,0,0],[1,1,0],[1,1,1],[1,0,1]];
function chevauchement(a,b){
  if(norme(sub(centre(a),centre(b)))>2*norme(sub(SOMMETS[3],CENTRE))+2)return null;
  const A=SOMMETS.map(s=>point(a,s)),B=SOMMETS.map(s=>point(b,s));
  const ea=ARETES.map(v=>tourne(a.q,v)),eb=ARETES.map(v=>tourne(b.q,v));
  const axes=[...NORMALES.map(v=>tourne(a.q,v)),...NORMALES.map(v=>tourne(b.q,v))];
  for(const u of ea)for(const v of eb)axes.push(vect(u,v));
  let mieux=null,prof=Infinity;
  for(const v of axes){const n=norme(v);if(n<1e-4)continue;const u=mul(v,1/n);
    let a0=Infinity,a1=-Infinity,b0=Infinity,b1=-Infinity;
    for(const s of A){const d=dot(s,u);if(d<a0)a0=d;if(d>a1)a1=d;}
    for(const s of B){const d=dot(s,u);if(d<b0)b0=d;if(d>b1)b1=d;}
    const plus=b1-a0,moins=a1-b0;
    if(plus<=1e-6||moins<=1e-6)return null;
    if(plus<prof){prof=plus;mieux=mul(u,plus);}
    if(moins<prof){prof=moins;mieux=mul(u,-moins);}}
  return prof>0.01?mieux:null;}
/* Repousse le groupe g hors des autres pyramides. Rend true si plus rien ne se chevauche. */
function repousser(poses,g){
  for(let tour=0;tour<12;tour++){let net=true;
    for(const i of g)poses.forEach((b,k)=>{if(g.includes(k))return;const d=chevauchement(poses[i],b);
      if(d){net=false;for(const j of g)poses[j].p=add(poses[j].p,mul(d,1.002));}});
    if(net)return true;}
  return false;}
/* Amène le groupe g au plus près du déplacement voulu, par petits pas, sans rien traverser. */
function glisser(poses,g,depl){
  const n=Math.max(1,Math.ceil(norme(depl)/0.4)),pas=mul(depl,1/n);
  for(let s=0;s<n;s++){const avant=g.map(i=>poses[i].p);
    for(const i of g)poses[i].p=add(poses[i].p,pas);
    if(!repousser(poses,g)){g.forEach((i,k)=>{poses[i].p=avant[k];});return;}}}

/* Le calcul, écrit pour les élèves. */
function volumes(c){const v=c*c*c,base=c*c,r=v/3,juste=v%3===0;
  return {cube:v,base,pyramide:juste?r:Math.round(r*10)/10,signe:juste?"=":"≈"};}

racine.PyramidesCube={C,SOMMETS,FACES,CENTRE,add,sub,mul,dot,norme,qmul,qnorm,qaxe,tourne,angle,point,centre,milieu,copie,
  cube,ecarter,melanger,places,colles,groupe,chevauchement,repousser,glisser,volumes};
})(typeof globalThis!=="undefined"?globalThis:window);
