# Glymmora: handoff

This file is for whoever picks up the work next. It covers where the game stands, how it is built, what is unfinished, and how to test it.

For the game's design and the reasons behind each feature, see `DESIGN.md`. The pixel-art rules are in `STYLE.md`.

---

## 1. What it is

Glymmora is a browser game for Lily, age 9, played on desktop or on a tablet held in landscape. It is a slime-catching tower defense game:

- She places friends (hero slime, capybara, cat, a dragonet, a creature she draws herself, and the Snaggle family of funny-ugly plush monsters: Snaggle, Gobbles, Stitches, Sockett and Honkle) along a path to pop wild slimes.
- She solves math problems to cast spells and to capture rare slimes.
- Captured slimes fill a Slime-dex.
- Between levels she builds a block island, grows plant kits, opens capsules, and draws Doodles.

All creatures are original designs: no Pokémon, Tensura, Wings of Fire, Fuggler or Slime Rancher IP.

**Brief from her parent:**

| Topic | What they asked for |
|---|---|
| Goal | Addictive and extremely fun |
| Favourite colour | Blue |
| Math | She's great at it |
| Reading | She doesn't like reading, so the game is icon-first and voice-over is available |
| Art | Must not look babyish: "significantly cooler", a complete overhaul in 2D pixel art |
| Meshy (3D API) | Must not be used |

## 2. Running it

There is no build step and no dependencies. Serve the folder and open `index.html`:

```
python3 -m http.server 8765    # then open http://localhost:8765/
```

`dev-sprites.html` and `dev-plants.html` are developer sprite galleries, not part of the game. Leave them out when publishing.

## 3. Architecture

### Scripts and modules

- The game is vanilla JS. Classic `<script>` tags share one global namespace, `window.G`.
- The load order is set in `index.html`:
  `util → audio → save → data → art (legacy) → pix → pixart → pxplush → pxworld → pxplants → pxicons → mathmagic → battle → island → doodle → ui → main → debug`

### The stage

- The stage is a fixed 1280×720 box, scaled to the window with a CSS transform (`main.js` `fit()`).
- The battle map is 1040 px wide. A 240 px DOM panel sits on the right.

### The pixel pipeline (new this round)

- **Canvases.** `#cv` (the world) and `#fxcv` (confetti and similar effects) are **427×240 buffers**. CSS shows them at 1281×720 with `image-rendering: pixelated`.
- **Coordinates.** Each frame starts with `ctx.setTransform(1/3, 0, 0, 1/3, 0, 0)`. Game code therefore still uses 1280-space coordinates, and **1 art pixel = 3 world units** (`G.Pix.S`).
- **Snapping.** Sprites are snapped to whole art pixels when drawn.
- **Font.** All UI text uses *Pixelify Sans* (Google Fonts), except the digits 0-9. Pixelify's 2 and 5 read like 8 and S, so digits come from our own pixel font `fonts/digits.woff2` (`GlymDigits`, built by `tools/digits-font.py`, loaded with `unicode-range` so it only covers 0-9). On the canvas, `P.text` draws digits straight from pixel bitmaps below size 15 (`P.DIG_S` 4x6 under size 12, `P.DIG_L` 6x8 from 12), so small numbers stay crisp.

### File map

