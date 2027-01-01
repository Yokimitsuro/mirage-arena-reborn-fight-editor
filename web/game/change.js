// The pictures of a map that change (.txa): signs that go on and off, screens, water. Each has
// another picture, and how much there is of it goes up and down; or several, one after another.
import { text, view } from "./archive.js";
import { readPicture } from "./picture.js";

const HEAD = 16, CHANGE = 0x38, WAY = 24, STEP = 12;
export const CHANGE_STEPS = 60;             // Of the game, in a second.
const ALL = 100, FEW_COLORS = 16;

export function isChanges(bytes) {
  return text(bytes, 0, 3) === "TXA";
}

// pictures: the map's, as they are in it, by their names. It gives Map(name → {steps, again}).
// steps: [{lasts, from, to, picture}], where from and to are how much there is of the picture.
// again: how many of the last ones go round and round.
export function readChanges(bytes, pictures) {
  const data = view(bytes), found = new Map();
  for (let i = 0; i < data.getUint16(6, true); i++) {
    const at = HEAD + i * CHANGE, name = text(bytes, at + 16, 12), own = pictures.get(name);
    if (!own) continue;
    const colors = data.getUint32(at + 40, true), turns = data.getUint16(at + 44, true) > 0;
    const way = data.getUint32(at + 52, true) + WAY * data.getUint16(at + 50, true);
    const steps = [], read = new Map(), count = data.getUint16(way + 18, true), first = data.getUint32(way + 20, true);
    for (let row = first; row < first + count * STEP; row += STEP) {
      const from = turns ? data.getUint32(row, true) : colors;
      if (!read.has(from)) read.set(from, readPicture(own, !from ? {} : turns ? { pixels: bytes.subarray(from) } : { colors: bytes.subarray(from) }));
      steps.push({ lasts: data.getInt16(row + 4, true), from: turns ? 1 : bytes[row] / ALL, to: turns ? 1 : bytes[row + 1] / ALL, picture: read.get(from) });
    }
    if (!turns) for (const picture of read.values()) unseen(picture);
    if (steps.length) found.set(name, { steps, again: Math.min(steps.length, Math.max(1, -data.getInt16(way + 16, true))) });
  }
  return found;
}

// The game draws these from its own larger copies, where what is not seen has no color: as it
// comes, what shines loses its color too, and not only how much there is of it.
function unseen({ colors, pixels }) {
  if (colors <= FEW_COLORS) for (let i = 0; i < pixels.length; i += 4) if (!pixels[i + 3]) pixels.fill(0, i, i + 3);
}

// What there is of it at a time, in steps of the game: {picture, share}.
export function changeAt({ steps, again }, time) {
  const lasts = step => Math.max(1, step.lasts), sum = some => some.reduce((all, step) => all + lasts(step), 0);
  const before = sum(steps.slice(0, -again));
  let left = time < before ? time : before + (time - before) % sum(steps.slice(-again));
  const step = steps.find(one => left < lasts(one) || (left -= lasts(one), false)) ?? steps.at(-1);
  return { picture: step.picture, share: step.from + (step.to - step.from) * Math.min(1, left / lasts(step)) };
}
