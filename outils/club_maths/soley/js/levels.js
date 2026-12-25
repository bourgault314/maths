"use strict";
/* ===== Fractions ===== */
const gcd=(a,b)=>b?gcd(b,a%b):a;
const red=f=>{const k=gcd(f[0],f[1]);return[f[0]/k,f[1]/k];};
const fadd=(a,b)=>red([a[0]*b[1]+b[0]*a[1],a[1]*b[1]]);
const fdiv=(a,k)=>red([a[0],a[1]*k]);
const fmul=(a,k)=>red([a[0]*k,a[1]]);
const feq=(a,b)=>a[0]*b[1]===b[0]*a[1];
const fle=(a,b)=>a[0]*b[1]<=b[0]*a[1];
/* « Rendre la monnaie » (marché) : toutes les parts du plateau s'écrivent avec une virgule.
   `openLevel` lit le champ `virgule` du niveau ouvert ; partout ailleurs, des fractions. */
let VIRGULE=false;
const fdec=f=>String(Math.round(f[0]/f[1]*1000)/1000).replace('.',',');
const fstr=f=>VIRGULE?fdec(f):f[1]===1?String(f[0]):f[0]+"/"+f[1];
const fwidth=f=>Math.max(3.2,Math.min(48,24*f[0]/f[1]));
const DCOLOR={1:'#ffd94d',2:'#ffb347',3:'#6fd3ff',4:'#ff8fa3',6:'#7ef2c0',8:'#d9a7ff',9:'#7be0e0',10:'#b6ef5a',12:'#b0c4ff',16:'#f6f3ff'};
const fcol=f=>DCOLOR[red(f)[1]]||'#ffc94d';
const DX=[0,1,0,-1], DY=[-1,0,1,0];
const EDGE=0.41;

/* ===== Pièces ===== */
const b =(i,o)=>({t:'b',in:i,out:o});
const s2=(i,a,c)=>({t:'s2',in:i,outs:[a,c]});
const s3=(i,a,c,d)=>({t:'s3',in:i,outs:[a,c,d]});
const mg=(a,c,o)=>({t:'m',ins:[a,c],out:o});
const x2=(i,o)=>({t:'x2',in:i,out:o});
const x3=(i,o)=>({t:'x3',in:i,out:o});
const PNAME={b:'Miroir',s2:'Prisme ÷2',s3:'Prisme ÷3',m:'Lentille +',x2:'Loupe ×2',x3:'Loupe ×3'};

/* ===== Mondes ===== */
const WORLDS=[
 {id:'lagon',ecole:true,label:'Le lagon',pal:'6e',blurb:'Découvrir les fractions : partager un rayon en parts égales, et guider la lumière jusqu’aux cases créoles.'},
 /* blurb réécrit au lot B (16/08) : « Rien de neuf à apprendre » devenait faux le jour
    où deux points de cours sont entrés dans le monde. Le champ garde son identité —
    on y cherche bien plus qu'on n'y apprend — mais il ne se contredit plus. */
 {id:'canne',label:'Les champs de canne',pal:'6e',blurb:'La coupe ! Ici on cherche bien plus qu’on n’apprend : le surplus de pièces, les portes des cases et les fruits marqués font le casse-tête — deux parts nouvelles, le neuvième et le douzième, s’expliquent au passage.'},
 /* Les pitons passent en monde 3 (lot pitons-2, 17/08) : l'équivalence et la
    comparaison s'enseignent AVANT que la forêt exige les doubles écritures — la 1re
    case à double écriture passe du 35e au ~20e niveau. Décision de Gwenael (16/08,
    « en sixième, c'est plus facile que l'addition ») : le palier suit, 6e-5e.
    ÉTIQUETTES DE CLASSE relues le 18/12/2026 sur les programmes en vigueur (cycle 3,
    BO n° 16 du 17/04/2025 ; cycle 4, BO n° 10 du 05/03/2026 ; spec du lot 2 §C) :
    égalités et comparaison, addition, fraction × entier, fractions > 1, quotient,
    écritures décimales et pourcentages sont tous de 6e. Depuis le 23/12, les soleils
    sont en 5e (dénominateurs
    non multiples l'un de l'autre). D'où 6e du lagon au marché, soleils à part
    (le volcan n'est PAS de 4e : Gwenael, 18/12), « Révisions » pour les tunnels qui
    n'apportent aucune notion nouvelle, « Expert » pour Mafate. */
 {id:'pitons',ecole:true,label:'Les pitons',pal:'6e',blurb:'Équivalences et comparaisons : les passes étroites ne laissent passer que les rayons assez fins.'},
 {id:'foret',ecole:true,label:'La forêt',pal:'6e',blurb:'Additionner des fractions avec la lentille — et chercher, parfois longtemps, comment fabriquer la bonne part.'},
 {id:'volcan',ecole:true,label:'Le volcan',pal:'6e',blurb:'Multiplier avec les loupes, dépasser 1, reconstruire des rayons entiers.'},
 {id:'soleils',ecole:true,label:'Les soleils',pal:'5e',blurb:'Soleils multiples, soleils fractions, soleil géant : il faut composer avec ce que le ciel te donne.'},
 {id:'marche',ecole:true,label:'Le marché',pal:'6e',blurb:'1/2, 0,5 ou 50 % : une même part peut s’écrire de plusieurs façons.'},
 {id:'tunnels',label:'Les tunnels de lave',pal:'Révisions',blurb:'Tout ce que tu as appris revient, un monde après l’autre : faciles à finir, les fruits demandent de penser autrement.'},
 {id:'mafate',label:'Mafate',pal:'Expert',blurb:'Le cirque final : huit défis, du moyen à l’extrême. Prends ton temps.'},
 /* UN MONDE À CÔTÉ DU CHEMIN (Gwenael, 25/12/2026 : « il y a une vieille usine, un petit point
    qui n'est pas sur le chemin, et il peut décider s'il veut y aller »). `aCote` : le monde du
    chemin près duquel il est posé, et dont la réussite l'ouvre. Il n'ouvre rien lui-même. */
 {id:'usine',aCote:'canne',label:'La vieille usine',pal:'En plus',blurb:'La machine est en panne, mais presque tout est encore allumé. Quelles pièces ajouter pour que chaque case ait sa lumière ?'}
];
/* les mondes du sentier, dans l'ordre ; WORLDS compte aussi ceux qui sont à côté (toujours en dernier) */
const CHEMIN=WORLDS.filter(w=>!w.aCote);
/* le fruit de chaque monde ; la forêt cueille le GOYAVIER depuis le 16/08 —
   des ananas au fond des bois, ce n'est pas ce qu'on y ramasse */
const FRW={lagon:'letchi',canne:'letchi',foret:'goyavier',volcan:'mangue',pitons:'ananas',soleils:'letchi',marche:'mangue',tunnels:'letchi',mafate:'ananas',usine:'mangue'};
const FRNAME={letchi:'Letchis',mangue:'Mangues',ananas:'Ananas',goyavier:'Goyaviers'};

/* ===== Niveaux =====
   suns:[{x,y,dir,val?}] — targets:[{x,y,need,disp?}] — gates:[{x,y,max,disp?}]
   fixed:[[piece,x,y]] : pièces scellées, actives mais impossibles à déplacer. */
