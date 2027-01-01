// The author's pictures, which the server has.
import { request } from "./server.js";
import { store } from "./store.js";

const addressOf = name => `/picture?name=${encodeURIComponent(name)}`;
const known = new Map();         // {which one: the promise of an address for it}

export function pictureAddress(name) {
  const id = `${store.mod?.folder} ${name} ${store.mod?.pictures[name]}`;
  if (!known.has(id)) {
    known.set(id, request(addressOf(name)).then(answer => answer.blob()).then(URL.createObjectURL));
  }
  return known.get(id);
}

export async function sendPicture(name, bytes) {
  await request(addressOf(name), { method: "POST", body: bytes });
}
