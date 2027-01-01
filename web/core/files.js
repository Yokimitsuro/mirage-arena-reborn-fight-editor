// The texts of the mod, by their names.
import { store } from "./store.js";

export const stemOf = name => name.slice(0, name.lastIndexOf("."));
export const endingOf = name => name.slice(name.lastIndexOf(".")).toLowerCase();

export function filesOf(ending) {
  return Object.keys(store.mod?.texts ?? {}).filter(name => name.toLowerCase().endsWith(ending));
}
export const effectsOwn = () => filesOf(".effect").map(stemOf);

// The fights that name a file, or an effect.
export function usersOf(name) {
  const exactly = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const wanted = endingOf(name) === ".effect"
    ? new RegExp(`^\\s*effects\\s*:.*\\b${stemOf(name)}\\b`, "im")
    : new RegExp(`^[^#:\\n]*:\\s*${exactly}\\s*(#|$)`, "im");
  return filesOf(".txt").filter(fight => wanted.test(store.mod.texts[fight]));
}

// What a fight's name becomes as the name of its file.
export function fileNameOf(name, longest = 30) {
  const plain = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return plain.replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, longest);
}
