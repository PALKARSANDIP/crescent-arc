import { compile, fullscreenQuad, NOISE_GLSL, QUAD_VERTEX } from "./noise";

// Draws one shot of the villa tour, or two while one hands over to the next.
// A shot is a film (neighbouring frames, bent onto each other as they blend) or a room the camera
// moves into. A room with a depth map moves in real perspective: what stands near grows faster
// than what stands far. It draws only when asked (on scroll or pointer), never in a loop.
const FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D uA0;
uniform sampler2D uA1;
uniform sampler2D uB0;
uniform sampler2D uB1;
uniform sampler2D uDepthA;
uniform sampler2D uDepthB;
uniform float uDeepA;
uniform float uDeepB;
uniform float uMixA;
uniform float uMixB;
uniform float uPushA;
uniform float uPushB;
uniform vec2 uVpA;
uniform vec2 uVpB;
uniform float uT;
uniform float uKind;
uniform vec2 uCanvas;
uniform float uImageAspect;
uniform vec2 uTexA;
uniform vec2 uTexB;
uniform float uSharpA;
uniform float uSharpB;
uniform float uSeed;
// zoom, and the point it zooms about: lines a shot up with the one before it
uniform vec3 uZoomA;
uniform vec3 uZoomB;
// where a point of the moving picture lies in the frame before it and in the frame after it
uniform mat3 uWarpA0;
uniform mat3 uWarpA1;
uniform mat3 uWarpB0;
uniform mat3 uWarpB1;
varying vec2 vUv;
${NOISE_GLSL}
vec2 coverScale() {
  float ca = uCanvas.x / uCanvas.y;
  return ca > uImageAspect ? vec2(1.0, uImageAspect / ca) : vec2(ca / uImageAspect, 1.0);
}
// how near a point is, 0 to 1. x: its place in the order from far to near; y: soft, for moving the camera, so that
// straight walls and frames stay straight. Without a depth map both are guessed from the middle out.
vec2 nearness(sampler2D depth, float deep, vec2 uv, vec2 vp) {
  float guess = clamp(length((uv - vp) * vec2(uImageAspect, 1.0)) / 1.1, 0.0, 1.0);
  return deep > 0.5 ? mix(texture2D(depth, uv).rg, vec2(guess), vec2(0.0, 0.2)) : vec2(guess);
}
// the camera walks toward vp: each point is looked up where it was before it grew
vec2 dolly(vec2 uv, vec2 vp, float push, sampler2D depth, float deep) {
  vec2 q = uv;
  if (push <= 0.0) return q;
  for (int i = 0; i < 3; i++) {
    float s = 1.0 + push * (0.55 + 0.45 * nearness(depth, deep, q, vp).y);
    q = vp + (uv - vp) / s;
  }
  return q;
}
vec2 place(vec2 vp, float push, vec3 zoom, sampler2D depth, float deep) {
  vec2 uv = (vUv - 0.5) * coverScale() + 0.5;
  uv = zoom.yz + (uv - zoom.yz) / zoom.x;
  return dolly(uv, vp, push, depth, deep);
}
// an unsharp mask one source pixel wide: a picture shown larger than it was made keeps its edges
vec3 crisp(sampler2D t, vec2 uv, vec2 px, float k) {
  vec3 c = texture2D(t, uv).rgb;
  vec3 n = texture2D(t, uv + vec2(px.x, 0.0)).rgb + texture2D(t, uv - vec2(px.x, 0.0)).rgb
         + texture2D(t, uv + vec2(0.0, px.y)).rgb + texture2D(t, uv - vec2(0.0, px.y)).rgb;
  return clamp(c + k * (c - n * 0.25), 0.0, 1.0);
}
vec2 warp(mat3 m, vec2 uv) {
  vec2 q = (uv - 0.5) * vec2(uImageAspect, -1.0);
  return (m * vec3(q, 1.0)).xy * vec2(1.0 / uImageAspect, -1.0) + 0.5;
}
// 1 inside the picture, falling to 0 at its edge
float inside(vec2 uv) {
  vec2 d = min(uv, 1.0 - uv);
  return smoothstep(-0.001, 0.025, min(d.x, d.y));
}
vec3 layer(sampler2D t0, sampler2D t1, float m, mat3 w0, mat3 w1, vec2 uv, vec2 px, float k) {
  if (m <= 0.0) return crisp(t0, uv, px, k);
  // both frames are bent to where the camera is between them, so they lie on top of each other:
  // the picture moves evenly from one to the next instead of showing two pictures at once
  vec2 u0 = warp(w0, uv);
  vec2 u1 = warp(w1, uv);
  float a = (1.0 - m) * (inside(u0) + 0.001);
  float b = m * (inside(u1) + 0.001);
  return mix(crisp(t0, u0, px, k), crisp(t1, u1, px, k), b / (a + b));
}
vec3 grade(vec3 c) {
  // a little more colour and contrast, and a soft fall-off to the corners: the picture glows
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.1);
  c = (c - 0.5) * 1.06 + 0.5;
  float r = length((vUv - 0.5) * vec2(1.0, 0.8));
  c *= mix(1.0, 0.82, smoothstep(0.35, 0.85, r));
  // a fine film grain, new on every drawn frame: it reads as texture, not as softness
  c += (hash(gl_FragCoord.xy + uSeed) - 0.5) * 0.03;
  return clamp(c, 0.0, 1.0);
}
void main() {
  vec2 uvA = place(uVpA, uPushA, uZoomA, uDepthA, uDeepA);
  vec3 a = layer(uA0, uA1, uMixA, uWarpA0, uWarpA1, uvA, uTexA, uSharpA);
  if (uT <= 0.0) {
    gl_FragColor = vec4(grade(a), 1.0);
    return;
  }
  vec2 uvB = place(uVpB, uPushB, uZoomB, uDepthB, uDeepB);
  vec3 b = layer(uB0, uB1, uMixB, uWarpB0, uWarpB1, uvB, uTexB, uSharpB);
  float m;
  if (uKind < 0.5) {
    // the two pictures lie on top of each other: a plain dissolve is not seen
    m = smoothstep(0.0, 1.0, uT);
  } else {
    // walking through: the far end of this room, where the camera is heading, turns into the next
    // room first; what stands beside the camera goes last. No edge is ever drawn.
    float near = nearness(uDepthA, uDeepA, uvA, uVpA).x;
    float away = clamp(length((uvA - uVpA) * vec2(uImageAspect, 1.0)) / 1.2, 0.0, 1.0);
    float turn = clamp(0.6 * near + 0.5 * away, 0.0, 1.0);
    m = smoothstep(turn * 0.8, turn * 0.8 + 0.2, uT);
  }
  gl_FragColor = vec4(grade(mix(a, b, m)), 1.0);
}
`;

/** depth: a grey picture of the room, white where things are near.
 *  moves: how the camera moves between a film's frames (scripts/align.mjs), six numbers a step */
export type ReelSource = { urls: string[]; vp: readonly [number, number]; depth?: string; moves?: string };
/** zoom and at: the picture is enlarged about `at` (from the top left) */
export type ReelView = { source: number; frame: number; push: number; zoom?: number; at?: readonly [number, number] };
export type ReelState = { a: ReelView; b: ReelView | null; t: number; kind: "fade" | "through" };
type ReelOptions = { sources: ReelSource[]; imageAspect: number; onLost?: () => void; onReady?: () => void };

const KINDS = { fade: 0, through: 1 } as const;
const UNIFORMS = ["uA0", "uA1", "uB0", "uB1", "uMixA", "uMixB", "uPushA", "uPushB", "uVpA", "uVpB", "uT", "uKind", "uCanvas", "uImageAspect", "uTexA", "uTexB", "uSharpA", "uSharpB", "uSeed", "uZoomA", "uZoomB", "uDepthA", "uDepthB", "uDeepA", "uDeepB", "uWarpA0", "uWarpA1", "uWarpB0", "uWarpB1"];

/** a picture already on the GPU */
type Slot = { tex: WebGLTexture; w: number; h: number; bytes: number; used: number };
/** how far a film's frames are made ready ahead of the camera, and behind it */
const AHEAD = 12;
const BEHIND = 2;
/** pictures decoded at once, off the main thread */
const DECODERS = 3;
/** shots ahead of the camera whose pictures are fetched early */
const SHOTS_AHEAD = 3;

const STILL = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);

/** Where a point of the picture `t` of the way through a step lies in the frame before and after.
 *  m: the step's camera move, q = p + (m0 + m1 x + m2 y, m3 + m4 x + m5 y). Column-major matrices. */
export function stepWarps(m: readonly number[], t: number): [Float32Array, Float32Array] {
  const a = 1 + t * m[1];
  const b = t * m[2];
  const c = t * m[4];
  const d = 1 + t * m[5];
  const det = a * d - b * c;
  const [ia, ib, ic, id] = [d / det, -b / det, -c / det, a / det];
  const x = -(ia * t * m[0] + ib * t * m[3]);
  const y = -(ic * t * m[0] + id * t * m[3]);
  // the frame after: the whole step, applied to the point in the frame before
  const [A, B, C, D] = [1 + m[1], m[2], m[4], 1 + m[5]];
  return [
    new Float32Array([ia, ic, 0, ib, id, 0, x, y, 1]),
    new Float32Array([A * ia + B * ic, C * ia + D * ic, 0, A * ib + B * id, C * ib + D * id, 0, A * x + B * y + m[0], C * x + D * y + m[3], 1]),
  ];
}

export class Reel {
  private gl: WebGLRenderingContext;
  // Every picture is fetched once and kept compressed. Only the frames near the camera are
  // decoded (off the main thread) and put on the GPU, ahead of the direction of travel, so
  // drawing a frame never waits for a decode or an upload: that wait is what made films stutter.
  private blobs: (Blob | null)[][];
  private slots = new Map<string, Slot>();
  private decoding = new Set<string>();
  private budget: number;
  private bytes = 0;
  private tick = 0;
  private direction = 1;
  private lastFrame = 0;
  private depths: (WebGLTexture | null)[];
  private moves: (number[] | null)[];
  private queues: number[][] = [];
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private state: ReelState = { a: { source: 0, frame: 0, push: 0 }, b: null, t: 0, kind: "fade" };
  private offset: [number, number] = [0, 0];
  private loading = false;
  private ready = false;
  private disposed = false;

  constructor(private canvas: HTMLCanvasElement, private options: ReelOptions) {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false });
    if (!gl) throw new Error("WebGL unavailable");
    this.gl = gl;
    const program = compile(gl, QUAD_VERTEX, FRAGMENT);
    gl.useProgram(program);
    fullscreenQuad(gl, program);
    for (const name of UNIFORMS) this.uniforms[name] = gl.getUniformLocation(program, name);
    (["uA0", "uA1", "uB0", "uB1", "uDepthA", "uDepthB"] as const).forEach((n, i) => gl.uniform1i(this.uniforms[n], i));
    gl.uniform1f(this.uniforms.uImageAspect, options.imageAspect);
    this.blobs = options.sources.map((s) => s.urls.map(() => null));
    this.depths = options.sources.map(() => null);
    this.moves = options.sources.map(() => null);
    // GPU memory for pictures: a phone or a small machine keeps fewer frames ready
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    this.budget = (window.innerWidth < 768 || memory <= 4 ? 80 : 160) * 1024 * 1024;
    canvas.addEventListener("webglcontextlost", this.handleLost);
  }

  private handleLost = (event: Event) => {
    event.preventDefault();
    this.disposed = true;
    this.options.onLost?.();
  };

  /** Fetches the pictures of the shots near the camera, and of the others as it comes closer.
   *  A film's frames come coarse to fine, so an early scroll already has something to show. */
  load() {
    if (this.loading) return;
    this.loading = true;
    this.queues = this.options.sources.map((s) => {
      const n = s.urls.length;
      const order = new Set<number>();
      for (const stride of [8, 4, 2, 1]) {
        for (let i = 0; i < n; i += stride) order.add(i);
        order.add(n - 1);
      }
      return [...order];
    });
    this.fetchMore();
  }

  private workers = 0;
  private fetchMore() {
    if (!this.loading || this.disposed) return;
    while (this.workers < 6) {
      const item = this.next();
      if (!item) return;
      this.workers++;
      void this.fetchOne(...item).finally(() => {
        this.workers--;
        this.fetchMore();
      });
    }
  }

  /** the next picture to fetch: this shot's, then those ahead, then the one behind */
  private next(): [number, number] | null {
    const at = this.state.a.source;
    for (const s of [at, ...Array.from({ length: SHOTS_AHEAD }, (_, k) => at + k + 1), at - 1]) {
      const f = this.queues[s]?.shift();
      if (f !== undefined) return [s, f];
    }
    return null;
  }

  private async fetchOne(si: number, fi: number): Promise<void> {
    const source = this.options.sources[si];
    const get = async (url: string) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      return res;
    };
    try {
      // a shot's first picture brings its depth map and its camera moves with it
      if (fi === 0 && source.moves) void get(source.moves).then((r) => r.json()).then((m: number[]) => (this.moves[si] = m)).catch(() => {});
      if (fi === 0 && source.depth) await this.loadDepth(si, await (await get(source.depth)).blob()).catch(() => {});
      const blob = await (await get(source.urls[fi])).blob();
      if (this.disposed) return;
      this.blobs[si][fi] = blob;
      this.prepare();
    } catch {
      /* a missing picture falls back to its nearest neighbour */
    }
  }

  private async loadDepth(si: number, blob: Blob) {
    const pic = await this.decode(blob);
    if (!this.disposed) this.depths[si] = this.texture(pic);
    if ("close" in pic) pic.close();
  }

  /** the frames the camera is on or about to reach, nearest first */
  private wanted(): [number, number][] {
    const out: [number, number][] = [];
    const add = (s: number, f: number) => {
      const n = this.blobs[s]?.length ?? 0;
      if (f >= 0 && f < n) out.push([s, f]);
    };
    for (const v of [this.state.a, this.state.b]) {
      if (!v) continue;
      const i = Math.floor(v.frame);
      add(v.source, i);
      add(v.source, i + 1);
      for (let k = 2; k <= AHEAD; k++) add(v.source, i + this.direction * k);
      for (let k = 1; k <= BEHIND; k++) add(v.source, i - this.direction * k);
    }
    // the shots on either side, so a hand-over never starts on a missing picture
    const s = this.state.a.source;
    for (let k = 0; k < 3; k++) add(s + 1, k);
    const prev = this.blobs[s - 1]?.length ?? 0;
    for (let k = 1; k <= 3; k++) add(s - 1, prev - k);
    return out;
  }

  /** decodes the wanted frames that are fetched but not yet on the GPU */
  private prepare() {
    if (this.disposed) return;
    for (const [s, f] of this.wanted()) {
      if (this.decoding.size >= DECODERS) return;
      const key = `${s}:${f}`;
      const blob = this.blobs[s][f];
      if (!blob || this.slots.has(key) || this.decoding.has(key)) continue;
      this.decoding.add(key);
      void this.decode(blob)
        .then((pic) => {
          if (this.disposed) return void ("close" in pic && pic.close());
          this.upload(key, pic);
          if (this.shows(s, f)) this.draw();
        })
        .catch(() => {
          /* undecodable: the nearest neighbour stands in */
        })
        .finally(() => {
          this.decoding.delete(key);
          this.prepare();
        });
    }
  }

  /** an ImageBitmap, decoded off the main thread and already flipped for the GPU; an image where that is missing */
  private async decode(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
    if ("createImageBitmap" in window) {
      try {
        return await createImageBitmap(blob, { imageOrientation: "flipY", premultiplyAlpha: "none" });
      } catch {
        /* an older browser without the options: fall through */
      }
    }
    const img = new Image();
    img.src = URL.createObjectURL(blob);
    try {
      await img.decode();
    } finally {
      URL.revokeObjectURL(img.src);
    }
    return img;
  }

  private upload(key: string, pic: ImageBitmap | HTMLImageElement) {
    const w = "naturalWidth" in pic ? pic.naturalWidth : pic.width;
    const h = "naturalHeight" in pic ? pic.naturalHeight : pic.height;
    const bytes = w * h * 4;
    this.evict(bytes);
    const tex = this.texture(pic);
    if ("close" in pic) pic.close();
    if (!tex) return;
    this.slots.set(key, { tex, w, h, bytes, used: ++this.tick });
    this.bytes += bytes;
  }

  private texture(pic: ImageBitmap | HTMLImageElement): WebGLTexture | null {
    const gl = this.gl;
    const tex = gl.createTexture();
    if (!tex) return null;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // a bitmap is flipped as it is decoded; an image is flipped on upload
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !("close" in pic));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
    return tex;
  }

  /** frees the pictures used longest ago, never one the camera is on */
  private evict(room: number) {
    if (this.bytes + room <= this.budget) return;
    const keep = new Set(this.wanted().map(([s, f]) => `${s}:${f}`));
    const old = [...this.slots.entries()].filter(([k]) => !keep.has(k)).sort((x, y) => x[1].used - y[1].used);
    for (const [k, slot] of old) {
      if (this.bytes + room <= this.budget) break;
      this.gl.deleteTexture(slot.tex);
      this.slots.delete(k);
      this.bytes -= slot.bytes;
    }
  }

  private shows(source: number, frame: number): boolean {
    const near = (v: ReelView | null) => !!v && v.source === source && Math.abs(v.frame - frame) <= 2;
    return near(this.state.a) || near(this.state.b);
  }

  /** the frame itself if it is ready, or the nearest one of the same shot that is */
  private nearest(source: number, i: number): Slot | null {
    const n = this.blobs[source]?.length ?? 0;
    for (let d = 0; d < n; d++) {
      const s = this.slots.get(`${source}:${i - d}`) ?? this.slots.get(`${source}:${i + d}`);
      if (s) return s;
    }
    return null;
  }

  private bind(unit: number, slot: Slot | null) {
    if (!slot) return;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, slot.tex);
    slot.used = ++this.tick;
  }

  set(state: ReelState) {
    const f = state.a.frame;
    if (state.a.source === this.state.a.source && f !== this.lastFrame) this.direction = f > this.lastFrame ? 1 : -1;
    else if (state.a.source !== this.state.a.source) this.direction = state.a.source > this.state.a.source ? 1 : -1;
    this.lastFrame = f;
    const moved = state.a.source !== this.state.a.source;
    this.state = state;
    if (moved) this.fetchMore();
    this.prepare();
    this.draw();
  }

  /** a small shift of the vanishing point toward the pointer: the room seems to have depth */
  look(x: number, y: number) {
    this.offset = [x, y];
    this.draw();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.draw();
  }

  private layer(view: ReelView, units: [number, number, number], prefix: "A" | "B") {
    const gl = this.gl;
    const i = Math.floor(view.frame);
    const count = this.blobs[view.source].length;
    const first = this.nearest(view.source, i);
    const second = this.nearest(view.source, Math.min(i + 1, count - 1)) ?? first;
    this.bind(units[0], first);
    this.bind(units[1], second);
    if (first) gl.uniform2f(this.uniforms[`uTex${prefix}`], 1 / first.w, 1 / first.h);
    // films are 720p shown full screen and need the most help; rooms are fetched at the size they are shown
    gl.uniform1f(this.uniforms[`uSharp${prefix}`], count > 1 ? 0.5 : 0.18);
    const [vx, vy] = this.options.sources[view.source].vp;
    // the pointer only moves rooms that are being pushed: a film's camera is already moving
    const k = view.push > 0 ? 1 : 0;
    // blend toward the next frame only when both are the real ones, not stand-ins
    const m = count > 1 ? view.frame - i : 0;
    const real = first === this.slots.get(`${view.source}:${i}`) && second === this.slots.get(`${view.source}:${i + 1}`);
    const step = this.moves[view.source]?.slice(i * 6, i * 6 + 6);
    const [w0, w1] = real && step?.length === 6 ? stepWarps(step, m) : [STILL, STILL];
    gl.uniform1f(this.uniforms[`uMix${prefix}`], real ? m : 0);
    gl.uniformMatrix3fv(this.uniforms[`uWarp${prefix}0`], false, w0);
    gl.uniformMatrix3fv(this.uniforms[`uWarp${prefix}1`], false, w1);
    const depth = this.depths[view.source];
    if (depth) {
      gl.activeTexture(gl.TEXTURE0 + units[2]);
      gl.bindTexture(gl.TEXTURE_2D, depth);
    }
    gl.uniform1f(this.uniforms[`uDeep${prefix}`], depth ? 1 : 0);
    gl.uniform1f(this.uniforms[`uPush${prefix}`], view.push);
    // texture rows are flipped: a vanishing point measured from the top is 1 - y from the bottom
    gl.uniform2f(this.uniforms[`uVp${prefix}`], vx + this.offset[0] * k, 1 - vy - this.offset[1] * k);
    const [zx, zy] = view.at ?? [0.5, 0.5];
    gl.uniform3f(this.uniforms[`uZoom${prefix}`], view.zoom ?? 1, zx, 1 - zy);
  }

  private draw() {
    if (this.disposed) return;
    const gl = this.gl;
    const { a, b, t, kind } = this.state;
    if (!this.nearest(a.source, Math.floor(a.frame))) return;
    this.layer(a, [0, 1, 4], "A");
    const both = !!b && t > 0 && !!this.nearest(b.source, Math.floor(b.frame));
    if (both) this.layer(b!, [2, 3, 5], "B");
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.uniforms.uCanvas, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.uT, both ? t : 0);
    gl.uniform1f(this.uniforms.uKind, KINDS[kind]);
    gl.uniform1f(this.uniforms.uSeed, Math.random() * 97);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!this.ready) {
      this.ready = true;
      this.options.onReady?.();
    }
  }

  dispose() {
    this.disposed = true;
    this.canvas.removeEventListener("webglcontextlost", this.handleLost);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
