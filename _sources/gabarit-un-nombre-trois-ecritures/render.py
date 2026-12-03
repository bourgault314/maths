# Gabarit plastifiable « Un nombre, trois écritures » (fraction, décimal, pourcentage).
# Régénère ../../outils/fractions/gabarit_un_nombre_trois_ecritures.pdf (2 pages A4 paysage)
# et la source lisible gabarit_un_nombre_trois_ecritures.html, à partir des réglages ci-dessous.
#   recto : trois droites de 0 à 3, graduées en dixièmes ;
#   page 2 : trois droites de 0 à 1, graduées en centièmes ;
#   page 3 : trois droites de 0 à 1, graduées en huitièmes (demis, quarts, huitièmes) ;
#   sur chaque page, un rectangle vide de 0 à 1 au-dessus des droites, à partager au feutre.
# Usage : python3 render.py   (pip install playwright && playwright install chromium)
# Police : DejaVu Sans (celle des fiches de cours). Rendre sous Linux, comme les livrets SPLAT!.
import base64
from pathlib import Path

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[1]
NOM = "gabarit_un_nombre_trois_ecritures"
SORTIE_PDF = RACINE / "outils" / "fractions" / f"{NOM}.pdf"
SORTIE_HTML = ICI / f"{NOM}.html"
SYMBOLE_M = RACINE / "assets" / "img" / "logos" / "mathsgo" / "m-print.png"

MARINE = "#17324D"; TURQ = "#08A6A6"; DOUX = "#5A6A72"; FILET = "#D5E0E6"; FOND_T = "#EAF8F7"
NB = "&#160;"  # espace insécable (« 100 % » ne se coupe pas)

TITRE = "Un nombre, trois écritures"
NOMS = ["fractions", "décimaux", "pourcentages"]

# Une page = (complément du titre, de, à, mm par unité, graduations par unité, encadré du bas)
PAGES = [
    ("fraction · écriture décimale · pourcentage", 0, 3, 70, 10,
     "Deux écritures qui tombent sur <b>la même verticale</b> désignent <b>le même nombre</b>."),
    ("de 0 à 1, en centièmes", 0, 1, 210, 100,
     "Deux écritures qui tombent sur <b>la même verticale</b> désignent <b>le même nombre</b>."),
    ("de 0 à 1, en huitièmes", 0, 1, 210, 8,
     "Deux écritures qui tombent sur <b>la même verticale</b> désignent <b>le même nombre</b>."),
]
TITRE_W = 50      # place des noms des droites, à gauche (mm)
ECART = 50        # écart entre deux droites (mm)
HAUT = 38         # hauteur de la première droite dans le dessin (mm)
BANDE_Y, BANDE_H = 6, 12   # rectangle « unité » de 0 à 1, au-dessus de la droite des fractions (vide : on le partage au feutre)
TAILLE = 5.2      # taille des noms et des nombres repères


def fmt(v):
    return str(v).replace(".", ",")


def droites(de, a, unite, par_unite):
    L = (a - de) * unite
    W = TITRE_W + L + 12
    H = 2 * ECART + 23 + (HAUT - 14)
    o = [f'<svg width="{W}mm" height="{H}mm" viewBox="0 0 {W} {H}">']
    n = (a - de) * par_unite
    # le rectangle de 0 à 1, posé au-dessus de la droite (pas collé), relié à 0 et à 1 par des pointillés
    o.append(f'<rect x="{TITRE_W}" y="{BANDE_Y}" width="{unite}" height="{BANDE_H}" fill="#fff" '
             f'stroke="{MARINE}" stroke-width="0.5"/>')
    for x in (TITRE_W, TITRE_W + unite):
        o.append(f'<line x1="{x}" y1="{BANDE_Y + BANDE_H + 1}" x2="{x}" y2="{HAUT - 3.2}" stroke="{TURQ}" '
                 f'stroke-width="0.3" stroke-dasharray="1,1.2"/>')
    for li in range(3):
        y = HAUT + li * ECART
        o.append(f'<text x="{TITRE_W - 3}" y="{y + 1.4}" font-size="{TAILLE}" font-weight="700" '
                 f'fill="{MARINE}" text-anchor="end">{NOMS[li]}</text>')
        o.append(f'<line x1="{TITRE_W}" y1="{y}" x2="{TITRE_W + L + 6}" y2="{y}" stroke="{MARINE}" stroke-width="0.5"/>')
        o.append(f'<path d="M{TITRE_W + L + 6},{y} l-2.2,-1.3 v2.6 z" fill="{MARINE}"/>')
        for k in range(n + 1):
            x = TITRE_W + k * unite / par_unite
            if par_unite == 10:          # dixièmes : unité, demi-unité, dixième
                t, ep = (2.6, 0.5) if k % 10 == 0 else (1.8, 0.28) if k % 5 == 0 else (1.1, 0.28)
            elif par_unite == 8:         # huitièmes : unité, demi, quart, huitième
                t, ep = ((2.6, 0.5) if k % 8 == 0 else (2.1, 0.4) if k % 4 == 0
                         else (1.7, 0.32) if k % 2 == 0 else (1.3, 0.28))
            else:                        # centièmes : unité, dixième, demi-dixième, centième
                t, ep = ((2.6, 0.5) if k % 100 == 0 else (1.9, 0.32) if k % 10 == 0
                         else (1.3, 0.25) if k % 5 == 0 else (0.8, 0.18))
            o.append(f'<line x1="{x:.2f}" y1="{y - t}" x2="{x:.2f}" y2="{y + t}" stroke="{MARINE}" stroke-width="{ep}"/>')
            if k % par_unite == 0:
                v = de + k // par_unite
                lab = f"{v * 100}{NB}%" if li == 2 else fmt(v)
                o.append(f'<text x="{x:.2f}" y="{y + 6.8}" font-size="{TAILLE}" font-weight="700" '
                         f'fill="{MARINE}" text-anchor="middle">{lab}</text>')
    # pointillés « même verticale » : aux entiers (page 1), aux dixièmes (page 2), aux huitièmes (page 3)
    if par_unite == 10:
        reperes = [de + i for i in range(a - de + 1)]
    elif par_unite == 8:
        reperes = [i / 8 for i in range(9)]
    else:
        reperes = [i / 10 for i in range(11)]
    for v in reperes:
        x = TITRE_W + (v - de) * unite
        for li in range(2):
            ya = HAUT + li * ECART + 8.5
            yb = HAUT + (li + 1) * ECART - 3.2
            o.append(f'<line x1="{x:.2f}" y1="{ya}" x2="{x:.2f}" y2="{yb}" stroke="{TURQ}" '
                     f'stroke-width="0.3" stroke-dasharray="1,1.2"/>')
    o.append("</svg>")
    return "".join(o)


