"""Original, approximate reconstruction from the user's visual references.
Units: meters. Authoring Z-up; exported glTF uses Y-up.
Requires numpy and Pillow. Does not contain Sketchfab geometry or textures.
"""
from pathlib import Path
import math,json,struct,io,random
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
random.seed(38)
ROOT=Path(__file__).resolve().parents[1]
materials=[];meshes=[];textures=[]
def texture(name,kind):
 rng=np.random.default_rng(31 if kind=='metal' else 32);w=h=512
 if kind=='metal':
  noise=rng.normal(0,3,(h,w)); streak=rng.normal(0,5,(1,w)); shade=np.sin(np.arange(w)*.13)[None,:]*2
  base=np.clip(143+noise+streak+shade,0,255)
  arr=np.stack([base*.80,base*.94,base],axis=-1).astype('uint8');im=Image.fromarray(arr)
  dr=ImageDraw.Draw(im)
  for x in range(0,w,32):dr.line((x,0,x,h),fill=(51,67,72),width=2);dr.line((x+2,0,x+2,h),fill=(134,148,148),width=1)
  for y in [128,256,384]:dr.line((0,y,w,y),fill=(72,85,87),width=1)
 else:
  im=Image.new('RGB',(512,512),(68,70,66));dr=ImageDraw.Draw(im)
  for row in range(12):
   y=row*44;offset=-25 if row%2 else 0
   for col in range(10):
    x=offset+col*61;v=random.randrange(100,155)
    dr.rounded_rectangle((x+2,y+2,x+random.randrange(50,59),y+39),radius=4,fill=(v,int(v*.98),int(v*.91)))
 b=io.BytesIO();im.save(b,format='JPEG',quality=90);textures.append((name,b.getvalue()));return len(textures)-1
def mat(name,color,metal=0,rough=.7,tex=None):
 p={'baseColorFactor':[*color,1],'metallicFactor':metal,'roughnessFactor':rough}
 if tex is not None:p['baseColorTexture']={'index':tex}
 materials.append({'name':name,'pbrMetallicRoughness':p,'doubleSided':False});return len(materials)-1
roof=mat('Patinated zinc roof with standing seams',[.92,.96,.98],.18,.72,texture('zinc','metal'))
stone=mat('Stone foundations',[.85,.85,.82],0,.94,texture('stone','stone'))
wall=mat('Weathered silver vertical cladding',[.47,.52,.52],.30,.78)
frame=mat('Light grey metal window frames',[.64,.69,.68],.55,.46)
edge=mat('Dark roof edges and gutters',[.20,.27,.29],.55,.64)
rail=mat('Weathered steel railings',[.38,.44,.43],.65,.5)
dark=mat('Vent openings',[.07,.10,.11],.1,.94)
glass=[mat('Opaque reflective glass '+str(i),[.18+i*.018,.28+i*.015,.32+i*.014],.30,.23) for i in range(7)]
# Batch all geometry sharing a material into a small number of primitives.
batches={}
def add(name,v,f,m,uv=None,normals=None):
 v=np.asarray(v,dtype=float);f=np.asarray(f,dtype=np.uint32)
 if uv is None:uv=np.zeros((len(v),2))
 if normals is None:
  normals=np.zeros_like(v)
  for tri in f:
   a,b,c=v[tri];n=np.cross(b-a,c-a);l=np.linalg.norm(n)
   if l:n=n/l
   for idx in tri:normals[idx]+=n
  lengths=np.linalg.norm(normals,axis=1);normals/=np.maximum(lengths[:,None],1e-10)
 bucket=batches.setdefault(m,{'v':[],'f':[],'uv':[],'n':[],'count':0})
 bucket['v'].append(v);bucket['f'].append(f+bucket['count']);bucket['uv'].append(np.array(uv));bucket['n'].append(normals);bucket['count']+=len(v)
