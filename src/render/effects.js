// 弾、特殊武器、仕掛け、荷物の絵
import { WEAPONS } from '../core/weapons.js';
import { jetBox, jetState, pendulumAt } from '../core/gimmicks.js';
import { box, disc, glow, limb, poly, INK, TAU } from './draw.js';

const spinning = (c, x, y, a, fn) => {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  fn();
  c.restore();
};

const star = (c, n, r0, r1, fill, ink = INK) => {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU;
    const r = i % 2 ? r1 : r0;
    pts.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  poly(c, pts, fill, ink);
};

export const cog = (c, r, teeth, fill, hole = INK) => {
  c.fillStyle = fill;
  c.strokeStyle = INK;
  c.lineWidth = 0.9;
  for (let i = 0; i < teeth; i++) {
    c.rotate(TAU / teeth);
    c.beginPath();
    c.rect(-r * 0.2, -r * 1.22, r * 0.4, r * 0.5);
    c.fill();
    c.stroke();
  }
  disc(c, 0, 0, r, fill);
  disc(c, 0, 0, r * 0.36, hole, null);
};

function drillShape(c, t, len, r) {
  box(c, -len * 0.5, -r * 0.8, len * 0.3, r * 1.6, 1.5, '#59617f');
  poly(c, [-len * 0.2, -r, len * 0.55, 0, -len * 0.2, r], '#ffd98a');
  c.strokeStyle = '#a8742a';
  c.lineWidth = 1.2;
  c.beginPath();
  for (let i = 0; i < 3; i++) {
    const q = (i / 3 + t * 0.12) % 1;
    const x = -len * 0.2 + q * len * 0.66;
    c.moveTo(x - 1, -r * (1 - q));
    c.lineTo(x + 2, r * (1 - q));
  }
  c.stroke();
}

const flameShape = (c, t, w, h, out, inn) => {
  const f = Math.sin(t * 0.7) * 1.6;
  poly(c, [-w, 0, -w * 0.8, -h * 0.5, -w * 0.3, -h * 0.36, f, -h, w * 0.4, -h * 0.42, w * 0.9, -h * 0.62 - f, w, 0], out, null);
  poly(c, [-w * 0.55, 0, -w * 0.2, -h * 0.34, f * 0.5, -h * 0.6, w * 0.5, -h * 0.3, w * 0.55, 0], inn, null);
};

