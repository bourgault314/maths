// Lot « ⇄ Autre façon » (18/12/2026 ; planches N2b, N5 et N6, choix de
// Gwenaël : la pastille dans le coin du dessin ; toutes les façons, 3 au
// plus). Sur 20 étoiles, un calcul « Avec le dessin » peut se voir d'une
// autre façon — seulement quand l'autre façon dessine CE calcul.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const outil = image => {
  let x = image;
  while (x && (x.outil === "avec-lignes" || x.outil === "etapes") && x.image) x = x.image;
  return x && x.outil;
};
const ETOILES = ["A1-3", "A5-1", "A5-5", "M1-5", "M4-3", "M4-4", "M4-5", "M4-6", "D1-1", "D1-2", "D6-1", "F1-2", "F6-2", "F9-2", "F9-3", "F10-1", "R1-1", "R2-1", "R3-1", "R6-1"];
const calculsDe = cle => {
  const tous = [];
  for (let graine = 1; graine <= 4; graine += 1) {
    const serie = CORE.genererSerie(cle, {graine, genre: "entraine", total: 25});
    tous.push(...serie, ...(serie.reserve || []));
  }
  return tous;
};

// (Les pièces et les barres de D11-1, ajoutées le 23/12 avec l'accord de
// Gwenaël, ne sont pas le tableau qu'il a fait enlever.)
const autresQueConcretes = c => CORE.autresFaconsDe(c).filter(f => f.sorte !== "concret" && !JSON.stringify(f).includes('"pieces"'));

test("les 20 étoiles ont des calculs avec une autre façon, jamais le même dessin, 2 façons au plus", () => {
  for (const cle of ETOILES) {
    const calculs = calculsDe(cle);
    const avec = calculs.filter(c => CORE.autresFaconsDe(c).length);
    assert.ok(avec.length > 0, `${cle} : au moins un calcul`);
    for (const c of avec) {
      const autres = CORE.autresFaconsDe(c);
      assert.ok(autres.length <= 2, `${cle} ${c.texte} : 3 façons au plus`);
      const outils = [outil(CORE.aideDe(c)), ...autres.map(a => a.outil)];
      assert.equal(new Set(outils).size, outils.length, `${cle} ${c.texte} : ${outils.join(", ")}`);
      for (const a of autres) assert.ok(AIDES.dessinerImage(a).startsWith("<svg"), `${cle} ${c.texte} : ${a.outil} se dessine`);
    }
  }
});

test("pas d'autre façon ailleurs, ni pour le tableau d'un seul saut (la droite ne montrerait que la question)", () => {
  for (const cle of ["A2-4", "A8-2", "A10-3", "A11-3", "A11-4", "A6-3", "D15-1"]) {
    assert.equal(calculsDe(cle).filter(c => autresQueConcretes(c).length).length, 0, cle);
  }
});

test("les points d'un produit ne donnent pas la réponse ; la droite des relatifs ne l'écrit pas", () => {
  const m4 = calculsDe("M4-4").find(c => c.texte === "5 × 3 = □") || calculsDe("M4-4").find(c => CORE.autresFaconsDe(c).length);
  const [points] = CORE.autresFaconsDe(m4);
  assert.equal(points.outil, "points");
  const svg = AIDES.dessinerImage(points);
  assert.match(svg, /\? points en tout/);
  assert.doesNotMatch(svg, new RegExp(`>${m4.reponse} points en tout<`));
  const r3 = calculsDe("R3-1").find(c => CORE.autresFaconsDe(c).length);
  const [droite] = CORE.autresFaconsDe(r3);
  assert.equal(droite.outil, "droite-relatifs");
  assert.equal(droite.masque, true);
});

test("la page : plus de pastille ; un dessin raté donne l'autre aide ; « Aide suivante » ; « Je ne sais pas » à gauche", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  // (Gwenaël, 18/12 : la pastille « ⇄ Autre façon » sur le dessin, refusée.)
  assert.doesNotMatch(page, /Autre façon \$\{/);
  assert.doesNotMatch(page, /function changerFacon/);
  // Après un dessin raté (ou « Aide suivante »), un autre calcul du cas avec l'autre aide, une fois.
  assert.match(page, /function dessinAutrement\(serie, question\)/);
  assert.match(page, /suivante = dessinAutrement\(serie, question\) \|\| questionDeCas/);
  // Le bouton dit « Aide suivante » seulement quand une autre aide existe ; il passe l'étape seule.
  assert.match(page, /function aideSuivanteDe\(serie, question\)/);
  assert.match(page, /question\.aideSuivante \? "Aide suivante" : "Je ne sais pas"/);
  assert.match(page, /!question\.aideSuivante && donnerEtapeQuestion\(question\)/);
  // La correction dans le dessin montré.
  // (Relecture Codex : l'autre aide montrée passe avant le dessin du diagnostic.)
  assert.match(page, /const faconRevelee = question\.faconMontree \? CORE\.imageDeFacon\(question\.calcul, question\.faconMontree\) : null;/);
  assert.match(page, /const image = aChoisir && !CORE\.problemeLu\(question\.calcul\.texte\) \? null : faconRevelee \|\| \(cause \?/);
  // (Relecture Codex : on compare au dessin vraiment montré, et seulement
  // pour les calculs qui ont une autre façon ; pas 3 × 5 juste après 5 × 3.)
  assert.match(page, /function outilRendu\(calcul\)/);
  assert.match(page, /return facons\.length > 0 && \(outilRendu\(x\) !== outil/);
  assert.match(page, /String\(x\.reponse\) !== String\(question\.calcul\.reponse\)/);
  const css = lire("../outils/calcul_mental/defi_calcul.css");
  assert.doesNotMatch(css, /\.dc-autre-facon \{/);
  // (Planche N11b : « Je ne sais pas » à gauche, Valider à droite.)
  assert.match(css, /\.actions \{[^}]*grid-template-columns: 1fr 2fr;/);
  assert.match(css, /\.actions \.lien-ne-sais-pas \{ order: -1;/);
});

// (Relecture Codex de la PR 1549, 18/12.)
const rendu = c => {
  const e = CORE.dessinAEtapesDe(c);
  return CORE.outilDe(e && e.dessins ? e.dessins[0] : CORE.aideDe(c));
};
test("l'autre aide n'est jamais le dessin déjà montré (dessin à étapes compris) ; rien pour D11-1 et D12-1", () => {
  for (const cle of ETOILES) {
    for (const c of calculsDe(cle).filter(x => CORE.autresFaconsDe(x).length)) {
      assert.ok(CORE.autresFaconsDe(c).some(f => CORE.outilDe(f) !== rendu(c)), `${cle} ${c.texte}`);
    }
  }
  for (const cle of ["D11-1", "D12-1"]) assert.equal(calculsDe(cle).filter(c => autresQueConcretes(c).length).length, 0, cle);
});

test("la correction dans le tableau de D1 écrit la réponse, plus de « ? »", () => {
  const texte = svg => svg.replace(/<title>[\s\S]*?<\/title>/g, "").replace(/aria-label="[^"]*"/g, "").replace(/<[^>]*>/g, " ");
  let vus = 0;
  for (const cle of ["D1-1", "D1-2"]) {
    for (const c of calculsDe(cle).filter(x => CORE.autresFaconsDe(x).length)) {
      const [facon] = CORE.autresFaconsDe(c);
      assert.doesNotMatch(texte(AIDES.dessinerImage(CORE.imageDeFacon(c, facon))), /\?/, `${cle} ${c.texte}`);
      vus += 1;
    }
  }
  assert.ok(vus > 20);
});
