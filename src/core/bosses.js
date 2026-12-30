import { Enemy } from './enemies.js';
import { moveX, moveY } from './physics.js';
import { ARENA } from './level.js';

/** ボスの共通部分: 登場 → 戦闘 → 爆発。被弾後しばらくは弾が効かない。 */
class Boss extends Enemy {
  constructor(spawn, w, h, hp, dmg, arena) {
    super(spawn, w, h, hp, dmg);
    Object.assign(this, { boss: true, maxHp: hp, arena, mode: 'wait', mt: 0, guard: 0, last: '', count: 0, shownHp: 0 });
  }

  go(mode) { this.mode = mode; this.mt = 0; }

  takeHit(world, shot) {
    if (this.guard > 0 || this.mode === 'wait' || this.mode === 'intro' || this.mode === 'dying') return 'pass';
    this.hp = Math.max(0, this.hp - shot.dmg);
    this.flash = 10;
    this.guard = 26;
    if (this.hp <= 0) {
      this.go('dying');
      this.vx = 0;
      world.bossDown(this);
    }
    return 'hit';
  }

  /** 直前と違う技を選ぶ */
  pick(world, moves) {
    const list = moves.filter((m) => m !== this.last);
    this.last = list[Math.floor(world.rng() * list.length)];
    this.go(this.last);
  }

  fall(world, g = 0.26) {
    this.vy = Math.min(7, this.vy + g);
    const hit = moveY(world, this, this.vy);
    const landed = hit === 1 && !this.grounded;
    this.grounded = hit === 1;
    if (hit) this.vy = 0;
    return landed;
  }

  common(world) {
    this.t++;
    this.mt++;
    if (this.flash > 0) this.flash--;
    if (this.guard > 0) this.guard--;
    if (this.mode === 'intro') this.shownHp = Math.min(this.maxHp, this.shownHp + this.maxHp / 60);
    else if (this.mode !== 'wait') this.shownHp = this.hp;
    if (this.mode === 'dying') {
      if (this.mt % 9 === 1) {
        world.emit('explode', this.x + world.rng() * this.w, this.y + world.rng() * this.h, { size: 1 });
      }
      if (this.mt === 130) {
        this.dead = true;
        world.emit('bossExplode', this.cx, this.cy);
        world.bossGone(this);
      }
      return true;
    }
    return this.mode === 'wait' || this.mode === 'intro';
  }

  shockwaves(world) {
    const y = this.arena.floor - 12;
    const sp = 2.3 * world.diff.speed;
    world.enemyShot('wave', this.cx - 14, y, -sp, 0);
    world.enemyShot('wave', this.cx + 14, y, sp, 0);
    world.emit('quake', this.cx, this.arena.floor);
  }
}

/** 中ボス ガンテツ: 跳んで衝撃波 / 爆弾 / 突進 */
export class MidBoss extends Boss {
  constructor(spawn, world) {
    super(spawn, 44, 38, world.diff.midHp, 3, ARENA.mid);
    this.name = 'ガンテツ';
  }

  update(world) {
    if (this.common(world)) { this.fall(world); return; }
    const p = world.player;
    if (this.mode === 'idle') {
      this.vx = 0;
      this.fall(world);
      this.facePlayer(world);
      if (this.mt > world.diff.bossRest) this.pick(world, ['stomp', 'bombs', 'charge']);
    } else if (this.mode === 'stomp') {
      if (this.mt === 22) {
        this.vy = -6;
        this.grounded = false;
        this.vx = Math.max(-2.6, Math.min(2.6, (p.cx - this.cx) / 46));
        world.emit('bossJump', this.cx, this.y + this.h);
      }
      if (this.mt > 22) moveX(world, this, this.vx);
      if (this.fall(world) && this.mt > 24) { this.shockwaves(world); this.go('idle'); }
    } else if (this.mode === 'bombs') {
      this.fall(world);
      if (this.mt >= 26 && this.mt <= 66 && (this.mt - 26) % 20 === 0) {
        const n = (this.mt - 26) / 20;
        const vx = (p.cx - this.cx) / 62 + (n - 1) * 0.55;
        world.enemyShot('bomb', this.cx, this.y, Math.max(-3.4, Math.min(3.4, vx)), -4.4);
        world.emit('lob', this.cx, this.y);
      }
      if (this.mt > 90) this.go('idle');
    } else if (this.mode === 'charge') {
      this.fall(world);
      if (this.mt === 1) this.facePlayer(world);
      if (this.mt > 40) {
        this.vx = this.face * 2.8 * world.diff.speed;
        if (this.mt % 5 === 0) world.emit('dust', this.cx - this.face * 20, this.y + this.h);
        if (moveX(world, this, this.vx)) {
          world.emit('quake', this.cx, this.arena.floor);
          this.vx = 0;
          this.go('idle');
        }
      }
    }
  }
}

