// 氷・炎・風・植物のボス
import { Boss } from './base.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** 雪の番人 ユキダル: 転がる / 雪玉 / つらら落とし / 氷の息 */
export class Yukidaru extends Boss {
  constructor(spawn, world) {
    super(spawn, world, 32, 40, 4);
    this.moves = ['roll', 'snow', 'stomp', 'breath'];
  }

  act(world, p, sp) {
    const { x0, x1, floor } = this.arena;
    if (this.mode === 'roll') {
      // 丸まって端まで転がり、怒ると往復する
      this.fall(world);
      if (this.mt === 1) { this.facePlayer(world); world.emit('warn', this.cx, this.cy); }
      if (this.mt > 38) {
        const v = Math.min(3.4, 1.2 + (this.mt - 38) * 0.06) * sp;
        if (this.mt % 6 === 0) world.emit('dust', this.cx - this.face * 14, this.y + this.h);
        if (this.slideX(world, this.face * v)) {
          world.emit('quake', this.cx, floor);
          this.count++;
          this.face *= -1;
          if (this.rage && this.count % 2) { this.mt = 24; } else this.go('idle');
        }
      }
    } else if (this.mode === 'snow') {
      this.fall(world);
      this.facePlayer(world);
      const gap = this.rage ? 20 : 28;
      if (this.mt >= 26 && this.mt < 26 + gap * 3 && (this.mt - 26) % gap === 0) {
        const n = (this.mt - 26) / gap;
        world.enemyShot('snow', this.cx, this.y, clamp((p.cx - this.cx) / 56 + (n - 1) * 0.5, -3.6, 3.6), -4.3);
        world.emit('lob', this.cx, this.y);
      }
      if (this.mt > 40 + gap * 3) this.go('idle');
    } else if (this.mode === 'stomp') {
      // 跳んで着地し、天井のつららを落とす
      if (this.mt === 22) {
        this.vy = -5.6;
        this.grounded = false;
        this.vx = this.leapTo(world, 44, 2.4);
        world.emit('bossJump', this.cx, this.y + this.h);
      }
      if (this.mt > 22 && !this.down) this.slideX(world, this.vx);
      if (this.fall(world) && this.mt > 24) {
        this.down = true;
        this.vx = 0;
        this.mt = 100;
        world.emit('quake', this.cx, floor);
        const n = this.rage ? 5 : 4;
        const open = Math.floor(world.rng() * n);
        for (let i = 0; i < n; i++) {
          const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
          world.enemyShot('icicle', i === open ? p.cx : x, floor - 166, 0, 0, { wait: 40 + i * 6 });
        }
      }
      if (this.down && this.mt > 170) { this.down = false; this.go('idle'); }
    } else if (this.mode === 'breath') {
      this.fall(world);
      if (this.mt === 1) { this.facePlayer(world); world.emit('warn', this.cx, this.cy); }
      const waves = this.rage ? 3 : 2;
      if (this.mt >= 40 && this.mt < 40 + waves * 34 && (this.mt - 40) % 34 === 0) {
        for (const a of [-0.5, -0.17, 0.12]) {
          world.enemyShot('shard', this.cx + this.face * 16, this.y + 14, this.face * 2.5 * sp * Math.cos(a), 2.5 * sp * Math.sin(a));
        }
        world.emit('freeze', this.cx, this.cy);
      }
      if (this.mt > 60 + waves * 34) this.go('idle');
    }
  }
}

/** 石窯職人 カマド: 跳ねるパン / 床を走る炎 / 火炎放射 / 火柱 */
export class Kamado extends Boss {
  constructor(spawn, world) {
    super(spawn, world, 36, 40, 4);
    this.moves = ['bread', 'wave', 'flame', 'pillar'];
  }

