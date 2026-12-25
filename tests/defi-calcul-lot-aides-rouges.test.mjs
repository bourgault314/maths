// Lot « cinq aides » (29/11/2026, audit A des aides du 28/11, rangs 1 à 5).
//  - « 0,1 et 1/10 : les produits à connaître » : le nombre cherché
//    (0,01 × □ = 1) — le tableau partait de 0 et disait « × 0 » ; il part
//    de 0,01, arrive à 1, la flèche dit « × ? » (la correction : « × 100 ») ;
//    l'exemple et la correction disent « 0,01, c'est 1 centième ; il faut 100
//    centièmes pour faire 1 » ;
//  - « Dénominateurs multiples : au-delà de 20 » (et « Additionner,
//    soustraire : dénominateurs différents », le même dessin) : deux
//    fractions à réécrire, les deux flèches ; la correction finit par
//    « 1 + 8 + 4 = 13 vingt-quatrièmes » ;
//  - « Fraction : entier et reste », « Fraction : décomposer, recomposer,
//    encadrer » : les grandes fractions (33/5 = 6 + □/5) retrouvent le
//    dessin de l'étoile, en blocs « 5 cinquièmes » ;
//  - « × 11, × 12, × 21, × 31 » : le nombre manquant (11 × 13 = 10 × 13 +
//    □ × 13) a le rectangle de l'étoile, le petit morceau dit « ? » ;
//  - le boulier mesure à l'image suivante (Safari : « ResizeObserver loop »).
// Les oracles sont écrits ici, à part du moteur.
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const espaces = t => String(t).replace(/[  ]/g, " ");
const lire = chemin => readFile(new URL(chemin, import.meta.url), "utf8");
const textes = svg => [...svg.matchAll(/>([^<>]+)<\/text>/g)].map(m => espaces(m[1]).trim());
const nombre = t => Number(espaces(t).replace(/ /g, "").replace(",", "."));
const aria = svg => espaces((svg.match(/aria-label="([^"]*)"/) || [])[1] || "");

// Tous les calculs tirés de l'étoile (entraînement, validation, réserve).
function tirage(cle, graines = 300) {
  const vus = new Map();
  for (let g = 1; g <= graines; g += 1) {
    ["entraine", "valide"].forEach(genre => {
      const s = CORE.genererSerie(cle, {graine: g * 101 + 7, genre, total: 25});
      [...s, ...(s.reserve || [])].forEach(c => vus.set(c.texte, c));
    });
  }
  return [...vus.values()];
}
const ETOILES = ["D10-2", "F9-3", "F10-1", "F5-1", "F5-2", "M8-3"];
const TIRAGES = Object.fromEntries(ETOILES.map(cle => [cle, tirage(cle)]));
const un = (cle, texte) => {
  const c = TIRAGES[cle].find(x => espaces(x.texte) === texte);
  assert.ok(c, `${cle} : ${texte} est tiré`);
  return c;
};
const propre = svg => assert.ok(!/Infinity|NaN|undefined|null/.test(svg), svg.slice(0, 300));

test("cinq aides : chaque calcul des étoiles a son aide et sa correction, dessinées sans trou", () => {
  ETOILES.forEach(cle => {
    assert.ok(TIRAGES[cle].length > 20, `${cle} : des calculs`);
    TIRAGES[cle].forEach(c => {
      const aide = CORE.aideDe(c);
      const image = CORE.imageDe(c);
      assert.ok(aide, `${cle} : ${c.texte} a une aide`);
      assert.ok(image, `${cle} : ${c.texte} a une correction`);
      propre(AIDES.dessinerImage(aide));
      propre(AIDES.dessinerImage(image));
    });
  });
});

test("0,1 et 1/10 : le nombre cherché part du nombre écrit, arrive à 1, « × ? » puis « × 100 »", () => {
  const cherches = TIRAGES["D10-2"].filter(c => /× □ = 1$/.test(espaces(c.texte)));
  assert.deepEqual(cherches.map(c => espaces(c.texte)).sort(), ["0,01 × □ = 1", "0,1 × □ = 1", "10 × □ = 1", "100 × □ = 1"]);
  cherches.forEach(c => {
    const ecrit = nombre(espaces(c.texte).split(" × ")[0]);
    const aide = CORE.aideDe(c);
    assert.equal(aide.depart, ecrit, c.texte);
    assert.equal(aide.arrivee, 1, c.texte);
    assert.ok(Math.abs(aide.p * ecrit - 1) < 1e-9, `${c.texte} : le tableau multiplie par la réponse`);
    assert.ok(Math.abs(aide.p - c.reponse) < 1e-9, c.texte);
    assert.equal(aide.operation, "×");
    const svgAide = AIDES.dessinerImage(aide);
    assert.ok(/>×<\/text><rect data-cherche=""/.test(svgAide) && !textes(svgAide).includes("× ?"), `${c.texte} : la flèche est cachée (une case vide, lot « des cases, plus de ? »)`);
    assert.ok(!textes(svgAide).includes("× 0"), c.texte);
    assert.ok(!aria(svgAide).includes(String(c.reponse).replace(".", ",")) || ecrit === 1, `${c.texte} : le lecteur d'écran ne dit pas la réponse`);
    const svgImage = AIDES.dessinerImage(CORE.imageDe(c));
    assert.ok(textes(svgImage).includes(`× ${espaces(CORE.formaterNombre(c.reponse))}`), `${c.texte} : la correction écrit × ${c.reponse}`);
  });
  const centieme = un("D10-2", "0,01 × □ = 1");
  // Le centième glisse de deux colonnes vers la gauche, jusqu'aux unités.
  assert.match(aria(AIDES.dessinerImage(CORE.imageDe(centieme))), /En haut, 0,01\. Multiplié par 100\. En bas, 1\./);
  assert.match(espaces(CORE.methodeExemple(centieme, "D10-2")), /0,01, c’est 1 centième ; il faut 100 centièmes pour faire 1\. Donc 0,01 × 100 = 1\./);
  // La correction d'une colonne de trop ou de moins le dit aussi.
  [10, 1000, 1].forEach(r => {
    const d = CORE.diagnostiquer(centieme, r);
    assert.ok(d, `0,01 × □ = 1, répondu ${r}`);
    assert.match(espaces(d.texte), /il faut 100 centièmes pour faire 1/);
    assert.equal(d.image.p, 100);
  });
  assert.equal(CORE.diagnostiquer(centieme, 7), null);
  // Les autres faits sont inchangés : 10 × 0,1 = □, « Par cœur ».
  const fait = un("D10-2", "10 × 0,1 = □");
  assert.equal(CORE.aideDe(fait).inconnue, true);
  assert.match(CORE.methodeExemple(fait, "D10-2") || "Par cœur", /Par cœur/);
  assert.equal(CORE.diagnostiquer(fait, 10), null);
});

test("au-delà de 20 : deux fractions à réécrire, deux flèches ; la correction finit par la somme", () => {
  ["F9-3", "F10-1"].forEach(cle => {
    let vus = 0;
    TIRAGES[cle].forEach(c => {
      const aide = CORE.aideDe(c);
      if (aide.outil !== "fois-fraction" && aide.outil !== "fois-fractions") return;
      const [gauche, droite] = espaces(c.texte).split(" = ");
      const D = Number(droite.split("/")[1]);
      const fractions = [...gauche.matchAll(/(\d+)\/(\d+)/g)].map(m => [Number(m[1]), Number(m[2])]);
      const aReecrire = fractions.filter(([, d]) => d !== D);
      const liste = aide.outil === "fois-fractions" ? aide.liste : [aide];
      assert.equal(liste.length, aReecrire.length, `${cle} : ${c.texte}`);
      liste.forEach((x, i) => {
        assert.deepEqual(x.gauche, aReecrire[i]);
        assert.equal(x.droite[1], D);
        assert.equal(x.droite[0], aReecrire[i][0] * D / aReecrire[i][1]);
        assert.equal(x.montre, false, "l'aide cache les numérateurs");
      });
      if (aide.outil === "fois-fractions") {
        vus += 1;
        const image = CORE.imageDe(c);
        assert.equal(image.outil, "fois-fractions");
        image.liste.forEach(x => assert.equal(x.montre, true));
        // Le calcul réécrit avec les mêmes parts : dans l'aide, les parts
        // converties et le total sont « ? » ; la correction les écrit, le
        // total est la réponse.
        const signes = [1, ...[...gauche.matchAll(/ ([+−]) /g)].map(m => (m[1] === "−" ? -1 : 1))];
        assert.deepEqual(image.somme.termes.map(t => t.n), fractions.map(([n, d]) => n * D / d), c.texte);
        assert.equal(image.somme.termes.reduce((s, t, i) => s + signes[i] * t.n, 0), c.reponse, c.texte);
        assert.ok(image.somme.termes.every(t => t.vu) && image.somme.totalVu && image.somme.total === c.reponse, c.texte);
        assert.deepEqual(aide.somme.termes.map(t => t.vu), fractions.map(([, d]) => d === D), `${c.texte} : l'aide cache les parts converties`);
        assert.equal(aide.somme.totalVu, false);
        // Les étapes : chaque conversion, puis le calcul ; le dessin ne change
        // pas de taille d'une étape à l'autre.
        const e = CORE.dessinAEtapesDe(c);
        assert.deepEqual(e.etapes.map(x => [espaces(x.texte), x.reponse]),
          [...aReecrire.map(([n, d]) => [`${n}/${d} = □/${D}`, n * D / d]), [espaces(c.texte), c.reponse]], c.texte);
        assert.equal(e.dessins.length, e.etapes.length + 1);
        assert.equal(e.premier.length, e.etapes.length);
        const tailles = [...e.dessins, ...e.premier, e.revele].map(x => /viewBox="([^"]+)"/.exec(AIDES.dessinerImage(x))[1]);
        assert.equal(new Set(tailles).size, 1, `${c.texte} : même taille à chaque étape`);
        e.dessins.forEach((x, k) => assert.equal(x.liste.filter(y => y.montre).length, Math.min(k, aReecrire.length), `${c.texte} : ${k} conversion(s) écrite(s)`));
      }
    });
    assert.ok(vus > 20, `${cle} : des calculs à deux fractions réécrites (${vus})`);
  });
  const c = un("F9-3", "1/24 + 1/3 + 1/6 = □/24");
  const svg = AIDES.dessinerImage(CORE.imageDe(c));
  assert.match(aria(svg), /1 tiers égale 8 vingt-quatrièmes.*1 sixième égale 4 vingt-quatrièmes.*1 vingt-quatrième plus 8 vingt-quatrièmes plus 4 vingt-quatrièmes égale 13 vingt-quatrièmes\./);
  assert.ok(!/>[^<]*\/[^<]*<\/text>/.test(svg), "aucune barre oblique : les fractions s'écrivent à la française");
  const svgAide = AIDES.dessinerImage(CORE.aideDe(c));
  assert.ok(!textes(svgAide).includes("8") && !textes(svgAide).includes("4") && !textes(svgAide).includes("13"), "l'aide ne dit ni 8, ni 4, ni 13");
  assert.ok(textes(svgAide).includes("× 8") && textes(svgAide).includes("× 4"));
  assert.match(aria(svgAide), /1 vingt-quatrième plus combien de vingt-quatrièmes plus combien de vingt-quatrièmes égale combien de vingt-quatrièmes\./);
  // Une seule fraction à réécrire : deux étapes, elle puis le calcul (lot
  // « aides concrètes » du 23/12, oui de Gwenaël pour F9-3 et F10-1).
  const une = TIRAGES["F9-3"].find(x => CORE.aideDe(x).outil === "fois-fraction");
  const deux = CORE.dessinAEtapesDe(une);
  assert.equal(deux.etapes.length, 2);
  assert.equal(espaces(deux.etapes[1].texte), espaces(une.texte));
});

