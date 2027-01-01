/* 깃허브 페이지에서만 쓰는 파일: 구글로 로그인하면 여러 기기의 기록을 똑같이 맞춘다.
   기록은 언제나 이 기기에 먼저 저장하고(store.js), 인터넷이 될 때 온라인에 올린다.
   base: 온라인과 마지막으로 같았던 번호, touched: 그 뒤로 이 기기에서 직접 바꾼 것이 있는지 */
(function (root) {
'use strict';
const CFG = root.QUEST_FIRE || null, L = root.Store; if (!CFG) return;
const KEY = 'quest:main', LINK = 'quest:link', read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 공간이 막힌 브라우저 */ } };
const DEV = read('quest:dev') || Math.random().toString(36).slice(2, 12); write('quest:dev', DEV);
const NAME = /Android|iPhone|iPad|Mobile/.test(navigator.userAgent) ? '휴대폰' : '컴퓨터', esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
let fire = null, loading = null, me = null, off = null, app = () => {}, live = false, seen = false, state = 'wait', at = 0, asking = false, later = null, pushing = false, timer = 0, waiter = null, tell = () => {};
const link = () => read(LINK), local = () => read(KEY), set = o => { const m = link(); if (m) write(LINK, { ...m, ...o }); };
const sdk = () => (loading ||= new Promise((ok, no) => { if (root.QuestFire) return ok(); const s = document.createElement('script'); s.src = 'js/fire.js'; s.onload = ok; s.onerror = no; document.head.append(s); }).then(() => { fire ||= root.QuestFire(CFG); }).catch(e => { loading = null; throw e; }));
const go = () => { if (!live) { live = true; app(local(), true); } };

async function start() {
  try { await sdk(); const u = await fire.user(), m = link(); if (!m) return go(); if (!u || u.uid !== m.uid) { state = 'out'; paint(); return go(); } me = u; watch(); } catch { state = 'away'; paint(); go(); }
}
function watch() {
  off?.(); seen = false;
  off = fire.watch(me.uid, d => { seen = true; got(d); waiter?.(); }, e => { state = e?.code === 'permission-denied' ? 'denied' : 'away'; paint(); go(); waiter?.(); if (state === 'away') setTimeout(() => { if (me && link() && state === 'away') watch(); }, 30000); });
}
// 온라인의 기록 d 를 받았다. 이 기기의 기록과 견줘서 받을지, 올릴지, 물어볼지 정한다
function got(d) {
  const m = link(); if (!m || asking) return; const v = local(), r = d ? d.rev : null, mine = d && d.by === DEV && v && (m.first ? v.rev === r : v.rev >= r);
  if (later !== null && later === r) { state = 'ask'; paint(); return go(); } later = null;
  if (mine) set({ base: r, touched: v.rev !== r && m.touched, first: false });
  else if (r === null) set({ base: null, touched: !!v, first: false });
  else if (r !== m.base || m.first) { if (!v || !m.touched) return adopt(d); return ask(v, d); }
  done(); go(); push();
}
function done() { state = 'ok'; at = Date.now(); paint(); }
function adopt(d) { const s = { ...JSON.parse(d.s), rev: d.rev }; L.save(s); set({ base: d.rev, touched: false, first: false }); live = true; done(); app({ ...s, force: true }, true); }
async function push() {
  clearTimeout(timer); const m = link(), v = local(); if (!m || !me || !live || !seen || asking || pushing || later !== null || !v || v.rev === m.base || state === 'denied') return;
  pushing = true; const x = { rev: v.rev, by: DEV, dev: NAME, at: Date.now(), s: JSON.stringify(v) }; let r = null, bad = null;
  try { r = await Promise.race([fire.commit(me.uid, m.base, x), new Promise((_, no) => setTimeout(() => no({ code: 'slow' }), 15000))]); } catch (e) { bad = e || {}; }
  pushing = false; if (!link()) return;
  if (bad) { state = bad.code === 'permission-denied' ? 'denied' : 'away'; paint(); if (state === 'away') timer = setTimeout(push, 20000); return; }
  if (r !== true) return got(r);
  const n = link(), same = local()?.rev === x.rev; if (n.base === m.base || n.base === x.rev) set({ base: x.rev, touched: same ? false : n.touched }); done(); if (!same) push();
}

/* ---------- 두 기록이 갈라졌을 때 ---------- */
const when = t => (t ? new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');
function card(k, title, s, t) { const h = s.hero; return `<button type="button" class="it win" data-pick="${k}" style="padding:14px 10px;gap:4px"><b>${title}</b>${s.gone || !h ? '<small>초기화해서 비어 있어요</small>' : `<small>${esc(h.name)}, 레벨 ${+h.lv}</small><small>골드 ${(+h.gold).toLocaleString()}</small><small>퀘스트 ${s.quests.length}개</small>`}${t ? `<small class="mut">${when(t)}</small>` : ''}</button>`; }
function spare(s) { if (!s?.hero) return; write('quest:spare', { app: 'quest', state: s }); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'quest', state: s })], { type: 'application/json' })); a.download = `quest_spare_${s.day}.json`; a.click(); }
function ask(v, d) {
  asking = true; state = 'ask'; paint(); const m = link(), r = JSON.parse(d.s); for (const x of document.querySelectorAll('dialog[open]')) x.close();
  const g = document.createElement('dialog'); g.id = 'pick'; g.innerHTML = `<div class="win"><h2>어느 기록으로 이어갈까요?</h2><p style="margin-bottom:14px">이 기기와 온라인에 서로 다른 기록이 있어요. 고른 기록으로 모든 기기를 맞추고, 고르지 않은 기록은 백업 파일로 저장해 드려요.</p><div class="cls4">${card('here', '이 기기', v, m.at)}${card('there', d.by === DEV ? '온라인' : `온라인 (${esc(d.dev || '다른 기기')})`, r, d.at)}</div><div class="end"><button type="button" class="btn" data-pick="later">나중에</button></div></div>`;
  const end = k => {
    g.close(); g.remove(); asking = false;
    if (k === 'there') { spare(v); adopt(d); tell('온라인 기록으로 맞췄어요'); }
    else if (k === 'here') { spare(r); const s = { ...v, rev: Math.max(v.rev, d.rev) + 1 }; L.save(s); set({ base: d.rev, touched: true, first: false }); live = true; done(); app({ ...s, force: true }, true); push(); tell('이 기기의 기록으로 맞출게요'); }
    else if (m.first) { unlink(); go(); tell('연결하지 않았어요. 기록은 그대로예요'); } else { later = d.rev; state = 'ask'; paint(); go(); }
  };
  g.addEventListener('cancel', e => { e.preventDefault(); end('later'); }); g.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) end(b.dataset.pick); });
  document.body.append(g); g.showModal();
}

