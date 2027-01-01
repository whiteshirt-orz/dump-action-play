import { TILE } from './constants.js';
import { moveX, moveY } from './physics.js';

/** 雑魚敵の共通部分。x,y は左上、生成時は足元中央で渡す。 */
class Enemy {
  constructor(spawn, w, h, hp, dmg) {
    Object.assign(this, {
      type: spawn.type, w, h, hp, dmg, x: spawn.x - w / 2, y: spawn.y - h, vx: 0, vy: 0,
      face: -1, t: 0, flash: 0, dead: false, active: false, grounded: false,
    });
  }

  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  /** 弾を防いだら 'block'、通ったら 'hit' */
  takeHit(world, shot) {
    this.hp -= shot.dmg;
    this.flash = 6;
    if (this.hp <= 0) this.die(world);
    return 'hit';
  }

  die(world) {
    this.dead = true;
    world.kills++;
    world.emit('explode', this.cx, this.cy, { size: 1 });
    if (world.rng() < world.diff.drop) world.dropEnergy(this.cx, this.cy);
  }

  gravity(world) {
    this.vy = Math.min(5, this.vy + 0.26);
    const hit = moveY(world, this, this.vy);
    this.grounded = hit === 1;
    if (hit) this.vy = 0;
  }

  /** 進む先に足場があるか */
  floorAhead(world, dir) {
    const tx = Math.floor((dir > 0 ? this.x + this.w + 2 : this.x - 2) / TILE);
    return world.solidAt(tx, Math.floor((this.y + this.h + 2) / TILE));
  }

  facePlayer(world) { this.face = world.player.cx < this.cx ? -1 : 1; }

  aim(world, speed) {
    const dx = world.player.cx - this.cx;
    const dy = world.player.cy - this.cy;
    const d = Math.hypot(dx, dy) || 1;
    return [(dx / d) * speed, (dy / d) * speed];
  }
}

/** コロ: 転がって往復する */
class Walker extends Enemy {
  constructor(s) { super(s, 18, 18, 2, 3); }
  update(world) {
    this.vx = this.face * 0.75 * world.diff.speed;
    if (this.grounded && !this.floorAhead(world, this.face)) this.face *= -1;
    else if (moveX(world, this, this.vx)) this.face *= -1;
    this.gravity(world);
  }
}

/** フワ: 漂いながら近づき、ときどき弾を撃つ */
class Drone extends Enemy {
  constructor(s) { super(s, 18, 14, 2, 3); this.homeY = this.y; }
  update(world) {
    this.facePlayer(world);
    const dx = world.player.cx - this.cx;
    const want = Math.abs(dx) > 70 ? Math.sign(dx) * 0.7 * world.diff.speed : 0;
    this.vx += (want - this.vx) * 0.04;
    this.x += this.vx;
    this.y = this.homeY + Math.sin(this.t * 0.05) * 10;
    if (this.t % 130 === 100 && Math.abs(dx) < 190) {
      const [vx, vy] = this.aim(world, 1.7 * world.diff.speed);
      world.enemyShot('bullet', this.cx, this.cy + 6, vx, vy);
    }
  }
}

/** トーチ: その場で水平に2連射する */
class Turret extends Enemy {
  constructor(s) { super(s, 20, 20, 3, 3); }
  update(world) {
    this.facePlayer(world);
    const c = this.t % 140;
    this.open = c > 60 && c < 125;
    if ((c === 90 || c === 106) && Math.abs(world.player.cx - this.cx) < 220) {
      world.enemyShot('bullet', this.cx + this.face * 12, this.y + 8, this.face * 2.2 * world.diff.speed, 0);
    }
  }
}

/** ピョン: しゃがんでから飛びかかる */
class Hopper extends Enemy {
  constructor(s) { super(s, 18, 20, 3, 3); this.wait = 50; }
  update(world) {
    if (this.grounded) {
      this.vx = 0;
      this.facePlayer(world);
      if (--this.wait <= 0) {
        this.vy = -4.6;
        this.grounded = false;
        this.vx = this.face * 1.5 * world.diff.speed;
        this.wait = 62;
      }
    }
    moveX(world, this, this.vx);
    this.gravity(world);
  }
}

