import { World } from './core/world.js';
import { InputState } from './core/input.js';
import { Renderer } from './render/renderer.js';
import { GameAudio } from './audio/audio.js';
import { Controls } from './ui/controls.js';
import { HINTS, ICON, time } from './ui/text.js';
import { portrait, icon, scene } from './ui/pictures.js';
import { STAGES, SELECT } from './core/stages.js';
import { WEAPONS } from './core/weapons.js';
import { DIFF, ENERGY_MAX } from './core/constants.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(`raika.${k}`)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`raika.${k}`, JSON.stringify(v)); } catch { /* 保存できなくても遊べる */ } },
};

const app = $('app');
const stage = $('stage');
const screen = $('screen');
const pad = $('pad');
const input = new InputState();
const audio = new GameAudio(store.get('muted', false));
const renderer = new Renderer($('game'));
const debug = new URLSearchParams(location.search).has('debug');

let mode = 'title'; // title / new / select / play / pause / gameover / clear
let world = new World({ difficulty: 'easy' });
let touch = matchMedia('(pointer: coarse)').matches;
let hitstop = 0;
let demo = 0;

// ── 進み具合の保存 ──
// done: 届け終えたステージ / cores: 取ったコア / best: ステージごとの最短 / total: 遊んだ時間の合計
const fresh = (difficulty) => ({ difficulty, done: [], cores: [], best: {}, total: 0 });
function load() {
  const s = store.get('save', null);
  if (!s || !DIFF[s.difficulty] || !Array.isArray(s.done) || !Array.isArray(s.cores)) return null;
  return { ...fresh(s.difficulty), ...s, done: s.done.filter((d) => STAGES[d]), cores: s.cores.filter((d) => STAGES[d]), best: s.best ?? {} };
}
let save = load();
const keep = () => store.set('save', save);
const has = (id) => !!save?.done.includes(id);
const arrived = () => SELECT.filter(has);

// ── 画面の大きさ ──
function layout() {
  const portrait = innerHeight > innerWidth * 1.05;
  document.body.classList.toggle('portrait', portrait);
  const r = stage.getBoundingClientRect();
  renderer.resize(r.width, r.height, Math.min(devicePixelRatio || 1, 3));
  const left = parseFloat(getComputedStyle($('corner')).paddingLeft) || 0; // ノッチの幅
  renderer.insetL = 8 + (left * renderer.vw) / r.width;
}

// ── 画面の切り替え ──
function show(name, html = '', cls = 'dim') {
  mode = name;
  controls.release();
  screen.className = html ? `open ${cls}` : '';
  screen.innerHTML = html;
  $('pause').hidden = name !== 'play';
  pad.hidden = !(touch && name === 'play');
  $('hint').hidden = true;
  $('dialog').hidden = true;
  armory();
  if (html) (screen.querySelector('.card.on, .main') ?? screen.querySelector('button'))?.focus({ preventScroll: true });
  else document.activeElement?.blur();
}

const DIFF_NAME = { easy: 'はじめて', normal: 'いつもの' };
const button = (act, label, main) => `<button type="button" data-act="${act}"${main ? ' class="main"' : ''}>${label}</button>`;

const choices = () => `${button('easy', 'はじめて<small>やられにくい。溜め撃ちは自動</small>', true)}
      ${button('normal', 'いつもの<small>手ごたえのある難しさ</small>')}`;

