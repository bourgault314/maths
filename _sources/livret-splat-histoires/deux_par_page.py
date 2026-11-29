# -*- coding: utf-8 -*-
"""Les histoires de SPLAT! — les corrigés à 2 problèmes par page (lot B du 21/10/2026). Commun aux
trois render.py (et deux_par_page.js, évalué dans la page de l'outil et dans la page du livret).

Décisions de Gwenaël (21/10/2026, après l'audit Codex du 21/10) : dans les TROIS corrigés des trois
livrets (« ? », lettre, équations), page par page et à plier, chaque fiche passe à 2 problèmes par page,
l'un sous l'autre sur toute la largeur (comme H14 et H15 du livret 3) ; les corrigés font environ deux
fois plus de pages. Cible mesurée sur chaque PDF : aucune écriture sous 7 pt ; les calculs, « Je réponds »
et « Je vérifie » à 8 pt au moins. Les livrets de l'élève ne changent pas de mise en page.

  – le dessin de chaque corrigé : plusieurs largeurs essayées (Enquête : ① et ② plus étroits ;
    Système : la zone des étapes), puis une ou deux colonnes (deux_par_page.js, __colonnes) ; on garde
    celui qui écrit le plus gros ;
  – dans la page du livret, juste avant l'impression : le plancher d'écriture (__plancher), qui remonte
    à 7 pt (8 pt pour un calcul) ce qui reste plus petit, et s'arrête si une écriture remontée en touche
    une autre ;
  – le livret à plier : un nombre de pages multiple de 4 ; il manque des pages (corrigés des livrets 1
    et 2 : 13 pages ; du livret 3 : 15), on ajoute des pages blanches avant le dos.
"""
import json
from pathlib import Path

ICI = Path(__file__).resolve().parent
JS = (ICI / "deux_par_page.js").read_text(encoding="utf-8") + "\n;0"

CARTE = (182, 88)          # mm : la place du dessin dans une carte à 2 par page (l'une sous l'autre)
CARTE_DOS = (174, 64)      # mm : celle d'un défi du dos (la page a son bandeau, sa phrase et ses crédits)
SMAX = 0.09                # mm par unité de l'outil, au plus : un dessin court ne grossit pas sans fin
                           # (les calculs de l'outil, 56 unités, y font 14 pt)
SEUILS = dict(general=7, calcul=8)
LARGEURS_ENQUETE = [1480, 1200, 1000, 900]          # ① et ② de l'Enquête (1 480 : la largeur de l'outil)
LARGEURS_SYSTEME = [None, 1000, 1800, 2100, 2400]   # la zone des étapes du Système (None : celle de l'outil)


def essais(fam, spec):
    """Les dessins à essayer pour un corrigé : Enquête, ① et ② plus ou moins étroits ; Système, la zone des
    étapes plus ou moins large ; les autres, tels quels."""
    if fam == "C":
        # (29/11/2026) « je complète » : ① et ② gardent leur largeur (1 480 ou 1 200) ; plus étroits, les cases « Lou »,
        # « 1er » et leurs pointillés se serraient jusqu'à toucher leur trait (H6.1, H6.4)
        larg = (spec.get("habit") or {}).get("largeurs2p") or LARGEURS_ENQUETE
        return [dict(spec, largeur2p=L) for L in larg]
    if fam == "D":
        return [dict(spec, largeur=L) for L in LARGEURS_SYSTEME]
    return [spec]


