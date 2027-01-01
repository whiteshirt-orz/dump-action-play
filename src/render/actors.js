// 雑魚敵の絵。すべて図形で描く。ボスは bosses.js、主人公は raika.js。原点は足元中央、右向きが基本。
import { limb, poly, disc, box, glow, INK, TAU } from './draw.js';
import { BOSS } from './bosses.js';

const EYE = '#ff4d5e';

const ENEMY = {
  walker(c, e) {
    c.save();
    c.translate(0, -9);
    c.save();
    c.rotate((e.x / 9) % TAU);
    disc(c, 0, 0, 9, '#8a93b0');
    for (let i = 0; i < 6; i++) {
      c.rotate(TAU / 6);
      poly(c, [-2, -8.4, 2, -8.4, 1.2, -11, -1.2, -11], '#59617f');
    }
    c.restore();
    disc(c, 0, 0, 6.3, '#d8505a');
    disc(c, 2, -0.5, 3.4, '#fff3d6');
    disc(c, 3, -0.5, 1.6, INK, null);
    c.restore();
  },
  drone(c, e) {
    const s = Math.sin(e.t * 0.9);
    c.save();
    c.translate(0, -7);
    c.globalAlpha *= 0.55;
    poly(c, [-10 - s * 3, -8, 10 + s * 3, -8, 8, -6.5, -8, -6.5], '#dff6ff', null);
    c.globalAlpha /= 0.55;
    limb(c, [0, -4, 0, -7], 1.4, '#8a93b0');
    poly(c, [-9, -1, -4, -5, 5, -5, 9.5, 0, 5, 5, -5, 5], '#7a5fd0');
    poly(c, [-9, -1, -4, 1, 5, 1, 9.5, 0, 5, 5, -5, 5], '#5a43a8', null);
    disc(c, 4.6, -0.6, 2.7, '#fff3d6');
    disc(c, 5.4, -0.6, 1.3, EYE, null);
    limb(c, [-4, 5, -5.5, 8], 1.3, '#8a93b0');
    limb(c, [3, 5, 4.5, 8], 1.3, '#8a93b0');
    glow(c, -9, 0, 5 + s, '#4be3ff', 0.7);
    c.restore();
  },
  turret(c, e) {
    const o = e.open ? 1 : 0;
    box(c, -10, -6, 20, 6, 1.5, '#59617f');
    poly(c, [-8, -6, -6, -13 - o * 3, 6, -13 - o * 3, 8, -6], '#e0a53a');
    poly(c, [-8, -6, -7, -9, 7, -9, 8, -6], '#b57b1f', null);
    box(c, 2, -15 - o * 3, 11, 5.6, 1.6, '#8a93b0');
    disc(c, -1, -14 - o * 3, 5, '#e0a53a');
    disc(c, 1.4, -14.4 - o * 3, 2.2, e.open ? EYE : '#6b2a33');
    if (e.open) glow(c, 13, -12 - o * 3, 6, '#ff7b5e', 0.6);
  },
  hopper(c, e) {
    const air = !e.grounded;
    const squat = e.grounded && e.wait < 16 ? 4 : 0;
    const by = air ? -13 : -11 + squat;
    limb(c, [-4, by + 3, air ? -8 : -9, by + 5, -5, air ? 1 : 0], 2.4, '#59617f');
    limb(c, [4, by + 3, air ? 7 : 9, by + 5, 5, air ? 1 : 0], 2.4, '#59617f');
    c.save();
    c.translate(0, by);
    poly(c, [-8, 2, -6.5, -5, 0, -8, 6.5, -5, 8, 2, 4, 5, -4, 5], '#46b35b');
    poly(c, [-8, 2, 8, 2, 4, 5, -4, 5], '#2d8344', null);
    disc(c, 3.4, -2, 3, '#fff3d6');
    disc(c, 4.4, -2, 1.4, INK, null);
    limb(c, [-3, -7, -5, -11], 1.2, '#59617f');
    disc(c, -5, -11.4, 1.5, EYE);
    c.restore();
  },
  guard(c, e) {
    const w = Math.sin(e.x * 0.35) * 2.6;
    limb(c, [-2, -11, -3 + w, -1.5], 4, '#3c4463');
    limb(c, [3, -11, 3 - w, -1.5], 4, '#4e587c');
    box(c, -6.5 + w, -3, 7.5, 3, 1, '#2b3150');
    box(c, 0 - w, -3, 7.5, 3, 1, '#39426a');
    poly(c, [-7, -22, 6, -22, 7, -10, -5, -10], '#4a6fc4');
    poly(c, [-7, -22, -2, -22, -1, -10, -5, -10], '#36539b', null);
    box(c, -4, -29, 9.5, 7.5, 2.4, '#8a93b0');
    box(c, 0, -27.2, 6, 2.6, 1, EYE, INK, 0.6);
    limb(c, [2, -18, 10, -16], 3, '#4e587c');
    if (e.shield) {
      poly(c, [8, -26, 12.5, -24, 13.5, -12, 11, -3, 8, -4], '#ffd640');
      poly(c, [8, -26, 9.8, -25, 10, -4, 8, -4], '#c9992a', null);
      disc(c, 11, -14, 1.6, '#ffffff', INK, 0.6);
    } else box(c, 9, -18, 6, 3.6, 1, '#8a93b0');
  },
  lobber(c, e) {
    const w = e.wind ? -1 : 0;
    box(c, -9, -5, 18, 5, 2, '#39426a');
    poly(c, [-9, -5, -7, -17, 7, -17, 9, -5], '#5fa8c9');
    poly(c, [-9, -5, -8, -10, 8, -10, 9, -5], '#3b7a9c', null);
    disc(c, 0, -19, 6.4, '#d8eef6');
    disc(c, 3, -19.6, 2.4, INK, null);
    disc(c, 3.6, -20.2, 0.9, '#ffffff', null);
    box(c, -6.5, -26, 12, 4, 1.5, '#e8555e');
    limb(c, [-3, -14, -10, w ? -24 : -11], 2.8, '#3b7a9c');
    limb(c, [4, -14, 9, w ? -25 : -10], 2.8, '#5fa8c9');
    if (w) disc(c, 9, -29, 4.6, '#f4fbff');
  },
  toaster(c, e) {
    const pop = e.wind ? Math.sin(e.t * 0.9) * 0.8 : 0;
    limb(c, [-7, -4, -8, 0], 2.4, '#59617f');
    limb(c, [7, -4, 8, 0], 2.4, '#59617f');
    c.translate(0, pop);
    if (e.wind) for (const x of [-5, 4]) box(c, x - 3.5, -23, 7, 9, 2, '#e7b878', '#8a5a30');
    box(c, -12, -17, 24, 14, 4.5, '#d9dfec');
    box(c, -12, -8, 24, 5, 2, '#9aa3bd', null);
    c.fillStyle = INK;
    c.fillRect(-9, -16.6, 7, 1.8);
    c.fillRect(1, -16.6, 7, 1.8);
    disc(c, 5, -10, 2.7, e.wind ? EYE : '#ffb04a');
    disc(c, 5.8, -10, 1.1, INK, null);
    limb(c, [-12, -11, -14.5, e.wind ? -7 : -13], 2, '#e8555e');
  },
  speaker(c, e) {
    const k = e.wind ? 1 + Math.sin(e.t * 0.9) * 0.14 : 1;
    limb(c, [-6, -3, -8, 0], 2.6, '#59617f');
    limb(c, [6, -3, 8, 0], 2.6, '#59617f');
    box(c, -10, -25, 20, 23, 3, '#352b5e');
    box(c, -8.4, -23.4, 16.8, 19.8, 2, '#211a42', null);
    disc(c, 0, -10, 6 * k, '#8a93b0');
    disc(c, 0, -10, 3 * k, e.wind ? '#ff4fc0' : '#2b2450');
    disc(c, 0, -19.4, 3 * (2 - k), '#8a93b0');
    disc(c, 0.8, -19.4, 1.4, e.wind ? EYE : '#4be3ff', null);
    if (e.wind) glow(c, 0, -12, 17, '#ff4fc0', 0.5);
  },
  puffer(c, e) {
    const k = e.wind ? 1.25 : 1;
    c.translate(0, -11);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      limb(c, [Math.cos(a) * 7, Math.sin(a) * 7, Math.cos(a) * 10.6 * k, Math.sin(a) * 10.6 * k], 1.4, '#fff3d6');
    }
    const f = Math.sin(e.t * 0.3) * 2;
    poly(c, [-7, 0, -13, -5 + f, -12, 5 + f], '#e0892e');
    disc(c, 0, 0, 8.6 * k, '#ffb83d');
    c.fillStyle = '#fff0c8';
    c.beginPath();
    c.ellipse(1, 3.6 * k, 6 * k, 4 * k, 0, 0, TAU);
    c.fill();
    disc(c, 4, -2.4, 2.5, '#ffffff');
    disc(c, 4.8, -2.4, 1.2, e.wind ? EYE : INK, null);
  },
  swooper(c, e) {
    const f = e.dive ? -0.5 : Math.sin(e.t * 0.35);
    c.translate(0, -7);
    poly(c, [-2, -1, -7, -9 * f - 2, -16, -11 * f, -9, 2], '#3a6fb0');
    poly(c, [-9, 0, -16, -2, -15, 3], '#2b568c');
    poly(c, [-10, 0, -4, -5, 6, -5, 10, -1, 5, 4, -5, 4], '#5b9be0');
    poly(c, [-10, 0, 5, 1, 5, 4, -5, 4], '#dfeefb', null);
    poly(c, [1, -2, 0, -11 * f - 3, -9, -13 * f, -5, 1], '#7fb6ef');
    poly(c, [9, -3, 15, 0, 9, 1.6], '#ffd640');
    disc(c, 6, -2, 1.9, '#ffffff', INK, 0.6);
    disc(c, 6.6, -2, 1, e.dive ? EYE : INK, null);
  },
  snapper(c, e) {
    const top = -e.h;
    const s = Math.sin(e.t * 0.08) * 1.6;
    limb(c, [0, 0, s * 0.5 - 3, top * 0.45, s, top + 9], 3.4, '#4fae4a');
    for (const d of [-1, 1]) poly(c, [0, -1, d * 7, -6, d * 13, -2, d * 6, 0.5], '#3b8f3e');
    c.translate(s, top + 8);
    const open = e.up > 0.4 ? 0.25 + Math.abs(Math.sin(e.t * 0.3)) * 0.35 : e.wind ? 0.6 : 0.16;
    for (const d of [-1, 1]) {
      c.save();
      c.rotate(d * open);
      c.fillStyle = d < 0 ? '#e8555e' : '#c43d54';
      c.strokeStyle = INK;
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(-7, 0);
      c.quadraticCurveTo(0, d * 13, 13, d * 1);
      c.closePath();
      c.fill();
      c.stroke();
      for (let i = 0; i < 3; i++) poly(c, [i * 4 - 1, 0, i * 4 + 2.4, 0, i * 4 + 0.8, -d * 3], '#ffffff', INK, 0.5);
      c.restore();
    }
    disc(c, -3, -5, 1.7, '#ffe14b', INK, 0.6);
  },
  fish(c, e) {
    const f = Math.sin(e.t * 0.3) * 3;
    c.translate(0, -6.5);
    poly(c, [-8, 0, -15, -6 + f, -13, 0, -15, 6 + f], '#2c9c8a');
    poly(c, [-9, 0, -3, -6, 6, -5, 12, 0, 6, 5, -3, 6], '#43d0b0');
    poly(c, [-9, 0, 12, 0, 6, 5, -3, 6], '#2c9c8a', null);
    poly(c, [-2, -5.6, 2, -10, 5, -5], '#ffd640');
    disc(c, 6.4, -1.4, 2.7, '#fff3d6');
    disc(c, 7.2, -1.4, 1.3, EYE, null);
    for (const x of [-4, 0]) { c.fillStyle = '#176a60'; c.fillRect(x, -3, 1.4, 6); }
  },
  digger(c, e) {
    if (e.hidden) {
      const k = e.rise ? Math.sin(e.rise * 1.5) * 1.5 : 0;
      poly(c, [-11, 0, -6, -3 + k, 0, -5 + k, 6, -3 - k, 11, 0], '#6b4a30');
      if (!e.rise) for (const x of [-3, 3]) disc(c, x, -3, 1.1, '#ffe14b', null);
      return;
    }
    const w = Math.sin(e.x * 0.4) * 2;
    limb(c, [-4, -4, -5 + w, 0], 3, '#5a4030');
    limb(c, [4, -4, 5 - w, 0], 3, '#5a4030');
    disc(c, 0, -9, 8.4, '#8a6244');
    poly(c, [-8, -11, -6, -18, 5, -18.6, 8.6, -11.5], '#ffd640');
    disc(c, 2, -17, 2, '#fffbe0', INK, 0.6);
    glow(c, 6, -17, 7, '#fff3a0', 0.5);
    poly(c, [5, -9, 14, -6, 5, -4], '#d9dfec');
    limb(c, [7, -8, 8.5, -5], 0.8, '#8a93b0', null);
    disc(c, 3, -10, 1.3, INK, null);
  },
  cuckoo(c, e) {
    const f = Math.sin(e.t * 0.5);
    c.translate(0, -8);
    poly(c, [-8, 0, -14, -3, -14, 3], '#8d5a2e');
    poly(c, [-9, 0, -4, -6, 5, -6, 9, -1, 5, 5, -4, 5], '#c98a4a');
    poly(c, [-9, 0, 8, 1, 5, 5, -4, 5], '#f2dcae', null);
    poly(c, [-3, -3, 3, -3, 0, -12 * f - 3, -8, -11 * f], '#8d5a2e');
    poly(c, [8, -3, 13, -1, 8, 1], '#ffd640');
    disc(c, 5, -2.4, 1.9, '#ffffff', INK, 0.6);
    disc(c, 5.6, -2.4, 0.9, INK, null);
    disc(c, -1, 6.5, 3, '#8a93b0');
    disc(c, -1, 6.5, 1.1, INK, null);
  },
};

/** 敵を描く。ボスは kind(ステージの ID)で見分ける */
export function drawEnemy(c, e) {
  c.save();
  c.translate(e.x + e.w / 2, e.y + e.h);
  c.scale(e.face, 1);
  (e.boss ? BOSS[e.kind] : ENEMY[e.type])(c, e);
  c.restore();
}
