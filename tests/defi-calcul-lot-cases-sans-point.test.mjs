// Lot « des cases, plus de ? » (19/12/2026, demande de Gwenaël) : dans les
// dessins des aides, plus aucun « ? » ; à la place, une case vide au bord
// bleu, qui recopie ce que l'élève tape (`dc-miroir`), chiffre après
// chiffre. Une famille de dessins à la fois, captures montrées avant.
//  1) l'escalier des priorités et des parenthèses (outil « parentheses ») :
//     dans J'écris, la case cherchée est celle de la ligne en cours, et
//     elle attend exactement ce que la ligne demande ; R8-1 (« Enchaîner
//     avec des décimaux ») avançait mal (la case du produit restait « ? »
//     pendant la 2e ligne).
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");

const ESCALIERS = ["C1-1", "C1-2", "C1-3", "R6-2", "X1-3", "C2-1", "C2-2", "C2-3", "C2-4", "C2-5", "L1-1", "L1-2", "L1-3", "L1-4", "R8-1"];
// La valeur de la case cherchée d'un escalier (la même règle que le dessin).
function valeurCherchee(o) {
  const ordre = Array.isArray(o.ordre) && o.ordre.length ? o.ordre : o.lignes.flatMap((l, i) => l.sous.map((_, k) => `${i}-${k}`));
  if (!o.masque || o.fini) return null;
  const ici = Number.isInteger(o.trouves) ? o.trouves : ordre.length - 1;
  const [li, ki] = ordre[ici].split("-").map(Number);
  return o.lignes[li].valeurs[ki];
}
const escalierDe = image => (image && image.outil === "parentheses" ? image : image && image.outil === "avec-lignes" && image.image && image.image.outil === "parentheses" ? image.image : null);
const textes = svg => [...svg.matchAll(/>([^<>]*)</g)].map(m => m[1].trim()).filter(Boolean);

test("cases, plus de ? : l'escalier de J'écris attend ce que la ligne demande, sans « ? »", () => {
  for (const cle of ESCALIERS) {
    let vus = 0;
    for (let g = 1; g <= 25; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, `${cle} : un J'écris`);
      const {etapes, dessins} = tire.ecris;
      etapes.forEach((etape, k) => {
        const image = dessins[Math.min(k, dessins.length - 1)];
        const escalier = escalierDe(image);
        if (!escalier) return;
        vus += 1;
        assert.equal(Number(valeurCherchee(escalier)), Number(etape.reponse), `${cle} ${tire.calcul.texte} ligne ${k + 1}`);
        const svg = AIDES.dessinerCases(image);
        assert.ok(!textes(svg).includes("?"), `${cle} ${tire.calcul.texte} ligne ${k + 1} : pas de « ? »`);
        assert.equal((svg.match(/class="dc-miroir" data-case="seul"/g) || []).length, 1, `${cle} ligne ${k + 1} : une case recopie`);
      });
    }
    assert.ok(vus > 0, `${cle} : un escalier dans J'écris`);
  }
});

test("cases, plus de ? : l'escalier montré entier (Je ne sais pas) a sa case de résultat, vide", () => {
  for (const cle of ESCALIERS) {
    const calcul = CORE.genererSerie(cle, {graine: 7, genre: "entraine", total: 6})[0];
    const image = CORE.aideDe(calcul);
    if (!escalierDe(image)) continue;
    const svg = AIDES.dessinerCases(image);
    assert.ok(!textes(svg).includes("?"), `${cle} ${calcul.texte}`);
  }
});

