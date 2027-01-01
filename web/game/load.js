// The game's files that the page shows, each read once.
import { gameFile } from "../store.js";
import { isAir, readAir } from "./air.js";
import { readArchive } from "./archive.js";
import { isChanges, readChanges } from "./change.js";
import { isGround, readGround } from "./ground.js";
import { isMap, readMap } from "./map.js";
import { isModel, readModel } from "./model.js";
import { readMotions } from "./motion.js";
import { isPicture, readPicture } from "./picture.js";

const kept = new Map();
function once(name, action) {
  if (!kept.has(name)) {
    const made = action();
    kept.set(name, made);
    made.catch(() => kept.delete(name));
  }
  return kept.get(name);
}
export function forgetFiles() {          // The mod's may have changed.
  kept.clear();
}

const archive = async name => readArchive(await gameFile(name));

// {places, pictures: Map(name → picture), slides: Map(name → how it moves), changes: Map(name → how
// it changes), air, floors, walls}
export function mapOf(name) {
  return once(`map ${name}`, async () => {
    const floors = [], walls = new Map();
    let map = { places: [], textures: new Map(), slides: new Map() }, air = null, changing = null;
    for (const { data } of await archive(`arc/map/${name}.arc`))
      if (isMap(data)) map = readMap(data);
      else if (isGround(data)) readGround(data, floors, walls);
      else if (isAir(data)) air ??= readAir(data);
      else if (isChanges(data)) changing ??= data;
    const textures = new Map([...map.textures].filter(([, bytes]) => isPicture(bytes)));
    const pictures = new Map([...textures].map(([own, bytes]) => [own, readPicture(bytes)])), changes = changing ? readChanges(changing, textures) : new Map();
    return { places: map.places, slides: map.slides, pictures, changes, air, floors, walls: [...walls.values()] };
  });
}

// {model, pictures: Map(number of a texture → picture), motions}
export function figureOf(code) {
  return once(`figure ${code}`, async () => {
    const folder = code.startsWith("m") ? "arc/enemy" : "arc/boss", entries = [], read = new Set();
    const hasModel = () => entries.some(entry => isModel(entry.data) && readModel(entry.data).textures.length);
    // The rest of him is in the ones that each names: first those that are called as he is.
    const follow = async (name, called) => {
      if (read.has(name) || hasModel() && !called) return;
      read.add(name);
      const own = await archive(name).catch(() => []), others = own.map(entry => entry.names).filter(other => other?.endsWith(".arc")), prefix = name.split("/").pop().slice(0, 3);
      entries.push(...own);
      const his = others.filter(other => other.split("/").pop().startsWith(prefix));
      for (const other of his) await follow(other, true);
      for (const other of others) if (!his.includes(other)) await follow(other, false);
    };
    for (const name of code.length > 3 ? [code] : [`${code}vs00`, `${code}ex00`]) if (!hasModel()) await follow(`${folder}/${name}.arc`, true);
    const models = entries.filter(entry => isModel(entry.data)).map(entry => ({ entry, model: readModel(entry.data) }))
      .filter(({ model }) => model.textures.length);       // (The other is his shadow.)
    if (!models.length) throw new Error(`${code} has no model`);
    const { entry, model } = models.sort((a, b) => b.model.parts.length - a.model.parts.length)[0], pictures = new Map();
    model.textures.forEach((texture, i) => {
      const bytes = entry.data.subarray(texture.at);
      if (texture.at && isPicture(bytes)) pictures.set(i, readPicture(bytes));
    });
    const moves = entries.filter(({ name }) => name.endsWith(".pam")), own = moves.find(({ name }) => name.endsWith("_000.pam")) ?? moves[0];
    return { model, pictures, motions: own ? readMotions(own.data) : [] };
  });
}

// The pictures of the game's list of missions: ar_<who>, arbg_<where>.
export function missionPicture(name) {
  return once(`mission ${name}`, async () => {
    const pictures = await once("missions", () => archive("arc/menu/a_smpl_aren.arc"));
    const found = pictures.find(entry => entry.name === `${name}.tm2`);
    return found ? pictureCanvas(readPicture(found.data)) : null;
  });
}

export function pictureCanvas({ width, height, pixels }) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  canvas.getContext("2d").putImageData(new ImageData(pixels, width, height), 0, 0);
  return canvas;
}
