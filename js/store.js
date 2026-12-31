/* 저장. Claude 안에서는 나만 볼 수 있는 저장소(기기가 바뀌어도 이어짐), 그 밖의 곳(깃허브 등)에서는 이 브라우저에 저장한다. */
(function (root) {
'use strict';
let mode = '', db = null, base = '', doc = null, off = null, slot = 'main', onState = () => {}, onNote = () => {}, busy = false, dirty = null, rev = -1, slow = 0;
const CID = Math.random().toString(36).slice(2, 10), key = s => 'quest:' + s; // CID: 내가 쓴 것과 다른 기기가 쓴 것을 구별한다
const use = n => (root.claude?.use ? root.claude.use(n).catch(() => null) : Promise.resolve(null));
const read = s => { try { return JSON.parse(localStorage.getItem(key(s))); } catch { return null; } };

async function open(state, note) {
  onState = state; onNote = note;
  if (root.claude?.use) {
    slow = setTimeout(() => onNote('저장소에 아직 연결되지 않았어요. 인터넷 연결을 확인해 주세요'), 10000);
    const [d, u] = await Promise.all([use('db'), use('user')]), id = u ? await u.id() : null;
    if (d && id) { db = d; base = 'data/users/' + id + '/'; mode = 'cloud'; }
  }
  mode ||= 'local';
  if (mode === 'local') { clearTimeout(slow); root.addEventListener('storage', e => { if (e.key === key(slot) && e.newValue) { try { const s = JSON.parse(e.newValue); if (s.rev > rev) onState(s, true); } catch { /* 깨진 값은 무시 */ } } }); }
}
// 한 칸(main 진짜 기록, test 시험용)을 연다
function load(s) {
  if (dirty && doc) doc.set(dirty).catch(() => {}); // 옮겨 가기 전에 남은 것을 마저 쓴다
  slot = s; rev = -1; off?.(); off = null; dirty = null;
  if (mode === 'local') { const v = read(s); rev = v?.rev ?? -1; onState(v, true); return; }
  doc = db.doc(base + s);
  off = doc.onSnapshot(snap => {
    if (snap.metadata.hasPendingWrites || busy || dirty) return;
    if (snap.metadata.fromCache) { if (snap.exists && rev < 0) onState(JSON.parse(JSON.stringify(snap.data())), false); return; }
    clearTimeout(slow); onNote(''); const v = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : null;
    if (v && (v.rev < rev || (v.rev === rev && v.by === CID))) return; rev = v?.rev ?? -1; onState(v, true);
  }, () => { clearTimeout(slow); onNote('저장소 연결이 끊겼어요. 페이지를 다시 열어 주세요', true); });
}
function save(s) {
  rev = s.rev; const v = JSON.parse(JSON.stringify({ ...s, by: CID }));
  if (mode === 'local') { try { localStorage.setItem(key(slot), JSON.stringify(v)); } catch { onNote('이 브라우저에 저장하지 못했어요. 설정에서 백업 파일을 저장해 주세요'); } return; }
  dirty = v; pump();
}
async function pump() { // 한 번에 하나씩만 쓴다. 그사이 바뀐 것은 마지막 것만 이어서 쓴다
  if (busy) return; busy = true; const to = doc;
  while (dirty && to === doc) {
    const v = dirty; dirty = null;
    try { await to.set(v); onNote(''); }
    catch (e) {
      if (e?.code === 'unavailable' && !v.again) { await new Promise(r => setTimeout(r, 700 + Math.random() * 600)); if (!dirty) { try { await to.set(v); continue; } catch { /* 아래에서 알린다 */ } } else continue; }
      onNote(e?.code === 'quota_exceeded' ? '저장 공간이 가득 찼어요' : '방금 바꾼 내용을 저장하지 못했어요. 연결을 확인하고 다시 눌러 주세요');
    }
  }
  busy = false; if (dirty) pump();
}
// 오래 덮어 두었다가 다시 열면 다른 기기에서 바뀐 것부터 받아 온다
async function fresh() { if (mode !== 'cloud' || !doc || busy || dirty) return; try { const s = await doc.get(); if (s.exists && !s.metadata.fromCache && s.data().rev > rev) { const v = JSON.parse(JSON.stringify(s.data())); rev = v.rev; onState(v, true); } } catch { /* 구독이 이어서 알려 준다 */ } }
root.Store = { open, load, save, fresh, use, get mode() { return mode; }, get slot() { return slot; } };
})(window);
