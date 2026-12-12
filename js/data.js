'use strict';
(function (G) {
  // ---------------- wild slimes (enemy layers) ----------------
  G.TIERS = {
    1: { n: 'Mint Slime', hp: 1, spd: 50, r: 12, c: '#6fe0a0' },
    2: { n: 'Bubblegum Slime', hp: 1, spd: 60, r: 13, c: '#ff94c6' },
    3: { n: 'Lemon Slime', hp: 1, spd: 74, r: 14, c: '#ffdd55' },
    4: { n: 'Tangerine Slime', hp: 1, spd: 90, r: 15, c: '#ffa64a' },
    5: { n: 'Grape Slime', hp: 1, spd: 108, r: 16, c: '#b38cff' },
    6: { n: 'Jumbo Jelly', hp: 5, spd: 48, r: 23, c: '#5ec0ff', kids: [5, 5] },
    7: { n: 'Mega Gloop', hp: 14, spd: 36, r: 31, c: '#ff6b9e', kids: [6, 6] },
    8: { n: 'King Wobbleton', hp: 240, spd: 21, r: 54, c: '#7d6bff', kids: [7, 7, 6, 6], boss: true }
  };
  G.kidsOf = t => G.TIERS[t].kids || (t > 1 ? [t - 1] : []);
  const rbeC = {};
  G.rbe = t => { if (rbeC[t]) return rbeC[t]; let r = G.TIERS[t].hp; G.kidsOf(t).forEach(k => r += G.rbe(k)); return (rbeC[t] = r); };
  G.BREAK = { fire: 1, ice: 1, zap: 1, chomp: 1, acid: 1, blast: 1, magic: 1 };

  // ---------------- friends (towers) ----------------
  const F = G.FRIENDS = {};
  F.hero = {
    id: 'hero', name: 'Hero Slime', cost: 0, hero: true, r: 22,
    say: 'Your Hero Slime! It is free, it grows stronger every wave, and it can gulp slimes whole!',
    forms: ['Hero Slime', 'Big Hero Slime', 'Slime Royalty']
  };
  F.capy = {
    id: 'capy', name: 'Capy', cost: 150, r: 22,
    say: 'Capy throws yuzu oranges that splash, and makes slimes sleepy and slow.',
    forms: ['Capy', 'Capybath', 'Zen Capy', 'Pull-Up Capy'],
    lv: [
      { form: 0, kind: 'lob', proj: 'yuzu', range: 125, rate: 1.3, dmg: 1, dt: 'pop', splash: 42, pierce: 7, spd: 420 },
      { cost: 120, form: 0, kind: 'lob', proj: 'yuzu', range: 135, rate: 1.25, dmg: 1, dt: 'pop', splash: 44, pierce: 8, spd: 420, slow: 0.25, tag: 'Sleepy aura' },
      { cost: 300, form: 1, evo: 1, kind: 'lob', proj: 'yuzu', range: 145, rate: 1.1, dmg: 2, dt: 'pop', splash: 52, pierce: 10, spd: 440, slow: 0.35, tag: 'Hot tub!' },
      { cost: 380, form: 1, kind: 'lob', proj: 'yuzu', range: 155, rate: 0.85, dmg: 2, dt: 'pop', splash: 58, pierce: 12, spd: 460, slow: 0.4, tag: 'Faster yuzus' },
      [
        { cost: 950, form: 2, evo: 1, kind: 'lob', proj: 'yuzu', range: 170, rate: 0.85, dmg: 2, dt: 'pop', splash: 58, pierce: 12, spd: 460, slow: 0.5, buff: { rate: 0.3, detect: 1 }, tag: 'Friends near Zen Capy get faster + see ghosts' },
        { cost: 1050, form: 3, evo: 1, kind: 'lob', proj: 'yuzu', range: 165, rate: 0.75, dmg: 3, dt: 'blast', splash: 64, pierce: 14, spd: 480, slow: 0.4, car: { every: 3.5, pierce: 25, dmg: 2, spd: 170 }, tag: 'Drives a car down the path! Beep beep!' }
      ]
    ]
  };
  F.cat = {
    id: 'cat', name: 'Whiskers', cost: 170, r: 21,
    say: 'Whiskers the cat throws yarn balls, and can see sneaky Ghost slimes!',
    forms: ['Whiskers', 'Pouncelot', 'Laser Lynx', 'Café Cat'],
    lv: [
      { form: 0, kind: 'shoot', proj: 'yarn', range: 150, rate: 0.62, dmg: 1, dt: 'pop', pierce: 2, spd: 720, detect: 1 },
      { cost: 110, form: 0, kind: 'shoot', proj: 'yarn', range: 155, rate: 0.5, dmg: 1, dt: 'pop', pierce: 3, spd: 740, detect: 1, tag: 'Quick paws' },
      { cost: 280, form: 1, evo: 1, kind: 'shoot', proj: 'yarn', range: 165, rate: 0.45, dmg: 1, dt: 'pop', pierce: 4, spd: 760, count: 2, spread: 0.18, detect: 1, tag: 'Two yarn balls!' },
      { cost: 420, form: 1, kind: 'shoot', proj: 'yarn', range: 175, rate: 0.36, dmg: 2, dt: 'pop', pierce: 4, spd: 780, count: 2, spread: 0.18, detect: 1, tag: 'Super swats' },
      [
        { cost: 1350, form: 2, evo: 1, kind: 'beam', proj: 'laser', range: 210, rate: 0.22, dmg: 2, dt: 'zap', pierce: 14, width: 12, detect: 1, tag: 'Laser eyes zap through everything' },
        { cost: 900, form: 3, evo: 1, kind: 'shoot', proj: 'cupcake', range: 175, rate: 0.36, dmg: 2, dt: 'pop', pierce: 4, spd: 700, count: 2, spread: 0.2, detect: 1, income: 110, tag: 'Bakes extra goo every wave' }
      ]
    ]
  };
  F.snaggle = {
    id: 'snaggle', name: 'Snaggle', cost: 110, r: 21,
    say: 'Snaggle is a funny ugly monster with real teeth! Its chomp cracks rocky slimes, and its giant burp scares slimes!',
    forms: ['Snaggle', 'Snagglepuff', 'Mega Molar', 'Gigglechomp'],
    lv: [
      { form: 0, kind: 'chomp', range: 88, rate: 0.85, dmg: 1, dt: 'chomp', armorX: 2, count: 1 },
      { cost: 90, form: 0, kind: 'chomp', range: 90, rate: 0.8, dmg: 1, dt: 'chomp', armorX: 2, count: 1, grin: { every: 5, stun: 0.6 }, tag: 'BURP! Stuns slimes' },
      { cost: 230, form: 1, evo: 1, kind: 'chomp', range: 98, rate: 0.75, dmg: 2, dt: 'chomp', armorX: 3, count: 1, grin: { every: 4.5, stun: 0.8 }, tag: 'Bigger teeth' },
      { cost: 320, form: 1, kind: 'chomp', range: 100, rate: 0.6, dmg: 2, dt: 'chomp', armorX: 3, count: 1, grin: { every: 3.5, stun: 1.0 }, tag: 'Burps more' },
      [
        { cost: 1100, form: 2, evo: 1, kind: 'chomp', range: 112, rate: 0.6, dmg: 3, dt: 'chomp', armorX: 3, count: 1, grin: { every: 3, stun: 1.3, push: 70 }, tag: 'MEGA BURP pushes slimes back' },
        { cost: 1000, form: 3, evo: 1, kind: 'chomp', range: 105, rate: 0.45, dmg: 4, dt: 'chomp', armorX: 3, count: 3, grin: { every: 3.5, stun: 1.0 }, tag: 'Three mouths chomp three slimes' }
      ]
    ]
  };
  F.drake = {
    id: 'drake', name: 'Drake', cost: 400, r: 23,
    say: 'Drake is a baby dragon! Fire breath melts rocky slimes. Choose its dragon tribe when it grows up!',
    forms: ['Drakelet', 'Glimdrake', 'Frostfang', 'Stormscale'],
    lv: [
      { form: 0, kind: 'breath', proj: 'fire', range: 135, rate: 0.5, dmg: 1, dt: 'fire', cone: 55, maxHits: 8 },
      { cost: 260, form: 0, kind: 'breath', proj: 'fire', range: 150, rate: 0.42, dmg: 1, dt: 'fire', cone: 55, maxHits: 9, tag: 'Longer flames' },
      { cost: 520, form: 1, evo: 1, kind: 'breath', proj: 'fire', range: 155, rate: 0.42, dmg: 2, dt: 'fire', cone: 65, maxHits: 12, detect: 1, burn: { dps: 1, dur: 2 }, tag: 'Sees ghosts + burns' },
      { cost: 620, form: 1, kind: 'breath', proj: 'fire', range: 170, rate: 0.36, dmg: 2, dt: 'fire', cone: 80, maxHits: 13, detect: 1, burn: { dps: 1, dur: 2 }, tag: 'Huge flames' },
      [
        { cost: 1800, form: 2, evo: 1, kind: 'breath', proj: 'ice', range: 180, rate: 0.36, dmg: 3, dt: 'ice', cone: 80, maxHits: 16, detect: 1, freeze: 0.9, tag: 'Ice Tribe: frosty breath freezes slimes' },
        { cost: 2000, form: 3, evo: 1, kind: 'breath', proj: 'zap', range: 220, rate: 0.36, dmg: 4, dt: 'zap', cone: 70, maxHits: 14, detect: 1, chain: { jumps: 4 }, tag: 'Storm Tribe: lightning jumps between slimes' }
      ]
    ]
  };
  F.doodle = {
    id: 'doodle', name: 'Doodle', cost: 200, r: 22,
    say: 'Your very own drawing comes to life and fights!',
    forms: ['Doodle', 'Shiny Doodle', 'Super Doodle'],
    powers: {
      sparkle: [
        { form: 0, kind: 'shoot', proj: 'star', range: 150, rate: 0.5, dmg: 1, dt: 'pop', pierce: 2, spd: 680 },
        { cost: 120, form: 0, kind: 'shoot', proj: 'star', range: 155, rate: 0.42, dmg: 1, dt: 'pop', pierce: 3, spd: 700, tag: 'Faster stars' },
        { cost: 280, form: 1, evo: 1, kind: 'shoot', proj: 'star', range: 165, rate: 0.42, dmg: 1, dt: 'pop', pierce: 3, spd: 720, count: 2, spread: 0.2, tag: 'Two stars!' },
        { cost: 380, form: 1, kind: 'shoot', proj: 'star', range: 170, rate: 0.36, dmg: 2, dt: 'pop', pierce: 4, spd: 740, count: 2, spread: 0.2, tag: 'Strong stars' },
        { cost: 1000, form: 2, evo: 1, kind: 'shoot', proj: 'star', range: 185, rate: 0.28, dmg: 2, dt: 'magic', pierce: 5, spd: 780, count: 3, spread: 0.22, tag: 'Magic stars crack rocks' }
      ],
      bubble: [
        { form: 0, kind: 'lob', proj: 'bubble', range: 140, rate: 1.3, dmg: 1, dt: 'pop', splash: 55, pierce: 10, spd: 380 },
        { cost: 120, form: 0, kind: 'lob', proj: 'bubble', range: 145, rate: 1.2, dmg: 1, dt: 'pop', splash: 62, pierce: 12, spd: 380, tag: 'Bigger bubbles' },
        { cost: 280, form: 1, evo: 1, kind: 'lob', proj: 'bubble', range: 150, rate: 1.1, dmg: 2, dt: 'pop', splash: 64, pierce: 14, spd: 400, tag: 'Double pop!' },
        { cost: 380, form: 1, kind: 'lob', proj: 'bubble', range: 160, rate: 0.9, dmg: 2, dt: 'pop', splash: 68, pierce: 16, spd: 420, tag: 'Faster bubbles' },
        { cost: 1000, form: 2, evo: 1, kind: 'lob', proj: 'bubble', range: 170, rate: 0.75, dmg: 3, dt: 'magic', splash: 78, pierce: 20, spd: 440, tag: 'Magic mega bubbles' }
      ],
      rainbow: [
        { form: 0, kind: 'beam', proj: 'rainbow', range: 170, rate: 1.1, dmg: 2, dt: 'pop', pierce: 5, width: 14 },
        { cost: 120, form: 0, kind: 'beam', proj: 'rainbow', range: 175, rate: 1.0, dmg: 2, dt: 'pop', pierce: 7, width: 14, tag: 'Longer rainbow' },
        { cost: 280, form: 1, evo: 1, kind: 'beam', proj: 'rainbow', range: 185, rate: 0.85, dmg: 2, dt: 'pop', pierce: 9, width: 16, tag: 'Faster rainbow' },
        { cost: 380, form: 1, kind: 'beam', proj: 'rainbow', range: 195, rate: 0.75, dmg: 3, dt: 'pop', pierce: 10, width: 16, tag: 'Strong rainbow' },
        { cost: 1000, form: 2, evo: 1, kind: 'beam', proj: 'rainbow', range: 210, rate: 0.55, dmg: 3, dt: 'magic', pierce: 14, width: 20, tag: 'Magic rainbow cracks rocks' }
      ]
    }
  };
  // ---- more of the Snaggle family: funny-ugly plush monsters with real teeth ----
  F.gobble = {
    id: 'gobble', name: 'Gobbles', cost: 220, r: 22,
    say: 'Gobbles is a lumpy monster with a giant underbite! It slurps up slimes and pulls them backwards down the path!',
    forms: ['Gobbles', 'Gobblegut', 'Hoover Gob', 'Gobstopper'],
    lv: [
      { form: 0, kind: 'breath', proj: 'slurp', range: 108, rate: 1.15, dmg: 1, dt: 'pop', cone: 70, maxHits: 7, pull: 22 },
      { cost: 140, form: 0, kind: 'breath', proj: 'slurp', range: 115, rate: 1.0, dmg: 1, dt: 'pop', cone: 72, maxHits: 8, pull: 26, tag: 'Bigger slurps' },
      { cost: 320, form: 1, evo: 1, kind: 'breath', proj: 'slurp', range: 120, rate: 1.0, dmg: 2, dt: 'pop', cone: 75, maxHits: 9, pull: 30, tag: 'Slurps harder' },
      { cost: 420, form: 1, kind: 'breath', proj: 'slurp', range: 128, rate: 0.85, dmg: 2, dt: 'pop', cone: 80, maxHits: 10, pull: 34, tag: 'Super suction' },
      [
        { cost: 1200, form: 2, evo: 1, kind: 'breath', proj: 'slurp', range: 150, rate: 0.8, dmg: 3, dt: 'pop', cone: 100, maxHits: 18, pull: 60, tag: 'Sucks whole crowds of slimes backwards' },
        { cost: 1100, form: 3, evo: 1, kind: 'breath', proj: 'slurp', range: 128, rate: 0.6, dmg: 5, dt: 'chomp', armorX: 3, cone: 70, maxHits: 10, pull: 30, stun: 0.5, tag: 'Jawbreaker bites crack rocks and stun slimes' }
      ]
    ]
  };
  F.stitch = {
    id: 'stitch', name: 'Stitches', cost: 190, r: 20,
    say: 'Stitches is a patchwork rag doll monster! It throws sharp buttons that pin slimes in place for a moment.',
    forms: ['Stitches', 'Patchwork Pal', 'Button Blaster', 'Needlenose'],
    lv: [
      { form: 0, kind: 'shoot', proj: 'button', range: 160, rate: 0.9, dmg: 1, dt: 'pop', pierce: 3, spd: 700, pin: 0.25 },
      { cost: 110, form: 0, kind: 'shoot', proj: 'button', range: 165, rate: 0.8, dmg: 1, dt: 'pop', pierce: 4, spd: 720, pin: 0.3, tag: 'Sharper buttons' },
      { cost: 300, form: 1, evo: 1, kind: 'shoot', proj: 'button', range: 170, rate: 0.7, dmg: 1, dt: 'pop', pierce: 6, spd: 740, pin: 0.35, count: 2, spread: 0.12, tag: 'Two buttons at once' },
      { cost: 400, form: 1, kind: 'shoot', proj: 'button', range: 175, rate: 0.6, dmg: 2, dt: 'pop', pierce: 6, spd: 760, pin: 0.4, count: 2, spread: 0.12, tag: 'Super stitches' },
      [
        { cost: 1150, form: 2, evo: 1, kind: 'shoot', proj: 'button', range: 175, rate: 0.45, dmg: 2, dt: 'pop', pierce: 8, spd: 780, pin: 0.4, count: 4, spread: 0.16, tag: 'A whole spray of buttons' },
        { cost: 1250, form: 3, evo: 1, kind: 'shoot', proj: 'needle', range: 300, rate: 0.9, dmg: 6, dt: 'magic', pierce: 12, spd: 1300, pin: 0.8, detect: 1, tag: 'Super long needle shots crack rocks and see ghosts' }
      ]
    ]
  };
  F.sock = {
    id: 'sock', name: 'Sockett', cost: 160, r: 20,
    say: 'Sockett is a sock puppet monster with real teeth! It drops stinky socks on the path, and slimes that bounce on them go pop!',
    forms: ['Sockett', 'Sockzilla', 'Laundry Day', 'Stinkysock'],
    lv: [
      { form: 0, kind: 'trap', range: 95, rate: 2.4, dmg: 1, dt: 'pop', pierce: 5, maxTraps: 6, life: 25 },
      { cost: 110, form: 0, kind: 'trap', range: 100, rate: 2.0, dmg: 1, dt: 'pop', pierce: 6, maxTraps: 8, life: 25, tag: 'More socks' },
      { cost: 280, form: 1, evo: 1, kind: 'trap', range: 105, rate: 1.7, dmg: 1, dt: 'pop', pierce: 8, maxTraps: 10, life: 28, tag: 'Bigger socks' },
      { cost: 380, form: 1, kind: 'trap', range: 110, rate: 1.4, dmg: 1, dt: 'pop', pierce: 10, maxTraps: 12, life: 28, tag: 'Stinkier socks' },
      [
        { cost: 1000, form: 2, evo: 1, kind: 'trap', range: 115, rate: 0.65, dmg: 2, dt: 'pop', pierce: 14, maxTraps: 24, life: 30, tag: 'Socks everywhere' },
        { cost: 1100, form: 3, evo: 1, kind: 'trap', range: 110, rate: 1.1, dmg: 3, dt: 'blast', pierce: 18, stun: 0.6, maxTraps: 14, life: 30, tag: 'Stinky socks crack rocks and make slimes dizzy' }
      ]
    ]
  };
  F.honk = {
    id: 'honk', name: 'Honkle', cost: 280, r: 22,
    say: 'Honkle has a giant squeaky nose! Its huge HONK pops every slime around it at once.',
    forms: ['Honkle', 'Big Honk', 'Tuba Honkle', 'Lullaby Honkle'],
    lv: [
      { form: 0, kind: 'pulse', range: 85, rate: 1.6, dmg: 1, dt: 'pop', maxHits: 10 },
      { cost: 150, form: 0, kind: 'pulse', range: 92, rate: 1.45, dmg: 1, dt: 'pop', maxHits: 12, tag: 'Louder honks' },
      { cost: 340, form: 1, evo: 1, kind: 'pulse', range: 100, rate: 1.3, dmg: 2, dt: 'pop', maxHits: 14, stun: 0.2, tag: 'Honks make slimes jump' },
      { cost: 440, form: 1, kind: 'pulse', range: 108, rate: 1.1, dmg: 2, dt: 'pop', maxHits: 16, stun: 0.25, tag: 'Even louder' },
      [
        { cost: 1300, form: 2, evo: 1, kind: 'pulse', range: 120, rate: 0.85, dmg: 5, dt: 'blast', maxHits: 24, push: 30, tag: 'BWAAAMP! Cracks rocks and blows slimes back' },
        { cost: 1050, form: 3, evo: 1, kind: 'pulse', range: 125, rate: 1.2, dmg: 2, dt: 'pop', maxHits: 20, stun: 1.0, slow: 0.3, detect: 1, tag: 'Sings slimes to sleep and sees ghosts' }
      ]
    ]
  };
  G.FRIEND_ORDER = ['hero', 'capy', 'cat', 'snaggle', 'drake', 'doodle', 'gobble', 'stitch', 'sock', 'honk'];
  G.friendFacts = {
    hero: { teeth: '0 (gums only!)', likes: ['bubble', 'cupcake', 'star'], line: 'Gulps first, asks later.' },
    capy: { teeth: '20 (very chill)', likes: ['orange', 'bath', 'leaf'], line: 'Friends with literally everyone.' },
    cat: { teeth: '30 tiny ones', likes: ['yarn', 'fish', 'moon'], line: 'Sees ghosts. Ignores you anyway.' },
    snaggle: { teeth: '14 (6 top, 8 bottom)', likes: ['sock', 'tuba', 'pickle'], line: 'Burps louder than a tuba.' },
    drake: { teeth: '24 + 2 fangs', likes: ['flame', 'rock', 'star'], line: 'Scales change color with its mood!' },
    doodle: { teeth: 'You decide!', likes: ['flower', 'rainbow', 'star'], line: 'Drawn with love by you.' },
    gobble: { teeth: '9 (almost all on the bottom!)', likes: ['cupcake', 'bubble', 'pickle'], line: 'Has never met a slime it did not slurp.' },
    stitch: { teeth: '16 (sewn in by hand)', likes: ['yarn', 'sock', 'star'], line: 'Made from seven old pajamas.' },
    sock: { teeth: '12 sock teeth', likes: ['sock', 'puddle', 'tuba'], line: 'Escaped from a dryer. Still looking for its twin.' },
    honk: { teeth: '2 GIANT ones', likes: ['tuba', 'opera', 'cloud'], line: 'Honks when happy. Honks when sad. Always honks.' }
  };

  // Hero levels (auto-level by XP)
  G.heroStats = function (lv, power) {
    const s = {
      kind: 'hero', proj: 'goo', range: 120 + lv * 5, rate: Math.max(0.32, 0.85 - lv * 0.05), dmg: 1 + Math.floor(lv / 4), dt: 'acid', pierce: 1 + Math.floor(lv / 3), spd: 600,
      gulpT: Math.min(5, 1 + Math.floor(lv / 3)), gulpRate: Math.max(1.4, 3.4 - lv * 0.2), form: lv >= 10 ? 2 : lv >= 5 ? 1 : 0
    };
    switch (power) {
      case 'bubble': s.splash = 38 + lv * 2; s.pierce += 4; break;
      case 'chill': s.slow = 0.2 + lv * 0.02; break;
      case 'sight': s.detect = 1; s.buff = { rate: 0, detect: 1 }; break;
      case 'petal': s.heal = 1 + Math.floor(lv / 4); break;
      case 'fire': s.dt = 'fire'; s.burn = { dps: 1, dur: 2 }; break;
      case 'frost': s.dt = 'ice'; s.freeze = 0.35 + lv * 0.03; break;
      case 'zap': s.dt = 'zap'; s.chain = { jumps: 2 + Math.floor(lv / 3) }; break;
      case 'star': s.dt = 'magic'; s.pierce += 2; s.dmg += 1; break;
      case 'gold': s.goldX = 2; break;
    }
    return s;
  };
  G.HERO_XP = [0, 0, 25, 60, 110, 180, 270, 380, 520, 690, 900];
  G.POWERS = {
    none: { n: 'No power', c: '#9fb2c9', icon: 'goo', say: 'No copied power yet.' },
    bubble: { n: 'Bubble Splash', c: '#7fd6ff', icon: 'goo', say: 'Goo shots splash many slimes!' },
    chill: { n: 'Chill Aura', c: '#c79b6d', icon: 'snow', say: 'Makes slimes sleepy and slow, like a capybara.' },
    sight: { n: 'Ghost Sight', c: '#a98bf5', icon: 'eye', say: 'Sees ghost slimes, and helps friends see them too!' },
    petal: { n: 'Petal Heal', c: '#ff94c6', icon: 'heart', say: 'Grows back daisy hearts after every wave.' },
    fire: { n: 'Fire Goo', c: '#ff7a3d', icon: 'burst', say: 'Hot goo melts rocky slimes and burns!' },
    frost: { n: 'Frost Goo', c: '#9fe8ff', icon: 'snow', say: 'Freezy goo stops slimes in their tracks.' },
    zap: { n: 'Zap Goo', c: '#ffe04a', icon: 'burst', say: 'Lightning jumps from slime to slime!' },
    star: { n: 'Star Goo', c: '#ffd23f', icon: 'star', say: 'Magic star goo, extra strong!' },
    gold: { n: 'Golden Touch', c: '#ffc61a', icon: 'coin', say: 'Slimes caught near your hero give double goo!' }
  };

  // ---------------- rare capturable species ----------------
  G.SPECIES = [
    { id: 'daisy', n: 'Daisy Slime', isl: 0, rar: 1, c: '#fff6d6', c2: '#ffd23f', feat: 'daisy', power: 'petal', likes: ['sun', 'bubble', 'sock'], jiggle: 'Bouncy', line: 'Smells like a sunny picnic.' },
    { id: 'cloudy', n: 'Cloudy Slime', isl: 0, rar: 1, c: '#eaf6ff', c2: '#9fd6ff', feat: 'cloud', power: 'bubble', likes: ['cloud', 'puddle', 'opera'], jiggle: 'Floaty', line: 'Rains when it giggles.' },
    { id: 'capyslime', n: 'Capy Slime', isl: 0, rar: 2, c: '#c99566', c2: '#8a5a34', feat: 'capy', power: 'chill', likes: ['orange', 'bath', 'leaf'], jiggle: 'Super chill', line: 'Has never once been in a hurry.' },
    { id: 'kitty', n: 'Kitty Slime', isl: 0, rar: 2, c: '#9fb8e6', c2: '#ffb3c7', feat: 'cat', power: 'sight', likes: ['yarn', 'fish', 'moon'], jiggle: 'Purry', line: 'Knocks things off tables. On purpose.' },
    { id: 'sakura', n: 'Sakura Slime', isl: 1, rar: 1, c: '#ffd0e4', c2: '#ff7eb6', feat: 'sakura', power: 'petal', likes: ['flower', 'cupcake', 'opera'], jiggle: 'Fluttery', line: 'Leaves a trail of petals everywhere.' },
    { id: 'steamy', n: 'Steamy Slime', isl: 1, rar: 1, c: '#d9f2ff', c2: '#ffffff', feat: 'steam', power: 'chill', likes: ['bath', 'orange', 'pickle'], jiggle: 'Toasty', line: 'Lives in hot springs. Never leaves.' },
    { id: 'bubbly', n: 'Bubbly Slime', isl: 1, rar: 2, c: '#bdf0ff', c2: '#7fd6ff', feat: 'bubble', power: 'bubble', likes: ['bubble', 'fish', 'tuba'], jiggle: 'Fizzy', line: 'Hiccups bubbles. Lots of bubbles.' },
    { id: 'moonbean', n: 'Moonbean Slime', isl: 1, rar: 3, c: '#4b4a8f', c2: '#ffe680', feat: 'moon', power: 'sight', likes: ['moon', 'star', 'sock'], jiggle: 'Sleepy', line: 'Only wakes up to eat snacks.' },
    { id: 'crystal', n: 'Crystal Slime', isl: 2, rar: 2, c: '#b8ecff', c2: '#5fb7ff', feat: 'crystal', power: 'frost', likes: ['rock', 'star', 'snow'], jiggle: 'Clinky', line: 'Sparkles so hard it gets the hiccups.' },
    { id: 'frosty', n: 'Frosty Slime', isl: 2, rar: 1, c: '#e8fbff', c2: '#9fe8ff', feat: 'frost', power: 'frost', likes: ['snow', 'pickle', 'fish'], jiggle: 'Brrr-y', line: 'Gives the coldest hugs.' },
    { id: 'zappy', n: 'Zappy Slime', isl: 2, rar: 2, c: '#fff1a8', c2: '#ffcc00', feat: 'zap', power: 'zap', likes: ['bolt', 'sock', 'cupcake'], jiggle: 'Bzzzt', line: 'Do NOT pet. Trust us.' },
    { id: 'starry', n: 'Starry Slime', isl: 2, rar: 3, c: '#5a4bb8', c2: '#ffd23f', feat: 'star', power: 'star', likes: ['star', 'moon', 'opera'], jiggle: 'Twinkly', line: 'Made of actual night sky. Probably.' },
    { id: 'ember', n: 'Ember Slime', isl: 3, rar: 1, c: '#ffb08a', c2: '#ff6b3d', feat: 'ember', power: 'fire', likes: ['flame', 'pickle', 'rock'], jiggle: 'Sizzly', line: 'Toasts marshmallows by sneezing.' },
    { id: 'dragonling', n: 'Dragonling Slime', isl: 3, rar: 3, c: '#7fb0ff', c2: '#ffe7a8', feat: 'dragon', power: 'fire', likes: ['flame', 'star', 'cupcake'], jiggle: 'Roary', line: 'Thinks it is a real dragon. Do not tell it.' },
    { id: 'thunder', n: 'Thunder Slime', isl: 3, rar: 2, c: '#7e86a8', c2: '#ffe04a', feat: 'thunder', power: 'zap', likes: ['bolt', 'cloud', 'tuba'], jiggle: 'Rumbly', line: 'Grumbles like a storm, hugs like a pillow.' },
    { id: 'rainbow', n: 'Rainbow Slime', isl: 3, rar: 3, c: '#ffffff', c2: '#ff7eb6', feat: 'rainbow', power: 'star', likes: ['rainbow', 'flower', 'cupcake'], jiggle: 'All of them', line: 'Every color. All at once. Always.' },
    { id: 'golden', n: 'Golden Slime', isl: -1, rar: 4, c: '#ffe27a', c2: '#ffb000', feat: 'gold', power: 'gold', likes: ['coin', 'star', 'sock'], jiggle: 'Fancy', line: 'Super rare! Shines brighter than the sun.' }
  ];
  G.SP = {}; G.SPECIES.forEach(s => G.SP[s.id] = s);
  G.LIKES = { sock: 'socks', puddle: 'puddles', cupcake: 'cupcakes', opera: 'opera', pickle: 'pickles', rainbow: 'rainbows', moon: 'the moon', sun: 'sunshine', bubble: 'bubbles', cloud: 'clouds', leaf: 'leaves', fish: 'fish', yarn: 'yarn', flame: 'campfires', snow: 'snow', star: 'stars', bolt: 'lightning', bath: 'hot baths', orange: 'yuzus', tuba: 'tubas', rock: 'rocks', flower: 'flowers', coin: 'shiny coins' };

  // ---------------- cosmetics ----------------
  G.HATS = [
    { id: 'none', n: 'No hat', rar: 0 }, { id: 'yuzu', n: 'Yuzu', rar: 1 }, { id: 'daisy', n: 'Daisy Crown', rar: 1 }, { id: 'bow', n: 'Big Bow', rar: 1 },
    { id: 'party', n: 'Party Hat', rar: 1 }, { id: 'beanie', n: 'Cozy Beanie', rar: 1 }, { id: 'sprout', n: 'Sprout', rar: 1 }, { id: 'catears', n: 'Cat Ears', rar: 1 },
    { id: 'frog', n: 'Frog Hat', rar: 2 }, { id: 'mushroom', n: 'Mushroom Cap', rar: 2 }, { id: 'chef', n: 'Chef Hat', rar: 2 }, { id: 'wizard', n: 'Wizard Hat', rar: 2 },
    { id: 'tophat', n: 'Top Hat', rar: 2 }, { id: 'santa', n: 'Winter Hat', rar: 2 }, { id: 'headphones', n: 'Headphones', rar: 2 }, { id: 'propeller', n: 'Propeller Cap', rar: 2 },
    { id: 'crown', n: 'Crown', rar: 3 }, { id: 'halo', n: 'Halo', rar: 3 }, { id: 'viking', n: 'Viking Helmet', rar: 3 }, { id: 'tiara', n: 'Crystal Tiara', rar: 3 }
  ];
  G.HAT = {}; G.HATS.forEach(h => G.HAT[h.id] = h);
  G.SKINS = [
    { id: 'capy_pink', f: 'capy', n: 'Strawberry Capy', rar: 2 }, { id: 'capy_gold', f: 'capy', n: 'Golden Capy', rar: 3 },
    { id: 'cat_ginger', f: 'cat', n: 'Ginger Whiskers', rar: 1 }, { id: 'cat_lav', f: 'cat', n: 'Lavender Whiskers', rar: 2 }, { id: 'cat_tux', f: 'cat', n: 'Tuxedo Whiskers', rar: 2 },
    { id: 'sn_green', f: 'snaggle', n: 'Swampy Snaggle', rar: 1 }, { id: 'sn_pink', f: 'snaggle', n: 'Bubblegum Snaggle', rar: 2 }, { id: 'sn_gold', f: 'snaggle', n: 'Golden Stitch Snaggle', rar: 4 },
    { id: 'dr_purple', f: 'drake', n: 'Twilight Drake', rar: 2 }, { id: 'dr_teal', f: 'drake', n: 'Lagoon Drake', rar: 2 }, { id: 'dr_gold', f: 'drake', n: 'Sunscale Drake', rar: 3 }, { id: 'dr_night', f: 'drake', n: 'Starry Night Drake', rar: 3 },
    { id: 'hero_pink', f: 'hero', n: 'Pink Hero', rar: 1 }, { id: 'hero_mint', f: 'hero', n: 'Mint Hero', rar: 1 }, { id: 'hero_lav', f: 'hero', n: 'Lavender Hero', rar: 2 }, { id: 'hero_gold', f: 'hero', n: 'Golden Hero', rar: 3 }
  ];
  G.SKIN = {}; G.SKINS.forEach(s => G.SKIN[s.id] = s);

  // ---------------- spells ----------------
  G.SPELLS = {
    star: { n: 'Star Shower', cd: 45, cls: 'sp-star', icon: 'star', say: 'Star Shower! Solve the math to rain stars on every slime!' },
    freeze: { n: 'Freeze Flurry', cd: 50, cls: 'sp-freeze', icon: 'snow', say: 'Freeze Flurry! Solve the math to freeze every slime!' },
    rain: { n: 'Goo Rain', cd: 60, cls: 'sp-rain', icon: 'rain', say: 'Goo Rain! Tap it when it is ready to make it rain goo!' }
  };

  // ---------------- islands, layouts, levels ----------------
  G.ISLANDS = [
    { id: 0, n: 'Daisy Meadows', theme: 'meadow', plant: 'cherry', sp: ['daisy', 'cloudy', 'capyslime', 'kitty'], coins: 450 },
    { id: 1, n: 'Capy Springs', theme: 'springs', plant: 'bonsai', sp: ['sakura', 'steamy', 'bubbly', 'moonbean'], coins: 550 },
    { id: 2, n: 'Crystal Cove', theme: 'crystal', plant: 'orchid', sp: ['crystal', 'frosty', 'zappy', 'starry'], coins: 650 },
    { id: 3, n: 'Dragon Peaks', theme: 'peaks', plant: 'wisteria', sp: ['ember', 'dragonling', 'thunder', 'rainbow'], coins: 800 }
  ];
  G.LAYOUTS = {
    A: { pts: [[-40, 170], [250, 170], [250, 520], [520, 520], [520, 250], [780, 250], [780, 560], [925, 560]], bridges: [] },
    B: { pts: [[520, -40], [520, 135], [135, 135], [135, 355], [900, 355], [900, 590], [285, 590]], bridges: [[4, 0.42, 0.62]] },
    C: { pts: [[-40, 380], [170, 380], [170, 120], [870, 120], [870, 615], [360, 615], [360, 335], [600, 335]], bridges: [] },
    D: { pts: [[-40, 600], [240, 600], [240, 170], [560, 170], [560, 520], [820, 520], [820, 220], [930, 220]], bridges: [[2, 0.22, 0.78], [4, 0.25, 0.75]] },
    E: { pts: [[110, -40], [110, 590], [300, 590], [300, 130], [500, 130], [500, 590], [700, 590], [700, 130], [890, 130], [890, 560]], bridges: [] },
    F: { pts: [[-40, 205], [760, 205], [760, 585], [330, 585], [330, 70], [930, 70], [930, 430]], bridges: [[1, 0.62, 0.8]] },
    G: { pts: [[-40, 360], [300, 360], [300, 160], [620, 160], [620, 560], [920, 560]], bridges: [[3, 0.35, 0.6]] },
    H: { pts: [[1080, 600], [700, 600], [700, 380], [180, 380], [180, 150], [560, 150], [560, 260], [880, 260], [880, 140]], bridges: [[3, 0.4, 0.6]] }
  };
  G.mirror = L => ({ pts: L.pts.map(p => [1040 - p[0], p[1]]), bridges: L.bridges });
  const lv = (id, isl, lay, mir, waves, diff, extra) => Object.assign({ id, isl, lay, mir, waves, diff, traits: [], boss: 0 }, extra || {});
  // Every level brings something new: a friend, spell, power-up tier, plant kit or slime type.
  // Islands each add one new slime trait: Capy Springs = bubble, Crystal Cove = hopper, Dragon Peaks = sprout (regrows).
  const T2 = ['zippy', 'ghost', 'rocky', 'bubble'], T3 = T2.concat(['hop']), T4 = T3.concat(['regrow']);
  G.LEVELS = [
    lv('1-1', 0, 'A', 0, 10, 0.8, { n: 'Sunny Path', reward: { friends: ['snaggle'], blocks: ['brick', 'lantern'] } }),
    lv('1-2', 0, 'B', 0, 12, 1.12, { n: 'Petal Pass', traits: ['zippy', 'ghost'], ghostFrom: 7, reward: { friends: ['doodle'], spells: ['freeze'], kits: ['sunflowers'], blocks: ['pinkwool', 'tulip'] } }),
    lv('1-3', 0, 'C', 0, 14, 1.12, { n: 'Daisy Spiral', traits: ['zippy', 'ghost', 'rocky'], ghostFrom: 5, rockyFrom: 7, reward: { kits: ['cherry'], blocks: ['cherryleaf', 'mushroom'] } }),
    lv('1-4', 0, 'D', 0, 15, 1.2, { n: 'Two Bridges', traits: ['zippy', 'ghost', 'rocky'], ghostFrom: 4, rockyFrom: 5, boss: 1, reward: { friends: ['drake'], endless: true, blocks: ['lavwool'] } }),
    lv('2-1', 1, 'E', 0, 15, 1.4, { n: 'Steamy Switchbacks', traits: T2, ghostFrom: 4, rockyFrom: 5, bubbleFrom: 4, reward: { friends: ['gobble'], spells: ['rain'], blocks: ['bamboo', 'paper'] } }),
    lv('2-2', 1, 'A', 1, 16, 1.52, { n: 'Yuzu Grove', traits: T2, ghostFrom: 3, rockyFrom: 4, bubbleFrom: 2, reward: { branch: ['capy'], kits: ['hydrangea'], blocks: ['snow', 'ice'] } }),
    lv('2-3', 1, 'F', 0, 18, 1.65, { n: 'Hot Spring Cross', traits: T2, ghostFrom: 3, rockyFrom: 3, bubbleFrom: 2, reward: { friends: ['stitch'], branch: ['cat'], blocks: ['lamp', 'sunflower'] } }),
    lv('2-4', 1, 'C', 1, 20, 1.8, { n: 'Bonsai Summit', traits: T2, ghostFrom: 2, rockyFrom: 3, bubbleFrom: 2, boss: 1, reward: { kits: ['bonsai'], blocks: ['crystal'] } }),
    lv('3-1', 2, 'B', 1, 18, 1.97, { n: 'Glitter Steps', traits: T3, ghostFrom: 2, rockyFrom: 2, bubbleFrom: 3, hopFrom: 4, reward: { friends: ['sock'], branch: ['gobble'], kits: ['succulent'], blocks: ['gold', 'glowshroom'] } }),
    lv('3-2', 2, 'G', 0, 18, 2.07, { n: 'Crystal Dash', traits: T3, ghostFrom: 2, rockyFrom: 2, bubbleFrom: 2, hopFrom: 2, reward: { branch: ['snaggle'], blocks: ['obsidian'] } }),
    lv('3-3', 2, 'D', 1, 20, 2.17, { n: 'Geode Bridges', traits: T3, ghostFrom: 1, rockyFrom: 2, bubbleFrom: 2, hopFrom: 2, reward: { friends: ['honk'], branch: ['stitch'], kits: ['orchid'], blocks: ['mintwool'] } }),
    lv('3-4', 2, 'H', 0, 22, 2.3, { n: 'Orchid Lagoon', traits: T3, ghostFrom: 1, rockyFrom: 1, bubbleFrom: 1, hopFrom: 2, boss: 1, reward: { branch: ['drake'], blocks: ['lava'] } }),
    lv('4-1', 3, 'F', 1, 20, 2.48, { n: 'Ember Trail', traits: T4, ghostFrom: 1, rockyFrom: 1, bubbleFrom: 1, hopFrom: 1, regrowFrom: 4, reward: { branch: ['sock'], kits: ['lily'], blocks: ['basalt'] } }),
    lv('4-2', 3, 'G', 1, 22, 2.6, { n: 'Dragon Stairs', traits: T4, ghostFrom: 1, rockyFrom: 1, bubbleFrom: 1, hopFrom: 1, regrowFrom: 2, boss: 1, reward: { branch: ['doodle'], blocks: ['rainbow'] } }),
    lv('4-3', 3, 'H', 1, 24, 2.72, { n: 'Thunder Ridge', traits: T4, ghostFrom: 1, rockyFrom: 1, bubbleFrom: 1, hopFrom: 1, regrowFrom: 2, reward: { branch: ['honk'], blocks: ['star'], hats: ['viking'] } }),
    lv('4-4', 3, 'E', 1, 25, 2.85, { n: 'Wisteria Crown', traits: T4, ghostFrom: 1, rockyFrom: 1, bubbleFrom: 1, hopFrom: 1, regrowFrom: 1, boss: 2, reward: { kits: ['wisteria'], hats: ['halo'] } })
  ];
  G.LV = {}; G.LEVELS.forEach((l, i) => { l.idx = i; G.LV[l.id] = l; });
  G.ENDLESS = lv('endless', 0, 'C', 0, 999, 1.0, { n: 'Sky Stampede', traits: ['zippy', 'ghost', 'rocky', 'bubble', 'hop', 'regrow'], ghostFrom: 6, rockyFrom: 8, bubbleFrom: 12, hopFrom: 16, regrowFrom: 22, endless: true });
  // Lv5 (the A/B choice) for each friend opens on a later island
  G.BRANCH_AT = { capy: '2-2', cat: '2-3', snaggle: '3-2', drake: '3-4', doodle: '4-2', gobble: '3-1', stitch: '3-3', sock: '4-1', honk: '4-3' };
  G.branchOpen = id => { const L = G.BRANCH_AT[id]; if (!L) return true; const r = G.Save.d.levels[L]; return !!(r && r.done); };
  // Hero Rank = levels won; the hero starts each battle a little stronger
  G.heroRank = () => { const lv = G.Save.d.levels; return Object.keys(lv).filter(k => lv[k] && lv[k].done).length; };
  G.heroStartLv = () => Math.min(5, 1 + Math.floor(G.heroRank() / 3));
  G.kitsForIsland = isl => Object.keys(G.Save.d.kitsBuilt || {}).filter(k => G.KITS[k] && G.KITS[k].isl === isl && G.Save.d.kitsBuilt[k]).length;
  G.kitLevel = kind => { const L = G.LEVELS.find(l => l.reward && (l.reward.kits || []).indexOf(kind) >= 0); return L ? L.id : null; };

  // ---------------- wave generator ----------------
  G.makeWave = function (L, w, rng) {
    rng = rng || Math.random;
    let d = L.diff * (L.spicyX || 1); if (L.endless) d = 0.9 + w * 0.035 + Math.max(0, w - 30) * 0.02;
    const W = L.waves; const last = !L.endless && w === W - 1;
    const budget = Math.round((7 + w * 4.2 + w * w * 0.42) * d);
    let tmax = Math.min(5, 1 + Math.floor((w + 1) * d * 0.42));
    if (w * d > 11 && budget > 110) tmax = 6;
    if (w * d > 24 && budget > 330) tmax = 7;
    const groups = [];
    const allow = t => L.traits.indexOf(t) >= 0;
    const ghostOK = allow('ghost') && w >= (L.ghostFrom || 0);
    const rockyOK = allow('rocky') && w >= (L.rockyFrom || 0);
    const zipOK = allow('zippy') && w >= 2;
    const bubOK = allow('bubble') && w >= (L.bubbleFrom || 0), hopOK = allow('hop') && w >= (L.hopFrom || 0), regOK = allow('regrow') && w >= (L.regrowFrom || 0);
    const gapX = L.endless ? Math.max(0.45, 1 - Math.max(0, w - 20) * 0.012) : 1;
    const add = (t, n, gap, at, mods) => {
      if (n <= 0) return; mods = mods || {};
      if (t < 8 && !mods.rocky && !mods.ghost) { const r = rng(); if (regOK && r < .22 && t <= 5) mods.regrow = 1; else if (hopOK && r < .4) mods.hop = 1; else if (bubOK && r < .55) mods.bubble = 1; }
      groups.push({ t, n: Math.min(n, L.endless ? 140 : 70), gap: gap * gapX, at, mods });
    };
    if (L.endless && w === 9) { // wave 10: a Mega Gloop stampede as a warm-up boss
      add(7, 3, 2.2, 2, {});
      const esc = Math.min(5, tmax); add(esc, Math.max(4, Math.round(budget * 0.3 / G.rbe(esc))), 1.2, 0, {});
      return groups;
    }
    if (L.endless && w % 10 === 9) { // then a King every 10 waves in Endless
      add(8, 1 + Math.floor(w / 30), 9, 4, {});
      const esc = Math.min(7, tmax); add(esc, Math.max(3, Math.round(budget * 0.35 / G.rbe(esc))), 1.4, 0, rockyOK && rng() < .5 ? { rocky: 1 } : {});
      return groups;
    }
    const pat = L.endless ? Math.floor(rng() * 4) : (w % 4);
    if (last && L.boss) {
      add(8, L.boss, 9, 4, {});
      const esc = Math.max(5, Math.min(6, tmax));
      add(esc, Math.max(3, Math.round(budget * 0.25 / G.rbe(esc))), 1.6, 0, rockyOK && rng() < .5 ? { rocky: 1 } : {});
      add(Math.max(1, tmax - 1), Math.round(budget * 0.15 / G.rbe(Math.max(1, tmax - 1))), 0.4, 8, ghostOK ? { ghost: 1 } : {});
      return groups;
    }
    const lb = last ? budget * 1.35 : budget;
    if (pat === 1) { // rush
      const t = Math.max(1, tmax - 2); const n = Math.round(lb / G.rbe(t));
      add(t, n, Math.max(0.16, 0.38 - w * 0.008), 0, zipOK ? { zippy: 1 } : {});
    } else if (pat === 2 && tmax >= 3) { // big ones
      const t = tmax; const n = Math.max(1, Math.round(lb * 0.7 / G.rbe(t)));
      const mods = {}; if (rockyOK && rng() < 0.6) mods.rocky = 1; else if (ghostOK && rng() < 0.5) mods.ghost = 1;
      add(t, n, t >= 6 ? 2.0 : 1.0, 0, mods);
      const t2 = Math.max(1, tmax - 2); add(t2, Math.round(lb * 0.3 / G.rbe(t2)), 0.35, 2, {});
    } else { // mixed
      const parts = [[tmax, 0.45], [Math.max(1, tmax - 1), 0.35], [Math.max(1, tmax - 2), 0.2]];
      let at = 0;
      parts.forEach(([t, f], i) => {
        const n = Math.round(lb * f / G.rbe(t)); const mods = {};
        if (i === 0 && ghostOK && rng() < 0.45) mods.ghost = 1;
        if (i === 1 && rockyOK && rng() < 0.45) mods.rocky = 1;
        if (i === 2 && zipOK && rng() < 0.4) mods.zippy = 1;
        const gap = t >= 6 ? 1.8 : Math.max(0.25, 0.75 - w * 0.012);
        add(t, n, gap, at, mods); at += Math.min(6, n * gap * 0.55);
      });
    }
    return groups;
  };

  // ---------------- blocks for Home Island ----------------
  G.BLOCKS = [
    { id: 'grass', n: 'Grass', top: '#6fd36a', side: '#a8754a', pat: 'grass' },
    { id: 'dirt', n: 'Dirt', top: '#b5814f', side: '#a1703f', pat: 'speck' },
    { id: 'stone', n: 'Stone', top: '#b9c1cc', side: '#9aa3b0', pat: 'stone' },
    { id: 'plank', n: 'Planks', top: '#e2b071', side: '#cf9a5b', pat: 'plank' },
    { id: 'log', n: 'Log', top: '#e0b47e', side: '#8a5a34', pat: 'log' },
    { id: 'leaf', n: 'Leaves', top: '#4fbf5a', side: '#3fa94a', pat: 'leaf' },
    { id: 'glass', n: 'Glass', top: '#d8f3ff', side: '#bde6fb', pat: 'glass', alpha: 0.55 },
    { id: 'water', n: 'Water', top: '#5cc2f2', side: '#3fa6e0', pat: 'water', alpha: 0.78, liquid: 1 },
    { id: 'sand', n: 'Sand', top: '#f6e2a1', side: '#e8cf86', pat: 'speck' },
    { id: 'blue', n: 'Blue Wool', top: '#4ea8ff', side: '#3a90e8', pat: 'wool' },
    { id: 'daisy', n: 'Daisies', prop: 'daisy' },
    { id: 'brick', n: 'Bricks', top: '#e48a6a', side: '#c9694c', pat: 'brick' },
    { id: 'lantern', n: 'Lantern', top: '#ffe89a', side: '#ffd23f', pat: 'lantern', glow: 1 },
    { id: 'pinkwool', n: 'Pink Wool', top: '#ff9fcb', side: '#f283b5', pat: 'wool' },
    { id: 'tulip', n: 'Tulips', prop: 'tulip' },
    { id: 'cherryleaf', n: 'Cherry Leaves', top: '#ffbcd9', side: '#f7a3c8', pat: 'leaf' },
    { id: 'mushroom', n: 'Mushroom', prop: 'mushroom' },
    { id: 'lavwool', n: 'Lavender Wool', top: '#bba2ff', side: '#a088f0', pat: 'wool' },
    { id: 'bamboo', n: 'Bamboo', top: '#a8d86a', side: '#86c24a', pat: 'bamboo' },
    { id: 'paper', n: 'Paper Wall', top: '#fff6e6', side: '#f1e3c8', pat: 'paper' },
    { id: 'snow', n: 'Snow', top: '#ffffff', side: '#e6f2fb', pat: 'speck' },
    { id: 'ice', n: 'Ice', top: '#c9f0ff', side: '#a8e0fa', pat: 'glass', alpha: 0.75 },
    { id: 'lamp', n: 'Glow Lamp', top: '#fff4c2', side: '#ffe27a', pat: 'lantern', glow: 1 },
    { id: 'sunflower', n: 'Sunflower', prop: 'sunflower' },
    { id: 'crystal', n: 'Blue Crystal', top: '#8fdcff', side: '#5fb7ff', pat: 'crystal', glow: 1 },
    { id: 'gold', n: 'Gold', top: '#ffe27a', side: '#f2c230', pat: 'shine' },
    { id: 'glowshroom', n: 'Glow Shroom', prop: 'glowshroom' },
    { id: 'obsidian', n: 'Obsidian', top: '#4a3b78', side: '#362a5e', pat: 'stone' },
    { id: 'mintwool', n: 'Mint Wool', top: '#8ff0c0', side: '#6fdca7', pat: 'wool' },
    { id: 'lava', n: 'Lava', top: '#ff8a3d', side: '#e8602a', pat: 'water', glow: 1, liquid: 1 },
    { id: 'basalt', n: 'Basalt', top: '#6f6a78', side: '#58535f', pat: 'stone' },
    { id: 'rainbow', n: 'Rainbow', top: '#ff9fcb', side: '#7fd6ff', pat: 'rainbow' },
    { id: 'star', n: 'Star Block', top: '#2e3a7a', side: '#243066', pat: 'stars', glow: 1 },
    { id: 'cherry', n: 'Cherry Blossom Kit', prop: 'kit_cherry', kit: 1 },
    { id: 'bonsai', n: 'Bonsai Kit', prop: 'kit_bonsai', kit: 1 },
    { id: 'orchid', n: 'Orchid Kit', prop: 'kit_orchid', kit: 1 },
    { id: 'wisteria', n: 'Wisteria Kit', prop: 'kit_wisteria', kit: 1 },
    { id: 'sunflowers', n: 'Sunflower Kit', prop: 'kit_sunflowers', kit: 1 },
    { id: 'hydrangea', n: 'Hydrangea Kit', prop: 'kit_hydrangea', kit: 1 },
    { id: 'succulent', n: 'Succulent Kit', prop: 'kit_succulent', kit: 1 },
    { id: 'lily', n: 'Lily Pond Kit', prop: 'kit_lily', kit: 1 }
  ];
  G.BLOCK = {}; G.BLOCKS.forEach((b, i) => { b.code = i + 1; G.BLOCK[b.id] = b; });
  G.BLOCK_PRICE = { brick: 30, lantern: 40, pinkwool: 25, tulip: 25, cherryleaf: 40, mushroom: 30, lavwool: 25, bamboo: 40, paper: 35, snow: 30, ice: 40, lamp: 50, sunflower: 35, crystal: 60, gold: 80, glowshroom: 50, obsidian: 60, mintwool: 25, lava: 80, basalt: 40, rainbow: 120, star: 100 };

  // ---------------- botanical kits ----------------
  // pots/blooms: colour choices (first = classic look). Kits without pots grow on a grassy mound.
  const POTS = ['#3f7fd0', '#ff9fcb', '#ffffff', '#e8875a'];
  G.KITS = {
    cherry: { n: 'Cherry Blossom Tree', isl: 0, blooms: ['#ffc2dc', '#ffffff', '#d9c2ff', '#ffb3a8'] },
    sunflowers: { n: 'Sunny Sunflowers', isl: 0, pots: ['#e8875a', '#3f7fd0', '#ffffff', '#ff9fcb'], blooms: ['#ffd23f', '#ff9a3d', '#ff6b6b', '#fff4d6'] },
    bonsai: { n: 'Bonsai Tree', isl: 1, pots: POTS, blooms: ['#4fae5a', '#ff8a4d', '#9be37a', '#ffb3d1'] },
    hydrangea: { n: 'Blue Hydrangea', isl: 1, pots: ['#ffffff', '#3f7fd0', '#e8875a', '#ff9fcb'], blooms: ['#5f9ff0', '#ff9fcb', '#b38cff', '#f4f7ff'] },
    succulent: { n: 'Succulent Garden', isl: 2, pots: ['#e8875a', '#ffffff', '#3f7fd0', '#7d8aa8'], blooms: ['#7fc8a0', '#6fb7c9', '#b39ad8', '#a8d86a'] },
    orchid: { n: 'Blue Orchid', isl: 2, pots: ['#ffffff', '#3f7fd0', '#ff9fcb', '#2b2f6b'], blooms: ['#6f8cff', '#ff7eb6', '#f4f0ff', '#b38cff'] },
    lily: { n: 'Lily Pond', isl: 3, pots: ['#9aa3b0', '#e8875a', '#3f7fd0', '#ffffff'], blooms: ['#7fb8ff', '#ff9fcb', '#ffffff', '#ffe066'] },
    wisteria: { n: 'Wisteria Tree', isl: 3, blooms: ['#a98bf5', '#7fb8ff', '#ffffff', '#ff9fcb'] }
  };

})(window.G);
