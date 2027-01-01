// 特殊武器。ボスに荷物を届けると、お礼にもらえる。撃つとその武器のエネルギーが減る。
import { ENERGY_MAX, TILE } from './constants.js';
import { moveX, moveY, overlap } from './physics.js';

/** cost: 1 回に使うエネルギー(満タンは 28) */
export const WEAPONS = {
  buster: { name: 'ショット', color: '#4be3ff', cost: 0, text: 'いつものショット。溜め撃ちもできる' },
  heat: { name: 'ヒートロール', color: '#ff7b2e', cost: 2, text: '床をつたって走る炎。壁も登る' },
  ice: { name: 'こおりつぶて', color: '#9be8ff', cost: 2, text: '3 つに広がる氷。小さい敵を凍らせる' },
  wind: { name: 'かざぐるま', color: '#7ef0b2', cost: 2, text: '行って戻る羽根。途中のアイテムも拾う' },
  seed: { name: 'タネばくだん', color: '#9fdc4a', cost: 2, text: '落ちた所にトゲの草が育ち、しばらく残る' },
  drill: { name: 'ドリルびん', color: '#e0a53a', cost: 2, text: '盾も敵もつらぬくドリル。岩も砕く' },
  clock: { name: 'スロータイマー', color: '#d9a8ff', cost: 4, text: 'まわりに広がる輪。触れた敵の動きが遅くなる' },
  bolt: { name: 'サンダーリフ', color: '#ffe14b', cost: 2, text: '近くの敵を追いかける電撃。狙わなくても当たる' },
  aqua: { name: 'アワガード', color: '#4b9bff', cost: 3, text: '弾を防ぐ泡。もう一度撃つと前へ飛ばす' },
};
export const WEAPON_IDS = Object.keys(WEAPONS);

const SPEC = {
  heat: { w: 16, h: 18, dmg: 3, boss: 2, life: 150, rehit: 30, pierce: true },
  ice: { w: 10, h: 10, dmg: 2, boss: 2, life: 60 },
  wind: { w: 22, h: 14, dmg: 2, boss: 2, life: 170, rehit: 24, pierce: true },
  seed: { w: 10, h: 10, dmg: 3, boss: 2, life: 200 },
  bush: { w: 30, h: 18, dmg: 3, boss: 2, life: 180, rehit: 34, pierce: true },
  drill: { w: 20, h: 12, dmg: 4, boss: 2, life: 110, rehit: 22, pierce: true },
  clock: { w: 20, h: 20, dmg: 1, boss: 2, life: 34, pierce: true },
  bolt: { w: 14, h: 12, dmg: 3, boss: 2, life: 90 },
  aqua: { w: 14, h: 14, dmg: 2, boss: 2, life: 420, rehit: 30, pierce: true },
};

function add(world, kind, x, y, vx, vy, extra = {}) {
  const s = SPEC[kind];
  const shot = {
    ...s, kind, weapon: kind === 'bush' ? 'seed' : kind, level: 1, x: x - s.w / 2, y: y - s.h / 2, vx, vy, t: 0, hit: new Map(), dead: false, ...extra,
  };
  world.shots.push(shot);
  return shot;
}

/** 選んでいる特殊武器を撃つ。エネルギーが足りなければ false(代わりに普通の弾が出る) */
export function fireWeapon(world, p) {
  const id = world.weapon;
  const face = p.wall ? -p.wall : p.face;
  const x = p.cx + face * 12;
  const y = p.y + 11;

  // 泡を張っている間にもう一度撃つと、前へ飛ばす。エネルギーは使わない
  const ring = world.shots.filter((s) => s.kind === 'aqua' && s.orbit);
  if (id === 'aqua' && ring.length) {
    ring.forEach((s, i) => Object.assign(s, {
      orbit: false, pierce: false, dmg: 3, t: 0, life: 90, vx: face * 4.4, vy: (i - 1) * 0.35, x: x - 7, y: y - 7 + (i - 1) * 8,
    }));
    p.shootAnim = 18;
    world.emit('weapon', x, y, { id, face, launch: true });
    return true;
  }
  const own = world.shots.filter((s) => s.weapon === id && s.kind !== 'bush');
  const limit = { ice: 6, clock: 1, wind: 1, aqua: 1 }[id] ?? 2;
  if (own.length >= limit) return true;
  if (world.energy[id] < WEAPONS[id].cost) {
    world.emit('empty', x, y);
    return false;
  }
  world.energy[id] -= WEAPONS[id].cost;
  p.shootAnim = 18;

  if (id === 'heat') add(world, 'heat', x, y, face * 3.1, 1, { dir: face });
  else if (id === 'ice') for (const a of [-0.24, 0, 0.24]) add(world, 'ice', x, y, face * 5.2 * Math.cos(a), 5.2 * Math.sin(a));
  else if (id === 'wind') add(world, 'wind', x, y, face * 5.4, 0, { dir: face });
  else if (id === 'seed') add(world, 'seed', x, y - 4, face * 3.4 + p.vx * 0.3, -1.7);
  else if (id === 'drill') add(world, 'drill', x, y, face * 1.6, 0);
  else if (id === 'clock') add(world, 'clock', p.cx, p.cy, 0, 0);
  else if (id === 'bolt') add(world, 'bolt', x, y, face * 5.6, 0);
  else if (id === 'aqua') for (let i = 0; i < 3; i++) add(world, 'aqua', p.cx, p.cy, 0, 0, { orbit: true, phase: i / 3 });
  world.emit('weapon', x, y, { id, face });
  return true;
}

