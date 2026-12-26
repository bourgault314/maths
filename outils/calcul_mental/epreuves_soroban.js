// Épreuves de soroban — la page : les choix, l'aperçu, l'impression. Les calculs
// viennent d'epreuves_soroban_core.js. Rien n'est gardé, rien n'est envoyé.
(function () {
  "use strict";
  const C = window.MATHSGO_EPREUVES_SOROBAN;
  const $ = id => document.getElementById(id);
  const I = "\u00a0", MOINS = "−";
  const NOMS = {complete: "Épreuve complète", colonnes: "Additions", fois: "Multiplications", divise: "Divisions", problemes: "Problèmes"};
  const TITRES = {fois: "Multiplications", divise: "Divisions", problemes: "Problèmes"};
  const LETTRES = {colonnes: "A", fois: "B", divise: "C"};
  const hasard = () => C.NUMERO_MIN + Math.floor(Math.random() * (C.NUMERO_MAX - C.NUMERO_MIN + 1));

  const etat = {epreuve: "soroban", kyu: "10", type: "complete", feuilles: 1, corrige: true, numero: hasard(), page: 0};
  // Un lien peut ouvrir une feuille précise : ?epreuve=tete&kyu=6&feuille=fois&n=12345
  const adresse = new URLSearchParams(location.search);
  // Venu d'un Anzan : la flèche y ramène (un élève suivi ne retombe jamais sur le site).
  const anzan = {anzan: ["./flash_anzan.html", "Anzan + −"], "anzan-fois": ["./anzan_fois.html", "Anzan × ÷"]}[adresse.get("depuis")];
  if (Array.isArray(anzan)) {
    const retour = document.getElementById("retour");
    retour.href = anzan[0];
    retour.setAttribute("aria-label", `Retour à ${anzan[1]}`);
  }
  if (C.EPREUVES[adresse.get("epreuve")]) etat.epreuve = adresse.get("epreuve");
  if (C.kyuDe(adresse.get("kyu"))) etat.kyu = adresse.get("kyu");
  if (NOMS[adresse.get("feuille")]) etat.type = adresse.get("feuille");
  if (C.numeroValide(Number(adresse.get("n")))) etat.numero = Number(adresse.get("n"));

  // ------------------------------------------------------------- petites aides
  function el(nom, classe, ...dedans) {
    const n = document.createElement(nom);
    if (classe) n.className = classe;
    n.append(...dedans.filter(x => x !== null && x !== undefined));
    return n;
  }
  function duree(s) {
    const m = Math.floor(s / 60);
    return s % 60 ? `${m}${I}min${I}${s % 60}` : `${m}${I}min`;
  }
  const typesDe = () => {
    const p = C.partiesDe(etat.epreuve, etat.kyu);
    return p.length === 1 ? ["complete"] : ["complete", ...p];
  };
  const estDebut = () => C.partiesDe(etat.epreuve, etat.kyu).length === 1;
  const mode = () => (etat.epreuve === "soroban" ? "au soroban" : "de tête");
  const nomKyu = () => C.kyuDe(etat.kyu).nom.replace(" ", I);

  // ------------------------------------------------------------- les morceaux d'une feuille
  const partie = (n, quoi, serie) => C.partie(etat.epreuve, etat.kyu, n, quoi, serie);
  const bareme = () => C.bareme(etat.epreuve, etat.kyu);
  const avecVirgules = () => Boolean(C.regleDe(etat.epreuve, etat.kyu).virgules);
  const avecMoins = l => l.some(c => c.termes.some(x => x < 0));
  const nomColonnes = l => (avecMoins(l) ? "Additions et soustractions" : "Additions");
  const auxEuros = () => etat.epreuve === "soroban" && bareme().minutes === 30;

  function pied(n, corrige) {
    const m = document.createElement("img");
    m.src = "/assets/img/logos/mathsgo/m.svg"; m.alt = "";
    return el("div", "pied", el("span", "", `${C.kyuDe(etat.kyu).nom} · ${mode()}`), el("span", "", m, `mathsgo.re · CC BY-NC-SA 4.0`), el("span", "", `${corrige ? "Corrigé de la feuille" : "Feuille"} n°${I}${n}`));
  }
  const page = (n, ...x) => el("section", "page", ...x, pied(n, false));
  const petitHaut = texte => el("div", "petit", el("b", "", `${C.kyuDe(etat.kyu).nom} · ${mode()}`), texte);
  const sur = points => el("span", "note-partie", `/${I}${points}`);

  // Une frise de vagues japonaises (seigaiha) en haut de la première page.
  function vagues() {
    const S = "http://www.w3.org/2000/svg", svg = document.createElementNS(S, "svg"), l = 184, h = 4.6, r0 = 2.3;
    svg.setAttribute("viewBox", `0 0 ${l} ${h}`); svg.setAttribute("class", "vagues"); svg.setAttribute("aria-hidden", "true");
    for (let rang = 0; rang < 3; rang += 1) for (let i = -1; i <= l / (2 * r0) + 1; i += 1) {
      const x = i * 2 * r0 + (rang % 2 ? r0 : 0), y = rang * r0 * 0.5 + 2.3;
      [1, 0.68, 0.36].forEach((k, j) => {
        const c = document.createElementNS(S, "circle");
        c.setAttribute("cx", x); c.setAttribute("cy", y + r0 * 0.5); c.setAttribute("r", r0 * k);
        c.setAttribute("fill", "#fff"); c.setAttribute("stroke", "#000"); c.setAttribute("stroke-width", j ? "0.12" : "0.16");
        svg.append(c);
      });
    }
    return svg;
  }

  // Le haut de la première page. colonnes : [[titre, points]…], la dernière est le total.
  function haut(titre, sous, colonnes) {
    const k = C.kyuDe(etat.kyu);
    const t1 = el("tr"), t2 = el("tr");
    colonnes.forEach(([nom, points], i) => {
      t1.append(el("th", "", nom));
      t2.append(el("td", i === colonnes.length - 1 ? "fort" : "", `/${I}${points}`));
    });
    return [vagues(), el("div", "haut", el("div", k.jp.length > 2 ? "sceau long" : "sceau", k.jp), el("div", "", el("h2", "", titre), el("p", "sous", sous)), el("table", "bilan", t1, t2)),
      el("div", "qui", el("span", "", "Prénom"), el("span", "", "Date"))];
  }
  function titre(texte, de, a, points, plus = "") {
    return el("div", "titre", el("h3", "", texte, el("small", "", `n°${I}${de} à ${a}${plus}`)), sur(points));
  }
  const terme = x => (x < 0 ? MOINS : "") + C.ecrire({n: Math.abs(x), d: 0});
  function tableau(liste, debut) {
    const t = el("table", liste.length > 5 ? (liste[0].termes.some(x => x > 9) ? "tableau dix large" : "tableau dix") : "tableau"), tete = el("tr", "", el("th", "", "")), corps = el("tbody"), bas = el("tr", "", el("td", "", "="));
    liste.forEach((_, i) => { tete.append(el("th", "", String(debut + i))); bas.append(el("td")); });
    liste[0].termes.forEach((_, j) => {
      const l = el("tr", "", el("td", "", String(j + 1)));
      liste.forEach(c => l.append(el("td", "", terme(c.termes[j]))));
      corps.append(l);
    });
    t.append(el("thead", "", tete), corps, el("tfoot", "", bas));
    return t;
  }
  // Toutes les colonnes d'une feuille tiennent sur la page : la hauteur des rangs suit.
  function colonnes(liste, place, haut = 8.4) {
    // Vingt colonnes de sept nombres ou plus : dix par rang, pour écrire gros.
    const parRang = liste.length === 50 || (liste.length === 20 && liste[19].termes.length > 7) ? 10 : 5, blocs = [];
    for (let i = 0; i < liste.length; i += parRang) blocs.push([liste.slice(i, i + parRang), i + 1]);
    const boite = el("div"), nb = blocs.reduce((s, [l]) => s + l[0].termes.length, 0);
    const total = blocs.length > 2 ? 7.5 : 11, ecart = blocs.length > 2 ? 4 : 9;
    const rang = Math.min(haut, (place - blocs.length * (total + 6.8) - (blocs.length - 1) * ecart) / nb);
    boite.style.setProperty("--rang", `${rang.toFixed(2)}mm`);
    boite.style.setProperty("--total", `${total}mm`);
    boite.style.setProperty("--ecart", `${ecart}mm`);
    const longs = liste[0].termes[0] > 999999999; // dix chiffres : la colonne est juste
    boite.style.setProperty("--corps", `${Math.min(longs ? 11.8 : 13.5, rang * 2.35).toFixed(1)}pt`);
    blocs.forEach(([l, d]) => boite.append(tableau(l, d)));
    return boite;
  }
  const signe = {fois: "×", divise: "÷"};
  const operation = (c, quoi) => `${C.ecrire(c.a)}${c.euros ? `${I}€` : ""} ${signe[quoi]} ${C.ecrire(c.b)} =`;
  function calculs(liste, quoi, debut, rang) {
    const t = el("table", "calculs");
    t.style.setProperty("--rang", `${rang}mm`);
    if (rang < 8.5) t.style.setProperty("--corps", "12pt");
    liste.forEach((c, i) => t.append(el("tr", i && i % 10 === 0 ? "moitie" : "", el("td", "", String(debut + i)), el("td", "", operation(c, quoi)))));
    return t;
  }
  function consigneVirgules() {
    return avecVirgules() ? el("p", "consigne", `Si le résultat ne tombe pas juste : arrondis au millième, ou à l’euro quand le calcul est en euros.`) : null;
  }

  // ------------------------------------------------------------- les feuilles
  function epreuve(n) {
    const b = bareme(), k = nomKyu(), parties = C.PARTIES.filter(p => b.nombre(p)), ops = parties.filter(p => p !== "colonnes");
    const court = {colonnes: "Additions", fois: "Multipl.", divise: "Divisions"};
    const notes = parties.length > 1 ? parties.map(p => [court[p], b.total(p)]) : [];
    const sous = `${b.minutes}${I}min · réussi à partir de ${b.seuil}${I}points`;
    const somme = partie(n, "colonnes"), nbA = somme.length;
    const petite = ops.length === 1;
    const p1 = page(n, ...haut(`${k}, ${mode()}`, sous, [...notes, ["Total", b.max]]),
      titre(`${parties.length > 1 ? "A · " : ""}${nomColonnes(somme)}`, 1, nbA, b.total("colonnes"), auxEuros() ? " · en euros" : ""), colonnes(somme, 205, petite ? 7.2 : 8.4));
    if (parties.length === 1) return [p1];
    const cotes = [];
    // Au 10e et au 9e kyu, tout tient sur une page.
    if (petite) {
      p1.lastElementChild.before(el("div", "deux", ...deuxMoities(n, ops[0], nbA + 1, b)));
      return [p1];
    }
    let debut = nbA + 1;
    ops.forEach(p => {
      const l = partie(n, p);
      cotes.push(el("div", "", titre(`${LETTRES[p]} · ${TITRES[p]}`, debut, debut + l.length - 1, b.total(p)), calculs(l, p, debut, l.length > 20 ? 7.7 : l.length > 10 ? 11 : 12)));
      debut += l.length;
    });
    return [p1, page(n, petitHaut("Suite de l’épreuve"), consigneVirgules(), el("div", "deux", ...cotes))];
  }
  // Seulement des multiplications : dix de chaque côté.
  function deuxMoities(n, p, debut, b) {
    const l = partie(n, p), m = l.length / 2;
    const vide = titre("", debut + m, debut + l.length - 1, 0);
    vide.style.visibility = "hidden";
    return [el("div", "", titre(`${LETTRES[p]} · ${TITRES[p]}`, debut, debut + l.length - 1, b.total(p)), calculs(l.slice(0, m), p, debut, 7.8)),
      el("div", "", vide, calculs(l.slice(m), p, debut + m, 7.8))];
  }
  function entrainement(n, quoi) {
    const b = bareme(), temps = C.secondes(etat.epreuve, etat.kyu, quoi), k = nomKyu();
    if (quoi === "colonnes") {
      const l = partie(n, quoi);
      return [page(n, ...haut(nomColonnes(l), `${k}, ${mode()} · ${duree(temps)}`, [["Points", b.total(quoi)]]), auxEuros() ? el("p", "consigne", "Tous les nombres sont en euros.") : null, el("div", "titre"), colonnes(l, 205))];
    }
    if (quoi === "problemes") {
      const l = partie(n, quoi), liste = el("ol", "problemes");
      l.forEach((p, i) => liste.append(el("li", "", el("b", "", String(i + 1)), el("span", "", p.texte), el("span", "rep", p.unite))));
      return [page(n, ...haut(TITRES[quoi], `${k}, ${mode()} · ${duree(temps)}`, [["Points", 100]]), liste)];
    }
    const nb = b.nombre(quoi), series = seriesDe(quoi), cotes = [el("div"), el("div")];
    const rang = nb > 20 ? 7 : nb > 10 ? 10.2 : 9;
    for (let s = 1; s <= series; s += 1) {
      const entete = el("div", "titre", el("h3", "", `Série ${s}`), sur(b.total(quoi)));
      cotes[(s - 1) % 2].append(entete, calculs(partie(n, quoi, s), quoi, 1, rang));
    }
    return [page(n, ...haut(TITRES[quoi], `${k}, ${mode()} · ${duree(temps)} par série`, [["Meilleure série", b.total(quoi)]]), consigneVirgules(), el("div", "deux", ...cotes))];
  }
  const seriesDe = quoi => (bareme().nombre(quoi) > 10 ? 2 : 4);

  // ------------------------------------------------------------- le corrigé
  function sommes(liste, debut) {
    const g = el("div", liste.some(c => c.resultat.n > 9999999999) ? "sommes longues" : "sommes");
    g.style.setProperty("--col", liste.length === 50 ? 10 : 5);
    liste.forEach((c, i) => g.append(el("div", "", el("b", "", String(debut + i)), C.reponse(auxEuros() ? {...c, euros: true} : c))));
    return g;
  }
  function solutions(liste, quoi, debut, rang) {
    const t = el("table", liste.some(c => C.reponse(c).length > 15) ? "calculs longs" : "calculs");
    t.style.setProperty("--rang", `${rang}mm`);
    liste.forEach((c, i) => t.append(el("tr", i && i % 10 === 0 ? "moitie" : "", el("td", "", String(debut + i)), el("td", "", operation(c, quoi)), el("td", "", C.reponse(c)))));
    return t;
  }
  function corrige(n) {
    const quoi = etat.type, b = bareme();
    const p = el("section", "page corrige", el("div", "petit", el("b", "", `Corrigé · ${quoi === "complete" ? "" : `${NOMS[quoi]} · `}${C.kyuDe(etat.kyu).nom}, ${mode()}`), `Feuille n°${I}${n}`));
    if (quoi === "complete" || quoi === "colonnes") {
      const l = partie(n, "colonnes");
      p.append(el("div", "bloc-corrige", el("h3", "", `${nomColonnes(l)} `, el("small", "", `${b.points.colonnes} points chacune`)), sommes(l, 1)));
    }
    if (quoi === "problemes") {
      const liste = el("ol", "problemes");
      partie(n, quoi).forEach((x, i) => liste.append(el("li", "", el("b", "", String(i + 1)), el("span", "", `${x.calcul} =`), el("b", "", C.reponse(x)))));
      p.append(liste, el("p", "consigne", "10 points par problème. Une réponse sans son unité ou mal arrondie ne compte pas."));
    }
    if (quoi === "complete") {
      const deux = el("div", "deux bloc-corrige");
      let debut = b.nombre("colonnes") + 1;
      ["fois", "divise"].filter(x => b.nombre(x)).forEach(x => {
        const l = partie(n, x);
        if (!b.nombre("divise")) { // dix de chaque côté, comme sur la feuille
          [0, 10].forEach(i => deux.append(el("div", "", el("h3", "", i ? "\u00a0" : TITRES[x], el("small", "", i ? "" : `${b.points[x]} points chacune`)), solutions(l.slice(i, i + 10), x, debut + i, 7.6))));
          return;
        }
        deux.append(el("div", "", el("h3", "", `${TITRES[x]} `, el("small", "", `${b.points[x]} points chacune`)), solutions(l, x, debut, l.length > 20 ? 5.9 : 7.6)));
        debut += l.length;
      });
      if (deux.children.length) p.append(deux);
      p.append(el("p", "consigne", `Réussi à partir de ${b.seuil} points sur ${b.max}, en ${b.minutes}${I}minutes.`));
    } else if (quoi === "fois" || quoi === "divise") {
      const cotes = [el("div"), el("div")];
      for (let s = 1; s <= seriesDe(quoi); s += 1) cotes[(s - 1) % 2].append(el("div", "bloc-corrige", el("h3", "", `Série ${s}`), solutions(partie(n, quoi, s), quoi, 1, b.nombre(quoi) > 20 ? 6.6 : 7.6)));
      p.append(el("div", "deux", ...cotes));
    }
    p.append(pied(n, true));
    return p;
  }

  const pagesDe = n => (etat.type === "complete" ? epreuve(n) : entrainement(n, etat.type));
  const numeros = () => Array.from({length: etat.feuilles}, (_, i) => C.numeroSuivant(etat.numero, i));

  // ------------------------------------------------------------- l'écran
  const pluriel = (n, mot) => `${n}${I}${mot}${n > 1 ? "s" : ""}`;
  function boutons(boite, liste, actif, classe, choisir) {
    boite.replaceChildren(...liste.map(([cle, ...dedans]) => {
      const b = el("button", classe(cle), ...dedans);
      b.type = "button";
      b.dataset.cle = cle;
      b.setAttribute("aria-pressed", String(cle === actif));
      b.addEventListener("click", () => { choisir(cle); etat.page = 0; dessiner(); boite.querySelector(`[data-cle="${etat[boite.id === "kyus" ? "kyu" : "type"]}"]`)?.focus({preventScroll: true}); });
      return b;
    }));
  }
  function regles() {
    const b = bareme(), t = etat.type, seul = t !== "complete";
    const lignes = !seul ? [[b.calculs, "calculs"], [`${b.minutes}${I}min`, "de temps"], [`${b.seuil}${I}/${I}${b.max}`, "pour réussir"]]
      : [[b.nombre(t), t === "problemes" ? "problèmes" : t === "colonnes" ? "colonnes" : "calculs par série"], [duree(C.secondes(etat.epreuve, etat.kyu, t)), "de temps"], [b.total(t), "points"]];
    $("regles").replaceChildren(...lignes.map(([n, mot]) => el("div", "", el("dt", "", mot), el("dd", "", String(n)))));
  }
  let vues = [];
  function dessiner() {
    if (!typesDe().includes(etat.type)) etat.type = "complete";
    document.querySelectorAll("[data-epreuve]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.epreuve === etat.epreuve)));
    document.querySelectorAll("[data-corrige]").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.corrige === "1") === etat.corrige)));
    boutons($("kyus"), C.KYU.map(k => [k.cle, k.nom.replace(" kyu", ""), el("small", "", k.jp)]), etat.kyu, () => "kyu", c => { etat.kyu = c; });
    const types = typesDe();
    $("types").dataset.n = types.length - 1;
    $("types").style.setProperty("--n", Math.max(1, types.length - 1));
    boutons($("types"), types.map(t => [t, NOMS[t]]), etat.type, t => (t === "complete" ? "type complete" : "type"), t => { etat.type = t; });
    regles();
    $("nombre").textContent = etat.feuilles;
    $("moins").disabled = etat.feuilles <= 1;
    $("plus").disabled = etat.feuilles >= C.FEUILLES_MAX;
    $("numero").value = etat.numero;
    const f = pagesDe(etat.numero);
    vues = [...f.map((p, i) => [f.length > 1 ? `Page ${i + 1} sur ${f.length}` : "La feuille", p]), ...(etat.corrige ? [["Le corrigé", corrige(etat.numero)]] : [])];
    const total = etat.feuilles * vues.length;
    $("pages").textContent = etat.feuilles > 1 ? `${pluriel(total, "page")} · n°${I}${etat.numero} à ${C.numeroSuivant(etat.numero, etat.feuilles - 1)}${etat.corrige ? " · corrigés à la fin" : ""}`
      : pluriel(total, "page") + (f.length === 2 ? " · la feuille s’imprime en recto verso" : "");
    montrer();
  }
  function montrer() {
    etat.page = Math.max(0, Math.min(etat.page, vues.length - 1));
    const [nom, p] = vues[etat.page];
    $("page-nom").textContent = nom;
    $("page-avant").disabled = etat.page === 0;
    $("page-apres").disabled = etat.page === vues.length - 1;
    $("vitre").replaceChildren(p);
    echelle();
  }
  function echelle() {
    const p = $("vitre").firstElementChild;
    if (p) p.style.transform = `scale(${$("vitre").clientWidth / p.offsetWidth})`;
  }

  // Toutes les feuilles, puis tous les corrigés : on distribue le début du paquet,
  // on garde la fin.
  function preparer() {
    const n = numeros();
    $("papier").replaceChildren(...n.flatMap(pagesDe), ...(etat.corrige ? n.map(corrige) : []));
  }
  const titrePage = document.title;
  window.addEventListener("beforeprint", () => { preparer(); document.title = `Soroban ${C.kyuDe(etat.kyu).nom} ${mode()} n° ${etat.numero}`; });
  window.addEventListener("afterprint", () => { $("papier").replaceChildren(); document.title = titrePage; });
  $("imprimer").addEventListener("click", () => window.print());

  document.querySelectorAll("[data-epreuve]").forEach(b => b.addEventListener("click", () => { etat.epreuve = b.dataset.epreuve; etat.page = 0; dessiner(); }));
  document.querySelectorAll("[data-corrige]").forEach(b => b.addEventListener("click", () => { etat.corrige = b.dataset.corrige === "1"; dessiner(); }));
  $("moins").addEventListener("click", () => { etat.feuilles -= 1; dessiner(); });
  $("plus").addEventListener("click", () => { etat.feuilles += 1; dessiner(); });
  $("page-avant").addEventListener("click", () => { etat.page -= 1; montrer(); });
  $("page-apres").addEventListener("click", () => { etat.page += 1; montrer(); });
  $("autres").addEventListener("click", () => { etat.numero = hasard(); dessiner(); });
  $("numero").addEventListener("input", () => {
    const n = Number($("numero").value);
    if (C.numeroValide(n) && n !== etat.numero) { etat.numero = n; dessiner(); }
  });
  $("numero").addEventListener("blur", () => { $("numero").value = etat.numero; });
  window.addEventListener("resize", echelle);
  dessiner();
})();
