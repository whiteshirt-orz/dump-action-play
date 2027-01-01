// 土・時計・音・水のボス
import { Boss } from './base.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** 穴掘り名人 モグドン: 地中から / ドリル / 落石 / 突進 */
export class Mogudon extends Boss {
  constructor(spawn, world) {
    super(spawn, world, 36, 34, 4);
    this.moves = ['dig', 'missile', 'rocks', 'rush'];
  }

  act(world, p, sp) {
    const { x0, x1, floor } = this.arena;
    this.fall(world);
    if (this.mode === 'dig') {
      if (this.mt === 24) { this.go('under'); world.emit('dust', this.cx, floor); }
    } else if (this.mode === 'under') {
      this.hidden = true;
      if (this.mt < 66) this.x += clamp(p.cx - this.cx, -2.9, 2.9);
      if (this.mt % 6 === 0) world.emit('dust', this.cx, floor);
      if (this.mt === 66) world.emit('warn', this.cx, floor - 10);
      if (this.mt === 98) {
        this.hidden = false;
        this.go('burst');
        this.vy = -6.2;
        this.grounded = false;
        world.emit('quake', this.cx, floor);
        for (const d of [-1, 1]) world.enemyShot('snow', this.cx + d * 10, floor - 20, d * 1.5, -3.6, { kind: 'stone' });
      }
    } else if (this.mode === 'burst') {
      if (this.grounded && this.mt > 6) {
        this.count++;
        this.go(this.rage && this.count % 2 ? 'dig' : 'idle');
      }
    } else if (this.mode === 'missile') {
      this.facePlayer(world);
      const n = this.rage ? 3 : 2;
      if (this.mt >= 32 && this.mt < 32 + n * 40 && (this.mt - 32) % 40 === 0) {
        const low = ((this.mt - 32) / 40) % 2 === 0;
        world.enemyShot('missile', this.cx + this.face * 24, floor - (low ? 12 : 44), this.face * 1.5 * sp, 0);
        world.emit('lob', this.cx, this.y);
      }
      if (this.mt > 50 + n * 40) this.go('idle');
    } else if (this.mode === 'rocks') {
      if (this.mt === 20) { this.vy = -3.4; this.grounded = false; }
      if (this.mt > 22 && this.grounded && !this.shook) {
        this.shook = true;
        world.emit('quake', this.cx, floor);
        const n = this.rage ? 5 : 4;
        for (let i = 0; i < n; i++) {
          const x = i === 0 ? p.cx : x0 + 20 + world.rng() * (x1 - x0 - 40);
          world.enemyShot('rock', x, floor - 168, 0, 0, { wait: 44 + i * 16 });
        }
      }
      if (this.mt > 150) { this.shook = false; this.go('idle'); }
    } else if (this.mode === 'rush') {
      if (this.mt === 1) { this.facePlayer(world); world.emit('warn', this.cx, this.cy); }
      if (this.mt > 42) {
        if (this.mt % 5 === 0) world.emit('dust', this.cx - this.face * 16, this.y + this.h);
        if (this.slideX(world, this.face * 3.3 * sp)) {
          world.emit('quake', this.cx, floor);
          this.go('idle');
        }
      }
    }
  }
}

/** 時計番 クロノ: 瞬間移動の斬り込み / 針の輪 / 転がる歯車 / 振り子 */
export class Chrono extends Boss {
  constructor(spawn, world) {
    super(spawn, world, 24, 38, 4);
    this.moves = ['warp', 'hands', 'gears', 'swing'];
  }

