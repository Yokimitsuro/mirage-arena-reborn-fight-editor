// Places and turns: matrices by columns, x to the left, y up, as the game has them.
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a, share) => [a[0] * share, a[1] * share, a[2] * share];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const long = a => Math.hypot(...a);
const unit = a => times(a, 1 / (long(a) || 1));

const NEAREST = 0.05, FARTHEST = 3000;     // What a camera sees, in metres.

export const Same = Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);

export function moved([x, y, z], turn = 0, size = 1) {         // turn, in radians, round y.
  const c = Math.cos(turn) * size, s = Math.sin(turn) * size;
  return Float32Array.of(c, 0, -s, 0, 0, size, 0, 0, s, 0, c, 0, x, y, z, 1);
}

// Turned by x, then y, then z, as a map says it.
export function placed(at, [x, y, z], [sx, sy, sz]) {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return Float32Array.of(
    c * e * sx, c * f * sx, -d * sx, 0,
    (e * d * b - f * a) * sy, (f * d * b + e * a) * sy, c * b * sy, 0,
    (e * d * a + f * b) * sz, (f * d * a - e * b) * sz, c * a * sz, 0,
    ...at, 1);
}

// Turned as both say it, x, then y, then z, or between them, by the short way.
export function turned(at, from, to, share) {
  const one = quaternion(from);
  let other = quaternion(to), alike = one.reduce((sum, value, k) => sum + value * other[k], 0);
  if (alike < 0) [other, alike] = [other.map(value => -value), -alike];
  const angle = Math.acos(Math.min(1, alike)), part = far => angle < 1e-3 ? far : Math.sin(far * angle) / Math.sin(angle);
  const [x, y, z, w] = one.map((value, k) => value * part(1 - share) + other[k] * part(share));
  return Float32Array.of(
    1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
    ...at, 1);
}

function quaternion(angles) {
  const [a, c, e] = angles.map(angle => Math.cos(angle / 2)), [b, d, f] = angles.map(angle => Math.sin(angle / 2));
  return [b * c * e - a * d * f, a * d * e + b * c * f, a * c * f - b * d * e, a * c * e + b * d * f];
}

export function sized(m, sizes) {          // Larger or smaller each of its own ways.
  return m.map((value, k) => k < 12 ? value * (sizes[k >> 2] ?? 1) : value);
}

export function apply(m, [x, y, z]) {
  return [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
}

export function multiply(a, b) {           // First b, then a.
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[4 * c + r] = a[r] * b[4 * c] + a[4 + r] * b[4 * c + 1] + a[8 + r] * b[4 * c + 2] + a[12 + r] * b[4 * c + 3];
    }
  }
  return out;
}

export function inverse(m) {               // Of one that turns, sizes and moves.
  const [a, b, c, , d, e, f, , g, h, i] = m;
  const whole = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e) || 1;
  const turn = [
    e * i - f * h, c * h - b * i, b * f - c * e,
    f * g - d * i, a * i - c * g, c * d - a * f,
    d * h - e * g, b * g - a * h, a * e - b * d,
  ].map(value => value / whole);
  const out = new Float32Array(16);
  for (let k = 0; k < 9; k++) out[k + Math.floor(k / 3)] = turn[k];
  for (let k = 0; k < 3; k++) out[12 + k] = -(out[k] * m[12] + out[4 + k] * m[13] + out[8 + k] * m[14]);
  out[15] = 1;
  return out;
}

// ---- a camera: {from, to, angle (degrees, top to bottom), tilt}

export function axes({ from, to, tilt = 0 }) {
  const ahead = unit(less(to, from)), straight = Math.abs(ahead[1]) > 0.9999 ? [0, 0, 1] : [0, 1, 0];
  const right = unit(cross(ahead, straight)), up = cross(right, ahead);
  const t = tilt * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  return { ahead, right: add(times(right, c), times(up, s)), up: add(times(up, c), times(right, -s)) };
}

// What takes a place to where it is drawn. shape: how wide it is for its height.
export function seen(camera, shape) {
  const { ahead, right, up } = axes(camera), { from, angle = 45 } = camera;
  const view = Float32Array.of(
    right[0], up[0], -ahead[0], 0,
    right[1], up[1], -ahead[1], 0,
    right[2], up[2], -ahead[2], 0,
    -dot(right, from), -dot(up, from), dot(ahead, from), 1);
  const high = 1 / Math.tan(angle * Math.PI / 360), depth = NEAREST - FARTHEST;
  const lens = Float32Array.of(
    high / shape, 0, 0, 0,
    0, high, 0, 0,
    0, 0, (FARTHEST + NEAREST) / depth, -1,
    0, 0, 2 * FARTHEST * NEAREST / depth, 0);
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      for (let k = 0; k < 4; k++) out[4 * c + r] += lens[4 * k + r] * view[4 * c + k];
    }
  }
  return out;
}

// Where the ground at that height is under a point of the canvas (-1 to 1, right and up).
export function onGround(camera, shape, x, y, height = 0) {
  const { ahead, right, up } = axes(camera), high = Math.tan((camera.angle ?? 45) * Math.PI / 360);
  const way = add(ahead, add(times(right, x * high * shape), times(up, y * high)));
  const share = (height - camera.from[1]) / way[1];
  return share > 0 && Number.isFinite(share) ? add(camera.from, times(way, share)) : null;
}
