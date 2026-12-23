"use strict";
/* =====================================================================
   Solèy — LES NIVEAUX DES ÉLÈVES (étape 6, 23/12/2026)

   Un élève construit et gagne un niveau dans l'atelier (soley-atelier-eleve.html),
   puis le propose. Le serveur (api/niveaux.php) le rejoue ; un professeur
   l'accepte ou le refuse. Rien n'est visible avant.

   Deux chemins :
   · L'ÉLÈVE À CODE : l'atelier ne charge jamais le suivi de classe. Il pose le
     niveau dans l'onglet et revient au JEU, qui sait qui joue (« C'est toujours
     toi ? » comprise) et l'envoie. Ses niveaux envoyés se voient sous le lagon.
   · LE VISITEUR du site : l'atelier envoie lui-même, sans code ni prénom.

   Chargé par soley.html (le coin sous le lagon) et par l'atelier (les dessins,
   l'envoi du visiteur). Le serveur injoignable, pas encore mis à jour ou lent :
   le coin ne montre rien, le jeu ne change pas.
   ===================================================================== */
var NiveauxEleves = (function(){

  var ADRESSE = 'https://suivi.mathsgo.re/api/niveaux.php';
  var DELAI_MS = 10000;
  /* Dans l'onglet seulement : ce que l'atelier doit savoir de l'élève (sa case,
     les mondes qu'il a réussis) et le niveau qu'il veut proposer. */
  var CLE_ELEVE = 'soley-atelier-eleve', CLE_ENVOI = 'soley-niveau-a-proposer', CLE_CODE = 'mathsgo-suivi-code', CLE_JOUE = 'soley-niveau-joue';
  var DIFFICULTES = ['Facile', 'Moyen', 'Dur', 'Redoutable'];
  var MONTRES = 4;
  var PANNE = 'Le serveur ne répond pas. Réessaie dans un instant.';

  function onglet(){ try { return window.sessionStorage; } catch (e) { return null; } }
  function lire(cle){ try { return JSON.parse(onglet().getItem(cle) || 'null'); } catch (e) { return null; } }
  function ecrire(cle, valeur){
    try { if (valeur === null) onglet().removeItem(cle); else onglet().setItem(cle, JSON.stringify(valeur)); return true; } catch (e) { return false; }
  }

  /* ---------- Les douze petits dessins d'un titre (0 à 11) ---------- */
  var DESSINS = [
    function(){ return sunSVG({ x: 0, y: 0, dir: 1 }); },
    function(){ return targetSVG({ x: 0, y: 0, need: [1, 1], disp: ' ' }, null, '', 0, 'lagon'); },
    function(){ return targetSVG({ x: 0, y: 0, need: [1, 1], disp: ' ' }, null, '', 0, 'pitons'); },
    function(){ return fruitSVG('letchi', 0, 0, false); },
    function(){ return fruitSVG('goyavier', 0, 0, false); },
    function(){ return fruitSVG('mangue', 0, 0, false); },
    function(){ return fruitSVG('ananas', 0, 0, false); },
    function(){ return obstacleSVG('lagon')(0, 0, 0); },
    function(){ return obstacleSVG('canne')(0, 0, 0); },
    function(){ return obstacleSVG('foret')(0, 0, 0); },
    function(){ return obstacleSVG('pitons')(0, 0, 0); },
    function(){ return obstacleSVG('soleils')(0, 0, 0); }
  ];
  function dessin(i){
    var dedans = '';
    try { dedans = (DESSINS[i] || DESSINS[0])(); } catch (e) {}
    return '<svg viewBox="0 0 100 100" aria-hidden="true">' + dedans + '</svg>';
  }

  /* ---------- Le serveur ----------
     Rend toujours { code, json } ; code 0 : pas de réponse. */
  function demander(corps){
    var arret = typeof AbortController === 'function' ? new AbortController() : null;
    var minuteur = setTimeout(function(){ if (arret) arret.abort(); }, DELAI_MS);
    return fetch(ADRESSE, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corps), signal: arret ? arret.signal : undefined })
      .then(function(r){ return r.json().then(function(j){ return { code: r.status, json: j && typeof j === 'object' ? j : {} }; }); })
      .catch(function(){ return { code: 0, json: {} }; })
      .then(function(r){ clearTimeout(minuteur); return r; });
  }
  function phrase(r){
    if (r.json && typeof r.json.erreur === 'string' && r.code !== 503 && r.code < 500) return r.json.erreur;
    return PANNE;
  }

  /* ---------- Côté atelier ---------- */
  /* L'élève à code de cet onglet, tel que le jeu l'a posé ; null pour un visiteur. */
  function eleve(){
    try { if (!onglet().getItem(CLE_CODE)) return null; } catch (e) { return null; }
    var e = lire(CLE_ELEVE);
    return e && typeof e === 'object' && typeof e.case === 'string' && /^[0-9a-f]{8,64}$/.test(e.case) && Array.isArray(e.mondes)
      ? { case: e.case, ouvert: e.ouvert === true, mondes: e.mondes.filter(function(m){ return typeof m === 'string'; }) } : null;
  }
  /* Le serveur sait-il recevoir un niveau ? (Le site est publié avant le serveur : tant
     qu'il n'est pas à jour, l'atelier ne propose rien.) L'élève : le jeu l'a déjà demandé. */
  function peutProposer(){
    var e = eleve();
    if (e) return Promise.resolve(e.ouvert);
    try { if (onglet().getItem(CLE_CODE)) return Promise.resolve(false); } catch (x) {}
    return demander({ action: 'ouvert' }).then(function(r){ return r.code === 200 && r.json.ok === true; });
  }
  /* Le niveau part avec l'élève vers le jeu, qui l'enverra. */
  function confier(objet, attendu, titre, pseudo){
    var e = eleve();
    if (!e || e.case !== attendu || !ecrire(CLE_ENVOI, { case: e.case, niveau: objet, titre: titre, pseudo: pseudo })) return false;
    location.href = 'soley.html';
    return true;
  }
  function envoyerSansCode(objet){
    return demander({ action: 'envoyer', niveau: objet }).then(function(r){
      return r.code === 200 && r.json.ok ? { ok: true } : { ok: false, texte: phrase(r) };
    });
  }

  /* Le titre et le pseudo d'un niveau de la liste ne sont pas dans son lien (il se copie) :
     la carte touchée les laisse dans l'onglet, l'atelier les reprend pour CE code seulement. */
  function retenir(n){ ecrire(CLE_JOUE, { code: n.code, titre: n.titre, auteur: typeof n.auteur === 'string' ? n.auteur : '' }); }
  function nomsDuNiveau(code){
    var n = lire(CLE_JOUE);
    return n && typeof n === 'object' && n.code === code && typeof n.titre === 'string' && typeof n.auteur === 'string' ? n : null;
  }

  /* ---------- Côté jeu : le coin sous le lagon ---------- */
  var charger = function(){}, lecture = 0;
  var coin = null, code = '', niveaux = [], miens = null, places = null, tout = false, message = null, enCours = false;

  function el(balise, classe, texte){
    var n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined) n.textContent = texte;
    return n;
  }
  function propres(liste){
    return (Array.isArray(liste) ? liste : []).filter(function(n){
      return n && typeof n === 'object' && typeof n.titre === 'string' && typeof n.code === 'string' && /^[A-Za-z0-9_-]{1,3000}$/.test(n.code);
    });
  }
  function image(n){ var s = el('span', 'dessin'); s.innerHTML = dessin(n.dessin); return s; }

  function carte(n){
    var a = el('a', 'niveau');
    a.href = 'soley-atelier-eleve.html#n=' + n.code;
    a.append(image(n), el('b', '', n.titre));
    if (typeof n.auteur === 'string' && n.auteur) a.append(el('small', '', 'de ' + n.auteur));
    var d = DIFFICULTES[n.difficulte] ? n.difficulte : 0;
    a.append(el('span', 'cran c' + d, DIFFICULTES[d]));
    return a;
  }
  var ETATS = { attente: ['Ton prof va le regarder', 'attend'], classe: ['✓ Accepté', 'oui'], refuse: ['Pas retenu : change-le et renvoie-le', 'non'] };
  function ligneMienne(n){
    var e = ETATS[n.etat] || ETATS.attente, li = el('li'), mots = el('span', 'mots');
    mots.append(el('b', '', n.titre), el('small', e[1], e[0]));
    var retirer = el('button', 'retirer', '✕');
    retirer.type = 'button';
    retirer.setAttribute('aria-label', 'Enlever « ' + n.titre + ' »');
    retirer.addEventListener('click', function(){
      if (enCours || !confirm('Enlever « ' + n.titre + ' » ?' + (n.etat === 'classe' ? ' Les autres élèves ne pourront plus y jouer.' : ''))) return;
      agir({ action: 'enlever', id: n.id, code: code }, null);
    });
    li.append(image(n), mots, retirer);
    return li;
  }

  function dessiner(){
    if (!coin) return;
    var liste = coin.querySelector('.liste'), boite = coin.querySelector('.miens');
    liste.replaceChildren(); boite.replaceChildren();
    if (niveaux.length){
      liste.append(el('h2', '', 'Les niveaux des élèves'), el('p', '', 'Inventés et gagnés par des élèves comme toi.'));
      var rangee = el('div', 'rangee');
      (tout ? niveaux : niveaux.slice(0, MONTRES)).forEach(function(n){ rangee.append(carte(n)); });
      liste.append(rangee);
      if (!tout && niveaux.length > MONTRES){
        var plus = el('button', 'tous', 'Voir les ' + niveaux.length + ' niveaux');
        plus.type = 'button';
        plus.addEventListener('click', function(){
          tout = true; dessiner();
          var suite = coin.querySelectorAll('.niveau')[MONTRES];
          if (suite) suite.focus({ preventScroll: true });
        });
        liste.append(plus);
      }
    }
    if (message){
      var m = el('p', 'message ' + (message.ok ? 'oui' : 'non'), message.texte);
      m.setAttribute('role', 'status');
      boite.append(m);
      if (message.encore){
        var b = el('button', 'tous', 'Réessayer');
        b.type = 'button';
        b.addEventListener('click', proposer);
        boite.append(b);
      }
    }
    if (miens && miens.length){
      boite.append(el('h3', '', 'Tes niveaux envoyés à ton prof'));
      if (places !== null) boite.append(el('p', '', 'Il te reste ' + places + (places > 1 ? ' places' : ' place') + ' sur 10.'));
      var ul = el('ul');
      miens.forEach(function(n){ ul.append(ligneMienne(n)); });
      boite.append(ul);
    }
    boite.hidden = !boite.childNodes.length;
    majCoin();
  }
  /* Rien à montrer (ni niveau, ni bouton « Crée ton niveau ») : pas de bande vide. */
  function majCoin(){
    if (!coin) return;
    var creer = document.getElementById('homecreer');
    coin.hidden = !niveaux.length && coin.querySelector('.miens').hidden && (!creer || creer.hidden);
  }

  function rangerMiens(r){
    if (r.code === 200 && r.json.ok){ miens = propres(r.json.niveaux); places = Number.isInteger(r.json.places) ? r.json.places : null; return true; }
    return false;
  }
  function agir(corps, siOk){
    enCours = true;
    var pour = code;
    return demander(corps).then(function(r){
      enCours = false;
      if (pour !== code) return r;
      message = rangerMiens(r) ? (siOk ? { ok: true, texte: siOk } : null) : { ok: false, texte: phrase(r) };
      /* un niveau enlevé quitte aussi la liste de tous ; un envoi refusé montre quand
         même ses niveaux (« enlève un de tes niveaux ») */
      if (r.code === 200) charger(); else lireMiens();
      dessiner();
      return r;
    });
  }

  function lireMiens(){
    var pour = code;
    demander({ action: 'miens', code: code }).then(function(r){ if (code && pour === code && rangerMiens(r)) dessiner(); });
  }
  /* Le niveau confié par l'atelier : envoyé une fois l'élève connu, et seulement
     si c'est bien le sien (un autre a pu prendre la tablette entre-temps). */
  function proposer(){
    var envoi = lire(CLE_ENVOI), moi = lire(CLE_ELEVE);
    if (enCours || !envoi) return;
    if (!code || !moi || envoi.case !== moi.case){ ecrire(CLE_ENVOI, null); return; }
    message = { ok: true, texte: 'Ton niveau part…' };
    dessiner();
    coin.scrollIntoView({ block: 'center' });
    agir({ action: 'envoyer', niveau: envoi.niveau, titre: envoi.titre, pseudo: envoi.pseudo, code: code }, 'Ton niveau est envoyé ! Ton prof va y jouer.').then(function(r){
      if (r.code && r.code < 500 && r.code !== 429) ecrire(CLE_ENVOI, null);
      else { message.encore = true; dessiner(); }
      coin.scrollIntoView({ block: 'center' });
    });
  }

  /* `options` : { suivi : l'habillage du suivi (ou null), mondes() : les mondes réussis } */
  function lancer(options){
    /* le mode classe (le professeur projette) ne demande rien au serveur */
    if (typeof modeClasse !== 'undefined' && modeClasse) return;
    coin = document.getElementById('homecoin');
    if (!coin) return;
    document.addEventListener('click', function(ev){
      var a = ev.target.closest && ev.target.closest('a[href*="#n="]');
      var n = a && niveaux.filter(function(x){ return a.href.split('#n=')[1] === x.code; })[0];
      if (n) retenir(n);
    }, true);
    var suivi = options.suivi;
    charger = function(){
      var pour = code, tour = ++lecture;
      demander(code ? { action: 'liste', code: code } : { action: 'liste' }).then(function(r){
        if (pour !== code || tour !== lecture || r.code !== 200) return;
        niveaux = propres(r.json.niveaux);
        var e = code ? lire(CLE_ELEVE) : null;
        if (e){ e.ouvert = true; ecrire(CLE_ELEVE, e); }
        dessiner();
      });
    };
    if (!suivi || !suivi.eleve()){ charger(); return; }
    suivi.apresEntree(function(){
      code = suivi.client.codeSuivi;
      var P = suivi.moteur;
      ecrire(CLE_ELEVE, { case: P.empreinteCode(code, P.selAppareil(window.localStorage)), mondes: options.mondes() });
      charger();
      if (lire(CLE_ENVOI)) proposer();
      else lireMiens();
    });
  }
  /* L'accueil se redessine : les mondes réussis ont pu changer, l'élève a pu partir. */
  function maj(suivi, mondes){
    if (code && (!suivi || !suivi.actif())){
      code = ''; niveaux = []; miens = null; message = null;
      ecrire(CLE_ELEVE, null); ecrire(CLE_ENVOI, null);
      dessiner();
    } else if (code){
      var e = lire(CLE_ELEVE);
      if (e) { e.mondes = mondes; ecrire(CLE_ELEVE, e); }
    }
    majCoin();
  }

  return { nomsDuNiveau: nomsDuNiveau, dessin: dessin, eleve: eleve, peutProposer: peutProposer, confier: confier, envoyerSansCode: envoyerSansCode, lancer: lancer, maj: maj };
})();
