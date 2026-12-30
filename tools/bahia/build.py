"""python build.py <ornament folder> <out folder>: the whole palace as one mesh, with its charts packed for the light map, what is solid, lamps, trees and water."""
import sys, json, math, numpy as np
from palace import *
OUT = Polygon([(-135.6, 36.6), (-51.5, 36.6), (-51.5, 51.2), (-28.0, 51.2), (-28.0, 24.9), (33.0, 24.9), (33.0, -19.4), (17.0, -19.4), (17.0, -59.3), (-45.1, -59.3), (-45.1, -21.9), (-50.4, -21.9), (-50.4, -8.8), (-111.1, -8.8), (-111.1, 9.0), (-135.6, 9.0)])
GAL = box(-24.85, -14.9, 24.85, 14.9); WHITE_ = (1.02, 1.03, 1.06); PINK = (.76, .47, .33)

def plan(k):
    D = k.door
    # --- every opening first: a wall is cut by those that stand in it
    k.zone = 'lane'; D('x', -111.1, -110.4, 2.6, 1.6, 2.9, frame=None); D('x', -105.5, -104.8, 2.6, 1.6, 2.9, frame=None, leaves=('b', 100, 'w_paint', None, BLUE_)); D('x', -99.7, -98.9, 3.9, 1.8, 3.1, leaves=('a', 100, 'w_paint', None, BLUE_), frame='s_painted')
    k.zone = 'small'; D('x', -91.5, -90.8, 3.9, 1.8, 3.1, frame='s_painted')
    for z in ((-3.7, -3.0), (10.8, 11.5)):
        s = 'a' if z[0] < 0 else 'b'; D('z', *z, -84.15, 2.1, 3.0, 'lobe', leaves=(s, 168, 'c_bouquet'), frame='s_painted', glass=True)
        for x in (-88.0, -80.3): D('z', *z, x, 1.5, 2.3, 'flat', y0=.5, iron=True, leaves=('b' if z[0] < 0 else 'a', 172, 'c_door'), frame=None)
    k.zone = 'council'; D('x', -77.5, -76.8, 6.2, 2.0, 3.3, leaves=('b', 168, 'c_door'), glass=False); D('x', -58.5, -57.8, 9.0, 1.7, 3.0, leaves=('a', 168, 'c_door')); D('z', 1.3, 2.0, -67.65, 3.0, 2.75, 'flat', frame=None, sill=None)['cedar'] = .36
    k.zone = 'pass'; D('x', -41.3, -40.6, 9.8, 1.3, 2.25, frame=None); D('x', -25.55, -24.85, 9.8, 1.3, 2.25, frame=None)
    k.zone = 'west'; D('x', -25.55, -24.85, 0, 2.3, 3.45, leaves=('a', 168, 'c_door')); [D('x', -25.55, -24.85, z, 1.7, 2.6, 'flat', y0=.42, iron=True, leaves=('b', 165, 'c_bouquet'), frame=None) for z in (-4.4, 4.4)]
    k.zone = 'east'; D('x', 24.85, 25.55, 0, 2.3, 3.45, leaves=('b', 168, 'c_door')); [D('x', 24.85, 25.55, z, 1.7, 2.6, 'flat', y0=.42, iron=True, leaves=('a', 165, 'c_bouquet'), frame=None) for z in (-4.4, 4.4)]
    k.zone = 'south'; D('z', 14.9, 15.6, 0, 2.3, 3.45, leaves=('b', 168, 'c_door')); [D('z', 14.9, 15.6, x, 1.7, 2.6, 'flat', y0=.42, iron=True, leaves=('a', 165, 'c_bouquet'), frame=None) for x in (-5.2, 5.2)]
    k.zone = 'link'; D('z', -15.6, -14.9, -11.5, 2.2, 3.4, leaves=('a', 168, 'c_door')); D('z', -20.0, -19.3, -11.5, 2.3, 3.25, 'lobe', leaves=('b', 168, 'c_door'), glass=True); [D('z', -20.0, -19.3, x, 1.7, 2.7, 'flat', y0=.42, iron=True, leaves=('a', 172, 'w_paint', None, BLUE_), frame=None) for x in (-17.2, -5.8)]
    k.zone = 'riadw'; D('x', -33.5, -32.8, -37.75, 2.4, 3.4, 'lobe', leaves=('a', 168, 'c_door'), glass=True); [D('x', -33.5, -32.8, z, 1.8, 2.7, 'flat', y0=.42, iron=True, leaves=('b', 172, 'c_bouquet'), frame=None) for z in (-42.8, -32.7)]
    k.zone = 'riade'; D('x', 9.8, 10.5, -37.75, 2.4, 3.4, 'lobe', leaves=('b', 168, 'c_door'), glass=True); [D('x', 9.8, 10.5, z, 1.8, 2.7, 'flat', y0=.42, iron=True, leaves=('a', 172, 'c_bouquet'), frame=None) for z in (-42.8, -32.7)]
    k.zone = 'riad'
    for a, b in ((-30.25, -29.8), (6.8, 7.25)):
        for i in range(-2, 3): D('x', a, b, -37.75 + i * 3.45, 2.75, 4.35, 'lobe', frame='s_sebka', margin=.30, sill=None)

    # --- the rooms
    k.room('gate', -110.4, -105.5, .9, 4.3, 3.6, 'z_floor', DADO3, False, 'vault', border=False)
    k.room('vestibule', -98.9, -91.5, .9, 6.9, 4.7, 'f_blue', DADO3, True, 'coffer', fuv=1)
    k.room('small_n', -90.2, -78.1, -8.3, -3.7, 5.2, 'f_lozenge', DADO, True, 'coffer', lamps=[(-87.3, -6, 2.9), (-81, -6, 2.9)])
    k.room('small_s', -90.2, -78.1, 11.5, 16.4, 5.4, 'f_lozenge', DADO2, True, 'star', nook=True, lamps=[(-84.15, 13.95, 3.3)])
    k.room('council', -76.8, -58.5, 2.0, 10.4, 4.75, 'f_lozenge', DADO, True, 'mansard', lamps=[(-73.1, 6.2, 3.3), (-67.65, 6.2, 3.0), (-62.2, 6.2, 3.3)])
    alcove(k); k.floor(box(-69.15, 1.3, -66.15, 2.0), 0, 'f_blue')
    k.room('pass', -40.6, -25.55, 8.75, 10.85, 2.58, 'z_floor', (), False, 'plain', border=False, lamps=[(-33.1, 9.8, 1.95)], hem=0)
    k.room('west', -31.9, -25.55, -7.0, 6.9, 5.8, 'f_lozenge', DADO4, True, 'coffer', lamps=[(-28.7, 0, 3.4), (-28.7, -5, 3.2), (-28.7, 5, 3.2)])
    k.room('east', 25.55, 31.9, -7.0, 7.0, 5.8, 'f_lozenge', DADO2, True, 'star', nook=True, lamps=[(28.7, 0, 3.4), (28.7, -5.2, 3.2), (28.7, 5.2, 3.2)])
    k.room('south', -8.5, 8.5, 15.6, 21.2, 5.4, 'f_lozenge', DADO3, True, 'beams', nook=True, lamps=[(-4.6, 18.4, 3), (4.6, 18.4, 3)])
    k.room('link', -21.0, -2.0, -19.3, -15.6, 5.4, 'f_blue', DADO3, True, 'beams', lamps=[(-16.6, -17.4, 3), (-11.5, -17.4, 3), (-6.4, -17.4, 3)])
    k.room('riadw', -39.9, -33.5, -46.5, -29.0, 5.6, 'f_blue', DADO4, True, 'star', lamps=[(-36.7, -37.75, 3.4), (-36.7, -43.6, 3.1), (-36.7, -31.9, 3.1)])
    k.room('riade', 10.5, 16.3, -46.5, -29.0, 5.6, 'f_lozenge', DADO, True, 'coffer', lamps=[(13.4, -42, 3.1), (13.4, -33.5, 3.1)])
    k.room('port_w', -32.8, -30.25, -46.5, -29.0, 5.3, 'f_blue', DADO, True, 'beams', lamps=[(-31.5, -42, 3.4), (-31.5, -33.5, 3.4)])
    k.room('port_e', 7.25, 9.8, -46.5, -29.0, 5.3, 'f_blue', DADO, True, 'beams', lamps=[(8.5, -42, 3.4), (8.5, -33.5, 3.4)])
    dress(k); great(k); riad(k); small(k); lane(k); littlecourt(k); roofs(k); forecourt(k)

