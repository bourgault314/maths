/* Solèy — le focus ne tombe jamais sur la page (ateliers du professeur et des
   élèves ; revue Codex des ateliers, 18/12/2026, G3/G4).
   Quand l'élément qui avait le focus disparaît (dernière pièce retirée), se
   cache (vue qui change) ou se désactive (« + colonne » au maximum), le
   navigateur rend le focus au <body> : au clavier ou au lecteur d'écran, on
   perdait sa place. Ici, après chaque changement de la page, si le focus est
   tombé sur le <body>, on le rend :
     1. au remplaçant de l'élément (même id ou mêmes data-*), s'il est là ;
     2. sinon au premier bouton ou lien utilisable du plus proche conteneur
        encore visible.
   Jamais à un champ de saisie qu'on n'avait pas (sur téléphone, cela ouvrirait
   le clavier). Un clic dans le vide laisse l'élément d'avant utilisable : on
   n'y touche pas. */
(function(){
  'use strict';
  const NAVIGABLE = 'button, a[href], summary, [tabindex]:not([tabindex="-1"])';

  function utilisable(e){
    if (!e || !e.isConnected || e.disabled) return false;
    if (e.closest('[hidden], [inert]')) return false;
    return e.getClientRects().length > 0;
  }
  function selecteur(e){
    if (!e || !e.getAttribute) return null;
    if (e.id) return '#' + CSS.escape(e.id);
    const d = Array.prototype.filter.call(e.attributes, function(x){ return /^data-/.test(x.name); })
      .map(function(x){ return '[' + x.name + '="' + CSS.escape(x.value) + '"]'; }).join('');
    return d ? e.tagName.toLowerCase() + d : null;
  }

  let dernier = null;
  /* Entrée ou Espace tenues au moment du repli : on ignore la touche sur le
     bouton de repli jusqu'à ce qu'elle soit relâchée. */
  let toucheTenue = false, repliProtege = null;
  const ACTIVE = function(ev){ return ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar'; };
  document.addEventListener('keydown', function(ev){
    if (!ACTIVE(ev)) return;
    if (repliProtege && ev.target === repliProtege && (ev.repeat || toucheTenue)){
      ev.preventDefault(); ev.stopImmediatePropagation(); return;
    }
    toucheTenue = true;
  }, true);
  document.addEventListener('keyup', function(ev){
    if (!ACTIVE(ev)) return;
    toucheTenue = false;
    if (repliProtege && ev.target === repliProtege){
      /* Espace agit au relâcher : on l'empêche aussi */
      ev.preventDefault(); ev.stopImmediatePropagation();
    }
    repliProtege = null;
  }, true);
  window.addEventListener('blur', function(){ toucheTenue = false; repliProtege = null; });
  document.addEventListener('focusin', function(ev){
    const e = ev.target;
    if (!e || e === document.body || e === document.documentElement) return;
    const replis = [];
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) replis.push(p);
    dernier = { el: e, sel: selecteur(e), replis: replis };
  });

  function reparer(){
    const a = document.activeElement;
    /* un bouton qui vient d'être désactivé garde encore le focus un instant,
       avant que le navigateur ne le rende au <body> : on le traite comme perdu */
    if (a && a !== document.body && a !== document.documentElement && utilisable(a)) return;
    if (!dernier || utilisable(dernier.el)) return;
    let cible = null;
    if (dernier.sel){
      const e = document.querySelector(dernier.sel);
      if (utilisable(e)) cible = e;
    }
    for (let i = 0; !cible && i < dernier.replis.length; i++){
      const p = dernier.replis[i];
      if (!p.isConnected || !utilisable(p)) continue;
      cible = Array.prototype.find.call(p.querySelectorAll(NAVIGABLE), utilisable) || null;
    }
    /* l'écran entier a changé (Modifier, « Gagner mon niveau »…) : le premier
       bouton du nouvel écran (contre-avis Codex, G4) */
    if (!cible){
      const ecran = document.querySelector('.screen.active') || document.body;
      cible = Array.prototype.find.call(ecran.querySelectorAll(NAVIGABLE), utilisable) || null;
    }
    if (!cible) return;
    /* la touche qui a fait disparaître l'ancien bouton est peut-être encore
       enfoncée : sa répétition ne doit pas « appuyer » sur le bouton de repli
       (contre-avis Codex : Entrée tenue ajoutait des colonnes, un miroir…) */
    if (toucheTenue) repliProtege = cible;
    cible.focus({ preventScroll: true });
    if (cible.scrollIntoView) cible.scrollIntoView({ block: 'nearest' });
  }

  let prevu = false;
  new MutationObserver(function(){
    if (prevu) return;
    prevu = true;
    requestAnimationFrame(function(){ prevu = false; reparer(); });
  }).observe(document.body, { childList: true, subtree: true, attributes: true,
    attributeFilter: ['hidden', 'disabled', 'class', 'style', 'inert', 'open'] });

  window.GARDE_FOCUS = { reparer: reparer };
})();
