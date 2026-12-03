import * as THREE from 'three';

const vert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const frag = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tNormal;
uniform vec2 res;
uniform vec3 uBg, uAccent, uInk, uPaper;
uniform float near, far, lite;
varying vec2 vUv;

float linD(vec2 uv) {
  float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
  return 2.0 * near * far / (far + near - z * (far - near));
}

void main() {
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
  if (texture2D(tDepth, vUv).x >= 0.99999) {
    col = uBg;
  } else {
    vec3 c = texture2D(tColor, vUv).rgb;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float chroma = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    if (chroma > 0.18) col = uAccent;                 // 差し色のベタ
    else if (l > 0.38) col = uPaper;                  // 白
    else if (l > 0.09) {                              // 斜線ハッチング
      float h = step(mod(gl_FragCoord.x + gl_FragCoord.y, 6.0), 1.7);
      col = mix(uPaper, uInk, h);
    } else col = uInk;                                // 黒ベタ
  }
  col = mix(col, uInk, edge);
  float n = fract(sin(dot(floor(gl_FragCoord.xy / 2.0), vec2(12.9898, 78.233))) * 43758.5453);
  col *= 1.0 - 0.06 * n; // 弱いハーフトーンノイズ
  gl_FragColor = vec4(col, 1.0);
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
    uBg: { value: new THREE.Color('#f3efe6') },
    uAccent: { value: new THREE.Color('#d4121e') },
    uInk: { value: new THREE.Color('#0b0b0d') },
    uPaper: { value: new THREE.Color('#f3efe6') },
    near: { value: 0.1 },
    far: { value: 100 },
    lite: { value: 0 },
  };
  private colorRT = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1) });
  private normalRT = new THREE.WebGLRenderTarget(1, 1);
  private normalMat = new THREE.MeshNormalMaterial();
  private material = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vert, fragmentShader: frag, depthTest: false, depthWrite: false });
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(lite: boolean) {
    this.uniforms.lite.value = lite ? 1 : 0;
    this.uniforms.tColor.value = this.colorRT.texture;
    this.uniforms.tDepth.value = this.colorRT.depthTexture;
    this.uniforms.tNormal.value = this.normalRT.texture;
    this.quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material));
  }

  setSize(w: number, h: number) {
    this.colorRT.setSize(w, h);
    this.normalRT.setSize(w, h);
    this.uniforms.res.value.set(w, h);
  }

  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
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
