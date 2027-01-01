// What is wrong with a text, under it. goTo(line)
import { store } from "../core/store.js";
import { h } from "../ui/elements.js";
import { t, wrongIn } from "../words/words.js";

export function wrongList(name, goTo) {
  return store.wrongOf(name).map(one =>
    h(`button.problem${one.still ? ".still" : ""}`, { type: "button", onclick: () => goTo(one.line) },
      one.line ? h("span.where", t("line", { number: one.line })) : null, wrongIn(one)));
}
