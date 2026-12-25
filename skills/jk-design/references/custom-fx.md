# 직접 만드는 효과: 셰이더와 3D

목록에 없는 장면이 필요할 때 쓴다. 페이지 스크립트에서 이름을 등록하고 `<gy-fx name="그 이름">`으로 놓는다. 크기와 해상도, 테마 색, 포인터, 화면 밖과 다른 탭에서 멈추기, 움직임 줄이기, WebGL이 없을 때의 대체 내용, 자원 정리는 호스트가 한다. 먼저 `search`로 비슷한 것이 있는지 본다. 색과 값만 바꾸면 되는 경우가 많다.

스크립트는 `gyeol.js` 다음에 `defer`로 부른다. three.js(약 165KB gzip)와 셰이더 도구는 효과가 화면에 가까워질 때 저절로 온다. 직접 불러올 필요가 없다.

## 1. 셰이더

`effect(uv, p)` 하나만 쓴다. 색과 투명도를 `vec4`로 돌려준다.

```html
<gy-fx name="tide" level="0.4" style="height:24rem"></gy-fx>
<script src="tide.js" defer></script>
```
```js
Gyeol.fx('tide', {
  params: {
    speed: { type: 'number', default: 1 },
    level: { type: 'number', default: 0.5 },
    foam: { type: 'color', default: 'fx-4' },
  },
  glsl: `
vec4 effect(vec2 uv, vec2 p) {
  float swell = snoise(vec2(p.x * .8 + u_time * .15, u_time * .1)) * .12 + snoise(vec2(p.x * 2.6 - u_time * .25, 4.)) * .03;
  swell += u_over * .12 * exp(-6. * pow(p.x - u_ptr.x, 2.));
  float depth = (u_level * 2. - 1.) + swell - p.y;
  vec3 sea = mix(u_c1, u_c2, smoothstep(0., 1.4, depth + .1 * fbm(p * 2. + u_time * .08)));
  float line = smoothstep(.05, .0, abs(depth - .02 - .02 * snoise(p * 9.)));
  vec3 color = mix(u_bg, sea, smoothstep(0., .01, depth));
  return vec4(mix(color, u_foam, line * .8), 1.);
}`,
});
```

| 이름 | 뜻 |
|---|---|
| `uv` | 0~1, 왼쪽 아래가 원점 |
| `p` | 가운데가 0, 위아래 -1~1. 가로는 비율만큼 넓어서 원이 찌그러지지 않는다 |
| `u_time` | 초. `speed` 파라미터가 이미 곱해져 있다. 다시 곱하지 않는다 |
| `u_c1`~`u_c4`, `u_bg`, `u_dark` | 테마의 효과 색(`colors`, `background` 속성으로 바뀐다), 어두운 화면이면 1 |
| `u_ptr`, `u_over` | 포인터 위치(`p`와 같은 좌표)와 속도 `zw`, 위에 있으면 1로 부드럽게 |
| `u_res`, `u_dpr` | 실제 픽셀 크기, 픽셀 배율 |
| `u_파라미터이름` | number와 bool은 `float`, color는 `vec3`, enum은 순서 번호(`float`). `-`는 `_`가 된다. string은 셰이더로 가지 않는다 |

바로 쓰는 함수: `hash21(vec2)`, `hash22(vec2)`, `snoise(vec2)`(-1~1), `fbm(vec2)`, `rot(각도)`, `bayer8(gl_FragCoord.xy)`. 색은 sRGB 값 그대로 섞고 돌려준다. 알파는 미리 곱하지 않는다. 직접 `uniform`을 선언했으면 `frame(u, ctx, t) { u.set('u_heat', 0.7); }`에서 넣는다. 값은 숫자나 2~4개짜리 배열이다.

사진에 거는 필터는 `Gyeol.media('이름', { params, glsl })`과 `<gy-media fx="이름"><img alt="..."></gy-media>`다. `effect(vec2 uv)` 하나만 받고 `src(uv)`로 사진을 읽는다. `u_ptr`은 `uv` 좌표이며 `u_hover`, `u_progress`, `u_scroll`이 더 있다.

