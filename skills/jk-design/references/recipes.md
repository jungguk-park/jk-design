# 조합법

항목 이름은 `gyeol.mjs show <이름>`으로 확인한 뒤 쓴다. 아래는 시작점이지 정답이 아니다. 같은 조합을 반복하지 말고 이번 주제에서 나온 이유로 바꾼다.

## 첫 화면 구도 고르기
| 상황 | 구도 |
|---|---|
| 쓰는 모습이 곧 설득인 서비스 | `hero-product` (실제 UI 조각) |
| 사진이나 영상이 강한 곳 | `hero-media` + `ambient-video` 또는 `gy-media` |
| 할 말이 한 문장으로 끝나는 행사, 선언 | `hero-type` + 글자 효과 하나 |
| 이야기가 있는 브랜드, 문화 | `hero-editorial` |
| 신청이나 구매가 목적 | `hero-split` |
| 사물이 주인공 | `hero-split` + 3D 장면(`moon-jar`, `product-stage`) |

## 종류별 뼈대
- **소개 페이지**: 히어로 → 증거(실물 UI, 수치 문장 `stats-line`) → 이야기(`feature-story` 또는 `scrolly`) → 비교나 가격 → `faq` → `cta-band` → `footer`. 가운데 구역은 `bento`, `feature-index`, `feature-rows` 중 하나만.
- **업무 화면**: `app-shell` + `page-header` + `filter-bar` + `data-table`. 요약은 `stat` 2~4개와 결론이 적힌 차트 1~2개. `data-density="compact"`. 배경 효과와 등장 연출은 넣지 않는다. 비어 있음, 불러오는 중, 오류 화면을 반드시 만든다(`empty`, `skeleton`).
- **실시간 화면**: 위 구성에 `realtime`(몇 초마다 `push`)이나 `el.data = 새값`, 표는 `updateRow(id, cells)`. 갱신 시각은 `freshness`, 끊기면 바로 보이게. `toast`는 기준을 넘는 순간 한 번만. 멈춤 버튼을 둔다.
- **동네 가게**: 첫 화면(사진이나 간판 하나) → `price-list` → `hours`(지금 영업 중 표시) → 오시는 길과 전화(`contact`). 휴대폰에서는 전화와 길찾기가 먼저다.
- **모바일**: `app-bar` → `list-section` → `bottom-cta` 또는 `tab-bar`. 선택은 `bottom-sheet`. 여러 단계 입력은 `step-flow` 하나로 끝낸다(위 막대와 아래 버튼을 이미 갖고 있으니 `app-bar`, `bottom-cta`를 겹치지 않는다). 한 화면에 한 가지 일.
- **보고서**: `report-cover` → `takeaway` → 본문 `prose` + 차트(`figure`) → 부록 표. `paper` 테마, `toc`, `print`. 결론이 먼저다.
- **학습**: 목표 한 줄 → 설명과 `playground` 같은 직접 해 보기 → `quiz` → 요약. 새 개념마다 확인 질문 하나.
- **메신저로 보낼 파일**: 템플릿 `job-report`나 `report-data`에서 시작해 `inline`. 미리보기 창은 스크립트를 막기도 하므로 차트 데이터를 자식 `<table>`로 준다. `--fonts`를 빼면 200~600KB 가벼워지고 기본 글꼴로 보인다. 만든 파일을 `shot --pdf`로 다시 본다.

## 연출 배합
화면마다 셋을 나눠 배정한다. 넘치면 뺀다.
1. **주연 1개**: 셰이더, 3D, 큰 글자 효과, 스크롤 이야기 중 하나.
2. **조연 1~2종**: `reveal`(핵심 구역에만), `marker`, `number`, `path-draw`.
3. **손맛**: 버튼 `ripple`, 대표 카드 `tilt`나 `spotlight`, 메뉴 `glide-nav`.

주연끼리 어울리는 예: 차분한 신뢰 `contour, silk, hanji` / 물성과 공예 `moon-jar, voronoi-crack, woodgrain, ink` / 기술과 데이터 `dither, globe, ascii-field, lines-wave` / 축제 `confetti, metaballs, halftone-waves`.

사진이 제각각이면 `duotone`이나 `halftone`으로 묶는다. 사진이 없으면 가짜 상자 대신 `<gy-illust>`, `<gy-scenes-svg>`(풍경), `patterns`, 3D 오브제를 쓴다.

## 질문에 맞는 차트
| 묻는 것 | 차트 |
|---|---|
| 무엇이 큰가 | `bar`(이름이 길면 `orient="h"`), `pictogram` |
| 어떻게 변했나 | `line`, 순위는 `bump`, 두 시점은 `slope` |
| 무엇으로 이루어졌나 | `bar stack`, 6개 이하면 `donut`, 많으면 `treemap` |
| 어떻게 퍼져 있나 | `histogram`, `box`, `beeswarm` |
| 관계가 있나 | `scatter`, `hexbin`, `heatmap` |
| 어디로 흐르나 | `sankey`, `funnel`, `waterfall` |
| 어디서 일어나나 | `korea-tiles`, `world-map` |
| 언제 무엇을 하나 | `gantt`, `calendar-heat` |
| 목표에 얼마나 왔나 | `gauge`, `progress`, `ring` |

## 가벼움 지키기
스타일과 스크립트는 합쳐 수십 KB지만 **한글 글꼴이 200~600KB로 가장 크다**(쓴 글자 조각만, 첫 표시 뒤에 받아 글은 먼저 보인다). 더 줄이려면 `<html data-fonts="off">`로 기기 글꼴을 쓴다. 배포 전에 `init --scan`을 꼭 돌린다. three.js(약 160KB)는 3D를 쓸 때만 붙는다. 첫 화면에 3D가 꼭 필요하지 않으면 셰이더(`gy-fx` 2D, 몇 KB)로 대신한다. 이미지는 webp, 첫 화면 아래는 `loading="lazy"`.