async def meilleur(pg, fonction, specs, quoi, carte=CARTE):
    """Chaque spec dessinée par window.<fonction>, mise en une ou deux colonnes ; le plus gros gagne.
    Une largeur que l’habillage refuse (l’outil voudrait écrire des initiales) est sautée."""
    best, err = None, None
    for spec in specs:
        try:
            r = await pg.evaluate(f"(s) => window.__dessin2p(() => window.{fonction}(s))", spec)
        except Exception as e:          # l'habillage qui lève (« remplacer : … introuvable ») : la largeur est sautée
            r = dict(erreur=str(e).split("\n")[0])
        if r.get("erreur"):
            err = err or r["erreur"]
            continue
        k = await pg.evaluate("([r, o]) => window.__colonnes(r, o)", [r, dict(W=carte[0], H=carte[1], smax=SMAX, seuils=SEUILS)])
        # d'abord le moins d'écritures qui se toucheraient une fois remontées au plancher, puis le plus gros
        if best is None or k["chocs"] < best["chocs"] or (k["chocs"] == best["chocs"] and k["echelle"] > best["echelle"] * 1.005):
            best = dict(r, svg=k["svg"], bb=k["bb"], echelle=k["echelle"], colonnes=k["colonnes"], chocs=k["chocs"],
                        largeur=spec.get("largeur") or spec.get("largeur2p"))
    if best is None:
        raise SystemExit(f"{quoi} : {err}")
    return best


def svg_2p(r):
    """Le dessin d'une carte à 2 par page : sa boîte, au moins CARTE[0] / SMAX de large."""
    x, y, w, h = r["bb"]
    w = max(w, CARTE[0] / SMAX)
    return (f'<svg viewBox="{x:.0f} {y:.0f} {w:.0f} {h:.0f}" preserveAspectRatio="xMidYMin meet" '
            f'xmlns="http://www.w3.org/2000/svg">{r["svg"]}</svg>')


CSS_2P = """
.grille.deux.pile{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) minmax(0,1fr)}
.grille-dos.pile{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) minmax(0,1fr);flex:1 1 0}
body>.corps{min-height:0}
.blanche{width:210mm;height:297mm;display:flex;flex-direction:column;justify-content:flex-end}
"""


def page_blanche(doc, titre, pied):
    """Une page blanche du livret à plier (le pied seulement)."""
    return doc(titre + " — page blanche", f'<div class="blanche"><footer class="pied">{pied}</footer></div>', CSS_2P)


# Juste avant l'impression : le plancher (puis JS_VERIFIE mesure chaque dessin avec window.__mesure)
# Le plancher porte sur TOUS les dessins d'une page de corrigé (fiches, dos, couverture, exemples résolus :
# correctif du 21/10 après l'audit Codex, D1-D3) ; les pages du livret de l'élève n'y passent pas (leur mise
# en page ne change pas). Les exemples du corrigé sont dessinés à part, à la taille d'écriture des corrigés.
# (29/11/2026) Juste avant pg.pdf : les blocs d'une page de corrigé gardent la hauteur que la page a À L'ÉCRAN, celle que
# JS_VERIFIE vient de contrôler. Sans cela, Chromium 153 (Linux) recalculait la grille à l'impression : la carte au plus
# grand dessin grandissait et recouvrait le pied (livret 2, H6.4 et H10.2 ; livret 3, H11, H14).
JS_FIGER = """() => document.querySelectorAll('.grille, .grille-dos, .carte, .corr-svg, .corr-svg svg').forEach(e => {
  const r = e.getBoundingClientRect(); e.style.width = r.width + 'px'; e.style.height = r.height + 'px'; e.style.flex = 'none'; e.style.minHeight = '0';
})"""

JS_PLANCHER = "(seuils) => window.__plancher([...document.querySelectorAll('svg')].filter(s => s.querySelector('text')), seuils)"


async def plancher(pg, nom):
    """Le plancher d'écriture dans une page de corrigé ; s'arrête sur la moindre faute (écritures qui se
    touchent, écriture ou cadre hors du dessin)."""
    await pg.evaluate(JS)
    r = await pg.evaluate(JS_PLANCHER, SEUILS)
    if r["fautes"]:
        raise SystemExit(f"{nom} : " + " ; ".join(r["fautes"][:8]) + (f" (… {len(r['fautes'])} en tout)" if len(r["fautes"]) > 8 else ""))
    return r["montees"]


