import { World } from './core/world.js';
import { InputState } from './core/input.js';
import { Renderer } from './render/renderer.js';
import { GameAudio } from './audio/audio.js';
import { Controls } from './ui/controls.js';
import { HINTS, ICON, time } from './ui/text.js';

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

let mode = 'title'; // title / play / pause / gameover / clear
let world = new World({ difficulty: 'easy' });
let touch = matchMedia('(pointer: coarse)').matches;
let hitstop = 0;
let demo = 0;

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
  if (html) screen.querySelector('button')?.focus({ preventScroll: true });
  else document.activeElement?.blur();
}

const button = (act, label, main) => `<button type="button" data-act="${act}"${main ? ' class="main"' : ''}>${label}</button>`;

function titleScreen() {
  world = new World({ difficulty: 'easy' });
  renderer.setWorld(world);
  demo = 0;
  audio.play('title');
  const best = store.get('best', null);
  const keys = touch
    ? '<span>画面のボタンで操作します。横向きにすると大きく遊べます</span>'
    : '<span><kbd>←</kbd><kbd>→</kbd>移動</span><span><kbd>Z</kbd>ジャンプ</span><span><kbd>X</kbd>ショット</span><span><kbd>C</kbd>ダッシュ</span><span><kbd>Esc</kbd>一時停止</span><span><kbd>M</kbd>消音</span>';
  show('title', `
    <div><h1>ライカ<br>ブレイク</h1>
    <p class="lead">嵐を呼ぶ塔を、駆け登って止めろ。${best ? `<br><span class="new">ベスト ${time(best.seconds)} ランク ${best.rank}</span>` : ''}</p></div>
    <div class="menu">
      ${button('easy', 'はじめて<small>やられにくい。溜め撃ちは自動</small>', true)}
      ${button('normal', 'いつもの<small>手ごたえのある難しさ</small>')}
    </div>
    <p class="keys">${keys}</p>`, 'title');
}

function start(difficulty) {
  world = new World({ difficulty, seed: debug ? 7 : (Math.random() * 1e9) | 0 });
  renderer.setWorld(world);
  show('play');
  setMusic();
}

function resume() {
  audio.suspend(false);
  show('play');
}

function pause() {
  if (mode !== 'play') return;
  show('pause', `<h2>一時停止</h2><div class="menu">
    ${button('resume', '続ける', true)}${button('retry', 'チェックポイントから')}${button('title', 'タイトルへ')}</div>`);
}

function gameOver() {
  audio.play(null);
  show('gameover', `<h2>ゲームオーバー</h2><p>最後のチェックポイントから、何度でもやり直せます。</p><div class="menu">
    ${button('continue', 'やり直す', true)}${button('title', 'タイトルへ')}</div>`);
}

function cleared() {
  const r = world.result();
  const best = store.get('best', null);
  const isBest = !best || r.seconds < best.seconds;
  if (isBest) store.set('best', { seconds: r.seconds, rank: r.rank });
  audio.play('clear');
  show('clear', `<h2>クリア!</h2>
    <div class="result"><div class="rank" aria-label="ランク ${r.rank}">${r.rank}</div>
    <dl><dt>タイム</dt><dd${isBest ? ' class="new"' : ''}>${time(r.seconds)}</dd><dt>やられた回数</dt><dd>${r.deaths}</dd><dt>コア</dt><dd>${r.cores} / 3</dd></dl></div>
    <div class="menu">${button('title', 'タイトルへ', true)}${button(world.diff.id, 'もう一度')}</div>`);
}

const ACTS = {
  easy: () => start('easy'),
  normal: () => start('normal'),
  resume,
  retry() { world.respawn(); renderer.snap = true; resume(); },
  title() { audio.suspend(false); titleScreen(); },
  continue() { world.continueGame(); renderer.snap = true; show('play'); setMusic(); },
};

screen.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  audio.unlock();
  audio.sound('select');
  ACTS[b.dataset.act]();
});

// ── 音 ──
function setMusic() {
  if (world.state === 'ending' || world.state === 'dying') return audio.play(null);
  if (world.boss) return audio.play('boss');
  const z = world.zoneAt(world.player.cx).id;
  return audio.play(z === 'shaft' ? 'factory' : z);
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
    const list = [...screen.querySelectorAll('button')];
    const i = list.indexOf(document.activeElement);
    if (e.code === 'ArrowRight' || e.code === 'ArrowDown') list[(i + 1) % list.length]?.focus();
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') list[(i - 1 + list.length) % list.length]?.focus();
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

function notes() {
  if (mode !== 'play') return;
  const id = world.hint;
  const key = id === 'charge' && world.diff.autoCharge ? 'chargeAuto' : id;
  const html = key ? HINTS[key][touch ? 1 : 0] : '';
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
    audio, renderer,
    /** 実時間を止め、指定したフレーム数だけ進める */
    step(n = 1) {
      manual = true;
      for (let i = 0; i < n; i++) step();
      notes();
    },
    draw() { renderer.draw(mode); },
  };
}