/** ガード: 盾が小さい弾をはじく。溜め撃ちで盾が割れる */
class Guard extends Enemy {
  constructor(s) { super(s, 18, 28, 4, 4); this.shield = true; }
  update(world) {
    if (this.t % 40 === 0) this.facePlayer(world);
    const near = Math.abs(world.player.cx - this.cx);
    this.vx = near > 60 && near < 190 && this.floorAhead(world, this.face) ? this.face * 0.45 : 0;
    moveX(world, this, this.vx);
    this.gravity(world);
    if (this.t % 150 === 110 && near < 200) {
      world.enemyShot('bullet', this.cx + this.face * 14, this.y + 9, this.face * 2 * world.diff.speed, 0);
    }
  }
  takeHit(world, shot) {
    const front = Math.sign(shot.vx) !== this.face;
    if (this.shield && front) {
      if (shot.level === 0) return 'block';
      this.shield = false;
      world.emit('shieldBreak', this.cx + this.face * 10, this.cy);
      shot = { ...shot, dmg: shot.dmg - 1 };
    }
    return super.takeHit(world, shot);
  }
}

/** ポイ: 動かず、山なりに物を投げる */
class Lobber extends Enemy {
  constructor(s) { super(s, 20, 24, 3, 3); }
  update(world) {
    this.facePlayer(world);
    const c = this.t % 130;
    this.wind = c > 64 && c < 90;
    const dx = world.player.cx - this.cx;
    if (c === 90 && Math.abs(dx) < 210) {
      world.enemyShot('snow', this.cx, this.y - 2, Math.max(-3, Math.min(3, dx / 54)), -4.2);
      world.emit('lob', this.cx, this.y);
    }
    this.gravity(world);
  }
}

/** トースタ: 上へトーストを 2 枚飛ばす */
class Toaster extends Enemy {
  constructor(s) { super(s, 24, 18, 3, 3); }
  update(world) {
    this.facePlayer(world);
    const c = this.t % 150;
    this.wind = c > 70 && c < 100;
    if (c === 100 && Math.abs(world.player.cx - this.cx) < 210) {
      for (const v of [0.8, 1.7]) world.enemyShot('toast', this.cx, this.y - 4, this.face * v * world.diff.speed, -4.2);
      world.emit('lob', this.cx, this.y);
    }
    this.gravity(world);
  }
}

/** スピーカ: 斜めに音を飛ばす。フグ: ふくらんで針を飛ばす(浮いている) */
class Radial extends Enemy {
  constructor(s) {
    super(s, 20, 22, 3, 3);
    this.float = s.type === 'puffer';
    this.homeY = this.y;
  }
  update(world) {
    this.facePlayer(world);
    const c = this.t % 160;
    this.wind = c > 76 && c < 130;
    if (this.float) this.y = this.homeY + Math.sin(this.t * 0.04) * 8;
    else this.gravity(world);
    if (c === 112 && Math.hypot(world.player.cx - this.cx, world.player.cy - this.cy) < 210) {
      const list = this.float ? [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3 + 0.5) : [-2.5, -0.64, -0.12, -3.02];
      for (const a of list) {
        world.enemyShot(this.float ? 'spine' : 'note', this.cx, this.cy, Math.cos(a) * 1.6 * world.diff.speed, Math.sin(a) * 1.6 * world.diff.speed, { life: 130 });
      }
      world.emit(this.float ? 'enemyShoot' : 'note', this.cx, this.cy);
    }
  }
}

/** トビー: 高い所で待ち、弧を描いて飛びかかる */
class Swooper extends Enemy {
  constructor(s) { super(s, 22, 14, 2, 3); this.homeY = this.y; this.dive = 0; this.wait = 30; }
  update(world) {
    const p = world.player;
    if (!this.dive) {
      this.facePlayer(world);
      this.y += (this.homeY + Math.sin(this.t * 0.06) * 5 - this.y) * 0.1;
      if (--this.wait <= 0 && Math.abs(p.cx - this.cx) < 130 && p.cy > this.cy) {
        this.dive = 1;
        this.depth = Math.min(130, p.cy - this.homeY - 4);
        this.vx = this.face * 2.1 * world.diff.speed;
        world.emit('swoop', this.cx, this.cy);
      }
      return;
    }
    this.dive++;
    this.x += this.vx;
    const k = this.dive / 78;
    const ny = this.homeY + Math.sin(Math.min(1, k) * Math.PI) * this.depth;
    this.vy = ny - this.y;
    this.y = ny;
    if (k >= 1) { this.dive = 0; this.wait = 70; this.vx = 0; this.vy = 0; }
  }
}