| File | What it holds |
|---|---|
| `js/pix.js` — `G.Pix` | The pixel engine. Includes a `Paint` class that shades spheres, tubes and bevels into 5-step hue-shifted ramps, plus Bayer dither, auto 1px outlines and stamps. Also: the `P.spr` sprite cache (LRU of 2500), `P.blit`, pixel primitives (`rect/dot/disc/oval/ring/line/twinkle`), crisp `P.text`, noise/fbm, and the `P.R` palette ramps. |
| `js/pixart.js` — `G.PX` | All character art: hero (6 skins, 3 forms), capy, cat, snaggle, drake, doodle (a pixelised version of her drawing), wild slimes for tiers 1–8 with Rocky/Ghost variants and the King, 17 rare species plus shiny versions, 19 hats, projectiles and the "Likes" items. Also the DOM helpers `drawInto`, `portrait`, `rarePortrait` and `friendSpr`. |
| `js/pxplush.js` | The four newer plush monsters (Gobbles, Stitches, Sockett, Honkle), their hat anchors, the button/needle projectiles and the dropped sock trap. Loaded after `pixart.js` and extends `G.PX`. |
| `js/pxworld.js` — `G.PXW` | Terrain, paths, scenery and sky for the battle map, title and world map. The world-map island sprites and trail dots are here too. |
| `js/pxplants.js` — `G.PXP` | The botanical kit plants (cherry blossom, bonsai, orchid, wisteria, and so on) at every health/build stage. |
| `js/pxicons.js` — `G.PXI` | Pixel UI icons, generated once at boot (`G.PXI.ready`). |
| `js/art.js` — `G.Art` | **Legacy vector art. Still loaded** because a few screens still call it (see §4). Delete it once nothing calls it. |
| `js/battle.js` | Tower defense: waves, friends, traits, rares, spells, evolution showcase, tutorial, endless mode. Its rendering now uses `G.Pix`, `G.PX` and `G.PXW`. |
| `js/ui.js` | All screens and modals: title, map, level card with power picker and Spicy toggle, results, Slime-dex, Goo Lab, daily gift, and settings. |
| `js/island.js` | The isometric block builder for the Home Island. |
| `js/doodle.js` | The Doodle Studio, where she draws her own friend. |
| `js/mathmagic.js` | The adaptive math problem card, used for spells, captures and revives. |
| `js/data.js` | Friends, levels, waves, species, hats, kits, and endless-mode wave generation. |
| `js/save.js` | The `localStorage` save. |
| `js/audio.js` | WebAudio sound effects and procedural music (title, map and 4 battle tracks), plus voice-over through `speechSynthesis`. |
| `js/debug.js` — `GLYM` | Test hooks: `unlockAll`, `quiet`, `ff(sec)`, `spots`, `ai`, `sim(levelId, opts)`. |
| `css/style.css` | All DOM styling (pixel-styled panels and buttons). |
| `css/kit.css` | Empty placeholder. It can be deleted, along with its `<link>` in `index.html`. |

## 4. State of the work

### Done and checked

**Engine, characters and creatures.** The pixel engine, every character, every form, every wild slime, all rares and shinies, hats, projectiles and items. Sprite sheets were rendered and reviewed by eye.

**Screens.** Converted to pixel art and reviewed by eye from screenshots:

- Title
- World map
- Level card
- Slime-dex
- Home Island (blocks and creatures)
- Doodle Studio layout

The level card includes the power picker, Spicy mode and reward chips.

**Battle.** Rendering runs on the new pipeline. Boot, a battle, rares and the evolution showcase all run with no console errors.

**Round-2 gameplay fixes** (from the two critic reviews):

- Power picker with hints.
- "Spicy" hard mode on cleared levels, with a first-clear reward.
- Hero rank-ups.
- Branch, hat and Doodle reward cards.
- A lose-screen hint box that suggests a counter friend.
- A 3-tap daily gift box.
- A rare-capture jingle.
- Three new battle music tracks, one per island; endless mode uses the third.
- Hats now start as "none".

**Endless balance.**

- Wave 10 is now a Mega Gloop warm-up.
- A King arrives every 10 waves from wave 20.
- Enemy HP grows by ×1.075 per wave after wave 18.
- The sim AI ends runs at about wave 50–60.

**Balance sims** (`GLYM.sim`):

- 1-1 is winnable with the hero alone (it is the tutorial).
- 1-2 needs a second friend.
- 1-3, 1-4, 2-2, 2-4, 3-1, 3-4, 4-2 and 4-4 win with 77–98 lives left.

### Not finished

The parent asked to wrap up and merge right away, so the overhaul was stopped part-way. What remains:

1. **Goo Lab capsule** is still the legacy smooth vector drawing. The floating "Tap!" label also uses a non-pixel font. The calls are `A.capsule` in `ui.js`. It needs a pixel capsule sprite (and crack stages) in `pixart.js` or `pxicons.js`.
2. **Doodle Studio sticker parts** are still vector: the blob, dome, eyes, teeth, mouths, heart, star, flower and horns. `doodle.js` uses `A.slimeBody`, `A.googly`, `A.teeth`, `A.stitch`, `A.snagMouth`, `A.smile`, `A.heart`, `A.star`, `A.sticker` and `A.proj`. The stickers stamp into her drawing, so they could stay smooth. The thumbnails in the parts palette should still look pixel.
3. **Home Island** (`island.js`) still uses legacy art for:
   - placed plants and kits (`A.plant`, `A.plantParts`) — switch to `G.PXP.plantSpr`
   - decorations (`A.deco`)
   - sparkles and hearts (`A.sparkle`, `A.heart`)
   - the "Likes" items (`A.like`) — switch to `G.PX.likeSpr`
   - rares (`A.rareSpr`) — switch to `G.PX.rareSpr`

   It also uses `A.E`, `A.FS` and `A.C`, the legacy palette helpers. The blocks and wandering creatures are already pixel.
