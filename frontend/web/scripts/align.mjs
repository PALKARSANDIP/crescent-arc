// How the camera moves from one film frame to the next, as an affine map. The site bends the two
// frames onto each other while it blends them, so a slow scroll shows one moving picture and not
// two pictures on top of each other.
import sharp from "sharp";

const LEVELS = [
  [80, 45],
  [160, 90],
  [320, 180],
];

/** a frame as small blurred grey pictures, coarse to fine */
export async function pyramid(file) {
  const out = [];
  for (const [w, h] of LEVELS) {
    const buf = await sharp(file).resize(w, h, { fit: "fill" }).greyscale().blur(1).raw().toBuffer();
    out.push({ w, h, px: Float32Array.from(buf) });
  }
  return out;
}

function solve6(A, b) {
  const n = 6;
  const m = Array.from({ length: n }, (_, r) => [...A.slice(r * n, r * n + n), b[r]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (Math.abs(m[p][c]) < 1e-9) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

/**
 * The map M with b(p + M(p)) ≈ a(p), p from the picture's centre in units of its height, y down.
 * M(p) = [m0 + m1 x + m2 y, m3 + m4 x + m5 y]. Returned with the mean difference before and after.
 */
export function motion(a, b) {
  let m = [0, 0, 0, 0, 0, 0];
  let before = 0;
  let after = 0;
  for (let level = 0; level < a.length; level++) {
    const { w, h, px: A } = a[level];
    const B = b[level].px;
    // the finest picture is read at every second point: enough for six numbers, four times faster
    const step = level === 2 ? 2 : 1;
    const at = (x, y) => {
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const fx = x - x0;
      const fy = y - y0;
      const i = y0 * w + x0;
      return (B[i] * (1 - fx) + B[i + 1] * fx) * (1 - fy) + (B[i + w] * (1 - fx) + B[i + w + 1] * fx) * fy;
    };
    const cost = (q) => {
      let s = 0;
      let n = 0;
      for (let y = 2; y < h - 2; y += step)
        for (let x = 2; x < w - 2; x += step) {
          const X = (x + 0.5 - w / 2) / h;
          const Y = (y + 0.5 - h / 2) / h;
          const u = x + (q[0] + q[1] * X + q[2] * Y) * h;
          const v = y + (q[3] + q[4] * X + q[5] * Y) * h;
          if (u < 0 || v < 0 || u >= w - 1.01 || v >= h - 1.01) continue;
          s += Math.abs(at(u, v) - A[y * w + x]);
          n++;
        }
      return n * step * step > w * h * 0.4 ? s / n : Infinity;
    };
    if (level === 0) m = [0, 0, 0, 0, 0, 0];
    let best = cost(m);
    for (let it = 0; it < 14; it++) {
      const H = new Float64Array(36);
      const g = new Float64Array(6);
      for (let y = 2; y < h - 2; y += step)
        for (let x = 2; x < w - 2; x += step) {
          const X = (x + 0.5 - w / 2) / h;
          const Y = (y + 0.5 - h / 2) / h;
          const u = x + (m[0] + m[1] * X + m[2] * Y) * h;
          const v = y + (m[3] + m[4] * X + m[5] * Y) * h;
          if (u < 1 || v < 1 || u >= w - 2.01 || v >= h - 2.01) continue;
          const r = at(u, v) - A[y * w + x];
          const gx = ((at(u + 1, v) - at(u - 1, v)) / 2) * h;
          const gy = ((at(u, v + 1) - at(u, v - 1)) / 2) * h;
          // things that moved differently (a near palm) count less
          const k = 1 / (1 + (r / 12) ** 2);
          const J = [gx, gx * X, gx * Y, gy, gy * X, gy * Y];
          for (let i = 0; i < 6; i++) {
            g[i] -= k * J[i] * r;
            for (let j = i; j < 6; j++) H[i * 6 + j] += k * J[i] * J[j];
          }
        }
      for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) H[i * 6 + j] = H[j * 6 + i];
      for (let i = 0; i < 6; i++) H[i * 7] *= 1.001;
      const d = solve6([...H], [...g]);
      if (!d) break;
      const next = m.map((x, i) => x + d[i]);
      const c = cost(next);
      if (!(c < best - 1e-4)) break;
      m = next;
      best = c;
    }
    if (level === a.length - 1) {
      before = cost([0, 0, 0, 0, 0, 0]);
      after = best;
    }
  }
  return { m, before, after };
}

/** how far a move shifts the picture, on average over all of it, in thousandths of its height */
export function travel(m) {
  let sum = 0;
  let n = 0;
  for (let y = -0.5; y <= 0.501; y += 0.1)
    for (let x = -0.8; x <= 0.801; x += 0.1) {
      sum += Math.hypot(m[0] + m[1] * x + m[2] * y, m[3] + m[4] * x + m[5] * y);
      n++;
    }
  return (sum / n) * 1000;
}
