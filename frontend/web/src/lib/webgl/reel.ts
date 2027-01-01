import { passAt, type Pass } from "../motion/timeline";
import { compile, fullscreenQuad, NOISE_GLSL, QUAD_VERTEX } from "./noise";

// Draws one picture of the villa, or two while one hands over to the next. Every picture is a
// still with a depth map, so the camera can move in it as in a real room: walking in, what stands
// near grows faster than what stands far; sliding sideways, near things pass in front of far ones.
// It draws only when asked (on scroll or pointer), never in a loop.
const FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D uA;
uniform sampler2D uB;
uniform sampler2D uDepthA;
uniform sampler2D uDepthB;
uniform float uDeepA;
uniform float uDeepB;
uniform float uPushA;
uniform float uPushB;
uniform vec2 uPanA;
uniform vec2 uPanB;
uniform vec2 uVpA;
uniform vec2 uVpB;
uniform float uT;
uniform float uKind;
uniform vec2 uCanvas;
uniform float uImageAspect;
uniform vec2 uTexA;
uniform vec2 uTexB;
uniform float uSeed;
// how much the picture is enlarged, before the camera walks in
uniform float uZoomA;
uniform float uZoomB;
// the doorway the camera walks through into the next picture: left, bottom, right, top on the GPU,
// and how deep it stands in the order from far to near
uniform vec4 uDoor;
uniform float uDoorDepth;
// passing on to the next picture: how much this one is enlarged, how large the next one is, and how
// far the next one has moved from this one's spot to its own place (lib/motion/timeline.ts, passAt)
uniform vec3 uPass;
varying vec2 vUv;
${NOISE_GLSL}
vec2 coverScale() {
  float ca = uCanvas.x / uCanvas.y;
  return ca > uImageAspect ? vec2(1.0, uImageAspect / ca) : vec2(ca / uImageAspect, 1.0);
}
// how near a point is, 0 to 1. x: its place in the order from far to near; y: very soft, for walking in,
// so straight walls and frames stay straight; z: a little soft, for sliding sideways. Without a depth
// map all three are guessed from the middle out.
// The soft channels are read as the mean of four taps a texel and a half around the point: the depth
// is stored in 256 steps, and read once the steps would show as a waver along straight edges.
vec3 nearness(sampler2D depth, float deep, vec2 uv, vec2 vp) {
  float guess = clamp(length((uv - vp) * vec2(uImageAspect, 1.0)) / 1.1, 0.0, 1.0);
  if (deep < 0.5) return vec3(guess);
  vec2 d = vec2(1.5 / 1024.0, 1.5 / 576.0);
  vec3 c = texture2D(depth, uv).rgb;
  vec2 soft = (texture2D(depth, uv + d).gb + texture2D(depth, uv - d).gb
             + texture2D(depth, uv + vec2(d.x, -d.y)).gb + texture2D(depth, uv + vec2(-d.x, d.y)).gb) * 0.25;
  return mix(vec3(c.r, soft), vec3(guess), vec3(0.0, 0.2, 0.0));
}
// how much the farthest things are enlarged: what stands nearer is enlarged more
float farScale(float zoom, float push) {
  return zoom * (1.0 + push * 0.55);
}
// where the middle of the screen looks: as the camera walks in, the view turns toward vp, as far as
// the picture reaches, so the doorway it heads for comes to the middle of the screen and grows there
vec2 aim(vec2 vp, float push, vec2 pan, float zoom) {
  vec2 half_ = 0.5 * coverScale() / farScale(zoom, push) + abs(pan) * 0.6 + 0.002;
  return clamp(mix(vec2(0.5), vp, min(1.0, 0.6 + 0.5 * push)), half_, 1.0 - half_);
}
// where on the screen vp is seen
vec2 seen(vec2 vp, float push, vec2 pan, float zoom) {
  return 0.5 - (aim(vp, push, pan, zoom) - vp) * farScale(zoom, push) / coverScale();
}
// The camera walks toward vp and slides by pan: each point of the screen (sv) is looked up where it
// was before the camera moved. The sideways slide turns about the middle distance, as a drone turns
// about the house it circles.
vec2 place(vec2 vp, float push, vec2 pan, float zoom, sampler2D depth, float deep, vec2 sv) {
  vec2 cs = coverScale();
  float s0 = farScale(zoom, push);
  vec2 c = aim(vp, push, pan, zoom);
  vec2 uv = vp + (c - vp) * s0 + (sv - 0.5) * cs;
  vec2 q = uv;
  for (int i = 0; i < 3; i++) {
    vec3 n = nearness(depth, deep, q, vp);
    float s = zoom * (1.0 + push * (0.55 + 0.45 * n.y));
    q = vp + (uv - vp) / s + pan * (n.z - 0.4);
  }
  return q;
}
// an unsharp mask one source pixel wide: a picture shown larger than it was made keeps its edges
vec3 crisp(sampler2D t, vec2 uv, vec2 px, float k) {
  vec3 c = texture2D(t, uv).rgb;
  vec3 n = texture2D(t, uv + vec2(px.x, 0.0)).rgb + texture2D(t, uv - vec2(px.x, 0.0)).rgb
         + texture2D(t, uv + vec2(0.0, px.y)).rgb + texture2D(t, uv - vec2(0.0, px.y)).rgb;
  return clamp(c + k * (c - n * 0.25), 0.0, 1.0);
}
// a picture shown much larger than it was made gets a firmer edge
float sharpFor(float zoom, float push) {
  return 0.18 + 0.27 * smoothstep(1.3, 2.4, farScale(zoom, push));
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
// how far a point of the screen lies inside a picture drawn smaller than the screen, 0 at its edge
float within(vec2 sv) {
  vec2 e = min(sv, 1.0 - sv);
  return min(e.x, e.y);
}
void main() {
  // passing on: this picture is enlarged around the spot it heads for, and the next one is drawn
  // over that spot, smaller, moving to its own place as it grows
  vec2 sa = vUv;
  vec2 sb = vUv;
  if (uKind > 2.5 && uT > 0.0) {
    vec2 pa = seen(uVpA, uPushA, uPanA, uZoomA);
    vec2 pb = seen(uVpB, uPushB, uPanB, uZoomB);
    sa = pa + (vUv - pa) / uPass.x;
    sb = pb + (vUv - mix(pa, pb, uPass.z)) / uPass.y;
  }
  vec2 uvA = place(uVpA, uPushA, uPanA, uZoomA, uDepthA, uDeepA, sa);
  vec3 a = crisp(uA, uvA, uTexA, sharpFor(uZoomA, uPushA));
  if (uT <= 0.0) {
    gl_FragColor = vec4(grade(a), 1.0);
    return;
  }
  vec2 uvB = place(uVpB, uPushB, uPanB, uZoomB, uDepthB, uDeepB, sb);
  vec3 b = crisp(uB, uvB, uTexB, sharpFor(uZoomB, uPushB));
  if (uKind > 3.5) {
    // closer: the nearer picture of the same wall comes in where it lies on this one, in register,
    // and the two grow together until only the nearer one is left. It comes in from its middle and
    // fades out far toward its edges, so where the two pictures differ (they were not made from quite
    // the same place) nothing shows as a line
    float m = smoothstep(0.0, 0.2, within(sb)) * smoothstep(0.05, 0.55, uT);
    m = max(m, smoothstep(0.85, 1.0, uT));
    gl_FragColor = vec4(grade(mix(a, b, m)), 1.0);
    return;
  }
  if (uKind > 2.5) {
    // through the doorway: the room beyond shows inside the open door, and the door frame grows past
    // the camera faster than the room beyond it grows. What stands in front of the opening (a door
    // leaf, a plant) stays in front until late, so the camera passes it.
    vec2 cen = (uDoor.xy + uDoor.zw) * 0.5;
    vec2 hs = (uDoor.zw - uDoor.xy) * 0.5;
    vec2 dd = (abs(uvA - cen) - hs) * vec2(uImageAspect, 1.0);
    float m = 1.0 - smoothstep(-0.002, 0.002, max(dd.x, dd.y));
    float near = nearness(uDepthA, uDeepA, uvA, uVpA).x;
    float th = mix(uDoorDepth + 0.04, 1.05, smoothstep(0.5, 0.9, uT));
    m *= 1.0 - smoothstep(th, th + 0.03, near);
    // the room fades in inside the doorway, so nothing jumps where the two pictures differ
    m *= smoothstep(0.0, 0.2, uT) * smoothstep(0.0, 0.02, within(sb));
    m = max(m, smoothstep(0.85, 1.0, uT));
    gl_FragColor = vec4(grade(mix(a, b, m)), 1.0);
    return;
  }
  if (uKind > 1.5) {
    // stepping in from the sun: the outside brightens to a warm white, the room comes out of it.
    // The two pictures are never seen on top of each other.
    vec3 sun = vec3(0.98, 0.965, 0.935);
    float e = uT < 0.5 ? smoothstep(0.0, 0.5, uT) : 1.0 - smoothstep(0.5, 1.0, uT);
    vec3 c = uT < 0.5 ? a : b;
    gl_FragColor = vec4(mix(grade(c), sun, e * e * (3.0 - 2.0 * e)), 1.0);
    return;
  }
  float m;
  if (uKind < 0.5) {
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

/** depth: a picture of the room's depth, light where things are near (media/tools/depth.py).
 *  pass: how the camera passes on to the next picture when it comes "closer" or through a "portal";
 *  door: the open doorway of a portal, from the top left (left, top, right, bottom), and depth: its
 *  place in the depth order, 0 far to 1 near */
export type ReelPass = Pass & { door?: readonly [number, number, number, number]; depth?: number };
export type ReelSource = { url: string; vp: readonly [number, number]; depth?: string; pass?: ReelPass };
/** zoom: how much the picture is enlarged before the camera walks in. pan: the sideways slide */
export type ReelView = { source: number; push: number; zoom?: number; pan?: readonly [number, number] };
export type ReelState = { a: ReelView; b: ReelView | null; t: number; kind: "fade" | "through" | "dip" | "portal" | "closer" };
type ReelOptions = { sources: ReelSource[]; imageAspect: number; onLost?: () => void; onReady?: () => void };

const KINDS = { fade: 0, through: 1, dip: 2, portal: 3, closer: 4 } as const;
const UNIFORMS = ["uA", "uB", "uDepthA", "uDepthB", "uDeepA", "uDeepB", "uPushA", "uPushB", "uPanA", "uPanB", "uVpA", "uVpB", "uT", "uKind", "uCanvas", "uImageAspect", "uTexA", "uTexB", "uSeed", "uZoomA", "uZoomB", "uDoor", "uDoorDepth", "uPass"];

/** pictures kept on the GPU: the one on screen, the next ones, the one before */
const AHEAD = 3;
const BEHIND = 1;

type Picture = { tex: WebGLTexture; w: number; h: number };

export class Reel {
  private gl: WebGLRenderingContext;
  // Every picture is fetched once and kept compressed; only those near the camera are decoded (off
  // the main thread) and put on the GPU, ahead of it, so a hand-over never waits for a picture.
  private blobs: (Blob | null)[];
  private pictures: (Picture | null)[];
  private depths: (WebGLTexture | null)[];
  private decoding = new Set<number>();
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private state: ReelState = { a: { source: 0, push: 0 }, b: null, t: 0, kind: "fade" };
  private offset: [number, number] = [0, 0];
  /** a big screen with memory to spare keeps every picture on the GPU, uploaded before it is reached */
  private keepAll = window.innerWidth >= 768 && ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) > 4;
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
    (["uA", "uB", "uDepthA", "uDepthB"] as const).forEach((n, i) => gl.uniform1i(this.uniforms[n], i));
    gl.uniform1f(this.uniforms.uImageAspect, options.imageAspect);
    const n = options.sources.length;
    this.blobs = Array<Blob | null>(n).fill(null);
    this.pictures = Array<Picture | null>(n).fill(null);
    this.depths = Array<WebGLTexture | null>(n).fill(null);
    canvas.addEventListener("webglcontextlost", this.handleLost);
  }

  private handleLost = (event: Event) => {
    event.preventDefault();
    this.disposed = true;
    this.options.onLost?.();
  };

  /** Fetches every picture and its depth in the order of the walk, two at a time, so the first is not slowed by the rest. */
  load() {
    if (this.loading) return;
    this.loading = true;
    let next = 0;
    const work = async () => {
      while (next < this.blobs.length && !this.disposed) await this.fetchOne(next++);
    };
    void work();
    void work();
  }

  private async fetchOne(i: number) {
    const source = this.options.sources[i];
    const get = async (url: string) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      return res.blob();
    };
    try {
      const [blob, depth] = await Promise.all([get(source.url), source.depth ? get(source.depth).catch(() => null) : null]);
      if (this.disposed) return;
      if (depth) {
        const pic = await this.decode(depth);
        if (!this.disposed) this.depths[i] = this.texture(pic);
        if ("close" in pic) pic.close();
      }
      this.blobs[i] = blob;
      this.prepare();
    } catch {
      /* a missing picture leaves the one before it on screen */
    }
  }

  /** the pictures the camera is on or about to reach, nearest first: on a machine with room, all of them */
  private wanted(): number[] {
    const at = this.state.a.source;
    const out = [at];
    const reach = this.keepAll ? this.blobs.length : AHEAD;
    for (let k = 1; k <= reach; k++) out.push(at + k);
    for (let k = 1; k <= (this.keepAll ? this.blobs.length : BEHIND); k++) out.push(at - k);
    return out.filter((i) => i >= 0 && i < this.blobs.length);
  }

  /** decodes the next wanted picture that is fetched but not on the GPU, and frees those far from the camera */
  private prepare() {
    if (this.disposed) return;
    const at = this.state.a.source;
    this.pictures.forEach((p, i) => {
      if (p && !this.keepAll && (i < at - BEHIND - 1 || i > at + AHEAD + 1)) {
        this.gl.deleteTexture(p.tex);
        this.pictures[i] = null;
      }
    });
    if (this.decoding.size) return; // one decode at a time: it never competes with the scroll
    const i = this.wanted().find((k) => this.blobs[k] && !this.pictures[k]);
    if (i === undefined) return;
    this.decoding.add(i);
    // a picture not on screen yet waits for a quiet moment to go to the GPU, so it never costs a frame of the scroll
    const shown = i === this.state.a.source || i === this.state.b?.source;
    const quiet = () => new Promise<void>((done) => ("requestIdleCallback" in window && !shown ? requestIdleCallback(() => done(), { timeout: 600 }) : done()));
    void this.decode(this.blobs[i]!)
      .then(async (pic) => {
        await quiet();
        if (this.disposed) return void ("close" in pic && pic.close());
        const w = "naturalWidth" in pic ? pic.naturalWidth : pic.width;
        const h = "naturalHeight" in pic ? pic.naturalHeight : pic.height;
        const tex = this.texture(pic);
        if ("close" in pic) pic.close();
        if (tex) this.pictures[i] = { tex, w, h };
        if (i === this.state.a.source || i === this.state.b?.source) this.draw();
      })
      .catch(() => {})
      .finally(() => {
        this.decoding.delete(i);
        this.prepare();
      });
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
    // RGBA: the decoded picture already is, so the upload copies it without converting it
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    return tex;
  }

  set(state: ReelState) {
    const moved = state.a.source !== this.state.a.source;
    this.state = state;
    if (moved) this.prepare();
    this.draw();
  }

  /** a small shift of the vanishing point toward the pointer, for rooms that are being pushed */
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

  private layer(view: ReelView, picture: Picture, units: [number, number], prefix: "A" | "B") {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + units[0]);
    gl.bindTexture(gl.TEXTURE_2D, picture.tex);
    gl.uniform2f(this.uniforms[`uTex${prefix}`], 1 / picture.w, 1 / picture.h);
    const depth = this.depths[view.source];
    if (depth) {
      gl.activeTexture(gl.TEXTURE0 + units[1]);
      gl.bindTexture(gl.TEXTURE_2D, depth);
    }
    gl.uniform1f(this.uniforms[`uDeep${prefix}`], depth ? 1 : 0);
    gl.uniform1f(this.uniforms[`uPush${prefix}`], view.push);
    const [px, py] = view.pan ?? [0, 0];
    // texture rows are flipped: a distance measured downward is upward on the GPU
    gl.uniform2f(this.uniforms[`uPan${prefix}`], px, -py);
    const [vx, vy] = this.options.sources[view.source].vp;
    const k = view.push > 0 ? 1 : 0;
    gl.uniform2f(this.uniforms[`uVp${prefix}`], vx + this.offset[0] * k, 1 - vy - this.offset[1] * k);
    gl.uniform1f(this.uniforms[`uZoom${prefix}`], view.zoom ?? 1);
  }

  private draw() {
    if (this.disposed) return;
    const gl = this.gl;
    const { a, b, t, kind } = this.state;
    const pa = this.pictures[a.source];
    if (!pa) return;
    this.layer(a, pa, [0, 2], "A");
    const pb = b && t > 0 ? this.pictures[b.source] : null;
    if (pb) this.layer(b!, pb, [1, 3], "B");
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.uniforms.uCanvas, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.uT, pb ? t : 0);
    gl.uniform1f(this.uniforms.uKind, KINDS[kind]);
    const pass = this.options.sources[a.source].pass;
    const { door = [0, 0, 0, 0], depth = 0.5 } = pass ?? {};
    gl.uniform4f(this.uniforms.uDoor, door[0], 1 - door[3], door[2], 1 - door[1]);
    gl.uniform1f(this.uniforms.uDoorDepth, depth);
    const { near, far, shift } = pb && pass && (kind === "closer" || kind === "portal") ? passAt(t, pass) : { near: 1, far: 1, shift: 1 };
    gl.uniform3f(this.uniforms.uPass, near, far, shift);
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
