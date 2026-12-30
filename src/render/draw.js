// 図形を描く小さな道具
export const TAU = Math.PI * 2;
export const INK = '#141627';

export function limb(c, pts, w, color, ink = INK) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.strokeStyle = ink;
  c.lineWidth = w + 1.8;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}

export function poly(c, pts, fill, ink = INK, lw = 0.9) {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (ink) {
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.stroke();
  }
}

export function disc(c, x, y, r, fill, ink = INK, lw = 0.9) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = fill;
  c.fill();
  if (ink) {
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.stroke();
  }
}

export function box(c, x, y, w, h, r, fill, ink = INK, lw = 0.9) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (ink) {
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.stroke();
  }
}

/** 2 本の骨の関節位置。bend は曲がる向き */
export function joint(x0, y0, x1, y1, a, b, bend) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const d = Math.min(a + b - 0.01, Math.max(0.01, Math.hypot(dx, dy)));
  const k = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - k * k)) * bend;
  const ux = dx / d;
  const uy = dy / d;
  return [x0 + ux * k - uy * h, y0 + uy * k + ux * h];
}

const glowCache = new Map();
/** 光のにじみ。色ごとに 1 度だけ作って使い回す */
export function glow(c, x, y, r, color, alpha = 1) {
  let s = glowCache.get(color);
  if (!s) {
    s = document.createElement('canvas');
    s.width = 64;
    s.height = 64;
    const g = s.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, `${color}88`);
    grad.addColorStop(1, `${color}00`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    glowCache.set(color, s);
  }
  const op = c.globalCompositeOperation;
  const ga = c.globalAlpha;
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = ga * alpha;
  c.drawImage(s, x - r, y - r, r * 2, r * 2);
  c.globalCompositeOperation = op;
  c.globalAlpha = ga;
}

export const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