## 2. 3D 장면

`three(api, T)`에서 물체를 만들고 `frame`을 돌려준다. `T`에 three.js의 이름이 들어 있다.

```html
<gy-fx name="wheel" role="img" aria-label="물레 위에서 도는 사발" style="height:28rem"></gy-fx>
<script src="wheel.js" defer></script>
```
```js
Gyeol.fx('wheel', {
  params: {
    speed: { type: 'number', default: 1 },
    glaze: { type: 'color', default: 'fx-1' },
    beat: { type: 'number', default: 0 },
  },
  fov: 30, env: true,
  three({ root, scene, camera, ctx, col, G }, T) {
    const wall = [[0, 0], [0.45, 0], [0.5, 0.12], [1.05, 0.7], [1.2, 1.15], [1.14, 1.15], [0.98, 0.72], [0.42, 0.2], [0, 0.16]];
    const profile = new T.CatmullRomCurve3(wall.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'centripetal').getPoints(80);
    const bowl = new T.Mesh(new T.LatheGeometry(profile.map((v) => new T.Vector2(Math.max(0, v.x), v.y)), 96), new T.MeshPhysicalMaterial({ side: T.DoubleSide, roughness: 0.35, clearcoat: 0.6 }));
    const disc = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 0.08, 96), new T.MeshStandardMaterial({ roughness: 0.8 }));
    disc.position.y = -0.05; root.add(bowl, disc); root.position.y = -0.45;
    const lamp = new T.DirectionalLight('#fff', 2); lamp.position.set(-3, 4, 3); scene.add(lamp);
    /* 장마다 카메라 자리: 옆, 위, 가까이 */
    const shots = [[0, 1.6, 6], [0, 7.2, 3.6], [2.2, 1.3, 4.4]].map((a) => new T.Vector3(...a)), at = new T.Vector3();
    const update = () => { bowl.material.color.copy(col(ctx.params.glaze)); disc.material.color.copy(col('surface-3')); };
    update();
    return {
      update,
      frame(t) {
        root.rotation.y = t * 0.8;
        const b = G.clamp(ctx.params.beat, 0, shots.length - 1), i = Math.min(shots.length - 2, Math.floor(b));
        camera.position.copy(at.lerpVectors(shots[i], shots[i + 1], b - i)); camera.lookAt(0, 0, 0);
      },
    };
  },
});
```

- `api`: `scene`, `root`(물체를 담는 묶음), `camera`(원근), `renderer`, `ctx`, `G`, `col('토큰이나 색')`과 `fxColors()`(three의 `Color`), `studio()`(테마 색 조명 환경).
- 이름 옆에 적는 설정: `fov`(35), `z`(카메라 거리 6), `env: true`(금속과 유약에 비칠 조명 환경), `tone: false`(색을 그대로), `alpha: false`(불투명), `antialias`.
- 돌려줄 수 있는 것: `frame(t, dt)`, `resize(w, h)`, `update(params)`(속성이나 테마가 바뀔 때. 색은 여기서 넣는다), `render()`(직접 그릴 때), `destroy()`(직접 건 리스너와 타이머. 형상, 재질, 텍스처는 알아서 지운다).
- 셰이더는 WebGL2(GLSL ES 3.00)다. 배열 상수, `v[k & 3]`, 정수 비트 연산을 쓸 수 있다.
- 유니폼 하나는 숫자 4개까지다. 물방울 16개처럼 상태가 많으면 `vec4` 네 개로 나눠 담고 `frame`에서 갱신한다.
- 이미지나 글꼴을 기다려야 하면 `async three(api, T)`로 쓴다.

## ctx

