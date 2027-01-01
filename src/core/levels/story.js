// イントロと最終ステージの地形
import { T } from '../constants.js';

export function intro(L) {
  // ───────── 嵐の港: 操作を1つずつ覚える ─────────
  const h = L.zone('harbor', '嵐の港', 0, 130, 30, 45);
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
  h.one(90, 93, 9).one(95, 98, 6).one(90, 92, 4);
  h.ent('sign', 101, 11, { id: 'kick' });
  h.gnd(106, 108, 6);
  h.gnd(109, 129);
  h.ent('sign', 112, 11, { id: 'charge' });
  h.ent('guard', 119, 11);
  h.ent('checkpoint', 126, 11);

  // ───────── 発電工場: 動く床・コンベア ─────────
  const f = L.zone('factory', '発電工場', 130, 114, 30, 45, { song: 'factory' });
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
  f.one(54, 57, 9).one(58, 61, 6).ent('core', 60, 5);
  f.spikes(63, 71).fill(63, 71, 12, 12, T.CRUMBLE);
  f.ent('drone', 68, 6);
  f.gnd(72, 91);
  f.fill(76, 78, 9, 11).fill(79, 80, 10, 11);
  f.ent('walker', 83, 11).ent('energy', 77, 8);
  f.ent('checkpoint', 88, 11).ent('energyBig', 86, 11);
  f.ceil(0, 91, 2);
  f.bossRoom(90);
}

export function final(L) {
  const e = L.zone('shaft', '嵐の塔', 0, 14, 30, 45, { song: 'factory' });
  e.ceil(0, 13, 3).gnd(0, 13).fill(0, 13, 0, 7).fill(0, 1, 0, 14).ent('player', 4, 11).ent('checkpoint', 4, 11).ent('ammoBig', 10, 11);

  // ───────── 昇降シャフト: 壁蹴りで登る ─────────
  const s = L.zone('shaft', '昇降シャフト', 14, 20, 0, 45, { song: 'factory' });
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
  const k = L.zone('sky', '雲上回廊', 34, 137, 0, 15);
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
  k.one(69, 71, 3).ent('core', 70, 2);
  k.pit(78, 93);
  k.one(80, 83, 9).fill(86, 87, 11, 14).mover(89, 10, 2, 0, 150);
  k.ent('drone', 85, 5).ent('drone', 91, 4);
  k.gnd(94, 113);
  k.ent('guard', 101, 11).ent('hopper', 105, 11);
  k.ent('energyBig', 108, 11).ent('ammoBig', 106, 11).ent('checkpoint', 110, 11);
  k.bossRoom(113);
}
