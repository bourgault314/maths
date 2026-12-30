// Lot « la bande à trous » (09/12/2026, choix de Gwenaël, planche JT-4) :
// dans J'apprends des six bases des tables (M4-3 à M4-8), l'élève REMPLIT
// la bande, comme dans Défi tables, au lieu de lire une bande toute écrite.
//  - « On te montre » : seul 0 est écrit ; « 0 + 2 = □ », « 2 + 2 = □ »…
//    jusqu'au calcul (« Je construis la bande ») ;
//  - « Avec le dessin », les cas aidés, J'écris : la bande à trous — 0 et
//    les repères 5 × et 10 × écrits, on part du repère juste avant la case
//    et on avance d'une case par ligne, puis le calcul ;
//  - un × 0 a son dessin (la bande de 0 ; avant : un écran vide) ; un × 1
//    garde ses points ;
//  - une ligne « fil » (« 10 + 2 = □ ») n'arrive qu'à son tour : ce qu'elle
//    a trouvé reste écrit dans la bande.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const graine = g => Math.imul(g, 2654435761) >>> 0;

// (Lot « aides du programme », 23/12/2026 : la table de 10, M4-8, garde la
// bande dans « On te montre » ; ensuite, « 6 × 10, c'est 6 dizaines » au
// tableau à flèches — defi-calcul-lot-aides-du-programme.test.mjs.)
const BASES = ["M4-3", "M4-4", "M4-5", "M4-6", "M4-7"];
const depart = k => Math.max(...[0, 5, 10].filter(r => r < k));
// Les nombres écrits dans un dessin (le texte des <text>).
const textes = svg => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1].trim());
const nombresDes = svg => textes(svg).filter(t => /^\d[\d   ]*$/.test(t)).map(t => Number(t.replace(/\D/g, "")));
// Tous les calculs d'une base (ses tirages d'entraînement).
function calculsDe(cle) {
  const vus = new Map();
  for (let g = 1; g <= 40; g += 1) CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25}).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}

test("On te montre : la bande se construit depuis 0, une case par ligne, puis le calcul", () => {
  [...BASES, "M4-8"].forEach(cle => {
    const {represente, calculs} = CORE.niveauDe(cle).niveau.apprends;
    const {a, b: t} = calculs.montre.donnees;
    const fils = represente.etapes.filter(e => e.fil);
    assert.equal(fils.length, a, `${cle} : une ligne par saut, de 0 à ${a} × ${t}`);
    fils.forEach((e, j) => {
      assert.equal(e.texte, `${j * t} + ${t} = ${CORE.CASE}`, cle);
      assert.equal(e.reponse, (j + 1) * t, cle);
    });
    const fin = represente.etapes[represente.etapes.length - 1];
    assert.equal(fin.texte, calculs.montre.texte);
    assert.ok(!fin.fil);
    assert.equal(represente.dessins.length, represente.etapes.length + 1);
    // Au début : 0 seul écrit, aucun repère, la case 1 × en bleu.
    const d0 = represente.dessins[0];
    assert.equal(d0.trous, true);
    assert.deepEqual([...d0.ecrites], [0]);
    assert.deepEqual([...d0.reperes], []);
    assert.equal(d0.cherche, 1);
    assert.equal(represente.image, d0);
    assert.deepEqual(nombresDes(AIDES.dessinerImage(d0)).filter(n => n !== t), [0], `${cle} : rien d'écrit que 0`);
    // À la fin : de 1 × à a × remplis, la case du calcul trouvée.
    const dn = represente.dessins[represente.etapes.length - 1];
    assert.deepEqual([...dn.trouvees], Array.from({length: a}, (_, j) => j + 1));
    assert.equal(dn.fini, true);
    assert.equal(represente.consignes.length, represente.etapes.length);
  });
});

test("J'écris de la leçon : depuis le repère d'avant jusqu'à la case, puis les deux ordres", () => {
  BASES.forEach(cle => {
    const {ecris, calculs} = CORE.niveauDe(cle).niveau.apprends;
    const {a: t, b} = calculs.ecris.donnees;
    const d = depart(b);
    const fils = ecris.etapes.filter(e => e.fil);
    assert.equal(fils.length, b - d, cle);
    fils.forEach((e, j) => assert.equal(e.reponse, (d + j + 1) * t, cle));
    const fin = ecris.etapes.slice(fils.length).map(e => e.texte);
    assert.deepEqual(fin, [`${b} × ${t} = ${CORE.CASE}`, `${t} × ${b} = ${CORE.CASE}`], cle);
    assert.equal(ecris.dessins.length, ecris.etapes.length + 1, cle);
    assert.ok(!ecris.dessins[0].reperes.includes(b), `${cle} : la case cherchée n'est jamais un repère écrit`);
  });
});

test("les J'écris tirés : la bande à trous, des lignes justes, un dessin par ligne", () => {
  BASES.forEach(cle => {
    for (let g = 1; g <= 40; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, `${cle} : un J'écris (graine ${g})`);
      const {etapes, dessins} = tire.ecris;
      const {a: t, b} = tire.calcul.donnees;
      const fils = etapes.filter(e => e.fil);
      assert.equal(fils.length, b - depart(b), `${cle} ${tire.calcul.texte}`);
      assert.equal(dessins.length, etapes.length + 1);
      assert.equal(etapes[etapes.length - 1].reponse, t * b);
      dessins.forEach(d => assert.equal(d.trous, true));
    }
  });
});

