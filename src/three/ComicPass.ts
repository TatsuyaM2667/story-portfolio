import * as THREE from "three";

const vert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const frag = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tNormal;
uniform vec2 res;
uniform vec3 uBg, uInk, uPaper;
uniform float near, far, lite;
uniform float fogNear, fogFar, pxScale, uStyle;
uniform vec3 uRed, uYellow, uAme;
uniform float uGlitch, uRgb, uPixel, uTime;
varying vec2 vUv;

// 角度 ang・間隔 period(px) の平行線。w は線幅(px)。wob で彫りの揺らぎ
float hatch(vec2 p, float ang, float period, float w, float wob) {
  if (w <= 0.01) return 0.0;
  float t = dot(p, vec2(cos(ang), sin(ang))) / period + wob;
  float f = abs(fract(t) - 0.5) * period;
  return 1.0 - smoothstep(w * 0.5 - 0.5, w * 0.5 + 0.5, f);
}

// 差し色を 3 色のどれかにそろえる（ライティングで濁った色を元のインクに戻す）
vec3 pick(vec3 c) {
  vec3 n = c / max(c.r, max(c.g, c.b));
  float dr = distance(n, uRed / max(uRed.r, max(uRed.g, uRed.b)));
  float dy = distance(n, uYellow / max(uYellow.r, max(uYellow.g, uYellow.b)));
  float da = distance(n, uAme / max(uAme.r, max(uAme.g, uAme.b)));
  return dr < dy && dr < da ? uRed : (dy < da ? uYellow : uAme);
}

float hash(float n) { return fract(sin(n) * 43758.5453); }

float linD(vec2 uv) {
  float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
  return 2.0 * near * far / (far + near - z * (far - near));
}

vec4 shade(vec2 vUv) {
  vec2 px = 1.4 / res; // 輪郭線の太さ
  // 深度の Sobel（距離で割って、遠くでも同じ太さの線にする）
  float d00 = linD(vUv + px * vec2(-1, -1)), d10 = linD(vUv + px * vec2(0, -1)), d20 = linD(vUv + px * vec2(1, -1));
  float d01 = linD(vUv + px * vec2(-1, 0)),  dc  = linD(vUv),                    d21 = linD(vUv + px * vec2(1, 0));
  float d02 = linD(vUv + px * vec2(-1, 1)),  d12 = linD(vUv + px * vec2(0, 1)),  d22 = linD(vUv + px * vec2(1, 1));
  float gx = (d20 + 2.0 * d21 + d22) - (d00 + 2.0 * d01 + d02);
  float gy = (d02 + 2.0 * d12 + d22) - (d00 + 2.0 * d10 + d20);
  float edge = smoothstep(0.12, 0.3, length(vec2(gx, gy)) / dc);

  // 法線の Sobel（モバイルの軽量版では省く）
  if (lite < 0.5) {
    vec3 n00 = texture2D(tNormal, vUv + px * vec2(-1, -1)).xyz, n20 = texture2D(tNormal, vUv + px * vec2(1, -1)).xyz;
    vec3 n02 = texture2D(tNormal, vUv + px * vec2(-1, 1)).xyz,  n22 = texture2D(tNormal, vUv + px * vec2(1, 1)).xyz;
    vec3 n01 = texture2D(tNormal, vUv + px * vec2(-1, 0)).xyz,  n21 = texture2D(tNormal, vUv + px * vec2(1, 0)).xyz;
    vec3 n10 = texture2D(tNormal, vUv + px * vec2(0, -1)).xyz,  n12 = texture2D(tNormal, vUv + px * vec2(0, 1)).xyz;
    vec3 ngx = (n20 + 2.0 * n21 + n22) - (n00 + 2.0 * n01 + n02);
    vec3 ngy = (n02 + 2.0 * n12 + n22) - (n00 + 2.0 * n10 + n20);
    edge = max(edge, smoothstep(0.9, 1.6, length(ngx) + length(ngy)));
  }

  vec3 col;
  float alpha = 1.0;
  float depth = texture2D(tDepth, vUv).x;
  if (depth >= 0.99999) {
    col = uBg;
    alpha = 0.0; // 背景は透かして、下の DOM（くさび・図形・大きな文字）を見せる
  } else {
    vec3 c = texture2D(tColor, vUv).rgb;
    float hi = max(c.r, max(c.g, c.b));
    float chroma = hi - min(c.r, min(c.g, c.b));
    bool accent = chroma > 0.18;
    // 差し色は明度で、白い石は輝度で、線の重なりを決める
    float l = accent ? hi * 1.15 : dot(c, vec3(0.2126, 0.7152, 0.0722));
    vec2 p = gl_FragCoord.xy / pxScale;
    float wob = 0.18 * sin(p.y * 0.045 + p.x * 0.011) + 0.12 * sin(p.x * 0.07);
    float ink = 0.0;
    ink = max(ink, hatch(p, 0.785, 5.0, clamp((0.86 - l) / 0.3, 0.0, 1.0) * 1.7, wob));
    ink = max(ink, hatch(p, -0.785, 5.0, clamp((0.6 - l) / 0.25, 0.0, 1.0) * 1.7, wob));
    ink = max(ink, hatch(p, 0.0, 3.6, clamp((0.36 - l) / 0.22, 0.0, 1.0) * 1.9, wob));
    ink = max(ink, smoothstep(0.12, 0.04, l));
    vec3 base = accent ? pick(c) : uPaper;
    vec3 etch = mix(base, uInk, ink);
    // 網点（45° の格子。暗いほど点が大きい）
    vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p / 6.0;
    float r = sqrt(clamp(0.92 - l, 0.0, 1.0)) * 0.66;
    float dots = 1.0 - smoothstep(r - 0.07, r + 0.07, length(fract(q) - 0.5));
    dots = max(dots * step(0.0, 0.8 - l), smoothstep(0.1, 0.04, l));
    vec3 pop = mix(base, uInk, dots);
    col = mix(etch, pop, uStyle);
    // 遠くは透かして、下の DOM の背景に溶かす（空気遠近）
    alpha = 1.0 - smoothstep(fogNear, fogFar, dc);
  }
  return vec4(col * alpha, alpha);
}

