// Défi calcul — lot « la fraction simplifiée dès la 4e » (19/12/2026).
//
// Gwenaël a vu, en 3e (« Fractions : les signes partout »), une fraction
// non simplifiée comptée juste : « oui, la réponse est bonne, mais il faut
// simplifier ». Choix du 19/12 (carte « Oui, dès la 4e (12 étoiles) ») :
//   - dès que l'élève a appris à simplifier (4e, « Simplifier par une
//     table »), toute réponse en fraction « □/□ » des douze étoiles qui
//     suivent doit être simplifiée. Une fraction égale mais simplifiable est
//     refusée SANS COMPTER (orange, lot G) : « C'est juste, mais simplifie :
//     4 et 30 sont tous les deux dans la table de 2. » ; la consigne « La
//     fraction la plus simple possible. » est dite avant ;
//   - avant la 4e, rien ne change (choix du 18/11 : « Bravo ! 10/12 = 5/6. ») ;
//   - les étoiles « Simplifier » (F7-1, F12-2, F7-2) gardent leur message du
//     05/12 (« Encore simplifiable : … ») ;
//   - un signe mal placé (« 4/−21 », « −11/−5 ») est refusé sans compter,
//     partout où une fraction « □/□ » se tape avec la touche « − » ;
//   - deux étoiles comptaient FAUSSE une égalité vraie : « 𝑥 = 1√27 » (E2-5)
//     et « 10π/12 » (T1-1) — elles passent au refus sans compter ;
//   - la dernière ligne de J'écris (le calcul lui-même) demande la même chose.
// Aucune donnée d'élève ne change : une réponse refusée n'est jamais
// enregistrée.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const lire = chemin => readFile(new URL(chemin, import.meta.url), "utf8");
const espaces = t => String(t || "").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").trim();

const DES_LA_4E = ["F12-1", "F13-1", "F13-3", "F15-1", "F15-2", "F15-3", "P8-1", "X8-2", "E2-1", "L3-2", "V1-1", "V1-4"];
const AVANT_LA_4E = ["F8-1", "F11-2", "F10-2", "E1-1"];
const SIMPLIFIER = ["F7-1", "F12-2", "F7-2"];
const GRAINES = 20;
const tentatives = cle => Array.from({length: GRAINES}, (_, g) => CORE.genererTentative(cle, {graine: g + 1})).flat();
const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
// Une fraction à cases qui attend une fraction écrite.
const aFraction = c => !Array.isArray(c.attendus) && typeof c.ecrite === "string" && /^[−-]?\d+\/\d+$/.test(c.ecrite) && String(c.texte).includes("□/□");
const morceaux = c => { const [, s, a, b] = c.ecrite.match(/^([−-]?)(\d+)\/(\d+)$/); return {s: Boolean(s), a: Number(a), b: Number(b)}; };
// Ce que la page fait d'une réponse : refusée sans compter (orange), juste, fausse.
function verdict(c, ecrit) {
  const valeur = CORE.lireReponseDe(c, ecrit);
  if (valeur === null) return CORE.refusDesCases(c, ecrit) ? "orange" : "vide";
  return CORE.estJuste(c, valeur, ecrit) ? "juste" : "faux";
}
// La même fraction, multipliée par k en haut et en bas, qui tient dans les cases.
function nonSimplifiee(c) {
  const {s, a, b} = morceaux(c);
  const max = CORE.chiffresFraction(`${c.module}-${c.niveau}`);
  for (let k = 2; k <= 9; k += 1) if (String(k * b).length <= max && String(k * a).length <= max) return `${s ? "−" : ""}${k * a}/${k * b}`;
  return null;
}

test("dès la 4e : une fraction simplifiable est refusée sans compter, la bonne est juste, une faute compte", () => {
  DES_LA_4E.forEach(cle => {
    let vus = 0;
    tentatives(cle).filter(aFraction).forEach(c => {
      vus += 1;
      assert.equal(verdict(c, c.ecrite), "juste", `${cle} ${c.texte} ← ${c.ecrite}`);
      assert.equal(CORE.consigneDe(c), "La fraction la plus simple possible.", `${cle} ${c.texte}`);
      const autre = nonSimplifiee(c);
      if (autre) {
        assert.equal(verdict(c, autre), "orange", `${cle} ${c.texte} ← ${autre}`);
        const [n, d] = autre.replace("−", "").split("/").map(Number);
        assert.equal(espaces(CORE.refusDesCases(c, autre)), `C’est juste, mais simplifie : ${n} et ${d} sont tous les deux dans la table de ${pgcd(n, d)}.`);
      }
      const {s, a, b} = morceaux(c);
      assert.equal(verdict(c, `${s ? "−" : ""}${a + 1}/${b}`), "faux", `${cle} ${c.texte} : une faute compte`);
    });
    assert.ok(vus >= 10, `${cle} : ${vus} calculs en fraction`);
  });
});

