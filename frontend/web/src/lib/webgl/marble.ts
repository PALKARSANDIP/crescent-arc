import { compile, fullscreenQuad, NOISE_GLSL, QUAD_VERTEX } from "./noise";

// Paints a book-matched slab of white Makrana marble once, off screen, and returns
// an object URL for CSS. Returns null when WebGL is unavailable; CSS then keeps its SVG stone.
const FRAGMENT = /* glsl */ `
precision highp float;
uniform vec2 uRes;
varying vec2 vUv;
${NOISE_GLSL}
void main() {
  float aspect = uRes.x / uRes.y;
  // book-match: mirror across the vertical seam
  vec2 p = vec2(abs(vUv.x - 0.5) * aspect, vUv.y) * 1.3;
  vec2 m = marble(p, 3.7);
  float f = m.x;
  // white Makrana: a warm white with soft grey clouds
  vec3 white = vec3(0.953, 0.945, 0.918);
  vec3 cloud = vec3(0.885, 0.895, 0.875);
  vec3 col = mix(white, cloud, smoothstep(0.3, 0.85, f) * 0.8);
  // veins: wide, soft, a cool grey-green, never a hard line
  float vein = 1.0 - smoothstep(0.0, 0.16, m.y);
  col = mix(col, vec3(0.74, 0.78, 0.75), vein * smoothstep(0.35, 0.7, f) * 0.4);
  // the polished face catches a soft light from above the seam
  vec2 c = vec2((vUv.x - 0.5) * aspect, vUv.y - 1.05);
  col += vec3(0.03) * exp(-dot(c, c) * 1.6);
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.014;
  gl_FragColor = vec4(col, 1.0);
}
`;

let cached: Promise<string | null> | null = null;

export function paintMarble(width: number, height: number): Promise<string | null> {
  if (cached) return cached;
  cached = new Promise((resolve) => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
      if (!gl) return resolve(null);
      const program = compile(gl, QUAD_VERTEX, FRAGMENT);
      gl.useProgram(program);
      fullscreenQuad(gl, program);
      gl.uniform2f(gl.getUniformLocation(program, "uRes"), width, height);
      gl.viewport(0, 0, width, height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      canvas.toBlob(
        (blob) => {
          gl.getExtension("WEBGL_lose_context")?.loseContext();
          resolve(blob ? URL.createObjectURL(blob) : null);
        },
        "image/webp",
        0.9,
      );
    } catch {
      resolve(null);
    }
  });
  return cached;
}