/** 塔の管理者 ノクス: 突進 / 電撃球 / 落雷 / 急降下。体力が半分を切ると激しくなる */
export class FinalBoss extends Boss {
  constructor(spawn, world) {
    super(spawn, 20, 36, world.diff.bossHp, 4, ARENA.boss);
    this.name = 'ノクス';
  }

  get rage() { return this.hp <= this.maxHp / 2; }

  update(world) {
    if (this.common(world)) { this.fall(world); return; }
    const p = world.player;
    const { x0, x1, floor } = this.arena;
    const rage = this.rage;
    if (rage && !this.raged) {
      this.raged = true;
      world.emit('rage', this.cx, this.cy);
    }
    if (this.mode === 'idle') {
      this.vx = 0;
      this.fall(world);
      this.facePlayer(world);
      if (this.mt > world.diff.bossRest * (rage ? 0.75 : 1)) this.pick(world, ['dash', 'orbs', 'bolts', 'dive']);
    } else if (this.mode === 'dash') {
      this.fall(world);
      if (this.mt === 1) {
        this.facePlayer(world);
        world.emit('warn', this.cx, this.cy);
      }
      if (this.mt > 40) {
        this.vx = this.face * 4.6 * world.diff.speed;
        if (this.mt % 3 === 0) world.emit('bossTrail', this.cx, this.cy, { face: this.face });
        if (this.mt === 41) world.emit('dash', this.cx, floor, { face: this.face });
        if (moveX(world, this, this.vx)) {
          this.vx = 0;
          this.count++;
          if (rage && this.count % 2 === 1) this.go('dash');
          else this.go('idle');
        }
      }
    } else if (this.mode === 'orbs') {
      this.fall(world);
      this.facePlayer(world);
      const gap = 34;
      if (this.mt >= 30 && (this.mt - 30) % gap === 0) {
        const [vx, vy] = this.aim(world, 2.1 * world.diff.speed);
        const fan = rage ? [-0.35, 0, 0.35] : [0];
        for (const a of fan) {
          world.enemyShot('orb', this.cx + this.face * 14, this.y + 10,
            vx * Math.cos(a) - vy * Math.sin(a), vx * Math.sin(a) + vy * Math.cos(a));
        }
        world.emit('orb', this.cx, this.cy);
      }
      if (this.mt > 30 + gap * 2 + 24) this.go('idle');
    } else if (this.mode === 'bolts') {
      // 部屋の中央へ浮かび、床に予告を出してから雷を落とす
      const tx = (x0 + x1) / 2 - this.w / 2;
      const ty = floor - 118;
      this.grounded = false;
      this.vy = 0;
      this.x += (tx - this.x) * 0.08;
      this.y += (ty - this.y) * 0.08;
      this.facePlayer(world);
      const step = 74;
      const rounds = rage ? 3 : 2;
      if (this.mt >= 40 && this.mt < 40 + step * rounds && (this.mt - 40) % step === 0) {
        const cols = new Set([Math.floor((p.cx - x0) / 40)]);
        while (cols.size < (rage ? 4 : 3)) cols.add(Math.floor(world.rng() * 8));
        for (const c of cols) world.bolt(x0 + Math.max(0, Math.min(7, c)) * 40 + 20, floor);
        world.emit('warn', this.cx, this.cy);
      }
      if (this.mt > 40 + step * rounds + 20) this.go('idle');
    } else if (this.mode === 'dive') {
      if (this.mt < 20) this.fall(world);
      else if (this.mt < 74) {
        this.grounded = false;
        this.vy = 0;
        const aimX = Math.max(x0 + 4, Math.min(x1 - this.w - 4, p.cx - this.w / 2));
        if (this.mt < 58) this.x += (aimX - this.x) * 0.12;
        this.y += (floor - 140 - this.y) * 0.12;
        if (this.mt === 58) world.emit('warn', this.cx, this.cy);
      } else {
        if (this.mt === 74) this.vy = 6;
        if (this.fall(world, 0.5)) {
          this.shockwaves(world);
          this.count++;
          if (rage && this.count % 2 === 1) this.go('dive');
          else this.go('idle');
        }
      }
    }
    this.x = Math.max(x0, Math.min(x1 - this.w, this.x));
  }
}

