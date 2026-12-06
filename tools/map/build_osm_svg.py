import xml.etree.ElementTree as ET, math, json
t=ET.parse('/mnt/user-data/uploads/122e022c-map.osm').getroot()
B=t.find('bounds').attrib; la0,la1,lo0,lo1=[float(B[k]) for k in ('minlat','maxlat','minlon','maxlon')]
K=math.cos(math.radians((la0+la1)/2)); W=1200; S=W/((lo1-lo0)*K); H=round((la1-la0)*S)
def P(lat,lon): return ((lon-lo0)*K*S, (la1-lat)*S)
N={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in t.iter('node')}
ways={}
for w in t.iter('way'):
    ways[w.get('id')]=( [x.get('ref') for x in w.findall('nd')], {x.get('k'):x.get('v') for x in w.findall('tag')})
def path(refs,close=False):
    pts=[P(*N[r]) for r in refs if r in N]
    if len(pts)<2: return ''
    return 'M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+(' Z' if close else '')
def rings(members):
    segs=[list(ways[m][0]) for m in members if m in ways]; out=[]
    while segs:
        r=segs.pop(0)
        while r[0]!=r[-1]:
            for i,s in enumerate(segs):
                if s[0]==r[-1]: r+=s[1:]; segs.pop(i); break
                if s[-1]==r[-1]: r+=s[::-1][1:]; segs.pop(i); break
            else: break
        out.append(r)
    return out
L={k:[] for k in ['water','green','park','parking','bld','key','road','minor','foot','steps']}
KEYS={'Missouri State Capitol':'capitol','Missouri State Supreme Court':'court'}
for r in t.iter('relation'):
    tg={x.get('k'):x.get('v') for x in r.findall('tag')}
    if tg.get('type')!='multipolygon': continue
    outer=[m.get('ref') for m in r.findall('member') if m.get('type')=='way' and m.get('role')in('outer','')]
    d=' '.join(path(x,True) for x in rings(outer))
    if tg.get('natural')=='water' or tg.get('water'): L['water'].append(d)
    elif tg.get('leisure') in('garden','park') or tg.get('landuse')=='grass': L['green'].append(d)
    elif tg.get('building'): L['bld'].append(d)
    elif tg.get('amenity')=='parking': L['parking'].append(d)
labels=[]
for wid,(refs,tg) in ways.items():
    closed=refs and refs[0]==refs[-1]
    if 'building' in tg:
        d=path(refs,True); nm=tg.get('name','')
        if nm in KEYS: L['key'].append((KEYS[nm],d,nm,refs))
        else: L['bld'].append(d)
    elif tg.get('natural')=='water' or tg.get('waterway')=='riverbank': L['water'].append(path(refs,True))
    elif tg.get('leisure') in('park','garden') or tg.get('landuse') in('grass',) or tg.get('natural') in('wood','scrub'): L['green' if tg.get('leisure') is None else 'park'].append(path(refs,True))
    elif tg.get('amenity')=='parking' and closed: L['parking'].append(path(refs,True))
    elif 'highway' in tg:
        h=tg['highway']
        if h in('trunk','secondary','tertiary','primary','secondary_link'): L['road'].append(path(refs)); 
        elif h in('residential','service','unclassified','pedestrian'): L['minor'].append(path(refs))
        elif h=='steps': L['steps'].append(path(refs))
        elif h in('footway','cycleway','path'): L['foot'].append(path(refs))
        if tg.get('name') and h in('trunk','secondary','tertiary','residential'):
            pts=[P(*N[r]) for r in refs if r in N]
            if len(pts)>1: labels.append((tg['name'],pts))
# road labels: longest segment per name
best={}
for nm,pts in labels:
    ln=sum(math.dist(pts[i],pts[i+1]) for i in range(len(pts)-1))
    if ln>best.get(nm,(0,))[0]: best[nm]=(ln,pts)
json.dump({'W':W,'H':H,'la0':la0,'la1':la1,'lo0':lo0,'lo1':lo1,'K':K,'S':S},open('proj.json','w'))
def g(cls,ds): return f'<g class="{cls}">'+''.join(f'<path d="{d}"/>' for d in ds if d)+'</g>'
svg=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" class="basemap">',
 '<style>.water path{fill:#0b1826}.green path,.park path{fill:#0e1a11}.parking path{fill:#101012}.bld path{fill:#1b1b1f;stroke:#2c2c31;stroke-width:.8}.road path{fill:none;stroke:#3a3a40;stroke-width:7;stroke-linecap:round;stroke-linejoin:round}.minor path{fill:none;stroke:#2a2a2f;stroke-width:3.5;stroke-linecap:round}.foot path{fill:none;stroke:#2a2a2f;stroke-width:1;stroke-dasharray:2 3}.steps path{fill:none;stroke:#3a3a40;stroke-width:2.5;stroke-dasharray:1 2}.key path{fill:#2a2213;stroke:#e0b85a;stroke-width:1.6}.lab{font:500 11px ui-monospace,Menlo,monospace;letter-spacing:.14em;fill:#7a7d84;text-transform:uppercase}.klab{font:400 22px Georgia,serif;fill:#efebe2}</style>',
 g('water',L['water']),g('green',L['green']),g('park',L['park']),g('parking',L['parking']),g('minor',L['minor']),g('road',L['road']),g('foot',L['foot']),g('steps',L['steps']),g('bld',L['bld']),
 '<g class="key">'+''.join(f'<path id="b-{k}" d="{d}"/>' for k,d,nm,refs in L['key'])+'</g>']
for nm,(ln,pts) in best.items():
    if ln<160: continue
    i=max(range(len(pts)-1),key=lambda i:math.dist(pts[i],pts[i+1])); (x1,y1),(x2,y2)=pts[i],pts[i+1]
    if x2<x1: x1,y1,x2,y2=x2,y2,x1,y1
    a=math.degrees(math.atan2(y2-y1,x2-x1)); cx,cy=(x1+x2)/2,(y1+y2)/2
    svg.append(f'<text class="lab" x="{cx:.1f}" y="{cy:.1f}" text-anchor="middle" dy="-7" transform="rotate({a:.1f} {cx:.1f} {cy:.1f})">{nm}</text>')
for k,d,nm,refs in L['key']:
    pts=[P(*N[r]) for r in refs if r in N]; cx=sum(p[0] for p in pts)/len(pts); cy=sum(p[1] for p in pts)/len(pts)
    svg.append(f'<text class="klab" x="{cx:.1f}" y="{cy:.1f}" text-anchor="middle" dy="7">{"State Capitol" if k=="capitol" else "Supreme Court"}</text>')
svg.append('</svg>')
open('base.svg','w').write('\n'.join(svg)); print(W,H,len(open('base.svg').read()), [k for k,*_ in L['key']], list(best)[:20])
