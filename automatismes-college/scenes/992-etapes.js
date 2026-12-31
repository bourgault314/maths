// « Calcul guidé », suite : les calculs en plusieurs étapes, écrits type par type.
// Une ligne : du texte avec {nombre} pour chaque case à remplir. La dernière garde un « ? » : c'est la réponse.
(function (root) {
  "use strict";
  const A = root.AUTO, S = root.SCENES, nu = A.nu, X = A.X;
  const NUM = /−?\d+(?:[\u202f\u00a0 ]\d{3}(?!\d))*(?:,\d+)?/g, val = t => Number(String(t).replace(/[\u202f\u00a0 ]/g, "").replace("−", "-").replace(",", ".")), nb = x => A.nb(A.arr(x)), par = x => (x < 0 ? `(${nb(x)})` : nb(x)), tr = x => `{${A.arr(x)}}`;
  const F = { "+": (a, b) => a + b, "−": (a, b) => a - b, "×": (a, b) => a * b, "÷": (a, b) => a / b };
  // une suite de calculs, une opération par ligne, dans le bon ordre
  function ops(expr) {
    const T = expr.replace(/\s|\u00a0|\u202f/g, "").replace(/²/g, "^2").match(/\d+(?:,\d+)?|\(−\d+(?:,\d+)?\)|[()+−×÷]|\^2/g).map(t => (/^[\d(]\d|^\d|^\(−/.test(t) ? val(t.replace(/[()]/g, "")) : t)), L = [];
    const fait = (a, o, b) => { const r = A.arr(F[o](a, b)); L.push([`${nb(a)} ${o} ${par(b)}`, r]); return r; };
    const simple = l => { l = l.slice(); for (let i = 0; i < l.length; i += 1) if (l[i] === "^2") { const r = A.arr(l[i - 1] * l[i - 1]); L.push([`${par(l[i - 1])}²`, r]); l.splice(i - 1, 2, r); i -= 1; } for (const G of ["×÷", "+−"]) for (let i = 1; i < l.length; i += 1) if (typeof l[i] === "string" && G.includes(l[i])) { l.splice(i - 1, 3, fait(l[i - 1], l[i], l[i + 1])); i -= 1; } return l[0]; };
    const l = T.slice(); let k; while ((k = l.indexOf(")")) >= 0) { const o = l.lastIndexOf("(", k); l.splice(o, k - o + 1, simple(l.slice(o + 1, k))); } simple(l);
    return L.map(([g, r], i) => (i === L.length - 1 ? `${g} = ?` : `${g} = ${tr(r)}`));
  }
  const cote = c => { const m = nu(c).match(/^[^=]*=\s*([^=]+?)\s*=/) || nu(c).match(/^([^=]+?)\s*=/); return m && m[1]; };
  const unite = () => (nu(R.c).match(/représente [\d,\s]+ ?(k?m)\b/) || [])[1] || "km"; // la même unité que la correction
  const R = {
    "PRO12b/0": n => [`${n[0]} − ${n[1]} = ${tr(n[2])}`, `${n[2]} ÷ ${n[3]} = ?`],
    "FRA14b/0": (n, q) => { const [k, r, u, t] = [n[1], n[0], n[3], n[4]]; return [`il reste ${tr(r)} parts`, `une part : ${k} ÷ ${r} = ${tr(u)}`, `en tout : ${t} × ${u} = ?`]; },
    "LIT01a/1": n => [`${n[2]} × ${n[3]} = ${tr(n[2] * n[3])}`, `${n[2] * n[3]} + ${n[4]} = ?`],
    "PRO03c/0": n => R.q.cases[0] !== A.arr(n[2] * n[1]) ? null : [`${nb(n[0] / n[1])} × ${tr(n[1])} = ${n[0]}`, `${nb(n[2])} × ${n[1]} = ?`],
    "GRA09b/0": (n, q) => q.cases[0] === n[0] ? null : [`diamètre : ${tr(n[0])}`, `${n[0]} ÷ 2 = ?`],
    "DEC07a/1": n => [`1 ÷ ${tr(n[2])} = ${tr(n[5])}`, "Je compte les graduations : ?"],
    "STA03a/2": (n, q) => { const f = nu(q.correction).match(/Total : ([\d +]+) = (\d+)\./), t = f && +f[2], e = q.cases[0] * t / 100; return t && 100 % t === 0 && Number.isInteger(e) ? [`${f[1]} = ${tr(t)}`, `${t} × ${tr(100 / t)} = 100`, `${e} × ${100 / t} = ?`] : null; },
    "STA03a/1": (n, q) => { const [a, b] = [...nu(q.enonce).matchAll(/\d+/g)].map(z => +z[0]).sort((x, y) => y - x); return 100 % a === 0 ? [`${a} × ${tr(100 / a)} = 100`, `${b} × ${100 / a} = ?`] : null; },
    "STA03c/0": (n, q) => { const t = +nu(q.enonce).match(/\d+/)[0], p = Math.round(q.cases[0] / t * 100), d = t / 10; return p % 10 || p < 20 || d % 1 ? null : [`10 % : ${t} ÷ 10 = ${tr(d)}`, `${p} % : ${d} × ${p / 10} = ?`]; },
    "STA06c/0": n => [`${n[0]} − 1 = ${tr(n[0] - 1)}`, `${n[0] - 1} ÷ 2 = ?`],
    "STA06a/1": (n, q) => { const m = nu(q.correction).match(/centre : (\S+) et (\S+)\./), a = val(m[1]), b = val(m[2]); return [`au centre : ${tr(a)} et ${tr(b)}`, `${nb(a)} + ${nb(b)} = ${tr(a + b)}`, `${nb(a + b)} ÷ 2 = ?`]; },
    "STA06b/0": n => [`nombre de valeurs : ${tr(n[0])}`, `au milieu : la ${tr(n[1])}<sup>e</sup>`, "cette valeur : ?"],
    "GEO13c/0": n => { const [a, b, c] = [n[0], n[1], n[2]], p = c === a + b; return [`${nb(Math.sqrt(a))}² = ${tr(a)}`, `${nb(Math.sqrt(b))}² = ${tr(b)}`, `${a} ${p ? "+" : "−"} ${b} = ?`]; },
    "GEO17h/2": n => [`${nb(n[0])} ÷ ${nb(n[1])} = ${tr(n[2])}`, "Dans le tableau, l’angle : ?"],
    "GEO16a/0": n => [`${nb(n[1])} × ${tr(n[2])} = ${nb(n[3])}`, n[6] != null && /÷/.test(R.c) ? `${nb(n[4])} ÷ ${nb(n[5])} = ?` : `${nb(n[4])} × ${nb(n[5])} = ?`],
    "GEO18b/0": n => [`${nb(n[0])} × ${tr(n[1])} = ${nb(n[2])}`, `${nb(n[3])} × ${nb(n[4])} = ?`],
    "GEO10a/1": n => [`${n[0]} + ${n[1]} + ${n[2]} = ${tr(n[3])}`, `${nb(n[3])} ÷ 2 = ?`],
    "GEO06c/0": n => [`${n[0]} + ${n[0]} = ${tr(n[2])}`, `180 − ${n[2]} = ?`],
    "PRO10a/1": n => [`${nb(n[0])} km = ${tr(n[1])} cm`, `${nb(n[1])} ÷ ${n[3]} = ?`],
    "PRO10b/0": n => [`1 cm représente ${tr(n[1])} ${unite()}`, `${nb(n[2])} × ${nb(n[1])} = ?`],
    "PRO10b/1": (n, q) => /représente/.test(nu(q.enonce)) ? null : [`1 cm représente ${tr(n[1])} ${unite()}`, `${nb(n[2])} ÷ ${nb(n[1])} = ?`],
    "FON04c/0": n => { const m = nu(R.c).match(/donc (−?\d*)𝑥 = (−?[\d,]+)/); if (!m) return null; const a = m[1] === "" ? 1 : m[1] === "−" ? -1 : val(m[1]), b = val(m[2]); return Math.abs(a) === 1 ? null : [`${nb(a)}${X} = ${tr(b)}`, `${X} = ${nb(b)} ÷ ${par(a)} = ?`]; },
    "GRA16c/0": n => /En 1 s :/.test(R.c) ? [`en 1 h : ${tr(n[1])} m`, `en 1 s : ${nb(n[1])} ÷ ${nb(3600)} = ?`] : null,
    "GRA15b/0": (n, q) => { const e = nu(q.enonce), d = val(e.match(/([\d,]+)\s?(?:cm|m)\b/)[1]), r = /diamètre/.test(e) ? d / 2 : d, c = r ** 3, m = /moitié/.test(e); return [...(/diamètre/.test(e) ? [`rayon : ${nb(d)} ÷ 2 = ${tr(r)}`] : []), `${nb(r)}³ = ${tr(c)}`, `un tiers : ${nb(c)} ÷ 3 = ${tr(c / 3)}`, ...(m ? [`quatre tiers : 4 × ${nb(c / 3)} = ${tr(4 * c / 3)}`, `la moitié : ${nb(4 * c / 3)} ÷ 2 = ?`] : [`quatre tiers : 4 × ${nb(c / 3)} = ?`])]; },
    "GRA15c/1": (n, q) => { const e = nu(q.enonce), d = val(e.match(/([\d,]+)\s?(?:cm|m)\b/)[1]), r = /diamètre/.test(e) ? d / 2 : d, c = A.arr(r * r * r); if (r > 12 || r % 1) return null; return [...(/diamètre/.test(e) ? [`rayon : ${nb(d)} ÷ 2 = ${tr(r)}`] : []), `${nb(r)} × ${nb(r)} × ${nb(r)} = ${tr(c)}`, `${nb(c)} × 4 = ${tr(4 * c)}`, `${nb(4 * c)} ÷ 3 = ?`]; },
    "GRA18a/0": n => { const [r, h, v, H, w] = [n[0], n[1], n[2], n[4], n[6]]; return n.length < 8 ? null : [`cylindre : ${r} × ${r} × ${h} = ${tr(v)}`, `cône : ${r} × ${r} × ${H} ÷ 3 = ${tr(w)}`, `${v} + ${w} = ?`]; },
    "GRA18a/1": n => [`pavé : ${n[0]} × ${n[1]} × ${n[2]} = ${tr(n[3])}`, `pyramide : ${n[4]} × ${n[5]} × ${n[6]} ÷ 3 = ${tr(n[8])}`, `${n[3]} + ${n[8]} = ?`],
    "GRA18a/2": n => [`pavé : ${n[0]} × ${n[1]} × ${n[2]} = ${tr(n[3])}`, `trou : ${n[4]} × ${n[5]} × ${n[6]} = ${tr(n[7])}`, `${n[3]} − ${n[7]} = ?`],
    "GRA17b/0": n => [`${nb(n[0])} ÷ ${nb(n[1])} = ${tr(n[2])}`, /4 × 4 × 4|(\d) × \1 × \1/.test(R.c) ? `? × ? × ? = ${nb(n[2])}` : `? × ? = ${nb(n[2])}`].filter((_, i, l) => i < 2 && (A.arr(R.q.cases[0] ** 2) === n[2] || A.arr(R.q.cases[0] ** 3) === n[2])),
    "ESP07c/0": n => { const m = nu(R.c).match(/: ([\d,]+)² − ([\d,]+)² = (\S+) − (\S+) = ([^,]+),/); return m && [`${m[1]}² = ${tr(val(m[3]))}`, `${m[2]}² = ${tr(val(m[4]))}`, `${m[3]} − ${m[4]} = ${tr(val(m[5]))}`, `? × ? = ${m[5]}`]; },
    "STA08b/0": n => { const m = nu(R.c).match(/: (\d+) × (0,\d+) = ([\d,]+)\. Je prends la (\d+)/), v = m && val(m[3]); return m && [`${m[1]} × ${m[2]} = ${tr(v)}`, ...(v % 1 ? [`l’entier juste au-dessus : ${tr(+m[4])}`] : []), "la valeur à cette place : ?"]; },
    "STA08b/1": n => [`${n[0]} × ${nb(n[1])} = ${tr(n[2])}`, `la ${n[2]}<sup>e</sup> note : ?`],
    "ARI03b/0": () => { const m = nu(R.c).match(/^(.+) = (\d+), et (\d+) ÷/); return m && [`${m[1]} = ${tr(+m[2])}`, `${m[3]} ÷ ${m[2]} = ?`]; },
    "FRA03a/0": n => n[2] > 1 ? [`${n[0]} ÷ ${n[1]} = ${tr(n[0] / n[1])}`, `${n[0] / n[1]} × ${n[2]} = ?`] : null,
    "FON03a/0": n => n.length > 2 ? [...n.slice(1, -1).map((v, i) => `étape ${i + 1} : ${tr(v)}`), `étape ${n.length - 1} : ?`] : null,
    "ALG00b/1": () => { const m = nu(R.c).match(/^(\d+) × (\d+) \+ (\d+) = (\d+)/), q = R.q; if (!m) return null; const [a, b, c, d] = m.slice(1).map(Number); return q.cases[0] === b && new RegExp(`\\b${c}\\b`).test(nu(q.dessin + q.enonce)) ? [`${d} − ${c} = ${tr(d - c)}`, `${a} × ? = ${d - c}`] : null; },
    "GRA11a/1": n => { const m = nu(R.c).match(/^(\S+) (c?m) = (\S+) (c?m)\. (\S+) × (\S+) =/); return m && [`${m[1]} ${m[2]} = ${tr(val(m[3]))} ${m[4]}`, `${m[5]} × ${m[6]} = ?`]; },
    "GEO07b/0": () => { const m = nu(R.c).match(/180 − (\d+) − (\d+) = \d+/), t = m && +m[1] + +m[2]; return m && [`${m[1]} + ${m[2]} = ${tr(t)}`, `180 − ${t} = ?`]; },
    "ALG04c/0": n => { const m = nu(R.c).match(/^(\d+) × (\d+) \+ (\d+) × (\d+) = (\d+)$/); if (!m) return null; const [a, b, c, d] = m.slice(1).map(Number); return [`premier dessin : ${a} × ${b} = ${tr(a * b)}`, `deuxième dessin : ${c} × ${d} = ${tr(c * d)}`, `${a * b} + ${c * d} = ?`]; },
    "GEO03e/1": null
  };
  R["GEO16b/0"] = R["GEO16a/0"]; R["STA06b/1"] = R["STA06b/0"]; delete R["GEO03e/1"];
  // les autres : la correction est un seul calcul, je le déroule
  const O = "FON02a/0 FON02b/0 GRA12a/0 GRA14a/0 GRA15a/0 ALG02a/0 GRA17a/1 PRB06b/0 GEO07b/0 FRA03a/0 STA02a/0".split(" ").filter(k => !R[k]);
  const poser = (k, f) => S.aide(k, q => { if (!q.cases || q.cases.length > 1) return null; if (k === "GRA15b/0") q.aides = q.aides.filter(a => a.geste !== "etapes"); if (q.aides.some(a => a.geste === "etapes")) return null; R.q = q; const brut = nu(q.correction); R.c = brut.replace(/\u00a0/g, " "); let l; try { l = f((brut.match(NUM) || []).map(val), q); } catch (e) { l = null; } if (!l || l.length < 2 || /NaN|undefined|Infinity/.test(l.join())) return null; const L = l.slice(0, -1).map(t => { const v = []; return { h: t.replace(/\{(-?[\d.]+)\}/g, (m, x) => { v.push(+x); return "\uE000"; }), v }; }); if (L.some(z => !z.v.length)) return null; return { nom: "Calcul guidé", geste: "etapes", lignes: L, dernier: l[l.length - 1].replace("?", "<b>?</b>"), t: L.length > 1 ? "Remplis chaque ligne, une par une." : "Remplis d’abord cette ligne." }; }, { place: 99 });
  Object.keys(R).filter(k => /\//.test(k)).forEach(k => poser(k, R[k]));
  O.forEach(k => poser(k, () => { const e = cote(R.c); return e && /^(π × )?[\d ,\u202f()+−×÷²]+$/.test(e) ? ops(e.replace("π × ", "")) : null; }));
  S.ops = ops;
})(typeof globalThis !== "undefined" ? globalThis : this);