| 이름 | 뜻 |
|---|---|
| `host`, `canvas` | `gy-fx` 요소와 그 안의 캔버스. 자식 요소는 `ctx.host.querySelector()` |
| `params` | 지금 파라미터 값. 속성이 바뀌면 새 객체가 된다. 구조 분해해 두지 말고 매번 `ctx.params.x`로 읽는다 |
| `width`, `height`, `dpr` | CSS 픽셀 크기, 그리는 배율 |
| `pointer` | `x`, `y`(0~1, 왼쪽 위가 원점, 부드럽게 따라온다), `vx`, `vy`, `over`, `down` |
| `color('primary')`, `colors()` | `[r,g,b,a]` 0~1. `colors()`는 효과 색 네 개와 `.bg` |
| `dark`, `reduced`, `low` | 어두운 화면, 움직임 줄이기, 느린 기기나 데이터 절약 |
| `redraw()` | 한 장 다시 그리기. 멈춰 있을 때 직접 바꾼 값을 보이려면 부른다 |

`{ glsl }`이나 `{ three }` 대신 `{ setup(ctx) }`를 주면 캔버스를 직접 쓴다(2D도 된다). `{ frame, resize, update, destroy }`를 돌려준다. `glsl`과 `three`는 이것을 대신 써 주는 것이다.

## 값 바꾸기와 스크롤 카메라

파라미터는 곧 속성이다. `el.setAttribute('level', 0.8)`이면 다음 장면에 반영된다. 스크롤마다 불러도 된다. 테마 색은 다시 계산하지 않는다.

스크롤은 `journey`에 맡기는 것이 가장 쉽다. `params`에 `beat`를 두면 소수 장 번호(0, 0.4, 1 ...)가, `progress`를 두면 0~1이 들어온다. 쉬는 구간, `#id` 이동, 움직임 줄이기, WebGL이 없을 때를 알아서 처리한다.

```html
<gy-journey>
  <div class="gy-journey-stage"><gy-fx name="wheel"></gy-fx></div>
  <section class="gy-journey-beat" id="throw"><h2 class="gy-title">가운데 잡기</h2><p>흙을 물레 한가운데에 붙입니다.</p></section>
  <section class="gy-journey-beat" id="open"><h2 class="gy-title">구멍 내기</h2><p>엄지로 천천히 눌러 바닥을 만듭니다.</p></section>
  <section class="gy-journey-beat" id="lift"><h2 class="gy-title">끌어 올리기</h2><p>안팎을 맞잡고 벽을 세웁니다.</p></section>
</gy-journey>
```

직접 연결할 때는 진행을 속성에 넣는다. 돌아오는 함수를 부르면 풀린다.

```js
const stop = Gyeol.progress(section, (v) => fx.setAttribute('beat', v * 2), { from: 0, to: 1 }); // 붙어 있는 긴 구역
```

## 대체 내용

```html
<gy-fx name="wheel" style="height:28rem">
  <img data-fallback src="bowl.webp" alt="물레 위의 흰 사발" width="800" height="600">
</gy-fx>
```
`data-fallback`은 WebGL이 없거나 효과가 실패했을 때 보인다. 다른 자식이 없으면 준비되기 전에도 보인다. 이때 `gy-fx`의 `height`는 풀려 내용만큼만 차지한다. 높이를 지키려면 `min-height`를 준다. 대체 내용도 다른 자식도 없는 `transparent` 효과는 자리를 접는다. `gy-media`에서는 사진 대신 보이며, 두지 않으면 원래 사진이 남는다. 셰이더나 장면을 등록할 때 `fallback(host, params)`가 요소를 돌려주게 해도 된다.

확인하려면 `chrome --disable-gpu --disable-software-rasterizer`로 연다. 콘솔에는 안내 한 줄만 남는다. `gy-fx`에서 `gy:live`(나옴), `gy:fallback`(대체됨) 이벤트가 난다.

## 쓸 수 있는 three.js 이름

`Gyeol.fx` 밖에서 필요하면 `await Gyeol.need('three')` 뒤에 `Gyeol.lib.three`에서 꺼낸다(셰이더 도구는 `'gl'`과 `Gyeol.lib.gl`의 `shader`, `filter`, `pass`, `context`, `texture`, `GLSL`). 크기를 줄이려고 고른 이름만 들어 있고, 없는 이름은 `undefined`다. 전체는 `Object.keys(Gyeol.lib.three)`로 본다.

