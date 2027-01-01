// 地形の絵。動かない部分は 16x15 タイルごとに 1 度だけ描いて使い回す。
import { T, TILE, BEAT } from '../core/constants.js';
import { THEMES } from './backdrop.js';
import { hash, poly, box, INK, TAU } from './draw.js';

const CW = 16;
const CH = 15;

export class TileRenderer {
  constructor(level, scale) {
    this.level = level;
    this.scale = scale;
    this.cache = new Map();
  }

  raw(x, y) {
    const { width, height, tiles } = this.level;
    if (x < 0 || x >= width) return T.SOLID;
    if (y < 0) return tiles[x];
    if (y >= height) return tiles[(height - 1) * width + x];
    return tiles[y * width + x];
  }

  isBlock(x, y) {
    const t = this.raw(x, y);
    return t === T.SOLID || t === T.CONV_L || t === T.CONV_R || t === T.ICE || t === T.SPRING;
  }

  /** その場所を塗る色。縦長の区間の外壁は、隣の区間の上や下まで続いて見えるようにする */
  theme(x, y) {
    const { zones } = this.level;
    const i = Math.max(0, zones.findIndex((z) => x < z.x1));
    const own = zones[x >= zones.at(-1).x1 ? zones.length - 1 : i];
    if (y >= own.y0 - 1 && y < own.y1 + 5) return THEMES[own.theme];
    const near = [zones[i - 1], zones[i + 1]].find((z) => z && y >= z.y0 && y < z.y1);
    return THEMES[(near ?? own).theme];
  }

  chunk(cx, cy) {
    const key = cx * 100 + cy;
    let e = this.cache.get(key);
    if (e) {
      this.cache.delete(key);
      this.cache.set(key, e);
      return e;
    }
    e = document.createElement('canvas');
    e.width = Math.ceil(CW * TILE * this.scale);
    e.height = Math.ceil(CH * TILE * this.scale);
    const c = e.getContext('2d');
    c.scale(e.width / (CW * TILE), e.height / (CH * TILE));
    c.translate(-cx * CW * TILE, -cy * CH * TILE);
    for (let y = cy * CH; y < (cy + 1) * CH; y++) for (let x = cx * CW; x < (cx + 1) * CW; x++) this.paint(c, x, y);
    this.cache.set(key, e);
    if (this.cache.size > 14) this.cache.delete(this.cache.keys().next().value);
    return e;
  }

  paint(c, x, y) {
    const t = this.raw(x, y);
    const th = this.theme(x, y);
    const X = x * TILE;
    const Y = y * TILE;
    if (t === T.SPIKE) {
      for (let i = 0; i < 2; i++) {
        poly(c, [X + i * 8 + 0.5, Y + 16, X + i * 8 + 4, Y + 3, X + i * 8 + 7.5, Y + 16], '#d9deee', INK, 0.8);
        poly(c, [X + i * 8 + 4, Y + 3, X + i * 8 + 7.5, Y + 16, X + i * 8 + 4.6, Y + 16], '#8d95b3', null);
      }
      return;
    }
    if (t === T.ONEWAY) {
      box(c, X - 0.5, Y, 17, 5, 0, th.base, null);
      c.fillStyle = th.edge;
      c.fillRect(X, Y, 16, 1.8);
      c.fillStyle = th.line;
      c.fillRect(X, Y + 4.4, 16, 1);
      if (x % 2 === 0) poly(c, [X + 4, Y + 5, X + 12, Y + 5, X + 8, Y + 9], th.line, null);
      if (this.isBlock(x - 1, y) || this.raw(x - 1, y) !== T.ONEWAY) c.fillRect(X, Y, 1, 5);
      if (this.raw(x + 1, y) !== T.ONEWAY) c.fillRect(X + 15, Y, 1, 5);
      return;
    }
    if (!this.isBlock(x, y)) return;

    let depth = 3;
    for (let r = 1; r <= 2 && depth === 3; r++) {
      for (let dy = -r; dy <= r && depth === 3; dy++) for (let dx = -r; dx <= r; dx++) if (!this.isBlock(x + dx, y + dy)) { depth = r; break; }
    }
    c.fillStyle = th.deep;
    c.fillRect(X, Y, 16.5, 16.5);
    if (depth === 3) return;
    c.globalAlpha = depth === 1 ? 1 : 0.45;
    c.fillStyle = hash(x >> 1, y >> 1) > 0.5 ? th.base : th.panel;
    c.fillRect(X, Y, 16.5, 16.5);
    c.fillStyle = th.line;
    if (x % 2 === 0) c.fillRect(X, Y, 1, 16);
    if (y % 2 === 0) c.fillRect(X, Y, 16, 1);
    c.fillStyle = th.bolt;
    if (x % 2 === 0 && y % 2 === 0) c.fillRect(X + 3, Y + 3, 1.8, 1.8);
    if (x % 2 === 1 && y % 2 === 1) c.fillRect(X + 11, Y + 11, 1.8, 1.8);
    const h = hash(x, y);
    if (h > 0.9) {
      c.fillStyle = th.line;
      for (let i = 0; i < 3; i++) c.fillRect(X + 4, Y + 5 + i * 3, 8, 1.3);
    }
    c.globalAlpha = 1;

    const up = !this.isBlock(x, y - 1);
    const dn = !this.isBlock(x, y + 1);
    const lf = !this.isBlock(x - 1, y);
    const rt = !this.isBlock(x + 1, y);
    if (lf) { c.fillStyle = th.bolt; c.fillRect(X, Y, 2, 16); }
    if (rt) { c.fillStyle = th.line; c.fillRect(X + 14, Y, 2, 16); }
    if (dn) { c.fillStyle = th.line; c.fillRect(X, Y + 13, 16, 3); }
    if (t === T.ICE) {
      // すべる床: 厚い氷と、斜めの照り返し
      const g = c.createLinearGradient(0, Y, 0, Y + 16);
      g.addColorStop(0, '#e9fbff');
      g.addColorStop(0.35, '#8fdcf2');
      g.addColorStop(1, '#3f8fbd');
      c.fillStyle = g;
      c.fillRect(X, Y, 16.5, 16);
      c.fillStyle = '#ffffffb0';
      poly(c, [X + 3, Y + 12, X + 9, Y + 3, X + 11, Y + 3, X + 5, Y + 12], '#ffffff90', null);
      c.fillRect(X, Y, 16.5, 1.6);
      return;
    }
    if (up) {
      c.fillStyle = th.line;
      c.fillRect(X, Y + 4, 16, 1.6);
      c.fillStyle = th.edge;
      c.fillRect(X, Y, 16, 4);
      c.fillStyle = th.edgeHi;
      c.fillRect(X, Y, 16, 1.2);
    }
  }

