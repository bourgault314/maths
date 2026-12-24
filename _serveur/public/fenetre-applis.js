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

  const MARQUE = "mathsgoFenetre";
  // (L'heure, pas zéro : après un rechargement, l'historique garde les anciens.)
  let numero = Date.now();
  let ouverte = null; // {boite, cadre, numero}
  let sortie = null;  // {cadre, fini, finir}
  let aRefaire = "";  // le passage par le site qui n'a pas répondu

  function annoncer(nom, detail) { document.dispatchEvent(new CustomEvent(nom, {detail: detail || null})); }

  // « adresse » : celle où l'appli a voulu revenir ; "" pour le geste
  // « précédent » du téléphone, ou le bouton de la page d'attente.
  function refermer(adresse) {
    if (!ouverte) return;
    const {boite, cadre} = ouverte;
    ouverte = null;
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

  async function assign(adresse) {
    if (ouverte) return;
    // Seulement nos applis ; le reste part comme d'habitude.
    if (!String(adresse).startsWith(SITE)) { window.location.assign(adresse); return; }
    const boite = document.createElement("div");
    boite.className = "fenetre-appli";
    boite.innerHTML = '<div class="fenetre-attente"><img src="icone-192.png" alt="" width="84" height="84">'
      + '<p role="status"></p><button type="button" class="secondaire">← Mon espace</button></div>';
    boite.querySelector("button").addEventListener("click", () => refermer(""));
    const moi = ouverte = {boite, cadre: null, numero: ++numero};
    annoncer("mathsgo-fenetre-ouverte");
    document.body.append(boite);
    // Une étape « précédent » neuve à chaque appli : la sienne, et elle seule.
    try { window.history.pushState({[MARQUE]: moi.numero}, ""); } catch (_) {}
    // Une déconnexion encore en route : elle vide la mémoire des applis, et ne
    // doit pas emporter le code de l'élève suivant.
    // Restée sans réponse : on la refait, une fois.
    if (!sortie && aRefaire) replace(aRefaire);
    if (sortie) await sortie.fini;
    if (ouverte !== moi) return;
    const cadre = moi.cadre = cadreVers(adresse);
    cadre.title = "Activité";
    // Un cadre en panne ne le dit pas : on demande aussi à la page si elle
    // répond. Elle ne se montre que chargée ET sûre ; sinon l'élève garde le
    // bouton « ← Mon espace ».
    const repond = () => fetch(adresse.split("#")[0], {method: "HEAD", cache: "no-store", referrerPolicy: "no-referrer"}).then(r => r.ok, () => false);
    const enPanne = () => {
      if (ouverte !== moi) return;
      boite.classList.remove("prete");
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
    if (!(await premiere)) { enPanne(); return; }
    await chargee;
    if (ouverte !== moi || !cadre.isConnected) return;
    boite.classList.add("prete");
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
      moi.canal = new MessageChannel();
      moi.canal.port1.onmessage = message => { if (ouverte === moi) refermer(String(message.data || "")); };
      event.source.postMessage({type: TYPE_CANAL}, event.origin, [moi.canal.port2]);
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
    assign(lien.href);
  });

  window.MATHSGO_FENETRE = {assign, replace, ouverte: () => ouverte !== null};
})();