  act(world, p, sp) {
    const { x0, floor } = this.arena;
    this.fall(world);
    if (this.mode === 'bread') {
      this.facePlayer(world);
      const gap = 36;
      const n = this.rage ? 3 : 2;
      if (this.mt >= 30 && this.mt < 30 + gap * n && (this.mt - 30) % gap === 0) {
        world.enemyShot('bread', this.cx + this.face * 18, this.y + 12, this.face * (1.5 + world.rng() * 0.5) * sp, -2.6);
        world.emit('lob', this.cx, this.y);
      }
      if (this.mt > 50 + gap * n) this.go('idle');
    } else if (this.mode === 'wave') {
      if (this.mt === 1) this.facePlayer(world);
      const n = this.rage ? 2 : 1;
      if (this.mt >= 34 && this.mt < 34 + n * 46 && (this.mt - 34) % 46 === 0) {
        world.enemyShot('fire', this.cx + this.face * 20, floor - 12, this.face * 2.4 * sp, 0);
        world.emit('flame', this.cx, this.cy);
      }
      if (this.mt > 44 + n * 46) this.go('idle');
    } else if (this.mode === 'flame') {
      // 歩いて近づき、短い炎を吐く。離れていれば届かない
      if (this.mt === 1) { this.facePlayer(world); world.emit('warn', this.cx, this.cy); }
      if (this.mt < 60) this.slideX(world, this.face * 1.1 * sp);
      else {
        this.vx = 0;
        if (this.mt > 74 && this.mt < 124 && this.mt % 4 === 0) {
          world.enemyShot('flame', this.cx + this.face * 20, this.y + 20, this.face * 3.4, (world.rng() - 0.5) * 0.9);
          if (this.mt % 12 === 0) world.emit('flame', this.cx, this.cy);
        }
      }
      if (this.mt > 140) this.go('idle');
    } else if (this.mode === 'pillar') {
      // 床の予告のあとに火柱。最初は足元、次はその両どなり
      if (this.mt === 1) world.emit('warn', this.cx, this.cy);
      if (this.mt === 24 || this.mt === 84) {
        const c = clamp(Math.floor((p.cx - x0) / 40), 0, 7);
        const cols = this.mt === 24 ? [c, (c + 3) % 8, (c + 6) % 8] : [c, (c + 2) % 8, (c + 4) % 8, ...(this.rage ? [(c + 6) % 8] : [])];
        for (const k of cols) world.field('pillar', x0 + k * 40 + 6, floor - 112, 28, 112, { warn: 46, hold: 24 });
      }
      if (this.mt > 150) this.go('idle');
    }
  }
}

/** 風車守 ハヤテ: 急降下 / 戻る刃 / 突風と羽根 / つむじ風。いつも浮いている */
export class Hayate extends Boss {
  constructor(spawn, world) {
    super(spawn, world, 26, 34, 4);
    this.moves = ['swoop', 'cutter', 'gale', 'twister'];
  }

  idle(world) {
    // 左右の高めの位置へ移動し、ショットが届く高さまで降りて羽を休める
    const { x0, x1, floor } = this.arena;
    const side = world.player.cx < (x0 + x1) / 2 ? x1 - 50 : x0 + 50;
    if (this.mt === 1) this.side = side;
    this.glide(this.side, floor - 42 + Math.sin(this.t * 0.07) * 8, 0.05);
    this.facePlayer(world);
    if (this.mt > world.diff.bossRest * 1.35 * this.restTime) this.pick(world, this.moves);
  }

  act(world, p, sp) {
    const { x0, x1, floor } = this.arena;
    if (this.mode === 'swoop') {
      if (this.mt < 40) {
        this.glide(this.cx < (x0 + x1) / 2 ? x0 + 34 : x1 - 34, floor - 130, 0.1);
        this.facePlayer(world);
        if (this.mt === 16) world.emit('warn', this.cx, this.cy);
        this.from = { x: this.cx, y: this.cy };
      } else {
        // 床すれすれまで弧を描いて降り、反対側へ抜ける
        const k = (this.mt - 40) / (74 / sp);
        const tx = this.from.x + (this.face > 0 ? x1 - 34 - this.from.x : x0 + 34 - this.from.x) * k;
        const ty = this.from.y + Math.sin(Math.min(1, k) * Math.PI) * 112;
        this.vx = tx - this.cx;
        this.vy = ty - this.cy;
        this.x = tx - this.w / 2;
        this.y = ty - this.h / 2;
        if (this.mt % 4 === 0) world.emit('windTrail', this.cx, this.cy);
        if (k >= 1) {
          this.vx = this.vy = 0;
          this.count++;
          this.go(this.rage && this.count % 2 ? 'swoop' : 'idle');
        }
      }
    } else if (this.mode === 'cutter') {
      this.glide(this.cx, floor - 50, 0.08);
      this.facePlayer(world);
      if (this.mt === 34 || (this.rage && this.mt === 64)) {
        const d = this.face;
        world.enemyShot('cutter', this.cx + d * 14, this.cy + (this.mt === 34 ? 12 : -12), d * 4.1, 0, { dir: d });
        if (this.mt === 34) world.enemyShot('cutter', this.cx + d * 14, this.cy - 26, d * 3.4, 0, { dir: d });
        world.emit('wind', this.cx, this.cy);
      }
      if (this.mt > 130) this.go('idle');
    } else if (this.mode === 'gale') {
      // 反対側へ押しながら、高さの違う羽根を飛ばす
      const d = this.cx < (x0 + x1) / 2 ? 1 : -1;
      this.face = d;
      this.glide(d > 0 ? x0 + 24 : x1 - 24, floor - 60, 0.08);
      if (this.mt === 20) world.emit('wind', this.cx, this.cy);
      if (this.mt > 30 && this.mt < 190) {
        world.gust = d * 0.75;
        const gap = this.rage ? 34 : 44;
        if (this.mt % gap === 0) {
          const low = Math.floor(this.mt / gap) % 2;
          world.enemyShot('feather', this.cx + d * 16, floor - (low ? 10 : 46), d * 2.5 * sp, 0);
        }
      } else world.gust = 0;
      if (this.mt > 205) this.go('idle');
    } else if (this.mode === 'twister') {
      this.glide((x0 + x1) / 2, floor - 118, 0.07);
      this.facePlayer(world);
      if (this.mt === 46 || (this.rage && this.mt === 106)) {
        for (const d of [-1, 1]) world.enemyShot('twister', this.cx + d * 12, floor - 18, d * 1.5 * sp, 0);
        world.emit('wind', this.cx, this.cy);
      }
      if (this.mt > (this.rage ? 170 : 120)) this.go('idle');
    }
    if (this.mode === 'idle') world.gust = 0;
  }
}