const ART = {
  snow(c, b) { disc(c, 0, 0, 6.4, '#ffffff', '#6fa8c8', 1); disc(c, -1.5, 1.6, 3.4, '#d6ecf6', null); },
  stone(c, b) { c.rotate(b.t * 0.12); poly(c, [-6, -2, -2, -6, 5, -4, 6, 3, 1, 6, -5, 4], '#a9805a'); },
  nut(c, b) { c.rotate(b.t * 0.12); cog(c, 5, 6, '#c9d3ea'); },
  icicle(c, b) {
    const s = b.wait > 0 ? Math.sin(b.t * 1.6) * 1 : 0;
    poly(c, [-5 + s, -11, 5 + s, -11, 2 + s, 2, s, 12, -2 + s, 2], '#bdeefb', '#3f8fbd', 1);
    poly(c, [-2.5 + s, -10, s, -10, -0.4 + s, 6], '#ffffff', null);
  },
  rock(c, b) {
    if (b.wait > 0) c.translate(Math.sin(b.t * 1.5), 0);
    else c.rotate(b.t * 0.04);
    poly(c, [-9, -3, -5, -8, 3, -9, 9, -4, 8, 5, 2, 8, -7, 6], '#9a7350');
    poly(c, [-5, -6, 2, -7, 5, -3, -2, -2], '#cfa678', null);
  },
  shard(c, b) { c.rotate(Math.atan2(b.vy, b.vx)); glow(c, 0, 0, 12, '#9be8ff', 0.7); poly(c, [-7, 0, -2, -3.6, 8, 0, -2, 3.6], '#dffaff', '#3f8fbd', 1); },
  bread(c, b) {
    const k = b.landed && b.t - b.landed < 6 ? 0.8 : 1;
    c.scale(1 / k, k);
    c.fillStyle = '#d98a3a';
    c.strokeStyle = INK;
    c.lineWidth = 0.9;
    c.beginPath();
    c.ellipse(0, 0, 8.4, 6.4, 0, 0, TAU);
    c.fill();
    c.stroke();
    for (const x of [-3.6, 0, 3.6]) limb(c, [x - 1, -3.4, x + 1, 0.4], 1.1, '#ffe0a0', '#ffe0a055');
    glow(c, 0, 0, 13, '#ff8a2e', 0.5);
  },
  fire(c, b) { c.translate(0, 10); glow(c, 0, -9, 22, '#ff7b2e', 0.8); flameShape(c, b.t, 9, 26, '#ff6a2a', '#ffe066'); },
  flame(c, b) {
    const k = b.t / b.life;
    glow(c, 0, 0, 12 + k * 12, '#ff7b2e', 0.9 * (1 - k * 0.6));
    c.globalAlpha *= 1 - k * 0.7;
    disc(c, 0, 0, 5 + k * 5, k < 0.4 ? '#ffe066' : '#ff8a2e', null);
  },
  note(c, b) {
    glow(c, 0, 0, 16, '#ff4fc0', 0.8);
    const s = Math.sin(b.t * 0.3) * 1.2;
    disc(c, -3, 4 + s * 0.3, 3.4, '#ffffff', '#b0186e', 1.2);
    limb(c, [0, 4, 0.4, -7, 6, -5 + s], 1.8, '#ffffff', '#b0186e');
  },
  spark(c, b) { glow(c, 0, 0, 18, '#ffe14b', 0.9); c.rotate(b.t * 0.3); star(c, 4, 8.4, 2.8, '#fffbe0', '#c98a00'); },
  cutter(c, b) {
    c.rotate(b.t * 0.45);
    glow(c, 0, 0, 16, '#7ef0b2', 0.7);
    for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); poly(c, [0, 0, 3, -6, 11, -5, 7, 1], i % 2 ? '#dffcea' : '#8ff0c0', '#1b6b4e', 0.9); }
    disc(c, 0, 0, 2.2, '#ffd640');
  },
  feather(c, b) { c.scale(Math.sign(b.vx), 1); poly(c, [-9, 0, -4, -3.4, 5, -2.4, 10, 0, 5, 2.4, -4, 3.4], '#8ff0c0', '#1b6b4e', 0.9); limb(c, [-9, 0, 8, 0], 0.6, '#ffffff', '#ffffff88'); },
  twister(c, b) {
    c.translate(0, 17);
    for (let i = 0; i < 6; i++) {
      const y = -i * 6.4 - 2;
      const r = 3 + i * 2.2;
      c.strokeStyle = i % 2 ? '#ffffffd0' : '#8ff0c0d0';
      c.lineWidth = 2.6;
      c.beginPath();
      c.ellipse(Math.sin(b.t * 0.3 + i) * 2, y, r, 3, 0, b.t * 0.5 + i, b.t * 0.5 + i + 4.6);
      c.stroke();
    }
  },
  seed(c, b) { c.rotate(b.t * 0.2); poly(c, [-6, 0, -1, -4.4, 6, 0, -1, 4.4], '#8d5f30'); disc(c, -1, -1, 1.4, '#e0b070', null); },
  petal(c, b) { c.rotate(b.t * 0.12); c.fillStyle = '#ff9ac8'; c.strokeStyle = '#a02a5c'; c.lineWidth = 0.9; c.beginPath(); c.ellipse(0, 0, 6.4, 3.8, 0, 0, TAU); c.fill(); c.stroke(); },
  bubble(c, b) {
    const k = Math.sin(b.t * 0.12) * 0.6;
    c.fillStyle = '#9be8ff66';
    c.strokeStyle = '#e8fbff';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(0, 0, 8.6 + k, 8.6 - k, 0, 0, TAU);
    c.fill();
    c.stroke();
    disc(c, -3, -3.4, 1.9, '#ffffff', null);
  },
  tide(c, b) {
    const d = Math.sign(b.vx);
    c.scale(d, 1);
    c.translate(0, 14);
    c.fillStyle = '#2f7fd0';
    c.strokeStyle = '#e8fbff';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-20, 0);
    c.quadraticCurveTo(-6, -10, -2, -30);
    c.quadraticCurveTo(10, -34, 13, -22);
    c.quadraticCurveTo(4, -22, 10, 0);
    c.closePath();
    c.fill();
    c.stroke();
    for (let i = 0; i < 4; i++) disc(c, 10 - i * 4, -24 - Math.sin(b.t * 0.4 + i) * 2 - i * 2, 2.2, '#ffffff', null);
  },
  missile(c, b) { c.scale(Math.sign(b.vx), 1); glow(c, -12, 0, 10, '#ff8a2e', 0.9); drillShape(c, b.t, 24, 6); },
  gear(c, b) { c.rotate(b.x * 0.1); cog(c, 8.4, 8, '#e0b04a'); },
  hand(c, b) { c.rotate(Math.atan2(b.vy, b.vx)); glow(c, 0, 0, 12, '#d9a8ff', 0.6); poly(c, [-8, -1.4, 3, -3, 9, 0, 3, 3, -8, 1.4], '#ffffff', '#6b3a9a', 1); },
  ember(c, b) { glow(c, 0, 0, 20, '#ff7b2e', 0.9); disc(c, 0, 0, 6, '#ff8a2e', '#a8351a', 1); disc(c, 0, 0, 3, '#ffe9a0', null); },
  boulder(c, b) {
    c.rotate(b.x / 12);
    poly(c, [-12, -3, -8, -9, 0, -12, 8, -9, 12, -1, 9, 8, 1, 12, -8, 9], '#8a6244');
    poly(c, [-8, -6, -1, -10, 5, -7, -2, -3], '#b98a62', null);
    limb(c, [-4, 2, 2, 5, 7, 2], 1, '#4f3823', '#4f382355');
  },
  toast(c, b) { c.rotate(b.t * 0.16); box(c, -5, -5.5, 10, 11, 2.6, '#e7b878', '#8a5a30', 1.3); disc(c, 0, 0.4, 2.3, '#fff0c0', null); },
  spine(c, b) { c.rotate(Math.atan2(b.vy, b.vx)); poly(c, [-6, -2, 7, 0, -6, 2], '#fff3d6', '#8a5a1a', 0.9); },
};

