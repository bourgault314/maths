// Automatismes du collège — la carte « À retenir » : la règle, un exemple résolu,
// et « Voir les étapes » : le même exemple se refait, étape par étape, en mouvement.
// Comme dans Défi calcul. Sert à l'élève (la feuille, la fin d'un cours, le carnet) et au tableau.
(function (root) {
  "use strict";
  const A = root.AUTO, V = root.VUE, ANIM = root.ANIM, h = V.h;
  // une formule en mots : le signe « = » commence la deuxième ligne ; une égalité courte n'est jamais coupée
  const E = "[ \\u00a0]", lignes = t => {
    t = t.replace(/P\(A (et|ou) B\)/g, "P(A\u00a0$1\u00a0B)").replace(/^(P\(A\u00a0ou\u00a0B\))[ \u00a0]=/, "$1<br>=");
    const m = A.nu(t).length > 32 && !/<|[.;,]/.test(t) && t.match(new RegExp(`^([^=]*[a-zà-ÿ)]{2,}[^=]*?)${E}=${E}([^=]*[a-zà-ÿ]{4,}[^=]*)$`));
    if (m) return `${m[1]}<br>=\u00a0${m[2].replace(/\u00a0([×÷+\u2212])\u00a0/g, " $1\u00a0")}`;
    return t.replace(/<span class="fr">(?:<span>[^<]*<\/span>){2}<\/span>[ \u00a0]=[ \u00a0][\d,]+…?/g, y => `<span class="nob">${y}</span>`).replace(/(<[^>]*>)|([^<]+)/g, (z, b, x) => b || x.replace(new RegExp(`(?:[A-Z]{2}²?|[a-z√]?\\d+²?|𝑥²|[a-z]|km)${E}[=<>]${E}[^.,;:!?(= ]{1,22}`, "g"), y => `<span class="nob">${y}</span>`));
  };
  const regle = id => h("ul", { class: "retenir", html: (A.parId(id).retenir || []).map(t => `<li>${lignes(t)}</li>`).join("") });
  // un cours pas à pas : q.ensemble = [[dessin, phrase, geste, durée]…] ; o.fini : commencer par le dessin fini
  function film(q, o = {}) {
    const n = q.ensemble.length, des = k => { for (let z = k; z >= 0; z -= 1) if (q.ensemble[z][0]) return q.ensemble[z][0]; return q.dessin || ""; };
    // la réponse à un choix : des phrases l'une sous l'autre, des nombres dans l'ordre ; un dessin est déjà au-dessus
    const nbr = t => +A.nu(t).replace(/[\s\u00a0\u202f]/g, "").replace("−", "-").replace(",", "."), bonne = (() => { if (q.cases) return ""; if (!q.multi || q.ordre) { const t = A.reponseEcrite(q); return /<svg/.test(t) && des(n - 1) !== q.dessin ? "" : t; } const l = q.bons.map(i => q.multi[i]); if (l.some(t => /<svg/.test(t))) return ""; if (l.every(t => !isNaN(nbr(t)))) l.sort((a, b) => nbr(a) - nbr(b)); return l.join(l.some(t => A.nu(t).length > 14) ? "<br>" : " ; "); })();
    // le dessin fini ne montre parfois que le calcul : la figure de la question reste au-dessus
    const riche = t => (/<svg/.test(t) ? 1 : 0) + (/<table|class="tab/.test(t) ? 2 : 0) + (/class="(blocs|prog)/.test(t) ? 4 : 0), avec = d => { const q0 = q.dessin || ""; const a = riche(q0), b = riche(d); return o.fini && neuf && (o.deux || (a & 4) && !(b & 4) || !(a & b) && a) ? q0 + `<div class="fini-c">${d}</div>` : d; };
    let k = o.fini ? n - 1 : 0, vu = null, neuf = true;
    // le calcul final est parfois déjà le dessin : on ne l'écrit pas deux fois
    const net = t => A.nu(t).replace(/[\s\u00a0\u202f.]/g, ""), deja = d => !/<svg|<table/.test(d) && d && net(d).endsWith(net(A.reponseEcrite(q)));
    const f = h("div", { class: "figure" }), g = h("div", { class: "gab" }), t = h("div", { class: "phrase", "aria-live": "polite" }), av = h("button", { type: "button", class: "b2" }, "Revenir"), ap = h("button", { type: "button", class: "gros-b" }), bas = h("div", { class: "bas film-b" }, av, ap), z = h("div", { class: "film-c" }, h("div", { html: V.enonce(q) }), f, g, t, bas);
    const maj = bouge => { const fin = k === n - 1, d = des(k); if (q.cases) g.innerHTML = fin ? V.gabarit(q, A.frappe(q), -1, q.cases.map(() => true)) : V.gabarit(q); else g.innerHTML = fin && q.touche == null ? `<div class="bonne ok">${bonne}</div>` : ""; g.hidden = !g.innerHTML || fin && deja(d); t.innerHTML = `<span>${q.ensemble[k][1]}</span>`; t.hidden = neuf && o.fini; av.hidden = neuf && o.fini; av.disabled = !k; ap.textContent = neuf && o.fini ? "Voir les étapes" : fin ? (o.apres ? o.apres[0] : "Revoir les étapes") : "Suivant"; const e = q.ensemble[k][2]; if (!bouge) f.innerHTML = avec(d); else if (e) ANIM.jouer(f, e, q.ensemble[k][3] || 2600, x => ANIM.passer(f, x || vu, d)); else ANIM.passer(f, vu, d); vu = d; };
    av.onclick = () => { ANIM.arreter(); neuf = false; if (k) k -= 1; maj(false); };
    ap.onclick = () => { ANIM.arreter(); const fin = k === n - 1; if (fin && o.apres && !neuf) { o.apres[1](); return; } if (fin) { k = 0; vu = q.dessin || ""; } else k += 1; neuf = false; maj(true); };
    z.film = { avancer: () => ap.click(), revenir: () => av.click(), fini: () => k === n - 1 };
    maj(false); return z;
  }
  const exemple = id => { const x = A.exempleRetenu(id); return A.question(id, x[0], x[1]); };
  // le mouvement qui explique la règle : il se joue une fois à l'ouverture, puis à la demande
  function mouvement(id) {
    const m = (root.MOUVEMENT || {})[id]; if (!m) return null; const a = (A.question(id, m[0], m[1]).aides || []).find(x => x.geste === "glisse" && A.nu(x.nom) === m[2]); if (!a) return null;
    const f = h("div", { class: "figure" }), t = h("div", { class: "dit" }), b = h("button", { type: "button", class: "joue" }, "▶ Regarder"), z = h("div", { class: "mvt" }, h("div", { class: "lab" }, "Je vois pourquoi"), f, t, h("div", { class: "pas film" }, b)), net = x => String(x || "").replace(/⟦0⟧/g, "?"); let tour = 0, p = 0, dt = null;
    const vue = () => { f.innerHTML = net(a.vue(p)); const x = a.dire ? a.dire(p) : a.t || ""; if (x !== dt) t.innerHTML = net(dt = x); }, stop = () => { cancelAnimationFrame(tour); tour = 0; b.textContent = p >= 1 ? "↻ Revoir" : "▶ Regarder"; };
    const joue = () => { if (tour) { stop(); return; } if (p >= 1) p = 0; if (ANIM.calme()) { p = Math.min(1, p + .25); vue(); stop(); return; } b.textContent = "❚❚ Pause"; const du = (a.duree || (a.pas ? Math.min(8000, Math.max(2400, a.pas * 600)) : 4500)) * 1.25, p0 = p, t0 = performance.now(), n = a.pas || 60, pas = x => { if (!f.isConnected) { tour = 0; return; } const k = Math.min(1, p0 + (x - t0) / du); p = Math.round(k * n) / n; vue(); if (k < 1) tour = requestAnimationFrame(pas); else { p = 1; stop(); } }; tour = requestAnimationFrame(pas); };
    b.onclick = joue; vue(); if (a.dire) requestAnimationFrame(() => { const v = t.innerHTML; let m = 0; [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1].forEach(k => { t.innerHTML = net(a.dire(k)); m = Math.max(m, t.offsetHeight); }); t.innerHTML = v; if (m) t.style.minHeight = m + "px"; }); if (!ANIM.calme()) setTimeout(() => { if (f.isConnected && !tour && !p) joue(); }, 700); return z;
  }
  const carte = (id, o = {}) => { const q = exemple(id); return h("div", { class: "carte-r" + (o.grand ? " grand" : "") }, regle(id), mouvement(id), h("div", { class: "exemple" }, h("div", { class: "lab" }, "Exemple"), film(q, { fini: true, deux: A.exempleRetenu(id)[2] }))); };
  root.RETENIR = { regle, film, exemple, mouvement, carte };
})(window);
