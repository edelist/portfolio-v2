"""Rebuild the card logos as small, clean SVGs from their traced sources.

    python3 tools/logos.py              every assets/logos/src/*.svg
    python3 tools/logos.py red-hat      just these

The sources in assets/logos/src/ are auto-traced: thousands of tiny curves
(up to 17,000 in one 15px mark) written with eight decimals, each path offset
by its own translate(), and a fill per path even where hundreds in a row share
one colour. This writes assets/logos/NAME.svg — 2.1 MB of sources become about
200 KB (72 KB gzipped) — in the same painting order:

- every path in absolute coordinates with its translate() baked in;
- its curves flattened and simplified (Douglas-Peucker) to straight segments
  that stay within 1/TOLERANCE of the logo's size of the trace: 0.015px at
  the 15px size, 0.06px at 4x zoom;
- points rounded to a quarter of that, and written as relative commands from
  the rounded points, so no rounding error builds up along a path;
- consecutive paths with identical attributes merged into one (overlaps stack
  exactly as before), the root's sizing attributes kept as they are.

The result is still a vector, so it stays sharp at any position and zoom.
Against the traces, rendered in the page's 15px box at 1x-3x and whole and
fractional offsets, it differs only in anti-aliasing: a few percent of edge
pixels on the most detailed marks, by 1-3 levels on average. Standard
library only.
"""
import math
import os
import re
import sys
import xml.etree.ElementTree as ET

SVG_NS = 'http://www.w3.org/2000/svg'
# Shapes stay within size/TOLERANCE of the trace (see above).
TOLERANCE = 1000
ET.register_namespace('', SVG_NS)
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'logos')
TOKEN = re.compile(r'[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?')
ARGS = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'C': 6, 'S': 4, 'Q': 4, 'T': 2, 'Z': 0}


def absolute(d, dx=0.0, dy=0.0):
    """Path data → list of subpaths, each [('M', x, y), ('L', x, y) | ('C', 6 nums) | ('Q', 4 nums), …, ('Z',)?]."""
    toks = TOKEN.findall(d)
    out, i, cmd = [], 0, None
    x = y = sx = sy = 0.0
    last_c2 = last_q = None          # reflected control points for S / T
    while i < len(toks):
        if toks[i].isalpha():
            cmd = toks[i]; i += 1
            if cmd in 'Zz':
                out.append(('Z',)); x, y = sx, sy; last_c2 = last_q = None
                continue
        if cmd is None:
            raise ValueError('path data must start with a command')
        up = cmd.upper()
        if up == 'A':
            raise ValueError('arc commands are not handled (none of the traced logos use them)')
        n = ARGS[up]
        vals = [float(v) for v in toks[i:i + n]]; i += n
        rel = cmd.islower()
        if up == 'M':
            x, y = (x + vals[0], y + vals[1]) if rel else (vals[0], vals[1])
            sx, sy = x, y; out.append(('M', x, y)); last_c2 = last_q = None
            cmd = 'l' if rel else 'L'                       # extra pairs are implicit lineto
        elif up in 'LHV':
            if up == 'L': x, y = (x + vals[0], y + vals[1]) if rel else (vals[0], vals[1])
            elif up == 'H': x = x + vals[0] if rel else vals[0]
            else: y = y + vals[0] if rel else vals[0]
            out.append(('L', x, y)); last_c2 = last_q = None
        elif up in 'CS':
            if up == 'C':
                p = [vals[k] + (x if k % 2 == 0 else y) if rel else vals[k] for k in range(6)]
            else:
                c1 = (2 * x - last_c2[0], 2 * y - last_c2[1]) if last_c2 else (x, y)
                q = [vals[k] + (x if k % 2 == 0 else y) if rel else vals[k] for k in range(4)]
                p = [c1[0], c1[1]] + q
            out.append(('C', *p)); last_c2 = (p[2], p[3]); last_q = None; x, y = p[4], p[5]
        elif up in 'QT':
            if up == 'Q':
                p = [vals[k] + (x if k % 2 == 0 else y) if rel else vals[k] for k in range(4)]
            else:
                c = (2 * x - last_q[0], 2 * y - last_q[1]) if last_q else (x, y)
                e = (x + vals[0], y + vals[1]) if rel else (vals[0], vals[1])
                p = [c[0], c[1], e[0], e[1]]
            out.append(('Q', *p)); last_q = (p[0], p[1]); last_c2 = None; x, y = p[2], p[3]
    # bake the translate in
    return [(s[0], *[v + (dx if k % 2 == 0 else dy) for k, v in enumerate(s[1:])]) for s in out]


