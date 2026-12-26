// Trois différences entre les applis (24/12/2026, demande de Gwenaël) : pendant les calculs,
// Défi calcul et Défi tables ne montrent plus que le prénom, comme Anzan et SPLAT! ; après un
// « Je tente » arrêté, « On te montre » garde sa mise en page ; le nom est « Anzan » partout.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const calcul = lire("outils/calcul_mental/defi_calcul_modules.html");
const styleCalcul = lire("outils/calcul_mental/defi_calcul.css");
const tables = lire("outils/calcul_mental/defi_tables.html");

test("pendant les calculs, le prénom seul ; ailleurs et sur un message, la ligne entière", () => {
  for (const [nom, page, style] of [["Défi calcul", calcul, styleCalcul], ["Défi tables", tables, tables]]) {
    assert.match(page, /repere\.classList\.toggle\("avec-prenom", Boolean\(nomme && qui\)\)/, `${nom} : seulement quand la ligne porte un prénom`);
    const regles = style.match(/[^{}]*\.avec-prenom [^{}]*\{[^}]*\}/g);
    assert.ok(regles.length >= 4, nom);
    for (const regle of regles) assert.match(regle, /body\.en-tete-cadre\.challenge-playing \.suivi-repere\.avec-prenom/, `${nom} : jamais hors des calculs`);
    assert.match(style, /\.avec-prenom \.sortie-bloc \{ display: none; \}/, `${nom} : « Se déconnecter » attend l'accueil`);
    assert.match(style, /\.avec-prenom \.repere-prenom \{ font-size: \.86rem; line-height: 0; \}/, `${nom} : la ligne garde sa hauteur, rien ne descend`);
  }
});

test("« On te montre » après un « Je tente » arrêté : la mise en page de Je tente est retirée avant l'écran", () => {
  const montrer = calcul.slice(calcul.indexOf("function montrerJap("), calcul.indexOf("function couperApres("));
  const retrait = montrer.indexOf('$("play").classList.remove("tente-allege");');
  assert.ok(retrait > 0 && retrait < montrer.indexOf('show("play");'));
});

test("« Anzan » : le même nom dans l'appli et au catalogue", () => {
  assert.match(lire("outils/calcul_mental/flash_anzan.html"), /<h1 id="titre" tabindex="-1">Anzan \+ −<\/h1>/);
  assert.match(lire("assets/js/catalogue-refonte-data.js"), /"title": "Anzan \+ −"/);
  assert.doesNotMatch(lire("assets/img/thumbnails/calcul-mental/flash-anzan.svg"), />Flash Anzan</);
});
