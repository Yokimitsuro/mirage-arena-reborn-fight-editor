// The corners of a part of a model (.pmo), which has in each only what it needs, and as small as it can.
export const VERTEX = 20;                  // Numbers of one, once read: those that model.js says.

const MOST_BONES = 4;
const SIZES = [0, 1, 2, 4];                // Bytes of a number: none, a byte, two, a float.
const SHORT = 2;
const NORMAL = 128, WHOLE = 255;           // A color as its picture has it, and one that hides all.
// The bits of each color of 16, from red: what there is of each is what its bits say of all that they can.
const COLORS = { 4: [5, 6, 5], 5: [5, 5, 5, 1], 6: [4, 4, 4, 4] };
const WHOLE_COLOR = 7;

// part: {count, size (bytes of each), flags, color (if they have none), bones, scale}.
// It gives a function: order → those corners, one after another.
export function readCorners(data, start, part) {
  const { count, size } = part, shape = shapeOf(part.flags), read = new Float32Array(count * VERTEX);
  for (let i = 0; i < count; i++) readCorner(data, start + i * size, shape, part, read.subarray(i * VERTEX, (i + 1) * VERTEX));
  return order => {
    const out = new Float32Array(order.length * VERTEX);
    order.forEach((corner, i) => out.set(read.subarray(corner * VERTEX, (corner + 1) * VERTEX), i * VERTEX));
    return out;
  };
}

// The kind of number that each thing is (SIZES), or of color.
function shapeOf(flags) {
  const weigh = flags >>> 9 & 3;
  return {
    spot: flags & 3, color: flags >>> 2 & 7, face: flags >>> 5 & 3, place: flags >>> 7 & 3, weigh,
    weights: weigh ? (flags >>> 14 & 7) + 1 : 0,
  };
}

function readCorner(data, from, shape, { color, bones, scale }, out) {
  let at = 0;
  const even = bytes => { at += -at & bytes - 1; };            // The larger ones start at an even place.
  const next = (kind, read = signed) => {
    at += SIZES[kind];
    return read(data, from + at - SIZES[kind], kind);
  };
  const several = (count, kind, read) => Array.from({ length: count }, () => next(kind, read));

  const weights = several(shape.weights, shape.weigh, unsigned).map((share, k) => ({ share, bone: bones[k] ?? 0 }));
  if (shape.spot) {
    even(SIZES[shape.spot]);
    out.set(several(2, shape.spot, unsigned), 3);
  }
  let paint = color;
  if (shape.color === WHOLE_COLOR) {
    even(4);
    paint = data.getUint32(from + at, true);
    at += 4;
  } else if (shape.color in COLORS) {
    even(SHORT);
    paint = widened(COLORS[shape.color], data.getUint16(from + at, true));
    at += SHORT;
  }
  for (let k = 0; k < 4; k++) out[5 + k] = (paint >>> 8 * k & 255) / (k < 3 ? NORMAL : WHOLE);
  if (shape.face) {
    even(SIZES[shape.face]);
    out.set(several(3, shape.face), 17);
  }
  even(SIZES[shape.place] || 1);
  out.set(several(3, shape.place).map(value => value * scale), 0);
  putWeights(weights, out);
}

const signed = (data, at, kind) =>
  kind === 1 ? data.getInt8(at) / 128 : kind === SHORT ? data.getInt16(at, true) / 32768 : data.getFloat32(at, true);
const unsigned = (data, at, kind) =>
  kind === 1 ? data.getUint8(at) / 128 : kind === SHORT ? data.getUint16(at, true) / 32768 : data.getFloat32(at, true);

function putWeights(weights, out) {        // Those that count most, and all of it between them.
  const most = weights.sort((a, b) => b.share - a.share).slice(0, MOST_BONES), all = most.reduce((sum, one) => sum + one.share, 0) || 1;
  for (let k = 0; k < MOST_BONES; k++) {
    out[9 + k] = most[k]?.bone ?? 0;
    out[13 + k] = most[k] ? most[k].share / all : k ? 0 : 1;
  }
}

function widened(bits, color) {            // 16 bits of color to 32.
  let at = 0, all = bits.length < 4 ? WHOLE << 24 : 0;
  bits.forEach((wide, k) => {
    const most = (1 << wide) - 1;
    all |= Math.round((color >>> at & most) * WHOLE / most) << 8 * k;
    at += wide;
  });
  return all >>> 0;
}
