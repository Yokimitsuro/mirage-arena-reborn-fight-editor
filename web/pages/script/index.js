// How a boss fights. What is only numbers has its controls; the rest is code, with help beside it.
import { movesOf } from "../../core/names.js";
import { store } from "../../core/store.js";
import { outline } from "../../formats/lua-outline.js";
import { codeBox } from "../../ui/code-box.js";
import { fill, h, tabs } from "../../ui/elements.js";
import { t } from "../../words/words.js";
import { wrongList } from "../wrong-list.js";
import { drawMoves } from "./moves.js";
import { drawNumbers } from "./numbers.js";
import { bossOf, isHisOwnWay } from "./whose.js";
import { drawWords } from "./words.js";

const PARTS = { numbers: drawNumbers, words: drawWords, moves: drawMoves };
const LATER = 500;                         // Milliseconds without writing.

// given: {line}: where to start.
export function scriptEditor(name, given = null) {
  const editor = new ScriptEditor(name, given?.line);
  return {
    element: editor.element,
    end: () => editor.end(),
    heard: what => {
      if (what !== "wrong") return;
      editor.tell();
      editor.box.draw();
    },
  };
}

class ScriptEditor {
  constructor(name, line) {
    this.name = name;
    this.who = bossOf(name);
    this.known = movesOf(this.who?.code);
    this.viewer = null;                    // Of his animations, while they are seen.
    this.part = line || isHisOwnWay(this.text()) ? "words" : "numbers";
    this.side = h("div.panel");
    this.wrong = h("div.wrongs");
    this.box = codeBox(name, { lua: true, changed: () => this.typed() });
    this.element = h("div.editor.split", h("div.column.whole", this.box.element, this.wrong), this.side);
    this.panel();
    this.tell();
    requestAnimationFrame(() => this.box.goTo(line));
  }
  end() {
    clearTimeout(this.timer);
    this.viewer?.end();
  }

  text() {
    return store.mod.texts[this.name];
  }
  outline() {
    return outline(this.text());
  }
  // edits: [[start, end, what goes there]], each where it is now.
  change(edits, label = "") {
    let text = this.text();
    for (const [start, end, put] of [...edits].sort((a, b) => b[0] - a[0])) text = text.slice(0, start) + put + text.slice(end);
    store.edit(this.name, text, label);
    this.box.take();
    this.tell();
  }
  typed() {
    this.tell();
    if (this.part !== "numbers") return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (!this.side.contains(document.activeElement)) this.panel(); }, LATER);
  }
  tell() {
    fill(this.wrong, wrongList(this.name, this.box.goTo));
  }

  panel() {
    this.viewer?.end();
    this.viewer = null;
    const { side } = this, top = side.scrollTop, rows = [["numbers", t("hisNumbers")], ["words", t("words")], ["moves", t("hisMoves")]];
    const choose = part => {
      this.part = part;
      this.panel();
    };
    fill(side, h("div.tabs", tabs(rows, this.part, choose)), PARTS[this.part](this));
    side.scrollTop = top;
  }
}