def page(complement, de, a, unite, par_unite, encadre, m64):
    return f"""<section class="page">
<div class="entete">
 <div><span class="titre">{TITRE}</span><span class="complement">{complement}</span></div>
 <span class="plastifier">à plastifier</span>
</div>
<hr class="filet">
<div class="dessin">{droites(de, a, unite, par_unite)}</div>
<div class="encadre">{encadre}</div>
<div class="pied"><img src="data:image/png;base64,{m64}" alt=""><span>mathsgo.re · CC BY-NC-SA 4.0</span></div>
</section>"""


def html():
    m64 = base64.b64encode(SYMBOLE_M.read_bytes()).decode()
    corps = "\n".join(page(*p, m64) for p in PAGES)
    return f"""<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>Gabarit — {TITRE}</title>
<style>
@page {{ size: A4 landscape; margin: 0; }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; font-family: 'DejaVu Sans', Verdana, sans-serif; color: #243746; }}
svg {{ font-family: 'DejaVu Sans', Verdana, sans-serif; }}
.page {{ position: relative; width: 297mm; height: 210mm; padding: 10mm 13mm 14mm; overflow: hidden; page-break-after: always; }}
.page:last-child {{ page-break-after: auto; }}
.entete {{ display: flex; justify-content: space-between; align-items: flex-end; }}
.titre {{ color: {MARINE}; font-size: 20pt; font-weight: 700; }}
.complement {{ color: {DOUX}; font-size: 11pt; margin-left: 4mm; }}
.plastifier {{ color: {DOUX}; font-size: 10pt; }}
.filet {{ border: 0; border-top: 2.5px solid {TURQ}; margin: 2.5mm 0 4mm; }}
.dessin {{ display: flex; justify-content: center; margin-top: 3mm; }}
.encadre {{ background: {FOND_T}; border-radius: 8px; padding: 2.8mm 4mm; margin-top: 4mm; font-size: 12pt; text-align: center; }}
.pied {{ position: absolute; left: 13mm; right: 13mm; bottom: 7mm; display: flex; justify-content: center; align-items: center;
        gap: 2mm; font-size: 8pt; color: {DOUX}; border-top: 1px solid {FILET}; padding-top: 2mm; }}
.pied img {{ width: 4.2mm; height: 4.2mm; display: block; }}
</style></head><body>
{corps}
</body></html>"""


if __name__ == "__main__":
    from playwright.sync_api import sync_playwright
    SORTIE_HTML.write_text(html(), encoding="utf-8")
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(channel="chromium")   # vrai Chromium (largeurs de texte de Chrome)
        except Exception:
            b = p.chromium.launch()
        pg = b.new_page()
        pg.goto(SORTIE_HTML.as_uri()); pg.wait_for_timeout(500)
        pg.pdf(path=str(SORTIE_PDF), width="297mm", height="210mm", print_background=True, prefer_css_page_size=True)
        b.close()
    print("écrit :", SORTIE_PDF)
