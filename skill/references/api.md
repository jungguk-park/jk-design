# API와 확장

## 전역 `Gyeol`
`gyeol.js` 뒤의 `defer` 스크립트에서는 바로 쓰고, 페이지 안 `<script>`에서는 `document.addEventListener('gy:ready', () => { ... })` 안에서 쓴다.

| 호출 | 하는 일 |
|---|---|
| `Gyeol.theme({ theme, mode, density, motion, animate: true })` | 전체 전환. 값에 `''`을 주면 해제 |
| `Gyeol.use('element', 'toast')` | 항목을 미리 불러온다 (Promise) |
| `Gyeol.need('three')` | 공용 라이브러리를 불러온다: `three, gl, fx, chart` → `Gyeol.lib.three` |
| `Gyeol.isDark(el)` | 지금 어두운 모드인지 |
| `Gyeol.toast('저장했습니다')`, `Gyeol.confetti(el)`, `Gyeol.sfx.play('tap')` | 파일이 아직 없어도 불러서 실행한다. 소리는 사용자가 켜기 전에는 나지 않는다 |
| `await Gyeol.renderAll()` | 화면 밖 차트까지 모두 그린다. PDF를 스크립트로 만들기 직전에. 인쇄(`print()`)는 알아서 한다 |
| `Gyeol.color(el, 'primary')` | 토큰을 `[r,g,b,a]`(0~1)로. 캔버스에서 쓸 때 |
| `Gyeol.inView(el, fn)`, `Gyeol.progress(el, fn)`, `Gyeol.spring(fn)`, `Gyeol.tween(ms, fn)` | 직접 만드는 연출용. 움직임 줄이기를 알아서 따른다 |
| `Gyeol.reduced`, `Gyeol.touch` | 환경 확인 |

이벤트: `gy:ready`(시작), `gy:theme`(테마가 바뀜), `gy:live`(효과나 차트가 화면에 나옴).

## 데이터 넣기
```js
document.querySelector('gy-chart').data = rows;          // 차트는 데이터만 바꾸면 다시 그린다
document.querySelector('gy-fx').setAttribute('speed', 1); // 효과는 속성이 곧 파라미터
```
차트 데이터는 `data` 속성(JSON), 자식 `<script type="application/json">`, 자식 `<table>` 중 하나로 준다. 표로 주면 스크립트가 없어도 내용이 보인다.

차트 공통: `heading`(보이는 제목), `height`, `palette="seq"`(순서가 있는 계열을 한 색의 농담으로, 6개까지), `colors`. 인쇄하면 종이 폭에 맞춰 다시 그려진다.

WebGL이 없을 때 보일 내용은 `gy-fx`, `gy-media` 안에 `data-fallback` 자식으로 넣는다. 그때 `gy:fallback` 이벤트가 난다.

`gy-fx`, `gy-media` 공통 속성: `colors="#a,var(--gy-c2)"`(효과 색 네 개), `background`, `quality="0.5"`(해상도 배율), `paused`, `transparent`. `gy-media`는 `trigger="manual"` 후 `el.play()`, 여러 장은 `el.next() / prev() / go(n)`, `autoplay="5"`(초).

## 프레임워크
- **React, Vue, Svelte**: `public/gyeol/`에 두고 `index.html`에 두 줄을 넣는다. 요소와 속성을 JSX에 그대로 쓴다. React 18 이하에서는 문자열 속성만 넘기고 객체는 `ref`로 넣는다. 이벤트는 `ref`에서 `addEventListener`. Vue는 `isCustomElement: t => t.startsWith('gy-')`.
- 자식 구조를 바꾸는 요소(data-table, carousel 등) 안쪽은 프레임워크가 다시 그리지 않게 한 번만 렌더하거나 `key`를 바꿔 통째로 교체한다.
- **Android/iOS 웹뷰**: 폴더를 assets에 넣고 연다. 웹뷰 엔진이 Chrome 136, iOS 18.3 이상이어야 한다(오래된 기기의 시스템 웹뷰는 색이 깨진다). `gy-media`까지 쓰려면 WebViewAssetLoader처럼 https 출처로 연다.
- **웹이 아닌 화면**: `dist/tokens.json`에 테마별 색(hex), 간격, 반경, 글자 크기가 계산돼 있다.

## 새 테마
```css
@layer gy.themes {
  [data-theme="ours"] {
    --gy-primary: light-dark(#0b6, #5d9);
    --gy-bg: light-dark(#fafafa, #111); --gy-surface: light-dark(#fff, #1a1a1a);
    --gy-text: light-dark(#111, #eee); --gy-radius: 0.6;
    --gy-c1: var(--gy-primary); /* 차트 첫 색. c1~c8 */
    --gy-font-display: var(--gy-font-serif);
  }
}
```
바꿀 수 있는 이름은 `gyeol/css/_core.css`의 토큰 전부다. 모든 색은 `light-dark(밝은값, 어두운값)`으로 적는다. 글자와 배경의 대비 4.5:1을 확인한다.

## 새 항목
프로젝트 안에서만 쓸 것은 페이지 스크립트에서 등록한다. 셰이더와 3D는 `references/custom-fx.md`.
```js
Gyeol.element('gy-hello', class extends Gyeol.Element { setup() { this.on(this, 'click', () => this.emit('gy-hi')); } });
```
시스템에 영구히 넣으려면 원본 프로젝트의 `src/items/<분류>/<이름>/`에 `item.json, demo.html, item.css, item.js`를 만들고 `docs/CONTRACT.md`를 따른 뒤 `npm run build && npm run skill`을 실행한다.
