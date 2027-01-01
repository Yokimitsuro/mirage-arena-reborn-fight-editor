// The first page: which mod is opened, a new one, and where the game is.
import { forgetGame } from "../core/forget.js";
import { server } from "../core/server.js";
import { store } from "../core/store.js";
import { ask, askName, doing, submits } from "../ui/dialogs.js";
import { button, field, fill, h, input } from "../ui/elements.js";
import { language, setLanguage, t } from "../words/words.js";
import { newFight } from "./create.js";
import { go, now, startAgain } from "./navigation.js";

const LANGUAGES = { es: "Español", en: "English" };
const EXAMPLE = "C:\\Mods\\MyFights";

export function home(page) {
  const { recent, hasGame } = store.start;
  const open = async () => {
    const path = await askFolder();
    if (path) openMod(path);
  };
  const recentRow = path => h("button.recent", { type: "button", onclick: () => openMod(path) },
    h("b", path.split(/[\\/]/).pop()), h("span.quiet", path));
  fill(page, h("div.home",
    h("header", h("div", h("h1", "Mirage Arena Fight Editor"), h("p", t("homeHelp"))), languages()),
    h("div.two",
      h("div.column",
        button(t("newMod"), newMod, { kind: "main big" }),
        button(t("openMod"), open, { kind: "big" }),
        h("p.quiet", t("openModHelp"))),
      h("div.column",
        h("h2", t("recent")),
        recent.length ? recent.map(recentRow) : h("p.quiet", t("noRecent")))),
    h(`div.gamefiles${hasGame ? "" : ".missing"}`,
      h("div", h("b", t(hasGame ? "gameFound" : "gameMissing")), h("p.quiet", t("gameFilesHelp"))),
      button(t("settings"), settings))));
}

export function languages() {
  const choose = ({ target }) => {
    setLanguage(target.value);
    server("language", { code: target.value });
    startAgain({});
  };
  return h("select.language", { "aria-label": t("language"), onchange: choose },
    Object.entries(LANGUAGES).map(([code, name]) => h("option", { value: code, selected: code === language() }, name)));
}

// ---- mods

async function askFolder(value = "") {     // The window of the system's or, if it has none, by its name.
  const chosen = await server("ask_folder", { title: t("chooseFolder") }).catch(() => null);
  return chosen ?? askName(t("chooseFolder"), { value, placeholder: EXAMPLE, done: t("open") });
}
function folderBox(value, changed, given = {}) {
  const box = input(value, changed, given);
  const choose = async () => {
    const path = await askFolder(box.value);
    if (!path) return;
    box.value = path;
    changed(path);
  };
  return h("div.with", box, button(t("choose"), choose));
}

function openMod(folder) {
  return doing(async () => {
    store.openMod(await server("open", { folder }));
    startAgain();
  });
}
export function closeMod() {
  store.mod = null;
  startAgain({});
}

function newMod() {
  const made = { folder: "", title: "", author: "", description: "" };
  const box = (key, label, given) => field(label, input("", value => { made[key] = value; }, given));
  return ask(t("newMod"), close => {
    const onsubmit = async event => {
      event.preventDefault();
      const contents = await doing(() => server("new_mod", { ...made, description: made.description || t("usualDescription") }));
      if (!contents) return;
      close(true);
      store.openMod(contents);
      startAgain();
      newFight();
    };
    return h("form.column", { onsubmit },
      field(t("folder"), folderBox("", value => { made.folder = value; }, { placeholder: EXAMPLE, required: true }), t("folderHelp")),
      box("title", t("title"), { required: true, placeholder: t("titleExample") }),
      box("author", t("author"), { required: true }),
      box("description", t("description"), { placeholder: t("usualDescription") }),
      submits(t("create")));
  });
}

// ---- where the game is

export function settings() {
  const made = { data: store.start.data, packages: store.start.game };
  return ask(t("settings"), close => {
    const onsubmit = async event => {
      event.preventDefault();
      const answer = await doing(() => server("set_game", made));
      if (!answer) return;
      store.start = answer;
      forgetGame();
      close(true);
      go(now.name);
    };
    return h("form.column", { onsubmit },
      h("p", t("settingsHelp")),
      field(t("data"), folderBox(made.data, value => { made.data = value; }), t("dataHelp")),
      field(t("packages"), folderBox(made.packages, value => { made.packages = value; }), t("packagesHelp")),
      submits(t("save")));
  });
}