function titleScreen() {
  world = new World({ difficulty: 'easy' });
  renderer.setWorld(world);
  demo = 0;
  audio.play('title');
  const keys = touch
    ? '<span>画面のボタンで操作します。横向きにすると大きく遊べます</span>'
    : '<span><kbd>←</kbd><kbd>→</kbd>移動</span><span><kbd>Z</kbd>ジャンプ</span><span><kbd>X</kbd>ショット</span><span><kbd>C</kbd>ダッシュ</span><span><kbd>Q</kbd><kbd>E</kbd>武器</span><span><kbd>Esc</kbd>一時停止</span><span><kbd>M</kbd>消音</span>';
  const going = has('intro');
  show('title', `
    <div><h1>ライカ<br>ブレイク</h1>
    <p class="lead">嵐でも、ボスでも、荷物は届ける。${going ? `<br><span class="new">お届け ${arrived().length} / 8${has('final') ? '、全配達完了' : ''}</span>` : ''}</p></div>
    <div class="menu">
      ${going ? button('select', `つづきから<small>${DIFF_NAME[save.difficulty]}</small>`, true) + button('new', 'はじめから') : choices()}
    </div>
    <p class="keys">${keys}</p>`, 'title');
}

function newScreen() {
  show('new', `<h2>はじめから</h2><p>今の進み具合は消えます。</p><div class="menu">${choices()}</div><div class="menu sub">${button('title', 'やめる')}</div>`, 'dim full');
}

function begin(difficulty) {
  save = fresh(difficulty);
  start('intro');
}

function start(stage) {
  world = new World({
    stage, difficulty: save.difficulty, seed: debug ? 7 : (Math.random() * 1e9) | 0, weapons: save.done, cores: save.cores,
  });
  renderer.setWorld(world);
  show('play');
  setMusic();
}

// ── ステージ選択 ──
let picked = null;
let tapped = null; // 指やマウスで選んだカード。2 回目で出発する
function selectScreen() {
  tapped = null;
  audio.suspend(false);
  audio.play('select');
  const all = arrived().length === SELECT.length;
  if (!picked || (has(picked) && !(picked === 'final'))) picked = SELECT.find((id) => !has(id)) ?? 'final';
  const order = [...SELECT.slice(0, 4), 'final', ...SELECT.slice(4)];
  const card = (id) => {
    const s = STAGES[id];
    const locked = id === 'final' && !all;
    const label = locked ? `お届け ${arrived().length} / 8` : s.boss;
    return `<button type="button" class="card${has(id) ? ' done' : ''}" data-pick="${id}"${locked ? ' disabled' : ''} aria-label="${locked ? label : `${s.name}、${s.boss}${has(id) ? '、お届け済み' : ''}`}">
      <canvas data-face="${locked ? 'raika' : id}"></canvas><b>${label}</b>${has(id) ? '<i class="stamp">お届け済</i>' : ''}</button>`;
  };
  show('select', `<div class="map">${order.map(card).join('')}</div>
    <div class="info"><div id="info"></div>
    <div class="menu">${button('go', '出発', true)}</div>
    <div class="menu sub">${button('level', `難しさ: ${DIFF_NAME[save.difficulty]}`)}${button('title', 'タイトルへ')}</div></div>`, 'select full');
  for (const c of screen.querySelectorAll('canvas[data-face]')) portrait(c, c.dataset.face);
  pick(picked);
}

function pick(id) {
  picked = id;
  const s = STAGES[id];
  for (const c of screen.querySelectorAll('[data-pick]')) c.classList.toggle('on', c.dataset.pick === id);
  const best = save.best[id];
  const own = has(s.weak) && save.difficulty === 'easy';
  $('info').innerHTML = `<h2>${s.name}</h2>
    <p class="who">${s.job} <b>${s.boss}</b></p>
    <p>${s.trouble}。</p>
    <p class="parcel">荷物: <b>${s.parcel}</b></p>
    ${own && !has(id) ? `<p class="hint"><canvas data-icon="${s.weak}"></canvas>${WEAPONS[s.weak].name}が効きそう</p>` : ''}
    ${best ? `<p class="best">ベスト ${time(best.seconds)} ランク ${best.rank}${save.cores.includes(id) ? ' / コア入手済み' : ''}</p>` : ''}`;
  for (const c of $('info').querySelectorAll('canvas')) icon(c, c.dataset.icon);
}

