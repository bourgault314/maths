// Défi conversions — les façons de demander enseignées dans « À toi » qui
// ne tombent pas à « Je tente », VOULUES, avec leur raison (07/12/2026).
// Lu par tests/defi-conversions-ce-qui-tombe.test.mjs et par l'outil des
// livrets de relecture. À relire quand on la complète.
// Les façons enseignées dans « À toi » qui ne tombent pas à « Je tente »,
// voulues : la raison en face. À relire quand on la complète.
const MEME_ECRITE = "la même question existe à écrire ; « Je tente » pose celle-là (règle : écrire avant choisir)";
const MEME_RELIEE = "le même savoir est demandé par « Relie »";
const EXCEPTIONS = Object.freeze( {
  R1: {"repere:repere/valeur": "un premier repère vaut presque toujours 1 : choisir 1, 10 ou 100 ne prouve rien, on demande l'unité"},
  R2: {"unite:unite-grandeur": "même savoir que « choisir l'unité » à quatre réponses, posé à la place",
    "unite:unite-sans": "même savoir que « choisir l'unité » à quatre réponses, posé à la place",
    "unite:unite-duree": "même savoir que « choisir l'unité » à quatre réponses, posé à la place"},
  R3: {"repere:repere/valeur": MEME_ECRITE},
  R4: {"repere:repere/valeur": MEME_ECRITE},
  R5: {"repere:repere/valeur": MEME_ECRITE},
  R8: {"repere:repere/valeur": MEME_ECRITE},
  R10: {"repere:repere/valeur": MEME_ECRITE},
  P2: {"prefixe:prefixe-sens": MEME_RELIEE, "prefixe:prefixe-nom": MEME_RELIEE},
  P5: {"prefixe:sens-p5": MEME_RELIEE},
  P6b: {"mantisse:ecriture-p6": MEME_ECRITE},
  C6: {"frac:bandes": "comparer deux bandes : une aide de « À toi », pas une question de validation"},
  D3: {"s-min:d3/choix": MEME_ECRITE},
  D4: {"paquets:d4/choix": MEME_ECRITE},
  D5: {"h-min:d5/fraction": MEME_ECRITE},
  D6: {"min-h:d6/tiers": "le tiers d'heure à choix : « 20 min = … h » s'écrit dans la sorte"},
  Q6: {"covoit:q6/tot": "une des quatre lectures du tableau des trajets, les trois autres tombent"},
  Q9: {"vitesse:q9-piege": "le piège « 24 km en 1 h 20 min » : à choix ; la vitesse moyenne s'écrit"},
  Q9b: {"masse:q9-dense": "comparer deux masses volumiques : à choix ; la masse volumique s'écrit",
    "prix:q9-cher": "comparer deux prix : à choix ; le prix s'écrit"},
  // Une situation parmi dix, tirée au hasard : elle peut manquer.
  C8: {"calcul:calc/situation-*": "une situation parmi dix"}
});
const excuse = (code, k) => (EXCEPTIONS[code] || {})[k] || (EXCEPTIONS[code] || {})[k.replace(/-\d+$/, "-*")] || null;
module.exports = {EXCEPTIONS, excuse};
