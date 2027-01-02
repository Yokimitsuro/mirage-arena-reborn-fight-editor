// A map with who is in it, drawn from the game's own files as the game draws it.
import { CHANGE_STEPS, changeAt } from "../game/change.js";
import { figureOf, mapOf } from "../game/load.js";
import { idleOf, readMotion } from "../game/motion.js";
import { filled } from "../game/picture.js";
import { DRAWN, pose, posed } from "../game/pose.js";
import { add, apply, axes, less, long, moved, onGround, placed, seen } from "./matrix.js";
import { Orbit } from "./orbit.js";
import { Painter, linesOf } from "./painter.js";

const BACK = [0.15, 0.18, 0.26, 1];
const GRID = [0.5, 0.6, 0.8, 0.5], GRID_REACH = 10;            // Metres to each side.
const NEAR = 8;                            // So far is the game's camera, more or less, from who plays.
const MAP_LEAST = 31 / 255;                // The game lets more of a map be seen than of who is in it.
const PLAYER = [0.35, 0.78, 1, 0.9], ENEMY = [1, 0.42, 0.48, 0.9];
// A place on the ground: [to its side, ahead] of each corner of its two triangles.
const ARROW = [[0, 0.9], [-0.5, -0.5], [0, -0.2], [0, 0.9], [0, -0.2], [0.5, -0.5]];
const ARROW_HIGH = 0.05;

const nothing = () => new Float32Array(0);

export class Stage {
  // given: {back: the color of where there is nothing, kept: the drawing can be copied}
  constructor(canvas, given = {}) {
    this.painter = new Painter(canvas, given);
    this.canvas = canvas;
    this.back = given.back ?? BACK;
    this.pieces = [];                      // Of its map.
    this.figures = new Map();
    this.looks = new Map();                // The pictures that are in the card, by what they are.
    this.grid = this.painter.mesh(linesOf(gridLines()));
    this.lines = this.painter.mesh(nothing());
    this.arrows = this.painter.mesh(nothing());
  }
  end() {                                  // The card has room for only a few at a time.
    this.painter.end();
  }

  look(picture) {
    if (!picture) return null;
    if (!this.looks.has(picture)) this.looks.set(picture, this.painter.picture(filled(picture)));
    return this.looks.get(picture);
  }

  // ---- what is in it

  async setMap(name) {
    if (this.mapName === name) return;
    this.mapName = name;
    const map = name ? await mapOf(name).catch(() => null) : null;
    if (this.mapName !== name) return;     // Another one was asked for meanwhile.
    for (const { mesh } of this.pieces) this.painter.forget(mesh);
    this.map = map;
    this.pieces = (map?.places ?? []).flatMap(one => this.piecesOf(map, one));
  }
  piecesOf(map, { model, at, turn, size, sky, first, last }) {
    const place = placed(at, turn, size), middle = apply(place, model.middle);
    const mirrored = size[0] * size[1] * size[2] < 0, order = first ? Infinity : last ? -Infinity : null;
    return model.parts.map(part => {
      const name = model.textures[part.texture]?.name, { join, both, second } = part;
      const given = { place, mirrored, join, both, hides: !second || first, least: MAP_LEAST, picture: this.look(map.pictures.get(name)) };
      const mesh = this.painter.mesh(posed(part, null));
      return { mesh, sky, second, middle, order, slide: map.slides.get(name), change: map.changes.get(name), given };
    });
  }

  // code: who, or null to take them away. What it gives has where they are and how: {at, turn, hidden, color}.
  async setFigure(slot, code) {
    const known = this.figures.get(slot);
    if (known?.code === code) return known;
    for (const { mesh } of known?.parts ?? []) this.painter.forget(mesh);
    const made = { at: [0, 0, 0], turn: 0, ...known, code, figure: null, bones: null, parts: [] };
    this.figures.set(slot, made);
    const figure = code ? await figureOf(code).catch(() => null) : null;
    if (this.figures.get(slot) !== made || !figure) return made;
    made.figure = figure;
    made.parts = figure.model.parts.map(part => this.partOf(figure, part));
    this.pose(slot, null);
    return made;
  }
  partOf({ model, pictures }, part) {
    const { join, both, hides, shines } = part;
    return {
      part, corners: new Float32Array(part.count * DRAWN), mesh: this.painter.mesh(nothing()),
      slide: model.textures[part.texture]?.slide, given: { join, both, hides, shines, picture: this.look(pictures.get(part.texture)) },
    };
  }

