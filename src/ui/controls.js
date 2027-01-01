// キーボードとタッチの入力を InputState に流す
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'jump', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
  KeyX: 'shot', KeyJ: 'shot', KeyC: 'dash', KeyK: 'dash',
  KeyE: 'next', KeyV: 'next', KeyL: 'next', KeyQ: 'prev',
};

export class Controls {
  constructor(input, pad, { onKey, onTouch, active }) {
    this.input = input;
    this.pad = pad;
    this.active = active;
    this.keys = new Map(); // 押しているキー → 操作
    this.fingers = new Map(); // 触れている指 → { move, on: 押している操作 }
    this.out = {};

    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      onKey(e);
      const a = KEYS[e.code];
      if (!a || !active()) return;
      e.preventDefault();
      if (!e.repeat) { this.keys.set(e.code, a); this.sync(); }
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); this.sync(); });
    addEventListener('blur', () => this.release());

    addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') onTouch(); }, true);
    const touch = (e) => {
      e.preventDefault();
      if (e.type === 'pointerdown' && e.target.setPointerCapture) {
        try { pad.setPointerCapture(e.pointerId); } catch { /* 合成イベントでは捕捉できない */ }
      } else if (!this.fingers.has(e.pointerId)) return;
      const f = this.fingers.get(e.pointerId) ?? { move: this.isMoveSide(e.clientX), on: [] };
      f.on = f.move ? this.direction(e.clientX) : this.buttons(e.clientX, e.clientY, f.on);
      this.fingers.set(e.pointerId, f);
      this.sync();
    };
    const up = (e) => { this.fingers.delete(e.pointerId); this.sync(); };
    pad.addEventListener('pointerdown', touch);
    pad.addEventListener('pointermove', touch);
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
    for (const t of ['touchstart', 'touchmove', 'contextmenu', 'dblclick']) pad.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  }

  isMoveSide(x) {
    const r = this.pad.getBoundingClientRect();
    return x < r.left + r.width * 0.46;
  }

  direction(x) {
    const d = this.pad.querySelector('#dpad').getBoundingClientRect();
    return [x < d.left + d.width / 2 ? 'left' : 'right'];
  }

  /**
   * 指の位置と、その指がいま押しているボタンから、押すボタンを決める。
   * ショットは指を離すまで押したまま(溜めながら親指を滑らせて跳べる)。
   * ジャンプとダッシュは、隣のボタンに深く入るか遠く離れるまで押したまま(少しずれても途切れない)。
   */
  buttons(x, y, held) {
    // 武器の切り替えは、そこから触れ始めたときだけ。指を滑らせて通っても切り替わらない
    const list = [...this.pad.querySelectorAll('[data-btn]:not([hidden])')].filter((b) => b.dataset.btn !== 'next' || !held.length || held[0] === 'next');
    if (held[0] === 'next') return held;
    const near = list.map((b) => {
      const q = b.getBoundingClientRect();
      return { id: b.dataset.btn, d: Math.hypot(x - q.left - q.width / 2, y - q.top - q.height / 2) - q.width / 2 };
    }).sort((a, b) => a.d - b.d);
    const [first] = near;
    const on = new Set(held.filter((id) => {
      if (id === 'shot' || id === first.id) return true;
      return first.d > -12 && near.find((n) => n.id === id).d < 60;
    }));
    // 境目に触れたら両方を押したことにする
    for (const n of near) if (n === first ? n.d < 34 : n.d < 8 && first.d < 8) on.add(n.id);
    return [...on];
  }

  sync() {
    const on = new Set([...this.keys.values(), ...[...this.fingers.values()].flatMap((f) => f.on)]);
    if (on.has('left') && on.has('right')) {
      const last = [...this.keys.values()].filter((v) => v === 'left' || v === 'right').at(-1);
      on.delete(last === 'left' ? 'right' : 'left');
    }
    for (const k of ['left', 'right', 'jump', 'shot', 'dash', 'next', 'prev']) this.input.set(k, on.has(k));
    for (const el of this.pad.querySelectorAll('i')) el.classList.toggle('on', on.has(el.dataset.dir ?? el.dataset.btn));
  }

  release() {
    this.keys.clear();
    this.fingers.clear();
    this.sync();
    this.input.clear();
  }
}