/** 種類に合う絵があれば描いて true を返す */
export function drawBullet(c, b) {
  const fn = ART[b.kind];
  if (!fn) return false;
  c.save();
  c.translate(b.x + b.w / 2, b.y + b.h / 2);
  fn(c, b);
  c.restore();
  return true;
}

// ── 特殊武器 ──
const SHOT = {
  heat(c, s) {
    c.translate(0, s.climb ? 0 : 9);
    if (s.climb) c.rotate(-s.dir * 1.57);
    glow(c, 0, -8, 24, '#ff7b2e', 0.9);
    flameShape(c, s.t, 11, 26, '#ff6a2a', '#ffe880');
  },
  ice(c, s) { ART.shard(c, s); },
  wind(c, s) { ART.cutter(c, s); },
  seed(c, s) { c.rotate(s.t * 0.3); disc(c, 0, 0, 5.4, '#8ed15a'); poly(c, [-2, -5, 1, -10, 4, -5], '#4fae4a'); },
  bush(c, s) {
    const k = Math.min(1, s.t / 10) * (s.t > s.life - 24 && s.t % 6 < 3 ? 0.5 : 1);
    c.translate(0, 9);
    for (let i = -3; i <= 3; i++) {
      const h = (20 - Math.abs(i) * 3.4) * k;
      poly(c, [i * 4.4 - 3, 0, i * 5.4, -h, i * 4.4 + 3, 0], i % 2 ? '#4fae4a' : '#9fdc4a');
    }
  },
  drill(c, s) { c.scale(Math.sign(s.vx) || 1, 1); glow(c, -12, 0, 12, '#ffb04a', 0.9); drillShape(c, s.t, 26, 6.6); },
  clock(c, s) {
    const r = s.r ?? 14;
    const k = 1 - s.t / s.life;
    c.globalAlpha *= k;
    c.strokeStyle = '#d9a8ff';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + s.t * 0.02;
      c.beginPath();
      c.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      c.stroke();
    }
    limb(c, [0, 0, Math.cos(s.t * 0.3) * r * 0.7, Math.sin(s.t * 0.3) * r * 0.7], 1.2, '#ffffff', '#d9a8ff55');
  },
  bolt(c, s) {
    glow(c, 0, 0, 20, '#ffe14b', 0.9);
    c.rotate(Math.atan2(s.vy, s.vx));
    const j = Math.sin(s.t * 1.9) * 3;
    limb(c, [-18, -j, -11, j, -5, -j, 1, j * 0.6, 7, 0], 2.6, '#fffbe0', '#e0a000');
    star(c, 4, 7, 2.6, '#ffffff', '#e0a000');
  },
  aqua(c, s) { if (s.orbit && s.t > s.life - 50 && s.t % 8 < 4) c.globalAlpha *= 0.4; c.scale(0.9, 0.9); ART.bubble(c, s); glow(c, 0, 0, 12, '#4b9bff', 0.5); },
};

