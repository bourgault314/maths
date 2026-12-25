// « Mettre maths&go sur ton écran d'accueil ? » (24/12/2026, choix de Gwenaël) :
// une question, une fois ; « Plus tard » la ramène deux semaines après, et là
// « Non » est définitif ; la réponse reste sur l'appareil, sans cookie. Les
// écrans : tests/suivi-installer-appli-ecrans.cjs.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const page = readFileSync(new URL("../_serveur/public/index.php", import.meta.url), "utf8");
function fonction(nom) {
  const debut = page.indexOf(`  function ${nom}(`);
  assert.ok(debut > 0, `la page doit définir ${nom}()`);
  return page.slice(debut, page.indexOf("\n  }\n", debut) + 5);
}

test("quand la question se pose : jamais répondu, ou « plus tard » il y a deux semaines ; « oui » et « non » la ferment pour de bon", () => {
  const demander = new Function(`const INSTALLER_JOURS = 14;\n${["jourDeLAppareil", "jourDecale", "installerADemander"].map(fonction).join("\n")}\nreturn installerADemander;`)();
  assert.match(page, /const INSTALLER_JOURS = 14;/);
  assert.equal(demander(null, "2026-12-24"), true);
  assert.equal(demander({reponse: "plus-tard", jour: "2026-12-11"}, "2026-12-24"), false, "treize jours");
  assert.equal(demander({reponse: "plus-tard", jour: "2026-12-10"}, "2026-12-24"), true, "quatorze jours");
  assert.equal(demander({reponse: "gestes", jour: "2026-12-24"}, "2026-12-24"), false, "gestes vus aujourd'hui");
  assert.equal(demander({reponse: "gestes", jour: "2026-12-23"}, "2026-12-24"), true, "gestes vus hier, sans « C'est fait »");
  for (const reponse of ["oui", "non"]) assert.equal(demander({reponse, jour: "2026-01-05"}, "2026-12-24"), false, reponse);
});

test("téléphone et tablette seulement ; l'iPad se présente comme un Mac", () => {
  const appareil = new Function(`${fonction("appareilInstaller")}\nreturn appareilInstaller;`)();
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/26.0 Safari/605.1.15";
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15";
  assert.equal(appareil({userAgent: `${iphone} Version/27.1 Mobile Safari/604.1`}), "iphone-27");
  assert.equal(appareil({userAgent: `${iphone} Version/26.0 Mobile Safari/604.1`}), "iphone-26");
  assert.equal(appareil({userAgent: `${iphone} Version/18.6 Mobile Safari/604.1`}), "iphone");
  assert.equal(appareil({userAgent: `${iphone} CriOS/143.0 Mobile Safari/604.1`}), "haut", "Chrome sur iPhone");
  assert.equal(appareil({userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X)", standalone: true}), "", "déjà ouverte depuis l'icône");
  assert.equal(appareil({userAgent: mac, maxTouchPoints: 5}), "haut-26");
  assert.equal(appareil({userAgent: mac, maxTouchPoints: 0}), "");
  assert.equal(appareil({userAgent: "Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0 Mobile"}), "android");
  assert.equal(appareil({userAgent: "Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0 Mobile"}, true), "", "déjà ouverte depuis l'icône");
  for (const cle of ["iphone-27", "iphone-26", "iphone", "haut-26", "haut", "android", "samsung"]) assert.ok(page.includes(`data-appareil="${cle}"`), `les gestes de ${cle}`);
  assert.equal(appareil({userAgent: "Mozilla/5.0 (Linux; Android 10; K) SamsungBrowser/28.0 Mobile"}), "samsung");
  assert.equal(appareil({userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", maxTouchPoints: 10}), "");
});

test("à l'entrée du code seulement, après un autre jour de travail, jamais pendant une séance en direct ou une évaluation ; aucun cookie", () => {
  assert.equal((page.match(/if \(!silencieux\) proposerInstaller\(code, /g) || []).length, 2);
  assert.equal((page.match(/proposerInstaller\(code/g) || []).length, 3, "nulle part ailleurs");
  const f = fonction("proposerInstaller");
  assert.match(f, /espace\.avant !== true/);
  assert.match(f, /!\$\("direct-lien"\)\.hidden \|\| !\$\("evaluation-lien"\)\.hidden/);
  assert.match(f, /!noterInstaller\(enCours \? "gestes" : "plus-tard"\)\) return;/, "un appareil qui ne retient rien n'est pas interrogé");
  assert.doesNotMatch(page, /document\.cookie|setcookie/);
  assert.match(fonction("montrerGarde"), /fermerInstaller\(\);/);
});

test("le titre d'une feuille reçoit le focus sans contour ni halo ; les boutons gardent le leur", () => {
  assert.match(page, /\.feuille-tete h2:focus, \.feuille \.inst-tete h2:focus \{ outline: none; box-shadow: none; \}/);
  assert.match(page, /\.feuille \.revoir:focus-visible, \.feuille \.feuille-fermer:focus-visible \{ outline: 3px/);
});