const center = (s) => [s.x + s.w / 2, s.y + s.h / 2];

/** 特殊武器の弾を 1 フレーム動かす */
export function stepShot(world, s) {
  const p = world.player;
  s.t++;
  if (s.t > s.life) { s.dead = true; return; }
  switch (s.kind) {
    case 'heat': {
      // 落ちて床を走り、壁に着いたら登る
      if (!s.climb && moveX(world, s, s.vx)) s.climb = 30;
      if (s.climb) {
        s.climb--;
        if (moveY(world, s, -2.8) || !s.climb) s.dead = true;
        else if (!world.solidAt(Math.floor((s.dir > 0 ? s.x + s.w + 3 : s.x - 3) / TILE), Math.floor((s.y + s.h - 2) / TILE))) {
          s.climb = 0;
          s.x += s.dir * 3;
          s.vy = 0;
        }
      } else {
        s.vy = Math.min(5, s.vy + 0.35);
        if (moveY(world, s, s.vy)) s.vy = 0;
      }
      break;
    }
    case 'wind': {
      s.vx -= s.dir * 0.11;
      s.x += s.vx;
      if (s.t > 56) {
        const [x, y] = center(s);
        s.y += Math.max(-3, Math.min(3, (p.y + 11 - y) * 0.16));
        if (Math.abs(p.cx - x) > 8) s.vx = Math.sign(p.cx - x) * Math.min(6, Math.abs(s.vx) + 0.1);
        if (overlap(s, p)) s.dead = true;
      }
      for (const it of world.items) if (overlap(s, it)) { it.x = p.cx - it.w / 2; it.y = p.cy - it.h / 2; }
      break;
    }
    case 'seed':
      s.vy += 0.17;
      if (moveX(world, s, s.vx)) s.vx = 0;
      if (moveY(world, s, s.vy) === 1) {
        s.dead = true;
        add(world, 'bush', s.x + s.w / 2, s.y + s.h - 9, 0, 0);
        world.emit('sprout', s.x + s.w / 2, s.y + s.h);
      }
      break;
    case 'bush': break;
    case 'drill': {
      s.vx = Math.sign(s.vx) * Math.min(6.5, Math.abs(s.vx) * 1.07);
      s.x += s.vx;
      const [x, y] = center(s);
      if (world.solidAt(Math.floor(x / TILE), Math.floor(y / TILE)) && !world.breakRock(x, y)) {
        s.dead = true;
        s.wallHit = true;
      }
      break;
    }
    case 'clock': {
      const r = 14 + s.t * 3.4;
      Object.assign(s, { x: p.cx - r, y: p.cy - r, w: r * 2, h: r * 2, r });
      break;
    }
    case 'bolt': {
      const [x, y] = center(s);
      let best = null;
      for (const e of world.enemies) {
        if (!e.active || e.dead || e.hidden || (e.boss && !e.vulnerable)) continue;
        const d = Math.hypot(e.cx - x, e.cy - y);
        if (d < 200 && (!best || d < best.d)) best = { d, e };
      }
      if (best) {
        const a = Math.atan2(best.e.cy - y, best.e.cx - x);
        s.vx += (Math.cos(a) * 6 - s.vx) * 0.22;
        s.vy += (Math.sin(a) * 6 - s.vy) * 0.22;
      }
      s.x += s.vx;
      s.y += s.vy;
      break;
    }
    case 'aqua':
      if (s.orbit) {
        const a = (s.phase + s.t / 60) * Math.PI * 2;
        s.x = p.cx + Math.cos(a) * 23 - s.w / 2;
        s.y = p.cy + Math.sin(a) * 23 - s.h / 2;
        for (const b of world.bullets) {
          if (!b.keep && !b.dead && overlap(s, b)) { b.dead = true; world.emit('block', b.x + b.w / 2, b.y + b.h / 2, { level: 0 }); }
        }
      } else { s.x += s.vx; s.y += s.vy; }
      break;
    default:
      s.x += s.vx;
      s.y += s.vy;
  }
  if (['ice', 'bolt'].includes(s.kind) || (s.kind === 'aqua' && !s.orbit)) {
    const [x, y] = center(s);
    if (world.solidAt(Math.floor(x / TILE), Math.floor(y / TILE))) { s.dead = true; s.wallHit = true; }
  }
}

export const fullEnergy = (ids) => Object.fromEntries(ids.filter((i) => i !== 'buster').map((i) => [i, ENERGY_MAX]));