// 映像の後処理: モザイク → 横ずれの帯 → 色ずれ（効果が 0 のときは 1 回だけ描く）
void main() {
  vec2 uv = vUv;
  if (uPixel > 1.0) { vec2 cell = uPixel / res; uv = (floor(uv / cell) + 0.5) * cell; }
  if (uGlitch > 0.001) {
    float band = floor(uv.y * 26.0) + floor(uTime * 14.0) * 7.0;
    if (hash(band) > 1.0 - uGlitch * 0.55) uv.x += (hash(band + 3.1) - 0.5) * 0.14 * uGlitch;
  }
  vec4 c = shade(uv);
  if (uRgb > 0.001) {
    vec2 o = vec2(uRgb * 0.012, 0.0);
    vec4 r = shade(uv + o), b = shade(uv - o);
    c = vec4(r.r, c.g, b.b, max(c.a, max(r.a, b.a)));
  }
  gl_FragColor = c;
  #include <colorspace_fragment>
}`;

const LAYER_OVERLAY = 1;

/**
 * 漫画線画の後処理。
 * 1) layer 0 を色＋深度で描画 2) 法線で描画 3) Sobel 輪郭＋3段階量子化＋差し色で合成
 * 4) layer 1（板ポリの人物・雨）はシェーディングせずに上から描く
 */
export class ComicPass {
  static OVERLAY = LAYER_OVERLAY;
  readonly uniforms = {
    tColor: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.Texture | null },
    tNormal: { value: null as THREE.Texture | null },
    res: { value: new THREE.Vector2(1, 1) },
    uBg: { value: new THREE.Color("#f3efe6") },
    uRed: { value: new THREE.Color("#d4121e") },
    uYellow: { value: new THREE.Color("#e0a526") },
    uAme: { value: new THREE.Color("#3aa7e8") },
    fogNear: { value: 30 },
    fogFar: { value: 60 },
    pxScale: { value: 1 },
    uStyle: { value: 0 }, // 0 = 銅版画の斜線, 1 = 網点
    uInk: { value: new THREE.Color("#0b0b0d") },
    uPaper: { value: new THREE.Color("#f3efe6") },
    near: { value: 0.1 },
    far: { value: 100 },
    lite: { value: 0 },
    uGlitch: { value: 0 },
    uRgb: { value: 0 },
    uPixel: { value: 1 },
    uTime: { value: 0 },
  };
  private colorRT = new THREE.WebGLRenderTarget(1, 1, {
    depthTexture: new THREE.DepthTexture(1, 1),
  });
  private normalRT = new THREE.WebGLRenderTarget(1, 1);
  private normalMat = new THREE.MeshNormalMaterial();
  private material = new THREE.ShaderMaterial({
    uniforms: this.uniforms,
    vertexShader: vert,
    fragmentShader: frag,
    depthTest: false,
    depthWrite: false,
  });
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(lite: boolean) {
    this.uniforms.lite.value = lite ? 1 : 0;
    this.uniforms.tColor.value = this.colorRT.texture;
    this.uniforms.tDepth.value = this.colorRT.depthTexture;
    this.uniforms.tNormal.value = this.normalRT.texture;
    this.quadScene.add(
      new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material),
    );
  }

  setSize(w: number, h: number) {
    this.colorRT.setSize(w, h);
    this.normalRT.setSize(w, h);
    this.uniforms.res.value.set(w, h);
    this.uniforms.pxScale.value = Math.max(1, w / 1600); // 高解像度でも線の間隔を見た目で保つ
  }

  render(
    gl: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
  ) {
    camera.layers.set(0);
    gl.setRenderTarget(this.colorRT);
    gl.render(scene, camera);
    if (!this.uniforms.lite.value) {
      scene.overrideMaterial = this.normalMat;
      gl.setRenderTarget(this.normalRT);
      gl.render(scene, camera);
      scene.overrideMaterial = null;
    }
    gl.setRenderTarget(null);
    this.uniforms.near.value = camera.near;
    this.uniforms.far.value = camera.far;
    gl.render(this.quadScene, this.quadCam);

    gl.autoClear = false;
    gl.clearDepth();
    camera.layers.set(LAYER_OVERLAY);
    gl.render(scene, camera);
    camera.layers.set(0);
    gl.autoClear = true;
  }

  dispose() {
    this.colorRT.dispose();
    this.normalRT.dispose();
    this.normalMat.dispose();
    this.material.dispose();
  }
}
