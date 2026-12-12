'use strict';
(function (G) {
  const AU = G.AU = { ctx: null, master: null, sfxG: null, musG: null, nb: null, lastT: {}, cnt: {} };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  AU.init = function () {
    if (this.ctx) { this.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = this.ctx = new AC();
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(c.destination);
      this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(comp);
      this.sfxG = c.createGain(); this.sfxG.connect(this.master);
      this.musG = c.createGain(); this.musG.connect(this.master);
      const len = c.sampleRate * 1; const b = c.createBuffer(1, len, c.sampleRate); const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.nb = b;
      this.applyVol();
      if (AU.mus.want) { const w = AU.mus.want; AU.mus.want = null; AU.playMusic(w); }
    } catch (e) { this.ctx = null; }
  };
  AU.resume = function () { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => { }); };
  AU.applyVol = function () {
    if (!this.ctx) return; const s = G.Save.d.settings;
    this.sfxG.gain.value = s.sfx ? 0.8 : 0; this.musG.gain.value = s.music ? 0.55 : 0;
  };
  // rate limiting per sound name
  AU.ok = function (name, minGap, maxPer) {
    if (!this.ctx || !G.Save.d.settings.sfx) return false;
    const t = this.ctx.currentTime; const l = this.lastT[name] || 0;
    if (t - l < minGap) { this.cnt[name] = (this.cnt[name] || 0) + 1; if (this.cnt[name] > (maxPer || 1)) return false; }
    else this.cnt[name] = 0;
    this.lastT[name] = t; return true;
  };
  AU.tone = function (o) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + (o.delay || 0);
    const os = c.createOscillator(); const g = c.createGain();
    os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, t);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.slide || o.d));
    if (o.det) os.detune.value = o.det;
    const v = o.v == null ? 0.2 : o.v, a = o.a || 0.005, d = o.d || 0.15;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let node = os;
    if (o.vib) { const l = c.createOscillator(); const lg = c.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibAmt || 8; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + d + .05); }
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; os.connect(f); node = f; }
    node.connect(g); g.connect(o.dest || this.sfxG);
    os.start(t); os.stop(t + d + 0.05);
  };
  AU.noise = function (o) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + (o.delay || 0);
    const s = c.createBufferSource(); s.buffer = this.nb; s.playbackRate.value = o.rate || 1;
    const f = c.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); f.Q.value = o.q || 1;
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.d);
    const g = c.createGain(); const v = o.v == null ? 0.2 : o.v, d = o.d || 0.1;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.a || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(o.dest || this.sfxG);
    s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
  };
  const notes = (arr, o) => arr.forEach((m, i) => AU.tone(Object.assign({ f: mtof(m), delay: i * (o.gap || 0.08) }, o)));

  const S = AU.sfx = {};
  S.pop = (tier) => { if (!AU.ok('pop', 0.035, 2)) return; const f = 420 + (tier || 1) * 55 + Math.random() * 140; AU.tone({ f, f2: f * 2.1, d: 0.09, type: 'sine', v: 0.16, slide: 0.05 }); AU.noise({ f: 2400, d: 0.03, v: 0.05, q: 2 }); };
  S.bigpop = () => { if (!AU.ok('bigpop', 0.08)) return; AU.tone({ f: 180, f2: 520, d: 0.22, type: 'sine', v: 0.3 }); AU.noise({ f: 900, f2: 300, d: 0.25, v: 0.15 }); notes([84, 88, 91], { type: 'triangle', v: 0.06, d: 0.12, gap: 0.04, delay: 0.05 }); };
  S.gulp = () => { if (!AU.ok('gulp', 0.08)) return; AU.tone({ f: 520, f2: 110, d: 0.2, type: 'sine', v: 0.25 }); AU.tone({ f: 300, f2: 700, d: 0.1, type: 'sine', v: 0.12, delay: 0.16 }); };
  S.place = () => { if (!AU.ok('place', 0.05)) return; AU.tone({ f: 260, f2: 620, d: 0.16, type: 'sine', v: 0.25, vib: 30, vibAmt: 25 }); AU.tone({ f: 520, f2: 980, d: 0.12, type: 'triangle', v: 0.08, delay: 0.08 }); };
  S.upgrade = () => { notes([72, 76, 79, 84], { type: 'triangle', v: 0.16, d: 0.18, gap: 0.06 }); };
  S.evolve = () => { notes([60, 64, 67, 72, 76, 79, 84, 88], { type: 'triangle', v: 0.15, d: 0.3, gap: 0.07 }); for (let i = 0; i < 8; i++) AU.tone({ f: 1800 + Math.random() * 2400, d: 0.12, v: 0.04, delay: 0.3 + i * 0.05 }); };
  S.coin = () => { if (!AU.ok('coin', 0.05, 2)) return; AU.tone({ f: 1320, d: 0.06, type: 'square', v: 0.04 }); AU.tone({ f: 1760, d: 0.14, type: 'square', v: 0.04, delay: 0.06 }); };
  S.tink = () => { if (!AU.ok('tink', 0.06)) return; AU.tone({ f: 2600 + Math.random() * 400, d: 0.08, type: 'triangle', v: 0.08 }); };
  S.crack = () => { if (!AU.ok('crack', 0.06)) return; AU.noise({ f: 1800, d: 0.07, v: 0.18, q: 3 }); AU.tone({ f: 300, d: 0.05, type: 'square', v: 0.05 }); };
  S.leak = () => { if (!AU.ok('leak', 0.15)) return; AU.tone({ f: 240, f2: 70, d: 0.35, type: 'sine', v: 0.35 }); AU.tone({ f: 480, f2: 140, d: 0.3, type: 'triangle', v: 0.08 }); };
  S.chomp = () => { if (!AU.ok('chomp', 0.07)) return; AU.noise({ f: 700, d: 0.06, v: 0.2, q: 1.5 }); AU.tone({ f: 160, f2: 70, d: 0.09, type: 'sine', v: 0.3 }); };
  S.burp = () => { if (!AU.ok('burp', 0.3)) return; AU.tone({ f: 110, f2: 70, d: 0.45, type: 'sawtooth', v: 0.12, vib: 22, vibAmt: 16, lp: 700 }); AU.tone({ f: 95, f2: 62, d: 0.45, type: 'square', v: 0.05, vib: 18, vibAmt: 10, lp: 500 }); };
  S.fire = () => { if (!AU.ok('fire', 0.12)) return; AU.noise({ f: 500, f2: 1500, d: 0.28, v: 0.14, q: 0.7 }); };
  S.zap = () => { if (!AU.ok('zap', 0.08)) return; AU.tone({ f: 900, f2: 180, d: 0.14, type: 'square', v: 0.06 }); AU.noise({ f: 4000, d: 0.08, v: 0.06, q: 2 }); };
  S.laser = () => { if (!AU.ok('laser', 0.08)) return; AU.tone({ f: 1600, f2: 400, d: 0.12, type: 'sawtooth', v: 0.04, lp: 3000 }); };
  S.freeze = () => { for (let i = 0; i < 6; i++) AU.tone({ f: 2400 - i * 250, d: 0.25, v: 0.05, delay: i * 0.04, type: 'sine' }); AU.noise({ f: 6000, f2: 2000, d: 0.5, v: 0.06, q: 1 }); };
  S.star = () => { for (let i = 0; i < 10; i++) AU.tone({ f: mtof(84 + [0, 4, 7, 12, 16][i % 5]), d: 0.2, v: 0.06, delay: i * 0.05, type: 'triangle' }); };
  S.rain = () => { for (let i = 0; i < 12; i++) AU.tone({ f: 1400 + Math.random() * 1200, d: 0.07, v: 0.05, delay: i * 0.06, type: 'square' }); };
  S.correct = () => notes([72, 76, 79, 84], { type: 'triangle', v: 0.2, d: 0.22, gap: 0.07 });
  S.wrong = () => { AU.tone({ f: mtof(64), d: 0.2, type: 'triangle', v: 0.16 }); AU.tone({ f: mtof(60), d: 0.35, type: 'triangle', v: 0.16, delay: 0.18 }); };
  S.capture = () => { notes([67, 72, 76, 79, 84, 88, 91], { type: 'triangle', v: 0.16, d: 0.3, gap: 0.065 }); notes([79, 84, 88], { type: 'sine', v: 0.1, d: 0.6, gap: 0, delay: 0.5 }); for (let i = 0; i < 10; i++) AU.tone({ f: 2000 + Math.random() * 3000, d: 0.1, v: 0.03, delay: 0.4 + i * 0.04 }); };
  S.escape = () => { AU.tone({ f: 700, f2: 1400, d: 0.2, type: 'sine', v: 0.12, vib: 25, vibAmt: 40 }); AU.tone({ f: 900, f2: 1900, d: 0.2, type: 'sine', v: 0.1, delay: 0.15, vib: 25, vibAmt: 40 }); };
  S.win = () => { notes([60, 64, 67, 72, 67, 72, 76, 79, 84], { type: 'triangle', v: 0.18, d: 0.3, gap: 0.11 }); notes([48, 55, 60], { type: 'sine', v: 0.2, d: 1.2, gap: 0.33 }); };
  S.lose = () => notes([67, 66, 65, 64, 60], { type: 'triangle', v: 0.16, d: 0.45, gap: 0.28 });
  S.click = () => { if (!AU.ok('click', 0.03)) return; AU.tone({ f: 880, f2: 1100, d: 0.05, type: 'sine', v: 0.12 }); };
  S.back = () => { AU.tone({ f: 700, f2: 500, d: 0.06, type: 'sine', v: 0.1 }); };
  S.swoosh = () => AU.noise({ f: 400, f2: 3000, d: 0.25, v: 0.08, q: 0.8 });
  S.tok = () => { if (!AU.ok('tok', 0.04)) return; AU.tone({ f: 330 + Math.random() * 60, f2: 180, d: 0.08, type: 'sine', v: 0.3 }); AU.noise({ f: 1500, d: 0.04, v: 0.08, q: 2 }); };
  S.crunch = () => { if (!AU.ok('crunch', 0.04)) return; AU.noise({ f: 900, f2: 300, d: 0.14, v: 0.22, q: 0.9 }); AU.tone({ f: 140, f2: 70, d: 0.1, type: 'sine', v: 0.2 }); };
  S.boss = () => { AU.tone({ f: 90, f2: 55, d: 1.0, type: 'sawtooth', v: 0.12, vib: 7, vibAmt: 6, lp: 600 }); AU.noise({ f: 200, d: 0.9, v: 0.12, q: 0.6 }); };
  S.honk = () => { if (!AU.ok('honk', 0.5)) return; AU.tone({ f: 466, d: 0.1, type: 'square', v: 0.05, lp: 1800 }); AU.tone({ f: 466, d: 0.14, type: 'square', v: 0.05, lp: 1800, delay: 0.14 }); };
  S.slurp = () => { if (!AU.ok('slurp', 0.25)) return; AU.noise({ f: 2400, f2: 500, d: 0.3, v: 0.1, q: 1.2 }); AU.tone({ f: 700, f2: 260, d: 0.22, type: 'sine', v: 0.08 }); };
  S.squeak = () => { if (!AU.ok('squeak', 0.3)) return; AU.tone({ f: 980, f2: 1500, d: 0.09, type: 'square', v: 0.035, lp: 2600 }); AU.tone({ f: 1500, f2: 900, d: 0.12, type: 'square', v: 0.03, delay: 0.09, lp: 2600 }); };
  S.tuba = () => { if (!AU.ok('tuba', 0.4)) return; AU.tone({ f: 87, d: 0.45, type: 'sawtooth', v: 0.1, lp: 700, vib: 5, vibAmt: 3 }); AU.tone({ f: 174, d: 0.4, type: 'square', v: 0.03, lp: 900 }); };
  S.lull = () => { if (!AU.ok('lull', 0.5)) return; notes([79, 76, 72], { type: 'sine', v: 0.06, d: 0.35, gap: 0.12 }); };
  S.meow = () => { if (!AU.ok('meow', 0.4)) return; AU.tone({ f: 650, f2: 1050, d: 0.12, type: 'triangle', v: 0.08, slide: 0.1 }); AU.tone({ f: 1050, f2: 600, d: 0.22, type: 'triangle', v: 0.07, delay: 0.1 }); };
  S.crackEgg = (n) => { AU.noise({ f: 2200 + n * 300, d: 0.06, v: 0.25, q: 4 }); AU.tone({ f: 500 + n * 120, d: 0.08, type: 'triangle', v: 0.12 }); };
  S.hatch = () => { S.capture(); AU.noise({ f: 3000, f2: 800, d: 0.4, v: 0.12 }); };
  S.gem = () => notes([88, 91, 96], { type: 'sine', v: 0.12, d: 0.2, gap: 0.05 });
  S.roar = () => { if (!AU.ok('roar', 0.6)) return; AU.tone({ f: 220, f2: 140, d: 0.35, type: 'sawtooth', v: 0.08, vib: 30, vibAmt: 20, lp: 1200 }); };
  S.ding = () => AU.tone({ f: 1568, d: 0.35, type: 'sine', v: 0.12 });
  S.rare = (shiny) => {
    notes([79, 84, 88, 91], { type: 'triangle', v: 0.13, d: 0.25, gap: 0.09 }); AU.tone({ f: mtof(96), d: 0.7, type: 'sine', v: 0.07, delay: 0.36 });
    if (shiny) for (let i = 0; i < 12; i++) AU.tone({ f: mtof(84 + [0, 4, 7, 11, 12, 16][i % 6] + (i > 5 ? 12 : 0)), d: 0.15, v: 0.05, delay: 0.5 + i * 0.045, type: 'sine' });
  };
  S.wave = () => { notes([67, 72, 79], { type: 'square', v: 0.05, d: 0.18, gap: 0.09, lp: 2000 }); };

  // ---------------- music ----------------
  const CH = { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], s4: [0, 5, 7] };
  const TR = {
    title: {
      bpm: 76, inst: 'bell', drums: 0,
      ch: [[53, 'M7'], [52, 'm7'], [50, 'm7'], [48, 'M7']],
      mel: [
        [77, 0, 0, 76, 72, 0, 0, 0], [76, 0, 0, 74, 71, 0, 0, 0], [74, 0, 72, 0, 69, 0, 72, 0], [72, 0, 0, 0, 67, 0, 0, 0],
        [81, 0, 79, 0, 77, 0, 76, 0], [79, 0, 0, 76, 74, 0, 0, 0], [77, 0, 76, 74, 72, 0, 74, 0], [76, 0, 0, 0, 0, 0, 0, 0]]
    },
    battle: {
      bpm: 116, inst: 'lead', inst2: 'bell', drums: 1,
      ch: [[60, 'M'], [57, 'm'], [53, 'M'], [55, 'M']],
      mel: [
        [72, 0, 76, 79, 76, 0, 74, 72], [69, 0, 72, 76, 74, 72, 69, 0], [65, 69, 72, 77, 76, 0, 72, 0], [74, 0, 71, 67, 69, 71, 74, 0],
        [79, 0, 79, 81, 79, 76, 74, 76], [72, 0, 76, 0, 81, 79, 76, 0], [77, 76, 74, 72, 69, 72, 74, 77], [79, 0, 74, 0, 71, 0, 67, 0]]
    },
    boss: {
      bpm: 132, inst: 'lead', drums: 2,
      ch: [[57, 'm'], [53, 'M'], [55, 'M'], [52, 'm']],
      mel: [
        [69, 72, 76, 72, 81, 76, 72, 76], [77, 72, 69, 72, 77, 81, 77, 72], [79, 74, 71, 74, 79, 83, 79, 74], [76, 71, 68, 71, 76, 0, 76, 0],
        [81, 0, 81, 79, 77, 76, 74, 72], [77, 0, 77, 76, 74, 72, 69, 72], [79, 0, 79, 77, 76, 74, 71, 74], [76, 0, 80, 0, 83, 0, 88, 0]]
    },
    battle1: {
      bpm: 108, inst: 'pluck', inst2: 'lead', drums: 1,
      ch: [[62, 'M'], [59, 'm'], [55, 'M'], [57, 'M']],
      mel: [
        [74, 0, 78, 81, 0, 78, 76, 74], [71, 0, 74, 78, 0, 74, 71, 0], [67, 71, 74, 79, 78, 0, 74, 0], [76, 0, 73, 69, 73, 76, 81, 0],
        [81, 0, 83, 81, 78, 0, 76, 78], [78, 0, 74, 0, 83, 81, 78, 0], [79, 78, 76, 74, 71, 74, 76, 79], [81, 0, 76, 0, 73, 0, 69, 0]]
    },
    battle2: {
      bpm: 124, inst: 'lead', inst2: 'bell', drums: 1,
      ch: [[52, 'm'], [48, 'M'], [55, 'M'], [50, 'M']],
      mel: [
        [76, 0, 79, 83, 0, 79, 76, 79], [72, 0, 76, 79, 84, 0, 79, 76], [79, 0, 83, 86, 83, 0, 79, 0], [74, 78, 81, 0, 78, 74, 78, 0],
        [83, 0, 83, 84, 83, 81, 79, 81], [79, 0, 76, 0, 84, 83, 79, 0], [83, 81, 79, 78, 79, 81, 83, 86], [86, 0, 81, 0, 78, 0, 74, 0]]
    },
    battle3: {
      bpm: 120, inst: 'lead', inst2: 'pluck', drums: 1,
      ch: [[53, 'M'], [50, 'm'], [46, 'M'], [48, 'M']],
      mel: [
        [77, 0, 81, 84, 0, 81, 77, 0], [74, 0, 77, 81, 0, 77, 74, 72], [70, 74, 77, 82, 81, 0, 77, 0], [79, 0, 76, 72, 74, 76, 79, 0],
        [84, 0, 84, 86, 84, 81, 79, 81], [77, 0, 81, 0, 86, 84, 81, 0], [82, 81, 79, 77, 74, 77, 79, 82], [84, 0, 79, 0, 76, 0, 72, 0]]
    },
    cozy: {
      bpm: 92, inst: 'pluck', drums: 0,
      ch: [[55, 'M'], [52, 'm'], [48, 'M'], [50, 'M']],
      mel: [
        [67, 71, 74, 0, 79, 0, 74, 0], [64, 67, 71, 0, 76, 0, 71, 0], [60, 64, 67, 0, 72, 0, 76, 74], [62, 66, 69, 0, 74, 0, 72, 71],
        [74, 0, 71, 0, 67, 71, 74, 79], [76, 0, 71, 0, 67, 64, 67, 71], [72, 0, 76, 0, 79, 76, 72, 67], [69, 0, 66, 0, 62, 0, 0, 0]]
    }
  };
  const M = AU.mus = { name: null, step: 0, next: 0, timer: null };
  AU.playMusic = function (name) {
    if (!this.ctx) { M.want = name; return; }
    if (M.name === name) return;
    M.name = name; M.step = 0; M.next = this.ctx.currentTime + 0.1;
    if (!M.timer) M.timer = setInterval(() => AU.sched(), 40);
  };
  AU.stopMusic = function () { M.name = null; };
  AU.sched = function () {
    const c = this.ctx; if (!c || !M.name) return;
    const tr = TR[M.name]; const st = 60 / tr.bpm / 2;
    if (M.next < c.currentTime - 0.5) M.next = c.currentTime + 0.05;
    while (M.next < c.currentTime + 0.15) { this.playStep(tr, M.step, M.next, st); M.next += st; M.step++; }
  };
  AU.playStep = function (tr, step, t, st) {
    const nb = tr.mel.length; const bar = Math.floor(step / 8) % nb; const i = step % 8;
    const partB = tr.inst2 && Math.floor(step / 8 / nb) % 2 === 1; // every other pass: new lead sound + arpeggio
    const inst = partB ? tr.inst2 : tr.inst;
    const chord = tr.ch[bar % tr.ch.length]; const root = chord[0]; const iv = CH[chord[1]];
    const dest = this.musG; const delay = Math.max(0, t - this.ctx.currentTime);
    const m = tr.mel[bar][i];
    if (partB && i % 2 === 0) this.tone({ f: mtof(root + 12 + iv[(i / 2) % iv.length]), d: st * 1.4, type: 'sine', v: 0.03, delay, dest });
    if (m) {
      if (inst === 'bell') { this.tone({ f: mtof(m), d: 1.1, type: 'sine', v: 0.09, delay, dest }); this.tone({ f: mtof(m + 12), d: 0.5, type: 'sine', v: 0.025, delay, dest }); }
      else if (inst === 'pluck') { this.tone({ f: mtof(m), d: 0.45, type: 'triangle', v: 0.08, delay, dest }); this.tone({ f: mtof(m) * 2, d: 0.15, type: 'sine', v: 0.02, delay, dest }); }
      else { this.tone({ f: mtof(m), d: st * 1.7, type: 'triangle', v: 0.075, delay, dest, vib: 5.5, vibAmt: 4 }); this.tone({ f: mtof(m), d: st * 1.2, type: 'square', v: 0.012, delay, dest, lp: 1800 }); }
    }
    // pad at bar start
    if (i === 0) iv.forEach(k => this.tone({ f: mtof(root + k), d: st * 8.2, a: 0.25, type: 'triangle', v: 0.022, delay, dest, lp: 1200 }));
    // bass
    if (tr.drums) {
      if (i === 0 || i === 3 || i === 4 || (tr.drums === 2 && i % 2 === 0)) this.tone({ f: mtof(root - 12 + (i === 3 ? 7 : 0)), d: st * 1.6, type: 'triangle', v: 0.13, delay, dest });
      if (i % 4 === 0) this.tone({ f: 130, f2: 45, d: 0.14, type: 'sine', v: 0.22, delay, dest });
      if (i % 4 === 2) this.noise({ f: 1800, d: 0.08, v: 0.05, q: 0.8, delay, dest });
      if (i % 2 === 1 || tr.drums === 2) this.noise({ f: 9000, d: 0.03, v: 0.025, q: 1, ft: 'highpass', delay, dest });
    } else if (i === 0 || i === 4) this.tone({ f: mtof(root - 12), d: st * 3.5, type: 'sine', v: 0.1, delay, dest });
  };
})(window.G);
