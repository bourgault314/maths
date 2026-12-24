// Lot « les étoiles qui manquent » (23/12/2026) : en 4e, 3e et 2de, un calcul
// sur quatre s'écrit avec 𝑎, 𝑦 ou 𝑛 au lieu de 𝑥. Les tests des lots d'avant
// recalculent chaque réponse en lisant 𝑥 : ils reçoivent ici les mêmes tirages,
// écrits en 𝑥 (`CORE.avecLeX`). La lettre elle-même — partout la même dans le
// calcul, ses aides et ses phrases — a ses tests : defi-calcul-lot-etoiles-manquantes.
const TIRENT = ["genererSerie", "genererTest", "genererTentative", "genererUn", "casDApprendre", "premierRetour", "calculDeRetour", "unCalculVarie",
  "unCranPlusFacile", "exempleAvant", "ordonnerTentative", "ecrisTire"];

export function enX(CORE) {
  const remettre = (valeur, profondeur = 0) => {
    if (!valeur || typeof valeur !== "object" || profondeur > 4) return valeur;
    if (valeur.module && valeur.texte && valeur.cle) return CORE.avecLeX(valeur);
    let change = false;
    const copie = Array.isArray(valeur) ? [] : {};
    Object.getOwnPropertyNames(valeur).filter(champ => !(Array.isArray(valeur) && champ === "length")).forEach(champ => {
      const neuf = remettre(valeur[champ], profondeur + 1);
      if (neuf !== valeur[champ]) change = true;
      // (`serie.reserve` est un champ caché : il le reste.)
      Object.defineProperty(copie, champ, {value: neuf, enumerable: Object.prototype.propertyIsEnumerable.call(valeur, champ), configurable: true, writable: true});
    });
    return change ? copie : valeur;
  };
  return Object.assign({}, CORE, Object.fromEntries(TIRENT.filter(nom => typeof CORE[nom] === "function").map(nom => [nom, (...entree) => {
    const sortie = remettre(CORE[nom](...entree));
    // (« J’écris » : les étapes et les dessins aussi, refaits en 𝑥.)
    return nom === "ecrisTire" && sortie ? Object.assign({}, sortie, {ecris: CORE.ecrisDuCalcul(entree[0], sortie.calcul)}) : sortie;
  }])));
}
