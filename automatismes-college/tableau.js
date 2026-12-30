// Au tableau : les séries projetées et « Une étoile au tableau », comme dans Défi calcul.
// Rien de ce qui est projeté n'est enregistré dans le suivi des élèves.
(function (root) {
  "use strict";
  const A = root.AUTO, V = root.VUE, h = V.h, S = root.STOCK;
  const bt = (t, f, c = "pb") => h("button", { type: "button", class: c, onclick: f, html: t });
  const garder = (k, v) => { try { S.brut.set("tableau." + k, v); } catch (e) { /* l'appareil n'enregistre plus : tant pis */ } }, relire = k => { try { return S.brut.get("tableau." + k); } catch (e) { return null; } };
  const net = c => Object.fromEntries(Object.entries(c || {}).filter(([id, l]) => A.parId(id) && A.parId(id).id === id && Array.isArray(l)).map(([id, l]) => [id, l.filter(k => A.parId(id).sortes[k])]).filter(x => x[1].length));
  const pourEcran = q => `${V.enonce(q).replace(/Touche /g, "Montre ")}${V.figure(q.dessin)}${q.cases ? `<div class="gab">${V.gabarit(q)}</div>${q.mots && !q.suite ? `<div class="avec">Avec : ${q.mots.map(m => `<b>${m.replace(/</g, "&lt;")}</b>`).join("")}</div>` : ""}` : q.touche != null ? "" : V.choix(q, [], null, true)}`;
  const repEcran = q => `${q.touche != null && q.dessinCorrige ? V.figure(q.dessinCorrige) : `<div class="gab rep">${A.reponseEcrite(q)}</div>`}<div class="corr">${q.correction}</div>`;

  function ecran(nom, clavier) {
    const v = h("div", { class: "projeter", role: "dialog", "aria-modal": "true", "aria-label": nom }), bar = h("div", { class: "pbar" }), z = h("div", { class: "ecran" }), finir = [];
    const plein = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (v.requestFullscreen) v.requestFullscreen().catch(() => {}); };
    const fermer = () => { finir.forEach(f => f()); if (document.fullscreenElement) document.exitFullscreen(); document.removeEventListener("keydown", k); v.remove(); }, k = e => { if (e.key === "Escape") { fermer(); return; } if (e.key.toLowerCase() === "f") { plein(); return; } clavier(e); }; document.addEventListener("keydown", k);
    v.append(bar, z); document.body.append(v); if (v.requestFullscreen && !root.SANS_PLEIN) v.requestFullscreen().catch(() => {}); return { v, bar, z, fermer, plein, finir };
  }

  // ==================== une série ====================
  // o : { choix, reg:{ n, un, temps, quand }, tirer(choix, n, graine) }
  function projeter(o) {
    const reg = o.reg; let g = o.graine || Date.now(), qs = o.tirer(o.choix, reg.n, g), k = 0, rep = false, phase = "q", vues = new Set(), aide = -1, avantAide = false; if (!qs.length) return null; garder("derniere", { choix: o.choix, reg });
    const tous = reg.un === "tout" && qs.length > 1, alafin = !tous && reg.quand === "fin";
    const E = ecran("Au tableau", e => { if (e.key === "ArrowRight" || e.key === "PageDown") bS.click(); else if (e.key === "ArrowLeft" || e.key === "PageUp") bA.click(); else if (e.key.toLowerCase() === "p") bP.click(); else if (e.key.toLowerCase() === "r") bR.click(); else if (e.key === " " && !e.target.matches("button")) { e.preventDefault(); if (phase === "q" && !rep && !alafin && !tous) bR.click(); else if (tous) bR.click(); else bS.click(); } });
    // le temps : une barre qui se vide, et une pause
    let t0 = 0, pris = 0, tour = null, pause = false; const jauge = h("i"), tps = h("div", { class: "tps" }, jauge), total = () => reg.temps * 1000 * (tous ? qs.length : 1);
    const stop = () => { clearInterval(tour); tour = null; }, dessine = () => { const r = Math.max(0, 1 - pris / total()); jauge.style.width = 100 * r + "%"; tps.classList.toggle("fin", r < .2); sec.textContent = reg.temps && phase === "q" && !rep ? `${Math.ceil(r * total() / 1000)} s` : ""; };
    const sec = h("b", { class: "chr", "aria-live": "off" }), lancer = () => { stop(); pris = 0; pause = false; tps.hidden = !reg.temps || rep || phase !== "q" || !tous && vues.has(k); bP.hidden = tps.hidden; bP.innerHTML = "Pause"; if (tps.hidden) { sec.textContent = ""; return; } t0 = Date.now(); dessine(); tour = setInterval(() => { const n = Date.now(); if (!pause) pris += n - t0; t0 = n; dessine(); if (pris >= total()) { stop(); if (alafin) bS.click(); else bR.click(); } }, 200); }; E.finir.push(stop);
    const titre = h("b", { class: "pos" }), nav = h("div", { class: "pnum", role: "group", "aria-label": "Aller à une question" });
    const carteQ = (q, i, r) => `<article${phase === "fin" ? ` data-q="${i}"` : ""}><i class="num">${i + 1}</i>${r && (q.cases || q.touche != null) ? V.enonce(q).replace(/Touche /g, "Montre ") + (q.cases ? V.figure(q.dessinCorrige || q.dessin) : "") : pourEcran(q)}${r ? repEcran(q) : ""}</article>`;
    const maj = () => { const fin = phase === "fin", q = qs[k]; E.z.innerHTML = ""; E.z.className = "ecran" + (fin ? " corrige" : tous ? ` n${qs.length}` : " seul");
      titre.innerHTML = fin ? "Le corrigé" : tous ? `${qs.length} questions` : `<small>${A.parId(q.etoile).nom}</small>Question ${k + 1} sur ${qs.length}`;
      if (!fin && !tous && aide >= 0) { const a = q.aides[aide], j = h("div", { class: "jeu aide-t" + (a.geste === "etapes" ? " avec-pave" : "") }); E.z.append(h("div", { class: "nom-a" }, a.nom.replace(/ ([?!:])/g, "\u00a0$1")), j); V.poser(j, q, { aide: a, valider(r, api) { const c = A.corriger(q, r); if (c.juste) { api.figer(r, c); api.dire("Juste !", "oui"); } else api.dire(c.vrai || c.phrase || "Regarde encore.", "non"); } }); }
      else E.z.innerHTML = fin || tous ? qs.map((x, i) => carteQ(x, i, fin || rep)).join("") : carteQ(q, k, rep);
      bA.hidden = tous || fin; bS.hidden = tous && !fin || fin; bA.disabled = !k; bS.innerHTML = k === qs.length - 1 ? (alafin && !rep ? "Le corrigé" : "Finir") : "Suivant"; bR.hidden = fin || alafin && !vues.has(k); bR.innerHTML = tous ? (rep ? "Cacher les réponses" : "Voir les réponses") : rep ? "Cacher la réponse" : "Réponse"; bH.hidden = fin || tous || !(q.aides || []).length; bH.innerHTML = aide < 0 ? "Voir l’aide" : aide < q.aides.length - 1 ? "Une autre aide" : "Fermer l’aide"; bN.hidden = !(fin || tous); bC.hidden = !fin;
      nav.innerHTML = ""; nav.hidden = tous || fin || qs.length > 30; if (!nav.hidden) qs.forEach((_, i) => nav.append(h("button", { type: "button", class: i === k ? "la" : vues.has(i) ? "fait" : "", "aria-label": `Question ${i + 1}`, "aria-current": i === k ? "true" : null, onclick: () => aller(i) }, i + 1))); };
    const aller = i => { vues.add(k); k = i; rep = false; aide = -1; phase = "q"; maj(); lancer(); };
    const bR = bt("", () => { rep = !rep; aide = -1; if (rep) { stop(); vues.add(k); tps.hidden = bP.hidden = true; sec.textContent = ""; } maj(); }, "pb plein"), bA = bt("Précédent", () => { if (k) aller(k - 1); }), bS = bt("Suivant", () => { if (phase === "fin") return; if (k < qs.length - 1) aller(k + 1); else { vues.add(k); stop(); phase = "fin"; aide = -1; tps.hidden = bP.hidden = true; sec.textContent = ""; maj(); E.z.scrollTop = 0; } }, "pb plein"), bP = bt("Pause", () => { if (tps.hidden) return; pause = !pause; t0 = Date.now(); bP.innerHTML = pause ? "Reprendre" : "Pause"; }), bH = bt("Voir l’aide", () => { const n = qs[k].aides.length; if (aide < 0) { avantAide = rep; rep = false; stop(); tps.hidden = bP.hidden = true; sec.textContent = ""; } aide = aide + 1 < n ? aide + 1 : -1; if (aide < 0) rep = avantAide; maj(); }),
      bC = bt("Revoir les questions", () => aller(0)), bN = bt("Une autre série, mêmes étoiles", () => { g += 1; qs = o.tirer(o.choix, reg.n, g); rep = false; k = 0; vues = new Set(); aide = -1; phase = "q"; maj(); lancer(); }), bF = bt("Plein écran", E.plein); if (!E.v.requestFullscreen) bF.hidden = true;
    E.bar.append(bt("Quitter le tableau", E.fermer), titre, sec, h("span", { class: "esp" }), bP, bH, bC, bN, bA, bR, bS, bF); E.v.insertBefore(tps, E.z); E.v.append(nav); E.z.addEventListener("click", e => { const a = e.target.closest("[data-q]"); if (a && phase === "fin") { aller(+a.dataset.q); rep = true; stop(); tps.hidden = bP.hidden = true; sec.textContent = ""; maj(); } });
    maj(); lancer(); bR.focus(); return E;
  }

  // ==================== une étoile au tableau ====================
  // Le cours animé de chaque cas, ses aides et « À retenir », en grand. Tout se rejoue avec d'autres nombres.
  function montrer(id) {
    const e = A.parId(id); let i = 0, vue = "cours", g = Date.now() % 1e6, film = null, ia = 0;
    const E = ecran(e.nom, x => { if (!film) return; if (x.key === "ArrowRight" || x.key === "PageDown" || x.key === " " && !x.target.matches("button")) { x.preventDefault(); if (!film.fini || !film.fini()) film.avancer(); } else if (x.key === "ArrowLeft" || x.key === "PageUp") film.revenir(); });
    const cotes = h("div", { class: "pcas" }), maj = () => { film = null; const q = A.question(id, i, g); cotes.innerHTML = ""; const b = (t, on, f) => h("button", { type: "button", "aria-pressed": String(on), onclick: f, html: t });
      e.sortes.forEach((s, k) => cotes.append(b(s.nom, vue !== "retenir" && k === i, () => { i = k; ia = 0; if (vue === "retenir") vue = "cours"; maj(); }))); cotes.append(b("À retenir", vue === "retenir", () => { vue = "retenir"; maj(); }));
      E.z.innerHTML = ""; E.z.className = "ecran seul etoile-t"; bCo.hidden = bAi.hidden = vue === "retenir"; bCo.setAttribute("aria-pressed", String(vue === "cours")); bAi.setAttribute("aria-pressed", String(vue === "aides"));
      if (vue === "retenir") { E.z.append(root.RETENIR.carte(id, { grand: true })); film = (E.z.querySelector(".film-c") || {}).film || null; }
      else if (vue === "cours") { const f = root.RETENIR.film(q, {}); E.z.append(f); film = f.film; }
      else { const a = q.aides[ia % q.aides.length], j = h("div", { class: "jeu aide-t" + (a.geste === "etapes" ? " avec-pave" : "") }); E.z.append(h("div", { class: "nom-a" }, q.aides.map((x, k) => b(x.nom, k === ia % q.aides.length, () => { ia = k; maj(); }))), j); V.poser(j, q, { aide: a, valider(r, api) { const c = A.corriger(q, r); if (c.juste) { api.figer(r, c); api.dire("Juste !", "oui"); } else api.dire(c.vrai || c.phrase || "Regarde encore.", "non"); } }); } };
    const bCo = bt("Le cours", () => { vue = "cours"; maj(); }), bAi = bt("Les aides", () => { vue = "aides"; maj(); }), bF = bt("Plein écran", E.plein); if (!E.v.requestFullscreen) bF.hidden = true;
    E.bar.append(bt("Quitter le tableau", E.fermer), h("b", { class: "pos" }, e.nom), h("span", { class: "esp" }), h("span", { class: "seg-t" }, bCo, bAi), bt("D’autres nombres", () => { g += 1; maj(); }), bF); E.v.insertBefore(cotes, E.z); maj(); return E;
  }
  root.TABLEAU = { projeter, montrer, garder, relire, net, pourEcran, repEcran };
})(window);
