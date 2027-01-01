// 氷・炎・風・植物のステージの地形
import { T } from '../constants.js';

/** 白銀ゲレンデ: すべる床と、落ちてくるつらら */
export function ice(L) {
  const a = L.zone('ice', '白銀ゲレンデ', 0, 120, 30, 45);
  a.gnd(0, 13).fill(0, 1, 0, 14).ent('player', 4, 11).ent('checkpoint', 4, 11).ent('sign', 9, 11, { id: 'ice' });
  a.ice(14, 30).fill(26, 28, 11, 11).ent('walker', 22, 11);
  a.pit(31, 33);
  a.ice(34, 48).fill(38, 40, 10, 11).ent('lobber', 39, 9).ent('energy', 45, 11);
  a.pit(49, 52);
  a.gnd(53, 60).ent('hopper', 57, 11);
  // 雪の丘
  a.ice(61, 68, 10).ice(69, 80, 8).ent('lobber', 77, 7).ent('drone', 66, 4);
  a.one(70, 72, 5).one(75, 77, 3).ent('core', 76, 2);
  a.ice(81, 88, 11).ent('walker', 85, 10);
  a.pit(89, 98).mover(90, 11, 5, 0, 200).ent('drone', 95, 5);
  a.gnd(99, 119).ent('energy', 102, 11).ent('guard', 107, 11).ent('checkpoint', 115, 11);

  const b = L.zone('icecave', '氷の洞くつ', 120, 113, 30, 45);
  b.ice(0, 15).ceil(0, 88, 2).icicle(3, 5, 9, 13).ent('walker', 12, 11);
  b.spikes(16, 18).ice(19, 27).icicle(3, 22, 25);
  b.spikes(28, 35).fill(31, 32, 12, 12, T.ICE).fill(31, 32, 13, 14);
  b.gnd(36, 40).fill(39, 40, 10, 11).ice(41, 54, 8).icicle(3, 45, 49).ent('guard', 51, 7).ent('energy', 53, 7);
  b.ice(55, 70).icicle(3, 58, 61, 65).ent('hopper', 62, 11).ent('lobber', 69, 11);
  b.spikes(71, 80).mover(72, 11, 4, 0, 180);
  b.gnd(81, 88).ceil(0, 88, 2).ent('ammoBig', 82, 11).ent('energyBig', 84, 11).ent('checkpoint', 86, 11);
  b.bossRoom(89);
}

/** 火山ベーカリー: 溶岩、噴き出す炎、コンベア */
export function heat(L) {
  const a = L.zone('heat', '火山ベーカリー', 0, 93, 30, 45);
  a.gnd(0, 14).fill(0, 1, 0, 14).ent('player', 4, 11).ent('checkpoint', 4, 11);
  a.lava(15, 17).gnd(18, 34).jet(21, 11, 4, 'up', 180).ent('toaster', 26, 11).ent('walker', 31, 11);
  a.lava(35, 44).fill(39, 40, 11, 14).ember(37, 150).ember(42, 150, 75);
  a.gnd(45, 62).fill(48, 57, 12, 12, T.CONV_L).fill(45, 62, 0, 1).jet(50, 2, 10, 'down', 190, 0).jet(55, 2, 10, 'down', 190, 95).ent('toaster', 60, 11);
  a.one(58, 61, 9).one(53, 56, 6).one(58, 60, 4).ent('core', 59, 3);
  a.lava(63, 74).mover(63, 11, 3, 0, 170).mover(71, 11, 0, -3, 170).ember(69, 140);
  a.gnd(75, 92).ent('energy', 77, 11).ent('guard', 83, 11).ent('checkpoint', 90, 11);

  const b = L.zone('oven', '大石窯の中', 93, 111, 30, 45);
  b.gnd(0, 18).fill(9, 18, 12, 12, T.CONV_R).ent('walker', 12, 11).ent('hopper', 16, 11);
  b.lava(19, 22).gnd(23, 34).fill(26, 29, 10, 11).ent('turret', 28, 9).jet(32, 11, 6, 'up', 170);
  b.lava(35, 46).fill(35, 46, 12, 12, T.CRUMBLE).ember(38, 160).ember(43, 160, 80).ent('drone', 42, 5);
  b.gnd(47, 66).fill(51, 53, 10, 11).ent('toaster', 52, 9).jet(57, 11, 6, 'up', 180, 0).jet(61, 11, 6, 'up', 180, 90).ent('energy', 59, 11).ent('guard', 65, 11);
  b.lava(67, 76).wheel(72, 9.4, 2.6, 3, 300);
  b.gnd(77, 87).ent('ammoBig', 79, 11).ent('energyBig', 81, 11).ent('checkpoint', 84, 11).ceil(0, 87, 1);
  b.bossRoom(87);
}