  // name: the motion's ("300"), or null as the model was made. stay: whether it stays in its place.
  pose(slot, name, frame = 0, stay = true) {
    const one = this.figures.get(slot);
    if (!one?.figure) return;
    const motion = name ? one.figure.motions.find(motion => motion.name === name) : null;
    if (motion) readMotion(motion);
    const { places, moves } = pose(one.figure.model, motion, motion ? frame % motion.frames : 0, stay);
    one.bones = places;
    for (const { part, corners, mesh } of one.parts) this.painter.change(mesh, posed(part, moves, corners));
  }
  idle(slot, time) {                       // Waiting, as when nothing happens. time: in seconds.
    const motion = idleOf(this.figures.get(slot)?.figure?.motions ?? []);
    if (motion) this.pose(slot, motion.name, time * motion.rate);
  }

  setLines(rows) {
    this.painter.change(this.lines, linesOf(rows));
  }
  setPlaces({ players, enemies }) {        // Where each starts, as arrows on the ground.
    const corners = [...players.flatMap(place => arrow(place, PLAYER)), ...enemies.flatMap(place => arrow(place, ENEMY))];
    this.painter.change(this.arrows, Float32Array.from(corners));
  }

  // ---- drawing it

  // As the game does it: what is behind all, what is solid and, from far to near, the rest.
  // more(painter, camera) draws after it, with the same camera.
  draw(camera, more) {
    const { painter } = this, air = this.map?.air, steps = performance.now() / 1000 * CHANGE_STEPS;
    const rest = [], drawPiece = (piece, given) => this.drawPiece(piece, steps, given);
    painter.start(seen(camera, painter.fit()), axes(camera), air ? [...air.back, 1] : this.back);
    painter.air(null);
    if (!this.pieces.length && this.floor !== false) painter.draw(this.grid, { lines: true, join: "over" });
    for (const piece of this.pieces) if (piece.sky) drawPiece(piece, { place: moved(camera.from, 0), over: true });

    // The air is before all but the sky. For who looks from farther than one plays, as much as from there.
    painter.air(air, camera instanceof Orbit ? Math.max(0, camera.far - NEAR) : 0);
    for (const piece of this.pieces) {
      if (piece.sky) continue;
      if (piece.second) rest.push({ far: piece.order ?? long(less(piece.middle, camera.from)), draw: () => drawPiece(piece) });
      else drawPiece(piece);
    }
    for (const who of this.figures.values()) {
      if (who.hidden) continue;
      const given = { place: moved(who.at, who.turn), color: who.color };
      const far = long(less(add(who.at, who.figure?.model.middle ?? [0, 0, 0]), camera.from));
      for (const one of who.parts) {
        if (one.part.second) rest.push({ far, draw: () => drawPiece(one, given) });
        else drawPiece(one, given);
      }
    }
    for (const { draw } of rest.sort((a, b) => b.far - a.far || 0)) draw();

    more?.(painter, camera);
    painter.air(null);
    painter.draw(this.arrows, { join: "over", over: true });
    painter.draw(this.lines, { lines: true, join: "over", over: true });
  }
  drawPiece({ mesh, slide, change, given }, steps, more) {
    const now = change && changeAt(change, steps);
    const moving = { other: now && this.look(now.picture), share: now?.share, slide: slide?.map(speed => speed * steps % 1) };
    this.painter.draw(mesh, { ...given, ...moving, ...more });
  }

  // The place of the ground under the pointer.
  under(event, camera, height = 0) {
    const box = this.canvas.getBoundingClientRect();
    const across = (event.clientX - box.left) / box.width * 2 - 1, up = 1 - (event.clientY - box.top) / box.height * 2;
    return onGround(camera, box.width / box.height, across, up, height);
  }
}

function gridLines() {
  const places = Array.from({ length: GRID_REACH * 2 + 1 }, (_, i) => i - GRID_REACH);
  return places.flatMap(i => [
    [[i, 0, -GRID_REACH], [i, 0, GRID_REACH], GRID],
    [[-GRID_REACH, 0, i], [GRID_REACH, 0, i], GRID],
  ]);
}

function arrow([x, y, z, turn], color) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const corner = ([side, ahead]) => [x + c * side + s * ahead, y + ARROW_HIGH, z - s * side + c * ahead, 0, 0, ...color, 0, 0, 0];
  return ARROW.flatMap(corner);
}
