/* Petit SPLAT! — le TEST D'IDENTITÉ (chantier « Petit SPLAT! cycle 2 », lot A, 09/12/2026).

   La règle d'or du chantier (décidée par Gwenaël) : on AJOUTE, on ne change jamais. Une fiche
   faite avec les réglages d'aujourd'hui (même graine, mêmes menus) doit donner exactement les
   mêmes cartes, avant et après chaque lot : livrets, QR, étapes m1e1 à m1e6, liens partagés.

   Ce contrôle au NAVIGATEUR (la place des jetons passe par le canvas) rejoue une liste FIXE
   d'adresses, celles d'aujourd'hui, et compare à l'octet, pour chacune :
     - l'état des cartes (nombres, taches, places des jetons montrés et cachés) ;
     - l'empreinte de la série (reprise, cartes jumelles), le lien 🔗 et l'adresse du QR ;
     - la consigne imprimée ;
     - ce que la page affiche : fiche (+ corrigé), interactif, projection, parcours élève.
   Les empreintes attendues sont dans tests/fixtures/petit-splat-identite.json, écrites sur
   main AVANT le lot A (commit ffea6a0). Elles ne se réécrivent JAMAIS pour faire passer un
   lot : un écart, c'est une fiche déjà imprimée qui change.

   UN SEUL changement voulu d'un écran, mis à part (lot A-bis, 10/12/2026, choix de Gwenaël) : en
   projection, « Résoudre » a quitté la barre du haut (il tombait au-dessus de la petite case du total)
   pour la gauche du schéma en barres. Avant de calculer l'empreinte d'un écran de projection, ce
   test le remet dans la forme d'avant (avantLotABis) : le bouton est retiré de la ligne du schéma et
   remis dans la barre, juste avant ◀, comme sur main. Tout le reste de l'écran (carte, schéma, barre,
   compteur, réponse) est donc toujours comparé à l'octet à la référence ; si le lot avait changé
   autre chose que la place du bouton, le relevé « projection » rougirait encore.

   UN DEUXIÈME changement voulu, mis à part lui aussi (lot B, 10/12/2026, choix de Gwenaël sur planche) :
   le DÉVOILEMENT. Quand la tache s'éclaircit (jeu après « Valider », interactif, projection), les jetons
   qu'elle cachait sont désormais RANGÉS (jetonsCachesRanges) au lieu d'être dessinés à leur place tirée
   au hasard. Les nombres, le tirage et les fiches imprimées ne bougent pas ; seule la place de ces
   cercles-là change à l'écran. Avant de relever les écrans, ce test remet donc le dessin des jetons
   cachés d'avant (avantLotB : jetonsCachesDevoiles rend les places tirées, item.hiddenDots, comme sur
   main). Tout le reste de l'écran (jetons visibles, taches, cases, textes, et le balisage même de ces
   cercles) est toujours comparé à l'octet à la référence.

   La liste : toutes les fiches des six livrets Petit SPLAT! (jeu du QR et fiche imprimée, avec
   et sans corrigé), les six étapes du monde 1 (jeu et fiche), puis un échantillon de graines ×
   tous les réglages d'aujourd'hui (cibles 20/30/50/100, 1 à 6 taches, les trois exercices, les
   trois grilles, jetons=0, sansjetons=1..6, espace=1, schéma à tracer) et les Enquêtes/Système.

     node scripts/serve-static.mjs --port 4173 &
     MATHSGO_URL=http://127.0.0.1:4173 node tests/petit-splat-identite-regression.cjs
   (ou : node scripts/verifier-navigateur.mjs --appli petit-splat)
   --ecrire : réécrit la référence (seulement sur main, avant un lot — jamais pour un lot). */
