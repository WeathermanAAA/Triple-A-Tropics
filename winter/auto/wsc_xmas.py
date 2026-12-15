"""White Christmas outlook for the Winter Storm Center.

Chance of at least 1 inch of snow on the ground on Christmas morning (12Z Dec 25,
6 AM CST) for every county, from a super ensemble:

  GEFS (31), ECMWF ENS (50), AIFS ENS (50), Canadian GEPS (21)
  + the operational GFS, ECMWF HRES, AIFS and Canadian GDPS

Each of the four ensembles counts as one system, and the operational runs together
count as a fifth, so no single center dominates because it has more members. Every
system uses its newest run that reaches Christmas morning.

Snow on the ground is each model's own snow depth at the valid time (so snow that
fell earlier and is still there counts). AIFS has no snow depth in its open data,
so it uses snow cover fraction >= 0.6, the threshold that best matched IFS
snow depth >= 1 in over the lower 48 (checked at day 1 and day 5).

usage: python wsc_xmas.py wsc_grid.json xmas.json > new.json
"""
import sys, json, datetime as dt, requests, numpy as np, pygrib, tempfile, os

UA = {'User-Agent': 'WinterStormCenter personal project (triple-a-tropics.com)'}
S = requests.Session(); S.headers.update(UA)
GEFS = 'https://noaa-gefs-pds.s3.amazonaws.com'
GFS = 'https://noaa-gfs-bdp-pds.s3.amazonaws.com'
EC = 'https://storage.googleapis.com/ecmwf-open-data'
MSC = 'https://dd.weather.gc.ca'
DEPTH = 0.0254          # 1 inch, metres
FSCOV = 0.6             # AIFS snow cover fraction that stands in for 1 inch of depth
OPS = ['GFS', 'ECMWF HRES', 'AIFS', 'Canadian GDPS']


def log(*a): print(*a, file=sys.stderr, flush=True)


def ok(url):
    try: return S.head(url, timeout=30).status_code == 200
    except Exception: return False


