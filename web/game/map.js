// A map of the game (.pmp): where each of its models goes, and their pictures.
import { text, view } from "./archive.js";
import { readModel } from "./model.js";

const PLACES = 0x20, PLACE = 0x30, PICTURE = 0x20;
const SKY = 1;                             // Small, round the camera and behind all the rest.

export function isMap(bytes) {
  return text(bytes, 0, 3) === "PMP";
}

export function readMap(bytes) {
  const data = view(bytes), models = new Map(), places = [], textures = new Map();
  for (let i = 0; i < data.getUint16(0x10, true); i++) {
    const row = PLACES + i * PLACE, at = data.getUint32(row + 36, true);
    if (!at) continue;
    if (!models.has(at)) models.set(at, readModel(bytes, at));
    const numbers = Array.from({ length: 9 }, (_, k) => data.getFloat32(row + 4 * k, true));
    places.push({ model: models.get(at), at: numbers.slice(0, 3), turn: numbers.slice(3, 6), size: numbers.slice(6), sky: (data.getUint16(row + 44, true) & SKY) > 0 });
  }
  const table = data.getUint32(0x1C, true);
  for (let i = 0; i < data.getUint16(0x1A, true); i++) {
    const row = table + i * PICTURE;
    textures.set(text(bytes, row + 4, 12), bytes.subarray(data.getUint32(row, true)));
  }
  return { places, textures };
}