/** パクリ: 近づくと首を伸ばしてかみつく草 */
class Snapper extends Enemy {
  constructor(s) { super(s, 20, 16, 3, 4); this.base = s.y; this.up = 0; }
  update(world) {
    this.facePlayer(world);
    const near = Math.abs(world.player.cx - this.cx) < 84 && Math.abs(world.player.cy - this.base) < 110;
    const c = this.t % 120;
    this.wind = near && c > 40 && c < 64;
    const want = c >= 64 && c < 100 && (near || this.up > 0.3) ? 1 : 0;
    if (want && this.up < 0.1) world.emit('snap', this.cx, this.y);
    this.up += (want - this.up) * 0.14;
    this.h = 16 + this.up * 32;
    this.y = this.base - this.h;
  }
}

/** ギョロ: 波を描いて泳ぎ、壁で折り返す */
class Fish extends Enemy {
  constructor(s) { super(s, 22, 13, 2, 3); this.homeY = this.y; }
  update(world) {
    this.vx = this.face * 1.15 * world.diff.speed;
    if (moveX(world, this, this.vx)) this.face *= -1;
    const ny = this.homeY + Math.sin(this.t * 0.045) * 18;
    this.vy = ny - this.y;
    this.y = ny;
  }
}

/** ホリ: 地中で待ち伏せし、近づくと飛び出して追ってくる */
class Digger extends Enemy {
  constructor(s) { super(s, 20, 18, 3, 3); this.hidden = true; }
  update(world) {
    const dx = world.player.cx - this.cx;
    if (this.hidden) {
      if (!this.rise && Math.abs(dx) < 74 && Math.abs(world.player.cy - this.cy) < 60) this.rise = 1;
      if (this.rise && ++this.rise > 32) {
        this.hidden = false;
        this.vy = -3.6;
        this.facePlayer(world);
        world.emit('dust', this.cx, this.y + this.h);
      }
      return;
    }
    if (this.grounded && this.t % 60 === 0) this.facePlayer(world);
    this.vx = this.grounded && this.floorAhead(world, this.face) ? this.face * 1.05 * world.diff.speed : this.grounded ? 0 : this.vx;
    moveX(world, this, this.vx);
    this.gravity(world);
  }
}

/** ポッポ: まっすぐ横切りながら歯車を落とす */
class Cuckoo extends Enemy {
  constructor(s) { super(s, 20, 16, 2, 3); this.homeY = this.y; this.homeX = this.x; }
  update(world) {
    const dx = world.player.cx - this.cx;
    if (!this.turn) { this.facePlayer(world); this.turn = 1; }
    if (Math.abs(this.x - this.homeX) > 120 && Math.sign(this.x - this.homeX) === this.face) this.face *= -1;
    this.vx = this.face * 1.2 * world.diff.speed;
    if (moveX(world, this, this.vx)) this.face *= -1;
    this.y = this.homeY + Math.sin(this.t * 0.12) * 3;
    if (this.cool > 0) this.cool--;
    else if (Math.abs(dx) < 26 && world.player.cy > this.cy) {
      world.enemyShot('toast', this.cx, this.y + this.h, this.vx * 0.3, 0.4, { kind: 'nut' });
      this.cool = 90;
    }
  }
}

const TYPES = {
  walker: Walker, drone: Drone, turret: Turret, hopper: Hopper, guard: Guard, lobber: Lobber, toaster: Toaster,
  speaker: Radial, puffer: Radial, swooper: Swooper, snapper: Snapper, fish: Fish, digger: Digger, cuckoo: Cuckoo,
};
export const isEnemy = (type) => type in TYPES;
export const createEnemy = (spawn) => new TYPES[spawn.type](spawn);
export { Enemy };
