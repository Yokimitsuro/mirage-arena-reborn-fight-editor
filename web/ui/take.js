// What the author brings into the mod from their computer: pictures and songs.
import { sendPicture } from "../core/pictures.js";
import { server } from "../core/server.js";
import { sendSong } from "../core/songs.js";
import { store } from "../core/store.js";
import { t } from "../words/words.js";
import { tell } from "./dialogs.js";
import { h } from "./elements.js";

const LONGEST_NAME = 40;

// Each gives the name that it has in the mod, or null.
export const choosePicture = () => choose("image/*", async file => {      // Another kind of picture becomes a PNG.
  const name = `${wellNamed(file.name, "picture")}.png`;
  await sendPicture(name, file.type === "image/png" ? file : await asPng(file));
  return name;
});
export const chooseSong = () => choose(store.tables.songEndings.join(","), async file => {
  const name = wellNamed(file.name, "song") + file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  tell(t("songOnItsWay"));
  await sendSong(name, file);
  return name;
});

function choose(accept, take) {
  return new Promise(resolve => {
    const chosen = async () => {
      try {
        const name = chooser.files[0] ? await take(chooser.files[0]) : null;
        if (name) {
          store.take(await server("contents"));
          store.check();
        }
        resolve(name);
      } catch (wrong) {
        tell(wrong.message, "bad");
        resolve(null);
      }
    };
    const chooser = h("input", { type: "file", accept, oncancel: () => resolve(null), onchange: chosen });
    chooser.click();
  });
}

function wellNamed(name, other) {
  const plain = name.replace(/\.[^.]*$/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return plain.replace(/[^a-z0-9.]+/g, "_").replace(/^_+/, "").slice(0, LONGEST_NAME).replace(/[._]+$/, "") || other;
}

async function asPng(file) {
  const image = await createImageBitmap(file).catch(() => { throw new Error(t("notAPicture")); });
  const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
  canvas.getContext("2d").drawImage(image, 0, 0);
  return new Promise(done => canvas.toBlob(done, "image/png"));
}
