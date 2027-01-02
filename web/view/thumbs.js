// Small pictures of who fights and where, made from the game's files as they are asked for.
import { facePicture, mapFile, placePicture } from "../core/names.js";
import { placesOf } from "../core/places.js";
import { store } from "../core/store.js";
import { figureOf, missionPicture } from "../game/load.js";
import { idleOf } from "../game/motion.js";
import { h } from "../ui/elements.js";
import { framed, heightOf } from "./framing.js";
import { Stage } from "./stage.js";

const SIDE = 192, WIDE = 1.6;              // Pixels, and how much wider the one of a place is.
const BURIED = 0.3;                        // Some wait inside the ground: nothing of them is higher than this, in metres.
const STANDING = { b82: "b85" };           // He starts as his glider, and he is known by the other one.
const IN_PIECES = ["b71"];                 // The game puts him together in the fight: its picture has him whole.
// Who the game has no picture of is dark with a red edge, which is how the mod has them.
const EDGE = 3, EDGE_STEPS = 16, RED = "#ff1a1a", DARK = "#050305", HOW_DARK = 0.88;
const GLASS = 0.35;                        // From here on, how solid something is does not matter: it is part of the figure.

// ---- as pieces of the page

export function figure(who) {
  if (!who) return h("span.thumb.none");
  return shown(IN_PIECES.includes(who.code) ? faceThumb(who.code) : figureThumb(who.code), "thumb", who.name);
}
export function face(who) {                // As the list of missions has who waits.
  return who ? shown(faceThumb(who.code), "thumb", who.name) : h("span.thumb.none");
}
export function place(map) {
  return map ? shown(placeThumb(map), "place", map.name) : h("span.place.none");
}

function shown(promise, kind, name) {
  const picture = h(`span.${kind}`, { title: name, role: "img", "aria-label": name });
  promise.then(address => {
    if (address) picture.style.backgroundImage = `url("${address}")`;
    else picture.classList.add("none");
  });
  return picture;
}

// ---- made once, and one at a time: they share the drawing

let stage = null, turn = Promise.resolve();
const made = new Map();                    // {what: the promise of its address, or of null}

export function forgetThumbs() {
  made.clear();
}
function once(what, action) {
  if (!made.has(what)) {
    turn = turn.then(() => store.start.hasGame ? action() : null).catch(() => null);
    made.set(what, turn);
  }
  return made.get(what);
}
function studio(wide, high) {              // The same one for all, as large as each needs.
  stage ??= new Stage(document.createElement("canvas"), { kept: true, back: [0, 0, 0, 0] });
  Object.assign(stage.canvas, { width: wide, height: high });
  stage.floor = false;
  stage.painter.fit = () => wide / high;
  return stage;
}

function figureThumb(known) {
  const code = STANDING[known] ?? known;
  return once(`figure ${code}`, async () => {
    const { motions } = await figureOf(code), stage = studio(SIDE, SIDE);
    await stage.setMap(null);
    const { parts } = await stage.setFigure("one", code);
    stage.pose("one", idleOf(motions)?.name ?? null, 0);
    if (heightOf(parts) < BURIED) stage.pose("one", null);
    stage.draw(framed(parts));
    return copied(stage.canvas).toDataURL();
  });
}

function placeThumb({ number, own }) {
  return once(`place ${number}`, async () => {
    const known = own ? null : placePicture(number);
    if (known) return pictureOf(known);
    if (!own) return null;
    // One of its own has no picture in the game: as its first player sees it.
    const { player, boss } = await placesOf({ number }), stage = studio(SIDE * WIDE, SIDE);
    await stage.setFigure("one", null);
    await stage.setMap(mapFile(number));
    stage.draw({ from: [player[0], player[1] + 2.2, player[2]], to: [boss[0], boss[1] + 1.8, boss[2]], angle: 50 });
    return copied(stage.canvas).toDataURL();
  });
}

async function faceThumb(code) {
  const name = facePicture(code), known = await once(`face ${code}`, () => name ? pictureOf(name) : null);
  if (known) return known;
  const figure = await figureThumb(code);
  return figure ? darkened(figure) : null;
}

async function pictureOf(name) {
  const canvas = await missionPicture(name);
  return canvas ? copied(canvas).toDataURL() : null;
}

// ---- pictures over pictures

function blank(width, height) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  return [canvas, canvas.getContext("2d")];
}
function copied(canvas) {
  const [copy, pen] = blank(canvas.width, canvas.height);
  pen.drawImage(canvas, 0, 0);
  return copy;
}
// With what is of glass as solid as the rest: or the red of the edge would be seen through it.
async function solid(address) {
  const image = Object.assign(new Image(), { src: address });
  await image.decode();
  const [canvas, pen] = blank(SIDE, SIDE);
  pen.drawImage(image, 0, 0);
  const all = pen.getImageData(0, 0, SIDE, SIDE), { data } = all;
  for (let i = 0; i < data.length; i += 4) {
    const had = data[i + 3] / 255, now = Math.min(1, had / GLASS);
    for (let k = 0; k < 3; k++) data[i + k] *= now ? had / now : 0;
    data[i + 3] = 255 * now;
  }
  pen.putImageData(all, 0, 0);
  return canvas;
}
async function darkened(address) {
  const figure = await solid(address);
  const filled = (color, share) => {       // The same shape, of that color.
    const [canvas, pen] = blank(SIDE, SIDE);
    pen.drawImage(figure, 0, 0);
    Object.assign(pen, { globalCompositeOperation: "source-atop", globalAlpha: share, fillStyle: color });
    pen.fillRect(0, 0, SIDE, SIDE);
    return canvas;
  };
  const [canvas, pen] = blank(SIDE, SIDE), red = filled(RED, 1);
  for (let i = 0; i < EDGE_STEPS; i++) {
    const angle = i * 2 * Math.PI / EDGE_STEPS;
    pen.drawImage(red, EDGE * Math.cos(angle), EDGE * Math.sin(angle));
  }
  pen.drawImage(filled(DARK, HOW_DARK), 0, 0);
  return canvas.toDataURL();
}
