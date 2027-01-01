// ゲーム全体の状態と 1 フレームの進行。描画や音には触れず、出来事を events に積む。
import { DIFF, T, TILE, CORE_HP, ENERGY_MAX, beatOn } from './constants.js';
import { buildLevel } from './level.js';
import { STAGES } from './stages.js';
import { makeRng } from './rng.js';
import { overlap } from './physics.js';
import { Player } from './player.js';
import { createEnemy, isEnemy } from './enemies.js';
import { createBoss } from './bosses/index.js';
import { makeBullet, stepBullet } from './bullets.js';
import { stepShot, WEAPON_IDS, fullEnergy } from './weapons.js';
import { hazardBox, updateGimmick } from './gimmicks.js';

const LINE = 150; // せりふ 1 つを出しておく時間
const GIMMICKS = ['jet', 'pendulum', 'icicle', 'ember', 'boulder'];

/** 体当たりの当たり判定は見た目より小さくする(かすっただけでは痛くない) */
function contactBox(e) {
  const m = e.w > 30 ? 6 : 3;
  return { x: e.x + m, y: e.y + m, w: e.w - m * 2, h: e.h - m };
}

export class World {
  /** stage: ステージの ID / weapons: 持っている特殊武器 / cores: 取ったコア(ステージの ID) */
  constructor({ difficulty = 'easy', seed = 7, stage = 'intro', weapons = [], cores = [] } = {}) {
    this.diff = DIFF[difficulty];
    this.rng = makeRng(seed);
    this.stage = STAGES[stage];
    this.level = buildLevel(stage);
    this.weapons = ['buster', ...WEAPON_IDS.filter((w) => weapons.includes(w))];
    this.weapon = 'buster';
    this.energy = fullEnergy(this.weapons);
    this.cores = new Set(cores);
    this.maxHp = this.diff.hp + this.cores.size * CORE_HP;
    this.lives = this.diff.lives;
    this.time = 0;
    this.playTime = 0;
    this.kills = 0;
    this.deaths = 0;
    this.continues = 0;
    this.events = [];
    this.checkpoints = this.level.spawns.filter((s) => s.type === 'checkpoint');
    this.signs = this.level.spawns.filter((s) => s.type === 'sign');
    this.gimmicks = this.level.spawns.filter((s) => GIMMICKS.includes(s.type)).map((s) => ({ ...s }));
    this.checkpoint = 0;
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
    if (t === T.ROCK && this.broken.has(ty * width + tx)) return T.EMPTY;
    if ((t === T.BEAT_A || t === T.BEAT_B) && (!beatOn(t, this.time) || this.phantom.has(ty * width + tx))) return T.EMPTY;
    return t;
  }

  solidAt(tx, ty) {
    const t = this.tile(tx, ty);
    return t === T.SOLID || (t >= T.CONV_L && t !== T.LAVA);
  }

