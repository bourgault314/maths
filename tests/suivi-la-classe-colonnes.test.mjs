// « La classe », les colonnes au choix (23/12/2026, image validée par
// Gwenaël) : quatre applis, choisies en touchant le titre, retenues sur
// l'appareil ; « Dernière fois » en mots ; les deux cartes sur une ligne.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const page = readFileSync(new URL("../_serveur/public/prof/index.php", import.meta.url), "utf8");
function fonction(nom) {
  const debut = page.indexOf(`\n  function ${nom}(`);
  assert.ok(debut >= 0, `la page doit définir ${nom}()`);
  return page.slice(debut, page.indexOf("\n  }\n", debut) + 4);
}
const constante = nom => new RegExp(`\\n  const ${nom} = [^\\n]*`).exec(page)[0];

function colonnes(memoire = {}) {
  const localStorage = {getItem: c => (c in memoire ? memoire[c] : null), setItem: (c, v) => { memoire[c] = v; }};
  return new Function("localStorage", "fermerPopEleves", "redessin", `
    let colonnesRetenues = null, focusColonne = null;
    ${["CLE_COLONNES", "COLONNES_MAX", "COLONNES_DEPART"].map(constante).join("")}
    ${["lireColonnes", "colonnesDeLaVue", "choisirColonne"].map(fonction).join("")}
    return {colonnesDeLaVue, choisirColonne};`)(localStorage, () => {}, {demander() {}});
}
const TOUT = ["defi-tables", "coffres", "flash-anzan", "anzan-fois", "defi-calcul", "defi-conversions", "splat", "soley"];

test("au départ : Défi tables, Défi calcul, Défi conversions, Coffres (24/12/2026) ; une classe qui en a moins montre ce qu'elle a", () => {
  assert.deepEqual(colonnes().colonnesDeLaVue(TOUT), ["defi-tables", "defi-calcul", "defi-conversions", "coffres"]);
  assert.deepEqual(colonnes().colonnesDeLaVue(TOUT.filter(x => x !== "defi-conversions")), ["defi-tables", "defi-calcul", "coffres", "soley"], "sans Défi conversions : comme avant");
  assert.deepEqual(colonnes().colonnesDeLaVue(["splat", "soley"]), ["soley", "splat"]);
  assert.deepEqual(colonnes().colonnesDeLaVue([]), []);
});

test("choisir remplace la colonne ; une appli déjà montrée change de place ; le choix est retenu, sans rien d'un élève", () => {
  const memoire = {};
  const c = colonnes(memoire);
  c.choisirColonne(2, "splat", TOUT);
  assert.deepEqual(c.colonnesDeLaVue(TOUT), ["defi-tables", "defi-calcul", "splat", "coffres"]);
  c.choisirColonne(3, "soley", TOUT);
  c.choisirColonne(0, "soley", TOUT);
  assert.deepEqual(c.colonnesDeLaVue(TOUT), ["soley", "defi-calcul", "splat", "defi-tables"]);
  assert.deepEqual(colonnes(memoire).colonnesDeLaVue(TOUT), ["soley", "defi-calcul", "splat", "defi-tables"], "rechargée");
  assert.deepEqual(colonnes(memoire).colonnesDeLaVue(["defi-calcul", "coffres"]), ["defi-calcul", "coffres"], "une classe sans Solèy ni SPLAT!");
  assert.deepEqual(Object.keys(memoire), ["mathsgo-suivi-prof-colonnes"]);
  assert.ok(JSON.parse(Object.values(memoire)[0]).every(cle => TOUT.includes(cle)));
});

test("une mémoire abîmée : les colonnes de départ", () => {
  for (const brut of ["{", "12", "{\"a\":1}", "[1,null,\"inconnue\"]"]) {
    assert.deepEqual(colonnes({"mathsgo-suivi-prof-colonnes": brut}).colonnesDeLaVue(TOUT), ["defi-tables", "defi-calcul", "defi-conversions", "coffres"], brut);
  }
});

test("« Dernière fois » : en mots, vert hier et aujourd'hui, rouge à partir de 7 jours, et sans genre", () => {
  const el = (_, classe) => { const c = new Set(classe.split(" ")); return {classList: {add: x => c.add(x)}, get couleur() { return c.has("frais") ? "vert" : c.has("loin") ? "rouge" : ""; }}; };
  const entre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const quand = new Function("el", "joursEntre", "JOURS_ABSENT", "jourCourtCalcul", `${fonction("quandClasse")}\nreturn quandClasse;`)(el, entre, 7, j => j);
  const dit = bilan => { const z = quand(bilan, "2026-12-23"); return [z.textContent, z.couleur]; };
  assert.deepEqual(dit({recu: true, dernier: "2026-12-23"}), ["aujourd’hui", "vert"]);
  assert.deepEqual(dit({recu: true, dernier: "2026-12-22"}), ["hier", "vert"]);
  assert.deepEqual(dit({recu: true, dernier: "2026-12-17"}), ["il y a 6 jours", ""]);
  assert.deepEqual(dit({recu: true, dernier: "2026-12-16"}), ["il y a 7 jours", "rouge"]);
  assert.deepEqual(dit({recu: false, dernier: null}), ["jamais", "rouge"]);
  assert.deepEqual(dit({recu: true, dernier: null}), ["rien de fini", "rouge"]);
});

test("les prénoms des deux cartes repliées partent avec la classe et à la déconnexion", () => {
  for (const id of ["lc-aider-noms", "lc-feliciter-noms"]) assert.ok(page.split(`"${id}"`).length >= 3, id);
  assert.match(page, /<details class="carte lc-carte" id="lc-aider">\s*<summary>/);
});

test("l'onglet choisi prend la couleur de son appli : chacune a la sienne et son dessin, et le texte se lit (4,5 au moins)", () => {
  const luminance = hex => {
    const [r, v, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4));
    return .2126 * r + .7152 * v + .0722 * b;
  };
  for (const cle of [...TOUT, "cours"]) {
    const regle = new RegExp(`\\[data-appli="${cle}"\\], \\[data-onglet="${cle}"\\] \\{ --appli: (#[0-9a-f]{6});(?: --sur-appli: (#[0-9a-f]{6});)? --dessin: url\\("\\.\\./images/menu/([a-z-]+)\\.webp`).exec(page);
    assert.ok(regle, cle);
    const [clair, fonce] = [luminance(regle[1]), luminance(regle[2] || "#ffffff")].sort((a, b) => b - a);
    assert.ok((clair + .05) / (fonce + .05) >= 4.5, cle);
    assert.ok(readFileSync(new URL(`../_serveur/public/images/menu/${regle[3]}.webp`, import.meta.url)).length > 0);
  }
});