//  2) le tableau à flèches (M2, M3, D2, D3, D10, X4) : plus de « ? » (ni en
//     bas, ni en haut, ni dans la pilule « × □ ») ; dans J'écris, les cases
//     qui recopient sont celles qui attendent la réponse de la ligne.
const TABLEAUX = ["M2-1", "M2-2", "M3-1", "M3-2", "M3-3", "D2-1", "D2-2", "D2-3", "D2-4", "D3-1", "D3-2", "D3-3", "D10-1", "D10-2", "X4-1", "X4-2"];
const tableauDe = x => {
  if (!x || typeof x !== "object") return null;
  if (x.outil === "tableau-fleches") return x;
  for (const v of Object.values(x)) { const t = tableauDe(v); if (t) return t; }
  return null;
};
test("cases, plus de ? : le tableau à flèches, J'écris et l'aide", () => {
  for (const cle of TABLEAUX) {
    let vus = 0;
    for (let g = 1; g <= 20; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, cle);
      tire.ecris.etapes.forEach((etape, k) => {
        const brut = tire.ecris.dessins[Math.min(k, tire.ecris.dessins.length - 1)];
        if (!tableauDe(brut)) return;
        vus += 1;
        const image = AIDES.avecCasesARemplir(brut, etape.reponse);
        const t = tableauDe(image);
        const svg = AIDES.dessinerCases(image);
        const dansLeTableau = svg.slice(svg.indexOf('class="dc-tableau"'));
        assert.ok(!textes(dansLeTableau).includes("?"), `${cle} ${tire.calcul.texte} ligne ${k + 1}`);
        assert.ok(!/× \?|÷ \?/.test(dansLeTableau), `${cle} : la pilule sans « ? »`);
        // La case qui recopie attend la réponse de la ligne.
        if (t.remplir === "bas") assert.ok(Math.abs(Number(t.arrivee) - Number(etape.reponse)) < 1e-9);
        if (t.remplir === "haut") assert.equal(Number(t.depart), Number(etape.reponse));
        if (t.remplir === "etiquette") assert.equal(Number(t.p), Number(etape.reponse));
        const remplies = (svg.match(/dc-tf-a-remplir/g) || []).length + (svg.match(/dc-miroir/g) || []).length;
        if (!t.remplir) assert.equal(remplies, 0, `${cle} ligne ${k + 1} : aucune case ne recopie`);
      });
    }
    assert.ok(vus > 0, cle);
    const calcul = CORE.genererSerie(cle, {graine: 3, genre: "entraine", total: 6})[0];
    const aide = AIDES.dessinerCases(CORE.aideDe(calcul));
    if (aide.includes("dc-tableau")) assert.ok(!textes(aide.slice(aide.indexOf('class="dc-tableau"'))).includes("?"), `${cle} aide ${calcul.texte}`);
  }
});

//  3) la droite à sauts (CP, CE1) : plus de « ? » ; une case vide à la
//     largeur de son nombre, « + □ » sur un saut ; dans J'écris, la case qui
//     recopie est celle que la ligne demande.
const DROITES = ["A1-3", "A1-8", "A1-9", "A10-2", "A10-3", "A10-5", "A11-3", "A11-4", "A2-3", "A2-4", "A2-5", "A4-1", "A4-2", "A4-3", "A4-4", "A5-1", "A5-2", "A5-3", "A5-4", "A5-5", "A6-1", "A6-2", "A6-3", "A6-4", "A7-1", "A7-2", "A7-3", "A8-1", "A8-2"];
const droiteDe = x => {
  if (!x || typeof x !== "object") return null;
  if (x.outil === "droite-sauts") return x;
  for (const v of Object.values(x)) { const t = droiteDe(v); if (t) return t; }
  return null;
};
test("cases, plus de ? : la droite à sauts, J'écris et l'aide", () => {
  for (const cle of DROITES) {
    for (let g = 1; g <= 15; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, cle);
      tire.ecris.etapes.forEach((etape, k) => {
        const brut = tire.ecris.dessins[Math.min(k, tire.ecris.dessins.length - 1)];
        if (!droiteDe(brut)) return;
        const image = AIDES.avecCasesARemplir(brut, etape.reponse);
        const d = droiteDe(image);
        const svg = AIDES.dessinerCases(image);
        assert.ok(!textes(svg).some(t => /\?/.test(t)), `${cle} ${tire.calcul.texte} ligne ${k + 1}`);
        const valeurs = [d.depart];
        d.sauts.forEach(s => valeurs.push(valeurs[valeurs.length - 1] + s.val));
        if (/^p\d+$/.test(d.remplir)) assert.ok(Math.abs(valeurs[Number(d.remplir.slice(1))] - Number(etape.reponse)) < 1e-9, `${cle} ligne ${k + 1}`);
        if (/^s\d+$/.test(d.remplir)) assert.equal(Math.abs(d.sauts[Number(d.remplir.slice(1))].val), Number(etape.reponse));
        assert.equal((svg.match(/dc-miroir/g) || []).length, d.remplir ? 1 : 0, `${cle} ligne ${k + 1}`);
      });
    }
    for (const calcul of CORE.genererSerie(cle, {graine: 5, genre: "entraine", total: 6})) {
      const aide = CORE.aideDe(calcul);
      if (droiteDe(aide)) assert.ok(!textes(AIDES.dessinerCases(aide)).some(t => /\?/.test(t)), `${cle} aide ${calcul.texte}`);
    }
  }
});

