// What is wrong, as rows that one can press.
import { endingOf } from "../core/files.js";
import { h } from "../ui/elements.js";
import { wrongIn } from "../words/words.js";
import { go, now } from "./navigation.js";

// Any of the mod's: it takes one to its line.
export function problemRow(one) {
  const onclick = () => {
    now.asText ||= one.line > 0 && endingOf(one.file) !== ".lua";
    go(one.file, { line: one.line });
  };
  return h(`button.problem${one.still ? ".still" : ""}`, { type: "button", onclick },
    h("span.where", one.file, one.line ? `:${one.line}` : ""), wrongIn(one));
}