function resume() {
  audio.suspend(false);
  show('play');
}

function pause() {
  if (mode !== 'play') return;
  const list = world.weapons.length > 1 ? `<div class="weapons">${world.weapons.map((id) => `<button type="button" data-weapon="${id}"${id === world.weapon ? ' class="on"' : ''}>
    <canvas data-icon="${id}"></canvas><span>${WEAPONS[id].name}${id === 'buster' ? '' : `<meter max="${ENERGY_MAX}" value="${world.energy[id]}"></meter>`}</span></button>`).join('')}</div><p class="tip">${WEAPONS[world.weapon].text}</p>` : '';
  show('pause', `<h2>一時停止</h2>${list}<div class="menu">
    ${button('resume', '続ける', true)}${button('retry', 'チェックポイントから')}${has('intro') ? button('select', 'ステージ選択へ') : ''}${button('title', 'タイトルへ')}</div>`, `dim${list ? ' full' : ''}`);
  for (const c of screen.querySelectorAll('canvas')) icon(c, c.dataset.icon);
}

function gameOver() {
  audio.play(null);
  show('gameover', `<h2>ゲームオーバー</h2><p>最後のチェックポイントから、何度でもやり直せます。</p><div class="menu">
    ${button('continue', 'やり直す', true)}${has('intro') ? button('select', 'ステージ選択へ') : ''}${button('title', 'タイトルへ')}</div>`);
}

function cleared() {
  const r = world.result();
  const { id } = world.stage;
  const first = !has(id);
  const best = save.best[id];
  const isBest = !best || r.seconds < best.seconds;
  if (isBest) save.best[id] = { seconds: r.seconds, rank: r.rank };
  if (first) save.done.push(id);
  if (r.core && !save.cores.includes(id)) save.cores.push(id);
  save.total += r.seconds;
  keep();
  audio.play('clear');
  audio.sound('stamp');
  const s = world.stage;
  const score = `<div class="result"><div class="rank" aria-label="ランク ${r.rank}">${r.rank}</div>
    <dl><dt>タイム</dt><dd${isBest ? ' class="new"' : ''}>${time(r.seconds)}</dd><dt>やられた回数</dt><dd>${r.deaths}</dd><dt>コア</dt><dd>${r.core ? 'あり' : 'なし'}</dd></dl></div>`;
  const gift = WEAPONS[id]
    ? `<div class="gift"><canvas data-icon="${id}"></canvas><p>${first ? '特殊武器を手に入れた' : '特殊武器'}<b>${WEAPONS[id].name}</b><small>${WEAPONS[id].text}</small></p></div>`
    : id === 'intro' ? '<div class="gift"><p>8 つの荷物を預かった<b>好きな順に届けよう</b><small>倒したボスは、お礼に特殊武器をくれる</small></p></div>'
      : `<div class="gift"><p>遊んだ時間の合計<b>${time(save.total)}</b><small>遊んでくれて、ありがとう</small></p></div>`;
  const last = id !== 'final' && SELECT.every(has) && first;
  show('clear', `<h2>${s.final ? '全配達完了!' : 'お届け完了!'}</h2>
    ${s.final ? '<canvas class="party" data-scene="party"></canvas>' : ''}
    <div class="slip"><canvas data-face="${id}" data-calm="1"></canvas><p>お届け先 <b>${s.boss}</b><br>品名 <b>${s.parcel}</b></p><i class="stamp">受領</i></div>
    <div class="row">${score}${gift}</div>
    ${last ? '<p class="new">荷物がもう 1 つ。宛先は、嵐の塔のノクス。</p>' : ''}
    <div class="menu">${s.final ? button('title', 'タイトルへ', true) : button('select', '次の配達へ', true)}${button('again', 'もう一度')}</div>`, 'dim full');
  for (const c of screen.querySelectorAll('canvas[data-icon]')) icon(c, c.dataset.icon);
  for (const c of screen.querySelectorAll('canvas[data-face]')) portrait(c, c.dataset.face, true);
  for (const c of screen.querySelectorAll('canvas[data-scene]')) scene(c);
  if (WEAPONS[id] && first) setTimeout(() => audio.sound('get'), 350);
}

