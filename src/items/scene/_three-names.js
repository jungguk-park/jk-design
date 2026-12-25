/* Names pages need in their own scenes although no item uses them. The build collects every name imported
   from three in item code into lib/three, so this list is all it takes. Documented in skill/references/custom-fx.md. */
import {
  BackSide, FrontSide, DoubleSide, NoBlending, NormalBlending, AdditiveBlending, SubtractiveBlending, MultiplyBlending, CustomBlending,
  AddEquation, SubtractEquation, ReverseSubtractEquation, MinEquation, MaxEquation, ZeroFactor, OneFactor, SrcColorFactor, OneMinusSrcColorFactor, SrcAlphaFactor, OneMinusSrcAlphaFactor, DstColorFactor, OneMinusDstColorFactor, DstAlphaFactor, OneMinusDstAlphaFactor,
  RepeatWrapping, ClampToEdgeWrapping, MirroredRepeatWrapping, NearestFilter, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RedFormat, FloatType, HalfFloatType, UnsignedByteType, SRGBColorSpace, NoToneMapping,
  MathUtils, Vector2, Vector3, Vector4, Quaternion, Euler, Matrix3, Matrix4, Color, Box3, Sphere, Plane, Ray, Raycaster, Spherical, Frustum,
  Object3D, Group, Mesh, InstancedMesh, Points, Line, LineLoop, LineSegments, Sprite, Scene, PerspectiveCamera, OrthographicCamera, WebGLRenderTarget, Fog, FogExp2,
  BufferGeometry, InstancedBufferGeometry, BufferAttribute, Float32BufferAttribute, InstancedBufferAttribute,
  BoxGeometry, SphereGeometry, PlaneGeometry, CircleGeometry, RingGeometry, CylinderGeometry, ConeGeometry, CapsuleGeometry, TorusGeometry, TorusKnotGeometry, IcosahedronGeometry, OctahedronGeometry, TetrahedronGeometry, DodecahedronGeometry, LatheGeometry, TubeGeometry, ShapeGeometry, ExtrudeGeometry, EdgesGeometry, WireframeGeometry,
  Shape, Path, CatmullRomCurve3, CubicBezierCurve3, QuadraticBezierCurve3, LineCurve3,
  MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, MeshPhysicalMaterial, MeshMatcapMaterial, MeshToonMaterial, MeshNormalMaterial, MeshDepthMaterial, ShaderMaterial, RawShaderMaterial, PointsMaterial, LineBasicMaterial, LineDashedMaterial, SpriteMaterial, ShadowMaterial,
  AmbientLight, HemisphereLight, DirectionalLight, PointLight, SpotLight,
  Texture, DataTexture, CanvasTexture, VideoTexture, TextureLoader,
} from '@gyeol/three';
