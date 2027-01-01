// 敵とボスの弾。種類ごとの性質と、1 フレームの動き。自動プレイヤーの先読みにも同じ関数を使う。
import { moveX, moveY } from './physics.js';
import { TILE } from './constants.js';

/**
 * w, h: 当たり判定 / dmg: 攻撃力 / life: 消えるまでのフレーム数 / g: 重力
 * wall: 壁に当たったとき('die' 消える、'pass' すり抜ける、'roll' 床を転がる、'bounce' 跳ねる)
 * keep: 当たっても消えない / pop: 弾で壊せる / home: 追いかける強さ / back: 戻ってくる
 */
export const BULLETS = {
  bullet: { w: 8, h: 8, dmg: 3, life: 200 },
  orb: { w: 14, h: 14, dmg: 3, life: 260, wall: 'pass' },
  bomb: { w: 12, h: 12, dmg: 4, life: 300, g: 0.16, boom: true },
  wave: { w: 12, h: 22, dmg: 3, life: 150, keep: true },
  snow: { w: 12, h: 12, dmg: 3, life: 300, g: 0.16 },
  icicle: { w: 10, h: 22, dmg: 4, life: 300, g: 0.18, wait: 34 },
  rock: { w: 18, h: 16, dmg: 4, life: 300, g: 0.16, wait: 44, boom: true },
  shard: { w: 9, h: 9, dmg: 3, life: 200 },
  bread: { w: 15, h: 12, dmg: 3, life: 300, g: 0.17, wall: 'bounce', hop: 3.9, pop: 2 },
  fire: { w: 14, h: 20, dmg: 3, life: 170, wall: 'roll', keep: true },
  flame: { w: 14, h: 14, dmg: 3, life: 26, wall: 'pass', keep: true },
  note: { w: 13, h: 13, dmg: 3, life: 220, wall: 'pass' },
  spark: { w: 13, h: 13, dmg: 3, life: 210, wall: 'pass', home: 0.03, max: 1.7, pop: 1 },
  cutter: { w: 18, h: 14, dmg: 3, life: 260, wall: 'pass', keep: true, back: 0.06 },
  feather: { w: 14, h: 6, dmg: 3, life: 220 },
  twister: { w: 16, h: 34, dmg: 3, life: 240, keep: true },
  seed: { w: 10, h: 10, dmg: 3, life: 300, g: 0.13, thorn: true },
  petal: { w: 10, h: 9, dmg: 3, life: 260, wall: 'pass' },
  bubble: { w: 17, h: 17, dmg: 3, life: 300, wall: 'pass', home: 0.016, max: 1.1, pop: 1 },
  tide: { w: 20, h: 27, dmg: 4, life: 220, keep: true },
  missile: { w: 22, h: 11, dmg: 4, life: 220, accel: 1.035, pop: 3 },
  gear: { w: 18, h: 18, dmg: 4, life: 250, g: 0.2, wall: 'roll', turn: true },
  hand: { w: 12, h: 12, dmg: 3, life: 260, wall: 'pass' },
  ember: { w: 12, h: 12, dmg: 3, life: 130, g: 0.14, wall: 'pass' },
  boulder: { w: 24, h: 24, dmg: 5, life: 700, g: 0.2, wall: 'roll', keep: true, pop: 6 },
  toast: { w: 11, h: 11, dmg: 3, life: 200, g: 0.12 },
  spine: { w: 8, h: 8, dmg: 3, life: 140 },
};

export function makeBullet(kind, x, y, vx, vy, extra = {}) {
  const k = BULLETS[kind];
  return {
    g: 0, wall: 'die', wait: 0, ...k, kind, x: x - k.w / 2, y: y - k.h / 2, vx, vy, t: 0, dead: false, hp: k.pop ?? 0, ...extra,
  };
}

/** 1 フレーム進める。壁や床に当たって消えたら b.end に 'wall' を残す */
export function stepBullet(world, b) {
  b.t++;
  if (b.t > b.life) { b.dead = true; return; }
  if (b.wait > 0) { b.wait--; return; }
  b.vy += b.g;
  if (b.accel) b.vx *= b.accel;
  if (b.back) b.vx -= b.back * b.dir;
  if (b.home) {
    const p = world.player;
    const dx = p.cx - b.x - b.w / 2;
    const dy = p.cy - b.y - b.h / 2;
    const d = Math.hypot(dx, dy) || 1;
    b.vx += (dx / d) * b.home;
    b.vy += (dy / d) * b.home;
    const v = Math.hypot(b.vx, b.vy);
    if (v > b.max) { b.vx *= b.max / v; b.vy *= b.max / v; }
  }
  if (b.wall === 'roll' || b.wall === 'bounce') {
    if (moveX(world, b, b.vx)) {
      if (b.turn || b.wall === 'bounce') b.vx *= -1;
      else { b.dead = true; b.end = 'wall'; }
    }
    b.vy = Math.min(5.5, b.vy + (b.g ? 0 : 0.3));
    const hit = moveY(world, b, b.vy);
    if (hit === 1) {
      b.vy = b.wall === 'bounce' ? -b.hop : 0;
      b.landed = b.t;
    } else if (hit) b.vy = 0;
    return;
  }
  b.x += b.vx;
  b.y += b.vy;
  if (b.wob) b.y += Math.sin(b.t * 0.12) * b.wob;
  if (b.wall === 'die' && world.solidAt(Math.floor((b.x + b.w / 2) / TILE), Math.floor((b.y + b.h / 2) / TILE))) {
    b.dead = true;
    b.end = 'wall';
  }
}
