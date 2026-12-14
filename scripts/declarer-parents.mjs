#!/usr/bin/env node
// Pages qui chargent tool-parent-navigation.js sans déclarer leur parent : le script n'y
// pose aucun retour (il lit data-mathsgo-parent-href sur <body>). Constat de l'audit
// croisé du 14/12/2026 : 31 applis publiées sans sortie visible, dont Stats City.
// Ce script déclare la notion principale du catalogue comme parent. Sans --apply : liste seulement.
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm";
const root = path.resolve(import.meta.dirname, "..");
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "assets/js/catalogue-refonte-data.js"), "utf8"), ctx);
const cat = ctx.window.MATHSGO_CATALOGUE; const apply = process.argv.includes("--apply");
const notions = new Map(cat.notions.map((n) => [n.id, n]));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const faits = [];
for (const r of cat.resources.filter((x) => x.status === "published" && x.path.endsWith(".html"))) {
  const f = path.join(root, r.path); if (!fs.existsSync(f)) continue;
  const html = fs.readFileSync(f, "utf8");
  if (!/tool-parent-navigation\.js/.test(html) || /data-mathsgo-parent-(href|link)/.test(html)) continue;
  // Une page qui pose déjà son propre lien de retour (« ← … », « Retour … ») est laissée telle quelle.
  const aDejaUnRetour = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
    .some((m) => /href\s*=\s*["'](?!#|javascript:)/i.test(m[1]) && /(retour|revenir|accueil|←)/i.test(m[1] + " " + m[2].replace(/<[^>]+>/g, " ")));
  if (aDejaUnRetour) continue;
  const notionId = cat.resourceClassifications?.[r.path]?.primaryNotion || r.notions[0];
  const notion = notions.get(notionId); if (!notion) continue;
  const domaine = notion.domain || r.domains[0];
  const attr = ` data-mathsgo-parent-href="${esc(`/outils/index.html?domain=${domaine}&notion=${notion.id}`)}" data-mathsgo-parent-label="${esc(notion.title)}"`;
  if (!/<body\b/i.test(html)) continue;
  if (apply) fs.writeFileSync(f, html.replace(/<body\b/i, (m) => m + attr));
  faits.push(`${r.path} → ${notion.title}`);
}
console.log(`${apply ? "Déclarées" : "À déclarer"} : ${faits.length} page(s)`); for (const l of faits) console.log("- " + l);