test("entier et reste : les grandes fractions ont le dessin de l'étoile, en blocs pleins", () => {
  const grandes = [...TIRAGES["F5-1"], ...TIRAGES["F5-2"]].filter(c => !c.lu.entre && c.forme !== "recomposer" && Math.ceil(c.lu.cotes[0][0].n / c.lu.cotes[0][0].d) * c.lu.cotes[0][0].d > 30);
  assert.ok(grandes.length >= 30, `des grandes fractions (${grandes.length})`);
  grandes.forEach(c => {
    const [{n, d}] = c.lu.cotes[0];
    const entier = Math.floor(n / d);
    const aide = CORE.aideDe(c);
    assert.equal(aide.outil, "barre-droite", c.texte);
    assert.equal(aide.blocs, true, `${c.texte} : en blocs`);
    assert.equal(aide.entiers, entier, `${c.texte} : ${entier} unités pleines`);
    assert.equal(aide.a, entier + 1);
    // Ce qu'il reste à dessiner en parts : une seule unité.
    assert.ok((aide.a - aide.entiers) * d <= 12, c.texte);
  });
  // (Lot « décomposition en deux cases », 02/12 : « 33/5 = □ + □/5 », dans
  // « décomposer, recomposer, encadrer » — les blocs pleins se comptent, le
  // reste est l'accolade.)
  const reste = un("F5-2", "33/5 = □ + □/5");
  assert.deepEqual([CORE.aideDe(reste).bas.texte, CORE.imageDe(reste).bas.texte], ["?/5", "3/5"]);
  const svg = AIDES.dessinerImage(CORE.aideDe(reste));
  assert.match(aria(svg), /blocs pleins : 5 cinquièmes chacune/);
  // En passant par le multiple (choix de Gwenaël du 29/11 et du 01/12) :
  // « Dans la table de 7, juste avant 51 : □ », puis « 49/7 = □ », puis la
  // ligne du calcul, l'entier déjà écrit. Le crochet du multiple s'écrit en
  // vert à la 2e étape, sa place gardée dès la 1re (la barre ne bouge pas).
  grandes.forEach(c => {
    const [{n, d}] = c.lu.cotes[0];
    const m = Math.floor(n / d) * d;
    const e = CORE.dessinAEtapesDe(c);
    assert.ok(e, c.texte);
    assert.equal(e.etapes.length, 3, c.texte);
    assert.equal(espaces(e.etapes[0].texte), `Dans la table de ${d}, juste avant ${n} : □`, c.texte);
    assert.equal(e.etapes[0].reponse, m);
    assert.equal(espaces(e.etapes[1].texte), `${m}/${d} = □`, c.texte);
    assert.equal(espaces(e.etapes[2].texte), espaces(c.texte));
    const crochet = x => (x.haut || []).find(h => h.de === 0 && h.a === m && h.texte === `${m}/${d}`);
    assert.ok(crochet(e.dessins[0]).masque, `${c.texte} : le crochet caché au départ`);
    assert.ok(crochet(e.dessins[1]).trouve && !crochet(e.dessins[1]).masque, `${c.texte} : en vert à la 2e étape`);
    assert.ok(!crochet(e.premier).trouve && !crochet(e.revele).trouve);
    assert.ok(crochet(CORE.imageDe(c)) && !crochet(CORE.imageDe(c)).masque, `${c.texte} : la correction garde le crochet`);
    const tailles = [...e.dessins, e.premier, e.revele].map(x => /viewBox="([^"]+)"/.exec(AIDES.dessinerImage(x))[1]);
    assert.equal(new Set(tailles).size, 1, `${c.texte} : même taille à chaque étape`);
  });
  // (Lot « décomposition » : les petites fractions aussi passent par les
  // étapes — J'apprends garde une case à la fois.)
  assert.equal(CORE.dessinAEtapesDe(un("F5-1", "17/5 = □ + □/5")).etapes.length, 3);
});

