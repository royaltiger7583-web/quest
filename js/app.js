/* 화면: 상태(S)를 그리고, 누른 것을 규칙(Game)에 넘기고, 돌아온 일을 무대(Scene)에서 보여 준다 */
{
const G = Game, D = G.D, $ = s => document.querySelector(s), main = $('#main'), dlg = $('#dlg'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = n => Math.round(n).toLocaleString('ko-KR');
const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const ro = w => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00, k = c >= 0 && c < 11172 ? c % 28 : 0; return w + (k && k !== 8 ? '으로' : '로'); };
const ic = (id, s = 1) => `<img class="px" src="${Items.url(id)}" width="${24 * s}" height="${24 * s}" alt="">`;
/* 큰 그림은 자리만 잡아 두고 조금씩 그려 채운다. s 가 2보다 작으면 세 배로 그려 부드럽게 줄인다 */
const EMPTY = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', made = new Map(), wants = new Map();
const pic = (k, fn, s = 2, cls = '') => { const m = made.get(k); if (!m) wants.set(k, fn); return `<img class="px ${s < 2 ? 'sm' : ''} ${cls}" ${m ? `src="${m.u}" width="${Math.round(m.w * s)}" height="${Math.round(m.h * s)}"` : `data-p="${esc(k)}" data-s="${s}" src="${EMPTY}" width="1" height="1"`} alt="">`; };
const make = (k, fn) => { const a = fn(); if (!a) return false; const cv = a.canvas ? a.canvas() : a, big = document.createElement('canvas'), g = big.getContext('2d'); big.width = cv.width * 3; big.height = cv.height * 3; g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, big.width, big.height); if (made.size > 260) made.clear(); made.set(k, { u: big.toDataURL(), w: cv.width, h: cv.height }); wants.delete(k); return true; };
let filling = 0;
function fill() { // 한 화면에 여러 그림이 있어도 눌림이 끊기지 않게 나눠 그린다
  if (filling) return; const step = () => { const t = performance.now(); filling = 0; for (;;) { const e = document.querySelector('img[data-p]'); if (!e) return; const k = e.dataset.p, fn = wants.get(k); if (!made.has(k) && !fn) { e.removeAttribute('data-p'); continue; } if (!made.has(k) && !make(k, fn)) break; const m = made.get(k); for (const x of document.querySelectorAll('img[data-p]')) if (x.dataset.p === k) { const s = +x.dataset.s; x.src = m.u; x.width = Math.round(m.w * s); x.height = Math.round(m.h * s); x.removeAttribute('data-p'); } if (performance.now() - t > 12) break; } filling = requestAnimationFrame(step); }; filling = requestAnimationFrame(step);
}
new MutationObserver(fill).observe(document.body, { childList: true, subtree: true });
const gl = Items.glyph, short = (s, n = 18) => (s.length > n ? s.slice(0, n) + '…' : s);

let S = null, sure = false, note = '', today = '', busy = false, wide = innerWidth >= 700, SH = 312;
const V = { hp: null, mp: null }; // 전투 장면이 끝날 때까지 화면에 보여 줄 HP와 마나
const U = { tab: 'quest', col: 'main', shop: 'gold', qa: { main: '', sub: '', habit: '', reward: '' }, open: {}, look: null, magic: false, msg: '', pet: null, form: null };

/* ---------- 소리 ---------- */
let ac; const snd = (list, type = 'square', vol = 0.035) => { if (!S?.opts.sound) return; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume()?.catch?.(() => {}); let t = ac.currentTime; for (const [f, d, to] of list) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f || 1, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(f ? vol : 0, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d * 0.82; } } catch { /* 소리를 낼 수 없는 곳 */ } };
const sfx = { stamp: () => snd([[170, 0.09, 60]], 'triangle', 0.16), coin: () => snd([[988, 0.07], [1319, 0.2]]), hit: () => snd([[240, 0.09, 70]], 'sawtooth', 0.05), crit: () => snd([[520, 0.05, 900], [200, 0.14, 50]], 'sawtooth', 0.06), ouch: () => snd([[180, 0.16, 60]], 'square', 0.05), heal: () => snd([[523, 0.09], [659, 0.09], [784, 0.2]], 'triangle', 0.09), level: () => snd([[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.34]], 'square', 0.04), buy: () => snd([[784, 0.06], [1047, 0.14]], 'triangle', 0.09), item: () => snd([[659, 0.07], [880, 0.07], [1175, 0.2]], 'triangle', 0.08), fall: () => snd([[392, 0.16], [330, 0.16], [262, 0.16], [165, 0.5]], 'triangle', 0.1), no: () => snd([[160, 0.12]], 'square', 0.03), tap: () => snd([[660, 0.04]], 'triangle', 0.05), magic: () => snd([[440, 0.3, 1400]], 'triangle', 0.08), bell: () => snd([[1047, 0.16], [784, 0.16], [1047, 0.16], [784, 0.3]], 'triangle', 0.12) };

/* ---------- 상태 바꾸기 ---------- */
const can = () => { if (S && sure) return true; toast(note || '아직 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요'); return false; };
function mutate(fn, o = {}) { const r = fn(S); S.rev++; Store.save(S); if (!o.quiet) render(); else head(); return r; }
const TB = $('#toast'); // 창이 열려 있으면 알림도 창 위로 올린다
function toast(text, act, fn, img) { const box = TB, d = document.createElement('div'), home = dlg.open ? dlg : document.body; if (box.parentNode !== home) home.append(box); if (img) d.insertAdjacentHTML('beforeend', ic(img)); d.append(document.createTextNode(text)); if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { d.remove(); fn(); }; d.append(b); } box.append(d); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => d.remove(), act ? 5000 : 3000); }

/* ---------- 겉모습 ---------- */
const lookOf = (slot, kind, lv) => (slot === 'weapon' ? G.evoOf(kind, lv) : Hero.tierOf(lv)); // 생김새의 단계
const cfgOf = s => { const h = s.hero, g = {}; for (const k in s.wear) { const x = G.gearOf(s, k); if (x && (x.lv > 0 || k === 'weapon')) g[k] = { kind: x.kind, tier: lookOf(k, x.kind, x.lv) }; } return { sex: h.sex, skin: h.skin, hair: h.hair, hc: h.hc, avatar: h.avatar, gear: g }; };
const party = s => { const p = s.pet && s.pets[s.pet], st = p ? G.stageOf(p.g) : 0, ride = p && s.ride && st === 2 && p.saddle; return { cfg: cfgOf(s), pet: p ? { id: s.pet, s: st } : null, mount: ride ? { id: s.pet } : null }; };
const gearPic = (slot, kind, lv, s = 1) => { const t = lookOf(slot, kind, lv); return pic('g:' + slot + kind + t, () => Hero.piece(slot, kind, t), s); };
const petPic = (id, st, s = 2) => pic('p:' + id + st, () => Beasts.pet(id, st).crop(), s);
const monPic = (id, boss, tint = 0, s = 1) => pic('m:' + id + tint, () => (boss ? Beasts.boss(id, tint) : Beasts.monster(id, tint)).crop(), s);
const heroPic = (cfg, s = 2, cls) => pic('h:' + JSON.stringify(cfg), () => Hero.hero(cfg).crop(), s, cls);
const headPic = (cfg, s = 1.5) => pic('hd:' + JSON.stringify(cfg), () => Hero.head(cfg), s);
const landPic = (id, w, h, at, s = 2, cls) => pic(['l', id, w, h, at].join(':'), () => (Lands.step(id) ? null : Lands.thumb(id, w, h, at)), s, cls);

/* ---------- 무대 ---------- */
let landKey = '';
// 휴대폰 화면 높이: 주소창이 접혔다 펴져도 무대가 출렁이지 않게 가장 낮을 때를 기준으로 삼고, 글자판이 올라온 동안에는 바꾸지 않는다
const typingNow = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !/radio|checkbox|file/.test(document.activeElement.type);
let vw = 0, vh = 0; const viewH = () => { const W = innerWidth, H = innerHeight; if (W !== vw) { if (!(typingNow() && vw && Math.abs(W - vw) < 2)) { vw = W; vh = H; } } const kb = typingNow() && H < vh * 0.78; document.body.classList.toggle('kb', kb && W < 700); if (!kb) vh = Math.min(vh, H); return vh; };
// 도트가 또렷한 배율 가운데, 너비는 need 칸, 높이는 low 칸이 들어오는 가장 큰 것
const fitStep = (W, need, px, low) => { const d = Math.max(1, devicePixelRatio || 1); let n = Math.floor(2 * d + 0.01); while (n > d && ((W * d) / n < need || (px * d) / n < low)) n--; return n / d; };
const farStep = W => { const d = Math.max(1, devicePixelRatio || 1), room = W >= 700 ? W / 660 : 1; let n = Math.ceil(d * room - 0.01); if (W < 700) while ((W * d) / (n + 1) >= 340) n++; return n / d; }; // 토벌 보스가 있을 때: 도트가 또렷한 배율 가운데 넓게 보이는 것
function layout() { // 도트 한 칸은 화면 2칸. 아주 넓은 화면과 캐릭터를 만들 때는 3칸. 휴대폰에서는 할 일과 전투 단추가 한눈에 들어오게 무대를 줄인다
  const W = document.documentElement.clientWidth, H = viewH(); wide = W >= 700; const low = wide && H < 520, far = !!S?.raid && U.tab !== 'adv', adv = U.tab === 'adv' && S, r = S?.adv.run, boss = adv && (r?.mons || G.crew(S.adv.stage)).some(m => m.boss), ride = S && party(S).mount, slim = S && !wide && !['quest', 'adv'].includes(U.tab);
  let s, k; // s: 배율, k: 무대의 높이(칸)
  if (!S) { s = 3; k = Math.max(108, Math.min(wide ? 138 : 132, Math.round((H * 0.47) / 3))); }
  else if (low) { const px = Math.max(176, Math.round(H * 0.54)); s = far ? Math.min(farStep(W), fitStep(W, 0, px, 150)) : fitStep(W, 0, px, boss ? 156 : ride ? 146 : 132); k = Math.round(px / s); }
  else if (far) { s = farStep(W); k = Lands.TH; if (!wide) k = Math.max(166, Math.min(k, Math.round((H * 0.36) / s))); }
  else if (wide) { s = W >= 1700 ? 3 : 2; k = adv ? (s === 3 ? 150 : 184) : s === 3 ? 142 : 160; }
  else if (adv) { const px = Math.max(150, Math.min(boss ? 356 : 320, H - 364)); s = fitStep(W, Scene.room(party(S)) + Scene.span(boss, ride), px, boss ? 160 : ride ? 146 : 128); k = Math.min(Lands.TH - 10, Math.round(px / s)); }
  else { const px = Math.max(132, Math.min((ride ? 146 : 132) * 2, H * 0.34)); s = fitStep(W, 0, px, ride ? 144 : 128); k = Math.round(px / s); }
  SH = k * s; $('#stage').classList.toggle('slim', !!slim); $('#stage').classList.toggle('low', low); document.documentElement.style.setProperty('--sh', slim ? '54px' : SH + 'px');
  Scene.size(W, SH, s, !wide ? (boss ? 0.23 : ride ? 0.28 : 0.27) : W < 960 ? 0.5 : W < 1100 ? 0.44 : s === 3 ? 0.42 : 0.36, far, s < 1.75 && k > 150); const cv = $('#cv'); cv.style.width = cv.width * s + 'px'; cv.style.height = cv.height * s + 'px';
}
const spot = () => { const W = document.documentElement.clientWidth; return S?.raid ? (!wide ? { hero: 0.15, boss: 0.8 } : { hero: W < 960 ? 0.44 : 0.36, boss: 0.86 }) : !wide ? { hero: 0.34, boss: 0.78 } : W < 960 ? { hero: 0.6, boss: 0.86 } : { hero: 0.5, boss: 0.8 }; };
function scene() {
  layout();
  if (!S) { if (sure) Scene.home({ land: 'start', hero: { cfg: lookCfg() }, spot: { hero: 0.5, boss: 0.8 } }); else Scene.later(bgHint(), 0); }
  else if (U.tab === 'adv') { const r = S.adv.run, st = r?.stage || S.adv.stage, key = st + ':' + (r ? r.i : 'x'); if (!busy && (landKey !== key || Scene.mode !== 'adv')) { landKey = key; Scene.adventure({ land: G.regionOf(st).id, hero: party(S), mons: r?.mons || G.crew(st), idx: r?.i || 0, ready: !!r }); } else Scene.setHero(party(S)); }
  else { landKey = ''; Scene.later(G.regionOf(S.adv.stage).id); bgHint(S.bg); Scene.home({ land: S.bg, hero: party(S), boss: S.raid ? { id: S.raid.id } : null, spot: spot() }); }
  soil();
}
const soil = () => { const c = Scene.deep; if (c) document.documentElement.style.setProperty('--soil', c); };
const bgHint = v => { try { if (v) localStorage.setItem('quest:bg', v); return localStorage.getItem('quest:bg') || 'start'; } catch { return 'start'; } }; // 지난번에 쓰던 배경: 기록을 읽는 동안 미리 그려 둔다
let hold = false; // 보스를 때리는 장면이 끝날 때까지 보스 이름표를 그대로 둔다
function over() {
  const o = $('#over'); if (!S) { o.innerHTML = ''; return; } if (hold && U.tab !== 'adv') return;
  if (U.tab !== 'adv') {
    const x = spot().boss * 100, r = S.raid;
    if (r) { let e = o.querySelector('.raid.on'); if (!e) { o.innerHTML = `<button class="raid on" data-a="raidInfo"><p><span></span><span></span></p><div class="tr hp"><i></i></div></button>`; e = o.firstChild; } e.style.left = x + '%'; const [a, b] = e.querySelectorAll('p span'); a.textContent = D.raids[r.id].n; b.textContent = num(r.hp); e.querySelector('i').style.width = (r.hp / r.max) * 100 + '%'; }
    else o.innerHTML = `<div class="raid none" style="left:${x}%"><button class="btn s" data-a="raids">${ic('order')}토벌 의뢰</button></div>`;
  } else {
    const r = S.adv.run, st = r?.stage || S.adv.stage, crew = r?.mons || G.crew(st), i = r?.i ?? 0;
    o.innerHTML = `<div class="track"><p class="t">스테이지 ${st}<small>${G.regionOf(st).n}</small></p><div class="ln">${crew.map((m, k) => `<span class="${k < i ? 'ko' : ''}" style="left:${Scene.frac(k) * 100}%">${monPic(m.id, m.boss, m.tint, 0.6)}</span>`).join('')}<span style="left:100%">${ic('flag', 1.5)}</span><span class="meh" style="left:${Math.max(0, Scene.pos()) * 100}%">${headPic(headCfg(S.hero), 1)}</span></div></div><div id="foe"></div>`; foe();
  }
}
function foe(show = !busy) { const e = $('#foe'), r = S?.adv.run; if (!e) return; const m = r?.mons[r.i], p = r && Scene.at(r.i); if (!m || !p || !show) { e.innerHTML = ''; return; } e.innerHTML = `<div class="foe${p.small ? ' s' : ''}" style="left:${p.x}px;top:${p.y}px"><span>${esc(m.n)}</span><div class="tr hp"><i style="width:${(m.hp / m.max) * 100}%"></i></div></div>`; }

