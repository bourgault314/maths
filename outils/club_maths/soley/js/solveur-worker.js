"use strict";
/* Solèy — le solveur de difficulté dans son propre fil (atelier élève).
   Le Worker charge SA copie du jeu (données + moteur) et du solveur : il peut
   déplacer `cur` et `state.placed` autant qu'il veut sans toucher à la page,
   qui reste fluide pendant la recherche. Pas de localStorage dans un Worker :
   loadSave() d'engine.js tombe sur son repli mémoire — rien n'est lu ni écrit. */
importScripts('levels.js', 'engine.js', 'solveur.js');
self.onmessage = function(ev){
  var q = ev.data || {};
  try {
    var m = SOLVEUR_ELEVE.mesurer(q.niveau, {
      budget: q.budget, delai: q.delai,
      progres: function(n, budget){ self.postMessage({ type: 'progres', n: n, budget: budget }); }
    });
    self.postMessage({ type: 'fin', mesure: m });
  } catch (e) {
    self.postMessage({ type: 'erreur', message: String(e && e.message || e) });
  }
};