const LV=[
 /* ---------- Le lagon (6e) ---------- */
 {w:'lagon',name:"Premier rayon",
  /* Une seule phrase (Gwenael, 24/12/2026 : « c'est lourd, non ? ») : la petite main
     (main-guide.js) montre déjà le geste. Reprendre une pièce POSÉE se dit au
     niveau 2, où l'on peut se tromper. Vocabulaire : « touche » / « tire », jamais « clique ». */
  sub:"Tire le miroir sur la grille pour amener le rayon jusqu’à la case créole.",
  cols:7,rows:5,suns:[{x:0,y:2,dir:1}],
  targets:[{x:4,y:0,need:[1,1]}],
  rocks:[[5,3],[1,4]],fruits:[],
  tools:[b(1,0)],sol:[[0,4,2]]},

 /* Renommé au lot H : le lagon est peint en CORAIL (obstacleSVG → corailSVG), le
    titre montrait des roches que l'écran n'a jamais eues — et sa propre consigne
    disait déjà « patates de corail ». Coût assumé : la clé de sauvegarde est
    `monde:nom`, ce niveau perd donc ses petits soleils chez les joueurs actuels
    (2ᵉ du lagon, rejouable en une minute). Aucune ligne CALC — vérifié. */
 {w:'lagon',name:"Zigzag dans le corail",
  sub:"Les patates de corail bloquent la lumière : par où passer ? Le fruit est un bonus, pas forcément sur le chemin qui gagne. Pour reprendre une pièce posée, touche-la.",
  cols:8,rows:6,suns:[{x:0,y:5,dir:0}],
  targets:[{x:7,y:5,need:[1,1]}],
  rocks:[[4,0],[2,1],[2,2],[2,3],[4,4],[2,5]],fruits:[[3,2]],
  tools:[b(0,1),b(1,2),b(2,1),b(1,0),b(0,3),b(3,2),s2(0,1,3)],
  sol:[[0,0,0],[1,3,0],[2,3,5]],solMin:[[0,0,4],[1,3,4],[2,3,5]]},

 {w:'lagon',name:"Moitié-moitié",dec:'demi',
  sub:"Chaque maison attend 1/2, mais le soleil envoie un rayon entier. Que va en faire le prisme ÷2 ? Observe l'épaisseur !",
  cols:8,rows:6,suns:[{x:0,y:2,dir:1}],
  targets:[{x:3,y:0,need:[1,2]},{x:3,y:5,need:[1,2]}],
  rocks:[[6,1],[6,4]],fruits:[],
  tools:[s2(1,0,2)],sol:[[0,3,2]]},

 /* Le piège de la boîte était un ÷3 — mais sa couleur bleue arrivait AVANT la
    découverte du tiers, qui promet « Regarde la nouvelle couleur ! » (lot vérité,
    17/08). Remplacé par un ÷2 d'orientation trompeuse : R mesuré 371 (avant 518),
    Rtout 14 044 (avant 21 282) — le niveau résiste toujours, sans mentir. */
 {w:'lagon',name:"Le tour du lagon",
  sub:"Deux cases, un seul soleil… et le lagon est plein de patates de corail !",
  hint:"Coupe d'abord, promène ensuite : chaque moitié fait son propre tour.",
  cols:10,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:9,y:0,need:[1,2]},{x:9,y:6,need:[1,2]}],
  rocks:[[4,3],[6,2],[5,4],[3,6],[6,6],[1,1],[5,0],[7,4]],
  fruits:[[5,1],[4,5]],
  tools:[s2(1,0,2),b(0,1),b(1,0),b(2,1),b(1,2),b(2,1),b(3,0),s2(1,1,2)],
  /* 23/12/2026 : le 3e soleil demandait 6 pièces, le minimum avec les deux fruits est 5
     (recherche épuisée). `solMin` : 3 pièces suffisent pour gagner sans les fruits. */
  sol:[[0,2,3],[1,2,1],[3,2,5],[2,9,1],[4,9,5]],
  solMin:[[4,1,3],[3,1,5],[0,9,5]]},

 {w:'lagon',name:"La part perdue",
  sub:"Une seule maison, et elle veut un demi. Mais le prisme, lui, coupe toujours en deux : que devient la part que personne n'attend ?",
  hint:"Le rayon entier ne sert à rien tel quel : il faut d'abord le couper.",
  cols:8,rows:6,suns:[{x:0,y:5,dir:0}],
  targets:[{x:7,y:5,need:[1,2]}],
  rocks:[[2,1],[5,1],[7,1],[4,2],[2,3],[6,3],[1,4],[6,4],[3,5]],fruits:[[7,0]],
  /* même ménage que « Le tour du lagon » (lot vérité, 17/08) : le ÷3 piège
     précédait sa découverte — et contredisait la consigne (« le prisme, lui,
     coupe toujours en deux »). Un troisième ÷2 le remplace : R mesuré 1 091
     (avant 1 907), Rtout 2 601 (avant 5 064). */
  tools:[s2(1,0,2),s2(1,1,2),b(0,1),b(1,2),b(2,1),b(1,0),s2(1,1,2)],
  sol:[[2,0,0],[1,6,0],[4,6,2],[3,7,2]],solMin:[[2,0,0],[0,6,0],[4,6,2],[3,7,2]]},

 {w:'lagon',name:"Partage en tiers",dec:'tiers',
  sub:"Chaque maison attend 1/3, et le rayon est entier. En combien de parts le prisme ÷3 va-t-il le couper ? Regarde la nouvelle couleur !",
  cols:9,rows:6,suns:[{x:0,y:2,dir:1}],
  targets:[{x:4,y:0,need:[1,3]},{x:8,y:2,need:[1,3]},{x:4,y:5,need:[1,3]}],
  rocks:[[2,4],[6,1]],fruits:[],
  tools:[s3(1,0,1,2)],sol:[[0,4,2]]},

 /* Niveau fondateur du chantier « Comprendre » (SPEC-COMPRENDRE-LOT1.md §4.3) :
    une découverte est pure — sans roche, sans fruit, sans surplus d'outils. */
 {w:'lagon',name:"Les quatre quarts",dec:'quart',
  sub:"Quatre maisons veulent chacune 1/4… mais la boîte n'a que des prismes ÷2 ! Comment fabriquer des quarts avec des moitiés ?",
  hint:"Coupe le rayon en deux… puis coupe encore chaque moitié.",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:1,y:1,need:[1,4]},{x:7,y:1,need:[1,4]},{x:1,y:5,need:[1,4]},{x:7,y:5,need:[1,4]}],
  rocks:[],fruits:[],
  tools:[s2(1,0,2),s2(0,3,1),s2(2,3,1)],
  sol:[[0,4,3],[1,4,1],[2,4,5]]},

 {w:'lagon',name:"La moitié de la moitié",
  sub:"Une maison veut un demi, deux autres veulent un quart — et le soleil n'éclaire pas dans leur direction. Par quoi faut-il commencer ?",
  hint:"Coupe en deux, puis coupe encore une moitié en deux : 1/2 ÷ 2 = 1/4.",
  cols:9,rows:7,suns:[{x:8,y:6,dir:0}],
  targets:[{x:0,y:1,need:[1,4]},{x:8,y:1,need:[1,4]},{x:4,y:6,need:[1,2]}],
  rocks:[[2,0],[6,0],[2,2],[6,2],[2,4],[6,4],[2,6],[6,6]],fruits:[[8,4]],
  tools:[s2(0,1,3),s2(3,0,2),s2(1,0,2),b(0,3),b(3,2),b(3,0),s3(0,1,2,3)],
  sol:[[3,8,3],[1,4,3],[0,4,1]],solMin:[[3,8,5],[1,4,5],[0,4,1]]},

 /* Découverte du SIXIÈME (08/2026) : même patron que « Les quatre quarts » —
    une découverte est pure (sans roche, sans fruit, sans surplus d'outils) et
    la seule issue est la notion. Le quart était la moitié de la moitié ; le
    sixième est le TIERS de la moitié : même geste, dénominateur neuf. C'est ce
    cours qui rend légitimes les 1/6, 1/8, 1/9 et 1/12 des mondes suivants. */
 {w:'lagon',name:"Les six sixièmes",dec:'sixieme',
  sub:"Six cases veulent chacune 1/6… et la boîte n'a qu'un prisme ÷2 et deux prismes ÷3. Comment fabriquer des sixièmes ?",
  hint:"Coupe le rayon en deux… puis coupe chaque moitié en trois.",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:4,y:0,need:[1,6]},{x:0,y:1,need:[1,6]},{x:8,y:1,need:[1,6]},
           {x:0,y:5,need:[1,6]},{x:8,y:5,need:[1,6]},{x:4,y:6,need:[1,6]}],
  rocks:[],fruits:[],
  tools:[s2(1,0,2),s3(0,3,0,1),s3(2,3,2,1)],
  sol:[[0,4,3],[1,4,1],[2,4,5]]},

 /* Entraînement au sixième — remplace « Quarts en croix », qui refaisait le
    calcul de « La moitié de la moitié » (mêmes cibles, même ligne CALC).
    Champ taillé au solveur (tests/soley/atelier-niveaux.mjs) : gagner demande
    4 pièces, cueillir le letchi en demande 6 et n'arrive que dans 5 des 35
    plans gagnants — la difficulté est dans la couche ☀☀, pas dans la victoire. */
 {w:'lagon',name:"Le tiers de la moitié",
  sub:"Un demi tout en haut, deux sixièmes plus bas — et le prisme ÷3 fabrique trois parts pour deux cases. Où passe la part que personne n'attend ?",
  hint:"1/2 ÷ 3 = 1/6. Reste à savoir OÙ couper, et ce que devient le troisième sixième.",
  cols:9,rows:7,suns:[{x:0,y:1,dir:1}],
  targets:[{x:8,y:0,need:[1,2]},{x:8,y:5,need:[1,6]},{x:0,y:6,need:[1,6]}],
  rocks:[[5,1],[1,2],[3,2],[5,2],[6,2],[7,2],[2,3],[5,3],[3,4],[5,4],[2,6]],
  fruits:[[7,4]],
  tools:[s2(1,0,2),b(0,1),s3(2,3,2,1),b(3,2),b(2,1),b(1,0),s3(1,0,1,2),b(1,2)],
  sol:[[0,4,1],[1,4,0],[2,4,5],[3,0,5],[4,4,6],[5,7,6]],
  solMin:[[0,4,1],[1,4,0],[2,4,5],[3,0,5]]},

 /* Le BILAN du partage (lot A, 08/2026 — RETAILLÉ au lot C, 16/08). Il ferme le lagon
    et légitime 1/8, que les champs de canne servent dès « Le grand tri » sans qu'aucun
    cours ne l'ait jamais dit (AUDIT-ORGANISATION.md §3).

    POURQUOI IL A ÉTÉ RETAILLÉ. Premier jet : R = 75, profondeur 3 — trois prismes en
    ligne droite, aucun miroir nécessaire. Verdict de Gwenael : « il est quand même
    beaucoup trop facile par rapport à tout ce qu'il y a pu avoir avant, c'est vraiment
    bidon ». La mesure lui donne raison, et durement : le niveau qui le PRÉCÈDE (« Le
    tiers de la moitié ») demande R = 5 534. Le monde finissait 74 fois plus facilement
    qu'il ne montait — exactement le défaut qui avait déjà coûté sa place au « Tour du
    lagon » le 15/08. La spec du lot A s'était comparée aux quatre autres découvertes
    (5, 5, 19, 51) : mauvaise classe de comparaison, car celles-là sont INTERCALÉES
    entre des niveaux durs, alors que celui-ci FERME le monde.

    CE QUI A CHANGÉ, ET COMMENT. Champ taillé puis mesuré, aucune solution dessinée
    d'abord ; le recuit de `tailleur-champs` a été essayé puis ÉCARTÉ (il converge vers
    prof 6 et R = 58 970 : plus dur que tout le jeu, et son propre garde-fou dit qu'un
    plan minimal de six pièces est un autre défaut). Le levier retenu est géométrique :
    les trois prismes sont ENTIÈREMENT consommés par la chaîne 1/4 · 1/8 · 1/8, donc
    tout virage supplémentaire exige un miroir. Il a suffi de DÉSALIGNER une case —
    le second huitième n'est plus dans la colonne du dernier prisme.
      R = 1 383 (74,7 avant) · Rtout = 4 616 (79,5) · prof 4 (3) · profTout 5
      E = 26 520 · G = 19 · Gtout = 5 · λ = 6,0
    Gagner reste accessible — c'est une découverte, elle se gagne — mais tout ramasser
    coûte 3,3 fois plus : le fruit n'est PAS sur le chemin (défaut « Rtout ≤ R » du lot
    C de la spec, évité ici par construction). Le fruit a été placé par `carte-fruits`,
    sur une case que 5 plans gagnants sur 19 seulement traversent, et où aucune pièce
    des plans courts ne se pose.

    LE FRUIT DIT LA MÊME CHOSE QUE LE COURS. La demi-part non servie se perdait en
    chemin, comme dans « La part perdue » — c'est le tableau du cours, restes compris.
    Elle est maintenant exactement ce qu'il faut rattraper pour cueillir le letchi :
    la part perdue n'est perdue que pour qui ne va pas la chercher.

    LA RÈGLE DE LA NOTION TIENT TOUJOURS : la boîte n'a que des ÷2 et des miroirs, le
    huitième ne s'obtient par aucune coupe unique, et le niveau est mesuré INGAGNABLE
    sans ÷2 (règle du lot forêt). `solMin` gagne en 4 pièces sans le fruit ; `sol` en
    prend 5 et ramasse tout. */
 {w:'lagon',name:"La moitié du quart",dec:'recouper',
  sub:"Un quart d'un côté, deux huitièmes de l'autre — et aucun prisme qui coupe en trois. Jusqu'où faut-il recouper, et par où faire passer ce qu'il reste ?",
  hint:"1/2 ÷ 2 = 1/4, puis 1/4 ÷ 2 = 1/8. Et la part qui semble perdue ? Elle peut encore servir à quelque chose.",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:7,y:0,need:[1,8]},{x:0,y:1,need:[1,4]},{x:5,y:6,need:[1,8]}],
  rocks:[[2,0],[8,0],[7,1],[3,2],[7,2],[3,3],[8,3],[2,4],[6,4],[1,5],[7,5],[3,6]],
  fruits:[[0,4]],
  tools:[s2(1,0,2),s2(0,1,3),s2(1,0,2),b(2,3),b(1,0),b(1,2),b(0,1)],
  sol:[[0,1,3],[1,1,1],[3,1,4],[2,5,1],[6,5,0]],
  solMin:[[0,1,3],[1,1,1],[2,5,1],[6,5,0]]},

 /* Casse-tête court (25/12/2026) : le vrai chemin tourne le dos aux deux cases. */
 {w:'lagon',name:"Le détour du corail",defi:true,
  sub:"La case A a déjà son rayon, mais il est deux fois trop grand.",
  cols:7,rows:6,suns:[{x:6,y:3,dir:3}],
  targets:[{x:0,y:3,need:[1,2]},{x:2,y:1,need:[1,2]}],
  rocks:[[6,0],[3,1],[4,1],[6,1],[2,4],[4,4],[1,5],[3,5],[5,5],[6,5]],
  fruits:[[1,1]],
  tools:[s2(3,2,3),b(0,3),b(2,1),b(3,0),b(3,2),b(2,3)],
  sol:[[4,1,0],[0,2,0],[1,5,0],[5,1,3],[3,5,3]],
  solMin:[[4,0,0],[0,2,0],[1,5,0],[3,5,3]]},

 /* Un plateau-dessin (25/12/2026) : la solution fait un cœur, elle aussi. */
 {w:'lagon',name:"Le cœur",defi:true,
  sub:"Un récif en forme de cœur. Une case de chaque côté.",
  cols:9,rows:7,suns:[{x:4,y:6,dir:0}],
  targets:[{x:7,y:3,need:[1,2]},{x:1,y:3,need:[1,6]}],
  rocks:[[1,0],[2,0],[6,0],[7,0],[0,1],[3,1],[5,1],[8,1],[0,2],[4,2],[8,2],[0,3],[8,3],[1,4],[7,4],[2,5],[6,5],[3,6],[5,6]],
  fruits:[[5,2]],
  tools:[s2(0,1,3),s3(0,0,1,3),b(3,0),b(3,0),b(0,1),b(1,0),b(0,3)],
  sol:[[6,2,3],[4,3,3],[3,2,4],[1,5,4],[2,3,5],[0,4,5],[5,5,5]],
  solMin:[[1,3,3],[4,5,3],[2,3,5],[0,4,5],[5,5,5]]},

 /* ---------- Les champs de canne (6e) — refonte 08/2026 ----------
    Le monde qui applique les mécaniques de l'original (AUDIT-33-IDEES.md) :
    surplus systématique (sauf découverte C2), fruit hors du plan gagnant
    minimal (solMin le prouve), fruits à valeur [x,y,[n,d]], portes orientées
    {porte:côté 0N 1E 2S 3O}. Aucune notion nouvelle : on JOUE le partage. */
 {w:'canne',name:"Premier coup de sabre",
  sub:"Le soleil tire vers la gauche, pour une fois ! Deux cases attendent chacune 1/2, et la boîte contient plus de pièces qu'il n'en faut. Lesquelles servent vraiment ?",
  /* La boîte tient DEUX prismes (÷2 et ÷3) : « une seule pièce coupe » était faux,
     et « les autres ne font que tourner » l'était tout autant. L'indice dit
     maintenant ce que le surplus a de piégeux — le ÷3 coupe, mais pas en moitiés. */
  hint:"Deux prismes dans la boîte, un seul sert : les cases veulent des moitiés. Les miroirs, eux, ne font que faire tourner le rayon.",
  cols:9,rows:6,suns:[{x:8,y:2,dir:3}],
  targets:[{x:0,y:0,need:[1,2]},{x:0,y:5,need:[1,2]}],
  rocks:[[2,1],[6,1],[4,2],[2,3],[6,3],[2,4],[4,4],[6,4]],fruits:[[2,2]],
  tools:[s2(3,0,2),b(0,3),b(2,3),b(3,0),b(3,2),s3(3,0,1,2)],
  sol:[[3,5,2],[1,5,0],[4,3,0],[2,3,2],[0,0,2]],solMin:[[0,5,2],[1,5,0],[2,5,5]]},

 {w:'canne',name:"Le letchi difficile",
  sub:"Ce letchi est marqué ½ : seul un rayon valant un demi peut le cueillir. Facultatif… mais malin. Par où faire passer tes demis ?",
  cols:7,rows:5,suns:[{x:0,y:2,dir:1}],
  targets:[{x:3,y:0,need:[1,2]},{x:6,y:4,need:[1,2]}],
  rocks:[[5,1],[1,0],[0,4]],fruits:[[4,3,[1,2]]],
  tools:[s2(1,0,2),b(2,1),b(1,2)],
  sol:[[0,3,2],[1,3,3],[2,6,3]],solMin:[[0,3,2],[1,3,4]]},

 {w:'canne',name:"La part perdue devient le trésor",
  sub:"Le prisme ÷3 fabrique trois parts, et il n'y a que deux cases. Où peut bien aller la troisième ?",
  hint:"Rien n'oblige une part à finir dans une case.",
  cols:9,rows:6,suns:[{x:0,y:5,dir:0}],
  targets:[{x:1,y:1,need:[1,3]},{x:7,y:1,need:[1,3]}],
  rocks:[[2,0],[6,0],[2,3],[6,3],[4,4],[2,5],[6,5]],fruits:[[2,4,[1,3]]],
  tools:[s3(1,0,1,2),b(0,1),b(0,3),b(1,0),b(1,2),s2(1,0,2),b(2,3)],
  sol:[[1,0,2],[0,3,2],[2,3,1],[6,3,4],[3,7,2]],solMin:[[1,0,2],[0,1,2],[3,7,2]]},

 /* LE NIVEAU FORMATEUR DES PORTES (lot D, 16/08). Trou constaté à l'audit : la
    première case clôturée du jeu était « La croisée des rayons », juste après —
    un casse-tête à 6 841 essais. L'élève SUBISSAIT la règle au lieu de l'apprendre.
    Ici, une seule idée : la palissade ferme trois côtés, le rayon direct meurt sur
    le bois, il faut faire le tour. Rien de neuf en maths — la case veut le rayon
    entier, aucune coupe n'est demandée, aucune ligne CALC n'entre à la canne.
    `intro:'porte'` et non `dec:` ni `cours:` — demande de Gwenael : « ce ne serait
    pas vraiment un cours, ce serait une explication au début ». Le panneau s'ouvre
    À L'ARRIVÉE sur le niveau, une fois par élève : une règle de plateau doit être
    connue AVANT la première pièce, pas après la victoire.
    MESURÉ, et c'est le contrôle du §4 du prompt : avec la porte, R = 26 et
    profondeur 4 (le tour complet, quatre miroirs). Sans le champ `porte`, la
    profondeur tombe à 0 — le rayon du soleil sert la case tout seul. Le niveau
    n'enseigne donc rien d'autre que la porte, et il ne se gagne pas sans elle. */
 {w:'canne',name:"La case qui tourne le dos",intro:'porte',
  sub:"Une palissade ferme trois côtés de la case. Le rayon arrive tout droit… et se cogne. Par où faut-il entrer ?",
  hint:"Le rayon doit arriver par l'ouverture, à l'est. Fais-lui faire le tour par le haut.",
  cols:9,rows:6,suns:[{x:0,y:3,dir:1}],
  targets:[{x:5,y:3,need:[1,1],porte:1}],
  rocks:[[5,2],[5,4],[3,1],[8,3],[1,5],[7,5]],fruits:[],
  tools:[b(1,0),b(0,1),b(1,2),b(2,3)],
  sol:[[0,1,3],[1,1,0],[2,6,0],[3,6,3]]},

 {w:'canne',name:"La croisée des rayons",
  sub:"Deux soleils, deux cases, un seul carrefour au milieu du champ. Une pièce posée là sert un rayon… et arrête l'autre. Alors, où couper ?",
  hint:"Chaque case n'accepte qu'UN rayon, et seulement par sa porte.",
  cols:9,rows:6,suns:[{x:0,y:0,dir:2},{x:8,y:5,dir:3}],
  targets:[{x:8,y:0,need:[1,4],porte:3},{x:0,y:5,need:[1,4],porte:1}],
  rocks:[[1,0],[4,0],[2,1],[6,1],[3,2],[4,2],[2,3],[4,3],[6,3],[7,3],[0,4],[4,4]],fruits:[[6,4,[1,2]]],
  tools:[s2(2,1,3),s2(3,0,2),s2(1,0,2),b(2,1),b(1,0),b(0,1),b(3,0),s3(3,0,1,2)],
  sol:[[3,0,1],[2,1,1],[0,1,5],[4,5,5],[5,5,0],[1,6,5]],solMin:[[3,0,1],[2,1,1],[0,1,5],[4,5,5],[5,5,0]]},

 {w:'canne',name:"Le tour du champ",
  sub:"Le cœur du champ est plein de cannes, et la porte de la case tourne le dos au soleil. Par où arrive-t-on — et à quel moment faut-il couper ?",
  hint:"1/2 ÷ 2 = 1/4. Reste à savoir OÙ faire les deux coupes.",
  cols:10,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:8,y:3,need:[1,4],porte:1}],
  rocks:[[3,1],[4,1],[5,1],[6,1],[7,1],[3,2],[4,2],[5,2],[6,2],[7,2],[8,2],[3,3],[4,3],[5,3],[6,3],[7,3],[0,4],[3,4],[4,4],[5,4],[6,4],[7,4],[7,5],[0,6],[1,6]],fruits:[[0,5,[1,4]]],
  tools:[s2(1,1,2),s2(1,0,2),s2(2,2,3),b(1,2),b(2,1),b(2,3),b(0,3)],
  sol:[[0,1,3],[2,1,5],[3,2,3],[4,2,6],[1,9,6],[6,9,3]],solMin:[[0,2,3],[4,2,6],[1,9,6],[6,9,3]]},

 {w:'canne',name:"Le grand tri",
  sub:"Deux cases, et elles ne veulent qu'un huitième chacune. Tout le reste du soleil est de trop : où le laisser filer sans qu'il gêne ?",
  hint:"1 ÷ 2 = 1/2, puis 1/2 ÷ 2 = 1/4, puis 1/4 ÷ 2 = 1/8.",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:8,y:2,need:[1,8]},{x:8,y:4,need:[1,8]}],
  rocks:[[0,0],[2,0],[6,0],[8,0],[4,1],[0,2],[2,2],[6,2],[8,3],[0,4],[2,4],[6,4],[4,5],[0,6],[2,6],[6,6],[8,6]],fruits:[[6,1,[1,2]]],
  tools:[s2(1,0,2),s2(0,1,3),s2(2,1,3),s2(1,1,2),b(1,2),b(1,0),s3(1,0,1,2)],
  sol:[[5,5,3],[1,5,1],[3,7,1],[2,7,4],[0,8,1]],solMin:[[3,1,3],[0,7,3],[1,7,2],[2,7,4]]},

 /* Le 1/9 arrive ICI, au 18ᵉ niveau — première apparition dans tout le jeu (mesurée).
    D'où `cours:'neuvieme'` (lot B) : le panneau explique la part à la première
    victoire, et rien de plus. `cours` n'entre PAS dans `decouvertesMonde` : ce niveau
    ne verrouille rien, la canne reste contournable par le chemin de l'école. */
 {w:'canne',name:"La chambre close",cours:'neuvieme',
  sub:"Une chambre fermée au cœur du champ, une seule entrée. Dehors une case veut un tiers, dedans une autre veut un neuvième. Combien de coupes, et de quel côté ?",
  hint:"1/3 ÷ 3 = 1/9.",
  cols:9,rows:7,suns:[{x:0,y:6,dir:1}],
  targets:[{x:8,y:0,need:[1,3],porte:2},{x:6,y:2,need:[1,9],porte:3}],
  rocks:[[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[7,1],[1,2],[7,2],[1,3],[7,3],[1,4],[7,4],[1,5],[3,5],[4,5],[5,5],[6,5],[7,5]],fruits:[[5,3,[1,9]]],
  tools:[s3(1,0,1,2),s3(0,0,1,3),s3(0,1,2,3),b(1,0),b(1,2),b(0,1),b(2,1)],
  sol:[[0,2,6],[5,2,2],[1,2,3],[3,8,6]],solMin:[[0,2,6],[1,2,2],[3,8,6]]},

 /* Le 1/12 arrive ICI, au 19ᵉ niveau — première apparition dans tout le jeu (mesurée).
    D'où `cours:'douzieme'` (lot B), au même titre que « La chambre close » : il
    explique, il ne jalonne pas. */
 {w:'canne',name:"Les deux chemins du sixième",cours:'douzieme',
  sub:"Un sixième d'un côté, un douzième de l'autre. Couper en deux puis en trois, ou en trois puis en deux ? Les deux chemins existent : lequel sert quelle case ?",
  hint:"1/2 ÷ 3 = 1/6 et 1/3 ÷ 2 = 1/6. Et 1/6 ÷ 2 = 1/12.",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:8,y:3,need:[1,6],porte:3},{x:3,y:6,need:[1,12]}],
  rocks:[[0,0],[4,0],[8,0],[0,2],[2,2],[6,2],[8,2],[0,4],[2,4],[6,4],[8,4],[0,6],[4,6],[8,6]],fruits:[[6,3,[1,12]]],
  tools:[s2(1,0,2),s3(1,0,1,2),s3(0,1,2,3),s2(2,1,3),b(1,2),b(0,1),b(2,1)],
  sol:[[0,1,3],[2,1,1],[3,1,5],[1,3,5],[5,3,3],[4,7,1],[6,7,3]],solMin:[[0,1,3],[2,1,0],[3,1,5],[4,3,0],[6,3,3],[1,3,5]]},

 /* ---------- Les pitons (équivalences & comparaisons) — monde 3 depuis le lot
    pitons-2 (17/08) : cinq de ses sept niveaux n'ont jamais eu besoin de la
    lentille, et l'équivalence s'enseigne désormais AVANT que la forêt l'exige.
    La première passe du jeu s'explique ici (« Quel rayon passe ? »). ---------- */
 /* Les pitons enseignent ENFIN ce qu'ils font (lot E, 16/08). Ce monde s'appelle
    « Équivalences et comparaisons » depuis le premier jour et n'avait AUCUN point de
    cours : l'élève voyait 2/4 sur une case sans qu'on lui ait jamais dit pourquoi
    c'est un demi. `cours:` et non `dec:` — ces deux niveaux ont des roches et des
    fruits, ils ne sont pas des découvertes « pures », et surtout ils n'ont pas à
    verrouiller le monde suivant : ils expliquent, ils ne jalonnent pas. */
 {w:'pitons',name:"C'est pareil !",cours:'equivalence',
  sub:"2/4 et 1/2, c'est la même part ! Regarde l'épaisseur : les deux rayons sont identiques.",
  cols:8,rows:6,suns:[{x:0,y:2,dir:1}],
  targets:[{x:3,y:0,need:[1,2],disp:"2/4"},{x:3,y:5,need:[1,2],disp:"1/2"}],
  rocks:[[6,1],[5,4]],fruits:[[3,1]],
  tools:[s2(1,0,2)],sol:[[0,3,2]]},

 /* cours:'ecritures' depuis le lot pitons-1 : ses cases affichent 3/6 et 2/8, les
    deux écritures que le cours du niveau 1 ne montre plus (règle : un cours ne
    montre que ce que SON niveau affiche). */
 {w:'pitons',name:"Trois écritures",cours:'ecritures',
  sub:"1/4, 2/8, 3/6… chaque case affiche son écriture. À toi de voir qui est qui !",
  hint:"Simplifie : 2/8 = 1/4 et 3/6 = 1/2.",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:4,y:6,need:[1,2],disp:"3/6"},{x:8,y:1,need:[1,4],disp:"2/8"},{x:0,y:1,need:[1,4],disp:"1/4"}],
  rocks:[[6,3],[2,5]],fruits:[[4,2]],
  tools:[s2(1,0,2),s2(0,1,3)],sol:[[0,4,3],[1,4,1]]},

 /* Deux niveaux d'entraînement (23/12/2026, demande de Gwenael) : une seule écriture chacun,
    faciles à finir, un ananas qui oblige à refaire. D'abord le demi : couper plus tôt. */
 {w:'pitons',name:"Quarts ou sixièmes ?",
  sub:"2/4 d'un côté, 3/6 de l'autre. Faut-il vraiment fabriquer des quarts et des sixièmes ?",
  hint:"Écris 2/4 plus simplement, puis 3/6 : que remarques-tu ? Pour l'ananas, essaie de couper plus tôt, ou plus tard.",
  cols:9,rows:7,suns:[{x:3,y:0,dir:2}],
  targets:[{x:0,y:4,need:[1,2],disp:"2/4"},{x:8,y:1,need:[1,2],disp:"3/6"}],
  rocks:[[4,0],[6,1],[0,2],[1,2],[5,2],[6,2],[2,3],[4,4],[0,5],[1,5],[4,5],[5,5],[8,5],[5,6],[6,6]],
  fruits:[[6,0]],
  tools:[s2(3,2,3),b(1,0),s3(3,0,2,3),b(0,1),s2(2,1,2),b(1,2),b(2,3)],
  sol:[[3,5,0],[5,8,0],[4,3,1],[1,5,1],[6,3,4]],
  solMin:[[4,3,3],[1,8,3],[6,3,4]]},

 /* Puis le quart : tourner AVANT de couper. */
 {w:'pitons',name:"Huitièmes ou douzièmes ?",coursSiAbsent:['douzieme'],
  sub:"2/8 et 3/12 : quelles parts se cachent là-dessous ? À toi de choisir quand couper, et quand tourner.",
  hint:"Écris 2/8 plus simplement, puis 3/12 : que remarques-tu ? Pour l'ananas, que se passe-t-il si tu tournes avant de couper ?",
  cols:9,rows:7,suns:[{x:3,y:6,dir:0}],
  targets:[{x:2,y:0,need:[1,4],disp:"2/8"},{x:0,y:4,need:[1,4],disp:"3/12"}],
  rocks:[[3,1],[5,1],[8,1],[3,2],[8,2],[5,3],[7,4],[5,5],[7,5],[8,5],[0,6],[4,6],[7,6]],
  fruits:[[3,3]],
  tools:[s2(0,0,1),b(2,3),s3(0,0,1,3),s2(2,1,3),b(0,3),b(1,2),s2(3,0,3)],
  sol:[[0,2,3],[5,4,3],[1,4,4],[6,2,5],[4,3,5]],
  solMin:[[6,2,4],[4,3,4],[0,3,5]]},

 {w:'pitons',name:"Quel rayon passe ?",cours:'comparaison',
  sub:"Nouveau : la passe ! Elle ne laisse passer que les rayons assez fins. Celle-ci accepte 1/3 au maximum — 1/2 ou 1/3, lequel est le plus gros ? Choisis le bon prisme !",
  hint:"1/3 < 1/2 : c'est le plus petit qui passe.",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:8,y:1,need:[1,3]},{x:8,y:3,need:[1,3]},{x:2,y:6,need:[1,3]}],
  gates:[{x:5,y:3,max:[1,3]}],
  rocks:[[5,2],[5,4],[4,0],[6,5],[1,5]],fruits:[[4,3],[5,1]],
  tools:[s3(1,0,1,2),b(0,1),s2(1,1,2)],
  sol:[[0,2,3],[1,2,1]]},

 /* Étoffage des pitons (lot pitons-1, 17/08) — Gwenael : « des niveaux gagnés assez
    vite sans les fruits, mais avec les fruits ça devient plus piquant. » Deux
    niveaux neufs, tout mesuré au solveur AVANT d'être posé. Celui-ci enseigne les
    écritures par les passes : 3/6 et 2/8 sont des déguisements, et la passe du bas
    REFUSE la moitié qu'un élève a de bonnes raisons d'y envoyer (la règle du
    16/08 : une passe ne travaille que si elle peut refuser un rayon plausible).
    La part écartée (le second quart) file vers le fruit — un miroir de plus, le
    rayon meurt ensuite : c'est voulu, la collecte n'exige que la traversée.
    R = 289, Rtout = 970, G = 62, Gtout = 17, prof 3, λ = 6,5 — école qui résiste. */
 {w:'pitons',name:"Le sentier des écritures",
  sub:"3/6 en haut, 2/8 en bas : derrière leurs déguisements, une moitié et un quart. Chaque passe ne laisse passer que les parts pas plus grandes qu'elle — et une part écartée peut encore servir…",
  hint:"Simplifie : 3/6 = 1/2 et 2/8 = 1/4. La passe du bas refuse tout ce qui dépasse un quart.",
  cols:9,rows:6,suns:[{x:0,y:2,dir:1}],
  targets:[{x:8,y:1,need:[1,2],disp:"3/6"},{x:8,y:4,need:[1,4],disp:"2/8"}],
  gates:[{x:5,y:1,max:[1,2]},{x:5,y:4,max:[1,4]}],
  rocks:[[5,0],[5,2],[5,3],[7,0],[1,4],[3,3],[8,5]],
  fruits:[[6,5]],
  tools:[s2(1,0,2),s2(2,1,2),b(0,1),b(2,1),s2(1,1,2),b(1,2)],
  sol:[[0,2,2],[2,2,1],[1,2,4],[3,2,5]],
  solMin:[[0,2,2],[2,2,1],[1,2,4]]},

 /* REFONTE DES PITONS (23/12/2026, demande de Gwenael après son essai : « les ≤ donnent
    la réponse », « il faut plusieurs choix au même endroit »). Règle : une passe pose
    une question, elle ne montre pas le chemin.
    Ici : le tiers ne passe pas en face. Le couper avant fait gagner ; pour l'ananas, il
    faut passer par l'autre passe et couper DERRIÈRE. */
 {w:'pitons',name:"Le col des comparaisons",
  sub:"Deux passes : l'une laisse passer jusqu'à 2/5, l'autre jusqu'à 1/4. Par où passer, et quand couper ?",
  hint:"Pour comparer 1/3 et 2/5, écris 1/3 avec un 2 en haut. Et à côté de 1/4, le tiers est-il plus petit ou plus grand ?",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:0,y:0,need:[1,3]},{x:0,y:6,need:[1,3]},{x:8,y:5,need:[1,6]}],
  gates:[{x:5,y:3,max:[1,4]},{x:5,y:1,max:[2,5]}],
  rocks:[[5,0],[8,0],[5,2],[3,4],[5,4],[1,5],[5,5],[5,6]],
  fruits:[[7,0]],
  tools:[s2(1,0,1),b(0,3),b(1,0),s3(1,0,1,2),b(2,3),b(1,2),s2(1,1,2),b(2,1),b(0,1)],
  sol:[[1,2,0],[8,1,1],[3,2,1],[0,7,1],[5,8,1],[2,1,3],[4,2,6]],
  solMin:[[1,2,0],[3,2,3],[0,3,3],[5,8,3],[4,2,6]]},

 /* La passe piège : elle est juste devant la case et refuse la moitié. Il faut faire le
    tour du mur ; le quart que personne ne demande, lui, passe et prend l'ananas. */
 {w:'pitons',name:"La crête des passes",coursSiAbsent:['douzieme'],
  sub:"La case 2/4 est juste derrière la passe. Est-ce le bon chemin ?",
  hint:"2/4 = 1/2, c'est 5/10. Et 2/5, c'est 4/10. Il reste une autre ouverture dans le mur.",
  cols:9,rows:7,suns:[{x:8,y:3,dir:3}],
  targets:[{x:0,y:3,need:[1,2],disp:"2/4"},{x:8,y:1,need:[1,4],disp:"5/20"}],
  gates:[{x:3,y:3,max:[2,5]}],
  rocks:[[3,0],[7,0],[3,1],[3,2],[3,4],[1,5],[3,5],[7,5]],
  fruits:[[2,1]],
  tools:[s2(3,0,3),b(3,0),s2(3,0,2),b(2,3),b(3,2),s2(0,0,1),b(3,0),s2(0,1,3),b(2,3)],
  sol:[[4,4,1],[7,5,1],[1,2,3],[3,4,3],[2,5,3],[6,0,6],[8,5,6]],
  solMin:[[7,4,1],[2,4,3],[1,0,6],[3,4,6]]},

 /* Sans passe : l'égalité des écritures et le choix des détours. RATTRAPAGE : les cours du
    neuvième et du douzième vivent à la canne, que le chemin de l'école contourne.
    `coursSiAbsent` ne les montre que s'ils n'ont pas déjà été vus (save.cours). */
 {w:'pitons',name:"Égal ou pas ?",coursSiAbsent:['neuvieme','douzieme'],
  sub:"2/6, 3/9, 2/12 : trois écritures, et aucune passe pour t'aider. Qui est qui ?",
  hint:"Simplifie les trois écritures : deux cachent la même part. Lesquelles ? Pour l'ananas, un des rayons peut faire un détour.",
  cols:9,rows:7,suns:[{x:0,y:1,dir:1}],
  targets:[{x:8,y:3,need:[1,3],disp:"2/6"},{x:5,y:1,need:[1,3],disp:"3/9"},{x:6,y:0,need:[1,6],disp:"2/12"}],
  rocks:[[7,0],[6,1],[7,1],[3,2],[0,3],[2,3],[6,3],[7,3],[1,4],[3,4],[8,4],[3,5],[8,5]],
  fruits:[[4,5]],
  tools:[b(1,0),s2(3,0,3),b(1,2),s3(1,0,1,2),b(3,0),s2(0,0,1),b(2,1),b(0,1)],
  sol:[[5,4,0],[3,4,1],[7,5,2],[2,8,2],[6,4,6],[0,5,6]],
  solMin:[[5,4,0],[3,4,1],[6,4,2],[2,8,2]]},

 /* DÉFI. La moitié passe à 3/5, le quart ne passe pas à 2/9, le sixième oui. Couper tout de
    suite fait gagner ; pour l'ananas, il faut d'abord emmener le rayon entier. */
 {w:'pitons',name:"Le piton des Neiges",coursSiAbsent:['douzieme'],defi:true,
  sub:"Une passe à 3/5, une passe à 2/9. Quelle part peut passer où ? Et faut-il couper avant, ou après ?",
  cols:10,rows:7,suns:[{x:0,y:4,dir:1}],
  targets:[{x:9,y:2,need:[1,4],disp:"4/16"},{x:8,y:0,need:[1,6],disp:"2/12"}],
  gates:[{x:4,y:2,max:[3,5]},{x:4,y:4,max:[2,9]}],
  rocks:[[0,0],[3,0],[4,0],[7,0],[1,1],[2,1],[4,1],[6,1],[1,3],[4,3],[0,5],[2,5],[4,5],[7,5],[9,5],[0,6],[1,6],[4,6],[6,6]],
  fruits:[[5,0]],
  tools:[b(1,0),s3(1,0,1,2),b(0,1),s2(1,1,2),b(0,3),s2(1,0,1),s3(2,1,2,3),b(0,1),b(1,0)],
  sol:[[2,2,2],[3,3,2],[5,5,2],[0,2,4],[6,3,4],[8,8,4]],
  solMin:[[2,2,2],[3,3,2],[5,2,4],[1,3,4],[0,8,4]]},

 /* DÉFI. 1/4, 1/6 et 1/12 avec un seul soleil : couper dans le bon ordre et au bon endroit ;
    pour l'ananas, tout est à refaire. */
 {w:'pitons',name:"Tout en douzièmes",coursSiAbsent:['douzieme'],defi:true,
  sub:"Un seul soleil, trois cases, et tout est écrit en douzièmes. Dans quel ordre couper, et où ?",
  cols:9,rows:7,suns:[{x:0,y:4,dir:1}],
  targets:[{x:3,y:6,need:[1,4],disp:"3/12"},{x:8,y:2,need:[1,6],disp:"2/12"},{x:2,y:1,need:[1,12],disp:"1/12"}],
  rocks:[[4,0],[5,0],[8,0],[4,1],[6,1],[0,3],[4,3],[5,3],[6,3],[7,3],[6,4],[7,4],[8,4],[2,5],[7,5],[8,5],[1,6],[2,6],[4,6],[8,6]],
  fruits:[[1,1]],
  tools:[s2(1,0,1),b(3,2),s2(0,0,3),b(1,2),s3(0,0,1,3),b(0,3),s2(2,2,3),b(2,1),s2(1,0,1),b(3,2)],
  sol:[[1,0,0],[2,1,0],[7,0,1],[4,1,2],[0,1,4],[3,3,4],[6,3,5]],
  solMin:[[2,3,1],[4,3,2],[0,3,4],[3,4,4],[1,3,5],[6,4,5]]},

 /* ---------- La forêt (5e) ---------- */
 /* La consigne promettait la lentille pour GAGNER — faux : une case 1/1 sous un
    soleil 1 ne la force jamais (règle §5.16), 196 victoires en 3 pièces sans elle.
    Mais mesuré le 17/08 (espace éclairé COMPLET, E = 11 056) : sans lentille,
    AUCUNE victoire ne ramasse les deux goyaviers — Gtout = 0. La promesse est
    donc vraie une couche plus haut : elle est déplacée sur les fruits, où le
    solveur la tient. Rtout/R = 130, le vrai travail du niveau est bien là. */
 {w:'foret',name:"Recoller les morceaux",coursFruits:'moities',
  sub:"Pour gagner, contourne les fougères. Mais pour cueillir les deux goyaviers, il faudra couper le rayon, puis le recoller avec la lentille : elle additionne deux rayons.",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:8,y:3,need:[1,1]}],
  rocks:[[4,2],[4,3],[4,4]],fruits:[[4,1],[4,5]],
  tools:[s2(1,0,2),b(0,1),b(1,2),b(2,1),b(1,0),mg(2,0,1)],
  sol:[[0,2,3],[1,2,1],[2,6,1],[3,2,5],[4,6,5],[5,6,3]]},

 /* Découverte de la SOMME (08/2026). Elle passe devant « Trois quarts » : la forêt
    donnait le cas dur (dénominateurs différents) AVANT le cas simple (même
    dénominateur). Ce niveau force sa notion — sans lentille dans la boîte, le
    solveur ne trouve aucune victoire, parce que 2/3 ne s'obtient pas d'un seul
    rayon. C'est la règle du lot : un niveau qui enseigne doit être ingagnable
    sans la pièce de sa notion. */
 {w:'foret',name:"Deux tiers",dec:'somme',
  sub:"La case veut 2/3. Et ton prisme ne sait donner que des tiers… (Il y a une pièce en trop.)",
  hint:"2/3 = 1/3 + 1/3. La lentille sait recoller deux tiers.",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:8,y:3,need:[2,3]}],
  rocks:[[3,2],[5,2],[4,4],[7,1],[1,5]],fruits:[[4,1]],
  tools:[s3(1,0,1,2),b(0,1),b(1,2),mg(2,1,1),b(2,1)],
  sol:[[0,2,3],[1,2,1],[2,6,1],[3,6,3]]},

 /* Remontée du 9ᵉ au 3ᵉ rang (Gwenael, 23/12) : bon niveau, mais facile. Mêmes tiers à
    recoller que « Deux tiers », deux cases au lieu d'une. Plateau inchangé. */
 {w:'foret',name:"La clairière",
  sub:"Deux cases dans la clairière : 2/3 et 1/3. Les fougères ne te laisseront pas faire simple…",
  hint:"2/3, c'est deux tiers recollés. Il faudra les amener au même endroit.",
  cols:10,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:9,y:2,need:[2,3]},{x:9,y:5,need:[1,3]}],
  rocks:[[5,3],[6,3],[3,4],[7,1],[8,4],[1,6],[4,0]],
  fruits:[[4,1],[5,2],[6,5]],
  tools:[s3(1,0,1,2),b(0,1),b(1,2),b(1,0),b(0,1),mg(2,1,1),b(2,1),b(1,0)],
  sol:[[0,2,3],[1,2,1],[2,6,1],[3,4,3],[4,4,2],[5,6,2],[6,2,5]]},

 /* Venue des pitons (lot pitons-2, 17-18/08) : ses passes exigent la lentille,
    sa place est donc en forêt. DOCTRINE DES ADDITIONS (Gwenael, 18/08) : on ne
    force jamais une addition AVANT qu'elle soit apprise — d'où sa place APRÈS
    « Deux tiers » (dec:somme), jamais avant. Ici la contrainte est un puzzle,
    plus une leçon sautée : c'est le premier niveau du jeu où la lentille est
    OBLIGATOIRE pour gagner (R = 100), et l'élève sait déjà additionner.
    Le « Nouveau : la passe ! » est parti avec la première passe du jeu, sur
    « Quel rayon passe ? » (pitons, monde 3). CLÉ DE SAUVEGARDE CHANGÉE
    (pitons:→foret:), coût annoncé et accepté. */
 /* Refait le 25/12/2026 : l'ancien se gagnait avec les gestes de « Recoller les morceaux ». Ici la
    lumière va jusqu'au bout du plateau, se coupe et revient en croisant son propre rayon. */
 {w:'foret',name:"La passe étroite",
  sub:"La case veut un rayon entier, et la passe s'arrête à 1/2. Par où faire entrer toute la lumière ?",
  hint:"La passe laisse entrer un demi. L'autre demi peut arriver par un autre côté : 1/2 + 1/2 = 1.",
  cols:9,rows:7,suns:[{x:8,y:3,dir:3}],
  targets:[{x:3,y:5,need:[1,1]}],
  gates:[{x:3,y:2,max:[1,2],sens:"v"}],
  rocks:[[1,0],[6,0],[1,2],[2,2],[4,2],[5,2],[8,2],[1,5],[6,5],[2,6],[6,6]],
  fruits:[[4,5]],
  tools:[s2(3,0,2),mg(1,2,2),b(2,1),b(1,2),b(0,1),b(3,0),b(2,3),s2(3,2,3)],
  sol:[[4,0,1],[3,3,1],[5,0,3],[7,5,3],[2,3,4],[1,5,4],[6,5,5]],
  solMin:[[4,0,1],[3,3,1],[0,0,3],[2,0,4],[1,3,4]]},

 /* Découverte du MÊME DÉNOMINATEUR (08/2026) — le cas dur, désormais APRÈS le cas
    simple. Forcé lui aussi : 3/4 ne s'obtient pas d'un seul rayon. Son bloc de
    données ne change pas d'un octet, seuls sa place et son champ `dec` bougent. */
 {w:'foret',name:"Trois quarts",dec:'denominateur',
  sub:"Une seule case, et elle veut 3/4. Ton soleil vaut 1… à toi de chercher !",
  hint:"3/4, c'est un demi plus un quart. Fabrique les deux morceaux, puis recolle-les.",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:8,y:3,need:[3,4]}],
  rocks:[[4,3],[7,5],[1,1]],fruits:[[4,1]],
  tools:[s2(1,0,2),s2(2,1,2),b(0,1),b(1,2),b(1,0),mg(2,0,1)],
  sol:[[0,2,3],[1,2,4],[2,2,1],[3,6,1],[4,6,4],[5,6,3]]},

 /* « Les sixièmes » a été RETIRÉ le 16/08 (décision de Gwenael, audit d'organisation
    §6 Q1). Il s'étonnait — « Des cases à 1/6 ?! » — d'une notion que le lagon
    enseigne au 9ᵉ niveau et que les champs de canne font chercher au 18ᵉ, et il la
    servait pour la troisième fois au 22ᵉ, en deux pièces et une seule pose gagnante
    (R = 14, le 11ᵉ niveau le plus facile du jeu). Même profil que « Quarts en
    croix », retiré le 15/08. Son geste exact — 1/3 ÷ 2 — reste joué au « Grand
    réseau » (tunnels) et à « L'entrée du cirque » (Mafate). */

 /* Refait le 23/12 : 1/2 + 3/8 + 1/8 = 1, rien ne se perd. Première somme où il faut
    préparer soi-même les deux morceaux (1/4 + 1/8). */
 {w:'foret',name:"Les huitièmes",
  sub:"Un demi, trois huitièmes, un huitième. Compte bien : restera-t-il de la lumière à la fin ?",
  hint:"1/4 = 2/8, donc 1/4 + 1/8 = 3/8.",
  cols:10,rows:7,suns:[{x:0,y:5,dir:1}],
  targets:[{x:1,y:6,need:[1,2]},{x:8,y:3,need:[3,8]},{x:5,y:0,need:[1,8]}],
  rocks:[[2,0],[3,0],[4,0],[7,1],[8,1],[3,2],[6,2],[8,2],[9,2],[0,3],[9,3],[0,4],[3,5],[8,5],[2,6],[4,6],[8,6],[9,6]],
  fruits:[[5,4]],
  tools:[b(1,0),b(1,0),b(1,0),b(0,1),b(0,1),s2(1,0,2),s3(1,0,1,2),s2(0,0,1),mg(1,2,1),s2(1,0,2)],
  sol:[[3,2,1],[0,5,1],[4,1,3],[5,2,3],[7,1,4],[8,2,4],[1,8,4],[9,1,5]],
  solMin:[[3,1,1],[5,5,1],[7,1,3],[8,5,3],[9,1,5]]},

 /* Refait le 23/12 : facile à finir, fruit difficile. Le goyavier veut une SOMME (2/3) :
    il faut recoller deux tiers, passer sur lui, puis recouper en deux. */
 {w:'foret',name:"Le champ de fougères",
  sub:"Deux cases à 1/3. Le goyavier, lui, est marqué 2/3 : seul un rayon de 2/3 peut le cueillir. Facultatif… mais sais-tu le faire ?",
  hint:"1/3 + 1/3 = 2/3. Et la moitié de 2/3, c'est 1/3.",
  cols:10,rows:8,suns:[{x:7,y:0,dir:2}],
  targets:[{x:2,y:0,need:[1,3]},{x:1,y:1,need:[1,3]}],
  rocks:[[0,0],[4,0],[5,0],[6,0],[0,2],[4,2],[9,2],[1,3],[9,3],[0,4],[1,4],[4,4],[6,4],[8,4],[0,5],[2,5],[6,5],[9,5],[2,6],[8,6],[9,6],[1,7],[8,7],[9,7]],
  fruits:[[5,2,[2,3]]],
  tools:[b(2,3),b(3,0),b(3,0),s2(3,0,3),mg(0,3,3),b(0,1),b(0,3),s3(2,1,2,3)],
  sol:[[3,2,1],[6,5,1],[1,5,6],[4,6,6],[7,7,6],[2,6,7],[0,7,7]],
  solMin:[[7,7,1],[1,2,3],[0,7,3]]},

 /* Venu des pitons (lot pitons-2, 17/08) : découper aux passes puis recoller à la
    lentille, c'est le sommet du travail de la forêt — R = 30 188, le monde finit
    enfin sur son plus dur (avant lui, « La clairière » à 21 807). CLÉ DE
    SAUVEGARDE CHANGÉE (pitons:→foret:), coût annoncé et accepté. */
 {w:'foret',name:"Le tamis",
  sub:"Des passes à 1/4 maximum, une case à 1/2. Il va falloir découper… puis recoller.",
  hint:"1/4 + 1/4 = 1/2. Deux petits chemins valent mieux qu'un grand.",
  cols:10,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:9,y:3,need:[1,2]}],
  gates:[{x:6,y:1,max:[1,4]},{x:6,y:5,max:[1,4]}],
  rocks:[[6,0],[6,2],[6,4],[6,6],[5,3],[6,3],[1,1],[8,6]],
  fruits:[[5,1],[4,4]],
  tools:[s2(1,0,2),s2(1,1,2),b(0,1),b(1,2),b(2,1),b(1,0),mg(2,0,1)],
  sol:[[0,2,3],[1,4,1],[2,2,1],[3,7,1],[4,4,5],[5,7,5],[6,7,3]]},

 /* ----- Les défis de la forêt (Gwenael, 23/12) : durs à finir ET durs pour le fruit. ----- */
 /* Les demis ne passent pas à 2/5, les tiers si : 1/3 + 1/6 = 1/2, deux fois. */
 {w:'foret',name:"La forêt de Bélouve",defi:true,
  sub:"Chaque case veut un demi. Mais les trois passes refusent tout rayon plus gros que 2/5 ! Comment faire ?",
  cols:10,rows:7,suns:[{x:0,y:4,dir:1}],
  targets:[{x:7,y:2,need:[1,2]},{x:4,y:0,need:[1,2]}],
  gates:[{x:2,y:2,max:[2,5]},{x:2,y:4,max:[2,5]},{x:2,y:5,max:[2,5]}],
  rocks:[[2,0],[5,0],[9,0],[2,1],[3,1],[2,3],[7,3],[0,6],[2,6],[3,6],[4,6],[5,6],[7,6],[9,6]],
  fruits:[[7,0]],
  tools:[mg(1,2,1),mg(0,1,1),b(1,0),s2(1,0,1),b(0,3),b(2,1),b(3,2),b(1,0),s3(1,0,1,2),b(0,1),s2(1,0,2)],
  sol:[[6,6,0],[4,8,0],[9,1,2],[0,6,2],[8,1,4],[1,3,4],[2,4,4],[5,1,5],[3,3,5],[7,8,5]],
  solMin:[[9,1,2],[1,3,2],[8,1,4],[10,3,4],[5,1,5],[0,3,5],[2,4,5]]},

 /* 5/6 = 1/3 + 1/3 + 1/6. Refait le 25/12/2026 : l'ancien était long, serré dans un coin. */
 {w:'foret',name:"Cinq sixièmes",defi:true,
  sub:"La case veut 5/6. Tu as un seul soleil et deux lentilles : par quoi commencer ?",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:3,y:0,need:[5,6]}],
  rocks:[[1,0],[2,0],[0,1],[2,1],[5,1],[6,1],[7,2],[0,5],[6,5],[8,5],[3,6]],
  fruits:[[1,6]],
  tools:[s2(2,1,3),s3(1,0,1,2),mg(0,1,0),mg(0,3,3),b(1,0),b(1,2),b(2,1),b(0,3),b(3,2)],
  sol:[[3,4,0],[7,8,0],[1,4,3],[2,8,3],[8,1,4],[0,4,4],[4,8,4]],
  solMin:[[3,4,0],[7,8,0],[1,4,3],[2,8,3],[0,4,4],[4,8,4]]},

 /* Le quart ne passe pas à 1/5 : il se fabrique derrière le mur, avec 1/6 + 1/12.
    Avant le 23/12, ce niveau se gagnait sans la lentille. */
 {w:'foret',name:"Les douzièmes",coursSiAbsent:['douzieme'],defi:true,
  sub:"Un demi, un quart, un douzième. Les deux passes s'arrêtent à 1/5. Où vas-tu fabriquer le quart ?",
  cols:10,rows:7,suns:[{x:0,y:2,dir:1}],
  targets:[{x:0,y:4,need:[1,2]},{x:8,y:3,need:[1,4]},{x:6,y:0,need:[1,12]}],
  gates:[{x:4,y:1,max:[1,5]},{x:4,y:4,max:[1,5]}],
  rocks:[[1,0],[4,0],[5,0],[8,0],[9,0],[0,1],[1,1],[4,2],[8,2],[9,2],[4,3],[2,4],[0,5],[3,5],[4,5],[5,5],[6,5],[2,6],[3,6],[4,6]],
  fruits:[[3,0]],
  tools:[b(2,3),b(1,0),s3(1,0,1,2),mg(2,1,1),b(1,2),b(2,3),b(2,1),b(0,1),s2(0,0,1),b(3,2),s2(1,0,2),s2(1,1,2)],
  sol:[[7,2,1],[2,3,1],[4,7,1],[10,2,2],[9,0,3],[0,2,3],[8,6,3],[3,7,3],[6,3,4],[1,6,4]],
  solMin:[[7,3,1],[10,6,1],[11,1,2],[2,3,2],[0,1,4],[6,3,4],[3,6,4],[1,8,4]]},

 /* ---------- Le volcan (4e) ---------- */
 {w:'volcan',name:"La loupe",cours:'loupe',
  sub:"Nouvel outil : la loupe ×2 concentre le rayon et le multiplie par 2. Observe l'épaisseur !",
  cols:9,rows:6,suns:[{x:0,y:2,dir:1}],
  targets:[{x:3,y:0,need:[1,3]},{x:8,y:2,need:[2,3]},{x:3,y:5,need:[1,3]}],
  rocks:[[6,4],[1,4],[6,0]],fruits:[[3,4]],
  tools:[s3(1,0,1,2),x2(1,1)],sol:[[0,3,2],[1,5,2]]},

 {w:'volcan',name:"Trois demis",cours:'depasse-un',
  sub:"Une case demande 3/2. Plus grand qu'un rayon entier ?! La loupe ×3 est là…",
  hint:"Que donne 1/2 × 3 ?",
  cols:9,rows:6,suns:[{x:0,y:2,dir:1}],
  targets:[{x:8,y:1,need:[3,2]},{x:8,y:4,need:[1,2]}],
  rocks:[[4,2],[5,2],[7,3],[1,5]],fruits:[[4,1],[5,4]],
  tools:[s2(1,0,2),b(0,1),x3(1,1),b(2,1)],
  sol:[[0,2,2],[1,2,1],[2,5,1],[3,2,4]]},

