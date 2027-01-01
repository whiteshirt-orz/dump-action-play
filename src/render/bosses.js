// ボスの絵。すべて図形で描く。原点は足元中央、右向き。e は mode(いまの技)と mt(その技に入ってからの時間)を持つ。
import { limb, poly, disc, box, joint, glow, INK, TAU } from './draw.js';

const ellipse = (c, x, y, rx, ry, fill, ink = INK, a = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
  c.fillStyle = fill;
  c.fill();
  if (ink) { c.strokeStyle = ink; c.lineWidth = 0.9; c.stroke(); }
};
/** 目。倒れた後(calm)は、にっこりした目にする */
function eye(c, e, x, y, r, color, back = '#fff3d6') {
  if (e.mode === 'calm') {
    c.strokeStyle = INK;
    c.lineWidth = 1.4;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, y + r * 0.3, r * 0.8, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
    return;
  }
  disc(c, x, y, r, back, INK, 0.7);
  disc(c, x + r * 0.35, y, r * 0.52, color, null);
}
const windup = (e, mode, n) => e.mode === mode && e.mt < n;
const shaky = (e, on) => (on ? Math.sin(e.mt * 1.9) * 1.1 : 0);

export const BOSS = {
  ice(c, e) {
    // 雪だるま。転がるときは丸くなる
    if (e.mode === 'roll' && e.mt > 20) {
      const r = 17;
      c.translate(0, -r);
      disc(c, 0, 0, r, '#f4fbff');
      c.rotate(e.mt > 38 ? (e.x / r) * e.face : shaky(e, true) * 0.1);
      c.strokeStyle = '#9fd0e6';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, r * 0.62, 0.4, 2.4);
      c.moveTo(-r * 0.3, -r * 0.3);
      c.arc(0, 0, r * 0.4, 3.9, 5.6);
      c.stroke();
      box(c, -5, -r - 3, 10, 6, 1, '#e8555e');
      poly(c, [r - 4, -2, r + 5, 0, r - 4, 3], '#ff9b3d');
      return;
    }
    const sq = windup(e, 'stomp', 22) ? 4 : 0;
    const cold = e.mode === 'calm' ? 0 : Math.sin(e.t * 0.9) * 0.5;
    c.translate(cold + shaky(e, windup(e, 'breath', 40)), 0);
    const up = e.mode === 'snow' || e.mode === 'intro' ? -12 : !e.grounded ? -10 : 2;
    limb(c, [-10, -20 + sq, -17, -18 + up + sq], 3, '#8a5a3c');
    limb(c, [-17, -18 + up + sq, -21, -21 + up + sq], 2, '#8a5a3c');
    ellipse(c, 0, -12 + sq * 0.5, 16, 12.5 - sq * 0.4, '#f4fbff');
    ellipse(c, -3, -8 + sq * 0.5, 11, 7, '#cfe8f3', null);
    for (const y of [-17, -11]) disc(c, 5, y + sq * 0.5, 1.6, '#3b6f92', INK, 0.5);
    ellipse(c, 0, -29 + sq, 11.5, 10.5, '#ffffff');
    ellipse(c, -3, -26 + sq, 7.5, 5.5, '#dcf0f8', null);
    // バケツの帽子
    poly(c, [-8, -36 + sq, -6, -46 + sq, 7, -46 + sq, 9, -36 + sq], '#e8555e');
    poly(c, [-8, -36 + sq, -7.4, -39 + sq, 8.6, -39 + sq, 9, -36 + sq], '#b43a4c', null);
    limb(c, [-10, -36 + sq, 11, -36 + sq], 2, '#b43a4c');
    eye(c, e, 1, -31 + sq, 2.6, INK, '#dff6ff');
    eye(c, e, 7.4, -31 + sq, 2.4, INK, '#dff6ff');
    if (e.mode !== 'calm') { limb(c, [-2, -35 + sq, 3, -33.6 + sq], 1, INK, INK); limb(c, [9.6, -35 + sq, 6, -33.6 + sq], 1, INK, INK); }
    poly(c, [8, -29 + sq, 19, -26.5 + sq, 8, -25.5 + sq], '#ff9b3d');
    if (e.mode === 'breath' && e.mt > 30) { disc(c, 8, -22 + sq, 3, '#3b6f92'); glow(c, 14, -22 + sq, 11, '#9be8ff', 0.8); } else {
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.beginPath();
      if (e.mode === 'calm') c.arc(5, -25 + sq, 3, 0.3, 2.6);
      else for (let i = 0; i < 5; i++) c.lineTo(1 + i * 2, -22 + sq + (i % 2) * 1.6);
      c.stroke();
    }
    limb(c, [10, -20 + sq, 17, -17 + up + sq], 3, '#a06a48');
    limb(c, [17, -17 + up + sq, 21, -20 + up + sq], 2, '#a06a48');
    if (e.mode === 'snow' && e.mt < 30) disc(c, 20, -24 + up, 5.5, '#ffffff');
    if (e.mode === 'calm') { ellipse(c, 0, -20, 11, 3.6, '#ff8a3a'); poly(c, [-9, -20, -4, -19, -7, -7, -12, -8], '#e0662a'); }
  },

  heat(c, e) {
    // 丸い石窯の体に、口は焚き口
    const fire = ['flame', 'wave', 'bread', 'pillar'].includes(e.mode);
    c.translate(shaky(e, windup(e, 'pillar', 30) || (e.mode === 'flame' && e.mt > 58 && e.mt < 76)), 0);
    const st = e.vx ? Math.sin(e.t * 0.35) * 3 : 0;
    for (const [x, s, col] of [[-9, 1, '#3c2a2a'], [9, -1, '#56393a']]) {
      limb(c, [x, -10, x + st * s, -3], 6, col);
      box(c, x - 6 + st * s, -5, 14, 5, 2, col);
    }
    // 煙突
    box(c, -15, -47, 8, 13, 1.5, '#8b8fa3');
    box(c, -16.5, -49, 11, 4, 1, '#6b6f84');
    for (let i = 0; i < 3; i++) {
      const k = (e.t * 0.02 + i / 3) % 1;
      c.globalAlpha *= 0.5 * (1 - k);
      disc(c, -11 - k * 10, -52 - k * 16, 3 + k * 5, '#d9d3dc', null);
      c.globalAlpha /= 0.5 * (1 - k) || 1;
    }
    const arm = e.mode === 'pillar' ? -14 : e.mode === 'flame' ? 2 : 6;
    limb(c, [-15, -24, -22, -20 + arm * 0.6], 5.5, '#7a4a3a');
    // 本体
    c.fillStyle = '#b5623f';
    c.strokeStyle = INK;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-19, -7);
    c.lineTo(-19, -24);
    c.quadraticCurveTo(-18, -43, 0, -43);
    c.quadraticCurveTo(19, -43, 19, -24);
    c.lineTo(19, -7);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#8d4630';
    for (const [x, y, w] of [[-18, -13, 9], [-17, -20, 7], [-13, -36, 9], [-5, -41, 10], [11, -36, 5], [-18, -28, 6]]) c.fillRect(x, y, w, 1.4);
    // 焚き口
    const open = fire ? 2 : 0;
    c.fillStyle = '#2b1414';
    c.beginPath();
    c.arc(5, -14, 10.5 + open * 0.5, Math.PI, 0);
    c.rect(-5.5 - open * 0.5, -14, 21 + open, 8 + open);
    c.fill();
    c.stroke();
    const f = Math.sin(e.t * 0.3);
    poly(c, [-3, -6, 0, -16 - f * 2, 3, -10, 6, -20 - f * 3, 9, -11, 12, -16 + f * 2, 14, -6], '#ff7b2e', null);
    poly(c, [1, -6, 4, -11 - f, 6, -14, 9, -6], '#ffe066', null);
    glow(c, 5, -12, fire ? 26 : 16, '#ff8a2e', 0.7);
    eye(c, e, 2, -30, 3.4, '#b02a1a');
    eye(c, e, 11, -30, 3.1, '#b02a1a');
    if (e.mode !== 'calm') { limb(c, [-3, -35.5, 5, -33], 2, '#5c2a20'); limb(c, [15, -35.5, 9, -33], 2, '#5c2a20'); }
    // コック帽
    box(c, -3, -47, 13, 7, 1.5, '#ffffff');
    for (const [x, y, r] of [[-3, -49, 5], [3.5, -52, 6], [10, -49, 5]]) disc(c, x, y, r, '#ffffff');
    c.fillStyle = '#ffffff';
    c.fillRect(-2, -49, 11, 6);
    limb(c, [17, -24, 24, -19 + arm], 6, '#96593f');
    disc(c, 24.5, -18 + arm, 4.6, '#f6e3c5');
    if (e.mode === 'bread') ellipse(c, 27, -23 + arm, 7, 4, '#e7a552');
  },

  wind(c, e) {
    // 胸に扇風機を抱いた鳥
    const fly = e.mode !== 'calm';
    const glide = e.mode === 'swoop' && e.mt > 40;
    const f = glide ? -0.3 : Math.sin(e.t * 0.28);
    c.translate(0, -2);
    if (glide) c.rotate(Math.max(-0.5, Math.min(0.5, (e.vy || 0) * 0.14)) * 0.8);
    // 奥の翼と尾
    const wing = (x, c1, c2, k) => {
      for (let i = 0; i < 4; i++) {
        const a = -2.5 + k * f * 0.55 + i * 0.3;
        const len = 25 - i * 3;
        poly(c, [x, -22, x + Math.cos(a) * len, -22 + Math.sin(a) * len, x + Math.cos(a + 0.24) * (len - 5), -22 + Math.sin(a + 0.24) * (len - 5)], i % 2 ? c1 : c2, INK, 0.7);
      }
    };
    wing(-4, '#3f8f74', '#347a62', 1);
    poly(c, [-6, -12, -20, -5, -17, -1, -12, -3, -12, 2, -4, -7], '#2f6f5a');
    for (const x of [-2, 4]) {
      limb(c, [x, -6, x + (fly ? -3 : 0), fly ? 0 : 1], 2.2, '#e0a53a');
      limb(c, [x + (fly ? -3 : 0), fly ? 0 : 1, x + (fly ? 1 : 5), fly ? 2 : 1], 1.8, '#e0a53a');
    }
    ellipse(c, 0, -17, 11, 13, '#6fd6a4');
    ellipse(c, -3, -14, 7, 9, '#53b488', null);
    // 扇風機
    disc(c, 3, -15, 9, '#f3f6fc');
    disc(c, 3, -15, 7.4, '#3a4a66', null);
    c.save();
    c.translate(3, -15);
    c.rotate(e.t * (e.mode === 'gale' || e.mode === 'twister' ? 0.9 : 0.3));
    for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); ellipse(c, 3.6, 0, 3.6, 1.9, '#9be8ff', null, 0.5); }
    c.restore();
    disc(c, 3, -15, 1.6, '#ffd640', INK, 0.6);
    c.strokeStyle = '#f3f6fc99';
    c.lineWidth = 0.7;
    c.beginPath();
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; c.moveTo(3 + Math.cos(a) * 7.4, -15 + Math.sin(a) * 7.4); c.lineTo(3 - Math.cos(a) * 7.4, -15 - Math.sin(a) * 7.4); }
    c.stroke();
    // 頭
    poly(c, [-2, -35, -13, -43, -6, -36, -14, -36, -4, -31], '#ffd640');
    disc(c, 3, -33, 7.4, '#6fd6a4');
    poly(c, [-3, -34, 9, -36.5, 10.6, -31.5, 0, -30], '#f3f6fc', null);
    poly(c, [9.4, -35, 20, -31, 9.4, -29], '#ffb02e');
    eye(c, e, 5.6, -34, 2.6, '#1b6b4e');
    if (e.mode !== 'calm') limb(c, [2, -38, 8.6, -36], 1.2, '#2f6f5a');
    wing(-1, '#8ff0c0', '#6fd6a4', 1);
  },

  seed(c, e) {
    // 花の頭に葉のスカート
    const s = Math.sin(e.t * 0.06);
    const cast = ['seeds', 'petals', 'intro'].includes(e.mode);
    const down = e.mode === 'vines' ? 1 : 0;
    const sink = e.mode === 'dig' ? e.mt * 1.1 : 0;
    c.translate(0, sink);
    limb(c, [-3, -10, -4, 0], 3, '#3b8f3e');
    limb(c, [4, -10, 5, 0], 3, '#4fae4a');
    poly(c, [-8, -1, -1, -3, 0, 0, -8, 0.6], '#2d6e33');
    poly(c, [1, 0, 2, -3, 9, -1, 10, 0.6], '#3b8f3e');
    const arm = (x, d, col) => {
      const hx = x + d * (cast ? 12 : down ? 9 : 11);
      const hy = cast ? -34 + s * 2 : down ? -3 : -15 + s;
      limb(c, [x, -24, x + d * 9, cast ? -24 : -19, hx, hy], 2.6, col);
      poly(c, [hx - 3, hy + 2, hx + d * 2, hy - 7, hx + 4, hy + 1], '#9fdc4a');
    };
    arm(-5, -1, '#3b8f3e');
    poly(c, [-5, -28, 5, -28, 7, -14, -7, -14], '#8ed15a');
    for (let i = -2; i <= 2; i++) poly(c, [i * 3.4 - 2, -17, i * 6 - 5 + s, -5, i * 6.6, -3, i * 6 + 5 + s, -6, i * 3.4 + 2, -17], i % 2 ? '#4fae4a' : '#6cc45a');
    // 花びら
    c.save();
    c.translate(1, -38);
    c.rotate(s * 0.08 + (e.mode === 'petals' ? e.mt * 0.06 : 0));
    for (let i = 0; i < 9; i++) { c.rotate(TAU / 9); ellipse(c, 11, 0, 6.5, 4, i % 2 ? '#ff7fb4' : '#ff9ac8'); }
    c.restore();
    disc(c, 1, -38, 8.6, '#ffe9a8');
    disc(c, 0, -36.6, 6.4, '#fff6d2', null);
    eye(c, e, 1, -39, 2.3, '#a02a5c', '#ffffff');
    eye(c, e, 6.4, -39, 2.1, '#a02a5c', '#ffffff');
    c.strokeStyle = INK;
    c.lineWidth = 1.1;
    c.beginPath();
    c.arc(4, e.mode === 'calm' ? -35.4 : -32.4, 2, e.mode === 'calm' ? 0.2 : 3.4, e.mode === 'calm' ? 2.9 : 6);
    c.stroke();
    arm(5, 1, '#4fae4a');
  },

  drill(c, e) {
    // ヘルメットのモグラ。両手がドリル
    const sink = e.mode === 'dig' ? e.mt * 1.2 : 0;
    const rush = e.mode === 'rush';
    c.translate(shaky(e, windup(e, 'rush', 42)), sink);
    const spin = e.t * (rush || e.mode === 'dig' || e.mode === 'burst' ? 0.9 : 0.15);
    const st = e.vx ? Math.sin(e.t * 0.5) * 3 : 0;
    limb(c, [-8, -7, -9 + st, -2], 6, '#4f3626');
    limb(c, [8, -7, 9 - st, -2], 6, '#6b4a34');
    box(c, -15 + st, -4, 12, 4, 1.6, '#e7b2a0');
    box(c, 4 - st, -4, 12, 4, 1.6, '#f3c4b2');
    const drill = (x, y, a, k) => {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      box(c, -4, -6 * k, 7, 12 * k, 2, '#59617f');
      poly(c, [3, -6 * k, 21 * k, 0, 3, 6 * k], '#d9dfec');
      c.strokeStyle = '#7a86a8';
      c.lineWidth = 1.3;
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const q = ((i / 4 + spin * 0.16) % 1);
        const px = 3 + q * 17 * k;
        const r = 6 * k * (1 - q);
        c.moveTo(px - 1, -r);
        c.lineTo(px + 2, r);
      }
      c.stroke();
      c.restore();
    };
    const up = e.mode === 'burst' || e.mode === 'rocks';
    drill(-13, -18, up ? -1.9 : rush ? 0.1 : 2.3, 0.9);
    ellipse(c, 0, -17, 17, 14.5, '#7d5740');
    ellipse(c, 4, -12, 11, 9, '#b98a68', null);
    // 顔
    ellipse(c, 10, -21, 8, 6, '#caa080');
    disc(c, 17.5, -22, 3.4, '#ff8a9a');
    if (e.mode === 'calm') {
      // 届いたメガネ
      for (const x of [5, 13]) { disc(c, x, -26, 4.4, '#dff6ff'); disc(c, x + 1, -26, 1.8, INK, null); }
      limb(c, [9, -26, 9.4, -26], 1, INK, INK);
    } else {
      for (const x of [5, 12]) limb(c, [x - 2.4, -26, x + 2.4, -25.4], 1.3, INK, INK);
      limb(c, [1, -29.5, 8, -28], 1.6, '#4f3626');
    }
    for (const y of [-19, -16.5]) limb(c, [14, y, 21, y + 1.4], 0.6, INK, INK);
    // ヘルメット
    c.fillStyle = '#ffd640';
    c.strokeStyle = INK;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(1, -28, 13, Math.PI, 0);
    c.closePath();
    c.fill();
    c.stroke();
    limb(c, [-13, -28, 18, -28], 2.6, '#e0a53a');
    disc(c, 10, -34, 3.6, '#fffbe0');
    glow(c, 14, -34, 14, '#fff3a0', 0.6);
    drill(14, up ? -18 : -9, up ? -1.3 : rush ? 0 : e.mode === 'missile' ? 0 : 0.5, 1);
  },

  clock(c, e) {
    // 文字盤の胴、鳩時計の屋根、振り子の足
    const swing = e.mode === 'swing' && e.mt > 44;
    const air = !e.grounded;
    const dash = e.mode === 'warp' && e.mt > 82;
    if (swing) {
      c.strokeStyle = '#e0b04a';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, -46);
      c.lineTo(-e.vx * 6 * e.face, -190);
      c.stroke();
    }
    if (dash) c.rotate(0.3);
    const p = Math.sin(e.t * 0.09) * (air ? 0.5 : 0.16);
    for (const [s, col] of [[-1, '#6e4a26'], [1, '#8d5f30']]) {
      const fx = s * 5 + (air ? -4 : 0) + p * 6 * s;
      limb(c, [s * 4, -14, fx, -3], 2.4, '#e0b04a');
      ellipse(c, fx + 1, -2, 5, 2.6, col);
    }
    const spin = e.mode === 'hands' ? e.t * 0.3 : e.mode === 'calm' ? -TAU / 4 : e.t * 0.04;
    const blade = (x, y, a, len, col) => {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      poly(c, [0, -1.6, len * 0.7, -3, len, 0, len * 0.7, 3, 0, 1.6], col);
      c.restore();
    };
    const arms = dash ? [0.1, 0.25] : e.mode === 'hands' ? [-1, -2.1] : e.mode === 'gears' ? [-0.6, 2.4] : [0.9, 2.2];
    limb(c, [-9, -24, -15, -19], 2.8, '#5c3d20');
    blade(-15, -19, arms[1], 15, '#c9d3ea');
    box(c, -11, -34, 22, 23, 3, '#8d5f30');
    box(c, -9, -32, 18, 19, 2, '#6e4a26', null);
    disc(c, 1, -22.5, 9.6, '#fff6dc');
    c.fillStyle = INK;
    for (let i = 0; i < 12; i++) c.fillRect(1 + Math.cos((i / 12) * TAU) * 7.7 - 0.6, -22.5 + Math.sin((i / 12) * TAU) * 7.7 - 0.6, 1.3, 1.3);
    for (const [a, l, w] of [[spin, 6.6, 1.1], [spin * 0.31 - 1, 4.4, 1.6]]) {
      c.strokeStyle = '#8a2a4a';
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(1, -22.5);
      c.lineTo(1 + Math.cos(a) * l, -22.5 + Math.sin(a) * l);
      c.stroke();
    }
    // 頭(屋根と、のぞく目)
    box(c, -7, -43, 15, 10, 2, '#a06e3a');
    c.fillStyle = '#2a1a24';
    c.beginPath();
    c.arc(2, -37.5, 4.6, Math.PI, 0);
    c.rect(-2.6, -37.5, 9.2, 4);
    c.fill();
    if (e.mode === 'calm') eye(c, e, 2.4, -37, 3, INK, '#ffffff');
    else { disc(c, 3, -37, 2.2, '#ff5a7a', null); glow(c, 3, -37, 7, '#ff5a7a', 0.7); }
    poly(c, [-11, -41, 1, -52, 13, -41, 10.6, -39.6, 1, -48, -8.6, -39.6], '#4a6fc4');
    disc(c, 1, -52, 2, '#ffd640');
    limb(c, [10, -25, 16, -20], 2.8, '#7a5230');
    blade(16, -20, arms[0], 20, '#f3f6fc');
  },

  bolt(c, e) {
    // とさかがイコライザーのギタリスト
    const beat = Math.abs(Math.sin(e.t * 0.14));
    const slide = e.mode === 'slide' && e.mt > 36;
    const play = ['riff', 'beat', 'intro'].includes(e.mode);
    const air = !e.grounded;
    c.translate(0, slide ? 0 : beat * 1.2);
    if (slide) c.rotate(-0.5);
    const l1 = slide ? [14, -2] : air ? [-5, -4] : [-7, 0];
    const l2 = slide ? [10, 1] : air ? [7, -7] : [7, 0];
    for (const [ft, col, x] of [[l1, '#2b2450', -2], [l2, '#3c3270', 2.4]]) {
      const k = joint(x, -16, ft[0], ft[1] - 2, 8.6, 8.6, -1);
      limb(c, [x, -16, ...k, ft[0], ft[1] - 3], 3.8, col);
      poly(c, [ft[0] - 4, ft[1] - 4, ft[0] + 3, ft[1] - 4, ft[0] + 8, ft[1], ft[0] - 4, ft[1]], '#ff4fc0');
    }
    limb(c, [-5, -28, -11, -22, -6, -17], 3, '#2b2450');
    // スピーカーの胴
    poly(c, [-8, -31, 8, -31, 6, -15, -6, -15], '#3c3270');
    disc(c, 1, -23, 6 + beat * 0.8, '#8a93b0');
    disc(c, 1, -23, 3.2 + beat * 0.6, '#ffe14b');
    glow(c, 1, -23, 12, '#ffe14b', 0.3 + beat * 0.4);
    // 頭
    const cols = ['#4be3ff', '#8dff9a', '#ffe14b', '#ff9b3d', '#ff4fc0'];
    for (let i = 0; i < 5; i++) {
      const h = 6 + 8 * Math.abs(Math.sin(e.t * 0.17 + i * 1.3)) * (e.mode === 'calm' ? 0.3 : 1);
      box(c, -6 + i * 2.9, -43 - h, 2.6, h + 3, 0.6, cols[i], INK, 0.6);
    }
    box(c, -6, -43, 14, 11.5, 4, '#f3f6fc');
    if (e.mode === 'calm') {
      eye(c, e, 4, -38, 2.6, INK);
      // 届いたヘッドホン
      c.strokeStyle = '#ff4fc0';
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(1, -38, 9, Math.PI, 0);
      c.stroke();
      box(c, -4, -41, 6, 9, 2.4, '#ff4fc0');
    } else {
      poly(c, [-1, -40.5, 9.4, -40.5, 8.4, -36, 0.4, -36], '#15102e');
      poly(c, [1, -39.6, 5, -39.6, 3, -37, 1, -37], '#4be3ff', null);
    }
    limb(c, [3, -33.6, 7, -33.8], 1, INK, INK);
    // ギター(稲妻の形)
    c.save();
    c.translate(6, -19);
    c.rotate(play ? -0.5 + beat * 0.14 : slide ? 0.3 : -0.28);
    limb(c, [2, 0, 21, 0], 2, '#8d5f30');
    box(c, 20, -2.4, 6, 4.8, 1, '#ffe14b');
    poly(c, [-10, -7, 0, -5, -2, -1, 7, -3, 5, 6, -4, 5, -3, 2, -11, 5], '#ff4fc0');
    limb(c, [-5, 0, 19, 0], 0.5, '#ffffff', '#ffffff55');
    c.restore();
    limb(c, [6, -28, 13, -23, play ? 4 + beat * 3 : 6, -18 + beat * 2], 3, '#3c3270');
    disc(c, play ? 4 + beat * 3 : 6, -18 + beat * 2, 2.4, '#f3f6fc');
    if (e.mode === 'sparks' && e.mt < 44) glow(c, 0, -26, 30, '#ffe14b', 0.6);
  },

  aqua(c, e) {
    // 蛇口の頭をもつタツノオトシゴ
    const s = Math.sin(e.t * 0.08);
    const swim = e.mode === 'swim';
    const jet = e.mode === 'jet' || e.mode === 'tide';
    c.translate(0, e.grounded ? 0 : s * 1.5);
    if (swim) c.rotate(0.35);
    // 尾
    c.lineCap = 'round';
    for (const [w, col] of [[9, INK], [7.2, '#2f7fd0']]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(-1, -17);
      c.quadraticCurveTo(-9 + s, -7, 0, -4);
      c.quadraticCurveTo(9, -2.6, 7, -8);
      c.stroke();
    }
    // 背びれ
    poly(c, [-7, -31, -19 + s * 2, -30, -15, -25, -20 + s * 2, -21, -12, -18, -7, -15], '#9ff0e0');
    ellipse(c, 0, -22, 9.5, 12, '#4b9bff');
    ellipse(c, 2.6, -21, 6, 9.6, '#dff4ff', null);
    c.strokeStyle = '#7fb8ea';
    c.lineWidth = 1;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-2, -28 + i * 4.4); c.lineTo(8, -27.4 + i * 4.4); c.stroke(); }
    const hand = jet ? [15, -24] : e.mode === 'bubbles' ? [12, -32 + s * 2] : [10, -17 + s];
    limb(c, [5, -27, 11, -22, ...hand], 2.8, '#2f7fd0');
    disc(c, ...hand, 2.6, '#9ff0e0');
    // 頭は蛇口
    disc(c, 1, -38, 7.6, '#4b9bff');
    box(c, 5, -41, 12, 7, 2, '#c9d3ea');
    box(c, 13, -41, 6, 11, 2, '#aab6d2');
    limb(c, [1, -45, 1, -49], 2.4, '#c9d3ea');
    c.save();
    c.translate(1, -50);
    c.rotate(e.mode === 'calm' ? 0 : e.t * 0.1);
    limb(c, [-7, 0, 7, 0], 3, '#e8555e');
    c.restore();
    disc(c, 1, -50, 1.8, '#ffd640', INK, 0.6);
    eye(c, e, 1.6, -38.6, 3, '#123a78');
    if (e.mode !== 'calm') {
      for (let i = 0; i < 3; i++) {
        const k = (e.t * 0.035 + i / 3) % 1;
        c.globalAlpha *= 0.85;
        ellipse(c, 16, -29 + k * 27, 1.3, 2.3, '#9be8ff', null);
      }
    }
    if (jet) glow(c, 17, -26, 15, '#9be8ff', 0.7);
  },

  intro(c, e) {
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
  final(c, e) {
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
  },};

/** ステージ選択などに使う、止まった姿 */
export const stillBoss = (kind, t = 20, mode = 'idle') => ({ kind, boss: true, mode, mt: 99, t, x: 0, y: 0, vx: 0, vy: 0, face: 1, grounded: true, hp: 1, maxHp: 1 });
