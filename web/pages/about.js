// The mod itself: how it is called, who makes it, and where it is.
import { server } from "../core/server.js";
import { store } from "../core/store.js";
import { closeMod } from "../shell/home.js";
import { doing } from "../ui/dialogs.js";
import { button, field, h, input, section } from "../ui/elements.js";
import { t } from "../words/words.js";

const SAVE_AFTER = 500;                    // Milliseconds without a change.

export function aboutMod() {
  const { head } = store.mod;
  let timer;
  const save = () => doing(() => server("head", { title: head.title, author: head.originalAuthor, description: head.description }));
  const box = (key, label) => field(label, input(head[key], value => {
    head[key] = value;
    clearTimeout(timer);
    timer = setTimeout(save, SAVE_AFTER);
    document.querySelector(".modname").textContent = head.title;
  }));
  return {
    element: h("div.editor", section(t("aboutMod"),
      h("p.quiet", t("aboutModHelp")),
      box("title", t("title")), box("originalAuthor", t("author")), box("description", t("description")),
      h("p.quiet", store.mod.folder),
      h("div.row",
        button(t("openFolder"), () => doing(() => server("show_package"))),
        button(t("another"), closeMod)))),
  };
}
