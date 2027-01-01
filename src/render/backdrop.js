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
  ice: {
    sky: ['#16355c', '#2f6a9a', '#8fc6df', '#e6f5f8'], deep: '#1c3a58', base: '#4a7fa6', panel: '#5790b6', line: '#244a6c', edge: '#f4fbff', edgeHi: '#ffffff', bolt: '#9fd0e6',
  },
  icecave: {
    sky: ['#0a1a38', '#12305a', '#1c5180', '#2f86ab'], deep: '#0c1c38', base: '#2b5f8c', panel: '#346c9b', line: '#143355', edge: '#bdeefb', edgeHi: '#ffffff', bolt: '#6fb7d8',
  },
  heat: {
    sky: ['#2a1026', '#6b1f2c', '#c04a2a', '#ffb04a'], deep: '#23121a', base: '#6b3a34', panel: '#7a443a', line: '#34191d', edge: '#ffd08a', edgeHi: '#fff0cf', bolt: '#a86a50',
  },
  oven: {
    sky: ['#1c0a0c', '#3c1210', '#76240f', '#d2571a'], deep: '#1f0e0e', base: '#7a3b28', panel: '#8a4630', line: '#3a1812', edge: '#ffa63d', edgeHi: '#ffe7a8', bolt: '#b06a45',
  },
  wind: {
    sky: ['#2f74c0', '#6bb0e2', '#bfe3ee', '#fdf3cf'], deep: '#2c3a2c', base: '#8a6b47', panel: '#96764f', line: '#4b3a28', edge: '#8ed15a', edgeHi: '#dcf7a0', bolt: '#b8935f',
  },
  windmill: {
    sky: ['#2b2118', '#46351f', '#6d5230', '#a98147'], deep: '#211810', base: '#7a5833', panel: '#87643b', line: '#3b2916', edge: '#f0c673', edgeHi: '#fff0c4', bolt: '#b08a55',
  },
  windtop: {
    sky: ['#1e5fb4', '#4f9fe0', '#a5dcf2', '#f4fbff'], deep: '#3b4a63', base: '#8f9db8', panel: '#9ba9c4', line: '#4a5876', edge: '#ffffff', edgeHi: '#ffffff', bolt: '#c8d4e8',
  },
  seed: {
    sky: ['#0f3d3a', '#2a7a62', '#7cc08a', '#e4f2b4'], deep: '#15301f', base: '#5a4a34', panel: '#66553c', line: '#2c2418', edge: '#6ad05a', edgeHi: '#cdf58f', bolt: '#857050',
  },
  jungle: {
    sky: ['#06231f', '#0d3d30', '#1c5f3e', '#4b9a4f'], deep: '#0c2016', base: '#3d4a2c', panel: '#475634', line: '#1c2614', edge: '#4fc07a', edgeHi: '#b6f7b0', bolt: '#6c7f48',
  },
  mine: {
    sky: ['#3a1e14', '#7a4422', '#c98440', '#f6cf86'], deep: '#2a1a12', base: '#8a5d38', panel: '#966842', line: '#46301c', edge: '#e6b168', edgeHi: '#ffe7b0', bolt: '#b98656',
  },
  deep: {
    sky: ['#0c0a14', '#19152a', '#2a2340', '#453258'], deep: '#120f1c', base: '#4a3f58', panel: '#554966', line: '#221c30', edge: '#c79be8', edgeHi: '#f2dcff', bolt: '#7c6a94',
  },
  clock: {
    sky: ['#1a1436', '#453163', '#9a5b7c', '#f0a873'], deep: '#1e1a30', base: '#6a5a6e', panel: '#77667b', line: '#332a3e', edge: '#f2c65a', edgeHi: '#fff0b8', bolt: '#9c8a9e',
  },
  clockwork: {
    sky: ['#140f1a', '#241a2a', '#3c2a35', '#604338'], deep: '#16111c', base: '#5c4636', panel: '#68513f', line: '#2a1e18', edge: '#e0b04a', edgeHi: '#fff0b8', bolt: '#9a7a50',
  },
  neon: {
    sky: ['#0a0720', '#1c0f42', '#47186a', '#a02a86'], deep: '#100b24', base: '#2c2550', panel: '#352d5f', line: '#15102e', edge: '#ff4fc0', edgeHi: '#ffd0f0', bolt: '#5b4f92',
  },
  live: {
    sky: ['#07060f', '#120d24', '#24123e', '#4a1c5c'], deep: '#0d0a18', base: '#33294a', panel: '#3c3157', line: '#171226', edge: '#4be3ff', edgeHi: '#d8fbff', bolt: '#64568a',
  },
  aqua: {
    sky: ['#12324a', '#1f5f7a', '#3d93a4', '#9ad6cf'], deep: '#122a38', base: '#3b6a7a', panel: '#447787', line: '#1a3644', edge: '#9ff0e0', edgeHi: '#effffa', bolt: '#79a8b4',
  },
  flooded: {
    sky: ['#0f5f86', '#0b4a72', '#08355c', '#062444'], deep: '#0a2136', base: '#2c5a78', panel: '#346685', line: '#123049', edge: '#6fd8e8', edgeHi: '#dffcff', bolt: '#5b93ad',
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

function mountains(seed, color, cap, count, minH, maxH) {
  return (c, w, h) => {
    for (let i = 0; i < count; i++) {
      const x = ((i + hash(i, seed) * 0.7) / count) * w;
      const mh = minH + hash(i, seed + 1) * (maxH - minH);
      const mw = mh * (0.9 + hash(i, seed + 2) * 0.5);
      wrap(w, (o) => {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x + o - mw, h);
        c.lineTo(x + o, h - mh);
        c.lineTo(x + o + mw, h);
        c.fill();
        if (!cap) return;
        c.fillStyle = cap;
        c.beginPath();
        c.moveTo(x + o, h - mh);
        c.lineTo(x + o + mw * 0.3, h - mh * 0.7);
        c.lineTo(x + o + mw * 0.1, h - mh * 0.76);
        c.lineTo(x + o - mw * 0.04, h - mh * 0.64);
        c.lineTo(x + o - mw * 0.3, h - mh * 0.7);
        c.fill();
      });
    }
  };
}

