# -*- coding: utf-8 -*-
"""Les coups de pouce des histoires de SPLAT! — étape 2 : les trois livrets (une couverture, une page par fiche),
à partir de cartes.json (tirer.py). Le rendu s'arrête si une carte n'a pas les nombres de son énoncé, si une
page ou un bloc déborde. Voir README.md."""
import asyncio, functools, http.server, socketserver, threading, sys, json, html, os, re, importlib
from playwright.async_api import async_playwright
ICI=os.path.dirname(os.path.abspath(__file__))
RAC=os.environ.get("MATHS_RACINE") or os.path.abspath(os.path.join(ICI,"..","..","..")); base=RAC+"/_sources/livret-splat-histoires/"
SORTIE=os.environ.get("HISTOIRES_SORTIE") or ICI
PORT=int(os.environ.get("PORT","8160"))
D=json.load(open(os.path.join(SORTIE,"cartes.json"),encoding="utf-8"))
FR={"green":"verte","purple":"violette","orange":"orange","blue":"bleue","red":"rouge","black":"noire"}
FILL={"green":"#16a34a","purple":"#9d4edd","orange":"#f97316","blue":"#2563eb","red":"#dc2626","black":"rgb(20,20,20)"}
VOULU={"3.3":{"orange":"orange"},"5.3":{"bande rouge":"red","bande bleue":"blue"},"7.2":{"bleu":"blue","rouge":"red"},"7.3":{"bleu":"blue","rouge":"red"},
 "8.3":{"vert":"green","noir":"black","jaune":"orange"},"10.2":{"rouge":"red","bleu":"blue","vert":"green"},"12.3":{"rouges":"red","bleus":"blue","noirs":"black"},
 "12.4":{"rouge":"red"},"15.1":{"plante verte":"green","roses":"red"}}
