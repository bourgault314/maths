// La même question à choisir ou à écrire : au brevet, il faut parfois donner la réponse.
// Une graine paire pose le choix, une graine impaire la réponse à écrire (« Je tente » : toujours à écrire).
(function (root) {
  "use strict";
  const A = root.AUTO, S = root.SCENES, X = "<i class=\"x\">𝑥</i>", nu = t => A.nu(t).replace(/&lt;/g, "<").replace(/&gt;/g, ">"), bon = q => q.choix[q.bon || 0];
  const ecrire = (cles, f) => [].concat(cles).forEach(k => { const [id, i] = k.split("/"), s = A.parId(id).sortes[+i]; if (!s) throw new Error("à écrire : " + k); s.ecrire = f; });
  const autres = q => q.choix.map((c, i) => [c, (q.phrases || [])[i] || "", i]).filter(z => z[2] !== (q.bon || 0));

  // ---- une expression ou une équation : chaque nombre devient une case, le signe s'écrit avec lui ----
  const trous = t => { t = String(t).replace(/\u00a0/g, " "); if (/<sup|class="fr"|\(\s*<i|[²³×÷]|√/.test(t.replace(/𝑓<\/i>\(<i class="x">𝑥<\/i>\)/, ""))) return null; const v = [], s = []; const g = t.replace(/(<[^>]*>)|( [+−] |−)?(\d[\d\u202f]*(?:,\d+)?)/g, (m, b, op, n) => { if (b) return b; const x = +n.replace(/\u202f/g, "").replace(",", ".") * (/−/.test(op || "") ? -1 : 1); if (op && op.length === 3) { s.push(v.length); v.push(x); return " □"; } v.push(x); return "□"; }); return v.length ? { g, v, s } : null; };
  const expression = (o = {}) => q => { const b = trous(bon(q)); if (!b || !/<i/.test(b.g)) return null; if (o.si && !o.si(b)) return null; const er = autres(q).map(([c, p]) => { const z = trous(c); return z && z.g === b.g && z.s.join() === b.s.join() ? [z.v, p] : null; }).filter(Boolean); return { gabarit: b.g, cases: b.v, signes: b.s, erreurs: er, ...(o.dit ? { enonce: o.dit(q.enonce) } : {}), ...(o.accepte ? { accepte: o.accepte(b) } : {}) }; };
  const pareil = v => w => { const k = w[0] / v[0]; return isFinite(k) && k > 0 && v.every((x, i) => Math.abs(w[i] - k * x) < 1e-9); };
  ecrire(["LIT05b/0", "FON03b/0", "FON08a/0", "FON08a/1", "FON08b/0", "FON07b/0"], expression());
  ecrire("LIT05a/0", expression());
  ecrire(["LIT19a/0"], expression({ dit: t => t.replace(/Quelle équation traduit[^?]*\?/, "Complète l’équation.") }));
  // un périmètre s'écrit aussi avec sa moitié ; deux offres s'écrivent dans les deux sens
  ecrire("LIT19c/0", expression({ accepte: b => pareil(b.v), dit: t => t.replace(/Quelle équation permet de trouver (.*?) \?/, "Complète l’équation qui permet de trouver $1.") }));
  ecrire("LIT19d/0", expression({ accepte: b => w => b.v.length === 4 && [w[2], w[3], w[0], w[1]].every((x, i) => x === b.v[i]), dit: t => t.replace(/Quelle équation[^?]*\?/, "Complète l’équation.") }));
  // la première étape d'une équation : on écrit le résultat du calcul
  ecrire("LIT14a/0", q => { const val = t => { const m = nu(t).match(/^(.*?𝑥) = ([\d,\u202f]+)(?: ([+−]) ([\d,\u202f]+))?$/); if (!m) return null; const n = x => +x.replace(/\u202f/g, "").replace(",", "."); return [m[1], m[4] ? A.arr(m[3] === "+" ? n(m[2]) + n(m[4]) : n(m[2]) - n(m[4])) : n(m[2])]; }, b = val(bon(q)); if (!b) return null; const g = String(bon(q)).split(" = ")[0]; return { enonce: q.enonce.replace(/Quelle égalité obtient-on d’abord \?/, "Complète la première étape."), gabarit: g + " = □", cases: [b[1]], erreurs: autres(q).map(([c, p]) => { const z = val(c); return z && z[0] === b[0] && z[1] !== b[1] ? [z[1], p] : null; }).filter(Boolean) }; });

  // ---- des longueurs à placer ----
  const segs = t => (nu(t).match(/[A-Z]{2}/g) || []), uniq = l => [...new Set(l)], canon = l => uniq(l).sort();
  ecrire("GEO12a/1", q => { const m = nu(bon(q)).match(/([A-Z]{2})² = ([A-Z]{2})² \+ ([A-Z]{2})²/); if (!m) return null; const [, h, a, b] = m; return { enonce: q.enonce.replace("L’égalité de Pythagore est…", "Écris l’égalité de Pythagore."), long: false, gabarit: "□² = □² + □²", mots: canon([h, a, b]), cases: [h, a, b], accepte: w => w[0] === h && w[1] === b && w[2] === a, erreurs: [[[a, h, b], `[${a}] n’est pas l’hypoténuse.`], [[a, b, h], `[${a}] n’est pas l’hypoténuse.`], [[b, a, h], `[${b}] n’est pas l’hypoténuse.`], [[b, h, a], `[${b}] n’est pas l’hypoténuse.`]] }; });
  ecrire("GEO17b/0", q => { const s = segs(bon(q)), tous = canon(q.choix.flatMap(segs)), f = String(q.enonce).replace(/<\/?span[^>]*>/g, x => x), g = f.replace(/^<span class="gros">/, "").replace(/ = \?<\/span>$/, ""); if (s.length !== 2 || tous.length !== 3 || g === f) return null; return { enonce: "Écris le rapport avec deux longueurs.", gabarit: `${g} = ${A.frac("□", "□")}`, mots: tous, cases: s, erreurs: autres(q).map(([c, p]) => [segs(c), p]) }; });
  ecrire(["GEO15a/0", "GEO15b/0"], q => { const s = segs(bon(q)); if (s.length !== 6) return null; const tous = canon(q.choix.flatMap(segs)); return { enonce: q.enonce.replace(/Quelles égalités sont toujours vraies \?/, "Complète les égalités de Thalès."), long: false, gabarit: `${A.frac(s[0], "□")} = ${A.frac("□", "□")} = ${A.frac(s[4], "□")}`, mots: uniq([...tous.filter(x => s.includes(x) && x !== s[0] && x !== s[4]), ...tous.filter(x => !s.includes(x))]).sort(), cases: [s[1], s[2], s[3], s[5]], erreurs: autres(q).map(([c, p]) => { const z = segs(c); return [[z[1], z[2], z[3], z[5]], p]; }) }; });
  ecrire("GEO15c/0", q => { const e = String(q.enonce), k = e.indexOf('<span class="gros">'), f = e.indexOf("Par quoi remplacer"); if (k < 0 || f < 0) return null; const g = e.slice(k + 19, f).replace(/<\/span>$/, ""); if ((g.match(/\?/g) || []).length !== 1) return null; return { enonce: e.slice(0, k).replace(/<br>$/, "") + " Complète.", gabarit: g.replace("?", "□"), mots: canon(q.choix.map(nu)), cases: [nu(bon(q))], erreurs: autres(q).map(([c, p]) => [[nu(c)], p]) }; });

  // ---- une inéquation : le signe et le nombre ----
  ecrire("LIT18b/0", q => { const M = ["<", "≤", ">", "≥"], lire = t => { const m = nu(t).match(/𝑥 ([<>≤≥]) (−?[\d,]+)$/); return m && [m[1], +m[2].replace("−", "-").replace(",", ".")]; }, b = lire(bon(q)); return b && { gabarit: `${X} □ □`, mots: M, cases: b, erreurs: autres(q).map(([c, p]) => [lire(c), p]).filter(z => z[0]) }; });

  // ---- une formule de tableur, touche par touche ----
  ecrire("STA09b/0", q => { const t = c => nu(c).match(/[A-Z]+\d+|\d+|[=+*()]/g) || [], b = t(bon(q)), M = uniq(["=", ...uniq([...b, ...q.choix.flatMap(t)]).filter(x => /[A-Z]/.test(x)).sort(), "+", "*", ...uniq([...b, ...q.choix.flatMap(t)]).filter(x => /^[\d()]+$/.test(x))]); if (M.length > 10 || b.length > 10) return null; const val = l => { try { return Function("return " + l.slice(1).map(x => /[A-Z]/.test(x) ? { A: 3.7, B: 11.3, C: 23.1, D: 41.9 }[x[0]] || 5.3 : x).join(" "))(); } catch (e) { return null; } }, v = val(b); return { gabarit: "□", mots: M, suite: true, cases: [b.join("")], accepte: w => { const l = t(w[0]); return l[0] === "=" && l.filter(x => x === "=").length === 1 && l.join("") === w[0] && v != null && Math.abs(val(l) - v) < 1e-9; }, erreurs: autres(q).map(([c, p]) => [[t(c).join("")], p]) }; });
  A.ECRIRE = ecrire;
})(globalThis);