export function drawWeaponShot(c, s) {
  c.save();
  c.translate(s.x + s.w / 2, s.y + s.h / 2);
  SHOT[s.kind](c, s);
  c.restore();
}

/** 武器のしるし。表示やボタンに使う */
export function weaponIcon(c, id, x, y, r) {
  c.save();
  c.translate(x, y);
  c.scale(r / 10, r / 10);
  box(c, -10, -10, 20, 20, 5, '#1b2140', WEAPONS[id].color, 1.6);
  c.beginPath();
  c.roundRect(-9, -9, 18, 18, 4);
  c.clip();
  if (id === 'buster') { glow(c, 0, 0, 14, '#4be3ff', 0.8); box(c, -6, -3, 12, 6, 3, '#eafcff', '#18a9c9', 1.2); } else if (id === 'clock') {
    disc(c, 0, 0, 7, '#fff6dc', '#8a4ac0', 1.4);
    limb(c, [0, 0, 0, -4.6], 1.2, INK, INK);
    limb(c, [0, 0, 3, 1.6], 1.2, INK, INK);
  } else {
    if (id === 'heat') c.translate(0, 0);
    c.scale(0.72, 0.72);
    SHOT[id](c, { t: 6, life: 99, vx: 1, vy: id === 'bolt' ? -0.4 : 0, dir: 1, w: 0, h: 0, x: 0 });
  }
  c.restore();
}

