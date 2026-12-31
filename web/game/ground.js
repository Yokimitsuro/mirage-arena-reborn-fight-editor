// What a map stops (.bcd): its floors and its walls. Those that nobody sees are walls too.
import { text, view } from "./archive.js";

const COUNTS = 0x34, PLACES = 0x38, CORNER = 16, FACE = 48;
const STOPS_PLAYERS = 0x200, KIND = 0xF, WALL = 2, NOT_SEEN = [0x40602, 0x602], STEEP = 0.3;

export function isGround(bytes) {
  return text(bytes, 0, 4) === "@bcd";
}

// {floors: [[x y z] of each corner], walls: [{from, to, low, high, seen}]}, the walls as
// fightkit's walls.py gives them.
export function readGround(bytes, floors = [], found = new Map()) {
  const data = view(bytes), corners = data.getUint16(COUNTS, true), faces = data.getUint16(COUNTS + 2, true);
  const cornersAt = data.getUint32(PLACES, true), facesAt = data.getUint32(PLACES + 4, true), round = value => Math.round(value * 100) / 100;
  for (let i = 0; i < faces; i++) {
    const row = facesAt + i * FACE, what = data.getUint32(row + 36, true);
    if (!(what & STOPS_PLAYERS)) continue;
    const [nx, ny, nz] = [0, 4, 8].map(k => data.getFloat32(row + k, true)), points = [];
    for (let k = 0; k < 4; k++) {
      const corner = data.getUint16(row + 16 + 2 * k, true);
      if (corner < corners) points.push([0, 4, 8].map(c => data.getFloat32(cornersAt + corner * CORNER + c, true)));
    }
    if ((what & KIND) !== WALL) { if (ny > STEEP) floors.push(points); continue; }
    if (Math.abs(ny) > STEEP) continue;
    points.sort((a, b) => a[0] * -nz + a[2] * nx - (b[0] * -nz + b[2] * nx));
    const from = [round(points[0][0]), round(points[0][2])], last = points[points.length - 1], to = [round(last[0]), round(last[2])];
    if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 0.1) continue;
    const seen = !NOT_SEEN.includes(what), heights = points.map(point => point[1]);
    const key = [[from, to].sort((a, b) => a[0] - b[0] || a[1] - b[1]).join(), seen].join(), known = found.get(key);
    found.set(key, { from, to, seen, low: Math.min(known?.low ?? Infinity, ...heights), high: Math.max(known?.high ?? -Infinity, ...heights) });
  }
  return { floors, found };
}
