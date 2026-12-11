/* Petit SPLAT! cycle 2 (11/12/2026) — fiches « case par case » : ?planche=10ct-3a.10cp-e.…
   Une fiche composée = la liste de ses cartes dans l'adresse ; chaque carte porte ses réglages et
   son numéro de tirage. Ici, ce qui se vérifie sans navigateur : la grammaire (liste fermée), les
   adresses fabriquées, et les points du code qui protègent les fiches d'avant. Le comportement
   (cartes, écrans, sortie de planche) : tests/petit-splat-planche-regression.cjs. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const html = readFileSync(new URL("../outils/splat_tache_barre.html", import.meta.url), "utf8");
const morceau = (debut, fin) => {
  const a = html.indexOf(debut), b = html.indexOf(fin, a);
  assert.ok(a > 0 && b > a, `morceau introuvable : ${debut}`);
  return html.slice(a, b);
};
const ctx = vm.createContext({});
vm.runInContext(morceau("const PLANCHE_CARTE", "/* Les menus prennent ce qui ressemble") + "globalThis.lire = lirePlanche;", ctx);
const lire = (t) => ctx.lire(t);
const FICHE = "10ct-3a.10cp-e.10cp-1x.10ct-0.20ct-bt.20cp-4z.20cp-3l.20ct-1c";
const huit = (code) => Array(8).fill(code).join(".");

test("planche : une carte = cible + exercice + on cherche + options + numéro de tirage", () => {
  const cartes = lire(FICHE);
  assert.equal(cartes.length, 8);
  assert.deepEqual({ ...cartes[0] }, { code: "10ct-3a", cible: 10, exercice: "find_hidden", cherche: "tout", taches: "1", groupes: false, sansJetons: false });
  assert.deepEqual({ ...cartes[5] }, { code: "20cp-4z", cible: 20, exercice: "find_hidden", cherche: "partie", taches: "1", groupes: false, sansJetons: false });
  /* les options du livret 2 : deux taches, jetons groupés par 5, sans jeton autour ; dessiner ; les trois nombres */
  const c = (code) => ({ ...lire(huit(code))[0] });
  assert.deepEqual(c("20cp2n-3"), { code: "20cp2n-3", cible: 20, exercice: "find_hidden", cherche: "partie", taches: "2", groupes: false, sansJetons: true });
  assert.deepEqual(c("20ct2g-o"), { code: "20ct2g-o", cible: 20, exercice: "find_hidden", cherche: "tout", taches: "2", groupes: true, sansJetons: false });
  assert.deepEqual(c("20dt-7"), { code: "20dt-7", cible: 20, exercice: "construct", cherche: "tout", taches: "1", groupes: false, sansJetons: false });
  assert.deepEqual(c("10crg-zz"), { code: "10crg-zz", cible: 10, exercice: "find_hidden", cherche: "rien", taches: "1", groupes: true, sansJetons: false });
  for (const cible of [10, 20, 30, 50, 100]) assert.equal(c(`${cible}cp6-abc123`).cible, cible);
});

test("planche : 8, 9 ou 12 cartes, rien d'autre", () => {
  for (const n of [8, 9, 12]) assert.equal(lire(Array(n).fill("20cp-1").join(".")).length, n);
  for (const n of [0, 1, 4, 6, 7, 10, 11, 13, 16, 24]) assert.equal(lire(Array(n).fill("20cp-1").join(".")), null, `${n} cartes`);
  /* la plus longue planche possible passe, juste au-dessus du plafond de longueur elle est refusée */
  const longue = Array(12).fill("100cp6g-abcdef").join(".");
  assert.ok(longue.length <= 200 && lire(longue).length === 12);
  assert.equal(lire("x".repeat(201)), null);
  /* le plafond lui-même ne peut pas être atteint par une planche valide (179 caractères au plus) :
     il évite seulement de découper un texte énorme ; on épingle sa présence */
  assert.match(html, /if \(typeof texte !== 'string' \|\| texte\.length > 200\) return null;/);
});

