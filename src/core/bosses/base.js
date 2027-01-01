import { Enemy } from '../enemies.js';
import { moveX, moveY } from '../physics.js';

const WEAK_DMG = 7;

/** ボスの共通部分: 登場 → 戦闘 → 爆発 → 荷物の受け取り。被弾後しばらくは弾が効かない。 */
export class Boss extends Enemy {
  constructor(spawn, world, w, h, dmg) {
    const hp = world.diff.bossHp;
    super(spawn, w, h, hp, dmg);
    Object.assign(this, {
      boss: true, kind: world.stage.id, name: world.stage.boss, weak: world.stage.weak, own: world.stage.id,
      maxHp: hp, arena: world.level.arena, mode: 'wait', mt: 0, guard: 0, last: '', count: 0, shownHp: 0, stun: 0, home: { x: spawn.x, y: spawn.y },
    });
  }

  get rage() { return this.hp <= this.maxHp / 2; }
  /** 戦闘中で、弾が当たる状態か */
  get vulnerable() { return !['wait', 'intro', 'dying', 'calm', 'under'].includes(this.mode); }

  go(mode) { this.mode = mode; this.mt = 0; }

  takeHit(world, shot) {
    if (this.guard > 0 || !this.vulnerable) return 'pass';
    const special = shot.weapon && shot.weapon !== 'buster';
    const weak = special && shot.weapon === this.weak;
    this.hp = Math.max(0, this.hp - (weak ? WEAK_DMG : special ? (shot.weapon === this.own ? 1 : shot.boss) : shot.dmg));
    this.flash = 10;
    this.guard = weak ? 38 : 26;
    if (this.hp <= 0) {
      this.go('dying');
      this.vx = 0;
      world.bossDown(this);
    } else if (weak && this.stun <= 0) {
      // 弱点: 技が止まり、しばらくよろける
      this.stun = 150;
      this.down = this.shook = false;
      this.go('stagger');
      this.vx = Math.sign(shot.vx || this.cx - world.player.cx) * 1.2;
      world.gust = 0;
    }
    return weak ? 'weak' : 'hit';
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

  slideX(world, vx) {
    this.vx = vx;
    return moveX(world, this, vx);
  }

  /** 目標へなめらかに寄る(飛ぶボス用) */
  glide(x, y, k = 0.08) {
    this.grounded = false;
    this.vy = 0;
    this.vx = 0;
    this.x += (x - this.w / 2 - this.x) * k;
    this.y += (y - this.h / 2 - this.y) * k;
  }

  common(world) {
    this.t++;
    this.mt++;
    if (this.flash > 0) this.flash--;
    if (this.guard > 0) this.guard--;
    if (this.stun > 0) this.stun--;
    if (this.mode === 'intro') this.shownHp = Math.min(this.maxHp, this.shownHp + this.maxHp / 60);
    else if (this.mode !== 'wait') this.shownHp = this.hp;
    if (this.mode === 'dying') {
      if (this.mt % 9 === 1) {
        world.emit('explode', this.x + world.rng() * this.w, this.y + world.rng() * this.h, { size: 1 });
      }
      if (this.mt === 130) {
        world.emit('bossExplode', this.cx, this.cy);
        this.go('calm');
      }
      return true;
    }
    if (this.mode === 'calm') this.facePlayer(world);
    return !this.vulnerable && this.mode !== 'under';
  }

  /** 技の進行。子クラスは act(world, p) に技を書く */
  update(world) {
    if (this.common(world)) {
      this.fall(world);
      return;
    }
    if (this.rage && !this.raged) {
      this.raged = true;
      world.emit('rage', this.cx, this.cy);
    }
    if (this.mode === 'stagger') {
      this.slideX(world, this.vx * 0.9);
      this.fall(world);
      if (this.mt > 40) this.go('idle');
    } else if (this.mode === 'idle') this.idle(world);
    else this.act(world, world.player, world.diff.speed);
    const { x0, x1 } = this.arena;
    this.x = Math.max(x0, Math.min(x1 - this.w, this.x));
  }

  get restTime() { return this.rage ? 0.75 : 1; }

  idle(world) {
    this.vx = 0;
    this.fall(world);
    this.facePlayer(world);
    if (this.mt > world.diff.bossRest * this.restTime) this.pick(world, this.moves);
  }

  /** プレイヤーの位置へ跳ぶ速さ */
  leapTo(world, frames, max = 3) {
    return Math.max(-max, Math.min(max, (world.player.cx - this.cx) / frames));
  }

  shockwaves(world, kind = 'wave', sp = 2.3) {
    const y = this.arena.floor - 12;
    sp *= world.diff.speed;
    world.enemyShot(kind, this.cx - 14, y, -sp, 0);
    world.enemyShot(kind, this.cx + 14, y, sp, 0);
    world.emit('quake', this.cx, this.arena.floor);
  }
}
