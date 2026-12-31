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
const HOW = ios ? '사파리 아래쪽의 공유 단추를 누르고 <b>홈 화면에 추가</b>를 골라 주세요.' : '브라우저 오른쪽 위의 메뉴를 열고 <b>홈 화면에 추가</b>나 <b>앱 설치</b>를 골라 주세요.';
root.QuestWeb = {
  row: icon => (done ? '' : `<div class="rowx">${icon}<span>홈 화면에 설치<br><small class="mut sm">앱처럼 열리고 인터넷이 없어도 쓸 수 있어요.</small></span><button class="btn s" data-a="install">설치</button></div>`),
  async install(sheet) {
    if (!ask) return sheet(`<h2>홈 화면에 설치</h2><p>${HOW}</p><div class="end"><button class="btn red" data-a="close">알겠어요</button></div>`);
    const e = ask; ask = null; e.prompt(); try { if ((await e.userChoice).outcome !== 'accepted') ask = null; } catch { /* 창을 닫음 */ }
  },
};
})(window);
