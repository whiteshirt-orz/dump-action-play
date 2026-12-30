// 遠景。ゾーンごとの空と、奥行きの違う層を横に繰り返して描く。
import { hash, glow, TAU } from './draw.js';

export const THEMES = {
  harbor: {
    sky: ['#121a35', '#27395f', '#7a5a78', '#e58a5c'], deep: '#121a2e', base: '#2b3a5c', panel: '#334569', line: '#1a2540', edge: '#5fd0c5', edgeHi: '#c6fff4', bolt: '#4a5f8a',
  },
  factory: {
    sky: ['#1b0f16', '#34191d', '#5a2a20', '#8a4522'], deep: '#1a1118', base: '#4a3034', panel: '#583a3b', line: '#2a1a20', edge: '#ffa63d', edgeHi: '#ffe0a0', bolt: '#7d5247',
  },
  shaft: {
    sky: ['#071b26', '#0b2a36', '#0f3b45', '#125055'], deep: '#0a1720', base: '#25404f', panel: '#2d4d5d', line: '#12242f', edge: '#4be3ff', edgeHi: '#d2f9ff', bolt: '#43697a',
  },
  sky: {
    sky: ['#0d0b2a', '#251d56', '#51398a', '#9a63a8'], deep: '#1b1838', base: '#5b5590', panel: '#69639f', line: '#322d5c', edge: '#ffd873', edgeHi: '#fff6d2', bolt: '#8b85c2',
  },
};

const strip = (w, h, scale, paint) => {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * scale);
  cv.height = Math.ceil(h * scale);
  const c = cv.getContext('2d');
  c.scale(scale, scale);
  paint(c, w, h);
  return { cv, w, h };
};

/** 端がつながるように、同じ図形を左右にも描く */
const wrap = (w, fn) => { for (const o of [-w, 0, w]) fn(o); };

function city(seed, color, light, minH, maxH) {
  return (c, w, h) => {
    let x = 0;
    for (let i = 0; x < w; i++) {
      const bw = 18 + hash(i, seed) * 26;
      const bh = minH + hash(i, seed + 1) * (maxH - minH);
      const ww = Math.min(bw, w - x);
      c.fillStyle = color;
      c.fillRect(x, h - bh, ww, bh);
      if (hash(i, seed + 2) > 0.6) c.fillRect(x + ww / 2 - 1, h - bh - 14, 2, 14);
      if (hash(i, seed + 3) > 0.55) {
        c.beginPath();
        c.moveTo(x, h - bh);
        c.lineTo(x + ww, h - bh - 9);
        c.lineTo(x + ww, h - bh);
        c.fill();
      }
      c.fillStyle = light;
      for (let yy = h - bh + 7; yy < h - 8; yy += 8) {
        for (let xx = x + 4; xx < x + ww - 5; xx += 6) if (hash(xx * 7 + seed, yy | 0) > 0.72) c.fillRect(xx, yy, 2.4, 3);
      }
      x += bw + 1;
    }
  };
}

function clouds(seed, colors, count, rMin, rMax) {
  return (c, w, h) => {
    for (let i = 0; i < count; i++) {
      const x = hash(i, seed) * w;
      const r = rMin + hash(i, seed + 1) * (rMax - rMin);
      const y = h - r * 0.4 + hash(i, seed + 2) * 14;
      for (const [k, col] of colors.entries()) wrap(w, (o) => {
        c.fillStyle = col;
        c.beginPath();
        c.arc(x + o, y + k * 5, r, 0, TAU);
        c.fill();
      });
    }
  };
}

function machines(color, hi, seed) {
  return (c, w, h) => {
    c.fillStyle = color;
    for (let x = 0; x < w; x += 64) {
      const k = hash(x, seed);
      c.fillRect(x + 6, 0, 9, h);
      c.fillRect(x + 4, h * 0.3 + k * 30, 13, 6);
      c.fillRect(x, h * 0.25 + k * 60, 64, 7);
      c.beginPath();
      c.roundRect(x + 24, h - 50 - k * 50, 32, 120, 8);
      c.fill();
      c.fillStyle = hi;
      c.fillRect(x + 8, 0, 1.6, h);
      c.fillRect(x, h * 0.25 + k * 60 + 1, 64, 1.4);
      c.fillRect(x + 29, h - 40 - k * 50, 22, 4);
      c.fillRect(x + 29, h - 32 - k * 50, 22, 4);
      c.fillStyle = color;
    }
  };
}

function conduits(c, w, h) {
  for (let x = 0; x < w; x += 48) {
    c.fillStyle = '#0c2f3b';
    c.fillRect(x + 8, 0, 22, h);
    c.fillStyle = '#17576588';
    c.fillRect(x + 17, 0, 3, h);
    c.fillStyle = '#4be3ff';
    for (let y = (x * 7) % 40; y < h; y += 40) c.fillRect(x + 17, y, 3, 9);
  }
}

