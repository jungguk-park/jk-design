---
name: jk-design
description: jk-design 디자인 시스템(코드 이름 Gyeol, 옛 이름 결)으로 웹 화면을 만든다. 빌드 없이 HTML에 바로 쓰는 버튼·폼·표·모달부터 스크롤 연출, 셰이더 배경, Three.js 3D, D3 차트, 이미지·영상 효과, 모바일 UI, 완성 템플릿까지 포함한다. 랜딩 페이지, 대시보드, 모바일 웹뷰, 보고서, 학습 자료, 작업 요약 HTML을 만들거나 꾸밀 때, "jk-design으로 만들어줘", "예쁘게", "화려하게", "인터랙티브하게", "디자인 입혀줘"라는 요청에 사용한다. Use for building or restyling any web UI, landing page, dashboard, report, or interactive/animated page.
---

# jk-design 디자인 시스템

코드 안의 이름은 `Gyeol`, 접두사는 `gy-`다. 파일도 `gyeol.css`, `gyeol.js`, `gyeol.mjs` 그대로 쓴다.

이 폴더의 `gyeol.mjs`가 모든 것의 입구다. 레지스트리 전체를 읽지 말고 검색해서 필요한 항목만 연다.

```bash
G="node $HOME/.claude/skills/jk-design/gyeol.mjs"   # 다른 곳에 설치됐으면 이 SKILL.md가 있는 폴더의 gyeol.mjs로 바꾼다
$G search 가격 비교        # 용도로 찾기 (한국어, 영어). 템플릿도 함께 나온다
$G show pricing plan-compare   # 언제 쓰는지, 파라미터, 복사할 HTML (--brief: 예제 없이)
$G show layout             # 배치 클래스의 변수, 좁을 때 동작, 대시보드 2:1 예
$G templates               # 완성 페이지 목록
$G new <템플릿> <폴더>      # 템플릿에서 시작
$G init <폴더>              # 기존 프로젝트에 gyeol/ 추가
$G check page.html         # 잘못된 이름, 접근성, 흔한 실수 (마크업만 본다)
$G shot page.html -o shots # 1440/375px, 밝음/어두움 촬영 + 넘침, 잘린 글자, 콘솔 오류 (넓은 화면 전체는 --full, 인쇄는 --pdf, 긴 도입 연출은 --wait 6). Chrome이 필요하다
$G shot page.html -o shots --do "click:#open; fill:#name=김서연; press:Enter; wait:500"   # 누르고 적은 뒤의 화면 (click, hover, fill, press, wait)
$G inline page.html -o one.html --fonts   # 파일 하나로 (메신저, 메일 전송용)
```

## 순서

1. **정한다.** 만들기 전에 네 가지를 한 줄씩 정한다: 누가 무엇을 하려고 보는가 / 테마 / 첫 화면 구도 / 기억에 남을 연출 **하나**. 기존 프로젝트에 디자인 규칙(DESIGN.md, 브랜드 색)이 있으면 그것이 우선이고, jk-design은 토큰을 덮어써서 맞춘다.
2. **시작한다.** 맞는 템플릿이 있으면 `new`, 없으면 `init` 후 아래 뼈대. 기존 앱(React, Vue 등)에는 `public/gyeol/`에 두고 같은 두 줄을 넣는다. **이미 CSS가 있는 페이지를 고칠 때는 먼저 `references/restyle.md`를 읽는다.** 두 줄만 넣으면 기존 CSS가 이겨서 거의 바뀌지 않는다.
3. **찾아서 조립한다.** 구역마다 `search` → `show`. 보여 준 HTML을 그대로 가져와 내용만 바꾼다. 클래스나 속성 이름을 기억으로 지어내지 않는다. 비슷한 것이 없을 때만 토큰으로 직접 만든다.
4. **확인한다.** `check`를 통과시키고 `shot`으로 찍은 이미지를 직접 열어 본다. 눌러야 바뀌는 것(모달, 폼 오류, 완료 화면)은 `shot --do`로 눌러서 찍어 본다. 화면을 보지 않고 끝났다고 하지 않는다.
5. **넘긴다.** 배포는 `init <새 폴더> --scan index.html`. 페이지와 그 그림, CSS, JS를 새 폴더로 복사하고 `gyeol/`에는 쓰인 것만 담는다(같은 폴더를 적으면 `gyeol/`만 줄인다). 스타일이 47KB에서 6KB 안팎으로 줄어 첫 화면이 빨라진다(휴대폰용이면 꼭 한다). 방문자가 받는 양도 알려 준다. 파일 하나로 보내야 하면 `inline`. 어느 쪽이든 **결과물을 다시 `shot`으로 보고, 주요 버튼을 `--do`로 한 번씩 눌러 본다.** 스크립트가 이름을 변수로 정하는 항목은 `--with 이름`으로 더한다.

```html
<!doctype html>
<html lang="ko" data-theme="gyeol">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <title>페이지 제목</title>
  <link rel="stylesheet" href="gyeol/gyeol.css">
  <!-- 쓰는 묶음만: marketing(소개 구역) mobile content(읽을거리, 학습) asset(무늬, 삽화) -->
  <link rel="stylesheet" href="gyeol/packs/marketing.css">
  <script src="gyeol/gyeol.js" defer></script>
</head>
<body>
  <main>
    <section class="gy-section"><div class="gy-container gy-stack">...</div></section>
  </main>
</body>
</html>
```

`show`가 필요한 묶음을 알려 준다. 공통 UI(버튼, 입력, 표, 모달, 탭, 알림 등)는 `gyeol.css`에 들어 있다.

## 다섯 가지 문법

