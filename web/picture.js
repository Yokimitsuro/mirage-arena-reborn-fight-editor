// The author's pictures: taking a PNG into the mod.
import { h, tell } from "./ui.js";
import { sendPicture, server, store } from "./store.js";
import { t } from "./words/words.js";

const wellNamed = name => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9.]+/g, "_").replace(/^_+/, "");

// The name it has in the mod, or null. Another kind of picture becomes a PNG.
export function choosePicture() {
  return new Promise(resolve => {
    const chooser = h("input", { type: "file", accept: "image/*", oncancel: () => resolve(null), onchange: async () => {
      try { resolve(await takePicture(chooser.files[0])); } catch (wrong) { tell(wrong.message, "bad"); resolve(null); }
    } });
    chooser.click();
  });
}

export async function takePicture(file) {
  if (!file) return null;
  let name = wellNamed(file.name.replace(/\.[^.]*$/, "")).slice(0, 40).replace(/\.+$/, "") || "picture", bytes = file;
  if (file.type !== "image/png") {
    const image = await createImageBitmap(file).catch(() => { throw new Error(t("notAPicture")); });
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    canvas.getContext("2d").drawImage(image, 0, 0);
    bytes = await new Promise(done => canvas.toBlob(done, "image/png"));
  }
  name += ".png";
  await sendPicture(name, bytes);
  store.take(await server("contents"));
  store.check();
  return name;
}
