/* Essayer un plateau de Solèy coup par coup, dans le vrai jeu (23/12/2026).
 *
 * Le vrai jeu s'ouvre dans un vrai navigateur ; un coup = une pièce ; chaque coup rend une
 * image et ce que l'écran montre, en mots. L'outil ne lit ni `sol`, ni `hint`, ni le solveur.
 * Il sert à regarder un plateau à l'essai avant de le montrer, et à refaire une suite de coups.
 *
 *   node tests/soley/jouer.cjs nouveau <partie> lagon-8            niveau du jeu (numéro de sa carte)
 *   node tests/soley/jouer.cjs nouveau <partie> candidat.json      plateau à l'essai (voir ci-dessous)
 *   node tests/soley/jouer.cjs poser    <partie> <pièce> <case>    ex. poser p1 3 D5
 *   node tests/soley/jouer.cjs enlever  <partie> <case>
 *   node tests/soley/jouer.cjs deplacer <partie> <case> <case>
 *   node tests/soley/jouer.cjs vider    <partie>                   tout recommencer
 *   node tests/soley/jouer.cjs voir     <partie>                   revoir l'écran sans jouer
 *   node tests/soley/jouer.cjs journal  <partie>                   relire les coups
 *   --note "…"  (facultatif) garde une remarque dans le journal
 *
 * Parties dans $SOLEY_PARTIES (par défaut /tmp/soley-parties/<partie>/) : partie.json, journal.md,
 * une image par coup. Les cases se nomment comme aux échecs : colonne A, B, C… puis ligne 1, 2, 3…
 * depuis le HAUT. Les lettres, les chiffres et les numéros des pièces sont ajoutés autour du jeu.
 *
 * Candidat : le bloc d'un niveau en JSON (un objet, ou la liste d'atelier-niveaux.mjs avec un seul
 * niveau SANS carte ASCII), outils en tableaux ["b",0,1] ["s2",1,0,2] ["s3",1,0,1,2] ["mg",2,0,1]
 * ["x2",1,1] ["x3",1,1] ; pièces scellées [["s2",1,0,2],x,y].
 */
const fs = require("fs"), path = require("path"), http = require("http");
const { chromium } = require("playwright");

const RACINE = path.resolve(__dirname, "../..");
const PARTIES = process.env.SOLEY_PARTIES || "/tmp/soley-parties";
const [cmd, nom, ...reste] = process.argv.slice(2);
const stop = (m) => { console.error(m); process.exit(1); };
if (!cmd || !/^[\w-]+$/.test(nom || "")) stop("Usage : voir l'en-tête de tests/soley/jouer.cjs");
const iNote = reste.indexOf("--note");
const note = iNote >= 0 ? (reste[iNote + 1] || "").trim() : "";
const args = iNote >= 0 ? reste.slice(0, iNote) : reste;
const D = path.join(PARTIES, nom), F = path.join(D, "partie.json"), J = path.join(D, "journal.md");

const lireCase = (t) => {
  const m = /^([A-Za-z])(\d{1,2})$/.exec(t || "");
  if (!m) stop(`Case « ${t} » illisible : écris par exemple D5.`);
  return { x: m[1].toUpperCase().charCodeAt(0) - 65, y: +m[2] - 1 };
};
const nomCase = (x, y) => String.fromCharCode(65 + x) + (y + 1);

if (cmd === "journal") { console.log(fs.readFileSync(J, "utf8")); process.exit(0); }

let P;
if (cmd === "nouveau") {
  if (fs.existsSync(F)) stop(`La partie « ${nom} » existe déjà : choisis un autre nom.`);
  if (!args[0]) stop("Quel niveau ? Par exemple lagon-8, ou un fichier .json.");
  P = { niveau: args[0], candidat: args[0].endsWith(".json") ? [].concat(JSON.parse(fs.readFileSync(args[0], "utf8")))[0] : null, posees: [], coups: 0 };
  if (P.candidat) for (const k of ["sol", "solMin", "hint"]) delete P.candidat[k];
  fs.mkdirSync(D, { recursive: true });
  fs.writeFileSync(J, `# Partie ${nom} — ${args[0]}\n`);
} else {
  if (!fs.existsSync(F)) stop(`Pas de partie « ${nom} » : commence par « nouveau ».`);
  P = JSON.parse(fs.readFileSync(F, "utf8"));
}
const joue = ["poser", "enlever", "deplacer", "vider"].includes(cmd);
if (!joue && !["nouveau", "voir"].includes(cmd)) stop(`Commande inconnue : ${cmd}`);

const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };
const serveur = http.createServer((q, r) => {
  const p = path.join(RACINE, path.normalize(decodeURIComponent(q.url.split("?")[0])));
  if (!p.startsWith(RACINE)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": MIME[path.extname(p)] || "application/octet-stream" }); r.end(d);
  });
});