def flatten(segs, tol):
    """Absolute segments → list of closed/open polylines [(x, y), …] within tol of the curves."""
    polys, cur, x, y = [], None, 0.0, 0.0
    def cubic(p0, p1, p2, p3, out, depth=0):
        # split until the control points sit within tol/4 of the chord
        dx, dy = p3[0] - p0[0], p3[1] - p0[1]; L = math.hypot(dx, dy) or 1e-9
        d1 = abs((p1[0] - p0[0]) * dy - (p1[1] - p0[1]) * dx) / L
        d2 = abs((p2[0] - p0[0]) * dy - (p2[1] - p0[1]) * dx) / L
        if max(d1, d2) <= tol / 4 or depth > 12:
            out.append(p3); return
        m01 = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2); m12 = ((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2)
        m23 = ((p2[0] + p3[0]) / 2, (p2[1] + p3[1]) / 2); a = ((m01[0] + m12[0]) / 2, (m01[1] + m12[1]) / 2)
        b = ((m12[0] + m23[0]) / 2, (m12[1] + m23[1]) / 2); mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        cubic(p0, m01, a, mid, out, depth + 1); cubic(mid, b, m23, p3, out, depth + 1)
    for sg in segs:
        c = sg[0]
        if c == 'M':
            cur = [(sg[1], sg[2])]; polys.append([cur, False]); x, y = sg[1], sg[2]
        elif c == 'Z':
            polys[-1][1] = True
        elif c == 'L':
            cur.append((sg[1], sg[2])); x, y = sg[1], sg[2]
        elif c == 'C':
            cubic((x, y), (sg[1], sg[2]), (sg[3], sg[4]), (sg[5], sg[6]), cur); x, y = sg[5], sg[6]
        elif c == 'Q':
            q0, q1, q2 = (x, y), (sg[1], sg[2]), (sg[3], sg[4])
            cubic(q0, (q0[0] + 2 / 3 * (q1[0] - q0[0]), q0[1] + 2 / 3 * (q1[1] - q0[1])),
                  (q2[0] + 2 / 3 * (q1[0] - q2[0]), q2[1] + 2 / 3 * (q1[1] - q2[1])), q2, cur); x, y = sg[3], sg[4]
    return polys


def simplify(pts, tol):
    """Douglas-Peucker, iterative; keeps the first and last point."""
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True; stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop(); (ax, ay), (bx, by) = pts[a], pts[b]
        dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy)
        far, fi = -1.0, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs((px - ax) * dy - (py - ay) * dx) / L if L else math.hypot(px - ax, py - ay)
            if d > far: far, fi = d, i
        if far > tol: keep[fi] = True; stack += [(a, fi), (fi, b)]
    return [p for p, k in zip(pts, keep) if k]


def polyline_d(polys, dec):
    q = lambda v: round(v, dec)
    text, cx, cy = '', 0.0, 0.0
    for pts, closed in polys:
        if closed and len(pts) > 1 and pts[0] == pts[-1]: pts = pts[:-1]
        if closed and len(pts) < 3: continue
        p = [(q(x), q(y)) for x, y in pts]
        text += ('M' if not text else 'm') + join([fmt(v, dec) for v in ((p[0][0], p[0][1]) if not text else (p[0][0] - cx, p[0][1] - cy))])
        prev = p[0]; body = []
        for pt in p[1:]:
            if pt == prev: continue
            body += [fmt(pt[0] - prev[0], dec), fmt(pt[1] - prev[1], dec)]; prev = pt
        if body: text += 'l' + join(body)
        if closed: text += 'z'; cx, cy = p[0]
        else: cx, cy = prev
    return text


def fmt(v, dec):
    s = f'{round(v, dec):.{dec}f}'.rstrip('0').rstrip('.') if dec else str(int(round(v)))
    if s in ('-0', ''): s = '0'
    return s.replace('0.', '.', 1) if s.startswith('0.') else s.replace('-0.', '-.', 1)


def join(nums):
    out = ''
    for n in nums:
        out += n if not out or n.startswith('-') else ' ' + n
    return out


def size_of(root):
    vb = root.get('viewBox')
    if vb:
        w, h = [float(v) for v in vb.replace(',', ' ').split()[2:4]]
    else:
        w, h = float(root.get('width', 100)), float(root.get('height', 100))
    return max(w, h)


def rebuild(name):
    src = os.path.join(DIR, 'src', name + '.svg')
    tree = ET.parse(src); root = tree.getroot()
    size = size_of(root)
    tol = size / TOLERANCE                                   # geometric tolerance, logo units
    dec = max(0, math.ceil(math.log10(4 / tol)))            # rounding step at most tol/4

    def process(parent):
        kids = list(parent)
        for k in kids: parent.remove(k)
        merged = []
        for el in kids:
            tag = el.tag.split('}')[-1]
            if tag == 'path':
                tr = el.get('transform') or ''
                m = re.fullmatch(r'\s*translate\(\s*([-\d.eE+]+)[\s,]+([-\d.eE+]+)\s*\)\s*', tr) if tr else None
                if tr and not m: raise ValueError(f'{name}: unsupported transform {tr!r}')
                dx, dy = (float(m.group(1)), float(m.group(2))) if m else (0.0, 0.0)
                segs = absolute(el.get('d', ''), dx, dy)
                attrs = {k: v for k, v in el.attrib.items() if k not in ('d', 'transform')}
                if merged and merged[-1][0] == 'path' and merged[-1][1] == attrs:
                    merged[-1][2].extend(segs)
                else:
                    merged.append(['path', attrs, segs])
            else:
                if tag == 'g': process(el)
                merged.append(['el', el, None])
        for kind, a, segs in merged:
            if kind == 'path':
                p = ET.SubElement(parent, f'{{{SVG_NS}}}path', a)
                polys = [[simplify(pts, tol), closed] for pts, closed in flatten(segs, tol)]
                p.set('d', polyline_d(polys, dec))
            else:
                parent.append(a)

    process(root)
    for el in root.iter():
        el.tail = None; el.text = None if el.tag.split('}')[-1] != 'style' else el.text
    out = os.path.join(DIR, name + '.svg')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(ET.tostring(root, encoding='unicode'))
    return out, os.path.getsize(src), os.path.getsize(out), dec


if __name__ == '__main__':
    names = sys.argv[1:] or sorted(f[:-4] for f in os.listdir(os.path.join(DIR, 'src')) if f.endswith('.svg'))
    for n in names:
        if not re.fullmatch(r'[a-z0-9-]+', n):
            sys.exit(f'logo names are lowercase letters, digits and dashes: {n!r}')
        out, a, b, dec = rebuild(n)
        print(f'{n:22} {a // 1024:5d} KB → {b // 1024:4d} KB  ({dec} decimals)')
