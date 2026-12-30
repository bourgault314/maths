/*
 * Mon boulier — les écrans. Choisir sa classe → choisir une activité → (écouter, chiffres
 * ou lettres) → jouer ; à dix bonnes réponses, continuer ou changer d'activité. Les réponses
 * vont à memoire.js, pour « Mon bilan » (l'enfant) et son détail (l'adulte).
 */
(function () {
  "use strict";

  const M = window.MonBoulier;
  const E = window.MonBoulierEvaluations;
  const J = window.MonBoulierJour;
  const N = window.MonBoulierNiveaux;
  const C = window.MonBoulierChemin;
  const { COMPTER, CONSTRUIRE, LIRE, ECRIRE, FLASH, VOISIN, COMPARER, CACHEES, CONTINUER, SUITE, RANG, PROBLEMES, TRACER, DOUBLES,
    DIZAINES, SIGNES, RANGER, DROITE, AJOUTER, ENLEVER, MOITIES, TABLES, PARITE, MANUSCRIT, MONTRER, COLONNES, RETRAIT, DECOMPOSER, COUVERTS, CADRE } = M;
  const { de: unDe, main: uneMain } = window.MonBoulierMains;
  const memoire = window.MonBoulierMemoire;

  const TEXTES = {
    fr: {
      appli: "Mon boulier", retour: "Retour", maison: "Menu", ecouter: "Écouter", langue: "Changer de langue",
      classe: "Tu es en quelle classe ?", classes: ["Grande section", "CP", "CE1 et plus"], jusqua: "jusqu’à ",
      billes: "Couleur des billes", blanc: "Blanc", bleu: "Bleu", voix: "Lire les consignes", toujours: "Automatique", son: "Son de réussite", avecSon: "Oui", sansSon: "Non", aToi: "À toi !", avecAide: "Avec l’aide",
      defi: (c) => (c === 1 ? "En une seule poussée ?" : `En ${c} poussées ?`), defiDit: (c) => `Tu peux le faire en ${c === 1 ? "une seule poussée" : `${c} poussées`} ?`, defiFais: (n, c) => `Pousse ${n} en ${c === 1 ? "une seule fois" : `${c} fois`}`, defiRate: "Presque ! Essaie encore", defiGagne: (c) => (c === 1 ? "En une seule poussée" : `En ${c} poussées`),
      auBouton: "À la demande", quoi: "Que veux-tu faire ?", classesDites: ["Grande section", "Cé pé", "Cé euh un, et plus"], bille: "Bille ", comment: "Comment veux-tu jouer ?", vitesse: "À quelle vitesse ?",
      activites: ["Je compte", "Je construis", "Je lis", "Je trouve le nombre", "Flash", "Le voisin", "Je compare", "Billes cachées", "Je continue", "La comptine", "Dans la file", "Petits problèmes", "Je trace", "Les doubles", "Dizaines et unités", "Plus petit, plus grand", "Je range", "La ligne", "J’ajoute", "J’enlève", "Les moitiés", "Les tables", "Pair ou impair", "J’écris", "Doigts et dés", "Je pose l’addition", "Je pose la soustraction", "Je décompose", "La table"],
      decompose: (n, k) => `Fais ${n} sur ${k === 3 ? "trois" : "deux"} rangées`, autreFacon: (n) => `Fais ${n} d’une autre façon`, dejaTrouvee: "Tu l’as déjà trouvée", rangeeVide: "Mets des billes sur chaque rangée", toutesTrouvees: "Tu as toutes les façons !", rond: (n, a) => `${n}, c’est ${a} et combien ?`, sontTrois: (a, b, c, n) => `${a}, ${b} et ${c}, c’est ${n}`,
      couverts: { assiettes: "Regarde bien les assiettes", manque: "Il manque des cuillères. Regarde bien combien", chercher: "Prends juste assez de cuillères", chercherManque: "Prends juste celles qui manquent", rapporter: "Prends ce nombre de cuillères", yAller: "Je vais au tiroir", revenir: "Je reviens", refaire: "Je recommence", cuillere: "Cuillère ", peu: "Il en manque", trop: "Il y en a trop", juste: (n, un) => (un ? `${n} assiette, ${n} cuillère : juste assez` : `${n} assiettes, ${n} cuillères : juste assez`) },
      pose: (c) => `Pose ${c}`, colonne: { u: "Calcule les unités", d: "Calcule les dizaines" }, aidePose: { place: "Les unités vont sous les unités", retenue: "10 unités, c’est 1 dizaine", retenues: "20 unités, c’est 2 dizaines", d: "N’oublie pas la retenue" }, uneRangee: (n) => (n === 1 ? "1 dizaine" : `${n} dizaines`), cases: { u: "Unités du résultat", r: "Retenue", d: "Dizaines du résultat" }, caseDe: (i, u) => `Nombre ${i}, ${u ? "unités" : "dizaines"}`,
      retrait: { u: "Calcule les unités. Tu casses une dizaine ?", d: "Calcule les dizaines", place: "Le premier nombre en haut, les unités sous les unités", casse: (n) => (n ? `Tu n’as que ${n} unité${n === 1 ? "" : "s"} : casse une dizaine` : "Tu n’as pas d’unités : casse une dizaine"), entiere: "Il y a assez d’unités : ne casse rien", dEnleve: "Une dizaine est cassée : ne la compte plus", dixUnites: "10 unités", cassee: "Dizaines qui restent", casser: "Casser une dizaine" },
      menus: { compte: "Je compte", ecrit: "Je lis et j’écris", compare: "Je compare", cherche: "Je cherche", calcule: "Je calcule" },
      ecouteClaps: { pousse: "Écoute les claquements, puis pousse autant de billes", touche: "Écoute les claquements, puis touche le bon nombre" }, reecouter: "Réécouter",
      portes: { claps: "Les claquements", posee: "Déjà posée", aposer: "Je la pose", trois: "Trois nombres", cinq: "À partir de 5", dix: "À partir de 10", dizaines: "De dix en dix", ecoute: "J’écoute la comptine", suite: "Et après ?", rebours: "À l’envers", deux: "De deux en deux", gauche: "Je touche le canard", droite: "Dans l’autre sens", place: "Quelle est sa place ?", bille: "Jusqu’à vingtième", ajoute: "On ajoute", enleve: "On enlève", partage: "On partage", cherche: "Qu’est-ce qui a changé ?", ecart: "Combien de plus ?", fois: "Plusieurs fois", deplus: "De plus, de moins", piste: "Avance, recule", nombre: "Quel est ce nombre ?", dedans: "Combien dedans ?", croissant: "Du plus petit au plus grand", decroissant: "Du plus grand au plus petit", lire: "Quel nombre ?", placer: "Je le place", entre: "Entre deux dizaines", petits: "Jusqu’à 10", passage: "Je passe la dizaine", presque: "Presque doubles", unites: "Des unités", desDizaines: "Des dizaines", suivante: "Jusqu’à la dizaine", tout: "Tout mélangé", melange: "Tout mélangé", toutes: "Toutes les tables", trou: "Le nombre caché", de: "Les dés", doigts: "Les doigts", oreille: "J’écoute", chiffres: "En chiffres", lettres: "En lettres", apres: "Juste après", avant: "Juste avant", plus: "Le plus", moins: "Le moins", autant: "Autant", etapes: "En deux étapes", facons: "Sur deux rangées", rond: "Le rond partagé", troisRangees: "Sur trois rangées", assiettes: "Je vois les assiettes", manque: "Combien en manque-t-il ?", billes: "Avec le boulier" }, tete: "Sans le boulier", vitesses: ["Doucement", "Vite", "Très vite"],
      jour: { nom: "Le nombre du jour", dit: (n) => `Le nombre du jour, c’est ${n}`, cherche: "Trouve le nombre du jour", fini: "Bravo ! Ta carte est finie", autre: "Une autre carte",
        cases: { construire: "Construis-le", lire: "Quel est ce nombre ?", autrement: "Construis-le autrement", ecrire: "Écris-le", cadre: "Remplis le cadre", completer: (c) => `Complète à ${butDe(c)}`, voisins: "Juste avant, juste après", double: "Double-le", moitie: "Partage-le en deux", partage: "Trouve ce qui manque", dizaines: "Dizaines et unités", lettres: "Lis-le en lettres", ligne: "Place-le sur la ligne", dixautour: "Dix de moins, dix de plus", comparer: (c) => (c.questions[0][0] === SIGNES ? "Plus petit, plus grand" : "Où y en a-t-il le plus ?"), plus: "Ajoute", moins: "Enlève", suite: "Compte à partir de lui", parite: "Pair ou impair ?", probleme: "Un petit problème", flash: "Regarde vite", claps: "Compte les claquements", doigts: "Combien de doigts ?", des: "Combien de points ?", etapes: "Un problème", posee: "Pose l’addition", retrait: "Pose la soustraction", table: "Calcule" },
        cadreFais: (n) => `Mets ${n} jeton${n === 1 || n === "un" ? "" : "s"} dans le cadre`, jeton: "Case " },
      seconde: (s) => `${String(s).replace(".", ",")} s`,
      compter: (n) => `Pousse les billes une par une, jusqu’à ${n}`, compterDix: (n) => `Pousse les rangées de dix, ${n % 10 ? "puis les billes une par une, " : ""}jusqu’à ${n}`,
      consignes: [null, "Pousse le bon nombre de billes", "Quel est le nombre ?", "Trouve ce nombre", "Combien de billes as-tu vues ?"],
      apres: "Quel nombre vient juste après ?", avant: "Quel nombre vient juste avant ?", plus: "Où y en a-t-il le plus ?", moins: "Où y en a-t-il le moins ?", autant: "Où y a-t-il autant de billes que de canards ?", autantDe: (n) => `${n} canards, ${n} billes : autant`, unDeChaque: "Un canard, une bille : autant", puis: ", puis ",
      cachees: (p) => `Il y a ${p} billes en tout. Combien sont cachées ?`, complete: (p) => `Complète pour faire ${p}`, plusGrand: "Quel est le plus grand nombre ?", plusPetit: "Quel est le plus petit nombre ?",
      font: (a, b, p) => `${a} et ${b}, c’est ${p}`,
      touche: "Touche le nombre que tu entends",
      avec: (f, a) => ({ cinq: "Avec 5", dix: "Avec 10", deux: "Deux grands nombres", neuf: a ? "J’ajoute 8 ou 9" : "J’enlève 8 ou 9", neufSeul: a ? "J’ajoute 9" : "J’enlève 9", dixneuf: "J’ajoute 9, 19 ou 29" }[f]), table: (n) => `Table de ${n}`,
      cacher: "Cacher le boulier", montrerBoulier: "Voir le boulier", calcule: "C’est combien ?", moitie: (n) => `Quelle est la moitié de ${n} ?`, laMoitie: (n, m) => `La moitié de ${n}, c’est ${m}`,
      parite: (n) => `${n}, c’est pair ou impair ?`, pair: ["Pair", "Impair"], estPair: (n, i, m) => (i ? `${n} est impair : une bille reste seule` : `${n} est pair : ${m} et ${m}`), arrive: (n) => `Tu arrives sur la case ${n}`,
      signes: "Quel signe va au milieu ?", dits: ["est plus petit que", "est égal à", "est plus grand que"], croissant: "Touche les nombres du plus petit au plus grand", decroissant: "Touche les nombres du plus grand au plus petit", bienRange: "C’est rangé !",
      fleche: "Quel nombre est sous la flèche ?", placer: (n) => `Où est ${n} ?`, entre: (n) => `Quelle dizaine vient juste avant ${n} ?`, estEntre: (n, a, b) => `${n} est entre ${a} et ${b}`,
      dizaines: (d) => `${d} dizaine${d === 1 ? "" : "s"}`, dizainesDites: (d) => `${d === 1 ? "une" : d} dizaine${d === 1 ? "" : "s"}`, unites: (n) => `${n} unité${n > 1 ? "s" : ""}`, unitesDites: (n) => `${n === 1 ? "une" : n} unité${n > 1 ? "s" : ""}`, etEntre: " et ", quelNombre: "Quel est ce nombre ?",
      combienDedans: { dizaines: (n) => `Dans ${n}, combien de dizaines entières ?`, unites: (n) => `Dans ${n}, quel est le chiffre des unités ?` },
      graduation: "Trait", dePlus: (n) => `Il y en a ${n} de plus`, portesFois: "fois", caFait: ", c’est ", dire: { "+": "plus", "−": "moins", "×": "fois", "=": "égale" }, combienTrou: "combien",
      etFait: (a, b) => `${a} et ${b}, c’est`, parTas: "À partir des dizaines", cache: "Sans les revoir", continuerJusqua: (base, n) => `Il y en a déjà ${base}. Continue jusqu’à ${n}`,
      ecouteComptine: "Touche un nombre : je compte à partir de lui", et: "Et après ?", tracer: "Suis le chiffre avec ton doigt", ecris: { billes: "Écris le nombre de billes avec ton doigt", oreille: "Écris le nombre que tu entends", lettres: "Écris ce nombre en chiffres" }, places: ["centaines", "dizaines", "unités"], gommer: "Effacer ce chiffre", illisible: "Je n’arrive pas à lire. Écris-le encore, en grand", envers: (n) => `Ton ${n} est à l’envers. Écris-le dans l’autre sens`, jaiLu: (n) => `J’ai lu ${n}. `, jeCrois: (n) => `Je crois lire ${n}. `, reprends: { billes: "Recompte les billes", oreille: "Écoute encore", lettres: "Relis bien le mot" }, puisEcris: ", puis écris le nombre en grand", de: "Combien de points ?", doigts: "Combien de doigts sont levés ?", double: "Combien de billes en tout ?",
      canard: (r) => `Touche le ${r} canard en partant de la mare`, canardDe: "Quelle est la place du canard entouré ?", canardNo: "Canard ", billeRang: (r) => `Touche la ${r} bille`, laBille: (r) => `C’est la ${r} bille`, estLe: (r) => `C’est le ${r}`,
      reste: (t, b, r) => `${t}, on enlève ${b}, il reste ${r}`, chacun: (t, k) => `${t} partagé en deux, c’est ${k} chacun`,
      combien: "Combien de billes ?", montrer: "Montrer", revoir: "Revoir",
      evaluation: "Évaluation", enUnEssai: (n) => `${n} questions, un seul essai`, ilFaut: (n) => `Il faut ${n} bonnes réponses`, commencer: "Commencer", moitieFaite: (n) => `Encore ${n} questions`, evaluationDe: "Évaluations : que veux-tu montrer ?", nomsEvaluation: { compare: "Le plus, le moins", problemes: "En une étape", ligne: "Je lis et je place", tables: "Toutes les tables" }, entrainer: "Je m’entraîne",
      valide: "Évaluation réussie !", pasEncore: "Entraîne-toi encore un peu", sur: (n, t) => `${n} sur ${t}`, voirErreurs: "Voir mes erreurs", evaluations: "Évaluations", colonnesEvaluation: ["Date", "Activité", "Niveau", "Essai", "Note", "Ses erreurs"], reussies: "Évaluations réussies",
      verifier: "Vérifier", suivant: "Suivant",
      oui: "Oui !", encore: "Essaie encore", montre: "Regarde : c’est ", malPosee: "Le résultat est bon, mais regarde comme on la pose.", bravo: "Bravo !", bonnes: " bonnes réponses", compteFini: "Bravo ! Tu as compté jusqu’à ", jusquIci: "Tu as compté jusqu’à ",
      effacer: "Effacer", bonnesReponses: "Bonnes réponses", continuer: "Continuer", encore: "Encore", plusTard: "Plus tard", termine: "Terminé", changer: "Changer d’activité",
      passer: "Passer à la suite", rester: "Rester ici", autreJour: "On le refera un autre jour", aRefaire: "À refaire", toutReussi: (n) => `Tu as réussi toutes les ${etat.classe ? "évaluations" : "activités"} jusqu’à ${n}`, defiTables: "Défi tables",
      bilan: "Mon bilan", bilanVide: "Joue un peu, et reviens voir ici !", connus: "Je connais bien", revoirs: "À revoir", encours: "J’apprends",
      trouve: (n) => (n > 1 ? `Tu as trouvé ${n} nombres du premier coup !` : n === 1 ? "Tu as trouvé 1 nombre du premier coup !" : "Continue, tu vas y arriver !"),
      detail: "Détail pour l’adulte", periodes: ["Aujourd’hui", "7 jours", "Tout"], rien: "Aucune réponse sur cette période.",
      poussees: (p) => `Je construis : le moins de poussées possible ${p.mini} fois sur ${p.total}.`, colonnes: ["Activité", "Niveau", "Questions", "Justes", "Fausses", "Aidées"], porteDetail: { seul: "", oreille: "à l’oreille", chiffres: "en chiffres", lettres: "en lettres", apres: "juste après", avant: "juste avant", plus: "le plus", moins: "le moins", autant: "autant", etapes: "en deux étapes", billes: "", cinq: "à partir de 5", dix: "à partir de 10", dizaines: "les dizaines", suite: "la suite", rebours: "à l’envers", deux: "de deux en deux", gauche: "la mare à gauche", droite: "la mare à droite", place: "trouver sa place", ajoute: "on ajoute", enleve: "on enlève", partage: "on partage" },
      resume: (b) => `${b.total} question${b.total > 1 ? "s" : ""} : ${b.justes} juste${b.justes > 1 ? "s" : ""} du premier coup, ${b.fausses} fausse${b.fausses > 1 ? "s" : ""}, ${b.aidees} avec l’aide.`,
      parActivite: "Par activité", nombresARevoir: "Les nombres à revoir", nombresConnus: "Les nombres bien connus", aucun: "Aucun pour l’instant.", surFois: (n, f, t) => `${n} : pas trouvé du premier coup ${f} fois sur ${t}`,
      confusions: "Ses erreurs", confusion: (c, ou) => `${c.o ? `${c.o} : ` : ""}<b>${c.n}</b> attendu, <b>${c.reponse}</b> répondu${c.fois > 1 ? `, ${c.fois} fois` : ""} <small>(${ou})</small>`,
      note: "Une réponse est comptée juste quand elle est bonne du premier coup. Un nombre est bien connu quand ses dernières réponses sont justes, là où l’enfant le construit, le lit ou l’écrit.",
      noteAppareil: "Le bilan reste sur cet appareil, dans ce navigateur : il n’est envoyé nulle part.", noteSuivi: "Le bilan est gardé dans le suivi : le professeur le voit aussi.", espace: "Mon espace",
      vider: "Effacer le bilan", viderSur: "Oui, tout effacer", annuler: "Annuler",
    },
    en: {
      appli: "My rekenrek", retour: "Back", maison: "Menu", ecouter: "Listen", langue: "Change language",
      classe: "Which class are you in?", classes: ["Reception", "Year 1", "Year 2 and up"], jusqua: "up to ",
      billes: "Bead colour", blanc: "White", bleu: "Blue", voix: "Read instructions aloud", toujours: "Automatically", son: "Success sound", avecSon: "On", sansSon: "Off", aToi: "Your turn!", avecAide: "With help",
      defi: (c) => (c === 1 ? "In just one push?" : `In ${c} pushes?`), defiDit: (c) => `Can you do it in ${c === 1 ? "just one push" : `${c} pushes`}?`, defiFais: (n, c) => `Push ${n} in ${c === 1 ? "one go" : `${c} goes`}`, defiRate: "Nearly! Try again", defiGagne: (c) => (c === 1 ? "In just one push" : `In ${c} pushes`),
      auBouton: "On demand", quoi: "What do you want to do?", classesDites: ["Reception", "Year 1", "Year 2 and up"], bille: "Bead ", comment: "How do you want to play?", vitesse: "How fast?",
      activites: ["I count", "I build", "I read", "I find the number", "Flash", "Neighbours", "I compare", "Hidden beads", "I count on", "Counting song", "In the line", "Little problems", "I trace", "Doubles", "Tens and ones", "Less or more", "I put in order", "The number line", "I add", "I take away", "Halves", "Times tables", "Even or odd", "I write", "Fingers and dice", "I add in columns", "I subtract in columns", "I split numbers", "The table"],
      decompose: (n, k) => `Make ${n} on ${k === 3 ? "three" : "two"} rows`, autreFacon: (n) => `Make ${n} another way`, dejaTrouvee: "You already found that one", rangeeVide: "Put some beads on every row", toutesTrouvees: "You found every way!", rond: (n, a) => `${n} is ${a} and how many?`, sontTrois: (a, b, c, n) => `${a}, ${b} and ${c} make ${n}`,
      couverts: { assiettes: "Look carefully at the plates", manque: "Some spoons are missing. Look carefully how many", chercher: "Take just enough spoons", chercherManque: "Take just the missing ones", rapporter: "Take this number of spoons", yAller: "I go to the drawer", revenir: "I come back", refaire: "I start again", cuillere: "Spoon ", peu: "Some are missing", trop: "That’s too many", juste: (n, un) => (un ? `${n} plate, ${n} spoon: just enough` : `${n} plates, ${n} spoons: just enough`) },
      pose: (c) => `Set out ${c}`, colonne: { u: "Add the ones", d: "Add the tens" }, aidePose: { place: "Ones go under ones", retenue: "10 ones make 1 ten", retenues: "20 ones make 2 tens", d: "Don’t forget what you carried" }, uneRangee: (n) => (n === 1 ? "1 ten" : `${n} tens`), cases: { u: "Ones of the answer", r: "Carried", d: "Tens of the answer" }, caseDe: (i, u) => `Number ${i}, ${u ? "ones" : "tens"}`,
      retrait: { u: "Take away the ones. Will you break a ten?", d: "Take away the tens", place: "First number on top, ones under ones", casse: (n) => (n ? `You only have ${n} one${n === 1 ? "" : "s"}: break a ten` : "You have no ones: break a ten"), entiere: "There are enough ones: don’t break a ten", dEnleve: "One ten is broken: don’t count it any more", dixUnites: "10 ones", cassee: "Tens left", casser: "Break a ten" },
      menus: { compte: "I count", ecrit: "I read and write", compare: "I compare", cherche: "I work it out", calcule: "I calculate" },
      ecouteClaps: { pousse: "Listen to the claps, then push that many beads", touche: "Listen to the claps, then touch the right number" }, reecouter: "Listen again",
      portes: { claps: "Claps", posee: "Already set out", aposer: "I set it out", trois: "Three numbers", cinq: "Starting from 5", dix: "Starting from 10", dizaines: "In tens", ecoute: "I listen to the counting", suite: "What comes next?", rebours: "Backwards", deux: "In twos", gauche: "I touch the duck", droite: "From the other side", place: "Which place is it in?", bille: "Up to twentieth", ajoute: "Adding", enleve: "Taking away", partage: "Sharing", cherche: "What changed?", ecart: "How many more?", fois: "Several times", deplus: "More than, less than", piste: "Forwards, backwards", nombre: "What is this number?", dedans: "How many inside?", croissant: "Smallest to greatest", decroissant: "Greatest to smallest", lire: "Which number?", placer: "I place it", entre: "Between two tens", petits: "Up to 10", passage: "Crossing ten", presque: "Near doubles", unites: "Ones", desDizaines: "Tens", suivante: "Up to the next ten", tout: "All mixed", melange: "All mixed", toutes: "All the tables", trou: "The hidden number", de: "Dice", doigts: "Fingers", oreille: "I listen", chiffres: "In digits", lettres: "In words", apres: "Just after", avant: "Just before", plus: "The most", moins: "The fewest", autant: "As many", etapes: "In two steps", facons: "On two rows", rond: "The split circle", troisRangees: "On three rows", assiettes: "I see the plates", manque: "How many are missing?", billes: "With the rekenrek" }, tete: "Without the rekenrek", vitesses: ["Slowly", "Fast", "Very fast"],
      jour: { nom: "Number of the day", dit: (n) => `The number of the day is ${n}`, cherche: "Find the number of the day", fini: "Well done! Your card is finished", autre: "Another card",
        cases: { construire: "Build it", lire: "What is this number?", autrement: "Build it another way", ecrire: "Write it", cadre: "Fill the frame", completer: (c) => `Make it up to ${butDe(c)}`, voisins: "Just before, just after", double: "Double it", moitie: "Halve it", partage: "Find the missing part", dizaines: "Tens and ones", lettres: "Read it in words", ligne: "Put it on the line", dixautour: "Ten less, ten more", comparer: (c) => (c.questions[0][0] === SIGNES ? "Less or more" : "Which has the most?"), plus: "Add", moins: "Take away", suite: "Count on from it", parite: "Even or odd?", probleme: "A little problem", flash: "Look quickly", claps: "Count the claps", doigts: "How many fingers?", des: "How many dots?", etapes: "A problem", posee: "Add in columns", retrait: "Subtract in columns", table: "Work it out" },
        cadreFais: (n) => `Put ${n} counter${n === 1 || n === "one" ? "" : "s"} in the frame`, jeton: "Space " },
      seconde: (s) => `${s} s`,
      compter: (n) => `Push the beads one by one, up to ${n}`, compterDix: (n) => `Push the rows of ten, ${n % 10 ? "then the beads one by one, " : ""}up to ${n}`,
      consignes: [null, "Push the right number of beads", "What is the number?", "Find this number", "How many beads did you see?"],
      apres: "Which number comes just after?", avant: "Which number comes just before?", plus: "Which has the most?", moins: "Which has the fewest?", autant: "Which one has as many beads as there are ducks?", autantDe: (n) => `${n} ducks, ${n} beads: as many`, unDeChaque: "One duck, one bead: as many", puis: ", then ",
      cachees: (p) => `There are ${p} beads in all. How many are hidden?`, complete: (p) => `Make it up to ${p}`, plusGrand: "Which number is greater?", plusPetit: "Which number is smaller?",
      font: (a, b, p) => `${a} and ${b} make ${p}`,
      touche: "Touch the number you hear",
      avec: (f, a) => ({ cinq: "With 5", dix: "With 10", deux: "Two big numbers", neuf: a ? "I add 8 or 9" : "I take away 8 or 9", neufSeul: a ? "I add 9" : "I take away 9", dixneuf: "I add 9, 19 or 29" }[f]), table: (n) => `${n} times table`,
      cacher: "Hide the rekenrek", montrerBoulier: "See the rekenrek", calcule: "How much is it?", moitie: (n) => `What is half of ${n}?`, laMoitie: (n, m) => `Half of ${n} is ${m}`,
      parite: (n) => `Is ${n} even or odd?`, pair: ["Even", "Odd"], estPair: (n, i, m) => (i ? `${n} is odd: one bead is left alone` : `${n} is even: ${m} and ${m}`), arrive: (n) => `You land on square ${n}`,
      signes: "Which sign goes in the middle?", dits: ["is less than", "is equal to", "is greater than"], croissant: "Touch the numbers from smallest to greatest", decroissant: "Touch the numbers from greatest to smallest", bienRange: "All in order!",
      fleche: "Which number is under the arrow?", placer: (n) => `Where is ${n}?`, entre: (n) => `Which ten comes just before ${n}?`, estEntre: (n, a, b) => `${n} is between ${a} and ${b}`,
      dizaines: (d) => `${d} ten${d === 1 ? "" : "s"}`, dizainesDites: (d) => `${d} ten${d === 1 ? "" : "s"}`, unites: (n) => `${n} one${n === 1 ? "" : "s"}`, unitesDites: (n) => `${n} one${n === 1 ? "" : "s"}`, etEntre: " and ", quelNombre: "What is this number?",
      combienDedans: { dizaines: (n) => `How many whole tens are there in ${n}?`, unites: (n) => `Which digit is in the ones place in ${n}?` },
      graduation: "Mark", dePlus: (n) => `There ${n === 1 || n === "one" ? "is" : "are"} ${n} more`, portesFois: "times", caFait: " makes ", dire: { "+": "plus", "−": "minus", "×": "times", "=": "equals" }, combienTrou: "what",
      etFait: (a, b) => `${a} and ${b} make`, parTas: "Starting from tens", cache: "Without seeing them again", continuerJusqua: (base, n) => `There are already ${base}. Count on to ${n}`,
      ecouteComptine: "Touch a number: I count on from there", et: "What comes next?", tracer: "Follow the number with your finger", ecris: { billes: "Write the number of beads with your finger", oreille: "Write the number you hear", lettres: "Write this number in digits" }, places: ["hundreds", "tens", "ones"], gommer: "Erase this digit", illisible: "I can’t read it. Write it again, nice and big", envers: (n) => `Your ${n} is back to front. Write it the other way round`, jaiLu: (n) => `I read ${n}. `, jeCrois: (n) => `I think I read ${n}. `, reprends: { billes: "Count the beads again", oreille: "Listen again", lettres: "Read the word again" }, puisEcris: ", then write the number nice and big", de: "How many dots?", doigts: "How many fingers are up?", double: "How many beads in all?",
      canard: (r) => `Touch the ${r} duck, starting from the pond`, canardDe: "Which place is the circled duck in?", canardNo: "Duck ", billeRang: (r) => `Touch the ${r} bead`, laBille: (r) => `It is the ${r} bead`, estLe: (r) => `It is the ${r}`,
      reste: (t, b, r) => `${t} take away ${b} leaves ${r}`, chacun: (t, k) => `${t} shared by two makes ${k} each`,
      combien: "How many beads?", montrer: "Show me", revoir: "See again",
      evaluation: "Test", enUnEssai: (n) => `${n} questions, one try each`, ilFaut: (n) => `You need ${n} correct answers`, commencer: "Start", moitieFaite: (n) => `${n} more questions`, evaluationDe: "Test: what do you want to show?", nomsEvaluation: { compare: "The most, the fewest", problemes: "In one step", ligne: "I read and I place", tables: "All the tables" }, entrainer: "I practise",
      valide: "Test passed!", pasEncore: "Practise a little more", sur: (n, t) => `${n} out of ${t}`, voirErreurs: "See my mistakes", evaluations: "Tests", colonnesEvaluation: ["Date", "Activity", "Level", "Attempt", "Score", "Mistakes"], reussies: "Tests passed",
      verifier: "Check", suivant: "Next",
      oui: "Yes!", encore: "Try again", montre: "Look: it is ", malPosee: "The answer is right, but look how to set it out.", bravo: "Well done!", bonnes: " correct answers", compteFini: "Well done! You counted to ", jusquIci: "You counted to ",
      effacer: "Delete", bonnesReponses: "Correct answers", continuer: "Keep going", encore: "Again", plusTard: "Later", termine: "Finished", changer: "Change activity",
      passer: "Move on", rester: "Stay here", autreJour: "We will do it again another day", aRefaire: "Do again", toutReussi: (n) => `You passed all the ${etat.classe ? "tests" : "activities"} up to ${n}`, defiTables: "Défi tables",
      bilan: "My progress", bilanVide: "Play a little, then come back here!", connus: "I know these well", revoirs: "To practise", encours: "I’m learning",
      trouve: (n) => (n > 1 ? `You got ${n} numbers right first time!` : n === 1 ? "You got 1 number right first time!" : "Keep going, you’ll get there!"),
      detail: "Details for grown-ups", periodes: ["Today", "7 days", "All"], rien: "No answers in this period.",
      poussees: (p) => `I build: fewest pushes possible ${p.mini} time${p.mini === 1 ? "" : "s"} out of ${p.total}.`, colonnes: ["Activity", "Level", "Questions", "Right", "Wrong", "Helped"], porteDetail: { seul: "", oreille: "by ear", chiffres: "in digits", lettres: "in words", apres: "just after", avant: "just before", plus: "the most", moins: "the fewest", autant: "as many", etapes: "in two steps", billes: "", cinq: "from 5", dix: "from 10", dizaines: "tens", suite: "next number", rebours: "backwards", deux: "in twos", gauche: "pond on the left", droite: "pond on the right", place: "find its place", ajoute: "adding", enleve: "taking away", partage: "sharing" },
      resume: (b) => `${b.total} question${b.total === 1 ? "" : "s"}: ${b.justes} right first time, ${b.fausses} wrong, ${b.aidees} with help.`,
      parActivite: "By activity", nombresARevoir: "Numbers to practise", nombresConnus: "Numbers known well", aucun: "None yet.", surFois: (n, f, t) => `${n}: not found first time ${f} time${f === 1 ? "" : "s"} out of ${t}`,
      confusions: "Mistakes", confusion: (c, ou) => `${c.o ? `${c.o}: ` : ""}expected <b>${c.n}</b>, answered <b>${c.reponse}</b>${c.fois > 1 ? `, ${c.fois} times` : ""} <small>(${ou})</small>`,
      note: "An answer counts as right when it is correct first time. A number is known well when its latest answers are right when building, reading or writing it.",
      noteAppareil: "This stays on this device, in this browser: it is not sent anywhere.", noteSuivi: "This is kept with the pupil’s account: the teacher sees it too.", espace: "My space",
      vider: "Delete all progress", viderSur: "Yes, delete everything", annuler: "Cancel",
    },
  };

  const trait = (d, taille = 30, epaisseur = 3) => `<svg style="width:${taille / 10}rem;height:${taille / 10}rem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${epaisseur}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const HAUT_PARLEUR = '<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>';
  const FLECHE_RETOUR = '<path d="M15 5l-7 7 7 7"/>';
  const FLECHE_SUITE = '<path d="M9 5l7 7-7 7"/>';
  const GRILLE = '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>';
  const DRAPEAU = '<path d="M6 21V4"/><path d="M6 4h12l-3 4 3 4H6z" fill="#f58220"/>';
  const CROIX = '<path d="M6 6l12 12M18 6L6 18"/>';
  const COCHE = '<path d="M4 13l5 5L20 6"/>';
  const BARRES = '<svg style="width:2.8rem;height:2.8rem" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21V12h5v9z" fill="#f58220"/><path d="M10 21V4h5v17z" fill="#0a8f8a"/><path d="M17 21V8h5v13z" fill="#0b5c8f"/></svg>';
  const rond = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d63a3a" stroke="#9c1f1f" stroke-width="1.2"/><ellipse cx="${(x - r * 0.3).toFixed(2)}" cy="${(y - r * 0.4).toFixed(2)}" rx="${(r * 0.34).toFixed(2)}" ry="${(r * 0.2).toFixed(2)}" fill="#fff" stroke="none" opacity=".6" transform="rotate(-32 ${(x - r * 0.3).toFixed(2)} ${(y - r * 0.4).toFixed(2)})"/>`;
  // Un crayon, la mine en (0, 0), le corps vers le haut.
  const CRAYON = '<path d="M-4.2-9V-27h8.4v18z" fill="#f9c23c" stroke="none"/><path d="M1.4-9V-27h2.8v18z" fill="#e39a1c" stroke="none"/><path d="M-4.2-9L0 0l4.2-9c-1.4-1.2-2.8-1.2-4.2 0-1.4-1.2-2.8-1.2-4.2 0z" fill="#f6dcb8" stroke="none"/><path d="M-1.5-3.300L0 0l1.5-3.300z" fill="#16304f" stroke="none"/><path d="M-4.2-27v-3h8.4v3z" fill="#c3ccd6" stroke="none"/><path d="M-4.2-30v-1.5c0-4 8.4-4 8.4 0v1.5z" fill="#ee8a8a" stroke="none"/><path d="M0 0l-4.2-9v-22.5c0-4 8.4-4 8.4 0V-9zM-4.2-27h8.4M-4.2-30h8.4" stroke-width="1.8"/>';
  // Les canards ont les couleurs du boulier : cinq rouges, puis cinq de l'autre couleur.
  const CORPS = "M15 5C21 5 25 9.5 25 14.5C25 18 23.5 20 22.6 21.8C22 23.2 23 24 25 24C31 24.2 36 23.3 40.3 19.3C41.8 18 43.2 19 43 21C42.5 32 36 41 23 41C12 41 5 36.5 5 29.5C5 25.5 7.2 23.3 8.6 21.6C6.8 19.8 5.8 17.3 5.8 14.3C5.8 9 10 5 15 5Z";
  const CANARD = (couleur) => `<path d="${CORPS}" fill="${couleur}"/><path d="M5.5 32C9 37 15 38 22 37.6C32 37 39 31 42.6 24C41 35 33.5 41 23 41C13 41 6.5 37.5 5.5 32ZM10 22.6C14 25 19.5 24.6 22.6 21.8L24 17.5C21 21.5 15 23 8.6 21.6Z" fill="${couleur === "#fff" ? "#16304f" : "#7a2d00"}" opacity=".17"/><path d="${CORPS}" fill="none" stroke="#16304f" stroke-width="1.9" stroke-linejoin="round"/><path d="M19.5 29.5C24 28 30 29 35.5 27C35 32.5 31 35.5 26.5 35C22.5 34.6 20 32.5 19.5 29.5Z" fill="${couleur}" stroke="#16304f" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.3 13.4C5 13 1.5 14 -.5 16.2C-1 17 -.5 17.7 .3 17.9C1.5 19.6 5.5 19.8 8.2 18.2C9.6 17 9.7 14.6 8.3 13.4Z" fill="#f58220" stroke="#16304f" stroke-width="1.6" stroke-linejoin="round"/><path d="M.3 17.9C3 17.9 5 17.5 6.6 16.5" fill="none" stroke="#16304f" stroke-width="1.2" stroke-linecap="round"/><ellipse cx="14" cy="12.2" rx="2" ry="2.5" fill="#16304f"/><circle cx="13.4" cy="11.3" r=".8" fill="#fff"/><path d="M17.5 7.6C19.6 8.4 21.2 10 21.9 12" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".75"/>`;
  // Une cuillère debout, dans une case de 10 sur 40.
  const CUILLERE = (couleur) => `<path d="M5 1c3.200 0 4.500 3.400 4.500 6.600 0 3.300-1.500 5.700-3.200 6.500l.9 21.900a2.200 2.200 0 0 1-4.400 0l.9-21.900C2 13.300.5 10.900.5 7.600.5 4.400 1.800 1 5 1z" fill="${couleur}" stroke="#16304f" stroke-width="1.300" stroke-linejoin="round"/>`;
  // Une vraie tige : dix billes, n à gauche, les autres à droite.
  const vraieRangee = (n, y, pas, large, envers = false) => `<path d="M0 ${y}h${large}" stroke="#7d8c9b" stroke-width="${pas / 7}"/>${Array.from({ length: 10 }, (_, k) => `<circle cx="${k < n ? (k + 0.5) * pas : large - (9.5 - k) * pas}" cy="${y}" r="${pas / 2 - 0.2}" fill="${k < 5 !== envers ? "#d63a3a" : "#fff"}" stroke="${k < 5 !== envers ? "#9c1f1f" : "#7d8c9b"}" stroke-width=".7"/>`).join("")}`;
  // Une tige a toujours dix billes ; quand un dessin n'en montre que quelques-unes, elles n'ont pas de tige.
  // Jamais deux ronds l'un sur l'autre à côté d'un trait ou d'une barre : la silhouette prête à rire (Gwenaël, 26/12/2026).
  const DESSINS = [
    `${rond(9, 24)}${rond(20, 24)}${rond(38, 24)}`,
    `${rond(8, 24)}${rond(18, 24)}${rond(28, 24)}<path d="M43 36H31M35 31l-5 5 5 5"/>`,
    `${rond(9, 15)}${rond(19, 15)}${rond(29, 15)}<path d="M20 31l4-3v14M20 42h8" opacity="0"/><text x="24" y="44" text-anchor="middle" font-size="20" font-weight="700" fill="#16304f" stroke="none">3</text>`,
    '<path d="M31 31l12 12" stroke-width="6"/><circle cx="20" cy="20" r="15.5" fill="#fff"/><text x="20" y="27.5" text-anchor="middle" font-size="21" font-weight="700" fill="#16304f" stroke="none">7</text>',
    '<path d="M27 4L12 27h11l-3 17 16-24H25z" fill="#f9c23c"/>',
    `${rond(9, 30)}${rond(19, 30)}${rond(38, 30)}<path d="M19 20c3-8 14-8 17 0M37 13l-1 7-7-1"/>`,
    `${rond(8, 16)}${rond(18, 16)}${rond(28, 16)}${rond(38, 16)}${rond(8, 34)}${rond(18, 34)}`,
    `${rond(8, 24)}${rond(18, 24)}<path d="M25 11h20v26H25z" fill="#16304f"/><path d="M32 21c0-5 7-5 7-1 0 3-3.5 3-3.5 6M35.5 31v.2" stroke="#fff"/>`,
    `${vraieRangee(10, 13, 4.1, 48)}${vraieRangee(3, 25, 4.1, 48)}<path d="M34 38H18M23 33l-5.500 5 5.500 5" stroke="#f58220" stroke-width="3.4"/>`,
    '<g font-size="15" font-weight="700" fill="#16304f" stroke="none" text-anchor="middle"><text x="8" y="29">1</text><text x="19" y="29">2</text><text x="30" y="29">3</text></g><path d="M37 24h8M41.5 20l4 4-4 4" stroke="#f58220"/>',
    `<g stroke="none" transform="translate(1.5 5.5) scale(.5)">${CANARD("#f9c23c")}</g><g stroke="none" transform="translate(24.5 5.5) scale(.5)">${CANARD("#f9c23c")}</g><path d="M1 27.5c3.8-4 7.7-4 11.5 0s7.7 4 11.5 0 7.7-4 11.5 0 7.7 4 11.5 0v3c0 4-3 6-7 6H8c-4 0-7-2-7-6z" fill="#4aa3df" stroke-width="1.6" stroke-linejoin="round"/>`,
    `<path d="M6 8h36v24H24l-8 9v-9H6z" fill="#fff"/>${rond(15, 20, 4)}${rond(24.500, 20, 4)}<text x="34" y="25.5" text-anchor="middle" font-size="15" font-weight="700" fill="#16304f" stroke="none">?</text>`,
    '<path d="M16 40C10 24 20 8 30 10c9 2 6 16-14 30h20" stroke="#a9c6dc" stroke-width="7"/><path d="M18 17c4-7 9-8 12-7" stroke="#0a8f8a" stroke-width="5"/><circle cx="18" cy="17" r="4.500" fill="#f58220" stroke="none"/>',
    `${rond(9, 15)}${rond(19, 15)}${rond(29, 15)}${rond(9, 33)}${rond(19, 33)}${rond(29, 33)}`,
    `${[10, 24].map((y) => `<rect x="1.4" y="${y - 5.4}" width="45.2" height="10.8" rx="5.4" fill="#fff" stroke="#f58220" stroke-width="2"/><g transform="translate(3.5 0)">${vraieRangee(10, y, 4.1, 41)}</g>`).join("")}${rond(8, 39, 4)}${rond(18, 39, 4)}${rond(28, 39, 4)}`,
    '<path d="M18 12L5 24l13 12M30 12l13 12-13 12"/>',
    '<path d="M7 40V31h8v9zM20 40V21h8v19zM33 40V9h8v31z" fill="#f9c23c"/>',
    '<path d="M3 32h42M6 26v12M15 28v8M24 26v12M33 28v8M42 26v12"/><path d="M33 7v13M28 15l5 6 5-6" stroke="#f58220"/>',
    `${rond(7, 12, 4.6)}${rond(17, 12, 4.6)}${rond(27, 12, 4.6)}${rond(41, 12, 4.6)}<path d="M24 24v18M15 33h18" stroke="#0a8f8a" stroke-width="5"/>`,
    `${rond(7, 12, 4.6)}${rond(17, 12, 4.6)}${rond(27, 12, 4.6)}<circle cx="41" cy="12" r="4.6" fill="#fff" stroke="#7d8c9b" stroke-width="1.6" stroke-dasharray="2.4 2.6"/><path d="M15 33h18" stroke="#0a8f8a" stroke-width="5"/>`,
    `${rond(10, 14)}${rond(10, 26)}${rond(10, 38)}${rond(38, 14)}${rond(38, 26)}${rond(38, 38)}<path d="M24 5v38" stroke-dasharray="5 5"/>`,
    `${[12, 24, 36].map((y) => [7, 16, 25].map((x) => rond(x, y, 4)).join("")).join("")}<path d="M34 19l10 10M44 19L34 29" stroke="#0a8f8a" stroke-width="4"/>`,
    `${[7, 18, 29].map((x) => rond(x, 17) + rond(x, 31)).join("")}${rond(41, 17)}`,
    '<rect x="3" y="6" width="28" height="36" rx="6" fill="#fff"/><path d="M10 17c3-6 13-5 13 1 0 7-9 11-13 17h14" stroke="#0a8f8a" stroke-width="4"/><g transform="translate(25 42) rotate(38) scale(.92)">' + CRAYON + '</g>',
    `<svg x="-3" y="1" width="30" height="41" stroke="none">${uneMain({ doigts: [1, 2] }).replace("<svg", '<svg width="30" height="41"')}</svg><svg x="26" y="24" width="22" height="22" stroke="none">${unDe({ points: 5 }).replace("<svg", '<svg width="22" height="22"')}</svg>`,
    '<g font-size="17" font-weight="700" fill="#16304f" stroke="none" text-anchor="middle"><text x="24" y="17">2</text><text x="37" y="17">8</text><text x="24" y="32">3</text><text x="37" y="32">5</text><text x="9" y="32">+</text></g><path d="M5 37h38"/><path d="M20 43h8M33 43h8" stroke="#f58220" stroke-width="3.4"/>',
    '<g font-size="17" font-weight="700" fill="#16304f" stroke="none" text-anchor="middle"><text x="24" y="17">4</text><text x="37" y="17">3</text><text x="24" y="32">1</text><text x="37" y="32">7</text><text x="9" y="32">−</text></g><path d="M18 17l12-12" stroke="#7a3db0"/><path d="M5 37h38"/><path d="M20 43h8M33 43h8" stroke="#f58220" stroke-width="3.4"/>',
    '<path d="M20 20l-7 9M28 20l7 9"/><circle cx="24" cy="13" r="9.500" fill="#fff"/><circle cx="11" cy="36" r="8" fill="#7a3db0" stroke="#16304f"/><circle cx="37" cy="36" r="8" fill="#fff" stroke-dasharray="4 4.400"/>',
    `<circle cx="24" cy="31" r="14.500" fill="#fff"/><circle cx="24" cy="31" r="8" stroke="#a9c6dc"/><g transform="translate(43 2) rotate(90) scale(.95)" stroke="none">${CUILLERE("#f9c23c")}</g>`,
  ];

  const dessin = (a) => `<svg viewBox="0 0 48 48" fill="none" stroke="#16304f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DESSINS[a]}</svg>`;
  // Un grand dessin par groupe, qui se reconnaît sans savoir lire.
  const grandCadre = (d) => `<svg viewBox="0 0 64 48" fill="none" stroke="#16304f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const DESSINS_GROUPES = {
    compte: grandCadre(`${[8, 19, 30, 41].map((x) => rond(x, 15)).join("")}${[8, 19].map((x) => rond(x, 33)).join("")}<path d="M52 33H40M44 28l-5 5 5 5" stroke="#f58220" stroke-width="3.4"/>`),
    ecrit: grandCadre('<text x="19" y="40" text-anchor="middle" font-size="42" font-weight="700" fill="#16304f" stroke="none">3</text><g transform="translate(35 41) rotate(38) scale(1.15)">' + CRAYON + '</g>'),
    compare: grandCadre(`${[44, 34, 24].map((y) => rond(14, y - 3, 4.6)).join("")}${[44, 34, 24, 14].map((y) => rond(50, y - 3, 4.6)).join("")}<path d="M24 26h16M29 21l-5 5 5 5M35 21l5 5-5 5" stroke="#f58220" stroke-width="3.4"/>`),
    cherche: grandCadre(`${rond(9, 24)}${rond(20, 24)}<rect x="30" y="7" width="31" height="34" rx="6" fill="#16304f"/><text x="45.5" y="34" text-anchor="middle" font-size="28" font-weight="700" fill="#fff" stroke="none">?</text>`),
    calcule: grandCadre('<path d="M17 10v24M5 22h24" stroke="#d63a3a" stroke-width="6.5"/><path d="M38 26h22" stroke="#0b5c8f" stroke-width="6.5"/>'),
  };
  // L'évaluation : une feuille cochée, la même partout.
  // La feuille à remplir, sans vert ni coche : elle ne doit pas avoir l'air déjà réussie. Les coches viennent après.
  const A_FAIRE = '<rect x="7" y="7" width="30" height="37" rx="4" fill="#fff"/><path d="M16 4h12v7H16z" fill="#f9c23c"/><path d="M14 19h16M14 26h10M14 33h6"/><path d="M24 38l2-6 13-13 4 4-13 13z" fill="#f9c23c"/>';
  const FEUILLE = '<rect x="9" y="7" width="30" height="37" rx="4" fill="#fff"/><path d="M18 4h12v7H18z" fill="#f9c23c"/><path d="M15 20l3 3 5-6M15 33l3 3 5-6" stroke="#0a8f8a" stroke-width="3.4"/><path d="M28 21h6M28 34h6"/>';
  const feuille = (taille, contenu = A_FAIRE) => `<svg style="width:${taille}rem;height:${taille}rem" viewBox="0 0 48 48" fill="none" stroke="#16304f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${contenu}</svg>`;
  const MAISON = '<path d="M3.5 11.5L12 4l8.5 7.5M6 10v10h12V10M10 20v-5h4v5"/>';

  const racine = document.getElementById("appli");
  const etat = {
    ecran: "classe", langue: "fr", classe: 0, palier: M.CLASSES[0].paliers[0], bleu: false, voix: null, son: true,
    activite: COMPTER, porte: "seul", menu: "compte", sansBoulier: false,
    serie: null, rangees: [], tape: "", ratees: [], encre: [], doutes: 0, avis: "", epreuve: null, defi: null, pose: null, flash: "", // flash : « pret » → « attente » → « montre » → « cache »
    jour: null, // la carte du nombre du jour, tant qu'on est dedans
    trajet: "", prises: [], // la table : où l'on en est, et les cuillères prises
    fete: false, periode: 2, effacement: false,
  };
  let minuterie = 0;
  const dernieres = {}; // la dernière série jouée à chaque endroit, pour continuer son paquet
  let classeChoisie = false;
  let T = TEXTES[etat.langue];
  const TITRE_DE_LA_PAGE = document.title; // pour Google (scripts/lib/seo-textes.mjs), gardé tant que l'anglais n'est pas choisi
  // Les réglages gardés, une fois qu'on sait qui joue.
  function reprendreReglages() {
    const garde = memoire.reglages();
    classeChoisie = garde.classe !== null;
    etat.ecran = classeChoisie ? "activites" : "classe";
    etat.langue = garde.langue || "fr"; // en français, tant que l’enfant n’a pas touché « EN »
    if (classeChoisie) Object.assign(etat, { classe: garde.classe, palier: garde.palier });
    etat.bleu = garde.bleu;
    etat.voix = garde.voix;
    etat.son = garde.son;
  }

  function garder() {
    const { langue, classe, palier, bleu, voix, son } = etat;
    memoire.garderReglages({ langue, classe, palier, bleu, voix, son });
  }

  // ---- La voix ----

  const synthese = window.speechSynthesis;
  let paroles = []; // gardées ici : sans référence, certains navigateurs s'arrêtent après la première

  synthese?.getVoices(); // certains navigateurs ne préparent la liste qu'à la première demande
  function taire() {
    arreterClaps();
    paroles = [];
    if (synthese) synthese.cancel();
    racine.querySelectorAll(".lu").forEach((e) => e.classList.remove("lu"));
  }
  // Chaque phrase est un texte, ou [texte, sélecteur] : le bouton désigné se soulève pendant qu'on le lit.
  function ajouterParoles(...phrases) {
    if (!synthese) return;
    try {
      const langue = etat.langue === "fr" ? "fr" : "en";
      const choisie = M.meilleureVoix(synthese.getVoices(), langue);
      for (const phrase of phrases) {
        const [texte, bouton] = Array.isArray(phrase) ? phrase : [phrase, ""];
        const parole = new SpeechSynthesisUtterance(String(texte));
        parole.lang = langue === "fr" ? "fr-FR" : "en-GB";
        if (choisie) parole.voice = choisie;
        parole.rate = 0.85;
        if (bouton) {
          const lever = (oui) => { if (paroles.includes(parole)) racine.querySelector(bouton)?.classList.toggle("lu", oui); };
          parole.onstart = () => lever(true);
          parole.onend = () => lever(false);
          parole.onerror = () => lever(false);
        }
        paroles.push(parole);
        synthese.speak(parole);
      }
    } catch { /* pas de voix : le jeu continue à l'écran */ }
  }
  function dire(...phrases) {
    taire();
    ajouterParoles(...phrases);
  }
  // Ce que l'appli dit d'elle-même. Le haut-parleur, les nombres à écouter et « Je compte » parlent toujours.
  const voixSeule = () => etat.voix ?? M.CLASSES[etat.classe].voix;
  const direSeul = (...phrases) => { if (voixSeule()) dire(...phrases); else taire(); };
  const mot = (n) => M.enLettres(n, etat.langue);
  // « ? » et « : » restent avec le mot d'avant quand la ligne est courte.
  const lier = (texte) => texte.replace(/ ([?!:])/g, "\u00a0$1");

  // Deux notes douces pour une bonne réponse. Rien pour une erreur.
  let audio = null;
  // Le son ne démarre qu'après un geste : on le prépare dès que l'enfant touche une case.
  function preparerSon() {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  }
  function sonner() {
    if (!etat.son) return;
    try {
      preparerSon();
      [[659, 0], [988, 0.11]].forEach(([frequence, quand]) => {
        const debut = audio.currentTime + quand;
        const note = audio.createOscillator();
        const volume = audio.createGain();
        note.type = "sine";
        note.frequency.value = frequence;
        volume.gain.setValueAtTime(0.0001, debut);
        volume.gain.exponentialRampToValueAtTime(0.14, debut + 0.02);
        volume.gain.exponentialRampToValueAtTime(0.0001, debut + 0.32);
        note.connect(volume).connect(audio.destination);
        note.start(debut);
        note.stop(debut + 0.34);
      });
    } catch { /* pas de son : la réussite se voit */ }
  }

  // ---- Les claquements de mains ----
  const ECART_CLAPS = 750; // en millisecondes : le temps de dire « un », « deux »…
  let attentes = [];
  let bruit = null;
  function arreterClaps() {
    attentes.forEach((a) => window.clearTimeout(a));
    attentes = [];
  }
  // Un claquement : un souffle très court. Les mains bougent en même temps, si le son de l'appareil est coupé.
  function claquer() {
    const mains = racine.querySelector(".claps");
    if (mains) { mains.classList.remove("bat"); void mains.offsetWidth; mains.classList.add("bat"); }
    try {
      if (!bruit) {
        bruit = audio.createBuffer(1, Math.round(audio.sampleRate * 0.12), audio.sampleRate);
        const points = bruit.getChannelData(0);
        for (let i = 0; i < points.length; i += 1) points[i] = (2 * Math.random() - 1) * Math.exp(-i / (audio.sampleRate * 0.018));
      }
      const source = audio.createBufferSource();
      const filtre = audio.createBiquadFilter();
      const volume = audio.createGain();
      source.buffer = bruit;
      filtre.type = "bandpass";
      filtre.frequency.value = 1300;
      filtre.Q.value = 0.7;
      volume.gain.value = 1.6;
      source.connect(filtre).connect(volume).connect(audio.destination);
      source.start();
    } catch { /* pas de son : les mains bougent */ }
  }
  function jouerClaps() {
    arreterClaps();
    attentes = Array.from({ length: etat.serie.nombre }, (_, i) => window.setTimeout(claquer, 500 + i * ECART_CLAPS));
  }
  // La voix finit d'abord sa phrase ; si elle ne dit jamais qu'elle a fini, on n'attend pas plus de huit secondes.
  function lancerClaps() {
    if (etat.porte !== "claps" || etat.ecran !== "jeu") return;
    try { preparerSon(); } catch { /* pas de son : les mains bougent */ }
    const derniere = paroles.at(-1);
    if (!derniere) { jouerClaps(); return; }
    const suite = () => { if (paroles.at(-1) === derniere) { paroles = []; jouerClaps(); } };
    derniere.addEventListener("end", suite);
    derniere.addEventListener("error", suite);
    attentes.push(window.setTimeout(suite, 8000));
  }

  // ---- Ce que demande l'activité en cours ----

  const grand = () => etat.palier > 20 && !(seulement(MANUSCRIT) && etat.porte !== "billes") && ![SUITE, RANG, TRACER, SIGNES, RANGER, DROITE, PARITE].includes(etat.activite);
  const seulement = (activite) => etat.activite === activite;
  const deTete = () => etat.porte.endsWith("-tete") || (seCache() && etat.sansBoulier);
  const sorte = () => etat.porte.replace("-tete", "");
  const fini = () => etat.serie && M.estFinie(etat.serie);
  const reussi = () => etat.serie?.etat === "juste" || etat.serie?.etat === "refait";
  // Écouter la comptine, comme « Je compte », n'a pas de question.
  const ecoute = () => seulement(SUITE) && etat.porte === "ecoute";
  const rangBille = () => seulement(RANG) && etat.porte === "bille";
  // Un boulier dessiné existe en vrai : dix billes par tige. Jusqu'à 5, les billes cachées sont donc sur une table.
  const surTable = () => seulement(CACHEES) && etat.palier === 5;
  // Les opérations posées. Pour la soustraction, « r » est ce qui reste des dizaines quand on en casse une.
  const enFacons = () => seulement(DECOMPOSER) && etat.porte !== "rond";
  const enColonnes = () => seulement(COLONNES) || seulement(RETRAIT);
  const signePose = () => (seulement(RETRAIT) ? "−" : "+");
  const aCasser = () => seulement(RETRAIT) && M.casse(etat.serie.termes);
  const cassee = () => seulement(RETRAIT) && etat.serie.etape !== "place" && (fini() ? aCasser() : !["", String(Math.floor(etat.serie.termes[0] / 10))].includes(etat.pose.r));
  const colonneDite = () => (seulement(RETRAIT) ? T.retrait : T.colonne)[etat.serie.etape];
  // Ce qui est écrit dans les cases, et celle où ira le prochain chiffre.
  const poseVide = () => ({ lignes: etat.serie.termes.map((n) => (etat.serie.etape === "place" ? ["", ""] : [n > 9 ? String(Math.floor(n / 10)) : "", String(n % 10)])), u: "", r: "", d: "", ici: etat.serie.etape === "place" ? "" : "u" });
  const calculPose = (nombre, signe = signePose()) => etat.serie.termes.map(nombre).join(` ${signe} `);
  const retenueDe = () => Math.floor(etat.serie.termes.reduce((s, n) => s + (n % 10), 0) / 10);
  const avecBoulier = () => rangBille() || enFacons() || (!surTable() && (seulement(MANUSCRIT) ? etat.porte === "billes" : (seulement(PARITE) ? etat.palier <= 20 : ![COMPARER, SUITE, RANG, TRACER, SIGNES, RANGER, DROITE, PARITE, MONTRER, DECOMPOSER, COUVERTS, CADRE].includes(etat.activite))));
  const operation = () => [AJOUTER, ENLEVER, TABLES].includes(etat.activite);
  // « Cacher le boulier » : le même calcul, de tête. Le détail pour l'adulte garde la différence.
  const seCache = () => M.SANS_BOULIER.includes(etat.activite);
  // Pendant une évaluation, rien n'est dit juste ou faux ; à la fin, chaque erreur se revoit (« vue » : laquelle).
  const evalue = () => etat.epreuve !== null && etat.epreuve.vue === null;
  const valide = (a) => E.activiteValide(memoire.evaluations(), etat.classe, etat.palier, a);
  const evaluations = () => E.pour(etat.classe, etat.palier, etat.activite);
  const coche = (fait, nom = T.valide) => (fait ? `<i class="valide" role="img" aria-label="${nom}">${trait(COCHE, 26, 4.5)}</i>` : "");
  // Un entraînement réussi : un simple trait vert. La pastille pleine est pour ce qui est fini : évaluation, activité, menu.
  const petiteCoche = (fait) => (fait ? `<i class="entrainee" role="img" aria-label="${T.termine}">${trait(COCHE, 30, 4.5)}</i>` : "");
  // En grande section, la coche se gagne à l'entraînement ; une petite flèche orange : à refaire un autre jour.
  function marque(p) {
    const sue = C.entrainee(memoire.reponses(), memoire.evaluations(), etat.classe, etat.palier, etat.activite, p);
    if (!C.parJour({ classe: etat.classe, activite: etat.activite })) return petiteCoche(sue);
    return revient(p) ? `<i class="entrainee arefaire" role="img" aria-label="${T.aRefaire}">${trait(MARQUES.revoir, 28, 3.5)}</i>` : coche(sue, T.termine);
  }
  const cacheBase = () => seulement(CONTINUER) && etat.porte.endsWith("-cache") && !fini();
  const parDix = () => seulement(COMPTER) && grand();
  const pousse = () => etat.defi?.etat === "cherche" || (enFacons() && !fini()) || (seulement(COMPTER) && M.somme(etat.rangees) < etat.palier) || (([CONSTRUIRE, CONTINUER, PROBLEMES, AJOUTER, ENLEVER, MOITIES, COLONNES, RETRAIT].includes(etat.activite) || (seulement(DIZAINES) && etat.porte === "nombre")) && !fini() && !deTete());
  // Une touche par nombre pour les petits ; dès qu'il faut deux chiffres pour écrire, un clavier.
  function clavier() {
    if (enColonnes()) return "chiffres";
    if (seulement(LIRE) && etat.porte === "lettres") return "mots";
    if (seulement(ECRIRE)) return etat.palier <= 10 ? "nombres" : "chiffres";
    if (seulement(SUITE)) return ecoute() ? "" : "choix";
    if (seulement(RANG)) return etat.porte === "place" ? "nombres" : "";
    if (seulement(MONTRER) || (seulement(DECOMPOSER) && !enFacons())) return "nombres";
    if (seulement(DROITE)) return { lire: "choix", entre: "choix" }[etat.porte] || "";
    if ([SIGNES, RANGER, PARITE].includes(etat.activite)) return "";
    if (seulement(DIZAINES)) return etat.porte === "dedans" ? "dix" : "chiffres";
    if (operation() || [DOUBLES, PROBLEMES, MOITIES].includes(etat.activite)) return grand() ? "chiffres" : "nombres";
    if (seulement(LIRE) || seulement(FLASH) || seulement(VOISIN) || seulement(CACHEES)) return grand() ? "chiffres" : "nombres";
    return "";
  }
  function consigne() {
    if (etat.porte === "claps") return T.ecouteClaps[seulement(CONSTRUIRE) ? "pousse" : "touche"];
    if (enColonnes()) return etat.serie.etape === "place" ? T.pose(calculPose((n) => n)) : colonneDite();
    if (seulement(COMPTER)) return (parDix() ? T.compterDix : T.compter)(etat.palier);
    if (seulement(VOISIN)) return T[sorte()];
    if (seulement(COMPARER)) return deTete() ? { plus: T.plusGrand, moins: T.plusPetit }[sorte()] : T[sorte()];
    if (seulement(CACHEES)) return (deTete() ? T.complete : T.cachees)(etat.palier);
    if (seulement(ECRIRE) && clavier() === "nombres" && etat.porte === "oreille") return T.touche;
    if (seulement(SUITE)) return ecoute() ? T.ecouteComptine : T.et;
    if (seulement(TRACER)) return T.tracer;
    if (seulement(MANUSCRIT)) return T.ecris[etat.porte];
    if (seulement(DOUBLES)) return T.double;
    if (seulement(MONTRER)) return T[etat.porte];
    if (operation()) return T.calcule;
    if (seulement(SIGNES)) return T.signes;
    if (seulement(RANGER)) return T[etat.porte];
    if (seulement(DROITE) && etat.porte === "lire") return T.fleche;
    if (seulement(DIZAINES) && etat.porte === "nombre") return T.quelNombre;
    if (enonceSeul()) return phraseEnonce((n) => n, (n) => M.rang(n, etat.langue, true));
    return T.consignes[etat.activite];
  }

  // Ici la consigne change à chaque question : elle se lit donc en entier à chaque fois.
  const enonceSeul = () => [CADRE, DECOMPOSER, COUVERTS, COLONNES, RETRAIT, CONTINUER, RANG, PROBLEMES, MOITIES, PARITE].includes(etat.activite) || (seulement(DROITE) && etat.porte !== "lire") || (seulement(DIZAINES) && etat.porte === "dedans");
  // La réponse était dans la consigne : inutile de la répéter quand c'est bon.
  const dejaEntendu = () => etat.porte === "oreille" || [CONTINUER, RANGER].includes(etat.activite) || (seulement(RANG) && etat.porte !== "place") || (seulement(DROITE) && etat.porte === "placer");
  function phraseEnonce(nombre, rang) {
    const { serie } = etat;
    if (seulement(CADRE)) return T.jour.cadreFais(nombre(serie.nombre));
    if (seulement(CONTINUER)) return T.continuerJusqua(nombre(serie.montre), nombre(serie.nombre));
    if (enFacons()) return serie.trouvees.length > (fini() ? 1 : 0) ? T.autreFacon(nombre(serie.nombre)) : T.decompose(nombre(serie.nombre), etat.rangees.length);
    if (seulement(DECOMPOSER)) return T.rond(nombre(serie.nombre), nombre(serie.montre));
    if (seulement(COUVERTS)) return T.couverts[etat.porte === "chiffres" ? "rapporter" : etat.trajet === "regarde" && !fini() ? etat.porte : etat.porte === "manque" ? "chercherManque" : "chercher"];
    if (rangBille()) return T.billeRang(rang(serie.nombre));
    if (seulement(RANG)) return etat.porte === "place" ? T.canardDe : T.canard(rang(serie.nombre));
    if (seulement(MOITIES)) return T.moitie(nombre(serie.nombre));
    if (seulement(PARITE)) return T.parite(nombre(serie.nombre));
    if (seulement(DROITE)) return T[etat.porte](nombre(serie.nombre));
    if (seulement(DIZAINES)) return T.combienDedans[serie.cherche](nombre(serie.nombre));
    return window.MonBoulierHistoires[etat.langue][serie.facon][serie.histoire](...serie.termes);
  }
  // « 3 dizaines et 4 unités », ou dans l'autre ordre.
  function dizainesEtUnites(serie, dit = false) {
    const parties = [T[dit ? "dizainesDites" : "dizaines"](Math.floor(serie.nombre / 10)), T[dit ? "unitesDites" : "unites"](serie.nombre % 10)];
    return (serie.unitesDabord ? parties.reverse() : parties).join(T.etEntre);
  }
  // Un calcul en morceaux : 8 + 5 = ?, 3 × ? = 12. « null » est la case à trouver.
  function calcul() {
    const { termes: [a, b], trou, total } = etat.serie;
    const signe = { [AJOUTER]: "+", [ENLEVER]: "−", [TABLES]: "×" }[etat.activite];
    return trou ? [a, signe, null, "=", total] : [a, signe, b, "=", null];
  }
  const calculDit = (reponse) => calcul().slice(0, etat.serie.trou || reponse !== undefined ? 5 : 3).map((x) => (x === null ? reponse ?? T.combienTrou : typeof x === "number" ? mot(x) : T.dire[x])).join(" ");
  // La phrase qui conclut, en chiffres à l'écran et en lettres pour la voix ; vide quand le nombre suffit.
  function conclusion(nombre, rang) {
    const { nombre: n, montre, attendu, termes } = etat.serie;
    if (enFacons()) {
      const facon = etat.serie.trouvees.at(-1).map(nombre);
      const somme = (facon.length > 2 ? T.sontTrois : T.font)(...facon, nombre(n));
      if (etat.jour || M.aTrouver(etat.serie).length || !reussi()) return somme;
      return nombre === mot ? `${somme}. ${T.toutesTrouvees}` : T.toutesTrouvees; // la dernière façon est déjà écrite au-dessus
    }
    if (seulement(DECOMPOSER) || etat.porte === "manque") return T.font(nombre(montre), nombre(attendu), nombre(n));
    if (seulement(COUVERTS)) return T.couverts.juste(nombre === mot && n === 1 && etat.langue === "fr" ? "une" : nombre(n), n === 1);
    if (seulement(CACHEES)) return T.font(nombre(montre), nombre(attendu), nombre(etat.palier));
    if (seulement(CADRE)) { const plein = n > 10 ? 10 : 5; return n > plein && n % 10 ? T.font(nombre(plein), nombre(n - plein), nombre(n)) : ""; }
    if (seulement(MONTRER)) return etat.serie.parts.length > 1 ? T.font(...etat.serie.parts.map(nombre), nombre(attendu)) : "";
    if (seulement(DOUBLES)) return T.font(nombre(n), nombre(n), nombre(attendu));
    if (seulement(RANG)) return (rangBille() ? T.laBille : T.estLe)(rang(attendu));
    if (seulement(MOITIES)) return T.laMoitie(nombre(n), nombre(attendu));
    if (enColonnes()) return `${calculPose(nombre, nombre === mot ? T.dire[signePose()] : signePose())} ${nombre === mot ? T.dire["="] : "="} ${nombre(attendu)}`;
    if (operation()) return nombre === mot ? calculDit(mot(attendu)) : calcul().map((x) => x ?? attendu).join(" ");
    if (seulement(SIGNES)) return nombre === mot ? `${mot(termes[0])} ${T.dits[attendu]} ${mot(termes[1])}` : `${termes[0]} ${T.dits[attendu]} ${termes[1]}`;
    if (seulement(PARITE)) return T.estPair(nombre(n), attendu, nombre(Math.floor(n / 2)));
    if (seulement(RANGER)) return T.bienRange;
    if (seulement(DROITE) && etat.porte === "entre") return T.estEntre(nombre(n), nombre(attendu), nombre(attendu + 10));
    if (seulement(COMPARER) && sorte() === "autant") return n === 1 ? T.unDeChaque : T.autantDe(nombre(n));
    if (!seulement(PROBLEMES)) return "";
    if (etat.serie.facon === "etapes") return `${etape(nombre, 0)}${T.puis}${etape(nombre, 1)}`;
    if (etat.serie.facon === "cherche") return T.font(nombre(termes[0]), nombre(attendu), nombre(termes[1]));
    if (etat.serie.facon === "piste") return T.arrive(nombre(attendu));
    if (etat.serie.facon === "ecart") return T.dePlus(nombre === mot && etat.langue === "fr" && etat.serie.histoire < 3 ? mot(attendu).replace(/un$/, "une") : nombre(attendu)); // une bille, une perle, une mangue
    if (etat.serie.facon === "fois") return `${nombre(termes[0])} ${T.portesFois} ${nombre(termes[1])}${T.caFait}${nombre(attendu)}`;
    if (etat.serie.facon === "partage") return T.chacun(nombre(termes[0]), nombre(attendu));
    return (etat.serie.facon === "enleve" ? T.reste : T.font)(nombre(termes[0]), nombre(termes[1]), nombre(attendu));
  }

  // ---- Les écrans de choix, lus bouton après bouton ----

  const cible = (faire, valeur) => `[data-faire="${faire}"]${valeur === undefined ? "" : `[data-valeur="${valeur}"]`}`;
  const lectureClasse = () => [T.classe, ...T.classesDites.map((nom, c) => [nom, cible("classe", c)])];
  const lectureActivites = () => [T.quoi, ...(carteDuJour() ? [[T.jour.nom, cible("jour")]] : []), ...(aRefaire() ? [[`${T.aRefaire} : ${nomARefaire(aRefaire())}`, cible("refaireEtape")]] : []), ...groupes().map((m) => [T.menus[m], cible("menu", m)]), ...(niveauFini() ? lectureSuite() : [])];
  const lectureGroupe = () => [T.menus[etat.menu], ...activites().map((a) => [T.activites[a], cible("activite", a)])];
  const finie = (a) => C.finie(memoire.reponses(), memoire.evaluations(), etat.classe, etat.palier, a);
  const activites = () => M.activites(etat.palier, etat.menu, etat.classe);
  const portes = () => M.portes(etat.classe, etat.activite, etat.palier);
  const groupes = () => M.groupes(etat.palier, etat.classe);
  function titreDePorte(base, activite) {
    if (activite === CONTINUER && base === "dizaines") return T.parTas;
    if (activite === DECOMPOSER && base === "trois") return T.portes.troisRangees;
    if (activite === AJOUTER || activite === ENLEVER) return T.avec(base === "neuf" && grand() ? "neufSeul" : base, activite === AJOUTER) || T.portes[base === "dizaines" ? "desDizaines" : base];
    return T.portes[base] ?? "";
  }
  // Ces activités n'ont qu'une façon de jouer, sans nom : le choix est entre s'entraîner et l'évaluation.
  const SEULES = ["seul", "grandes"];
  // Le nom d'une porte, en une ou deux parties : « Juste après » + « sans le boulier ».
  function nomDePorte(p, activite = etat.activite) {
    const [base, sans] = p.split("-");
    if (SEULES.includes(base)) return [T.entrainer];
    if (p.startsWith("table-")) return [T.table(sans), ...(p.endsWith("-tete") ? [T.tete] : [])];
    const nom = titreDePorte(base, activite);
    if (sans === "tete") return [CACHEES, DOUBLES].includes(etat.activite) ? [T.tete] : [nom, T.tete];
    return sans === "cache" ? [nom, T.cache] : [nom];
  }
  // « Doigts et dés, Les doigts » ; l'activité seule quand elle n'a qu'une façon de jouer.
  const nomEtape = ({ activite, porte }) => (activite === FLASH ? T.vitesses[M.portes(etat.classe, activite, etat.palier).indexOf(porte)] : M.portes(etat.classe, activite, etat.palier).length > 1 ? nomDePorte(porte, activite)[0] : "");
  const nomARefaire = (x) => [T.activites[x.activite], nomEtape(x)].filter(Boolean).join(", ");
  const nomDit = (p) => { const [nom, sans] = nomDePorte(p); return sans ? `${nom}, ${sans.toLowerCase()}` : nom; };
  const nomDesEvaluations = () => (evaluations().length > 1 ? T.evaluations : T.evaluation);
  const nomEvaluation = (e) => T.nomsEvaluation[e.id] ?? nomDit(e.portes[0]);
  function lecturePortes() {
    const choix = etat.ecran === "evaluations";
    if (seulement(FLASH)) return [T.vitesse, ...portes().map((p, i) => [T.vitesses[i], cible("porte", p)]), ...(evaluations().length ? [[nomDesEvaluations(), cible("evaluations")]] : [])];
    if (choix) return [T.evaluationDe, ...evaluations().map((e) => [nomEvaluation(e), cible("annoncer", e.id)])];
    return [T.comment, ...portes().map((p) => [nomDit(p), cible("porte", p)]), ...(evaluations().length ? [[nomDesEvaluations(), cible("evaluations")]] : [])];
  }
  const lectureFete = () => { const { nom, faire } = grosBouton(); return [[nom, cible(faire)]]; };

  // ---- Les changements d'écran ----

  function aller(ecran) {
    window.clearTimeout(minuterie);
    if (etat.jour) { etat.palier = etat.jour.menu; if (ecran !== "jour") etat.jour = null; } // ses questions changent de palier
    etat.ecran = ecran;
    etat.serie = null;
    if (ecran !== "resultat" && ecran !== "annonce") etat.epreuve = null;
    etat.fete = false;
    etat.effacement = false;
    taire();
    dessiner();
  }
  const choixAFaire = () => portes().length > 1 || evaluations().length > 0;
  function ouvrir(activite) {
    etat.activite = activite;
    if (!choixAFaire()) { commencer(portes()[0]); return; }
    aller("portes");
    direSeul(...lecturePortes());
  }
  // « dabord » : les nombres ratés à une évaluation, par lesquels l'entraînement commence.
  function commencer(porte, dabord = []) {
    window.clearTimeout(minuterie);
    etat.ecran = "jeu";
    etat.epreuve = null;
    etat.porte = porte;
    const ici = [etat.classe, etat.activite, porte, etat.palier].join();
    etat.serie = seulement(COMPTER) || ecoute() ? null : M.nouvelleSerie(etat.palier, Math.random, { activite: etat.activite, porte, classe: etat.classe, avant: dernieres[ici], dabord, pieges: E.pieges(etat.classe, etat.palier, etat.activite, porte) });
    if (etat.serie) dernieres[ici] = etat.serie;
    preparer();
    lireLaQuestion();
  }
  function lireLaQuestion() {
    if (etat.porte === "oreille") dire(...(voixSeule() ? [consigne()] : []), ...enonce());
    else direSeul(...toutLEnonce());
    lancerClaps();
  }

  // ---- Le nombre du jour ----

  // Une seule par jour et par classe, gardée sur l'appareil : elle ne change pas en route. Ses réponses ne vont pas dans le bilan.
  const cartes = {};
  function carteDuJour() {
    const jour = J.numeroDuJour(new Date());
    const { classe } = etat;
    const gardee = memoire.carteDuJour(classe);
    const relue = J.depuis(gardee, classe);
    // La mémoire a raison : un autre appareil a pu avancer, ou un autre élève entrer. La même carte garde ses dessins.
    if (relue?.jour === jour && cartes[classe] && J.meme(cartes[classe], relue) && relue.cases.every((x, i) => x.etat === cartes[classe].cases[i].etat)) {
      Object.assign(cartes[classe], { revu: relue.revu, vus: relue.vus });
      return cartes[classe];
    }
    cartes[classe] = relue?.jour === jour ? relue : J.carte({ classe, evaluations: memoire.evaluations(), jour, garde: gardee });
    if (cartes[classe] && cartes[classe] !== relue) memoire.noterCarteDuJour(classe, J.garder(cartes[classe]));
    return cartes[classe];
  }
  // La carte est finie, mais l'enfant en veut une autre : le tirage continue là où il en est.
  function autreCarte() {
    const { classe } = etat;
    const neuve = J.carte({ classe, evaluations: memoire.evaluations(), jour: J.numeroDuJour(new Date()), garde: memoire.carteDuJour(classe) });
    if (!neuve) { aller("activites"); return; }
    cartes[classe] = neuve;
    memoire.noterCarteDuJour(classe, J.garder(neuve));
    aller("activites");
    ouvrirJour();
  }
  const titreDeCase = (c) => (typeof T.jour.cases[c.genre] === "function" ? T.jour.cases[c.genre](c) : T.jour.cases[c.genre]);
  // « Complète à » : 10, 20, 100, ou la dizaine d'après.
  const butDe = ({ questions: [[activite, , palier, k]] }) => (activite === CACHEES ? palier : Math.floor(k / 1000) + (k % 1000));
  function lectureJour(debut = true) {
    const c = etat.jour;
    if (J.finie(c)) return [T.jour.fini, [T.continuer, cible("finirJour")]];
    const i = J.prochaine(c);
    return [...(debut ? [J.connu(c) ? T.jour.dit(mot(c.nombre)) : T.jour.cherche] : []), [titreDeCase(c.cases[i]), cible("caseDuJour", i)]];
  }
  function ouvrirJour() {
    const c = carteDuJour();
    if (!c) return;
    c.menu = etat.palier; // le palier choisi au menu, à retrouver en sortant
    etat.jour = c;
    aller("jour");
    direSeul(...lectureJour());
  }
  function ouvrirCase(i) {
    const c = etat.jour;
    if (c.cases[i].etat || (i > 0 && !J.connu(c))) return;
    c.ici = i;
    const question = c.cases[i].questions[c.cases[i].etape];
    [etat.activite, etat.porte, etat.palier] = question;
    etat.ecran = "jeu";
    etat.epreuve = null;
    etat.sansBoulier = false;
    etat.serie = J.question(c, question);
    preparer();
    lireLaQuestion();
  }
  const suivreCarte = () => J.actualiser(etat.jour, J.depuis(memoire.carteDuJour(etat.jour.classe), etat.jour.classe));
  // La réponse se pose sur la carte, puis la case d'après se propose.
  function suivreCase() {
    const c = etat.jour;
    const faite = c.cases[c.ici];
    if (enFacons()) faite.facon = etat.serie.trouvees.at(-1);
    if (seulement(MANUSCRIT) && reussi()) faite.encre = etat.encre;
    const cherchait = !J.connu(c);
    // Pendant la question, un autre appareil a pu passer à une autre carte, ou le professeur tout remettre à zéro : celle-ci
    // se ferme sans rien écrire. Et la case a pu être finie ailleurs : elle ne se compte pas deux fois.
    if (!suivreCarte()) { aller("activites"); return; }
    if (!faite.etat) {
      const lisible = etat.serie.etat !== "refait";
      if (J.avancer(c, lisible ? reussi() : null)) { ouvrirCase(c.ici); return; }
      memoire.noterCarteDuJour(c.classe, J.garder(c), lisible || faite.rate ? `${faite.genre}|${c.palier}` : null);
    }
    aller("jour");
    if (J.finie(c)) sonner();
    direSeul(...lectureJour(cherchait));
  }

  // Le contenu d'une case, comme sur la carte en papier : vide avant, rempli après.
  function dansLaCase(c) {
    const { nombre: n, palier } = etat.jour;
    const fait = c.etat !== "";
    const su = J.connu(etat.jour);
    const [[, , p, k]] = c.questions;
    const N = su ? n : "?";
    const boite = (x, cherche = true) => `<i class="${cherche ? (fait ? "trouve" : "vide") : ""}">${cherche && !fait ? "?" : x}</i>`;
    const ligne = (...morceaux) => `<span class="calcul-jour">${morceaux.join("")}</span>`;
    // Les phrases de la grande section n'ont ni +, ni = : « 7 et 3, c’est 10 ».
    const somme = (a, b, t) => (etat.classe === 0 ? ligne(a, T.etEntre, b, T.caFait, t) : ligne(a, " + ", b, " = ", t));
    const billes = (rangees) => {
      const petit = rangees.length > 2;
      const ecart = petit ? 9.4 : 14;
      return `<svg class="billes-jour${petit ? " cent" : ""}" viewBox="0 0 112 ${rangees.length * ecart}" aria-hidden="true">${rangees.map((x, r) => vraieRangee(x, (r + 0.5) * ecart, 9, 112, r >= 5)).join("")}</svg>`;
    };
    switch (c.genre) {
      case "construire": return billes(M.ranger(fait ? n : 0, palier));
      case "flash": return fait ? billes(M.ranger(n, palier)) : `<span class="image-jour">${dessin(FLASH)}</span>`;
      case "claps": return `<span class="claps-jour">${MAINS_QUI_CLAQUENT}${boite(n)}</span>`;
      case "doigts":
      case "des": return `<span class="mains-jour">${J.question(etat.jour, c.questions[0]).images.map((x) => (c.genre === "des" ? unDe(x) : uneMain(x))).join("")}</span>`;
      case "etapes": {
        if (!fait) return `<span class="image-jour">${dessin(PROBLEMES)}</span>`;
        const { termes: [a, b, d], gestes } = J.question(etat.jour, c.questions[0]);
        const signe = (g) => (g === "+" ? " + " : " − ");
        return ligne(a, signe(gestes[0]), b, signe(gestes[1]), d, " = ", boite(n));
      }
      case "posee":
      case "retrait":
      case "table": return ligne(J.question(etat.jour, c.questions[0]).termes.join({ posee: " + ", retrait: " − ", table: " × " }[c.genre]), " = ", boite(n));
      case "lire": return billes(M.ranger(n, palier));
      case "autrement": return billes(fait ? c.facon ?? M.aTrouver(J.question(etat.jour, c.questions[0]))[0] : [0, 0]);
      case "cadre": return cadresDe(fait ? M.ranger(n, p) : M.ranger(0, p));
      case "ecrire": return `<span class="ecrit-jour">${[...String(n)].map((x, i) => `<svg viewBox="0 0 100 140" aria-hidden="true">${!fait ? "" : c.encre?.[i].length ? c.encre[i].map((t) => `<polyline points="${lignePoints(t)}"/>`).join("") : TRACES[x].map((d) => `<path d="${d}"/>`).join("")}</svg>`).slice(0, su ? 3 : 1).join("")}</span>`;
      case "completer": return somme(N, boite(butDe(c) - n), butDe(c));
      case "voisins": return ligne(boite(n - 1), boite(N, false), boite(n + 1));
      case "dixautour": return ligne(boite(n - 10), boite(N, false), boite(n + 10));
      case "suite": return ligne(boite(N, false), boite(su ? n + 1 : "?", false), boite(su ? n + 2 : "?", false), boite(n + 3));
      case "plus": return somme(N, k % 1000, boite(n + (k % 1000)));
      case "moins": return ligne(N, " − ", k % 1000, " = ", boite(n - (k % 1000)));
      case "parite": return ligne(boite(N, false), boite(T.pair[n % 2]));
      case "probleme": {
        const { termes: [a, b], attendu } = J.question(etat.jour, c.questions[0]);
        if (!fait) return `<span class="image-jour">${dessin(PROBLEMES)}</span>`;
        return etat.classe === 0 ? `<span class="calcul-jour phrase-jour"><i class="trouve">${T.reste(a, b, attendu)}</i></span>` : ligne(a, " − ", b, " = ", boite(attendu));
      }
      case "comparer": {
        const { paire, termes, attendu } = J.question(etat.jour, c.questions[0]);
        if (termes) return ligne(boite(N, false), boite(["&lt;", "=", "&gt;"][attendu]), boite(su ? termes[1] : "?", false));
        return `<span class="calcul-jour petites-billes">${su ? paire.map((x) => `<i class="${!fait ? "" : x === attendu ? "trouve" : "autre"}"><svg viewBox="0 0 112 10" aria-hidden="true">${vraieRangee(x, 5, 9, 112)}</svg></i>`).join("") : boite("?")}</span>`;
      }
      case "double": return somme(N, N, boite(2 * n));
      case "moitie": return somme(boite(n / 2), boite(n / 2), N);
      case "partage": { const a = k % 1000; return `<span class="rond-jour"><svg viewBox="0 0 46 29" aria-hidden="true"><path d="M19 11L9 21M27 11L37 21" stroke="#16304f" stroke-width=".8"/></svg><i class="tout">${N}</i><i>${su ? a : "?"}</i>${boite(n - a)}</span>`; }
      case "dizaines": {
        // « 1 dizaine », « 0 unité » ; en anglais, « 1 ten », « 0 ones ».
        const place = (x, i) => boite(x) + `<span>${fait && (x === 1 || (x === 0 && etat.langue === "fr")) ? T.places[i].slice(0, -1) : T.places[i]}</span>`;
        return `<span class="calcul-jour deux-lignes">${place(Math.floor(n / 10), 1)}${place(n % 10, 2)}</span>`;
      }
      case "lettres": return ligne(boite(mot(n)));
      default: { // la ligne
        const debut = palier <= 10 ? 0 : Math.floor(n / 10) * 10;
        const x = (i) => 8 + 9 * i;
        return `<svg class="ligne-jour" viewBox="0 0 106 34" aria-hidden="true"><path d="M3 19h98M97 15l5 4-5 4" fill="none" stroke="#16304f" stroke-width="1.200"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${x(i)} ${i % 5 ? 16.500 : 15}v${i % 5 ? 5 : 8}" stroke="#16304f" stroke-width="1"/>`).join("")}${su ? [0, 10].filter((i) => !fait || Math.abs(n - debut - i) !== 1).map((i) => `<text x="${x(i)}" y="32" text-anchor="middle">${debut + i}</text>`).join("") : ""}${fait ? `<text class="trouve" x="${x(n - debut)}" y="32" text-anchor="middle">${n}</text><path d="M${x(n - debut)} 3v9M${x(n - debut) - 3} 9l3 4 3-4" fill="none" stroke="#f58220" stroke-width="1.800"/>` : ""}</svg>`;
      }
    }
  }
  function ecranJour() {
    const c = etat.jour;
    const suivante = J.prochaine(c);
    const cases = c.cases.map((x, i) => {
      const ouverte = !x.etat && (i === 0 || J.connu(c));
      const dedans = `<b>${lier(titreDeCase(x))}</b><span class="dans">${dansLaCase(x)}</span>${coche(x.etat === "juste")}`;
      return ouverte ? `<button class="case-jour${i === suivante ? " prochaine" : ""}" data-faire="caseDuJour" data-valeur="${i}">${dedans}</button>` : `<div class="case-jour${x.etat ? " faite" : " attend"}">${dedans}</div>`;
    }).join("");
    const pied = J.finie(c) ? `<div class="pied-jour">${reussite("")}<button class="action clair" data-faire="autreCarte">${T.jour.autre}</button><button class="action suivant" data-faire="finirJour">${T.continuer}${trait(FLECHE_SUITE, 30, 3.5)}</button></div>` : "";
    return `<main class="ecran jour"><div class="carte-jour">${cases}<div class="centre-jour"><small>${T.jour.nom}</small><strong>${J.connu(c) ? c.nombre : "?"}</strong></div></div>${pied}</main>`;
  }

  // Le cadre à dix cases : deux lignes de cinq. Toucher une case remplit jusqu'à elle, comme on pousse des billes.
  const cadresDe = (rangees, touche = false) => `<span class="cadres-jour">${rangees.map((n, r) => `<span>${Array.from({ length: 10 }, (_, i) => {
    const jeton = i < n ? `<i class="${i < 5 ? "r" : ""}"></i>` : "";
    return touche ? `<button data-faire="jeton" data-valeur="${10 * r + i}" aria-label="${T.jour.jeton}${10 * r + i + 1}">${jeton}</button>` : `<span>${jeton}</span>`;
  }).join("")}</span>`).join("")}</span>`;
  const leCadre = () => `<div class="grand-cadre">${cadresDe(etat.rangees, !fini())}</div>`;
  function poserJeton(i) {
    if (fini()) return;
    const n = M.somme(etat.rangees);
    etat.rangees = M.ranger(i >= n ? i + 1 : i, etat.palier);
    if (etat.serie.etat === "encore") etat.serie.etat = "cherche";
    dessiner();
  }

  // ---- Le niveau d'après ----

  const niveauFini = () => N.fini(memoire.evaluations(), memoire.reponses(), etat.classe, etat.palier);
  // Au bout du CE1, l'élève suivi retrouve les applis choisies par son professeur ; les autres, Défi tables.
  function boutonSuite(classe) {
    const vers = N.suite(memoire.evaluations(), memoire.reponses(), etat.classe, etat.palier);
    const fleche = trait(FLECHE_SUITE, 36, 3.5);
    if (vers) {
      const ou = `${vers.classe === etat.classe ? "" : `${T.classes[vers.classe]}, `}${T.jusqua}${vers.palier}`;
      return `<button class="${classe}" data-faire="passerSuite"><span>${T.passer}<small>${ou}</small></span>${fleche}</button>`;
    }
    const [adresse, nom] = memoire.deMonEspace() ? [memoire.adresseEspace(), T.espace] : ["/outils/calcul_mental/defi_tables.html", T.defiTables];
    return `<a class="${classe}" href="${adresse}" data-faire="partirAilleurs"><span>${T.passer}<small>${nom}</small></span>${fleche}</a>`;
  }
  function lectureSuite() {
    const vers = N.suite(memoire.evaluations(), memoire.reponses(), etat.classe, etat.palier);
    if (!vers) return [[`${T.passer} : ${memoire.deMonEspace() ? T.espace : T.defiTables}`, cible("partirAilleurs")]];
    const classe = vers.classe === etat.classe ? "" : `${T.classesDites[vers.classe]}, `;
    return [[`${T.passer} : ${classe}${T.jusqua}${mot(vers.palier)}`, cible("passerSuite")]];
  }
  const lectureNiveau = () => [T.bravo, T.toutReussi(mot(etat.palier)), ...lectureSuite()];
  function ecranNiveau() {
    const boules = Array.from({ length: 10 }, (_, i) => `<i class="${i < 5 ? "r" : ""}"></i>`).join("");
    return `<main class="ecran resultat niveau"><div class="titre"><span class="grande-coche">${trait(COCHE, 62, 4.5)}</span><h1>${T.bravo}</h1>${boutonVoix("direNiveau")}</div>
      <div class="boules">${boules}</div><p>${T.toutReussi(etat.palier)}</p>
      <div class="choix">${boutonSuite("action suivant passer")}<button class="action clair" data-faire="maison">${T.rester}</button></div></main>`;
  }
  function montrerNiveau() {
    aller("niveau");
    direSeul(...lectureNiveau());
  }

  // ---- L'évaluation ----

  const enPause = {}; // les évaluations arrivées à la pause, pour les reprendre où l'on en est tant que l'appli reste ouverte
  const ouEnEst = (e) => [e.id, e.classe, e.palier].join();

  function choisirEvaluation() {
    if (evaluations().length === 1) { annoncer(evaluations()[0].id); return; }
    aller("evaluations");
    direSeul(...lecturePortes());
  }
  // La règle se dit avant de commencer : dix questions, un seul essai, huit bonnes réponses.
  function annoncer(id) {
    const e = evaluations().find((x) => x.id === id);
    const epreuve = enPause[ouEnEst(e)] || { e, questions: E.tirer(e, E.derniere(memoire.evaluations(), e)?.q), faites: [], vue: null, revue: false, depuis: 0 };
    etat.epreuve = epreuve;
    aller("annonce");
    direSeul(...lectureAnnonce());
  }
  const lectureAnnonce = () => {
    const { questions, faites } = etat.epreuve;
    return [...(faites.length ? [T.moitieFaite(mot(questions.length - faites.length))] : [T.evaluation, T.enUnEssai(mot(questions.length)), T.ilFaut(mot(E.REGLE.valide))]), [faites.length ? T.continuer : T.commencer, cible("poserQuestion")]];
  };
  function ecranAnnonce() {
    const { e, questions, faites } = etat.epreuve;
    const reste = questions.length - faites.length;
    const [titre, regle] = faites.length ? [T.moitieFaite(reste), ""] : [T.activites[e.activite] + (evaluations().length > 1 ? ` : ${nomEvaluation(e)}` : ""), `<p>${T.enUnEssai(questions.length)}. ${T.ilFaut(E.REGLE.valide)}.</p>`];
    return `<main class="ecran resultat annonce"><div class="titre"><h1>${titre}</h1>${boutonVoix("direAnnonce")}</div>
      <span class="image">${feuille(14)}</span><div class="notes">${questions.map((_, i) => `<i class="${i < faites.length ? "fait" : ""}"></i>`).join("")}</div>${regle}
      <div class="choix"><button class="action suivant" data-faire="poserQuestion">${faites.length ? T.continuer : T.commencer}${trait(FLECHE_SUITE, 30, 3.5)}</button></div></main>`;
  }
  function poserQuestion() {
    const { questions, faites } = etat.epreuve;
    const avant = etat.ecran === "jeu" ? etat.porte : "";
    etat.ecran = "jeu";
    etat.serie = questions[faites.length];
    etat.porte = etat.serie.porte;
    if (enColonnes()) etat.serie.etape = sorte() === "aposer" ? "place" : "u"; // quittée en route, elle se reprend du début
    etat.sansBoulier = seCache();
    etat.epreuve.depuis = Date.now();
    preparer();
    // La consigne entière quand elle change ; sinon seulement la question.
    if (avant !== etat.porte) lireLaQuestion();
    else if (etat.porte === "oreille") dire(...enonce());
    else { direSeul(...enonce()); lancerClaps(); }
  }
  function repondreEvaluation(valeur, juste = true) {
    const { serie, epreuve } = etat;
    if (Date.now() - epreuve.depuis < 500) return; // un double toucher ne répond pas à la question d'après
    const resultat = seulement(RANGER) ? M.toucherCarte(serie, valeur) : M.repondre(serie, juste ? valeur : -1);
    if (resultat === "suite") { direSeul(mot(valeur)); dessiner(); return; }
    epreuve.faites.push({ serie, ligne: E.ligne(serie, resultat === "juste" ? null : valeur) });
    const { e, faites, questions } = epreuve;
    if (faites.length === e.pause) { enPause[ouEnEst(e)] = epreuve; annoncer(e.id); return; }
    if (faites.length < questions.length) { poserQuestion(); return; }
    delete enPause[ouEnEst(e)];
    epreuve.bilan = { t: Date.now(), c: e.classe, p: e.palier, e: e.id, s: E.REGLE.valide, q: faites.map((f) => f.ligne) };
    const dejaFini = niveauFini();
    memoire.noterEvaluation(epreuve.bilan);
    epreuve.finitNiveau = !dejaFini && niveauFini();
    aller("resultat");
    if (E.reussie(epreuve.bilan)) sonner();
    direSeul(...lectureResultat());
  }
  const erreurs = () => etat.epreuve.faites.filter((f) => f.ligne.r !== null);
  // Réussie : la suite. Ratée : d'abord revoir ses erreurs, puis s'entraîner en commençant par elles.
  function boutonsResultat() {
    const voir = { nom: T.voirErreurs, faire: "erreurs" };
    if (E.reussie(etat.epreuve.bilan)) {
      // Une autre évaluation suit : l'enfant peut souffler, l'activité reprendra là.
      const suite = etat.epreuve.finitNiveau ? {} : C.apresEvaluation(memoire.reponses(), memoire.evaluations(), etat.epreuve.e);
      return [{ nom: T.suivant, faire: "apresEvaluation", fleche: true }, ...(erreurs().length ? [voir] : []), ...(suite.evaluer && !suite.menu ? [{ nom: T.plusTard, faire: "maison" }] : [])];
    }
    const entrainer = { nom: T.entrainer, faire: "revoirErreurs", fleche: true };
    return etat.epreuve.revue ? [entrainer, voir] : [voir, entrainer];
  }
  function lectureResultat() {
    const { bilan } = etat.epreuve;
    const [gros] = boutonsResultat();
    return [E.reussie(bilan) ? T.valide : T.pasEncore, T.sur(mot(E.note(bilan)), mot(bilan.q.length)), [gros.nom, cible(gros.faire)]];
  }
  // Une erreur se revoit avec la bonne réponse sur le boulier, comme à l'entraînement.
  function revoir(i) {
    const { serie, ligne } = erreurs()[i];
    etat.ecran = "jeu";
    etat.epreuve.vue = i;
    etat.serie = serie;
    etat.porte = serie.porte;
    serie.etat = "montre";
    if (seulement(RANGER)) serie.poses = serie.ordre.length;
    preparer();
    etat.flash = "";
    etat.ratees = [ligne.r];
    etat.rangees = M.plateau(serie, true);
    dessiner();
    direSeul(conclusion(mot, (n) => M.rang(n, etat.langue)) || T.montre + mot(serie.attendu));
  }
  function revoirSuivante() {
    if (etat.epreuve.vue + 1 < erreurs().length) { revoir(etat.epreuve.vue + 1); return; }
    etat.epreuve.revue = true;
    quitterRevoir();
  }
  function quitterRevoir() {
    etat.epreuve.vue = null;
    aller("resultat");
    if (etat.epreuve.revue) { const [gros] = boutonsResultat(); direSeul([gros.nom, cible(gros.faire)]); }
  }
  function revoirErreurs() {
    const { porte, dabord } = E.aRevoir(etat.epreuve.bilan);
    commencer(porte, dabord);
  }
  // Le palier d'après s'ouvre tout seul ; à la fin de la classe, un écran le fête et laisse le choix.
  const memeClasse = () => N.suite(memoire.evaluations(), memoire.reponses(), etat.classe, etat.palier)?.classe === etat.classe;
  // Suivre le chemin (chemin.js) : une façon de jouer, une évaluation, une autre activité, ou le niveau d'après.
  function suivre({ menu = etat.menu, activite = etat.activite, porte, evaluer, niveau, demain }) {
    if (demain) { aller("activites"); return; }
    if (niveau) { if (memeClasse()) FAIRE.passerSuite(); else montrerNiveau(); return; }
    Object.assign(etat, { menu, activite });
    if (evaluer) annoncer(evaluer.id); else FAIRE.versPorte(porte);
  }
  function ecranResultat() {
    const { faites, bilan } = etat.epreuve;
    const reussi = E.reussie(bilan);
    // Un nombre raté se montre ; un calcul aussi. Pour comparer ou ranger, la case reste vide : tout est dans « Voir mes erreurs ».
    const rate = ({ ligne }) => ([DECOMPOSER, COUVERTS].includes(etat.activite) ? ligne.n : E.ecrite(bilan, ligne) ? ([AJOUTER, ENLEVER, TABLES, MOITIES, DOUBLES, COLONNES, RETRAIT].includes(etat.activite) ? `<small>${E.ecrite(bilan, ligne)}</small>` : "") : seulement(PARITE) ? ligne.k : seulement(PROBLEMES) ? "" : ligne.n);
    return `<main class="ecran resultat"><div class="titre">${reussi ? `<span class="grande-coche">${trait(COCHE, 62, 4.5)}</span>` : ""}<h1>${reussi ? T.valide : T.pasEncore}</h1>${boutonVoix("direResultat")}</div>
      <div class="notes">${faites.map((f) => (f.ligne.r === null ? `<i class="oui">${trait(COCHE, 34, 4.5)}</i>` : `<i class="non${String(rate(f)).startsWith("<small>") ? " calcul" : ""}">${rate(f)}</i>`)).join("")}</div><p class="note-sur">${T.sur(`<b>${E.note(bilan)}</b>`, faites.length)}</p>
      <div class="choix">${boutonsResultat().map((b, i) => `<button class="action ${i ? "clair" : "suivant"}" data-faire="${b.faire}">${b.nom}${b.fleche && !i ? trait(FLECHE_SUITE, 30, 3.5) : ""}</button>`).join("")}</div></main>`;
  }
  const toutLEnonce = () => [...(enonceSeul() ? [] : [consigne()]), ...enonce()];
  // Ce qui se dit à chaque question, en plus de la consigne du début.
  function enonce() {
    if (enColonnes()) { const dit = calculPose(mot, T.dire[signePose()]); return etat.serie.etape === "place" ? [T.pose(dit)] : [dit, colonneDite()]; }
    if (enonceSeul()) return [phraseEnonce(seulement(PROBLEMES) ? (n) => n : mot, (n) => M.rang(n, etat.langue))];
    if (seulement(SUITE)) return ecoute() ? [] : etat.serie.bande.map((n) => [mot(n), cible("dansBande", n)]);
    if (seulement(TRACER)) return [mot(etat.serie.nombre)];
    if (operation()) return [calculDit()];
    if (seulement(DOUBLES)) return [`${mot(etat.serie.nombre)} ${T.etEntre.trim()} ${mot(etat.serie.nombre)}`];
    if (seulement(SIGNES)) return etat.serie.termes.map(mot);
    if (seulement(DIZAINES)) return [dizainesEtUnites(etat.serie, true)];
    if (etat.porte === "oreille") return [mot(etat.serie.nombre)];
    if (seulement(VOISIN)) return [mot(etat.serie.montre)];
    return [];
  }
  function preparer() {
    window.clearTimeout(minuterie);
    prise = plume = trace = null; // un doigt resté posé n'agit pas sur la question d'après
    etat.tape = "";
    etat.pose = enColonnes() ? poseVide() : null;
    etat.ratees = [];
    etat.rate = 0;
    etat.encre = seulement(MANUSCRIT) ? [...String(etat.serie.nombre)].map(() => []) : [];
    etat.doutes = 0;
    etat.avis = "";
    etat.defi = null;
    etat.fete = false;
    etat.flash = seulement(FLASH) ? "pret" : "";
    partir();
    etat.rangees = etat.serie ? M.plateau(etat.serie) : M.ranger(0, etat.palier);
    dessiner();
  }
  // La table : on regarde (« regarde »), on va au tiroir (« tiroir »), et après une erreur on voit ce qu'on a rapporté (« retour »).
  function partir() {
    etat.trajet = !seulement(COUVERTS) ? "" : etat.porte === "chiffres" ? "tiroir" : "regarde";
    etat.prises = [];
  }
  function allerAuTiroir() {
    etat.trajet = "tiroir";
    direSeul(consigne());
    dessiner();
  }
  function recommencer() {
    partir();
    etat.serie.etat = "cherche";
    direSeul(consigne());
    dessiner();
  }
  // On prend une cuillère, ou on la repose : on peut se corriger avant de revenir.
  function prendre(i) {
    if (etat.trajet !== "tiroir" || fini()) return;
    etat.prises = etat.prises.includes(i) ? etat.prises.filter((x) => x !== i) : [...etat.prises, i];
    dessiner();
  }
  // Je décompose : une façon déjà trouvée, ou une rangée vide, se refait sans compter d'erreur.
  function essayerFacon() {
    const { serie } = etat;
    const facon = [...etat.rangees];
    const resultat = M.essayerFacon(serie, facon);
    if (resultat !== "vide" && resultat !== "deja") return resultat;
    etat.avis = resultat === "vide" ? T.rangeeVide : T.dejaTrouvee;
    direSeul(etat.avis);
    dessiner();
    return null;
  }
  function questionSuivante() {
    if (etat.jour) { suivreCase(); return; }
    M.questionSuivante(etat.serie);
    preparer();
    if (etat.porte === "oreille") dire(...enonce());
    else direSeul(...enonce());
    lancerClaps();
    if (seulement(FLASH)) montrerFlash();
  }
  function montrerFlash() {
    window.clearTimeout(minuterie);
    // Le rideau reste juste le temps que les billes finissent de glisser derrière lui (0,22 s).
    etat.flash = "attente";
    etat.tape = "";
    dessiner();
    minuterie = window.setTimeout(() => {
      etat.flash = "montre";
      dessiner();
      minuterie = window.setTimeout(() => { etat.flash = "cache"; dessiner(); }, M.secondesFlash(etat.porte) * 1000);
    }, 280);
  }
  // Le bravo laisse d'abord voir la réponse sur le boulier.
  function feter() {
    minuterie = window.setTimeout(() => { etat.fete = true; dessiner(); if (voixSeule()) ajouterParoles(...lectureFete()); }, 1300);
  }
  // La grande section : dix premières réponses assez justes, et la coche est gagnée ; elle se garde comme une évaluation réussie.
  function acquerir(palier, activite) {
    if (etat.classe === 0) for (const e of C.gagnees(memoire.reponses(), memoire.evaluations(), 0, palier, activite)) memoire.noterEvaluation(e);
  }
  const revient = (m) => C.aRevenir(memoire.reponses(), memoire.evaluations(), etat.classe, etat.palier, etat.activite, m);
  const aRefaire = () => (niveauFini() ? undefined : C.aRefaire(memoire.reponses(), memoire.evaluations(), etat.classe, etat.palier)[0]);
  const contexte = () => ({ c: etat.classe, a: etat.activite, m: etat.porte + (seCache() && etat.sansBoulier ? "-tete" : "") });
  function repondre(valeur, juste) {
    if (!etat.serie || fini() || (etat.flash && etat.flash !== "cache")) return;
    if (evalue()) { repondreEvaluation(valeur, juste); return; }
    if (Date.now() - etat.rate < 600) return; // un double toucher ne prend pas les deux essais
    const { serie } = etat;
    const { essais } = serie;
    const resultat = enFacons() ? essayerFacon() : seulement(RANGER) ? M.toucherCarte(serie, valeur) : enColonnes() ? M.verifierColonne(serie, etat.pose) : M.repondre(serie, valeur);
    if (resultat === null) return;
    if (resultat === "suite" && enColonnes()) { colonneSuivante(); return; }
    if (enColonnes() && resultat === "encore" && serie.essais === essais && !serie.aide) { effacerColonne(); direSeul(T.encore, aidePose()); dessiner(); return; } // mal recopié
    if (resultat === "suite") { etat.ratees = []; direSeul(mot(valeur)); dessiner(); return; }
    if (!serie.aide && !etat.jour) { memoire.noterReponse(serie, contexte(), valeur); acquerir(etat.palier, etat.activite); }
    etat.tape = "";
    if (resultat !== "encore") etat.avis = "";
    if (resultat === "encore") {
      etat.rate = Date.now();
      etat.ratees.push(valeur);
      if (seulement(COUVERTS)) etat.trajet = "retour";
      // Ce que l'appli a lu s'entend toujours : l'enfant qui écrit ne lit pas forcément.
      if (enColonnes()) {
        // Le boulier montre le regroupement : dix unités remplissent une rangée.
        if (serie.etape === "u" || seulement(RETRAIT)) etat.rangees = M.plateauPose(serie, seulement(COLONNES));
        etat.pose.casseeAvant = cassee();
        effacerColonne();
      }
      if (seulement(MANUSCRIT)) direAvis(); else direSeul(T.encore, ...(coupDePouce(mot) ? [coupDePouce(mot)] : []));
      lancerClaps(); // on ne peut pas recompter un son : il rejoue
    } else {
      etat.rangees = M.plateau(serie, true);
      etat.flash = "";
      const fin = conclusion(mot, (n) => M.rang(n, etat.langue));
      const phrase = fin || mot(serie.attendu);
      const reponse = dejaEntendu() ? [] : [phrase]; // la coche et le son disent déjà que c'est bon
      if (reussi()) sonner();
      if (resultat === "montre") direSeul(fin || T.montre + phrase);
      else if (M.estBravo(serie)) direSeul(...reponse, T.bravo, mot(serie.bonnes) + T.bonnes, ...(revient(contexte().m) ? [T.autreJour] : []));
      else direSeul(...reponse, ...(defiPossible() ? [[T.defiDit(M.pousseesMini(serie.nombre)), cible("essayerDefi")]] : []));
    }
    dessiner();
    if (M.estBravo(serie)) feter();
  }
  // J'écris, après trois écritures illisibles : la réponse se montre, puis « À toi ! » : l'enfant la refait. Rien ne compte.
  function aider() {
    if (!etat.serie || fini()) return;
    window.clearTimeout(minuterie);
    if (!etat.serie.aide && !etat.jour) memoire.noterAide(etat.serie, contexte());
    M.aider(etat.serie);
    etat.tape = "";
    etat.avis = "";
    etat.flash = "";
    etat.rangees = M.plateau(etat.serie, true);
    direSeul(conclusion(mot, (n) => M.rang(n, etat.langue)) || T.montre + mot(etat.serie.attendu), [T.aToi, cible("action")]);
    dessiner();
  }
  function refaire() {
    M.refaire(etat.serie);
    etat.ratees = [];
    etat.encre = etat.encre.map(() => []);
    etat.flash = seulement(FLASH) ? "cache" : "";
    etat.rangees = M.plateau(etat.serie);
    if (enonceSeul() || etat.porte === "oreille") direSeul(...enonce()); else taire();
    dessiner();
  }

  // Je construis : le nombre est bon, mais en beaucoup de poussées. On demande alors de prendre
  // le paquet d'un coup. Rien n'est noté.
  const defiPossible = () => seulement(CONSTRUIRE) && etat.serie.etat === "juste" && !M.estBravo(etat.serie) && !etat.defi
    && etat.serie.poussees > M.pousseesMini(etat.serie.nombre);
  // Pas de « Suivant » tant qu'il reste trop de poussées. Dès le premier raté, le boulier montre où pousser ;
  // après deux ratés, « Suivant » revient : personne ne reste coincé.
  const defiAFaire = () => defiPossible() || (etat.defi && etat.defi.etat !== "gagne" && etat.defi.ratees < 2);
  function essayerDefi() {
    if (!defiPossible()) return;
    const { nombre } = etat.serie;
    etat.defi = { mini: M.pousseesMini(nombre), faites: 0, ratees: 0, etat: "cherche" };
    etat.rangees = M.ranger(0, etat.palier);
    direSeul(T.defiFais(nombre, etat.defi.mini));
    dessiner();
  }
  function suivreDefi() {
    const { defi } = etat;
    defi.faites += 1;
    if (M.somme(etat.rangees) === etat.serie.nombre) {
      defi.etat = "gagne";
      sonner();
      taire();
    } else if (defi.faites === defi.mini) {
      defi.etat = "rate";
      defi.ratees += 1;
      direSeul(T.defiRate);
      minuterie = window.setTimeout(() => {
        etat.rangees = M.ranger(0, etat.palier);
        Object.assign(defi, { etat: "cherche", faites: 0 });
        dessiner();
      }, 1200);
    }
  }
  const messageDefi = () => (etat.defi.etat === "gagne" ? reussite(T.defiGagne(etat.defi.mini)) : `<div class="message${etat.defi.etat === "rate" ? " encore" : ""}">${etat.defi.etat === "rate" ? T.defiRate : T.defiFais(etat.serie.nombre, etat.defi.mini)}</div>`);

  // ---- L'addition posée ----
  const lireCase = (c) => (/^\d/.test(c) ? etat.pose.lignes[c[0]][c[1]] : etat.pose[c]);
  const ecrireCase = (c, x) => { if (/^\d/.test(c)) etat.pose.lignes[c[0]][c[1]] = x; else etat.pose[c] = x; };
  // Les cases où l'on écrit à cette étape. Pendant une évaluation, on peut encore corriger les précédentes.
  function casesOuvertes() {
    const { etape, termes } = etat.serie;
    const places = termes.flatMap((_, i) => [`${i}0`, `${i}1`]);
    const avant = evalue() ? [...(sorte() === "aposer" ? places : []), "u", "r"] : [];
    return fini() ? [] : etape === "place" ? places : etape === "u" ? [...(evalue() && sorte() === "aposer" ? places : []), "u", "r"] : [...avant, "d"];
  }
  // Après un chiffre, la case d'après : la dizaine puis l'unité d'un nombre ; l'unité du résultat puis la retenue.
  function ecrireChiffre(x) {
    const { ici } = etat.pose;
    if (!casesOuvertes().includes(ici)) return;
    if (etat.serie.etat === "encore") etat.serie.etat = "cherche";
    ecrireCase(ici, x);
    if (x === "") return;
    if (/^\d0$/.test(ici)) etat.pose.ici = `${ici[0]}1`;
    else if (/^\d1$/.test(ici)) etat.pose.ici = etat.serie.etape === "place" ? "" : etat.serie.etape;
    else if (ici === "u" && seulement(COLONNES)) etat.pose.ici = "r";
    else if (ici === "r" && seulement(RETRAIT) && etat.pose.u === "") etat.pose.ici = "u"; // la dizaine cassée, puis le calcul
  }
  function effacerColonne() {
    const { etape } = etat.serie;
    if (etape === "place") etat.pose.lignes = etat.pose.lignes.map(() => ["", ""]);
    else if (etape === "u") etat.pose.u = etat.pose.r = "";
    else etat.pose.d = "";
    etat.pose.ici = etape === "place" ? "" : etape;
  }
  function colonneSuivante() {
    const { serie, pose } = etat;
    // Pendant l'évaluation, ce qui est écrit reste : jugerPose le regarde à la fin.
    if (!evalue() && (pose.r === "0" || (seulement(RETRAIT) && !cassee()))) pose.r = "";
    pose.ici = serie.etape;
    etat.rangees = M.plateauPose(serie);
    direSeul(colonneDite());
    dessiner();
  }
  // Un problème en deux étapes : « 15 − 4 = 11 », puis « 11 + 3 = 14 ». Après une erreur, la première seulement.
  function etape(nombre, i) {
    const { termes, gestes, milieu, attendu } = etat.serie;
    const signe = (s) => (nombre === mot ? T.dire[s] : s);
    const [depart, arrivee] = i ? [milieu, attendu] : [termes[0], milieu];
    const calcul = [nombre(depart), signe(gestes[i] === "+" ? "+" : "−"), nombre(termes[i + 1]), signe("="), nombre(arrivee)];
    return calcul.join(nombre === mot ? " " : "\u00a0"); // un calcul ne se coupe pas en fin de ligne
  }
  const coupDePouce = (nombre) => (etat.trajet === "retour" ? T.couverts[etat.prises.length < etat.serie.attendu ? "peu" : "trop"] : etat.serie.facon === "etapes" ? etape(nombre, 0) : aidePose());
  function aidePose() {
    if (!enColonnes()) return "";
    const { etape, termes } = etat.serie;
    if (seulement(RETRAIT)) {
      if (etape === "place") return T.retrait.place;
      if (!aCasser()) return etape === "u" && etat.pose.casseeAvant ? T.retrait.entiere : "";
      return etape === "d" ? T.retrait.dEnleve : T.retrait.casse(termes[0] % 10);
    }
    return etape === "place" ? T.aidePose.place : !retenueDe() ? "" : etape === "d" ? T.aidePose.d : retenueDe() === 1 ? T.aidePose.retenue : T.aidePose.retenues;
  }
  function validerColonne() {
    const { serie, pose } = etat;
    if (fini() || (serie.etape === "place" ? pose.lignes.some((l) => l.join("") === "") : pose[serie.etape] === "")) return;
    if (!evalue()) { repondre(serie.etape === "place" ? serie.attendu : M.valeurPosee(serie, pose)); return; } // des nombres mal posés : comme jugerPose
    // Pendant l'évaluation, rien n'est dit juste ou faux : on passe à la colonne d'après, et seul le résultat compte.
    if (serie.etape === "d") { if (pose.u !== "") { const { valeur, juste } = M.jugerPose(serie, pose); repondre(valeur, juste); } else viser("u"); return; }
    serie.etape = serie.etape === "place" ? "u" : "d";
    colonneSuivante();
  }
  const viser = (c) => { if (casesOuvertes().includes(c)) { etat.pose.ici = c; dessiner(); } };
  // Comme dans l'outil « Addition posée » du site : la colonne du moment en jaune, la retenue en violet, le résultat en orange.
  function posee() {
    const { serie, pose } = etat;
    const { etape, termes, attendu } = serie;
    const ouvertes = casesOuvertes();
    const unCase = (c, classe, nom, bon) => {
      const x = fini() ? bon : lireCase(c);
      // La dizaine cassée : 4 est barré, 3 reste ; un petit 1 devant les unités, 3 devient 13.
      if (c === "00" && cassee()) classe += " barre-dizaine";
      if (c === "01" && cassee()) classe += " avec-dix";
      if (c === "00" && seulement(RETRAIT) && !ouvertes.includes(c) && ouvertes.includes("r")) return `<button class="chiffre ${classe}" data-faire="viser" data-valeur="r" aria-label="${T.retrait.casser}">${x}</button>`;
      const la = { u: "u", r: "d", d: "d" }[c] ?? (c[1] === "1" ? "u" : "d");
      const colonne = etape !== "place" && !fini() && la === etape && !["u", "d"].includes(c) && (c !== "r" || x !== "") ? " active" : "";
      if (!ouvertes.includes(c)) return `<span class="chiffre ${classe}${colonne}${fini() && ["u", "d"].includes(c) ? " juste" : ""}">${x}</span>`;
      return `<button class="chiffre ouvert ${classe}${colonne}${pose.ici === c ? " ici" : ""}" data-faire="viser" data-valeur="${c}" aria-label="${nom}${x === "" ? "" : ` : ${x}`}">${x}</button>`;
    };
    const lignes = termes.map((n, i) => `<span class="plus">${i === termes.length - 1 ? signePose() : ""}</span>${[0, 1].map((k) => unCase(`${i}${k}`, `terme t${i}`, T.caseDe(i + 1, k), k ? n % 10 : Math.floor(n / 10) || "")).join("")}`).join("");
    const retenue = `<span></span>${unCase("r", "retenue", seulement(RETRAIT) ? T.retrait.cassee : T.cases.r, (seulement(RETRAIT) ? aCasser() && Math.floor(termes[0] / 10) - 1 : retenueDe()) || "")}<span></span>`;
    const resultat = `<span></span>${unCase("d", "resultat-pose", T.cases.d, Math.floor(attendu / 10))}${unCase("u", "resultat-pose", T.cases.u, attendu % 10)}`;
    return `<div class="posee${termes.length > 2 ? " trois" : ""}">${retenue}${lignes}<span class="barre"></span>${resultat}</div>`;
  }
  // Sur le boulier, un cadre entoure les rangées qu'on est en train de compter ; la rangée pleine de la retenue porte son nom.
  function cadres() {
    const { serie, pose, rangees } = etat;
    const zone = racine.querySelector(".zone");
    const gagnee = racine.querySelector(".gagnee");
    const m = mesures();
    const dizaines = serie.termes.reduce((s, n) => s + Math.floor(n / 10), 0);
    const placer = (e, r, n) => { e.hidden = n === 0 || deTete(); e.style.top = `${0.8 + r * m.pas}rem`; e.style.height = `${n * m.pas}rem`; };
    if (seulement(RETRAIT)) {
      // Les unités : la dernière rangée, et celle d'au-dessus quand on casse une dizaine (ou, après une erreur, pour montrer laquelle).
      const pleines = Math.floor(serie.termes[0] / 10);
      const ouverte = cassee() || (aCasser() && serie.essais > 0) ? 1 : 0;
      const enCours = fini() ? "" : serie.etape;
      placer(zone, enCours === "u" ? pleines - ouverte : 0, enCours === "u" ? 1 + ouverte : enCours === "d" ? pleines - ouverte : 0);
      placer(gagnee, pleines - 1, enCours === "u" && ouverte && rangees[pleines - 1] === 10 ? 1 : 0);
      gagnee.querySelector("span").textContent = T.retrait.dixUnites;
      return;
    }
    const [debut, combien] = fini() || serie.etape === "place" ? [0, 0] : serie.etape === "u" ? [dizaines, serie.termes.length] : [0, dizaines + retenueDe()];
    placer(zone, debut, combien);
    // La retenue se nomme une fois trouvée, ou après une erreur : jamais avant.
    const visible = !fini() && (serie.etape === "d" || (serie.etape === "u" && serie.essais > 0 && rangees[dizaines] === 10 && pose.u === ""));
    placer(gagnee, dizaines, visible ? retenueDe() : 0);
    gagnee.querySelector("span").textContent = T.uneRangee(retenueDe());
  }

  function taper(chiffre) {
    if (fini() || (etat.flash && etat.flash !== "cache")) return;
    if (enColonnes()) { ecrireChiffre(chiffre); dessiner(); return; }
    if (etat.serie.etat === "encore") etat.serie.etat = "cherche";
    if (etat.tape.length < 3) etat.tape += chiffre;
    dessiner();
  }
  function effacer() { if (enColonnes()) { ecrireChiffre(""); dessiner(); return; } etat.tape = etat.tape.slice(0, -1); dessiner(); }
  function validerTape() { if (enColonnes()) validerColonne(); else if (etat.tape !== "") repondre(Number(etat.tape)); }

  function trajetSuivant() {
    if (etat.trajet === "regarde") return { nom: T.couverts.yAller, faire: allerAuTiroir };
    if (etat.trajet === "retour") return { nom: T.couverts.refaire, faire: recommencer };
    return etat.prises.length ? { nom: T.couverts.revenir, faire: () => repondre(etat.prises.length) } : null;
  }

  // Le gros bouton du bas : un seul à la fois.
  function action() {
    if (etat.epreuve?.vue >= 0 && etat.epreuve.vue !== null) return { nom: T.suivant, faire: revoirSuivante, suivant: true };
    if (evalue()) {
      const posees = M.somme(etat.rangees);
      if ([CONSTRUIRE, CONTINUER].includes(etat.activite) && posees > M.somme(M.plateau(etat.serie))) return { nom: T.suivant, faire: () => repondre(posees), suivant: true };
      if (seulement(COUVERTS)) return trajetSuivant();
      return seulement(FLASH) && etat.flash === "pret" ? { nom: T.montrer, faire: montrerFlash } : null;
    }
    if (ecoute()) return { nom: T.portes.suite, faire: () => commencer("suite"), suivant: true }; // rien à réussir : la comptine se quitte par là
    if (!etat.serie || M.estBravo(etat.serie)) return null;
    if (etat.serie.aide && etat.serie.etat === "montre") return { nom: T.aToi, faire: refaire };
    if (defiAFaire()) return null;
    if (fini()) return { nom: T.suivant, faire: questionSuivante, suivant: true };
    if (seulement(COUVERTS)) return trajetSuivant();
    if (seulement(CONSTRUIRE) || seulement(CONTINUER) || enFacons() || (seulement(CADRE) && M.somme(etat.rangees))) return { nom: T.verifier, faire: () => repondre(M.somme(etat.rangees)) };
    if (seulement(MANUSCRIT) && etat.encre.every((traits) => traits.length)) return { nom: T.verifier, faire: lireEncre };
    if (seulement(FLASH) && (etat.flash === "pret" || etat.flash === "cache")) return { nom: etat.flash === "pret" ? T.montrer : T.revoir, faire: montrerFlash };
    return null;
  }

  // ---- Le dessin ----

  const boutonVoix = (faire, nom = T.ecouter) => `<button class="rond voix" data-faire="${faire}" aria-label="${nom}">${trait(HAUT_PARLEUR, 34, 2.4)}</button>`;

  function haut() {
    // La flèche, toujours tout à gauche comme dans les autres applis du site, recule d'un écran ; la maison mène au menu.
    const accueil = etat.ecran === "classe";
    const maison = !accueil && etat.ecran !== "activites" && !(etat.ecran === "bilan" && !classeChoisie);
    const retour = !accueil && !(etat.ecran === "bilan" && maison);
    // Avant le choix de la classe, il n'y a plus d'écran : la flèche rend l'élève suivi à Mon espace.
    const espace = accueil && memoire.deMonEspace() ? `<a class="rond" href="${memoire.adresseEspace()}" aria-label="${T.espace}">${trait(FLECHE_RETOUR)}</a>` : "";
    const titre = accueil ? T.appli : ["activites", "niveau"].includes(etat.ecran) ? T.classes[etat.classe] : etat.ecran === "groupe" ? T.menus[etat.menu] : etat.ecran === "evaluations" ? T.evaluations : etat.ecran === "bilan" ? T.bilan : etat.ecran === "detail" ? T.detail : etat.epreuve || etat.ecran === "evaluations" ? T.evaluation : etat.jour ? T.jour.nom : T.activites[etat.activite];
    let milieu = "";
    if (etat.ecran === "jeu" && etat.epreuve) {
      const { faites, questions, vue } = etat.epreuve;
      milieu = vue === null ? questions.map((_, i) => `<span class="point${i < faites.length ? " fait" : i === faites.length ? " ici" : ""}"></span>`).join("") + `<span class="compte neutre">${faites.length + 1} / ${questions.length}</span>` : "";
    } else if (etat.jour) {
      const ici = etat.ecran === "jeu" ? etat.jour.ici : -1;
      milieu = etat.jour.cases.map((c, i) => `<span class="point${c.etat ? " plein" : i === ici ? " ici" : ""}"></span>`).join("");
    } else if (etat.ecran === "jeu" && etat.serie) {
      const { bonnes } = etat.serie;
      const pleins = M.estBravo(etat.serie) ? 10 : bonnes % 10;
      milieu = Array.from({ length: 10 }, (_, i) => `<span class="point${i < pleins ? " plein" : ""}"></span>`).join("")
        + `<span class="compte" role="img" aria-label="${T.bonnesReponses} : ${bonnes}">${trait(COCHE, 32, 4)}${bonnes}</span>`;
    }
    const apres = etat.ecran === "classe" || etat.ecran === "activites" ? `<button class="apres" data-faire="bilan" aria-label="${T.bilan}">${BARRES}<span>${T.bilan}</span></button>` : "";
    return `<header class="haut">
      ${espace}${retour ? `<button class="rond" data-faire="retour" aria-label="${T.retour}">${trait(FLECHE_RETOUR)}</button>` : ""}${maison && etat.ecran !== "groupe" ? `<button class="rond" data-faire="maison" aria-label="${T.maison}">${trait(MAISON, 32, 2.6)}</button>` : ""}
      <h2>${titre}</h2><div class="milieu">${milieu}</div>${apres}
      ${etat.ecran === "jeu" ? "" : `<button class="langues" data-faire="langue" aria-label="${T.langue}"><span class="${etat.langue === "fr" ? "choisi" : ""}">FR</span><span class="${etat.langue === "en" ? "choisi" : ""}">EN</span></button>`}
    </header>`;
  }

  // Cinq billes d'une couleur, cinq de l'autre ; les couleurs s'échangent après cinq rangées.
  const estRouge = (r, i) => (r < 5 ? i < 5 : i >= 5);

  const reglage = (nom, faire, choix) => `<div class="reglage" role="group" aria-label="${nom}"><span>${nom}</span>${choix.map(([valeur, texte, choisi]) => `<button data-faire="${faire}" data-valeur="${valeur}" aria-pressed="${choisi}">${texte}</button>`).join("")}</div>`;

  function ecranClasse() {
    const minis = [[[10], 2.2], [[10, 10], 2.2], [Array(10).fill(10), 1.2]];
    const cartes = T.classes.map((nom, c) => {
      const [rangees, taille] = minis[c];
      const mini = rangees.map((n, r) => `<div>${Array.from({ length: n }, (_, i) => `<i class="${estRouge(r, i) ? "r" : ""}" style="width:${taille}rem;height:${taille}rem"></i>`).join("")}</div>`).join("");
      return `<button class="carte" data-faire="classe" data-valeur="${c}"><span class="mini">${mini}</span><b>${nom}</b><small>${T.jusqua}${M.CLASSES[c].paliers.at(-1)}</small></button>`;
    }).join("");
    return `<main class="ecran"><div class="titre"><h1>${T.classe}</h1>${boutonVoix("direClasse")}</div><div class="cartes">${cartes}</div>
      <div class="reglages">${reglage(T.billes, "billes", [["blanc", `<i class="r"></i><i></i>${T.blanc}`, !etat.bleu], ["bleu", `<i class="r"></i><i class="b"></i>${T.bleu}`, etat.bleu]])}
      ${reglage(T.voix, "voix", [["toujours", T.toujours, voixSeule()], ["bouton", T.auBouton, !voixSeule()]])}
      ${reglage(T.son, "son", [["oui", T.avecSon, etat.son], ["non", T.sansSon, !etat.son]])}</div></main>`;
  }

  function ecranActivites() {
    const onglets = M.CLASSES[etat.classe].paliers.map((p) => `<button data-faire="palier" data-valeur="${p}" aria-pressed="${p === etat.palier}">${T.jusqua}${p}</button>`).join("");
    const cartes = groupes().map((m) => `<button class="carte" data-faire="menu" data-valeur="${m}">${coche(M.activites(etat.palier, m, etat.classe).every(finie), T.termine)}<span class="image g-${m}">${DESSINS_GROUPES[m]}</span><b>${T.menus[m]}</b></button>`).join("");
    const jour = carteDuJour();
    // Proposée en premier, jamais imposée ; une fois faite, elle reste là, avec sa coche.
    const bandeau = jour ? `<button class="bandeau-jour${J.finie(jour) ? " faite" : ""}" data-faire="jour"><strong>${J.connu(jour) ? jour.nombre : "?"}</strong><b>${T.jour.nom}</b>${J.finie(jour) ? `<i class="fait-jour">${trait(COCHE, 26, 4.5)}</i>` : trait(FLECHE_SUITE, 40, 3.5)}</button>` : "";
    const x = aRefaire();
    const suite = niveauFini() ? boutonSuite("bandeau-jour bandeau-suite") : x ? `<button class="bandeau-jour bandeau-suite" data-faire="refaireEtape"><span class="vignette">${dessin(x.activite)}</span><span>${T.aRefaire}<small>${nomEtape(x) || T.activites[x.activite]}</small></span>${trait(FLECHE_SUITE, 36, 3.5)}</button>` : "";
    return `<main class="ecran menu">${suite ? `<div class="bandeaux">${bandeau}${suite}</div>` : bandeau}<div class="onglets">${boutonVoix("direActivites")}${onglets}</div><div class="cartes groupes">${cartes}</div></main>`;
  }

  function ecranGroupe() {
    // Une seule case en bleu : d'abord ce que le nombre du jour a montré à retravailler, sinon la prochaine.
    const suivante = activites().find((a) => J.aRetravailler(memoire.carteDuJour(etat.classe), etat.classe, etat.palier).includes(a)) ?? activites().find((a) => C.aJouer(memoire.reponses(), memoire.evaluations(), etat.classe, etat.palier, a)) ?? activites().find((a) => !finie(a));
    // Une fois l'activité finie, la coche prend la place du numéro ; les autres gardent le leur.
    const pastille = (n, fait) => (fait ? `<span class="numero coche" role="img" aria-label="${T.termine}">${trait(COCHE, 30, 4.5)}</span>` : `<span class="numero">${n}</span>`);
    const cartes = activites().map((a, i) => `<button class="carte${a === suivante ? " prochaine" : finie(a) ? " faite" : ""}" data-faire="activite" data-valeur="${a}">${pastille(i + 1, finie(a))}
      ${dessin(a)}<b>${T.activites[a]}</b></button>`).join("");
    return `<main class="ecran"><div class="titre"><h1>${T.menus[etat.menu]}</h1>${boutonVoix("direGroupe")}</div><div class="cartes petites groupe">${cartes}</div></main>`;
  }

  const SEPT = `<svg style="width:17rem;height:3rem" viewBox="0 0 74 12" aria-hidden="true">${[6, 16, 26, 36, 46, 56, 66].map((x, i) => (i < 5 ? rond(x, 6) : `<circle cx="${x}" cy="6" r="5" fill="#fff" stroke="#7d8c9b" stroke-width="1.2"/>`)).join("")}</svg>`;
  const grandDessin = (a) => dessin(a).replace("<svg", '<svg style="width:14rem;height:14rem"');
  // Quatre billes et deux billes ; un cadre entoure celles qu'on cherche.
  const comparaison = (ligne) => `<svg style="width:15rem;height:15rem" viewBox="0 0 48 48" fill="none" stroke="#16304f" stroke-width="2.4" aria-hidden="true">${[8, 18, 28, 38].map((x) => rond(x, 15)).join("")}${[8, 18].map((x) => rond(x, 33)).join("")}<rect x="1" y="${ligne ? 25.5 : 7.5}" width="${ligne ? 24 : 44}" height="15" rx="7" stroke="#f58220"/></svg>`;

  // Ajouter : deux billes arrivent ; enlever : deux billes s'en vont. Pas de signe : la grande section ne les connaît pas.
  const mouvement = (arrive, combien) => `<svg style="width:18rem;height:11rem" viewBox="0 0 72 44" fill="none" stroke="#f58220" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${[8, 19, 30].map((x) => rond(x, 14)).join("")}${combien ? '<text x="57" y="22" text-anchor="middle" font-size="24" font-weight="700" fill="#16304f" stroke="none">?</text>' : `<g${arrive ? "" : ' opacity=".45"'}>${[52, 63].map((x) => rond(x, 14)).join("")}</g>`}<path d="${arrive ? "M62 32H40M46 26l-6 6 6 6" : "M40 32h22M56 26l6 6-6 6"}"/></svg>`;
  // Mina en a deux de plus ; un pion saute sur sa piste.
  const AUTANT = `<svg style="width:15rem;height:11rem" viewBox="0 0 60 44" aria-hidden="true">${[5, 23, 41].map((x) => `<g transform="translate(${x} 1) scale(.42)">${CANARD("#f9c23c")}</g>`).join("")}${[14, 32, 50].map((x) => rond(x, 33)).join("")}</svg>`;
  const PLUS_QUE = `<svg style="width:15rem;height:11rem" viewBox="0 0 60 44" fill="none" stroke="#f58220" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">${[8, 19].map((x) => rond(x, 12) + rond(x, 32)).join("")}${[34, 45].map((x) => rond(x, 32)).join("")}<path d="M39.5 8v12M33.5 14h12"/></svg>`;
  // De vraies tiges de dix billes : une façon de couper un nombre.
  const TIGES = (rangees) => `<svg style="width:18rem;height:${rangees.length * 4}rem" viewBox="0 0 90 ${rangees.length * 20}" aria-hidden="true">${rangees.map((n, r) => vraieRangee(n, 10 + 20 * r, 7.500, 90)).join("")}</svg>`;
  const IL_EN_MANQUE = `<svg style="width:16rem;height:10rem" viewBox="0 0 64 40" aria-hidden="true"><g transform="translate(6 0)">${CUILLERE("#dfe6ec")}</g><g transform="translate(20 0)">${CUILLERE("#dfe6ec")}</g><text x="48" y="31" text-anchor="middle" font-size="30" font-weight="700" fill="#f58220">?</text></svg>`;
  const PLACER = '<svg style="width:15rem;height:12rem" viewBox="0 0 60 48" fill="none" stroke="#16304f" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 40h52M8 35v10M19 35v10M30 35v10M41 35v10M52 35v10"/><text x="41" y="15.5" text-anchor="middle" font-size="19" font-weight="700" fill="#16304f" stroke="none">7</text><path d="M41 19.5v10M36.5 25.5l4.5 5 4.5-5" stroke="#f58220"/></svg>';
  const PISTE = '<svg style="width:17rem;height:10rem" viewBox="0 0 68 40" fill="none" stroke="#16304f" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 24h60v12H4zM16 24v12M28 24v12M40 24v12M52 24v12" fill="#fff"/><circle cx="10" cy="30" r="4" fill="#d63a3a" stroke="none"/><path d="M10 20C16 4 40 4 46 18M40 14l6 5 4-7" stroke="#f58220" stroke-width="3" stroke-linecap="round"/></svg>';
  // Un départ déjà fait (caché sous son nombre, ou visible), et trois billes de plus : au-delà de dix, sur la rangée du dessous.
  function depart(n, cache) {
    const lignes = Math.floor(n / 10);
    const y = (r) => 6 + 11 * r;
    const base = Array.from({ length: lignes }, (_, r) => vraieRangee(10, y(r), 9, 104)).join("");
    const haut = Math.max(1, lignes) * 11;
    const store = cache ? `<rect x="0" y="0" width="${n < 10 ? 45.5 : 104}" height="${haut + 0.5}" rx="3" fill="#16304f"/><text x="${n < 10 ? 22.75 : 52}" y="${haut / 2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${n}</text>` : "";
    return `<svg class="depart" viewBox="0 0 104 ${y(lignes) + 6}" aria-hidden="true">${base}${vraieRangee((n % 10) + 3, y(lignes), 9, 104)}${store}</svg>`;
  }
  const canard = (versDroite, rang = 1) => `<svg viewBox="-2 2 47 44" aria-hidden="true"${versDroite ? ' style="transform:scaleX(-1)"' : ""}>${CANARD(rang <= 5 ? "#e25a5a" : etat.bleu ? "#5fa3dd" : "#fff")}</svg>`;
  const MARE = '<svg class="mare" viewBox="0 0 40 44" aria-hidden="true"><ellipse cx="20" cy="31" rx="19" ry="11" fill="#4aa3df" stroke="#16304f" stroke-width="1.9"/><path d="M8 29c3-2.5 5-2.5 8 0s5 2.5 8 0M17 36c3-2.5 5-2.5 8 0s5 2.5 8 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M31 27C31 19 31.5 13 33 7M35 28C35 22 36 18 38 14" fill="none" stroke="#2e7d4f" stroke-width="2.2" stroke-linecap="round"/><path d="M32.9 9.5L34.3 3.5" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/></svg>';
  const file = (genre) => `<span class="petite-file">${genre === 2 ? "" : MARE}${[0, 1].map((i) => `<span class="${genre === 3 && i === 1 ? "entoure" : ""}">${canard(genre === 2)}</span>`).join("")}${genre === 2 ? MARE : ""}</span>`;

  const MAINS_QUI_CLAQUENT = `<span class="deux-mains" aria-hidden="true">${uneMain({ doigts: [0, 1, 2, 3, 4], miroir: true })}${uneMain({ doigts: [0, 1, 2, 3, 4] })}</span>`;
  function ecranPortes() {
    const choix = etat.ecran === "evaluations";
    const montrees = choix ? evaluations().map((e) => e.portes[0]) : portes();
    const ouverte = !choix && evaluations().length > 0;
    // Un liseré bleu sur l'étape où reprendre, comme le numéro bleu du menu.
    const ici = !C.aJouer(memoire.reponses(), memoire.evaluations(), etat.classe, etat.palier, etat.activite) ? {} : C.entree(memoire.reponses(), memoire.evaluations(), etat.classe, etat.palier, etat.activite);
    const reprise = (oui) => (oui ? " ici" : "");
    const cartes = montrees.map((p, i) => {
      let image, nom;
      if (etat.activite === FLASH) {
        const eclair = `<svg style="width:5.4rem;height:5.4rem" viewBox="0 0 48 48" fill="#f9c23c" stroke="#16304f" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true"><path d="M27 4L12 27h11l-3 17 16-24H25z"/></svg>`;
        image = `<span class="image vitesse"><span style="display:flex">${eclair.repeat(i + 1)}</span>${T.seconde(M.secondesFlash(p))}</span>`;
        nom = T.vitesses[i];
      } else {
        const [base, sans] = p.split("-");
        const tete = sans === "tete";
        const dizaines = seulement(CONTINUER) ? 30 : 0;
        const ajoute = seulement(AJOUTER);
        const exemples = ajoute
          ? { petits: "3 + 4", cinq: grand() || etat.palier === 20 ? "6 + 7" : "5 + 3", dix: "10 + 4", passage: grand() ? "38 + 5" : "8 + 5", presque: "6 + 7", neuf: grand() ? "34 + 9" : "6 + 9", unites: "34 + 5", dizaines: "34 + 20", dixneuf: "34 + 19", trou: etat.palier === 10 ? "3 + ? = 8" : "4 + ? = 12", suivante: "34 + ? = 40", deux: "34 + 25", tout: "? + ?" }
          : { petits: "7 − 3", cinq: "8 − 5", dix: "14 − 10", passage: grand() ? "43 − 5" : "13 − 5", neuf: grand() ? "34 − 9" : "15 − 9", unites: "38 − 5", dizaines: "54 − 20", deux: "54 − 23", tout: "? − ?", melange: "? − ?" };
        const mini = (haut, bas, vides = "", signe = "+") => `<svg style="width:15rem;height:11rem" viewBox="0 0 60 44" aria-hidden="true"><g font-size="14" font-weight="700" text-anchor="middle">${haut.map((n, i) => [...String(n).padStart(2)].map((x, k) => `<text x="${30 + 13 * k}" y="${(bas ? 12 : 16) + 13 * i}" fill="${["#0b5c8f", "#08706c", "#a94c00"][i]}">${x}</text>`).join("")).join("")}<text x="15" y="${(bas ? 12 : 16) + 13 * (haut.length - 1)}" fill="#16304f">${signe}</text></g><path d="M10 ${bas ? 42 : 34}h42" stroke="#16304f" stroke-width="2.4" stroke-linecap="round"/>${vides}</svg>`;
        const facePose = seulement(RETRAIT) ? { posee: mini([43, 17], false, "", "−"), aposer: "43 − 17" } : { posee: mini([28, 35]), aposer: "28 + 6", trois: mini([28, 8, 56], true) };
        const face = seulement(DECOMPOSER) && p === "trois" ? TIGES([3, 2, 2]) : seulement(COUVERTS) && p === "manque" ? IL_EN_MANQUE : seulement(MONTRER) ? `<span class="petite-main">${p === "de" ? unDe({ points: 5 }) : uneMain({ doigts: [1, 2, 3] })}</span>` : enColonnes() ? facePose[base] : SEULES.includes(base) ? grandDessin(etat.activite) : (ajoute || seulement(ENLEVER)) ? exemples[base] : p.startsWith("table-") ? `× ${sans}` : { cherche: etat.classe === 0 ? mouvement(true, true) : "3 + ? = 8", deplus: PLUS_QUE, piste: PISTE, assiettes: grandDessin(COUVERTS), rond: grandDessin(DECOMPOSER), facons: TIGES([5, 3]), etapes: `<span class="un30">+ 3 &nbsp;− 2</span>`, autant: AUTANT, ecart: comparaison(0), fois: grandDessin(TABLES), tout: grandDessin(PROBLEMES), nombre: grandDessin(DIZAINES), dedans: "34", croissant: "1 2 3", decroissant: "3 2 1", lire: grandDessin(DROITE), placer: PLACER, entre: "30 ? 40", toutes: "? × ?", trou: "3 × ? = 12", claps: MAINS_QUI_CLAQUENT, oreille: trait(HAUT_PARLEUR, 110, 2.4), chiffres: "7", lettres: mot(7), apres: `${tete ? "" : SEPT}7 ?`, avant: `${tete ? "" : SEPT}? 7`,
          plus: tete ? "7 &gt; 4" : comparaison(0), moins: tete ? "4 &lt; 7" : comparaison(1), billes: seulement(DOUBLES) ? (tete ? "3 + 3" : grandDessin(DOUBLES)) : tete ? "7 + ?" : grandDessin(seulement(MANUSCRIT) ? COMPTER : CACHEES),
          cinq: depart(5, sans), dix: depart(10, sans), dizaines: dizaines ? depart(dizaines, sans) : "10 20 ?",
          ecoute: `<span class="un30">1 2 3… 30</span>`, suite: "4 5 ?", rebours: "6 5 ?", deux: "2 4 ?",
          bille: `<svg style="width:17rem;height:9rem" viewBox="0 0 74 36" aria-hidden="true">${[6, 16, 26, 36, 46, 56, 66].map((x) => rond(x, 10) + (x < 40 ? rond(x, 26) : "")).join("")}<circle cx="36" cy="26" r="7.5" fill="none" stroke="#f58220" stroke-width="2.6"/></svg>`, gauche: file(1), droite: file(2), place: file(3), ajoute: mouvement(true), enleve: mouvement(false), partage: `<svg style="width:16rem;height:9rem" viewBox="0 0 54 30" aria-hidden="true">${[0, 30].map((x) => `<g transform="translate(${x})"><ellipse cx="12" cy="22.5" rx="11.2" ry="6" fill="#fff" stroke="#16304f" stroke-width="1.4"/><ellipse cx="12" cy="22" rx="7.6" ry="3.4" fill="#e6f1fa"/>${rond(7, 7, 4.6)}${rond(17, 7, 4.6)}${rond(7, 17, 4.6)}${rond(17, 17, 4.6)}</g>`).join("")}</svg>` }[base];
        image = `<span class="image ${{ oreille: "oreille", chiffres: "chiffre" }[p] || (typeof face === "string" && !face.includes("<") && face.length > 4 ? "long" : /^<svg.*<\/svg>$/s.test(face) && face.split("<svg").length === 2 ? "dessin" : "")}">${face}</span>`;
        const [titre, detail] = nomDePorte(p);
        nom = lier(titre) + (detail ? `<small>${detail}</small>` : "");
      }
      if (!choix) return `<button class="carte${reprise(ici.porte && (ici.porte === p || ici.porte === `${p}-tete`))}" data-faire="porte" data-valeur="${p}">${marque(p)}${image}<b>${nom}</b></button>`;
      const e = evaluations()[i];
      return `<button class="carte evaluation${E.valide(memoire.evaluations(), e) ? " reussie" : ""}${reprise(ici.evaluer?.id === e.id)}" data-faire="annoncer" data-valeur="${e.id}">${coche(E.valide(memoire.evaluations(), e))}${image}<b>${T.nomsEvaluation[e.id] ?? nom}</b></button>`;
    }).join("") + (ouverte ? `<button class="carte evaluation${valide(etat.activite) ? " reussie" : ""}${reprise(ici.evaluer)}" data-faire="evaluations">${coche(valide(etat.activite))}<span class="image dessin">${feuille(14, valide(etat.activite) ? FEUILLE : A_FAIRE)}</span><b>${nomDesEvaluations()}</b></button>` : "");
    const nombreDeCartes = montrees.length + (ouverte ? 1 : 0);
    return `<main class="ecran"><div class="titre"><h1>${choix ? T.evaluationDe : etat.activite === FLASH ? T.vitesse : T.comment}</h1>${boutonVoix("direPortes")}</div><div class="cartes${nombreDeCartes > 4 ? " petites portes" : nombreDeCartes > 3 ? " quatre" : ""}">${cartes}</div></main>`;
  }

  // La taille du boulier selon l'écran, en rem. Les proportions sont celles des outils du site
  // (bille 38, rangée 56, tige 820, montants 30) : une rangée fait environ une bille et demie, et la
  // tige laisse un grand vide au milieu. Le vide se resserre un peu quand la place manque.
  function mesures() {
    const forme = document.documentElement.dataset.forme;
    if (seulement(COMPARER)) return { petite: { bille: 2.7, pas: 4, large: 35 }, haute: { bille: 4, pas: 5.9, large: 60 }, large: { bille: 4.7, pas: 6.9, large: 88 } }[forme];
    if (enColonnes()) return { petite: { bille: 2.8, pas: 3, large: 41 }, haute: { bille: 3.5, pas: 3.7, large: 66 }, large: { bille: 3.9, pas: 5.6, large: 56 } }[forme];
    if (grand()) return { petite: { bille: 2.9, pas: 3.8, large: 43 }, haute: { bille: 4, pas: 5, large: 73 }, large: { bille: 3.9, pas: 5.6, large: 70 } }[forme];
    return { petite: { bille: 3, pas: 4.6, large: 43 }, haute: { bille: 4.4, pas: 6.5, large: 73 }, large: { bille: 5, pas: 7.4, large: 104 } }[forme];
  }
  const gaucheBille = (m, i, n) => (i < n ? i * m.bille : m.large - (10 - i) * m.bille);

  function boulier(rangees = etat.rangees) {
    const m = mesures();
    const billes = rangees.map((n, r) => {
      const y = 0.8 + (r + 0.5) * m.pas;
      return `<div class="tige" style="top:${y}rem"></div>` + Array.from({ length: 10 }, (_, i) => `<button class="bille${estRouge(r, i) ? " r" : ""}" data-r="${r}" data-i="${i}" ${rangBille() ? `data-faire="repondre" data-valeur="${10 * r + i + 1}"` : pousse() ? "" : "tabindex=\"-1\""} aria-label="${T.bille}${10 * r + i + 1}"
        style="left:${gaucheBille(m, i, n)}rem;top:${y - m.bille / 2}rem;width:${m.bille}rem;height:${m.bille}rem"></button>`).join("") + (seulement(CACHEES) ? `<div class="store" data-r="${r}" style="top:${y - m.pas / 2}rem;height:${m.pas}rem"></div>` : "");
    }).join("") + (seulement(CONTINUER) && etat.porte.endsWith("-cache") ? masque(m) : "") + (enColonnes() ? `<div class="zone" hidden></div><div class="gagnee" hidden><span></span></div>` : "");
    return `<div class="boulier" style="width:${m.large}rem;height:${rangees.length * m.pas + 1.6}rem">${billes}<div class="rideau" hidden></div></div>`;
  }

  // Je continue, sans les revoir : le départ (5 billes, ou des rangées entières) est caché sous son nombre.
  function masque(m) {
    const cinq = etat.porte.startsWith("cinq");
    return `<div class="masque" style="left:0;top:.8rem;width:${cinq ? `${5 * m.bille}rem` : "100%"};height:${m.pas}rem"></div>`;
  }

  // Le boulier reste en place d'une question à l'autre : ses billes glissent.
  function placerBilles() {
    const m = mesures();
    racine.querySelectorAll(".bille").forEach((b) => { b.style.left = `${gaucheBille(m, Number(b.dataset.i), etat.rangees[b.dataset.r])}rem`; });
    if (rangBille()) {
      racine.querySelectorAll(".bille").forEach((b) => {
        const n = Number(b.dataset.valeur);
        b.classList.toggle("choisie", fini() && n === etat.serie.attendu);
        b.classList.toggle("ratee", etat.ratees.includes(n));
      });
    }
    // Le store descend juste après la dernière bille visible : il ne dit rien de plus que les billes.
    racine.querySelectorAll(".store").forEach((store) => {
      const n = etat.rangees[store.dataset.r];
      store.style.left = fini() ? "100%" : `${n * m.bille + 0.3}rem`;
      store.textContent = fini() || n === 10 ? "" : "?";
      store.hidden = n === 10;
    });
    if (enColonnes()) cadres();
    const cachette = racine.querySelector(".masque");
    if (cachette) {
      const base = etat.serie.montre;
      cachette.hidden = !cacheBase() || base === 0;
      cachette.textContent = base;
      cachette.style.height = `${Math.max(1, base / 10) * m.pas}rem`;
    }
    racine.querySelector(".boulier").classList.toggle("reussi", etat.defi ? etat.defi.etat === "gagne" : reussi());
    // Après un défi manqué, la bille à toucher dans chaque rangée est entourée : elle emmène tout le paquet.
    if (seulement(CONSTRUIRE)) {
      const buts = etat.defi?.etat === "cherche" && etat.defi.ratees ? M.ranger(etat.serie.nombre, etat.palier) : [];
      racine.querySelectorAll(".bille").forEach((b) => b.classList.toggle("choisie", buts[b.dataset.r] === Number(b.dataset.i) + 1 && etat.rangees[b.dataset.r] === 0));
    }
    racine.querySelector(".boulier").classList.toggle("fige", !pousse() && !(rangBille() && !fini()));
    const rideau = racine.querySelector(".rideau");
    const cache = (etat.flash !== "" && etat.flash !== "montre") || (deTete() && !fini());
    rideau.hidden = !cache;
    rideau.classList.toggle("clair", deTete());
    rideau.textContent = !cache ? "" : deTete() ? "?" : T.combien;
  }

  // Quatre dizaines qui se suivent, dont la bonne.

  function touches() {
    const genre = clavier();
    if (!genre) return "";
    const forme = document.documentElement.dataset.forme;
    const large = forme === "large";
    const petite = forme === "petite";
    const juste = (n) => (fini() && n === etat.serie.attendu ? " juste" : etat.ratees.includes(n) ? " ratee" : "");
    let boutons, colonnes, largeur;
    if (genre === "choix") {
      boutons = (seulement(DROITE) && etat.porte === "entre" ? M.choixDizaines(etat.serie.attendu, etat.palier, etat.serie.place) : M.choixVoisins(etat.serie.attendu, seulement(DROITE) ? etat.palier : 100, etat.serie.place)).map((n) => `<button class="${juste(n)}" data-faire="repondre" data-valeur="${n}">${n}</button>`).join("");
      colonnes = 4;
      largeur = petite ? 9.4 : 15;
    } else if (genre === "mots") {
      const choix = M.choixVoisins(etat.serie.nombre, etat.palier, etat.serie.place);
      boutons = choix.map((n) => `<button class="mots${juste(n)}" data-faire="repondre" data-valeur="${n}">${mot(n)}</button>`).join("");
      colonnes = large ? (grand() ? 1 : 4) : 2;
      largeur = petite ? 21 : large && !grand() ? 25 : 34;
    } else if (genre === "nombres" || genre === "dix") {
      const jusque = genre === "dix" || seulement(RANG) ? 10 : etat.palier;
      boutons = Array.from({ length: jusque + 1 }, (_, n) => `<button class="${juste(n)}" data-faire="repondre" data-valeur="${n}">${n}</button>`).join("");
      colonnes = large && !(genre === "dix" && grand()) ? Math.min(11, jusque + 1) : large ? 4 : jusque > 10 ? 7 : 6;
      largeur = petite ? (jusque > 10 ? 5.4 : 6.4) : 8.6;
    } else {
      // Avec le grand boulier, la place du clavier sert à la phrase et au bouton « Suivant ».
      if (fini() && !petite && grand()) return "";
      const efface = `<button data-faire="effacer" aria-label="${T.effacer}">←</button>`;
      const ok = '<button class="ok" data-faire="valider">OK</button>';
      const chiffre = (c) => `<button data-faire="chiffre" data-valeur="${c}">${c}</button>`;
      const enLigne = !grand();
      const deuxLignes = enColonnes() && large;
      boutons = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(chiffre).join("") + (enLigne ? chiffre(0) + efface + ok : efface + chiffre(0) + ok);
      const aCote = enColonnes() && !large;
      colonnes = enLigne ? (large ? 12 : 6) : aCote ? 3 : petite || !large || deuxLignes ? 6 : 3;
      if (!enLigne && colonnes === 6) boutons = [1, 2, 3, 4, 5].map(chiffre).join("") + efface + [6, 7, 8, 9, 0].map(chiffre).join("") + ok;
      largeur = aCote ? (petite ? 6 : 9) : petite ? 6.4 : enLigne ? (large ? 8 : 10) : deuxLignes ? 7 : large ? 11 : 10;
    }
    return `<div class="touches" style="grid-template-columns:repeat(${colonnes},${largeur}rem)">${boutons}</div>`;
  }

  function rangeeNombre() {
    if (seulement(COMPTER)) return `<div class="nombre" aria-live="polite">${M.somme(etat.rangees)}</div><span class="but" aria-hidden="true">${trait(DRAPEAU, 44, 2.4)}${etat.palier}</span>`;
    if ([COMPARER, SUITE, RANG, TRACER, SIGNES, RANGER, DROITE, PARITE, MONTRER, COLONNES, RETRAIT, DECOMPOSER, COUVERTS, CADRE].includes(etat.activite)) return "";
    if (seulement(PROBLEMES)) return grand() ? `<div class="nombre${fini() ? " juste" : " trou"}" aria-live="polite">${fini() ? etat.serie.attendu : etat.tape || "?"}</div>` : "";
    if (operation()) {
      return calcul().map((x) => (x === null ? `<div class="nombre${fini() ? " juste" : " trou"}" aria-live="polite">${fini() ? etat.serie.attendu : etat.tape || "?"}</div>` : `<span class="signe">${x}</span>`)).join("");
    }
    const { nombre, montre, attendu } = etat.serie;
    if (seulement(VOISIN) || (seulement(CACHEES) && (grand() || deTete()))) {
      const trou = `<div class="nombre${fini() ? " juste" : " trou"}" aria-live="polite">${fini() ? attendu : etat.tape || "?"}</div>`;
      const donne = `<div class="nombre">${montre}</div>`;
      if (seulement(CACHEES)) return `${donne}<span class="signe">+</span>${trou}<span class="signe">=</span><span class="signe">${etat.palier}</span>`;
      return sorte() === "avant" ? trou + donne : donne + trou;
    }
    if (seulement(CONTINUER)) return `<div class="nombre${fini() ? " juste" : ""}">${nombre}</div>`;
    if (seulement(MOITIES)) return `<div class="nombre${fini() ? " juste" : " trou"}" aria-live="polite">${fini() ? attendu : etat.tape || "?"}</div>`;
    if (seulement(DIZAINES)) return `${etat.porte === "nombre" ? `<div class="nombre mot">${dizainesEtUnites(etat.serie)}</div>` : ""}<div class="nombre${fini() ? " juste" : " trou"}" aria-live="polite">${fini() ? attendu : etat.tape || "?"}</div>`;
    if (seulement(DOUBLES)) return `<span class="signe">${etat.classe === 0 ? T.etFait(nombre, nombre) : `${nombre} + ${nombre} =`}</span><div class="nombre${fini() ? " juste" : " trou"}" aria-live="polite">${fini() ? attendu : etat.tape || "?"}</div>`;
    let html = "";
    if (etat.porte === "oreille") html += `<button class="ecouter" data-faire="direNombre">${trait(HAUT_PARLEUR, 48, 2.4)}${T.ecouter}</button>`;
    if (etat.porte === "claps") html += `<button class="ecouter claps" data-faire="ecouterClaps">${MAINS_QUI_CLAQUENT}${T.reecouter}</button>`;
    if (seulement(CONSTRUIRE) && etat.porte === "chiffres") html += `<div class="nombre${fini() ? " juste" : ""}">${nombre}</div>`;
    if ((seulement(CONSTRUIRE) || seulement(ECRIRE) || seulement(MANUSCRIT)) && etat.porte === "lettres") html += `<div class="nombre mot">${mot(nombre)}</div>`;
    if (seulement(CONSTRUIRE) && fini() && etat.porte !== "chiffres") html += `<div class="nombre juste">${nombre}</div>`;
    if (clavier() === "chiffres") html += `<div class="nombre${fini() ? " juste" : ""}" aria-live="polite">${fini() ? nombre : etat.tape || "?"}</div>`;
    else if (clavier() === "nombres" && etat.tape) html += `<div class="nombre">${etat.tape}</div>`;
    return html;
  }

  // Autant de billes que de canards : tous de la même couleur et en désordre, pour qu'on les compte.
  function lesCanards() {
    const { places, nombre } = etat.serie;
    const un = (k) => `<g transform="translate(${(k % 6) * 25 + ((k * 7) % 5)} ${Math.floor(k / 6) * 25 + ((k * 5) % 4)}) scale(.46)">${CANARD("#f9c23c")}</g>`;
    return `<div class="troupe"><svg viewBox="-2 0 155 52" aria-hidden="true">${places.map(un).join("")}</svg><span class="etiquette">${fini() ? nombre : ""}</span></div>`;
  }

  // Je compare : deux bouliers, on touche celui qu'on choisit ; les nombres se montrent après, ou d'abord si c'est de tête.
  function paire() {
    const { serie } = etat;
    return `<div class="paire${sorte() === "autant" ? " autant" : ""}">${sorte() === "autant" ? lesCanards() : ""}${serie.paire.map((n) => {
      const classe = !fini() ? "" : n === serie.attendu ? " juste" : " autre";
      return `<button class="choix-boulier${classe}" data-faire="repondre" data-valeur="${n}" aria-label="${deTete() || fini() ? n : T.appli}">
        ${boulier(M.ranger(n, etat.palier)).replaceAll("<button", "<span").replaceAll("</button>", "</span>").replace('<div class="rideau" hidden></div>', deTete() && !fini() ? '<div class="rideau clair"></div>' : "")}
        <span class="etiquette">${deTete() || fini() ? n : ""}</span></button>`;
    }).join("")}</div>`;
  }

  // La comptine : trois nombres qui se suivent, puis un trou ; ou, à écouter, tous les nombres jusqu'à trente.
  function bande() {
    if (ecoute()) return `<div class="trente">${Array.from({ length: 30 }, (_, i) => `<button class="case" data-faire="dansBande" data-valeur="${i + 1}">${i + 1}</button>`).join("")}</div>`;
    const { bande: suite, attendu } = etat.serie;
    return `<div class="rangee">${suite.map((n) => `<button class="case" data-faire="dansBande" data-valeur="${n}">${n}</button>`).join("")}<span class="case ${fini() ? "juste" : "trou"}" aria-live="polite">${fini() ? attendu : "?"}</span></div>`;
  }

  // La file : les canards vont vers la mare, le premier est celui qui en est le plus près.
  function laFile() {
    const { serie } = etat;
    const total = Math.min(10, etat.palier);
    const aDroite = etat.porte === "droite";
    const montrer = etat.porte === "place";
    const rangs = Array.from({ length: total }, (_, i) => (aDroite ? total - i : i + 1));
    const canards = rangs.map((n) => {
      const classe = [montrer && n === serie.attendu ? "entoure" : "", fini() && n === serie.attendu ? "juste" : "", etat.ratees.includes(n) && !montrer ? "ratee" : ""].join(" ");
      const dedans = `${canard(aDroite, n)}<small>${fini() ? n : ""}</small>`;
      return montrer ? `<span class="canard ${classe}">${dedans}</span>` : `<button class="canard ${classe}" data-faire="repondre" data-valeur="${n}" aria-label="${T.canardNo}${n}">${dedans}</button>`;
    }).join("");
    return `<div class="file">${aDroite ? "" : MARE}${canards}${aDroite ? MARE : ""}</div>`;
  }

  // Cinq billes sur une table ; un tissu, toujours de la même taille, en cache quelques-unes. La réponse le soulève.
  const PLACES = [[[11, 13], [25, 25], [37, 11], [47, 26]], [[66, 14], [92, 26], [79, 12], [70, 28], [93, 11]]];
  function laTable() {
    const { montre, nombre } = etat.serie;
    const billes = (places, n) => places.slice(0, n).map(([x, y]) => rond(x, y, 5)).join("");
    const tissu = '<path d="M59 7c4-4 8 0 12-2s8 1 12-1 8 1 12-1 7 2 7 6c-2 4 2 7 0 11s2 7-1 11c-4 3-8-1-12 1s-8-1-12 1-8-1-12 1-7-2-7-6c2-4-2-7 0-11s-2-7 1-10z" fill="#2f7fc4" stroke="#16304f" stroke-width="1"/><text x="80" y="25" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">?</text>';
    return `<svg class="table" viewBox="0 0 106 40" aria-hidden="true"><rect x="1" y="1" width="104" height="38" rx="7" fill="#f3dcb8" stroke="#a9814e" stroke-width="1.4"/>${billes(PLACES[0], montre)}${fini() ? `<rect x="59" y="4" width="43" height="32" rx="6" fill="#2f7fc4" opacity=".18"/>${billes(PLACES[1], nombre)}` : tissu}</svg>`;
  }

  // Doigts et dés : une ou deux images ; après la réponse, chaque partie dit combien elle en a.
  const lesMains = () => `<div class="mains ${etat.porte}">${etat.serie.images.map((x, i) => `<span>${etat.porte === "de" ? unDe(x) : uneMain(x)}<small>${fini() && etat.serie.parts.length > 1 ? etat.serie.parts[i] : ""}</small></span>`).join("")}</div>`;

  // Je décompose : les façons déjà trouvées, et une case vide pour chacune de celles qui restent.
  function lesFacons() {
    if (etat.jour) return ""; // une seule autre façon à trouver
    const { serie } = etat;
    const signe = etat.classe === 0 ? T.etEntre : " + ";
    const total = M.faconsDe(serie).length;
    return `<div class="facons">${Array.from({ length: total }, (_, i) => { const f = serie.trouvees[i]; return `<span class="${!f ? "vide" : fini() && i === serie.trouvees.length - 1 ? "neuve" : ""}">${f ? f.join(signe) : "?"}</span>`; }).join("")}</div>`;
  }
  // Le rond partagé : le tout en haut, ses deux parties en bas. Après une erreur, les billes du tout, chaque partie soulignée.
  function leRond() {
    const { nombre, montre, attendu, etat: ou } = etat.serie;
    const pas = 10;
    // Un trait sous chaque partie, avec son nombre : ni rouge ni blanc, pour ne pas parler de la couleur des billes.
    const souligne = (debut, n, couleur, ecrit) => `<path d="M${debut * pas + 2.500} 15h${n * pas - 5}" stroke="${couleur}" stroke-width="2.400" stroke-linecap="round"/><text x="${(debut + n / 2) * pas}" y="26.500" text-anchor="middle" font-size="10" font-weight="700" fill="${couleur}">${ecrit}</text>`;
    const aide = ou === "encore" || (fini() && !reussi()) || (etat.serie.essais > 0 && !evalue()) ? `<svg class="aide-rond" viewBox="-1 0 122 28" aria-hidden="true">${vraieRangee(nombre, 6, pas, 120)}${souligne(0, montre, "#7a3db0", montre)}${souligne(montre, attendu, "#0a8f8a", fini() ? attendu : "?")}</svg>` : "";
    return `<div class="rond-partage"><svg viewBox="0 0 46 29" aria-hidden="true"><path d="M19 11L9 21M27 11L37 21" stroke="#16304f" stroke-width=".6"/></svg><b class="tout">${nombre}</b><b class="partie">${montre}</b><b class="partie cherchee${fini() ? " juste" : ""}" aria-live="polite">${fini() ? attendu : etat.tape || "?"}</b></div>${aide}`;
  }

  // La table : une cuillère au-dessus de chaque assiette. Les cuillères rapportées sont jaunes ; celles en trop restent dessous.
  const CUILLERE_COUCHEE = (couleur, x, y) => `<g transform="translate(${x + 20} ${y}) rotate(90) scale(.5)">${CUILLERE(couleur)}</g>`;
  function tableMise(rapportees) {
    const { nombre, assiettes } = etat.serie;
    const { large, haut } = M.TABLE;
    const cuilleres = montreDeja() + rapportees;
    const enTrop = Math.max(0, cuilleres - nombre);
    const [l, h] = [large + 12, (etat.palier === 5 ? 2 : 3) * haut + 8];
    const places = assiettes.map(([px, py], i) => {
      const [x, y] = [px + 6, py + 6];
      const cuillere = i < cuilleres ? CUILLERE_COUCHEE(i < montreDeja() ? "#dfe6ec" : "#f9c23c", x + 2, y)
        : etat.trajet === "retour" && !fini() ? `<rect x="${x + 1}" y="${y - 0.500}" width="22" height="6" rx="3" fill="none" stroke="#f58220" stroke-width="1.200" stroke-dasharray="2.400 2"/>` : "";
      return `<circle cx="${x + 12}" cy="${y + 15.500}" r="9" fill="#fff" stroke="#16304f" stroke-width="1"/><circle cx="${x + 12}" cy="${y + 15.500}" r="5.500" fill="none" stroke="#a9c6dc" stroke-width=".9"/>${cuillere}`;
    }).join("");
    const reste = Array.from({ length: enTrop }, (_, i) => `<g transform="translate(${(l - 11 * enTrop) / 2 + 11 * i + 3} ${h + 3}) scale(.5)">${CUILLERE("#f9c23c")}</g>`).join("");
    return `<svg class="mise${enTrop ? " trop" : ""}" viewBox="0 0 ${l} ${h + (enTrop ? 24 : 0)}" role="img" aria-label="${T.activites[COUVERTS]}"><rect x="1" y="1" width="${l - 2}" height="${h - 2}" rx="7" fill="#f3dcb8" stroke="#a9814e" stroke-width="1.400"/>${places}${reste}</svg>`;
  }
  const montreDeja = () => (etat.porte === "manque" ? etat.serie.montre : 0);
  function couvert() {
    const { serie, trajet, prises } = etat;
    if (fini()) return tableMise(serie.attendu);
    if (trajet === "regarde") return tableMise(0);
    if (trajet === "retour") return tableMise(prises.length);
    return `${etat.porte === "chiffres" ? `<div class="nombre">${serie.nombre}</div>` : ""}<div class="tiroir" style="grid-template-columns:repeat(${serie.vrac.length / 2},auto)">${serie.vrac.map(([angle, dx, dy], i) => `<button class="${prises.includes(i) ? "prise" : ""}" style="translate:${(dx * 0.5).toFixed(2)}rem ${(dy * 0.4).toFixed(2)}rem" data-faire="prendre" data-valeur="${i}" aria-pressed="${prises.includes(i)}" aria-label="${T.couverts.cuillere}${i + 1}"><svg style="rotate:${angle}deg" viewBox="-1 0 12 40" aria-hidden="true">${CUILLERE("#f9c23c")}</svg></button>`).join("")}</div>`;
  }

  // Plus petit, plus grand : la pointe va vers le plus petit nombre.
  function lesSignes() {
    const { termes: [a, b], attendu } = etat.serie;
    const signe = ["&lt;", "=", "&gt;"];
    return `<div class="rangee"><div class="nombre">${a}</div><div class="nombre${fini() ? " juste" : " trou"}" aria-live="polite">${fini() ? signe[attendu] : "?"}</div><div class="nombre">${b}</div></div>
      <div class="touches signes">${signe.map((s, i) => `<button class="${fini() && i === attendu ? "juste" : ""}" data-faire="repondre" data-valeur="${i}" aria-label="${T.dits[i]}">${s}</button>`).join("")}</div>`;
  }

  function pairOuImpair() {
    return `<div class="touches parite">${T.pair.map((mot, i) => `<button class="${fini() && i === etat.serie.attendu ? "juste" : ""}" data-faire="repondre" data-valeur="${i}">${mot}</button>`).join("")}</div>`;
  }

  // Je range : on touche les cartes dans l'ordre, elles montent se poser à leur place.
  function rangement() {
    const { cartes, ordre, poses } = etat.serie;
    return `<div class="rangee">${ordre.map((n, i) => `<span class="case ${i >= poses ? "trou" : fini() && etat.ratees.includes(n) ? "ratee" : "juste"}">${i < poses ? n : ""}</span>`).join("")}</div>
      <div class="rangee">${cartes.map((n) => { const pose = ordre.indexOf(n) < poses; return `<button class="case${pose ? " parti" : etat.ratees.includes(n) ? " ratee" : ""}" data-faire="repondre" data-valeur="${n}"${pose ? " disabled" : ""}>${n}</button>`; }).join("")}</div>`;
  }

  // La ligne : dix cases en grande section (la bande numérique), une demi-droite graduée ensuite.
  function ligne() {
    const { nombre, debut } = etat.serie;
    const bande = etat.classe === 0;
    const montre = etat.porte === "placer" ? fini() : true;
    const points = Array.from({ length: bande ? 10 : 11 }, (_, i) => debut + i + (bande ? 1 : 0));
    const ecrit = (n) => (n % 5 === 0 || (bande && n === 1 && nombre !== 1) || (fini() && n === nombre) ? n : "");
    return `<div class="ligne${bande ? " bande" : ""}">${points.map((n) => {
      const dedans = `<span class="pointe">${montre && n === nombre && etat.porte !== "entre" ? "↓" : ""}</span><i></i><b>${etat.porte === "entre" ? (n === nombre ? n : fini() && n % 10 === 0 ? n : "") : ecrit(n)}</b>`;
      const classe = `point-ligne${n % 5 === 0 ? " gros" : ""}${n === nombre && (fini() || etat.porte === "entre") ? " ici" : ""}${etat.porte === "placer" && etat.ratees.includes(n) ? " ratee" : ""}`;
      return etat.porte === "placer" ? `<button class="${classe}" data-faire="repondre" data-valeur="${n}" aria-label="${T.graduation} ${n - debut + (bande ? 0 : 1)}">${dedans}</button>` : `<span class="${classe}">${dedans}</span>`;
    }).join("")}</div>`;
  }

  // Les chiffres à tracer, trait par trait, dans le sens où on les écrit à l'école (case de 100 sur 140).
  const TRACES = [
    ["M50 15C25 15 18 45 18 70C18 100 28 125 50 125C72 125 82 100 82 70C82 45 75 15 50 15"],
    ["M26 48L56 15L56 125"],
    ["M22 42C22 22 38 14 52 14C70 14 80 26 80 42C80 68 40 95 20 124L82 124"],
    ["M24 26C32 17 42 14 50 14C68 14 78 26 78 40C78 56 64 64 46 65C66 66 82 76 82 95C82 114 68 126 48 126C36 126 26 121 19 112"],
    ["M52 14L18 88L84 88", "M62 56L62 126"],
    ["M30 16L25 64C34 56 44 53 52 53C70 53 81 68 81 88C81 110 67 126 47 126C35 126 26 121 20 113", "M30 16L76 16"],
    ["M70 18C45 20 20 55 20 90C20 112 33 126 51 126C69 126 80 112 80 95C80 78 68 66 52 66C36 66 24 76 21 90"],
    ["M20 16L80 16L42 126", "M36 70L72 70"],
    ["M74 34C70 18 60 14 50 14C36 14 26 24 26 38C26 62 80 66 80 96C80 114 67 126 50 126C33 126 20 114 20 96C20 66 74 62 74 34"],
    ["M78 42C76 24 65 14 50 14C32 14 21 27 21 44C21 61 32 73 49 73C64 73 76 62 78 42L78 60C78 95 70 115 48 126"],
  ];
  function ardoise() {
    const traits = TRACES[etat.serie.nombre];
    return `<svg class="ardoise" viewBox="0 0 100 140" role="img" aria-label="${etat.serie.nombre}">
      ${traits.map((d) => `<path class="modele" d="${d}"/>`).join("")}${traits.map((d) => `<path class="trace" d="${d}"${fini() ? "" : ' style="visibility:hidden"'}/>`).join("")}
      ${fini() ? "" : '<path class="guide"/><circle class="depart-trait" r="7"/>'}</svg>`;
  }

  // Une réussite se voit : une coche et « Oui ! », avec la phrase s'il y en a une.
  // Une grande coche, sans mot : l'enfant ne lit pas forcément.
  const reussite = (phrase) => `<div class="message reussite"><span role="img" aria-label="${T.oui}">${trait(COCHE, 52, 4.5)}</span>${phrase ? `<b>${phrase}</b>` : ""}</div>`;
  // J'écris : une case par chiffre, les dizaines puis les unités. À la fin, le trait de l'enfant reste ;
  // si la réponse a été montrée, c'est le chiffre modèle qui s'affiche.
  const lignePoints = (trait) => trait.map((p) => p.join()).join(" ") + (trait.length === 1 ? ` ${trait[0].join()}` : "");
  function feuilles() {
    const chiffres = [...String(etat.serie.nombre)];
    const montre = etat.serie.etat === "montre";
    return `<div class="feuilles${chiffres.length > 2 ? " trois" : ""}">${chiffres.map((c, i) => `<div class="feuille${fini() && !montre ? " juste" : ""}">
      <svg data-case="${i}" viewBox="0 0 100 140" role="img" aria-label="${fini() ? c : chiffres.length > 1 ? T.places.at(i - chiffres.length) : T.activites[MANUSCRIT]}">
      ${montre ? TRACES[c].map((d) => `<path d="${d}"/>`).join("") : etat.encre[i].map((t) => `<polyline points="${lignePoints(t)}"/>`).join("")}</svg>
      ${chiffres.length > 1 && etat.classe > 0 ? `<small>${T.places.at(i - chiffres.length)}</small>` : ""}
      ${!fini() && etat.encre[i].length ? `<button class="gomme" data-faire="gommer" data-valeur="${i}" aria-label="${T.gommer}">${trait(CROIX, 26, 3.5)}</button>` : ""}</div>`).join("")}</div>`;
  }
  // Un nombre à écouter se redit après le conseil.
  const direAvis = () => dire(etat.avis, ...(etat.porte === "oreille" ? [mot(etat.serie.attendu)] : []));
  // Un autre nombre que le bon : l'enfant a pu mal compter, on le renvoie aux billes (ou à l'écoute, au mot). S'il n'est lu
  // qu'à peu près, on le dit et rien ne compte : c'est peut-être le bon, mal formé.
  // Un chiffre illisible ou à l'envers se réécrit sans compter d'erreur ; au troisième, on montre le modèle, et il le refait.
  function lireEncre() {
    const chiffres = [...String(etat.serie.nombre)].map(Number);
    const lus = chiffres.map((c, i) => window.MonBoulierEcriture.lire(etat.encre[i], c));
    const douteux = lus.findIndex((x) => typeof x !== "number");
    etat.avis = "";
    if (douteux < 0) {
      const nombre = Number(lus.join(""));
      if (nombre !== etat.serie.nombre) {
        etat.avis = T.jaiLu(nombre) + T.reprends[etat.porte];
        etat.encre = etat.encre.map((traits, i) => (lus[i] === chiffres[i] ? traits : []));
      }
      repondre(nombre);
      return;
    }
    // Déjà vu avec le modèle : on ne bloque pas un enfant dont l'écriture ne se lit pas.
    if (etat.serie.aide) { repondre(etat.serie.nombre); return; }
    lus.forEach((x, i) => { if (x === "envers") etat.serie.miroir |= i === lus.length - 1 ? 1 : 2; });
    etat.doutes += 1;
    if (etat.doutes === 3) { aider(); return; }
    const devines = lus.map((x, i) => x ?? window.MonBoulierEcriture.deviner(etat.encre[i], chiffres[i]));
    const autre = devines.every((x) => typeof x === "number") ? Number(devines.join("")) : null;
    etat.encre = etat.encre.map((traits, i) => ((autre === null ? typeof lus[i] === "number" : devines[i] === chiffres[i]) ? traits : []));
    if (autre === null) {
      etat.avis = lus[douteux] === "envers" ? T.envers(chiffres[douteux]) : T.illisible;
      dire(etat.avis);
    } else {
      etat.avis = T.jeCrois(autre) + T.reprends[etat.porte] + T.puisEcris;
      direAvis();
    }
    dessiner();
  }

  function message() {
    if (seulement(COMPTER)) return M.somme(etat.rangees) === etat.palier ? reussite("") : "";
    if (ecoute() || evalue()) return "";
    const { serie } = etat;
    if (etat.flash === "montre" || etat.flash === "attente") return "";
    // Après une erreur, une façon de couper le calcul ; avec la réponse, la même, pour la retenir.
    const chemin = M.chemin(serie) || (serie.etat === "encore" ? coupDePouce((n) => n) : "");
    if (etat.avis) return `<div class="message encore">${etat.avis}</div>`;
    if (etat.defi) return messageDefi();
    if (serie.etat === "encore") return `<div class="message encore">${(enColonnes() || seulement(COUVERTS)) && chemin ? chemin : `${T.encore}${chemin ? ` : ${chemin}` : ""}`}</div>`;
    const fin = fini() && conclusion((n) => n, (n) => M.rang(n, etat.langue, true));
    const conclut = !fin || !chemin ? fin : seulement(MOITIES) ? T.laMoitie(serie.nombre, `${chemin} = ${serie.attendu}`) : `${fin.split(" = ")[0]} = ${chemin} = ${serie.attendu}`;
    if (etat.epreuve && enColonnes() && serie.etat === "montre" && etat.ratees[0] === serie.attendu) return `<div class="message encore">${T.malPosee}</div>`;
    if (fin && reussi()) return reussite(dejaEntendu() ? "" : conclut);
    if (fin) return `<div class="message encore">${conclut}</div>`;
    // Une erreur d'évaluation : ce que l'enfant avait répondu, barré, puis la bonne réponse.
    if (serie.etat === "montre" && etat.epreuve) return `<div class="message encore"><s>${etat.ratees[0]}</s> ${T.montre}${serie.attendu}</div>`;
    if (serie.etat === "montre") return `<div class="message encore">${T.montre}${serie.attendu}</div>`;
    return reussi() ? reussite("") : "";
  }

  function panneau() {
    const a = action();
    const rangee = rangeeNombre();
    // Sur un écran en hauteur, le clavier de l'addition posée se met à côté : tout tient sans faire défiler.
    const cote = enColonnes() && document.documentElement.dataset.forme !== "large";
    return `<div class="consigne">${boutonVoix("direConsigne")}<h1${consigne().length > 60 ? ' class="longue"' : ""}>${lier(consigne())}</h1></div>
      ${rangee ? `<div class="rangee">${rangee}</div>` : ""}${enColonnes() && sorte() === "aposer" && etat.serie.etape !== "place" ? `<div class="en-ligne">${calculPose((n) => n)}</div>` : ""}${cote ? '<div class="cote">' : ""}${{ [COMPARER]: paire, [SUITE]: bande, [RANG]: rangBille() ? () => "" : laFile, [TRACER]: ardoise, [MANUSCRIT]: feuilles, [SIGNES]: lesSignes, [PARITE]: pairOuImpair, [MONTRER]: lesMains, [DECOMPOSER]: enFacons() ? lesFacons : leRond, [COUVERTS]: couvert, [CADRE]: leCadre, [CACHEES]: surTable() ? laTable : () => "", [RANGER]: rangement, [DROITE]: ligne, [COLONNES]: posee, [RETRAIT]: posee }[etat.activite]?.() ?? ""}${touches()}${cote ? "</div>" : ""}
      ${seCache() && !fini() && !etat.epreuve && !etat.jour ? `<button class="cacher" data-faire="cacher" aria-pressed="${etat.sansBoulier}">${etat.sansBoulier ? T.montrerBoulier : T.cacher}</button>` : ""}
      <div class="bas"><div aria-live="polite">${message()}</div>${etat.serie && defiPossible() ? `<button class="action defi" data-faire="essayerDefi">${T.defi(M.pousseesMini(etat.serie.nombre))}</button>` : ""}${a ? `<button class="action${a.suivant ? " suivant" : ""}" data-faire="action">${a.nom}${a.suivant ? trait(FLECHE_SUITE, 30, 3.5) : ""}</button>` : ""}</div>`;
  }

  const versOu = () => C.apresBravo(memoire.reponses(), memoire.evaluations(), etat.classe, etat.palier, etat.activite, contexte().m);

  // « Changer d'activité » : la suivante du menu, puis le menu suivant. Celle qu'on laisse garde le point bleu.
  const autreActivite = () => C.autreActivite(memoire.reponses(), memoire.evaluations(), etat.classe, etat.palier, etat.activite);

  // Le gros bouton de la fin dit où il mène : l'évaluation, la façon de jouer d'après, l'activité d'après. S'il y a
  // eu trop d'erreurs, c'est « Encore ».
  function grosBouton() {
    const { encore, evaluer, menu, activite, porte, niveau, demain } = versOu();
    if (encore) return { nom: T.encore, faire: "continuer" };
    if (niveau) return { nom: memeClasse() ? T.passer : T.continuer, faire: "versSuite", fini: true };
    if (demain) return { nom: T.termine, faire: "versSuite" };
    if (menu && activite !== etat.activite) return { activite, nom: T.activites[activite], image: `<span class="vignette">${dessin(activite)}</span>`, faire: "versSuite", fini: true };
    if (evaluer) return { nom: nomDesEvaluations(), image: feuille(5), faire: "versSuite" };
    return { nom: seulement(FLASH) ? T.vitesses[portes().indexOf(porte)] : porte === `${etat.porte}-tete` ? T.tete : nomDit(porte), faire: "versSuite" };
  }

  // Dix bonnes réponses : la suite en gros ; l'enfant peut toujours refaire, ou passer à une autre activité.
  // L'activité terminée, sa coche verte se montre ici aussi.
  function fete() {
    const gros = grosBouton();
    const boules = Array.from({ length: 10 }, (_, i) => `<i class="${i < 5 ? "r" : ""}"></i>`).join("");
    const phrase = seulement(COMPTER) ? T.jusquIci + etat.palier : etat.serie.bonnes + T.bonnes + (revient(contexte().m) ? `<br>${T.autreJour}` : "");
    // La grande coche : l'étape est sue (grande section), ou l'activité est finie.
    const sue = C.parJour({ classe: etat.classe, activite: etat.activite }) ? C.entrainee(memoire.reponses(), memoire.evaluations(), etat.classe, etat.palier, etat.activite, contexte().m) : gros.fini;
    // Quand le bouton orange mène déjà à cette autre activité, un seul bouton suffit.
    const autre = autreActivite();
    const changer = gros.activite !== undefined && gros.activite === autre?.activite ? "" : `<button class="action clair" data-faire="changer">${autre ? dessin(autre.activite) : trait(GRILLE, 34, 2.6)}${T.changer}</button>`;
    const encore = gros.faire === "continuer" ? "" : `<button class="action clair" data-faire="continuer">${T.encore}</button>`;
    return `<div class="fete" role="dialog" aria-modal="true" aria-label="${T.bravo}"><div class="carton">
      <div class="titre">${sue ? `<span class="grande-coche" aria-hidden="true">${trait(COCHE, 62, 4.5)}</span>` : ""}<h1>${T.bravo}</h1>${boutonVoix("direFete")}</div><div class="boules">${boules}</div><p>${phrase}</p>
      <div class="choix"><button class="action suivant principal" data-faire="${gros.faire}">${gros.image ?? ""}${gros.nom}${trait(FLECHE_SUITE, 30, 3.5)}</button></div><div class="choix">${encore}${changer}</div></div></div>`;
  }

  // ---- Le bilan ----

  const MARQUES = { connu: COCHE, revoir: '<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 3v5h-5"/>', encours: "" };

  function evaluationsReussies() {
    const toutes = memoire.evaluations();
    const faites = toutes.map((x) => ({ a: E.activiteDe(x), c: x.c, p: x.p })).filter((x) => E.activiteValide(toutes, x.c, x.p, x.a));
    const uniques = [...new Map(faites.map((e) => [`${e.a}|${e.p}`, e])).values()];
    return uniques.length ? `<div class="reussies"><b>${T.reussies}</b>${uniques.map((e) => `<span>${dessin(e.a)}${trait(COCHE, 26, 4.5)}<small>${T.jusqua}${e.p}</small></span>`).join("")}</div>` : "";
  }

  function ecranBilan() {
    const b = M.bilan(memoire.reponses());
    const detail = `<button class="lien" data-faire="detail">${T.detail}</button>`;
    if (b.nombres.length === 0) return `<main class="ecran"><div class="titre"><h1>${T.bilanVide}</h1>${boutonVoix("direBilan")}</div>${evaluationsReussies()}${detail}</main>`;
    const plusGrand = Math.max(...memoire.reponses().filter((l) => l.a !== COMPTER && (l.a <= FLASH || l.a === MANUSCRIT)).map((l) => l.p));
    const jusque = plusGrand <= 10 ? 10 : plusGrand <= 20 ? 20 : Math.ceil(plusGrand / 10) * 10;
    const etats = new Map(b.nombres.map((x) => [x.n, x.etat]));
    const cases = Array.from({ length: jusque }, (_, i) => {
      const e = etats.get(i + 1) || "";
      return `<button class="${e}" data-faire="direCase" data-valeur="${i + 1}" aria-label="${i + 1}${e ? `, ${T[{ connu: "connus", revoir: "revoirs", encours: "encours" }[e]]}` : ""}">${i + 1}${MARQUES[e] ? trait(MARQUES[e], 18, 4) : ""}</button>`;
    }).join("");
    const legende = [["connu", T.connus], ["encours", T.encours], ["revoir", T.revoirs]].map(([e, nom]) => `<span><i class="${e}">${MARQUES[e] ? trait(MARQUES[e], 18, 4) : ""}</i>${nom}</span>`).join("");
    return `<main class="ecran bilan"><div class="titre"><h1>${T.trouve(b.justes)}</h1>${boutonVoix("direBilan")}</div>
      <div class="grille${jusque > 20 ? " cent" : ""}">${cases}</div><div class="legende">${legende}</div>${evaluationsReussies()}${detail}</main>`;
  }

  function depuis(periode) {
    const minuit = new Date();
    minuit.setHours(0, 0, 0, 0);
    if (periode === 1) minuit.setDate(minuit.getDate() - 6);
    return periode === 2 ? 0 : minuit.getTime();
  }
  const nomPorte = (m, activite) => (m.startsWith("flash-") ? T.seconde(M.secondesFlash(m)) : m.startsWith("table-") ? T.table(m.split("-")[1])
    : [T.porteDetail[m.split("-")[0]] ?? titreDePorte(m.split("-")[0], activite).toLowerCase(), { tete: T.tete, cache: T.cache }[m.split("-").at(-1)]?.toLowerCase()].filter(Boolean).join(", "));

  function ecranDetail() {
    const b = M.bilan(memoire.reponses().filter((l) => l.t >= depuis(etat.periode)));
    const onglets = `<div class="onglets">${T.periodes.map((nom, i) => `<button data-faire="periode" data-valeur="${i}" aria-pressed="${i === etat.periode}">${nom}</button>`).join("")}</div>`;
    const liste = (lignes) => (lignes.length ? `<ul>${lignes.map((x) => `<li>${x}</li>`).join("")}</ul>` : `<p>${T.aucun}</p>`);
    const parEtat = (e) => b.nombres.filter((x) => x.etat === e);
    const corps = b.activites.length === 0 ? `<p>${T.rien}</p>` : `
      <p class="resume">${T.resume(b)}${b.poussees.total ? `<br>${T.poussees(b.poussees)}` : ""}</p>
      <section><h2>${T.parActivite}</h2><table><thead><tr>${T.colonnes.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>
      ${b.activites.map((l) => `<tr><th>${T.activites[l.a]}${nomPorte(l.m, l.a) ? ` <small>${nomPorte(l.m, l.a)}</small>` : ""}</th><td>${T.jusqua}${l.p}</td><td>${l.total}</td><td>${l.justes}</td><td>${l.fausses}</td><td>${l.aidees}</td></tr>`).join("")}</tbody></table></section>
      <div class="deux"><section><h2>${T.nombresARevoir}</h2>${liste(parEtat("revoir").sort((x, y) => y.fausses / y.total - x.fausses / x.total || x.n - y.n).map((x) => T.surFois(`<b>${x.n}</b>`, x.fausses, x.total)))}
      ${b.aides.length ? `<h2>${T.avecAide}</h2><p>${b.aides.map(([c, fois]) => `<b>${c}</b>${fois > 1 ? ` (${fois})` : ""}`).join(", ")}</p>` : ""}
      <h2>${T.nombresConnus}</h2><p>${parEtat("connu").map((x) => x.n).join(", ") || T.aucun}</p></section>
      <section><h2>${T.confusions}</h2>${liste(b.confusions.slice(0, 40).map((c) => T.confusion(c, c.activites.map((a) => T.activites[a]).join(", "))))}</section></div>`;
    const dites = (a, x) => (a === SIGNES ? ["<", "=", ">"][x] : a === PARITE ? T.pair[x] : x);
    const toutes = memoire.evaluations();
    const uneErreur = (x, q) => {
      const a = E.activiteDe(x);
      const quoi = E.ecrite(x, q) || (a === PARITE ? q.k : E.EVALUATIONS.find((e) => e.id === x.e).portes.length > 1 || a === PROBLEMES ? nomPorte(q.m, a) : "");
      return `${quoi ? `${quoi} : ` : ""}<b>${dites(a, q.n)}</b> → ${dites(a, q.r)}`;
    };
    const nomDe = (x) => { const a = E.activiteDe(x); const plusieurs = E.pour(x.c, x.p, a).length > 1; return `${T.activites[a]}${plusieurs ? ` <small>${(T.nomsEvaluation[x.e] ?? nomPorte(x.q[0].m, a)).toLowerCase()}</small>` : ""}`; };
    const recentes = toutes.filter((x) => x.t >= depuis(etat.periode)).reverse();
    const tableEvaluations = recentes.length ? `<section><h2>${T.evaluations}</h2><table class="table-evaluations"><thead><tr>${T.colonnesEvaluation.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${recentes.map((x) => `<tr class="${E.reussie(x) ? "reussie" : ""}"><td>${new Date(x.t).toLocaleDateString(etat.langue)}</td><th>${nomDe(x)}</th><td>${T.jusqua}${x.p}</td><td>${E.essai(toutes, x)}</td><td>${E.note(x)} / ${x.q.length}</td><td>${x.q.filter((q) => q.r !== null).map((q) => uneErreur(x, q)).join(", ")}</td></tr>`).join("")}</tbody></table></section>` : "";
    const vider = etat.effacement
      ? `<button class="danger" data-faire="viderSur">${T.viderSur}</button><button class="lien" data-faire="annuler">${T.annuler}</button>`
      : `<button class="lien" data-faire="vider">${T.vider}</button>`;
    return `<main class="detail">${onglets}${tableEvaluations}${corps}<p class="note">${T.note} ${memoire.suivie() ? T.noteSuivi : T.noteAppareil}</p>${memoire.reponses().length + memoire.evaluations().length && !memoire.suivie() ? `<div class="titre">${vider}</div>` : ""}</main>`;
  }

  // « ● Suivi · Léa · CP · Se déconnecter », sous le titre des deux premiers écrans : toujours le même élément.
  const repere = Object.assign(document.createElement("div"), { id: "suivi-repere", className: "suivi-repere" });
  function placerRepere() {
    if (!memoire.deMonEspace()) { repere.remove(); return; }
    memoire.dessinerRepere(repere);
    if (etat.ecran === "classe" || etat.ecran === "activites") racine.querySelector(".haut").after(repere);
    else repere.remove();
  }

  function dessiner() {
    T = TEXTES[etat.langue];
    document.documentElement.lang = etat.langue;
    document.title = etat.langue === "fr" || !memoire.reglages().langue ? TITRE_DE_LA_PAGE : `${T.appli} | maths&go`;
    document.body.classList.toggle("bleu", etat.bleu);
    const focus = document.activeElement?.dataset?.faire && `[data-faire="${document.activeElement.dataset.faire}"]${document.activeElement.dataset.valeur ? `[data-valeur="${document.activeElement.dataset.valeur}"]` : ""}`;
    const signature = [etat.ecran, etat.activite, etat.porte, etat.palier, etat.langue, document.documentElement.dataset.forme].join();
    if (etat.ecran === "jeu" && racine.dataset.signature === signature) {
      racine.querySelector(".haut").outerHTML = haut();
      racine.querySelector(".panneau").innerHTML = panneau();
    } else {
      const corps = { classe: ecranClasse, activites: ecranActivites, groupe: ecranGroupe, jour: ecranJour, portes: ecranPortes, evaluations: ecranPortes, annonce: ecranAnnonce, resultat: ecranResultat, bilan: ecranBilan, detail: ecranDetail, niveau: ecranNiveau }[etat.ecran];
      racine.innerHTML = haut() + (corps ? corps() : `<main class="jeu${grand() ? " grand" : ""}${enColonnes() ? " colonnes" : ""}">${avecBoulier() ? boulier() : ""}<div class="panneau">${panneau()}</div></main>`);
      racine.dataset.signature = signature;
      window.scrollTo(0, 0);
    }
    placerRepere();
    if (etat.ecran === "jeu" && avecBoulier()) placerBilles();
    if (etat.ecran === "jeu" && seulement(TRACER)) reprendreTrait();
    racine.querySelector(".fete")?.remove();
    if (etat.fete) {
      racine.insertAdjacentHTML("beforeend", fete());
      racine.querySelector(".fete .principal").focus({ preventScroll: true });
    }
    if (focus && !etat.fete) racine.querySelector(focus)?.focus({ preventScroll: true });
  }

  // ---- Les gestes ----

  const FAIRE = {
    retour: () => {
      const choix = evaluations().length > 1 ? "evaluations" : "portes";
      if (etat.ecran === "jeu" && etat.epreuve && !evalue()) quitterRevoir();
      else if (etat.ecran === "jeu" && etat.epreuve) aller(choix);
      else if (etat.ecran === "jeu" && etat.jour) aller("jour");
      else if (etat.ecran === "jeu") aller(choixAFaire() ? "portes" : "groupe");
      else aller({ resultat: choix, annonce: choix, evaluations: "portes", portes: "groupe", groupe: "activites", jour: "activites", niveau: "activites", detail: "bilan" }[etat.ecran] || "classe");
    },
    langue: () => { taire(); etat.langue = etat.langue === "fr" ? "en" : "fr"; garder(); dessiner(); },
    billes: (v) => { etat.bleu = v === "bleu"; garder(); dessiner(); },
    voix: (v) => { etat.voix = v === "toujours"; garder(); dessiner(); },
    son: (v) => { etat.son = v === "oui"; garder(); if (etat.son) sonner(); dessiner(); },
    essayerDefi,
    classe: (v) => { classeChoisie = true; etat.classe = Number(v); etat.palier = M.CLASSES[etat.classe].paliers[0]; garder(); aller("activites"); },
    palier: (v) => { etat.palier = Number(v); garder(); taire(); dessiner(); },
    cacher: () => { etat.sansBoulier = !etat.sansBoulier; dessiner(); },
    // Le groupe se lit une fois, quand on l'ouvre ; en y revenant, il se tait.
    menu: (v) => { etat.menu = v; aller("groupe"); direSeul(...lectureGroupe()); },
    // Écouter la comptine : la voix part du nombre touché. Ailleurs, elle dit seulement ce nombre.
    dansBande: (v) => dire(...Array.from({ length: ecoute() ? 31 - Number(v) : 1 }, (_, i) => [mot(Number(v) + i), cible("dansBande", Number(v) + i)])),
    activite: (v) => { etat.sansBoulier = false; ouvrir(Number(v)); },
    porte: (v) => commencer(v),
    evaluations: choisirEvaluation, annoncer, poserQuestion, revoirErreurs, erreurs: () => revoir(0),
    apresEvaluation: () => { if (etat.epreuve.finitNiveau) montrerNiveau(); else suivre(C.apresEvaluation(memoire.reponses(), memoire.evaluations(), etat.epreuve.e)); },
    refaireEtape: () => { if (aRefaire()) suivre(aRefaire()); else dessiner(); },
    passerSuite: () => { Object.assign(etat, N.suite(memoire.evaluations(), memoire.reponses(), etat.classe, etat.palier)); garder(); aller("activites"); },
    partirAilleurs: () => taire(), // un lien : le navigateur fait le reste
    direNiveau: () => dire(...lectureNiveau()),
    versSuite: () => suivre(versOu()),
    // « -tete » : pour les calculs, la même façon de jouer, boulier caché.
    versPorte: (v, dabord) => { etat.sansBoulier = seCache() && v.endsWith("-tete"); commencer(etat.sansBoulier ? v.replace("-tete", "") : v, dabord); },
    direAnnonce: () => dire(...lectureAnnonce()),
    direResultat: () => dire(...lectureResultat()),
    continuer: () => { if (seulement(COMPTER)) { preparer(); direSeul(consigne()); } else questionSuivante(); },
    changer: () => {
      const autre = autreActivite();
      etat.sansBoulier = false;
      if (!autre) { aller("activites"); return; }
      etat.menu = autre.menu;
      ouvrir(autre.activite);
    },
    maison: () => aller("activites"),
    jour: () => ouvrirJour(),
    autreCarte,
    finirJour: () => aller("activites"),
    caseDuJour: (v) => ouvrirCase(Number(v)),
    jeton: (v) => poserJeton(Number(v)),
    bilan: () => aller("bilan"),
    detail: () => aller("detail"),
    periode: (v) => { etat.periode = Number(v); dessiner(); },
    vider: () => { etat.effacement = true; dessiner(); },
    annuler: () => { etat.effacement = false; dessiner(); },
    viderSur: () => { memoire.toutEffacer(); aller("detail"); },
    direBilan: () => { const b = M.bilan(memoire.reponses()); dire(b.nombres.length ? T.trouve(b.justes) : T.bilanVide); },
    direCase: (v) => dire(mot(Number(v))),
    action: () => action()?.faire(),
    repondre: (v) => repondre(Number(v)),
    prendre: (v) => prendre(Number(v)),
    chiffre: (v) => taper(v),
    gommer: (v) => { etat.encre[v] = []; etat.avis = ""; dessiner(); },
    effacer, valider: validerTape, viser,
    direClasse: () => dire(...lectureClasse()),
    direActivites: () => dire(...lectureActivites()),
    direGroupe: () => dire(...lectureGroupe()),
    direPortes: () => dire(...lecturePortes()),
    direFete: () => dire(T.bravo, ...(etat.serie && revient(contexte().m) ? [T.autreJour] : []), ...lectureFete()),
    direConsigne: () => { dire(...toutLEnonce()); if (!fini()) lancerClaps(); },
    ecouterClaps: () => { taire(); lancerClaps(); },
    direNombre: () => dire(mot(etat.serie.nombre)),
  };
  racine.addEventListener("click", (e) => {
    const b = e.target.closest("[data-faire]");
    if (b) FAIRE[b.dataset.faire](b.dataset.valeur);
    // Au clavier (Entrée, Espace), une bille se pousse sans passer par le doigt.
    const bille = e.target.closest(".bille");
    if (bille && e.detail === 0 && Date.now() - lache > 700) pousserBille(Number(bille.dataset.r), Number(bille.dataset.i));
  });

  function gesteIci(r, i) {
    if (!pousse()) return null;
    const facon = seulement(CONTINUER) ? "un" : seulement(COMPTER) ? (parDix() ? "dix" : "un") : "";
    const g = M.geste(etat.rangees, r, i, facon, seulement(COMPTER) ? etat.palier : 10 * etat.rangees.length);
    // Je continue : le départ est acquis, on ne le défait pas.
    return g && seulement(CONTINUER) && !g.versGauche && M.somme(etat.rangees) <= etat.serie.montre ? null : g;
  }
  function pousserBille(r, i) {
    const g = gesteIci(r, i);
    if (!g) return;
    etat.rangees[r] = g.reste;
    if (etat.serie?.etat === "encore") etat.serie.etat = "cherche";
    etat.avis = "";
    if (etat.defi) suivreDefi();
    else if (seulement(CONSTRUIRE) && etat.porte !== "claps") etat.serie.poussees += 1; // une bille par claquement : c'est permis
    if (seulement(COMPTER)) {
      const n = M.somme(etat.rangees);
      if (n === etat.palier) {
        dire(mot(n), T.compteFini + mot(n));
        memoire.noterCompte(etat.classe, etat.palier);
        feter();
      } else dire(mot(n));
    }
    if (seulement(CONTINUER)) dire(mot(M.somme(etat.rangees)));
    dessiner();
  }

  // On touche une bille, ou on la fait glisser : elle emmène celles qui sont devant elle.
  let prise = null;
  let lache = 0;
  racine.addEventListener("pointerdown", (e) => {
    const bille = e.target.closest(".bille");
    if (!bille || !pousse() || (e.pointerType === "mouse" && e.button !== 0)) return;
    // Une paume posée, ou un doigt dont la fin ne nous est pas parvenue, ne doit pas bloquer les billes : le dernier doigt gagne.
    if (prise) lacher({ pointerId: prise.id }, true);
    const r = Number(bille.dataset.r);
    const i = Number(bille.dataset.i);
    const g = gesteIci(r, i);
    if (!g) return;
    const m = mesures();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const billes = [...racine.querySelectorAll(`.bille[data-r="${r}"]`)].filter((b) => b.dataset.i >= g.de && b.dataset.i <= g.a);
    prise = { id: e.pointerId, r, i, g, x: e.clientX, dx: 0, rem, vide: m.large - 10 * m.bille, m, n: etat.rangees[r], billes };
    try { bille.setPointerCapture(e.pointerId); } catch { /* le doigt est déjà levé */ }
  });
  racine.addEventListener("pointermove", (e) => {
    if (!prise || e.pointerId !== prise.id) return;
    const dx = (e.clientX - prise.x) / prise.rem;
    prise.dx = prise.g.versGauche ? Math.max(-prise.vide, Math.min(0, dx)) : Math.min(prise.vide, Math.max(0, dx));
    prise.tire = prise.tire || Math.abs(dx) > 1;
    if (!prise.tire) return;
    prise.billes.forEach((b) => { b.classList.add("tenue"); b.style.left = `${gaucheBille(prise.m, Number(b.dataset.i), prise.n) + prise.dx}rem`; });
  });
  function lacher(e, annule) {
    if (!prise || e.pointerId !== prise.id) return;
    const p = prise;
    prise = null;
    lache = Date.now();
    p.billes.forEach((b) => b.classList.remove("tenue"));
    if (!annule && (!p.tire || Math.abs(p.dx) > Math.min(p.vide / 3, 2))) pousserBille(p.r, p.i);
    else if (racine.querySelector(".boulier")) placerBilles();
  }
  // Sur la fenêtre : le doigt peut se lever hors du boulier.
  window.addEventListener("pointerup", (e) => lacher(e, false));
  window.addEventListener("pointercancel", (e) => lacher(e, true));
  // Je trace : le doigt suit le trait depuis le point orange ; le trait se colore derrière lui. S'il s'écarte
  // ou se lève, ce qui est fait reste fait, et le point orange dit où reprendre.
  let trace = null;
  function preparerTrait(numero) {
    trace = null;
    const chemin = racine.querySelectorAll(".ardoise .trace")[numero];
    if (!chemin || fini()) return;
    const longueur = chemin.getTotalLength();
    const nb = Math.ceil(longueur / 2);
    const points = Array.from({ length: nb + 1 }, (_, i) => chemin.getPointAtLength((i * longueur) / nb));
    trace = { numero, chemin, longueur, points, ici: 0, doigt: null };
    montrerTrait();
  }
  // L'écran a tourné : le tracé reprend où il en était.
  function reprendreTrait() {
    const { numero = 0, ici = 0 } = trace || {};
    [...racine.querySelectorAll(".ardoise .trace")].slice(0, numero).forEach((c) => { c.style.visibility = "visible"; });
    preparerTrait(numero);
    if (trace && ici) { trace.ici = ici; montrerTrait(); }
  }
  function montrerTrait() {
    const { chemin, longueur, points, ici } = trace;
    chemin.style.visibility = ici ? "visible" : "hidden";
    chemin.style.strokeDasharray = `${(ici / (points.length - 1)) * longueur} ${longueur + 1}`;
    const point = racine.querySelector(".depart-trait");
    point.setAttribute("cx", points[ici].x);
    point.setAttribute("cy", points[ici].y);
    // Une petite flèche devant le point : dans quel sens partir.
    const a = points[Math.min(points.length - 1, ici + 5)];
    const b = points[Math.min(points.length - 1, ici + 9)];
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const bord = (ecart) => `${b.x - 6 * Math.cos(angle + ecart)} ${b.y - 6 * Math.sin(angle + ecart)}`;
    racine.querySelector(".guide").setAttribute("d", ici > points.length - 10 ? "" : `M${bord(0.7)}L${b.x} ${b.y}L${bord(-0.7)}`);
  }
  function suivreTrait(e) {
    const boite = racine.querySelector(".ardoise").getBoundingClientRect();
    const x = ((e.clientX - boite.left) / boite.width) * 100;
    const y = ((e.clientY - boite.top) / boite.height) * 140;
    const avant = trace.ici;
    for (let k = trace.ici; k <= Math.min(trace.points.length - 1, trace.ici + 6); k += 1) {
      if (Math.hypot(trace.points[k].x - x, trace.points[k].y - y) < 13) trace.ici = k;
    }
    if (trace.ici === avant) return;
    montrerTrait();
    if (trace.ici < trace.points.length - 1) return;
    trace.chemin.style.strokeDasharray = "";
    const dernier = trace.numero === TRACES[etat.serie.nombre].length - 1;
    if (dernier) { trace = null; repondre(etat.serie.nombre); } else preparerTrait(trace.numero + 1);
  }
  racine.addEventListener("pointerdown", (e) => {
    if (!trace || trace.doigt !== null || !e.target.closest(".ardoise")) return;
    trace.doigt = e.pointerId;
    suivreTrait(e);
  });
  racine.addEventListener("pointermove", (e) => {
    if (!trace || trace.doigt !== e.pointerId) return;
    // Un doigt rapide saute des points : on relit tous ceux que le navigateur a gardés.
    for (const p of e.getCoalescedEvents?.() || []) if (trace?.doigt === e.pointerId) suivreTrait(p);
    if (trace?.doigt === e.pointerId) suivreTrait(e);
  });
  for (const nom of ["pointerup", "pointercancel"]) window.addEventListener(nom, (e) => { if (trace?.doigt === e.pointerId) trace.doigt = null; });

  // J'écris : chaque trait du doigt s'ajoute à l'encre de sa case.
  let plume = null;
  const pointEncre = (e) => [["clientX", "left", "width", 100], ["clientY", "top", "height", 140]].map(([c, bord, taille, max]) => Math.round(Math.max(3, Math.min(max - 3, ((e[c] - plume.boite[bord]) / plume.boite[taille]) * max)) * 10) / 10);
  racine.addEventListener("pointerdown", (e) => {
    const feuille = e.target.closest(".feuille svg[data-case]");
    if (!feuille || plume || fini() || (e.pointerType === "mouse" && e.button !== 0)) return;
    plume = { doigt: e.pointerId, boite: feuille.getBoundingClientRect(), points: [], ligne: document.createElementNS(feuille.namespaceURI, "polyline") };
    plume.points.push(pointEncre(e));
    etat.encre[feuille.dataset.case].push(plume.points);
    feuille.append(plume.ligne);
    plume.ligne.setAttribute("points", lignePoints(plume.points));
  });
  racine.addEventListener("pointermove", (e) => {
    if (!plume || plume.doigt !== e.pointerId) return;
    const relus = e.getCoalescedEvents?.() || [];
    plume.points.push(...(relus.length ? relus : [e]).map(pointEncre));
    plume.ligne.setAttribute("points", lignePoints(plume.points));
  });
  for (const nom of ["pointerup", "pointercancel"]) {
    window.addEventListener(nom, (e) => {
      if (!plume || plume.doigt !== e.pointerId) return;
      plume = null;
      if (etat.ecran !== "jeu" || !seulement(MANUSCRIT) || fini()) return;
      etat.avis = "";
      if (etat.serie.etat === "encore") etat.serie.etat = "cherche";
      dessiner();
    });
  }

  // Un appui long ne doit ni sélectionner, ni copier, ni emporter le boulier (iPad).
  for (const nom of ["contextmenu", "selectstart", "dragstart"]) document.addEventListener(nom, (e) => e.preventDefault());

  // Un vrai clavier marche aussi pour répondre.
  document.addEventListener("keydown", (e) => {
    // Le code retapé dans « C'est toujours toi ? » n'est pas une réponse.
    if (e.target.closest?.("[data-suivi-garde]")) return;
    if (etat.ecran !== "jeu" || etat.fete || !etat.serie || e.ctrlKey || e.metaKey || e.altKey) return;
    const genre = clavier();
    if (/^\d$/.test(e.key) && ["chiffres", "nombres", "dix"].includes(genre)) { taper(e.key); e.preventDefault(); }
    else if (e.key === "Backspace" && genre) { effacer(); e.preventDefault(); }
    else if (e.key === "Enter" && (etat.tape !== "" || enColonnes()) && !fini()) { validerTape(); e.preventDefault(); }
    else if (e.key === "Enter" && document.activeElement?.tagName !== "BUTTON") { action()?.faire(); e.preventDefault(); }
  });

  // ---- La taille ----

  function ajuster() {
    const l = window.innerWidth;
    const h = window.innerHeight;
    const forme = l < 600 ? "petite" : l > h * 1.1 ? "large" : "haute";
    const [largeur, hauteur] = { petite: [48, 80], large: [118, 76], haute: [82, 108] }[forme];
    const rem = Math.max(4.5, Math.min(l / largeur, h / hauteur, 16));
    document.documentElement.style.fontSize = `${rem}px`;
    const change = document.documentElement.dataset.forme !== forme;
    document.documentElement.dataset.forme = forme;
    if (change && racine.dataset.signature) dessiner();
  }
  window.addEventListener("resize", ajuster);
  ajuster();
  // Le professeur arrive de Ma classe sur un exercice précis ; une adresse qui ne dit rien de connu laisse l'appli au début.
  function allerVoir() {
    const { c, p, a, m = "", d = "" } = memoire.voir();
    if (!/^\d$/.test(c) || !M.CLASSES[c]?.paliers.includes(Number(p))) return;
    classeChoisie = true;
    Object.assign(etat, { classe: Number(c), palier: Number(p), ecran: "activites" });
    const activite = Number(a);
    const menu = a ? groupes().find((g) => M.activites(etat.palier, g, etat.classe).includes(activite)) : null;
    if (!menu) return;
    Object.assign(etat, { menu, activite, ecran: "portes" });
    const cachee = seCache() && m.endsWith("-tete");
    if (portes().includes(cachee ? m.replace("-tete", "") : m)) FAIRE.versPorte(m, d.split(".").filter((x) => /^\d+$/.test(x)).map(Number));
  }

  const toutAcquerir = () => { for (const p of M.CLASSES[0].paliers) for (const g of M.groupes(p, 0)) for (const a of M.activites(p, g, 0)) acquerir(p, a); };
  let suivie = false;
  memoire.demarrer(() => { suivie = memoire.suivie(); reprendreReglages(); toutAcquerir(); if (memoire.voir()) allerVoir(); dessiner(); }, (quoi) => {
    // L'élève se déconnecte : son écran, sa carte et sa question partent avec lui. La page peut revenir par « précédent ».
    const sortie = suivie && !memoire.suivie();
    suivie = memoire.suivie();
    if (quoi === "repere") placerRepere();
    if (sortie) {
      for (const sien of [cartes, enPause, dernieres]) Object.keys(sien).forEach((x) => delete sien[x]);
      etat.jour = null;
      aller("classe");
    }
    if (quoi === "repere") return;
    toutAcquerir();
    if (etat.ecran === "jour" && !suivreCarte()) aller("activites");
    // Des réponses arrivent d'un autre appareil : le bilan, la carte et le menu les montrent ; un jeu en cours ne bouge pas.
    else if (["jour", "activites", "groupe", "bilan", "detail"].includes(etat.ecran)) dessiner();
  });
})();