/* ---- dans la page : ce que l'écran montre, en mots (pour ne pas perdre sur un détail mal vu) ---- */
function decrire() {
  const L = LV[cur], S = simulate(), dir = ["le haut", "la droite", "le bas", "la gauche"];
  const cote = (d) => ["le bas", "la gauche", "le haut", "la droite"][d];   /* côté d'où VIENT un rayon qui va vers d */
  const C = (x, y) => String.fromCharCode(65 + x) + (y + 1), v = (f) => fstr(red(f));
  const piece = (d) => d.t === "m" ? `lentille + (reçoit par ${d.ins.map(cote).join(" et par ")}, sort vers ${dir[d.out]})`
    : `${{ b: "miroir", s2: "prisme ÷2", s3: "prisme ÷3", x2: "loupe ×2", x3: "loupe ×3" }[d.t]} (reçoit par ${cote(d.in)}, sort vers ${(d.outs || [d.out]).map((o) => dir[o]).join(" et vers ")})`;
  const o = [`Plateau : colonnes A à ${C(L.cols - 1, 0)[0]}, lignes 1 à ${L.rows}.`, `Consigne : ${document.getElementById("introline").textContent.trim()}`];
  L.suns.forEach((s) => o.push(`Soleil en ${C(s.x, s.y)} : rayon ${v(s.val || [1, 1])} vers ${dir[s.dir]}.`));
  L.targets.forEach((t, i) => {
    const st = S.stats[i], etat = { none: "rien reçu", multi: "reçoit deux rayons, refusé", ok: "SERVIE", wrong: st.got ? `reçoit ${v(st.got)}, ce n'est pas ça` : "" }[st.st];
    o.push(`Case en ${C(t.x, t.y)} : veut ${t.disp || v(t.need)}${t.porte !== undefined ? `, ouverte seulement par ${dir[t.porte]}` : ""} — ${etat}.`);
  });
  (L.fruits || []).forEach((f) => o.push(`Fruit en ${C(f[0], f[1])}${f[2] ? ` (marqué ${v(f[2])})` : ""} — ${S.fruits.has(f[0] + "," + f[1]) ? "traversé" : "pas pris"}.`));
  if (L.rocks.length) o.push(`Obstacles : ${L.rocks.map((r) => C(r[0], r[1])).join(" ")}.`);
  (L.gates || []).forEach((g) => o.push(`Passe en ${C(g.x, g.y)} : ≤ ${v(g.max)}, se traverse ${g.sens === "v" ? "de haut en bas ou de bas en haut" : "de gauche à droite ou de droite à gauche"}.`));
  (L.fixed || []).forEach((f) => o.push(`Pièce scellée en ${C(f[1], f[2])} : ${piece(f[0])}.`));
  const pris = new Set(Object.values(state.placed).map((p) => p.ti));
  o.push("Boîte :"); L.tools.forEach((d, i) => { if (!pris.has(i)) o.push(`  pièce ${i + 1} : ${piece(d)}`); });
  if (pris.size === L.tools.length) o.push("  (vide)");
  const pl = Object.entries(state.placed);
  if (pl.length) { o.push("Posées :"); pl.forEach(([k, p]) => { const [x, y] = k.split(",").map(Number); o.push(`  ${C(x, y)} : pièce ${p.ti + 1}, ${piece(p.def)}${S.flows[k] && S.flows[k].ins.length ? "" : " — aucun rayon ne l'allume"}`); }); }
  o.push("Rayons :");
  S.segs.forEach((g) => {
    const dx = Math.sign(g.x2 - g.x1), dy = Math.sign(g.y2 - g.y1), d = dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3;
    const nx = Math.round(g.x2 + dx * 0.45), ny = Math.round(g.y2 + dy * 0.45), hors = nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows;
    o.push(`  ${v(g.val)} part de ${C(Math.round(g.x1), Math.round(g.y1))} vers ${dir[d]}, ${g.targetIndex >= 0 ? `entre dans la case ${C(L.targets[g.targetIndex].x, L.targets[g.targetIndex].y)}` : hors ? "sort du plateau" : `s'arrête en ${C(nx, ny)}`}`);
  });
  return { texte: o.join("\n"), gagne: S.win, fruits: S.fruits.size, sur: (L.fruits || []).length };
}
/* repères ajoutés autour du jeu : lettres, chiffres, numéros des pièces */
function reperes() {
  document.querySelectorAll(".rep-joueur").forEach((e) => e.remove());
  const L = LV[cur], g = geoPlateau(), t = g.sc * CS;
  const mot = (s, x, y, c) => { const e = document.createElement("div"); e.className = "rep-joueur"; e.textContent = s;
    e.style.cssText = `position:fixed;left:${x}px;top:${y}px;transform:translate(-50%,-50%);z-index:99;font:700 13px sans-serif;color:${c || "#fff"};background:#000a;padding:1px 4px;border-radius:4px;pointer-events:none`; document.body.append(e); };
  for (let x = 0; x < L.cols; x++) mot(String.fromCharCode(65 + x), g.ox + (x + .5) * t, g.oy + 8);
  for (let y = 0; y < L.rows; y++) mot(y + 1, g.ox + 8, g.oy + (y + .5) * t);
  document.querySelectorAll("#toolbox [data-i],#toolbox .tool").forEach((e, k) => { const r = e.getBoundingClientRect(); mot(+(e.dataset.i ?? k) + 1, r.left + 10, r.top + 10, "#ffe27a"); });
}

(async () => {
  await new Promise((r) => serveur.listen(0, "127.0.0.1", r));
  const nav = await chromium.launch();
  try {
    const pg = await (await nav.newContext({ viewport: { width: 1180, height: 760 }, reducedMotion: "reduce" })).newPage();
    await pg.addInitScript(() => { try { localStorage.setItem("mathsgo_cookies_choix", "refuse"); } catch (e) { /* rien */ } });
    await pg.route((u) => u.hostname !== "127.0.0.1", (r) => r.abort());
    await pg.goto(`http://127.0.0.1:${serveur.address().port}/outils/club_maths/soley.html?classe`);
    await pg.waitForFunction(() => typeof openLevel === "function" && typeof LV !== "undefined");
    const i = await pg.evaluate(({ niveau, c }) => {
      if (c) {
        const f = { b, s2, s3, mg, m: mg, x2, x3 }, outil = ([t, ...a]) => f[t](...a);
        LV.push({ sub: "", rocks: [], fruits: [], ...c, w: c.w || "lagon", name: c.name || "À l'essai",
          tools: c.tools.map(outil), ...(c.fixed ? { fixed: c.fixed.map(([d, x, y]) => [outil(d), x, y]) } : {}), sol: [] });
        return LV.length - 1;
      }
      const m = /^([a-z]+)-(\d+)$/.exec(niveau); return m ? ordreMonde(m[1])[m[2] - 1] ?? -1 : -1;
    }, { niveau: P.niveau, c: P.candidat });
    if (i < 0) stop(`Niveau « ${P.niveau} » introuvable.`);
    await pg.evaluate((k) => { openLevel(k); document.getElementById("winov").style.visibility = "hidden"; }, i);
    await pg.waitForTimeout(200);
    await pg.evaluate(() => { if (typeof fermerCours === "function") { try { fermerCours(); } catch (e) { /* pas de cours ouvert */ } } });
    /* on rejoue les pièces déjà posées (sans déclencher la fête), puis le coup demandé */
    const refus = await pg.evaluate(({ posees, cmd, a }) => {
      const occ = (x, y) => x < 0 || y < 0 || x >= LV[cur].cols || y >= LV[cur].rows || caseOccupee(x, y);
      const mettre = (ti, x, y) => { state.placed[x + "," + y] = { def: LV[cur].tools[ti], ti }; };
      state.placed = {}; posees.forEach((p) => mettre(...p));
      if (cmd === "poser") {
        if (!(a.ti >= 0 && a.ti < LV[cur].tools.length)) return "Il n'y a pas de pièce avec ce numéro.";
        if (Object.values(state.placed).some((p) => p.ti === a.ti)) return "Cette pièce est déjà posée : déplace-la.";
        if (occ(a.x, a.y)) return "Cette case n'est pas libre.";
        mettre(a.ti, a.x, a.y);
      } else if (cmd === "enlever" || cmd === "deplacer") {
        const p = state.placed[a.x + "," + a.y]; if (!p) return "Aucune de tes pièces n'est là.";
        delete state.placed[a.x + "," + a.y];
        if (cmd === "deplacer") { if (occ(a.x2, a.y2)) return "La case d'arrivée n'est pas libre."; mettre(p.ti, a.x2, a.y2); }
      } else if (cmd === "vider") state.placed = {};
      return "";
    }, { posees: P.posees, cmd, a: cmd === "poser" ? { ti: +args[0] - 1, ...lireCase(args[1]) }
      : cmd === "enlever" ? lireCase(args[0])
      : cmd === "deplacer" ? { ...lireCase(args[0]), ...(({ x, y }) => ({ x2: x, y2: y }))(lireCase(args[1])) } : {} });
    if (refus) stop(refus);
    await pg.evaluate(() => { celebrating = true; try { redraw(); } finally { celebrating = false; } });
    await pg.waitForTimeout(150); await pg.evaluate(reperes);
    P.posees = await pg.evaluate(() => Object.entries(state.placed).map(([k, p]) => [p.ti, ...k.split(",").map(Number)]));
    const e = await pg.evaluate(decrire);
    if (joue) P.coups++;
    const img = path.join(D, `coup-${String(P.coups).padStart(3, "0")}.png`);
    await pg.screenshot({ path: img });
    fs.writeFileSync(F, JSON.stringify(P));
    const bilan = e.gagne ? `GAGNÉ avec ${P.posees.length} pièce(s), fruits ${e.fruits}/${e.sur}.` : "";
    if (joue) fs.appendFileSync(J, `\n**${P.coups}. ${cmd} ${args.join(" ")}**${note ? ` — ${note}` : ""}${bilan ? `\n\n> ${bilan}` : ""}\n`);
    console.log(`Coup ${P.coups}. Image : ${img}\n${e.texte}${bilan ? `\n${bilan}` : ""}`);
  } finally { await nav.close(); serveur.close(); }
})().catch((e) => stop(e.stack || String(e)));
