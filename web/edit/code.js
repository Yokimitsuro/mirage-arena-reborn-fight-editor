// A text with its lines numbered, its words in colors and its mistakes marked.
import { h, fill } from "../ui.js";
import { store } from "../store.js";
import { tokens } from "../lua.js";
import { wrongIn } from "../words/words.js";

const LUA = { note: "note", word: "word", string: "string", number: "number" };
function colored(text, lua) {
  if (lua) return tokens(text).map(one => LUA[one.kind] ? h(`span.${LUA[one.kind]}`, one.text) : one.text);
  return text.split(/(\n)/).map(line => {
    const [, key = "", rest = "", note = ""] = /^([^#:]*:)?([^#]*)(#.*)?$/s.exec(line) ?? [null, "", line, ""];
    return [key ? h("span.word", key) : null, rest, note ? h("span.note", note) : null];
  });
}

// given: {lua, wrong: () => [{line, text}], changed}
export function codeBox(name, given = {}) {
  const lines = h("div.lines", { "aria-hidden": "true" }), shown = h("pre.shown", { "aria-hidden": "true" });
  const box = h("textarea.code", { value: store.mod.texts[name], spellcheck: false, autocapitalize: "off", wrap: "off", "aria-label": name });
  const end = store.mod.texts[name].includes("\r\n") ? "\r\n" : "\n";
  box.value = store.mod.texts[name].replace(/\r\n/g, "\n");
  const wrong = () => given.wrong?.() ?? store.wrongOf(name).map(one => ({ ...one, text: wrongIn(one) }));

  function draw() {
    const bad = new Map(wrong().map(one => [one.line, one.text]));
    fill(shown, colored(box.value, given.lua), "\n");
    fill(lines, box.value.split("\n").map((_, i) => h(`div${bad.has(i + 1) ? ".bad" : ""}`, { title: bad.get(i + 1) ?? "" }, String(i + 1))));
    follow();
  }
  function follow() {
    shown.style.transform = `translate(${-box.scrollLeft}px, ${-box.scrollTop}px)`;
    lines.style.transform = `translateY(${-box.scrollTop}px)`;
  }
  function said() {
    store.edit(name, box.value.replace(/\n/g, end), "typing");
    draw();
    given.changed?.();
  }
  box.addEventListener("input", said);
  box.addEventListener("scroll", follow);
  box.addEventListener("keydown", event => {
    if (event.key === "Tab" && !event.shiftKey && !event.ctrlKey) { event.preventDefault(); put("    "); }
    if (event.key === "Enter") {
      const before = box.value.slice(0, box.selectionStart), line = before.slice(before.lastIndexOf("\n") + 1);
      event.preventDefault();
      put(`\n${/^\s*/.exec(line)[0]}${/\b(then|do|else|repeat)\s*$|\bfunction\b[^)]*\)\s*$/.test(line) && given.lua ? "    " : ""}`);
    }
  });
  function put(text) {                     // As if it were typed, for the browser's own undo too.
    box.focus();
    if (!document.execCommand("insertText", false, text)) { box.setRangeText(text, box.selectionStart, box.selectionEnd, "end"); said(); }
  }
  function goTo(line) {
    if (!line) return;
    const from = box.value.split("\n").slice(0, line - 1).reduce((sum, one) => sum + one.length + 1, 0);
    box.focus();
    box.setSelectionRange(from, from + (box.value.split("\n")[line - 1]?.length ?? 0));
    const high = parseFloat(getComputedStyle(box).lineHeight);
    box.scrollTop = Math.max(0, (line - 6) * high);
  }
  // Text that is not part of a line of another.
  function putLine(text) {
    const at = box.selectionStart, before = box.value.slice(0, at), start = before.lastIndexOf("\n") + 1, line = box.value.slice(start, (box.value.indexOf("\n", at) + 1 || box.value.length + 1) - 1);
    const lead = /^\s*/.exec(line)[0], own = text.replace(/\n/g, `\n${lead}`);
    const to = line.trim() ? start + line.length : at;
    box.setSelectionRange(to, to);
    put(line.trim() ? `\n${lead}${own}` : own);
  }
  function take() {
    const now = store.mod.texts[name].replace(/\r\n/g, "\n");
    if (now !== box.value) box.value = now;
    draw();
  }
  draw();
  return { element: h("div.codebox", h("div.gutter", lines), h("div.paper", shown, box)), draw, take, goTo, put, putLine };
}