def imposition(n):
    """Le livret à plier de n pages (n multiple de 4) : (gauche, droite) de chaque face de feuille A3,
    recto puis verso — 8 pages : 8|1 · 2|7 · 6|3 · 4|5."""
    assert n % 4 == 0, n
    out = []
    for s in range(n // 4):
        out.append((n - 2 * s, 2 * s + 1))
        out.append((2 * s + 2, n - 2 * s - 1))
    return out


def assembler(pages, pages_iremi, blanche, nom, sortie):
    """Le PDF page par page (fiches avec l'IREMI) et le livret à plier : des pages blanches avant le dos
    si le nombre de pages n'est pas un multiple de 4 (dans les deux PDF depuis le 29/11/2026).
    pikepdf + add_overlay : les dégradés suivent (pypdf les perdait, livret du monde 1, 17/09/2026)."""
    import pikepdf
    A4W, A4H = 595.276, 841.890
    src = []

    def lire(liste):
        out = []
        for f in liste:
            d = pikepdf.open(str(f)); src.append(d)
            if len(d.pages) != 1:
                raise SystemExit(f"{f.name} : {len(d.pages)} pages au lieu d’une")
            out.append(d.pages[0])
        return out
    pp, pl = lire(pages_iremi), lire(pages)
    # (29/11/2026, décision de Gwenaël après l'audit Codex) le corrigé A4 a les mêmes 16 pages que le livret à plier :
    # les pages blanches avant le dos, dans les deux PDF (les numéros de page se répondent)
    manque = (-len(pl)) % 4
    if manque:
        b = lire([blanche])[0]
        pp = pp[:-1] + [b] * manque + pp[-1:]
        pl = pl[:-1] + [b] * manque + pl[-1:]
    livret = pikepdf.Pdf.new()
    for p in pp:
        page = livret.add_blank_page(page_size=(A4W, A4H))
        pikepdf.Page(page).add_overlay(p, pikepdf.Rectangle(0, 0, A4W, A4H))
    livret.save(str(sortie / f"{nom}.pdf"))
    a3 = pikepdf.Pdf.new()
    for g, d in imposition(len(pl)):
        feuille = a3.add_blank_page(page_size=(2 * A4W, A4H))
        for idx, tx in ((g, 0.0), (d, A4W)):
            pikepdf.Page(feuille).add_overlay(pl[idx - 1], pikepdf.Rectangle(tx, 0, tx + A4W, A4H))
    a3.save(str(sortie / f"{nom}-a-plier.pdf"))
    for s_ in src:
        s_.close()
    return len(pp), len(pl)


async def colonnes(pg, r):
    """Un dessin déjà fait (la balance, livret 3) mis en une ou deux colonnes."""
    k = await pg.evaluate("([r, o]) => window.__colonnes(r, o)", [r, dict(W=CARTE[0], H=CARTE[1], smax=SMAX, seuils=SEUILS)])
    return dict(r, svg=k["svg"], bb=k["bb"], echelle=k["echelle"], colonnes=k["colonnes"], chocs=k["chocs"])


def controle_pdf(chemin):
    """(29/11/2026, après l'audit Codex du 29/11) Le contrôle du rendu, dans le PDF de sortie : chaque écriture
    mesurée à sa taille réelle sur le papier (../mesure_polices.py) ; le rendu s'arrête sous 7 pt, ou sous 8 pt pour
    un calcul, « Je réponds » et « Je vérifie ». Remplace l'ancien seuil de 4,5 pt des corrigés."""
    import mesure_polices as M
    ms, fautes, mini, mini_c, _ = M.controle(str(chemin))
    if fautes:
        raise SystemExit(f"{chemin.name} : " + " ; ".join(f"p. {f['page']} {f['pt']:.2f} pt « {f['texte'][:30]} »" for f in fautes[:8]))
    print(f"   {chemin.name} : plus petite écriture {mini['pt']:.2f} pt, calculs ≥ {mini_c['pt']:.2f} pt")
    return mini["pt"], mini_c["pt"]