| 쓰는 법 | 예 | 불러오는 것 |
|---|---|---|
| 클래스 + `data-*` | `<button class="gy-btn" data-variant="primary">` | 없음 |
| 요소 | `<gy-tabs>`, `<gy-data-table>` | 그 요소만 |
| 동작 | `data-gy-reveal`, `data-gy-tilt="max: 12; glare: 0.5"` | 그 동작만 |
| 효과 | `<gy-fx name="contour" lines="12">`, `<gy-media fx="halftone"><img ...></gy-media>` | 화면 근처에 왔을 때 |
| 차트 | `<gy-chart type="line" heading label="결론" data='[...]'>` | 화면 근처에 왔을 때 |

배치는 `gy-container, gy-section, gy-stack, gy-row, gy-grid(--gy-min), gy-split(--gy-cols), gy-stage`(효과를 `data-back`으로 뒤에 깐다). `gy-split`은 놓인 자리가 52rem보다 좁으면 한 단이 된다(자세히는 `show layout`). 글자는 `gy-display, gy-title, gy-lead, gy-small, gy-caption, gy-muted`. 아이콘은 `<gy-icon name="calendar">`처럼 lucide 이름을 그대로 쓴다.

직접 쓰는 CSS도 토큰만 쓴다: `--gy-bg/surface/surface-2/text/text-2/text-3/line/primary/on-primary/accent`, `--gy-sp-1..24`, `--gy-fs-xs..6xl`, `--gy-r-sm/md/card`, `--gy-ease`, `--gy-spring`. UI 색을 직접 적으면 테마와 다크 모드가 깨진다. 그림이나 데이터가 원래 가진 색(옷, 별, 제품)은 직접 적어도 된다. 큰 글자(`--gy-fs-xl` 이상)는 화면이 아니라 **가장 가까운 컨테이너 폭**을 따르므로 좁은 칸 안에서는 작아진다.

## 테마 고르기 (`data-theme`)

| 테마 | 인상 | 맞는 일 |
|---|---|---|
| `gyeol` (기본) | 비색 바탕, 주홍 한 점 | 범용, 문화, 공공, 서비스 |
| `studio` | 평평한 흰 면, 보라 하나 (옛 Lottielab 스타일) | 도구, SaaS, 업무 |
| `noir` | 흑연, 상아색, 텅스텐 조명 | 전시, 영상, 제품 공개 |
| `paper` | 한글 명조, 청먹, 빨간 연필 | 보고서, 긴 글, 학습 |
| `block` | 굵은 테두리, 포스터 색 | 행사, 청년, 교육 |
| `glass` | 색 위의 반투명 판 | 위젯, 미디어 플레이어 |
| `mono` | 고정폭, 각진 계기판 | 개발 도구, 모니터링 |
| `mallow` | 둥글고 넉넉함 | 소비자용 모바일 |

브랜드 색만 바꾸기: `:root { --gy-primary: #0a5; }`. 글자색과 옅은 배경은 대비를 맞춰 자동 계산된다. 차트의 첫 색은 따로 `--gy-c1`이고, `gy-fx` 효과의 색도 따로다: `--gy-fx-1..4`, `--gy-fx-bg`를 함께 바꾸거나 효과에 `colors="var(--gy-primary),var(--gy-accent)"`를 준다. `--gy-radius`(0~1.6), `data-density="compact"`, `data-mode="light|dark"`도 있다.

## 반드시 지킬 것

- **화려함은 한 곳에 몰아준다.** 화면마다 `gy-fx`는 하나, 페이지 전체 3개 이하. 나머지는 조용해야 그 하나가 산다. 업무 화면에는 배경 효과를 쓰지 않는다.
- **흔한 인상을 피한다.** 보라-파랑 그라데이션, 가운데 제목 아래 같은 카드 세 장, 제목 위 알약 배지, 왼쪽 색 띠 카드, 모든 구역 페이드업, 의미 없는 통계 네 칸, 이모지 아이콘을 쓰지 않는다. 구역마다 정렬과 비율을 바꾼다.
- **내용이 진짜여야 한다.** 구체적인 이름과 사실로 쓰고, 지어낸 수치나 후기는 예시라고 밝힌다. 버튼은 눌렀을 때 일어날 일을 적는다.
- **차트의 `label`에는 결론을 적는다.** 화면에는 안 보이고 낭독기가 읽는다. `heading` 속성을 함께 적어야 그 결론이 차트 위에 보인다(값을 주면 그 글이 보인다). 축 두 개짜리 차트는 만들지 않는다.
- 효과 위의 글자는 잘 읽혀야 한다. 약하면 효과의 세기를 낮추거나 `gy-stage` 안 글자 뒤에 가림막을 둔다.
- `<img>`에는 alt, 아이콘 버튼에는 aria-label, 입력에는 label.
- 지원 브라우저는 Chrome 136, Safari 18.3, Firefox 133(2025년 초)부터다. 더 오래된 브라우저나 웹뷰를 꼭 지원해야 하면 먼저 사용자에게 알린다(색이 깨진다).
- 이미지·영상 효과(`gy-media`)는 `file://`로 열면 브라우저 보안 때문에 원본 그대로 보인다. 로컬 서버로 보거나 `inline`한다.

## 더 볼 것

- `references/index.md`: 전체 항목 한 줄 목록 (검색으로 안 나올 때)
- `references/recipes.md`: 페이지 종류별 조합과 연출 배합
- `references/restyle.md`: 기존 CSS가 있는 페이지, 부트스트랩 페이지 고치기
- `references/custom-fx.md`: 셰이더와 3D 장면을 직접 만들기 (주제에서 나온 주인공이 필요할 때)
- `references/api.md`: 테마 전환, 데이터 갱신, 토스트, 프레임워크에서 쓰기, 새 항목과 테마 만들기