// ---- 4e famille : le tableau des rangs (« compter en dizaines »), 22 étoiles.
// La cellule cherchée est une case vide ; en J'écris, elle attend la réponse
// de la ligne (la ligne suivante l'écrit) et ce que l'élève tape s'y écrit.
const RANGS = ["A10-1", "A10-4", "A11-1", "A2-2", "A3-1", "A3-2", "A3-3", "A3-4", "A3-5", "M1-11", "M12-1", "D8-2", "D8-3", "D8-4", "D8-5", "D11-1", "D11-2", "D14-1", "D14-3"];
const rangDe = x => {
  if (!x || typeof x !== "object") return null;
  if (x.outil === "tableau-rang") return x;
  for (const v of Object.values(x)) { const t = rangDe(v); if (t) return t; }
  return null;
};
const cherchees = t => [...t.lignes, t.res].flatMap((l, li) => l.cells.map((c, ci) => (c && c.t === "?" ? [li, ci] : null))).filter(Boolean);
const celluleA = (t, [li, ci]) => (li < t.lignes.length ? t.lignes[li] : t.res).cells[ci];
test("cases, plus de ? : le tableau des rangs, J'écris et l'aide", () => {
  for (const cle of RANGS) {
    let vus = 0;
    for (let g = 1; g <= 20; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      if (!tire) continue;
      const {etapes, dessins} = tire.ecris;
      etapes.forEach((etape, k) => {
        const image = AIDES.avecCasesARemplir(dessins[Math.min(k, dessins.length - 1)], etape.reponse);
        const t = rangDe(image);
        if (!t) return;
        const svg = AIDES.dessinerCases(image);
        assert.ok(!/>\?</.test(svg), `${cle} : plus de « ? »`);
        const q = cherchees(t);
        if (!q.length) return;
        vus += 1;
        assert.equal(q.length, 1, `${cle} : une seule case cherchée`);
        const suivant = rangDe(dessins[k + 1] || tire.ecris.solution.image);
        assert.equal(String(celluleA(suivant, q[0]).t).replace(/\s/g, ""), String(etape.reponse).replace(/\s/g, ""), `${cle} : la case attend la réponse de la ligne`);
        assert.equal((svg.match(/class="dc-miroir" data-case="seul"/g) || []).length, 1, `${cle} : la case se remplit`);
      });
    }
    assert.ok(vus > 0, `${cle} : un tableau des rangs en J'écris`);
    const calcul = CORE.genererSerie(cle, {graine: 3, genre: "entraine", total: 6})[0];
    const aide = AIDES.dessinerCases(CORE.aideDe(calcul));
    if (aide.includes('class="dc-rang"')) assert.ok(!/>\?</.test(aide.slice(aide.indexOf('class="dc-rang"'))), `${cle} : l'aide sans « ? »`);
  }
});

