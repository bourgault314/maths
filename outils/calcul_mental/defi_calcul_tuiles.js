/* Défi calcul — les tuiles que l'élève touche (24/12/2026).
 *
 * Page d'essai validée par Gwenaël : dans « Réduire » et « Réduire avec des
 * négatifs », l'élève touche les tuiles 𝑥, elles se rangent ; puis une tuile
 * et son opposée, qui font 0 et s'en vont ; il compte ce qui reste et l'écrit.
 * Une aide en plus, avant les questions de l'onglet « Tuiles », pour les
 * petits nombres seulement (le moteur choisit : CORE.etapesDeFacon).
 *
 *   monter({lieu, termes, dire, fini})
 *     termes  [{x, neg, nombre}], dans l'ordre du calcul
 *     dire    (phrase, rappel) : la consigne ; `rappel`, un toucher à côté
 *     lettre  celle du calcul, 𝑥 par défaut
 *     fini    quand il ne reste plus rien à annuler
 *   → {arreter}
 */
(function (racine) {
  "use strict";
  let X = "𝑥"; // (la lettre du calcul : 𝑎, 𝑦, 𝑛)
  const PAS = 34, T = 30, HX = 96, BLOC = 16; // 𝑥 : 3,2 fois la tuile 1, comme partout
  // (La largeur suit la plus longue rangée : de grandes tuiles, faciles à
  // toucher, quand il y en a peu.)
  let L = 300;
  const COUL = {plus: ["#6cc070", "#2e7d32"], moins: ["#e8483e", "#a61b13"]};
  const NS = "http://www.w3.org/2000/svg";
  const el = (nom, attrs, texte) => {
    const e = document.createElementNS(NS, nom);
    Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
    if (texte) e.textContent = texte;
    return e;
  };
  const tuilesDe = termes => {
    let rang = 0;
    return termes.flatMap((t, terme) => Array.from({length: t.nombre}, () => ({x: t.x, neg: t.neg, terme, rang: rang++})));
  };
  const nomDe = t => (t.neg ? "−" : "") + (t.x ? X : "1");
  const famille = (tuiles, x) => tuiles.filter(t => t.x === x && !t.partie);
  const resteAAnnuler = (tuiles, x) => famille(tuiles, x).some(t => t.neg) && famille(tuiles, x).some(t => !t.neg);
  // Où va chaque tuile : dans l'ordre du calcul, par paquets…
  function enOrdre(tuiles, termes) {
    const lignes = [[]];
    let large = 0;
    termes.forEach((t, i) => {
      const w = t.nombre * PAS - (PAS - T);
      if (large && large + BLOC + w > L) { lignes.push([]); large = 0; }
      lignes[lignes.length - 1].push({i, w});
      large += (large ? BLOC : 0) + w;
    });
    let y = 6;
    const places = new Map();
    lignes.forEach(ligne => {
      const h = ligne.some(b => termes[b.i].x) ? HX : T;
      let x = (L - ligne.reduce((s, b) => s + b.w, 0) - BLOC * (ligne.length - 1)) / 2;
      ligne.forEach(b => {
        tuiles.filter(t => t.terme === b.i).forEach((t, k) => places.set(t, [x + k * PAS, y + h - (t.x ? HX : T)]));
        x += b.w + BLOC;
      });
      y += h + 16;
    });
    return {places, h: y - 10};
  }
  // … puis rangées : les 𝑥, les −𝑥 dessous, les 1, les −1 dessous.
  function rangees(tuiles) {
    const places = new Map();
    let y = 6;
    [true, false].forEach(x => {
      const deux = [false, true].map(neg => famille(tuiles, x).filter(t => t.neg === neg)).filter(r => r.length);
      if (!deux.length) return;
      const n = Math.max(...deux.map(r => r.length));
      const x0 = (L - n * PAS + PAS - T) / 2;
      deux.forEach(r => {
        r.forEach((t, k) => places.set(t, [x0 + k * PAS, y]));
        y += (x ? HX : T) + 8;
      });
      y += 10;
    });
    return {places, h: Math.max(y - 12, 6)};
  }

  function monter({lieu, termes, dire, fini, lettre}) {
    X = lettre || "𝑥";
    const tuiles = tuilesDe(termes);
    L = Math.max(300, ...termes.map(t => t.nombre * PAS + 8),
      ...[true, false].flatMap(x => [true, false].map(neg => tuiles.filter(t => t.x === x && t.neg === neg).length * PAS + 8)));
    const deuxFamilles = tuiles.some(t => t.x) && tuiles.some(t => !t.x);
    const aDesPaires = () => resteAAnnuler(tuiles, true) || resteAAnnuler(tuiles, false);
    const svg = el("svg", {preserveAspectRatio: "xMidYMin meet", role: "group", "aria-label": "Les tuiles à toucher"});
    lieu.replaceChildren(svg);
    let temps = "";
    let choisie = null;
    let hauteur = 0;
    const minuteries = new Set();
    const plusTard = (f, ms) => { const m = setTimeout(() => { minuteries.delete(m); f(); }, ms); minuteries.add(m); };

    tuiles.forEach(t => {
      const h = t.x ? HX : T;
      const [fond, bord] = COUL[t.neg ? "moins" : "plus"];
      const g = el("g", {class: "tuile", "data-tuile": nomDe(t)});
      g.append(el("rect", {x: -2, y: -4, width: T + 4, height: h + 8, fill: "#fff", "fill-opacity": 0}),
        el("rect", {class: "corps", width: T, height: h, fill: fond, stroke: bord, "stroke-width": 2}),
        el("text", {x: T / 2, y: h / 2 + 7, "text-anchor": "middle", "font-size": t.x ? 20 : 17, "font-weight": 700, fill: "#10261a"}, nomDe(t)),
        el("rect", {class: "halo", x: -1, y: -1, width: T + 2, height: h + 2, fill: "none", stroke: "#0755b8", "stroke-width": 5}));
      g.addEventListener("click", () => toucher(t));
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); toucher(t); } });
      t.g = g;
      svg.append(g);
    });

    const poser = ({places, h}, grandir) => {
      places.forEach(([x, y], t) => { t.xy = [x, y]; t.g.style.transform = `translate(${x}px, ${y}px)`; });
      hauteur = grandir ? h : Math.max(hauteur, h);
      svg.setAttribute("viewBox", `0 0 ${L} ${hauteur}`);
    };
    const touchables = oui => tuiles.forEach(t => {
      if (oui && !t.partie) { t.g.setAttribute("role", "button"); t.g.setAttribute("tabindex", "0"); t.g.setAttribute("aria-label", `tuile ${nomDe(t)}`); }
      else { t.g.removeAttribute("role"); t.g.removeAttribute("tabindex"); }
      t.g.classList.toggle("a-toucher", Boolean(oui && !t.partie));
    });
    const marquer = (t, oui) => { t.g.classList.toggle("choisie", oui); if (t.g.hasAttribute("role")) t.g.setAttribute("aria-pressed", String(oui)); };

    function regrouper() {
      temps = "regrouper";
      touchables(true);
      const sortes = [false, true].filter(neg => tuiles.some(t => t.x && t.neg === neg)).map(neg => nomDe({x: true, neg}));
      dire(`Touche toutes les tuiles ${sortes.join(" et ")}.`);
    }
    function annuler() {
      temps = "annuler";
      touchables(true);
      consigneAnnuler();
    }
    function consigneAnnuler() {
      const x = resteAAnnuler(tuiles, true);
      dire(x ? `Touche une tuile ${X} et une tuile −${X} : à deux, elles font 0.` : "Touche une tuile 1 et une tuile −1 : à deux, elles font 0.");
    }
    function compter() {
      temps = "fini";
      touchables(false);
      fini();
    }
    function ranger() {
      poser(rangees(tuiles));
      tuiles.forEach(t => marquer(t, false));
      if (aDesPaires()) annuler();
      else { temps = "attente"; touchables(false); plusTard(compter, 650); }
    }

    function toucher(t) {
      if (t.partie) return;
      if (temps === "regrouper") {
        if (!t.x) { dire(`Ça, c’est une tuile ${nomDe(t)}. Cherche les ${X}.`, true); return; }
        tuiles.filter(u => u.terme === t.terme).forEach(u => { u.vue = true; marquer(u, true); });
        if (tuiles.every(u => !u.x || u.vue)) { temps = "attente"; plusTard(ranger, 350); }
        return;
      }
      if (temps !== "annuler") return;
      if (choisie === t) { marquer(t, false); choisie = null; return; }
      if (!choisie) {
        // Une tuile qui n'a plus d'opposée reste : on le dit tout de suite.
        if (!famille(tuiles, t.x).some(u => u.neg !== t.neg)) { dire(`Cette tuile ${nomDe(t)} reste : il n’y a pas de ${nomDe({x: t.x, neg: !t.neg})} pour elle.`, true); return; }
        choisie = t; marquer(t, true); return;
      }
      const autre = choisie;
      marquer(autre, false);
      if (autre.x !== t.x) { choisie = null; dire(`${nomDe(autre)} et ${nomDe(t)} ne font pas 0.`, true); return; }
      if (autre.neg === t.neg) { choisie = t; marquer(t, true); dire(`Deux tuiles pareilles ne font pas 0. Cherche une tuile ${nomDe({x: t.x, neg: !t.neg})}.`, true); return; }
      choisie = null;
      partir(autre, t);
    }
    // La paire se rejoint, « = 0 », puis elle s'en va.
    function partir(a, b) {
      const [p, n] = a.neg ? [b, a] : [a, b];
      const h = p.x ? HX : T;
      const x = Math.min(L - 2 * T - 62, Math.max(8, (p.xy[0] + n.xy[0]) / 2 - T / 2));
      const y = (p.xy[1] + n.xy[1]) / 2;
      const cadre = el("g", {class: "nulle"});
      cadre.append(el("rect", {x: x - 7, y: y - 6, width: 2 * T + 64, height: h + 12, rx: 10, fill: "#fff", stroke: "#c2560c", "stroke-width": 3}),
        el("text", {x: x + 2 * T + 30, y: y + h / 2 + 8, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "#c2560c"}, "= 0"));
      svg.append(cadre, p.g, n.g);
      [p, n].forEach(t => { t.partie = true; t.g.classList.remove("a-toucher"); t.g.removeAttribute("role"); t.g.removeAttribute("tabindex"); });
      p.g.style.transform = `translate(${x}px, ${y}px)`;
      n.g.style.transform = `translate(${x + T}px, ${y}px)`;
      if (aDesPaires()) consigneAnnuler();
      else { temps = "attente"; touchables(false); dire("Il n’y a plus de paire."); }
      plusTard(() => { [cadre, p.g, n.g].forEach(e => e.classList.add("s-en-va")); }, 900);
      plusTard(() => {
        [cadre, p.g, n.g].forEach(e => e.remove());
        if (svg.querySelector(".nulle")) return;
        if (temps === "attente") compter(); else poser(rangees(tuiles));
      }, 1200);
    }

    svg.classList.add("sans-mouvement");
    poser(deuxFamilles || !aDesPaires() ? enOrdre(tuiles, termes) : rangees(tuiles), true);
    void svg.getBoundingClientRect();
    svg.classList.remove("sans-mouvement");
    if (deuxFamilles || !aDesPaires()) {
      // (La place des rangées est prise dès le début : rien ne saute.)
      hauteur = Math.max(hauteur, rangees(tuiles).h);
      svg.setAttribute("viewBox", `0 0 ${L} ${hauteur}`);
      regrouper();
    } else annuler();
    return {arreter() { minuteries.forEach(clearTimeout); minuteries.clear(); temps = "fini"; }};
  }
  racine.MATHSGO_DEFI_CALCUL_TUILES = Object.freeze({monter});
})(typeof globalThis === "undefined" ? this : globalThis);