LEG={
"1.1":"Les 57 autorisations sont les 57 jetons : 49 sont visibles, la tache cache celles qui manquent.",
"1.2":"Les 150 € sont les 150 jetons : deux paquets sont visibles, 62 et 45, et la tache cache ce qui manque.",
"1.3":"Les 31 € sont les 31 jetons : 3 sont visibles (le jus), chaque tache cache le prix d’une pizza.",
"1.4":"Les 77 minutes sont les 77 jetons : 5 sont visibles (l’échauffement), chaque tache cache la durée d’un match.",
"2.1":"Les 47 buts sont les 47 jetons : la tache {filles} cache les buts des filles, la tache {garçons} ceux des garçons.",
"2.2":"Les 44 minutes sont les 44 jetons : la tache {maths} cache les maths, la tache {français} cache le français.",
"2.3":"Les 120 m² sont les 120 jetons : la tache {salades} cache les salades, la tache {tomates} les tomates, la tache {fraises} les fraises.",
"2.4":"Les 80 cm sont les 80 jetons : la tache {1er} cache le 1er morceau, la tache {2e} le 2e, la tache {3e} le 3e.",
"3.1":"Les 48 cm sont les 48 jetons : la tache {grand} cache le grand morceau, la tache {petit} le petit.",
"3.2":"Les 45 minutes sont les 45 jetons : la tache {marche} cache la marche, la tache {bus} cache le bus.",
"3.3":"Les 120 cL sont les 120 jetons : la tache {sirop} cache le sirop, la tache {ananas} le jus d’ananas, la tache {orange} le jus d’orange.",
"3.4":"Les 38 médailles sont les 38 jetons : la tache {or} cache l’or, la tache {bronze} le bronze, la tache {argent} l’argent.",
"4.1":"Les 46 € sont les 46 jetons : chaque tache {adulte} cache le prix d’une place adulte, chaque tache {enfant} celui d’une place enfant.",
"4.3":"Pas de total ici, seulement deux indices : la tache {Yanis} cache l’âge de Yanis, la tache {père} celui de son père.",
"4.4":"Pas de total ici, seulement deux indices : la tache {chiot} cache la masse du chiot, la tache {mère} celle de sa mère.",
"5.1":"Chaque achat est un plateau, son prix est le total : chaque tache {tour} cache le prix d’un tour de manège, chaque tache {barbe à papa} celui d’une barbe à papa.",
"5.2":"Chaque pesée est un plateau, sa masse est le total : chaque tache {sac de croquettes} cache un sac de croquettes, chaque tache {sac de graines} un sac de graines.",
"5.3":"Chaque frise est un plateau, sa longueur est le total : chaque tache {bande rouge} cache une bande rouge, chaque tache {bande bleue} une bande bleue.",
"5.4":"Chaque groupe est un plateau, son prix est le total : chaque tache {adulte} cache le prix d’une entrée adulte, chaque tache {enfant} celui d’une entrée enfant.",
"6.1":"Les 90 m sont les 90 jetons : la tache {1er} cache le 1er morceau, la tache {2e} le 2e, la tache {3e} le 3e.",
"6.3":"Les 94 points sont les 94 jetons : la tache {Lions} cache les points des Lions, la tache {Tigres} ceux des Tigres, la tache {Requins} ceux des Requins.",
"6.4":"Les 150 cL sont les 150 jetons : la tache {Sami} cache la gourde de Sami, la tache {Lou} celle de Lou, la tache {Nour} celle de Nour.",
"7.1":"Les 36 ans sont les 36 jetons : la tache {Maëlle} cache l’âge de Maëlle, la tache {Tiago} celui de Tiago.",
"7.2":"Les 40 kg sont les 40 jetons : la tache {petit} cache le petit colis, la tache {bleu} le colis bleu, la tache {rouge} le colis rouge.",
"7.3":"Les 63 cm sont les 63 jetons : la tache {blanc} cache le fil blanc, la tache {bleu} le fil bleu, la tache {rouge} le fil rouge.",
"7.4":"Les 65 minutes sont les 65 jetons : la tache {mer} cache la mer, la tache {forêt} la forêt, la tache {volcan} le volcan.",
"8.1":"Les 35 membres sont les 35 jetons : la tache {adultes} cache les adultes, la tache {enfants} les enfants.",
"8.2":"Les 92 m² sont les 92 jetons : la tache {terrasse} cache la terrasse, la tache {pelouse} la pelouse.",
"8.3":"Les 72 L sont les 72 jetons : la tache {jaune} cache le bidon jaune, la tache {vert} le bidon vert, la tache {noir} le bidon noir.",
"8.4":"Les 20 kg sont les 20 jetons : 4 sont visibles (les livres), la tache {jeux} cache les jeux, la tache {cahiers} les cahiers.",
"9.1":"Les 23 € sont les 23 jetons : deux paquets sont visibles, 3 (la colle) et 2 (le stylo) ; chaque tache cache le prix d’un cahier.",
"9.2":"Les 86 cm sont les 86 jetons : deux paquets sont visibles, 4 et 2 (les étiquettes) ; chaque tache cache la largeur d’un dessin.",
"9.3":"Les 44 minutes sont les 44 jetons : chaque tache {long} cache un exercice long, chaque tache {court} un exercice court.",
"9.4":"Les 350 cL sont les 350 jetons : chaque tache {petite} cache une petite bouteille, chaque tache {grande} une grande.",
"10.1":"Chaque achat est un plateau, son prix est le total : chaque tache {menu} cache le prix d’un menu, chaque tache {glace} celui d’une glace.",
"10.2":"Chaque mesure est un plateau, sa longueur est le total : la tache {rouge} cache le bâton rouge, la tache {bleu} le bleu, la tache {vert} le vert.",
"10.3":"Chaque achat est un plateau, son prix est le total : chaque tache {partie} cache le prix d’une partie, la tache {location} celui de la location, chaque tache {boisson} celui d’une boisson.",
"10.4":"Chaque pesée est un plateau, sa masse est le total : la tache {Mimi} cache Mimi, la tache {Tigrou} Tigrou, la tache {Félix} Félix.",
"11.1":"La balance est en équilibre : même quantité des deux côtés. Chaque tache cache la masse d’un cube, le jeton 50 est la masse de 50 g.",
"11.2":"Même prix dans les deux clubs : même quantité des deux côtés. Les jetons 20 et 8 sont les inscriptions ; chaque tache cache le nombre de séances (3 taches pour 3 € la séance, 5 taches pour 5 €).",
"11.3":"Même somme dans les deux tirelires : même quantité des deux côtés. Chaque tache cache la valeur d’un billet, les jetons 7 et 27 sont les pièces.",
"11.4":"Même longueur pour les deux trains : même quantité des deux côtés. Chaque tache cache la longueur d’un wagon ; les jetons sont les locomotives et le wagon à charbon.",
"12.1":"Les 72 minutes sont les 72 jetons : la tache {préparation} cache la préparation de la pâte, la tache {cuisson} la cuisson, la tache {repos} le repos.",
"12.2":"Les 27 kg sont les 27 jetons : la tache {Tom} cache le sac de Tom, la tache {Lisa} celui de Lisa, la tache {glacière} la glacière.",
"12.3":"Les 49 crayons sont les 49 jetons : la tache {rouges} cache les rouges, la tache {bleus} les bleus, la tache {noirs} les noirs.",
"12.4":"Les 45 m sont les 45 jetons : la tache {doré} cache le ruban doré, la tache {argenté} le ruban argenté, la tache {rouge} le ruban rouge.",
"13.1":"Les 110 cL sont les 110 jetons : la tache {grande} cache la grande bouteille, la tache {moyenne} la moyenne, la tache {petite} la petite.",
"13.3":"Les 35 kg sont les 35 jetons : la tache {mangues} cache le panier de mangues, la tache {ananas} celui d’ananas, la tache {litchis} celui de litchis.",
"13.4":"Les 54 m sont les 54 jetons : la tache {jardin} cache le tuyau du jardin, la tache {garage} celui du garage, la tache {cour} celui de la cour.",
"14.1":"Chaque achat est un plateau, son prix est le total : chaque tache {part de gâteau} cache le prix d’une part de gâteau, chaque tache {jus} celui d’un jus de fruits.",
"14.2":"Chaque pesée est un plateau, sa masse est le total : chaque tache {sac de patates} cache un sac de patates douces, chaque tache {sac de riz} un sac de riz.",
"14.3":"Chaque rangée de cadres est un plateau, sa largeur est le total : chaque tache {grand} cache un grand cadre, chaque tache {petit} un petit.",
"14.4":"Chaque suite d’épisodes est un plateau, sa durée est le total : chaque tache {long} cache un épisode long, chaque tache {court} un épisode court.",
"15.1":"Chaque achat est un plateau, son prix est le total : chaque tache {roses} cache un bouquet de roses, chaque tache {plante verte} une plante verte, la tache {orchidée} l’orchidée.",
"15.2":"Chaque pesée est un plateau, sa masse est le total : chaque tache {sac de terreau} cache un sac de terreau, chaque tache {sac de sable} un sac de sable, chaque tache {sac de gravier} un sac de gravier.",
"15.3":"Chaque suite d’activités est un plateau, sa durée est le total : chaque tache {atelier} cache un atelier, chaque tache {jeu} un jeu, chaque tache {conte} un conte.",
"15.4":"Chaque achat est un plateau, son prix est le total : la tache {billet} cache le billet, la tache {pop-corn} le pop-corn, la tache {soda} le soda ; le jeton 2, ce sont les lunettes 3D.",
}
# « On cherche le tout » (4.2, 6.2, 13.2) : l'outil n'a pas de carte où le total est l'inconnue. La carte est COMPOSÉE ici
# (12/12/2026, décision de Gwenaël) : « TOTAL ? », une tache dont on dit le nombre, des indices pour les autres ; les taches
# sont celles d'une carte de l'outil qui a les mêmes taches (src). taches : couleur → combien ; vals : les contrôles, sur
# les valeurs de problemes.py ; nombres : ceux des indices, tous dans l'énoncé (sauf « 2 fois » pour « le double »).
TOUT={
"4.2":dict(src="4.1",taches={"purple":3,"green":2},nombres=["5"],vals=["p==5","g==2*p","3*p+2*g==t"],
  indices=["Sous une tache violette, il y a 5 jetons.","Sous une tache verte, il y a 2 fois plus de jetons que sous une tache violette."],
  leg="Ici, c’est le total que tu cherches : chaque tache violette cache un petit sac, chaque tache verte un grand sac."),
"6.2":dict(src="6.1",taches={"purple":1,"red":1,"orange":1},nombres=["15","9","12"],vals=["a==15","b==a+9","c==b+12","a+b+c==t"],
  indices=["Sous la tache violette, il y a 15 jetons.","Sous la tache rouge, il y a 9 jetons de plus que sous la tache violette.","Sous la tache orange, il y a 12 jetons de plus que sous la tache rouge."],
  leg="Ici, c’est le total que tu cherches : la tache violette cache la danse, la tache rouge le théâtre, la tache orange la chorale."),
"13.2":dict(src="13.1",taches={"orange":1,"red":1,"blue":1},nombres=["9","4","2"],vals=["n==9","v==4*n","v==2*c","n+v+c==t"],
  indices=["Sous la tache orange, il y a 9 jetons.","Sous la tache rouge, il y a 4 fois plus de jetons que sous la tache orange.","Sous la tache rouge, il y a 2 fois plus de jetons que sous la tache bleue."],
  leg="Ici, c’est le total que tu cherches : la tache orange cache la natation, la tache rouge le vélo, la tache bleue la course à pied."),
}
def nb(t):
    t=html.escape(t,quote=False)
    t=re.sub(r" ([?:;!€»])", "\u00a0\\1", t); t=t.replace("« ","«\u00a0")
    t=re.sub(r"(\d) (?=[^\W\d])", "\\1\u00a0", t)
    return t