// ---- 5e famille : les barres du double et de la moitié (M1, D8-1).
// Sous l'accolade, une case vide de la largeur de la réponse ; en J'écris,
// les cases du morceau que la ligne demande, puis l'accolade, écrivent ce
// que l'élève tape.
const BARRES = ["M1-1", "M1-2", "M1-3", "M1-4", "M1-5", "M1-6", "M1-7", "M1-8", "M1-9", "M1-10", "M1-12", "M1-13", "D8-1"];
test("cases, plus de ? : les barres, J'écris et l'aide", () => {
  for (const cle of BARRES) {
    for (let g = 1; g <= 20; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      if (!tire) continue;
      const {etapes, dessins} = tire.ecris;
      etapes.forEach((etape, k) => {
        const image = AIDES.avecCasesARemplir(dessins[Math.min(k, dessins.length - 1)], etape.reponse);
        if (image.outil !== "barres") return;
        const svg = AIDES.dessinerCases(image);
        assert.ok(!/>\?</.test(svg), `${cle} : plus de « ? »`);
        assert.match(image.remplir, k === etapes.length - 1 ? /^total$/ : /^m\d$/, `${cle} : ligne ${k}`);
        assert.ok((svg.match(/class="dc-miroir" data-case="seul"/g) || []).length >= 1, `${cle} : la case se remplit`);
      });
    }
    const calcul = CORE.genererSerie(cle, {graine: 3, genre: "entraine", total: 6})[0];
    const aide = CORE.aideDe(calcul);
    if (aide && aide.outil === "barres") {
      const svg = AIDES.dessinerCases(aide);
      assert.ok(!/>\?</.test(svg), `${cle} : l'aide sans « ? »`);
      assert.ok(svg.includes("data-cherche"), `${cle} : l'aide a sa case`);
    }
  }
});

// ---- 6e famille : les deux barres (A1, C3). La case cherchée reste vide
// (ou la case sous l'accolade du bout qui manque) ; en J'écris, elle écrit
// ce que l'élève tape quand la ligne la demande.
const DEUX_BARRES = ["A1-1", "A1-2", "A1-4", "A1-5", "A1-6", "C3-1", "C3-2", "C3-3"];
test("cases, plus de ? : les deux barres, J'écris et l'aide", () => {
  for (const cle of DEUX_BARRES) {
    for (let g = 1; g <= 20; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      if (!tire) continue;
      const {etapes, dessins} = tire.ecris;
      etapes.forEach((etape, k) => {
        const image = AIDES.avecCasesARemplir(dessins[Math.min(k, dessins.length - 1)], etape.reponse);
        if (image.outil !== "deux-barres") return;
        const svg = AIDES.dessinerCases(image);
        assert.ok(!/>\?</.test(svg), `${cle} : plus de « ? »`);
        if (!image.fini) assert.equal((svg.match(/class="dc-miroir" data-case="seul"/g) || []).length, 1, `${cle} : ligne ${k}, la case se remplit`);
      });
    }
    const calcul = CORE.genererSerie(cle, {graine: 3, genre: "entraine", total: 6})[0];
    const aide = CORE.aideDe(calcul);
    if (aide && aide.outil === "deux-barres") {
      const svg = AIDES.dessinerCases(aide);
      assert.ok(!/>\?</.test(svg), `${cle} : l'aide sans « ? »`);
      assert.ok(svg.includes("data-cherche"), `${cle} : l'aide a sa case`);
    }
  }
});

