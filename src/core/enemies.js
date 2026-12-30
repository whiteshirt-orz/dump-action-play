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

const TYPES = { walker: Walker, drone: Drone, turret: Turret, hopper: Hopper, guard: Guard };
export const isEnemy = (type) => type in TYPES;
export const createEnemy = (spawn) => new TYPES[spawn.type](spawn);
export { Enemy };