function pines(seed, color, snow, count, minH, maxH) {
  return (c, w, h) => {
    for (let i = 0; i < count; i++) {
      const x = hash(i, seed) * w;
      const th = minH + hash(i, seed + 1) * (maxH - minH);
      wrap(w, (o) => {
        for (let k = 0; k < 3; k++) {
          const y = h - th * (0.3 + k * 0.24);
          const r = th * (0.28 - k * 0.07);
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(x + o - r, y + th * 0.3);
          c.lineTo(x + o, y - th * 0.1);
          c.lineTo(x + o + r, y + th * 0.3);
          c.fill();
          if (!snow) continue;
          c.fillStyle = snow;
          c.beginPath();
          c.moveTo(x + o - r * 0.45, y + th * 0.08);
          c.lineTo(x + o, y - th * 0.1);
          c.lineTo(x + o + r * 0.45, y + th * 0.08);
          c.fill();
        }
      });
    }
  };
}

/** なだらかな丘 */
function hills(seed, color, amp, base) {
  return (c, w, h) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) {
      const k = (x / w) * TAU;
      c.lineTo(x, h - base - amp * (Math.sin(k * 2 + seed) * 0.5 + Math.sin(k * 3 + seed * 2) * 0.3 + Math.sin(k * 5 + seed * 3) * 0.2));
    }
    c.lineTo(w, h);
    c.fill();
  };
}

