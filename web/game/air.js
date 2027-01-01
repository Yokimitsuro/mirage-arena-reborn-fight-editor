// The air of a map (.pvd): the fog that what is far away takes, and the color of where there is nothing.
import { text, view } from "./archive.js";

const FOG = 0x10, FROM = 0x14, TO = 0x18, BACK = 0x28;

export function isAir(bytes) {
  return text(bytes, 0, 3) === "PVD" && bytes.length >= BACK + 4;
}

// {fog: [r, g, b], from, to, back: [r, g, b]}. from, to: how far the fog begins and how far there is
// nothing else. Some maps have them the other way round, which is how they say that they have none.
export function readAir(bytes) {
  const data = view(bytes), color = at => [...bytes.subarray(at, at + 3)].map(one => one / 255);
  return { fog: color(FOG), from: data.getFloat32(FROM, true), to: data.getFloat32(TO, true), back: color(BACK) };
}
