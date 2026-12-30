// ステージの地形と配置。座標はタイル単位。各ゾーンは高さ 15 タイル(シャフトだけ縦長)。
import { T, TILE } from './constants.js';

export const WIDTH = 418;
export const HEIGHT = 45;

export const ZONES = [
  { id: 'harbor', name: '嵐の港', x0: 0, x1: 130, y0: 30, y1: 45 },
  { id: 'factory', name: '発電工場', x0: 130, x1: 260, y0: 30, y1: 45 },
  { id: 'shaft', name: '昇降シャフト', x0: 260, x1: 280, y0: 0, y1: 45 },
  { id: 'sky', name: '雲上回廊', x0: 280, x1: 418, y0: 0, y1: 15 },
];

export function buildLevel() {
  const tiles = new Uint8Array(WIDTH * HEIGHT).fill(T.SOLID);
  const spawns = [];
  const gates = [];

  const set = (x, y, t) => {
    if (x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT) tiles[y * WIDTH + x] = t;
  };
  const area = (ox, oy) => {
    const a = {
      fill(x0, x1, y0, y1, t = T.SOLID) {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(ox + x, oy + y, t);
        return a;
      },
      /** 地面。row が地表の行 */
      gnd(x0, x1, row = 12) { return a.fill(x0, x1, 0, row - 1, T.EMPTY).fill(x0, x1, row, 14); },
      /** 底なしの穴 */
      pit(x0, x1) { return a.fill(x0, x1, 0, oy === 0 ? 19 : 14, T.EMPTY); },
      /** 底にトゲのある穴 */
      spikes(x0, x1) {
        return a.fill(x0, x1, 0, 12, T.EMPTY).fill(x0, x1, 13, 13, T.SPIKE).fill(x0, x1, 14, 14);
      },
      ceil(x0, x1, row) { return a.fill(x0, x1, 0, row); },
      one(x0, x1, row) { return a.fill(x0, x1, row, row, T.ONEWAY); },
      /** 配置。row は足が乗る面のすぐ上の行 */
      ent(type, x, row, extra = {}) {
        spawns.push({ type, x: (ox + x) * TILE + TILE / 2, y: (oy + row + 1) * TILE, ...extra });
        return a;
      },
      mover(x, row, dx, dy, period, phase = 0, w = 48) {
        spawns.push({ type: 'mover', x: (ox + x) * TILE, y: (oy + row) * TILE, dx: dx * TILE, dy: dy * TILE, period, phase, w });
        return a;
      },
      gate(id, x, r0, r1, closed) {
        a.fill(x, x, r0, r1, T.GATE);
        gates.push({ id, x: ox + x, y0: oy + r0, y1: oy + r1, closed, initial: closed });
        return a;
      },
    };
    return a;
  };

  // ───────── 嵐の港: 操作を1つずつ覚える ─────────
  const h = area(0, 30);
  h.gnd(0, 22).fill(0, 1, 0, 14);
  h.ent('player', 4, 11).ent('checkpoint', 4, 11);
  h.ent('sign', 7, 11, { id: 'move' });
  h.fill(15, 17, 11, 11).fill(20, 22, 10, 11);
  h.pit(23, 25);
  h.gnd(26, 45);
  h.ent('sign', 28, 11, { id: 'shot' });
  h.ent('walker', 35, 11).ent('walker', 41, 11);
  h.pit(46, 48);
  h.gnd(49, 75);
  h.fill(56, 59, 10, 11).ent('turret', 58, 9);
  h.ent('energy', 62, 11);
  h.ent('hopper', 67, 11);
  h.ent('sign', 71, 11, { id: 'dash' });
  h.pit(76, 81);
  h.gnd(82, 105);
  h.ent('drone', 88, 7).ent('drone', 95, 6);
  h.one(90, 93, 9).one(95, 98, 6).one(90, 92, 4).ent('core', 91, 3, { id: 0 });
  h.ent('sign', 101, 11, { id: 'kick' });
  h.gnd(106, 108, 6);
  h.gnd(109, 129);
  h.ent('sign', 112, 11, { id: 'charge' });
  h.ent('guard', 119, 11);
  h.ent('checkpoint', 126, 11);

  // ───────── 発電工場: 動く床・コンベア・中ボス ─────────
  const f = area(130, 30);
  f.gnd(0, 15).ceil(0, 129, 2);
  f.ceil(0, 2, 7);
  f.ent('walker', 9, 11).ent('turret', 14, 11);
  f.gnd(16, 27).ceil(16, 27, 2).fill(16, 27, 12, 12, T.CONV_L);
  f.ent('hopper', 21, 11).ent('drone', 25, 6);
  f.spikes(28, 30);
  f.gnd(31, 35);
  f.ent('energy', 33, 11);
  f.spikes(36, 47);
  f.mover(36, 11, 2, 0, 170).mover(44, 11, 0, -3, 170);
  f.fill(41, 42, 11, 14);
  f.gnd(48, 62);
  f.fill(50, 52, 10, 11).ent('turret', 51, 9);
  f.ent('guard', 59, 11);
  f.one(54, 57, 9).one(58, 61, 6).ent('core', 60, 5, { id: 1 });
  f.spikes(63, 71).fill(63, 71, 12, 12, T.CRUMBLE);
  f.ent('drone', 68, 6);
  f.gnd(72, 91);
  f.fill(76, 78, 9, 11).fill(79, 80, 10, 11);
  f.ent('walker', 83, 11).ent('energy', 77, 8);
  f.ent('checkpoint', 88, 11).ent('energyBig', 86, 11);
  f.ceil(0, 91, 2);
  // 中ボス部屋(内側 20 タイル)
  f.gnd(92, 113).ceil(92, 113, 2);
  f.fill(92, 92, 0, 8).gate('midIn', 92, 9, 11, false);
  f.fill(113, 113, 0, 8).gate('midOut', 113, 9, 11, true);
  f.ent('midboss', 107, 11);
  f.gnd(114, 129).ceil(114, 129, 2);
  f.ent('energyBig', 118, 11).ent('checkpoint', 122, 11);

  // ───────── 昇降シャフト: 壁蹴りで登る ─────────
  const s = area(260, 0);
  s.fill(2, 17, 2, 41, T.EMPTY);
  s.fill(0, 1, 38, 41, T.EMPTY); // 入口
  // 2 タイルずつの段。長押しジャンプでなくても登れる
  s.one(4, 8, 40).one(8, 12, 38).one(4, 8, 36).one(8, 12, 34).one(6, 10, 32);
  s.ent('turret', 5, 35);
  // 段差のついた足場
  s.fill(2, 7, 29, 30).one(8, 11, 30);
  s.fill(12, 17, 29, 30);
  s.fill(8, 11, 29, 29, T.EMPTY);
  s.ent('checkpoint', 4, 28).ent('energy', 15, 28);
  // 煙突(幅5): 壁蹴り区間
  s.fill(2, 6, 19, 26).fill(12, 17, 19, 26);
  s.one(7, 11, 19).one(7, 11, 24); // 途中で休める足場
  s.ent('walker', 14, 18);
  s.mover(4, 18, 0, -5, 200, 0);
  s.fill(9, 17, 13, 13).ent('turret', 16, 11);
  s.fill(2, 3, 10, 12).ent('energy', 3, 9);
  s.ent('drone', 12, 7);
  s.fill(12, 17, 12, 13);
  s.fill(18, 19, 8, 11, T.EMPTY); // 出口

  // ───────── 雲上回廊: 総仕上げ ─────────
  const k = area(280, 0);
  k.gnd(0, 10).ent('checkpoint', 3, 11);
  k.pit(11, 14);
  k.gnd(15, 20).ent('hopper', 18, 11);
  k.pit(21, 33);
  k.mover(21, 11, 5, 0, 210).mover(29, 10, 0, 3, 160);
  k.ent('drone', 27, 5);
  k.gnd(34, 47);
  k.ent('guard', 40, 11).ent('turret', 46, 11);
  k.pit(48, 59).fill(48, 52, 12, 12, T.CRUMBLE).fill(55, 59, 12, 12, T.CRUMBLE);
  k.ent('drone', 54, 6).ent('energy', 50, 10);
  k.gnd(60, 73);
  k.ent('walker', 64, 11).ent('walker', 68, 11);
  k.gnd(74, 77, 5).ent('turret', 76, 4);
  k.one(69, 71, 3).ent('core', 70, 2, { id: 2 });
  k.pit(78, 93);
  k.one(80, 83, 9).fill(86, 87, 11, 14).mover(89, 10, 2, 0, 150);
  k.ent('drone', 85, 5).ent('drone', 91, 4);
  k.gnd(94, 113);
  k.ent('guard', 101, 11).ent('hopper', 105, 11);
  k.ent('energyBig', 108, 11).ent('checkpoint', 110, 11);
  // ボス部屋(内側 20 タイル)
  k.gnd(114, 137);
  k.fill(114, 114, 0, 8).gate('bossIn', 114, 9, 11, false);
  k.fill(135, 137, 0, 14);
  k.ent('boss', 130, 11);

  return { width: WIDTH, height: HEIGHT, tiles, spawns, gates, zones: ZONES };
}

export const ARENA = {
  mid: { x0: 223 * TILE, x1: 243 * TILE, floor: 42 * TILE },
  boss: { x0: 395 * TILE, x1: 415 * TILE, floor: 12 * TILE },
};
