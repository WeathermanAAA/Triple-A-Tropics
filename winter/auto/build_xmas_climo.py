"""One-off: per-county historical white Christmas probability (>=1 in snow depth on Dec 25),
from NOAA NCEI 1991-2020 daily normals (DLY-SNWD-PCTALL-GE001WI), inverse-distance weighted
from the nearest stations to each county centroid. Output: xmas_climo.json {fips: pct}."""
import csv, json, sys, numpy as np
dec25, inv, grid, out = sys.argv[1:5]
loc={}
for l in open(inv):
    loc[l[:11]]=(float(l[12:20]),float(l[21:30]))
S=[]
for r in csv.DictReader(open(dec25)):
    v=float(r['DLY-SNWD-PCTALL-GE001WI']); y=int(r['years_DLY-SNWD-PCTALL-GE001WI'] or 0)
    if v<0 or v>100 or y<10 or r['GHCN_ID'] not in loc: continue
    S.append((*loc[r['GHCN_ID']],v))
S=np.array(S); la,lo,p=np.radians(S[:,0]),np.radians(S[:,1]),S[:,2]
G=json.load(open(grid))['counties']; res={}
for f,c in G.items():
    if 'll' not in c: continue
    a,b=np.radians(c['ll'][0]),np.radians(c['ll'][1])
    d=6371*2*np.arcsin(np.sqrt(np.sin((la-a)/2)**2+np.cos(a)*np.cos(la)*np.sin((lo-b)/2)**2))
    i=np.argsort(d)[:6]; i=i[d[i]<=150] if (d[i]<=150).any() else i[:1]
    w=1/np.maximum(d[i],5)**2; res[f]=round(float((w*p[i]).sum()/w.sum()),1)
json.dump(res,open(out,'w'),separators=(',',':'))
print(len(S),'stations',len(res),'counties; Tulsa',res.get('40143'),'Duluth',res.get('27137'),'Dallas',res.get('48113'))
