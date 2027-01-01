// The text of some walls: which ones of a map show an effect when somebody runs into them.
import { number } from "./text.js";

const NUMBER = "(-?(?:\\d+\\.?\\d*|\\.\\d+))";
const HEIGHT = `(?: height ${NUMBER} to ${NUMBER})?`;
const WALL = new RegExp(`^(#\\s*)?wall:\\s*${NUMBER} ${NUMBER} to ${NUMBER} ${NUMBER}${HEIGHT}\\s*(?:#.*)?$`, "i");
const CIRCLE = new RegExp(`^(#\\s*)?circle:\\s*${NUMBER} ${NUMBER} radius ${NUMBER}${HEIGHT}\\s*(?:#.*)?$`, "i");
const SAME_PLACE = 0.03;                   // Metres.

// [{at, off, from, to, low, high} or {at, off, middle, radius, low, high}]
// at: its line. off: it has a # before it. low and high: null if it is of any height.
export function readWalls(text) {
  return text.lines.map(readLine).filter(Boolean);
}
function readLine(line, at) {
  const spaced = line.trim().replace(/\s+/g, " ");
  const numbers = found => found.slice(2).map(one => one === undefined ? null : Number(one));
  const wall = WALL.exec(spaced);
  if (wall) {
    const [x, z, toX, toZ, low, high] = numbers(wall);
    return { at, off: Boolean(wall[1]), from: [x, z], to: [toX, toZ], low, high };
  }
  const circle = CIRCLE.exec(spaced);
  if (!circle) return null;
  const [x, z, radius, low, high] = numbers(circle);
  return { at, off: Boolean(circle[1]), middle: [x, z], radius, low, high };
}

export function writeWall(wall) {
  const place = values => values.map(number).join(" ");
  const shape = wall.from
    ? `wall: ${place(wall.from)} to ${place(wall.to)}`
    : `circle: ${place(wall.middle)} radius ${number(wall.radius)}`;
  return anyHeight(wall) ? shape : `${shape} height ${number(wall.low)} to ${number(wall.high)}`;
}
const anyHeight = wall => wall.low === null || wall.low === undefined;

// Whether the first, of the text, is the other one, of the map.
export function sameWall(wall, other) {
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < SAME_PLACE;
  if (!wall.from || !other.from) return false;
  const same = near(wall.from, other.from) && near(wall.to, other.to) || near(wall.from, other.to) && near(wall.to, other.from);
  return same && (anyHeight(wall) || Math.abs(wall.low - other.low) < SAME_PLACE);
}

// Those of a map that are in the text go out of it, and the others come in. One that goes stays
// with a # before it, for it to come back as it was.
export function toggleWalls(text, walls) {
  for (const wall of walls) {
    const known = readWalls(text).find(one => sameWall(one, wall));
    if (known?.off) text.lines[known.at] = text.lines[known.at].replace(/^\s*#\s*/, "");
    else if (known) text.lines[known.at] = `# ${text.lines[known.at].trim()}`;
    else text.insert(text.last(), writeWall(wall));
  }
}