const ACTS = {
  easy: () => begin('easy'),
  normal: () => begin('normal'),
  new: newScreen,
  select: selectScreen,
  go: () => start(picked),
  again: () => start(world.stage.id),
  level() {
    save.difficulty = save.difficulty === 'easy' ? 'normal' : 'easy';
    keep();
    const at = picked;
    selectScreen();
    pick(at);
    screen.querySelector('[data-act=level]').focus({ preventScroll: true });
  },
  resume,
  retry() { world.respawn(); renderer.snap = true; resume(); },
  title() { audio.suspend(false); titleScreen(); },
  continue() { world.continueGame(); renderer.snap = true; show('play'); setMusic(); },
};

screen.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  audio.unlock();
  audio.sound('select');
  if (b.dataset.pick) {
    // 1 回目で選び、もう一度押すと出発。キーボードは矢印で選び終えているので、すぐ出発
    const id = b.dataset.pick;
    if (id === (e.detail === 0 ? picked : tapped)) start(id);
    else { tapped = id; pick(id); }
  } else if (b.dataset.weapon) {
    world.selectWeapon(b.dataset.weapon);
    resume();
  } else ACTS[b.dataset.act]();
});

/** 矢印の向きにある、いちばん近いボタン */
function neighbor(list, from, [dx, dy]) {
  if (!list.includes(from)) return null;
  const mid = (el) => { const q = el.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; };
  const [x, y] = mid(from);
  let best = null;
  for (const el of list) {
    const [a, b] = mid(el);
    const along = (a - x) * dx + (b - y) * dy;
    const off = Math.abs((a - x) * dy) + Math.abs((b - y) * dx);
    if (along < 6) continue;
    const d = along + off * 2.2;
    if (!best || d < best.d) best = { d, el };
  }
  return best?.el ?? null;
}

// ── 音 ──
function setMusic() {
  if (world.state === 'ending' || world.state === 'dying') return audio.play(null);
  if (world.boss) return audio.play('boss');
  return audio.play(world.zoneAt(world.player.cx).song ?? world.stage.song);
}

function setMuted(m) {
  audio.setMuted(m);
  store.set('muted', m);
  $('mute').innerHTML = m ? ICON.off : ICON.on;
  $('mute').setAttribute('aria-label', m ? '音を出す' : '音を消す');
}
$('mute').addEventListener('click', (e) => {
  audio.unlock();
  setMuted(!audio.muted);
  e.currentTarget.blur();
});
$('pause').innerHTML = ICON.pause;
$('pause').addEventListener('click', () => { audio.sound('pause'); pause(); });

// ── 入力 ──
const controls = new Controls(input, pad, {
  active: () => mode === 'play',
  onKey(e) {
    audio.unlock();
    if (e.repeat) return;
    if (e.code === 'KeyM') return setMuted(!audio.muted);
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (mode === 'play') { audio.sound('pause'); pause(); } else if (mode === 'pause') resume();
      return;
    }
    if (touch && mode === 'play' && e.code.startsWith('Arrow')) { touch = false; pad.hidden = true; }
    if (mode === 'play') return;
    const list = [...screen.querySelectorAll('button:not(:disabled)')];
    const i = list.indexOf(document.activeElement);
    const arrow = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.code];
    if (arrow) {
      e.preventDefault();
      const to = neighbor(list, document.activeElement, arrow) ?? (i < 0 ? list[0] : null);
      to?.focus();
      if (to?.dataset.pick) pick(to.dataset.pick);
    }
    else if (e.code === 'KeyZ' || e.code === 'KeyX') (list[i] ?? list[0])?.click();
    else if (e.code === 'Enter' && i < 0) list[0]?.click();
  },
  onTouch() {
    audio.unlock();
    if (!touch) { touch = true; pad.hidden = mode !== 'play'; }
  },
});
for (const t of ['pointerup', 'touchend', 'click']) addEventListener(t, () => audio.unlock(), true);

