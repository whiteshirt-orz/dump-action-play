// 土・時計・音・水のステージの地形
import { T } from '../constants.js';

/** 大採掘坑: 壊せる岩、転がる大岩。地の底へ降りていく */
export function drill(L) {
  const a = L.zone('mine', '大採掘坑', 0, 80, 0, 15);
  a.gnd(0, 34).fill(0, 1, 0, 14).ent('player', 4, 11).ent('checkpoint', 4, 11).ent('sign', 12, 11, { id: 'rock' });
  a.ceil(15, 22, 7).fill(17, 18, 8, 11, T.ROCK).ent('digger', 26, 11).ent('walker', 32, 11);
  a.pit(35, 38);
  // 大岩が転がってくる坂
  a.gnd(39, 47).gnd(48, 53, 10).gnd(54, 79, 8).boulder(61, 3, -1, 260).ent('energy', 45, 11);
  a.ent('guard', 69, 7).one(64, 67, 5).fill(64, 64, 3, 4, T.ROCK).fill(67, 67, 3, 4, T.ROCK).ent('core', 65, 4);
  a.ent('checkpoint', 76, 7).ceil(0, 79, 1);

  const s = L.zone('mine', '縦坑', 80, 24, 0, 45);
  s.fill(2, 21, 2, 41, T.EMPTY).fill(0, 1, 3, 7, T.EMPTY).fill(2, 6, 8, 9);
  s.fill(2, 14, 14, 15).ent('digger', 9, 13);
  s.fill(9, 21, 21, 22).ent('turret', 19, 20).ent('energy', 11, 20);
  s.fill(2, 14, 28, 29).ent('digger', 7, 27).ent('hopper', 11, 27);
  s.fill(9, 21, 35, 36).ent('drone', 16, 31).ent('walker', 17, 34);
  s.fill(22, 23, 38, 41, T.EMPTY);

  const c = L.zone('deep', '町の真下', 104, 106, 30, 45);
  c.gnd(0, 25).ceil(0, 81, 2).ent('checkpoint', 3, 11).fill(10, 11, 3, 11, T.ROCK).ent('digger', 17, 11).ent('digger', 22, 11);
  c.spikes(26, 31);
  c.gnd(32, 50).boulder(49, 4, -1, 240).fill(40, 42, 10, 11).ent('turret', 41, 9).ent('energy', 46, 11);
  c.spikes(51, 62).mover(51, 11, 3, 0, 170).fill(57, 58, 11, 14).ent('drone', 60, 5);
  c.gnd(63, 81).ent('guard', 69, 11).fill(73, 74, 3, 11, T.ROCK).ent('ammoBig', 76, 11).ent('energyBig', 78, 11).ent('checkpoint', 80, 11).ceil(0, 81, 2);
  c.bossRoom(82);
}

/** 大時計塔: 回る歯車と振り子。塔を登る */
export function clock(L) {
  const a = L.zone('clock', '時計塔の広場', 0, 60, 30, 45);
  a.gnd(0, 15).fill(0, 1, 0, 14).ent('player', 4, 11).ent('checkpoint', 4, 11).ent('cuckoo', 15, 5);
  a.pit(16, 19);
  a.gnd(20, 36).pendulum(27, 0, 10.2, 210).ent('guard', 34, 11);
  a.pit(37, 47).wheel(42.5, 9.4, 2.6, 3, 320);
  a.gnd(48, 59).ent('energy', 50, 11).ent('cuckoo', 53, 5).ent('checkpoint', 57, 11);

  const t = L.zone('clockwork', '大時計の中', 60, 30, 0, 45);
  t.fill(2, 27, 2, 41, T.EMPTY).fill(0, 1, 38, 41, T.EMPTY).ent('walker', 14, 41);
  t.one(5, 9, 39).one(11, 15, 37).wheel(20.5, 33.5, 2.6, 3, 320);
  t.fill(2, 15, 30, 31).ent('checkpoint', 5, 29).ent('energy', 9, 29);
  t.mover(17, 29, 0, -7, 260).fill(21, 27, 22, 23).ent('turret', 26, 21);
  t.one(16, 19, 20).one(15, 18, 18).one(16, 19, 16).one(15, 18, 14).pendulum(7, 6, 8, 220, 0.75).ent('cuckoo', 10, 4);
  t.one(10, 12, 17).one(5, 8, 15).one(3, 4, 12).ent('core', 3, 11);
  t.fill(21, 27, 12, 13).fill(28, 29, 8, 11, T.EMPTY).ent('hopper', 24, 11);

  const c = L.zone('clock', '鐘の間', 90, 92, 0, 15);
  c.gnd(0, 10).ent('checkpoint', 3, 11);
  c.pit(11, 27).wheel(15, 9.4, 2.6, 3, 300).wheel(23.5, 9.4, 2.6, 3, -300).ent('cuckoo', 19, 3);
  c.gnd(28, 40).pendulum(34, 0, 10.2, 200).ent('energy', 30, 11).ent('hopper', 38, 11);
  c.pit(41, 52).fill(41, 45, 12, 12, T.CRUMBLE).fill(48, 52, 12, 12, T.CRUMBLE).pendulum(46, 0, 8, 210, 0.7);
  c.gnd(53, 67).ent('guard', 58, 11).ent('ammoBig', 62, 11).ent('energyBig', 64, 11).ent('checkpoint', 66, 11);
  c.bossRoom(68, { ceil: 0 });
}

