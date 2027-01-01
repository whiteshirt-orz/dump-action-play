// 画面(ステージ選択、武器の一覧、結果)に置く小さな絵
import { stillBoss, BOSS } from '../render/bosses.js';
import { drawRaika, raikaReady } from '../render/raika.js';
import { weaponIcon, drawParcel } from '../render/effects.js';
import { THEMES } from '../render/backdrop.js';
import { SELECT } from '../core/stages.js';

const LOOK = { intro: 'harbor', ice: 'ice', heat: 'heat', wind: 'wind', seed: 'seed', drill: 'deep', clock: 'clock', bolt: 'neon', aqua: 'aqua', final: 'sky', raika: 'harbor' };

/** 表示の大きさに合わせて解像度を決める */
function fit(cv, w = cv.clientWidth, h = cv.clientHeight) {
  const k = Math.min(devicePixelRatio || 1, 3);
  cv.width = Math.max(1, Math.round(w * k));
  cv.height = Math.max(1, Math.round(h * k));
  return cv.getContext('2d');
}

function sky(c, w, h, id) {
  const g = c.createLinearGradient(0, 0, 0, h);
  const cols = THEMES[LOOK[id]].sky;
  cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

/** ボスの顔写真。calm なら荷物を受け取ったあとの顔 */
export function portrait(cv, id, calm = false) {
  const c = fit(cv);
  const { width: w, height: h } = cv;
  sky(c, w, h, id);
  c.fillStyle = THEMES[LOOK[id]].deep;
  c.fillRect(0, h * (calm ? 0.88 : 0.8), w, h);
  c.save();
  const s = Math.min(w / 62, h / (calm ? 62 : 70));
  c.translate(w / 2, h * (calm ? 0.9 : 0.82));
  c.scale(s, s);
  if (id === 'raika') {
    c.scale(1.3, 1.3);
    drawRaika(c, { state: 'idle', t: 0, run: 0, shoot: 0, land: 0, charge: 0 });
    if (!raikaReady()) setTimeout(() => cv.isConnected && portrait(cv, id), 200);
  } else BOSS[id](c, stillBoss(id, 20, calm ? 'calm' : 'idle'));
  c.restore();
}

export function icon(cv, id) {
  const c = fit(cv, cv.clientWidth || 38, cv.clientHeight || 38);
  weaponIcon(c, id, cv.width / 2, cv.height / 2, cv.width * 0.47);
}

/** 最後の画面: 9 人とライカの集まり */
export function scene(cv) {
  const c = fit(cv);
  const { width: w, height: h } = cv;
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [k, col] of [[0, '#5fb4ea'], [0.6, '#ffd9a8'], [1, '#ff9f7a']]) g.addColorStop(k, col);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#3c5a3c';
  c.fillRect(0, h * 0.88, w, h);
  const all = [...SELECT.slice(0, 4), 'final', null, 'intro', ...SELECT.slice(4)];
  const s = Math.min(h / 62, w / (all.length * 49));
  all.forEach((id, i) => {
    c.save();
    c.translate((w * (i + 0.5)) / all.length, h * 0.9);
    c.scale(i < 5 ? s : -s, s);
    if (id) BOSS[id](c, { ...stillBoss(id, 20 + i * 9, 'calm') });
    else { c.scale(-1.1, 1.1); drawRaika(c, { state: 'idle', t: 0, run: 0, shoot: 0, land: 0, charge: 0 }); drawParcel(c, 15, 0, 0, 0); }
    c.restore();
  });
}

