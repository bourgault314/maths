# -*- coding: utf-8 -*-
"""Les coups de pouce des histoires de SPLAT! — étape 1 : tirer dans l'outil la carte cachée de chaque problème
(les graines de livret-N/graines.py), et l'écrire dans cartes.json. Voir README.md."""
import asyncio, functools, http.server, socketserver, threading, sys, json, importlib, os
from playwright.async_api import async_playwright
ICI=os.path.dirname(os.path.abspath(__file__))
RAC=os.environ.get("MATHS_RACINE") or os.path.abspath(os.path.join(ICI,"..","..","..")); base=RAC+"/_sources/livret-splat-histoires/"
SORTIE=os.environ.get("HISTOIRES_SORTIE") or ICI; PORT=int(os.environ.get("PORT","8153"))
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(("127.0.0.1",PORT), functools.partial(Hd, directory=RAC)); threading.Thread(target=srv.serve_forever,daemon=True).start()
JS="""(opt) => { const NS='http://www.w3.org/2000/svg'; const rng=makeRng(String(opt.graine)); const card= opt.fam==='C'?genInvestigate(rng): opt.fam==='N'?genNumbered(rng): opt.fam==='D'?genSystem(rng): genEquationStep(rng); const c0=cards[0]; if(opt.paquets && card.visible){ if(card.visible.reduce((a,b)=>a+b,0)!==opt.paquets.reduce((a,b)=>a+b,0)) throw new Error('paquets'); card.visible=opt.paquets.slice(); } if(opt.fam!=='B') assignPositions(card, rng); const meme=JSON.stringify(c0.hidden)===JSON.stringify(card.hidden)&&JSON.stringify(c0.visible)===JSON.stringify(card.visible);
 const sv=document.createElementNS(NS,'svg'); sv.setAttribute('viewBox','0 0 1600 2200'); sv.setAttribute('width','1600'); sv.setAttribute('height','2200'); document.body.appendChild(sv);
 renderCardIntoSvg(sv, opt.fam==='B'?c0:card, 'statement', opt);
 sv.querySelectorAll('rect').forEach(r=>{ if(r.getAttribute('width')==='1600') r.remove(); });
 sv.querySelectorAll('text').forEach(t => { const cs = getComputedStyle(t); t.setAttribute('font-family', cs.fontFamily); t.setAttribute('font-style', cs.fontStyle); t.setAttribute('font-weight', cs.fontWeight); });
 let x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;
 sv.querySelectorAll('path, circle, text, rect, line, ellipse, polygon').forEach(el=>{ const b=el.getBBox(); if(!b.width&&!b.height) return; if(b.width>=1500||b.height>=1500) return; if(getComputedStyle(el).display==='none'||el.closest('[display="none"]')) return;
   x1=Math.min(x1,b.x);y1=Math.min(y1,b.y);x2=Math.max(x2,b.x+b.width);y2=Math.max(y2,b.y+b.height); });
 const cs=getComputedStyle(document.body); const html=sv.innerHTML.replace(/var\\((--[\\w-]+)\\)/g,(m,n)=>cs.getPropertyValue(n).trim()||m);
 const textes=[...sv.querySelectorAll('text')].map(t=>t.textContent); sv.remove();
 const clean=(o,d=0)=>{ if(o===null||typeof o!=='object') return o; if(d>5) return null; if(Array.isArray(o)) return o.map(x=>clean(x,d+1)); const r={}; for(const k in o){ if(typeof o[k]!=='function') r[k]=clean(o[k],d+1);} return r; };
 return {meme, html, bb:[x1,y1,x2-x1,y2-y1], textes, total:card.total, family:card.family, hidden:card.hidden, visible:card.visible, rel:clean(card._rel), sys:clean(card._sys), eq:clean(card._eq), keys:Object.keys(card)}; }"""
async def main():
    out={}
    async with async_playwright() as p:
        nav=await p.chromium.launch(**({"executable_path":os.environ["CHROMIUM"]} if os.environ.get("CHROMIUM") else {"channel":"chromium"}))
        pg=await nav.new_page(viewport={"width":1200,"height":900})
        for n in (1,2,3):
            for m in ("problemes","graines","habillage"): sys.modules.pop(m,None)
            sys.path.insert(0, base+f"livret-{n}")
            P=importlib.import_module("problemes"); G=importlib.import_module("graines"); HB=importlib.import_module("habillage"); sys.path.pop(0)
            for f in P.FICHES:
                for pb in f[3]:
                    c=pb["code"]
                    if c not in G.CARTES: out[c]=None; continue
                    g=G.CARTES[c]; fam,q,graine=g[0],g[1],g[2]
                    if fam=="B":
                        url=f"http://127.0.0.1:{PORT}/outils/splat_equations.html?{q.replace('&cards=1','')}&cards=1&seed={graine}&view=equation&unknown=question"; opt={"sixParPage":True,"graine":graine,"fam":fam}
                    else:
                        url=f"http://127.0.0.1:{PORT}/outils/splat.html?{q.replace('&cards=1','')}&cards=1&seed={graine}&unknown=question"; opt={"plateauEntier":True,"graine":graine,"fam":fam}
                    opt['paquets']=HB.H.get(c,{}).get('paquets')
                    await pg.goto(url, wait_until="networkidle"); await pg.wait_for_timeout(250)
                    try:
                        r=await pg.evaluate(JS,opt)
                    except Exception as e:
                        r={"erreur":str(e)[:300]}
                    r["fam"]=fam; r["extra"]=g[3] if len(g)>3 else None
                    out[c]=r
                    print(c, fam, r.get("meme"), r.get("total"), r.get("hidden"), r.get("visible"), [round(v) for v in r.get("bb",[])], r.get("erreur",""), flush=True)
        await nav.close()
    import html as hh
    cells="".join(f'<div><b>{c}</b><svg viewBox="{" ".join(str(v) for v in r["bb"])}" xmlns="http://www.w3.org/2000/svg">{r["html"]}</svg></div>' for c,r in out.items() if r and "html" in r)
    open(RAC+"/_coups_de_pouce_planche.html","w").write('<meta charset="utf-8"><style>body{margin:0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;font:12px sans-serif}div{border:1px solid #999}svg{width:100%;display:block}</style>'+cells)
    async with async_playwright() as p:
        nav=await p.chromium.launch(**({"executable_path":os.environ["CHROMIUM"]} if os.environ.get("CHROMIUM") else {"channel":"chromium"}))
        pg=await nav.new_page(viewport={"width":1400,"height":900})
        await pg.goto(f"http://127.0.0.1:{PORT}/_coups_de_pouce_planche.html"); await pg.screenshot(path=os.path.join(SORTIE,"planche.png"), full_page=True); await nav.close()
    os.remove(RAC+"/_coups_de_pouce_planche.html")
    json.dump(out, open(os.path.join(SORTIE,"cartes.json"),"w",encoding="utf-8"), ensure_ascii=False)
asyncio.run(main())
