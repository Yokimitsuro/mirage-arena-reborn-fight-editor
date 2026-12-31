// Places and turns: matrices by columns, x to the left, y up, as the game has them.
export { multiply } from "../game/motion.js";

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a, share) => [a[0] * share, a[1] * share, a[2] * share];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const long = a => Math.hypot(...a);
export const unit = a => { const size = long(a) || 1; return times(a, 1 / size); };

export const Same = Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);

export function moved([x, y, z], turn = 0, size = 1) {      // turn, in radians, round y.
  const c = Math.cos(turn) * size, s = Math.sin(turn) * size;
  return Float32Array.of(c, 0, -s, 0, 0, size, 0, 0, s, 0, c, 0, x, y, z, 1);
}

// Turned by x, then y, then z, as a map says it.
export function placed(at, [x, y, z], [sx, sy, sz]) {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return Float32Array.of(c * e * sx, c * f * sx, -d * sx, 0, (e * d * b - f * a) * sy, (f * d * b + e * a) * sy, c * b * sy, 0,
    (e * d * a + f * b) * sz, (f * d * a - e * b) * sz, c * a * sz, 0, ...at, 1);
}

export function apply(m, [x, y, z]) {
  return [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
}

// A camera: {from, to, angle (degrees, top to bottom), tilt}.
export function axes({ from, to, tilt = 0 }) {
  const ahead = unit(less(to, from)), straight = Math.abs(ahead[1]) > 0.9999 ? [0, 0, 1] : [0, 1, 0];
  const right = unit(cross(ahead, straight)), up = cross(right, ahead), t = tilt * Math.PI / 180;
  return { ahead, right: add(times(right, Math.cos(t)), times(up, Math.sin(t))), up: add(times(up, Math.cos(t)), times(right, -Math.sin(t))) };
}

export function seen(camera, shape) {          // What takes a place to where it is drawn.
  const { ahead, right, up } = axes(camera), { from, angle = 45 } = camera, near = 0.05, far = 3000;
  const view = Float32Array.of(right[0], up[0], -ahead[0], 0, right[1], up[1], -ahead[1], 0, right[2], up[2], -ahead[2], 0,
    -dot(right, from), -dot(up, from), dot(ahead, from), 1);
  const high = 1 / Math.tan(angle * Math.PI / 360), lens = Float32Array.of(high / shape, 0, 0, 0, 0, high, 0, 0,
    0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0);
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[4 * c + r] += lens[4 * k + r] * view[4 * c + k];
  return out;
}

// Where the ground at that height is under a point of the canvas (-1 to 1, right and up).
export function onGround(camera, shape, x, y, height = 0) {
  const { ahead, right, up } = axes(camera), high = Math.tan((camera.angle ?? 45) * Math.PI / 360);
  const way = add(ahead, add(times(right, x * high * shape), times(up, y * high)));
  const share = (height - camera.from[1]) / way[1];
  return share > 0 && Number.isFinite(share) ? add(camera.from, times(way, share)) : null;
}
