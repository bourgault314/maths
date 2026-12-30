// Lot E « les pourcentages en une barre » de Défi calcul (14/12/2026 ;
// planches 9 et 21 de la relecture de l'audit GPT, validées par Gwenaël le
// 14/12). « Composer un pourcentage », « Le pourcentage cherché »,
// « Augmenter », « Diminuer » : UNE barre, comme l'exerciseur de
// pourcentages de Gwenaël — le total au-dessus, 10 cases de 10 % (une
// demi-case pour 5 %), une accolade sous les cases comptées. « Avec le
// dessin » : une question à la fois, en bas :
//  - « 10 % de 30 = 30 ÷ 10 = □ » (le « ÷ 10 » est dit) : toutes les cases
//    s'écrivent ;
//  - « 5 % de 30 = 3 ÷ 2 = □ » quand une demi-case compte ;
//  - augmenter, diminuer : « 30 % de 20 = □ » (l'accolade sous la part),
//    puis « 20 + 6 = □ » (l'accolade sous tout) ;
//  - le pourcentage cherché : on compte de case en case sous la barre,
//    « 18, c'est 3 cases », puis « 18 = □ % de 60 ».
// Règles : jamais plusieurs « ? » de valeurs différentes dans le dessin
// (un seul, qui recopie ce qui est tapé) ; jamais un nombre pas encore
// trouvé ; la touche « , » quand une question a une réponse à virgule.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[  ]/g, " ");
const ETOILES = ["P3-1", "P3-2", "P4-2", "P4-3"];
const fiche = id => CORE.MODULES.find(m => m.id === id);
function tous(cle, n = 30) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  niveau.imposes.forEach(c => vus.set(c.texte, c));
  return [...vus.values()].filter(c => !parUn(c) && !parCent(c));
}
// (Lot « les cas du brevet » : « 12 % de 50 » passe par 1 %, avec la barre des
// 100 cases ; ses étapes et son dessin ont leur test, tout en bas.)
const parUn = c => Boolean(c.b2 && c.b2.image && c.b2.image.avecUn);
// (« 130 = □ % de 250 » : pas de barre, les flèches jusqu'à 100 ; test tout en bas aussi.)
const parCent = c => c.forme === "ch-cent";
const textes = svg => (svg.match(/>([^<]*)</g) || []).map(t => espaces(t.slice(1, -1)).trim()).filter(Boolean);
const points = svg => textes(svg).filter(t => t === "?").length;
const miroirs = svg => (svg.match(/class="dc-miroir" data-case="0"/g) || []).length;
const nombre = v => espaces(CORE.formaterNombre(v));

test("« Avec le schéma » : une question à la fois ; d'abord « 10 % de N = N ÷ 10 = □ » ; la fin, le calcul ou « N ± la part »", () => {
  ETOILES.forEach(cle => tous(cle).forEach(c => {
    const r = CORE.dessinAEtapesDe(c);
    const t = espaces(c.texte);
    assert.ok(r && r.uneALaFois, `${cle} ${t} : une question à la fois`);
    const {N, t: taux} = c.b2.image;
    assert.equal(espaces(r.etapes[0].texte), `10 % de ${nombre(N)} = ${nombre(N)} ÷ 10 = □`, t);
    assert.ok(CORE.estJuste(r.etapes[0], N / 10, nombre(N / 10).replace(".", ",")), `${t} : 10 %`);
    const fin = r.etapes[r.etapes.length - 1];
    if (cle.startsWith("P4")) {
      const {p} = c.b2.image;
      assert.equal(espaces(fin.texte), `${nombre(N)} ${cle === "P4-2" ? "+" : "−"} ${nombre(p)} = □`, t);
      assert.ok(Math.abs(fin.reponse - (cle === "P4-2" ? N + p : N - p)) < 1e-9, t);
      assert.ok(Math.abs(p - N * taux / 100) < 1e-9, t);
    } else assert.equal(fin.texte, c.texte);
    assert.equal(fin.reponse, c.reponse);
    // (La moitié, quand une demi-case compte et qu'elle n'est pas la réponse.)
    const moitie = r.etapes.find(e => /^5 % de /.test(espaces(e.texte)) && / ÷ 2 = □$/.test(espaces(e.texte)));
    const attendue = taux % 10 === 5 && cle !== "P3-2" && !(cle === "P3-1" && taux === 5);
    assert.equal(Boolean(moitie), attendue, `${t} : la moitié`);
    if (moitie) assert.ok(Math.abs(moitie.reponse - N / 20) < 1e-9, t);
    // (La part : augmenter, diminuer, sauf 10 % et 5 %, déjà trouvée.)
    const part = r.etapes.slice(0, -1).find(e => espaces(e.texte) === `${taux} % de ${nombre(N)} = □`);
    assert.equal(Boolean(part), cle.startsWith("P4") && taux !== 10 && taux !== 5, `${t} : la part`);
    assert.equal(r.dessins.length, r.etapes.length + 1);
  }));
});

