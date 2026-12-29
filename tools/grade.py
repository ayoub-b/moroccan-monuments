"""Levels of the roads round the tower. The 30 m terrain model smears every steep bank into one long slope and lays the roads across it; here each mapped road gets a level profile of its own,
flat from kerb to kerb, and the ground between the roads takes up the difference: a bank stays a bank. Used by bake_ground.py. Levels are estimated: a gentle line through the terrain model, and the fixed points below."""
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve, cg
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
WD = dict(trunk=15, primary=12, secondary=11, tertiary=9, residential=7, living_street=6, service=5, unclassified=7, terrace=2)
# u, v, level: read from photographs (the road at the foot of the green hill, the river road, the ramp up to the bridge) and from the deck levels of the Hassan II bridge
FIX = [(100, 89, -8.4), (111, 69, -10.6), (122, 54, -12.6), (135, 36, -14.6), (148, 10, -16.6), (160, -30, -19.2), (163, -74, -21.8), (161, -110, -23.6), (150, -160, -25.4), (140, -210, -26.6),
       (197, 58, -25.9), (185, 16, -26), (184, -45, -26), (183, -57, -26), (167, -155, -26.4), (157, -206, -26.8), (197, -29, -26.2), (200, -18, -26.2), (189, -86, -26.2), (220, 42, -27), (168, -250, -27.3), (150, -250, -27), (145, -310, -27), (117, -438, -26), (105, -441, -25.5),
       (62, 207, -27.3), (45, 241, -27.6), (20, 252, -27.6), (-34, 297, -27.4), (-130, 376, -26.9), (-219, 451, -26.7), (96, 201, -27.4), (108, 178, -27.2), (129, 171, -27.6), (126, 159, -27.2), (202, 116, -27.6), (215, 96, -27.6), (79, 201, -27.2), (111, 157, -26.6), (103, 152, -25.6), (83, 178, -26.6), (120, 146, -26.2), (122, 130, -24.9), (181, 81, -25.4),
       (-141, 360, -16), (-175, 392, -18.4), (-205, 420, -21), (-240, 454, -23.8), (-279, 488, -26.8), (-297, 501, -26.8), (-187, 382, -15), (-218, 406, -15.4), (-249, 431, -16), (-280, 457, -17), (-312, 480, -18.5), (-346, 502, -20),       # the ramp up to the avenue, and the foot of the town wall above it
       (99, -132, -.1), (98, -33, -.2), (95, 3, -1), (90, 21, -2.1), (82, 38, -3.9)]
