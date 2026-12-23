// Défi calcul — la fiche à imprimer d'une série (23/12/2026).
//
// Demandes de Gwenaël (23/12) : une fiche par élève, le cours si on le veut,
// la correction en petit derrière ; la feuille entière ou la demi-feuille
// (deux fiches par A4, à couper) ; plusieurs versions ; un entraînement ou
// une évaluation ; et une mise en page qui tient avec toutes les questions,
// des plus courtes (7 × 8) aux plus longues (un point, un milieu, une case).
//
// La règle de la mise en page : LA PLACE SUIT LA QUESTION. Les courtes vont
// par trois (ou par deux) sur une ligne, les moyennes par deux, les longues
// ont toute la largeur ; une ligne de fractions est plus haute. La taille
// d'écriture est la plus grande qui fait tenir toute la fiche, la même
// partout et la même pour toutes les versions. Sous 11 points, la fiche est
// refusée (`tient: false`) : la page propose alors la feuille entière.
//
// LE REPÈRE D'UN CALCUL (Gwenaël, 23/12) : « 2. » devant 3/5 se lit comme un
// nombre, mais il faut pouvoir dire « le calcul 12 ». Le numéro est donc petit,
// gris, dans une bille : ni un nombre du calcul, ni une case.
// La correction garde la disposition de la fiche, ligne pour ligne : chaque
// calcul corrigé est à la même place, avec le même repère.
//
// Ce fichier ne tire aucun calcul et ne connaît pas la page : elle lui donne
// les calculs, la façon de les écrire et la carte « À retenir » d'une étoile.
(function initDefiCalculFiche(root) {
  "use strict";

  const TAILLES = Object.freeze({max: 16, net: 13, min: 11, pas: .5});
  const LETTRES = "ABCD";
  const VERSIONS = Object.freeze([1, 2, 4]);
  // Au-delà, les cours ne tiennent plus derrière la fiche : ils ont leur feuille.
  const COURS_AU_DOS = Object.freeze({a4: 6, demi: 2});
  const COURS_PAR_FEUILLE = 6;
  const ECHELLE_MIN = .56; // ses exemples s'impriment alors en 8 points
  const LARGEUR_CARTE = 366; // la carte « À retenir » du téléphone, en px

  const el = (balise, classe, texte) => {
    const n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined) n.textContent = texte;
    return n;
  };
  const casesDe = texte => (String(texte).match(/□/g) || []).length;

  // Les nombres d'une réponse à plusieurs cases, dans l'ordre des cases ;
  // null quand on ne peut pas les remettre sûrement à leur place (la
  // correction écrit alors la réponse entière, après le calcul).
  function valeursDesCases(calcul) {
    const n = casesDe(calcul.texte);
    if (n < 2 || /[𝑥𝑎𝑦𝑛√^]/u.test(calcul.reponse)) return null;
    const lus = String(calcul.reponse).match(/−?\d[\d\u202f\u00a0]*(?:,\d+)?/g) || [];
    return lus.length === n ? lus.map(v => v.trim()) : null;
  }

  // Un calcul corrigé, sur une ligne : la réponse dans sa case.
  function ecrireCorrige(dans, calcul, ecrire) {
    if (calcul.dansLaCase) return ecrire(dans, calcul.texte, calcul.dansCase);
    // (Une seule case, dans une fraction : le nombre y va aussi.)
    if (casesDe(calcul.texte) === 1 && !/[/=]/.test(calcul.reponse)) return ecrire(dans, calcul.texte, calcul.reponse);
    const valeurs = valeursDesCases(calcul);
    if (valeurs) {
      // (Une case à la fois : chacune a sa valeur.)
      let i = 0;
      String(calcul.texte).split(/(□\/□|□)/).forEach(bout => {
        if (bout === "□") ecrire(dans, "□", valeurs[i++]);
        else if (bout === "□/□") { const b = el("span", "dcp-rep"); ecrire(b, `${valeurs[i]}/${valeurs[i + 1]}`); i += 2; dans.append(b); }
        else if (bout) ecrire(dans, bout);
      });
      return dans;
    }
    // La réponse redit la fin de l'énoncé (« 𝑥 = 2 ou 𝑥 = 6 », « (−3 ; 4) ») :
    // l'énoncé s'arrête là où elle commence.
    const texte = String(calcul.texte);
    const avant = texte.slice(0, texte.indexOf("□"));
    let k = 0;
    while (k < avant.length && !String(calcul.reponse).startsWith(avant.slice(k))) k += 1;
    const apres = texte.slice(texte.lastIndexOf("□") + 1);
    ecrire(dans, avant.slice(0, k));
    dans.append(ecrire(el("span", "dcp-rep"), calcul.reponse));
    if (apres && !String(calcul.reponse).endsWith(apres)) ecrire(dans, apres);
    return dans;
  }

  function composer(demande) {
    const {versions, usage, taille, cours, dos, etoiles, niveau, ecrire, ecrireCalcul, carte, zone, sansPlaces = []} = demande;
    const demi = taille === "demi";
    const evaluation = usage === "evaluation";
    const N = versions[0].length;
    const nom = i => (versions.length > 1 ? LETTRES[i] : "");
    const rangCours = new Map(etoiles.map((x, i) => [x.cle, i + 1]));
    const avecCours = !evaluation && cours;
    // (« 𝑥 □ » : l'énoncé ne donne pas le signe, il est dans la réponse.)
    const avecSigne = versions.some(v => v.some(c => /[𝑥𝑎𝑦𝑛²]\s□|□\s□/u.test(c.texte)));
    // (Lot « les mots et le choix de l'opération » : « 24 − 6 » pour un petit
    // problème, « une somme » pour « 7 + 3 × 5 est □ » — pas un résultat.)
    // (Un petit problème — `histoire` — se lit aussi comme un énoncé, et sa
    // réponse est un nombre, ou « oui », « non ».)
    const enonce = c => c.histoire || /[.?]\s.*\?\s□$/u.test(c.texte);
    const tous = versions.flat();
    const consigne = [
      tous.every(c => c.operation) ? "." : ", de tête : j’écris seulement le résultat.",
      avecSigne ? " Le signe s’écrit dans la case." : "",
      tous.some(c => c.operation && enonce(c)) ? " Problème : j’écris l’opération, sans la calculer." : "",
      tous.some(c => c.operation && !enonce(c)) ? " J’écris « une somme », « une différence », « un produit » ou « un quotient »." : ""
    ].join("");
    zone.replaceChildren();

    const tete = (titre, lettre, droite) => {
      const t = el("div", "fi-tete");
      const g = el("span");
      g.append(el("b", "", titre));
      if (lettre) g.append(el("span", "fi-lettre", lettre));
      t.append(g, droite);
      return t;
    };
    const identite = () => {
      const s = el("span", "fi-qui");
      (evaluation ? ["Nom et prénom", "Classe", "Date"] : ["Prénom", "Date"]).forEach((mot, i) => s.append(el("span", i ? "fi-trait court" : "fi-trait", `${mot} :`)));
      return s;
    };

    // Une carte « À retenir », ajustée à sa case plus tard (poserCartes).
    const carteDe = etoile => {
      const c = el("div", "fi-carte");
      const h = el("h3");
      const nomEtoile = el("span");
      ecrire(nomEtoile, etoile.nom);
      h.append(nomEtoile);
      // (À droite : « Cours 1 » devant « × 50 » se lirait « 1 × 50 ».)
      if (etoiles.length > 1) h.append(el("i", "", `Cours ${rangCours.get(etoile.cle)}`));
      const boite = el("div", "fi-carte-boite");
      boite.append(carte(etoile.cle));
      c.append(h, boite);
      return c;
    };
    const grilleCours = (liste, colonnes) => {
      const g = el("div", "fi-cours");
      g.style.gridTemplateColumns = `repeat(${colonnes}, minmax(0, 1fr))`;
      liste.forEach(x => g.append(carteDe(x)));
      return g;
    };

    const questions = calculs => {
      const z = el("div", "fi-questions");
      z.append(...calculs.map(c => {
        const q = el("div", "fi-q");
        const t = el("div", "fi-t");
        ecrireCalcul(t, c);
        if ((c.operation || c.histoire) && enonce(c)) t.classList.add("fi-enonce");
        if (casesDe(c.texte) > 1) t.classList.add("fi-petites");
        else if (c.operation || String(c.reponse).length > 6) t.classList.add("fi-large");
        q.append(el("span", "fi-n", "30"), t);
        q.calcul = c;
        return q;
      }));
      return z;
    };

    const recto = (calculs, i, coursIci) => {
      const f = el("div", "fi-face");
      const t = tete(evaluation ? "Évaluation" : "Calcul mental", nom(i), identite());
      const sous = el("div", "fi-sous");
      sous.append(el("span", "", `${niveau} · ${N} calculs${consigne}`));
      if (evaluation) sous.append(el("span", "fi-score", `/ ${N}`));
      f.append(t, sous);
      if (coursIci === "recto") {
        const g = grilleCours(etoiles, etoiles.length);
        g.classList.add("fi-recto");
        f.append(g);
      }
      f.append(questions(calculs));
      if (!evaluation) {
        const p = el("div", "fi-pied");
        p.append(el("span", "", `J’ai réussi ........ calculs sur ${N}.`), el("span", "", dos ? (coursIci === "dos" ? "Le cours et la correction sont au dos." : "La correction est au dos.") : ""));
        f.append(p);
      }
      return f;
    };

    const correction = (rangs, i, titre) => {
      const k = el("div", "fi-corr");
      k.append(el("h2", "", `${nom(i) ? `${titre}${titre ? " · " : ""}${evaluation ? "Sujet" : "fiche"} ${nom(i)}` : titre || "Les réponses"}`));
      const l = el("div", "fi-corr-l");
      let numero = 0;
      rangs.forEach(rang => {
        const g = el("div", "fi-corr-rang");
        g.style.gridTemplateColumns = `repeat(${rang.k}, minmax(0, 1fr))`;
        rang.calculs.forEach(c => {
          const d = el("div", "fi-corr-q");
          const t = el("span");
          ecrireCorrige(t, c, ecrire);
          numero += 1;
          d.append(el("span", "fi-n", String(numero)), t);
          if (avecCours && etoiles.length > 1) d.append(" ", el("em", "", `cours ${rangCours.get(c.cle)}`));
          g.append(d);
        });
        l.append(g);
      });
      k.append(l);
      return k;
    };
    const verso = (rangs, i, coursIci) => {
      const f = el("div", "fi-face fi-dos");
      const auDos = coursIci === "dos";
      f.append(tete(auDos ? "Le cours et la correction" : "Brouillon et correction", nom(i), el("span")));
      if (auDos) f.append(grilleCours(etoiles, etoiles.length === 1 ? 1 : 2));
      else {
        const r = el("div", "fi-refais", "Je refais ici les calculs que j’ai ratés.");
        f.append(r);
      }
      f.append(correction(rangs, i, "Correction"));
      return f;
    };

    const feuille = (faces, classe = "") => {
      const s = el("section", `fi-page${classe}`);
      s.append(...faces);
      zone.append(s);
      return s;
    };

    // La place d'une question : sa largeur et sa hauteur mesurées à cette
    // taille ; puis trois blocs (par trois, par deux, seule), dans cet ordre.
    const largeurDispo = z => z.clientWidth;
    function ranger(z, colonnesMax, serre, poser) {
      z.classList.toggle("fi-serre", serre);
      const px = v => v * 96 / 25.4;
      const W = largeurDispo(z);
      const H = z.clientHeight;
      const ecart = px(10);
      const blocs = [[], [], []];
      [...z.querySelectorAll(".fi-q")].forEach(q => {
        const t = q.querySelector(".fi-t").getBoundingClientRect();
        const w = t.width + px(7.5) + 1; // (la pastille et son écart)
        const place = k => (W - ecart * (k - 1)) / k;
        const k = colonnesMax >= 3 && w <= place(3) ? 3 : w <= place(2) ? 2 : w <= place(1) ? 1 : 0;
        q.haut = Math.max(t.height + px(serre ? 1.4 : 2.6), px(serre ? 7.4 : 8));
        q.tropLarge = !k;
        blocs[3 - Math.max(k, 1)].push(q);
      });
      // (Un bloc par trois presque vide rejoint les questions par deux.)
      if (blocs[0].length && blocs[0].length < 3 && blocs[1].length) blocs[1].unshift(...blocs[0].splice(0));
      // (Fiche serrée : les fractions, plus hautes, se mettent côte à côte.)
      if (serre) blocs.forEach(b => { const rang = new Map(b.map((q, i) => [q, i])); b.sort((x, y) => (Math.abs(y.haut - x.haut) > px(2) ? y.haut - x.haut : rang.get(x) - rang.get(y))); });
      const lignes = [];
      blocs.forEach((qs, b) => {
        const k = 3 - b;
        const rangs = Math.ceil(qs.length / k);
        for (let r = 0; r < rangs; r += 1) {
          // Un seul bloc : on descend les colonnes ; plusieurs : ligne par ligne.
          const seul = blocs.filter(x => x.length).length === 1;
          const dedans = [];
          for (let c = 0; c < k; c += 1) { const q = qs[seul ? c * rangs + r : r * k + c]; if (q) dedans.push(q); }
          lignes.push({k, dedans, haut: Math.max(...dedans.map(q => q.haut))});
        }
      });
      const total = lignes.reduce((s, l) => s + l.haut, 0);
      const tient = total <= H && !blocs.some(b => b.some(q => q.tropLarge));
      if (poser) {
        // Le reste de la hauteur se partage (pas plus de 2 cm par ligne).
        const plus = Math.max(0, Math.min((H - total) / lignes.length, px(12)));
        z.replaceChildren(...lignes.map(l => {
          const g = el("div", "fi-ligne");
          g.style.gridTemplateColumns = `repeat(${l.k}, minmax(0, 1fr))`;
          g.style.height = `${l.haut + plus}px`;
          g.append(...l.dedans);
          return g;
        }));
        z.querySelectorAll(".fi-n").forEach((n, i) => { n.textContent = String(i + 1); });
        return lignes.map(l => ({k: l.k, calculs: l.dedans.map(q => q.calcul)}));
      }
      // Ce qui rend une fiche moins nette : des questions seules sur leur
      // ligne, et plusieurs dispositions à la suite.
      return tient ? {seules: blocs[2].length, blocs: blocs.filter(b => b.length).length} : null;
    }

    // Ce qui tient sur toutes les versions, au plus net : une grande écriture,
    // mais un point de moins vaut mieux qu'une question seule sur sa ligne.
    function mesurer(coursIci) {
      zone.replaceChildren();
      const essais = versions.map((calculs, i) => {
        const f = recto(calculs, i, coursIci);
        const s = el("section", demi ? "fi-page fi-deux" : "fi-page");
        s.append(f);
        zone.append(s);
        return f.querySelector(".fi-questions");
      });
      let meilleur = null;
      for (const serre of [false, true]) {
        for (let t = TAILLES.max; t >= TAILLES.min; t -= TAILLES.pas) {
          // (Sous 13 points, on ne descend que si rien d'autre ne tient.)
          if (meilleur && t < TAILLES.net) break;
          essais.forEach(z => { z.style.fontSize = `${t}pt`; });
          for (const colonnes of [2, 3]) {
            const vus = essais.map(z => ranger(z, colonnes, serre, false));
            if (!vus.every(Boolean)) continue;
            const note = TAILLES.max - t + Math.max(...vus.map(v => v.seules + 2 * (v.blocs - 1)));
            if (!meilleur || note < meilleur.note) meilleur = {t, colonnes, serre, note};
          }
        }
        if (meilleur) break;
      }
      return meilleur;
    }

    const places = !avecCours ? [""] : [
      ...(!demi && etoiles.length <= 2 ? ["recto"] : []),
      ...(dos && etoiles.length <= COURS_AU_DOS[demi ? "demi" : "a4"] ? ["dos"] : []),
      "feuille"
    ].filter(place => !sansPlaces.includes(place));
    let choix = null;
    for (const coursIci of places) {
      const m = mesurer(coursIci);
      if (m && (coursIci !== "recto" || m.t >= 12)) { choix = {...m, coursIci}; break; }
    }
    zone.replaceChildren();
    if (!choix) return {tient: false};

    // Les fiches : le recto rangé donne la place de chaque calcul (les courts
    // d'abord), la correction reprend les mêmes lignes.
    const rectos = versions.map((calculs, i) => recto(calculs, i, choix.coursIci));
    const poserRecto = f => {
      const z = f.querySelector(".fi-questions");
      z.style.fontSize = `${choix.t}pt`;
      return ranger(z, choix.colonnes, choix.serre, true);
    };
    const paires = [];
    const fiches = demi && versions.length === 1 ? [0, 0] : versions.map((_, i) => i);
    for (let i = 0; i < fiches.length; i += demi ? 2 : 1) paires.push(fiches.slice(i, i + (demi ? 2 : 1)));
    const rangees = [];
    const groupe = {eleve: [], corrige: [], cours: []};
    paires.forEach(p => {
      const faces = p.map((v, j) => (j && p[0] === v ? recto(versions[v], v, choix.coursIci) : rectos[v]));
      groupe.eleve.push(feuille(faces, demi ? " fi-deux" : ""));
      faces.forEach((f, j) => { rangees[p[j]] = poserRecto(f); });
      if (!evaluation && dos) groupe.eleve.push(feuille(p.map(v => verso(rangees[v], v, choix.coursIci)), demi ? " fi-deux" : ""));
    });
    // Le corrigé à part : toutes les versions, sur le moins de feuilles possible.
    if (evaluation || !dos) {
      let page = null;
      const ouvrir = () => {
        const f = el("div", "fi-face fi-a-part");
        f.append(tete(evaluation ? "Corrigé de l’évaluation" : "Correction", "", el("span", "", `${niveau} · ${N} calculs`)));
        page = f;
        groupe.corrige.push(feuille([f]));
      };
      ouvrir();
      versions.forEach((_, i) => {
        const k = correction(rangees[i], i, evaluation ? "" : "Correction");
        page.append(k);
        if (page.scrollHeight > page.clientHeight + 1 && page.querySelectorAll(".fi-corr").length > 1) { k.remove(); ouvrir(); page.append(k); }
      });
    }
    if (choix.coursIci === "feuille") {
      for (let i = 0; i < etoiles.length; i += COURS_PAR_FEUILLE) {
        const f = el("div", "fi-face fi-dos");
        const lot = etoiles.slice(i, i + COURS_PAR_FEUILLE);
        f.append(tete("Le cours", "", el("span", "", niveau)), grilleCours(lot, lot.length === 1 ? 1 : 2));
        groupe.cours.push(feuille([f]));
      }
    }
    // (Un cours devenu trop petit pour être lu change de place.)
    if (poserCartes(zone) < ECHELLE_MIN && choix.coursIci !== "feuille") return composer({...demande, sansPlaces: [...sansPlaces, choix.coursIci]});
    const deborde = [...zone.querySelectorAll(".fi-face")].filter(f => f.scrollHeight > f.clientHeight + 1 || f.scrollWidth > f.clientWidth + 1).length;
    return {tient: true, taille: choix.t, colonnes: choix.colonnes, cours: choix.coursIci, groupe, fichesParTirage: fiches.length, rangees, deborde};
  }

  // Chaque carte garde sa mise en page du téléphone et rapetisse d'un bloc.
  function poserCartes(zone) {
    let plusPetite = 9;
    zone.querySelectorAll(".fi-carte-boite").forEach(boite => {
      const c = boite.firstElementChild;
      c.style.transform = "none";
      // Un calcul d'un seul tenant, trop long : il rapetisse, comme à l'écran.
      c.querySelectorAll(".dc-retenir-calcul").forEach(calcul => {
        const place = c.clientWidth - 4;
        if (calcul.scrollWidth > place) calcul.style.fontSize = `${(Math.floor(place / calcul.scrollWidth * 98) / 100).toFixed(2)}em`;
      });
      const e = Math.min(1.15, boite.clientWidth / LARGEUR_CARTE, boite.clientHeight / c.offsetHeight);
      c.style.transform = `translate(-50%, -50%) scale(${e.toFixed(3)})`;
      boite.dataset.echelle = e.toFixed(2);
      plusPetite = Math.min(plusPetite, e);
    });
    return plusPetite;
  }

  root.MATHSGO_DEFI_CALCUL_FICHE = Object.freeze({TAILLES, VERSIONS, composer, ecrireCorrige, valeursDesCases, casesDe});
})(typeof window !== "undefined" ? window : globalThis);
if (typeof module === "object" && module.exports) module.exports = globalThis.MATHSGO_DEFI_CALCUL_FICHE;
