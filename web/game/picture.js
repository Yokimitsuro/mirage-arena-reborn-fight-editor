// A picture of the game (.tm2): its first size, as red, green, blue and alpha.
import { view } from "./archive.js";

const START = 16, LEAST = 64;
const BYTES = [0, 2, 3, 4];                // Of a color, by its kind: 16 bits, 24 or 32.
const IN_A_LIST = 4, EIGHT_BITS = 5;       // Kinds of a picture whose dots say which color of a list each is.
const FEW = 16, IN_ORDER = 0x80;

export function isPicture(bytes) {
  return bytes.length > LEAST && String.fromCharCode(...bytes.subarray(0, 4)) === "TIM2";
}

// given: {colors, pixels}, those of another one that is like this in all the rest.
export function readPicture(bytes, given = {}) {
  const data = view(bytes), colors = data.getUint32(START + 4, true), dots = data.getUint32(START + 8, true);
  const at = START + data.getUint16(START + 12, true), many = data.getUint16(START + 14, true);
  const order = bytes[START + 18], kind = bytes[START + 19];
  const width = data.getUint16(START + 20, true), height = data.getUint16(START + 22, true), count = width * height;
  const pixels = new Uint8ClampedArray(count * 4), own = given.pixels ?? bytes.subarray(at, at + dots);
  if (kind < IN_A_LIST) {
    for (let i = 0; i < count; i++) putColor(own, i * BYTES[kind], kind, pixels, i * 4);
  } else {
    const list = given.colors ?? bytes.subarray(at + dots, at + dots + colors), inList = order & 0x3F;
    const isTurned = many > FEW && !(order & IN_ORDER);
    for (let i = 0; i < count; i++) {
      const dot = kind === EIGHT_BITS ? own[i] : own[i >> 1] >> (i & 1 ? 4 : 0) & 15;
      const from = (isTurned ? turned(dot) : dot) * BYTES[inList];
      if (from < colors) putColor(list, from, inList, pixels, i * 4);
    }
  }
  return { width, height, colors: many, pixels };
}

// As the game has it in the card, where each side is a power of two: the corners of a model count with
// that size, so a face whose eyes are 96 dots wide would lose one of them. What is over repeats its edge.
export function filled(picture) {
  const { width, height, pixels } = picture, wide = powerOfTwo(width), high = powerOfTwo(height);
  if (wide === width && high === height) return picture;
  const from = new Uint32Array(pixels.buffer, pixels.byteOffset, width * height), to = new Uint32Array(wide * high);
  for (let y = 0; y < high; y++) {
    const row = Math.min(y, height - 1) * width;
    to.set(from.subarray(row, row + width), y * wide);
    to.fill(from[row + width - 1], y * wide + width, (y + 1) * wide);
  }
  return { ...picture, width: wide, height: high, pixels: new Uint8ClampedArray(to.buffer) };
}
const powerOfTwo = size => 2 ** Math.ceil(Math.log2(size));

// Of 256 colors, the second and the third row of each four are the other way round.
const turned = dot => dot & ~0x18 | (dot & 8) << 1 | (dot & 16) >> 1;

function putColor(from, at, kind, pixels, to) {
  if (kind === 1) {
    const color = from[at] | from[at + 1] << 8;
    for (let k = 0; k < 3; k++) pixels[to + k] = (color >> 5 * k & 31) * 255 / 31;
    pixels[to + 3] = color >> 15 ? 255 : 0;
  } else {
    for (let k = 0; k < 3; k++) pixels[to + k] = from[at + k];
    pixels[to + 3] = kind === 2 ? 255 : from[at + 3];
  }
}
