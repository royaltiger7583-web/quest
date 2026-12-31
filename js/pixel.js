/* 도트 그림 도구. 도형을 부풀린 덩어리로 보고, 오른쪽 위에서 드는 햇빛으로 다섯 단계 명암을 넣는다.
   그늘은 차가운 먹색, 빛은 따뜻한 황토색으로 기운다. */
(function (root) {
'use strict';
const INK = '#0d1114';
const full = c => (c && c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c);
const memo = new Map();
const int = c => { if (typeof c === 'number') return c; let v = memo.get(c); if (v === undefined) { v = parseInt(full(c).slice(1, 7), 16) | 0x1000000; memo.set(c, v); } return v; }; // 0 은 빈칸
const hex = v => '#' + (v & 0xffffff).toString(16).padStart(6, '0');
const mixI = (a, b, t) => { const f = s => { const x = (a >> s) & 255, y = (b >> s) & 255; return Math.round(x + (y - x) * t) << s; }; return f(16) | f(8) | f(0) | 0x1000000; };
const mix = (a, b, t) => hex(mixI(int(a), int(b), t));
const dk = (c, t = 0.4) => mix(c, '#0c1216', t);
const lt = (c, t = 0.35) => mix(c, '#f2cf86', t);
// 다섯 단계: 0 가장 어두움 ... 4 가장 밝음
const ramps = new Map();
function ramp(c) {
  if (Array.isArray(c)) { if (c.length === 5) return typeof c[0] === 'number' ? c : c.map(int); const [d, m, l] = c.map(int); return [mixI(d, int('#0c1216'), 0.45), d, m, mixI(m, l, 0.55), l]; }
  if (!c) return [0, 0, 0, 0, 0];
  c = int(c); if (!ramps.has(c)) { const m = c; ramps.set(c, [mixI(m, int('#0b1115'), 0.72), mixI(m, int('#0d1518'), 0.42), m, mixI(m, int('#e3b065'), 0.28), mixI(m, int('#f8dc98'), 0.52)]); }
  return ramps.get(c);
}
// 채도와 밝기를 낮춰 숲의 색으로
const gmemo = new Map();
const grade = c => { if (Array.isArray(c)) return c.map(grade); if (!c) return c; const v = int(c); if (gmemo.has(v)) return gmemo.get(v); let r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255; const l = r * 0.3 + g * 0.59 + b * 0.11, k = 0.3; r = (r + (l - r) * k) * 0.88; g = (g + (l - g) * k) * 0.86; b = (b + (l - b) * k) * 0.8; const o = (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b) | 0x1000000; gmemo.set(v, o); return o; };
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);
const LX = 0.5, LY = -0.62, LZ = 0.6; // 빛의 방향
// 부드러운 얼룩: 격자 값을 매끄럽게 잇는다
const blur = (x, y, sx, sy, s) => { const gx = x / sx, gy = y / sy, i = Math.floor(gx), j = Math.floor(gy), u = gx - i, v = gy - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v); return (hash(i, j, s) * (1 - U) + hash(i + 1, j, s) * U) * (1 - V) + (hash(i, j + 1, s) * (1 - U) + hash(i + 1, j + 1, s) * U) * V; };
// 결: 도형 겉면의 질감. 점을 흩뿌리지 않고 덩어리로 나눈다
const TEX = {
  none: () => 0, skin: () => 0, fur: (x, y) => (blur(x + y * 0.5, y, 4.2, 3, 3) - 0.5) * 0.5, bark: (x, y) => (hash(x >> 1, Math.floor(y / 11 + hash(x >> 1, 1, 5) * 7), 5) - 0.5) * 0.5,
  stone: (x, y) => (blur(x, y, 5, 3.6, 7) - 0.5) * 0.5, cloth: (x, y) => (blur(x, y, 3, 13, 8) - 0.5) * 0.2, leaf: (x, y) => (blur(x, y, 3.4, 2.6, 9) - 0.5) * 1.05, hair: (x, y) => (hash((x + (y >> 2)) >> 1, y >> 4, 12) - 0.5) * 0.34, scale: (x, y) => ((x + ((y >> 1) & 1) * 2) % 4 === 0 || y % 2 === 0 ? -0.1 : 0.12),
};

