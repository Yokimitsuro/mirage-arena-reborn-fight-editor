// The author's pictures: taking a PNG into the mod.
import { sendPicture } from "../core/pictures.js";
import { server } from "../core/server.js";
import { store } from "../core/store.js";
import { t } from "../words/words.js";
import { tell } from "./dialogs.js";
import { h } from "./elements.js";

// The name it has in the mod, or null. Another kind of picture becomes a PNG.
export function choosePicture() {
  return new Promise(resolve => {
    const chosen = async () => {
      try {
        resolve(await takePicture(chooser.files[0]));
      } catch (wrong) {
        tell(wrong.message, "bad");
        resolve(null);
      }
    };
    const chooser = h("input", { type: "file", accept: "image/*", oncancel: () => resolve(null), onchange: chosen });
    chooser.click();
  });
}

async function takePicture(file) {
  if (!file) return null;
  const name = `${wellNamed(file.name)}.png`;
  await sendPicture(name, file.type === "image/png" ? file : await asPng(file));
  store.take(await server("contents"));
  store.check();
  return name;
}

function wellNamed(name) {
  const plain = name.replace(/\.[^.]*$/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return plain.replace(/[^a-z0-9.]+/g, "_").replace(/^_+/, "").slice(0, 40).replace(/\.+$/, "") || "picture";
}

async function asPng(file) {
  const image = await createImageBitmap(file).catch(() => { throw new Error(t("notAPicture")); });
  const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
  canvas.getContext("2d").drawImage(image, 0, 0);
  return new Promise(done => canvas.toBlob(done, "image/png"));
}