- 물체: Object3D, Group, Mesh, InstancedMesh, Points, Line, LineLoop, LineSegments, Sprite, Scene, PerspectiveCamera, OrthographicCamera, Fog, FogExp2
- 형상: Box, Sphere, Plane, Circle, Ring, Cylinder, Cone, Capsule, Torus, TorusKnot, Icosahedron, Octahedron, Tetrahedron, Dodecahedron, Lathe, Tube, Shape, Extrude, Edges, Wireframe (모두 뒤에 `Geometry`). BufferGeometry, InstancedBufferGeometry, BufferAttribute, Float32BufferAttribute, InstancedBufferAttribute
- 선: Shape, Path, CatmullRomCurve3, CubicBezierCurve3, QuadraticBezierCurve3, LineCurve3
- 재질: MeshBasic, MeshLambert, MeshStandard, MeshPhysical, MeshMatcap, MeshToon, MeshNormal, MeshDepth, Shader, RawShader, Points, LineBasic, LineDashed, Sprite, Shadow (모두 뒤에 `Material`)
- 빛: AmbientLight, HemisphereLight, DirectionalLight, PointLight, SpotLight
- 계산: Vector2, Vector3, Vector4, Matrix3, Matrix4, Quaternion, Euler, Color, Box3, Sphere, Plane, Ray, Raycaster, Spherical, Frustum, MathUtils
- 텍스처: Texture, DataTexture, CanvasTexture, VideoTexture, TextureLoader, WebGLRenderTarget, RepeatWrapping, ClampToEdgeWrapping, MirroredRepeatWrapping, NearestFilter, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RedFormat, FloatType, HalfFloatType, UnsignedByteType, SRGBColorSpace
- 섞기: FrontSide, BackSide, DoubleSide, NoBlending, NormalBlending, AdditiveBlending, SubtractiveBlending, MultiplyBlending, CustomBlending, Add/Subtract/ReverseSubtract/Min/Max + `Equation`, Zero/One/SrcColor/SrcAlpha/DstColor/DstAlpha + `Factor`, OneMinusSrcColor/OneMinusSrcAlpha/OneMinusDstColor/OneMinusDstAlpha + `Factor`

들어 있지 않은 것: 모델 불러오기(GLTFLoader), OrbitControls, 후처리(EffectComposer), 애니메이션 믹서, 소리. 필요하면 three.js 전체를 따로 불러와 `setup(ctx)`에서 쓴다. 두 벌이 함께 실리므로 되도록 피한다.

## 한계와 요령

- 한 페이지에 동시에 살아 있는 효과는 여덟 개까지다. 넘으면 보이지 않는 것부터 쉬고, 보이는 것이 아홉 개면 하나는 비어 있다.
- 해상도는 화면 배율 1.75, 약 260만 픽셀에서 자르고 느리면 더 낮춘다. 무거운 셰이더는 정의에 `maxPixels: 1.2e6`을 적거나 속성 `quality="0.6"`을 준다.
- 화면을 벗어나 6초가 지나면 자원을 버리고, 돌아오면 처음부터 다시 만든다. 이어져야 하는 상태는 장면 밖에 둔다.
- 움직임 줄이기에서는 한 장면만 그린다. 속성이 바뀌면 다시 그린다. 시간이 0일 때가 아니라 8초쯤의 모습이다(`start`로 바꾼다).
- 밝은 화면에서 `AdditiveBlending`은 하얗게 사라진다. `ctx.dark`로 나누거나 `CustomBlending`에 `blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor`를 쓰고 알파를 바꾼다.
- 색을 코드에 박지 않는다. `u_c1`이나 `col()`에서 받으면 여덟 테마와 밝기 전환을 따른다.
- `role`을 주지 않은 `gy-fx`는 장식으로 보고 스크린리더에서 숨긴다. 뜻이 있으면 `role="img"`와 `aria-label`을 준다.
- GLSL 오류는 줄 번호가 붙은 전체 코드와 함께 콘솔에 나온다. 배포 전에 콘솔을 확인한다.
