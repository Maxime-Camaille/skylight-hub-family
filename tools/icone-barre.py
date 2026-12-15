"""Version d'une couleur de l'icône d'origine (assets/icon/icon.svg), pour la barre de Home Assistant.
Les formes viennent du fichier : cartes, barres, rond et coche. Les couleurs sont retirées : les cartes
deviennent pleines, le blanc (barres, coche) devient des trous, et un fin liseré sépare les cartes qui se chevauchent."""
# Requiert : pip install skia-pathops
import re, sys, math, pathops
svg = open(sys.argv[1]).read()
K = 0.5522847498
def rrect(x0, y0, x1, y1, r):
    p = pathops.Path(); r = min(r, (x1-x0)/2, (y1-y0)/2); k = r*K
    p.moveTo(x0+r, y0); p.lineTo(x1-r, y0); p.cubicTo(x1-r+k, y0, x1, y0+r-k, x1, y0+r)
    p.lineTo(x1, y1-r); p.cubicTo(x1, y1-r+k, x1-r+k, y1, x1-r, y1)
    p.lineTo(x0+r, y1); p.cubicTo(x0+r-k, y1, x0, y1-r+k, x0, y1-r)
    p.lineTo(x0, y0+r); p.cubicTo(x0, y0+r-k, x0+r-k, y0, x0+r, y0); p.close(); return p
def circle(cx, cy, r): return rrect(cx-r, cy-r, cx+r, cy+r, r)
# rectangles arrondis du fichier : M{x0+r} {y0}H{x1-r}A{r} {r} 0 0 1 {x1} {y0+r}V..A.. {x1-r} {y1}H.. A.. {x0} {y1-r}...
rr = []
for m in re.finditer(r'<path d="M([\d.]+) ([\d.]+)H([\d.]+)A([\d.]+) [\d.]+ 0 0 1 ([\d.]+) [\d.]+V([\d.]+)A[^"]*"', svg):
    a, y0, b, r, x1, v = map(float, m.groups()); x0 = a - r; y1 = v + r
    t = (x0, y0, x1, y1, r)
    if t not in rr: rr.append(t)
cards = sorted([t for t in rr if t[4] >= 60], key=lambda t: t[1])
bars = [t for t in rr if t[4] < 60]
c = re.search(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="#fff"', svg); cx, cy, cr = map(float, c.groups())
ck = re.search(r'<path d="M([\d.]+) ([\d.]+) L([\d.]+) ([\d.]+) L([\d.]+) ([\d.]+)" fill="none" stroke="#fff" stroke-width="([\d.]+)"', svg)
pts = list(map(float, ck.groups()[:6])); sw = float(ck.group(7))
assert len(cards) == 3 and len(bars) == 6, (cards, bars)
G = 30  # liseré entre deux cartes, en unités du fichier (1024)
def grow(t, g): return rrect(t[0]-g, t[1]-g, t[2]+g, t[3]+g, t[4]+g)
def op(a, b, o): return pathops.op(a, b, o)
U, D = pathops.PathOp.UNION, pathops.PathOp.DIFFERENCE
shape = pathops.Path()
layers = [rrect(*t) for t in cards] + [circle(cx, cy, cr)]
halos = [grow(t, G) for t in cards] + [circle(cx, cy, cr+G)]
for i, L in enumerate(layers):
    shape = op(op(shape, halos[i], D), L, U)
for t in bars: shape = op(shape, rrect(*t), D)
chk = pathops.Path(); chk.moveTo(pts[0], pts[1]); chk.lineTo(pts[2], pts[3]); chk.lineTo(pts[4], pts[5])
chk.stroke(sw, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4); chk.convertConicsToQuads()
shape = op(shape, chk, D)
x0, y0, x1, y1 = shape.bounds; s = 22.5/max(x1-x0, y1-y0)
tx = 12 - (x0+x1)/2*s; ty = 12 - (y0+y1)/2*s
shape = shape.transform(s, 0, 0, s, tx, ty)
out = []
class Pen:
    def moveTo(self, p): out.append('M%.2f %.2f' % p)
    def lineTo(self, p): out.append('L%.2f %.2f' % p)
    def curveTo(self, *ps): out.append('C' + ' '.join('%.2f %.2f' % p for p in ps))
    def qCurveTo(self, *ps):
        # points TrueType : entre deux points de contrôle, le point sur la courbe est implicite (le milieu)
        for i in range(len(ps) - 1):
            c = ps[i]
            e = ps[i+1] if i == len(ps) - 2 else ((ps[i][0]+ps[i+1][0])/2, (ps[i][1]+ps[i+1][1])/2)
            out.append('Q%.2f %.2f %.2f %.2f' % (c + e))
    def closePath(self): out.append('Z')
    def addComponent(self, *a): raise ValueError
    def endPath(self): pass
shape.draw(Pen())
print(''.join(out).replace(' -', '-'))