test("avant la 4e : rien ne change, une fraction égale reste juste (« Bravo ! 10/12 = 5/6. »)", () => {
  AVANT_LA_4E.forEach(cle => {
    tentatives(cle).filter(aFraction).forEach(c => {
      const autre = nonSimplifiee(c);
      if (autre) assert.equal(verdict(c, autre), "juste", `${cle} ${c.texte} ← ${autre}`);
      assert.equal(CORE.consigneDe(c), "", `${cle} ${c.texte}`);
    });
  });
});

test("les étoiles « Simplifier » gardent leur message du 05/12", () => {
  SIMPLIFIER.forEach(cle => {
    const c = tentatives(cle).filter(aFraction).find(x => nonSimplifiee(x));
    const autre = nonSimplifiee(c);
    assert.equal(verdict(c, autre), "orange", `${cle} ${c.texte}`);
    assert.match(espaces(CORE.refusDesCases(c, autre)), /^Encore simplifiable : \d+ et \d+ sont tous les deux dans la table de \d+\.$/);
  });
});

test("le signe mal placé : « 4/−21 » et « −11/−5 » refusés sans compter, là où la touche « − » se voit", () => {
  let enBas = 0;
  let deux = 0;
  CORE.ORDRE.filter(cle => CORE.niveauDe(cle)).forEach(cle => {
    for (let g = 1; g <= 6; g += 1) (CORE.genererTentative(cle, {graine: g}) || []).filter(aFraction).forEach(c => {
      if (!CORE.signeDuTexte(c.module, c.texte, c.niveau)) return;
      const {s, a, b} = morceaux(c);
      if (s) {
        enBas += 1;
        assert.equal(verdict(c, `${a}/−${b}`), "orange", `${cle} ${c.texte}`);
        assert.equal(espaces(CORE.refusDesCases(c, `${a}/−${b}`)), "C’est juste, mais le signe − s’écrit devant la fraction, ou au numérateur.");
        assert.equal(verdict(c, `${a}/${b}`), "faux", `${cle} ${c.texte} : le signe oublié compte`);
      } else {
        deux += 1;
        assert.equal(verdict(c, `−${a}/−${b}`), "orange", `${cle} ${c.texte}`);
        assert.equal(espaces(CORE.refusDesCases(c, `−${a}/−${b}`)), "C’est juste, mais il y a deux signes − : la fraction est positive. Écris-la sans signe.");
      }
    });
  });
  assert.ok(enBas > 50 && deux > 50, `${enBas} / ${deux}`);
});

test("E2-5 et T1-1 : l'égalité vraie n'est plus comptée fausse", () => {
  const e = tentatives("E2-5").find(c => Array.isArray(c.attendus) && c.attendus[0] !== -1);
  const [k, a] = [Math.abs(e.attendus[0]), e.attendus[1]];
  assert.equal(verdict(e, e.attendus.join("/")), "juste");
  const brut = `−1/${k * k * a}/1/${k * k * a}`;
  assert.equal(verdict(e, brut), "orange", `${e.texte} ← ${brut}`);
  assert.match(espaces(CORE.refusDesCases(e, brut)), /^𝑥 = −1√\d+, c’est vrai\. Mais \d+ contient encore un carré : \d+ = \d+ × \d+\.$/);
  assert.equal(verdict(e, `${k}/${a}/−${k}/${a}`), "faux", "les deux valeurs dans l'autre ordre : comme avant");
  assert.equal(CORE.consigneDe(e), "Sous la racine, le plus petit nombre possible.");
  const t = tentatives("T1-1").find(c => Array.isArray(c.attendus) && c.attendus[1] <= 12);
  const [p, q] = t.attendus;
  assert.equal(verdict(t, `${p}/${q}`), "juste");
  assert.equal(verdict(t, `${2 * p}/${2 * q}`), "orange");
  assert.equal(espaces(CORE.refusDesCases(t, `${2 * p}/${2 * q}`)), `C’est juste, mais simplifie : ${2 * p} et ${2 * q} sont tous les deux dans la table de 2.`);
  assert.equal(verdict(t, `${p + 1}/${q}`), "faux");
  assert.equal(CORE.consigneDe(t), "La fraction la plus simple possible.");
});

