/* 깃허브 페이지에서만 쓰는 파일: 오프라인 저장, 새 버전 받기, 홈 화면에 설치하기 */
(function (root) {
'use strict';
const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), born = Date.now();
let ask = null, done = app, fresh = false;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; }); addEventListener('appinstalled', () => { ask = null; done = true; });
navigator.storage?.persist?.().catch(() => {}); // 저장 공간이 모자라도 기록을 지우지 않게 부탁한다
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; // 처음 연 것이 아니라 새 버전으로 바뀐 것일 때만 다시 연다
  const swap = () => { if (fresh) { fresh = false; location.reload(); } };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; fresh = true; if (Date.now() - born < 8000 && !document.querySelector('dialog[open]') && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) swap(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) swap(); else navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {}); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}
// 크롬으로 바로 여는 주소. 안드로이드에서만 쓰고, 크롬이 없으면 받는 곳으로 간다
const ua = navigator.userAgent, droid = /Android/.test(ua), sam = /SamsungBrowser/.test(ua), other = droid && (sam || !/Chrome\/\d/.test(ua) || /; wv\)|EdgA|OPR|Whale|NAVER|KAKAOTALK|Vivaldi|DuckDuckGo/i.test(ua));
const home = new URL('./', location.href), CHROME = `intent://${home.host}${home.pathname}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent('https://play.google.com/store/apps/details?id=com.android.chrome')};end`;
const pc = !droid && !ios, mac = pc && /Mac/.test(ua), edge = /Edg\//.test(ua);
const PCHOW = edge ? '오른쪽 위 점 세 개(…)를 누르고 <b>앱</b>, <b>이 사이트를 앱으로 설치</b>를 차례로 골라 주세요.' : /Firefox/.test(ua) || (mac && !/Chrome\/\d/.test(ua)) ? '이 브라우저에서는 설치 창을 띄울 수 없어요. <b>크롬</b>이나 <b>엣지</b>에서 이 주소를 열어 주세요.' : '주소창 오른쪽의 <b>설치 아이콘</b>을 누르거나, 오른쪽 위 점 세 개(⋮)에서 <b>전송, 저장 및 공유</b>, <b>페이지를 앱으로 설치</b>를 차례로 골라 주세요.';
const WHERE = mac ? '앱 목록' : '바탕화면';
function panel(id, title, text, main) { // 주소 끝에 #chrome, #install 을 붙여 열면 단추 하나짜리 안내부터 보여 준다
  const d = document.createElement('div'); d.id = id; d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-items:center;padding:20px;background:#101a1df2';
  d.innerHTML = `<div class="win pad" style="max-width:440px;text-align:center"><h2 style="font:700 22px/1.4 var(--txt);margin-bottom:8px">${title}</h2><p style="margin-bottom:18px;word-break:keep-all">${text}</p>${main}<button type="button" class="btn w" data-stay style="margin-top:12px">여기서 계속 쓰기</button></div>`;
  d.querySelector('[data-stay]').onclick = () => { d.remove(); history.replaceState(null, '', home.href); }; document.body.append(d); return d;
}
const BIG = 'class="btn red w" style="min-height:58px;font-size:20px;text-decoration:none"';
if (droid && !app && location.hash === '#chrome') panel('tochrome', '크롬에서 Quest 열기', '아래 단추를 누르면 크롬으로 넘어가요.', `<a ${BIG} href="${CHROME}">크롬에서 열기</a>`);
if (pc && !app && location.hash === '#install') {
  const d = panel('toapp', '컴퓨터에 Quest 설치', `설치하면 ${WHERE}에 Quest 아이콘이 생기고, 앱처럼 따로 열려요.`, `<button type="button" ${BIG} data-go>설치하기</button>`), p = d.querySelector('p'), go = d.querySelector('[data-go]');
  const ok = () => { p.innerHTML = `설치했어요. ${WHERE}에서 <b>Quest</b> 아이콘을 찾아 여세요.`; go.remove(); };
  addEventListener('appinstalled', ok);
  go.onclick = async () => { if (!ask) { p.innerHTML = PCHOW + '<br>이미 설치했다면 ' + WHERE + '이나 시작 메뉴에서 Quest를 찾아보세요.'.replace('시작 메뉴', mac ? 'Dock' : '시작 메뉴'); return; } const e = ask; ask = null; e.prompt(); try { if ((await e.userChoice).outcome === 'accepted') ok(); else p.textContent = '설치를 취소했어요. 다시 하려면 이 페이지를 새로 고친 뒤 눌러 주세요.'; } catch { /* 창을 닫음 */ } };
}
const HOW = pc ? PCHOW : ios ? '사파리 아래쪽의 공유 단추를 누르고 <b>홈 화면에 추가</b>를 골라 주세요.' : sam ? '오른쪽 아래 메뉴를 열고 <b>현재 페이지 추가</b>, <b>홈 화면</b>을 차례로 골라 주세요. 크롬에서 열어 설치해도 돼요.' : '브라우저 오른쪽 위의 메뉴를 열고 <b>홈 화면에 추가</b>나 <b>앱 설치</b>를 골라 주세요.';
root.QuestWeb = {
  row: icon => (done ? '' : `<div class="rowx">${icon}<span>${pc ? '컴퓨터에 설치' : '홈 화면에 설치'}<br><small class="mut sm">앱처럼 열리고 인터넷이 없어도 쓸 수 있어요.</small></span><button class="btn s" data-a="install">설치</button></div>`),
  async install(sheet) {
    if (!ask) return sheet(`<h2>${pc ? '컴퓨터에 설치' : '홈 화면에 설치'}</h2><p>${HOW}</p><div class="end">${other ? `<a class="btn" style="text-decoration:none" href="${CHROME}">크롬에서 열기</a>` : ''}<button class="btn red" data-a="close">알겠어요</button></div>`);
    const e = ask; ask = null; e.prompt(); try { if ((await e.userChoice).outcome !== 'accepted') ask = null; } catch { /* 창을 닫음 */ }
  },
};
})(window);