test("× 11, × 12, × 21, × 31 : la case sur un produit — le rectangle masqué, qui n'écrit pas la réponse (lot V2b)", () => {
  // (Lot V2b, point 5 : « 21 × 25 = □ + 25 » — la case est sur un produit
  // partiel ; l'aide est le rectangle aux morceaux masqués, comme pour les
  // produits.)
  const trous = TIRAGES["M8-3"].filter(c => c.forme === "trou");
  assert.ok(trous.length > 100);
  trous.forEach(c => {
    const aide = CORE.aideDe(c);
    assert.equal(aide.outil, "rectangle");
    assert.equal(aide.masque, true);
    const t = textes(AIDES.dessinerImage(aide));
    assert.ok(!t.includes(String(c.reponse)) && !t.includes(CORE.formaterNombre(c.reponse)), `${c.texte} : l'aide n'écrit pas ${c.reponse}`);
    assert.match(c.texte, /^\d+ × \d+ = (□ \+ \d+|\d+ \+ □)$/);
  });
  // Les produits gardent leur aide d'avant.
  const produit = TIRAGES["M8-3"].find(c => c.forme === "produit");
  assert.equal(CORE.aideDe(produit).trou, undefined);
});

test("le boulier mesure à l'image suivante ; la copie du noyau pour la page prof, octet pour octet", async () => {
  const source = await lire("../outils/calcul_mental/defi_calcul_aides.js");
  assert.match(source, /boulier\.observer = new ResizeObserver\(\(\) => \{\s*if \(boulier\.image\) return;\s*boulier\.image = requestAnimationFrame/);
  assert.match(source, /if \(boulier\.image\) cancelAnimationFrame\(boulier\.image\);/);
  assert.ok(await lire("../_serveur/public/prof/defi_calcul_core.js") === await lire("../outils/calcul_mental/defi_calcul_core.js"), "la copie pour la page prof, octet pour octet");
  // La page : plusieurs cases avant le résultat (une étape donnée a son
  // dessin), les cases sautées sans vert ; les fichiers changés, leur adresse.
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /Array\.isArray\(premier\) \? premier\[question\.etape\] : premier/);
  assert.match(page, /corrigees: question\.donnees \|\| \(question\.premierDonne \? \[0\] : \[\]\)/);
  assert.match(page, /"fois-fractions": "fleches"/);
  assert.match(page, /defi_calcul_core\.js\?v=20261224-11/);
  assert.match(page, /defi_calcul_aides\.js\?v=20261224-11/);
});
