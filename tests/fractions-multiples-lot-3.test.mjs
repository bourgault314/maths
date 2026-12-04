// Exerciseur « fractions et multiples d'une quantité » (outils/fractions_multiples_exerciseur.html),
// lot 3 « audit et finitions » (04/12/2026) : les textes (audit de Codex vérifié et complété), le téléphone,
// « 🔗 Copier le lien ». Le script de la page est joué dans node:vm, sans navigateur.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const html = readFileSync(new URL("../outils/fractions_multiples_exerciseur.html", import.meta.url), "utf8");
const script = html.match(/<script>\n([\s\S]*?)<\/script>/)[1];

function page(format = "lettres") {
  const ctx = vm.createContext({
    document: { addEventListener() {}, getElementById(id) { return { value: id === "selFormat" ? format : "" }; } },
    console, URLSearchParams,
  });
  vm.runInContext(`${script}\n;globalThis.__x = { setSeed, buildQuestionLogic, tirerSerie, lireLien, ecrireLien, seriePlusCourte, insecables, CASES_LIEN };`, ctx);
  return ctx.__x;
}
const TYPES = ["unit_2", "unit_3", "unit_4", "unit_5", "unit_10", "mult_2", "mult_3", "mult_4", "mult_5", "mult_10", "comp_less_1", "comp_greater_1",
  "find_frac_unit", "find_frac_comp", "find_mult", "var_reste", "var_dim", "var_aug", "find_tot_unit", "find_tot_comp", "find_tot_great"];
const PAGES = { lettres: page("lettres"), chiffres: page("chiffres") };
const texte = (h) => h.replace(/<[^>]+>/g, "");

function tirages(f, graines = 80) {
  for (const [format, P] of Object.entries(PAGES))
    for (const niveau of [0, 1, 2, 3]) for (const t of TYPES) for (let s = 1; s <= graines; s++) for (let k = 0; k < 5; k++) {
      P.setSeed(s * 13 + k * 7 + niveau);
      f(P.buildQuestionLogic(t, niveau, k), t, niveau, format);
    }
}

// lot 4 (04/12/2026) : la marche des niveaux change les tirages des niveaux 1 à 3 ; empreinte mise à jour (avant : 9416b949bdf1a59b)
test("les tirages sont épinglés : mêmes nombres, mêmes thèmes d'une version à l'autre (lot 4)", () => {
  const h = createHash("sha256");
  tirages((q) => h.update([q.num, q.den, q.totalVal, q.calcVal, q.mode, q.unit, q.emoji].join("|") + "\n"), 40);
  assert.equal(h.digest("hex").slice(0, 16), "d3874bd717642708");
});

test("chaque énoncé commence par une majuscule ; plus de « Le Tout »", () => {
  tirages((q, t, n, f) => {
    assert.match(texte(q.qHtml), f === "chiffres" ? /^[A-ZÀ-ÖØ-Þ0-9]/ : /^[A-ZÀ-ÖØ-Þ]/, `${t} ${n} ${f} : ${q.qHtml}`);
    assert.ok(!/Le Tout/.test(q.mathLine), q.mathLine);
  });
});

