// Pieces of the page.
const isShown = one => one !== null && one !== undefined && one !== false;
const isInside = given => given instanceof Node || typeof given !== "object" || Array.isArray(given);

// h("button.big", {onclick, title}, "text", another)
export function h(what, given = {}, ...inside) {
  const [tag, ...classes] = what.split(".");
  const made = document.createElement(tag || "div");
  if (classes.length) made.className = classes.join(" ");
  if (isInside(given)) {
    inside.unshift(given);
    given = {};
  }
  for (const [name, value] of Object.entries(given ?? {})) {
    if (!isShown(value)) continue;
    if (name.startsWith("on")) made.addEventListener(name.slice(2), value);
    else if (name === "style") Object.assign(made.style, value);
    else if (name in made && name !== "list") made[name] = value;
    else made.setAttribute(name, value === true ? "" : value);
  }
  made.append(...inside.flat(3).filter(isShown));
  return made;
}

export function fill(element, ...inside) {
  element.replaceChildren(...inside.flat(3).filter(isShown));
  return element;
}

export function section(title, ...inside) {
  return h("section.section", h("h2", title), inside);
}

// ---- controls

export function button(text, onclick, given = {}) {
  const { kind = "", ...rest } = given;
  return h(`button.button${kind ? `.${kind}` : ""}`, { type: "button", onclick, ...rest }, text);
}

// rows: [[id, label]]. choose(id)
export function tabs(rows, chosen, choose) {
  return rows.map(([id, ...label]) =>
    h(`button${id === chosen ? ".on" : ""}`, { type: "button", onclick: () => choose(id) }, label));
}

export function field(label, control, help) {
  return h("label.field", h("span.label", label, help ? tip(help) : null), control);
}
// The same for several controls, which a label cannot have.
export function fields(label, help, ...controls) {
  return h("div.field", h("span.label", label, tip(help)), controls);
}

function tip(text) {
  return h("span.tip", { title: text, tabIndex: 0, role: "note", "aria-label": text }, "?");
}

export function input(value, onchange, given = {}) {
  return h("input", { value, oninput: event => onchange(event.target.value), spellcheck: false, ...given });
}

export function numeric(value, onchange, given = {}) {
  const changed = ({ target }) => {
    if (target.value !== "" && target.checkValidity()) onchange(Number(target.value));
  };
  return h("input.number", { type: "number", value, ...given, oninput: changed });
}

// options: [[value, text]] or {group: [[value, text]]}
export function select(value, options, onchange, given = {}) {
  const row = ([own, text]) => h("option", { value: own, selected: own === value }, text);
  const groups = () => Object.entries(options).filter(([, list]) => list.length);
  const rows = Array.isArray(options)
    ? options.map(row)
    : groups().map(([label, list]) => h("optgroup", { label }, list.map(row)));
  return h("select", { onchange: event => onchange(event.target.value), ...given }, rows);
}

export function check(text, value, onchange) {
  const box = h("input", { type: "checkbox", checked: value, onchange: event => onchange(event.target.checked) });
  return h("label.check", box, text);
}

// Each name as a choice that is said as it is: [["Arena", "Arena"]].
export const asOptions = names => names.map(name => [name, name]);