  act(world, p, sp) {
    const { x0, x1, floor } = this.arena;
    if (this.mode === 'warp') {
      // 消えて、主人公から離れた側に現れ、予告してから斬り込む
      this.fall(world);
      if (this.mt === 18) world.emit('warp', this.cx, this.cy);
      this.hidden = this.mt >= 18 && this.mt < 46;
      if (this.mt === 40) {
        const d = p.cx < (x0 + x1) / 2 ? 1 : -1;
        this.x = clamp(p.cx + d * 120 - this.w / 2, x0 + 4, x1 - this.w - 4);
        this.facePlayer(world);
        world.emit('warp', this.cx, this.cy);
      }
      if (this.mt === 50) world.emit('warn', this.cx, this.cy);
      if (this.mt > 82) {
        if (this.mt % 3 === 0) world.emit('bossTrail', this.cx, this.cy, { face: this.face });
        const hit = this.slideX(world, this.face * 4.2 * sp);
        if (hit || this.mt > 122) {
          this.count++;
          this.go(this.rage && this.count % 2 ? 'warp' : 'idle');
        }
      }
    } else if (this.mode === 'hands') {
      // 12 方向へ針を飛ばす。すき間を抜ける
      this.glide((x0 + x1) / 2, floor - 92, 0.08);
      this.facePlayer(world);
      const n = this.rage ? 3 : 2;
      if (this.mt >= 46 && this.mt < 46 + n * 52 && (this.mt - 46) % 52 === 0) {
        const off = ((this.mt - 46) / 52) % 2 ? Math.PI / 10 : 0;
        for (let i = 0; i < 10; i++) {
          const a = off + (i / 10) * Math.PI * 2;
          world.enemyShot('hand', this.cx, this.cy, Math.cos(a) * 1.6 * sp, Math.sin(a) * 1.6 * sp);
        }
        world.emit('chime', this.cx, this.cy);
      }
      if (this.mt > 70 + n * 52) this.go('idle');
    } else if (this.mode === 'gears') {
      this.fall(world);
      this.facePlayer(world);
      const n = this.rage ? 2 : 1;
      if (this.mt >= 34 && this.mt < 34 + n * 60 && (this.mt - 34) % 60 === 0) {
        world.enemyShot('gear', this.cx + this.face * 16, this.y + 8, this.face * 2 * sp, -3);
        world.emit('lob', this.cx, this.y);
      }
      if (this.mt > 70 + n * 60) this.go('idle');
    } else if (this.mode === 'swing') {
      // 天井からぶら下がり、振り子のように往復する
      const mid = (x0 + x1) / 2;
      if (this.mt < 44) {
        this.glide(x0 + 40 < p.cx ? x0 + 36 : x1 - 36, floor - 120, 0.1);
        this.sgn = this.cx < mid ? -1 : 1;
        if (this.mt === 20) world.emit('warn', this.cx, this.cy);
      } else {
        const a = Math.cos(((this.mt - 44) * 0.034) * sp) * this.sgn;
        const nx = mid + a * 124;
        const ny = floor - 26 - a * a * 94;
        this.vx = nx - this.cx;
        this.vy = ny - this.cy;
        this.x = nx - this.w / 2;
        this.y = ny - this.h / 2;
        const turns = this.rage ? 3 : 2;
        if ((this.mt - 44) * 0.034 * sp > Math.PI * turns) { this.vx = this.vy = 0; this.go('idle'); }
      }
    }
  }
}

/** 騒音ミュージシャン ラウドン: 高低の音符 / すべり込み / 拍に合わせた落雷 / 火花 */
export class Loudon extends Boss {
  constructor(spawn, world) {
    super(spawn, world, 24, 38, 4);
    this.moves = ['riff', 'slide', 'beat', 'sparks'];
  }