def quad(name,pts,m,uv=None):add(name,pts,[[0,1,2],[0,2,3]],m,uv)
def box(name,c,size,m):
 x,y,z=c;a,b,d=np.array(size)/2
 v=[(x+sx*a,y+sy*b,z+sz*d) for sx,sy,sz in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
 for ids in [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]:quad(name,[v[i] for i in ids],m,[[0,0],[1,0],[1,1],[0,1]])
def lathe(name,c,profile,m,n=128,repeat=1,lean=(0,0)):
 v=[];uv=[];norm=[];f=[]
 for j,(r,z) in enumerate(profile):
  prev=profile[max(0,j-1)];nxt=profile[min(len(profile)-1,j+1)];dr=nxt[0]-prev[0];dz=nxt[1]-prev[1];length=math.hypot(dz,dr) or 1
  for i in range(n+1):
   t=i/n*2*math.pi;v.append((c[0]+r*math.cos(t)+lean[0]*(1-j/(len(profile)-1)),c[1]+r*math.sin(t)+lean[1]*(1-j/(len(profile)-1)),z));uv.append((i/n*repeat,j/(len(profile)-1)));norm.append((math.cos(t)*dz/length,math.sin(t)*dz/length,-dr/length))
 for j in range(len(profile)-1):
  for i in range(n):
   a=j*(n+1)+i;b=a+1;d=a+n+1;e=d+1;f.extend([[a,b,d],[b,e,d]])
 add(name,v,f,m,uv,np.array(norm))
def pipe(name,a,b,r,m,n=8):
 a=np.array(a);b=np.array(b);direction=b-a;direction/=np.linalg.norm(direction)
 other=np.array([0,0,1]) if abs(direction[2])<.9 else np.array([1,0,0]);u=np.cross(direction,other);u/=np.linalg.norm(u);w=np.cross(direction,u)
 v=[]
 for p in [a,b]:
  for i in range(n):v.append(p+r*(u*math.cos(i*2*math.pi/n)+w*math.sin(i*2*math.pi/n)))
 f=[]
 for i in range(n):j=(i+1)%n;f.extend([[i,j,n+i],[j,n+j,n+i]])
 add(name,v,f,m)
def ring(c,r,z,m,radius=.035,n=96):
 for i in range(n):
  a=i*2*math.pi/n;b=(i+1)*2*math.pi/n;pipe('circular rail',(c[0]+r*math.cos(a),c[1]+r*math.sin(a),z),(c[0]+r*math.cos(b),c[1]+r*math.sin(b),z),radius,m,5)
def windows(c,r,z0,z1,count):
 # Solid glass quadrilaterals with individual mullions, lower and upper sills.
 for i in range(count):
  t0=(i+.06)/count*2*math.pi;t1=(i+.94)/count*2*math.pi
  pts=[(c[0]+r*math.cos(t),c[1]+r*math.sin(t),z) for t,z in [(t0,z0),(t1,z0),(t1,z1),(t0,z1)]]
  quad('glass',pts,glass[random.randrange(len(glass))])
  t=i/count*2*math.pi;x=c[0]+(r+.035)*math.cos(t);y=c[1]+(r+.035)*math.sin(t)
  pipe('vertical mullion',(x,y,z0-.08),(x,y,z1+.08),.045,frame,6)
 for z in [z0-.07,z1+.07]:lathe('window frame band',c,[(r-.08,z-.05),(r+.08,z-.05),(r+.08,z+.05),(r-.08,z+.05)],frame,n=128)
def dome(c,r,z0,top):
 # Shallow, curved saucer roof with a wide projecting lip.
 profile=[(r+.15,z0-.12),(r+.25,z0),(r,z0+.12),(r*.86,z0+(top-z0)*.30),(r*.63,z0+(top-z0)*.65),(r*.34,z0+(top-z0)*.91),(.55,top),(.01,top)]
 lathe('curved standing-seam roof',c,profile,roof)
 lathe('folded eaves',c,[(r+.25,z0-.22),(r+.25,z0+.015),(r+.08,z0+.05)],edge)
 # Raised radial seams follow the roof profile, rather than a flat cone.
 for i in range(72):
  t=i*2*math.pi/72
  for (r0,zA),(r1,zB) in zip(profile[2:6],profile[3:7]):
   pipe('roof standing seam',(c[0]+r0*math.cos(t),c[1]+r0*math.sin(t),zA+.025),(c[0]+r1*math.cos(t),c[1]+r1*math.sin(t),zB+.025),.018,edge,4)
def skirt(c,r,z0,z1,material):lathe('circular structure',c,[(.01,z0),(r,z0),(r,z1),(.01,z1)],material,repeat=6)
low=(-10,-4);mid=(9,1);top=(0,7)
# Foundations and genuine occupied volumes; no broad white pedestal.
skirt(low,9.6,0,2.1,stone);skirt(low,11.6,2.0,2.9,wall)
windows(low,11.72,2.9,4.35,76);lathe('lower saucer underside',low,[(9.7,1.8),(12.5,2.7),(12.6,2.85)],wall)
dome(low,12.7,4.5,7.1)
# Drum-shaped glazed skylight on the lower roof.
skirt(low,2.25,6.65,7.1,edge);windows(low,2.25,7.05,7.85,22);dome(low,2.5,7.9,8.25)
# Medium disc: distinct base storey and balcony lip.
skirt(mid,7.8,0,2.1,stone);skirt(mid,8.55,2.1,4.8,wall)
for i in range(20):
 t=i*2*math.pi/20;r=8.58
 if i%3==0:continue
 # Rectangular lower storey windows mapped tangentially onto the circular wall.
 tangent=np.array([-math.sin(t),math.cos(t),0]);center=np.array([mid[0]+r*math.cos(t),mid[1]+r*math.sin(t),3.65]);pts=[center+tangent*a+np.array([0,0,z]) for a,z in [(-.43,-.55),(.43,-.55),(.43,.55),(-.43,.55)]];quad('base windows',pts,glass[2])
lathe('middle underside',mid,[(8.55,4.55),(10.25,5.1),(10.25,5.35),(9.65,5.35)],wall)
windows(mid,9.55,5.45,7.25,68);dome(mid,10.15,7.45,10.1)
skirt(mid,1.5,9.8,10.2,edge);windows(mid,1.5,10.15,10.8,16);dome(mid,1.8,10.85,11.15)
# Tapered, slightly leaning central circulation tower.
lathe('tower cladding',top,[(3.8,.1),(3.4,4.0),(2.9,8.0),(2.65,12.7),(2.7,13.1)],wall,n=48,lean=(0,-3))
for i in range(36):
 t=i*2*math.pi/36;pipe('vertical tower panel seam',(top[0]+3.77*math.cos(t),top[1]+3.77*math.sin(t)-3,.3),(top[0]+2.68*math.cos(t),top[1]+2.68*math.sin(t),12.8),.016,edge,4)
# Connector corridors tucked between discs and tower.
box('lower connector',(-4,2,3.6),(6,4.5,3.1),wall);box('upper connector',(4,4,5.0),(6,3.5,3.3),wall)
lathe('upper saucer bowl',top,[(2.65,12.5),(5.9,13.3),(6.1,13.6),(5.6,13.75)],edge)
windows(top,5.15,13.8,15.5,48)
lathe('upper shallow roof',top,[(5.7,15.55),(4.9,16.3),(3.9,16.55),(.01,16.55)],roof)
lathe('flat roof observation platform',top,[(.01,16.55),(3.95,16.55),(3.95,16.67),(.01,16.67)],edge)
# Walkaround guardrails and rooftop instrument terrace.
for r,z in [(5.82,13.85),(5.82,14.18),(3.88,17.5),(3.88,17.05)]:ring(top,r,z,rail)
for r,z0,z1,count in [(5.82,13.55,14.2,48),(3.88,16.65,17.52,28)]:
 for i in range(count):
  t=i*2*math.pi/count;pipe('railing post',(top[0]+r*math.cos(t),top[1]+r*math.sin(t),z0),(top[0]+r*math.cos(t),top[1]+r*math.sin(t),z1),.027,rail,6)
# Mast, crossarms, instrument boxes, ladders, cabinets and small satellite dish.
pipe('main antenna',(0,7,16.6),(0,7,24.0),.075,frame,10)
for z,l in [(18.6,1.4),(20.3,1.0),(21.4,.75)]:pipe('antenna crossarm',(-l,7,z),(l,7,z),.035,rail,6)
for c in [(-1.5,7.7,17.1),(1.8,7.4,17.1),(.4,5.5,17.0)]:box('instrument cabinet',c,(.7,.55,.8),frame)
for z in np.arange(16.7,20.0,.26):pipe('mast ladder rung',(-.25,7.2,z),(.25,7.2,z),.018,rail,5)
for x in [-.26,.26]:pipe('ladder rail',(x,7.2,16.7),(x,7.2,20),.025,rail,6)
# Roof vents and a rectangular chimney, as visible on the reference photos.
box('lower chimney',(-16,-5,6.8),(.85,.75,2.2),wall);box('chimney cap',(-16,-5,7.95),(1.05,.9,.15),edge)
for x,y,z in [(-16,-8,6.0),(-8,-11,5.9),(6,-5,9.0),(13,3,9.1)]:
 pipe('vent pipe',(x,y,z),(x,y,z+.45),.11,frame,10);lathe('vent cap',(x,y),[(.23,z+.45),(.12,z+.58),(.01,z+.58)],frame,n=16)
# Short entrance staircase, kept inside the building's immediate footprint.
for i in range(8):box('entrance step',(-.2,-8.8-i*.31,.16+i*.16),(2.1,.35,.22),stone)
for side in [-1,1]:pipe('stair handrail',(-.2+side*1.1,-9,1.25),(-.2+side*1.1,-11.1,2.45),.035,rail,8)
# Export a compact self-contained binary glTF.
gltf={'asset':{'version':'2.0','generator':'TRAILVISION reference-based reconstruction','copyright':'Original procedural geometry; dimensions approximate.'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':materials,'accessors':[],'bufferViews':[],'buffers':[{'byteLength':0}],'images':[],'textures':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}]};binary=bytearray()
def view(data,target=None):
 while len(binary)%4:binary.append(0)
 offset=len(binary);binary.extend(data);v={'buffer':0,'byteOffset':offset,'byteLength':len(data)}
 if target:v['target']=target
 gltf['bufferViews'].append(v);return len(gltf['bufferViews'])-1
def accessor(arr,typ,component):
 arr=np.ascontiguousarray(arr);v=view(arr.tobytes(),34963 if typ=='SCALAR' else 34962);a={'bufferView':v,'componentType':component,'count':len(arr),'type':typ}
 if typ=='VEC3':a.update(min=arr.min(axis=0).tolist(),max=arr.max(axis=0).tolist())
 gltf['accessors'].append(a);return len(gltf['accessors'])-1
for name,data in textures:
 gltf['images'].append({'name':name,'bufferView':view(data),'mimeType':'image/jpeg'});gltf['textures'].append({'sampler':0,'source':len(gltf['images'])-1})
triangle_count=0
for m,b in batches.items():
 v=np.concatenate(b['v']);v[:,1]-=7 # Anchor at the circulation tower.
 n=np.concatenate(b['n']);uv=np.concatenate(b['uv']).astype('<f4');f=np.concatenate(b['f']).astype('<u4');triangle_count+=len(f)
 v=v[:,[0,2,1]];v[:,2]*=-1;n=n[:,[0,2,1]];n[:,2]*=-1
 attrs={'POSITION':accessor(v.astype('<f4'),'VEC3',5126),'NORMAL':accessor(n.astype('<f4'),'VEC3',5126),'TEXCOORD_0':accessor(uv,'VEC2',5126)}
 gltf['meshes'].append({'name':materials[m]['name'],'primitives':[{'attributes':attrs,'indices':accessor(f.reshape(-1),'SCALAR',5125),'material':m}]});gltf['nodes'].append({'mesh':len(gltf['meshes'])-1});gltf['scenes'][0]['nodes'].append(len(gltf['nodes'])-1)
while len(binary)%4:binary.append(0)
gltf['buffers'][0]['byteLength']=len(binary)
js=json.dumps(gltf,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
output=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(binary))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(binary),0x004E4942)+binary
path=ROOT/'public/models/sniezka-obserwatorium.glb';path.write_bytes(output)
print(json.dumps({'file':str(path),'triangles':triangle_count,'bytes':len(output),'materials':len(materials),'embedded_textures':len(textures)}))
