// Défi conversions : le robot de vérification (lot A2 « socle », 12/11/2026).
//
// Le même pour tous les lots suivants. Pour CHAQUE étape prête, il joue tous
// les écrans, à 4 tailles et dans 2 moteurs (Chromium ; WebKit, celui de
// Safari et de l'iPhone) :
//   le panneau de l'étoile, On te montre (chaque temps, geste fait), À toi
//   (l'outil, une erreur, « Je ne sais pas », l'image, sans aide), À retenir,
//   « Étoile gagnée », puis « Je tente » de chaque étoile de l'étape (une
//   erreur, « Je ne sais pas », la fin et ses erreurs corrigées).
// Lot 3 de la reprise (05/12/2026) : la carte à étoiles de Défi calcul a
// remplacé le couloir (plus de « Je valide », de « Tu connais déjà ? », de
// « Je me souviens » ni d'« Avant de partir »).
// Puis les écrans communs : la carte (nouveau, les six ceintures, des
// étoiles qui reviennent, toutes les étoiles), les panneaux, Mes
// conversions du jour (une erreur, la deuxième chance, l'étoile qui part,
// un paquet de 10), la ceinture gagnée, « Séance terminée », Mon carnet,
// Comment ça marche ?, Effacer mon historique, « À toi » sans réussir, le
// mode professeur (la carte, le panneau, Voir une série).
//
// À chaque écran, il vérifie et note :
//   - le cadre blanc tient ENTIER dans la fenêtre, rien ne déborde de lui ;
//   - la question tient dans son bloc, l'aide dans sa zone (rien de coupé) ;
//   - aucun grand vide qui ne sert à rien (une bande sans rien de plus de
//     15 % de la hauteur de la fenêtre et de 90 px) ;
//   - en projection (1920 × 1080), le texte est lisible du fond de la salle ;
//   - pendant une série, RIEN NE BOUGE : question, zone, pavé et bouton
//     gardent leur place d'une question à l'autre, et après une réponse.
// Il fabrique une PLANCHE DE REVUE par étape et par taille (tous les écrans
// sur une seule image, chacun avec son verdict), et `verdicts.json`.
//
// Lot A2 bis : il relie (associer) et range au doigt, puis touche
// « Valider » ; dans On te montre, il touche ce qui reste à toucher (la pièce
// de 1 €, les pièces, l'étiquette, l'horloge de départ, l'axe du temps).
// Lot B2-1b : il coche les bonnes cartes de « Coche tout ce qui est égal
// à… » (faux : les bonnes, puis une fausse), puis touche « Valider ».
//
// Hors CI. « npm run verifier » le lance quand la branche touche l'appli
// (scripts/verifier-navigateur.mjs), ou à la main :
//   node tests/defi-conversions-robot.cjs
//   DEFI_CONVERSIONS_PLANCHES=/dossier node tests/defi-conversions-robot.cjs   (dépose les planches)
//   DEFI_CONVERSIONS_MOTEURS=chromium      (un seul moteur ; par défaut : chromium,webkit)
//   DEFI_CONVERSIONS_ETAPES=R1,C1          (quelques étapes ; « commun » pour les écrans communs)
//   DEFI_CONVERSIONS_TAILLES=1440x900      (quelques tailles)
//   DEFI_CONVERSIONS_ECRANS=/dossier        (lot 3b-2 : chaque écran dans son fichier)
//   DEFI_CONVERSIONS_POLICE="DejaVu Sans"   (à la main seulement : une autre police, plus large)
//   CHROMIUM_EXECUTABLE_PATH=/chemin/chrome
// WebKit s'installe une fois : PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install webkit
//
// Le hasard est figé (Math.random = 0,5) et l'horloge aussi (le 11/11/2026 à
// 10 h ; les délais se sautent, rien n'attend). Pour répondre, la page donne
// la question à l'écran (MATHSGO_DEFI_CONVERSIONS_ECRAN.question(), lot 3a :
// les séries mêlées et sans les questions déjà vues ne se recalculent plus
// de l'extérieur).
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/conversions/defi_conversions_parcours.js"));
const G = require(path.join(RACINE, "outils/conversions/conversions_generateurs.js"));
const CARTE = require(path.join(RACINE, "outils/conversions/conversions_carte.js"));
const LISTES = require(path.join(RACINE, "outils/conversions/conversions_types.js"));
const PAGE = "/outils/conversions/defi_conversions.html";
const CLE = "mathsgo-defi-conversions-parcours";
const PLANCHES = process.env.DEFI_CONVERSIONS_PLANCHES || "";
const JOUR = "2026-11-11";
// Lot A2 ter (13/11/2026, après l'essai de Gwenaël sur son iPhone) : cinq
// tailles de plus, les fenêtres RÉELLES des téléphones des élèves (barres du
// navigateur déduites), qui encadrent presque tous les téléphones. Les iPhone
// se jouent dans WebKit, les Android dans Chromium, au doigt (`tactile` :
// hasTouch, isMobile ; on touche, on glisse avec de vrais événements
// tactiles, pas avec la souris). Aucune règle CSS ne vise une de ces tailles :
// si un écran tient à 375 × 548 et à 360 × 640, il tient sur les plus grands.
const TOUTES_TAILLES = [
  {nom: "375x667", largeur: 375, hauteur: 667, tel: true},
  {nom: "390x844", largeur: 390, hauteur: 844, tel: true},
  {nom: "1440x900", largeur: 1440, hauteur: 900},
  {nom: "1920x1080", largeur: 1920, hauteur: 1080, projection: true},
  {nom: "375x548", appareil: "petit iPhone (SE)", largeur: 375, hauteur: 548, tel: true, tactile: true, moteurs: ["webkit"]},
  {nom: "393x660", appareil: "iPhone courant (12 à 16)", largeur: 393, hauteur: 660, tel: true, tactile: true, moteurs: ["webkit"]},
  {nom: "430x740", appareil: "grand iPhone (Plus, Pro Max)", largeur: 430, hauteur: 740, tel: true, tactile: true, moteurs: ["webkit"]},
  {nom: "360x640", appareil: "petit Android", largeur: 360, hauteur: 640, tel: true, tactile: true, moteurs: ["chromium"]},
  {nom: "412x780", appareil: "Android courant (Galaxy A, Pixel)", largeur: 412, hauteur: 780, tel: true, tactile: true, moteurs: ["chromium"]}
];
// Les tailles iPhone dans Chromium, quand WebKit ne s'installe pas (l'espace
// de travail de Claude) : DEFI_CONVERSIONS_IPHONE_CHROMIUM=1. Code, lui, les
// joue dans WebKit.
const IPHONE_CHROMIUM = process.env.DEFI_CONVERSIONS_IPHONE_CHROMIUM === "1";
// Lot 3a (retour de Code : sans Inter, l'accueil dépassait) : jouer avec une
// autre police, plus large, DEFI_CONVERSIONS_POLICE="DejaVu Sans".
// Lot « police » (25/11/2026) : la page apporte sa police, Nunito (servie
// par le site), sur tous les appareils : le robot joue UN passage, en
// Nunito, sur toutes les machines, et vérifie à chaque ouverture que la page
// s'écrit vraiment en Nunito. L'autre police reste possible à la main.
const POLICE = (process.env.DEFI_CONVERSIONS_POLICE || "").replace(/[^\w \-]/g, "");
const tailleDans = (taille, moteur) => !taille.moteurs || taille.moteurs.includes(moteur)
  || (IPHONE_CHROMIUM && moteur === "chromium" && taille.moteurs.includes("webkit"));
const filtre = (variable, liste, cle) => {
  const v = (process.env[variable] || "").split(",").map(s => s.trim()).filter(Boolean);
  return v.length ? liste.filter(x => v.includes(cle(x))) : liste;
};
const TAILLES = filtre("DEFI_CONVERSIONS_TAILLES", TOUTES_TAILLES, t => t.nom);
const MOTEURS = (process.env.DEFI_CONVERSIONS_MOTEURS || "chromium,webkit").split(",").map(s => s.trim()).filter(Boolean);
// Lot B1-1 : le robot joue toutes les étapes construites (en mode
// professeur) ; les écrans communs suivent le parcours de l'élève (les
// paliers prêts).
const PRETS = [...CARTE.PRETES];
const ETAPES = filtre("DEFI_CONVERSIONS_ETAPES", PRETS.concat(["commun"]), x => x);
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon"};

function servir() {
  const serveur = http.createServer((requete, reponse) => {
    const chemin = decodeURIComponent(new URL(requete.url, "http://x").pathname);
    const fichier = path.join(RACINE, chemin);
    if (!fichier.startsWith(RACINE) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) { reponse.writeHead(404); reponse.end(); return; }
    reponse.writeHead(200, {"Content-Type": TYPES[path.extname(fichier)] || "application/octet-stream"});
    fs.createReadStream(fichier).pipe(reponse);
  });
  return new Promise(resolve => serveur.listen(0, "127.0.0.1", () => resolve(serveur)));
}

