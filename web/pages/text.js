// Any text of the mod's, as it is.
import { endingOf } from "../core/files.js";
import { codeBox } from "../ui/code-box.js";
import { fill, h } from "../ui/elements.js";
import { wrongList } from "./wrong-list.js";

// given: {line}: where to start.
export function textEditor(name, given = null) {
  const box = codeBox(name, { lua: endingOf(name) === ".lua" }), wrong = h("div.wrongs");
  const told = () => fill(wrong, wrongList(name, box.goTo));
  told();
  requestAnimationFrame(() => box.goTo(given?.line));
  return {
    element: h("div.editor.whole", box.element, wrong),
    heard: what => {
      if (what !== "wrong") return;
      told();
      box.draw();
    },
  };
}
