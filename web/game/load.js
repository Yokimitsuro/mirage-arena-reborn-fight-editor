// The game's files that the page shows, each read once.
import { gameFile } from "../core/server.js";
import { isAir, readAir } from "./air.js";
import { readArchive } from "./archive.js";
import { isChanges, readChanges } from "./change.js";
import { figureIn, filesOfFigure } from "./figure.js";
import { isGround, readGround } from "./ground.js";
import { isMap, readMap } from "./map.js";
import { isPicture, readPicture } from "./picture.js";

const kept = new Map();                    // {what: the promise of it}
function once(what, action) {
  if (!kept.has(what)) {
    const made = action();
    kept.set(what, made);
    made.catch(() => kept.delete(what));
  }
  return kept.get(what);
}
export function forgetFiles() {            // The mod's may have changed.
  kept.clear();
}

const archive = async name => readArchive(await gameFile(name));

// {places, pictures: Map(name → picture), slides: Map(name → how it moves), changes: Map(name → how
// it changes), air, floors, walls}
export function mapOf(name) {
  return once(`map ${name}`, async () => {
    const floors = [], walls = new Map();
    let map = { places: [], textures: new Map(), slides: new Map() }, air = null, changing = null;
    for (const { data } of await archive(`arc/map/${name}.arc`)) {
      if (isMap(data)) map = readMap(data);
      else if (isGround(data)) readGround(data, floors, walls);
      else if (isAir(data)) air ??= readAir(data);
      else if (isChanges(data)) changing ??= data;
    }
    const textures = new Map([...map.textures].filter(([, bytes]) => isPicture(bytes)));
    return {
      places: map.places, slides: map.slides, air, floors, walls: [...walls.values()],
      pictures: new Map([...textures].map(([own, bytes]) => [own, readPicture(bytes)])),
      changes: changing ? readChanges(changing, textures) : new Map(),
    };
  });
}

// {model, pictures: Map(number of a texture → picture), motions}
export function figureOf(code) {
  return once(`figure ${code}`, async () => figureIn(code, await filesOfFigure(code, archive)));
}

// The pictures of the game's list of missions, as canvases: ar_<who>, arbg_<where>. null if it has none.
export function missionPicture(name) {
  return once(`mission ${name}`, async () => {
    const entries = await once("missions", () => archive("arc/menu/a_smpl_aren.arc"));
    const found = entries.find(entry => entry.name === `${name}.tm2`);
    return found ? pictureCanvas(readPicture(found.data)) : null;
  });
}

function pictureCanvas({ width, height, pixels }) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  canvas.getContext("2d").putImageData(new ImageData(pixels, width, height), 0, 0);
  return canvas;
}
