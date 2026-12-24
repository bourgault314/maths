"""Les images de lancement de Mon espace (24/12/2026), pour l'icône de l'iPhone et de l'iPad.

Sans elles, l'écran reste blanc entre le toucher de l'icône et la première
page. Apple veut UN PNG exact par taille d'écran ; la liste est aussi dans
_serveur/public/index.php (LANCEMENT) : un nouveau téléphone = une ligne ici,
la même là-bas, puis `python3 _serveur/outils/images-lancement.py`.
"""
from pathlib import Path
from PIL import Image

PUBLIC = Path(__file__).resolve().parent.parent / "public"
FOND = (246, 248, 251)  # le fond de l'écran du code (--page), qui arrive ensuite
COTE = 112              # le M, en points
IPHONES = [(375, 667, 2), (375, 812, 3), (390, 844, 3), (393, 852, 3), (402, 874, 3), (414, 896, 2),
           (414, 896, 3), (420, 912, 3), (428, 926, 3), (430, 932, 3), (440, 956, 3)]
IPADS = [(744, 1133, 2), (768, 1024, 2), (810, 1080, 2), (820, 1180, 2), (834, 1112, 2), (834, 1194, 2),
         (834, 1210, 2), (1024, 1366, 2), (1032, 1376, 2)]

icone = Image.open(PUBLIC / "icone-512.png").convert("RGBA")
dossier = PUBLIC / "images" / "lancement"
dossier.mkdir(parents=True, exist_ok=True)
for l, h, r in [*IPHONES, *IPADS, *((h, l, r) for l, h, r in IPADS)]:
    image = Image.new("RGB", (l * r, h * r), FOND)
    m = icone.resize((COTE * r, COTE * r), Image.LANCZOS)
    image.paste(m, ((l - COTE) * r // 2, (h - COTE) * r // 2), m)
    image.quantize(128).save(dossier / f"{l * r}x{h * r}.png", optimize=True)