  inWater(x, y) { return this.level.water.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h); }

  /** その場所の風。x は 1 フレームに流される量、y は上向きの加速 */
  windAt(x, y) {
    const out = { x: this.gust, y: 0 };
    for (const r of this.level.winds) {
      if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) continue;
      out.x += r.vx;
      out.y += r.lift;
    }
    return out;
  }

  /** 岩を砕く。砕けたら true */
  breakRock(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (this.tile(tx, ty) !== T.ROCK) return false;
    this.broken.add(ty * this.level.width + tx);
    this.emit('crumble', tx * TILE + 8, ty * TILE + 8);
    return true;
  }

  /** 拍の床が現れる場所に主人公がいたら、離れるまでその床を出さない */
  updateBeats() {
    const p = this.player;
    const { width, tiles } = this.level;
    for (const k of this.phantom) if (!this.playerInTile(k)) this.phantom.delete(k);
    for (let ty = Math.floor(p.y / TILE); ty <= Math.floor((p.y + p.h - 0.01) / TILE); ty++) {
      for (let tx = Math.floor(p.x / TILE); tx <= Math.floor((p.x + p.w - 0.01) / TILE); tx++) {
        const t = tiles[ty * width + tx];
        if ((t === T.BEAT_A || t === T.BEAT_B) && !beatOn(t, this.time - 1) && beatOn(t, this.time)) this.phantom.add(ty * width + tx);
      }
    }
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

  /** キノコを踏んだ */
  pressSpring(b) {
    const ty = Math.floor((b.y + b.h + 1) / TILE);
    for (let tx = Math.floor(b.x / TILE); tx <= Math.floor((b.x + b.w) / TILE); tx++) {
      if (this.tile(tx, ty) === T.SPRING) this.springs.set(ty * this.level.width + tx, 14);
    }
    this.emit('spring', b.cx, b.y + b.h);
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
    this.broken = new Set();
    this.phantom = new Set();
    this.springs = new Map(); // 踏まれたキノコの縮み(描画用)
    this.gust = 0;
    this.arena = null;
    this.boss = null;
    this.dialog = null;
    this.state = 'play';
    this.stateTime = 0;
    for (const g of this.level.gates) g.closed = g.initial;
    for (const g of this.gimmicks) g.cool = 0;
    // 「はじめて」は、再開するたびに武器のエネルギーも満タンに戻す
    if (this.diff.autoCharge) this.energy = fullEnergy(this.weapons);
    for (const s of this.level.spawns) {
      if (isEnemy(s.type)) { if (!this.nearRestart(s, cp)) this.enemies.push(createEnemy(s)); }
      else if (s.type === 'boss') this.enemies.push(createBoss(this.stage.id, s, this));
      else if (s.type === 'mover') this.movers.push({ ...s, h: 10, x0: s.x, y0: s.y, vx: 0, vy: 0 });
      else if (s.type === 'energy' || s.type === 'energyBig') this.addItem(s.type, s.x, s.y, false);
      else if (s.type === 'ammo' || s.type === 'ammoBig') { if (this.weapons.length > 1) this.addItem(s.type, s.x, s.y, false); }
      else if (s.type === 'core' && !this.cores.has(this.stage.id)) this.addItem('core', s.x, s.y, false);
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

  addItem(type, x, y, temp) {
    const s = type === 'energy' || type === 'ammo' ? 10 : 14;
    this.items.push({ type, w: s, h: s, x: x - s / 2, y: y - s, vy: 0, t: 0, temp });
  }

  dropEnergy(x, y) {
    this.addItem(this.weapons.length > 1 && this.rng() < 0.4 ? 'ammo' : 'energy', x, y, true);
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
    this.energy = fullEnergy(this.weapons);
    this.respawn();
  }

  // ── ボス ──
  startBoss() {
    const boss = this.enemies.find((e) => e.boss);
    this.boss = boss;
    this.arena = this.level.arena;
    this.setGate('bossIn', true);
    boss.active = true;
    boss.go('intro');
    this.introTime = 0;
    this.shots = [];
    this.bullets = [];
    // 追ってきた雑魚敵は、扉の外に残さず退場させる
    this.enemies = this.enemies.filter((e) => e.boss);
    this.emit('bossIntro', boss.cx, boss.cy);
  }

  /** せりふを進める。最後まで終わったら true */
  talk(lines, time, inp) {
    if (time > 20 && (inp.pressed.jump || inp.pressed.shot)) this.skip = (this.skip ?? 0) + LINE - ((time - 20 + (this.skip ?? 0)) % LINE);
    const i = Math.floor((time - 20 + (this.skip ?? 0)) / LINE);
    this.dialog = time >= 20 && i < lines.length ? { who: lines[i][0], text: lines[i][1] } : null;
    return i >= lines.length;
  }

  updateIntro(inp) {
    this.introTime++;
    const lines = this.introSeen ? [] : this.stage.intro;
    const done = this.talk(lines, this.introTime, inp);
    if (done && this.introTime > 90) {
      this.dialog = null;
      this.skip = 0;
      this.introSeen = true;
      this.boss.go('idle');
    }
  }

  bossDown(boss) {
    this.bullets = [];
    this.bolts = [];
    this.gust = 0;
    this.skip = 0;
    this.emit('bossDown', boss.cx, boss.cy);
    this.state = 'ending';
    this.stateTime = 0;
  }

  /** 倒したボスに荷物を届ける。爆発が終わってから、せりふを最後まで出してクリアにする */
  updateEnding(inp) {
    const since = this.stateTime - 150;
    if (since < 0) return;
    if (since === 30) this.emit('deliver', this.boss.cx, this.boss.y);
    this.delivered = since >= 30;
    if (this.talk(this.stage.outro, since - 30, inp) && since > 120) {
      this.dialog = null;
      this.endTime = (this.endTime ?? 0) + 1;
      if (this.endTime > (this.stage.final ? 260 : 50)) {
        this.state = 'clear';
        this.emit('clear', this.player.cx, this.player.cy);
      }
    }
  }

  /** 荷物を届けるために、ボスのそばまで歩く */
  endingInput() {
    const b = this.boss;
    const dx = b.cx - this.player.cx;
    const gap = b.w / 2 + 22;
    const go = this.stateTime > 60 && this.stateTime < 260;
    const dir = go && Math.abs(dx) > gap + 6 ? Math.sign(dx) : go && Math.abs(dx) < gap - 6 ? -Math.sign(dx) || 1 : 0;
    if (!dir) this.player.face = Math.sign(dx) || 1;
    return { ...NO_INPUT, left: dir < 0, right: dir > 0 };
  }

  // ── 武器 ──
  cycleWeapon(d) {
    const n = this.weapons.length;
    if (n < 2) return;
    this.selectWeapon(this.weapons[(this.weapons.indexOf(this.weapon) + d + n) % n]);
  }

  selectWeapon(id) {
    if (!this.weapons.includes(id) || id === this.weapon) return;
    this.weapon = id;
    this.player.charge = 0;
    // 張ったままの泡は、持ち替えると消える
    this.shots = this.shots.filter((s) => !s.orbit);
    this.emit('switch', this.player.cx, this.player.y, { id });
  }

  /** 選んでいる武器に入れる。選んでいなければ、いちばん減っている武器に入れる */
  addEnergy(n) {
    const ids = Object.keys(this.energy);
    const low = ids.reduce((a, b) => (this.energy[b] < this.energy[a] ? b : a), ids[0]);
    const id = this.energy[this.weapon] < ENERGY_MAX ? this.weapon : low;
    if (!id || this.energy[id] >= ENERGY_MAX) return false;
    this.energy[id] = Math.min(ENERGY_MAX, this.energy[id] + n);
    return true;
  }

  // ── 弾 ──
  enemyShot(kind, x, y, vx, vy, extra) {
    const b = makeBullet(kind, x, y, vx, vy, extra);
    this.bullets.push(b);
    if (kind === 'bullet') this.emit('enemyShoot', x, y);
    return b;
  }

  /** 予告のあと、しばらく当たり判定が出る場所 */
  field(kind, x, y, w, h, { warn = 48, hold = 18, dmg = 4 } = {}) {
    this.bolts.push({ kind, x, y, w, h, dmg, t: 0, warn, end: warn + hold });
  }

  bolt(x, floor) { this.field('bolt', x - 13, floor - 176, 26, 176); }

  updateMovers() {
    for (const m of this.movers) {
      if (m.r) {
        const a = (this.time / m.period + m.phase) * Math.PI * 2;
        const nx = m.x0 + Math.cos(a) * m.r - m.w / 2;
        const ny = m.y0 + Math.sin(a) * m.r;
        m.vx = nx - m.x;
        m.vy = ny - m.y;
        m.x = nx;
        m.y = ny;
        continue;
      }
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
    const frozen = intro || this.state === 'ending';
    if (this.state === 'play' && !intro) this.playTime++;
    this.updateMovers();
    this.updateBeats();
    for (const g of this.gimmicks) updateGimmick(this, g);
    for (const [k, v] of this.springs) { if (v > 1) this.springs.set(k, v - 1); else this.springs.delete(k); }
    if (!frozen) {
      if (inp.pressed.next) this.cycleWeapon(1);
      if (inp.pressed.prev) this.cycleWeapon(-1);
    }
    for (const [k, v] of this.crumbles) {
      if (v === 33) this.emit('crumble', (k % this.level.width) * TILE + 8, Math.floor(k / this.level.width) * TILE + 8);
      if (v > 200 && !this.playerInTile(k)) this.crumbles.delete(k);
      else this.crumbles.set(k, v + 1);
    }

    const p = this.player;
    p.update(this, this.state === 'ending' ? this.endingInput() : intro ? NO_INPUT : inp);
    if (intro) this.updateIntro(inp);
    if (this.state === 'ending') this.updateEnding(inp);

    // 穴
    const zone = this.zoneAt(p.cx);
    if (p.y > zone.y1 * TILE + 8) this.fellInPit();
    if (this.state !== 'play' && this.state !== 'ending') return;
    this.touchTiles();

    this.updateEnemies();
    this.updateShots();
    this.updateItems();
    this.checkTriggers();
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
        const t = this.tile(tx, ty);
        if ((t !== T.SPIKE && t !== T.LAVA) || body.y + body.h < ty * TILE + 5) continue;
        if (this.diff.pitKills) p.damage(this, 6);
        else this.fellInPit();
        return;
      }
    }
    if (this.state !== 'play') return;
    for (const g of this.gimmicks) {
      const h = Math.abs(g.x - p.cx) < 260 && hazardBox(g, this.time);
      if (h && overlap(h, p)) p.damage(this, h.dmg, h.x + h.w / 2);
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
          if (!(e.frozen > 0) && !(e.slow % 3)) e.t++;
          if (e.flash > 0) e.flash--;
        }
      }
      if (!e.active) continue;
      if (e.frozen > 0) { e.frozen--; continue; }
      if (e.slow > 0 && --e.slow % 3) { /* 遅くなっている間は 3 回に 1 回だけ動く */ } else e.update(this);
      if (!e.boss) this.keepOutOfArena(e);
      if (e.y > this.level.height * TILE) e.dead = true;
      const harmless = e.hidden || (e.boss && !e.vulnerable && e.mode !== 'under');
      if (!e.dead && !harmless && overlap(contactBox(e), p)) p.damage(this, e.dmg, e.cx);
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  /** 雑魚敵はボス部屋の扉より中へ入れない(飛ぶ敵も含む) */
  keepOutOfArena(e) {
    for (const a of [this.level.arena]) {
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
      if (s.weapon === 'buster') {
        s.t++;
        s.x += s.vx;
        if (this.hitsWall(s)) {
          s.dead = true;
          s.wallHit = true;
          this.breakRock(s.x + s.w / 2, s.y + s.h / 2);
        }
      } else stepShot(this, s);
      if (Math.abs(s.x - p.cx) > 260) s.dead = true;
      if (s.wallHit) this.emit('spark', s.x + s.w / 2, s.y + s.h / 2, { level: s.level });
      if (s.dead) continue;
      for (const b of this.bullets) {
        if (!b.pop || b.dead || !overlap(s, b) || s.popped === b) continue;
        b.hp -= s.dmg;
        s.popped = b;
        this.emit(b.hp <= 0 ? 'explode' : 'block', b.x + b.w / 2, b.y + b.h / 2, { level: 0, size: 0.6 });
        if (b.hp <= 0) b.dead = true;
        if (s.level < 2 && !s.pierce) s.dead = true;
      }
      if (s.dead) continue;
      for (const e of this.enemies) {
        if (e.dead || !e.active || e.hidden || !overlap(s, e)) continue;
        const last = s.hit.get(e);
        if (last !== undefined && !(s.rehit && s.t - last >= s.rehit)) continue;
        const r = e.takeHit(this, s);
        if (r === 'pass') continue;
        s.hit.set(e, s.t);
        if (s.kind === 'ice' && !e.boss) e.frozen = 170;
        if (s.kind === 'clock' && !e.boss) e.slow = 270;
        const at = s.kind === 'clock' ? [e.cx, e.cy] : [s.x + s.w / 2, s.y + s.h / 2];
        this.emit(r === 'block' ? 'block' : r === 'weak' ? 'weak' : 'hit', ...at, { level: s.level });
        if (!s.pierce && (r === 'block' || s.level < 2 || !e.dead)) {
          s.dead = true;
          break;
        }
      }
    }
    // 輪に触れている間は、弾もゆっくりになる
    const slow = this.shots.find((s) => s.kind === 'clock');
    if (slow) this.slowTime = 200;
    else if (this.slowTime > 0) this.slowTime--;
    for (const b of this.bullets) {
      if (b.dead) continue;
      if (!(this.slowTime > 0 && this.time % 3)) stepBullet(this, b);
      if (b.end && b.boom) this.emit('explode', b.x + b.w / 2, b.y + b.h / 2, { size: 0.8 });
      if (b.end && b.kind === 'icicle') this.emit('shatter', b.x + b.w / 2, b.y + b.h);
      if (b.end && b.thorn) {
        const row = Math.floor((b.y + b.h / 2) / TILE);
        if (!this.solidAt(Math.floor((b.x + b.w / 2) / TILE), row - 1)) this.field('thorn', b.x - 7, row * TILE - 14, 24, 14, { warn: 22, hold: 150, dmg: 3 });
      }
      if (!b.dead && !b.wait && this.state === 'play' && overlap(b, p) && p.damage(this, b.dmg, b.x + b.w / 2) && !b.keep) b.dead = true;
    }
    for (const b of this.bolts) {
      b.t++;
      if (b.t === b.warn) this.emit(b.kind === 'bolt' ? 'thunder' : b.kind, b.x + b.w / 2, b.y + b.h, { w: b.w });
      if (b.t >= b.warn && b.t < b.end && this.state === 'play' && overlap(b, p)) p.damage(this, b.dmg, b.x + b.w / 2);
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
        this.cores.add(this.stage.id);
        this.coreFound = true;
        this.maxHp += CORE_HP;
        p.hp = this.maxHp;
      } else if (it.type === 'ammo' || it.type === 'ammoBig') {
        if (!this.addEnergy(it.type === 'ammoBig' ? 14 : 6) && !it.temp) continue;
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
    const a = this.level.arena;
    if (p.x > a.x0 + 6 && p.y + p.h > a.floor - 12 * TILE && p.y < a.floor) this.startBoss();
  }

  /** 近くにある案内板の ID */
  get hint() {
    const p = this.player;
    const s = this.signs.find((g) => Math.abs(g.x - p.cx) < 56 && Math.abs(g.y - p.y - p.h) < 90);
    return s?.id ?? null;
  }

  result() {
    const seconds = Math.round(this.playTime / 60);
    const core = this.cores.has(this.stage.id);
    const score = (seconds < 180 ? 2 : seconds < 300 ? 1 : 0) + (this.deaths === 0 ? 2 : this.deaths < 3 ? 1 : 0) + (core ? 1 : 0);
    const rank = score >= 5 ? 'S' : score >= 4 ? 'A' : score >= 2 ? 'B' : 'C';
    return { seconds, deaths: this.deaths, core, continues: this.continues, rank };
  }
}

export const NO_INPUT = Object.freeze({
  left: false, right: false, jump: false, shot: false, dash: false,
  pressed: Object.freeze({ jump: false, shot: false, dash: false }),
});
