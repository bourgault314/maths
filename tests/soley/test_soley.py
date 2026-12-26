#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Batterie de tests Solèy — SOLEY.md §5.

Exécute les 7 contrôles obligatoires sur la version déployée (par défaut)
ou sur une copie locale du dépôt (--root <dossier-du-depot>).

  python tests/soley/test_soley.py                     # version déployée mathsgo.re
  python tests/soley/test_soley.py --root .            # copie locale (serveur intégré)
  python tests/soley/test_soley.py --url https://…     # autre URL

Prérequis : pip install playwright && python -m playwright install chromium
Sortie : un PASS/FAIL par section, code retour 0 si tout est vert.
"""

import argparse
import http.server
import json
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

URL_DEPLOYEE = "https://mathsgo.re/outils/club_maths/soley.html"
CHEMIN_PAGE = "/outils/club_maths/soley.html"
CS = 100  # taille d'une case dans le viewBox du plateau (constante du jeu)

# Choix cookies « refusé » posé AVANT le chargement : pas de bannière, pas de mesure.
INIT_CONSENTEMENT = (
    "try{localStorage.setItem('mathsgo:consentement:v1',"
    "JSON.stringify({value:'denied',version:1,updatedAt:Date.now()}));}catch(e){}"
)


def demarrer_serveur_local(racine: Path):
    """Sert la racine du dépôt en HTTP local (les chemins absolus /assets/… fonctionnent)."""

    class Silencieux(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(racine), **kwargs)

        def log_message(self, *args):
            pass

    httpd = socketserver.TCPServer(("127.0.0.1", 0), Silencieux)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}"


# ---------------------------------------------------------------------------
# T1 — cohérence des données de chaque niveau (bornes, chevauchements, outils)
# ---------------------------------------------------------------------------
JS_COHERENCE = """
() => {
  const fails = [];
  const LV = window.SOLEY.LV;
  const TYPES = new Set(['b','s2','s3','m','x2','x3']);
  const dirOk = d => Number.isInteger(d) && d >= 0 && d <= 3;
  const frOk = f => Array.isArray(f) && f.length === 2 &&
    Number.isInteger(f[0]) && Number.isInteger(f[1]) && f[0] >= 0 && f[1] >= 1;
  if (LV.length !== 105) fails.push(`LV.length=${LV.length} au lieu de 105`);
  const cles = new Set();
  LV.forEach((L, i) => {
    const nom = `${i}:${L.name}`;
    const dans = (x, y) => Number.isInteger(x) && Number.isInteger(y) &&
      x >= 0 && y >= 0 && x < L.cols && y < L.rows;
    if (!(L.cols >= 4 && L.rows >= 3)) fails.push(`${nom}: grille ${L.cols}x${L.rows}`);
    const cle = L.w + ':' + L.name;
    if (cles.has(cle)) fails.push(`${nom}: clé de sauvegarde en double (${cle})`);
    cles.add(cle);
    const occ = new Map();
    const pose = (x, y, quoi) => {
      if (!dans(x, y)) fails.push(`${nom}: ${quoi} hors grille (${x},${y})`);
      const k = x + ',' + y;
      if (occ.has(k)) fails.push(`${nom}: ${quoi} chevauche ${occ.get(k)} en (${x},${y})`);
      occ.set(k, quoi);
    };
    (L.suns || []).forEach(s => { pose(s.x, s.y, 'soleil');
      if (!dirOk(s.dir)) fails.push(`${nom}: direction de soleil ${s.dir}`);
      if (s.val !== undefined && !frOk(s.val)) fails.push(`${nom}: val de soleil invalide`); });
    (L.targets || []).forEach(t => { pose(t.x, t.y, 'case créole');
      if (!frOk(t.need) || t.need[0] < 1) fails.push(`${nom}: need invalide`); });
    (L.rocks || []).forEach(r => pose(r[0], r[1], 'roche'));
    (L.fruits || []).forEach(f => pose(f[0], f[1], 'fruit'));
    (L.gates || []).forEach(g => { pose(g.x, g.y, 'passe');
      if (!frOk(g.max) || g.max[0] < 1) fails.push(`${nom}: max de passe invalide`); });
    (L.fixed || []).forEach(fx => { pose(fx[1], fx[2], 'pièce scellée');
      if (!fx[0] || !TYPES.has(fx[0].t)) fails.push(`${nom}: pièce scellée invalide`); });
    if (!L.suns || !L.suns.length) fails.push(`${nom}: aucun soleil`);
    if (!L.targets || !L.targets.length) fails.push(`${nom}: aucune case créole`);
    (L.tools || []).forEach((t, j) => {
      if (!t || !TYPES.has(t.t)) { fails.push(`${nom}: outil ${j} de type inconnu`); return; }
      const dirs = [];
      if ('in' in t) dirs.push(t.in);
      if ('out' in t) dirs.push(t.out);
      if (t.outs) dirs.push(...t.outs);
      if (t.ins) dirs.push(...t.ins);
      if (!dirs.every(dirOk)) fails.push(`${nom}: outil ${j} directions invalides`);
    });
    if (!Array.isArray(L.sol) || !L.sol.length) { fails.push(`${nom}: sol absent`); return; }
    const solCases = new Set(), solOutils = new Set();
    L.sol.forEach(([ti, x, y]) => {
      if (!L.tools[ti]) fails.push(`${nom}: sol référence l'outil ${ti} inexistant`);
      if (solOutils.has(ti)) fails.push(`${nom}: sol réutilise l'outil ${ti}`);
      solOutils.add(ti);
      if (!dans(x, y)) fails.push(`${nom}: sol hors grille (${x},${y})`);
      const k = x + ',' + y;
      if (solCases.has(k)) fails.push(`${nom}: sol pose deux pièces en (${x},${y})`);
      solCases.add(k);
      if (occ.has(k)) fails.push(`${nom}: sol pose sur ${occ.get(k)} en (${x},${y})`);
    });
  });
  return fails;
}
"""

# ---------------------------------------------------------------------------
# T2 + T3 — les 70 solutions de référence gagnent et ramassent tous les fruits
# ---------------------------------------------------------------------------
JS_SOLUTIONS = """
() => {
  const S = window.SOLEY;
  const resultats = [];
  for (let i = 0; i < S.LV.length; i++) {
    const r = S.solve(i);
    const sim = S.simulate();
    resultats.push({
      nom: S.LV[i].w + ':' + S.LV[i].name,
      gagne: !!r.win,
      fruitsPris: sim.fruits.size,
      fruitsTotal: S.LV[i].fruits.length,
    });
  }
  S.openLevel(0); // purge les minuteries de la dernière célébration
  return resultats;
}
"""

# ---------------------------------------------------------------------------
# T4 — une passe étroite bloque un rayon trop épais (« Trop gros pour passer »)
# ---------------------------------------------------------------------------
JS_PASSE = """
() => {
  const S = window.SOLEY;
  const i = S.LV.findIndex(l => l.name === 'Trop gros pour passer');
  if (i < 0) return { erreur: 'niveau « Trop gros pour passer » introuvable' };
  const L = S.LV[i];
  S.openLevel(i);
  // Le soleil part de (0,6) vers la droite. Un miroir sous la passe (4,2) lui envoie le rayon ENTIER, par le bas.
  const ti = L.tools.findIndex(t => t.t === 'b' && t.in === 1 && t.out === 0);
  S.state.placed = { '4,6': { def: L.tools[ti], ti } };
  const contour = S.simulate();
  const gates = L.gates.map(g => [g.x, g.y]);
  // Le rayon 1/1 doit être tronqué une demi-case avant une passe.
  const tronque = contour.segs.some(sg =>
    sg.val[0] === 1 && sg.val[1] === 1 &&
    gates.some(([gx, gy]) => Math.abs(sg.x2 - gx) + Math.abs(sg.y2 - gy) === 0.5));
  // Solution de référence : le sixième passe, les deux cases sont servies.
  S.state.placed = {};
  L.sol.forEach(([ti, x, y]) => { S.state.placed[x + ',' + y] = { def: L.tools[ti], ti }; });
  const voulu = S.simulate();
  const demiPasse = voulu.segs.some(sg =>
    sg.val[0] === 1 && sg.val[1] === 6 &&
    gates.some(([gx, gy]) => sg.x1 === gx && sg.x2 === gx &&
      Math.min(sg.y1, sg.y2) < gy && Math.max(sg.y1, sg.y2) > gy));
  S.openLevel(0);
  return { contourGagne: contour.win, tronque, vouluGagne: voulu.win, demiPasse };
}
"""

# ---------------------------------------------------------------------------
# T5 — écrans réellement masqués (display calculé, piège #id vs .classe)
# ---------------------------------------------------------------------------
JS_ECRANS = """
() => {
  const aff = id => getComputedStyle(document.getElementById(id)).display;
  return { home: aff('home'), lvscreen: aff('lvscreen'), play: aff('play') };
}
"""


def principal():
    ap = argparse.ArgumentParser(description="Batterie Solèy (SOLEY.md §5)")
    ap.add_argument("--url", default=URL_DEPLOYEE, help="URL de la page à tester")
    ap.add_argument("--root", default=None,
                    help="racine du dépôt : sert la copie locale au lieu de l'URL")
    ap.add_argument("--headed", action="store_true", help="navigateur visible")
    args = ap.parse_args()

    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

    httpd = None
    url = args.url
    if args.root:
        racine = Path(args.root).resolve()
        if not (racine / CHEMIN_PAGE.lstrip("/")).exists():
            print(f"ERREUR : {racine} ne contient pas {CHEMIN_PAGE}")
            return 2
        httpd, base = demarrer_serveur_local(racine)
        url = base + CHEMIN_PAGE
    print(f"Cible : {url}\n")

    echecs = []
    erreurs_js = []
    erreurs_console = []

    def section(titre, ok, detail=""):
        etat = "PASS" if ok else "FAIL"
        print(f"[{etat}] {titre}" + (f" — {detail}" if detail else ""))
        if not ok:
            echecs.append(titre)

    with sync_playwright() as p:
        navig = p.chromium.launch(headless=not args.headed)

        def nouvelle_page(largeur, hauteur):
            ctx = navig.new_context(viewport={"width": largeur, "height": hauteur},
                                    locale="fr-FR")
            ctx.add_init_script(INIT_CONSENTEMENT)
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.on("console",
                  lambda m: erreurs_console.append(m.text) if m.type == "error" else None)
            pg.set_default_timeout(15000)
            return ctx, pg

        # ============ passe 1 : portrait/bureau — T1 à T5 ============
        ctx1, page = nouvelle_page(1280, 800)
        page.goto(url, wait_until="load")
        page.wait_for_function("() => window.SOLEY && window.SOLEY.LV")

        # T1 — cohérence des données
        fails = page.evaluate(JS_COHERENCE)
        nb = page.evaluate("() => window.SOLEY.LV.length")
        section("T1 cohérence des données des niveaux", not fails,
                f"{nb} niveaux vérifiés" if not fails else " ; ".join(fails[:8]))

        # T5a — au chargement, seul l'accueil est affiché
        aff = page.evaluate(JS_ECRANS)
        section("T5 écrans (accueil) : #play et #lvscreen masqués",
                aff["home"] != "none" and aff["play"] == "none" and aff["lvscreen"] == "none",
                f"home={aff['home']}, lvscreen={aff['lvscreen']}, play={aff['play']}")

        # T5b — navigation réelle au clic : monde puis niveau
        page.click(".wrow[data-w='lagon']")
        aff = page.evaluate(JS_ECRANS)
        section("T5 écrans (liste des niveaux)",
                aff["lvscreen"] != "none" and aff["home"] == "none" and aff["play"] == "none",
                f"home={aff['home']}, lvscreen={aff['lvscreen']}, play={aff['play']}")
        page.click(".lvcard[data-i='0']")
        aff = page.evaluate(JS_ECRANS)
        section("T5 écrans (niveau ouvert) : #play visible, le reste masqué",
                aff["play"] == "flex" and aff["home"] == "none" and aff["lvscreen"] == "none",
                f"home={aff['home']}, lvscreen={aff['lvscreen']}, play={aff['play']}")

        # T2 + T3 — les 70 solutions gagnent, tous les fruits sont ramassés
        res = page.evaluate(JS_SOLUTIONS)
        perdants = [r["nom"] for r in res if not r["gagne"]]
        section("T2 solve(i) gagne pour les 105 niveaux", not perdants,
                f"{len(res)} solutions jouées" if not perdants else "perdants : " + ", ".join(perdants))
        sans_fruit = [r["nom"] for r in res if r["fruitsPris"] != r["fruitsTotal"]]
        total_fruits = sum(r["fruitsTotal"] for r in res)
        section("T3 tous les fruits ramassés par les solutions", not sans_fruit,
                f"{total_fruits} fruits" if not sans_fruit else "incomplets : " + ", ".join(sans_fruit))

        # T4 — passe étroite
        passe = page.evaluate(JS_PASSE)
        if "erreur" in passe:
            section("T4 la passe bloque un rayon trop épais", False, passe["erreur"])
        else:
            section("T4 la passe bloque un rayon trop épais",
                    (not passe["contourGagne"]) and passe["tronque"],
                    f"contournement perdant={not passe['contourGagne']}, rayon tronqué à la passe={passe['tronque']}")
            section("T4 les demi-rayons traversent la passe (contrôle positif)",
                    passe["vouluGagne"] and passe["demiPasse"], "")
        ctx1.close()

        # ============ passe 2 : téléphone en PAYSAGE — T6 ============
        ctx2, page = nouvelle_page(844, 390)
        page.goto(url, wait_until="load")
        page.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        page.click(".wrow[data-w='lagon']")
        page.click(".lvcard[data-i='0']")
        page.wait_for_function("() => getComputedStyle(document.getElementById('play')).display === 'flex'")

        # T6a — zéro défilement de page
        defil = page.evaluate("""() => {
          const d = document.documentElement;
          return { sw: d.scrollWidth, cw: d.clientWidth, sh: d.scrollHeight, ch: d.clientHeight };
        }""")
        section("T6 paysage : zéro défilement de page",
                defil["sw"] <= defil["cw"] + 1 and defil["sh"] <= defil["ch"] + 1,
                f"{defil['sw']}x{defil['sh']} dans {defil['cw']}x{defil['ch']}")

        # T6b — plateau à gauche, commandes à droite
        cotes = page.evaluate("""() => {
          const b = document.getElementById('boardbox').getBoundingClientRect();
          const r = document.getElementById('playright').getBoundingClientRect();
          return { plateauDroit: b.right, colonneGauche: r.left };
        }""")
        section("T6 paysage : plateau à gauche de la colonne de commandes",
                cotes["colonneGauche"] >= cotes["plateauDroit"] - 2,
                f"bord plateau={cotes['plateauDroit']:.0f}, colonne={cotes['colonneGauche']:.0f}")

        # T6c — clic précis sur une case (letterbox pris en compte), même règle que le jeu
        page.click(".chip[data-i='0']")
        cible = page.evaluate(f"""() => {{
          const L = window.SOLEY.LV[0];
          const r = document.getElementById('board').getBoundingClientRect();
          const W = L.cols * {CS}, H = L.rows * {CS};
          const sc = Math.min(r.width / W, r.height / H);
          const ox = r.left + (r.width - W * sc) / 2, oy = r.top + (r.height - H * sc) / 2;
          const [ti, x, y] = L.sol[0];
          return {{ px: ox + (x + 0.5) * sc * {CS}, py: oy + (y + 0.5) * sc * {CS}, x, y }};
        }}""")
        page.mouse.click(cible["px"], cible["py"])
        pose = page.evaluate(f"() => window.SOLEY.state.placed['{cible['x']},{cible['y']}']?.ti")
        section("T6 paysage : le clic pose la pièce dans la bonne case", pose == 0,
                f"case ({cible['x']},{cible['y']})")

        # T6c bis — le miroir posé montre sa barre à 45° et une réflexion NETTE
        miroir = page.evaluate(f"""() => {{
          const g = document.querySelector('.placed[data-cell="{cible['x']},{cible['y']}"]');
          if (!g) return null;
          return {{
            barre: !!g.querySelector('.mirbar'),
            entree: !!g.querySelector('.beampath[data-part="in"]'),
            sortie: !!g.querySelector('.beampath[data-part="out"]'),
            courbes: g.querySelectorAll('path.beampath').length,
          }};
        }}""")
        section("T6 miroir : barre à 45° + réflexion nette (2 segments, zéro courbe)",
                bool(miroir) and miroir["barre"] and miroir["entree"] and miroir["sortie"]
                and miroir["courbes"] == 0, "")

        # T6d — la victoire de bout en bout : cinématique puis fenêtre « Lévé ! »
        try:
            page.wait_for_selector("#winov.show", timeout=12000)
            fin = True
        except Exception:
            fin = False
        section("T6 victoire réelle au clic : cinématique puis fenêtre de fin", fin, "")

        # Bonus — sauvegarde locale par clé stable monde:nom + étoiles de la victoire
        sauv = page.evaluate("""() => {
          try { return JSON.parse(localStorage.getItem('soley-save-v5')); } catch (e) { return null; }
        }""")
        section("Bonus sauvegarde : clé « lagon:Premier rayon » enregistrée",
                bool(sauv and sauv.get("done", {}).get("lagon:Premier rayon")), "")
        et = page.evaluate("""() => ({ e: window.SOLEY.etoiles(0),
          pleins: document.querySelectorAll('#winstars .sunico.plein').length,
          vides: document.querySelectorAll('#winstars .sunico.vide').length })""")
        pieces = (sauv or {}).get("pieces", {}).get("lagon:Premier rayon")
        section("Bonus soleils : victoire à 1 pièce = 3 petits soleils (pièces enregistrées)",
                pieces == 1 and et["e"] == 3 and et["pleins"] == 3 and et["vides"] == 0,
                f"pieces={pieces}, etoiles={et['e']}, pleins={et['pleins']}, vides={et['vides']}")
        ctx2.close()

        # ============ passe 3 : progression verrouillée — T8 (portrait téléphone) ============
        ctx3, page = nouvelle_page(390, 844)
        page.goto(url, wait_until="load")
        page.wait_for_function("() => window.SOLEY && window.SOLEY.LV")

        # T8a — seuils de déblocage : ⌈5/8 des niveaux du monde précédent⌉
        # (lagon 11 → canne à 7 ; canne 9 → pitons à 6 ; pitons 11 dont 2 défis → forêt à 6 ;
        #  forêt 11 dont 3 défis hors seuil → volcan à 5 — niveaux défis du 17/12/2026)
        seuils = page.evaluate("() => window.SOLEY.LV.length === 105 && [0,1,2,3,4,5,6,7,8,9].map(i => window.SOLEY.seuilMonde(i))")
        section("T8 seuils de déblocage ⌈5/8⌉ par monde", seuils == [0, 7, 6, 6, 5, 5, 5, 5, 6, 6],
                f"{seuils}")

        # T8b — sauvegarde vierge : seul Le lagon est ouvert
        verrous = page.evaluate("""() => [...document.querySelectorAll('.wrow')]
          .map(b => b.dataset.w + (b.classList.contains('locked') ? ':fermé' : ':ouvert'))""")
        section("T8 accueil neuf : lagon ouvert, les 9 autres mondes fermés",
                verrous == ["lagon:ouvert", "canne:fermé", "pitons:fermé", "foret:fermé", "volcan:fermé",
                            "soleils:fermé", "marche:fermé", "tunnels:fermé", "mafate:fermé", "usine:fermé"],
                ", ".join(verrous))

        # T8b bis — la petite main montre le premier monde, puis s'en va dès qu'il y est entré (25/12/2026)
        main = [page.locator(".wrow[data-w='lagon'] .cartemain").count()]
        page.click(".wrow[data-w='lagon']")
        page.click("#backhome")
        main.append(page.locator(".cartemain").count())
        section("T8 première visite : la main montre le lagon, plus jamais après y être entré", main == [1, 0], str(main))

        # T8c — cliquer un monde fermé ne quitte pas l'accueil, la condition est lisible
        # (force : aria-disabled rend le bouton « non actionnable » pour Playwright,
        #  mais un vrai doigt peut le toucher — c'est ce geste qu'on teste)
        page.click(".wrow[data-w='canne']", force=True)
        aff = page.evaluate(JS_ECRANS)
        cond = page.evaluate("() => document.querySelector(\".wrow[data-w='canne'] .wcond\")?.textContent || ''")
        section("T8 monde fermé : clic sans effet + condition affichée (seuil + découvertes)",
                aff["home"] != "none" and aff["lvscreen"] == "none" and "Réussis 7 niveaux" in cond
                and "dont ses 5 découvertes (0/5)" in cond,
                cond.strip())

        # T8c bis — les niveaux des élèves attendent le monde 2 (25/12/2026)
        page.click("#plonger", force=True)
        eaux = page.evaluate("""() => ({
          plonge: document.getElementById('eaux').classList.contains('active'),
          cond: getComputedStyle(document.querySelector('#plonger .wcond')).display !== 'none'
            && document.querySelector('#plonger .wcond').textContent,
          haut: getComputedStyle(document.getElementById('hometotsub')).display,
        })""")
        section("T8 début du jeu : niveaux des élèves fermés, condition au toucher, pas de sous-marin en haut",
                not eaux["plonge"] and "Réussis 7 niveaux" in (eaux["cond"] or "") and eaux["haut"] == "none", str(eaux))

        # T8d — zéro défilement horizontal sur l'accueil téléphone
        defil = page.evaluate("() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })")
        section("T8 accueil téléphone : zéro défilement horizontal",
                defil["sw"] <= defil["cw"] + 1, f"{defil['sw']} dans {defil['cw']}")

        # T9 — mention Refraction : pied de page + panneau « D'où vient Solèy ? »
        apropos = page.evaluate("""() => {
          document.getElementById('aproposbtn').click();
          const ouvert = getComputedStyle(document.getElementById('aproposov')).display === 'flex';
          const texte = document.getElementById('aproposte').textContent;
          document.getElementById('aproposok').click();
          const ferme = getComputedStyle(document.getElementById('aproposov')).display === 'none';
          return { ouvert, ferme, complet: texte.includes('Merci aux créateurs de Refraction.'),
            court: document.querySelector('.site-footer').textContent.includes('librement adapté de Refraction') };
        }""")
        section("T9 mention Refraction : pied de page + panneau « D'où vient Solèy ? »",
                apropos["ouvert"] and apropos["ferme"] and apropos["complet"] and apropos["court"], "")
        ctx3.close()

        # ============ passe 4 : sauvegarde amorcée + mode classe ============
        GRAINE = ("try{localStorage.setItem('soley-save-v5',JSON.stringify({"
                  "done:{'lagon:Premier rayon':true,'lagon:Zigzag dans le corail':true,"
                  "'lagon:Moitié-moitié':true,'lagon:La part perdue':true,'lagon:Partage en tiers':true,"
                  "'lagon:Les quatre quarts':true,'lagon:Les six sixièmes':true,"
                  "'lagon:La moitié du quart':true,'lagon:La moitié de la moitié':true},"
                  "fruits:{'lagon:Zigzag dans le corail':1},"
                  "pieces:{'lagon:Zigzag dans le corail':2}}));}catch(e){}")
        ctx4 = navig.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR")
        ctx4.add_init_script(INIT_CONSENTEMENT)
        ctx4.add_init_script(GRAINE)
        pg4 = ctx4.new_page()
        pg4.on("pageerror", lambda e: erreurs_js.append(str(e)))
        pg4.on("console", lambda m: erreurs_console.append(m.text) if m.type == "error" else None)
        pg4.set_default_timeout(15000)
        pg4.goto(url, wait_until="load")
        pg4.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        # T8 + T13 — LE CHEMIN DE L'ÉCOLE (08/2026, réordonné au lot pitons-2) : le
        # lagon fini ouvre le champ de canne ET les pitons, l'école suivante, sans
        # qu'un niveau de la canne soit joué. Mais la forêt, elle, attend les pitons :
        # les pitons sont déjà une école, elle n'a qu'une porte et rien à contourner.
        etat = pg4.evaluate("""() => {
          const ouvert = w => !document.querySelector(`.wrow[data-w='${w}']`).classList.contains('locked');
          const cond = w => (document.querySelector(`.wrow[data-w='${w}'] .wcond`) || {}).textContent || '';
          return { canne: ouvert('canne'), pitons: ouvert('pitons'), foret: ouvert('foret'),
                   condForet: cond('foret').replace(/\\s+/g, ' ').trim() };
        }""")
        section("T8 après 8 réussites au lagon (dont les 5 découvertes) : canne ouverte",
                etat["canne"], "")
        section("T13 chemin de l'école : le lagon fini ouvre AUSSI les pitons, sans "
                "toucher à la canne",
                etat["pitons"] and not etat["foret"],
                f"pitons={etat['pitons']}, forêt={etat['foret']} — {etat['condForet']}")
        section("T8 monde 2 ouvert : les niveaux des élèves aussi",
                pg4.evaluate("() => !document.querySelector('#plonger.locked') && !document.getElementById('hometotsub').hidden"), "")
        pg4.click(".wrow[data-w='lagon']")
        cartes = pg4.evaluate("""() => ({
          ici: [...document.querySelectorAll('.lvcard.ici')].map(b => +b.dataset.i),
          attendu: idxMonde('lagon').find(i => !LV[i].defi && !save.done[lvId(i)]),
          main: document.querySelectorAll('.lvmain').length,
          zigzagPleins: document.querySelectorAll(".lvcard[data-i='1'] .sunico.plein").length,
          zigzagVides: document.querySelectorAll(".lvcard[data-i='1'] .sunico.vide").length,
          premierPleins: document.querySelectorAll(".lvcard[data-i='0'] .sunico.plein").length,
          premierVides: document.querySelectorAll(".lvcard[data-i='0'] .sunico.vide").length,
        })""")
        section("T8 un seul niveau allumé : le premier pas encore réussi, sans la main du tout début",
                cartes["ici"] == [cartes["attendu"]] and cartes["main"] == 0, str(cartes["ici"]))
        section("T8 soleils sur les cartes : 3 pleins (fruits + maîtrise) et 2 pleins + 1 vide",
                cartes["zigzagPleins"] == 3 and cartes["zigzagVides"] == 0
                and cartes["premierPleins"] == 2 and cartes["premierVides"] == 1,
                f"zigzag={cartes['zigzagPleins']}p/{cartes['zigzagVides']}v, "
                f"premier={cartes['premierPleins']}p/{cartes['premierVides']}v")
        legende = pg4.evaluate("""() => ({
          texte: document.getElementById('stlegende').textContent,
          soleils: document.querySelectorAll('#stlegende .sunico.plein').length,
          compteur: document.getElementById('hometot').textContent,
        })""")
        section("T8 légende : les livres des cours seulement + compteur « petits soleils »",
                "cours à découvrir" in legende["texte"] and "pièces" not in legende["texte"]
                and legende["soleils"] == 0
                and "petits soleils" in legende["compteur"],
                legende["texte"].strip())

        # T9.7 — cette graine est une VIEILLE sauvegarde (sans champ cours) : chargée
        # sans erreur, sans migration silencieuse, et le jeu tourne.
        vieux = pg4.evaluate("""() => {
          const brut = JSON.parse(localStorage.getItem('soley-save-v5'));
          return { sansCours: !('cours' in brut), niveaux: window.SOLEY.LV.length };
        }""")
        section("T9 vieille sauvegarde (sans champ cours) chargée sans erreur ni migration",
                vieux["sansCours"] and vieux["niveaux"] == 105, "")
        ctx4.close()

        # T8e — mode classe : tout est ouvert, badge visible
        sep = "&" if "?" in url else "?"
        ctx5, page = nouvelle_page(390, 844)
        page.goto(url + sep + "classe", wait_until="load")
        page.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        classe = page.evaluate("""() => ({
          verrouilles: document.querySelectorAll('.wrow.locked').length,
          badge: !!document.querySelector('.classebadge'),
          mafate: !!document.querySelector(".wrow[data-w='mafate']"),
        })""")
        section("T8 mode classe (?classe) : tous les mondes ouverts + badge",
                classe["verrouilles"] == 0 and classe["badge"] and classe["mafate"], "")
        ctx5.close()

        # ============ passe 5 : chantier « Comprendre » — T9 (spec §9) ============
        ctx6, page = nouvelle_page(1280, 800)
        page.goto(url, wait_until="load")
        page.wait_for_function("() => window.SOLEY && window.SOLEY.LV")

        # T9.1 — « Les quatre quarts » gagne par sa sol, chaque maison reçoit exactement 1/4
        quarts = page.evaluate("""() => {
          const S = window.SOLEY;
          const i = S.LV.findIndex(l => l.name === 'Les quatre quarts');
          const L = S.LV[i];
          S.openLevel(i);
          L.sol.forEach(([ti, x, y]) => { S.state.placed[x + ',' + y] = { def: L.tools[ti], ti }; });
          const sim = S.simulate();
          S.state.placed = {};
          return { i, win: sim.win, cibles: sim.tHits.length,
            quarts: sim.tHits.every(h => h.length === 1 && h[0][0] === 1 && h[0][1] === 4) };
        }""")
        section("T9 « Les quatre quarts » : victoire par sa solution, 1/4 exact partout",
                quarts["win"] and quarts["cibles"] == 4 and quarts["quarts"], "")

        # T11 — le badge d'un fruit à valeur reste LISIBLE quand un rayon traverse sa
        # case. Les fruits se peignent avant les rayons (la lumière passe dessus : c'est
        # ainsi qu'on la voit les cueillir), mais la fraction, elle, doit rester devant.
        # Défaut réel du 15/08 : le douzième des « Deux chemins du sixième » est le
        # premier fruit à valeur du jeu posé sur un rayon, et le rayon mangeait son
        # dénominateur. On contrôle l'ORDRE DE PEINTURE dans le SVG, pas des pixels.
        badge = page.evaluate("""() => {
          const S = window.SOLEY;
          const i = S.LV.findIndex(l => l.name === 'Les deux chemins du sixième');
          S.openLevel(i);
          const enfants = [...document.getElementById('board').children];
          const rangs = (sel) => enfants.map((e, k) => e.matches(sel) ? k : -1).filter(k => k >= 0);
          const rayons = rangs('line.beam'), badges = rangs('g.fruitval');
          const surRayon = S.LV[i].fruits.filter(f => f[2]).length;
          return { rayons: rayons.length, badges: badges.length, aValeur: surRayon,
            devant: badges.length > 0 && rayons.length > 0
                 && Math.min(...badges) > Math.max(...rayons) };
        }""")
        section("T11 fraction d'un fruit à valeur peinte DEVANT les rayons (lisible sur "
                "un rayon)",
                badge["devant"] and badge["badges"] == badge["aValeur"],
                f"badges={badge['badges']}/{badge['aValeur']}, rayons={badge['rayons']}, "
                f"devant={badge['devant']}")

        # T9.2 + T9.10 + T9.12 — victoire d'une découverte : le point de cours s'affiche,
        # cascade C3 à QUATRE rayons terminaux, prédire à révélation, et (retouches du
        # 14/08) panneau posé D'UN COUP, sortie toujours atteignable, flèche de défilement
        page.evaluate(f"() => window.SOLEY.solve({quarts['i']})")
        try:
            page.wait_for_selector("#coursov.show", timeout=18000)
            cours_vu = True
        except Exception:
            cours_vu = False
        section("T9 victoire d'une découverte : le point de cours s'affiche après « Lévé ! »",
                cours_vu, "")
        etat9 = page.evaluate("""() => ({
          titre: document.getElementById('courstitre').textContent,
          terminaux: document.querySelectorAll('#coursbody [data-terminal]').length,
          rayons: document.querySelectorAll("#coursbody [data-rayon='terminal']").length,
          alignes: (() => {
            const rayons = [...document.querySelectorAll("#coursbody [data-rayon='terminal'] line")]
              .map(l => +l.getAttribute('x2'));
            const cases = [...document.querySelectorAll('#coursbody rect[data-terminal]')]
              .map(r => [+r.getAttribute('x'), +r.getAttribute('x') + +r.getAttribute('width')]);
            return rayons.length === cases.length
              && rayons.every((x, i) => x >= cases[i][0] && x <= cases[i][1]);
          })(),
          sansPont: !document.querySelector('#coursbody .cpontphrase'),
          sansPointilles: !document.querySelector("#coursbody line[stroke-dasharray='2 4']"),
          reponseAvant: document.getElementById('coursbody').innerHTML.includes('la moitié du quart'),
          carte: document.getElementById('coursbody').innerHTML.includes('Carte de savoir'),
          winCache: !document.getElementById('winov').classList.contains('show'),
        })""")
        section("T9 panneau C3 : QUATRE cases + QUATRE rayons ALIGNÉS (zoom v9), sans phrase-pont (v9.1)",
                etat9["titre"] == "Le quart" and etat9["terminaux"] == 4 and etat9["rayons"] == 4
                and etat9["alignes"] and etat9["sansPont"] and etat9["sansPointilles"]
                and etat9["carte"] and etat9["winCache"],
                f"cases={etat9['terminaux']}, rayons={etat9['rayons']}, alignés={etat9['alignes']}")
        section("T9 prédire (R3) : la réponse est absente du panneau avant le toucher",
                not etat9["reponseAvant"], "")
        page.click("#cpredirebtn")
        reponse = page.evaluate("() => document.getElementById('coursbody').innerHTML.includes('la moitié du quart')")
        section("T9 prédire (R3) : la réponse se révèle au toucher de « À ton avis… »",
                bool(reponse), "")
        # T10 (14/08) — le cours ne se déroule plus au chronomètre : tout le contenu est
        # posé dès l'ouverture, la barre de boutons est atteignable sans chercher, et la
        # flèche n'existe que s'il reste vraiment quelque chose sous le bord.
        page.evaluate("() => { document.getElementById('courscard').scrollTop = 0; }")
        page.wait_for_timeout(250)
        panneau = page.evaluate("""() => {
          const c = document.getElementById('courscard'), ok = document.getElementById('coursok');
          const f = document.getElementById('coursfleche');
          const retards = [...document.querySelectorAll('#coursbody .cligne, #coursbody .cfade')]
            .map(e => e.style.getPropertyValue('--win-delay'))
            .filter(v => v && parseFloat(v) > 0);
          const r = ok.getBoundingClientRect();
          const dansEcran = r.top >= 0 && r.bottom <= innerHeight;
          const deborde = c.scrollHeight > c.clientHeight + 8;
          const flecheVisible = !!f && getComputedStyle(f).visibility === 'visible';
          c.scrollTop = c.scrollHeight;
          return { retards: retards.length, dansEcran, deborde, flecheVisible,
            sansRevoir: !document.getElementById('coursrevoir') };
        }""")
        page.wait_for_timeout(350)
        enBas = page.evaluate("""() => {
          const f = document.getElementById('coursfleche');
          const r = document.getElementById('coursok').getBoundingClientRect();
          return { fleche: !!f && getComputedStyle(f).visibility === 'visible',
            bouton: r.top >= 0 && r.bottom <= innerHeight };
        }""")
        section("T10 panneau posé d'un coup : aucun retard d'affichage, plus de bouton « Revoir »",
                panneau["retards"] == 0 and panneau["sansRevoir"],
                f"retards={panneau['retards']}, sansRevoir={panneau['sansRevoir']}")
        section("T10 sortie du cours EN BAS du cours : hors écran tant qu'on n'a pas "
                "descendu, atteignable une fois en bas",
                (not panneau["dansEcran"]) == panneau["deborde"] and enBas["bouton"],
                f"déborde={panneau['deborde']}, bouton visible à l'ouverture={panneau['dansEcran']}, "
                f"visible en bas={enBas['bouton']}")
        section("T10 flèche de défilement : présente tant que ça déborde, effacée en bas",
                (panneau["flecheVisible"] == panneau["deborde"]) and not enBas["fleche"],
                f"déborde={panneau['deborde']}, flèche={panneau['flecheVisible']}, en bas={enBas['fleche']}")

        # T9.3 — « J'ai compris ! » mène à la fenêtre des petits soleils
        page.click("#coursok")
        apres_ok = page.evaluate("""() => ({
          cours: document.getElementById('coursov').classList.contains('show'),
          win: document.getElementById('winov').classList.contains('show'),
        })""")
        section("T9 « J'ai compris ! » mène à la fenêtre de victoire normale",
                apres_ok["win"] and not apres_ok["cours"], "")

        # T9.4 — pas de réaffichage automatique au rejeu + bouton « Revoir le cours »
        page.evaluate(f"() => window.SOLEY.solve({quarts['i']})")
        page.wait_for_selector("#winov.show", timeout=18000)
        pas_de_cours = page.evaluate("() => !document.getElementById('coursov').classList.contains('show')")
        section("T9 rejeu d'une découverte réussie : le cours ne se réaffiche pas tout seul",
                pas_de_cours, "")
        page.click("#backlv")
        bouton = page.evaluate("""() => {
          const bt = document.querySelector(".lvcours[data-cours='quart']");
          if (!bt) return { present: false };
          bt.click();
          return { present: true, ouvert: document.getElementById('coursov').classList.contains('show'),
            titre: document.getElementById('courstitre').textContent };
        }""")
        section("T9 carte d'une découverte réussie : « Revoir le cours » fonctionne",
                bool(bouton.get("present")) and bool(bouton.get("ouvert"))
                and bouton.get("titre") == "Le quart", "")
        page.keyboard.press("Escape")

        # T9.2 (contrôle négatif) — un niveau ordinaire n'affiche PAS de point de cours
        page.evaluate("() => window.SOLEY.solve(0)")
        page.wait_for_selector("#winov.show", timeout=18000)
        ordinaire = page.evaluate("() => !document.getElementById('coursov').classList.contains('show')")
        section("T9 niveau ordinaire : victoire sans point de cours", ordinaire, "")

        # T9.5 — condition de déblocage : le seuil 7 ET les découvertes, lisible sur la carte
        page.click("#backlv")
        page.click("#backhome")
        cond9 = page.evaluate("() => document.querySelector(\".wrow[data-w='canne'] .wcond\")?.textContent || ''")
        section("T9 condition de déblocage : seuil 7 + « dont ses 5 découvertes »",
                "Réussis 7 niveaux" in cond9 and "dont ses 5 découvertes (1/5)" in cond9,
                cond9.strip())
        ctx6.close()

        # T9.5 bis — le livre (24/12/2026) : tout niveau à cours le montre, dans tous les
        # mondes ; vide avant, et le toucher ouvre alors le niveau
        ctxl, page = nouvelle_page(390, 844)
        page.goto(url, wait_until="load")
        page.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        livres = page.evaluate("""() => {
          LV.forEach((l, i) => { save.done[lvId(i)] = false; });
          const faux = [];
          WORLDS.forEach((w, k) => {
            WORLDS.slice(0, k).forEach(x => idxMonde(x.id).forEach(i => { save.done[lvId(i)] = true; }));
            openWorld(w.id);
            idxMonde(w.id).forEach(i => {
              const l = LV[i];
              const attendu = !!(l.dec || l.cours || l.intro || l.coursFruits || l.coursSiAbsent);
              const c = document.querySelector(`.lvcard[data-i="${i}"]`).parentElement;
              if (!!c.querySelector('.lvlivre .coursico.vide') !== attendu || c.querySelector('.lvcours')) faux.push(l.name);
            });
          });
          idxMonde('canne').forEach(i => { save.done[lvId(i)] = false; });
          openWorld('canne');
          const c = document.querySelector('.lvlivre'), r = c.getBoundingClientRect();
          return { faux, x: r.x + r.width / 2, y: r.y + r.height / 2 };
        }""")
        section("T9 livre vide sur chaque niveau à cours, dans tous les mondes", not livres["faux"], str(livres["faux"]))
        page.mouse.click(livres["x"], livres["y"])
        section("T9 livre vide : le toucher ouvre le niveau",
                page.evaluate("() => document.getElementById('play').classList.contains('active')"), "")
        ctxl.close()

        # T9.6 — mode classe : badges découverte + cours ouverts sans aucune réussite
        ctx7, page = nouvelle_page(390, 844)
        page.goto(url + sep + "classe", wait_until="load")
        page.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        page.click(".wrow[data-w='lagon']")
        classe9 = page.evaluate("""() => {
          const bts = [...document.querySelectorAll('.lvcours')].map(b => b.dataset.cours);
          const badges = document.querySelectorAll('.lvcours .coursico.plein').length;
          const hCartes = new Set([...document.querySelectorAll('#lvgrid .lvcard')]
            .map(c => Math.round(c.getBoundingClientRect().height))).size;
          const hCellules = new Set([...document.querySelectorAll('#lvgrid .lvcell')]
            .map(c => Math.round(c.getBoundingClientRect().height))).size;
          const pieds = document.querySelectorAll('#lvgrid .lvpied').length;
          const bt = document.querySelector(".lvcours[data-cours='demi']");
          if (bt) bt.click();
          return { bts, badges, hCartes, hCellules, pieds,
            ouvert: document.getElementById('coursov').classList.contains('show'),
            titre: document.getElementById('courstitre').textContent };
        }""")
        section("T9 mode classe : badges découverte + « Revoir le cours » sans réussite",
                classe9["bts"] == ["demi", "tiers", "quart", "sixieme", "recouper"]
                and classe9["badges"] == 5
                and classe9["ouvert"] and classe9["titre"] == "Le demi", "")
        section("T9 cartes uniformes : toutes les cases du lagon ont la même taille, avec ou sans livre",
                classe9["hCartes"] == 1 and classe9["hCellules"] == 1 and classe9["pieds"] == 5,
                f"hauteurs cartes={classe9['hCartes']}, cellules={classe9['hCellules']}, pieds={classe9['pieds']}")
        ctx7.close()

        # T12 — on gagne MIEUX sans quitter le niveau : le progrès est enregistré.
        # Défaut trouvé par Gwenael en jouant (15/08) : gagné sans le fruit, resté sur le
        # niveau, posé les pièces qui le cueillent — et le fruit n'était PAS recompté,
        # parce que la victoire ne se réarmait qu'en RETIRANT une pièce, jamais en en
        # ajoutant. Sa règle : un progrès relance la victoire depuis le début.
        # « Le tiers de la moitié » se prête au test : son `solMin` (4 pièces, sans le
        # letchi) est le préfixe exact de son `sol` (6 pièces, avec le letchi).
        # Contrôle vérifié DANS LES DEUX SENS : rouge sur l'ancien rendu, vert après.
        ctx12, page12 = nouvelle_page(390, 844)
        page12.goto(url, wait_until="load")
        page12.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        LU12 = ("() => { const s = JSON.parse(localStorage.getItem('soley-save-v5') || '{}');"
                " return (s.fruits || {})['lagon:Le tiers de la moitié'] ?? null; }")
        POSER12 = """depuis => {
          const S = window.SOLEY, i = S.LV.findIndex(l => l.name === 'Le tiers de la moitié');
          const L = S.LV[i];
          if (depuis === 0) S.openLevel(i);
          else document.getElementById('winov').classList.remove('show');
          const plan = depuis === 0 ? L.solMin : L.sol.slice(L.solMin.length);
          plan.forEach(([t, x, y]) => { S.state.placed[x + ',' + y] = { def: L.tools[t], ti: t }; });
          redraw();
        }"""
        page12.evaluate(POSER12, 0)
        page12.wait_for_timeout(9000)
        sans_fruit = page12.evaluate(LU12)
        page12.evaluate(POSER12, 1)
        page12.wait_for_timeout(9000)
        avec_fruit = page12.evaluate(LU12)
        section("T12 gagner MIEUX sans quitter le niveau : le fruit cueilli après coup "
                "est recompté",
                sans_fruit == 0 and avec_fruit == 1,
                f"sans le letchi={sans_fruit}, après l'avoir cueilli={avec_fruit}")
        ctx12.close()

        # T14 — LE GLISSER-DÉPOSER (lot G). Observation d'élèves : les petits cousins de
        # Gwenael, sur téléphone, ont tous voulu TIRER la pièce sur le plateau alors que
        # le jeu attendait deux clics. Les deux gestes doivent coexister, et c'est ça
        # qu'on vérifie ici — le neuf ET l'ancien, plus le refus d'une case occupée.
        ctx14, pg14 = nouvelle_page(390, 844)
        pg14.goto(url, wait_until="load")
        pg14.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        i14 = pg14.evaluate("() => window.SOLEY.LV.findIndex(l => l.name === 'Premier rayon')")
        GEO14 = """(cible) => { const S = window.SOLEY;
          const L = S.LV.find(l => l.name === 'Premier rayon');
          const r = document.getElementById('board').getBoundingClientRect(), CS = 100;
          const W = L.cols * CS, H = L.rows * CS, sc = Math.min(r.width / W, r.height / H);
          const ox = r.left + (r.width - W * sc) / 2, oy = r.top + (r.height - H * sc) / 2;
          const t = sc * CS;
          const [cx, cy] = cible === 'roche' ? L.rocks[0] : [4, 2];
          return { x: ox + cx * t + t / 2, y: oy + cy * t + t / 2 }; }"""

        def glisser(cible):
            pg14.evaluate(f"() => window.SOLEY.openLevel({i14})")
            pg14.wait_for_timeout(250)
            b = pg14.locator(".chip").first.bounding_box()
            dep = (b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
            arr = pg14.evaluate(GEO14, cible)
            pg14.mouse.move(*dep)
            pg14.mouse.down()
            for k in range(1, 9):
                pg14.mouse.move(dep[0] + (arr["x"] - dep[0]) * k / 8,
                                dep[1] + (arr["y"] - dep[1]) * k / 8)
            pg14.mouse.up()
            pg14.wait_for_timeout(300)
            return pg14.evaluate("() => Object.keys(window.SOLEY.state.placed)")

        pose_glissee = glisser("libre")
        gagne_glisse = pg14.evaluate("() => window.SOLEY.simulate().win")
        section("T14 glisser-déposer : la pièce tirée sur une case libre s'y pose et gagne",
                pose_glissee == ["4,2"] and gagne_glisse,
                f"posées={pose_glissee}, gagné={gagne_glisse}")
        section("T14 glisser-déposer : lâchée sur une case occupée, la pièce n'est PAS posée",
                glisser("roche") == [], "")
        # et l'ANCIEN geste, inchangé : un clic sélectionne, un clic pose
        pg14.evaluate(f"() => window.SOLEY.openLevel({i14})")
        pg14.wait_for_timeout(250)
        pg14.locator(".chip").first.click()
        sel14 = pg14.evaluate("() => window.SOLEY.state.sel")
        arr14 = pg14.evaluate(GEO14, "libre")
        pg14.mouse.click(arr14["x"], arr14["y"])
        pg14.wait_for_timeout(300)
        section("T14 le clic-clic d'origine marche exactement comme avant",
                sel14 == 0 and pg14.evaluate("() => Object.keys(window.SOLEY.state.placed)") == ["4,2"]
                and pg14.evaluate("() => window.SOLEY.simulate().win"), "")
        section("T14 rien ne traîne après le geste : pas de fantôme, pas de case allumée",
                pg14.evaluate("() => document.querySelectorAll('.fantome').length") == 0
                and pg14.evaluate("() => document.getElementById('cible').style.display") != "block", "")
        ctx14.close()

        # T15 — DÉPLACER UNE PIÈCE DÉJÀ POSÉE (17/08). Question de Gwenael : sur le
        # plateau, le clic veut déjà dire « enlève-la » — comment dire « déplace-la »
        # sans lui prendre sa place ? Réponse : la MÊME règle que le lot G, le
        # MOUVEMENT tranche. On contrôle donc les DEUX branches, et surtout l'ANCIENNE :
        # un contrôle qui ne verrait que le geste neuf ne prouverait rien sur le retrait.
        #
        # Niveau « Le tour du lagon » (6 pièces) et non un niveau à une pièce : y poser
        # la première déclencherait la célébration, et `boardClick` refuse alors TOUT
        # clic (`if(celebrating)return;`) — piège d'origine du jeu, pas du lot.
        ctx15, pg15 = nouvelle_page(390, 844)
        pg15.goto(url, wait_until="load")
        pg15.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        i15 = pg15.evaluate(
            "() => window.SOLEY.LV.findIndex(l => l.name === 'Le tour du lagon')")
        A15, B15, ROC15 = [0, 0], [1, 0], [4, 3]
        GEO15 = """([cx, cy]) => { const S = window.SOLEY;
          const L = S.LV.find(l => l.name === 'Le tour du lagon');
          const r = document.getElementById('board').getBoundingClientRect(), CS = 100;
          const W = L.cols*CS, H = L.rows*CS, sc = Math.min(r.width/W, r.height/H);
          const ox = r.left + (r.width - W*sc)/2, oy = r.top + (r.height - H*sc)/2, t = sc*CS;
          return { x: ox + cx*t + t/2, y: oy + cy*t + t/2 }; }"""

        def neuf15():
            pg15.evaluate(f"() => window.SOLEY.openLevel({i15})")
            pg15.wait_for_timeout(250)

        def posees15():
            return pg15.evaluate("() => Object.keys(window.SOLEY.state.placed)")

        def poser15(case):
            # une pièce déjà posée porte `used` : on prend la première encore libre
            pg15.locator("#toolbox .chip:not(.used)").first.click()
            pt = pg15.evaluate(GEO15, case)
            pg15.mouse.click(pt["x"], pt["y"])
            pg15.wait_for_timeout(200)

        def tirer15(de, vers):
            a = pg15.evaluate(GEO15, de)
            z = pg15.evaluate(GEO15, vers) if isinstance(vers, list) else vers
            pg15.mouse.move(a["x"], a["y"])
            pg15.mouse.down()
            for k in range(1, 9):
                pg15.mouse.move(a["x"] + (z["x"] - a["x"]) * k / 8,
                                a["y"] + (z["y"] - a["y"]) * k / 8)
            pg15.mouse.up()
            pg15.wait_for_timeout(250)

        kA15, kB15 = "0,0", "1,0"
        # l'ANCIEN geste, celui qu'il craignait de perdre : un clic net enlève
        neuf15(); poser15(A15)
        pose_avant15 = posees15()
        pt15 = pg15.evaluate(GEO15, A15)
        pg15.mouse.click(pt15["x"], pt15["y"])
        pg15.wait_for_timeout(200)
        section("T15 clic net sur une pièce posée : elle s'ENLÈVE, comme avant",
                pose_avant15 == [kA15] and posees15() == [],
                f"posée={pose_avant15}, après le clic={posees15()}")
        # un tremblement sous le seuil reste un clic
        neuf15(); poser15(A15)
        a15 = pg15.evaluate(GEO15, A15)
        pg15.mouse.move(a15["x"], a15["y"]); pg15.mouse.down()
        pg15.mouse.move(a15["x"] + 4, a15["y"] + 3)      # 5 px, sous le seuil de 10
        pg15.mouse.up(); pg15.wait_for_timeout(200)
        section("T15 un doigt qui tremble de 5 px reste un CLIC : elle s'enlève",
                posees15() == [], f"{posees15()}")
        # le geste NEUF : tirée, elle change de case
        neuf15(); poser15(A15); tirer15(A15, B15)
        bougee15 = posees15()
        section("T15 tirée, la pièce QUITTE sa case et se pose sur la nouvelle",
                bougee15 == [kB15] and pg15.evaluate(
                    "() => window.SOLEY.state.placed['1,0'].ti") == 0,
                f"{bougee15}")
        # les refus : une pièce venue du plateau ne se perd JAMAIS
        neuf15(); poser15(A15); tirer15(A15, ROC15)
        section("T15 lâchée sur une roche : refusée, et REMISE d'où elle vient",
                posees15() == [kA15], f"{posees15()}")
        # la secousse du refus ne se rejoue pas à l'ouverture des niveaux suivants
        # (Gwenael, 24/12/2026 : « quand on lance, le plateau bouge »)
        secousse15 = pg15.evaluate("""async () => {
          const bb = document.getElementById('boardbox'), S = window.SOLEY;
          const rouvrir = async () => {
            openWorld('lagon'); await new Promise(r => setTimeout(r, 50));
            S.openLevel(1); return bb.getAnimations().length; };
          refuser(); const refus = bb.getAnimations().length;
          const coupee = await rouvrir();                    // quitté en pleine secousse
          refuser(); await new Promise(r => setTimeout(r, 500));
          return { refus, coupee, finie: await rouvrir() }; }""")
        section("T15 le plateau tremble au refus, puis plus jamais à l'ouverture d'un niveau",
                secousse15 == {"refus": 1, "coupee": 0, "finie": 0}, str(secousse15))
        neuf15(); poser15(A15); tirer15(A15, {"x": 8, "y": 8})
        section("T15 lâchée hors du plateau : elle rentre chez elle, rien n'est perdu",
                posees15() == [kA15], f"{posees15()}")
        # ramenée dans la boîte : elle est enlevée, et se repose (Gwenael, 25/12/2026)
        neuf15(); poser15(A15)
        boite15 = pg15.evaluate("() => { const r = document.getElementById('toolbox').getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; }")
        tirer15(A15, boite15)
        ramenee15 = [posees15(), pg15.locator("#toolbox .chip.used").count(),
                     pg15.locator("#toolbox.recoit, .fantome").count()]
        poser15(B15)
        section("T15 ramenée dans la boîte : elle est ENLEVÉE, et peut se reposer",
                ramenee15 == [[], 0, 0] and posees15() == [kB15], f"{ramenee15} puis {posees15()}")
        neuf15(); poser15(A15); poser15(B15); tirer15(A15, B15)
        section("T15 lâchée sur une AUTRE pièce : refusée, les deux restent en place",
                sorted(posees15()) == [kA15, kB15], f"{posees15()}")
        ctx15.close()

        # T15 bis — DEUX DOIGTS (bug trouvé par un élève sur Android, 26/12/2026) : une
        # deuxième pièce prise pendant qu'on en tenait une laissait l'image de la première
        # à l'écran pour toujours, de niveau en niveau ; et une pièce tenue suivait le doigt
        # sur la liste des niveaux. De vrais touchers (CDP) : la souris n'a qu'un pointeur.
        ctx15d = navig.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR",
                                   has_touch=True, is_mobile=True)
        ctx15d.add_init_script(INIT_CONSENTEMENT)
        pg15d = ctx15d.new_page()
        pg15d.on("pageerror", lambda e: erreurs_js.append(str(e)))
        pg15d.goto(url, wait_until="load")
        pg15d.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        cdp15 = ctx15d.new_cdp_session(pg15d)

        def doigts(genre, *points):
            cdp15.send("Input.dispatchTouchEvent", {"type": genre, "touchPoints": [
                {"id": n, "x": x, "y": y} for n, x, y in points]})
            pg15d.wait_for_timeout(40)

        def etat15d():
            return pg15d.evaluate("() => [document.querySelectorAll('.fantome').length, !!tirage]")

        CHIP15 = """n => { const r = document.querySelectorAll('#toolbox .chip')[n].getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2]; }"""
        deux, quittes = [], []
        for tour in range(3):
            pg15d.evaluate(f"() => window.SOLEY.openLevel({i15})")
            pg15d.wait_for_timeout(150)
            un, autre = pg15d.evaluate(CHIP15, 0), pg15d.evaluate(CHIP15, 1)
            doigts("touchStart", (1, *un))
            doigts("touchMove", (1, 150, 300))
            doigts("touchStart", (1, 150, 300), (2, *autre))
            doigts("touchMove", (1, 150, 300), (2, 250, 400))
            deux.append(etat15d())
            pg15d.evaluate("() => document.getElementById('backlv').click()")
            doigts("touchMove", (1, 160, 330), (2, 250, 430))
            quittes.append(etat15d())
            doigts("touchEnd")
            quittes.append(etat15d())
        section("T15 deux doigts : une seule pièce à la fois, et rien ne reste à l'écran quand on quitte le niveau",
                deux == [[1, True]] * 3 and quittes == [[0, False]] * 6, f"tenues={deux}, après={quittes}")
        ctx15d.close()

        # T9.9 + T9.11 — stabilité 320 px et 402 px : accueil, panneau du cours,
        # chaînes CALC corrigées (règle R1) rendues sans débordement
        for largeur, hauteur in ((320, 700), (402, 874)):
            ctxp, page = nouvelle_page(largeur, hauteur)
            page.goto(url, wait_until="load")
            page.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
            stab = page.evaluate("""() => {
              const d = document.documentElement;
              const accueil = d.scrollWidth <= d.clientWidth + 1;
              window.SOLEY.montrerCours('quart');
              const carte = document.getElementById('courscard').getBoundingClientRect();
              const coursOK = document.getElementById('coursov').classList.contains('show')
                && carte.width <= d.clientWidth && d.scrollWidth <= d.clientWidth + 1;
              window.SOLEY.fermerCours();
              const corrigees = [
                "1/2 + 1/2 = 2/2 = 1", "1/6 + 1/6 = 2/6 = 1/3", "1/3 × 3 = 3/3 = 1",
                "1/6 × 2 = 2/6 = 1/3", "1/2 + 1/4 = 2/4 + 1/4 = 3/4", "1/4 × 2 = 2/4 = 1/2",
                "1/4 + 1/4 = 2/4 = 1/2", "1 + 1/2 = 2/2 + 1/2 = 3/2",
                "1/3 + 1/6 = 2/6 + 1/6 = 3/6 = 1/2", "2/3 + 1/3 = 3/3 = 1"
              ];
              const rendues = corrigees.every(l => calcLineHTML(l).includes('class="heq"'));
              return { accueil, coursOK, rendues };
            }""")
            hint = page.evaluate("""() => {
              const S = window.SOLEY;
              S.openLevel(S.LV.findIndex(l => l.name === 'Trois petits soleils'));
              document.getElementById('hintbtn').click();
              const d = document.documentElement;
              const carte = document.getElementById('hintcard').getBoundingClientRect();
              const ok = document.getElementById('hintov').classList.contains('show')
                && d.scrollWidth <= d.clientWidth + 1 && carte.width <= d.clientWidth
                && document.querySelectorAll('#hintbody .heq').length >= 2;
              document.getElementById('hintclose').click();
              return ok;
            }""")
            section(f"T9 stabilité {largeur} px : accueil, panneau du cours, chaînes CALC corrigées",
                    stab["accueil"] and stab["coursOK"] and stab["rendues"] and bool(hint), "")
            ctxp.close()

        # T16 — LE COURS À LA CUEILLETTE (lot cueillette, 18/08). Sur « Recoller les
        # morceaux » la lentille n'est PAS forcée : le cours « Recoller deux moitiés »
        # ne s'affiche qu'après une victoire qui ramasse LES DEUX goyaviers (la sol de
        # référence le fait), une seule fois — puis « Revoir le cours » sur la carte.
        ctx16, pg16 = nouvelle_page(390, 844)
        pg16.goto(url, wait_until="load")
        pg16.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        i16 = pg16.evaluate("() => window.SOLEY.LV.findIndex(l => l.name === 'Recoller les morceaux')")
        pg16.evaluate(f"() => window.SOLEY.solve({i16})")
        try:
            pg16.wait_for_selector("#coursov.show", timeout=18000)
            titre16 = pg16.evaluate("() => document.getElementById('courstitre').textContent")
        except Exception:
            titre16 = "(panneau jamais affiché)"
        section("T16 cueillette complète : le cours « Recoller deux moitiés » s'affiche",
                titre16 == "Recoller deux moitiés", f"titre = {titre16}")
        vu16 = pg16.evaluate("""() => {
          const brut = JSON.parse(localStorage.getItem('soley-save-v5') || '{}');
          return !!(brut.cours && brut.cours.moities);
        }""")
        section("T16 le cours est mémorisé dans save.cours (une seule fois, Revoir sur la carte)",
                bool(vu16), "")
        ctx16.close()

        # T17 — DÉCORS PAR MONDE ET MOUVEMENT (lot décors, 17/12/2026). Budget de
        # l'audit visuel : au plus 25 éléments animés par plateau, uniquement
        # transform/opacity, cycles de 3 s ou plus ; tout est coupé par le réglage
        # du jeu (clé À PART `soley-reglages`, la sauvegarde reste identique à
        # l'octet) et par prefers-reduced-motion ; figé pendant un cours.
        ctx17, pg17 = nouvelle_page(390, 844)
        pg17.goto(url + "?classe", wait_until="load")
        pg17.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        budget = pg17.evaluate("""() => {
          const PERMIS = new Set(['transform','opacity','offset','easing','composite','computedOffset']);
          let max = 0, pire = '', fautes = [], mondes = new Set();
          for (let i = 0; i < SOLEY.LV.length; i++) {
            SOLEY.openLevel(i);
            const an = [...document.querySelectorAll('#board .anim')];
            if (an.length > max) { max = an.length; pire = SOLEY.LV[i].name; }
            if (!document.querySelector('#board > g.couche-decor')) fautes.push('pas de couche décor : ' + i);
            const fond = document.querySelector('#board > g.couche-decor > rect');
            if (fond) mondes.add(SOLEY.LV[i].w + '=' + fond.getAttribute('fill'));
            for (const el of an) for (const a of el.getAnimations()) {
              const t = a.effect.getTiming();
              if (t.duration < 3000) fautes.push(i + ' ' + a.animationName + ' ' + t.duration + ' ms');
              for (const kf of a.effect.getKeyframes()) for (const p of Object.keys(kf))
                if (!PERMIS.has(p)) fautes.push(i + ' ' + a.animationName + ' anime ' + p);
            }
          }
          const teintes = new Set([...mondes].map(m => m.split('=')[1]));
          return { max, pire, fautes: fautes.slice(0, 6), teintes: teintes.size, mondes: mondes.size };
        }""")
        section("T17 décors : au plus 25 éléments animés par plateau, transform/opacity seulement, cycles ≥ 3 s",
                budget["max"] <= 25 and not budget["fautes"],
                f"max {budget['max']} ({budget['pire']})" + (" ; " + " | ".join(budget["fautes"]) if budget["fautes"] else ""))
        section("T17 décors : un fond propre à chacun des dix mondes",
                budget["mondes"] == 10 and budget["teintes"] == 10,
                f"{budget['teintes']} teintes pour {budget['mondes']} mondes")
        coupe = pg17.evaluate("""() => {
          localStorage.setItem('soley-save-v5', JSON.stringify({done:{'lagon:Premier rayon':1},fruits:{},pieces:{}}));
          const avant = localStorage.getItem('soley-save-v5');
          SOLEY.openLevel(SOLEY.LV.findIndex(l => l.w === 'volcan'));
          const vivant = getComputedStyle(document.querySelector('#board .anim')).animationName !== 'none';
          document.getElementById('animbtn').click();
          const el = document.querySelector('#board .anim');
          const r = { vivant, coupe: getComputedStyle(el).animationName === 'none',
            reglage: localStorage.getItem('soley-reglages'),
            texte: document.getElementById('animbtn').textContent,
            save: localStorage.getItem('soley-save-v5') === avant };
          document.getElementById('animbtn').click();
          r.rallume = getComputedStyle(el).animationName !== 'none';
          SOLEY.montrerCours('demi');
          r.figeCours = getComputedStyle(el).animationPlayState === 'paused';
          SOLEY.fermerCours();
          r.repart = getComputedStyle(el).animationPlayState === 'running';
          return r;
        }""")
        section("T17 réglage « Animations : non » : tout s'arrête, clé soley-reglages, sauvegarde intacte à l'octet",
                coupe["vivant"] and coupe["coupe"] and coupe["rallume"] and coupe["save"]
                and coupe["reglage"] is not None and '"animations":false' in coupe["reglage"]
                and coupe["texte"].endswith("non"), str(coupe))
        section("T17 le décor est figé pendant un cours, et repart après",
                coupe["figeCours"] and coupe["repart"], "")
        ctx17.close()
        ctxr = navig.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR",
                                 reduced_motion="reduce")
        ctxr.add_init_script(INIT_CONSENTEMENT)
        pgr = ctxr.new_page()
        pgr.on("pageerror", lambda e: erreurs_js.append(str(e)))
        pgr.goto(url + "?classe", wait_until="load")
        pgr.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        reduit = pgr.evaluate("""() => {
          SOLEY.openLevel(SOLEY.LV.findIndex(l => l.w === 'lagon' && l.fruits.length));
          const an = [...document.querySelectorAll('#board .anim')];
          return an.length > 0 && an.every(el => getComputedStyle(el).animationName === 'none');
        }""")
        section("T17 prefers-reduced-motion : aucune animation d'ambiance", bool(reduit), "")
        ctxr.close()
        # T18 — LA PETITE MAIN DU NIVEAU 1 (main-guide.js, 18/12/2026) : elle glisse le
        # miroir de la boîte jusqu'à la case de la solution, se tait quand on touche,
        # revient tant que rien n'est posé, part à la première pièce, jamais ailleurs.
        ctx18 = navig.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR")
        ctx18.add_init_script(INIT_CONSENTEMENT)
        pg18 = ctx18.new_page()
        pg18.on("pageerror", lambda e: erreurs_js.append(str(e)))
        pg18.goto(url, wait_until="load")
        pg18.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        etat = """() => { const e = document.querySelector('.mainguide');
          return e ? getComputedStyle(e).display : 'absente'; }"""
        pg18.evaluate("() => SOLEY.openLevel(0)")
        pg18.wait_for_timeout(1300)
        m = {"ouvert": pg18.evaluate(etat)}
        m["arrivee"] = pg18.evaluate("""() => {
          const g = document.querySelector('#board').getBoundingClientRect(), L = SOLEY.LV[0];
          const [ti, x, y] = L.sol[0], t = Math.min(g.width / L.cols, g.height / L.rows);
          const ox = g.left + (g.width - L.cols * t) / 2, oy = g.top + (g.height - L.rows * t) / 2;
          const c = document.querySelector('.mg-case').getBoundingClientRect();
          return Math.abs(c.left - (ox + x * t)) < 2 && Math.abs(c.top - (oy + y * t)) < 2; }""")
        pg18.mouse.click(5, 830)
        pg18.wait_for_timeout(150)
        m["touche"] = pg18.evaluate(etat)
        pg18.wait_for_timeout(1900)
        m["reprise"] = pg18.evaluate(etat)
        # posée au mauvais endroit : elle se tait, puis montre comment l'enlever (25/12/2026)
        pg18.evaluate("() => { mainG.dernier = performance.now(); SOLEY.state.placed['1,1'] = {def: SOLEY.LV[0].tools[0], ti: 0}; redraw(); clearTimeout(mainG.t); tourMainGuide(); }")
        m["posee"] = pg18.evaluate(etat)
        pg18.wait_for_timeout(4700)
        m["enlever"] = pg18.evaluate("""() => {
          const c = document.querySelector('.mg-case').getBoundingClientRect(), b = document.getElementById('toolbox').getBoundingClientRect();
          return getComputedStyle(document.querySelector('.mainguide')).display === 'block' && c.top + c.height / 2 > b.top && c.top + c.height / 2 < b.bottom; }""")
        # au niveau 2 : rien à l'arrivée, rien sur une pièce bien placée
        pg18.evaluate("() => SOLEY.openLevel(1)")
        pg18.wait_for_timeout(900)
        m["niveau2"] = pg18.evaluate(etat)
        pg18.evaluate("() => { const [ti, x, y] = SOLEY.LV[1].sol[0]; SOLEY.state.placed[x + ',' + y] = {def: SOLEY.LV[1].tools[ti], ti}; mainG.dernier = -1e6; redraw(); }")
        pg18.wait_for_timeout(900)
        m["bonne"] = pg18.evaluate(etat)
        # il a enlevé une pièce : plus jamais
        pg18.evaluate("() => { pieceEnlevee = true; SOLEY.state.placed = {}; redraw(); }")
        pg18.wait_for_timeout(900)
        m["connu"] = pg18.evaluate(etat)
        m["placees"] = pg18.evaluate("() => Object.keys(SOLEY.state.placed).length")
        section("T18 petite main du niveau 1 : visible, case de la solution, se tait au toucher, revient ; montre comment enlever une pièce mal posée, jamais une bonne, et plus jamais ensuite",
                m == {"ouvert": "block", "arrivee": True, "touche": "none", "reprise": "block",
                      "posee": "none", "enlever": True, "niveau2": "none", "bonne": "none", "connu": "absente", "placees": 0}, str(m))
        ctx18.close()
        # T19 — LE RATTRAPAGE DES COURS MANQUÉS (socle pédagogique, 18/12/2026 ; scénarios
        # élargis après le contre-avis Codex) : à l'arrivée, les cours jamais vus, l'un
        # après l'autre ; chacun noté vu SEULEMENT quand son panneau s'affiche ; rien
        # pour qui les a vus ; Échap maintenu ne fait pas défiler la file ; « Revoir »
        # sur la carte rejoue TOUS les cours rattrapés déjà vus, même sans réussite.
        ctx19 = navig.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR")
        ctx19.add_init_script(INIT_CONSENTEMENT)
        pg19 = ctx19.new_page()
        pg19.on("pageerror", lambda e: erreurs_js.append(str(e)))
        def neuf19():
            pg19.goto(url, wait_until="load")
            pg19.evaluate("() => localStorage.clear()")
            pg19.reload(wait_until="load")
            pg19.wait_for_function("() => window.SOLEY && window.SOLEY.LV")
        AIDES19 = """() => {
          window.ouvert19 = () => document.getElementById('coursov').classList.contains('show')
            ? document.getElementById('courstitre').textContent : null;
          window.niveau19 = n => SOLEY.openLevel(SOLEY.LV.findIndex(l => l.name === n)); }"""
        neuf19(); pg19.evaluate(AIDES19)
        titres = pg19.evaluate("() => ({n: COURS.neuvieme.titre, d: COURS.douzieme.titre})")
        r19 = pg19.evaluate("""() => { const r = {};
          niveau19('Égal ou pas ?'); r.premier = ouvert19();
          r.douzeAvant = !!save.cours.douzieme;
          SOLEY.fermerCours(); r.second = ouvert19();
          SOLEY.fermerCours(); r.apres = ouvert19();
          niveau19('Égal ou pas ?'); r.rejeu = ouvert19();
          niveau19('La crête des passes'); r.egal = ouvert19();
          niveau19('Deux neuvièmes'); r.deuxNeuv = ouvert19();
          SOLEY.LV.forEach(l => { if (l.w === 'lagon') save.done[l.w + ':' + l.name] = true; });
          openWorld('pitons');
          const i = SOLEY.LV.findIndex(l => l.name === 'Égal ou pas ?');
          const bt = document.querySelector(`.lvcard[data-i="${i}"]`).parentElement.querySelector('.lvcours');
          r.revoir = bt ? bt.dataset.cours : null;
          if (bt) { bt.click(); r.revoir1 = ouvert19(); SOLEY.fermerCours(); r.revoir2 = ouvert19(); SOLEY.fermerCours(); }
          return r; }""")
        section("T19 rattrapage : neuvième puis douzième à l'arrivée, une seule fois, rien si déjà vus, « Revoir » rejoue les deux",
                r19 == {"premier": titres["n"], "douzeAvant": False, "second": titres["d"], "apres": None,
                        "rejeu": None, "egal": None, "deuxNeuv": None, "revoir": "neuvieme douzieme",
                        "revoir1": titres["n"], "revoir2": titres["d"]}, str(r19))
        # page rechargée au milieu de la file : le douzième n'est pas perdu
        neuf19(); pg19.evaluate(AIDES19)
        pg19.evaluate("() => niveau19('Égal ou pas ?')")
        pg19.reload(wait_until="load"); pg19.wait_for_function("() => window.SOLEY && window.SOLEY.LV"); pg19.evaluate(AIDES19)
        r19b = pg19.evaluate("""() => { const r = {};
          niveau19('La crête des passes'); r.egal = ouvert19(); SOLEY.fermerCours();
          niveau19('Bouquet de neuvièmes'); r.bouquet = ouvert19(); return r; }""")
        # les deux niveaux du volcan montrent le neuvième, chacun sur une sauvegarde vierge
        r19v = {}
        for n in ("Bouquet de neuvièmes", "Deux neuvièmes"):
            neuf19(); pg19.evaluate(AIDES19)
            r19v[n] = pg19.evaluate("n => { niveau19(n); return ouvert19(); }", n)
        # neuvième déjà vu à la canne : seul le douzième ; Échap maintenu
        neuf19(); pg19.evaluate(AIDES19)
        r19c = pg19.evaluate("""() => { const r = {};
          save.cours.neuvieme = true;
          niveau19('Deux neuvièmes'); r.deuxNeuv = ouvert19();
          niveau19('Égal ou pas ?'); r.crete = ouvert19(); SOLEY.fermerCours(); return r; }""")
        neuf19(); pg19.evaluate(AIDES19)
        r19c["maintenu"] = pg19.evaluate("""() => {
          niveau19('Égal ou pas ?');
          const k = rep => document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', repeat: rep}));
          k(false); k(true); return ouvert19(); }""")
        section("T19 rattrapage : rien de perdu au rechargement, volcan sur sauvegarde vierge, un seul cours si l'autre est vu, Échap maintenu",
                r19b == {"egal": titres["d"], "bouquet": None}
                and all(v == titres["n"] for v in r19v.values())
                and r19c == {"deuxNeuv": None, "crete": titres["d"], "maintenu": titres["d"]},
                str(r19b) + " " + str(r19c) + " " + str(r19v))
        ctx19.close()
        navig.close()

    if httpd:
        httpd.shutdown()

    # T7 — zéro erreur JavaScript sur l'ensemble des deux passes
    ok_js = not erreurs_js and not erreurs_console
    detail = ""
    if erreurs_js:
        detail += "exceptions : " + " | ".join(erreurs_js[:5])
    if erreurs_console:
        detail += (" ; " if detail else "") + "console : " + " | ".join(erreurs_console[:5])
    print(f"[{'PASS' if ok_js else 'FAIL'}] T7 zéro erreur JavaScript" + (f" — {detail}" if detail else ""))
    if not ok_js:
        echecs.append("T7")

    print()
    if echecs:
        print(f"ÉCHEC : {len(echecs)} section(s) en défaut → " + " ; ".join(echecs))
        return 1
    print("TOUT EST VERT — batterie complète réussie.")
    return 0


if __name__ == "__main__":
    sys.exit(principal())
