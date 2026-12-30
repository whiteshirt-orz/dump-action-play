// 効果音と BGM。音声ファイルは使わず、すべて Web Audio で合成する。
import { SONGS, compile } from './songs.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const DRUMS = {
  soft: { k: '1000000010000000', s: '0000100000001000', h: '1000100010001000' },
  rock: { k: '1000001010000010', s: '0000100000001000', h: '1010101010101010' },
  break: { k: '1001000010100000', s: '0000100000001001', h: '1011101010111010' },
  fast: { k: '1000100010001000', s: '0000100000001010', h: '1010101010101011' },
};

export class GameAudio {
  constructor(muted = false) {
    this.muted = muted;
    this.compiled = {};
    this.want = null;
    this.played = 0;
  }

  /** 最初の操作で呼ぶ(ブラウザは操作の前に音を出せない) */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      const comp = ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(ctx.destination);
      this.music = ctx.createGain();
      this.music.gain.value = 0.42;
      this.music.connect(this.master);
      this.sfx = ctx.createGain();
      this.sfx.gain.value = 0.62;
      this.sfx.connect(this.master);
      const n = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noise = n;
      this.timer = setInterval(() => this.schedule(), 40);
      if (this.want) this.start(this.want);
    }
    if (this.ctx.state !== 'running' && !this.suspended) this.ctx.resume().catch(() => {});
  }

  suspend(on) {
    this.suspended = on;
    if (!this.ctx) return;
    (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {});
  }

  setMuted(m) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.02);
  }

  // ── BGM ──
  play(id) {
    if (this.want === id) return;
    this.want = id;
    if (this.ctx) this.start(id);
  }

  start(id) {
    this.bus?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
    const old = this.bus;
    if (old) setTimeout(() => old.disconnect(), 600);
    this.song = null;
    if (!id) return;
    this.song = this.compiled[id] ??= compile(SONGS[id]);
    this.bus = this.ctx.createGain();
    this.bus.connect(this.music);
    this.step = 0;
    this.next = this.ctx.currentTime + 0.08;
  }

  schedule() {
    if (!this.song || this.ctx.state !== 'running') return;
    const len = 60 / this.song.bpm / 4;
    if (this.next < this.ctx.currentTime - 0.3) this.next = this.ctx.currentTime + 0.05;
    while (this.next < this.ctx.currentTime + 0.16) {
      this.playStep(this.song, this.step, this.next, len);
      this.step = (this.step + 1) % this.song.steps;
      this.next += len;
    }
  }

  playStep(s, step, t, len) {
    const i = step % 16;
    const ch = s.chords[Math.floor(step / 16)];
    const n = s.leadAt.get(step);
    if (n) {
      this.voice('square', hz(n.note), t, n.len * len * 0.95, 0.15, this.bus, { vib: n.len > 4 });
      this.voice('sawtooth', hz(n.note) * 1.004, t, n.len * len * 0.95, 0.07, this.bus);
      this.voice('square', hz(n.note), t + len * 3, n.len * len * 0.8, 0.035, this.bus);
    }
    if (s.arp) {
      const seq = [0, 1, 2, 1];
      this.voice('square', hz(ch[seq[step % 4]] + 24 + (i >= 8 ? 12 : 0)), t, len * 0.7, 0.035, this.bus);
    } else if (i % 8 === 3 || i % 8 === 6) for (const m of ch) this.voice('sawtooth', hz(m + 24), t, len * 1.1, 0.035, this.bus);
    const root = ch[0] - (ch[0] > 43 ? 12 : 0);
    if (s.bass === 'drive' && i % 2 === 0) this.voice('triangle', hz(root + (i % 8 === 6 ? 12 : 0)), t, len * 1.7, 0.34, this.bus);
    if (s.bass === 'pump' && [0, 3, 6, 8, 11, 14].includes(i)) this.voice('triangle', hz(root + (i === 6 || i === 14 ? 12 : 0)), t, len * 1.8, 0.36, this.bus);
    if (s.bass === 'long' && i % 8 === 0) this.voice('triangle', hz(root), t, len * 7, 0.3, this.bus);
    const d = DRUMS[s.drums];
    if (d.k[i] === '1') this.voice('sine', 130, t, 0.12, 0.5, this.bus, { to: 42 });
    if (d.s[i] === '1') this.hiss(t, 0.13, 0.2, 1800, 'highpass', this.bus);
    if (d.h[i] === '1') this.hiss(t, 0.035, 0.07, 7500, 'highpass', this.bus);
  }

  voice(type, f, t, dur, vol, out, { to, vib } = {}) {
    const { ctx } = this;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    if (vib) {
      const l = ctx.createOscillator();
      const lg = ctx.createGain();
      l.frequency.value = 5.6;
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(f * 0.008, t + dur * 0.6);
      l.connect(lg).connect(o.frequency);
      l.start(t);
      l.stop(t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(vol * 0.55, t + dur * 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  hiss(t, dur, vol, freq, type, out, to) {
    const { ctx } = this;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random() * 0.5, dur + 0.02);
  }

  // ── 効果音 ──
  sound(id, e = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const fn = SFX[id];
    if (!fn) return;
    this.played++;
    const t = this.ctx.currentTime;
    const v = (type, f, to, dur, vol, at = 0) => this.voice(type, f, t + at, dur, vol, this.sfx, { to });
    const n = (dur, vol, freq, to, at = 0, type = 'lowpass') => this.hiss(t + at, dur, vol, freq, type, this.sfx, to);
    fn(v, n, e);
  }
}

const SFX = {
  shoot(v, n, e) {
    if (e.level === 2) {
      v('sawtooth', 900, 90, 0.34, 0.26);
      v('square', 1500, 200, 0.24, 0.16);
      n(0.3, 0.3, 4000, 300);
    } else if (e.level === 1) {
      v('square', 1100, 260, 0.18, 0.22);
      n(0.1, 0.15, 3000, 600);
    } else v('square', 1250, 420, 0.085, 0.17);
  },
  charge(v, n, e) {
    if (e.auto) { if (e.level === 2) v('sine', 1320, 1760, 0.12, 0.1); return; }
    v('square', e.level === 2 ? 660 : 440, e.level === 2 ? 1760 : 880, 0.2, 0.1);
  },
  jump(v) { v('square', 260, 620, 0.13, 0.13); },
  kick(v, n) { v('square', 320, 760, 0.11, 0.14); n(0.06, 0.2, 2500, 800); },
  land(v, n) { n(0.06, 0.16, 700, 200); },
  dash(v, n) { n(0.24, 0.26, 700, 4200, 0, 'bandpass'); v('sawtooth', 140, 330, 0.16, 0.08); },
  hit(v, n, e) { v('square', 520, 130, 0.08 + e.level * 0.04, 0.16); n(0.07, 0.2, 5000, 900); },
  block(v) { v('square', 2100, 1900, 0.06, 0.12); v('triangle', 2900, 2700, 0.1, 0.1); },
  shieldBreak(v, n) { n(0.25, 0.3, 6000, 900, 0, 'highpass'); v('triangle', 1800, 500, 0.2, 0.15); },
  explode(v, n) { n(0.36, 0.5, 2400, 90); v('sine', 160, 38, 0.3, 0.34); },
  enemyShoot(v) { v('triangle', 700, 260, 0.12, 0.13); },
  orb(v) { v('sine', 420, 900, 0.22, 0.16); v('square', 210, 450, 0.18, 0.06); },
  lob(v) { v('triangle', 200, 480, 0.16, 0.2); },
  hurt(v, n) { v('sawtooth', 420, 90, 0.26, 0.24); n(0.18, 0.28, 1800, 200); },
  playerDie(v, n) { for (let i = 0; i < 6; i++) v('square', 880 - i * 110, 220, 0.2, 0.14, i * 0.09); n(0.7, 0.4, 2600, 80); },
  pickup(v) { v('square', 780, 780, 0.06, 0.12); v('square', 1170, 1170, 0.1, 0.12, 0.06); },
  core(v) { [523, 659, 784, 1047, 1319].forEach((f, i) => v('square', f, f, 0.13, 0.13, i * 0.075)); },
  checkpoint(v) { [587, 880, 1175].forEach((f, i) => v('triangle', f, f, 0.16, 0.2, i * 0.08)); },
  gate(v, n) { n(0.3, 0.28, 500, 160); v('square', 95, 60, 0.26, 0.14); },
  crumble(v, n) { n(0.14, 0.2, 900, 200); },
  bossIntro(v) { for (let i = 0; i < 3; i++) v('sawtooth', 392, 330, 0.3, 0.17, i * 0.42); },
  warn(v) { v('square', 990, 990, 0.07, 0.11); v('square', 990, 990, 0.07, 0.11, 0.11); },
  bossJump(v) { v('sawtooth', 110, 290, 0.2, 0.18); },
  quake(v, n) { n(0.32, 0.55, 600, 60); v('sine', 95, 34, 0.3, 0.4); },
  thunder(v, n) { n(0.4, 0.5, 7000, 200); v('sawtooth', 1400, 60, 0.24, 0.17); },
  rage(v, n) { v('sawtooth', 90, 420, 0.7, 0.24); n(0.7, 0.25, 300, 4000); },
  bossDown(v, n) { n(0.9, 0.5, 5000, 60); v('sawtooth', 500, 40, 0.8, 0.25); },
  bossExplode(v, n) { n(1.4, 0.7, 3500, 40); v('sine', 120, 26, 1.1, 0.5); },
  spawn(v) { v('sine', 1400, 420, 0.22, 0.12); },
  select(v) { v('square', 660, 990, 0.09, 0.13); },
  pause(v) { v('square', 520, 390, 0.12, 0.13); },
};