/** ネオン街: 拍に合わせて出たり消えたりする床と、電気の柵 */
export function bolt(L) {
  const A = T.BEAT_A;
  const B = T.BEAT_B;
  const a = L.zone('neon', 'ネオン街', 0, 97, 30, 45);
  a.gnd(0, 14).fill(0, 1, 0, 14).ent('player', 4, 11).ent('checkpoint', 4, 11).ent('sign', 11, 11, { id: 'beat' });
  a.gnd(15, 20, 14).fill(15, 17, 12, 12, A).fill(18, 20, 12, 12, B); // 落ちても平気な練習場所
  a.gnd(21, 38).ent('walker', 27, 11).fill(33, 35, 10, 11).ent('speaker', 34, 9);
  a.pit(39, 50).fill(39, 41, 12, 12, A).fill(42, 44, 11, 11, B).fill(45, 47, 11, 11, A).fill(48, 50, 12, 12, B);
  a.gnd(51, 66).ent('energy', 53, 11).ent('hopper', 62, 11).fill(56, 58, 9, 9, A).fill(60, 62, 6, 6, B).one(55, 58, 4).ent('core', 56, 3);
  a.pit(67, 76).mover(67, 11, 7, 0, 260).ent('drone', 73, 4);
  const spark = { look: 'spark', on: 56 };
  a.gnd(77, 96).jet(81, 11, 7, 'up', 170, 0, spark).jet(86, 11, 7, 'up', 170, 85, spark).ent('speaker', 84, 11).ent('guard', 91, 11).ent('checkpoint', 95, 11);

  const b = L.zone('live', '真夜中のライブハウス', 97, 109, 30, 45);
  b.gnd(0, 12).ceil(0, 84, 1).ent('speaker', 9, 11);
  b.spikes(13, 27).fill(13, 15, 12, 12, A).fill(16, 18, 11, 11, B).fill(20, 22, 10, 10, A).fill(24, 27, 11, 11, B);
  b.gnd(28, 44).fill(30, 36, 12, 12, T.CONV_L).ent('walker', 34, 11).jet(37, 11, 7, 'up', 170, 0, spark).ent('energy', 39, 11);
  b.fill(40, 42, 9, 9, A).gnd(45, 60, 7).ent('speaker', 51, 6).ent('guard', 57, 6);
  b.spikes(61, 74).fill(62, 64, 10, 10, A).fill(67, 68, 11, 14).fill(70, 73, 11, 11, B).ent('drone', 70, 4);
  b.gnd(75, 84).ent('ammoBig', 77, 11).ent('energyBig', 79, 11).ent('checkpoint', 82, 11).ceil(0, 84, 1);
  b.bossRoom(85);
}

/** 水没水道局: 水の中では高くゆっくり跳べる */
export function aqua(L) {
  const a = L.zone('aqua', '水没水道局', 0, 42, 0, 15);
  const steam = { look: 'steam' };
  a.gnd(0, 41).fill(0, 1, 0, 14).ent('player', 4, 11).ent('checkpoint', 4, 11).jet(13, 11, 5, 'up', 180, 0, steam).ent('walker', 18, 11);
  a.fill(22, 24, 10, 11).ent('turret', 23, 9).jet(28, 3, 9, 'down', 180, 0, steam).ent('hopper', 34, 11).ent('sign', 38, 11, { id: 'water' });
  a.ceil(0, 41, 2);

  const s = L.zone('flooded', '沈んだ縦穴', 42, 26, 0, 45);
  s.fill(2, 23, 2, 41, T.EMPTY).fill(0, 1, 8, 11, T.EMPTY).fill(2, 5, 12, 13).water(2, 23, 15, 41);
  s.fill(8, 18, 19, 20).ent('puffer', 13, 16).ent('fish', 20, 24);
  s.fill(2, 6, 26, 27).ent('core', 3, 25).fill(13, 23, 27, 28).ent('energy', 21, 26).ent('fish', 8, 31);
  s.fill(4, 15, 34, 35).ent('puffer', 19, 32).ent('checkpoint', 20, 41);
  s.fill(24, 25, 36, 41, T.EMPTY).water(24, 25, 36, 41);

  const c = L.zone('flooded', '水底の配管', 68, 110, 30, 45);
  c.gnd(0, 12).ceil(0, 72, 1).water(0, 72, 4, 14).ent('fish', 9, 7);
  c.spikes(13, 21).fill(17, 17, 10, 14).ent('puffer', 19, 6);
  c.gnd(22, 34, 9).ent('guard', 29, 8).ent('energy', 25, 8);
  c.spikes(35, 47).wind(35, 47, 2, 13, 0.45).fill(40, 41, 8, 14).ent('fish', 44, 5);
  c.gnd(48, 60).ent('lobber', 54, 11).ent('puffer', 57, 6).ent('energy', 50, 11).fill(61, 64, 9, 11);
  c.gnd(61, 64, 9).gnd(65, 72).fill(68, 70, 8, 11).gnd(71, 74, 4);
  c.ceil(0, 74, 1);
  c.gnd(75, 85).ent('ammoBig', 78, 11).ent('energyBig', 80, 11).ent('checkpoint', 83, 11);
  c.bossRoom(86);
}