// ------------------------------------------------------------ les contrôles
// Tout se mesure dans la page. Renvoie la liste des défauts de l'écran.
async function controler(page, taille) {
  return page.evaluate(({projection, tactile}) => {
    const defauts = [];
    const cadre = document.getElementById("cadre");
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rc = cadre.getBoundingClientRect();
    if (rc.top < -0.5 || rc.left < -0.5 || rc.right > vw + 0.5 || rc.bottom > vh + 0.5) {
      defauts.push(`le cadre sort de l'écran (${Math.round(rc.left)}, ${Math.round(rc.top)} → ${Math.round(rc.right)}, ${Math.round(rc.bottom)})`);
    }
    if (cadre.scrollHeight - cadre.clientHeight > 1) defauts.push(`le contenu déborde du cadre de ${cadre.scrollHeight - cadre.clientHeight} px`);
    // Lot 3b-2 : chaque illustration se charge (un nom de fichier faux, et
    // la boîte resterait vide).
    const cassee = [...cadre.querySelectorAll(".ill img")].find(i => i.complete && !i.naturalWidth);
    if (cassee) defauts.push(`une illustration ne se charge pas : ${cassee.getAttribute("src")}`);
    const visible = e => {
      const s = getComputedStyle(e);
      if (s.visibility === "hidden" || s.display === "none" || Number(s.opacity) === 0) return false;
      const b = e.getBoundingClientRect();
      return b.width > 0 && b.height > 0;
    };
    // Ce qui est dans une liste qui défile, ou sous le voile, ne compte pas
    // pour le débordement (ça défile, c'est voulu ; lot 3 de la reprise : les
    // lignes d'étoiles de la carte aussi, sur un écran peu haut).
    const dansDefile = e => Boolean(e.closest(".ecran-defile, .ce-lignes, .voile"));
    const hors = [...cadre.querySelectorAll("*")].filter(e => !dansDefile(e) && visible(e)).filter(e => {
      const b = e.getBoundingClientRect();
      return b.left < rc.left - 1 || b.right > rc.right + 1 || b.top < rc.top - 1 || b.bottom > rc.bottom + 1;
    });
    if (hors.length) defauts.push(`${hors.length} élément(s) hors du cadre : « ${(hors[0].textContent || hors[0].className || hors[0].tagName).trim().slice(0, 30)} »`);
    // La question : rien ne sort de son bloc.
    const q = cadre.querySelector(".q");
    if (q && visible(q)) {
      const r = q.getBoundingClientRect();
      const sort = [...q.querySelectorAll("*")].filter(visible).filter(e => {
        const b = e.getBoundingClientRect();
        return b.left < r.left - 0.5 || b.right > r.right + 0.5 || b.top < r.top - 0.5 || b.bottom > r.bottom + 0.5;
      });
      if (sort.length) defauts.push(`la question est coupée : « ${sort[0].textContent.trim().slice(0, 30)} »`);
    }
    // Les réponses : rien ne sort de leur zone, et aucun bouton n'est
    // recouvert (lot A2 bis : quatre choix empilés passaient sous l'image au
    // petit téléphone ; le milieu du bouton restait libre chez Claude, pas
    // chez Code). On teste cinq points de chaque bouton.
    const basEl = cadre.querySelector(".bas");
    if (basEl && visible(basEl)) {
      const r = basEl.getBoundingClientRect();
      const sort = [...basEl.querySelectorAll("*")].filter(visible).filter(e => {
        const b = e.getBoundingClientRect();
        return b.left < r.left - 0.5 || b.right > r.right + 0.5 || b.top < r.top - 0.5 || b.bottom > r.bottom + 0.5;
      });
      if (sort.length) defauts.push(`les réponses sortent de leur zone : « ${(sort[0].textContent || sort[0].tagName).trim().slice(0, 30)} »`);
    }
    // Lot 3b-2 : au doigt, les boutons de « relier » ont au moins 44 px de
    // haut (ils faisaient 38 px au petit iPhone) ; et rien ne sort d'un
    // bouton (le nom d'un objet sous son dessin). Lot 3b-3 (audit
    // d'ergonomie) : au doigt, les touches du pavé et les réponses ont au
    // moins 40 px de haut (33 px à 393 × 660) ; un texte qui sort de son
    // bouton se voit aussi quand c'est le texte du bouton lui-même
    // (« une contenance » sur deux lignes, police plus large).
    if (basEl && visible(basEl)) {
      const boutons = [...basEl.querySelectorAll("button")].filter(visible).filter(b => getComputedStyle(b).pointerEvents !== "none");
      if (tactile) {
        const petit = boutons.find(b => b.closest(".assoc") && b.getBoundingClientRect().height < 43.5)
          || boutons.find(b => !b.closest(".assoc") && b.getBoundingClientRect().height < 39.5);
        if (petit) defauts.push(`un bouton trop petit au doigt : « ${petit.textContent.trim().slice(0, 20)} » (${Math.round(petit.getBoundingClientRect().height)} px)`);
      }
      const deborde = boutons.find(b => {
        const r = b.getBoundingClientRect();
        if (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) return true;
        return [...b.querySelectorAll("*")].filter(visible).some(e => {
          const c = e.getBoundingClientRect();
          return c.left < r.left - 0.5 || c.right > r.right + 0.5 || c.top < r.top - 0.5 || c.bottom > r.bottom + 0.5;
        });
      });
      if (deborde) defauts.push(`un texte sort de son bouton : « ${deborde.textContent.trim().slice(0, 20)} »`);
    }
    // Lot 3b-3 bis (rapport de Codex, F02 à F05) : au doigt, TOUT ce qui se
    // touche (bandeau, liens de l'accueil, logo, commandes du mode
    // professeur, voile) a une zone d'au moins 40 px de haut et de large.
    // La zone se mesure comme le doigt la trouve : les points où la page
    // répond « cet élément » (elementFromPoint), sur les deux axes qui
    // passent par son centre ; une zone agrandie sans changer le dessin
    // (::after) compte, une zone mangée par un voisin ne compte pas. (Pas
    // dans le glisse-unité : c'est toute la piste qui se touche ; un élément
    // coupé par le bord d'une liste qui défile se mesure quand il est entier.)
    if (tactile) {
      const voile = document.getElementById("voile");
      const ouvert = voile && !voile.hidden && visible(voile);
      const racine = ouvert ? voile : document.getElementById("app");
      const touche = (e, x, y) => { const h = document.elementFromPoint(x, y); return Boolean(h) && (h === e || e.contains(h)); };
      const petit = [...racine.querySelectorAll("a[href], button, [role='button'], input, select")]
        .filter(e => !(ouvert ? false : e.closest("#voile")) && !e.closest(".gu2") && !e.disabled && visible(e) && getComputedStyle(e).pointerEvents !== "none")
        .map(e => {
          const b = e.getBoundingClientRect();
          const liste = e.closest(".ecran-defile, .ce-lignes");
          const lb = liste ? liste.getBoundingClientRect() : {top: 0, bottom: vh, left: 0, right: vw};
          if (b.top < Math.max(0, lb.top) - 0.5 || b.bottom > Math.min(vh, lb.bottom) + 0.5) return null;
          const x = b.left + b.width / 2;
          const y = b.top + b.height / 2;
          if (!touche(e, x, y)) return null;
          const n = (dx, dy) => { let k = 0; while (k < 40 && touche(e, x + dx * (k + 1), y + dy * (k + 1))) k += 1; return k; };
          return {e, h: n(0, -1) + n(0, 1) + 1, l: n(-1, 0) + n(1, 0) + 1};
        }).filter(z => z && (z.h < 39.5 || z.l < 39.5));
      if (petit.length) {
        const nomZ = z => `« ${(z.e.textContent || z.e.getAttribute("aria-label") || z.e.tagName).trim().slice(0, 24)} » (${z.l} × ${z.h} px)`;
        defauts.push(`zone à toucher trop petite au doigt : ${petit.slice(0, 3).map(nomZ).join(", ")}${petit.length > 3 ? `, et ${petit.length - 3} autre(s)` : ""}`);
      }
    }
    // Lot 3b-3 bis (rapport de Codex, F01) : la correction se montre. Les
    // photos d'une correction se prennent 3 s après la réponse : le
    // glisse-unité est arrivé et la ligne de réponse est visible (de t à kg,
    // il restait bloqué sur t, la ligne cachée).
    if ([...cadre.querySelectorAll(".reponse-bonne")].some(r => getComputedStyle(r).visibility === "hidden")) {
      defauts.push("la bonne réponse reste cachée (le glisse-unité n'arrive pas à l'unité de la réponse)");
    }
    // (Un bouton figé après la réponse ne se touche plus : il ne compte pas.)
    const couverts =[...cadre.querySelectorAll(".bas button, #cadre > .btn, #cadre > .duo > .btn")].filter(visible)
      .filter(b => getComputedStyle(b).pointerEvents !== "none").filter(b => {
      const c = b.getBoundingClientRect();
      // Le centre et quatre points aux quarts (pas les coins : ils sont arrondis).
      return [[0.5, 0.5], [0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].map(([u, v]) => [c.left + u * c.width, c.top + v * c.height])
        .some(([x, y]) => { const e = document.elementFromPoint(x, y); return e && e !== b && !b.contains(e); });
    });
    if (couverts.length) defauts.push(`un bouton est recouvert : « ${couverts[0].textContent.trim().slice(0, 20)} »`);
    // Lot A2 ter : aucun chevauchement. Deux textes visibles (ou un texte et
    // une étiquette, un rond, une carte, un bouton, un dessin) ne se
    // recouvrent pas, dans la question, la zone et les réponses (Gwenaël, le
    // 13/11 : « le mot L'OUTIL est sur le texte », « les petits cercles sont
    // cachés par les propositions »). Les boîtes se testent deux à deux ; une
    // boîte ne se compare pas à ce qu'elle contient. Un dessin (svg) et le
    // glisse-unité comptent pour une seule boîte.
    {
      const blocs = [".q", ".zone", ".bas", ".consigne-montre"].map(sel => cadre.querySelector(sel)).filter(e => e && visible(e));
      const boites = [];
      const dansBloc = e => blocs.some(b => b.contains(e));
      const tropDedans = e => Boolean(e.closest("svg, .gu2, .pave4"));
      blocs.forEach(bloc => {
        const m = document.createTreeWalker(bloc, NodeFilter.SHOW_TEXT);
        while (m.nextNode()) {
          const n = m.currentNode;
          const e = n.parentElement;
          if (!n.textContent.trim() || !visible(e) || tropDedans(e)) continue;
          const rg = document.createRange();
          rg.selectNodeContents(n);
          // (Lot « police » : la boîte d'un morceau de texte est celle de la
          // police — 1,36 fois la taille des lettres en Nunito, qui garde de
          // la place pour les accents des majuscules. Deux lignes serrées
          // (interligne 1,1) se recouvraient de 2 à 4 px sans se toucher à
          // l'écran. On garde la ligne elle-même : la boîte, réduite
          // également en haut et en bas à la hauteur de ligne, comme le
          // navigateur pose les lignes. Deux éléments qui se recouvrent
          // vraiment se trouvent toujours.)
          const lh = parseFloat(getComputedStyle(e).lineHeight);
          [...rg.getClientRects()].filter(b => b.width > 1 && b.height > 1).forEach(b => {
            const rogne = Number.isFinite(lh) && b.height > lh ? (b.height - lh) / 2 : 0;
            boites.push({e, texte: n.textContent.trim().slice(0, 24), b: {left: b.left, right: b.right, top: b.top + rogne, bottom: b.bottom - rogne}});
          });
        }
      });
      // (Lot 3b-2 : les illustrations des repères, .ill, comme les dessins.)
      const SEL = ".etiq, .suite i, .carte-rep, .ref, .dix i, .esc i, .case, svg, .ill, .gu2, .pave4, .bas button, .rel, .verd, table";
      cadre.querySelectorAll(SEL).forEach(e => {
        // (Lot R1-refonte : les traits de relier, `svg.liens`, passent SOUS les
        // boutons exprès : ils ne se comparent à rien.)
        if (e.matches("svg.liens")) return;
        if (!dansBloc(e) || !visible(e) || (e.tagName.toLowerCase() === "svg" ? Boolean(e.parentElement.closest("svg, .gu2")) : tropDedans(e) && !e.matches(".gu2, .pave4"))) return;
        boites.push({e, texte: (e.textContent || e.getAttribute("aria-label") || e.className.baseVal || e.className || e.tagName).toString().trim().slice(0, 24) || e.tagName, b: e.getBoundingClientRect()});
      });
      // Le bouton « Valider / Suivant » aussi : rien ne passe dessous.
      cadre.querySelectorAll("#cadre > .btn, #cadre > .duo > .btn").forEach(e => { if (visible(e)) boites.push({e, texte: e.textContent.trim().slice(0, 24), b: e.getBoundingClientRect()}); });
      let trouve = null;
      for (let i = 0; i < boites.length && !trouve; i += 1) {
        for (let j = i + 1; j < boites.length && !trouve; j += 1) {
          const A = boites[i];
          const B = boites[j];
          if (A.e === B.e || A.e.contains(B.e) || B.e.contains(A.e)) continue;
          // (Lot B2-2a : le haut et le bas d'une même fraction en colonne,
          // .frac, sont serrés par leur hauteur de ligne de 1,05 ; leurs
          // boîtes de texte se recouvrent de 3 px environ alors que la
          // barre les sépare — mesuré par Code dans WebKit et Chromium.
          // On ne les compare pas entre eux ; une fraction contre un autre
          // texte se teste comme avant.)
          const fracA = A.e.closest(".frac");
          if (fracA && fracA === B.e.closest(".frac")) continue;
          const l = Math.max(A.b.left, B.b.left);
          const r = Math.min(A.b.right, B.b.right);
          const h = Math.max(A.b.top, B.b.top);
          const bb = Math.min(A.b.bottom, B.b.bottom);
          if (r - l > 1.5 && bb - h > 1.5) trouve = [A.texte, B.texte];
        }
      }
      if (trouve) defauts.push(`deux textes se chevauchent : « ${trouve[0]} » et « ${trouve[1]} »`);
    }
    // Lot A2 ter : une aide trop à l'étroit se réduit d'un seul tenant
    // (.zone-in) ; au-delà d'un cinquième, elle devient trop petite à lire.
    cadre.querySelectorAll(".zone-in").forEach(z => {
      const k = Number(z.dataset.echelle || 1);
      if (visible(z) && k < 0.8) defauts.push(`l'aide est réduite à ${Math.round(k * 100)} % pour tenir dans sa zone`);
    });
    // L'aide : rien de coupé dans sa zone.
    const z = cadre.querySelector(".zone");
    if (z && visible(z)) {
      const r = z.getBoundingClientRect();
      if (z.scrollHeight - z.clientHeight > 1 || z.scrollWidth - z.clientWidth > 1) defauts.push(`l'aide est coupée dans sa zone (${z.scrollHeight - z.clientHeight} px)`);
      const sort = [...z.querySelectorAll("*")].filter(visible).filter(e => {
        const b = e.getBoundingClientRect();
        return b.left < r.left - 0.5 || b.right > r.right + 0.5 || b.top < r.top - 0.5 || b.bottom > r.bottom + 0.5;
      });
      if (sort.length) defauts.push(`l'aide sort de sa zone : « ${(sort[0].textContent || sort[0].tagName).trim().slice(0, 30)} »`);
    }
    // Le grand vide : les bandes horizontales du cadre où il n'y a rien à
    // voir (ni texte, ni dessin, ni bouton, ni case).
    const morceaux = [];
    const marcheur = document.createTreeWalker(cadre, NodeFilter.SHOW_TEXT);
    while (marcheur.nextNode()) {
      const n = marcheur.currentNode;
      if (!n.textContent.trim() || !visible(n.parentElement) || dansDefile(n.parentElement) && !n.parentElement.closest(".ecran-defile")) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      [...rg.getClientRects()].forEach(b => { if (b.height) morceaux.push([b.top, b.bottom]); });
    }
    cadre.querySelectorAll("svg, img, button, input, .case, .btn, .dix i, .esc i, .ceinture, .pave4, .choix, .gu, .gu2, .ecran-defile, .heure, .schema, .prog").forEach(e => {
      if (!visible(e)) return;
      const b = e.getBoundingClientRect();
      morceaux.push([b.top, b.bottom]);
    });
    // Lot A2 ter : la zone d'aide garde la hauteur de sa série, un contenu court y est centré : ce n'est pas un vide.
    cadre.querySelectorAll(".zone").forEach(z => {
      if (!visible(z) || dansDefile(z)) return;
      const contenu = [...z.children].filter(e => !e.classList.contains("etiq") && visible(e)).map(e => e.getBoundingClientRect());
      if (!contenu.length) return;
      const s = getComputedStyle(z);
      const b = z.getBoundingClientRect();
      const haut = b.top + z.clientTop + parseFloat(s.paddingTop);
      const basZ = b.bottom - (b.height - z.clientTop - z.clientHeight) - parseFloat(s.paddingBottom);
      const dessus = Math.min(...contenu.map(r => r.top)) - haut;
      const dessous = basZ - Math.max(...contenu.map(r => r.bottom));
      if (Math.abs(dessus - dessous) <= 20) morceaux.push([b.top, b.bottom]);
    });
    morceaux.sort((a, b) => a[0] - b[0]);
    let bas = rc.top + parseFloat(getComputedStyle(cadre).paddingTop);
    let plusGrand = 0;
    let ou = 0;
    morceaux.forEach(([h, b]) => {
      if (h - bas > plusGrand) { plusGrand = h - bas; ou = bas; }
      bas = Math.max(bas, b);
    });
    const fin = rc.bottom - parseFloat(getComputedStyle(cadre).paddingBottom);
    if (fin - bas > plusGrand) { plusGrand = fin - bas; ou = bas; }
    if (plusGrand > Math.max(90, 0.15 * vh)) defauts.push(`un vide de ${Math.round(plusGrand)} px (à ${Math.round(ou - rc.top)} px du haut du cadre)`);
    // En projection : lisible du fond de la salle.
    if (projection) {
      let petit = null;
      const m2 = document.createTreeWalker(cadre, NodeFilter.SHOW_TEXT);
      while (m2.nextNode()) {
        const e = m2.currentNode.parentElement;
        // (Lot 3b-2 : le crédit d'une illustration, en petit, est une mention.)
        if (!m2.currentNode.textContent.trim() || !visible(e) || e.closest("svg, .credit")) continue;
        const t = parseFloat(getComputedStyle(e).fontSize);
        if (!petit || t < petit[0]) petit = [t, m2.currentNode.textContent.trim().slice(0, 24)];
      }
      if (petit && petit[0] < 17) defauts.push(`texte trop petit pour la projection : ${petit[0]} px (« ${petit[1]} »)`);
      if (q && visible(q)) {
        const t = Math.max(...[...q.querySelectorAll("*")].filter(visible).map(e => parseFloat(getComputedStyle(e).fontSize)));
        if (t < 30) defauts.push(`question trop petite pour la projection : ${t} px`);
      }
    }
    return defauts;
  }, {projection: Boolean(taille.projection), tactile: Boolean(taille.tactile)});
}

// Les places des blocs d'une série (rien ne bouge).
async function places(page) {
  return page.evaluate(() => {
    const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); };
    // (Lot B3-1c, remarque de Gwenaël : au choix, sans « Valider », « Je ne
    // sais pas » est au milieu ; avec le pavé, à gauche de « Valider ». Sa
    // place se compare entre deux questions de la même sorte.)
    const j = r("#cadre .jnsp");
    const seul = Boolean(document.querySelector("#cadre .duo-jnsp.jnsp-seul"));
    return {question: r(".q"), zone: r(".zone"), "pavé": r(".bas"), bouton: r("#cadre .duo, #cadre .btn"), "je ne sais pas": j && [seul ? "milieu" : "gauche"].concat(j)};
  });
}
function ecarts(a, b) {
  const memeSorte = k => k !== "je ne sais pas" || !a[k] || !b[k] || a[k][0] === b[k][0];
  return Object.keys(a).filter(k => memeSorte(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k])).map(k => `« ${k} » a bougé${process.env.DEFI_CONVERSIONS_DETAIL ? ` ${JSON.stringify(a[k])}→${JSON.stringify(b[k])}` : ""}`);
}

