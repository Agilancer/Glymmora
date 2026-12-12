# Builds fonts/digits.woff2: bold pixel digits 0-9 drawn on Pixelify Sans' grid (6x8 pixels, same advance),
# because Pixelify's own 2 and 5 read like 8 and S. Run: python3 tools/digits-font.py  (needs fonttools + brotli)
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
import os

DIGITS = {
 '0': ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
 '1': ['..##..', '.###..', '####..', '..##..', '..##..', '..##..', '..##..', '######'],
 '2': ['.####.', '##..##', '....##', '...##.', '..##..', '.##...', '##....', '######'],
 '3': ['.####.', '##..##', '....##', '..###.', '....##', '....##', '##..##', '.####.'],
 '4': ['...##.', '..###.', '.####.', '##.##.', '######', '...##.', '...##.', '...##.'],
 '5': ['######', '##....', '##....', '#####.', '....##', '....##', '##..##', '.####.'],
 '6': ['.####.', '##....', '##....', '#####.', '##..##', '##..##', '##..##', '.####.'],
 '7': ['######', '....##', '....##', '...##.', '..##..', '..##..', '..##..', '..##..'],
 '8': ['.####.', '##..##', '##..##', '.####.', '##..##', '##..##', '##..##', '.####.'],
 '9': ['.####.', '##..##', '##..##', '##..##', '.#####', '....##', '....##', '.####.'],
}
PX, LSB, ADV = 80, 61, 603  # one pixel = 80 units; 6x8 pixels = 480x640, like Pixelify Sans Bold

def rects(rows):
    # horizontal runs per row, merged downwards when the same run repeats
    H = len(rows); runs = []
    for r, row in enumerate(rows):
        x = 0
        while x < len(row):
            if row[x] == '#':
                x0 = x
                while x < len(row) and row[x] == '#': x += 1
                runs.append([x0, x, r, r + 1])
            else: x += 1
    merged = []
    for x0, x1, r0, r1 in runs:
        m = next((m for m in merged if m[0] == x0 and m[1] == x1 and m[3] == r0), None)
        if m: m[3] = r1
        else: merged.append([x0, x1, r0, r1])
    return [(x0, x1, H - r1, H - r0) for x0, x1, r0, r1 in merged]  # y measured up from the baseline

def glyph(rows):
    pen = TTGlyphPen(None)
    for x0, x1, y0, y1 in rects(rows):
        X0, X1, Y0, Y1 = LSB + x0 * PX, LSB + x1 * PX, y0 * PX, y1 * PX
        pen.moveTo((X0, Y0)); pen.lineTo((X0, Y1)); pen.lineTo((X1, Y1)); pen.lineTo((X1, Y0)); pen.closePath()  # clockwise
    return pen.glyph()

names = ['.notdef'] + ['d' + k for k in DIGITS]
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(names)
fb.setupCharacterMap({ord(k): 'd' + k for k in DIGITS})
glyphs = {'.notdef': TTGlyphPen(None).glyph()}
glyphs.update({'d' + k: glyph(v) for k, v in DIGITS.items()})
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({n: (ADV if n != '.notdef' else 500, LSB if n != '.notdef' else 0) for n in names})
fb.setupHorizontalHeader(ascent=920, descent=-280)
fb.setupNameTable({'familyName': 'GlymDigits', 'styleName': 'Bold'})
fb.setupOS2(sTypoAscender=920, sTypoDescender=-280, usWinAscent=920, usWinDescent=280, usWeightClass=700, sCapHeight=640, sxHeight=480)
fb.setupPost()
out = os.path.join(os.path.dirname(__file__), '..', 'fonts', 'digits.woff2')
fb.font.flavor = 'woff2'
fb.save(out)
print('wrote', os.path.normpath(out))