/** 上下から突き出す結晶や岩 */
function spires(seed, color, hi, count, minH, maxH, top = true) {
  return (c, w, h) => {
    for (let i = 0; i < count; i++) {
      const x = ((i + hash(i, seed) * 0.8) / count) * w;
      const sh = minH + hash(i, seed + 1) * (maxH - minH);
      const r = 7 + hash(i, seed + 2) * 15;
      const down = top && hash(i, seed + 3) > 0.5;
      wrap(w, (o) => {
        const y0 = down ? 0 : h;
        const y1 = down ? sh : h - sh;
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x + o - r, y0);
        c.lineTo(x + o + r * 0.1, y1);
        c.lineTo(x + o + r, y0);
        c.fill();
        c.fillStyle = hi;
        c.beginPath();
        c.moveTo(x + o - r * 0.45, y0);
        c.lineTo(x + o + r * 0.1, y1);
        c.lineTo(x + o - r * 0.05, y0);
        c.fill();
      });
    }
  };
}

function bricks(color, line, glowCol) {
  return (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.fillStyle = line;
    for (let y = 0, r = 0; y < h; y += 14, r++) {
      c.fillRect(0, y, w, 1.6);
      for (let x = r % 2 ? 0 : 16; x < w; x += 32) c.fillRect(x, y, 1.6, 14);
    }
    for (let x = 40; x < w; x += 128) {
      c.fillStyle = line;
      c.beginPath();
      c.arc(x + 20, 130, 30, Math.PI, 0);
      c.rect(x - 10, 130, 60, 34);
      c.fill();
      c.fillStyle = glowCol;
      c.beginPath();
      c.arc(x + 20, 132, 24, Math.PI, 0);
      c.rect(x - 4, 131, 48, 30);
      c.fill();
    }
  };
}

/** 温室の骨組み */
function glasshouse(color, glass) {
  return (c, w, h) => {
    const r = w / 2;
    c.fillStyle = glass;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = color;
    for (let i = 0; i < 2; i++) {
      const x = r * i + r / 2;
      c.lineWidth = 5;
      c.beginPath();
      c.ellipse(x, h * 0.62, r / 2 - 3, h * 0.56, 0, Math.PI, 0);
      c.moveTo(x - r / 2 + 3, h * 0.62);
      c.lineTo(x - r / 2 + 3, h);
      c.moveTo(x + r / 2 - 3, h * 0.62);
      c.lineTo(x + r / 2 - 3, h);
      c.stroke();
      c.lineWidth = 2;
      c.beginPath();
      for (let k = -2; k <= 2; k++) { c.moveTo(x + k * 22, h); c.lineTo(x + k * 15, h * 0.1 + Math.abs(k) * 6); }
      for (let y = h * 0.34; y < h; y += 34) { c.moveTo(x - r / 2, y); c.lineTo(x + r / 2, y); }
      c.stroke();
    }
  };
}

function leaves(seed, colors, count, h0) {
  return (c, w, h) => {
    for (let i = 0; i < count; i++) {
      const x = hash(i, seed) * w;
      const y = h - hash(i, seed + 1) * h0;
      const len = 24 + hash(i, seed + 2) * 34;
      const a = -Math.PI / 2 + (hash(i, seed + 3) - 0.5) * 1.9;
      wrap(w, (o) => {
        c.save();
        c.translate(x + o, y);
        c.rotate(a);
        c.fillStyle = colors[i % colors.length];
        c.beginPath();
        c.ellipse(len / 2, 0, len / 2, len * 0.19, 0, 0, TAU);
        c.fill();
        c.fillStyle = '#ffffff14';
        c.fillRect(2, -0.7, len - 6, 1.4);
        c.restore();
      });
    }
  };
}

/** 坑道の支柱とランプ */
function timbers(color, lamp) {
  return (c, w, h) => {
    for (let x = 0; x < w; x += 96) {
      c.fillStyle = color;
      c.fillRect(x + 10, 30, 8, h);
      c.fillRect(x + 78, 30, 8, h);
      c.fillRect(x + 2, 24, 92, 9);
      c.save();
      c.translate(x + 18, 33);
      c.rotate(0.8);
      c.fillRect(0, -3, 24, 5);
      c.restore();
      c.fillStyle = lamp;
      c.fillRect(x + 45, 36, 6, 8);
    }
  };
}

