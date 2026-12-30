// ゲーム全体の状態と 1 フレームの進行。描画や音には触れず、出来事を events に積む。
import { DIFF, T, TILE } from './constants.js';
import { buildLevel, ARENA } from './level.js';
import { makeRng } from './rng.js';
import { overlap } from './physics.js';
import { Player } from './player.js';
import { createEnemy, isEnemy } from './enemies.js';
import { MidBoss, FinalBoss } from './bosses.js';

const INTRO = [
  'ここまで来たのは、あなたが初めてです。',
  '嵐は止めません。この塔の決まりですから。',
];
const LINE = 120;

/** 体当たりの当たり判定は見た目より小さくする(かすっただけでは痛くない) */
function contactBox(e) {
  const m = e.w > 30 ? 6 : 3;
  return { x: e.x + m, y: e.y + m, w: e.w - m * 2, h: e.h - m };
}

export class World {
  constructor({ difficulty = 'easy', seed = 7 } = {}) {
    this.diff = DIFF[difficulty];
    this.rng = makeRng(seed);
    this.level = buildLevel();
    this.maxHp = this.diff.hp;
    this.lives = this.diff.lives;
    this.time = 0;
    this.playTime = 0;
    this.kills = 0;
    this.deaths = 0;
    this.continues = 0;
    this.cores = new Set();
    this.events = [];
    this.checkpoints = this.level.spawns.filter((s) => s.type === 'checkpoint');
    this.signs = this.level.spawns.filter((s) => s.type === 'sign');
    this.checkpoint = 0;
    this.midDefeated = false;
    this.introSeen = false;
    this.respawn();
  }

  emit(type, x, y, extra) { this.events.push({ type, x, y, ...extra }); }

  // ── 地形 ──
  tile(tx, ty) {
    const { width, height, tiles } = this.level;
    if (tx < 0 || tx >= width) return T.SOLID;
    if (ty < 0 || ty >= height) return T.EMPTY;
    const t = tiles[ty * width + tx];
    if (t === T.CRUMBLE && this.crumbles.get(ty * width + tx) > 32) return T.EMPTY;
    if (t === T.GATE && !this.level.gates.find((g) => g.x === tx && ty >= g.y0 && ty <= g.y1)?.closed) return T.EMPTY;
    return t;
  }

  solidAt(tx, ty) {
    const t = this.tile(tx, ty);
    return t === T.SOLID || t >= T.CONV_L;
  }

  zoneAt(x) {
    return this.level.zones.find((z) => x < z.x1 * TILE) ?? this.level.zones.at(-1);
  }

  gate(id) { return this.level.gates.find((g) => g.id === id); }

  setGate(id, closed) {
    const g = this.gate(id);
    if (g.closed === closed) return;
    g.closed = closed;
    this.emit('gate', g.x * TILE + 8, g.y0 * TILE + 24);
  }

  /** 崩れる床に乗った */
  stepOn(b) {
    const ty = Math.floor((b.y + b.h + 1) / TILE);
    for (let tx = Math.floor(b.x / TILE); tx <= Math.floor((b.x + b.w - 0.01) / TILE); tx++) {
      if (this.tile(tx, ty) !== T.CRUMBLE) continue;
      const key = ty * this.level.width + tx;
      if (!this.crumbles.has(key)) this.crumbles.set(key, 1);
    }
  }

  // ── 復帰 ──
  respawn() {
    const cp = this.checkpoints[this.checkpoint];
    this.shots = [];
    this.bullets = [];
    this.bolts = [];
    this.items = [];
    this.enemies = [];
    this.movers = [];
    this.crumbles = new Map();
    this.arena = null;
    this.boss = null;
    this.dialog = null;
    this.state = 'play';
    this.stateTime = 0;
    for (const g of this.level.gates) g.closed = g.initial;
    if (this.midDefeated) this.gate('midOut').closed = false;
    for (const s of this.level.spawns) {
      if (isEnemy(s.type)) { if (!this.nearRestart(s, cp)) this.enemies.push(createEnemy(s)); }
      else if (s.type === 'midboss') { if (!this.midDefeated) this.enemies.push(new MidBoss(s, this)); }
      else if (s.type === 'boss') this.enemies.push(new FinalBoss(s, this));
      else if (s.type === 'mover') this.movers.push({ ...s, h: 10, x0: s.x, y0: s.y, vx: 0, vy: 0 });
      else if (s.type === 'energy' || s.type === 'energyBig') this.addItem(s.type, s.x, s.y, false);
      else if (s.type === 'core' && !this.cores.has(s.id)) this.addItem('core', s.x, s.y, false, s.id);
    }
    this.updateMovers();
    this.player = new Player(this, cp.x, cp.y);
    this.player.inv = 120;
    this.emit('spawn', this.player.cx, this.player.cy);
  }

