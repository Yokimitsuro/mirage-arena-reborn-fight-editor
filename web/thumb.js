// Small pictures of who fights and where, made from the game's files as they are asked for.
import { h } from "./ui.js";
import { store } from "./store.js";
import { figureOf, missionPicture } from "./game/load.js";
import { DRAWN, idleOf } from "./game/motion.js";
import { facePicture, mapFile, placePicture } from "./names.js";
import { placesOf } from "./places.js";
import { Orbit, Stage } from "./view/stage.js";

const SIDE = 192, BURIED = 0.3;
let stage = null, turn = Promise.resolve();
const made = new Map();

function drawing(id, action) {             // One at a time: they share the drawing.
  if (!made.has(id)) {
    const done = turn.then(() => store.start.hasGame ? action() : null).catch(() => null);
    turn = done;
    made.set(id, done);
  }
  return made.get(id);
}
export function forgetThumbs() {
  made.clear();
}

function taken(canvas) {
  const copy = Object.assign(document.createElement("canvas"), { width: canvas.width, height: canvas.height });
  copy.getContext("2d").drawImage(canvas, 0, 0);
  return copy.toDataURL();
}

function box(parts) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const { corners } of parts)
    for (let i = 0; i < corners.length; i += DRAWN)
      for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], corners[i + k]); high[k] = Math.max(high[k], corners[i + k]); }
  return { middle: low.map((value, k) => (value + high[k]) / 2), size: Math.max(high[1] - low[1], high[0] - low[0]), high: high[1] };
}

function studio(wide, high) {              // The same one for all, as large as each needs.
  stage ??= new Stage(document.createElement("canvas"), { kept: true, back: [0, 0, 0, 0] });
  Object.assign(stage.canvas, { width: wide, height: high });
  stage.floor = false;
  stage.painter.fit = () => wide / high;
  return stage;
}

function figureThumb(code) {
  return drawing(`figure ${code}`, async () => {
    const { motions } = await figureOf(code);
    studio(SIDE, SIDE);
    await stage.setMap(null);
    const one = await stage.setFigure("one", code);
    stage.pose("one", idleOf(motions)?.name ?? null, 0);
    if (box(one.parts).high < BURIED) stage.pose("one", null);     // Some wait inside the ground.
    const { middle, size } = box(one.parts);
    stage.draw(new Orbit({ to: middle, far: size * 1.62, side: 0.45, high: 0.12, angle: 40 }));
    return taken(stage.canvas);
  });
}

const placeCanvas = canvas => canvas ? taken(canvas) : null;
function placeThumb({ number, own }) {
  return drawing(`place ${number}`, async () => {
    const known = own ? null : placePicture(number);
    if (known) return placeCanvas(await missionPicture(known));
    // One of its own has no picture in the game: as its first player sees it.
    const { player, boss } = await placesOf({ number });
    studio(SIDE * 1.6, SIDE);
    await stage.setFigure("one", null);
    await stage.setMap(mapFile(number));
    stage.draw({ from: [player[0], player[1] + 2.2, player[2]], to: [boss[0], boss[1] + 1.8, boss[2]], angle: 50 });
    return placeCanvas(stage.canvas);
  });
}

// As the list of missions has who waits: the game's own picture or, for who has none there, dark
// and with a red edge, which is how the mod has them.
const EDGE = 3, RED = "#ff1a1a";
function faceThumb({ code }) {
  return drawing(`face ${code}`, async () => {
    const known = facePicture(code) && await missionPicture(facePicture(code));
    return known ? taken(known) : null;
  }).then(known => known ?? figureThumb(code).then(async address => {
    if (!address) return null;
    const image = Object.assign(new Image(), { src: address });
    await image.decode();
    const filled = (color, share) => {
      const canvas = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE }), pen = canvas.getContext("2d");
      pen.drawImage(image, 0, 0);
      Object.assign(pen, { globalCompositeOperation: "source-atop", globalAlpha: share, fillStyle: color });
      pen.fillRect(0, 0, SIDE, SIDE);
      return canvas;
    };
    const canvas = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE }), pen = canvas.getContext("2d"), red = filled(RED, 1);
    for (let i = 0; i < 16; i++) pen.drawImage(red, EDGE * Math.cos(i * Math.PI / 8), EDGE * Math.sin(i * Math.PI / 8));
    pen.drawImage(filled("#050305", 0.88), 0, 0);
    return canvas.toDataURL();
  }));
}

function shown(promise, classes, name) {
  const picture = h(`span.${classes}`, { title: name, role: "img", "aria-label": name });
  promise.then(address => { if (address) picture.style.backgroundImage = `url("${address}")`; else picture.classList.add("none"); });
  return picture;
}
export const figure = who => who ? shown(figureThumb(who.code), "thumb", who.name) : h("span.thumb.none");
export const face = who => who ? shown(faceThumb(who), "thumb", who.name) : h("span.thumb.none");
export const place = map => map ? shown(placeThumb(map), "place", map.name) : h("span.place.none");
