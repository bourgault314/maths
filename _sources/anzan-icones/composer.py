import numpy as np
from PIL import Image, ImageFilter, ImageDraw
D='/home/claude/maths/_serveur/public/images/menu/'
def lire(n): return np.asarray(Image.open(D+n+'.webp').convert('RGBA')).astype(float)
b=lire('boulier'); H,W=b.shape[:2]
# le fond : le rond d'origine, le boulier et son ombre effacés (chaque ligne interpolée d'un bord à l'autre)
yy,xx=np.mgrid[0:H,0:W]; alpha=b[...,3]
# soroban : le bleu du cadre délimite un rectangle arrondi
r,g,bl=b[...,0],b[...,1],b[...,2]
bleu=(bl>r+40)&(alpha>250)
ys,xs=np.where(bleu); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); print('soroban',x0,x1,y0,y1)
fond=b[...,:3].copy(); g0,g1=max(x0-42,0),x1+42
for y in range(max(y0-30,0),min(y1+34,H)):
    li=np.where(alpha[y]>250)[0]; p,q=max(g0,li[0]+14),min(g1,li[-1]-14)
    if q-p<10: continue
    A_=b[y,max(p-5,li[0]):p+1,:3].mean(0); B_=b[y,q:min(q+6,li[-1]),:3].mean(0); t=np.linspace(0,1,q-p+1)[:,None]
    fond[y,p:q+1]=A_*(1-t)+B_*t
lis=np.asarray(Image.fromarray(fond.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(5))).astype(float)
zone=np.zeros((H,W),bool); zone[max(y0-30,0):y1+34,g0:g1]=True
fond=np.where((zone&(alpha>250))[...,None],lis,fond)
masque=Image.new('L',(W*4,H*4),0); ImageDraw.Draw(masque).rounded_rectangle([x0*4,y0*4,(x1+1)*4-1,(y1+1)*4-1],radius=30*4,fill=255)
m=np.asarray(masque.resize((W,H),Image.LANCZOS)).astype(float)/255
dedans=(alpha>250)
ombre=np.where(dedans&zone,np.clip(b[...,:3].mean(2)/np.maximum(fond.mean(2),1),0,1),1)*(1-m)+m
ombre=np.where(ombre>.97,1,ombre)
def tf(im,e,dx,dy,mode):
    # même transformation que le CSS : échelle e autour du centre, puis décalage (en px sur 480)
    c=W/2; return im.transform((W,H),Image.AFFINE,(1/e,0,c-(c+dx)/e,0,1/e,c-(c+dy)/e),mode)
sor=np.dstack([b[...,:3],m*255]).clip(0,255).astype('uint8')
# les signes blancs de Défi calcul
dc=lire('defi-calcul'); mx=dc[...,:3].max(2); mn=dc[...,:3].min(2); sat=(mx-mn)/np.maximum(mx,1)
a=np.clip((0.42-sat)/0.30,0,1)*(dc[...,3]>250)
def signe(x0,y0,x1,y1):
    s=int(W/330*1)  # coordonnées de la planche : vignettes 330, image 320 → 480
    X0,Y0,X1,Y1=[int(v*1.5) for v in (x0,y0,x1,y1)]
    al=a[Y0:Y1,X0:X1]; ys,xs=np.where(al>.3); Y0b,Y1b,X0b,X1b=ys.min()-2,ys.max()+3,xs.min()-2,xs.max()+3
    gris=np.repeat(dc[Y0:Y1,X0:X1,:3].min(2)[...,None],3,2); gris=np.clip(gris*1.06+6,0,255)
    im=np.dstack([gris,al*255])[max(Y0b,0):Y1b,max(X0b,0):X1b]
    return Image.fromarray(im.clip(0,255).astype('uint8'),'RGBA')
S={'plus':signe(50,45,150,155),'moins':signe(155,65,260,135),'fois':signe(55,160,145,260),'divise':signe(155,150,260,270)}
for n,i in S.items(): print(n,i.size)
E_,DX,DY=0.88,-46,0
def composer(nom,haut,bas):
    sh=Image.fromarray((ombre*255).clip(0,255).astype('uint8'),'L'); sh2=np.asarray(tf(sh,E_,DX,DY,Image.BICUBIC)).astype(float)/255
    sh2=np.where(sh2<0.02,1,sh2)
    out=fond*sh2[...,None]
    base=Image.fromarray(np.dstack([out,alpha]).clip(0,255).astype('uint8'),'RGBA')
    base=Image.alpha_composite(base,tf(Image.fromarray(sor,'RGBA'),E_,DX,DY,Image.BICUBIC))
    for n,cy in ((haut,172),(bas,308)):
        i=S[n]; t=112/max(i.size); i=i.resize((round(i.width*t),round(i.height*t)),Image.LANCZOS)
        x=372-i.width//2; y=cy-i.height//2
        omb=Image.new('RGBA',(W,H),(0,0,0,0)); omb.paste(Image.new('RGBA',i.size,(90,10,20,120)),(x+3,y+8),i.getchannel('A')); omb=omb.filter(ImageFilter.GaussianBlur(7))
        base=Image.alpha_composite(base,omb); cal=Image.new('RGBA',(W,H),(0,0,0,0)); cal.paste(i,(x,y)); base=Image.alpha_composite(base,cal)
    al=np.asarray(base).copy(); al[...,3]=alpha.astype('uint8'); base=Image.fromarray(al,'RGBA')
    base.save(f'/home/claude/build/ico/{nom}.webp',quality=90,method=6); return base
P=composer('boulier-plus','plus','moins'); F=composer('boulier-fois','fois','divise')
pl=Image.new('RGB',(1700,560),'#eef6ff')
for k,i in enumerate([Image.open(D+'boulier.webp').convert('RGBA'),P,F]): pl.paste(i,(10+k*490,10),i)
x=1490
for t in (64,40,28):
    for k,i in enumerate([P,F]): j=i.resize((t,t),Image.LANCZOS); pl.paste(j,(x+k*80,20+(64-t)+ {64:0,40:90,28:160}[t]),j)
# bandes par-dessus, même transformation
j=P.copy()
for n in ('c1','d2','u5'): j=Image.alpha_composite(j,tf(Image.open(D+f'boulier-{n}.webp').convert('RGBA'),E_,DX,DY,Image.BICUBIC))
jj=j.resize((190,190),Image.LANCZOS); pl.paste(jj,(1490,320),jj)
pl.save('/tmp/sh/ico2.png')
