// The words that a script has, to put them where the cursor is.
import { fill, h, input } from "../../ui/elements.js";
import { GROUPS } from "../../words/moves.js";
import { language, t } from "../../words/words.js";

export function drawWords(editor) {
  const list = h("div.words"), inSpanish = language() === "es";
  const row = ([put, english, spanish]) => {
    const [first, ...rest] = put.split("\n");
    return h("button.wordrow", { type: "button", onclick: () => editor.box.putLine(put), title: t("putIt") },
      h("code", first + (rest.length ? " …" : "")), h("span.quiet", inSpanish ? spanish : english));
  };
  const show = wanted => {
    const isWanted = one => one.join(" ").toLowerCase().includes(wanted.toLowerCase());
    fill(list, GROUPS.map(([group, rows]) => {
      const found = rows.filter(isWanted);
      return found.length ? [h("h3", t(`words_${group}`)), found.map(row)] : null;
    }));
  };
  show("");
  return [
    h("p.quiet", t("wordsHelp")),
    input("", show, { type: "search", placeholder: t("search"), "aria-label": t("search") }),
    list,
  ];
}