test("Avec le schéma, les cas aidés : depuis le repère d'avant, la case jamais écrite avant la fin", () => {
  let vus = 0;
  BASES.forEach(cle => {
    calculsDe(cle).forEach(c => {
      const {a, b, p, table} = c.donnees;
      const e = CORE.dessinAEtapesDe(c);
      if (p === 0 || a === 1 || b === 1) {
        assert.equal(e, null, `${cle} ${c.texte} : un seul dessin`);
        return;
      }
      vus += 1;
      const k = a === table ? b : a;
      const fils = e.etapes.filter(x => x.fil);
      assert.equal(fils.length, k - depart(k), `${cle} ${c.texte}`);
      assert.ok(fils.length >= 1 && fils.length <= 5, `${cle} ${c.texte} : ${fils.length} lignes`);
      fils.forEach((x, j) => assert.equal(x.reponse, (depart(k) + j + 1) * table, `${cle} ${c.texte}`));
      assert.equal(e.etapes[e.etapes.length - 1].texte, c.texte);
      assert.equal(e.etapes[e.etapes.length - 1].reponse, p);
      assert.equal(e.dessins.length, e.etapes.length + 1);
      // L'aide, c'est le premier dessin : 0, les repères (sauf la case), rien d'autre.
      assert.deepEqual(CORE.aideDe(c), e.dessins[0]);
      const ecrits = nombresDes(AIDES.dessinerImage(e.dessins[0])).filter(n => n % table === 0 && n !== table);
      const attendus = [0, 5, 10].filter(r => r !== k).map(r => r * table);
      attendus.forEach(n => assert.ok(ecrits.includes(n), `${cle} ${c.texte} : le repère ${n}`));
      // La réponse n'est écrite dans aucun dessin d'avant la dernière ligne
      // (ni sur la bande d'une ligne, ni sur celle du téléphone).
      e.dessins.slice(0, e.etapes.length - 1).forEach((d, i) => [d, Object.assign({}, d, {deuxLignes: true})].forEach(v => {
        const svg = AIDES.dessinerImage(v);
        assert.ok(!textes(svg).includes(String(p)), `${cle} ${c.texte} : ${p} écrit au dessin ${i}`);
        assert.ok(!svg.includes(`, ${p}.`), `${cle} ${c.texte} : l'étiquette dit la réponse`);
      }));
    });
  });
  assert.ok(vus > 60, `${vus} calculs à lignes`);
});

test("× 0 : un dessin (la bande de 0) ; × 1 : les points, comme avant ; les autres étoiles des tables ne changent pas", () => {
  BASES.forEach(cle => calculsDe(cle).forEach(c => {
    const {a, b, p} = c.donnees;
    const aide = CORE.aideDe(c);
    if (p === 0) {
      assert.ok(aide && aide.outil === "bande" && aide.trous, `${cle} ${c.texte}`);
      assert.equal(aide.table, b === 0 ? 0 : b);
      assert.ok(AIDES.dessinerImage(aide).includes('data-cherche=""'), `${cle} ${c.texte} : la case à trouver`); // (lot « les derniers ? » : une case vide)
    } else if (a === 1 || b === 1) assert.equal(aide.outil, "points", `${cle} ${c.texte}`);
    else assert.equal(aide.trous, true);
  }));
  // M4-1, M4-2 et les étoiles qui ne sont pas des bases : pas de trous, pas de lignes neuves.
  CORE.carte().ordre.filter(cle => /^M4-/.test(cle) && !BASES.includes(cle)).forEach(cle => {
    calculsDe(cle).forEach(c => {
      const aide = CORE.aideDe(c);
      assert.ok(!aide || !aide.trous, `${cle} ${c.texte}`);
      const e = CORE.dessinAEtapesDe(c);
      assert.ok(!e || !e.etapes.some(x => x.fil), `${cle} ${c.texte}`);
    });
  });
});

test("le dessin : tirets pour les cases vides, la flèche de 5 × à 6 × au téléphone, une étiquette sans la réponse", () => {
  const c = calculsDe("M4-3").find(x => x.texte.startsWith("8 × 2"));
  const e = CORE.dessinAEtapesDe(c);
  const tel = AIDES.dessinerImage(Object.assign({}, e.dessins[0], {deuxLignes: true}));
  assert.ok(textes(tel).filter(t => t === "—").length >= 6);
  assert.ok(tel.includes('data-cherche=""') && textes(tel).filter(t => t === "?").length === 1); // (lot « les derniers ? » : une case ; règle du 23/12 : son « ? »)
  assert.match(tel, /<path d="M[\d.]+ [\d.]+ L/, "la flèche qui descend de 5 × 2 à 6 × 2");
  assert.match(tel, /aria-label="Bande de la table de 2 à remplir : 6 × 2, un nombre à trouver\."/);
  const pc = AIDES.dessinerImage(e.dessins[1]);
  assert.ok(textes(pc).includes("12"));
  assert.ok(!textes(pc).includes("16"));
});

test("la page : une ligne « fil » ne se montre qu'à son tour ; cache, copies du professeur, VERSION", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  // (Lot « une question à la fois », 23/12 : la question en cours, et la
  // dernière trouvée au-dessus.)
  assert.match(page, /if \(deuxLignes && !etape\.finSeule && \(index < premiereVue \|\| index > courante\)\) return;/);
  assert.match(page, /defi_calcul_core\.js\?v=20261230-1/);
  assert.match(page, /defi_calcul_aides\.js\?v=20261230-1/);
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.equal(lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"));
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-ma-classe-lot-a$/m);
});