/** 風車の谷: 追い風、向かい風、吹き上げる風。塔の中を風で登る */
export function wind(L) {
  const a = L.zone('wind', '風車の谷', 0, 86, 30, 45);
  a.gnd(0, 14).fill(0, 1, 0, 14).ent('player', 4, 11).ent('checkpoint', 4, 11).ent('sign', 10, 11, { id: 'wind' });
  a.pit(15, 20).wind(12, 30, 0, 14, 0.6);
  a.gnd(21, 34).ent('swooper', 29, 5).ent('walker', 32, 11);
  a.pit(35, 45).wheel(40.5, 9.4, 2.6, 3, 320);
  a.gnd(46, 60).wind(47, 60, 0, 14, -0.6).fill(49, 50, 10, 11).ent('hopper', 56, 11).ent('energy', 53, 11);
  a.pit(61, 70).wind(61, 70, 1, 15, 0, 0.42).ent('swooper', 69, 3).one(64, 67, 3).ent('core', 66, 2);
  a.gnd(71, 85).ent('guard', 77, 11).ent('checkpoint', 83, 11);

  const t = L.zone('windmill', '大風車の中', 86, 26, 0, 45);
  t.fill(2, 23, 2, 41, T.EMPTY).fill(0, 1, 38, 41, T.EMPTY);
  t.ent('walker', 12, 41).wind(18, 22, 26, 41, 0, 0.42);
  t.fill(2, 16, 29, 30).ent('turret', 12, 28).ent('checkpoint', 8, 28);
  t.wind(3, 6, 14, 28, 0, 0.42);
  t.fill(8, 23, 17, 18).ent('hopper', 16, 16).ent('energy', 22, 16);
  t.wind(13, 16, 5, 16, 0, 0.42).ent('swooper', 9, 6);
  t.fill(19, 23, 12, 13).fill(24, 25, 8, 11, T.EMPTY);

  const c = L.zone('windtop', '天空の羽根', 112, 103, 0, 15);
  c.gnd(0, 10).ent('checkpoint', 3, 11);
  c.pit(11, 18).wind(9, 20, 0, 14, 0.5).one(14, 15, 12);
  c.gnd(19, 26).ent('lobber', 25, 11);
  c.pit(27, 45).wheel(31.5, 9.4, 2.6, 3, 300).wheel(41, 9.4, 2.6, 3, -300).ent('swooper', 36, 3);
  c.gnd(46, 57).wind(46, 57, 0, 14, -0.5).ent('energy', 48, 11).ent('guard', 54, 11);
  c.pit(58, 67).wind(58, 67, 1, 15, 0, 0.42).ent('swooper', 66, 3);
  c.gnd(68, 78).ent('ammoBig', 71, 11).ent('energyBig', 73, 11).ent('checkpoint', 76, 11);
  c.bossRoom(79, { ceil: 0 });
}

/** 大温室: 跳ねるキノコと、かみつく草 */
export function seed(L) {
  const a = L.zone('seed', '大温室', 0, 110, 30, 45);
  a.gnd(0, 19).fill(0, 1, 0, 14).ent('player', 4, 11).ent('checkpoint', 4, 11).ent('snapper', 12, 11).ent('sign', 15, 11, { id: 'spring' });
  a.spring(18, 12, 19).gnd(20, 34, 7).ent('walker', 26, 6).ent('snapper', 32, 6);
  a.gnd(35, 44).ent('hopper', 40, 11).ent('energy', 37, 11);
  a.spikes(45, 52).fill(48, 49, 12, 14).spring(48, 12, 49);
  a.gnd(53, 68).ent('snapper', 57, 11).ent('lobber', 66, 11).spring(61).one(59, 63, 6).ent('core', 61, 5);
  a.spikes(69, 80).fill(71, 73, 12, 12, T.CRUMBLE).fill(76, 78, 12, 12, T.CRUMBLE).ent('drone', 75, 5);
  a.gnd(81, 109).spring(86).fill(88, 91, 7, 11).ent('snapper', 89, 6).ent('energy', 94, 11).ent('guard', 98, 11).ent('checkpoint', 106, 11);

  const b = L.zone('jungle', 'つるの迷い道', 110, 107, 30, 45);
  b.gnd(0, 12).ent('snapper', 7, 11).ent('swooper', 11, 4);
  b.spikes(13, 26).fill(16, 17, 12, 14).spring(16, 12, 17).fill(22, 23, 11, 14).spring(22, 11, 23);
  b.gnd(27, 40, 9).ent('hopper', 33, 8).ent('lobber', 38, 8);
  b.gnd(41, 56).ent('snapper', 46, 11).ent('energy', 49, 11).ent('swooper', 50, 4).spring(54, 12, 55);
  b.gnd(57, 62, 6).ent('snapper', 60, 5);
  b.spikes(63, 72).mover(63, 11, 5, 0, 200).ent('drone', 69, 4);
  b.gnd(73, 83).ent('ammoBig', 75, 11).ent('energyBig', 77, 11).ent('checkpoint', 80, 11).ceil(0, 82, 0);
  b.bossRoom(83);
}