// ── 仕掛け ──
export function drawGimmick(c, g, time) {
  if (g.type === 'jet') {
    const state = jetState(g, time);
    const d = g.dir === 'up' ? -1 : 1;
    box(c, g.x - 8, g.dir === 'up' ? g.y - 3 : g.y, 16, 3, 1, '#39426a');
    box(c, g.x - 5, g.dir === 'up' ? g.y - 6 : g.y + 3, 10, 3, 1, g.look === 'spark' ? '#ffe14b' : g.look === 'steam' ? '#c9d3ea' : '#ff8a2e');
    if (state === 'warn') {
      const k = Math.sin(time * 0.8) * 2;
      if (g.look === 'spark') { glow(c, g.x, g.y + d * 10, 12 + k, '#ffe14b', 0.9); star2(c, g.x, g.y + d * 9, 4 + k * 0.5); } else {
        glow(c, g.x, g.y + d * 9, 11 + k, g.look === 'steam' ? '#ffffff' : '#ff8a2e', 0.9);
        disc(c, g.x + k * 0.5, g.y + d * 10, 2.6, g.look === 'steam' ? '#ffffff' : '#ffe066', null);
      }
    }
    if (state !== 'on') return;
    const b = jetBox(g);
    if (g.look === 'spark') {
      glow(c, g.x, b.y + b.h / 2, 30, '#ffe14b', 0.5);
      for (const [w, col] of [[6, '#e0a000'], [2.4, '#fffbe0']]) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.lineJoin = 'round';
        c.beginPath();
        for (let i = 0; i <= 9; i++) c.lineTo(g.x + (i && i < 9 ? Math.sin(i * 7.7 + time * 1.7) * 5 : 0), b.y + (b.h * i) / 9);
        c.stroke();
      }
      disc(c, g.x, g.dir === 'up' ? b.y : b.y + b.h, 4, '#ffe14b');
      return;
    }
    const cols = g.look === 'steam' ? ['#ffffff', '#dfeaf2', '#c3d6e4'] : ['#fff0a0', '#ffb02e', '#ff5a1e'];
    glow(c, g.x, g.y + d * b.h * 0.4, b.h * 0.7, cols[2], 0.5);
    for (let i = 0; i < 14; i++) {
      const k = (i / 14 + time * 0.045) % 1;
      c.globalAlpha = (1 - k * 0.6) * (g.look === 'steam' ? 0.75 : 1);
      disc(c, g.x + Math.sin(i * 5 + time * 0.3) * (1 + k * 4), g.y + d * (k * b.h - 2), 3.4 + k * 5, cols[k < 0.25 ? 0 : k < 0.6 ? 1 : 2], null);
    }
    c.globalAlpha = 1;
  } else if (g.type === 'pendulum') {
    const p = pendulumAt(g, time);
    limb(c, [g.x, g.y, p.x, p.y], 2.2, '#e0b04a');
    disc(c, g.x, g.y, 4, '#8d5f30');
    disc(c, p.x, p.y, 12.5, '#e0b04a');
    disc(c, p.x, p.y, 8.6, '#fff0b8', '#8d5f30', 1);
    disc(c, p.x - 3, p.y - 3, 2.6, '#ffffff', null);
  } else if (g.type === 'icicle' && !(g.cool > 60)) {
    const k = g.cool > 0 ? 1 - g.cool / 60 : 1;
    poly(c, [g.x - 5 * k, g.y, g.x + 5 * k, g.y, g.x + 2 * k, g.y + 12 * k, g.x, g.y + 21 * k, g.x - 2 * k, g.y + 12 * k], '#bdeefb', '#3f8fbd', 1);
    poly(c, [g.x - 2.5 * k, g.y + 1, g.x, g.y + 1, g.x - 0.4, g.y + 15 * k], '#ffffff', null);
  }
}

function star2(c, x, y, r) { c.save(); c.translate(x, y); star(c, 4, r + 2, r * 0.3, '#fffbe0', '#e0a000'); c.restore(); }

/** 回る足場の軸と腕 */
export function drawHub(c, g, time, theme) {
  const wood = theme.startsWith('wind');
  c.save();
  c.translate(g.x, g.y);
  c.rotate((time / g.period) * TAU);
  for (let i = 0; i < g.n; i++) {
    c.rotate(TAU / g.n);
    limb(c, [0, 0, g.r, 0], wood ? 3 : 4, wood ? '#a87b47' : '#c9973e');
    if (wood) poly(c, [10, 2, g.r - 4, 2, g.r - 6, 13, 12, 9], '#fff6dcc0', '#a87b47', 0.8);
  }
  if (wood) disc(c, 0, 0, 7, '#8a6b47');
  else cog(c, 13, 10, '#e0b04a', '#5c3d20');
  c.restore();
}

