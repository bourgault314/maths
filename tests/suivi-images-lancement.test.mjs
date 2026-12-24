// L'image de lancement de Mon espace par l'icône (24/12/2026) : un PNG exact
// par écran d'iPhone et d'iPad ; rien pour les autres, ni avant iOS 26.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {existsSync, readFileSync, readdirSync} from "node:fs";
import test from "node:test";

const PUBLIC = new URL("../_serveur/public/", import.meta.url);
const page = navigateur => execFileSync("php", ["-r", `$_SERVER["HTTP_USER_AGENT"] = ${JSON.stringify(navigateur)}; require "index.php";`], {cwd: PUBLIC, encoding: "utf8", maxBuffer: 1 << 24});
const IPHONE = v => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)${v ? ` Version/${v}` : ""} Mobile/15E148${v ? " Safari/604.1" : ""}`;

test("iOS 26 et plus, ou page ouverte par l'icône : une image par écran, chacune à la bonne taille", () => {
  for (const navigateur of [IPHONE("26.1"), IPHONE("27.0"), IPHONE("")]) {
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

test("iPhone d'avant iOS 26, Chrome sur iPhone, Android, ordinateur : rien ne change", () => {
  for (const navigateur of [IPHONE("18.5"), IPHONE("").replace("Mobile/", "CriOS/123.0 Mobile/"), "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"]) {
    assert.doesNotMatch(page(navigateur), /apple-mobile-web-app-capable"|startup-image/, navigateur);
  }
});
