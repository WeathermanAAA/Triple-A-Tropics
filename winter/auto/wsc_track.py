"""Winter Storm Center: track the parent weather systems (500 mb vorticity maxima) in the GFS.

Snow areas that come from the same system share one storm, even with a dry gap between them
(Rockies snow and Midwest snow from one trough). Used by wsc_auto.build() to merge footprints.

GFS 0.25 deg from NOAA's AWS bucket, same cycle as the NBM run, f000-f072 every 6 h.
"""
import math
import time
import urllib.request

import numpy as np

GFS = 'https://noaa-gfs-bdp-pds.s3.amazonaws.com'
STEPS = list(range(0, 73, 6))
LAT_N, LAT_S, LON_W, LON_E = 70.0, 15.0, 200.0, 320.0     # subset (deg N, deg E)
VORT_MIN = 6e-5          # s-1, smoothed 500 mb relative vorticity for a system centre
PEAK_BOX = 17            # local-maximum window in grid points (about 4 deg)
STEP_KM = 900            # farthest a centre may move in 6 h and stay the same system
ASSIGN_KM = 1500         # snow farther than this from every system is left unassigned
UA = {'User-Agent': 'WinterStormCenter personal project'}


def _get(url, rng=None):
    h = dict(UA)
    if rng:
        h['Range'] = f'bytes={rng[0]}-{rng[1]}'
    last = None
    for a in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=60).read()
        except Exception as e:
            last = e
            time.sleep(2 * (a + 1))
    raise last


def _vort(cycle, step):
    """500 mb relative vorticity on the subset, and its lat/lon axes."""
    import pygrib
    base = f"{GFS}/gfs.{cycle:%Y%m%d}/{cycle:%H}/atmos/gfs.t{cycle:%H}z.pgrb2.0p25.f{step:03d}"
    lines = _get(base + '.idx').decode().splitlines()
    tag = 'anl' if step == 0 else f'{step} hour fcst'
    for i, ln in enumerate(lines):
        if f':ABSV:500 mb:{tag}:' in ln:
            a = int(ln.split(':')[1])
            b = int(lines[i + 1].split(':')[1]) - 1
            g = pygrib.fromstring(_get(base, (a, b)))
            v = np.asarray(g.values, dtype='float64')          # 721 x 1440, lat 90..-90, lon 0..359.75
            break
    else:
        raise RuntimeError(f'ABSV 500 mb missing in GFS f{step:03d}')
    r0, r1 = int((90 - LAT_N) / 0.25), int((90 - LAT_S) / 0.25) + 1
    c0, c1 = int(LON_W / 0.25), int(LON_E / 0.25) + 1
    lat = 90 - 0.25 * np.arange(r0, r1)
    lon = 0.25 * np.arange(c0, c1)
    f = 2 * 7.292e-5 * np.sin(np.radians(lat))[:, None]
    return v[r0:r1, c0:c1] - f, lat, lon


def _box(a, k):
    """k x k moving average (edges padded), twice: a cheap Gaussian-like smoother."""
    for _ in range(2):
        p = k // 2
        b = np.pad(a, p, mode='edge')
        c = b.cumsum(0).cumsum(1)
        c = np.pad(c, ((1, 0), (1, 0)))
        a = (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)
    return a


def _centres(z, lat, lon):
    from numpy.lib.stride_tricks import sliding_window_view
    p = PEAK_BOX // 2
    win = sliding_window_view(np.pad(z, p, mode='constant', constant_values=-1), (PEAK_BOX, PEAK_BOX))
    is_max = (z >= win.max(axis=(2, 3))) & (z >= VORT_MIN)
    out = []
    for i, j in zip(*np.nonzero(is_max)):
        if 25 <= lat[i] <= 62 and 220 <= lon[j] <= 300:
            out.append((float(lat[i]), float(lon[j]) - 360, float(z[i, j])))
    return out


def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 12742 * math.asin(min(1, math.sqrt(h)))


def gfs_cycle(cycle):
    """Latest GFS run, at or before the NBM run, that already covers NBM hour 72. The GFS publishes
    a couple of hours after the NBM, so this is often the previous cycle (offset 6 h)."""
    import datetime as dt
    for off in (0, 6, 12, 18):
        g = cycle - dt.timedelta(hours=off)
        url = f"{GFS}/gfs.{g:%Y%m%d}/{g:%H}/atmos/gfs.t{g:%H}z.pgrb2.0p25.f{72 + off:03d}.idx"
        try:
            _get(url)
            return g, off
        except Exception:
            continue
    raise RuntimeError('no GFS run covering the NBM window')


def systems(cycle):
    """Tracks of 500 mb vorticity centres: [{'id', 'pts': {nbm_hour: (lat, lon, vort)}}].
    Hours are counted from the NBM run, whichever GFS run supplies them."""
    gcyc, off = gfs_cycle(cycle)
    tracks = []
    for s in STEPS:
        z, lat, lon = _vort(gcyc, s + off)
        cs = sorted(_centres(_box(z, 13), lat, lon), key=lambda c: -c[2])
        # tracks seen in the last 12 h can continue: a centre often weakens below the threshold for one
        # step while it crosses the Rockies, and should not come back as a different system
        live = [t for t in tracks if (s - 6) in t['pts'] or (s - 12) in t['pts']]
        used = set()
        for c in cs:                                            # strongest centres pick first
            best, bd = None, None
            for t in live:
                if id(t) in used:
                    continue
                gap = 6 if (s - 6) in t['pts'] else 12
                p = t['pts'][s - gap]
                d = km(p, c)
                if c[1] < p[1] - 3:                             # moving clearly west: penalise
                    d += 400
                if d < STEP_KM * gap / 6 and (bd is None or d < bd):
                    best, bd = t, d
            if best is None:
                best = {'id': len(tracks), 'pts': {}}
                tracks.append(best)
            used.add(id(best))
            best['pts'][s] = c
    return tracks


def assign(ll, ser, tracks):
    """Snow-weighted share of one county's snow by system id. ser: snow per 6-h window ending f006..f072."""
    share = {}
    for k, w in enumerate(ser):
        if w <= 0:
            continue
        s1 = 6 * (k + 1)
        best, bd = None, ASSIGN_KM
        for t in tracks:
            for s in (s1 - 6, s1):
                p = t['pts'].get(s)
                if p:
                    d = km(ll, p)
                    if d < bd:
                        best, bd = t['id'], d
        if best is not None:
            share[best] = share.get(best, 0.0) + w
    return share
