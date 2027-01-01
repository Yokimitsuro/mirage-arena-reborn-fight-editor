// What is asked and said over the page.
import { t, wrongIn } from "../words/words.js";
import { button, fill, h, input } from "./elements.js";

const NOTE_STAYS = 5000, BAD_NOTE_STAYS = 12000;

// A window over the page. build(close) gives what is in it; the answer is what close is given.
export function ask(title, build, given = {}) {
  return new Promise(resolve => {
    const box = h(`dialog.dialog${given.wide ? ".wide" : ""}`, {
      oncancel: event => {
        event.preventDefault();
        close(null);
      },
    });
    function close(answer) {
      box.close();
      box.remove();
      resolve(answer);
    }
    const head = h("header", h("h2", title), button("×", () => close(null), { kind: "close", title: t("close") }));
    fill(box, head, build(close));
    document.body.append(box);
    box.showModal();
  });
}

export function askName(title, given = {}) {
  let value = given.value ?? "";
  return ask(title, close => {
    const onsubmit = event => {
      event.preventDefault();
      if (value.trim()) close(value.trim());
    };
    const box = input(value, now => { value = now; }, {
      placeholder: given.placeholder ?? "", pattern: given.pattern, title: given.hint, required: true, autofocus: true,
    });
    return h("form.column", { method: "dialog", onsubmit },
      given.text ? h("p", given.text) : null,
      box,
      given.hint ? h("p.quiet", given.hint) : null,
      submits(given.done ?? t("create")));
  });
}

// names: what there is to choose from, as buttons.
export function askWhich(title, text, names) {
  return ask(title, close => h("div.column",
    h("p", text),
    h("div.row.wrap", names.map(name => button(name, () => close(name))))));
}

export function confirmed(title, text, done) {
  return ask(title, close => h("div.column",
    h("p", text),
    h("div.row.end", button(t("cancel"), () => close(false)), button(done, () => close(true), { kind: "main" }))));
}

export function submits(text) {            // The end of a form.
  return h("div.row.end", h("button.button.main", { type: "submit" }, text));
}

let notes = null;
export function tell(text, kind = "") {
  notes ??= document.body.appendChild(h("div.messages", { role: "status" }));
  const note = h(`div.message${kind ? `.${kind}` : ""}`, text,
    button("×", () => note.remove(), { kind: "close", title: t("close") }));
  notes.append(note);
  setTimeout(() => note.remove(), kind === "bad" ? BAD_NOTE_STAYS : NOTE_STAYS);
}

// Does something that the server may refuse, and says why if it does.
export async function doing(action) {
  try {
    return await action();
  } catch (wrong) {
    tell(wrongIn(wrong.message), "bad");
    return null;
  }
}
