// イントロと最終ステージのボス
import { Boss } from './base.js';
import { moveX } from '../physics.js';

/** 荷揚げ係 ガンテツ: 跳んで衝撃波 / 爆弾 / 突進 */
export class Gantetsu extends Boss {
  constructor(spawn, world) {
    super(spawn, world, 44, 38, 3);
    this.hp = this.maxHp = Math.round(world.diff.bossHp * 0.6);
    this.moves = ['stomp', 'bombs', 'charge'];
  }

  act(world, p) {
    if (this.mode === 'stomp') {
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
export class Nox extends Boss {
  constructor(spawn, world) {
    super(spawn, world, 20, 36, 4);
    this.hp = this.maxHp = Math.round(world.diff.bossHp * 1.15);
    this.moves = ['dash', 'orbs', 'bolts', 'dive'];
  }

  act(world, p) {
    const { x0, x1, floor } = this.arena;
    const { rage } = this;
    if (this.mode === 'dash') {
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
  }
}
