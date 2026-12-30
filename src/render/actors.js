// 敵・ボスの絵。すべて図形で描く。主人公は raika.js。原点は足元中央、右向きが基本。
import { limb, poly, disc, box, joint, glow, INK, TAU } from './draw.js';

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
  midboss(c, e) {
    const crouch = (e.mode === 'stomp' && e.mt < 22) || (e.mode === 'charge' && e.mt < 40) ? 4 : 0;
    const shake = e.mode === 'charge' && e.mt < 40 ? Math.sin(e.mt * 1.9) * 1.2 : 0;
    c.translate(shake, 0);
    const st = e.vx ? Math.sin(e.t * 0.5) * 3 : 0;
    for (const s of [-1, 1]) {
      limb(c, [s * 12, -12, s * 18, -9 + crouch * 0.4, s * 15 + st * s, -3], 6, '#59617f');
      box(c, s * 15 - 7 + st * s, -5, 14, 5, 2, '#39426a');
    }
    c.translate(0, crouch);
    // つの(ドーザー)
    poly(c, [15, -26, 25, -22, 27, -6, 22, -4, 16, -10], '#ffd640');
    for (let i = 0; i < 3; i++) poly(c, [17 + i * 2.6, -23 + i * 3, 20 + i * 2, -21.5 + i * 3, 19 + i * 2, -8 + i, 17 + i * 1.5, -9 + i], INK, null);
    poly(c, [-22, -14, -18, -31, -6, -39, 10, -38, 20, -27, 21, -13, 14, -7, -16, -7], '#c24a3f');
    poly(c, [-22, -14, 21, -13, 14, -7, -16, -7], '#8d2f33', null);
    poly(c, [-16, -29, -6, -36, 6, -36, 0, -30], '#e87a60', null);
    for (let i = 0; i < 3; i++) limb(c, [-17 + i * 5, -36 + i * -1, -19 + i * 5, -42 - i], 2.4, '#59617f');
    box(c, 3, -29, 14, 8, 3, INK, null);
    const angry = e.hp < e.maxHp / 2;
    poly(c, [5, -28, 15, -26, 15, -23, 5, -23], angry ? '#ff3b3b' : '#ffe066', null);
    glow(c, 11, -25, 9, angry ? '#ff4d3b' : '#ffd640', 0.6);
    for (const x of [-12, -4, 4]) disc(c, x, -11, 1.4, '#ffd9a0', INK, 0.5);
  },
  boss(c, e) {
    const air = !e.grounded;
    const t = e.t;
    const bob = air ? Math.sin(t * 0.1) * 1.5 : Math.sin(t * 0.05) * 0.6;
    const dash = e.mode === 'dash';
    const lean = dash ? (e.mt > 40 ? 9 : -4) : 0;
    const dive = e.mode === 'dive' && e.mt >= 74;
    c.translate(0, bob * (air ? 1 : 0));
    const hipY = dash ? -13 : -17;
    // マント
    const f = Math.sin(t * 0.12) * 2.5;
    const cx = -lean * 1.2;
    poly(c, [-3 + lean * 0.7, hipY - 14, -12 + cx, hipY - 2 + f * 0.4, -15 + cx * 2 + f, dive ? -26 : -3, -9 + cx, dive ? -20 : -6 + f * 0.5, -4 + cx, dive ? -24 : -1, 4 + lean * 0.4, hipY - 6], '#4b2a86');
    poly(c, [-3 + lean * 0.7, hipY - 13, -8 + cx, hipY, -9 + cx, -7, -3, hipY - 3], '#6a41b8', null);
    // 脚
    const l1 = dive ? [-2, 0] : air ? [-4, -3] : dash ? [-12, -2] : [-5, 0];
    const l2 = dive ? [2, 1] : air ? [4, -6] : dash ? [6, 0] : [5, 0];
    for (const [ft, col, s] of [[l1, '#1f1b38', -1.5], [l2, '#2f2a55', 1.5]]) {
      const k = joint(s, hipY, ft[0], ft[1] - 2, 9, 9, -1);
      limb(c, [s, hipY, ...k], 3.6, col);
      limb(c, [...k, ft[0], ft[1] - 2], 3.8, '#e9e4ff');
      poly(c, [ft[0] - 3, ft[1] - 3, ft[0] + 2, ft[1] - 3, ft[0] + 7, ft[1], ft[0] - 3, ft[1]], '#c8bdf2');
    }
    // 胴
    const nx = lean * 0.7;
    const ny = hipY - 13;
    poly(c, [nx - 6, ny, nx + 6.5, ny, 4, hipY + 1, -3.6, hipY + 1], '#e9e4ff');
    poly(c, [nx - 6, ny, nx - 1.5, ny, -0.8, hipY + 1, -3.6, hipY + 1], '#b9addf', null);
    const core = e.raged ? '#ff4d7a' : '#4be3ff';
    disc(c, nx + 1.5, ny + 5, 2.4, core);
    glow(c, nx + 1.5, ny + 5, 8, core, 0.7);
    // 頭と角
    const hx = nx + 1;
    const hy = ny - 5.5;
    poly(c, [hx - 3, hy - 2, hx - 9, hy - 13, hx + 0.5, hy - 5], '#ffd640');
    poly(c, [hx + 1, hy - 4, hx + 3, hy - 14, hx + 5, hy - 3], '#ffd640');
    disc(c, hx, hy, 5.4, '#2f2a55');
    poly(c, [hx - 1, hy - 1.5, hx + 5.4, hy - 2.5, hx + 5, hy + 0.7, hx, hy + 1.3], core, null);
    glow(c, hx + 3, hy - 0.6, 6, core, 0.8);
    // 腕と杖
    const cast = e.mode === 'orbs' || e.mode === 'bolts' || e.mode === 'intro';
    const hand = cast ? [nx + 10, ny - 6 + Math.sin(t * 0.2)] : dash ? [nx - 8, ny + 6] : dive ? [nx + 3, ny + 14] : [nx + 9, ny + 6];
    const k = joint(nx + 3, ny + 2, hand[0], hand[1], 6.5, 6.5, 1);
    c.save();
    c.translate(hand[0], hand[1]);
    c.rotate(dash ? 1.35 : dive ? 3.14 : cast ? 0.25 : 0.12);
    limb(c, [0, 16, 0, -14], 1.6, '#ffd640');
    poly(c, [0, -23, 4, -16, 0, -12, -4, -16], core);
    glow(c, 0, -17, cast ? 14 : 8, core, 0.9);
    c.restore();
    limb(c, [nx + 3, ny + 2, ...k, ...hand], 2.8, '#2f2a55');
    disc(c, hand[0], hand[1], 2.4, '#e9e4ff');
    disc(c, nx + 3.6, ny + 1.6, 3.4, '#e9e4ff');
  },
};

export function drawEnemy(c, e) {
  const key = e.type;
  c.save();
  c.translate(e.x + e.w / 2, e.y + e.h);
  c.scale(e.face, 1);
  ENEMY[key](c, e);
  c.restore();
}
