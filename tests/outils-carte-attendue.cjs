// Ce que la carte de Défi calcul doit montrer, lu dans le moteur : les recettes
// d'écran comparent la page à la carte d'aujourd'hui, au lieu d'un nombre
// d'étoiles écrit le jour du lot (il changeait à chaque étoile ajoutée, et la
// recette devenait rouge sans défaut).
"use strict";

const NOMS = {1: "Le CP", 2: "Le CE1", 3: "Le CE2", 4: "Le CM1", 5: "Le CM2", 6: "La 6e", 7: "La 5e", 8: "La 4e", 9: "La 3e", 10: "La seconde", 11: "La première, spécialité maths"};

module.exports = {
  // La dernière ceinture d'une classe sans réglage : la première depuis
  // le 23/12/2026. Le jour où une autre s’ouvre, c’est ici que ça change.
  OUVERTES: 11,
  // Toutes celles du moteur, comme les voit le mode professeur.
  toutes: CORE => Math.max(...CORE.carte().lignes.map(l => l.etage)),
  lignes: (CORE, etage) => CORE.carte().lignes.filter(l => l.etage === etage),
  // Les étoiles d'une ligne, trouvée par un morceau de son nom.
  ligne: (CORE, etage, nom) => {
    const l = CORE.carte().lignes.find(x => x.etage === etage && x.nom.includes(nom));
    if (!l) throw new Error(`pas de ligne « ${nom} » à l'étage ${etage}`);
    return [...l.cles];
  },
  etoiles: (CORE, etage) => CORE.carte().lignes.filter(l => l.etage === etage).reduce((n, l) => n + l.cles.length, 0),
  // « La 5e · 0 étoile sur 32 »
  compte: (CORE, etage) => `${NOMS[etage]} · 0 étoile sur ${module.exports.etoiles(CORE, etage)}`,
  // Le parcours d'un élève arrivé à un étage : toutes les étoiles d'avant
  // gagnées, par le vrai moteur (une étoile fermée attend celles qui l'ouvrent).
  arrive: (P, CORE, etage, jour) => {
    const carte = CORE.carte();
    const avant = new Set(carte.lignes.filter(l => l.etage < etage).flatMap(l => l.cles));
    let p = P.creerParcours();
    let reste = carte.ordre.filter(cle => avant.has(cle));
    for (let encore = true; encore && reste.length;) {
      encore = false;
      reste = reste.filter(cle => {
        const i = cle.lastIndexOf("-");
        const r = P.appliquerTentative(p, {module: cle.slice(0, i), niveau: Number(cle.slice(i + 1)), reponses: Array.from({length: CORE.tailleTentative(cle)}, () => ({juste: true, ms: 2000}))}, {aujourdhui: P.ajouterJours(jour, -40), carte, palier: module.exports.OUVERTES});
        if (r.refuse) return true;
        p = r.parcours;
        encore = true;
        return false;
      });
    }
    if (reste.length) throw new Error(`des étoiles restent fermées : ${reste.join(" ")}`);
    return p;
  }
};
