// Mon espace ouvert par son ICÔNE : les applis dans la même fenêtre
// (24/12/2026, essai de Gwenaël sur son iPhone).
//
// Ouvert par l'icône de l'écran d'accueil, Mon espace n'a plus les barres du
// navigateur. Mais les applis sont sur mathsgo.re, une AUTRE adresse : le
// téléphone les ouvrait dans une page web posée par-dessus, avec sa croix, son
// adresse et ses boutons, et deux retours différents. Ici, l'appli s'ouvre
// dans un cadre qui prend tout l'écran, et Mon espace attend derrière.
//
// Ce fichier joue deux rôles :
//  1. dans la page ouverte par l'icône, il pose window.MATHSGO_FENETRE, qui
//     s'emploie comme window.location (assign, replace). Partout ailleurs
//     (Safari, Chrome, ordinateur), rien n'est posé : la page fait comme avant.
//  2. la flèche des applis et « Se déconnecter » mènent toujours à Mon espace,
//     mais À L'INTÉRIEUR du cadre. Là, Mon espace ne se dessine pas : il dit
//     à la page qui l'entoure de refermer le cadre, et avec quelle adresse.
//     Les applis le disent aussi elles-mêmes, dès le clic et sans attendre le
//     réseau (assets/js/mon-espace-fenetre.js, sur mathsgo.re). Les deux
//     chemins marchent seuls : l'ordre de mise en ligne n'a pas d'importance.
//
// Seul Mon espace peut entourer Mon espace (frame-ancestors 'self', index.php) ;
// un message n'est cru que s'il vient d'ici ou de mathsgo.re, ET de notre
// propre cadre.
//
// Pour retirer l'essai : enlever ce fichier, sa balise dans index.php et les
// deux « MATHSGO_FENETRE || ».
(function () {
  "use strict";
  const SITE = "https://mathsgo.re/";
  const TYPE = "mathsgo-fenetre-retour";
  // L'appli dit « je suis là » ; on lui rend un canal (MessageChannel) à elle
  // seule. Une page qui s'en va perd son identité, pas son canal : le retour
  // arrive même si le navigateur a déjà jeté la page.
  const TYPE_LA = "mathsgo-fenetre-la", TYPE_CANAL = "mathsgo-fenetre-canal";
  // « Se déconnecter » touché, mais l'appli finit d'envoyer la dernière réponse
  // (deux secondes au plus) : quoi qu'il arrive au cadre d'ici là, l'élève part.
  const TYPE_DEPART = "mathsgo-fenetre-depart";
  const TYPE_COULEUR = "mathsgo-fenetre-couleur";
  // Un script de l'appli n'est pas arrivé : elle se montre, mais ne marche pas.
  const TYPE_INCOMPLETE = "mathsgo-fenetre-incomplete";
  // L'appli demande la page à sa taille normale (Solèy, à l'entrée d'un niveau).
  const TYPE_TAILLE = "mathsgo-fenetre-taille";

  // --- 2. Mon espace, revenu dans le cadre --------------------------------
  if (window.parent && window.parent !== window) {
    window.MATHSGO_DANS_FENETRE = true;
    document.documentElement.style.visibility = "hidden";
    window.parent.postMessage({type: TYPE, adresse: window.location.search + window.location.hash}, window.location.origin);
    return;
  }

  // --- 1. La page ouverte par l'icône ---------------------------------------
  let parIcone = window.navigator.standalone === true;
  try { parIcone = parIcone || window.matchMedia("(display-mode: standalone)").matches; } catch (_) {}
  if (!parIcone) return;
  // (iPhone et iPad seulement : index.php y descend le titre sous le flou.)
  if (window.navigator.standalone === true) document.documentElement.classList.add("par-icone-iphone");
  // Un iPhone sans bouton rond (écran plus de deux fois plus haut que large) :
  // le trait du bas passe sur la page, et env(safe-area-inset-bottom) y vaut 0.
  // Le cadre de l'appli s'arrête au-dessus (index.php, .trait-du-bas).
  const {width: large, height: haut} = window.screen;
  if (window.navigator.standalone === true && Math.max(large, haut) > 2 * Math.min(large, haut)) document.documentElement.classList.add("trait-du-bas");

  // La teinte pâle du haut de chaque appli : sur iPhone, la bande de l'heure
  // prend la couleur unie de la boîte (.fenetre-appli).
  // Solèy : le violet de son ciel monte jusqu'en haut (Gwenaël, 24/12/2026) ;
  // l'iPhone écrit alors l'heure en blanc (vu sur un simulateur d'iOS 26.5, à
  // confirmer sur le sien). Retour en arrière : mettre "var(--haut)" ici et
  // vider SOMBRES.
  const TEINTES = {soley: "#241b4d", cours: "#fff", "defi-tables": "#e4eee0", "defi-calcul": "#e4eee0", "flash-anzan": "#e4eee0", "anzan-fois": "#e4eee0", "defi-conversions": "#e7f1e2", coffres: "#e6f1ec", "mon-boulier": "#eef4fb"};
  // (Au téléphone, ces cinq-là sont blanches jusqu'en haut : voir
  // « dans-mon-espace » dans leur style.)
  const BLANCHES = ["defi-tables", "defi-calcul", "flash-anzan", "anzan-fois", "coffres", "defi-conversions"];
  const teinteDe = cle => (BLANCHES.includes(cle) && window.matchMedia("(max-width: 700px)").matches ? "#fff" : TEINTES[cle]);
  // Leur écran d'accueil a la couleur de son icône : l'appli la donne elle-même
  // (mon-espace-fenetre.js), et dit quand elle passe à un écran blanc.
  // Une couleur, rien d'autre : ce qui n'en est pas une est ignoré.
  const COULEUR = /^#[0-9a-f]{6}$/i;
  function mettreLaCouleur(moi) {
    if (ouverte !== moi || SOMBRES.includes(moi.cle)) return;
    const {boite} = moi, couleur = boite.classList.contains("prete") ? moi.couleur : "";
    boite.classList.toggle("coloree", Boolean(couleur));
    boite.style.backgroundColor = couleur || teinteDe(moi.cle) || "";
    teinterLeHaut(boite, moi.cle);
  }
  // Un seul écran d'attente (Gwenaël, 24/12/2026). Ces deux applis ont le leur,
  // écrit dans leur page : on le découvre dès qu'il arrive. Pour les autres,
  // l'image de leur porte, jusqu'à ce qu'elles soient prêtes. (Celle de Défi
  // calcul est la même que dans sa page, au même endroit : on ne voit pas le
  // passage de l'une à l'autre.)
  const ONT_LEUR_ATTENTE = ["defi-calcul", "soley"];
  const IMAGES = ["cours", "defi-calcul", "defi-tables", "coffres", "defi-conversions", "splat", "mon-boulier"];
  // « ← Mon espace » n'apparaît que si l'attente dure vraiment.
  const LONGUE_ATTENTE_MS = 6000;

  const MARQUE = "mathsgoFenetre";
  // (L'heure, pas zéro : après un rechargement, l'historique garde les anciens.)
  let numero = Date.now();
  let ouverte = null; // {boite, cadre, numero}
  let sortie = null;  // {cadre, fini, finir}
  let aRefaire = "";  // le passage par le site qui n'a pas répondu

  // La même couleur, dite aussi au téléphone (theme-color), tant qu'une appli
  // au haut sombre est ouverte : Android y écrit alors l'heure en blanc.
  const SOMBRES = ["soley"];
  // Le fond de la page dessous prend la couleur de la boîte : c'est l'autre
  // couleur que l'iPhone peut donner à la bande de l'heure. Sans boîte : rien.
  function teinterLeHaut(boite, cle) {
    const couleur = boite ? getComputedStyle(boite).backgroundColor : "";
    document.body.style.backgroundColor = couleur;
    let balise = document.querySelector('meta[name="theme-color"]');
    if (!couleur || !SOMBRES.includes(cle)) { if (balise) balise.remove(); return; }
    if (!balise) { balise = document.createElement("meta"); balise.name = "theme-color"; document.head.append(balise); }
    balise.content = couleur;
  }

  // Le zoom (25/12/2026, iPad de Gwenaël). Debout puis couché, l'iPad garde la
  // largeur de page qu'il montrait : tout était agrandi de 4/3, bords coupés.
  // L'appli est dans un cadre, c'est CETTE page qui zoome : elle revient à sa
  // taille quand l'écran tourne. La limite n'est posée qu'un instant : agrandir
  // avec deux doigts reste permis.
  let tailleMinuteur = 0, viewport = "";
  function remettreATaille() {
    const meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    viewport = viewport || meta.content;
    meta.content = viewport + ", maximum-scale=1";
    window.clearTimeout(tailleMinuteur);
    tailleMinuteur = window.setTimeout(() => { meta.content = viewport; }, 700);
  }
  window.addEventListener("orientationchange", remettreATaille);

  function annoncer(nom, detail) { document.dispatchEvent(new CustomEvent(nom, {detail: detail || null})); }

  // « adresse » : celle où l'appli a voulu revenir ; "" pour le geste
  // « précédent » du téléphone, ou le bouton de la page d'attente.
  function refermer(adresse) {
    if (!ouverte) return;
    const {boite, cadre, depart} = ouverte;
    ouverte = null;
    if (depart) adresse = "?oublier=1";
    teinterLeHaut(null);
    remettreATaille();
    // Le cadre disparaît tout de suite, mais l'appli se ferme comme une page
    // qu'on quitte : elle envoie sa dernière réponse. Retiré deux secondes après.
    boite.hidden = true;
    boite.className = "";
    try { cadre.contentWindow.location.replace("about:blank"); } catch (_) {}
    window.setTimeout(() => boite.remove(), 2000);
    annoncer("mathsgo-fenetre-fermee", {adresse});
  }

  function cadreVers(adresse) {
    const cadre = document.createElement("iframe");
    // (L'adresse avant la pose : le cadre n'ajoute pas d'étape « précédent ».)
    cadre.src = adresse;
    cadre.allow = "fullscreen; autoplay; clipboard-write";
    return cadre;
  }

  // « cle » : l'appli ouverte (« soley »…), ou « cours » ; pour l'attente.
  async function assign(adresse, cle) {
    if (ouverte) return;
    // Seulement nos applis ; le reste part comme d'habitude.
    if (!String(adresse).startsWith(SITE)) { window.location.assign(adresse); return; }
    const boite = document.createElement("div");
    boite.className = "fenetre-appli";
    boite.dataset.cle = cle || "";
    if (teinteDe(cle)) boite.style.backgroundColor = teinteDe(cle);
    // La même image que la porte touchée, déjà chargée.
    const porte = IMAGES.includes(cle) ? document.querySelector(`#applis img[src*="/${cle}.webp"]`) : null;
    boite.innerHTML = '<div class="fenetre-attente"><p role="status"></p>'
      + '<button type="button" class="secondaire">← Mon espace</button></div>';
    if (porte) {
      const image = porte.cloneNode();
      image.className = "";
      image.width = image.height = 132;
      boite.firstChild.prepend(image);
    }
    boite.querySelector("button").addEventListener("click", () => refermer(""));
    const moi = ouverte = {boite, cadre: null, numero: ++numero, cle, couleur: ""};
    annoncer("mathsgo-fenetre-ouverte");
    document.body.append(boite);
    teinterLeHaut(boite, cle);
    window.setTimeout(() => boite.classList.add("longue"), LONGUE_ATTENTE_MS);
    // Une étape « précédent » neuve à chaque appli : la sienne, et elle seule.
    try { window.history.pushState({[MARQUE]: moi.numero}, ""); } catch (_) {}
    // Une déconnexion encore en route : elle vide la mémoire des applis, et ne
    // doit pas emporter le code de l'élève suivant.
    // Restée sans réponse : on la refait, une fois.
    if (!sortie && aRefaire) replace(aRefaire);
    if (sortie) await sortie.fini;
    if (ouverte !== moi) return;
    const cadre = moi.cadre = cadreVers(adresse);
    // Appelée quand l'appli dit « je suis là » : sa page est bien arrivée.
    moi.arrivee = () => {
      if (moi.vue || ouverte !== moi || !ONT_LEUR_ATTENTE.includes(cle)) return;
      moi.vue = true;
      boite.classList.add("prete");
      mettreLaCouleur(moi);
    };
    cadre.title = "Activité";
    // Un cadre en panne ne le dit pas : on demande aussi à la page si elle
    // répond. Elle ne se montre que chargée ET sûre ; sinon l'élève garde le
    // bouton « ← Mon espace ».
    const repond = () => fetch(adresse.split("#")[0], {method: "HEAD", cache: "no-store", referrerPolicy: "no-referrer"}).then(r => r.ok, () => false);
    const enPanne = () => {
      if (ouverte !== moi) return;
      boite.classList.remove("prete");
      boite.classList.add("panne");
      // (Solèy en panne : écran clair, donc haut clair.)
      moi.couleur = "";
      mettreLaCouleur(moi);
      if (SOMBRES.includes(cle)) { boite.style.backgroundColor = ""; teinterLeHaut(boite); }
      boite.querySelector("p").textContent = "L’activité ne s’ouvre pas. Réessaie dans un moment.";
      cadre.remove();
      moi.cadre = null;
    };
    const premiere = repond();
    const chargee = new Promise(resolve => cadre.addEventListener("load", resolve, {once: true}));
    // Une page de plus dans le cadre, sans nouvelles de l'appli : c'est peut-être
    // la page d'erreur du navigateur (réseau coupé), qui n'a pas de retour.
    cadre.addEventListener("load", () => {
      window.setTimeout(async () => {
        if (ouverte !== moi || !cadre.isConnected) return;
        if (moi.la) { moi.la = false; return; }
        if (!(await repond())) enPanne();
      }, 400);
    });
    boite.append(cadre);
    if (!(await premiere) && !moi.vue) { enPanne(); return; }
    await chargee;
    if (ouverte !== moi || !cadre.isConnected) return;
    // (« finie » : tout est arrivé. Avant, si l'attente dure, « ← Mon espace »
    // reste au-dessus de l'appli : elle peut s'être montrée sans être prête.)
    boite.classList.add("prete");
    mettreLaCouleur(moi);
    if (!moi.incomplete) boite.classList.add("finie");
    try { cadre.focus(); } catch (_) {}
  }

  // « Se déconnecter » : le passage par le site (?sortie=1), sans quitter la page.
  function replace(adresse) {
    if (sortie) return;
    aRefaire = "";
    const moi = sortie = {cadre: cadreVers(adresse)};
    moi.fini = new Promise(resolve => {
      moi.finir = () => { if (sortie !== moi) return; sortie = null; moi.cadre.remove(); resolve(); };
    });
    moi.cadre.hidden = true;
    document.body.append(moi.cadre);
    window.setTimeout(() => { if (sortie === moi) { aRefaire = adresse; moi.finir(); } }, 8000);
  }

  window.addEventListener("message", event => {
    const type = event.data && event.data.type;
    const moi = ouverte, duCadre = Boolean(moi && moi.cadre && event.source === moi.cadre.contentWindow);
    if (type === TYPE_LA && event.origin === new URL(SITE).origin && duCadre) {
      moi.la = true;
      // (Une page neuve dans le cadre : elle redira sa couleur, si elle en a une.)
      moi.couleur = "";
      mettreLaCouleur(moi);
      if (moi.arrivee) moi.arrivee();
      moi.canal = new MessageChannel();
      moi.canal.port1.onmessage = message => { if (ouverte === moi) refermer(String(message.data || "")); };
      event.source.postMessage({type: TYPE_CANAL}, event.origin, [moi.canal.port2]);
      return;
    }
    if (type === TYPE_COULEUR && event.origin === new URL(SITE).origin && duCadre) {
      moi.couleur = COULEUR.test(event.data.couleur) ? event.data.couleur : "";
      mettreLaCouleur(moi);
      return;
    }
    if (type === TYPE_TAILLE && event.origin === new URL(SITE).origin && duCadre) { remettreATaille(); return; }
    if (type === TYPE_DEPART && event.origin === new URL(SITE).origin && duCadre) {
      if (moi.depart) return;
      moi.depart = true;
      // Mon espace oublie l'élève tout de suite, sous le cadre qui finit son
      // envoi : la fenêtre rechargée pendant ce temps ne le rouvre pas.
      annoncer("mathsgo-fenetre-depart");
      return;
    }
    if (type === TYPE_INCOMPLETE && event.origin === new URL(SITE).origin && duCadre) {
      moi.incomplete = true;
      moi.boite.classList.remove("finie");
      return;
    }
    if (type !== TYPE || event.origin !== window.location.origin) return;
    if (sortie && event.source === sortie.cadre.contentWindow) { sortie.finir(); return; }
    if (duCadre) refermer(String(event.data.adresse || ""));
  });
  // Le geste « précédent » du téléphone referme l'appli.
  window.addEventListener("popstate", event => {
    if (ouverte && (!event.state || event.state[MARQUE] !== ouverte.numero)) refermer("");
  });
  // Les fiches de « Mes cours » sont de simples liens.
  document.addEventListener("click", event => {
    const lien = event.target && event.target.closest ? event.target.closest("a[href]") : null;
    if (!lien || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (lien.target || !lien.href.startsWith(SITE)) return;
    event.preventDefault();
    assign(lien.href, "cours");
  });

  // Ouverte par l'icône, la page peut rester des jours dans le téléphone, sans
  // jamais relire le site (Gwenaël, 24/12/2026 : l'ancienne version, deux heures
  // après la mise en ligne). Au retour, si elle a plus d'une heure, elle se
  // recharge : le code de l'élève reste, et les règles sont celles d'une
  // ouverture. Jamais sans réseau, ni après un geste ; ni quand quelque chose
  // est en route (Codex) : une appli ouverte, demandée ou qui finit de se
  // fermer, une déconnexion que mathsgo.re n'a pas encore reçue.
  const calme = () => !ouverte && !sortie && !aRefaire && !document.querySelector("iframe, [data-en-cours]");
  const AGE_MS = 3600000;
  const chargee = Date.now();
  let geste = 0;
  ["pointerdown", "keydown"].forEach(type => window.addEventListener(type, () => { geste += 1; }, true));
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible" || Date.now() - chargee < AGE_MS || !calme()) return;
    const avant = geste;
    const enLigne = await fetch(window.location.pathname, {method: "HEAD", cache: "no-store"}).then(r => r.ok, () => false);
    if (enLigne && geste === avant && calme() && document.visibilityState === "visible") window.location.reload();
  });

  window.MATHSGO_FENETRE = {assign, replace, ouverte: () => ouverte !== null};
})();