class Art {
  // k: 옛 그림을 k 배로 키워 그린다. ox, oy: 원점
  constructor(w, h, ox = 0, oy = 0, k = 1) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.k = k; this.p = new Int32Array(w * h); this.tex = 'none'; this.edge = true; }
  _i(x, y) { x += this.ox; y += this.oy; return x >= 0 && y >= 0 && x < this.w && y < this.h ? y * this.w + x : -1; }
  px(x, y, c) { const i = this._i(Math.floor(x), Math.floor(y)); if (i >= 0) this.p[i] = c ? int(c) : 0; return this; }           // 화소 하나 (배율 없음)
  at(x, y) { const i = this._i(Math.floor(x), Math.floor(y)); return i < 0 ? 0 : this.p[i]; }
  set(x, y, c) { const k = this.k; if (k === 1) return this.px(x, y, c); const x0 = Math.round(x * k), y0 = Math.round(y * k), x1 = Math.max(x0 + 1, Math.round((x + 1) * k)), y1 = Math.max(y0 + 1, Math.round((y + 1) * k)); for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.px(i, j, c); return this; }
  get(x, y) { return this.at(Math.round(x * this.k), Math.round(y * this.k)); }
  dots(list, c) { for (const [x, y] of list) this.set(x, y, c); return this; }
  // 마스크(상자 안의 0/1)를 명암을 넣어 칠한다
  paint(M, x0, y0, bw, bh, c, o = {}) {
    const r = ramp(this.gr ? this.gr(c) : c), W = bw + 2, H = bh + 2, D = new Float32Array(W * H), R = Math.max(1.2, o.r ?? 6 * this.k), tex = TEX[o.tex || this.tex] || TEX.none, lift = o.lift || 0, fall = o.fall ?? 0.22, bump = o.bump ?? 1, S2 = 1.41;
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (M[y * bw + x]) D[(y + 1) * W + x + 1] = 99;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (D[i]) D[i] = Math.min(D[i], D[i - 1] + 1, D[i - W] + 1, D[i - W - 1] + S2, D[i - W + 1] + S2); }
    for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; if (D[i]) D[i] = Math.min(D[i], D[i + 1] + 1, D[i + W] + 1, D[i + W + 1] + S2, D[i + W - 1] + S2); }
    const Z = new Float32Array(W * H); for (let i = 0; i < Z.length; i++) if (D[i]) { const t = Math.min(1, D[i] / R); Z[i] = R * Math.sqrt(1 - (1 - t) * (1 - t)) * bump; }
    if (this.edge && o.edge !== false) { const e = o.ec ? int(o.ec) : r[0]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!D[y * W + x] && ((x && D[y * W + x - 1]) || (x < W - 1 && D[y * W + x + 1]) || (y && D[(y - 1) * W + x]) || (y < H - 1 && D[(y + 1) * W + x]))) { const i = this._i(x0 + x - 1, y0 + y - 1); if (i >= 0 && this.p[i]) this.p[i] = e; } }
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      if (!M[y * bw + x]) continue; const i = (y + 1) * W + x + 1, gx = (Z[i + 1] - Z[i - 1]) / 2, gy = (Z[i + W] - Z[i - W]) / 2, n = 1 / Math.sqrt(gx * gx + gy * gy + 1), X = x0 + x, Y = y0 + y;
      let I = (-gx * LX - gy * LY + LZ) * n + lift - ((y / bh) - 0.45) * fall + tex(X, Y); if (o.flat) I = 0.6 + tex(X, Y);
      const q = this._i(X, Y); if (q >= 0) this.p[q] = r[I < 0.14 ? 0 : I < 0.44 ? 1 : I < 0.75 ? 2 : I < 0.93 ? 3 : 4];
    }
    return this;
  }
  _mask(x0, y0, x1, y1, test, c, o) { x0 = Math.floor(x0); y0 = Math.floor(y0); const bw = Math.ceil(x1) - x0 + 1, bh = Math.ceil(y1) - y0 + 1; if (bw <= 0 || bh <= 0 || bw > 900) return this; const M = new Uint8Array(bw * bh); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (test(x0 + x + 0.5, y0 + y + 0.5, x0 + x, y0 + y)) M[y * bw + x] = 1; return this.paint(M, x0, y0, bw, bh, c, o); }
  ell(cx, cy, rx, ry, c, o) { const k = this.k; cx *= k; cy *= k; rx *= k; ry *= k; if (typeof o === 'function') { const f = o; o = { only: (x, y) => f(x / k, y / k) }; } const only = o?.only; return this._mask(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!only || only(x, y)), c, { r: Math.max(rx, ry), ...o }); }
  poly(pts, c, o) {
    if (o === false) o = { flat: true }; const k = this.k, P = k === 1 ? pts : pts.map(([x, y]) => [x * k, y * k]); let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (const [x, y] of P) { a = Math.min(a, x); b = Math.min(b, y); d = Math.max(d, x); e = Math.max(e, y); }
    return this._mask(a, b, d, e, (px, py) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) q = !q; } return q; }, c, o);
  }
  // 여러 점을 지나는 부드러운 외곽선
  blob(pts, c, o) { const out = [], n = pts.length; for (let i = 0; i < n; i++) { const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]; for (let s = 0; s < 6; s++) { const t = s / 6, f = j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t); out.push([f(0), f(1)]); } } return this.poly(out, c, o); }
  box(x, y, w, h, c, o) { if (!c) { const k = this.k; for (let j = Math.round(y * k); j < Math.round((y + h) * k); j++) for (let i = Math.round(x * k); i < Math.round((x + w) * k); i++) this.px(i, j, 0); return this; } const k = this.k, X = Math.round(x * k), Y = Math.round(y * k), X1 = Math.max(X + 1, Math.round((x + w) * k)), Y1 = Math.max(Y + 1, Math.round((y + h) * k)); if (o === false) { const v = int(Array.isArray(c) ? c[1] : c); for (let j = Y; j < Y1; j++) for (let i = X; i < X1; i++) this.px(i, j, v); return this; } return this._mask(X, Y, X1 - 1, Y1 - 1, () => true, c, { r: 2.2 * k, ...o }); }
  rbox(x, y, w, h, c, o) { const k = this.k, X = Math.round(x * k), Y = Math.round(y * k), X1 = Math.round((x + w) * k) - 1, Y1 = Math.round((y + h) * k) - 1, q = k > 1.2 ? 2 : 1; return this._mask(X, Y, X1, Y1, (a, b, i, j) => Math.min(i - X, X1 - i) + Math.min(j - Y, Y1 - j) >= q, c, { r: 3 * k, ...o }); }
  line(x0, y0, x1, y1, c, w = 1) { const k = this.k; if (k !== 1) { x0 = (x0 + 0.5) * k - 0.5; y0 = (y0 + 0.5) * k - 0.5; x1 = (x1 + 0.5) * k - 0.5; y1 = (y1 + 0.5) * k - 0.5; w = Math.max(1, Math.round(w * k * 0.8)); } const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), v = c ? int(Array.isArray(c) ? c[1] : c) : 0; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) this.px(Math.round(x) + a - ((w - 1) >> 1), Math.round(y) + b - ((w - 1) >> 1), v); } return this; }
  static bez(pts, n = 40) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n; let p = pts; while (p.length > 1) p = p.slice(1).map((q, j) => [p[j][0] + (q[0] - p[j][0]) * t, p[j][1] + (q[1] - p[j][1]) * t]); out.push(p[0]); } return out; }
  curve(pts, c, w0 = 2, w1 = w0, o = {}) { const k = this.k, S = Art.bez(pts.map(([x, y]) => [x * k, y * k])), n = S.length - 1, W = S.map((_, i) => Math.max(0.62, ((w0 + ((w1 - w0) * i) / n) * k) / 2)); let a = 1e9, b = 1e9, d = -1e9, e = -1e9; S.forEach(([x, y], i) => { a = Math.min(a, x - W[i]); b = Math.min(b, y - W[i]); d = Math.max(d, x + W[i]); e = Math.max(e, y + W[i]); }); return this._mask(a, b, d, e, (x, y) => S.some(([u, v], i) => (x - u) ** 2 + (y - v) ** 2 <= W[i] ** 2), c, { r: (Math.max(w0, w1) * k) / 2 + 0.6, ...o }); }
  // 관절로 이어진 팔다리: 두께가 다른 마디
  limb(pts, ws, c, o = {}) { const seg = []; for (let i = 0; i < pts.length - 1; i++) for (let s = 0, n = Math.max(6, Math.ceil(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) / 1.4)); s <= n; s++) { const t = s / n; seg.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, (ws[i] + (ws[i + 1] - ws[i]) * t) / 2]); } let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (const [x, y, w] of seg) { a = Math.min(a, x - w); b = Math.min(b, y - w); d = Math.max(d, x + w); e = Math.max(e, y + w); } return this._mask(a, b, d, e, (x, y) => seg.some(([u, v, w]) => (x - u) ** 2 + (y - v) ** 2 <= w * w), c, { r: Math.max(...ws) / 2 + 0.8, ...o }); }
  // 접힌 주름이나 머릿결: 끝이 가는 선
  stroke(pts, c, w = 1, only) { let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const n = Math.max(8, Math.ceil(len * 1.5)), S = Art.bez(pts, n), v = int(c); S.forEach(([x, y], i) => { const t = i / n, q = w <= 1 ? 1 : Math.max(1, Math.round(w * (1 - t * 0.7))); for (let a = 0; a < q; a++) { const X = Math.floor(x) + a, Y = Math.floor(y); if (!only || this.at(X, Y)) this.px(X, Y, v); } }); return this; }
  fill(test, c, o) { const k = this.k; return this._mask(-this.ox, -this.oy, this.w - 1 - this.ox, this.h - 1 - this.oy, (a, b, i, j) => test(i / k, j / k), c, o === false ? { flat: true } : o); }
  map(x, y, rows, pal) { rows.forEach((s, j) => [...s].forEach((ch, i) => { if (ch !== '.' && ch !== ' ' && pal[ch]) this.set(x + i, y + j, pal[ch]); })); return this; }
  stamp(x, y, rows, pal) { rows.forEach((s, j) => [...s].forEach((ch, i) => { if (ch !== '.' && ch !== ' ' && pal[ch]) this.px(x + i, y + j, pal[ch]); })); return this; } // 배율 없이
  blit(a, dx = 0, dy = 0) { for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const c = a.p[y * a.w + x]; if (c) this.px(x + dx, y + dy, c); } return this; }
  flip() { const a = new Art(this.w, this.h, this.ox, this.oy, this.k); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) a.p[y * this.w + x] = this.p[y * this.w + this.w - 1 - x]; return a; }
  outline(c = INK) { const v = int(c), P = this.p, W = this.w, H = this.h, add = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!P[i] && ((x && P[i - 1]) || (x < W - 1 && P[i + 1]) || (y && P[i - W]) || (y < H - 1 && P[i + W]))) add.push(i); } for (const i of add) P[i] = v; return this; }
  recolor(fn) { for (let i = 0; i < this.p.length; i++) if (this.p[i]) this.p[i] = int(fn(this.p[i])); return this; }
  crop() { const W = this.w; let a = W, b = this.h, c = -1, d = -1; for (let i = 0; i < this.p.length; i++) if (this.p[i]) { const x = i % W, y = (i / W) | 0; if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } if (c < 0) return this; const o = new Art(c - a + 1, d - b + 1); for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) o.p[(y - b) * o.w + x - a] = this.p[y * W + x]; return o; }
  fit(w, h, bottom = true) { const o = new Art(w, h); return o.blit(this, Math.floor((w - this.w) / 2), bottom ? h - this.h : Math.floor((h - this.h) / 2)); }
  canvas(z = 1) { const cv = document.createElement('canvas'); cv.width = this.w * z; cv.height = this.h * z; const g = cv.getContext('2d'), im = g.createImageData(cv.width, cv.height), q = new Uint32Array(im.data.buffer); for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const v = this.p[((y / z) | 0) * this.w + ((x / z) | 0)]; if (v) q[y * cv.width + x] = 0xff000000 | ((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255); } g.putImageData(im, 0, 0); return cv; }
}
root.Pixel = { Art, INK, grade, mix, dk, lt, ramp, int, hex, mixI, hash, blur, BAYER, TEX, R: ramp };
})(typeof window !== 'undefined' ? window : globalThis);