function columns(color, hi) {
  return (c, w, h) => {
    for (let x = 0; x < w; x += 120) {
      c.fillStyle = color;
      c.fillRect(x + 20, 0, 20, h);
      c.fillRect(x + 14, 40, 32, 7);
      c.fillRect(x + 14, h - 20, 32, 20);
      c.beginPath();
      c.arc(x + 90, 110, 44, Math.PI, 0);
      c.arc(x + 90, 110, 34, 0, Math.PI, true);
      c.fill();
      c.fillRect(x + 46, 110, 10, h);
      c.fillRect(x + 124, 110, 10, h);
      c.fillStyle = hi;
      c.fillRect(x + 23, 0, 2.5, h);
      c.fillRect(x + 31, 0, 1.6, h);
    }
  };
}

function neonSigns(seed) {
  const cols = ['#ff4fc0', '#4be3ff', '#ffe14b', '#8dff9a', '#b98cff'];
  return (c, w, h) => {
    city(seed, '#170f38', '#ffd07a88', 50, h - 20)(c, w, h);
    for (let i = 0; i < 11; i++) {
      const x = 20 + ((i * 61) % (w - 50));
      const y = h - 30 - hash(i, seed) * (h - 70);
      const col = cols[i % cols.length];
      c.strokeStyle = col;
      c.fillStyle = `${col}44`;
      c.lineWidth = 1.8;
      c.beginPath();
      const kind = i % 4;
      if (kind === 0) c.roundRect(x, y, 10, 30, 3);
      else if (kind === 1) c.arc(x + 8, y + 8, 8, 0, TAU);
      else if (kind === 2) { c.moveTo(x, y + 14); c.lineTo(x + 9, y); c.lineTo(x + 18, y + 14); c.closePath(); } else c.roundRect(x, y, 26, 10, 3);
      c.fill();
      c.stroke();
    }
  };
}

function pipes(color, hi, seed) {
  return (c, w, h) => {
    for (let x = 0; x < w; x += 80) {
      const k = hash(x, seed);
      for (const [px, py, pw, ph] of [[x + 10, 0, 14, h], [x, 40 + k * 90, 80, 12], [x + 48, 40 + k * 90, 10, h]]) {
        c.fillStyle = color;
        c.fillRect(px, py, pw, ph);
        c.fillStyle = hi;
        if (pw > ph) c.fillRect(px, py + 2, pw, 2);
        else c.fillRect(px + 2.5, py, 2.4, ph);
      }
      c.fillStyle = color;
      c.fillRect(x + 7, 80 + k * 30, 20, 7);
      c.beginPath();
      c.arc(x + 53, 46 + k * 90, 11, 0, TAU);
      c.fill();
      c.fillStyle = hi;
      c.beginPath();
      c.arc(x + 53, 46 + k * 90, 5, 0, TAU);
      c.fill();
    }
  };
}