/** 庭師 ツルバミ: タネまき / つる / 花びら / 地中から */
export class Tsurubami extends Boss {
  constructor(spawn, world) {
    super(spawn, world, 28, 40, 4);
    this.moves = ['seeds', 'vines', 'petals', 'dig'];
  }

  act(world, p, sp) {
    const { x0, x1, floor } = this.arena;
    this.fall(world);
    if (this.mode === 'seeds') {
      this.facePlayer(world);
      if (this.mt === 34) {
        for (const k of this.rage ? [0.55, 0.85, 1.15, 1.5] : [0.6, 1, 1.45]) {
          world.enemyShot('seed', this.cx, this.y, clamp(((p.cx - this.cx) / 62) * k, -3.8, 3.8), -4);
        }
        world.emit('lob', this.cx, this.y);
      }
      if (this.mt > 80) this.go('idle');
    } else if (this.mode === 'vines') {
      // 足元を追って、つるが突き出す
      if (this.mt === 1) { this.facePlayer(world); world.emit('warn', this.cx, this.cy); }
      const n = this.rage ? 4 : 3;
      if (this.mt >= 20 && this.mt < 20 + n * 30 && (this.mt - 20) % 30 === 0) {
        world.field('vine', clamp(p.cx - 12, x0, x1 - 24), floor - 64, 24, 64, { warn: 38, hold: 20 });
      }
      if (this.mt > 70 + n * 30) this.go('idle');
    } else if (this.mode === 'petals') {
      this.facePlayer(world);
      const n = this.rage ? 3 : 2;
      if (this.mt >= 36 && this.mt < 36 + n * 42 && (this.mt - 36) % 42 === 0) {
        const shift = ((this.mt - 36) / 42) % 2 ? 0.2 : 0;
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI * (0.02 + i * 0.24 + shift * 0.5);
          world.enemyShot('petal', this.cx, this.y + 12, Math.cos(a) * 1.7 * sp, Math.sin(a) * 1.7 * sp, { g: 0.012 });
        }
        world.emit('petal', this.cx, this.y);
      }
      if (this.mt > 70 + n * 42) this.go('idle');
    } else if (this.mode === 'dig') {
      if (this.mt === 24) { this.go('under'); world.emit('dust', this.cx, floor); }
    } else if (this.mode === 'under') {
      // 地中を進んで、足元から花を咲かせる
      this.hidden = true;
      if (this.mt < 60) this.x += clamp(p.cx - this.cx, -3.2, 3.2);
      if (this.mt % 7 === 0) world.emit('dust', this.cx, floor);
      if (this.mt === 60) world.emit('warn', this.cx, floor - 10);
      if (this.mt === 92) {
        this.hidden = false;
        this.go('rise');
        this.vy = -4.6;
        this.grounded = false;
        world.emit('quake', this.cx, floor);
      }
    } else if (this.mode === 'rise') {
      if (this.grounded && this.mt > 6) this.go('idle');
    }
  }
}

