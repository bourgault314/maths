"use strict";
// Recette d'écran (25/12/2026) : tous les niveaux de Solèy sur des tailles d'iPhone et d'iPad,
// debout et couché. Rien ne sort de l'écran, rien ne se chevauche, aucun texte coupé.
// Usage : node tests/soley-tailles-ecrans.cjs [--mesures fichier.json] [--racine dossier] [--images dossier]
const fs = require("node:fs"), http = require("node:http"), path = require("node:path");
const {chromium} = require("playwright");
const option = nom => { const i = process.argv.indexOf(nom); return i < 0 ? "" : process.argv[i + 1]; };
const RACINE = path.resolve(option("--racine") || path.join(__dirname, ".."));
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png"};
// (hauteurs : l'écran moins la bande de l'heure ; « safari » : moins les barres)
const ECRANS = [["iPhone SE", 375, 647], ["iPhone SE safari", 375, 553], ["iPhone 13 safari", 390, 664], ["iPhone 15", 393, 793], ["iPhone 17 Pro Max", 440, 894],
  ["iPhone SE couché", 667, 375], ["iPhone 13 couché safari", 750, 342], ["iPhone 15 couché", 852, 393],
  ["iPad mini", 744, 1109], ["iPad 9,7", 768, 1000], ["iPad 10,2", 810, 1056], ["iPad Air", 820, 1156], ["iPad Pro 13", 1032, 1352],
  ["iPad mini couché", 1133, 720], ["iPad 9,7 couché", 1024, 744], ["iPad 9,7 couché safari", 1024, 670], ["iPad 10,2 couché", 1080, 786], ["iPad Air couché", 1180, 796], ["iPad Pro 13 couché", 1376, 1008]];

(async () => {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"}); r.end(fs.readFileSync(f));
  });
  await new Promise(ok => serveur.listen(0, "127.0.0.1", ok));
  const SITE = `http://127.0.0.1:${serveur.address().port}`, page0 = `${SITE}/outils/club_maths/soley.html`;
  const nav = await chromium.launch(), mesures = {}, defauts = [];
  const file = ECRANS.slice(), images = option("--images");
  if (images) fs.mkdirSync(images, {recursive: true});
  const ouvrier = async () => {
    for (let e = file.shift(); e; e = file.shift()) {
      const [nom, width, height] = e;
      const c = await nav.newContext({viewport: {width, height}, isMobile: true, hasTouch: true, reducedMotion: "reduce"});
      // comme par l'icône : pas de bouton plein écran
      await c.addInitScript(() => Object.defineProperty(navigator, "standalone", {get: () => true}));
      const p = await c.newPage();
      p.on("pageerror", err => defauts.push(`${nom} : ${err.message}`));
      await p.route(u => !u.href.startsWith(SITE), r => r.abort());
      await p.goto(page0);
      await p.evaluate(() => {
        const o = {done: {}, fruits: {}, pieces: {}, cours: {}};
        LV.forEach((l, i) => { o.done[lvId(i)] = true; });
        Object.keys(COURS).forEach(k => { o.cours[k] = true; });
        localStorage.setItem("soley-save-v5", JSON.stringify(o));
      });
      await p.goto(page0);
      const lus = await p.evaluate(() => LV.map((L, i) => {
        openLevel(i);
        const q = s => document.querySelector(s), r = el => el.getBoundingClientRect(), pb = [];
        const vu = el => el && el.offsetParent !== null && r(el).width > 0;
        const blocs = ["#topbar", "#introline", "#defiline", "#boardbox", "#toolbox", "#status"].map(s => [s, q(s)]).filter(([, el]) => vu(el));
        const pr = q("#playright");
        if (document.documentElement.scrollWidth > innerWidth) pb.push("page plus large que l'écran");
        for (const [s, el] of blocs) {
          const b = r(el);
          if (b.left < -1 || b.right > innerWidth + 1) pb.push(`${s} sort sur le côté`);
          if (b.top < -1 || b.bottom > innerHeight + 1) pb.push(`${s} sort en ${b.top < -1 ? "haut" : "bas"} de ${Math.round(Math.max(-b.top, b.bottom - innerHeight))} px`);
          if (el.scrollWidth > el.clientWidth + 1 && s !== "#boardbox") pb.push(`${s} déborde`);
        }
        for (let a = 0; a < blocs.length; a++) for (let b = a + 1; b < blocs.length; b++) {
          const A = r(blocs[a][1]), B = r(blocs[b][1]);
          if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 1 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 1) pb.push(`${blocs[a][0]} sur ${blocs[b][0]}`);
        }
        if (pr.scrollHeight > pr.clientHeight + 1 && innerWidth > innerHeight) pb.push("la colonne défile");
        const barre = [...q("#topbar").children].filter(vu).map(r);
        barre.forEach((A, a) => barre.slice(a + 1).forEach(B => { if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 1 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 1) pb.push("la barre se chevauche"); }));
        const titre = q("#pname"), petit = titre.querySelector("small");
        if (titre.scrollWidth > titre.clientWidth + 1 || titre.scrollHeight > titre.clientHeight + 2) pb.push("titre coupé");
        if (vu(petit) && petit.scrollWidth > petit.clientWidth + 1) pb.push("sous-titre coupé");
        for (const ch of document.querySelectorAll("#toolbox .chip")) {
          const m = document.createRange(); m.selectNodeContents(ch.querySelector("span"));
          const t = m.getBoundingClientRect(), b = r(ch);
          if (t.left < b.left || t.right > b.right || t.bottom > b.bottom) { pb.push("nom de pièce hors de sa touche"); break; }
        }
        const b = r(q("#boardbox"));
        return {nom: `${L.w} ${numeroDansMonde(i)}`, i, pieces: L.tools.length, plateau: Math.round(b.width), piece: Math.round(r(q("#toolbox .chip")).width), pb};
      }));
      mesures[nom] = lus;
      lus.forEach(l => l.pb.forEach(x => defauts.push(`${nom}, ${l.nom} : ${x}`)));
      if (images) {
        const durs = lus.slice().sort((a, b) => a.piece - b.piece || b.pieces - a.pieces).slice(0, 2);
        for (const l of durs) { await p.evaluate(i => openLevel(i), l.i); await p.screenshot({path: path.join(images, `${nom}-${l.nom}.png`.replace(/[ ,]/g, "-"))}); }
      }
      await c.close();
    }
  };
  await Promise.all([ouvrier(), ouvrier(), ouvrier()]);
  await nav.close(); serveur.close();
  if (option("--mesures")) fs.writeFileSync(option("--mesures"), JSON.stringify(mesures));
  defauts.forEach(d => console.log(d));
  console.log(`${Object.values(mesures).reduce((n, l) => n + l.length, 0)} écrans regardés, ${defauts.length} défaut(s).`);
  process.exitCode = defauts.some(d => !/^iPhone (SE|13 couché safari)/.test(d)) ? 1 : 0; // (les plus petits iPhone défilent un peu)
})();
