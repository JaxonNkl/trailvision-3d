import importlib.util
from pathlib import Path
from shapely.geometry import LineString,box
spec=importlib.util.spec_from_file_location('prep',str(Path(__file__).with_name('prepare_swiss_pilot.py')));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
r={'wanderwege':'Wanderweg','verkehrsbeschraenkung':'Keine','objektart':'1m Weg','eroeffnungsdatum':None}
assert m.exclusions(r,LineString([(0,0,100),(10,0,100)]),box(4,-1,6,1))=='glacier-buffer'
assert m.exclusions({**r,'wanderwege':'Alpinwanderweg'},LineString([(0,0),(1,0)]),box(4,4,5,5))=='alpine-or-unknown'
assert m.exclusions({**r,'verkehrsbeschraenkung':'Gesicherte Kletterpartie'},LineString([(0,0),(1,0)]),box(4,4,5,5))=='restricted-or-unknown'
assert m.exclusions({**r,'objektart':'Markierte Spur'},LineString([(0,0),(1,0)]),box(4,4,5,5))=='unreviewed-path-type'
print('Preprocessor: glacier crossing, alpine, climbing and unreviewed paths excluded — OK')
