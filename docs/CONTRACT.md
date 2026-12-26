# jk-design(코드 이름 Gyeol) 항목 제작 규약

`src/items/<분류>/<이름>/` 폴더 하나가 항목 하나다. 폴더를 추가하면 빌드, 레지스트리, 쇼케이스, 스킬, 테스트에 자동으로 들어간다. 다른 파일은 고치지 않는다.

기준이 되는 예제를 먼저 읽는다: `actions/button`(css), `motion/tilt`(behavior), `shader/contour`(fx), `scene/knot`(fx+three), `chart/bar`(chart), `media-fx/halftone`(media). 그리고 `src/core/tokens.css`, `src/core/base.css`, `src/core/runtime.js`, 자기 분야의 `src/lib/*.js`.

## 파일
| 파일 | 내용 |
|---|---|
| `item.json` | 메타데이터. 필수: `kind, title, summary, use[], avoid[], tags[]`. 해당 시: `params, attrs, classes, events, methods, a11y, touch, reduced`. 사람용 글은 모두 한국어, `tags`는 영어 |
| `demo.html` | `<!-- @example 제목 \| wide -->`로 나눈 예제 1~4개. **첫 예제가 다른 Claude가 복사해 쓸 표준 조각**이다. 완전하고 유효한 HTML, 자연스러운 한국어 내용 |
| `item.css` | 스타일. 자동으로 `@layer gy.components`에 들어간다. css/element는 `gyeol.css`에, 나머지는 JS와 함께 지연 로드된다 |
| `item.js` | element, behavior, fx, chart, media에 필수 |
| `critical.css` | behavior가 JS 전에 필요한 최소 CSS(드물게) |

## kind
- `css`: 클래스 `gy-<이름>`. 변형은 `data-*` 속성. JS 없음.
- `element`: `<gy-이름>`. `G.element('gy-이름', class extends G.Element { setup(){} teardown(){} })`. **light DOM만** 쓴다(shadow DOM 금지). 의미 있는 HTML 자식을 받아 보강하며, JS가 없어도 내용이 보여야 한다. `this.on(target,type,fn)`은 자동 해제, `this.off(fn)`은 정리 함수 등록, `this.emit('gy-change', detail)`. setup은 DOM 이동 시 다시 불리므로 여러 번 실행돼도 안전해야 한다.
- `behavior`: `data-gy-<이름>="값"` 또는 `"key: 값; key: 값"`. 첫 param이 단독 값의 대상. `mount(el, opts, G)`는 정리 함수를 돌려준다.
- `fx`: `<gy-fx name="이름" 파라미터>`. GLSL은 `shader(params, body)`, 3D는 `scene(build, opts)`, 2D 캔버스는 직접 `setup(ctx)` → `{frame(t,dt), resize(w,h,dpr), update(params), destroy()}`. `speed`는 호스트가 시간에 곱해 주므로 셰이더에서 다시 곱하지 않는다. 색은 `u_c1..4,u_bg` / `ctx.colors()` / `fxColors()`에서만 가져온다.
- `media`: `<gy-media fx="이름"><img></gy-media>`. `filter(params, body)`. `reveal: true`면 화면에 들어올 때 progress 0→1, `slides: true`면 자식 여러 장을 progress로 전환, `still: true`면 변화가 없을 때 렌더를 멈춘다.
- `chart`: `<gy-chart type="이름">`. `render(c)`. c의 도구(색, 축, 범례, 툴팁, inspect, crosshair)를 쓴다.

params 형식: `{type: number|bool|enum|color|string, default, min, max, step, options, desc}`. item.json에만 적고 JS에서 `import { params } from './item.json'`.

import 가능: `@gyeol/core`, `@gyeol/gl`, `@gyeol/three`(three의 모든 이름 + `scene`), `@gyeol/chart`(`d3, s, host`), `d3-*`, `topojson-client`, `three/addons/...`. **`import * as THREE` 금지**(전체가 묶인다), 필요한 이름만 가져온다. 새 npm 패키지 금지.

