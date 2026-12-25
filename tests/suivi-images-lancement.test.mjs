// L'image de lancement de Mon espace par l'icône (24/12/2026) : un PNG exact
// par écran d'iPhone et d'iPad ; rien pour les autres.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {existsSync, readFileSync, readdirSync} from "node:fs";
import test from "node:test";

const PUBLIC = new URL("../_serveur/public/", import.meta.url);
const page = navigateur => execFileSync("php", ["-r", `$_SERVER["HTTP_USER_AGENT"] = ${JSON.stringify(navigateur)}; require "index.php";`], {cwd: PUBLIC, encoding: "utf8", maxBuffer: 1 << 24});
const IPHONE = v => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)${v ? ` Version/${v}` : ""} Mobile/15E148${v ? " Safari/604.1" : ""}`;

const IPAD = v => `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${v} Safari/605.1.15`;

// 25/12/2026 : avant iOS 26, un manifeste « browser » ouvrait l'icône dans un
// onglet de Safari (iPad de Gwenaël).
test("le manifeste : « standalone » pour Safari d'avant iOS 26, comme sur Android ; sinon rien ne change", () => {
  const manifeste = navigateur => page(navigateur).match(/<link rel="manifest" href="([^"]+)">/)[1];
  for (const navigateur of [IPHONE("18.5"), IPAD("17.6"), IPAD("18.5")]) assert.equal(manifeste(navigateur), "app-android.webmanifest", navigateur);
  for (const navigateur of [IPHONE("26.1"), IPAD("26.1"), IPHONE("")]) assert.equal(manifeste(navigateur), "app.webmanifest", navigateur);
});

test("Safari d'iPhone et d'iPad, ou page ouverte par l'icône : une image par écran, chacune à la bonne taille", () => {
  for (const navigateur of [IPHONE("18.5"), IPHONE("26.1"), IPHONE("27.0"), IPHONE(""), IPAD("18.5"), IPAD("26.1")]) {
    const html = page(navigateur);
    assert.match(html, /<meta name="apple-mobile-web-app-capable" content="yes">/);
    const liens = [...html.matchAll(/device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\) and \(orientation: (\w+)\)" href="(images\/lancement\/[^"]+)"/g)];
    assert.equal(liens.length, 29);
    for (const [, l, h, r, sens, chemin] of liens) {
      const f = new URL(chemin, PUBLIC);
      assert.ok(existsSync(f), chemin);
      const png = readFileSync(f), taille = [png.readUInt32BE(16), png.readUInt32BE(20)], debout = [l * r, h * r];
      assert.deepEqual(taille, sens === "portrait" ? debout : debout.reverse(), chemin);
    }
    assert.equal(new Set(liens.map(x => x[5])).size, readdirSync(new URL("images/lancement/", PUBLIC)).length, "aucune image en trop");
  }
});

test("Chrome sur iPhone, Android, ordinateur : rien ne change", () => {
  for (const navigateur of [IPHONE("").replace("Mobile/", "CriOS/123.0 Mobile/"), "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"]) {
    assert.doesNotMatch(page(navigateur), /apple-mobile-web-app-capable"|startup-image/, navigateur);
  }
});