/* ---------- 위쪽: 이름, HP, 마나, 경험치, 돈 ---------- */
const barH = (c, icon, label) => `<div class="bar ${c}" role="img" aria-label="${label}">${ic(icon)}<div class="tr"><i></i></div><span></span></div>`;
function head() {
  if (!S) { $('#hud').hidden = true; $('#hud').dataset.k = ''; $('#top').innerHTML = `<h1 class="vh">Quest</h1>`; over(); return; }
  const h = S.hero, t = G.stats(S), key = [h.name, h.lv, h.cls, S.opts.sound].join('|'), hud = $('#hud'), hp = V.hp ?? h.hp, mp = V.mp ?? h.mp, need = D.need(h.lv); hud.hidden = false;
  if (hud.dataset.k !== key) {
    hud.dataset.k = key; hud.className = 'win' + (h.cls ? ' m3' : '');
    hud.innerHTML = `<div class="who"><b>${esc(h.name)}</b><span class="lv">Lv.${h.lv}</span><span class="mut">${h.cls ? D.classes[h.cls].n : '견습'}</span><span class="hudb"></span></div>${barH('hp', 'heart', 'HP')}${h.cls ? barH('mp', 'mana', '마나') : ''}${barH('xp', 'exp', '경험치')}`;
    $('#top').innerHTML = `<h1 class="vh">Quest</h1><span class="chip win">${ic('coin')}<span id="gold"></span></span><span class="chip win">${ic('gem')}<span id="gems"></span></span><button class="chip win" data-a="sound" aria-label="소리 ${S.opts.sound ? '끄기' : '켜기'}">${gl(S.opts.sound ? 'sound' : 'mute')}</button><button class="chip win" data-a="settings" aria-label="설정">${gl('gear')}</button>`;
  }
  const set = (c, v, m) => { const b = hud.querySelector('.bar.' + c); if (!b) return; b.querySelector('i').style.width = Math.max(0, Math.min(100, (v / m) * 100)) + '%'; b.lastChild.textContent = num(v) + '/' + num(m); };
  set('hp', hp, t.maxHp); set('mp', mp, t.maxMp); set('xp', h.exp, need); const purse = n => (!wide && n >= 1e5 ? (Math.floor(n / 1e3) / 10).toLocaleString('ko-KR') + '만' : num(n)); $('#gold').textContent = purse(h.gold); $('#gems').textContent = purse(h.gems);
  const n = G.has(S, 'potion'), e = G.has(S, 'elixir'), b = hud.querySelector('.hudb'), bk = [n, e, h.hp >= t.maxHp].join();
  if (b.dataset.k !== bk) { b.dataset.k = bk; b.innerHTML = n || e ? `${n ? `<button class="btn s" data-a="drink" data-id="potion" ${h.hp >= t.maxHp ? 'disabled' : ''} aria-label="체력 물약 마시기, ${n}개 남음">${ic('potion')}${n}</button>` : ''}${e ? `<button class="btn s" data-a="drink" data-id="elixir" ${h.hp >= t.maxHp ? 'disabled' : ''} aria-label="생명의 영약 마시기, ${e}개 남음">${ic('elixir')}${e}</button>` : ''}` : ''; }
  over();
}

/* ---------- 메뉴 ---------- */
const TABS = [['quest', '퀘스트', 'tquest'], ['adv', '모험', 'tadv'], ['hero', '캐릭터', 'thero'], ['pet', '펫', 'tpet'], ['shop', '상점', 'tshop']];
const dueNow = () => S.quests.filter(q => q.due && q.due <= today).length;
function nav() {
  const n = $('#nav'); if (!S) { n.hidden = true; return; } n.hidden = false; const t = G.stats(S), b = { quest: dueNow(), hero: (S.hero.lv >= D.classLv && !S.hero.cls ? 1 : 0) + Math.max(0, t.free), pet: G.has(S, 'incub') ? Object.keys(S.bag).filter(k => k.startsWith('egg_')).reduce((a, k) => a + S.bag[k], 0) : 0 };
  n.innerHTML = TABS.map(([k, name, icon]) => `<button data-a="tab" data-v="${k}" ${U.tab === k ? 'aria-current="page"' : ''}>${ic(icon, wide ? 1.5 : 1.5)}${name}${b[k] ? `<em>${b[k]}</em>` : ''}</button>`).join('');
  document.title = b.quest ? `(${b.quest}) Quest` : 'Quest';
}

/* ---------- 퀘스트 탭 ---------- */
const clock = t => { const [h, m] = t.split(':').map(Number); return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + String(m).padStart(2, '0'); };
const WD = '일월화수목금토';
const dayName = d => { const n = G.diffDays(today, d), x = G.toDate(d); return n === 0 ? '오늘' : n === 1 ? '내일' : n === 2 ? '모레' : n > 0 && n < 7 ? WD[x.getDay()] + '요일' : `${x.getMonth() + 1}월 ${x.getDate()}일`; };
const mins = t => { const [h, m] = t.split(':').map(Number); return (h * 60 + m - S.opts.start * 60 + 1440) % 1440; }; // 하루가 바뀌는 시각부터 센 분
const nowHM = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const dueText = q => { if (!q.due) return q.miss ? '' : '날짜 없음'; const n = G.diffDays(today, q.due); if (n < 0) return `${-n}일 늦음`; return dayName(q.due) + (q.time ? ' ' + clock(q.time) + (n === 0 && mins(q.time) < mins(nowHM()) ? ' 지남' : '') : ''); };
const repText = r => (!r ? '' : r === 'm' ? '매달' : r === 127 ? '매일' : r === 62 ? '평일' : r === 65 ? '주말' : [1, 2, 3, 4, 5, 6, 0].filter(d => r & (1 << d)).map(d => WD[d]).join('·'));
const pips = d => `<i title="난이도 ${D.diff[d].n}"><span class="pips" aria-hidden="true">${[0, 1, 2, 3].map(i => `<u class="${i <= d ? 'on' : ''}"></u>`).join('')}</span>${D.diff[d].n}</i>`;
function questCard(q) {
  const r = G.preview(S, q);
  return `<li class="q win ${q.t}" data-id="${esc(q.id)}"><button class="stamp" data-a="done" data-id="${esc(q.id)}" aria-label="${esc(q.n)} 완수"><span class="slot">${gl('ring', 2, 'rg')}${gl('check', 2, 'ck')}</span></button><button class="qb" data-a="editQ" data-id="${esc(q.id)}"><b>${esc(q.n)}</b>${q.memo ? `<small>${esc(q.memo)}</small>` : ''}<span class="meta"><em>${dueText(q)}</em>${q.rep ? `<i>${gl('loop', 1.5)}${repText(q.rep)}</i>` : ''}${q.rep && q.miss ? `<em>${q.miss}번 놓침</em>` : ''}${pips(q.d)}</span></button><span class="rw" aria-label="경험치 ${r.exp}, 골드 ${r.gold}"><i>${ic('exp')}${r.exp}</i><i>${ic('coin')}${r.gold}</i></span></li>`;
}
const adder = (t, ph, label) => `<form class="qa win" data-f="add" data-t="${t}"><input id="qa-${t}" name="n" placeholder="${ph}" aria-label="${ph}" maxlength="80" autocomplete="off" enterkeyhint="done" value="${esc(U.qa[t])}"><button type="button" class="sq" data-a="addMore" data-t="${t}" aria-label="${label}">${gl('plus', 2)}</button></form>`;
const fold = (id, title, n, body) => (n ? `<details class="fold" data-fold="${id}" ${U.open[id] ? 'open' : ''}><summary>${title} ${n}${gl('down', 1.5)}</summary>${body}</details>` : '');
function questCol(t) {
  const all = S.quests.filter(q => q.t === t), now = all.filter(q => !q.due || q.due <= today).sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || (a.time || '99').localeCompare(b.time || '99') || (a.at || 0) - (b.at || 0)), later = all.filter(q => q.due && q.due > today).sort((a, b) => a.due.localeCompare(b.due)), done = S.done.filter(q => q.t === t && q.day === today);
  return adder(t, t === 'main' ? '새 메인퀘스트' : '새 서브퀘스트', '날짜와 난이도까지 정해서 추가') + (now.length ? `<ul class="list">${now.map(questCard).join('')}</ul>` : `<div class="none"><p>${all.length || done.length ? '오늘 할 퀘스트를 모두 끝냈어요.' : t === 'main' ? '꼭 해내야 하는 일을 적어 보세요. 경험치와 골드가 1.5배예요.' : '가볍게 끝낼 수 있는 일을 적어 보세요.'}</p></div>`)
    + fold(t + 'L', '다가오는 퀘스트', later.length, `<ul class="list">${later.map(questCard).join('')}</ul>`) + fold(t + 'D', '오늘 완수', done.length, `<div>${done.map(q => `<p class="old">${gl('check', 1.5)}<s>${esc(q.n)}</s><span class="txt">+${q.exp}</span></p>`).join('')}</div>`);
}
function habitCard(b) { const n = b.day === today ? b.down : 0, hp = D.bad[b.d]; return `<li class="hb win"><button class="pm" data-a="habit" data-id="${esc(b.id)}" aria-label="${esc(b.n)}, 해 버렸어요"><span>${gl('minus', 2)}</span></button><button class="qb" data-a="editH" data-id="${esc(b.id)}"><b>${esc(b.n)}</b><span class="meta">${n ? `<em>오늘 ${n}번</em>` : '<i>오늘은 아직</i>'}</span></button><span class="rw" aria-label="할 때마다 HP ${hp} 감소"><i>${ic('heart')}−${hp}</i></span></li>`; }
const COL = {
  main: () => questCol('main'), sub: () => questCol('sub'),
  habit: () => adder('habit', '끊고 싶은 습관', '습관 추가') + (S.habits.length ? `<ul class="list">${S.habits.map(habitCard).join('')}</ul>` : `<div class="none"><p>끊고 싶은 나쁜 습관을 적어 보세요. 할 때마다 −를 누르면 HP가 줄고, 안 하면 아무 일도 없어요.</p></div>`),
  reward: () => adder('reward', '나에게 줄 보상', '보상 추가') + (S.rewards.length ? `<ul class="list">${S.rewards.map(r => `<li class="rwd win">${ic('chest', 2)}<button class="qb" data-a="editR" data-id="${esc(r.id)}"><b>${esc(r.n)}</b><span class="meta"><i>${r.count ? r.count + '번 받음' : '아직 안 받음'}</i></span></button><button class="btn s gold" data-a="reward" data-id="${esc(r.id)}">${ic('coin')}${num(r.cost)}</button></li>`).join('')}</ul>` : '<div class="none"><p>모은 골드로 살 보상을 직접 정해 보세요.</p></div>'),
};
const T = {};
T.quest = () => { const cols = [['main', '메인퀘스트', '메인', '중요한 일'], ['sub', '서브퀘스트', '서브', '가벼운 일'], ['habit', '습관', '습관', '하면 HP가 줄어요'], ['reward', '보상', '보상', '골드로 사는 선물']]; return `<div class="tabs4">${cols.map(c => `<button data-a="col" data-v="${c[0]}" aria-pressed="${U.col === c[0]}">${c[2]}</button>`).join('')}</div><div class="board">${cols.map(([k, n, , d]) => `<section class="${U.col === k ? 'now' : ''}" aria-label="${n}"><div class="colh"><h2>${n}</h2><span>${d}</span></div>${COL[k]()}</section>`).join('')}</div>`; };

