// Le calcul guidé devient une rédaction : chaque ligne a sa phrase, qui dit ce que je fais et pourquoi.
// Une seule table pour tous les types : corriger une phrase ici la corrige partout (élève, projection, PDF).
(function (root) {
  "use strict";
  const A = root.AUTO, S = root.SCENES, nu = t => A.nu(String(t)), X = '<i class="x">𝑥</i>';
  const nom = a => nu(a.nom).replace(/\s+/g, " ");
  // l'opération écrite dans la ligne dit laquelle se fait d'abord
  const priorite = h => /\(.*[+−].*\)/.test(nu(h).split(" = ")[0].replace(/\(−[\d,]+\)/g, "")) ? "Je calcule d’abord ce qui est entre parenthèses." : /²/.test(h) ? "Je calcule d’abord le carré : le nombre fois lui-même." : /×|÷/.test(h) ? "La multiplication et la division passent avant l’addition et la soustraction." : "J’ajoute ou j’enlève, de gauche à droite.";
  const LONG = "Je calcule d’abord la multiplication.", SOMME = "Je réunis les résultats.";
  // clé : [phrases des lignes, dernière phrase] ; une phrase peut être une fonction (ligne, rang, question)
  const T = {
    "PRO01d/0": [["Le grand nombre, c’est plusieurs fois le petit : je multiplie."], "« De plus », c’est l’écart entre les deux. Combien ?"],
    "PRO01d/1": [["Le grand nombre, c’est plusieurs fois le petit : je multiplie."], "« En tout » : je réunis les deux nombres."],
    "PRO12a/0": [["J’enlève l’écart : les deux parts deviennent égales.", "Je partage ce qui reste en deux parts égales."], (q, a) => a.lignes.length > 1 ? "La grande part a l’écart en plus." : "Je partage ce qui reste en deux parts égales."],
    "PRO12a/1": [["J’enlève les deux écarts : il reste trois parts égales."], "Je partage en trois. Combien vaut une part ?"],
    "PRO12b/0": [["Je compare les deux achats : d’où vient la différence de prix ?"], "Cette différence paie les objets en plus. Combien vaut un seul ?"],
    "GRA08b/0": [["Je pars du tour complet. J’enlève les côtés connus."], "Il reste deux côtés égaux. Combien mesure un seul ?"],
    "GRA11a/1": [["Les deux longueurs doivent avoir la même unité."], "Aire du rectangle : longueur fois largeur."],
    "GRA11c/0": [["L’aire du grand rectangle, puis celle du morceau en moins."], "J’enlève le morceau. Quelle aire reste-t-il ?"],
    "GRA09b/0": [["Longueur du cercle : π × diamètre. Je lis le diamètre."], "Le rayon est la moitié du diamètre."],
    "LIT01a/1": [["Le motif grandit toujours du même nombre. Je multiplie par le nombre d’étapes."], "J’ajoute ce qui ne change pas."],
    "LIT01b/0": [["J’enlève ce qui ne change pas."], "Il reste ce qui grandit à chaque étape. Combien d’étapes ?"],
    "PRO03a/0": [["Comment passe-t-on d’une colonne à l’autre ?"], "Je fais la même opération sur l’autre ligne."],
    "PRO03b/0": [["Je cherche d’abord la valeur pour 1."], "Je multiplie la valeur pour 1."],
    "PRO03c/0": [[h => /pour \d+ pers/i.test(nu(h)) ? "Je cherche d’abord pour un petit nombre de personnes." : "Combien de fois plus de personnes ?"], "Je multiplie la quantité par le même nombre."],
    "PRO03c/1": [[h => /pour 1/i.test(nu(h)) ? "Je cherche d’abord la valeur pour 1." : "Comment passe-t-on d’une ligne à l’autre ?"], "Je me sers de ce résultat avec l’autre nombre."],
    "PRO07a/1": [["J’ajoute les pourcentages connus."], "Le tout fait 100 %. Combien reste-t-il ?"],
    "GEO07b/0": [["J’ajoute les angles connus."], "Un angle plat mesure 180°. Combien reste-t-il ?"],
    "GEO06b/0": [["Les deux angles côte à côte forment un angle plat : 180°."], "Je connais deux angles du triangle. Leur somme avec le troisième fait 180°."],
    "GEO06c/0": [["Triangle isocèle : les deux angles à la base sont égaux."], "La somme des trois angles fait 180°. Combien reste-t-il ?"],
    "GEO06c/1": [["La somme des trois angles fait 180°. J’enlève l’angle connu."], "Triangle isocèle : les deux angles qui restent sont égaux."],
    "ESP04c/0": [["Combien de cubes dans le pavé complet ? Longueur × largeur × hauteur."], "J’enlève les cubes déjà posés."],
    "FRA14b/0": [["Combien de parts reste-t-il ?", "Ces parts valent ensemble le nombre donné. Combien vaut une seule part ?"], "Je multiplie par le nombre de parts du tout."],
    "LIT20a/1": [[(h, k) => { const t = nu(h); return k ? (/\+/.test(t) ? "J’ajoute l’autre achat." : "Je calcule le deuxième groupe.") : /×/.test(t) ? "Plusieurs groupes égaux : je multiplie." : /−/.test(t) ? "Combien reste-t-il ?" : "Combien ensemble ?"; }], (q, a) => { const t = nu(a.dernier); return /÷/.test(t) ? "Je partage ce qui reste en parts égales." : /\+/.test(t) ? "Je réunis les deux groupes." : /×/.test(t) ? "Plusieurs groupes égaux : je multiplie." : "On rend la différence."; }],
    "FON02a/0": [[priorite], "Je recopie la suite, puis je termine."],
    "FON02b/0": [[(h, k, q) => { const e = nu(q.enonce).split("Cette")[0], t = nu(h); return /\(/.test(e) && /[+−]/.test(t) && !k ? "Je calcule d’abord ce qui est entre parenthèses." : k && /\+/.test(t) ? "J’ajoute, de gauche à droite." : k ? "Je calcule l’autre produit." : !/[+−]/.test(e) ? "Je multiplie les deux premiers nombres." : priorite(h); }], "Je termine le calcul."],
    "STA10b/0": [["Le tour complet mesure 360°. Combien pour un seul élève ?"], "Je multiplie par le nombre d’élèves."],
    "PRB02c/0": [["Je partage le total en parts égales. Combien vaut une part ?"], "Je prends le nombre de parts demandé."],
    "GRA12a/0": [["Je calcule le rectangle qui entoure le triangle : base × hauteur."], "Le triangle est la moitié du rectangle."],
    "ALG00a/0": [[priorite], "Je recopie ce qui n’a pas changé, puis je termine."],
    "ALG02a/0": [[(h, k) => k ? "J’ajoute ce qui est fait avant, une seule fois." : "Ce qui se répète : je multiplie par le nombre de tours."], "J’ajoute ce qui est fait après, une seule fois."],
    "STA02a/0": [["J’ajoute les effectifs connus."], "Le total est écrit. Combien manque-t-il ?"],
    "STA02a/1": [["J’ajoute les effectifs connus."], "Le total est écrit. Combien manque-t-il ?"],
    "STA03a/1": [["Un pourcentage, c’est pour 100. Par combien multiplier le total pour avoir 100 ?"], "Je multiplie aussi l’effectif par ce nombre."],
    "STA03a/2": [["Je cherche d’abord l’effectif total.", "Par combien multiplier le total pour avoir 100 ?"], "Je multiplie aussi l’effectif par ce nombre."],
    "STA03c/0": [["10 %, c’est un dixième : je divise par 10."], "Combien de fois 10 % ?"],
    "STA04a/0": [["J’ajoute toutes les valeurs."], (q, a) => `Il y a ${nu(a.lignes[0].h).split(" = ")[0].split(" + ").length} valeurs. Je partage la somme en parts égales.`],
    "STA04a/1": [["J’ajoute toutes les valeurs, même les négatives et les 0."], (q, a) => `Il y a ${nu(a.lignes[0].h).split(" = ")[0].replace(/\(−|\)|^−/g, "").split(" + ").length} valeurs. Je partage la somme en parts égales.`],
    "STA04b/0": [["Je retrouve la somme : moyenne × nombre de valeurs."], "J’enlève les valeurs connues."],
    "GRA13a/0": [["Le rayon est la moitié du diamètre."], "Aire du disque : π × rayon × rayon."],
    "GRA14a/0": [["Combien de cubes dans une couche ? Longueur × largeur."], "Je multiplie par le nombre de couches."],
    "GRA14b/0": [["La base est un triangle : la moitié du rectangle."], "Volume : aire de la base × hauteur."],
    "ARI03b/0": [["Je multiplie les facteurs déjà connus."], "Quel facteur manque-t-il ? Je divise."],
    "LIT19b/0": [[`J’enlève le nombre ajouté.`], `Il reste plusieurs fois le même nombre. Combien vaut-il ?`],
    "PRO10a/1": [["La distance sur la carte est en centimètres : je convertis."], "Combien de fois plus grand en vrai ? Je divise."],
    "PRO10b/0": [["Que représente 1 cm sur la carte ?"], "Je multiplie par le nombre de centimètres."],
    "PRO10b/1": [["Je cherche ce que représente 1 cm sur la carte."], "Combien de fois cette longueur dans la distance réelle ?"],
    "FON03a/0": [["Je fais une étape à la fois. Le résultat sert à l’étape suivante."], "Dernière étape."],
    "FON03c/0": [["Je pars de la fin et je fais l’opération contraire."], "Je remonte encore d’une étape."],
    "STA05a/0": [[(h, k) => /\+/.test(nu(h)) ? "J’ajoute ces résultats." : k ? "La même chose pour la valeur suivante." : "Je multiplie chaque valeur par son effectif."], "Je divise par l’effectif total."],
    "STA05b/0": [[(h, k) => /\+/.test(nu(h)) ? "J’ajoute les deux sommes." : k ? "La même chose pour le deuxième groupe." : "La somme du premier groupe : effectif × moyenne."], "Je divise par le nombre total de personnes."],
    "STA05b/1": [["Je retrouve la somme des anciennes notes.", "J’ajoute la nouvelle note."], "Il y a une note de plus. Je divise."],
    "STA06a/1": [["Je range les valeurs dans l’ordre. Lesquelles sont au centre ?", "La médiane est au milieu des deux : je les ajoute."], "Je prends la moitié."],
    "STA06b/0": [["Je compte les valeurs.", "Autant de valeurs avant qu’après : quelle place ?"], "Quelle valeur est à cette place, dans l’ordre ?"],
    "STA06c/0": [["J’enlève la valeur du milieu."], "Il en reste autant de chaque côté."],
    "GRA16c/0": [["Je cherche la distance en mètres pour une heure."], "Dans une heure, il y a <span class=\"nob\">3 600 secondes</span>. Je divise."],
    "GRA15a/0": [[(h, k, q) => k || /une aire/.test(nu(q.enonce)) ? "Aire de la base × hauteur : c’est le volume du prisme ou du cylindre." : "Je calcule d’abord l’aire de la base, sans écrire π."], "Un cône ou une pyramide, c’est le tiers : je divise par 3."],
    "GRA17a/1": [[(h, k, q) => k ? "Une deuxième fois." : /volume/.test(nu(q.enonce)) ? "Volume : trois dimensions. Je multiplie trois fois par ce nombre." : "Aire : deux dimensions. Je multiplie deux fois par ce nombre."], q => /volume/.test(nu(q.enonce)) ? "La troisième fois." : "La deuxième fois."],
    "GRA17b/0": [["Combien de fois plus grand ? Je divise."], q => /volume/.test(nu(q.enonce)) ? "Un volume : le même nombre, trois fois." : "Une aire : le même nombre, deux fois."],
    "GEO12b/0": [["Je calcule chaque carré : le nombre fois lui-même."], "Je termine avec ces deux résultats."],
    "GEO13c/0": [["Je calcule le premier carré.", "Je calcule le deuxième carré."], (q, a) => /\+/.test(nu(a.dernier)) ? "Je cherche l’hypoténuse : j’ajoute les deux carrés." : "Je cherche un petit côté : j’enlève au carré de l’hypoténuse."],
    "GEO13d/0": [["Je calcule les deux carrés : le nombre fois lui-même.", h => /\+/.test(nu(h)) ? "Je cherche l’hypoténuse : j’ajoute les deux carrés." : "Je cherche un petit côté : j’enlève au carré de l’hypoténuse."], "Je prends la racine carrée : quel nombre, fois lui-même, donne ce résultat ?"],
    "GEO17h/2": [["Cosinus : côté adjacent ÷ hypoténuse."], "Je cherche ce cosinus dans le tableau. Quel angle est en face ?"],
    "GEO16a/0": [["Je compare deux côtés qui se correspondent. Par combien multiplie-t-on ?"], (q, a) => /÷/.test(nu(a.dernier)) ? "Du grand au petit triangle, je divise par ce nombre." : "Les autres côtés suivent le même nombre."],
    "GEO16a/1": [["Le grand côté est formé de deux morceaux : je les ajoute.", "Je compare le petit et le grand côté. Par combien multiplie-t-on ?"], "Les autres côtés suivent le même nombre."],
    "ALG01c/0": [[() => "Je pars du résultat et je fais l’opération contraire."], "Encore une opération contraire."],
    "GRA13c/0": [[h => /²/.test(h) ? "Je calcule le carré de chaque rayon." : "Je calcule d’abord le disque entier."], "J’enlève l’aire du petit disque. Le résultat s’écrit avec π."],
    "GEO10a/1": [["J’ajoute les trois côtés du grand triangle."], "Chaque côté du petit triangle est deux fois plus petit."],
    "FON04b/0": [[() => `Je remplace ${X} par le nombre, puis je calcule d’abord le produit ou le carré.`], "Je recopie la suite, puis je termine."],
    "FON04c/0": [[() => `J’enlève d’abord le nombre qui n’est pas avec ${X}.`], () => `Je divise par le nombre qui multiplie ${X}.`],
    "STA07a/1": [["Étendue : plus grande valeur moins plus petite. Enlever un négatif, c’est ajouter son opposé."], "J’ajoute."],
    "GRA15b/0": [[h => { const t = nu(h); return /rayon/.test(t) ? "Le rayon est la moitié du diamètre." : /quatre/.test(t) ? "Quatre tiers : quatre fois plus." : /tiers/.test(t) ? "Je prends un tiers." : "Rayon³ : rayon × rayon × rayon."; }], (q, a) => /quatre/.test(nu(a.lignes[a.lignes.length - 1].h)) ? "Une demi-boule : je prends la moitié." : "Quatre tiers : quatre fois plus."],
    "GRA15c/1": [[h => { const t = nu(h); return /rayon/.test(t) ? "Le rayon est la moitié du diamètre." : /× 4/.test(t) ? "Je multiplie par 4." : "Je multiplie le rayon trois fois."; }], "Je divise par 3."],
    "GRA18a/0": [["Volume du cylindre : aire de la base × hauteur, sans écrire π.", "Le cône : le tiers d’un cylindre."], "Je réunis les deux solides."],
    "GRA18a/1": [["Volume du pavé : longueur × largeur × hauteur.", "La pyramide : le tiers d’un pavé."], "Je réunis les deux solides."],
    "GRA18a/2": [["Volume du pavé plein.", "Volume du trou."], "J’enlève le trou."],
    "GEO16b/0": [["Je compare deux côtés qui se correspondent. Par combien multiplie-t-on ?"], "Les autres côtés suivent le même nombre."],
    "GEO18b/0": [["Je compare deux côtés qui se correspondent. Par combien multiplie-t-on ?"], "Les autres côtés suivent le même nombre."],
    "ESP07c/0": [["Dans le triangle rectangle : le carré de l’hypoténuse.", "Le carré du côté connu.", "J’enlève : il reste le carré du côté cherché."], "Quel nombre, fois lui-même, donne ce résultat ?"],
    "STA08b/0": [["Je cherche la place du quartile : nombre de valeurs × 0,25 ou 0,75.", "Ce n’est pas un entier : je prends l’entier juste au-dessus."], "Quelle valeur est à cette place, dans l’ordre ?"],
    "STA08b/1": [["Je cherche la place du quartile."], "Avec les effectifs cumulés, quelle note est à cette place ?"],
    "GRA09a/1": [["Le diamètre, c’est deux fois le rayon."], "Longueur du cercle : π × diamètre. Je prends 3 pour π."],
    "GRA12c/0": [["Le rectangle a deux fois l’aire du triangle."], "Rectangle : base × hauteur. Je divise par la base."],
    "FRA03a/0": [["Je partage les cases bleues en parts égales. Combien de cases dans une part ?"], "Combien de cases hachurées ? Pense ensuite à toute la bande."],
    "LIT12b/0": [[() => `Je remplace ${X} par le nombre. Le produit se calcule en premier.`], "Je recopie la suite, puis je termine."],
    "GRA16b/0": [["Je cherche d’abord pour 1."], "Je multiplie la valeur pour 1."],
    "GRA14c/0": [["Je calcule l’aire de la base : une couche de cubes."], "Combien de couches dans le volume ? Je divise."],
    "TRA05e/0": [["Un tour complet fait 360°. Je le partage en pas égaux."], "Combien de pas entre les deux points ? Je multiplie."],
    "ALG04c/0": [["Je calcule les pas de chaque dessin.", "La même chose pour l’autre dessin."], "Je réunis les deux dessins."],
    "PRB06b/0": [["J’ajoute les deux probabilités."], "Ce qui est dans les deux a été compté deux fois : je l’enlève une fois."]
  };
  T["STA05a/1"] = [[(h, k) => /\+/.test(nu(h)) ? "J’ajoute ces résultats." : k ? "La même chose pour la note suivante." : "Je multiplie chaque note par son coefficient."], "Je divise par la somme des coefficients."]; T["STA06b/1"] = T["STA06b/0"];
  root.REDIGE = T;
  // Thalès : la comparaison des deux côtés devient une vraie ligne à remplir
  S.aide("GEO16a/1", q => { const m = nu(q.correction).match(/= ([\d,]+) \+ [\d,]+ = ([\d,]+)\. De \S+ à \S+, on multiplie par ([\d,]+) : ([\d,]+) ×/); if (m) q.aides.filter(a => nom(a) === "Calcul guidé" && a.lignes.length === 1).forEach(a => { a.lignes = [...a.lignes, { h: `${m[1]} × \uE000 = ${m[2]}`, v: [+m[3].replace(",", ".")] }]; a.dernier = `${m[4]} × ${m[3]} = <b>?</b>`; }); return null; });
  S.aide("GEO13d/0", q => { const m = nu(q.correction).match(/^([\d,]+)² ([+−]) ([\d,]+)² = ([\d,\s]+) [+−] ([\d,\s]+) = ([\d,\s]*\d)/), v = t => +t.replace(/\s/g, "").replace(",", "."); if (m) q.aides.filter(a => nom(a) === "Calcul guidé" && a.lignes.length === 1).forEach(a => { a.lignes = [{ h: `${m[1]}² ${m[2]} ${m[3]}² = \uE000 ${m[2]} \uE000`, v: [v(m[4]), v(m[5])] }, { h: `${m[4]} ${m[2]} ${m[5]} = \uE000`, v: [v(m[6])] }]; }); return null; });
  T["LIT12a/0"] = T["LIT12b/0"]; delete T["LIT12b/0"];
  Object.entries(T).forEach(([cle, [L, fin]]) => S.aide(cle, q => {
    q.aides = q.aides.map(a => { if (nom(a) !== "Calcul guidé" || a.geste !== "etapes" || a.lignes.some(l => l.t)) return a;
      const lignes = a.lignes.map((l, k) => { const t = L[Math.min(k, L.length - 1)]; return { ...l, t: typeof t === "function" ? t(l.h, k, q) : t }; });
      return { ...a, lignes, t: lignes[0].t, fin: a.fin || (typeof fin === "function" ? fin(q, a) : fin), redige: lignes.length > 1 || / = /.test(nu(a.dernier || "")) ? 1 : a.redige }; });
    return null; }));
  // jamais de « : » ou de « ? » seul au début d'une ligne : espaces insécables dans toutes les phrases des étapes
  const ins = t => typeof t === "string" ? t.replace(/ ([:;?!»%€])/g, "\u00a0$1").replace(/« /g, "«\u00a0") : t;
  A.ETOILES.forEach(e => S.aide(e.id, q => { q.aides.forEach(a => { if (a.geste !== "etapes") return; a.t = ins(a.t); a.fin = ins(a.fin); a.lignes = a.lignes.map(l => ({ ...l, t: ins(l.t), indice: ins(l.indice) })); }); return null; }));
})(typeof window === "undefined" ? globalThis : window);
