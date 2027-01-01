// ステージの仕掛け。位置と当たり判定は時刻だけで決まるので、先読みと描画で同じ関数を使える。
import { TILE } from './constants.js';

/** 炎や蒸気の噴き出し: 'off' 止まっている / 'warn' もうすぐ / 'on' 出ている */
export function jetState(g, time) {
  const k = (time + g.phase) % g.period;
  if (k < g.on) return 'on';
  return k > g.period - 36 ? 'warn' : 'off';
}

export function jetBox(g) {
  const len = g.len * TILE;
  if (g.dir === 'up') return { x: g.x - 7, y: g.y - len, w: 14, h: len };
  if (g.dir === 'down') return { x: g.x - 7, y: g.y, w: 14, h: len };
  return g.dir === 'right' ? { x: g.x, y: g.y - 7, w: len, h: 14 } : { x: g.x - len, y: g.y - 7, w: len, h: 14 };
}

/** 振り子のおもりの中心 */
export function pendulumAt(g, time) {
  const a = Math.sin(((time + g.phase) / g.period) * Math.PI * 2) * g.amp;
  return { x: g.x + Math.sin(a) * g.len * TILE, y: g.y + Math.cos(a) * g.len * TILE, a };
}

/** その時刻に触れると痛い場所 */
export function hazardBox(g, time) {
  if (g.type === 'jet') return jetState(g, time) === 'on' ? { ...jetBox(g), dmg: 4 } : null;
  if (g.type === 'pendulum') {
    const c = pendulumAt(g, time);
    return { x: c.x - 11, y: c.y - 11, w: 22, h: 22, dmg: 4 };
  }
  return null;
}

/** 決まった間隔で弾を出す仕掛けと、真下を通ると落ちるつらら */
export function updateGimmick(world, g) {
  const p = world.player;
  const near = Math.abs(g.x - p.cx) < 300 && Math.abs(g.y - p.cy) < 260;
  if (g.type === 'icicle') {
    if (g.cool > 0) g.cool--;
    else if (Math.abs(g.x - p.cx) < 34 && p.y > g.y && p.y - g.y < 190) {
      world.enemyShot('icicle', g.x, g.y + 11, 0, 0);
      g.cool = 210;
    }
  } else if (g.type === 'ember') {
    if (near && (world.time + g.phase) % g.period === 0) world.enemyShot('ember', g.x, g.y, 0, -g.power);
  } else if (g.type === 'boulder') {
    if (near && (world.time + g.phase) % g.period === 0) world.enemyShot('boulder', g.x, g.y - 12, g.dir * 1.7 * world.diff.speed, 0);
  } else if (g.type === 'jet' && near && (world.time + g.phase) % g.period === 0) world.emit('jet', g.x, g.y, { look: g.look });
}
