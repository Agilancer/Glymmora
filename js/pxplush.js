'use strict';
// Glymmora pixel art: the Snaggle family of funny-ugly plush monsters (Gobbles, Stitches, Sockett, Honkle).
// Same rules as pixart.js: art pixels, anchored at the feet (0,0), light from the top-left, 1px dark outline.
// Each one has real-looking teeth, mismatched eyes and visible stitches, like Snaggle.
(function (G) {
  const P = G.Pix, A = G.PX;
  const OUT = P.OUT;
  const TOOTH = '#fff8e8', TOOTH2 = '#d8ccb8', MOUTH = '#2a0a1a';
  // recolour the pixels of one ramp into another ramp inside a region (stripes, patches)
  const swapRamp = (p, from, to, inside) => {
    const F = P.ramp(from), T = P.ramp(to); const map = new Map(); F.forEach((c, i) => map.set(c, T[i]));
    p.map((col, x, y) => (inside(x, y) && map.has(col)) ? map.get(col) : null);
  };
  const stitchLine = (p, pts, col) => { // dashed seam with little cross-stitches
    for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i]; p.px(x, y, col); if (i % 2 === 0) { p.px(x - 1, y, col); p.px(x + 1, y, col); } }
  };
  const button = (p, x, y, r, ramp) => { p.circ(x, y, r, ramp, { noShine: true }); p.px(x - 1, y, OUT); p.px(x + 1, y, OUT); };

  // ======================= GOBBLES (lumpy, giant underbite, slurps slimes) =======================
  A.GOB_SKIN = { gobble: 'teal' };
  A.f_gobble = function (p, form, o) {
    const ramp = form === 2 ? 'cyan' : form === 3 ? 'mint' : 'teal'; const R = P.ramp(ramp); const dk = P.hexOf(R[1]), lt = P.hexOf(R[4]);
    const big = form >= 1 ? 1 : 0; const rx = 10 + big, ry = 8 + big; const cy = -ry - 1;
    const lump = th => 1 + .06 * Math.sin(th * 5 + 1) + .05 * Math.sin(th * 11 + form);
    // stubby feet
    p.ell(-5, -1.5, 3.2, 2, ramp, { lv: -.1 }); p.ell(5, -1.5, 3.2, 2, ramp, { lv: -.1 });
    // lumpy body
    p.blob(0, cy, rx, ry, lump, ramp, {});
    // felt patch on the belly side with stitches
    p.rect(-rx + 2, cy + 1, 4, 4, '#ff9a3c'); p.rect(-rx + 2, cy + 1, 4, 1, '#ffe08a');
    for (let i = 0; i < 4; i += 2) { p.px(-rx + 1, cy + 1 + i, dk); p.px(-rx + 6, cy + 1 + i, dk); }
    // tufts on top
    for (const [x, y] of [[-3, cy - ry + 1], [0, cy - ry], [3, cy - ry + 1]]) { p.px(x, y, dk); p.px(x, y - 1, dk); }
    p.px(-6, cy - 3, lt); p.px(-7, cy - 2, lt); p.px(-5, cy - 4, lt);
    // tiny arms
    p.cap(-rx + 1, cy + 3, 1.5, -rx - 2, cy + 5, 1.2, ramp, { ol: true }); p.cap(rx - 1, cy + 3, 1.5, rx + 2, cy + 5, 1.2, ramp, { ol: true });
    // mismatched eyes, close together up top: a big googly one and a tiny beady one
    const ey = cy - 4;
    p.circ(-2, ey, 2.4, 'white', { noShine: true }); p.rect(-2 + (o.atk ? -1 : 0), ey, 2, 2, OUT);
    p.rect(3, ey - 1, 2, 2, OUT); p.px(3, ey - 1, '#ffffff');
    p.line(-4, ey - 3, -1, ey - 4, dk); // one grumpy brow
    // the giant underbite: mouth slit + a jutting lower jaw with tall bottom teeth
    const my = cy + 2, mw = 7 + big + (form === 2 ? 1 : 0);
    if (o.atk) { p.ell(0, my + 1, mw - 1, 3, [MOUTH, MOUTH, '#5a1a32', '#7a2a44', '#9a3a54'], { shade: 'flat', c: MOUTH }); }
    else p.rect(-mw + 1, my, mw * 2 - 1, 2, MOUTH);
    p.ell(0, my + 4, mw, 2.6, ramp, { ol: true, lv: .1 });
    const teeth = [[-mw + 2, 3], [-mw + 4, 2], [-1, 4], [2, 2], [mw - 3, 3]];
    for (const [x, h] of teeth) { p.rect(x, my + 3 - h, 1, h, TOOTH); p.px(x, my + 2, TOOTH2); }
    p.px(-2, my, TOOTH); p.px(3, my, TOOTH); // two little top teeth
    if (form === 2) { // Hoover Gob: suction swirls + a vacuum hose on its back
      p.cap(rx - 2, cy - 4, 1.8, rx + 3, cy - 9, 1.6, 'stone', { ol: true }); p.circ(rx + 3, cy - 10, 2, 'stone', {}); p.px(rx + 3, cy - 10, OUT);
      p.px(-rx - 1, cy - 4, lt); p.px(-rx - 2, cy - 5, lt); p.px(-rx - 1, cy - 6, lt);
    }
    if (form === 3) { // Gobstopper: a giant striped jawbreaker in one hand + braces on the teeth
      p.circ(rx + 3, cy + 1, 3.2, 'pink', {}); p.line(rx + 1, cy - 1, rx + 5, cy + 3, '#ffffff'); p.line(rx + 1, cy + 2, rx + 4, cy - 1, '#ffd84a');
      for (const [x] of teeth) p.px(x, my + 1, '#bcc6da');
      p.line(-mw + 2, my + 1, mw - 3, my + 1, '#7a84a2');
    }
  };

  // ======================= STITCHES (patchwork rag-doll, button eye, zipper grin) =======================
  A.f_stitch = function (p, form, o) {
    const L = form === 3 ? 'violet' : 'pink', Rr = form === 2 ? 'orange' : 'blue';
    const big = form >= 1 ? 1 : 0; const top = -27 - big;
    // noodle legs
    p.cap(-3, -6, 1.6, -4, -1, 1.4, L, { ol: true }); p.cap(3, -6, 1.6, 4, -1, 1.4, Rr, { ol: true });
    p.rect(-6, -1, 4, 1, OUT); p.rect(3, -1, 4, 1, OUT);
    // body: a tall rounded rag-doll sack, two halves sewn together
    p.cap(0, -9, 6 + big, 0, top + 7, 7 + big, L, {});
    swapRamp(p, L, Rr, (x) => x >= 0);
    // floppy yarn hair tufts
    for (const [x, c] of [[-4, '#ffd84a'], [-1, '#ff8fb4'], [2, '#ffd84a'], [5, '#ff8fb4']]) { p.line(x, top + 1, x + (x < 0 ? -1 : 1), top - 2, c); p.px(x, top, c); }
    // seam straight down the middle
    const seam = []; for (let y = top + 2; y <= -6; y++) seam.push([0, y]); stitchLine(p, seam, '#2a1438');
    // eyes: a big shiny button on one side, a wobbly googly on the other
    const ey = top + 8;
    button(p, -3, ey, 2.4, 'gold');
    p.circ(4, ey, 2.6, 'white', { noShine: true }); p.rect(4 + (o.atk ? 1 : 0), ey, 2, 2, OUT);
    // zipper grin full of flat teeth
    const my = ey + 5, mw = 4 + big;
    p.rect(-mw, my, mw * 2 + 1, o.atk ? 4 : 3, MOUTH);
    for (let x = -mw; x <= mw; x++) { p.px(x, my, (x & 1) ? TOOTH : TOOTH2); if (x > -mw && x < mw && (x & 1)) p.px(x, my + (o.atk ? 3 : 2), TOOTH); }
    p.rect(mw + 1, my, 1, 2, '#bcc6da'); p.px(mw + 2, my + 2, '#ffd84a'); // zipper pull
    // patch + noodle arms
    p.rect(-5, ey + 9, 3, 3, '#ffd84a'); p.px(-6, ey + 9, OUT); p.px(-6, ey + 11, OUT);
    p.cap(-6 - big, -12, 1.3, -9 - big, -8, 1.1, L, { ol: true });
    p.cap(6 + big, -12, 1.3, 9 + big, -15 - (o.atk ? 3 : 0), 1.1, Rr, { ol: true });
    if (form === 0 || form === 1) { p.px(10 + big, -16 - (o.atk ? 3 : 0), '#ffd84a'); p.px(11 + big, -16 - (o.atk ? 3 : 0), '#ffd84a'); } // a button ready to throw
    if (form === 1) { p.rect(1, -13, 3, 3, '#ffffff'); p.px(2, -12, '#ff8fb4'); } // extra heart patch
    if (form === 2) { // Button Blaster: bandolier of buttons
      p.line(-6, -19, 6, -9, '#5a2f26'); for (const k of [0, 1, 2, 3]) { const x = -5 + k * 3, y = -18 + k * 2.5; p.circ(x, y, 1.1, ['#1a0f36', '#3d2475', '#d6508e', '#ff8fb4', '#ffe0ea'], { noShine: true }); }
    }
    if (form === 3) { // Needlenose: a long silver needle with trailing thread
      p.line(1, top - 1, 7, top - 8, '#bcc6da'); p.line(1, top, 7, top - 7, '#7a84a2'); p.px(7, top - 8, '#ffffff');
      p.line(1, top, -4, top - 3, '#ff8fb4'); p.line(-4, top - 3, -7, top - 1, '#ff8fb4');
    }
  };

  // ======================= SOCKETT (striped sock-puppet with teeth, drops stinky socks) =======================
  A.f_sock = function (p, form, o) {
    const base = 'cream', str = form === 3 ? 'lime' : form === 2 ? 'blue' : 'red';
    const big = form >= 1 ? 1 : 0; const r = 6 + big; const top = -25 - big * 2; const ey = top + 8;
    // the foot of the sock, toe pointing forward, with the mouth at the toe
    p.ell(3, -4, 8 + big, 4, base, {});
    // the leg of the sock (tube)
    p.cap(-1, -6, r, -1, top + 4, r, base, {});
    // stripes all the way down, leaving a plain band where the face is
    swapRamp(p, base, str, (x, y) => y > top + 2 && Math.abs(y - ey) > 3 && x < 6 && (Math.floor((y + 40) / 2) % 2 === 0));
    // solid heel + toe
    p.ell(-5, -4, 3.2, 3, str, { mask: true }); p.ell(9 + big, -4, 3, 4, str, { mask: true });
    // ribbed cuff at the top
    p.ell(-1, top + 3, r + .5, 2.4, str, { ol: true });
    for (let x = -r + 1; x <= r - 1; x += 2) p.px(x - 1, top + 3, P.hexOf(P.ramp(str)[1]));
    // mismatched eyes: a big button and a wobbly googly
    button(p, -4, ey, 2.6, 'blue');
    p.circ(3, ey, 2.2, 'white', { noShine: true }); p.rect(3 + (o.atk ? 1 : 0), ey, 1, 2, OUT); p.px(4, ey, OUT);
    // mouth at the toe, lined with teeth
    const mx = 3, my = -4, open = o.atk ? 3 : 2;
    p.rect(mx - 1, my - 1, 9 + big, open, MOUTH);
    for (let x = mx - 1; x < mx + 8 + big; x += 2) { p.px(x, my - 1, TOOTH); p.px(x + 1, my - 2 + open, TOOTH); }
    p.px(mx + 8 + big, my - 1, OUT);
    // darning stitches
    stitchLine(p, [[2, ey + 4], [3, ey + 5], [4, ey + 6]], '#2a1438');
    if (form === 1) { for (const [x, y] of [[-8, top + 7], [-9, top + 12], [-8, top + 17]]) p.tri([x + 1, y - 1], [x - 2, y + 1], [x + 1, y + 2], 'purple', { ol: true }); } // felt spikes
    if (form === 2) { // Laundry Day: a clothes-peg on the cuff + a tiny spare sock
      p.rect(0, top - 2, 2, 5, '#d8a06a'); p.rect(0, top - 2, 1, 5, '#ad6d44'); p.px(1, top, '#bcc6da');
      p.cap(-10, -3, 1.6, -10, -8, 1.6, 'pink', { ol: true }); p.rect(-11, -9, 3, 1, '#ffffff');
    }
    if (form === 3) { // Stinkysock: green stink lines + a hole with a little toe peeking out
      for (const sx of [-7, 0, 7]) { p.px(sx, top - 1, '#a9e04a'); p.px(sx + 1, top - 2, '#a9e04a'); p.px(sx, top - 3, '#71b52c'); p.px(sx + 1, top - 4, '#a9e04a'); }
      p.rect(-5, -9, 2, 2, '#4a2a1a'); p.px(-5, -9, '#ff8a98');
    }
  };

  // ======================= HONKLE (pear-shaped, squeaky nose, giant buck teeth) =======================
  A.f_honk = function (p, form, o) {
    const ramp = form === 3 ? 'violet' : 'gold'; const R = P.ramp(ramp); const dk = P.hexOf(R[1]);
    const big = form >= 1 ? 1 : 0;
    // feet + pear body + head
    p.ell(-4, -1.5, 3, 2, ramp, { lv: -.1 }); p.ell(4, -1.5, 3, 2, ramp, { lv: -.1 });
    p.ell(0, -9, 9 + big, 8, ramp, {});
    p.ell(0, -20 - big, 6.5 + big, 6.5, ramp, {});
    // droopy floppy ears
    p.cap(-6 - big, -23 - big, 2, -10 - big, -15, 1.6, ramp, { ol: true }); p.cap(6 + big, -23 - big, 2, 10 + big, -15, 1.6, ramp, { ol: true });
    // belly patch with stitches
    p.ell(0, -8, 5, 4.5, 'cream', { mask: true, lv: .05 });
    for (let x = -4; x <= 4; x += 2) { p.px(x, -12, dk); }
    // hair tuft
    p.line(-1, -27 - big, -2, -30 - big, '#ff6a1e'); p.line(1, -27 - big, 2, -30 - big, '#ff9a3c'); p.px(0, -28 - big, '#ff6a1e');
    // eyes: one big round, one squinty (sleepy for Lullaby)
    const ey = -22 - big;
    if (form === 3) { p.line(-5, ey + 1, -2, ey + 1, OUT); p.line(2, ey + 1, 5, ey + 1, OUT); p.px(-5, ey, OUT); p.px(5, ey, OUT); }
    else { p.circ(-3, ey, 2.4, 'white', { noShine: true }); p.rect(-3 + (o.atk ? 1 : 0), ey, 2, 2, OUT); p.line(2, ey, 5, ey, OUT); p.px(3, ey + 1, OUT); }
    // the big squeaky nose
    const nr = 2.4 + big * .6 + (o.atk ? .6 : 0);
    p.circ(0, ey + 4, nr, 'red', {}); p.px(-1, ey + 3, '#ffc0a8');
    // two giant buck teeth under the nose
    const my = ey + 7;
    p.rect(-3, my, 6, o.atk ? 3 : 2, MOUTH);
    p.rect(-2, my, 2, 4, TOOTH); p.rect(1, my, 2, 4, TOOTH); p.px(-1, my + 3, TOOTH2); p.px(2, my + 3, TOOTH2);
    // stubby arms
    p.cap(-8 - big, -11, 1.5, -11 - big, -8, 1.2, ramp, { ol: true }); p.cap(8 + big, -11, 1.5, 11 + big, -8, 1.2, ramp, { ol: true });
    if (form === 2) { // Tuba Honkle: a big brass tuba hugged in front
      p.cap(-2, -6, 2.2, 4, -14, 2.6, 'gold', { ol: true }); p.ell(6, -16, 4.2, 2.2, 'gold', { ol: true }); p.ell(6, -16, 2.6, 1.2, ['#3e2018', '#3e2018', '#8f4a1c', '#8f4a1c', '#8f4a1c'], { shade: 'flat', c: '#3e2018' });
      p.px(-1, -9, '#fff3b0'); p.px(1, -11, '#fff3b0');
    }
    if (form === 3) { // Lullaby Honkle: a floppy nightcap with a star
      p.poly([[-6, -26], [6, -26], [9, -34], [3, -31]], 'blue', { bevel: 1, ol: true }); p.circ(10, -34, 1.5, 'white', {}); p.px(0, -29, '#ffd84a');
    }
  };

  // ======================= sprite boxes + hat anchors =======================
  Object.assign(A.FRIEND_BOX, { gobble: [38, 32, 19, 28], stitch: [32, 42, 16, 38], sock: [34, 38, 17, 34], honk: [36, 42, 18, 38] });
  const hatA = A.hatAnchor;
  A.hatAnchor = function (id, form) {
    if (id === 'gobble') return [0, form >= 1 ? -19 : -17];
    if (id === 'stitch') return [0, form >= 1 ? -30 : -29];
    if (id === 'sock') return [-1, form >= 1 ? -27 : -25];
    if (id === 'honk') return [0, form >= 1 ? -28 : -27];
    return hatA(id, form);
  };

  // ======================= projectiles + the dropped sock trap =======================
  const projA = A.projSpr;
  A.projSpr = function (kind, frame) {
    frame = frame || 0;
    if (kind === 'button') return P.spr(`pj_button_${frame}`, 12, 12, 6, 6, p => { p.circ(0, 0, 2.6, frame % 2 ? 'gold' : 'pink', { noShine: true }); p.px(-1, 0, OUT); p.px(1, 0, OUT); });
    if (kind === 'needle') return P.spr(`pj_needle_${frame}`, 16, 10, 8, 5, p => { p.line(-5, 0, 5, 0, '#bcc6da'); p.px(5, 0, '#ffffff'); p.px(-5, -1, '#7a84a2'); p.line(-6, 0, -7, frame % 2 ? 1 : -1, '#ff8fb4'); });
    return projA(kind, frame);
  };
  // a stinky sock lying on the path (k: 0 red, 1 blue, 2 green/stinky)
  A.sockTrapSpr = function (k) {
    const str = k === 2 ? 'lime' : k === 1 ? 'blue' : 'red';
    return P.spr('socktrap_' + k, 18, 12, 9, 8, p => {
      p.cap(-5, -2, 2, 2, -2, 2, 'cream', {}); p.ell(4, -1.5, 3, 2, 'cream', {});
      swapRamp(p, 'cream', str, (x) => x < 0 && ((x + 10) % 3 === 0));
      p.rect(-7, -4, 2, 4, '#eef2ff');
      p.rect(4, -1, 3, 1, MOUTH); p.px(4, -1, TOOTH); p.px(6, -1, TOOTH);
    });
  };
})(window.G);