export class Backdrop {
  constructor(scale) {
    const s = Math.min(scale, 3);
    this.layers = {
      harbor: [
        { p: 0.08, y: 118, ...strip(480, 70, s, city(11, '#3a3f68', '#f6b57a66', 18, 58)) },
        { p: 0.2, y: 128, ...strip(560, 70, s, city(29, '#222c50', '#ffd07a99', 14, 66)) },
        { p: 0.42, y: 156, ...strip(600, 80, s, city(47, '#161f3d', '#7ff0e055', 10, 44)) },
      ],
      factory: [
        { p: 0.12, y: 0, ...strip(512, 240, s, machines('#3a1d20', '#6b3323', 5)) },
        { p: 0.34, y: 0, ...strip(640, 240, s, machines('#26141a', '#4d2620', 9)) },
      ],
      shaft: [{ p: 0.25, y: 0, ...strip(480, 240, s, conduits) }],
      sky: [
        { p: 0.05, y: 110, ...strip(600, 110, s, clouds(3, ['#7d5aa8', '#5f4292'], 16, 14, 34)) },
        { p: 0.14, y: 140, ...strip(640, 110, s, clouds(17, ['#a47bc4', '#6b4b9e'], 18, 16, 36)) },
        { p: 0.34, y: 176, ...strip(700, 90, s, clouds(31, ['#c9a5dc', '#8160b0'], 20, 14, 30)) },
      ],
    };
  }

  draw(c, id, vw, vh, camX, camY, time, dawn) {
    const th = THEMES[id];
    const g = c.createLinearGradient(0, 0, 0, vh);
    th.sky.forEach((col, i) => g.addColorStop(i / (th.sky.length - 1), col));
    c.fillStyle = g;
    c.fillRect(0, 0, vw, vh);

    if (id === 'sky') {
      if (dawn > 0) {
        const d = c.createLinearGradient(0, 0, 0, vh);
        d.addColorStop(0, '#5fb4ea');
        d.addColorStop(0.55, '#ffd9a8');
        d.addColorStop(1, '#ff9f7a');
        c.globalAlpha = dawn;
        c.fillStyle = d;
        c.fillRect(0, 0, vw, vh);
        c.globalAlpha = 1;
        glow(c, vw * 0.7, vh * 0.62, 120 * dawn, '#ffe9a8', dawn);
      }
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 60; i++) {
        c.globalAlpha = (0.35 + 0.35 * Math.sin(time * 0.03 + i)) * (1 - dawn);
        c.fillRect(hash(i, 1) * vw, hash(i, 2) * vh * 0.6, 1, 1);
      }
      c.globalAlpha = 1 - dawn;
      glow(c, vw * 0.76, 48, 62, '#cdbcff', 0.55);
      c.fillStyle = '#f3ecff';
      c.beginPath();
      c.arc(vw * 0.76, 48, 19, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
    } else if (id === 'harbor') {
      // 遠くにそびえる塔
      const tx = vw * 0.72 - camX * 0.03;
      c.fillStyle = '#2f3560';
      c.beginPath();
      c.moveTo(tx - 16, 216);
      c.lineTo(tx - 6, 34);
      c.lineTo(tx, 14);
      c.lineTo(tx + 6, 34);
      c.lineTo(tx + 16, 216);
      c.fill();
      glow(c, tx, 26, 26 + Math.sin(time * 0.05) * 5, '#b98cff', 0.9);
    } else if (id === 'factory') {
      glow(c, vw * 0.3, vh * 0.95, 130 + Math.sin(time * 0.04) * 8, '#ff7a2e', 0.32);
      glow(c, vw * 0.85, vh, 110, '#ff5a2e', 0.26);
    }

    for (const l of this.layers[id]) {
      const oy = l.y + (id === 'shaft' ? 0 : (vh - 216) * 0.7);
      const h = l.y === 0 ? vh : l.h;
      const drift = id === 'sky' ? time * l.p * 0.5 : 0;
      let x = -((camX * l.p + drift) % l.w);
      for (; x < vw; x += l.w) c.drawImage(l.cv, x, oy, l.w, h);
    }
    if (id === 'harbor') {
      c.fillStyle = '#161f3d';
      c.fillRect(0, vh - 24, vw, 24);
    } else if (id === 'shaft') {
      c.fillStyle = '#4be3ff';
      for (let i = 0; i < 14; i++) {
        c.globalAlpha = 0.25;
        c.fillRect(hash(i, 9) * vw, vh - ((time * (0.6 + hash(i, 8)) + hash(i, 7) * 300 - camY * 0.5) % (vh + 40) + vh + 40) % (vh + 40), 1.2, 9);
      }
      c.globalAlpha = 1;
    } else if (id === 'factory') this.gears(c, vw, camX, time);
  }

  gears(c, vw, camX, time) {
    for (let i = 0; i < 4; i++) {
      const x = ((((i * 190 - camX * 0.22) % 760) + 760) % 760) - 60;
      if (x > vw + 60) continue;
      c.save();
      c.translate(x, 70 + (i % 2) * 70);
      c.rotate(time * 0.006 * (i % 2 ? 1 : -1));
      c.fillStyle = '#4a2622';
      const r = 26 + (i % 3) * 8;
      for (let k = 0; k < 10; k++) {
        c.rotate(TAU / 10);
        c.fillRect(-4, -r - 6, 8, 10);
      }
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.arc(0, 0, r * 0.45, 0, TAU, true);
      c.fill();
      c.restore();
    }
  }
}
