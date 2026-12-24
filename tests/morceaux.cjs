// Couper un fichier de test très long en morceaux (lot « vérifications en seize
// parts », 23/12/2026).
//
// Quelques fichiers de Défi calcul tirent des milliers de calculs pour chaque
// étoile : 15 à 40 minutes d'un seul tenant. Partager les FICHIERS entre plus de
// machines n'y change rien, le plus long fixe l'attente. Ici, un fichier dit en
// combien de morceaux il se coupe, et chaque morceau prend SES étoiles :
//
//   const {part, entier, seul} = require("./morceaux.cjs").morceaux(4);
//   part(CARTE.ordre).forEach(cle => …)       une étoile sur quatre par morceau
//   entier(2, CARTE.ordre).forEach(cle => …)  toute la liste, dans le morceau 2
//                                             (un compte fait sur toutes les étoiles)
//   test("…", seul(3, () => {…}))             ce test en entier, dans le morceau 3 ; les
//                                             autres morceaux le disent « sauté »
//
// Sans la variable TESTS_MORCEAU (node --test sur l'ordinateur, npm run verifier) :
// tout est joué, comme avant. En CI, scripts/jouer-tests.mjs lance les morceaux
// 1/4, 2/4, 3/4 et 4/4 ; ensemble, ils jouent exactement la liste entière. Les tests
// courts du fichier (sans part, entier ni seul) sont rejoués dans chaque morceau.
//
// Avant de couper une boucle, regarder ce que le test vérifie APRÈS elle : un compte
// ou un texte tiré de toutes les étoiles ne se coupe pas avec « part » (prendre
// « entier », ou laisser la boucle telle quelle).
//
// Gardé par tests/jouer-tests.test.mjs.

function morceaux(nombre, demande = process.env.TESTS_MORCEAU) {
  if (!Number.isInteger(nombre) || nombre < 2) throw new Error(`morceaux(${nombre}) : un entier, 2 au moins`);
  let k = 0; // 0 : pas de découpe, tout est joué
  if (demande) {
    const m = /^(\d+)\/(\d+)$/.exec(demande);
    if (!m || Number(m[2]) !== nombre || Number(m[1]) < 1 || Number(m[1]) > nombre) {
      throw new Error(`TESTS_MORCEAU=${demande} : ce fichier se coupe en ${nombre} morceaux`);
    }
    k = Number(m[1]);
  }
  const verifier = morceau => {
    if (!Number.isInteger(morceau) || morceau < 1 || morceau > nombre) throw new Error(`morceau ${morceau} : le fichier a ${nombre} morceaux`);
  };
  return {
    part: liste => (k ? liste.filter((_, i) => i % nombre === k - 1) : liste),
    entier: (morceau, liste) => {
      verifier(morceau);
      return !k || k === morceau ? liste : [];
    },
    seul: (morceau, corps) => {
      verifier(morceau);
      return !k || k === morceau ? corps : t => t.skip(`joué dans le morceau ${morceau}/${nombre}`);
    }
  };
}

module.exports = {morceaux};
