/* Défi calcul — les phrases qui disent la méthode (CE1 → 1re), avec les nombres du calcul en cours.
 * Fabriqué le 19/12 par le fil « Faire le tableau unique des aides » (phrases validées par Gwenaël le 19/12).
 * Pas de CP (exclu d'office).
 *
 * RAPPELS_METHODE[clé de l'étoile] = function (calcul, outil) → phrase (texte) ou null.
 *   calcul : l'objet calcul du core (on lit calcul.texte).
 *   outil  : l'outil du dessin « Avec le dessin » de ce calcul =
 *            (CORE.dessinAEtapesDe(calcul) ? CORE.dessinAEtapesDe(calcul).dessins[0] : CORE.aideDe(calcul)).outil
 *            (c'est ainsi que les phrases ont été rangées). Sans outil : la première sorte dont la forme colle.
 * Règle : une étoile a une phrase par sorte d'aide (outil). Le modèle est rempli avec les nombres du calcul
 *   seulement si le calcul a la même forme que l'exemple (mêmes signes, nombres à la même place) et que tout
 *   se calcule en nombres « propres » ; sinon la phrase sans nombres (si elle vaut pour toute l'étoile), sinon null.
 */
(function (racine) {
"use strict";
// Remplit un modèle de phrase avec les nombres du calcul en cours.
// Nombres du calcul : n1, n2… = les nombres du texte du calcul, dans l'ordre de lecture
// (□ ignorés ; « 3 111 » = un nombre ; « −4 » collé = négatif ; exposant ²/³/⁻³ = un nombre à part ; indices ₁ ignorés).
// Dans un modèle, {expression} est calculé avec n1…n9, nl (dernier nombre), nb (combien de nombres) et les aides ci-dessous.

const SUP="⁰¹²³⁴⁵⁶⁷⁸⁹",NBSP="\u00a0";
function lireNombres(texte){
  const t=String(texte).replace(/[₀-₉]+/g,"").replace(/\d+e\b/g," ").replace(/\b1re\b/g," ");
  const re=/(−?)(\d{1,3}(?:\u00a0\d{3})+|\d+)(?:,(\d+))?|(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g;const out=[];let m;
  while((m=re.exec(t))){
    if(m[4]){let s=m[4],neg=s[0]==="⁻";if(neg)s=s.slice(1);let v=0;for(const ch of s)v=v*10+SUP.indexOf(ch);out.push(neg?-v:v);continue;}
    const prev=t[m.index-1];let v=parseFloat(m[2].replace(/\u00a0/g,"")+(m[3]?"."+m[3]:""));
    if(m[1]&&(prev===undefined||prev==="("||prev===" "&&!/[\d□)𝑥]\s$/.test(t.slice(0,m.index))))v=-v;
    else if(m[1]){/* − opérateur collé : rare */}
    out.push(v);}
  return out;}
const arr=x=>Math.round(x*1e9)/1e9;
function fmt(x){x=arr(x);const neg=x<0;x=Math.abs(x);let [e,d]=String(x).split(".");e=e.replace(/\B(?=(\d{3})+(?!\d))/g,NBSP);
  return (neg?"−":"")+e+(d?","+d:"");}
const MOTS={2:["demi","demis"],3:["tiers","tiers"],4:["quart","quarts"],10:["dixième","dixièmes"],100:["centième","centièmes"],1000:["millième","millièmes"]};
const ORD={5:"cinqu",6:"six",7:"sept",8:"huit",9:"neuv",11:"onz",12:"douz",13:"treiz",14:"quatorz",15:"quinz",16:"seiz",18:"dix-huit",20:"vingt",24:"vingt-quatr",30:"trent"};
const fs=d=>MOTS[d]?MOTS[d][0]:ORD[d]?ORD[d]+"ième":d+"e";
const fp=d=>MOTS[d]?MOTS[d][1]:ORD[d]?ORD[d]+"ièmes":d+"es";
const nbDec=x=>{const s=String(arr(Math.abs(x)));return s.includes(".")?s.split(".")[1].length:0;};
const H={
  fmt, floor:Math.floor, abs:Math.abs, sqrt:Math.sqrt,
  sup:(x,p)=>Math.floor(x/p)*p+p, inf:(x,p)=>x%p===0?x-p:Math.floor(x/p)*p,
  diz:x=>x-x%10, u:x=>x%10, nd:x=>Math.floor(x/10), nc:x=>Math.floor(x/100), cent:x=>Math.floor(x/100)*100,
  pl:(n,s,p)=>fmt(n)+" "+(Math.abs(n)>=2?p:s),
  // (23/12 : un nombre de parts est toujours entier — jamais « 1,8 demi » ; sinon, la phrase sans nombres.)
  qt:(k,d)=>{if(!Number.isInteger(arr(k)))throw new Error("parts pas entières : "+k);return fmt(k)+" "+(Math.abs(k)>=2?fp(d):fs(d));}, fs, fp,
  si:(c,a,b)=>c?a:b, grand:(a,b)=>Math.max(a,b), petit:(a,b)=>Math.min(a,b),
  autre:(t,a,b)=>a===t?b:a, entier:(a,b)=>Number.isInteger(a)?a:b, decim:(a,b)=>Number.isInteger(a)?b:a,
  court:(a,b)=>nbDec(a)<=nbDec(b)?a:b,
  dec:x=>{const k=Math.max(1,nbDec(x));const d=10**k;return H.qt(arr(x*d),d);},
  f2:x=>{const s=arr(x).toFixed(2);return fmt(+s.split(".")[0])+","+s.split(".")[1];},
  cts:x=>Math.round(x*100)%100, dx:x=>Math.floor(arr(x*10))%10,
  arrondi:x=>Math.floor(x+0.5), p10:d=>{let p=10;while(p%d)p*=10;return p;},
  exp:k=>String(k).replace("-","⁻").replace(/\d/g,c=>SUP[c]), rep:(x,k)=>Array(k).fill(fmt(x)).join(" × "),
  bloc:(n,d)=>Math.floor(n/(10*d))*10*d, pgcd:(a,b)=>b?H.pgcd(b,a%b):a,
  simp:(a,b)=>{const g=H.pgcd(a,b);return fmt(a/g)+"/"+fmt(b/g);},
  carreMax:n=>{let c=1;for(let k=2;k*k<=n;k++)if(n%(k*k)===0)c=k*k;return c;},
  rangNom:x=>({1:'unités',10:'dizaines',100:'centaines',0.1:'dixièmes',0.01:'centièmes',0.001:'millièmes'})[arr(x)],
  pcNom:p=>({50:"la moitié",25:"le quart",10:"le dixième",20:"le cinquième",75:"les trois quarts"})[p]||(fmt(p)+" sur 100"),
};
// (Copie pour la page : chaque petite expression des modèles est écrite
// ici en fonction, à l'avance — la page n'évalue jamais de texte : pas de
// Function(), compatible avec une Content-Security-Policy sans 'unsafe-eval'.)
const EXPR = {
  "si(plus,'J’ajoute','J’enlève')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(plus,'J’ajoute','J’enlève')); },
  "n2": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n2); },
  "n1": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n1); },
  "sup(n1,10)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (sup(n1,10)); },
  "si(plus,'+','−')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(plus,'+','−')); },
  "diz(n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (diz(n2)); },
  "u(n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (u(n2)); },
  "inf(n1,10)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (inf(n1,10)); },
  "n1-10": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n1-10); },
  "nd(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (nd(n1)); },
  "pl(u(n1),'unité','unités')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (pl(u(n1),'unité','unités')); },
  "si(n2%100,pl(nd(n2),'dizaine','dizaines'),pl(nc(n2),'centaine','centaines'))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(n2%100,pl(nd(n2),'dizaine','dizaines'),pl(nc(n2),'centaine','centaines'))); },
  "si(n2%100,'dizaines','centaines')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(n2%100,'dizaines','centaines')); },
  "pl(nd(n1),'dizaine','dizaines')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (pl(nd(n1),'dizaine','dizaines')); },
  "pl(nd(n2),'dizaine','dizaines')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (pl(nd(n2),'dizaine','dizaines')); },
  "si(n2%100, pl(nd(n2),'dizaine','dizaines'), pl(nc(n2),'centaine','centaines'))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(n2%100, pl(nd(n2),'dizaine','dizaines'), pl(nc(n2),'centaine','centaines'))); },
  "sup(n2,10)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (sup(n2,10)); },
  "sup(n2,10)-n2": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (sup(n2,10)-n2); },
  "diz(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (diz(n1)); },
  "u(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (u(n1)); },
  "autre(5,n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (autre(5,n1,n2)); },
  "autre(3,n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (autre(3,n1,n2)); },
  "autre(4,n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (autre(4,n1,n2)); },
  "petit(n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (petit(n1,n2)); },
  "grand(n1,n2)-5": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (grand(n1,n2)-5); },
  "autre(10,n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (autre(10,n1,n2)); },
  "grand(n1,n2)-10": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (grand(n1,n2)-10); },
  "si(plus,'ajoute','enlève')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(plus,'ajoute','enlève')); },
  "fp(n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (fp(n2)); },
  "qt(n3,n3)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(n3,n3)); },
  "autre(2,n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (autre(2,n1,n2)); },
  "diz(autre(2,n1,n2))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (diz(autre(2,n1,n2))); },
  "u(autre(2,n1,n2))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (u(autre(2,n1,n2))); },
  "pl(nc(n1),'centaine','centaines')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (pl(nc(n1),'centaine','centaines')); },
  "cent(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (cent(n1)); },
  "n1-cent(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n1-cent(n1)); },
  "nc(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (nc(n1)); },
  "n1-100": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n1-100); },
  "grand(n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (grand(n1,n2)); },
  "nd(grand(n1,n2))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (nd(grand(n1,n2))); },
  "diz(grand(n1,n2))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (diz(grand(n1,n2))); },
  "u(grand(n1,n2))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (u(grand(n1,n2))); },
  "fs(n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (fs(n2)); },
  "n3/n2": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n3/n2); },
  "fp(n3)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (fp(n3)); },
  "n3": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n3); },
  "n4": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n4); },
  "qt(n3*n5/n4,n5)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(n3*n5/n4,n5)); },
  "sup(n2,100)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (sup(n2,100)); },
  "sup(n1,100)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (sup(n1,100)); },
  "nc(grand(n1,n2))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (nc(grand(n1,n2))); },
  "n2/10": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n2/10); },
  "qt(n2,10)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(n2,10)); },
  "qt(n1,10)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(n1,10)); },
  "pl(n1,'petit carré','petits carrés')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (pl(n1,'petit carré','petits carrés')); },
  "pl(n1,'bande','bandes')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (pl(n1,'bande','bandes')); },
  "pl(n3,'petit carré','petits carrés')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (pl(n3,'petit carré','petits carrés')); },
  "qt(n2,100)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(n2,100)); },
  "qt(floor(n2/10),10)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(floor(n2/10),10)); },
  "qt(n2%10,100)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(n2%10,100)); },
  "rangNom(n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (rangNom(n2)); },
  "n3/n1": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n3/n1); },
  "qt(n1*n3,n3)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(n1*n3,n3)); },
  "qt(n1*n4/n2,n4)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(n1*n4/n2,n4)); },
  "si(n2==n5,n3,n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(n2==n5,n3,n1)); },
  "si(n2==n5,n4,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(n2==n5,n4,n2)); },
  "qt(si(n2==n5,n3*n5/n4,n1*n5/n2),n5)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(si(n2==n5,n3*n5/n4,n1*n5/n2),n5)); },
  "n4/n2": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n4/n2); },
  "par": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (par); },
  "n1/10": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n1/10); },
  "autre(50,n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (autre(50,n1,n2)); },
  "bloc(n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (bloc(n1,n2)); },
  "n1-bloc(n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n1-bloc(n1,n2)); },
  "qt(n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(n1,n2)); },
  "qt(n3,n4)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(n3,n4)); },
  "si(n3==100&&n1<n2, fmt(n1)+'/'+fmt(n2)+' du grand carré : je compte les petits carrés.', 'Je compte les bandes et les petits carrés.')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(n3==100&&n1<n2, fmt(n1)+'/'+fmt(n2)+' du grand carré : je compte les petits carrés.', 'Je compte les bandes et les petits carrés.')); },
  "qt(dx(n1),10)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(dx(n1),10)); },
  "qt(dx(n2),10)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(dx(n2),10)); },
  "qt(dx(n1)+dx(n2),10)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(dx(n1)+dx(n2),10)); },
  "qt(dx(n1)+dx(n2)-10,10)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(dx(n1)+dx(n2)-10,10)); },
  "n1-1": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n1-1); },
  "dec(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (dec(n1)); },
  "decim(n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (decim(n1,n2)); },
  "dec(decim(n1,n2))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (dec(decim(n1,n2))); },
  "n2/n3": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n2/n3); },
  "nl": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (nl); },
  "qt(n2,n3)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(n2,n3)); },
  "si(n3>n2,'augmentent','diminuent')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(n3>n2,'augmentent','diminuent')); },
  "abs(n3-n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (abs(n3-n2)); },
  "court(n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (court(n1,n2)); },
  "f2(court(n1,n2))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (f2(court(n1,n2))); },
  "qt(cts(court(n1,n2)),100)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (qt(cts(court(n1,n2)),100)); },
  "entier(n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (entier(n1,n2)); },
  "arrondi(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (arrondi(n1)); },
  "arrondi(n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (arrondi(n2)); },
  "autre(9,n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (autre(9,n1,n2)); },
  "autre(25,n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (autre(25,n1,n2)); },
  "autre(25,n1,n2)/4": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (autre(25,n1,n2)/4); },
  "autre(99,n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (autre(99,n1,n2)); },
  "n1*p10(n2)/n2": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n1*p10(n2)/n2); },
  "p10(n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (p10(n2)); },
  "fs(n3)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (fs(n3)); },
  "n1*nl/n2": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n1*nl/n2); },
  "n3*nl/n4": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n3*nl/n4); },
  "fp(nl)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (fp(nl)); },
  "nl/n2": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (nl/n2); },
  "nl/n4": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (nl/n4); },
  "pcNom(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (pcNom(n1)); },
  "abs(n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (abs(n2)); },
  "exp(n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (exp(n2)); },
  "rep(n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (rep(n1,n2)); },
  "si(plus,'J’enlève','J’ajoute')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(plus,'J’enlève','J’ajoute')); },
  "exp(n3)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (exp(n3)); },
  "10**n3": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (10**n3); },
  "si(n3==1,'d’un rang','de '+n3+' rangs')": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(n3==1,'d’un rang','de '+n3+' rangs')); },
  "floor(sqrt(n1))*floor(sqrt(n1))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (floor(sqrt(n1))*floor(sqrt(n1))); },
  "(floor(sqrt(n1))+1)*(floor(sqrt(n1))+1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return ((floor(sqrt(n1))+1)*(floor(sqrt(n1))+1)); },
  "si(n1>=60, fmt(n1)+' %, c’est 100 % − '+fmt(100-n1)+' %.', si(n1%10==0, fmt(n1)+' %, c’est '+fmt(n1/10)+' fois 10 %.', 'Je pars de 10 % ou de 1 %.'))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (si(n1>=60, fmt(n1)+' %, c’est 100 % − '+fmt(100-n1)+' %.', si(n1%10==0, fmt(n1)+' %, c’est '+fmt(n1/10)+' fois 10 %.', 'Je pars de 10 % ou de 1 %.'))); },
  "simp(n1,n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (simp(n1,n2)); },
  "exp(-n2)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (exp(-n2)); },
  "10**(-n3)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (10**(-n3)); },
  "abs(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (abs(n1)); },
  "sup(n1,10)-n1": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (sup(n1,10)-n1); },
  "n2-n1": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n2-n1); },
  "carreMax(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (carreMax(n1)); },
  "n1/carreMax(n1)": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (n1/carreMax(n1)); },
  "sqrt(carreMax(n1))": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (sqrt(carreMax(n1))); },
  "100-n2": (v) => { const {n1,n2,n3,n4,n5,n6,n7,n8,n9,nb,nl,plus,par} = v; const {fmt,floor,abs,sqrt,sup,inf,diz,u,nd,nc,cent,pl,s,qt,fs,fp,si,grand,petit,autre,entier,decim,court,dec,f2,cts,dx,arrondi,p10,exp,rep,bloc,pgcd,simp,carreMax,rangNom,pcNom} = H; return (100-n2); },
};
function remplir(modele,texte,extra={}){
  const n=lireNombres(texte);const v={nb:n.length,nl:n[n.length-1],plus:/ \+ /.test(texte),...extra};n.forEach((x,i)=>v["n"+(i+1)]=x);
  const par=(String(texte).match(/\(([^()]*)\)/)||[])[1];if(par)v.par=par;
  const tousEntiers=n.every(Number.isInteger);
  return modele.replace(/\{([^{}]+)\}/g,(_,e)=>{if(!EXPR[e])throw new Error("modèle inconnu : "+e);const r=EXPR[e](v);
    if(typeof r==="number"&&tousEntiers&&!Number.isInteger(arr(r)))throw new Error("pas entier : "+e);
    if(r===undefined||(typeof r==="number"&&!isFinite(r)))throw new Error("modèle : "+e);return typeof r==="number"?fmt(r):r;});
}
const forme=t=>String(t).replace(/\u202f/g,"\u00a0").replace(/−?(\d{1,3}(\u00a0\d{3})+|\d+)(,\d+)?|⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,"#");
// La phrase pour un calcul : le modèle si le calcul a la même forme que l'exemple et que tout se calcule, sinon la phrase sans nombres.
function phraseDe(entree,texte){
  if(!/\{/.test(entree.modele))return entree.modele;
  if(forme(texte)===forme(entree.exemple)){try{return remplir(entree.modele,texte);}catch(e){}}
  return entree.sansNombres;}

const DONNEES = {
 "A10-4": [
  {
   "outil": "tableau-rang",
   "exemple": "447 + 1 = □",
   "modele": "{si(plus,'J’ajoute','J’enlève')} {n2} au chiffre des unités.",
   "sansNombres": "Seul le chiffre des unités change.",
   "large": true
  }
 ],
 "A10-5": [
  {
   "outil": "droite-sauts",
   "exemple": "919 + 4 = □",
   "modele": "De {n1}, j’avance jusqu’à {sup(n1,10)}, puis le reste.",
   "sansNombres": "J’avance jusqu’à la dizaine, puis le reste.",
   "large": true
  }
 ],
 "A4-3": [
  {
   "outil": "droite-sauts",
   "exemple": "56 + 51 = □",
   "modele": "{si(plus,'J’ajoute','J’enlève')} d’abord les dizaines : {n1} {si(plus,'+','−')} {diz(n2)}, puis {u(n2)}.",
   "sansNombres": "J’ajoute d’abord les dizaines, puis les unités.",
   "large": true
  }
 ],
 "A11-1": [
  {
   "outil": "tableau-rang",
   "exemple": "22 − 1 = □",
   "modele": "{si(plus,'J’ajoute','J’enlève')} {n2} au chiffre des unités.",
   "sansNombres": "Seul le chiffre des unités change.",
   "large": true
  }
 ],
 "A11-4": [
  {
   "outil": "droite-sauts",
   "exemple": "63 − 4 = □",
   "modele": "De {n1}, je recule jusqu’à {inf(n1,10)}, puis le reste.",
   "sansNombres": "Je recule jusqu’à la dizaine, puis le reste.",
   "large": true
  },
  {
   "outil": "tableau-rang",
   "exemple": "340 − 8 = □",
   "modele": "{n1}, c’est {n1-10} + 10.",
   "sansNombres": "Je mets une dizaine à part : … + 10.",
   "large": true
  }
 ],
 "A7-1": [
  {
   "outil": "droite-sauts",
   "exemple": "69 − 51 = □",
   "modele": "{si(plus,'J’ajoute','J’enlève')} d’abord les dizaines : {n1} {si(plus,'+','−')} {diz(n2)}, puis {u(n2)}.",
   "sansNombres": "J’enlève d’abord les dizaines, puis les unités.",
   "large": true
  }
 ],
 "A2-6": [
  {
   "outil": "tableau-rang",
   "exemple": "139 + □ = 140",
   "modele": "{n1}, c’est {nd(n1)} dizaines et {pl(u(n1),'unité','unités')} : je complète jusqu’à la dizaine.",
   "sansNombres": "Je regarde les unités : je complète jusqu’à la dizaine.",
   "large": true
  }
 ],
 "A3-5": [
  {
   "outil": "tableau-rang",
   "exemple": "338 + 10 = □",
   "modele": "{si(plus,'J’ajoute','J’enlève')} {si(n2%100,pl(nd(n2),'dizaine','dizaines'),pl(nc(n2),'centaine','centaines'))} : seul le chiffre des {si(n2%100,'dizaines','centaines')} change.",
   "sansNombres": "Seul le chiffre des dizaines ou des centaines change.",
   "large": true
  }
 ],
 "A2-2": [
  {
   "outil": "tableau-rang",
   "exemple": "80 + □ = 100",
   "modele": "{n1}, c’est {pl(nd(n1),'dizaine','dizaines')} ; {n2}, c’est {pl(nd(n2),'dizaine','dizaines')}.",
   "sansNombres": "Je compte en dizaines.",
   "large": true
  }
 ],
 "A2-3": [
  {
   "outil": "droite-sauts",
   "exemple": "28 + □ = 100",
   "modele": "De {n1}, j’avance jusqu’à {sup(n1,10)}, puis jusqu’à {n2}.",
   "sansNombres": "J’avance jusqu’à la dizaine, puis jusqu’au bout.",
   "large": true
  }
 ],
 "A3-2": [
  {
   "outil": "tableau-rang",
   "exemple": "26 + 80 = □",
   "modele": "{n1}, c’est {pl(nd(n1),'dizaine','dizaines')} et {pl(u(n1),'unité','unités')}. {si(plus,'J’ajoute','J’enlève')} {si(n2%100, pl(nd(n2),'dizaine','dizaines'), pl(nc(n2),'centaine','centaines'))}.",
   "sansNombres": "Je compte en dizaines.",
   "large": true
  }
 ],
 "N1-5": [
  {
   "outil": "t3-pile",
   "exemple": "2/5 □ 4/5",
   "modele": "Les parts sont pareilles : je compare combien il y en a.",
   "sansNombres": null,
   "large": true
  }
 ],
 "N1-6": [
  {
   "outil": "t3-pile",
   "exemple": "7/12 □ 5/6",
   "modele": "Je mets au même dénominateur, puis je compare les numérateurs.",
   "sansNombres": null,
   "large": true
  }
 ],
 "N1-7": [
  {
   "outil": "t3-pile",
   "exemple": "4,52 □ 4,7",
   "modele": "Je complète avec des 0, puis je compare rang par rang.",
   "sansNombres": null,
   "large": true
  }
 ],
 "N1-8": [
  {
   "outil": "t3-pile",
   "exemple": "10/9 □ 1",
   "modele": "Je compte les parts qui font 1.",
   "sansNombres": null,
   "large": true
  }
 ],
 "N2-3": [
  {
   "outil": "t3-pile",
   "exemple": "À la centaine : 398 + 204 ≈ □",
   "modele": "J’arrondis chaque nombre, puis je calcule.",
   "sansNombres": null,
   "large": true
  }
 ],
 "N2-4": [
  {
   "outil": "t3-pile",
   "exemple": "3,4 < □ < 3,5",
   "modele": "J’ajoute un 0 au bout des deux nombres : je vois ce qu’il y a entre.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M15-2": [
  {
   "outil": "t3-pile",
   "exemple": "Le plus grand diviseur commun de 12 et 18 : □",
   "modele": "Je cherche les nombres qui divisent les deux, et je prends le plus grand.",
   "sansNombres": null,
   "large": true
  }
 ],
 "E4-1": [
  {
   "outil": "t3-pile",
   "exemple": "𝑥 − 8 = 15 ; 𝑥 = □",
   "modele": "Je fais l’opération inverse, des deux côtés.",
   "sansNombres": null,
   "large": true
  }
 ],
 "E4-2": [
  {
   "outil": "t3-pile",
   "exemple": "3𝑥 = 7, donc 6𝑥 = □",
   "modele": "Je fais la même chose des deux côtés.",
   "sansNombres": null,
   "large": true
  }
 ],
 "E4-3": [
  {
   "outil": "t3-pile",
   "exemple": "5𝑥 ⩾ 35 ; 𝑥 □ □",
   "modele": "Je divise des deux côtés par le nombre devant 𝑥.",
   "sansNombres": null,
   "large": true
  }
 ],
 "L5-1": [
  {
   "outil": "t3-pile",
   "exemple": "𝑥 + 𝑥 = □",
   "modele": "Je compte combien j’ai de 𝑥.",
   "sansNombres": null,
   "large": true
  }
 ],
 "L5-2": [
  {
   "outil": "t3-pile",
   "exemple": "2𝑥² + 3𝑥² = □𝑥²",
   "modele": "J’ajoute les 𝑥² entre eux.",
   "sansNombres": null,
   "large": true
  }
 ],
 "L5-3": [
  {
   "outil": "t3-pile",
   "exemple": "𝑥² − 5𝑥 = 𝑥(𝑥 − □)",
   "modele": "𝑥 est dans les deux termes : je le mets en facteur.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M2-3": [
  {
   "outil": "tableau-fleches",
   "exemple": "54 × 10 = □",
   "modele": "× 10 : chaque chiffre monte d’un rang.",
   "sansNombres": null,
   "large": true
  }
 ],
 "A5-6": [
  {
   "outil": "droite-sauts",
   "exemple": "52 + 19 = □",
   "modele": "+ 19, c’est + 20, puis − 1.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M1-14": [
  {
   "outil": "barres",
   "exemple": "moitié de 28 = □",
   "modele": "Je coupe en morceaux faciles.",
   "sansNombres": null,
   "large": true
  },
  {
   "outil": "tableau-rang",
   "exemple": "double de 200 = □",
   "modele": "Je coupe en morceaux faciles.",
   "sansNombres": null,
   "large": true
  },
  {
   "outil": "parts",
   "exemple": "3 × 25 = □",
   "modele": "Je coupe en morceaux faciles.",
   "sansNombres": null,
   "large": true
  }
 ],
 "A5-5": [
  {
   "outil": "droite-sauts",
   "exemple": "423 + 9 = □",
   "modele": "+ {n2}, c’est + {sup(n2,10)}, puis − {sup(n2,10)-n2}.",
   "sansNombres": "J’arrondis à la dizaine, puis j’enlève ce que j’ai ajouté en trop.",
   "large": true
  },
  {
   "outil": "tableau-rang",
   "exemple": "411 + 9 = □",
   "modele": "{n1}, c’est {diz(n1)} + {u(n1)}.",
   "sansNombres": "Je sépare les unités.",
   "large": true
  }
 ],
 "A6-1": [
  {
   "outil": "droite-sauts",
   "exemple": "58 − 9 = □",
   "modele": "− {n2}, c’est − {sup(n2,10)}, puis + {sup(n2,10)-n2}.",
   "sansNombres": "J’enlève la dizaine ronde, puis je rajoute ce que j’ai enlevé en trop.",
   "large": true
  }
 ],
 "M1-3": [
  {
   "outil": "barres",
   "exemple": "double de 33 = □",
   "modele": "{n1}, c’est {diz(n1)} + {u(n1)} : je double chaque morceau.",
   "sansNombres": "Je coupe en dizaines et unités : je double chaque morceau.",
   "large": true
  }
 ],
 "M1-9": [
  {
   "outil": "barres",
   "exemple": "moitié de 50 = □",
   "modele": "{n1}, c’est {n1-10} + 10 : la moitié de chaque morceau.",
   "sansNombres": "Je coupe en deux morceaux faciles : la moitié de chaque morceau.",
   "large": true
  }
 ],
 "M4-3": [
  {
   "outil": "bande",
   "exemple": "0 × 9 = □",
   "modele": "{n1} fois {n2}, c’est 0.",
   "sansNombres": "Avec un 0, ça fait 0.",
   "large": true
  },
  {
   "outil": "points",
   "exemple": "1 × 2 = □",
   "modele": "× 1 : le nombre ne change pas.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M4-4": [
  {
   "outil": "points",
   "exemple": "5 × 1 = □",
   "modele": "× 1 : le nombre ne change pas.",
   "sansNombres": null,
   "large": true
  },
  {
   "outil": "bande",
   "exemple": "5 × 3 = □",
   "modele": "Je compte de 5 en 5, {autre(5,n1,n2)} fois.",
   "sansNombres": "Je compte de 5 en 5.",
   "large": true
  }
 ],
 "M4-5": [
  {
   "outil": "bande",
   "exemple": "3 × 3 = □",
   "modele": "Je compte de 3 en 3, {autre(3,n1,n2)} fois.",
   "sansNombres": "Je compte de 3 en 3.",
   "large": true
  },
  {
   "outil": "points",
   "exemple": "1 × 3 = □",
   "modele": "× 1 : le nombre ne change pas.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M4-6": [
  {
   "outil": "bande",
   "exemple": "4 × 4 = □",
   "modele": "Je compte de 4 en 4, {autre(4,n1,n2)} fois.",
   "sansNombres": "Je compte de 4 en 4.",
   "large": true
  },
  {
   "outil": "points",
   "exemple": "1 × 4 = □",
   "modele": "× 1 : le nombre ne change pas.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M4-1": [
  {
   "outil": "points",
   "exemple": "3 × □ = 6",
   "modele": "Je compte de {n1} en {n1} jusqu’à {n2}.",
   "sansNombres": "Je compte dans la table jusqu’au nombre.",
   "large": true
  }
 ],
 "M4-7": [
  {
   "outil": "bande",
   "exemple": "6 × 6 = □",
   "modele": "{n1} × {n2}, c’est 5 × {petit(n1,n2)} + {grand(n1,n2)-5} × {petit(n1,n2)}.",
   "sansNombres": "Je pars de 5 fois, puis j’ajoute ce qui manque.",
   "large": true
  }
 ],
 "M4-8": [
  {
   "outil": "bande",
   "exemple": "6 × 10 = □",
   "modele": "{n1} × {n2}, c’est {autre(10,n1,n2)} dizaines.",
   "sansNombres": "× 10 : je compte en dizaines.",
   "large": true
  }
 ],
 "M4-2": [
  {
   "outil": "points",
   "exemple": "6 × □ = 36",
   "modele": "Je compte de {n1} en {n1} jusqu’à {n2}.",
   "sansNombres": "Je compte dans la table jusqu’au nombre.",
   "large": true
  }
 ],
 "M4-10": [
  {
   "outil": "points",
   "exemple": "21 ÷ 3 = □",
   "modele": "Je compte de {n2} en {n2} jusqu’à {n1}.",
   "sansNombres": "Je compte dans la table jusqu’au nombre.",
   "large": true
  }
 ],
 "M8-1": [
  {
   "outil": "rectangle",
   "exemple": "11 × 7 = □",
   "modele": "{n1} × {n2}, c’est 10 × {petit(n1,n2)} + {grand(n1,n2)-10} × {petit(n1,n2)}.",
   "sansNombres": "Je coupe en 10 et le reste.",
   "large": true
  }
 ],
 "F8-1": [
  {
   "outil": "barre-droite",
   "exemple": "1/5 + 3/5 = □/□",
   "modele": "Même dénominateur : j’{si(plus,'ajoute','enlève')} les {fp(n2)}.",
   "sansNombres": null,
   "large": true
  }
 ],
 "F8-2": [
  {
   "outil": "barre-droite",
   "exemple": "1 − 1/2 = □/2",
   "modele": "1, c’est {qt(n3,n3)}.",
   "sansNombres": "1, c’est toutes les parts.",
   "large": true
  }
 ],
 "A10-3": [
  {
   "outil": "tableau-rang",
   "exemple": "92 + 8 = □",
   "modele": "{n1}, c’est {diz(n1)} + {u(n1)}.",
   "sansNombres": "Je sépare les unités.",
   "large": true
  },
  {
   "outil": "droite-sauts",
   "exemple": "93 + 8 = □",
   "modele": "De {n1}, j’avance jusqu’à {sup(n1,10)}, puis le reste.",
   "sansNombres": "J’avance jusqu’à la dizaine, puis le reste.",
   "large": true
  }
 ],
 "A11-3": [
  {
   "outil": "tableau-rang",
   "exemple": "100 − 1 = □",
   "modele": "{n1}, c’est {n1-10} + 10.",
   "sansNombres": "Je mets une dizaine à part : … + 10.",
   "large": true
  },
  {
   "outil": "droite-sauts",
   "exemple": "804 − 6 = □",
   "modele": "De {n1}, je recule jusqu’à {inf(n1,10)}, puis le reste.",
   "sansNombres": "Je recule jusqu’à la dizaine, puis le reste.",
   "large": true
  }
 ],
 "A7-2": [
  {
   "outil": "droite-sauts",
   "exemple": "90 − 66 = □",
   "modele": "De {n2}, j’avance jusqu’à {n1}.",
   "sansNombres": "J’avance du petit nombre jusqu’au grand.",
   "large": true
  }
 ],
 "A8-1": [
  {
   "outil": "droite-sauts",
   "exemple": "51 − 49 = □",
   "modele": "Les deux nombres sont proches : de {n2}, j’avance jusqu’à {n1}.",
   "sansNombres": "Les deux nombres sont proches : j’avance du petit jusqu’au grand.",
   "large": true
  }
 ],
 "A5-2": [
  {
   "outil": "droite-sauts",
   "exemple": "13 + 19 = □",
   "modele": "+ {n2}, c’est + {sup(n2,10)}, puis − {sup(n2,10)-n2}.",
   "sansNombres": "J’arrondis à la dizaine, puis j’enlève ce que j’ai ajouté en trop.",
   "large": true
  }
 ],
 "A6-2": [
  {
   "outil": "droite-sauts",
   "exemple": "71 − 19 = □",
   "modele": "− {n2}, c’est − {sup(n2,10)}, puis + {sup(n2,10)-n2}.",
   "sansNombres": "J’enlève la dizaine ronde, puis je rajoute ce que j’ai enlevé en trop.",
   "large": true
  }
 ],
 "A5-3": [
  {
   "outil": "droite-sauts",
   "exemple": "13 + 8 = □",
   "modele": "+ {n2}, c’est + {sup(n2,10)}, puis − {sup(n2,10)-n2}.",
   "sansNombres": "J’arrondis à la dizaine, puis j’enlève ce que j’ai ajouté en trop.",
   "large": true
  }
 ],
 "M1-7": [
  {
   "outil": "barres",
   "exemple": "double de 12 = □",
   "modele": "{n1}, c’est {diz(n1)} + {u(n1)}.",
   "sansNombres": "Je coupe en dizaines et unités.",
   "large": true
  }
 ],
 "M1-8": [
  {
   "outil": "barres",
   "exemple": "moitié de 30 = □",
   "modele": "{n1}, c’est {n1-10} + 10.",
   "sansNombres": "Je coupe en deux morceaux faciles.",
   "large": true
  }
 ],
 "M1-5": [
  {
   "outil": "tableau-rang",
   "exemple": "double de 80 = □",
   "modele": "{n1}, c’est {nd(n1)} dizaines : le double de {nd(n1)} dizaines.",
   "sansNombres": "Je compte en dizaines.",
   "large": true
  },
  {
   "outil": "barres",
   "exemple": "2 × 75 = □",
   "modele": "{autre(2,n1,n2)}, c’est {diz(autre(2,n1,n2))} + {u(autre(2,n1,n2))} : je double chaque morceau.",
   "sansNombres": "Je coupe en dizaines et unités : je double chaque morceau.",
   "large": true
  }
 ],
 "M1-11": [
  {
   "outil": "tableau-rang",
   "exemple": "double de 100 = □",
   "modele": "{n1}, c’est {pl(nc(n1),'centaine','centaines')} : le double de {pl(nc(n1),'centaine','centaines')}.",
   "sansNombres": "Je compte en centaines.",
   "large": true
  }
 ],
 "M1-12": [
  {
   "outil": "barres",
   "exemple": "double de 750 = □",
   "modele": "{n1}, c’est {cent(n1)} + {n1-cent(n1)} : je double chaque morceau.",
   "sansNombres": "Je coupe en centaines et le reste : je double chaque morceau.",
   "large": true
  }
 ],
 "M1-6": [
  {
   "outil": "barres",
   "exemple": "moitié de 200 = □",
   "modele": "{n1}, c’est {nc(n1)} centaines : la moitié de {nc(n1)} centaines.",
   "sansNombres": "Je compte en centaines.",
   "large": true
  }
 ],
 "M1-13": [
  {
   "outil": "barres",
   "exemple": "moitié de 700 = □",
   "modele": "{n1}, c’est {n1-100} + 100 : la moitié de chaque morceau.",
   "sansNombres": "Je coupe en deux morceaux faciles : la moitié de chaque morceau.",
   "large": true
  }
 ],
 "M2-1": [
  {
   "outil": "tableau-fleches",
   "exemple": "5 × 10 = □",
   "modele": "× 10 : chaque chiffre monte d’un rang.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M3-1": [
  {
   "outil": "tableau-fleches",
   "exemple": "2 × 30 = □",
   "modele": "{grand(n1,n2)}, c’est {nd(grand(n1,n2))} dizaines : {petit(n1,n2)} × {nd(grand(n1,n2))} dizaines.",
   "sansNombres": "Je compte en dizaines.",
   "large": true
  }
 ],
 "M5-1": [
  {
   "outil": "parts",
   "exemple": "60 = 10 × □",
   "modele": "{n1}, c’est {nd(n1)} dizaines.",
   "sansNombres": "Je compte en dizaines.",
   "large": true
  }
 ],
 "M5-2": [
  {
   "outil": "parts",
   "exemple": "2 × 25 = □",
   "modele": "{n1} × {n2}, c’est {autre(2,n1,n2)} + {autre(2,n1,n2)}.",
   "sansNombres": "× 2, c’est le double.",
   "large": true
  }
 ],
 "M6-1": [
  {
   "outil": "barres-fois",
   "exemple": "32 × 4 = □",
   "modele": "× 4, c’est le double du double.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M6-2": [
  {
   "outil": "barres-fois",
   "exemple": "11 × 8 = □",
   "modele": "× 8 : je double trois fois.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M8-2": [
  {
   "outil": "rectangle",
   "exemple": "36 × 3 = □",
   "modele": "{n1} × {n2}, c’est {diz(grand(n1,n2))} × {petit(n1,n2)} + {u(grand(n1,n2))} × {petit(n1,n2)}.",
   "sansNombres": "Je multiplie les dizaines, puis les unités.",
   "large": true
  }
 ],
 "F6-1": [
  {
   "outil": "barre-droite",
   "exemple": "1/2 = □/6",
   "modele": "Je coupe chaque {fs(n2)} en {n3/n2} : des {fp(n3)}.",
   "sansNombres": "Je coupe chaque part en parts plus petites.",
   "large": true
  }
 ],
 "F9-1": [
  {
   "outil": "barre-droite",
   "exemple": "1/6 + 1/2 = □/6",
   "modele": "{si(n2==n5,n3,n1)}/{si(n2==n5,n4,n2)}, c’est {qt(si(n2==n5,n3*n5/n4,n1*n5/n2),n5)}.",
   "sansNombres": "J’écris tout avec le même dénominateur.",
   "large": true
  }
 ],
 "A6-3": [
  {
   "outil": "droite-sauts",
   "exemple": "60 − 8 = □",
   "modele": "− {n2}, c’est − {sup(n2,10)}, puis + {sup(n2,10)-n2}.",
   "sansNombres": "J’enlève la dizaine ronde, puis je rajoute ce que j’ai enlevé en trop.",
   "large": true
  }
 ],
 "A3-3": [
  {
   "outil": "tableau-rang",
   "exemple": "3 111 + 40 = □",
   "modele": "{n1}, c’est {pl(nd(n1),'dizaine','dizaines')} et {pl(u(n1),'unité','unités')}. {si(plus,'J’ajoute','J’enlève')} {si(n2%100, pl(nd(n2),'dizaine','dizaines'), pl(nc(n2),'centaine','centaines'))}.",
   "sansNombres": "Je compte en dizaines.",
   "large": true
  }
 ],
 "A7-3": [
  {
   "outil": "droite-sauts",
   "exemple": "266 − 71 = □",
   "modele": "J’enlève {diz(n2)}, puis {u(n2)}.",
   "sansNombres": "J’enlève les dizaines, puis les unités.",
   "large": true
  }
 ],
 "A4-4": [
  {
   "outil": "droite-sauts",
   "exemple": "605 + 61 = □",
   "modele": "J’ajoute {diz(n2)}, puis {u(n2)}.",
   "sansNombres": "J’ajoute les dizaines, puis les unités.",
   "large": true
  }
 ],
 "A8-2": [
  {
   "outil": "droite-sauts",
   "exemple": "802 − 799 = □",
   "modele": "De {n2}, j’avance jusqu’à {sup(n2,100)}, puis jusqu’à {n1}.",
   "sansNombres": "J’avance du petit nombre jusqu’à la centaine, puis jusqu’au grand.",
   "large": true
  },
  {
   "outil": "tableau-rang",
   "exemple": "3 000 − 2 993 = □",
   "modele": "De {n2}, j’avance jusqu’à {n1}.",
   "sansNombres": "J’avance du petit nombre jusqu’au grand.",
   "large": true
  }
 ],
 "A2-4": [
  {
   "outil": "tableau-rang",
   "exemple": "860 + □ = 900",
   "modele": "{n1}, c’est {pl(nd(n1),'dizaine','dizaines')} ; {n2}, c’est {pl(nd(n2),'dizaine','dizaines')}.",
   "sansNombres": "Je compte en dizaines.",
   "large": true
  },
  {
   "outil": "droite-sauts",
   "exemple": "□ + 350 = 1 000",
   "modele": "De {n1}, j’avance jusqu’à {sup(n1,100)}, puis jusqu’à {n2}.",
   "sansNombres": "J’avance jusqu’à la centaine, puis jusqu’au bout.",
   "large": true
  }
 ],
 "A2-5": [
  {
   "outil": "droite-sauts",
   "exemple": "706 + □ = 800",
   "modele": "De {n1}, j’avance jusqu’à {sup(n1,10)}, puis jusqu’à {n2}.",
   "sansNombres": "J’avance jusqu’à la dizaine, puis jusqu’au bout.",
   "large": true
  }
 ],
 "M2-2": [
  {
   "outil": "tableau-fleches",
   "exemple": "760 × 10 = □",
   "modele": "× 10 : chaque chiffre monte d’un rang.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M7-1": [
  {
   "outil": "dix-fois",
   "exemple": "16 × 5 = □",
   "modele": "{autre(5,n1,n2)} × 5, c’est la moitié de {autre(5,n1,n2)} × 10.",
   "sansNombres": "× 5, c’est la moitié de × 10.",
   "large": true
  }
 ],
 "M3-2": [
  {
   "outil": "tableau-fleches",
   "exemple": "2 × 500 = □",
   "modele": "{grand(n1,n2)}, c’est {nc(grand(n1,n2))} centaines : {petit(n1,n2)} × {nc(grand(n1,n2))} centaines.",
   "sansNombres": "Je compte en centaines.",
   "large": true
  }
 ],
 "M7-2": [
  {
   "outil": "dix-fois",
   "exemple": "126 × 5 = □",
   "modele": "{autre(5,n1,n2)} × 5, c’est la moitié de {autre(5,n1,n2)} × 10.",
   "sansNombres": "× 5, c’est la moitié de × 10.",
   "large": true
  }
 ],
 "M8-3": [
  {
   "outil": "rectangle",
   "exemple": "12 × 15 = □",
   "modele": "{n1} × {n2}, c’est {diz(n1)} × {n2} + {u(n1)} × {n2}.",
   "sansNombres": "Je coupe en 10 et le reste.",
   "large": true
  }
 ],
 "M10-1": [
  {
   "outil": "facteurs",
   "exemple": "2 × 24 × 5 = □",
   "modele": "Je regroupe 2 × 5 = 10.",
   "sansNombres": null,
   "large": true
  },
  {
   "outil": "parentheses",
   "exemple": "26 × 20 = □",
   "modele": "{n1} × {n2}, c’est {n1} × {n2/10}, puis × 10.",
   "sansNombres": "Je multiplie sans le 0, puis × 10.",
   "large": true
  }
 ],
 "M11-1": [
  {
   "outil": "paquets",
   "exemple": "11 = □ × 3 + □",
   "modele": "Le plus de paquets de {n2} possible ; le reste est plus petit que {n2}.",
   "sansNombres": "Le plus de paquets possible ; le reste est plus petit qu’un paquet.",
   "large": true
  }
 ],
 "M12-1": [
  {
   "outil": "decimaux-en-ligne",
   "exemple": "90 ÷ 3 = □",
   "modele": "{n1}, c’est {nd(n1)} dizaines : {nd(n1)} dizaines ÷ {n2}.",
   "sansNombres": "Je compte en dizaines.",
   "large": true
  }
 ],
 "M11-2": [
  {
   "outil": "paquets",
   "exemple": "20 = □ × 6 + □",
   "modele": "Le plus de paquets de {n2} possible ; le reste est plus petit que {n2}.",
   "sansNombres": "Le plus de paquets possible ; le reste est plus petit qu’un paquet.",
   "large": true
  }
 ],
 "D1-1": [
  {
   "outil": "carre",
   "exemple": "3 + 8/10 = □",
   "modele": "{n2}/10, ce sont {n2} bandes du carré.",
   "sansNombres": "Les dixièmes, ce sont les bandes du carré.",
   "large": true
  },
  {
   "outil": "numeration",
   "exemple": "6 + 8/10 = □",
   "modele": "{n2}/10, ce sont {qt(n2,10)} : le {n2} va au rang des dixièmes.",
   "sansNombres": "Les dixièmes vont au rang des dixièmes.",
   "large": true
  }
 ],
 "D2-1": [
  {
   "outil": "tableau-fleches",
   "exemple": "9,6 × 10 = □",
   "modele": "× 10 : chaque chiffre monte d’un rang.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D3-1": [
  {
   "outil": "tableau-fleches",
   "exemple": "77 ÷ 10 = □",
   "modele": "÷ 10 : chaque chiffre descend d’un rang.",
   "sansNombres": null,
   "large": true
  }
 ],
 "F1-1": [
  {
   "outil": "bandes-droite",
   "exemple": "1/10 = □",
   "modele": "{n1}/10, c’est {qt(n1,10)}.",
   "sansNombres": "Je lis la fraction en dixièmes.",
   "large": true
  }
 ],
 "F1-4": [
  {
   "outil": "carre",
   "exemple": "1/100 = □",
   "modele": "{n1}/100, c’est {pl(n1,'petit carré','petits carrés')}.",
   "sansNombres": "Les centièmes, ce sont les petits carrés.",
   "large": true
  }
 ],
 "D1-2": [
  {
   "outil": "carre",
   "exemple": "5/10 + 5/100 = □",
   "modele": "{pl(n1,'bande','bandes')} et {pl(n3,'petit carré','petits carrés')}.",
   "sansNombres": "Des bandes et des petits carrés.",
   "large": true
  },
  {
   "outil": "numeration",
   "exemple": "9 + 51/100 = □",
   "modele": "{n2}/100, ce sont {qt(n2,100)} : {qt(floor(n2/10),10)} et {qt(n2%10,100)}.",
   "sansNombres": "Je range les dixièmes et les centièmes.",
   "large": true
  }
 ],
 "D4-1": [
  {
   "outil": "numeration",
   "exemple": "5,03 + 1 = □",
   "modele": "+ {n2} : seul le chiffre des {rangNom(n2)} change.",
   "sansNombres": "Un seul chiffre change.",
   "large": true
  }
 ],
 "F2-1": [
  {
   "outil": "barre-droite",
   "exemple": "2/4 + 1/2 = □",
   "modele": "2 quarts, c’est 1 demi.",
   "sansNombres": null,
   "large": true
  }
 ],
 "F5-1": [
  {
   "outil": "barre-droite",
   "exemple": "3/2 = □ + □/2",
   "modele": "{n2} {fp(n2)} font une unité.",
   "sansNombres": "Les parts qui font une unité.",
   "large": true
  }
 ],
 "F6-2": [
  {
   "outil": "fois-fraction",
   "exemple": "5/2 = □/6",
   "modele": "De {n2} à {n3}, c’est × {n3/n2} : le numérateur aussi.",
   "sansNombres": "Je multiplie ou je divise le numérateur et le dénominateur par le même nombre.",
   "large": true
  },
  {
   "outil": "barre-droite",
   "exemple": "1/4 = 2/□",
   "modele": "{n3/n1} fois plus de parts, {n3/n1} fois plus petites.",
   "sansNombres": "Plus de parts, plus petites.",
   "large": true
  }
 ],
 "F5-2": [
  {
   "outil": "barre-droite",
   "exemple": "1 + 1/6 = □/6",
   "modele": "{n1}, c’est {qt(n1*n3,n3)}.",
   "sansNombres": "1, c’est toutes les parts.",
   "large": true
  }
 ],
 "F3-1": [
  {
   "outil": "tout-parts",
   "exemple": "1/4 de 16 billes, c’est □ billes.",
   "modele": "{n1}/{n2} de {n3} : je partage {n3} en {n2}.",
   "sansNombres": "Je partage en parts égales.",
   "large": true
  }
 ],
 "F3-2": [
  {
   "outil": "tout-parts",
   "exemple": "1/3 de 9 billes, c’est □ billes.",
   "modele": "{n1}/{n2} de {n3} : je partage {n3} en {n2}.",
   "sansNombres": "Je partage en parts égales.",
   "large": true
  }
 ],
 "F8-3": [
  {
   "outil": "barre-droite",
   "exemple": "3 − 1/4 = □/4",
   "modele": "{n1}, c’est {qt(n1*n3,n3)}.",
   "sansNombres": "J’écris l’entier avec les mêmes parts.",
   "large": false
  }
 ],
 "F9-2": [
  {
   "outil": "barre-droite",
   "exemple": "2/3 + 5/9 = □/9",
   "modele": "{si(n2==n5,n3,n1)}/{si(n2==n5,n4,n2)}, c’est {qt(si(n2==n5,n3*n5/n4,n1*n5/n2),n5)}.",
   "sansNombres": "J’écris tout avec le même dénominateur.",
   "large": true
  },
  {
   "outil": "fois-fraction",
   "exemple": "8/3 + 5/9 = □/9",
   "modele": "De {n2} à {n4}, c’est × {n4/n2} : le numérateur aussi.",
   "sansNombres": "Je multiplie ou je divise le numérateur et le dénominateur par le même nombre.",
   "large": true
  }
 ],
 "C1-1": [
  {
   "outil": "parentheses",
   "exemple": "7 × (11 − 9) = □",
   "modele": "Je calcule d’abord la parenthèse : {par}.",
   "sansNombres": "Je calcule d’abord la parenthèse.",
   "large": true
  }
 ],
 "C3-1": [
  {
   "outil": "deux-barres",
   "exemple": "916 = 700 + □",
   "modele": "Le tout, c’est {n1} ; une part, c’est {n2}.",
   "sansNombres": "Je cherche la part qui manque.",
   "large": true
  }
 ],
 "C3-2": [
  {
   "outil": "deux-barres",
   "exemple": "179 − 47 = □ − 44",
   "modele": "Même écart sur la droite.",
   "sansNombres": null,
   "large": true
  }
 ],
 "A5-4": [
  {
   "outil": "droite-sauts",
   "exemple": "13 + 59 = □",
   "modele": "+ {n2}, c’est + {sup(n2,10)}, puis − {sup(n2,10)-n2}.",
   "sansNombres": "J’arrondis à la dizaine, puis j’enlève ce que j’ai ajouté en trop.",
   "large": true
  }
 ],
 "A6-4": [
  {
   "outil": "droite-sauts",
   "exemple": "93 − 48 = □",
   "modele": "− {n2}, c’est − {sup(n2,10)}, puis + {sup(n2,10)-n2}.",
   "sansNombres": "J’enlève la dizaine ronde, puis je rajoute ce que j’ai enlevé en trop.",
   "large": true
  }
 ],
 "A3-4": [
  {
   "outil": "tableau-rang",
   "exemple": "22 504 + 40 = □",
   "modele": "{si(plus,'J’ajoute','J’enlève')} {pl(nd(n2),'dizaine','dizaines')} : seul le chiffre des dizaines change.",
   "sansNombres": "Seul le chiffre des dizaines change.",
   "large": true
  }
 ],
 "A9-1": [
  {
   "outil": "termes",
   "exemple": "12 + 17 + 88 = □",
   "modele": "Je regroupe ceux qui font une dizaine ronde.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M3-3": [
  {
   "outil": "tableau-fleches",
   "exemple": "30 × 60 = □",
   "modele": "{n1} × {n2}, c’est {n1/10} × {n2/10}, puis × 10, puis × 10.",
   "sansNombres": "Je multiplie sans les 0, puis je remets les 0.",
   "large": true
  }
 ],
 "M7-3": [
  {
   "outil": "dix-fois",
   "exemple": "24 × 50 = □",
   "modele": "{autre(50,n1,n2)} × 50, c’est la moitié de {autre(50,n1,n2)} × 100.",
   "sansNombres": "× 50, c’est la moitié de × 100.",
   "large": true
  }
 ],
 "M10-2": [
  {
   "outil": "facteurs",
   "exemple": "25 × 22 × 4 = □",
   "modele": "Je regroupe 4 × 25 = 100.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D9-1": [
  {
   "outil": "dix-fois",
   "exemple": "48,4 × 5 = □",
   "modele": "× 5, c’est la moitié de × 10.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D9-2": [
  {
   "outil": "dix-fois",
   "exemple": "19,2 × 50 = □",
   "modele": "× 50, c’est la moitié de × 100.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M13-1": [
  {
   "outil": "barres-fois",
   "exemple": "64 ÷ 4 = □",
   "modele": "÷ 4, c’est la moitié de la moitié.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M13-2": [
  {
   "outil": "barres-fois",
   "exemple": "128 ÷ 8 = □",
   "modele": "÷ 8 : je coupe trois fois en deux.",
   "sansNombres": null,
   "large": true
  }
 ],
 "M12-2": [
  {
   "outil": "partage",
   "exemple": "39 ÷ 3 = □",
   "modele": "{n1}, c’est {bloc(n1,n2)} + {n1-bloc(n1,n2)} : je partage chaque morceau.",
   "sansNombres": "Je coupe en morceaux faciles : je partage chaque morceau.",
   "large": true
  }
 ],
 "M13-3": [
  {
   "outil": "barres-fois",
   "exemple": "150 ÷ 4 = □",
   "modele": "÷ 4, c’est la moitié de la moitié.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D2-2": [
  {
   "outil": "tableau-fleches",
   "exemple": "2,726 × 10 = □",
   "modele": "× 10 : chaque chiffre monte d’un rang.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D3-2": [
  {
   "outil": "tableau-fleches",
   "exemple": "493,46 ÷ 10 = □",
   "modele": "÷ 10 : chaque chiffre descend d’un rang.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D1-3": [
  {
   "outil": "numeration",
   "exemple": "4/10 + 8/1 000 = □",
   "modele": "Chaque chiffre va à son rang : {qt(n1,n2)}, {qt(n3,n4)}.",
   "sansNombres": "Chaque chiffre va à son rang.",
   "large": true
  }
 ],
 "D2-3": [
  {
   "outil": "tableau-fleches",
   "exemple": "9,6 × 100 = □",
   "modele": "× 100 : chaque chiffre monte de deux rangs.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D3-3": [
  {
   "outil": "tableau-fleches",
   "exemple": "0,46 ÷ 10 = □",
   "modele": "÷ 10 : chaque chiffre descend d’un rang ; le 0 des unités s’écrit.",
   "sansNombres": null,
   "large": true
  }
 ],
 "F1-2": [
  {
   "outil": "bandes-droite",
   "exemple": "3/4 = □",
   "modele": "{n1}/{n2}, c’est {qt(n1,n2)}.",
   "sansNombres": "Je lis la fraction sur la droite des fractions.",
   "large": true
  },
  {
   "outil": "numeration",
   "exemple": "1/1 000 = □",
   "modele": "{n1}/{n2}, c’est {qt(n1,n2)}.",
   "sansNombres": "Je lis la fraction en millièmes.",
   "large": true
  },
  {
   "outil": "barre-droite",
   "exemple": "0,25 = □/4",
   "modele": "Je lis {n1} sur la droite des décimaux, puis sur celle des fractions.",
   "sansNombres": "Je passe d’une droite à l’autre.",
   "large": true
  },
  {
   "outil": "carre",
   "exemple": "1/4 = □/100",
   "modele": "{si(n3==100&&n1<n2, fmt(n1)+'/'+fmt(n2)+' du grand carré : je compte les petits carrés.', 'Je compte les bandes et les petits carrés.')}",
   "sansNombres": "Je compte les petits carrés.",
   "large": true
  }
 ],
 "D6-1": [
  {
   "outil": "carre-op",
   "exemple": "1,3 + 2,3 = □",
   "modele": "J’ajoute les unités, puis les dixièmes.",
   "large": true
  },
  {
   "outil": "numeration",
   "exemple": "8 + 7,8 = □",
   "modele": "J’ajoute les unités, puis les dixièmes.",
   "large": true
  }
 ],
 "D4-2": [
  {
   "outil": "numeration",
   "exemple": "4,606 + 1 = □",
   "modele": "+ {n2} : seul le chiffre des {rangNom(n2)} change.",
   "sansNombres": "Un seul chiffre change.",
   "large": true
  }
 ],
 "D5-1": [
  {
   "outil": "carre-op",
   "exemple": "0,3 + □ = 1",
   "modele": "1, c’est 10 dixièmes.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D6-2": [
  {
   "outil": "carre-op",
   "exemple": "1,4 + 3,8 = □",
   "modele": "10 dixièmes font 1 unité.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D4-3": [
  {
   "outil": "numeration",
   "exemple": "4,3 + 0,8 = □",
   "modele": "{qt(dx(n1),10)} + {qt(dx(n2),10)} = {qt(dx(n1)+dx(n2),10)} : 1 unité et {qt(dx(n1)+dx(n2)-10,10)}.",
   "sansNombres": "10 dixièmes font 1 unité.",
   "large": true
  }
 ],
 "D7-1": [
  {
   "outil": "carre-op",
   "exemple": "2,7 − 2,5 = □",
   "modele": "J’enlève les unités, puis les dixièmes.",
   "large": true
  }
 ],
 "D8-1": [
  {
   "outil": "barres",
   "exemple": "moitié de 3 = □",
   "modele": "{n1}, c’est {n1-1} + 1 ; la moitié de 1, c’est 0,5.",
   "sansNombres": "Je coupe : un nombre pair + 1 ; la moitié de 1, c’est 0,5.",
   "large": true
  }
 ],
 "D8-2": [
  {
   "outil": "decimaux-en-ligne",
   "exemple": "double de 0,4 = □",
   "modele": "{n1}, c’est {dec(n1)} : le double de {dec(n1)}.",
   "sansNombres": "Je compte en dixièmes.",
   "large": true
  }
 ],
 "D8-3": [
  {
   "outil": "decimaux-en-ligne",
   "exemple": "moitié de 4,4 = □",
   "modele": "{n1}, c’est {dec(n1)} : la moitié de {dec(n1)}.",
   "sansNombres": "Je compte en dixièmes.",
   "large": true
  }
 ],
 "D8-4": [
  {
   "outil": "decimaux-en-ligne",
   "exemple": "2 × 1,11 = □",
   "modele": "{decim(n1,n2)}, c’est {dec(decim(n1,n2))} : le double de {dec(decim(n1,n2))}.",
   "sansNombres": "Je compte en centièmes.",
   "large": true
  }
 ],
 "D8-5": [
  {
   "outil": "decimaux-en-ligne",
   "exemple": "4,02 ÷ 2 = □",
   "modele": "{n1}, c’est {dec(n1)} : la moitié de {dec(n1)}.",
   "sansNombres": "Je compte en centièmes.",
   "large": true
  }
 ],
 "F2-2": [
  {
   "outil": "barre-droite",
   "exemple": "3/4 + 1/4 = □",
   "modele": "{n2} {fp(n2)} font une unité.",
   "sansNombres": "Toutes les parts font une unité.",
   "large": false
  }
 ],
 "F6-3": [
  {
   "outil": "fois-fraction",
   "exemple": "18/21 = □/7",
   "modele": "De {n2} à {n3}, c’est ÷ {n2/n3} : le numérateur aussi.",
   "sansNombres": "Je multiplie ou je divise le numérateur et le dénominateur par le même nombre.",
   "large": true
  }
 ],
 "F6-4": [
  {
   "outil": "fois-fraction",
   "exemple": "5/7 = 15/□",
   "modele": "De {n1} à {n3}, c’est × {n3/n1} : le dénominateur aussi.",
   "sansNombres": "Ce que je fais au numérateur, je le fais au dénominateur.",
   "large": true
  }
 ],
 "F9-3": [
  {
   "outil": "fois-fraction",
   "exemple": "7/3 − 11/21 = □/21",
   "modele": "De {n2} à {n4}, c’est × {n4/n2} : le numérateur aussi.",
   "sansNombres": "Je multiplie ou je divise le numérateur et le dénominateur par le même nombre.",
   "large": true
  },
  {
   "outil": "barre-droite",
   "exemple": "1/4 + 3/8 + 1/2 = □/8",
   "modele": "J’écris tout en huitièmes.",
   "large": true
  },
  {
   "outil": "fois-fractions",
   "exemple": "1/24 + 1/3 + 1/6 = □/24",
   "modele": "J’écris tout en {nl}es.",
   "sansNombres": "J’écris tout avec le même dénominateur.",
   "large": true
  }
 ],
 "F3-3": [
  {
   "outil": "tout-parts",
   "exemple": "1/4 de 7 m, c’est □ m.",
   "modele": "{n1}/{n2} de {n3} m : je partage {n3} m en {n2}.",
   "sansNombres": "Je partage en parts égales.",
   "large": true
  }
 ],
 "F4-1": [
  {
   "outil": "tout-parts",
   "exemple": "3/4 de 8 billes, c’est □ billes.",
   "modele": "Je cherche 1/{n2} de {n3}, puis j’en prends {n1}.",
   "sansNombres": "Je cherche une part, puis j’en prends plusieurs.",
   "large": true
  }
 ],
 "F11-1": [
  {
   "outil": "barre-droite",
   "exemple": "4 × 3/5 = □/5",
   "modele": "{n1} fois {qt(n2,n3)} : je multiplie les {fp(n3)}.",
   "sansNombres": "Je multiplie le nombre de parts.",
   "large": true
  }
 ],
 "F4-2": [
  {
   "outil": "tout-parts",
   "exemple": "3/5 de 8 €, c’est □ €.",
   "modele": "Je cherche 1/{n2} de {n3} €, puis j’en prends {n1}.",
   "sansNombres": "Je cherche une part, puis j’en prends plusieurs.",
   "large": true
  }
 ],
 "C1-2": [
  {
   "outil": "parentheses",
   "exemple": "(10 − 8) × (12 − 9) = □",
   "modele": "Je calcule d’abord les deux parenthèses.",
   "large": true
  }
 ],
 "C3-3": [
  {
   "outil": "deux-barres",
   "exemple": "234 − 88 = □ − 90",
   "modele": "Les deux nombres {si(n3>n2,'augmentent','diminuent')} de {abs(n3-n2)} : l’écart ne change pas.",
   "sansNombres": "Les deux nombres bougent pareil : l’écart ne change pas.",
   "large": true
  }
 ],
 "C1-3": [
  {
   "outil": "parentheses",
   "exemple": "30 − (4 × (12 − 7)) = □",
   "modele": "Je commence par la parenthèse du milieu : {par}.",
   "sansNombres": "Je commence par la parenthèse du milieu.",
   "large": true
  }
 ],
 "C4-1": [
  {
   "outil": "chaine",
   "exemple": "(2 × □) − 8 = 4",
   "modele": "Je remonte le calcul : je fais l’inverse de chaque opération.",
   "sansNombres": null,
   "large": true
  }
 ],
 "C4-2": [
  {
   "outil": "chaine",
   "exemple": "2 + (4 × □) = 8",
   "modele": "Je remonte le calcul : je fais l’inverse de chaque opération.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D5-2": [
  {
   "outil": "carre-op",
   "exemple": "0,55 + □ = 1",
   "modele": "1, c’est 100 centièmes.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D6-3": [
  {
   "outil": "carre-op",
   "exemple": "5,3 + 1,33 = □",
   "modele": "{court(n1,n2)}, c’est {f2(court(n1,n2))} : {qt(cts(court(n1,n2)),100)}.",
   "sansNombres": "J’écris les deux nombres avec deux chiffres après la virgule.",
   "large": true
  }
 ],
 "A9-2": [
  {
   "outil": "termes",
   "exemple": "2,5 + 0,6 + 0,5 = □",
   "modele": "Je regroupe ceux qui font une unité.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D7-2": [
  {
   "outil": "carre-op",
   "exemple": "4,1 − 0,7 = □",
   "modele": "J’échange 1 unité contre 10 dixièmes.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D7-3": [
  {
   "outil": "carre-op",
   "exemple": "5,98 − 1,7 = □",
   "modele": "{court(n1,n2)}, c’est {f2(court(n1,n2))} : {qt(cts(court(n1,n2)),100)}.",
   "sansNombres": "J’écris les deux nombres avec deux chiffres après la virgule.",
   "large": true
  }
 ],
 "D2-4": [
  {
   "outil": "tableau-fleches",
   "exemple": "2,49 × □ = 24,9",
   "modele": "Chaque chiffre est monté d’un rang : c’est × 10.",
   "sansNombres": null,
   "large": false
  }
 ],
 "D10-1": [
  {
   "outil": "tableau-fleches",
   "exemple": "88 × 0,1 = □",
   "modele": "× 0,1, c’est ÷ 10.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D10-2": [
  {
   "outil": "tableau-fleches",
   "exemple": "0,01 × 0,1 = □",
   "modele": "× 0,1, c’est ÷ 10.",
   "sansNombres": null,
   "large": false
  }
 ],
 "D11-1": [
  {
   "outil": "decimaux-en-ligne",
   "exemple": "0,3 × 7 = □",
   "modele": "{decim(n1,n2)}, c’est {dec(decim(n1,n2))} : {entier(n1,n2)} × {dec(decim(n1,n2))}.",
   "sansNombres": "Je compte en dixièmes.",
   "large": true
  }
 ],
 "D14-1": [
  {
   "outil": "decimaux-en-ligne",
   "exemple": "2,6 ÷ 2 = □",
   "modele": "{n1}, c’est {dec(n1)} : {dec(n1)} ÷ {n2}.",
   "sansNombres": "Je compte en dixièmes.",
   "large": true
  }
 ],
 "D16-1": [
  {
   "outil": "arrondis",
   "exemple": "6,9 × 1,7 est proche de □",
   "modele": "J’arrondis : {n1} ≈ {arrondi(n1)} et {n2} ≈ {arrondi(n2)}.",
   "sansNombres": "J’arrondis chaque nombre à l’unité.",
   "large": false
  }
 ],
 "D14-3": [
  {
   "outil": "carre-op",
   "exemple": "2,3 + 3,27 = □",
   "modele": "{court(n1,n2)}, c’est {f2(court(n1,n2))}.",
   "sansNombres": "J’écris les deux nombres avec deux chiffres après la virgule.",
   "large": true
  },
  {
   "outil": "tableau-fleches",
   "exemple": "3,62 × 10 = □",
   "modele": "× 10 : chaque chiffre monte d’un rang.",
   "sansNombres": null,
   "large": true
  },
  {
   "outil": "tableau-rang",
   "exemple": "8 × 3,7 = □",
   "modele": "{decim(n1,n2)}, c’est {dec(decim(n1,n2))} : {entier(n1,n2)} × {dec(decim(n1,n2))}.",
   "sansNombres": "Je compte en dixièmes.",
   "large": true
  }
 ],
 "M9-1": [
  {
   "outil": "rectangle",
   "exemple": "109 × 9 = □",
   "modele": "{autre(9,n1,n2)} × 9, c’est {autre(9,n1,n2)} × 10 − {autre(9,n1,n2)}.",
   "sansNombres": "× 9, c’est × 10 moins une fois.",
   "large": true
  }
 ],
 "M10-3": [
  {
   "outil": "facteurs",
   "exemple": "12 × 25 = □",
   "modele": "4 × 25 = 100 ; {autre(25,n1,n2)}, c’est {autre(25,n1,n2)/4} × 4.",
   "sansNombres": "4 × 25 = 100 : je cherche des paquets de 4.",
   "large": true
  }
 ],
 "M12-3": [
  {
   "outil": "partage",
   "exemple": "295 ÷ 5 = □",
   "modele": "{n1}, c’est {bloc(n1,n2)} + {n1-bloc(n1,n2)} : je partage chaque morceau.",
   "sansNombres": "Je coupe en morceaux faciles : je partage chaque morceau.",
   "large": true
  }
 ],
 "M9-2": [
  {
   "outil": "rectangle",
   "exemple": "16 × 99 = □",
   "modele": "{autre(99,n1,n2)} × 99, c’est {autre(99,n1,n2)} × 100 − {autre(99,n1,n2)}.",
   "sansNombres": "× 99, c’est × 100 moins une fois.",
   "large": true
  }
 ],
 "M11-3": [
  {
   "outil": "paquets",
   "exemple": "51 = □ × 24 + □",
   "modele": "Le plus de paquets de {n2} possible ; le reste est plus petit que {n2}.",
   "sansNombres": "Le plus de paquets possible ; le reste est plus petit qu’un paquet.",
   "large": true
  }
 ],
 "F1-3": [
  {
   "outil": "fois-fraction",
   "exemple": "2/5 = □",
   "modele": "{n1}/{n2}, c’est {n1*p10(n2)/n2}/{p10(n2)}.",
   "sansNombres": "J’écris la fraction en dixièmes ou en centièmes.",
   "large": true
  }
 ],
 "F11-2": [
  {
   "outil": "tout-parts",
   "exemple": "4 × 27/4 = □",
   "modele": "{n1} fois un {fs(n3)} de {n2}, c’est {n2} entier.",
   "sansNombres": "Une fraction, c’est une division.",
   "large": true
  }
 ],
 "F11-3": [
  {
   "outil": "tout-parts",
   "exemple": "2/3 × 21 = □",
   "modele": "Je cherche 1/{n2} de {n3}, puis × {n1}.",
   "sansNombres": "Je cherche une part, puis j’en prends plusieurs.",
   "large": true
  }
 ],
 "F11-4": [
  {
   "outil": "t3-pile",
   "exemple": "7/9 de □ = 14",
   "modele": "Je cherche d’abord 1 part : {n3} ÷ {n1}.",
   "sansNombres": "Je cherche d’abord 1 part.",
   "large": true
  }
 ],
 "F10-1": [
  {
   "outil": "mur-fractions",
   "exemple": "1/2 + 1/3 = □/6",
   "modele": "Dans le mur : {n1}/{n2} = {n1*nl/n2}/{nl} et {n3}/{n4} = {n3*nl/n4}/{nl}.",
   "sansNombres": "Dans le mur, je cherche les mêmes parts.",
   "large": true
  },
  {
   "outil": "fois-fractions",
   "exemple": "1/3 + 3/5 = □/15",
   "modele": "Tout en {fp(nl)} : × {nl/n2} pour {n1}/{n2}, × {nl/n4} pour {n3}/{n4}.",
   "sansNombres": "J’écris tout avec le même dénominateur.",
   "large": true
  }
 ],
 "P1-1": [
  {
   "outil": "carre",
   "exemple": "10 % = □",
   "modele": "{n1} %, c’est {n1} sur 100.",
   "sansNombres": "Un pourcentage, c’est sur 100.",
   "large": true
  }
 ],
 "P1-4": [
  {
   "outil": "carre",
   "exemple": "50 % = 1/□",
   "modele": "{n1} %, c’est {pcNom(n1)} du carré.",
   "sansNombres": "Je regarde quelle part du carré.",
   "large": true
  }
 ],
 "P2-1": [
  {
   "outil": "tout-parts",
   "exemple": "50 % de 12 = □",
   "modele": "{n1} %, c’est {pcNom(n1)}.",
   "sansNombres": "Je cherche quelle part c’est.",
   "large": true
  }
 ],
 "R1-1": [
  {
   "outil": "droite-relatifs",
   "exemple": "7 − 8 = □",
   "modele": "De {n1}, je recule de {n2} : je passe sous zéro.",
   "sansNombres": "Je recule : je passe sous zéro.",
   "large": false
  }
 ],
 "R2-1": [
  {
   "outil": "jetons-relatifs",
   "exemple": "−12 + 7 = □",
   "modele": "Un + et un − font 0 : je les enlève par paires.",
   "sansNombres": null,
   "large": true
  }
 ],
 "R3-1": [
  {
   "outil": "jetons-relatifs",
   "exemple": "1 − (−4) = □",
   "modele": "− ({n2}), c’est + {abs(n2)}.",
   "sansNombres": "Enlever un négatif, c’est ajouter.",
   "large": false
  }
 ],
 "R2-2": [
  {
   "outil": "droite-relatifs",
   "exemple": "3,5 + (−1,5) = □",
   "modele": "+ ({n2}), c’est reculer de {abs(n2)}.",
   "sansNombres": "Ajouter un négatif, c’est reculer.",
   "large": false
  }
 ],
 "R4-1": [
  {
   "outil": "relatifs-ranges",
   "exemple": "3 − 9 + 8 = □",
   "modele": "Je range les + ensemble, et les − ensemble.",
   "large": true
  }
 ],
 "R4-2": [
  {
   "outil": "droite-relatifs",
   "exemple": "−2 + □ = 4",
   "modele": "De {n1}, j’avance jusqu’à 0, puis jusqu’à {n2}.",
   "sansNombres": "J’avance jusqu’à 0, puis jusqu’au bout.",
   "large": false
  }
 ],
 "C2-1": [
  {
   "outil": "parentheses",
   "exemple": "16 − 5 + 2 = □",
   "modele": "Que des + et des − : je calcule de gauche à droite.",
   "large": true
  }
 ],
 "C2-2": [
  {
   "outil": "parentheses",
   "exemple": "2 + 3 × 5 = □",
   "modele": "Le × passe avant le + : d’abord le produit.",
   "sansNombres": null,
   "large": true
  }
 ],
 "C2-3": [
  {
   "outil": "parentheses",
   "exemple": "3 + 32 ÷ 8 = □",
   "modele": "Le ÷ passe avant le + : d’abord la division.",
   "sansNombres": null,
   "large": true
  }
 ],
 "C2-4": [
  {
   "outil": "parentheses",
   "exemple": "3 × (9 + 2) = □",
   "modele": "D’abord la parenthèse, puis le ×.",
   "large": true
  }
 ],
 "C5-1": [
  {
   "outil": "facteur-commun",
   "exemple": "8 × 3 + 2 × 3 = □",
   "modele": "Le même nombre est dans les deux produits : je le mets en facteur.",
   "sansNombres": null,
   "large": true
  }
 ],
 "X1-1": [
  {
   "outil": "carre-quadrille",
   "exemple": "6² = □",
   "modele": "{n1}², c’est {n1} × {n1}.",
   "sansNombres": "Le carré, c’est le nombre fois lui-même.",
   "large": true
  }
 ],
 "X1-2": [
  {
   "outil": "carre-quadrille",
   "exemple": "12² = □",
   "modele": "{n1}², c’est {n1} × {n1}.",
   "sansNombres": "Le carré, c’est le nombre fois lui-même.",
   "large": true
  }
 ],
 "X1-3": [
  {
   "outil": "cube",
   "exemple": "4³ = □",
   "modele": "{n1}{exp(n2)}, c’est {rep(n1,n2)}.",
   "sansNombres": "Le cube, c’est trois facteurs pareils.",
   "large": true
  },
  {
   "outil": "parentheses",
   "exemple": "6 × 2² = □",
   "modele": "La puissance d’abord, puis le ×.",
   "sansNombres": null,
   "large": false
  }
 ],
 "M4-9": [
  {
   "outil": "table-produits",
   "exemple": "15 = □ × □",
   "modele": "Je cherche {n1} dans les tables.",
   "sansNombres": "Je cherche le nombre dans les tables.",
   "large": true
  }
 ],
 "D11-2": [
  {
   "outil": "decimaux-en-ligne",
   "exemple": "200 × 0,3 = □",
   "modele": "{decim(n1,n2)}, c’est {dec(decim(n1,n2))} : {entier(n1,n2)} × {dec(decim(n1,n2))}.",
   "sansNombres": "Je compte en dixièmes.",
   "large": true
  }
 ],
 "D13-1": [
  {
   "outil": "fois-part",
   "exemple": "17 × 0,5 = □",
   "modele": "× 0,5, c’est la moitié.",
   "sansNombres": null,
   "large": true
  }
 ],
 "D15-2": [
  {
   "outil": "sauts-comptes",
   "exemple": "1,4 ÷ 0,7 = □",
   "modele": "Je compte les sauts de {n2} jusqu’à {n1}.",
   "sansNombres": "Je compte les sauts.",
   "large": true
  }
 ],
 "D14-2": [
  {
   "outil": "carre-op",
   "exemple": "2,42 + 2,5 = □",
   "modele": "{court(n1,n2)}, c’est {f2(court(n1,n2))}.",
   "sansNombres": "J’écris les deux nombres avec deux chiffres après la virgule.",
   "large": true
  },
  {
   "outil": "sauts-comptes",
   "exemple": "2,2 ÷ 0,2 = □",
   "modele": "Je compte les sauts de {n2} jusqu’à {n1}.",
   "sansNombres": "Je compte les sauts.",
   "large": true
  },
  {
   "outil": "decimaux-en-ligne",
   "exemple": "6,4 ÷ 4 = □",
   "modele": "{n1}, c’est {dec(n1)} : {dec(n1)} ÷ {n2}.",
   "sansNombres": "Je compte en dixièmes.",
   "large": true
  }
 ],
 "F10-2": [
  {
   "outil": "fois-fractions",
   "exemple": "1/3 + 6/7 = □/21",
   "modele": "Tout en {nl}es : × {nl/n2} pour {n1}/{n2}, × {nl/n4} pour {n3}/{n4}.",
   "sansNombres": "J’écris tout avec le même dénominateur.",
   "large": true
  }
 ],
 "P1-2": [
  {
   "outil": "trois-droites",
   "exemple": "0,75 = □/4",
   "modele": "Je compte combien de 1/{n2} il y a dans {n1}.",
   "sansNombres": "Je compte les parts.",
   "large": false
  }
 ],
 "P2-2": [
  {
   "outil": "barre-cent",
   "exemple": "1 % de 200 = □",
   "modele": "{n1} % de {n2} : 1 %, c’est {n2} partagé en 100.",
   "sansNombres": "1 %, c’est partager en 100.",
   "large": true
  }
 ],
 "L1-1": [
  {
   "outil": "parentheses",
   "exemple": "Pour 𝑥 = 4 : 3𝑥 + 1 = □",
   "modele": "Je remplace 𝑥 par {n1}.",
   "sansNombres": "Je remplace 𝑥 par sa valeur.",
   "large": true
  }
 ],
 "L1-2": [
  {
   "outil": "parentheses",
   "exemple": "Pour 𝑥 = 2 : 𝑥² + 5 = □",
   "modele": "Je remplace 𝑥 par {n1}.",
   "sansNombres": "Je remplace 𝑥 par sa valeur.",
   "large": true
  }
 ],
 "E1-1": [
  {
   "outil": "equation",
   "exemple": "𝑥 + 4 = 17 ; 𝑥 = □",
   "modele": "{si(plus,'J’enlève','J’ajoute')} {n1} des deux côtés.",
   "sansNombres": "Je fais la même chose des deux côtés.",
   "large": true
  }
 ],
 "L2-1": [
  {
   "outil": "litteral",
   "exemple": "8𝑥 + 4 − 6𝑥 + 8 = □𝑥 + □",
   "modele": "Je regroupe les 𝑥 ensemble, et les nombres ensemble.",
   "large": true
  }
 ],
 "L2-2": [
  {
   "outil": "litteral",
   "exemple": "2(2𝑥 − 5) = □𝑥 − □",
   "modele": "{n1} multiplie chaque terme de la parenthèse.",
   "sansNombres": "Le nombre devant multiplie chaque terme.",
   "large": true
  }
 ],
 "L2-3": [
  {
   "outil": "litteral",
   "exemple": "16𝑥 + 40 = 8(□𝑥 + □)",
   "modele": "Ce que {n1}𝑥 et {n2} ont en commun : {n3}.",
   "sansNombres": "Je cherche ce que les deux termes ont en commun.",
   "large": true
  }
 ],
 "R5-1": [
  {
   "outil": "facteurs-relatifs",
   "exemple": "3 × (−2) = □",
   "modele": "Je compte les − : un seul, le produit est négatif.",
   "large": true
  }
 ],
 "R6-1": [
  {
   "outil": "jetons-relatifs",
   "exemple": "9 − 11 = □",
   "modele": "Un + et un − font 0 : je les enlève par paires.",
   "sansNombres": null,
   "large": true
  }
 ],
 "R6-2": [
  {
   "outil": "parentheses",
   "exemple": "−3 × (−5) − 17 = □",
   "modele": "Le × d’abord, puis le reste.",
   "sansNombres": null,
   "large": true
  }
 ],
 "R8-1": [
  {
   "outil": "parentheses",
   "exemple": "1,5 − 5,5 + 2 × 4 = □",
   "modele": "Le × d’abord, puis de gauche à droite.",
   "sansNombres": null,
   "large": true
  }
 ],
 "F7-1": [
  {
   "outil": "fractions-chaine",
   "exemple": "12/18 = □/□",
   "modele": "Je divise le numérateur et le dénominateur par le même nombre.",
   "large": true
  }
 ],
 "F12-1": [
  {
   "outil": "fractions-chaine",
   "exemple": "1/4 × 2/3 = □/□",
   "modele": "Numérateur × numérateur, dénominateur × dénominateur.",
   "large": true
  }
 ],
 "F12-2": [
  {
   "outil": "fractions-chaine",
   "exemple": "3/8 × 8/9 = □/□",
   "modele": "Je simplifie avant : un numérateur avec un dénominateur.",
   "sansNombres": null,
   "large": true
  }
 ],
 "F13-1": [
  {
   "outil": "fractions-chaine",
   "exemple": "l’inverse de 1/7 = □",
   "modele": "L’inverse de {n1}/{n2} : le nombre qui, × {n1}/{n2}, fait 1.",
   "sansNombres": "L’inverse : le nombre qui, multiplié, fait 1.",
   "large": true
  }
 ],
 "F13-2": [
  {
   "outil": "fractions-chaine",
   "exemple": "4 ÷ 1/2 = □",
   "modele": "Combien de {fp(n3)} dans {n1} ? Il y en a {n3} dans chaque unité.",
   "sansNombres": "Je compte les parts dans chaque unité.",
   "large": false
  }
 ],
 "F13-3": [
  {
   "outil": "fractions-chaine",
   "exemple": "6 ÷ 3/2 = □",
   "modele": "Diviser par {n2}/{n3}, c’est multiplier par {n3}/{n2}.",
   "sansNombres": "Diviser par une fraction, c’est multiplier par son inverse.",
   "large": true
  }
 ],
 "F15-1": [
  {
   "outil": "fractions-chaine",
   "exemple": "3/5 − 1/4 × 2/5 = □/□",
   "modele": "Le × passe avant le − : d’abord le produit.",
   "sansNombres": null,
   "large": false
  }
 ],
 "F15-2": [
  {
   "outil": "fractions-chaine",
   "exemple": "7/8 × 4/7 = □/□",
   "modele": "Numérateur × numérateur, dénominateur × dénominateur, et je simplifie.",
   "large": true
  }
 ],
 "X2-1": [
  {
   "outil": "t3-pile",
   "exemple": "5⁰ = □",
   "modele": "À chaque marche vers le bas, je divise par {n1}.",
   "sansNombres": null,
   "large": false
  },
  {
   "outil": "fractions-chaine",
   "exemple": "2⁵ = □",
   "modele": "{n1}{exp(n2)}, c’est {rep(n1,n2)}.",
   "sansNombres": "L’exposant dit combien il y a de facteurs.",
   "large": false
  }
 ],
 "X7-1": [
  {
   "outil": "fractions-chaine",
   "exemple": "4⁴ × 4² = 4^□",
   "modele": "Même nombre : j’ajoute les exposants.",
   "large": true
  }
 ],
 "X7-2": [
  {
   "outil": "fractions-chaine",
   "exemple": "3⁴ × 2⁴ = □⁴",
   "modele": "Même exposant : je multiplie les nombres et je garde l’exposant.",
   "large": true
  }
 ],
 "X4-1": [
  {
   "outil": "tableau-fleches",
   "exemple": "10² = □",
   "modele": "{n1}{exp(n2)}, c’est {rep(n1,n2)}.",
   "sansNombres": "L’exposant dit combien il y a de facteurs.",
   "large": false
  }
 ],
 "X4-2": [
  {
   "outil": "tableau-fleches",
   "exemple": "3,5 × 10¹ = □",
   "modele": "× 10{exp(n3)}, c’est × {10**n3} : chaque chiffre monte {si(n3==1,'d’un rang','de '+n3+' rangs')}.",
   "sansNombres": "Chaque chiffre monte d’autant de rangs que l’exposant.",
   "large": false
  }
 ],
 "X3-1": [
  {
   "outil": "carre-quadrille",
   "exemple": "√81 = □",
   "modele": "√{n1}, c’est le nombre positif dont le carré est {n1}.",
   "sansNombres": "La racine : le nombre positif dont le carré est le nombre.",
   "large": false
  }
 ],
 "X3-2": [
  {
   "outil": "droite-carres",
   "exemple": "□ < √21 < □",
   "modele": "Les deux carrés autour de {n1} : {floor(sqrt(n1))*floor(sqrt(n1))} et {(floor(sqrt(n1))+1)*(floor(sqrt(n1))+1)}.",
   "sansNombres": "Je cherche les deux carrés autour du nombre.",
   "large": true
  }
 ],
 "P3-1": [
  {
   "outil": "gabarit-pourcent",
   "exemple": "90 % de 30 = □",
   "modele": "{si(n1>=60, fmt(n1)+' %, c’est 100 % − '+fmt(100-n1)+' %.', si(n1%10==0, fmt(n1)+' %, c’est '+fmt(n1/10)+' fois 10 %.', 'Je pars de 10 % ou de 1 %.'))}",
   "sansNombres": "Je pars de 100 % et j’enlève ce qui manque.",
   "large": true
  }
 ],
 "P3-2": [
  {
   "outil": "gabarit-pourcent",
   "exemple": "6 = □ % de 40",
   "modele": "10 % de {n2}, c’est {n2/10}.",
   "sansNombres": "Je pars de 10 %.",
   "large": true
  }
 ],
 "P4-1": [
  {
   "outil": "gabarit-pourcent",
   "exemple": "Baisse de 60 % : × □",
   "modele": "Il reste 100 % − {n1} %.",
   "sansNombres": "Je cherche ce qui reste.",
   "large": false
  }
 ],
 "P4-2": [
  {
   "outil": "gabarit-pourcent",
   "exemple": "20 augmenté de 75 % = □",
   "modele": "J’ajoute {n2} % de {n1} à {n1}.",
   "sansNombres": "J’ajoute le pourcentage au nombre.",
   "large": true
  }
 ],
 "P4-3": [
  {
   "outil": "gabarit-pourcent",
   "exemple": "40 diminué de 75 % = □",
   "modele": "J’enlève {n2} % de {n1} à {n1}.",
   "sansNombres": "J’enlève le pourcentage au nombre.",
   "large": true
  }
 ],
 "P3-3": [
  {
   "outil": "fractions-fleches",
   "exemple": "15/20 = 6/□",
   "modele": "{n1}/{n2}, c’est {simp(n1,n2)} : je simplifie d’abord.",
   "sansNombres": "Je simplifie d’abord.",
   "large": true
  }
 ],
 "L1-3": [
  {
   "outil": "parentheses",
   "exemple": "Pour 𝑥 = −2 : 10 − 2𝑥 = □",
   "modele": "Je remplace 𝑥 par ({n1}), avec ses parenthèses.",
   "sansNombres": "Je remplace 𝑥 par sa valeur, avec des parenthèses si elle est négative.",
   "large": true
  }
 ],
 "E1-2": [
  {
   "outil": "t3-pile",
   "exemple": "4𝑥 + 15 = 7 ; 𝑥 = □",
   "modele": "{si(plus,'J’enlève','J’ajoute')} {n2} des deux côtés, puis je divise par {n1}.",
   "sansNombres": "Je fais la même chose des deux côtés, puis je divise.",
   "large": true
  }
 ],
 "L2-6": [
  {
   "outil": "litteral",
   "exemple": "4𝑥 + 4 − 𝑥 − 6 = □𝑥 □",
   "modele": "Je regroupe les 𝑥, puis les nombres, avec leurs signes.",
   "large": true
  }
 ],
 "L2-4": [
  {
   "outil": "litteral",
   "exemple": "3𝑥 × 3𝑥 = □𝑥²",
   "modele": "{n1} × {n2} pour les nombres, et 𝑥 × 𝑥 = 𝑥².",
   "sansNombres": "Les nombres ensemble, les 𝑥 ensemble.",
   "large": true
  }
 ],
 "L2-5": [
  {
   "outil": "litteral",
   "exemple": "−4(𝑥 − 3) = □𝑥 □",
   "modele": "{n1} multiplie chaque terme, avec son signe.",
   "sansNombres": "Le nombre devant multiplie chaque terme, avec son signe.",
   "large": true
  }
 ],
 "M14-1": [
  {
   "outil": "arbre-facteurs",
   "exemple": "189 = 3^□ × 7^□",
   "modele": "Je divise par {n2} tant que je peux, puis par {n3}.",
   "sansNombres": "Je divise tant que je peux.",
   "large": true
  }
 ],
 "X5-1": [
  {
   "outil": "escalier-puissances",
   "exemple": "2⁻³ = 1/□",
   "modele": "{n1}{exp(n2)}, c’est 1 divisé par {n1}{exp(-n2)}.",
   "sansNombres": "Un exposant négatif, c’est 1 divisé par la puissance.",
   "large": false
  },
  {
   "outil": "t3-pile",
   "exemple": "9 × 10⁻³ = □",
   "modele": "× 10{exp(n3)}, c’est ÷ {10**(-n3)}.",
   "sansNombres": "10 puissance négative, c’est une division.",
   "large": false
  }
 ],
 "X7-3": [
  {
   "outil": "fractions-chaine",
   "exemple": "14³ ÷ 7³ = □³",
   "modele": "Même exposant : je divise les nombres et je garde l’exposant.",
   "large": true
  }
 ],
 "C2-5": [
  {
   "outil": "avec-lignes",
   "exemple": "−3² + 5 × 3 = □",
   "modele": "−{abs(n1)}² : le carré touche seulement le {abs(n1)}.",
   "sansNombres": "Sans parenthèses, le carré ne touche pas le −.",
   "large": false
  },
  {
   "outil": "parentheses",
   "exemple": "(−2)³ × 2 − 1 = □",
   "modele": "La puissance d’abord, puis le ×, puis le −.",
   "sansNombres": null,
   "large": false
  }
 ],
 "L1-4": [
  {
   "outil": "parentheses",
   "exemple": "Pour 𝑥 = 3 : (−𝑥)² − 7 = □",
   "modele": "Je remplace 𝑥 par {n1}, puis je calcule le carré.",
   "sansNombres": "Je remplace 𝑥 par sa valeur.",
   "large": true
  }
 ],
 "L2-7": [
  {
   "outil": "t3-pile",
   "exemple": "(𝑥 + 3)(𝑥 + 4) = □𝑥² □𝑥 □",
   "modele": "Chaque terme de la 1re parenthèse multiplie chaque terme de la 2e.",
   "sansNombres": null,
   "large": true
  }
 ],
 "L4-1": [
  {
   "outil": "t3-pile",
   "exemple": "7 + 2(𝑥 − 1) = □𝑥 □",
   "modele": "Je développe la parenthèse, puis je réduis.",
   "sansNombres": null,
   "large": true
  }
 ],
 "C5-2": [
  {
   "outil": "t3-pile",
   "exemple": "18² = □",
   "modele": "{n1} = {sup(n1,10)} − {sup(n1,10)-n1} : (a − b)² = a² − 2ab + b².",
   "sansNombres": "J’écris le nombre près d’une dizaine, puis l’identité remarquable.",
   "large": true
  }
 ],
 "L2-8": [
  {
   "outil": "t3-pile",
   "exemple": "(2𝑥 + 3)² = □𝑥² □𝑥 □",
   "modele": "(a + b)² = a² + 2ab + b².",
   "sansNombres": null,
   "large": false
  }
 ],
 "L2-10": [
  {
   "outil": "t3-pile",
   "exemple": "10𝑥² ÷ (5𝑥) = □𝑥",
   "modele": "Je divise les nombres, puis les 𝑥 : {n1} ÷ {n3} et 𝑥² ÷ 𝑥.",
   "sansNombres": "Je divise les nombres, puis les 𝑥.",
   "large": false
  }
 ],
 "P8-1": [
  {
   "outil": "t3-pile",
   "exemple": "En 4 : 7, la 2e part a 9 de plus. La 1re vaut □.",
   "modele": "La 2e part a {n2-n1} parts de plus que la 1re : {n2-n1} parts = {n3}.",
   "sansNombres": "Je trouve combien vaut une part.",
   "large": true
  }
 ],
 "X9-2": [
  {
   "outil": "t3-pile",
   "exemple": "√50 = □√□",
   "modele": "{n1} = {carreMax(n1)} × {n1/carreMax(n1)}, et √{carreMax(n1)} = {sqrt(carreMax(n1))}.",
   "sansNombres": "Je cherche le plus grand carré dans le nombre.",
   "large": true
  }
 ],
 "X9-3": [
  {
   "outil": "t3-pile",
   "exemple": "4√2(√2 − 4) = □ □√2",
   "modele": "Je développe : le nombre devant multiplie chaque terme de la parenthèse.",
   "sansNombres": null,
   "large": false
  }
 ],
 "G1-2": [
  {
   "outil": "t3-pile",
   "exemple": "u⃗(−3 ; 2), v⃗(1 ; −2) ; u⃗ − v⃗ : (□ ; □)",
   "modele": "Je soustrais coordonnée par coordonnée.",
   "large": true
  }
 ],
 "S1-1": [
  {
   "outil": "t3-pile",
   "exemple": "u₁ = −20 ; r = 2 ; u₁₅ = □",
   "modele": "De u₁ au terme cherché, j’ajoute la raison autant de fois qu’il y a de pas.",
   "sansNombres": null,
   "large": false
  }
 ],
 "Q1-1": [
  {
   "outil": "t3-pile",
   "exemple": "2𝑥² + 1 : Δ = □",
   "modele": "Δ = b² − 4ac : je lis a, b et c dans l’expression.",
   "sansNombres": null,
   "large": true
  }
 ],
 "Q1-5": [
  {
   "outil": "t3-pile",
   "exemple": "parabole 𝑦 = 𝑥² − 2𝑥 − 8 : sommet (□ ; □)",
   "modele": "L’abscisse du sommet est −b / (2a).",
   "sansNombres": null,
   "large": false
  }
 ],
 "V1-2": [
  {
   "outil": "t3-pile",
   "exemple": "(𝑥⁵)′ = □𝑥^□",
   "modele": "(𝑥ⁿ)′ = n𝑥ⁿ⁻¹.",
   "large": true
  },
  {
   "outil": "t3-pile",
   "exemple": "(6√𝑥)′ = □/√𝑥",
   "modele": "(√𝑥)′ = 1/(2√𝑥).",
   "large": true
  }
 ],
 "V2-1": [
  {
   "outil": "t3-pile",
   "exemple": "e³ × e⁻¹ = e^□",
   "modele": "eᵃ × eᵇ = eᵃ⁺ᵇ : j’ajoute les exposants.",
   "large": true
  }
 ],
 "T1-1": [
  {
   "outil": "t3-pile",
   "exemple": "120° = □π/□",
   "modele": "180°, c’est π : {n1}°, c’est {n1}/180 de π.",
   "sansNombres": "180°, c’est π.",
   "large": true
  }
 ],
 "W1-2": [
  {
   "outil": "t3-pile",
   "exemple": "‖u⃗‖ = 6, ‖v⃗‖ = 3, (u⃗, v⃗) = π/3 : u⃗ · v⃗ = □",
   "modele": "u⃗ · v⃗ = ‖u⃗‖ × ‖v⃗‖ × cos(angle).",
   "large": true
  }
 ],
 "P9-1": [
  {
   "outil": "gabarit-pourcent",
   "exemple": "110 diminué de 40 % = □",
   "modele": "Il reste 100 % − {n2} % = {100-n2} % de {n1}.",
   "sansNombres": "Je cherche ce qui reste, en %.",
   "large": false
  }
 ]
};
function choisir(entrees, calcul, outil) {
  const texte = calcul && (calcul.texte != null ? calcul.texte : calcul);
  let liste = outil ? entrees.filter(e => e.outil === outil) : entrees;
  if (!liste.length) return null;
  const memeForme = liste.filter(e => forme(texte) === forme(e.exemple));
  for (const e of memeForme) { const p = phraseDe(e, texte); if (p) return p; }
  if (!outil && !memeForme.length) liste = liste.slice(0, 1);
  for (const e of liste) {
    if (!e.large) continue;
    if (!/\{/.test(e.modele)) return e.modele;
    if (e.sansNombres) return e.sansNombres;
  }
  return null;
}
// ---- La phrase d'une étoile doit rester vraie pour CHACUN de ses calculs.
// (Revue du 23/12/2026, étoile par étoile : la phrase choisie pour l'exemple
// se disait aussi pour ses voisins, « × 10 : un rang » devant × 1 000,
// « 4 fois 2, c'est 0 »…) Ici, la phrase est reprise d'après le calcul posé ;
// null = aucune phrase, le schéma suffit.
const RANGS = {10: "d’un rang", 100: "de deux rangs", 1000: "de trois rangs"};
const puissanceDe10 = texte => {
  const m = texte.replace(/\u00a0/g, "").match(/(?:^|[×÷] )(1000|100|10)(?![\d,])/);
  return m ? Number(m[1]) : null;
};
// « × 100 : chaque chiffre monte de deux rangs. » ; le facteur cherché, lui, ne se dit pas.
const parRangs = (texte, fin = "") => {
  if (/(?:×\s□|□\s×)/.test(texte) && !/(?:×|÷)\s10+(?![\d,])|(?:^|\s)10+\s×/.test(texte.replace(/\u00a0/g, "")))
    return "Je compte de combien de rangs chaque chiffre est monté.";
  const p = puissanceDe10(texte);
  if (!p) return null;
  return texte.includes("÷") ? `÷ ${fmt(p)} : chaque chiffre descend ${RANGS[p]}${fin}.` : `× ${fmt(p)} : chaque chiffre monte ${RANGS[p]}${fin}.`;
};
// + ou − un nombre rond : « J'ajoute 4 milliers. », et « seul le chiffre… » seulement sans retenue.
const NOMS_RANGS = [[1000, "millier"], [100, "centaine"], [10, "dizaine"]];
const parRangRond = (texte, dit = true) => {
  const [a, b] = lireNombres(texte), rang = NOMS_RANGS.find(([r]) => b >= r && b % r === 0);
  if (!rang) return null;
  const plus = texte.includes("+"), k = b / rang[0], chiffre = Math.floor(a / rang[0]) % 10;
  const seul = dit && k < 10 && (plus ? chiffre + k < 10 : chiffre >= k);
  return `${plus ? "J’ajoute" : "J’enlève"} ${H.pl(k, rang[1], rang[1] + "s")}${seul ? ` : seul le chiffre des ${rang[1]}s change` : ""}.`;
};
const chiffresApresVirgule = x => nbDec(x);
// Deux nombres relatifs à ajouter : même signe ou signes contraires.
const jetons = texte => {
  const m = texte.replace(/ = .*/, "").match(/^\(?([−+]?)[\d,]+\)? ([+−]) (?:\(([−+])[\d,]+\)|[\d,]+)$/);
  if (!m) return null;
  const un = m[1] === "−" ? "−" : "+", deux = m[3] ? (m[2] === m[3] ? "+" : "−") : m[2];
  return un === deux ? `Que des ${un} : je les compte tous ensemble.` : "Un + et un − font 0 : je les enlève par paires.";
};
// a + b = c + □ : ce qu'un nombre gagne, l'autre le perd.
const sommeEgale = texte => {
  const m = texte.replace(/\u00a0/g, "").match(/^(\d+) \+ (\d+) = (\d+|□) \+ (\d+|□)$/);
  if (!m) return null;
  const d = Math.abs(m[3] === "□" ? m[4] - m[2] : m[3] - m[1]);
  return d ? `Un nombre augmente de ${fmt(d)}, l’autre diminue de ${fmt(d)} : la somme ne change pas.` : null;
};
const unSeulChiffre = x => { const p = 10 ** Math.floor(Math.log10(x) + 1e-9); return arr(Math.round(arr(x / p)) * p); };
// La moitié : les morceaux du dessin (76, c'est 70 + 6).
const moitieEnMorceaux = (t, p) => {
  const double = t.match(/^moitié de □ = (\d[\d ]*)$/);
  if (double) return `Je cherche le double de ${double[1]}.`;
  const m = t.match(/^moitié de (\d+) =/) || t.match(/^(\d+) ÷ 2 =/);
  if (!m || m[1] <= 10) return p;
  const n = Number(m[1]), rang = n >= 100 ? 100 : 10;
  const petit = n % rang || (n / rang) % 2 * rang, grand = n - petit;
  if (!grand) return p;
  return petit ? `${n}, c’est ${grand} + ${petit} : la moitié de chaque morceau.` : `${n}, c’est ${n / rang} ${rang === 100 ? "centaines" : "dizaines"} : la moitié de ${n / rang}.`;
};
// Le tableau (« numeration ») n'a ni bandes ni petits carrés.
const auTableau = (t, p, outil) => {
  if (outil !== "numeration" || !/bande|carré/.test(p)) return p;
  const d = t.match(/(\d+)\/10(?!0)/), c = t.match(/(\d+)\/100(?!0)/);
  const n = (x, nom) => `${x} ${nom}${x > 1 ? "s" : ""}`;
  if (d && c) return `${n(d[1], "dixième")} et ${n(c[1], "centième")}.`;
  if (d || c) return `${(d || c)[0]}, c’est ${d ? n(d[1], "dixième") : n(c[1], "centième")}.`;
  return /\/100/.test(t) ? "Les centièmes vont au rang des centièmes." : "Les dixièmes vont au rang des dixièmes.";
};
// Un relatif sur la droite, ou à soustraire : ce que le dessin montre.
const relatif = (t, p, outil) => {
  const m = t.replace(/ = .*/, "").match(/ ([+−]) (?:\(([−+])(\d[\d,]*)\)|(\d[\d,]*))$/);
  if (!m || /[×÷□]/.test(t.replace(/ = □.*/, ""))) return jetons(t) || p;
  const signe = m[2] ? (m[1] === m[2] ? "+" : "−") : m[1], x = m[3] || m[4];
  if (m[1] === "−" && m[2]) return `− (${m[2]}${x}), c’est ${signe} ${x}.`;
  if (outil === "droite-relatifs") return signe === "+" ? `+ ${m[2] ? `(+${x})` : x} : j’avance de ${x}.` : `${m[2] ? `+ (−${x})` : `− ${x}`} : je recule de ${x}.`;
  return m[1] === "−" ? `J’enlève ${x}.` : jetons(t) || p;
};
// Le nom d'une part, en toutes lettres : « cinquième », « trente-cinquièmes »,
// « cinquantièmes » (F9-3 : le grand dénominateur va jusqu'à 100).
const UNITES_MOTS = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const DIZAINES_MOTS = {2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante", 7: "soixante", 8: "quatre-vingt", 9: "quatre-vingt"};
const enLettres = n => {
  if (n < 20) return UNITES_MOTS[n];
  const d = Math.floor(n / 10), u = d === 7 || d === 9 ? n - (d - 1) * 10 : n % 10;
  return DIZAINES_MOTS[d] + (u ? ((u === 1 || u === 11) && d < 8 ? "-et-" : "-") + UNITES_MOTS[u] : "");
};
const nomDePart = (d, k = 1) => {
  const s = k >= 2 ? "s" : "";
  if (MOTS[d]) return MOTS[d][k >= 2 ? 1 : 0];
  if (d > 99) return `${d}e${s}`;
  return `${enLettres(d).replace(/neuf$/, "neuv").replace(/cinq$/, "cinqu").replace(/e$/, "")}ième${s}`;
};
// + 19, − 28… (A5, A6) : le détour seulement quand les unités passent la
// dizaine ; sinon la phrase dit ce que montre le dessin (neufVoie du moteur).
const neuf = moins => (t, p) => {
  const [n, a] = lireNombres(t), u = n % 10, v = a % 10, verbe = moins ? "J’enlève" : "J’ajoute";
  if (!moins && u + v === 10 && n > 10 && a !== 9) return `${fmt(n)}, c’est ${fmt(n - u)} + ${u}.`;
  if ((moins ? u < v : u + v > 9) || a > 90) return p || (moins ? `− ${a}, c’est − ${a - v + 10}, puis + ${10 - v}.` : `+ ${a}, c’est + ${a - v + 10}, puis − ${10 - v}.`);
  if (a === 9 && !moins) return p;
  if (a < 10) return "Seul le chiffre des unités change.";
  // (49 − 29 : « J'enlève 20 » écrirait la réponse.)
  return moins && n - a === a - v ? "J’enlève les dizaines, puis les unités." : `${verbe} ${a - v}, puis ${v}.`;
};
// Lot « les étoiles qui manquent » (23/12/2026) : le nom des parts, et les
// phrases des étoiles neuves, d'après le calcul posé.
const partsDe = n => (n === 2 ? "demis" : fp(n));
const enMorceaux = (n, dit) => {
  if (n % 100 === 0) return n % 200 && /moitié/.test(dit) && n > 100 ? `${fmt(n)}, c’est ${fmt(n - 100)} + 100 : ${dit}` : "Je compte en centaines.";
  const tout = n > 100 ? n - n % 100 : n % 10 ? n - n % 10 : n - 10;
  return `${fmt(n)}, c’est ${fmt(tout)} + ${fmt(n - tout)} : ${dit}`;
};
const AJUSTER = {
  "M1-14": t => { const [a] = lireNombres(t);
    return /×/.test(t) ? `Je compte de 25 en 25, ${fmt(a)} fois.` : /moitié/.test(t) ? enMorceaux(a, "la moitié de chaque morceau.") : enMorceaux(a, "je double chaque morceau."); },
  "N1-5": (t, p) => { const m = t.match(/(\d+)\/(\d+) □ (\d+)\/(\d+)/);
    if (!m) { const d = /\/(\d+)/.exec(t); return d ? `${d[1]} ${partsDe(+d[1])}, c’est 1.` : null; }
    return m[2] === m[4] ? p : "Plus on coupe, plus les parts sont petites."; },
  "N1-6": (t, p) => { const m = t.match(/(\d+)\/(\d+) □ (\d+)\/(\d+)/); if (!m) return p;
    const grand = Math.max(+m[2], +m[4]), petit = Math.min(+m[2], +m[4]);
    return grand % petit === 0 && m[1] * m[4] !== m[2] * m[3] ? `Je coupe chaque ${fs(petit)} pour avoir des ${fp(grand)}.` : m[1] === m[3] ? "Autant de parts : je regarde lesquelles sont les plus grandes." : p; },
  "N1-8": t => { const d = /1\/2/.test(t) ? Math.max(...[...t.matchAll(/\/(\d+)/g)].map(m => +m[1])) : +(/\/(\d+)/.exec(t) || [])[1];
    return !d ? null : /1\/2/.test(t) ? "1/2, c’est la moitié des parts." : "1 entier, c’est toutes les parts."; },
  "N2-3": t => `J’arrondis ${/÷/.test(t) ? fmt(lireNombres(t)[0]) : "chaque nombre"} à la ${/dizaine/.test(t) ? "dizaine" : "centaine"}, puis je calcule.`,
  "N2-4": (t, p) => (/dixième/.test(t) ? "Je garde les dixièmes, puis je prends le dixième d’après." : p),
  "E4-1": (t, p) => { let m;
    if ((m = t.match(/^([𝑥𝑎𝑦𝑛])\/(\d+)/u))) return `${m[1]} est divisé par ${m[2]} : je multiplie par ${m[2]} des deux côtés.`;
    if ((m = t.match(/^[𝑥𝑎𝑦𝑛] − ([\d,]+)/u))) return `On a enlevé ${m[1]} : j’ajoute ${m[1]} des deux côtés.`;
    if ((m = t.match(/^[𝑥𝑎𝑦𝑛] \+ ([\d,]+)/u))) return `On a ajouté ${m[1]} : j’enlève ${m[1]} des deux côtés.`;
    if ((m = t.match(/^(\d+)([𝑥𝑎𝑦𝑛])/u))) return `${m[2]} est multiplié par ${m[1]} : je divise par ${m[1]} des deux côtés.`;
    return p; },
  "E4-2": (t, p) => { const deux = /𝑎 \+ \d*𝑏/u.test(t);
    const m = t.match(/^(\d*)[𝑥𝑎𝑦𝑛].* donc (\d*)[𝑥𝑎𝑦𝑛](?: ([+−]) (\d+)(?![𝑥𝑎𝑏𝑦𝑛\d]))?/u); if (!m) return p;
    const a = +(m[1] || 1), b = +(m[2] || 1), fois = b > a;
    const k = fois ? b / a : a / b;
    if (deux) return `Je ${fois ? "multiplie" : "divise"} toute la somme par ${k}.`;
    if (a === b) return m[3] === "+" ? `J’ajoute ${m[4]} des deux côtés.` : `J’enlève ${m[4]} des deux côtés.`;
    return m[3] ? `D’abord ${fois ? "×" : "÷"} ${k} des deux côtés, puis ${m[3]} ${m[4]}.` : `Je ${fois ? "multiplie" : "divise"} les deux côtés par ${k}.`; },
  "E4-3": (t, p) => { const m = t.match(/^(−?)(\d+)[𝑥𝑎𝑦𝑛]/u); return m ? `Je divise par ${m[1]}${m[2]}, un nombre ${m[1] ? "négatif : le sens change" : "positif : le sens ne change pas"}.` : p; },
  "L5-1": (t, p) => { const l = (/[𝑥𝑎𝑦𝑛]/u.exec(t) || ["𝑥"])[0];
    if (/double/.test(t)) return "Le double, c’est 2 fois.";
    // (Lot « les cas du brevet », 30/12/2026.)
    if (/triple/.test(t)) return "Le triple, c’est 3 fois.";
    if (/moitié/.test(t)) return "La moitié, c’est divisé par 2.";
    if (/suit/.test(t)) return "Le nombre qui suit, c’est 1 de plus.";
    if (/précède/.test(t)) return "Le nombre qui précède, c’est 1 de moins.";
    if (/carré/.test(t)) return "Le carré, c’est le nombre multiplié par lui-même.";
    if (/^\d ×|× \d/.test(t)) return `${t.includes("1 ×") ? 1 : 2} fois ${l}.`;
    if (t.includes("×")) return `Je compte les facteurs ${l}.`;
    return t.includes("−") ? `${l}, c’est 1${l}.` : `Je compte combien j’ai de ${l}.`; },
  "L5-2": (t, p) => { const l = (/[𝑥𝑎𝑦𝑛]/u.exec(t) || ["𝑥"])[0];
    return new RegExp(`${l}(?!²)`, "u").test(t) ? `Les ${l}² ensemble, les ${l} à part.` : / − /.test(t) ? `Je compte combien il reste de ${l}².` : `J’ajoute les ${l}² entre eux.`; },
  "L2-5": (t, p) => (/^−\(/.test(t) ? "Le − devant la parenthèse, c’est −1 : il multiplie chaque terme." : p),
  "X1-3": (t, p) => (/×.*² [+−] \d/.test(t) ? `La puissance d’abord, puis le ×, puis le ${/ − /.test(t) ? "−" : "+"}.` : p),
  // (32 + 94 : on part du plus grand, 94 + 30 + 2, comme le dessin.)
  "A4-3": (t, p) => { const [n, d] = lireNombres(t); return d > n && n % 10 ? `Je pars du plus grand : ${d} + ${n - n % 10}, puis ${n % 10}.` : p; },
  "A5-2": neuf(false), "A5-3": neuf(false), "A5-4": neuf(false), "A5-6": t => neuf(false)(t, null),
  "A6-1": neuf(true), "A6-2": neuf(true), "A6-3": neuf(true), "A6-4": neuf(true),
  // (On avance quand ce qui reste est le plus petit ; sinon, le dessin recule.)
  "A7-2": (t, p) => { const [n, d] = lireNombres(t); return n - d < d ? p : n - d === d - d % 10 ? "J’enlève les dizaines, puis les unités." : `J’enlève ${d - d % 10}, puis ${d % 10}.`; },
  "M4-8": t => `${t.replace(/ = □$/, "")}, c’est ${H.pl(Math.min(...lireNombres(t)), "dizaine", "dizaines")}.`,
  "M1-8": moitieEnMorceaux, "M1-9": moitieEnMorceaux,
  // (5 000 : 4 000 + 1 000, comme les barres.)
  "M1-13": (t, p) => { const n = Number((t.replace(/[\s\u00a0\u202f]/g, "").match(/^moitiéde([1-9]000)=/) || t.replace(/[\s\u00a0\u202f]/g, "").match(/^([1-9]000)÷2=/) || [])[1]);
    return n > 1000 ? ((n / 1000) % 2 ? `${fmt(n)}, c’est ${fmt(n - 1000)} + ${fmt(1000)} : la moitié de chaque morceau.` : `${fmt(n)}, c’est ${n / 1000} milliers : la moitié de ${n / 1000}.`) : p; },
  // (−2 + □ = 4 : j'avance ; 3 + □ = −5 : je recule.)
  "R4-2": (t, p) => { const m = t.replace(/[\s\u00a0\u202f]/g, "").match(/^(−?\d+)\+□=(−?\d+)$/), v = z => Number(z.replace("−", "-")); return m && v(m[2]) < v(m[1]) ? p.replace(/avance/g, "e recule").replace(/[jJ]’e recule/g, z => (z[0] === "J" ? "Je recule" : "je recule")) : p; },
  "M5-1": (t, p) => { const m = t.match(/^(\d+) = (\d+) × □$/) || t.match(/^(\d+) ÷ (\d+) = □$/), f = t.match(/^(\d+) × □ = (\d+)$/) || t.match(/^□ × (\d+) = (\d+)$/), [n, d] = m ? [m[1], m[2]] : f ? [f[2], f[1]] : []; return n && (n / 10) % d ? `Je partage ${n} en ${d} : combien dans une part ?` : n ? `${n}, c’est ${n / 10} dizaines.` : p; },
  "F1-4": auTableau,
  // (27² − 23² : l'identité, pas « le nombre près d'une dizaine ».)
  "C5-2": (t, p) => { const m = t.match(/^(\d+)² − (\d+)²/); return m ? `Différence de deux carrés : (${m[1]} − ${m[2]}) × (${m[1]} + ${m[2]}).` : p; },
  "A3-3": t => { const [a] = lireNombres(t), rond = parRangRond(t, false); return rond && a >= 100 && lireNombres(t)[1] % 100 === 0
    ? `${fmt(a)}, c’est ${H.pl(H.nc(a), "centaine", "centaines")}${a % 100 ? ` et ${H.pl(a % 100, "unité", "unités")}` : ""}. ${rond}`
    : rond && `${fmt(a)}, c’est ${H.pl(H.nd(a), "dizaine", "dizaines")}${a % 10 ? ` et ${H.pl(a % 10, "unité", "unités")}` : ""}. ${rond}`; },
  "A3-4": t => parRangRond(t),
  "A3-5": t => parRangRond(t),
  "C2-1": (t, p) => /[×÷]/.test(t) ? "Que des × et des ÷ : je calcule de gauche à droite." : p,
  "C2-2": t => `Le × passe avant le ${/ − /.test(t) ? "−" : "+"} : d’abord le produit.`,
  "C2-3": t => `Le ÷ passe avant le ${/ − /.test(t) ? "−" : "+"} : d’abord la division.`,
  "C2-4": t => { const reste = / ([+−]) \d+ = |^\d+ ([+−]) \d+ ×/.exec(t.replace(/\([^)]*\)/g, "()"));
    return `D’abord la parenthèse, puis le ${t.includes("÷") ? "÷" : "×"}${reste ? `, puis le ${reste[1] || reste[2]}` : ""}.`; },
  "C3-1": (t, p) => /[×÷]/.test(t) ? "Je calcule d’abord le côté complet." : /^□ −/.test(t) ? "Je cherche le tout." : p,
  "C3-2": (t, p) => t.includes("+") ? sommeEgale(t) : p,
  "C3-3": (t, p) => t.includes("+") ? sommeEgale(t) : p,
  "D1-1": (t, p, outil) => auTableau(t, p, outil).replace("ce sont 1 dixième", "c’est 1 dixième").replace("ce sont 1 bandes", "c’est 1 bande"),
  "D1-2": (t, p, outil) => auTableau(t, p, outil).replace("ce sont 1 centième", "c’est 1 centième"),
  "D2-1": t => parRangs(t), "D2-2": t => parRangs(t), "D2-3": t => parRangs(t), "D2-4": t => parRangs(t),
  "D3-1": t => parRangs(t), "D3-2": t => parRangs(t), "M2-1": t => parRangs(t), "M2-2": t => parRangs(t),
  "D3-3": t => parRangs(t, " ; le 0 des unités s’écrit"),
  // La retenue se dit au rang où elle se fait.
  "D4-3": (t, p) => {
    const fraction = t.match(/\/(1\u00a0000|100|10)(?!\d)/), [, b] = lireNombres(t);
    const rang = fraction ? {"10": 1, "100": 2}[fraction[1]] || 3 : chiffresApresVirgule(b);
    if (rang === 1) return /−/.test(p) ? "10 dixièmes font 1 unité." : p;
    return rang === 2 ? "10 centièmes font 1 dixième." : "10 millièmes font 1 centième.";
  },
  "D6-3": (t, p) => p.replace(/ : \d+ centièmes?\.$/, "."),
  "D7-3": (t, p) => p.replace(/ : \d+ centièmes?\.$/, "."),
  "D10-1": t => parDixieme(t), "D10-2": t => parDixieme(t),
  "D13-1": (t, p) => /0,25(?!\d)/.test(t) ? "× 0,25, c’est le quart." : /0,5(?!\d)/.test(t) ? p : null,
  "D14-2": (t, p, outil) => (outil === "carre-op" && unitesAPart(t)) || memeRang(t, p), "D14-3": (t, p) => memeRang(t, p),
  "D16-1": t => {
    const [a, b] = lireNombres(t).map(x => [x, unSeulChiffre(x)]), dits = [a, b].filter(([x, y]) => x !== y).map(([x, y]) => `${fmt(x)} ≈ ${fmt(y)}`);
    return dits.length ? `J’arrondis : ${dits.join(" et ")}.` : null;
  },
  // (Relecture du 23/12/2026 : la phrase dit quoi regarder, pas la réponse.)
  "F2-1": t => /4/.test(t) && /[/]2/.test(t) ? "Je compare les longueurs : des quarts et des demis." : "Je compte les parts : combien pour faire 1 ?",
  // (Deux fractions : ce que vaut UNE part, comme le dessin — lot « aides du programme » du 23/12.)
  "F9-3": (t, p) => {
    const deux = t.match(/^\d+\/(\d+) [+−] \d+\/(\d+) = /);
    if (deux && deux[1] !== deux[2]) {
      const [d, D] = [Number(deux[1]), Number(deux[2])].sort((x, y) => x - y);
      return `1 ${nomDePart(d)}, c’est ${D / d} ${nomDePart(D, D / d)}.`;
    }
    const m = t.match(/\/(\d+)$/); return /^J’écris tout en/.test(p) && m ? `J’écris tout en ${fp(Number(m[1]))}.` : p;
  },
  "F11-4": (t, p) => { const m = t.match(/^1\/\d+ de □ = (.+)$/); return m ? `1 part, c’est ${m[1]}.` : p; },
  "F15-2": (t, p) => t.includes("÷") ? "Diviser par une fraction, c’est multiplier par son inverse." : p,
  "G1-2": (t, p) => /;\s\d*u⃗\s−\sv⃗/.test(t) ? p : /;\s\d*u⃗\s\+\sv⃗/.test(t) ? "J’ajoute coordonnée par coordonnée." : null,
  "M1-12": (t, p) => { const x = lireNombres(t).find(n => n > 2); return x >= 1000 && x % 1000 && /double/.test(t) ? `${fmt(x)}, c’est ${fmt(x - x % 1000)} + ${fmt(x % 1000)} : je double chaque morceau.` : p; },
  "M3-2": (t, p) => { const n = lireNombres(t), k = n.find(x => x >= 1000); return k && k % 1000 === 0 && n.length === 2 && !t.includes("□ ×") && !t.includes("× □")
    ? `${fmt(k)}, c’est ${H.pl(k / 1000, "millier", "milliers")} : ${fmt(n.find(x => x !== k))} × ${H.pl(k / 1000, "millier", "milliers")}.` : p; },
  "M4-3": (t, p) => { const n = lireNombres(t); return n.length === 2 && n.includes(0) ? `${fmt(n[0] || n[1])} fois 0, c’est 0.` : / fois /.test(p) ? "× 2, c’est le double." : p; },
  "M5-2": t => { const n = lireNombres(t), autre = n.find(x => x !== 25);
    return t.includes("□ ×") || t.includes("× □") || t.includes("÷") ? `Je compte de 25 en 25 jusqu’à ${fmt(Math.max(...n))}.` : `Je compte de 25 en 25, ${fmt(autre)} fois.`; },
  "M8-3": (t, p) => { const n = lireNombres(t), d = n.find(x => x === 11 || x === 12), a = n.find(x => x !== d); return n.length === 2 && d && a
    ? `${fmt(n[0])} × ${fmt(n[1])}, c’est 10 × ${fmt(a)} + ${d - 10} × ${fmt(a)}.` : p; },
  "M9-2": (t, p) => { const n = lireNombres(t), k = n.find(x => x === 98 || x === 99), a = n[0] === k ? n[1] : n[0]; return n.length === 2 && k
    ? `${fmt(n[0])} × ${fmt(n[1])}, c’est ${fmt(a)} × 100 − ${k === 98 ? "2 × " : ""}${fmt(a)}.` : p; },
  // Des centaines quand le partage tombe juste en centaines, sinon des dizaines.
  "M12-1": (t, p) => {
    const n = lireNombres(t), tout = Math.max(...n), par = Math.min(...n);
    if (tout % 100 || (tout / 100) % par) return p;
    return t.includes("÷") && !t.includes("□ ÷") && !t.includes("÷ □") ? `${fmt(tout)}, c’est ${H.pl(tout / 100, "centaine", "centaines")} : ${H.pl(tout / 100, "centaine", "centaines")} ÷ ${fmt(par)}.` : "Je compte en centaines.";
  },
  "M13-3": (t, p) => /÷ 8 /.test(t) ? "÷ 8 : je coupe trois fois en deux." : p,
  "P8-1": (t, p) => /du total/.test(t) ? null : p.replace(/\b1 parts\b/g, "1 part"),
  "R1-1": (t, p) => /^−/.test(t) ? p.replace(/ : je passe sous zéro\.$/, ".") : p,
  "R2-1": relatif, "R6-1": relatif,
  "R5-1": t => (t.replace(/ = .*/, "").match(/−/g) || []).length === 2 ? "Je compte les − : deux, le produit est positif." : "Je compte les − : un seul, le produit est négatif.",
  "R6-2": (t, p) => /\([^()]*\d [+−] /.test(t) ? `D’abord la parenthèse, puis le ${t.includes("×") ? "×" : "÷"}.` : t.includes("×") ? p : "Le ÷ d’abord, puis le reste.",
  "V2-1": t => {
    if (/\)²/.test(t)) return "(eᵃ)² = e²ᵃ : je multiplie l’exposant par 2.";
    if (/\)[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(t)) return "(eᵃ)ⁿ = eᵃⁿ : je multiplie les exposants.";
    if (t.includes("÷")) return "eᵃ ÷ eᵇ = eᵃ⁻ᵇ : je soustrais les exposants.";
    return /e\S* × e|\) × e/.test(t) ? "eᵃ × eᵇ = eᵃ⁺ᵇ : j’ajoute les exposants." : /^e.* = e.*𝑥 = □/.test(t) ? "Les deux exposants sont égaux." : null;
  },
  "W1-2": (t, p) => /\(u⃗, v⃗\) =/.test(t) ? p : null,
  "X7-3": (t, p) => {
    const bases = [...t.replace(/ = .*/, "").matchAll(/(\d+)⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g)].map(m => m[1]);
    if (bases.length < 2 || bases.some(b => b !== bases[0])) return p;
    return t.includes("×") ? "Même nombre : j’ajoute les exposants." : "Même nombre : je soustrais les exposants.";
  },
  "X9-2": (t, p) => /^\d*√\d+ = √□/.test(t) ? null : p
};
// × 0,1, × 0,01, × 0,001 : c'est ÷ 10, ÷ 100, ÷ 1 000.
function parDixieme(texte) {
  // (Deux fois un tel nombre : c'est par le second que l'on multiplie.)
  const m = [...texte.replace(/ = .*/, "").matchAll(/0,(0*)1(?!\d)/g)].pop();
  return m ? `× 0,${m[1]}1, c’est ÷ ${fmt(10 ** (m[1].length + 1))}.` : null;
}
// « 8,4, c'est 8,40. » ne sert que si l'autre nombre a des centièmes.
function memeRang(texte, phrase) {
  const [a, b] = lireNombres(texte);
  if (/deux chiffres après la virgule|, c’est \d+,\d\d\.$/.test(phrase) && chiffresApresVirgule(a) === chiffresApresVirgule(b)) return null;
  if (/^[×÷] 10 /.test(phrase)) return parRangs(texte);
  return phrase;
}
// Les carrés ne montrent que ce qui vient après la virgule : les unités se
// calculent à part, écrites ici (« 2,7 + 1,4 », relecture du 23/12/2026).
function unitesAPart(texte) {
  const [a, b] = lireNombres(texte), moins = /\d − \d/.test(texte);
  if (!(a >= 1) || !(b >= 0) || (!moins && b < 1)) return null;
  const [ua, ub] = [Math.floor(a), Math.floor(b)], [ra, rb] = [a - ua, b - ub].map(x => Math.round(x * 1000) / 1000);
  if (!ra || !rb) return null;
  if (!moins) return `Les unités : ${ua} + ${ub} = ${ua + ub}. Sur les carrés : ${fmt(ra)} + ${fmt(rb)}.`;
  if (ra >= rb) return ub ? `Les unités : ${ua} − ${ub} = ${ua - ub}. Sur les carrés : ${fmt(ra)} − ${fmt(rb)}.` : null;
  const reste = ua - 1 - ub;
  return reste > 0 ? `Sur les carrés : ${fmt(1 + ra)} − ${fmt(rb)}. Il reste ${ub ? `${ua - 1} − ${ub} = ${reste}` : reste} ${reste > 1 ? "unités" : "unité"} à côté.` : null;
}
const SELON_LE_CALCUL = new Set(["F1-4", "A5-2", "A5-3", "A5-4", "A5-6", "A6-1", "A6-2", "A6-3", "A6-4", "M4-8", "E1-2", "D11-2", "F1-1", "C2-2", "D11-1", "L1-1"]);
// Quand aucune phrase d'exemple ne convient au dessin ou au calcul.
const SINON = {"P1-2": "Pour cent, c’est sur 100 : je compte les centièmes.",
  // (Lot « aides concrètes », 23/12/2026.)
  "S1-1": "Je compte les sauts entre les deux termes.", "S1-2": "Je compte les sauts entre les deux termes.", "S1-3": "Chaque terme se calcule avec celui d’avant.",
  "P6-1": "La deuxième évolution se calcule sur le nouveau nombre."};
// Les aides ajoutées par ce lot : leur phrase, d'après le dessin regardé.
const EN_PLUS = {
  "P1-1 fois-fraction": () => "Je multiplie le numérateur et le dénominateur par le même nombre.",
  "P1-1 trois-droites": () => "Les trois écritures sont l’une sous l’autre.",
  "D15-2 fois-fraction": () => "Je multiplie le numérateur et le dénominateur par le même nombre.",
  "R4-1 jetons-relatifs": () => "Je range les + ensemble, et les − ensemble.",
  "R4-1 droite-relatifs": () => "Je pars du premier nombre et je saute.",
  "M4-7 points": t => { const [a, b] = lireNombres(t); return `${a} fois ${b} : je compte les rouges, puis les blanches.`; },
  "X1-3 fractions-chaine": () => "Je multiplie les deux premiers, puis par le dernier.",
  "A2-6 droite-sauts": t => { const [a, b] = lireNombres(t); return `Je saute de ${fmt(a)} à ${fmt(b)}.`; },
  "M1-11 t3-pile": () => "Le double, c’est deux morceaux pareils.",
  "D8-2 t3-pile": () => "Je prends le double de chaque morceau.",
  "D8-4 t3-pile": () => "Je prends le double de chaque morceau.",
  "L1-2 t3-pile": () => "Je compte les petits carrés, rangée par rangée.",
  "F6-3 t3-pile": () => "C’est la même longueur coloriée : je compte les parts.",
  "F6-4 t3-pile": () => "C’est la même longueur coloriée : je compte les parts.",
  "F13-3 t3-pile": () => "Je compte les cases bleues, puis toutes les cases.",
  "M11-1 t3-pile": () => "Je compte les paquets, puis les billes qui restent.",
  "M12-1 t3-pile": () => "Je compte les jetons d’une seule part.",
  "F7-1 t3-pile": () => "C’est la même longueur coloriée : je compte les grandes parts.",
  "E1-3 t3-pile": t => (/^\d+𝑥\s*=/u.test(t) ? "J’enlève les mêmes 𝑥 des deux côtés." : "J’enlève les mêmes morceaux des deux côtés."),
  "C4-1 t3-pile": () => "Les morceaux orange sont pareils : je cherche combien ils font ensemble.",
  "C4-2 t3-pile": () => "Les morceaux orange sont pareils : je cherche combien ils font ensemble.",
  "M15-1 t3-pile": () => "Je compte les bandes d’une rangée, jusqu’au trait.",
  "D14-1 pieces": () => "Je compte les pièces d’une seule part.",
  "D8-3 pieces": () => "Je compte les pièces d’une seule part.",
  "D8-5 pieces": () => "Je compte les pièces d’une seule part.",
  // Les pièces de monnaie (idée de Gwenaël, 23/12/2026).
  "D5-1 pieces": () => "Je compte les pièces qui manquent pour faire 1 €.",
  "D5-2 pieces": () => "Je compte les pièces qui manquent : celles de 10 c, puis celles de 1 c.",
  "N1-1 pieces": () => "Je compare d’abord les euros, puis les pièces de 10 c, puis celles de 1 c.",
  "D8-1 pieces": () => "Je partage le dernier euro en deux pièces de 50 c.",
  "D11-1 pieces": t => (/0,0|,\d\d/.test(t) ? "Dix pièces de 1 c font une pièce de 10 c." : "Dix pièces de 10 c font 1 €."),
  "D1-1 pieces": () => "Une pièce de 10 c, c’est un dixième d’euro.",
  "D1-2 pieces": () => "Une pièce de 10 c, c’est un dixième d’euro, et 1 c, c’est un centième.",
  "D6-2 pieces": () => "Dix pièces de 10 c font 1 €.",
  "D6-3 pieces": () => "Je compte les euros, puis les pièces de 10 c, puis celles de 1 c.",
  "D7-2 pieces": () => "Une pièce de 1 €, c’est dix pièces de 10 c.",
  "D7-3 pieces": () => "Une pièce de 10 c, c’est dix pièces de 1 c."
};
const RAPPELS_METHODE = {};
for (const cle of new Set([...Object.keys(DONNEES), ...Object.keys(SINON), ...Object.keys(EN_PLUS).map(k => k.split(" ")[0])])) RAPPELS_METHODE[cle] = (calcul, outil) => {
  if (outil && EN_PLUS[`${cle} ${outil}`]) return EN_PLUS[`${cle} ${outil}`](String(calcul && calcul.texte != null ? calcul.texte : calcul));
  // (Un calcul peut avoir un autre dessin que l'exemple : 358 − 8 au tableau.
  // La phrase de son étoile est alors reprise d'après le calcul.)
  const phrase = choisir(DONNEES[cle] || [], calcul, outil) || (SELON_LE_CALCUL.has(cle) ? choisir(DONNEES[cle], calcul) : null) || SINON[cle] || null;
  return phrase && AJUSTER[cle] ? AJUSTER[cle](String(calcul && calcul.texte != null ? calcul.texte : calcul), phrase, outil) : phrase;
};
// Au CP (accord de Gwenaël du 23/12/2026) : des phrases très courtes, avec
// les nombres du calcul, seulement quand l'enfant se trompe. Elles disent le
// geste, jamais la réponse. `outil` : le dessin affiché, si ce n'est pas le
// dessin habituel du calcul.
const manque = (a, c) => `J’ai ${a}. Combien pour aller à ${c} ?`;
const dizaines = n => `${n / 10} dizaine${n >= 20 ? "s" : ""}`;
const PHRASES_CP = {
  somme: (a, b) => `${a} et encore ${b}.`,
  dix: (a, b) => `10 et encore ${a === 10 ? b : a}.`,
  double: n => `${n} et encore ${n}.`,
  presque: (a, b) => (a === b ? `${a} et encore ${a}.` : `${Math.min(a, b)} + ${Math.min(a, b)}, et encore ${Math.abs(a - b)}.`),
  passer: (a, b) => { const r = 10 - a % 10; return b > r ? `${a} + ${r}, puis encore ${b - r}.` : `${a} et encore ${b}.`; },
  moins: (a, b, outil) => {
    if (a <= 10 || a % 10 === 0 || outil === "deux-barres" || b <= a % 10) return `J’ai ${a}, j’enlève ${b}.`;
    if (a - b < b && b < 10) return `De ${b} à 10, puis de 10 à ${a}.`;
    return b > 10 ? `J’ai ${a}, j’enlève ${b}.` : `${a} − ${a % 10}, puis j’enlève encore ${b - a % 10}.`;
  },
  unites: (a, b) => `Dans ${a}, il y a ${a % 10} unités. J’en ajoute ${b}.`,
  // (15 + 68 : on part du plus grand, 68 + 10 + 5, comme le dessin.)
  chemin: (a, b) => (b > a && a % 10 ? PHRASES_CP.chemin(b, a) : `${a} + ${b - b % 10}, puis encore ${b % 10}.`),
  neuf: (a, b, outil) => (a % 10 < 2 && outil !== "droite-sauts" ? `${a}, c’est ${a - a % 10} + ${a % 10}.` : "+ 10, puis − 1."),
  casse: a => `${a}, c’est ${a - 10} + 10.`,
  rangees: (a, b) => `${dizaines(a - a % 10)}, et encore ${b / 10}.`,
  rangeesMoins: (a, b) => `${dizaines(a - a % 10)}, j’en enlève ${b / 10}.`,
  moitie: n => `Je partage ${n} en deux parts pareilles.`,
  morceaux: n => { const petit = n % 10 || (n / 10) % 2 * 10; return petit ? `${n}, c’est ${n - petit} + ${petit}. La moitié de chaque.` : `Je partage ${dizaines(n)} en deux parts pareilles.`; }
};
function phraseCP(cle, texte, outil = null) {
  const t = String(texte);
  const P = PHRASES_CP;
  let m;
  if ((m = t.match(/^double de (\d+) =/))) return cle === "M1-10" ? `${dizaines(Number(m[1]))}, et encore ${m[1] / 10}.` : P.double(m[1]);
  if ((m = t.match(/^double de □ = (\d+)/))) return P.moitie(m[1]);
  if ((m = t.match(/^moitié de □ = (\d+)/))) return P.double(m[1]);
  if ((m = t.match(/^moitié de (\d+) =/))) return cle === "M1-4" || cle === "M1-10" ? P.morceaux(Number(m[1])) : P.moitie(m[1]);
  if ((m = t.match(/^(\d+) \+ □ = (\d+)$|^□ \+ (\d+) = (\d+)$/))) return manque(m[1] || m[3], m[2] || m[4]);
  if ((m = t.match(/^(\d+) = (?:(\d+) \+ □|□ \+ (\d+))$/))) return manque(m[2] || m[3], m[1]);
  // (Lot « les étoiles qui manquent » : « 13 − □ = 7 », le dessin avance de 7 à 13.)
  if ((m = t.match(/^(\d+) − □ = (\d+)$/))) return `Il en reste ${m[2]}. Combien pour aller à ${m[1]} ?`;
  if (!(m = t.match(/^(\d+) ([+−]) (\d+) = □$/))) return null;
  const a = Number(m[1]), b = Number(m[3]);
  if (m[2] === "−") return cle === "A3-1" ? P.rangeesMoins(a, b) : cle === "A11-2" ? (a % 10 ? `Je recule de ${b}.` : P.casse(a)) : P.moins(a, b, outil);
  const sorte = {"A1-2": "dix", "A1-7": "presque", "A1-8": "passer", "A1-9": "passer", "A10-1": "unites", "A10-2": "passer", "A4-1": "chemin", "A4-2": "chemin", "A5-1": "neuf", "A3-1": "rangees"}[cle] || "somme";
  // (1 + 4 : les perles partent de 4.)
  if (cle === "A1-1" && b > a && a > 0) return P.somme(b, a);
  return P[sorte](a, b, outil);
}
// ------------------------------------------------- une phrase par onglet
// (Validées par Gwenaël le 24/12/2026 : la phrase parle du dessin affiché
// et fait trouver le geste, sans donner la réponse.) Chaque règle : les
// onglets où elle se lit, puis la phrase d'après le texte du calcul `t` et
// l'image `i`. Rien (null) : la phrase habituelle de l'étoile reste.
const NB = "\\d+(?:\u00a0\\d{3})*(?:,\\d+)?";
// « # » : un nombre positif ; « ~ » : un nombre qui peut porter un −.
const motif = m => new RegExp(`^${m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/#/g, `(${NB})`).replace(/~/g, `(−?${NB})`)}$`, "u");
const MOTIFS = {};
const lu = (t, ...formes) => { for (const f of formes) { const m = t.match(MOTIFS[f] || (MOTIFS[f] = motif(f))); if (m) return m.slice(1); } return null; };
const v = s => Number(String(s).replace(/\u00a0/g, "").replace(",", ".").replace("−", "-"));
const decimales = s => (String(s).split(",")[1] || "").length;
const UNE_PART = {2: "Un demi", 3: "Un tiers", 4: "Un quart", 5: "Un cinquième", 10: "Un dixième", 20: "Un vingtième", 25: "Un vingt-cinquième"};
const unites = u => `${u} unité${u > 1 ? "s" : ""}`;
const dizainesDe = n => `${n} dizaine${n > 1 ? "s" : ""}`;
const completerDix = t => { const n = lu(t, "# + □ = #"), u = n && v(n[0]) % 10; return u ? `${unites(u)} : combien pour faire 10 ?` : null; };
const entierEnParts = (n, d) => `1, c’est ${H.qt(d, d)}.${n > 1 ? ` Et ${fmt(n)} ?` : ""}`;
const toutesParts = d => `${H.qt(d, d)} font 1.`;
// Les flèches : de quel nombre connu à quel autre, dans le sens du dessin.
const parFleches = (i, parts) => {
  if (!i || i.outil !== "fois-fraction" || !i.cache) return null;
  const haut = i.cache[1] === "n", [g, d] = [i.gauche, i.droite].map(f => f[haut ? 1 : 0]), [de, a] = i.envers ? [d, g] : [g, d];
  if (de === a) return null;
  return parts && haut ? `${fmt(de)} parts deviennent ${fmt(a)} parts : c’est ${i.op} combien ?`
    : `De ${fmt(de)} à ${fmt(a)}, c’est ${i.op} combien ? Pareil au ${haut ? "numérateur" : "dénominateur"}.`;
};
const memesFleches = i => (i && i.outil === "fois-fraction" ? `${i.op} ${fmt(i.k)} au dénominateur : pareil au numérateur.` : null);
// « 4 m → 3 € ; 8 m → □ € » : les deux droites.
const droitesProp = t => {
  const m = t.match(new RegExp(`^(${NB}) (\\S+) → (${NB}) (\\S+) ; (${NB}|□) \\2 → (${NB}|□) \\4$`, "u"));
  return m && {a: m[1], de: m[2], p: m[3], en: m[4], b: m[5]};
};
const suit = en => ({"€": "Le prix suit", "L": "Les litres suivent", "kg": "Les kilos suivent"})[en] || "L’autre nombre suit";
const foisDroites = t => {
  const q = droitesProp(t);
  if (!q || q.b === "□") return null;
  const a = v(q.a), b = v(q.b);
  return b % a === 0 ? `${q.b} ${q.de}, c’est combien de fois ${q.a} ${q.de} ? ${suit(q.en)}.`
    : a % b === 0 ? `${q.b} ${q.de}, c’est ${q.a} ${q.de} ${q.de === "h" ? "partagées" : "partagés"} en combien ? ${suit(q.en)}.` : null;
};
const pourUn = t => { const q = droitesProp(t); return q && `Je cherche d’abord ${({"€": "le prix de", "L": "les litres pour", "kg": "les kilos pour"})[q.en]} 1 ${q.de}.`; };
// La droite des relatifs : d'où l'on part, et dans quel sens.
const surLaDroite = t => {
  const n = lu(t, "~ + (+#) = □", "~ + # = □"), r = !n && lu(t, "~ + (−#) = □", "~ − (+#) = □", "~ − # = □"), o = n || r || lu(t, "~ − (−#) = □");
  return o ? `De ${o[0]}, ${r ? "je recule" : "j’avance"} de ${o[1]}.` : null;
};
const devantParenthese = t => {
  const m = t.match(new RegExp(`([+−]) \\(([+−])(${NB})\\) = □$`, "u"));
  return m && `${m[1]} (${m[2]}${m[3]}), c’est ${m[1] === m[2] ? "avancer" : "reculer"} de ${m[3]}.`;
};
const jetonsOpposes = t => {
  const n = lu(t, "~ + (~) = □", "~ + # = □"), m = n ? n.map(v) : (lu(t, "~ − # = □") || []).map((x, k) => (k ? -v(x) : v(x)));
  return m.length !== 2 ? null : m[0] * m[1] < 0 ? "Un + et un − font 0 : je les enlève par paires." : `Que des ${m[0] < 0 ? "−" : "+"} : je les compte ensemble.`;
};
const jetonsEnleves = t => {
  const n = lu(t, "~ − (−#) = □", "~ − (+#) = □", "~ − # = □");
  if (!n) return null;
  const a = v(n[0]), b = v(n[1]), signe = /− \(−/.test(t) ? "−" : "+", siens = (a < 0 ? "−" : "+") === signe ? Math.abs(a) : 0, mot = k => `${k} jeton${k > 1 ? "s" : ""} ${signe}`;
  return siens >= b ? `J’ai ${mot(siens)} : j’en enlève ${b}.` : `${siens ? `Je n’ai que ${mot(siens)}` : `Je n’ai pas de jeton ${signe}`} : j’ajoute des paires pour en enlever ${b}.`;
};
const LES_SIGNES = "Un seul − : négatif. Deux − : positif.";
// (1,5 × 2 décimales… : ce que valent un dixième de dixième, un dixième de centième.)
const dixiemeDeDixieme = t => {
  const n = lu(t, "# × # = □"), [x, y] = n ? n.map(decimales) : [];
  if (!x || !y || x + y > 3) return null;
  return x + y === 2 ? "0,1 × 0,1, c’est 0,01 : des centièmes." : `${x === 1 ? "0,1 × 0,01" : "0,01 × 0,1"}, c’est 0,001 : des millièmes.`;
};
const RANGS_DEC = {1: ["dixième", "dixièmes", "0,1", "1", "unité"], 2: ["centième", "centièmes", "0,01", "0,1", "dixième"], 3: ["millième", "millièmes", "0,001", "0,01", "centième"]};
// Un décimal et un nombre qui n'a qu'un chiffre : son rang, son chiffre.
const unRang = t => {
  const m = t.match(new RegExp(`^(${NB}) ([+−]) (${NB})(?:/(10|100|1\u00a0000))? = □$`, "u"));
  if (!m) return null;
  const rang = m[4] ? String(v(m[4])).length - 1 : decimales(m[3]), k = arr(m[4] ? v(m[3]) : v(m[3]) * 10 ** rang);
  if (!rang || !RANGS_DEC[rang] || k < 1 || k > 9) return null;
  const ici = Math.floor(arr(v(m[1]) * 10 ** rang)) % 10, plus = m[2] === "+";
  return {plus, k, noms: RANGS_DEC[rang], ecrit: `${m[2]} ${m[3]}${m[4] ? `/${m[4]}` : ""}`, passe: plus ? ici + k > 9 : ici < k};
};
const fractionLibre = t => { // « 5/4 + 5/2 = □/4 » : celle qui change de parts.
  const n = lu(t, "#/# + #/# = □/#", "#/# − #/# = □/#");
  if (!n) return null;
  const [a, b, c, d, e] = n.map(v), [k, p] = b === e ? [c, d] : [a, b];
  return p !== e && e % p === 0 && (b === e || d === e) ? {k, p, e} : null;
};
const enPetitesParts = t => { const f = fractionLibre(t); return f && (f.k > 1 ? `1 ${H.fs(f.p)}, c’est ${H.qt(f.e / f.p, f.e)}. Et ${H.qt(f.k, f.p)} ?` : `1 ${H.fs(f.p)}, c’est combien de ${H.fp(f.e)} ?`); };
const rangsEntre = (de, a) => Math.round(Math.log10(a / de));
const rangs = k => (Math.abs(k) === 1 ? "d’un rang" : `de ${Math.abs(k)} rangs`);
const lettreDe = t => (t.match(/[𝑎𝑛𝑥𝑦]/u) || [""])[0];
const LETTRE = "[𝑎𝑛𝑥𝑦]";
const termesEnX = t => { const m = t.match(new RegExp(`^(−?)(\\d*)(${LETTRE}) ([+−]) (\\d*)\\3 = □\\3$`, "u")); return m && {neg: Boolean(m[1]), a: m[2], x: m[3], op: m[4], b: m[5]}; };
const queDesX = t => { const m = termesEnX(t); return m && (m.op === "+" ? `Que des ${m.x} : je les compte ensemble.` : `Que des ${m.x} : j’en ai ${m.a || 1}, j’en enlève ${m.b || 1}.`); };
const moinsX = t => { const m = termesEnX(t); return !m ? null : !m.a ? `${m.neg ? "−" : ""}${m.x}, c’est ${m.neg ? "−" : ""}1${m.x}.` : !m.b ? (m.op === "−" ? `− ${m.x}, c’est − 1${m.x}.` : `${m.x}, c’est 1${m.x}.`) : null; };
const partageEnX = t => { const m = t.match(new RegExp(`^(?:(\\d+)(${LETTRE}) = (${NB})|(${NB}) = (\\d+)(${LETTRE})) ;`, "u")); if (!m) return null; const k = m[1] || m[5], n = m[3] || m[4]; return `${k} fois ${m[2] || m[6]} font ${n} : je partage ${n} en ${k}.`; };
const pourX = t => { const m = t.match(new RegExp(`^Pour (${LETTRE}) = (−?\\d+) : (.*) = □$`, "u")); return m && {x: m[1], n: m[2], e: m[3], mis: m[2][0] === "−" ? `(${m[2]})` : m[2]}; };
const foisX = t => { const p = pourX(t), m = p && p.e.match(/(\d+)[𝑎𝑛𝑥𝑦](?!²)/u); return m && `${m[0]}, c’est ${p.n[0] === "−" ? "" : `${m[1]} fois ${p.x} : `}${m[1]} × ${p.mis}.`; };
const facteurCommun = t => {
  const m = t.match(new RegExp(`^((\\d+)${LETTRE}) [+−] (\\d+) = (?:(\\d+)\\(|□\\(((\\d+)${LETTRE}))`, "u"));
  return m && (m[4] ? `${m[4]} fois combien font ${m[1]} ? Et ${m[3]} ?` : `Combien de fois ${m[5]} font ${m[1]} ?`);
};
const carreDabord = t => {
  const p = pourX(t);
  if (!p) return null;
  let m = p.e.match(/^\((\d+)[𝑎𝑛𝑥𝑦]\)²$/u);
  if (m) return `La parenthèse d’abord : ${m[1]} × ${p.mis}, puis le carré.`;
  m = p.e.match(/^(\d*)[𝑎𝑛𝑥𝑦]²(?: ([+−] \d+))?$/u);
  return m && (m[1] || m[2]) ? `Le carré d’abord : ${p.mis}²${m[1] ? `, puis × ${m[1]}` : ""}${m[2] ? `, puis ${m[2]}` : ""}.` : null;
};
const puissanceDe = t => {
  const f = t.match(/^f\(𝑥\) = (.*) ; image de (−?\d+) : □$/u), p = f ? {x: "𝑥", n: f[2], e: f[1]} : pourX(t);
  if (!p) return null;
  const oppose = p.e.includes(`(−${p.x})`), m = p.e.match(/[𝑎𝑛𝑥𝑦]\)?([²³])/u);
  if (!m) return null;
  const n = v(p.n) * (oppose ? -1 : 1), un = n < 0 ? `(${fmt(n)})` : fmt(n);
  return `Avec ${p.x} = ${p.n}, ${oppose ? `(−${p.x})` : p.x}${m[1]}, c’est ${Array(m[1] === "²" ? 2 : 3).fill(un).join(" × ")}.`;
};
const facteursBarres = t => {
  const m = t.match(new RegExp(`^(\\d*)(${LETTRE})([${SUP}]*) ÷ \\(?(\\d*)\\2([${SUP}]*)\\)?(?: =|$)`, "u"));
  if (!m) return null;
  const e = s => (s ? Number([...s].map(c => SUP.indexOf(c)).join("")) : 1), [haut, bas] = [e(m[3]), e(m[5])];
  return `${m[4] ? `Je divise ${m[1]} par ${m[4]}, puis je` : "Je"} barre ${bas} facteur${bas > 1 ? "s" : ""} ${m[2]} sur ${haut}.`;
};
const dansLesDeuxTables = t => { const n = lu(t, "#/# + #/# = □/□", "#/# − #/# = □/□"); return n && n[1] !== n[3] ? `Je cherche un nombre dans les deux tables : celle de ${n[1]} et celle de ${n[3]}.` : null; };
const PAR_ONGLET = {
  "A1-3": [["Droite", t => { const n = lu(t, "# + □ = #", "□ + # = #") || (lu(t, "# = # + □", "# = □ + #") || []).slice().reverse(); return n.length && v(n[0]) < 10 && v(n[1]) > 10 ? `De ${n[0]} à 10, puis de 10 à ${n[1]}.` : null; }],
    ["Perles", t => { const n = lu(t, "# − □ = #"); return n && `J’ai ${n[0]} perles. J’enlève des perles jusqu’à ${n[1]}.`; }]],
  "A2-1": [["En ligne", completerDix]],
  "A2-6": [["Jetons", () => "Touche la boîte pour la remplir. Combien de jetons as-tu posés ?"], ["Droite", t => { const n = lu(t, "# + □ = #"); return n && `De ${n[0]} à ${n[1]}, il manque combien ?`; }]],
  "A3-1": [["Perles Tableau", t => { const n = lu(t, "# + # = □"), [petit, grand] = n ? n.map(v).sort((x, y) => x - y) : []; return petit < 10 && grand % 10 === 0 ? `${grand}, c’est ${dizainesDe(grand / 10)}. ${petit}, c’est ${unites(petit)}.` : null; }]],
  "A3-2": [["Tableau", t => { const n = v((lu(t, "# − # = □", "# + # = □") || [0])[0]), u = n % 10; return n >= 100 ? `${n}, c’est ${dizainesDe((n - u) / 10)}${u ? ` et ${unites(u)}` : ""}.` : null; }]],
  "A10-1": [["Perles Jetons Tableau", t => { const n = lu(t, "# + # = □"), u = n && v(n[0]) % 10; return u && v(n[1]) < 10 ? `${unites(u)}, et encore ${n[1]}.` : null; }]],
  "A10-3": [["Perles", t => { const n = lu(t, "# + # = □"); return n && v(n[0]) < 100 && v(n[0]) % 10 ? `${n[0]} : combien pour finir la rangée ?` : null; }]],
  "A11-2": [["Jetons", t => { const n = lu(t, "# − # = □"); return n && v(n[0]) % 10 === 0 ? "J’échange une dizaine contre 10 unités." : null; }]],
  "M4-3": [["Points", t => { const n = lu(t, "# × # = □"); return n && n.includes("1") && !n.includes("0") ? `${n[0]} fois ${n[1]} point${v(n[1]) > 1 ? "s" : ""} : je compte les points.` : null; }]],
  "M4-7": [["Bande", (t, i, p) => { const m = String(p || "").match(/ \+ \d+ × (\d+)\.$/); return m && `D’une case à l’autre, j’ajoute ${m[1]}.`; }]],
  "M4-8": [["Bande", () => "D’une case à l’autre, j’ajoute 10."]],
  "M1-5": [["Barres", t => { const n = lu(t, "double de # = □", "2 × # = □"), x = n && v(n[0]); return x && x % 10 === 0 && x < 100 ? `${dizainesDe(x / 10)}, et encore ${dizainesDe(x / 10)}.` : null; }]],
  "M1-12": [["Barres", t => { const n = lu(t, "double de # = □", "2 × # = □"), x = n && v(n[0]), r = x >= 1000 ? 1000 : 100; return x > 100 && x % r ? `${fmt(x)}, c’est ${fmt(x - x % r)} + ${fmt(x % r)} : je double chaque morceau.` : null; }]],
  "O1-1": [["Barres", t => { const n = lu(t, "La différence entre # et # = □"); return n && `La différence, c’est l’écart entre ${n[0]} et ${n[1]}.`; }]],
  "C3-1": [["Barres", t => { const n = lu(t, "# − # = □ ÷ #"); return n && `Je calcule ${n[0]} − ${n[1]} : c’est une part. Il y en a ${n[2]}.`; }]],
  "C3-2": [["Barres", t => { const n = lu(t, "# + # = # + □"), d = n && v(n[2]) - v(n[0]); return d ? `De ${n[0]} à ${n[2]}, combien de ${d > 0 ? "plus" : "moins"} ? L’autre part a cela de ${d > 0 ? "moins" : "plus"}.` : null; }]],
  "D1-2": [["Colorier Carré", () => "Une bande, c’est 1 dixième. Un petit carré, c’est 1 centième."],
    ["Tableau", t => { const n = lu(t, "# + #/100 = □", "#/100 = □", "#/10 + #/100 = □"), k = n && n[n.length - 1]; return k && v(k) < 10 ? `${k} centième${v(k) > 1 ? "s" : ""} : le ${k} va au rang des centièmes.` : null; }]],
  "D4-1": [["Jetons", t => { const r = unRang(t); return !r || r.passe ? null : r.plus ? `${r.k === 1 ? "Un" : r.k} ${r.noms[r.k > 1 ? 1 : 0]} de plus : ${r.k === 1 ? "un jeton" : `${r.k} jetons`} ${r.noms[2]}.` : `${r.k === 1 ? "Un" : r.k} ${r.noms[r.k > 1 ? 1 : 0]} de moins : j’enlève ${r.k === 1 ? "un jeton" : `${r.k} jetons`} ${r.noms[2]}.`; }]],
  "D4-2": [["Tableau", t => { const r = unRang(t); return r && !r.passe ? `${r.ecrit} : seul le chiffre des ${r.noms[1]} change.` : null; }]],
  "D4-3": [["Jetons", t => { const r = unRang(t); return r && r.plus && r.passe ? `Dix jetons ${r.noms[2]} font ${r.noms[3]} : j’échange.` : null; }],
    ["En ligne", t => { const r = unRang(t); return r && r.plus && r.passe ? `10 ${r.noms[1]} font 1 ${r.noms[4]}.` : null; }]],
  "D8-1": [["Barres", t => { const n = v((lu(t, "# ÷ 2 = □", "moitié de # = □", "2 × □ = #") || [0])[0]); return n % 2 !== 1 ? null : n === 1 ? "1, c’est 10 dixièmes : j’en prends la moitié." : `${n}, c’est ${n - 1} + 1. Et 1, c’est 10 dixièmes : je prends la moitié de chaque morceau.`; }]],
  "D2-4": [["Glisser Tableau", t => (/× □$/.test(t) && /,/.test(t) ? "De combien de rangs montent les chiffres ?" : "Les chiffres sont montés : je les redescends.")]],
  "D10-2": [["Tableau", t => {
    let n = lu(t, "# × # = □");
    if (n) { const [a, b] = n.map(v), k = a >= 10 && b < 10 ? a : b, r = rangsEntre(1, k); return r ? `× ${fmt(k)} : le 1 ${r > 0 ? "monte" : "descend"} ${rangs(r)}.` : null; }
    n = lu(t, "# × □ = #") || (lu(t, "□ × # = #") || [])[0] && lu(t, "□ × # = #");
    if (!n) { const m = t.match(new RegExp(`^(1|1/(${NB})) = (${NB}) × 1/□$`, "u")); n = m && [m[3], m[2] ? String(1 / v(m[2])).replace(".", ",") : "1"]; }
    const r = n && rangsEntre(v(n[0]), v(n[1]));
    return r ? `Le 1 ${r > 0 ? "monte" : "descend"} ${rangs(r)} : c’est × combien ?` : null;
  }]],
  "D11-2": [["En ligne", t => { const n = lu(t, "# × # = □"), k = n && n.findIndex(x => decimales(x)); return n && k >= 0 && !decimales(n[1 - k]) ? `Je calcule ${n.map((x, j) => (j === k ? fmt(arr(v(x) * 10 ** decimales(x))) : x)).join(" × ")}, puis × ${fmt(10 ** -decimales(n[k]))}.` : null; }]],
  "D12-1": [["En ligne", dixiemeDeDixieme]],
  "D14-2": [["En ligne", dixiemeDeDixieme]],
  "D14-3": [["Colorier Carrés", t => { const n = lu(t, "# − # = □", "# + # = □"), c = n && n.find(x => decimales(x) === 1); return !n ? null : c && n.some(x => decimales(x) === 2) ? `${c}, c’est ${c}0.` : n.every(x => decimales(x)) ? `${/−/.test(t) ? "Je soustrais" : "J’ajoute"} rang par rang.` : null; }]],
  "D15-2": [["Flèches", (t, i) => (i && i.outil === "fois-fraction" ? `Je multiplie le numérateur et le dénominateur par ${fmt(i.k)}.` : null)]],
  "D16-1": [["Arrondis", t => { const m = t.match(new RegExp(`= (${NB}), donc `, "u")); return m ? `Les chiffres sont ${m[1]}. L’arrondi me dit où va la virgule.` : /est proche de/.test(t) ? "Je multiplie les arrondis, puis je choisis le plus proche." : null; }]],
  "F1-2": [["Bandes Barre", (t, i, p, nom) => {
    const m = t.match(/(\d+|□)\/([24])(?!\d)/); // (Des millièmes : pas de bandes.)
    return !m || /\/(10|100|1\u00a0000)(?!\d)/.test(t) ? null : `${toutesParts(Number(m[2]))}${nom === "Barre" && Number(m[1]) > Number(m[2]) ? ` Et ${H.qt(Number(m[1]), Number(m[2]))} ?` : ""}`;
  }], ["Carré", t => (/\/[24](?!\d)/.test(t) && !/\/(10|100|1\u00a0000)(?!\d)/.test(t) ? "Un carré entier, c’est 1." : null)]],
  "F1-3": [["Bandes", () => "5 fois 1/5 font 1."], ["Flèches", (t, i) => { if (!i || i.outil !== "fois-fraction") return null; const [de, a] = [i.gauche[1], i.droite[1]]; return i.op === "×" ? `${de} fois combien font ${fmt(a)} ? Pareil au numérateur.` : `De ${fmt(de)} à ${a}, c’est ÷ combien ? Pareil au numérateur.`; }]],
  "F2-2": [["Bandes Barre", t => (/^1 − 1\/4/.test(t) && /□$/.test(t) ? "1, c’est combien de quarts ?" : /\/2/.test(t) ? "2 quarts font 1 demi." : /□$/.test(t) && !/[/]□$/.test(t) || /(^|= )1( |$)/.test(t) && !/\/□/.test(t) ? "4 quarts font 1." : /\/□/.test(t) ? null : "Que des quarts : je les compte ensemble.")]],
  "F5-2": [["Bandes Barre", t => { let n = lu(t, "# + #/# = □/#"); if (n) return entierEnParts(v(n[0]), v(n[2])); n = lu(t, "□ < #/# < □"); return n && toutesParts(v(n[1])); }]],
  "F6-2": [["Barre", t => {
    const m = t.match(/^(\d+|□)\/(\d+|□) = (\d+|□)\/(\d+|□)$/); if (!m) return null;
    const x = m.slice(1).map(Number), k = x[0] && x[2] ? x[0] / x[2] : x[1] / x[3], r = k > 1 ? k : 1 / k;
    return Number.isInteger(arr(r)) && r > 1 ? `${arr(r)} petites parts font 1 grande part.` : null;
  }], ["Flèches", (t, i) => parFleches(i, true)]],
  "F6-3": [["Flèches", (t, i) => parFleches(i)]],
  "F6-4": [["Flèches", (t, i) => parFleches(i)]],
  "F7-1": [["En ligne", t => { const n = lu(t, "#/# = □/□"); return n && H.pgcd(v(n[0]), v(n[1])) > 1 ? `${n[0]} et ${n[1]} sont dans la même table : laquelle ?` : null; }]],
  "F8-3": [["Barre", t => {
    let n = lu(t, "# − #/# = □/#", "# + #/# = □/#"); if (n) return entierEnParts(v(n[0]), v(n[2]));
    n = lu(t, "#/# − # = □/#", "#/# + # = □/#"); if (n) return entierEnParts(v(n[2]), v(n[1]));
    n = lu(t, "#/# − #/# = □/#", "#/# + #/# = □/#");
    return n && n[1] === n[3] ? `Que des ${H.fp(v(n[1]))} : ${/−/.test(t) ? `j’en ai ${n[0]}, j’en enlève ${n[2]}.` : "je les compte ensemble."}` : null;
  }]],
  "F9-2": [["Bandes Barre", enPetitesParts], ["Flèches", t => { const f = fractionLibre(t); return f && `Des ${H.fp(f.p)} en ${H.fp(f.e)} : × ${f.e / f.p} au numérateur et au dénominateur.`; }]],
  "F10-1": [["Bandes", t => { const n = lu(t, "#/# + #/# = □/#", "#/# − #/# = □/#"); return n && `Je coupe en parts de la même taille : des ${H.fp(v(n[4]))}.`; }],
    ["Mur", t => { const n = lu(t, "#/# + #/# = □/#", "#/# − #/# = □/#"); return n && `Combien de ${H.fp(v(n[4]))} dans ${H.qt(v(n[0]), v(n[1]))} ? Dans ${H.qt(v(n[2]), v(n[3]))} ?`; }]],
  "F10-2": [["Multiples", dansLesDeuxTables], ["Flèches", t => {
    const n = lu(t, "#/# + #/# = □/#", "#/# − #/# = □/#"); if (!n) return null;
    const [, b, , d, e] = n.map(v), k = [e / b, e / d].filter(x => x !== 1);
    return !k.every(Number.isInteger) || !k.length ? null : k.length === 1 ? `× ${k[0]} au dénominateur : pareil au numérateur.` : `× ${k[0]} et × ${k[1]} aux dénominateurs : pareil aux numérateurs.`;
  }]],
  "F11-1": [["Bandes Barre", t => { const n = lu(t, "# × #/# = □/#"); return n && `${n[0]} fois ${H.qt(v(n[1]), v(n[2]))} : combien de ${H.fp(v(n[2]))} ?`; }]],
  "F11-2": [["Barre", t => {
    let n = lu(t, "#/# = □", "# ÷ # = □/□"); if (n) return `Je partage ${n[0]} en ${n[1]}.`;
    n = lu(t, "□/# = #"); if (n) return `${n[0]} parts de ${n[1]} : combien en tout ?`;
    n = lu(t, "# × #/# = □"); if (n && n[0] === n[2]) return `${n[1]} partagé en ${n[2]}, puis je reprends les ${n[2]} parts.`;
    n = lu(t, "#/# × # = □"); return n && n[1] === n[2] ? `${n[0]} partagé en ${n[1]}, puis je reprends les ${n[1]} parts.` : null;
  }]],
  "F15-2": [["Multiples", dansLesDeuxTables]],
  "F15-3": [["Étapes", t => (!/−/.test(t) ? null : /÷/.test(t) ? "D’abord le signe, puis × l’inverse." : /×/.test(t) ? "D’abord le signe : je compte les −." : null)]],
  "H1-8": [["Droites Horloge", t => (/^(15|45) min = □ h$/.test(t) ? "Un quart d’heure, c’est un quart de 1." : null)]],
  "M10-1": [["En ligne", t => { const n = lu(t, "# × # × # = □"); return n && n.includes("2") && n.includes("5") ? "2 et 5 vont bien ensemble : je commence par eux." : null; }]],
  "M10-2": [["En ligne", t => { const n = lu(t, "# × # × # = □"); return n && n.includes("25") && n.includes("4") ? "25 et 4 vont bien ensemble : je commence par eux." : null; }]],
  "N1-1": [["Tableau", () => "Je compare rang par rang, en partant de la gauche."]],
  "N1-7": [["Tableau", t => { const n = lu(t, "# □ #"); return n && n.some(x => /,\d*0$/.test(x)) && v(n[0]) === v(n[1]) ? "Un 0 à la fin ne change pas le nombre." : null; }]],
  "P1-1": [["Droites", t => { let n = lu(t, "# % = □"); if (n) return `100 %, c’est 1. Et ${n[0]} % ?`; n = lu(t, "# = □ %"); return n && `1, c’est 100 %. Et ${n[0]} ?`; }], ["Flèches", (t, i) => memesFleches(i)]],
  "P1-2": [["Carré Droites", t => {
    let n = lu(t, "# % = □"); if (n && v(n[0]) > 100) return `100 %, c’est 1. Il y a ${fmt(v(n[0]) - 100)} % de plus.`;
    n = lu(t, "# = □ %"); if (n && v(n[0]) > 1) return `1, c’est 100 %. Il y a ${fmt(v(n[0]) - 1)} de plus.`;
    n = lu(t, "# % = □/#"); if (n && UNE_PART[n[1]]) return `${UNE_PART[n[1]]}, c’est ${fmt(100 / v(n[1]))} %. Et ${n[0]} % ?`;
    n = lu(t, "#/# = □ %"); if (n && n[0] === "1") return `100 %, c’est tout. Et ${n[1] === "2" ? "la moitié" : `un ${H.fs(v(n[1]))}`} ?`;
    if (n && UNE_PART[n[1]]) return `${UNE_PART[n[1]]}, c’est ${fmt(100 / v(n[1]))} %. Et ${H.qt(v(n[0]), v(n[1]))} ?`;
    n = lu(t, "# = □/#"); return n && UNE_PART[n[1]] ? `${UNE_PART[n[1]]}, c’est ${fmt(1 / v(n[1]))}. Et ${n[0]} ?` : null;
  }]],
  "P1-4": [["Carré", t => { let n = lu(t, "#/# = □ %"); if (n) return `100 petits carrés, c’est 100 %. J’en colorie ${n[0] !== "1" ? H.qt(v(n[0]), v(n[1])) : n[1] === "2" ? "la moitié" : `un ${H.fs(v(n[1]))}`}.`; n = lu(t, "# % = #/□"); return n && `100 petits carrés, c’est 100 %. J’en colorie ${n[0]}.`; }]],
  "P2-2": [["Barre", t => { const n = lu(t, "# % de # = □"); return n && `1 %, c’est 1 part quand je partage en 100.${n[0] === "1" ? "" : ` J’en prends ${n[0]}.`}`; }]],
  "P3-1": [["Barre", t => { const n = lu(t, "# % de # = □"), p = n && v(n[0]); return !p || [25, 50, 75].includes(p) ? null : p % 5 ? `D’abord 1 % de ${n[1]}. Puis j’en prends ${p}.` : p % 10 === 0 ? `Combien de fois 10 % pour faire ${p} % ?` : p % 10 === 5 && p > 10 ? `${p} %, c’est ${p - 5} % et encore 5 %.` : null; }]],
  "P3-2": [["Flèches", t => { const n = lu(t, "# = □ % de #"); return n && `J’écris ${n[0]}/${n[1]}. Je cherche la même fraction sur 100.`; }], ["Barre", t => { const n = lu(t, "# = □ % de #", "# = □/100 × #"), p = n && arr(100 * v(n[0]) / v(n[1])); return !p || [25, 50, 75].includes(p) ? null : p % 10 === 0 ? `Combien de fois 10 % pour arriver à ${n[0]} ?` : p % 10 === 5 && p > 10 ? `Combien de fois 10 % sans dépasser ${n[0]} ? Et le reste ?` : null; }]],
  "P3-3": [["Flèches", t => { const n = lu(t, "#/# = #/□", "#/# = □/#"); return n && H.pgcd(v(n[0]), v(n[1])) > 1 ? `Je simplifie d’abord ${n[0]}/${n[1]}.` : null; }]],
  "P4-1": [["Barre", t => { let n = lu(t, "Hausse de # % : × □"); if (n) return `Je garde les 100 % du départ, et j’ajoute ${n[0]} %.`; n = lu(t, "Baisse de # % : × □"); if (n) return `Des 100 % du départ, j’enlève ${n[0]} %.`; n = lu(t, "× # : hausse de □ %", "× # : baisse de □ %"); return n && `× ${n[0]}, c’est ${fmt(v(n[0]) * 100)} %. Au départ, c’était 100 %.`; }]],
  "P7-1": [["Droites", t => {
    const q = droitesProp(t);
    if (q) return v(q.b) === 1.5 * v(q.a) ? `${q.b} ${q.de}, c’est ${q.a} ${q.de} et encore la moitié de ${q.a} ${q.de}.` : foisDroites(t);
    const m = t.match(new RegExp(`^(${NB}) (\\S+) → ${NB} (\\S+) ; (${NB}) \\2 → ${NB} \\3 ; (${NB}) \\2 → □ \\3$`, "u"));
    return m && v(m[1]) + v(m[4]) === v(m[5]) ? `${m[5]} ${m[2]}, c’est ${m[1]} ${m[2]} + ${m[4]} ${m[2]} : j’ajoute aussi les ${({"€": "prix", "L": "litres", "kg": "kilos"})[m[3]] || "autres nombres"}.` : null;
  }]],
  "P7-2": [["Droites", pourUn]],
  "P7-3": [["Droites", foisDroites]],
  "P8-1": [["Flèches", t => { const n = lu(t, "# : # = # : □"); return !n ? null : v(n[2]) < v(n[0]) ? "Je divise les deux nombres par le même nombre." : "Je multiplie les deux nombres par le même nombre."; }]],
  "E1-1": [["Taches Barre", partageEnX]],
  "E1-3": [["Étapes", t => { const m = t.match(new RegExp(`^\\d+(${LETTRE})(?: \\+ \\d+)? = (\\d*)\\1 \\+ \\d+ ;`, "u")); return m && `J’enlève ${m[2] || 1}${m[2] ? "" : " "}${m[1]} de chaque côté : il n’y en a plus à droite.`; }]],
  "L1-1": [["Barre Étapes", foisX]],
  "L1-2": [["Étapes", carreDabord]],
  "L1-3": [["Étapes", foisX]],
  "L1-4": [["Étapes", puissanceDe]],
  "L2-1": [["Tuiles", queDesX], ["En ligne", queDesX]],
  "L2-3": [["Tuiles Tableau", facteurCommun]],
  "L2-4": [["En ligne", t => { const m = termesEnX(t); return m && m.op === "+" && m.a && m.b && !m.neg ? `${m.a}${m.x} et ${m.b}${m.x} : je compte les ${m.x}, ${m.x} reste ${m.x}.` : null; }]],
  "L2-6": [["Tuiles", moinsX], ["En ligne", moinsX]],
  "L2-10": [["Étapes", facteursBarres]],
  "L3-2": [["Barres", t => (new RegExp(`${LETTRE}.*/|/.*${LETTRE}`, "u").test(t) ? `${/ − /.test(t) ? "J’enlève" : "J’ajoute"} des parts de même taille.` : null)]],
  "R1-1": [["Droite", t => (/^l’opposé/.test(t) ? "À la même distance de 0, de l’autre côté." : surLaDroite(t))], ["Jetons", jetonsOpposes]],
  "R2-1": [["Droite", t => (lu(t, "−# + (−#) = □") ? devantParenthese(t) : surLaDroite(t))]],
  "R2-2": [["Droite", t => (/ − \(/.test(t) ? devantParenthese(t) : null)]],
  "R3-1": [["Droite", t => (/ − \(/.test(t) ? devantParenthese(t) : null)]],
  "R4-2": [["Droite", t => {
    let n = lu(t, "~ − □ = ~"); if (n) return v(n[1]) > v(n[0]) ? "J’avance alors que je soustrais : le nombre est négatif." : "Je recule : le nombre est positif.";
    n = lu(t, "□ − # = ~"); return n && `J’ai reculé de ${n[0]} pour arriver à ${n[1]} : j’avance de ${n[0]} pour revenir.`;
  }]],
  "R5-1": [["Les signes", () => LES_SIGNES]],
  "R5-2": [["Les signes", t => { if (!/□.* = /.test(t)) return LES_SIGNES; return `Le résultat est ${/= −/.test(t) ? "négatif" : "positif"} : combien faut-il de − ?`; }]],
  "R5-3": [["Les signes", () => "Nombre pair de − : positif. Impair : négatif."]],
  "R6-1": [["Droite", t => (/ − \(/.test(t) ? devantParenthese(t) : surLaDroite(t))], ["Jetons", t => (/ − /.test(t) ? jetonsEnleves(t) : null)], ["Les signes", () => LES_SIGNES]],
  "X1-3": [["Cube", t => { let n = lu(t, "# au cube = □", "#³ = □", "Le cube de # = □"); if (n) return `${n[0]} au cube : trois facteurs, ${H.rep(v(n[0]), 3)}.`; n = lu(t, "# = □³"); return n && `Trois facteurs pareils qui font ${n[0]} : lesquels ?`; }],
    ["Toucher Étapes", t => { const n = t.match(/^\d+ × \d+[²³] ([+−]) \d+ = □$/); return n && `La puissance d’abord, puis le ×, puis le ${n[1]}.`; }]],
  "X3-2": [["Droite", t => { const n = lu(t, "□ < √# < □"), r = n && Math.floor(Math.sqrt(v(n[0]))); return r ? `√${n[0]} est entre √${r * r} et √${(r + 1) ** 2}.` : null; }]],
  "X4-2": [["Tableau", t => (/= □$/.test(t) ? "L’exposant dit de combien de rangs montent les chiffres." : "De combien de rangs montent les chiffres ?")]],
  "X5-1": [["Escalier", t => { if (/10/.test(t)) return "À chaque marche, je divise par 10."; const m = t.match(/^(\d+)⁰ = □$/); return m && `À chaque marche, je divise par ${m[1]}.`; }]],
  "X6-1": [["Étapes", t => {
    if (/× 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+ = □ × 10\^□$/.test(t)) return "Un seul chiffre avant la virgule, puis je corrige l’exposant.";
    let n = lu(t, "# = □ × 10^□"); if (n) return `Un seul chiffre avant la virgule, puis ${v(n[0]) < 1 ? "÷" : "×"} 10 combien de fois ?`;
    n = t.match(/× 10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+) = □$/); if (!n) return null;
    const k = Number([...n[2]].map(c => SUP.indexOf(c)).join("")); return k ? `Exposant ${n[1] ? "−" : ""}${k} : les chiffres ${n[1] ? "descendent" : "montent"} ${rangs(k)}.` : null;
  }]],
  "C2-5": [["Toucher Étapes", t => (/\d [+−] \d+\)/.test(t) ? "La parenthèse, puis la puissance, puis ×, puis + et −." : "La puissance d’abord, puis × et ÷, puis + et −.")]],
  "Q1-5": [["Parabole", t => (/sommet/.test(t) ? "Le sommet est là où le carré vaut 0." : null)]],
  "V1-1": [["Courbe", () => "Ce qui monte, divisé par ce qui avance."]],
  "W1-3": [["Quadrillage", t => (/r² = □$/.test(t) ? "Pythagore : je calcule la distance au carré." : null)]]
};
// `onglet` : son nom ; `image` : son dessin ; `phrase` : celle d'avant.
function phraseOnglet(cle, texte, onglet, image = null, phrase = null) {
  // (Les espaces insécables ne servent qu'aux milliers : « 1 000 ».)
  const t = String(texte).replace(/(^|\D)\u00a0/g, "$1 ").replace(/\u00a0(?!\d{3})/g, " ");
  for (const [noms, dire] of PAR_ONGLET[cle] || []) {
    if (!(noms === onglet || !noms.startsWith("Les ") && !noms.startsWith("En ") && noms.split(" ").includes(onglet))) continue;
    const dite = dire(t, image, phrase, onglet);
    if (dite) return dite;
  }
  return null;
}
const API = { RAPPELS_METHODE, phraseCP, phraseOnglet, PAR_ONGLET, remplirModele: remplir, formeDe: forme, DONNEES };
if (typeof module === "object" && module.exports) module.exports = API; else racine.MATHSGO_DEFI_CALCUL_RAPPELS = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