/** 予告つきの攻撃範囲(雷は renderer.js) */
export function drawField(c, b) {
  const bottom = b.y + b.h;
  const mid = b.x + b.w / 2;
  if (b.t < b.warn) {
    const k = b.t / b.warn;
    if (b.kind === 'thorn') {
      poly(c, [mid - 6 * k, bottom, mid, bottom - 8 * k, mid + 6 * k, bottom], '#4fae4a');
      return;
    }
    c.fillStyle = `rgba(255,77,122,${0.1 + k * 0.16})`;
    c.fillRect(b.x, b.y, b.w, b.h);
    c.fillStyle = b.t % 10 < 5 ? '#ff4d7a' : '#ffd0dc';
    if (b.w > b.h) { c.fillRect(b.x, b.y, b.w, 1); c.fillRect(b.x, bottom - 1, b.w, 1); } else c.fillRect(b.x, bottom - 3, b.w, 3);
    return;
  }
  const t = b.t - b.warn;
  const grow = Math.min(1, t / 5) * Math.min(1, (b.end - b.t) / 5);
  if (b.kind === 'pillar') {
    glow(c, mid, bottom, 54, '#ff7b2e', 0.9);
    for (let i = 0; i < 16; i++) {
      const k = (i / 16 + t * 0.05) % 1;
      disc(c, mid + Math.sin(i * 4 + t * 0.4) * (b.w * 0.24), bottom - k * b.h * grow, (1 - k * 0.5) * b.w * 0.4, k < 0.3 ? '#fff0a0' : k < 0.65 ? '#ffb02e' : '#ff5a1e', null);
    }
  } else if (b.kind === 'vine') {
    const h = b.h * grow;
    for (const s of [-1, 1]) limb(c, [mid + s * 8, bottom, mid - s * 4, bottom - h * 0.4, mid + s * 4, bottom - h * 0.72, mid, bottom - h], 4.4, s < 0 ? '#3b8f3e' : '#4fae4a');
    for (let i = 1; i < 5; i++) poly(c, [mid, bottom - (h * i) / 5, mid + (i % 2 ? 11 : -11), bottom - (h * i) / 5 - 5, mid, bottom - (h * i) / 5 - 5], '#9fdc4a', INK, 0.7);
  } else if (b.kind === 'thorn') {
    const fade = b.end - b.t < 30 && b.t % 6 < 3 ? 0.5 : 1;
    for (let i = -2; i <= 2; i++) poly(c, [mid + i * 5 - 3, bottom, mid + i * 6, bottom - (15 - Math.abs(i) * 3) * fade, mid + i * 5 + 3, bottom], i % 2 ? '#3b8f3e' : '#7cc24a');
  } else if (b.kind === 'water') {
    const y = b.y + b.h / 2;
    const h = b.h * grow;
    c.fillStyle = '#2f7fd0';
    c.fillRect(b.x, y - h / 2, b.w, h);
    c.fillStyle = '#9be8ff';
    c.fillRect(b.x, y - h * 0.3, b.w, h * 0.5);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < b.w / 16; i++) c.fillRect(b.x + ((i * 37 + t * 11) % b.w), y - h * 0.3 + ((i * 5) % 7), 10, 1.5);
  }
}

/** 届ける荷物。open は 0(閉)から 1(開) */
export function drawParcel(c, x, y, open, t) {
  c.save();
  c.translate(x, y);
  if (open > 0) glow(c, 0, -10, 30 * open, '#ffe9a0', 0.9);
  box(c, -9, -13, 18, 13, 1.5, '#d6a25e');
  box(c, -2, -13, 4, 13, 0, '#f3e0b0', null);
  for (const d of [-1, 1]) {
    c.save();
    c.translate(d * 9, -13);
    c.rotate(d * open * 2.2);
    poly(c, [0, 0, -d * 9, 0, -d * 9, -2.4, 0, -2.4], '#b98444');
    c.restore();
  }
  if (!open) { poly(c, [0, -15, -6, -19, -5, -14], '#e8555e'); poly(c, [0, -15, 6, -19, 5, -14], '#e8555e'); }
  c.restore();
  if (open > 0) {
    for (let i = 0; i < 6; i++) {
      const k = (t * 0.02 + i / 6) % 1;
      glow(c, x + Math.sin(i * 2.3 + t * 0.03) * 14, y - 12 - k * 30, 4 * (1 - k), '#ffe9a0', 1);
    }
  }
}
