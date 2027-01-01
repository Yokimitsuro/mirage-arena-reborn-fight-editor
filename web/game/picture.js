// A picture of the game (.tm2): its first size, as red, green, blue and alpha.
import { view } from "./archive.js";

export function isPicture(bytes) {
  return bytes.length > 64 && String.fromCharCode(...bytes.subarray(0, 4)) === "TIM2";
}

// given: {colors, pixels}, those of another one that is like this in all the rest.
export function readPicture(bytes, given = {}) {
  const data = view(bytes), start = 16;
  const colors = data.getUint32(start + 4, true), pixels = data.getUint32(start + 8, true);
  const head = data.getUint16(start + 12, true), many = data.getUint16(start + 14, true);
  const kind = bytes[start + 19], order = bytes[start + 18], width = data.getUint16(start + 20, true), height = data.getUint16(start + 22, true);
  const at = start + head, out = new Uint8ClampedArray(width * height * 4), deep = order & 0x3F;     // Of the colors: 1, 16 bits; 2, 24; 3, 32.
  const dots = given.pixels ?? bytes.subarray(at, at + pixels), inks = given.colors ?? bytes.subarray(at + pixels, at + pixels + colors);
  const color = (from, at, to, bits) => {
    if (bits === 1) {
      const c = from[at] | from[at + 1] << 8;
      out.set([(c & 31) * 255 / 31, (c >> 5 & 31) * 255 / 31, (c >> 10 & 31) * 255 / 31, c >> 15 ? 255 : 0], to);
    } else out.set([from[at], from[at + 1], from[at + 2], bits === 2 ? 255 : from[at + 3]], to);
  };
  const size = [0, 2, 3, 4];
  if (kind <= 3) for (let i = 0; i < width * height; i++) color(dots, i * size[kind], i * 4, kind);
  else for (let i = 0; i < width * height; i++) {
    let index = kind === 5 ? dots[i] : dots[i >> 1] >> (i & 1 ? 4 : 0) & 15;
    // Of 256 colors, the second and the third row of each four are the other way round.
    if (many > 16 && !(order & 0x80)) index = index & ~0x18 | (index & 8) << 1 | (index & 16) >> 1;
    if (index * size[deep] < colors) color(inks, index * size[deep], i * 4, deep);
  }
  return { width, height, colors: many, pixels: out };
}