/* RATTRAPAGE (socle pédagogique, 18/12/2026, audit pédagogique §1.4) : ce niveau sert 1/9 ; le cours du neuvième vit
    à la canne, que le chemin de l'école contourne (spec du lot 2, A3-1).
    `coursSiAbsent` montre ce cours à l'arrivée SEULEMENT s'il n'a pas déjà été vu
    (save.cours) : l'élève passé par la canne ne le revoit pas. */
 {w:'volcan',name:"Bouquet de neuvièmes",coursSiAbsent:['neuvieme'],
  sub:"Des neuvièmes… des tiers de tiers ! Et une grande case à 2/3.",
  hint:"1/3 ÷ 3 = 1/9. Et 2/3 = 1/3 + 1/3, la lentille s'en charge.",
  cols:10,rows:8,suns:[{x:0,y:4,dir:1}],
  targets:[{x:9,y:1,need:[2,3]},{x:0,y:5,need:[1,9]},{x:9,y:5,need:[1,9]}],
  rocks:[[5,3],[7,4],[4,6],[8,6],[1,2]],
  fruits:[[4,1],[3,3],[6,5]],
  tools:[s3(1,0,1,2),s3(2,1,2,3),mg(1,0,1),b(0,1),b(1,0),b(0,1),b(1,0)],
  /* 23/12/2026 : 5 pièces et non 7 (recherche épuisée) */
  sol:[[0,2,4],[1,2,5],[2,3,1],[3,2,1],[4,3,4]]},

 /* RATTRAPAGE (contre-avis Codex, 18/12) : ce niveau affiche 1/9 et 2/9 et s'ouvre
    librement dans le volcan, sans passer par « Bouquet de neuvièmes ». */
 {w:'volcan',name:"Deux neuvièmes",coursSiAbsent:['neuvieme'],
  /* Lot H : la quatrième case, 1/3, n'était jamais nommée. */
  sub:"2/9, 1/9, un tiers, et un rayon entier à reconstruire. Les loupes vont chauffer.",
  hint:"1/9 × 2 = 2/9. Et 1/3 × 3 = 1 : le rayon entier renaît.",
  cols:10,rows:8,suns:[{x:0,y:4,dir:1}],
  targets:[{x:9,y:1,need:[2,9]},{x:9,y:2,need:[1,9]},{x:9,y:4,need:[1,1]},{x:2,y:7,need:[1,3]}],
  rocks:[[5,3],[7,3],[3,6],[6,6],[1,2],[8,5]],
  fruits:[[3,4],[5,1],[2,6]],
  tools:[s3(1,0,1,2),s3(1,1,2,0),x2(1,1),x3(1,1),b(0,1),b(2,1)],
  sol:[[0,2,4],[1,4,1],[2,6,1],[3,6,4],[4,2,1],[5,4,2]]},

 /* Refait le 23/12 (Gwenael : « il n'utilise pas la loupe »). Idée du monde : multiplier AVANT
    ou APRÈS avoir coupé. Une seule loupe pour deux cases à 1 : elle doit passer la première. */
 {w:'volcan',name:"Le grand labyrinthe",cours:'avant-apres',
  sub:"Un soleil qui vaut 1, et deux cases qui veulent chacune un rayon entier ! Une seule loupe pour les deux : où la poser ?",
  hint:"1 × 2 = 2, puis 2 ÷ 2 = 1. Et si tu coupes d'abord, qui profite de la loupe ?",
  cols:10,rows:8,suns:[{x:5,y:0,dir:2}],
  targets:[{x:1,y:0,need:[1,1]},{x:7,y:4,need:[1,1]}],
  rocks:[[2,0],[4,0],[6,0],[8,0],[4,2],[5,2],[6,2],[0,3],[0,4],[1,4],[9,4],[1,5],[3,5],[5,5],[8,5],[9,5],[0,6],[4,6],[7,6],[9,6],[4,7],[5,7]],
  fruits:[[2,1]],
  tools:[b(3,0),b(3,2),x2(1,1),b(2,3),b(1,2),s2(2,2,3),b(2,1),b(2,1),b(2,1)],
  sol:[[1,0,1],[3,5,1],[6,0,2],[2,2,2],[4,3,2],[0,1,3],[5,3,3],[7,3,4]],
  solMin:[[6,5,1],[2,6,1],[4,7,1],[0,1,3],[5,7,3]]},

 {w:'volcan',name:"L'éruption",
  sub:"Une case demande un rayon entier — mais tout ce que tu sais découper est bien plus petit…",
  hint:"Multiplier peut réparer ce qu'on a coupé : un sixième devient un tiers avec ×2, puis un entier avec ×3.",
  cols:10,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:9,y:1,need:[1,2]},{x:0,y:4,need:[1,6]},{x:9,y:4,need:[1,1]}],
  rocks:[[4,2],[6,2],[5,5],[3,6],[8,2],[6,6],[1,1]],
  /* 23/12/2026 (Gwenael : « fruits plus durs », plateau gardé) : la mangue du bas oblige à
     tout déplacer. Trois miroirs de plus dans la boîte, inutiles pour gagner. */
  fruits:[[6,0],[1,5]],
  tools:[s2(1,0,2),b(1,2),s3(2,1,2,3),x2(1,1),b(3,0),x3(1,1),b(0,3),b(0,1),x2(1,1)],
  sol:[[7,0,0],[1,9,0],[4,0,2],[6,1,2],[0,1,3],[2,1,4],[3,2,4],[5,4,4]],
  solMin:[[0,2,3],[2,2,4],[3,5,4],[5,7,4],[7,2,1]]},

 /* 23/12/2026 : la loupe ×3 sort de la boîte. Elle fabriquait 1/4 × 3 = 3/4 toute seule :
    le niveau se gagnait en 6 pièces, sans l'addition que la consigne annonce. Sans elle,
    la lentille est obligatoire (÷2 et ×2 ne donnent jamais 3/4) et la loupe ×2 aussi (les
    deux cases demandent 5/4 pour un soleil de 1). Minimum avec les trois fruits : 7 pièces
    (recherche épuisée). Il reste trois miroirs de trop. */
 {w:'volcan',name:"La Plaine des Sables",
  sub:"Couper, recoller, multiplier : tout à la fois. Bonne chance !",
  hint:"3/4 = 1/2 + 1/4. Et un quart passé à la loupe ×2 devient un demi.",
  cols:10,rows:8,suns:[{x:0,y:4,dir:1}],
  targets:[{x:9,y:2,need:[3,4]},{x:9,y:6,need:[1,2]}],
  rocks:[[4,4],[6,4],[7,4],[1,1],[7,0],[0,7],[8,5],[4,5]],
  fruits:[[4,2],[3,4],[7,6]],
  tools:[s2(1,0,2),s2(2,1,2),mg(1,0,1),x2(1,1),b(0,1),b(0,1),b(1,0),b(1,0),b(1,2),b(2,1)],
  sol:[[0,1,4],[4,1,2],[1,1,5],[2,3,2],[6,3,5],[9,1,6],[3,2,6]]},

 /* ----- Les défis du volcan (Gwenael, 23/12). ----- */
 /* 3/2 + 3/4 + 3/4 = 3 : la loupe ×3 doit prendre le soleil entier, avant toute coupe. */
 {w:'volcan',name:"Le Piton de la Fournaise",defi:true,
  sub:"Il faut 3/2, 3/4 et encore 3/4. Additionne : d'où peut venir autant de lumière ?",
  cols:10,rows:7,suns:[{x:4,y:0,dir:2}],
  targets:[{x:6,y:6,need:[3,2]},{x:9,y:2,need:[3,4]},{x:0,y:2,need:[3,4]}],
  rocks:[[0,0],[6,0],[8,0],[9,0],[1,1],[2,1],[5,3],[1,4],[2,4],[4,4],[3,5],[4,5],[7,5],[8,5],[0,6],[4,6],[5,6]],
  fruits:[[5,5]],
  tools:[x2(2,2),b(2,1),b(1,2),b(2,3),s2(3,2,3),b(2,3),s2(1,0,2),x3(1,1),b(3,2),b(2,1),b(2,3),s2(0,1,3)],
  sol:[[1,4,1],[7,5,1],[2,6,1],[11,7,2],[9,6,3],[6,7,3],[8,5,4],[4,6,4],[3,7,4],[0,6,5]],
  solMin:[[8,3,1],[11,6,1],[2,9,1],[3,3,2],[1,4,2],[7,5,2],[6,6,2]]},

 /* 5/4 = 1/2 + 3/4 : couper, multiplier UNE part, recoller, dans un vrai labyrinthe. */
 {w:'volcan',name:"Le labyrinthe de lave",defi:true,
  sub:"Dans la lave, une case veut 5/4 et l'autre 1/4. Quelle part vas-tu faire grandir ?",
  cols:10,rows:8,suns:[{x:9,y:5,dir:3}],
  targets:[{x:1,y:0,need:[5,4]},{x:6,y:7,need:[1,4]}],
  rocks:[[0,0],[1,1],[3,1],[7,1],[0,2],[5,2],[6,2],[0,3],[2,3],[0,4],[2,4],[3,4],[4,4],[7,4],[9,4],[0,5],[2,5],[3,5],[5,5],[0,6],[1,6],[2,6],[5,6],[8,6],[9,6],[4,7],[7,7],[8,7]],
  fruits:[[3,2]],
  tools:[b(0,3),b(2,3),x3(3,3),s2(3,2,3),x2(0,0),mg(0,3,3),s2(0,0,3),b(3,2),b(3,0),s2(3,2,3),b(3,0)],
  sol:[[5,2,0],[2,3,0],[3,4,0],[0,8,0],[4,2,1],[8,2,2],[1,4,2],[9,6,3],[6,8,3],[10,8,5]],
  solMin:[[5,4,0],[0,8,0],[8,4,3],[2,5,3],[3,6,3],[6,8,3],[10,8,5]]},

 /* Une seule loupe ×3 pour faire 2 avec des tiers : (1/3 + 1/3) × 3. Additionner d'abord. */
 {w:'volcan',name:"Le cœur du volcan",defi:true,
  sub:"Derrière le mur, un détour où rien de plus gros qu'un tiers ne passe. En haut, une case veut 2 rayons entiers ! Et la mangue exige 2/3.",
  cols:10,rows:7,suns:[{x:9,y:4,dir:3}],
  targets:[{x:5,y:0,need:[2,1]},{x:7,y:6,need:[1,3]}],
  gates:[{x:4,y:2,max:[1,3]},{x:4,y:5,max:[1,3]}],
  rocks:[[0,0],[2,0],[4,0],[6,0],[0,1],[1,1],[2,1],[4,1],[0,2],[1,2],[8,2],[0,3],[2,3],[4,3],[0,4],[2,4],[4,4],[0,5],[1,5],[9,5],[0,6],[1,6],[4,6],[8,6],[9,6]],
  fruits:[[7,2,[2,3]]],
  tools:[s2(1,0,2),b(3,2),x2(1,1),x3(0,0),s3(3,0,2,3),b(0,1),mg(0,1,0),b(2,1),b(0,3),b(2,3),b(3,0)],
  sol:[[3,5,1],[1,6,1],[8,7,1],[10,5,2],[9,6,2],[5,5,3],[6,7,3],[4,5,4],[7,5,5],[2,6,5],[0,7,5]],
  solMin:[[3,5,1],[5,3,2],[6,5,2],[1,8,4],[10,3,5],[4,5,5],[9,8,5],[7,5,6]]},

 /* ---------- Les soleils (sources spéciales) ---------- */
 {w:'soleils',name:"Un soleil qui vaut 2",cours:'quantite',
  sub:"Ce soleil-là vaut 2. Un seul prisme ÷2 et deux maisons à éclairer : que vaut chaque moitié du rayon ?",
  cols:8,rows:6,suns:[{x:0,y:2,dir:1,val:[2,1]}],
  targets:[{x:3,y:0,need:[1,1]},{x:3,y:5,need:[1,1]}],
  rocks:[[5,1],[5,4]],fruits:[[3,4]],
  tools:[s2(1,0,2)],sol:[[0,3,2]]},

 {w:'soleils',name:"Deux tiers d'un coup",cours:'quotient',
  sub:"Ce soleil-là vaut 2. Le prisme ÷3 le partage en trois parts égales : que vaut chaque part ?",
  cols:9,rows:6,suns:[{x:0,y:2,dir:1,val:[2,1]}],
  targets:[{x:4,y:0,need:[2,3]},{x:8,y:2,need:[2,3]},{x:4,y:5,need:[2,3]}],
  rocks:[[2,4],[6,1]],fruits:[[6,2]],
  tools:[s3(1,0,1,2)],sol:[[0,4,2]]},

 {w:'soleils',name:"Deux soleils",cours:'petit-soleil',
  /* Lot H : « Nouveau : DEUX soleils » mentait depuis que la canne s'est intercalée —
     « La croisée des rayons » en montre deux au 16ᵉ niveau. La vraie première fois,
     ici, c'est un soleil qui vaut MOINS que 1 : « Un soleil qui vaut 2 » (43) en a
     déjà montré un qui ne vaut pas 1, donc le mot « moins » porte tout le neuf. */
  sub:"Nouveau : un soleil qui vaut moins que 1 ! Ils sont deux, et chacun n'apporte qu'un demi… mais la case veut un rayon entier.",
  cols:9,rows:6,suns:[{x:0,y:1,dir:1,val:[1,2]},{x:0,y:4,dir:1,val:[1,2]}],
  targets:[{x:8,y:3,need:[1,1]}],
  rocks:[[2,2],[6,1],[2,5],[7,0]],fruits:[[2,1],[6,3]],
  tools:[b(1,2),b(1,0),mg(2,0,1)],
  sol:[[0,4,1],[1,4,4],[2,4,3]]},

 /* Refait le 25/12/2026 : l'ancien avait exactement les pièces et les gestes de « Trois quarts ». */
 {w:'soleils',name:"Un et demi",
  sub:"Le grand soleil peut-il fabriquer un rayon et demi ?",
  hint:"3/2 = 1 + 1/2. Coupe le 2 en deux, puis recoupe une part.",
  cols:8,rows:7,suns:[{x:7,y:3,dir:3,val:[2,1]}],
  targets:[{x:6,y:1,need:[3,2]},{x:3,y:5,need:[1,2]}],
  rocks:[[1,0],[3,0],[4,0],[5,0],[5,1],[1,2],[2,2],[4,2],[7,4]],
  fruits:[[4,4],[6,4]],
  tools:[s2(2,1,3),s2(3,2,3),mg(1,2,1),b(0,1),b(3,2),b(1,2),b(1,0)],
  sol:[[4,4,3],[1,5,3],[0,4,5],[2,5,5],[6,6,5]]},

 {w:'soleils',name:"Trois petits soleils",
  sub:"Trois petits soleils : 1/2, 1/3, 1/6. Ensemble, ils peuvent tout.",
  hint:"Additionne les deux plus petits d'abord : 1/3 + 1/6 = ?",
  cols:10,rows:7,suns:[{x:0,y:1,dir:1,val:[1,2]},{x:0,y:3,dir:1,val:[1,3]},{x:0,y:5,dir:1,val:[1,6]}],
  targets:[{x:9,y:3,need:[1,1]}],
  rocks:[[2,2],[5,4],[3,0],[8,5],[2,6],[5,0]],
  fruits:[[2,1],[5,3],[2,5]],
  tools:[mg(1,0,1),mg(1,2,1),b(1,0),b(1,2),b(0,1)],
  sol:[[0,4,3],[1,7,3],[2,4,5],[3,7,1]]},

 /* ----- Refonte des soleils (Gwenael, 23/12) : 1 à 5 intouchables. Le monde passe en 5e :
    c'est ici qu'on additionne deux fractions dont aucun dénominateur n'est multiple de l'autre. */
 {w:'soleils',name:"Le demi et le tiers",cours:'demi-et-tiers',
  sub:"Un soleil vaut 1/2, l'autre 2/3. Une case veut 1/3, l'autre veut 5/6. Qui coupes-tu, et que recolles-tu ?",
  hint:"2/3 ÷ 2 = 1/3. Et 5/6 = 3/6 + 2/6.",
  cols:9,rows:6,suns:[{x:0,y:1,dir:1,val:[1,2]},{x:4,y:5,dir:0,val:[2,3]}],
  targets:[{x:6,y:1,need:[5,6]},{x:3,y:0,need:[1,3]}],
  rocks:[[6,0],[2,2],[3,3],[5,3],[7,3],[8,3],[6,4],[8,4],[0,5],[1,5],[2,5],[5,5],[6,5]],
  fruits:[[7,1]],
  tools:[b(1,0),s2(0,1,3),b(3,0),b(0,3),mg(1,2,1),b(1,2)],
  sol:[[5,5,1],[3,8,1],[2,3,2],[1,4,2],[4,5,2],[0,8,2]],
  solMin:[[1,4,0],[5,5,0],[4,5,1]]},

 {w:'soleils',name:"Quatre tiers",
  sub:"4/3, c'est plus grand que 1. Le grand soleil vaut 2 : combien de parts vas-tu recoller ?",
  hint:"4/3 = 2/3 + 2/3. Et 2 ÷ 3 = 2/3.",
  cols:9,rows:7,suns:[{x:0,y:2,dir:1,val:[2,1]}],
  targets:[{x:0,y:0,need:[4,3]},{x:8,y:4,need:[2,3]}],
  rocks:[[8,0],[1,1],[2,1],[3,1],[5,1],[0,3],[6,3],[0,4],[1,4],[4,5],[5,5],[6,5],[0,6],[2,6],[3,6],[4,6],[5,6],[8,6]],
  fruits:[[2,3]],
  tools:[b(2,1),b(1,2),b(2,1),b(0,3),b(0,3),s3(1,0,1,2),mg(0,3,0),b(1,0)],
  sol:[[3,4,0],[1,1,2],[6,4,2],[4,5,2],[0,1,3],[5,4,3],[7,5,3],[2,4,4]],
  solMin:[[3,7,0],[6,7,1],[4,8,1],[5,7,2],[7,8,2],[0,7,4]]},

 {w:'soleils',name:"Les soleils jumeaux",defi:true,
  sub:"Deux soleils entiers, une case qui veut un rayon et demi. Lequel vas-tu découper ? Et le fruit n'accepte qu'un rayon de 3/2 !",
  hint:"3/2 = 1 + 1/2 : garde un soleil entier, coupe l'autre.",
  cols:10,rows:7,suns:[{x:0,y:3,dir:1},{x:4,y:0,dir:2}],
  targets:[{x:3,y:6,need:[3,2]},{x:5,y:3,need:[1,2]}],
  rocks:[[3,0],[7,0],[0,1],[8,1],[1,2],[3,2],[7,2],[8,2],[9,2],[7,3],[9,3],[1,4],[7,4],[8,4],[5,5],[7,5],[8,5],[9,5],[0,6],[4,6],[5,6],[6,6],[7,6],[9,6]],
  fruits:[[6,3,[3,2]]],
  tools:[b(2,1),b(1,0),b(2,3),b(1,2),s2(2,1,2),b(0,1),b(3,2),mg(1,2,1),b(1,2)],
  sol:[[5,2,1],[3,5,1],[4,4,2],[7,5,2],[8,6,2],[1,2,3],[0,4,3],[6,3,4],[2,6,4]],
  solMin:[[3,2,3],[4,4,3],[6,1,5],[2,4,5],[0,1,6],[7,2,6]]},

 {w:'soleils',name:"La passe des soleils",defi:true,
  sub:"Un soleil qui vaut 2, un soleil qui vaut 1/2, et trois passes. Qui passe où ?",
  hint:"Le rayon de 2 est trop épais : coupe-le d'abord. Derrière, 1/2 + 1/2 = 1.",
  cols:10,rows:7,suns:[{x:0,y:2,dir:1,val:[2,1]},{x:0,y:3,dir:1,val:[1,2]}],
  targets:[{x:8,y:4,need:[1,1]},{x:3,y:1,need:[1,1]},{x:5,y:5,need:[1,2]}],
  gates:[{x:2,y:1,max:[1,1]},{x:2,y:2,max:[1,1]},{x:2,y:3,max:[1,2]}],
  rocks:[[2,0],[6,0],[9,0],[9,1],[2,4],[0,5],[2,5],[4,5],[6,5],[0,6],[1,6],[2,6],[4,6],[5,6],[6,6],[9,6]],
  fruits:[[4,1,[1,2]]],
  tools:[b(1,2),s2(1,0,1),s2(1,0,2),s2(1,0,1),b(2,1),b(0,1),b(0,1),mg(1,2,2)],
  sol:[[5,4,0],[0,5,0],[6,1,1],[1,1,2],[2,4,2],[7,4,3],[4,4,4]],
  solMin:[[5,1,1],[6,5,1],[0,8,1],[1,1,2],[2,5,2],[7,8,3]]},

 /* ----- Les défis des soleils. ----- */
 /* 7/6 = 1/2 + 2/3 : une moitié du petit soleil et un tiers du grand. */
 {w:'soleils',name:"L'éclipse",defi:true,
  sub:"7/6, c'est à peine plus qu'un rayon entier. Quel soleil donne quoi ?",
  cols:10,rows:7,suns:[{x:1,y:6,dir:0},{x:8,y:0,dir:2,val:[2,1]}],
  targets:[{x:4,y:6,need:[7,6]},{x:0,y:6,need:[1,2]},{x:0,y:2,need:[2,3]}],
  rocks:[[0,0],[0,1],[6,1],[3,2],[4,2],[2,4],[4,4],[8,4],[7,5],[8,5],[2,6],[7,6],[8,6]],
  fruits:[[1,0,[1,3]],[5,1,[2,3]]],
  tools:[b(3,0),s2(2,1,2),b(3,2),b(0,3),mg(1,2,1),b(1,2),b(2,3),b(2,3),s2(0,1,3),s3(3,0,2,3)],
  sol:[[8,5,0],[0,0,3],[9,5,3],[6,8,3],[2,0,4],[3,1,4],[1,0,5],[4,5,5],[5,6,5],[7,6,6]],
  solMin:[[0,0,3],[9,3,3],[6,8,3],[2,0,5],[8,1,5],[4,3,5],[5,4,5]]},

 /* 3/4 ne passe pas à 2/3 : il faut comparer, puis voir que 3/4 ÷ 3 = 1/4. */
 {w:'soleils',name:"Le rayon vert",defi:true,
  sub:"Un soleil de 3/4, un soleil de 2/3, et des passes à 2/3. La case veut 11/12 : il ne manque presque rien…",
  cols:10,rows:7,suns:[{x:0,y:1,dir:1,val:[3,4]},{x:0,y:4,dir:1,val:[2,3]}],
  targets:[{x:9,y:6,need:[11,12]},{x:3,y:5,need:[1,4]}],
  gates:[{x:5,y:2,max:[2,3]},{x:5,y:6,max:[2,3]}],
  rocks:[[4,0],[5,0],[6,0],[8,0],[5,1],[0,2],[1,2],[0,3],[5,3],[6,3],[7,3],[5,4],[6,4],[7,4],[1,5],[5,5],[6,5],[0,6],[1,6],[2,6]],
  fruits:[[4,3]],
  tools:[b(3,0),s3(2,1,2,3),b(2,1),s2(2,1,3),b(1,2),mg(2,1,1),b(3,2),b(0,3),b(1,2),b(1,0)],
  sol:[[6,2,0],[7,3,0],[4,4,1],[2,2,2],[8,8,2],[9,3,4],[0,3,6],[1,4,6],[5,8,6]],
  solMin:[[4,3,1],[6,8,1],[7,9,1],[1,3,2],[9,9,2],[8,4,4],[2,4,6],[5,8,6]]},

 /* ---------- Le marché (écritures) ---------- */
 /* Refait le 25/12/2026 : l'ancien était le plateau de « Trois écritures » (pitons). */
 {w:'marche',name:"Écritures décimales",cours:'decimales',
  sub:"Au marché, les étiquettes s'écrivent avec une virgule. Quelle part de rayon se cache sous 0,5 ? Et sous 0,25 ?",
  cols:9,rows:7,suns:[{x:8,y:5,dir:3}],
  targets:[{x:2,y:3,need:[1,2],disp:"0,5"},{x:5,y:0,need:[1,4],disp:"0,25"},{x:2,y:2,need:[1,4],disp:"0,25"}],
  rocks:[[1,0],[0,1],[1,1],[6,2],[1,4],[5,4],[7,4],[0,5],[7,6],[8,6]],
  fruits:[[3,1]],
  tools:[s2(3,0,3),s2(0,0,3),b(3,2),b(0,3),b(3,0)],
  sol:[[2,2,1],[1,5,1],[0,5,3],[3,6,3],[4,6,5]],
  solMin:[[1,5,2],[0,5,3],[3,6,3],[4,6,5]]},

 {w:'marche',name:"Les pourcentages",cours:'pourcentages',
  sub:"Ici, 100 %, c'est le rayon entier. Un étal veut 50 %, un autre 25 %, le dernier 0,25. Deux étals demandent la même chose : lesquels ?",
  hint:"50 % = 1/2. Et 25 % = 0,25 = 1/4.",
  cols:9,rows:7,suns:[{x:5,y:0,dir:2}],
  targets:[{x:8,y:4,need:[1,2],disp:"50 %"},{x:3,y:0,need:[1,4],disp:"25 %"},{x:4,y:6,need:[1,4],disp:"0,25"}],
  rocks:[[1,1],[2,1],[2,2],[6,2],[8,2],[2,3],[1,5],[6,6],[8,6]],
  fruits:[[4,2]],
  tools:[b(2,1),b(1,2),s2(2,1,3),s3(2,1,2,3),b(3,0),s2(3,2,3)],
  sol:[[4,3,1],[5,4,1],[2,5,1],[1,7,1],[0,7,4]],
  solMin:[[4,3,4],[5,4,4],[2,5,4]]},

 /* « Rendre la monnaie » (25/12/2026, aimé par Gwenael) remplace « L'étiquette 0,75 », qui refaisait
    « Trois quarts » et « Le marché rusé ». virgule:true : les rayons et le soleil s'écrivent aussi avec une virgule. */
 {w:'marche',name:"Rendre la monnaie",virgule:true,
  sub:"Tu as 0,6 en tout. Un étal veut 0,5, et l'autre attend sa monnaie : 0,1. Rien ne doit se perdre !",
  hint:"Coupe 0,6 en deux, ou en trois, et regarde les parts. Laquelle peux-tu recouper pour obtenir 0,1 ?",
  cols:9,rows:7,suns:[{x:4,y:0,dir:2,val:[3,5]}],
  targets:[{x:7,y:6,need:[1,2],disp:"0,5"},{x:2,y:6,need:[1,10],disp:"0,1"}],
  rocks:[[8,1],[3,2],[6,2],[1,3],[6,4],[8,4],[3,5],[6,5],[3,6]],
  fruits:[[1,5]],
  tools:[s2(2,1,2),b(1,2),mg(1,2,1),b(3,2),s3(2,1,2,3),b(2,1),s2(3,2,3),b(2,3),mg(1,2,2),b(2,1)],
  sol:[[0,4,1],[1,5,1],[3,1,4],[4,4,4],[8,5,4],[5,1,6],[9,4,6],[2,5,6]],
  solMin:[[3,2,1],[4,4,1],[1,7,1],[0,2,3],[2,4,3],[8,7,3]]},

 /* 75 % : trois fois 25 %, ou 50 % + 25 %. Les deux gagnent : la loupe est plus courte, seule la somme prend la mangue. */
 {w:'marche',name:"Remise de 25 %",
  sub:"Une remise de 25 % : on ne paie plus que 75 %. Un seul rayon entier pour servir 75 % et 25 %… fais les comptes !",
  hint:"75 %, c'est 3 fois 25 %. C'est aussi 50 % + 25 % : une seule des deux façons donne la mangue.",
  cols:10,rows:7,suns:[{x:5,y:0,dir:2}],
  targets:[{x:0,y:6,need:[3,4],disp:"75 %"},{x:2,y:0,need:[1,4],disp:"25 %"}],
  rocks:[[3,0],[1,1],[5,2],[8,2],[3,4],[6,6]],
  fruits:[[3,5,[1,2]]],
  tools:[x3(2,2),s2(3,0,2),b(3,2),mg(2,3,3),b(2,3),b(2,3),s2(2,2,3)],
  sol:[[2,4,1],[4,5,1],[1,2,5],[6,4,5],[3,2,6],[5,4,6]],
  solMin:[[1,2,1],[6,5,1],[0,2,2],[4,2,6]]},

 /* Cible redessinée (lot vérité, 17/08). L'ancien plateau laissait la rangée du
    soleil LIBRE jusqu'à la case 100 % : le rayon entier gagnait tout seul, et le
    ×3 « piège » offrait même 1/3 × 3 = 1 sans lentille — R = 42, l'addition
    annoncée n'était jamais obligatoire. Désormais un mur coupe le plateau et ses
    deux passes ne laissent passer que 2/3 au maximum : il FAUT couper en tiers,
    doubler, franchir, puis recoller. Mesuré au solveur (budgets épuisés, aucun
    débordement) : sans lentille AUCUNE victoire, sans ×2 aucune, sans ÷3 aucune.
    R = 4 250 (voisins : 6 647 avant, 225 après), Rtout = 113 886 — les mangues
    exigent le grand détour sud, la couche ☀☀☀ flambe, comme la doctrine le
    permet. Le ×3 tricheur sort de la boîte ; solMin gagne en 5 pièces sans tout
    ramasser. */
 {w:'marche',name:"L'addition du marché",cours:'cent-pour-cent',
  sub:"Un étal veut 100 % du rayon, l'autre en veut 1/3. Il n'y en aura jamais assez… sauf avec une loupe. Où la poser ?",
  hint:"1/3 × 2 = 2/3. Et 2/3 + 1/3 = 3/3 = 100 %.",
  cols:10,rows:7,suns:[{x:0,y:4,dir:1}],
  targets:[{x:1,y:1,need:[1,1],disp:"100 %"},{x:1,y:5,need:[1,3],disp:"1/3"}],
  rocks:[[6,0],[9,0],[3,1],[0,2],[3,2],[4,2],[5,2],[5,4],[3,5],[6,5],[3,6],[8,6]],
  fruits:[[7,4]],
  tools:[s3(1,0,1,2),mg(0,3,0),x3(1,1),b(0,3),b(1,2),x2(0,0),b(2,1),b(1,0)],
  sol:[[1,1,3],[3,7,3],[0,1,4],[4,4,4],[5,7,5],[6,4,6],[7,7,6]],
  solMin:[[1,1,2],[3,2,2],[5,2,3],[0,1,4],[7,2,4]]},

 /* Étiquettes RÉÉCRITES le 23/12/2026 (décision de Gwenael du 19/12). Le soleil vaut 2,
    et « 100 % » s'affichait sur la valeur 1, « 25 % » sur 1/4 : faux, un pourcentage se
    prend d'un tout, et le tout est ici le grand soleil. 50 % de 2 = 1, 25 % de 2 = 1/2 ;
    0,25 et 1/4 comptent en rayons. Le plateau ne bouge pas. */
 {w:'marche',name:"Le grand marché",cours:'pourcentage-tout',
  sub:"Le grand soleil vaut 2. Ici, 100 %, c'est ce soleil tout entier. Que valent 50 % et 25 % de ce soleil ? Attention : 0,25 et 1/4, eux, se comptent en rayons.",
  hint:"25 % du grand soleil, c'est le quart de 2. Commence par le couper en deux.",
  cols:10,rows:7,suns:[{x:7,y:6,dir:0,val:[2,1]}],
  targets:[{x:0,y:5,need:[1,1],disp:"50 %"},{x:4,y:0,need:[1,2],disp:"25 %"},{x:9,y:2,need:[1,4],disp:"0,25"},{x:7,y:3,need:[1,4],disp:"1/4"}],
  rocks:[[3,0],[7,0],[8,0],[3,1],[7,1],[8,1],[1,2],[2,2],[0,3],[3,3],[5,3],[9,3],[2,4],[5,4],[5,6],[6,6],[8,6]],
  fruits:[[5,0]],
  tools:[b(1,2),s2(0,0,1),b(2,3),s2(1,1,2),b(0,3),b(0,1),s2(3,0,3)],
  sol:[[4,6,0],[1,6,2],[3,7,2],[5,7,4],[0,8,4],[6,6,5],[2,8,5]],
  solMin:[[1,4,2],[3,7,2],[6,4,5],[4,7,5]]},

 /* Refait le 25/12/2026 : l'ancien refaisait « Le tamis » (deux passes, 1/4 + 1/4). */
 {w:'marche',name:"La balance",
  sub:"La passe refuse tout ce qui dépasse 0,3. Un tiers de rayon passe-t-il ? Et un quart ?",
  hint:"1/4 = 0,25, et 0,25 < 0,3. Il faut couper deux fois avant la passe.",
  cols:8,rows:7,suns:[{x:5,y:0,dir:2}],
  targets:[{x:5,y:5,need:[1,2],disp:"0,5"},{x:3,y:6,need:[1,4],disp:"0,25"}],
  gates:[{x:3,y:1,max:[3,10],disp:"0,3"}],
  rocks:[[3,0],[3,2],[0,3],[3,3],[7,3],[2,4],[3,4],[7,4],[2,6]],
  fruits:[[7,6]],
  tools:[s2(3,2,3),s2(2,2,3),b(1,2),b(3,2),b(2,1),b(0,3),b(2,1),s3(2,1,2,3)],
  sol:[[3,1,1],[0,4,1],[1,5,1],[4,1,5],[2,3,5],[6,4,6]],
  solMin:[[3,1,1],[0,4,1],[1,5,1],[4,1,5],[2,3,5]]},

 /* Essayé et validé par Gwenael le 23/12 (« amusant ») : plateau gardé, une mangue et des miroirs en plus. */
 {w:'marche',name:"Le marché rusé",
  sub:"Il faut 0,75. Les prismes ne manquent pas : lesquels vas-tu prendre ?",
  hint:"0,75 = 1/2 + 1/4.",
  cols:9,rows:7,suns:[{x:8,y:3,dir:3}],
  targets:[{x:4,y:6,need:[3,4],disp:"0,75"}],
  rocks:[[2,0],[3,0],[5,0],[6,4],[2,5],[5,5],[8,5],[1,6]],
  fruits:[[2,3]],
  tools:[s3(2,1,2,3),b(0,3),b(2,3),b(3,0),b(1,2),b(2,1),mg(2,3,2),s3(2,1,2,3),s2(3,3,2),s2(3,0,2)],
  sol:[[8,1,2],[1,5,2],[5,1,3],[4,4,3],[9,5,3],[6,4,4],[2,5,4]],
  solMin:[[9,4,3],[8,5,3],[6,4,4],[2,5,4]]},

 /* ----- Les défis du marché. ----- */
 /* 0,625 + 37,5 % = 1 : 5/8 = 1/2 + 1/8 et 3/8 = 1/4 + 1/8, sans rien perdre. */
 {w:'marche',name:"Le marché de nuit",defi:true,
  sub:"0,625 pour l'un, 37,5 % pour l'autre. Ajoute les deux : combien de lumière as-tu le droit de perdre ?",
  cols:10,rows:7,suns:[{x:7,y:0,dir:2}],
  targets:[{x:9,y:0,need:[5,8],disp:"0,625"},{x:1,y:6,need:[3,8],disp:"37,5 %"}],
  rocks:[[0,0],[1,0],[8,0],[0,1],[2,1],[3,1],[8,1],[2,2],[3,3],[8,3],[0,4],[1,4],[0,6],[5,6]],
  fruits:[[4,5,[1,8]]],
  tools:[b(3,2),s2(2,1,2),b(2,3),mg(2,3,3),b(2,3),mg(1,0,0),b(1,0),s2(1,1,2),s3(2,1,2,3),s2(2,1,2)],
  sol:[[1,7,2],[5,9,2],[0,2,4],[2,7,4],[9,2,5],[7,3,5],[6,9,5],[3,2,6],[4,3,6]],
  solMin:[[1,7,2],[5,9,2],[9,7,4],[7,8,4],[6,9,4],[0,1,5],[3,7,5],[2,8,5]]},

 /* 1,5 = 1,25 + 0,25, avec 3/2 ÷ 3 = 1/2. */
 {w:'marche',name:"Le compte juste",defi:true,
  sub:"Le soleil vaut 3/2, c'est-à-dire 1,5. Un étal veut 1,25, l'autre 0,25. Et une mangue n'accepte que 1/2.",
  cols:10,rows:7,suns:[{x:0,y:2,dir:1,val:[3,2]}],
  targets:[{x:7,y:0,need:[5,4],disp:"1,25"},{x:9,y:3,need:[1,4],disp:"0,25"}],
  rocks:[[2,0],[4,0],[9,0],[8,1],[0,4],[5,4],[6,4],[3,6],[4,6],[7,6],[9,6]],
  fruits:[[1,5,[1,2]],[4,1]],
  tools:[s3(1,0,1,2),mg(0,1,0),s2(1,0,1),mg(0,1,1),b(1,2),b(1,0),b(2,1),b(0,1),s3(1,0,1,2)],
  sol:[[7,1,1],[3,2,1],[1,7,1],[0,1,2],[2,7,2],[4,9,2],[6,1,6],[5,2,6]],
  solMin:[[7,5,0],[3,6,0],[0,5,2],[1,6,2],[6,5,3],[2,6,3]]},

 /* ---------- Les tunnels : un niveau par monde passé, un mélange, deux défis (23/12/2026) ---------- */
 /* Refait le 25/12/2026 : le rayon doit reculer avant d'être coupé. */
 {w:'tunnels',name:"Le tiers et le sixième",
  sub:"Deux cases en haut, un seul soleil. Il faut 1/3 et 1/6.",
  hint:"Un prisme ne marche que dans un sens. Fais arriver la lumière par en dessous.",
  cols:8,rows:6,suns:[{x:7,y:2,dir:3}],
  targets:[{x:5,y:0,need:[1,3]},{x:0,y:0,need:[1,6]}],
  rocks:[[3,0],[2,1],[3,1],[4,1],[6,1],[0,3],[1,3],[1,4],[3,4],[5,4],[7,5]],
  fruits:[[1,1]],
  tools:[s2(3,0,3),s3(0,0,1,3),b(0,3),b(3,2),b(2,1),b(2,3),b(3,0)],
  sol:[[2,1,0],[0,1,2],[1,5,2],[3,6,2],[6,5,3],[5,6,3]],
  solMin:[[0,0,2],[1,5,2],[3,6,2],[6,5,3],[5,6,3]]},

 {w:'tunnels',name:"Le tiers oublié",
  sub:"La case ne s'ouvre que d'un côté. Le letchi, lui, est marqué 1/6.",
  hint:"1/3 ÷ 2 = 1/6. D'où vient le tiers que tu peux encore couper ?",
  cols:8,rows:7,suns:[{x:0,y:4,dir:1}],
  targets:[{x:6,y:3,need:[1,3],porte:0}],
  rocks:[[0,0],[2,0],[4,0],[6,0],[1,1],[3,1],[4,1],[7,1],[0,3],[2,3],[7,3],[6,4],[0,5],[5,5],[2,6],[7,6]],
  fruits:[[4,3,[1,6]]],
  tools:[b(1,0),s2(0,1,3),b(1,2),s3(2,1,2,3),b(3,0),b(1,2),b(0,1)],
  sol:[[6,1,2],[2,6,2],[1,3,3],[5,2,4],[4,1,5],[3,2,5],[0,3,5]],
  solMin:[[6,5,1],[2,6,1],[3,6,2],[0,5,4]]},

 /* Casse-tête court (25/12/2026) : on coupe d'abord sur la ligne droite, et ça ne marche jamais. */
 {w:'tunnels',name:"Droit au but",
  sub:"Le soleil éclaire déjà la case B. Dommage, il lui en faut seulement la moitié.",
  hint:"Le prisme ne va pas sur le chemin le plus court.",
  cols:7,rows:6,suns:[{x:0,y:1,dir:1}],
  targets:[{x:5,y:5,need:[1,2]},{x:6,y:1,need:[1,2]}],
  rocks:[[2,0],[4,0],[2,2],[4,2],[0,5],[6,5]],
  fruits:[[4,4]],
  tools:[s2(1,0,1),b(3,0),b(0,1),b(0,3),b(2,1),b(1,2)],
  sol:[[5,1,1],[2,3,1],[1,3,3],[3,4,3],[4,1,5],[0,4,5]],
  solMin:[[5,1,1],[2,3,1],[4,1,5],[0,3,5]]},

 /* Refait le 25/12/2026 : deux passes ouvertes, mais un des deux rayons doit contourner le mur. */
 {w:'tunnels',name:"Trop gros pour passer",
  sub:"2/8 et 2/12. Les deux passes refusent tout ce qui dépasse 1/5 : lequel des deux rayons peut les traverser ?",
  hint:"2/8 = 1/4 et 2/12 = 1/6. Compare-les à 1/5. Celui qui ne passe pas doit faire le tour.",
  cols:9,rows:7,suns:[{x:0,y:6,dir:1}],
  targets:[{x:8,y:0,need:[1,4],disp:"2/8"},{x:0,y:0,need:[1,6],disp:"2/12"}],
  gates:[{x:4,y:2,max:[1,5],sens:"v"},{x:6,y:2,max:[1,5],sens:"v"}],
  rocks:[[3,1],[2,2],[3,2],[5,2],[7,2],[2,3],[5,3],[2,4],[6,4],[0,5],[3,5],[7,6]],
  fruits:[[3,3]],
  tools:[s2(1,0,1),s2(0,0,1),s3(3,0,2,3),b(0,3),b(0,1),b(1,0),b(0,3),b(3,0)],
  sol:[[3,4,0],[7,3,4],[2,4,4],[6,5,4],[1,5,5],[0,8,5],[5,5,6]],
  solMin:[[3,4,0],[2,4,4],[6,5,4],[1,5,5],[0,8,5],[5,5,6]]},

 {w:'tunnels',name:"Deux façons de faire 2/3",
  sub:"Il y a deux façons de fabriquer 2/3. Une seule t'offre le letchi.",
  hint:"1/3 + 1/3 = 2/3, mais aussi 1/2 + 1/6 = 2/3.",
  cols:9,rows:7,suns:[{x:0,y:4,dir:1}],
  targets:[{x:0,y:3,need:[2,3]}],
  rocks:[[0,0],[3,0],[4,0],[4,1],[8,1],[1,2],[3,4],[8,4],[5,5]],
  fruits:[[3,3,[1,6]]],
  tools:[s3(1,0,1,2),mg(0,3,3),b(2,3),b(3,0),b(0,1),b(0,3),s2(1,1,2),b(1,0)],
  sol:[[1,2,3],[5,4,3],[6,1,4],[7,2,4],[4,0,5],[0,4,5],[3,0,6],[2,1,6]],
  solMin:[[1,1,3],[5,2,3],[0,1,4],[7,2,4]]},

 {w:'tunnels',name:"La loupe au bon moment",
  sub:"Tu dois fabriquer 3/4. À quel moment multiplier par 3 ?",
  hint:"3/4, c'est la moitié de 3/2.",
  cols:9,rows:7,suns:[{x:0,y:3,dir:1}],
  targets:[{x:8,y:2,need:[3,4]}],
  rocks:[[5,0],[7,0],[7,1],[3,3],[7,3],[0,4],[1,4],[3,4],[5,4],[1,5],[7,5],[1,6]],
  fruits:[[5,3,[3,2]]],
  tools:[b(1,0),b(2,1),s2(3,0,2),x3(0,0),b(0,3),b(1,2),s2(2,1,3),b(1,0)],
  sol:[[5,2,3],[2,4,3],[4,6,3],[3,6,4],[6,2,5],[0,6,5],[1,4,6],[7,8,6]],
  solMin:[[2,0,0],[4,1,0],[3,1,1],[6,0,2],[0,1,3]]},

 /* Refait le 25/12/2026 : les deux soleils visent la mauvaise case, il faut les croiser. */
 {w:'tunnels',name:"À chacun son soleil",
  sub:"Chaque soleil éclaire déjà une case. Mais est-ce la bonne ?",
  hint:"Un soleil coupé en deux donne 1/2, un soleil coupé en trois donne 1/3. Et si les soleils échangeaient leurs cases ?",
  cols:9,rows:7,suns:[{x:8,y:6,dir:0},{x:1,y:0,dir:2}],
  targets:[{x:8,y:1,need:[1,2]},{x:1,y:6,need:[1,3]}],
  rocks:[[4,0],[5,0],[0,2],[2,2],[0,3],[2,3],[6,3],[3,4],[4,4],[6,4],[6,5],[3,6]],
  fruits:[[0,0]],
  tools:[s2(2,1,3),s3(2,1,2,3),b(0,3),b(3,0),b(3,2),b(3,2)],
  sol:[[3,0,1],[0,1,1],[4,5,2],[2,8,2],[5,1,5],[1,5,5]],
  solMin:[[0,1,1],[4,5,2],[2,8,2],[5,1,5],[1,5,5]]},

 /* Refait le 25/12/2026 : le soleil vise déjà la case 50 %, et la case 0,125 est juste à côté. */
 {w:'tunnels',name:"La virgule sous la roche",
  sub:"La passe laisse entrer 0,2 au maximum. Est-ce que 0,125 passe ?",
  hint:"0,125 = 1/8 et 0,2 = 1/5. Le quart est trop gros : coupe-le avant la passe.",
  cols:9,rows:7,suns:[{x:1,y:0,dir:2}],
  targets:[{x:1,y:6,need:[1,2],disp:"50 %"},{x:2,y:6,need:[1,8],disp:"0,125"}],
  gates:[{x:3,y:4,max:[1,5],disp:"0,2"}],
  rocks:[[3,0],[0,2],[2,2],[3,2],[4,2],[6,2],[3,3],[8,3],[7,4],[0,5],[3,5],[5,6]],
  fruits:[[5,5]],
  tools:[s2(2,1,3),s2(3,2,3),s2(2,1,2),b(1,2),b(2,1),b(3,2)],
  sol:[[2,1,1],[3,5,1],[5,2,4],[1,4,4],[0,5,4],[4,4,5]],
  solMin:[[2,1,1],[3,5,1],[5,2,4],[1,4,4],[0,5,4]]},

 /* Refait le 25/12/2026 : la case d'en face se sert par derrière, avec un sixième doublé. */
 {w:'tunnels',name:"La galerie des sixièmes",
  sub:"0,5 et 2/6 avec un seul soleil. Le soleil vise une case, mais c'est beaucoup trop !",
  hint:"2/6 = 1/3, et 1/3 = 1/6 × 2. Coupe d'abord le rayon en deux.",
  cols:9,rows:7,suns:[{x:2,y:0,dir:2}],
  targets:[{x:1,y:1,need:[1,2],disp:"0,5"},{x:2,y:4,need:[1,3],disp:"2/6"}],
  rocks:[[1,0],[5,0],[0,1],[0,3],[8,3],[1,4],[3,4],[4,4],[5,4],[8,4],[7,5]],
  fruits:[[0,2]],
  tools:[s2(2,1,3),s3(2,1,2,3),x2(0,0),b(1,2),b(3,2),b(3,0),b(2,3)],
  sol:[[0,2,1],[3,6,1],[1,6,2],[2,2,5],[5,2,6],[6,6,6]],
  solMin:[[0,2,1],[3,6,1],[2,2,5],[5,2,6],[1,6,6]]},

 /* Casse-tête court : un tour complet pour entrer dans le prisme du bon côté. */
 {w:'tunnels',name:"L'escargot",defi:true,
  sub:"Deux soleils, mais un seul suffit. Lequel ?",
  cols:8,rows:7,suns:[{x:2,y:0,dir:2},{x:7,y:3,dir:3}],
  targets:[{x:7,y:4,need:[1,2]},{x:6,y:5,need:[1,2]}],
  rocks:[[1,1],[0,2],[3,2],[3,4],[5,4],[3,5],[5,5],[1,6],[3,6]],
  fruits:[[0,5]],
  tools:[s2(0,0,3),s2(3,0,2),b(3,2),b(2,1),b(3,0),b(1,0),b(2,3)],
  sol:[[2,4,3],[6,2,5],[0,7,5],[3,4,6],[5,7,6]],
  solMin:[[2,4,3],[0,7,5],[3,4,6],[5,7,6]]},

 /* Un plateau-dessin : le même rayon passe deux fois au même endroit. */
 {w:'tunnels',name:"Le chat",defi:true,
  sub:"Tu vois ses oreilles ? La lumière est dans la tête du chat.",
  cols:9,rows:7,suns:[{x:4,y:6,dir:0}],
  targets:[{x:2,y:5,need:[1,2]},{x:7,y:3,need:[1,4]},{x:5,y:3,need:[1,4]}],
  rocks:[[0,0],[8,0],[0,1],[1,1],[7,1],[8,1],[0,2],[2,2],[3,2],[4,2],[5,2],[6,2],[8,2],[0,3],[8,3],[0,4],[8,4],[1,5],[7,5],[2,6],[3,6],[5,6],[6,6]],
  fruits:[[3,5]],
  tools:[s2(1,1,2),s2(0,1,3),b(2,1),b(1,0),b(0,3),b(2,3),b(3,2)],
  sol:[[6,3,3],[4,4,3],[1,6,3],[2,3,4],[0,5,4],[3,6,4],[5,5,5]],
  solMin:[[6,1,3],[4,4,3],[1,6,3],[2,1,4],[0,2,4],[3,6,4]]},

 {w:'tunnels',name:"Le prisme pris dans la lave",defi:true,
  sub:"Ce prisme est scellé : impossible de le bouger. C'est à la lumière de venir à lui, par le bon côté.",
  cols:10,rows:8,suns:[{x:4,y:0,dir:2}],
  targets:[{x:1,y:4,need:[1,2]},{x:9,y:7,need:[1,4]}],
  fixed:[[s2(3,0,2),2,1]],
  rocks:[[0,0],[5,0],[7,0],[5,1],[7,1],[9,1],[9,2],[0,3],[3,3],[5,4],[6,4],[5,5],[7,5],[9,5],[0,6],[5,6],[6,6]],
  fruits:[[5,3]],
  tools:[b(2,3),b(1,2),b(3,2),b(3,2),s2(0,0,3),b(2,1),b(2,1),b(0,3),b(3,0),b(2,3)],
  sol:[[2,1,0],[7,2,0],[0,4,1],[5,2,2],[1,8,2],[3,4,3],[4,7,3],[8,7,4],[9,8,4],[6,4,7]],
  solMin:[[2,1,0],[7,3,0],[4,3,1],[8,3,2],[0,4,2],[5,2,7]]},

 {w:'tunnels',name:"Il manque un prisme",defi:true,
  sub:"Quatre cases à 1/4, et seulement deux prismes ÷2. Comment faire ?",
  cols:10,rows:8,suns:[{x:0,y:4,dir:1}],
  targets:[{x:0,y:0,need:[1,4]},{x:5,y:7,need:[1,4]},{x:9,y:2,need:[1,4]},{x:5,y:0,need:[1,4]}],
  rocks:[[1,0],[2,0],[8,0],[8,1],[9,1],[2,3],[7,3],[7,4],[0,5],[0,6],[3,6],[6,6],[7,6],[8,6],[3,7],[9,7]],
  fruits:[[4,3]],
  tools:[s2(0,0,1),b(3,0),mg(0,1,1),b(1,0),s2(0,0,3),b(2,1),b(1,2),s3(1,0,1,2)],
  sol:[[0,0,1],[2,4,1],[7,5,1],[6,6,1],[1,0,2],[4,4,2],[5,6,2],[3,4,4]],
  solMin:[[0,0,2],[2,1,2],[7,5,2],[1,0,3],[4,1,3],[3,1,4]]},

 /* ---------- Mafate : huit défis, du moyen à l'extrême (23/12/2026) ---------- */
 {w:'mafate',name:"Le rempart carré",defi:true,
  sub:"La case est au centre du rempart, et 2/3 est trop gros pour les quatre portes. Par où entrer ?",
  cols:9,rows:9,suns:[{x:3,y:8,dir:1}],
  targets:[{x:4,y:4,need:[2,3]}],
  gates:[{x:4,y:1,max:[1,3],sens:"v"},{x:1,y:4,max:[1,4]},{x:7,y:4,max:[1,3]},{x:4,y:7,max:[1,3],sens:"v"}],
  rocks:[[1,1],[2,1],[3,1],[5,1],[6,1],[7,1],[1,2],[7,2],[1,3],[3,3],[5,3],[7,3],[1,5],[3,5],[5,5],[7,5],[1,6],[7,6],[1,7],[2,7],[3,7],[5,7],[6,7],[7,7]],
  fruits:[[4,5]],
  tools:[b(3,2),b(2,3),b(3,0),b(1,2),b(1,2),b(0,3),s3(0,0,1,3),b(1,2),b(1,2),b(2,1),b(0,3),s2(0,0,3),b(1,0),mg(2,3,2)],
  sol:[[0,4,0],[5,8,0],[9,4,2],[3,6,2],[13,6,4],[6,8,4],[2,4,6],[1,6,6],[12,8,8]],
  solMin:[[0,4,0],[5,8,0],[13,4,2],[10,6,2],[2,6,4],[6,8,4],[12,8,8]]},

 {w:'mafate',name:"Aurère",defi:true,
  sub:"Un soleil de 3/2, un soleil de 1. Il y a deux façons de fabriquer 3/4 : laquelle laisse prendre l'ananas ?",
  cols:9,rows:7,suns:[{x:8,y:5,dir:3,val:[3,2]},{x:4,y:0,dir:2}],
  targets:[{x:3,y:4,need:[3,4]},{x:1,y:5,need:[1,2]}],
  rocks:[[0,0],[5,0],[6,0],[1,1],[2,1],[0,2],[1,2],[6,2],[8,2],[2,3],[3,3],[8,3],[0,4],[5,5],[0,6],[3,6],[4,6],[7,6],[8,6]],
  fruits:[[6,6]],
  tools:[s2(1,1,2),b(0,1),s3(3,0,2,3),b(3,0),b(1,0),s2(2,2,3),b(0,3),mg(3,2,3),b(2,1),b(2,3)],
  sol:[[1,3,1],[0,5,1],[3,3,2],[5,4,2],[7,5,4],[6,6,4],[9,4,5],[2,6,5]],
  solMin:[[1,6,3],[0,7,3],[9,7,4],[5,4,5],[3,6,5]]},

 {w:'mafate',name:"La Nouvelle",defi:true,
  sub:"75 % et 0,25. La passe refuse tout ce qui dépasse 1/6.",
  cols:10,rows:8,suns:[{x:7,y:7,dir:0}],
  targets:[{x:9,y:1,need:[3,4],disp:"75 %"},{x:0,y:3,need:[1,4],disp:"0,25"}],
  gates:[{x:2,y:3,max:[1,6]}],
  rocks:[[0,0],[3,0],[9,0],[0,1],[1,1],[3,2],[4,2],[8,3],[9,3],[0,4],[1,4],[5,5],[6,5],[8,6],[9,6],[0,7],[6,7],[9,7]],
  fruits:[[2,1]],
  tools:[s2(0,0,1),x2(3,3),b(1,0),b(0,1),x3(1,1),b(2,3),s2(3,2,3),b(1,0),b(0,3),s2(0,0,3)],
  sol:[[6,6,1],[8,7,1],[0,7,2],[4,8,2],[2,9,2],[1,1,3],[5,6,3],[9,7,6]],
  solMin:[[3,7,1],[4,8,1],[1,1,3],[6,6,3],[9,7,3],[0,7,6]]},

 {w:'mafate',name:"Îlet à Bourse",defi:true,
  sub:"3/8, un seul soleil. L'ananas est marqué 3/4 : à quel moment faut-il multiplier ?",
  cols:9,rows:7,suns:[{x:5,y:0,dir:2}],
  targets:[{x:6,y:2,need:[3,8]}],
  rocks:[[2,0],[6,0],[7,0],[0,1],[2,1],[8,1],[7,2],[1,3],[6,3],[7,3],[1,4],[2,4],[3,4],[1,5],[3,5],[1,6],[3,6],[7,6]],
  fruits:[[6,5,[3,4]]],
  tools:[s2(3,0,2),b(1,2),s2(1,1,2),b(1,0),b(3,2),b(2,1),b(0,1),b(2,3),x3(3,3),s2(0,0,3)],
  sol:[[6,4,2],[4,6,4],[8,7,4],[9,8,4],[5,5,5],[2,7,5],[3,8,5],[0,4,6],[7,6,6]],
  solMin:[[6,3,1],[2,6,1],[9,3,2],[0,3,3],[8,4,3],[7,5,3]]},

 /* Refait le 25/12/2026 : l'ancien empilait trois prismes en colonne. Le soleil vaut 1/2, une coupe de moins. */
 {w:'mafate',name:"Les seizièmes",defi:true,
  sub:"Un petit soleil de 1/2, et des cases qui veulent 3/16 et 1/16. Tu n'as jamais coupé aussi fin.",
  cols:9,rows:7,suns:[{x:8,y:5,dir:3,val:[1,2]}],
  targets:[{x:4,y:0,need:[3,16]},{x:6,y:3,need:[1,16]}],
  rocks:[[1,0],[8,1],[0,2],[4,3],[8,3],[0,5],[2,5],[1,6],[2,6],[3,6],[5,6],[7,6]],
  fruits:[[7,0]],
  tools:[s2(1,0,2),s2(3,0,3),s2(0,0,1),mg(0,3,0),b(3,0),b(0,3),b(0,1),b(1,0),b(2,3)],
  sol:[[6,3,0],[3,3,1],[5,6,1],[2,3,2],[0,6,2],[4,3,5],[1,7,5]],
  solMin:[[6,3,0],[3,3,1],[5,6,1],[2,3,2],[0,6,2],[1,3,5]]},

 {w:'mafate',name:"Roche Plate",defi:true,
  sub:"Un tiers et deux tiers. Le chemin le plus simple s'arrête juste avant la fin.",
  cols:10,rows:8,suns:[{x:5,y:7,dir:0}],
  targets:[{x:4,y:0,need:[1,3]},{x:0,y:5,need:[2,3]}],
  rocks:[[1,2],[4,2],[5,2],[6,2],[8,2],[0,3],[1,3],[8,3],[9,3],[2,4],[7,4],[0,6],[1,6],[2,6],[7,6],[8,6],[9,6],[2,7],[3,7],[6,7],[7,7]],
  fruits:[[1,0]],
  tools:[s3(0,0,1,3),b(0,1),b(0,1),mg(2,3,3),b(0,1),b(3,0),s2(0,0,3),b(1,0),b(0,3),mg(0,1,1),s3(3,0,2,3),b(0,1)],
  sol:[[1,0,0],[9,3,0],[5,0,1],[10,3,1],[8,7,1],[2,5,3],[7,7,3],[3,3,5],[6,5,5]],
  solMin:[[1,2,0],[9,3,0],[5,2,3],[10,3,3],[8,5,3],[3,3,5],[6,5,5]]},

 {w:'mafate',name:"Les deux versants",defi:true,
  sub:"Deux soleils pareils, deux cases différentes. Rien ne doit se perdre.",
  cols:9,rows:8,suns:[{x:0,y:4,dir:1},{x:8,y:4,dir:3}],
  targets:[{x:3,y:1,need:[3,4]},{x:5,y:7,need:[5,4]}],
  rocks:[[1,0],[2,0],[6,0],[7,0],[0,1],[2,1],[6,1],[8,1],[0,2],[2,2],[6,2],[8,2],[0,3],[8,3],[0,5],[4,5],[8,5],[1,6],[7,6],[0,7],[1,7],[7,7],[8,7]],
  fruits:[[4,3]],
  tools:[s2(1,0,1),mg(1,3,2),s2(2,2,3),b(3,2),b(2,1),b(2,3),mg(1,2,2),b(3,0),b(3,2),b(0,3)],
  sol:[[3,2,3],[9,5,3],[6,2,4],[8,6,4],[7,5,5],[2,6,5],[4,2,6],[0,3,6],[1,5,6],[5,6,6]],
  solMin:[[3,5,3],[9,7,3],[1,2,4],[2,5,4],[7,7,4],[4,2,6],[0,3,6],[6,5,6]]},

 {w:'mafate',name:"Le tour du cirque",defi:true,
  sub:"7/12 et 5/12, un seul soleil. Coupe tout, puis recolle tout.",
  cols:10,rows:8,suns:[{x:9,y:2,dir:3}],
  targets:[{x:6,y:0,need:[7,12]},{x:9,y:3,need:[5,12]}],
  rocks:[[7,0],[2,2],[5,2],[4,3],[5,4],[3,5],[4,5],[7,5],[2,7]],
  fruits:[[9,4],[0,1]],
  tools:[mg(0,1,0),b(3,0),b(2,1),s2(3,0,2),b(0,1),mg(0,1,1),s2(2,1,2),s3(2,1,2,3),b(3,0),mg(0,1,0),b(0,3),b(1,0)],
  sol:[[4,0,0],[5,1,0],[1,1,1],[10,8,1],[3,8,2],[6,8,5],[0,9,5],[8,0,6],[7,8,6],[9,9,6],[2,8,7],[11,9,7]],
  solMin:[[4,1,1],[0,6,1],[3,6,2],[6,6,3],[5,8,3],[1,1,6],[7,6,6],[9,8,6],[2,6,7],[11,8,7]]},

 /* LA VIEILLE USINE (25/12/2026), à côté du chemin : une machine en panne. Presque tout est scellé et
    déjà allumé ; il faut souvent éteindre une case pour allumer la dernière, puis lui rendre un rayon. */
 {w:'usine',name:"Allume l'usine",
  sub:"Les pièces à cadenas sont fixées pour toujours. Trouve la place des autres, et toute l'usine s'allume.",
  hint:"Commence par le prisme ÷3 : il doit partager le soleil en trois.",
  cols:9,rows:8,suns:[{x:4,y:7,dir:0}],
  targets:[{x:4,y:2,need:[1,3]},{x:2,y:1,need:[1,12]},{x:0,y:1,need:[1,12]},{x:1,y:5,need:[1,6]},{x:6,y:1,need:[1,12]},{x:8,y:1,need:[1,12]},{x:7,y:5,need:[1,6]}],
  rocks:[],
  fruits:[[2,2]],
  fixed:[[s2(0,1,3),1,1],[s2(0,1,3),7,1]],
  tools:[s3(0,0,1,3),s2(3,0,2),s2(1,0,2),b(3,0),b(0,3)],
  sol:[[1,1,2],[4,3,2],[3,3,4],[0,4,4],[2,7,4]],
  solMin:[[1,1,4],[0,4,4],[2,7,4]]},

 {w:'usine',name:"La première panne",
  sub:"Une seule case est dans le noir. Et si tu prenais la lumière de sa voisine ?",
  hint:"Prends le rayon de la case B, puis rends-lui un autre rayon.",
  cols:9,rows:7,suns:[{x:4,y:6,dir:0}],
  targets:[{x:3,y:2,need:[1,6]},{x:0,y:3,need:[1,6]},{x:5,y:2,need:[1,6]},{x:8,y:3,need:[1,6]},{x:0,y:2,need:[1,6]}],
  rocks:[[0,1],[5,1],[2,2],[1,4],[6,6]],
  fruits:[[6,0]],
  fixed:[[s3(3,0,2,3),3,3],[s2(0,1,3),4,3],[s3(1,0,1,2),5,3],[b(2,3),3,5],[b(2,1),5,5]],
  tools:[b(3,0),b(3,0),b(0,3),b(3,2),b(1,0)],
  sol:[[2,1,2],[0,1,3],[1,0,5],[4,6,5]],
  solMin:[[2,1,2],[0,1,3],[1,0,5]]},

 {w:'usine',name:"La case du fond",
  sub:"Deux rayons partent se perdre au plafond. La case du bas en voudrait bien un.",
  hint:"Le rayon perdu ne peut pas descendre jusqu'en bas. Mais il peut remplacer un rayon qui, lui, le peut.",
  cols:9,rows:8,suns:[{x:4,y:7,dir:0}],
  targets:[{x:3,y:5,need:[1,6]},{x:0,y:2,need:[1,6]},{x:5,y:5,need:[1,6]},{x:8,y:2,need:[1,6]},{x:7,y:6,need:[1,6]}],
  rocks:[[1,1],[4,1],[2,3],[2,4],[3,7],[6,7]],
  fruits:[[6,1]],
  fixed:[[b(0,3),3,0],[b(0,1),5,0],[s3(3,0,2,3),3,2],[s2(0,1,3),4,2],[s3(1,0,1,2),5,2]],
  tools:[b(2,1),b(3,0),b(2,3),b(3,2),b(3,2),s2(0,1,3)],
  sol:[[3,0,0],[5,5,1],[4,1,2],[0,1,6]],
  solMin:[[3,0,0],[4,1,2],[0,1,6]]},

 {w:'usine',name:"Les fils croisés",
  sub:"Tout le monde veut 1/6. À droite, il en manque un.",
  hint:"Le rayon qui part à gauche et celui de la case B : échange-les.",
  cols:9,rows:8,suns:[{x:4,y:7,dir:0}],
  targets:[{x:1,y:2,need:[1,6]},{x:3,y:6,need:[1,6]},{x:7,y:2,need:[1,6]},{x:5,y:6,need:[1,6]},{x:7,y:4,need:[1,6]}],
  rocks:[[2,0],[1,4],[6,4],[2,5],[5,7]],
  fruits:[[8,0]],
  fixed:[[b(0,3),3,2],[b(0,1),5,2],[s3(3,0,2,3),3,3],[s2(0,1,3),4,3],[s3(1,0,1,2),5,3]],
  tools:[b(2,3),b(3,2),b(2,1),b(1,0),b(2,1),b(1,0)],
  sol:[[1,0,3],[3,8,3],[2,3,5],[5,7,5],[4,0,6]],
  solMin:[[1,0,3],[2,3,5],[3,7,5],[4,0,6]]},

 {w:'usine',name:"Le court-circuit",
  sub:"La case éteinte veut 1/3. Deux beaux rayons de 1/3 passent juste en dessous.",
  hint:"Tu peux éteindre toute la moitié droite, et la rallumer avec la moitié gauche.",
  cols:9,rows:7,suns:[{x:4,y:0,dir:2}],
  targets:[{x:4,y:6,need:[1,3]},{x:1,y:0,need:[1,12]},{x:0,y:1,need:[1,12]},{x:7,y:0,need:[1,12]},{x:8,y:1,need:[1,12]},{x:5,y:3,need:[1,3]}],
  rocks:[],
  fruits:[[3,3]],
  fixed:[[s2(0,0,3),1,1],[s2(0,0,1),7,1],[b(3,0),1,4],[s2(3,0,3),2,4],[s3(2,1,2,3),4,4],[s2(1,0,1),6,4],[b(1,0),7,4]],
  tools:[s2(0,1,3),s3(0,0,1,3),b(1,0),b(1,0),b(0,1),b(3,0),b(3,0)],
  sol:[[5,1,2],[0,3,2],[2,7,2],[6,3,4],[3,5,4]],
  solMin:[[4,2,2],[2,7,2],[3,5,4]]},

 {w:'usine',name:"Les quatre coins",defi:true,
  sub:"Une case veut 1/3, tout en bas. Et les quatre coins de l'usine doivent rester allumés.",
  hint:"Un rayon perdu peut faire tout le tour de l'usine.",
  cols:9,rows:8,suns:[{x:4,y:7,dir:0}],
  targets:[{x:4,y:2,need:[1,3]},{x:2,y:0,need:[1,12]},{x:0,y:0,need:[1,12]},{x:6,y:0,need:[1,12]},{x:8,y:0,need:[1,12]},{x:6,y:6,need:[1,3]}],
  rocks:[[3,2],[8,4],[7,7]],
  fruits:[[5,4]],
  fixed:[[s2(0,1,3),1,0],[s2(0,1,3),7,0],[s2(3,0,2),1,3],[s3(0,0,1,3),4,3],[s2(1,0,2),7,3],[b(2,3),1,6],[b(2,1),7,6]],
  tools:[b(3,0),b(1,0),b(1,2),b(2,1),b(0,1),s2(2,1,3)],
  sol:[[4,0,1],[1,7,1],[2,5,3],[0,0,6],[3,5,6]],
  solMin:[[4,0,1],[1,7,1],[2,6,3],[0,0,6]]},

 {w:'usine',name:"Deux pannes",defi:true,
  sub:"Cette fois, deux cases sont dans le noir.",
  cols:9,rows:7,suns:[{x:4,y:0,dir:2}],
  targets:[{x:2,y:1,need:[1,6]},{x:3,y:4,need:[1,12]},{x:0,y:6,need:[1,12]},{x:6,y:1,need:[1,6]},{x:5,y:4,need:[1,12]},{x:8,y:6,need:[1,12]},{x:8,y:4,need:[1,6]},{x:7,y:5,need:[1,6]}],
  rocks:[[0,0],[0,2],[1,4]],
  fruits:[[7,2]],
  fixed:[[s3(3,0,2,3),2,3],[s2(2,1,3),4,3],[s3(1,0,1,2),6,3],[s2(2,1,2),2,4],[s2(2,2,3),6,4],[b(2,3),2,6],[b(2,1),6,6]],
  tools:[b(1,2),b(3,0),b(3,2),b(2,1),b(1,2),b(0,1)],
  sol:[[5,1,2],[0,8,2],[1,1,3],[4,7,3]],
  solMin:[[2,0,3],[0,8,3],[3,0,5]]},

 {w:'usine',name:"Le peigne",defi:true,
  sub:"La case éteinte est tout près de la lumière. Trop près ?",
  cols:9,rows:7,suns:[{x:4,y:6,dir:0}],
  targets:[{x:3,y:5,need:[1,4]},{x:1,y:5,need:[1,8]},{x:5,y:5,need:[1,4]},{x:7,y:5,need:[1,8]},{x:0,y:2,need:[1,8]}],
  rocks:[],
  fruits:[[0,0]],
  fixed:[[s2(3,0,2),1,2],[s2(3,2,3),3,2],[s2(0,1,3),4,2],[s2(1,1,2),5,2],[s2(1,0,2),7,2]],
  tools:[s2(0,0,1),s3(0,0,1,3),b(3,0),b(2,3),b(3,2),s2(2,1,3)],
  sol:[[1,7,0],[4,2,2],[0,0,5],[2,0,6],[3,2,6]],
  solMin:[[4,2,2],[0,0,5],[2,0,6],[3,2,6]]},

 {w:'usine',name:"La grande cheminée",defi:true,
  sub:"La case du haut veut 1/8.",
  cols:9,rows:8,suns:[{x:4,y:7,dir:0}],
  targets:[{x:3,y:5,need:[1,4]},{x:2,y:7,need:[1,8]},{x:5,y:5,need:[1,4]},{x:6,y:7,need:[1,8]},{x:0,y:1,need:[1,8]}],
  rocks:[[2,0],[4,1],[8,5],[5,6],[1,7],[7,7]],
  fruits:[[7,0]],
  fixed:[[b(3,2),2,2],[s2(3,2,3),3,2],[s2(0,1,3),4,2],[s2(1,1,2),5,2],[b(1,2),6,2],[s2(2,2,3),2,4],[s2(2,1,2),6,4]],
  tools:[s2(3,0,2),b(2,1),b(2,3),b(1,2),b(2,3),b(1,0)],
  sol:[[0,0,3],[2,2,3],[5,7,4],[1,0,5],[3,2,5]],
  solMin:[[0,0,3],[2,2,3],[1,0,5],[3,2,5]]}
];

