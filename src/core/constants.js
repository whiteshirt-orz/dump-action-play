// ゲームの手触りを決める数値。単位は px/フレーム(60fps 固定)。
export const TILE = 16;

export const PHY = {
  gravity: 0.26,
  maxFall: 5.8,
  walk: 1.9,
  accel: 0.45,
  jump: 5.5,
  jumpCut: 1.4, // ボタンを離したときに残す上昇速度
  coyote: 7, // 足場を離れたあともジャンプできる猶予
  buffer: 8, // 着地直前のジャンプ入力を覚えておく猶予
  dash: 3.8,
  dashMin: 14,
  dashMax: 28,
  airDash: 17,
  wallSlide: 1.25,
  wallReach: 3,
  kickX: 2.0,
  kickY: 5.2,
  kickLock: 8,
};

export const DIFF = {
  easy: {
    id: 'easy', hp: 20, dmg: 0.5, inv: 120, autoCharge: true, pitKills: false,
    bossHp: 32, bossRest: 58, drop: 0.5, speed: 0.85, lives: 3,
  },
  normal: {
    id: 'normal', hp: 16, dmg: 1, inv: 80, autoCharge: false, pitKills: true,
    bossHp: 40, bossRest: 42, drop: 0.28, speed: 1, lives: 3,
  },
};

export const CHARGE = { mid: 28, full: 78, autoMid: 40, autoFull: 96 };
export const SHOT = [
  { dmg: 1, w: 10, h: 6, speed: 6.4 },
  { dmg: 2, w: 16, h: 12, speed: 6.8 },
  { dmg: 4, w: 26, h: 22, speed: 7.2 },
];

export const T = { EMPTY: 0, SOLID: 1, ONEWAY: 2, SPIKE: 3, CONV_L: 4, CONV_R: 5, CRUMBLE: 6, GATE: 7,
  ICE: 8, // すべる床
  LAVA: 9, // 触れると痛い(トゲと同じ扱い)
  SPRING: 10, // 乗ると高く跳ねる
  ROCK: 11, // 弾で壊せる岩
  BEAT_A: 12, // 拍に合わせて出たり消えたりする床。A と B は交互
  BEAT_B: 13,
};

/** 拍の床の周期。A と B が少しだけ重なる時間を作り、乗り移りやすくする */
export const BEAT = { period: 200, on: 116 };
export const beatOn = (t, time) => (time + (t === T.BEAT_B ? BEAT.period / 2 : 0)) % BEAT.period < BEAT.on;

export const WATER = { gravity: 0.45, maxFall: 2.3, jump: 4.7 };
export const SPRING_V = 7.7;
export const ENERGY_MAX = 28; // 特殊武器 1 つのエネルギー
export const CORE_HP = 2; // コア 1 つで増える最大体力
