# jk-design: 전역 디자인 가이드

> 옅은 비색(청자 빛) 바탕에 짙은 청록 하나, 주홍은 한 점. 조용한 화면에서 한 곳만 화려하다.

사람이 볼 화면을 만들거나 고칠 때의 기본 기준이다. 웹은 스킬이 부품까지 제공하고, 웹이 아닌 곳(Android, iOS, 데스크톱, 문서, 슬라이드)은 아래 값을 그 환경의 방식으로 옮긴다.

## 언제 무엇을 따르나

1. 사용자가 이번에 요청한 것
2. 그 프로젝트의 규칙: 프로젝트의 DESIGN.md나 지침이 가리키는 디자인 문서, 브랜드 색, 이미 자리 잡은 스타일
3. 이 문서

2번이 있으면 색과 모양은 그쪽을 따르고, 이 문서에서는 아래 “원칙”과 “접근성”만 가져온다. 화면과 상관없는 작업에는 쓰지 않는다. 부탁받지 않은 화면을 이 스타일로 바꾸지도 않는다.

## 웹이면 스킬을 쓴다

`jk-design` 스킬에 완성된 부품, 차트, 셰이더, 3D, 템플릿이 있다. 직접 만들기 전에 찾는다.

```bash
G="node $HOME/.claude/skills/jk-design/gyeol.mjs"
$G search 가격 비교      # 용도로 찾기
$G show pricing          # 쓰는 법과 복사할 HTML
$G templates             # 완성 페이지
$G check page.html       # 만든 뒤 검사
$G shot page.html -o shots
```

순서와 문법은 스킬의 `SKILL.md`에 있다. 웹 CSS에는 색을 직접 적지 말고 `var(--gy-…)`를 쓴다.

## 원칙

- **화려함은 한 곳에 몰아준다.** 화면마다 눈길을 끄는 연출은 하나. 업무 화면에는 배경 효과를 쓰지 않는다.
- **주된 버튼은 한 구역에 하나.** 나머지는 테두리 버튼이나 글자 버튼.
- **층은 면의 색과 가는 선으로 나눈다.** 그림자는 모달과 메뉴처럼 실제로 떠 있는 것에만.
- **흔한 인상을 피한다.** 보라-파랑 그라데이션, 가운데 제목 아래 같은 카드 세 장, 제목 위 알약 배지, 왼쪽 색 띠 카드, 모든 구역 페이드업, 의미 없는 통계 네 칸, 이모지 아이콘을 쓰지 않는다. 구역마다 정렬과 비율을 바꾼다.
- **내용이 진짜여야 한다.** 구체적인 이름과 사실로 쓴다. 지어낸 수치나 후기는 예시라고 밝힌다.
- **버튼에는 눌렀을 때 일어날 일을 적는다.** “확인”보다 “예약 취소하기”.
- **빈 화면, 불러오는 중, 오류도 만든다.** 오류에는 다음에 할 일을 적는다.

## 색 (기본 테마)

| 토큰 | 밝음 | 어두움 | 쓰임 |
|---|---|---|---|
| `--gy-bg` | `{{gyeol.light.bg}}` | `{{gyeol.dark.bg}}` | 페이지 바탕 |
| `--gy-surface` | `{{gyeol.light.surface}}` | `{{gyeol.dark.surface}}` | 카드, 입력, 표 |
| `--gy-surface-2` | `{{gyeol.light.surface-2}}` | `{{gyeol.dark.surface-2}}` | 표 머리, 읽기 전용, 한 단계 들어간 면 |
| `--gy-surface-3` | `{{gyeol.light.surface-3}}` | `{{gyeol.dark.surface-3}}` | 이미지 자리, 가장 진한 중립 면 |
| `--gy-overlay` | `{{gyeol.light.overlay}}` | `{{gyeol.dark.overlay}}` | 모달, 메뉴처럼 떠 있는 면 |
| `--gy-text` | `{{gyeol.light.text}}` | `{{gyeol.dark.text}}` | 제목과 본문 |
| `--gy-text-2` | `{{gyeol.light.text-2}}` | `{{gyeol.dark.text-2}}` | 설명, 보조 본문 |
| `--gy-text-3` | `{{gyeol.light.text-3}}` | `{{gyeol.dark.text-3}}` | 도움말, 자리표시 글, 시각 |
| `--gy-line` | `{{gyeol.light.line}}` | `{{gyeol.dark.line}}` | 카드와 표의 가는 선 |
| `--gy-line-2` | `{{gyeol.light.line-2}}` | `{{gyeol.dark.line-2}}` | 입력과 버튼의 테두리 |
| `--gy-primary` | `{{gyeol.light.primary}}` | `{{gyeol.dark.primary}}` | 주된 행동, 선택됨 |
| `--gy-on-primary` | `{{gyeol.light.on-primary}}` | `{{gyeol.dark.on-primary}}` | primary 위의 글자 |
| `--gy-primary-text` | `{{gyeol.light.primary-text}}` | `{{gyeol.dark.primary-text}}` | 바탕 위에 놓는 브랜드 색 글자, 링크, 초점 테두리 |
| `--gy-primary-soft` | `{{gyeol.light.primary-soft}}` | `{{gyeol.dark.primary-soft}}` | 선택된 줄, 옅은 버튼 |
| `--gy-accent` | `{{gyeol.light.accent}}` | `{{gyeol.dark.accent}}` | 한 화면에 한 점. 놓치면 안 되는 것 |
| `--gy-accent-text` | `{{gyeol.light.accent-text}}` | `{{gyeol.dark.accent-text}}` | 바탕 위에 놓는 강조색 글자 |
| `--gy-success` | `{{gyeol.light.success}}` | `{{gyeol.dark.success}}` | 성공 |
| `--gy-warning` | `{{gyeol.light.warning}}` | `{{gyeol.dark.warning}}` | 주의 |
| `--gy-danger` | `{{gyeol.light.danger}}` | `{{gyeol.dark.danger}}` | 오류, 되돌릴 수 없는 행동 |
| `--gy-info` | `{{gyeol.light.info}}` | `{{gyeol.dark.info}}` | 안내 |