WALLFOOT = dict(line=[(-187, 382), (-218, 406), (-249, 431), (-280, 457), (-312, 480), (-346, 502)], **{'class': 'terrace'})
def grade(h, uu, vv, roads, keep, half=512, step=4.0):
    """h: terrain on a square grid. roads: lines with a class. keep: cells that must not move."""
    n = h.shape[0]; cell = 2 * half / n; H = lambda P: map_coordinates(h, [(half - P[:, 1]) / cell - .5, (P[:, 0] + half) / cell - .5], order=1, mode='nearest')
    nodes, W, runs, key = [], [], [], {}
    for o in [*roads, WALLFOOT]:
        c = o.get('class')
        if c not in WD or 'line' not in o: continue
        g = np.array(o['line'], float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(g, axis=0).T))]
        if s[-1] < .5: continue
        at = np.unique(np.r_[s, np.linspace(0, s[-1], max(2, int(s[-1] / step) + 1))]); at = at[np.r_[True, np.diff(at) > .3]]; at[-1] = s[-1]
        Q = np.c_[np.interp(at, s, g[:, 0]), np.interp(at, s, g[:, 1])]; run = []
        for u, v in Q:
            out = max(abs(u), abs(v)) > half + 30 or ('Pont Hassan' in (o.get('name') or '') and u > 103) or skip(u, v)
            if out: 
                if len(run) > 1: runs.append(run)
                run = []; continue
            k = (round(u, 1), round(v, 1))
            if k not in key: key[k] = len(nodes); nodes.append((u, v)); W.append(WD[c])
            i = key[k]; W[i] = max(W[i], WD[c])
            if not run or run[-1] != i: run.append(i)
        if len(run) > 1: runs.append(run)
    P = np.array(nodes); W = np.array(W, float); N = len(P); D = np.zeros((N, 2)); I, J, V, b = [], [], [], []
    def eq(ix, co, rhs, w):
        r = len(b); I.extend([r] * len(ix)); J.extend(ix); V.extend(np.array(co) * w); b.append(rhs * w)
    H0 = H(P)
    for i in range(N): eq([i], [1], H0[i], .05 if P[i, 0] < 105 else .012)
    for r in runs:
        for a, c in zip(r, r[1:]): l = max(1, np.hypot(*(P[a] - P[c]))); eq([a, c], [1, -1], 0, .5 / l ** .5); t = (P[c] - P[a]) / l; D[a] += t; D[c] += t
        for a, m, c in zip(r, r[1:], r[2:]):
            la, lc = max(1, np.hypot(*(P[a] - P[m]))), max(1, np.hypot(*(P[c] - P[m]))); eq([a, m, c], [1 / la, -1 / la - 1 / lc, 1 / lc], 0, 6)
    D /= np.maximum(1e-6, np.hypot(*D.T))[:, None]; T = cKDTree(P)
    for i, j in T.query_pairs(17):                                          # two carriageways side by side lie at one level
        d = P[j] - P[i]; l = np.hypot(*d)
        if abs(D[i] @ D[j]) > .93 and abs(d @ D[i]) < 3 and l > .5: eq([i, j], [1, -1], 0, .8)
        elif l < 5: eq([i, j], [1, -1], 0, 2.)                              # where they meet, too
    for u, v, y in FIX:
        d, i = T.query((u, v)); 
        if d < 9: eq([i], [1], y, 3.)
    A = coo_matrix((V, (I, J)), shape=(len(b), N)).tocsr(); z = spsolve((A.T @ A + 1e-9 * diags(np.ones(N))).tocsc(), A.T @ np.array(b))
    # ---- lay them into the grid: every cell under a road takes the level of the nearest points of its middle line
    seg = [(a, c) for r in runs for a, c in zip(r, r[1:])]; num, den = np.zeros_like(h), np.zeros_like(h)
    for a, c in seg:
        w = max(W[a], W[c]) / 2 + 2.6; lo, hi = np.minimum(P[a], P[c]) - w, np.maximum(P[a], P[c]) + w; i0, i1 = max(0, int((lo[0] + half) / cell)), min(n, int((hi[0] + half) / cell) + 1); j0, j1 = max(0, int((half - hi[1]) / cell)), min(n, int((half - lo[1]) / cell) + 1)
        if i0 >= i1 or j0 >= j1: continue
        x, y = uu[j0:j1, i0:i1] - P[a, 0], vv[j0:j1, i0:i1] - P[a, 1]; d = P[c] - P[a]; q = d @ d; t = np.clip((x * d[0] + y * d[1]) / max(q, 1e-6), 0, 1); r = np.hypot(x - t * d[0], y - t * d[1]); k = (r < w) * np.clip((w + .4 - r) / w, 0, 1) ** 2 / (r * r + 1)
        num[j0:j1, i0:i1] += k * (z[a] + (z[c] - z[a]) * t); den[j0:j1, i0:i1] += k
    on = (den > 0) & ~keep; c = np.zeros_like(h); c[on] = num[on] / den[on] - h[on]; fixed = on | keep; lam = (cell / 16.) ** 2     # the ground between: the change dies away within some sixteen metres
    free = np.flatnonzero(~fixed); no = -np.ones(h.size, int); no[free] = np.arange(free.size); cf = c.ravel(); j, i = np.divmod(free, n); rows, cols, vals = [], [], []; dg = np.full(free.size, lam); rhs = np.zeros(free.size)
    for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        J2, I2 = j + dj, i + di; ok = (J2 >= 0) & (I2 >= 0) & (J2 < n) & (I2 < n); q = (J2 * n + I2)[ok]; me = np.flatnonzero(ok); dg[me] += 1; f = no[q] >= 0; rows.append(me[f]); cols.append(no[q[f]]); vals.append(-np.ones(f.sum())); np.add.at(rhs, me[~f], cf[q[~f]])
    M = coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(free.size,) * 2).tocsr() + diags(dg); s, info = cg(M, rhs, rtol=1e-7, maxiter=4000, M=diags(1 / dg)); assert info == 0
    cf[free] = s; return h + cf.reshape(h.shape), on
def skip(u, v):                                                             # the lane down to the landing stage: quay.js sets its level
    return v > 212 and u > 60
