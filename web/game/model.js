// A model of the game (.pmo): the triangles of a boss, of an enemy or of a piece of a map, with
// the pictures they carry and the bones that move them.
import { text, view } from "./archive.js";

const BOX = 0x20, BOX_CORNERS = 8, TEXTURES = 0xA0, TEXTURE = 0x20, BONE = 0xA0;
const SIZES = [0, 1, 2, 4];                 // Of a number: none, a byte, two, a float.
// What a part says of how it is drawn.
const BOTH_FACES = 4, HIDES = 0x10, JOINS = 0xE0, SHINES = 0x800;
const JOIN = { 0: "solid", 0x40: "glow", 0x60: "shadow" };      // The rest, "over".
const LATE = 0x6006;                       // Of a whole model: the rest of what is solid goes before.
const NORMAL = 128, WHOLE = 255;           // A color as its picture has it, and one that hides all.

export function isModel(bytes) {
  return text(bytes, 0, 3) === "PMO";
}

// {textures: [{name, at, slide}], parts: [{texture, second, join, both, hides, shines, count,
// corners}], bones: [...], middle, late}. slide: how far the picture moves in each step of the game.
// second: it goes after all that is solid. both: it is seen from behind too. hides: what is behind
// it, even if it lets see through. shines: its picture is what it reflects. A corner is VERTEX
// floats: x y z, u v, r g b a, which bones it follows, up to four, with how much, and where it faces.
export const VERTEX = 20;

export function readModel(bytes, base = 0) {
  const data = view(bytes), textures = [], parts = [];
  const count = data.getUint8(base + 8), skeleton = data.getUint32(base + 12, true);
  const scale = data.getFloat32(base + 24, true);
  for (let i = 0; i < count; i++) {
    const at = base + TEXTURES + i * TEXTURE;
    textures.push({ name: text(bytes, at + 4, 12), at: data.getUint32(at, true), slide: readSlide(data, at) });
  }
  const last = { color: NORMAL * 0x10101 + WHOLE * 0x1000000, hides: 0 };
  for (const [list, start] of [data.getUint32(base + 16, true), data.getUint32(base + 28, true)].entries())
    if (start) readParts(data, base + start, scale, skeleton > 0, list > 0, last, parts);
  const middle = [0, 1, 2].map(k => Array.from({ length: BOX_CORNERS }, (_, i) => data.getFloat32(base + BOX + 16 * i + 4 * k, true)).reduce((sum, one) => sum + one, 0) / BOX_CORNERS);
  return { textures, parts, bones: skeleton ? readBones(bytes, base + skeleton) : [], middle, late: (data.getUint16(base + 10, true) & LATE) > 0 };
}

export function readSlide(data, row) {     // Of a texture, in the list of a model or of a map.
  return [data.getFloat32(row + 16, true), data.getFloat32(row + 20, true)];
}

// last: what a part that does not say it takes from the one before.
function readParts(data, at, scale, moves, second, last, parts) {
  let hides = !second;
  while (at + 12 <= data.byteLength) {
    const corners = data.getUint16(at, true);
    if (!corners) return;
    const texture = data.getUint8(at + 2), size = data.getUint8(at + 3), flags = data.getUint32(at + 4, true);
    const strips = data.getUint8(at + 9), attribute = data.getUint16(at + 10, true);
    at += 12;
    const bones = [];
    if (moves) for (let i = 0; i < 8; i++) bones.push(data.getUint8(at++));
    if (flags >>> 24 & 1) { last.color = data.getUint32(at, true); at += 4; }
    if ((attribute & HIDES) !== last.hides) { last.hides = attribute & HIDES; hides = last.hides > 0; }
    const lengths = [];
    for (let i = 0; i < strips; i++) { lengths.push(data.getUint16(at, true)); at += 2; }
    const read = readCorners(data, at, corners, size, flags, last.color, bones, scale);
    at += corners * size;
    at += -at & 3;
    const order = triangles(flags >>> 28, corners, lengths);
    const out = new Float32Array(order.length * VERTEX);
    order.forEach((corner, i) => out.set(read.subarray(corner * VERTEX, (corner + 1) * VERTEX), i * VERTEX));
    const join = JOIN[attribute & JOINS] ?? "over";
    parts.push({ texture: texture === 0xFF ? -1 : texture, second, join: second && join === "solid" ? "over" : join, both: (attribute & BOTH_FACES) > 0,
      hides, shines: (attribute & SHINES) > 0, count: order.length, corners: out });
  }
}

