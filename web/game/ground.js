// What a map stops (.bcd): its floors and its walls. Those that nobody sees are walls too.
import { text, view } from "./archive.js";

const COUNTS = 0x34, PLACES = 0x38, CORNER = 16, FACE = 48;
const STOPS_PLAYERS = 0x200, KIND = 0xF, WALL = 2, NOT_SEEN = [0x40602, 0x602];
const STEEP = 0.3;                         // How much of a face looks up, from a wall to a floor.
const SHORTEST = 0.1;                      // Metres.

export function isGround(bytes) {
  return text(bytes, 0, 4) === "@bcd";
}

// It adds them to floors, [[x y z] of each corner], and to walls, a Map of {from, to, low, high,
// seen}, which are as fightkit's walls.py gives them.
export function readGround(bytes, floors, walls) {
  const data = view(bytes), corners = data.getUint16(COUNTS, true), faces = data.getUint16(COUNTS + 2, true);
  const cornersAt = data.getUint32(PLACES, true), facesAt = data.getUint32(PLACES + 4, true);
  const three = at => [0, 4, 8].map(k => data.getFloat32(at + k, true));
  for (let i = 0; i < faces; i++) {
    const row = facesAt + i * FACE, what = data.getUint32(row + 36, true);
    if (!(what & STOPS_PLAYERS)) continue;
    const way = three(row), named = [0, 2, 4, 6].map(k => data.getUint16(row + 16 + k, true)).filter(corner => corner < corners);
    const points = named.map(corner => three(cornersAt + corner * CORNER));
    if ((what & KIND) !== WALL) {
      if (way[1] > STEEP) floors.push(points);
    } else if (Math.abs(way[1]) <= STEEP) {
      addWall(walls, points, way, !NOT_SEEN.includes(what));
    }
  }
}

function addWall(walls, points, [nx, , nz], seen) {
  const along = ([x, , z]) => x * -nz + z * nx, round = value => Math.round(value * 100) / 100, flat = ([x, , z]) => [round(x), round(z)];
  const inOrder = [...points].sort((a, b) => along(a) - along(b)), from = flat(inOrder[0]), to = flat(inOrder[inOrder.length - 1]);
  if (Math.hypot(to[0] - from[0], to[1] - from[1]) < SHORTEST) return;
  // One over another is one wall, as high as both.
  const key = [[from, to].sort((a, b) => a[0] - b[0] || a[1] - b[1]), seen].join(), known = walls.get(key);
  const heights = points.map(([, y]) => y);
  walls.set(key, {
    from, to, seen, low: Math.min(known?.low ?? Infinity, ...heights), high: Math.max(known?.high ?? -Infinity, ...heights),
  });
}