test("le dessin : une seule barre ; un seul « ? », qui recopie la case tapée ; à la fin et à la correction, plus aucun", () => {
  ETOILES.forEach(cle => tous(cle).forEach(c => {
    const r = CORE.dessinAEtapesDe(c);
    const t = espaces(c.texte);
    r.dessins.forEach((d, k) => {
      const svg = AIDES.dessinerImage(d);
      assert.match(svg, /class="dc-gabarit dc-gabarit-une"/, t);
      assert.match(svg, /Chaque case : 10 %/, t);
      if (k < r.etapes.length) {
        assert.equal(points(svg), 1, `${t}, question ${k + 1} : un seul « ? » (${textes(svg).join(" | ")})`);
        assert.equal(miroirs(svg), 1, `${t}, question ${k + 1} : il recopie la case`);
      } else {
        assert.equal(points(svg), 0, `${t} : fini`);
        assert.equal(miroirs(svg), 0);
      }
    });
    [r.revele, fiche(c.module).image(c)].forEach(d => {
      const svg = AIDES.dessinerImage(d);
      assert.equal(points(svg), 0, `${t} : la correction écrit tout`);
      assert.equal(miroirs(svg), 0);
      assert.ok(textes(svg).some(x => x === nombre(c.reponse)), `${t} : la réponse dans la correction`);
    });
    // (L'aide du début, c'est le premier dessin.)
    assert.equal(AIDES.dessinerImage(fiche(c.module).aide(c)).replace(/dc-gabarit-\d+/g, ""), AIDES.dessinerImage(r.dessins[0]).replace(/dc-gabarit-\d+/g, ""));
  }));
});

test("jamais un nombre pas encore trouvé dans la barre ; le pourcentage cherché ne montre ni les cases prises ni la demi-case avant 10 %", () => {
  ETOILES.forEach(cle => tous(cle).forEach(c => {
    const r = CORE.dessinAEtapesDe(c);
    const t = espaces(c.texte);
    const donnes = new Set((t.match(/\d+(?: \d{3})*(?:,\d+)?/g) || []).concat(["10", "100"]));
    r.dessins.forEach((d, k) => {
      if (k >= r.etapes.length) return;
      const vus = textes(AIDES.dessinerImage(d));
      r.etapes.slice(k).forEach(e => {
        const v = nombre(e.reponse);
        if (donnes.has(v) || r.etapes.slice(0, k).some(x => nombre(x.reponse) === v)) return;
        // (Le pourcentage cherché : on compte de case en case — « 30, 60, 90 »
        // pour « 90 = □ % de 300 » écrit 30, qui n'est pas « 30 % ».)
        if (cle === "P3-2" && k === r.etapes.length - 1) return;
        assert.ok(!vus.includes(v), `${t}, question ${k + 1} : ${v} écrit avant d'être trouvé (${vus.join(" | ")})`);
      });
    });
    if (cle === "P3-2") {
      const debut = AIDES.dessinerImage(r.dessins[0]);
      assert.doesNotMatch(debut, /fill="#fbe3c8"/, `${t} : aucune case prise avant 10 %`);
      assert.doesNotMatch(debut, /stroke-dasharray="3 3"/, `${t} : pas de demi-case avant 10 %`);
      assert.doesNotMatch(debut, /c’est/, t);
      const suite = espaces(AIDES.dessinerImage(r.dessins[1]));
      assert.match(suite, new RegExp(`>${nombre(c.b2.image.r)}, c’est `), `${t} : « ${nombre(c.b2.image.r)}, c'est … cases »`);
      // (« 3 = □ % de 60 » : « c'est 5 % » serait la réponse.)
      if (c.reponse === 5) assert.doesNotMatch(suite, /c’est 5 %/, t);
    }
  }));
});

test("la touche « , » quand une question a une réponse à virgule ; jamais une demi-case à taper sans elle", () => {
  let decimales = 0;
  ETOILES.forEach(cle => tous(cle).forEach(c => {
    CORE.dessinAEtapesDe(c).etapes.forEach(e => {
      if (Number.isInteger(e.reponse)) return;
      decimales += 1;
      assert.equal(CORE.virguleDuTexte(c.module, e.texte, c.niveau), true, `${cle} ${espaces(e.texte)} → ${e.reponse} : la touche « , »`);
    });
  }));
  assert.ok(decimales > 0);
});

