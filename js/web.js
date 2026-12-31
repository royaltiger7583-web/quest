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
if (droid && !app && location.hash === '#chrome') { // 주소 끝에 #chrome 을 붙여 열면 크롬으로 넘어가는 단추부터 보여 준다
  const d = document.createElement('div'); d.id = 'tochrome'; d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-items:center;padding:20px;background:#101a1df2';
  d.innerHTML = `<div class="win pad" style="max-width:420px;text-align:center"><h2 style="font:700 22px/1.4 var(--txt);margin-bottom:8px">크롬에서 Quest 열기</h2><p style="margin-bottom:18px">아래 단추를 누르면 크롬으로 넘어가요.</p><a class="btn red w" style="min-height:58px;font-size:20px;text-decoration:none" href="${CHROME}">크롬에서 열기</a><button type="button" class="btn w" style="margin-top:12px">여기서 계속 쓰기</button></div>`;
  d.querySelector('button').onclick = () => { d.remove(); history.replaceState(null, '', home.href); }; document.body.append(d);
}
const HOW = ios ? '사파리 아래쪽의 공유 단추를 누르고 <b>홈 화면에 추가</b>를 골라 주세요.' : sam ? '오른쪽 아래 메뉴를 열고 <b>현재 페이지 추가</b>, <b>홈 화면</b>을 차례로 골라 주세요. 크롬에서 열어 설치해도 돼요.' : '브라우저 오른쪽 위의 메뉴를 열고 <b>홈 화면에 추가</b>나 <b>앱 설치</b>를 골라 주세요.';
root.QuestWeb = {
  row: icon => (done ? '' : `<div class="rowx">${icon}<span>홈 화면에 설치<br><small class="mut sm">앱처럼 열리고 인터넷이 없어도 쓸 수 있어요.</small></span><button class="btn s" data-a="install">설치</button></div>`),
  async install(sheet) {
    if (!ask) return sheet(`<h2>홈 화면에 설치</h2><p>${HOW}</p><div class="end">${other ? `<a class="btn" style="text-decoration:none" href="${CHROME}">크롬에서 열기</a>` : ''}<button class="btn red" data-a="close">알겠어요</button></div>`);
    const e = ask; ask = null; e.prompt(); try { if ((await e.userChoice).outcome !== 'accepted') ask = null; } catch { /* 창을 닫음 */ }
  },
};
})(window);
