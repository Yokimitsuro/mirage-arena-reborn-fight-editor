// A boss or an enemy, whose model, pictures and motions may be in several archives.
import { isModel, readModel } from "./model.js";
import { readMotions } from "./motion.js";
import { isPicture, readPicture } from "./picture.js";

// The parts of a model go in groups, and some have more than what is seen at once: his angry body, another
// weapon, what he takes out later. These are the ones that the scripts of the game hide at the start.
const HIDDEN = {
  b01he00: [4, 5, 6, 7], b01pp00: [1], b20pp00: [1], b30he00: [2],
  m01sb00: [2], m14ex00: [1],
};

const fileName = path => path.split("/").pop();
// A model without pictures is only his shadow.
const modelsIn = entries => entries.filter(entry => isModel(entry.data))
  .map(entry => ({ entry, model: readModel(entry.data) })).filter(({ model }) => model.textures.length);

// All that is in his archives. archive(path) → its entries.
export async function filesOfFigure(code, archive) {
  const folder = code.startsWith("m") ? "arc/enemy" : "arc/boss", starts = code.length > 3 ? [code] : [`${code}vs00`, `${code}ex00`];
  const entries = [], read = new Set(), hasModel = () => modelsIn(entries).length > 0;
  // The rest of him is in the ones that each names: first those that are called as he is.
  const follow = async (path, isHis) => {
    if (read.has(path) || hasModel() && !isHis) return;
    read.add(path);
    const own = await archive(path).catch(() => []), called = fileName(path).slice(0, 3);
    const named = own.map(entry => entry.names).filter(other => other?.endsWith(".arc"));
    const isToo = other => fileName(other).startsWith(called);
    entries.push(...own);
    for (const other of named.filter(isToo)) await follow(other, true);
    for (const other of named.filter(other => !isToo(other))) await follow(other, false);
  };
  for (const start of starts) if (!hasModel()) await follow(`${folder}/${start}.arc`, true);
  return entries;
}

export function figureIn(code, entries) {
  const [best] = modelsIn(entries).sort((a, b) => b.model.parts.length - a.model.parts.length);
  if (!best) throw new Error(`${code} has no model`);
  const { entry, model } = best, pictures = new Map(), hidden = HIDDEN[fileName(entry.name).split(".")[0]] ?? [];
  model.parts = model.parts.filter(({ group }) => !hidden.includes(group));
  model.textures.forEach(({ at }, i) => {
    const bytes = entry.data.subarray(at);
    if (at && isPicture(bytes)) pictures.set(i, readPicture(bytes));
  });
  const moves = movesOf(fileName(entry.name), entries);
  return { model, pictures, motions: moves ? readMotions(moves.data) : [] };
}

// The motions of a model are called as it is: what comes with him, such as his cage, has its own.
export function movesOf(model, entries) {
  const all = entries.filter(({ name }) => name.endsWith(".pam")), called = name => fileName(name).startsWith(model.slice(0, 5));
  const first = all.filter(({ name }) => name.endsWith("_000.pam"));
  return first.find(({ name }) => called(name)) ?? first[0] ?? all[0];
}
