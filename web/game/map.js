// A map of the game (.pmp): where each of its models goes, and their pictures.
import { text, view } from "./archive.js";
import { readModel, readSlide } from "./model.js";

const PLACES = 0x20, PLACE = 0x30, PICTURE = 0x20;
// What a map says of each: small, round the camera and behind all the rest; of what lets see
// through, the first one, which hides what is behind it, or the last one; and after the others.
const SKY = 1, FIRST = 0x20, LAST = 0x10, LATE = 8;

export function isMap(bytes) {
  return text(bytes, 0, 3) === "PMP";
}

export function readMap(bytes) {
  const data = view(bytes), models = new Map(), places = [], textures = new Map(), slides = new Map();
  for (let i = 0; i < data.getUint16(0x10, true); i++) {
    const row = PLACES + i * PLACE, at = data.getUint32(row + 36, true);
    if (!at) continue;
    if (!models.has(at)) models.set(at, readModel(bytes, at));
    const numbers = Array.from({ length: 9 }, (_, k) => data.getFloat32(row + 4 * k, true));
    const flags = data.getUint16(row + 44, true);
    places.push({ model: models.get(at), at: numbers.slice(0, 3), turn: numbers.slice(3, 6), size: numbers.slice(6),
      sky: (flags & SKY) > 0, first: (flags & FIRST) > 0, last: (flags & LAST) > 0, late: (flags & LATE) > 0 });
  }
  places.sort((a, b) => (a.late || a.model.late) - (b.late || b.model.late));
  const table = data.getUint32(0x1C, true);
  for (let i = 0; i < data.getUint16(0x1A, true); i++) {
    const row = table + i * PICTURE;
    const name = text(bytes, row + 4, 12);
    textures.set(name, bytes.subarray(data.getUint32(row, true)));
    slides.set(name, readSlide(data, row));
  }
  return { places, textures, slides };
}
