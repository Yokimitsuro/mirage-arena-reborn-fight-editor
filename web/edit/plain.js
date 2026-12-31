// Any text of the mod's, as it is.
import { codeBox } from "./code.js";
import { h } from "../ui.js";
import { store } from "../store.js";
import { t, wrongIn } from "../words/words.js";

export function wrongList(name, goTo) {
  return store.wrongOf(name).map(one => h(`button.problem${one.still ? ".still" : ""}`, { type: "button", onclick: () => goTo?.(one.line) }, one.line ? h("span.where", t("line", { number: one.line })) : null, wrongIn(one)));
}

export function textEditor(name, given = null) {
  const box = codeBox(name, { lua: name.toLowerCase().endsWith(".lua") }), wrong = h("div.wrongs");
  const told = () => wrong.replaceChildren(...wrongList(name, box.goTo));
  told();
  requestAnimationFrame(() => box.goTo(given?.line));
  return { element: h("div.editor.whole", box.element, wrong), heard: what => { if (what === "wrong") { told(); box.draw(); } } };
}
