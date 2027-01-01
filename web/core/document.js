// A text of the mod's as its page sees it and changes it.
import { Text } from "../formats/text.js";
import { store } from "./store.js";

export function documentOf(name) {
  const read = () => new Text(store.mod.texts[name]);
  return {
    name,
    read,
    // action(text) changes it. label: see store.edit.
    change(action, label = "") {
      const text = read();
      action(text);
      store.edit(name, text.toString(), label);
    },
  };
}
