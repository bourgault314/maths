// Automatismes du collège (automatismes-college/) : la version en ligne n'a pas de suivi.
// Rien ne part vers un serveur, et l'espace du professeur ne propose que ce qui marche.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const dossier = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "automatismes-college");
const lire = f => fs.readFileSync(path.join(dossier, f), "utf8").replace(/\r\n/g, "\n");
const PAGES = ["index.html", "prof.html"];
const scripts = page => [...lire(page).matchAll(/<script src="([^"?]+)\?v=([0-9a-f]{8})">/g)].map(m => [m[1], m[2]]);

test("les deux pages se disent sans suivi et ne chargent aucun code de serveur", () => {
  for (const page of PAGES) {
    const h = lire(page);
    assert.match(h, /<meta name="suivi-ferme" content="1">/);
    assert.match(h, /<meta name="robots" content="noindex">/);
    assert.doesNotMatch(h, /<meta name="suivi"|serveur/);
    assert.ok(scripts(page).length > 40);
  }
  assert.ok(!fs.existsSync(path.join(dossier, "serveur.js")));
});

test("aucun fichier n'appelle le réseau", () => {
  for (const f of new Set(PAGES.flatMap(scripts).map(x => x[0]))) {
    assert.doesNotMatch(lire(f), /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/, f);
  }
});

test("chaque fichier porte l'empreinte de son contenu : un téléphone ne garde pas l'ancien", () => {
  for (const page of PAGES) {
    const css = [...lire(page).matchAll(/<link rel="stylesheet" href="([^"?]+)\?v=([0-9a-f]{8})">/g)].map(m => [m[1], m[2]]);
    for (const [f, v] of [...scripts(page), ...css]) {
      assert.equal(crypto.createHash("sha256").update(lire(f)).digest("hex").slice(0, 8), v, `${page} : ${f}`);
    }
  }
});

test("chaque type de question se fabrique, avec une réponse, une correction et une aide", () => {
  const bac = vm.createContext({ console });
  bac.window = bac;
  const fin = scripts("index.html").findIndex(x => x[0] === "evaluation.js");
  for (const [f] of scripts("index.html").slice(0, fin)) vm.runInContext(lire(f), bac, { filename: f });
  const A = bac.AUTO;
  assert.equal(A.ETOILES.length, new Set(A.ETOILES.map(e => e.id)).size);
  let types = 0;
  for (const e of A.ETOILES) {
    e.sortes.forEach((_, i) => {
      types += 1;
      for (let graine = 1; graine <= 4; graine += 1) {
        const q = A.question(e.id, i, graine), ou = `${e.id}/${i} graine ${graine}`;
        assert.ok(q.cases || q.choix || q.multi || q.touche != null, `${ou} : pas de réponse`);
        assert.ok(q.correction, `${ou} : pas de correction`);
        assert.ok(q.aides.length, `${ou} : pas d'aide`);
        assert.doesNotMatch(`${q.enonce}${q.correction}`, /undefined|NaN|\[object/, ou);
        assert.equal(A.question(e.id, i, graine).cle, q.cle, `${ou} : le tirage n'est pas toujours le même`);
      }
    });
  }
  assert.ok(types > 500, `${types} types`);
});