test("J'écris : la dernière ligne, le calcul lui-même, demande la fraction simplifiée dès la 4e (pas avant)", () => {
  DES_LA_4E.forEach(cle => {
    tentatives(cle).filter(aFraction).slice(0, 12).forEach(c => {
      const ecris = CORE.ecrisDuCalcul(cle, c);
      assert.ok(ecris && ecris.etapes.length, `${cle} ${c.texte}`);
      const fin = ecris.etapes[ecris.etapes.length - 1];
      assert.equal(fin.texte, c.texte);
      assert.equal(fin.simplifiee, true, `${cle} ${c.texte}`);
      const autre = nonSimplifiee(c);
      if (autre) assert.equal(verdict(fin, autre), "orange", `${cle} J'écris ${c.texte} ← ${autre}`);
      assert.equal(verdict(fin, c.ecrite), "juste");
    });
  });
  ["F10-2", "E1-1"].forEach(cle => tentatives(cle).filter(aFraction).slice(0, 6).forEach(c => {
    const ecris = CORE.ecrisDuCalcul(cle, c);
    if (!ecris) return;
    assert.notEqual(ecris.etapes[ecris.etapes.length - 1].simplifiee, true, `${cle} ${c.texte}`);
  }));
});

test("relecture Codex : l'étape du milieu d'un dessin (F15-1) — signe mal placé et réponse finale non simplifiée en orange, fraction de l'étape acceptée", () => {
  let vus = 0;
  for (let g = 1; g <= 40 && vus < 8; g += 1) {
    CORE.genererTentative("F15-1", {graine: g}).forEach(c => {
      const dessin = CORE.dessinAEtapesDe(c);
      if (!dessin || !dessin.etapes || dessin.etapes.length < 2) return;
      const milieu = dessin.etapes[0];
      if (typeof milieu.reponse !== "number" || !String(milieu.texte).includes("□/□") || !aFraction(c)) return;
      const {a, b} = morceaux(c);
      const autre = nonSimplifiee(c);
      if (autre) assert.match(CORE.refusEtape(milieu, c, autre), /C’est juste, mais simplifie/, `${c.texte} ← ${autre}`);
      if (milieu.reponse > 0) {
        // La fraction de l'étape, écrite autrement (× 2) : juste à son étape.
        const [p, q] = (() => { for (let d = 1; d <= 60; d += 1) { const n = Math.round(milieu.reponse * d); if (Math.abs(n / d - milieu.reponse) < 1e-9) return [n, d]; } return [null, null]; })();
        if (p !== null) {
          assert.equal(CORE.refusEtape(milieu, c, `${p}/${q}`), "", `${c.texte} étape ${p}/${q}`);
          assert.equal(CORE.refusEtape(milieu, c, `${2 * p}/${2 * q}`), "", `${c.texte} étape ${2 * p}/${2 * q}`);
          assert.match(CORE.refusEtape(milieu, c, `−${p}/−${q}`), /deux signes −/, `${c.texte} étape −${p}/−${q}`);
        }
      }
      assert.ok(a >= 0 && b > 0);
      vus += 1;
    });
  }
  assert.ok(vus >= 4, `seulement ${vus} dessins F15-1 vus`);
});

test("relecture Codex : le J'écris de la leçon (sans calcul tiré) demande aussi la fraction simplifiée", () => {
  DES_LA_4E.forEach(cle => {
    const {niveau} = CORE.niveauDe(cle);
    const ecris = niveau.apprends && niveau.apprends.ecris;
    if (!ecris || !ecris.etapes) return;
    const avant = ecris.etapes[ecris.etapes.length - 1];
    const apres = CORE.ecrisSimplifie(cle, ecris);
    const fin = apres.etapes[apres.etapes.length - 1];
    if (typeof avant.ecrite === "string" && /^[−-]?\d+\/\d+$/.test(avant.ecrite) && String(avant.texte).includes("□/□")) {
      assert.equal(fin.simplifiee, true, cle);
    }
  });
  const f8 = CORE.niveauDe("F10-2").niveau.apprends.ecris;
  const f8fin = CORE.ecrisSimplifie("F10-2", f8).etapes.slice(-1)[0];
  assert.notEqual(f8fin.simplifiee, true);
});

test("la page : case écrite par le dessin protégée, étape refusée en orange, consigne dite au début de J'écris, leçon simplifiée", async () => {
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /CORE\.refusEtape\(etapes\[question\.etape\], question\.calcul, state\.answer\)/);
  assert.match(page, /function direVraiMais\(/);
  assert.match(page, /if \(donneesIci && donneesIci\[rangPartie\(state\.partie\)\]\) return;/);
  assert.match(page, /CORE\.ecrisSimplifie\(cleDe\(id, n\), brute\.ecris\)/);
});

test("la page et le serveur : cache, copie du noyau, VERSION", async () => {
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /defi_calcul_core\.js\?v=20261226-5/);
  assert.equal(await lire("../_serveur/public/prof/defi_calcul_core.js"), await lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.match(await lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-[a-z0-9-]+$/m);
});
