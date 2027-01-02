// A model as a motion leaves it: where its bones are, and its corners with them.
import { apply, inverse, multiply, sized, turned } from "../view/matrix.js";
import { VERTEX } from "./model.js";
import { CHANNELS, valueAt } from "./motion.js";

// {places: where each bone is, moves: what takes the corners there} at a frame of a motion, or as
// it was made without one. stay: he does not leave his place, wherever the motion takes him.
export function pose(model, motion, frame, stay = true) {
  const back = model.back ??= fromParents(model.bones, asMade).map(inverse);
  const places = fromParents(model.bones, (bone, i) => {
    const channels = motion?.bones[i];
    return channels ? boneAt(channels, frame, stay && i === 0) : asMade(bone);
  });
  return { places, moves: places.map((place, i) => multiply(place, back[i])) };
}

const asMade = ({ matrix }) => ({ matrix });

// own(bone, i): {matrix, size}, how each is from its parent. As in the game, one that grows takes away
// those that hang from it, but they do not grow with it.
function fromParents(bones, own) {
  const turns = [], places = [];
  bones.forEach((bone, i) => {
    const { parent } = bone, { matrix, size } = own(bone, i), hangs = parent >= 0 && parent < i;
    turns[i] = hangs ? multiply(turns[parent], matrix) : matrix;
    if (hangs) turns[i].set(apply(places[parent], matrix.subarray(12)), 12);
    places[i] = size ? sized(turns[i], size) : turns[i];
  });
  return places;
}

// Between two frames the game turns it from one to the other by the short way.
function boneAt(channels, frame, stays) {
  const [, , , x, y, z, ...size] = values(channels, frame), before = Math.floor(frame);
  const turns = [before, before + 1].map(one => values(channels, one).slice(0, 3));
  return { matrix: turned(stays ? [0, y, 0] : [x, y, z], ...turns, frame - before), size };
}
function values(channels, frame) {
  const found = [0, 0, 0, 0, 0, 0, 1, 1, 1];
  channels.forEach((channel, bit) => { if (channel) found[CHANNELS[bit]] = valueAt(channel, frame); });
  return found;
}

// ---- its corners, to be drawn: x y z, u v, r g b a, and where they face, which only what shines needs

export const DRAWN = 12;

// moves: of pose, or null as it was made.
export function posed(part, moves, out = new Float32Array(part.count * DRAWN)) {
  const from = part.corners;
  for (let i = 0; i < part.count; i++) {
    const a = i * VERTEX, b = i * DRAWN;
    if (moves) moveCorner(from, a, moves, out, b);
    else for (let k = 0; k < 3; k++) out[b + k] = from[a + k];
    for (let k = 3; k < 9; k++) out[b + k] = from[a + k];
    if (part.shines) out.set(faced(from, a, moves), b + 9);
  }
  return out;
}

function moveCorner(from, a, moves, out, b) {        // By each bone that it follows, as much as it does.
  const x = from[a], y = from[a + 1], z = from[a + 2];
  let px = 0, py = 0, pz = 0;
  for (let k = 0; k < 4; k++) {
    const share = from[a + 13 + k];
    if (!share) continue;
    const m = moves[from[a + 9 + k]] ?? moves[0];
    px += share * (m[0] * x + m[4] * y + m[8] * z + m[12]);
    py += share * (m[1] * x + m[5] * y + m[9] * z + m[13]);
    pz += share * (m[2] * x + m[6] * y + m[10] * z + m[14]);
  }
  out[b] = px;
  out[b + 1] = py;
  out[b + 2] = pz;
}

function faced(from, a, moves) {
  const way = from.subarray(a + 17, a + 20), m = moves && (moves[from[a + 9]] ?? moves[0]);      // The bone it follows most.
  return m ? [0, 1, 2].map(k => m[k] * way[0] + m[4 + k] * way[1] + m[8 + k] * way[2]) : way;
}
