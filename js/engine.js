/* 규칙: 상태 하나(s)를 받아 바꾸고, 화면이 보여 줄 일(이벤트)을 돌려준다. 화면이나 저장소는 모른다. */
(function (root) {
'use strict';
const D = root.D || require('./data.js');
const STATS = ['pow', 'con', 'int', 'luk'];

/* ---------- 날짜 ---------- */
const p2 = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5); // a 에서 b 까지 며칠
const todayOf = (now = new Date(), start = 0) => { const d = new Date(now); d.setHours(d.getHours() - start); return iso(d); };

/* ---------- 주사위: 다시 열어도 이어지게 상태 안에 둔다 ---------- */
function rand(s) { s.seed = (s.seed + 0x6d2b79f5) | 0; let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pickW = (s, list) => { let r = rand(s) * list.reduce((a, b) => a + b[1], 0); for (const [k, w] of list) if ((r -= w) < 0) return k; return list[0][0]; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- 새 게임 ---------- */
function create(look, day) {
  const s = { v: 1, rev: 0, seed: (Math.random() * 2 ** 31) | 0, made: day, day, hero: { name: '모험가', sex: 'm', skin: 1, hair: 0, hc: 0, avatar: null, ...look, lv: 1, exp: 0, hp: 1, mp: 0, gold: 0, gems: 0, cls: null, alloc: { pow: 0, con: 0, int: 0, luk: 0 }, top: 1 },
    gear: { weapon: { club: { lv: 0 } }, head: {}, body: {}, foot: {} }, wear: { weapon: 'club', head: null, body: null, foot: null }, skills: [], bag: { potion: 1 }, pets: {}, pet: null, ride: false, bg: 'home', bgs: ['home'], avatars: [],
    quests: [], habits: [], rewards: [], done: [], log: {}, potionDay: null, adv: { stage: 1, run: null }, raid: null, raids: {}, buff: { exp: 0, gold: 0, will: null }, used: {}, streak: 0, opts: { sound: true, start: 0 } };
  s.hero.hp = stats(s).maxHp; return s;
}

/* ---------- 능력치 ---------- */
const gearOf = (s, slot) => { const k = s.wear[slot], g = k && s.gear[slot][k]; return g && !g.lost ? { kind: k, ...g } : null; };
const gearStat = (slot, kind) => (slot === 'weapon' ? D.gear.weapon[kind][1] : kind);
function stats(s) {
  const h = s.hero, o = { base: h.lv, gear: { pow: 0, con: 0, int: 0, luk: 0 } };
  for (const slot in D.gear.slots) { const g = gearOf(s, slot); if (g && (g.lv > 0 || slot === 'weapon')) o.gear[gearStat(slot, g.kind)] += D.gear.slots[slot].up(g.lv); }
  for (const k of STATS) o[k] = h.lv + h.alloc[k] + o.gear[k];
  // 지팡이, 단검, 홀을 들어도 파워가 바닥은 아니게: 무기 수치의 절반은 파워로도 친다
  const w = gearOf(s, 'weapon'), half = w && gearStat('weapon', w.kind) !== 'pow' ? Math.round(D.gear.slots.weapon.up(w.lv) / 2) : 0;
  o.pow += half; o.gear.pow += half;
  o.maxHp = D.hp(o.con); o.maxMp = h.cls ? D.mp(o.int) : 0; o.regen = D.regen(o.int); o.atk = D.atk(o.pow); o.guard = D.guard(o.con); o.crit = D.crit(o.luk);
  o.free = Math.max(0, h.lv - D.classLv) - STATS.reduce((a, k) => a + h.alloc[k], 0); return o;
}
const clampAll = s => { const t = stats(s), h = s.hero; h.hp = Math.max(0, Math.min(t.maxHp, h.hp)); h.mp = Math.max(0, Math.min(t.maxMp, h.mp)); };
const give = (s, id, n = 1) => { s.bag[id] = (s.bag[id] || 0) + n; if (s.bag[id] <= 0) delete s.bag[id]; };
const has = (s, id) => s.bag[id] || 0;
const logOf = (s, day) => (s.log[day] ??= { q: 0, exp: 0, gold: 0 });

/* ---------- 경험치와 레벨 ---------- */
function gainExp(s, n, ev) {
  const h = s.hero; h.exp += n;
  while (h.exp >= D.need(h.lv)) {
    h.exp -= D.need(h.lv); h.lv++; const e = { k: 'level', lv: h.lv };
    if (h.lv > h.top) { h.top = h.lv; if (h.lv % D.gemEvery === 0) { h.gems += D.gemLv; e.gems = D.gemLv; } }
    if (h.lv === D.classLv && !h.cls) e.cls = true; if (h.lv > D.classLv) e.point = true;
    h.hp = stats(s).maxHp; if (h.cls) h.mp = stats(s).maxMp; ev.push(e); // 레벨이 오르면 HP를 모두 회복한다
  }
}
// 레벨이 떨어진 만큼 투자한 포인트도 돌아간다
function trim(s) { const h = s.hero; let over = STATS.reduce((a, k) => a + h.alloc[k], 0) - Math.max(0, h.lv - D.classLv); while (over-- > 0) { const k = STATS.reduce((a, b) => (h.alloc[b] > h.alloc[a] ? b : a)); h.alloc[k]--; } }
// HP가 0이 되면: 레벨이 하나 떨어지고, 골드를 모두 잃고, 장비 하나를 잃는다
function fall(s) {
  const h = s.hero, e = { k: 'fall', from: h.lv, gold: h.gold, gear: null };
  h.lv = Math.max(1, h.lv - 1); h.exp = 0; h.gold = 0; e.lv = h.lv;
  const own = []; for (const slot in s.gear) for (const kind in s.gear[slot]) { const g = s.gear[slot][kind]; if (g.lv > 0 && !g.lost && kind !== 'club') own.push([slot, kind, s.wear[slot] === kind]); }
  const worn = own.filter(x => x[2]), pool = worn.length ? worn : own;
  if (pool.length) { const [slot, kind] = pool[Math.floor(rand(s) * pool.length)]; s.gear[slot][kind].lost = true; if (s.wear[slot] === kind) s.wear[slot] = slot === 'weapon' ? 'club' : null; e.gear = { slot, kind, lv: s.gear[slot][kind].lv }; }
  trim(s); for (const x of s.done) x.void = true; s.adv.run = null; // 쓰러지면서 이미 잃은 경험치와 골드는, 완수를 되돌려도 또 잃지 않는다
  h.hp = stats(s).maxHp; h.mp = Math.min(h.mp, stats(s).maxMp); return e;
}
function hurt(s, n, ev) { const h = s.hero; h.hp = Math.max(0, h.hp - n); if (h.hp <= 0) { ev.push(fall(s)); return true; } return false; }

// 완수하면 받을 보상: 난이도와 종류로만 정해진다. 마감은 상관없다
function preview(s, q) {
  const d = D.diff[q.d], t = stats(s), m = q.t === 'main' ? D.mainBonus : 1, had = q.back || {}; // back: 되돌렸을 때 이미 써 버려서 돌려받지 못한 몫은 다시 주지 않는다
  return { exp: Math.max(0, Math.round(d.exp * m * (1 + D.expUp(t.int)) * (s.buff.exp > 0 ? 2 : 1)) - (had.exp || 0)), gold: Math.max(0, Math.round(d.gold * m * (1 + D.goldUp(t.luk)) * (s.buff.gold > 0 ? 2 : 1)) - (had.gold || 0)) };
}

/* ---------- 토벌 보스 ---------- */
const raidMax = (s, id) => Math.round(D.raids[id].hits * stats(s).atk * 0.95);
function hitRaid(s, mult, ev, was) { // was: 되돌렸던 퀘스트는 처음과 똑같은 피해를 준다
  if (!s.raid) return; const t = stats(s), crit = was ? was.crit : rand(s) < t.crit, dmg = was ? was.dmg : Math.max(1, Math.round(t.atk * mult * (0.9 + rand(s) * 0.2) * (crit ? D.critX : 1)));
  s.raid.hp = Math.max(0, s.raid.hp - dmg); const e = { k: 'raid', id: s.raid.id, dmg, crit };
  if (s.raid.hp <= 0) { const id = s.raid.id, w = D.raids[id].win; e.win = { gold: w.gold, gem: w.gem, items: [], pet: null }; s.hero.gold += w.gold; s.hero.gems += w.gem; for (let i = 0; i < (w.egg || 0); i++) { const egg = pickW(s, D.eggOdds); give(s, egg); e.win.items.push(egg); } if (w.pet) { if (s.pets[w.pet]) { s.pets[w.pet].g = Math.min(100, s.pets[w.pet].g + D.twin); e.win.twin = w.pet; } else { s.pets[w.pet] = { g: 0 }; s.pet ??= w.pet; e.win.pet = w.pet; } } s.raids[id] = (s.raids[id] || 0) + 1; s.raid = null; }
  ev.push(e);
}
const startRaid = (s, id) => { const max = raidMax(s, id); s.raid = { id, hp: max, max }; };

/* ---------- 퀘스트 완수 ---------- */
function complete(s, id, today, at = Date.now()) {
  const i = s.quests.findIndex(q => q.id === id); if (i < 0) return []; const q = s.quests[i], d = D.diff[q.d], ev = [], h = s.hero, r = preview(s, q), t = stats(s), lucky = s.buff.gold > 0 ? 2 : 1, b = q.back;
  const u = { q: { ...q }, hp: h.hp, mp: h.mp }; if (s.raid && !b?.nohit) u.raid = { id: s.raid.id, hp: s.raid.hp, n: s.raids[s.raid.id] || 0 }; // u: 나중에 되돌릴 때 쓸 기록
  h.gold += r.gold; const l = logOf(s, today); l.q++; l.exp += r.exp; l.gold += r.gold; ev.push({ k: 'gain', exp: r.exp, gold: r.gold });
  if (s.buff.exp > 0) { s.buff.exp--; u.bx = 1; } if (s.buff.gold > 0) { s.buff.gold--; u.bg = 1; }
  if (h.cls) { const n = Math.min(d.mp - (b?.mp || 0), t.maxMp - h.mp); if (n > 0) { h.mp += n; ev.push({ k: 'mp', n }); } }
  // 한 번 되돌린 퀘스트는 주사위를 다시 굴리지 않고, 되돌릴 때 내놓은 것만 다시 받는다
  const egg = b ? b.egg : rand(s) < d.egg * (q.t === 'main' ? 1.3 : 1) * (1 + D.dropUp(t.luk)) * lucky ? pickW(s, D.eggOdds) : null, gem = b ? b.gem : q.t === 'main' && q.d === 3 && rand(s) < D.gemLucky * (1 + D.dropUp(t.luk));
  if (egg) { give(s, egg); u.egg = egg; ev.push({ k: 'item', id: egg }); } if (gem) { h.gems++; u.gem = 1; ev.push({ k: 'gem', n: 1 }); }
  if (!b?.nohit) hitRaid(s, d.hit * (q.t === 'main' ? 1.3 : 1), ev, b?.hit); gainExp(s, r.exp, ev); if (b?.hp) h.hp = Math.max(u.hp, h.hp - b.hp);
  u.hp = h.hp - u.hp; u.mp = h.mp - u.mp; if (u.raid) { const e = ev.find(x => x.k === 'raid'); u.raid.hp -= s.raid ? s.raid.hp : 0; u.raid.hit = { dmg: e.dmg, crit: e.crit }; }
  s.quests.splice(i, 1); s.done.unshift({ id: q.id, n: q.n, t: q.t, d: q.d, day: today, at, exp: r.exp, gold: r.gold, u }); s.done.length = Math.min(s.done.length, 200); for (const x of s.done.slice(60)) delete x.u;
  return ev;
}
// 완수를 되돌린다: 퀘스트를 다시 꺼내고, 그때 받은 것을 돌려놓는다. 이미 써 버린 것은 back 에 적어 두었다가 다시 완수할 때 그만큼 빼고 준다
function undo(s, id, at, today) {
  const i = s.done.findIndex(x => x.id === id && x.at === at); if (i < 0) return null; const [x] = s.done.splice(i, 1), u = x.u || {}, h = s.hero, old = u.q?.back || {}, lv = h.lv;
  const gold = x.void ? 0 : Math.min(h.gold, x.gold), exp = x.void ? 0 : Math.min(x.exp, total(h)), back = { exp: (old.exp || 0) + x.exp - exp, gold: (old.gold || 0) + x.gold - gold, egg: null, gem: 0, hp: old.hp || 0, mp: old.mp || 0, nohit: !!old.nohit || !x.u };
  h.gold -= gold; h.exp -= exp; while (h.exp < 0) { h.lv--; h.exp += D.need(h.lv); } trim(s);
  if (u.egg && has(s, u.egg)) { give(s, u.egg, -1); back.egg = u.egg; } if (u.gem && h.gems > 0) { h.gems--; back.gem = 1; }
  if (u.bx) s.buff.exp++; if (u.bg) s.buff.gold++;
  if (u.raid) { back.hit = u.raid.hit; if (s.raid?.id === u.raid.id && (s.raids[u.raid.id] || 0) === u.raid.n) s.raid.hp = Math.min(s.raid.max, s.raid.hp + u.raid.hp); else back.nohit = true; } // 이미 물리친 보스는 되살리지 않는다
  if (!x.void) { const hp = Math.min(Math.max(0, u.hp || 0), h.hp - 1), mp = Math.min(Math.max(0, u.mp || 0), h.mp); back.hp += Math.max(0, u.hp || 0) - hp; back.mp += Math.max(0, u.mp || 0) - mp; h.hp -= hp; h.mp -= mp; } clampAll(s);
  const l = s.log[x.day]; if (l) { l.q = Math.max(0, l.q - 1); l.exp = Math.max(0, l.exp - x.exp); l.gold = Math.max(0, l.gold - x.gold); }
  const q = u.q ? { ...u.q } : { id: x.id, t: x.t, n: x.n, d: x.d, due: addDays(today, 1), memo: '', miss: 0, made: x.day, at: x.at }; if (q.due && q.due < today && !q.miss) q.due = today; if (s.quests.some(y => y.id === q.id)) q.id = uid(); q.back = back; s.quests.push(q);
  return { q, exp, gold, egg: back.egg, gem: back.gem, lv: h.lv, from: lv };
}
const total = h => { let n = h.exp; for (let i = 1; i < h.lv; i++) n += D.need(i); return n; }; // 레벨 1부터 모은 경험치
/* ---------- 습관: 나쁜 습관만. 할 때마다 HP가 줄고, 안 하면 아무 일도 없다 ---------- */
function habit(s, id, today) {
  const b = s.habits.find(x => x.id === id), n = D.bad[b.d], ev = [{ k: 'hurt', n }];
  if (b.day !== today) { b.day = today; b.down = 0; } b.down++; hurt(s, n, ev); return ev;
}

/* ---------- 하루가 넘어갈 때 ---------- */
function rollover(s, today) {
  if (s.day >= today) return null;
  const rep = { days: 0, hits: {}, raid: 0, mp: 0, fall: null, streak: s.streak, gems: 0, from: s.day }; let D0 = s.day, guard = 0;
  if (diffDays(D0, today) > 30) D0 = addDays(today, -30);
  for (; D0 < today && guard < 40; D0 = addDays(D0, 1), guard++) {
    rep.days++; const t = stats(s), soft = s.buff.will && s.buff.will.day === D0 ? s.buff.will.x : 1, late = s.quests.filter(q => q.due && q.due <= D0);
    for (const q of late) {
      const n = Math.round(D.late[q.t][q.d] * soft), r = (rep.hits[q.id] ??= { n: q.n, t: q.t, dmg: 0, days: 0 });
      q.miss = (q.miss || 0) + 1;
      if (rep.fall) continue; r.dmg += n; r.days++; const ev = []; if (hurt(s, n, ev)) rep.fall = ev[0]; // 오래 비워도 한 번에 한 번만 쓰러진다
    }
    if (s.raid && late.length && !rep.fall) { const n = Math.round(Math.max(1, D.raidHurt(s.hero.lv) * late.length * t.guard) * soft); rep.raid += n; rep.raidId = s.raid.id; const ev = []; if (hurt(s, n, ev)) rep.fall = ev[0]; }
    if (late.length) s.streak = 0; else if (s.log[D0]?.q > 0) { s.streak++; if (s.streak % 7 === 0) { s.hero.gems += D.gemWeek; rep.gems += D.gemWeek; } }
    if (s.hero.cls) { const m = stats(s), n = Math.min(m.regen, m.maxMp - s.hero.mp); if (n > 0) { s.hero.mp += n; rep.mp += n; } }
    for (const b of s.habits) { b.down = 0; b.day = null; }
  }
  s.day = today; if (s.buff.will && s.buff.will.day < today) s.buff.will = null; rep.streakNow = s.streak;
  const keep = Object.keys(s.log).sort().slice(-120); s.log = Object.fromEntries(keep.map(k => [k, s.log[k]])); rep.hits = Object.values(rep.hits); return rep;
}

/* ---------- 장비 ---------- */
// 무기의 진화 단계와, 그 단계에서 강화한 횟수. 저장된 lv 는 처음부터 강화한 횟수를 모두 더한 값이다
const evoOf = (kind, lv) => Math.min(D.gear.weapon[kind][0].length - 1, Math.floor(lv / D.gear.evo));
const plusOf = (slot, kind, lv) => (slot === 'weapon' ? lv - evoOf(kind, lv) * D.gear.evo : lv);
const gearName = (slot, kind, lv = 0) => (slot === 'weapon' ? D.gear.weapon[kind][0][evoOf(kind, lv)] : D.gear[slot][kind]);
const gearLabel = (slot, kind, lv) => { const n = plusOf(slot, kind, lv); return gearName(slot, kind, lv) + (n ? ' +' + n : ''); };
const stepCost = (slot, lv) => { const [n, k] = D.gear.steady, b = D.gear.slots[slot].base, over = slot === 'weapon' ? Math.max(0, lv - n) : 0; return Math.round((b * D.gear.grow ** (lv - over) + over * k) / 5) * 5; }; // lv 에서 lv+1 로
const gearPrice = (s, slot, kind) => { const g = s.gear[slot][kind]; return g?.lost ? stepCost(slot, Math.max(0, g.lv - 1)) * D.gear.regain : stepCost(slot, g?.lv || 0); };
function buyGear(s, slot, kind) {
  const p = gearPrice(s, slot, kind), g = s.gear[slot][kind]; if (s.hero.gold < p) return false; s.hero.gold -= p; const before = stats(s).maxHp, fresh = !g || g.lost || g.lv === 0;
  if (g?.lost) delete g.lost; else s.gear[slot][kind] = { ...(g || {}), lv: (g?.lv || 0) + 1 };
  if (!s.wear[slot] || (fresh && slot === 'weapon')) s.wear[slot] = kind; s.hero.hp += Math.max(0, stats(s).maxHp - before); clampAll(s); return true;
}
// 갈아입거나 벗는다(null). 옷을 바꿔도 HP와 마나가 찬 정도는 그대로다
function wear(s, slot, kind) { const h = s.hero, a = stats(s), hp = h.hp / a.maxHp, mp = a.maxMp ? h.mp / a.maxMp : 0; s.wear[slot] = kind; const b = stats(s); h.hp = Math.max(1, Math.min(b.maxHp, Math.round(hp * b.maxHp))); h.mp = Math.min(b.maxMp, Math.round(mp * b.maxMp)); }
const weaponsFor = s => (s.hero.cls ? [D.classes[s.hero.cls].weapon] : ['club']);

/* ---------- 직업과 스킬 ---------- */
function setClass(s, c) { const h = s.hero, w = D.classes[c].weapon; h.cls = c; s.skills = s.skills.filter(k => D.skills[k].c === c); if (!s.gear.weapon[w]) s.gear.weapon[w] = { lv: Math.max(1, Math.floor((s.gear.weapon.club?.lv || 0) / 2)) }; if (!s.gear.weapon[w].lost) s.wear.weapon = w; else s.wear.weapon = 'club'; h.mp = stats(s).maxMp; clampAll(s); }
const canLearn = (s, k) => s.hero.cls === D.skills[k].c && s.hero.lv >= D.skills[k].lv && !s.skills.includes(k);
const usable = (s, k, today) => { const q = D.skills[k]; return s.skills.includes(k) && s.hero.mp >= q.mp && !(q.daily && s.used[k] === today); };
function useLife(s, k, today) { // 전투 밖에서 쓰는 스킬
  const q = D.skills[k], h = s.hero, t = stats(s), ev = []; h.mp -= q.mp; if (q.daily) s.used[k] = today;
  if (q.heal) { const n = Math.min(t.maxHp - h.hp, Math.round(t.maxHp * q.heal)); h.hp += n; ev.push({ k: 'heal', n }); }
  if (q.mana) { const n = Math.min(t.maxMp - h.mp, Math.round(t.maxMp * q.mana)); h.mp += n; ev.push({ k: 'mp', n }); }
  if (q.buff) { s.buff[q.buff[0]] += q.buff[1]; ev.push({ k: 'buff', id: q.buff[0] }); }
  if (q.will !== undefined) { s.buff.will = { day: today, x: q.will }; ev.push({ k: 'buff', id: 'will' }); }
  return ev;
}
function useItem(s, id) { const q = D.items[id], h = s.hero, t = stats(s), ev = []; if (!has(s, id)) return ev; give(s, id, -1); if (q.heal) { const n = Math.min(t.maxHp - h.hp, Math.round(t.maxHp * q.heal)); h.hp += n; ev.push({ k: 'heal', n }); } if (q.buff) { s.buff[q.buff[0]] += q.buff[1]; ev.push({ k: 'buff', id: q.buff[0] }); } return ev; }

/* ---------- 펫 ---------- */
const stageOf = g => (g >= D.grown[1] ? 2 : g >= D.grown[0] ? 1 : 0);
function hatch(s, egg) { // 아직 없는 펫이 더 잘 나온다. 이미 있는 펫이면 그만큼 자란다
  if (!has(s, egg) || !has(s, 'incub')) return null; give(s, egg, -1); give(s, 'incub', -1);
  const list = D.items[egg].egg, fresh = list.filter(k => !s.pets[k]), pool = fresh.length && rand(s) < 0.8 ? fresh : list, k = pool[Math.floor(rand(s) * pool.length)];
  if (s.pets[k]) { s.pets[k].g = Math.min(100, s.pets[k].g + D.twin); return { id: k, twin: true }; }
  s.pets[k] = { g: 0 }; s.pet ??= k; return { id: k };
}
function feed(s, pet, food) { const p = s.pets[pet]; if (!p || !has(s, food) || p.g >= 100) return null; give(s, food, -1); const a = stageOf(p.g), like = D.pets[pet].like === food, n = D.feed[like ? 1 : 0]; p.g = Math.min(100, p.g + n); return { n, like, grew: stageOf(p.g) > a ? stageOf(p.g) : 0 }; }

/* ---------- 모험 ---------- */
const regionOf = st => D.regions[Math.floor((st - 1) / 10) % D.regions.length];
const loopOf = st => Math.floor((st - 1) / (10 * D.regions.length));
const mini = seed => { const o = { seed }; return () => rand(o); };
function crew(st) { // 스테이지마다 늘 같은 몬스터 셋
  const r = regionOf(st), q = mini(st * 7919 + 13), L = loopOf(st), out = [];
  for (let i = 0; i < 3; i++) { const boss = i === 2 && st % 10 === 0, id = boss ? r.boss : r.mons[Math.floor(q() * r.mons.length)], m = D.mons[id], hp = Math.round(D.mon.hp(st) * m.hp * (boss ? D.mon.bossHp : 1)); out.push({ id, boss, tint: L % 3, n: (L ? '사나운 ' : '') + m.n, hp, max: hp, atk: D.mon.atk(st) * m.atk * (boss ? D.mon.bossAtk : 1) }); }
  return out;
}
const startRun = s => { s.adv.run = { stage: s.adv.stage, i: 0, mons: crew(s.adv.stage), loot: [], wall: null, stun: 0, turn: 0 }; return s.adv.run; };
const wallOf = r => (r.wall && r.wall[0] > 0 ? r.wall[1] : 1);
function act(s, skill) { // 내 차례 한 번: 행동 → (몬스터가 살아 있고 움직일 수 있으면) 몬스터의 공격
  const r = s.adv.run, m = r.mons[r.i], q = skill && D.skills[skill], t = stats(s), h = s.hero, ev = [], def = D.mons[m.id]; r.turn++;
  if (q) h.mp -= q.mp;
  if (q?.heal) { const n = Math.min(t.maxHp - h.hp, Math.round(t.maxHp * q.heal)); h.hp += n; ev.push({ k: 'heal', n, skill }); }
  else if (q?.wall && !q.x) ev.push({ k: 'wall', skill });
  else {
    const power = D.atk(q?.by ? t[q.by] : t.pow) * (q?.x || 1), hits = q?.hits || 1, dmg = [], crit = [], miss = !q && rand(s) < (def.eva || 0); let sum = 0;
    if (!miss) for (let i = 0; i < hits; i++) { const c = q?.sure || rand(s) < t.crit, n = Math.max(1, Math.round(power * (0.9 + rand(s) * 0.2) * (c ? D.critX : 1))); dmg.push(n); crit.push(c); sum += n; }
    m.hp = Math.max(0, m.hp - sum); ev.push({ k: 'hit', skill, dmg: hits > 1 ? dmg : dmg[0], crit: hits > 1 ? crit : !!crit[0], miss, sum });
    if (q?.rob) { const n = Math.round((8 + r.stage) * (0.8 + rand(s) * 0.4) * (1 + D.goldUp(t.luk) * 2)); h.gold += n; ev.push({ k: 'rob', n }); }
    if (q?.stun && m.hp > 0) r.stun = q.stun;
  }
  if (q?.wall) r.wall = [q.wall[0], q.wall[1]];
  if (m.hp <= 0) {
    const got = []; for (const [id, p] of def.drop) if (rand(s) < p * (1 + D.dropUp(t.luk))) got.push(id === 'pouch' ? { id, gold: Math.round(D.mon.pouch(r.stage) * (m.boss ? 4 : 1) * (0.8 + rand(s) * 0.4) * (1 + D.goldUp(t.luk))) } : { id });
    r.loot.push(...got); r.i++; r.stun = 0; ev.push({ k: 'die', got }); if (r.i >= r.mons.length) ev.push({ k: 'goal' }); return ev;
  }
  if (r.stun > 0) { r.stun--; ev.push({ k: 'frozen', left: r.stun }); }
  else { const big = rand(s) < D.mon.big, n = Math.max(1, Math.round(m.atk * (0.85 + rand(s) * 0.3) * (big ? D.mon.bigX : 1) * t.guard * wallOf(r))); ev.push({ k: 'bite', dmg: n, big }); hurt(s, n, ev); }
  if (r.wall && --r.wall[0] <= 0) r.wall = null; return ev;
}
function clear(s) { // 깃발에 닿으면 보상을 받는다
  const r = s.adv.run, o = { stage: r.stage, items: [], gold: 0, gems: 0 }; for (const g of r.loot) { if (g.id === 'pouch') o.gold += g.gold; else { give(s, g.id); const f = o.items.find(x => x.id === g.id); f ? f.n++ : o.items.push({ id: g.id, n: 1 }); } }
  s.hero.gold += o.gold; if (r.stage % 10 === 0) { s.hero.gems += D.gemStage; o.gems = D.gemStage; } s.adv.stage = r.stage + 1; s.adv.run = null; return o;
}
const retreat = s => { s.adv.run = null; };

const API = { D, STATS, iso, toDate, addDays, diffDays, todayOf, rand, uid, create, stats, gearOf, gearStat, gearName, gearLabel, evoOf, plusOf, gearPrice, stepCost, buyGear, wear, weaponsFor, clampAll, give, has, preview, complete, undo, habit, rollover, startRaid, raidMax, setClass, canLearn, usable, useLife, useItem, stageOf, hatch, feed, regionOf, loopOf, crew, startRun, act, clear, retreat, gainExp, fall, hurt, logOf };
root.Game = API;
if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