  /** 再開した直後に襲われないよう、復帰地点の近くと通り過ぎた側の敵は出さない */
  nearRestart(s, cp) {
    if (this.checkpoint === 0) return false;
    const dx = (s.x - cp.x) / TILE;
    return dx > -24 && dx < 14 && Math.abs(s.y - cp.y) < 10 * TILE;
  }

  addItem(type, x, y, temp, id) {
    const s = type === 'energy' ? 10 : 14;
    this.items.push({ type, id, w: s, h: s, x: x - s / 2, y: y - s, vy: 0, t: 0, temp });
  }

  dropEnergy(x, y) {
    this.addItem('energy', x, y, true);
    this.items.at(-1).vy = -2.5;
  }

  killPlayer() {
    if (this.state !== 'play') return;
    this.player.dead = true;
    this.state = 'dying';
    this.stateTime = 0;
    this.deaths++;
    this.emit('playerDie', this.player.cx, this.player.cy);
  }

  /** ゲームオーバーから、最後のチェックポイントでやり直す */
  continueGame() {
    if (this.state !== 'gameover') return;
    this.lives = this.diff.lives;
    this.continues++;
    this.respawn();
  }

  // ── ボス ──
  startBoss(kind) {
    const boss = this.enemies.find((e) => (kind === 'mid' ? e instanceof MidBoss : e instanceof FinalBoss));
    this.boss = boss;
    this.arena = ARENA[kind];
    this.setGate(kind === 'mid' ? 'midIn' : 'bossIn', true);
    boss.active = true;
    boss.go('intro');
    this.introTime = 0;
    this.introKind = kind;
    this.shots = [];
    this.bullets = [];
    // 追ってきた雑魚敵は、扉の外に残さず退場させる
    this.enemies = this.enemies.filter((e) => e.boss || e.x > this.arena.x1);
    this.emit('bossIntro', boss.cx, boss.cy, { kind });
  }

  updateIntro(inp) {
    this.introTime++;
    const lines = this.introKind === 'boss' && !this.introSeen ? INTRO : [];
    if (lines.length && this.introTime > 20 && (inp.pressed.jump || inp.pressed.shot)) {
      this.introTime = 20 + (Math.floor((this.introTime - 20) / LINE) + 1) * LINE;
    }
    const i = Math.floor((this.introTime - 20) / LINE);
    this.dialog = this.introTime >= 20 && i < lines.length ? { who: 'ノクス', text: lines[i] } : null;
    if (this.introTime > 90 + lines.length * LINE) {
      this.dialog = null;
      if (this.introKind === 'boss') this.introSeen = true;
      this.boss.go('idle');
      this.introTime = -1;
    }
  }

  bossDown(boss) {
    this.bullets = [];
    this.bolts = [];
    this.emit('bossDown', boss.cx, boss.cy, { final: boss instanceof FinalBoss });
    if (boss instanceof FinalBoss) {
      this.state = 'ending';
      this.stateTime = 0;
    }
  }

  bossGone(boss) {
    this.boss = null;
    if (boss instanceof MidBoss) {
      this.midDefeated = true;
      this.arena = null;
      this.setGate('midOut', false);
      this.addItem('energyBig', boss.cx, ARENA.mid.floor - 20, false);
    }
  }

  // ── 弾 ──
  enemyShot(kind, x, y, vx, vy) {
    const spec = {
      bullet: [8, 8, 3, 0, 200], orb: [14, 14, 3, 0, 260], bomb: [12, 12, 4, 0.16, 300], wave: [12, 22, 3, 0, 150],
    }[kind];
    const [w, h, dmg, g, life] = spec;
    this.bullets.push({ kind, x: x - w / 2, y: y - h / 2, w, h, dmg, vx, vy, g, life, t: 0, dead: false });
    if (kind === 'bullet') this.emit('enemyShoot', x, y);
  }

  bolt(x, floor) { this.bolts.push({ x: x - 13, y: floor - 176, w: 26, h: 176, t: 0, warn: 48, end: 66 }); }

  updateMovers() {
    for (const m of this.movers) {
      const k = (1 - Math.cos(((this.time + m.phase) / m.period) * Math.PI * 2)) / 2;
      const nx = m.x0 + m.dx * k;
      const ny = m.y0 + m.dy * k;
      m.vx = nx - m.x;
      m.vy = ny - m.y;
      m.x = nx;
      m.y = ny;
    }
  }

