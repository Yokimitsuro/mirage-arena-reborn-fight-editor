// A model of the game (.pmo): the triangles of a boss, of an enemy or of a piece of a map, with
// the pictures they carry and the bones that move them.
import { text, view } from "./archive.js";
import { readCorners } from "./corners.js";

const BOX = 0x20, BOX_CORNERS = 8;
const TEXTURES = 0xA0, TEXTURE = 0x20, NO_TEXTURE = 0xFF;
const PART = 12, PART_BONES = 8;
const BONES = 16, BONE = 0xA0;
// What a part says of how it is drawn.
const BOTH_FACES = 4, HIDES = 0x10, JOINS = 0xE0, SHINES = 0x800;
const JOIN = { 0: "solid", 0x40: "glow", 0x60: "shadow" };     // The rest, "over".
const LATE = 0x6006;                       // Of a whole model: the rest of what is solid goes before.
const STRIP = 4;                           // Triangles that share their sides, if it does not say of how many.
const USUAL_COLOR = 0xFF808080;            // As its picture has it, and it hides all.

// Of a corner: x y z, u v, r g b a, which bones it follows, up to four, with how much, and where it faces.
export { VERTEX } from "./corners.js";

export function isModel(bytes) {
  return text(bytes, 0, 3) === "PMO";
}

// {textures: [{name, at, slide}], parts: [{group, texture, second, join, both, hides, shines, count,
// corners}], bones: [{name, parent, matrix, back}], middle, late}.
// slide: how far the picture moves in each step of the game. second: it goes after all that is solid.
// both: it is seen from behind too. hides: what is behind it, even if it lets see through.
// shines: its picture is what it reflects. base: where it starts, if it is in a map.
export function readModel(bytes, base = 0) {
  const data = view(bytes), skeleton = data.getUint32(base + 12, true), textures = [];
  for (let i = 0; i < data.getUint8(base + 8); i++) {
    const at = base + TEXTURES + i * TEXTURE;
    textures.push({ name: text(bytes, at + 4, 12), at: data.getUint32(at, true), slide: readSlide(data, at) });
  }
  return {
    textures, parts: readParts(data, base, skeleton > 0), bones: skeleton ? readBones(bytes, base + skeleton) : [],
    middle: middleOfBox(data, base + BOX), late: (data.getUint16(base + 10, true) & LATE) > 0,
  };
}

export function readSlide(data, row) {     // Of a texture, in the list of a model or of a map.
  return [data.getFloat32(row + 16, true), data.getFloat32(row + 20, true)];
}

function middleOfBox(data, at) {
  const middle = [0, 0, 0];
  for (let i = 0; i < BOX_CORNERS; i++) {
    for (let k = 0; k < 3; k++) middle[k] += data.getFloat32(at + 16 * i + 4 * k, true) / BOX_CORNERS;
  }
  return middle;
}

// ---- its parts, in two lists: the solid ones and those that let see through

function readParts(data, base, moves) {
  const parts = [], scale = data.getFloat32(base + 24, true);
  const known = { color: USUAL_COLOR, hides: 0 };    // What a part that does not say it takes from the one before.
  for (const [second, from] of [[false, 16], [true, 28]]) {
    const start = data.getUint32(base + from, true);
    if (start) readList(data, base + start, { scale, moves, second }, known, parts);
  }
  return parts;
}

function readList(data, at, { scale, moves, second }, known, parts) {
  let hides = !second;
  const take = bytes => (at += bytes) - bytes;       // Where that much is.
  while (at + PART <= data.byteLength) {
    const head = take(PART), corners = data.getUint16(head, true);
    if (!corners) return;
    const texture = data.getUint8(head + 2), size = data.getUint8(head + 3), flags = data.getUint32(head + 4, true);
    const group = data.getUint8(head + 8), strips = data.getUint8(head + 9), look = data.getUint16(head + 10, true);
    const bones = moves ? Array.from({ length: PART_BONES }, () => data.getUint8(take(1))) : [];
    if (flags >>> 24 & 1) known.color = data.getUint32(take(4), true);
    if ((look & HIDES) !== known.hides) {
      known.hides = look & HIDES;
      hides = known.hides > 0;
    }
    const lengths = Array.from({ length: strips }, () => data.getUint16(take(2), true));
    const read = readCorners(data, take(corners * size), { count: corners, size, flags, color: known.color, bones, scale });
    take(-at & 3);
    const order = triangles(flags >>> 28, corners, lengths), join = JOIN[look & JOINS] ?? "over";
    parts.push({
      group, texture: texture === NO_TEXTURE ? -1 : texture, second, join: second && join === "solid" ? "over" : join,
      both: (look & BOTH_FACES) > 0, hides, shines: (look & SHINES) > 0, count: order.length, corners: read(order),
    });
  }
}

function triangles(kind, count, lengths) { // The corners of each, by their order.
  const order = [];
  const strip = (first, length) => {
    for (let i = 0; i + 2 < length; i++) order.push(first + i, first + i + 1 + (i & 1), first + i + 2 - (i & 1));
  };
  if (lengths.length) {
    let first = 0;
    for (const length of lengths) {
      strip(first, length);
      first += length;
    }
  } else if (kind === STRIP) {
    strip(0, count);
  } else {
    for (let i = 0; i + 2 < count; i += 3) order.push(i, i + 1, i + 2);
  }
  return order;
}

// ---- its bones. matrix: as it stands, from its parent. back: from the model to the bone

function readBones(bytes, at) {
  const data = view(bytes);
  return Array.from({ length: data.getUint32(at + 8, true) }, (_, i) => {
    const row = at + BONES + i * BONE;
    const matrix = from => Float32Array.from({ length: 16 }, (_, k) => data.getFloat32(row + from + 4 * k, true));
    return { name: text(bytes, row + 16, 16), parent: data.getInt16(row + 4, true), matrix: matrix(0x20), back: matrix(0x60) };
  });
}