test("planche : liste fermée — au moindre écart, toute la planche est refusée", () => {
  const refus = [
    "15cp-1", "0cp-1", "200cp-1", "cp-1", "020cp-1",              // cible hors liste
    "20xp-1", "20Cp-1", "20cq-1", "20c-1", "20p-1", "20pc-1",     // exercice / on cherche
    "20cp0-1", "20cp7-1", "20cp12-1",                             // taches 1 à 6
    "20cpgn-1", "20cpng-1", "20cpx-1", "20cpg2-1",                // une seule option, à sa place
    "20dpg-1", "20dpn-1", "20dtg-1",                              // groupés / sans jeton : jamais sur « dessiner »
    "30cr-1", "50cr-1", "100cr-1", "20dr-1", "10dr-1",            // les trois nombres : compléter, jusqu'à 20
    "20cp", "20cp-", "20cp-abcdefg", "20cp-A", "20cp-1 ", " 20cp-1", "20cp-1é", "20cp_1", "20cp--1",   // numéro de tirage
    "20cp-1<b>", "20cp-%31", "20cp-1&x", "20cp-1'", "20cp-1\"", "<script>", "20cp-1\n",                // rien d'autre ne passe
  ];
  for (const code of refus) {
    assert.equal(lire(huit(code)), null, JSON.stringify(code));
    /* une seule mauvaise carte suffit, où qu'elle soit */
    assert.equal(lire(FICHE.replace("20cp-4z", code)), null, "au milieu : " + JSON.stringify(code));
  }
  for (const texte of ["", ".", FICHE + ".", "." + FICHE, FICHE.replace(".", ".."), FICHE.replace(".", ","), FICHE.replace(".", " ")])
    assert.equal(lire(texte), null, JSON.stringify(texte));
  for (const pasUnTexte of [null, undefined, 12, {}, [FICHE]]) assert.equal(lire(pasUnTexte), null);
});

