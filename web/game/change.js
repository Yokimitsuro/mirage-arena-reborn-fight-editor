// The pictures of a map that change (.txa): signs that go on and off, screens, water. Each has
// another picture, and how much there is of it goes up and down; or several, one after another.
import { text, view } from "./archive.js";
import { readPicture } from "./picture.js";

export const CHANGE_STEPS = 60;            // Of the game, in a second.
const HEAD = 16, CHANGE = 0x38, WAY = 24, STEP = 12;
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
    const change = own && readChange(bytes, data, at, own);
    if (change?.steps.length) found.set(name, change);
  }
  return found;
}

function readChange(bytes, data, at, own) {
  const colors = data.getUint32(at + 40, true), turns = data.getUint16(at + 44, true) > 0;       // Several, or one that comes and goes.
  const way = data.getUint32(at + 52, true) + WAY * data.getUint16(at + 50, true);
  const again = -data.getInt16(way + 16, true), count = data.getUint16(way + 18, true), first = data.getUint32(way + 20, true);
  const read = new Map();
  const pictureAt = from => {
    if (!read.has(from)) read.set(from, readPicture(own, !from ? {} : { [turns ? "pixels" : "colors"]: bytes.subarray(from) }));
    return read.get(from);
  };
  const steps = Array.from({ length: count }, (_, k) => {
    const row = first + k * STEP, lasts = data.getInt16(row + 4, true);
    return turns
      ? { lasts, from: 1, to: 1, picture: pictureAt(data.getUint32(row, true)) }
      : { lasts, from: bytes[row] / ALL, to: bytes[row + 1] / ALL, picture: pictureAt(colors) };
  });
  if (!turns) read.forEach(withoutUnseen);
  return { steps, again: Math.min(steps.length, Math.max(1, again)) };
}

// The game draws these from its own larger copies, where what is not seen has no color: as it
// comes, what shines loses its color too, and not only how much there is of it.
function withoutUnseen({ colors, pixels }) {
  if (colors > FEW_COLORS) return;
  for (let i = 0; i < pixels.length; i += 4) if (!pixels[i + 3]) pixels.fill(0, i, i + 3);
}

// What there is of it at a time, in steps of the game: {picture, share}.
export function changeAt({ steps, again }, time) {
  const lasts = step => Math.max(1, step.lasts), sum = some => some.reduce((all, step) => all + lasts(step), 0);
  const before = sum(steps.slice(0, -again));
  let left = time < before ? time : before + (time - before) % sum(steps.slice(-again)), i = 0;
  while (i < steps.length - 1 && left >= lasts(steps[i])) left -= lasts(steps[i++]);
  const { from, to, picture } = steps[i];
  return { picture, share: from + (to - from) * Math.min(1, left / lasts(steps[i])) };
}
