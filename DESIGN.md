# Glymmora — The Slime-Capturing World

A browser game for **Lily, age 9**, built for desktop or a tablet held in landscape.

## Who it's for

| Lily loves | How Glymmora uses it |
|---|---|
| **Bloons TD 6** | The core loop is tower defense. Wild slimes come in layers: a big slime splits into smaller ones when popped. There are Rocky (armored), Ghost (invisible) and Zippy (fast) slimes, plus a giant King slime boss. Friends evolve at Lv3 and Lv5, and at Lv5 you **choose one of two final forms**. There are also powers, 1x/2x/3x speed, stars and an endless mode. |
| **Pokémon characters** | You capture rare slimes into a **Slime-dex**. Undiscovered species show as silhouettes, every species has a shiny version, and friends go through visible evolutions. |
| ***That Time I Got Reincarnated as a Slime*** | A free **Hero Slime** sidekick levels up during each battle. It **gulps** a captured slime's power to copy it, and **naming** a slime makes it stronger. Her island becomes a town where all kinds of monsters live together. |
| **Fugglers** | **Snaggles** are original funny-ugly plush monsters. They have realistic human teeth, mismatched button eyes and visible stitches, and they burp. Their bite cracks rocky slimes. More of the family join later: **Gobbles** (giant underbite, slurps slimes backwards), **Stitches** (patchwork rag doll that pins slimes with buttons), **Sockett** (a sock puppet that drops stinky socks on the path) and **Honkle** (squeaky nose, its HONK pops everything around it). Species cards list tooth counts and silly "Likes". The Goo Lab sells blind-box capsules, and a rare **Golden Stitch** chase version shows up about 1 time in 24. |
| **Capybaras** | **Capy** throws yuzus and has a chill aura that makes slimes sleepy and slow. Its forms are Capybath (hot tub), Zen Capy (friends with everyone, so it boosts nearby friends) and Pull-Up Capy, which drives a tiny car down the path. |
| **Cats** | **Whiskers** sees Ghost slimes. Its forms are Pouncelot, Laser Lynx and Café Cat (bakes extra goo). Cats also nap on her island. |
| **Wings of Fire** | **Drake** is a dragonet whose final "tribe" you choose: Frostfang (ice) or Stormscale (lightning). Its scales change color with its mood. |
| **Drawing** | In the **Doodle Studio** she draws her own creature. It turns into a sticker-outlined friend that fights in battle, and she picks its power. |
| **Minecraft building** | The **Home Island** is an isometric block builder. Her captured slimes and her friends wander around on it. |
| **Realistic LEGO plant sets** | Each island is protected by a realistic plant: cherry blossom, bonsai, orchid or wisteria. Clearing an island earns that **Botanical Kit**, which she builds step by step and places on her island. |
| **Math (she's great at it)** | She **solves a math problem to cast spells and to capture rare slimes**, and rarer slimes get harder problems. She can also revive by answering 3 in a row. The difficulty adapts to her (from times tables up to fractions and 2-digit × 2-digit). |
| **Not loving reading** | Buttons are icons first. Any text can be read aloud with voice-over, the tutorial uses a pointing hand, and mistakes show visual feedback instead of error text. The narrator's topics (waves, level ups, tips...) can each be switched off, and hint arrows point at the next thing to tap when nobody is talking. |
| **Blue (favourite color)** | The world is sky-blue, with lavender and daisy-yellow accents. Lives are **daisy hearts**, a motif from her favourite purple shirt. |

## Loop

1. Pick a level on the World Map (4 islands × 4 levels, plus Endless *Sky Stampede*).
2. Place friends and pop slime layers to earn **Goo**. Upgrade friends and evolve them.
3. A **rare slime** sparkles past now and then. Tap it, solve the problem, and it's **CAPTURED**. Rare slimes never cost hearts.
4. Win stars, Gems and capsules. Unlock friends, blocks and Botanical Kits.
5. Back home: build, decorate, name slimes, open capsules and draw new Doodles. Then play another level.

## Tech

Plain HTML5 Canvas, DOM and vanilla JS with no build step. The stage is a fixed 1280×720 that scales to fit. All art is procedural canvas drawing, and all audio is synthesized with WebAudio. The game saves to `localStorage` when it's available.
Debug hooks live on `window.GLYM` for automated testing.