function triangles(kind, count, lengths) {
  const order = [];
  const strip = (first, length) => {
    for (let i = 0; i + 2 < length; i++) order.push(first + i, first + i + 1 + (i & 1), first + i + 2 - (i & 1));
  };
  if (lengths.length) {
    let first = 0;
    for (const length of lengths) { strip(first, length); first += length; }
  } else if (kind === 4) strip(0, count);
  else for (let i = 0; i + 2 < count; i += 3) order.push(i, i + 1, i + 2);
  return order;
}

function readCorners(data, start, count, size, flags, color, bones, scale) {
  const uv = flags & 3, tint = flags >>> 2 & 7, face = flags >>> 5 & 3, place = flags >>> 7 & 3, weigh = flags >>> 9 & 3;
  const weights = weigh ? (flags >>> 14 & 7) + 1 : 0, out = new Float32Array(count * VERTEX);
  const number = (at, kind) => kind === 1 ? data.getInt8(at) / 128 : kind === 2 ? data.getInt16(at, true) / 32768 : data.getFloat32(at, true);
  const plain = (at, kind) => kind === 1 ? data.getUint8(at) / 128 : kind === 2 ? data.getUint16(at, true) / 32768 : data.getFloat32(at, true);
  const even = (offset, kind) => kind > 1 ? offset + (-offset & (SIZES[kind] - 1)) : offset;
  for (let i = 0; i < count; i++) {
    let at = 0;
    const from = start + i * size, to = i * VERTEX, found = [];
    for (let k = 0; k < weights; k++) { found.push([plain(from + at, weigh), bones[k] ?? 0]); at += SIZES[weigh]; }
    if (uv) {
      at = even(at, uv);
      out[to + 3] = plain(from + at, uv); out[to + 4] = plain(from + at + SIZES[uv], uv); at += 2 * SIZES[uv];
    }
    let paint = color;
    if (tint === 7) { at += -at & 3; paint = data.getUint32(from + at, true); at += 4; }
    else if (tint >= 4) { at += at & 1; paint = widened(tint, data.getUint16(from + at, true)); at += 2; }
    for (let k = 0; k < 4; k++) out[to + 5 + k] = (paint >>> 8 * k & 255) / (k < 3 ? NORMAL : WHOLE);
    if (face) {
      at = even(at, face);
      for (let k = 0; k < 3; k++) out[to + 17 + k] = number(from + at + k * SIZES[face], face);
      at += 3 * SIZES[face];
    }
    at = even(at, place);
    for (let k = 0; k < 3; k++) out[to + k] = number(from + at + k * SIZES[place], place) * scale;
    found.sort((a, b) => b[0] - a[0]);
    const all = found.slice(0, 4).reduce((sum, one) => sum + one[0], 0) || 1;
    for (let k = 0; k < 4; k++) {
      out[to + 9 + k] = found[k] ? found[k][1] : 0;
      out[to + 13 + k] = found[k] ? found[k][0] / all : k ? 0 : 1;
    }
  }
  return out;
}

function widened(kind, color) {            // 16 bits of color to 32.
  const part = (at, bits) => Math.round((color >>> at & (1 << bits) - 1) * 255 / ((1 << bits) - 1));
  const parts = kind === 4 ? [part(0, 5), part(5, 6), part(11, 5), 255]
    : kind === 5 ? [part(0, 5), part(5, 5), part(10, 5), part(15, 1)] : [part(0, 4), part(4, 4), part(8, 4), part(12, 4)];
  return (parts[0] | parts[1] << 8 | parts[2] << 16 | parts[3] << 24) >>> 0;
}

// {name, parent, matrix (as it stands, from its parent), back (from the model to the bone)}.
function readBones(bytes, at) {
  const data = view(bytes), bones = [];
  for (let i = 0; i < data.getUint32(at + 8, true); i++) {
    const row = at + 16 + i * BONE, numbers = from => Float32Array.from({ length: 16 }, (_, k) => data.getFloat32(row + from + 4 * k, true));
    bones.push({ name: text(bytes, row + 16, 16), parent: data.getInt16(row + 4, true), matrix: numbers(0x20), back: numbers(0x60) });
  }
  return bones;
}
