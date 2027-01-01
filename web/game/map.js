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

// {places: [{model, at, turn, size, sky, first, last}], textures: Map(name → its bytes),
//  slides: Map(name → how far it moves in each step of the game)}
export function readMap(bytes) {
  return { places: readPlaces(bytes), ...readTextures(bytes) };
}

function readPlaces(bytes) {
  const data = view(bytes), models = new Map(), places = [];
  for (let i = 0; i < data.getUint16(0x10, true); i++) {
    const row = PLACES + i * PLACE, at = data.getUint32(row + 36, true), flags = data.getUint16(row + 44, true);
    if (!at) continue;
    if (!models.has(at)) models.set(at, readModel(bytes, at));
    const model = models.get(at), three = from => [0, 4, 8].map(k => data.getFloat32(row + from + k, true));
    places.push({
      model, at: three(0), turn: three(12), size: three(24), sky: (flags & SKY) > 0, first: (flags & FIRST) > 0,
      last: (flags & LAST) > 0, late: (flags & LATE) > 0 || model.late,
    });
  }
  return places.sort((a, b) => a.late - b.late);
}

function readTextures(bytes) {
  const data = view(bytes), table = data.getUint32(0x1C, true), textures = new Map(), slides = new Map();
  for (let i = 0; i < data.getUint16(0x1A, true); i++) {
    const row = table + i * PICTURE, name = text(bytes, row + 4, 12);
    textures.set(name, bytes.subarray(data.getUint32(row, true)));
    slides.set(name, readSlide(data, row));
  }
  return { textures, slides };
}
