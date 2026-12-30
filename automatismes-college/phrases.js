// Chargé après reunir.js et exemples.js : les clés sont celles que voit l’élève.
// Dernier passage aide par aide (30/12/2026) :
// 1. une phrase sous chaque aide qui n'en avait pas ; 2. le calcul n'est plus posé tout entier à la place de l'élève ;
// 3. les mouvements qui n'apprenaient rien laissent la place à une aide qui dit quoi faire (même lettre dans le PDF).
(function (root) {
  "use strict";
  const A = root.AUTO, S = root.SCENES, D = root.DESSINS, C = D.C, nu = t => A.nu(String(t || "")), nom = a => nu(a.nom).replace(/\s+/g, " "), X = '<i class="x">𝑥</i>';
  const ins = t => String(t).replace(/ ([:;?!»%€])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
  const vide = a => !nu(a.t).trim() && !a.vues && !a.lignes && !a.dire;
  const change = (cles, n, f) => S.aide(cles, q => { q.aides = q.aides.map(a => (nom(a) === n ? f(a, q) || a : a)); return null; });
  // ---------- 1. les phrases ----------
  const P = {
    "GRA08b/0|Calcul": "Tous les côtés sont égaux. Combien de côtés ? Quel nombre faut-il multiplier ?",
    "GRA11b/0|Calcul": "Aire du rectangle : longueur × largeur. Ici, je connais l’aire. Quel nombre manque ?",
    "GEO01a/1|Les symboles": "Cherche le signe de la question dans la première colonne, puis lis à côté.",
    "GEO01e/0|Schéma en barres": "Le milieu coupe le segment en deux parts égales.",
    "GEO01e/1|Schéma en barres": "Un diamètre, c’est deux rayons bout à bout.",
    "GEO01g/0|Les codes": "Deux petits traits pareils : même longueur. Un petit carré : angle droit. De quoi parle la phrase ?",
    "GEO03a/0|Le tableau": "Que montrent les codes ? Cherche la colonne où il y a « oui ». S’il y en a deux, prends le nom le plus précis.",
    "GEO03a/1|Le tableau": "« Pas toujours » : on ne peut pas en être sûr. Cherche le « oui » dans la bonne ligne.",
    "GEO02b/0|Les mots": "Trouve d’abord les deux côtés qui ont le même code.",
    "PRB03a/2|Sur 100": "« Pour cent », c’est « sur 100 ». Écris ensuite cette fraction avec une virgule.",
    "GRA12c/0|Calcul": "Aire du parallélogramme : base × hauteur. Ici, je connais l’aire. Quel nombre manque ?",
    "GEO05a/0|L’ordre des lettres": "Pose ton doigt sur un côté, passe par le sommet, puis va sur l’autre côté. Lis les trois lettres.",
    "GEO05d/1|Schéma en barres": "Les deux angles sont côte à côte : leurs mesures s’ajoutent.",
    "GEO07a/0|Schéma en barres": "Les deux angles ensemble font un angle plat : 180°.",
    "GEO07a/1|Les mots": "Les deux angles se touchent-ils par un côté ? Font-ils 180° ensemble ? Sont-ils face à face ?",
    "GEO03d/0|Le tableau": "Pars du haut. Chaque code en plus donne un nom plus précis.",
    "GEO03g/1|Les noms": "Compte les côtés. Puis cherche s’ils sont égaux ou parallèles.",
    "GEO03g/2|Les noms": "Regarde seulement le morceau colorié. Compte ses côtés : le trait en est un.",
    "GEO08b/0|Schéma en barres": "La médiatrice coupe le segment en son milieu : deux parts égales.",
    "TRA03b/0|Schéma en barres": "Le centre de symétrie est le milieu : deux parts égales.",
    "ESP05b/0|Le tableau": "Quelles formes vois-tu dans le patron ? Combien de bases ?",
    "ESP05d/0|Le tableau": "Quelles formes vois-tu dans le patron ? Combien de bases ?",
    "ALG02a/1|La multiplication à trou": "Dans la parenthèse, les pas d’un seul tour. Combien de tours pour arriver au total ?",
    "FON08a/1|Le tour ou la surface": `La question parle-t-elle du tour ou de la surface ? Écris ce calcul avec ${X}.`,
    "STA04b/1|Avec deux ou trois": "La somme, c’est la moyenne répétée autant de fois qu’il y a de valeurs. Continue pour ton nombre.",
    "PRB04a/1|Calcul": "Il pleut, ou il ne pleut pas : les deux probabilités ensemble font 1.",
    "GRA14c/0|Calcul": "Volume du pavé : aire de la base × hauteur. L’aire de la base est écrite. Quel nombre manque ?",
    "GEO09a/0|Schéma en barres": "Le milieu de l’hypoténuse est le centre du cercle : l’hypoténuse fait deux rayons.",
    "GEO10a/0|Schéma en barres": "Le segment des milieux est la moitié du troisième côté.",
    "ALG04b/0|Deux rôles": "Le premier bloc dit quand le programme démarre. Lis seulement les premiers blocs.",
    "PRO10a/0|Le tableau": "Les deux lignes « réalité » disent la même longueur. Change seulement l’unité.",
    "PRO10a/0|En centimètres": "Combien de fois 100 000 cm dans cette longueur ?",
    "PRO10b/0|Le tableau": "Tableau de proportionnalité : de 1 à l’autre nombre du haut, par combien multiplie-t-on ?",
    "PRO10b/1|Le tableau": "Tableau de proportionnalité : par combien multiplie-t-on le haut pour avoir le bas ?",
    "FON04a/0|L’écriture": "Le nombre entre parenthèses est l’antécédent. Le nombre après « = » est l’image.",
    "GRA17b/0|Calcul": "Une longueur devient l’autre quand on la multiplie. Par quel nombre ?",
    "ESP02b/0|Deux questions": "La latitude se lit à partir de l’équateur, la longitude à partir du méridien de Greenwich."
  };
  Object.entries(P).forEach(([k, t]) => { const [cle, n] = k.split("|"); change(cle, n, a => (vide(a) ? { ...a, t: ins(t) } : null)); });
  // ---------- 2. l'élève retrouve lui-même les nombres ----------
  const cal = (l, cl = "") => `<div class="cal ${cl}">${l}</div>`;
  change("FON09a/0", "Le calcul", (a, q) => ({ ...a, d: cal("… × …"), t: ins(/M\(−/.test(nu(q.enonce)) ? "Ordonnée : l’abscisse multipliée par elle-même. Quel est le signe du produit de deux nombres négatifs ?" : "Ordonnée : l’abscisse multipliée par elle-même.") }));
  const sansX = (a, q) => { const m = nu(q.enonce).match(/𝑓\(𝑥\) = ([^.\n]*?)(?:Calcule|\. A|$)/), v = (nu(q.enonce).match(/Calcule 𝑓\((−?[\d,]+)\)/) || nu(q.enonce).match(/abscisse (−?[\d,]+)/) || [])[1]; if (!m || !v) return null; const e = m[1].trim().replace(/(\d)𝑥/g, "$1 × …").replace(/−𝑥/g, "−1 × …").replace(/𝑥²/g, "(…)²").replace(/𝑥/g, "…"); return { ...a, d: cal(`<i class="x">𝑓</i>(${v}) = ${e}`), t: ins(`${X} vaut ${v}. Écris ce nombre à la place des points${/^−/.test(v) ? ", entre parenthèses" : ""}, puis calcule.`) }; };
  change("FON04b/0", "Remplacer", sansX); change("FON07f/1", "Le calcul", (a, q) => { const z = sansX(a, q); return z && { ...z, t: z.t + ins(" Le résultat est l’ordonnée du point.") }; });
  change("FON02a/0", "Remplacer", (a, q) => { const f = nu(q.enonce).match(/La formule est (.*?)\. Quel/); return f && { ...a, d: cal(f[1].replace(/𝑥²/, "…²").replace(/𝑥/g, "…")), t: ins(`Lis ${X} en haut de la colonne et écris-le à la place des points. Quelle opération se fait en premier ?`) }; });
  change("GEO06d/0", "Calcul", a => ({ ...a, d: cal("… + … + … = ?"), t: ins("Ajoute les trois angles. Quelle somme faut-il pour fermer un triangle ?") }));
  change("REL01b/1", "Passer par 0", (a, q) => { const d = (nu(a.d).match(/^de (−?[\d,]+) à 0/) || [])[1]; return d && { ...a, d: cal(`de ${d} à 0 : …<br>puis encore : …`), t: ins("Coupe le trajet en deux : d’abord jusqu’à 0, puis ce qui reste. De quel côté de 0 arrives-tu ?") }; });
  change("GEO14a/1", "Calcul", (a, q) => { const m = nu(q.gabarit).match(/([A-Z]{2})² = □\s*([A-Z]{2})² \+ ([A-Z]{2})²/); return m && { ...a, d: cal(`${m[1]}² = … × …<br>${m[2]}² + ${m[3]}² = … × … + … × …`), t: ins("Un nombre au carré : le nombre fois lui-même. Lis chaque longueur dans l’énoncé.") }; });
  change("GEO17f/1", "La formule", (a, q) => { const v = (nu(q.enonce).match(/(cos|sin|tan) ([A-Z]{3}) = ([\d,]+)/)); if (!v) return null; const [h, b] = { cos: ["adjacent", "hypoténuse"], sin: ["opposé", "hypoténuse"], tan: ["opposé", "adjacent"] }[v[1]]; return { ...a, d: cal(`${v[1]} ${A.chapeau ? A.chapeau(v[2]) : `<span class="ang">${v[2]}</span>`} = <span class="fr"><span>${h}</span><span>${b}</span></span>`), t: ins("Remplace ce que tu connais. Quel nombre, divisé par le nombre du bas, donne ce résultat ?") }; });
  // ---------- 3. à la place d'un mouvement qui n'apprenait rien ----------
  const tab = L => `<table class="tab petit"><tbody>${L.map(l => `<tr>${l.map((c, i) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join("")}</tr>`).join("")}</tbody></table>`;
  change("DEC01a/0", "La machine à échanger", () => ({ nom: "Un autre nombre", d: (() => { const R = [["5", "centaines"], ["2", "dizaines"], ["7", "unités"], ["6", "dixièmes"], ["4", "centièmes"]]; return D.svg(116, R.map(([c, r], i) => { const x = 58 + i * 56, h = i % 2 === 0, k = i === 2 ? C.orange : C.bleu; return D.txt(x, 58, c, { s: 30, c: k }) + D.ligne(x, h ? 38 : 78, x, h ? 28 : 88, { c: C.gris, w: 1.6 }) + D.txt(x, h ? 16 : 102, r, { s: 18, c: k }); }).join("") + D.txt(198, 62, ",", { s: 30 }), "Le nombre 527,64 et le nom de chaque rang"); })(), t: ins("Un exemple : 527,64. Je trouve d’abord les unités, juste avant la virgule. À gauche : dizaines, centaines. À droite : dixièmes, centièmes.") }));
  change("FON02c/0", "Colonne par colonne", () => ({ nom: "Dans l’autre sens", d: tab([["cahiers", "2", "3", "5"], ["prix (€)", "4", "6", "9"]]), t: ins("Un exemple. Pour 3 cahiers, je descends : 6 €. Avec 9 €, je pars du bas et je remonte : 5 cahiers.") }));
  S.aide("STA10e/0", q => { if (q.aides.length > 2) q.aides = q.aides.filter(a => nom(a) !== "Remplir le disque"); return null; });
  change("GEO17c/0", "Partir de 1 cm", () => ({ nom: "Choisir le bon outil", d: tab([["trois côtés", "Pythagore"], ["adjacent, hypoténuse", "cosinus"], ["opposé, hypoténuse", "sinus"], ["opposé, adjacent", "tangente"]]), t: ins("Quels côtés y a-t-il dans ta question : ceux que tu connais et celui que tu cherches ? Y a-t-il un angle ?") }));
  change("GEO17i/1", "Un repère", (a, q) => { const m = nu(q.correction).match(/est entre (\d+(?:,\d+)?) et (\d+(?:,\d+)?)/); if (!m) return null; const x = i => 40 + 26 * i; let c = D.ligne(x(0), 40, x(10), 40, { c: C.encre, w: 2.2 }); for (let i = 0; i <= 10; i += 1) c += D.ligne(x(i), i % 5 ? 35 : 29, x(i), i % 5 ? 45 : 51, { c: i === 5 ? C.orange : C.encre, w: i % 5 ? 1.5 : 2.4 }); c += D.txt(x(0), 66, m[1], { s: 16 }) + D.txt(x(10), 66, m[2], { s: 16 }) + D.txt(x(5), 14, "le milieu", { s: 14, c: C.orange }); return { nom: "Avant ou après le milieu", d: D.svg(80, c, "Droite graduée"), t: ins("Ton nombre est entre ces deux-là. Est-il avant ou après le milieu ? Prends le plus proche.") }; });

  // 4) les cas d'un même type tombent à parts égales : le cas est tiré d'abord
  const parts = (cle, cas) => { const [id, i] = cle.split("/"), s = A.parId(id).sortes[+i], t = s.tirer; s.tirer = function (r) { const c = r.parmi(cas); let q = t.call(this, r); for (let k = 0; k < 60 && !c(q); k += 1) q = t.call(this, r); return q; }; };
  const dit = q => A.nu(q.enonce);
  const rect = q => /rectangle/.test(dit(q)), quatre = q => /carré|losange/.test(dit(q));
  parts("GRA08a/0", [rect, rect, quatre, q => !rect(q) && !quatre(q)]);
  const pile = q => /\d h ?\?/.test(dit(q).replace(/[\u00a0\u202f]/g, " "));
  parts("GRA05a/2", [pile, ...Array(6).fill(q => !pile(q))]);
  const min = q => /\d min/.test(dit(q).replace(/[\u00a0\u202f]/g, " "));
  parts("GRA16a/0", [min, q => !min(q)]);
  const red = q => /^On réduit/.test(dit(q));
  parts("GRA17a/1", [red, q => !red(q)]);

  // 5) Thalès, rédigé comme dans les gabarits : la phrase, l'égalité des rapports, je remplace, je calcule
  const V = "\uE000", numV = t => +String(t).replace(/[\u202f\u00a0 ]/g, "").replace(",", ".");
  const thales = q => { const e = nu(q.enonce).replace(/[\u00a0\u202f]/g, " "), d = e.match(/\(([A-Z])([A-Z])\) \/\/ \(([A-Z])([A-Z])\)/), L = [...e.matchAll(/([A-Z]{2}) = ([\d,]+)/g)].map(m => [m[1], numV(m[2])]), z = (nu(q.gabarit).match(/^([A-Z]{2})/) || [])[1], i = q.aides.findIndex(a => /^Calcul guidé$/.test(nom(a))); if (!d || L.length !== 3 || !z || i < 0) return null;
    const S = (L[0][0] + L[1][0] + L[2][0] + z).split("").find(x => !d.slice(1).includes(x)); if (!S) return null; const T1 = [S, d[1], d[2]], T2 = [S, d[3], d[4]], dans = (g, T) => [...g].every(x => T.includes(x)), M = dans(z, T1) ? T1 : T2, O = M === T1 ? T2 : T1; if (!dans(z, M)) return null;
    // la longueur cherchée correspond à une longueur connue de l'autre triangle ; les deux autres forment le rapport connu
    const memes = L.filter(x => dans(x[0], M)), autres = L.filter(x => dans(x[0], O)); if (memes.length !== 1 || autres.length !== 2) return null; const cor = g => [...g].map(x => x === S ? S : O[M.indexOf(x)]).sort().join(""), tri = g => [...g].sort().join(""); let croise = 0, c = autres.find(x => tri(x[0]) === cor(z)), k2 = autres.find(x => x !== c && tri(x[0]) === cor(memes[0][0])); 
    if (!c || !k2) { croise = 1; const ech = g => [...g].map(x => x === S ? S : O[x === M[1] ? 2 : 1]).sort().join(""); c = autres.find(x => tri(x[0]) === ech(z)); k2 = autres.find(x => x !== c && tri(x[0]) === ech(memes[0][0])); } if (!c || !k2) return null;
    const m = memes[0][1], n = k2[1], rond = x => Math.abs(x * 10 - Math.round(x * 10)) < 1e-9, inv = !rond(m / n) || n % m === 0 && m < n, k = A.arr(inv ? n / m : m / n, 6), vieux = q.aides[i]; if (Math.abs(m / n * c[1] - q.cases[0]) > 1e-6) return null;
    // ni « fois » ni « divisé par » un nombre simple (12 et 18) : on garde les lignes qui passent par les parts
    const parts = !rond(k) || inv && k % 1 !== 0, [de, vers] = inv ? [m, n] : [n, m];
    if (parts && !vieux.lignes) return null; q.aides[i] = { ...vieux, geste: "etapes", redige: 1, d: "", t: "", ...(parts ? {} : { fin: inv ? `Ici, on revient en arrière\u00a0: on divise. Calcule, puis conclus.` : "Les autres côtés suivent le même nombre. Calcule, puis conclus.", dernier: `${z} = ${A.nb(c[1])} ${inv ? "÷" : "×"} ${A.nb(k)}` }), lignes: [
      { avant: [`<span class="phr">(${M[1]}${O[croise ? 2 : 1]}) et (${M[2]}${O[croise ? 1 : 2]}) se coupent en ${S}, et <span class="nob">(${d[1]}${d[2]}) // (${d[3]}${d[4]}).</span> D’après le théorème de Thalès\u00a0:</span>`, `${A.frac(memes[0][0], k2[0])} = ${A.frac(z, c[0])}`], h: `${A.frac(V, V)} = ${A.frac(z, V)}`, v: [memes[0][1], k2[1], c[1]], t: "Je remplace les longueurs connues.", indice: "Chaque côté du triangle cherché est écrit en haut." },
      ...(parts ? vieux.lignes : [{ h: `${A.nb(de)} × ${V} = ${A.nb(vers)}`, v: [k], t: `Par combien <span class="nob">multiplie-t-on</span> ${A.nb(de)} pour trouver ${A.nb(vers)}\u00a0?`, indice: `Calcule ${A.nb(vers)} ÷ ${A.nb(de)}.` }])] }; return 1; };
  ["GEO16a/0", "GEO16b/0"].forEach(c => { const [id, i] = c.split("/"), s = A.parId(id).sortes[+i], t = s.tirer; s.tirer = function (r) { const q = t.call(this, r); thales(q); return q; }; });
  // 6) relecture des 1 543 aides, une par une : ces dessins étaient justes, mais ne disaient pas quoi faire
  const txt = q => nu(q.enonce).replace(/[\u00a0\u202f]/g, " ").replace(/<br>/g, " "), pct = (n, reste) => (100 % n === 0 ? `Par combien multiplier ${n} pour trouver 100 ? ${reste}` : n % 100 === 0 ? `Par combien diviser ${n} pour trouver 100 ? ${reste}` : `Pour 10 %, divise ${n} par 10. Combien de fois ce nombre dans la part ?`);
  const mots = (cle, n, f) => change(cle, n, (a, q) => { const t = f(txt(q), nu(a.t), q); return t ? { ...a, t: ins(t) } : null; });
  change("GRA14b/1", "Calcul guidé", a => ({ ...a, t: /triangle/.test(nu(a.t)) ? "La base est un disque\u00a0: π × rayon × rayon." : a.t, lignes: a.lignes.map(l => (/triangle/.test(nu(l.t)) ? { ...l, t: "La base est un disque\u00a0: π × rayon × rayon." } : l)) }));
  change("PRO03c/0", "Calcul guidé", a => ({ ...a, lignes: a.lignes.map(l => ({ ...l, h: String(l.h).replace(/(Pour[\s\u00a0\u202f]1[\s\u00a0\u202f]personne)s/, "$1") })) }));
  mots("GRA10d/1", "Découper", () => "Regarde chaque morceau, d’un côté puis de l’autre du trait orange. Le bleu y est-il plus grand que le blanc, plus petit, ou pareil ?");
  mots("GEO04a/1", "L’arc", () => "L’ouverture du compas n’a pas changé. À quelle distance de C est chaque point de l’arc ?");
  mots("STA03a/1", "La barre", e => { const m = e.match(/Sur (\d+)/); return m && `Toute la barre, c’est 100 %. ${pct(+m[1], "Fais pareil avec la part bleue.")}`; });
  mots("PRO07a/0", "La barre", e => { const m = e.match(/Sur (\d+)/); return m ? `Toute la barre, c’est 100 %. ${pct(+m[1], "Fais pareil avec la part.")}` : "Combien y a-t-il de chocolats en tout ? C’est 100 %. Combien de fois ce total dans 100 ?"; });
  mots("STA03c/0", "La barre", e => { const m = e.match(/observé (\d+)/); return m && `Coupe la barre en 10 parts égales : une part vaut ${m[1]} ÷ 10. C’est 10 %, ou 0,1. Combien de parts prends-tu ?${/\d5 %|,\d5/.test(e) ? " Une demi-part, c’est 5 %." : ""}`; });
  mots("GEO17f/1", "Les deux côtés", (e, t) => `${t} Quel calcul fais-tu ?`);
  mots("GRA16a/1", "Schéma en barres", e => { const m = e.match(/en (\d+) (h|min)/); return m && (m[2] === "h" ? `La barre du bas dure ${m[1]} h. Une case, c’est 1 h. Combien de km dans une seule case ?` : `Combien de fois ${m[1]} min dans 1 h ? La distance suit le même nombre.`); });
  mots("GRA16a/2", "Schéma en barres", (e, t) => { const m = e.match(/à (\d+) km\/h.* faire (\d+) km/); return m && (+m[2] < +m[1] ? `En 1 h : ${m[1]} km. Quelle part de cette barre font ${m[2]} km ? Prends la même part de 60 min.` : +m[2] % +m[1] ? `${m[1]} km, c’est 1 h. Combien de km en plus ? Quelle part d’une heure ?` : null); });
  mots("PRB07d/0", "La bande", (e, t) => `${t} Elle est coupée en parts égales. Combien d’essais dans la partie orange ?`);
  mots("STA01c/0", "Schéma en barres", (e, t) => `${t} Combien en tout ?`);
  mots("ALG02b/0", "Schéma en barres", (e, t) => `${t} Combien de pas en tout ?`);
  mots("PRO07b/0", "Les barres", (e, t) => `${t} Quelle barre est la plus remplie ? Cherche son pourcentage.`);
  // 7) toutes les aides regardées à l'écran (30/12/2026) : ce qui manquait en les voyant
  const val = t => Number(nu(t).replace(/[\u202f\u00a0 ]/g, "").replace(",", ".")), plus = (cle, n, t) => change(cle, n, (a, q) => { const z = typeof t === "function" ? t(txt(q), nu(a.t), q) : t; return z ? { ...a, t: a.t + ins(" " + z) } : null; });
  mots("STA01e/0", "Une graduation", (e, t) => { const m = t.match(/vaut ([\d\s\u202f\u00a0]+)\. Entre/); return m && `D’un trait au suivant, on monte de ${m[1]}. Un point au milieu entre deux traits : ajoute seulement ${A.nb(val(m[1]) / 2)}.`; });
  plus("GRA08a/0", "Le tour déplié", "Complète les deux autres côtés, puis ajoute.");
  plus("PRO01a/0", "Les bandes", (e, t) => (/n’en a qu’une/.test(t) ? "Combien vaut une bande ?" : "Combien en tout ?"));
  plus("ARI01a/1", "Où regarder ?", e => { const n = (e.match(/par (\d+)/) || [])[1]; return !n ? null : ["2", "5", "10"].includes(n) ? `Dans la table de ${n}, par quels chiffres finissent les nombres ?` : ["3", "9"].includes(n) ? `Ajoute-les. La somme est-elle dans la table de ${n} ?` : null; });
  ["PRO03a/0", "PRO03c/1"].forEach(c => change(c, "Calcul guidé", a => { const l = a.lignes[0], m = String(l.h).match(/^([\d\s\u202f\u00a0,]+) ([×÷]) ([\d\s\u202f\u00a0,]+) = \uE000$/); return !m || a.lignes.length > 1 ? null : { ...a, lignes: [{ ...l, h: `${m[1]} ${m[2]} \uE000 = ${A.nb(l.v[0])}`, v: [val(m[3])] }] }; }));
  change("PRB03a/0", "Schéma en barres", (a, q) => { const n = +(String(a.d).match(/(\d+) jetons dont/) || [])[1]; if (!n) return null; const w = 300 / n; let c = D.rect(20, 6, 300, 34, { f: "#f1f5f9", c: C.encre }) + D.txt(170, 24, "100\u00a0%", { s: 17 }); for (let i = 0; i < n; i += 1) c += D.rect(20 + i * w, 40, w, 40, { f: i ? "#fff" : C.orange, c: i ? C.gris : C.orange, w: n > 60 ? .6 : 1 }); return { ...a, d: D.svg(116, c + D.ligne(20 + w / 2, 82, 20 + w / 2, 92, { c: C.orange, w: 2 }) + D.txt(16, 104, "une part", { s: 16, a: "start", c: C.orange }), `Une barre de 100 % coupée en ${n} parts égales`) }; });
  ["GEO06a/0", "GEO06a/1"].forEach(c => plus(c, "Les coins", "Quel angle forment-ils ensemble ? Combien manque-t-il ?"));
  plus("GEO06c/1", "Les coins", "Les trois ensemble font un angle plat. Combien reste-t-il pour ces deux-là ?");
  mots("GEO06d/1", "Les trois angles", e => (/ = \S+ = /.test(e) ? "Les trois côtés sont pareils, donc les trois angles aussi. Combien pour chacun ?" : null));
  plus("FON02a/0", "Schéma en barres", e => (/ − /.test(e) ? "Combien reste-t-il ?" : "Combien en tout ?"));
  plus("STA10a/0", "Vérifier avec le total", "Combien manque-t-il ?");
  plus("GEO08b/0", "Les codes", e => (/À quelle distance/.test(e) ? "Où la droite orange coupe-t-elle le segment ?" : "Quelles longueurs sont égales ?"));
  plus("GEO08b/0", "Les deux longueurs", "Quelles longueurs sont égales ?");
  plus("GEO08e/0", "Le cercle", e => `Que peux-tu dire de leurs longueurs ?${/diamètre/.test(e) ? " Et un diamètre, c’est combien de rayons ?" : ""}`);
  change("STA04a/1", "Calcul guidé", a => { const h = nu(a.lignes[0].h), g = /−/.test(h), z = /(^|\+ )0( |$)/.test(h), t = `J’ajoute toutes les valeurs${g && z ? ", même les négatives et le zéro" : g ? ", même les négatives" : z ? ", même le zéro" : ""}.`; return { ...a, t, lignes: a.lignes.map((l, i) => (i ? l : { ...l, t })) }; });
  change("GRA15a/0", "Calcul guidé", (a, q) => { const co = /cône/.test(nu(q.enonce)), f = t => String(t || "").replace(/, sans écrire π/, co ? ", sans écrire π" : "").replace("du prisme ou du cylindre", co ? "du cylindre" : "du prisme"); return { ...a, t: f(a.t), lignes: a.lignes.map(l => ({ ...l, t: f(l.t) })) }; });
  change("GRA15c/1", "Un exemple entier", (a, q) => (!/diamètre/.test(nu(q.enonce)) ? null : { ...a, vues: a.vues.map((v, i) => (i ? v : [v[0], "Un exemple : une boule de diamètre 24 cm. Son rayon : 24 ÷ 2 = 12 cm. La formule."].map(ins))) }));
  change("FON02c/0", "Dans l’autre sens", (a, q) => (!/^[56]$/.test(String(q.cases)) ? null : { ...a, d: tab([["cahiers", "2", "4", "7"], ["prix (€)", "4", "8", "13"]]), t: ins("Un exemple. Pour 4 cahiers, je descends : 8 €. Avec 13 €, je pars du bas et je remonte : 7 cahiers.") }));
  // les deux barres de même largeur, l'une sous l'autre, dans un seul dessin
  change("PRO07b/0", "Les barres", a => { const L = String(a.d).match(/<svg[\s\S]*?<\/svg>/g); return !L || L.length !== 2 ? null : { ...a, d: D.svg(184, L.map((s, i) => `<g transform="translate(0 ${92 * i})">${s.replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g>`).join(""), "Deux barres de 100 % et leurs parts") }; });
  // un peu d'air au-dessus du dessin : la lettre du sommet passait sur la phrase
  const air = (s, h) => String(s).replace(/viewBox="0 0 340 ([\d.]+)"/, (m, H) => `viewBox="0 ${-h} 340 ${+H + h}"`);
  change("ESP06c/0", "Tourner", a => (a.vue ? { ...a, vue: z => air(a.vue(z), 16) } : null));
  change("TRA04e/0", "Le calque", a => (a.vue ? { ...a, vue: z => air(a.vue(z), 24) } : null));
  // dans un tableau, un nombre reste avec son unité, un signe avec son nombre
  const uni = t => String(t).replace(/(<t[dh][^>]*>)([^<]*)/g, (m, b, x) => b + x.replace(/ (?=[\d€▢°]|(?:kg|cm|m|km|g|L|min|h)(?:[²³]|\b)|[+−×÷;] )/g, "\u00a0").replace(/([+−×÷]) /g, "$1\u00a0"));
  [["DEC08c/0", "Des repères"], ["REL02a/0", "Deux groupes"], ["REL02a/1", "Deux groupes"], ["REL02c/0", "Gains et dettes"], ["LIT02a/0", "Le vocabulaire"], ["FON02d/0", "Au marché"], ["PRB07b/2", "Penser à l’extrême"]].forEach(([c, n]) => change(c, n, a => ({ ...a, ...(a.d ? { d: uni(a.d) } : {}), ...(a.vues ? { vues: a.vues.map(v => [uni(v[0]), v[1]]) } : {}) })));
  // « cos BAG = … ? » reste sur une seule ligne
  S.aide("GEO19a/0", q => { q.enonce = String(q.enonce).replace(/(écrire )([^]+?)\s*$/, '$1<span class="nob">$2</span>'); return null; });
})(typeof globalThis !== "undefined" ? globalThis : this);
