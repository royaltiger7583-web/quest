/* 무대: 배경을 밀고, 주인공과 몬스터를 움직이고, 숫자를 띄운다 */
(function (root) {
'use strict';
const { Hero, Beasts, Items, Lands, Pixel } = root, { TW, TH, GY } = Lands, F = 12; // F: 길 안쪽으로 들어가 서는 깊이
const FLY = new Set(['bee', 'bat', 'owl', 'wisp', 'medusa', 'tome', 'watcher']);
const calm = root.matchMedia?.('(prefers-reduced-motion: reduce)');
const still = () => !!calm?.matches;

let cvs, g, fx, VW = 320, VH = 120, S = 2, gy = 90, L = null, landId = '', now = 0, last = 0, cam = 0, shift = 0, shake = 0, mode = 'home', seen = true;
let hero = { x: 100, pose: '', walk: 0, flash: 0, y: 0, lie: 0, cfg: {}, key: '', mount: null, pet: null }, mons = [], bits = [], wx = [], tw = [], flagX = 0, spot = { hero: 0.42, boss: 0.74 }, light = null, flying = [], lead = 0.3, far = false, path = 30; // far: 토벌 보스를 멀리서 넓게 보는 구도, path: 길이 시작되는 줄부터 화면 아래까지

/* ---------- 그림 준비: 무거운 그림은 한 번에 하나씩 미리 그려 둔다 ---------- */
const cache = new Map(), todo = []; let soon = '', quiet = 0, want = '', tell = null; // want: 맨 처음 화면에 필요한 곳
const bake = art => { // 밤이나 화산처럼 빛깔이 다른 곳에서는 그림에도 그 빛을 입힌다
  const c = art.canvas(); if (L?.tint) { const q = c.getContext('2d'); q.globalCompositeOperation = 'source-atop'; q.fillStyle = L.tint[0]; q.globalAlpha = L.tint[1]; q.fillRect(0, 0, c.width, c.height); }
  c.ax = art.ax ?? Hero.CX; c.ay = art.ay ?? Hero.FEET; c.tip = art.tip; c.seat = art.seat; return c;
};
const get = (k, fn, must) => { const q = cache.get(k); if (q) return q; if (must) { if (cache.size > 120) cache.clear(); const c = bake(fn()); cache.set(k, c); return c; } if (!todo.some(t => t[0] === k)) todo.push([k, fn]); return null; };
const heroFn = pose => { const cfg = hero.cfg; return [hero.key + pose, () => Hero.hero(cfg, pose)]; };
const heroArt = (pose, must) => get(...heroFn(pose), must) || get(...heroFn(pose.startsWith('ride') ? 'ride_idle0' : 'idle0'), true);
const monArt = m => get((m.boss ? 'B' : 'M') + m.id + (m.tint || 0), () => (m.boss ? Beasts.boss(m.id, m.tint) : Beasts.monster(m.id, m.tint)), true);
const petArt = (id, s, f, sad) => get('P' + id + s + f + (sad ? 's' : ''), () => Beasts.pet(id, s, f, sad), f === 0) || get('P' + id + s + 0 + (sad ? 's' : ''), () => Beasts.pet(id, s, 0, sad), true);
function warm() { // 곧 쓸 몸짓을 미리 부탁해 둔다
  const p = hero.mount ? 'ride_' : ''; for (const k of [...(mode === 'adv' && !p ? ['walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5'] : []), 'idle1', 'idle2', 'idle3', 'idle0!blink', 'wind', 'hit', 'hurt', 'cast', 'joy']) heroArt(p + k);
  if (mode === 'adv') { if (hero.mount) for (const f of [1, 2, 3, 4]) petArt(hero.mount.id, 2, f, true); else if (hero.pet) for (const f of [1, 2, 3, 4]) petArt(hero.pet.id, hero.pet.s, f); }
}

/* ---------- 시간 ---------- */
const run = (ms, fn = () => {}) => new Promise(res => { if (still()) { fn(1); return res(); } tw.push({ t: now, ms, fn, res }); });
const wait = ms => run(ms);
const ease = t => 1 - (1 - t) ** 2;

/* ---------- 날씨와 빛 ---------- */
function weather() {
  const r = Math.random, n = { mote: 16, petal: 26, rain: 70, snow: 46, ember: 28, spore: 22, fireflies: 30, dust: 14, twinkle: 14, meteor: 2, glint: 18 }[L.parts] || 0;
  wx = Array.from({ length: Math.round((n * VW) / 300) || (n ? 1 : 0) }, () => ({ x: r() * VW, y: r() * gy, p: r() * 6.28, s: 0.6 + r() * 0.8, d: r() }));
}
function drawWeather(dt) {
  const T = now / 1000, k = L.parts, mv = still() ? 0 : dt / 1000;
  for (const w of wx) {
    if (k === 'petal') { w.x -= mv * 16 * w.s; w.y += mv * 13 * w.s; const X = w.x + Math.sin(T * 1.6 + w.p) * 6; g.fillStyle = w.d < 0.4 ? '#fde0c4' : w.d < 0.75 ? '#ecb4a8' : '#d08c90'; const f = Math.sin(T * 3 + w.p) > 0; g.fillRect(X, w.y, f ? 3 : 2, f ? 2 : 3); if (w.y > VH - 8) { w.y = -4; w.x = Math.random() * VW * 1.2; } }
    else if (k === 'rain') { w.y += mv * 330 * (0.8 + w.s * 0.3); w.x -= mv * 60; g.globalAlpha = 0.6; g.fillStyle = w.d < 0.5 ? '#c4d8d4' : '#8fa8a6'; g.fillRect(w.x, w.y, 1, 7); g.fillRect(w.x - 1, w.y + 5, 1, 4); const fy = gy + 4 + w.d * 18; if (w.y > fy) { g.fillStyle = '#d8ece4'; g.fillRect(w.x - 3, fy, 2, 1); g.fillRect(w.x + 2, fy, 2, 1); g.fillRect(w.x, fy - 1, 1, 1); w.y = -10 - Math.random() * 40; w.x = Math.random() * VW * 1.2; } g.globalAlpha = 1; }
    else if (k === 'snow') { w.y += mv * 16 * w.s; w.x -= mv * 6 * w.s; g.fillStyle = '#fbf8ec'; const q = w.s > 1 ? 2 : 1; g.fillRect(w.x + Math.sin(T + w.p) * 5, w.y, q, q); if (w.y > VH - 6) { w.y = -3; w.x = Math.random() * VW * 1.1; } }
    else if (k === 'ember') { w.y -= mv * 20 * w.s; w.x += mv * 7; g.fillStyle = w.d < 0.5 ? '#ffb84a' : '#ff7e2a'; g.globalAlpha = 0.5 + 0.5 * Math.sin(T * 5 + w.p); const q = w.s > 1 ? 2 : 1; g.fillRect(w.x + Math.sin(T * 2 + w.p) * 4, w.y, q, q); g.globalAlpha = 1; if (w.y < -3) { w.y = gy + 10; w.x = Math.random() * VW; } }
    else if (k === 'mote' || k === 'spore' || k === 'fireflies') { const a = 0.5 + 0.5 * Math.sin(T * 1.3 * w.s + w.p), X = w.x + Math.sin(T * 0.45 + w.p) * 14, Y = gy * 0.25 + w.y * 0.78 + Math.cos(T * 0.6 + w.p) * 7, c = k === 'spore' ? '#a8ffdc' : k === 'mote' ? '#ffe9a8' : '#e8ff9a'; g.fillStyle = c; if (k !== 'mote') { g.globalAlpha = a * 0.16; g.fillRect(X - 3, Y - 2, 7, 5); g.fillRect(X - 2, Y - 3, 5, 7); } g.globalAlpha = a * 0.34; g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); g.globalAlpha = k === 'mote' ? a * 0.85 : a; g.fillRect(X, Y, 1, 1); g.globalAlpha = 1; }
    else if (k === 'dust') { w.x -= mv * 50 * w.s; g.globalAlpha = 0.3; g.fillStyle = '#fbe2a6'; g.fillRect(w.x, gy * 0.45 + w.y * 0.7, 10 * w.s, 1); g.globalAlpha = 1; if (w.x < -14) w.x = VW + 10; }
    else if (k === 'twinkle') { const a = Math.sin(T * 2 * w.s + w.p); if (a > 0) { g.globalAlpha = a; g.fillStyle = '#e8ecff'; const Y = w.y * 0.7; g.fillRect(w.x, Y - 2, 1, 5); g.fillRect(w.x - 2, Y, 5, 1); g.globalAlpha = 1; } }
    else if (k === 'meteor') { const q = ((T * 0.22 * w.s + w.d * 3) % 1) * 3; if (q < 1) { const X = VW * (0.95 - w.d * 0.5) - q * 170, Y = 14 + w.p * 3 + q * 58; for (let i = 0; i < 24; i++) { g.globalAlpha = (1 - i / 24) * (1 - q * 0.6); g.fillStyle = i < 4 ? '#ffffff' : '#a9c4ff'; g.fillRect(X + i * 1.8, Y - i * 0.62, 2, i < 4 ? 2 : 1); } g.globalAlpha = 1; } }
    else if (k === 'glint') { const a = Math.sin(T * 2.2 * w.s + w.p); if (a > 0.2) { const y = gy - 30 + w.d * 20; g.globalAlpha = a; g.fillStyle = '#ffe9b8'; g.fillRect(w.x + Math.sin(T + w.p) * 3, y, 4, 1); g.globalAlpha = 1; } }
  }
}
function aurora() {
  const T = still() ? 0 : now / 1000; g.globalCompositeOperation = 'screen';
  for (const [c1, b, a, h, sp] of [['#5cf0a8', 0.24, 10, 46, 0.35], ['#4fc0e8', 0.4, 8, 32, -0.28], ['#a07ae8', 0.14, 9, 28, 0.22]]) for (let x = 0; x < VW; x += 2) { const y = gy * b + Math.sin(x * 0.018 + T * sp * 2) * a + Math.sin(x * 0.041 - T * sp) * a * 0.5, k = 0.5 + 0.5 * Math.sin(x * 0.04 + T * sp * 3); g.fillStyle = c1; for (let i = 0; i < 6; i++) { g.globalAlpha = (0.06 + 0.26 * k) * (1 - i / 6); g.fillRect(x, Math.round(y + (i * h) / 6 - h * 0.3), 2, Math.ceil(h / 6)); } }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
const halos = new Map();
const halo = c => { if (!halos.has(c)) { const v = document.createElement('canvas'), R = 38; v.width = v.height = R * 2; const q = v.getContext('2d'); q.fillStyle = c; for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) { const d = Math.hypot(x - R + 0.5, y - R + 0.5) / R; if (d >= 1) continue; const a = Math.floor(((1 - d) ** 2.2) * 14 + Pixel.BAYER[((y & 3) << 2) + (x & 3)] * 0.9) / 14; if (a <= 0) continue; q.globalAlpha = Math.min(1, a * 0.78); q.fillRect(x, y, 1, 1); } halos.set(c, v); } return halos.get(c); };
const shine = (x, y, c, k = 1) => { const h = halo(c); g.globalCompositeOperation = 'screen'; g.globalAlpha = k * (still() ? 0.9 : 0.84 + 0.16 * Math.sin(now / 310)); g.drawImage(h, Math.round(x) - 38, Math.round(y) - 38); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };

/* ---------- 그리기 ---------- */
const tmp = document.createElement('canvas'), tg = tmp.getContext('2d', { willReadFrequently: true });
function sprite(c, x, y, o = {}) {
  const w = c.width, h = c.height;
  if (o.flash) { tmp.width = w; tmp.height = h; tg.drawImage(c, 0, 0); tg.globalCompositeOperation = 'source-atop'; tg.fillStyle = o.flash; tg.globalAlpha = o.fa ?? 0.85; tg.fillRect(0, 0, w, h); tg.globalAlpha = 1; tg.globalCompositeOperation = 'source-over'; c = tmp; }
  g.globalAlpha = o.a ?? 1; g.drawImage(c, Math.round(x), Math.round(y), w, h); g.globalAlpha = 1;
}
const shadow = (x, w, a = 0.42) => { g.globalAlpha = a; g.fillStyle = '#12100e'; const X = Math.round(x), Y = gy + F; for (const [k, y] of [[0.62, -4], [0.86, -3], [1, -2], [1, -1], [1, 0], [0.9, 1], [0.66, 2]]) g.fillRect(X - Math.round((w * k) / 2), Y + y, Math.round(w * k), 1); g.globalAlpha = 1; };
function drawHero() {
  const T = now, X = hero.x - cam, mv = hero.walk, pet = hero.pet, mt = hero.mount, fr = Math.floor(T / 70) % 6, qf = 1 + (Math.floor(T / 85) % 4), id = still() ? 0 : Math.floor(T / 300) % 4;
  if (pet && !(mt && mt.id === pet.id)) { const c = petArt(pet.id, pet.s, mv ? qf : 0), hop = !mv && !still() && Math.floor(T / 900) % 5 === 0 ? -Math.abs(Math.sin(T / 140)) * 4 : 0, px = X - behind(pet, mt), fl = pet.id === 'whale' ? -6 + Math.sin(T / 500) * 3 : 0; shadow(px, pet.s === 2 ? 58 : pet.s ? 32 : 22, 0.34); sprite(c, px - c.ax, gy + F - c.ay + hop + fl); }
  const eye = !still() && !hero.pose && !mv && T % 3600 < 130;
  if (hero.lie) { const c = heroArt('hurt', true); g.save(); g.translate(Math.round(X), gy + F); g.rotate((-Math.PI / 2) * hero.lie); g.globalAlpha = 1 - hero.lie * 0.25; g.drawImage(c, -c.ax, -c.ay); g.restore(); g.globalAlpha = 1; return; }
  const o = hero.flash > now ? { flash: '#ff4a3a', fa: 0.55 } : {}, pose = hero.pose || (mv ? 'walk' + fr : eye ? 'idle0!blink' : 'idle' + id); let c, x, y;
  if (mt) {
    const m = petArt(mt.id, 2, mv ? qf : 0, true), fl = mt.id === 'whale' ? -8 + Math.round(Math.sin(T / 420) * 3) : 0, bob = (mv && qf % 2 ? -1 : 0) + fl, x0 = X - m.ax, y0 = gy + F - m.ay + bob + hero.y; c = heroArt('ride_' + (hero.pose || (eye ? 'idle0!blink' : 'idle' + id))); x = x0 + m.seat[0] - 51; y = y0 + m.seat[1] - 84;
    shadow(X, 78); if (c.tip) shine(x + c.tip[0], y + c.tip[1], c.tip[2]); sprite(m, x0, y0, o); sprite(c, x, y, o);
  } else { c = heroArt(pose); x = X - c.ax; y = gy + F - c.ay + hero.y; shadow(X, 42); if (c.tip) shine(x + c.tip[0], y + c.tip[1], c.tip[2]); sprite(c, x, y, o); }
  if (c.tip) shine(x + c.tip[0], y + c.tip[1], c.tip[2], 0.3);
}
function drawMon(m) {
  if (m.a <= 0) return;
  const X = m.x + (m.dx || 0) - cam; if (X < -80 || X > VW + 80) return;
  const c = monArt(m), fly = FLY.has(m.id) ? -9 : 0, b = still() ? 0 : Math.sin(now / 330 + m.ph), hop = m.id === 'jelly' || m.id === 'kingjelly', h = c.height, sq = hop ? Math.round(b * (m.boss ? 2 : 1.4)) : 0, y = gy + F - c.ay + (fly ? fly + Math.round(b * 3) : 0) + (m.dy || 0);
  if (m.a === 1) shadow(X, m.boss ? 96 : 46, fly ? 0.28 : 0.42);
  const o = { a: m.a }; if (m.flash > now) o.flash = '#fff6e0'; else if (m.ice > now) { o.flash = '#8fe0ff'; o.fa = 0.5; }
  if (o.flash) sprite(c, X - c.ax, y, o); else { g.globalAlpha = m.a; g.drawImage(c, Math.round(X - c.ax), Math.round(y) - sq, c.width, h + sq); g.globalAlpha = 1; if (m.a === 1) for (const [u, v, col, k] of Beasts.glow[m.id] || []) shine(X + u - (m.boss ? 64 : 36), y + c.ay + v - (m.boss ? 106 : 60) - sq, col, k * (still() ? 1 : 0.78 + 0.22 * Math.sin(now / 420 + u + m.ph))); }
}
const flags = new Map(); // 스테이지 끝의 깃발
const flagArt = f => { if (!flags.has(f)) { const a = new Pixel.Art(50, 84, 6, 0), P = i => Math.sin(i * 0.55 - (f / 6) * 6.283) * Math.min(3, i * 0.3); a.limb([[2, 82], [2, 3]], [4.6, 3.6], '#6e4730', { tex: 'bark' }); a.ell(2, 3, 3, 3, '#c99840'); for (let i = 0; i < 36; i++) { const y = 8 + P(i / 2.2), h = 24 - (i > 27 ? Math.abs(i - 27 - 4.5 + 4.5) * 0.4 : 0) - (i > 27 ? 0 : 0), cut = i > 26 ? (i - 26) * 1.1 : 0; for (let j = 0; j < h; j++) { if (cut && Math.abs(j - h / 2) < cut) continue; const l = Math.cos(i * 0.28 - (f / 6) * 6.283) + (j < 2 ? 0.6 : 0) - (j > h - 4 ? 0.7 : 0); a.px(5 + i, y + j, l > 0.7 ? '#d8674a' : l > -0.2 ? '#a83a2c' : l > -0.8 ? '#7f2a24' : '#561c1c'); } } a.poly([[16, 14 + P(6)], [21, 20 + P(7)], [16, 26 + P(6)], [11, 20 + P(5)]], '#d8a642', { r: 3 }); for (const [x, w, h] of [[-1, 9, 6], [6, 8, 5], [2, 7, 8]]) a.ell(x, 81 - h * 0.3, w * 0.62, h * 0.62, '#77706a', { tex: 'stone' }); flags.set(f, a.outline().canvas()); } return flags.get(f); };
function draw(dt) {
  if (!L) return;
  const sx = shake > now ? Math.round((Math.random() - 0.5) * 5) : 0, dy = gy - GY, sway = still() ? 0 : Math.round(Math.sin(now / 1500) * 1.2);
  g.setTransform(1, 0, 0, 1, sx, 0); g.imageSmoothingEnabled = false;
  const tile = (c, off, y = dy) => { let o = -(((Math.round(off) % TW) + TW) % TW) - TW * (sx > 0 ? 1 : 0); for (; o < VW + 4; o += TW) if (o > -TW - 4) g.drawImage(c, o, y); };
  if (dy > 0) { g.fillStyle = L.sky0; g.fillRect(-4, 0, VW + 8, dy + 1); }
  tile(L.sky, 60 + shift); if (L.aurora) aurora();
  for (const [k, c] of L.layers) tile(c, cam * k + shift);
  if (L.smoke) { const T = still() ? 0.3 : now / 4600, sx0 = L.smoke[0] - shift; for (let i = 0; i < 7; i++) { const q = (T + i / 7) % 1, r = 1.5 + q * 4.5, X = Math.round(sx0 + q * 11 + Math.sin(q * 7 + i) * 2.4), Y = Math.round(L.smoke[1] + dy - q * 34); g.globalAlpha = 0.5 * (1 - q) * Math.min(1, q * 8); g.fillStyle = '#e8ece0'; for (let v = -Math.floor(r); v <= r; v++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - v * v))); g.fillRect(X - w, Y + v, w * 2 + 1, 1); } } g.globalAlpha = 1; } // 굴뚝 연기
  if (L.ground) tile(L.ground, cam + shift); if (L.top) tile(L.top, cam * 0.85 + shift + sway, VH < 130 ? -8 : 0); // 머리 위 잎은 얼굴을 가리지 않게 주인공 뒤에 둔다
  if (mode === 'adv') { const X = flagX - cam; if (X < VW + 50) { shadow(X + 2, 24); sprite(flagArt(still() ? 0 : Math.floor(now / 120) % 6), X - 6, gy + F - 82); } }
  if (light) { const q = light.p, X = light.x - cam; g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.7 * (1 - q); g.fillStyle = light.c; const w = light.w * (0.5 + q * 0.7); g.fillRect(X - w / 2, 0, w, gy + F); g.globalAlpha = 0.8 * (1 - q); g.fillStyle = '#ffffff'; g.fillRect(X - w / 5, 0, w / 2.5, gy + F); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  mons.forEach(drawMon); drawHero();
  bits = bits.filter(b => { b.l -= dt; if (b.l <= 0) return false; b.vy += (b.g ?? 150) * (dt / 1000); b.x += b.vx * (dt / 1000); b.y += b.vy * (dt / 1000); g.globalAlpha = Math.min(1, b.l / 200); g.fillStyle = b.c; g.fillRect(Math.round(b.x - cam), Math.round(b.y), b.s, b.s); return true; }); g.globalAlpha = 1;
  for (const f of flying) sprite(f.c, f.x - cam - f.c.width / 2, f.y - f.c.height / 2, { a: f.a });
  if (L.beams) { g.globalCompositeOperation = 'screen'; g.globalAlpha = still() ? 0.9 : 0.8 + 0.2 * Math.sin(now / 2300); for (let x = -90 - (((Math.round(cam * 0.5)) % 300) + 300) % 300; x < VW; x += 300) g.drawImage(L.beams, x, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  drawWeather(dt); if (L.front) tile(L.front, cam * 1.25 + shift - sway, VH - TH);
}
function tick(ts) {
  root.requestAnimationFrame(tick);
  if (ts - last < 28) return;
  const dt = Math.min(60, ts - last); last = ts; now += dt;
  const live = tw; tw = [];
  for (const t of live) { const p = Math.min(1, (now - t.t) / t.ms); t.fn(p); if (p < 1) tw.push(t); else t.res(); }
  if (!seen || document.hidden) return; if (want) { if (!Lands.step(want)) { const id = want; want = ''; setLand(id); place(); tell?.(); } return; } draw(dt); // 첫 그림은 한 겹씩 그려 화면이 멈추지 않게 한다
  if (todo.length) { const [k, fn] = todo.shift(); if (!cache.has(k)) get(k, fn, true); } else if (soon && !tw.length && now > quiet) { if (!Lands.step(soon)) soon = ''; } // 한가할 때 다음에 갈 곳을 한 겹씩 그려 둔다
}

/* ---------- 효과 ---------- */
const spark = (x, y, n, cs, v = 60, o = {}) => { if (still()) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (0.35 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - (o.up ?? 20), l: 320 + Math.random() * 380, c: cs[(Math.random() * cs.length) | 0], s: Math.random() < 0.4 ? 2 : 1, g: o.g }); } };
let lane = 0;
const headY = () => (hero.mount ? 112 : 78); // 머리 위 높이
const tall = m => (m.boss ? 104 : 58) + (FLY.has(m.id) ? 8 : 0);
function pop(text, cls = '', x = hero.x, y = headY(), icon) {
  if (!fx) return; const d = document.createElement('div'); d.className = 'pop ' + cls; if (icon) { const i = document.createElement('img'); i.src = Items.url(icon); i.alt = ''; d.append(i); } d.append(String(text));
  const px = Math.max(40, Math.min(VW * S - 40, (x - cam) * S)); d.style.left = px + 'px'; d.style.top = Math.max(34, (gy - y) * S - (lane++ % 3) * 6) + 'px'; fx.append(d); setTimeout(() => d.remove(), 1300);
}
let bub;
function say(text, ms = 3600) { if (!fx) return; bub?.remove(); if (!text) return; bub = document.createElement('div'); bub.className = 'say'; bub.textContent = text; const b = bub; fx.append(b); const x = (hero.x - cam + (hero.mount ? 34 : 30)) * S; if (far && mons[0]) b.style.maxWidth = Math.max(112, Math.min(260, (mons[0].x - 62) * S - x)) + 'px'; /* 보스 얼굴을 가리지 않게 */ b.style.left = Math.max(8, Math.min(VW * S - b.offsetWidth - 8, x)) + 'px'; b.style.top = Math.max(50 + b.offsetHeight / 2, (gy - headY() + 26) * S) + 'px'; setTimeout(() => b.remove(), ms); }
const glow = (x, c, w = 48) => { light = { x, c, w, p: 0 }; return run(420, p => { light = p < 1 ? { x, c, w, p } : null; }); };
async function loot(icons, x, y = 44) { // 전리품이 튀어 오른다
  if (still()) return; await Promise.all(icons.map((id, i) => { const f = { c: Items.item(id), x, y: gy - y, a: 1 }; flying.push(f); const tx = x + (i - (icons.length - 1) / 2) * 26; return run(700 + i * 60, p => { f.x = x + (tx - x) * ease(p); f.y = gy - y - Math.sin(Math.min(1, p * 1.2) * Math.PI) * 34; f.a = p > 0.85 ? (1 - p) / 0.15 : 1; }).then(() => { flying = flying.filter(z => z !== f); }); }));
}
const HITC = { fire: ['#ff8a2b', '#ffd95a', '#ff5a3a'], ice: ['#c4f0ff', '#8fe0f5', '#ffffff'], light: ['#fff6c0', '#ffd95a', '#ffffff'], dark: ['#6f64a8', '#a898f5', '#433a63'], red: ['#ff6a5c', '#ffd257', '#ffffff'], steel: ['#ffffff', '#ffe9a8', '#c6d2e0'] };
function impact(m, o) {
  m.flash = now + 130; if (o.crit || o.big) shake = now + 220; const top = m.boss ? 76 : tall(m);
  spark(m.x, gy - top * 0.45, o.crit ? 26 : 14, HITC[o.tone || 'steel'], o.crit ? 130 : 90);
  if (o.miss) pop('빗나감', 'miss', m.x, top); else if (o.dmg != null) pop(o.dmg, o.crit ? 'crit' : 'dmg', m.x, top);
  if (!o.miss) run(160, p => { m.dx = Math.sin(p * Math.PI) * (m.boss ? 4 : 9); });
}
async function strike(i, o = {}) { // 무기로 때린다
  const m = mons[i]; if (!m) return; const x0 = hero.x, to = m.x - (m.boss ? 80 : 54) - (hero.mount ? 14 : 0), near = Math.max(x0, to);
  const run0 = near - x0 > 70; if (run0) { hero.walk = 1; await run((near - x0) * 2.2, p => { hero.x = x0 + (near - x0) * p; }); hero.walk = 0; } // 멀리 있으면 달려가서 때린다
  hero.pose = 'wind'; await run(130); if (!run0) await run(90, p => { hero.x = x0 + (near - x0) * p; }); hero.pose = 'hit'; o.on?.();
  for (let k = 0; k < (o.hits || 1); k++) { if (k) { hero.pose = 'wind'; await wait(70); hero.pose = 'hit'; } impact(m, { ...o, dmg: Array.isArray(o.dmg) ? o.dmg[k] : o.dmg, crit: Array.isArray(o.crit) ? o.crit[k] : o.crit }); await wait(k + 1 < (o.hits || 1) ? 110 : 190); }
  hero.pose = ''; await run(run0 ? 420 : 130, p => { hero.x = near + (x0 - near) * ease(p); if (run0) hero.y = -Math.sin(p * Math.PI) * 16; }); hero.y = 0;
}
async function cast(i, o = {}) { // 마법
  const m = mons[i]; hero.pose = 'cast'; spark(hero.x + 20, gy - 56, 18, HITC[o.tone || 'light'], 56, { g: -40 }); await wait(260);
  if (m && o.shape === 'ball') { const x0 = hero.x + 22, y = gy - 36; await run(230, p => { const x = x0 + (m.x - 16 - x0) * p; for (let k = 0; k < 3; k++) bits.push({ x: x + Math.random() * 9 - 4, y: y + Math.random() * 9 - 4, vx: -40, vy: 0, l: 180, c: HITC[o.tone][k], s: k + 2, g: 0 }); }); }
  if (m && o.shape === 'pillar') await Promise.race([glow(m.x, HITC[o.tone][1], m.boss ? 88 : 54), wait(120)]);
  if (m && o.shape === 'ice') { m.ice = now + 99999; }
  if (m) impact(m, o); await wait(240); hero.pose = '';
}
async function self(o = {}) { hero.pose = o.pose || 'cast'; glow(hero.x, HITC[o.tone || 'light'][1], 46); spark(hero.x, gy - 20, 28, o.colors || HITC[o.tone || 'light'], 64, { g: -70, up: 40 }); if (o.text) pop(o.text, o.cls || 'heal', hero.x, headY(), o.icon); await wait(520); hero.pose = ''; }
async function bite(i, o = {}) { // 몬스터의 차례
  const m = mons[i]; if (!m) return; const reach = Math.min(m.x - hero.x - 40, 30);
  await run(150, p => { m.dx = 7 * p; }); await run(110, p => { m.dx = 7 - (7 + reach) * p; m.dy = -Math.sin(p * Math.PI) * 7; });
  if (o.miss) { pop('피했다', 'miss'); } else { hero.pose = 'hurt'; hero.flash = now + 160; if (o.big) shake = now + 220; spark(hero.x, gy - 30, 12, ['#d8503c', '#ffe4c8'], 84); pop(o.dmg, 'ouch'); }
  await wait(170); await run(160, p => { m.dx = -reach * (1 - p); }); m.dx = 0; m.dy = 0; hero.pose = '';
}
async function die(i) { const m = mons[i]; if (!m) return; const y = gy - (m.boss ? 48 : 26); spark(m.x, y, m.boss ? 80 : 34, ['#fff6e0', '#a8c8a0', '#ffe9a8'], m.boss ? 160 : 110, { g: -10 }); await run(300, p => { m.a = 1 - p; m.dy = -p * 6; }); m.a = 0; }
async function walk(to, onStep) { const x0 = hero.x, d = to - x0; if (d <= 0) return; hero.walk = 1; await run((d / (hero.mount ? 135 : 112)) * 1000, p => { hero.x = x0 + d * p; follow(); onStep?.(p); }); hero.walk = 0; }
const follow = () => { cam = mode === 'adv' ? hero.x - Math.max(VW * lead, room()) : 0; };
async function fall() { hero.pose = 'hurt'; hero.flash = now + 300; shake = now + 300; await run(500, p => { hero.lie = ease(p); }); await wait(700); }
const rise = () => { hero.lie = 0; hero.pose = ''; };
const joy = async () => { hero.pose = 'joy'; await run(420, p => { hero.y = -Math.abs(Math.sin(p * Math.PI * 2)) * 9; }); hero.y = 0; hero.pose = ''; };

