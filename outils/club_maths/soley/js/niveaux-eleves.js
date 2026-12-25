"use strict";
/* =====================================================================
   Solèy — LES NIVEAUX DES ÉLÈVES (étape 6, 23/12/2026)

   Un élève construit et gagne un niveau dans l'atelier (soley-atelier-eleve.html),
   puis le propose. Le serveur (api/niveaux.php) le rejoue ; un professeur
   l'accepte ou le refuse. Rien n'est visible avant.

   Deux chemins :
   · L'ÉLÈVE À CODE : l'atelier ne charge jamais le suivi de classe. Il pose le
     niveau dans l'onglet et revient au JEU, qui sait qui joue (« C'est toujours
     toi ? » comprise) et l'envoie. Ses niveaux envoyés se voient dans « Mes niveaux », sous l'eau.
   · LE VISITEUR du site : l'atelier envoie lui-même, sans code ni prénom.

   Chargé par soley.html (la page sous l'eau, sous-marin.js) et par l'atelier (les dessins,
   l'envoi du visiteur). Le serveur injoignable, pas encore mis à jour ou lent :
   la page le dit simplement, le jeu ne change pas.
   ===================================================================== */
var NiveauxEleves = (function(){

  var ADRESSE = 'https://suivi.mathsgo.re/api/niveaux.php';
  var DELAI_MS = 10000;
  /* Dans l'onglet seulement : ce que l'atelier doit savoir de l'élève (sa case,
     les mondes qu'il a réussis) et le niveau qu'il veut proposer. */
  var CLE_ELEVE = 'soley-atelier-eleve', CLE_ENVOI = 'soley-niveau-a-proposer', CLE_CODE = 'mathsgo-suivi-code', CLE_JOUE = 'soley-niveau-joue', CLE_RETOUR = 'soley-sous-leau';
  /* Sur l'appareil : les niveaux réussis par un visiteur sans code (avec un code, c'est le
     serveur qui le sait) et, par élève, les essais de SES niveaux qu'il a déjà vus. */
  var CLE_FAITS = 'soley-niveaux-eleves-faits', CLE_VUS = 'soley-mes-niveaux-vus';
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
  function demander(corps, survit){
    var arret = typeof AbortController === 'function' ? new AbortController() : null;
    var minuteur = setTimeout(function(){ if (arret) arret.abort(); }, DELAI_MS);
    return fetch(ADRESSE, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corps), keepalive: survit === true, signal: arret ? arret.signal : undefined })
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
      ? { case: e.case, ouvert: e.ouvert === true, grand: e.grand === true, univers: e.univers === true, mondes: e.mondes.filter(function(m){ return typeof m === 'string'; }) } : null;
  }
  /* Le serveur sait-il recevoir un niveau ? (Le site est publié avant le serveur : tant
     qu'il n'est pas à jour, l'atelier ne propose rien.) L'élève : le jeu l'a déjà demandé. */
  function peutProposer(){
    var e = eleve();
    if (e){ grand = e.grand; univers = e.univers; return Promise.resolve(e.ouvert); }
    try { if (onglet().getItem(CLE_CODE)) return Promise.resolve(false); } catch (x) {}
    return demander({ action: 'ouvert' }).then(function(r){ grand = r.json.format >= 2; univers = r.json.format >= 3; return r.code === 200 && r.json.ok === true; });
  }
  /* Le serveur accepte-t-il les grands niveaux du 23/12/2026 (partage-niveau.js, ancienFormat) ?
     Il le dit lui-même (`format`) ; muet, c'est l'ancien. À lire après peutProposer(). */
  var grand = false;
  function accepteGrand(){ return grand; }
  /* Et ceux des univers inventés du 24/12/2026 (univers.js) ? À partir de `format` 3. */
  var univers = false;
  function accepteUnivers(){ return univers; }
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
  function retenir(n){ ecrire(CLE_JOUE, { id: n.id, code: n.code, titre: n.titre, auteur: typeof n.auteur === 'string' ? n.auteur : '' }); }
  function nomsDuNiveau(code){
    var n = lire(CLE_JOUE);
    return n && typeof n === 'object' && n.code === code && typeof n.titre === 'string' && typeof n.auteur === 'string' ? n : null;
  }

  /* Le même garde-fou que le jeu (parcours.js) : dix minutes sans geste, ou un instant
     illisible, et il faut redire qui on est. L'instant vit dans l'onglet : recharger la page
     ne le remet pas à zéro. */
  var CLE_GESTE = 'mathsgo-suivi-dernier-geste', ABSENCE_MS = 10 * 60 * 1000;
  function absent(){
    var lu = null;
    try { lu = onglet().getItem(CLE_GESTE); } catch (e) {}
    return !/^\d+$/.test(lu || '') || Number(lu) > Date.now() || Date.now() - Number(lu) >= ABSENCE_MS;
  }
  function noterGeste(){ try { onglet().setItem(CLE_GESTE, String(Date.now())); } catch (e) {} }

  /* Les réussites que le serveur n'a pas encore confirmées (réseau coupé) : gardées sur
     l'appareil dans la case de l'élève, redites à sa prochaine entrée dans le jeu. */
  function aDire(caseEleve, change){
    var cle = 'soley-reussites-a-dire:' + caseEleve, ids = [];
    try {
      ids = JSON.parse(localStorage.getItem(cle) || '[]');
      ids = (Array.isArray(ids) ? ids : []).filter(Number.isInteger).slice(-50);
      if (change){ ids = change(ids); if (ids.length) localStorage.setItem(cle, JSON.stringify(ids)); else localStorage.removeItem(cle); }
    } catch (e) {}
    return ids;
  }
  function direReussite(id, caseEleve, codeEleve){
    return demander({ action: 'joue', id: id, reussi: true, code: codeEleve }, true).then(function(r){
      if (r.code === 200 || r.code === 404) aDire(caseEleve, function(l){ return l.filter(function(x){ return x !== id; }); });
    });
  }

  /* L'élève à code ouvre ce niveau, ou le gagne : son auteur saura combien l'ont essayé et
     réussi, jamais qui. Seulement si `attendu` est toujours l'élève de l'onglet. */
  function noterJoue(noms, reussi, attendu){
    var e = eleve();
    if (!noms || !Number.isInteger(noms.id) || !e || e.case !== attendu) return;
    var codeEleve = onglet().getItem(CLE_CODE);
    if (!reussi){ demander({ action: 'joue', id: noms.id, reussi: false, code: codeEleve }, true); return; }
    aDire(e.case, function(l){ return l.indexOf(noms.id) < 0 ? l.concat(noms.id) : l; });
    direReussite(noms.id, e.case, codeEleve);
  }

  /* ---------- Côté jeu : la page sous l'eau ---------- */
  var charger = function(){}, lecture = 0, lectureMiens = 0;
  var coin = null, code = '', niveaux = [], miens = null, places = null, page = 0, message = null, enCours = false;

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

  function garde(cle){ try { return JSON.parse(localStorage.getItem(cle) || 'null'); } catch (e) { return null; } }
  function garder(cle, valeur){ try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch (e) {} }
  /* L'atelier l'appelle quand un niveau de la liste vient d'être gagné. */
  function marquer(c){
    var f = garde(CLE_FAITS); f = Array.isArray(f) ? f : [];
    if (typeof c === 'string' && f.indexOf(c) < 0) garder(CLE_FAITS, f.concat(c).slice(-300));
  }
  function reussi(n){
    if (code) return n.fait === true;
    var f = garde(CLE_FAITS);
    return Array.isArray(f) && f.indexOf(n.code) >= 0;
  }
  function nombre(x){ return Number.isInteger(x) && x > 0 ? x : 0; }
  function maCase(){ var e = lire(CLE_ELEVE); return e && e.case || ''; }
  function vus(){ var v = garde(CLE_VUS); v = v && typeof v === 'object' && v[maCase()]; return v && typeof v === 'object' ? v : {}; }
  /* les essais arrivés sur ses niveaux depuis sa dernière visite de « Mes niveaux » */
  function nouveaux(n){ return Math.max(0, nombre(n.essais) - nombre(vus()[n.id])); }

  /* Une bulle : le dessin, le titre, un mot dessous ; elle ouvre le niveau dans l'atelier. */
  function bulle(n, classe, mot){
    var a = el('a', 'niveau');
    a.href = 'soley-atelier-eleve.html#n=' + n.code;
    a.append(image(n), el('b', '', n.titre));
    if (mot) a.append(el('small', classe, mot));
    return a;
  }
  function carte(n){
    var fait = reussi(n), a = bulle(n, '', n.mien === true ? 'ton niveau' : typeof n.auteur === 'string' && n.auteur ? 'de ' + n.auteur : '');
    if (fait && n.mien !== true){ a.classList.add('fait'); a.firstChild.append(coche()); a.append(el('span', 'lu', ', réussi')); }
    return a;
  }
  function coche(){ var c = el('i', 'coche', '✓'); c.setAttribute('aria-hidden', 'true'); return c; }

  /* ---------- Les écrans que l'on balaye (Gwenael, 23/12/2026 : « comme sur un iPhone ») ----------
     Le défilement est celui du navigateur (scroll-snap) : le doigt marche tout seul. Le bout des
     bulles voisines dépasse au bord, les points disent où l'on est, les flèches servent à la
     souris et au clavier. Les niveaux à essayer passent devant les niveaux réussis. */
  var large = typeof matchMedia === 'function' ? matchMedia('(min-width:700px)') : null;
  var piste = null;
  /* deux rangées : bulles, sous-marin et bouton tiennent ensemble sur un téléphone */
  function parEcran(){ return large && large.matches ? 12 : 6; }
  function dessinerPages(liste){
    var aFaire = [], faits = [], autres = 0;
    niveaux.forEach(function(n){ var f = n.mien !== true && reussi(n); (f ? faits : aFaire).push(n); if (n.mien !== true) autres += 1; });
    var tous = aFaire.concat(faits), k = parEcran(), nb = Math.ceil(tous.length / k);
    page = Math.max(0, Math.min(page, nb - 1));
    if (faits.length) liste.append(el('p', 'compte', faits.length === autres ? 'Bravo, tu les as tous réussis !' : '✓ ' + faits.length + (faits.length > 1 ? ' réussis' : ' réussi') + ' sur ' + autres));
    var pages = el('div', 'pages');
    for (var i = 0; i < nb; i += 1){
      var r = el('div', 'rangee');
      tous.slice(i * k, i * k + k).forEach(function(n){ r.append(carte(n)); });
      pages.append(r);
    }
    piste = pages;
    if (nb < 2){ pages.classList.add('seule'); liste.append(pages); return; }
    var barre = el('div', 'barre'), points = el('span', 'points'), moins = fleche(-1), plus = fleche(1);
    points.setAttribute('role', 'status');
    barre.append(moins, points, plus);
    var montrer = function(){
      points.replaceChildren(el('span', 'lu', 'Écran ' + (page + 1) + ' sur ' + nb));
      /* au-delà de dix écrans, des points ne se comptent plus */
      if (nb > 10) { var c = el('b', '', (page + 1) + ' / ' + nb); c.setAttribute('aria-hidden', 'true'); points.append(c); }
      else for (var j = 0; j < nb; j += 1) points.append(el('i', j === page ? 'ici' : ''));
      moins.disabled = page === 0; plus.disabled = page === nb - 1;
    };
    var attente = 0;
    pages.addEventListener('scroll', function(){
      if (attente) return;
      attente = requestAnimationFrame(function(){
        attente = 0;
        if (!pages.clientWidth) return;
        var p = Math.max(0, Math.min(nb - 1, Math.round(pages.scrollLeft / pas(pages))));
        if (p !== page){ page = p; montrer(); }
      });
    }, { passive: true });
    montrer();
    liste.append(barre, pages);
    replacer();
  }
  function pas(pages){ var p = pages.children; return p.length > 1 ? p[1].offsetLeft - p[0].offsetLeft : pages.clientWidth; }
  function replacer(){ if (piste && piste.isConnected && piste.clientWidth) piste.scrollLeft = page * pas(piste); }
  function fleche(sens){
    var b = el('button', 'fleche ' + (sens < 0 ? 'avant' : 'apres'));
    b.type = 'button';
    b.setAttribute('aria-label', sens < 0 ? 'Niveaux précédents' : 'Niveaux suivants');
    b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (sens < 0 ? 'M15 5L8 12L15 19' : 'M9 5L16 12L9 19') + '" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.addEventListener('click', function(){
      piste.scrollTo({ left: (page + sens) * pas(piste), behavior: mouvementPermis() ? 'smooth' : 'auto' });
    });
    return b;
  }
  /* La page sous l'eau montre un onglet. À la plongée, les bulles glissent un peu : l'élève
     voit qu'il y en a d'autres à côté. */
  function vue(o, plongee){
    if (o === 'miens'){
      if (!code || !miens) return;
      var v = garde(CLE_VUS), moi = {};
      v = v && typeof v === 'object' ? v : {};
      miens.forEach(function(n){ if (nombre(n.essais)) moi[n.id] = n.essais; });
      if (JSON.stringify(v[maCase()] || {}) !== JSON.stringify(moi)){ v[maCase()] = moi; garder(CLE_VUS, v); }
      return;
    }
    replacer();
    if (plongee && piste && piste.children.length > 1 && piste.animate)
      Array.prototype.forEach.call(piste.children, function(r){
        r.animate([{ transform: 'none' }, { transform: 'translateX(-54px)' }, { transform: 'none' }], { duration: 1100, delay: 1500, easing: 'ease-in-out' });
      });
  }
  var ETATS = { attente: ['Ton prof va le regarder', 'attend'], classe: ['✓ Accepté', 'oui'], refuse: ['Pas retenu : change-le et renvoie-le', 'non'] };
  function mienne(n){
    var e = ETATS[n.etat] || ETATS.attente, boite = el('div', 'place'), essais = nombre(n.essais), neufs = nouveaux(n);
    if (n.etat === 'classe' && essais) e = [essais + (essais > 1 ? ' élèves l’ont essayé, ' : ' élève l’a essayé, ') +
      (nombre(n.reussites) ? n.reussites + (n.reussites > 1 ? ' ont réussi' : ' a réussi') : 'personne n’a réussi'), 'oui'];
    var retirer = el('button', 'retirer', '✕');
    retirer.type = 'button';
    retirer.setAttribute('aria-label', 'Enlever « ' + n.titre + ' »');
    retirer.addEventListener('click', function(){
      if (enCours || !confirm('Enlever « ' + n.titre + ' » ?' + (n.etat === 'classe' ? ' Les autres élèves ne pourront plus y jouer.' : ''))) return;
      agir({ action: 'enlever', id: n.id, code: code }, null);
    });
    boite.append(bulle(n, e[1], e[0]), retirer);
    if (neufs) boite.append(el('span', 'plus', '+' + neufs));
    return boite;
  }
  function bouton(texte, action){
    var b = el('button', 'tous', texte);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }

  function dessiner(){
    if (!coin) return;
    var liste = coin.querySelector('.liste'), boite = coin.querySelector('.miens');
    liste.replaceChildren(); boite.replaceChildren();
    if (niveaux.length){
      dessinerPages(liste);
    } else liste.append(el('p', 'vide', 'Aucun niveau d’élève pour l’instant.'));
    if (message){
      var m = el('p', 'message ' + (message.ok ? 'oui' : 'non'), message.texte);
      m.setAttribute('role', 'status');
      boite.append(m);
      if (message.encore) boite.append(bouton('Réessayer', proposer));
    }
    if (miens){
      if (places !== null) boite.append(el('p', 'places', places > 0 ? 'Il te reste ' + places + (places > 1 ? ' places' : ' place') + ' sur 10.' : 'Tes 10 places sont prises.'));
      var r = el('div', 'rangee');
      miens.forEach(function(n){ r.append(mienne(n)); });
      for (var i = 0; i < Math.min(10, places || 0); i += 1){ var p = el('span', 'libre'); p.setAttribute('aria-hidden', 'true'); r.append(p); }
      boite.append(r);
    } else if (!message) boite.append(el('p', 'vide', 'Tes niveaux n’ont pas pu être chargés.'));
    majCoin();
  }
  /* Le médaillon et les onglets : « Mes niveaux » seulement sous un code. */
  function majCoin(){ if (coin) SousMarin.maj(niveaux.filter(function(n){ return n.mien !== true && !reussi(n); }).length, Boolean(code), code && miens ? miens.reduce(function(s, n){ return s + nouveaux(n); }, 0) : 0); }

  function rangerMiens(r){
    if (r.code === 200 && r.json.ok){ miens = propres(r.json.niveaux); places = Number.isInteger(r.json.places) ? r.json.places : null; return true; }
    return false;
  }
  function agir(corps, siOk){
    enCours = true;
    lectureMiens++;   /* une lecture partie avant ce geste ne le recouvre pas */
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
    var pour = code, tour = ++lectureMiens;
    demander({ action: 'miens', code: code }).then(function(r){ if (code && pour === code && tour === lectureMiens && rangerMiens(r)) dessiner(); });
  }
  /* Le niveau confié par l'atelier : envoyé une fois l'élève connu, et seulement
     si c'est bien le sien (un autre a pu prendre la tablette entre-temps). */
  function proposer(){
    var envoi = lire(CLE_ENVOI), moi = lire(CLE_ELEVE);
    if (enCours || !envoi) return;
    ecrire(CLE_RETOUR, null);   /* l'envoi ouvre déjà « Mes niveaux », sous l'eau */
    if (!code || !moi || envoi.case !== moi.case){ ecrire(CLE_ENVOI, null); return; }
    message = { ok: true, texte: 'Ton niveau part…' };
    dessiner();
    SousMarin.ouvrir('miens',null,true);
    agir({ action: 'envoyer', niveau: envoi.niveau, titre: envoi.titre, pseudo: envoi.pseudo, code: code }, 'Ton niveau est envoyé ! Ton prof va y jouer.').then(function(r){
      if (r.code && r.code < 500 && r.code !== 429) ecrire(CLE_ENVOI, null);
      else { message.encore = true; dessiner(); }
    });
  }

  /* Parti jouer ou créer depuis le monde sous-marin, l'élève y revient ; la carte, elle,
     l'attend là où il l'avait laissée. */
  function replonger(){
    var oui = lire(CLE_RETOUR);
    ecrire(CLE_RETOUR, null);
    /* par la flèche de l'atelier, ou par le bouton « Précédent » du navigateur */
    var nav = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    if (oui && (/soley-atelier-eleve/.test(document.referrer) || (nav && nav.type === 'back_forward'))) SousMarin.ouvrir('liste',null,true);
  }

  /* `options` : { suivi : l'habillage du suivi (ou null), mondes() : les mondes réussis } */
  function lancer(options){
    /* le monde sous-marin est toujours ouvert ; en mode classe (le professeur projette),
       rien n'est demandé au serveur */
    coin = document.getElementById('homecoin');
    if (!coin) return;
    document.addEventListener('click', function(ev){
      var a = ev.target.closest && ev.target.closest('a[href*="#n="]');
      if (ev.target.closest && ev.target.closest('#homecoin a')) ecrire(CLE_RETOUR, 1);
      var n = a && niveaux.filter(function(x){ return a.href.split('#n=')[1] === x.code; })[0];
      if (n) retenir(n);
    }, true);
    dessiner();
    if (large && large.addEventListener) large.addEventListener('change', function(){ page = 0; dessiner(); });
    window.addEventListener('resize', replacer);
    if (typeof modeClasse !== 'undefined' && modeClasse){ replonger(); return; }
    var suivi = options.suivi;
    charger = function(){
      var pour = code, tour = ++lecture;
      demander(code ? { action: 'liste', code: code } : { action: 'liste' }).then(function(r){
        if (pour !== code || tour !== lecture || r.code !== 200) return;
        niveaux = propres(r.json.niveaux);
        var e = code ? lire(CLE_ELEVE) : null;
        if (e){ e.ouvert = true; e.grand = r.json.format >= 2; e.univers = r.json.format >= 3; ecrire(CLE_ELEVE, e); }
        dessiner();
      });
    };
    if (!suivi || !suivi.eleve()){ charger(); replonger(); return; }
    suivi.apresEntree(function(){
      code = suivi.client.codeSuivi;
      var P = suivi.moteur;
      ecrire(CLE_ELEVE, { case: P.empreinteCode(code, P.selAppareil(window.localStorage)), mondes: options.mondes() });
      var moi = lire(CLE_ELEVE), dites = moi ? aDire(moi.case).map(function(id){ return direReussite(id, moi.case, code); }) : [];
      if (dites.length) Promise.all(dites).then(function(){ charger(); });   /* sa coche */
      charger();
      if (lire(CLE_ENVOI)) proposer();
      else { lireMiens(); replonger(); }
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

  return { absent: absent, noterGeste: noterGeste, marquer: marquer, vue: vue, nomsDuNiveau: nomsDuNiveau, noterJoue: noterJoue, dessin: dessin, eleve: eleve, peutProposer: peutProposer, accepteGrand: accepteGrand, accepteUnivers: accepteUnivers, confier: confier, envoyerSansCode: envoyerSansCode, lancer: lancer, maj: maj };
})();