// ------------------------------------------------------------ jouer
async function ouvrir(navigateur, base, taille, {prof = false, parcours = null} = {}) {
  const contexte = await navigateur.newContext(Object.assign({viewport: {width: taille.largeur, height: taille.hauteur}, deviceScaleFactor: 1, reducedMotion: "reduce"},
    taille.tactile ? {hasTouch: true, isMobile: true} : {}));
  const page = await contexte.newPage();
  page.tactile = Boolean(taille.tactile);
  page.moteur = navigateur.browserType().name();
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(String(e)));
  page.on("console", m => { if (m.type() === "error") erreurs.push(m.text()); });
  // (Lot « police », retour de Code n° 2 : WebKit écrit « ResizeObserver loop
  // completed… » dans sa console, Chromium seulement en événement : le robot
  // le relève aussi dans Chromium.)
  if (page.moteur !== "webkit") await page.addInitScript(() => window.addEventListener("error", e => { if (/ResizeObserver/.test(e.message)) console.error(e.message); }));
  await page.clock.install({time: new Date(`${JOUR}T10:00:00`)});
  await page.addInitScript(([p, cle, police]) => {
    Math.random = () => 0.5;
    if (p && !sessionStorage.getItem("pose")) { localStorage.setItem(cle, p); sessionStorage.setItem("pose", "1"); }
    // Lot 3a : une autre police que celle de la machine (les vrais appareils
    // n'ont pas Inter : Segoe UI sur PC, la police du système sur iPhone).
    if (police) document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = `*{font-family:"${police}",sans-serif !important}`;
      document.head.appendChild(s);
    });
  }, [parcours ? JSON.stringify(parcours) : null, CLE, POLICE]);
  await page.goto(`${base}${PAGE}${prof ? "?prof=1" : ""}`);
  await page.waitForSelector("#cadre > *");
  if (!POLICE) {
    const police = await page.evaluate(() => ({
      declaree: getComputedStyle(document.querySelector("#cadre")).fontFamily,
      chargee: document.fonts.check("900 16px Nunito") && [...document.fonts].some(f => f.family.replace(/"/g, "") === "Nunito" && f.status === "loaded")
    }));
    if (!/^"?Nunito"?,/.test(police.declaree) || !police.chargee) erreurs.push(`La page ne s'écrit pas en Nunito (${police.declaree} ; Nunito ${police.chargee ? "chargée" : "pas chargée"})`);
  }
  return {page, contexte, erreurs};
}
async function attendre(page, ms = 1000) {
  await page.clock.runFor(ms);
  await page.waitForTimeout(30);
}
// Toucher (au téléphone, au doigt : un vrai toucher) ou cliquer.
// Le jeu de paires (08/12/2026) : le début, deux cartes qui ne vont pas
// ensemble (elles se referment), puis toutes les paires ; à la fin,
// « Je rejoue » et le bouton qui continue. Rien ne doit déborder des cartes.
async function jouerPaires(page, carnet, nom) {
  await carnet.photo(page, `${nom} · le début`);
  const cartes = page.locator(".pcarte");
  const n = await cartes.count();
  const sortes = await page.evaluate(() => [...document.querySelectorAll(".pcarte")].map(b => (b.classList.contains("objet") ? "o" : "m")));
  const defauts = [];
  if (n < 10 || n > 16 || n % 2) defauts.push(`${n} cartes (de 10 à 16 attendues)`);
  // (Retour de Code, 08/12 : dans WebKit, les cartes fermées montraient leur
  // face en miroir. Une carte fermée ne laisse voir que son dos.)
  const visibles = await page.evaluate(() => [...document.querySelectorAll(".pcarte:not(.ouverte):not(.trouvee) .face")].filter(f => getComputedStyle(f).visibility !== "hidden").length);
  if (visibles) defauts.push(`${visibles} carte(s) fermée(s) dont la face se voit`);
  const trouvee = i => page.evaluate(k => document.querySelectorAll(".pcarte")[k].classList.contains("trouvee"), i);
  let premiere = true;
  for (let i = 0; i < n; i += 1) {
    if (sortes[i] !== "o") continue;
    for (let j = 0; j < n; j += 1) {
      if (sortes[j] !== "m" || await trouvee(j)) continue;
      await appuyer(page, cartes.nth(i));
      await appuyer(page, cartes.nth(j));
      await attendre(page, 450);
      if (await trouvee(i)) break;
      if (premiere) {
        premiere = false;
        await carnet.photo(page, `${nom} · deux cartes qui ne vont pas ensemble`);
      }
    }
    if (!(await trouvee(i))) defauts.push("une carte objet sans sa mesure");
  }
  // Le texte des cartes tient dans la carte.
  const deborde = await page.evaluate(() => [...document.querySelectorAll(".pcarte .face")].filter(f => f.scrollHeight > f.clientHeight + 2 || f.scrollWidth > f.clientWidth + 2).length);
  if (deborde) defauts.push(`${deborde} carte(s) dont le texte déborde`);
  if (!(await page.locator("#cadre button").filter({hasText: "Je rejoue"}).count())) defauts.push("la fin sans « Je rejoue »");
  await carnet.photo(page, `${nom} · toutes les paires`, defauts);
  await appuyer(page, page.locator("#cadre .paires-bas button.btn").last());
  await attendre(page, 50);
}
async function appuyer(page, locator) {
  if (page.tactile) await locator.tap();
  else await locator.click();
}
// Glisser d'un point à un autre. Au doigt : de vrais événements tactiles
// (Chromium : Input.dispatchTouchEvent, le chemin d'un vrai doigt, avec
// touch-action). WebKit n'a pas d'entrée tactile glissée dans Playwright
// (seulement tap) : le doigt y est joué par des événements de pointeur
// « touch » envoyés à la page. À la souris, sinon.
async function glisser(page, x0, y0, x1, y1, pas = 10) {
  if (page.tactile && page.moteur === "chromium") {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [{x: x0, y: y0, id: 1}]});
    for (let k = 1; k <= pas; k += 1) {
      await cdp.send("Input.dispatchTouchEvent", {type: "touchMove", touchPoints: [{x: x0 + ((x1 - x0) * k) / pas, y: y0 + ((y1 - y0) * k) / pas, id: 1}]});
    }
    await cdp.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
    await cdp.detach();
  } else if (page.tactile) {
    await page.evaluate(([a, b, c, d, n]) => {
      const cible = document.elementFromPoint(a, b);
      const ev = (type, x, y) => new PointerEvent(type, {bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType: "touch", isPrimary: true,
        clientX: x, clientY: y, buttons: type === "pointerup" ? 0 : 1});
      if (!cible) return;
      cible.dispatchEvent(ev("pointerdown", a, b));
      // Après pointerdown, le pointeur appartient à l'élément qui l'a capturé.
      for (let k = 1; k <= n; k += 1) cible.dispatchEvent(ev("pointermove", a + ((c - a) * k) / n, b + ((d - b) * k) / n));
      cible.dispatchEvent(ev("pointerup", c, d));
    }, [x0, y0, x1, y1, pas]);
  } else {
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.mouse.move(x1, y1, {steps: pas});
    await page.mouse.up();
  }
  await attendre(page, 300);
}
async function cliquerTexte(page, texte, exact = false) {
  await appuyer(page, page.locator("#cadre, #voile").getByText(texte, {exact}).first());
  await attendre(page, 50);
}
// Répondre à la question à l'écran, juste ou faux (`_q` : plus utilisé, la
// page donne la question).
async function repondre(page, _q, juste = true) {
  await passerExemple(page);
  const q = await page.evaluate(() => window.MATHSGO_DEFI_CONVERSIONS_ECRAN.question());
  if (!q) throw new Error("pas de question à l'écran");
  if (q.forme === "associer") {
    // Au doigt : un objet, puis sa mesure (lot A2 bis). Faux : deux mesures échangées.
    const lien = juste ? q.bonnes : [q.bonnes[1], q.bonnes[0], q.bonnes[2]];
    for (let i = 0; i < 3; i += 1) {
      await appuyer(page, page.locator(".assoc .obj").nth(i));
      await appuyer(page, page.locator(".assoc .mes").nth(lien[i]));
    }
    await appuyer(page, page.locator("#cadre .action"));
  } else if (q.forme === "ranger") {
    // Au doigt : les mesures dans l'ordre. Faux : les deux premières échangées.
    const ordre = juste ? q.ordre : [q.ordre[1], q.ordre[0], ...q.ordre.slice(2)];
    for (const k of ordre) await appuyer(page, page.locator(".ranger button").nth(k));
    await appuyer(page, page.locator("#cadre .action"));
  } else if (q.forme === "plusieurs") {
    // Lot B2-1b : « Coche tout ce qui est égal à… » — au doigt, les bonnes
    // cartes ; faux : les bonnes, puis une carte fausse.
    const cartes = juste ? q.bons : q.bons.concat([[0, 1, 2, 3].find(k => !q.bons.includes(k))]);
    for (const k of cartes) await appuyer(page, page.locator(".coche button").nth(k));
    await appuyer(page, page.locator("#cadre .action"));
  } else if (q.choix) {
    const i = juste ? q.bon : (q.bon + 1) % q.choix.length;
    await appuyer(page, page.locator(".choix button").nth(i));
  } else {
    const r = Array.isArray(q.reponse) ? q.reponse : [q.reponse];
    // (Lot B6-2 : un exposant a deux chiffres au plus ; le faux change son signe.)
    const valeurs = juste ? r : q.forme === "exposant" ? r.map(x => (String(x).startsWith("−") ? String(x).slice(1) : `−${x}`)) : r.map(x => `${x}1`);
    if (page.tactile) {
      // Au doigt : les touches du pavé, la 2e case touchée, puis « Valider ».
      for (let k = 0; k < valeurs.length; k += 1) {
        if (k) await appuyer(page, page.locator(".q .case").nth(k));
        for (const c of String(valeurs[k]).replace(/\s/g, "")) await appuyer(page, page.locator(".pave4 button").filter({hasText: new RegExp(`^${c === "," ? "," : c}$`)}).first());
      }
      await appuyer(page, page.locator("#cadre .action"));
    } else {
      for (let k = 0; k < valeurs.length; k += 1) {
        if (k) await page.keyboard.press("Tab");
        for (const c of String(valeurs[k]).replace(/\s/g, "")) await page.keyboard.press(c === "," ? "Comma" : c === "−" ? "Minus" : c);
      }
      await page.keyboard.press("Enter");
    }
  }
  await attendre(page, juste ? 1000 : 50);
}
// Lot 3b-2 : une erreur de sens (diviser au lieu de multiplier), que la
// page donne (`sens` : le texte à taper ou la place du choix).
async function repondreSens(page, sens) {
  if (sens.choix !== undefined) await appuyer(page, page.locator(".choix button").nth(sens.choix));
  else if (page.tactile) {
    for (const c of String(sens.texte)) await appuyer(page, page.locator(".pave4 button").filter({hasText: new RegExp(`^${c}$`)}).first());
    await appuyer(page, page.locator("#cadre .action"));
  } else {
    for (const c of String(sens.texte)) await page.keyboard.press(c === "," ? "Comma" : c);
    await page.keyboard.press("Enter");
  }
  await attendre(page, 50);
}
// « Je ne sais pas » (lot 3a).
// Lot « cohérence » (25/11) : « Un exemple », une question déjà faite avant
// une sorte que la leçon n'a pas montrée. Photographié (`carnet`), puis passé
// par « À toi → ».
async function passerExemple(page, carnet = null, reference = null) {
  for (let k = 0; k < 3; k += 1) {
    const q = await page.evaluate(() => window.MATHSGO_DEFI_CONVERSIONS_ECRAN.question());
    if (!q || !q.exemple) return;
    // (La correction se joue : le glisse-unité glisse, le dessin se fait.)
    await attendre(page, 3000);
    const defauts = [];
    if ((await page.locator("#cadre .action").textContent()).trim() !== "À toi →") defauts.push("un exemple sans « À toi → »");
    if (carnet) await carnet.photo(page, "À toi · un exemple", defauts.concat(reference ? ecarts(reference, await places(page)) : []));
    await appuyer(page, page.locator("#cadre .action"));
    await attendre(page, 50);
  }
}
async function jeNeSaisPas(page) {
  await passerExemple(page);
  await appuyer(page, page.locator("#cadre .jnsp"));
  await attendre(page, 50);
}
async function suivant(page) {
  await appuyer(page, page.locator("#cadre").getByText("Suivant", {exact: false}).first());
  await attendre(page, 50);
}
// Glisser le glisse-unité au doigt, de sa colonne marquée jusqu'à l'unité
// `vers` (ou d'une colonne). Renvoie un défaut, ou rien.
async function glisserUnite(page, vers = null) {
  const ici = await page.locator(".zone .gu2-chiffres span.unite").first().boundingBox();
  const tete = await page.locator(".zone .gu2-tete button.on").first().boundingBox();
  if (!ici || !tete) return "le glisse-unité n'est pas à l'écran";
  let cible;
  if (vers) cible = await page.locator(`.zone [aria-label="Mettre l'unité sur ${vers}"]`).first().boundingBox();
  else {
    // Une colonne plus loin (à droite, sinon à gauche), qui a un nom.
    const noms = await page.locator(".zone .gu2-tete button:not(.sans-nom)").evaluateAll(bs => bs.map(b => b.classList.contains("on")));
    const k = noms.indexOf(true);
    const j = k + 1 < noms.length ? k + 1 : k - 1;
    cible = await page.locator(".zone .gu2-tete button:not(.sans-nom)").nth(j).boundingBox();
  }
  if (!cible) return `le glisse-unité n'a pas l'unité ${vers}`;
  const avant = await page.locator(".zone .gu2-tete button.on").first().textContent();
  const y = ici.y + ici.height / 2;
  await glisser(page, ici.x + ici.width / 2, y, cible.x + cible.width / 2, y);
  const apres = await page.locator(".zone .gu2-tete button.on").first().textContent();
  if (apres === avant) return "le glisse-unité ne glisse pas au doigt";
  return "";
}
// Le geste de On te montre : ouvrir les barres, toucher le dessin, glisser
// l'unité, jusqu'à ce que la case se remplisse (ou rien à faire).
async function faireLeGeste(page, aide) {
  for (let essai = 0; essai < 14; essai += 1) {
    const etat = await page.evaluate(() => ({
      // (Lot B2-3a : un geste sans case à remplir — poser B sur A — est fait
      // quand il n'y a plus rien à toucher.)
      fait: Boolean(document.querySelector(".q .case.vert")) || (!document.querySelector(".q .case") && !document.querySelector(".zone .a-toucher"))
    }));
    if (etat.fait) return [];
    if (aide.type === "glisse-unite") {
      // Au doigt, comme un élève : le doigt se pose sur la colonne marquée
      // (le cadre de couleur, là où sont les chiffres) et glisse jusqu'à
      // l'unité voulue (lot A2 ter : au téléphone, « le truc ne glisse pas »).
      const erreur = await glisserUnite(page, aide.vers);
      if (erreur) return [erreur];
      if (!(await page.locator(".q .case.vert").count())) return [`le glisse-unité ne se glisse pas jusqu'à ${aide.vers}`];
      return [];
    } else if (aide.type === "glisse-nombre") {
      await appuyer(page, page.locator(".zone .ope").first());
    } else if (aide.type === "barres" || aide.type === "objets") {
      // (Repères et relations, 07/12/2026 : les repères se touchent comme les barres.)
      const n = await page.locator(".zone .barre").count();
      await appuyer(page, page.locator(".zone .barre").nth(Math.min(essai, n - 1)));
    } else if (aide.type === "heure") {
      const b = page.locator(".zone .a-toucher");
      if (!(await b.count())) return [];
      await appuyer(page, b.first());
    } else if (aide.type === "numeration") {
      // Lot B1-2 : les préfixes et la numération, une ligne à toucher par
      // préfixe.
      const a = page.locator(".zone .num-ligne:not(.vue)");
      if (!(await a.count())) return [];
      await appuyer(page, a.first());
    } else if (["verre", "balance", "horloge"].includes(aide.type)) {
      await appuyer(page, page.locator(".zone .dessin").first());
    } else if (aide.type === "arrondis") {
      // Lot B3-1 (R7) : une ligne des arrondis, touchée par son arrondi (la
      // ligne elle-même n'a pas de boîte).
      const a = page.locator(".zone .ar.a-toucher > .r");
      if (!(await a.count())) return ["rien à toucher dans « arrondis »"];
      await appuyer(page, a.first());
    } else if (aide.type === "perim-aire") {
      // Lot B3-1 (R9) : le bon jardin, comme un élève qui a compris.
      const a = page.locator(`.zone .pa-fig.a-toucher[data-cle="${aide.bonne}"]`);
      if (!(await a.count())) return ["pas de jardin à toucher"];
      await appuyer(page, a.first());
    } else if (["echange", "pieces", "etiquette", "horloges", "axe", "arcs", "barre2", "droite2", "aire-compter", "aire-superposer", "droite-h", "etapes-v", "bande-p", "tableau-p", "reporte",
      // Lot B3-2 (A1, A2, C9) : le carré (une rangée par toucher, jusqu'à ce
      // qu'il ne reste rien à toucher), le découpage, le calcul, la droite.
      "carre-a1", "decoupe-a2", "calcul-a2", "droite-c9",
      // Lot B3-3 (D3, Q3, Q4) : la trotteuse (quatre touchers), la barre de
      // la minute, l'axe à la seconde, la barre et la planche de Q3, la
      // barre qui se partage de Q4.
      "trotteuse", "barre-minute", "axe-sec", "barre-q3", "planche-q3", "barre-q4",
      // Lot B4-1 (A3, V1, Q5) : on regroupe (un carré par toucher), le
      // calcul, le pavé qui se démonte (une couche par toucher), le rectangle.
      "regroupe-a3", "calcul-a3", "cubes-v1", "rect-q5",
      // Lot B4-2 (D4, Q6) : la chaîne (un paquet par toucher), le
      // calendrier (une semaine par toucher), la frise (une durée par toucher).
      "chaine-d4", "calendrier-d4", "frise-q6",
      // Lot B5-1 (V2, V3) : le cube qui s'ouvre (trois touchers), la brique
      // qu'on verse.
      "dm3-v2", "remplir-v3",
      // Lot B5-2 (Q7, Q8, Q11) : la figure (sa hauteur), le pavé (l'eau),
      // la droite de l'échelle (un centimètre par toucher), La Réunion
      // (les carreaux entiers, puis les morceaux).
      "fig-q7", "pave-q8", "droite-echelle", "carte-reunion"].includes(aide.type)) {
      // Lot A2 bis : on touche ce qui reste à toucher (une pièce de 1 €,
      // l'étiquette, l'horloge de départ, l'axe du temps).
      const a = page.locator(".zone .a-toucher");
      if (!(await a.count())) return [`rien à toucher dans « ${aide.type} »`];
      await appuyer(page, a.first());
    } else return [];
    await attendre(page, 50);
  }
  return ["le geste de On te montre ne remplit pas la case"];
}

