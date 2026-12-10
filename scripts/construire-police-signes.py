# Police « SignesNets » de Défi calcul (lot « retouches », v24, 10/12/2026) :
# un seul signe, ÷ (U+00F7), dessiné net — une barre et deux points ronds
# bien écartés —, pour qu’il ne ressemble plus au +. Lancer depuis la racine :
#   python3 scripts/construire-police-signes.py   (il faut fonttools et brotli)
import sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
K = 0.5523
def rond(pen, cx, cy, r):
    pen.moveTo((cx + r, cy))
    pen.curveTo((cx + r, cy + K*r), (cx + K*r, cy + r), (cx, cy + r))
    pen.curveTo((cx - K*r, cy + r), (cx - r, cy + K*r), (cx - r, cy))
    pen.curveTo((cx - r, cy - K*r), (cx - K*r, cy - r), (cx, cy - r))
    pen.curveTo((cx + K*r, cy - r), (cx + r, cy - K*r), (cx + r, cy))
    pen.closePath()
def barre(pen, x0, x1, y, e):
    # coins arrondis (rayon e/2), sens inverse des aiguilles comme les ronds
    r = e / 2
    pen.moveTo((x1 - r, y - r))
    pen.curveTo((x1 - r + K*r, y - r), (x1, y - K*r), (x1, y))
    pen.curveTo((x1, y + K*r), (x1 - r + K*r, y + r), (x1 - r, y + r))
    pen.lineTo((x0 + r, y + r))
    pen.curveTo((x0 + r - K*r, y + r), (x0, y + K*r), (x0, y))
    pen.curveTo((x0, y - K*r), (x0 + r - K*r, y - r), (x0 + r, y - r))
    pen.closePath()
def police(nom_style, poids, epais, r, sortie):
    upm, av, axe, ecart = 1000, 680, 290, 262
    fb = FontBuilder(upm, isTTF=True)
    fb.setupGlyphOrder([".notdef", "divide"])
    fb.setupCharacterMap({0xF7: "divide"})
    vide = TTGlyphPen(None).glyph()
    p = TTGlyphPen(None); q = Cu2QuPen(p, 1.0, reverse_direction=True)
    barre(q, 80, av - 80, axe, epais)
    rond(q, av / 2, axe + ecart, r)
    rond(q, av / 2, axe - ecart, r)
    fb.setupGlyf({".notdef": vide, "divide": p.glyph()})
    fb.setupHorizontalMetrics({".notdef": (500, 0), "divide": (av, 80)})
    fb.setupHorizontalHeader(ascent=950, descent=-250)
    fb.setupNameTable({"familyName": "SignesNets", "styleName": nom_style, "copyright": "Défi calcul (maths&go), 2026. Domaine public / CC0."})
    fb.setupOS2(sTypoAscender=950, sTypoDescender=-250, usWinAscent=950, usWinDescent=250, usWeightClass=poids)
    fb.setupPost(); fb.setupHead(unitsPerEm=upm, created=3_848_000_000, modified=3_848_000_000)
    fb.font.flavor = "woff2"
    fb.save(sortie)
dossier = sys.argv[1] if len(sys.argv) > 1 else "assets/fonts"
police("Regular", 400, 74, 74, f"{dossier}/SignesNets-Regular.woff2")
police("Bold", 800, 108, 96, f"{dossier}/SignesNets-Bold.woff2")
print("ok")
