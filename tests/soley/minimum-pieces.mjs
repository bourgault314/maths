/* Le plus petit nombre de pièces de chaque niveau de Solèy (23/12/2026).
 *
 * Le 3e petit soleil dit « réussis avec au plus N pièces », et N = la taille de `sol`.
 * Si `sol` n'est pas la solution la plus courte, il se gagne trop facilement : cinq
 * niveaux étaient dans ce cas (audit du 23/12). Ce script cherche, pour chaque niveau,
 * le minimum de pièces qui gagne en ramassant TOUS les fruits, et le fige dans
 * `minimum-pieces.json` avec l'empreinte du plateau ; tests/soley-verrous.test.mjs
 * compare à `sol`.
 *
 *   node tests/soley/minimum-pieces.mjs            cherche les niveaux nouveaux ou retouchés
 *   node tests/soley/minimum-pieces.mjs --tout     recommence tout
 *   --delai 120    secondes au plus par niveau (120 par défaut)
 *   --niveau "…"   un seul niveau
 *
 * MÉTHODE : on épuise toutes les façons de gagner avec MOINS de pièces que `sol`.
 * Chaque configuration est vue une seule fois, sans rien garder en mémoire : on prend
 * le premier rayon pas encore décidé et on choisit « rien dessus » ou « telle pièce à
 * telle case, rien avant ». Une case servie à une mauvaise valeur arrête la branche.
 * La physique est simulate() du vrai moteur. On ne compte que les solutions où chaque
 * pièce reçoit un rayon qu'elle accepte (les autres pièces ne feraient que barrer).
 * `prouve: false` : le délai est passé, le minimum affiché est celui de `sol`, sans preuve.
 */
import fs from "node:fs";
import vm from "node:vm";
import { pathToFileURL } from "node:url";
import { createGameContext } from "./solveur-etalon.mjs";
import { empreinte, cle } from "./figer-difficulte.mjs";

export const FICHIER_MIN = new URL("./minimum-pieces.json", import.meta.url);

const SRC = String.raw`
function minimumPieces(i, plafond, delaiMs, compter){
  /* compter : on compte les victoires en EXACTEMENT « plafond » pièces, fruits ou non */
  cur=i;
  const L=LV[i], debut=Date.now(), occ=new Set();
  L.suns.forEach(s=>occ.add(s.x+","+s.y)); L.rocks.forEach(r=>occ.add(r[0]+","+r[1]));
  L.targets.forEach(t=>occ.add(t.x+","+t.y)); L.fruits.forEach(f=>occ.add(f[0]+","+f[1]));
  (L.gates||[]).forEach(g=>occ.add(g.x+","+g.y)); (L.fixed||[]).forEach(f=>occ.add(f[1]+","+f[2]));
  const cles=[], defs=[], reste=[];
  L.tools.forEach(d=>{ const k=JSON.stringify(d); let j=cles.indexOf(k);
    if(j<0){ j=cles.length; cles.push(k); defs.push(d); reste.push(0); } reste[j]++; });
  const placed={}, vide=new Map(), fini=new Set();
  state.placed=placed;
  const fixes={}; (L.fixed||[]).forEach(f=>{ fixes[f[1]+","+f[2]]=f[0]; });
  let K=plafond, vus=0, stop=false, trouve=null, gagnes=0;
  /* LUMIÈRE RESTANTE : ce qui n'est pas encore décidé (rayons ouverts, lentilles qui
     attendent), multiplié par les loupes encore en boîte, doit couvrir les cases pas
     encore servies. Majorant : un rayon et sa suite peuvent être comptés deux fois,
     jamais oubliés. */
  function assezDeLumiere(sim){
    const servies=new Set(); let reste_=0, fois=1;
    for(const g of sim.segs){
      const dx=Math.sign(g.x2-g.x1), dy=Math.sign(g.y2-g.y1), d=dy<0?0:dx>0?1:dy>0?2:3;
      const v=g.val[0]/g.val[1];
      if(!fini.has(Math.round(g.x1)+","+Math.round(g.y1)+","+d)) reste_+=v;
      else if(g.targetIndex>=0) servies.add(g.targetIndex);
      else { const p=placed[Math.round(g.x2)+","+Math.round(g.y2)]||fixes[Math.round(g.x2)+","+Math.round(g.y2)];
        if(p&&p.t!==undefined?p.t==="m":p&&p.def.t==="m") reste_+=v; }
    }
    defs.forEach((d,j)=>{ if(d.t==="x2") fois*=2**reste[j]; if(d.t==="x3") fois*=3**reste[j]; });
    for(const c in placed) if(placed[c].def.t==="x2") fois*=2; else if(placed[c].def.t==="x3") fois*=3;
    for(const c in fixes) if(fixes[c].t==="x2") fois*=2; else if(fixes[c].t==="x3") fois*=3;
    let besoin=0; L.targets.forEach((t,j)=>{ if(!servies.has(j)) besoin+=t.need[0]/t.need[1]; });
    return reste_*fois>=besoin-1e-9;
  }
  function rec(k){
    if(stop) return;
    if((++vus&1023)===0&&Date.now()-debut>delaiMs){ stop=true; return; }
    const sim=simulate();
    let s=null, ks="", dir=0;
    for(const g of sim.segs){
      const dx=Math.sign(g.x2-g.x1), dy=Math.sign(g.y2-g.y1), d=dy<0?0:dx>0?1:dy>0?2:3;
      const c=Math.round(g.x1)+","+Math.round(g.y1)+","+d;
      if(!fini.has(c)){ s=g; ks=c; dir=d; break; }
    }
    if(!s){
      if(!sim.win||(!compter&&sim.fruits.size<L.fruits.length)) return;
      for(const c in placed) if(!sim.flows[c]||!sim.flows[c].ins.length) return;
      if(compter){ if(k===K) gagnes++; return; }
      trouve={pieces:k, plan:Object.keys(placed).map(c=>c+" "+JSON.stringify(placed[c].def))};
      K=k-1;                                       /* on ne cherche plus que mieux */
      return;
    }
    const cases=[]; let x=Math.round(s.x1), y=Math.round(s.y1);
    for(;;){
      x+=DX[dir]; y+=DY[dir];
      if(x<0||y<0||x>=L.cols||y>=L.rows) break;
      if((x-s.x2)*DX[dir]+(y-s.y2)*DY[dir]>1e-9) break;
      const c=x+","+y; if(!occ.has(c)&&!placed[c]) cases.push(c);
    }
    if(!assezDeLumiere(sim)) return;
    fini.add(ks);
    if(!(s.targetIndex>=0&&!feq(s.val,L.targets[s.targetIndex].need))){
      cases.forEach(c=>vide.set(c,(vide.get(c)||0)+1));
      rec(k);
      cases.forEach(c=>vide.set(c,vide.get(c)-1));
    }
    let q=0;
    for(;q<cases.length&&!stop&&k<K;q++){
      const c=cases[q];
      if(!vide.get(c)) for(let j=0;j<defs.length&&k<K;j++){
        if(!reste[j]) continue;
        /* une pièce qui n'accepte pas CE rayon le barre ; un autre devra l'allumer */
        reste[j]--; placed[c]={def:defs[j],ti:0};
        rec(k+1);
        delete placed[c]; reste[j]++;
      }
      vide.set(c,(vide.get(c)||0)+1);
    }
    while(q>0){ q--; vide.set(cases[q],vide.get(cases[q])-1); }
    fini.delete(ks);
  }
  if(K>=0) rec(0);
  state.placed={};
  return {trouve, gagnes, epuise:!stop, vus, s:Math.round((Date.now()-debut)/100)/10};
}`;