/* ---------- 모험 탭 ---------- */
const dropIcons = m => D.mons[m.id].drop.map(([id, p]) => `<i title="${D.items[id].n}">${ic(id)}${Math.min(100, Math.round(p * (1 + D.dropUp(G.stats(S).luk)) * 100))}%</i>`).join('');
T.adv = () => {
  const r = S.adv.run, st = r?.stage || S.adv.stage, t = G.stats(S), crew = r?.mons || G.crew(st), h = S.hero;
  if (r) return `<div class="cmd win"><div class="msg"><div id="msg" role="log" aria-live="polite">${msgHtml()}</div><div id="lootr">${lootHtml()}</div></div><div class="acts ${U.magic ? 'list1' : ''}" id="acts">${actsHtml()}</div></div><p class="none" style="margin-top:14px">${wide ? '키보드 1, 2, 3으로도 고를 수 있어요. ' : ''}여기서 다친 HP는 모험을 마쳐도 그대로 남아요.</p>`;
  const low = h.hp < t.maxHp * 0.5;
  return `<div class="cmd go win"><div class="msg"><h2>스테이지 ${st}</h2>몬스터 셋을 쓰러뜨리고 깃발까지 가면 전리품을 얻어요. 보통 HP를 ${toll(st)}쯤 잃어요.${low ? `<br><b style="color:var(--t4)">HP가 절반도 안 돼요. 쓰러지면 레벨과 골드를 잃어요.</b>` : ''}</div><div style="align-self:center"><button class="btn red w" style="min-height:62px;font:700 24px/1 var(--txt)" data-a="start">스테이지 ${st} 도전</button></div></div><section class="sec" style="margin-top:24px"><h2>만나는 몬스터와 전리품 <small>쓰러뜨리면 확률에 따라 얻고, 깃발에 닿아야 내 것이 돼요</small></h2><div class="crew">${crew.map(m => `<div class="it win"><div class="pic">${monPic(m.id, m.boss, m.tint, m.boss ? 0.75 : 1.25)}</div><b>${esc(m.n)}</b><small>HP ${num(m.max)}</small><div class="drops">${dropIcons(m)}</div></div>`).join('')}</div></section>`;
};
const tolls = new Map(); // 지금 능력치로 여러 번 겨뤄 본 평균 피해
function toll(st) { const t = G.stats(S), k = [st, t.pow, t.con, t.luk].join(); if (!tolls.has(k)) { let sum = 0; for (let i = 0; i < 40; i++) { const s = JSON.parse(JSON.stringify(S)); s.done = []; s.seed = i * 7919 + st; s.hero.hp = 1e6; G.startRun(s); const hp = s.hero.hp; while (s.adv.run && s.adv.run.i < 3) G.act(s); sum += hp - s.hero.hp; } tolls.set(k, Math.max(1, Math.round(sum / 40))); } return tolls.get(k); }
const msgHtml = () => { const r = S.adv.run, m = r?.mons[r.i]; return U.msg || (m ? `${josa(esc(m.n), '이', '가')} 길을 막고 있어요. 어떻게 할까요?` : '깃발이 보여요!'); };
function actsHtml() {
  const h = S.hero, off = busy ? 'disabled' : '';
  if (U.magic) return S.skills.filter(k => D.skills[k].at !== 'life').map(k => `<button class="btn" data-a="cast" data-k="${k}" ${off || !G.usable(S, k, today) ? 'disabled' : ''} title="${esc(D.skills[k].d)}">${ic('s_' + k)}<span>${D.skills[k].n}<br><span class="mut">마나 ${D.skills[k].mp}</span></span></button>`).join('') + `<button class="btn" data-a="magic">${gl('left', 2)}뒤로</button>`;
  const spells = S.skills.some(k => D.skills[k].at !== 'life');
  return `<button class="btn red" data-a="attack" ${off}>${ic('s_smash', 2)}공격</button><button class="btn" data-a="magic" ${off || !spells ? 'disabled' : ''}>${ic(spells ? 's_star' : 'bookint', 2)}<span>마법${spells ? '' : `<small>${h.lv < D.skillLv ? '레벨 11부터' : '스킬책 필요'}</small>`}</span></button><button class="btn" data-a="retreat" ${off}>${ic('flee', 2)}후퇴</button>`;
}
const lootHtml = () => { const l = S?.adv.run?.loot || []; return l.length ? `<p class="drops" style="justify-content:flex-start">얻은 전리품 ${l.map(g => `<i title="${D.items[g.id].n}">${ic(g.id)}</i>`).join('')}</p>` : ''; };
const cmd = () => { const a = $('#acts'), m = $('#msg'), l = $('#lootr'); if (l) l.innerHTML = lootHtml(); if (a) { a.className = 'acts ' + (U.magic ? 'list1' : ''); a.innerHTML = actsHtml(); } if (m) m.innerHTML = msgHtml(); };
const say = t => { U.msg = t; const m = $('#msg'); if (m) m.innerHTML = t; };
const track = () => { const e = $('.meh'); if (e) e.style.left = Math.max(0, Scene.pos()) * 100 + '%'; };
const meets = m => `${josa(esc(m.n), '이', '가')} 나타났어요! 어떻게 할까요?`;
async function start() {
  if (busy || !can()) return; busy = true; U.magic = false; mutate(s => G.startRun(s), { quiet: true }); U.msg = '길을 따라 걸어가요.'; body(); foe(false); sfx.tap(); scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  await Scene.toMon(0, track); track(); say(meets(S.adv.run.mons[0])); busy = false; landKey = S.adv.stage + ':0'; foe(); cmd();
}
async function turn(skill) {
  const r = S?.adv.run; if (busy || !r || r.i >= r.mons.length || (skill && !G.usable(S, skill, today))) return; busy = true; U.magic = false;
  const i = r.i, m = r.mons[i], q = skill && D.skills[skill]; V.hp = S.hero.hp; V.mp = S.hero.mp - (q?.mp || 0); let mhp = m.hp;
  const ev = mutate(s => G.act(s, skill), { quiet: true }); cmd(); const bar = () => { const b = $('#foe i'); if (b) b.style.width = Math.max(0, (mhp / m.max) * 100) + '%'; };
  for (const e of ev) {
    if (e.k === 'hit') { mhp -= e.sum; say(e.miss ? `${josa(esc(m.n), '이', '가')} 재빨리 피했어요.` : `${q ? q.n + '! ' : ''}${esc(m.n)}에게 데미지 ${num(e.sum)}${[].concat(e.crit).some(Boolean) ? ', 크리티컬!' : ''}`); if (q) sfx.magic(); const o = { dmg: e.dmg, crit: e.crit, miss: e.miss, tone: q?.tone, shape: q?.shape, hits: q?.hits, big: q?.big }; setTimeout(() => { [].concat(e.crit).some(Boolean) ? sfx.crit() : e.miss ? 0 : sfx.hit(); bar(); }, q?.shape ? 480 : 240); await (q?.shape ? Scene.cast(i, o) : Scene.strike(i, o)); }
    if (e.k === 'heal') { V.hp += e.n; head(); say(`치유의 빛! HP ${e.n} 회복`); sfx.heal(); await Scene.self({ text: '+' + e.n, tone: 'light' }); }
    if (e.k === 'wall') { say('빛의 방패를 세웠어요.'); sfx.magic(); await Scene.self({ text: '방패', tone: 'light' }); }
    if (e.k === 'rob') { say(`골드를 ${e.n} 훔쳤어요!`); Scene.pop('+' + e.n, 'gold', undefined, undefined, 'coin'); sfx.coin(); await Scene.wait(300); }
    if (e.k === 'frozen') { say(`${josa(esc(m.n), '은', '는')} 얼어붙어 움직이지 못해요.`); await Scene.wait(500); if (!e.left) Scene.thaw(i); }
    if (e.k === 'bite') { await Scene.wait(180); say(`${esc(m.n)}의 ${e.big ? '강한 공격! ' : '공격! '}HP ${e.dmg} 감소`); setTimeout(() => { sfx.ouch(); V.hp = Math.max(0, V.hp - e.dmg); head(); foe(true); }, 260); await Scene.bite(i, { dmg: e.dmg, big: e.big }); }
    if (e.k === 'die') { foe(false); await Scene.die(i); say(`${josa(esc(m.n), '을', '를')} 쓰러뜨렸어요!${e.got.length ? '' : ' 떨어뜨린 것은 없어요.'}`); if (e.got.length) { sfx.item(); say(`${josa(esc(m.n), '을', '를')} 쓰러뜨렸어요! ${e.got.map(g => D.items[g.id].n).join(', ')}`); await Scene.loot(e.got.map(g => g.id), Scene.monX(i)); } else await Scene.wait(250); }
    if (e.k === 'fall') { V.hp = 0; head(); await fell(e, true); return; }
  }
  V.hp = V.mp = null; head(); const now = S.adv.run;
  if (now.i > i) { if (now.i < now.mons.length) { await Scene.toMon(now.i, track); track(); say(meets(now.mons[now.i])); } else return goal(); }
  landKey = now.stage + ':' + now.i; busy = false; if (U.tab !== 'adv') { render(); return; } head(); cmd();
}
async function goal() {
  if (!S.adv.run) return; busy = true; say('깃발이 보여요!'); await Scene.toFlag(track); track(); await Scene.joy(); const o = mutate(s => G.clear(s), { quiet: true }); sfx.level(); busy = false; U.msg = ''; landKey = ''; render();
  sheet(`<div class="big"><div class="pic">${ic('flag', 4)}</div><h2>스테이지 ${o.stage} 클리어</h2>${o.gems ? `<p class="txt" style="display:flex;justify-content:center;gap:5px;align-items:center">${ic('gem')}지역 보스를 쓰러뜨려 보석 ${o.gems}개를 얻었어요</p>` : ''}<ul>${o.gold ? `<li class="rowx">${ic('coin', 2)}<span>골드</span><span class="txt">+${num(o.gold)}</span></li>` : ''}${o.items.map(x => `<li class="rowx">${ic(x.id, 2)}<span>${D.items[x.id].n}</span><span class="txt">${x.n}개</span></li>`).join('')}${!o.gold && !o.items.length ? '<li class="rowx"><span></span><span>이번에는 떨어진 전리품이 없었어요.</span></li>' : ''}</ul></div><div class="end"><button class="btn" data-a="home">복귀</button><button class="btn red" data-a="again">스테이지 ${S.adv.stage} 도전</button></div>`);
}
function retreat() { sheet(`<h2>후퇴할까요?</h2><p>이번 스테이지를 포기하고 돌아가요. 지금까지 얻은 전리품은 모두 사라지고, 다친 HP는 그대로예요.</p><div class="end"><button class="btn" data-a="close">계속 싸우기</button><button class="btn red" data-a="flee">후퇴하기</button></div>`); }

/* ---------- 쓰러졌을 때 ---------- */
async function fell(e, adv, gone) { sfx.fall(); await Scene.fall(); if (gone?.()) return Scene.rise(); V.hp = V.mp = null; U.msg = ''; U.magic = false; busy = false; landKey = ''; Scene.rise(); render(); sheet(fellHtml(e, adv) + `<div class="end"><button class="btn red" data-a="close">다시 일어나기</button></div>`); }
const fellHtml = (e, adv) => `<div class="big"><h2>쓰러졌어요</h2><p>HP가 0이 되어 정신을 잃었어요. HP를 모두 채우고 ${adv ? '오두막에서 ' : ''}다시 시작해요.</p></div><ul><li class="rowx">${ic('exp', 2)}<span>레벨</span><span class="txt">${e.from === e.lv ? `Lv.${e.lv} (경험치 0부터)` : `Lv.${e.from} → Lv.${e.lv}`}</span></li><li class="rowx">${ic('coin', 2)}<span>골드</span><span class="txt">${e.gold ? '−' + num(e.gold) : '잃은 골드 없음'}</span></li>${e.gear ? `<li class="rowx">${gearPic(e.gear.slot, e.gear.kind, e.gear.lv, 0.6)}<span>${G.gearLabel(e.gear.slot, e.gear.kind, e.gear.lv)}<br><small class="mut">골드 상점에서 비싸게 되찾을 수 있어요</small></span><span class="txt">잃음</span></li>` : ''}</ul>`;

/* ---------- 캐릭터 탭 ---------- */
const wearable = slot => Object.entries(S.gear[slot]).filter(([k, g]) => !g.lost && (g.lv > 0 || k === 'club') && (slot !== 'weapon' || k === 'club' || G.weaponsFor(S).includes(k)));
// 산 장비를 한눈에 펼쳐 두고 눌러서 갈아입는다
const wardrobe = () => Object.keys(D.gear.slots).map(slot => { const own = wearable(slot); return `<div class="wr"><h3>${D.gear.slots[slot].n}</h3>${own.length ? `<div class="wg">${own.map(([k, g]) => { const on = S.wear[slot] === k; return `<button class="wt" data-a="wear" data-s="${slot}" data-k="${k}" aria-pressed="${on}"><span class="pic">${gearPic(slot, k, g.lv, slot === 'head' || slot === 'foot' ? 1.5 : 1)}</span><b>${G.gearLabel(slot, k, g.lv)}</b><small>${gearText(slot, k, g.lv)}</small>${on ? `<i>${slot === 'weapon' ? '드는 중' : '입는 중'}</i>` : ''}</button>`; }).join('')}</div>` : '<p class="mut sm">아직 산 것이 없어요.</p>'}</div>`; }).join('');
T.hero = () => {
  const h = S.hero, t = G.stats(S), pc = n => Math.round(n * 100) + '%', bag = Object.entries(S.bag).filter(([k]) => !k.startsWith('egg_') && !D.items[k].food), mine = Object.keys(D.skills).filter(k => D.skills[k].c === h.cls);
  return `<div class="two"><div><section class="sec"><h2>장비 <small>산 장비를 눌러서 갈아입어요</small></h2><div class="win pad"><div class="eq"><div class="me">${landPic(S.bg, 104, 112, 246, 2, 'bgi')}${heroPic(cfgOf(S), 2)}</div><div class="wd">${h.avatar ? `<p class="sm" style="margin-bottom:12px">지금은 ${D.avatars[h.avatar].n} 아바타를 입고 있어서 갈아입은 옷이 겉으로 보이지 않아요. <button data-a="avatar" data-k="${h.avatar}" style="text-decoration:underline;min-height:32px">아바타 벗기</button></p>` : ''}${wardrobe()}</div></div><div class="row"><button class="btn s" data-a="look">${gl('edit')}머리와 이름</button><button class="btn s" data-a="closet">아바타와 배경</button></div></div></section>
  <section class="sec"><h2>가방</h2><div class="win pad">${bag.length ? bag.map(([k, n]) => `<div class="rowx">${ic(k, 2)}<span>${D.items[k].n} ${n}개<br><small class="mut sm">${D.items[k].d}</small></span>${D.items[k].heal || D.items[k].buff ? `<button class="btn s" data-a="drink" data-id="${k}" ${D.items[k].heal && h.hp >= t.maxHp ? 'disabled' : ''}>쓰기</button>` : k === 'reset' ? `<button class="btn s" data-a="reclass">쓰기</button>` : `<button class="btn s" data-a="tab" data-v="pet">펫으로</button>`}</div>`).join('') : '<p class="mut">비어 있어요. 퀘스트와 모험에서 얻은 물건이 여기에 모여요.</p>'}</div></section></div>
  <div><section class="sec"><h2>능력치 ${t.free > 0 ? `<small>투자할 포인트 ${t.free}개</small>` : ''}</h2><div class="win pad">${G.STATS.map(k => `<div class="st">${ic(k, 2)}<div><b>${D.stats[k].n}</b><small>${D.stats[k].d}</small></div><strong title="레벨 ${t.base}, 투자 ${h.alloc[k]}, 장비 ${t.gear[k]}">${t[k]}</strong>${t.free > 0 ? `<button class="btn s sq" style="padding:0" data-a="point" data-k="${k}" aria-label="${D.stats[k].n}에 포인트 투자">${gl('plus', 2)}</button>` : `<small style="text-align:right">${t.gear[k] ? '+' + t.gear[k] : ''}</small>`}</div>`).join('')}<dl class="kv"><div><dt>공격력</dt><dd>${Math.round(t.atk)}</dd></div><div><dt>몬스터 피해</dt><dd>−${pc(1 - t.guard)}</dd></div><div><dt>크리티컬</dt><dd>${pc(t.crit)}</dd></div><div><dt>경험치 보너스</dt><dd>+${pc(D.expUp(t.int))}</dd></div><div><dt>골드·아이템</dt><dd>+${pc(D.goldUp(t.luk))}</dd></div><div><dt>하루 마나 회복</dt><dd>${h.cls ? t.regen : '레벨 10부터'}</dd></div></dl><p class="mut sm" style="padding-top:12px">레벨이 오르면 모든 능력치가 1씩 올라요. 레벨 11부터는 투자할 포인트도 1개씩 받아요.</p></div></section>
  <section class="sec"><h2>${h.cls ? D.classes[h.cls].n + '의 스킬' : '직업과 스킬'}</h2><div class="win pad">${h.cls ? mine.map(skillRow).join('') : h.lv >= D.classLv ? `<p style="margin-bottom:10px">레벨 10이 되었어요. 직업을 고르면 마나가 열리고, 레벨 11부터 스킬을 배울 수 있어요.</p><button class="btn red w" data-a="classes">직업 고르기</button>` : `<div class="rowx" style="border:0">${ic('bookint', 2)}<span>레벨 10이 되면 직업을 고르고 마나를 쓸 수 있어요. 스킬은 레벨 11부터 배워요.</span></div>`}</div></section></div></div>`;
};
const skIcon = k => D.skills[k].icon || 's_' + k;
function skillRow(k) { const q = D.skills[k], have = S.skills.includes(k), use = q.at !== 'battle' && have, spent = q.daily && S.used[k] === today; return `<div class="sk ${have ? '' : 'lock'}">${ic(skIcon(k), 2)}<div><b>${q.n}</b> <span class="mut sm">${q.mp ? '마나 ' + q.mp : '마나 없이'}, ${{ battle: '전투', life: '평소', both: '전투와 평소' }[q.at]}</span><small>${q.d}</small></div>${use ? `<button class="btn s" data-a="life" data-k="${k}" ${G.usable(S, k, today) ? '' : 'disabled'}>${spent ? '내일 다시' : '쓰기'}</button>` : have ? `<span class="txt mut">배움</span>` : S.hero.lv >= q.lv ? `<button class="btn s gold" data-a="learn" data-k="${k}">${ic('coin')}${q.cost}</button>` : `<span class="txt mut">Lv.${q.lv}</span>`}</div>`; }

