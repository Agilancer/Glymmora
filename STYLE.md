# Glymmora pixel-art bible

Feedback from the player's parent: the old soft vector art "looked like baby art". The new look is **2D pixel art that a
9-year-old thinks is cool**: think a modern indie pixel adventure (Celeste, Eastward, Sea of Stars, Pokémon Gen 4–5
sprites, Terraria) rather than a toddler sticker book.

## Rules
- **Real pixels only.** The world renders into a 427×240 buffer (`#cv`) scaled 3× with `image-rendering: pixelated`.
  1 art pixel = 3 stage units (`G.Pix.S`). Everything on the canvas is a pixel sprite (`P.spr`) or a pixel primitive
  (`P.rect/dot/disc/oval/ring/oring/line/twinkle`). No anti-aliased vector paths, gradients or `fillText` on the canvas.
  Use `P.text()` for canvas text (crisp Pixelify Sans, dark outline).
- **Light from the top-left.** Shapes are lit with `p.ell / p.cap / p.poly` (sphere / tube / bevel shading banded into
  5-step ramps with ordered dithering). Ramp index 0 is the deepest tone, used for outlines and separation lines.
- **Outline**: 1 px deep-indigo `P.OUT` (#140f26) around every sprite (automatic in `P.spr`). Use `{ol:true}` on parts
  that overlap others to get a 1 px separation line.
- **Palette**: the ramps in `P.R` (hue-shifted: shadows drift to indigo, lights to warm yellow). Prefer them; for
  one-off colours use `P.mkRamp(hex)`. Saturated, rich colours over pastels. Deep navy/indigo for UI chrome,
  electric blue/cyan accents (blue is Lily's favourite colour), gold for rewards, mint/green for "go".
- **Cool, not babyish**: no blush cheeks, no dot-eyed kawaii faces, no rounded bubble-letter UI. Creatures get
  attitude: glowing eyes, determined brows, shades, scarves, horns, crystals, flames. Silhouettes must read at 1×.
- **Sizes (art px)**: wild slimes 12–40 wide; friends ~20–30 tall; hero ~22 tall; rare species ~18–26; trees ~40–70.
  DOM portraits draw the same sprite at an integer CSS scale (`image-rendering: pixelated`).
- **Animation**: few frames, snappy. Bob/hop by whole pixels; squash with `P.blit(..., {sx, sy})` sparingly.

## Engine (js/pix.js → `G.Pix`, alias `P`)
- `P.spr(key, w, h, ox, oy, fn(p), {outline})` → cached sprite `{cv, pw, ph, pox, poy, w, h, ox, oy}` (w/h/ox/oy in
  stage units, so `ctx.drawImage(s.cv, x - s.ox, y - s.oy, s.w, s.h)` works on the world canvas).
- Painter `p`: `ell(cx,cy,rx,ry,ramp,o)`, `circ`, `cap(x1,y1,r1,x2,y2,r2,ramp,o)`, `poly(pts,ramp,o)`, `tri`,
  `rect(x,y,w,h,col)`, `px(x,y,col)`, `line(x1,y1,x2,y2,col,w)`, `stamp(rows, legend, x, y, flip)`, `map(fn)`,
  `outline(col)`, `glow(col,rad,alpha)`. Options: `lv` (brighten), `rim` (reflected light), `ol` (separation line),
  `mask` (only over existing pixels), `under` (only into empty pixels), `shade:'flat'`, `c` (flat colour), `k`
  (ramp index for flat), `bevel`, `dither:false`, `alpha` (dithered transparency), `noShine`.
- `P.blit(ctx, spr, x, y, {flip, sx, sy, alpha})` draws snapped to the art grid.
- `P.gradient(w,h,cols)` banded dithered gradient painter; `P.noise/fbm/hash` for textures; `P.bayer(x,y)`.
- `P.text(str, sizePx, col, {oc, sh, w})` text sprite (size in art px, ~8–16).

## Character API (js/pixart.js → `G.PX`)
`G.PX.friendSpr(id, form, o)` (hero, capy, cat, snaggle, drake, doodle; o: skin, hat, power, blink, atk, t, doodle),
`G.PX.wildSpr(tier, mods)`, `G.PX.rareSpr(speciesId, shiny)`, `G.PX.hatSpr(id)`, `G.PX.projSpr(kind, frame)`,
`G.PX.likeSpr(id)`, `G.PX.portrait(canvasEl, id, form, o)` and `G.PX.rarePortrait(canvasEl, sp, shiny, unknown)`
for DOM canvases. Anchor = feet.

## UI (DOM)
Font **Pixelify Sans**. Panels: deep navy (#181b3b / #262b54) with a 3 px notched pixel border (box-shadow steps,
no border-radius), inner 3 px highlight on top, darker bottom lip. Buttons: chunky, notched corners, bevel
(light top row, dark bottom row), press = shift down 3 px. Icons are pixelated at boot from the SVG symbols.