/* { min, prouve } d'un niveau ; `plan` quand on a trouvé plus court que `sol` */
export function chercher(ctx, i, delai) {
  if (!vm.runInContext("typeof minimumPieces", ctx).includes("function")) vm.runInContext(SRC, ctx);
  const par = vm.runInContext(`LV[${i}].sol.length`, ctx);
  const r = vm.runInContext(`minimumPieces(${i}, ${par - 1}, ${delai * 1000})`, ctx);
  return { min: r.trouve ? r.trouve.pieces : par, prouve: r.epuise, plan: r.trouve ? r.trouve.plan : null, vus: r.vus, s: r.s };
}

/* Le nombre de montages à essayer pour UNE victoire, en s'arrêtant à la victoire la plus
   courte et sans demander les fruits : { pieces, essais } ou null si le délai passe.
   R (figer-difficulte.mjs) explore toute la boîte ; depuis les fruits difficiles
   (23/12/2026), une boîte contient plusieurs pièces qui ne servent qu'au fruit, et R
   explose sur des niveaux qui se gagnent en trois ou quatre pièces. */
export function victoireCourte(ctx, i, delai) {
  if (!vm.runInContext("typeof minimumPieces", ctx).includes("function")) vm.runInContext(SRC, ctx);
  const par = vm.runInContext(`LV[${i}].sol.length`, ctx);
  for (let k = 1; k <= par; k++) {
    const r = vm.runInContext(`minimumPieces(${i}, ${k}, ${delai * 1000}, true)`, ctx);
    if (!r.epuise) return null;
    if (r.gagnes) return { pieces: k, essais: Math.round(r.vus / r.gagnes) };
  }
  return null;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const val = (n) => { const k = process.argv.indexOf(n); return k < 0 ? null : process.argv[k + 1]; };
  const tout = process.argv.includes("--tout"), seul = val("--niveau"), delai = Number(val("--delai") || 120);
  const ctx = createGameContext();
  const LV = vm.runInContext("LV", ctx);
  const ancien = fs.existsSync(FICHIER_MIN) ? JSON.parse(fs.readFileSync(FICHIER_MIN, "utf8")) : { niveaux: {} };
  const niveaux = {};
  LV.forEach((L, i) => {
    const k = cle(L), e = empreinte(L), vu = ancien.niveaux[k];
    if (seul ? L.name !== seul : (!tout && vu && vu.empreinte === e && vu.min <= L.sol.length)) { if (vu) { niveaux[k] = vu; if (!L.defi && vu.court === undefined) vu.court = victoireCourte(ctx, i, 30); } return; }
    const r = chercher(ctx, i, delai);
    niveaux[k] = { min: r.min, prouve: r.prouve, empreinte: e };
    if (!L.defi) niveaux[k].court = victoireCourte(ctx, i, 30);
    console.log(`${k} : ${r.min} pièce(s)${r.prouve ? "" : " — NON PROUVÉ (délai)"}, sol en a ${L.sol.length} (${r.vus} configurations, ${r.s} s)`
      + (r.plan ? `\n   plus court : ${r.plan.join(" · ")}` : ""));
  });
  fs.writeFileSync(FICHIER_MIN, JSON.stringify({
    note: "Écrit par tests/soley/minimum-pieces.mjs — ne pas retoucher à la main.",
    niveaux }, null, 1) + "\n");
}