def recolore(code, r, noms):
    """couleur de chaque nom ; permutation éventuelle des couleurs (mêmes taches, mêmes nombres)"""
    if r["fam"]=="C": cv={c:v for c,v in zip(r["rel"]["colorMap"], r["rel"]["hiddenValues"])}
    elif r["fam"]=="D": cv=dict(r["sys"]["values"])
    else: return {}, r["html"], []
    assert len(set(cv.values()))==len(cv), code
    assert set(cv.values())==set(noms), (code, cv, noms)
    nom_de={c:noms[v] for c,v in cv.items()}
    voulu=VOULU.get(code,{})
    for n in voulu: assert n in nom_de.values(), (code,n)
    perm={}; pris=set(voulu.values())
    for c,n in nom_de.items():
        if n in voulu: perm[c]=voulu[n]
    libres=[c for c in nom_de if c not in pris]+[c for c in FR if c not in pris and c not in nom_de]
    for c,n in nom_de.items():
        if c in perm: continue
        k=c if c in libres else libres[0]
        libres.remove(k); perm[c]=k
    assert len(set(perm.values()))==len(perm)
    h=r["html"]; clues=[x["clue"] for x in r["rel"]["relations"]] if r["fam"]=="C" else []
    if any(a!=b for a,b in perm.items()):
        for a in perm: h=h.replace(f'fill="{FILL[a]}" stroke="rgba(0,0,0,0.18)"', f'fill="@@{a}@@" stroke="rgba(0,0,0,0.18)"').replace(f'>{FR[a]}</text>', f'>@@L{a}@@</text>')
        for a,b in perm.items(): h=h.replace(f"@@{a}@@", FILL[b]).replace(f"@@L{a}@@", FR[b])
        mot={FR[a]:FR[b] for a,b in perm.items()}
        clues=[re.sub(r"\b("+"|".join(mot)+r")\b", lambda m: mot[m.group(1)], c) for c in clues]
    # trois plateaux sur deux rangées : on aligne le troisième à droite (dessin plus grand)
    h=re.sub(r'<g class="sysPlateau" (data-plateau="\d")>(\s*(?:(?!<g class="sysPlateau").)*?<g class="sysTotal" transform="translate\(423 690\))', r'<g class="sysPlateau" \1 transform="translate(1510 -660)">\2', h, flags=re.S)
    h=re.sub(r'<g class="sysPlateau" (data-plateau="\d")>(\s*(?:(?!<g class="sysPlateau").)*?<g class="sysTotal" transform="translate\(801 690\))', r'<g class="sysPlateau" \1 transform="translate(1132 -660)">\2', h, flags=re.S)
    return {nom_de[a]:FR[b] for a,b in perm.items()}, h, clues