어두운 모드는 밝은 색을 뒤집은 것이 아니라 따로 고른 값이다. 둘 다 만든다.

**차트**: 항목 색은 아래 순서대로 쓰고 돌려 쓰지 않는다. 9개째부터는 “기타”로 묶는다. 크기를 나타낼 때는 한 색의 진하기(`{{gyeol.light.seq-0}}` → `{{gyeol.light.seq-1}}`, 어두움 `{{gyeol.dark.seq-0}}` → `{{gyeol.dark.seq-1}}`)만 쓴다. 축 두 개짜리 차트는 만들지 않는다.

| 순서 | 밝음 | 어두움 |
|---|---|---|
| 1 | `{{gyeol.light.c1}}` | `{{gyeol.dark.c1}}` |
| 2 | `{{gyeol.light.c2}}` | `{{gyeol.dark.c2}}` |
| 3 | `{{gyeol.light.c3}}` | `{{gyeol.dark.c3}}` |
| 4 | `{{gyeol.light.c4}}` | `{{gyeol.dark.c4}}` |
| 5 | `{{gyeol.light.c5}}` | `{{gyeol.dark.c5}}` |
| 6 | `{{gyeol.light.c6}}` | `{{gyeol.dark.c6}}` |
| 7 | `{{gyeol.light.c7}}` | `{{gyeol.dark.c7}}` |
| 8 | `{{gyeol.light.c8}}` | `{{gyeol.dark.c8}}` |

## 글자

- **본문과 제목**: Pretendard Variable. 없으면 시스템 고딕(Apple SD Gothic Neo, Noto Sans KR, Malgun Gothic)
- **명조**: Hahmlet Variable. 긴 글이나 `paper` 테마
- **고정폭**: Geist Mono Variable. 코드와 기계 값
- **굵기**: 본문 400, 버튼과 라벨 550, 강조 680, 큰 제목 720. 가변 글꼴이 아니면 400 / 500 / 700 / 700

| 쓰임 | 토큰 | 크기 | 줄 간격 |
|---|---|---|---|
| 각주, 도움말 | `fs-xs` | 12px | 1.55 |
| 버튼, 입력, 표 | `fs-sm` | 14px | 1.4~1.5 |
| 본문 | `fs-md` | 16px | 1.65 |
| 카드 제목 | `fs-lg` | 18px | 1.35 |
| 도입 문장 | `fs-xl` | 20~22px | 1.55 |
| 작은 제목 | `fs-2xl` | 23~30px | 1.35 |
| 구역 제목 | `fs-3xl` | 28~42px | 1.12 |
| 첫 화면 제목 | `fs-4xl`~`fs-6xl` | 34~128px | 1.02~1.12 |

범위는 좁은 화면에서 넓은 화면까지다. 한글은 단어 중간에서 줄이 바뀌지 않게 한다(`word-break: keep-all`). 숫자를 세로로 비교하는 곳은 고정폭 숫자(`tabular-nums`)로 맞춘다.

## 간격과 모양

- **간격**: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96px만 쓴다. 관련 있는 것은 가깝게, 구역 사이는 56~128px
- **본문 폭**: 최대 1200px. 읽는 글은 한 줄 38자 안팎
- **모서리**: 태그 4~6px, 버튼과 입력 10px, 카드와 모달 16px, 큰 판 26px
- **그림자**: 떠 있는 것만. 메뉴 `0 10px 24px -8px`, 모달 `0 28px 56px -16px`. 검정이 아니라 청록이 도는 짙은 색을 16~26%로

## 부품