  // ── 1 フレーム ──
  update(inp) {
    this.events.length = 0;
    if (this.state === 'gameover' || this.state === 'clear') return;
    this.time++;
    this.stateTime++;

    if (this.state === 'dying') {
      this.updateShots();
      if (this.stateTime > 100) {
        this.lives--;
        if (this.lives <= 0) {
          this.state = 'gameover';
          this.emit('gameover', 0, 0);
        } else this.respawn();
      }
      return;
    }

    const intro = this.boss?.mode === 'intro';
    if (this.state === 'play' && !intro) this.playTime++;
    this.updateMovers();
    for (const [k, v] of this.crumbles) {
      if (v === 33) this.emit('crumble', (k % this.level.width) * TILE + 8, Math.floor(k / this.level.width) * TILE + 8);
      if (v > 200 && !this.playerInTile(k)) this.crumbles.delete(k);
      else this.crumbles.set(k, v + 1);
    }

    const p = this.player;
    const frozen = intro || this.state === 'ending';
    p.update(this, frozen ? NO_INPUT : inp);
    if (intro) this.updateIntro(inp);

    // 穴
    const zone = this.zoneAt(p.cx);
    if (p.y > zone.y1 * TILE + 8) this.fellInPit();
    if (this.state !== 'play' && this.state !== 'ending') return;
    this.touchTiles();

    this.updateEnemies();
    this.updateShots();
    this.updateItems();
    this.checkTriggers();

    if (this.state === 'ending' && this.stateTime > 330) {
      this.state = 'clear';
      this.emit('clear', p.cx, p.cy);
    }
  }

  playerInTile(k) {
    const x = (k % this.level.width) * TILE;
    const y = Math.floor(k / this.level.width) * TILE;
    return overlap(this.player, { x, y, w: TILE, h: TILE });
  }

  fellInPit() {
    const p = this.player;
    if (this.diff.pitKills) {
      p.hp = 0;
      this.killPlayer();
      return;
    }
    p.hp -= 2;
    this.emit('hurt', p.cx, p.cy);
    if (p.hp <= 0) {
      p.hp = 0;
      this.killPlayer();
      return;
    }
    Object.assign(p, {
      x: p.safe.x, y: p.safe.y, vx: 0, vy: 0, dash: 0, momentum: false, hurt: 0, wall: 0,
      inv: this.diff.inv, grounded: true, ride: null,
    });
    this.emit('spawn', p.cx, p.cy);
  }

  touchTiles() {
    const p = this.player;
    const body = { x: p.x + 2, y: p.y + 2, w: p.w - 4, h: p.h - 1 };
    for (let ty = Math.floor(body.y / TILE); ty <= Math.floor((body.y + body.h) / TILE); ty++) {
      for (let tx = Math.floor(body.x / TILE); tx <= Math.floor((body.x + body.w) / TILE); tx++) {
        if (this.tile(tx, ty) !== T.SPIKE || body.y + body.h < ty * TILE + 5) continue;
        if (this.diff.pitKills) p.damage(this, 6);
        else this.fellInPit();
        return;
      }
    }
  }