PIED="Les histoires de SPLAT! · coups de pouce · 12/12/2026 · mathsgo.re/splat · CC BY-NC-SA 4.0"
SANS={1:"4.2",2:"6.2",3:"13.2"}
pages=[]; controle=[]
for n in (1,2,3):
    pages.append(None); debut=len(pages)
    for m in ("problemes","graines","habillage"): sys.modules.pop(m,None)
    sys.path.insert(0, base+f"livret-{n}")
    P=importlib.import_module("problemes"); HB=importlib.import_module("habillage"); sys.path.pop(0)
    src=open(base+f"livret-{n}/render.py",encoding="utf-8").read()
    MONDES=eval(re.search(r"^MONDES = (\{.*?\})\s*$", src, re.S|re.M).group(1))
    for f in P.FICHES:
        blocs=[]
        for i,p in enumerate(f[3],1):
            code=p["code"]; r=D[code]; hb=HB.H[code]; texte=p["texte"]
            gauche=f'<div class="hist"><div class="lg">L’histoire</div><p>{nb(texte)}</p><p class="q">{nb(p["question"])}</p></div>'
            if r is None:
                assert "tout" in hb and code in TOUT
                T=TOUT[code]; rs=D[T["src"]]; nums=set(re.findall(r"\d+", texte))
                assert rs["fam"]=="C" and {c:rs["rel"]["colorMap"].count(c) for c in set(rs["rel"]["colorMap"])}==T["taches"], (code,"taches")
                assert not rs["visible"], code
                for x in T["nombres"]: assert x in nums, (code,x)
                for c in T["vals"]: assert eval(c,{},p["vals"]), (code,c)
                assert p["vals"]["t"]==hb["tout"]["x"], code
                for c in T["taches"]: assert FR[c] in " ".join(T["indices"]) and FR[c] in T["leg"], (code,c)
                haut=f'<div class="haut"><div class="tot"><small>TOTAL</small>?</div><div>{"".join(f"<p class=ind>{html.escape(c)}</p>" for c in T["indices"])}</div></div>'
                droite=f'<div class="carte plateau"><div class="lg">Son modèle dans SPLAT!</div>{haut}<div class="dessin"><svg class="ex-carte" data-mode="plateau" data-total="{rs["total"]}" viewBox="-300 -100 2300 2500" xmlns="http://www.w3.org/2000/svg">{rs["html"]}</svg></div></div>'
                leg=T["leg"]
                controle.append((code,f"tout : TOTAL ? = {p['vals']['t']}, taches de {T['src']}"))
            else:
                fam=r["fam"]; noms={int(k):v for k,v in hb["noms"].items()}
                nums=set(re.findall(r"\d+", texte))
                coul,svg,clues=recolore(code,r,noms)
                if fam=="C":
                    sans="TOTAL" not in r["textes"]
                    if not sans: assert str(r["total"]) in nums, (code,"total")
                    for v in r["visible"]: assert str(v) in nums,(code,"visible")
                    ks=[str(x["k"]) for x in r["rel"]["relations"]]
                    controle.append((code,f"C total {'—' if sans else r['total']} taches {sorted(set(r['rel']['hiddenValues']))} visibles {r['visible']}"))
                    tot='<div class="tot sanst">pas de<br>total</div>' if sans else f'<div class="tot"><small>TOTAL</small>{r["total"]}</div>'
                    haut=f'<div class="haut">{tot}<div>{"".join(f"<p class=ind>{html.escape(c)}</p>" for c in clues)}</div></div>'
                    mode="plateau"
                elif fam=="N":
                    assert set(r["hidden"])==set(noms), code
                    assert str(r["total"]) in nums; 
                    for v in r["visible"]: assert str(v) in nums,(code,"visible",v)
                    controle.append((code,f"N total {r['total']} tache(s) {len(r['hidden'])}×{r['hidden'][0]} visibles {r['visible']}"))
                    haut=f'<div class="haut seul"><div class="tot"><small>TOTAL</small>{r["total"]}</div></div>'; mode="plateau"
                elif fam=="D":
                    for b in r["sys"]["boards"]:
                        if b["total"] is None: continue
                        assert str(b["total"]) in nums,(code,"plateau",b["total"])
                        assert sum(r["sys"]["values"][c]*k for c,k in b["counts"].items())+sum(b.get("visible") or [])==b["total"], code
                    controle.append((code,f"D plateaux {[b['total'] for b in r['sys']['boards'] if b['total'] is not None]} valeurs {sorted(r['sys']['values'].values())}"))
                    haut=""; mode="entier"
                else:
                    e=r["eq"]; x=r["extra"]
                    assert e["x"]==x["x"] and (e["x"] in noms), code
                    for s in ("left","right"):
                        for v in e[s]["visible"]: assert str(v) in nums,(code,v)
                    assert e["left"]["tasks"]*e["x"]+sum(e["left"]["visible"])==e["right"]["tasks"]*e["x"]+sum(e["right"]["visible"])
                    controle.append((code,f"B {e['left']['tasks']}x+{e['left']['visible']} = {e['right']['tasks']}x+{e['right']['visible']} x={e['x']}"))
                    haut=""; mode="entier"
                leg=LEG[code]
                for nm in re.findall(r"\{([^}]+)\}", leg):
                    assert nm in coul, (code,nm,coul)
                assert set(re.findall(r"\{([^}]+)\}", leg))==set(coul), (code, coul)
                leg=re.sub(r"\{([^}]+)\}", lambda m: coul[m.group(1)], leg)
                droite=f'<div class="carte {mode}"><div class="lg">Son modèle dans SPLAT!</div>{haut}<div class="dessin"><svg class="ex-carte" data-mode="{mode}" data-total="{r["total"]}" viewBox="-300 -100 2300 2500" xmlns="http://www.w3.org/2000/svg">{svg}</svg></div></div>'
            blocs.append(f'<section class="pb" data-code="{code}"><div class="num">Problème {i}</div><div class="duo"><div class="gauche">{gauche}<p class="leg">{nb(leg)}</p></div>{droite}</div></section>')
        pages.append(f'''<div class="page"><header class="tete"><b>SPLAT!</b><span class="{'long' if len(f[1])>34 else ''}">Coups de pouce — Fiche H{f[0]} — {html.escape(f[1])}</span><em>{MONDES[f[0]]}</em></header>
<p class="mode"><b>Tu as cherché et tu es bloqué ?</b> Voici la carte SPLAT! qui se cache sous chaque histoire. Résous-la comme dans SPLAT!, puis reviens à l’histoire pour répondre par une phrase.</p>
<div class="corps">{"".join(blocs)}</div>
<footer class="pied">{PIED}</footer></div>''')
    h1,h2=P.FICHES[0][0],P.FICHES[-1][0]; assert len(P.FICHES)==5 and len(pages)-debut==5
    pages[debut-1]=f'''<div class="page couv"><header class="tete grande"><div><small>LES HISTOIRES DE SPLAT! · PARTIE {n} · FICHES H{h1} À H{h2}</small><b>Coups de pouce</b><span>Son modèle dans SPLAT!</span></div></header>
<div class="corps"><section class="expl"><h2>À quoi sert ce livret ?</h2>
<p>Chaque histoire du livret « Les histoires de SPLAT!, partie {n} » cache une carte SPLAT!. Ce livret la montre, problème par problème, des fiches H{h1} à H{h2}.</p>
<p>Une phrase fait le lien entre l’histoire et la carte : ce que sont les jetons, ce que cache chaque tache.</p>
<h2>Comment s’en servir ?</h2>
<p><b>Après avoir cherché.</b> Reconnaître le modèle, c’est le cœur du travail : la carte ne se donne qu’à l’élève qui a essayé et qui reste bloqué.</p>
<p><b>Une fiche à la fois.</b> Une page par fiche, quatre problèmes par page : on peut distribuer la page entière, ou découper un seul problème.</p>
<p><b>Puis retour à l’histoire.</b> L’élève résout la carte comme dans SPLAT!, puis répond à la question de l’histoire par une phrase.</p>
<h2>À savoir</h2>
<p>Les cartes sont dessinées par l’outil SPLAT!, avec les nombres de chaque énoncé. Dans un problème (le problème {SANS[n].split(".")[1]} de la fiche H{SANS[n].split(".")[0]}), on cherche le total : SPLAT! le donne toujours, alors sa carte a été composée pour ce livret, avec « TOTAL ? ».</p></section></div>
<footer class="pied">{PIED}</footer></div>'''
    assert D[SANS[n]] is None and sum(1 for f in P.FICHES for p in f[3] if D[p["code"]] is None)==1