const assert = require("node:assert/strict");
const { readFileSync, writeFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { chromium } = require("playwright");

const BASE = (process.env.MATHSGO_URL ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const REFERENCE = resolve(__dirname, "fixtures/petit-splat-identite.json");
const ECRIRE = process.argv.includes("--ecrire");

/* ---------- la liste des adresses d'aujourd'hui ---------- */
const FICHES = [
  { n: 1, splats: "1", ex: "find_hidden" }, { n: 2, splats: "1", ex: "construct" },
  { n: 3, splats: "1", ex: "mix" }, { n: 4, splats: "2", ex: "find_hidden", espace: 1 },
  { n: 5, splats: "mix", ex: "find_hidden", espace: 1 }, { n: 6, splats: "mix", ex: "construct" },
];
const F_DESSIN = { ex: "find_hidden", espace: 1, dessin: 1, grid: "3x3" };
const FICHES_DESSIN = [
  { n: 1, splats: "1", ...F_DESSIN, guide: 1, parcours: "m1e1" },
  { n: 2, splats: "2", ...F_DESSIN, sansjetons: 3, guide: 1, parcours: "m1e4" },
  { n: 3, splats: "mix4", ...F_DESSIN, sansjetons: 3, parcours: "m1e5" },
  { n: 4, splats: "mix4", ...F_DESSIN, sansjetons: 2, parcours: "m1e5" },
  { n: 5, splats: "mix", ...F_DESSIN, sansjetons: 2, parcours: "m1e5" },
  { n: 6, splats: "mix", ...F_DESSIN, sansjetons: 2, parcours: "m1e5" },
];
const LIVRETS = {
  normal: { target: 20, fiches: FICHES, graines: ["201490", "203592", "211295", "347458", "305618", "458563"] },
  avance: { target: 50, fiches: FICHES, graines: ["204001", "210929", "206748", "308189", "201637", "308504"] },
  expert: { target: 100, fiches: FICHES, graines: ["892863", "205335", "205217", "201852", "830408", "204313"] },
  dessin: { target: 30, fiches: FICHES_DESSIN, graines: ["213000743", "223033740", "233013499", "243014277", "253010552", "263002433"] },
  dessin_avance: { target: 50, fiches: FICHES_DESSIN, graines: ["21420011", "224914618", "234910865", "244914806", "25420031", "264913653"] },
  dessin_expert: { target: 100, fiches: FICHES_DESSIN, graines: ["21531069", "22533940", "23530352", "245911407", "255904263", "26530194"] },
};
const reglages = (f) => (f.grid ? `&grid=${f.grid}` : "") + (f.espace ? "&espace=1" : "") + (f.sansjetons ? `&sansjetons=${f.sansjetons}` : "");

function adresses() {
  const a = [];
  for (const [nom, niv] of Object.entries(LIVRETS)) {
    for (const f of niv.fiches) {
      const base = `problem=classic&target=${niv.target}&splats=${f.splats}&exercise=${f.ex}&seed=${niv.graines[f.n - 1]}${reglages(f)}`;
      a.push([`livret ${nom} fiche ${f.n} · jeu`, `support=eleve&${base}&parcours=${f.parcours || "m1e" + f.n}`]);
      const papier = `support=print&${base}` + (f.dessin ? "&diagram=draw&reponse=1" : "") + (f.guide ? "&exemple=1&donne=2" : "") + `&title=Fiche%20${f.n}`;
      a.push([`livret ${nom} fiche ${f.n} · fiche`, papier]);
      a.push([`livret ${nom} fiche ${f.n} · corrigé`, papier + "&correction=1&rv=0"]);
    }
  }
  // les six étapes du monde 1 de la carte des mondes (outils/splat_univers.html)
  const M1 = [["1", "find_hidden", "201490"], ["1", "construct", "203592"], ["1", "mix", "211295"],
              ["2", "find_hidden", "347458"], ["mix", "find_hidden", "305618"], ["mix", "construct", "458563"]];
  M1.forEach(([s, ex, g], i) => {
    a.push([`m1e${i + 1} · jeu`, `support=eleve&problem=classic&target=20&splats=${s}&exercise=${ex}&seed=${g}&parcours=m1e${i + 1}`]);
    a.push([`m1e${i + 1} · fiche`, `support=print&problem=classic&target=20&splats=${s}&exercise=${ex}&seed=${g}`]);
  });
  // échantillon : graines fixes × tous les réglages d'aujourd'hui
  const GRAINES = ["1", "3", "42", "777", "2026", "123456", "500001", "908172", "abc", "splat"];
  const SUPPORTS = ["print", "eleve", "tbi", "projeter"];
  let k = 0;
  for (const target of ["20", "30", "50", "100"])
    for (const splats of ["1", "2", "3", "mix4", "mix"])
      for (const ex of ["find_hidden", "construct", "mix"])
        for (const g of GRAINES) {
          const support = SUPPORTS[k++ % SUPPORTS.length];
          a.push([`classique ${target}/${splats}/${ex}/${g} · ${support}`, `support=${support}&problem=classic&target=${target}&splats=${splats}&exercise=${ex}&seed=${g}`]);
        }
  // options d'aujourd'hui, sur une partie de l'échantillon
  for (const g of GRAINES.slice(0, 5))
    for (const target of ["20", "50", "100"])
      for (const splats of ["1", "2", "mix"]) {
        const q = `problem=classic&target=${target}&splats=${splats}&seed=${g}`;
        a.push([`jetons=0 ${target}/${splats}/${g}`, `support=print&${q}&exercise=find_hidden&jetons=0`]);
        a.push([`sansjetons ${target}/${splats}/${g}`, `support=eleve&${q}&exercise=mix&sansjetons=${(Number(target) + splats.length + g.length) % 6 + 1}`]);
        a.push([`3x3 espace ${target}/${splats}/${g}`, `support=print&${q}&exercise=mix&grid=3x3&espace=1&correction=1&rv=1`]);
        a.push([`2x4 ${target}/${splats}/${g}`, `support=print&${q}&exercise=construct&grid=2x4&espace=1`]);
        a.push([`schéma à tracer ${target}/${splats}/${g}`, `support=print&${q}&exercise=find_hidden&grid=3x3&diagram=draw&reponse=1&exemple=1&donne=2&scale=equal`]);
        a.push([`3x3 jeu espace ${target}/${splats}/${g}`, `support=eleve&${q}&exercise=construct&grid=3x3&espace=1`]);
      }
  // Enquêtes et Système (même fichier, même startGen)
  for (const g of GRAINES.slice(0, 4))
    for (const target of ["20", "50", "100"]) {
      a.push([`relation2 ${target}/${g}`, `support=print&problem=relation2&target=${target}&seed=${g}&ops=add,mult&kmax=3&vocab=mix&given=1`]);
      a.push([`relation3 ${target}/${g}`, `support=tbi&problem=relation3&target=${target}&seed=${g}&ops=add&structure=chain`]);
      a.push([`sums3 ${target}/${g}`, `support=print&problem=sums3&target=${target}&seed=${g}&jetons=0&correction=1`]);
    }
  return a;
}

/* ---------- ce qu'on relève pour une adresse ---------- */
async function releve(page, query) {
  return page.evaluate(async (q) => {
    const h = async (s) => {
      const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(s)));
      return Array.from(new Uint8Array(b).slice(0, 8), (x) => x.toString(16).padStart(2, "0")).join("");
    };
    /* page « neuve » : tous les réglages à leur valeur de départ, puis l'adresse comme au chargement */
    try { localStorage.clear(); sessionStorage.clear(); } catch (e) { /* rien */ }
    document.querySelectorAll("aside select").forEach((s) => {
      const o = Array.from(s.options).find((x) => x.defaultSelected) || s.options[0];
      s.value = o.value;
    });
    document.querySelectorAll("aside input[type=checkbox]").forEach((c) => { c.checked = c.defaultChecked; });
    document.querySelectorAll("aside input[type=text]").forEach((c) => { c.value = c.defaultValue; });
    /* lot B : le dévoilement remis dans sa forme d'avant (voir l'en-tête) */
    const avantLotB = () => { window.jetonsCachesDevoiles = (item) => item.hiddenDots || []; };
    if (typeof jetonsCachesDevoiles === "function") avantLotB();
    seedMode = "auto"; isRVMode = false; relationLegacyLevel = null; parcoursId = "";
    eleveRepriseFaite = false; eleveAccueilReussie = null; eleveRejeu = null;
    history.replaceState(null, "", location.pathname + "?" + q);
    loadSharedConfiguration();
    toggleMode();
    startGen();
    /* La fiche imprime un lien « je rejoue en ligne » qui porte l'adresse du serveur local, port compris.
       La référence a été écrite sur le port 4173 ; verifier-navigateur prend un port libre au hasard : on
       remet ici l'adresse de la référence, sinon le test rougit sans qu'aucune fiche ait changé (10/12/2026). */
    /* lot A-bis : l'écran de projection remis dans sa forme d'avant (voir l'en-tête) ; les autres écrans
       n'ont ni barre de projection ni ligne du schéma et passent tels quels */
    const avantLotABis = (main) => {
      if (!main.querySelector("#projStage")) return main.innerHTML;
      const copie = main.cloneNode(true);
      const avaitCarte = !!copie.querySelector(".proj-ligne-schema");
      copie.querySelectorAll(".proj-ligne-schema").forEach((ligne) => {
        ligne.replaceWith(ligne.querySelector(".proj-schema"));
      });
      const modele = document.createElement("template");
      modele.innerHTML = '<button type="button" class="proj-btn proj-resoudre" id="projResoudre" title="Ouvrir cette carte dans ÉquaBarre (nouvel onglet)" aria-label="Résoudre : ouvrir cette carte dans ÉquaBarre">Résoudre</button>';
      const bouton = modele.content.firstChild;
      /* avant : grisé dès qu'aucune carte « classique » n'était affichée */
      if (!avaitCarte) bouton.disabled = true;
      const prec = copie.querySelector("#projPrec");
      prec.parentNode.insertBefore(bouton, prec);
      return copie.innerHTML;
    };
    const ecran = () => avantLotABis(document.getElementById("mainArea")).split(location.origin).join("http://127.0.0.1:4173");
    const classique = getProblemType() === "classic";
    const r = {
      cartes: await h(JSON.stringify(state)),
      serie: await h(eleveSignatureSerie()),
      lien: await h(buildShareUrl().replace(location.origin, "ORIGINE")),
      qr: await h(classique ? adresseEleveFiche("https://mathsgo.re") : ""),
      consigne: await h(getInstructionHtml()),
      ecran: await h(ecran()),
    };
    /* les autres usages, mêmes cartes : fiche avec corrigé, interactif, projection, parcours élève */
    const sup = document.getElementById("supportMode");
    for (const [cle, valeur] of [["fiche", "print"], ["interactif", "tbi"], ["projection", "projeter"], ["eleve", "eleve"]]) {
      sup.value = valeur;
      document.getElementById("showCorr").checked = true;
      eleveIdx = 0; eleveSerie = []; projIdx = 0; projRevele = false;
      toggleMode();
      r[cle] = await h(ecran());
    }
    return r;
  }, query);
}