/* ---------- 로그인과 설정 화면 ---------- */
function unlink() { off?.(); off = null; me = null; later = null; try { localStorage.removeItem(LINK); } catch { /* 무시 */ } fire?.logout().catch(() => {}); state = 'wait'; }
const WHY = { 'auth/popup-closed-by-user': '로그인을 취소했어요', 'auth/cancelled-popup-request': '로그인을 취소했어요', 'auth/user-cancelled': '로그인을 취소했어요', 'auth/popup-blocked': '로그인 창이 막혔어요. 브라우저에서 팝업을 허용하고 다시 눌러 주세요', 'auth/network-request-failed': '인터넷 연결을 확인해 주세요' };
async function login() {
  let u; try { await sdk(); u = await fire.login(); } catch (e) { return tell(WHY[e?.code] || '로그인하지 못했어요. 잠시 뒤 다시 눌러 주세요'); }
  me = u; const v = local(), m = link(), again = m && m.uid === u.uid; later = null; state = 'wait';
  if (!again) write(LINK, { uid: u.uid, email: u.email, base: null, touched: !!(v && !v.gone), first: true });
  await new Promise(r => { waiter = r; setTimeout(r, 12000); watch(); }); waiter = null;
  if (state === 'ok') tell(local() ? '기록을 맞췄어요' : '온라인에 저장된 기록이 아직 없어요. 새로 시작하면 자동으로 저장돼요'); else if (state === 'denied') { unlink(); tell('이 구글 계정으로는 저장할 수 없어요. 다른 계정으로 로그인해 주세요'); } else if (!asking) tell('아직 온라인에 연결되지 않았어요. 연결되면 자동으로 맞춰요');
}
const SAY = () => ({ ok: '방금 맞췄어요', wait: '온라인 기록을 확인하는 중이에요', away: '인터넷에 연결되면 자동으로 맞춰요', out: '다시 로그인해야 이어서 맞춰요', denied: '이 계정으로는 저장할 수 없어요', ask: '두 기기의 기록이 달라서 하나를 골라야 해요' }[state] || '').replace('방금', at && Date.now() - at > 90000 ? when(at) + '에' : '방금');
const DO = () => ({ out: '로그인', ask: '고르기' }[state] || '끊기');
function paint() { const b = document.querySelector('[data-sync]'); if (b && link()) { b.textContent = SAY(); const t = b.closest('.rowx')?.querySelector('button'); if (t) t.textContent = DO(); } }
root.QuestSync = {
  get on() { return !!link(); },
  row(icon) { sdk().catch(() => {}); const m = link(); return `<div class="rowx">${icon}<span>다른 기기와 이어 쓰기<br><small class="mut sm">${m ? `${esc(m.email)}<br><i data-sync style="font-style:normal">${SAY()}</i>` : '구글로 로그인하면 휴대폰과 컴퓨터의 기록이 똑같아져요.'}</small></span><button class="btn s" data-a="sync">${m ? DO() : '로그인'}</button></div>`; },
  hello() { sdk().catch(() => {}); return link() ? '' : '<p class="none" style="margin-top:2px">다른 기기에서 쓰고 있다면 <button type="button" data-a="sync" style="text-decoration:underline;min-height:44px">구글로 로그인</button></p>'; },
  async press(toast) { tell = toast; const m = link(); if (!m || state === 'out') return login(); if (state === 'ask') { later = null; asking = false; watch(); return; } unlink(); toast('연결을 끊었어요. 기록은 이 기기에 그대로 있어요'); },
};
root.Store = {
  open(onState, onNote) { app = onState; return L.open((v, ok) => onState(v, ok && live), onNote); },
  load(s) { if (!link()) { live = true; return L.load(s); } live = false; L.load(s); start(); setTimeout(go, navigator.onLine === false ? 0 : 6000); },
  save(s, auto) { L.save(s); if (!link()) return; const m = link(); set({ touched: m.touched || !auto, ...(auto ? {} : { at: Date.now() }) }); clearTimeout(timer); timer = setTimeout(push, 700); },
  // 오래 덮어 두었다가 다시 열면 온라인 기록부터 다시 확인한다
  async fresh() { if (!me || !link() || asking) return; await new Promise(r => { waiter = r; setTimeout(r, 4000); watch(); }); waiter = null; },
  use: L.use, get mode() { return L.mode; },
};
document.addEventListener('visibilitychange', () => { if (document.hidden) push(); }); addEventListener('online', () => { if (me && link()) watch(); });
})(window);
