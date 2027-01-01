// ステージの地形と配置を組み立てる道具。座標はタイル単位。区間(zone)は高さ 15 タイルが基本で、縦に登る区間だけ高い。
import { T, TILE } from './constants.js';
import { LEVELS } from './levels/index.js';

export const HEIGHT = 45;

class Builder {
  constructor(width) {
    this.width = width;
    this.tiles = new Uint8Array(width * HEIGHT).fill(T.SOLID);
    Object.assign(this, { spawns: [], gates: [], zones: [], water: [], winds: [], arena: null });
  }

  set(x, y, t) {
    if (x >= 0 && x < this.width && y >= 0 && y < HEIGHT) this.tiles[y * this.width + x] = t;
  }

  /** 区間を作る。theme は見た目、返り値の座標は区間の左上から数える */
  zone(theme, name, x0, w, y0, y1, extra = {}) {
    this.zones.push({ id: `${theme}-${x0}`, theme, name, x0, x1: x0 + w, y0, y1, ...extra });
    return area(this, x0, y0);
  }
}

function area(L, ox, oy) {
  const px = (x) => (ox + x) * TILE;
  const py = (y) => (oy + y) * TILE;
  const spawn = (o) => { L.spawns.push(o); return a; };
  const rect = (x0, x1, y0, y1) => ({ x: px(x0), y: py(y0), w: (x1 - x0 + 1) * TILE, h: (y1 - y0 + 1) * TILE });
  const a = {
    fill(x0, x1, y0, y1, t = T.SOLID) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) L.set(ox + x, oy + y, t);
      return a;
    },
    /** 地面。row が地表の行 */
    gnd(x0, x1, row = 12) { return a.fill(x0, x1, 0, row - 1, T.EMPTY).fill(x0, x1, row, 14); },
    /** 表面が凍った地面 */
    ice(x0, x1, row = 12) { return a.gnd(x0, x1, row).fill(x0, x1, row, row, T.ICE); },
    /** 底なしの穴 */
    pit(x0, x1) { return a.fill(x0, x1, 0, 19, T.EMPTY); },
    /** 底にトゲのある穴 */
    spikes(x0, x1, t = T.SPIKE) { return a.fill(x0, x1, 0, 12, T.EMPTY).fill(x0, x1, 13, 13, t).fill(x0, x1, 14, 14); },
    lava(x0, x1) { return a.spikes(x0, x1, T.LAVA); },
    ceil(x0, x1, row) { return a.fill(x0, x1, 0, row); },
    one(x0, x1, row) { return a.fill(x0, x1, row, row, T.ONEWAY); },
    spring(x, row = 12, x1 = x) { return a.fill(x, x1, row, row, T.SPRING); },
    /** 配置。row は足が乗る面のすぐ上の行 */
    ent(type, x, row, extra = {}) { return spawn({ type, x: px(x) + TILE / 2, y: py(row + 1), ...extra }); },
    mover(x, row, dx, dy, period, phase = 0, w = 48) {
      return spawn({ type: 'mover', x: px(x), y: py(row), dx: dx * TILE, dy: dy * TILE, period, phase, w });
    },
    /** 円を描いて回る足場。風車や歯車に使う */
    wheel(cx, cy, r, n, period, w = 44) {
      spawn({ type: 'hub', x: px(cx), y: py(cy), r: r * TILE, n, period });
      for (let i = 0; i < n; i++) spawn({ type: 'mover', x: px(cx), y: py(cy), r: r * TILE, period, phase: i / n, w });
      return a;
    },
    /** 噴き出す炎など。x, row は根元のタイル。dir: up は床から、down は天井から */
    jet(x, row, len, dir, period, phase = 0, { on = 60, look = 'fire' } = {}) {
      return spawn({ type: 'jet', x: px(x) + TILE / 2, y: dir === 'up' ? py(row + 1) : py(row), len, dir, period, phase, on, look });
    },
    pendulum(x, row, len, period, amp = 0.9, phase = 0) { return spawn({ type: 'pendulum', x: px(x) + TILE / 2, y: py(row), len, period, amp, phase }); },
    icicle(row, ...xs) { for (const x of xs) spawn({ type: 'icicle', x: px(x) + TILE / 2, y: py(row) }); return a; },
    ember(x, period, phase = 0, power = 5.2) { return spawn({ type: 'ember', x: px(x) + TILE / 2, y: py(14), period, phase, power }); },
    boulder(x, row, dir, period, phase = 0) { return spawn({ type: 'boulder', x: px(x) + TILE / 2, y: py(row + 1), dir, period, phase }); },
    water(x0, x1, y0, y1) { L.water.push(rect(x0, x1, y0, y1)); return a; },
    /** 風。vx は横に流される速さ、lift は上向きの力(重力 0.26 より大きいと浮く) */
    wind(x0, x1, y0, y1, vx, lift = 0) { L.winds.push({ ...rect(x0, x1, y0, y1), vx, lift }); return a; },
    /** ボス部屋(内側 20 タイル)。x に扉が付く。右端の壁まで 24 タイル使う */
    bossRoom(x, { ceil = 1 } = {}) {
      a.gnd(x, x + 20).ceil(x, x + 20, ceil).fill(x + 21, x + 23, 0, 14).fill(x, x, 0, 8).fill(x, x, 9, 11, T.GATE);
      L.gates.push({ id: 'bossIn', x: ox + x, y0: oy + 9, y1: oy + 11, closed: false, initial: false });
      L.arena = { x0: px(x + 1), x1: px(x + 21), floor: py(12) };
      return a.ent('boss', x + 16, 11);
    },
  };
  return a;
}

export function buildLevel(id) {
  const [width, build] = LEVELS[id];
  const L = new Builder(width);
  build(L);
  const { tiles, spawns, gates, zones, water, winds, arena } = L;
  return { width, height: HEIGHT, tiles, spawns, gates, zones, water, winds, arena };
}
