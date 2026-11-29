#!/usr/bin/env python3
"""Les histoires de SPLAT! — lot B (21/10/2026) : mesure, dans chaque PDF de corrigé, la taille de
chaque écriture SUR LE PAPIER (taille de la police × échelle de la page, lue par MuPDF), et contrôle
les deux règles de Gwenaël :
  1. aucune écriture sous 7 pt ;
  2. les calculs, « Je réponds » (le titre et sa phrase) et « Je vérifie » (le titre et ses lignes)
     à 8 pt au moins.
Un « calcul » : un morceau de texte qui contient = ÷ ou ✓, ou un calcul en nombres seuls (« 60 ÷ 4 »,
« 36 − 14 − 14 ») ; un nom sous une accolade (« 1er + 12 », « 2 × ? ») n'en est pas un (même règle que
deux_par_page.js, __estCalcul). La phrase de « Je réponds » : les
morceaux placés sous le titre « Je réponds » et au-dessus du « Je vérifie » qui le suit (même colonne).
Toutes les pages sont mesurées (fiches, dos, couverture, exemples résolus, pages blanches), et les seuils
sont stricts : 7,00 pt et 8,00 pt, comparés sur la taille brute, sans arrondi (correctifs du 21/10 après les
deux vérifications Codex, D1-D4 et D8 ; l'arrondi ne sert qu'à l'affichage).
Usage : python3 mesure_polices.py FICHIER.pdf [...]   → une ligne par PDF, puis le détail des fautes ;
code de sortie 1 s'il y a une faute.  --json FICHIER : tout le relevé."""
import json, re, sys
import pymupdf

CALCUL = re.compile(r"[=÷✓]")
OPERATION = re.compile(r"[+−×]")
NOMBRES = re.compile(r"[\d\s+−×().,]+")


def morceaux(path):
    """Chaque ligne de texte du PDF (ses morceaux réunis : « 3 × 𝑒 » est écrit en deux polices), avec la plus
    petite taille de ses morceaux."""
    doc = pymupdf.open(path)
    for i, page in enumerate(doc, 1):
        d = page.get_text("rawdict")
        for b in d["blocks"]:
            for l in b.get("lines", []):
                spans = [s for s in l["spans"] if "".join(c["c"] for c in s["chars"]).strip()]
                if not spans:
                    continue
                t = "".join("".join(c["c"] for c in s["chars"]) for s in l["spans"]).strip()
                yield dict(page=i, pt=min(s["size"] for s in spans), texte=t, bbox=[round(v, 1) for v in l["bbox"]])


def classer(ms):
    """Ajoute « calcul » (True/False) à chaque morceau."""
    par_page = {}
    for m in ms:
        par_page.setdefault(m["page"], []).append(m)
    for page, liste in par_page.items():
        titres_r = [m for m in liste if m["texte"].startswith("Je réponds")]
        titres_v = [m for m in liste if m["texte"].startswith("Je vérifie")]
        zones = []
        for r in titres_r:
            x0, y0 = r["bbox"][0], r["bbox"][3]
            # le « Je vérifie » suivant, dans la même colonne (à moins de 20 pt de x)
            sous = [v for v in titres_v if v["bbox"][1] >= y0 - 1 and abs(v["bbox"][0] - x0) < 20]
            y1 = min((v["bbox"][1] for v in sous), default=y0 + 40)
            zones.append((x0 - 2, y0 - 1, y1 + 1))
        for m in liste:
            x, y = m["bbox"][0], (m["bbox"][1] + m["bbox"][3]) / 2
            # (la même colonne : à moins d'une demi-page A4 à droite du titre — un livret à plier a deux pages côte à côte)
            dans = any(zx <= x <= zx + 280 and zy0 <= y <= zy1 for zx, zy0, zy1 in zones)
            t = m["texte"]
            m["calcul"] = (bool(CALCUL.search(t)) or (bool(OPERATION.search(t)) and bool(NOMBRES.fullmatch(t)))
                           or t.startswith(("Je réponds", "Je vérifie")) or dans)
    return ms


def pages_corrige(ms, path):
    """Les pages (ou demi-feuilles d'un livret à plier) qui sont des pages DE CORRIGÉ : les fiches corrigées
    (leur pied finit par « · correction ») et le dos (« Défi 1 »). La couverture, les exemples résolus et les
    pages blanches sont des pages de l'élève, reprises telles quelles (lot B : leur mise en page ne change pas) :
    elles sont mesurées à part."""
    doc = pymupdf.open(path)
    larg = {i: doc[i - 1].rect.width for i in range(1, len(doc) + 1)}
    def cle(m):
        p = m["page"]
        return (p, 0 if larg[p] < 700 else int(m["bbox"][0] >= larg[p] / 2))
    groupes = {}
    for m in ms:
        groupes.setdefault(cle(m), []).append(m)
    oui = {k for k, l in groupes.items() if any(x["texte"].endswith("· correction") or x["texte"].startswith("Défi 1") for x in l)}
    for m in ms:
        m["corrige"] = cle(m) in oui
    return ms


def controle(path):
    ms = pages_corrige(classer(list(morceaux(path))), path)
    fautes = [m for m in ms if m["pt"] < 7.0 or (m["calcul"] and m["pt"] < 8.0)]
    cor = ms
    mini = min(cor, key=lambda m: m["pt"])
    calc = [m for m in cor if m["calcul"]]
    mini_c = min(calc, key=lambda m: m["pt"]) if calc else None
    eleve = [m for m in ms if not m["corrige"]]
    return ms, fautes, mini, mini_c, eleve


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--json" in sys.argv:
        args.remove(sys.argv[sys.argv.index("--json") + 1])
    tout, ko = {}, 0
    for a in args:
        ms, fautes, mini, mini_c, eleve = controle(a)
        tout[a] = ms
        nom = a.split("/")[-1]
        print(f"{'OK  ' if not fautes else 'FAUX'} {nom} : {len(ms)} écritures, la plus petite {mini['pt']:.4f} pt "
              f"(« {mini['texte'][:24]} », p. {mini['page']}) ; calculs ≥ {('%.4f' % mini_c['pt']) if mini_c else '-'} pt"
              + (f" (« {mini_c['texte'][:24]} », p. {mini_c['page']})" if mini_c else ""))
        for f in fautes[:12]:
            print(f"      p. {f['page']} : {f['pt']:.4f} pt {'(calcul) ' if f['calcul'] else ''}« {f['texte'][:40]} »")
        ko += bool(fautes)
    if "--json" in sys.argv:
        json.dump(tout, open(sys.argv[sys.argv.index("--json") + 1], "w"), ensure_ascii=False)
    sys.exit(1 if ko else 0)