## 반드시 지킬 것
1. **토큰만 쓴다.** 색, 글꼴, 반경, 그림자, 시간은 전부 `--gy-*`. 16진수나 oklch 직접 값은 흰빛/검정 음영 같은 광학 효과에만. 채운 면 위 글자는 `--gy-on-*`, 색 있는 글자는 `--gy-*-text`, 입력 테두리는 `--gy-line-2`(3:1), 장식 선은 `--gy-line`. 테두리 두께는 `var(--gy-border)`.
2. **테마 8개 × 라이트/다크에서 모두 멀쩡해야 한다**: gyeol, studio, noir, paper, block, glass, mono, mallow. glass의 surface는 반투명이다. 떠 있는 패널에는 `background: var(--gy-overlay)`와 `backdrop-filter: blur(var(--gy-blur, 0))`를 쓴다. 특정 테마만의 보정은 꼭 필요할 때만.
3. **접근성**: 키보드로 모두 조작, 보이는 포커스, 이름 있는 버튼, 네이티브 우선(`dialog`, `popover`, `details`, `button`, `select`). `role=menu`를 사이트 내비게이션에 쓰지 않는다. 터치 대상 최소 44px(업무 밀도에서 24px 이상). 색만으로 상태를 구분하지 않는다. 5초 넘게 움직이는 콘텐츠는 멈출 수 있어야 한다.
4. **움직임 줄이기**: `G.reduced`면 최종 상태를 바로 보인다. 터치: `G.touch`면 hover 전용 효과의 대안을 준다.
5. **JS 실패 시에도 내용이 보인다.** 숨긴 상태로 시작하지 않는다(reveal류는 critical.css의 안전장치 사용).
6. **성능**: 레이아웃을 읽고 쓰기를 섞지 않는다. 애니메이션은 transform/opacity/clip-path 위주. 스크롤은 `G.onScroll/G.progress`. 화면 밖에서는 멈춘다. 타이머, 리스너, observer는 반드시 정리한다. WebGL 자원은 destroy에서 해제한다.
7. **한국어**: 한글 조합 중 Enter(`e.isComposing`) 처리, `word-break: keep-all`, 한글에 이탤릭과 대문자 자간 금지. 텍스트 분해는 `Intl.Segmenter` 글자 단위, 원문은 스크린리더에 한 번만 읽힌다.
8. **지원 하한**: Chrome 136, Safari 18.3, Firefox 133. 토큰이 `oklch(from light-dark(…) …)`처럼 `light-dark()`를 상대 색의 원본으로 쓰기 때문이다. 실제 브라우저로 확인한 것: Chrome 130 이하와 Firefox 132 이하는 이 값을 버려 `--gy-on-*`, `--gy-*-text`, `--gy-focus`가 글자색으로 떨어지고, Chrome 131은 `min()`이 든 같은 값에서 탭이 죽고, Chrome 132~135는 `calc((52 - l) * infinity)`를 늘 흰색으로 계산한다. Safari 18.3은 실기로 확인하지 못했다. 그래서 밝기로 흑백을 고르는 식에는 `infinity` 대신 `* 9999`를 쓴다(코어 토큰은 이미 그렇게 해서 Chrome 132부터 맞다). anchor positioning, scroll-driven animation, view transition, base-select, corner-shape, field-sizing, sibling-index는 `@supports`나 JS 검사 뒤에 두고 대안을 준다. `if()`, `@function`, `calc-size()`, `interestfor`는 쓰지 않는다.
9. 컨테이너 쿼리(`@container`)로 반응한다. 화면 폭이 아니라 놓인 자리의 폭 기준. body가 inline-size 컨테이너다. 320px 폭에서도 가로 넘침이 없어야 한다.
10. 끊어지는 색 띠를 반복하는 `repeating-*-gradient`는 `in srgb`로 쓴다(예: `repeating-linear-gradient(45deg in srgb, …)`). 토큰 색(oklch)이면 Firefox가 무늬를 잃는다.
11. 간결하게. 요청되지 않은 옵션, 죽은 코드, 불가능한 경우의 처리 금지.

## 취향
- 기본값은 절제, 옵션으로 화려함. 기본값에서 피할 것: 보라-파랑 그라데이션, 무지개 글자, 모든 카드의 발광 테두리, 전부 같은 둥근 카드 격자, 아이콘+제목+설명 3단 카드, 제목 위 알약 배지, 카드 왼쪽 색 띠, 가운데 정렬 일변도, 이모지 아이콘, 대문자 소제목, 01/02/03 번호 장식, 의미 없는 통계 숫자.
- 데모 내용은 구체적인 한국 생활·업무 상황(예: 도예 공방 예약, 물류 배차, 지역 도서관, 제철 과일 직판)으로 쓴다. 가짜 유명 브랜드, "혁신적인", "한 차원 높은" 같은 빈 문구 금지. 버튼은 누르면 일어날 일을 말한다.
- 아이콘은 `<gy-icon name="lucide 이름">`. JS에서는 내장 집합만 `G.svg('check')`(목록은 tools/build.mjs의 ICONS).
- 데모 이미지는 `{{media}}/` 아래 dune, sea, ridge, paper, bloom, city, still, forest(.webp, 1600x1000), 인물 대용 p1~p4.webp(400x400), loop.mp4(6초), dune-depth.webp. 반드시 alt를 쓴다.

## 확인 방법
`node tools/shot.mjs 이름,이름 --out <자기 스크래치 폴더> --theme gyeol,block --mode light,dark` 로 자기 폴더에 빌드하고 촬영한다. `--width 375`, `--hover`, `--click`, `--scroll`, `--eval`, `--reduced`, `--forced`(Windows 고대비: 배경색이 모두 사라지므로 채움만으로 보이던 막대, 선택 표시가 남는지 본다), `--touch`, `--frames 3 --gap 400`도 있다. 다른 엔진은 앞에 `GY_BROWSER=firefox`나 `GY_BROWSER=webkit`. **PNG를 Read로 직접 보고** 고친다. 콘솔 오류 0, 넘침 0이 될 때까지 반복한다. `dist/`에는 빌드하지 않는다.