4. **`ui.js` leftovers.** The calls are two `A.friend`, two `A.capsule` and one `A.like`. Move them to `G.PX.friendSpr`/`portrait` and `G.PX.likeSpr`.
5. **Delete `js/art.js`** once items 1–4 are done. Then remove `const A = G.Art` from `battle.js`, `doodle.js`, `island.js`, `main.js` and `ui.js`.
6. **Evolution showcase can overlap the level-intro banner.** This only happens if a friend evolves in the first seconds of a level (the screenshot script forces it). It is cosmetic. The fix is to hold the showcase until the intro banner has finished.
7. **The real-input playthrough (`tools/playtest.js`) has never been run** against the new art. It drives a fresh save through the title, the intro and the whole 1-1 tutorial using only mouse and touch. Run it and fix anything that blocks.
8. **Critic sign-off is still pending.** Two critics, each with about 20 years in the games industry, reviewed v1 and round 2. Their feedback was implemented, but they have not re-reviewed the pixel overhaul. Get both to approve: one covers art and UX, the other game design.
9. **Not yet published** as a claude.ai artifact. Publish with title "Glymmora" and icon "game", and leave out `dev-*.html` and `tools/`.

### Round 3 (parent feedback: math too hard, narrator options, more plush monsters)

- **Easier math.** Every level in `mathmagic.js` uses smaller numbers and friendlier fractions. The adaptive level now climbs slower (+0.15 right, −0.5 wrong) and never goes more than one step above the Settings level (old saves are clamped on load). Rare slimes add at most +1.
- **Narrator topics.** Every `G.voice.say` call carries a `cat` (`waves`, `newslime`, `rare`, `levelup`, `danger`, `math`, `rewards`, `help`, `chatter`; list in `G.VOICE_CATS`, `util.js`). Settings → Talking → *Topics* switches each one off (`settings.talk`). Tapped speaker buttons always speak. New lines: wave call-outs (`B.sayWave`), wave done, hero level ups, friend power-ups, tree-in-danger warnings (`B.dangerCheck`).
- **Hint arrows.** `UI.hintTick()` (every frame) points a bouncing arrow at the one next thing to tap: a rare slime, the hero card, a ready spell when the tree is hurt, a friend she has never tried, the play button, popup buttons, the current map level. Settings → *Hint arrows* (`settings.arrows`).
- **Four new plush monsters** (`data.js`): Gobbles (slurp cone that pulls slimes back; unlocks 2-1), Stitches (pinning buttons; 2-3), Sockett (drops sock traps on the path; 3-1) and Honkle (honk pulse around itself; 3-3). Their level-5 choices open on 3-1, 3-3, 4-1 and 4-3. Old saves get any friend from levels already won (`Save.upgrade`). New battle kinds: `pulse`, `trap`; `breath` gained `pull`/`stun`/`armorX`, shots gained `pin`. Stuns have a short immunity (`B.stunE`) and each slime can only be pulled back 180 units in total, so an uncrackable rocky slime can never be stuck forever.
- The battle panel shows friends in 3 columns. Island roamers are drawn with the pixel friend sprites.
- Balance (5 maxed copies + 1 cat, endless, ghosts removed): new monsters reach wave 40–54, like Capy 40, Whiskers 43, Drake 50.

## 5. Testing

Start the server on port 8765 first (see §2). Chromium and Playwright are needed: `require('playwright')`.

| Script | What it does |
|---|---|
| `node tools/shots.js [outDir]` | Takes screenshots of title, map, battle, rare, dex, island, lab, doodle and level card. Prints `errors: [...]`, which should be empty. |
| `node tools/sim.js '[["1-2",{"friends":["capy","cat"]}]]'` | Runs a headless balance sim through `GLYM.sim`. Prints win/lose, lives and wave. |
| `node tools/sheet.js <code.js> <out.png>` | Renders a sprite sheet with `dev-sprites.html`. The code file defines what is drawn. |
| `node tools/playtest.js [outDir]` | Plays the tutorial with real mouse and touch input (see item 7 above). |

Also run `for f in js/*.js; do node --check $f; done` as a syntax check after edits.

## 6. Conventions

- **Pixel art rules are in `STYLE.md`.** In short:
  - Every sprite gets a dark outline (`#140f26`).
  - Light comes from the top-left.
  - Shading uses hue-shifted 5-step ramps (`P.R`), with no smooth gradients on sprites.
  - Movement snaps to whole art pixels.
  - Text is Pixelify Sans.
- **Interface rules.** Buttons are icons first. Every bit of text can be read aloud. Mistakes show visual feedback, never error text.
- **Math.** The math card adapts to her level, from times tables up to fractions and 2-digit × 2-digit. Rarer slimes get harder problems.
- **Saves.** If you add new save fields, give them defaults in `save.js` so old saves still load.
