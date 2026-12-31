# Quest

할 일을 게임처럼 해내는 리마인더 웹앱이에요. 메인퀘스트와 서브퀘스트를 완수하면 나만의 도트 캐릭터가 자라고, 모험과 토벌, 펫, 장비 진화를 즐길 수 있어요.

**열기:** https://royaltiger7583-web.github.io/quest/

휴대폰 홈 화면에 앱처럼 설치해서 쓰고, 인터넷이 없어도 열려요.

- 기록은 앱을 쓰는 기기의 브라우저에만 저장돼요. 이 저장소나 서버로 보내지 않아요.
- 기기를 바꾸기 전에 앱의 **설정 → 백업 파일 → 저장**으로 백업하세요. 백업 파일은 이 저장소에 올리지 마세요.

## 파일

| 파일 | 하는 일 |
|---|---|
| `js/data.js` | 경험치, 골드, 장비, 몬스터 같은 게임 수치 |
| `js/engine.js` | 게임 규칙 |
| `js/hero.js`, `beasts.js`, `items.js`, `lands.js`, `pixel.js` | 도트 그림 (모두 코드로 그려요) |
| `js/scene.js` | 무대와 움직임 |
| `js/app.js`, `style.css` | 화면 |
| `js/store.js` | 저장 |
| `js/web.js`, `sw.js`, `manifest.json` | 설치와 오프라인 |

`sw.js`의 `V`는 파일 내용으로 만든 번호예요. 파일을 고치면 `python3 tools/version.py`로 번호를 바꿔야 휴대폰에 새 버전이 전해져요.

## 시험

```
node tests/rules.js
```

글꼴은 [Pretendard](https://github.com/orioncactus/pretendard)이고, SIL Open Font License를 따라요(`font-LICENSE.txt`).