  act(world, p, sp) {
    const { x0, floor } = this.arena;
    this.fall(world);
    if (this.mode === 'riff') {
      this.facePlayer(world);
      const gap = this.rage ? 32 : 40;
      if (this.mt >= 30 && this.mt < 30 + gap * 4 && (this.mt - 30) % gap === 0) {
        const low = [1, 0, 1, 1][(this.mt - 30) / gap];
        world.enemyShot('note', this.cx + this.face * 16, floor - (low ? 12 : 50), this.face * 2.6 * sp, 0);
        world.emit('note', this.cx, this.cy);
      }
      if (this.mt > 50 + gap * 4) this.go('idle');
    } else if (this.mode === 'slide') {
      if (this.mt === 1) { this.facePlayer(world); world.emit('warn', this.cx, this.cy); }
      if (this.mt > 36) {
        if (this.mt % 3 === 0) world.emit('bossTrail', this.cx, this.cy, { face: this.face });
        const v = Math.max(0, 5 - (this.mt - 36) * 0.055) * sp;
        if (this.slideX(world, this.face * v) || v < 0.4) {
          this.count++;
          this.go(this.rage && this.count % 2 ? 'slide' : 'idle');
        }
      }
    } else if (this.mode === 'beat') {
      // 端から順に、拍に合わせて雷が落ちる。1 列おきなので間に立てる
      if (this.mt === 1) world.emit('warn', this.cx, this.cy);
      if (this.mt === 24 || this.mt === 90 || (this.rage && this.mt === 156)) {
        const odd = ((this.mt - 24) / 66) % 2;
        for (let i = odd; i < 8; i += 2) world.field('bolt', x0 + i * 40 + 5, floor - 176, 30, 176, { warn: 50, hold: 16 });
      }
      if (this.mt > (this.rage ? 226 : 160)) this.go('idle');
    } else if (this.mode === 'sparks') {
      this.facePlayer(world);
      if (this.mt === 20) { this.vy = -5; this.grounded = false; this.vx = this.leapTo(world, 90, 1.2); }
      if (this.mt > 20 && !this.grounded) this.slideX(world, this.vx);
      if (this.mt === 40 || (this.rage && this.mt === 54)) {
        for (const d of [-1, 1]) world.enemyShot('spark', this.cx + d * 12, this.y + 6, d * 1.7, -0.8);
        world.emit('orb', this.cx, this.cy);
      }
      if (this.mt > 110) this.go('idle');
    }
  }
}

/** 水道番 ミズチ: 泡 / 放水 / 高波 / 泳いで突進 */
export class Mizuchi extends Boss {
  constructor(spawn, world) {
    super(spawn, world, 26, 40, 4);
    this.moves = ['bubbles', 'jet', 'tide', 'swim'];
  }

  act(world, p, sp) {
    const { x0, x1, floor } = this.arena;
    if (this.mode === 'bubbles') {
      this.fall(world);
      this.facePlayer(world);
      const n = this.rage ? 4 : 3;
      if (this.mt >= 26 && this.mt < 26 + n * 22 && (this.mt - 26) % 22 === 0) {
        world.enemyShot('bubble', this.cx + this.face * 14, this.y + 8, this.face * (0.9 + world.rng() * 0.5), -0.9 + world.rng() * 0.6);
        world.emit('bubble', this.cx, this.y);
      }
      if (this.mt > 60 + n * 22) this.go('idle');
    } else if (this.mode === 'jet') {
      // 低い放水は跳び、高い放水は床でやりすごす
      this.fall(world);
      if (this.mt === 1) { this.facePlayer(world); this.low = world.rng() < 0.6; }
      const shoot = (low) => {
        const x = this.face > 0 ? this.cx + 12 : x0;
        const w = this.face > 0 ? x1 - x : this.cx - 12 - x0;
        world.field('water', x, floor - (low ? 20 : 56), w, 14, { warn: 44, hold: 26 });
      };
      if (this.mt === 16) shoot(this.low);
      if (this.rage && this.mt === 92) { this.low = !this.low; shoot(this.low); }
      if (this.mt > (this.rage ? 176 : 104)) this.go('idle');
    } else if (this.mode === 'tide') {
      this.fall(world);
      if (this.mt === 1) { this.facePlayer(world); world.emit('warn', this.cx, this.cy); }
      if (this.mt === 40 || (this.rage && this.mt === 100)) {
        world.enemyShot('tide', this.cx + this.face * 18, floor - 14, this.face * 2.1 * sp, 0);
        world.emit('tide', this.cx, floor);
      }
      if (this.mt > (this.rage ? 140 : 90)) this.go('idle');
    } else if (this.mode === 'swim') {
      // 宙を泳ぎ、波打ちながら横切る
      if (this.mt < 40) {
        this.glide(this.cx < (x0 + x1) / 2 ? x0 + 24 : x1 - 24, floor - 84, 0.1);
        this.face = this.cx < (x0 + x1) / 2 ? 1 : -1;
        if (this.mt === 14) world.emit('warn', this.cx, this.cy);
      } else {
        const ny = floor - 62 + Math.sin((this.mt - 40) * 0.075) * 40;
        this.vy = ny - this.cy;
        this.y = ny - this.h / 2;
        if (this.slideX(world, this.face * 2.5 * sp)) { this.vx = 0; this.vy = 0; this.go('idle'); }
      }
    }
  }
}
