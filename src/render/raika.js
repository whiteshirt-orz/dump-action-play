// 主人公ライカの絵。scripts/build-sprites.py が作った画像のコマを選んで描く。原点は足元中央、右向き。
import { glow, TAU } from './draw.js';

const CELL = 112; // 1 コマの大きさ(ドット)
const COLS = 5;
const AX = 56; // コマの中の足元中央
const AY = 104;
const UNIT = 0.32; // 1 ドットの、ゲーム内での長さ。立ちの身長が約 31 になる
const UP = 3; // にじまないよう、先に整数倍してから画面の大きさへ縮める

const POSE = { idle: 0, run: 1, jump: 5, fall: 6, dash: 7, wall: 8, hurt: 9 };
const SHOOT = { idle: 10, run: 11, jump: 15, fall: 16, dash: 17, wall: 18 };

let sheet = null;
function load(retry = 0) {
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement('canvas');
    cv.width = img.width * UP;
    cv.height = img.height * UP;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(img, 0, 0, cv.width, cv.height);
    sheet = cv;
  };
  img.onerror = () => { if (retry < 5) setTimeout(load, 1000 * (retry + 1), retry + 1); };
  img.src = new URL('../../img/raika.png', import.meta.url).href;
}
load();

export const raikaReady = () => sheet !== null;

/** pose は state / run / t / shoot / land / charge を持つ */
export function drawRaika(c, pose) {
  const { state, t } = pose;
  const shooting = pose.shoot > 0 && state in SHOOT;
  let frame = (shooting ? SHOOT : POSE)[state];
  if (state === 'run') frame += Math.floor(((pose.run * 0.105) / (TAU / 4)) % 4);

  if (sheet) {
    // 立っているときの息づかい、着地の沈み、撃った反動
    let sy = 1;
    if (state === 'idle') sy = pose.land ? 0.92 : 1 + Math.sin(t * 0.06) * 0.008;
    const back = shooting ? Math.max(0, pose.shoot - 13) * (state === 'wall' ? 0.25 : -0.25) : 0;
    const size = CELL * UP;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(sheet, (frame % COLS) * size, Math.floor(frame / COLS) * size, size, size,
      -AX * UNIT + back, -AY * UNIT * sy, CELL * UNIT, CELL * UNIT * sy);
  }

  if (pose.charge) {
    const r = pose.charge === 2 ? 17 : 11;
    const col = pose.charge === 2 ? '#ffd640' : '#4be3ff';
    glow(c, 0, -14, r + Math.sin(t * 0.7) * 3, col, pose.quiet ? 0.28 : 0.6);
    if (!pose.quiet || pose.charge === 2) {
      for (let i = 0; i < 4; i++) {
        const k = ((t * 0.045 + i * 0.25) % 1);
        const an = i * 2.4 + Math.floor(t * 0.045 + i * 0.25) * 1.7;
        const d = (1 - k) * 21 + 4;
        glow(c, Math.cos(an) * d, -14 + Math.sin(an) * d, 3.2, col, k * (pose.quiet ? 0.6 : 1));
      }
    }
  }
}