// ── 動く背景 ──
function gears(color) {
  return (c, { vw, camX, time }) => {
    for (let i = 0; i < 4; i++) {
      const x = ((((i * 190 - camX * 0.22) % 760) + 760) % 760) - 60;
      if (x > vw + 60) continue;
      c.save();
      c.translate(x, 70 + (i % 2) * 70);
      c.rotate(time * 0.006 * (i % 2 ? 1 : -1));
      c.fillStyle = color;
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
  };
}

function windmills(tower, sail) {
  return (c, { vw, vh, camX, time }) => {
    for (let i = 0; i < 4; i++) {
      const x = ((((i * 210 + 60 - camX * 0.16) % 840) + 840) % 840) - 80;
      if (x > vw + 80) continue;
      const y = vh - 128 - (i % 2) * 22;
      c.fillStyle = tower;
      c.beginPath();
      c.moveTo(x - 7, y);
      c.lineTo(x + 7, y);
      c.lineTo(x + 15, vh);
      c.lineTo(x - 15, vh);
      c.fill();
      c.save();
      c.translate(x, y);
      c.rotate(time * 0.02 + i);
      c.fillStyle = sail;
      for (let k = 0; k < 4; k++) {
        c.rotate(TAU / 4);
        c.fillRect(-1.5, 0, 3, 44);
        c.fillRect(1.5, 10, 10, 33);
      }
      c.restore();
    }
  };
}

const sun = (fx, fy, r, color, core) => (c, { vw, vh }) => {
  glow(c, vw * fx, vh * fy, r * 3.4, color, 0.7);
  c.fillStyle = core;
  c.beginPath();
  c.arc(vw * fx, vh * fy, r, 0, TAU);
  c.fill();
};

const embers = (color, n = 22) => (c, { vw, vh, time }) => {
  c.fillStyle = color;
  for (let i = 0; i < n; i++) {
    c.globalAlpha = 0.3 + 0.5 * hash(i, 3);
    const y = vh - ((time * (0.3 + hash(i, 4) * 0.7) + hash(i, 5) * 300) % (vh + 20));
    c.fillRect(((hash(i, 6) * vw + Math.sin(time * 0.02 + i) * 12) % vw + vw) % vw, y, 1.6, 1.6);
  }
  c.globalAlpha = 1;
};

const heatGlow = (c, { vw, vh, time }) => {
  glow(c, vw * 0.3, vh * 0.95, 130 + Math.sin(time * 0.04) * 8, '#ff7a2e', 0.32);
  glow(c, vw * 0.85, vh, 110, '#ff5a2e', 0.26);
};

const stage = (c, { vw, vh, time }) => {
  // 客席を照らす光と、音に合わせて動く棒
  const cols = ['#ff4fc0', '#4be3ff', '#ffe14b'];
  for (let i = 0; i < 3; i++) {
    const a = Math.sin(time * 0.018 + i * 2.1) * 0.5;
    c.save();
    c.translate(vw * (0.2 + i * 0.3), 0);
    c.rotate(a);
    c.globalAlpha = 0.1;
    c.fillStyle = cols[i];
    c.beginPath();
    c.moveTo(-5, 0);
    c.lineTo(5, 0);
    c.lineTo(44, vh * 1.2);
    c.lineTo(-44, vh * 1.2);
    c.fill();
    c.restore();
  }
  c.globalAlpha = 0.35;
  for (let i = 0; i * 14 < vw; i++) {
    const h = 14 + 42 * Math.abs(Math.sin(time * 0.05 + i * 1.7) * Math.sin(time * 0.031 + i * 0.6));
    c.fillStyle = cols[i % 3];
    c.fillRect(i * 14, vh - 34 - h, 10, h);
  }
  c.globalAlpha = 1;
};

const lightShafts = (c, { vw, vh, time }) => {
  for (let i = 0; i < 4; i++) {
    c.globalAlpha = 0.07 + 0.03 * Math.sin(time * 0.02 + i * 2);
    c.fillStyle = '#c9fbff';
    c.beginPath();
    c.moveTo(vw * (i * 0.27), 0);
    c.lineTo(vw * (i * 0.27 + 0.1), 0);
    c.lineTo(vw * (i * 0.27 - 0.06), vh);
    c.lineTo(vw * (i * 0.27 - 0.26), vh);
    c.fill();
  }
  c.strokeStyle = '#c9fbff';
  c.lineWidth = 0.8;
  for (let i = 0; i < 18; i++) {
    c.globalAlpha = 0.4;
    c.beginPath();
    c.arc(hash(i, 2) * vw + Math.sin(time * 0.03 + i) * 4, vh - ((time * (0.4 + hash(i, 3) * 0.5) + hash(i, 4) * 300) % (vh + 20)), 1 + hash(i, 5) * 2.4, 0, TAU);
    c.stroke();
  }
  c.globalAlpha = 1;
};

const clockFace = (c, { vw, camX, time }) => {
  // 遠くの大時計。針がでたらめに回っている
  const x = vw * 0.7 - camX * 0.02;
  c.fillStyle = '#2a1f44';
  c.fillRect(x - 30, 40, 60, 220);
  c.beginPath();
  c.moveTo(x - 36, 42);
  c.lineTo(x, 6);
  c.lineTo(x + 36, 42);
  c.fill();
  glow(c, x, 72, 48, '#ffd873', 0.6);
  c.fillStyle = '#fff0c8';
  c.beginPath();
  c.arc(x, 72, 22, 0, TAU);
  c.fill();
  c.strokeStyle = '#2a1f44';
  c.lineWidth = 2.4;
  for (const [sp, len] of [[0.05, 17], [-0.021, 11]]) {
    c.beginPath();
    c.moveTo(x, 72);
    c.lineTo(x + Math.cos(time * sp) * len, 72 + Math.sin(time * sp) * len);
    c.stroke();
  }
};

/** 区間ごとの層(p は動く割合、y は上端)と、動く部分 */
const SCENES = {
  harbor: { layers: (L) => [L(0.08, 118, 480, 70, city(11, '#3a3f68', '#f6b57a66', 18, 58)), L(0.2, 128, 560, 70, city(29, '#222c50', '#ffd07a99', 14, 66)), L(0.42, 156, 600, 80, city(47, '#161f3d', '#7ff0e055', 10, 44))] },
  factory: { layers: (L) => [L(0.12, 0, 512, 240, machines('#3a1d20', '#6b3323', 5)), L(0.34, 0, 640, 240, machines('#26141a', '#4d2620', 9))], back: heatGlow, front: gears('#4a2622') },
  shaft: { layers: (L) => [L(0.25, 0, 480, 240, conduits)] },
  sky: { layers: (L) => [L(0.05, 110, 600, 110, clouds(3, ['#7d5aa8', '#5f4292'], 16, 14, 34)), L(0.14, 140, 640, 110, clouds(17, ['#a47bc4', '#6b4b9e'], 18, 16, 36)), L(0.34, 176, 700, 90, clouds(31, ['#c9a5dc', '#8160b0'], 20, 14, 30))], drift: 0.5 },
  ice: { back: sun(0.75, 0.2, 13, '#fff3c8', '#fffbea'), layers: (L) => [L(0.06, 62, 600, 130, mountains(3, '#7fb2cf', '#ffffff', 9, 50, 120)), L(0.16, 104, 640, 110, mountains(8, '#5a92b8', '#e8f6fb', 9, 30, 84)), L(0.34, 128, 560, 100, pines(5, '#2c5f7c', '#e8f6fb', 26, 34, 78))] },
  icecave: { layers: (L) => [L(0.1, 0, 560, 240, spires(4, '#1d4a78', '#3f86b0', 15, 50, 120)), L(0.28, 0, 620, 240, spires(9, '#143459', '#2b6a98', 15, 30, 100))], front: embers('#dff8ff', 14) },
  heat: { layers: (L) => [L(0.05, 70, 620, 150, mountains(14, '#7c2a30', '#ff8a3a', 5, 80, 130)), L(0.16, 116, 560, 100, city(21, '#4a1c26', '#ffd07aaa', 20, 66)), L(0.36, 148, 600, 80, city(33, '#2e141d', '#ffb04a99', 10, 50))], back: heatGlow, front: embers('#ffb04a') },
  oven: { layers: (L) => [L(0.16, 0, 512, 240, bricks('#4f2018', '#2a0f0c', '#ff8a2e'))], front: embers('#ffd07a', 30) },
  wind: { back: sun(0.2, 0.2, 15, '#fff6c0', '#fffdf0'), front: windmills('#7d95a8', '#f6fbff'), layers: (L) => [L(0.05, 60, 600, 110, clouds(6, ['#ffffff', '#e4f2f8'], 9, 8, 22)), L(0.1, 110, 600, 120, hills(2, '#9ccf9a', 26, 50)), L(0.26, 140, 660, 100, hills(5, '#6fb06a', 22, 34))], drift: 0.6 },
  windmill: { layers: (L) => [L(0.2, 0, 480, 240, timbers('#3a2814', '#ffd98a'))], front: gears('#4f3a20') },
  windtop: { back: sun(0.72, 0.2, 15, '#fff6c0', '#fffdf0'), layers: (L) => [L(0.05, 90, 600, 130, clouds(3, ['#ffffff', '#d3e9f5'], 16, 14, 34)), L(0.14, 136, 640, 110, clouds(17, ['#ffffff', '#c3deef'], 18, 16, 36)), L(0.34, 176, 700, 90, clouds(31, ['#ffffff', '#b5d4ea'], 20, 14, 30))], drift: 1 },
  seed: { layers: (L) => [L(0.06, 0, 320, 240, glasshouse('#dff3d2', '#ffffff10')), L(0.18, 110, 560, 130, leaves(4, ['#3f8f5a', '#57a868', '#2f7a52'], 46, 70)), L(0.36, 150, 600, 90, leaves(9, ['#1f5f42', '#2a7350'], 40, 40))], front: embers('#f6ffc0', 12) },
  jungle: { layers: (L) => [L(0.1, 40, 560, 200, leaves(14, ['#14503a', '#1c6244', '#0f4030'], 70, 150)), L(0.3, 110, 620, 130, leaves(22, ['#0b3226', '#114232'], 50, 80))], front: embers('#c8ff8a', 20) },
  mine: { back: sun(0.25, 0.24, 14, '#ffe0a0', '#fff3cf'), layers: (L) => [L(0.06, 90, 600, 130, hills(1, '#a5683a', 34, 60)), L(0.18, 126, 560, 110, spires(6, '#7a4a2a', '#94603a', 9, 30, 80, false)), L(0.36, 0, 576, 240, timbers('#4a2e1a', '#ffd98a'))] },
  deep: { layers: (L) => [L(0.1, 0, 560, 240, spires(11, '#241c3a', '#5a3f80', 16, 40, 110)), L(0.3, 0, 576, 240, timbers('#1c1526', '#ffd98a'))], front: embers('#e6b8ff', 12) },
  clock: { back: clockFace, layers: (L) => [L(0.06, 120, 560, 100, city(51, '#4b3560', '#ffd98a88', 20, 70)), L(0.2, 140, 600, 90, city(61, '#332448', '#ffd98aaa', 14, 54))] },
  clockwork: { layers: (L) => [L(0.18, 0, 480, 240, columns('#33261f', '#4d3a2c'))], front: gears('#6b5230') },
  neon: { layers: (L) => [L(0.06, 60, 560, 170, neonSigns(5)), L(0.2, 90, 600, 150, neonSigns(12))] },
  live: { layers: (L) => [L(0.2, 0, 560, 240, machines('#1a1230', '#3a2a5c', 3))], front: stage },
  aqua: { layers: (L) => [L(0.1, 0, 560, 240, pipes('#2a6478', '#5fa0ac', 2)), L(0.3, 0, 640, 240, pipes('#1c4a5c', '#3d7c8c', 7))] },
  flooded: { layers: (L) => [L(0.1, 0, 560, 240, pipes('#0e4668', '#1d6a8e', 4)), L(0.3, 0, 640, 240, pipes('#0a3352', '#14547a', 8))], front: lightShafts },
};

export class Backdrop {
  constructor(scale) {
    this.s = Math.min(scale, 3);
    this.cache = new Map();
  }

  /** 使う区間の分だけ作り、古いものから捨てる */
  layers(id) {
    let l = this.cache.get(id);
    if (!l) {
      l = SCENES[id].layers((p, y, w, h, paint) => ({ p, y, ...strip(w, h, this.s, paint) }));
      this.cache.set(id, l);
      if (this.cache.size > 3) this.cache.delete(this.cache.keys().next().value);
    }
    return l;
  }

  draw(c, id, vw, vh, camX, camY, time, dawn) {
    const th = THEMES[id];
    const sc = SCENES[id];
    const view = { vw, vh, camX, camY, time };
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
    } else sc.back?.(c, view);

    for (const l of this.layers(id)) {
      const full = l.y === 0 && l.h === 240;
      const oy = full ? 0 : l.y + (vh - 216) * 0.7;
      const h = full ? Math.max(vh, 240) : l.h;
      const drift = sc.drift ? time * l.p * sc.drift : 0;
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
    } else sc.front?.(c, view);
  }
}
