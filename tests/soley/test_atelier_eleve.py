#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Batterie de L'ATELIER DES ÉLÈVES (étape 1, sans serveur) — SOLEY.md §5 et §7.

Joue le parcours d'un élève au téléphone (390 × 844) dans la page cachée
soley-atelier-eleve.html : atelier fermé tant que le lagon n'est pas réussi,
palette qui suit la progression, construction par de vrais touchers, victoire
sur son propre niveau, verdict du solveur (Worker), signature filtrée, lien,
jeu du niveau partagé dans un onglet neuf, liens abîmés ou trafiqués refusés.

Le garde-fou central (E8) : une progression est semée dans « soley-save-v5 »
avant le chargement, l'élève gagne DEUX fois (son niveau, puis celui partagé),
et la clé doit être identique à l'octet à la fin.

  python tests/soley/test_atelier_eleve.py --root .     # copie locale
  python tests/soley/test_atelier_eleve.py              # version déployée
"""

import argparse
import base64
import http.server
import json
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

URL_DEPLOYEE = "https://mathsgo.re/outils/club_maths/soley-atelier-eleve.html"
CHEMIN_PAGE = "/outils/club_maths/soley-atelier-eleve.html"
CS = 100

LAGON = ["Premier rayon", "Zigzag dans le corail", "Moitié-moitié", "Partage en tiers",
         "Les quatre quarts", "Les six sixièmes", "La moitié du quart"]


def sauvegarde(noms):
    return json.dumps({"done": {"lagon:" + n: True for n in noms}, "fruits": {}, "pieces": {}, "cours": {"demi": True}},
                      ensure_ascii=False, separators=(",", ":"))


# Étape 2 du suivi (18/12/2026) : un élève connecté dans le même onglet — ses clés doivent
# survivre intactes aux victoires dans l'atelier des élèves, qui ne charge jamais le suivi.
SUIVI_TEMOIN = {"mathsgo-soley-parcours:0123456789abcdef": '{"version":1,"epoque":0,"n":{}}',
                "mathsgo-soley-sync:0123456789abcdef": '{"revision":3,"dirty":false}'}
ONGLET_TEMOIN = {"mathsgo-suivi-code": "ABC234",
                 "mathsgo-suivi-identite": '{"code":"ABC234","prenom":"Léa","classe":"405"}'}


def init(save):
    return ("window.__lireBrut = Storage.prototype.getItem.bind(localStorage);"
            "window.__lireOnglet = Storage.prototype.getItem.bind(sessionStorage);"
            + "".join("try{localStorage.setItem(%s, %s);}catch(e){}" % (json.dumps(k), json.dumps(v)) for k, v in SUIVI_TEMOIN.items())
            + "".join("try{sessionStorage.setItem(%s, %s);}catch(e){}" % (json.dumps(k), json.dumps(v)) for k, v in ONGLET_TEMOIN.items())
            + "if (!localStorage.getItem('seme-test')) {"
            "  localStorage.setItem('mathsgo:consentement:v1', JSON.stringify({value:'denied',version:1,updatedAt:Date.now()}));"
            "  localStorage.removeItem('soley-mes-niveaux');"
            + ("  localStorage.setItem('soley-save-v5', " + json.dumps(save) + ");" if save is not None
               else "  localStorage.removeItem('soley-save-v5');")
            + "  localStorage.setItem('seme-test', '1'); }")


def demarrer_serveur_local(racine: Path):
    class Silencieux(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=str(racine), **k)

        def log_message(self, *a):
            pass

    httpd = socketserver.TCPServer(("127.0.0.1", 0), Silencieux)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}"


def toucher_plateau(page, x, y):
    c = page.evaluate("""(a) => {
      const L = window.SOLEY.LV[window.ATELIER_ELEVE.SLOT];
      const r = document.getElementById('board').getBoundingClientRect();
      const W = L.cols * a.cs, H = L.rows * a.cs, sc = Math.min(r.width / W, r.height / H);
      return { px: r.left + (r.width - W * sc) / 2 + (a.x + .5) * sc * a.cs,
               py: r.top + (r.height - H * sc) / 2 + (a.y + .5) * sc * a.cs };
    }""", {"cs": CS, "x": x, "y": y})
    page.mouse.click(c["px"], c["py"])


def b64(o):
    return base64.urlsafe_b64encode(json.dumps(o, ensure_ascii=False, separators=(",", ":")).encode()).decode().rstrip("=")


# Reconstruit chaque niveau du jeu avec les boutons de l'atelier ; rend ce qui n'a pas pu l'être.
REFAIRE = r"""() => {
  const A = ATELIER_ELEVE, PN = PartageNiveau, rates = [], q = s => document.querySelector(s);
  const tape = s => { const e = q(s); if (!e || e.disabled) throw new Error('bouton absent : ' + s); e.click(); };
  const clic = (x, y) => q(`#elplateau .elcase[data-x="${x}"][data-y="${y}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  const valeur = (cle, f) => {
    const b = q(`#elreglage [data-${cle}="${f.join('/')}"]`);
    if (b) return b.click();
    tape('#elreglage [data-autre]');
    [['#elden', f[1]], ['#elnum', f[0]]].forEach(([s, v]) => { const e = q(s); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); });
  };
  const ecrit = d => { if (!d) return; const e = d.includes('/') ? d : d.includes('%') ? 2 : 1;
    const b = q(`#elreglage [data-ecrit="${e}"]`); if (b) b.click(); else if (d.includes('/')) valeur('frac', d.split('/').map(Number)); else throw new Error('écriture absente : ' + d); };
  const norme = d => JSON.stringify([d.t, d.in, d.ins && [...d.ins].sort(), d.outs && [...d.outs].sort(), d.out]);
  const prendre = d => { tape(`#elajout [data-famille="${d.t}"]`);
    const i = A.SENS[d.t].findIndex(s => norme(s) === norme(d));
    if (i < 0) throw new Error('sens absent : ' + norme(d));
    tape(`#elsens [data-piece="${i}"]`); };
  const objet = n => { const o = PN.versObjet(n, { titre: 'Le lagon secret', auteur: '', difficulte: 0, estimation: 0 });
    o.b = n.tools.map(norme); if (o.x) o.x = n.fixed.map(f => [norme(f[0]), f[1], f[2]]); delete o.p;
    ['s', 'm', 'k', 'f', 'g', 'u'].forEach(c => { if (o[c]) o[c] = o[c].map(String).sort(); });
    return JSON.stringify(o, Object.keys(o).sort()); };
  window.confirm = () => true;
  /* sans la vieille usine (25/12/2026) : ses machines dépassent exprès l'atelier de l'élève
     (six maisons, quatre pièces scellées au plus) et il ne propose pas son décor */
  const jeu = LV.slice(0, A.SLOT).filter(l => !WORLDS.find(w => w.id === l.w).aCote);
  jeu.forEach(l => { try {
    const but = JSON.parse(JSON.stringify(Object.assign({ gates: [], fixed: [] }, l)));
    /* « 2/4 » est, dans un lien, la fraction telle qu'on l'écrit */
    but.targets.concat(but.gates).forEach(t => { if (t.disp && t.disp.includes('/')){ const f = t.disp.split('/').map(Number); if (t.need) t.need = f; else t.max = f; delete t.disp; } });
    tape('#elnouveau'); tape(`[data-monde="${l.w}"]`);
    [['cols', 'col'], ['rows', 'row']].forEach(([k, b]) => { for (let i = 0; i < 9 && A.niveau()[k] !== l[k]; i++) tape(`#el${b}${A.niveau()[k] < l[k] ? 'plus' : 'moins'}`); });
    l.suns.forEach(s => { tape('[data-outil=sun]'); if (s.val || q('#elreglage [data-soleil]')) valeur('soleil', s.val || [1, 1]); clic(s.x, s.y); clic(s.x, s.y); tape(`#elreglage [data-dir="${s.dir}"]`); tape('[data-fiche=fermer]'); });
    l.targets.forEach(t => { tape('[data-outil=target]'); valeur('frac', t.need); tape(`#elreglage [data-ecrit="${red(t.need).join('/')}"], #elreglage [data-porte]`); ecrit(t.disp);
      tape(`#elreglage [data-porte="${t.porte === undefined ? '' : t.porte}"]`); clic(t.x, t.y); });
    l.rocks.forEach(r => { tape('[data-outil=rock]'); clic(r[0], r[1]); });
    l.fruits.forEach(f => { tape('[data-outil=fruit]'); if (f[2]) valeur('fruit', f[2]); else tape('#elreglage [data-fruit=""]'); clic(f[0], f[1]); });
    (l.gates || []).forEach(g => { tape('[data-outil=gate]'); valeur('frac', g.max); const b = q(`#elreglage [data-ecrit="${red(g.max).join('/')}"]`); if (b) b.click(); ecrit(g.disp); tape(`#elreglage [data-sens="${g.sens || 'h'}"]`); clic(g.x, g.y); });
    (l.fixed || []).forEach(f => { prendre(f[0]); tape('[data-sceller="0"]'); clic(f[1], f[2]); });
    l.tools.forEach(prendre);
    const n = A.niveau();
    if (objet(n) !== objet(but)) throw new Error('différent ' + objet(n) + ' ≠ ' + objet(but));
    /* l'aller-retour par le lien garde tout, et la solution du jeu y gagne */
    const code = PN.encoder(Object.assign({}, n, { sol: l.sol }), { titre: 'Le lagon secret', auteur: '', difficulte: 0, estimation: 0 });
    const v = PN.decoder(code);
    if (!v.ok || objet(v.niveau) !== objet(n)) throw new Error('le lien change le niveau');
    const memoire = [cur, state.placed];
    LV[A.SLOT] = v.niveau; cur = A.SLOT; state.placed = {};
    l.sol.forEach(p => { state.placed[p[1] + ',' + p[2]] = { def: v.niveau.tools[p[0]], ti: p[0] }; });
    const gagne = simulate().win; cur = memoire[0]; state.placed = memoire[1]; LV[A.SLOT] = n;
    if (!gagne) throw new Error('la solution ne gagne pas');
  } catch (e) { rates.push(l.w + ' « ' + l.name + ' » : ' + e.message); } });
  return { total: jeu.length, rates };
}"""


def principal():
    ap = argparse.ArgumentParser(description="Batterie de l'atelier Solèy des élèves")
    ap.add_argument("--root")
    ap.add_argument("--url")
    ap.add_argument("--headed", action="store_true")
    args = ap.parse_args()
    httpd = None
    if args.url:
        url = args.url
    elif args.root:
        httpd, base = demarrer_serveur_local(Path(args.root).resolve())
        url = base + CHEMIN_PAGE
    else:
        url = URL_DEPLOYEE
    print(f"Cible : {url}\n")

    echecs, erreurs = [], []

    def section(titre, ok, detail=""):
        print(f"[{'PASS' if ok else 'FAIL'}] {titre}" + (f" — {detail}" if detail else ""))
        if not ok:
            echecs.append(titre.split(" ")[0])

    def nouvelle_page(ctx):
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erreurs.append(str(e)))
        pg.on("console", lambda m: erreurs.append(m.text) if m.type == "error" else None)
        return pg

    with sync_playwright() as p:
        navig = p.chromium.launch(headless=not args.headed)

        # ------------------------------------------------------------ E1 fermé
        ctx = navig.new_context(viewport={"width": 390, "height": 844})
        ctx.add_init_script(init(sauvegarde(LAGON[:3])))
        page = nouvelle_page(ctx)
        page.goto(url, wait_until="networkidle")
        e1 = page.evaluate("""() => ({ ecran: document.querySelector('.screen.active').id,
          texte: document.getElementById('elfermetexte').textContent,
          lien: !!document.querySelector('#elferme a[href="soley.html"]') })""")
        section("E1 lagon pas encore réussi : l'atelier reste fermé et dit quoi faire",
                e1["ecran"] == "elferme" and "3 niveaux réussis sur les 7" in e1["texte"] and e1["lien"], e1["texte"])
        page.goto(url + "?classe", wait_until="networkidle")
        e1b = page.evaluate("() => ({ ecran: document.querySelector('.screen.active').id, p: ATELIER_ELEVE.PIECES.join(',') })")
        section("E2 ?classe ouvre l'atelier et toute la palette", e1b["ecran"] == "elconstruire" and e1b["p"] == "b,s2,s3,m,x2,x3", str(e1b))
        # E17 (23/12/2026) : on peut revenir au jeu ; le soleil reste jaune même sans son dégradé
        retour = page.evaluate("""() => { const a = document.querySelector('#eletapes .elretour'), r = a.getBoundingClientRect();
          return [a.getAttribute('href'), r.width >= 44 && r.height >= 44,
                  document.querySelector('#elpalette [data-outil="sun"] circle').getAttribute('fill')]; }""")
        section("E17 flèche de retour vers le jeu (44 px, ?classe gardé), soleil jaune sous le dégradé",
                retour == ["soley.html?classe", True, "#ffc94d"], str(retour))
        # E16 (23/12/2026) : fruits marqués d'une fraction et soleil de 1/2, au toucher
        page.click("#elpalette [data-outil='sun']"); page.click("#elreglage [data-soleil='1/2']")
        page.click("#elplateau .elcase[data-x='0'][data-y='2']")
        page.click("#elpalette [data-outil='fruit']")
        page.click("#elplateau .elcase[data-x='2'][data-y='2']")      # simple
        page.click("#elreglage [data-fruit='1/4']")
        page.click("#elplateau .elcase[data-x='3'][data-y='2']")
        page.click("#elplateau .elcase[data-x='4'][data-y='2']")
        page.click("#elplateau .elcase[data-x='4'][data-y='2']")      # sa fiche s'ouvre…
        page.click("#elfiche [data-fiche='supprimer']")               # … et l'enlève
        page.click("#elplateau .elcase[data-x='2'][data-y='2']")      # la fiche change sa valeur
        page.click("#elreglage [data-fruit='1/2']")
        page.click("#elfiche [data-fiche='fermer']")
        page.click("#elpalette [data-outil='target']")                # palissade ouverte à gauche
        page.click("#elreglage [data-porte='3']")
        page.click("#elplateau .elcase[data-x='6'][data-y='0']")
        attendu = {"s": [1, 2], "f": [[2, 2, [1, 2]], [3, 2, [1, 4]]], "p": 3}
        lire = "() => { const n = ATELIER_ELEVE.niveau(); return { s: n.suns[0].val, f: n.fruits, p: n.targets[0].porte }; }"
        avant = page.evaluate(lire)
        page.reload(wait_until="networkidle")
        section("E16 soleil 1/2, fruits marqués, palissade : posés, changés et enlevés par leur fiche, gardés au rechargement",
                avant == attendu and page.evaluate(lire) == attendu, str(avant))
        # E19 (23/12/2026) : une passe a un sens, choisi avant de la poser, changé en retouchant
        page.click("#elpalette [data-outil='gate']")
        page.click("#elplateau .elcase[data-x='1'][data-y='4']")
        page.click("#elreglage [data-sens='v']")
        page.click("#elplateau .elcase[data-x='3'][data-y='4']")
        page.click("#elplateau .elcase[data-x='1'][data-y='4']")      # fiche de la première
        page.click("#elreglage [data-sens='v']")
        page.click("#elplateau .elcase[data-x='3'][data-y='4']")      # fiche de la seconde
        page.click("#elreglage [data-sens='h']")
        lire = "() => ATELIER_ELEVE.niveau().gates.map(g => [g.x, g.sens || 'h'])"
        sens = page.evaluate(lire)
        cible = page.evaluate("() => [...document.querySelectorAll('#elreglage [data-sens]')].every(b => b.getBoundingClientRect().height >= 44 && b.scrollWidth <= b.clientWidth)")
        page.reload(wait_until="networkidle")
        section("E19 passe : sens choisi, changé dans sa fiche, gardé au rechargement, boutons de 44 px",
                sens == [[1, "v"], [3, "h"]] and page.evaluate(lire) == sens and cible, str(sens) + str(cible))
        ctx.close()

        # ------------------------------------- E20… glisser, régler, annuler (23/12/2026)
        def geste(pg, doigt, pas):
            """Un vrai glissement, à la souris ou au doigt (événements tactiles du navigateur)."""
            if doigt is None:
                pg.mouse.move(*pas[0]); pg.mouse.down()
                for q in pas[1:]:
                    pg.mouse.move(*q, steps=6)
                return pg.mouse.up
            envoyer = lambda t, q: doigt.send("Input.dispatchTouchEvent", {"type": t, "touchPoints": [{"x": q[0], "y": q[1]}] if q else []})
            envoyer("touchStart", pas[0])
            for a, b in zip(pas, pas[1:]):
                for k in range(1, 7):
                    envoyer("touchMove", (a[0] + (b[0] - a[0]) * k / 6, a[1] + (b[1] - a[1]) * k / 6))
            return lambda: envoyer("touchEnd", None)

        niv20 = {"w": "lagon", "name": "x", "sub": "", "hint": "", "cols": 7, "rows": 6,
                 "suns": [{"x": 0, "y": 3, "dir": 1}],
                 "targets": [{"x": 3, "y": 0, "need": [1, 2]}, {"x": 3, "y": 5, "need": [1, 2]}],
                 "rocks": [[5, 3], [1, 1]], "fruits": [[2, 3]], "gates": [], "fixed": [],
                 "tools": [{"t": "s2", "in": 1, "outs": [0, 2]}], "sol": []}
        lire20 = "() => { const n = ATELIER_ELEVE.niveau(); return { k: n.rocks, m: n.targets.map(t => [t.x, t.y, ...t.need]), s: n.suns.map(s => [s.x, s.y, s.dir]), sol: n.sol }; }"
        for nom, tactile in (("souris", False), ("doigt", True)):
            ctx = navig.new_context(viewport={"width": 390, "height": 664}, has_touch=tactile, is_mobile=tactile)
            ctx.add_init_script(init(None))
            page = nouvelle_page(ctx)
            page.goto(url + "?classe", wait_until="networkidle")
            page.evaluate("n => ATELIER_ELEVE.charger(n)", niv20)
            doigt = ctx.new_cdp_session(page) if tactile else None

            def centre(sel):
                r = page.locator(sel).bounding_box()
                return (r["x"] + r["width"] / 2, r["y"] + r["height"] / 2)

            def c20(x, y):
                return centre(f"#elplateau .elcase[data-x='{x}'][data-y='{y}']")

            geste(page, doigt, [c20(5, 3), c20(4, 2)])()
            un = page.evaluate(lire20)["k"]
            geste(page, doigt, [c20(4, 2), c20(1, 1)])()                       # case prise
            r = page.locator("#elplateau").bounding_box()
            geste(page, doigt, [c20(4, 2), (r["x"] + 60, r["y"] - 30)])()      # hors du plateau
            deux = page.evaluate(lire20)["k"]
            propre = page.evaluate("() => scrollY === 0 && !document.querySelector('.fantome') && !document.body.classList.contains('entirage') && document.getElementById('elfiche').hidden")
            section(f"E20 {nom} : un corail glisse ; case prise ou dehors, il rentre chez lui ; la page ne défile pas",
                    un == [[4, 2], [1, 1]] and deux == un and propre, f"{un} {deux} {propre}")
            # pendant le geste : jamais de copie volante, l'objet une seule fois, sa case de départ vide
            lire32 = """() => { const f = document.querySelector('.elfantome'), c = document.querySelector('#elplateau .elcible');
                return { vole: Boolean(f && !f.hidden), cadre: c ? c.getAttribute('class') : '', k: ATELIER_ELEVE.niveau().rocks }; }"""
            vus = []
            for tire, but in ((False, (5, 5)), (False, (1, 1)), (True, (6, 5))):
                fin = geste(page, doigt, [centre("#elpalette [data-outil='rock']") if tire else c20(4, 2), c20(*but)])
                page.wait_for_timeout(80)                                      # le dernier mouvement est traité
                vus.append(page.evaluate(lire32))
                fin()
                page.evaluate("n => ATELIER_ELEVE.charger(n)", {**niv20, "rocks": [[4, 2], [1, 1]]})
            section(f"E32 {nom} : l'objet déplacé est dans la case visée, jamais en double ; cadre vert, rouge si elle est prise",
                    not any(v["vole"] for v in vus)
                    and [v["k"] for v in vus] == [[[5, 5], [1, 1]], [[4, 2], [1, 1]], [[4, 2], [1, 1], [6, 5]]]
                    and [v["cadre"] for v in vus] == ["elcible", "elcible non", "elcible"], str(vus))
            page.evaluate("n => ATELIER_ELEVE.charger(n)", {**niv20, "rocks": [[5, 3], [1, 1]]})
            geste(page, doigt, [c20(5, 3), c20(4, 2)])()
            geste(page, doigt, [centre("#elpalette [data-outil='rock']"), c20(6, 5)])()
            tire = page.evaluate(lire20)["k"]
            page.click("#elannuler"); page.click("#elannuler")
            annule = page.evaluate(lire20)["k"]
            page.click("#elrefaire")
            section(f"E21 {nom} : un objet se tire depuis la palette ; annuler deux fois, refaire une fois",
                    tire == [[4, 2], [1, 1], [6, 5]] and annule == [[5, 3], [1, 1]] and page.evaluate(lire20)["k"] == un, f"{tire} {annule}")
            # la fiche : régler, copier, tourner le soleil, déplacer sans perdre les réglages
            page.click("#elpalette [data-outil='rock']")
            page.click("#elplateau .elcase[data-x='3'][data-y='0']")
            page.click("#elreglage [data-frac='1/3']")
            page.click("#elfiche [data-fiche='copier']")
            page.click("#elplateau .elcase[data-x='6'][data-y='0']")
            page.click("#elplateau .elcase[data-x='0'][data-y='3']")
            page.click("#elreglage [data-dir='0']")
            geste(page, doigt, [c20(0, 3), c20(0, 4)])()
            page.click("#elfiche [data-fiche='fermer']")
            f = page.evaluate(lire20)
            section(f"E22 {nom} : la fiche règle, copie et tourne ; déplacer garde les réglages",
                    f["m"] == [[3, 0, 1, 3], [3, 5, 1, 2], [6, 0, 1, 3]] and f["s"] == [[0, 4, 0]], str(f))
            # fiche ouverte : toucher une case vide la ferme sans rien poser, et rend l'outil d'avant
            page.click("#elpalette [data-outil='rock']")
            page.click("#elplateau .elcase[data-x='3'][data-y='0']")
            page.click("#elplateau .elcase[data-x='5'][data-y='5']")
            g = page.evaluate("() => [document.getElementById('elfiche').hidden, document.querySelector('#elpalette [aria-pressed=\"true\"]').dataset.outil, ATELIER_ELEVE.niveau().rocks.length]")
            section(f"E23 {nom} : toucher ailleurs ferme la fiche sans rien poser, l'outil d'avant revient", g == [True, "rock", 2], str(g))
            # victoire, retouche, annuler : la victoire revient avec le plateau
            page.evaluate("n => ATELIER_ELEVE.charger(n)", niv20)
            page.evaluate("() => { ATELIER_ELEVE.jouer(); state.placed = {}; poserPiece(3, 3, 0); redraw(); ATELIER_ELEVE.construire(); }")
            gagne = page.evaluate(lire20)["sol"]
            geste(page, doigt, [c20(1, 1), c20(1, 2)])()
            perdu = page.evaluate(lire20)["sol"]
            page.click("#elannuler")
            section(f"E24 {nom} : annuler une retouche rend aussi la victoire", gagne == [[0, 3, 3]] and perdu == [] and page.evaluate(lire20)["sol"] == gagne,
                    f"{gagne} {perdu}")
            # geste interrompu (Échap) : rien ne bouge
            avant = page.evaluate(lire20)
            lacher = geste(page, doigt, [c20(1, 1), c20(5, 5)])
            page.keyboard.press("Escape"); lacher()
            section(f"E25 {nom} : Échap pendant le glissement remet l'objet", page.evaluate(lire20) == avant)
            ctx.close()
        # clavier : flèches sur l'objet choisi, Ctrl+Z
        ctx = navig.new_context(viewport={"width": 1366, "height": 768})
        ctx.add_init_script(init(None))
        page = nouvelle_page(ctx)
        page.goto(url + "?classe", wait_until="networkidle")
        page.evaluate("n => ATELIER_ELEVE.charger(n)", niv20)
        page.focus("#elplateau .elcase[data-x='5'][data-y='3']")
        for t in ("Enter", "ArrowUp", "ArrowRight"):
            page.keyboard.press(t)
        bouge = page.evaluate(lire20)["k"][0]
        page.keyboard.press("Control+z")
        rendu = page.evaluate(lire20)["k"][0]
        page.keyboard.press("Control+Shift+z")
        section("E26 clavier : les flèches déplacent l'objet choisi, Ctrl+Z annule, Ctrl+Maj+Z refait",
                bouge == [6, 2] and rendu == [5, 2] and page.evaluate(lire20)["k"][0] == bouge, f"{bouge} {rendu}")
        ctx.close()

        # ------------------- E27 : l'atelier sait refaire les niveaux du jeu (23/12/2026)
        # Chaque niveau est reconstruit bouton par bouton, puis comparé à l'original et gagné.
        ctx = navig.new_context(viewport={"width": 390, "height": 844})
        ctx.add_init_script(init(None))
        page = nouvelle_page(ctx)
        page.goto(url + "?classe", wait_until="networkidle")
        refaits = page.evaluate(REFAIRE)
        # « Le grand marché » écrit 50 % d'un soleil qui vaut 2 : il lui faut sa phrase, l'atelier n'écrit pas en % là.
        rates = [r for r in refaits["rates"] if "Le grand marché" not in r]
        section(f"E27 les {refaits['total']} niveaux du jeu sauf un se refont dans l'atelier, au bouton près, et se gagnent",
                refaits["total"] > 80 and not rates and len(refaits["rates"]) == 1, " | ".join(rates)[:600])
        # E28 : fraction rare, écriture, sceller puis reprendre, décaler
        page.evaluate("n => ATELIER_ELEVE.charger(n)", niv20)
        page.click("#elvoletdecor"); page.click("#elplateau .elcase[data-x='3'][data-y='0']")
        page.click("#elreglage [data-autre]")
        page.select_option("#elden", "4"); page.select_option("#elnum", "5")
        page.click("#elreglage [data-ecrit='1']")
        virgule = page.evaluate("() => { const t = ATELIER_ELEVE.niveau().targets[0]; return [t.need, t.disp]; }")
        page.click("#elfiche [data-fiche='fermer']")
        page.click("#elvoletboite"); page.click("#elboite [data-sceller='0']")
        page.click("#elplateau .elcase[data-x='3'][data-y='3']")
        scelle = page.evaluate("() => { const n = ATELIER_ELEVE.niveau(); return [n.fixed.length, n.tools.length]; }")
        page.reload(wait_until="networkidle")
        garde = page.evaluate("() => { const n = ATELIER_ELEVE.niveau(); return [n.fixed.length, n.tools.length, n.targets[0].disp]; }")
        page.click("#elvoletplateau"); page.click("#eldecaler [data-vers='1']")
        decale = page.evaluate("() => { const n = ATELIER_ELEVE.niveau(); return [n.suns[0].x, n.rocks[0][0], n.fixed[0][1]]; }")
        page.click("#eldecaler [data-vers='0']")
        bloque = page.evaluate("() => document.getElementById('elalerte').textContent")
        section("E28 5/4 écrit 1,25 ; pièce scellée depuis la boîte ; gardés au rechargement ; décor décalé, jamais dehors",
                virgule == [[5, 4], "1,25"] and scelle == [1, 0] and garde == [1, 0, "1,25"] and decale == [1, 6, 4] and "Impossible" in bloque,
                f"{virgule} {scelle} {garde} {decale}")
        ctx.close()

        # E29 : un serveur pas encore mis à jour ne reçoit pas un grand niveau, l'élève le sait
        for fmt, attendu in ((None, [True, True]), (2, [False, False])):
            ctx = navig.new_context(viewport={"width": 390, "height": 844})
            ctx.add_init_script(init(sauvegarde(LAGON)).replace("mathsgo-suivi-code", "sans-code").replace("ABC234", "x"))
            ctx.route("https://suivi.mathsgo.re/**", lambda r: r.fulfill(status=200, content_type="application/json",
                      headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"},
                      body=json.dumps({"ok": True, **({"format": fmt} if fmt else {})})))
            page = nouvelle_page(ctx)
            page.goto(url, wait_until="networkidle")
            page.evaluate("n => ATELIER_ELEVE.charger(n)", {**niv20, "cols": 10})
            page.evaluate("() => { ATELIER_ELEVE.jouer(); state.placed = {}; poserPiece(3, 3, 0); redraw(); ATELIER_ELEVE.partager(); }")
            page.wait_for_function("() => !!ATELIER_ELEVE.mesure() && !document.getElementById('elproposer').hidden", timeout=20000)
            page.click("#elestim button[data-estim='1']")
            page.select_option("#elnom", "0"); page.select_option("#eladj", "0")
            e29 = page.evaluate("() => [document.getElementById('elproposer').disabled, /pas encore/.test(document.getElementById('elproposeraide').textContent)]")
            section(f"E29 serveur {'à jour' if fmt else 'ancien'} : grand niveau {'proposé' if fmt else 'retenu, et expliqué'}", e29 == attendu, str(e29))
            ctx.close()

        # ------------------------------------- E33 : les univers inventés (24/12/2026)
        ctx = navig.new_context(viewport={"width": 390, "height": 844})
        ctx.add_init_script(init(sauvegarde(LAGON)).replace("mathsgo-suivi-code", "sans-code").replace("ABC234", "x"))
        page = nouvelle_page(ctx)
        page.goto(url, wait_until="networkidle")
        page.evaluate("n => ATELIER_ELEVE.charger(n)", niv20)
        page.click("#elvoletplateau")
        vus = page.evaluate("""() => Array.from(document.querySelectorAll('#elunivers button')).map(b => b.dataset.monde).map(m => {
            document.querySelector('#elunivers [data-monde="' + m + '"]').click();
            const w = ATELIER_ELEVE.niveau().w, lien = PartageNiveau.decoder(PartageNiveau.encoder({ ...ATELIER_ELEVE.niveau(), sol: [[0, 3, 3]] }, { titre: 'La cascade endormie', dessin: 0, difficulte: 0, estimation: 0 }));
            return [w, !!UNIVERS[w], lien.ok && lien.niveau.w === w, document.documentElement.scrollWidth <= innerWidth]; })""")
        section("E33 huit univers inventés : chacun se choisit et voyage dans le lien",
                len({v[0] for v in vus}) == 8 and all(all(v[1:]) for v in vus), str(vus))
        ctx.close()
        for fmt, attendu in ((2, [True, True]), (3, [False, False])):
            ctx = navig.new_context(viewport={"width": 390, "height": 844})
            ctx.add_init_script(init(sauvegarde(LAGON)).replace("mathsgo-suivi-code", "sans-code").replace("ABC234", "x"))
            ctx.route("https://suivi.mathsgo.re/**", lambda r: r.fulfill(status=200, content_type="application/json",
                      headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"},
                      body=json.dumps({"ok": True, "format": fmt})))
            page = nouvelle_page(ctx)
            page.goto(url, wait_until="networkidle")
            page.evaluate("n => ATELIER_ELEVE.charger(n)", {**niv20, "w": "dragons"})
            page.evaluate("() => { ATELIER_ELEVE.jouer(); state.placed = {}; poserPiece(3, 3, 0); redraw(); ATELIER_ELEVE.partager(); }")
            page.wait_for_function("() => !!ATELIER_ELEVE.mesure() && !document.getElementById('elproposer').hidden", timeout=20000)
            page.click("#elestim button[data-estim='1']")
            page.select_option("#elnom", "0"); page.select_option("#eladj", "0")
            e33 = page.evaluate("() => [document.getElementById('elproposer').disabled, document.getElementById('elproposeraide').textContent.includes('Partage-le avec un lien')]")
            section(f"E33 serveur au format {fmt} : un niveau d'univers {'retenu, et expliqué' if fmt == 2 else 'proposé'}", e33 == attendu, str(e33))
            ctx.close()

        # ------------------------------------------------- E30, E31 : tous les sens, aide lisible
        ctx = navig.new_context(viewport={"width": 390, "height": 760})
        ctx.add_init_script(init(None))
        page = nouvelle_page(ctx)
        page.goto(base + CHEMIN_PAGE + "?classe", wait_until="networkidle")
        page.click("#elpalette [data-outil='sun']"); page.click("#elplateau .elcase[data-x='1'][data-y='3']")
        e30 = page.evaluate("""() => ({ aide: document.getElementById('eletat').textContent, dessus: document.querySelectorAll('#eldessin text').length })""")
        section("E30 l'aide se lit sous le plateau, jamais sur le soleil", "Pose une maison" in e30["aide"] and "choisis-la" in e30["aide"] and e30["dessus"] == 0, str(e30))
        page.click("#elvoletboite")
        e31 = {}
        for t in ("b", "s2", "s3", "m", "x2", "x3"):
            page.click(f"#elajout [data-famille='{t}']")
            e31[t] = page.evaluate("""() => { const l = [...document.querySelectorAll('#elsens button')];
              return [l.length, new Set(l.map(b => b.innerHTML)).size, Math.min(...l.map(b => Math.min(b.offsetWidth, b.offsetHeight))) >= 44]; }""")
        section("E31 tous les sens d'une pièce d'un coup, tous différents, assez grands pour le doigt",
                e31 == {"b": [8, 8, True], "s2": [12, 12, True], "s3": [8, 8, True], "m": [12, 12, True], "x2": [12, 12, True], "x3": [12, 12, True]}, str(e31))
        page.click("#elajout [data-famille='b']"); page.click("#elsens [data-piece='5']")
        e31b = page.evaluate("() => JSON.stringify(ATELIER_ELEVE.niveau().tools) === JSON.stringify([ATELIER_ELEVE.SENS.b[5]])")
        section("E31 un toucher ajoute la pièce dans ce sens", e31b)
        ctx.close()

        # ------------------------------------------------- E3… parcours complet
        save = sauvegarde(LAGON)
        ctx = navig.new_context(viewport={"width": 390, "height": 844})
        ctx.add_init_script(init(save))
        page = nouvelle_page(ctx)
        page.goto(url, wait_until="networkidle")
        e3 = page.evaluate("""() => ({ ecran: document.querySelector('.screen.active').id, p: ATELIER_ELEVE.PIECES.join(','),
          passe: !!document.querySelector('#elpalette [data-outil="gate"]'), fr: ATELIER_ELEVE.FRACTIONS.length })""")
        section("E3 lagon réussi : atelier ouvert, palette du lagon seulement (miroir, ÷2, ÷3 ; ni passe ni lentille)",
                e3["ecran"] == "elconstruire" and e3["p"] == "b,s2,s3" and not e3["passe"] and e3["fr"] == 9, str(e3))

        def outil(t):
            page.click(f"#elpalette button[data-outil='{t}']")

        def case(x, y):
            page.click(f"#elplateau .elcase[data-x='{x}'][data-y='{y}']")

        # Soleil seul face à une maison 1/1 sur sa ligne : gagné plateau vide → refusé au jeu
        outil("sun"); case(0, 3)
        outil("target"); page.click("#elreglage button[data-frac='1/1']"); case(4, 3)
        page.click("#elvoletboite")
        page.click("#elajout button[data-famille='b']"); page.click("#elsens button[data-piece='0']")
        page.click("#eljouer")
        refus = page.evaluate("() => ({ txt: document.getElementById('elalerte').textContent, jeu: document.getElementById('play').classList.contains('active') })")
        section("E4 un niveau gagné plateau vide ne se joue pas (message clair)",
                not refus["jeu"] and "sans poser aucune pièce" in refus["txt"], refus["txt"][:80])

        # Le vrai niveau : la maison devient deux demis, un corail barre la route
        page.click("#elvoletdecor"); outil("gomme"); case(4, 3)
        page.click("#elvoletboite"); page.click("#elboite button[data-retirer='0']"); page.click("#elvoletdecor")
        outil("target"); page.click("#elreglage button[data-frac='1/2']"); case(4, 0); case(4, 5)
        outil("rock"); case(5, 3); case(1, 1)
        outil("fruit"); case(2, 3)
        page.click("#elvoletboite")
        page.click("#elajout button[data-famille='s2']"); page.click("#elsens button[data-piece='0']")
        page.click("#elvoletboite")
        page.click("#elajout button[data-famille='b']"); page.click("#elsens button[data-piece='0']")
        n = page.evaluate("() => { const n = ATELIER_ELEVE.niveau(); return { s: n.suns.length, m: n.targets.map(t => t.need.join('/')), k: n.rocks.length, b: n.tools.map(d => d.t) }; }")
        section("E5 construction au toucher : soleil, deux maisons 1/2, corail, fruit, boîte",
                n == {"s": 1, "m": ["1/2", "1/2"], "k": 2, "b": ["s2", "b"]}, str(n))

        page.click("#eljouer")
        page.click("#toolbox .chip[data-i='0']")
        toucher_plateau(page, 4, 3)
        page.wait_for_selector("#winov.show", timeout=15000)
        sol = page.evaluate("() => ATELIER_ELEVE.niveau().sol")
        coches = page.evaluate("() => ['construire', 'jouer', 'partager'].map(n => document.getElementById('eltab' + n).textContent)")
        section("E18 une étape faite porte une coche", coches == ["✓ Construire", "✓ Gagner", "3 · Partager"], str(coches))
        section("E6 l'élève gagne son niveau dans le vrai moteur : la pose devient la solution", sol == [[0, 4, 3]], str(sol))

        page.click("#elwinpartager")
        page.wait_for_function("() => ATELIER_ELEVE.mesure()", timeout=30000)
        m = page.evaluate("() => { const m = ATELIER_ELEVE.mesure(); return { mot: m.difficulte.mot, G: m.G, verdict: document.getElementById('elverif').innerText }; }")
        section("E7 le solveur (Worker) rend un verdict en mots d'élève", m["mot"] == "Facile" and m["G"] > 0 and "Facile" in m["verdict"], m["mot"])

        page.click("#elestim button[data-estim='2']")
        page.fill("#elpseudo", "Léa <script>Dupont@2")
        page.select_option("#elnom", "11")    # La ravine
        page.select_option("#eladj", "2")     # secrète (accordé)
        page.click("#eldessins button[data-dessin='3']")
        page.click("#elcreer")
        lien = page.input_value("#elurl")
        meta = page.evaluate("() => ({ a: ATELIER_ELEVE.meta.auteur, t: ATELIER_ELEVE.meta.titre })")
        section("E8a prénom filtré (un mot de lettres, tiret ; 20 max) ; titre choisi et accordé",
                meta == {"a": "LéascriptDupont", "t": "La ravine secrète"}, str(meta))
        mes = json.loads(page.evaluate("() => window.__lireBrut('soley-mes-niveaux')") or "{}")
        section("E8b le niveau est gardé dans « soley-mes-niveaux », et la liste l'affiche",
                len(mes.get("niveaux", [])) == 1 and "La ravine secrète" in page.inner_text("#elmes"))
        page.click("#elqrbtn")
        section("E8c QR code sans dépendance affiché", page.evaluate("() => !!document.querySelector('#elqr svg path')"))

        # Le camarade ouvre le lien dans un onglet neuf
        ami = nouvelle_page(ctx)
        ami.goto(lien, wait_until="networkidle")
        b = ami.evaluate("() => ({ bandeau: document.getElementById('elbandeau').innerText.replace(/\\n/g, ' '), nom: document.getElementById('pname').textContent, ecran: document.querySelector('.screen.active').id })")
        section("E9 le lien ouvre le niveau partagé : « Niveau de LéascriptDupont · Facile », jouable",
                b["ecran"] == "play" and "Niveau de LéascriptDupont" in b["bandeau"] and "Facile" in b["bandeau"]
                and "Dur" in b["bandeau"] and b["nom"].strip() == "La ravine secrète", str(b))
        ami.click("#toolbox .chip[data-i='0']")
        toucher_plateau(ami, 4, 3)
        ami.wait_for_selector("#winov.show", timeout=15000)
        section("E10 le camarade gagne le niveau partagé", "Tu as résolu le niveau" in ami.inner_text("#elwin"))

        brut = ami.evaluate("() => window.__lireBrut('soley-save-v5')")
        section("E11 « soley-save-v5 » identique à l'octet après deux victoires", brut == save)
        suivi = ami.evaluate("""([locales, onglet]) => {
          const fermee = (st, k) => { try { st.setItem(k, 'x'); return false; } catch (e) { return true; } };
          return {
            locales: Object.fromEntries(locales.map(k => [k, window.__lireBrut(k)])),
            onglet: Object.fromEntries(onglet.map(k => [k, window.__lireOnglet(k)])),
            fermees: [fermee(localStorage, 'mathsgo-soley-parcours:0123456789abcdef'), fermee(sessionStorage, 'mathsgo-suivi-code'),
                      fermee(sessionStorage, 'mathsgo-suivi-identite')],
            charge: typeof window.MathsGoSoleySuivi !== 'undefined' || typeof window.MathsGoSoleyParcours !== 'undefined'
          };
        }""", [list(SUIVI_TEMOIN), list(ONGLET_TEMOIN)])
        section("E11 étape 2 : les clés du suivi de l'élève identiques, fermées en écriture ; le suivi n'est pas chargé",
                suivi["locales"] == SUIVI_TEMOIN and suivi["onglet"] == ONGLET_TEMOIN and all(suivi["fermees"]) and not suivi["charge"],
                str(suivi))

        # Liens abîmés et trafiqués
        code = lien.split("#n=")[1]
        objet = json.loads(base64.urlsafe_b64decode(code + "=" * (-len(code) % 4)))
        pieges = {
            "coupé": code[:-9],
            "clé inconnue": b64({**objet, "html": "<img src=x onerror=alert(1)>"}),
            "titre non filtré": b64({**objet, "t": "<b>Pirate</b>"}),
            "plateau géant": b64({**objet, "c": 40}),
            "solution perdante": b64({**objet, "p": [[1, 4, 3]]}),
        }
        refuses = {}
        for nom, c in pieges.items():
            ami.goto(url + "#n=" + c, wait_until="networkidle")
            refuses[nom] = ami.evaluate("() => document.querySelector('.screen.active').id === 'elerreur' && !!document.getElementById('elerreurtexte').textContent && !window.__pirate")
        section("E12 liens abîmés ou trafiqués refusés (coupé, clé inconnue, titre, taille, solution)",
                all(refuses.values()), str(refuses))

        largeur = page.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth")
        page.click("#eltabconstruire")
        largeur = largeur and page.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth")
        section("E13 aucun défilement horizontal à 390 px", largeur)
        ctx.close()

        # --------------------------- E15 contre-avis Codex du 18/12 (A1, A2, C2)
        ctx = navig.new_context(viewport={"width": 390, "height": 664})
        page = nouvelle_page(ctx)
        page.goto(url + "?classe", wait_until="networkidle")
        niv15 = {"w": "lagon", "name": "x", "sub": "", "hint": "", "cols": 7, "rows": 6,
                 "suns": [{"x": 0, "y": 3, "dir": 1}],
                 "targets": [{"x": 3, "y": 0, "need": [1, 2]}, {"x": 3, "y": 5, "need": [1, 2]}],
                 "rocks": [], "fruits": [], "gates": [], "fixed": [], "tools": [], "sol": []}
        page.evaluate("n => ATELIER_ELEVE.charger(n)", niv15)
        page.click("#elvoletboite")
        page.click("#elajout button[data-famille='s2']"); page.click("#elsens button[data-piece='0']")
        page.evaluate("() => { ATELIER_ELEVE.jouer(); state.placed = {}; poserPiece(3, 3, 0); redraw(); }")
        en_fete = page.evaluate("() => celebrating")
        page.reload(wait_until="networkidle")
        garde = page.evaluate("() => ATELIER_ELEVE.niveau().sol.length")
        section("E15a victoire gardée même si on recharge pendant l'animation", en_fete and garde == 1,
                f"célébration={en_fete}, solution après rechargement={garde}")

        page.click("#eltabpartager")
        page.wait_for_function("() => !!ATELIER_ELEVE.mesure()", timeout=20000)
        def signer15(titre, auteur):
            page.evaluate("() => document.querySelector('#elestim button[data-estim=\"1\"]').click()")
            page.fill("#elpseudo", auteur)
            page.locator("#elpseudo").blur()
            page.select_option("#elnom", titre[0])
            page.select_option("#eladj", titre[1])
            page.evaluate("() => document.querySelector('#elestim button[data-estim=\"1\"]').click()")
            page.click("#elcreer")
        signer15(("0", "0"), "Zoé")      # Le lagon endormi
        signer15(("10", "0"), "Léa")     # La cascade endormie
        page.evaluate("""() => [...document.querySelectorAll('#elmes li')].find(li => /Le lagon/.test(li.textContent))
          .querySelector('[data-mmodifier]').click()""")
        page.click("#eltabpartager")
        cache = page.evaluate("() => document.getElementById('ellien').hidden && !document.getElementById('elurl').value")
        section("E15b « Modifier » un autre niveau efface le lien et le QR du précédent", cache)

        # contre-avis Codex (B2, G3) : un niveau gardé par l'ancienne version n'est
        # pas perdu ; l'anonymat et un lieu choisi seul survivent au rechargement
        page.evaluate("""() => { const m = JSON.parse(localStorage.getItem('soley-mes-niveaux'));
          const o = JSON.parse(PartageNiveau.depuisB64url(m.niveaux[0].code));
          o.t = 'Le grand saut'; o.a = 'Léa974';
          m.niveaux.push({ code: PartageNiveau.versB64url(JSON.stringify(o)) });
          localStorage.setItem('soley-mes-niveaux', JSON.stringify(m)); }""")
        page.click("#elanonyme")
        page.select_option("#eladj", "")
        page.reload(wait_until="networkidle")
        page.click("#eltabpartager")
        page.wait_for_function("() => !!ATELIER_ELEVE.mesure()", timeout=20000)
        etat = page.evaluate("""() => ({ liste: document.getElementById('elmes').innerText,
          anonyme: ATELIER_ELEVE.meta.anonyme, nom: ATELIER_ELEVE.meta.nom, champ: document.getElementById('elpseudo').value })""")
        section("E15d ancien niveau gardé (« choisis-lui un titre ») ; anonymat et lieu seul gardés au rechargement",
                "Ancien niveau" in etat["liste"] and etat["anonyme"] is True and etat["nom"] == 0 and etat["champ"] == "",
                str(etat)[:160])

        page.goto(url + "#nABCDEFGHIJKL", wait_until="networkidle")
        ecran = page.evaluate("() => document.querySelector('.screen.active').id")
        section("E15c un lien « #n » sans « = » montre l'écran d'erreur", ecran == "elerreur", ecran)
        ctx.close()
        navig.close()

    section("E14 zéro erreur JavaScript", not erreurs, " | ".join(erreurs[:4]))
    if httpd:
        httpd.shutdown()
    print()
    if echecs:
        print(f"ÉCHEC : {len(echecs)} contrôle(s) en défaut → " + " ; ".join(echecs))
        return 1
    print("TOUT EST VERT — batterie de l'atelier des élèves réussie.")
    return 0


if __name__ == "__main__":
    sys.exit(principal())