def cycles(now, step_h, every, max_h, valid, back=6):
    """Newest-first init times (every `every` h) whose lead to `valid` is <= max_h."""
    t = now.replace(minute=0, second=0, microsecond=0)
    t -= dt.timedelta(hours=t.hour % every)
    out = []
    for _ in range(back):
        lead = int((valid - t).total_seconds() // 3600)
        if 0 < lead <= max_h and lead % step_h == 0: out.append((t, lead))
        t -= dt.timedelta(hours=every)
    return out


class Sampler:
    """Bilinear sample of a regular lat/lon GRIB field at the county centroids."""
    def __init__(self, pts): self.pts = pts; self.cache = {}

    def __call__(self, msg, vals=None):
        key = (msg.Ni, msg.Nj, msg.latitudeOfFirstGridPointInDegrees, msg.longitudeOfFirstGridPointInDegrees)
        if key not in self.cache:
            la, lo = msg.latlons(); lat = la[:, 0]; lon = lo[0].astype(float)
            flip = lat[0] > lat[-1]
            if flip: lat = lat[::-1]
            q_la = self.pts[:, 0]
            # query in the grid's own longitude convention (ECMWF is -180..180, NOAA/MSC 0..360)
            q_lo = self.pts[:, 1] % 360
            if lon[0] < 0: q_lo = np.where(q_lo >= 180, q_lo - 360, q_lo)
            i = np.clip(np.searchsorted(lat, q_la) - 1, 0, len(lat) - 2)
            j = np.clip(np.searchsorted(lon, q_lo) - 1, 0, len(lon) - 2)
            wy = np.clip((q_la - lat[i]) / (lat[i + 1] - lat[i]), 0, 1)
            wx = np.clip((q_lo - lon[j]) / (lon[j + 1] - lon[j]), 0, 1)
            if flip: i = len(lat) - 2 - i; wy = 1 - wy   # back to the file's row order
            self.cache[key] = (i, j, wy, wx, flip)
        i, j, wy, wx, flip = self.cache[key]
        v = np.ma.filled(msg.values if vals is None else vals, 0.0).astype(float)
        v = np.where(np.abs(v) > 1e6, 0.0, v)
        r0, r1 = (i + 1, i) if flip else (i, i + 1)
        return ((1 - wy) * ((1 - wx) * v[r0, j] + wx * v[r0, j + 1]) +
                wy * ((1 - wx) * v[r1, j] + wx * v[r1, j + 1]))


def grib_ranges(url, idx_lines, want):
    """Download the GRIB messages whose idx line matches `want` (NOAA .idx format)."""
    offs = [int(l.split(':')[1]) for l in idx_lines]
    blob = b''
    for k, l in enumerate(idx_lines):
        if want(l):
            end = offs[k + 1] - 1 if k + 1 < len(offs) else ''
            blob += S.get(url, headers={'Range': f'bytes={offs[k]}-{end}'}, timeout=120).content
    return blob


def ec_ranges(base, params):
    r = S.get(base + '.index', timeout=60); r.raise_for_status()
    recs = [json.loads(l) for l in r.text.splitlines() if l.strip()]
    recs = [x for x in recs if x['param'] in params]
    return b''.join(S.get(base + '.grib2', headers={'Range': f"bytes={x['_offset']}-{x['_offset'] + x['_length'] - 1}"},
                          timeout=180).content for x in recs)


def messages(blob):
    f = tempfile.NamedTemporaryFile(suffix='.grb2', delete=False); f.write(blob); f.close()
    try: return list(pygrib.open(f.name))
    finally: os.unlink(f.name)


# ---------------------------------------------------------------- systems
def gefs(now, V, samp):
    for I, h in cycles(now, 6, 6, 384, V):
        base = f'{GEFS}/gefs.{I:%Y%m%d}/{I:%H}/atmos/pgrb2ap5'
        if not ok(f'{base}/gep01.t{I:%H}z.pgrb2a.0p50.f{h:03d}.idx'): continue
        hits = []
        for m in ['gec00'] + [f'gep{k:02d}' for k in range(1, 31)]:
            u = f'{base}/{m}.t{I:%H}z.pgrb2a.0p50.f{h:03d}'
            r = S.get(u + '.idx', timeout=60)
            if r.status_code != 200: continue
            ms = messages(grib_ranges(u, r.text.strip().split('\n'), lambda l: ':SNOD:surface:' in l))
            if ms: hits.append(samp(ms[0]) >= DEPTH)
        if len(hits) >= 15: return I, hits
    return None


def gfs(now, V, samp):
    for I, h in cycles(now, 6, 6, 384, V):
        u = f'{GFS}/gfs.{I:%Y%m%d}/{I:%H}/atmos/gfs.t{I:%H}z.pgrb2.0p25.f{h:03d}'
        r = S.get(u + '.idx', timeout=60)
        if r.status_code != 200: continue
        ms = messages(grib_ranges(u, r.text.strip().split('\n'), lambda l: ':SNOD:surface:' in l))
        if ms: return I, samp(ms[0]) >= DEPTH
    return None


def ifs_depth(ms, samp):
    sd = {m.perturbationNumber if m.has_key('perturbationNumber') else 0: m for m in ms if m.shortName == 'sd'}
    rsn = {m.perturbationNumber if m.has_key('perturbationNumber') else 0: m for m in ms if m.shortName == 'rsn'}
    out = []
    for k in sd:
        if k not in rsn: continue
        swe = samp(sd[k]); rho = np.maximum(samp(rsn[k]), 50.0)
        out.append(swe * 1000.0 / rho >= DEPTH)          # metres of water -> metres of snow
    return out


def ecmwf_ens(now, V, samp):
    for I, h in cycles(now, 6, 12, 360, V):
        base = f'{EC}/{I:%Y%m%d}/{I:%H}z/ifs/0p25/enfo/{I:%Y%m%d%H}0000-{h}h-enfo-ef'
        if not ok(base + '.index'): continue
        hits = ifs_depth(messages(ec_ranges(base, {'sd', 'rsn'})), samp)
        if len(hits) >= 25: return I, hits
    return None


def ecmwf_hres(now, V, samp):
    for I, h in cycles(now, 6, 12, 240, V):
        base = f'{EC}/{I:%Y%m%d}/{I:%H}z/ifs/0p25/oper/{I:%Y%m%d%H}0000-{h}h-oper-fc'
        if not ok(base + '.index'): continue
        hits = ifs_depth(messages(ec_ranges(base, {'sd', 'rsn'})), samp)
        if hits: return I, hits[0]
    return None


def aifs_ens(now, V, samp):
    for I, h in cycles(now, 6, 12, 360, V):
        base = f'{EC}/{I:%Y%m%d}/{I:%H}z/aifs-ens/0p25/enfo/{I:%Y%m%d%H}0000-{h}h-enfo-pf'
        if not ok(base + '.index'): continue
        hits = [samp(m) >= FSCOV for m in messages(ec_ranges(base, {'fscov'}))]
        if len(hits) >= 25: return I, hits
    return None


def aifs_single(now, V, samp):
    for I, h in cycles(now, 6, 6, 360, V):
        base = f'{EC}/{I:%Y%m%d}/{I:%H}z/aifs-single/0p25/oper/{I:%Y%m%d%H}0000-{h}h-oper-fc'
        if not ok(base + '.index'): continue
        ms = messages(ec_ranges(base, {'fscov'}))
        if ms: return I, samp(ms[0]) >= FSCOV
    return None


def geps(now, V, samp):
    for I, h in cycles(now, 6, 12, 384, V):
        u = (f'{MSC}/{I:%Y%m%d}/WXO-DD/ensemble/geps/grib2/raw/{I:%H}/{h:03d}/'
             f'CMC_geps-raw_SNOD_SFC_0_latlon0p5x0p5_{I:%Y%m%d%H}_P{h:03d}_allmbrs.grib2')
        r = S.get(u, timeout=180)
        if r.status_code != 200: continue
        hits = [samp(m) >= DEPTH for m in messages(r.content)]
        if len(hits) >= 10: return I, hits
    return None


def gdps(now, V, samp):
    for I, h in cycles(now, 3, 12, 240, V):
        u = (f'{MSC}/{I:%Y%m%d}/WXO-DD/model_gdps/15km/{I:%H}/{h:03d}/'
             f'{I:%Y%m%dT%H}Z_MSC_GDPS_SnowDepth_Sfc_LatLon0.15_PT{h:03d}H.grib2')
        r = S.get(u, timeout=180)
        if r.status_code != 200: continue
        ms = messages(r.content)
        if not ms: continue
        v = samp(ms[0])
        if ms[0].units in ('cm',): v = v / 100.0
        return I, v >= DEPTH
    return None


# ---------------------------------------------------------------- main
def main():
    grid_p, prev_p = sys.argv[1], sys.argv[2]
    now = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)
    V = dt.datetime(now.year, 12, 25, 12)
    G = json.load(open(grid_p))['counties']
    fips = sorted(f for f in G if 'll' in G[f])
    samp = Sampler(np.array([G[f]['ll'] for f in fips], float))
    try: prev = json.load(open(prev_p))
    except Exception: prev = None

    ens = [('gefs', 'GEFS', gefs), ('ens', 'ECMWF ENS', ecmwf_ens), ('aifs', 'AIFS ENS', aifs_ens), ('geps', 'Canadian GEPS', geps)]
    ops = [('gfs', 'GFS', gfs), ('hres', 'ECMWF HRES', ecmwf_hres), ('aifs1', 'AIFS', aifs_single), ('gdps', 'Canadian GDPS', gdps)]
    systems, cols = [], []
    for k, name, fn in ens:
        try: r = fn(now, V, samp)
        except Exception as e: log(name, 'failed:', e); r = None
        if not r: log(name, 'unavailable'); systems.append({'k': k, 'n': name, 'run': None}); continue
        I, hits = r; p = np.mean(hits, axis=0) * 100
        systems.append({'k': k, 'n': name, 'run': I.strftime('%Y-%m-%dT%HZ'), 'members': len(hits)}); cols.append(p)
        log(name, I, len(hits), 'members')
    op_hits, op_meta, bits = [], [], np.zeros(len(fips), int)
    for b, (k, name, fn) in enumerate(ops):
        try: r = fn(now, V, samp)
        except Exception as e: log(name, 'failed:', e); r = None
        if not r: op_meta.append({'k': k, 'n': name, 'run': None}); continue
        I, hit = r; op_hits.append(hit); bits |= (hit.astype(int) << b)
        op_meta.append({'k': k, 'n': name, 'run': I.strftime('%Y-%m-%dT%HZ')}); log(name, I)
    if op_hits:
        cols.append(np.mean(op_hits, axis=0) * 100)
    systems.append({'k': 'ops', 'n': 'Operational runs', 'runs': op_meta, 'members': len(op_hits)})
    if len(cols) < 3:
        raise SystemExit(f'only {len(cols)} systems available; keeping the previous outlook')

    total = np.mean(cols, axis=0)
    # per-county row: total, then each system in `systems` order (-1 when missing), then the ops bitmask
    sys_vals, ci = [], 0
    for s in systems:
        have = s['run'] if s['k'] != 'ops' else bool(op_hits)
        sys_vals.append(cols[ci] if have else None); ci += 1 if have else 0
    rows = {}
    for n, f in enumerate(fips):
        rows[f] = [int(round(total[n]))] + [(-1 if v is None else int(round(v[n]))) for v in sys_vals] + [int(bits[n])]
    sig = {s['k']: s.get('run') for s in systems if s['k'] != 'ops'}
    sig.update({o['k']: o['run'] for o in op_meta})
    out = {'valid': V.strftime('%Y-%m-%dT%HZ'), 'issued': now.strftime('%Y-%m-%dT%H:%MZ'),
           'systems': systems, 'ops': [o['n'] for o in op_meta], 'runs_sig': sig,
           'members': sum(s.get('members', 0) for s in systems),
           'cols': ['total'] + [s['k'] for s in systems] + ['opsbits'], 'p': rows}
    if prev and prev.get('valid') == out['valid']:
        out['prev'] = {f: r[0] for f, r in prev.get('p', {}).items()}
        out['prev_issued'] = prev.get('issued')
        if prev.get('runs_sig') == sig:
            out['prev'] = prev.get('prev'); out['prev_issued'] = prev.get('prev_issued')
            out['unchanged'] = True
    json.dump(out, sys.stdout, separators=(',', ':'))


if __name__ == '__main__':
    main()
