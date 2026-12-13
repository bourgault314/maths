#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Régénère les livrets « Petit SPLAT! » (8 pages) à partir du site lui-même.

    python3 render.py                 (les trois livrets, et leurs trois livrets de correction)
    python3 render.py avance          (un seul, et sa correction)
    python3 render.py --qr expert     (en refabriquant d'abord ses QR codes)
    python3 render.py --correction    (seulement les livrets corrigés)
    python3 render.py --eleve         (seulement les livrets de l'élève)

Produit, à la racine du dépôt :
    outils/livret_petit_splat.pdf             8 pages A4, ordre de lecture   (Monde 1, jusqu'à 20)
    outils/livret_petit_splat_a_plier.pdf     4 pages A3 paysage, imposées
    outils/livret_petit_splat_avance.pdf      idem, niveau Avancé (21 à 50)
    outils/livret_petit_splat_avance_a_plier.pdf
    outils/livret_petit_splat_expert.pdf      idem, niveau Expert (51 à 100)
    outils/livret_petit_splat_expert_a_plier.pdf
et, pour chacun, son livret corrigé (lot K1, 20/09/2026 ; « pour tous » depuis le 23/09/2026) :
    outils/livret_petit_splat_correction.pdf            8 pages A4, ordre de lecture
    outils/livret_petit_splat_correction_a_plier.pdf    4 pages A3 paysage, imposées
    (idem …_avance_correction… et …_expert_correction…)

Les 6 fiches ne sont PAS redessinées ici : elles sont rendues par l'outil du site
(outils/splat_tache_barre.html, mode support=print) avec des graines fixes. Le QR
code est injecté dans le bandeau de consigne juste avant l'impression ; les logos de
l'outil sont retirés et le numéro de page est posé au même moment (lot 3 de la relecture du
monde 1, 26/09/2026 — voir JS_SANS_LOGO ; les numéros de page, ajoutés au même lot, sont retirés
depuis le 26/09/2026 au soir). Couverture
et dos sont les deux HTML de ce dossier ; pour les niveaux Avancé et Expert, leurs
textes variables et l'exemple de couverture sont injectés au rendu (voir NIVEAUX).

LIVRET DE CORRECTION (lot K1, 20/09/2026) — le même livret, mêmes 8 pages, même
pliage, mêmes cartes : l'outil est appelé avec correction=1&rv=0 (il rend l'énoncé
PUIS sa correction), on remet sur la page de correction le cadre de consigne de
l'énoncé (les cartes tombent exactement à la même place que sur la fiche de l'élève),
on retire l'énoncé, et la boîte du QR dit « Je rejoue ces cartes en ligne ». La
couverture reçoit un bandeau rouge sombre « Correction » et « Livret corrigé » à la place
de Prénom / Classe ; le dos ne change pas. Le corrigé peut être donné aux élèves (Claire,
23/09/2026, comme les livrets de l'Enquête) : il ne dit « professeur » nulle part.

CHOIX DES GRAINES (28-29/09/2026) — ne pas en changer sans refaire le tri.
Les graines des trois livrets (Monde 1, Avancé, Expert) ont été retriées sur le LIVRET
ENTIER, parmi environ 640 000 tirages rejoués dans l'outil, avec les règles fixées par
Gwenaël le 28/09 (1 à 8) et le 29/09 (9). Une carte = total, jetons posés, taches, jetons
par tache ; « complète » ou « dessine ».
  1. aucune carte identique dans le livret (une carte à compléter et une carte à dessiner
     avec les mêmes nombres ne sont pas un doublon), pas de carte « à l'envers » sur une
     fiche (12 = 2 × 6 et 12 = 6 × 2 ; 12 = 4 + 8 et 12 = 8 + 4) ;
  2. une même division (jetons cachés ÷ taches) jamais deux fois sur une fiche, au plus
     2 fois dans le livret — seule exception, la fiche 4 du Monde 1 : 12 cartes à deux
     taches pour 10 divisions possibles jusqu'à 20, deux répétitions sont inévitables ;
  3. fiches « dessine » (2, 3, 6) : 1 ou 2 cartes « rien à dessiner » (tout est sous
     les taches) ;
  4. fiches « complète » (1, 3, 4, 5) : 1 ou 2 cartes « tout est caché » (aucun jeton
     sur le plateau), dont une à plusieurs taches aux fiches 4 et 5 ;
  5. au plus une réponse 1 par fiche (une tache qui ne cache qu'un jeton : intéressante
     en soi, on ne l'évite pas), jamais de total 1 ; le 69 est permis ;
  6. Avancé et Expert : aucune carte à 20 ou moins ; Expert : au moins 9 cartes sur 12
     au-dessus de 50 sur chaque fiche ;
  7. au plus 15 jetons à dessiner sur une carte ;
  8. une seule réponse possible d'après la FICHE IMPRIMÉE, lue comme un élève (et celle du
     corrigé), jetons qui ne se chevauchent pas, ni mordus par une tache ou la pastille ;
  9. une même réponse au plus 3 fois sur une fiche, jamais sur 3 cartes de suite.
Contrôle, à relancer après toute évolution de l'outil ou de ces graines :
    python3 verifier_graines.py            (rejoue les 18 fiches dans Chromium, règles 1 à 9,
                                           liste des cartes de l'univers, QR à jour)
Les graines du Monde 1 sont AUSSI celles des étapes m1e1 à m1e6 de outils/splat_univers.html
(adresses j: et f:, et la liste eqs des 12 cartes) : changer l'une, c'est changer l'autre.
Graines d'avant le 30/09/2026 (celles des livrets déjà imprimés, que leurs QR rejouent) :
    Monde 1 441132 929356 302672 514457 727304 514457 · Avancé 510115 715819 716087 109324
    868655 849499 · Expert 892863 662792 520986 948274 830408 354581.

Dépendances : playwright (chromium), pikepdf, qrcode[pil]. qpdf si disponible.
"""
import asyncio, http.server, socketserver, threading, functools, os, sys, json
from pathlib import Path
from urllib.parse import quote

ICI = Path(__file__).resolve().parent
RACINE = ICI.parent.parent                      # racine du dépôt
BASE_WEB = "/_sources/livret-petit-splat"
PORT = 8123
SITE = "https://mathsgo.re"

# Fiches 4 et 5 (plusieurs taches) : l'option « Espace sous le schéma » de l'outil (espace=1).
# Relecture du monde 1, lot 4 (26/09/2026). Ses mots : « surtout pas imposer l'accolade…
# j'ai juste besoin d'un peu d'espace en dessous ». Une bande vide de 7,5 mm sous chaque
# schéma, pour écrire un calcul intermédiaire ; le dessin est refait par la table de dessin
# de l'outil sur toute la largeur de la case, taches et jetons à leur taille imprimée. Les
# cartes (les nombres) restent celles des graines : le tirage ne change pas. Même option sur
# le livret corrigé : les cartes restent à la même place que sur la fiche de l'élève.

# Les 6 étapes du monde 1, telles que définies dans outils/splat_univers.html (MONDES[0]).
# splats / exercise ne changent jamais d'un niveau à l'autre : c'est la MÊME progression,
# seule la cible (et donc la graine) change.
FICHES = [
    dict(n=1, t="Complète le schéma",  splats="1",   ex="find_hidden"),
    dict(n=2, t="Dessine les jetons",  splats="1",   ex="construct"),
    dict(n=3, t="Mélange !",           splats="1",   ex="mix"),
    dict(n=4, t="Deux taches",         splats="2",   ex="find_hidden", espace=True),
    dict(n=5, t="Plein de taches !",   splats="mix", ex="find_hidden", espace=True),
    dict(n=6, t="Dessine en expert",   splats="mix", ex="construct"),
]

# LIVRETS « JE FAIS LE SCHÉMA EN BARRES » (26/09/2026, idée de Gwenaël, décisions par
# questions à choix). Trois livrets de plus pour le monde 1 (jusqu'à 20, 50 et 100 jetons), de
# nouvelles séries où l'élève fait lui-même le schéma en barres, puis écrit « ? = … » :
# « Schéma à tracer » (diagram=draw) et la bande sous le schéma (espace=1) sur les 6 fiches,
# toutes « complète le schéma » (une carte « dessine les jetons » n'aurait plus rien à montrer
# sans son schéma). 9 cartes par fiche (grid=3x3), le dessin RESSERRÉ : toute la place gagnée
# va à la zone vide où l'élève fait son schéma (presque deux fois la hauteur des 12 cartes) ;
# un schéma imprimé (exemple, schéma donné, corrigé) garde sa taille habituelle. Choix de
# Gwenaël sur planches, 26/09/2026 (8 cartes : trop larges ; 12 : trop peu de place).
# Sous chaque carte à faire, « ? = …… » est imprimé (reponse=1).
# L'ordre (« contraste tôt ») : une tache ; deux taches, dont 3 cartes sur 9 SANS jetons posés
# (n × ? = total à côté de a + n × ? = total, sur la même page : « quand rien n'est dessiné,
# c'est qu'il n'y en a pas ») ; de 2 à 4 taches, 3 sans jetons ; puis trois fiches de mélange
# avec 2 cartes sur 9 sans jetons, la première de 2 à 4 taches (splats=mix4), les deux
# dernières de 2 à 6. Aucune phrase en plus dans les consignes : la règle du livret est écrite
# une fois, sur la couverture (COUV_DESSIN).
# 26/09/2026 au soir (Gwenaël : 4 sur 9, « c'est un petit peu trop ») : 3 cartes sur 9 sans jetons
# aux fiches 2 et 3 — à la fiche 2, l'exemple et un des deux schémas donnés en font partie —, et de
# nouvelles graines pour ces deux fiches, dans les 3 niveaux (mêmes règles de tri).
# Fiches 1 et 2 : un guidage qui s'efface (idée de Gwenaël) — la 1re carte est un EXEMPLE
# résolu (exemple=1 : schéma avec « ? » dans les cases et « ? = 7 »), les 2 suivantes ont leur
# schéma DONNÉ, l'élève trouve seulement « ? = … » (donne=2), puis 6 cartes à faire en entier.
# À la fiche 2, l'exemple est une carte SANS jeton posé (la nouveauté), et des deux schémas
# donnés, l'un a des jetons, l'autre pas (graines choisies pour cela).
# parcours : chaque fiche valide l'étoile de l'étape du monde 1 qui lui ressemble le plus.
_F = dict(ex="find_hidden", espace=True, dessin=True, grid="3x3")
FICHES_DESSIN = [
    dict(n=1, t="Une tache",         splats="1",    **_F, guide=True, parcours="m1e1"),
    dict(n=2, t="Deux taches",       splats="2",    **_F, sansjetons=3, guide=True, parcours="m1e4"),
    dict(n=3, t="De 2 à 4 taches",   splats="mix4", **_F, sansjetons=3, parcours="m1e5"),
    dict(n=4, t="Mélange !",         splats="mix4", **_F, sansjetons=2, parcours="m1e5"),
    dict(n=5, t="Encore du mélange", splats="mix",  **_F, sansjetons=2, parcours="m1e5"),
    dict(n=6, t="Le grand mélange",  splats="mix",  **_F, sansjetons=2, parcours="m1e5"),
]

# La couverture : « Comment ça marche ? » montre ce que l'élève fait sous chaque carte (idée de
# Gwenaël, 26/09/2026). « Je fais le schéma en barres » et pas « je dessine » : dans les autres
# livrets, l'élève dessinait des JETONS (fiches « Dessine les jetons »).
# Retour de Gwenaël (26/09 au soir) : « Dans ce livret, tu ne dessines jamais de jetons » (valable
# pour tout le livret, pas pour une carte), et pas de crayon devant une phrase qui dit de ne PAS
# dessiner : « ATTENTION ! » dans un cadre noir, lisible imprimé en noir et blanc (choix B).
REGLE_DESSIN = ('<b class="attention">ATTENTION&nbsp;!</b> Dans ce livret, tu ne dessines '
                "<b>jamais de jetons</b>. Quand aucun jeton n'est posé autour "
                "des taches, ils sont tous cachés dessous.")
COUV_DESSIN = dict(
    intro="Sous chaque carte, <b>fais le schéma en barres</b>, puis écris ta réponse&nbsp;: <b>?&nbsp;=&nbsp;…</b>",
    titres=["Avec des jetons posés", "Sans jeton posé"],
    regle=REGLE_DESSIN)

def fiches_de(niv):
    return niv.get("fiches", FICHES)

def reglages(f):
    """Les réglages de la fiche qui changent les cartes ou leur dessin, communs à la fiche
    imprimée et à son QR (sauf diagram=draw, qui ne concerne que le papier)."""
    return ((f"&grid={f['grid']}" if f.get("grid") else "")
            + ("&espace=1" if f.get("espace") else "")
            + (f"&jetons={f['jetons']}" if f.get("jetons") else "")
            + (f"&sansjetons={f['sansjetons']}" if f.get("sansjetons") else "")
            # « On cherche » (Petit SPLAT! cycle 2, lot C, 10/12/2026) : écrit seulement hors
            # « une partie », comme l'outil — les adresses des six autres livrets ne bougent pas.
            + (f"&cherche={f['cherche']}" if f.get("cherche") not in (None, "partie") else ""))

def niveau_url(target, splats, exercise="mix"):
    return f"{SITE}/splat/petit/?support=eleve&problem=classic&target={target}&splats={splats}&exercise={exercise}"

NIVEAUX = {
    # --------------------------------------------------------------- Monde 1
    "normal": dict(
        target=20,
        sortie="livret_petit_splat",
        qr="qr",
        graines={1:"201490", 2:"203592", 3:"211295", 4:"347458", 5:"305618", 6:"458563"},
        sur=None, accroche=None, exemple=None,      # couverture d'origine, on n'y touche pas
        dos=[("Facile", "Une seule tache, comme les fiches 1 à 3.",   niveau_url(20, "1"),   "niveau-facile.png"),
             ("Normal", "De 2 à 6 taches, comme les fiches 4 à 6.",   niveau_url(20, "mix"), "niveau-normal.png"),
             ("Avancé", "De 2 à 6 taches, jusqu'à 50 jetons.",        niveau_url(50, "mix"), "niveau-avance.png"),
             ("Expert", "De 2 à 6 taches, jusqu'à 100 jetons&nbsp;!", niveau_url(100,"mix"), "niveau-expert.png")],
    ),
    # --------------------------------------------------------------- 21 à 50
    "avance": dict(
        target=50,
        sortie="livret_petit_splat_avance",
        qr="qr/avance",
        graines={1:"204001", 2:"210929", 3:"206748", 4:"308189", 5:"201637", 6:"308504"},
        sur="Mon livret · Monde 1 · Avancé",
        accroche="Le tout, les parties…<br>et jusqu'à 50 jetons&nbsp;!",
        # lot K1-bis (20/09/2026) : 40 = 20 + 2 x 10 — on compte les jetons cachés
        # (10 par tache au lieu de 15), et c'est le plus gros total possible dans la
        # tranche en gardant les jetons cachés séparés.
        exemple=dict(splats="2", vis=(20, 20), hp=(10, 10), total=40),
        dos=[("Une tache",        "Une seule tache, jusqu'à 50 jetons — comme les fiches 1 à 3.", niveau_url(50, "1"),   "niveau-1.png"),
             ("Plein de taches",  "De 2 à 6 taches, jusqu'à 50 jetons — comme les fiches 4 à 6.", niveau_url(50, "mix"), "niveau-2.png"),
             ("Expert · 1 tache", "Une seule tache, jusqu'à 100 jetons.",                         niveau_url(100,"1"),   "niveau-3.png"),
             ("Expert · 2 à 6 taches", "De 2 à 6 taches, jusqu'à 100 jetons&nbsp;!",                   niveau_url(100,"mix"), "niveau-4.png")],
    ),
    # -------------------------------------------------------------- 51 à 100
    "expert": dict(
        target=100,
        sortie="livret_petit_splat_expert",
        qr="qr/expert",
        graines={1:"892863", 2:"205335", 3:"205217", 4:"201852", 5:"830408", 6:"204313"},
        sur="Mon livret · Monde 1 · Expert",
        accroche="Le tout, les parties…<br>et jusqu'à 100 jetons&nbsp;!",
        # lot K1-bis (20/09/2026) : 60 = 20 + 4 x 10 — on compte les jetons cachés (10 par
        # tache au lieu de 34). Il faut 4 taches pour rester au-dessus de 51 avec 10 cachés :
        # les cases du schéma tombent alors à 48 px et la mini-tache (36 px avec sa marge)
        # n'a plus de place à gauche du nombre — voir la règle des 4 cases dans JS_COUV.
        exemple=dict(splats="4", vis=(20, 20), hp=(10, 10), total=60),
        dos=[("Une tache",         "Une seule tache, jusqu'à 100 jetons — comme les fiches 1 à 3.", niveau_url(100,"1"),   "niveau-1.png"),
             ("Plein de taches",   "De 2 à 6 taches, jusqu'à 100 jetons — comme les fiches 4 à 6.", niveau_url(100,"mix"), "niveau-2.png"),
             ("Réviser · 1 tache", "Une seule tache, jusqu'à 50 jetons.",                           niveau_url(50, "1"),   "niveau-3.png"),
             ("Réviser · 2 à 6 taches", "De 2 à 6 taches, jusqu'à 50 jetons.",                           niveau_url(50, "mix"), "niveau-4.png")],
    ),
}

# Les trois livrets « je dessine le schéma » : mêmes niveaux, mêmes dos (les QR « Encore des
# cartes » et « La suite du voyage » ne changent pas), nouvelles séries. Les graines ont été
# choisies le 26/09/2026 parmi des milliers de tirages (règles du tri du 17/09 des livrets
# d'origine : plancher du niveau, pas deux cartes identiques, au plus une carte à 1 jeton par
# tache), avec, en plus : la fiche 1 a des jetons posés sur les 9 cartes (sa 1re, l'exemple : au moins
# 2 posés et 3 cachés) ; les fiches 2 et 3 ont exactement 3 cartes sans jetons (à la fiche 2 :
# l'exemple en est une, et des deux schémas donnés, l'un a des jetons, l'autre pas ; les 3
# cartes guidées cachent au moins 2 jetons par tache), les fiches 4 à 6 exactement 2 ; les
# fiches 3 et 4 ont des
# cartes à 2, 3 et 4 taches ; les fiches 5 et 6 au moins 4 nombres de taches différents ;
# aucun 69 (total, jetons posés ou cachés) ; plancher 4 pour le livret de base.
# NOUVEAU TRI (28/09/2026) — à l'impression, Gwenaël a trouvé des cartes en double (8 et 4
# taches aux fiches 4 et 5) et des divisions qui revenaient sans arrêt (4 ÷ 2 six fois dans le
# livret Monde 1). Ses choix, par questions à choix : sur le LIVRET ENTIER, aucune carte
# identique, et une même division (jetons cachés ÷ taches) au plus 2 fois, jamais deux fois sur
# la même fiche. Jusqu'à 20, c'était intenable (9 divisions à deux taches, la fiche 2 les prend
# toutes) : son idée, le livret Monde 1 monte à 30 jetons, mais au plus 12 jetons POSÉS par
# carte (ceux que l'élève compte). L'outil accepte target=30 depuis l'adresse (option cachée du
# menu). Les exemples de couverture restent tirés comme à 20 (dessin.target). Graines changées :
# les 6 du Monde 1, les fiches 2, 3, 4, 6 de l'Avancé, 4 et 5 de l'Expert. Vérification :
# python3 tri_graines_dessin.py (rejoue chaque fiche dans Chromium et contrôle toutes les règles).
_DESSIN = dict(fiches=FICHES_DESSIN)
NIVEAUX["dessin"] = dict(NIVEAUX["normal"], **_DESSIN, target=30,
    sortie="livret_petit_splat_dessin", qr="qr/dessin",
    graines={1:"213000743", 2:"223033740", 3:"233013499", 4:"243014277", 5:"253010552", 6:"263002433"},
    sur="Mon livret · Monde 1<br>Je fais le schéma en barres",
    dessin=dict(COUV_DESSIN, target=20, profils=[dict(splats="1", vis=[9, 12], hp=[6, 9], tot=[15, 20]), dict(splats="3", vis=0, hp=[5, 5], tot=[15, 15])]),
    dos=[("Facile", "Une seule tache, jusqu'à 20 jetons.",   niveau_url(20, "1"),   "niveau-facile.png"),
         ("Normal", "De 2 à 6 taches, jusqu'à 20 jetons.",   niveau_url(20, "mix"), "niveau-normal.png"),
         ("Avancé", "De 2 à 6 taches, jusqu'à 50 jetons.",   niveau_url(50, "mix"), "niveau-avance.png"),
         ("Expert", "De 2 à 6 taches, jusqu'à 100 jetons&nbsp;!", niveau_url(100,"mix"), "niveau-expert.png")],
    accroche="Le tout, les parties…<br>et jusqu'à 30 jetons&nbsp;!")
NIVEAUX["dessin_avance"] = dict(NIVEAUX["avance"], **_DESSIN,
    sortie="livret_petit_splat_dessin_avance", qr="qr/dessin-avance",
    graines={1:"21420011", 2:"224914618", 3:"234910865", 4:"244914806", 5:"25420031", 6:"264913653"},
    sur="Mon livret · Monde 1 · Avancé<br>Je fais le schéma en barres",
    dessin=dict(COUV_DESSIN, profils=[dict(splats="2", vis=[15, 20], hp=[8, 12], tot=[36, 44]), dict(splats="3", vis=0, hp=[12, 14], tot=[36, 42])]),
    dos=[("Une tache",        "Une seule tache, jusqu'à 50 jetons.",   niveau_url(50, "1"),   "niveau-1.png"),
         ("Plein de taches",  "De 2 à 6 taches, jusqu'à 50 jetons.",   niveau_url(50, "mix"), "niveau-2.png"),
         ("Expert · 1 tache", "Une seule tache, jusqu'à 100 jetons.",  niveau_url(100,"1"),   "niveau-3.png"),
         ("Expert · 2 à 6 taches", "De 2 à 6 taches, jusqu'à 100 jetons&nbsp;!", niveau_url(100,"mix"), "niveau-4.png")],)
NIVEAUX["dessin_expert"] = dict(NIVEAUX["expert"], **_DESSIN,
    sortie="livret_petit_splat_dessin_expert", qr="qr/dessin-expert",
    graines={1:"21531069", 2:"22533940", 3:"23530352", 4:"245911407", 5:"255904263", 6:"26530194"},
    sur="Mon livret · Monde 1 · Expert<br>Je fais le schéma en barres",
    dessin=dict(COUV_DESSIN, profils=[dict(splats="2", vis=[12, 20], hp=[20, 30], tot=[55, 80]), dict(splats="4", vis=0, hp=[15, 20], tot=[60, 80])]),
    dos=[("Une tache",         "Une seule tache, jusqu'à 100 jetons.",  niveau_url(100,"1"),   "niveau-1.png"),
         ("Plein de taches",   "De 2 à 6 taches, jusqu'à 100 jetons.",  niveau_url(100,"mix"), "niveau-2.png"),
         ("Réviser · 1 tache", "Une seule tache, jusqu'à 50 jetons.",   niveau_url(50, "1"),   "niveau-3.png"),
         ("Réviser · 2 à 6 taches", "De 2 à 6 taches, jusqu'à 50 jetons.", niveau_url(50, "mix"), "niveau-4.png")],)

# ---------------------------------------------------------------------------
# LIVRET « PETIT SPLAT! · CYCLE 2 » (lot C du chantier Petit SPLAT! cycle 2, 10/12/2026).
# Demande d'Hélène (plan maths, cycle 2) : chercher aussi le TOUT. Les six autres livrets ne
# bougent pas. Progression (brouillon de Gwenaël du 10/12, fiches 2 et 3 dans l'ordre proposé
# par Claude — le tout d'abord, la case grise reste remplie comme à la fiche 1) :
#   1 Tout se voit (les trois nombres, tache transparente), jusqu'à 10
#   2 Je cherche le tout, jusqu'à 10
#   3 Je cherche les jetons cachés, jusqu'à 10 (2 ou 3 compléments à 10)
#   4 Mélange le tout / les cachés, jusqu'à 20 (les 2 premières cartes ≤ 10, puis on monte)
#   5 Je dessine les jetons (total donné, ou je trouve le tout), jusqu'à 20
#   6 Grand mélange : compléter OU dessiner, le tout OU les cachés, jusqu'à 20
# 11/12/2026 (DECISIONS-livrets-cycle2.md + choix de Gwenaël) : « Deux taches » quitte le livret 1
# pour le livret 2 ; fiches 1, 2, 3, 5 gardent leurs graines ; 4 et 6 triées de nouveau.
# 9 cartes par fiche (3 rangées de 3, voir « 9 CARTES PAR FICHE » plus bas ; 8 cartes, grid=2x4, du 11 au
# 12/12/2026) ; PAS de jetons groupés par 5 (choix de Gwenaël du
# 10/12) ; au plus 10 jetons posés à compter ou à dessiner sur une carte : jusqu'à 20, les
# grands nombres sont sous la tache. Graines triées par tri_graines_cycle2.py (règles en tête).
# Pas de parcours= dans les QR : le livret n'a pas de monde sur la carte des mondes.
def niveau_url_c2(target, splats, exercise="find_hidden", cherche="melange"):
    return niveau_url(target, splats, exercise) + f"&cherche={cherche}"

# FICHES COMPOSÉES CARTE PAR CARTE (11/12/2026, après la PR #1426) : une fiche porte soit sa
# graine (graine="…", réglages communs), soit la LISTE de ses cartes (planche="10ct-3k.…", voir
# la grammaire dans outils/splat_tache_barre.html). Une fiche à planche n'a ni graine ni réglages
# de contenu dans ses adresses : chaque carte porte les siens. À 8 cartes (11/12), les fiches 1, 2, 3,
# 5, 6 gardaient les graines du 11/12 et la fiche 4 était composée ; à 9 cartes (12/12), seule la
# fiche 1 garde sa graine. UN CODE DE CARTE PUBLIÉ EST FIGÉ POUR TOUJOURS.
# 9 CARTES PAR FICHE (12/12/2026, décision de Gwenaël, étape 1 validée à midi : liste qui fait foi
# 9-cartes\cartes-9-cartes.txt). Une page a 4 rangées à 8 cartes comme à 12 : à 8, la carte s'élargissait
# sans grandir (schémas trop larges ou trop étroits, case du total loin du dessin, dessin REFAIT sur les
# fiches à deux taches). À 9 (3 × 3), la case reste assez haute : la feuille garde le dessin d'origine,
# celui de la projection et de l'écran du QR. Fiche 1 : sa graine, grid=3x3 (les 8 premières cartes ne
# bougent pas, la 9e est celle de la graine). Fiches 2, 3, 5, 6 : la 9e carte de leur graine n'allait pas
# (carte à l'envers, rien à faire…) → composées carte par carte, mêmes nombres que les 8 cartes publiées,
# jetons replacés, 9e carte choisie. Fiche 4 : rangée 1 jusqu'à 10, rangées 2 et 3 jusqu'à 20.
# Graines du livret à 8 cartes (celles des livrets déjà imprimés, que leurs QR rejouent toujours) :
#   2104998 (grid=2x4) 2204637 2301184 · fiche 4 10ct-3k.10cp-1x.10cp-2.10ct-33.20cp-1q.20ct-87.20ct-2b.20cp-fi
#   · 2501788 26002660.
FICHES_CYCLE2 = [
    dict(n=1, t="Tout se voit",                  target=10, splats="1", ex="find_hidden", cherche="rien",    grid="3x3", graine="2104998"),
    dict(n=2, t="Je cherche le tout",            splats="1", ex="find_hidden",
         planche="10ct-1p.10ct-b.10ct-2n.10ct-31.10ct-v.10ct-3.10ct-1s.10ct-w.10ct-19"),
    dict(n=3, t="Je cherche les jetons cachés",  splats="1", ex="find_hidden",
         planche="10cp-2t.10cp-6.10cp-p.10cp-0.10cp-z.10cp-1t.10cp-2j.10cp-1.10cp-6v"),
    dict(n=4, t="Mélange !",                     splats="1", ex="find_hidden",
         planche="10ct-3k.10cp-1x.10ct-33.20cp-1q.20ct-87.20cp-2v.20cp-fi.20ct-2b.20ct-7y"),
    dict(n=5, t="Je dessine les jetons",         splats="1", ex="construct",
         planche="20dt-82.20dt-h.20dp-8n.20dp-9y.20dp-iv.20dt-y.20dt-5s.20dp-9.20dp-b1"),
    dict(n=6, t="Grand mélange !",               splats="1", ex="mix",
         planche="20dp-73.20cp-10.20dt-q.20ct-3.20cp-4c.20dp-xb.20dt-z.20ct-sb.20cp-15"),
]
NIVEAUX["cycle2"] = dict(
    target=20,                     # cible du livret ; chaque fiche a la sienne (target=10 ou 20)
    fiches=FICHES_CYCLE2,
    sortie="livret_petit_splat_cycle2",
    qr="qr/cycle2",
    sans_parcours=True,
    # pas de graines={…} : chaque fiche porte sa graine ou sa planche (FICHES_CYCLE2)
    sur="Mon livret 1 · Cycle 2",   # « 1 » ajouté le 11/12/2026 (choix de Gwenaël), avec le livret 2
    accroche="Le tout, les parties…<br>jusqu'à 20 jetons&nbsp;!",
    exemple=dict(splats="1", vis=(4, 6), hp=(3, 4), total=8, target=10),
    regle_couv="Sur certaines cartes, tu cherches les jetons <b>cachés</b>&nbsp;; sur d'autres, "
               "le nombre de jetons <b>en tout</b>.",
    dos=[("Jusqu'à 10",   "Une tache&nbsp;: le tout ou les jetons cachés.",      niveau_url_c2(10, "1"),   "niveau-1.png"),
         ("Jusqu'à 20",   "Une tache, jusqu'à 20 jetons.",                       niveau_url_c2(20, "1"),   "niveau-2.png"),
         ("Je dessine",   "Je dessine les jetons, jusqu'à 20.",                  niveau_url_c2(20, "1", "construct"), "niveau-3.png"),
         ("Grand mélange", "Je complète ou je dessine, jusqu'à 20.",            niveau_url_c2(20, "1", "mix"), "niveau-4.png")],
    dos_suite=("La suite du voyage",
               "Tu as fini ce livret&nbsp;? Passe au livret&nbsp;2&nbsp;: jusqu'à 20, jetons par paquets de 5, et deux taches."),
    lien_suite=f"{SITE}/outils/livrets_splat.html",   # le QR de « La suite » : la page des livrets
    dos_lex=[None, None,
             "La tache cache des jetons. Parfois, on cherche <b>combien elle en cache</b>&nbsp;; "
             "parfois, on cherche le <b>total</b>."],
)

def graine_de(niv, f):
    """La graine d'une fiche ordinaire : celle de la fiche (livret cycle 2), sinon celle du livret."""
    return f["graine"] if f.get("graine") else niv["graines"][f["n"]]

def contenu(niv, f, jeu=False):
    """Ce qui fixe les cartes d'une fiche. jeu=False : la fiche imprimée ; jeu=True : son QR et son lien
    « Projeter » (outils/livrets_splat.html).
    Fiche composée : la planche seule — c'est ce que l'outil met lui-même dans son QR. Sur la FEUILLE,
    + espace=1 (bande pour écrire sous le schéma, fiches 4 à 6 du livret 2). Depuis le passage à
    9 cartes (12/12/2026), espace=1 ne va plus dans le QR ni dans le lien « Projeter » : à 9 cartes la
    feuille garde le dessin d'origine (getSplatSvgBande, grille 3x3), alors qu'à l'écran espace=1 ferait
    REFAIRE le dessin à l'élève (eleveDessinBande). Sans lui, feuille, projection et écran du QR
    montrent le même dessin.
    Fiche ordinaire : les réglages + la graine, comme avant, mêmes adresses pour la feuille et le QR
    (les adresses des six autres livrets ne changent pas d'un caractère)."""
    if f.get("planche"):
        return f"&planche={f['planche']}" + ("&espace=1" if f.get("espace") and not jeu else "")
    return (f"&problem=classic&target={f.get('target', niv['target'])}"
            f"&splats={f['splats']}&exercise={f['ex']}&seed={graine_de(niv, f)}"
            + reglages(f))

def lien_projeter(niv, f):
    """Le lien « Projeter la fiche N » de outils/livrets_splat.html (livrets cycle 2) : les cartes du QR."""
    return "/splat/petit/?support=projeter" + contenu(niv, f, jeu=True)

# ---------------------------------------------------------------------------
# LIVRET 2 « PETIT SPLAT! · CYCLE 2 » (11/12/2026) — jusqu'à 20, jetons groupés par 5, puis deux
# taches (DECISIONS-livrets-cycle2.md). Les 6 fiches sont COMPOSÉES carte par carte : 48 codes
# validés par Gwenaël le 11/12/2026 au soir (liste et analyse : lot-C\livret2-a-valider.txt).
# 9 cartes par fiche depuis le 12/12/2026 (voir « 9 CARTES PAR FICHE » plus haut) : 47 cartes gardées,
# 7 nouvelles ; fiche 2 « rangée 1 le tout, rangée 2 les cachés, rangée 3 mélange » ; fiche 4 « 6 cartes
# sans jeton (doubles et moitiés) + 3 avec jetons » (20ct2g-dc sort). Planches à 8 cartes (livrets déjà
# imprimés) : 1 20crg-w.20crg-7t.20crg-9r.20crg-28.20crg-9j.20crg-2o.20crg-1w.20crg-1d
#   2 20ctg-78.20ctg-l6.20cpg-2.20cpg-2q.20cpg-22.20ctg-6z.20cpg-2z.20ctg-4l
#   3 20dt-5l.20dp-1c9.20dt-1j.20dp-102.20dp-2o.20dt-g6.20dp-bc.20dt-5b
#   4 20ct2n-0.20cp2n-3.20ct2n-4.20cp2n-0.20ct2g-22.20ct2g-dc.20ct2g-15.20ct2g-o
#   5 20cp2g-19.20ct2g-70.20cp2g-3r.20cp2g-2x.20ct2g-4g.20cp2g-r.20ct2g-i.20cp2g-1v
#   6 20cpg-4p.20ct-31.20dt-g3.20cp2g-j.20ct-1u.20dp-7y.20ct2-3e.20cp2g-1t
# Les paquets de 5 restent séparés (décision n° 6 annulée le 11/12) ; deux cartes en vrac au
# grand mélange (2 et 7), dont la 2, à côté de la 1 : 13 jetons groupés, puis 13 en vrac.
# Bande « espace sous le schéma » : fiches 4, 5 et 6 (règle du Monde 1 : plusieurs taches à compléter),
# sur la feuille seulement (pas dans le QR ni le lien « Projeter » : voir contenu()).
# Fiche 3 : « Tu peux dessiner les jetons par paquets de 5. » ajouté au rendu, sur le papier
# seulement (choix de Gwenaël du 11/12/2026 ; l'appli ne change pas).
# UN CODE DE CARTE PUBLIÉ EST FIGÉ POUR TOUJOURS.
FICHES_CYCLE2_L2 = [
    dict(n=1, t="Tout se voit", splats="1", ex="find_hidden",
         planche="20crg-w.20crg-7t.20crg-9r.20crg-28.20crg-9j.20crg-2o.20crg-1w.20crg-1d.20crg-4b"),
    # Bande « espace sous le schéma » (11/12/2026, 21 h 45, choix de Gwenaël) : la règle du Monde 1,
    # « plusieurs taches à compléter → bande » : fiches 4, 5 et 6 (les deux taches y sont aussi dessinées
    # plus grandes). Fiches 1, 2, 3 (une tache) : grand schéma.
    dict(n=2, t="Le tout ou les jetons cachés", splats="1", ex="find_hidden",
         planche="20ctg-1g.20ctg-78.20ctg-l6.20cpg-2.20cpg-2q.20cpg-22.20ctg-6z.20cpg-2z.20ctg-4l"),
    dict(n=3, t="Je dessine les jetons", splats="1", ex="construct",
         planche="20dt-5l.20dp-1c9.20dt-1j.20dp-102.20dp-2o.20dt-g6.20dp-bc.20dt-5b.20dp-hi",
         ajout_consigne="tu peux dessiner les jetons par paquets de 5."),
    dict(n=4, t="Deux taches : doubles et moitiés", splats="2", ex="find_hidden", espace=True,
         planche="20ct2n-0.20cp2n-3.20ct2n-4.20cp2n-0.20ct2n-3.20cp2n-4.20ct2g-22.20ct2g-15.20ct2g-o"),
    dict(n=5, t="Deux taches : les jetons cachés", splats="2", ex="find_hidden", espace=True,
         planche="20cp2g-19.20ct2g-70.20cp2g-3r.20cp2g-2x.20ct2g-4g.20cp2g-r.20ct2g-i.20cp2g-1v.20cp2g-6"),
    dict(n=6, t="Grand mélange !", splats="mix", ex="mix", espace=True,
         planche="20cpg-4p.20ct-31.20dt-g3.20cp2g-j.20ct-1u.20dp-7y.20ct2-3e.20cp2g-1t.20cp2n-b"),
]
def niveau_url_l2(splats, exercise="find_hidden", groupes=True):
    return (niveau_url(20, splats, exercise) + "&cherche=melange" + ("&groupes=5" if groupes else ""))
NIVEAUX["cycle2_livret2"] = dict(
    target=20,
    fiches=FICHES_CYCLE2_L2,
    sortie="livret_petit_splat_cycle2_livret2",
    qr="qr/cycle2-livret2",
    sans_parcours=True,
    sur="Mon livret 2 · Cycle 2",
    accroche="Jusqu'à 20&nbsp;: les paquets de 5,<br>puis deux taches&nbsp;!",
    exemple=dict(splats="2", vis=(5, 9), hp=(2, 4), total=13, target=20, groupes=True),
    regle_couv="Les jetons sont souvent rangés par <b>paquets de 5</b>&nbsp;: compte de 5 en 5&nbsp;!",
    dos=[("Jusqu'à 20",    "Une tache, jetons par paquets de 5.",       niveau_url_l2("1"),              "niveau-1.png"),
         ("Je dessine",    "Je dessine les jetons, jusqu'à 20.",        niveau_url_l2("1", "construct", False), "niveau-2.png"),
         ("Deux taches",   "Deux taches, jusqu'à 20 jetons.",           niveau_url_l2("2"),              "niveau-3.png"),
         ("Trois taches",  "Pour aller plus loin&nbsp;: trois taches.",  niveau_url_l2("3"),              "niveau-4.png")],
    dos_suite=("La suite du voyage",
               "Tu as fini ce livret&nbsp;? Passe au livret du Monde&nbsp;1&nbsp;: de 2 à 6 taches."),
    lien_suite=f"{SITE}/outils/livrets_splat.html",
    dos_lex=[None,
             "Les points bleus, ce sont les <b>jetons visibles</b>&nbsp;: on peut les compter, de 5 en 5.",
             "Quand il y a plusieurs taches, elles cachent <b>le même nombre</b> de jetons."],
)

def lien_jeu(niv, f):
    """Le QR d'une fiche ouvre EXACTEMENT les mêmes 12 cartes en ligne.
    parcours=m1eN est gardé pour les trois livrets : valider une fiche plus dure
    gagne l'étoile du monde 1 (décision du 17/09/2026)."""
    # Fiches 4 et 5 : espace=1, l'élève retrouve à l'écran le dessin de sa feuille (lot 4,
    # 26/09/2026, « même image par le QR ») ; les nombres, eux, sont ceux de la graine.
    # Livrets cycle 2 (9 cartes, 12/12/2026) : pas d'espace=1 dans le QR, voir contenu().
    return (f"{SITE}/splat/petit/?support=eleve"
            + contenu(niv, f, jeu=True)
            # le livret cycle 2 n'a pas de monde sur la carte des mondes : pas de parcours=
            + ("" if niv.get("sans_parcours") else f"&parcours={f.get('parcours', 'm1e' + str(f['n']))}"))

LIEN_UNIVERS = f"{SITE}/outils/splat_univers.html"

CSS_QR = """
.activity-instruction{display:flex !important;align-items:center;gap:5mm}
.qr-livret{margin-left:auto;display:flex;align-items:center;gap:3mm;flex:0 0 auto}
.qr-livret img{width:20mm;height:20mm;display:block}
.qr-livret .lib{text-align:right;font-size:11.5px;font-weight:900;color:#0f172a;line-height:1.25;white-space:nowrap}
.qr-livret .lib em{display:block;font-style:normal;font-weight:400;font-size:10.5px;color:#475569;margin-top:0.6mm}
"""

# Ce que dit la boîte du QR. Sur le livret corrigé, la phrase de l'élève n'a pas de
# sens : même boîte, même QR, même place, autre texte (option B, décision du 20/09/2026).
# 23/09/2026 : le corrigé est « pour tous » (il peut être donné aux élèves) — la boîte
# dit « Je rejoue / ces cartes / en ligne », comme les livrets de l'Enquête, et plus
# « (le QR de l'élève) ». Trois lignes courtes : la boîte reste moins large que celle de
# l'élève, la consigne passe à la ligne aux mêmes endroits.
QR_ELEVE = "J'ai terminé<br>ma fiche,<em>je rejoue en ligne</em>"
QR_PROF = "Je rejoue<br>ces cartes<em>en ligne</em>"

# Sur le livret corrigé, la boîte garde EXACTEMENT la largeur de celle de l'élève
# (23/09/2026) : son texte « Je rejoue / ces cartes / en ligne » est plus étroit, et une
# boîte plus étroite faisait passer la consigne (monde 1, fiches 4 à 6) ou le titre du
# bandeau (monde 2) à la ligne ailleurs que sur la fiche de l'élève. JS_QR pose donc
# d'abord le texte de l'élève (le gabarit), mesure sa largeur, puis écrit le texte du
# corrigé avec cette largeur minimale (aligné à droite, contre le QR, comme l'élève).
JS_QR = """([qr, lib, gabarit]) => {
  const ins=document.querySelector('.activity-instruction');
  if(!ins) return 'pas de bandeau de consigne';
  const txt=document.createElement('div'); txt.className='txt';
  while(ins.firstChild) txt.appendChild(ins.firstChild);
  ins.appendChild(txt);
  const box=document.createElement('div'); box.className='qr-livret';
  box.innerHTML='<div class="lib">'+(gabarit||lib)+'</div><img src="'+qr+'" alt="">';
  ins.appendChild(box);
  if(gabarit){
    const l=box.querySelector('.lib');
    const w=l.getBoundingClientRect().width;
    if(!(w>0)) return 'largeur du texte de l\\'élève introuvable';
    l.innerHTML=lib; l.style.minWidth=w+'px';
  }
  return 'ok';
}"""

# ---------------------------------------------------------------------------
# LIVRET DE CORRECTION. Avec correction=1&rv=0, l'outil rend deux pages par fiche :
# l'énoncé, puis sa correction (mêmes cartes, schémas remplis ; la tache s'éclaircit et
# laisse voir les jetons cachés, comme la correction que l'outil imprime — choix de Gwenaël
# du 13/12/2026 ; du 20/09 au 13/12/2026, elle restait noire). La page de
# correction de l'outil n'a PAS de cadre de consigne : ses cartes démarreraient 29,5 mm
# plus haut et seraient 7 mm plus grandes. On y remet donc le cadre de l'énoncé (même
# hauteur, puisque la boîte du QR garde sa taille) : chaque carte tombe exactement à la
# même place que sur la fiche de l'élève. Puis on retire l'énoncé.
JS_CORRIGE = """() => {
  const pages = [...document.querySelectorAll('.page')];
  if (pages.length !== 2) return pages.length + ' page(s), attendu : énoncé puis correction';
  const [enonce, corr] = pages;
  const st = corr.querySelector('.activity-subtitle');
  if (!st || !/Correction$/.test(st.textContent)) return 'la seconde page n\\'est pas la correction';
  const ins = enonce.querySelector('.activity-instruction');
  const grille = corr.querySelector('.grid');
  if (!ins || !grille) return 'cadre de consigne ou grille introuvable';
  grille.before(ins);
  enonce.remove();
  return 'ok';
}"""

# La couverture du livret corrigé : un bandeau « Correction » en haut, et « Livret
# corrigé » à la place de la ligne Prénom / Classe (décision du 20/09/2026, rouge sombre ;
# textes « pour tous » du 23/09/2026 — plus de « professeur »).
# Le bandeau fait 14 mm : les 4 premiers ne s'impriment pas sur la plupart
# des imprimantes, le texte est donc centré sur les 10 mm qui s'impriment. En noir et
# blanc, le rouge devient gris foncé et le texte blanc reste lisible.
PROF = dict(bandeau="Correction", ligne="Livret corrigé")
CSS_PROF = """
.bandeau-prof{flex:0 0 14mm;box-sizing:border-box;padding-top:4mm;display:flex;align-items:center;justify-content:center;
  background:#b91c1c;color:#fff;font-size:16px;font-weight:700;text-transform:uppercase;letter-spacing:3px}
.ident .champ.prof{flex:1;padding:3.5mm 4mm;text-align:center}
.ident .champ.prof span{font-size:17px;color:#063b7a}
"""

# ---------------------------------------------------------------------------
# L'exemple expliqué de la couverture est DESSINÉ PAR L'OUTIL LUI-MÊME : on tire
# des cartes jusqu'à en trouver une au profil demandé, puis on récupère son SVG
# (getSplatSvg avec les jetons cachés). L'exemple d'un livret ressemble donc
# exactement aux cartes de ses fiches — plusieurs taches comprises.
# Le pied des 6 fiches est écrit par l'outil ("mathsgo.re/splat/petit"), qui est la
# bonne adresse pour une fiche imprimée depuis le générateur — mais pas pour un livret :
# /splat/petit ouvre le générateur, alors que /splat ouvre la collection SPLAT du
# catalogue, où se trouvent les livrets, l'univers et tous les autres Splat. On repointe
# donc le pied des 8 pages du livret vers /splat (décision du 18/09/2026).
PIED_LIVRET = "mathsgo.re/splat · CC BY-NC-SA 4.0"
PIED_CORRECTION = PIED_LIVRET + " · correction"

# Une ligne de plus dans la consigne, sur le papier seulement (livret 2 cycle 2, fiche 3).
JS_AJOUT_CONSIGNE = """(t) => {
  const ins = document.querySelector('.activity-instruction');
  if (!ins) return 'pas de bandeau de consigne';
  const l = ins.querySelectorAll('.activity-instruction-line');
  if (!l.length) return 'pas de ligne de consigne';
  const d = document.createElement('div'); d.className = 'activity-instruction-line'; d.textContent = '- ' + t;
  l[l.length - 1].after(d);
  return 'ok';
}"""

JS_PIED = """(texte) => {
  const f = document.querySelector('.activity-footer');
  if (!f) return 'pas de pied de page';
  f.innerText = texte;
  return 'ok';
}"""

# ---------------------------------------------------------------------------
# RELECTURE DU MONDE 1, LOT 3 (26/09/2026) — décisions de Gwenaël, par questions à choix.
# 1. Plus AUCUN logo sur les pages-fiches du livret (ni IREMI ni maths&go) : on retire le
#    bloc .activity-logos AU RENDU, jamais dans l'outil (une fiche imprimée depuis le
#    générateur garde ses deux logos). Le QR reste où il était, dans le cadre de consigne
#    (réponse A) : 20 mm, et les cartes ne bougent pas d'un millimètre — le bandeau garde
#    ses 16 mm, seul son côté droit se vide.
# 2. (Retiré le 26/09/2026 au soir, relecture du monde 2.) Les pages 2 à 7 ont porté « page N » au coin
#    extérieur du bas (lot 3, réponse D3). Gwenaël : ça fait doublon avec le numéro de fiche du
#    bandeau — et au monde 1, où une fiche tient sur une page, « page 3 » tombait sur la fiche 2.
JS_SANS_LOGO = """() => {
  const l = document.querySelectorAll('.activity-logos');
  if (l.length !== 1) return l.length + ' bloc(s) de logos, attendu : 1';
  l[0].remove();
  return 'ok';
}"""

# LES LOGOS DU PDF « PAGE PAR PAGE » (04/10/2026, décision de Gwenaël par question à choix) :
# un collègue qui imprime une seule fiche du PDF page par page n'a pas le dos, où sont les
# logos. Chaque fiche de ce PDF garde donc le logo de l'IREMI dans son bandeau — l'IREMI
# SEUL : maths&go est déjà au pied de chaque page (mathsgo.re/splat). Le livret à plier ne
# change pas (aucun logo sur ses fiches, les logos au dos). Chaque fiche est donc rendue
# DEUX fois, avec les mêmes graines : sans logo (livret à plier) et avec l'IREMI (page par
# page) ; tests/livret-petit-splat-logos.mjs vérifie qu'elles ne diffèrent que par le bandeau.
JS_IREMI_SEUL = """() => {
  const l = document.querySelectorAll('.activity-logos');
  if (l.length !== 1) return l.length + ' bloc(s) de logos, attendu : 1';
  const mg = l[0].querySelectorAll('.activity-logo-maths'), ir = l[0].querySelectorAll('.activity-logo-irem');
  if (mg.length !== 1 || ir.length !== 1) return 'logos inattendus dans le bandeau';
  mg[0].remove();
  return 'ok';
}"""

JS_EXEMPLE = """([target, splatMode, visMin, visMax, hpMin, hpMax, totMin]) => {
  for (let essai = 0; essai < 8000; essai++) {
    currentRand = mulberry32(hashSeed('exemple-' + target + '-' + essai));
    const c = createItem('find_hidden', target, splatMode);
    if (c.visible < visMin || c.visible > visMax) continue;
    if (c.hiddenPerSplat < hpMin || c.hiddenPerSplat > hpMax) continue;
    if (c.total < totMin) continue;
    return {svg: getSplatSvg(c, true, false, true), total: c.total,
            visible: c.visible, n: c.numSplats, hp: c.hiddenPerSplat};
  }
  return null;
}"""

# Livret 2 cycle 2 (11/12/2026) : le même exemple, mais ses jetons visibles rangés par paquets
# de 5 comme sur les fiches (item.groupes5, réglage de dessin du lot B, le tirage ne change pas).
# Fonction à part : l'exemple des autres livrets passe toujours par JS_EXEMPLE, inchangé.
JS_EXEMPLE_GROUPES = JS_EXEMPLE.replace(
    "return {svg: getSplatSvg(c, true, false, true)",
    "if (c.visible > 0) c.groupes5 = true;\n    return {svg: getSplatSvg(c, true, false, true)")
assert JS_EXEMPLE_GROUPES != JS_EXEMPLE

# La règle des livrets « je dessine le schéma », sur la couverture, sous l'exemple : un
# trait pointillé, puis le texte en bleu foncé (lisible en noir et blanc).
CSS_REGLE = """
.expl .regle{margin:5mm 0 0;padding-top:3.5mm;border-top:1.4px dashed #94a3b8;font-size:13.5px;line-height:1.4;color:#1e3a5f}
.expl .regle b{font-weight:700}
.expl .regle .attention{display:inline-block;border:1.4px solid #0f172a;border-radius:4px;padding:0 1.6mm;margin-right:1.2mm;font-size:12.5px;letter-spacing:0.3px;color:#0f172a}
"""

# COUVERTURE DES LIVRETS « JE FAIS LE SCHÉMA EN BARRES » (26/09/2026, idée de Gwenaël) :
# « Comment ça marche ? » montre ce que l'élève fait sous chaque carte — il fait le schéma et
# écrit sa réponse « ? = … ». Deux exemples côte à côte, dessinés par l'outil lui-même :
# une carte avec jetons (plus petite : les élèves la connaissent), et une carte SANS jeton
# posé (« tu n'as aucun jeton à dessiner »). Puis la règle du livret.
JS_DEUX_EXEMPLES = """([target, profils]) => profils.map((p, k) => {
  for (let essai = 0; essai < 20000; essai++) {
    currentRand = mulberry32(hashSeed('exemple-dessin-' + k + '-' + target + '-' + essai));
    const c = createItem('find_hidden', target, p.splats);
    if (p.vis === 0) { c.total -= c.visible; c.visible = 0; c.dots = { arr: [], r: c.dots ? c.dots.r : 8 }; }
    else if (c.visible < p.vis[0] || c.visible > p.vis[1]) continue;
    if (c.hiddenPerSplat < p.hp[0] || c.hiddenPerSplat > p.hp[1]) continue;
    if (c.total < p.tot[0] || c.total > p.tot[1]) continue;
    if ([c.total, c.visible, c.hiddenPerSplat].includes(69)) continue;
    /* sur la couverture, le cadre du total est plus gros que sur une fiche : aucun jeton
       dans le coin haut-droit, sinon il touche le cadre */
    if ((c.dots && c.dots.arr || []).some(q => q.x > 190 && q.y < 85)) continue;
    return {svg: getSplatSvg(c, true, false, false), total: c.total, visible: c.visible,
            n: c.numSplats, hp: c.hiddenPerSplat};
  }
  return null;
})"""

CSS_DEUX_EXEMPLES = """
.expl .intro.dessin{margin:3mm 0 3.5mm}
/* les deux exemples chacun dans son cadre (choix 2 de Gwenaël, 26/09 au soir : « sépare mieux ») */
.duo{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.duo .ex{border:1.4px solid #94a3b8;border-radius:6px;padding:2.5mm 3mm 3mm}
.duo .ex .t{font-size:13px;font-weight:700;color:#334155;margin-bottom:1.8mm}
.duo .rang{display:flex;align-items:center;gap:2.5mm}
.duo .cp{position:relative;flex:0 0 35mm;border:1.4px solid #0f172a;border-radius:4px;padding:1.4mm;background:#fff}
.duo .cp .tot{position:absolute;top:1.6mm;right:1.6mm;border:1.5px solid #0f172a;border-radius:3px;padding:0.2mm 1.6mm;font-size:15px;font-weight:700;background:#fff}
.duo .cp svg{width:100%;height:auto;display:block}
.duo .fl{font-size:15px;color:#c2410c}
.duo .sp{flex:1;min-width:0}
.duo .sp .h{border:1.4px solid #0f172a;height:10mm;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700}
.duo .sp .b{display:flex}
.duo .sp .b div{border:1.4px solid #0f172a;border-top:none;height:10mm;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700;min-width:0}
.duo .sp .b div + div{border-left:none}
.duo .sp .b .v{color:#2563eb}
.duo .sp .b .c{background:#e2e8f0;color:#111827}
.duo .sp .rep{margin-top:3mm;text-align:left;font-size:18px;font-weight:700;color:#0f172a}
.duo .sp .rep span{border-bottom:1.4px dashed #64748b;padding:0 2mm}
"""

JS_COUV_DESSIN = """(d) => {
  const expl = document.querySelector('.expl');
  if (!expl) return 'pas de bloc « Comment ça marche ? »';
  const ex = (e, titre) => {
    const flexV = Math.max(e.visible, e.total * 0.05, 1), flexH = Math.max(e.hp, e.total * 0.05, 1);
    let bas = e.visible > 0 ? '<div class="v" style="flex:' + flexV + '">' + e.visible + '</div>' : '';
    for (let i = 0; i < e.n; i++) bas += '<div class="c" style="flex:' + flexH + '">?</div>';
    return '<div class="ex"><div class="t">' + titre + '</div><div class="rang">' +
      '<div class="cp"><span class="tot">' + e.total + '</span>' + e.svg + '</div><div class="fl">➜</div>' +
      '<div class="sp"><div class="h">' + e.total + '</div><div class="b">' + bas + '</div>' +
      '<div class="rep"><span>?&nbsp;=&nbsp;' + e.hp + '</span></div></div></div></div>';
  };
  expl.innerHTML = '<span class="chip">Comment ça marche&nbsp;?</span>' +
    '<div class="intro dessin">' + d.intro + '</div>' +
    '<div class="duo">' + ex(d.ex[0], d.titres[0]) + ex(d.ex[1], d.titres[1]) + '</div>' +
    '<p class="regle">' + d.regle + '</p>';
  return 'ok';
}"""

JS_COUV = """(d) => {
  const set = (sel, html) => { const e = document.querySelector(sel); if (e) e.innerHTML = html; };
  if (d.prof) {
    const id = document.querySelector('.ident');
    if (!id) return 'pas de ligne Prénom / Classe';
    document.body.insertAdjacentHTML('afterbegin', '<div class="bandeau-prof">' + d.prof.bandeau + '</div>');
    id.innerHTML = '<div class="champ prof"><span>' + d.prof.ligne + '</span></div>';
  }
  if (d.sur) set('.tete .sur', d.sur);
  /* « Dans ce livret » : les titres des fiches du livret (livrets « je dessine le schéma »),
     chacun à côté de son numéro (la liste est rangée en deux colonnes : 1 4 / 2 5 / 3 6). */
  if (d.som) {
    const lis = document.querySelectorAll('.som li');
    if (lis.length !== d.som.length) return 'sommaire : ' + lis.length + ' lignes';
    lis.forEach(li => {
      const n = parseInt(li.querySelector('b').textContent, 10);
      const badge = li.querySelector('.badge');
      li.innerHTML = ''; li.appendChild(badge);
      li.insertAdjacentHTML('beforeend', d.som[n - 1]);
    });
  }
  if (d.accroche) set('.tete .accroche', d.accroche);
  if (!d.ex) return 'ok';
  const e = d.ex;
  const mot = e.n > 1 ? ('les ' + e.n + ' taches en cachent une partie')
                      : ('la tache en cache une partie');
  set('.expl .intro',
      'Au total, il y a ' + e.total + ' jetons&nbsp;: ' + mot + '.' +
      '<span>' + (e.n > 1 ? 'Ici les taches sont transparentes' : 'Ici la tache est transparente') +
      '&nbsp;: on voit les jetons cachés. ' +
      (e.n > 1 ? 'Chaque tache en cache le <b>même nombre</b>. ' : '') +
      'Le schéma en barres représente la situation.</span>');
  set('.carte .tot', e.total);
  const carte = document.querySelector('.carte');
  const vieux = carte.querySelector('svg'); if (vieux) vieux.remove();
  carte.insertAdjacentHTML('beforeend', e.svg);
  // les jetons cachés sont serrés sous la tache : on les affine pour qu'ils
  // restent comptables sur la couverture (les positions, elles, ne bougent pas).
  carte.querySelectorAll('circle').forEach(c => {
      c.setAttribute('r', (parseFloat(c.getAttribute('r')) * 0.68).toFixed(2));
      c.setAttribute('stroke-width', '0.8');
  });
  carte.querySelectorAll('.splat-path').forEach(p => {
      p.setAttribute('fill', '#111827'); p.setAttribute('opacity', '0.16');
      p.setAttribute('stroke', '#334155'); p.setAttribute('stroke-width', '1.6');
      p.setAttribute('stroke-opacity', '2.6');
      p.removeAttribute('filter');
  });
  set('.sch .barre-h', e.total);
  const flexV = Math.max(e.visible, e.total * 0.05, 1);
  const flexH = Math.max(e.hp, e.total * 0.05, 1);
  const mini = '<svg class="mini" viewBox="40 10 220 180" aria-hidden="true"><path d="M130,50 Q170,20 200,60 Q230,80 210,130 Q180,170 130,160 Q80,150 70,100 Q80,40 130,50 Z" fill="#111827"/></svg>';
  let bas = '<div class="vis" style="flex:' + flexV + '">' + e.visible + '</div>';
  /* la mini-tache va dans CHAQUE case cachée : une case = une tache */
  for (let i = 0; i < e.n; i++)
      bas += '<div class="cac" style="flex:' + flexH + '">' + mini + e.hp + '</div>';
  set('.sch .barre-b', bas);
  /* La mini-tache reste TOUJOURS dans le coin haut-gauche, et le nombre reste centré.
     Les cases du schéma sont proportionnelles aux quantités : avec 10 jetons cachés au
     lieu de 34, ou avec quatre cases, elles rétrécissent et la tache de 8 x 5,4 mm vient
     buter sur le nombre. On la réduit alors — petite dans le coin, exactement comme dans
     le jeu de l'élève (.eleve-case .miniTache de outils/splat_tache_barre.html). La place
     est MESURÉE sur la page, pas supposée : une case large (Monde 1, et toute couverture
     future) garde la tache telle quelle. Lot K1-bis, 20/09/2026. */
  document.querySelectorAll('.sch .barre-b .cac').forEach(c => {
    const m = c.querySelector('.mini'); if (!m) return;
    const r = c.getBoundingClientRect(), st = getComputedStyle(c);
    const mesure = document.createElement('span');
    mesure.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:' + st.font;
    mesure.textContent = (c.textContent || '').trim();
    document.body.appendChild(mesure);
    const nombre = r.left + (r.width - mesure.getBoundingClientRect().width) / 2;
    mesure.remove();
    if (m.getBoundingClientRect().right > nombre - 4) {
      m.style.left = '1.1mm'; m.style.top = '0.9mm';
      m.style.width = '4.4mm'; m.style.height = '3mm';
    }
  });
  set('.sch .pieds',
      '<span class="a" style="flex:' + flexV + '">les jetons <b>visibles</b></span>' +
      '<span class="b" style="flex:' + (flexH * e.n) + '">les jetons <b>cachés</b>' +
      (e.n > 1 ? ' (' + e.n + ' fois ' + e.hp + ')' : '') + '</span>');
  return 'ok';
}"""

# Livret cycle 2 : une phrase sous l'exemple de couverture (même trait pointillé que la règle
# des livrets « Je fais le schéma en barres »).
JS_REGLE_COUV = """(t) => {
  const expl = document.querySelector('.expl');
  if (!expl) return 'pas de bloc « Comment ça marche ? »';
  expl.insertAdjacentHTML('beforeend', '<p class="regle">' + t + '</p>');
  return 'ok';
}"""

JS_DOS = """(d) => {
  const box = document.querySelector('.niveaux');
  if (!box) return 'pas de bloc niveaux';
  box.innerHTML = d.niveaux.map(n =>
     '<div class="niv"><img src="' + n[2] + '" alt=""><span class="n">' + n[0] +
     '</span><span class="d">' + n[1] + '</span></div>').join('');
  const u = document.querySelector('.suite img');
  if (u) u.setAttribute('src', d.univers);
  /* livret cycle 2 (lot C, 10/12/2026) : « La suite du voyage » et la 3e ligne du lexique */
  if (d.suite) {
    const s = document.querySelector('.suite div');
    if (!s) return 'pas de bloc « suite »';
    s.innerHTML = '<h3>' + d.suite[0] + '</h3><p>' + d.suite[1] + '</p>';
  }
  if (d.lex) {
    const lis = document.querySelectorAll('.lex li');
    if (lis.length !== 3) return 'lexique : ' + lis.length + ' lignes';
    d.lex.forEach((t, i) => { if (t) lis[i].lastElementChild.innerHTML = t; });
  }
  if (d.intro) {
    const i = document.querySelector('.encore .intro');
    if (i) i.innerHTML = d.intro;
  }
  return 'ok';
}"""

def fabrique_qr(niv):
    """(Re)fabrique les QR codes du niveau. À relancer si une graine change."""
    import qrcode
    from qrcode.constants import ERROR_CORRECT_M
    dossier = ICI / niv["qr"]
    dossier.mkdir(parents=True, exist_ok=True)
    def ecrire(url, nom):
        q = qrcode.QRCode(error_correction=ERROR_CORRECT_M, box_size=12, border=2)
        q.add_data(url); q.make(fit=True)
        q.make_image(fill_color="black", back_color="white").save(dossier / nom)
    for f in fiches_de(niv):
        ecrire(lien_jeu(niv, f), f"fiche{f['n']}.png")
    ecrire(niv.get("lien_suite", LIEN_UNIVERS), "univers.png")   # livret cycle 2 : la page des livrets
    for _, _, url, nom in niv["dos"]:
        ecrire(url, nom)

def serveur():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(RACINE))
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

async def pages(niv, tmp, correction=False):
    from playwright.async_api import async_playwright
    base = f"http://127.0.0.1:{PORT}"
    qrweb = f"{BASE_WEB}/{niv['qr']}"
    async with async_playwright() as p:
        # Le vrai Chromium (channel="chromium") et non le « headless shell » : celui-ci
        # espace les lettres d'environ 5 % (vu le 19/09/2026 sur les couvertures), le
        # navigateur complet rend le texte comme Chrome sur un poste de travail.
        nav = await p.chromium.launch(channel="chromium")

        exemple = None
        if niv["exemple"]:
            e = niv["exemple"]
            pg = await nav.new_page(viewport={"width": 794, "height": 1123})
            await pg.goto(f"{base}/outils/splat_tache_barre.html?support=print", wait_until="networkidle")
            await pg.wait_for_timeout(800)
            exemple = await pg.evaluate(JS_EXEMPLE_GROUPES if e.get("groupes") else JS_EXEMPLE, [e.get("target", niv["target"]), e["splats"],
                                                     e["vis"][0], e["vis"][1],
                                                     e["hp"][0], e["hp"][1], e["total"]])
            await pg.close()
            if not exemple:
                raise SystemExit("aucune carte d'exemple ne correspond au profil demandé")
            print(f"   exemple de couverture : {exemple['total']} = {exemple['visible']}"
                  f" + {exemple['n']} x {exemple['hp']}")

        deux = None
        if niv.get("dessin"):
            pg = await nav.new_page(viewport={"width": 794, "height": 1123})
            await pg.goto(f"{base}/outils/splat_tache_barre.html?support=print", wait_until="networkidle")
            await pg.wait_for_timeout(800)
            deux = await pg.evaluate(JS_DEUX_EXEMPLES, [niv["dessin"].get("target", niv["target"]), niv["dessin"]["profils"]])
            await pg.close()
            if not deux or None in deux:
                raise SystemExit("exemples de couverture introuvables")
            for e in deux:
                print(f"   exemple : {e['total']} = {e['visible']} + {e['n']} x {e['hp']}")

        async def pdf(url, sortie, injecter=None, couv=None, dos=None, iremi=False, ajout=None):
            pg = await nav.new_page(viewport={"width": 794, "height": 1123})
            await pg.goto(url, wait_until="networkidle")
            await pg.wait_for_timeout(1200)
            if ajout:
                r = await pg.evaluate(JS_AJOUT_CONSIGNE, ajout)
                if r != "ok":
                    raise SystemExit(f"consigne de {url} : {r}")
            if injecter:
                if correction:
                    r = await pg.evaluate(JS_CORRIGE)
                    if r != "ok":
                        raise SystemExit(f"page de correction de {url} : {r}")
                await pg.add_style_tag(content=CSS_QR)
                r = await pg.evaluate(JS_QR, [injecter, QR_PROF, QR_ELEVE] if correction else [injecter, QR_ELEVE, None])
                if r != "ok":
                    raise SystemExit(f"injection du QR impossible sur {url} : {r}")
                r = await pg.evaluate(JS_PIED, PIED_CORRECTION if correction else PIED_LIVRET)
                if r != "ok":
                    raise SystemExit(f"pied de page : {r}")
                r = await pg.evaluate(JS_IREMI_SEUL if iremi else JS_SANS_LOGO)
                if r != "ok":
                    raise SystemExit(f"logos de {url} : {r}")
                await pg.wait_for_timeout(400)
            if couv is not None:
                if couv.get("prof"):
                    await pg.add_style_tag(content=CSS_PROF)
                r = await pg.evaluate(JS_COUV, couv)
                if r != "ok":
                    raise SystemExit(f"couverture : {r}")
                if niv.get("regle_couv"):
                    await pg.add_style_tag(content=CSS_REGLE)
                    r = await pg.evaluate(JS_REGLE_COUV, niv["regle_couv"])
                    if r != "ok":
                        raise SystemExit(f"règle de couverture : {r}")
                if niv.get("dessin"):
                    await pg.add_style_tag(content=CSS_REGLE + CSS_DEUX_EXEMPLES)
                    r = await pg.evaluate(JS_COUV_DESSIN, dict(niv["dessin"], ex=deux))
                    if r != "ok":
                        raise SystemExit(f"couverture « je fais le schéma » : {r}")
                await pg.wait_for_timeout(400)
            if dos is not None:
                r = await pg.evaluate(JS_DOS, dos)
                if r != "ok":
                    raise SystemExit(f"dos : {r}")
                await pg.wait_for_timeout(400)
            await pg.pdf(path=str(sortie), width="210mm", height="297mm", print_background=True,
                         margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
            await pg.close()

        couv = dict(sur=niv["sur"], accroche=niv["accroche"], ex=None if niv.get("dessin") else exemple,
                    prof=PROF if correction else None,
                    som=[f["t"].replace(" !", "&nbsp;!") for f in niv["fiches"]] if "fiches" in niv else None)
        await pdf(f"{base}{BASE_WEB}/couverture.html", tmp / "p1.pdf", couv=couv)
        for f in fiches_de(niv):
            url = (f"{base}/outils/splat_tache_barre.html?support=print"
                   + contenu(niv, f)
                   # le papier seulement : schéma à faire, « ? = …… » sous chaque carte, et
                   # aux fiches 1 et 2 le guidage (1 exemple résolu, 2 schémas donnés)
                   + ("&diagram=draw&reponse=1" if f.get("dessin") else "")
                   + ("&exemple=1&donne=2" if f.get("guide") else "")
                   # qr=0 : l'outil pose désormais son propre QR sur chaque fiche classique
                   # (26/09/2026) ; le livret garde le sien (JS_QR), un seul QR par page.
                   + "&qr=0"
                   + "&title=" + quote(f"Fiche {f['n']} — {f['t']}")
                   + ("&correction=1&rv=0" if correction else ""))
            # la fiche N est la page N+1 du livret (la couverture est la page 1)
            await pdf(url, tmp / f"p{f['n']+1}.pdf", injecter=f"{qrweb}/fiche{f['n']}.png", ajout=f.get("ajout_consigne"))
            # la même fiche avec le logo de l'IREMI, pour le PDF page par page
            await pdf(url, tmp / f"p{f['n']+1}_iremi.pdf", injecter=f"{qrweb}/fiche{f['n']}.png", iremi=True,
                      ajout=f.get("ajout_consigne"))
        dos = dict(niveaux=[[nom, desc, f"{qrweb}/{img}"] for nom, desc, _, img in niv["dos"]],
                   univers=f"{qrweb}/univers.png")
        # livret cycle 2 : « La suite du voyage », lexique, intro — ajoutés seulement s'ils existent,
        # pour que les six autres livrets envoient exactement les mêmes données qu'avant
        for cle, champ in (("suite", "dos_suite"), ("lex", "dos_lex"), ("intro", "dos_intro")):
            if niv.get(champ):
                dos[cle] = niv[champ]
        await pdf(f"{base}{BASE_WEB}/dos.html", tmp / "p8.pdf", dos=dos)
        await nav.close()

def assemble(niv, tmp):
    """Assemble les 8 pages, puis impose les 2 feuilles A3.

    IMPORTANT : on passe par pikepdf et `add_overlay`, qui place chaque page
    comme un Form XObject. Avec une simple translation de contenu (pypdf
    merge_transformed_page), les DÉGRADÉS ne suivent pas : un motif PDF est
    ancré à l'espace par défaut de la feuille, pas au contenu déplacé — la
    page de droite se retrouvait alors peinte avec la fin du dégradé (bandeau
    crème au lieu d'orange). Bug vu sur le livret A3 le 17/09/2026.
    """
    import pikepdf
    A4W, A4H = 595.276, 841.890

    src = [pikepdf.open(str(tmp / f"p{i}.pdf")) for i in range(1, 9)]
    pages = [s.pages[0] for s in src]

    # le PDF page par page prend les fiches avec le logo de l'IREMI ; le livret à plier, sans
    iremi = [pikepdf.open(str(tmp / f"p{i}_iremi.pdf")) if (tmp / f"p{i}_iremi.pdf").exists() else None
             for i in range(1, 9)]
    livret = pikepdf.Pdf.new()
    for p in [a.pages[0] if a else q for a, q in zip(iremi, pages)]:
        page = livret.add_blank_page(page_size=(A4W, A4H))
        pikepdf.Page(page).add_overlay(p, pikepdf.Rectangle(0, 0, A4W, A4H))
    livret.save(str(RACINE / "outils" / f"{niv['sortie']}.pdf"))

    a3 = pikepdf.Pdf.new()
    for g, d in [(8, 1), (2, 7), (6, 3), (4, 5)]:   # imposition d'un cahier de 8 pages
        feuille = a3.add_blank_page(page_size=(2 * A4W, A4H))
        for idx, tx in ((g, 0.0), (d, A4W)):
            pikepdf.Page(feuille).add_overlay(pages[idx - 1],
                                              pikepdf.Rectangle(tx, 0, tx + A4W, A4H))
    a3.save(str(RACINE / "outils" / f"{niv['sortie']}_a_plier.pdf"))
    for s in src + [a for a in iremi if a]:
        s.close()


def compresse(chemin):
    """qpdf, s'il est installé, divise le poids par deux (objets et flux recompressés)."""
    import shutil, subprocess
    if not shutil.which("qpdf"):
        return
    tmp = chemin.with_suffix(".qpdf.pdf")
    r = subprocess.run(["qpdf", "--object-streams=generate", "--compress-streams=y",
                        "--recompress-flate", "--compression-level=9", str(chemin), str(tmp)])
    if r.returncode in (0, 3) and tmp.exists():
        tmp.replace(chemin)


def main():
    import tempfile
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    demandes = args or list(NIVEAUX)
    inconnu = [a for a in demandes if a not in NIVEAUX]
    if inconnu:
        raise SystemExit(f"niveau inconnu : {', '.join(inconnu)} (au choix : {', '.join(NIVEAUX)})")
    # Sans option, on refait le livret de l'élève ET son livret de correction : les deux
    # restent ainsi toujours rendus avec les mêmes graines et la même version de l'outil.
    if "--eleve" in sys.argv and "--correction" in sys.argv:
        raise SystemExit("--eleve et --correction s'excluent (sans option : les deux)")
    versions = [False, True]
    if "--eleve" in sys.argv:
        versions = [False]
    if "--correction" in sys.argv:
        versions = [True]
    srv = serveur()
    try:
        for nom in demandes:
            niv = NIVEAUX[nom]
            print(f"— livret « {nom} » (cible {niv['target']})")
            if "--qr" in sys.argv:
                fabrique_qr(niv); print("   QR codes régénérés.")
            for correction in versions:
                # le livret de correction ne diffère que par son nom de sortie :
                # outils/<sortie>_correction.pdf et outils/<sortie>_correction_a_plier.pdf
                cible = dict(niv, sortie=niv["sortie"] + "_correction") if correction else niv
                with tempfile.TemporaryDirectory() as d:
                    tmp = Path(d)
                    asyncio.run(pages(niv, tmp, correction))
                    assemble(cible, tmp)
                for suffixe in ("", "_a_plier"):
                    compresse(RACINE / "outils" / f"{cible['sortie']}{suffixe}.pdf")
                print(f"   Fait : outils/{cible['sortie']}.pdf et outils/{cible['sortie']}_a_plier.pdf")
    finally:
        srv.shutdown()

if __name__ == "__main__":
    main()