// ------------------------------------------------------------ les planches
class Carnet {
  constructor(moteur, taille, etape) {
    Object.assign(this, {moteur, taille, etape, ecrans: []});
  }
  async photo(page, nom, extra = []) {
    // Les petites transitions (le glisse-unité qui glisse) vont à leur fin.
    await page.waitForTimeout(250);
    // (Lot 3b-2 : les illustrations chargées avant la photo.)
    await page.waitForFunction(() => [...document.querySelectorAll("#cadre img")].every(i => i.complete), null, {timeout: 5000}).catch(() => {});
    const defauts = extra.concat(await controler(page, this.taille));
    const png = await page.screenshot();
    this.ecrans.push({nom, defauts, png});
    // Lot 3b-2 : chaque écran à part (pour les planches avant / après d'une
    // notice), DEFI_CONVERSIONS_ECRANS=/dossier.
    if (process.env.DEFI_CONVERSIONS_ECRANS) {
      const nomF = `${this.etape}-${this.taille.nom}-${String(this.ecrans.length).padStart(2, "0")}-${nom.normalize("NFD").replace(/[^\w]+/g, "-").slice(0, 60)}.png`;
      fs.mkdirSync(path.join(process.env.DEFI_CONVERSIONS_ECRANS, this.moteur), {recursive: true});
      fs.writeFileSync(path.join(process.env.DEFI_CONVERSIONS_ECRANS, this.moteur, nomF), png);
    }
    return defauts;
  }
}
async function planche(navigateur, carnet) {
  if (!PLANCHES) return;
  const {taille} = carnet;
  const largeur = taille.tel ? 220 : 470;
  const colonnes = taille.tel ? 7 : 4;
  const page = await navigateur.newPage({viewport: {width: colonnes * (largeur + 14) + 20, height: 600}, deviceScaleFactor: 1});
  const cases = carnet.ecrans.map(e => {
    const ok = !e.defauts.length;
    const verdict = ok ? '<div class="v ok">✓ adapté</div>' : e.defauts.map(d => `<div class="v ko">✗ ${d.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</div>`).join("");
    return `<figure><img src="data:image/png;base64,${e.png.toString("base64")}"><figcaption><b>${e.nom}</b>${verdict}</figcaption></figure>`;
  }).join("");
  const nomEtape = carnet.etape === "commun" ? "Écrans communs" : `${carnet.etape} · ${CARTE.etape(carnet.etape).nom}`;
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    body{margin:10px;font:13px system-ui,sans-serif;background:#eef2f5;color:#143451}
    h1{font-size:18px;margin:0 0 8px} .g{display:grid;grid-template-columns:repeat(${colonnes},${largeur}px);gap:14px}
    figure{margin:0;background:#fff;border:1px solid #c9d6e0;border-radius:6px;padding:5px}
    img{width:100%;display:block;border:1px solid #dde5ec} figcaption{padding-top:4px} b{display:block}
    .v{font-weight:700;margin-top:2px} .ok{color:#147447} .ko{color:#a93030}</style>
    <h1>Défi conversions · ${nomEtape} · ${taille.nom} · ${carnet.moteur}</h1><div class="g">${cases}</div>`);
  await page.waitForFunction(() => [...document.images].every(i => i.complete));
  const dossier = path.join(PLANCHES, carnet.moteur);
  fs.mkdirSync(dossier, {recursive: true});
  await page.screenshot({path: path.join(dossier, `planche-${carnet.etape}-${taille.nom}.png`), fullPage: true});
  await page.close();
}

// ------------------------------------------------------------ une étape
// Lot 3 de la reprise (05/12/2026) : la carte. En mode professeur, pour
// chaque étoile de l'étape : son panneau ; « J'apprends » (On te montre, À
// toi, À retenir, « Étoile gagnée ») pour la première, « À toi » seul pour
// les autres (la leçon est celle de l'étape) ; puis « Je tente » (une
// erreur, « Je ne sais pas », la fin et ses erreurs corrigées).
async function toucherEtoile(page, code) {
  await appuyer(page, page.locator(".ce-onglet").nth(CARTE.etoile(code).palier - 1));
  await attendre(page, 30);
  await appuyer(page, page.locator(`.ce-case[data-code="${code}"]`));
  await attendre(page, 50);
}
async function retourCarte(page) {
  const b = page.locator("#cadre").getByText("La carte", {exact: true});
  if (await b.count()) await appuyer(page, b.first());
  else await appuyer(page, page.locator(".bseance .rond, .bseance .jarrete").first());
  await attendre(page, 50);
  // (« J'arrête » après une réponse montre d'abord la correction.)
  if (await b.count()) { await appuyer(page, b.first()); await attendre(page, 50); }
}
// (24/12/2026 : `sansFaute`, un type travaillé juste du début à la fin ; la
// liste des types, « .types », finit un type.)
const finAToi = page => page.locator(".retenir, .cahier, .types").count();
async function jouerAToi(page, carnet, nom, {sansFaute = false} = {}) {
  const reference = await places(page);
  const vus = new Set();
  let bouge = [];
  for (let i = 0; i < 25 && !(await finAToi(page)); i += 1) {
    await passerExemple(page, carnet, reference);
    const phase = await page.evaluate(() => {
      const z = document.querySelector(".zone");
      return z ? (z.classList.contains("outil") ? "outil" : z.classList.contains("image") ? "image" : "seul") : null;
    });
    bouge = bouge.concat(ecarts(reference, await places(page)).map(e => `${e} (question ${i + 1})`));
    if (!vus.has(phase)) {
      vus.add(phase);
      // L'outil glisse-unité : il se glisse au doigt (lot A2 ter).
      if (phase === "outil" && await page.locator(".zone .gu2").count()) {
        const e = await glisserUnite(page);
        if (e) bouge.push(e);
      }
      await carnet.photo(page, `${nom} · ${phase === "outil" ? "l'outil" : phase === "image" ? "l'image" : "sans aide"}`, bouge);
      bouge = [];
    }
    if (sansFaute) await repondre(page, null);
    else if (i === 0) {
      await repondre(page, null, false);
      // (24/12/2026 : la seconde chance. « Pas encore », la raison ; faux
      // une deuxième fois, la correction.)
      if (await page.locator(".zone .etiq.pas-encore").count()) {
        await carnet.photo(page, `${nom} · pas encore`, ecarts(reference, await places(page)));
        await repondre(page, null, false);
        if (await page.locator(".zone .etiq.pas-encore").count()) bouge.push("une troisième chance");
      }
      // La correction se joue (le glisse-unité glisse jusqu'à la réponse).
      await attendre(page, 3000);
      await carnet.photo(page, `${nom} · une erreur`, ecarts(reference, await places(page)));
      await suivant(page);
    } else if (i === 2 && (await page.evaluate(() => (window.MATHSGO_DEFI_CONVERSIONS_ECRAN.question() || {}).sens))) {
      // Lot 3b-2 : une erreur de sens, « Je prévois » (grandir ou
      // rapetisser ?), la bonne réponse, puis la question reposée, juste.
      const q = await page.evaluate(() => window.MATHSGO_DEFI_CONVERSIONS_ECRAN.question());
      await repondreSens(page, q.sens);
      if (!(await page.locator(".prevois-choix").count())) bouge.push("« Je prévois » ne vient pas après une erreur de sens");
      await carnet.photo(page, `${nom} · Je prévois`, bouge.concat(ecarts(reference, await places(page))));
      bouge = [];
      if (await page.locator(".prevois-choix").count()) {
        await appuyer(page, page.locator(".prevois-choix button").nth(q.sens.grandit ? 0 : 1));
        await carnet.photo(page, `${nom} · Je prévois, la réponse`, ecarts(reference, await places(page)));
        await cliquerTexte(page, "Réessayer");
        await repondre(page, null);
      }
    } else if (i === 1) {
      // Lot 3a : « Je ne sais pas » : la correction, sans reproche ; rien ne bouge.
      await jeNeSaisPas(page);
      await attendre(page, 3000);
      await carnet.photo(page, `${nom} · Je ne sais pas`, ecarts(reference, await places(page)));
      await suivant(page);
    } else await repondre(page, null);
  }
  return bouge;
}
// Une ligne de la liste de « J'apprends » (la leçon, un type, les paires…).
const ligne = (page, id) => page.locator(`.type[data-ligne="${id}"]`);
const coche = (page, id) => ligne(page, id).evaluate(e => e.classList.contains("ok"));
// « J'apprends », la liste des types (24/12/2026) : le premier type avec une
// erreur et « Je ne sais pas », les autres justes ; chaque type réussi prend
// sa coche ; le dernier mène à « À retenir ». Une étoile par cœur n'a pas de
// types : un seul « À toi ».
async function jouerTypes(page, carnet, nom, code) {
  const types = LISTES.types(code);
  // Une étoile par cœur (25/12/2026) : « Relie », puis les questions.
  if (!types.length) {
    let ecarts = [];
    if (LISTES.relie(code)) {
      await appuyer(page, ligne(page, "relie"));
      await attendre(page, 50);
      ecarts = await jouerAToi(page, carnet, `${nom} · Relie`, {sansFaute: true});
      if (!(await coche(page, "relie"))) ecarts.push("« Relie », tout juste, n'a pas sa coche");
      await carnet.photo(page, `${nom} · Relie, la liste après`, ecarts);
    }
    await appuyer(page, ligne(page, "questions"));
    await attendre(page, 50);
    return jouerAToi(page, carnet, nom);
  }
  const liste = (await page.locator(".type:not([data-ligne=lecon])").count()) === types.length ? [] : [`la liste n'a pas ${types.length} types`];
  await carnet.photo(page, `${nom} · la liste des types`, liste);
  let bouge = [];
  for (const [k, t] of types.entries()) {
    const nomT = types.length > 1 ? `${nom} · type ${t.n}` : nom;
    for (let essai = 0; essai < 2; essai += 1) {
      await appuyer(page, ligne(page, t.n));
      await attendre(page, 50);
      bouge = bouge.concat(await jouerAToi(page, carnet, nomT, {sansFaute: k > 0 || essai > 0}));
      if (!(await page.locator(".types").count()) || await coche(page, t.n)) break;
      if (essai) bouge.push(`le type ${t.n}, tout juste, n'est pas réussi`);
    }
    if (await page.locator(".types").count()) {
      await carnet.photo(page, `${nomT}, la liste après`, bouge);
      bouge = [];
    }
  }
  return bouge.concat((await page.locator(".retenir, .cahier").count()) ? [] : ["tous les types réussis, « À retenir » ne vient pas"]);
}
// « Je tente » : une erreur à la 2e question, « Je ne sais pas » à la 4e ;
// pas de correction pendant le test ; à la fin, « Mes erreurs, corrigées ».
async function jouerTente(page, carnet, nom) {
  const ref = await places(page);
  let bouge = [];
  const ratees = [];
  for (let i = 0; i < 12 && !(await page.locator(".titre-fin").count()); i += 1) {
    bouge = bouge.concat(ecarts(ref, await places(page)).map(e => `${e} (question ${i + 1})`));
    if (i === 0) await carnet.photo(page, `${nom} · question`);
    if (i === 1 || i === 3) {
      ratees.push(await page.evaluate(() => window.MATHSGO_DEFI_CONVERSIONS_ECRAN.question().resume));
      if (i === 1) await repondre(page, null, false); else await jeNeSaisPas(page);
      const corrige = await page.locator(".zone .etiq").getByText("La bonne réponse").count();
      if (i === 1) await carnet.photo(page, `${nom} · après une erreur`, ecarts(ref, await places(page)).concat(corrige ? ["une correction pendant « Je tente »"] : []));
      await attendre(page, 1000);
    } else await repondre(page, null);
  }
  // (Lot 3b-3 bis, F06 : chaque ligne de « Mes erreurs, corrigées » est le
  // texte entier de la question ratée.)
  const lignesFin = await page.evaluate(() => [...document.querySelectorAll(".corr .err .tx > b")].map(e => e.textContent));
  const abimees = ratees.filter(r => r && !lignesFin.includes(r));
  const pasEncore = await page.getByText("Pas encore.").count();
  await carnet.photo(page, `${nom} · la fin`, bouge.concat(abimees.length ? [`une erreur mal recopiée dans la liste : « ${abimees[0].slice(0, 40)} »`] : [])
    .concat(pasEncore ? [] : ["deux erreurs, et l'étoile est gagnée"]));
}
// On te montre : les temps de la leçon d'une étoile (`temps` : ses indices
// dans la leçon de l'étape ; une étoile coupée n'en a que quelques-uns,
// CARTE.etoile(...).montre ; retouches du 08/12/2026, Q2b).
async function jouerLecon(page, carnet, etape, temps, prefixe = "") {
  // On te montre : les temps, le geste fait.
  // Lot A2 ter : au 1er temps, l'élève appuie sur « Suivant » sans faire le
  // geste (Gwenaël, le 13/11 : « Est-ce que l'élève va penser à toucher ? »).
  // Ce premier appui joue le geste à sa place : la case se remplit,
  // l'explication apparaît, et on reste sur ce temps. Aux temps suivants, le
  // robot fait le geste lui-même.
  const nTemps = temps.length;
  for (let t = 0; t < nTemps; t += 1) {
    const ex = etape.apprends[temps[t]];
    const nomT = `${prefixe}On te montre ${t + 1} · ${ex.etiquette}`;
    const aFaire = Boolean(await page.locator(".q .case").count()) && !(await page.locator(".q .case.vert").count());
    if (t === 0 && aFaire) {
      await suivant(page);
      await attendre(page, 4000);
      const ici = (await page.locator(".bseance .chip").textContent()).replace(/\s/g, "");
      const rempli = await page.evaluate(() => Boolean(document.querySelector(".q .case.vert")) && Boolean(document.querySelector(".zone .apres, .zone .note")));
      if (ici !== `1/${nTemps}`) {
        await carnet.photo(page, `${nomT} (Suivant sans le geste)`, ["« Suivant » sans le geste : on passe au temps suivant sans rien voir"]);
        continue;
      }
      if (rempli) {
        await carnet.photo(page, `${nomT} (Suivant sans le geste)`);
        await suivant(page);
        continue;
      }
      const geste = ["« Suivant » sans le geste : la case reste vide"].concat(await faireLeGeste(page, ex.aide));
      await carnet.photo(page, `${nomT} (Suivant sans le geste)`, geste);
      await suivant(page);
      continue;
    }
    const geste = await faireLeGeste(page, ex.aide);
    await page.waitForTimeout(600); // la fin des petites animations (le glisse-nombre)
    await carnet.photo(page, nomT, geste);
    await suivant(page);
  }
}

async function jouerEtape(navigateur, base, taille, code, carnet) {
  const etape = CARTE.etape(code);
  const etoiles = CARTE.etoilesDeLEtape(code);
  const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {prof: true});
  await toucherEtoile(page, etoiles[0].code);
  await carnet.photo(page, "Le panneau de l'étoile");
  await appuyer(page, page.locator("#voile .btn").filter({hasText: "J'apprends"}).first());
  await attendre(page, 50);

  // La liste (25/12/2026) : la leçon, puis ce qu'on travaille.
  const tous = etape.apprends.map((_, i) => i);
  const montres = new Set(etoiles[0].montre || tous);
  await carnet.photo(page, "J'apprends · la liste");
  await appuyer(page, ligne(page, "lecon"));
  await attendre(page, 50);
  await jouerLecon(page, carnet, etape, etoiles[0].montre || tous);
  // Lot R1-refonte : la liste à recopier finit la leçon.
  if (await page.locator(".liste-avant").count()) {
    await carnet.photo(page, "La liste à recopier (fin de la leçon)");
    await appuyer(page, page.locator("#cadre button.btn").last());
    await attendre(page, 50);
  }
  if (!(await page.locator(".types").count()) || !(await coche(page, "lecon"))) await carnet.photo(page, "La leçon finie", ["la leçon finie ne ramène pas à la liste avec sa coche"]);
  // Le jeu de paires des repères (08/12/2026).
  if (await ligne(page, "paires").count()) {
    await appuyer(page, ligne(page, "paires"));
    await attendre(page, 50);
    for (let partie = 1; partie <= 3 && await page.locator(".paires").count(); partie += 1) await jouerPaires(page, carnet, `Les paires ${partie}`);
    if (!(await page.locator(".types").count()) || !(await coche(page, "paires"))) await carnet.photo(page, "Les paires finies", ["les paires finies ne ramènent pas à la liste avec leur coche"]);
  }
  // À toi : une erreur à la 1re question, puis juste jusqu'au bout.
  const bouge = await jouerTypes(page, carnet, "À toi", etoiles[0].code);
  // (06/12/2026 : la leçon finie ne donne plus l'étoile, elle mène à « Je tente ».)
  await carnet.photo(page, "À retenir", bouge.concat((await page.locator("#cadre button").filter({hasText: "Je tente"}).count()) ? [] : ["la leçon finie ne propose pas « Je tente »"]));
  await retourCarte(page);

  for (const [k, e] of etoiles.entries()) {
    const nom = etoiles.length > 1 ? `${e.code} · ` : "";
    if (k) {
      // Une étoile coupée : son « À toi » à elle ; et sa leçon, quand elle
      // montre un temps que la première n'a pas montré.
      await toucherEtoile(page, e.code);
      await carnet.photo(page, `${nom}Le panneau de l'étoile`);
      const neufs = (e.montre || []).filter(i => !montres.has(i));
      if (neufs.length) {
        e.montre.forEach(i => montres.add(i));
        await appuyer(page, page.locator("#voile .btn").filter({hasText: "J'apprends"}).first());
        await attendre(page, 50);
        await appuyer(page, ligne(page, "lecon"));
        await attendre(page, 50);
        await jouerLecon(page, carnet, etape, e.montre, nom);
      } else {
        await appuyer(page, page.locator("#voile").getByText("Aller à").first());
        await attendre(page, 50);
      }
      const b2 = await jouerTypes(page, carnet, `${nom}À toi`, e.code);
      await carnet.photo(page, `${nom}À retenir`, b2);
      await retourCarte(page);
    }
    await toucherEtoile(page, e.code);
    await appuyer(page, page.locator("#voile .btn").filter({hasText: "Je tente"}).first());
    await attendre(page, 50);
    await jouerTente(page, carnet, `${nom}Je tente`);
    await retourCarte(page);
  }
  if (erreurs.length) carnet.ecrans.push({nom: "Erreurs de la page", defauts: erreurs.slice(0, 3), png: await page.screenshot()});
  await contexte.close();
}

// ------------------------------------------------------------ les écrans communs
async function jouerCommun(navigateur, base, taille, carnet) {
  const hier = P.ajouterJours(JOUR, -1);
  const gagner = (p, c, jour, parTente = false) => P.gagner(p, c, jour, {parTente}).parcours;
  // Un nouveau visiteur.
  {
    const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille);
    await carnet.photo(page, "La carte · nouveau");
    await appuyer(page, page.locator('.ce-case[data-code="R1"]'));
    await carnet.photo(page, "Le panneau · une étoile à gagner");
    await appuyer(page, page.locator(".ce-fermer"));
    await appuyer(page, page.locator('.ce-case[data-code="R2"]'));
    await carnet.photo(page, "Le panneau · une étoile fermée");
    await appuyer(page, page.locator(".ce-fermer"));
    for (let n = 1; n < 6; n += 1) {
      await appuyer(page, page.locator(".ce-onglet").nth(n));
      await carnet.photo(page, `La carte · ceinture ${CARTE.palier(n + 1).ceinture}`);
    }
    await appuyer(page, page.locator(".ce-aide"));
    await carnet.photo(page, "Comment ça marche ?");
    await appuyer(page, page.locator(".tete-ecran .rond"));
    await cliquerTexte(page, "Mon carnet");
    await carnet.photo(page, "Mon carnet · vide");
    await appuyer(page, page.locator(".tete-ecran .rond"));
    await cliquerTexte(page, "Mes boîtes");
    await carnet.photo(page, "Mes boîtes · vides");
    if (erreurs.length) carnet.ecrans.push({nom: "Erreurs (nouveau)", defauts: erreurs.slice(0, 3), png: await page.screenshot()});
    await contexte.close();
  }
  // Le lendemain : Mes conversions du jour (juste ; l'accident ; une étoile
  // par cœur, fait par fait, un fait raté ; l'étoile part).
  {
    let p = P.creer();
    // (C1 due depuis plus longtemps : la première. Puis, dans l'ordre des
    // rangs : R2, P1 et ses dix faits, D1. Lot « la grandeur et l'unité » :
    // C2 est sortie du scénario — avec les quatre sortes de R2, le paquet
    // de 30 était plein avant D1.)
    p = gagner(p, "C1", P.ajouterJours(hier, -1), true);
    ["R2", "D1"].forEach(c => { p = gagner(p, c, hier, true); });
    p = P.gagner(p, "P1", hier, {parTente: true, faits: G.faitsEtoile("P1"), parJour: 10}).parcours;
    const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
    await carnet.photo(page, "La carte · des étoiles reviennent", (await page.locator(".ce-case.revient").count()) === 4 ? [] : ["les quatre étoiles qui reviennent ne sont pas marquées"]);
    await appuyer(page, page.locator("#carte-continuer"));
    await attendre(page, 50);
    const ref = await places(page);
    await carnet.photo(page, "Mes conversions du jour · question");
    // (Lot « réglage des retours », 06/12/2026 : une étoile de méthode qui
    // revient pose une question de chacune de ses sortes.)
    // C1 : ses deux sortes, justes.
    await repondre(page, null);
    await attendre(page, 800);
    await repondre(page, null);
    await attendre(page, 800);
    // R2 : toutes ses sortes ; la 2e fausse, la deuxième chance juste, puis les autres.
    await repondre(page, null);
    await attendre(page, 800);
    await repondre(page, null, false);
    await attendre(page, 3000);
    await carnet.photo(page, "Mes conversions du jour · une erreur", ecarts(ref, await places(page)));
    await cliquerTexte(page, "Réessayer");
    await carnet.photo(page, "Mes conversions du jour · la deuxième chance", ecarts(ref, await places(page)));
    await repondre(page, null);
    await attendre(page, 1500);
    // (Lot « la grandeur et l'unité » : R2 a quatre sortes.)
    for (let i = 2; i < CARTE.etoile("R2").sortes.length; i += 1) { await repondre(page, null); await attendre(page, 1500); }
    // P1, par cœur : dix faits ; le premier raté (il reviendra demain), les autres sus.
    await carnet.photo(page, "Mes conversions du jour · un fait", ecarts(ref, await places(page)));
    await repondre(page, null, false);
    await attendre(page, 3000);
    await carnet.photo(page, "Mes conversions du jour · un fait raté", ecarts(ref, await places(page)).concat((await page.getByText("L'étoile part").count()) ? ["un fait raté fait partir l'étoile"] : []));
    await suivant(page);
    for (let i = 0; i < 9; i += 1) { await repondre(page, null); await attendre(page, 800); }
    // D1 : fausse deux fois, l'étoile part.
    await carnet.photo(page, "Mes conversions du jour · la dernière", ecarts(ref, await places(page)));
    await repondre(page, null, false);
    await attendre(page, 3000);
    await cliquerTexte(page, "Réessayer");
    await jeNeSaisPas(page);
    await attendre(page, 3000);
    await carnet.photo(page, "Mes conversions du jour · l'étoile part", ecarts(ref, await places(page)));
    await suivant(page);
    await carnet.photo(page, "Mes conversions du jour · la fin", ((await page.getByText("3 étoiles gardées sur 4").count()) ? [] : ["le bilan n'est pas « 3 étoiles gardées sur 4 »"])
      .concat((await page.getByText("9 sur 10, le reste revient demain").count()) ? [] : ["le bilan ne dit pas « 9 sur 10, le reste revient demain »"]));
    await retourCarte(page);
    await carnet.photo(page, "La carte · après les conversions du jour");
    await appuyer(page, page.locator('.ce-case[data-code="C1"]'));
    await carnet.photo(page, "Le panneau · une étoile gagnée");
    await appuyer(page, page.locator(".ce-fermer"));
    await appuyer(page, page.locator('.ce-case[data-code="D1"]'));
    await carnet.photo(page, "Le panneau · une étoile partie");
    await appuyer(page, page.locator(".ce-fermer"));
    await cliquerTexte(page, "Mon carnet");
    await carnet.photo(page, "Mon carnet · mes conversions");
    // (Retouches du 08/12/2026 : l'« À retenir » des étoiles gagnées, une
    // ligne par étoile qui se déplie.)
    await appuyer(page, page.locator(".carnet-onglets button", {hasText: "À retenir"}));
    await carnet.photo(page, "Mon carnet · À retenir", (await page.locator(".ret-ligne").count()) ? [] : ["aucune étoile dans « À retenir »"]);
    await appuyer(page, page.locator(".ret-ligne summary").first());
    await carnet.photo(page, "Mon carnet · À retenir, une étoile ouverte", (await page.locator(".ret-ligne[open] p").count()) ? [] : ["la ligne ne s'ouvre pas"]);
    await appuyer(page, page.locator(".tete-ecran .rond"));
    await cliquerTexte(page, "Mes boîtes");
    await carnet.photo(page, "Mes boîtes · des étoiles");
    await appuyer(page, page.locator(".tete-ecran .rond"));
    await cliquerTexte(page, "Effacer mon historique");
    await carnet.photo(page, "Effacer mon historique");
    if (erreurs.length) carnet.ecrans.push({nom: "Erreurs (lendemain)", defauts: erreurs.slice(0, 3), png: await page.screenshot()});
    await contexte.close();
  }
  // Plus de 10 étoiles reviennent : un paquet de 10, le reste sur la carte.
  {
    let p = P.creer();
    CARTE.etoilesDuPalier(1).concat(CARTE.etoilesDuPalier(2).slice(0, 3)).forEach(e => { p = gagner(p, e.code, hier); });
    const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
    await appuyer(page, page.locator("#carte-continuer"));
    await attendre(page, 50);
    const ref = await places(page);
    let bouge = [];
    for (let i = 0; i < 60 && !(await page.locator(".titre-fin").count()); i += 1) {
      bouge = bouge.concat(ecarts(ref, await places(page)).map(e => `${e} (question ${i + 1})`));
      await repondre(page, null);
      await attendre(page, 300);
    }
    await carnet.photo(page, "Mes conversions du jour · un paquet de 10, la fin", bouge);
    await retourCarte(page);
    await carnet.photo(page, "La carte · encore des conversions du jour", (await page.locator(".ce-jour").count()) ? [] : ["le reste du jour n'est pas proposé"]);
    if (erreurs.length) carnet.ecrans.push({nom: "Erreurs (paquet)", defauts: erreurs.slice(0, 3), png: await page.screenshot()});
    await contexte.close();
  }
  // La dernière étoile de la ceinture jaune, du premier coup ; la ceinture ;
  // « Séance terminée » (10 minutes de travail aujourd'hui).
  {
    const codes = CARTE.etoilesDuPalier(1).map(e => e.code);
    let p = P.creer();
    // (Gagnées avant-hier, revenues justes hier : rien ne revient aujourd'hui.)
    codes.slice(0, -1).forEach(c => { p = P.noterRetour(gagner(p, c, P.ajouterJours(hier, -1), true), c, "juste", hier); });
    p = P.noterSeance(p, {id: 7, jour: JOUR, tentes: 3, reussis: 3, gagnees: 3, secondes: 620}, JOUR).parcours;
    const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
    await carnet.photo(page, "La carte · une étoile avant la ceinture");
    await appuyer(page, page.locator("#carte-continuer"));
    await attendre(page, 50);
    for (let i = 0; i < 12 && !(await page.locator(".titre-fin").count()); i += 1) await repondre(page, null);
    await carnet.photo(page, "Étoile gagnée · du premier coup", (await page.getByText("Du premier coup").count()) ? [] : ["pas « Du premier coup »"]);
    await cliquerTexte(page, "Continuer");
    await carnet.photo(page, "Ceinture gagnée");
    await cliquerTexte(page, "Continuer");
    await carnet.photo(page, "Séance terminée", (await page.getByText("Séance terminée").count()) ? [] : ["« Séance terminée » ne vient pas après 10 minutes"]);
    await retourCarte(page);
    await carnet.photo(page, "La carte · ceinture jaune gagnée");
    if (erreurs.length) carnet.ecrans.push({nom: "Erreurs (ceinture)", defauts: erreurs.slice(0, 3), png: await page.screenshot()});
    await contexte.close();
  }
  // Toutes les étoiles : les six ceintures.
  {
    let p = P.creer();
    const paliers = {};
    [1, 2, 3, 4, 5, 6].forEach(n => { paliers[n] = CARTE.etoilesDuPalier(n).map(e => e.code); paliers[n].forEach(c => { p = gagner(p, c, hier, true); }); });
    p = P.majCeintures(p, paliers, hier).parcours;
    const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
    await carnet.photo(page, "La carte · toutes les étoiles");
    await appuyer(page, page.locator(".ce-onglet").nth(1));
    await carnet.photo(page, "La carte · ceinture orange, toutes les étoiles");
    if (erreurs.length) carnet.ecrans.push({nom: "Erreurs (tout)", defauts: erreurs.slice(0, 3), png: await page.screenshot()});
    await contexte.close();
  }
  // L'élève choisit ce qu'il apprend (24/12/2026) : la liste s'ouvre tout de
  // suite, « Commencer » mène à la leçon ; un type réussi, un type en cours, un type raté.
  {
    let p = P.creer();
    CARTE.ORDRE_ETOILES.slice(0, CARTE.ORDRE_ETOILES.indexOf("C9")).forEach(c => { p = P.noterRetour(gagner(p, c, P.ajouterJours(hier, -1), true), c, "juste", hier); });
    const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {parcours: p});
    await toucherEtoile(page, "C9");
    await appuyer(page, page.locator("#voile .btn").filter({hasText: "J'apprends"}).first());
    await carnet.photo(page, "J'apprends · la liste, la première fois", (await page.getByText("Commencer").count()) && await page.locator(".type").first().getAttribute("data-ligne") === "lecon" ? [] : ["pas de « Commencer », ou la leçon n'est pas en premier"]);
    await cliquerTexte(page, "Commencer");
    await carnet.photo(page, "J'apprends · la leçon depuis « Commencer »", (await page.locator(".types").count()) ? ["« Commencer » n'ouvre pas la leçon"] : []);
    await appuyer(page, page.locator(".bseance .rond").first());
    await carnet.photo(page, "J'apprends · la leçon quittée", (await page.locator(".types").count()) && !(await coche(page, "lecon")) ? [] : ["la leçon quittée ne ramène pas à la liste, ou elle a sa coche"]);
    await appuyer(page, ligne(page, 2));
    for (let i = 0; i < 12 && !(await finAToi(page)); i += 1) await repondre(page, null);
    await carnet.photo(page, "J'apprends · un type réussi", (await page.locator(".type.ok").count()) === 1 ? [] : ["le type réussi n'a pas sa coche"]);
    await appuyer(page, ligne(page, 1));
    await repondre(page, null);
    await appuyer(page, page.locator(".bseance .rond").first());
    await carnet.photo(page, "J'apprends · un type en cours", (await page.getByText("en cours", {exact: true}).count()) === 1 ? [] : ["pas de type « en cours »"]);
    await appuyer(page, ligne(page, 3));
    for (let i = 0; i < 12 && !(await finAToi(page)); i += 1) { await repondre(page, null, false); if (await page.locator(".zone .etiq.pas-encore").count()) await repondre(page, null, false); await suivant(page); }
    await carnet.photo(page, "J'apprends · un type raté", (await page.locator(".type.revoir").count()) === 1 ? [] : ["pas de type « à revoir »"]);
    if (erreurs.length) carnet.ecrans.push({nom: "Erreurs (types)", defauts: erreurs.slice(0, 3), png: await page.screenshot()});
    await contexte.close();
  }
  // Le mode professeur, et « À toi » sans réussir.
  {
    const {page, contexte, erreurs} = await ouvrir(navigateur, base, taille, {prof: true});
    await carnet.photo(page, "Mode professeur · la carte");
    await toucherEtoile(page, "C1");
    await carnet.photo(page, "Mode professeur · le panneau");
    await appuyer(page, page.locator("#voile").getByText("Voir une série").first());
    await carnet.photo(page, "Mode professeur · Voir une série");
    await appuyer(page, page.locator(".tete-ecran .rond"));
    // Une étoile par cœur, sans types : 25 erreurs ; un type : 12.
    for (const [code, combien, mot] of [["P1", 25, "On continue demain"], ["C1", 12, "Pas encore. Tu pourras y revenir."]]) {
      await toucherEtoile(page, code);
      await appuyer(page, page.locator("#voile").getByText("Aller à").first());
      await attendre(page, 50);
      await appuyer(page, ligne(page, LISTES.types(code).length ? 1 : "questions"));
      for (let i = 0; i < combien && !(await page.getByText(mot).count()); i += 1) {
        await repondre(page, null, false);
        if (await page.locator(".zone .etiq.pas-encore").count()) await repondre(page, null, false);
        await suivant(page);
      }
      await carnet.photo(page, `À toi · ${code}, sans réussir (${combien} questions)`, (await page.getByText(mot).count()) ? [] : [`« ${mot} » ne vient pas`]);
      if (code === "P1") await retourCarte(page);
    }
    if (erreurs.length) carnet.ecrans.push({nom: "Erreurs (prof)", defauts: erreurs.slice(0, 3), png: await page.screenshot()});
    await contexte.close();
  }
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const verdicts = [];
  let echec = null;
  try {
    for (const moteur of MOTEURS) {
      let navigateur;
      try {
        navigateur = await playwright[moteur].launch(moteur === "chromium" && process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
      } catch (e) {
        throw new Error(`${moteur} ne démarre pas. À installer une fois : PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install ${moteur}\n${e.message.split("\n")[0]}`);
      }
      try {
        for (const taille of TAILLES.filter(t => tailleDans(t, moteur))) {
          for (const code of ETAPES) {
            const carnet = new Carnet(moteur, taille, code);
            try {
              if (code === "commun") await jouerCommun(navigateur, base, taille, carnet);
              else await jouerEtape(navigateur, base, taille, code, carnet);
            } catch (e) {
              carnet.ecrans.push({nom: "Le robot s'est arrêté", defauts: [String(e.message || e).split("\n")[0]], png: Buffer.alloc(0)});
            }
            await planche(navigateur, carnet);
            carnet.ecrans.forEach(e => verdicts.push({moteur, taille: taille.nom, etape: code, ecran: e.nom, defauts: e.defauts}));
            const ko = carnet.ecrans.filter(e => e.defauts.length);
            console.log(`${ko.length ? "✗" : "✓"} ${moteur} ${taille.nom} ${code} : ${carnet.ecrans.length} écrans${ko.length ? `, ${ko.length} avec défaut` : ""}`);
            ko.forEach(e => console.log(`    ${e.nom} : ${e.defauts.join(" ; ")}`));
          }
        }
      } finally {
        await navigateur.close();
      }
    }
  } catch (e) {
    echec = e;
  } finally {
    serveur.close();
  }
  if (PLANCHES) {
    fs.mkdirSync(PLANCHES, {recursive: true});
    fs.writeFileSync(path.join(PLANCHES, "verdicts.json"), JSON.stringify(verdicts, null, 1));
  }
  const mauvais = verdicts.filter(v => v.defauts.length);
  if (echec) { console.error(echec.message || echec); process.exitCode = 1; }
  else if (mauvais.length) { console.error(`Défi conversions : ${mauvais.length} écran(s) avec un défaut sur ${verdicts.length}.`); process.exitCode = 1; }
  else console.log(`Défi conversions : ${verdicts.length} écrans, tous adaptés.`);
})();
