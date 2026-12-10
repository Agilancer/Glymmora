'use strict';
(function (G) {
  const KEY = 'glymmora.save.v1';
  const Save = G.Save = { d: null, dirty: false, t: null };
  Save.defaults = function () {
    return {
      v: 1, name: 'Lily', heroName: 'Bloop', gems: 40, capsules: 1,
      levels: {},
      unlocked: { friends: ['capy', 'cat'], spells: ['star'], blocks: ['grass', 'dirt', 'stone', 'plank', 'log', 'leaf', 'glass', 'water', 'sand', 'daisy', 'blue'], kits: [], endless: false },
      dex: {}, forms: {},
      hats: { own: ['none', 'yuzu', 'daisy'], eq: { capy: 'none', cat: 'none', snaggle: 'none', drake: 'none', hero: 'none', doodle: 'none' } },
      skins: { own: [], eq: {} },
      heroPower: 'none', heroPowerSp: null, seen: {},
      doodles: [], doodleSel: null,
      island: null, kitsBuilt: {},
      settings: { music: true, sfx: true, voice: true, math: 4 },
      stats: { pops: 0, caught: 0, correct: 0, wrong: 0, waves: 0, endlessBest: 0, levelsWon: 0 },
      tut: { battle: 0, map: false, build: false, doodle: false, capture: false, hero: false, power: false },
      daily: '', mathLv: 4, seenIntro: false, lastLevel: '1-1'
    };
  };
  function merge(def, got) {
    if (got == null || typeof got !== 'object' || Array.isArray(def)) return got == null ? def : got;
    const out = Object.assign({}, def);
    for (const k in got) { out[k] = (k in def && def[k] && typeof def[k] === 'object' && !Array.isArray(def[k])) ? merge(def[k], got[k]) : got[k]; }
    return out;
  }
  Save.load = function () {
    const got = G.U.store.get(KEY, null);
    this.d = merge(this.defaults(), got);
    return this.d;
  };
  Save.save = function () { this.dirty = true; if (this.t) return; this.t = setTimeout(() => { this.t = null; this.flush(); }, 400); };
  Save.flush = function () { if (!this.d) return; G.U.store.set(KEY, this.d); this.dirty = false; };
  Save.reset = function () { G.U.store.del(KEY); this.d = this.defaults(); this.flush(); };
  window.addEventListener('pagehide', () => Save.flush());
  window.addEventListener('beforeunload', () => Save.flush());
})(window.G);
