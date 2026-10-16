"""Split large static snapshots into Cloudflare Pages compatible assets."""
import json
from pathlib import Path
base=Path(__file__).resolve().parents[1]/'public/data'
for category,keys,limit in [('surface',['elements'],12000),('routing',['nodes','links'],100000)]:
 path=base/f'{category}.json';data=json.loads(path.read_text())
 if 'files' in data or 'nodeFiles' in data:continue
 for key in keys:
  values=data.pop(key);files=[]
  for i in range(0,len(values),limit):
   name=f'{category}-{key}-{i//limit+1:03}.json';files.append(name)
   (base/name).write_text(json.dumps(values[i:i+limit],separators=(',',':'),ensure_ascii=False))
  data['files' if key=='elements' else 'nodeFiles' if key=='nodes' else 'linkFiles']=files
  data[key]=[]
 path.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False))
 print(category,[(k,len(v)) for k,v in data.items() if k in ['files','nodeFiles','linkFiles']])