// ---- 7e famille : la barre sur la droite graduée (fractions F2 → F11).
// La graduation cachée et le nombre sous la barre (« □/12 ») : des cases
// vides ; en J'écris, elles écrivent ce que l'élève tape quand la ligne les
// demande (« … = □/12 », « □/□ » : numérateur et dénominateur).
const BARRE_DROITE = ["F2-1", "F2-2", "F5-1", "F5-2", "F6-1", "F8-1", "F8-2", "F8-3", "F9-1", "F9-2", "F11-1", "F10-1"];
const barreDroiteDe = x => {
  if (!x || typeof x !== "object") return null;
  if (x.outil === "barre-droite") return x;
  for (const v of Object.values(x)) { const t = barreDroiteDe(v); if (t) return t; }
  return null;
};
test("cases, plus de ? : la barre sur la droite graduée, J'écris et l'aide", () => {
  for (const cle of BARRE_DROITE) {
    let remplies = 0;
    for (let g = 1; g <= 20; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      if (!tire) continue;
      const {etapes, dessins} = tire.ecris;
      etapes.forEach((etape, k) => {
        const image = AIDES.avecCasesARemplir(dessins[Math.min(k, dessins.length - 1)], etape.reponse, etape.texte);
        const b = barreDroiteDe(image);
        if (!b) return;
        const svg = AIDES.dessinerCases(image);
        assert.ok(!/>\?</.test(svg.slice(svg.indexOf('class="dc-fractions"'))), `${cle} : plus de « ? » dans la barre`);
        if (b.remplir !== "") remplies += 1;
        if (b.remplir === "bas") assert.ok(String(etape.texte).includes(`□/${b.d}`), `${cle} : la ligne demande des ${b.d}e`);
        if (Number.isInteger(b.remplir)) assert.ok(CORE.memeNombre(etape.reponse, b.remplir), `${cle} : la graduation attend la réponse`);
      });
    }
    assert.ok(remplies > 0, `${cle} : une case se remplit`);
  }
});

