# 기존 페이지 살리기

jk-design의 CSS는 모두 레이어(`@layer gy.*`) 안에 있다. 레이어 밖에 있는 기존 CSS는 **항상** 이긴다. 그래서 두 줄과 `gy-*` 클래스만 넣으면 거의 바뀌지 않고, 다크 모드에서는 흰 배경에 흰 글자가 생기기도 한다. 기존 CSS를 비워 둔 레이어 `gy.legacy`에 넣으면 된다. 파일은 고치지 않는다.

```html
<link rel="stylesheet" href="gyeol/gyeol.css">
<!-- 전: <link rel="stylesheet" href="site.css"> -->
<style>@import url("site.css") layer(gy.legacy);</style>
<script src="gyeol/gyeol.js" defer></script>
```

이제 우선순위는 `jk-design 기본값 < 기존 CSS < jk-design 컴포넌트(gy-*) < 레이어 밖의 새 CSS`. 기존 클래스는 그대로 살아 있고, `gy-*`를 붙인 곳만 바뀐다. 단, 기존 CSS의 `!important`는 레이어 안에서 오히려 더 강해지므로 부딪히면 그 줄만 따로 다룬다.

## 순서
1. **지금 동작을 적어 둔다.** 폼 제출, 검증 문구, 필터, 메뉴, 스크립트가 찾는 id와 class. 고친 뒤 같은 목록을 다시 해 본다.
2. `<html data-theme="..." data-mode="light">`로 시작한다. 기존 색을 토큰으로 다 옮기기 전에는 다크 모드를 켜지 않는다.
3. 브랜드 색: `:root { --gy-primary: #0b6e4f; }`. 차트까지 맞추려면 `--gy-c1`도, 배경 효과(`gy-fx`)까지 맞추려면 `--gy-fx-1`, `--gy-fx-2`도 함께.
4. 기존 class와 id는 **지우지 말고** `gy-*`를 더한다. `class="btn btn-primary gy-btn" data-variant="primary"`.
5. 큰 것부터: 글자와 여백(`gy-section`, `gy-container`, `gy-title`) → 폼 → 표 → 버튼 → 연출 하나.
6. 다 옮겼으면 `data-mode`를 빼고 `shot`으로 어두운 화면을 본다.

## 부트스트랩류 이름과 짝
| 기존 | jk-design |
|---|---|
| `.btn .btn-primary` | `gy-btn` + `data-variant="primary"` |
| `.btn-outline-*`, `.btn-link` | `gy-btn`, `data-variant="ghost"` |
| `.form-group > label + .form-control` | `gy-field` 안에 `gy-input`, `gy-textarea`, `gy-select` |
| `.form-check` | `checkbox`, `radio` |
| `.table`, `.table-responsive` | `gy-table`, `gy-table-wrap` |
| `.card`, `.alert`, `.badge` | `gy-card`, `gy-alert`, `gy-badge` |
| `.modal`, `.nav-tabs`, `.navbar` | `<dialog class="gy-dialog">`, `<gy-tabs>`, `<gy-navbar>` 또는 `gy-site-header` |

정확한 구조는 `show`로 확인한다.

## 자주 걸리는 것
- `gy-*`가 정하지 않는 속성은 **기존 값이 남는다**. 표의 `border-top`(줄이 두 겹), 입력의 `box-shadow`(파란 번짐), 버튼의 `margin`, `box-shadow`, `text-transform`이 흔하다. 레이어 밖에서 지운다: `.table :is(th, td) { border-top: 0; } .form-control { box-shadow: none; }`
- 기존 `body`의 글꼴과 색도 jk-design 기본값을 이긴다. 레이어 밖에 한 줄: `body { font-family: var(--gy-font-body); color: var(--gy-text); background: var(--gy-bg); }`
- 스크립트가 클래스를 바꿔 여는 모달(`className = 'modal in'`)은 `<dialog class="gy-dialog">`로 바꾸면 안 보인다. 스크립트를 그대로 두려면 이렇게 잇는다.
  ```js
  const old = document.querySelector('#editModal'), dlg = old.closest('dialog') || old; let back; // old는 <dialog> 안에 둔다
  new MutationObserver(() => { const on = old.classList.contains('in'); if (on && !dlg.open) { back = document.activeElement; dlg.showModal(); } else if (!on && dlg.open) { dlg.close(); back?.focus(); } }).observe(old, { attributes: true, attributeFilter: ['class'] });
  ```
- 제목을 눌러 정렬하는 표에는 `data-stack`을 쓰지 않는다. 좁은 화면에서 제목 줄이 사라진다. 가로로 밀게 두거나 `gy-data-table`로 옮긴다.
- 스크립트가 `el.className = 'btn btn-sm'`처럼 통째로 바꾸면 `gy-btn`이 사라진다. 스크립트를 고칠 수 없으면 레이어 밖에 그 이름용 CSS를 토큰으로 몇 줄 쓴다: `.btn { background: var(--gy-surface); color: var(--gy-text); }`.
- 화면의 글자를 읽는 테스트나 스크립트가 있으면 숫자나 글자를 움직이는 요소로 바꾸기 전에 확인한다.
- 폼이 자체 검증(`novalidate` + `onsubmit`)을 하면 그대로 두고 모양만 입힌다.
- React 18까지는 요소의 문자열 속성만 믿을 수 있다. 객체는 `ref`로 넣고 이벤트도 `ref`에서 붙인다. `className` 대신 `class`를 쓴다(gy- 요소에 한해).