test("J'écris et « On te montre » : les mêmes questions, le même dessin ; une ligne grise ne montre pas un nombre pas encore trouvé", () => {
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.ok(Array.isArray(a.represente.etapes) && a.represente.etapes.length >= 2, `${cle} : « On te montre » à étapes`);
    assert.equal(a.represente.dessins[0].une, true, `${cle} : la barre unique`);
    assert.equal(a.ecris.dessins[0].une, true);
    assert.match(espaces(a.ecris.etapes[0].texte), /^10 % de [\d ]+ = [\d ]+ ÷ 10 = □$/, cle);
    assert.doesNotMatch(a.bilan, /\d ÷ \d+ = \d+,?\d* cases/, `${cle} : plus de division des cases`);
  });
  ETOILES.forEach(cle => tous(cle, 10).forEach(c => {
    const e = CORE.ecrisDuCalcul(cle, c);
    if (!e) return;
    const caches = CORE.cachesEcris(e.etapes, c.texte);
    e.etapes.forEach((etape, j) => {
      const m = espaces(etape.texte).match(/^5 % de [\d ]+ = ([\d ,]+) ÷ 2 = □$/);
      if (m) assert.ok(caches[j].length >= 1 || espaces(c.texte).includes(` ${m[1]} `) || espaces(c.texte).startsWith(`${m[1]} `), `${espaces(etape.texte)} : 10 % caché tant qu'il n'est pas trouvé`);
    });
  }));
});

// Planche 27 (validée par Gwenaël le 14/12, « parfait ») : le coefficient,
// partager selon un ratio, ratios : l'écart, retrouver le taux d'évolution.
const qs = svg => textes(svg).join(" ").split(/[?□]/).length - 1; // (lot « les derniers ? » : ou « □ »)
const pointsLibres = svg => qs(svg) - miroirs(svg);
test("Le coefficient : « 100 % − 60 % = □ % » (ou « × 0,92 → □ % »), ce qui reste s'écrit sur la barre, puis un seul « ? »", () => {
  tous("P4-1").forEach(c => {
    const r = CORE.dessinAEtapesDe(c);
    const t = espaces(c.texte);
    assert.ok(r && r.uneALaFois && r.etapes.length === 2, t);
    const {t: taux, total, hausse, lire} = c.b2;
    assert.equal(espaces(r.etapes[0].texte), lire ? `× ${nombre(c.b2.k)} → □ %` : `100 % ${hausse ? "+" : "−"} ${nombre(taux)} % = □ %`, t);
    assert.equal(r.etapes[0].reponse, total, t);
    assert.equal(r.etapes[1].texte, c.texte, t);
    const [d0, d1, d2] = r.dessins.map(d => AIDES.dessinerImage(d));
    // (Étape 0 : les « ? » recopient la case — une seule valeur ; le tout
    // ou ce qui reste n'est pas encore écrit.)
    assert.ok(miroirs(d0) >= 1 && pointsLibres(d0) === 0, `${t} : étape 0`);
    assert.ok(!textes(d0).includes(`${nombre(total)} %`) && !textes(d0).includes(nombre(total)), `${t} : ${total} pas encore trouvé`);
    assert.ok(textes(d1).some(x => x.includes(`${nombre(total)} %`)), `${t} : ${total} % écrit`);
    assert.equal(qs(d1), 1, `${t} : étape 1, un seul « ? »`);
    assert.equal(miroirs(d1), 0, t);
    assert.equal(qs(d2), 0, `${t} : fin`);
    assert.equal(qs(AIDES.dessinerImage(r.revele)), 0, `${t} : révélé`);
  });
});
test("Partager selon un ratio, Ratios : l'écart : cases vides, « Une part : 18 ÷ 6 = □ », la valeur dans toutes les cases, plus aucun « ? »", () => {
  const cas = [...tous("P5-1"), ...tous("P8-1").filter(c => c.forme === "rs-ecart")];
  assert.ok(cas.length > 20);
  cas.forEach(c => {
    const r = CORE.dessinAEtapesDe(c);
    const t = espaces(c.texte);
    assert.ok(r && r.uneALaFois && r.etapes.length === 2, t);
    const u = c.module === "P8" ? c.px.m : c.px.u;
    assert.match(espaces(r.etapes[0].texte), /^Une (part|case) : \d+ ÷ \d+ = □$/, t);
    assert.equal(r.etapes[0].reponse, u, t);
    assert.equal(r.etapes[1].texte, c.texte, t);
    const [d0, d1, d2] = r.dessins.map(d => AIDES.dessinerImage(d));
    [d0, d1, d2].forEach((d, k) => assert.equal(qs(d), 0, `${t} : dessin ${k}`));
    const cases = c.module === "P8" ? c.px.p + c.px.q : c.px.parts.reduce((a, b) => a + b, 0);
    const dans = d => textes(d).filter(x => x === nombre(u)).length;
    assert.equal(dans(d0), 0, `${t} : cases vides`);
    if (cases <= 10) assert.ok(dans(d1) >= cases, `${t} : ${u} dans toutes les cases`);
    // (Les lignes recopiées dessous sont parties.)
    assert.ok(!textes(d1).some(x => /×/.test(x)), t);
  });
});
test("Retrouver le taux d'évolution : un seul « ? », le taux ; la quatrième proportionnelle ne change pas", () => {
  tous("P4-4").forEach(c => assert.equal(qs(AIDES.dessinerImage(CORE.aideDe(c))), 1, espaces(c.texte)));
  const q = CORE.niveauDe("P3-3").niveau.imposes[0];
  assert.equal(q.b2.image.outil, "fractions-fleches");
  // (V9 des aides de la recherche, 19/12, choix de Gwenaël : la quatrième
  // proportionnelle pose ses deux calculs l'un après l'autre, dans le même
  // dessin — testé au lot V9.)
  const d = CORE.dessinAEtapesDe(q);
  assert.ok(d === null || (d.dessins[0].outil === "fractions-fleches" && d.dessins[0].unSeul && d.etapes.length === 2), espaces(q.texte));
});