  updateEnemies() {
    const p = this.player;
    for (const e of this.enemies) {
      const dx = Math.abs(e.cx - p.cx);
      const dy = Math.abs(e.cy - p.cy);
      if (!e.boss) {
        if (!e.active && dx < 230 && dy < 170) e.active = true;
        else if (e.active && (dx > 420 || dy > 320)) e.active = false;
        if (e.active) {
          e.t++;
          if (e.flash > 0) e.flash--;
        }
      }
      if (!e.active) continue;
      e.update(this);
      if (!e.boss) this.keepOutOfArena(e);
      if (e.y > this.level.height * TILE) e.dead = true;
      const harmless = e.boss && (e.mode === 'dying' || e.mode === 'intro');
      if (!e.dead && !harmless && overlap(contactBox(e), p)) p.damage(this, e.dmg, e.cx);
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  /** 雑魚敵はボス部屋の扉より中へ入れない(飛ぶ敵も含む) */
  keepOutOfArena(e) {
    for (const a of Object.values(ARENA)) {
      const x0 = a.x0 - TILE;
      const x1 = a.x1 + TILE;
      if (e.x + e.w <= x0 || e.x >= x1 || Math.abs(e.cy - a.floor) > 16 * TILE) continue;
      const left = e.cx < (x0 + x1) / 2;
      e.x = left ? x0 - e.w : x1;
      e.vx = 0;
      if (e.type === 'walker') e.face = left ? -1 : 1;
    }
  }

  hitsWall(b) {
    return this.solidAt(Math.floor((b.x + b.w / 2) / TILE), Math.floor((b.y + b.h / 2) / TILE));
  }

  updateShots() {
    const p = this.player;
    for (const s of this.shots) {
      s.t++;
      s.x += s.vx;
      if (Math.abs(s.x - p.cx) > 260) s.dead = true;
      else if (this.hitsWall(s)) {
        s.dead = true;
        this.emit('spark', s.x + s.w / 2, s.y + s.h / 2, { level: s.level });
      }
      if (s.dead) continue;
      for (const e of this.enemies) {
        if (e.dead || !e.active || s.hit.has(e) || !overlap(s, e)) continue;
        const r = e.takeHit(this, s);
        if (r === 'pass') continue;
        s.hit.add(e);
        this.emit(r === 'block' ? 'block' : 'hit', s.x + s.w / 2, s.y + s.h / 2, { level: s.level });
        if (r === 'block' || s.level < 2 || !e.dead) {
          s.dead = true;
          break;
        }
      }
    }
    for (const b of this.bullets) {
      b.t++;
      b.vy += b.g;
      b.x += b.vx;
      b.y += b.vy;
      if (b.t > b.life) b.dead = true;
      else if (b.kind !== 'orb' && this.hitsWall(b)) {
        b.dead = true;
        if (b.kind === 'bomb') this.emit('explode', b.x + 6, b.y + 6, { size: 0.8 });
      }
      if (!b.dead && this.state === 'play' && overlap(b, p) && p.damage(this, b.dmg, b.x + b.w / 2) && b.kind !== 'wave') b.dead = true;
    }
    for (const b of this.bolts) {
      b.t++;
      if (b.t === b.warn) this.emit('thunder', b.x + b.w / 2, b.y + b.h);
      if (b.t >= b.warn && b.t < b.end && this.state === 'play' && overlap(b, p)) p.damage(this, 4, b.x + b.w / 2);
    }
    this.shots = this.shots.filter((s) => !s.dead);
    this.bullets = this.bullets.filter((s) => !s.dead);
    this.bolts = this.bolts.filter((b) => b.t < b.end);
  }

  updateItems() {
    const p = this.player;
    for (const it of this.items) {
      it.t++;
      if (it.temp) {
        it.vy = Math.min(4, it.vy + 0.2);
        it.y += it.vy;
        const ty = Math.floor((it.y + it.h) / TILE);
        const below = this.tile(Math.floor((it.x + it.w / 2) / TILE), ty);
        if (it.vy > 0 && below !== T.EMPTY && below !== T.SPIKE) {
          it.y = ty * TILE - it.h;
          it.vy = 0;
        }
        if (it.t > 480) it.gone = true;
      }
      if (this.state !== 'play' || !overlap(it, p)) continue;
      if (it.type === 'core') {
        this.cores.add(it.id);
        this.maxHp += 4;
        p.hp = this.maxHp;
      } else if (p.hp >= this.maxHp && !it.temp) continue;
      else p.hp = Math.min(this.maxHp, p.hp + (it.type === 'energyBig' ? 10 : 4));
      it.gone = true;
      this.emit(it.type === 'core' ? 'core' : 'pickup', it.x + it.w / 2, it.y + it.h / 2);
    }
    this.items = this.items.filter((i) => !i.gone);
  }

  checkTriggers() {
    const p = this.player;
    if (this.state !== 'play') return;
    for (let i = this.checkpoint + 1; i < this.checkpoints.length; i++) {
      const c = this.checkpoints[i];
      if (Math.abs(c.x - p.cx) < 14 && p.y + p.h <= c.y + 4 && p.y + p.h > c.y - 60) {
        this.checkpoint = i;
        this.emit('checkpoint', c.x, c.y);
      }
    }
    if (this.boss) return;
    if (!this.midDefeated && !this.arena && p.x > ARENA.mid.x0 + 6 && p.x < ARENA.mid.x1) this.startBoss('mid');
    if (!this.arena && p.x > ARENA.boss.x0 + 6) this.startBoss('boss');
  }

  /** 近くにある案内板の ID */
  get hint() {
    const p = this.player;
    const s = this.signs.find((g) => Math.abs(g.x - p.cx) < 56 && Math.abs(g.y - p.y - p.h) < 90);
    return s?.id ?? null;
  }

  result() {
    const seconds = Math.round(this.playTime / 60);
    const score = (seconds < 210 ? 2 : seconds < 330 ? 1 : 0) + (this.deaths === 0 ? 2 : this.deaths < 3 ? 1 : 0) + this.cores.size;
    const rank = score >= 7 ? 'S' : score >= 5 ? 'A' : score >= 3 ? 'B' : 'C';
    return { seconds, deaths: this.deaths, cores: this.cores.size, continues: this.continues, rank };
  }
}

export const NO_INPUT = Object.freeze({
  left: false, right: false, jump: false, shot: false, dash: false,
  pressed: Object.freeze({ jump: false, shot: false, dash: false }),
});
