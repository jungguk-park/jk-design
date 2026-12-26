# jk-design

코드 안의 이름은 Gyeol(결), 접두사는 `gy-`.

버튼부터 셰이더, 3D, 차트, 완성 페이지까지 담은 범용 웹 디자인 시스템. 빌드 없이 HTML에 두 줄을 붙이면 쓰인 것만 불러온다.

```html
<link rel="stylesheet" href="gyeol/gyeol.css">
<script src="gyeol/gyeol.js" defer></script>
```

- **보기**: 저장소를 새로 받았으면 먼저 `npm ci && npm run build && node tools/tokens.mjs`(토큰 내보내기는 Playwright Chromium 필요). `site/index.html`을 브라우저로 연다. 이미지·영상 효과까지 보려면 `npx serve .` 후 `/site/`.
- **에이전트 스킬로 쓰기**: 아래 “스킬 설치”.
- **직접 쓰기**: `node cli/gyeol.mjs` (list, search, show, templates, new, init, inline, check, shot)

## 스킬 설치

완성된 스킬이 `skills/jk-design/`에 들어 있어 빌드 없이 설치된다. 명령 실행에는 Node.js가 필요하다.

```bash
git clone https://github.com/jungguk-park/jk-design.git
mkdir -p ~/.claude/skills && cp -r jk-design/skills/jk-design ~/.claude/skills/
```

모든 프로젝트의 기본 디자인 기준으로도 쓰려면, 스킬 안의 `DESIGN.md`를 전역에 연결하고 `~/.claude/CLAUDE.md`에 “화면을 만들 때 `~/.claude/DESIGN.md`를 읽는다”고 적는다.

```bash
ln -s skills/jk-design/DESIGN.md ~/.claude/DESIGN.md
```

`SKILL.md`를 읽는 다른 에이전트는 그 에이전트의 스킬 폴더에 같은 폴더를 복사한다. 설치 후 “jk-design으로 카페 홈페이지 만들어줘”처럼 부른다.

## 구조

| 위치 | 내용 |
|---|---|
| `src/core` | 토큰, 기본 스타일, 배치, 로더(런타임) |
| `src/themes` | 테마 7개 (기본 테마는 토큰 자체) |
| `src/lib` | 효과, WebGL, Three.js, 차트의 공용 호스트 |
| `src/items/<분류>/<이름>` | 항목 하나 = 폴더 하나 |
| `templates` | 완성 페이지 |
| `site` | 카탈로그 |
| `skill`, `cli` | 스킬 문서와 명령의 원본 |
| `skills/jk-design` | 설치용 스킬 완성본 (생성물, `npm run skill`) |
| `tools` | 빌드, 촬영, 검사, 썸네일, 토큰 내보내기 |
| `dist` | 배포 파일 (생성물, 저장소에는 없음) |

## 고치고 내보내기

```bash
npm run build                              # dist/
npm run shot -- button,line --out /tmp/x --theme noir --mode dark
npm test -- contrast                       # 테마 8 x 모드 2 대비
npm test -- items --shard 1/4              # 모든 데모: 오류, 넘침, 접근성
npm test -- items --gl --shard 1/4         # WebGL 항목
npm test -- templates && npm test -- budget
npm test -- core                           # 런타임과 토큰: 모달 키보드, 동작 정리, 테마 이벤트, 움직임 줄이기, 인쇄
GY_BROWSER=firefox npm test -- core        # 다른 엔진으로 (firefox, webkit). 모든 검사에 쓸 수 있다
node tools/tokens.mjs                      # tokens.json, tailwind.css
npm run site -- --thumbs                   # 카탈로그 데이터와 썸네일
npm run skill                              # skills/jk-design 갱신, 이 PC에 설치, build/jk-design.zip
```

항목을 추가하는 법은 `docs/CONTRACT.md`. 폴더를 넣고 빌드하면 카탈로그, 검색, 스킬, 테스트에 자동으로 들어간다.

지원 하한: Chrome 136, Safari 18.3, Firefox 133(2025년 초). 그보다 오래된 브라우저에서는 계산되는 색(`--gy-on-*`, `--gy-*-text`)이 풀리지 않아 화면이 깨진다. 이유는 `docs/CONTRACT.md` 8번. 외부 소프트웨어와 글꼴의 조건은 `skills/jk-design/dist/LICENSES.txt`.