(async () => {
  const liste = adresses();
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: { width: 1366, height: 768 } });
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(String(e)));
  await page.goto(`${BASE}/outils/splat_tache_barre.html`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  const obtenu = {};
  const t0 = Date.now();
  for (const [nom, q] of liste) obtenu[nom] = await releve(page, q);
  await navigateur.close();
  assert.deepEqual(erreurs, [], "erreurs JavaScript dans la page");

  if (ECRIRE) {
    /* une ligne par adresse : le fichier reste lisible et un écart se retrouve vite */
    const bloc = (o) => "{\n" + Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n }";
    writeFileSync(REFERENCE, `{\n "ecrit": ${JSON.stringify("main ffea6a0, avant le lot A de Petit SPLAT! cycle 2 (09/12/2026)")},\n "adresses": ${bloc(Object.fromEntries(liste))},\n "empreintes": ${bloc(obtenu)}\n}\n`);
    console.log(`référence écrite : ${liste.length} adresses (${Math.round((Date.now() - t0) / 1000)} s)`);
    return;
  }
  const ref = JSON.parse(readFileSync(REFERENCE, "utf8"));
  const ecarts = [];
  for (const [nom, q] of liste) {
    assert.equal(ref.adresses[nom], q, `la liste des adresses a changé : ${nom}`);
    for (const [cle, v] of Object.entries(ref.empreintes[nom] || {})) {
      if (obtenu[nom][cle] !== v) ecarts.push(`${nom} : ${cle}`);
    }
  }
  assert.equal(Object.keys(ref.empreintes).length, liste.length, "nombre d'adresses");
  if (ecarts.length) {
    console.error(`${ecarts.length} écart(s) avec les cartes d'avant :\n  ` + ecarts.slice(0, 40).join("\n  "));
    process.exit(1);
  }
  console.log(`identité : ${liste.length} adresses × 10 relevés identiques à main d'avant le lot A (${Math.round((Date.now() - t0) / 1000)} s)`);
})().catch((e) => { console.error(e); process.exit(1); });