def dress(k):
    """doors that lead on, and in every room, low down, something put right by another hand: a patch of tiles that does not match"""
    for z, axis, p, f, c in (('east', 'x', 31.9, -1, 0), ('riade', 'x', 16.3, -1, -37.75), ('small_n', 'z', -8.3, 1, -84.15), ('south', 'z', 21.2, -1, 0), ('council', 'z', 10.4, -1, -67.65), ('council', 'z', 2.0, 1, -73.6), ('council', 'z', 2.0, 1, -61.7), ('vestibule', 'z', 6.9, -1, -95.2), ('link', 'x', -21.0, 1, -17.45), ('link', 'x', -2.0, -1, -17.45)): k.zone = z; blind(k, axis, p, f, c, 1.5, 2.16, 'c_bouquet', ajar={'east': 62, 'council': 0, 'riade': 70}.get(z, 0))
    for z, axis, p, f, c, y, w, h, l in (('council', 'z', 10.4, -1, -70.1, .13, .24, .20, 'z_lozenge'), ('west', 'x', -31.9, 1, 2.3, .20, .19, .26, 'z_khatam'), ('east', 'x', 31.9, -1, -2.6, .12, .30, .16, 'z_lozenge'), ('south', 'z', 21.2, -1, 3.4, .22, .20, .20, 'z_khatam'), ('riadw', 'x', -39.9, 1, -40.6, .11, .32, .14, 'z_lozenge'), ('riade', 'x', 16.3, -1, -35.2, .18, .17, .24, 'z_khatam'), ('small_n', 'z', -8.3, 1, -86.4, .14, .22, .18, 'z_lozenge'), ('small_s', 'z', 16.4, -1, -82.6, .16, .26, .15, 'z_khatam'), ('vestibule', 'z', .9, 1, -96.4, .12, .18, .22, 'z_net'), ('link', 'z', -15.6, -1, -7.7, .15, .28, .17, 'z_net')):
        k.zone = z; U = np.array((0, 0, -f) if axis == 'x' else (f, 0, 0), float); N = np.cross(U, (0, 1, 0)); O = np.array((p, 0, c) if axis == 'x' else (c, 0, p), float); r = np.random.default_rng(int(abs(c) * 10)); e = .025; S_ = {(0, 0)}   # small pieces, one beside the other
        while len(S_) < w * h / e / e * .62: i, j = sorted(S_)[r.integers(len(S_))]; di, dj = ((1, 0), (-1, 0), (0, 1), (0, -1))[r.integers(4)]; abs(i + di) * e < w / 2 and abs(j + dj) * e < h / 2 and S_.add((i + di, j + dj))
        cell = lambda i, j, g=0.: affinity.rotate(box(i * e - e * .5 - g, y + h / 2 + j * e - e * .5 - g, i * e + e * .5 + g, y + h / 2 + j * e + e * .5 + g), 45 * ((i + j) % 2)); Q_ = unary_union([cell(*v, .001) for v in S_]); gone = unary_union([cell(*v, .001) for v in sorted(S_)[:max(2, len(S_) // 5)]]); k.tint = (.62, .54, .46); k.flat(Q_.buffer(.004), O + N * .0025, U, (0, 1, 0), 'p_tadelakt', d=20); k.tint = (1, 1, 1); k.flat(Q_.difference(gone), O + N * .0045, U, (0, 1, 0), l, (.02, .03, .92, 0), 20)

def alcove(k):
    k.zone = 'council'; x0, x1, z0, z1, h = -69.7, -65.6, -1.0, 1.3, 3.9; B = [(0, .07, 'z_cobalt'), (.07, 1.52, 'z_net'), (1.52, 1.57, 'z_cobalt'), (1.57, 1.705, 'z_crest')]; k.hem = 0
    fx = -67.65; w = 1.7; hh = 1.25
    k.open.append(dict(axis='z', a=-1.35, b=-1.0, c=fx, w=w, h=hh, y0=.16, shape=flatarch(w, hh), kind='flat', frame=None, m=.1, glass=False))
    for a in (('x', x0, 1, z0, z1), ('x', x1, -1, z0, z1), ('z', z0, 1, x0, x1), ('z', z1, -1, x0, x1)): k.wall(*a, h, B, [(h - .55, h, 'w_carve'), (h - 1.15, h - .55, 's_nook'), (h - 1.29, h - 1.15, 's_band')])
    k.floor(box(x0, z0, x1, z1), .0, 'f_blue'); k.ceil_beams(x0, x1, z0, z1, h, .4, .16); k.block(x0, 0, z0, x1, .16, z0 + .42, 'z_net', 'Z'); k.floor(box(x0, z0, x1, z0 + .42), .16, 'f_marble', (0, 0, .8, 0))
    k.tint = (.34, .33, .33); k.flat(box(-w / 2, 0, w / 2, hh), (fx, .16, -1.75), (1, 0, 0), (0, 1, 0), 'f_bejmat', (0, 0, 1.3, 0)); k.tint = (.24, .22, .21); k.block(fx - w / 2 - .01, .16, -1.75, fx - w / 2, .16 + hh, -1.0, 'p_tadelakt', 'X'); k.block(fx + w / 2, .16, -1.75, fx + w / 2 + .01, .16 + hh, -1.0, 'p_tadelakt', 'x'); k.floor(box(fx - w / 2, -1.75, fx + w / 2, -1.0), .16, 'p_tadelakt'); k.ceiling(box(fx - w / 2, -1.75, fx + w / 2, -1.0), .16 + hh, 'p_tadelakt'); k.tint = (1, 1, 1)
    for a, b, c, d in ((fx - w / 2 - .16, .16, fx - w / 2, .16 + hh + .16), (fx + w / 2, .16, fx + w / 2 + .16, .16 + hh + .16), (fx - w / 2, .16 + hh, fx + w / 2, .16 + hh + .16)): k.flat(box(a, b, c, d), (0, 0, z0 + .03), (1, 0, 0), (0, 1, 0), 'z_lozenge', (fx, 0, .8, 0)); k.block(a, b, z0, c, d, z0 + .03, 'f_marble', 'xXyY')
    for g in (-1, 1):   # dark brackets of carved cells under the lintel, tile on the jambs
        prof = [(0., 1.90)]   # five hollows, each standing out over the last
        for i in range(5):
            (a0, b0), (a1, b1) = (.46 * (i / 5) ** 1.25, 1.90 + .85 * i / 5), (.46 * ((i + 1) / 5) ** 1.25, 1.90 + .85 * (i + 1) / 5); prof += [(a0 + (a1 - a0) * (1 - math.cos(v)), b0 + (b1 - b0) * math.sin(v)) for v in np.linspace(0, math.pi / 2, 7)[1:]] + [(a1 + .012, b1)]
        X_ = fx + g * 1.5; rows = np.array([[(X_ - g * a, y, z) for z in (1.34, 2.03)] for a, y in prof]); nn = np.cross(rows[8, 0] - rows[0, 0], rows[0, 1] - rows[0, 0]); k.strip(rows, 'c_muq', (.45, 1), flip=(nn[0] * -g) < 0, d=14); po = Polygon([(a, y) for a, y in prof] + [(0, 2.75)]).buffer(0)
        for z_, f_ in ((2.03, 1), (1.34, -1)): m_ = -g * f_; k.flat(affinity.scale(po, m_, 1, origin=(0, 0)), (X_, 0, z_), (f_, 0, 0), (0, 1, 0), 'c_cornice', (0, 0, .5, 0), 14)
        e = fx + g * 1.496; k.block(e, 0, 1.3, e, 1.52, 2.0, 'z_net', 'x' if g > 0 else 'X', 14); k.block(e, 1.52, 1.3, e, 1.655, 2.0, 'z_crest', 'x' if g > 0 else 'X', 14)
    k.lantern(fx, 2.5, .2, h, .75); k.rooms.append(dict(name='alcove', x0=x0, x1=x1, z0=z0, z1=z1, h=h)); k.solid(x0, x1, z0 - .3, z0 + .42, -.2, .16)

DT = dict(small_n=1.045, small_s=1.245, council=1.045, west=1.155, east=1.245, south=1.095, link=1.095, riadw=1.155, riade=1.045, vestibule=1.095)   # where the band over the tiles begins, room by room
def blind(k, axis, p, face, c, w=1.5, h=2.9, layer='c_bouquet', tint=(1, 1, 1), frame=True, ajar=0, fan=None, rim=None):
    """a door in a frame on the face of a wall. ajar: one leaf stands open by so many degrees, dark behind it"""
    U = np.array((0, 0, -face) if axis == 'x' else (face, 0, 0), float); N = np.cross(U, (0, 1, 0)); O = np.array((p, 0, c) if axis == 'x' else (c, 0, p), float); k.tint = tint if layer == 'w_paint' else (1, 1, 1); L = 'w_paint' if layer == 'w_paint' else 'w_cedar'; T0 = k.tint; up = np.array((0, 1., 0))
    for g in (-1, 1): k.bar(O + U * g * (w / 2 + .05) + N * .05, O + U * g * (w / 2 + .05) + N * .05 + (0, h + .1, 0), .10, .10, L, up=N, faces='lrt', d=6)
    k.bar(O - U * (w / 2 + .1) + N * .05 + (0, h + .05, 0), O + U * (w / 2 + .1) + N * .05 + (0, h + .05, 0), .10, .10, L, up=N, faces='lrtb', d=6)
    k.tint = (.10, .08, .07); k.flat(box(-w / 2, 0, w / 2, h), O + N * .010, U, (0, 1, 0), 'w_cedar', d=4); k.tint = T0
    for g in (-1, 1):
        a, b = (-w / 2, -.006) if g < 0 else (.006, w / 2)
        if ajar and g > 0: al = math.radians(ajar); k.leaf(O + U * (w / 2 - .01) + N * .06 + up * .012, -U * math.cos(al) + N * math.sin(al), w / 2 - .02, h - .03, .05, 'z', layer, tint); k.tint = T0; continue
        inner = [box(a + .09, y0 + .09, b - .09, y0 + h / 2 - .05) for y0 in (0, h / 2)]; k.flat(box(a, 0, b, h).difference(unary_union(inner)), O + N * .035, U, (0, 1, 0), L, d=8)
        for q in inner: x0, y0, x1, y1 = q.bounds; sh = k.sheets[layer]; k.flat(q.buffer(.025, join_style=2), O + N * .018, U, (0, 1, 0), layer, k.fit(q, layer) if layer in ('c_bouquet', 'c_door') else (x0, y0, 1, 0), 8)
    k.tint = (1, 1, 1); not ajar and k.bar(O - U * .19 + N * .06 + (0, 1.12, 0), O + U * .16 + N * .06 + (0, 1.12, 0), .022, .022, 'm_brass', faces='lbrt', d=6); not ajar and [k.bar(O + U * a + N * .035 + (0, 1.08, 0), O + U * a + N * .035 + (0, 1.16, 0), .03, .07, 'm_brass', up=N, faces='lrt', d=6) for a in (-.14, -.05, .08)]
    if rim: q = box(-w / 2 - .17, 0, w / 2 + .17, h + .17).difference(box(-w / 2 - .10, 0, w / 2 + .10, h + .10)); k.tint = rim; k.flat(q, O + N * .008, U, (0, 1, 0), 'w_paint', d=6); k.tint = (1, 1, 1)
    if frame:   # the fan of plaster over it, drawn for this very shape; in rooms the band over the tiles climbs round both
        F_ = .74 * w / 1.5; y = h + .10; sh = k.sheets['s_fan']; W = w * .92 + .06; P = Polygon([(W / 2 * math.cos(q) * (1 - .02 * math.sin(2 * q) ** 2), F_ * math.sin(q) ** .94) for q in np.linspace(0, math.pi, 48)]); lay = fan or ('s_fan' if k.zone in ('council', 'east', 'riade', 'vestibule', 'great', 'fore') else 's_shell'); k.flat(affinity.translate(P, 0, y), O + N * .016, U, (0, 1, 0), lay, (-W / 2, y, np.array((W / sh['w'], F_ / sh['h'])), 0), 14)
        dt = DT.get(k.zone); hw = .20
        if dt:
            X, T = w / 2 + .13, y + F_ + .03; kk = hw / .24; k.flat(box(-X - hw, dt, -X, T), O + N * .014, U, (0, 1, 0), 's_hem', (-X - hw, dt, kk, 1)); k.flat(box(X, dt, X + hw, T), O + N * .014, U, (0, 1, 0), 's_hem', (X + hw, dt, kk, 1)); k.flat(box(-X - hw, T, X + hw, T + hw), O + N * .014, U, (0, 1, 0), 's_hem', (0, T, kk, 0))
            k.flat(box(-X, 0, X, T).difference(box(-w / 2 - .09, 0, w / 2 + .09, h + .09)).difference(affinity.translate(P.buffer(-.01), 0, y)), O + N * .013, U, (0, 1, 0), 'p_tadelakt')

def great(k):
    k.zone = 'great'; x, z = 24.85, 14.9; H = 5.85; k.d = 9.; k.hem = .20
    for a in (('x', -x, 1, -z, z), ('x', x, -1, -z, z), ('z', -z, 1, -x, x), ('z', z, -1, -x, x)): k.wall(*a, H, [(0, .05, 'z_cobalt'), (.05, .36, 'z_lozenge'), (.36, .495, 'z_crest')], [(3.98, 4.40, 's_strap')], tint=WHITE_)
    for c in (-19.2, -9.6, 9.6, 19.2): blind(k, 'z', z, -1, c)
    for c in (-21.4, -4.4, 1.8, 8., 14.2, 20.4): blind(k, 'z', -z, 1, c)
    for c in (-11.6, 11.6): c < 0 and blind(k, 'x', -x, 1, c); blind(k, 'x', x, -1, c)
    # floors: the gallery, then the open court with its two axes
    g = GAL.difference(G.buffer(-.02)); k.floor(g, 0, 'f_green', (0, 0, 1, 0)); C = G.buffer(-.55, join_style=2); k.ring(-21.85, -11.9, 21.85, 11.9, .55, 0, 'z_floor', 2); ax = unary_union([box(-1.6, -11.35, 1.6, 11.35), box(-21.3, -1.6, 21.3, 1.6)]); mid = box(-4.4, -4.4, 4.4, 4.4); k.floor(C.difference(unary_union([ax, mid])), 0, 'f_lozenge', (0, 0, 1, 0)); k.floor(ax.difference(mid), 0, 'f_green', (0, 0, 1, 0)); k.floor(mid.difference(box(-3, -3, 3, 3)), 0, 'z_khatam', (0, 0, 1, 0))
    # the low basin, chequered, with a marble bowl in it
    e = 3.0; k.d = 12.; [k.wall(a, p, f, -e, e, .42, [], [], 'z_floor', frames=False) for a, p, f in (('x', -e, -1), ('x', e, 1), ('z', -e, -1), ('z', e, 1))]; k.ring(-e, -e, e, e, .36, .42, 'z_floor', 1); q = e - .36; [k.wall(a, p, f, -q, q, .42, [], [], 'z_floor', y0=-.05, frames=False) for a, p, f in (('x', -q, 1), ('x', q, -1), ('z', -q, 1), ('z', q, -1))]; k.floor(box(-q, -q, q, q), -.05, 'z_floor'); k.pools.append(dict(x0=-q, x1=q, z0=-q, z1=q, y=.33)); [k.solid(*v, -.5, .42) for v in ((-e, e, -e, -q), (-e, e, q, e), (-e, -q, -q, q), (q, e, -q, q))]; k.solid(-q, q, -q, q, -.6, -.05)
    k.bowl(0, 0, -.05, 1.05, .92, .14, .24); [k.bowl(X, 0, 0, .58, .62, .10, .17) for X in (-14.5, 14.5)]; k.d = 9.
    for axis, p, a, b, n in (('z', -11.9, -21.85, 21.85, 15), ('z', 11.9, -21.85, 21.85, 15), ('x', -21.85, -11.9, 11.9, 9), ('x', 21.85, -11.9, 11.9, 9)): k.bays(axis, p, a, b, n)
    for X in (-21.85, 21.85):
        for Z in (-11.9, 11.9): k.post(X, Z, 2.78, .14)
    # beams across the gallery from post to wall, blue rails over them
    for i in range(1, 15): X = -21.85 + i * 43.7 / 15; [cross(k, 'z', X, a, b) for a, b in ((-z, -11.9), (11.9, z))]
    for i in range(1, 9): Z = -11.9 + i * 23.8 / 9; [cross(k, 'x', Z, a, b) for a, b in ((-x, -21.85), (21.85, x))]
    k.d = 7.; h = 4.42; [k.ceil_beams(*q, h, .62, .15, 'c_stripe', 'c_stripe') for q in ((-x, x, -z, -11.9), (-x, x, 11.9, z), (-x, -21.85, -11.9, 11.9), (21.85, x, -11.9, 11.9))]
    a, b, y0, y1 = 22.25, 12.3, 4.55, 5.85; a = 21.45; b = 11.5
    for P, E in ((((-a, y0, -b), (a, y0, -b), (x, y1, -z), (-x, y1, -z)), 0), (((a, y0, b), (-a, y0, b), (-x, y1, z), (x, y1, z)), 0), (((-a, y0, b), (-a, y0, -b), (-x, y1, -z), (-x, y1, z)), 0), (((a, y0, -b), (a, y0, b), (x, y1, z), (x, y1, -z)), 0)): k.slope(P)
    for p, q in (((a, -b), (-a, -b)), ((-a, b), (a, b)), ((-a, -b), (-a, b)), ((a, b), (a, -b))): k.eave(p[::1], q, y0 - .015)
    k.floor(box(-21.86, -11.91, 21.86, 11.91).difference(box(-a, -b, a, b)), 4.50, 'w_paint'); k.tint = YELL; k.ceiling(box(-21.95, -12.0, 21.95, 12.0).difference(box(-a, -b, a, b)), 4.49, 'w_paint'); k.tint = (1, 1, 1)
    for a in (('x', -x, 1, -z, z), ('x', x, -1, -z, z), ('z', -z, 1, -x, x), ('z', z, -1, -x, x)): k.wall(*a, TOP + .75, y0=5.8, tint=(.98, .80, .58), frames=False)
    k.tint = BLUE_
    for y in (6.35, 7.55): k.d = 3.; [k.flat(box(-L / 2, y, L / 2, y + .09), O_, U_, (0, 1, 0), 'w_paint', d=3) for O_, U_, L in (((-x + .012, 0, 0), (0, 0, -1), 2 * z), ((x - .012, 0, 0), (0, 0, 1), 2 * z), ((0, 0, -z + .012), (1, 0, 0), 2 * x), ((0, 0, z - .012), (-1, 0, 0), 2 * x))]
    k.tint = (1, 1, 1); k.d = 9.
    for X in (-19, -9.5, 0, 9.5, 19): [k.lantern(X, 2.55, Z, 4.4, .8) for Z in (-13.4, 13.4)]
    for Z in (-6, 6): [k.lantern(X, 2.55, Z, 4.4, .8) for X in (-23.35, 23.35)]
    for q in ((-x, x, -z, -11.9), (-x, x, 11.9, z), (-x, -21.85, -11.9, 11.9), (21.85, x, -11.9, 11.9)): k.solid(*q, 4.4, 5.3); k.rooms.append(dict(name='gallery', x0=q[0], x1=q[1], z0=q[2], z1=q[3], h=4.4))

def cross(k, axis, c, a, b):
    W = (lambda t, y: (c, y, t)) if axis == 'z' else (lambda t, y: (t, y, c)); k.tint = BLUE_; U = np.array((0, 0, 1.) if axis == 'z' else (1., 0, 0)); O = np.array(W(0, 0)); T = 2.90
    k.bar(W(a, T - .05), W(b, T - .05), .10, .10, 'w_paint', d=6); k.bar(W(a, T + .43), W(b, T + .43), .09, .08, 'w_paint', d=6)
    for sg in (1, -1): k.flat(box(a, T, b, T + .4) if sg > 0 else box(-b, T, -a, T + .4), O, U * sg, (0, 1, 0), 'w_lattice', (a, T + .02, 3.2, 0), 6)
    k.tint = (1, 1, 1)

def eaves(k, x0, z0, x1, z1, y, out=.62, up=.42):
    """a cedar eave and three rows of green tile round the inside of a court"""
    a, b, c, d = x0 + out, z0 + out, x1 - out, z1 - out
    for P in (((a, y, b), (c, y, b), (x1, y + up, z0), (x0, y + up, z0)), ((c, y, d), (a, y, d), (x0, y + up, z1), (x1, y + up, z1)), ((a, y, d), (a, y, b), (x0, y + up, z0), (x0, y + up, z1)), ((c, y, b), (c, y, d), (x1, y + up, z1), (x1, y + up, z0))): k.slope(P)
    for p, q in (((c, b), (a, b)), ((a, d), (c, d)), ((a, b), (a, d)), ((c, d), (c, b))): k.eave(p, q, y - .01)
    k.ceiling(box(x0, z0, x1, z1).difference(box(a, b, c, d)), y - .05, 'w_cedar'); o = out - .06
    for n, L, f in ((int((x1 - x0) / .42), x1 - x0, lambda t: ((x0 + t, z0), (0, 1))), (int((x1 - x0) / .42), x1 - x0, lambda t: ((x0 + t, z1), (0, -1))), (int((z1 - z0) / .42), z1 - z0, lambda t: ((x0, z0 + t), (1, 0))), (int((z1 - z0) / .42), z1 - z0, lambda t: ((x1, z0 + t), (-1, 0)))):
        for i in range(1, n): (px, pz), (dx, dz) = f(L * i / n); k.bar((px, y - .13, pz), (px + dx * o, y - .13, pz + dz * o), .10, .15, 'w_cedar', faces='lbre', d=4); k.bar((px, y - .28, pz), (px + dx * o * .55, y - .28, pz + dz * o * .55), .10, .15, 'w_cedar', faces='lbre', d=4)

def beds(k, x0, z0, x1, z1, walk, cross_, hub, y=.10, layer='z_floor'):
    """a garden in four quarters: raised kerbs of tile, dark earth"""
    F = box(x0, z0, x1, z1); I = F.buffer(-walk, join_style=2); cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; ways = unary_union([box(cx - cross_ / 2, z0, cx + cross_ / 2, z1), box(x0, cz - cross_ / 2, x1, cz + cross_ / 2), Polygon([(cx + hub * math.cos(t), cz + hub * math.sin(t)) for t in (math.pi / 8 + i * math.pi / 4 for i in range(8))])]); B = I.difference(ways); kerb = .16
    k.floor(F.difference(B), 0, 'f_green' if layer == 'z_floor' else layer)
    for g in B.geoms:
        inner = g.buffer(-kerb, join_style=2); k.floor(g.difference(inner), y, 'z_strip', (0, 0, kerb / .06 / 2, 0), 6); k.floor(inner, y - .035, 'e_soil', d=6)
        for R, f in ((np.array(g.exterior.coords), 1), (np.array(inner.exterior.coords), -1)):
            ccw = Polygon(R).exterior.is_ccw
            for a, b in zip(R[:-1], R[1:]): L = math.hypot(*(b - a)); U = np.array((b[0] - a[0], 0, b[1] - a[1])) / L; N = np.cross(U, (0, 1, 0)); M = np.array(((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2)); inn = g.contains(Point(M[0] + N[0] * .05, M[2] + N[2] * .05)) and (f < 0 or True); o = np.array((a[0], 0, a[1])); want = not inn if f > 0 else inner.contains(Point(M[0] + N[0] * .05, M[2] + N[2] * .05)); (want or (o := np.array((b[0], 0, b[1])), U := -U)); k.flat(box(0, 0 if f > 0 else y - .035, L, y), o, U, (0, 1, 0), 'z_floor', d=6)
        k.beds.append([[round(v, 3) for v in p] for p in inner.exterior.coords[:-1]]); X0, Z0, X1, Z1 = g.bounds; k.solids.append(dict(ring=[[round(v, 3) for v in p] for p in g.exterior.coords[:-1]], y0=-.3, y=y))
    return B

def octpool(k, x, z, r, y=.38, bowl=.7):
    p = lambda q: [(x + q / math.cos(math.pi / 8) * math.cos(t), z + q / math.cos(math.pi / 8) * math.sin(t)) for t in (math.pi / 8 + i * math.pi / 4 for i in range(8))]; A, B = p(r), p(r - .26); k.floor(Polygon(A).difference(Polygon(B)), y, 'f_marble'); k.floor(Polygon(B), .02, 'z_khatam')
    for R, f, y0 in ((A, 1, 0), (B, -1, .02)):
        for i in range(8):
            a, b = np.array(R[i]), np.array(R[(i + 1) % 8]); L = math.hypot(*(b - a)); U = np.array((b[0] - a[0], 0, b[1] - a[1])) / L; N = np.cross(U, (0, 1, 0)); o = np.array((a[0], 0, a[1])); out = np.dot(N, np.array(((a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z)))
            if (out > 0) != (f > 0): o = np.array((b[0], 0, b[1])); U = -U
            k.flat(box(0, y0, L, y), o, U, (0, 1, 0), 'z_khatam')
    k.pools.append(dict(ring=[[round(v, 3) for v in q] for q in B], x=x, z=z, r=round(r - .26, 3), y=round(y - .09, 3))); k.solids.append(dict(ring=[[round(v, 3) for v in q] for q in A], y0=-.3, y=y, hollow=round(r - .26, 3))); bowl and k.bowl(x, z, .02, bowl, .84, .11, .19)

def riad(k):
    k.zone = 'riad'; k.hem = 0; k.d = 7.; x0, z0, x1, z1 = R.bounds; H = TOP + .75; top = [(4.95, 5.35, 's_strap'), (5.35, 5.55, 's_band')]
    for a in (('x', x0, 1, z0, z1), ('x', x1, -1, z0, z1), ('z', z0, 1, x0, x1), ('z', z1, -1, x0, x1)): k.wall(*a, 6.6, [(0, .05, 'z_cobalt'), (.05, .36, 'z_lozenge'), (.36, .495, 'z_crest')], top + [(5.55, 6.1, 'c_cornice')], tint=WHITE_)
    k.d = 6.; eaves(k, x0, z0, x1, z1, 6.62)
    for a in (('x', x0, 1, z0, z1), ('x', x1, -1, z0, z1), ('z', z0, 1, x0, x1), ('z', z1, -1, x0, x1)): k.wall(*a, H, y0=7.0, tint=PINK, frames=False)
    for c in (-26.5, -21.5, -1.6, 3.6): blind(k, 'z', z1, -1, c, layer='w_paint', tint=BLUE_)
    for c in (-26.5, -21.5, -16.5, -11.5, -6.5, -1.5, 3.5): blind(k, 'z', z0, 1, c, layer='w_paint', tint=BLUE_, ajar=66 if c == -11.5 else 0)
    for c in (-52, -24): blind(k, 'x', x0, 1, c, layer='w_paint', tint=BLUE_); blind(k, 'x', x1, -1, c, layer='w_paint', tint=BLUE_)
    for i, c in enumerate((-24, -19, -14, -9, -4, 1)): barred(k, 'z', z0, 1, c, *((1.1, 1.5, 1.35) if i % 2 else (.7, .95, 3.1)))
    for i, c in enumerate((-24, 1)): barred(k, 'z', z1, -1, c, 1.1, 1.5, 1.35)
    for X, f in ((x0, 1), (x1, -1)): [barred(k, 'x', X, f, c, 1.0, 1.4, 1.35) for c in (-49.6, -26.2)]
    B = beds(k, x0, z0, x1, z1, 2.7, 3.0, 5.4); octpool(k, -11.5, -37.75, 2.5, .42, .85)
    # what grows: rings of tall trees and low green
    r = np.random.default_rng(17)
    for i, g in enumerate(sorted(B.geoms, key=lambda g: (g.centroid.x, g.centroid.y))):
        a, b, c, d = g.bounds; cx, cz = g.centroid.x, g.centroid.y; sx, sz = (1 if cx > -11.5 else -1), (1 if cz > -37.75 else -1)
        T = [('orange', cx + sx * 3.0, cz + sz * 3.2, 4.6), ('orange', cx - sx * 2.6, cz + sz * 3.3, 4.2), ('orange', cx + sx * 3.2, cz - sz * 2.4, 4.4), ('cyp', cx + sx * .2, cz + sz * .3, [11.5, 9.5, 10.5, 12][i]), (['date', 'fan', 'date', 'date'][i], cx + sx * 3.4, cz + sz * 4.4, [15.5, 14, 13.5, 16.5][i]), (['date', 'fan'][i % 2], cx - sx * 4.2, cz - sz * 1.2, [17.5, 13][i % 2]) if i in (0, 3) else ('orange', cx - sx * 3.4, cz - sz * 3.4, 4.3), ('banana', cx - sx * 1.6, cz - sz * .2, 3.6), ('broad', cx + sx * 4.4, cz + sz * .7, 7.6)]
        for t in T:
            if g.buffer(-.5).contains(Point(t[1], t[2])): k.trees.append([t[0], round(t[1], 2), round(t[2], 2), t[3]])
    for X in (-29.0, 6.0): [k.lantern(X, 2.5, Z, 2.6, .8) for Z in ()]
    for X, Z in ((-17.5, -31.5), (-5.5, -31.5), (-17.5, -44), (-5.5, -44)): post(k, X, Z)
    k.d = 12.

def barred(k, axis, p, face, c, w, h, y0):
    """a window behind iron scrolls, its shutters closed"""
    U = np.array((0, 0, -face) if axis == 'x' else (face, 0, 0), float); N = np.cross(U, (0, 1, 0)); O = np.array((p, y0, c) if axis == 'x' else (c, y0, p), float); q = box(-w / 2, 0, w / 2, h); k.tint = BLUE_; k.flat(q.buffer(.07, join_style=2).difference(q), O + N * .03, U, (0, 1, 0), 'w_paint', d=6); [k.bar(O + U * a[0] + N * .015 + (0, a[1], 0), O + U * b[0] + N * .015 + (0, b[1], 0), .03, .012, 'w_paint', up=N, faces='lr', d=4) for a, b in (((-w / 2 - .065, -.07), (-w / 2 - .065, h + .07)), ((w / 2 + .065, -.07), (w / 2 + .065, h + .07)), ((-w / 2, h + .065), (w / 2, h + .065)))]; k.tint = (.62, .52, .45); k.flat(q, O + N * .004, U, (0, 1, 0), 'w_cedar', d=6); k.tint = (1, 1, 1); n = max(1, round(w / .30)); k.flat(q, O + N * .05, U, (0, 1, 0), 'g_iron', (-w / 2, 0, w / n / .17, 0), 6)

def post(k, x, z, h=2.3):
    k.bar((x, 0, z), (x, h - .1, z), .05, .05, 'm_brass', up=(1, 0, 0), faces='lbrt', d=3); k.lantern(x, h - .1, z, h, .8); k.solids.append(dict(x=x, z=z, r=.09, y0=-.2, y=h + .4))

def small(k):
    k.zone = 'small'; k.hem = .22; k.d = 9.; x0, z0, x1, z1 = S.bounds
    for a in (('x', x0, 1, z0, z1), ('x', x1, -1, z0, z1), ('z', z0, 1, x0, x1), ('z', z1, -1, x0, x1)): k.wall(*a, 6.6, [(0, .05, 'z_cobalt'), (.05, .36, 'z_lozenge'), (.36, .495, 'z_crest')], [(2.95, 3.15, 's_hem'), (3.15, 3.79, 's_nook'), (3.79, 4.43, 's_frieze'), (4.43, 4.58, 's_band'), (4.58, 6.20, 'w_carve')], tint=WHITE_)
    eaves(k, x0, z0, x1, z1, 6.62)
    for a in (('x', x0, 1, z0, z1), ('x', x1, -1, z0, z1), ('z', z0, 1, x0, x1), ('z', z1, -1, x0, x1)): k.wall(*a, TOP + .75, y0=7.0, tint=PINK, frames=False, d=5)
    [k.bar((p, 4.58, a), (p, 4.58, b), .16, .10, 'w_cedar', d=6) if ax == 'x' else k.bar((a, 4.58, p), (b, 4.58, p), .16, .10, 'w_cedar', d=6) for ax, p, a, b in (('x', x0, z0, z1), ('x', x1, z0, z1), ('z', z0, x0, x1), ('z', z1, x0, x1))]
    [blind(k, 'x', X, f, c, 1.2, 2.40, 'c_door', (1, 1, 1), False, rim=BLUE_) for X, f, c in ((x0, 1, -.9), (x0, 1, 8.4), (x1, -1, -.6), (x1, -1, 2.2))]
    B = beds(k, x0, z0, x1, z1, 1.9, 2.1, 2.6, layer='f_blue'); octpool(k, -84.15, 3.9, 1.35, .34, .52); cs = sorted(B.geoms, key=lambda g: (g.centroid.x, g.centroid.y))
    for i, g in enumerate(cs): cx, cz = g.centroid.x, g.centroid.y; sx, sz = (1 if cx > -84.15 else -1), (1 if cz > 3.9 else -1); k.trees.append([['orange', 'broad', 'orange', 'orange'][i], round(cx + sx * .3, 2), round(cz + sz * .4, 2), [6.6, 8.6, 7.4, 6.2][i]]); k.trees.append(['banana', round(cx - sx * .5, 2), round(cz + sz * 1.0, 2), 2.9]) if i in (1, 2) else None
    k.d = 12.

def panel(k, axis, p, face, c, w, y0, h):
    """an arch in low relief, filled with carving, in a frame"""
    U = np.array((0, 0, -face) if axis == 'x' else (face, 0, 0), float); N = np.cross(U, (0, 1, 0)); O = np.array((p, 0, c) if axis == 'x' else (c, 0, p), float); F = box(-w / 2, y0, w / 2, y0 + h); a = affinity.translate(lobed(w * .72, h * .84, 7), 0, y0 + .10); k.flat(F.difference(F.buffer(-.07, join_style=2)), O + N * .035, U, (0, 1, 0), 's_lace', (0, 0, .58, 0)); k.flat(F.buffer(-.07, join_style=2).difference(a), O + N * .022, U, (0, 1, 0), 's_painted', (-.2, y0, .8, 0)); k.flat(a, O + N * .006, U, (0, 1, 0), 's_sebka', (-.15, y0, 1, 0))
    for q, r in ((F, .035),): X0, Y0, X1, Y1 = q.bounds; [k.bar(O + U * s_[0] + (0, s_[1], 0) + N * r / 2, O + U * e_[0] + (0, e_[1], 0) + N * r / 2, .02, r, 'p_tadelakt', up=N, faces='lr', d=4) for s_, e_ in (((X0, Y0), (X0, Y1)), ((X0, Y1), (X1, Y1)), ((X1, Y1), (X1, Y0)), ((X1, Y0), (X0, Y0)))]

def whitecourt(k, b, bl, floor):
    """a plain court: white walls with a line of blue round every bay, a coping of green tile"""
    x0, z0, x1, z1 = b.bounds
    for a in (('x', x0, 1, z0, z1), ('x', x1, -1, z0, z1), ('z', z0, 1, x0, x1), ('z', z1, -1, x0, x1)): k.wall(*a, 6.3, [(0, .98, 'z_khatam'), (.98, 1.095, 'z_merlon')], tint=(1.12, 1.12, 1.13))
    k.ring(x0, z0, x1, z1, .24, 0, 'z_strip', 4); k.floor(b.buffer(-.24, join_style=2), 0, floor); eaves(k, x0, z0, x1, z1, 6.32, .34, .30)
    for a in (('x', x0, 1, z0, z1), ('x', x1, -1, z0, z1), ('z', z0, 1, x0, x1), ('z', z1, -1, x0, x1)): k.wall(*a, TOP + .75, y0=6.6, tint=PINK, frames=False, d=5)
    k.tint = (.16, .38, .66)
    for axis, p, f, c, w in bl:
        U = np.array((0, 0, -f) if axis == 'x' else (f, 0, 0), float); N = np.cross(U, (0, 1, 0)); O = np.array((p, 0, c) if axis == 'x' else (c, 0, p), float); q = box(-w / 2, 1.3, w / 2, 5.3); k.flat(q.difference(q.buffer(-.07, join_style=2)), O + N * .012, U, (0, 1, 0), 'w_paint', d=5)
    k.tint = (1, 1, 1)

def lane(k):
    k.zone = 'lane'; k.hem = 0; k.d = 8.; x0, z0, x1, z1 = A0.bounds; whitecourt(k, A0, [('x', x0, 1, -1.4, 3.2), ('x', x0, 1, 6.6, 3.2), ('x', x1, -1, -1.2, 4.2), ('x', x1, -1, 7.2, 2.2), ('z', z0, 1, -102.25, 3.6), ('z', z1, -1, -102.25, 3.6)], 'z_floor'); [blind(k, 'x', x0, 1, c, 1.3, 2.5, 'w_paint', BLUE_) for c in (-1.4, 6.6)]; blind(k, 'x', x1, -1, -1.2, 1.4, 2.6, 'w_paint', BLUE_); [k.lantern(X, 2.7, Z, 2.8, .8) for X, Z in ()]; bracket(k, -99.72, 1.6, -1); bracket(k, -104.78, 5.0, 1); k.d = 12.

def bracket(k, x, z, s, y=2.75, axis='x'):
    """a lantern on an arm from the wall"""
    X, Z = (x + s * .42, z) if axis == 'x' else (x, z + s * .42); k.bar((x, y + .50, z), (X, y + .50, Z), .025, .025, 'm_brass', faces='lbrt', d=3); k.lantern(X, y - .22, Z, y + .5, .8)

def littlecourt(k):
    k.zone = 'little'; k.d = 8.; x0, z0, x1, z1 = Q.bounds; whitecourt(k, Q, [('x', x0, 1, 13.6, 3.6), ('x', x1, -1, 13.6, 3.6), ('z', z0, 1, -53.6, 4.4), ('z', z0, 1, -45.4, 4.4), ('z', z1, -1, -53.6, 4.4), ('z', z1, -1, -49.5, 3.2), ('z', z1, -1, -45.4, 4.4)], 'z_floor'); [blind(k, 'z', z1, -1, c, 1.5, 2.7, 'w_paint', BLUE_) for c in (-53.6, -45.4)]; [blind(k, 'z', z0, 1, c, 1.5, 2.7, 'w_paint', BLUE_) for c in (-53.6, -45.4)]; octpool(k, -49.5, 11.95, 1.25, .36, .5); bracket(k, x0 + .02, 11.3, 1); bracket(k, x1 - .02, 11.9, -1); k.trees += [['orange', -56.2, 14.8, 4.0], ['orange', -42.9, 14.8, 4.2]]; [k.lathe(X, 0, 14.8, [(.24, 0), (.34, .10), (.40, .34), (.36, .5), (.42, .56), (.38, .57), (.30, .5), (.01, .5)], 'w_paint', 18) for X in ()]
    k.tint = (.10, .20, .42); [k.lathe(X, 0, 14.8, [(.30, 0), (.42, .12), (.50, .42), (.45, .60), (.52, .68), (.46, .69), (.40, .60), (.01, .60)], 'z_blue' if False else 'w_paint', 20) for X in (-56.2, -42.9)]; k.tint = (1, 1, 1); [k.solids.append(dict(x=X, z=14.8, r=.48, y0=-.2, y=.6)) for X in (-56.2, -42.9)]
    k.zone = 'roof'; k.d = 3.; x0, z0, x1, z1 = WELL.bounds; [k.wall(*a, TOP + .75, tint=WHITE_, frames=False) for a in (('x', x0, 1, z0, z1), ('x', x1, -1, z0, z1), ('z', z0, 1, x0, x1), ('z', z1, -1, x0, x1))]; k.floor(WELL, 0, 'f_bejmat'); k.d = 12.

def roofs(k):
    k.zone = 'roof'; k.d = 2.6; holes = unary_union([GAL, R, S, Q, A0, WELL] + k.sky); T = OUT.difference(holes); k.tint = PINK; k.floor(T, TOP, 'p_tadelakt', d=2.6)
    P = np.array(OUT.exterior.coords); sg = 1 if OUT.exterior.is_ccw else -1
    for a, b in zip(P[:-1], P[1:]):   # the outer walls: rose, blind, with a parapet
        if abs(a[0] - b[0]) < 1e-6: face = 1 if not OUT.contains(Point(a[0] + .1, (a[1] + b[1]) / 2)) else -1; k.wall('x', a[0], face, *sorted((a[1], b[1])), TOP + .75, tint=PINK, frames=False); k.wall('x', a[0] - face * .32, -face, *sorted((a[1], b[1])), TOP + .75, y0=TOP, tint=PINK, frames=False)
        else: face = 1 if not OUT.contains(Point((a[0] + b[0]) / 2, a[1] + .1)) else -1; k.wall('z', a[1], face, *sorted((a[0], b[0])), TOP + .75, tint=PINK, frames=False); k.wall('z', a[1] - face * .32, -face, *sorted((a[0], b[0])), TOP + .75, y0=TOP, tint=PINK, frames=False)
    k.tint = PINK; k.floor(OUT.difference(OUT.buffer(-.32, join_style=2)), TOP + .75, 'p_tadelakt')
    for q in (GAL, R, S, Q, A0, WELL):
        o = q.buffer(.3, join_style=2); x0, z0, x1, z1 = o.bounds; k.tint = PINK; k.floor(o.difference(q), TOP + .75, 'p_tadelakt'); [k.wall(*a, TOP + .75, y0=TOP, tint=PINK, frames=False) for a in (('x', x0, -1, z0, z1), ('x', x1, 1, z0, z1), ('z', z0, -1, x0, x1), ('z', z1, 1, x0, x1))]; [k.solid(*v, TOP - .1, TOP + .75) for v in ((x0, x1, z0, z0 + .3), (x0, x1, z1 - .3, z1), (x0, x0 + .3, z0, z1), (x1 - .3, x1, z0, z1))]
    for p in k.sky:
        c = p.centroid; A = p.buffer(.10, join_style=2); k.tint = WHITE_; k.floor(A.difference(p), TOP + .55, 'p_tadelakt'); R_ = np.array(A.exterior.coords)
        for a, b in zip(R_[:-1], R_[1:]): L = math.hypot(*(b - a)); U = np.array((b[0] - a[0], 0, b[1] - a[1])) / L; N = np.cross(U, (0, 1, 0)); o = np.array((a[0], 0, a[1])); (np.dot(N, np.array((a[0] - c.x, 0, a[1] - c.y))) < 0) and (o := np.array((b[0], 0, b[1])), U := -U); k.flat(box(0, TOP, L, TOP + .55), o, U, (0, 1, 0), 'p_tadelakt')
        k.solids.append(dict(x=round(c.x, 2), z=round(c.y, 2), r=.72, y0=TOP - .1, y=TOP + .55))
    k.tint = (1, 1, 1)
    def boxed(x0, z0, x1, z1, up):   # part of the roofs stands higher, with its own parapet
        y = TOP + up; k.tint = PINK; [k.wall(*a, y + .45, y0=TOP, tint=PINK, frames=False) for a in (('x', x0, -1, z0, z1), ('x', x1, 1, z0, z1), ('z', z0, -1, x0, x1), ('z', z1, 1, x0, x1))]; e = .24; [k.wall(*a, y + .45, y0=y, tint=PINK, frames=False) for a in (('x', x0 + e, 1, z0, z1), ('x', x1 - e, -1, z0, z1), ('z', z0 + e, 1, x0, x1), ('z', z1 - e, -1, x0, x1))]; k.tint = PINK; k.floor(box(x0, z0, x1, z1), y, 'p_tadelakt'); k.floor(box(x0, z0, x1, z1).difference(box(x0 + e, z0 + e, x1 - e, z1 - e)), y + .45, 'p_tadelakt'); k.tint = (1, 1, 1); k.solid(x0, x1, z0, z1, TOP - .1, y); [k.solid(*v, y - .1, y + .45) for v in ((x0, x1, z0, z0 + e), (x0, x1, z1 - e, z1), (x0, x0 + e, z0, z1), (x1 - e, x1, z0, z1))]
    def hipped(x0, z0, x1, z1, h, up):
        b = TOP + up; k.tint = PINK; [k.wall(*a, b, y0=TOP, tint=PINK, frames=False) for a in (('x', x0, -1, z0, z1), ('x', x1, 1, z0, z1), ('z', z0, -1, x0, x1), ('z', z1, 1, x0, x1))]; k.tint = (1, 1, 1); o = .25; X0, Z0, X1, Z1 = x0 - o, z0 - o, x1 + o, z1 + o; r = min(X1 - X0, Z1 - Z0) / 2; mx, mz = (X0 + X1) / 2, (Z0 + Z1) / 2; lz = Z1 - Z0 > X1 - X0; A, B = ((mx, b + h, Z0 + r), (mx, b + h, Z1 - r)) if lz else ((X0 + r, b + h, mz), (X1 - r, b + h, mz))
        P, Q_, R_, S_ = (X0, b, Z0), (X0, b, Z1), (X1, b, Z1), (X1, b, Z0)
        for sl in (((P, Q_, B, A), (R_, S_, A, B), (S_, P, A), (Q_, R_, B)) if lz else ((Q_, R_, B, A), (S_, P, A, B), (P, Q_, A), (R_, S_, B))): k.slope(sl)
        k.ceiling(box(X0, Z0, X1, Z1), b, 'w_cedar'); [k.solid(x0 + r * i / 5, x1 - r * i / 5, z0 + r * i / 5, z1 - r * i / 5, TOP - .1, b + h * (i + .5) / 5) for i in range(5)]
    for q in ((25.3, -8.4, 32.6, 8.4, 2.7, 1.0), (10.2, -47.4, 16.6, -28.2, 2.5, 1.0), (-40.6, -46.8, -33.2, -28.6, 2.8, 1.0), (-90.6, 11.6, -77.7, 17.4, 2.1, .7), (-90.6, -8.5, -77.7, -3.6, 1.7, .5), (-9.2, 15.5, 9.2, 21.8, 2.2, .7), (-32.3, -7.6, -25.4, 7.4, 2.5, .8)): hipped(*q)
    for q in ((-20.4, -19.2, -13.2, -15.5, .5), (-7.6, -19.2, -1.0, -15.5, .9), (-134.8, 12, -118, 24, .4), (-116, 14, -104, 30, 1.4), (-102, 13.5, -93, 25, .7), (-92, 22, -79, 33, 1.1), (-76, 15, -60, 25, .5), (-56, 21, -42, 31, 1.5), (-40, 14, -31, 23, .8), (-48, 34, -32, 48, .6), (12, 16.5, 23, 23.6, 1.2), (-24.6, 16.2, -12, 23.6, .4), (8.5, -26.5, 16.2, -20.2, .6), (-44.2, -58, -31.2, -48.6, 1.3), (-44.4, -27.2, -31.2, -22.6, .5), (8.2, -58.4, 16.2, -49, .9), (-49.6, -7.2, -35.4, 5.8, .6)):
        if not any(box(*q[:4]).buffer(.05).intersects(p) for p in list(k.sky) + [GAL, R, S, Q, A0, WELL]) and OUT.contains(box(*q[:4])): boxed(*q)
        else: print('roof block left out', q)
    k.d = 12.

def forecourt(k):
    k.zone = 'fore'; k.d = 4.; k.tint = (1.05, .95, .88); k.floor(box(-135.6, -8.8, -111.1, 9.0), 0, 'f_bejmat', (0, 0, 1.6, 0)); k.tint = (1, 1, 1); k.zone = 'fore'
    for z in (-6.6, 7.2):
        for i in range(4): k.trees.append([['cyp', 'orange', 'date', 'orange'][i], -115.5 - i * 5.2, z, [9.5, 4.6, 10.5, 4.4][i]])
    blind(k, 'x', -111.1, -1, -4.4, 1.6, 2.9, 'c_bouquet'); bracket(k, -111.12, 4.6, -1); bracket(k, -111.12, .6, -1); k.d = 12.

def solids(k):
    """what stops you: everything within the outline that is not court, room or doorway, in as few boxes as rows allow"""
    V = [GAL, R, S, Q, A0, WELL] + [box(r['x0'], r['z0'], r['x1'], r['z1']) for r in k.rooms if r['name'] != 'gallery']; L = []
    for o in k.open: q = box(o['a'], o['c'] - o['w'] / 2, o['b'], o['c'] + o['w'] / 2) if o['axis'] == 'x' else box(o['c'] - o['w'] / 2, o['a'], o['c'] + o['w'] / 2, o['b']); V.append(q); x0, z0, x1, z1 = q.bounds; k.solid(x0, x1, z0, z1, o['y0'] + o['h'] * (.985 if o['kind'] == 'flat' else .90), TOP); o['y0'] > 0 and k.solid(x0, x1, z0, z1, -1, o['y0'])
    M = OUT.difference(unary_union(V)); Z = sorted({round(p[1], 4) for g in (M.geoms if hasattr(M, 'geoms') else [M]) for rr in [g.exterior] + list(g.interiors) for p in rr.coords}); run = {}; out = []
    for a, b in zip(Z[:-1], Z[1:]):
        if b - a < 1e-4: continue
        q = M.intersection(box(-200, a + 1e-5, 200, b - 1e-5)); now = {}
        for g in (q.geoms if hasattr(q, 'geoms') else [q]):
            if g.is_empty or g.geom_type != 'Polygon': continue
            x0, _, x1, _ = g.bounds; key = (round(x0, 3), round(x1, 3)); now[key] = (run[key][0] if key in run else a, b)
        for key, v in run.items():
            if key not in now: out.append((*key, *v))
        run = now
    out += [(*key, *v) for key, v in run.items()]; [k.solid(x0, x1, a, b, -1, TOP) for x0, x1, a, b in out]
    for r in k.rooms:
        if r['name'] != 'gallery': k.solid(r['x0'], r['x1'], r['z0'], r['z1'], r['h'] + .35, TOP)
    print('boxes', len(out), 'solids', len(k.solids))

def pack(charts, W):
    """rows of charts, tallest first"""
    I = sorted(range(len(charts)), key=lambda i: (-charts[i][1], -charts[i][0])); at = [None] * len(charts); shelves = []; y = 0; gap = 2
    for i in I:
        w, h = charts[i][0] + gap, charts[i][1] + gap; put = None
        for s in shelves:
            if s[2] >= h and s[1] + w <= W: put = s; break
        if not put: put = [y, 0, h]; shelves.append(put); y += h
        at[i] = (put[1] + 1, put[0] + 1); put[1] += w; shelves = [s for s in shelves if W - s[1] > 5]
    return at, y

def write(k, sh, LAY, out, more=None):
    """charts into the map, everything into two files"""
    P, N, UV, Qq, C, L, T = [np.concatenate(a) for a in (k.P, k.N, k.UV, k.Q, k.C, k.L, k.T)]; ch = k.charts
    # a chart longer than the map is squeezed; then everything is scaled until it fits
    W, Hm = 2048, 2048; f = 1.; lim = 2000
    while True:
        q = [(min(lim, max(3, int(math.ceil((w - 1) * f)) + 1)), min(lim, max(3, int(math.ceil((h - 1) * f)) + 1))) for w, h in ch]; at, used = pack(q, W)
        if used <= Hm: break
        f *= .96
    A = np.array(at, np.float32)[C]; S_ = np.array(q, np.float32)[C]; U2 = (A + .5 + Qq * (S_ - 1)) / (W, Hm); print('charts', len(ch), 'rows used', used, 'of', Hm, 'scale', round(f, 3), 'points', sum(a * b for a, b in q)); zones = {}
    for z, t in k.I: zones.setdefault(z, []).append(t)
    zones = {z: np.concatenate(t) for z, t in zones.items()}; print('vertices', len(P), 'triangles', sum(map(len, zones.values())), {z: len(t) for z, t in zones.items()})
    np.savez(out + '/palace.npz', P=P, N=N, UV=UV, U2=U2, L=L, T=T, C=C, **{'z_' + z: t for z, t in zones.items()})
    json.dump(dict(layers=LAY, sheets=sh, solids=k.solids, lamps=k.lamps, trees=k.trees, rooms=k.rooms, pools=k.pools, beds=k.beds, atlas=[W, Hm, f, used], open=[{a: b for a, b in o.items() if a != 'shape'} for o in k.open], **(more or {})), open(out + '/palace.json', 'w'))

if __name__ == '__main__':
    orn, out = sys.argv[1:3]; sh = json.load(open(orn + '/sheets.json')); LAY = json.load(open(orn + '/layers.json')) if False else sorted(sh); sh['m_lamp'] = dict(w=.3, h=.35, deep=.001, mean=[.9, .72, .42]); LAY.append('m_lamp')
    k = Palace(sh, LAY); k.beds = []; plan(k); solids(k); write(k, sh, LAY, out, dict(outline=list(OUT.exterior.coords), glass=k.glass))
