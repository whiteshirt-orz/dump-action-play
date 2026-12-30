const k = (...n) => n.map((x) => `<kbd>${x}</kbd>`).join('');
/** 案内板の文。[キーボード, タッチ] */
export const HINTS = {
  move: [`${k('←', '→')} で移動、${k('Z')} でジャンプ。長く押すと高く跳ぶ`, '左の矢印で移動、ジャンプは長く押すと高く跳ぶ'],
  shot: [`${k('X')} でショット。敵を撃とう`, 'ショットで敵を撃とう'],
  dash: [`${k('C')} でダッシュ。ダッシュ中に ${k('Z')} で遠くへ跳べる`, 'ダッシュ中にジャンプすると、遠くへ跳べる'],
  kick: [`壁に向かって跳び、壁に触れたら ${k('Z')} で蹴り上がる。くり返して登ろう`, '壁に向かって跳び、触れたらもう一度ジャンプ。くり返して登ろう'],
  charge: [`盾には溜め撃ち。${k('X')} を押し続けて離す`, '盾には溜め撃ち。ショットを押し続けて離す'],
  chargeAuto: [`盾には溜め撃ち。体が光ったら ${k('X')} を押す`, '盾には溜め撃ち。体が光ったらショットを押す'],
};

export const time = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  on: svg('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/>'),
  off: svg('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="m17 9.5 5 5m0-5-5 5"/>'),
  pause: svg('<path d="M8 5v14M16 5v14" stroke-width="4"/>'),
};