test("planche : chaque carte est tirée par createItem sur son propre hasard (une carte = son code)", () => {
  assert.match(html, /function plancheTirer\(\) \{\n\s+return planche\.map\(c => \{\n\s+currentRand = mulberry32\(hashSeed\('planche\|' \+ c\.code\)\);\n\s+const item = createItem\(c\.exercice, c\.cible, c\.taches\);/);
  /* ce qui s'ajoute après le tirage ne tire rien : les mêmes marques que les menus « On cherche » et « Jetons » */
  const tirer = morceau("function plancheTirer()", "function quitterPlanche()");
  assert.ok(!/rand\(\)|Math\.random/.test(tirer.replace("currentRand", "")));
  assert.match(tirer, /if \(c\.sansJetons\) retirerJetonsSiBesoin\(item, true\);/);
  assert.match(tirer, /if \(c\.cherche !== 'partie'\) item\.cherche = c\.cherche;/);
  assert.match(tirer, /if \(c\.groupes && item\.visible > 0\) item\.groupes5 = true;/);
});

test("planche : une adresse sans planche ne passe par rien de neuf", () => {
  /* startGen : la planche n'est gardée que pour le premier tirage, celui de l'adresse ; sa branche
     s'arrête avant le tirage ordinaire, dont pas une ligne ne change */
  const sg = morceau("function startGen() {", "\nfunction ");
  assert.match(sg, /^function startGen\(\) \{\n(?:\s+\/\*[\s\S]*?\*\/\n)?\s+if \(planche && !plancheNeuve\) quitterPlanche\(\);\n\s+plancheNeuve = false;\n/);
  assert.match(sg, /  \} else \{\n\s+prepareSeedForGeneration\(\);\n  \}/);
  const branche = sg.indexOf("state = plancheTirer();"), ordinaire = sg.indexOf("const sansJetons = !jetonsAutourCoche();");
  assert.ok(branche > 0 && ordinaire > branche);
  assert.match(sg.slice(branche, ordinaire), /renderPages\(\);\n\s+return;\n\s+\}/);
  assert.match(sg, /const c = createItem\(gameMode, targetMax, splatMode\);\n\s+state\.push\(c\.mode === 'find_hidden' \? retirerJetonsSiBesoin\(c, sansJetons\) : c\);/);
  /* lue d'abord dans l'adresse ; une planche refusée laisse planche à null : la graine et les réglages se lisent comme avant */
  const lu = morceau("function loadSharedConfiguration()", "function buildShareUrl()");
  assert.match(lu, /const sharedNames = \['planche', 'seed', 'support',/);
  assert.match(lu, /planche = lirePlanche\(params\.get\('planche'\)\);\n\s+plancheTexte = planche \? params\.get\('planche'\) : '';\n\s+plancheNeuve = !!planche;/);
  assert.match(lu, /if \(!planche && seed && seed\.trim\(\) && seed\.trim\(\)\.length <= 128\) \{/);
  assert.match(lu, /setSelectValue\('problemType', planche \? 'classic' : params\.get\('problem'\)\);/);
  assert.match(lu, /if \(planche\) plancheVersMenus\(\);/);
  /* le texte de l'adresse n'est jamais recopié dans la page : il ne sert qu'à lirePlanche, au QR et au lien */
  assert.equal((html.match(/plancheTexte/g) || []).length, 6, "plancheTexte : déclaration, lecture, sortie de planche, graine interne, lien, QR — et nulle part ailleurs");
  assert.ok(!/innerHTML[^;\n]*plancheTexte|insertAdjacentHTML[^;\n]*plancheTexte/.test(html));
});

test("planche : aucun menu ajouté, une ligne dans la zone « Graine »", () => {
  assert.ok(!/id="planche/i.test(html), "pas de réglage « planche » dans le panneau");
  assert.match(html, /seed_planche: "fiche composée", seed_status_planche: "Fiche composée carte par carte \(livret\)\. Changer un réglage ou «\\u00a0Générer\\u00a0»\\u00a0: retour à une fiche ordinaire\."/);
  assert.match(html, /status\.classList\.toggle\('planche', !!planche\);\n\s+if \(planche\) \{/);
  assert.match(html, /\.seed-status\.planche \{ color: #1e40af; line-height: 1\.3; \}/);
});

/* les deux adresses fabriquées, exécutées hors navigateur */
function adresses({ texte = FICHE, support = "print", espace = false, parcours = "", titre = "" } = {}) {
  const champs = {
    supportMode: { value: support }, gridSize: { value: "2x4" }, targetVal: { value: "20" }, splatMode: { value: "1" },
    gameMode: { value: "find_hidden" }, chercheMode: { value: "melange" }, groupesMode: { value: "vrac" },
    espaceSchema: { checked: espace }, showCorr: { checked: false }, hideDiagram: { checked: false },
    nonPropDiagram: { checked: false }, activityLabel: { value: titre }, problemType: { value: "classic" },
  };
  const c = vm.createContext({
    URL, URLSearchParams, window: { location: { search: "", origin: "https://mathsgo.re" } },
    document: { getElementById: (id) => champs[id] },
    activeSeed: "planche|" + texte, parcoursId: parcours, planche: [{}], plancheTexte: texte,
    jetonsAutourCoche: () => true, sansJetonsNombre: 0, carteExemple: 0, carteSchemaDonne: 0, ligneReponse: false, isRVMode: false,
    getProblemType: () => "classic", getChercheMode: () => "melange", getGroupesMode: () => "vrac",
  });
  vm.runInContext(morceau("function buildShareUrl()", "/* ===== QR « je rejoue en ligne »") + morceau("const QR_SITE", "function ajouterQrFiche(") +
    "globalThis.__r = { lien: buildShareUrl(), qr: adresseEleveFiche(QR_SITE) };", c);
  return c.__r;
}

test("planche : le QR de la fiche — une adresse courte, les cartes dans l'ordre de la feuille", () => {
  assert.equal(adresses().qr, `https://mathsgo.re/splat/petit/?support=eleve&planche=${FICHE}`);
  assert.equal(adresses({ espace: true, parcours: "m1e4" }).qr, `https://mathsgo.re/splat/petit/?support=eleve&planche=${FICHE}&espace=1&parcours=m1e4`);
  /* plus courte que l'adresse à graine de la même fiche (140 caractères) : le QR ne grossit pas */
  assert.ok(adresses().qr.length < 140, String(adresses().qr.length));
});

test("planche : le lien 🔗 — la liste des cartes remplace la graine et les réglages de contenu", () => {
  const u = new URL(adresses({ support: "projeter" }).lien);
  assert.equal(u.pathname, "/splat/petit/");
  assert.deepEqual([...u.searchParams.keys()], ["support", "planche"]);
  assert.equal(u.searchParams.get("planche"), FICHE);
  const p = new URL(adresses({ support: "print", espace: true, titre: "Fiche 4" }).lien).searchParams;
  for (const k of ["seed", "grid", "problem", "target", "splats", "exercise", "cherche", "groupes", "jetons", "sansjetons"]) assert.ok(!p.has(k), k);
  assert.equal(p.get("espace"), "1");
  assert.equal(p.get("title"), "Fiche 4");
  assert.equal(p.get("planche"), FICHE);
});
