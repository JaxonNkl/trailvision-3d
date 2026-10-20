from pathlib import Path
import math
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1]/'public'/'images'
root.mkdir(exist_ok=True)
def project(x,y):
 h=1.12*math.exp(-((x+.36)**2/.18))*math.exp(-((y-.50)**2/.65))+.8*math.exp(-((x-.5)**2/.19))*math.exp(-((y-.3)**2/.7))+.11*math.sin(x*7+y*4)
 return (400+x*270+(y-.5)*155,480+y*190-h*230)
lines=[]
for row in range(45):
 y=row/44
 lines.append([project(-1+i/80*2,y) for i in range(81)])
route=[project(-.78+i/95*1.6,.48+.09*math.sin(i/95*4)) for i in range(96)]
poly=lambda points:' '.join(f'{x:.1f},{y:.1f}' for x,y in points)
svg='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="720" viewBox="0 0 800 720"><defs><radialGradient id="glow"><stop stop-color="#60876a" stop-opacity=".24"/><stop offset="1" stop-color="#151d1c" stop-opacity="0"/></radialGradient><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#b7d8bb" stop-opacity=".3"/><stop offset="1" stop-color="#b7d8bb" stop-opacity=".08"/></linearGradient></defs><ellipse cx="430" cy="385" rx="390" ry="310" fill="url(#glow)"/>'
for n,line in enumerate(lines): svg+=f'<polyline points="{poly(line)}" fill="none" stroke="#a8c9aa" stroke-opacity="{.12+.22*n/44:.3f}" stroke-width=".9"/>'
svg+=f'<polyline points="{poly(route)}" fill="none" stroke="#9ce5ca" stroke-opacity=".08" stroke-width="15"/><polyline points="{poly(route)}" fill="none" stroke="#9ce5ca" stroke-width="2.5"/>'
for x,y in [route[0],route[-1]]:svg+=f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="#f3e2b6" stroke="#1d2a22" stroke-width="2"/>'
svg+='</svg>'
design=root.parent.parent/'docs'/'design'
design.mkdir(parents=True,exist_ok=True)
(design/'atlas-ridge.svg').write_text(svg)
# Original illustrative artwork, with a PNG for social previews.
im=Image.new('RGB',(1200,630),'#151d1c');d=ImageDraw.Draw(im)
for n,line in enumerate(lines):d.line([(x*.95+440,y*.95-55) for x,y in line],fill=(55+int(n*.6),77+int(n*.7),65+int(n*.6)),width=1)
d.line([(x*.95+440,y*.95-55) for x,y in route],fill='#9ce5ca',width=3)
font='/System/Library/Fonts/SFNS.ttf'
d.text((65,66),'TRAILVISION',font=ImageFont.truetype(font,26),fill='#9ce5ca')
d.text((65,115),'Karkonosze · Izery · Tatry · Bieszczady',font=ImageFont.truetype(font,22),fill='#adbbb3')
d.text((62,182),'Twoje góry.',font=ImageFont.truetype(font,72),fill='#f2efe6')
d.text((62,266),'Twój szlak.',font=ImageFont.truetype(font,72),fill='#f2efe6')
d.text((62,355),'Twój plan.',font=ImageFont.truetype(font,72),fill='#9ce5ca')
d.text((65,540),'Mapa 3D · planowanie tras · Twój GPX',font=ImageFont.truetype(font,24),fill='#adbbb3')
im.save(root/'trailvision-share.png',optimize=True)
