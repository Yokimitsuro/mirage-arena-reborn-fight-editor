// A map with who is in it, drawn from the game's own files, and a camera to look at it.
import { DRAWN, idleOf, pose, posed, readMotion } from "../game/motion.js";
import { CHANGE_STEPS, changeAt } from "../game/change.js";
import { mapOf, figureOf } from "../game/load.js";
import { Painter, linesOf } from "./painter.js";
import { add, apply, axes, less, long, moved, onGround, placed, seen, times } from "./matrix.js";

const BACK = [0.15, 0.18, 0.26, 1], GRID = [0.5, 0.6, 0.8, 0.5];
const NEAR = 8;                            // So far is the game's camera, more or less, from who plays.
const ARROW = [[0, 0.9], [-0.5, -0.5], [0, -0.2], [0, 0.9], [0, -0.2], [0.5, -0.5]], ARROW_HIGH = 0.05;
const PLAYER = [0.35, 0.78, 1, 0.9], ENEMY = [1, 0.42, 0.48, 0.9];
const MAP_LEAST = 31 / 255;                // The game lets more of a map be seen than of who is in it.

export class Orbit {                       // The camera of who looks round.
  constructor(given = {}) {
    Object.assign(this, { to: [0, 1, 0], far: 9, side: 0.6, high: 0.35, angle: 45, tilt: 0 }, given);
  }
  get from() {
    const flat = Math.cos(this.high) * this.far;
    return add(this.to, [Math.sin(this.side) * flat, Math.sin(this.high) * this.far, Math.cos(this.side) * flat]);
  }
  take({ from, to, angle = 45 }) {          // So as to see the same as another.
    const way = less(from, to);
    this.far = Math.max(0.3, long(way));
    Object.assign(this, { to: [...to], side: Math.atan2(way[0], way[2]), high: Math.asin(way[1] / this.far), angle });
  }
  // The mouse: turns with the left button, moves with the other or with Shift, comes near with the wheel.
  follow(canvas, changed) {
    let held = null;
    canvas.addEventListener("contextmenu", event => event.preventDefault());
    canvas.addEventListener("pointerdown", event => {
      if (this.busy?.(event)) return;
      canvas.setPointerCapture(event.pointerId);
      held = { x: event.clientX, y: event.clientY, moves: event.button > 0 || event.shiftKey };
    });
    canvas.addEventListener("pointermove", event => {
      if (!held) return;
      const x = event.clientX - held.x, y = event.clientY - held.y;
      Object.assign(held, { x: event.clientX, y: event.clientY });
      if (held.moves) {
        const { right, up } = axes(this), share = this.far / canvas.clientHeight;
        this.to = add(this.to, add(times(right, -x * share), times(up, y * share)));
      } else {
        this.side -= x * 0.008;
        this.high = Math.min(1.55, Math.max(-1.55, this.high + y * 0.008));
      }
      changed();
    });
    for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => { held = null; });
    canvas.addEventListener("wheel", event => { event.preventDefault(); this.far = Math.min(400, Math.max(0.3, this.far * Math.exp(event.deltaY * 0.001))); changed(); }, { passive: false });
  }
}

export class Stage {
  constructor(canvas, given = {}) {
    this.painter = new Painter(canvas, given);
    this.canvas = canvas;
    this.back = given.back ?? BACK;
    this.pieces = [];
    this.figures = new Map();
    this.looks = new Map();                // The pictures that are in the card, by what they are.
    this.grid = this.painter.mesh(linesOf(Array.from({ length: 21 }, (_, i) => i - 10).flatMap(i => [[[i, 0, -10], [i, 0, 10], GRID], [[-10, 0, i], [10, 0, i], GRID]])));
    this.lines = this.painter.mesh(new Float32Array(0));
    this.arrows = this.painter.mesh(new Float32Array(0));
  }

  look(picture) {
    if (picture && !this.looks.has(picture)) this.looks.set(picture, this.painter.picture(picture));
    return picture ? this.looks.get(picture) : null;
  }

  async setMap(name) {
    if (this.mapName === name) return;
    this.mapName = name;
    const map = name ? await mapOf(name).catch(() => null) : null;
    if (this.mapName !== name) return;      // Another one was asked for meanwhile.
    for (const piece of this.pieces) this.painter.forget(piece.mesh);
    this.map = map;
    this.pieces = (map?.places ?? []).flatMap(({ model, at, turn, size, sky, first, last }) => {
      const named = part => model.textures[part.texture]?.name, place = placed(at, turn, size), middle = apply(place, model.middle), mirrored = size[0] * size[1] * size[2] < 0;
      return model.parts.map(part => ({ mesh: this.painter.mesh(posed(part, null)), sky, second: part.second, middle, order: first ? Infinity : last ? -Infinity : null,
        slide: map.slides.get(named(part)), change: map.changes.get(named(part)), given: { place, mirrored, join: part.join, both: part.both, hides: !part.second || first, least: MAP_LEAST,
          picture: this.look(map.pictures.get(named(part))) } }));
    });
  }

