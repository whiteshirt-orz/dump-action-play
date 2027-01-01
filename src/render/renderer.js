import { TILE, ENERGY_MAX } from '../core/constants.js';
import { WEAPONS } from '../core/weapons.js';
import { Backdrop, THEMES } from './backdrop.js';
import { TileRenderer } from './tiles.js';
import { drawEnemy } from './actors.js';
import { drawRaika } from './raika.js';
import { drawBullet, drawWeaponShot, drawGimmick, drawHub, drawField, drawParcel, weaponIcon } from './effects.js';
import { box, disc, glow, limb, poly, INK, TAU } from './draw.js';

const FONT = '"Hiragino Kaku Gothic ProN","Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';

// 絵の砲口は弾の判定より少し高い。弾を砲口から出し、飛ぶ間に判定の高さへ合わせる
const MUZZLE = { idle: 3, run: 3, jump: 4.5, fall: 3, dash: -2, wall: 5 };

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d', { alpha: false });
    this.parts = [];
    this.cam = { x: 0, y: 0, look: 0 };
    this.shake = 0;
    this.flash = 0;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /** 表示領域に合わせて解像度と見える範囲を決める */
  resize(cssW, cssH, dpr) {
    const aspect = cssW / cssH;
    this.vh = aspect < 1.5 ? 240 : 216;
    this.vw = Math.max(280, Math.min(470, this.vh * aspect));
    const pxH = Math.min(Math.round(cssH * dpr), 900);
    this.canvas.height = pxH;
    this.canvas.width = Math.round(pxH * aspect);
    this.scale = this.canvas.width / this.vw;
    this.vh = this.canvas.height / this.scale;
    this.backdrop = new Backdrop(this.scale);
    if (this.world) this.tiles = new TileRenderer(this.world.level, this.scale);
  }

  setWorld(world) {
    this.world = world;
    this.tiles = new TileRenderer(world.level, this.scale);
    this.parts = [];
    this.trail = [];
    this.zone = world.zoneAt(world.player.cx).theme;
    this.zoneId = world.zoneAt(world.player.cx).id;
    this.hubs = world.level.spawns.filter((s) => s.type === 'hub');
    this.zoneName = world.zoneAt(world.player.cx).name;
    this.dawn = 0;
    this.zoneFade = 0;
    this.banner = 150;
    this.snap = true;
  }

  // ── 粒子 ──
  add(kind, x, y, o = {}) {
    if (this.parts.length < 260) this.parts.push({ kind, x, y, vx: 0, vy: 0, t: 0, life: 20, r: 2, g: 0, color: '#fff', ...o });
  }

  burst(n, x, y, speed, o) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const s = speed * (0.4 + Math.random() * 0.6);
      this.add(o.kind ?? 'spark', x, y, { ...o, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: o.life * (0.6 + Math.random() * 0.4) });
    }
  }

  explode(x, y, k) {
    this.add('glow', x, y, { r: 34 * k, life: 14, color: '#ffb347' });
    this.add('ring', x, y, { r: 26 * k, life: 18, color: '#ffe9b0' });
    this.burst(8, x, y, 2 * k, { kind: 'smoke', r: 7 * k, life: 30, color: '#59506e' });
    this.burst(8, x, y, 1.4 * k, { kind: 'fire', r: 8 * k, life: 20, color: '#ffd640' });
    this.burst(7, x, y, 3.4 * k, { kind: 'debris', r: 2, life: 40, g: 0.18, color: '#8a93b0' });
  }

  onEvent(e) {
    const { x, y } = e;
    switch (e.type) {
      case 'jump': case 'land':
        for (const s of [-1, 1]) this.add('smoke', x + s * 4, y - 1, { vx: s * 0.9, r: 3, life: 14, color: '#c9d3ea' });
        break;
      case 'dash':
        for (let i = 0; i < 4; i++) this.add('smoke', x - e.face * 6, y - 3 - i, { vx: -e.face * (0.6 + i * 0.4), vy: -0.2 * i, r: 4, life: 18, color: '#c9d3ea' });
        break;
      case 'dashTrail': this.trail.push({ t: 0, pose: this.pose(), x: this.world.player.cx, y: this.world.player.y + 26, face: this.world.player.face }); break;
      case 'kick':
        this.add('ring', x, y - 6, { r: 9, life: 10, color: '#ffffff' });
        this.burst(5, x, y - 6, 2, { life: 12, color: '#ffe9b0' });
        break;
      case 'slide': this.add('smoke', x, y - 2, { vy: -0.5, r: 3, life: 14, color: '#c9d3ea' }); break;
      case 'shoot': {
        const lift = MUZZLE[this.world.player.state] ?? 3;
        const shot = this.world.shots.at(-1); // 撃った瞬間に当たって消えていることがある
        if (shot?.t <= 1) shot.lift = lift;
        this.add('glow', x, y - lift, { r: 8 + e.level * 9, life: 7, color: e.level === 2 ? '#ffd640' : '#4be3ff' });
        break;
      }
      case 'weak':
        this.burst(14, x, y, 3.6, { life: 20, color: '#ffe066' });
        this.add('ring', x, y, { r: 30, life: 14, color: '#ffffff' });
        this.add('text', x, y - 26, { vy: -0.5, life: 50, text: '効いた!', color: '#ffe066' });
        this.shake = Math.max(this.shake, 6);
        break;
      case 'weapon': this.add('glow', x, y, { r: 15, life: 9, color: WEAPONS[e.id].color }); break;
      case 'switch': this.add('ring', x, y + 14, { r: 20, life: 12, color: WEAPONS[e.id].color }); break;
      case 'splash':
        this.burst(9, x, y, 2, { life: 22, g: 0.12, kind: 'debris', r: 1.4, color: '#dffcff' });
        break;
      case 'spring': this.add('ring', x, y, { r: 20, life: 12, color: '#ffe066' }); break;
      case 'shatter': this.burst(8, x, y - 4, 2.2, { kind: 'debris', life: 24, g: 0.16, r: 1.8, color: '#dffaff' }); break;
      case 'sprout': this.burst(8, x, y - 3, 1.8, { life: 18, color: '#9fdc4a' }); break;
      case 'warp':
        this.add('beam', x, y, { life: 16, color: '#d9a8ff' });
        this.add('ring', x, y, { r: 30, life: 16, color: '#d9a8ff' });
        break;
      case 'windTrail': this.add('glow', x, y, { r: 18, life: 12, color: '#7ef0b2' }); break;
      case 'vine': case 'pillar': case 'water': this.shake = Math.max(this.shake, 3); break;
      case 'deliver': this.burst(16, x, y, 2.4, { life: 34, color: '#ffe9a0' }); break;
      case 'hit':
        this.burst(4 + e.level * 5, x, y, 2.6 + e.level, { life: 13, color: e.level === 2 ? '#ffe066' : '#c6fff4' });
        this.add('ring', x, y, { r: 9 + e.level * 8, life: 10, color: '#ffffff' });
        if (e.level === 2) this.shake = Math.max(this.shake, 3);
        break;
      case 'block': this.burst(4, x, y, 2, { life: 10, color: '#ffe066' }); break;
      case 'spark': this.burst(3 + e.level * 3, x, y, 2, { life: 9, color: '#c6fff4' }); break;
      case 'shieldBreak': this.burst(10, x, y, 3, { kind: 'debris', life: 34, g: 0.18, r: 2.6, color: '#ffd640' }); break;
      case 'explode': this.explode(x, y, e.size); break;
      case 'crumble': this.burst(5, x, y, 1.6, { kind: 'debris', life: 30, g: 0.2, r: 2.4, color: '#b98a5a' }); break;
      case 'hurt':
        this.shake = 6;
        this.burst(8, x, y, 2.6, { life: 16, color: '#ff8a8a' });
        break;
      case 'playerDie':
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          for (const s of [1, 2]) this.add('orb', x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 5, life: 70, color: '#4be3ff' });
        }
        this.shake = 9;
        break;
      case 'pickup': this.burst(8, x, y, 1.6, { life: 18, color: '#8dffb0' }); break;
      case 'core':
        this.burst(18, x, y, 2.6, { life: 28, color: '#ff9ad5' });
        this.add('ring', x, y, { r: 40, life: 26, color: '#ff9ad5' });
        this.add('text', x, y - 14, { vy: -0.3, life: 90, text: '最大体力アップ!', color: '#ffd0ee' });
        break;
      case 'checkpoint':
        this.add('ring', x, y - 24, { r: 34, life: 24, color: '#8dffb0' });
        this.add('text', x, y - 46, { vy: -0.25, life: 80, text: 'チェックポイント', color: '#c9ffd9' });
        break;
      case 'spawn':
        this.add('beam', x, y, { life: 22, color: '#4be3ff' });
        break;
      case 'quake':
        this.shake = 7;
        for (let i = -3; i <= 3; i++) this.add('smoke', x + i * 9, y - 3, { vx: i * 0.4, vy: -0.6, r: 5, life: 24, color: '#a9a2b8' });
        break;
      case 'dust': this.add('smoke', x, y - 3, { vy: -0.4, r: 5, life: 20, color: '#a9a2b8' }); break;
      case 'warn': this.add('ring', x, y, { r: 30, life: 20, color: '#ff4d7a' }); break;
      case 'rage':
        this.shake = 9;
        this.add('ring', x, y, { r: 90, life: 34, color: '#ff4d7a' });
        break;
      case 'bossTrail': this.add('glow', x, y, { r: 22, life: 14, color: '#8a5cff' }); break;
      case 'thunder':
        this.shake = Math.max(this.shake, 5);
        this.burst(8, x, y - 4, 3, { life: 14, color: '#d9c8ff' });
        break;
      case 'bossDown': this.flash = 1; this.shake = 12; break;
      case 'bossExplode':
        for (let i = 0; i < 5; i++) this.explode(x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 40, 1.6);
        this.flash = 1;
        this.shake = 14;
        break;
      default:
    }
  }

  pose() {
    const w = this.world;
    const p = w.player;
    const lv = p.chargeLevel(w);
    return {
      state: p.state, t: w.time, run: p.run, shoot: p.shootAnim, land: p.landAnim, charge: lv,
      quiet: w.diff.autoCharge && !p.hold,
    };
  }

  /** ゲームが 1 フレーム進むごとに呼ぶ */
  tick() {
    const w = this.world;
    for (const e of w.events) this.onEvent(e);
    for (const p of this.parts) {
      p.t++;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.g;
      if (p.kind === 'smoke' || p.kind === 'fire') { p.vx *= 0.92; p.vy *= 0.92; }
    }
    this.parts = this.parts.filter((p) => p.t < p.life);
    for (const t of this.trail) t.t++;
    this.trail = this.trail.filter((t) => t.t < 14);
    this.shake *= 0.86;
    this.flash = Math.max(0, this.flash - 0.03);
    this.dawn = w.stage.final && (w.endTime || w.state === 'clear') ? Math.min(1, (w.endTime ?? 0) / 150) : 0;

    const p = w.player;
    const zone = w.zoneAt(p.cx);
    if (zone.id !== this.zoneId) {
      this.zoneId = zone.id;
      this.prevZone = this.zone;
      this.zone = zone.theme;
      this.zoneFade = this.prevZone !== this.zone ? 1 : 0;
      this.zoneName = zone.name;
      this.banner = 150;
    }
    this.zoneFade = Math.max(0, this.zoneFade - 0.04);
    if (this.banner > 0) this.banner--;

    // カメラ
    const cam = this.cam;
    cam.look += (p.face * 26 - cam.look) * 0.04;
    let tx = p.cx + cam.look - this.vw / 2;
    if (w.arena) {
      const mid = (w.arena.x0 + w.arena.x1) / 2;
      const spare = Math.max(0, (w.arena.x1 - w.arena.x0 + 32 - this.vw) / 2);
      tx = Math.max(mid - this.vw / 2 - spare, Math.min(mid - this.vw / 2 + spare, p.cx - this.vw / 2));
    }
    tx = Math.max(0, Math.min(w.level.width * TILE - this.vw, tx));
    const tyRaw = p.y + 13 - this.vh * 0.56;
    const ty = Math.max(zone.y0 * TILE, Math.min(zone.y1 * TILE - this.vh, tyRaw));
    if (this.snap || Math.abs(tx - cam.x) > 700) {
      cam.x = tx;
      cam.y = ty;
      this.snap = false;
    } else {
      cam.x += (tx - cam.x) * (w.arena ? 0.08 : 0.16);
      cam.y += (ty - cam.y) * 0.14;
    }
  }

  // ── 描画 ──
  draw(mode = 'play') {
    const { c, world: w, cam, vw, vh } = this;
    const p = w.player;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.backdrop.draw(c, this.zone, vw, vh, cam.x, cam.y, w.time, this.dawn);
    if (this.zoneFade > 0) {
      c.globalAlpha = this.zoneFade;
      this.backdrop.draw(c, this.prevZone, vw, vh, cam.x, cam.y, w.time, 0);
      c.globalAlpha = 1;
    }

    const k = this.reduced ? 0 : this.shake;
    const view = { x: cam.x + (Math.random() - 0.5) * k, y: cam.y + (Math.random() - 0.5) * k };
    const snap = (v) => Math.round(v * this.scale) / this.scale;
    c.save();
    c.translate(-snap(view.x), -snap(view.y));
    this.tiles.draw(c, w, view, vw, vh);

    const seen = (o, m = 40) => o.x + (o.w ?? 0) > view.x - m && o.x < view.x + vw + m;
    for (const s of w.signs) if (seen(s)) this.sign(s, w);
    w.checkpoints.forEach((s, i) => { if (i > 0 && seen(s)) this.flag(s, i <= w.checkpoint, w.time); });
    for (const g of this.hubs) if (seen(g, g.r + 60)) drawHub(c, g, w.time, this.zone);
    for (const g of w.gimmicks) if (seen(g, 180)) drawGimmick(c, g, w.time);
    for (const r of w.level.winds) if (r.x < view.x + vw && r.x + r.w > view.x) this.wind(r, w.time, view);
    if (w.gust) this.wind({ x: w.arena.x0, y: w.arena.floor - 190, w: w.arena.x1 - w.arena.x0, h: 190, vx: w.gust, lift: 0 }, w.time, view);
    for (const m of w.movers) if (seen(m)) this.mover(m, w.time);
    for (const it of w.items) if (seen(it) && !(it.temp && it.t > 380 && it.t % 6 < 3)) this.item(it, w.time);
    for (const b of w.bolts) { if (b.kind === 'bolt') this.bolt(b); else drawField(c, b); }
    for (const e of w.enemies) {
      if (!seen(e, 60) || (e.boss && (!e.active || e.hidden))) continue;
      const blink = e.flash > 0 && e.flash % 4 >= 2;
      if (e.boss && e.mode === 'dying' && e.mt % 4 < 2) c.globalAlpha = 0.6;
      drawEnemy(c, e);
      c.globalAlpha = 1;
      if (e.frozen > 0) {
        const j = e.frozen < 40 ? Math.sin(e.frozen * 1.6) : 0;
        box(c, e.x - 3 + j, e.y - 3, e.w + 6, e.h + 4, 3, '#9be8ff88', '#e8fbff', 1.2);
      } else if (e.slow > 0) glow(c, e.x + e.w / 2, e.y + e.h / 2, e.w, '#d9a8ff', 0.5);
      if (blink) glow(c, e.x + e.w / 2, e.y + e.h / 2, Math.max(e.w, e.h) * 0.95, '#ffffff', 0.95);
    }

    for (const t of this.trail) {
      c.save();
      c.globalAlpha = 0.32 * (1 - t.t / 14);
      c.translate(t.x, t.y);
      c.scale(t.face, 1);
      drawRaika(c, { ...t.pose, charge: 0 });
      c.restore();
    }
    if (mode !== 'title' && !p.dead && !(p.inv > 0 && p.hurt === 0 && w.time % 6 < 3)) {
      c.save();
      c.translate(p.cx, p.y + p.h);
      c.scale(p.face, 1);
      drawRaika(c, this.pose());
      c.restore();
    }
    if (w.delivered) {
      const b = w.boss;
      const d = Math.sign(p.cx - b.cx) || 1;
      drawParcel(c, b.cx + d * (b.w / 2 + 7), b.y + b.h, Math.min(1, Math.max(0, (w.stateTime - 210) / 24)), w.time);
    }
    for (const s of w.shots) { if (s.weapon === 'buster') this.shot(s); else drawWeaponShot(c, s); }
    for (const b of w.bullets) this.bullet(b);
    for (const q of this.parts) this.part(q);
    for (const r of w.level.water) if (r.x < view.x + vw && r.x + r.w > view.x) this.water(r, w.time, view);
    c.restore();

    this.weather(w);
    if (this.flash > 0) {
      c.fillStyle = `rgba(255,255,255,${this.flash * (this.reduced ? 0.35 : 0.8)})`;
      c.fillRect(0, 0, vw, vh);
    }
    if (mode !== 'title') this.hud(w);
  }

  weather(w) {
    const { c, vw, vh } = this;
    if (this.reduced) return;
    if (this.zone === 'ice') return this.snow(w);
    const heavy = this.zone === 'harbor' ? 46 : this.zone === 'sky' ? 26 * (1 - this.dawn) : 0;
    c.strokeStyle = '#cfe0ff';
    c.globalAlpha = 0.22;
    c.lineWidth = 0.7;
    c.beginPath();
    for (let i = 0; i < heavy; i++) {
      const sp = 7 + (i % 5);
      const x = (((i * 97.3 - w.time * sp * 0.45 - this.cam.x * 0.9) % (vw + 40)) + vw + 40) % (vw + 40);
      const y = ((i * 53.7 + w.time * sp) % (vh + 30)) - 20;
      c.moveTo(x, y);
      c.lineTo(x - 5, y + 12);
    }
    c.stroke();
    c.globalAlpha = 1;
    // 遠雷
    const beat = w.time % 760;
    if (heavy && (beat < 5 || (beat > 9 && beat < 13))) {
      c.fillStyle = 'rgba(200,190,255,0.10)';
      c.fillRect(0, 0, vw, vh);
    }
  }

  snow(w) {
    const { c, vw, vh } = this;
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 54; i++) {
      const sp = 0.7 + (i % 5) * 0.3;
      const x = (((i * 97.3 - w.time * sp * 1.3 - this.cam.x * (0.5 + (i % 3) * 0.25)) % (vw + 20)) + vw + 20) % (vw + 20);
      const y = ((i * 53.7 + w.time * sp) % (vh + 10)) - 5;
      c.globalAlpha = 0.5 + (i % 3) * 0.2;
      c.beginPath();
      c.arc(x - 10, y + Math.sin(w.time * 0.03 + i) * 3, 0.8 + (i % 3) * 0.5, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /** 風の向きが分かるように、流れる線を描く */
  wind(r, t, view) {
    const { c } = this;
    c.strokeStyle = '#ffffff';
    c.lineCap = 'round';
    c.lineWidth = 1.2;
    const n = Math.round((r.w * r.h) / 2600);
    for (let i = 0; i < n; i++) {
      const k = (t * 0.016 * (0.7 + (i % 4) * 0.2) + i * 0.377) % 1;
      c.globalAlpha = Math.sin(k * Math.PI) * 0.55;
      c.beginPath();
      if (r.lift) {
        const x = r.x + ((i * 61.3) % r.w);
        const y = r.y + r.h - k * r.h;
        c.moveTo(x, y);
        c.bezierCurveTo(x + 3, y + 7, x - 3, y + 13, x, y + 20);
      } else {
        const y = r.y + ((i * 47.9) % r.h);
        const x = r.vx > 0 ? r.x + k * r.w : r.x + r.w - k * r.w;
        if (x < view.x - 40 || x > view.x + this.vw + 40) continue;
        const d = Math.sign(r.vx);
        c.moveTo(x, y);
        c.bezierCurveTo(x - d * 9, y - 3, x - d * 17, y + 3, x - d * 26, y);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  water(r, t, view) {
    const { c } = this;
    const x0 = Math.max(r.x, view.x - 4);
    const x1 = Math.min(r.x + r.w, view.x + this.vw + 4);
    c.fillStyle = 'rgba(40,140,200,0.2)';
    c.fillRect(x0, r.y, x1 - x0, r.h);
    c.strokeStyle = '#dffcff';
    c.globalAlpha = 0.8;
    c.lineWidth = 1.6;
    c.beginPath();
    for (let x = x0; x <= x1; x += 5) c.lineTo(x, r.y + Math.sin(x * 0.06 + t * 0.05) * 1.6);
    c.stroke();
    c.globalAlpha = 1;
  }

  sign(s, w) {
    const { c } = this;
    const near = w.hint === s.id;
    limb(c, [s.x, s.y, s.x, s.y - 16], 2, '#59617f');
    box(c, s.x - 9, s.y - 28, 18, 13, 2, near ? '#ffd640' : '#3b4163', INK, 1);
    c.fillStyle = near ? INK : '#ffd640';
    c.font = `bold 10px ${FONT}`;
    c.textAlign = 'center';
    c.fillText('!', s.x, s.y - 18);
  }

  flag(s, on, t) {
    const { c } = this;
    const col = on ? '#8dffb0' : '#6b7698';
    box(c, s.x - 8, s.y - 4, 16, 4, 1, '#3b4163');
    limb(c, [s.x - 5, s.y - 4, s.x - 5, s.y - 30], 1.8, '#8a93b0');
    limb(c, [s.x + 5, s.y - 4, s.x + 5, s.y - 30], 1.8, '#8a93b0');
    c.globalAlpha = on ? 0.75 : 0.3;
    c.fillStyle = col;
    for (let i = 0; i < 4; i++) c.fillRect(s.x - 4, s.y - 28 + ((i * 6 + (on ? t * 0.25 : 0)) % 24), 8, 1.6);
    c.globalAlpha = 1;
    disc(c, s.x, s.y - 33, 3.4, col);
    if (on) glow(c, s.x, s.y - 33, 14, '#8dffb0', 0.6);
  }

  mover(m, t) {
    const { c } = this;
    for (const x of [m.x + 10, m.x + m.w - 10]) glow(c, x, m.y + 12, 7 + Math.sin(t * 0.4) * 1.5, '#4be3ff', 0.7);
    box(c, m.x, m.y, m.w, 9, 3, '#59617f', INK, 1.1);
    c.fillStyle = '#ffd640';
    c.fillRect(m.x + 2, m.y + 0.7, m.w - 4, 2.4);
    c.fillStyle = '#39405f';
    c.fillRect(m.x + 5, m.y + 5, m.w - 10, 1.4);
  }

  item(it, t) {
    const { c } = this;
    const x = it.x + it.w / 2;
    const y = it.y + it.h / 2 + (it.temp ? 0 : Math.sin(t * 0.07) * 1.6);
    if (it.type === 'core') {
      glow(c, x, y, 18 + Math.sin(t * 0.1) * 3, '#ff9ad5', 0.8);
      const s = Math.cos(t * 0.05) * 6;
      poly(c, [x, y - 8, x + s, y, x, y + 8, x - s, y], '#ff6fc0');
      poly(c, [x, y - 8, x + s * 0.4, y, x, y + 8], '#ffd0ee', null);
      return;
    }
    const r = it.type.endsWith('Big') ? 7 : 4.6;
    if (it.type.startsWith('ammo')) {
      glow(c, x, y, r * 2, '#ffe14b', 0.5);
      box(c, x - r * 0.7, y - r, r * 1.4, r * 2, r * 0.4, '#3b4163');
      box(c, x - r * 0.35, y - r * 1.25, r * 0.7, r * 0.4, 0.5, '#8a93b0');
      poly(c, [x + r * 0.2, y - r * 0.75, x - r * 0.42, y + r * 0.1, x - 0.2, y + r * 0.1, x - r * 0.2, y + r * 0.8, x + r * 0.44, y - r * 0.12, x + 0.2, y - r * 0.12], '#ffe14b', null);
      return;
    }
    glow(c, x, y, r * 2, '#8dffb0', 0.5);
    box(c, x - r, y - r * 0.8, r * 2, r * 1.6, r * 0.7, '#f3f6fc');
    box(c, x - r * 0.55, y - r * 0.8, r * 1.1, r * 1.6, 0.5, '#3fd07a', null);
    c.fillStyle = '#d5ffe4';
    c.fillRect(x - r * 0.4, y - r * 0.6, r * 0.3, r * 1.1);
  }

  bolt(b) {
    const { c } = this;
    const x = b.x + b.w / 2;
    const bottom = b.y + b.h;
    if (b.t < b.warn) {
      const k = b.t / b.warn;
      c.fillStyle = `rgba(255,77,122,${0.1 + k * 0.16})`;
      c.fillRect(b.x, b.y, b.w, b.h);
      c.fillStyle = b.t % 10 < 5 ? '#ff4d7a' : '#ffd0dc';
      c.fillRect(b.x, bottom - 3, b.w, 3);
      return;
    }
    glow(c, x, bottom, 40, '#b98cff', 0.9);
    for (const [w, col] of [[15, '#8a5cff'], [7, '#d9c8ff'], [2.6, '#ffffff']]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(x, b.y);
      for (let i = 1; i < 9; i++) c.lineTo(x + Math.sin(i * 7.7 + b.t * 1.9) * 6, b.y + (b.h * i) / 9);
      c.lineTo(x, bottom);
      c.stroke();
    }
  }

  shot(s) {
    const { c } = this;
    const x = s.x + s.w / 2;
    const y = s.y + s.h / 2 - (s.lift ?? 0) * Math.max(0, 1 - s.t / 14);
    const d = Math.sign(s.vx);
    if (s.level === 0) {
      glow(c, x, y, 10, '#4be3ff', 0.7);
      box(c, x - 5, y - 2.4, 10, 4.8, 2.4, '#eafcff', '#18a9c9', 1);
      return;
    }
    const col = s.level === 2 ? '#ffd640' : '#4be3ff';
    const r = s.level === 2 ? 11 : 6.5;
    glow(c, x, y, r * 2.4, col, 0.9);
    for (let i = 3; i >= 0; i--) {
      c.globalAlpha = 1 - i * 0.24;
      const rr = r * (1 - i * 0.2) + Math.sin(s.t * 1.3 + i) * 0.8;
      disc(c, x - d * i * r * 0.75, y + Math.sin(s.t * 0.9 + i * 2) * i * 0.9, rr, i ? col : '#fffbe6', i ? null : col, 2);
    }
    c.globalAlpha = 1;
  }

  bullet(b) {
    const { c } = this;
    if (drawBullet(c, b)) return;
    const x = b.x + b.w / 2;
    const y = b.y + b.h / 2;
    if (b.kind === 'bullet') {
      glow(c, x, y, 10, '#ff7b5e', 0.8);
      disc(c, x, y, 3.8, '#ff5a4d', INK, 0.8);
      disc(c, x, y, 1.9, '#ffe9d0', null);
    } else if (b.kind === 'orb') {
      glow(c, x, y, 18, '#b98cff', 0.9);
      disc(c, x, y, 6.4 + Math.sin(b.t * 0.5), '#8a5cff', INK, 0.8);
      disc(c, x, y, 3.2, '#ffffff', null);
    } else if (b.kind === 'bomb') {
      disc(c, x, y, 6, '#39405f');
      disc(c, x - 1.6, y - 1.8, 1.7, '#8a93b0', null);
      glow(c, x + 3, y - 6, 6, '#ffb347', b.t % 8 < 4 ? 1 : 0.5);
    } else {
      const h = Math.min(1, b.t / 8);
      const bt = b.y + b.h;
      const d = Math.sign(b.vx);
      glow(c, x, bt - 8, 18, '#ffb347', 0.7);
      poly(c, [x - d * 9, bt, x - d * 3, bt - 12 * h, x + d * 2, bt - 24 * h, x + d * 4, bt - 12 * h, x + d * 8, bt], '#ffb347', '#a8451f', 1);
      poly(c, [x - d * 3, bt, x + d * 1, bt - 13 * h, x + d * 4, bt], '#fff3c4', null);
    }
  }

  part(q) {
    const { c } = this;
    const k = q.t / q.life;
    c.globalAlpha = 1 - k;
    if (q.kind === 'spark') {
      c.strokeStyle = q.color;
      c.lineWidth = 1.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(q.x, q.y);
      c.lineTo(q.x - q.vx * 2.4, q.y - q.vy * 2.4);
      c.stroke();
    } else if (q.kind === 'smoke' || q.kind === 'fire') {
      c.globalAlpha = (1 - k) * 0.8;
      c.fillStyle = q.kind === 'fire' && k > 0.4 ? '#ff7b2e' : q.color;
      c.beginPath();
      c.arc(q.x, q.y, q.r * (q.kind === 'fire' ? 1 - k * 0.7 : 0.6 + k * 0.7), 0, TAU);
      c.fill();
    } else if (q.kind === 'ring') {
      c.strokeStyle = q.color;
      c.lineWidth = 2.4 * (1 - k);
      c.beginPath();
      c.arc(q.x, q.y, q.r * Math.sqrt(k), 0, TAU);
      c.stroke();
    } else if (q.kind === 'glow') glow(c, q.x, q.y, q.r * (1 - k * 0.4), q.color, 1);
    else if (q.kind === 'debris') {
      c.fillStyle = q.color;
      c.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 1.5);
    } else if (q.kind === 'orb') {
      glow(c, q.x, q.y, q.r * 2.4, q.color, 1);
      disc(c, q.x, q.y, q.r * (1 - k * 0.6), '#ffffff', q.color, 1.4);
    } else if (q.kind === 'beam') {
      c.fillStyle = q.color;
      const w = 16 * (1 - k);
      c.fillRect(q.x - w / 2, q.y - 200, w, 213);
      c.fillStyle = '#ffffff';
      c.fillRect(q.x - w / 5, q.y - 200, w / 2.5, 213);
    } else if (q.kind === 'text') {
      c.globalAlpha = Math.min(1, (1 - k) * 3);
      this.text(q.text, q.x, q.y, 9, q.color, 'center');
    }
    c.globalAlpha = 1;
  }

  text(s, x, y, size, color, align = 'left', weight = 800) {
    const { c } = this;
    c.font = `${weight} ${size}px ${FONT}`;
    c.textAlign = align;
    c.lineJoin = 'round';
    c.strokeStyle = '#0d1024';
    c.lineWidth = size * 0.3;
    c.strokeText(s, x, y);
    c.fillStyle = color;
    c.fillText(s, x, y);
  }

  bar(x, y, w, k, color, back = '#0d1024cc') {
    const { c } = this;
    const sk = 3;
    poly(c, [x + sk, y, x + w + sk, y, x + w, y + 7, x, y + 7], back, '#f3f6fc', 1);
    const f = Math.max(0, Math.min(1, k)) * (w - 2);
    if (f > 0.5) {
      poly(c, [x + 1 + sk, y + 1, x + 1 + f + sk, y + 1, x + 1 + f, y + 6, x + 1, y + 6], color, null);
      poly(c, [x + 1 + sk, y + 1, x + 1 + f + sk, y + 1, x + f + sk - 0.2, y + 2.6, x + sk, y + 2.6], '#ffffff66', null);
    }
  }

  hud(w) {
    const { c, vw, vh } = this;
    const p = w.player;
    const L = this.insetL ?? 8;
    this.text('ライカ', L, 14, 8, '#ffffff');
    const k = p.hp / w.maxHp;
    this.bar(L, 18, 56 + (w.maxHp - w.diff.hp) * 2, k, k > 0.5 ? '#3fd07a' : k > 0.25 ? '#ffd640' : '#ff5a5a');
    for (let i = 0; i < w.lives; i++) {
      const x = L + 34 + i * 9;
      disc(c, x, 11, 3, '#f3f6fc', INK, 0.8);
      c.fillStyle = '#4be3ff';
      c.fillRect(x - 0.4, 10, 2.8, 1.8);
    }
    const max = w.diff.autoCharge ? 96 : 78;
    const ck = Math.min(1, p.charge / max);
    if (ck > 0.1) {
      c.fillStyle = '#0d1024aa';
      c.fillRect(L + 1, 28, 40, 3);
      c.fillStyle = ck >= 1 ? '#ffd640' : '#4be3ff';
      c.fillRect(L + 1, 28, 40 * ck, 3);
    }
    if (w.weapon !== 'buster') {
      const e = w.energy[w.weapon] / ENERGY_MAX;
      weaponIcon(c, w.weapon, L + 6, 36, 6.5);
      this.bar(L + 15, 34, 41, e, WEAPONS[w.weapon].color);
      this.text(WEAPONS[w.weapon].name, L + 16, 32, 6, '#ffffff');
    }
    if (w.boss && w.state !== 'ending') {
      const bw = Math.min(170, vw * 0.45);
      const x = (vw - bw) / 2;
      this.bar(x, vh - 13, bw, w.boss.shownHp / w.boss.maxHp, '#ff4d7a');
      this.text(w.boss.name, x, vh - 17, 8, '#ffd0dc');
    }
    if (this.banner > 0 && !w.boss && THEMES[this.zone]) {
      const a = Math.min(1, this.banner / 30, (150 - this.banner) / 14);
      c.globalAlpha = a;
      const y = vh * 0.36;
      c.fillStyle = '#0d1024b0';
      c.fillRect(0, y - 17, vw, 25);
      c.fillStyle = THEMES[this.zone].edge;
      c.fillRect(0, y - 17, vw, 1);
      c.fillRect(0, y + 7, vw, 1);
      this.text(this.zoneName, vw / 2 + (1 - a) * 30, y, 14, '#ffffff', 'center');
      c.globalAlpha = 1;
    }
    if (w.boss?.mode === 'intro' && !w.dialog && w.time % 24 < 14) {
      this.text('WARNING', vw / 2, vh * 0.4, 20, '#ff4d5e', 'center', 900);
    }
    if (w.stage.final && w.endTime > 60) {
      c.globalAlpha = Math.min(1, (w.endTime - 60) / 40);
      this.text('嵐が、止んだ。', vw / 2, vh * 0.38, 15, '#ffffff', 'center');
      c.globalAlpha = 1;
    }
  }
}
