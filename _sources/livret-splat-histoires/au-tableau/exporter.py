#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Les histoires de SPLAT! au tableau (12/12/2026) — les données de la page outils/histoires_splat.html.

Pour chaque problème des trois livrets (H1 à H15) et chaque défi du dos : l'énoncé, la question, les valeurs à
trouver (les noms de l'habillage), la phrase « Je réponds », le coup de pouce (la carte SPLAT! cachée et sa phrase
de lien, ceux des PDF « coups de pouce ») et le corrigé « ? » (le dessin du corrigé imprimé, tel quel).

Rien n'est redessiné ici : les dessins sortent des scripts des livrets (livret-N/render.py, dessins_outil ;
coups-de-pouce/tirer.py et render.py, sans imprimer). Les livrets et l'outil ne changent pas.

    CHROMIUM=/chemin/chrome python3 au-tableau/exporter.py      → outils/histoires_splat_partie_{1,2,3}.js

Comme les livrets : sous Linux, avec le fonts.conf de livret-1/README.md (system-ui = DejaVu Sans).
"""
import asyncio, ast, importlib, importlib.util, json, os, re, subprocess, sys, tempfile
from pathlib import Path

ICI = Path(__file__).resolve().parent
HIST = ICI.parent
RACINE = Path(os.environ.get("MATHS_RACINE") or HIST.parent.parent).resolve()
SORTIE = RACINE / "outils"          # histoires_splat_partie_1.js, _2.js, _3.js (une par partie : on ne charge que la sienne)
CHROME = os.environ.get("CHROMIUM")
LANCER = {"executable_path": CHROME} if CHROME else {"channel": "chromium"}


# « Jouer la carte » : l'adresse de graines.py ouvre la carte de l'énoncé, sauf trois fois. En 1.1 et 1.2, l'outil tire
# par l'équation choisie (genNumberedEquationPreset) et non par genNumbered comme le rendu du livret : la même graine
# donne d'autres nombres. En 9.2 (comme 1.2), le livret remplace les paquets de jetons par ceux de l'énoncé (habillage,
# « paquets ») : l'outil, lui, montrerait les siens. Ces graines-ci (cherchées le 12/12/2026) redonnent dans l'outil les
# nombres ET les paquets de l'énoncé (1.2 : 62 et 45 ; 9.2 : 4 et 2).
JEU = {"1.1": 328, "1.2": 33188, "9.2": 95}


def adresse_jeu(code, carte):
    if not carte:
        return None
    fam, q, graine = carte[0], carte[1], JEU.get(code, carte[2])
    page = "splat_equations.html" if fam == "B" else "splat.html"
    return f"/outils/{page}?{q.replace('&cards=1', '')}&cards=1&seed={graine}"


# ce que l'outil a tiré à cette adresse : comparé à l'énoncé (contrôle, le rendu s'arrête sinon)
JS_JEU = r"""() => { const c = cards[0]; const vals = c._eq ? [c._eq.x] : (c._sys ? Object.values(c._sys.values) : (c._rel ? c._rel.hiddenValues : c.hidden));
  return { total: c.total, valeurs: [...new Set(vals.map(Number))].sort((a, b) => a - b), visible: (c.visible || []).map(Number),
           plateaux: c._sys ? c._sys.boards.map(b => b.total) : null }; }"""


async def controler_jeux(nav, parties):
    import functools, http.server, socketserver, threading
    class Hd(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 8182), functools.partial(Hd, directory=str(RACINE)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    pg = await nav.new_page()
    n = 0
    try:
        for pt in parties:
            for f in pt["fiches"]:
                for pb in f["problemes"]:
                    if not pb["jouer"]:
                        continue
                    await pg.goto("http://127.0.0.1:8182" + pb["jouer"], wait_until="networkidle")
                    await pg.wait_for_timeout(150)
                    r = await pg.evaluate(JS_JEU)
                    attendu = sorted({v["v"] for v in pb["valeurs"]})
                    # la balance (H11) : la carte ne porte que 𝑥 ; 11.2 demande aussi le prix (38), qui n'est pas sur la carte
                    balance = "splat_equations" in pb["jouer"]
                    if (not set(r["valeurs"]) <= set(attendu)) if balance else r["valeurs"] != attendu:
                        raise SystemExit(f"{pb['code']} : « Jouer la carte » tire {r['valeurs']}, l’énoncé dit {attendu}")
                    if pb.get("paquets") and sorted(r["visible"]) != sorted(pb["paquets"]):
                        raise SystemExit(f"{pb['code']} : « Jouer la carte » montre les paquets {r['visible']}, l’énoncé {pb['paquets']}")
                    n += 1
    finally:
        await pg.close(); srv.shutdown(); srv.server_close()
    print(f"« Jouer la carte » : {n} cartes ouvertes dans l’outil, toutes aux nombres de leur énoncé")


def charger_livret(n):
    """livret-N/render.py comme module (ses problemes, graines, habillage à lui)."""
    for m in ("problemes", "graines", "habillage", "render_livret"):
        sys.modules.pop(m, None)
    os.environ["PORT"] = str(8170 + n)
    os.environ["MATHS_RACINE"] = str(RACINE)
    spec = importlib.util.spec_from_file_location(f"render_livret{n}", HIST / f"livret-{n}" / "render.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    sys.path.remove(str(HIST / f"livret-{n}"))
    return mod


def valeurs(hab, p):
    """Ce que l'élève doit trouver : chaque nom de l'habillage et sa valeur ; « le tout » : le total."""
    if "tout" in hab:
        return [{"nom": "total", "v": p["vals"]["t"]}]
    return [{"nom": nom, "v": int(v)} for v, nom in sorted(hab["noms"].items(), key=lambda kv: kv[0])]


def reponse(hab, p):
    if "reponse" not in hab:
        return p["reponse"]
    vals = {nom: v for v, nom in hab["noms"].items()}
    return re.sub(r"\{([^}]+)\}", lambda m: str(vals.get(m.group(1), m.group(0))), hab["reponse"])


async def corriges(n, nav):
    R = charger_livret(n)
    srv = R.serveur()
    try:
        corr, ex, defis = await R.dessins_outil(nav, False, False)
    finally:
        srv.shutdown(); srv.server_close()
    fiches = []
    for f in R.FICHES:
        pbs = []
        for k, p in enumerate(f[3], 1):
            hab = R.H[p["code"]]
            pbs.append(dict(code=p["code"], rang=k, texte=R.nb(p["texte"]), question=R.nb(p["question"]),
                            valeurs=valeurs(hab, p), reponse=R.nb(reponse(hab, p)), type=p["type"],
                            corrige=R.svg_vb(corr[False][p["code"]]), jouer=adresse_jeu(p["code"], R.CARTES.get(p["code"])),
                            paquets=hab.get("paquets")))
        fiches.append(dict(num=f[0], titre=R.nb(f[1]), monde=re.sub(r"<br>", " · ", R.MONDES[f[0]]), problemes=pbs))
    dos = []
    for p in R.DEFI:
        dos.append(dict(code=p["code"], texte=R.nb(p["texte"]), question=R.nb(p["question"]), reponse=R.nb(p["reponse"]),
                        corrige=R.svg_vb(defis[False][p["code"]]) if p["code"] in defis[False] else None))
    return dict(partie=n, fiches=fiches, defis=dos)


JS_CARTES = r"""() => { const o = {}; document.querySelectorAll('.pb').forEach(pb => {
  const c = pb.querySelector('.carte').cloneNode(true); c.querySelector('.lg') && c.querySelector('.lg').remove();
  c.querySelectorAll('svg').forEach(s => { s.removeAttribute('width'); s.removeAttribute('height'); s.style.width = ''; s.style.height = ''; });
  const leg = pb.querySelector('.leg');
  o[pb.dataset.code] = { classe: c.className, html: c.innerHTML, lien: leg ? leg.innerHTML : '' }; }); return o; }"""


async def coups_de_pouce(nav, tmp):
    """Les cartes des PDF « coups de pouce » : tirer.py, puis la page de render.py, sans l'imprimer."""
    env = dict(os.environ, HISTOIRES_SORTIE=tmp, MATHS_RACINE=str(RACINE), PORT="8180")
    subprocess.run([sys.executable, str(HIST / "coups-de-pouce" / "tirer.py")], env=env, check=True, stdout=subprocess.DEVNULL)
    src = (HIST / "coups-de-pouce" / "render.py").read_text(encoding="utf-8")
    coupe = src.index("socketserver.ThreadingTCPServer.allow_reuse_address")
    src = src[:coupe]
    old = dict(os.environ); os.environ.update(env)
    g = {"__file__": str(HIST / "coups-de-pouce" / "render.py"), "__name__": "cdp"}
    try:
        exec(compile(src, "coups-de-pouce/render.py", "exec"), g)
    finally:
        os.environ.clear(); os.environ.update(old)
    page = RACINE / "_coups_de_pouce_tmp" / "livret.html"
    import functools, http.server, socketserver, threading
    class Hd(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 8181), functools.partial(Hd, directory=str(RACINE)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        pg = await nav.new_page(viewport={"width": 794, "height": 1123})
        await pg.goto("http://127.0.0.1:8181/_coups_de_pouce_tmp/livret.html", wait_until="networkidle")
        await pg.evaluate("document.fonts.ready")
        cartes = await pg.evaluate(JS_CARTES)
        await pg.close()
    finally:
        srv.shutdown(); srv.server_close()
        page.unlink(); page.parent.rmdir()
    return cartes


async def principal():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        nav = await p.chromium.launch(**LANCER)
        parties = [await corriges(n, nav) for n in (1, 2, 3)]
        await controler_jeux(nav, parties)
        with tempfile.TemporaryDirectory() as tmp:
            cartes = await coups_de_pouce(nav, tmp)
        await nav.close()
    n = 0
    for pt in parties:
        for f in pt["fiches"]:
            for pb in f["problemes"]:
                pb["pouce"] = cartes[pb["code"]]
                n += 1
    assert n == 60, n
    for pt in parties:
        f = SORTIE / f"histoires_splat_partie_{pt['partie']}.js"
        f.write_text("/* Les histoires de SPLAT! au tableau, partie " + str(pt["partie"]) + " : les données (fabriquées par "
                     "_sources/livret-splat-histoires/au-tableau/exporter.py, ne pas modifier à la main). */\n"
                     "window.HISTOIRES_SPLAT = window.HISTOIRES_SPLAT || {};\n"
                     f"window.HISTOIRES_SPLAT[{pt['partie']}] = " + json.dumps(pt, ensure_ascii=False, separators=(",", ":")) + ";\n",
                     encoding="utf-8")
        print(f"partie {pt['partie']} → {f.name} ({f.stat().st_size // 1024} Ko)")
    print(f"{n} problèmes, {sum(len(p['defis']) for p in parties)} défis")

if __name__ == "__main__":
    asyncio.run(principal())
