// 地形の絵。動かない部分は 16x15 タイルごとに 1 度だけ描いて使い回す。
import { T, TILE } from '../core/constants.js';
import { THEMES } from './backdrop.js';
import { hash, poly, box, INK } from './draw.js';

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
    return t === T.SOLID || t === T.CONV_L || t === T.CONV_R;
  }

  theme(x, y) {
    // シャフトの左上と右下は、シャフトの外壁として塗る
    if ((x < 260 && y < 30) || (x >= 280 && y > 19)) return THEMES.shaft;
    return THEMES[this.level.zones.find((z) => x < z.x1)?.id ?? 'sky'];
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
    if (up) {
      c.fillStyle = th.line;
      c.fillRect(X, Y + 4, 16, 1.6);
      c.fillStyle = th.edge;
      c.fillRect(X, Y, 16, 4);
      c.fillStyle = th.edgeHi;
      c.fillRect(X, Y, 16, 1.2);
    }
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
        if (t < T.CONV_L) continue;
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
        } else if (t === T.CONV_L || t === T.CONV_R) {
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
