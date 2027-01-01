const ACTIONS = ['jump', 'shot', 'dash', 'next', 'prev'];

/** 押されている状態から「今押した」を求め、1 フレーム分の入力にする */
export class InputState {
  constructor() {
    this.held = { left: false, right: false };
    this.tapped = {};
    for (const k of ACTIONS) this.held[k] = this.tapped[k] = false;
    this.prev = { ...this.held };
  }

  set(name, down) {
    if (down && !this.held[name] && name in this.tapped) this.tapped[name] = true;
    this.held[name] = down;
  }

  clear() {
    for (const k of Object.keys(this.held)) this.held[k] = false;
    for (const k of ACTIONS) this.tapped[k] = false;
  }

  /** 1 フレーム分を取り出す。フレームの間に押して離した短い入力も拾う */
  frame() {
    const h = this.held;
    const out = { left: h.left, right: h.right, pressed: {} };
    for (const k of ACTIONS) {
      out[k] = h[k] || this.tapped[k];
      out.pressed[k] = this.tapped[k] || (h[k] && !this.prev[k]);
      this.tapped[k] = false;
    }
    this.prev = { ...h };
    return out;
  }
}
