// 24/12/2026, choix de Gwenaël : la même tuile 𝑥 partout, celle de son site
// (3,2 fois la tuile 1), et les tuiles dans « Développer deux parenthèses ».
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const ANIMATIONS = require("../outils/calcul_mental/defi_calcul_animations.js");
const TYPES = require("../outils/calcul_mental/defi_calcul_types.js");
const calculsDe = cle => [...new Map([1, 2, 3, 4, 5, 6, 7, 8].flatMap(graine => CORE.casDApprendre(cle, {graine})).flatMap(cas => cas.calculs).map(c => [c.texte, c])).values()];
const tuilesDe = calcul => [CORE.imageDe(calcul), ...CORE.autresFaconsDe(calcul)].find(i => i && i.outil === "litteral" && ["tuiles", "rectangle", "aire", "produit"].includes(i.sorte));
// (Un calcul sur quatre est en 𝑎, 𝑦 ou 𝑛, de la 4e à la seconde : lu en 𝑥.)
const enX = texte => texte.replace(/[𝑎𝑦𝑛]/gu, "𝑥");
const pieces = svg => [...svg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" fill="([^"]+)"[^>]*\/><text[^>]*>([^<]*)<\/text>/g)]
  .map(([, x, y, w, h, fond, dit]) => ({x: +x, y: +y, w: +w, h: +h, fond, dit: enX(dit)}));

test("la tuile 𝑥 fait 3,2 fois la tuile 1, et 𝑥² est un carré de côté 𝑥, dans les sept étoiles", () => {
  for (const cle of ["L2-1", "L2-6", "L2-2", "L2-3", "L2-5", "L2-4", "L2-7"]) {
    let vues = 0;
    for (const calcul of calculsDe(cle)) {
      const image = tuilesDe(calcul);
      if (!image) continue;
      const svg = AIDES.dessinerImage(Object.assign({}, image, {masque: false}));
      let cote = 0;
      for (const t of pieces(svg)) {
        const [court, long] = [Math.min(t.w, t.h), Math.max(t.w, t.h)];
        if (/^−?𝑥$/u.test(t.dit)) { assert.ok(Math.abs(long / court - 3.2) < 1e-6, `${calcul.texte} : ${long} sur ${court}`); cote = long; vues += 1; }
        if (/^−?1$/.test(t.dit)) assert.ok(Math.abs(long - court) < 1e-6, calcul.texte);
        if (t.dit === "𝑥²") assert.ok(Math.abs(t.w - t.h) < 1e-6 && Math.abs(t.w - cote) < 1e-6, calcul.texte);
      }
    }
    assert.ok(vues > 20, `${cle} : ${vues}`);
  }
});

test("les étoiles de 4e « 𝑥 + 𝑥 ou 𝑥 × 𝑥 », « Réduire avec 𝑥² », « Factoriser avec 𝑥 » : la même forme, à chaque étape de « On te montre »", () => {
  for (const cle of ["L5-1", "L5-2", "L5-3"]) {
    let vues = 0;
    for (const calcul of calculsDe(cle)) {
      const image = [CORE.imageDe(calcul), ...CORE.autresFaconsDe(calcul)].find(i => i && (i.blocs || []).some(b => b.tuiles || b.aire));
      if (!image) continue;
      const dessins = [Object.assign({}, image, {masque: false}), ...(ANIMATIONS.etapesDe(image) || []).map(e => e.image)];
      for (const dessin of dessins) {
        const svg = AIDES.dessinerImage(dessin);
        const tuiles = pieces(svg).filter(t => /^−?(?:1|𝑥²?)$/u.test(t.dit));
        const cotes = new Set();
        for (const t of tuiles) {
          const [court, long] = [Math.min(t.w, t.h), Math.max(t.w, t.h)];
          if (/𝑥$/u.test(t.dit)) { assert.ok(Math.abs(long / court - 3.2) < 1e-6, `${calcul.texte} : ${long} sur ${court}`); vues += 1; }
          else assert.ok(Math.abs(long - court) < 1e-6, calcul.texte);
          if (!t.dit.endsWith("1")) cotes.add(long.toFixed(3));
        }
        assert.ok(cotes.size <= 1, `${calcul.texte} : une seule taille par dessin (${[...cotes]})`);
        assert.ok(+/viewBox="\S+ \S+ (\S+)/.exec(svg)[1] <= 500, `${calcul.texte} : lisible au téléphone`);
      }
    }
    assert.ok(vues > 20, `${cle} : ${vues}`);
  }
});

test("développer deux parenthèses : les tuiles du dedans comptent la réponse", () => {
  const avec = calculsDe("L2-7").map(c => [c, CORE.autresFaconsDe(c)[0]]).filter(([, f]) => f);
  assert.ok(avec.length >= 12, String(avec.length));
  for (const [calcul, facon] of avec) {
    assert.equal(TYPES.nomDeLAide("L2-7", "litteral", {image: facon}), "Tuiles");
    const svg = AIDES.dessinerImage(facon);
    const dedans = [...svg.matchAll(/data-piece="c[^"]*"[^>]*>(.*?)<\/g>/g)].map(m => pieces(m[1])[0]);
    const compte = nom => dedans.filter(t => t.dit === nom).length - dedans.filter(t => t.dit === `−${nom}`).length;
    assert.deepEqual([compte("𝑥²"), compte("𝑥"), compte("1")], [...calcul.reponse], calcul.texte);
    // Le « − » est rouge, le reste ne l'est pas.
    dedans.forEach(t => assert.equal(t.dit.startsWith("−"), t.fond === "#e8483e", calcul.texte));
  }
});

test("« On te montre » : les bords, 𝑥², les 𝑥, les nombres ; chaque case s'écrit quand le dessin la montre", () => {
  for (const calcul of calculsDe("L2-7")) {
    const [facon] = CORE.autresFaconsDe(calcul);
    if (!facon) continue;
    const etapes = ANIMATIONS.etapesDe(CORE.imageDeFacon(calcul, facon));
    assert.deepEqual(etapes.map(e => e.vus), [0, 1, 2, 3]);
    const dedans = etapes.map(e => (AIDES.dessinerImage(e.image).match(/data-piece="c/g) || []).length);
    assert.ok(dedans[0] === 0 && dedans.every((n, i) => !i || n > dedans[i - 1]), calcul.texte);
    const [, b, c] = calcul.reponse;
    const x = Math.abs(b) === 1 ? `${b < 0 ? "−" : ""}𝑥` : `${b < 0 ? "−" : ""}${Math.abs(b)}𝑥`;
    assert.ok(enX(etapes[2].phrase).endsWith(`= ${x}.`), `${calcul.texte} : ${etapes[2].phrase}`);
    assert.ok(etapes[3].phrase.endsWith(`= ${c < 0 ? "−" : ""}${Math.abs(c)}.`), `${calcul.texte} : ${etapes[3].phrase}`);
  }
});

test("réduire : l'élève range et annule les tuiles lui-même, quand il y en a peu", () => {
  const attendu = {"L2-1": [0, 0], "L2-6": [0, 0]};
  for (const cle of Object.keys(attendu)) {
    for (const calcul of calculsDe(cle)) {
      const facon = CORE.autresFaconsDe(calcul)[0];
      if (!facon || facon.sorte !== "tuiles") continue;
      const suite = CORE.etapesDeFacon(calcul, facon);
      const geste = suite && suite.etapes[0].geste;
      const compte = (termes, x, neg) => termes.filter(t => t.x === x && Boolean(t.neg) === neg).reduce((n, t) => n + t.nombre, 0);
      const [xs, uns] = [true, false].map(x => [false, true].map(neg => compte(facon.termes, x, neg)));
      const petit = Math.max(...xs, ...uns) <= 9 && Math.min(...xs) + Math.min(...uns) <= 4;
      assert.equal(Boolean(geste), petit, calcul.texte);
      attendu[cle][geste ? 0 : 1] += 1;
      if (!geste) continue;
      // Rien n'est donné : le geste ne se répond pas, les questions restent.
      assert.equal(suite.etapes[0].reponse, null);
      assert.equal(suite.gestes && suite.enBas, true);
      const attendus = calcul.attendus || [calcul.reponse];
      assert.equal(suite.etapes.length, 1 + attendus.length, calcul.texte);
      // Ce qui reste sur le dessin est la réponse, sans une tuile de trop.
      const reste = geste.reste.termes;
      const signe = x => compte(reste, x, false) - compte(reste, x, true);
      assert.equal(signe(true), xs[0] - xs[1], calcul.texte);
      assert.equal(signe(false), uns[0] - uns[1], calcul.texte);
      assert.equal(reste.length, [xs, uns].filter(([a, b]) => a !== b).length, calcul.texte);
      assert.equal(Math.abs(signe(true)), Math.abs(attendus[0]), calcul.texte);
      if (attendus.length > 1) assert.equal(Math.abs(signe(false)), Math.abs(attendus[1]), calcul.texte);
    }
    assert.ok(attendu[cle][0] > 20, `${cle} : ${attendu[cle]}`);
  }
});