| 부품 | 규격 |
|---|---|
| 버튼 | 높이 42px(작게 32, 크게 52), 좌우 여백은 높이의 0.42배, 모서리 10px, 14px 굵기 550. 주 버튼 `primary` 채움, 보조 `surface` + `line-2` 테두리, 되돌릴 수 없는 행동만 `danger` |
| 입력 | 높이 42px, `surface` 바탕, `line-2` 테두리, 모서리 10px. 라벨은 항상 위에 보이게. 오류는 테두리 `danger`와 아래의 글 |
| 카드 | `surface` 바탕, `line` 1px 테두리, 모서리 16px, 안쪽 여백 24px, 그림자 없음 |
| 표 | 머리 `surface-2` 12px, 칸 14px에 위아래 12px 좌우 16px, 가로선만, 숫자는 오른쪽 정렬 |
| 모달 | 폭 512px(작게 384, 크게 736), `overlay` 바탕, 모서리 16px. Esc로 닫히고 초점이 돌아온다 |
| 아이콘 | Lucide 선 아이콘. 글자 없는 버튼에는 이름을 붙인다 |

## 움직임

- **시간**: 누름과 색 변화 120ms, 나타남 220ms, 모달 420ms, 큰 장면 900ms
- **곡선**: `cubic-bezier(0.22, 0.8, 0.24, 1)`. 튕김은 손으로 만지는 것에만
- 기기의 “움직임 줄이기” 설정을 따른다. 움직임이 없어도 내용이 모두 보여야 한다.

## 접근성

- 글자 대비는 4.5:1 이상, 큰 글자와 테두리는 3:1 이상
- 색만으로 뜻을 전하지 않는다. 상태에는 글이나 아이콘을 함께 쓴다.
- 키보드만으로 모두 쓸 수 있고, 초점은 2px 테두리로 보인다.
- 손가락으로 누르는 곳은 44px 이상
- 375px 폭에서 가로로 넘치지 않는다.

## 테마

내용에 더 맞는 인상이 있으면 고른다. 웹은 `<html data-theme="이름">`이면 된다. 값은 바탕 / 주색 / 강조색.

| 이름 | 인상 | 맞는 일 | 밝음 | 어두움 |
|---|---|---|---|---|
| `gyeol` | 기본 | 범용, 문화, 공공, 서비스 | `{{gyeol.light.bg}}` / `{{gyeol.light.primary}}` / `{{gyeol.light.accent}}` | `{{gyeol.dark.bg}}` / `{{gyeol.dark.primary}}` / `{{gyeol.dark.accent}}` |
| `studio` | 평평한 흰 면, 보라 하나 | 도구, SaaS, 업무 | `{{studio.light.bg}}` / `{{studio.light.primary}}` / `{{studio.light.accent}}` | `{{studio.dark.bg}}` / `{{studio.dark.primary}}` / `{{studio.dark.accent}}` |
| `noir` | 흑연, 상아색, 텅스텐 조명 | 전시, 영상, 제품 공개 | `{{noir.light.bg}}` / `{{noir.light.primary}}` / `{{noir.light.accent}}` | `{{noir.dark.bg}}` / `{{noir.dark.primary}}` / `{{noir.dark.accent}}` |
| `paper` | 한글 명조, 청먹 | 보고서, 긴 글, 학습 | `{{paper.light.bg}}` / `{{paper.light.primary}}` / `{{paper.light.accent}}` | `{{paper.dark.bg}}` / `{{paper.dark.primary}}` / `{{paper.dark.accent}}` |
| `block` | 굵은 테두리, 포스터 색 | 행사, 청년, 교육 | `{{block.light.bg}}` / `{{block.light.primary}}` / `{{block.light.accent}}` | `{{block.dark.bg}}` / `{{block.dark.primary}}` / `{{block.dark.accent}}` |
| `glass` | 색 위의 반투명 판 | 위젯, 미디어 | `{{glass.light.bg}}` / `{{glass.light.primary}}` / `{{glass.light.accent}}` | `{{glass.dark.bg}}` / `{{glass.dark.primary}}` / `{{glass.dark.accent}}` |
| `mono` | 고정폭, 각진 계기판 | 개발 도구, 모니터링 | `{{mono.light.bg}}` / `{{mono.light.primary}}` / `{{mono.light.accent}}` | `{{mono.dark.bg}}` / `{{mono.dark.primary}}` / `{{mono.dark.accent}}` |
| `mallow` | 둥글고 넉넉함 | 소비자용 모바일 | `{{mallow.light.bg}}` / `{{mallow.light.primary}}` / `{{mallow.light.accent}}` | `{{mallow.dark.bg}}` / `{{mallow.dark.primary}}` / `{{mallow.dark.accent}}` |

## 웹이 아닌 곳

테마 8개의 모든 색(sRGB)과 크기는 `~/.claude/skills/jk-design/dist/tokens.json`에 있다. 필요한 테마만 읽어 그 환경의 색, 글자, 치수 자원으로 옮긴다. px는 Android의 dp/sp, iOS의 pt로 그대로 쓴다.

## 끝내기 전에

밝음과 어두움, 넓은 화면과 375px을 실제로 띄워 눈으로 본다. 주요 버튼을 눌러 본다. 보지 않은 것은 보지 않았다고 말한다.
