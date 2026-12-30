import { PHY, CHARGE, SHOT, TILE, T } from './constants.js';
import { moveX, moveY, wallNear } from './physics.js';

export class Player {
  constructor(world, x, feetY) {
    Object.assign(this, {
      w: 12, h: 26, x: x - 6, y: feetY - 26, vx: 0, vy: 0, face: 1, rides: true, ride: null,
      hp: world.maxHp, inv: 0, hurt: 0, grounded: true, coyote: 0, buffer: 0,
      dash: 0, dashHeld: 0, airDashed: false, momentum: false, lock: 0, jumping: false,
      wall: 0, charge: 0, hold: 0, shootAnim: 0, run: 0, landAnim: 0, state: 'idle', dead: false,
    });
    this.safe = { x: this.x, y: this.y };
  }

  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  chargeLevel(world) {
    const auto = world.diff.autoCharge;
    if (this.charge >= (auto ? CHARGE.autoFull : CHARGE.full)) return 2;
    if (this.charge >= (auto ? CHARGE.autoMid : CHARGE.mid)) return 1;
    return 0;
  }

  update(world, inp) {
    if (this.inv > 0) this.inv--;
    if (this.shootAnim > 0) this.shootAnim--;
    if (this.landAnim > 0) this.landAnim--;
    if (this.lock > 0) this.lock--;

    this.buffer = inp.pressed.jump ? PHY.buffer : Math.max(0, this.buffer - 1);
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);

    if (this.hurt > 0) {
      this.hurt--;
      this.vx = -this.face * 1.1;
      this.dash = 0;
    } else {
      this.move(world, inp, dir);
      this.shoot(world, inp);
    }

    // 重力
    if (this.dash > 0 && this.dashAir) this.vy = 0;
    else {
      this.vy = Math.min(PHY.maxFall, this.vy + PHY.gravity);
      if (this.wall && this.vy > PHY.wallSlide) this.vy = PHY.wallSlide;
    }

    // 動く床とコンベアに運ばれる
    if (this.ride) moveX(world, this, this.ride.vx);
    if (this.grounded && !this.ride) {
      const under = world.tile(Math.floor(this.cx / TILE), Math.floor((this.y + this.h + 1) / TILE));
      if (under === T.CONV_L) moveX(world, this, -0.8);
      if (under === T.CONV_R) moveX(world, this, 0.8);
    }
    if (moveX(world, this, this.vx)) {
      if (this.dash > 0 && !this.dashAir) this.dash = 0;
      this.vx = 0;
    }

    const was = this.grounded;
    if (was && this.vy >= 0 && this.ride) this.y = this.ride.y - this.h - 0.01;
    const fall = this.vy;
    const hit = moveY(world, this, this.vy);
    this.grounded = hit === 1;
    if (hit) this.vy = 0;
    if (this.grounded) {
      this.coyote = PHY.coyote;
      this.airDashed = false;
      this.jumping = false;
      if (!this.dash) this.momentum = false;
      if (!was && fall > 2) {
        this.landAnim = 8;
        world.emit('land', this.cx, this.y + this.h);
      }
      world.stepOn(this);
      this.rememberSafe(world);
    } else if (this.coyote > 0) this.coyote--;

