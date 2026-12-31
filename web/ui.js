// Pieces of the page.
import { t } from "./words/words.js";

// h("button.big", {onclick, title}, "text", another)
export function h(what, given = {}, ...inside) {
  const [tag, ...classes] = what.split(".");
  const made = document.createElement(tag || "div");
  if (classes.length) made.className = classes.join(" ");
  if (given instanceof Node || typeof given !== "object" || Array.isArray(given)) { inside.unshift(given); given = {}; }
  for (const [name, value] of Object.entries(given ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (name.startsWith("on")) made.addEventListener(name.slice(2), value);
    else if (name === "style") Object.assign(made.style, value);
    else if (name in made && name !== "list") made[name] = value;
    else made.setAttribute(name, value === true ? "" : value);
  }
  made.append(...inside.flat(3).filter(one => one !== null && one !== undefined && one !== false));
  return made;
}

export function fill(element, ...inside) {
  element.replaceChildren(...inside.flat(3).filter(one => one !== null && one !== undefined && one !== false));
  return element;
}

export function button(text, onclick, given = {}) {
  const { kind = "", ...rest } = given;
  return h(`button.button${kind ? `.${kind}` : ""}`, { type: "button", onclick, ...rest }, text);
}

export function field(label, control, help) {
  return h("label.field", h("span.label", label, help ? tip(help) : null), control);
}

export function tip(text) {
  return h("span.tip", { title: text, tabIndex: 0, role: "note", "aria-label": text }, "?");
}

export function input(value, onchange, given = {}) {
  return h("input", { value, oninput: event => onchange(event.target.value), spellcheck: false, ...given });
}

export function numeric(value, onchange, given = {}) {
  return h("input.number", { type: "number", value, ...given, oninput: event => {
    if (event.target.value !== "" && event.target.checkValidity()) onchange(Number(event.target.value));
  } });
}

// options: [[value, text]] or {group: [[value, text]]}
export function select(value, options, onchange, given = {}) {
  const row = ([own, text]) => h("option", { value: own, selected: own === value }, text);
  const rows = Array.isArray(options) ? options.map(row)
    : Object.entries(options).filter(([, list]) => list.length).map(([label, list]) => h("optgroup", { label }, list.map(row)));
  return h("select", { onchange: event => onchange(event.target.value), ...given }, rows);
}

export function check(text, value, onchange) {
  return h("label.check", h("input", { type: "checkbox", checked: value, onchange: event => onchange(event.target.checked) }), text);
}

export function section(title, ...inside) {
  return h("section.section", h("h2", title), inside);
}

// A window over the page. build(close) gives what is in it; the answer is what close is given.
export function ask(title, build, given = {}) {
  return new Promise(resolve => {
    const close = answer => { box.close(); box.remove(); resolve(answer); };
    const box = h(`dialog.dialog${given.wide ? ".wide" : ""}`, { oncancel: event => { event.preventDefault(); close(null); } });
    fill(box, h("header", h("h2", title), button("×", () => close(null), { kind: "close", title: t("close") })), build(close));
    document.body.append(box);
    box.showModal();
  });
}

export function askName(title, given = {}) {
  let value = given.value ?? "";
  return ask(title, close => h("form.column", { method: "dialog", onsubmit: event => { event.preventDefault(); if (value.trim()) close(value.trim()); } },
    given.text ? h("p", given.text) : null,
    input(value, now => { value = now; }, { placeholder: given.placeholder ?? "", pattern: given.pattern, title: given.hint, required: true, autofocus: true }),
    given.hint ? h("p.quiet", given.hint) : null,
    h("div.row.end", h("button.button.main", { type: "submit" }, given.done ?? t("create")))));
}

export function confirmed(title, text, done) {
  return ask(title, close => h("div.column", h("p", text), h("div.row.end", button(t("cancel"), () => close(false)),
    button(done, () => close(true), { kind: "main" }))));
}

let notes = null;
export function tell(text, kind = "") {
  notes ??= document.body.appendChild(h("div.messages", { role: "status" }));
  const note = h(`div.message${kind ? `.${kind}` : ""}`, text, button("×", () => note.remove(), { kind: "close", title: t("close") }));
  notes.append(note);
  setTimeout(() => note.remove(), kind === "bad" ? 12000 : 5000);
}

export function dragged(event, move, end = () => {}) {    // Follows the pointer until it is let go.
  const target = event.currentTarget, from = { x: event.clientX, y: event.clientY };
  target.setPointerCapture(event.pointerId);
  const moved = now => move(now.clientX - from.x, now.clientY - from.y, now);
  const done = now => { target.removeEventListener("pointermove", moved); target.removeEventListener("pointerup", done); target.removeEventListener("pointercancel", done); end(now); };
  target.addEventListener("pointermove", moved);
  target.addEventListener("pointerup", done);
  target.addEventListener("pointercancel", done);
}