// Lot « les derniers ? » (23/12/2026, point 4 du plan, planche P8 validée
// par Gwenaël) : la consigne verte, les piles de calculs, la numération, la
// bande de la table, le calcul littéral, les deux barres « écart ».
const DERNIERS = {
  "t3-pile": ["X8-1", "P6-1", "L2-8", "E1-4", "S1-1", "G1-1", "C5-2", "P7-1"],
  numeration: ["D1-1", "D1-2", "D1-3", "D4-1", "D4-2", "F1-1", "F1-4"],
  bande: ["M4-3", "M4-4", "M4-5", "M4-6", "M4-7"],
  "tableau-fleches": ["M4-8"], // (lot « aides du programme »)
  litteral: ["L2-1", "L2-2", "L2-3", "L2-4", "L2-5", "L2-6"],
  "deux-barres": ["C3-1", "C3-2", "C3-3"],
  // (25/12/2026 : le calcul en ligne, au lieu du tableau.)
  "decimaux-en-ligne": ["A2-1", "A2-6", "D4-3"],
};
const sousDessin = (x, outil) => {
  if (!x || typeof x !== "object") return null;
  if (x.outil === outil) return x;
  for (const v of Object.values(x)) { const t = sousDessin(v, outil); if (t) return t; }
  return null;
};
// Un « ? » seul (ou « ? » après un nombre ou un signe) : pas une question en mots.
const pointSeul = svg => textes(svg.replace(/aria-label="[^"]*"/g, "")).filter(t => /\?/.test(t) && !/[a-zA-Zàéèêç]{3,}\s*\?/.test(t));

// (Règle de Gwenaël, 23/12 : la consigne verte garde son « ? » ; la case
// vide reste là où l'élève tape. Ce test vérifiait l'inverse avant.)
test("les derniers ? : la consigne verte garde son « ? », la page l'écrit telle quelle", () => {
  const page = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.doesNotMatch(page, /casesDansConsigne/);
  assert.equal(AIDES.casesDansConsigne, undefined);
  const tire = CORE.ecrisTire("A2-3", {graine: 1});
  assert.match(tire.ecris.consigne, /\?/, "la consigne d'A2-3 : « 64 + ? = 100 »");
});

// Règle de Gwenaël (23/12) : à l'écran, ce qui est cherché dans le dessin
// garde son « ? » (il se remplit pendant la frappe et revient quand on
// efface) ; pas de « ? » en trop ; plus aucun « □ » dans un dessin. Les
// tests ci-dessus vérifient les cases d'avant la règle (`dessinerCases`).
const ETOILES_DES_CASES = [...ESCALIERS, ...TABLEAUX, ...DROITES, "A10-1", "A10-4", "A11-1", "M1-1", "M1-3", "A1-1", "F2-1"];
test("la règle du « ? » : chaque case cherchée montre « ? », la case miroir revient à « ? »", () => {
  for (const cle of ETOILES_DES_CASES) {
    for (let g = 1; g <= 6; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      if (!tire) continue;
      tire.ecris.etapes.forEach((etape, k) => {
        const dessin = tire.ecris.dessins[Math.min(k, tire.ecris.dessins.length - 1)];
        const image = AIDES.avecCasesARemplir(dessin, etape.reponse, etape.texte);
        const brut = AIDES.dessinerCases(image), svg = AIDES.dessinerImage(image);
        assert.ok(!/>[^<]*□[^<]*</.test(svg), `${cle} ligne ${k} : pas de « □ »`);
        assert.ok(!/data-case="seul" data-vide=""/.test(svg), `${cle} ligne ${k} : la case miroir revient à « ? »`);
        if (/data-cherche/.test(brut)) assert.match(svg, />\?<\/(text|tspan)>/, `${cle} ligne ${k} : ce qui est cherché, en « ? »`);
        const points = (svg.match(/>\?<\/(text|tspan)>/g) || []).length;
        const avant = (brut.match(/>\?<\/(text|tspan)>/g) || []).length + (brut.match(/data-cherche/g) || []).length;
        assert.ok(points <= Math.max(1, avant), `${cle} ligne ${k} : pas de « ? » en trop (${points})`);
      });
    }
  }
});

test("les derniers ? : en J'écris, plus de « ? » et la case de la ligne écrit la frappe", () => {
  for (const [outil, cles] of Object.entries(DERNIERS)) {
    for (const cle of cles) {
      let remplies = 0;
      for (let g = 1; g <= 8; g += 1) {
        const tire = CORE.ecrisTire(cle, {graine: g});
        if (!tire) continue;
        tire.ecris.etapes.forEach((etape, k) => {
          const dessin = tire.ecris.dessins[Math.min(k, tire.ecris.dessins.length - 1)];
          if (!sousDessin(dessin, outil)) return;
          const image = AIDES.avecCasesARemplir(dessin, etape.reponse, etape.texte);
          const svg = AIDES.dessinerCases(image);
          assert.deepEqual(pointSeul(svg), [], `${cle} ligne ${k} (${outil}) : plus de « ? »`);
          if (/class="dc-(miroir|tf-a-remplir)/.test(svg)) remplies += 1;
          // (Rien à remplir : le dessin d'origine, pour le repli V9.)
          if (!/class="dc-(miroir|tf-a-remplir)/.test(svg)) assert.ok(image === dessin || !sousDessin(image, outil).remplir, `${cle} ligne ${k}`);
        });
      }
      assert.ok(remplies > 0, `${cle} (${outil}) : au moins une case qui écrit la frappe`);
    }
  }
});

test("les derniers ? : la numération écrit chaque chiffre dans sa colonne", () => {
  for (let g = 1; g <= 8; g += 1) {
    const tire = CORE.ecrisTire("D1-1", {graine: g});
    tire.ecris.etapes.forEach((etape, k) => {
      const dessin = tire.ecris.dessins[Math.min(k, tire.ecris.dessins.length - 1)];
      const svg = AIDES.dessinerCases(AIDES.avecCasesARemplir(dessin, etape.reponse, etape.texte));
      const cases = [...svg.matchAll(/class="dc-tf-a-remplir" data-ordre="(\d+)"/g)];
      const chiffres = String(etape.reponse).replace(/^0\./, ".").replace(/[^\d]/g, "");
      assert.ok(cases.length <= chiffres.length, `D1-1 ligne ${k} : ${cases.length} cases pour ${etape.reponse}`);
    });
  }
});