test("la page : une question à la fois, le calcul de départ en petit, la case seule recopiée dans le dessin", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /if \(question\.dessinEtapes\.uneALaFois\) \{ renderUneQuestion\(question, \{revelees\}\); return; \}/);
  assert.match(page, /function renderUneQuestion\(question/);
  assert.match(page, /majMiroirs\(\[vuSeul\], status\);/);
  const css = lire("outils/calcul_mental/defi_calcul.css");
  assert.match(css, /\.expression\.dc-une \.dc-une-calcul/);
});

test("« 12 % de 50 » (lot « les cas du brevet ») : d'abord 1 %, puis 12 % ; un seul « ? » à la fois, jamais la réponse d'avance", () => {
  const vus = new Map();
  for (let g = 1; g <= 30; g += 1) CORE.niveauDe("P3-1").niveau.composer(CORE.mulberry32(g), 120, []).filter(parUn).forEach(c => vus.set(c.texte, c));
  assert.ok(vus.size >= 10, `${vus.size}`);
  vus.forEach(c => {
    const {N, a} = c.b2.image;
    const r = CORE.dessinAEtapesDe(c);
    assert.ok(r.uneALaFois, c.texte);
    assert.deepEqual(r.etapes.map(e => espaces(e.texte)), [`1 % de ${nombre(N)} = ${nombre(N)} ÷ 100 = □`, espaces(c.texte)]);
    assert.ok(Math.abs(r.etapes[0].reponse - N / 100) < 1e-9 && Math.abs(r.etapes[1].reponse - N * a / 100) < 1e-9, c.texte);
    const ecrits = [...r.dessins, r.revele].map(d => textes(AIDES.dessinerImage(d)).join(" | "));
    assert.deepEqual(ecrits.map(t => (t.match(/\?/g) || []).length), [1, 1, 0, 0], `${c.texte} : ${ecrits.join(" // ")}`);
    assert.ok(ecrits[3].includes(nombre(c.reponse)), c.texte);
  });
});

test("« 130 = □ % de 250 » (même lot) : les flèches jusqu'à 100, sans la réponse", () => {
  const vus = new Map();
  for (let g = 1; g <= 30; g += 1) CORE.niveauDe("P3-2").niveau.composer(CORE.mulberry32(g), 120, []).filter(parCent).forEach(c => vus.set(c.texte, c));
  assert.ok(vus.size >= 5, `${vus.size}`);
  vus.forEach(c => {
    const d = CORE.aideDe(c);
    assert.equal(d.outil, "fractions-fleches", c.texte);
    const ecrits = textes(AIDES.dessinerImage(d));
    assert.ok(ecrits.includes("100") && ecrits.includes("?") && !ecrits.includes(nombre(c.reponse)), `${espaces(c.texte)} : ${ecrits.join(" | ")}`);
  });
});