/* ---------- 무대 꾸미기 ---------- */
function size(w, h, s, k = 0.3, long = false, low = long) { S = s; lead = k; far = long; path = low ? TH - GY : 30; // k: 모험에서 주인공이 서는 자리(화면 너비에 대한 비율)
  VW = Math.ceil(w / s); VH = Math.ceil(h / s); if (cvs.width !== VW || cvs.height !== VH) { cvs.width = VW; cvs.height = VH; if (L) weather(); } gy = VH - path; place(); }
const behind = (p, m) => (m ? 84 : p.s === 2 ? 74 : p.s ? 48 : 42), reach = new Map(); // behind: 주인공과 펫 사이의 거리
const left = (id, s) => { const k = id + s; if (!reach.has(k)) { const a = Beasts.pet(id, s), c = a.p; let x = a.ax; for (let i = 0; i < c.length; i++) if (c[i] && i % a.w < x) x = i % a.w; reach.set(k, a.ax - x); } return reach.get(k); }; // 그림의 가운데에서 왼쪽 끝까지
const room = ({ pet: p, mount: m } = hero) => 5 + Math.max(24, m ? left(m.id, 2) : 0, p && !(m && m.id === p.id) ? behind(p, m) + left(p.id, p.s) : 0); // 뒤따르는 펫까지 화면에 들어오는 자리
const span = (boss, ride) => (boss ? 98 + 64 : 74 + 42) + (ride ? 20 : 0); // 주인공에서 몬스터의 오른쪽 끝까지
function place() { if (mode === 'home') { hero.x = Math.round(VW * spot.hero); hero.x = Math.max(hero.x, room()); mons.forEach(m => { m.x = Math.round(VW * spot.boss); }); shift = far && L?.mid ? L.mid - Math.round((hero.x + VW * spot.boss) / 2) : L?.cx ? L.cx - hero.x : L?.bx ? L.bx - Math.round(VW * spot.boss) : 0; } else shift = 0; follow(); }
function setLand(id) { if (id === landId && L) return; if (!L && !Lands.has(id)) { want = id; return; } want = ''; const t = L?.tint; landId = id; L = Lands.land(id); if (String(t) !== String(L.tint)) { cache.clear(); todo.length = 0; } weather(); }
function setHero(h) { const key = JSON.stringify(h.cfg), m = hero.mount?.id; if (key !== hero.key) { for (const k of cache.keys()) if (k.startsWith('{')) cache.delete(k); todo.length = 0; hero.key = key; hero.cfg = h.cfg; } hero.pet = h.pet || null; hero.mount = h.mount || null; if (key !== hero.warm || m !== hero.mount?.id) { hero.warm = key; warm(); } }
const mon = m => ({ a: 1, ph: Math.random() * 6, flash: 0, ice: 0, dx: 0, dy: 0, ...m });
function home(o) { const was = mode; mode = 'home'; spot = o.spot || spot; setLand(o.land); setHero(o.hero); if (was !== 'home') hero.walk = 0; const b = o.boss; if (!b) mons = []; else if (!mons[0] || mons[0].id !== b.id || !mons[0].home) { mons = [mon({ ...b, boss: true, home: true })]; bub?.remove(); } else if (mons[0].a <= 0) mons[0].a = 1; place(); draw(0); }
const GAP = 210, FIRST = 250, START = 60, standAt = m => m.x - (m.boss ? 98 : 74) - (hero.mount ? 20 : 0);
function adventure(o) { mode = 'adv'; hero.lie = 0; hero.pose = ''; setLand(o.land); setHero(o.hero); warm(); mons = o.mons.map((m, i) => mon({ ...m, x: FIRST + i * GAP + (m.boss ? 24 : 0), a: i < o.idx ? 0 : 1 })); flagX = FIRST + mons.length * GAP - 40; hero.x = o.idx > 0 ? standAt(mons[Math.min(o.idx, mons.length - 1)]) : START; if (o.ready && o.idx === 0) hero.x = standAt(mons[0]); place(); draw(0); }
function mount(canvas, over, ready) { tell = ready; cvs = canvas; g = cvs.getContext('2d'); fx = over; if (root.IntersectionObserver) new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe(cvs); /* 화면 밖이면 그리지 않는다 */ root.requestAnimationFrame(tick); }
root.Scene = { mount, size, room, span, home, adventure, later: (id, ms = 1200) => { if (!Lands.has(id)) { soon = id; quiet = now + ms; } }, strike, cast, self, bite, die, walk, fall, rise, joy, loot, pop, say, glow, setHero, wait,
  thaw: i => { if (mons[i]) mons[i].ice = 0; }, toMon: (i, f) => walk(standAt(mons[i]), f), toFlag: f => walk(flagX - 16, f), pos: () => (hero.x - START) / (flagX - 16 - START), monX: i => mons[i]?.x, heroX: () => hero.x, headY, frac: i => (FIRST + i * GAP - START) / (FIRST + 3 * GAP - 56 - START),
  at: i => mons[i] && { small: mons[i].boss ? S < 1.75 : VH * S < 240, x: Math.min(VW * S - 84, (mons[i].x - cam) * S), y: mons[i].boss ? VH * S - (S < 1.75 ? 2 : 5) : Math.max(VH * S < 240 ? 108 : 0, (gy - tall(mons[i])) * S) }, ground: () => gy * S, get mode() { return mode; }, get deep() { return L?.deep; }, spark: (x, y, n, c) => spark(x, gy - y, n, c),
  hurt: d => { hero.flash = now + 200; hero.pose = 'hurt'; pop(d, 'ouch'); shake = now + 160; run(320).then(() => { if (hero.pose === 'hurt') hero.pose = ''; }); } };
})(window);