test("le français : accords, singulier, élisions, « de 1/4 »", () => {
  tirages((q, t, n, f) => {
    const e = texte(q.qHtml), c = texte(q.sentenceLine);
    for (const x of [e, c]) {
      assert.ok(!/\b1[  ](pommes|bonbons|ballons|billes|étoiles|cookies|élèves|externes)\b/.test(x), `${t} ${n} : ${x}`);
      assert.ok(!/\bde [aeiouéèêh]/i.test(x.replace(/de (huit|la|l')/g, "")), `${t} ${n} : ${x}`);
    }
    assert.ok(!/d'1\/|d'<span/.test(q.qHtml), q.qHtml);
    assert.ok(!/(deux|trois|quatre|cinq|six|sept|huit|neuf) \S+ d'une quantité vaut /.test(e), e);
    assert.ok(!/(deux|trois|quatre|cinq|six|sept|huit|neuf) \S+ d'un trajet prend /.test(e), e);
    assert.ok(!/\(ou mangé\)/.test(e), e);
  });
  assert.ok(!/baisse d'1\/3|rallongé d'1\/5/.test(html), "les exemples du menu : « de 1/3 », « de 1/5 »");
});

test("un nombre ne quitte pas son unité, dans « Je projette » aussi (énoncé, correction, fiche)", () => {
  tirages((q) => {
    assert.ok(!/\d (?=[A-Za-zÀ-ÿ€])/.test(q.qHtml.replace(/<[^>]*style=[^>]*>/g, "")), q.qHtml);
    assert.ok(!/\d (?=[A-Za-zÀ-ÿ€])/.test(q.sentenceLine), q.sentenceLine);
  });
  assert.equal(PAGES.lettres.insecables('<span style="margin:0 4px;">'), '<span style="margin:0 4px;">');
});

test("« Trouver un multiple » : la question demande un mot, pas un écart ni un nombre de fois ; la correction le dit en mots", () => {
  let vus = 0;
  tirages((q, t) => {
    if (t !== "find_mult") return;
    vus++;
    assert.ok(!/écart|différence|Combien de fois|Par combien/.test(q.qHtml), q.qHtml);
    assert.match(q.sentenceLine, /^C'est le (double|triple|quadruple|quintuple|décuple)\.$/, q.sentenceLine);
  });
  assert.ok(vus > 1000);
});

test("« Trouver le tout » : la ligne de calcul donne les étapes (choix du 04/12) et retombe sur le tout", () => {
  tirages((q, t, n, f) => {
    if (q.mode !== "find_total") return;
    const l = q.mathLine.replace(/<span[^>]*><span[^>]*>(\d+)<\/span><span>(\d+)<\/span><\/span>/g, "$1/$2").replace(/&times;/g, "×").replace(/&divide;/g, "÷");
    const part = q.calcVal / q.num;
    assert.ok(l.startsWith(f === "chiffres" ? `${q.num}/${q.den} du tout = ${q.calcVal}` : ""), l);
    assert.match(l, /du tout = /);
    if (q.num > 1) assert.ok(l.includes(`= ${q.calcVal} ÷ ${q.num} = ${part}`), l);
    assert.ok(l.endsWith(`➔ le tout = ${part} × ${q.den} = ${q.totalVal}`), l);
  });
});

test("les mots suivent la taille du nombre (choix du 04/12) : pas de sac de 1 400 kg, d'école de 2 élèves, de recette de billes", () => {
  tirages((q, t, n) => {
    const e = texte(q.qHtml), v = q.totalVal;
    if (/Mon sac pesait/.test(e)) assert.ok(v <= 30, e);
    if (/[Éé]cole/.test(e) && !/externes|font du sport/.test(e)) assert.ok(v >= 40, e);
    const classe = e.match(/(?:Dans une|Une) classe de (\d+)/); if (classe) assert.ok(Number(classe[1]) >= 12, e);
    if (/Un seau contient \d+.L\. Une cuve/.test(e)) assert.ok(v <= 20, e);
    if (/Un colis pèse/.test(e)) assert.ok(v < 10 || !/Un autre pèse/.test(e) || v <= 10, e);
    assert.ok(!/recette/.test(e) || /pommes|bonbons|cookies|pomme|bonbon|cookie/.test(e), e);
    assert.ok(!/examen|réunion|sac de riz/.test(e), e);
    assert.ok(!/Tu dois payer \S+ (demis|tiers|quarts|cinquièmes)/.test(e) || q.num < q.den, e);
  });
});

test("le lien : seules les valeurs des listes fermées passent, rien d'autre", () => {
  const P = PAGES.lettres;
  const r = { cases: ["unit_2", "var_aug"], niveau: "2", questions: "10", format: "chiffres", serie: "4821", mode: "entrainement", aide: "debut" };
  const lien = P.ecrireLien(r);
  assert.equal(lien, "?cases=unit_2,var_aug&niveau=2&questions=10&format=chiffres&serie=4821&mode=entrainement&aide=debut");
  const lu = P.lireLien(lien);
  assert.deepEqual(Array.from(lu.cases), ["unit_2", "var_aug"]);
  assert.deepEqual([lu.niveau, lu.questions, lu.format, lu.serie, lu.mode, lu.aide], ["2", "10", "chiffres", "4821", "entrainement", "debut"]);
  // en « Je projette », pas d'aide dans le lien
  assert.equal(P.ecrireLien({ ...r, mode: "diapo" }), "?cases=unit_2,var_aug&niveau=2&questions=10&format=chiffres&serie=4821&mode=diapo");
  // abîmé ou piégé : ignoré sans message
  assert.equal(P.lireLien(""), null);
  assert.equal(P.lireLien("?cases=<script>alert(1)</script>"), null);
  const piege = P.lireLien("?cases=unit_3,<img src=x>,unit_3&niveau=9&questions=7&format=<b>&serie=-10&mode=admin&aide=tout");
  assert.deepEqual(Array.from(piege.cases), ["unit_3"]);
  assert.deepEqual([piege.niveau, piege.questions, piege.format, piege.serie, piege.mode, piege.aide], [null, null, null, "", "entrainement", "demande"]);
  for (const s of ["0", "123456", "12a", "1e3", " 5", "5<"]) assert.equal(P.lireLien(`?cases=unit_2&serie=${encodeURIComponent(s)}`).serie, "", s);
  assert.equal(P.lireLien("?cases=unit_2&serie=99999").serie, "99999");
  assert.equal(P.lireLien("?cases=unit_2&mode=diapo&aide=sans").aide, "demande");
  assert.deepEqual(Array.from(P.CASES_LIEN).sort(), [...TYPES].sort());
  // le bloc du lien n'écrit rien en HTML
  const bloc = script.slice(script.indexOf("LE LIEN DE PARTAGE (lot 3"), script.indexOf("// lot 2 : la page s'ouvre TOUJOURS"));
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(bloc));
});

test("le lien : une série plus courte que demandé est annoncée ; la série d'un code est toujours la même", () => {
  const P = PAGES.lettres;
  assert.equal(P.seriePlusCourte(5, 5), "");
  assert.equal(P.seriePlusCourte(2, 5), "ℹ️ Avec ces réglages, il n'y a que 2 questions différentes : la série n'en a que 2 (sur 5).");
  assert.equal(P.tirerSerie(["unit_10"], 0, 5, 4821).length, 2);
  const a = P.tirerSerie(["unit_2", "var_aug", "find_mult"], 1, 10, 4821).map((q) => q.qHtml);
  const b = P.tirerSerie(["unit_2", "var_aug", "find_mult"], 1, 10, 4821).map((q) => q.qHtml);
  assert.deepEqual(a, b);
});

test("sans paramètre, la page s'ouvre toujours sur « Je projette » ; un lien la lance dans son mode", () => {
  assert.match(script, /choisirMode\('diapo'\);/);
  assert.match(script, /if \(r\.mode === 'diapo'\) generateQuiz\(\); else commencerEntrainement\(false\);/);
  assert.match(script, /location\.search\) \{\n\s+if \(document\.readyState === 'complete'\) ouvrirLien\(\);/);
  assert.match(html, /<div class="lancer-col">\s*<button class="btn-main" id="btnLancer"[^>]*>[^<]*<\/button>\s*<button class="btn-lien" id="btnLien"/);
  assert.ok(!/localStorage|sessionStorage|document\.cookie/.test(script));
});

test("la seed : un entier de 1 à 99999 ou rien (« -10 » ne fait plus planter la page)", () => {
  assert.match(script, /\/\^\[1-9\]\\d\{0,4\}\$\/\.test\(seedInput\)/);
  assert.ok(script.includes("⚠️ La seed doit être un nombre entier de 1 à 99999 (ou une case vide)."));
});

test("téléphone : un tout par ligne et la légende des cases étroites, seulement au téléphone ; la légende passe par textContent", () => {
  const f = script.slice(script.indexOf("function lisibleAuTelephone"), script.indexOf("function loadSlide"));
  assert.match(f, /if \(!telephone\(\) \|\| !svg\.getBBox\) return;/);
  assert.ok(!/innerHTML/.test(f));
  assert.match(script, /cadrerSchema\(stage\);\n\s+lisibleAuTelephone\(stage, q, isCorr\);/);
  assert.match(html, /<div class="legende-tel" id="legendeTel" hidden><\/div><\/div>/);
  assert.match(script, /const LISIBLE = 16;/);
  // la fiche imprimée ne passe pas par là
  const fiche = script.slice(script.indexOf("function generatePrint"));
  assert.ok(!/lisibleAuTelephone/.test(fiche.slice(0, fiche.indexOf("setTimeout"))));
});
