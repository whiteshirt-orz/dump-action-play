import { TILE, T } from './constants.js';

export const overlap = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const EPS = 0.001;

/** 横に動かす。壁に当たったら止めて、当たった側(-1/1)を返す。 */
export function moveX(world, b, dx) {
  b.x += dx;
  if (!dx) return 0;
  const ty0 = Math.floor(b.y / TILE);
  const ty1 = Math.floor((b.y + b.h - EPS) / TILE);
  const side = dx > 0 ? 1 : -1;
  const tx = Math.floor((side > 0 ? b.x + b.w - EPS : b.x) / TILE);
  for (let ty = ty0; ty <= ty1; ty++) {
    if (world.solidAt(tx, ty)) {
      b.x = side > 0 ? tx * TILE - b.w : (tx + 1) * TILE;
      return side;
    }
  }
  return 0;
}

/** 縦に動かす。着地なら 1、天井なら -1。乗った動く床は b.ride に入る。 */
export function moveY(world, b, dy) {
  const prevBottom = b.y + b.h;
  b.y += dy;
  b.ride = null;
  const tx0 = Math.floor(b.x / TILE);
  const tx1 = Math.floor((b.x + b.w - EPS) / TILE);
  if (dy < 0) {
    const ty = Math.floor(b.y / TILE);
    for (let tx = tx0; tx <= tx1; tx++) {
      if (world.solidAt(tx, ty)) {
        b.y = (ty + 1) * TILE;
        return -1;
      }
    }
    return 0;
  }
  const ty = Math.floor((b.y + b.h - EPS) / TILE);
  for (let tx = tx0; tx <= tx1; tx++) {
    const top = ty * TILE;
    if (world.solidAt(tx, ty) || (world.tile(tx, ty) === T.ONEWAY && prevBottom <= top + EPS)) {
      b.y = top - b.h;
      return 1;
    }
  }
  if (b.rides) {
    for (const m of world.movers) {
      if (b.x < m.x + m.w && b.x + b.w > m.x && prevBottom <= m.y - Math.min(0, m.vy) + 2 && b.y + b.h >= m.y) {
        b.y = m.y - b.h;
        b.ride = m;
        return 1;
      }
    }
  }
  return 0;
}

/** 左右 reach px 以内に壁があるか。-1: 左 / 1: 右 / 0: なし */
export function wallNear(world, b, reach) {
  const ys = [b.y + 4, b.y + b.h * 0.5, b.y + b.h - 5];
  for (const side of [b.face, -b.face]) {
    const tx = Math.floor((side > 0 ? b.x + b.w + reach : b.x - reach) / TILE);
    if (ys.filter((y) => world.solidAt(tx, Math.floor(y / TILE))).length >= 2) return side;
  }
  return 0;
}