/* ===== Calculs des coups de pouce (écriture mathématique propre + version en rayons) ===== */
const CALC={
 "Moitié-moitié":["1 ÷ 2 = 1/2"],
 "Partage en tiers":["1 ÷ 3 = 1/3"],
 "Les quatre quarts":["1 ÷ 2 = 1/2","1/2 ÷ 2 = 1/4"],
 "La moitié de la moitié":["1/2 ÷ 2 = 1/4"],
 "Les six sixièmes":["1 ÷ 2 = 1/2","1/2 ÷ 3 = 1/6"],
 "Le tiers de la moitié":["1/2 ÷ 3 = 1/6"],
 "La moitié du quart":["1/2 ÷ 2 = 1/4","1/4 ÷ 2 = 1/8"],
 "Le détour du corail":["1 ÷ 2 = 1/2"],
 "Le cœur":["1 ÷ 2 = 1/2","1/2 ÷ 3 = 1/6"],
 "Recoller les morceaux":["1/2 + 1/2 = 2/2 = 1"],
 "Trois quarts":["1/2 + 1/4 = 2/4 + 1/4 = 3/4"],
 "Deux tiers":["1/3 + 1/3 = 2/3"],
 "Les huitièmes":["1/2 ÷ 2 = 1/4","1/4 ÷ 2 = 1/8","1/4 + 1/8 = 2/8 + 1/8 = 3/8"],
 "Le champ de fougères":["1 ÷ 3 = 1/3"],
 "La forêt de Bélouve":["1/3 ÷ 2 = 1/6","1/3 + 1/6 = 2/6 + 1/6 = 3/6 = 1/2"],
 "Cinq sixièmes":["1/3 + 1/6 = 2/6 + 1/6 = 3/6 = 1/2","1/2 + 1/3 = 3/6 + 2/6 = 5/6"],
 "Les douzièmes":["1/5 < 1/4","1/6 + 1/12 = 2/12 + 1/12 = 3/12 = 1/4"],
 "La clairière":["1/3 + 1/3 = 2/3"],
 "La loupe":["1/3 × 2 = 2/3"],
 "Trois demis":["1/2 × 3 = 3/2"],
 "Bouquet de neuvièmes":["1/3 ÷ 3 = 1/9","1/3 + 1/3 = 2/3"],
 "Deux neuvièmes":["1/9 × 2 = 2/9","1/3 × 3 = 3/3 = 1"],
 "L'éruption":["1/6 × 2 = 2/6 = 1/3","1/3 × 3 = 3/3 = 1"],
 "Le grand labyrinthe":["1 × 2 = 2","2 ÷ 2 = 1"],
 "Le Piton de la Fournaise":["1 × 3 = 3","3 ÷ 2 = 3/2","3/2 ÷ 2 = 3/4"],
 "Le labyrinthe de lave":["1/4 × 3 = 3/4","3/4 + 1/2 = 3/4 + 2/4 = 5/4","1/2 × 2 = 2/2 = 1","1 + 1/4 = 4/4 + 1/4 = 5/4"],
 "Le cœur du volcan":["1/3 + 1/3 = 2/3","2/3 × 3 = 6/3 = 2"],
 "La Plaine des Sables":["1/2 + 1/4 = 2/4 + 1/4 = 3/4","1/4 × 2 = 2/4 = 1/2"],
 "C'est pareil !":["2/4 = 1/2"],
 "Trois écritures":["2/8 = 1/4","3/6 = 1/2"],
 "La passe étroite":["1/2 + 1/2 = 2/2 = 1"],
 "Quel rayon passe ?":["1/3 < 1/2"],
 "Le sentier des écritures":["3/6 = 1/2","2/8 = 1/4"],
 "Le tamis":["1/4 + 1/4 = 2/4 = 1/2"],
 "Quarts ou sixièmes ?":["2/4 = 1/2","3/6 = 1/2"],
 "Huitièmes ou douzièmes ?":["2/8 = 1/4","3/12 = 1/4"],
 "Égal ou pas ?":["2/6 = 1/3","3/9 = 1/3","2/12 = 1/6"],
 "La crête des passes":["2/4 = 1/2","5/20 = 1/4","2/5 < 1/2"],
 "Le col des comparaisons":["1/3 < 2/5","1/4 < 1/3","1/3 ÷ 2 = 1/6"],
 "Un soleil qui vaut 2":["2 ÷ 2 = 1"],
 "Deux tiers d'un coup":["2 ÷ 3 = 2/3"],
 "Deux soleils":["1/2 + 1/2 = 2/2 = 1"],
 "Un et demi":["1 + 1/2 = 2/2 + 1/2 = 3/2"],
 "Trois petits soleils":["1/3 + 1/6 = 2/6 + 1/6 = 3/6 = 1/2","1/2 + 1/2 = 2/2 = 1"],
 "Le demi et le tiers":["2/3 ÷ 2 = 1/3","1/2 + 1/3 = 3/6 + 2/6 = 5/6"],
 "Quatre tiers":["2/3 + 2/3 = 4/3"],
 "Les soleils jumeaux":["1 + 1/2 = 2/2 + 1/2 = 3/2"],
 "La passe des soleils":["2 ÷ 2 = 1","1/2 + 1/2 = 2/2 = 1"],
 "L'éclipse":["2 ÷ 3 = 2/3","1/2 + 2/3 = 3/6 + 4/6 = 7/6"],
 "Le rayon vert":["3/4 ÷ 3 = 1/4","2/3 + 1/4 = 8/12 + 3/12 = 11/12"],
 "Écritures décimales":["1/2 = 5/10 = 0,5","1/4 = 25/100 = 0,25"],
 "Les pourcentages":["1/2 = 50/100 = 50 %","1/4 = 25/100 = 25 %"],
 "Rendre la monnaie":["6/10 ÷ 3 = 2/10","2/10 ÷ 2 = 1/10","2/10 + 2/10 + 1/10 = 5/10 = 0,5"],
 "Remise de 25 %":["1/4 × 3 = 3/4","1/2 + 1/4 = 2/4 + 1/4 = 3/4"],
 "La balance":["1/4 = 25/100 = 0,25","3/10 = 30/100 = 0,3","25/100 < 30/100"],
 "Le marché rusé":["1/2 + 1/4 = 2/4 + 1/4 = 3/4","3/4 = 75/100 = 0,75"],
 "Le marché de nuit":["1/2 + 1/8 = 4/8 + 1/8 = 5/8","1/4 + 1/8 = 2/8 + 1/8 = 3/8"],
 "Le compte juste":["3/2 ÷ 3 = 1/2","1 + 1/4 = 4/4 + 1/4 = 5/4"],
 "L'addition du marché":["1/3 × 2 = 2/3","2/3 + 1/3 = 3/3 = 1"],
 "Le grand marché":["2 ÷ 2 = 1","1 ÷ 2 = 1/2","1/2 ÷ 2 = 1/4"],
 "Le tiers et le sixième":["1 ÷ 3 = 1/3","1/3 ÷ 2 = 1/6"],
 "Le tiers oublié":["1 ÷ 3 = 1/3","1/3 ÷ 2 = 1/6"],
 "Droit au but":["1 ÷ 2 = 1/2"],
 "Trop gros pour passer":["2/8 = 1/4","2/12 = 1/6","1/6 < 1/5"],
 "Deux façons de faire 2/3":["1/3 + 1/3 = 2/3","1/2 + 1/6 = 3/6 + 1/6 = 4/6 = 2/3"],
 "La loupe au bon moment":["1/2 × 3 = 3/2","3/2 ÷ 2 = 3/4"],
 "À chacun son soleil":["1 ÷ 2 = 1/2","1 ÷ 3 = 1/3"],
 "La virgule sous la roche":["1/8 = 125/1000 = 0,125","1/8 < 1/5"],
 "La galerie des sixièmes":["1/2 ÷ 3 = 1/6","1/6 × 2 = 2/6 = 1/3"],
 "L'escargot":["1 ÷ 2 = 1/2"],
 "Le chat":["1 ÷ 2 = 1/2","1/2 ÷ 2 = 1/4"],
 "Le prisme pris dans la lave":["1 ÷ 2 = 1/2","1/2 ÷ 2 = 1/4"],
 "Il manque un prisme":["1/2 + 1/4 = 2/4 + 1/4 = 3/4","3/4 ÷ 3 = 1/4"],
 "Le rempart carré":["1/3 + 1/3 = 2/3"],
 "Aurère":["3/2 ÷ 2 = 3/4","3/2 ÷ 3 = 1/2","1/2 + 1/4 = 2/4 + 1/4 = 3/4"],
 "La Nouvelle":["1/4 ÷ 2 = 1/8","1/8 × 2 = 2/8 = 1/4","1/4 × 3 = 3/4"],
 "Îlet à Bourse":["1/4 × 3 = 3/4","3/4 ÷ 2 = 3/8"],
 "Les seizièmes":["1/8 ÷ 2 = 1/16","1/8 + 1/16 = 2/16 + 1/16 = 3/16"],
 "Roche Plate":["1/2 + 1/6 = 3/6 + 1/6 = 4/6 = 2/3","1/6 + 1/6 = 2/6 = 1/3"],
 "Les deux versants":["1 ÷ 2 = 1/2","1/2 ÷ 2 = 1/4","1/2 + 1/4 = 2/4 + 1/4 = 3/4","1 + 1/4 = 4/4 + 1/4 = 5/4"],
 "Le tour du cirque":["1/2 + 1/12 = 6/12 + 1/12 = 7/12","1/12 + 1/12 = 2/12 = 1/6","1/4 + 1/6 = 3/12 + 2/12 = 5/12"],
 "Allume l'usine":["1 ÷ 3 = 1/3","1/3 ÷ 2 = 1/6","1/6 ÷ 2 = 1/12"],
 "La première panne":["1 ÷ 2 = 1/2","1/2 ÷ 3 = 1/6"],
 "La case du fond":["1 ÷ 2 = 1/2","1/2 ÷ 3 = 1/6"],
 "Les fils croisés":["1 ÷ 2 = 1/2","1/2 ÷ 3 = 1/6"],
 "Le court-circuit":["1 ÷ 3 = 1/3","1/3 ÷ 2 = 1/6","1/6 ÷ 2 = 1/12"],
 "Les quatre coins":["1 ÷ 3 = 1/3","1/3 ÷ 2 = 1/6","1/6 ÷ 2 = 1/12"],
 "Deux pannes":["1 ÷ 2 = 1/2","1/2 ÷ 3 = 1/6","1/6 ÷ 2 = 1/12"],
 "Le peigne":["1 ÷ 2 = 1/2","1/2 ÷ 2 = 1/4","1/4 ÷ 2 = 1/8"],
 "La grande cheminée":["1 ÷ 2 = 1/2","1/2 ÷ 2 = 1/4","1/4 ÷ 2 = 1/8"]
};

