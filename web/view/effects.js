// The effects of a stage: their pictures, and the triangles that they are at each moment.
import { pictureAddress } from "../core/pictures.js";
import { meaning } from "../formats/effect.js";
import { DRAWN } from "../game/pose.js";
import { add, axes, times } from "./matrix.js";
import { particles } from "./particles.js";

const SIX = [[-1, 1, 0, 0], [-1, -1, 0, 1], [1, 1, 1, 0], [1, 1, 1, 0], [-1, -1, 0, 1], [1, -1, 1, 1]];
const JOINS = { glow: "glow", shadow: "shadow", solid: "over" };
const WITHOUT_PICTURE = [1, 1, 1, 0.25];

export class Effects {
  constructor(painter) {
    this.painter = painter;
    this.pictures = new Map();
    this.meshes = [];
  }
  forget() {
    this.pictures.clear();
  }

  picture(name) {                          // {made, wide, high}, or nothing in it until it has come.
    if (!name) return null;
    if (!this.pictures.has(name)) {
      const known = {};
      this.pictures.set(name, known);
      this.bring(name, known).catch(() => {});
    }
    return this.pictures.get(name);
  }
  async bring(name, known) {
    const image = new Image();
    image.src = await pictureAddress(name);
    await image.decode();
    Object.assign(known, { made: this.painter.image(image), wide: image.naturalWidth, high: image.naturalHeight });
  }

  // layers: of formats/effect.js. where(time) → {at: a place of the map, turn}: where it is, or was.
  // given: {stopped: when somebody stopped it, size: how much larger, first: how many layers others have drawn}
  draw(layers, time, camera, where, { stopped, size = 1, first = 0 } = {}) {
    const { right, up } = axes(camera);
    layers.forEach((said, number) => {
      const layer = meaning(said), all = particles(layer, number, time, stopped);
      if (!all.length) return;
      const picture = this.picture(layer.picture), corners = new Float32Array(all.length * SIX.length * DRAWN);
      all.forEach((one, i) => {
        const place = where(layer.stays ? one.born : time), sides = sidesOf(layer, place, right, up);
        square(layer.sheet, picture, one, place, sides, size).forEach((corner, k) => corners.set(corner, (i * SIX.length + k) * DRAWN));
      });
      const mesh = this.meshes[first + number] ??= this.painter.mesh(new Float32Array(0));
      this.painter.change(mesh, corners);
      const color = picture?.made ? undefined : WITHOUT_PICTURE;
      this.painter.draw(mesh, { picture: picture?.made ?? null, join: JOINS[layer.light] ?? "over", color });
    });
  }
}

const turned = ({ turn }, [x, y, z]) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return [c * x + s * z, y, c * z - s * x];
};

// Which way its picture goes across and up.
function sidesOf({ faces }, place, right, up) {
  if (faces === "camera") return [right, up];
  return faces === "up" ? [turned(place, [-1, 0, 0]), turned(place, [0, 0, 1])] : [turned(place, [1, 0, 0]), turned(place, [0, 1, 0])];
}

// The corners of its two triangles, with the piece of the picture that it shows.
function square({ columns, rows }, picture, one, place, [across, upright], size) {
  const wide = (picture?.wide ?? 1) / columns, high = (picture?.high ?? 1) / rows, most = Math.max(wide, high);
  const at = add(place.at, times(turned(place, one.at), size)), half = one.size * size / 2;
  const c = Math.cos(one.angle), s = Math.sin(one.angle), column = one.frame % columns, row = Math.floor(one.frame / columns);
  return SIX.map(([x, y, u, v]) => {
    const a = x * wide / most, b = y * high / most;              // It turns as a clock does.
    const corner = add(at, add(times(across, (a * c + b * s) * half), times(upright, (b * c - a * s) * half)));
    return [...corner, (column + u) / columns, (row + v) / rows, ...one.color, one.seen];
  });
}