    this.run = this.grounded && Math.abs(this.vx) > 0.3 ? this.run + Math.abs(this.vx) : 0;
    this.state = this.hurt ? 'hurt'
      : this.wall ? 'wall'
        : this.dash ? 'dash'
          : !this.grounded ? (this.vy < 0 ? 'jump' : 'fall')
            : this.run ? 'run' : 'idle';
  }

  move(world, inp, dir) {
    // ダッシュ
    if (inp.pressed.dash && !this.wall) {
      if (this.grounded || this.coyote > 0) this.startDash(world, dir, false);
      else if (!this.airDashed) this.startDash(world, dir, true);
    }
    if (this.dash > 0) {
      this.dash--;
      this.dashHeld++;
      const turned = dir && dir !== this.face;
      if ((!inp.dash && this.dashHeld >= PHY.dashMin) || turned) this.dash = 0;
      if (!this.dashAir && !this.grounded && this.coyote === 0) this.dash = 0;
      if (this.dash % 3 === 0) world.emit('dashTrail', this.cx, this.cy, { face: this.face });
    }

    const top = this.momentum || this.dash > 0 ? PHY.dash : PHY.walk;
    if (this.dash > 0) this.vx = this.face * PHY.dash;
    else if (this.lock === 0) {
      if (dir) this.face = dir;
      const want = dir * top;
      const acc = this.momentum ? 0.6 : PHY.accel;
      this.vx += Math.max(-acc, Math.min(acc, want - this.vx));
    }

    // 壁すべり
    const near = !this.grounded ? wallNear(world, this, PHY.wallReach) : 0;
    const sliding = near && dir === near && this.vy > 0 && this.lock === 0 && !this.dash;
    if (sliding) {
      if (!this.wall) this.airDashed = false;
      this.face = near;
      if (world.time % 6 === 0) world.emit('slide', near > 0 ? this.x + this.w : this.x, this.y + this.h);
    }
    this.wall = sliding ? near : 0;

    // ジャンプと壁蹴り
    if (this.buffer > 0) {
      if (this.grounded || this.coyote > 0) {
        this.vy = -PHY.jump;
        if (this.dash > 0) this.momentum = true;
        this.dash = 0;
        this.takeoff();
        world.emit('jump', this.cx, this.y + this.h);
      } else if (near) {
        const fast = inp.dash;
        this.vy = -PHY.kickY;
        this.vx = -near * (fast ? PHY.dash : PHY.kickX);
        this.momentum = fast;
        this.face = -near;
        this.lock = PHY.kickLock;
        this.wall = 0;
        this.dash = 0;
        this.airDashed = false;
        this.takeoff();
        world.emit('kick', near > 0 ? this.x + this.w : this.x, this.y + this.h);
      }
    }
    if (this.jumping && !inp.jump && this.vy < -PHY.jumpCut) this.vy = -PHY.jumpCut;
    if (this.vy >= 0) this.jumping = false;
  }

  takeoff() {
    this.grounded = false;
    this.ride = null;
    this.coyote = 0;
    this.buffer = 0;
    this.jumping = true;
  }

  startDash(world, dir, air) {
    if (dir) this.face = dir;
    this.dash = air ? PHY.airDash : PHY.dashMax;
    this.dashAir = air;
    this.dashHeld = 0;
    this.lock = 0;
    if (air) {
      this.airDashed = true;
      this.momentum = false;
      this.jumping = false;
    }
    world.emit('dash', this.cx, this.y + this.h, { face: this.face });
  }

  shoot(world, inp) {
    const auto = world.diff.autoCharge;
    if (inp.pressed.shot) {
      this.fire(world, auto ? this.chargeLevel(world) : 0);
      this.hold = 0;
    } else if (inp.shot || auto) {
      const before = this.chargeLevel(world);
      this.charge++;
      if (inp.shot) this.hold++;
      const now = this.chargeLevel(world);
      if (now > before) world.emit('charge', this.cx, this.cy, { level: now, auto: auto && !inp.shot });
    }
    // 押し続けて離したら、ためた分を撃つ
    if (!inp.shot && this.hold > 0) {
      const lv = this.chargeLevel(world);
      if (lv > 0 && this.hold > 20) this.fire(world, lv);
      this.hold = 0;
      if (!auto) this.charge = 0;
    }
  }

  fire(world, level) {
    if (level === 0 && world.shots.filter((s) => s.level === 0).length >= 3) return;
    const spec = SHOT[level];
    const face = this.wall ? -this.wall : this.face;
    this.charge = 0;
    this.shootAnim = 18;
    world.shots.push({
      level, dmg: spec.dmg, w: spec.w, h: spec.h, vx: face * spec.speed, t: 0, hit: new Set(),
      x: this.cx + face * 12 - spec.w / 2, y: this.y + 11 - spec.h / 2, dead: false,
    });
    world.emit('shoot', this.cx + face * 16, this.y + 11, { level, face });
  }

  /** 穴に落ちたときに戻る、足元の確かな場所を覚える */
  rememberSafe(world) {
    if (this.ride) return;
    const ty = Math.floor((this.y + this.h + 1) / TILE);
    const tx = Math.floor(this.cx / TILE);
    for (let i = -1; i <= 1; i++) {
      if (world.level.tiles[ty * world.level.width + tx + i] !== T.SOLID) return;
    }
    this.safe = { x: this.x, y: this.y };
  }

  damage(world, amount, fromX) {
    if (this.inv > 0 || this.dead || world.state !== 'play') return false;
    this.hp = Math.max(0, this.hp - Math.max(1, Math.round(amount * world.diff.dmg)));
    this.inv = world.diff.inv;
    this.hurt = 18;
    this.wall = 0;
    this.momentum = false;
    if (fromX !== undefined) this.face = fromX >= this.cx ? 1 : -1;
    this.vy = -2.4;
    this.grounded = false;
    this.ride = null;
    world.emit('hurt', this.cx, this.cy);
    if (this.hp <= 0) world.killPlayer();
    return true;
  }
}
