// Mon boulier — la page d'un élève dans Ma classe (25/12/2026), sans écran.
//
// Lit le parcours enregistré et dit : quoi reprendre et comment, quelles
// évaluations sont prêtes, ce qui progresse, où en est l'élève niveau par
// niveau, quels nombres sont réussis ou ratés, et ses dernières séances. La
// page (index.php) ne fait que le dessiner.
//
// Deux choses ne se mélangent pas : l'ENTRAÎNEMENT (réussie : juste du premier
// coup, sans l'aide) dit ce qui bloque ; l'ÉVALUATION seule dit qu'une
// compétence est acquise. Rien n'est affirmé avec trop peu de réponses.
//
// Employé avec les copies des moteurs de l'appli, chargées avant lui :
// mon_boulier_core.js (M), mon_boulier_evaluations.js (E) et
// mon_boulier_parcours.js (P). Testé par tests/mon-boulier-bilan.test.mjs.
(function initMonBoulierBilan(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory;
  else root.MonBoulierBilan = factory(root.MonBoulier, root.MonBoulierEvaluations, root.MonBoulierParcours);
})(typeof globalThis !== "undefined" ? globalThis : this, (M, E, P) => {
  "use strict";

  const { CONSTRUIRE, LIRE, ECRIRE, FLASH, VOISIN, COMPARER, CACHEES, CONTINUER, SUITE, RANG, PROBLEMES, TRACER, COMPTER, DOUBLES,
    DIZAINES, SIGNES, RANGER, DROITE, AJOUTER, ENLEVER, MOITIES, TABLES, PARITE, MANUSCRIT, MONTRER, COLONNES, RETRAIT, DECOMPOSER, COUVERTS } = M;

  const REGLES = Object.freeze({
    regardees: 10, minimum: 5, // les 10 dernières réponses d'une façon de jouer ; aucune affirmation avant 5
    progres: 3, progresMini: 7, // de 4 à 7 sur 10 ou plus : en progrès
    nombreVues: 6, nombreMinimum: 3, // un nombre se juge sur ses 6 dernières réponses, à partir de 3
    reprendre: 3, prets: 4, seances: 5,
  });
  const CLASSES = ["GS", "CP", "CE1"];
  const MENUS = { compte: "Je compte", ecrit: "Je lis et j’écris", compare: "Je compare", cherche: "Je cherche", calcule: "Je calcule" };
  const NOMBRES_VUS = [CONSTRUIRE, LIRE, ECRIRE, FLASH, MANUSCRIT]; // là où l'on construit, lit ou écrit un nombre

  // ---- Les noms ----

  const LUS = { oreille: "à l’écoute", chiffres: "en chiffres", lettres: "en lettres", billes: "avec le boulier", claps: "les claquements" };
  const FACONS = {
    [CONSTRUIRE]: LUS, [LIRE]: LUS, [ECRIRE]: LUS, [MANUSCRIT]: LUS,
    [VOISIN]: { apres: "juste après", avant: "juste avant" },
    [COMPARER]: { plus: "le plus", moins: "le moins", autant: "autant" },
    [CONTINUER]: { cinq: "à partir de 5", dix: "à partir de 10", dizaines: "à partir des dizaines" },
    [SUITE]: { suite: "à l’endroit", rebours: "à l’envers", deux: "de deux en deux", dizaines: "de dix en dix" },
    [RANG]: { gauche: "toucher le bon", droite: "dans l’autre sens", place: "dire la place", bille: "les vingt billes" },
    [PROBLEMES]: { ajoute: "on ajoute", enleve: "on enlève", partage: "on partage", cherche: "qu’est-ce qui a changé", ecart: "combien de plus", fois: "plusieurs fois", deplus: "de plus, de moins", piste: "avance, recule", tout: "tout mélangé", etapes: "en deux étapes" },
    [DIZAINES]: { nombre: "trouver le nombre", dedans: "combien dedans" },
    [RANGER]: { croissant: "du plus petit au plus grand", decroissant: "du plus grand au plus petit" },
    [MONTRER]: { de: "les dés", doigts: "les doigts" },
    [COLONNES]: { posee: "déjà posée", aposer: "à poser", trois: "trois nombres" },
    [DECOMPOSER]: { facons: "toutes les façons", rond: "le rond partagé", trois: "sur trois rangées" },
    [COUVERTS]: { assiettes: "une cuillère par assiette", chiffres: "le nombre écrit", manque: "ce qui manque" },
    [RETRAIT]: { posee: "déjà posée", aposer: "à poser" },
    [DROITE]: { lire: "lire", placer: "placer", entre: "entre deux dizaines" },
  };
  const CALCULS = { petits: "jusqu’à 10", cinq: "avec 5", dix: "avec 10", passage: "je passe la dizaine", presque: "presque doubles", neuf: "avec 8 ou 9", dixneuf: "avec 9, 19 ou 29",
    trou: "le nombre caché", unites: "des unités", dizaines: "des dizaines", suivante: "jusqu’à la dizaine", deux: "deux grands nombres", tout: "tout mélangé", melange: "tout mélangé", toutes: "toutes les tables" };
  // Les évaluations d'une activité, et celle d'une façon de jouer : longues à établir, les mêmes pour toute la classe.
  function retenir(calculer) {
    const connus = new Map();
    return (...x) => { const cle = x.join("|"); if (!connus.has(cle)) connus.set(cle, calculer(...x)); return connus.get(cle); };
  }
  const evaluationsDe = retenir((c, p, a) => E.pour(c, p, a));
  const evaluationDe = retenir((c, p, a, m) => E.evaluationDe(c, p, a, m)?.id ?? "");
  const base = (m) => m.replace(/-(tete|cache)$/, "");
  function nomDeFacon(a, m) {
    const b = base(m);
    if (a === FLASH) return `en ${b.slice(6).replace(".", ",")} s`;
    if (b.startsWith("table-")) return `table de ${b.slice(6)}`;
    return ([AJOUTER, ENLEVER, TABLES].includes(a) ? CALCULS[b] : FACONS[a]?.[b]) || "";
  }
  const joindre = (...morceaux) => morceaux.filter(Boolean).join(", ");
  const nomDuJeu = (a, m) => joindre(P.ACTIVITES[a], nomDeFacon(a, m), m.endsWith("-tete") ? "sans le boulier" : m.endsWith("-cache") ? "rangée cachée" : "");
  const NOMS_EVALUATION = { ligne: "lire et placer", tables: "toutes les tables", flash: "" };
  function nomDeLEvaluation(e) {
    return joindre(P.ACTIVITES[e.activite], NOMS_EVALUATION[e.id] ?? (e.portes.length === 1 ? nomDeFacon(e.activite, e.portes[0]) : ""));
  }
  const jusqua = (p) => `jusqu’à ${p}`;

  // ---- Une erreur, dite telle qu'elle est arrivée ----
  // { a, m, p, n: attendu, r: répondu, o: le calcul écrit, k: le nombre tiré, x: les nombres de la question }

  const espacer = (o) => o.replace(/([+−×÷=])/g, " $1 ").trim();
  const enListe = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} et ${l.at(-1)}` : String(l[0]));
  // Un problème en deux étapes garde ses trois nombres et sa réponse : ses gestes s'en déduisent.
  const premier = ([a, b], geste) => (geste === "+" ? a + b : a - b);
  function enDeux(x, n) {
    const g = M.gestesEnDeux(x, n);
    return g ? `${x[0]}${g[0]}${x[1]}${g[1]}${x[2]}`.replace(/-/g, "−") : "";
  }
  // S'être arrêté après le premier geste.
  function enChemin({ x, n, r }) {
    const g = x && M.gestesEnDeux(x, n);
    return Boolean(g) && premier(x, g[0]) === r;
  }
  // Bon résultat, mais des nombres mal recopiés ou mal placés, ou une retenue fausse (jugerPose de core.js).
  const malPosee = (e) => [COLONNES, RETRAIT].includes(e.a) && e.r === e.n;
  function question({ a, m, p, n, o, k, x }) {
    const b = base(m);
    if (a === SIGNES) return x ? enListe(x) : "";
    if (a === PARITE) return k ? String(k) : "";
    if (a === COMPARER && b === "autant") return `autant que ${n} canard${n > 1 ? "s" : ""}`;
    if (a === COMPARER) return `${b === "plus" ? "le plus grand" : "le plus petit"}${x ? ` de ${enListe(x)}` : ""}`;
    if (a === RANGER) return x ? `ranger ${enListe(x)}` : "";
    if (a === VOISIN) return b === "apres" ? `juste après ${n - 1}` : `juste avant ${n + 1}`;
    if (a === SUITE) return b === "rebours" ? `après ${n + 1}, à l’envers` : b === "deux" ? `après ${n - 2}, de deux en deux` : b === "dizaines" ? `après ${n - 10}, de dix en dix` : `après ${n - 1}`;
    if (a === CACHEES) return `compléter ${p - n} jusqu’à ${p}`;
    if (a === DIZAINES && b === "dedans") return !k ? "" : Math.floor(k / 10) === k % 10 ? `combien dans ${k}` : `les ${n === Math.floor(k / 10) ? "dizaines" : "unités"} de ${k}`;
    if (a === DROITE && b === "entre") return k ? `la dizaine avant ${k}` : "";
    if (a === MOITIES) return o ? `la moitié de ${parseInt(o, 10)}` : `la moitié de ${2 * n}`;
    if (a === DECOMPOSER && b !== "rond") return `faire ${n} sur ${b === "trois" ? "trois" : "deux"} rangées`;
    if (a === COUVERTS && b === "assiettes") return `${n} assiette${n > 1 ? "s" : ""}`;
    if (a === COUVERTS && b === "chiffres") return `${n} cuillère${n > 1 ? "s" : ""} à rapporter`;
    if (a === PROBLEMES) return b === "etapes" && x ? espacer(enDeux(x, n)) : "";
    return o ? espacer(o) : String(n);
  }
  const valeur = (a, x) => (a === SIGNES ? ["<", "=", ">"][x] : a === PARITE ? ["pair", "impair"][x] : a === RANG ? (x === 1 ? "1er" : `${x}e`) : x);
  function reponse({ a, n, r, pas }, seule) {
    if (malPosee({ a, n, r })) return pas ? "opération mal posée" : "bon résultat, mais opération mal posée";
    // À l'entraînement, une opération posée se corrige colonne par colonne : on garde le nombre où l'erreur mène.
    if (pas && a === RETRAIT && r === 0) return "se trompe dans le calcul"; // un vrai zéro, ou un calcul qui mènerait en dessous
    if (pas && [COLONNES, RETRAIT].includes(a)) return `arrive à ${r}`;
    if (a === RANGER) return `a pris ${r} au lieu de ${n}`;
    return seule || a === RANG ? `a répondu ${valeur(a, r)} au lieu de ${valeur(a, n)}` : `a répondu ${valeur(a, r)}`;
  }
  const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);
  const ecrireErreur = (e) => {
    if (e.a === PROBLEMES && !question(e)) return `${nomDeFacon(e.a, e.m)} : ${reponse(e, true)}`;
    if (e.a === DECOMPOSER && e.m !== "rond") return `${question(e)}, a mis ${e.r} bille${e.r > 1 ? "s" : ""}`;
    if (e.a === COUVERTS) return `${question(e)}, a pris ${e.r} cuillère${e.r > 1 ? "s" : ""}`;
    if (e.a === COMPARER && e.m === "autant") return `${question(e)}, a choisi ${e.r}`;
    if (e.a === COMPARER && !e.x) return `${question(e)} : ${reponse(e, true)}`; // l'entraînement ne garde pas les deux nombres
    const quoi = e.a === RANG ? "" : question(e);
    return quoi ? `${quoi}, ${reponse(e)}` : reponse(e, true);
  };
  const erreursDuJournal = (lignes) => lignes.filter((l) => l.e.length).map((l) => ({ ...l, r: l.e[0], pas: true }));
  // Une question abîmée ne doit pas cacher le reste de la page.
  const ecrite = (x, q) => { try { return E.ecrite(x, q); } catch { return ""; } };
  const erreursDe = (x) => x.q.filter((q) => q.r !== null).map((q) => ({ ...q, a: E.activiteDe(x), p: x.p, o: ecrite(x, q) }));

  // Une seule phrase : deux nombres pris l'un pour l'autre, sinon l'erreur qui revient, sinon la dernière. Et l'erreur dont elle parle.
  function preciser(erreurs) {
    const inverse = erreurs.find((e) => NOMBRES_VUS.includes(e.a) && erreurs.some((f) => f.n === e.r && f.r === e.n));
    if (inverse) return { texte: `Confond ${Math.min(inverse.n, inverse.r)} et ${Math.max(inverse.n, inverse.r)}.`, dite: inverse.n < inverse.r ? inverse : { ...inverse, n: inverse.r, k: inverse.r } };
    const fois = new Map();
    erreurs.forEach((e) => { const t = ecrireErreur(e); fois.set(t, (fois.get(t) || 0) + 1); });
    const [texte, combien] = [...fois].reverse().sort((x, y) => y[1] - x[1])[0] || [];
    if (!texte) return { texte: "", dite: null };
    const quoi = !texte.includes(" : ") && /^(\d|compléter|ranger|l[ae]s? )/.test(texte) ? `Pour ${texte}` : majuscule(texte);
    return { texte: `${quoi}${combien > 1 ? `, ${combien} fois` : ""}.`, dite: erreurs.find((e) => ecrireErreur(e) === texte) };
  }

  // ---- Quoi faire ensemble ----

  function conseiller(a, m, palier, dite) {
    if (dite && malPosee({ ...dite, a })) {
      const suite = a === RETRAIT ? "la dizaine cassée" : "la retenue";
      return base(m) === "aposer" ? `Reposer l’opération ensemble : les mêmes nombres, les unités sous les unités, puis ${suite}.` : `Refaire l’opération ensemble et regarder ${suite}.`;
    }
    // Un petit nombre raté dans un grand palier : le conseil du petit nombre.
    const p = [CONSTRUIRE, LIRE, ECRIRE, FLASH].includes(a) && dite && dite.n <= 20 ? Math.min(palier, dite.n <= 10 ? 10 : 20) : palier;
    const b = base(m);
    if (b === "claps") return "Frapper lentement, compter ensemble à voix haute, puis dire combien.";
    const n = dite && dite.n > 10 && dite.n < 20 ? dite.n : 0;
    const petit = p <= 5 || Boolean(dite && dite.n <= 5); // pas encore de groupe de cinq à voir
    switch (a) {
      case CONSTRUIRE:
        if (petit) return "Pousser les billes une par une en comptant, puis redire le nombre.";
        if (p <= 10) return "Pousser 5 billes d’un coup, puis compléter.";
        if (p === 20 || n) return n ? `Dire « ${M.enLettres(n, "fr")}, dix et ${M.enLettres(n - 10, "fr")} » en poussant les billes.` : "Pousser la rangée de 10 d’un coup, puis compléter.";
        return "Pousser les dizaines d’abord, rangée par rangée, puis les unités.";
      case LIRE: case ECRIRE:
        return petit ? "Compter les billes ensemble, puis redire le nombre." : p <= 10 ? "Montrer d’abord les 5 billes rouges, puis ce qui dépasse." : p <= 20 ? "Nommer la rangée de 10, puis lire ce qui dépasse." : "Compter les rangées pleines, puis les billes qui restent.";
      case FLASH: return petit ? "Laisser plus de temps, puis compter ensemble pour vérifier." : `Laisser plus de temps et faire dire ${p <= 10 ? "le groupe de 5" : "la rangée de 10"}, puis le reste.`;
      case VOISIN: return `${b === "apres" ? "Ajouter" : "Enlever"} une seule bille, et dire le nouveau nombre.`;
      case COMPARER: return b === "autant" ? "Compter les canards en les pointant un par un, puis chercher ce nombre de billes." : "Mettre les deux nombres l’un sous l’autre avec les billes.";
      case CACHEES: return "Montrer les billes, en cacher une partie, et chercher ensemble ce qui manque.";
      case CONTINUER: return b === "cinq" ? "Dire « cinq » sans recompter, puis « six, sept »." : b === "dix" ? "Dire « dix » sans recompter, puis « onze, douze »." : "Dire la dizaine sans recompter, puis continuer.";
      case SUITE: return "Dire la suite ensemble à voix haute, en partant quelques nombres avant.";
      case RANG: return b === "bille" && !(dite && dite.n <= 10) ? "Montrer la dixième bille, puis avancer à partir d’elle." : "Pointer un par un en disant « premier, deuxième, troisième ».";
      case PROBLEMES:
        if (b === "etapes") return dite && enChemin(dite) ? "Dire combien il y en a après le premier geste, puis demander ce qui se passe ensuite." : "Jouer l’histoire en deux fois avec les billes, et dire le nombre après chaque geste.";
        return "Jouer l’histoire avec les billes avant de répondre.";
      case DOUBLES: return "Pousser deux fois le même nombre, puis tout regarder.";
      case DIZAINES: return "Montrer les rangées pleines pour les dizaines, le reste pour les unités.";
      case SIGNES: return p > 20 ? "Comparer d’abord les dizaines, puis les unités." : "Mettre les deux nombres sur le boulier avant de choisir le signe.";
      case RANGER: return "Chercher ensemble quel nombre vient en premier, puis le suivant.";
      case DROITE: return b === "entre" ? "Dire la dizaine juste avant, puis la dizaine juste après." : "Partir d’un nombre écrit sur la ligne et avancer de un en un.";
      case AJOUTER:
        if (b === "trou" || b === "suivante") return "Poser le premier nombre, puis compter les billes à pousser.";
        if (b === "passage") return p === 20 ? "Compléter la rangée de 10, puis ajouter le reste." : "Aller jusqu’à la dizaine, puis ajouter le reste.";
        return p > 20 ? "Ajouter les dizaines, puis les unités." : "Poser les deux nombres avec les billes, puis lire le total.";
      case ENLEVER:
        if (b === "passage") return p === 20 ? "Enlever jusqu’à 10, puis enlever le reste." : "Enlever jusqu’à la dizaine, puis enlever le reste.";
        return "Poser le grand nombre, puis retirer les billes.";
      case MOITIES: return "Partager les billes en deux parts égales.";
      case TABLES: return "Montrer les rangées sur le boulier, puis compter de rangée en rangée.";
      case PARITE: return p > 20 ? "Regarder seulement le chiffre des unités." : "Mettre les billes deux par deux.";
      case MONTRER: return petit || b === "de" ? "Dire le nombre d’un coup d’œil, puis vérifier en comptant." : "Montrer une main entière, dire « cinq », puis compter les autres doigts.";
      case COLONNES:
        const retenue = dite && (dite.o || "").split("+").reduce((t, x) => t + (Number(x) % 10), 0) >= 10;
        if (dite && retenue && dite.n > dite.r && (dite.n - dite.r) % 10 === 0) return "Montrer que 10 unités font 1 dizaine, et écrire la retenue tout de suite.";
        return retenue ? "Calculer les unités d’abord, écrire la retenue, puis les dizaines." : "Calculer les unités d’abord, puis les dizaines.";
      case RETRAIT: {
        const [grand, petitNombre] = (dite?.o || "").split("−").map(Number);
        if (!petitNombre) return "Refaire l’opération avec le boulier : les unités d’abord, puis les dizaines.";
        const casser = grand % 10 < petitNombre % 10;
        if (casser && dite.r === dite.n + 10) return "Montrer que la dizaine cassée n’est plus là : il en reste une de moins.";
        return casser ? "Casser une dizaine en 10 unités sur le boulier, puis enlever les unités." : "Enlever les unités d’abord, puis les dizaines, sans rien casser.";
      }
      case DECOMPOSER: return b === "rond" ? "Pousser toutes les billes, en cacher une partie, et chercher combien il en reste." : "Partir d’une façon trouvée, puis passer une seule bille d’une rangée à l’autre.";
      case COUVERTS: return b === "manque" ? "Compter à partir des cuillères déjà posées, jusqu’au nombre d’assiettes." : b === "chiffres" ? "Lire le nombre, le redire, puis compter les cuillères une par une." : "Compter les assiettes, redire le nombre à voix haute, puis aller chercher les cuillères.";
      case MANUSCRIT: return "Refaire le geste dans « Je trace », puis écrire le nombre avec les billes.";
      default: return "";
    }
  }

  // ---- « Le nombre du jour » : ce qui était acquis et ne l'est plus tout à fait ----

  // L'activité et la façon de jouer de chaque case (jour.js). Sans façon : la case en mélange deux.
  function jeuDuJour(genre, c, p) {
    const calcul = p === 10 ? "petits" : "passage";
    switch (genre) {
      case "construire": case "cadre": return [CONSTRUIRE, "chiffres"];
      case "lire": return [LIRE, "chiffres"];
      case "lettres": return [LIRE, "lettres"];
      case "flash": return [FLASH, M.portes(c, FLASH, p)[1]];
      case "claps": return [ECRIRE, "claps"];
      case "doigts": return [MONTRER, "doigts"];
      case "des": return [MONTRER, "de"];
      case "etapes": return [PROBLEMES, "etapes"];
      case "posee": return [COLONNES, "aposer"];
      case "retrait": return [RETRAIT, "aposer"];
      case "table": return [TABLES, "toutes"];
      case "autrement": return [DECOMPOSER, "facons"];
      case "partage": return [DECOMPOSER, "rond"];
      case "ecrire": return [MANUSCRIT, "oreille"];
      case "completer": return p === 59 ? [AJOUTER, "suivante"] : [CACHEES, "billes"];
      case "voisins": return [VOISIN, "apres"];
      case "double": return [DOUBLES, "billes"];
      case "moitie": return [MOITIES, M.portes(c, MOITIES, p)[0]];
      case "dizaines": return [DIZAINES, "dedans"];
      case "ligne": return [DROITE, "placer"];
      case "comparer": return c ? [SIGNES, "seul"] : [COMPARER, "plus"];
      case "suite": return [SUITE, "suite"];
      case "parite": return [PARITE, "seul"];
      case "probleme": return [PROBLEMES, "enleve"];
      case "plus": return [AJOUTER, calcul];
      case "moins": return [ENLEVER, calcul];
      case "dixautour": return [AJOUTER, "dizaines"];
      default: return null;
    }
  }
  // Les cases qui ne sont pas tout à fait une façon de jouer : leur nom, et le geste à refaire.
  const CASES_A_PART = {
    cadre: { nom: "Le cadre à dix cases", conseil: "Remplir les cases dans l’ordre, sans en sauter : une rangée pleine, c’est 5. Le même travail se fait avec les billes." },
    voisins: { nom: "Le voisin, juste avant et juste après", conseil: "Ajouter une seule bille pour le nombre d’après, en enlever une seule pour le nombre d’avant." },
    dixautour: { nom: "Dix de plus, dix de moins", conseil: "Ajouter une rangée entière, puis en enlever une : les unités ne changent pas." },
    ecrire: { conseil: "Refaire le geste dans « Je trace », puis écrire le nombre dicté." },
  };
  function revoirDuJour(brut) {
    return P.aRevoirDuJour(brut).map(({ c, p: niveau, genre, jour }) => {
      const p = ["autrement", "partage"].includes(genre) ? 10 : niveau; // « Je décompose » s'arrête à 10
      const jeu = M.CLASSES[c]?.paliers.includes(p) && jeuDuJour(genre, c, p);
      if (!jeu) return null;
      const [a, m] = jeu;
      const { nom = nomDuJeu(a, m), conseil = conseiller(a, m, p, null) } = CASES_A_PART[genre] || {};
      return { nom: joindre(nom, jusqua(p)), jour, conseil, lien: P.lienDe({ c, p, a, m }) };
    }).filter(Boolean);
  }

  // ---- La page ----

  const reussie = (l) => l.e.length === 0 && !l.h;
  const combien = (lignes) => lignes.filter(reussie).length;
  const cleNiveau = (x) => `${x.c}|${x.p}`;

  // Le nombre tiré, quand la ligne le garde : pour ouvrir l'exercice sur ce qui a été raté.
  function tireDe(l) {
    if ([CONSTRUIRE, LIRE, ECRIRE, FLASH, CONTINUER, MANUSCRIT].includes(l.a) || (l.a === COMPARER && l.m === "autant")) return l.n;
    if ([DECOMPOSER, COUVERTS].includes(l.a)) {
      const partie = /^(\d+)\+\?=(\d+)$/.exec(l.o || ""); // 5+?=8 : le tout, puis la partie déjà là
      return partie ? 1000 * Number(partie[2]) + Number(partie[1]) : l.n;
    }
    if ([DOUBLES, MOITIES].includes(l.a)) return parseInt(l.o, 10) || null; // 6+6, 12÷2 : le nombre tiré ouvre le calcul
    const calcul = /^(\d+)([+−×])(\d+)$/.exec(l.o || "");
    const trois = /^(\d+)\+(\d)\+(\d+)$/.exec(l.o || "");
    if (trois && l.a === COLONNES) return 1000 * Number(trois[1]) + 10 * Number(trois[3]) + Number(trois[2]);
    const trou = /^(\d+)([+×])\?=(\d+)$/.exec(l.o || "");
    if (trou) return 1000 * Number(trou[1]) + (trou[2] === "+" ? Number(trou[3]) - Number(trou[1]) : Number(trou[3]) / Number(trou[1]));
    return calcul && [AJOUTER, ENLEVER, COLONNES, RETRAIT, TABLES].includes(l.a) ? 1000 * Number(calcul[1]) + Number(calcul[3]) : null;
  }

  // L'erreur dont parle la phrase ouvre l'exercice : le conseil doit aller avec la première question.
  const enTete = (k, liste) => (liste.includes(k) ? [k, ...liste.filter((x) => x !== k)] : liste);

  // Une ligne du tableau : une évaluation et son entraînement, ou une activité sans évaluation (e : null).
  function rangee(e, a, lignes, passees) {
    const { c, p } = lignes[0] || passees[0];
    const derniere = passees.at(-1) || null;
    const gagnee = passees.filter(E.reussie).at(-1) || null;
    // Après une évaluation ratée, seul l'entraînement fait depuis rend prêt.
    const depuis = derniere ? lignes.filter((l) => l.t > derniere.t) : lignes;
    const prete = Boolean(e) && !gagnee && E.prete(depuis, e);

    let bloque = null;
    const parFacon = new Map();
    lignes.forEach((l) => { if (!parFacon.has(l.m)) parFacon.set(l.m, []); parFacon.get(l.m).push(l); });
    if (!gagnee && !prete) {
      const faibles = [...parFacon].map(([m, l]) => ({ m, vues: l.slice(-REGLES.regardees) }))
        .filter(({ vues }) => vues.length >= REGLES.minimum && 2 * combien(vues) <= vues.length)
        .sort((x, y) => combien(x.vues) / x.vues.length - combien(y.vues) / y.vues.length);
      if (derniere) {
        const { porte, dabord } = E.aRevoir(derniere);
        const { texte, dite } = preciser(erreursDe(derniere).filter((x) => x.m === porte));
        bloque = { m: porte, dabord: enTete(dite && E.aReprendre(dite), dabord), evaluation: true, justes: E.note(derniere), sur: derniere.q.length, precis: texte, conseil: conseiller(a, porte, p, dite), t: derniere.t };
      } else if (faibles.length) {
        const { m, vues } = faibles[0];
        const erreurs = erreursDuJournal(vues);
        const { texte, dite } = preciser(erreurs);
        const dabord = [...new Set(erreurs.map(tireDe).filter((k) => k !== null))];
        bloque = { m, dabord: enTete(dite && tireDe(dite), dabord), evaluation: false, justes: combien(vues), sur: vues.length, precis: texte || `L’aide a servi ${vues.filter((l) => l.h).length} fois.`, conseil: conseiller(a, m, p, dite), t: vues.at(-1).t };
      }
    }
    const m = bloque ? bloque.m : lignes.at(-1)?.m || e.portes[0];
    const avant = lignes.slice(-2 * REGLES.regardees, -REGLES.regardees);
    const dernieres = lignes.slice(-REGLES.regardees);
    const progres = avant.length === REGLES.regardees && combien(dernieres) >= REGLES.progresMini && combien(dernieres) - combien(avant) >= REGLES.progres;
    const erreurs = erreursDuJournal(lignes);
    return {
      id: e ? e.id : null, activite: a, c, p, nom: e ? nomDeLEvaluation(e) : P.ACTIVITES[a],
      etat: gagnee ? "reussie" : prete ? "prete" : derniere ? "refaire" : bloque ? "bloque" : "encours",
      jugee: Boolean(derniere) || [...parFacon.values()].some((l) => l.length >= REGLES.minimum),
      dernieres: dernieres.map(reussie), aidees: dernieres.map((l) => !l.e.length && Boolean(l.h)),
      note: gagnee || derniere ? { justes: E.note(gagnee || derniere), sur: (gagnee || derniere).q.length } : null,
      bloque: bloque && { ...bloque, nom: joindre(bloque.evaluation && e ? nomDeLEvaluation(e) : nomDuJeu(a, m), jusqua(p)) },
      progres: progres ? { avant: combien(avant), apres: combien(dernieres) } : null,
      passages: passees.map((x) => ({ jour: P.jourDe(x.t), justes: E.note(x), sur: x.q.length, reussie: E.reussie(x), erreurs: erreursDe(x).map(ecrireErreur) })).reverse(),
      entrainement: { questions: lignes.length, reussies: combien(lignes), aides: lignes.filter((l) => l.h).length, erreurs: repetees(erreurs) },
      lien: P.lienDe({ c, p, a, m, dabord: bloque ? bloque.dabord : [] }),
      dernier: Math.max(lignes.at(-1)?.t || 0, derniere?.t || 0),
    };
  }
  // Les erreurs d'entraînement qui reviennent, trois au plus.
  function repetees(erreurs) {
    const fois = new Map();
    erreurs.forEach((e) => { const t = ecrireErreur(e); fois.set(t, (fois.get(t) || 0) + 1); });
    return [...fois].filter(([, n]) => n > 1).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([t, n]) => `${t} (${n} fois)`);
  }

  // Un niveau : ses groupes, ses évaluations, ce qui est commencé.
  function niveau(c, p, journal, evaluations) {
    const liee = (l) => evaluationDe(c, p, l.a, l.m);
    const groupes = M.groupes(p, c).map((menu) => {
      const rangees = [];
      const pastilles = [];
      const pasCommence = [];
      for (const a of M.activites(p, menu, c)) {
        const siennes = journal.filter((l) => l.a === a && a !== COMPTER && a !== TRACER);
        const possibles = evaluationsDe(c, p, a);
        let vues = 0;
        for (const e of possibles) {
          const lignes = siennes.filter((l) => liee(l) === e.id);
          const passees = evaluations.filter((x) => x.e === e.id);
          const r = lignes.length || passees.length ? rangee(e, a, lignes, passees) : null;
          if (r) { rangees.push(r); vues += 1; }
          pastilles.push(r && ["reussie", "prete", "refaire"].includes(r.etat) ? r.etat : "non");
        }
        const autres = siennes.filter((l) => !liee(l));
        if (autres.length) { rangees.push(rangee(null, a, autres, [])); vues += 1; }
        if (!vues && a !== COMPTER && a !== TRACER) pasCommence.push(P.ACTIVITES[a]);
      }
      return { menu, nom: MENUS[menu], pastilles, reussies: pastilles.filter((x) => x === "reussie").length, total: pastilles.length,
        rangees, pasCommence, ouvert: rangees.some((r) => r.bloque) };
    });
    const somme = (cle) => groupes.reduce((t, g) => t + g[cle], 0);
    return { c, p, cle: `${c}|${p}`, reussies: somme("reussies"), total: somme("total"), groupes };
  }

  // Les nombres, rangés comme sur le boulier : dix par rangée.
  function lesNombres(max, journal, evaluations) {
    const vues = journal.filter((l) => NOMBRES_VUS.includes(l.a)).map((l) => ({ t: l.t, n: l.n, r: l.e.length ? l.e[0] : null, juste: reussie(l) }))
      .concat(evaluations.filter((x) => NOMBRES_VUS.includes(E.activiteDe(x))).flatMap((x) => x.q.map((q) => ({ t: x.t, n: q.n, r: q.r, juste: q.r === null }))))
      .sort((x, y) => x.t - y.t);
    const cases = Array.from({ length: Math.ceil(max / 10) * 10 }, (_, i) => {
      const siennes = vues.filter((v) => v.n === i + 1).slice(-REGLES.nombreVues);
      const rates = siennes.filter((v) => v.r !== null).length; // demander l'aide n'est pas se tromper
      const etat = siennes.length >= REGLES.nombreMinimum && 2 * rates >= siennes.length ? "rate"
        : siennes.length >= REGLES.nombreMinimum && siennes.at(-1).juste && 4 * siennes.filter((v) => !v.juste).length <= siennes.length ? "reussi"
          : siennes.length >= REGLES.nombreMinimum && siennes.some((v) => !v.juste) ? "revoir" : "non";
      return { n: i + 1, etat, max: i + 1 <= max };
    });
    const fois = new Map();
    vues.filter((v) => v.r !== null).forEach((v) => { const cle = `${v.n}|${v.r}`; fois.set(cle, (fois.get(cle) || 0) + 1); });
    const confusions = [...fois].filter(([, n]) => n > 1).sort((x, y) => y[1] - x[1]).slice(0, 3)
      .map(([cle, n]) => { const [attendu, repondu] = cle.split("|").map(Number); return { attendu, repondu, fois: n }; });
    const envers = new Set();
    journal.forEach((l) => { if (l.v & 1) envers.add(l.n % 10); if (l.v & 2) envers.add(Math.floor(l.n / 10)); });
    return { cases, confusions, envers: [...envers].sort((x, y) => x - y) };
  }

  // Un jour et une façon de jouer : une séance. Une évaluation : une séance à elle seule. La plus récente d'abord.
  function lesSeances(journal, evaluations, cartes) {
    const seances = new Map();
    journal.forEach((l) => {
      const jour = P.jourDe(l.t);
      const cle = `${jour}|${l.c}|${l.p}|${l.a}|${l.m}`;
      const s = seances.get(cle) || { jour, nom: nomDuJeu(l.a, l.m), compte: l.a === COMPTER, questions: 0, reussies: 0 };
      s.questions += 1;
      if (reussie(l)) s.reussies += 1;
      s.t = l.t;
      seances.set(cle, s);
    });
    const duJour = cartes.map((x) => ({ jour: x.jour, nom: "Le nombre du jour", cases: true, questions: x.faites, reussies: x.justes, t: x.t }));
    return [...seances.values(), ...duJour].concat(evaluations.map((x) => {
      const e = evaluationsDe(x.c, x.p, E.activiteDe(x)).find((y) => y.id === x.e);
      return { jour: P.jourDe(x.t), nom: e ? nomDeLEvaluation(e) : P.ACTIVITES[E.activiteDe(x)], evaluation: true, justes: E.note(x), sur: x.q.length, reussie: E.reussie(x), t: x.t };
    })).sort((x, y) => y.t - x.t);
  }

  // Tout ce que la page montre. null : rien de lisible n'a été fait.
  function page(brut) {
    const journal = P.lignes(brut);
    const evaluations = P.evaluations(brut);
    if (!journal.length && !evaluations.length) return null;
    const vus = new Map();
    const connus = (x) => M.CLASSES[x.c]?.paliers.includes(x.p);
    [...journal, ...evaluations].filter(connus).sort((x, y) => x.t - y.t).forEach((x) => vus.set(cleNiveau(x), { c: x.c, p: x.p, t: x.t }));
    const recent = [...vus.values()].sort((x, y) => y.t - x.t)[0];
    const niveaux = [...vus.values()].sort((x, y) => x.c - y.c || x.p - y.p)
      .map(({ c, p }) => niveau(c, p, journal.filter((l) => l.c === c && l.p === p), evaluations.filter((x) => x.c === c && x.p === p)));
    const plusieurs = new Set(niveaux.map((n) => n.c)).size > 1;
    niveaux.forEach((n) => { n.nom = plusieurs ? `${CLASSES[n.c]}, ${jusqua(n.p)}` : majuscule(jusqua(n.p)); n.courant = Boolean(recent) && n.c === recent.c && n.p === recent.p; });

    const rangees = niveaux.flatMap((n) => n.groupes.flatMap((g) => g.rangees)).sort((x, y) => y.dernier - x.dernier);
    const bloquees = rangees.filter((r) => r.bloque);
    const seances = lesSeances(journal, evaluations, P.cartesCommencees(brut));
    const duJour = P.dernierDuJour(brut);
    return {
      // Une carte remplacée (« Une autre carte », ou le lendemain) n'est plus dans les séances : ses boîtes disent quand elle a été jouée.
      derniere: duJour > seances[0].t ? { jour: P.jourDe(duJour), nom: "Le nombre du jour" } : seances[0], classe: recent ? recent.c : 0, palier: recent ? recent.p : 10,
      reprendre: bloquees.slice(0, REGLES.reprendre).map((r) => ({ ...r.bloque, lien: r.lien })), aReprendre: bloquees.length, revoir: revoirDuJour(brut),
      juge: rangees.some((r) => r.jugee),
      prets: rangees.filter((r) => r.etat === "prete").map((r) => ({ nom: r.nom, p: r.p })),
      progres: rangees.filter((r) => r.progres && !r.bloque).slice(0, REGLES.prets).map((r) => ({ nom: r.nom, ...r.progres })),
      niveaux, nombres: lesNombres(recent ? recent.p : 10, journal, evaluations), seances,
      evaluations: { passees: evaluations.length, reussies: niveaux.reduce((t, n) => t + n.reussies, 0) },
      lien: P.lienDe({ c: recent ? recent.c : 0, p: recent ? recent.p : 10 }),
    };
  }

  return Object.freeze({ REGLES, page, nomDeFacon, nomDuJeu, nomDeLEvaluation, ecrireErreur, conseiller, jeuDuJour });
});
