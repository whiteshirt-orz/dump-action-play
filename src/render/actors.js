// 主人公・敵・ボスの絵。すべて図形で描く。原点は足元中央、右向きが基本。
import { limb, poly, disc, box, joint, glow, INK, TAU } from './draw.js';

const C = {
  white: '#f3f6fc', shade: '#c3cce0', suit: '#2f3656', teal: '#18b89c', tealDark: '#0e8576',
  orange: '#ff7b2e', yellow: '#ffd640', visor: '#4be3ff', skin: '#ffd9b8',
};

/** 主人公ライカ。pose は state / run / t / shoot / vy / charge を持つ */
export function drawRaika(c, pose) {
  const { state, t } = pose;
  const ph = pose.run * 0.105;
  let lean = 0;
  let hipY = -12;
  let feet = [[-3.5, 0], [4, 0]];
  let armBack = [-6, -11];
  let armFront = [5, -11];
  let headX = 1;

  if (state === 'idle') {
    const b = Math.sin(t * 0.06) * 0.5;
    hipY += b * 0.5 + (pose.land ? 2.5 : 0);
    feet = [[-4, 0], [4.5, 0]];
    armBack = [-5.5, -11 + b];
    armFront = [6, -11.5 + b];
  } else if (state === 'run') {
    lean = 2.2;
    hipY += Math.abs(Math.sin(ph)) * -1.2 + 0.6;
    feet = [0, Math.PI].map((o) => [Math.cos(ph + o) * 8.5, -Math.max(0, Math.sin(ph + o)) * 6]);
    armFront = [-Math.cos(ph) * 7 + 2, -13 + Math.abs(Math.cos(ph)) * -1.5];
    armBack = [Math.cos(ph) * 7 + 1, -13 + Math.abs(Math.cos(ph)) * -1.5];
  } else if (state === 'dash') {
    lean = 6;
    hipY = -8.5;
    feet = [[-13, -1.5], [6, 0]];
    armBack = [-9, -12];
    armFront = [-2, -9];
  } else if (state === 'jump') {
    lean = 1;
    hipY = -13;
    feet = [[-4, 0.5], [4.5, -6.5]];
    armBack = [-7, -14];
    armFront = [6, -22];
  } else if (state === 'fall') {
    lean = 0.5;
    hipY = -13;
    feet = [[-6, -2.5], [5, -3.5]];
    armBack = [-9, -20];
    armFront = [8, -19];
  } else if (state === 'wall') {
    lean = -1;
    hipY = -13;
    feet = [[5.5, -2], [5.5, -8.5]];
    armBack = [6, -20];
    armFront = [-6, -13];
  } else if (state === 'hurt') {
    lean = -4;
    hipY = -12;
    feet = [[1, -2], [7, -4]];
    armBack = [-9, -22];
    armFront = [8, -21];
  }

  const hip = [lean * 0.2, hipY];
  const neck = [hip[0] + lean * 0.75, hipY - 8.5];
  const head = [neck[0] + headX * 0.6 + lean * 0.12, neck[1] - 4.6];
  const shooting = pose.shoot > 0;
  if (shooting && state === 'wall') armFront = [-13, neck[1] + 2];
  else if (shooting) armFront = [13, neck[1] + 2];

  // 奥の腕と脚
  const sh = [neck[0], neck[1] + 1.8];
  let j = joint(sh[0] - 1, sh[1], armBack[0], armBack[1], 5, 5, -1);
  limb(c, [sh[0] - 1, sh[1], ...j, ...armBack], 2.6, '#232843');
  disc(c, armBack[0], armBack[1], 2.3, C.tealDark);
  leg(c, hip[0] - 1.4, hip[1], feet[0], '#232843', C.tealDark, state);
  leg(c, hip[0] + 1.4, hip[1], feet[1], C.suit, C.teal, state);

  // 胴
  poly(c, [neck[0] - 4.4, neck[1] + 0.2, neck[0] + 4.4, neck[1] + 0.2, hip[0] + 3.4, hip[1] + 0.5, hip[0] - 3.4, hip[1] + 0.5], C.white);
  poly(c, [neck[0] - 4, neck[1] + 0.8, neck[0] - 1.4, neck[1] + 0.8, hip[0] - 1.2, hip[1], hip[0] - 3, hip[1]], C.shade, null);
  box(c, hip[0] - 3.8, hip[1] - 1.3, 7.6, 3, 1, C.suit);
  disc(c, neck[0] + 1.6, neck[1] + 3.6, 1.5, C.yellow, INK, 0.7);

  // 頭: ヘルメットと稲妻の耳
  poly(c, [head[0] - 2.4, head[1] - 2, head[0] - 9, head[1] - 7.5, head[0] - 6.2, head[1] - 2.8, head[0] - 8.6, head[1] - 1.4, head[0] - 2.4, head[1] + 1.4], C.yellow);
  disc(c, head[0], head[1], 5.2, C.white);
  c.save();
  c.beginPath();
  c.arc(head[0], head[1], 4.8, 0, TAU);
  c.clip();
  c.fillStyle = C.shade;
  c.fillRect(head[0] - 5, head[1] + 1.6, 6, 4);
  c.fillStyle = C.skin;
  c.fillRect(head[0] + 0.4, head[1] + 0.2, 5, 4.6);
  c.restore();
  box(c, head[0] + 0.2, head[1] - 1.9, 5.4, 3.3, 1.4, state === 'hurt' ? '#ff6d6d' : C.visor, INK, 0.7);
  c.fillStyle = '#ffffffcc';
  c.fillRect(head[0] + 3.2, head[1] - 1.3, 1.5, 0.9);
  poly(c, [head[0] - 1, head[1] - 5.4, head[0] + 3.4, head[1] - 4.4, head[0] + 0.6, head[1] - 2.6], C.teal, INK, 0.7);

  // 手前の腕(バスター)
  j = joint(sh[0] + 1, sh[1], armFront[0], armFront[1], 5.6, 5.6, armFront[0] > 0 ? 1 : -1);
  limb(c, [sh[0] + 1, sh[1], ...j], 2.8, C.suit);
  const a = Math.atan2(armFront[1] - j[1], armFront[0] - j[0]);
  c.save();
  c.translate(j[0], j[1]);
  c.rotate(a);
  const back = shooting ? Math.max(0, pose.shoot - 13) * -0.5 : 0;
  box(c, -1.5 + back, -2.5, 8.4, 5, 1.8, C.teal);
  box(c, 5.6 + back, -1.9, 2.2, 3.8, 0.8, C.yellow, INK, 0.7);
  c.restore();
  disc(c, sh[0] + 0.8, sh[1], 2.7, C.white);

  if (pose.charge) {
    const r = pose.charge === 2 ? 17 : 11;
    const col = pose.charge === 2 ? '#ffd640' : '#4be3ff';
    glow(c, 0, -14, r + Math.sin(t * 0.7) * 3, col, pose.quiet ? 0.28 : 0.6);
    if (!pose.quiet || pose.charge === 2) {
      for (let i = 0; i < 4; i++) {
        const k = ((t * 0.045 + i * 0.25) % 1);
        const an = i * 2.4 + Math.floor(t * 0.045 + i * 0.25) * 1.7;
        const d = (1 - k) * 21 + 4;
        glow(c, Math.cos(an) * d, -14 + Math.sin(an) * d, 3.2, col, k * (pose.quiet ? 0.6 : 1));
      }
    }
  }
}

function leg(c, x, y, foot, suit, boot, state) {
  const [kx, ky] = joint(x, y, foot[0], foot[1] - 2.4, 6.2, 6.2, -1);
  limb(c, [x, y, kx, ky], 3.4, suit);
  limb(c, [kx, ky, foot[0], foot[1] - 2.6], 4.2, boot);
  const up = state === 'wall' ? -1.2 : 0;
  c.save();
  c.translate(foot[0], foot[1]);
  c.rotate(up);
  poly(c, [-3, -4, 1.6, -4, 5, -1.7, 5, 0, -3, 0], boot);
  c.fillStyle = C.yellow;
  c.fillRect(-2.6, -0.9, 7.2, 0.9);
  c.restore();
}

/** マフラー: 首から伸びるひも */
export function drawScarf(c, pts) {
  for (const [w, col] of [[5, INK], [3.2, C.orange]]) {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = col;
    for (let i = 1; i < pts.length; i++) {
      c.lineWidth = w * (1 - (i / pts.length) * 0.35);
      c.beginPath();
      c.moveTo(pts[i - 1].x, pts[i - 1].y);
      c.lineTo(pts[i].x, pts[i].y);
      c.stroke();
    }
  }
}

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