  // Who: a code, or null to take it away. given: {at, turn, motion, frame, hidden}
  async setFigure(slot, code) {
    const known = this.figures.get(slot);
    if (known?.code === code) return known;
    for (const { mesh } of known?.parts ?? []) this.painter.forget(mesh);
    const made = { at: [0, 0, 0], turn: 0, ...known, code, figure: null, bones: null, parts: [] };
    this.figures.set(slot, made);
    if (!code) return made;
    const figure = await figureOf(code).catch(() => null);
    if (this.figures.get(slot)?.code !== code || !figure) return made;
    made.figure = figure;
    made.parts = figure.model.parts.map(part => ({ part, corners: new Float32Array(part.count * DRAWN), mesh: this.painter.mesh(new Float32Array(0)), slide: figure.model.textures[part.texture]?.slide,
      given: { join: part.join, both: part.both, hides: part.hides, shines: part.shines, picture: this.look(figure.pictures.get(part.texture)) } }));
    this.pose(slot, null);
    return made;
  }

  // The motion by its number ("300"), or null as the model was made.
  pose(slot, name, frame = 0, stay = true) {
    const one = this.figures.get(slot);
    if (!one?.figure) return;
    const motion = name ? one.figure.motions.find(motion => motion.name === name) : null;
    if (motion) readMotion(motion);
    const { places, moves } = pose(one.figure.model, motion, motion ? frame % motion.frames : 0, stay);
    one.bones = places;
    for (const { part, corners, mesh } of one.parts) this.painter.change(mesh, posed(part, moves, corners));
  }

  // Waiting, as he does when nothing happens. time: in seconds.
  idle(slot, time) {
    const motion = idleOf(this.figures.get(slot)?.figure?.motions ?? []);
    if (motion) this.pose(slot, motion.name, time * motion.rate);
  }

  setLines(rows) {
    this.painter.change(this.lines, linesOf(rows));
  }

  // Where each starts, as arrows on the ground: [x, y, z, where he looks].
  setPlaces({ players, enemies }) {
    const arrow = color => ([x, y, z, turn]) => ARROW.flatMap(([side, ahead]) =>
      [x + Math.cos(turn) * side + Math.sin(turn) * ahead, y + ARROW_HIGH, z - Math.sin(turn) * side + Math.cos(turn) * ahead, 0, 0, ...color, 0, 0, 0]);
    this.painter.change(this.arrows, Float32Array.from([...players.flatMap(arrow(PLAYER)), ...enemies.flatMap(arrow(ENEMY))]));
  }

  // As the game does it: what is behind all, what is solid and, from far to near, the rest. The air
  // is before all but the sky; for who looks from farther than one plays, as much as from there.
  // more(painter) draws after it, with the same camera.
  draw(camera, more) {
    const { painter } = this, shape = painter.fit(), steps = performance.now() / 1000 * CHANGE_STEPS, air = this.map?.air;
    const one = ({ mesh, slide, change, given }, more) => {
      const now = change && changeAt(change, steps);
      painter.draw(mesh, { ...given, other: now && this.look(now.picture), share: now?.share, slide: slide?.map(speed => speed * steps % 1), ...more });
    };
    painter.start(seen(camera, shape), axes(camera), air ? [...air.back, 1] : this.back);
    painter.air(null);
    if (!this.pieces.length && this.floor !== false) painter.draw(this.grid, { lines: true, join: "over" });
    for (const piece of this.pieces) if (piece.sky) one(piece, { place: moved(camera.from, 0), over: true });
    painter.air(air, camera instanceof Orbit ? Math.max(0, camera.far - NEAR) : 0);
    for (const piece of this.pieces) if (!piece.second && !piece.sky) one(piece);
    const rest = this.pieces.filter(piece => piece.second && !piece.sky).map(piece => ({ far: piece.order ?? long(less(piece.middle, camera.from)), draw: () => one(piece) }));
    for (const who of this.figures.values()) {
      if (who.hidden) continue;
      const more = { place: moved(who.at, who.turn), color: who.color }, far = long(less(add(who.at, who.figure?.model.middle ?? [0, 0, 0]), camera.from));
      for (const part of who.parts) if (part.part.second) rest.push({ far, draw: () => one(part, more) }); else one(part, more);
    }
    for (const { draw } of rest.sort((a, b) => b.far - a.far || 0)) draw();
    more?.(painter, camera);
    painter.air(null);
    painter.draw(this.arrows, { join: "over", over: true });
    painter.draw(this.lines, { lines: true, join: "over", over: true });
  }

  // The place of the ground under the pointer.
  under(event, camera, height = 0) {
    const box = this.canvas.getBoundingClientRect();
    return onGround(camera, box.width / box.height, (event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2, height);
  }
}