  lava(c, X, Y, tx, time) {
    const wave = (x) => Math.sin(time * 0.05 + x * 0.2) * 1.6;
    c.fillStyle = '#ff5a1e';
    c.beginPath();
    c.moveTo(X, Y + 16.5);
    for (let i = 0; i <= 16; i += 4) c.lineTo(X + i, Y + 2 + wave(X + i));
    c.lineTo(X + 16.3, Y + 16.5);
    c.fill();
    c.strokeStyle = '#ffd640';
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i <= 16; i += 4) c.lineTo(X + i, Y + 2.4 + wave(X + i));
    c.stroke();
    c.fillStyle = '#ffb02e';
    const k = (time * 0.02 + tx * 0.37) % 1;
    c.beginPath();
    c.arc(X + 4 + ((tx * 7) % 9), Y + 13 - k * 8, 1.8 * (1 - k) + 0.4, 0, TAU);
    c.fill();
  }

  /** 跳ねるキノコ。踏まれると縮む */
  spring(c, X, Y, press) {
    const k = press > 0 ? press / 14 : 0;
    box(c, X + 5, Y + 4, 6, 8, 2, '#f6ead2', INK, 0.8);
    c.fillStyle = '#e8555e';
    c.strokeStyle = INK;
    c.lineWidth = 0.9;
    c.beginPath();
    c.ellipse(X + 8, Y + 8 + k * 3, 9.4 + k * 2, 8 - k * 4, 0, Math.PI, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#fff3d6';
    for (const [dx, dy, r] of [[3, 5, 1.5], [8.5, 3, 2], [13, 5.6, 1.3]]) {
      c.beginPath();
      c.arc(X + dx, Y + dy + k * 4, r, 0, TAU);
      c.fill();
    }
  }

  rock(c, X, Y, tx, ty) {
    const h = hash(tx, ty);
    box(c, X + 0.5, Y + 0.5, 15, 15, 3, h > 0.5 ? '#a9805a' : '#9a7350', INK, 1);
    poly(c, [X + 2, Y + 3, X + 9, Y + 1.6, X + 13, Y + 4, X + 6, Y + 6], '#cfa678', null);
    c.strokeStyle = '#4f3823';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(X + 3 + h * 4, Y + 1);
    c.lineTo(X + 7, Y + 8);
    c.lineTo(X + 4, Y + 15);
    c.moveTo(X + 7, Y + 8);
    c.lineTo(X + 14, Y + 10);
    c.stroke();
  }

  /** 拍の床。出ている間は光り、消える前にちらつく。消えている間は枠だけ */
  beat(c, X, Y, t, world) {
    const k = (world.time + (t === T.BEAT_B ? BEAT.period / 2 : 0)) % BEAT.period;
    const on = k < BEAT.on;
    const col = t === T.BEAT_A ? '#ff4fc0' : '#4be3ff';
    if (on) {
      const fade = k > BEAT.on - 30 && k % 8 < 4;
      c.globalAlpha = fade ? 0.5 : 1;
      box(c, X + 0.5, Y + 0.5, 15, 15, 2, '#1a1338', col, 1.6);
      c.fillStyle = col;
      c.fillRect(X + 1, Y + 1, 14, 4);
      c.fillStyle = '#ffffff';
      c.fillRect(X + 2, Y + 1.6, 12, 1.2);
      c.globalAlpha *= 0.6;
      c.fillStyle = col;
      const bar = 2 + 6 * Math.abs(Math.sin(world.time * 0.12 + X));
      c.fillRect(X + 4, Y + 14 - bar, 3, bar);
      c.fillRect(X + 9, Y + 14 - (8 - bar), 3, 8 - bar);
    } else {
      c.globalAlpha = k > BEAT.period - 30 ? 0.75 : 0.28;
      c.strokeStyle = col;
      c.lineWidth = 1;
      c.setLineDash([3, 3]);
      c.strokeRect(X + 1.5, Y + 1.5, 13, 13);
      c.setLineDash([]);
    }
    c.globalAlpha = 1;
  }

  draw(c, world, cam, vw, vh) {
    const x0 = Math.floor(cam.x / (CW * TILE));
    const y0 = Math.floor(cam.y / (CH * TILE));
    for (let cy = y0; cy * CH * TILE < cam.y + vh; cy++) {
      for (let cx = x0; cx * CW * TILE < cam.x + vw; cx++) {
        c.drawImage(this.chunk(cx, cy), cx * CW * TILE, cy * CH * TILE, CW * TILE + 0.15, CH * TILE + 0.15);
      }
    }
    // 動くタイル
    const W = this.level.width;
    for (let ty = Math.max(0, Math.floor(cam.y / TILE)); ty <= Math.floor((cam.y + vh) / TILE); ty++) {
      for (let tx = Math.max(0, Math.floor(cam.x / TILE)); tx <= Math.floor((cam.x + vw) / TILE) && tx < W; tx++) {
        const t = this.raw(tx, ty);
        if (t < T.CONV_L || t === T.ICE || t === T.GATE) continue;
        const X = tx * TILE;
        const Y = ty * TILE;
        if (t === T.CRUMBLE) {
          const v = world.crumbles.get(ty * W + tx) ?? 0;
          if (v > 32) {
            if (v < 180) continue;
            c.globalAlpha = 0.35;
          }
          const j = v > 0 && v <= 32 ? Math.sin(v * 2.2 + tx) * 1 : 0;
          box(c, X + 0.6 + j, Y + 0.6, 14.8, 14.8, 2, '#b98a5a', INK, 1);
          c.fillStyle = '#e7bd84';
          c.fillRect(X + 2 + j, Y + 1.6, 12, 2.4);
          c.strokeStyle = '#6b4a30';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(X + 4 + j, Y + 5);
          c.lineTo(X + 8 + j, Y + 9);
          c.lineTo(X + 6 + j, Y + 14);
          c.moveTo(X + 8 + j, Y + 9);
          c.lineTo(X + 13 + j, Y + 7);
          c.stroke();
          c.globalAlpha = 1;
        } else if (t === T.LAVA) this.lava(c, X, Y, tx, world.time);
        else if (t === T.SPRING) this.spring(c, X, Y, world.springs?.get(ty * W + tx) ?? 0);
        else if (t === T.ROCK) { if (!world.broken.has(ty * W + tx)) this.rock(c, X, Y, tx, ty); } else if (t === T.BEAT_A || t === T.BEAT_B) this.beat(c, X, Y, t, world);
        else if (t === T.CONV_L || t === T.CONV_R) {
          const d = t === T.CONV_R ? 1 : -1;
          c.fillStyle = '#23262f';
          c.fillRect(X, Y, 16, 6);
          c.save();
          c.beginPath();
          c.rect(X, Y, 16, 5);
          c.clip();
          c.strokeStyle = '#ffd640';
          c.lineWidth = 1.6;
          const o = ((world.time * 0.8 * d) % 16 + 16) % 16;
          for (const k of [-16, 0]) {
            c.beginPath();
            c.moveTo(X + o + k + 6 - d * 2, Y);
            c.lineTo(X + o + k + 6 + d * 2, Y + 2.5);
            c.lineTo(X + o + k + 6 - d * 2, Y + 5);
            c.stroke();
          }
          c.restore();
        }
      }
    }
    for (const g of world.level.gates) {
      g.anim = (g.anim ?? (g.closed ? 1 : 0)) + ((g.closed ? 1 : 0) - (g.anim ?? 0)) * 0.2;
      const h = (g.y1 - g.y0 + 1) * TILE * g.anim;
      if (h < 1 || g.x * TILE < cam.x - 20 || g.x * TILE > cam.x + vw) continue;
      const X = g.x * TILE;
      const Y = g.y0 * TILE;
      box(c, X + 1, Y, 14, h, 1, '#3b4163', INK, 1);
      for (let y = Y + h - 12; y > Y - 8; y -= 12) {
        if (y < Y) break;
        poly(c, [X + 2, y + 8, X + 8, y + 2, X + 14, y + 8, X + 14, y + 11, X + 8, y + 5, X + 2, y + 11], '#ffd640', null);
      }
    }
  }
}