/* ===== Points de cours (chantier « Comprendre », lot 1 — SPEC-COMPRENDRE-LOT1.md §5,
   textes v7 des retours de Gwenael sur captures du 14/08 : cours allégés, règle R5) =====
   scene = la cascade de partage (règle R2) : divs = les étages de prismes,
   comp = rayons côte à côte pour comparer les épaisseurs (réservé aux futurs cours).
   etapes = le déroulé : t = l'explication (courte), eq = l'écriture mathématique qui
   vit SÉPARÉE du texte, en fractions empilées (règle R5 — jamais de slash au cours). */
const COURS={
 demi:{
  titre:"Le demi",
  scene:{divs:[2]},
  etapes:[
   {t:"Tu as coupé le rayon en 2 parts égales : chaque part est une moitié. On écrit 1/2, on lit « un demi »."},
   {t:"Partager, c'est diviser :",eq:"1 ÷ 2 = 1/2"},
   {t:"Le dénominateur (le nombre du bas) dit en combien de parts égales on a coupé."},
   {t:"Remets les deux moitiés ensemble : rien ne s'est perdu.",eq:"1/2 + 1/2 = 2/2 = 1"}
  ],
  carte:{t:"Partager 1 en 2 parts égales : chaque part vaut 1/2."}
 },
 tiers:{
  titre:"Le tiers",
  scene:{divs:[3]},
  etapes:[
   {t:"Tu as coupé le rayon en 3 parts égales : chaque part est un tiers. On écrit 1/3, on lit « un tiers ».",eq:"1 ÷ 3 = 1/3"},
   {t:"Vérifie : les trois tiers réunis refont le rayon entier.",eq:"1/3 + 1/3 + 1/3 = 3/3 = 1"}
  ],
  carte:{t:"Partager 1 en 3 parts égales : chaque part vaut 1/3."}
 },
 quart:{
  titre:"Le quart",
  scene:{divs:[2,2]},
  etapes:[
   {t:"Tu as coupé le rayon en 2 parts égales : chaque part est un demi.",eq:"1 ÷ 2 = 1/2"},
   {t:"Puis tu as coupé chaque demi en 2 parts égales : la moitié de la moitié, c'est le quart.",eq:"1/2 ÷ 2 = 1/4"},
   {t:"Compte tes rayons : les quatre quarts refont le rayon entier.",eq:"1/4 + 1/4 + 1/4 + 1/4 = 4/4 = 1"}
  ],
  predire:{
   question:"Et si tu recoupais un quart en 2 ?",
   reponse:"1/8 : la moitié du quart. Ce petit rayon-là t'attend plus loin…"
  },
  carte:{t:"La moitié de la moitié, c'est le quart.",eq:"1/2 ÷ 2 = 1/4"}
 },
 /* Le sixième ferme la série du lagon : c'est le même GESTE que le quart avec
    un autre nombre, donc le plus court des quatre cours. Il ne dit PAS la
    seconde route (1/3 ÷ 2) — c'est ce que « Les deux chemins du sixième »
    demande de trouver aux champs de canne (règle : un prédire révèle un NOM,
    jamais une STRATÉGIE que le jeu demande de chercher). */
 sixieme:{
  titre:"Le sixième",
  scene:{divs:[2,3]},
  etapes:[
   {t:"Tu as coupé le rayon en 2 parts égales : chaque part est un demi.",eq:"1 ÷ 2 = 1/2"},
   {t:"Puis tu as coupé chaque demi en 3 parts égales : le tiers de la moitié, c'est le sixième.",eq:"1/2 ÷ 3 = 1/6"},
   {t:"Compte tes rayons : les six sixièmes refont le rayon entier.",eq:"1/6 + 1/6 + 1/6 + 1/6 + 1/6 + 1/6 = 6/6 = 1"}
  ],
  carte:{t:"Le tiers de la moitié, c'est le sixième.",eq:"1/2 ÷ 3 = 1/6"}
 },
 /* La règle du recoupage (lot A, 16/08 — RESSERRÉ au lot B, 16/08). Il ne montre PAS
    de rayons : Gwenael a demandé un bilan en BANDES, et c'est aussi la seule forme
    possible — la cascade de rayons ne sait dessiner que deux étages, jamais trois
    coupes. D'où la scène `murs`.
    LOT B — UN COURS, UNE PART, LÀ OÙ ELLE ARRIVE. Le premier jet empilait ici les
    huitièmes, les neuvièmes ET les douzièmes : trois murs et cinq phrases dans le
    même panneau, « beaucoup de choses dans le même truc et pas agréable à lire »
    (Gwenael, sur capture). Or la mesure dit où chaque part arrive vraiment — 1/8 au
    11ᵉ niveau (ici), 1/9 au 18ᵉ (« La chambre close »), 1/12 au 19ᵉ (« Les deux
    chemins du sixième »). Ce cours-ci garde donc les huitièmes ET la règle générale
    qu'ils font découvrir ; les deux autres parts ont leur propre cours, au niveau qui
    les sert. L'identifiant `recouper` NE CHANGE PAS : `save.cours` est indexé dessus,
    le renommer rejouerait le panneau à ceux qui l'ont déjà vu.
    L'étape 3 (le dénominateur se multiplie) est GARDÉE en connaissance de cause
    (arbitrage de Gwenael, 16/08) : elle laisse deviner que 2 × 3 = 3 × 2, mais la
    difficulté des « Deux chemins du sixième » est géométrique — deux prismes à faire
    tenir dans une boîte serrée — pas conceptuelle. */
 recouper:{
  titre:"Recouper une part",
  /* Le mur se lit de haut en bas comme une descente : une ligne naît TOUJOURS de celle
     qui la surplombe, et la descente est CELLE QUE LE NIVEAU FAIT FAIRE (1 → 1/2 →
     1/4 → 1/8, la boîte n'ayant que des ÷2). `etapes` = combien d'étapes de la liste
     suivent ce mur : `construireCours` alterne image et phrases. */
  scene:{murs:[
   {bandes:[[1,1],[1,2],[1,4],[1,8]],etapes:3,
    alt:"La bande entière, coupée en deux, puis en quatre, puis en huit"}
  ]},
  etapes:[
   {t:"Tu as coupé, puis recoupé : la moitié de la moitié, c'est le quart.",eq:"1/2 ÷ 2 = 1/4"},
   {t:"Recoupe encore chaque quart en 2 : voilà les huitièmes.",eq:"1/4 ÷ 2 = 1/8"},
   {t:"À chaque coupe, le dénominateur (le nombre du bas) est multiplié.",eq:"2 × 2 × 2 = 8"}
  ],
  carte:{t:"Recouper une part multiplie le dénominateur.",eq:"1/4 ÷ 2 = 1/8"}
 },
 /* LA PREMIÈRE EXPLICATION QUI NE PARLE PAS DE FRACTIONS (lot D, 16/08). Les huit
    cours précédents portent tous sur des parts, et leur support est la bande. Une
    porte orientée n'est ni une part ni un calcul : ni la bande ni la cascade de
    rayons ne savent la montrer. D'où la scène `plateau` — la case vue de dessus, sa
    palissade, et deux vignettes : le rayon qui se cogne, le rayon qui entre.
    Elle s'ouvre par `intro:` (à l'arrivée sur le niveau) et non par `dec:` ou
    `cours:` (après la victoire) : une règle de plateau se connaît avant de jouer.
    Pas de `carte.eq` : il n'y a rien à écrire en fractions, et forcer une égalité
    ici serait un faux savoir. */
 porte:{
  titre:"Les cases à palissade",
  scene:{plateau:[
   {porte:1,arrivee:1,ok:false,etapes:1,
    alt:"Une case entourée d'une palissade sur trois côtés ; le rayon arrive par la gauche, se cogne au bois et s'arrête"},
   {porte:1,arrivee:3,ok:true,etapes:2,
    alt:"La même case ; le rayon arrive cette fois par l'ouverture, à droite, et la case est servie"}
  ]},
  etapes:[
   {t:"Trois côtés de cette case sont fermés par une palissade. Le rayon tape le bois et s'arrête : la case n'est pas servie."},
   {t:"Il reste une ouverture — une seule. Le rayon doit y arriver par là, quitte à faire tout le tour."},
   {t:"Regarde la palissade AVANT de poser tes miroirs : c'est elle qui dit par où entrer."}
  ],
  carte:{t:"Une case à palissade ne s'ouvre que d'un côté : amène le rayon jusqu'à son ouverture."}
 },
 /* Les deux cours des CHAMPS DE CANNE (lot B, 16/08). Ils ne JALONNENT pas : leurs
    niveaux portent `cours:` et non `dec:`, donc ils n'entrent pas dans
    `decouvertesMonde` et ne peuvent verrouiller aucun monde. Décision de Gwenael :
    « des cours qui sont là pour juste expliquer ce qu'ils viennent faire, mais qui ne
    sont pas obligatoires pour passer à la suite » — la canne reste le monde qu'on peut
    contourner par le chemin de l'école, et elle le reste même en enseignant.
    Chaque mur trace la descente que SON niveau fait faire, avec sa boîte à lui. */
 neuvieme:{
  titre:"Le neuvième",
  scene:{murs:[
   {bandes:[[1,1],[1,3],[1,9]],etapes:2,
    alt:"La bande entière, coupée en trois, puis chaque tiers recoupé en trois : les neuvièmes"}
  ]},
  etapes:[
   {t:"Coupe en trois, puis recoupe chaque tiers en trois : voilà les neuvièmes.",eq:"1/3 ÷ 3 = 1/9"},
   {t:"Le dénominateur (le nombre du bas) est multiplié, comme au lagon : par 3 cette fois.",eq:"3 × 3 = 9"}
  ],
  carte:{t:"Un tiers recoupé en trois donne le neuvième.",eq:"1/3 ÷ 3 = 1/9"}
 },
 douzieme:{
  titre:"Le douzième",
  scene:{murs:[
   {bandes:[[1,1],[1,2],[1,6],[1,12]],etapes:2,
    alt:"La bande entière, coupée en deux, puis en six, puis en douze"}
  ]},
  etapes:[
   {t:"Coupe en deux, puis en trois : te voilà aux sixièmes. Recoupe chaque sixième en deux.",eq:"1/6 ÷ 2 = 1/12"},
   {t:"Trois coupes, et le dénominateur les multiplie toutes les trois.",eq:"2 × 3 × 2 = 12"}
  ],
  carte:{t:"Un sixième recoupé en deux donne le douzième.",eq:"1/6 ÷ 2 = 1/12"}
 },
 /* LES COURS DES PITONS (lot E, 16/08 ; retaillés au lot pitons-1, 17/08). Même
    image partout — des bandes de même longueur, découpées différemment, dont on
    peint le début (scène `parts`) : une comparaison de LONGUEURS.
    RÈGLE DE GWENAEL (17/08) : un cours ne montre QUE les écritures que SON niveau
    affiche. « C'est pareil ! » n'affiche que 2/4 et 1/2 — le 3/6 que le cours
    glissait en plus arrive au niveau suivant, « Trois écritures », qui l'affiche.
      · `equivalence` : 1/2 et 2/4 peignent exactement la même longueur ;
      · `ecritures`  : 3/6 rejoint le demi, 2/8 rejoint le quart — deux paires ;
      · `comparaison` : 1/2, 1/3 et 1/4 en peignent de moins en moins. */
 equivalence:{
  titre:"La même part, écrite autrement",
  scene:{parts:[{f:[1,2],n:1},{f:[1,4],n:2}],
   alt:"Deux bandes de même longueur : la première coupée en deux avec une part peinte, la deuxième en quatre avec deux parts — les deux longueurs peintes sont identiques"},
  etapes:[
   {t:"Les deux bandes ont la même longueur, mais elles ne sont pas coupées pareil."},
   /* Gwenael (18/12/2026) : dire « de quoi » (un demi DE RAYON), ne plus parler de
      « chaque demi » (on n'en voit qu'un de peint), et ÉCRIRE les multiplications
      (×2 en haut, ×2 en bas) plutôt que de les raconter. La règle reste : c'est la
      compétence du programme (« égalités à trous multiplicatives »). */
   {t:"Regarde ce qui est peint : c'est la même longueur de rayon. Le demi de rayon a été coupé en deux : il fait deux quarts de rayon.",mult:{de:"1/2",vers:"2/4",par:2}},
   {t:"On a multiplié le nombre du haut ET le nombre du bas par 2 : la part ne change pas."}
  ],
  carte:{t:"Si on multiplie le haut et le bas par le même nombre (pas par 0), la part ne change pas : seule son écriture change."}
 },
 ecritures:{
  titre:"Qui se cache sous l'écriture ?",
  scene:{parts:[{f:[1,2],n:1},{f:[1,6],n:3},{f:[1,4],n:1},{f:[1,8],n:2}],
   alt:"Quatre bandes de même longueur, en deux paires : un demi puis trois sixièmes peignent la même longueur ; un quart puis deux huitièmes aussi"},
  etapes:[
   {t:"3/6 a l'air d'une grande écriture… mais regarde la longueur peinte : c'est exactement le demi.",eq:"3/6 = 1/2"},
   {t:"Et 2/8 peint la même longueur que le quart.",eq:"2/8 = 1/4"},
   {t:"Pour savoir qui est qui, simplifie l'écriture avant de choisir son chemin."}
  ],
  carte:{t:"Sous une grande écriture peut se cacher une petite part : simplifie.",eq:"3/6 = 1/2"}
 },
 comparaison:{
  titre:"Comparer deux parts",
  scene:{images:[
   {parts:[{f:[1,2],n:1},{f:[1,3],n:1},{f:[1,4],n:1}],etapes:3,
    alt:"Trois bandes de même longueur avec une seule part peinte : un demi, puis un tiers, puis un quart — la longueur peinte diminue à chaque fois"},
   {parts:[{f:[1,4],n:2},{f:[1,5],n:2}],etapes:2,
    alt:"Deux bandes de même longueur avec deux parts peintes : deux quarts, puis deux cinquièmes — les deux cinquièmes sont un peu plus courts"}
  ]},
  etapes:[
   {t:"Sur chaque bande, une seule part est peinte : un demi de rayon, un tiers de rayon, un quart de rayon. Plus on coupe la bande en parts égales, plus chaque part est courte."},
   {t:"Le tiers est donc plus petit que le demi, alors que son dénominateur est plus grand.",eq:"1/3 < 1/2"},
   {t:"Et le quart est plus petit encore.",eq:"1/4 < 1/3"},
   /* 23/12/2026 (bilan du jeu, accord de Gwenael) : prépare les passes 2/5, 3/5 et 2/9
      des niveaux suivants. Une seule méthode pour les trois : le même nombre EN HAUT. */
   {t:"Et 2/5, est-ce plus petit que le demi ? Écris le demi avec le même nombre en haut.",eq:"1/2 = 2/4"},
   {t:"Deux parts de chaque côté, mais un cinquième est plus court qu'un quart : 2/5 est donc plus petit que le demi.",eq:"2/5 < 2/4"}
  ],
  /* « Plus le dénominateur est grand, plus la part est petite » est FAUX en général
     (3/4 > 1/2 alors que 4 > 2). La carte parle donc de CHAQUE part d'un rayon coupé
     en parts égales (Gwenael, 18/12/2026, préférée à « pour une seule part »). */
  carte:{t:"Plus on coupe le rayon en parts égales, plus chaque part est petite.",eq:"1/4 < 1/3 < 1/2"}
 },
 /* Les deux cours de la LENTILLE (forêt, 08/2026). Ils ne se lisent PAS comme les
    quatre premiers : partager DESCEND de l'entier vers les morceaux, additionner
    REMONTE des morceaux vers leur somme. D'où une scène à part (`scene.somme`),
    et non un cinquième étage de cascade. */
 somme:{
  titre:"Recoller deux parts",
  scene:{somme:[[1,3],[1,3]]},
  etapes:[
   {t:"Tu as deux tiers, chacun de son côté."},
   {t:"La lentille les recolle : on les met bout à bout.",eq:"1/3 + 1/3 = 2/3"},
   {t:"Deux tiers, ce sont deux parts sur les trois de la bande."}
  ],
  carte:{t:"Le prisme coupe, la lentille recolle.",eq:"1/3 + 1/3 = 2/3"}
 },
 /* Le cours de l'équivalence, qui n'existait nulle part : l'élève en avait besoin
    dès le deuxième niveau de la forêt. L'écriture 2/4 ne peut PAS se montrer avec
    des rayons — le moteur réduit tout seul, un rayon « 2/4 » n'existe pas — donc
    elle vit uniquement sur les bandes, où la comparaison des longueurs la donne
    à voir. Le registre du haut, lui, montre ce que le niveau fait vraiment. */
 denominateur:{
  titre:"Le même dénominateur",
  scene:{somme:[[1,2],[1,4]]},
  etapes:[
   {t:"Ces deux parts n'ont pas la même taille : on ne peut pas les compter ensemble."},
   {t:"Mais le demi, c'est deux quarts : la même part, écrite autrement.",eq:"1/2 = 2/4"},
   {t:"Maintenant toutes les parts sont des quarts, on peut les compter.",eq:"2/4 + 1/4 = 3/4"}
  ],
  carte:{t:"Pour additionner, on écrit les deux parts avec le même dénominateur.",
   eq:"1/2 + 1/4 = 2/4 + 1/4 = 3/4"}
 },
 /* 23/12/2026 (Gwenael) : la somme de deux fractions dont aucun dénominateur n'est multiple
    de l'autre, notion de 5e, montrée après « Le demi et le tiers ». */
 'demi-et-tiers':{
  titre:"Un demi et un tiers",
  scene:{somme:[[1,2],[1,3]]},
  etapes:[
   {t:"Un demi et un tiers n'ont pas la même taille. Et cette fois, les tiers ne se comptent pas en demis, ni les demis en tiers."},
   {t:"Il faut une part qui rentre dans les deux : le sixième. Un demi, c'est trois sixièmes.",eq:"1/2 = 3/6"},
   {t:"Et un tiers, c'est deux sixièmes.",eq:"1/3 = 2/6"},
   {t:"Maintenant toutes les parts sont des sixièmes, on peut les compter.",eq:"3/6 + 2/6 = 5/6"}
  ],
  carte:{t:"6 est un multiple de 2 et de 3 : on écrit le demi et le tiers en sixièmes, puis on les additionne.",
   eq:"1/2 + 1/3 = 3/6 + 2/6 = 5/6"}
 },
 /* Le cours À LA CUEILLETTE (lot cueillette, 18/08) — décision de Gwenael : sur
    « Recoller les morceaux », on ne force PAS la lentille (« un peu artificiel »,
    et le niveau deviendrait trop compliqué) — mais quand l'élève décroche les
    DEUX goyaviers, il vient de faire sa première addition sans qu'on la lui
    impose. Le cours apparaît À CE MOMENT-LÀ, pour nommer le geste accompli.
    Déclencheur neuf `coursFruits:` (engine.js) — après une victoire qui ramasse
    TOUT, une seule fois, même registre save.cours que les autres points de cours. */
 moities:{
  titre:"Recoller deux moitiés",
  scene:{somme:[[1,2],[1,2]],unite:true},
  etapes:[
   {t:"Pour cueillir les deux goyaviers, tu as coupé le rayon en deux moitiés de rayon."},
   {t:"Et la lentille les a recollées : les deux moitiés de rayon refont le rayon entier.",eq:"1/2 + 1/2 = 2/2 = 1"},
   {t:"Tu viens de faire ta première addition de fractions — personne ne t'y obligeait."}
  ],
  carte:{t:"Deux moitiés de rayon recollées refont le rayon entier.",eq:"1/2 + 1/2 = 2/2 = 1"} /* R1 : le total n/n toujours écrit (audit du 17/12/2026) */
 },
 /* 23/12/2026 (Gwenael) : « 1 × 3 ÷ 2 = 1/2 × 3 = 3/2 ». Montré après « Le grand labyrinthe »,
    où la loupe ne sert les deux cases que si elle passe AVANT le prisme. */
 'avant-apres':{
  titre:"Multiplier avant ou après ?",
  scene:{echelle:{unites:3,lignes:[{cases:[[1,1],[1,1],[1,1]]},{cases:[[3,2],[3,2]],pales:1},{cases:[[1,2],[1,2],[1,2]]}],
   graduation:{pas:[1,2],etiquettes:{"0":"0","1":"1","2":"2","3":"3"}},egales:[[1,2]]},
   alt:"En haut, trois rayons entiers bout à bout ; au milieu, la même longueur coupée en deux parts de 3/2, dont une en pâle ; en bas, trois demis bout à bout : la même longueur qu'une part de 3/2"},
  etapes:[
   {t:"La loupe d'abord : le rayon devient trois fois plus épais. Ensuite, on le coupe en deux.",eq:"1 × 3 ÷ 2 = 3 ÷ 2 = 3/2"},
   {t:"La coupe d'abord : on prend un demi. Ensuite, la loupe le rend trois fois plus épais. C'est la même épaisseur !",eq:"1 ÷ 2 × 3 = 1/2 × 3 = 3/2"},
   {t:"Mais regarde l'autre moitié. Si la loupe passe d'abord, les deux parts sont grandes. Si tu coupes d'abord, une seule grandit.",eq:"3/2 + 3/2 = 6/2 = 3"}
  ],
  carte:{t:"Multiplier puis partager, ou partager puis multiplier : la part obtenue est la même. Seules les autres parts changent.",eq:"3 ÷ 2 = 1/2 × 3 = 3/2"}
 },
 /* ===== Lot 2a (18/12/2026) : les cours des mondes 5 à 9 qui n'ont pas besoin de
    scène nouvelle (spec-pedagogie-lot2 §A1, §A7, §A9). Champ `cours` : le cours
    explique, il ne jalonne pas (Gwenael, 18/12 : « on peut le sauter »).
    Même style que les trois cours repris avec Gwenael (#1511) : dire DE QUOI on
    parle (un tiers DE RAYON), et ÉCRIRE les multiplications avec leurs flèches. */
 /* « La loupe » (volcan) : la 1re loupe du jeu. Seule la loupe crée de la lumière
    (les cases demandent 4/3 pour un soleil de 1) : le niveau force bien la notion.
    Pas de prédire : le niveau suivant (« Trois demis ») pose lui-même la question
    du ×3. La flèche « seulement en haut » répond, en miroir, à celle de
    `equivalence` (×2 en haut ET en bas) : l'élève voit la différence. */
 'depasse-un':{
  titre:"Plus grand qu'un rayon entier",
  scene:{echelle:{unites:2,lignes:[{cases:[[1,2],[1,2],[1,2]]},{cases:[[1,1],[1,2]]}],
   graduation:{pas:[1,2],etiquettes:{"0":"0","1":"1","2":"2"}},egales:[[0,1]]},
   alt:"En haut, trois demis de rayon bout à bout ; dessous, un rayon entier puis un demi : les deux lignes ont la même longueur, qui tombe entre 1 et 2 sur la droite graduée"},
  etapes:[
   {t:"La case voulait 3/2 : trois demis de rayon. Tu as pris un demi, et la loupe ×3 l'a rendu trois fois plus épais.",eq:"1/2 × 3 = 1/2 + 1/2 + 1/2 = 3/2"},
   {t:"Deux demis refont un rayon entier : trois demis, c'est un rayon entier et encore un demi.",eq:"3/2 = 2/2 + 1/2 = 1 + 1/2"},
   {t:"Le nombre du haut est plus grand que le nombre du bas : la fraction dépasse 1. Sur la droite graduée, 3/2 tombe entre 1 et 2.",eq:"1 < 3/2 < 2"}
  ],
  predire:{question:"Et 4/3, entre quels entiers tombe-t-il ?",
   reponse:"Entre 1 et 2, lui aussi.",eq:"4/3 = 3/3 + 1/3 = 1 + 1/3"},
  carte:{t:"Quand le nombre du haut est plus grand que le nombre du bas, la fraction est plus grande que 1 : on peut compter les entiers et la part qui reste.",eq:"3/2 = 2/2 + 1/2 = 1 + 1/2"}
 },
 quantite:{
  titre:"La moitié d'une quantité",
  scene:{echelle:{unites:2,lignes:[{cases:[[2,1]]},{cases:[[1,1],[1,1]]}],
   graduation:{pas:[1,1],etiquettes:{"0":"0","1":"1","2":"2"}},egales:[[0,1]]},
   alt:"En haut, le soleil qui vaut 2 ; dessous, ses deux moitiés, deux rayons entiers bout à bout : même longueur, de 0 à 2 sur la droite graduée"},
  etapes:[
   {t:"Ce soleil-là vaut 2. Le prisme l'a partagé en 2 parts égales."},
   {t:"Chaque part est la moitié de 2 : elle vaut 1, un rayon entier.",eq:"2 ÷ 2 = 1"},
   {t:"Vérifie : les deux moitiés refont le soleil.",eq:"1 + 1 = 2"}
  ],
  carte:{t:"Prendre la moitié d'une quantité, c'est la partager en 2 parts égales et en prendre une.",eq:"2 ÷ 2 = 1"}
 },
 quotient:{
  titre:"Une fraction, c'est une division",
  scene:{echelle:{unites:2,lignes:[{cases:[[2,1]]},{cases:[[2,3],[2,3],[2,3]],pales:2},{cases:[[1,3],[1,3],[1,3],[1,3],[1,3],[1,3]],pales:4}],
   graduation:{pas:[1,3],etiquettes:{"0":"0","1":"1","2":"2"}},egales:[[1,2]]},
   alt:"En haut, le soleil qui vaut 2 ; au milieu, ses trois parts égales, une seule peinte ; en bas, chaque rayon entier coupé en tiers, deux tiers peints : la part peinte a la même longueur, deux tiers sur la droite graduée"},
  etapes:[
   {t:"Ce soleil vaut 2, et le prisme l'a partagé en 3 grandes parts égales. Chaque grande part vaut 2/3.",eq:"2 ÷ 3 = 2/3"},
   {t:"Pourquoi 2/3 ? Coupe maintenant chaque rayon entier en 3 petits tiers : une grande part mesure exactement deux petits tiers.",eq:"2/3 = 1/3 + 1/3"},
   {t:"Vérifie : les trois grandes parts refont le soleil.",eq:"2/3 + 2/3 + 2/3 = 6/3 = 2"},
   {t:"2/3 est le quotient de 2 par 3 : le résultat exact de la division."}
  ],
  predire:{question:"Et si un soleil valait 3, partagé en 4 parts égales ?",
   reponse:"Chaque part vaudrait 3/4.",eq:"3 ÷ 4 = 3/4"},
  carte:{t:"La fraction 2/3 est le quotient de 2 par 3 : partager 2 en 3 parts égales donne 2/3 à chaque part.",eq:"2 ÷ 3 = 2/3"}
 },
 pourcentages:{
  titre:"Les pourcentages",
  scene:{echelle:{unites:1,lignes:[{cases:[{f:[1,1],txt:"100 %"}]},
     {cases:[{f:[1,2],txt:"50 %"},{f:[1,2],txt:"50 %"}]},
     {cases:[{f:[1,4],txt:"25 %"},{f:[1,4],txt:"25 %"},{f:[1,4],txt:"25 %"},{f:[1,4],txt:"25 %"}]}],
   graduation:{pas:[1,4],etiquettes:{"0":"0 %","1/4":"25 %","1/2":"50 %","1":"100 %"}}},
   alt:"En haut, le rayon entier : 100 % ; dessous, le même rayon en deux parts de 50 % ; en bas, en quatre parts de 25 % ; une droite graduée de 0 % à 100 %"},
  etapes:[
   {t:"Un pourcentage compte en centièmes : 1 % vaut un centième. Ici, 100 %, c'est le rayon entier.",eq:"100 % = 100/100 = 1"},
   {t:"Partage le rayon en 2 parts égales : chacune fait 50 %. 50 centièmes du rayon, c'est la moitié du rayon.",eq:"50 % = 50/100 = 1/2"},
   {t:"Partage-le en 4 parts égales : chacune fait 25 %. 25 centièmes du rayon, c'est le quart du rayon.",eq:"25 % = 25/100 = 1/4"}
  ],
  predire:{question:"Et 75 % ?",
   reponse:"Les trois quarts du rayon.",eq:"75 % = 75/100 = 3/4"},
  carte:{t:"Un pourcentage exprime une quantité en centièmes : 25 % du rayon, ce sont 25 centièmes de ce rayon.",eq:"25 % = 25/100 = 1/4"}
 },
 /* Le tout n'est plus 1 (23/12/2026 ; spec-pedagogie-lot2 §A10) : porté par « Le grand marché ». */
 'pourcentage-tout':{
  titre:"Un pourcentage de quoi ?",
  scene:{echelle:{unites:2,lignes:[{cases:[{f:[2,1],txt:"100 %"}]},{cases:[{f:[1,1],txt:"50 %"},[1,1]],pales:1},{cases:[{f:[1,2],txt:"25 %"},[1,2],[1,2],[1,2]],pales:3}],
   graduation:{pas:[1,2],etiquettes:{"0":"0","1/2":"1/2","1":"1","2":"2"}}},
   alt:"En haut, le tout : le grand soleil, de 0 à 2 ; dessous, 50 % peint, de 0 à 1 ; en bas, 25 % peint, de 0 à 1/2"},
  etapes:[
   {t:"Ici, le tout, c'est le grand soleil. Il vaut 2, donc 100 %, c'est 2."},
   {t:"50 %, c'est la moitié du tout : la moitié de 2.",eq:"50 % de 2 = 2 ÷ 2 = 1"},
   {t:"25 %, c'est le quart du tout : le quart de 2.",eq:"25 % de 2 = 2 ÷ 4 = 2/4 = 1/2"},
   {t:"Si le tout change, la valeur change : 25 % d'un rayon entier, c'est 1/4 ; 25 % du grand soleil, c'est 1/2."}
  ],
  carte:{t:"Un pourcentage se prend toujours d'un tout : avant de calculer, demande-toi « de quoi ? ».",eq:"25 % de 2 = 2 ÷ 4 = 2/4 = 1/2"}
 },
 'petit-soleil':{
  titre:"Un soleil plus petit que 1",
  scene:{echelle:{unites:1,lignes:[{cases:[[1,2],[1,2]],pales:1},{cases:[[1,2],[1,2]],pales:1},{cases:[[1,2],[1,2]]},{cases:[[1,1]]}],
   graduation:{pas:[1,2],etiquettes:{"0":"0","1/2":"1/2","1":"1"}},egales:[[0,1],[2,3]]},
   alt:"Deux petits soleils d'un demi chacun ; mis bout à bout, ils refont exactement un rayon entier, de 0 à 1 sur la droite graduée"},
  etapes:[
   {t:"Chacun de ces deux soleils vaut 1/2 : il n'envoie qu'un demi de rayon, dès le départ."},
   {t:"Seul, aucun des deux ne suffit pour la case. La lentille a additionné leurs deux rayons.",eq:"1/2 + 1/2 = 2/2 = 1"},
   {t:"Un soleil peut valoir 2, 1 ou moins que 1 : regarde toujours ce qui est écrit sur lui. Un soleil sans étiquette vaut 1."}
  ],
  carte:{t:"Un soleil sans étiquette vaut 1. Deux soleils qui valent chacun un demi donnent ensemble un rayon entier.",eq:"1/2 + 1/2 = 2/2 = 1"}
 },
 loupe:{
  titre:"Multiplier une part",
  scene:{parts:[{f:[1,3],n:1},{f:[1,3],n:2}],
   alt:"Deux bandes de même longueur coupées en trois : sur la première un tiers est peint, sur la deuxième deux tiers — la longueur peinte a doublé"},
  etapes:[
   {t:"La loupe ×2 a rendu le rayon deux fois plus épais : un tiers de rayon est devenu deux tiers de rayon."},
   {t:"Multiplier par 2, c'est prendre deux fois la même part : un tiers de rayon plus un tiers de rayon. Sur la bande, la longueur peinte double.",eq:"1/3 × 2 = 1/3 + 1/3 = 2/3"},
   {t:"On multiplie seulement le nombre du haut. Le nombre du bas ne change pas : ce sont toujours des tiers de rayon.",mult:{de:"1/3",vers:"2/3",par:2,seulHaut:true}}
  ],
  carte:{t:"Pour multiplier une part par un nombre entier, on multiplie le nombre du haut par cet entier et on garde le nombre du bas.",eq:"1/3 × 2 = 2/3"}
 },
 /* « Écritures décimales » (marché) : la 1re virgule. REFAIT le 23/12/2026 : l'ancien
    cours montrait 1/2 = 5/10 puis passait à 25/100 sans le montrer (Gwenael : « il n'a
    rien à voir »). Deux droites graduées parallèles (sa demande), puis les centièmes par
    la monnaie : 1 € partagé en 4, d'après son cours « Le porte-monnaie ». */
 decimales:{
  titre:"La même part, avec une virgule",
  scene:{images:[
   {droites:{reperes:[{f:[1,4],dec:"0,25"},{f:[1,2],dec:"0,5"}]},etapes:3,
    alt:"Deux droites graduées de 0 à 1, l'une sous l'autre : les fractions en haut, les nombres à virgule en bas. Un demi est juste au-dessus de 0,5 ; un quart est juste au-dessus de 0,25, au milieu entre 0,2 et 0,3"},
   {echelle:{unites:1,lignes:[{cases:[{f:[1,1],txt:"1 €"}]},
     {cases:[{f:[1,4],txt:"25 c"},{f:[1,4],txt:"25 c"},{f:[1,4],txt:"25 c"},{f:[1,4],txt:"25 c"}]},
     {cases:[{f:[1,4],txt:"0,25 €"},{f:[1,4],txt:"0,25 €"},{f:[1,4],txt:"0,25 €"},{f:[1,4],txt:"0,25 €"}]}]},etapes:3,
    alt:"Une bande d'un euro ; dessous, la même longueur partagée en quatre parts égales de 25 centimes, soit 0,25 euro chacune"}
  ]},
  etapes:[
   {t:"En haut les fractions, en bas les nombres à virgule. Sur les deux droites, 1, c'est le rayon entier."},
   {t:"Descends tout droit depuis 1/2 : tu tombes sur 0,5. C'est le même nombre. 0,5 se lit aussi « cinq dixièmes ».",eq:"1/2 = 5/10 = 0,5"},
   {t:"1/4 tombe juste au milieu entre 0,2 et 0,3. Les dixièmes ne suffisent plus : il faut des centièmes."},
   {t:"Les centièmes, tu les connais : au marché, 1 centime, c'est un centième d'euro. Partage 1 € en 4 parts égales : chaque part vaut 25 centimes.",eq:"1/4 € = 25/100 € = 0,25 €"},
   {t:"Avec ton rayon, c'est pareil : un quart de rayon, c'est vingt-cinq centièmes de rayon."},
   {t:"Coupe encore ce quart en deux : les centièmes ne suffisent plus, il faut des millièmes.",eq:"1/8 = 125/1000 = 0,125"}
  ],
  predire:{question:"Et 3/4 de rayon, comment l'écrire avec une virgule ?",
   reponse:"Pense à 3/4 d'euro : 3 fois 25 centimes, 75 centimes.",eq:"3/4 = 75/100 = 0,75"},
  carte:{t:"Une fraction et un nombre à virgule peuvent être deux écritures du même nombre.",eq:"1/4 = 25/100 = 0,25"}
 },
 /* « L'addition du marché » : la 1re case « 100 % ». Le niveau force vraiment
    l'addition (sans lentille, sans ×2 ou sans ÷3 : aucune victoire). On part du
    geste (la lentille a recollé 2/3 et 1/3), puis on nomme : 100 %, c'est le tout. */
 'cent-pour-cent':{
  titre:"Cent pour cent, c'est le tout",
  scene:{somme:[[2,3],[1,3]],unite:true,
   alt:"Deux tiers de rayon et un tiers de rayon entrent dans la lentille ; dessous, mis bout à bout, ils occupent exactement la longueur du rayon entier"},
  etapes:[
   {t:"Tu as recollé deux tiers de rayon et un tiers de rayon : il ne manque rien, le rayon entier est là.",eq:"2/3 + 1/3 = 3/3 = 1"},
   {t:"100 %, ce sont les 100 parts sur 100 : tout le rayon.",eq:"100 % = 100/100 = 1"}
  ],
  carte:{t:"100 % d'une quantité, c'est toute la quantité.",eq:"100 % = 100/100 = 1"}
 }
};