/* ---------- 펫 탭 ---------- */
const stageN = ['아기', '성장기', '다 자람'];
T.pet = () => {
  const eggs = Object.entries(S.bag).filter(([k]) => k.startsWith('egg_')), inc = G.has(S, 'incub'), own = Object.keys(D.pets).filter(k => S.pets[k]), id = U.pet && S.pets[U.pet] ? U.pet : S.pet || own[0], p = id && S.pets[id], q = id && D.pets[id], st = p ? G.stageOf(p.g) : 0, foods = Object.keys(D.items).filter(k => D.items[k].food && G.has(S, k)), full = p && p.g >= 100;
  return `<div class="two"><div>${p ? `<section class="sec"><h2>${q.n} <small>${stageN[st]}</small></h2><div class="win pad"><div class="petv"><div class="pic">${landPic(S.bg, 124, 84, 380, 2, 'bgi')}${petPic(id, st, st === 2 ? 1.25 : 2)}</div><div>
    <div class="bar xp" style="grid-template-columns:auto minmax(0,1fr) auto">${ic('tpet')}<div class="tr"><i style="width:${p.g}%"></i></div><span>${p.g}/100</span></div><p class="sm mut" style="margin:9px 0">${full ? (p.saddle ? '안장을 얹어서 탈 수 있어요.' : '다 자랐어요. 안장이 있으면 탈 수 있어요.') : `${D.items[q.like].n}을(를) 가장 좋아해요. ${st ? '100까지 자라면 탈 수 있어요.' : '35가 되면 한 번 자라요.'}`.replace('을(를)', josa(D.items[q.like].n, '을', '를').slice(-1))}</p>
    ${full ? '' : foods.length ? `<div class="foods">${foods.map(f => `<button class="btn s" data-a="feed" data-id="${id}" data-f="${f}" title="${D.items[f].n}" aria-label="${D.items[f].n} 먹이기, ${S.bag[f]}개">${ic(f)}${S.bag[f]}${f === q.like ? ' ' + ic('heart') : ''}</button>`).join('')}</div>` : '<p class="sm">먹이가 없어요. 모험에서 얻거나 보석 상점에서 살 수 있어요.</p>'}
    <div class="row"><button class="btn s ${S.pet === id && !S.ride ? 'dim' : ''}" data-a="walk" data-id="${id}">${S.pet === id && !S.ride ? '함께 다니는 중' : '함께 다니기'}</button>${full ? p.saddle ? `<button class="btn s ${S.pet === id && S.ride ? 'dim' : 'red'}" data-a="ride" data-id="${id}">${S.pet === id && S.ride ? '타는 중' : '타기'}</button>` : `<button class="btn s ${G.has(S, 'saddle') ? 'red' : ''}" data-a="saddle" data-id="${id}">${ic('saddle')}${G.has(S, 'saddle') ? '안장 얹기' : '안장 사러 가기'}</button>` : ''}</div></div></div></div></section>` : ''}
  <section class="sec"><h2>펫 알 <small>부화기 ${inc}개</small></h2><div class="win pad">${eggs.length ? eggs.map(([k, n]) => `<div class="rowx">${ic(k, 2)}<span>${D.items[k].n} ${n}개<br><small class="mut sm">${k === 'egg_star' ? '어떤 펫이 나올지 몰라요' : D.items[k].egg.map(x => (S.pets[x] ? D.pets[x].n : '???')).join(', ') + ' 중 하나'}</small></span><button class="btn s ${inc ? 'red' : ''}" data-a="${inc ? 'hatch' : 'buyInc'}" data-id="${k}">${inc ? '부화시키기' : '부화기 사러 가기'}</button></div>`).join('') : '<p class="mut">아직 알이 없어요. 퀘스트를 완수하면 확률에 따라 알을 얻어요. 어려운 퀘스트일수록 잘 나와요.</p>'}</div></section></div>
  <section class="sec"><h2>펫 도감 <small>${own.length} / ${Object.keys(D.pets).length}마리</small></h2><div class="dex">${Object.entries(D.pets).map(([k, d]) => { const o = S.pets[k], s = o ? G.stageOf(o.g) : 0; return o ? `<button class="win" data-a="seePet" data-id="${k}" aria-pressed="${k === id}"><span class="pic">${petPic(k, s, s === 2 ? 0.75 : 1.5)}</span>${d.n}</button>` : `<button class="win un" disabled><span class="pic">${petPic(k, 0, 1.5)}</span>${d.gem ? '보석 상점' : d.raid ? '특수 퀘스트' : '알에서'}</button>`; }).join('')}</div></section></div>`;
};