// ── 進行 ──
function step() {
  if (mode === 'play') {
    if (hitstop > 0) { hitstop--; return; }
    world.update(input.frame());
    renderer.tick();
    for (const e of world.events) {
      audio.sound(e.type, e);
      if (!debug) {
        if (e.type === 'bossDown') hitstop = 14;
        else if (e.type === 'weak') hitstop = 7;
        else if (e.type === 'hit' && e.level === 2) hitstop = 3;
      }
    }
    setMusic();
    if (world.state === 'gameover') gameOver();
    else if (world.state === 'clear') cleared();
  } else if (mode === 'title') {
    // タイトルの背景: 港をゆっくり流す
    world.time++;
    demo++;
    renderer.tick();
    renderer.cam.x = 300 + (1 - Math.cos(demo * 0.0012)) * 600;
    renderer.banner = 0;
  }
}

/** タッチの武器ボタンに、いまの武器を出す */
let shown = '';
function armory() {
  const b = $('swap');
  b.hidden = world.weapons.length < 2;
  const key = world.weapon;
  if (b.hidden || shown === key) return;
  shown = key;
  icon(b.querySelector('canvas'), key);
}

function notes() {
  if (mode !== 'play') return;
  const id = world.hint;
  const key = id === 'charge' && world.diff.autoCharge ? 'chargeAuto' : id;
  // 特殊武器を初めて持って出たときは、切り替え方を案内する
  const teach = !key && !world.boss && world.weapons.length > 1 && world.time < 480 && !store.get('swapped', false);
  if (world.events.some((e) => e.type === 'switch')) store.set('swapped', true);
  armory();
  const html = key ? HINTS[key][touch ? 1 : 0] : teach ? HINTS.swap[touch ? 1 : 0] : '';
  const h = $('hint');
  if (h.dataset.html !== html) { h.dataset.html = html; h.innerHTML = html; }
  h.hidden = !html;
  const d = $('dialog');
  d.hidden = !world.dialog;
  if (world.dialog && d.dataset.text !== world.dialog.text) {
    d.dataset.text = world.dialog.text;
    d.querySelector('b').textContent = world.dialog.who;
    d.querySelector('p').textContent = world.dialog.text;
  }
}

let last = 0;
let acc = 0;
let manual = false;
function frame(now) {
  requestAnimationFrame(frame);
  if (manual) return;
  acc = Math.min(acc + (now - last) / 1000, 0.1);
  last = now;
  // 60Hz の画面では毎回ちょうど 1 歩進むよう、わずかなずれを許す
  while (acc >= 1 / 60 - 0.002) {
    step();
    acc = Math.max(0, acc - 1 / 60);
  }
  notes();
  renderer.draw(mode);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); audio.suspend(true); } else audio.suspend(false);
});
addEventListener('blur', () => { if (!debug) pause(); });
addEventListener('resize', layout);
addEventListener('orientationchange', () => setTimeout(layout, 200));

setMuted(audio.muted);
layout();
titleScreen();
requestAnimationFrame((t) => { last = t; frame(t); });

// 自動テスト用。?debug を付けたときだけ使える
if (debug) {
  window.__game = {
    get world() { return world; },
    get mode() { return mode; },
    get save() { return save; },
    set save(v) { save = v; },
    audio, renderer, start, selectScreen,
    /** 実時間を止め、指定したフレーム数だけ進める */
    step(n = 1) {
      manual = true;
      for (let i = 0; i < n; i++) step();
      notes();
    },
    draw() { renderer.draw(mode); },
  };
}
