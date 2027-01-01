// A text with its lines numbered, its words in colors and its mistakes marked.
import { store } from "../core/store.js";
import { tokens } from "../formats/lua.js";
import { wrongIn } from "../words/words.js";
import { fill, h } from "./elements.js";

const INDENT = "    ";
const LINES_ABOVE = 6;                     // Of the one that is gone to.
const LUA_COLORS = { note: "note", word: "word", string: "string", number: "number" };
const OPENS_BLOCK = /\b(then|do|else|repeat)\s*$|\bfunction\b[^)]*\)\s*$/;
const WORD_LINE = /^([^#:]*:)?([^#]*)(#.*)?$/s;      // word: value   # note

function coloredLua(text) {
  return tokens(text).map(one => LUA_COLORS[one.kind] ? h(`span.${LUA_COLORS[one.kind]}`, one.text) : one.text);
}
function coloredWords(text) {
  return text.split(/(\n)/).map(line => {
    const [, key = "", rest = "", note = ""] = WORD_LINE.exec(line) ?? [null, "", line, ""];
    return [key ? h("span.word", key) : null, rest, note ? h("span.note", note) : null];
  });
}

// given: {lua, changed}
export function codeBox(name, { lua = false, changed = () => {} } = {}) {
  const withoutReturns = text => text.replace(/\r\n/g, "\n");
  const end = store.mod.texts[name].includes("\r\n") ? "\r\n" : "\n";
  const numbers = h("div.lines", { "aria-hidden": "true" });
  const shown = h("pre.shown", { "aria-hidden": "true" });
  const box = h("textarea.code", {
    value: withoutReturns(store.mod.texts[name]), spellcheck: false, autocapitalize: "off", wrap: "off", "aria-label": name,
    oninput: typed, onscroll: follow, onkeydown: pressed,
  });
  const lines = () => box.value.split("\n");

  // ---- how it is seen: the colors are under the letters that one writes

  function draw() {
    const bad = new Map(store.wrongOf(name).map(one => [one.line, wrongIn(one)]));
    fill(shown, lua ? coloredLua(box.value) : coloredWords(box.value), "\n");
    fill(numbers, lines().map((_, i) =>
      h(`div${bad.has(i + 1) ? ".bad" : ""}`, { title: bad.get(i + 1) ?? "" }, String(i + 1))));
    follow();
  }
  function follow() {
    shown.style.transform = `translate(${-box.scrollLeft}px, ${-box.scrollTop}px)`;
    numbers.style.transform = `translateY(${-box.scrollTop}px)`;
  }

  // ---- what is written

  function typed() {
    store.edit(name, box.value.replace(/\n/g, end), "typing");
    draw();
    changed();
  }
  function pressed(event) {
    if (event.key === "Tab" && !event.shiftKey && !event.ctrlKey) {
      event.preventDefault();
      put(INDENT);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const before = box.value.slice(0, box.selectionStart), line = before.slice(before.lastIndexOf("\n") + 1);
      put(`\n${/^\s*/.exec(line)[0]}${lua && OPENS_BLOCK.test(line) ? INDENT : ""}`);
    }
  }
  function put(text) {                     // As if it were typed, for the browser's own undo too.
    box.focus();
    if (document.execCommand("insertText", false, text)) return;
    box.setRangeText(text, box.selectionStart, box.selectionEnd, "end");
    typed();
  }
  // In a line of its own: after the one where the cursor is, if it has something.
  function putLine(text) {
    const at = box.selectionStart, start = box.value.slice(0, at).lastIndexOf("\n") + 1;
    const stop = box.value.indexOf("\n", at), line = box.value.slice(start, stop < 0 ? undefined : stop);
    const lead = /^\s*/.exec(line)[0], own = text.replace(/\n/g, `\n${lead}`), taken = Boolean(line.trim());
    const to = taken ? start + line.length : at;
    box.setSelectionRange(to, to);
    put(taken ? `\n${lead}${own}` : own);
  }

  function goTo(line) {
    if (!line) return;
    const all = lines(), from = all.slice(0, line - 1).reduce((sum, one) => sum + one.length + 1, 0);
    box.focus();
    box.setSelectionRange(from, from + (all[line - 1]?.length ?? 0));
    box.scrollTop = Math.max(0, (line - LINES_ABOVE) * parseFloat(getComputedStyle(box).lineHeight));
  }
  function take() {                        // The text has changed elsewhere.
    const now = withoutReturns(store.mod.texts[name]);
    if (now !== box.value) box.value = now;
    draw();
  }

  draw();
  return { element: h("div.codebox", h("div.gutter", numbers), h("div.paper", shown, box)), draw, take, goTo, put, putLine };
}