/* ---------- 상점 탭 ---------- */
const price = (n, a, attrs, cur = 'gold', dis) => `<button class="btn s ${cur}" data-a="${a}" ${attrs} ${dis ? 'disabled' : ''}>${ic(cur === 'gold' ? 'coin' : 'gem')}${num(n)}</button>`;
const shelf = (n, sub, body, cls = 'grid') => `<section class="shelf"><h3>${n}${sub ? `<small>${sub}</small>` : ''}</h3><div class="${cls}">${body}</div></section>`;
function gearItem(slot, kind) {
  const g = S.gear[slot][kind], lv = g?.lv || 0, up = D.gear.slots[slot].up, lost = g?.lost, wp = slot === 'weapon', evo = wp && !lost && G.evoOf(kind, lv + 1) > G.evoOf(kind, lv), n = wp ? G.plusOf(slot, kind, lv) : 0, last = wp && G.evoOf(kind, lv) === D.gear.weapon[kind][0].length - 1;
  const stat = lost ? '잃어버린 장비예요' : lv ? `${D.stats[G.gearStat(slot, kind)].n} +${up(lv)}에서 +${up(lv + 1)}로` : gearText(slot, kind, lv + 1);
  const road = !wp || lost ? '' : `<button class="evo" data-a="evo" data-k="${kind}">${last ? '마지막 모습이에요' : `<span class="ev" aria-hidden="true">${Array.from({ length: D.gear.evo }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>${evo ? '이번에 진화해요!' : `진화까지 ${D.gear.evo - n}번`}`}</button>`;
  return `<div class="it win ${lost ? 'lost' : ''} ${wp ? 'wpn' : ''}"><div class="pic">${gearPic(slot, kind, lv, wp ? 1.25 : 1)}</div><b>${G.gearLabel(slot, kind, lv)}</b><small>${stat}</small>${road}<button class="btn s ${evo ? 'red' : 'gold'}" data-a="gear" data-s="${slot}" data-k="${kind}">${ic('coin')}${num(G.gearPrice(S, slot, kind))} ${lost ? '되찾기' : evo ? '진화' : lv ? '강화' : ''}</button></div>`;
}
// 진화 길: 지나온 모습은 그대로, 아직 못 본 모습은 그림자로
const evoRoad = kind => { const lv = S.gear.weapon[kind]?.lv || 0, now = G.evoOf(kind, lv); return `<h2>무기의 진화</h2><p style="margin-bottom:14px">${D.gear.evo}번 강화할 때마다 다음 무기로 진화해요. 강화 숫자는 처음으로 돌아가고 능력치는 이어져요.</p><ol class="road">${D.gear.weapon[kind][0].map((n, i) => `<li class="${i > now ? 'un' : i === now ? 'now' : ''}"><span class="pic">${gearPic('weapon', kind, i * D.gear.evo, 1)}</span><small>${i + 1}단계${i === now ? ', 지금' : ''}</small><b>${n}</b><small class="mut">${D.stats[G.gearStat('weapon', kind)].n} +${D.gear.slots.weapon.up(i * D.gear.evo || 1)}부터</small></li>`).join('')}</ol><div class="end"><button class="btn red" data-a="close">닫기</button></div>`; };
const gearText = (slot, kind, lv) => { const v = D.gear.slots[slot].up(lv), k = G.gearStat(slot, kind); return `${D.stats[k].n} +${v}` + (slot === 'weapon' && k !== 'pow' ? `, 파워 +${Math.round(v / 2)}` : ''); };
const own = n => (n ? `<span class="n">보유 ${n}</span>` : ''), lot = n => `<span class="lot">한 번에 <b>${n}개</b></span>`; // 가진 수와 한 번에 사는 수
const goods = (id, btn, n) => `<div class="it win" data-item="${id}">${own(n)}<div class="pic">${ic(id, 2)}</div><b>${D.items[id].n}</b><small>${D.items[id].d || ''}</small>${lot(1)}${btn}</div>`;
// 체력 물약은 하루에 하나만 살 수 있다
function potionRow() { const got = S.potionDay === today, n = G.has(S, 'potion'), d = D.items.potion; return shelf('물약', '하루에 1개만 살 수 있어요', `<div class="rwd win" data-item="potion">${ic('potion', 2)}<span class="qb"><b>${d.n}</b><span class="meta"><i>${d.d}</i>${n ? `<i>보유 ${n}</i>` : ''}</span></span>${got ? '<button class="btn s" disabled>내일 다시</button>' : price(D.potionPrice(S.hero.lv), 'potion', '')}</div>`, ''); }
T.shop = () => {
  const h = S.hero, seg = `<div class="seg"><button data-a="shop" data-v="gold" aria-pressed="${U.shop === 'gold'}">${ic('coin')}골드 상점</button><button data-a="shop" data-v="gem" aria-pressed="${U.shop === 'gem'}">${ic('gem')}보석 상점</button></div>`;
  if (U.shop === 'gold') {
    const lost = Object.keys(S.gear).flatMap(s => Object.keys(S.gear[s]).filter(k => S.gear[s][k].lost).map(k => [s, k])), wp = G.weaponsFor(S).filter(k => !S.gear.weapon[k]?.lost), arm = s => G.STATS.filter(k => !S.gear[s][k]?.lost).map(k => gearItem(s, k)).join(''), sk = Object.keys(D.skills).filter(k => D.skills[k].c === h.cls && !S.skills.includes(k));
    const L = potionRow() + (lost.length ? shelf('잃어버린 장비', '되찾으면 강화한 만큼 그대로 돌아와요', lost.map(([s, k]) => gearItem(s, k)).join('')) : '') + (wp.length ? shelf('무기', h.cls ? `${D.classes[h.cls].n} 전용, 다섯 번 강화하면 진화해요` : '다섯 번 강화하면 진화해요', wp.map(k => gearItem('weapon', k)).join('')) : '') + ['head', 'body', 'foot'].map(s => shelf({ head: '머리 방어구', body: '옷 방어구', foot: '신발 방어구' }[s], '강화하면 이전 장비는 사라져요', arm(s))).join('');
    const Rr = shelf('토벌 의뢰서', '퀘스트를 완수할 때마다 보스를 때려요', ['blanket', 'snail', 'clutter'].map(raidItem).join(''), 'grid g3') + shelf('펫과 퀘스트 아이템', '', ['incub', 'candle', 'clover'].map(k => goods(k, price(D.goldShop[k], 'item', `data-id="${k}"`), G.has(S, k))).join(''), 'grid g3')
      + (h.cls ? shelf('스킬책', sk.length ? '사면 바로 배워요' : '모든 스킬을 배웠어요', sk.map(k => { const q = D.skills[k], ok = h.lv >= q.lv; return `<div class="it win"><div class="pic">${ic('book' + D.classes[h.cls].stat, 2)}</div><b>${q.n}</b><small>${q.d}</small>${ok ? price(q.cost, 'learn', `data-k="${k}"`) : `<button class="btn s" disabled>Lv.${q.lv}부터</button>`}</div>`; }).join('')) : shelf('스킬책', '레벨 10에 직업을 고르면 열려요', ''));
    return `${seg}<div class="two shop"><div>${L}</div><div>${Rr}</div></div>`;
  }
  return seg + `<p class="none" style="margin:-6px 0 20px">보석은 토벌 보스, 10번째 스테이지마다 나오는 지역 보스, 5레벨 달성, 7일 연속 완벽한 하루에서 얻어요. 어려운 메인퀘스트에서도 아주 가끔 나와요.</p>`
    + `<div class="two shop"><div>${shelf('펫', '알 없이 바로 만나요', Object.entries(D.pets).filter(([, d]) => d.gem).map(([k, d]) => `<div class="it win"><div class="pic">${petPic(k, 0, 1.75)}</div><b>${d.n}</b><small>${D.items[d.like].n}${josa(D.items[d.like].n, '을', '를').slice(-1)} 좋아해요</small>${S.pets[k] ? '<button class="btn s" disabled>함께 있어요</button>' : price(d.gem, 'gemPet', `data-id="${k}"`, 'gem')}</div>`).join(''))
      + shelf('탑승펫', '다 자란 채로 안장까지 얹고 와요', Object.entries(D.mounts).map(([k, c]) => `<div class="it win"><div class="pic mt">${petPic(k, 2, 1)}</div><b>${D.pets[k].n}</b><small>바로 탈 수 있어요</small>${S.pets[k]?.g >= 100 && S.pets[k].saddle ? '<button class="btn s" disabled>함께 있어요</button>' : price(c, 'gemMount', `data-id="${k}"`, 'gem')}</div>`).join(''), 'grid g2')
      + shelf('귀한 물건', '', goods('elixir', price(D.gemShop.elixir, 'gemItem', 'data-id="elixir"', 'gem'), G.has(S, 'elixir')) + goods('saddle', price(D.gemShop.saddle, 'gemItem', 'data-id="saddle"', 'gem'), G.has(S, 'saddle')) + (h.cls ? goods('reset', price(D.gemShop.reset, 'gemItem', 'data-id="reset"', 'gem'), G.has(S, 'reset')) : ''), 'grid g3')
      + shelf('특수 퀘스트', '이겨야만 만날 수 있는 펫이 있어요', ['octo', 'dday'].map(raidItem).join(''), 'grid g2')
      + shelf('펫 음식', `${D.gemShop.foodN}개씩 팔아요`, Object.keys(D.items).filter(k => D.items[k].food).map(k => `<div class="it win">${own(G.has(S, k))}<div class="pic">${ic(k, 2)}</div><b>${D.items[k].n}</b><small>${Object.values(D.pets).filter(p => p.like === k).map(p => p.n).slice(0, 2).join(', ')}</small>${lot(D.gemShop.foodN)}${price(D.gemShop.food, 'gemItem', `data-id="${k}"`, 'gem')}</div>`).join(''))}</div><div>${shelf('움직이는 배경', '오두막 앞 풍경이 통째로 바뀌어요', Object.entries(D.bgs).filter(([, d]) => d.gem).map(([k, d]) => `<div class="it win wide"><div class="pic">${landPic(k, 154, 106, 170, 1)}</div><b>${d.n}</b><small>${d.d}</small>${S.bgs.includes(k) ? `<button class="btn s" data-a="bg" data-k="${k}" ${S.bg === k ? 'disabled' : ''}>${S.bg === k ? '쓰는 중' : '바꾸기'}</button>` : price(d.gem, 'gemBg', `data-k="${k}"`, 'gem')}</div>`).join(''), 'grid g3')
      + shelf('아바타', '능력치는 그대로, 겉모습만 바뀌어요', Object.entries(D.avatars).map(([k, d]) => `<div class="it win"><div class="pic av">${heroPic({ ...cfgOf(S), avatar: k }, 1.25)}</div><b>${d.n}</b>${S.avatars.includes(k) ? `<button class="btn s" data-a="avatar" data-k="${k}">${h.avatar === k ? '벗기' : '입기'}</button>` : price(d.gem, 'gemAv', `data-k="${k}"`, 'gem')}</div>`).join(''), 'grid g3')}</div></div>`;
};
const raidPrice = id => { const r = D.raids[id]; return r.gem ? [r.gem, 'gem'] : [id === 'blanket' && !S.raids.blanket ? 0 : r.gold, 'gold']; };
function raidItem(id) { const r = D.raids[id], [p, c] = raidPrice(id), w = r.win, on = S.raid; return `<div class="it win"><div class="pic boss">${monPic(id, true, 0, 1)}</div><b>${r.n}</b><small>${r.d}</small><div class="drops"><i>${ic('coin')}${w.gold}</i><i>${ic('gem')}${w.gem}</i>${w.egg ? `<i>${ic('egg_star')}${w.egg}</i>` : ''}${w.pet ? `<i>${ic('tpet')}${D.pets[w.pet].n}</i>` : ''}</div>${on ? `<button class="btn s" disabled>${on.id === id ? '토벌 중' : '토벌 끝나고'}</button>` : `<button class="btn s ${c}" data-a="raid" data-id="${id}">${p ? ic(c === 'gold' ? 'coin' : 'gem') + p : '첫 의뢰는 무료'}</button>`}</div>`; }

/* ---------- 캐릭터 만들기 ---------- */
const newLook = () => ({ name: '', sex: 'm', hairs: { m: 0, f: 4 }, hc: 0, skin: 1 }); // 머리 모양은 남녀 따로 기억한다
const lookCfg = (o = {}) => { const l = { ...(U.look || newLook()), ...o }; return { sex: l.sex, skin: l.skin, hair: o.hair ?? l.hairs[l.sex], hc: l.hc, avatar: null, gear: {} }; };
const headCfg = h => ({ sex: h.sex, skin: h.skin, hair: h.hair, hc: h.hc });
const SEX = [['m', '남성'], ['f', '여성']];
const hairOpts = () => Hero.STYLES.map((n, i) => `<label><input type="radio" name="hair" value="${i}" ${U.look.hairs[U.look.sex] === i ? 'checked' : ''}><span><i class="hd">${headPic(headCfg(lookCfg({ hair: i })))}</i>${n}</span></label>`).join('');
const sexOpts = () => SEX.map(([k, n]) => `<label><input type="radio" name="sex" value="${k}" ${U.look.sex === k ? 'checked' : ''}><span><i class="fig">${heroPic(lookCfg({ sex: k }), 1.5)}</i>${n}</span></label>`).join('');
const lookForm = () => { const l = U.look; return `<div class="fld" style="margin-top:0"><span>성별</span><div class="opts sex" id="o-sex">${sexOpts()}</div></div>
  <label class="fld"><span>이름</span><input class="in" id="f-name" name="name" maxlength="10" autocomplete="off" placeholder="모험가" value="${esc(l.name || '')}"></label>
  <div class="fld"><span>머리 모양</span><div class="opts wrap" id="o-hair">${hairOpts()}</div></div>
  <div class="fld"><span>머리 색</span><div class="opts sw">${Hero.HAIR.map((c, i) => `<label title="${Hero.HAIRN[i]}"><input type="radio" name="hc" value="${i}" ${l.hc === i ? 'checked' : ''} aria-label="${Hero.HAIRN[i]}"><span style="--c:${c}"></span></label>`).join('')}</div></div>
  <div class="fld"><span>피부색</span><div class="opts sw">${Hero.SKIN.map((c, i) => `<label><input type="radio" name="skin" value="${i}" ${l.skin === i ? 'checked' : ''} aria-label="피부색 ${i + 1}"><span style="--c:${c}"></span></label>`).join('')}</div></div>`; };
function reLook(n, v) { // 하나를 고르면 나머지 그림도 그 모습으로 바꾼다
  const l = U.look; if (n === 'sex') l.sex = v; else if (n === 'hair') l.hairs[l.sex] = +v; else l[n] = +v;
  for (const [id, html] of [['sex', sexOpts], ['hair', hairOpts]]) { const e = $('#o-' + id); if (!e) continue; const t = document.createElement('div'); t.innerHTML = html(); const a = e.querySelectorAll('label'), b = t.querySelectorAll('label'); a.forEach((x, i) => { x.querySelector('i').replaceWith(b[i].querySelector('i')); x.querySelector('input').checked = b[i].querySelector('input').checked; }); }
  const p = $('#lookpic'); if (p) p.innerHTML = heroPic({ ...cfgOf(S), ...headCfg(lookCfg()) }, 2); else scene();
}
function createHtml() { return `<form class="make" data-f="create"><h2 class="h2">나만의 캐릭터 만들기 <small>할 일을 해낼수록 함께 강해져요</small></h2><div class="win pad">${lookForm()}<div class="end"><button class="btn red" style="min-height:58px;font:700 24px/1 var(--txt)">모험 시작</button></div></div><p class="none" style="margin-top:16px">쓰던 기록이 있다면 <button type="button" data-a="restore" style="text-decoration:underline;min-height:44px">백업 파일 불러오기</button></p></form>`; }

/* ---------- 창 ---------- */
let after = null;
function sheet(html, o = {}) { after = o.after || null; U.form = o.form || null; document.body.append(TB); dlg.innerHTML = `<div class="win">${html}</div>`; if (!dlg.open) dlg.showModal(); const w = dlg.querySelector('.win'); w.tabIndex = -1; (o.focus ? dlg.querySelector(o.focus) : w)?.focus(); w.scrollTop = 0; }
const shut = () => { if (dlg.open) dlg.close(); };
dlg.addEventListener('close', () => { document.body.append(TB); const f = after; after = null; U.form = null; if (U.stale) { U.stale = false; body(); } f?.(); });
dlg.addEventListener('click', e => { if (e.target === dlg) shut(); });
const radios = (name, list, v, cls = '') => `<div class="opts ${cls}">${list.map(([k, n, s]) => `<label><input type="radio" name="${name}" value="${k}" ${String(v) === String(k) ? 'checked' : ''}><span>${n}${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}</div>`;
const endBtns = (ok, del) => `<div class="end">${del ? `<button type="button" class="btn" data-a="${del[0]}" data-id="${esc(del[1])}">지우기</button>` : '<button type="button" class="btn" data-a="close">취소</button>'}<button class="btn red">${ok}</button></div>`;
const sunday = () => { const n = G.toDate(today).getDay(); return G.addDays(today, n === 0 ? 0 : 7 - n); };
const diffNote = (t, d) => `경험치 ${G.preview(S, { t, d }).exp}<br>HP −${D.late[t][d]}`;
function questForm(q, t, name = '') {
  const e = !!q; q = q || { t, n: name, d: t === 'main' ? 2 : 1, due: today, time: '', rep: null, memo: '' }; const rep = q.rep, rk = !rep ? '' : rep === 'm' ? 'm' : rep === 127 ? '127' : rep === 62 ? '62' : 'w', pv = d => diffNote(q.t, d);
  sheet(`<form data-f="saveQ" data-id="${esc(q.id || '')}"><h2>${e ? '퀘스트 고치기' : '새 퀘스트'}</h2><label class="fld" style="margin-top:0"><span>할 일</span><input class="in" id="f-n" name="n" required maxlength="80" autocomplete="off" value="${esc(q.n)}"></label>
  <div class="fld"><span>종류</span>${radios('t', [['main', '메인퀘스트', '중요한 일'], ['sub', '서브퀘스트', '가벼운 일']], q.t)}</div><div class="fld"><span>난이도</span>${radios('d', D.diff.map((x, i) => [i, x.n, pv(i)]), q.d)}</div>
  <div class="fld"><span>언제까지</span>${radios('w', [[today, '오늘'], [G.addDays(today, 1), '내일'], ...(sunday() > G.addDays(today, 1) ? [[sunday(), '일요일']] : []), ['', '날짜 없음']], q.due ?? '')}</div>
  <div class="pair"><label class="fld"><span>날짜 고르기</span><input class="in" type="date" id="f-due" name="due" value="${q.due || ''}"></label><label class="fld"><span>알림 시간</span><input class="in" type="time" id="f-time" name="time" value="${q.time || ''}"></label></div>
  <div class="fld"><span>반복</span>${radios('rep', [['', '안 함'], ['127', '매일'], ['62', '평일'], ['w', '요일'], ['m', '매달']], rk)}<div class="opts" id="f-wd" ${rk === 'w' ? '' : 'hidden'}>${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" name="wd" value="${d}" ${typeof rep === 'number' && rep & (1 << d) ? 'checked' : ''}><span>${WD[d]}</span></label>`).join('')}</div></div>
  <label class="fld"><span>메모</span><textarea class="in" id="f-memo" name="memo" maxlength="300">${esc(q.memo || '')}</textarea></label><p class="mut sm" style="margin-top:12px">날짜를 넘기면 끝낼 때까지 하루마다 난이도에 적힌 만큼 HP가 줄어요. 날짜 없는 퀘스트는 줄지 않아요.</p>${endBtns(e ? '저장' : '퀘스트 받기', e && ['delQ', q.id])}</form>`, { focus: e ? null : '#f-n', form: { k: 'quest', id: q.id, t: q.t } });
}
function habitForm(b, name = '') { const e = !!b; b = b || { n: name, d: 1 }; sheet(`<form data-f="saveH" data-id="${esc(b.id || '')}"><h2>${e ? '습관 고치기' : '끊고 싶은 습관'}</h2><label class="fld" style="margin-top:0"><span>나쁜 습관</span><input class="in" id="f-n" name="n" required maxlength="60" autocomplete="off" value="${esc(b.n)}"></label><div class="fld"><span>한 번 할 때마다 줄어드는 HP</span>${radios('d', D.bad.map((n, i) => [i, '−' + n]), b.d)}</div>${endBtns(e ? '저장' : '습관 추가', e && ['delH', b.id])}</form>`, { focus: e ? null : '#f-n', form: { k: 'habit', id: b.id } }); }
function rewardForm(r, name = '') { const e = !!r; r = r || { n: name, cost: 50 }; sheet(`<form data-f="saveR" data-id="${esc(r.id || '')}"><h2>${e ? '보상 고치기' : '나에게 줄 보상'}</h2><label class="fld" style="margin-top:0"><span>보상</span><input class="in" id="f-n" name="n" required maxlength="60" autocomplete="off" value="${esc(r.n)}"></label><label class="fld"><span>가격 (골드)</span><input class="in" id="f-cost" name="cost" type="number" inputmode="numeric" min="1" max="99999" required value="${r.cost}"></label><p class="mut sm" style="margin-top:12px">보통 난이도 서브퀘스트 하나가 약 ${G.preview(S, { t: 'sub', d: 2 }).gold}골드예요.</p>${endBtns(e ? '저장' : '보상 추가', e && ['delR', r.id])}</form>`, { focus: e ? null : '#f-n', form: { k: 'reward', id: r.id } }); }
function classes() { const c = cfgOf(S); sheet(`<h2>직업을 골라 주세요</h2><p style="margin-bottom:14px">직업 무기를 받고 마나가 열려요. 스킬은 레벨 11부터 스킬책으로 배워요. 나중에 바꾸려면 보석 상점의 전직의 책이 필요해요.</p><div class="cls4">${Object.entries(D.classes).map(([k, d]) => `<button class="it win" data-a="class" data-k="${k}">${heroPic({ ...c, avatar: null, gear: { weapon: { kind: d.weapon, tier: 0 }, head: { kind: d.stat, tier: 0 }, body: { kind: d.stat, tier: 0 }, foot: { kind: d.stat, tier: 0 } } }, 1.25)}<b>${d.n}</b><small>${d.d}</small><small>${D.stats[d.stat].n} 중심</small></button>`).join('')}</div>`); }
function closet() { const h = S.hero; sheet(`<h2>아바타</h2>${S.avatars.length ? S.avatars.map(k => `<div class="rowx">${heroPic({ ...cfgOf(S), avatar: k }, 1)}<span>${D.avatars[k].n}</span><button class="btn s" data-a="avatar" data-k="${k}">${h.avatar === k ? '벗기' : '입기'}</button></div>`).join('') : '<p class="mut">보석 상점에서 아바타를 살 수 있어요.</p>'}<h2 style="margin-top:22px">배경</h2>${S.bgs.map(k => `<div class="rowx">${landPic(k, 104, 72, 190, 1)}<span>${D.bgs[k].n}</span><button class="btn s" data-a="bg" data-k="${k}" ${S.bg === k ? 'disabled' : ''}>${S.bg === k ? '쓰는 중' : '바꾸기'}</button></div>`).join('')}<div class="end"><button class="btn" data-a="close">닫기</button><button class="btn gem" data-a="toGem">보석 상점 가기</button></div>`); }
function raids() { sheet(`<h2>토벌 의뢰</h2><p style="margin-bottom:12px">의뢰를 받으면 보스가 숲에 나타나요. 퀘스트를 완수할 때마다 보스를 때리고, 날짜를 넘긴 퀘스트가 있으면 밤에 보스도 나를 때려요.</p><div class="cls4">${['blanket', 'snail', 'clutter', 'octo', 'dday'].map(raidItem).join('')}</div><div class="end"><button class="btn" data-a="close">닫기</button></div>`); }
function raidInfo() { if (!S.raid) return raids(); const r = S.raid, d = D.raids[r.id], w = d.win; sheet(`<div class="big"><div class="pic">${monPic(r.id, true, 0, 1.5)}</div><h2>${d.n}</h2><p>${d.d}</p></div><div class="bar hp" style="margin:12px 0">${ic('heart')}<div class="tr"><i style="width:${(r.hp / r.max) * 100}%"></i></div><span>${num(r.hp)}/${num(r.max)}</span></div><p>퀘스트를 완수하면 때려요. 어려운 퀘스트와 메인퀘스트일수록 세게, 파워가 높을수록 더 세게 때려요.</p><div class="drops" style="justify-content:flex-start;margin-top:12px">이기면 <i>${ic('coin')}${w.gold}</i><i>${ic('gem')}${w.gem}</i>${w.egg ? `<i>${ic('egg_star')}알 ${w.egg}개</i>` : ''}${w.pet ? `<i>${ic('tpet')}${D.pets[w.pet].n}</i>` : ''}</div><div class="end"><button class="btn" data-a="dropRaid">의뢰 포기</button><button class="btn red" data-a="close">닫기</button></div>`); }
function settings() { const o = S.opts, test = Store.slot === 'test'; sheet(`<h2>설정</h2><label class="fld" style="margin-top:0"><span>하루가 바뀌는 시각</span><select class="in" id="f-start">${[0, 1, 2, 3, 4, 5, 6].map(h => `<option value="${h}" ${o.start === h ? 'selected' : ''}>${h ? '새벽 ' + h + '시' : '밤 12시 (자정)'}</option>`).join('')}</select></label><p class="mut sm" style="margin:8px 0 14px">늦게 자는 편이라면 뒤로 미뤄 두세요. 그 시각이 지나야 못 한 퀘스트로 HP가 줄어요.</p>
  <div class="rowx">${ic('thero', 2)}<span>이름과 모습</span><button class="btn s" data-a="look">바꾸기</button></div><div class="rowx">${ic('s_shout', 2)}<span>소리</span><button class="btn s" data-a="sound">${o.sound ? '끄기' : '켜기'}</button></div><div class="rowx">${ic('special', 2)}<span>백업 파일</span><button class="btn s" data-a="backup">저장</button><button class="btn s" data-a="restore">불러오기</button></div>
  ${window.QuestWeb?.row(ic('flag', 2)) || ''}<div class="rowx">${ic('s_star', 2)}<span>시험용 세계<br><small class="mut sm">레벨 10, 골드 8,000, 보석 120으로 이것저것 눌러 볼 수 있어요. 내 기록은 건드리지 않아요.</small></span><button class="btn s" data-a="world">${test ? '나가기' : '들어가기'}</button></div>
  <div class="rowx">${ic('chest', 2)}<span>${test ? '시험용 세계' : '내 세계'} 처음부터</span><button class="btn s" data-a="wipe">초기화</button></div><p class="mut sm" style="margin-top:12px">${Store.mode === 'cloud' ? '기록은 내 Claude 계정에 저장돼서 다른 기기에서 열어도 이어져요.' : '기록은 이 브라우저에만 저장돼요. 가끔 백업 파일을 저장해 두세요.'} 알림은 이 페이지를 열어 둔 동안에만 울려요.</p><div class="end"><button class="btn red" data-a="close">닫기</button></div>`); }

/* ---------- 일어난 일 보여 주기 ---------- */
let line = Promise.resolve(), waiting = 0, era = 0; // era: 세계를 떠날 때마다 오른다. 줄 서 있던 장면은 자기 세계가 끝났으면(gone) 그만둔다
const queue = fn => { if (waiting > 5) return false; waiting++; const e = era, gone = () => e !== era; line = line.then(() => gone() || fn(gone)).catch(console.error).finally(() => { waiting = Math.max(0, waiting - 1); }); return true; };
function leave() { // 처음부터 시작하거나 다른 기록을 열 때: 지난 세계의 장면, 이름표, 알림, 보던 화면을 모두 치운다
  era++; hold = false; waiting = 0; V.hp = V.mp = null; landKey = ''; clearTimeout(A.t); TB.replaceChildren(); $('#alarm').hidden = true; Scene.say(''); Scene.rise();
  Object.assign(U, { tab: 'quest', col: 'main', shop: 'gold', qa: { main: '', sub: '', habit: '', reward: '' }, open: {}, magic: false, msg: '', pet: null });
}
function play(ev, o = {}) {
  const now = era; let hitn = false; const home = U.tab !== 'adv';
  for (const e of ev) {
    if (e.k === 'gain') { if (home) { const x = wide ? undefined : Scene.heroX() + 46, y = wide ? Scene.headY() + 14 : 62; Scene.pop('+' + e.exp, 'exp', x, y, 'exp'); setTimeout(() => Scene.pop('+' + e.gold, 'gold', x, y - (wide ? 18 : 14), 'coin'), 160); } setTimeout(sfx.coin, 130); }
    if (e.k === 'raid' && home) { hitn = true; if (e.win) waiting = 0; queue(async gone => { await Scene.strike(0, { dmg: e.dmg, crit: e.crit, on: () => { if (gone()) return; (e.crit ? sfx.crit : sfx.hit)(); hold = false; if (!e.win) over(); } }); if (gone()) return; hold = false; if (e.win) await won(e, gone); }) || (hold = false, over()); }
    if (e.k === 'mp') Scene.pop('+' + e.n, 'mpc', wide ? undefined : Scene.heroX() + 46, wide ? Scene.headY() - 22 : 34, 'mana');
    if (e.k === 'heal') { sfx.heal(); Scene.self({ text: '+' + e.n, icon: 'heart' }); }
    if (e.k === 'buff') { sfx.magic(); Scene.self({ tone: 'light' }); toast({ exp: '다음 퀘스트 3개의 경험치가 2배예요', gold: '다음 퀘스트 3개의 골드와 알 확률이 2배예요', will: '오늘 밤 기한을 넘긴 퀘스트의 피해를 막아 줘요' }[e.id]); }
    if (e.k === 'item') setTimeout(() => { if (now !== era) return; sfx.item(); toast(`${josa(D.items[e.id].n, '을', '를')} 얻었어요`, '펫 보기', () => go('pet'), e.id); }, 520);
    if (e.k === 'gem') setTimeout(() => { if (now !== era) return; sfx.item(); toast('보석을 발견했어요!', null, null, 'gem'); }, 700);
    if (e.k === 'hurt' && home) { sfx.ouch(); Scene.hurt('−' + e.n); }
    if (e.k === 'level') queue(gone => up(e, gone));
    if (e.k === 'fall') queue(gone => fell(e, false, gone));
  }
  if (home && !hitn && ev.some(e => e.k === 'gain') && !ev.some(e => e.k === 'level') && !o.calm) queue(() => Scene.joy());
}
async function up(e, gone) { sfx.level(); Scene.glow(Scene.heroX(), '#ffe07a', 70); Scene.spark(Scene.heroX(), 40, 46, ['#ffe07a', '#ffffff', '#58d982']); Scene.pop('레벨 ' + e.lv, 'lvup', undefined, Scene.headY() + 20); await Scene.joy(); if (gone()) return; toast(`레벨 ${e.lv}! HP를 모두 회복하고 모든 능력치가 1 올랐어요${e.point ? '. 투자할 포인트도 받았어요' : ''}`, e.point ? '투자하기' : null, () => go('hero'), 'exp'); if (e.gems) toast(`레벨 ${e.lv} 달성 선물로 보석 ${e.gems}개를 받았어요`, null, null, 'gem'); if (e.cls) { await Scene.wait(500); if (!gone() && !dlg.open) classes(); } }
async function won(e, gone) { await Scene.die(0); if (gone()) return; sfx.level(); const w = e.win, d = D.raids[e.id]; await Scene.loot(['coin', 'gem', ...w.items], Scene.monX(0), 66); if (gone()) return; render(); sheet(`<div class="big"><div class="pic">${w.pet ? petPic(w.pet, 0, 3) : monPic(e.id, true, 0, 1.5)}</div><h2>${josa(d.n, '을', '를')} 물리쳤어요</h2>${w.pet ? `<p>${josa(D.pets[w.pet].n, '이', '가')} 따라오기로 했어요. 펫 도감에 등록됐어요.</p>` : ''}</div><ul><li class="rowx">${ic('coin', 2)}<span>골드</span><span class="txt">+${num(w.gold)}</span></li><li class="rowx">${ic('gem', 2)}<span>보석</span><span class="txt">+${w.gem}</span></li>${w.items.map(i => `<li class="rowx">${ic(i, 2)}<span>${D.items[i].n}</span><span class="txt">1개</span></li>`).join('')}</ul><div class="end"><button class="btn red" data-a="close">좋아요</button></div>`); }
function report(r) { // 하루가 지났을 때
  const hits = r.hits.filter(x => x.dmg), lost = hits.reduce((a, x) => a + x.dmg, 0) + r.raid; if (!lost && !r.gems) { if (r.streakNow > r.streak) toast(`새로운 하루예요. ${r.streakNow}일째 퀘스트를 놓치지 않았어요`, null, null, 'exp'); return; }
  sheet(`<h2>${r.days > 1 ? r.days + '일이 지났어요' : '하루가 지났어요'}</h2>${lost ? `<p style="margin-bottom:8px">제때 끝내지 못한 퀘스트 때문에 HP가 ${num(lost)} 줄었어요.</p>` : '<p>놓친 퀘스트가 하나도 없어요.</p>'}<ul>${hits.slice(0, 8).map(x => `<li class="rowx">${ic(x.t === 'main' ? 'special' : 'order', 2)}<span>${esc(x.n)}${x.days > 1 ? ` <small class="mut">${x.days}일</small>` : ''}</span><span class="txt" style="color:var(--t4)">−${x.dmg}</span></li>`).join('')}${hits.length > 8 ? `<li class="rowx"><span></span><span>그 밖에 ${hits.length - 8}개</span></li>` : ''}${r.raid ? `<li class="rowx">${ic('s_crush', 2)}<span>${D.raids[r.raidId].n}의 공격</span><span class="txt" style="color:var(--t4)">−${r.raid}</span></li>` : ''}${r.mp ? `<li class="rowx">${ic('mana', 2)}<span>마나 회복</span><span class="txt">+${r.mp}</span></li>` : ''}${r.gems ? `<li class="rowx">${ic('gem', 2)}<span>7일 연속 완벽한 하루</span><span class="txt">+${r.gems}</span></li>` : ''}</ul>${r.fall ? '<div style="margin-top:20px">' + fellHtml(r.fall) + '</div>' : ''}<div class="end"><button class="btn red" data-a="close">오늘 시작하기</button></div>`); if (lost) sfx.ouch();
}
// 화면 바탕: 어두운 숲 바닥에 깔린 고사리와 잎
function dirt() {
  const w = 220, h = 260, c = document.createElement('canvas'), g = c.getContext('2d'), r = Lands.rnd(11); c.width = w; c.height = h; const dot = (x, y, a, d) => { g.globalAlpha = a; g.fillStyle = d ? '#000' : '#cfe8b0'; g.fillRect((((x | 0) % w) + w) % w, (((y | 0) % h) + h) % h, 1, 1); };
  for (let i = 0; i < 17; i++) { const x = r() * w, y = r() * h, L = 20 + r() * 20, q = -Math.PI / 2 + (r() - 0.5) * 2.4, b = (r() - 0.5) * 1.6, d = r() < 0.45, al = d ? 0.2 : 0.035 + r() * 0.03; for (let k = 0; k < L; k++) { const t = k / L, a = q + b * t, X = x + Math.cos(a) * k, Y = y + Math.sin(a) * k, n = Math.sin(Math.min(1, t * 1.3 + 0.12) * 3) * 7; dot(X, Y, al * 1.3, d); if (k % 3 === 0) for (const s of [-1, 1]) for (let j = 1; j < n; j++) { const u = a + s * 1.15; dot(X + Math.cos(u) * j, Y + Math.sin(u) * j, al, d); if (j < n * 0.6) dot(X + Math.cos(u) * j + 1, Y + Math.sin(u) * j, al, d); } } }
  for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, d = r() < 0.6; for (let k = 0; k < 3; k++) dot(x + k, y, d ? 0.16 : 0.04, d); } return `url(${c.toDataURL()})`;
}
let seal = ''; // 완수 도장: 글꼴이 준비되면 도트로 찍어 둔다
async function makeSeal() { const face = '800 34px "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'; try { await document.fonts.load(face, '완수'); } catch { /* 기본 글꼴 */ } const a = new Pixel.Art(44, 44), red = '#e0553a'; for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) { const dx = x - 21.5, dy = y - 21.5, r = Math.hypot(dx, dy), q = 19.4 + 1.3 * Math.cos(Math.atan2(dy, dx) * 12); if ((r <= q && r > q - 2.6) || (r <= 15.6 && r > 14.4)) a.set(x, y, red); } for (const [x, y] of [[9, 12], [30, 7], [14, 36], [25, 40], [5, 24]]) a.set(x, y, null); const c = a.canvas(3), g = c.getContext('2d'); g.font = face; g.fillStyle = red; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('완수', 66, 68); seal = c.toDataURL(); }

/* ---------- 할 일 ---------- */
const poor = (n, cur = 'gold') => { const h = S.hero, have = cur === 'gold' ? h.gold : h.gems; if (have >= n) return false; sfx.no(); toast(`${cur === 'gold' ? '골드가' : '보석이'} ${num(n - have)}${cur === 'gold' ? '' : '개'} 모자라요`, null, null, cur === 'gold' ? 'coin' : 'gem'); return true; };
const fighting = () => busy && (toast('이번 차례가 끝나면 할 수 있어요'), true);
const twice = b => { if (b.dataset.sure) return true; const was = b.innerHTML; b.dataset.sure = 1; b.textContent = '한 번 더 누르면 지워요'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.innerHTML = was; } }, 3000); return false; }; // 실수로 지우지 않게 두 번 묻는다
const bought = (id, n) => `${D.items[id].n} ${n}개를 샀어요. 이제 ${S.bag[id]}개 있어요`;
const pay = (n, cur, fn, msg, img) => { if (!can() || poor(n, cur)) return false; mutate(s => { s.hero[cur === 'gold' ? 'gold' : 'gems'] -= n; fn(s); }); sfx.buy(); if (msg) toast(typeof msg === 'function' ? msg() : msg, null, null, img); return true; };
const addQuest = (t, n, o = {}) => ({ id: G.uid(), t, n, d: t === 'main' ? 2 : 1, due: today, time: null, rep: null, memo: '', miss: 0, made: today, at: Date.now(), ...o });
function go(v) { shut(); if (busy) return v !== U.tab && toast('이번 차례가 끝나면 옮겨 갈 수 있어요'); TB.replaceChildren(); U.tab = v; U.magic = false; if (v === 'adv') U.msg = ''; render(true); if (v === 'adv' && S.adv.run && S.adv.run.i >= S.adv.run.mons.length) goal(); }
// 상점에서 그 물건이 있는 칸으로 바로 간다. 위쪽 그림이 채워지며 칸이 밀리는 동안 계속 맞추고, 손을 대면 멈춘다
function toItem(shop, id) {
  U.shop = shop; go('shop'); const find = () => main.querySelector(`[data-item="${id}"]`), end = performance.now() + 2500; let on = U.tab === 'shop'; const stop = () => { on = false; };
  for (const e of ['touchstart', 'wheel', 'keydown', 'mousedown']) addEventListener(e, stop, { once: true, passive: true });
  const fit = () => { const c = find(); if (!on || !c || U.tab !== 'shop') return; c.scrollIntoView({ block: 'center' }); if (performance.now() < end && main.querySelector('img[data-p]')) requestAnimationFrame(fit); }; fit();
  find()?.classList.add('here');
}
const A = {
  tab: b => go(b.dataset.v), col(b) { U.col = b.dataset.v; body(); }, close: shut, shop(b) { U.shop = b.dataset.v; body(); }, toGem() { U.shop = 'gem'; go('shop'); },
  sound() { if (can()) { mutate(s => { s.opts.sound = !s.opts.sound; }); sfx.coin(); if (dlg.open) settings(); } }, settings, classes, look() { const h = S.hero; U.look = { ...newLook(), name: h.name, sex: h.sex, hc: h.hc, skin: h.skin }; U.look.hairs[h.sex] = h.hair; sheet(`<form data-f="look"><h2>이름과 모습</h2><div class="big"><div class="pic" id="lookpic">${heroPic(cfgOf(S), 2)}</div></div>${lookForm()}${endBtns('저장')}</form>`); }, closet,
  addMore(b) { const t = b.dataset.t, n = U.qa[t].trim(); if (!can()) return; U.qa[t] = ''; body(); t === 'habit' ? habitForm(null, n) : t === 'reward' ? rewardForm(null, n) : questForm(null, t, n); },
  editQ(b) { const q = S.quests.find(x => x.id === b.dataset.id); if (q) questForm(q); }, editH(b) { habitForm(S.habits.find(x => x.id === b.dataset.id)); }, editR(b) { rewardForm(S.rewards.find(x => x.id === b.dataset.id)); },
  done(b) {
    const id = b.dataset.id, q = S.quests.find(x => x.id === id), card = b.closest('.q'); if (!q || !can() || card.classList.contains('done')) return; const name = q.n; hold = !!S.raid; const ev = mutate(s => G.complete(s, id, today), { quiet: true }), g = ev[0];
    sfx.stamp(); card.classList.add('done'); if (seal) card.insertAdjacentHTML('beforeend', `<img class="seal px" src="${seal}" alt="">`); void card.offsetWidth; card.classList.add('gone'); play(ev); nav(); toast(`${short(name)} 완수, 경험치 ${g.exp}, 골드 ${g.gold}`); clearTimeout(A.t); A.t = setTimeout(() => { if (dlg.open && U.form) U.stale = true; else body(); }, calm.matches ? 0 : 740);
  },
  delQ(b) { if (!twice(b)) return; const id = b.dataset.id; shut(); mutate(s => { s.quests = s.quests.filter(q => q.id !== id); }); toast('퀘스트를 지웠어요'); }, delH(b) { if (!twice(b)) return; const id = b.dataset.id; shut(); mutate(s => { s.habits = s.habits.filter(q => q.id !== id); }); toast('습관을 지웠어요'); }, delR(b) { if (!twice(b)) return; const id = b.dataset.id; shut(); mutate(s => { s.rewards = s.rewards.filter(q => q.id !== id); }); toast('보상을 지웠어요'); },
  habit(b) { if (!can()) return; const x = S.habits.find(h => h.id === b.dataset.id), ev = mutate(s => G.habit(s, x.id, today), { quiet: true }); body(); play(ev, { calm: true }); if (!ev.some(e => e.k === 'fall')) toast(`${short(x.n)}, HP ${ev[0].n} 감소`); },
  potion() { if (S.potionDay === today) return; pay(D.potionPrice(S.hero.lv), 'gold', s => { s.potionDay = today; G.give(s, 'potion'); }, () => bought('potion', 1), 'potion'); }, reward(b) { const r = S.rewards.find(x => x.id === b.dataset.id); pay(r.cost, 'gold', s => { s.rewards.find(x => x.id === r.id).count++; }, `${short(r.n)}, 마음껏 즐기세요`, 'chest'); },
  drink(b) { const id = b.dataset.id; if (!can() || busy || !G.has(S, id)) return; if (S.adv.run && U.tab === 'adv') return toast('전투 중에는 물약을 마실 수 없어요'); play(mutate(s => G.useItem(s, id))); },
  start, attack: () => turn(), magic() { U.magic = !U.magic; cmd(); }, cast: b => turn(b.dataset.k), retreat, flee() { shut(); mutate(s => G.retreat(s), { quiet: true }); U.msg = ''; landKey = ''; render(); toast('무사히 돌아왔어요. 전리품은 두고 왔어요'); }, again() { shut(); render(); setTimeout(start, 60); }, home: () => go('quest'),
  wear(b) { if (!can()) return; const { s: slot, k } = b.dataset, off = S.wear[slot] === k; if (off && slot === 'weapon') return; mutate(s => G.wear(s, slot, off ? null : k)); sfx.buy(); document.querySelector(`.wt[data-s="${slot}"][data-k="${k}"]`)?.focus({ preventScroll: true }); }, point(b) { if (can() && G.stats(S).free > 0) { mutate(s => { s.hero.alloc[b.dataset.k]++; if (b.dataset.k === 'con') s.hero.hp += 4; G.clampAll(s); }); sfx.tap(); toast(`${D.stats[b.dataset.k].n}에 1 투자했어요`); } },
  class(b) { const k = b.dataset.k; shut(); if (!can()) return; mutate(s => { G.setClass(s, k); }); sfx.level(); toast(`${josa(D.classes[k].n, '이', '가')} 되었어요. ${josa(G.gearName('weapon', D.classes[k].weapon, S.gear.weapon[D.classes[k].weapon].lv), '을', '를')} 받았어요`); Scene.self({ tone: 'light', pose: 'joy' }); },
  reclass() { sheet(`<h2>전직의 책을 쓸까요?</h2><p>직업을 다시 고르고, 투자한 능력치 포인트를 모두 돌려받아요. 지금 직업의 스킬은 잊어버려요.</p><div class="end"><button class="btn" data-a="close">취소</button><button class="btn red" data-a="reclassGo">책 펼치기</button></div>`); }, reclassGo() { shut(); mutate(s => { G.give(s, 'reset', -1); s.hero.alloc = { pow: 0, con: 0, int: 0, luk: 0 }; G.clampAll(s); }); classes(); },
  learn(b) { const k = b.dataset.k, q = D.skills[k]; if (!G.canLearn(S, k)) return; pay(q.cost, 'gold', s => s.skills.push(k), `${josa(q.n, '을', '를')} 배웠어요`, 's_star'); }, life(b) { const k = b.dataset.k; if (!can() || busy || !G.usable(S, k, today)) return; play(mutate(s => G.useLife(s, k, today))); },
  gear(b) {
    const { s: slot, k } = b.dataset, p = G.gearPrice(S, slot, k), lost = S.gear[slot][k]?.lost, was = S.gear[slot][k]?.lv || 0; if (!can() || poor(p)) return; mutate(s => G.buyGear(s, slot, k)); const g = S.gear[slot][k], name = G.gearLabel(slot, k, g.lv);
    if (!lost && slot === 'weapon' && G.evoOf(k, g.lv) > G.evoOf(k, was)) { // 진화
      const st = G.gearStat(slot, k), up = D.gear.slots.weapon.up, old = G.gearName(slot, k, was); TB.replaceChildren(); sfx.level(); sheet(`<div class="big evolve"><div class="pic"><span class="from">${gearPic(slot, k, was, 1)}</span><span class="to">${gearPic(slot, k, g.lv, 2)}</span></div><p>${josa(old, '이', '가')} 진화했어요</p><h2>${name}</h2><p>${D.stats[st].n} +${up(was)}에서 <b>+${up(g.lv)}</b>로 올랐어요.<br>강화는 처음부터 다시 시작해요.</p></div><div class="end"><button class="btn red" data-a="close">좋아요</button></div>`); return;
    }
    sfx.buy(); toast(`${name} ${lost ? '되찾았어요' : was ? '강화 성공' : '구매'}${S.wear[slot] === k ? '' : ', 캐릭터에서 갈아입을 수 있어요'}`);
  },
  evo(b) { sheet(evoRoad(b.dataset.k)); dlg.querySelector('.road .now')?.scrollIntoView({ block: 'center' }); dlg.scrollTop = 0; },
  item(b) { const id = b.dataset.id; pay(D.goldShop[id], 'gold', s => G.give(s, id), () => bought(id, 1), id); }, gemItem(b) { const id = b.dataset.id, f = D.items[id].food; pay(f ? D.gemShop.food : D.gemShop[id], 'gem', s => G.give(s, id, f ? D.gemShop.foodN : 1), () => bought(id, f ? D.gemShop.foodN : 1), id); },
  gemMount(b) { const id = b.dataset.id; if (pay(D.mounts[id], 'gem', s => { s.pets[id] = { ...(s.pets[id] || {}), g: 100, saddle: true }; s.pet = id; s.ride = true; }, `${josa(D.pets[id].n, '을', '를')} 타고 다녀요`, 'saddle')) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); },
  gemPet(b) { const id = b.dataset.id; pay(D.pets[id].gem, 'gem', s => { s.pets[id] = { g: 0 }; s.pet = id; s.ride = false; }, `${josa(D.pets[id].n, '을', '를')} 만났어요. 도감에 등록했어요`, 'tpet'); }, gemAv(b) { const k = b.dataset.k; pay(D.avatars[k].gem, 'gem', s => { s.avatars.push(k); s.hero.avatar = k; }, `${josa(D.avatars[k].n, '을', '를')} 입었어요`, 'gem'); }, gemBg(b) { const k = b.dataset.k; if (pay(D.bgs[k].gem, 'gem', s => { s.bgs.push(k); s.bg = k; }, `배경을 ${ro(D.bgs[k].n)} 바꿨어요`, 'gem')) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); },
  avatar(b) { const k = b.dataset.k, again = dlg.open; mutate(s => { s.hero.avatar = s.hero.avatar === k ? null : k; }); sfx.tap(); if (again) closet(); }, bg(b) { const again = dlg.open; mutate(s => { s.bg = b.dataset.k; }); sfx.tap(); if (again) closet(); },
  raids, raidInfo, raid(b) { const id = b.dataset.id, [p, c] = raidPrice(id); if (S.raid || !can() || poor(p, c)) return; shut(); mutate(s => { s.hero[c === 'gold' ? 'gold' : 'gems'] -= p; G.startRaid(s, id); }, { quiet: true }); U.tab = 'quest'; render(true); sfx.crit(); toast(`${josa(D.raids[id].n, '이', '가')} 나타났어요. 퀘스트를 완수해서 물리치세요`); }, dropRaid() { sheet(`<h2>의뢰를 포기할까요?</h2><p>${josa(D.raids[S.raid.id].n, '이', '가')} 떠나고, 의뢰서 값은 돌려받지 못해요.</p><div class="end"><button class="btn" data-a="close">계속하기</button><button class="btn red" data-a="dropRaidGo">포기하기</button></div>`); }, dropRaidGo() { shut(); mutate(s => { s.raid = null; }); },
  hatch(b) { if (!can()) return; const r = mutate(s => G.hatch(s, b.dataset.id)); if (!r) return; U.pet = r.id; body(); sfx.level(); const d = D.pets[r.id]; sheet(`<div class="big"><div class="pic">${petPic(r.id, 0, 4)}</div><h2>${r.twin ? `이미 친구인 ${d.n}예요` : `${josa(d.n, '이', '가')} 태어났어요`}</h2><p>${r.twin ? `알에 담긴 힘을 나눠 받아 ${josa(d.n, '이', '가')} ${D.twin}만큼 자랐어요.` : `펫 도감에 등록했어요. ${josa(D.items[d.like].n, '을', '를')} 주면 쑥쑥 자라요.`}</p><div class="end"><button class="btn red" data-a="close">반가워</button></div></div>`); },
  buyInc: () => toItem('gold', 'incub'), seePet(b) { U.pet = b.dataset.id; body(); if (!wide || innerWidth < 1100) main.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); },
  feed(b) { const { id, f } = b.dataset; if (!can()) return; const r = mutate(s => G.feed(s, id, f)); if (!r) return; sfx.item(); if (r.grew) { sheet(`<div class="big"><div class="pic">${petPic(id, r.grew, r.grew === 2 ? 1.75 : 3)}</div><h2>${josa(D.pets[id].n, '이', '가')} ${r.grew === 2 ? '다 자랐어요' : '쑥 자랐어요'}</h2><p>${r.grew === 2 ? '이제 안장만 있으면 타고 다닐 수 있어요.' : '계속 먹이를 주면 탈 수 있을 만큼 자라요.'}</p><div class="end"><button class="btn red" data-a="close">좋아요</button></div></div>`); sfx.level(); } else toast(r.like ? `가장 좋아하는 먹이예요! ${r.n}만큼 자랐어요` : `맛있게 먹고 ${r.n}만큼 자랐어요`, null, null, f); },
  walk(b) { const id = b.dataset.id; mutate(s => { if (s.pet === id && !s.ride) s.pet = null; else { s.pet = id; s.ride = false; } }); sfx.tap(); }, ride(b) { mutate(s => { if (s.pet === b.dataset.id && s.ride) s.ride = false; else { s.pet = b.dataset.id; s.ride = true; } }); sfx.tap(); }, saddle(b) { if (!G.has(S, 'saddle')) return toItem('gem', 'saddle'); mutate(s => { G.give(s, 'saddle', -1); s.pets[b.dataset.id].saddle = true; s.pet = b.dataset.id; s.ride = true; }); sfx.level(); toast('안장을 얹고 올라탔어요'); },
  install() { window.QuestWeb?.install(sheet, toast); }, // 깃허브 페이지에서 열었을 때만
  async backup() { const data = JSON.stringify({ app: 'quest', state: S }), name = `quest_${today}.json`, d = await Store.use('downloads'); try { if (d) await d.save({ filename: name, data }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name; a.click(); } } catch { toast('파일 저장을 취소했거나 만들지 못했어요'); } }, restore() { $('#restore').click(); },
  world() { if (fighting()) return; shut(); leave(); const to = Store.slot === 'test' ? 'main' : 'test'; S = null; sure = false; try { sessionStorage.setItem('quest:slot', to); } catch { /* 무시 */ } render(true); Store.load(to); },
  wipe() { sheet(`<h2>처음부터 다시 할까요?</h2><p>${Store.slot === 'test' ? '시험용 세계' : '내 세계'}의 캐릭터, 퀘스트, 습관, 보상이 모두 사라지고 되돌릴 수 없어요. 먼저 백업 파일을 저장해 두는 걸 권해요.</p><div class="end"><button class="btn" data-a="close">취소</button><button class="btn red" data-a="wipeGo">모두 지우기</button></div>`); }, wipeGo() { if (fighting()) return; shut(); leave(); if (Store.slot === 'test') { const r = S.rev; S = testWorld(); S.rev = r + 1; Store.save(S); render(true); toast('시험용 세계를 새로 만들었어요'); return; } A.rev = S.rev + 1; S = null; Store.save({ v: 1, rev: A.rev, gone: true }); U.look = newLook(); render(true); }, // 지웠다는 표시를 바로 남겨서, 새 캐릭터를 만들기 전에 다시 열어도 지난 기록이 돌아오지 않는다
  nextDay() { const t = G.addDays(S.day, 1); mutate(s => { s.skip = (s.skip || 0) + 1; }, { quiet: true }); tick(); void t; }, plusLv() { play(mutate(s => { const ev = []; G.gainExp(s, D.need(s.hero.lv) - s.hero.exp, ev); return ev; })); }, plusGold() { mutate(s => { s.hero.gold += 1000; s.hero.gems += 20; }); sfx.coin(); },
  alarmDone(b) { $('#alarm').hidden = true; const c = document.querySelector(`.stamp[data-id="${CSS.escape(b.dataset.id)}"]`); if (c && U.tab === 'quest') c.click(); else { const q = S.quests.find(x => x.id === b.dataset.id); if (q) { hold = !!S.raid && U.tab !== 'adv'; const ev = mutate(s => G.complete(s, q.id, today), { quiet: true }); body(); play(ev); toast(`${short(q.n)} 완수`); } } }, alarmOff() { $('#alarm').hidden = true; },
};
const F = {
  add(f) { const t = f.dataset.t, n = f.n.value.trim(); if (!can()) return; if (t === 'habit' || t === 'reward') { U.qa[t] = ''; body(); return t === 'habit' ? habitForm(null, n) : rewardForm(null, n); } if (!n) return questForm(null, t); U.qa[t] = ''; const q = addQuest(t, n); mutate(s => s.quests.push(q)); sfx.tap(); $('#qa-' + t)?.focus(); toast('오늘까지로 적었어요', '자세히 정하기', () => { const x = S.quests.find(y => y.id === q.id); if (x) questForm(x); }); },
  saveQ(f) { const d = new FormData(f), n = d.get('n').trim(); if (!n || !can()) return; if (d.get('rep') === 'w' && !d.getAll('wd').length) { sfx.no(); return toast('반복할 요일을 하나 이상 골라 주세요'); } const r = d.get('rep'), rep = r === 'm' ? 'm' : r === 'w' ? d.getAll('wd').reduce((a, x) => a | (1 << +x), 0) || null : r ? +r : null; let due = d.get('due') || null; if (rep) due = G.firstDue(due || today, rep); const v = { n, t: d.get('t'), d: +d.get('d'), due, time: d.get('time') || null, rep, memo: d.get('memo').trim() }, id = f.dataset.id; shut(); mutate(s => { const q = s.quests.find(x => x.id === id); if (q) { if (q.due !== v.due || q.rep !== v.rep) q.miss = 0; Object.assign(q, v); } else s.quests.push(addQuest(v.t, v.n, v)); }); if (!wide) { U.col = v.t; body(); } sfx.tap(); },
  saveH(f) { const d = new FormData(f), n = d.get('n').trim(); if (!n || !can()) return; const v = { n, d: +d.get('d') }, id = f.dataset.id; shut(); mutate(s => { const q = s.habits.find(x => x.id === id); if (q) Object.assign(q, v); else s.habits.push({ id: G.uid(), down: 0, day: null, ...v }); }); sfx.tap(); },
  saveR(f) { const d = new FormData(f), n = d.get('n').trim(), cost = Math.max(1, Math.min(99999, Math.round(+d.get('cost')) || 1)); if (!n || !can()) return; const id = f.dataset.id; shut(); mutate(s => { const q = s.rewards.find(x => x.id === id); if (q) Object.assign(q, { n, cost }); else s.rewards.push({ id: G.uid(), n, cost, count: 0 }); }); sfx.tap(); },
  look() { const l = U.look; shut(); mutate(s => Object.assign(s.hero, { sex: l.sex, hair: l.hairs[l.sex], hc: l.hc, skin: l.skin, name: l.name.trim() || '모험가' })); },
  create() { if (!sure) return toast(note || '저장소를 준비하고 있어요. 잠시 뒤 다시 눌러 주세요'); const l = U.look; S = G.create({ name: l.name.trim() || '모험가', sex: l.sex, hair: l.hairs[l.sex], hc: l.hc, skin: l.skin }, G.todayOf(new Date(), 0)); S.rev = (A.rev || 0) + 1; today = S.day; Store.save(S); render(true); sfx.level(); setTimeout(() => Scene.say('첫 퀘스트를 적어 볼까?', 5200), 500); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b); });
document.addEventListener('submit', e => { e.preventDefault(); F[e.target.dataset.f]?.(e.target); });
document.addEventListener('input', e => { const t = e.target; if (t.id?.startsWith('qa-')) U.qa[t.id.slice(3)] = t.value; if (t.id === 'f-name') U.look.name = t.value; });
document.addEventListener('change', e => {
  const t = e.target; if (t.name === 'w') $('#f-due').value = t.value; if (t.id === 'f-due') for (const r of dlg.querySelectorAll('[name=w]')) r.checked = r.value === t.value; if (t.name === 't') dlg.querySelectorAll('[name=d]').forEach((r, i) => { r.parentElement.querySelector('small').innerHTML = diffNote(t.value, i); }); if (t.name === 'rep') $('#f-wd').hidden = t.value !== 'w';
  if (['sex', 'hair', 'hc', 'skin'].includes(t.name) && U.look) { reLook(t.name, t.value); sfx.tap(); }
  if (t.id === 'f-start' && can()) { mutate(s => { s.opts.start = +t.value; }); tick(); } });
document.addEventListener('toggle', e => { if (e.target.dataset?.fold) U.open[e.target.dataset.fold] = e.target.open; }, true);
document.addEventListener('keydown', e => { if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || dlg.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || U.tab !== 'adv' || !S?.adv.run || busy) return; const b = $('#acts')?.querySelectorAll('button')[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } });
$('#restore').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const j = JSON.parse(await f.text()), s = j.state; if (j.app !== 'quest' || !s?.hero || !Array.isArray(s.quests)) throw 0; if (!sure) return can(); const v = fix(s), rev = Math.max(S?.rev || 0, A.rev || 0, v.rev || 0) + 1; sheet(`<h2>백업을 불러올까요?</h2><p>${esc(v.hero.name)}, 레벨 ${+v.hero.lv}의 기록으로 ${S ? '지금 기록을 바꿔요' : '시작해요'}.</p><div class="end"><button class="btn" data-a="close">취소</button><button class="btn red" id="go">불러오기</button></div>`); $('#go').onclick = () => { if (fighting()) return; shut(); leave(); S = v; S.rev = rev; Store.save(S); tick(); render(true); toast('백업을 불러왔어요'); }; } catch { toast('Quest에서 만든 백업 파일이 아니에요'); } });

/* ---------- 그리기 ---------- */
const testBar = () => (Store.slot === 'test' ? `<div class="world win"><p><b>시험용 세계</b>예요. 여기서 하는 일은 내 기록에 남지 않아요.</p><button class="btn s" data-a="nextDay">하루 넘기기</button><button class="btn s" data-a="plusLv">레벨 +1</button><button class="btn s" data-a="plusGold">골드와 보석</button><button class="btn s" data-a="world">나가기</button></div>` : '');
function body() { if (!S) return; const id = document.activeElement?.id, inp = id?.startsWith('qa-') ? document.activeElement : null, a = inp?.selectionStart; main.innerHTML = (note ? `<div class="world win" role="alert"><p>${esc(note)}</p></div>` : '') + testBar() + T[U.tab](); if (inp) { const n = document.getElementById(id); n?.focus({ preventScroll: true }); n?.setSelectionRange?.(a, a); } nav(); }
function render(top) {
  if (!S) { $('#nav').hidden = true; if (sure) { U.look ??= newLook(); main.innerHTML = createHtml(); } else main.innerHTML = `<p class="load">${esc(note || '세계를 불러오는 중이에요')}</p>`; head(); scene(); if (top) scrollTo(0, 0); return; }
  scene(); head(); body(); if (top) scrollTo(0, 0);
}
/* ---------- 시간 ---------- */
const clockDay = () => { let d = G.todayOf(new Date(), S.opts.start); if (S.skip) d = G.addDays(d, S.skip); return d; };
function tick() { if (!S || !sure || busy) return; const d = clockDay(); today = d < S.day ? S.day : d; if (today > S.day) { const r = mutate(s => G.rollover(s, today), { quiet: true }); render(); if (r) report(r); } remind(); }
const rung = new Set(); try { for (const k of (sessionStorage.getItem('quest:rung') || '').split(',')) rung.add(k); } catch { /* 무시 */ }
function remind() { // 알림 시간이 되면 화면 위에 띄운다 (페이지가 열려 있을 때만)
  if (S.skip) return; const now = mins(nowHM()), q = S.quests.find(x => x.time && x.due === today && mins(x.time) <= now && !rung.has(x.id + today)); if (!q) return; rung.add(q.id + today); try { sessionStorage.setItem('quest:rung', [...rung].slice(-40).join()); } catch { /* 무시 */ } if (now - mins(q.time) > 30) return remind();
  const a = $('#alarm'); a.className = 'win'; a.hidden = false; a.innerHTML = `${ic(q.t === 'main' ? 'special' : 'order', 2)}<div><b>${esc(q.n)}</b><br><span class="mut sm">${clock(q.time)}, 지금 할 시간이에요</span></div><div class="row"><button class="btn s red" data-a="alarmDone" data-id="${esc(q.id)}">완수</button><button class="btn s" data-a="alarmOff">나중에</button></div>`; sfx.bell(); if (U.tab !== 'adv') Scene.say(short(q.n, wide ? 20 : 12));
}

/* ---------- 저장된 것 읽기 ---------- */
function fix(s) { const b = G.create({}, s.day || G.todayOf()); for (const k in b) if (s[k] === undefined) s[k] = b[k]; for (const k of ['hero', 'opts', 'buff', 'adv', 'gear', 'wear']) for (const j in b[k]) if (s[k][j] === undefined) s[k][j] = b[k][j]; const h = s.hero; s.avatars = s.avatars.filter(k => D.avatars[k]); if (!D.avatars[h.avatar]) h.avatar = null; if (!Hero.STYLES[h.hair]) h.hair = 0; if (!Hero.HAIR[h.hc]) h.hc = 0; if (!Hero.SKIN[h.skin]) h.skin = 1; if (h.sex !== 'f') h.sex = 'm'; h.exp = Math.min(h.exp, D.need(h.lv) - 1);
  const good = s.habits.filter(b => b.neg === false); if (good.length) s.oldHabits = [...(s.oldHabits || []), ...good.map(({ id, n, d }) => ({ id, n, d }))]; // 좋은 습관은 이제 쓰지 않는다. 적어 둔 이름만 따로 남긴다
  s.habits = s.habits.filter(b => b.neg !== false).map(({ id, n, d, down, day }) => ({ id, n, d, down: down || 0, day: day || null })); return s; }
function testWorld() {
  const d = G.todayOf(), s = G.create({ name: '시험이', sex: 'f', hair: 3, hc: 4, skin: 1 }, d), q = (t, n, x) => s.quests.push(addQuest2(d, t, n, x)); s.hero.lv = 10; s.hero.top = 10; s.hero.gold = 8000; s.hero.gems = 120; s.adv.stage = 9; Object.assign(s.bag, { potion: 3, incub: 3, egg_wind: 1, egg_sand: 1, egg_star: 1, fish: 6, fruit: 8, honey: 6, jelly: 4 }); s.pets.cat = { g: 90 }; s.pet = 'cat'; s.gear.weapon.club.lv = 6; s.gear.head.pow = { lv: 5 }; s.gear.head.int = { lv: 2 }; s.wear.head = 'pow'; s.gear.body.con = { lv: 3 }; s.gear.body.luk = { lv: 1 }; s.wear.body = 'con'; s.gear.foot.luk = { lv: 2 }; s.wear.foot = 'luk';
  q('main', '기획서 초안 보내기', { d: 3, due: d, time: '15:00' }); q('main', '병원 예약하기', { d: 2, due: G.addDays(d, -1), miss: 1 }); q('main', '이번 달 정산', { d: 3, due: G.addDays(d, 2) }); q('sub', '물 2리터 마시기', { d: 0, rep: 127 }); q('sub', '책상 정리', { d: 1 }); q('sub', '도서관 책 반납', { d: 1, due: G.addDays(d, -3), miss: 3 }); q('sub', '화분에 물 주기', { d: 0, due: G.addDays(d, 1), rep: 'm' }); s.habits.push({ id: 'h1', n: '늦잠 자기', d: 1, down: 0, day: null }, { id: 'h2', n: '야식 먹기', d: 2, down: 0, day: null }); s.rewards.push({ id: 'r1', n: '게임 1시간', cost: 60, count: 0 }, { id: 'r2', n: '배달 음식', cost: 250, count: 0 }); s.hero.hp = G.stats(s).maxHp; return s;
}
const addQuest2 = (d, t, n, x) => ({ id: G.uid() + Math.random().toString(36).slice(2, 5), t, n, d: 1, due: d, time: null, rep: null, memo: '', miss: 0, made: d, at: Date.now(), ...x });
function onState(v, ok) {
  if (v?.gone) { // 처음부터 시작하려고 지운 기록
    if (!ok) return; if (S && busy) return void setTimeout(() => onState(v, ok), 500); if (S && S.rev > v.rev) return; A.rev = v.rev; v = null; if (S) { shut(); leave(); }
  }
  if (ok) sure = true; if (v) { const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName) && document.activeElement.value; S = fix(v); today = S.day; if (busy) return; if (ok) tick(); if (typing && !U.first) { head(); return; } U.first = false; render(); if (ok && U.back) reopen(); return; }
  if (!ok) return; if (Store.slot === 'test') { S = testWorld(); S.rev = 1; Store.save(S); tick(); render(true); return; } S = null; render();
}
function onNote(n, dead) { if (note === n) return; note = n; if (dead) sure = false; if (S) { if (n) toast(n); body(); } else render(); }

/* ---------- 시작 ---------- */
Scene.mount($('#cv'), $('#fx'), soil); document.documentElement.style.setProperty('--dirt', dirt()); U.first = true; render(); makeSeal();
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const w = wide; layout(); if (document.body.classList.contains('kb')) { document.activeElement.scrollIntoView({ block: 'center' }); return; } if (w !== wide) { $('#hud').dataset.k = ''; render(); } else { scene(); over(); } }, 80); });
let hid = 0; document.addEventListener('visibilitychange', async () => { if (document.hidden) { hid = Date.now(); return; } if (Date.now() - hid > 60000) await Store.fresh(); tick(); }); setInterval(tick, 20000);
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ tab: U.tab, col: U.col, shop: U.shop, qa: U.qa, look: U.look, form: dlg.open && U.form ? { ...U.form, v: [...new FormData(dlg.querySelector('form') || undefined)] } : null }));
function reopen() { // 새 버전이 올라와 화면이 바뀌어도 적던 내용을 되살린다
  const f = U.back; U.back = null; if (!f?.v || !S) return; if (f.k === 'quest') questForm(S.quests.find(q => q.id === f.id) || null, f.t || 'main'); else if (f.k === 'habit') habitForm(S.habits.find(q => q.id === f.id) || null); else rewardForm(S.rewards.find(q => q.id === f.id) || null);
  const days = f.v.filter(([n]) => n === 'wd').map(x => x[1]); for (const e of dlg.querySelectorAll('input,textarea')) { const v = f.v.find(([n]) => n === e.name)?.[1]; if (e.type === 'checkbox') e.checked = days.includes(e.value); else if (e.type === 'radio') e.checked = v === e.value; else if (v !== undefined) e.value = v; } const w = $('#f-wd'); if (w) w.hidden = f.v.find(([n]) => n === 'rep')?.[1] !== 'w';
}
const boot = d => { if (d?.tab) { U.tab = d.tab; U.col = d.col || 'main'; U.shop = d.shop || 'gold'; U.qa = { ...U.qa, ...d.qa }; if (d.look) U.look = d.look.hairs ? d.look : { ...newLook(), name: d.look.name || '' }; U.back = d.form; } };
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
let first = 'main'; try { first = sessionStorage.getItem('quest:slot') || 'main'; } catch { /* 무시 */ }
Store.open(onState, onNote).then(() => Store.load(first));
if (window.QUEST_TEST) window.QuestDebug = { get S() { return S; }, set S(v) { S = v; }, render, A, U, turn, tick };
}
