// The motions of a boss or an enemy (.pam), and where they leave the bones of its model.
import { text, view } from "./archive.js";
import { VERTEX } from "./model.js";

const TABLE = 16, ROW = 16, HEAD = 12;
const CHANNELS = [3, 4, 5, 0, 1, 2, 6, 7, 8];    // In the order of the file: place, angles, size.
export const MOTION_STEPS = 30;                  // A second, unless the motion says another number.

// [{name, frames, rate, bones: [[nine channels: {times, values}]]}]
export function readMotions(bytes) {
  const data = view(bytes), motions = [];
  for (let i = 0; i < data.getUint32(4, true); i++) {
    const row = TABLE + i * ROW, at = data.getUint32(row, true);
    if (at) motions.push({ name: text(bytes, row + 4, 12), at, bytes });
  }
  return motions;
}

export function readMotion(motion) {
  if (motion.bones) return motion;
  const data = view(motion.bytes);
  let at = motion.at;
  motion.rate = motion.bytes[at + 2] || MOTION_STEPS;
  const count = data.getUint16(at + 6, true);
  motion.frames = data.getUint16(at + 8, true);
  at += HEAD;
  const flags = Array.from({ length: count }, (_, i) => data.getUint16(at + 2 * i, true));
  at += 2 * count;
  const short = motion.frames > 255 ? 2 : 1, frame = from => short === 2 ? data.getUint16(from, true) : data.getUint8(from);
  motion.bones = flags.map(flag => CHANNELS.map((_, bit) => {
    if (!(flag >> bit & 1)) return null;
    const high = data.getFloat32(at, true), low = data.getFloat32(at + 4, true), keys = frame(at + 8);
    at += 8 + short;
    if (keys === 1) return { times: [0], values: [high] };
    const every = keys === motion.frames, times = [], values = [];
    for (let k = 0; k < keys; k++) {
      times.push(every ? k : frame(at));
      at += every ? 0 : short;
      values.push(low + (high - low) * data.getUint16(at, true) / 65535);
      at += 2;
    }
    return { times, values };
  }));
  return motion;
}

function valueAt(channel, frame) {
  const { times, values } = channel;
  if (frame <= times[0]) return values[0];
  for (let i = 1; i < times.length; i++)
    if (frame <= times[i]) {
      const part = (frame - times[i - 1]) / (times[i] - times[i - 1] || 1);
      return values[i - 1] + (values[i] - values[i - 1]) * part;
    }
  return values[values.length - 1];
}

export function multiply(a, b) {               // By columns: first b, then a.
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      out[4 * c + r] = a[r] * b[4 * c] + a[4 + r] * b[4 * c + 1] + a[8 + r] * b[4 * c + 2] + a[12 + r] * b[4 * c + 3];
  return out;
}

function inverse(m) {                          // Of one that turns, sizes and moves.
  const [a, b, c, , d, e, f, , g, h, i] = m;
  const whole = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e) || 1;
  const turn = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d]
    .map(value => value / whole);
  const out = new Float32Array(16);
  for (let k = 0; k < 9; k++) out[k + Math.floor(k / 3)] = turn[k];
  for (let k = 0; k < 3; k++) out[12 + k] = -(out[k] * m[12] + out[4 + k] * m[13] + out[8 + k] * m[14]);
  out[15] = 1;
  return out;
}

function placed([x, y, z, px, py, pz, sx, sy, sz]) {   // Turned by x, then y, then z.
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return new Float32Array([
    c * e * sx, c * f * sx, -d * sx, 0,
    (e * d * b - f * a) * sy, (f * d * b + e * a) * sy, c * b * sy, 0,
    (e * d * a + f * b) * sz, (f * d * a - e * b) * sz, c * a * sz, 0,
    px, py, pz, 1]);
}

// Where the bones stand in the model as it was made.
function atRest(bones) {
  const out = [];
  bones.forEach((bone, i) => { out[i] = bone.parent >= 0 && bone.parent < i ? multiply(out[bone.parent], bone.matrix) : bone.matrix; });
  return out;
}

// {places: where each bone is, moves: what takes the corners there} at a frame of a motion, or as
// it was made without one. stay: he does not leave his place, wherever the motion takes him.
export function pose(model, motion, frame, stay = true) {
  const rest = model.rest ??= atRest(model.bones), back = model.back ??= rest.map(inverse), places = [];
  model.bones.forEach((bone, i) => {
    let own = bone.matrix;
    if (motion && motion.bones[i]) {
      const values = [0, 0, 0, 0, 0, 0, 1, 1, 1];
      motion.bones[i].forEach((channel, bit) => { if (channel) values[CHANNELS[bit]] = valueAt(channel, frame); });
      if (stay && i === 0) values[3] = values[5] = 0;
      own = placed(values);
    }
    places[i] = bone.parent >= 0 && bone.parent < i ? multiply(places[bone.parent], own) : own;
  });
  return { places, moves: places.map((place, i) => multiply(place, back[i])) };
}

// The corners of a part (model.js) where those moves take them: x y z, u v, r g b a, and where they
// face, which only what shines needs.
export const DRAWN = 12;
export function posed(part, moves, out = new Float32Array(part.count * DRAWN)) {
  const from = part.corners;
  for (let i = 0; i < part.count; i++) {
    const a = i * VERTEX, b = i * DRAWN, x = from[a], y = from[a + 1], z = from[a + 2];
    let px = 0, py = 0, pz = 0;
    if (part.shines) out.set(faced(from, a, moves), b + 9);
    if (!moves) { px = x; py = y; pz = z; } else
      for (let k = 0; k < 4; k++) {
        const share = from[a + 13 + k];
        if (!share) continue;
        const m = moves[from[a + 9 + k]] ?? moves[0];
        px += share * (m[0] * x + m[4] * y + m[8] * z + m[12]);
        py += share * (m[1] * x + m[5] * y + m[9] * z + m[13]);
        pz += share * (m[2] * x + m[6] * y + m[10] * z + m[14]);
      }
    out[b] = px; out[b + 1] = py; out[b + 2] = pz;
    for (let k = 0; k < 6; k++) out[b + 3 + k] = from[a + 3 + k];
  }
  return out;
}

function faced(from, a, moves) {
  const way = [from[a + 17], from[a + 18], from[a + 19]], m = moves && (moves[from[a + 9]] ?? moves[0]);      // The bone it follows most.
  return m ? [0, 1, 2].map(k => m[k] * way[0] + m[4 + k] * way[1] + m[8 + k] * way[2]) : way;
}

// The one of waiting, by the numbers that they give it.
export function idleOf(motions) {
  const found = ["010", "011", "001", "002"].map(name => motions.find(motion => motion.name === name)).find(Boolean);
  if (found) readMotion(found);
  return found ?? null;
}
