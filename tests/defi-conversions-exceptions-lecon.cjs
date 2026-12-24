// Les étoiles dont plus de 5 % de « Je tente » n'est pas essayé dans « À toi »
// (tests/defi-conversions-lecon-prepare.test.mjs), avec leur raison. La liste
// ne doit que raccourcir.
module.exports = {
  C3: {part: 0.14, raison: "un zéro juste après la virgule : trop d'écarts entre unités pour 12 questions, la même relation chaque fois"},
  C4: {part: 0.22, raison: "trois sortes, trois écarts, avec ou sans virgule : 12 questions en essaient les plus courants"},
  A2: {part: 0.2, raison: "le retour vers l'unité plus grande s'apprend dans A1, l'étoile d'avant"},
  V3: {part: 0.12, raison: "les égalités du pont (1 L = 1 dm³…) au choix : essayées dans un autre ordre"}
};