css=open(base+"livret-1/commun.css",encoding="utf-8").read().replace("body{width:210mm;height:297mm;overflow:hidden;","body{")
doc=f'''<!doctype html><html lang="fr"><meta charset="utf-8"><style>{css}
body{{display:block;width:210mm;height:auto;overflow:visible}}
.page{{width:210mm;height:297mm;overflow:hidden;display:flex;flex-direction:column;page-break-after:always;break-after:page;position:relative}}
.tete{{background:linear-gradient(90deg,#15803d,#3a9d5d 55%,#e4f4e9);color:#fff;margin:6mm 9mm 0;border-radius:3mm;padding:3.2mm 7mm 3.2mm 6mm;display:flex;align-items:baseline;gap:4mm;flex:none}}
.tete b{{font-size:21px}} .tete span{{font-size:15px;font-weight:700;white-space:nowrap}} .tete span.long{{font-size:11px}} .tete em{{margin-left:auto;font-style:normal;font-size:11.5px;font-weight:700;color:#14532d;text-align:right;line-height:1.25;white-space:nowrap}}
.mode{{margin:3mm 9mm 0;border:1.3px solid #334155;border-radius:3mm;padding:1.8mm 4mm;font-size:12.5px;flex:none}}
.corps{{padding:0 9mm;gap:3mm;margin-top:3mm;flex:1 1 auto;display:flex;flex-direction:column;min-height:0}}
.pb{{flex:none;height:58mm;overflow:hidden;border:1.5px solid #334155;border-radius:5mm;padding:2.5mm 4mm 2mm;display:flex;flex-direction:column}}
.num{{align-self:flex-start;background:#15803d;color:#fff;font-weight:700;font-size:11.5px;border-radius:999px;padding:.6mm 4mm;margin-bottom:1.5mm;flex:none}}
.duo{{display:flex;gap:4mm;flex:none;height:45.5mm;align-items:stretch}}
.gauche{{flex:1 1 0;display:flex;flex-direction:column;min-width:0}}
.hist{{flex:1 1 0;min-height:0;overflow:hidden;border:1.2px solid #15803d;border-radius:2mm;padding:1.6mm 3mm;display:flex;flex-direction:column;justify-content:center;font-size:12.5px}}
.hist p{{margin:0 0 1.2mm;line-height:1.3}} .hist p.q{{font-weight:700;margin-bottom:0}}
.lg{{font-size:11px;font-weight:700;color:#334155;margin-bottom:1mm;flex:none}}
.leg{{margin:1.5mm 0 0;font-size:11.5px;line-height:1.3;font-weight:700;color:#14532d;flex:none}}
.carte{{flex:0 0 84mm;width:84mm;height:45.5mm;border:1.4px solid #0f172a;border-radius:2mm;padding:1.5mm 2mm;display:flex;flex-direction:column;overflow:hidden}}
.carte .lg{{text-align:center}}
.haut{{display:flex;gap:2.5mm;align-items:center;margin-bottom:1.2mm;flex:none}} .haut.seul{{justify-content:center}}
.tot{{flex:0 0 auto;border:1.4px solid #0f172a;border-radius:1.5mm;background:#f5f6f6;font-weight:700;font-size:19px;line-height:1;text-align:center;padding:1mm 2.2mm;font-family:'DejaVu Sans',system-ui,Arial}}
.tot small{{display:block;font-size:8px;letter-spacing:.8px}} .tot.sanst{{font-size:9.5px;line-height:1.15;padding:1.5mm 2mm;border-style:dashed}}
.ind{{margin:0 0 .6mm;font-size:10.5px;font-weight:700;line-height:1.25;font-family:'DejaVu Sans',system-ui,Arial}}
.dessin{{flex:1 1 0;min-height:0;display:flex;align-items:center;justify-content:center}}
.dessin svg{{display:block;flex:none}}
.carte.plateau .dessin svg{{border:1.3px solid #334155;border-radius:2mm;background:#f5f6f6}}
.carte.sans{{justify-content:center;border-style:dashed}} .carte.sans p{{margin:0 0 1.5mm;font-size:11.5px;line-height:1.3}} .carte.sans .lg{{margin-bottom:2mm}}
.pied{{padding-top:2mm;flex:none}}
.tete.grande{{padding:14mm 12mm 12mm;margin:12mm 12mm 0}} .tete.grande div{{display:flex;flex-direction:column;gap:2mm}} .tete.grande small{{font-size:12px;letter-spacing:2px;font-weight:700}} .tete.grande b{{font-size:46px;line-height:1.05}} .tete.grande span{{font-size:20px}}
.couv .corps{{padding:8mm 14mm}} .expl{{border:1.5px solid #334155;border-radius:5mm;padding:6mm 9mm}} .expl h2{{font-size:16px;color:#14532d;margin:5mm 0 2mm}} .expl h2:first-child{{margin-top:0}} .expl p{{font-size:13.5px;line-height:1.45;margin:0 0 2.5mm}}
</style><body>{"".join(pages)}
<script>
const MM=96/25.4; const rapport=[];
document.querySelectorAll('svg.ex-carte').forEach(s=>{{
  const mode=s.dataset.mode;
  s.querySelectorAll('circle').forEach(c=>{{ if(c.getAttribute('fill')==='rgba(0,0,0,0.06)'){{ const t=c.nextElementSibling; if(t&&t.tagName==='text') t.remove(); c.remove(); }} }});
  if(mode==='plateau'){{
    s.querySelectorAll('text').forEach(t=>{{ const x=t.textContent.trim(); if(x==='TOTAL'){{ const n=t.nextElementSibling; if(n&&n.tagName==='text'&&n.textContent.trim()===s.dataset.total) n.remove(); t.remove(); }} else if(x.includes(' ')) t.remove(); }});
    s.querySelectorAll('rect').forEach(r=>r.remove());
  }}
  const inv=s.getScreenCTM().inverse(); let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;
  s.querySelectorAll('path,circle,text,line,rect').forEach(el=>{{ if(el.closest('defs')) return; const b=el.getBoundingClientRect(); if(!b.width&&!b.height) return;
    const p=new DOMPoint(b.left,b.top).matrixTransform(inv), q=new DOMPoint(b.right,b.bottom).matrixTransform(inv);
    if(q.x-p.x>=1500||q.y-p.y>=1500) return; x1=Math.min(x1,p.x);y1=Math.min(y1,p.y);x2=Math.max(x2,q.x);y2=Math.max(y2,q.y); }});
  const mx=mode==='plateau'?70:14, my=mode==='plateau'?22:10; const w=x2-x1+2*mx, h=y2-y1+2*my;
  s.setAttribute('viewBox',[x1-mx,y1-my,w,h].join(' '));
  const d=s.parentElement.getBoundingClientRect(); const k=Math.min((d.width-3)/w,(d.height-3)/h);
  s.setAttribute('width',(w*k/MM).toFixed(2)+'mm'); s.setAttribute('height',(h*k/MM).toFixed(2)+'mm');
  s.style.width=(w*k/MM).toFixed(2)+'mm'; s.style.height=(h*k/MM).toFixed(2)+'mm';
  rapport.push([s.closest('.pb').dataset.code, +(k*MM?1/ (1/(k)) :0).toFixed(4)]);
}});
document.querySelectorAll('.hist').forEach(h=>{{ let f=12.5; while(h.scrollHeight>h.clientHeight+1 && f>9){{ f-=0.25; h.style.fontSize=f+'px'; }} h.dataset.f=f; }});
window.__rapport=rapport;
</script></body></html>'''
os.makedirs(RAC+"/_coups_de_pouce_tmp",exist_ok=True); open(RAC+"/_coups_de_pouce_tmp/livret.html","w",encoding="utf-8").write(doc)
socketserver.ThreadingTCPServer.allow_reuse_address=True
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=socketserver.ThreadingTCPServer(("127.0.0.1",PORT), functools.partial(Hd, directory=RAC)); threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        nav=await p.chromium.launch(**({"executable_path":os.environ["CHROMIUM"]} if os.environ.get("CHROMIUM") else {"channel":"chromium"}))
        pg=await nav.new_page(viewport={"width":794,"height":1123})
        await pg.goto(f"http://127.0.0.1:{PORT}/_coups_de_pouce_tmp/livret.html", wait_until="networkidle")
        await pg.evaluate("document.fonts.ready")
        await pg.evaluate("document.querySelectorAll('.hist').forEach(h=>{ let f=12.5; h.style.fontSize=f+'px'; while(h.scrollHeight>h.clientHeight+1 && f>9){ f-=0.25; h.style.fontSize=f+'px'; } h.dataset.f=f; })")
        tetes=await pg.evaluate("""() => [...document.querySelectorAll('.tete:not(.grande)')].map(t=>{ const sp=t.querySelector('span'), em=t.querySelector('em'); let f=15; sp.style.fontSize=f+'px';
            const trop=()=>{ const a=sp.getBoundingClientRect(), b=em.getBoundingClientRect(), c=t.getBoundingClientRect(); return a.right>b.left-11 || b.right>c.right-20; };
            while(trop() && f>9){ f-=0.25; sp.style.fontSize=f+'px'; } return [f, trop()]; })""")
        assert not any(t[1] for t in tetes), tetes
        print("titres réduits:", [t[0] for t in tetes if t[0]<15])
        r=await pg.evaluate("""() => { const o=[]; document.querySelectorAll('.pb').forEach(pb=>{ const q=s=>pb.querySelector(s); const dep=e=>e?[e.scrollHeight-e.clientHeight, e.scrollWidth-e.clientWidth]:null;
            const sv=q('svg'); let svin=null, k=null; if(sv){ const a=sv.getBoundingClientRect(), b=sv.parentElement.getBoundingClientRect(); svin=[a.left>=b.left-1,a.right<=b.right+1,a.top>=b.top-1,a.bottom<=b.bottom+1].every(Boolean); k=a.width/sv.viewBox.baseVal.width; }
            o.push({code:pb.dataset.code, pb:dep(pb), duo:dep(q('.duo')), hist:dep(q('.hist')), carte:dep(q('.carte')), f:+q('.hist').dataset.f, svin, k}); });
            return {pbs:o, pages:[...document.querySelectorAll('.page')].map(p=>p.scrollHeight-p.clientHeight)}; }""")
        json.dump(r, open(os.path.join(SORTIE,"mesures.json"),"w"))
        bad=[x for x in r["pbs"] if any(v and max(v)>1 for v in (x["pb"],x["duo"],x["hist"],x["carte"])) or x["svin"] is False]
        print("pages (débordement):", r["pages"]); print("blocs en défaut:", bad)
        print("polices histoire < 12.5:", [(x["code"],x["f"]) for x in r["pbs"] if x["f"]<12.5])
        print("échelle min des dessins (px par unité):", sorted((round(x["k"],4),x["code"]) for x in r["pbs"] if x["k"])[:8])
        assert len(r["pages"])==18 and not any(r["pages"]) and not bad
        for n in (1,2,3): await pg.pdf(path=os.path.join(SORTIE,f"livret_splat_histoires_{n}_coups_de_pouce.pdf"), format="A4", print_background=True, page_ranges=f"{6*n-5}-{6*n}")
        await nav.close()
asyncio.run(main())
json.dump(controle, open(os.path.join(SORTIE,"controle.json"),"w"), ensure_ascii=False)
print(len(controle),"problèmes contrôlés")
import shutil, subprocess
# Les dessins de l'outil s'écrivent en DejaVu Sans, comme tous les livrets SPLAT! : si system-ui tombe sur une autre
# police (Inter : les mots mal écrits sur les taches, 12/12/2026), le rendu s'arrête. Remède : le fonts.conf de livret-1/README.md.
for n in (1,2,3):
    f=os.path.join(SORTIE,f"livret_splat_histoires_{n}_coups_de_pouce.pdf")
    noms={l.split()[0].split("+")[-1] for l in subprocess.run(["pdffonts",f],capture_output=True,text=True,check=True).stdout.splitlines()[2:] if l.strip()}
    autres=sorted(x for x in noms if not x.startswith(("Poppins","DejaVuSans","SplatLettres")))
    if autres or not any(x.startswith("DejaVuSans") for x in noms): raise SystemExit(f"{f} : polices inattendues {autres} (system-ui doit être DejaVu Sans)")
shutil.rmtree(RAC+"/_coups_de_pouce_tmp")
