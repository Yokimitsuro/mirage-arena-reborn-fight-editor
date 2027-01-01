// A camera that has all of somebody in its square. parts: those of stage.js, with their corners as drawn.
import { DRAWN } from "../game/pose.js";
import { add, axes, dot, times } from "./matrix.js";
import { Orbit } from "./orbit.js";

// How far they go along each of some ways: [from, to].
function reach(parts, ways) {
  const found = ways.map(() => [Infinity, -Infinity]);
  for (const { corners } of parts) {
    for (let i = 0; i < corners.length; i += DRAWN) {
      const corner = corners.subarray(i, i + 3);
      ways.forEach((way, k) => {
        const at = dot(way, corner);
        found[k] = [Math.min(found[k][0], at), Math.max(found[k][1], at)];
      });
    }
  }
  return found;
}

// How far above the ground the highest of it is.
export function heightOf(parts) {
  const [[, highest]] = reach(parts, [[0, 1, 0]]);
  return highest;
}

export function framed(parts) {
  const camera = new Orbit({ side: 0.45, high: 0.12, angle: 40 }), { right, up, ahead } = axes(camera);
  const found = reach(parts, [right, up, ahead]);
  const [wide, high, deep] = found.map(([from, to]) => to - from), middle = found.map(([from, to]) => (from + to) / 2);
  camera.to = add(add(times(right, middle[0]), times(up, middle[1])), times(ahead, middle[2]));
  camera.far = Math.max(wide, high) * 1.42 + deep * 0.3;
  return camera;
}
